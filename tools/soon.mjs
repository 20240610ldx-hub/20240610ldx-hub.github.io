/**
 * A study's scene starts as soon as its script is here, not when the last figure of the report has come down the line.
 *
 * Astro writes component scripts as `type="module"`, which wait for the whole page: 220 kB of it on the longest study, two
 * seconds on a slow line. A `<!--soon-->` put before a `<script>` in a component marks one that needs nothing below it;
 * after the build this makes it `async` and lists the modules it imports beside it, so that they are fetched together.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const MARK = /<!--\s*soon\s*-->\s*<script type="module"(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g;
const STATIC = /(?:\bfrom|\bimport)\s*["'](\.\/|\/_astro\/)([\w.@-]+\.js)["']/g;

export default function soon() {
  return {
    name: "soon",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const root = fileURLToPath(dir), known = new Map();
        const read = async (name) => {
          if (!known.has(name)) known.set(name, await readFile(join(root, "_astro", name), "utf8").catch(() => ""));
          return known.get(name);
        };
        /** every module it cannot start without */
        const needs = async (code, got = new Set()) => {
          for (const [, , name] of code.matchAll(STATIC))
            if (!got.has(name)) {
              got.add(name);
              await needs(await read(name), got);
            }
          return got;
        };
        const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith("index.html"));
        let n = 0;
        await Promise.all(
          files.map(async (f) => {
            const page = await readFile(join(root, f), "utf8");
            if (!page.includes("soon-->") && !page.includes("soon -->")) return;
            const links = [];
            for (const m of page.matchAll(MARK)) links.push(await needs(m[1] ? await read(m[1].split("/").pop()) : m[2]));
            let i = 0;
            const out = page.replace(MARK, (_, src, code) => {
              const pre = [...links[i++]].map((x) => `<link rel="modulepreload" href="/_astro/${x}">`).join("");
              n++;
              return `${pre}<script async type="module"${src ? ` src="${src}"` : ""}>${code}</script>`;
            });
            await writeFile(join(root, f), out);
          }),
        );
        logger.info(`${n} scenes start ahead of their page`);
      },
    },
  };
}
