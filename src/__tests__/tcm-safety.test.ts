import { describe, expect, it } from "vitest";
import { SEED_INCOMPATIBILITIES } from "@/db/seed-data";
import { evaluatePrescriptionSafety } from "@/lib/tcm-safety";

describe("tcm-safety (十八反 / 十九畏 / 妊娠 / 附表1 / 超量)", () => {
  it("flags 十八反 critical incompatibility and Schedule 1 for 製附子 + 法半夏", () => {
    const alerts = evaluatePrescriptionSafety({
      items: [
        {
          herbId: 1,
          name: "製附子",
          doseFen: 30,
          maxDoseFen: 40,
          isSchedule1: true,
          pregnancyRisk: "contraindicated",
          incompatibilityGroup: "烏頭",
        },
        {
          herbId: 2,
          name: "法半夏",
          doseFen: 30,
          maxDoseFen: 40,
          isSchedule1: false,
          pregnancyRisk: "caution",
          incompatibilityGroup: "半夏",
        },
      ],
      pregnancyStatus: "none",
      rules: SEED_INCOMPATIBILITIES,
    });

    expect(
      alerts.some(
        (a) =>
          a.category === "eighteen_incompatibles" &&
          a.severity === "critical" &&
          a.requiresAcknowledgement
      )
    ).toBe(true);

    expect(
      alerts.some(
        (a) => a.category === "schedule1" && a.herbNames.includes("製附子")
      )
    ).toBe(true);
  });

  it("flags 十九畏 warning for 人參 + 五靈脂", () => {
    const alerts = evaluatePrescriptionSafety({
      items: [
        {
          herbId: 10,
          name: "人參",
          doseFen: 20,
          maxDoseFen: 30,
          isSchedule1: false,
          pregnancyRisk: "none",
          incompatibilityGroup: "人參",
        },
        {
          herbId: 11,
          name: "五靈脂",
          doseFen: 20,
          maxDoseFen: 30,
          isSchedule1: false,
          pregnancyRisk: "caution",
          incompatibilityGroup: "五靈脂",
        },
      ],
      pregnancyStatus: "none",
      rules: SEED_INCOMPATIBILITIES,
    });

    expect(alerts.some((a) => a.category === "nineteen_antagonisms")).toBe(
      true
    );
  });

  it("triggers pregnancy contraindication only when patient is pregnant/breastfeeding", () => {
    const baseItems = [
      {
        herbId: 20,
        name: "紅花",
        doseFen: 15,
        maxDoseFen: 30,
        isSchedule1: false,
        pregnancyRisk: "contraindicated" as const,
        incompatibilityGroup: "",
      },
    ];

    const nonPreg = evaluatePrescriptionSafety({
      items: baseItems,
      pregnancyStatus: "none",
      rules: SEED_INCOMPATIBILITIES,
    });
    expect(nonPreg.some((a) => a.category === "pregnancy")).toBe(false);

    const preg = evaluatePrescriptionSafety({
      items: baseItems,
      pregnancyStatus: "pregnant",
      rules: SEED_INCOMPATIBILITIES,
    });
    expect(
      preg.some(
        (a) =>
          a.category === "pregnancy" &&
          a.severity === "critical" &&
          a.requiresAcknowledgement
      )
    ).toBe(true);
  });

  it("triggers overdose alert when doseFen exceeds maxDoseFen", () => {
    const alerts = evaluatePrescriptionSafety({
      items: [
        {
          herbId: 30,
          name: "細辛",
          doseFen: 20, // 2錢 > 1錢 limit
          maxDoseFen: 10,
          isSchedule1: true,
          pregnancyRisk: "caution",
          incompatibilityGroup: "細辛",
        },
      ],
      pregnancyStatus: "none",
      rules: SEED_INCOMPATIBILITIES,
    });

    expect(
      alerts.some((a) => a.category === "overdose" && a.severity === "critical")
    ).toBe(true);
  });
});
