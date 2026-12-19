/**
 * Search page (SearchView.astro). Every paragraph on the site is a dot in a sunflower spiral
 * (golden-angle phyllotaxis, a small hole in the middle), each showing a crop of its post's
 * picture. A query gathers the matching paragraphs into a looser, larger spiral, fades the rest,
 * and lists the posts they belong to — title matches first, then by how many passages match.
 */
import { icon } from "../lib/icons";
type Doc = { k: string; t: string; d: string; c: string; w: string; h: string; x: boolean; th: string; tone: string; s: [string, string[]][] };
type Frag = { doc: Doc; text: string; low: string; el: HTMLElement; home: { x: number; y: number; w: number; h: number } };

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Deterministic pseudo-random in [0,1) from an integer. */
const rand = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Positions on a sunflower spiral, as fractions of the radius. */
export function spiral(n: number, hole = 0.12) {
  const i0 = n * (hole * hole) / (1 - hole * hole);
  return Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt((i + i0) / (n + i0));
    const a = i * GOLDEN;
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  });
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** A short excerpt around the first hit, with every term marked. */
function snippet(text: string, terms: string[], span = 70) {
  const low = text.toLowerCase();
  const at = Math.max(0, Math.min(...terms.map((t) => low.indexOf(t)).filter((i) => i >= 0), text.length));
  const start = Math.max(0, at - Math.round(span * 0.4));
  let out = esc(text.slice(start, start + span));
  for (const t of terms) out = out.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => `<mark>${m}</mark>`);
  return `${start > 0 ? "…" : ""}${out}${start + span < text.length ? "…" : ""}`;
}

