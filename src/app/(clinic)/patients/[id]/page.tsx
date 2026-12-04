"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  AlertTriangle,
  Stethoscope,
  Copy,
  Edit3,
  Printer,
  FileCheck2,
  Lock,
  Check,
  X,
} from "lucide-react";
import {
  PAYMENT_METHOD_LABEL,
  PREGNANCY_STATUS_LABEL,
  PREP_METHOD_LABEL,
} from "@/lib/tcm-constants";
import { formatFen, formatHKD } from "@/lib/tcm-units";

interface PatientDetail {
  id: number;
  patientCode: string;
  nameZh: string;
  nameEn: string;
  phone: string;
  hkid: string;
  dob: string;
  gender: string;
  allergies: string;
  pregnancyStatus: "none" | "pregnant" | "breastfeeding";
  medicalHistory: string;
  emergencyContact: string;
  notes: string;
}

interface VisitTimelineItem {
  id: number;
  visitDate: string;
  status: string;
  chiefComplaint: string;
  tongueTags: string[];
  tongueNote: string;
  pulseTags: string[];
  pulseNote: string;
  syndrome: string;
  treatmentPrinciple: string;
  finalizedAt: string | null;
  prescription: {
    formulaName: string;
    doseCount: number;
    isDecocted: boolean;
    items: Array<{
      id: number;
      herbNameSnapshot: string;
      doseFen: number;
      prepMethod: string;
      isSchedule1Snapshot: boolean;
    }>;
  } | null;
  receipt: {
    receiptNo: string;
    totalCents: number;
    paymentMethod: string;
  } | null;
  addenda: Array<{
    id: number;
    reason: string;
    content: string;
    createdAt: string;
  }>;
  certificates: Array<{
    id: number;
    certNo: string;
    certType: string;
    restDays: number;
  }>;
}

