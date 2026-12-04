"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  Truck,
  BookOpen,
  Search,
  Plus,
  AlertTriangle,
  Sparkles,
  Edit3,
  Trash2,
  X,
} from "lucide-react";
import { HERB_CATEGORIES, PREP_METHODS, PREP_METHOD_LABEL } from "@/lib/tcm-constants";
import { searchHerbs } from "@/lib/tcm-search";
import {
  centsToDollars,
  dollarsToCents,
  fenToGrams,
  formatFen,
  formatHKD,
  toFen,
} from "@/lib/tcm-units";
import type { CatalogHerb } from "@/components/HerbAutocomplete";

interface PurchaseBatchRow {
  id: number;
  herbId: number;
  herbName: string;
  drawerCode: string;
  supplierName: string;
  batchNumber: string;
  invoiceNumber: string;
  purchaseDate: string;
  quantityFen: number;
  totalCostCents: number;
  expiryDate: string;
  notes: string;
}

interface FormulaRow {
  id: number;
  name: string;
  kind: "classic" | "personal";
  category: string;
  indications: string;
  items: Array<{
    id: number;
    herbId: number;
    herbName: string;
    doseFen: number;
    prepMethod: string;
  }>;
}

export default function DispensaryPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"inventory" | "purchases" | "formulas">(
    "inventory"
  );
  const [herbs, setHerbs] = useState<CatalogHerb[]>([]);
  const [purchases, setPurchases] = useState<PurchaseBatchRow[]>([]);
  const [formulas, setFormulas] = useState<FormulaRow[]>([]);
  const [gramsPerTael, setGramsPerTael] = useState(37.8);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Inventory filter
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<
    "all" | "low" | "schedule1" | "precious"
  >("all");

  // Edit herb modal
  const [editingHerb, setEditingHerb] = useState<CatalogHerb | null>(null);
  const [editDrawer, setEditDrawer] = useState("");
  const [editStockLiang, setEditStockLiang] = useState("");
  const [editLowStockLiang, setEditLowStockLiang] = useState("");
  const [editPricePerQian, setEditPricePerQian] = useState("");
  const [editIsPrecious, setEditIsPrecious] = useState(false);
  const [editSurcharge, setEditSurcharge] = useState("");
  const [editIsSchedule1, setEditIsSchedule1] = useState(false);
  const [editDefaultPrep, setEditDefaultPrep] = useState("normal");

  // New custom herb modal
  const [showNewHerb, setShowNewHerb] = useState(false);
  const [newHerb, setNewHerb] = useState({
    name: "",
    aliasesText: "",
    pinyinInitials: "",
    jyutpingInitials: "",
    category: "其他",
    properties: "",
    drawerCode: "",
    stockLiang: "10",
    defaultDoseQian: "3",
    unitPricePerQian: "6",
    isPrecious: false,
    preciousSurcharge: "0",
    isSchedule1: false,
    pregnancyRisk: "none" as "none" | "caution" | "contraindicated",
  });

  // New purchase batch form
  const [showNewPurchase, setShowNewPurchase] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState({
    herbId: "",
    supplierName: "",
    batchNumber: "",
    invoiceNumber: "",
    purchaseDate: new Date().toISOString().slice(0, 10),
    quantityAmount: "16", // default 1 斤 = 16 司馬兩
    quantityUnit: "liang" as "liang" | "qian",
    totalCostDollars: "",
    expiryDate: "",
    notes: "",
  });

  // Formula filter
  const [formulaSearch, setFormulaSearch] = useState("");

  const loadData = useCallback(async () => {
    const [hRes, pRes, fRes, sRes] = await Promise.all([
      fetch("/api/herbs"),
      fetch("/api/purchases"),
      fetch("/api/formulas"),
      fetch("/api/settings"),
    ]);
    if (hRes.status === 401) {
      router.replace("/login");
      return;
    }
    const [hData, pData, fData, sData] = await Promise.all([
      hRes.json(),
      pRes.json(),
      fRes.json(),
      sRes.json(),
    ]);
    setHerbs(hData.herbs ?? []);
    setPurchases(pData.purchases ?? []);
    setFormulas(fData.formulas ?? []);
    if (sData.settings?.gramsPerTael) {
      setGramsPerTael(sData.settings.gramsPerTael);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredHerbs = useMemo(() => {
    let list = search.trim() ? searchHerbs(herbs, search, 300) : herbs;
    if (filterMode === "low") {
      list = list.filter((h) => h.stockFen <= h.lowStockFen);
    } else if (filterMode === "schedule1") {
      list = list.filter((h) => h.isSchedule1);
    } else if (filterMode === "precious") {
      list = list.filter((h) => h.isPrecious);
    }
    return list;
  }, [herbs, search, filterMode]);

  const lowStockCount = useMemo(
    () => herbs.filter((h) => h.isActive && h.stockFen <= h.lowStockFen).length,
    [herbs]
  );

  const filteredFormulas = useMemo(() => {
    const q = formulaSearch.trim().toLowerCase();
    if (!q) return formulas;
    return formulas.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.indications.toLowerCase().includes(q) ||
        f.items.some((i) => i.herbName.toLowerCase().includes(q))
    );
  }, [formulas, formulaSearch]);

  function openEditHerb(h: CatalogHerb) {
    setEditingHerb(h);
    setEditDrawer(h.drawerCode);
    setEditStockLiang(String(h.stockFen / 100));
    setEditLowStockLiang(String(h.lowStockFen / 100));
    setEditPricePerQian(String(centsToDollars(h.unitPricePerQianCents)));
    setEditIsPrecious(h.isPrecious);
    setEditSurcharge(String(centsToDollars(h.preciousSurchargeCents)));
    setEditIsSchedule1(h.isSchedule1);
    setEditDefaultPrep(h.defaultPrep || "normal");
  }

  async function saveHerbEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingHerb) return;
    setError("");
    const res = await fetch(`/api/herbs/${editingHerb.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        drawerCode: editDrawer.trim(),
        stockFen: toFen(Number(editStockLiang || 0), "liang"),
        lowStockFen: toFen(Number(editLowStockLiang || 0), "liang"),
        unitPricePerQianCents: dollarsToCents(Number(editPricePerQian || 0)),
        isPrecious: editIsPrecious,
        preciousSurchargeCents: dollarsToCents(Number(editSurcharge || 0)),
        isSchedule1: editIsSchedule1,
        defaultPrep: editDefaultPrep,
      }),
    });
    if (res.ok) {
      setEditingHerb(null);
      setNotice(`已更新「${editingHerb.name}」資料與庫存`);
      loadData();
    } else {
      const err = await res.json();
      setError(err.error || "更新藥材失敗");
    }
  }

  async function handleCreateHerb(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/herbs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newHerb.name.trim(),
        aliases: newHerb.aliasesText
          .split(/[、,，\s]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        pinyinInitials: newHerb.pinyinInitials.trim().toLowerCase(),
        jyutpingInitials: newHerb.jyutpingInitials.trim().toLowerCase(),
        category: newHerb.category,
        properties: newHerb.properties.trim(),
        drawerCode: newHerb.drawerCode.trim(),
        stockFen: toFen(Number(newHerb.stockLiang || 0), "liang"),
        defaultDoseFen: toFen(Number(newHerb.defaultDoseQian || 3), "qian"),
        unitPricePerQianCents: dollarsToCents(
          Number(newHerb.unitPricePerQian || 6)
        ),
        isPrecious: newHerb.isPrecious,
        preciousSurchargeCents: dollarsToCents(
          Number(newHerb.preciousSurcharge || 0)
        ),
        isSchedule1: newHerb.isSchedule1,
        pregnancyRisk: newHerb.pregnancyRisk,
      }),
    });
    if (res.ok) {
      setShowNewHerb(false);
      setNotice(`已新增中藥「${newHerb.name}」`);
      setNewHerb({
        name: "",
        aliasesText: "",
        pinyinInitials: "",
        jyutpingInitials: "",
        category: "其他",
        properties: "",
        drawerCode: "",
        stockLiang: "10",
        defaultDoseQian: "3",
        unitPricePerQian: "6",
        isPrecious: false,
        preciousSurcharge: "0",
        isSchedule1: false,
        pregnancyRisk: "none",
      });
      loadData();
    } else {
      const err = await res.json();
      setError(err.error || "新增藥材失敗");
    }
  }

  async function handleCreatePurchase(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const herbId = Number(purchaseForm.herbId);
    const qtyFen = toFen(
      Number(purchaseForm.quantityAmount || 0),
      purchaseForm.quantityUnit
    );
    const res = await fetch("/api/purchases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        herbId,
        supplierName: purchaseForm.supplierName.trim(),
        batchNumber: purchaseForm.batchNumber.trim(),
        invoiceNumber: purchaseForm.invoiceNumber.trim(),
        purchaseDate: purchaseForm.purchaseDate,
        quantityFen: qtyFen,
        totalCostCents: dollarsToCents(
          Number(purchaseForm.totalCostDollars || 0)
        ),
        expiryDate: purchaseForm.expiryDate,
        notes: purchaseForm.notes.trim(),
      }),
    });
    if (res.ok) {
      setShowNewPurchase(false);
      setNotice("已登記進貨批次並自動補充百子櫃庫存");
      setPurchaseForm({
        ...purchaseForm,
        batchNumber: "",
        invoiceNumber: "",
        totalCostDollars: "",
        notes: "",
      });
      loadData();
    } else {
      const err = await res.json();
      setError(err.error || "登記進貨失敗");
    }
  }

  async function handleDeleteFormula(id: number, name: string) {
    if (!confirm(`確定刪除方劑「${name}」？`)) return;
    const res = await fetch(`/api/formulas/${id}`, { method: "DELETE" });
    if (res.ok) {
      setNotice(`已刪除方劑「${name}」`);
      loadData();
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#1E2421]">
            百子櫃飲片庫存、進貨批次與方劑庫
          </h1>
          <p className="text-xs text-[#53605A] mt-0.5">
            共 {herbs.length} 味中藥飲片 · {lowStockCount} 味低於警戒線 ·{" "}
            {formulas.length} 首經典及個人經驗方
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-record-purchase"
            type="button"
            onClick={() => {
              setTab("purchases");
              setShowNewPurchase(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1F4E43] text-[#1F4E43] hover:bg-[#E6F0EC] text-xs font-semibold cursor-pointer"
          >
            <Truck className="w-3.5 h-3.5" />
            登記中藥進貨
          </button>
          <button
            id="btn-add-custom-herb"
            type="button"
            onClick={() => setShowNewHerb(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            新增飲片
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-[#E6F0EC] border border-[#BBD6CB] text-xs text-[#1F4E43] font-medium">
          {notice}
        </div>
      )}
      {error && (
        <div className="px-4 py-2.5 rounded-xl bg-[#FDF1EF] border border-[#E5B4AC] text-xs text-[#B43B2E]">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-[#E4DDD0]">
        {[
          { id: "inventory", label: "百子櫃庫存主檔", icon: Package },
          { id: "purchases", label: "進貨批次追溯 (CMCHK)", icon: Truck },
          { id: "formulas", label: "經方與個人經驗方", icon: BookOpen },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
                active
                  ? "border-[#1F4E43] text-[#1F4E43]"
                  : "border-transparent text-[#53605A] hover:text-[#1E2421]"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-[#7B8580]">
          載入藥房資料中…
        </div>
      ) : tab === "inventory" ? (
        <div className="space-y-4">
          {/* Search + Filter pills */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#7B8580] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                placeholder="搜尋中藥正名、香港別名、拼音、粵拼或櫃位（如 A-01）…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#CFC6B5] bg-[#FFFDF9] text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { id: "all", label: `全部 (${herbs.length})` },
                { id: "low", label: `低庫存 (${lowStockCount})` },
                { id: "schedule1", label: "附表 1 毒性" },
                { id: "precious", label: "貴細藥" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterMode(f.id as typeof filterMode)}
                  className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                    filterMode === f.id
                      ? "bg-[#1F4E43] text-white border-[#1F4E43]"
                      : "bg-[#FFFDF9] text-[#38443F] border-[#CFC6B5] hover:bg-[#EFEAE0]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F4EE] border-b border-[#E4DDD0] text-[11px] font-semibold text-[#53605A]">
                    <th className="py-2.5 px-3">櫃位</th>
                    <th className="py-2.5 px-3">中藥飲片 / 別名</th>
                    <th className="py-2.5 px-3">分類與性味</th>
                    <th className="py-2.5 px-3">現存庫存</th>
                    <th className="py-2.5 px-3">每錢售價 / 貴細</th>
                    <th className="py-2.5 px-3">警示標記</th>
                    <th className="py-2.5 px-3 text-right">盤點 / 編輯</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0]">
                  {filteredHerbs.map((h) => {
                    const isLow = h.stockFen <= h.lowStockFen;
                    return (
                      <tr key={h.id} className="hover:bg-[#F7F4EE]/60">
                        <td className="py-2.5 px-3 font-mono text-xs text-[#53605A]">
                          {h.drawerCode || "—"}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-[#1E2421]">
                            {h.name}
                          </div>
                          {h.aliases.length > 0 && (
                            <div className="text-[11px] text-[#7B8580]">
                              別名：{h.aliases.join("、")}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#53605A]">
                          <div>{h.category}</div>
                          <div className="text-[11px] text-[#7B8580] max-w-[200px] truncate">
                            {h.properties}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs">
                          <span
                            className={
                              isLow
                                ? "text-[#B43B2E] font-bold"
                                : "text-[#1F4E43] font-semibold"
                            }
                          >
                            {formatFen(h.stockFen)}
                          </span>
                          <div className="text-[10px] text-[#7B8580]">
                            ≈ {fenToGrams(h.stockFen, gramsPerTael)}g
                            {isLow && " · 低庫存"}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-xs">
                          <div className="font-mono">
                            {formatHKD(h.unitPricePerQianCents)} / 錢
                          </div>
                          {h.isPrecious && (
                            <div className="text-[11px] text-[#9A5D12] inline-flex items-center gap-0.5">
                              <Sparkles className="w-3 h-3" />
                              加收 {formatHKD(h.preciousSurchargeCents)}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap gap-1">
                            {h.isSchedule1 && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-[#FDF1EF] text-[#B43B2E] border border-[#EBC5BF] font-semibold">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                附表1
                              </span>
                            )}
                            {h.pregnancyRisk === "contraindicated" && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FDF1EF] text-[#B43B2E]">
                                妊娠禁用
                              </span>
                            )}
                            {h.pregnancyRisk === "caution" && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FEF7E8] text-[#9A5D12]">
                                妊娠慎用
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => openEditHerb(h)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CFC6B5] bg-white hover:bg-[#EFEAE0] text-xs text-[#38443F] cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            編輯
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : tab === "purchases" ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#53605A]">
              參照香港中醫藥管理委員會《中藥材零售商執業指引》，保留每批飲片進貨供應商、批號及發票記錄以便追溯。
            </p>
            <button
              type="button"
              onClick={() => setShowNewPurchase(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1F4E43] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              新增進貨批次
            </button>
          </div>

          <div className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl overflow-hidden shadow-2xs">
            {purchases.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#7B8580]">
                尚無進貨批次紀錄。點擊右上角「新增進貨批次」登記供應商來貨並自動入庫。
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#F7F4EE] border-b border-[#E4DDD0] text-[11px] font-semibold text-[#53605A]">
                      <th className="py-2.5 px-3">進貨日期</th>
                      <th className="py-2.5 px-3">中藥飲片</th>
                      <th className="py-2.5 px-3">供應商</th>
                      <th className="py-2.5 px-3">批號 / 發票</th>
                      <th className="py-2.5 px-3">入庫重量</th>
                      <th className="py-2.5 px-3">金額</th>
                      <th className="py-2.5 px-3">效期 / 備註</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0] text-xs">
                    {purchases.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-3 font-mono">
                          {p.purchaseDate}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[#1E2421]">
                          {p.herbName}
                          <span className="ml-1.5 font-mono text-[10px] text-[#7B8580]">
                            {p.drawerCode}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">{p.supplierName}</td>
                        <td className="py-2.5 px-3 font-mono text-[#53605A]">
                          {p.batchNumber || "—"}
                          {p.invoiceNumber ? ` / ${p.invoiceNumber}` : ""}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[#1F4E43] font-semibold">
                          +{formatFen(p.quantityFen)} (
                          {fenToGrams(p.quantityFen, gramsPerTael)}g)
                        </td>
                        <td className="py-2.5 px-3 font-mono">
                          {formatHKD(p.totalCostCents)}
                        </td>
                        <td className="py-2.5 px-3 text-[#7B8580]">
                          {p.expiryDate ? `效期 ${p.expiryDate}` : ""}
                          {p.notes ? ` ${p.notes}` : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#7B8580] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="搜尋方名、主治或組成藥材…"
              value={formulaSearch}
              onChange={(e) => setFormulaSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#CFC6B5] bg-[#FFFDF9] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFormulas.map((f) => (
              <div
                key={f.id}
                className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-4 shadow-2xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-base font-semibold text-[#1E2421]">
                        {f.name}
                      </h3>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          f.kind === "personal"
                            ? "bg-[#1F4E43] text-white"
                            : "bg-[#EFEAE0] text-[#53605A]"
                        }`}
                      >
                        {f.kind === "personal" ? "個人經驗方" : f.category}
                      </span>
                    </div>
                    {f.indications && (
                      <p className="text-xs text-[#53605A] mt-1">
                        {f.indications}
                      </p>
                    )}
                  </div>
                  {f.kind === "personal" && (
                    <button
                      type="button"
                      onClick={() => handleDeleteFormula(f.id, f.name)}
                      className="p-1 rounded hover:bg-[#FDF1EF] text-[#7B8580] hover:text-[#B43B2E] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {f.items.map((item) => (
                    <span
                      key={item.id}
                      className="px-2 py-0.5 rounded bg-[#F7F4EE] border border-[#E4DDD0] text-xs text-[#1E2421]"
                    >
                      {item.herbName}{" "}
                      <span className="font-mono text-[#1F4E43]">
                        {formatFen(item.doseFen)}
                      </span>
                      {item.prepMethod !== "normal" && (
                        <span className="text-[10px] text-[#9A5D12] ml-0.5">
                          ({PREP_METHOD_LABEL[item.prepMethod]})
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Herb Modal */}
      {editingHerb && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={saveHerbEdit}
            className="w-full max-w-lg bg-[#FFFDF9] border border-[#E4DDD0] rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
              <h3 className="font-serif text-lg font-semibold text-[#1E2421]">
                編輯飲片與盤點：{editingHerb.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingHerb(null)}
                className="p-1 text-[#53605A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#53605A] mb-1">百子櫃位置</label>
                <input
                  value={editDrawer}
                  onChange={(e) => setEditDrawer(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">預設煎法</label>
                <select
                  value={editDefaultPrep}
                  onChange={(e) => setEditDefaultPrep(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                >
                  {PREP_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">
                  現存庫存（兩）
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={editStockLiang}
                  onChange={(e) => setEditStockLiang(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">
                  低庫存警戒線（兩）
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={editLowStockLiang}
                  onChange={(e) => setEditLowStockLiang(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">
                  每錢售價 (HK$)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={editPricePerQian}
                  onChange={(e) => setEditPricePerQian(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">
                  貴細加收 / 錢 (HK$)
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  disabled={!editIsPrecious}
                  value={editSurcharge}
                  onChange={(e) => setEditSurcharge(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono disabled:bg-[#F7F4EE]"
                />
              </div>
            </div>
            <div className="flex gap-5 text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsPrecious}
                  onChange={(e) => setEditIsPrecious(e.target.checked)}
                />
                標記為貴細藥（額外加收）
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[#B43B2E]">
                <input
                  type="checkbox"
                  checked={editIsSchedule1}
                  onChange={(e) => setEditIsSchedule1(e.target.checked)}
                />
                附表 1 毒性中藥材
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#EFEAE0]">
              <button
                type="button"
                onClick={() => setEditingHerb(null)}
                className="px-3.5 py-1.5 rounded-lg border border-[#CFC6B5] text-xs cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#1F4E43] text-white text-xs font-medium cursor-pointer"
              >
                儲存更新
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Custom Herb Modal */}
      {showNewHerb && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateHerb}
            className="w-full max-w-lg bg-[#FFFDF9] border border-[#E4DDD0] rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-serif text-lg font-semibold text-[#1E2421]">
              新增自訂中藥飲片
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#53605A] mb-1">正名（繁體）*</label>
                <input
                  required
                  value={newHerb.name}
                  onChange={(e) =>
                    setNewHerb({ ...newHerb, name: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">
                  香港別名（頓號分隔）
                </label>
                <input
                  placeholder="例如：川貝、松貝"
                  value={newHerb.aliasesText}
                  onChange={(e) =>
                    setNewHerb({ ...newHerb, aliasesText: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">拼音首字母</label>
                <input
                  placeholder="如 hq"
                  value={newHerb.pinyinInitials}
                  onChange={(e) =>
                    setNewHerb({ ...newHerb, pinyinInitials: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">粵拼首字母</label>
                <input
                  placeholder="如 wk"
                  value={newHerb.jyutpingInitials}
                  onChange={(e) =>
                    setNewHerb({ ...newHerb, jyutpingInitials: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">分類</label>
                <select
                  value={newHerb.category}
                  onChange={(e) =>
                    setNewHerb({ ...newHerb, category: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                >
                  {HERB_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">百子櫃位</label>
                <input
                  placeholder="如 G-01"
                  value={newHerb.drawerCode}
                  onChange={(e) =>
                    setNewHerb({ ...newHerb, drawerCode: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">期初庫存（兩）</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={newHerb.stockLiang}
                  onChange={(e) =>
                    setNewHerb({ ...newHerb, stockLiang: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">預設劑量（錢）</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={newHerb.defaultDoseQian}
                  onChange={(e) =>
                    setNewHerb({ ...newHerb, defaultDoseQian: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#EFEAE0]">
              <button
                type="button"
                onClick={() => setShowNewHerb(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[#CFC6B5] text-xs cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#1F4E43] text-white text-xs font-medium cursor-pointer"
              >
                確認新增
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Record Purchase Batch Modal */}
      {showNewPurchase && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePurchase}
            className="w-full max-w-lg bg-[#FFFDF9] border border-[#E4DDD0] rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-serif text-lg font-semibold text-[#1E2421]">
              登記中藥進貨批次（自動入庫 + CMCHK 追溯）
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="block text-[#53605A] mb-1">選擇中藥材 *</label>
                <select
                  required
                  value={purchaseForm.herbId}
                  onChange={(e) =>
                    setPurchaseForm({ ...purchaseForm, herbId: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white"
                >
                  <option value="">請選擇飲片…</option>
                  {herbs.map((h) => (
                    <option key={h.id} value={h.id}>
                      [{h.drawerCode}] {h.name}（現存 {formatFen(h.stockFen)}）
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[#53605A] mb-1">供應商名稱 *</label>
                <input
                  required
                  placeholder="例如：德昌蔘茸藥材批發有限公司"
                  value={purchaseForm.supplierName}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      supplierName: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">進貨日期 *</label>
                <input
                  type="date"
                  required
                  value={purchaseForm.purchaseDate}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      purchaseDate: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">
                  入庫重量（1 司馬斤 = 16 兩）*
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="0.1"
                    step="0.5"
                    required
                    value={purchaseForm.quantityAmount}
                    onChange={(e) =>
                      setPurchaseForm({
                        ...purchaseForm,
                        quantityAmount: e.target.value,
                      })
                    }
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                  />
                  <select
                    value={purchaseForm.quantityUnit}
                    onChange={(e) =>
                      setPurchaseForm({
                        ...purchaseForm,
                        quantityUnit: e.target.value as "liang" | "qian",
                      })
                    }
                    className="px-2 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                  >
                    <option value="liang">兩</option>
                    <option value="qian">錢</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">批號</label>
                <input
                  placeholder="如 HK2026-08A"
                  value={purchaseForm.batchNumber}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      batchNumber: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">發票編號</label>
                <input
                  value={purchaseForm.invoiceNumber}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      invoiceNumber: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">總金額 (HK$)</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={purchaseForm.totalCostDollars}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      totalCostDollars: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[#53605A] mb-1">
                  有效日期（選填）
                </label>
                <input
                  type="date"
                  value={purchaseForm.expiryDate}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      expiryDate: e.target.value,
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#EFEAE0]">
              <button
                type="button"
                onClick={() => setShowNewPurchase(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[#CFC6B5] text-xs cursor-pointer"
              >
                取消
              </button>
              <button
                id="btn-confirm-purchase"
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#1F4E43] text-white text-xs font-medium cursor-pointer"
              >
                確認登記並入庫
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
