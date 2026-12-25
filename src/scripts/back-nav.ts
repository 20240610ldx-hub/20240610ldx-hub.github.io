/**
 * Plan A Back-button intelligence:
 * - Static href & tooltip always point to the logical parent in the site tree (deterministic, no-JS safe).
 * - When the reader navigated here from another page on this site (same origin, history.length > 1),
 *   and that referrer is NOT a child of the current page (avoiding parent↔child bounce loops) and
 *   NOT a language toggle of the same page, upgrade the button to return directly to that referrer
 *   via history.back() (preserving scroll position) and update its tooltip label accordingly.
 */
const cleanPath = (p: string) => p.replace(/\/$/, "") || "/";
const stripEn = (p: string) => {
  const c = cleanPath(p);
  if (c === "/en") return "/";
  return c.startsWith("/en/") ? c.slice(3) : c;
};

export function initBackNav() {
  const btns = [...document.querySelectorAll<HTMLAnchorElement>("[data-back-btn]")];
  if (!btns.length) return;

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

  const curFull = cleanPath(location.pathname);
  const refFull = cleanPath(refUrl.pathname);
  const curBase = stripEn(curFull);
  const refBase = stripEn(refFull);

  // Never loop back to self, language-twin of self, or a descendant of the current page.
  if (refBase === curBase) return;
  if (curBase !== "/" && refBase.startsWith(`${curBase}/`)) return;

  // On a study subpage (/analysis, /explore, /download), ignore sibling tabs so Back goes to the study overview.
  const curSub = curBase.match(/^\/research\/([^/]+)\/(analysis|explore|download)$/);
  const refSub = refBase.match(/^\/research\/([^/]+)\/(analysis|explore|download)$/);
  if (curSub && refSub && curSub[1] === refSub[1]) return;

  const matchedLabel = labels[refBase];
  if (!matchedLabel) return;

  const newTip = tipOf(matchedLabel);
  const useHistory = true;

  for (const btn of btns) {
    btn.href = refUrl.pathname + refUrl.search + refUrl.hash;
    btn.dataset.tooltip = newTip;
    btn.setAttribute("aria-label", newTip);
    if (useHistory) {
      btn.addEventListener("click", (e) => {
        // Respect modifier clicks (open in new tab, etc.).
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        history.back();
      });
    }
  }
}
