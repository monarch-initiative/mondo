// Counts rare diseases by source from the latest Mondo rare disease subset (mondo-rare.obo, the same
// file offered on the Downloads page), read when the site builds. If the file can't be fetched,
// this returns null and the homepage leaves the rare disease box out.

const RARE_OBO = "https://purl.obolibrary.org/obo/mondo/subsets/mondo-rare.obo";

// The rare disease authorities compared on the homepage and in the overlap chart on the Rare Diseases page.
export const RARE_AUTHORITIES = [
  { label: "GARD", subset: "gard_rare" },
  { label: "NORD", subset: "nord_rare" },
  { label: "Orphanet", subset: "orphanet_rare" },
];

export interface RareCounts {
  release?: string;
  total: number;
  bySubset: Record<string, number>;
  /** How many diseases are on exactly each combination of authority lists, largest first. */
  combinations: { subsets: string[]; count: number }[];
}

let cached: Promise<RareCounts | null> | undefined;

export function rareCounts(): Promise<RareCounts | null> {
  cached ??= fetch(RARE_OBO)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    })
    .then((obo) => {
      const release = /^data-version: mondo\/releases\/(\d{4}-\d{2}-\d{2})/m.exec(obo)?.[1];
      const bySubset: Record<string, number> = {};
      const combos: Record<string, number> = {};
      for (const stanza of obo.split("\n[Term]").slice(1)) {
        const term = stanza.split("\n[")[0];
        if (/^is_obsolete: true/m.test(term)) continue;
        const subsets = new Set([...term.matchAll(/^subset: (\S+)/gm)].map((m) => m[1]));
        for (const s of subsets) bySubset[s] = (bySubset[s] ?? 0) + 1;
        const combo = RARE_AUTHORITIES.map((a) => a.subset).filter((s) => subsets.has(s)).join(" ");
        if (combo) combos[combo] = (combos[combo] ?? 0) + 1;
      }
      const combinations = Object.entries(combos)
        .map(([key, count]) => ({ subsets: key.split(" "), count }))
        .sort((a, b) => b.count - a.count);
      return { release, total: bySubset.rare ?? 0, bySubset, combinations };
    })
    .catch((err) => {
      console.warn(`[rare] Couldn't read the rare disease subset (${err.message}).`);
      return null;
    });
  return cached;
}
