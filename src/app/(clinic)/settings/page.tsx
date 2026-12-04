"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Download,
  Upload,
  KeyRound,
  FileSpreadsheet,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { centsToDollars, dollarsToCents } from "@/lib/tcm-units";

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    clinicNameZh: "",
    clinicNameEn: "",
    practitionerName: "",
    cmpRegNo: "",
    clinicAddress: "",
    clinicPhone: "",
    consultFee: "150",
    flatHerbFee: "90",
    decoctionFee: "25",
    defaultPricingMode: "flat_per_dose" as "flat_per_dose" | "per_herb_weight",
    gramsPerTael: "37.8",
    showGramsAlongside: true,
    idleLockMinutes: "60",
  });

  // Passcode change
  const [currentPasscode, setCurrentPasscode] = useState("");
  const [newPasscode, setNewPasscode] = useState("");
  const [confirmPasscode, setConfirmPasscode] = useState("");
  const [changingPasscode, setChangingPasscode] = useState(false);

  // Restore DB
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => {
        if (r.status === 401) {
          router.replace("/login");
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!data?.settings) return;
        const s = data.settings;
        setForm({
          clinicNameZh: s.clinicNameZh,
          clinicNameEn: s.clinicNameEn,
          practitionerName: s.practitionerName,
          cmpRegNo: s.cmpRegNo,
          clinicAddress: s.clinicAddress,
          clinicPhone: s.clinicPhone,
          consultFee: String(centsToDollars(s.defaultConsultationFeeCents)),
          flatHerbFee: String(centsToDollars(s.defaultFlatHerbFeePerDoseCents)),
          decoctionFee: String(
            centsToDollars(s.defaultDecoctionFeePerDoseCents)
          ),
          defaultPricingMode: s.defaultPricingMode,
          gramsPerTael: String(s.gramsPerTael),
          showGramsAlongside: Boolean(s.showGramsAlongside),
          idleLockMinutes: String(s.idleLockMinutes),
        });
        setLoading(false);
      });
  }, [router]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicNameZh: form.clinicNameZh,
          clinicNameEn: form.clinicNameEn,
          practitionerName: form.practitionerName,
          cmpRegNo: form.cmpRegNo,
          clinicAddress: form.clinicAddress,
          clinicPhone: form.clinicPhone,
          defaultConsultationFeeCents: dollarsToCents(
            Number(form.consultFee || 0)
          ),
          defaultFlatHerbFeePerDoseCents: dollarsToCents(
            Number(form.flatHerbFee || 0)
          ),
          defaultDecoctionFeePerDoseCents: dollarsToCents(
            Number(form.decoctionFee || 0)
          ),
          defaultPricingMode: form.defaultPricingMode,
          gramsPerTael: Number(form.gramsPerTael || 37.8),
          showGramsAlongside: form.showGramsAlongside,
          idleLockMinutes: Math.max(5, Number(form.idleLockMinutes || 60)),
        }),
      });
      if (res.ok) {
        setNotice("診所資料與預設收費設定已儲存。");
        router.refresh();
      } else {
        const d = await res.json();
        setError(d.error || "儲存失敗");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePasscode(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    setError("");
    if (newPasscode.length < 4) {
      setError("新密碼須至少 4 個字元。");
      return;
    }
    if (newPasscode !== confirmPasscode) {
      setError("兩次輸入的新密碼不一致。");
      return;
    }
    setChangingPasscode(true);
    try {
      const res = await fetch("/api/auth/passcode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPasscode, newPasscode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "修改密碼失敗");
      } else {
        setNotice("本機解鎖密碼已成功更新。");
        setCurrentPasscode("");
        setNewPasscode("");
        setConfirmPasscode("");
      }
    } finally {
      setChangingPasscode(false);
    }
  }

  async function handleRestoreDb(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !confirm(
        `確定要以「${file.name}」還原整個診所資料庫？系統會先自動備份目前資料再進行還原。`
      )
    ) {
      e.target.value = "";
      return;
    }
    setRestoring(true);
    setNotice("");
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/backup", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "還原失敗");
      } else {
        setNotice(data.message || "資料庫還原完成");
        router.refresh();
      }
    } finally {
      setRestoring(false);
      e.target.value = "";
    }
  }

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-[#7B8580]">
        載入診所設定中…
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pb-16">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#1E2421]">
          診所設定、資料備份與 CSV 匯出
        </h1>
        <p className="text-xs text-[#53605A] mt-0.5">
          管理 CMCHK 列印表頭、香港司馬秤換算、本機密碼鎖定、SQLite 完整備份還原及 Excel 報表匯出。
        </p>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-[#E6F0EC] border border-[#BBD6CB] text-xs text-[#1F4E43] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}
      {error && (
        <div className="px-4 py-3 rounded-xl bg-[#FDF1EF] border border-[#E5B4AC] text-xs text-[#B43B2E]">
          {error}
        </div>
      )}

      {/* Clinic Profile & Defaults */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-6 shadow-2xs space-y-5"
      >
        <h2 className="font-serif text-base font-semibold text-[#1F4E43] border-b border-[#EFEAE0] pb-2">
          一、診所資料、預設收費與度量衡
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              診所中文名稱 *
            </label>
            <input
              required
              value={form.clinicNameZh}
              onChange={(e) =>
                setForm({ ...form, clinicNameZh: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              診所英文名稱
            </label>
            <input
              value={form.clinicNameEn}
              onChange={(e) =>
                setForm({ ...form, clinicNameEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              註冊中醫姓名 *
            </label>
            <input
              required
              value={form.practitionerName}
              onChange={(e) =>
                setForm({ ...form, practitionerName: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              CMCHK 註冊編號 *
            </label>
            <input
              required
              value={form.cmpRegNo}
              onChange={(e) => setForm({ ...form, cmpRegNo: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              診所地址
            </label>
            <input
              value={form.clinicAddress}
              onChange={(e) =>
                setForm({ ...form, clinicAddress: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              診所電話
            </label>
            <input
              value={form.clinicPhone}
              onChange={(e) =>
                setForm({ ...form, clinicPhone: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              閒置自動鎖屏時間（分鐘）
            </label>
            <input
              type="number"
              min="5"
              max="480"
              value={form.idleLockMinutes}
              onChange={(e) =>
                setForm({ ...form, idleLockMinutes: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-sm pt-2 border-t border-[#EFEAE0]">
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              預設診金 (HK$)
            </label>
            <input
              type="number"
              min="0"
              value={form.consultFee}
              onChange={(e) => setForm({ ...form, consultFee: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              預設每劑定價 (HK$)
            </label>
            <input
              type="number"
              min="0"
              value={form.flatHerbFee}
              onChange={(e) =>
                setForm({ ...form, flatHerbFee: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              預設代煎費/劑 (HK$)
            </label>
            <input
              type="number"
              min="0"
              value={form.decoctionFee}
              onChange={(e) =>
                setForm({ ...form, decoctionFee: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#53605A] mb-1">
              1 司馬兩折合克數
            </label>
            <select
              value={form.gramsPerTael}
              onChange={(e) =>
                setForm({ ...form, gramsPerTael: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
            >
              <option value="37.8">37.8 g（標準司馬兩）</option>
              <option value="37.5">37.5 g（簡化司馬兩）</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-xs text-[#38443F] cursor-pointer">
            <input
              type="checkbox"
              checked={form.showGramsAlongside}
              onChange={(e) =>
                setForm({ ...form, showGramsAlongside: e.target.checked })
              }
              className="accent-[#1F4E43]"
            />
            處方與執藥單同時於「錢/兩」旁標註克數換算（g）
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-sm font-medium cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? "儲存中…" : "儲存設定"}
          </button>
        </div>
      </form>

      {/* SQLite Backup & Restore + Excel CSV Exports */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-[#EFEAE0] pb-2">
            <ShieldCheck className="w-4 h-4 text-[#1F4E43]" />
            <h2 className="font-serif text-base font-semibold text-[#1F4E43]">
              二、本機 SQLite 完整備份與還原
            </h2>
          </div>
          <p className="text-xs text-[#53605A] leading-relaxed">
            建議每日診畢後下載一份完整 .db 資料庫快照存於診所加密 USB 或離線硬碟。還原前系統會自動校驗 SQLite 完整性並保留原檔快照。
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              id="btn-download-backup"
              href="/api/backup"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-xs font-semibold"
            >
              <Download className="w-4 h-4" />
              一鍵下載資料庫備份 (.db)
            </a>

            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#CFC6B5] bg-white hover:bg-[#EFEAE0] text-xs font-medium text-[#38443F] cursor-pointer">
              <Upload className="w-4 h-4" />
              {restoring ? "校驗並還原中…" : "選擇備份檔還原"}
              <input
                type="file"
                accept=".db,.sqlite,.sqlite3"
                disabled={restoring}
                onChange={handleRestoreDb}
                className="hidden"
              />
            </label>
          </div>
        </section>

        <section className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-[#EFEAE0] pb-2">
            <FileSpreadsheet className="w-4 h-4 text-[#1F4E43]" />
            <h2 className="font-serif text-base font-semibold text-[#1F4E43]">
              三、CSV / Excel 報表匯出（UTF-8 BOM）
            </h2>
          </div>
          <p className="text-xs text-[#53605A]">
            匯出之 CSV 已加入 UTF-8 BOM，於 Windows 或 macOS Excel 直接雙擊開啟即可正常顯示繁體中文。
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { type: "receipts", label: "收據與會計明細" },
              { type: "purchases", label: "中藥進貨批次記錄" },
              { type: "patients", label: "病人名冊清單" },
              { type: "inventory", label: "百子櫃現時庫存表" },
            ].map((item) => (
              <a
                key={item.type}
                href={`/api/export?type=${item.type}`}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#CFC6B5] bg-[#F7F4EE] hover:bg-[#EFEAE0] text-xs font-medium text-[#1E2421]"
              >
                <Download className="w-3.5 h-3.5 text-[#1F4E43]" />
                {item.label}
              </a>
            ))}
          </div>
        </section>
      </div>

      {/* Change Local Passcode */}
      <form
        onSubmit={handleChangePasscode}
        className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-6 shadow-2xs space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-[#EFEAE0] pb-2">
          <KeyRound className="w-4 h-4 text-[#1F4E43]" />
          <h2 className="font-serif text-base font-semibold text-[#1F4E43]">
            四、變更本機登入密碼
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-[#53605A] mb-1">目前密碼 *</label>
            <input
              type="password"
              required
              value={currentPasscode}
              onChange={(e) => setCurrentPasscode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
            />
          </div>
          <div>
            <label className="block text-[#53605A] mb-1">
              新密碼（至少 4 字元）*
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
            />
          </div>
          <div>
            <label className="block text-[#53605A] mb-1">確認新密碼 *</label>
            <input
              type="password"
              required
              minLength={4}
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={changingPasscode}
            className="px-4 py-2 rounded-lg border border-[#1F4E43] text-[#1F4E43] hover:bg-[#E6F0EC] text-xs font-semibold cursor-pointer"
          >
            {changingPasscode ? "更新中…" : "更新密碼"}
          </button>
        </div>
      </form>
    </div>
  );
}
