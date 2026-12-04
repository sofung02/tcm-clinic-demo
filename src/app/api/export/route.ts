import { asc, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  herbPurchaseBatches,
  herbs,
  patients,
  receipts,
  visits,
} from "@/db/schema";
import { toCsvWithBom } from "@/lib/csv";
import { requireApiAuth } from "@/lib/server-auth";
import { PAYMENT_METHOD_LABEL, PREGNANCY_STATUS_LABEL } from "@/lib/tcm-constants";
import { centsToDollars, fenToGrams, formatFen } from "@/lib/tcm-units";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "receipts";
  const db = getDb();
  const gramsPerTael = auth.settings.gramsPerTael;
  const stamp = new Date().toISOString().slice(0, 10);

  let csv = "";
  let filename = `export-${stamp}.csv`;

  if (type === "receipts") {
    const rows = db
      .select({
        receiptNo: receipts.receiptNo,
        issuedAt: receipts.issuedAt,
        patientCode: patients.patientCode,
        patientName: patients.nameZh,
        syndrome: visits.syndrome,
        pricingMode: receipts.pricingMode,
        consultationFeeCents: receipts.consultationFeeCents,
        baseHerbFeeCents: receipts.baseHerbFeeCents,
        preciousSurchargeCents: receipts.preciousSurchargeCents,
        decoctionFeeTotalCents: receipts.decoctionFeeTotalCents,
        discountCents: receipts.discountCents,
        manualAdjustmentCents: receipts.manualAdjustmentCents,
        totalCents: receipts.totalCents,
        paymentMethod: receipts.paymentMethod,
        voided: receipts.voided,
        notes: receipts.notes,
      })
      .from(receipts)
      .innerJoin(visits, eq(receipts.visitId, visits.id))
      .innerJoin(patients, eq(visits.patientId, patients.id))
      .orderBy(desc(receipts.issuedAt))
      .all();

    csv = toCsvWithBom(
      [
        "收據編號",
        "開立時間",
        "病歷編號",
        "病人姓名",
        "辨證",
        "計價模式",
        "診金(HKD)",
        "基本藥費(HKD)",
        "貴細藥加收(HKD)",
        "代煎費(HKD)",
        "折扣(HKD)",
        "手動調整(HKD)",
        "實收總額(HKD)",
        "付款方式",
        "狀態",
        "備註",
      ],
      rows.map((r) => [
        r.receiptNo,
        r.issuedAt,
        r.patientCode,
        r.patientName,
        r.syndrome,
        r.pricingMode === "flat_per_dose" ? "每劑定價" : "逐味按重",
        centsToDollars(r.consultationFeeCents).toFixed(2),
        centsToDollars(r.baseHerbFeeCents).toFixed(2),
        centsToDollars(r.preciousSurchargeCents).toFixed(2),
        centsToDollars(r.decoctionFeeTotalCents).toFixed(2),
        centsToDollars(r.discountCents).toFixed(2),
        centsToDollars(r.manualAdjustmentCents).toFixed(2),
        centsToDollars(r.totalCents).toFixed(2),
        PAYMENT_METHOD_LABEL[r.paymentMethod] ?? r.paymentMethod,
        r.voided ? "已作廢" : "有效",
        r.notes,
      ])
    );
    filename = `clinic-receipts-${stamp}.csv`;
  } else if (type === "purchases") {
    const rows = db
      .select({
        purchaseDate: herbPurchaseBatches.purchaseDate,
        herbName: herbs.name,
        drawerCode: herbs.drawerCode,
        supplierName: herbPurchaseBatches.supplierName,
        batchNumber: herbPurchaseBatches.batchNumber,
        invoiceNumber: herbPurchaseBatches.invoiceNumber,
        quantityFen: herbPurchaseBatches.quantityFen,
        totalCostCents: herbPurchaseBatches.totalCostCents,
        expiryDate: herbPurchaseBatches.expiryDate,
        notes: herbPurchaseBatches.notes,
      })
      .from(herbPurchaseBatches)
      .innerJoin(herbs, eq(herbPurchaseBatches.herbId, herbs.id))
      .orderBy(desc(herbPurchaseBatches.purchaseDate))
      .all();

    csv = toCsvWithBom(
      [
        "進貨日期",
        "中藥名稱",
        "百子櫃位",
        "供應商",
        "批號",
        "發票編號",
        "進貨重量(兩/錢)",
        "折合克數(g)",
        "進貨金額(HKD)",
        "有效日期",
        "備註",
      ],
      rows.map((r) => [
        r.purchaseDate,
        r.herbName,
        r.drawerCode,
        r.supplierName,
        r.batchNumber,
        r.invoiceNumber,
        formatFen(r.quantityFen),
        fenToGrams(r.quantityFen, gramsPerTael),
        centsToDollars(r.totalCostCents).toFixed(2),
        r.expiryDate,
        r.notes,
      ])
    );
    filename = `herb-purchases-${stamp}.csv`;
  } else if (type === "patients") {
    const rows = db
      .select()
      .from(patients)
      .orderBy(asc(patients.patientCode))
      .all();

    csv = toCsvWithBom(
      [
        "病歷編號",
        "中文姓名",
        "英文姓名",
        "電話",
        "香港身份證",
        "出生日期",
        "性別",
        "過敏史",
        "懷孕/哺乳狀態",
        "既往病史",
        "緊急聯絡人",
        "建檔日期",
      ],
      rows.map((p) => [
        p.patientCode,
        p.nameZh,
        p.nameEn,
        p.phone,
        p.hkid,
        p.dob,
        p.gender === "male"
          ? "男"
          : p.gender === "female"
            ? "女"
            : p.gender === "other"
              ? "其他"
              : "未填寫",
        p.allergies,
        PREGNANCY_STATUS_LABEL[p.pregnancyStatus] ?? p.pregnancyStatus,
        p.medicalHistory,
        p.emergencyContact,
        p.createdAt.slice(0, 10),
      ])
    );
    filename = `patients-${stamp}.csv`;
  } else if (type === "inventory") {
    const rows = db
      .select()
      .from(herbs)
      .orderBy(asc(herbs.drawerCode), asc(herbs.name))
      .all();

    csv = toCsvWithBom(
      [
        "百子櫃位",
        "中藥正名",
        "香港別名",
        "分類",
        "現存重量(兩/錢)",
        "折合克數(g)",
        "低庫存線",
        "低庫存狀態",
        "每錢售價(HKD)",
        "貴細藥",
        "附表1毒性",
      ],
      rows.map((h) => [
        h.drawerCode,
        h.name,
        (JSON.parse(h.aliasesJson) as string[]).join(" / "),
        h.category,
        formatFen(h.stockFen),
        fenToGrams(h.stockFen, gramsPerTael),
        formatFen(h.lowStockFen),
        h.stockFen <= h.lowStockFen ? "低庫存" : "正常",
        centsToDollars(h.unitPricePerQianCents).toFixed(2),
        h.isPrecious ? "是" : "否",
        h.isSchedule1 ? "附表1" : "",
      ])
    );
    filename = `herb-inventory-${stamp}.csv`;
  } else {
    return NextResponse.json({ error: "不支援的匯出類型" }, { status: 400 });
  }

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
