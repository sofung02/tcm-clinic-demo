import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { formulaTemplateItems, formulaTemplates, herbs } from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

const createFormulaSchema = z.object({
  name: z.string().trim().min(1, "請填寫方劑名稱"),
  kind: z.enum(["classic", "personal"]).default("personal"),
  category: z.string().trim().default("經驗方"),
  indications: z.string().trim().default(""),
  defaultDecoctionNote: z.string().trim().default(""),
  notes: z.string().trim().default(""),
  items: z
    .array(
      z.object({
        herbId: z.number().int().positive(),
        doseFen: z.number().int().min(1).max(5000),
        prepMethod: z.string().default("normal"),
      })
    )
    .min(1, "方劑至少須包含一味中藥"),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const db = getDb();
  const templates = db
    .select()
    .from(formulaTemplates)
    .orderBy(asc(formulaTemplates.kind), asc(formulaTemplates.name))
    .all();

  const allItems = db
    .select({
      id: formulaTemplateItems.id,
      templateId: formulaTemplateItems.templateId,
      herbId: formulaTemplateItems.herbId,
      herbName: herbs.name,
      drawerCode: herbs.drawerCode,
      doseFen: formulaTemplateItems.doseFen,
      prepMethod: formulaTemplateItems.prepMethod,
      sortOrder: formulaTemplateItems.sortOrder,
    })
    .from(formulaTemplateItems)
    .innerJoin(herbs, eq(formulaTemplateItems.herbId, herbs.id))
    .orderBy(asc(formulaTemplateItems.sortOrder))
    .all();

  const itemsByTemplate = new Map<number, typeof allItems>();
  for (const item of allItems) {
    const list = itemsByTemplate.get(item.templateId) ?? [];
    list.push(item);
    itemsByTemplate.set(item.templateId, list);
  }

  return NextResponse.json({
    formulas: templates.map((t) => ({
      ...t,
      items: itemsByTemplate.get(t.id) ?? [],
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = createFormulaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "方劑資料格式不正確" },
      { status: 400 }
    );
  }

  const db = getDb();
  const now = new Date().toISOString();

  try {
    const created = db.transaction((tx) => {
      const tpl = tx
        .insert(formulaTemplates)
        .values({
          name: parsed.data.name,
          kind: parsed.data.kind,
          category: parsed.data.category,
          indications: parsed.data.indications,
          defaultDecoctionNote: parsed.data.defaultDecoctionNote,
          notes: parsed.data.notes,
          createdAt: now,
          updatedAt: now,
        })
        .returning()
        .get();

      parsed.data.items.forEach((item, idx) => {
        tx.insert(formulaTemplateItems)
          .values({
            templateId: tpl.id,
            herbId: item.herbId,
            doseFen: item.doseFen,
            prepMethod: item.prepMethod,
            sortOrder: idx,
          })
          .run();
      });

      return tpl;
    });

    return NextResponse.json({ formula: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "此方劑名稱已存在，請使用其他名稱。" },
      { status: 409 }
    );
  }
}
