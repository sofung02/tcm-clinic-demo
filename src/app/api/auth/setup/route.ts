import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { clinicSettings } from "@/db/schema";
import {
  generateSessionSecret,
  hashPasscode,
  setSessionCookie,
} from "@/lib/auth";
import {
  getClinicSettings,
  sanitizeSettingsForClient,
} from "@/lib/server-auth";

const setupSchema = z.object({
  clinicNameZh: z.string().trim().min(1, "請填寫診所中文名稱"),
  clinicNameEn: z.string().trim().default(""),
  practitionerName: z.string().trim().min(1, "請填寫註冊中醫姓名"),
  cmpRegNo: z.string().trim().min(1, "請填寫香港中醫藥管理委員會註冊編號"),
  clinicAddress: z.string().trim().min(1, "請填寫診所地址"),
  clinicPhone: z.string().trim().min(1, "請填寫診所電話"),
  defaultConsultationFeeCents: z.number().int().min(0).default(15000),
  defaultFlatHerbFeePerDoseCents: z.number().int().min(0).default(9000),
  defaultDecoctionFeePerDoseCents: z.number().int().min(0).default(2500),
  gramsPerTael: z.number().min(30).max(45).default(37.8),
  passcode: z.string().min(4, "密碼長度須至少 4 個字元"),
});

export async function POST(request: Request) {
  try {
    const current = getClinicSettings();
    if (current.isSetupComplete) {
      return NextResponse.json(
        { error: "診所已完成初始化，請直接輸入密碼登入。" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = setupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "資料格式不正確" },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = new Date().toISOString();
    const passcodeHash = hashPasscode(parsed.data.passcode);
    const sessionSecret = current.sessionSecret || generateSessionSecret();

    db.update(clinicSettings)
      .set({
        clinicNameZh: parsed.data.clinicNameZh,
        clinicNameEn: parsed.data.clinicNameEn,
        practitionerName: parsed.data.practitionerName,
        cmpRegNo: parsed.data.cmpRegNo,
        clinicAddress: parsed.data.clinicAddress,
        clinicPhone: parsed.data.clinicPhone,
        defaultConsultationFeeCents: parsed.data.defaultConsultationFeeCents,
        defaultFlatHerbFeePerDoseCents:
          parsed.data.defaultFlatHerbFeePerDoseCents,
        defaultDecoctionFeePerDoseCents:
          parsed.data.defaultDecoctionFeePerDoseCents,
        gramsPerTael: parsed.data.gramsPerTael,
        passcodeHash,
        sessionSecret,
        isSetupComplete: true,
        updatedAt: now,
      })
      .where(eq(clinicSettings.id, 1))
      .run();

    const updated = getClinicSettings();
    await setSessionCookie(updated.sessionSecret, updated.idleLockMinutes);

    return NextResponse.json({
      ok: true,
      settings: sanitizeSettingsForClient(updated),
    });
  } catch (err) {
    console.error("Setup error:", err);
    return NextResponse.json({ error: "初始化失敗" }, { status: 500 });
  }
}
