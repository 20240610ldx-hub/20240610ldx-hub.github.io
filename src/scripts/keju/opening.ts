/**
 * The scroll of the examinations study's opening (views/ExaminationView.astro): the camera over the hall, the
 * lamps going out list by list, the three who pass all, and the cells turning into today's desks. The words are
 * the shared opening's (components/Opening.astro, scripts/opening.ts); the drawing is scripts/keju/scene.ts.
 */
import { clamp01, runOpening, type Stage } from "../opening";
import { burning, CELLS, Hall, lens, places, type Look, type Pose } from "./scene";

/** screens of scroll per line */
export const LENS = [1.15, 1.0, 0.95, 1.15, 1.0, 1.25, 1.65];
const ease = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const span = (f: number, a: number, b: number) => ease((f - a) / (b - a));

export function initHall(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("canvas");
  const hud = root.querySelector<HTMLElement>("[data-hud]");
  const flat = () => {
    root.dataset.flat = "";
    root.dataset.ready = "";
  };
  if (!canvas || !hud) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches && !location.search.includes("still")) return flat();
  const at = places();
  let hall: Hall;
  try {
    hall = new Hall(canvas, at);
  } catch {
    return flat();
  }
  canvas.addEventListener("webglcontextlost", (e) => (e.preventDefault(), flat()));
  const C = at.centre;
  const POSES: Pose[] = [
    { eye: [0, 31, 180], at: [0, 6, 46], fov: 40 },
    { eye: [-46, 11, 93], at: [-32, 0, 45], fov: 42 },
    { eye: [42, 96, 172], at: [0, 0, 8], fov: 42 },
    { eye: [-40, 92, 158], at: [0, 0, 10], fov: 44 },
    { eye: [C[0] + 3, 8.4, C[2] + 21], at: [C[0], 0.6, C[2]], fov: 40 },
    { eye: [C[0] - 10, 7, C[2] + 14.5], at: [C[0], 0.8, C[2]], fov: 40 },
    { eye: [0, 14, 137], at: [0, 1, 84], fov: 44 },
    { eye: [0, 24, 148], at: [0, 1, 76], fov: 44 },
  ];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const pose = (k: number, t: number): Pose => {
    const a = POSES[k], b = POSES[Math.min(POSES.length - 1, k + 1)];
    const v = (p: [number, number, number], q: [number, number, number]) => [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)] as [number, number, number];
    return { eye: v(a.eye, b.eye), at: v(a.at, b.at), fov: mix(a.fov, b.fov, t) };
  };

  /** move back and across until the three lamps stand in their part of the screen, clear of the words */
  const fit = (p: Pose, aspect: number, sx: number, box: [number, number], weight: number): Pose => {
    type V = [number, number, number];
    const unit = (v: V): V => {
      const l = Math.hypot(...v);
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const f = unit([p.at[0] - p.eye[0], p.at[1] - p.eye[1], p.at[2] - p.eye[2]]), r = unit([-f[2], 0, f[0]]);
    const th = Math.tan((lens(p.fov, aspect) * Math.PI) / 360) * aspect;
    const rel = at.three.map((i): V => [at.hut[i * 2] - p.eye[0], 1.4 - p.eye[1], at.hut[i * 2 + 1] + 0.4 - p.eye[2]]);
    let back = 0, across = 0;
    for (let it = 0; it < 5; it++) {
      const depth = rel.map((v) => dot(v, f) + back), mean = (depth[0] + depth[1] + depth[2]) / 3;
      const nx = rel.map((v, i) => (dot(v, r) - across) / (depth[i] * th) + sx);
      const lo = Math.min(...nx), hi = Math.max(...nx);
      back += Math.max(0, (hi - lo) / (box[1] - box[0]) - 1) * mean;
      across += ((lo + hi) / 2 - (box[0] + box[1]) / 2) * mean * th;
    }
    const move = (v: [number, number, number]): V => [v[0] + weight * (across * r[0] - back * f[0]), v[1] - weight * back * f[1], v[2] + weight * (across * r[2] - back * f[2])];
    return { eye: move(p.eye), at: [p.at[0] + weight * across * r[0], p.at[1], p.at[2] + weight * across * r[2]], fov: p.fov };
  };

  /** the state at a place in the scroll: 0 the title, k + 0..1 during line k */
  const look = (s: number, st: Stage, centred = false): Look => {
    const k = Math.min(6, Math.floor(s)), f = clamp01(s - k);
    const move = span(f, 0.0, k === 0 ? 0.85 : 0.72);
    const level = s < 1 ? 0 : s < 4 ? k - 1 + span(f, 0.18, 0.82) : 3;
    const kind = s < 4 ? 0 : s < 5 ? span(f, 0.2, 0.55) : 1;
    const morph = s < 5 ? 0 : s < 6 ? span(f, 0.0, 0.6) : 1;
    const share = s < 5 ? 1 : s < 6 ? mix(1, 0.048, span(f, 0.5, 0.85)) : mix(0.048, 0.608, span(f, 0.08, 0.5));
    const wide = st.vw >= 768 && st.vw / st.vh > 1.05;
    const shift: [number, number] = centred ? [0, 0] : wide ? [k >= 5 ? 0.3 : k >= 3 ? 0.26 : 0.16, 0] : [0, -0.2];
    const near = span(level, 1.6, 2.6) * (1 - span(morph, 0, 0.25));
    return {
      pose: near > 0 ? fit(pose(k, move), st.vw / st.vh, shift[0], centred ? [-0.62, 0.62] : wide ? [-0.04, 0.82] : [-0.76, 0.76], near) : pose(k, move),
      level,
      kind,
      morph,
      share,
      day: document.documentElement.dataset.mode === "dark" ? 0 : 1,
      // on a tall screen the lines stand where the moon hangs: it shows at the title and then steps back
      moon: centred || st.vw / st.vh > 1.05 ? 1 : 1 - 0.85 * span(s, 0.15, 0.7),
      shift,
      time: performance.now() / 1000,
    };
  };

  // ───────── the tally ─────────
  const num = hud.querySelector<HTMLElement>("[data-num]")!, unit = hud.querySelector<HTMLElement>("[data-unit]")!, sub = hud.querySelector<HTMLElement>("[data-sub]")!;
  const words = JSON.parse(hud.dataset.words!) as Record<"cells" | "old" | "desks" | "y1977" | "y2024", [string, string]>;
  const tags = Array.from(root.querySelectorAll<HTMLElement>("[data-tag]"));
  let told = "";
  const people = (n: number) => {
    const zh = root.dataset.lang === "zh";
    if (zh) return n >= 1e6 ? `${Math.round(n / 1e4)} 万人` : n >= 1e4 ? `${(n / 1e4).toFixed(n % 1e4 ? 1 : 0)} 万人` : `${n.toLocaleString("en-US")} 人`;
    return n >= 1e6 ? `${(n / 1e6).toFixed(1)} million people` : `${n.toLocaleString("en-US")} people`;
  };
  let lastLevel = -1, lit: number = CELLS;
  const count = (level: number) => {
    if (Math.abs(level - lastLevel) < 0.004) return lit;
    lastLevel = level;
    let n = 0;
    for (let i = 0; i < CELLS; i++) n += burning(at.stage[i], at.rnd[i], level) ? 1 : 0;
    return (lit = n);
  };
  const tally = (k: Look, s: number) => {
    let number: string, label: [string, string];
    if (k.morph < 0.5) {
      const n = count(k.level);
      number = n.toLocaleString("en-US");
      label = k.level < 0.05 ? words.cells : [words.old[0], words.old[1].replace("{p}", people(n * 100))];
    } else if (s < 6 && k.share > 0.99) {
      number = CELLS.toLocaleString("en-US");
      label = words.desks;
    } else if (s >= 6 && k.share > 0.049) {
      // another measure with another base: say its own figure at once, so that no number in between reads as one
      number = "60.8%";
      label = words.y2024;
    } else {
      number = `${(Math.round(k.share * 1000) / 10).toFixed(1)}%`;
      label = words.y1977;
    }
    const key = number + label.join("");
    if (key === told) return;
    told = key;
    num.textContent = number;
    unit.textContent = label[0];
    sub.textContent = label[1];
  };

  const colours = () => {
    lastLevel = -1;
    told = "";
  };
  let warmed = false;
  const draw = (s: number, st: Stage, centred = false) => {
    if (st.vw < 200) return;
    const k = look(s, st, centred);
    if (warmed) hall.draw(k);
    else (warmed = true), hall.warm(k);
    tally(k, s);
    root.toggleAttribute("data-late", s >= 5);
    // the names of the three, once their lamps have taken their colours
    const on = k.morph < 0.05 && k.kind > 0.02;
    at.three.forEach((i, j) => {
      const el = tags[j];
      if (!el) return;
      const p = on ? hall.screen(i) : null;
      el.style.opacity = p ? String(k.kind * (1 - k.morph * 20)) : "0";
      if (p) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    });
    root.dataset.ready = "";
  };

  // still pictures for readers without motion or WebGL (tools/keju/stills.py): drawn on demand, with no scroll loop
  if (location.search.includes("still")) {
    const box = root.querySelector<HTMLElement>("[data-stage]")!;
    const st = { vw: box.clientWidth, vh: box.clientHeight, fine: 1 } as Stage;
    hall.size(st.vw, st.vh, devicePixelRatio);
    (window as unknown as { __keju: (s: number, centred?: boolean) => void }).__keju = (s, centred) => (colours(), draw(s, st, centred));
    return;
  }

  runOpening(root, {
    lens: LENS,
    lag: 0.22,
    size: ({ vw, vh, fine }) => hall.size(vw, vh, Math.min(devicePixelRatio || 1, 1.6) * fine),
    recolour: colours,
    draw: (s, st) => draw(s, st),
  });

}
