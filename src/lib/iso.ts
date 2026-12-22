/**
 * Small models of the city's edge for the cooling study's plates (components/heat/IsoTiles.astro):
 * the opening's measured ground (scripts/heatfield.ts) in little, one block to a cell, each as high
 * and as warm as its place. Schematic: the numbers only have to look right beside each other.
 */
import { heatColor } from "./heat-scale";

export type Scene = "patch" | "around" | "now" | "moved" | "gross" | "net";
interface Cell {
  i: number;
  j: number;
  /** degrees against farmland */
  t: number;
  city: boolean;
  farm: boolean;
  /** drawn in full, or stepped back so that the eye goes elsewhere */
  on: boolean;
}
export interface Block {
  top: string;
  left: string;
  right: string;
  fill: [string, string, string];
  farm: boolean;
  on: boolean;
  /** trees and a house, already placed on the top */
  trees: { x: number; y: number }[];
  house: { top: string; left: string; right: string } | null;
}

const A = 11, B = 6.2, H = 7.4;
const noise = (i: number, j: number) => {
  const s = Math.sin(i * 41.3 + j * 289.1) * 43758.5453;
  return s - Math.floor(s) - 0.5;
};
const shade = (c: string, k: number) => {
  const [r, g, b] = (c.match(/\d+/g) as string[]).map((v) => Number(v) / 255);
  // the colour deepens on itself, as the opening's tiles do
  const f = (v: number) => Math.round(255 * (v * v * 0.66 * (1 - k) + v * k));
  return `rgb(${f(r)} ${f(g)} ${f(b)})`;
};

function cells(scene: Scene, N: number): Cell[] {
  // the city lies at the back, its fields in front; how deep a place is inside the city, in cells
  const deep = (i: number, j: number) => (N * 0.86 - (i + j * 1.08) + 0.9 * Math.sin(i * 1.7) * 0.5) / 1.5;
  const one = scene === "patch" || scene === "around";
  const mid = N / 2 + 0.2;
  const was = [[mid - 2.2, mid + 2.2], [mid + 1.9, mid - 1.9]], then = [[1.7, 4.2], [4.5, 1.5]];
  const near = (list: number[][], i: number, j: number) => list.some(([x, y]) => Math.abs(i + 0.5 - x) < 1.05 && Math.abs(j + 0.5 - y) < 1.05);
  const far = (list: number[][], i: number, j: number) => Math.min(...list.map(([x, y]) => Math.hypot(i + 0.5 - x, j + 0.5 - y)));
  const out: Cell[] = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const d = deep(i, j), inCity = d > 0;
      const strip = !inCity && d > -1.25;
      let farm = false, t = inCity ? 2.6 + 3.4 * Math.min(1, d / 2.8) + 1.1 * noise(i, j) : 0.1 + 0.9 * noise(i, j), on = true;
      if (one) {
        const c = [[mid + 0.8, mid + 0.8]], r = Math.max(Math.abs(i + 0.5 - c[0][0]), Math.abs(j + 0.5 - c[0][1]));
        farm = r < 1.55;
        const reach = far(c, i, j);
        if (!farm) t -= Math.max(0, 1 - (reach - 1.4) / 3.6) * 2.6;
        else t = 0.5;
        on = scene === "patch" ? farm : !farm && reach < 4.9;
      } else if (scene === "now" || scene === "moved") {
        const at = scene === "now" ? was : then;
        farm = near(at, i, j);
        if (farm) t = 0.6;
        else t -= Math.max(0, 1 - (far(at, i, j) - 1) / 2.4) * (scene === "now" ? 1.6 : 3.6);
      } else {
        farm = strip;
        if (farm) t = 0.6;
        // counted alone the new farms cool the blocks beside them; the fields' own cooling gone, those blocks end up hotter
        else if (inCity) t += Math.max(0, 1 - d / 1.7) * (scene === "gross" ? -3 : 2.2);
        on = scene === "gross" ? farm || (inCity && d < 1.5) : true;
      }
      out.push({ i, j, t, city: inCity && !farm, farm, on });
    }
  return out.sort((a, b) => a.i + a.j - b.i - b.j);
}

export function blocks(scene: Scene, N = 10): { w: number; h: number; blocks: Block[]; /** where a word about the scene points */ farm: { x: number; y: number } } {
  const up = (t: number) => Math.max(1, (t + 3.4)) * H * 0.72;
  const lift = up(6.6) + 8, ox = N * A + 1;
  const P = (i: number, j: number, h: number) => [ox + (i - j) * A, lift + (i + j) * B - h] as const;
  const poly = (...p: (readonly [number, number])[]) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
  const box = (i0: number, j0: number, i1: number, j1: number, lo: number, hi: number) => ({
    top: poly(P(i0, j0, hi), P(i1, j0, hi), P(i1, j1, hi), P(i0, j1, hi)),
    left: poly(P(i0, j1, hi), P(i1, j1, hi), P(i1, j1, lo), P(i0, j1, lo)),
    right: poly(P(i1, j0, hi), P(i1, j1, hi), P(i1, j1, lo), P(i1, j0, lo)),
  });
  let [sx, sy, n] = [0, 0, 0], beside = { x: 0, y: 0 };
  const g = 0.03;
  const list = cells(scene, N).map((c): Block => {
    const h = up(c.t), base = heatColor(c.t), k = noise(c.j + 7, c.i + 3) + 0.5;
    if (c.farm) {
      const [x, y] = P(c.i + 0.5, c.j + 0.5, h);
      [sx, sy, n] = [sx + x, sy + y, n + 1];
    }
    // a street just behind the farm, for the word about what lies round it
    if (c.i === Math.floor(N / 2) - 1 && c.j === c.i) [beside.x, beside.y] = P(c.i + 0.5, c.j + 0.5, h);
    const q = 0.17 + 0.09 * k;
    return {
      ...box(c.i + g, c.j + g, c.i + 1 - g, c.j + 1 - g, 0, h),
      fill: c.farm ? ["rgb(136 170 112)", shade(base, 0.35), shade(base, 0.72)] : [base, shade(base, 0.35), shade(base, 0.72)],
      farm: c.farm,
      on: c.on,
      trees: c.farm ? [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]].map(([u, v]) => ({ x: P(c.i + u, c.j + v, h)[0], y: P(c.i + u, c.j + v, h)[1] - 2.2 })) : [],
      house: c.city && k > 0.3 && !(scene === "around" && c.i === c.j && c.i === Math.floor(N / 2) - 1) ? box(c.i + q, c.j + q, c.i + 1 - q, c.j + 1 - q, h, h + 5 + 11 * k * k) : null,
    };
  });
  return { w: 2 * N * A + 2, h: lift + 2 * N * B + 1, blocks: list, farm: scene === "around" ? beside : { x: sx / n, y: sy / n } };
}
