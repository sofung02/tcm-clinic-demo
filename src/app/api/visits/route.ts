import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import {
  herbs,
  patients,
  prescriptionItems,
  prescriptions,
  visits,
} from "@/db/schema";
import { requireApiAuth } from "@/lib/server-auth";

const createVisitSchema = z.object({
  patientId: z.number().int().positive(),
  cloneFromVisitId: z.number().int().positive().optional(),
});

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const parsed = createVisitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "請指定有效的病人編號" },
      { status: 400 }
    );
  }

  const db = getDb();
  const patient = db
    .select()
    .from(patients)
    .where(eq(patients.id, parsed.data.patientId))
    .get();
  if (!patient) {
    return NextResponse.json({ error: "找不到病人檔案" }, { status: 404 });
  }

  const now = new Date().toISOString();

  const createdVisit = db.transaction((tx) => {
    let sourceVisit: typeof visits.$inferSelect | undefined;
    let sourceRx: typeof prescriptions.$inferSelect | undefined;
    let sourceItems: Array<typeof prescriptionItems.$inferSelect> = [];

    if (parsed.data.cloneFromVisitId) {
      sourceVisit = tx
        .select()
        .from(visits)
        .where(eq(visits.id, parsed.data.cloneFromVisitId))
        .get();
      if (sourceVisit) {
        sourceRx = tx
          .select()
          .from(prescriptions)
          .where(eq(prescriptions.visitId, sourceVisit.id))
          .get();
        if (sourceRx) {
          sourceItems = tx
            .select()
            .from(prescriptionItems)
            .where(eq(prescriptionItems.prescriptionId, sourceRx.id))
            .orderBy(prescriptionItems.sortOrder)
            .all();
        }
      }
    }

    const visit = tx
      .insert(visits)
      .values({
        patientId: patient.id,
        visitDate: now,
        status: "draft",
        chiefComplaint: sourceVisit?.chiefComplaint ?? "",
        historyOfPresentIllness: "",
        tongueTagsJson: sourceVisit?.tongueTagsJson ?? "[]",
        tongueNote: sourceVisit?.tongueNote ?? "",
        pulseTagsJson: sourceVisit?.pulseTagsJson ?? "[]",
        pulseNote: sourceVisit?.pulseNote ?? "",
        syndrome: sourceVisit?.syndrome ?? "",
        treatmentPrinciple: sourceVisit?.treatmentPrinciple ?? "",
        clinicalNotes: "",
        clonedFromVisitId: sourceVisit?.id ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();

    const rx = tx
      .insert(prescriptions)
      .values({
        visitId: visit.id,
        formulaName: sourceRx?.formulaName ?? "",
        doseCount: sourceRx?.doseCount ?? 3,
        administrationNote:
          sourceRx?.administrationNote ?? "每日一劑，分早晚二次飯後溫服",
        decoctionNote:
          sourceRx?.decoctionNote ??
          "清水四碗浸半小時，大火煲滾轉文火煎至一碗，溫服；翻煎用清水三碗煎至八分碗。",
        isDecocted: sourceRx?.isDecocted ?? false,
        safetyAckJson: "[]",
        updatedAt: now,
      })
      .returning()
      .get();

    if (sourceItems.length > 0) {
      sourceItems.forEach((item, idx) => {
        const currentHerb = tx
          .select()
          .from(herbs)
          .where(eq(herbs.id, item.herbId))
          .get();
        if (!currentHerb) return;
        tx.insert(prescriptionItems)
          .values({
            prescriptionId: rx.id,
            herbId: currentHerb.id,
            herbNameSnapshot: currentHerb.name,
            drawerCodeSnapshot: currentHerb.drawerCode,
            doseFen: item.doseFen,
            prepMethod: item.prepMethod,
            unitPricePerQianCentsSnapshot: currentHerb.unitPricePerQianCents,
            isPreciousSnapshot: currentHerb.isPrecious,
            preciousSurchargeCentsSnapshot: currentHerb.preciousSurchargeCents,
            preciousSurchargeModeSnapshot: currentHerb.preciousSurchargeMode,
            isSchedule1Snapshot: currentHerb.isSchedule1,
            sortOrder: idx,
          })
          .run();
      });
    }

    tx.update(patients)
      .set({ updatedAt: now })
      .where(eq(patients.id, patient.id))
      .run();

    return visit;
  });

  return NextResponse.json({ visit: createdVisit }, { status: 201 });
}
