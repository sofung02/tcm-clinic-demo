export interface SearchableHerb {
  id: number;
  name: string;
  aliases: string[];
  pinyinFull: string;
  pinyinInitials: string;
  jyutpingInitials: string;
  drawerCode: string;
  category: string;
}

/**
 * Multi-script Hong Kong herb search engine:
 * Matches Traditional Chinese canonical name, HK aliases (e.g. 北芪 -> 黃芪),
 * Mandarin Pinyin initials/full (e.g. "hq" -> 黃芪),
 * Cantonese Jyutping initials (e.g. "wk" -> 黃芪), and drawer code (e.g. "A-01").
 */
export function searchHerbs<T extends SearchableHerb>(
  herbs: T[],
  rawQuery: string,
  limit = 20
): T[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return herbs.slice(0, limit);

  const scored: Array<{ herb: T; score: number }> = [];

  for (const herb of herbs) {
    let bestScore = 0;
    const nameLower = herb.name.toLowerCase();
    const drawerLower = herb.drawerCode.toLowerCase();
    const pinyinInit = herb.pinyinInitials.toLowerCase();
    const pinyinFull = herb.pinyinFull.toLowerCase();
    const jyutpingInit = herb.jyutpingInitials.toLowerCase();

    if (nameLower === query) {
      bestScore = Math.max(bestScore, 100);
    } else if (nameLower.startsWith(query)) {
      bestScore = Math.max(bestScore, 92);
    } else if (nameLower.includes(query)) {
      bestScore = Math.max(bestScore, 75);
    }

    for (const alias of herb.aliases) {
      const aliasLower = alias.toLowerCase();
      if (aliasLower === query) {
        bestScore = Math.max(bestScore, 96);
      } else if (aliasLower.startsWith(query)) {
        bestScore = Math.max(bestScore, 88);
      } else if (aliasLower.includes(query)) {
        bestScore = Math.max(bestScore, 72);
      }
    }

    if (pinyinInit === query || jyutpingInit === query) {
      bestScore = Math.max(bestScore, 90);
    } else if (pinyinInit.startsWith(query) || jyutpingInit.startsWith(query)) {
      bestScore = Math.max(bestScore, 82);
    }

    if (pinyinFull === query) {
      bestScore = Math.max(bestScore, 86);
    } else if (pinyinFull.startsWith(query)) {
      bestScore = Math.max(bestScore, 78);
    } else if (pinyinFull.includes(query)) {
      bestScore = Math.max(bestScore, 60);
    }

    if (drawerLower && drawerLower === query) {
      bestScore = Math.max(bestScore, 85);
    } else if (drawerLower && drawerLower.startsWith(query)) {
      bestScore = Math.max(bestScore, 65);
    }

    if (bestScore > 0) {
      scored.push({ herb, score: bestScore });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.herb.name.localeCompare(b.herb.name, "zh-Hant-HK");
  });

  return scored.slice(0, limit).map((s) => s.herb);
}
