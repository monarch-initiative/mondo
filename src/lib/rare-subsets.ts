// Counts rare diseases by source from the latest Mondo rare disease subset (mondo-rare.obo, the same
// file offered on the Downloads page), read when the site builds. If the file can't be fetched,
// this returns null and the homepage leaves the rare disease box out.

const RARE_OBO = "https://purl.obolibrary.org/obo/mondo/subsets/mondo-rare.obo";

export interface RareCounts { release?: string; total: number; bySubset: Record<string, number> }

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
      for (const stanza of obo.split("\n[Term]").slice(1)) {
        const term = stanza.split("\n[")[0];
        if (/^is_obsolete: true/m.test(term)) continue;
        for (const s of new Set([...term.matchAll(/^subset: (\S+)/gm)].map((m) => m[1]))) {
          bySubset[s] = (bySubset[s] ?? 0) + 1;
        }
      }
      return { release, total: bySubset.rare ?? 0, bySubset };
    })
    .catch((err) => {
      console.warn(`[rare] Couldn't read the rare disease subset (${err.message}).`);
      return null;
    });
  return cached;
}
