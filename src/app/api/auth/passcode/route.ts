import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { clinicSettings } from "@/db/schema";
import {
  generateSessionSecret,
  hashPasscode,
  setSessionCookie,
  verifyPasscode,
} from "@/lib/auth";
import { requireApiAuth } from "@/lib/server-auth";

const changeSchema = z.object({
  currentPasscode: z.string().min(1, "請輸入目前密碼"),
  newPasscode: z.string().min(4, "新密碼長度須至少 4 個字元"),
});

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = changeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "輸入格式不正確" },
      { status: 400 }
    );
  }

  if (!verifyPasscode(parsed.data.currentPasscode, auth.settings.passcodeHash)) {
    return NextResponse.json({ error: "目前密碼不正確" }, { status: 400 });
  }

  const db = getDb();
  const newSecret = generateSessionSecret();
  db.update(clinicSettings)
    .set({
      passcodeHash: hashPasscode(parsed.data.newPasscode),
      sessionSecret: newSecret,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(clinicSettings.id, 1))
    .run();

  await setSessionCookie(newSecret, auth.settings.idleLockMinutes);
  return NextResponse.json({ ok: true });
}
