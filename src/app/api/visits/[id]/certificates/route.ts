import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { clinicSettings, medicalCertificates, visits } from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

const certSchema = z.object({
  certType: z.enum(["sick_leave", "attendance"]),
  diagnosis: z.string().trim().min(1, "請填寫中醫診斷"),
  restStartDate: z.string().trim().default(""),
  restEndDate: z.string().trim().default(""),
  restDays: z.number().int().min(0).max(90).default(0),
  attendanceTime: z.string().trim().default(""),
  remarks: z.string().trim().default(""),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const visitId = Number(id);
  if (!Number.isInteger(visitId) || visitId <= 0) {
    return NextResponse.json({ error: "無效的診症編號" }, { status: 400 });
  }

  const db = getDb();
  const visit = db.select().from(visits).where(eq(visits.id, visitId)).get();
  if (!visit) {
    return NextResponse.json({ error: "找不到診症紀錄" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = certSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "證明書資料不正確" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const year = new Date().getFullYear();

  const cert = db.transaction((tx) => {
    const settingsRow = tx
      .select({ seq: clinicSettings.certSeq })
      .from(clinicSettings)
      .where(eq(clinicSettings.id, 1))
      .get();
    const nextSeq = (settingsRow?.seq ?? 0) + 1;

    tx.update(clinicSettings)
      .set({ certSeq: nextSeq, updatedAt: now })
      .where(eq(clinicSettings.id, 1))
      .run();

    const prefix = parsed.data.certType === "sick_leave" ? "SL" : "AT";
    const certNo = `${prefix}-${year}-${String(nextSeq).padStart(4, "0")}`;

    return tx
      .insert(medicalCertificates)
      .values({
        certNo,
        visitId,
        certType: parsed.data.certType,
        diagnosis: parsed.data.diagnosis,
        restStartDate: parsed.data.restStartDate,
        restEndDate: parsed.data.restEndDate,
        restDays: parsed.data.restDays,
        attendanceTime: parsed.data.attendanceTime,
        remarks: parsed.data.remarks,
        issuedAt: now,
      })
      .returning()
      .get();
  });

  return NextResponse.json({ certificate: cert }, { status: 201 });
}
