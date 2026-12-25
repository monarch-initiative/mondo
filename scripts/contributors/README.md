# Contributors data

`update.mjs` collects the public GitHub contributions to `monarch-initiative/mondo` and `monarch-initiative/mondo-ingest`, and writes them to one JSON file. The Contribute page (`src/pages/pages/contributors.astro`) shows the result.

## What is counted

| Type | Source |
| --- | --- |
| Issues and pull requests opened | REST `/issues` |
| Issue and PR comments | REST `/issues/comments` |
| Review comments | REST `/pulls/comments` |
| Reviews | GraphQL `pullRequests { reviews }` (REST has no repository-wide list) |
| Discussions and discussion comments | REST `/discussions` and `/discussions/N/comments` |
| Commits | REST `/contributors` (counts only) |

A review counts unless it is pending, or a "commented" review without text of its own (those only hold review comments, which are counted already). Bots and deleted accounts are left out.

Names come from the `name` field of each GitHub profile. People without one are shown by their handle.

## The data file

- `records`: every contribution by GitHub ID, as `[handle, date]`, per repository and type. Later runs add to it, so nothing is counted twice.
- `sources`: when each type was last fetched, per repository. The next run starts from there (minus a day).
- `users`: profile names and avatars.
- `contributors`: the per-person summary the website reads (handle, name, avatar, total, counts per type, first and last contribution).
- `runs`: the last 24 runs, with timings and request counts.

## Running it

```bash
gh auth login   # the script calls the gh CLI, and never sees the token
node scripts/contributors/update.mjs --data contributors.json --summary src/data/contributors.json
```

Without a data file this is a full back-fill. With one, it only fetches what changed. `--summary` also writes a copy without the records, which is committed in `src/data/` as the fallback for the website build.

`--rest-only` skips GraphQL. Names then come from `/users/LOGIN`, one request per person, and reviews are skipped (`--reviews-rest` tops them up per pull request, which only works once they have been back-filled with GraphQL).

## Publishing

`update-contributors.yaml` is the draft workflow for `master`. It runs on the 2nd of each month, commits the updated file to the `contributors-data` branch and rebuilds the website. The build downloads it from https://raw.githubusercontent.com/monarch-initiative/mondo/contributors-data/contributors.json with a timeout (see `src/lib/contributors.ts`), and uses `src/data/contributors.json` if that fails.

A data branch and not a release asset: the website reads its counts from the latest Mondo release, and a data release could become "latest". The branch also keeps the data between runs, with a history of every change.
