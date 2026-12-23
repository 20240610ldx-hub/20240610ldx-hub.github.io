/**
 * Writes the published files of the export-control ledger from its records:
 *   node tools/ledger/export.mjs   ->  public/data/research/us-china-export-controls/
 * Run it after any change to src/data/studies/politics-measures.ts (tests/ledger.test.mjs fails otherwise).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { files } from "./files.mjs";

const out = new URL("../../public/data/research/us-china-export-controls/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [name, text] of Object.entries(files())) {
  writeFileSync(new URL(name, out), text);
  console.log(name, text.length);
}
