/**
 * The landscape on the governance study's stage (views/JourneyView.astro): the place on the
 * journey turns into a camera, walkers and labels. The scroll, the lines and the controls are
 * scripts/opening.ts.
 */
import { PINS, START, STEPS, WALKS } from "../data/forms/journey";
import { clamp01, cssVar, hang, runOpening, type Stage } from "./opening";
import { Terrain, between, figurePath, type Key } from "./terrain";

export async function initJourney(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("canvas");
  const over = root.querySelector<SVGSVGElement>("[data-over]");
  const pins = Array.from(root.querySelectorAll<HTMLElement>("[data-pin]"));
  if (!canvas || !over) return;
  const colours = () => Object.fromEntries(["paper", "ink", "sky", "clay"].map((n) => [n, cssVar(root, `--ground-${n}`)]));
  let land: Terrain | null = null;
  try {
    land = await Terrain.make(canvas, colours);
  } catch {
    land = null;
  }
  if (!land) {
    root.dataset.flat = "";
    return;
  }
  const L = land;
  const keys: Key[] = [START, ...STEPS.map((s) => s.key)];

  // walkers: a silhouette, its shadow and its name
  const NS = "http://www.w3.org/2000/svg";
  const walkers = WALKS.map((w) => {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "walker");
    g.innerHTML = `<ellipse class="wsh" cx="-0.16" cy="0.005" rx="0.3" ry="0.035"/><path d="${figurePath(w.fig)}"/>`;
    const t = document.createElementNS(NS, "text");
    t.textContent = root.dataset.lang === "zh" ? w.label.zh : w.label.en;
    over.append(g, t);
    return { w, g, t };
  });

  let lastAt = -1, idle = 0;
  let fine = 1;
  const draw = (at: number, { vw, vh, still, slow, fine: now }: Stage, dt: number) => {
    // past the opening nothing is drawn; on it the river runs and the cranes swing by themselves,
    // at half the screen's rate while the reader is not scrolling
    if (root.getBoundingClientRect().bottom < 0) return;
    idle += dt;
    if (at === lastAt && now === fine && idle < 0.03) return !still && !slow;
    fine = now;
    if (!still) L.time += idle;
    [lastAt, idle] = [at, 0];
    // within a step the camera travels first and then holds
    const i = Math.min(keys.length - 2, Math.floor(at)), f = at - i;
    const cam = between(keys, i + clamp01(f / 0.62));
    const wide = vw / vh > 1.05, fov = wide ? 0.62 : 0.86;
    // the ground sits right of the text on wide screens and under it on phones
    L.night = document.documentElement.dataset.mode === "dark" ? 1 : 0;
    L.draw(cam, wide ? [0.26, -0.04] : [0, -0.34], fov);

    for (const el of pins) {
      const p = PINS[Number(el.dataset.pin)];
      const s = L.project(p.at[0], p.at[1], p.up ?? 0);
      const o = Math.min(clamp01((at - p.from) / 0.12), 1 - clamp01((at - p.to) / 0.1));
      hang(el, s, o, vw);
    }
    for (const { w, g, t } of walkers) {
      const q = clamp01((at - w.from) / (w.to - w.from));
      const n = w.path.length - 1, a = Math.min(n - 1, Math.floor(q * n)), b = q * n - a;
      const [u, v] = [0, 1].map((k) => w.path[a][k] + (w.path[a + 1][k] - w.path[a][k]) * b);
      const s = L.project(u, v, 0.02);
      const o = Math.min(clamp01((at - w.from) / 0.08), 1 - clamp01((at - w.to + 0.18) / 0.18));
      const vis = !!s && o > 0.01;
      g.style.display = t.style.display = vis ? "" : "none";
      if (!s || !vis) continue;
      const H = Math.max(26, Math.min(74, (0.3 / s.w) * (vh / (2 * Math.tan(fov / 2)))));
      const bob = Math.abs(Math.sin(q * 60)) * H * 0.018;
      g.setAttribute("transform", `translate(${s.x.toFixed(1)} ${(s.y - bob).toFixed(1)}) scale(${(w.mirror ? -H : H).toFixed(2)} ${H.toFixed(2)})`);
      g.style.opacity = o.toFixed(3);
      t.setAttribute("x", s.x.toFixed(1));
      t.setAttribute("y", (s.y - H - 9).toFixed(1));
      t.style.opacity = (o * 0.9).toFixed(3);
    }
    return !still && !slow;
  };
  const S = runOpening(root, {
    lens: STEPS.map((s) => s.len),
    size: ({ vw, vh, fine }) => {
      L.size(vw, vh, Math.min(devicePixelRatio || 1, 1.75) * fine);
      over.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
    },
    recolour: () => {
      L.recolour();
      lastAt = -1;
    },
    draw,
  });
  void L.ready.then(() => {
    root.dataset.ready = "";
    lastAt = -1; // what was drawn before the land came was empty paper
    S?.kick();
  });
}
