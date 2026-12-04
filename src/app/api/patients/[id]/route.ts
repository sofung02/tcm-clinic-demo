import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import {
  medicalCertificates,
  patients,
  prescriptionItems,
  prescriptions,
  receipts,
  visitAddenda,
  visits,
} from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

const updatePatientSchema = z.object({
  nameZh: z.string().trim().min(1).optional(),
  nameEn: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  hkid: z.string().trim().optional(),
  dob: z.string().trim().optional(),
  gender: z.enum(["male", "female", "other", "unknown"]).optional(),
  allergies: z.string().trim().optional(),
  pregnancyStatus: z.enum(["none", "pregnant", "breastfeeding"]).optional(),
  medicalHistory: z.string().trim().optional(),
  emergencyContact: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const patientId = Number(id);
  if (!Number.isInteger(patientId) || patientId <= 0) {
    return NextResponse.json({ error: "無效的病人編號" }, { status: 400 });
  }

  const db = getDb();
  const patient = db
    .select()
    .from(patients)
    .where(eq(patients.id, patientId))
    .get();
  if (!patient) {
    return NextResponse.json({ error: "找不到該病人檔案" }, { status: 404 });
  }

  const visitRows = db
    .select()
    .from(visits)
    .where(eq(visits.patientId, patientId))
    .orderBy(desc(visits.visitDate), desc(visits.id))
    .all();

  const timeline = visitRows.map((v) => {
    const rx = db
      .select()
      .from(prescriptions)
      .where(eq(prescriptions.visitId, v.id))
      .get();
    const rxItems = rx
      ? db
          .select()
          .from(prescriptionItems)
          .where(eq(prescriptionItems.prescriptionId, rx.id))
          .orderBy(prescriptionItems.sortOrder)
          .all()
      : [];
    const receipt = db
      .select()
      .from(receipts)
      .where(eq(receipts.visitId, v.id))
      .get();
    const addenda = db
      .select()
      .from(visitAddenda)
      .where(eq(visitAddenda.visitId, v.id))
      .orderBy(visitAddenda.createdAt)
      .all();
    const certs = db
      .select()
      .from(medicalCertificates)
      .where(eq(medicalCertificates.visitId, v.id))
      .orderBy(desc(medicalCertificates.issuedAt))
      .all();

    return {
      ...v,
      tongueTags: JSON.parse(v.tongueTagsJson) as string[],
      pulseTags: JSON.parse(v.pulseTagsJson) as string[],
      prescription: rx ? { ...rx, items: rxItems } : null,
      receipt: receipt ?? null,
      addenda,
      certificates: certs,
    };
  });

  return NextResponse.json({ patient, visits: timeline });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const patientId = Number(id);
  if (!Number.isInteger(patientId) || patientId <= 0) {
    return NextResponse.json({ error: "無效的病人編號" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = updatePatientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "資料格式不正確" },
      { status: 400 }
    );
  }

  const db = getDb();
  const updated = db
    .update(patients)
    .set({
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(patients.id, patientId))
    .returning()
    .get();

  if (!updated) {
    return NextResponse.json({ error: "找不到該病人檔案" }, { status: 404 });
  }

  return NextResponse.json({ patient: updated });
}
