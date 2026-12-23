// Counts rare diseases by authority from the latest Mondo release, read when the site builds, using the
// same rules as Mondo's own COUNT-rare_subsets.sparql query. If the release can't be fetched, this
// returns null and the pages leave the rare disease counts out.
import { releaseCounts } from "./mondo-release";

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

export async function rareCounts(): Promise<RareCounts | null> {
  const counts = await releaseCounts();
  if (!counts) return null;
  const bySubset: Record<string, number> = {};
  const combos: Record<string, number> = {};
  for (const lists of counts.rareLists) {
    for (const s of lists) bySubset[s] = (bySubset[s] ?? 0) + 1;
    const combo = RARE_AUTHORITIES.map((a) => a.subset).filter((s) => lists.includes(s)).join(" ");
    if (combo) combos[combo] = (combos[combo] ?? 0) + 1;
  }
  const combinations = Object.entries(combos)
    .map(([key, count]) => ({ subsets: key.split(" "), count }))
    .sort((a, b) => b.count - a.count);
  return { release: counts.release, total: counts.diseases.rare, bySubset, combinations };
}
