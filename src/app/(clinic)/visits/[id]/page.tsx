"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Lock,
  AlertTriangle,
  ShieldAlert,
  Trash2,
  Printer,
  FileCheck2,
  FilePlus2,
  BookOpen,
  History,
  BookmarkPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import HerbAutocomplete, { type CatalogHerb } from "@/components/HerbAutocomplete";
import {
  ADMINISTRATION_TEMPLATES,
  DECOCTION_TEMPLATES,
  PAYMENT_METHODS,
  PREGNANCY_STATUS_LABEL,
  PREP_METHODS,
  PREP_METHOD_LABEL,
  PULSE_TAGS,
  SYNDROME_SUGGESTIONS,
  TONGUE_BODY_TAGS,
  TONGUE_COATING_TAGS,
  TREATMENT_PRINCIPLE_SUGGESTIONS,
} from "@/lib/tcm-constants";
import { calculateVisitPricing, type PricingMode } from "@/lib/tcm-pricing";
import {
  evaluatePrescriptionSafety,
  type IncompatibilityRule,
} from "@/lib/tcm-safety";
import {
  centsToDollars,
  dollarsToCents,
  fenToGrams,
  fenToQian,
  formatFen,
  formatHKD,
} from "@/lib/tcm-units";

interface RxDraftItem {
  herbId: number;
  herbName: string;
  drawerCode: string;
  doseFen: number;
  prepMethod: string;
  unitPricePerQianCents: number;
  isPrecious: boolean;
  preciousSurchargeCents: number;
  preciousSurchargeMode: "per_qian" | "per_dose";
  isSchedule1: boolean;
  maxDoseFen: number;
  pregnancyRisk: "none" | "caution" | "contraindicated";
  incompatibilityGroup: string;
  aliases: string[];
  currentStockFen: number;
}

interface FormulaTemplateDTO {
  id: number;
  name: string;
  kind: "classic" | "personal";
  category: string;
  indications: string;
  defaultDecoctionNote: string;
  items: Array<{
    herbId: number;
    herbName: string;
    doseFen: number;
    prepMethod: string;
  }>;
}

interface VisitResponse {
  visit: {
    id: number;
    patientId: number;
    visitDate: string;
    status: "draft" | "finalized";
    chiefComplaint: string;
    historyOfPresentIllness: string;
    tongueTags: string[];
    tongueNote: string;
    pulseTags: string[];
    pulseNote: string;
    syndrome: string;
    treatmentPrinciple: string;
    clinicalNotes: string;
    finalizedAt: string | null;
  };
  patient: {
    id: number;
    patientCode: string;
    nameZh: string;
    nameEn: string;
    phone: string;
    allergies: string;
    pregnancyStatus: "none" | "pregnant" | "breastfeeding";
  };
  prescription: {
    id: number;
    formulaName: string;
    doseCount: number;
    administrationNote: string;
    decoctionNote: string;
    isDecocted: boolean;
    safetyAck: Array<{ alertId: string; title: string; reason: string }>;
    items: Array<{
      herbId: number;
      herbNameSnapshot: string;
      drawerCodeSnapshot: string;
      doseFen: number;
      prepMethod: string;
      unitPricePerQianCentsSnapshot: number;
      isPreciousSnapshot: boolean;
      preciousSurchargeCentsSnapshot: number;
      preciousSurchargeModeSnapshot: "per_qian" | "per_dose";
      isSchedule1Snapshot: boolean;
      currentStockFen: number;
      maxDoseFen: number;
      pregnancyRisk: "none" | "caution" | "contraindicated";
      incompatibilityGroup: string;
      aliases: string[];
    }>;
  } | null;
  receipt: {
    id: number;
    receiptNo: string;
    pricingMode: PricingMode;
    consultationFeeCents: number;
    flatHerbFeePerDoseCents: number;
    baseHerbFeeCents: number;
    preciousSurchargeCents: number;
    decoctionFeePerDoseCents: number;
    decoctionFeeTotalCents: number;
    discountCents: number;
    manualAdjustmentCents: number;
    totalCents: number;
    paymentMethod: string;
    issuedAt: string;
    notes: string;
  } | null;
  addenda: Array<{
    id: number;
    category: string;
    reason: string;
    content: string;
    createdAt: string;
  }>;
  certificates: Array<{
    id: number;
    certNo: string;
    certType: "sick_leave" | "attendance";
    diagnosis: string;
    restStartDate: string;
    restEndDate: string;
    restDays: number;
    issuedAt: string;
  }>;
  previousVisit: {
    id: number;
    visitDate: string;
    chiefComplaint: string;
    syndrome: string;
    treatmentPrinciple: string;
    formulaName: string;
    doseCount: number;
    items: Array<{
      id: number;
      herbNameSnapshot: string;
      doseFen: number;
      prepMethod: string;
    }>;
  } | null;
  settings: {
    defaultConsultationFeeCents: number;
    defaultFlatHerbFeePerDoseCents: number;
    defaultDecoctionFeePerDoseCents: number;
    defaultPricingMode: PricingMode;
    gramsPerTael: number;
    showGramsAlongside: boolean;
  };
}

