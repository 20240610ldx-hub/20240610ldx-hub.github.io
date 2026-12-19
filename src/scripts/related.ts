/**
 * The related-posts popover (RelatedPopover.astro). Any button[data-rel] opens it for that post.
 *
 * Graph: this post is the dot in the middle; its neighbours sit on alternate sides, nearer the
 * centre the more similar they are (gap grows with 1 − similarity), chained outward. Selecting a
 * node (click, focus, arrows) shows its card; the first neighbour starts selected.
 * Popover API gives light dismiss and Escape; the pill shows the open state.
 */
type Card = { title: string; category: string; when: string; href?: string; external: boolean; thumb: string; tone: string };
type Data = { cards: Record<string, Card>; links: Record<string, { n: [string, number][]; terms: string[] }> };
type Copy = Record<"title" | "why" | "shared" | "none" | "view" | "closed" | "sim" | "self" | "close" | "sep", string>;

const NS = "http://www.w3.org/2000/svg";
const W = 280;
const MID = { x: 140, y: 52 };
const R = 10.7;

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) >>> 0;
const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Node positions: neighbour i goes right when i is even, left when odd, each side chained outward. */
export function layout(sims: number[], key = "") {
  const gap = (s: number) => 30 + (1 - Math.min(1, Math.max(0, s))) * 55;
  const off = [0, 0];
  const raw = sims.map((s, i) => {
    const side = i % 2;
    off[side] += gap(s);
    return { side, d: off[side] };
  });
  const far = Math.max(1, ...raw.map((r) => r.d));
  const k = Math.min(1, (W / 2 - 18) / far);
  return raw.map((r, i) => ({
    x: MID.x + (r.side === 0 ? 1 : -1) * r.d * k,
    y: MID.y + ((hash(`${key}:${i}`) % 25) - 12),
  }));
}

/**
 * One graph + card + link, drawn into `root` (the popover, or an inline panel in a right rail).
 * `prefix` keeps clip-path ids unique when several are on a page.
 */
function mountGraph(root: HTMLElement, data: Data, copy: Copy, prefix: string) {
  const why = root.querySelector<HTMLElement>(".rp-why")!;
  const svg = root.querySelector<SVGSVGElement>(".rp-graph")!;
  const slot = root.querySelector<HTMLElement>(".rp-slot")!;
  const more = root.querySelector<HTMLAnchorElement>(".rp-more")!;
  let nodes: SVGGElement[] = [];

  const select = (key: string, sim: number) => {
    const c = data.cards[key];
    if (!c) return;
    for (const n of nodes) n.setAttribute("aria-pressed", String(n.dataset.key === key));
    const meta = `<span class="rp-meta"><span>${esc(c.category)}</span><span>${esc(c.when)}</span><span>${copy.sim} ${sim.toFixed(2)}</span></span><span class="rp-t">${esc(c.title)}</span>`;
    slot.innerHTML = c.href
      ? `<a class="rp-card" href="${esc(c.href)}"${c.external ? ' rel="noopener"' : ""}>${meta}</a>`
      : `<div class="rp-card">${meta}<span class="rp-meta">${copy.closed}</span></div>`;
    if (c.href) {
      more.href = c.href;
      more.removeAttribute("aria-disabled");
      more.removeAttribute("tabindex");
    } else {
      more.removeAttribute("href");
      more.setAttribute("aria-disabled", "true");
      more.tabIndex = -1;
    }
  };

  const render = (key: string) => {
    const link = data.links[key] ?? { n: [], terms: [] };
    const terms = link.terms.length ? `${copy.sep === "、" ? "。" : ". "}${copy.shared}${copy.sep === "、" ? "：" : ": "}${link.terms.map((t) => `<b>${esc(t)}</b>`).join(copy.sep)}` : "";
    why.innerHTML = link.n.length ? `${copy.why}${terms}${copy.sep === "、" ? "。" : "."}` : copy.none;
    svg.replaceChildren();
    nodes = [];
    svg.style.display = link.n.length ? "" : "none";
    const pts = layout(
      link.n.map(([, s]) => s),
      key,
    );
    const defs = el("defs", {});
    svg.append(defs);
    // edges first, so nodes cover their ends: centre → first on each side → next on that side
    const last = [MID, MID];
    pts.forEach((p, i) => {
      const a = last[i % 2];
      const ra = a === MID ? 8 : R + 2;
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      if (len > ra + R + 6)
        svg.append(el("line", { x1: a.x + ux * (ra + 3), y1: a.y + uy * (ra + 3), x2: p.x - ux * (R + 5), y2: p.y - uy * (R + 5) }));
      last[i % 2] = p;
    });
    const self = el("g", { transform: `translate(${MID.x} ${MID.y})`, "aria-label": copy.self, role: "img" });
    self.append(el("circle", { r: 8, class: "halo" }), el("circle", { r: 4, class: "self" }));
    svg.append(self);
    link.n.forEach(([k, sim], i) => {
      const c = data.cards[k];
      if (!c) return;
      const p = pts[i];
      const g = el("g", { class: "node", transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`, tabindex: 0, role: "button", "aria-label": c.title, "aria-pressed": "false" }) as SVGGElement;
      g.dataset.key = k;
      g.dataset.sim = String(sim);
      const id = `${prefix}-clip-${i}`;
      const clip = el("clipPath", { id });
      clip.append(el("circle", { r: R }));
      defs.append(clip);
      const pic = el("g", { class: "pic" });
      pic.append(
        el("circle", { r: R, fill: c.tone }),
        el("image", { href: c.thumb, x: -R, y: -R, width: R * 2, height: R * 2, "clip-path": `url(#${id})`, preserveAspectRatio: "xMidYMid slice" }),
        el("circle", { r: R, class: "edge" }),
      );
      g.append(pic, el("circle", { r: R + 2, class: "ring" }));
      svg.append(g);
      nodes.push(g);
    });
    const first = link.n[0];
    if (first) select(first[0], first[1]);
    else {
      slot.innerHTML = "";
      more.removeAttribute("href");
      more.setAttribute("aria-disabled", "true");
    }
  };

  const pick = (g: SVGGElement) => select(g.dataset.key!, Number(g.dataset.sim));
  svg.addEventListener("click", (e) => {
    const g = (e.target as Element).closest<SVGGElement>(".node");
    if (g) pick(g);
  });
  svg.addEventListener("focusin", (e) => {
    const g = (e.target as Element).closest<SVGGElement>(".node");
    if (g) pick(g);
  });
  svg.addEventListener("keydown", (e) => {
    const g = (e.target as Element).closest<SVGGElement>(".node");
    if (!g) return;
    const byX = [...nodes].sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x);
    const i = byX.indexOf(g);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      byX[(i + (e.key === "ArrowRight" ? 1 : byX.length - 1)) % byX.length]?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const c = data.cards[g.dataset.key!];
      if (g.getAttribute("aria-pressed") === "true" && c?.href) location.href = c.href;
      else pick(g);
    }
  });

  return { render };
}

