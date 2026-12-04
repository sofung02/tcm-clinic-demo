import { and, desc, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import {
  herbIncompatibilities,
  herbs,
  medicalCertificates,
  patients,
  prescriptionItems,
  prescriptions,
  receipts,
  visitAddenda,
  visits,
} from "@/db/schema";
import { evaluatePrescriptionSafety } from "@/lib/tcm-safety";
import {
  requireApiAuth,
  sanitizeSettingsForClient,
} from "@/lib/server-auth";

export const dynamic = "force-dynamic";

const patchVisitSchema = z.object({
  chiefComplaint: z.string().optional(),
  historyOfPresentIllness: z.string().optional(),
  tongueTags: z.array(z.string()).optional(),
  tongueNote: z.string().optional(),
  pulseTags: z.array(z.string()).optional(),
  pulseNote: z.string().optional(),
  syndrome: z.string().optional(),
  treatmentPrinciple: z.string().optional(),
  clinicalNotes: z.string().optional(),
  prescription: z
    .object({
      formulaName: z.string().optional(),
      doseCount: z.number().int().min(1).max(60).optional(),
      administrationNote: z.string().optional(),
      decoctionNote: z.string().optional(),
      isDecocted: z.boolean().optional(),
      items: z
        .array(
          z.object({
            herbId: z.number().int().positive(),
            doseFen: z.number().int().min(1).max(5000),
            prepMethod: z.string().default("normal"),
          })
        )
        .optional(),
    })
    .optional(),
});

export async function GET(
  _request: Request,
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

  const patient = db
    .select()
    .from(patients)
    .where(eq(patients.id, visit.patientId))
    .get();
  if (!patient) {
    return NextResponse.json({ error: "找不到對應病人" }, { status: 404 });
  }

  const rx = db
    .select()
    .from(prescriptions)
    .where(eq(prescriptions.visitId, visit.id))
    .get();

  const rawItems = rx
    ? db
        .select()
        .from(prescriptionItems)
        .where(eq(prescriptionItems.prescriptionId, rx.id))
        .orderBy(prescriptionItems.sortOrder)
        .all()
    : [];

  const allHerbs = db.select().from(herbs).all();
  const herbMap = new Map(allHerbs.map((h) => [h.id, h]));

  const itemsWithMeta = rawItems.map((item) => {
    const h = herbMap.get(item.herbId);
    return {
      ...item,
      currentStockFen: h?.stockFen ?? 0,
      maxDoseFen: h?.maxDoseFen ?? 100,
      pregnancyRisk: (h?.pregnancyRisk ?? "none") as
        | "none"
        | "caution"
        | "contraindicated",
      incompatibilityGroup: h?.incompatibilityGroup ?? "",
      aliases: h ? (JSON.parse(h.aliasesJson) as string[]) : [],
    };
  });

  const rules = db.select().from(herbIncompatibilities).all();
  const safetyAlerts = evaluatePrescriptionSafety({
    items: itemsWithMeta.map((i) => ({
      herbId: i.herbId,
      name: i.herbNameSnapshot,
      aliases: i.aliases,
      doseFen: i.doseFen,
      maxDoseFen: i.maxDoseFen,
      isSchedule1: i.isSchedule1Snapshot,
      pregnancyRisk: i.pregnancyRisk,
      incompatibilityGroup: i.incompatibilityGroup,
    })),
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

  const receipt = db
    .select()
    .from(receipts)
    .where(eq(receipts.visitId, visit.id))
    .get();
  const addenda = db
    .select()
    .from(visitAddenda)
    .where(eq(visitAddenda.visitId, visit.id))
    .orderBy(visitAddenda.createdAt)
    .all();
  const certs = db
    .select()
    .from(medicalCertificates)
    .where(eq(medicalCertificates.visitId, visit.id))
    .orderBy(desc(medicalCertificates.issuedAt))
    .all();

  // Previous finalized visit for quick reference drawer
  const prevVisit = db
    .select()
    .from(visits)
    .where(
      and(
        eq(visits.patientId, visit.patientId),
        eq(visits.status, "finalized"),
        ne(visits.id, visit.id)
      )
    )
    .orderBy(desc(visits.visitDate), desc(visits.id))
    .get();

  let previousVisitSummary = null;
  if (prevVisit) {
    const prevRx = db
      .select()
      .from(prescriptions)
      .where(eq(prescriptions.visitId, prevVisit.id))
      .get();
    const prevItems = prevRx
      ? db
          .select()
          .from(prescriptionItems)
          .where(eq(prescriptionItems.prescriptionId, prevRx.id))
          .orderBy(prescriptionItems.sortOrder)
          .all()
      : [];
    previousVisitSummary = {
      id: prevVisit.id,
      visitDate: prevVisit.visitDate,
      chiefComplaint: prevVisit.chiefComplaint,
      syndrome: prevVisit.syndrome,
      treatmentPrinciple: prevVisit.treatmentPrinciple,
      formulaName: prevRx?.formulaName ?? "",
      doseCount: prevRx?.doseCount ?? 0,
      items: prevItems,
    };
  }

  return NextResponse.json({
    visit: {
      ...visit,
      tongueTags: JSON.parse(visit.tongueTagsJson) as string[],
      pulseTags: JSON.parse(visit.pulseTagsJson) as string[],
    },
    patient,
    prescription: rx
      ? {
          ...rx,
          safetyAck: JSON.parse(rx.safetyAckJson) as Array<{
            alertId: string;
            title: string;
            reason: string;
          }>,
          items: itemsWithMeta,
        }
      : null,
    safetyAlerts,
    receipt: receipt ?? null,
    addenda,
    certificates: certs,
    previousVisit: previousVisitSummary,
    settings: sanitizeSettingsForClient(auth.settings),
  });
}

export async function PATCH(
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
  const existing = db
    .select()
    .from(visits)
    .where(eq(visits.id, visitId))
    .get();
  if (!existing) {
    return NextResponse.json({ error: "找不到診症紀錄" }, { status: 404 });
  }

  if (existing.status === "finalized") {
    return NextResponse.json(
      {
        error:
          "此病歷已依 CMCHK 指引鎖定，無法直接修改；如需補充或更正，請新增「病歷附註（Addendum）」。",
      },
      { status: 409 }
    );
  }

  const body = await request.json();
  const parsed = patchVisitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "資料格式不正確" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const data = parsed.data;

  db.transaction((tx) => {
    tx.update(visits)
      .set({
        ...(data.chiefComplaint !== undefined && {
          chiefComplaint: data.chiefComplaint,
        }),
        ...(data.historyOfPresentIllness !== undefined && {
          historyOfPresentIllness: data.historyOfPresentIllness,
        }),
        ...(data.tongueTags !== undefined && {
          tongueTagsJson: JSON.stringify(data.tongueTags),
        }),
        ...(data.tongueNote !== undefined && { tongueNote: data.tongueNote }),
        ...(data.pulseTags !== undefined && {
          pulseTagsJson: JSON.stringify(data.pulseTags),
        }),
        ...(data.pulseNote !== undefined && { pulseNote: data.pulseNote }),
        ...(data.syndrome !== undefined && { syndrome: data.syndrome }),
        ...(data.treatmentPrinciple !== undefined && {
          treatmentPrinciple: data.treatmentPrinciple,
        }),
        ...(data.clinicalNotes !== undefined && {
          clinicalNotes: data.clinicalNotes,
        }),
        updatedAt: now,
      })
      .where(eq(visits.id, visitId))
      .run();

    if (data.prescription) {
      let rx = tx
        .select()
        .from(prescriptions)
        .where(eq(prescriptions.visitId, visitId))
        .get();

      if (!rx) {
        rx = tx
          .insert(prescriptions)
          .values({
            visitId,
            formulaName: data.prescription.formulaName ?? "",
            doseCount: data.prescription.doseCount ?? 3,
            administrationNote:
              data.prescription.administrationNote ??
              "每日一劑，分早晚二次飯後溫服",
            decoctionNote:
              data.prescription.decoctionNote ??
              "清水四碗浸半小時，大火煲滾轉文火煎至一碗，溫服；翻煎用清水三碗煎至八分碗。",
            isDecocted: data.prescription.isDecocted ?? false,
            updatedAt: now,
          })
          .returning()
          .get();
      } else {
        tx.update(prescriptions)
          .set({
            ...(data.prescription.formulaName !== undefined && {
              formulaName: data.prescription.formulaName,
            }),
            ...(data.prescription.doseCount !== undefined && {
              doseCount: data.prescription.doseCount,
            }),
            ...(data.prescription.administrationNote !== undefined && {
              administrationNote: data.prescription.administrationNote,
            }),
            ...(data.prescription.decoctionNote !== undefined && {
              decoctionNote: data.prescription.decoctionNote,
            }),
            ...(data.prescription.isDecocted !== undefined && {
              isDecocted: data.prescription.isDecocted,
            }),
            updatedAt: now,
          })
          .where(eq(prescriptions.id, rx.id))
          .run();
      }

      if (data.prescription.items !== undefined) {
        tx.delete(prescriptionItems)
          .where(eq(prescriptionItems.prescriptionId, rx.id))
          .run();

        data.prescription.items.forEach((item, idx) => {
          const herb = tx
            .select()
            .from(herbs)
            .where(eq(herbs.id, item.herbId))
            .get();
          if (!herb) return;
          tx.insert(prescriptionItems)
            .values({
              prescriptionId: rx.id,
              herbId: herb.id,
              herbNameSnapshot: herb.name,
              drawerCodeSnapshot: herb.drawerCode,
              doseFen: item.doseFen,
              prepMethod: item.prepMethod || herb.defaultPrep || "normal",
              unitPricePerQianCentsSnapshot: herb.unitPricePerQianCents,
              isPreciousSnapshot: herb.isPrecious,
              preciousSurchargeCentsSnapshot: herb.preciousSurchargeCents,
              preciousSurchargeModeSnapshot: herb.preciousSurchargeMode,
              isSchedule1Snapshot: herb.isSchedule1,
              sortOrder: idx,
            })
            .run();
        });
      }
    }
  });

  return NextResponse.json({ ok: true, updatedAt: now });
}
