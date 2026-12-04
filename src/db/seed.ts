import { count, eq } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { generateSessionSecret } from "@/lib/auth";
import * as schema from "./schema";
import {
  SEED_FORMULAS,
  SEED_HERBS,
  SEED_INCOMPATIBILITIES,
} from "./seed-data";

export function seedIfNeeded(db: BetterSQLite3Database<typeof schema>): void {
  const now = new Date().toISOString();

  // 1. Ensure clinic_settings singleton row (id = 1)
  const existingSettings = db
    .select()
    .from(schema.clinicSettings)
    .where(eq(schema.clinicSettings.id, 1))
    .get();

  if (!existingSettings) {
    db.insert(schema.clinicSettings)
      .values({
        id: 1,
        clinicNameZh: "仁和堂中醫診所",
        clinicNameEn: "Yan Wo Tong Chinese Medicine Clinic",
        practitionerName: "",
        cmpRegNo: "",
        clinicAddress: "",
        clinicPhone: "",
        defaultConsultationFeeCents: 15000,
        defaultFlatHerbFeePerDoseCents: 9000,
        defaultDecoctionFeePerDoseCents: 2500,
        defaultPricingMode: "flat_per_dose",
        gramsPerTael: 37.8,
        showGramsAlongside: true,
        passcodeHash: "",
        sessionSecret: generateSessionSecret(),
        idleLockMinutes: 60,
        receiptSeq: 0,
        certSeq: 0,
        patientSeq: 0,
        isSetupComplete: false,
        updatedAt: now,
      })
      .run();
  }

  // 2. Seed ~175 HK raw herbs if herbs table is empty
  const herbCount = db.select({ n: count() }).from(schema.herbs).get()?.n ?? 0;
  if (herbCount === 0) {
    db.transaction((tx) => {
      for (const h of SEED_HERBS) {
        tx.insert(schema.herbs)
          .values({
            name: h.name,
            aliasesJson: JSON.stringify(h.aliases),
            pinyinFull: h.pinyinFull,
            pinyinInitials: h.pinyinInitials,
            jyutpingInitials: h.jyutpingInitials,
            category: h.category,
            properties: h.properties,
            drawerCode: h.drawerCode,
            stockFen: 2000, // 20兩 initial stock
            lowStockFen: 300, // 3兩 low stock threshold
            defaultDoseFen: h.defaultDoseFen,
            maxDoseFen: h.maxDoseFen,
            defaultPrep: h.defaultPrep ?? "normal",
            unitPricePerQianCents: h.unitPricePerQianCents ?? 600,
            isPrecious: h.isPrecious ?? false,
            preciousSurchargeCents: h.preciousSurchargeCents ?? 0,
            preciousSurchargeMode: h.preciousSurchargeMode ?? "per_qian",
            isSchedule1: h.isSchedule1 ?? false,
            pregnancyRisk: h.pregnancyRisk ?? "none",
            incompatibilityGroup: h.incompatibilityGroup ?? "",
            isActive: true,
            notes: "",
            updatedAt: now,
          })
          .onConflictDoNothing()
          .run();
      }
    });
  }

  // 3. Seed 十八反 / 十九畏 rules if empty
  const ruleCount =
    db.select({ n: count() }).from(schema.herbIncompatibilities).get()?.n ?? 0;
  if (ruleCount === 0) {
    db.transaction((tx) => {
      for (const r of SEED_INCOMPATIBILITIES) {
        tx.insert(schema.herbIncompatibilities)
          .values({
            herbAKey: r.herbAKey,
            herbBKey: r.herbBKey,
            type: r.type,
            description: r.description,
          })
          .run();
      }
    });
  }

  // 4. Seed ~30 classic formulas if empty
  const formulaCount =
    db.select({ n: count() }).from(schema.formulaTemplates).get()?.n ?? 0;
  if (formulaCount === 0) {
    const allHerbs = db.select().from(schema.herbs).all();
    const herbMap = new Map<string, number>();
    for (const h of allHerbs) {
      herbMap.set(h.name, h.id);
    }

    db.transaction((tx) => {
      for (const f of SEED_FORMULAS) {
        const inserted = tx
          .insert(schema.formulaTemplates)
          .values({
            name: f.name,
            kind: f.kind,
            category: f.category,
            indications: f.indications,
            defaultDecoctionNote:
              f.defaultDecoctionNote ??
              "清水四碗浸半小時，大火煲滾轉文火煎至一碗，溫服；翻煎用清水三碗煎至八分碗。",
            notes: "",
            createdAt: now,
            updatedAt: now,
          })
          .returning({ id: schema.formulaTemplates.id })
          .get();

        if (!inserted) continue;

        f.items.forEach((item, idx) => {
          const herbId = herbMap.get(item.herbName);
          if (!herbId) return;
          tx.insert(schema.formulaTemplateItems)
            .values({
              templateId: inserted.id,
              herbId,
              doseFen: item.doseFen,
              prepMethod: item.prepMethod ?? "normal",
              sortOrder: idx,
            })
            .run();
        });
      }
    });
  }
}
