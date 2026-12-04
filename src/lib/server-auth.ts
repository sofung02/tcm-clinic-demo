import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { clinicSettings } from "@/db/schema";
import { getSessionCookie, verifySessionToken } from "./auth";

export type ClinicSettingsRow = typeof clinicSettings.$inferSelect;

export function getClinicSettings(): ClinicSettingsRow {
  const db = getDb();
  const row = db
    .select()
    .from(clinicSettings)
    .where(eq(clinicSettings.id, 1))
    .get();
  if (!row) {
    throw new Error("Clinic settings row missing");
  }
  return row;
}

export async function isAuthenticated(): Promise<{
  authenticated: boolean;
  isSetupComplete: boolean;
  settings: ClinicSettingsRow;
}> {
  const settings = getClinicSettings();
  if (!settings.isSetupComplete) {
    return { authenticated: false, isSetupComplete: false, settings };
  }
  const token = await getSessionCookie();
  const ok = verifySessionToken(token, settings.sessionSecret);
  return { authenticated: ok, isSetupComplete: true, settings };
}

export async function requireApiAuth(): Promise<
  | { ok: true; settings: ClinicSettingsRow }
  | { ok: false; response: NextResponse }
> {
  const state = await isAuthenticated();
  if (!state.authenticated) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "未登入或登入已逾時，請重新解鎖系統。" },
        { status: 401 }
      ),
    };
  }
  return { ok: true, settings: state.settings };
}

export function sanitizeSettingsForClient(settings: ClinicSettingsRow) {
  return {
    id: settings.id,
    clinicNameZh: settings.clinicNameZh,
    clinicNameEn: settings.clinicNameEn,
    practitionerName: settings.practitionerName,
    cmpRegNo: settings.cmpRegNo,
    clinicAddress: settings.clinicAddress,
    clinicPhone: settings.clinicPhone,
    defaultConsultationFeeCents: settings.defaultConsultationFeeCents,
    defaultFlatHerbFeePerDoseCents: settings.defaultFlatHerbFeePerDoseCents,
    defaultDecoctionFeePerDoseCents: settings.defaultDecoctionFeePerDoseCents,
    defaultPricingMode: settings.defaultPricingMode,
    gramsPerTael: settings.gramsPerTael,
    showGramsAlongside: settings.showGramsAlongside,
    idleLockMinutes: settings.idleLockMinutes,
    isSetupComplete: settings.isSetupComplete,
    updatedAt: settings.updatedAt,
  };
}
