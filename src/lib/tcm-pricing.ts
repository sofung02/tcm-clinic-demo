export type PricingMode = "flat_per_dose" | "per_herb_weight";

export interface PricingHerbInput {
  herbName: string;
  doseFen: number; // single dose weight in fen (10 fen = 1 qian)
  unitPricePerQianCents: number;
  isPrecious: boolean;
  preciousSurchargeCents: number;
  preciousSurchargeMode: "per_qian" | "per_dose";
}

export interface PricingCalculationInput {
  mode: PricingMode;
  doseCount: number;
  consultationFeeCents: number;
  flatHerbFeePerDoseCents: number;
  isDecocted: boolean;
  decoctionFeePerDoseCents: number;
  discountCents: number;
  manualAdjustmentCents: number;
  items: PricingHerbInput[];
}

export interface PricingBreakdown {
  consultationFeeCents: number;
  baseHerbFeeCents: number;
  preciousSurchargeTotalCents: number;
  decoctionFeeTotalCents: number;
  discountCents: number;
  manualAdjustmentCents: number;
  subtotalCents: number;
  totalCents: number;
  preciousDetails: Array<{
    herbName: string;
    surchargeCents: number;
  }>;
}

export function calculateVisitPricing(
  input: PricingCalculationInput
): PricingBreakdown {
  const doseCount = Math.max(0, Math.round(input.doseCount));
  const consultationFeeCents = Math.max(
    0,
    Math.round(input.consultationFeeCents)
  );
  const decoctionFeeTotalCents = input.isDecocted
    ? Math.max(0, Math.round(input.decoctionFeePerDoseCents)) * doseCount
    : 0;
  const discountCents = Math.max(0, Math.round(input.discountCents));
  const manualAdjustmentCents = Math.round(input.manualAdjustmentCents);

  let baseHerbFeeCents = 0;
  let preciousSurchargeTotalCents = 0;
  const preciousDetails: Array<{ herbName: string; surchargeCents: number }> =
    [];

  if (input.mode === "flat_per_dose") {
    baseHerbFeeCents =
      doseCount > 0 && input.items.length > 0
        ? Math.max(0, Math.round(input.flatHerbFeePerDoseCents)) * doseCount
        : 0;

    for (const item of input.items) {
      if (!item.isPrecious || item.preciousSurchargeCents <= 0) continue;
      const singleDoseSurcharge =
        item.preciousSurchargeMode === "per_qian"
          ? Math.round((item.doseFen / 10) * item.preciousSurchargeCents)
          : Math.round(item.preciousSurchargeCents);
      const itemTotal = singleDoseSurcharge * doseCount;
      if (itemTotal > 0) {
        preciousSurchargeTotalCents += itemTotal;
        preciousDetails.push({
          herbName: item.herbName,
          surchargeCents: itemTotal,
        });
      }
    }
  } else {
    // Exact per-herb weight pricing: sum(pricePerQian * (doseFen / 10) * doseCount)
    for (const item of input.items) {
      const singleDosePrice = Math.round(
        (item.doseFen / 10) * Math.max(0, item.unitPricePerQianCents)
      );
      baseHerbFeeCents += singleDosePrice * doseCount;
    }
  }

  const subtotalCents =
    consultationFeeCents +
    baseHerbFeeCents +
    preciousSurchargeTotalCents +
    decoctionFeeTotalCents;

  const totalCents = Math.max(
    0,
    subtotalCents - discountCents + manualAdjustmentCents
  );

  return {
    consultationFeeCents,
    baseHerbFeeCents,
    preciousSurchargeTotalCents,
    decoctionFeeTotalCents,
    discountCents,
    manualAdjustmentCents,
    subtotalCents,
    totalCents,
    preciousDetails,
  };
}
