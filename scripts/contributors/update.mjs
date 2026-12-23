#!/usr/bin/env node
// Collects every GitHub contribution to the Mondo repositories, by user, into one JSON file:
// per-item records (so later runs can top up without double counting) and a per-user summary
// that the website reads (src/pages/pages/contributors.astro).
//
// All GitHub calls go through the `gh` CLI, so the script never handles a token itself.
// In GitHub Actions, set GH_TOKEN to the workflow's GITHUB_TOKEN.
//
//   node scripts/contributors/update.mjs --data contributors.json [--summary src/data/contributors.json]
//                                        [--rest-only] [--reviews-rest] [--refresh-names]
//
// No data file yet: full back-fill. Data file present: every source is fetched only from the time of
// its last successful run (minus a day of overlap; records are keyed by GitHub ID, so the overlap is
// not counted twice).
//
// Sources, per repository:
//   issue, pr               REST /issues (state=all, since=)
//   issue_comment, pr_comment  REST /issues/comments (since=)
//   review_comment          REST /pulls/comments (since=)
//   review                  GraphQL pullRequests ordered by UPDATED_AT, stopping at the last run
//                           (REST has no repository-wide list; --reviews-rest fetches /pulls/N/reviews
//                           per pull request instead, which is only practical for small top-ups)
//   discussion, discussion_comment  REST /discussions, and /discussions/N/comments for those updated
//   commit                  REST /contributors (counts only, replaced on every run)
// Names come from the GitHub profile `name` field (GraphQL, 50 users per query; REST /users/LOGIN with
// --rest-only). No name means the handle is shown alone. Bots and deleted accounts are left out.

import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { promisify } from "node:util";

const run = promisify(execFile);

const REPOS = ["monarch-initiative/mondo", "monarch-initiative/mondo-ingest"];
const TYPES = ["issue", "pr", "issue_comment", "pr_comment", "review_comment", "review", "discussion", "discussion_comment", "commit"];
const OVERLAP_MS = 24 * 3600 * 1000;

// ---------- arguments ----------

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const flag = (name) => args.includes(name);
const DATA = opt("--data") ?? "contributors.json";
const SUMMARY = opt("--summary");
const REST_ONLY = flag("--rest-only");
const REVIEWS_REST = flag("--reviews-rest");
const REFRESH_NAMES = flag("--refresh-names");

// ---------- gh helpers ----------

// rest_pages counts 100 items per page, so it is exact for unfiltered lists and a lower bound otherwise.
const stats = { rest_calls: 0, rest_pages: 0, graphql_calls: 0 };

async function gh(argv) {
  const { stdout } = await run("gh", argv, { maxBuffer: 1024 * 1024 * 1024 });
  return stdout;
}

/** A paginated REST list, returned as one parsed row per item (the jq expression builds the rows). */
async function restList(path, jq) {
  stats.rest_calls++;
  const out = await gh(["api", "--method", "GET", "--paginate", path, "--jq", `${jq} | @json`]);
  const rows = out.split("\n").filter(Boolean).map((l) => JSON.parse(l));
  stats.rest_pages += Math.max(1, Math.ceil(rows.length / 100));
  return rows;
}

async function restGet(path) {
  stats.rest_calls++;
  stats.rest_pages++;
  return JSON.parse(await gh(["api", "--method", "GET", path]));
}

async function graphql(query, vars = {}) {
  stats.graphql_calls++;
  const argv = ["api", "graphql", "-f", `query=${query}`];
  for (const [k, v] of Object.entries(vars)) if (v !== null && v !== undefined) argv.push("-f", `${k}=${v}`);
  return JSON.parse(await gh(argv)).data;
}

/** Runs fn over items with a few calls in flight at once. */
async function pool(items, size, fn) {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (i < items.length) {
      const j = i++;
      out[j] = await fn(items[j]);
    }
  }));
  return out;
}

// ---------- data file ----------

