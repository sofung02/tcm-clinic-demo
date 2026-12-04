import { formatFen } from "./tcm-units";

export type AlertSeverity = "critical" | "warning";
export type AlertCategory =
  | "eighteen_incompatibles"
  | "nineteen_antagonisms"
  | "pregnancy"
  | "schedule1"
  | "overdose";

export interface SafetyAlert {
  id: string;
  severity: AlertSeverity;
  category: AlertCategory;
  title: string;
  detail: string;
  herbNames: string[];
  requiresAcknowledgement: boolean;
}

export interface SafetyHerbItem {
  herbId: number;
  name: string;
  aliases?: string[];
  doseFen: number;
  maxDoseFen: number;
  isSchedule1: boolean;
  pregnancyRisk: "none" | "caution" | "contraindicated";
  incompatibilityGroup?: string | null;
}

export interface IncompatibilityRule {
  herbAKey: string;
  herbBKey: string;
  type: "eighteen_incompatibles" | "nineteen_antagonisms";
  description: string;
}

function herbMatchesRuleKey(herb: SafetyHerbItem, ruleKey: string): boolean {
  if (herb.incompatibilityGroup && herb.incompatibilityGroup === ruleKey) {
    return true;
  }
  if (herb.name === ruleKey || herb.name.includes(ruleKey)) {
    return true;
  }
  if (herb.aliases?.some((a) => a === ruleKey || a.includes(ruleKey))) {
    return true;
  }
  return false;
}

export function evaluatePrescriptionSafety(params: {
  items: SafetyHerbItem[];
  pregnancyStatus: "none" | "pregnant" | "breastfeeding";
  rules: IncompatibilityRule[];
}): SafetyAlert[] {
  const alerts: SafetyAlert[] = [];
  const { items, pregnancyStatus, rules } = params;

  // 1. Pairwise 十八反 & 十九畏
  const seenRulePairs = new Set<string>();
  for (const rule of rules) {
    const matchingA = items.filter((h) => herbMatchesRuleKey(h, rule.herbAKey));
    const matchingB = items.filter((h) => herbMatchesRuleKey(h, rule.herbBKey));

    for (const a of matchingA) {
      for (const b of matchingB) {
        if (a.herbId === b.herbId) continue;
        const pairKey = [
          rule.type,
          Math.min(a.herbId, b.herbId),
          Math.max(a.herbId, b.herbId),
        ].join(":");
        if (seenRulePairs.has(pairKey)) continue;
        seenRulePairs.add(pairKey);

        const isEighteen = rule.type === "eighteen_incompatibles";
        alerts.push({
          id: pairKey,
          severity: isEighteen ? "critical" : "warning",
          category: rule.type,
          title: isEighteen
            ? `十八反配伍禁忌：${a.name} × ${b.name}`
            : `十九畏配伍警示：${a.name} × ${b.name}`,
          detail: rule.description,
          herbNames: [a.name, b.name],
          requiresAcknowledgement: isEighteen,
        });
      }
    }
  }

  // 2. Per-herb checks: Schedule 1 toxic herbs, overdose, pregnancy
  for (const item of items) {
    if (item.isSchedule1) {
      alerts.push({
        id: `schedule1:${item.herbId}`,
        severity: "critical",
        category: "schedule1",
        title: `《中醫藥條例》附表 1 毒性中藥材：${item.name}`,
        detail: `${item.name} 屬於香港《中醫藥條例》附表 1 毒性中藥材，開立前須確認炮製規格、劑量及先煎要求。`,
        herbNames: [item.name],
        requiresAcknowledgement: true,
      });
    }

    if (item.maxDoseFen > 0 && item.doseFen > item.maxDoseFen) {
      alerts.push({
        id: `overdose:${item.herbId}`,
        severity: item.isSchedule1 ? "critical" : "warning",
        category: "overdose",
        title: `超量提醒：${item.name}（${formatFen(item.doseFen)}）`,
        detail: `目前單劑量 ${formatFen(item.doseFen)} 超過常用建議上限 ${formatFen(item.maxDoseFen)}，請核對劑量。`,
        herbNames: [item.name],
        requiresAcknowledgement: item.isSchedule1,
      });
    }

    if (
      (pregnancyStatus === "pregnant" || pregnancyStatus === "breastfeeding") &&
      item.pregnancyRisk !== "none"
    ) {
      const isContra = item.pregnancyRisk === "contraindicated";
      const stateText =
        pregnancyStatus === "pregnant" ? "懷孕中" : "哺乳期";
      alerts.push({
        id: `pregnancy:${item.herbId}`,
        severity: isContra ? "critical" : "warning",
        category: "pregnancy",
        title: isContra
          ? `妊娠禁用（病人${stateText}）：${item.name}`
          : `妊娠慎用（病人${stateText}）：${item.name}`,
        detail: isContra
          ? `病人標記為「${stateText}」，${item.name} 屬妊娠禁用中藥，請立即調整處方或確認臨床理由。`
          : `病人標記為「${stateText}」，${item.name} 屬妊娠慎用中藥，請權衡劑量與配伍。`,
        herbNames: [item.name],
        requiresAcknowledgement: isContra,
      });
    }
  }

  // Sort critical first
  alerts.sort((a, b) => {
    if (a.severity === b.severity) return 0;
    return a.severity === "critical" ? -1 : 1;
  });

  return alerts;
}
