import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie, verifyPasscode } from "@/lib/auth";
import { getClinicSettings } from "@/lib/server-auth";

const loginSchema = z.object({
  passcode: z.string().min(1, "請輸入密碼"),
});

export async function POST(request: Request) {
  try {
    const settings = getClinicSettings();
    if (!settings.isSetupComplete) {
      return NextResponse.json(
        { error: "請先完成首次診所設定" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "請輸入密碼" },
        { status: 400 }
      );
    }

    if (!verifyPasscode(parsed.data.passcode, settings.passcodeHash)) {
      return NextResponse.json({ error: "密碼不正確，請重試。" }, { status: 401 });
    }

    await setSessionCookie(settings.sessionSecret, settings.idleLockMinutes);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "登入失敗" }, { status: 500 });
  }
}
