"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Users,
  Package,
  Settings,
  Lock,
  AlertTriangle,
} from "lucide-react";

interface ClinicShellProps {
  clinicNameZh: string;
  practitionerName: string;
  cmpRegNo: string;
  idleLockMinutes: number;
  initialLowStockCount: number;
  children: React.ReactNode;
}

export default function ClinicShell({
  clinicNameZh,
  practitionerName,
  cmpRegNo,
  idleLockMinutes,
  initialLowStockCount,
  children,
}: ClinicShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [lowStockCount] = useState(initialLowStockCount);
  const [locking, setLocking] = useState(false);

  // Idle auto-lock watcher for PDPO clinic screen protection
  useEffect(() => {
    const timeoutMs = Math.max(5, idleLockMinutes) * 60 * 1000;
    let timer = setTimeout(async () => {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
    }, timeoutMs);

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/login");
      }, timeoutMs);
    };

    const events = ["mousedown", "keydown", "touchstart"];
    events.forEach((evt) =>
      window.addEventListener(evt, resetTimer, { passive: true })
    );
    return () => {
      clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [idleLockMinutes, router]);

  async function handleLock() {
    setLocking(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  const navItems = [
    {
      href: "/patients",
      label: "病人名冊與診症",
      icon: Users,
      active:
        pathname.startsWith("/patients") || pathname.startsWith("/visits"),
    },
    {
      href: "/dispensary",
      label: "百子櫃與方劑庫",
      icon: Package,
      active: pathname.startsWith("/dispensary"),
      badge: lowStockCount > 0 ? lowStockCount : undefined,
    },
    {
      href: "/settings",
      label: "診所設定與備份",
      icon: Settings,
      active: pathname.startsWith("/settings"),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F4EE]">
      {/* Left Navigation Sidebar */}
      <aside className="no-print lg:w-60 lg:shrink-0 bg-[#FFFDF9] border-b lg:border-b-0 lg:border-r border-[#E4DDD0] flex flex-col">
        <div className="px-5 py-4 lg:py-5 border-b border-[#E4DDD0] flex items-center justify-between lg:block">
          <Link href="/patients" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-lg bg-[#B43B2E] text-[#FFFDF9] font-serif text-xl font-bold flex items-center justify-center shrink-0 shadow-xs">
              杏
            </div>
            <div className="min-w-0">
              <div className="font-serif text-base font-semibold text-[#1E2421] truncate group-hover:text-[#1F4E43] transition">
                {clinicNameZh}
              </div>
              <div className="text-[11px] text-[#53605A] truncate">
                {practitionerName || "註冊中醫"}
                {cmpRegNo ? ` · ${cmpRegNo}` : ""}
              </div>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLock}
            disabled={locking}
            className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E4DDD0] text-xs text-[#53605A] hover:bg-[#EFEAE0]"
          >
            <Lock className="w-3.5 h-3.5" />
            鎖定
          </button>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                  item.active
                    ? "bg-[#1F4E43] text-[#FFFDF9] shadow-xs"
                    : "text-[#38443F] hover:bg-[#EFEAE0]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    title={`${item.badge} 味中藥低於警戒線`}
                    className={`inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-full font-semibold ${
                      item.active
                        ? "bg-[#FEF7E8] text-[#9A5D12]"
                        : "bg-[#FEF7E8] text-[#9A5D12] border border-[#EBD5A7]"
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block p-4 border-t border-[#E4DDD0] space-y-3">
          <div className="text-[11px] text-[#7B8580] space-y-1">
            <div className="flex items-center justify-between">
              <span>快速搜尋</span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#EFEAE0] text-[#53605A] font-mono text-[10px]">
                /
              </kbd>
            </div>
            <div className="flex items-center justify-between">
              <span>暫存病歷</span>
              <kbd className="px-1.5 py-0.5 rounded bg-[#EFEAE0] text-[#53605A] font-mono text-[10px]">
                Ctrl+S
              </kbd>
            </div>
          </div>

          <button
            id="btn-lock-system"
            type="button"
            onClick={handleLock}
            disabled={locking}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#CFC6B5] bg-[#F7F4EE] hover:bg-[#EFEAE0] text-xs font-medium text-[#38443F] transition cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            {locking ? "鎖定中…" : "立即鎖定螢幕"}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