export default function PatientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [patient, setPatient] = useState<PatientDetail | null>(null);
  const [visits, setVisits] = useState<VisitTimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<PatientDetail | null>(null);

  const loadDetail = useCallback(async () => {
    const res = await fetch(`/api/patients/${params.id}`);
    if (res.status === 401) {
      router.replace("/login");
      return;
    }
    if (!res.ok) {
      setLoading(false);
      return;
    }
    const data = await res.json();
    setPatient(data.patient);
    setEditForm(data.patient);
    setVisits(data.visits ?? []);
    setLoading(false);
  }, [params.id, router]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function startVisit(cloneFromVisitId?: number) {
    if (!patient) return;
    setBusyAction(cloneFromVisitId ? `clone-${cloneFromVisitId}` : "new");
    try {
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: patient.id,
          ...(cloneFromVisitId ? { cloneFromVisitId } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok && data.visit?.id) {
        router.push(`/visits/${data.visit.id}`);
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!editForm) return;
    setBusyAction("save-profile");
    try {
      const res = await fetch(`/api/patients/${editForm.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameZh: editForm.nameZh,
          nameEn: editForm.nameEn,
          phone: editForm.phone,
          hkid: editForm.hkid,
          dob: editForm.dob,
          gender: editForm.gender,
          allergies: editForm.allergies,
          pregnancyStatus: editForm.pregnancyStatus,
          medicalHistory: editForm.medicalHistory,
          emergencyContact: editForm.emergencyContact,
          notes: editForm.notes,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setPatient(data.patient);
        setEditForm(data.patient);
        setEditing(false);
      }
    } finally {
      setBusyAction(null);
    }
  }

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-[#7B8580]">
        載入病人檔案中…
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="p-10 text-center space-y-3">
        <p className="text-sm text-[#53605A]">找不到該病人檔案</p>
        <Link
          href="/patients"
          className="text-sm text-[#1F4E43] underline font-medium"
        >
          返回病人名冊
        </Link>
      </div>
    );
  }

  const hasSafetyAlert =
    patient.pregnancyStatus !== "none" || Boolean(patient.allergies.trim());

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top breadcrumb & primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/patients"
          className="inline-flex items-center gap-1.5 text-sm text-[#53605A] hover:text-[#1F4E43]"
        >
          <ArrowLeft className="w-4 h-4" />
          返回病人名冊
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CFC6B5] bg-[#FFFDF9] hover:bg-[#EFEAE0] text-xs font-medium text-[#38443F] cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            {editing ? "取消編輯" : "編輯基本資料"}
          </button>
          <button
            id="btn-patient-new-visit"
            type="button"
            disabled={busyAction !== null}
            onClick={() => startVisit()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-sm font-medium shadow-xs cursor-pointer"
          >
            <Stethoscope className="w-4 h-4" />
            {busyAction === "new" ? "開啟中…" : "開始新診症"}
          </button>
        </div>
      </div>

      {/* Prominent Clinical Safety Banner */}
      {hasSafetyAlert && (
        <div
          role="alert"
          className="px-5 py-3.5 rounded-xl bg-[#FDF1EF] border border-[#E5B4AC] flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#9B2C22]"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            臨床用藥安全警示
          </div>
          {patient.pregnancyStatus !== "none" && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#B43B2E] text-white text-xs font-semibold">
              {PREGNANCY_STATUS_LABEL[patient.pregnancyStatus]}
            </span>
          )}
          {patient.allergies && (
            <span className="text-xs font-medium">
              過敏史：{patient.allergies}
            </span>
          )}
        </div>
      )}

      {/* Patient Profile Card */}
      <section className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-6 shadow-2xs">
        {editing && editForm ? (
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  中文姓名 *
                </label>
                <input
                  required
                  value={editForm.nameZh}
                  onChange={(e) =>
                    setEditForm({ ...editForm, nameZh: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  英文姓名
                </label>
                <input
                  value={editForm.nameEn}
                  onChange={(e) =>
                    setEditForm({ ...editForm, nameEn: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  電話
                </label>
                <input
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, phone: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  香港身份證
                </label>
                <input
                  value={editForm.hkid}
                  onChange={(e) =>
                    setEditForm({ ...editForm, hkid: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  出生日期
                </label>
                <input
                  type="date"
                  value={editForm.dob}
                  onChange={(e) =>
                    setEditForm({ ...editForm, dob: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  懷孕 / 哺乳狀態
                </label>
                <select
                  value={editForm.pregnancyStatus}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      pregnancyStatus: e.target
                        .value as PatientDetail["pregnancyStatus"],
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                >
                  <option value="none">無</option>
                  <option value="pregnant">懷孕中</option>
                  <option value="breastfeeding">哺乳期</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  過敏史
                </label>
                <input
                  value={editForm.allergies}
                  onChange={(e) =>
                    setEditForm({ ...editForm, allergies: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  既往病史 / 備註
                </label>
                <textarea
                  rows={2}
                  value={editForm.medicalHistory}
                  onChange={(e) =>
                    setEditForm({ ...editForm, medicalHistory: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditForm(patient);
                  setEditing(false);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CFC6B5] text-xs cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                取消
              </button>
              <button
                type="submit"
                disabled={busyAction === "save-profile"}
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-[#1F4E43] text-white text-xs font-medium cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                儲存修改
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-baseline gap-3">
                <h1 className="font-serif text-2xl font-semibold text-[#1E2421]">
                  {patient.nameZh}
                </h1>
                {patient.nameEn && (
                  <span className="text-sm text-[#53605A]">
                    {patient.nameEn}
                  </span>
                )}
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#EFEAE0] text-[#53605A]">
                  {patient.patientCode}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#53605A]">
                <span>電話：{patient.phone || "未填寫"}</span>
                <span>HKID：{patient.hkid || "未填寫"}</span>
                <span>出生日期：{patient.dob || "未填寫"}</span>
                <span>
                  性別：
                  {patient.gender === "male"
                    ? "男"
                    : patient.gender === "female"
                      ? "女"
                      : "未填寫"}
                </span>
              </div>
              {patient.medicalHistory && (
                <p className="text-xs text-[#38443F] pt-2">
                  <span className="font-semibold text-[#53605A]">
                    既往病史：
                  </span>
                  {patient.medicalHistory}
                </p>
              )}
            </div>

            <div className="text-right shrink-0">
              <div className="text-xs text-[#7B8580]">累計診症次數</div>
              <div className="font-serif text-2xl font-semibold text-[#1F4E43]">
                {visits.length} 次
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Visit Timeline */}
      <section className="space-y-4">
        <h2 className="font-serif text-lg font-semibold text-[#1E2421]">
          歷次診症及處方紀錄（時間軸）
        </h2>

        {visits.length === 0 ? (
          <div className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-10 text-center text-sm text-[#7B8580]">
            尚無診症紀錄，請按右上角「開始新診症」。
          </div>
        ) : (
          <div className="space-y-4">
            {visits.map((v) => (
              <article
                key={v.id}
                className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-5 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-[#1E2421]">
                      {new Date(v.visitDate).toLocaleString("zh-HK", {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        v.status === "finalized"
                          ? "bg-[#E6F0EC] text-[#1F4E43]"
                          : "bg-[#FEF7E8] text-[#9A5D12]"
                      }`}
                    >
                      {v.status === "finalized" && <Lock className="w-3 h-3" />}
                      {v.status === "finalized" ? "已鎖定病歷" : "草稿未完成"}
                    </span>
                    {v.receipt && (
                      <span className="text-xs text-[#53605A]">
                        收據 {v.receipt.receiptNo} ·{" "}
                        {formatHKD(v.receipt.totalCents)}（
                        {PAYMENT_METHOD_LABEL[v.receipt.paymentMethod] ??
                          v.receipt.paymentMethod}
                        ）
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => startVisit(v.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E6F0EC] hover:bg-[#D5E6DF] text-[#1F4E43] text-xs font-semibold transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {busyAction === `clone-${v.id}`
                        ? "複製中…"
                        : "複診沿用加減"}
                    </button>
                    <Link
                      href={`/visits/${v.id}`}
                      className="px-3 py-1.5 rounded-lg border border-[#CFC6B5] hover:bg-[#EFEAE0] text-xs font-medium text-[#38443F]"
                    >
                      {v.status === "finalized" ? "檢視 / 新增附註" : "繼續編輯"}
                    </Link>
                    {v.status === "finalized" && (
                      <>
                        <Link
                          href={`/print/prescription/${v.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CFC6B5] hover:bg-[#EFEAE0] text-xs text-[#38443F]"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          處方/執藥單
                        </Link>
                        <Link
                          href={`/print/receipt/${v.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CFC6B5] hover:bg-[#EFEAE0] text-xs text-[#38443F]"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          收據
                        </Link>
                      </>
                    )}
                  </div>
                </div>

                {/* Clinical notes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <div>
                      <span className="font-semibold text-[#53605A]">主訴：</span>
                      <span className="text-[#1E2421]">
                        {v.chiefComplaint || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#53605A]">舌象：</span>
                      <span className="text-[#1E2421]">
                        {[...v.tongueTags, v.tongueNote]
                          .filter(Boolean)
                          .join("、") || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#53605A]">脈象：</span>
                      <span className="text-[#1E2421]">
                        {[...v.pulseTags, v.pulseNote]
                          .filter(Boolean)
                          .join("、") || "—"}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div>
                      <span className="font-semibold text-[#53605A]">辨證：</span>
                      <span className="text-[#1F4E43] font-medium">
                        {v.syndrome || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#53605A]">治法：</span>
                      <span className="text-[#1E2421]">
                        {v.treatmentPrinciple || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Prescription Grid */}
                {v.prescription && v.prescription.items.length > 0 && (
                  <div className="bg-[#F7F4EE]/80 border border-[#E4DDD0] rounded-lg p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1F4E43]">
                        處方組成
                        {v.prescription.formulaName
                          ? `（${v.prescription.formulaName}）`
                          : ""}
                      </span>
                      <span className="text-[#53605A] font-medium">
                        共 {v.prescription.items.length} 味 ·{" "}
                        {v.prescription.doseCount} 劑
                        {v.prescription.isDecocted ? "（代煎）" : "（自煎）"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 text-xs">
                      {v.prescription.items.map((item) => (
                        <div
                          key={item.id}
                          className="px-2.5 py-1.5 rounded bg-[#FFFDF9] border border-[#E4DDD0] flex items-center justify-between gap-1"
                        >
                          <span className="font-medium text-[#1E2421] truncate">
                            {item.herbNameSnapshot}
                            {item.prepMethod !== "normal" && (
                              <span className="ml-1 text-[10px] text-[#9A5D12]">
                                ({PREP_METHOD_LABEL[item.prepMethod] ?? item.prepMethod})
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-[#1F4E43] shrink-0">
                            {formatFen(item.doseFen)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* CMCHK Addenda */}
                {v.addenda.length > 0 && (
                  <div className="border-l-2 border-[#8C6A32] pl-3 space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#8C6A32]">
                      CMCHK 病歷附註（{v.addenda.length}）
                    </div>
                    {v.addenda.map((a) => (
                      <div key={a.id} className="text-xs text-[#38443F]">
                        <span className="font-mono text-[11px] text-[#7B8580]">
                          [{new Date(a.createdAt).toLocaleString("zh-HK")}]
                        </span>{" "}
                        <span className="font-medium">原因：{a.reason}</span> —{" "}
                        {a.content}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
