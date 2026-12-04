"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, ArrowRight, CheckCircle2 } from "lucide-react";

interface AuthStatus {
  isSetupComplete: boolean;
  authenticated: boolean;
  settings: {
    clinicNameZh: string;
    clinicNameEn: string;
    practitionerName: string;
    cmpRegNo: string;
  };
}

export default function LoginPage() {
  const router = useRouter();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Login state
  const [passcode, setPasscode] = useState("");
  const passcodeInputRef = useRef<HTMLInputElement>(null);

  // First-time setup state
  const [clinicNameZh, setClinicNameZh] = useState("仁和堂中醫診所");
  const [clinicNameEn, setClinicNameEn] = useState(
    "Yan Wo Tong Chinese Medicine Clinic"
  );
  const [practitionerName, setPractitionerName] = useState("");
  const [cmpRegNo, setCmpRegNo] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [clinicPhone, setClinicPhone] = useState("");
  const [consultFee, setConsultFee] = useState("150");
  const [herbFee, setHerbFee] = useState("90");
  const [decoctionFee, setDecoctionFee] = useState("25");
  const [gramsPerTael, setGramsPerTael] = useState("37.8");
  const [setupPasscode, setSetupPasscode] = useState("");
  const [setupPasscodeConfirm, setSetupPasscodeConfirm] = useState("");

  useEffect(() => {
    fetch("/api/auth/status")
      .then((r) => r.json())
      .then((data: AuthStatus) => {
        if (data.authenticated) {
          router.replace("/patients");
          return;
        }
        setStatus(data);
        setLoading(false);
        setTimeout(() => passcodeInputRef.current?.focus(), 60);
      })
      .catch(() => {
        setError("無法連接本機資料庫，請重新整理頁面。");
        setLoading(false);
      });
  }, [router]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "密碼不正確");
        setSubmitting(false);
        passcodeInputRef.current?.select();
        return;
      }
      router.replace("/patients");
      router.refresh();
    } catch {
      setError("登入請求失敗");
      setSubmitting(false);
    }
  }

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (setupPasscode.length < 4) {
      setError("本機鎖屏密碼長度須至少 4 個字元。");
      return;
    }
    if (setupPasscode !== setupPasscodeConfirm) {
      setError("兩次輸入的密碼不一致，請重新確認。");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicNameZh,
          clinicNameEn,
          practitionerName,
          cmpRegNo,
          clinicAddress,
          clinicPhone,
          defaultConsultationFeeCents: Math.round(Number(consultFee || 0) * 100),
          defaultFlatHerbFeePerDoseCents: Math.round(Number(herbFee || 0) * 100),
          defaultDecoctionFeePerDoseCents: Math.round(
            Number(decoctionFee || 0) * 100
          ),
          gramsPerTael: Number(gramsPerTael || 37.8),
          passcode: setupPasscode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "設定失敗");
        setSubmitting(false);
        return;
      }
      router.replace("/patients");
      router.refresh();
    } catch {
      setError("提交初始化設定時發生錯誤");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#F7F4EE]">
        <div className="text-sm text-[#53605A] tracking-wider">
          正在載入診所本機資料庫…
        </div>
      </main>
    );
  }

  // First-time clinic setup wizard
  if (status && !status.isSetupComplete) {
    return (
      <main className="min-h-screen bg-[#F7F4EE] py-10 px-4 flex items-center justify-center">
        <div className="w-full max-w-2xl bg-[#FFFDF9] border border-[#E4DDD0] rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-[#1F4E43] text-[#F7F4EE] px-8 py-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#B43B2E] text-[#FFFDF9] font-serif text-2xl font-bold flex items-center justify-center shadow-inner shrink-0 border border-[#FFFDF9]/25">
              杏
            </div>
            <div>
              <h1 className="font-serif text-2xl font-semibold tracking-wide">
                首次啟用 — 診所資料與安全設定
              </h1>
              <p className="text-xs text-[#D3E4DD] mt-1">
                資料僅儲存於診所本機 SQLite 資料庫，100% 離線運作；下列診所及註冊編號將自動套用於 CMCHK 處方箋、收據與證明書。
              </p>
            </div>
          </div>

          <form onSubmit={handleSetup} className="p-8 space-y-6">
            {error && (
              <div
                role="alert"
                className="px-4 py-3 rounded-lg bg-[#FDF1EF] border border-[#EBC5BF] text-sm text-[#B43B2E]"
              >
                {error}
              </div>
            )}

            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-[#1F4E43] border-b border-[#E4DDD0] pb-1.5">
                一、香港註冊中醫及診所基本資料（CMCHK 列印表頭）
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="setup-clinic-zh"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    診所中文名稱 *
                  </label>
                  <input
                    id="setup-clinic-zh"
                    required
                    value={clinicNameZh}
                    onChange={(e) => setClinicNameZh(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-clinic-en"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    診所英文名稱（選填）
                  </label>
                  <input
                    id="setup-clinic-en"
                    value={clinicNameEn}
                    onChange={(e) => setClinicNameEn(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-practitioner"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    註冊中醫姓名 *
                  </label>
                  <input
                    id="setup-practitioner"
                    required
                    placeholder="例如：陳大文 註冊中醫"
                    value={practitionerName}
                    onChange={(e) => setPractitionerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-reg-no"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    CMCHK 註冊編號 *
                  </label>
                  <input
                    id="setup-reg-no"
                    required
                    placeholder="例如：004567"
                    value={cmpRegNo}
                    onChange={(e) => setCmpRegNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="setup-address"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    診所地址 *
                  </label>
                  <input
                    id="setup-address"
                    required
                    placeholder="例如：香港九龍旺角彌敦道 688 號 12 樓 1203 室"
                    value={clinicAddress}
                    onChange={(e) => setClinicAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-phone"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    診所電話 *
                  </label>
                  <input
                    id="setup-phone"
                    required
                    placeholder="例如：2388 1234"
                    value={clinicPhone}
                    onChange={(e) => setClinicPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-grams"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    香港司馬秤換算（1 司馬兩 = 克）
                  </label>
                  <select
                    id="setup-grams"
                    value={gramsPerTael}
                    onChange={(e) => setGramsPerTael(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  >
                    <option value="37.8">37.8 g（香港標準司馬兩，1錢 = 3.78g）</option>
                    <option value="37.5">37.5 g（簡化司馬兩，1錢 = 3.75g）</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-[#1F4E43] border-b border-[#E4DDD0] pb-1.5">
                二、預設收費基準（港幣 HK$，日後可於診症時隨時調整）
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="setup-consult-fee"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    預設診金 (HK$)
                  </label>
                  <input
                    id="setup-consult-fee"
                    type="number"
                    min="0"
                    step="1"
                    value={consultFee}
                    onChange={(e) => setConsultFee(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-herb-fee"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    預設每劑藥費 (HK$)
                  </label>
                  <input
                    id="setup-herb-fee"
                    type="number"
                    min="0"
                    step="1"
                    value={herbFee}
                    onChange={(e) => setHerbFee(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-decoction-fee"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    預設代煎費 / 劑 (HK$)
                  </label>
                  <input
                    id="setup-decoction-fee"
                    type="number"
                    min="0"
                    step="1"
                    value={decoctionFee}
                    onChange={(e) => setDecoctionFee(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-[#1F4E43] border-b border-[#E4DDD0] pb-1.5">
                三、設定診所本機登入密碼（保護病人病歷私隱）
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="setup-passcode"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    本機密碼（至少 4 字元）*
                  </label>
                  <input
                    id="setup-passcode"
                    type="password"
                    required
                    minLength={4}
                    value={setupPasscode}
                    onChange={(e) => setSetupPasscode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-passcode-confirm"
                    className="block text-xs font-medium text-[#53605A] mb-1"
                  >
                    確認密碼 *
                  </label>
                  <input
                    id="setup-passcode-confirm"
                    type="password"
                    required
                    minLength={4}
                    value={setupPasscodeConfirm}
                    onChange={(e) => setSetupPasscodeConfirm(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
              </div>
            </section>

            <div className="pt-2 flex items-center justify-between gap-4 border-t border-[#E4DDD0]">
              <div className="flex items-center gap-2 text-xs text-[#53605A]">
                <CheckCircle2 className="w-4 h-4 text-[#1F4E43]" />
                已內建 230+ 味香港常用飲片、30 首經方及十八反/附表1安全規則
              </div>
              <button
                id="btn-complete-setup"
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-sm font-medium transition disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "正在初始化…" : "完成設定並進入系統"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  // Daily passcode unlock screen
  return (
    <main className="min-h-screen bg-[#F7F4EE] px-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-[#FFFDF9] border border-[#E4DDD0] rounded-2xl shadow-sm p-8">
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-xl bg-[#B43B2E] text-[#FFFDF9] font-serif text-3xl font-bold flex items-center justify-center shadow-sm mb-4">
            杏
          </div>
          <h1 className="font-serif text-2xl font-semibold text-[#1E2421] tracking-wide">
            {status?.settings.clinicNameZh || "中醫診所病歷系統"}
          </h1>
          {status?.settings.practitionerName && (
            <p className="text-sm text-[#53605A] mt-1">
              {status.settings.practitionerName}
              {status.settings.cmpRegNo
                ? ` · 註冊編號 ${status.settings.cmpRegNo}`
                : ""}
            </p>
          )}
        </div>

        <form onSubmit={handleLogin} className="mt-7 space-y-4">
          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-lg bg-[#FDF1EF] border border-[#EBC5BF] text-xs text-[#B43B2E] text-center"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="login-passcode"
              className="block text-xs font-medium text-[#53605A] mb-1.5"
            >
              請輸入診所解鎖密碼
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#7B8580] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={passcodeInputRef}
                id="login-passcode"
                type="password"
                autoComplete="current-password"
                required
                placeholder="輸入密碼後按 Enter 解鎖"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#CFC6B5] bg-white text-sm"
              />
            </div>
          </div>

          <button
            id="btn-unlock-clinic"
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-sm font-medium transition disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "正在驗證…" : "解鎖進入診症系統"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#E4DDD0] flex items-center justify-center gap-1.5 text-[11px] text-[#7B8580]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1F4E43]" />
          <span>本機離線資料庫 · 符合香港 PDPO 私隱保護</span>
        </div>
      </div>
    </main>
  );
}