const empty = () => ({
  about: "Public GitHub contributions to the Mondo repositories, collected by scripts/contributors/update.mjs on the gh-pages branch.",
  generated_at: null,
  repos: REPOS,
  sources: {}, // repo -> type -> ISO time the last successful fetch started
  runs: [],
  records: {}, // repo -> type -> id -> [login, YYYY-MM-DD]
  pr_numbers: {}, // repo -> numbers of all pull requests, bots' included (to tell PR comments from issue comments)
  commits: {}, // repo -> login -> commit count
  users: {}, // login -> { id, name, avatar, checked }
  contributors: [],
});

const data = { ...empty(), ...(existsSync(DATA) ? JSON.parse(await readFile(DATA, "utf8")) : {}) };
const startedAt = new Date();
const started = startedAt.toISOString();
const mode = data.generated_at ? "incremental" : "backfill";
const skipped = [];

const short = (repo) => repo.split("/")[1];
const since = (repo, type) => {
  const t = data.sources[short(repo)]?.[type];
  return t ? new Date(new Date(t).getTime() - OVERLAP_MS).toISOString() : null;
};
const done = (repo, type) => ((data.sources[short(repo)] ??= {})[type] = started);
const bucket = (repo, type) => ((data.records[short(repo)] ??= {})[type] ??= {});

const isPerson = (login, type) => login && type !== "Bot" && !login.endsWith("[bot]") && login !== "ghost";
function user(login, id) {
  const u = (data.users[login] ??= {});
  if (id) {
    u.id = id;
    u.avatar ??= `https://avatars.githubusercontent.com/u/${id}?v=4`;
  }
}
function add(repo, type, key, login, userType, userId, date) {
  if (!isPerson(login, userType)) return;
  user(login, userId);
  bucket(repo, type)[key] = [login, date];
}

// ---------- sources ----------

async function issuesAndPrs(repo) {
  const s = since(repo, "issue");
  const rows = await restList(
    `repos/${repo}/issues?state=all&per_page=100&sort=updated&direction=asc${s ? `&since=${s}` : ""}`,
    ".[] | [.number, .user.login, .user.type, .user.id, .created_at[0:10], (.pull_request != null)]",
  );
  const prNumbers = new Set(data.pr_numbers[short(repo)] ?? []);
  for (const [n, login, t, id, date, isPr] of rows) {
    if (isPr) prNumbers.add(n);
    add(repo, isPr ? "pr" : "issue", n, login, t, id, date);
  }
  data.pr_numbers[short(repo)] = [...prNumbers].sort((a, b) => a - b);
  done(repo, "issue");
  done(repo, "pr");
  return rows.length;
}

async function issueComments(repo) {
  const s = since(repo, "issue_comment");
  const rows = await restList(
    `repos/${repo}/issues/comments?per_page=100&sort=updated&direction=asc${s ? `&since=${s}` : ""}`,
    '.[] | [.id, .user.login, .user.type, .user.id, .created_at[0:10], (.issue_url | split("/") | last | tonumber)]',
  );
  const prs = new Set(data.pr_numbers[short(repo)]);
  for (const [cid, login, t, id, date, n] of rows) add(repo, prs.has(n) ? "pr_comment" : "issue_comment", cid, login, t, id, date);
  done(repo, "issue_comment");
  done(repo, "pr_comment");
  return rows.length;
}

async function reviewComments(repo) {
  const s = since(repo, "review_comment");
  const rows = await restList(
    `repos/${repo}/pulls/comments?per_page=100&sort=updated&direction=asc${s ? `&since=${s}` : ""}`,
    ".[] | [.id, .user.login, .user.type, .user.id, .created_at[0:10]]",
  );
  for (const [cid, login, t, id, date] of rows) add(repo, "review_comment", cid, login, t, id, date);
  done(repo, "review_comment");
  return rows.length;
}

// A review counts unless it is pending, or a "commented" review with no text of its own: those only
// hold review comments, which are counted already.
const countsAsReview = (state, bodyLength) => state !== "PENDING" && !(state === "COMMENTED" && bodyLength === 0);

const REVIEWS_QUERY = `query($owner: String!, $name: String!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    pullRequests(first: 50, after: $cursor, orderBy: {field: UPDATED_AT, direction: DESC}) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number
        updatedAt
        reviews(first: 100) {
          totalCount
          nodes { databaseId state createdAt body author { __typename login ... on User { databaseId } } }
        }
      }
    }
  }
}`;

