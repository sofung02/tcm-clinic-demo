"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import PrintToolbar from "@/components/PrintToolbar";
import { PREP_METHOD_LABEL } from "@/lib/tcm-constants";
import { fenToGrams, formatFen } from "@/lib/tcm-units";

interface PrintVisitData {
  visit: {
    id: number;
    visitDate: string;
    syndrome: string;
  };
  patient: {
    patientCode: string;
    nameZh: string;
    nameEn: string;
    gender: string;
    dob: string;
  };
  prescription: {
    formulaName: string;
    doseCount: number;
    administrationNote: string;
    decoctionNote: string;
    isDecocted: boolean;
    items: Array<{
      herbId: number;
      herbNameSnapshot: string;
      drawerCodeSnapshot: string;
      doseFen: number;
      prepMethod: string;
      isSchedule1Snapshot: boolean;
    }>;
  } | null;
  settings: {
    clinicNameZh: string;
    clinicNameEn: string;
    practitionerName: string;
    cmpRegNo: string;
    clinicAddress: string;
    clinicPhone: string;
    gramsPerTael: number;
    showGramsAlongside: boolean;
  };
}

export default function PrintPrescriptionPage() {
  const params = useParams<{ visitId: string }>();
  const router = useRouter();
  const [data, setData] = useState<PrintVisitData | null>(null);
  const [paperSize, setPaperSize] = useState<"a5" | "a4">("a5");
  const [mode, setMode] = useState<"patient_rx" | "compounding">("compounding");
  const [showGrams, setShowGrams] = useState(true);

  useEffect(() => {
    fetch(`/api/visits/${params.visitId}`)
      .then((r) => {
        if (r.status === 401) {
          router.replace("/login");
          return null;
        }
        return r.json();
      })
      .then((d: PrintVisitData | null) => {
        if (!d) return;
        setData(d);
        setShowGrams(Boolean(d.settings?.showGramsAlongside));
      });
  }, [params.visitId, router]);

  const sortedItems = useMemo(() => {
    const items = data?.prescription?.items ?? [];
    if (mode === "compounding") {
      return [...items].sort((a, b) =>
        (a.drawerCodeSnapshot || "ZZZ").localeCompare(
          b.drawerCodeSnapshot || "ZZZ"
        )
      );
    }
    return items;
  }, [data, mode]);

  if (!data || !data.prescription) {
    return (
      <div className="p-10 text-center text-sm text-[#53605A]">
        載入處方資料中…
      </div>
    );
  }

  const rx = data.prescription;
  const s = data.settings;
  const hasSchedule1 = rx.items.some((i) => i.isSchedule1Snapshot);

  return (
    <div className="min-h-screen bg-[#EFEAE0] pb-12">
      <PrintToolbar
        paperSize={paperSize}
        onPaperSizeChange={setPaperSize}
        extraControls={
          <>
            <div className="inline-flex rounded-lg border border-[#CFC6B5] p-0.5 bg-[#F7F4EE] text-xs">
              <button
                type="button"
                onClick={() => setMode("compounding")}
                className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                  mode === "compounding"
                    ? "bg-[#1F4E43] text-white"
                    : "text-[#53605A]"
                }`}
              >
                執藥單（按百子櫃排序）
              </button>
              <button
                type="button"
                onClick={() => setMode("patient_rx")}
                className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                  mode === "patient_rx"
                    ? "bg-[#1F4E43] text-white"
                    : "text-[#53605A]"
                }`}
              >
                CMCHK 處方箋（病人副本）
              </button>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs text-[#38443F] cursor-pointer">
              <input
                type="checkbox"
                checked={showGrams}
                onChange={(e) => setShowGrams(e.target.checked)}
                className="accent-[#1F4E43]"
              />
              附克數(g)
            </label>
          </>
        }
      />

      <div className="py-8 px-4 flex justify-center">
        <article
          className={`print-sheet bg-white text-black border border-[#CFC6B5] shadow-md p-8 flex flex-col justify-between ${
            paperSize === "a5" ? "print-a5-sheet" : "print-a4-sheet"
          }`}
        >
          <div className="space-y-4">
            {/* Clinic Header */}
            <header className="text-center border-b-2 border-black pb-3 space-y-0.5">
              <h1 className="font-serif text-xl font-bold tracking-widest">
                {s.clinicNameZh}
              </h1>
              {s.clinicNameEn && (
                <div className="text-[11px] tracking-wide text-neutral-700">
                  {s.clinicNameEn}
                </div>
              )}
              <div className="text-[11px] text-neutral-700">
                {s.clinicAddress}　電話：{s.clinicPhone}
              </div>
              <div className="pt-1 font-serif text-base font-bold tracking-widest">
                {mode === "compounding"
                  ? "中藥飲片執藥單（按百子櫃排序）"
                  : "中醫處方箋（PRESCRIPTION）"}
              </div>
            </header>

            {/* Patient & Visit Metadata */}
            <div className="grid grid-cols-2 gap-y-1 text-xs border-b border-neutral-400 pb-2.5">
              <div>
                <span className="font-semibold">病人姓名：</span>
                {data.patient.nameZh}
                {data.patient.nameEn ? ` (${data.patient.nameEn})` : ""}
              </div>
              <div className="text-right">
                <span className="font-semibold">日期：</span>
                {new Date(data.visit.visitDate).toLocaleDateString("zh-HK")}
              </div>
              <div>
                <span className="font-semibold">病歷編號：</span>
                {data.patient.patientCode}
                {data.patient.gender === "male"
                  ? " · 男"
                  : data.patient.gender === "female"
                    ? " · 女"
                    : ""}
              </div>
              <div className="text-right">
                <span className="font-semibold">總劑數：</span>
                <span className="text-sm font-bold">{rx.doseCount} 劑</span>
                {rx.isDecocted ? "（診所代煎）" : "（自煎飲片）"}
              </div>
            </div>

            {hasSchedule1 && (
              <div className="px-3 py-1.5 border-2 border-black text-xs font-bold">
                【毒性中藥材提示】本處方含香港《中醫藥條例》附表 1 毒性中藥材，執藥及煎煮時請嚴格核對炮製規格、劑量及先煎時間。
              </div>
            )}

            {/* Herbs List */}
            {mode === "compounding" ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-black">
                    <th className="py-1.5 pr-2">櫃位</th>
                    <th className="py-1.5 pr-2">中藥飲片</th>
                    <th className="py-1.5 pr-2">單劑量</th>
                    <th className="py-1.5 pr-2">總量 ({rx.doseCount}劑)</th>
                    <th className="py-1.5">特殊煎法 / 警示</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-300">
                  {sortedItems.map((item) => {
                    const totalFen = item.doseFen * rx.doseCount;
                    return (
                      <tr key={item.herbId}>
                        <td className="py-1.5 pr-2 font-mono font-bold">
                          {item.drawerCodeSnapshot || "—"}
                        </td>
                        <td className="py-1.5 pr-2 font-semibold text-sm">
                          {item.herbNameSnapshot}
                        </td>
                        <td className="py-1.5 pr-2 font-mono">
                          {formatFen(item.doseFen)}
                          {showGrams &&
                            ` (${fenToGrams(item.doseFen, s.gramsPerTael)}g)`}
                        </td>
                        <td className="py-1.5 pr-2 font-mono font-bold">
                          {formatFen(totalFen)}
                          {showGrams &&
                            ` (${fenToGrams(totalFen, s.gramsPerTael)}g)`}
                        </td>
                        <td className="py-1.5">
                          {item.prepMethod !== "normal" && (
                            <span className="font-bold mr-1">
                              [{PREP_METHOD_LABEL[item.prepMethod]}]
                            </span>
                          )}
                          {item.isSchedule1Snapshot && (
                            <span className="font-bold underline">
                              ★附表1毒性
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="space-y-3">
                <div className="font-serif text-lg font-bold">Rp.</div>
                <div className="grid grid-cols-3 gap-x-4 gap-y-2.5 text-sm">
                  {sortedItems.map((item) => (
                    <div
                      key={item.herbId}
                      className="flex items-baseline justify-between border-b border-dotted border-neutral-400 pb-1"
                    >
                      <div>
                        <span className="font-semibold">
                          {item.herbNameSnapshot}
                        </span>
                        {item.prepMethod !== "normal" && (
                          <span className="text-[11px] ml-1">
                            ({PREP_METHOD_LABEL[item.prepMethod]})
                          </span>
                        )}
                        {item.isSchedule1Snapshot && (
                          <span className="text-[10px] font-bold ml-1">
                            [毒]
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-xs shrink-0">
                        {formatFen(item.doseFen)}
                        {showGrams && (
                          <span className="text-[10px] text-neutral-600 ml-0.5">
                            /{fenToGrams(item.doseFen, s.gramsPerTael)}g
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-right text-xs font-semibold pt-1">
                  以上共 {rx.items.length} 味，配 {rx.doseCount} 劑
                </div>
              </div>
            )}

            {/* Decoction & Administration */}
            <div className="pt-3 border-t border-neutral-400 text-xs space-y-1">
              <div>
                <span className="font-semibold">服法：</span>
                {rx.administrationNote}
              </div>
              <div>
                <span className="font-semibold">煎法：</span>
                {rx.decoctionNote}
              </div>
            </div>
          </div>

          {/* CMCHK Practitioner Signature Footer */}
          <footer className="mt-8 pt-4 border-t border-black flex items-end justify-between text-xs">
            <div className="space-y-0.5">
              <div>
                <span className="font-semibold">註冊中醫：</span>
                {s.practitionerName}
              </div>
              <div>
                <span className="font-semibold">香港註冊編號：</span>
                <span className="font-mono">{s.cmpRegNo}</span>
              </div>
            </div>
            <div className="text-center">
              <div className="w-36 border-b border-black h-8 mb-1" />
              <div className="text-[11px]">註冊中醫簽署 / 蓋印</div>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
