/**
 * The explore page's map (views/ExploreView.astro), after the reference's: a question's shares as
 * a tessellation of stippled cells with rounded gaps; a cell opens onto the cells inside it, its
 * dots flowing out into them; the cards under the map follow what is selected.
 *
 * The tessellation is a power diagram fitted on a raster: sites start at the centres of a
 * squarified treemap and are moved to their cells' centroids while their weights grow or shrink
 * each cell toward its share. The cells are then pulled apart and their corners rounded by a
 * morphological opening (erode by the gap and the corner radius, grow back by the radius) on
 * distance fields, and filled with dots at an even density, mostly gray with the cell's colour
 * woven through. Our own construction; only the look follows the reference.
 */

interface Node {
  id: string;
  label: string;
  sub?: string;
  n: number;
  tone: string;
  children?: Node[];
}
interface Question {
  id: string;
  label: string;
  sub?: boolean;
  of: string;
  unit: string;
  nodes: Node[];
}
interface Data {
  lang: "zh" | "en";
  unit: string;
  questions: Question[];
  more: string;
  back: string;
}

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ the tessellation */
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** squarified treemap: the sites' starting places */
function squarify(values: number[], r: Rect): Rect[] {
  const out: Rect[] = new Array(values.length);
  const idx = values.map((v, i) => [v, i] as [number, number]).sort((a, b) => b[0] - a[0]);
  const total = values.reduce((a, b) => a + b, 0) || 1;
  let rest = { ...r };
  let i = 0;
  const scale = (r.w * r.h) / total;
  while (i < idx.length) {
    const short = Math.min(rest.w, rest.h);
    let row: [number, number][] = [];
    let best = Infinity;
    let j = i;
    for (; j < idx.length; j++) {
      const cand = [...row, idx[j]];
      const s = cand.reduce((a, b) => a + b[0] * scale, 0);
      const mx = Math.max(...cand.map((c) => c[0] * scale));
      const mn = Math.min(...cand.map((c) => c[0] * scale));
      const worst = Math.max((short * short * mx) / (s * s), (s * s) / (short * short * mn));
      if (worst > best) break;
      best = worst;
      row = cand;
    }
    const sum = row.reduce((a, b) => a + b[0] * scale, 0);
    const thick = sum / short;
    let off = 0;
    for (const [v, k] of row) {
      const len = (v * scale) / thick;
      out[k] = rest.w >= rest.h ? { x: rest.x, y: rest.y + off, w: thick, h: len } : { x: rest.x + off, y: rest.y, w: len, h: thick };
      off += len;
    }
    rest = rest.w >= rest.h ? { x: rest.x + thick, y: rest.y, w: rest.w - thick, h: rest.h } : { x: rest.x, y: rest.y + thick, w: rest.w, h: rest.h - thick };
    i = j;
  }
  return out;
}

interface Cell {
  node: Node;
  /** label anchor: the point deepest inside the cell, CSS px */
  px: number;
  py: number;
  /** how deep that point is, CSS px */
  r: number;
}
interface Layout {
  w: number;
  h: number;
  g: number;
  gw: number;
  gh: number;
  /** each raster cell's tessellation cell, -1 outside the drawn mask */
  mask: Int16Array;
  /** each raster cell's tessellation cell, before the gaps */
  own: Int16Array;
  cells: Cell[];
  /** raster cells of each tessellation cell's mask */
  members: Int32Array[];
}

/** chamfer distance (1, √2) from the seeds (dist 0), moving only between raster cells of one label */
function chamfer(d: Float32Array, lab: Int16Array, gw: number, gh: number) {
  const D = Math.SQRT2;
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      const l = lab[i];
      let v = d[i];
      if (x > 0 && lab[i - 1] === l) v = Math.min(v, d[i - 1] + 1);
      if (y > 0) {
        if (lab[i - gw] === l) v = Math.min(v, d[i - gw] + 1);
        if (x > 0 && lab[i - gw - 1] === l) v = Math.min(v, d[i - gw - 1] + D);
        if (x < gw - 1 && lab[i - gw + 1] === l) v = Math.min(v, d[i - gw + 1] + D);
      }
      d[i] = v;
    }
  for (let y = gh - 1; y >= 0; y--)
    for (let x = gw - 1; x >= 0; x--) {
      const i = y * gw + x;
      const l = lab[i];
      let v = d[i];
      if (x < gw - 1 && lab[i + 1] === l) v = Math.min(v, d[i + 1] + 1);
      if (y < gh - 1) {
        if (lab[i + gw] === l) v = Math.min(v, d[i + gw] + 1);
        if (x < gw - 1 && lab[i + gw + 1] === l) v = Math.min(v, d[i + gw + 1] + D);
        if (x > 0 && lab[i + gw - 1] === l) v = Math.min(v, d[i + gw - 1] + D);
      }
      d[i] = v;
    }
}

