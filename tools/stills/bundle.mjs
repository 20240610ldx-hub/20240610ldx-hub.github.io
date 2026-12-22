// Bundles studio.ts for bake.py: node bundle.mjs <out.js>
import { fileURLToPath } from "node:url";
import { build } from "rolldown";
await build({
  input: fileURLToPath(new URL("./studio.ts", import.meta.url)),
  transform: { define: { "import.meta.env.BASE_URL": '"/"' } },
  output: { file: process.argv[2], format: "iife" },
  logLevel: "warn",
});
