# Mondo Website

A redesign of [mondo.monarchinitiative.org](https://mondo.monarchinitiative.org/) built with [Astro](https://astro.build/), a static site generator. The look follows [monarchinitiative.org](https://monarchinitiative.org/): teal `#008c99`, Poppins, pill buttons, light-teal footer.

## Run It Locally

Requires Node.js 22.12 or newer. No Ruby, Jekyll or Docker needed.

```bash
npm install
npm run dev      # live preview at http://localhost:4321
npm run build    # static site written to dist/
```

## Where Content Lives

Most updates are a single entry in a YAML (a plain-text data format) file. No HTML needed.

| To update... | Edit |
| --- | --- |
| Community calls | `src/data/community-calls.yaml` (add new calls at the top) |
| Publications and blogs | `src/data/publications.yaml` |
| Presentations and posters | `src/data/presentations.yaml` |
| Sources (list and details pages) | `src/data/sources.yaml` (cross-reference and linkout counts come from the latest Mondo release) |
| Homepage disease coverage | Nothing to edit (see below) |
| Workshops | `src/data/workshops.yaml` |
| Team | `src/data/team.yaml` (photos go in `public/img/team/`) |
| Funding | `src/data/funding.yaml` |
| GitHub contributors | Nothing to edit, updated monthly (see `scripts/contributors/README.md`) |
| What is Mondo? | `src/pages/pages/what-is-mondo.md` |
| Training Materials | `src/pages/pages/training-materials.md` |
| Rare Diseases | `src/pages/pages/rare-disease.mdx` (Markdown, plus the `<RareOverlap />` chart) |
| Top navigation and footer links | `src/lib/nav.ts` |
| Governance site links | `src/lib/governance.ts` (set `GOVERNANCE_LIVE = true` when it launches) |

## Summary Statistics

The homepage disease coverage counts are read from the latest Mondo release each time the site builds, so there is nothing to update by hand. They come from `mondo-base.obo` (see `src/lib/mondo-release.ts` and `src/lib/rare-subsets.ts`), using the same rules as Mondo's own statistics queries. The release version comes from the latest GitHub release.

A new Mondo release shows up the next time the site builds. `rebuild-website.yaml` on `master` rebuilds it after each release.

If the release can't be read from GitHub, the deploy fails and the published site stays as it is. Local builds only log a warning.

## Old URLs

Every existing page URL keeps working. Retired pages redirect (see `astro.config.mjs`):

- `/pages/resources/` goes to Publications
- `/pages/editors/` and `/pages/howToMakeAGoodTermRequest/` go to Contribute (`/pages/contributors/`)
- `/pages/outreach-calls/` goes to Community Calls (`/pages/community-calls/`)
- `/pages/about/` goes to What is Mondo? (`/pages/what-is-mondo/`)
- `/pages/users/` goes to the homepage
- `/pages/faq/` goes to the FAQ in the Mondo documentation
- `/pages/analysis/` goes to Rare Diseases
- `/pages/disease-naming/` goes to the disease naming section of the editors guide

The old `/sitemap.xml` and `/feed.xml` are written at build time (see `siteFiles` in `astro.config.mjs`), and the logos stay at `/assets/img/mondo_logo_black-banner.png` and `/assets/img/mondo_logo_black-stacked.png`, so existing links to them keep working.

## Deploying

Pushing to the `gh-pages` branch runs `.github/workflows/deploy-site.yml`, which builds the site and publishes `dist/` to GitHub Pages. Pull requests against `gh-pages` are built but not published. `public/CNAME` keeps the custom domain.

This needs **Settings > Pages > Source** set to **GitHub Actions** (instead of "Deploy from a branch"). Change it when this site first merges, or GitHub's legacy Jekyll build will try to build these files and fail.

The "Update The Stats for Mondo Website" workflow on `master` edits the old `index.md` and is replaced by `rebuild-website.yaml`.