function tessellate(nodes: Node[], w: number, h: number, seed: number): Layout {
  const N = nodes.length;
  const g = N > 24 ? 6 : N > 12 ? 5 : 4;
  const gw = Math.max(8, Math.round(w / g));
  const gh = Math.max(8, Math.round(h / g));
  const G = gw * gh;
  const own = new Int16Array(G);
  const total = nodes.reduce((a, b) => a + b.n, 0) || 1;
  // a floor, so a sliver of a share still gets a cell that can be seen and pointed at
  const minShare = Math.min(0.012, 0.5 / N);
  const raw = nodes.map((n) => Math.max(n.n / total, minShare));
  const rs = raw.reduce((a, b) => a + b, 0);
  const target = raw.map((v) => (v / rs) * G);
  const start = squarify(target, { x: 0, y: 0, w: gw, h: gh });
  const sx = new Float64Array(N);
  const sy = new Float64Array(N);
  const wt = new Float64Array(N);
  const rand = rng(seed);
  for (let i = 0; i < N; i++) {
    sx[i] = start[i].x + start[i].w * (0.4 + rand() * 0.2);
    sy[i] = start[i].y + start[i].h * (0.4 + rand() * 0.2);
  }
  const area = new Float64Array(N);
  const cx = new Float64Array(N);
  const cy = new Float64Array(N);
  const iters = N > 24 ? 46 : 60;
  for (let it = 0; it <= iters; it++) {
    area.fill(0);
    cx.fill(0);
    cy.fill(0);
    for (let y = 0; y < gh; y++) {
      const yy = y + 0.5;
      for (let x = 0; x < gw; x++) {
        const xx = x + 0.5;
        let best = 0;
        let bv = Infinity;
        for (let i = 0; i < N; i++) {
          const dx = xx - sx[i];
          const dy = yy - sy[i];
          const v = dx * dx + dy * dy - wt[i];
          if (v < bv) {
            bv = v;
            best = i;
          }
        }
        own[y * gw + x] = best;
        area[best]++;
        cx[best] += xx;
        cy[best] += yy;
      }
    }
    if (it === iters) break;
    let big = 0;
    for (let i = 1; i < N; i++) if (area[i] - target[i] > area[big] - target[big]) big = i;
    let mean = 0;
    for (let i = 0; i < N; i++) {
      if (area[i] > 0) {
        sx[i] = cx[i] / area[i];
        sy[i] = cy[i] / area[i];
        // a weight step that grows the cell by about the missing area (a disc's boundary moves
        // δ/4ρ for a step δ, so its area by πδ/2); damped
        wt[i] += (0.55 * 2 * (target[i] - area[i])) / Math.PI;
      } else {
        // a cell squeezed out: start it again inside the cell that has the most to spare
        sx[i] = cx[big] / Math.max(1, area[big]) + (rand() - 0.5) * 4;
        sy[i] = cy[big] / Math.max(1, area[big]) + (rand() - 0.5) * 4;
        wt[i] = wt[big];
      }
      mean += wt[i];
    }
    mean /= N;
    for (let i = 0; i < N; i++) wt[i] -= mean;
  }

  // the gaps and the rounded corners: distance inside each cell to its edge
  const INF = 1e9;
  const din = new Float32Array(G);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      const l = own[i];
      const edge = x === 0 || y === 0 || x === gw - 1 || y === gh - 1 || own[i - 1] !== l || own[i + 1] !== l || own[i - gw] !== l || own[i + gw] !== l;
      din[i] = edge ? 0 : INF;
    }
  chamfer(din, own, gw, gh);
  const maxD = new Float32Array(N);
  const pole = new Int32Array(N).fill(-1);
  for (let i = 0; i < G; i++) {
    const l = own[i];
    if (din[i] > maxD[l]) {
      maxD[l] = din[i];
      pole[l] = i;
    }
  }
  const gap = 7 / g; // half the gap between cells, in raster cells (about 14px in all)
  const R0 = 34 / g; // the corners' radius
  // a slow wobble along the edges, so the cells read as drawn rather than cut
  const wob = (i: number, l: number) => {
    const x = (i % gw) * g, y = Math.floor(i / gw) * g, ph = l * 1.7;
    return (Math.sin(x * 0.045 + ph) + Math.sin(y * 0.052 - ph * 0.6) + Math.sin((x + y) * 0.021 + ph * 1.3)) / 3;
  };
  const seedD = new Float32Array(G);
  for (let i = 0; i < G; i++) {
    const l = own[i];
    const R = Math.max(0, Math.min(R0, maxD[l] - gap - 0.6));
    seedD[i] = din[i] > gap + R ? 0 : INF;
  }
  chamfer(seedD, own, gw, gh);
  const mask = new Int16Array(G).fill(-1);
  const count = new Int32Array(N);
  for (let i = 0; i < G; i++) {
    const l = own[i];
    const R = Math.max(0, Math.min(R0, maxD[l] - gap - 0.6));
    if (seedD[i] <= R + 0.01 + wob(i, l) * (5 / g) && din[i] > gap * 0.6) {
      mask[i] = l;
      count[l]++;
    }
  }
  const members = Array.from({ length: N }, (_, l) => new Int32Array(count[l]));
  const fill = new Int32Array(N);
  for (let i = 0; i < G; i++) if (mask[i] >= 0) members[mask[i]][fill[mask[i]]++] = i;
  const cells: Cell[] = nodes.map((node, l) => {
    const p = pole[l] >= 0 ? pole[l] : 0;
    return { node, px: ((p % gw) + 0.5) * (w / gw), py: (Math.floor(p / gw) + 0.5) * (h / gh), r: maxD[l] * g };
  });
  return { w, h, g: w / gw, gw, gh, mask, own, cells, members };
}

