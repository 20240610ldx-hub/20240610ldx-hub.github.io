// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://20240610ldx-hub.github.io",
  trailingSlash: "ignore",
  i18n: {
    defaultLocale: "zh",
    locales: ["zh", "en"],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [sitemap()],
  build: { format: "directory" },
  devToolbar: { enabled: false },
});
