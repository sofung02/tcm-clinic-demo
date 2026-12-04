import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import {
  clinicSettings,
  herbIncompatibilities,
  herbs,
  inventoryLedger,
  patients,
  prescriptionItems,
  prescriptions,
  receipts,
  visits,
} from "@/db/schema";
import { calculateVisitPricing } from "@/lib/tcm-pricing";
import { evaluatePrescriptionSafety } from "@/lib/tcm-safety";
import { requireApiAuth } from "@/lib/server-auth";

const finalizeSchema = z.object({
  pricingMode: z.enum(["flat_per_dose", "per_herb_weight"]),
  consultationFeeCents: z.number().int().min(0),
  flatHerbFeePerDoseCents: z.number().int().min(0),
  decoctionFeePerDoseCents: z.number().int().min(0),
  discountCents: z.number().int().min(0).default(0),
  manualAdjustmentCents: z.number().int().default(0),
  paymentMethod: z
    .enum(["cash", "fps", "payme", "octopus", "card", "other"])
    .default("cash"),
  receiptNotes: z.string().default(""),
  safetyAcknowledgements: z
    .array(
      z.object({
        alertId: z.string(),
        title: z.string(),
        reason: z.string().trim().min(1),
      })
    )
    .default([]),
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

  const body = await request.json();
  const parsed = finalizeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "結算資料格式不正確" },
      { status: 400 }
    );
  }

  const db = getDb();
  const visit = db.select().from(visits).where(eq(visits.id, visitId)).get();
  if (!visit) {
    return NextResponse.json({ error: "找不到診症紀錄" }, { status: 404 });
  }
  if (visit.status === "finalized") {
    return NextResponse.json({ error: "此診症紀錄已經確認並鎖定。" }, { status: 409 });
  }

  const patient = db
    .select()
    .from(patients)
    .where(eq(patients.id, visit.patientId))
    .get();
  if (!patient) {
    return NextResponse.json({ error: "找不到病人資料" }, { status: 404 });
  }

  const rx = db
    .select()
    .from(prescriptions)
    .where(eq(prescriptions.visitId, visit.id))
    .get();

  const rxItems = rx
    ? db
        .select()
        .from(prescriptionItems)
        .where(eq(prescriptionItems.prescriptionId, rx.id))
        .orderBy(prescriptionItems.sortOrder)
        .all()
    : [];

  // Re-evaluate safety alerts server-side before finalizing
  const allHerbs = db.select().from(herbs).all();
  const herbMap = new Map(allHerbs.map((h) => [h.id, h]));
  const rules = db.select().from(herbIncompatibilities).all();

  const alerts = evaluatePrescriptionSafety({
    items: rxItems.map((i) => {
      const h = herbMap.get(i.herbId);
      return {
        herbId: i.herbId,
        name: i.herbNameSnapshot,
        aliases: h ? (JSON.parse(h.aliasesJson) as string[]) : [],
        doseFen: i.doseFen,
        maxDoseFen: h?.maxDoseFen ?? 100,
        isSchedule1: i.isSchedule1Snapshot,
        pregnancyRisk: (h?.pregnancyRisk ?? "none") as
          | "none"
          | "caution"
          | "contraindicated",
        incompatibilityGroup: h?.incompatibilityGroup ?? "",
      };
    }),
    pregnancyStatus: patient.pregnancyStatus as
      | "none"
      | "pregnant"
      | "breastfeeding",
    rules: rules.map((r) => ({
      herbAKey: r.herbAKey,
      herbBKey: r.herbBKey,
      type: r.type as "eighteen_incompatibles" | "nineteen_antagonisms",
      description: r.description,
    })),
  });

  const ackIds = new Set(parsed.data.safetyAcknowledgements.map((a) => a.alertId));
  const missingAck = alerts.filter(
    (a) => a.requiresAcknowledgement && !ackIds.has(a.id)
  );
  if (missingAck.length > 0) {
    return NextResponse.json(
      {
        error: "處方包含高危配伍、妊娠禁用或附表 1 毒性中藥警示，須由醫師填寫確認原因後方可鎖定。",
        unacknowledgedAlerts: missingAck,
      },
      { status: 422 }
    );
  }

  const doseCount = rx?.doseCount ?? 0;
  const pricing = calculateVisitPricing({
    mode: parsed.data.pricingMode,
    doseCount,
    consultationFeeCents: parsed.data.consultationFeeCents,
    flatHerbFeePerDoseCents: parsed.data.flatHerbFeePerDoseCents,
    isDecocted: rx?.isDecocted ?? false,
    decoctionFeePerDoseCents: parsed.data.decoctionFeePerDoseCents,
    discountCents: parsed.data.discountCents,
    manualAdjustmentCents: parsed.data.manualAdjustmentCents,
    items: rxItems.map((i) => ({
      herbName: i.herbNameSnapshot,
      doseFen: i.doseFen,
      unitPricePerQianCents: i.unitPricePerQianCentsSnapshot,
      isPrecious: i.isPreciousSnapshot,
      preciousSurchargeCents: i.preciousSurchargeCentsSnapshot,
      preciousSurchargeMode: i.preciousSurchargeModeSnapshot as
        | "per_qian"
        | "per_dose",
    })),
  });

  const now = new Date().toISOString();
  const year = new Date().getFullYear();

  const result = db.transaction((tx) => {
    // 1. Lock visit
    tx.update(visits)
      .set({
        status: "finalized",
        finalizedAt: now,
        updatedAt: now,
      })
      .where(eq(visits.id, visitId))
      .run();

    // 2. Save safety acknowledgements on prescription
    if (rx) {
      tx.update(prescriptions)
        .set({
          safetyAckJson: JSON.stringify(parsed.data.safetyAcknowledgements),
          updatedAt: now,
        })
        .where(eq(prescriptions.id, rx.id))
        .run();
    }

    // 3. Deduct raw herb inventory atomically & record ledger
    if (rx && doseCount > 0) {
      for (const item of rxItems) {
        const consumedFen = item.doseFen * doseCount;
        tx.update(herbs)
          .set({
            stockFen: sql`${herbs.stockFen} - ${consumedFen}`,
            updatedAt: now,
          })
          .where(eq(herbs.id, item.herbId))
          .run();

        tx.insert(inventoryLedger)
          .values({
            herbId: item.herbId,
            deltaFen: -consumedFen,
            reason: "dispense",
            referenceType: "visit",
            referenceId: visitId,
            notes: `診症 #${visitId}（${patient.nameZh}）配藥 ${doseCount} 劑`,
            createdAt: now,
          })
          .run();
      }
    }

    // 4. Generate sequential CMCHK/insurance official receipt
    const settingsRow = tx
      .select({ seq: clinicSettings.receiptSeq })
      .from(clinicSettings)
      .where(eq(clinicSettings.id, 1))
      .get();
    const nextReceiptSeq = (settingsRow?.seq ?? 0) + 1;

    tx.update(clinicSettings)
      .set({ receiptSeq: nextReceiptSeq, updatedAt: now })
      .where(eq(clinicSettings.id, 1))
      .run();

    const receiptNo = `R-${year}-${String(nextReceiptSeq).padStart(4, "0")}`;

    const receipt = tx
      .insert(receipts)
      .values({
        receiptNo,
        visitId,
        pricingMode: parsed.data.pricingMode,
        consultationFeeCents: pricing.consultationFeeCents,
        flatHerbFeePerDoseCents: parsed.data.flatHerbFeePerDoseCents,
        baseHerbFeeCents: pricing.baseHerbFeeCents,
        preciousSurchargeCents: pricing.preciousSurchargeTotalCents,
        decoctionFeePerDoseCents: parsed.data.decoctionFeePerDoseCents,
        decoctionFeeTotalCents: pricing.decoctionFeeTotalCents,
        discountCents: pricing.discountCents,
        manualAdjustmentCents: pricing.manualAdjustmentCents,
        totalCents: pricing.totalCents,
        paymentMethod: parsed.data.paymentMethod,
        issuedAt: now,
        voided: false,
        notes: parsed.data.receiptNotes,
      })
      .returning()
      .get();

    return { receipt };
  });

  return NextResponse.json({
    ok: true,
    finalizedAt: now,
    receipt: result.receipt,
  });
}
