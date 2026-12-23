// @ts-check
import { writeFile } from "node:fs/promises";
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";

const site = "https://mondo.monarchinitiative.org";

// Keep old links working after the reorganization.
const redirects = {
  "/pages/resources": "/pages/publications/",
  "/pages/about": "/pages/what-is-mondo/",
  "/pages/outreach-calls": "/pages/community-calls/",
  // Pages retired in the redesign.
  "/pages/editors": "/pages/contributors/",
  "/pages/faq": "https://mondo.readthedocs.io/en/latest/editors-guide/faq/",
  "/pages/analysis": "/pages/rare-disease/",
  "/pages/disease-naming": "https://mondo.readthedocs.io/en/latest/editors-guide/f-entities/#disease-naming",
  "/pages/howToMakeAGoodTermRequest": "/pages/contributors/",
  "/pages/users": "/",
};

// Writes /sitemap.xml (every page except the redirects) and /feed.xml, the two files the old Jekyll site had.
// The feed has no entries, like the old one.
/** @returns {import("astro").AstroIntegration} */
const siteFiles = () => ({
  name: "site-files",
  hooks: {
    "astro:build:done": async ({ dir, pages }) => {
      const old = new Set(Object.keys(redirects));
      const urls = pages
        .map((p) => "/" + p.pathname.replace(/^\/|\/$/g, ""))
        .filter((p) => !old.has(p))
        .map((p) => site + (p === "/" ? "/" : p + "/"))
        .sort();
      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map((u) => `  <url><loc>${u}</loc></url>`),
        "</urlset>",
        "",
      ].join("\n");
      const feed = [
        '<?xml version="1.0" encoding="utf-8"?>',
        '<feed xmlns="http://www.w3.org/2005/Atom">',
        "  <title>Mondo Disease Ontology</title>",
        `  <link href="${site}/feed.xml" rel="self" type="application/atom+xml"/>`,
        `  <link href="${site}/" rel="alternate" type="text/html"/>`,
        `  <id>${site}/feed.xml</id>`,
        `  <updated>${new Date().toISOString()}</updated>`,
        "</feed>",
        "",
      ].join("\n");
      await writeFile(new URL("sitemap.xml", dir), sitemap);
      await writeFile(new URL("feed.xml", dir), feed);
    },
  },
});

export default defineConfig({
  site,
  integrations: [mdx(), siteFiles()],
  trailingSlash: "ignore",
  build: { format: "directory" },
  redirects,
});