export function initSearch() {
  const root = document.querySelector<HTMLElement>("[data-search]");
  const raw = document.getElementById("search-index");
  if (!root || !raw) return;
  const zh = root.dataset.lang === "zh";
  const copy = JSON.parse(root.dataset.copy || "{}");
  const docs: Doc[] = JSON.parse(raw.textContent || "[]");
  const box = root.querySelector<HTMLElement>("[data-spiral]")!;
  const idle = root.querySelector<HTMLElement>("[data-idle]")!;
  const active = root.querySelector<HTMLElement>("[data-active]")!;
  const qOut = root.querySelector<HTMLElement>("[data-query]")!;
  const count = root.querySelector<HTMLElement>("[data-count]")!;
  const list = root.querySelector<HTMLElement>("[data-results]")!;
  const none = root.querySelector<HTMLElement>("[data-none]")!;
  const input = document.querySelector<HTMLInputElement>("#site-q");

  /* ---- fragments → dots ---- */
  const frags: Frag[] = [];
  for (const doc of docs) {
    frags.push({ doc, text: `${doc.t} ${doc.d}`, low: `${doc.t} ${doc.d} ${doc.c}`.toLowerCase(), el: null!, home: null! });
    for (const [h, ps] of doc.s) for (const p of ps) frags.push({ doc, text: p, low: `${h} ${p}`.toLowerCase(), el: null!, home: null! });
  }
  // interleave posts so no picture clusters on one arm of the spiral
  const order = frags.map((f, i) => ({ f, key: rand(i + 1) })).sort((a, b) => a.key - b.key).map((o) => o.f);
  const pts = spiral(order.length);
  const frag = document.createDocumentFragment();
  order.forEach((f, i) => {
    const el = document.createElement(f.doc.h ? "a" : "span");
    el.className = "dot";
    if (f.doc.h) {
      (el as HTMLAnchorElement).href = f.doc.h;
      el.tabIndex = -1;
      if (f.doc.x) (el as HTMLAnchorElement).rel = "noopener";
    }
    el.dataset.tooltip = f.doc.t;
    el.dataset.key = f.doc.k;
    el.style.setProperty("--tone", f.doc.tone);
    el.style.backgroundImage = `url("${f.doc.th}")`;
    el.style.backgroundPosition = `${Math.round(rand(i * 7 + 3) * 100)}% ${Math.round(rand(i * 13 + 5) * 100)}%`;
    const aspect = 0.68 + rand(i * 3 + 11) * 0.32;
    f.home = { x: pts[i].x, y: pts[i].y, w: rand(i * 5 + 2) > 0.5 ? 1 : aspect, h: rand(i * 5 + 2) > 0.5 ? aspect : 1 };
    f.el = el;
    frag.append(el);
  });
  box.append(frag);

  let hits: Set<Frag> | null = null;
  const place = () => {
    const R = box.clientWidth / 2 - 10;
    const base = Math.max(8, Math.min(18, (R * 2) / Math.sqrt(order.length) / 1.9));
    const sel = hits ? order.filter((f) => hits!.has(f)) : [];
    const loose = spiral(Math.max(sel.length, 1), sel.length > 6 ? 0.08 : 0);
    const big = Math.max(base * 1.6, Math.min(base * 4, (R * 1.6) / Math.sqrt(Math.max(sel.length, 1)) / 1.6));
    let j = 0;
    order.forEach((f, i) => {
      const s = f.el.style;
      const on = !hits || hits.has(f);
      const p = hits && on ? loose[j++] : f.home;
      const size = hits && on ? big : base;
      const spread = hits && on ? 0.86 : 1;
      s.setProperty("--x", `${(p.x * R * spread).toFixed(1)}px`);
      s.setProperty("--y", `${(p.y * R * spread).toFixed(1)}px`);
      s.setProperty("--w", `${(size * f.home.w).toFixed(1)}px`);
      s.setProperty("--h", `${(size * f.home.h).toFixed(1)}px`);
      s.setProperty("--o", on ? "1" : hits && hits.size === 0 ? "0.18" : "0");
      s.setProperty("--k", on ? "1" : "0.4");
      s.setProperty("--delay", `${Math.round(rand(i + 99) * 180)}ms`);
      f.el.toggleAttribute("aria-hidden", !on);
      if (f.el.tagName === "A") f.el.style.pointerEvents = hits && on ? "auto" : "none";
    });
    box.dataset.mode = hits ? "search" : "idle";
  };

  /* ---- query → results ---- */
  const run = (q: string) => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const p = new URLSearchParams(location.search);
    q ? p.set("q", q) : p.delete("q");
    const qs = p.toString();
    history.replaceState(history.state, "", `${location.pathname}${qs ? `?${qs}` : ""}`);
    if (!terms.length) {
      hits = null;
      idle.hidden = false;
      active.hidden = true;
      place();
      return;
    }
    const match = (s: string) => terms.every((t) => s.includes(t));
    hits = new Set(frags.filter((f) => match(f.low)));
    const byDoc = new Map<Doc, { score: number; n: number; first?: string }>();
    for (const f of hits) {
      const r = byDoc.get(f.doc) ?? { score: 0, n: 0 };
      r.n++;
      r.first ??= f.text;
      byDoc.set(f.doc, r);
    }
    for (const [doc, r] of byDoc) r.score = (match(doc.t.toLowerCase()) ? 100 : 0) + (match(doc.d.toLowerCase()) ? 50 : 0) + r.n;
    const ranked = [...byDoc].sort((a, b) => b[1].score - a[1].score);
    idle.hidden = ranked.length > 0;
    active.hidden = false;
    none.hidden = ranked.length > 0;
    qOut.textContent = `“${q}”`;
    count.textContent = zh ? `${ranked.length} 条结果` : `${ranked.length} ${ranked.length === 1 ? "result" : "results"}`;
    list.innerHTML = ranked
      .map(([doc, r]) => {
        const n = zh ? `${r.n} 处` : `${r.n} ${r.n === 1 ? "passage" : "passages"}`;
        const go = doc.h ? `<a class="rc-go" href="${esc(doc.h)}"${doc.x ? ' rel="noopener"' : ""}><span>${doc.x ? copy.open : copy.read}</span>${doc.x ? icon("arrow-up-right") : icon("arrow-right")}</a>` : `<span class="rc-snip">${copy.closed}</span>`;
        const pill = `<button class="dots" type="button" data-rel="${esc(doc.k)}" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(zh ? `与“${doc.t}”相关` : `Related to ${doc.t}`)}"><span aria-hidden="true">···</span></button>`;
        return `<li class="rc" data-key="${esc(doc.k)}"><details><summary><span class="rc-meta"><span>${esc(doc.c)}</span><span>${esc(doc.w)}</span><span>${n}</span></span><span class="rc-t">${esc(doc.t)}</span></summary><div class="rc-body"><p class="rc-snip">${snippet(r.first ?? doc.d, terms)}</p>${go}</div></details>${pill}</li>`;
      })
      .join("");
    place();
  };

  // hovering a result lights up its passages in the spiral
  const light = (key: string | null) => {
    for (const f of order) f.el.classList.toggle("hot", key !== null && f.doc.k === key && (!hits || hits.has(f)));
  };
  list.addEventListener("pointerover", (e) => light((e.target as Element).closest<HTMLElement>(".rc")?.dataset.key ?? null));
  list.addEventListener("pointerleave", () => light(null));

  root.querySelector("[data-reset]")!.addEventListener("click", () => {
    if (input) input.value = "";
    run("");
    input?.focus();
  });
  root.addEventListener("click", (e) => {
    const chip = (e.target as Element).closest<HTMLAnchorElement>("[data-word]");
    if (!chip) return;
    e.preventDefault();
    if (input) input.value = chip.dataset.word!;
    run(chip.dataset.word!);
  });
  let t = 0;
  input?.addEventListener("input", () => {
    clearTimeout(t);
    t = window.setTimeout(() => run(input.value.trim()), 140);
  });
  input?.closest("form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    run(input.value.trim());
  });

  let rt = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(rt);
    rt = requestAnimationFrame(place);
  }).observe(box);

  const q0 = new URLSearchParams(location.search).get("q") ?? "";
  if (input) {
    input.value = q0;
    if (!q0) input.focus({ preventScroll: true });
  }
  run(q0);
}
