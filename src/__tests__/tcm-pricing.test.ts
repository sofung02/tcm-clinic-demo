import { describe, expect, it } from "vitest";
import { calculateVisitPricing } from "@/lib/tcm-pricing";

describe("tcm-pricing (HK flexible clinic pricing)", () => {
  it("calculates flat-rate per dose + precious herb surcharge + decoction", () => {
    const result = calculateVisitPricing({
      mode: "flat_per_dose",
      doseCount: 3,
      consultationFeeCents: 15000, // HK$150
      flatHerbFeePerDoseCents: 9000, // HK$90/劑 * 3 = HK$270
      isDecocted: true,
      decoctionFeePerDoseCents: 2500, // HK$25/劑 * 3 = HK$75
      discountCents: 2000, // -HK$20
      manualAdjustmentCents: 0,
      items: [
        {
          herbName: "黃芪",
          doseFen: 40,
          unitPricePerQianCents: 600,
          isPrecious: false,
          preciousSurchargeCents: 0,
          preciousSurchargeMode: "per_qian",
        },
        {
          herbName: "川貝母",
          doseFen: 20, // 2錢 * HK$25 = HK$50/劑 * 3劑 = HK$150
          unitPricePerQianCents: 4000,
          isPrecious: true,
          preciousSurchargeCents: 2500,
          preciousSurchargeMode: "per_qian",
        },
      ],
    });

    expect(result.consultationFeeCents).toBe(15000);
    expect(result.baseHerbFeeCents).toBe(27000);
    expect(result.preciousSurchargeTotalCents).toBe(15000);
    expect(result.decoctionFeeTotalCents).toBe(7500);
    expect(result.totalCents).toBe(62500); // 150 + 270 + 150 + 75 - 20 = HK$625
  });

  it("calculates exact per-herb weight pricing", () => {
    const result = calculateVisitPricing({
      mode: "per_herb_weight",
      doseCount: 2,
      consultationFeeCents: 15000,
      flatHerbFeePerDoseCents: 9000,
      isDecocted: false,
      decoctionFeePerDoseCents: 2500,
      discountCents: 0,
      manualAdjustmentCents: 0,
      items: [
        {
          herbName: "黨參",
          doseFen: 40, // 4錢 * HK$6 = HK$24/劑 * 2 = HK$48
          unitPricePerQianCents: 600,
          isPrecious: false,
          preciousSurchargeCents: 0,
          preciousSurchargeMode: "per_qian",
        },
        {
          herbName: "西洋參",
          doseFen: 15, // 1.5錢 * HK$32 = HK$48/劑 * 2 = HK$96
          unitPricePerQianCents: 3200,
          isPrecious: true,
          preciousSurchargeCents: 2000,
          preciousSurchargeMode: "per_qian",
        },
      ],
    });

    expect(result.baseHerbFeeCents).toBe(14400); // HK$144
    expect(result.preciousSurchargeTotalCents).toBe(0);
    expect(result.totalCents).toBe(29400); // HK$150 + HK$144
  });
});
