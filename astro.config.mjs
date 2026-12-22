// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";

export default defineConfig({
  site: "https://mondo.monarchinitiative.org",
  integrations: [mdx()],
  trailingSlash: "ignore",
  build: { format: "directory" },
  // Keep old links working after the reorganization.
  redirects: {
    "/pages/resources": "/pages/publications/",
    "/pages/about": "/pages/what-is-mondo/",
    "/pages/outreach-calls": "/pages/community-calls/",
    // Pages retired in the redesign.
    "/pages/editors": "/pages/contributors/",
    "/pages/faq": "/",
    "/pages/analysis": "/pages/rare-disease/",
    "/pages/disease-naming": "/pages/publications/",
    "/pages/howToMakeAGoodTermRequest": "/pages/contributors/",
    "/pages/users": "/",
  },
});
