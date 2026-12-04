import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { formulaTemplateItems, formulaTemplates } from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

const updateFormulaSchema = z.object({
  name: z.string().trim().min(1).optional(),
  category: z.string().trim().optional(),
  indications: z.string().trim().optional(),
  defaultDecoctionNote: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  items: z
    .array(
      z.object({
        herbId: z.number().int().positive(),
        doseFen: z.number().int().min(1).max(5000),
        prepMethod: z.string().default("normal"),
      })
    )
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const formulaId = Number(id);
  if (!Number.isInteger(formulaId) || formulaId <= 0) {
    return NextResponse.json({ error: "無效的方劑編號" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = updateFormulaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "方劑資料格式不正確" },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db
    .select()
    .from(formulaTemplates)
    .where(eq(formulaTemplates.id, formulaId))
    .get();
  if (!existing) {
    return NextResponse.json({ error: "找不到該方劑" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { items, ...rest } = parsed.data;

  db.transaction((tx) => {
    tx.update(formulaTemplates)
      .set({ ...rest, updatedAt: now })
      .where(eq(formulaTemplates.id, formulaId))
      .run();

    if (items) {
      tx.delete(formulaTemplateItems)
        .where(eq(formulaTemplateItems.templateId, formulaId))
        .run();
      items.forEach((item, idx) => {
        tx.insert(formulaTemplateItems)
          .values({
            templateId: formulaId,
            herbId: item.herbId,
            doseFen: item.doseFen,
            prepMethod: item.prepMethod,
            sortOrder: idx,
          })
          .run();
      });
    }
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const formulaId = Number(id);
  if (!Number.isInteger(formulaId) || formulaId <= 0) {
    return NextResponse.json({ error: "無效的方劑編號" }, { status: 400 });
  }

  const db = getDb();
  db.delete(formulaTemplates).where(eq(formulaTemplates.id, formulaId)).run();
  return NextResponse.json({ ok: true });
}
