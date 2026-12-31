/**
 * Plan A Back-button intelligence with strict upward-only anti-loop guards:
 * - Static href & tooltip always point to the logical parent in the site tree.
 * - A same-origin referrer overrides the logical parent ONLY when:
 *     1. It was NOT the page we just clicked a Back button from (sessionStorage guard);
 *     2. It is strictly shallower in the logical hierarchy (`depthOf(ref) < depthOf(cur)`),
 *        so returning from `/research/dormitory-life` (depth 3) to `/research/field/population`
 *        (depth 2) NEVER causes the field page's Back button to bounce back to the study!
 */
const cleanPath = (p: string) => p.replace(/\/$/, "") || "/";
const stripEn = (p: string) => {
  const c = cleanPath(p);
  if (c === "/en") return "/";
  return c.startsWith("/en/") ? c.slice(3) : c;
};

/** Logical hierarchy depth so Back can only climb upward, never bounce back down to a child. */
export function depthOf(basePath: string): number {
  const p = stripEn(basePath);
  if (p === "/") return 0;
  if (["/work", "/writing", "/research", "/about", "/search"].includes(p)) return 1;
  if (p === "/research/international" || p === "/research/archive" || p === "/ascii" || p.startsWith("/work/stage/") || p.startsWith("/research/field/")) return 2;
  if (/^\/research\/[^/]+\/(analysis|explore|download)$/.test(p)) return 4;
  if (/^\/(work|writing|research)\/[^/]+$/.test(p)) return 3;
  return 1;
}

const BACK_MARK = "site_back_from";

export function initBackNav() {
  const btns = [...document.querySelectorAll<HTMLAnchorElement>("[data-back-btn]")];
  if (!btns.length) return;

  const curBase = stripEn(location.pathname);

  // Consume any marker left by clicking a Back button on the previous page.
  let cameViaBackFrom: string | null = null;
  try {
    cameViaBackFrom = sessionStorage.getItem(BACK_MARK);
    sessionStorage.removeItem(BACK_MARK);
  } catch {}

  // Mark outgoing normal Back-link clicks so the destination never bounces back here.
  const markOutgoing = () => {
    try {
      sessionStorage.setItem(BACK_MARK, curBase);
    } catch {}
  };
  for (const btn of btns) {
    btn.addEventListener("click", markOutgoing);
  }

  const dataEl = document.getElementById("back-ref-labels");
  const labels: Record<string, string> = dataEl ? JSON.parse(dataEl.textContent || "{}") : {};
  const zh = document.documentElement.lang.startsWith("zh");
  const tipOf = (label: string) => (zh ? `返回 ${label}` : `Back to ${label}`);

  const ref = document.referrer;
  if (!ref || history.length <= 1) return;

  let refUrl: URL;
  try {
    refUrl = new URL(ref);
  } catch {
    return;
  }
  if (refUrl.origin !== location.origin) return;

  const refBase = stripEn(refUrl.pathname);

  // Guard 1: never loop to self, language-twin, or a page we literally just backed out of.
  if (refBase === curBase) return;
  if (cameViaBackFrom && refBase === cameViaBackFrom) return;

  // Guard 2: strictly shallower in the site hierarchy (prevents study→field→study & work→stage→work loops).
  if (depthOf(refBase) >= depthOf(curBase)) return;

  const matchedLabel = labels[refBase];
  if (!matchedLabel) return;

  const newTip = tipOf(matchedLabel);

  for (const btn of btns) {
    btn.href = refUrl.pathname + refUrl.search + refUrl.hash;
    btn.dataset.tooltip = newTip;
    btn.setAttribute("aria-label", newTip);
    btn.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      history.back();
    });
  }
}
