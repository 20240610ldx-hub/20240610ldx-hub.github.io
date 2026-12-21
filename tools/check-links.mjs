// Checks every internal link and asset reference in the built site (dist/) without a network:
// each href/src/srcset that points inside the site must resolve to a file, and a #fragment on
// another page must name an element there. Exits 1 when anything is missing.
// Usage: node tools/check-links.mjs [dist]
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, posix } from "node:path";

const root = process.argv[2] ?? "dist";
const htmlFiles = [];
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (n.endsWith(".html")) htmlFiles.push(p);
  }
};
walk(root);
// design sandboxes, not part of the published site's navigation (kept out of the sitemap too)
const skip = /[\\/](?:lab|styleguide)[\\/]/;
htmlFiles.splice(0, htmlFiles.length, ...htmlFiles.filter((f) => !skip.test(f)));

const ids = new Map();
const idsOf = (file) => {
  if (!ids.has(file)) {
    const html = readFileSync(file, "utf8");
    ids.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return ids.get(file);
};
const resolve = (path) => {
  const p = join(root, decodeURIComponent(path));
  for (const c of [p, join(p, "index.html"), `${p}.html`]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
};

// pages whose fragments are state for a script (explore views), not element ids
const scriptedHash = (path) => /\/explore\/?$/.test(path);

const missing = [];
const attr = /\s(?:href|src)="([^"]+)"|\ssrcset="([^"]+)"/g;
for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  const here = "/" + posix.relative(root.replaceAll("\\", "/"), dirname(file).replaceAll("\\", "/")) + "/";
  for (const m of html.matchAll(attr)) {
    const urls = m[1] ? [m[1]] : m[2].split(",").map((s) => s.trim().split(/\s+/)[0]);
    for (const raw of urls) {
      if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) continue; // external, mailto:, data:
      const url = raw.replaceAll("&amp;", "&");
      const [pathPart, frag] = url.split("#");
      const path = (pathPart.split("?")[0] || "").trim();
      if (!path) {
        if (frag && !idsOf(file).has(decodeURIComponent(frag))) missing.push(`${file}: #${frag} (no such id on this page)`);
        continue;
      }
      const abs = path.startsWith("/") ? path : posix.join(here, path);
      const target = resolve(abs);
      if (!target) missing.push(`${file}: ${url}`);
      else if (frag && target.endsWith(".html") && !scriptedHash(abs) && !idsOf(target).has(decodeURIComponent(frag)))
        missing.push(`${file}: ${url} (no such id)`);
    }
  }
}

const uniq = [...new Set(missing)];
if (uniq.length) {
  console.error(`${uniq.length} broken internal link(s):`);
  for (const l of uniq.slice(0, 200)) console.error("  " + l);
  process.exit(1);
}
console.log(`Checked ${htmlFiles.length} pages: no broken internal links.`);
