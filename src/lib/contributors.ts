// The GitHub contributors shown on the Contribute page. scripts/contributors/update.mjs collects them,
// and a monthly workflow on master publishes the result on the contributors-data branch.
// The build downloads that file with a hard timeout, and falls back to the copy in src/data
// (written by the same script with --summary), so a slow or missing download never holds up a deploy.
import fs from "node:fs";
import path from "node:path";

export const CONTRIBUTORS_URL = "https://raw.githubusercontent.com/monarch-initiative/mondo/contributors-data/contributors.json";
const FALLBACK = path.resolve("src/data/contributors.json");
const TIMEOUT_MS = 8000;

export const TYPES = [
  { key: "issue", label: "Issues" },
  { key: "pr", label: "Pull requests" },
  { key: "issue_comment", label: "Issue comments" },
  { key: "pr_comment", label: "PR comments" },
  { key: "review", label: "Reviews" },
  { key: "review_comment", label: "Review comments" },
  { key: "discussion", label: "Discussions" },
  { key: "discussion_comment", label: "Discussion comments" },
  { key: "commit", label: "Commits" },
] as const;

export interface Contributor {
  handle: string;
  name: string | null;
  avatar: string | null;
  total: number;
  counts: Record<string, number>;
  first: string | null;
  last: string | null;
}

interface ContributorData { generated_at: string; repos: string[]; contributors: Contributor[] }

let cached: Promise<ContributorData & { from: "download" | "fallback" }> | undefined;

export function loadContributors() {
  cached ??= fetch(CONTRIBUTORS_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<ContributorData>;
    })
    .then((d) => ({ ...d, from: "download" as const }))
    .catch((err) => {
      console.warn(`[contributors] Couldn't download ${CONTRIBUTORS_URL} (${err.message}), using src/data/contributors.json.`);
      return { ...(JSON.parse(fs.readFileSync(FALLBACK, "utf8")) as ContributorData), from: "fallback" as const };
    });
  return cached;
}
