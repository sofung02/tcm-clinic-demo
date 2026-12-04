"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import PrintToolbar from "@/components/PrintToolbar";
import { PAYMENT_METHOD_LABEL } from "@/lib/tcm-constants";
import { formatHKD } from "@/lib/tcm-units";

interface ReceiptPrintData {
  visit: {
    id: number;
    visitDate: string;
    syndrome: string;
    chiefComplaint: string;
  };
  patient: {
    patientCode: string;
    nameZh: string;
    nameEn: string;
    hkid: string;
  };
  prescription: {
    doseCount: number;
    isDecocted: boolean;
  } | null;
  receipt: {
    receiptNo: string;
    pricingMode: string;
    consultationFeeCents: number;
    baseHerbFeeCents: number;
    preciousSurchargeCents: number;
    decoctionFeeTotalCents: number;
    discountCents: number;
    manualAdjustmentCents: number;
    totalCents: number;
    paymentMethod: string;
    issuedAt: string;
    notes: string;
  } | null;
  settings: {
    clinicNameZh: string;
    clinicNameEn: string;
    practitionerName: string;
    cmpRegNo: string;
    clinicAddress: string;
    clinicPhone: string;
  };
}

export default function PrintReceiptPage() {
  const params = useParams<{ visitId: string }>();
  const router = useRouter();
  const [data, setData] = useState<ReceiptPrintData | null>(null);
  const [paperSize, setPaperSize] = useState<"a5" | "a4">("a5");
  const [includeDiagnosis, setIncludeDiagnosis] = useState(true);
  const [includeHkid, setIncludeHkid] = useState(true);

  useEffect(() => {
    fetch(`/api/visits/${params.visitId}`)
      .then((r) => {
        if (r.status === 401) {
          router.replace("/login");
          return null;
        }
        return r.json();
      })
      .then((d: ReceiptPrintData | null) => {
        if (d) setData(d);
      });
  }, [params.visitId, router]);

  if (!data || !data.receipt) {
    return (
      <div className="p-10 text-center text-sm text-[#53605A]">
        載入收據資料中（請先確認並鎖定診症病歷以產生正式收據）…
      </div>
    );
  }

  const r = data.receipt;
  const s = data.settings;

  return (
    <div className="min-h-screen bg-[#EFEAE0] pb-12">
      <PrintToolbar
        paperSize={paperSize}
        onPaperSizeChange={setPaperSize}
        extraControls={
          <div className="flex items-center gap-3 text-xs text-[#38443F]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeDiagnosis}
                onChange={(e) => setIncludeDiagnosis(e.target.checked)}
                className="accent-[#1F4E43]"
              />
              顯示中醫診斷（供醫療保險索償）
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeHkid}
                onChange={(e) => setIncludeHkid(e.target.checked)}
                className="accent-[#1F4E43]"
              />
              顯示香港身份證號
            </label>
          </div>
        }
      />

      <div className="py-8 px-4 flex justify-center">
        <article
          className={`print-sheet bg-white text-black border border-[#CFC6B5] shadow-md p-8 flex flex-col justify-between ${
            paperSize === "a5" ? "print-a5-sheet" : "print-a4-sheet"
          }`}
        >
          <div className="space-y-5">
            <header className="text-center border-b-2 border-black pb-3 space-y-0.5">
              <h1 className="font-serif text-xl font-bold tracking-widest">
                {s.clinicNameZh}
              </h1>
              {s.clinicNameEn && (
                <div className="text-[11px] text-neutral-700">
                  {s.clinicNameEn}
                </div>
              )}
              <div className="text-[11px] text-neutral-700">
                {s.clinicAddress}　電話：{s.clinicPhone}
              </div>
              <div className="pt-1.5 font-serif text-base font-bold tracking-widest">
                正式收據 / OFFICIAL RECEIPT
              </div>
            </header>

            <div className="grid grid-cols-2 gap-y-1.5 text-xs">
              <div>
                <span className="font-semibold">收據編號 Receipt No.：</span>
                <span className="font-mono">{r.receiptNo}</span>
              </div>
              <div className="text-right">
                <span className="font-semibold">日期 Date：</span>
                {new Date(r.issuedAt).toLocaleDateString("zh-HK")}
              </div>
              <div>
                <span className="font-semibold">病人姓名 Patient：</span>
                {data.patient.nameZh}
                {data.patient.nameEn ? ` ${data.patient.nameEn}` : ""}
              </div>
              <div className="text-right">
                <span className="font-semibold">病歷號：</span>
                <span className="font-mono">{data.patient.patientCode}</span>
              </div>
              {includeHkid && data.patient.hkid && (
                <div>
                  <span className="font-semibold">身份證 HKID：</span>
                  <span className="font-mono">{data.patient.hkid}</span>
                </div>
              )}
              {includeDiagnosis && (
                <div className="col-span-2 pt-1">
                  <span className="font-semibold">中醫診斷 Diagnosis：</span>
                  {data.visit.syndrome || data.visit.chiefComplaint || "中醫內科診治"}
                </div>
              )}
            </div>

            <table className="w-full text-left border-collapse text-xs border-y border-black">
              <thead>
                <tr className="border-b border-black bg-neutral-100">
                  <th className="py-2 px-2">收費項目 Description</th>
                  <th className="py-2 px-2 text-right">金額 Amount (HKD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-300">
                <tr>
                  <td className="py-2 px-2">中醫內科診金 Consultation Fee</td>
                  <td className="py-2 px-2 text-right font-mono">
                    {formatHKD(r.consultationFeeCents, true)}
                  </td>
                </tr>
                {r.baseHerbFeeCents > 0 && (
                  <tr>
                    <td className="py-2 px-2">
                      中藥飲片藥費 Chinese Herbal Medicine（
                      {data.prescription?.doseCount ?? 0} 劑）
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {formatHKD(r.baseHerbFeeCents, true)}
                    </td>
                  </tr>
                )}
                {r.preciousSurchargeCents > 0 && (
                  <tr>
                    <td className="py-2 px-2">
                      貴細中藥加收 Precious Herbs Surcharge
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {formatHKD(r.preciousSurchargeCents, true)}
                    </td>
                  </tr>
                )}
                {r.decoctionFeeTotalCents > 0 && (
                  <tr>
                    <td className="py-2 px-2">
                      中藥代煎費 Decoction Service（
                      {data.prescription?.doseCount ?? 0} 劑）
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {formatHKD(r.decoctionFeeTotalCents, true)}
                    </td>
                  </tr>
                )}
                {r.discountCents > 0 && (
                  <tr>
                    <td className="py-2 px-2">折扣 Discount</td>
                    <td className="py-2 px-2 text-right font-mono">
                      -{formatHKD(r.discountCents, true)}
                    </td>
                  </tr>
                )}
                {r.manualAdjustmentCents !== 0 && (
                  <tr>
                    <td className="py-2 px-2">費用調整 Adjustment</td>
                    <td className="py-2 px-2 text-right font-mono">
                      {formatHKD(r.manualAdjustmentCents, true)}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-black font-bold text-sm">
                  <td className="py-2.5 px-2">
                    實收總額 Total Paid（
                    {PAYMENT_METHOD_LABEL[r.paymentMethod] ?? r.paymentMethod}）
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono">
                    {formatHKD(r.totalCents, true)}
                  </td>
                </tr>
              </tfoot>
            </table>

            {r.notes && (
              <div className="text-xs text-neutral-700">備註：{r.notes}</div>
            )}
          </div>

          <footer className="mt-8 pt-4 border-t border-black flex items-end justify-between text-xs">
            <div className="space-y-0.5">
              <div>
                <span className="font-semibold">主診註冊中醫：</span>
                {s.practitionerName}
              </div>
              <div>
                <span className="font-semibold">
                  香港中醫藥管理委員會註冊編號 (CMP Reg. No.)：
                </span>
                <span className="font-mono">{s.cmpRegNo}</span>
              </div>
            </div>
            <div className="text-center">
              <div className="w-36 border-b border-black h-10 mb-1" />
              <div className="text-[11px]">醫師簽署及診所蓋印</div>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
