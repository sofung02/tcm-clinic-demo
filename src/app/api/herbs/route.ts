import { asc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { herbIncompatibilities, herbs } from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

const createHerbSchema = z.object({
  name: z.string().trim().min(1, "請填寫中藥正名"),
  aliases: z.array(z.string().trim()).default([]),
  pinyinFull: z.string().trim().default(""),
  pinyinInitials: z.string().trim().default(""),
  jyutpingInitials: z.string().trim().default(""),
  category: z.string().trim().default("其他"),
  properties: z.string().trim().default(""),
  drawerCode: z.string().trim().default(""),
  stockFen: z.number().int().min(0).default(1000),
  lowStockFen: z.number().int().min(0).default(300),
  defaultDoseFen: z.number().int().min(1).default(30),
  maxDoseFen: z.number().int().min(1).default(100),
  defaultPrep: z.string().trim().default("normal"),
  unitPricePerQianCents: z.number().int().min(0).default(600),
  isPrecious: z.boolean().default(false),
  preciousSurchargeCents: z.number().int().min(0).default(0),
  preciousSurchargeMode: z.enum(["per_qian", "per_dose"]).default("per_qian"),
  isSchedule1: z.boolean().default(false),
  pregnancyRisk: z.enum(["none", "caution", "contraindicated"]).default("none"),
  incompatibilityGroup: z.string().trim().default(""),
  notes: z.string().trim().default(""),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const db = getDb();
  const herbRows = db
    .select()
    .from(herbs)
    .orderBy(asc(herbs.drawerCode), asc(herbs.name))
    .all();

  const rules = db.select().from(herbIncompatibilities).all();

  const mapped = herbRows.map((h) => ({
    ...h,
    aliases: JSON.parse(h.aliasesJson) as string[],
  }));

  const lowStockCount = mapped.filter(
    (h) => h.isActive && h.stockFen <= h.lowStockFen
  ).length;

  return NextResponse.json({
    herbs: mapped,
    incompatibilities: rules,
    lowStockCount,
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = createHerbSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "藥材資料格式不正確" },
      { status: 400 }
    );
  }

  const db = getDb();
  try {
    const created = db
      .insert(herbs)
      .values({
        name: parsed.data.name,
        aliasesJson: JSON.stringify(
          parsed.data.aliases.filter((a) => a.length > 0)
        ),
        pinyinFull: parsed.data.pinyinFull,
        pinyinInitials: parsed.data.pinyinInitials,
        jyutpingInitials: parsed.data.jyutpingInitials,
        category: parsed.data.category,
        properties: parsed.data.properties,
        drawerCode: parsed.data.drawerCode,
        stockFen: parsed.data.stockFen,
        lowStockFen: parsed.data.lowStockFen,
        defaultDoseFen: parsed.data.defaultDoseFen,
        maxDoseFen: parsed.data.maxDoseFen,
        defaultPrep: parsed.data.defaultPrep,
        unitPricePerQianCents: parsed.data.unitPricePerQianCents,
        isPrecious: parsed.data.isPrecious,
        preciousSurchargeCents: parsed.data.preciousSurchargeCents,
        preciousSurchargeMode: parsed.data.preciousSurchargeMode,
        isSchedule1: parsed.data.isSchedule1,
        pregnancyRisk: parsed.data.pregnancyRisk,
        incompatibilityGroup: parsed.data.incompatibilityGroup,
        isActive: true,
        notes: parsed.data.notes,
        updatedAt: new Date().toISOString(),
      })
      .returning()
      .get();

    return NextResponse.json(
      {
        herb: {
          ...created,
          aliases: JSON.parse(created.aliasesJson) as string[],
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "中藥名稱已存在，請檢查是否重複新增。" },
      { status: 409 }
    );
  }
}