async function reviewsRestFor(repo, n) {
  const rows = await restList(
    `repos/${repo}/pulls/${n}/reviews?per_page=100`,
    '.[] | [.id, .user.login, .user.type, .user.id, ((.submitted_at // "")[0:10]), .state, (.body // "" | length)]',
  );
  for (const [rid, login, t, id, date, state, len] of rows) if (countsAsReview(state, len)) add(repo, "review", rid, login, t, id, date);
  return rows.length;
}

async function reviews(repo) {
  const s = since(repo, "review");
  if (REST_ONLY && !REVIEWS_REST) {
    skipped.push(`${short(repo)}: review (needs GraphQL, or --reviews-rest)`);
    return 0;
  }
  if (REST_ONLY) {
    if (!s) {
      skipped.push(`${short(repo)}: review (--reviews-rest only tops up, run a GraphQL back-fill first)`);
      return 0;
    }
    // Pull requests updated since the last run, from the issue list fetched above.
    const prs = await restList(
      `repos/${repo}/issues?state=all&per_page=100&since=${s}`,
      ".[] | select(.pull_request != null) | .number",
    );
    const counts = await pool(prs, 4, (n) => reviewsRestFor(repo, n));
    done(repo, "review");
    return counts.reduce((a, b) => a + b, 0);
  }
  const [owner, name] = repo.split("/");
  let cursor = null;
  let count = 0;
  for (;;) {
    const page = (await graphql(REVIEWS_QUERY, { owner, name, cursor })).repository.pullRequests;
    let older = false;
    for (const pr of page.nodes) {
      if (s && pr.updatedAt < s) { older = true; break; }
      if (pr.reviews.totalCount > pr.reviews.nodes.length) { count += await reviewsRestFor(repo, pr.number); continue; }
      for (const r of pr.reviews.nodes) {
        count++;
        const a = r.author;
        if (a && countsAsReview(r.state, r.body.length)) add(repo, "review", r.databaseId, a.login, a.__typename, a.databaseId, r.createdAt.slice(0, 10));
      }
    }
    if (older || !page.pageInfo.hasNextPage) break;
    cursor = page.pageInfo.endCursor;
  }
  done(repo, "review");
  return count;
}

async function discussions(repo) {
  const s = since(repo, "discussion");
  // The list is small (tens of discussions), so it is read in full; comments only for those updated.
  const rows = await restList(
    `repos/${repo}/discussions?per_page=100`,
    ".[] | [.number, .user.login, .user.type, .user.id, .created_at[0:10], .updated_at, .comments]",
  ).catch((err) => {
    skipped.push(`${short(repo)}: discussion (${err.message.split("\n")[0]})`);
    return null;
  });
  if (!rows) return 0;
  let count = rows.length;
  for (const [n, login, t, id, date] of rows) add(repo, "discussion", n, login, t, id, date);
  const changed = rows.filter(([, , , , , updated, comments]) => comments > 0 && (!s || updated >= s));
  const comments = await pool(changed, 4, ([n]) => restList(
    `repos/${repo}/discussions/${n}/comments?per_page=100`,
    ".[] | [.id, .user.login, .user.type, .user.id, .created_at[0:10]]",
  ));
  for (const list of comments) for (const [cid, login, t, id, date] of list) { add(repo, "discussion_comment", cid, login, t, id, date); count++; }
  done(repo, "discussion");
  done(repo, "discussion_comment");
  return count;
}

async function commits(repo) {
  const rows = await restList(`repos/${repo}/contributors?per_page=100`, ".[] | [.login, .type, .id, .contributions]");
  const counts = {};
  for (const [login, t, id, n] of rows) {
    if (!isPerson(login, t)) continue;
    user(login, id);
    counts[login] = n;
  }
  data.commits[short(repo)] = counts;
  done(repo, "commit");
  return rows.length;
}

// ---------- names ----------

