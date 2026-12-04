import { describe, expect, it } from "vitest";
import { SEED_FORMULAS, SEED_HERBS } from "@/db/seed-data";
import { searchHerbs } from "@/lib/tcm-search";

describe("tcm-search & seed-data integrity", () => {
  const searchable = SEED_HERBS.map((h, i) => ({
    id: i + 1,
    name: h.name,
    aliases: h.aliases,
    pinyinFull: h.pinyinFull,
    pinyinInitials: h.pinyinInitials,
    jyutpingInitials: h.jyutpingInitials,
    drawerCode: h.drawerCode,
    category: h.category,
  }));

  it("seeds at least 170 unique HK raw herbs and 30 classic formulas", () => {
    expect(SEED_HERBS.length).toBeGreaterThanOrEqual(170);
    expect(new Set(SEED_HERBS.map((h) => h.name)).size).toBe(SEED_HERBS.length);
    expect(new Set(SEED_HERBS.map((h) => h.drawerCode)).size).toBe(
      SEED_HERBS.length
    );
    expect(SEED_FORMULAS.length).toBe(30);
  });

  it("ensures every herb referenced in all 30 classic formulas exists in SEED_HERBS", () => {
    const herbNames = new Set(SEED_HERBS.map((h) => h.name));
    const missing: string[] = [];
    for (const f of SEED_FORMULAS) {
      for (const item of f.items) {
        if (!herbNames.has(item.herbName)) {
          missing.push(`${f.name}:${item.herbName}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("matches HK aliases, Pinyin initials, and Cantonese Jyutping initials", () => {
    expect(searchHerbs(searchable, "北芪")[0]?.name).toBe("黃芪");
    expect(searchHerbs(searchable, "雲苓")[0]?.name).toBe("茯苓");
    expect(searchHerbs(searchable, "淮山")[0]?.name).toBe("山藥");
    expect(searchHerbs(searchable, "hq").some((h) => h.name === "黃芪")).toBe(
      true
    );
    expect(searchHerbs(searchable, "wk").some((h) => h.name === "黃芪")).toBe(
      true
    );
    expect(searchHerbs(searchable, "A-01")[0]?.name).toBe("麻黃");
  });
});
