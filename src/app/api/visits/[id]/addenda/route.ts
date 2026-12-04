import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { visitAddenda, visits } from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

const addendumSchema = z.object({
  category: z
    .enum(["clinical_note", "prescription_correction", "other"])
    .default("clinical_note"),
  reason: z.string().trim().min(1, "請填寫修訂或補充原因"),
  content: z.string().trim().min(1, "請填寫附註內容"),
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
  const parsed = addendumSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "附註格式不正確" },
      { status: 400 }
    );
  }

  const addendum = db
    .insert(visitAddenda)
    .values({
      visitId,
      category: parsed.data.category,
      reason: parsed.data.reason,
      content: parsed.data.content,
      createdAt: new Date().toISOString(),
    })
    .returning()
    .get();

  return NextResponse.json({ addendum }, { status: 201 });
}
