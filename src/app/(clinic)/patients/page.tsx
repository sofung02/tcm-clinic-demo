"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  UserPlus,
  Stethoscope,
  AlertCircle,
  Clock,
  X,
  ChevronRight,
  FileText,
} from "lucide-react";
import { PREGNANCY_STATUS_LABEL } from "@/lib/tcm-constants";

interface PatientListItem {
  id: number;
  patientCode: string;
  nameZh: string;
  nameEn: string;
  phone: string;
  hkid: string;
  dob: string;
  gender: string;
  allergies: string;
  pregnancyStatus: string;
  visitCount: number;
  lastVisitDate: string | null;
}

interface RecentVisitItem {
  id: number;
  patientId: number;
  patientNameZh: string;
  patientCode: string;
  visitDate: string;
  status: string;
  chiefComplaint: string;
  syndrome: string;
}

export default function PatientsPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [recentVisits, setRecentVisits] = useState<RecentVisitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingVisitFor, setStartingVisitFor] = useState<number | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  // New patient modal state
  const [showNewModal, setShowNewModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    nameZh: "",
    nameEn: "",
    phone: "",
    hkid: "",
    dob: "",
    gender: "unknown" as "male" | "female" | "other" | "unknown",
    allergies: "",
    pregnancyStatus: "none" as "none" | "pregnant" | "breastfeeding",
    medicalHistory: "",
    emergencyContact: "",
    notes: "",
  });

  const loadPatients = useCallback(async (q: string) => {
    try {
      const res = await fetch(
        `/api/patients${q ? `?q=${encodeURIComponent(q)}` : ""}`
      );
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      setPatients(data.patients ?? []);
      setRecentVisits(data.recentVisits ?? []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPatients(query);
    }, 140);
    return () => clearTimeout(timer);
  }, [query, loadPatients]);

  // Press "/" to jump straight to patient search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (
        e.key === "/" &&
        tag !== "INPUT" &&
        tag !== "TEXTAREA" &&
        tag !== "SELECT" &&
        !showNewModal
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showNewModal]);

  async function handleStartNewVisit(patientId: number) {
    setStartingVisitFor(patientId);
    try {
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId }),
      });
      const data = await res.json();
      if (res.ok && data.visit?.id) {
        router.push(`/visits/${data.visit.id}`);
      }
    } finally {
      setStartingVisitFor(null);
    }
  }

  async function handleCreatePatient(
    e: React.FormEvent,
    startVisitImmediately: boolean
  ) {
    e.preventDefault();
    setFormError("");
    if (!form.nameZh.trim()) {
      setFormError("請填寫病人中文姓名");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "建立病人檔案失敗");
        setCreating(false);
        return;
      }
      const newPatientId = data.patient.id as number;
      if (startVisitImmediately) {
        const visitRes = await fetch("/api/visits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patientId: newPatientId }),
        });
        const visitData = await visitRes.json();
        if (visitRes.ok && visitData.visit?.id) {
          router.push(`/visits/${visitData.visit.id}`);
          return;
        }
      }
      setShowNewModal(false);
      setForm({
        nameZh: "",
        nameEn: "",
        phone: "",
        hkid: "",
        dob: "",
        gender: "unknown",
        allergies: "",
        pregnancyStatus: "none",
        medicalHistory: "",
        emergencyContact: "",
        notes: "",
      });
      setCreating(false);
      loadPatients(query);
    } catch {
      setFormError("儲存失敗，請重試。");
      setCreating(false);
    }
  }

  function formatShortDate(iso: string | null) {
    if (!iso) return "—";
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#1E2421]">
            病人名冊與診症入口
          </h1>
          <p className="text-xs text-[#53605A] mt-0.5">
            按 <kbd className="px-1 py-0.5 rounded bg-[#EFEAE0] font-mono">/</kbd>{" "}
            快速搜尋姓名、電話、香港身份證或病歷編號，隨即開展初診或複診。
          </p>
        </div>

        <button
          id="btn-new-patient"
          type="button"
          onClick={() => {
            setFormError("");
            setShowNewModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-sm font-medium shadow-xs transition cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          新增病人檔案
        </button>
      </div>

      {/* Main Split: Patient Directory + Recent Visits */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#7B8580] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchRef}
              id="input-patient-search"
              type="search"
              placeholder="搜尋病人中文/英文姓名、電話、身份證編號或病歷號（如 P-0001）…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#CFC6B5] bg-[#FFFDF9] text-sm shadow-2xs"
            />
          </div>

          {/* Patient Table */}
          <div className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl overflow-hidden shadow-2xs">
            {loading ? (
              <div className="p-10 text-center text-sm text-[#7B8580]">
                載入病人名冊中…
              </div>
            ) : patients.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="text-sm font-medium text-[#38443F]">
                  {query
                    ? `找不到符合「${query}」的病人紀錄`
                    : "尚未建立任何病人檔案"}
                </div>
                <p className="text-xs text-[#7B8580]">
                  點擊右上角「新增病人檔案」，建檔後可立即開展初診與處方。
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4DDD0] bg-[#F7F4EE]/70 text-[11px] font-semibold text-[#53605A] uppercase tracking-wider">
                      <th className="py-3 px-4">病人</th>
                      <th className="py-3 px-3">聯絡 / 證件</th>
                      <th className="py-3 px-3">臨床警示</th>
                      <th className="py-3 px-3">診次 / 最近</th>
                      <th className="py-3 px-4 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0] text-sm">
                    {patients.map((p) => (
                      <tr
                        key={p.id}
                        className="hover:bg-[#F7F4EE]/60 transition"
                      >
                        <td className="py-3 px-4">
                          <Link
                            href={`/patients/${p.id}`}
                            className="font-medium text-[#1E2421] hover:text-[#1F4E43] block"
                          >
                            {p.nameZh}
                            {p.nameEn && (
                              <span className="ml-1.5 text-xs font-normal text-[#7B8580]">
                                {p.nameEn}
                              </span>
                            )}
                          </Link>
                          <div className="text-[11px] text-[#7B8580] font-mono">
                            {p.patientCode}
                            {p.gender === "male"
                              ? " · 男"
                              : p.gender === "female"
                                ? " · 女"
                                : ""}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#38443F]">
                          <div>{p.phone || "—"}</div>
                          {p.hkid && (
                            <div className="text-[11px] text-[#7B8580] font-mono">
                              HKID: {p.hkid}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1">
                            {p.pregnancyStatus !== "none" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FDF1EF] text-[#B43B2E] border border-[#EBC5BF]">
                                <AlertCircle className="w-3 h-3" />
                                {PREGNANCY_STATUS_LABEL[p.pregnancyStatus]}
                              </span>
                            )}
                            {p.allergies && (
                              <span
                                title={p.allergies}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEF7E8] text-[#9A5D12] border border-[#EBD5A7] max-w-[140px] truncate"
                              >
                                過敏：{p.allergies}
                              </span>
                            )}
                            {p.pregnancyStatus === "none" && !p.allergies && (
                              <span className="text-xs text-[#A2ABA6]">—</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#53605A]">
                          <div>{p.visitCount} 次</div>
                          <div className="text-[11px] text-[#7B8580]">
                            {formatShortDate(p.lastVisitDate)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/patients/${p.id}`}
                              className="px-2.5 py-1.5 rounded-lg border border-[#CFC6B5] bg-white hover:bg-[#EFEAE0] text-xs font-medium text-[#38443F] transition"
                            >
                              病歷
                            </Link>
                            <button
                              type="button"
                              disabled={startingVisitFor === p.id}
                              onClick={() => handleStartNewVisit(p.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-xs font-medium transition disabled:opacity-50 cursor-pointer"
                            >
                              <Stethoscope className="w-3.5 h-3.5" />
                              {startingVisitFor === p.id ? "開啟中…" : "開新診"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Recent Visits */}
        <div className="xl:col-span-4">
          <div className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-[#E4DDD0] bg-[#F7F4EE]/70 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1E2421] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#1F4E43]" />
                最近診症紀錄
              </h2>
              <span className="text-[11px] text-[#7B8580]">最新 10 筆</span>
            </div>

            {recentVisits.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#7B8580]">
                暫無診症紀錄
              </div>
            ) : (
              <ul className="divide-y divide-[#EFEAE0]">
                {recentVisits.map((v) => (
                  <li key={v.id}>
                    <Link
                      href={`/visits/${v.id}`}
                      className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-[#F7F4EE]/70 transition"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[#1E2421]">
                            {v.patientNameZh}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                              v.status === "finalized"
                                ? "bg-[#E6F0EC] text-[#1F4E43]"
                                : "bg-[#FEF7E8] text-[#9A5D12]"
                            }`}
                          >
                            {v.status === "finalized" ? "已鎖定" : "草稿"}
                          </span>
                        </div>
                        <div className="text-xs text-[#53605A] truncate">
                          {v.syndrome || v.chiefComplaint || "（尚未填寫主訴或辨證）"}
                        </div>
                        <div className="text-[11px] text-[#7B8580] flex items-center gap-1.5">
                          <FileText className="w-3 h-3" />
                          {formatShortDate(v.visitDate)} · {v.patientCode}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#A2ABA6] shrink-0 mt-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* New Patient Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#FFFDF9] border border-[#E4DDD0] rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-[#E4DDD0] bg-[#F7F4EE] flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#1E2421]">
                新增病人檔案
              </h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1 rounded-lg hover:bg-[#EFEAE0] text-[#53605A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => handleCreatePatient(e, false)}
              className="p-6 overflow-y-auto space-y-4"
            >
              {formError && (
                <div className="px-3.5 py-2.5 rounded-lg bg-[#FDF1EF] border border-[#EBC5BF] text-xs text-[#B43B2E]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="np-name-zh"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    中文姓名 *
                  </label>
                  <input
                    id="np-name-zh"
                    required
                    autoFocus
                    placeholder="例如：林淑芬"
                    value={form.nameZh}
                    onChange={(e) =>
                      setForm({ ...form, nameZh: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="np-name-en"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    英文姓名（保險收據/病假紙用）
                  </label>
                  <input
                    id="np-name-en"
                    placeholder="例如：LAM Suk Fan"
                    value={form.nameEn}
                    onChange={(e) =>
                      setForm({ ...form, nameEn: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="np-phone"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    聯絡電話 / WhatsApp
                  </label>
                  <input
                    id="np-phone"
                    placeholder="例如：9123 4567"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="np-hkid"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    香港身份證編號（可填前 4 位如 A123）
                  </label>
                  <input
                    id="np-hkid"
                    placeholder="例如：A123456(7) 或 A123"
                    value={form.hkid}
                    onChange={(e) => setForm({ ...form, hkid: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="np-dob"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    出生日期
                  </label>
                  <input
                    id="np-dob"
                    type="date"
                    value={form.dob}
                    onChange={(e) => setForm({ ...form, dob: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="np-gender"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    性別
                  </label>
                  <select
                    id="np-gender"
                    value={form.gender}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gender: e.target.value as typeof form.gender,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  >
                    <option value="unknown">未填寫</option>
                    <option value="female">女</option>
                    <option value="male">男</option>
                    <option value="other">其他</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FDF1EF]/70 border border-[#EBC5BF] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="np-pregnancy"
                    className="block text-xs font-semibold text-[#B43B2E] mb-1"
                  >
                    懷孕 / 哺乳狀態（觸發妊娠禁忌檢核）
                  </label>
                  <select
                    id="np-pregnancy"
                    value={form.pregnancyStatus}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        pregnancyStatus: e.target
                          .value as typeof form.pregnancyStatus,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#EBC5BF] bg-white text-sm"
                  >
                    <option value="none">無</option>
                    <option value="pregnant">懷孕中</option>
                    <option value="breastfeeding">哺乳期</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="np-allergies"
                    className="block text-xs font-semibold text-[#9A5D12] mb-1"
                  >
                    藥物 / 中藥 / 食物過敏史
                  </label>
                  <input
                    id="np-allergies"
                    placeholder="例如：蠶豆症(G6PD)、對貝類/青黴素過敏"
                    value={form.allergies}
                    onChange={(e) =>
                      setForm({ ...form, allergies: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#EBD5A7] bg-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="np-history"
                  className="block text-xs font-medium text-[#53605A] mb-1"
                >
                  既往病史 / 長期服藥
                </label>
                <textarea
                  id="np-history"
                  rows={2}
                  placeholder="例如：高血壓、糖尿病、正服用薄血藥華法林…"
                  value={form.medicalHistory}
                  onChange={(e) =>
                    setForm({ ...form, medicalHistory: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                />
              </div>

              <div className="pt-3 border-t border-[#E4DDD0] flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#CFC6B5] text-sm text-[#38443F] hover:bg-[#EFEAE0] cursor-pointer"
                >
                  取消
                </button>
                <button
                  id="btn-save-patient-only"
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-lg border border-[#1F4E43] text-[#1F4E43] hover:bg-[#E6F0EC] text-sm font-medium cursor-pointer"
                >
                  僅儲存檔案
                </button>
                <button
                  id="btn-save-and-start-visit"
                  type="button"
                  disabled={creating}
                  onClick={(e) => handleCreatePatient(e, true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-sm font-medium cursor-pointer"
                >
                  <Stethoscope className="w-4 h-4" />
                  {creating ? "建立中…" : "建檔並立即診症"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
