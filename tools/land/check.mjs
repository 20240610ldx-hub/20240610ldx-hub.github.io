// Every sentence the home page's landscape speaks must stand on the page it links to.
// node tools/land/check.mjs [dist]
import { readFileSync } from "node:fs";
import { join } from "node:path";

const dist = process.argv[2] ?? "dist";
const places = JSON.parse(readFileSync("src/data/land-places.json", "utf8"));
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", "#39": "'" };
const plain = (html) =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e) => NAMED[e] ?? (e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : all))
    .replace(/\s+/g, " ");

let checked = 0;
const lost = [];
for (const lang of ["zh", "en"]) {
  const words = JSON.parse(readFileSync(`public/land/${lang}.json`, "utf8")), pages = new Map();
  if (words.length !== places.length) lost.push(`${lang}: ${words.length} lists for ${places.length} places`);
  words.forEach((list, i) => {
    if (!list.length) lost.push(`${lang} ${places[i].id}: nothing to say`);
    for (const [n, sentence] of list) {
      const path = places[i].pages[n], key = join(dist, lang === "en" ? "en" : "", path, "index.html");
      if (!pages.has(key)) pages.set(key, plain(readFileSync(key, "utf8")));
      checked++;
      if (!pages.get(key).includes(sentence)) lost.push(`${lang} ${places[i].id} ${path}: ${sentence}`);
    }
  });
}
if (lost.length) {
  console.error(`${lost.length} of ${checked} sentences are no longer on their page (run tools/land/bake.py):\n${lost.join("\n")}`);
  process.exit(1);
}
console.log(`${checked} sentences of the landscape stand on their pages`);
