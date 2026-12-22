// The resources in src/data/sources.yaml, with their counts from the latest Mondo release.
import { loadYaml } from "./data";
import { releaseCounts } from "./mondo-release";

export interface Source {
  id: string;
  name: string;
  prefix: string;
  role: string;
  description: string;
  url?: string;
  link?: string;
  flags?: string[];
  provides?: string[];
  version?: string;
  docs?: string;
  /** Cross-references (xrefs) to this resource in Mondo, or links to its website for linkouts. 0 if there are none or the release can't be read. */
  count: number;
  exact: number;
}

export const FLAGS: Record<string, { label: string; meaning: string }> = {
  rare: { label: "Rare disease authority", meaning: "Mondo relies on this resource to say which diseases are rare." },
  provider: { label: "Direct content provider", meaning: "The resource maintains its own content in Mondo, which is updated monthly." },
};

export const prefixes = (s: Source) => s.prefix.split(",").map((p) => p.trim());

export async function loadSources(): Promise<Source[]> {
  const release = await releaseCounts();
  return loadYaml<Source[]>("sources.yaml").map((s) => {
    const refs = prefixes(s).map((p) => release?.xrefs[p]);
    const sum = (key: "total" | "exact") => refs.reduce((n, r) => n + (r?.[key] ?? 0), 0);
    return { ...s, count: s.link ? release?.links[s.link] ?? 0 : sum("total"), exact: sum("exact") };
  });
}
