// Counts read from the latest Mondo release when the site builds: how many cross-references (xrefs) Mondo
// has to each outside resource, how many of those are exact mappings (source="MONDO:equivalentTo"),
// and how many links it has to each linkout website.
// If a file can't be fetched, these return null and the pages leave the numbers out.

const RELEASE = "https://github.com/monarch-initiative/mondo/releases/latest/download";

export interface Refs { total: number; exact: number }
interface ReleaseCounts { release?: string; xrefs: Record<string, Refs>; links: Record<string, number> }

const read = (file: string) =>
  fetch(`${RELEASE}/${file}`).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  });
const warn = (file: string) => (err: Error) => {
  console.warn(`[release] Couldn't read ${file} (${err.message}).`);
  return null;
};

let counts: Promise<ReleaseCounts | null> | undefined;
export function releaseCounts(): Promise<ReleaseCounts | null> {
  counts ??= read("mondo-base.obo")
    .then((obo) => {
      const xrefs: Record<string, Refs> = {};
      const links: Record<string, number> = {}; // linkouts, by website
      for (const stanza of obo.split("\n[Term]").slice(1)) {
        const term = stanza.split("\n[")[0];
        if (!/^id: MONDO:/m.test(term) || /^is_obsolete: true/m.test(term)) continue;
        for (const [line, prefix] of term.matchAll(/^xref: ([^:\s]+):.*$/gm)) {
          const refs = (xrefs[prefix] ??= { total: 0, exact: 0 });
          refs.total++;
          if (line.includes("MONDO:equivalentTo")) refs.exact++;
        }
        for (const [, host] of term.matchAll(/curated_content_resource "?https?:\/\/(?:www\.)?([^/"\s]+)/g)) {
          links[host] = (links[host] ?? 0) + 1;
        }
      }
      return { release: /^data-version: mondo\/releases\/(\d{4}-\d{2}-\d{2})/m.exec(obo)?.[1], xrefs, links };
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
