/**
 * The stage of the urban-agriculture study (views/HeatView.astro): the place in the opening turns
 * into a camera and a state of the ground. The scroll, the lines and the controls are
 * scripts/opening.ts; the drawing is scripts/heatfield.ts.
 */
import { PINS, START, STEPS, type HeatKey } from "../data/forms/heat";
import { clamp01, cssVar, hang, runOpening, type Stage } from "./opening";
import { HeatField, type View } from "./heatfield";
import type { V3 } from "./gl";

const DIALS = ["scan", "farms", "swap", "stand", "rings", "people", "move", "convert"] as const;
const ease = (x: number) => x * x * (3 - 2 * x);
/** the view on the way between two keys: the camera swings round what it looks at, not through it */
function between(a: HeatKey, b: HeatKey, q: number): View {
  const e = ease(q);
  const at = a.at.map((x, i) => x + (b.at[i] - x) * e) as V3;
  const polar = (k: HeatKey) => {
    const d = k.eye.map((x, i) => x - k.at[i]);
    return [Math.log(Math.hypot(d[0], d[1], d[2])), Math.atan2(d[1], Math.hypot(d[0], d[2])), Math.atan2(d[0], d[2])];
  };
  const p = polar(a), r = polar(b), [l, up, round] = p.map((x, i) => x + (r[i] - x) * e);
  const R = Math.exp(l);
  const eye: V3 = [at[0] + R * Math.cos(up) * Math.sin(round), at[1] + R * Math.sin(up), at[2] + R * Math.cos(up) * Math.cos(round)];
  const v = { eye, at } as View;
  for (const n of DIALS) v[n] = (a[n] ?? 0) + ((b[n] ?? 0) - (a[n] ?? 0)) * (n === "scan" ? q : e);
  return v;
}

export async function initHeat(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("canvas");
  const pins = Array.from(root.querySelectorAll<HTMLElement>("[data-pin]"));
  if (!canvas) return;
  const colours = () => Object.fromEntries(["paper", "ink", "sky", "leaf", "straw"].map((n) => [n, cssVar(root, `--ground-${n}`)]));
  let field: HeatField | null = null;
  try {
    field = await HeatField.make(canvas, colours);
  } catch (e) {
    console.error(e);
  }
  if (!field) {
    root.dataset.flat = "";
    return;
  }
  const F = field, keys: HeatKey[] = [START, ...STEPS.map((s) => s.key)];
  let lastAt = -1, idle = 0;
  let fine = 1;
  const draw = (at: number, { vw, vh, still, slow, fine: now }: Stage, dt: number) => {
    if (root.getBoundingClientRect().bottom < 0) return;
    const i = Math.min(keys.length - 2, Math.floor(at)), f = at - i;
    // the scan has a step nearly to itself; elsewhere the camera travels first and then holds
    const q = clamp01(f / (i === 0 ? 0.86 : 0.62));
    const v = between(keys[i], keys[i + 1], q);
    // only the rings move by themselves
    const alive = v.rings > 0.01 && !still && !slow;
    idle += dt;
    if (at === lastAt && now === fine && idle < 0.03) return alive;
    fine = now;
    if (alive) F.time += idle;
    [lastAt, idle] = [at, 0];
    const wide = vw / vh > 1.05;
    F.night = document.documentElement.dataset.mode === "dark" ? 1 : 0;
    if (!wide) v.eye = v.eye.map((x, k) => v.at[k] + (x - v.at[k]) * 1.45) as V3;
    root.style.setProperty("--measured", clamp01(v.scan * 1.4 - 0.2).toFixed(3));
    F.draw(v, wide ? [0.34, -0.03] : [0, -0.36], wide ? 0.6 : 0.8);
    for (const el of pins) {
      const p = PINS[Number(el.dataset.pin)];
      const s = p.wide && !wide ? null : F.project(p.at[0], p.at[1], p.up ?? 0);
      hang(el, s, Math.min(clamp01((at - p.from) / 0.12), 1 - clamp01((at - p.to) / 0.1)), vw);
    }
    return alive;
  };
  const S = runOpening(root, {
    lens: STEPS.map((s) => s.len),
    size: ({ vw, vh, fine }) => F.size(vw, vh, Math.min(devicePixelRatio || 1, 1.75) * fine),
    recolour: () => {
      F.recolour();
      lastAt = -1;
    },
    draw,
  });
  void F.ready.then(() => {
    root.dataset.ready = "";
    lastAt = -1;
    S?.kick();
  });
}