export function initRelated() {
  const pop = document.getElementById("rel-pop");
  const raw = document.getElementById("rel-data");
  if (!pop || !raw) return;
  const data: Data = JSON.parse(raw.textContent || "{}");
  const copy: Copy = JSON.parse(pop.dataset.copy || "{}");

  // inline panels (article and project right rails) draw once, straight away
  document.querySelectorAll<HTMLElement>("[data-rel-inline]").forEach((root, i) => {
    mountGraph(root, data, copy, `ri${i}`).render(root.dataset.relInline!);
    root.dataset.ready = "";
  });

  if (!("showPopover" in pop)) return;
  const graph = mountGraph(pop, data, copy, "rp");
  let trigger: HTMLButtonElement | null = null;
  let closedBy: HTMLButtonElement | null = null;
  let closedAt = 0;

  const place = () => {
    if (!trigger || !pop.matches(":popover-open")) return;
    const r = trigger.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return pop.hidePopover();
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    const left = Math.min(Math.max(12, r.left - 16), innerWidth - w - 12);
    let top = r.bottom + 10;
    if (top + h > innerHeight - 12 && r.top - 10 - h > 12) top = r.top - 10 - h;
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  };
  let raf = 0;
  const onMove = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(place);
  };

  const open = (btn: HTMLButtonElement) => {
    if (trigger && trigger !== btn) trigger.setAttribute("aria-expanded", "false");
    trigger = btn;
    graph.render(btn.dataset.rel!);
    pop.showPopover();
    btn.setAttribute("aria-expanded", "true");
    place();
    pop.focus({ preventScroll: true });
    addEventListener("scroll", onMove, { capture: true, passive: true });
    addEventListener("resize", onMove);
  };

  document.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>("button[data-rel]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    // light dismiss already closed it on pointerdown: this click should not reopen it
    if (btn === closedBy && performance.now() - closedAt < 500) {
      closedBy = null;
      return;
    }
    if (btn === trigger && pop.matches(":popover-open")) return pop.hidePopover();
    open(btn);
  });

  pop.addEventListener("toggle", (e) => {
    if ((e as ToggleEvent).newState !== "closed") return;
    removeEventListener("scroll", onMove, { capture: true });
    removeEventListener("resize", onMove);
    if (!trigger) return;
    trigger.setAttribute("aria-expanded", "false");
    closedBy = trigger;
    closedAt = performance.now();
    if (pop.contains(document.activeElement) || document.activeElement === document.body) trigger.focus({ preventScroll: true });
    trigger = null;
  });

  pop.querySelector("[data-rel-close]")!.addEventListener("click", () => pop.hidePopover());
}
