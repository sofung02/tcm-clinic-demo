import { desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { herbPurchaseBatches, herbs, inventoryLedger } from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

const createPurchaseSchema = z.object({
  herbId: z.number().int().positive("請選擇中藥材"),
  supplierName: z.string().trim().min(1, "請填寫供應商名稱"),
  batchNumber: z.string().trim().default(""),
  invoiceNumber: z.string().trim().default(""),
  purchaseDate: z.string().trim().min(1, "請填寫進貨日期"),
  quantityFen: z.number().int().positive("進貨重量須大於 0"),
  totalCostCents: z.number().int().min(0).default(0),
  expiryDate: z.string().trim().default(""),
  notes: z.string().trim().default(""),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const db = getDb();
  const rows = db
    .select({
      id: herbPurchaseBatches.id,
      herbId: herbPurchaseBatches.herbId,
      herbName: herbs.name,
      drawerCode: herbs.drawerCode,
      supplierName: herbPurchaseBatches.supplierName,
      batchNumber: herbPurchaseBatches.batchNumber,
      invoiceNumber: herbPurchaseBatches.invoiceNumber,
      purchaseDate: herbPurchaseBatches.purchaseDate,
      quantityFen: herbPurchaseBatches.quantityFen,
      totalCostCents: herbPurchaseBatches.totalCostCents,
      expiryDate: herbPurchaseBatches.expiryDate,
      notes: herbPurchaseBatches.notes,
      createdAt: herbPurchaseBatches.createdAt,
    })
    .from(herbPurchaseBatches)
    .innerJoin(herbs, eq(herbPurchaseBatches.herbId, herbs.id))
    .orderBy(desc(herbPurchaseBatches.purchaseDate), desc(herbPurchaseBatches.id))
    .limit(200)
    .all();

  return NextResponse.json({ purchases: rows });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = createPurchaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "進貨資料不正確" },
      { status: 400 }
    );
  }

  const db = getDb();
  const herb = db
    .select()
    .from(herbs)
    .where(eq(herbs.id, parsed.data.herbId))
    .get();
  if (!herb) {
    return NextResponse.json({ error: "找不到對應藥材" }, { status: 404 });
  }

  const now = new Date().toISOString();

  const created = db.transaction((tx) => {
    const batch = tx
      .insert(herbPurchaseBatches)
      .values({
        ...parsed.data,
        createdAt: now,
      })
      .returning()
      .get();

    tx.update(herbs)
      .set({
        stockFen: sql`${herbs.stockFen} + ${parsed.data.quantityFen}`,
        updatedAt: now,
      })
      .where(eq(herbs.id, parsed.data.herbId))
      .run();

    tx.insert(inventoryLedger)
      .values({
        herbId: parsed.data.herbId,
        deltaFen: parsed.data.quantityFen,
        reason: "purchase",
        referenceType: "purchase_batch",
        referenceId: batch.id,
        notes: `進貨：${parsed.data.supplierName}${parsed.data.batchNumber ? `（批號 ${parsed.data.batchNumber}）` : ""}`,
        createdAt: now,
      })
      .run();

    return batch;
  });

  return NextResponse.json({ purchase: created }, { status: 201 });
}
