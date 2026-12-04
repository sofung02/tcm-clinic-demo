import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { herbs, inventoryLedger } from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

const updateHerbSchema = z.object({
  name: z.string().trim().min(1).optional(),
  aliases: z.array(z.string().trim()).optional(),
  pinyinFull: z.string().trim().optional(),
  pinyinInitials: z.string().trim().optional(),
  jyutpingInitials: z.string().trim().optional(),
  category: z.string().trim().optional(),
  properties: z.string().trim().optional(),
  drawerCode: z.string().trim().optional(),
  stockFen: z.number().int().min(0).optional(),
  lowStockFen: z.number().int().min(0).optional(),
  defaultDoseFen: z.number().int().min(1).optional(),
  maxDoseFen: z.number().int().min(1).optional(),
  defaultPrep: z.string().trim().optional(),
  unitPricePerQianCents: z.number().int().min(0).optional(),
  isPrecious: z.boolean().optional(),
  preciousSurchargeCents: z.number().int().min(0).optional(),
  preciousSurchargeMode: z.enum(["per_qian", "per_dose"]).optional(),
  isSchedule1: z.boolean().optional(),
  pregnancyRisk: z.enum(["none", "caution", "contraindicated"]).optional(),
  isActive: z.boolean().optional(),
  notes: z.string().trim().optional(),
  stockAdjustNote: z.string().trim().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const herbId = Number(id);
  if (!Number.isInteger(herbId) || herbId <= 0) {
    return NextResponse.json({ error: "無效的藥材編號" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = updateHerbSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "藥材資料格式不正確" },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db.select().from(herbs).where(eq(herbs.id, herbId)).get();
  if (!existing) {
    return NextResponse.json({ error: "找不到該味藥材" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { aliases, stockAdjustNote, ...rest } = parsed.data;

  const updated = db.transaction((tx) => {
    const row = tx
      .update(herbs)
      .set({
        ...rest,
        ...(aliases !== undefined && {
          aliasesJson: JSON.stringify(aliases.filter((a) => a.length > 0)),
        }),
        updatedAt: now,
      })
      .where(eq(herbs.id, herbId))
      .returning()
      .get();

    if (
      parsed.data.stockFen !== undefined &&
      parsed.data.stockFen !== existing.stockFen
    ) {
      tx.insert(inventoryLedger)
        .values({
          herbId,
          deltaFen: parsed.data.stockFen - existing.stockFen,
          reason: "stocktake_adjust",
          referenceType: "manual",
          notes: stockAdjustNote || "手動盤點調整庫存",
          createdAt: now,
        })
        .run();
    }

    return row;
  });

  return NextResponse.json({
    herb: {
      ...updated,
      aliases: JSON.parse(updated.aliasesJson) as string[],
    },
  });
}
