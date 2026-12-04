import { describe, expect, it } from "vitest";
import {
  fenToGrams,
  formatFen,
  formatHKD,
  toFen,
} from "@/lib/tcm-units";

describe("tcm-units (HK 司馬秤 & HKD)", () => {
  it("converts traditional units to exact integer fen", () => {
    expect(toFen(5, "fen")).toBe(5);
    expect(toFen(3, "qian")).toBe(30);
    expect(toFen(1.5, "qian")).toBe(15);
    expect(toFen(1, "liang")).toBe(100);
  });

  it("formats fen cleanly into 兩/錢/分", () => {
    expect(formatFen(0)).toBe("0錢");
    expect(formatFen(5)).toBe("5分");
    expect(formatFen(15)).toBe("1錢5分");
    expect(formatFen(30)).toBe("3錢");
    expect(formatFen(100)).toBe("1兩");
    expect(formatFen(120)).toBe("1兩2錢");
    expect(formatFen(125)).toBe("1兩2錢5分");
  });

  it("converts fen to grams using HK standard 37.8g and 37.5g per tael", () => {
    expect(fenToGrams(100, 37.8)).toBe(37.8);
    expect(fenToGrams(30, 37.8)).toBe(11.3);
    expect(fenToGrams(10, 37.5)).toBe(3.8);
  });

  it("formats HKD cents accurately", () => {
    expect(formatHKD(15000)).toBe("HK$150");
    expect(formatHKD(15050)).toBe("HK$150.50");
    expect(formatHKD(15000, true)).toBe("HK$150.00");
  });
});
