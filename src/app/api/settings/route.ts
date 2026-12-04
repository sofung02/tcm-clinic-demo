import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { clinicSettings } from "@/db/schema";
import {
  getClinicSettings,
  requireApiAuth,
  sanitizeSettingsForClient,
} from "@/lib/server-auth";

export const dynamic = "force-dynamic";

const patchSettingsSchema = z.object({
  clinicNameZh: z.string().trim().min(1).optional(),
  clinicNameEn: z.string().trim().optional(),
  practitionerName: z.string().trim().min(1).optional(),
  cmpRegNo: z.string().trim().min(1).optional(),
  clinicAddress: z.string().trim().optional(),
  clinicPhone: z.string().trim().optional(),
  defaultConsultationFeeCents: z.number().int().min(0).optional(),
  defaultFlatHerbFeePerDoseCents: z.number().int().min(0).optional(),
  defaultDecoctionFeePerDoseCents: z.number().int().min(0).optional(),
  defaultPricingMode: z.enum(["flat_per_dose", "per_herb_weight"]).optional(),
  gramsPerTael: z.number().min(30).max(45).optional(),
  showGramsAlongside: z.boolean().optional(),
  idleLockMinutes: z.number().int().min(5).max(480).optional(),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;
  return NextResponse.json({
    settings: sanitizeSettingsForClient(auth.settings),
  });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = patchSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "設定格式不正確" },
      { status: 400 }
    );
  }

  const db = getDb();
  db.update(clinicSettings)
    .set({
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(clinicSettings.id, 1))
    .run();

  return NextResponse.json({
    settings: sanitizeSettingsForClient(getClinicSettings()),
  });
}
