/** What the home page says about how it was made, counted from the repository when it is built. */
import { execSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const git = (args: string) => {
  try {
    return execSync(`git ${args}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
};
/** Commits, and those signed by Claude too. A shallow clone would miscount, so it says nothing. */
function commits() {
  if (git("rev-parse --is-shallow-repository") !== "false") return undefined;
  const all = Number(git("rev-list --count HEAD"));
  const withClaude = Number(git('rev-list --count --regexp-ignore-case --grep="^Co-Authored-By: Claude" HEAD'));
  return all && withClaude ? { all, withClaude } : undefined;
}
const tests = readdirSync("tests").filter((f) => f.endsWith(".test.mjs")).reduce((n, f) => n + (readFileSync(`tests/${f}`, "utf8").match(/^\s*(?:test|it)\(/gm)?.length ?? 0), 0);

export const receipts = { commits: commits(), tests, head: git("rev-parse --short HEAD") };
