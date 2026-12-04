/**
 * Exact Hong Kong Traditional Chinese Medicine weight & currency utilities.
 *
 * Weight is stored internally as integer "fen" (分):
 *   1 分 = 1
 *   1 錢 = 10 分
 *   1 兩 = 10 錢 = 100 分
 *   1 斤 (香港司馬斤) = 16 司馬兩 = 1600 分
 *
 * Default HK 司馬秤 conversion: 1 司馬兩 = 37.8 g (1 錢 = 3.78 g), configurable (e.g. 37.5 g).
 */

export const FEN_PER_QIAN = 10;
export const FEN_PER_LIANG = 100;
export const DEFAULT_GRAMS_PER_TAEL = 37.8;

export type TraditionalUnit = "fen" | "qian" | "liang";

export function toFen(value: number, unit: TraditionalUnit): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  switch (unit) {
    case "fen":
      return Math.round(value);
    case "qian":
      return Math.round(value * FEN_PER_QIAN);
    case "liang":
      return Math.round(value * FEN_PER_LIANG);
  }
}

export function fenToQian(fen: number): number {
  return fen / FEN_PER_QIAN;
}

export function fenToGrams(
  fen: number,
  gramsPerTael: number = DEFAULT_GRAMS_PER_TAEL
): number {
  const grams = (fen / FEN_PER_LIANG) * gramsPerTael;
  return Math.round(grams * 10) / 10;
}

/**
 * Formats integer fen into crisp HK traditional weight strings:
 *   5   -> "5分"
 *   15  -> "1錢5分"
 *   30  -> "3錢"
 *   100 -> "1兩"
 *   120 -> "1兩2錢"
 *   125 -> "1兩2錢5分"
 */
export function formatFen(fen: number): string {
  const safe = Math.round(fen);
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);

  if (abs === 0) return "0錢";

  const liang = Math.floor(abs / FEN_PER_LIANG);
  const remAfterLiang = abs % FEN_PER_LIANG;
  const qian = Math.floor(remAfterLiang / FEN_PER_QIAN);
  const remFen = remAfterLiang % FEN_PER_QIAN;

  const parts: string[] = [];
  if (liang > 0) parts.push(`${liang}兩`);
  if (qian > 0) parts.push(`${qian}錢`);
  if (remFen > 0) parts.push(`${remFen}分`);

  return `${sign}${parts.join("")}`;
}

export function formatFenWithGrams(
  fen: number,
  gramsPerTael: number = DEFAULT_GRAMS_PER_TAEL,
  showGrams: boolean = true
): string {
  const trad = formatFen(fen);
  if (!showGrams) return trad;
  return `${trad} (${fenToGrams(fen, gramsPerTael)}g)`;
}

/**
 * Formats HKD cents as "HK$120" or "HK$120.50".
 */
export function formatHKD(cents: number, alwaysShowDecimals = false): string {
  const safe = Math.round(cents);
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const dollars = Math.floor(abs / 100);
  const rem = abs % 100;

  const formattedDollars = dollars.toLocaleString("en-HK");
  if (rem === 0 && !alwaysShowDecimals) {
    return `${sign}HK$${formattedDollars}`;
  }
  return `${sign}HK$${formattedDollars}.${rem.toString().padStart(2, "0")}`;
}

export function dollarsToCents(dollars: number): number {
  if (!Number.isFinite(dollars)) return 0;
  return Math.round(dollars * 100);
}

export function centsToDollars(cents: number): number {
  return Math.round(cents) / 100;
}