/* ------------------------------------------------------------------ the dots */
interface Dots {
  n: number;
  x: Float32Array;
  y: Float32Array;
  cell: Int16Array;
  /** 1 for the dots that carry the cell's colour */
  accent: Uint8Array;
  /** per cell: where its gray dots start, where its coloured ones start, where they end */
  at: Int32Array;
}
/** the dots come grouped by cell, the gray before the coloured: find each group's range */
function ranges(d: Omit<Dots, "at">, cells: number): Dots {
  const at = new Int32Array(cells * 3).fill(-1);
  for (let j = 0; j < d.n; j++) {
    const l = d.cell[j];
    if (at[l * 3] < 0) at[l * 3] = j;
    if (d.accent[j] && at[l * 3 + 1] < 0) at[l * 3 + 1] = j;
    at[l * 3 + 2] = j + 1;
  }
  for (let l = 0; l < cells; l++) {
    if (at[l * 3] < 0) at[l * 3] = at[l * 3 + 2] = 0;
    if (at[l * 3 + 1] < 0) at[l * 3 + 1] = at[l * 3 + 2];
  }
  return { ...d, at };
}
const DOT_AREA = 7.2; // CSS px² per dot: the reference's density, about

function stipple(L: Layout, seed: number): Dots {
  const rand = rng(seed);
  const gx = L.w / L.gw;
  const gy = L.h / L.gh;
  let n = 0;
  const per = L.members.map((m) => Math.round((m.length * gx * gy) / DOT_AREA));
  for (const k of per) n += k;
  const d = { n, x: new Float32Array(n), y: new Float32Array(n), cell: new Int16Array(n), accent: new Uint8Array(n) };
  let j = 0;
  L.members.forEach((m, l) => {
    // about one dot in six carries the cell's colour; they come last in the cell's run
    const gray = Math.round(per[l] * 0.83);
    for (let k = 0; k < per[l]; k++, j++) {
      const i = m[Math.floor(rand() * m.length)];
      d.x[j] = ((i % L.gw) + rand()) * gx;
      d.y[j] = (Math.floor(i / L.gw) + rand()) * gy;
      d.cell[j] = l;
      d.accent[j] = k >= gray ? 1 : 0;
    }
  });
  return ranges(d, L.cells.length);
}

