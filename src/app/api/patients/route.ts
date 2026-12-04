import { desc, eq, like, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { clinicSettings, patients, visits } from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

const createPatientSchema = z.object({
  nameZh: z.string().trim().min(1, "請填寫病人中文姓名"),
  nameEn: z.string().trim().default(""),
  phone: z.string().trim().default(""),
  hkid: z.string().trim().default(""),
  dob: z.string().trim().default(""),
  gender: z.enum(["male", "female", "other", "unknown"]).default("unknown"),
  allergies: z.string().trim().default(""),
  pregnancyStatus: z
    .enum(["none", "pregnant", "breastfeeding"])
    .default("none"),
  medicalHistory: z.string().trim().default(""),
  emergencyContact: z.string().trim().default(""),
  notes: z.string().trim().default(""),
});

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  const db = getDb();
  const baseQuery = q
    ? db
        .select()
        .from(patients)
        .where(
          or(
            like(patients.nameZh, `%${q}%`),
            like(patients.nameEn, `%${q}%`),
            like(patients.phone, `%${q}%`),
            like(patients.hkid, `%${q}%`),
            like(patients.patientCode, `%${q}%`)
          )
        )
        .orderBy(desc(patients.updatedAt))
        .limit(100)
        .all()
    : db
        .select()
        .from(patients)
        .orderBy(desc(patients.updatedAt))
        .limit(100)
        .all();

  // Attach visit counts & latest visit date for each patient
  const visitStats = db
    .select({
      patientId: visits.patientId,
      visitCount: sql<number>`count(*)`,
      lastVisitDate: sql<string>`max(${visits.visitDate})`,
    })
    .from(visits)
    .groupBy(visits.patientId)
    .all();

  const statsMap = new Map(visitStats.map((s) => [s.patientId, s]));

  const rows = baseQuery.map((p) => {
    const st = statsMap.get(p.id);
    return {
      ...p,
      visitCount: st?.visitCount ?? 0,
      lastVisitDate: st?.lastVisitDate ?? null,
    };
  });

  // Also return recent visits (top 10) for quick resume on Patient Directory page
  const recentVisits = db
    .select({
      id: visits.id,
      patientId: visits.patientId,
      patientNameZh: patients.nameZh,
      patientCode: patients.patientCode,
      visitDate: visits.visitDate,
      status: visits.status,
      chiefComplaint: visits.chiefComplaint,
      syndrome: visits.syndrome,
    })
    .from(visits)
    .innerJoin(patients, eq(visits.patientId, patients.id))
    .orderBy(desc(visits.visitDate), desc(visits.id))
    .limit(10)
    .all();

  return NextResponse.json({ patients: rows, recentVisits });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = createPatientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "病人資料格式不正確" },
      { status: 400 }
    );
  }

  const db = getDb();
  const now = new Date().toISOString();

  const created = db.transaction((tx) => {
    const s = tx
      .select({ seq: clinicSettings.patientSeq })
      .from(clinicSettings)
      .where(eq(clinicSettings.id, 1))
      .get();
    const nextSeq = (s?.seq ?? 0) + 1;
    tx.update(clinicSettings)
      .set({ patientSeq: nextSeq, updatedAt: now })
      .where(eq(clinicSettings.id, 1))
      .run();

    const patientCode = `P-${String(nextSeq).padStart(4, "0")}`;
    return tx
      .insert(patients)
      .values({
        patientCode,
        ...parsed.data,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();
  });

  return NextResponse.json({ patient: created }, { status: 201 });
}