async function names() {
  const todo = Object.keys(data.users).filter((l) => REFRESH_NAMES || !data.users[l].checked);
  const set = (login, profile) => {
    const u = data.users[login];
    u.checked = started.slice(0, 10);
    u.name = profile?.name?.trim() || null;
    if (profile?.id) u.id = profile.id;
    if (profile?.avatar) u.avatar = profile.avatar;
  };
  const viaRest = (login) => restGet(`users/${login}`)
    .then((p) => set(login, { name: p.name, id: p.id, avatar: p.avatar_url }))
    .catch(() => set(login, null)); // renamed or deleted account
  if (REST_ONLY) {
    await pool(todo, 6, viaRest);
    return todo.length;
  }
  for (let i = 0; i < todo.length; i += 50) {
    const batch = todo.slice(i, i + 50);
    const query = `query { ${batch.map((l, j) => `u${j}: user(login: ${JSON.stringify(l)}) { name databaseId avatarUrl }`).join(" ")} }`;
    const res = await graphql(query).catch(() => null);
    if (!res) { await pool(batch, 6, viaRest); continue; } // a login that no longer exists fails the whole query
    batch.forEach((l, j) => set(l, res[`u${j}`] && { name: res[`u${j}`].name, id: res[`u${j}`].databaseId, avatar: res[`u${j}`].avatarUrl }));
  }
  return todo.length;
}

// ---------- summary ----------

function summarise() {
  const people = {};
  const person = (login) => (people[login] ??= { counts: Object.fromEntries(TYPES.map((t) => [t, 0])), first: null, last: null });
  for (const types of Object.values(data.records)) {
    for (const [type, items] of Object.entries(types)) {
      for (const [login, date] of Object.values(items)) {
        const p = person(login);
        p.counts[type]++;
        if (date && (!p.first || date < p.first)) p.first = date;
        if (date && (!p.last || date > p.last)) p.last = date;
      }
    }
  }
  for (const counts of Object.values(data.commits)) for (const [login, n] of Object.entries(counts)) person(login).counts.commit += n;
  return Object.entries(people)
    .map(([handle, p]) => ({
      handle,
      name: data.users[handle]?.name ?? null,
      avatar: data.users[handle]?.avatar ?? null,
      total: Object.values(p.counts).reduce((a, b) => a + b, 0),
      counts: p.counts,
      first: p.first,
      last: p.last,
    }))
    .sort((a, b) => b.total - a.total || a.handle.localeCompare(b.handle));
}

// ---------- run ----------

const log = (...m) => console.error(`[contributors] ${((Date.now() - startedAt) / 1000).toFixed(0)}s`, ...m);
log(`${mode}${REST_ONLY ? " (REST only)" : ""}, data file ${DATA}`);
const fetched = {};
for (const repo of REPOS) {
  const f = (fetched[short(repo)] = {});
  // Issues first: issue comments need to know which numbers are pull requests.
  f.issues_and_prs = await issuesAndPrs(repo); log(repo, "issues and PRs", f.issues_and_prs);
  f.issue_comments = await issueComments(repo); log(repo, "issue and PR comments", f.issue_comments);
  f.review_comments = await reviewComments(repo); log(repo, "review comments", f.review_comments);
  f.reviews = await reviews(repo); log(repo, "reviews", f.reviews);
  f.discussions = await discussions(repo); log(repo, "discussions and comments", f.discussions);
  f.commit_contributors = await commits(repo); log(repo, "commit contributors", f.commit_contributors);
}
fetched.profiles = await names(); log("profiles", fetched.profiles);

data.contributors = summarise();
data.generated_at = new Date().toISOString();
const seconds = Math.round((Date.now() - startedAt) / 1000);
data.runs.push({ mode, rest_only: REST_ONLY, started, seconds, requests: stats, fetched, skipped });
data.runs = data.runs.slice(-24);

await writeFile(DATA, JSON.stringify(data));
if (SUMMARY) {
  const { records, users, pr_numbers, ...rest } = data;
  await writeFile(SUMMARY, JSON.stringify(rest, null, 1) + "\n");
}
log(`done in ${seconds}s, ${data.contributors.length} contributors`, JSON.stringify(stats), skipped.length ? `skipped: ${skipped.join("; ")}` : "");