/* ------------------------------------------------------------------ the page */
export function initExplore() {
  const root = document.querySelector<HTMLElement>("[data-explore]");
  const raw = document.getElementById("ex-data");
  if (!root || !raw) return;
  const data = JSON.parse(raw.textContent ?? "{}") as Data;
  const zh = data.lang === "zh";
  const nf = (x: number) => x.toLocaleString(zh ? "zh-CN" : "en-US");
  const map = root.querySelector<HTMLElement>("[data-map]")!;
  const cv = root.querySelector<HTMLCanvasElement>("[data-cv]")!;
  const ctx = cv.getContext("2d")!;
  const labels = root.querySelector<HTMLElement>("[data-labels]")!;
  const qs = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-q]"));
  const qlist = root.querySelector<HTMLElement>(".qlist")!;
  const topics = root.querySelector<HTMLElement>("[data-topics]")!;
  const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-cards] > li"));
  const find = root.querySelector<HTMLInputElement>("[data-find]");
  const crumb = root.querySelector<HTMLElement>("[data-crumb]");
  const empty = root.querySelector<HTMLElement>("[data-empty]");
  const float = root.querySelector<HTMLAnchorElement>("[data-float]");
  const floatText = root.querySelector<HTMLElement>("[data-float-text]");
  root.dataset.live = "";

  let q = data.questions[0];
  let open: Node | null = null;
  let pick: Node | null = null;
  let hover = -1;
  let L: Layout | null = null;
  let dots: Dots | null = null;
  // a move under way: the dots leaving, and where each arriving dot sets off from
  let prev: { d: Dots; L: Layout } | null = null;
  let from: { x: Float32Array; y: Float32Array; has: Uint8Array; delay: Float32Array } | null = null;
  let t0 = 0;
  const DUR = 1100;
  let raf = 0;
  let W = 0, H = 0, dpr = 1;

  // colours from the page, so they follow the theme
  let ink = "#141413", gray = "#8a8983", tones: Record<string, string> = {};
  const readColours = () => {
    const cs = getComputedStyle(root);
    ink = cs.getPropertyValue("--fg-1").trim() || ink;
    gray = cs.getPropertyValue("--fg-3").trim() || gray;
    for (const t of ["clay", "olive", "sky", "fig", "kraft", "heather", "gray"]) tones[t] = cs.getPropertyValue(`--t-${t}`).trim() || gray;
  };

  const nodesNow = () => (open?.children ?? q.nodes);
  const sumNow = () => nodesNow().reduce((a, b) => a + b.n, 0) || 1;
  const pct = (n: number, all: number) => {
    const p = (n / all) * 100;
    return p >= 1 ? `${Math.round(p)}%` : p > 0 ? "<1%" : "0%";
  };

  /* ---------- drawing ---------- */
  const S = 1.3; // a dot's side, CSS px
  const drawSet = (d: Dots, Lx: Layout, alpha: number, px?: Float32Array, py?: Float32Array, mixT?: Float32Array) => {
    const nodes = Lx.cells;
    for (let l = 0; l < nodes.length; l++) {
      const node = nodes[l].node;
      const hot = Lx === L && (l === hover || (pick && node === pick));
      const dim = Lx === L && ((hover >= 0 && l !== hover) || (pick && node !== pick && hover < 0));
      for (const acc of [0, 1]) {
        ctx.globalAlpha = alpha * (dim ? 0.4 : 1) * (acc ? 0.95 : hot ? 0.95 : 0.72);
        ctx.fillStyle = hot ? (acc ? tones[node.tone] ?? ink : ink) : acc ? tones[node.tone] ?? gray : gray;
        const a = d.at[l * 3 + acc], b = acc ? d.at[l * 3 + 2] : d.at[l * 3 + 1];
        for (let j = a; j < b; j++) {
          let x = d.x[j], y = d.y[j];
          if (px && py && mixT) {
            const t = mixT[j];
            x = px[j] + (x - px[j]) * t;
            y = py[j] + (y - py[j]) * t;
          }
          ctx.fillRect(x, y, S, S);
        }
      }
    }
  };
  const draw = (now: number) => {
    raf = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!L || !dots) return;
    const t = prev || from ? clamp01((now - t0) / DUR) : 1;
    if (prev && t < 1) {
      // the dots leaving drift outward a little as they fade
      ctx.save();
      const k = ease(t);
      ctx.translate(W / 2, H / 2);
      ctx.scale(1 + k * 0.06, 1 + k * 0.06);
      ctx.translate(-W / 2, -H / 2);
      drawSet(prev.d, prev.L, (1 - k) * 0.9);
      ctx.restore();
    }
    if (from && t < 1) {
      const mt = new Float32Array(dots.n);
      for (let j = 0; j < dots.n; j++) mt[j] = ease(clamp01((t - from.delay[j]) / (1 - 0.3)));
      drawSet(dots, L, 1, from.x, from.y, mt);
      raf = requestAnimationFrame(draw);
      return;
    }
    prev = null;
    from = null;
    drawSet(dots, L, 1);
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };

  /* ---------- layout and labels ---------- */
  const seedOf = (s: string) => Array.from(s).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const build = (how: "jump" | "in" | "out" | "swap", src?: number) => {
    const nodes = nodesNow();
    const key = q.id + (open ? `:${open.id}` : "");
    const oldL = L, oldD = dots;
    L = tessellate(nodes, W, H, seedOf(key));
    dots = stipple(L, seedOf(key) + 1);
    hover = -1;
    if (how === "jump" || reduced() || !oldL || !oldD) {
      prev = null;
      from = null;
    } else {
      const fx = new Float32Array(dots.n), fy = new Float32Array(dots.n), has = new Uint8Array(dots.n), delay = new Float32Array(dots.n);
      const r = rng(seedOf(key) + 3);
      // where each new dot sets off from: going in, the opened cell's dots; going out, all of them
      const pool: number[] = [];
      for (let j = 0; j < oldD.n; j++) if (how === "out" || (how === "in" && oldD.cell[j] === src)) pool.push(j);
      for (let j = 0; j < dots.n; j++) {
        delay[j] = r() * 0.3;
        if (pool.length && (how === "in" || (how === "out" && L.cells[dots.cell[j]].node === nodesNow()[src ?? -1]))) {
          const k = pool[Math.floor(r() * pool.length)];
          fx[j] = oldD.x[k];
          fy[j] = oldD.y[k];
          has[j] = 1;
        } else {
          // from a little way off, toward the middle
          fx[j] = dots.x[j] + (W / 2 - dots.x[j]) * 0.08 + (r() - 0.5) * 30;
          fy[j] = dots.y[j] + (H / 2 - dots.y[j]) * 0.08 + (r() - 0.5) * 30;
        }
      }
      from = { x: fx, y: fy, has, delay };
      prev = how === "in" ? { d: dropCell(oldD, src ?? -1), L: oldL } : { d: oldD, L: oldL };
      t0 = performance.now();
    }
    setLabels();
    kick();
  };
  /** the leaving dots, without the opened cell's (those travel on into its children) */
  const dropCell = (d: Dots, c: number): Dots => {
    let n = 0;
    for (let j = 0; j < d.n; j++) if (d.cell[j] !== c) n++;
    const o = { n, x: new Float32Array(n), y: new Float32Array(n), cell: new Int16Array(n), accent: new Uint8Array(n) };
    for (let j = 0, k = 0; j < d.n; j++)
      if (d.cell[j] !== c) {
        o.x[k] = d.x[j];
        o.y[k] = d.y[j];
        o.cell[k] = d.cell[j];
        o.accent[k++] = d.accent[j];
      }
    return ranges(o, d.at.length / 3);
  };

  const setLabels = () => {
    if (!L) return;
    const all = sumNow();
    labels.replaceChildren(
      ...L.cells.map((c, l) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "lb";
        const size = c.r > 90 ? 24 : c.r > 58 ? 20 : 16;
        b.style.setProperty("--lb", `${size}px`);
        b.style.left = `${c.px}px`;
        b.style.top = `${c.py}px`;
        if (c.r < 30) b.classList.add("tiny");
        const nm = document.createElement("span");
        nm.className = "nm";
        nm.textContent = c.node.label;
        const pc = document.createElement("span");
        pc.className = "pc";
        pc.textContent = `${pct(c.node.n, all)}${c.node.children?.length && !open ? " ›" : ""}`;
        b.append(nm, pc);
        b.setAttribute("aria-label", `${c.node.label}, ${pct(c.node.n, all)} ${q.of}${c.node.sub ? `, ${c.node.sub}` : ""}`);
        if (pick === c.node) b.setAttribute("aria-pressed", "true");
        b.addEventListener("click", () => choose(l));
        b.addEventListener("pointerenter", () => setHover(l));
        b.addEventListener("pointerleave", () => setHover(-1));
        b.addEventListener("focus", () => setHover(l));
        b.addEventListener("blur", () => setHover(-1));
        return b;
      }),
    );
    // a tag centred on a cell near the edge can stick out past the map and push a
    // phone-width page sideways: shift any such tag back inside
    const box = labels.getBoundingClientRect();
    for (const b of Array.from(labels.children) as HTMLElement[]) {
      const r = b.getBoundingClientRect();
      const dx = r.left < box.left ? box.left - r.left : r.right > box.right ? box.right - r.right : 0;
      if (dx) b.style.left = `${parseFloat(b.style.left) + dx}px`;
    }
  };
  const setHover = (l: number) => {
    if (l === hover) return;
    hover = l;
    Array.from(labels.children).forEach((b, k) => b.classList.toggle("show", k === l));
    kick();
  };

  /* ---------- choosing ---------- */
  const choose = (l: number) => {
    if (!L) return;
    const node = L.cells[l].node;
    if (!open && node.children?.length) {
      open = node;
      pick = null;
      build("in", l);
    } else {
      pick = pick === node ? null : node;
      setLabels();
      kick();
    }
    sync();
  };
  const goQuestion = (id: string) => {
    const next = data.questions.find((x) => x.id === id);
    if (!next) return;
    const was = q;
    q = next;
    open = null;
    pick = null;
    build(was === q ? "jump" : "swap");
    sync();
  };
  const back = () => {
    if (!open) return;
    const was = q.nodes.indexOf(open);
    open = null;
    pick = null;
    build("out", was);
    sync();
  };

  /* ---------- the panel, the cards, the address ---------- */
  const sync = () => {
    qs.forEach((b) => {
      const on = b.dataset.q === q.id;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    qlist.hidden = !!open;
    topics.hidden = !open;
    if (open) {
      const all = open.children!.reduce((a, b) => a + b.n, 0) || 1;
      const head = document.createElement("div");
      const bk = document.createElement("button");
      bk.type = "button";
      bk.className = "back";
      bk.textContent = `← ${data.back}`;
      bk.addEventListener("click", back);
      const tq = document.createElement("p");
      tq.className = "tq";
      tq.textContent = q.label;
      const th = document.createElement("p");
      th.className = "th";
      th.textContent = `${open.label} · ${pct(open.n, q.nodes.reduce((a, b) => a + b.n, 0))}`;
      head.append(bk, tq, th);
      const ul = document.createElement("ul");
      open.children!.forEach((c, l) => {
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-pressed", String(pick === c));
        b.innerHTML = `<i class="sw" style="--tone:var(--t-${c.tone})"></i><span></span><span class="pc">${pct(c.n, all)}</span>`;
        (b.children[1] as HTMLElement).textContent = c.label;
        b.addEventListener("click", () => choose(l));
        b.addEventListener("pointerenter", () => setHover(l));
        b.addEventListener("pointerleave", () => setHover(-1));
        li.append(b);
        ul.append(li);
      });
      topics.replaceChildren(head, ul);
    }
    // the cards that belong to the selection; a selection with none of its own shows its parent's
    const keys = [q.id + (open ? `:${open.id}` : "") + (pick ? `:${pick.id}` : ""), q.id + (open ? `:${open.id}` : "") + (!open && pick ? `:${pick.id}` : ""), q.id + (open ? `:${open.id}` : ""), q.id];
    const term = (find?.value ?? "").trim().toLowerCase();
    let key = keys[0];
    for (const k of keys) {
      key = k;
      if (cards.some((c) => (c.dataset.in ?? "").split(" ").includes(k))) break;
    }
    let shown = 0;
    for (const c of cards) {
      const ok = (c.dataset.in ?? "").split(" ").includes(key) && (!term || (c.dataset.search ?? "").includes(term));
      c.hidden = !ok;
      if (ok) shown++;
    }
    if (empty) empty.hidden = shown > 0;
    const path = [q.label, open?.label, pick?.label].filter(Boolean).join(" · ");
    if (crumb) crumb.textContent = `${path} — ${zh ? `${shown} 张卡片` : `${shown} card${shown === 1 ? "" : "s"}`}`;
    const sel = pick ?? open;
    if (floatText) floatText.textContent = sel ? `${nf(sel.n)} ${q.unit} · ${sel.label}` : `${nf(q.nodes.reduce((a, b) => a + b.n, 0))} ${q.unit}`;
    const hash = `#${q.id}${open ? `-${open.id}` : ""}${pick ? `-${pick.id}` : ""}`;
    if (location.hash !== hash) history.replaceState(null, "", hash);
  };
  const fromHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    const qq = data.questions.find((x) => h === x.id || h.startsWith(`${x.id}-`));
    if (!qq) return;
    q = qq;
    open = null;
    pick = null;
    let rest = h.slice(qq.id.length + 1);
    if (!rest) return;
    const top = [...qq.nodes].sort((a, b) => b.id.length - a.id.length).find((n) => rest === n.id || rest.startsWith(`${n.id}-`));
    if (!top) return;
    rest = rest.slice(top.id.length + 1);
    if (top.children?.length) {
      open = top;
      pick = top.children.find((c) => c.id === rest) ?? null;
    } else pick = top;
  };

  /* ---------- events ---------- */
  qs.forEach((b) => b.addEventListener("click", () => goQuestion(b.dataset.q!)));
  const cellAt = (e: PointerEvent) => {
    if (!L) return -1;
    const r = cv.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - r.left) / W) * L.gw);
    const gy = Math.floor(((e.clientY - r.top) / H) * L.gh);
    if (gx < 0 || gy < 0 || gx >= L.gw || gy >= L.gh) return -1;
    return L.mask[gy * L.gw + gx];
  };
  cv.addEventListener("pointermove", (e) => {
    const l = cellAt(e);
    cv.style.cursor = l >= 0 ? "pointer" : "";
    setHover(l);
  });
  cv.addEventListener("pointerleave", () => setHover(-1));
  cv.addEventListener("click", (e) => {
    const l = cellAt(e);
    if (l >= 0) choose(l);
    else if (open) back();
  });
  find?.addEventListener("input", sync);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && open && root.contains(document.activeElement)) back();
  });

  // the switch between the map and the comparison
  const ways = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-way]"));
  const panes = Array.from(root.querySelectorAll<HTMLElement>("[data-pane]"));
  ways.forEach((b) =>
    b.addEventListener("click", () => {
      ways.forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      panes.forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.way));
      if (b.dataset.way === "map") resize();
    }),
  );

  // the floating count shows while the cards are still below the screen
  const pile = root.querySelector<HTMLElement>("[data-cards]");
  if (float && pile) {
    new IntersectionObserver(([e]) => (float.hidden = e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: "0px 0px -120px 0px" }).observe(pile);
  }

  const resize = () => {
    const r = map.getBoundingClientRect();
    if (r.width < 10) return;
    W = r.width;
    H = r.height;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    build("jump");
  };
  let rt = 0;
  new ResizeObserver(() => {
    window.clearTimeout(rt);
    rt = window.setTimeout(resize, 120);
  }).observe(map);
  new MutationObserver(() => {
    readColours();
    kick();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });

  readColours();
  fromHash();
  resize();
  sync();
}
