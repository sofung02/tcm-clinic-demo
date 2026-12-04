"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, AlertTriangle, Sparkles } from "lucide-react";
import { searchHerbs } from "@/lib/tcm-search";
import { formatFen } from "@/lib/tcm-units";

export interface CatalogHerb {
  id: number;
  name: string;
  aliases: string[];
  pinyinFull: string;
  pinyinInitials: string;
  jyutpingInitials: string;
  category: string;
  properties: string;
  drawerCode: string;
  stockFen: number;
  lowStockFen: number;
  defaultDoseFen: number;
  maxDoseFen: number;
  defaultPrep: string;
  unitPricePerQianCents: number;
  isPrecious: boolean;
  preciousSurchargeCents: number;
  preciousSurchargeMode: "per_qian" | "per_dose";
  isSchedule1: boolean;
  pregnancyRisk: "none" | "caution" | "contraindicated";
  incompatibilityGroup: string;
  isActive: boolean;
}

interface HerbAutocompleteProps {
  herbs: CatalogHerb[];
  existingHerbIds: number[];
  disabled?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onSelect: (herb: CatalogHerb) => void;
}

export default function HerbAutocomplete({
  herbs,
  existingHerbIds,
  disabled,
  inputRef: externalRef,
  onSelect,
}: HerbAutocompleteProps) {
  const internalRef = useRef<HTMLInputElement>(null);
  const inputRef = externalRef ?? internalRef;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const activeHerbs = useMemo(
    () => herbs.filter((h) => h.isActive),
    [herbs]
  );

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchHerbs(activeHerbs, query, 12);
  }, [activeHerbs, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  function pick(herb: CatalogHerb) {
    onSelect(herb);
    setQuery("");
    setOpen(false);
    setActiveIdx(0);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = results[activeIdx];
      if (chosen) pick(chosen);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <div className="relative">
        <Search className="w-4 h-4 text-[#7B8580] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          ref={inputRef}
          id="input-herb-search"
          type="text"
          disabled={disabled}
          placeholder="極速加藥：輸入中藥名、香港別名（北芪/雲苓）、拼音（hq）或粵拼（wk），按 Enter 加入…"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 160)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#CFC6B5] bg-white text-sm disabled:bg-[#F7F4EE] disabled:text-[#7B8580]"
        />
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute z-30 left-0 right-0 mt-1.5 bg-[#FFFDF9] border border-[#CFC6B5] rounded-xl shadow-lg max-h-72 overflow-y-auto">
          {results.length === 0 ? (
            <div className="px-4 py-3 text-xs text-[#7B8580]">
              找不到符合「{query}」的飲片（可於「百子櫃與方劑庫」新增自訂藥材）
            </div>
          ) : (
            <ul className="divide-y divide-[#EFEAE0]">
              {results.map((h, idx) => {
                const alreadyIn = existingHerbIds.includes(h.id);
                const isLow = h.stockFen <= h.lowStockFen;
                return (
                  <li key={h.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        pick(h);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition cursor-pointer ${
                        idx === activeIdx
                          ? "bg-[#E6F0EC]"
                          : "hover:bg-[#F7F4EE]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#EFEAE0] text-[#53605A]">
                            {h.drawerCode || "—"}
                          </span>
                          <span className="font-semibold text-sm text-[#1E2421]">
                            {h.name}
                          </span>
                          {h.aliases.length > 0 && (
                            <span className="text-xs text-[#7B8580]">
                              ({h.aliases.slice(0, 3).join("、")})
                            </span>
                          )}
                          {h.isSchedule1 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-[#FDF1EF] text-[#B43B2E] border border-[#EBC5BF] font-semibold">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              附表1
                            </span>
                          )}
                          {h.isPrecious && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-[#FEF7E8] text-[#9A5D12] border border-[#EBD5A7] font-medium">
                              <Sparkles className="w-2.5 h-2.5" />
                              貴細
                            </span>
                          )}
                          {alreadyIn && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1F4E43] text-white">
                              已在方中
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#7B8580] mt-0.5 truncate">
                          {h.properties} · 拼音 {h.pinyinInitials} / 粵拼{" "}
                          {h.jyutpingInitials}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono text-[#1F4E43]">
                          預設 {formatFen(h.defaultDoseFen)}
                        </div>
                        <div
                          className={`text-[11px] ${
                            isLow ? "text-[#B43B2E] font-semibold" : "text-[#7B8580]"
                          }`}
                        >
                          存 {formatFen(h.stockFen)}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
