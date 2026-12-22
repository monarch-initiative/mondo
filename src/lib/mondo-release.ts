// Counts read from the latest Mondo release when the site builds: how many diseases and exact synonyms
// Mondo has (using the same rules as Mondo's own COUNT-*.sparql statistics queries), how many cross-references (xrefs) Mondo
// has to each outside resource, how many of those are exact mappings (source="MONDO:equivalentTo"),
// and how many links it has to each linkout website.
// If a file can't be fetched, these return null and the pages leave the numbers out.

const RELEASE = "https://github.com/monarch-initiative/mondo/releases/latest/download";

export interface Refs { total: number; exact: number }
export interface DiseaseCounts { total: number; human: number; nonHuman: number; rare: number; exactSynonyms: number }
interface ReleaseCounts { release?: string; diseases: DiseaseCounts; rareLists: string[][]; xrefs: Record<string, Refs>; links: Record<string, number> }

const read = (file: string) =>
  fetch(`${RELEASE}/${file}`).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  });
const warn = (file: string) => (err: Error) => {
  console.warn(`[release] Couldn't read ${file} (${err.message}).`);
  return null;
};

// The top terms: "disease", "human disease" and "non-human animal disease".
const DISEASE = "MONDO:0000001";
const HUMAN = "MONDO:0700096";
const NON_HUMAN = "MONDO:0005583";

let counts: Promise<ReleaseCounts | null> | undefined;
export function releaseCounts(): Promise<ReleaseCounts | null> {
  counts ??= read("mondo-base.obo")
    .then((obo) => {
      const xrefs: Record<string, Refs> = {};
      const links: Record<string, number> = {}; // linkouts, by website
      const children: Record<string, string[]> = {};
      const subsets: Record<string, string[]> = {}; // the lists each term is on, such as rare or gard_rare
      const exactSynonyms: Record<string, number> = {}; // current terms only, by term
      for (const stanza of obo.split("\n[Term]").slice(1)) {
        const term = stanza.split("\n[")[0];
        const id = /^id: (MONDO:\S+)/m.exec(term)?.[1];
        if (!id || /^is_obsolete: true/m.test(term)) continue;
        for (const [, parent] of term.matchAll(/^is_a: (MONDO:\d+)/gm)) (children[parent] ??= []).push(id);
        subsets[id] = [...term.matchAll(/^subset: (\S+)/gm)].map((m) => m[1]);
        exactSynonyms[id] = new Set([...term.matchAll(/^synonym: "((?:[^"\\]|\\.)*)" EXACT/gm)].map((m) => m[1])).size;
        for (const [line, prefix] of term.matchAll(/^xref: ([^:\s]+):.*$/gm)) {
          const refs = (xrefs[prefix] ??= { total: 0, exact: 0 });
          refs.total++;
          if (line.includes("MONDO:equivalentTo")) refs.exact++;
        }
        for (const [, host] of term.matchAll(/curated_content_resource "?https?:\/\/(?:www\.)?([^/"\s]+)/g)) {
          links[host] = (links[host] ?? 0) + 1;
        }
      }
      // A top term and everything below it.
      const under = (top: string) => {
        const found = new Set([top]);
        for (const id of found) for (const child of children[id] ?? []) found.add(child);
        return found;
      };
      const all = under(DISEASE);
      const human = under(HUMAN);
      const diseases = {
        total: all.size,
        human: human.size,
        nonHuman: under(NON_HUMAN).size,
        rare: [...human].filter((id) => subsets[id].includes("rare")).length,
        exactSynonyms: [...all].reduce((n, id) => n + exactSynonyms[id], 0),
      };
      // For each disease on a rare disease list, the lists it's on.
      const rareLists = [...all].map((id) => subsets[id].filter((s) => /(^|_)rare$/.test(s))).filter((s) => s.length);
      return { release: /^data-version: mondo\/releases\/(\d{4}-\d{2}-\d{2})/m.exec(obo)?.[1], diseases, rareLists, xrefs, links };
    })
    .catch(warn("mondo-base.obo"));
  return counts;
}

/** All exact mappings to external terminologies. */
export async function exactMappingCount(): Promise<number | null> {
  const c = await releaseCounts();
  return c && Object.values(c.xrefs).reduce((n, r) => n + r.exact, 0);
}

let versions: Promise<Record<string, string> | null> | undefined;
/** The version of each integrated source used in the latest release, by its name in source-versions.tsv. */
export function sourceVersions(): Promise<Record<string, string> | null> {
  versions ??= read("source-versions.tsv")
    .then((tsv) => Object.fromEntries(
      tsv.trim().split("\n").slice(1).map((l) => l.split("\t")).map((c) => [c[0], (c[3] ?? "").replace(/"/g, "").trim()]),
    ))
    .catch(warn("source-versions.tsv"));
  return versions;
}