export default function VisitWorkbenchPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const herbSearchRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<VisitResponse | null>(null);
  const [catalogHerbs, setCatalogHerbs] = useState<CatalogHerb[]>([]);
  const [incompatRules, setIncompatRules] = useState<IncompatibilityRule[]>([]);
  const [formulas, setFormulas] = useState<FormulaTemplateDTO[]>([]);

  // Editable clinical fields
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [hpi, setHpi] = useState("");
  const [tongueTags, setTongueTags] = useState<string[]>([]);
  const [tongueNote, setTongueNote] = useState("");
  const [pulseTags, setPulseTags] = useState<string[]>([]);
  const [pulseNote, setPulseNote] = useState("");
  const [syndrome, setSyndrome] = useState("");
  const [treatmentPrinciple, setTreatmentPrinciple] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");

  // Editable prescription fields
  const [formulaName, setFormulaName] = useState("");
  const [doseCount, setDoseCount] = useState(3);
  const [administrationNote, setAdministrationNote] = useState(
    ADMINISTRATION_TEMPLATES[0] as string
  );
  const [decoctionNote, setDecoctionNote] = useState(
    DECOCTION_TEMPLATES[0] as string
  );
  const [isDecocted, setIsDecocted] = useState(false);
  const [rxItems, setRxItems] = useState<RxDraftItem[]>([]);

  // Billing fields
  const [pricingMode, setPricingMode] = useState<PricingMode>("flat_per_dose");
  const [consultFeeDollars, setConsultFeeDollars] = useState("150");
  const [flatHerbFeeDollars, setFlatHerbFeeDollars] = useState("90");
  const [decoctionFeeDollars, setDecoctionFeeDollars] = useState("25");
  const [discountDollars, setDiscountDollars] = useState("0");
  const [adjustmentDollars, setAdjustmentDollars] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [receiptNotes, setReceiptNotes] = useState("");

  // Safety acknowledgements keyed by alertId
  const [ackReasons, setAckReasons] = useState<Record<string, string>>({});

  // UI states
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [finalizing, setFinalizing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showPrevVisit, setShowPrevVisit] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");

  // Save as personal formula modal
  const [showSaveFormula, setShowSaveFormula] = useState(false);
  const [newFormulaName, setNewFormulaName] = useState("");
  const [newFormulaIndications, setNewFormulaIndications] = useState("");

  // CMCHK Addendum form (for finalized visits)
  const [addendumCategory, setAddendumCategory] = useState<
    "clinical_note" | "prescription_correction" | "other"
  >("clinical_note");
  const [addendumReason, setAddendumReason] = useState("");
  const [addendumContent, setAddendumContent] = useState("");
  const [addingAddendum, setAddingAddendum] = useState(false);

  // Medical Certificate modal
  const [showCertModal, setShowCertModal] = useState(false);
  const [certType, setCertType] = useState<"sick_leave" | "attendance">(
    "sick_leave"
  );
  const [certDiagnosis, setCertDiagnosis] = useState("");
  const [certStartDate, setCertStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [certDays, setCertDays] = useState(1);
  const [certAttendanceTime, setCertAttendanceTime] = useState(
    new Date().toLocaleTimeString("zh-HK", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
  );
  const [certRemarks, setCertRemarks] = useState("");
  const [issuingCert, setIssuingCert] = useState(false);

  const loadAll = useCallback(async () => {
    const [visitRes, herbsRes, formulasRes] = await Promise.all([
      fetch(`/api/visits/${params.id}`),
      fetch("/api/herbs"),
      fetch("/api/formulas"),
    ]);

    if (visitRes.status === 401) {
      router.replace("/login");
      return;
    }

    if (!visitRes.ok) {
      setLoading(false);
      return;
    }

    const vData = (await visitRes.json()) as VisitResponse;
    const hData = await herbsRes.json();
    const fData = await formulasRes.json();

    setData(vData);
    setCatalogHerbs(hData.herbs ?? []);
    setIncompatRules(hData.incompatibilities ?? []);
    setFormulas(fData.formulas ?? []);

    setChiefComplaint(vData.visit.chiefComplaint);
    setHpi(vData.visit.historyOfPresentIllness);
    setTongueTags(vData.visit.tongueTags ?? []);
    setTongueNote(vData.visit.tongueNote);
    setPulseTags(vData.visit.pulseTags ?? []);
    setPulseNote(vData.visit.pulseNote);
    setSyndrome(vData.visit.syndrome);
    setTreatmentPrinciple(vData.visit.treatmentPrinciple);
    setClinicalNotes(vData.visit.clinicalNotes);

    if (vData.prescription) {
      setFormulaName(vData.prescription.formulaName);
      setDoseCount(vData.prescription.doseCount);
      setAdministrationNote(vData.prescription.administrationNote);
      setDecoctionNote(vData.prescription.decoctionNote);
      setIsDecocted(vData.prescription.isDecocted);
      setRxItems(
        vData.prescription.items.map((item) => ({
          herbId: item.herbId,
          herbName: item.herbNameSnapshot,
          drawerCode: item.drawerCodeSnapshot,
          doseFen: item.doseFen,
          prepMethod: item.prepMethod,
          unitPricePerQianCents: item.unitPricePerQianCentsSnapshot,
          isPrecious: item.isPreciousSnapshot,
          preciousSurchargeCents: item.preciousSurchargeCentsSnapshot,
          preciousSurchargeMode: item.preciousSurchargeModeSnapshot,
          isSchedule1: item.isSchedule1Snapshot,
          maxDoseFen: item.maxDoseFen,
          pregnancyRisk: item.pregnancyRisk,
          incompatibilityGroup: item.incompatibilityGroup,
          aliases: item.aliases,
          currentStockFen: item.currentStockFen,
        }))
      );
      const ackMap: Record<string, string> = {};
      for (const ack of vData.prescription.safetyAck ?? []) {
        ackMap[ack.alertId] = ack.reason;
      }
      setAckReasons(ackMap);
    }

    if (vData.receipt) {
      setPricingMode(vData.receipt.pricingMode);
      setConsultFeeDollars(
        String(centsToDollars(vData.receipt.consultationFeeCents))
      );
      setFlatHerbFeeDollars(
        String(centsToDollars(vData.receipt.flatHerbFeePerDoseCents))
      );
      setDecoctionFeeDollars(
        String(centsToDollars(vData.receipt.decoctionFeePerDoseCents))
      );
      setDiscountDollars(String(centsToDollars(vData.receipt.discountCents)));
      setAdjustmentDollars(
        String(centsToDollars(vData.receipt.manualAdjustmentCents))
      );
      setPaymentMethod(vData.receipt.paymentMethod);
      setReceiptNotes(vData.receipt.notes);
    } else {
      setPricingMode(vData.settings.defaultPricingMode);
      setConsultFeeDollars(
        String(centsToDollars(vData.settings.defaultConsultationFeeCents))
      );
      setFlatHerbFeeDollars(
        String(centsToDollars(vData.settings.defaultFlatHerbFeePerDoseCents))
      );
      setDecoctionFeeDollars(
        String(centsToDollars(vData.settings.defaultDecoctionFeePerDoseCents))
      );
    }

    setCertDiagnosis(vData.visit.syndrome || vData.visit.chiefComplaint || "");
    setLoading(false);
  }, [params.id, router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const isLocked = data?.visit.status === "finalized";

  const saveDraft = useCallback(
    async (silent = false) => {
      if (!data || isLocked) return true;
      setSaving(true);
      setErrorMsg("");
      try {
        const res = await fetch(`/api/visits/${data.visit.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chiefComplaint,
            historyOfPresentIllness: hpi,
            tongueTags,
            tongueNote,
            pulseTags,
            pulseNote,
            syndrome,
            treatmentPrinciple,
            clinicalNotes,
            prescription: {
              formulaName,
              doseCount,
              administrationNote,
              decoctionNote,
              isDecocted,
              items: rxItems.map((i) => ({
                herbId: i.herbId,
                doseFen: i.doseFen,
                prepMethod: i.prepMethod,
              })),
            },
          }),
        });
        if (!res.ok) {
          const err = await res.json();
          setErrorMsg(err.error || "儲存草稿失敗");
          return false;
        }
        if (!silent) {
          setSavedNotice(
            `已暫存 (${new Date().toLocaleTimeString("zh-HK", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })})`
          );
        }
        return true;
      } finally {
        setSaving(false);
      }
    },
    [
      data,
      isLocked,
      chiefComplaint,
      hpi,
      tongueTags,
      tongueNote,
      pulseTags,
      pulseNote,
      syndrome,
      treatmentPrinciple,
      clinicalNotes,
      formulaName,
      doseCount,
      administrationNote,
      decoctionNote,
      isDecocted,
      rxItems,
    ]
  );

  // Keyboard shortcuts: "/" focuses herb autocomplete; Ctrl/Cmd+S saves draft
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveDraft();
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (
        e.key === "/" &&
        !isLocked &&
        tag !== "INPUT" &&
        tag !== "TEXTAREA" &&
        tag !== "SELECT"
      ) {
        e.preventDefault();
        herbSearchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLocked, saveDraft]);

  // Real-time clinical safety evaluation
  const safetyAlerts = useMemo(() => {
    if (!data) return [];
    return evaluatePrescriptionSafety({
      items: rxItems.map((i) => ({
        herbId: i.herbId,
        name: i.herbName,
        aliases: i.aliases,
        doseFen: i.doseFen,
        maxDoseFen: i.maxDoseFen,
        isSchedule1: i.isSchedule1,
        pregnancyRisk: i.pregnancyRisk,
        incompatibilityGroup: i.incompatibilityGroup,
      })),
      pregnancyStatus: data.patient.pregnancyStatus,
      rules: incompatRules,
    });
  }, [data, rxItems, incompatRules]);

  const unacknowledgedCritical = useMemo(
    () =>
      safetyAlerts.filter(
        (a) => a.requiresAcknowledgement && !(ackReasons[a.id] || "").trim()
      ),
    [safetyAlerts, ackReasons]
  );

  // Real-time HK flexible pricing breakdown
  const pricing = useMemo(() => {
    return calculateVisitPricing({
      mode: pricingMode,
      doseCount,
      consultationFeeCents: dollarsToCents(Number(consultFeeDollars || 0)),
      flatHerbFeePerDoseCents: dollarsToCents(Number(flatHerbFeeDollars || 0)),
      isDecocted,
      decoctionFeePerDoseCents: dollarsToCents(
        Number(decoctionFeeDollars || 0)
      ),
      discountCents: dollarsToCents(Number(discountDollars || 0)),
      manualAdjustmentCents: dollarsToCents(Number(adjustmentDollars || 0)),
      items: rxItems.map((i) => ({
        herbName: i.herbName,
        doseFen: i.doseFen,
        unitPricePerQianCents: i.unitPricePerQianCents,
        isPrecious: i.isPrecious,
        preciousSurchargeCents: i.preciousSurchargeCents,
        preciousSurchargeMode: i.preciousSurchargeMode,
      })),
    });
  }, [
    pricingMode,
    doseCount,
    consultFeeDollars,
    flatHerbFeeDollars,
    isDecocted,
    decoctionFeeDollars,
    discountDollars,
    adjustmentDollars,
    rxItems,
  ]);

  function toggleTag(list: string[], setList: (v: string[]) => void, tag: string) {
    if (isLocked) return;
    if (list.includes(tag)) {
      setList(list.filter((t) => t !== tag));
    } else {
      setList([...list, tag]);
    }
  }

  function handleAddHerb(herb: CatalogHerb) {
    if (isLocked) return;
    const existing = rxItems.find((i) => i.herbId === herb.id);
    if (existing) {
      // Focus existing herb's dose input
      const el = document.getElementById(`dose-input-${herb.id}`);
      el?.focus();
      return;
    }

    setRxItems((prev) => [
      ...prev,
      {
        herbId: herb.id,
        herbName: herb.name,
        drawerCode: herb.drawerCode,
        doseFen: herb.defaultDoseFen,
        prepMethod: herb.defaultPrep || "normal",
        unitPricePerQianCents: herb.unitPricePerQianCents,
        isPrecious: herb.isPrecious,
        preciousSurchargeCents: herb.preciousSurchargeCents,
        preciousSurchargeMode: herb.preciousSurchargeMode,
        isSchedule1: herb.isSchedule1,
        maxDoseFen: herb.maxDoseFen,
        pregnancyRisk: herb.pregnancyRisk,
        incompatibilityGroup: herb.incompatibilityGroup,
        aliases: herb.aliases,
        currentStockFen: herb.stockFen,
      },
    ]);

    setTimeout(() => {
      const el = document.getElementById(
        `dose-input-${herb.id}`
      ) as HTMLInputElement | null;
      el?.focus();
      el?.select();
    }, 40);
  }

  function handleApplyFormula(templateIdStr: string) {
    setSelectedTemplateId(templateIdStr);
    if (!templateIdStr || isLocked) return;
    const tpl = formulas.find((f) => String(f.id) === templateIdStr);
    if (!tpl) return;

    const herbById = new Map(catalogHerbs.map((h) => [h.id, h]));
    const nextItems: RxDraftItem[] = [];
    for (const item of tpl.items) {
      const h = herbById.get(item.herbId);
      if (!h) continue;
      nextItems.push({
        herbId: h.id,
        herbName: h.name,
        drawerCode: h.drawerCode,
        doseFen: item.doseFen,
        prepMethod: item.prepMethod || h.defaultPrep || "normal",
        unitPricePerQianCents: h.unitPricePerQianCents,
        isPrecious: h.isPrecious,
        preciousSurchargeCents: h.preciousSurchargeCents,
        preciousSurchargeMode: h.preciousSurchargeMode,
        isSchedule1: h.isSchedule1,
        maxDoseFen: h.maxDoseFen,
        pregnancyRisk: h.pregnancyRisk,
        incompatibilityGroup: h.incompatibilityGroup,
        aliases: h.aliases,
        currentStockFen: h.stockFen,
      });
    }
    setFormulaName(tpl.name);
    setRxItems(nextItems);
    if (tpl.defaultDecoctionNote) {
      setDecoctionNote(tpl.defaultDecoctionNote);
    }
  }

  async function handleFinalizeVisit() {
    if (!data || isLocked) return;
    setErrorMsg("");

    if (unacknowledgedCritical.length > 0) {
      setErrorMsg(
        "請先就所有高危警示（十八反 / 附表1毒性中藥 / 妊娠禁用）填寫醫師臨床確認理由。"
      );
      return;
    }

    setFinalizing(true);
    try {
      // Persist latest draft first
      const savedOk = await saveDraft(true);
      if (!savedOk) {
        setFinalizing(false);
        return;
      }

      const safetyAcknowledgements = safetyAlerts
        .filter((a) => a.requiresAcknowledgement)
        .map((a) => ({
          alertId: a.id,
          title: a.title,
          reason: (ackReasons[a.id] || "").trim(),
        }));

      const res = await fetch(`/api/visits/${data.visit.id}/finalize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pricingMode,
          consultationFeeCents: dollarsToCents(Number(consultFeeDollars || 0)),
          flatHerbFeePerDoseCents: dollarsToCents(
            Number(flatHerbFeeDollars || 0)
          ),
          decoctionFeePerDoseCents: dollarsToCents(
            Number(decoctionFeeDollars || 0)
          ),
          discountCents: dollarsToCents(Number(discountDollars || 0)),
          manualAdjustmentCents: dollarsToCents(Number(adjustmentDollars || 0)),
          paymentMethod,
          receiptNotes,
          safetyAcknowledgements,
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setErrorMsg(result.error || "鎖定病歷失敗");
        setFinalizing(false);
        return;
      }

      await loadAll();
      setSavedNotice("病歷已鎖定並扣減庫存");
    } finally {
      setFinalizing(false);
    }
  }

  async function handleSavePersonalFormula(e: React.FormEvent) {
    e.preventDefault();
    if (!newFormulaName.trim() || rxItems.length === 0) return;
    const res = await fetch("/api/formulas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newFormulaName.trim(),
        kind: "personal",
        category: "經驗方",
        indications: newFormulaIndications.trim() || syndrome,
        defaultDecoctionNote: decoctionNote,
        items: rxItems.map((i) => ({
          herbId: i.herbId,
          doseFen: i.doseFen,
          prepMethod: i.prepMethod,
        })),
      }),
    });
    if (res.ok) {
      setShowSaveFormula(false);
      setNewFormulaName("");
      setNewFormulaIndications("");
      const fRes = await fetch("/api/formulas");
      const fData = await fRes.json();
      setFormulas(fData.formulas ?? []);
      setSavedNotice("已另存為個人經驗方");
    } else {
      const err = await res.json();
      setErrorMsg(err.error || "儲存經驗方失敗");
    }
  }

  async function handleAddAddendum(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !addendumReason.trim() || !addendumContent.trim()) return;
    setAddingAddendum(true);
    try {
      const res = await fetch(`/api/visits/${data.visit.id}/addenda`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: addendumCategory,
          reason: addendumReason,
          content: addendumContent,
        }),
      });
      if (res.ok) {
        setAddendumReason("");
        setAddendumContent("");
        await loadAll();
      }
    } finally {
      setAddingAddendum(false);
    }
  }

  async function handleIssueCertificate(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setIssuingCert(true);
    try {
      // Compute end date for sick leave
      let endDate = certStartDate;
      if (certType === "sick_leave" && certDays > 1) {
        const d = new Date(certStartDate + "T00:00:00");
        d.setDate(d.getDate() + certDays - 1);
        endDate = d.toISOString().slice(0, 10);
      }
      const res = await fetch(`/api/visits/${data.visit.id}/certificates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certType,
          diagnosis: certDiagnosis || syndrome || chiefComplaint || "中醫內科調理",
          restStartDate: certType === "sick_leave" ? certStartDate : "",
          restEndDate: certType === "sick_leave" ? endDate : "",
          restDays: certType === "sick_leave" ? certDays : 0,
          attendanceTime: certType === "attendance" ? certAttendanceTime : "",
          remarks: certRemarks,
        }),
      });
      const result = await res.json();
      if (res.ok && result.certificate?.id) {
        setShowCertModal(false);
        await loadAll();
        window.open(`/print/certificate/${result.certificate.id}`, "_blank");
      }
    } finally {
      setIssuingCert(false);
    }
  }

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-[#7B8580]">
        載入診症工作台…
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-10 text-center text-sm text-[#53605A]">
        找不到診症紀錄
      </div>
    );
  }

  const gramsPerTael = data.settings.gramsPerTael;
  const showGrams = data.settings.showGramsAlongside;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5 pb-16">
      {/* Top Sticky Action Bar */}
      <header className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl px-5 py-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/patients/${data.patient.id}`}
            className="inline-flex items-center gap-1 text-xs text-[#53605A] hover:text-[#1F4E43]"
          >
            <ArrowLeft className="w-4 h-4" />
            病人檔案
          </Link>
          <span className="text-[#CFC6B5]">|</span>
          <div className="flex items-baseline gap-2">
            <h1 className="font-serif text-lg font-semibold text-[#1E2421]">
              {data.patient.nameZh}
            </h1>
            <span className="text-xs font-mono text-[#7B8580]">
              {data.patient.patientCode}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
              isLocked
                ? "bg-[#E6F0EC] text-[#1F4E43]"
                : "bg-[#FEF7E8] text-[#9A5D12]"
            }`}
          >
            {isLocked && <Lock className="w-3 h-3" />}
            {isLocked ? "CMCHK 已鎖定病歷" : "診症草稿"}
          </span>

          {data.patient.pregnancyStatus !== "none" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#B43B2E] text-white text-xs font-semibold">
              <AlertTriangle className="w-3 h-3" />
              {PREGNANCY_STATUS_LABEL[data.patient.pregnancyStatus]}
            </span>
          )}
          {data.patient.allergies && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF7E8] text-[#9A5D12] border border-[#EBD5A7] text-xs font-medium">
              過敏：{data.patient.allergies}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span className="text-xs text-[#1F4E43] flex items-center gap-1 mr-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {savedNotice}
            </span>
          )}

          {!isLocked && (
            <button
              id="btn-save-draft"
              type="button"
              disabled={saving}
              onClick={() => saveDraft(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#CFC6B5] bg-white hover:bg-[#EFEAE0] text-xs font-medium text-[#38443F] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "暫存中…" : "暫存草稿 (Ctrl+S)"}
            </button>
          )}

          {isLocked && (
            <>
              <Link
                href={`/print/prescription/${data.visit.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1F4E43] hover:bg-[#163B32] text-white text-xs font-medium"
              >
                <Printer className="w-3.5 h-3.5" />
                列印執藥單 / 處方箋
              </Link>
              <Link
                href={`/print/receipt/${data.visit.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#1F4E43] text-[#1F4E43] hover:bg-[#E6F0EC] text-xs font-medium"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                列印正式收據
              </Link>
              <button
                id="btn-open-cert-modal"
                type="button"
                onClick={() => {
                  setCertDiagnosis(syndrome || chiefComplaint || "");
                  setShowCertModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#CFC6B5] bg-white hover:bg-[#EFEAE0] text-xs font-medium text-[#38443F] cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                開立病假/到診紙
              </button>
            </>
          )}
        </div>
      </header>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-[#FDF1EF] border border-[#E5B4AC] text-sm text-[#B43B2E] flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* Previous Visit Collapsible Reference */}
      {data.previousVisit && (
        <div className="bg-[#EFEAE0]/70 border border-[#DFD7C7] rounded-xl px-4 py-2.5">
          <button
            type="button"
            onClick={() => setShowPrevVisit((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-medium text-[#38443F] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <History className="w-3.5 h-3.5 text-[#1F4E43]" />
              上次已鎖定診症參考（
              {new Date(data.previousVisit.visitDate).toLocaleDateString("zh-HK")}
              ）：{data.previousVisit.syndrome || data.previousVisit.chiefComplaint || "—"}
              {data.previousVisit.formulaName
                ? ` · ${data.previousVisit.formulaName}`
                : ""}
            </span>
            {showPrevVisit ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
          {showPrevVisit && (
            <div className="mt-3 pt-3 border-t border-[#DFD7C7] space-y-2 text-xs">
              <div>
                <span className="font-semibold text-[#53605A]">主訴：</span>
                {data.previousVisit.chiefComplaint || "—"}　｜　
                <span className="font-semibold text-[#53605A]">治法：</span>
                {data.previousVisit.treatmentPrinciple || "—"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {data.previousVisit.items.map((item) => (
                  <span
                    key={item.id}
                    className="px-2 py-0.5 rounded bg-[#FFFDF9] border border-[#E4DDD0] text-[#1E2421]"
                  >
                    {item.herbNameSnapshot} {formatFen(item.doseFen)}
                    {item.prepMethod !== "normal"
                      ? `(${PREP_METHOD_LABEL[item.prepMethod]})`
                      : ""}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Two-Column Consultation & Prescription Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Four Examinations & Syndrome Differentiation */}
        <section className="lg:col-span-5 bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-5 shadow-2xs space-y-4">
          <h2 className="font-serif text-base font-semibold text-[#1F4E43] border-b border-[#EFEAE0] pb-2">
            一、四診摘要與辨證論治
          </h2>

          <div>
            <label
              htmlFor="visit-chief-complaint"
              className="block text-xs font-semibold text-[#53605A] mb-1"
            >
              主訴（Chief Complaint）
            </label>
            <textarea
              id="visit-chief-complaint"
              rows={2}
              disabled={isLocked}
              placeholder="例如：咳嗽伴白痰一週，夜間稍甚，畏風乏力…"
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm disabled:bg-[#F7F4EE]"
            />
          </div>

          <div>
            <label
              htmlFor="visit-hpi"
              className="block text-xs font-semibold text-[#53605A] mb-1"
            >
              現病史 / 兼症（二便、睡眠、納食、寒熱汗出）
            </label>
            <textarea
              id="visit-hpi"
              rows={2}
              disabled={isLocked}
              placeholder="例如：納可，寐淺易醒，大便偏軟日一行，小便清長…"
              value={hpi}
              onChange={(e) => setHpi(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm disabled:bg-[#F7F4EE]"
            />
          </div>

          {/* Tongue Quick-Select */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#53605A]">
              舌象快選（舌質 / 舌苔）
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[...TONGUE_BODY_TAGS, ...TONGUE_COATING_TAGS].map((tag) => {
                const active = tongueTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    disabled={isLocked}
                    onClick={() => toggleTag(tongueTags, setTongueTags, tag)}
                    className={`px-2 py-0.5 rounded-md text-xs transition cursor-pointer disabled:cursor-default ${
                      active
                        ? "bg-[#1F4E43] text-white font-medium"
                        : "bg-[#F7F4EE] text-[#38443F] border border-[#E4DDD0] hover:bg-[#EFEAE0]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              disabled={isLocked}
              placeholder="舌象補充說明（選填）"
              value={tongueNote}
              onChange={(e) => setTongueNote(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-xs disabled:bg-[#F7F4EE]"
            />
          </div>

          {/* Pulse Quick-Select */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#53605A]">
              脈象快選
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PULSE_TAGS.map((tag) => {
                const active = pulseTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    disabled={isLocked}
                    onClick={() => toggleTag(pulseTags, setPulseTags, tag)}
                    className={`px-2 py-0.5 rounded-md text-xs transition cursor-pointer disabled:cursor-default ${
                      active
                        ? "bg-[#1F4E43] text-white font-medium"
                        : "bg-[#F7F4EE] text-[#38443F] border border-[#E4DDD0] hover:bg-[#EFEAE0]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              disabled={isLocked}
              placeholder="左右寸關尺脈補充（例如：左弦細、右關滑）"
              value={pulseNote}
              onChange={(e) => setPulseNote(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-xs disabled:bg-[#F7F4EE]"
            />
          </div>

          {/* Syndrome & Treatment Principle */}
          <div className="grid grid-cols-1 gap-3 pt-1">
            <div>
              <label
                htmlFor="visit-syndrome"
                className="block text-xs font-semibold text-[#53605A] mb-1"
              >
                中醫辨證（Syndrome）
              </label>
              <input
                id="visit-syndrome"
                list="syndrome-datalist"
                disabled={isLocked}
                placeholder="輸入或選擇證型，如：脾虛濕盛證、肝鬱脾虛證…"
                value={syndrome}
                onChange={(e) => setSyndrome(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm disabled:bg-[#F7F4EE]"
              />
              <datalist id="syndrome-datalist">
                {SYNDROME_SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="visit-principle"
                className="block text-xs font-semibold text-[#53605A] mb-1"
              >
                治法（Treatment Principle）
              </label>
              <input
                id="visit-principle"
                list="principle-datalist"
                disabled={isLocked}
                placeholder="例如：健脾益氣，化痰止咳"
                value={treatmentPrinciple}
                onChange={(e) => setTreatmentPrinciple(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm disabled:bg-[#F7F4EE]"
              />
              <datalist id="principle-datalist">
                {TREATMENT_PRINCIPLE_SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="visit-notes"
                className="block text-xs font-semibold text-[#53605A] mb-1"
              >
                醫師內部備註（不印於病人處方箋）
              </label>
              <textarea
                id="visit-notes"
                rows={2}
                disabled={isLocked}
                placeholder="戒口叮囑、下次複診跟進重點…"
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-xs disabled:bg-[#F7F4EE]"
              />
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Raw Herb Prescription & Live Safety Alerts */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE0] pb-2.5">
              <h2 className="font-serif text-base font-semibold text-[#1F4E43]">
                二、中藥飲片處方（傳統 錢 / 兩 / 分）
              </h2>

              {!isLocked && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#53605A]" />
                    <select
                      aria-label="套用經方或經驗方"
                      value={selectedTemplateId}
                      onChange={(e) => handleApplyFormula(e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-[#CFC6B5] bg-white text-xs"
                    >
                      <option value="">套用經方 / 個人經驗方…</option>
                      <optgroup label="個人經驗方">
                        {formulas
                          .filter((f) => f.kind === "personal")
                          .map((f) => (
                            <option key={f.id} value={f.id}>
                              ★ {f.name} ({f.items.length}味)
                            </option>
                          ))}
                      </optgroup>
                      <optgroup label="經典方劑">
                        {formulas
                          .filter((f) => f.kind === "classic")
                          .map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name} ({f.items.length}味)
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </div>

                  {rxItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewFormulaName(formulaName || "");
                        setNewFormulaIndications(syndrome || "");
                        setShowSaveFormula(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#CFC6B5] hover:bg-[#EFEAE0] text-xs text-[#38443F] cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      存為經驗方
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Fast Multi-Script Herb Search */}
            {!isLocked && (
              <HerbAutocomplete
                herbs={catalogHerbs}
                existingHerbIds={rxItems.map((i) => i.herbId)}
                inputRef={herbSearchRef}
                onSelect={handleAddHerb}
              />
            )}

            {/* Formula name & dose count bar */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  方名 / 加減備註（選填）
                </label>
                <input
                  disabled={isLocked}
                  placeholder="例如：六君子湯加減"
                  value={formulaName}
                  onChange={(e) => setFormulaName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm disabled:bg-[#F7F4EE]"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="rx-dose-count"
                  className="block text-xs font-medium text-[#53605A] mb-1"
                >
                  總劑數（帖）
                </label>
                <input
                  id="rx-dose-count"
                  type="number"
                  min={1}
                  max={60}
                  disabled={isLocked}
                  value={doseCount}
                  onChange={(e) =>
                    setDoseCount(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-sm font-mono disabled:bg-[#F7F4EE]"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[#CFC6B5] bg-[#F7F4EE] text-xs font-medium text-[#38443F] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={isDecocted}
                    onChange={(e) => setIsDecocted(e.target.checked)}
                    className="rounded accent-[#1F4E43]"
                  />
                  診所代煎服務
                </label>
              </div>
            </div>

            {/* Prescription Items Table */}
            <div className="border border-[#E4DDD0] rounded-xl overflow-hidden">
              {rxItems.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#7B8580]">
                  尚未加入中藥飲片。請於上方搜尋框輸入藥名、別名（如「北芪」）、拼音（如「hq」）或粵拼（如「wk」），或套用上方經典方劑。
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F7F4EE] border-b border-[#E4DDD0] text-[11px] text-[#53605A] font-semibold">
                        <th className="py-2 px-3">百子櫃</th>
                        <th className="py-2 px-3">中藥飲片</th>
                        <th className="py-2 px-3">單劑量（錢）</th>
                        <th className="py-2 px-3">傳統顯示 / 克數</th>
                        <th className="py-2 px-3">特殊煎法</th>
                        {!isLocked && <th className="py-2 px-2 text-right">刪</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {rxItems.map((item, idx) => {
                        const totalNeeded = item.doseFen * doseCount;
                        const shortStock =
                          !isLocked && totalNeeded > item.currentStockFen;
                        return (
                          <tr key={item.herbId} className="hover:bg-[#F7F4EE]/50">
                            <td className="py-2 px-3 font-mono text-xs text-[#7B8580]">
                              {item.drawerCode || "—"}
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-[#1E2421]">
                                  {item.herbName}
                                </span>
                                {item.isSchedule1 && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FDF1EF] text-[#B43B2E] border border-[#EBC5BF] font-semibold">
                                    附表1
                                  </span>
                                )}
                                {item.isPrecious && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FEF7E8] text-[#9A5D12] border border-[#EBD5A7]">
                                    貴細
                                  </span>
                                )}
                              </div>
                              {shortStock && (
                                <div className="text-[10px] text-[#B43B2E] mt-0.5">
                                  庫存不足（需 {formatFen(totalNeeded)}，現存{" "}
                                  {formatFen(item.currentStockFen)}）
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-1">
                                <input
                                  id={`dose-input-${item.herbId}`}
                                  type="number"
                                  min={0.1}
                                  max={100}
                                  step={0.5}
                                  disabled={isLocked}
                                  value={fenToQian(item.doseFen)}
                                  onChange={(e) => {
                                    const qian = Number(e.target.value);
                                    if (!Number.isFinite(qian) || qian <= 0) return;
                                    const nextFen = Math.max(
                                      1,
                                      Math.round(qian * 10)
                                    );
                                    setRxItems((prev) =>
                                      prev.map((row, i) =>
                                        i === idx
                                          ? { ...row, doseFen: nextFen }
                                          : row
                                      )
                                    );
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      herbSearchRef.current?.focus();
                                    }
                                  }}
                                  className="w-20 px-2 py-1 rounded border border-[#CFC6B5] bg-white text-sm font-mono disabled:bg-[#F7F4EE]"
                                />
                                <span className="text-xs text-[#53605A]">錢</span>
                              </div>
                            </td>
                            <td className="py-2 px-3 text-xs font-mono text-[#1F4E43] whitespace-nowrap">
                              {formatFen(item.doseFen)}
                              {showGrams && (
                                <span className="text-[#7B8580] ml-1">
                                  ({fenToGrams(item.doseFen, gramsPerTael)}g)
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3">
                              <select
                                disabled={isLocked}
                                value={item.prepMethod}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setRxItems((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, prepMethod: val } : row
                                    )
                                  );
                                }}
                                className="px-2 py-1 rounded border border-[#CFC6B5] bg-white text-xs disabled:bg-[#F7F4EE]"
                              >
                                {PREP_METHODS.map((m) => (
                                  <option key={m.value} value={m.value}>
                                    {m.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            {!isLocked && (
                              <td className="py-2 px-2 text-right">
                                <button
                                  type="button"
                                  aria-label={`移除 ${item.herbName}`}
                                  onClick={() =>
                                    setRxItems((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  className="p-1 rounded hover:bg-[#FDF1EF] text-[#7B8580] hover:text-[#B43B2E] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Live Clinical Safety Engine Panel */}
            {safetyAlerts.length > 0 && (
              <div className="space-y-2.5" id="safety-alerts-panel">
                <div className="text-xs font-semibold text-[#B43B2E] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  即時處方安全檢核警示（{safetyAlerts.length} 項）
                </div>
                {safetyAlerts.map((alert) => {
                  const isCrit = alert.severity === "critical";
                  return (
                    <div
                      key={alert.id}
                      className={`p-3.5 rounded-xl border space-y-2 ${
                        isCrit
                          ? "bg-[#FDF1EF] border-[#E5B4AC] text-[#8E261D]"
                          : "bg-[#FEF7E8] border-[#EBD5A7] text-[#844F0D]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold text-xs">
                          {alert.title}
                        </div>
                        {alert.requiresAcknowledgement && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#B43B2E] text-white font-semibold shrink-0">
                            須醫師確認
                          </span>
                        )}
                      </div>
                      <p className="text-xs opacity-90">{alert.detail}</p>
                      {alert.requiresAcknowledgement && (
                        <div>
                          <input
                            type="text"
                            disabled={isLocked}
                            placeholder="請輸入醫師確認原因（例如：已核對炮製熟附子並標明先煎 45 分鐘）"
                            value={ackReasons[alert.id] ?? ""}
                            onChange={(e) =>
                              setAckReasons((prev) => ({
                                ...prev,
                                [alert.id]: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-[#E5B4AC] bg-white text-xs text-[#1E2421] disabled:bg-[#FFFDF9]"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Decoction & Administration Instructions */}
            <div className="grid grid-cols-1 gap-3 pt-1">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#53605A]">
                    服法指示
                  </label>
                  {!isLocked && (
                    <div className="flex gap-1">
                      {ADMINISTRATION_TEMPLATES.slice(0, 2).map((tpl, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setAdministrationNote(tpl)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-[#F7F4EE] border border-[#E4DDD0] text-[#53605A] hover:bg-[#EFEAE0] cursor-pointer"
                        >
                          範本{i + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <input
                  disabled={isLocked}
                  value={administrationNote}
                  onChange={(e) => setAdministrationNote(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-xs disabled:bg-[#F7F4EE]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#53605A]">
                    煎煮方法
                  </label>
                  {!isLocked && (
                    <div className="flex gap-1">
                      {DECOCTION_TEMPLATES.slice(0, 2).map((tpl, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setDecoctionNote(tpl)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-[#F7F4EE] border border-[#E4DDD0] text-[#53605A] hover:bg-[#EFEAE0] cursor-pointer"
                        >
                          常規煎法{i + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={decoctionNote}
                  onChange={(e) => setDecoctionNote(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-xs disabled:bg-[#F7F4EE]"
                />
              </div>
            </div>
          </div>

          {/* Flexible HK Pricing & Finalize Card */}
          <div className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE0] pb-2.5">
              <h2 className="font-serif text-base font-semibold text-[#1F4E43]">
                三、診金、藥費計價與病歷鎖定
              </h2>
              <div className="inline-flex rounded-lg border border-[#CFC6B5] p-0.5 bg-[#F7F4EE] text-xs">
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => setPricingMode("flat_per_dose")}
                  className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                    pricingMode === "flat_per_dose"
                      ? "bg-[#1F4E43] text-white"
                      : "text-[#53605A]"
                  }`}
                >
                  每劑定價 + 貴細加收
                </button>
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => setPricingMode("per_herb_weight")}
                  className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                    pricingMode === "per_herb_weight"
                      ? "bg-[#1F4E43] text-white"
                      : "text-[#53605A]"
                  }`}
                >
                  逐味按重計價
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="block text-[#53605A] mb-1">診金 (HK$)</label>
                <input
                  type="number"
                  min={0}
                  disabled={isLocked}
                  value={consultFeeDollars}
                  onChange={(e) => setConsultFeeDollars(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono disabled:bg-[#F7F4EE]"
                />
              </div>

              {pricingMode === "flat_per_dose" && (
                <div>
                  <label className="block text-[#53605A] mb-1">
                    每劑定價 (HK$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={isLocked}
                    value={flatHerbFeeDollars}
                    onChange={(e) => setFlatHerbFeeDollars(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono disabled:bg-[#F7F4EE]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[#53605A] mb-1">
                  代煎/劑 (HK$)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={isLocked || !isDecocted}
                  value={decoctionFeeDollars}
                  onChange={(e) => setDecoctionFeeDollars(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono disabled:bg-[#F7F4EE]"
                />
              </div>

              <div>
                <label className="block text-[#53605A] mb-1">折扣 (HK$)</label>
                <input
                  type="number"
                  min={0}
                  disabled={isLocked}
                  value={discountDollars}
                  onChange={(e) => setDiscountDollars(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#CFC6B5] bg-white font-mono disabled:bg-[#F7F4EE]"
                />
              </div>

              <div>
                <label className="block text-[#53605A] mb-1">付款方式</label>
                <select
                  disabled={isLocked}
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#CFC6B5] bg-white disabled:bg-[#F7F4EE]"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm.value} value={pm.value}>
                      {pm.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Pricing Summary Breakdown */}
            <div className="bg-[#F7F4EE] border border-[#E4DDD0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-[#38443F] space-y-1">
                <div>
                  診金 {formatHKD(pricing.consultationFeeCents)} ＋ 中藥費{" "}
                  {formatHKD(pricing.baseHerbFeeCents)}
                  {pricing.preciousSurchargeTotalCents > 0 &&
                    ` ＋ 貴細藥加收 ${formatHKD(pricing.preciousSurchargeTotalCents)}`}
                  {pricing.decoctionFeeTotalCents > 0 &&
                    ` ＋ 代煎費 ${formatHKD(pricing.decoctionFeeTotalCents)}`}
                  {pricing.discountCents > 0 &&
                    ` － 折扣 ${formatHKD(pricing.discountCents)}`}
                </div>
                {pricing.preciousDetails.length > 0 && (
                  <div className="text-[11px] text-[#9A5D12]">
                    貴細明細：
                    {pricing.preciousDetails
                      .map((p) => `${p.herbName} ${formatHKD(p.surchargeCents)}`)
                      .join("、")}
                  </div>
                )}
                {data.receipt && (
                  <div className="text-[11px] text-[#1F4E43] font-medium">
                    已開立收據編號：{data.receipt.receiptNo}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <div className="text-[11px] text-[#7B8580]">應收總額</div>
                  <div className="font-serif text-2xl font-bold text-[#1F4E43]">
                    {formatHKD(
                      data.receipt ? data.receipt.totalCents : pricing.totalCents
                    )}
                  </div>
                </div>

                {!isLocked && (
                  <button
                    id="btn-finalize-visit"
                    type="button"
                    disabled={finalizing}
                    onClick={handleFinalizeVisit}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1F4E43] hover:bg-[#163B32] text-white text-sm font-semibold shadow-sm transition disabled:opacity-50 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    {finalizing ? "鎖定與扣減庫存中…" : "確認配藥並鎖定病歷"}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* CMCHK Append-Only Addenda & Issued Certificates (Finalized visits) */}
          {isLocked && (
            <div className="grid grid-cols-1 gap-4">
              {/* Issued Certificates */}
              {data.certificates.length > 0 && (
                <div className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-5 space-y-2.5">
                  <h3 className="text-sm font-semibold text-[#1F4E43]">
                    已開立證明書（{data.certificates.length}）
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {data.certificates.map((c) => (
                      <Link
                        key={c.id}
                        href={`/print/certificate/${c.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-[#F7F4EE] hover:bg-[#EFEAE0] text-xs font-medium text-[#1E2421]"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#1F4E43]" />
                        {c.certType === "sick_leave" ? "病假證明書" : "到診證明書"}{" "}
                        ({c.certNo}
                        {c.certType === "sick_leave" ? ` · ${c.restDays}天` : ""})
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* CMCHK Addendum Log */}
              <div className="bg-[#FFFDF9] border border-[#E4DDD0] rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#1E2421]">
                    CMCHK 病歷附註（Addendum — 不可覆寫原紀錄）
                  </h3>
                  <p className="text-xs text-[#7B8580] mt-0.5">
                    已鎖定病歷依香港中醫藥管理委員會指引不可修改原文；如需補充覆診反饋或更正說明，請於下方新增帶時間戳之附註。
                  </p>
                </div>

                {data.addenda.length > 0 && (
                  <div className="space-y-2">
                    {data.addenda.map((a) => (
                      <div
                        key={a.id}
                        className="p-3 rounded-lg bg-[#F7F4EE] border-l-3 border-[#8C6A32] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#7B8580]">
                          <span className="font-semibold text-[#8C6A32]">
                            原因：{a.reason}
                          </span>
                          <span className="font-mono">
                            {new Date(a.createdAt).toLocaleString("zh-HK")}
                          </span>
                        </div>
                        <p className="text-[#1E2421] whitespace-pre-wrap">
                          {a.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAddAddendum} className="space-y-3 pt-2 border-t border-[#EFEAE0]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={addendumCategory}
                      onChange={(e) =>
                        setAddendumCategory(
                          e.target.value as typeof addendumCategory
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-xs"
                    >
                      <option value="clinical_note">臨床補充紀錄</option>
                      <option value="prescription_correction">處方更正說明</option>
                      <option value="other">其他附註</option>
                    </select>
                    <input
                      id="input-addendum-reason"
                      required
                      placeholder="修訂 / 補充原因 *"
                      value={addendumReason}
                      onChange={(e) => setAddendumReason(e.target.value)}
                      className="sm:col-span-2 px-3 py-1.5 rounded-lg border border-[#CFC6B5] bg-white text-xs"
                    />
                  </div>
                  <textarea
                    id="input-addendum-content"
                    required
                    rows={2}
                    placeholder="輸入附註詳細內容 *"
                    value={addendumContent}
                    onChange={(e) => setAddendumContent(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-xs"
                  />
                  <div className="flex justify-end">
                    <button
                      id="btn-submit-addendum"
                      type="submit"
                      disabled={addingAddendum}
                      className="px-4 py-1.5 rounded-lg bg-[#8C6A32] hover:bg-[#735626] text-white text-xs font-medium cursor-pointer"
                    >
                      {addingAddendum ? "新增中…" : "新增附註紀錄"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Save as Personal Formula Modal */}
      {showSaveFormula && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePersonalFormula}
            className="w-full max-w-md bg-[#FFFDF9] border border-[#E4DDD0] rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-serif text-lg font-semibold text-[#1E2421]">
              將目前處方存為個人經驗方
            </h3>
            <div>
              <label className="block text-xs font-medium text-[#53605A] mb-1">
                經驗方名稱 *
              </label>
              <input
                required
                autoFocus
                placeholder="例如：自擬宣肺止咳湯"
                value={newFormulaName}
                onChange={(e) => setNewFormulaName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#53605A] mb-1">
                主治 / 適用證型
              </label>
              <input
                value={newFormulaIndications}
                onChange={(e) => setNewFormulaIndications(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveFormula(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[#CFC6B5] text-xs cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#1F4E43] text-white text-xs font-medium cursor-pointer"
              >
                儲存至方劑庫
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Issue Sick Leave / Attendance Certificate Modal */}
      {showCertModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleIssueCertificate}
            className="w-full max-w-md bg-[#FFFDF9] border border-[#E4DDD0] rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-serif text-lg font-semibold text-[#1E2421]">
              開立 CMCHK 病假紙 / 到診證明書
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCertType("sick_leave")}
                className={`flex-1 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                  certType === "sick_leave"
                    ? "bg-[#1F4E43] text-white border-[#1F4E43]"
                    : "bg-white text-[#38443F] border-[#CFC6B5]"
                }`}
              >
                病假證明書（病假紙）
              </button>
              <button
                type="button"
                onClick={() => setCertType("attendance")}
                className={`flex-1 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                  certType === "attendance"
                    ? "bg-[#1F4E43] text-white border-[#1F4E43]"
                    : "bg-white text-[#38443F] border-[#CFC6B5]"
                }`}
              >
                到診證明書（到診紙）
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#53605A] mb-1">
                中醫診斷 *
              </label>
              <input
                required
                value={certDiagnosis}
                onChange={(e) => setCertDiagnosis(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
              />
            </div>

            {certType === "sick_leave" ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#53605A] mb-1">
                    建議休假開始日
                  </label>
                  <input
                    type="date"
                    required
                    value={certStartDate}
                    onChange={(e) => setCertStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#53605A] mb-1">
                    病假日數（天）
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={certDays}
                    onChange={(e) =>
                      setCertDays(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#53605A] mb-1">
                  到診時間
                </label>
                <input
                  value={certAttendanceTime}
                  onChange={(e) => setCertAttendanceTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#53605A] mb-1">
                備註（選填）
              </label>
              <input
                value={certRemarks}
                onChange={(e) => setCertRemarks(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#CFC6B5] bg-white text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCertModal(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[#CFC6B5] text-xs cursor-pointer"
              >
                取消
              </button>
              <button
                id="btn-confirm-issue-cert"
                type="submit"
                disabled={issuingCert}
                className="px-4 py-1.5 rounded-lg bg-[#1F4E43] text-white text-xs font-medium cursor-pointer"
              >
                {issuingCert ? "開立中…" : "開立並開啟列印頁"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
