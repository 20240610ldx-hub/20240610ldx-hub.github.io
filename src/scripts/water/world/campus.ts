/** The path-traced sets (tools/water/film/): the desert campus, the dam in its canyon. The frames are moved in the
 *  browser; vapour, dust, spray, snow, the lake's evaporation and the thin steel are drawn live on top of them. */
import { Renderer, World, type Look, type Puff, type PuffBatch } from "../engine";
import { PlateStage, type PlateDoc } from "../plates";
import { rng, type V3 } from "../geo";
import type { Scene, State } from "./kit";

const WIND: V3 = [0.55, 0, -0.22];

interface Air { sun: V3; sunCol: V3; sky: V3; gnd: V3; fog: V3; fogP: [number, number, number, number]; dusk: number }
const DESERT: Air = { sun: [-0.866, 0.19, -0.46], sunCol: [0.62, 0.46, 0.3], sky: [0.36, 0.45, 0.62], gnd: [0.3, 0.22, 0.15], fog: [0.74, 0.62, 0.5], fogP: [0.00022, 0.004, 0, 0.6], dusk: 0.86 };
const CANYON: Air = { sun: [-0.405, 0.454, 0.794], sunCol: [0.66, 0.54, 0.4], sky: [0.36, 0.47, 0.66], gnd: [0.3, 0.22, 0.17], fog: [0.72, 0.66, 0.6], fogP: [0.00018, 0.004, 0, 0.5], dusk: 0.86 };

const YARD: Air = { sun: [-0.945, 0.225, 0.236], sunCol: [0.62, 0.48, 0.32], sky: [0.36, 0.46, 0.64], gnd: [0.3, 0.23, 0.17], fog: [0.73, 0.64, 0.55], fogP: [0.00022, 0.004, 0, 0.5], dusk: 0.84 };
const INDOOR: Air = { sun: [0, 1, 0.01], sunCol: [0.3, 0.3, 0.32], sky: [0.25, 0.27, 0.3], gnd: [0.18, 0.18, 0.2], fog: [0.04, 0.05, 0.07], fogP: [0, 0, 0, 0], dusk: 0.12 };

const look = (a: Air) => (night: boolean): Look => ({
  sun: a.sun,
  sunCol: night ? [0.16, 0.14, 0.2] : a.sunCol,
  sky: night ? [0.12, 0.18, 0.34] : a.sky,
  gnd: night ? [0.06, 0.06, 0.08] : a.gnd,
  fog: night ? [0.1, 0.13, 0.22] : a.fog,
  fogP: a.fogP, stars: 0, clouds: 0, dark: night ? 1 : 0, box: 0,
  exposure: 1, glow: 0, thresh: 9, ao: [0, 1], vignette: 0.2, rays: 0, lift: [0, 0, 0], gain: [1, 1, 1], sat: 1, contrast: 1,
});

// ------------------------------------------------ what stands in the air
function steam(e: NonNullable<PlateDoc["emitters"]>, R: () => number, each = 20): Puff[] {
  const list: Puff[] = [];
  for (const [x, y, z] of e.steam)
    for (let i = 0; i < each; i++) {
      const H = 17 + R() * 12, a: V3 = [x + (R() - 0.5) * 3.6, y, z + (R() - 0.5) * 3.6];
      list.push({ kind: 0, a, c: [a[0] + WIND[0] * H * 0.8, a[1] + H, a[2] + WIND[2] * H * 0.8], b: [a[0] + WIND[0] * 16, a[1], a[2] + WIND[2] * 16], col: [1.36, 1.34, 1.32], phase: R(), size: 2.1 + R() * 1.1, speed: 0.085 + R() * 0.035 });
    }
  for (const [x, y, z] of e.stack)
    for (let i = 0; i < 70; i++) {
      const H = 230 + R() * 90, a: V3 = [x + (R() - 0.5) * 26, y, z + (R() - 0.5) * 26];
      list.push({ kind: 0, a, c: [a[0] + WIND[0] * H * 0.6, a[1] + H, a[2] + WIND[2] * H * 0.6], b: [a[0] + WIND[0] * 190, a[1], a[2] + WIND[2] * 190], col: [1.4, 1.37, 1.34], phase: R(), size: 17 + R() * 9, speed: 0.022 + R() * 0.008 });
    }
  return list;
}

function campusAir(r: Renderer, w: World, doc: PlateDoc) {
  const e = doc.emitters;
  if (!e) return;
  const R = rng(91), dust: Puff[] = [];
  for (const [x, y, z, k] of e.devil)
    for (let i = 0; i < 150; i++)
      dust.push({ kind: 3, a: [x, y + 1, z], b: [x, y, z], c: [x, 120 * k, z], col: [0.82, 0.62, 0.42], phase: R(), size: 4.2 * k * (0.6 + R() * 0.8), speed: 0.07 + R() * 0.05 });
  // sand lifting off the ground where the camera walks under the wires
  for (let i = 0; i < 90; i++) {
    const a: V3 = [-360 + R() * 100, 0.3 + R() * 1.4, -30 + R() * 160];
    dust.push({ kind: 0, a, b: a, c: [a[0] + WIND[0] * 46, a[1] + R() * 1.6, a[2] + WIND[2] * 46], col: [0.86, 0.68, 0.47], phase: R(), size: 1.0 + R() * 1.6, speed: 0.1 + R() * 0.09 });
  }
  r.puffs(w, steam(e, R), "steam").amount = 0.9;
  r.puffs(w, dust, "dust").amount = 0.42;
}

/** the dam: spray at the foot of the spillway, and the lake's evaporation in ten lots, to be charged to power or not */
function canyonAir(r: Renderer, w: World, doc: PlateDoc) {
  const e = doc.emitters as (PlateDoc["emitters"] & { spray?: number[][]; lake?: number[][] }) | undefined;
  if (!e) return;
  const R = rng(17), spray: Puff[] = [];
  for (const [x, y, z] of e.spray ?? [])
    for (let i = 0; i < 46; i++) {
      const a: V3 = [x + (R() - 0.5) * 7, y, z + (R() - 0.5) * 6];
      spray.push({ kind: 0, a, b: [a[0] + (R() - 0.5) * 8, y, a[2] + 16 * R()], c: [a[0] + (R() - 0.5) * 12, y + 9 + R() * 22, a[2] + 6 + R() * 26], col: [0.95, 0.97, 0.98], phase: R(), size: 2.6 + R() * 2.6, speed: 0.16 + R() * 0.14 });
    }
  r.puffs(w, spray, "spray").amount = 0.8;
  const lake = e.lake ?? [];
  w.parts.lots = Array.from({ length: 10 }, (_, k) => {
    const mine = lake.filter((_, i) => i % 10 === k);
    const make = (col: V3, name: string): PuffBatch => {
      const list: Puff[] = [];
      for (const [x, y, z] of mine)
        for (let i = 0; i < 3; i++) {
          const a: V3 = [x + (R() - 0.5) * 16, y + 0.5, z + (R() - 0.5) * 16], H = 26 + R() * 34;
          list.push({ kind: 0, a, b: a, c: [a[0] + (R() - 0.5) * 10, a[1] + H, a[2] + (R() - 0.5) * 10], col, phase: R(), size: 3.4 + R() * 3.2, speed: 0.05 + R() * 0.04 });
        }
      return r.puffs(w, list, name);
    };
    return { power: make([1.0, 0.66, 0.2], "lot-power"), other: make([0.92, 0.95, 0.98], "lot-other") };
  });
  for (const l of w.parts.lots as { power: PuffBatch; other: PuffBatch }[]) l.power.amount = l.other.amount = 0;
}

/** bright dashes running along a route of pipe, at so many metres a second */
function runs(list: Puff[], pts: V3[], col: V3, gap: number, speed: number, size: number, R: () => number) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], c = pts[i];
    const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const mid: V3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
    const n = Math.max(1, Math.round(L / gap));
    for (let k = 0; k < n; k++) list.push({ kind: 1, a, b: mid, c, col, phase: (k + R() * 0.25) / n, size, speed: speed / L });
  }
}
const COLD: V3 = [0.42, 0.78, 1.0], WARM: V3 = [1.0, 0.5, 0.3], MAIN: V3 = [0.72, 0.95, 1.0], LET: V3 = [1.0, 0.82, 0.52];

/** inside the hall: cold water running to the racks under the pipes' bellies, warm water running back to the unit */
function roomFlow(r: Renderer, w: World) {
  const R = rng(5), list: Puff[] = [];
  for (const s of [-1, 1]) {
    runs(list, [[s * 0.84, 2.188, -32.9], [s * 0.84, 2.188, -2.8]], COLD, 2.4, 2.2, 0.014, R);
    runs(list, [[s * 0.66, 2.188, -2.8], [s * 0.66, 2.188, -32.9]], WARM, 2.4, 2.2, 0.014, R);
  }
  r.puffs(w, list, "flow");
}

/** outside: in through the intake meter, round through the towers, up as vapour, and a little out through the drain */
function yardAir(r: Renderer, w: World, doc: PlateDoc) {
  const R = rng(23), X = 70, list: Puff[] = [];
  runs(list, [[X - 22, 0.965, 6], [X - 1.6, 0.965, 6], [X - 1.6, 0.965, -3]], MAIN, 2.2, 1.6, 0.04, R);
  runs(list, [[X + 6, 0.7, 0.9], [X + 6, 0.7, 9.4], [X - 3.4, 0.7, 9.4]], LET, 3.4, 0.7, 0.028, R);
  for (const cx of [X + 3, X + 13.4]) {
    runs(list, [[cx - 3, 3.71, -13.6], [cx - 3, 3.71, -9.6]], WARM, 1.6, 2.0, 0.05, R);
    runs(list, [[cx + 2.4, 0.945, 2.4], [cx - 6.6, 0.945, 2.4], [cx - 6.6, 0.945, -13.6]], COLD, 2.6, 2.0, 0.055, R);
  }
  r.puffs(w, list, "flow");
  if (doc.emitters) r.puffs(w, steam(doc.emitters, rng(91), 64), "steam").amount = 1.0;
}

// ------------------------------------------------ a set
interface Options { set: string; air: Air; /** where the camera starts to see, in metres: close indoors, where a roof passes overhead */ near?: number; marks?: Record<string, V3>; dress(r: Renderer, w: World, doc: PlateDoc): void; after?(w: World, p: number, s: State): void }

function plate(id: string, o: Options): Scene {
  let wide: PlateStage | null = null, tall: PlateStage | null = null, now: PlateStage, world: World, renderer: Renderer;
  let dressed = false;
  const stage = (isTall: boolean) => {
    const make = () => {
      const s: PlateStage = new PlateStage(renderer, o.set, id, isTall, () => {
        if (!dressed && s.doc) {
          dressed = true;
          const doc = s.doc as PlateDoc & { marks?: Record<string, V3> };
          if (doc.marks) world.marks = { ...doc.marks, ...world.marks };
          if (doc.lines) renderer.lines(world, doc.lines);
          o.dress(renderer, world, doc);
        }
        window.dispatchEvent(new Event("water:kick"));
      });
      return s;
    };
    return isTall ? (tall ??= make()) : (wide ??= make());
  };
  return {
    id,
    world: `plate:${id}`,
    wipe: 0,
    build(r) {
      renderer = r;
      world = new World();
      world.marks = { ...(o.marks ?? {}) };
      world.psoft = 6;
      now = world.plate = stage(matchMedia("(max-aspect-ratio: 9/10)").matches);
      return world;
    },
    look: look(o.air),
    cam(p, aspect, _s, t) {
      const want = aspect < 0.9;
      if (want !== now.tall) now = world.plate = stage(want);
      const c = now.camera(p, aspect, t);
      return { ...c, near: o.near ?? 1, far: 20000, ox: 0, oy: 0, focus: 0, blur: 0 };
    },
    tick(_r, w, p, _t, s) {
      const st = w.plate!;
      st.p = p;
      w.dusk = s.night ? o.air.dusk : 0;
      st.want(p);
      o.after?.(w, p, s);
    },
  };
}

const campus = (id: string, marks: Record<string, V3>) => plate(id, { set: "campus", air: DESERT, marks, dress: campusAir });

export const meter: Scene = { ...campus("meter", { substation: [-121, 12, 75], halls: [0, 20, -152], cooling: [80, 14, 54] }), wipe: 1, focus: { mark: "cooling", of: "from" }, edge: [1.6, 1.1, 0.5] };
export const onsite: Scene = { ...campus("onsite", { cooling: [80, 14, 54] }), wipe: 3, edge: [2.0, 1.3, 0.35] };
export const grid: Scene = { ...campus("grid", { line: [-262, 40, 40], station: [-910, 150, -1440], turbine: [-705, 40, -1316] }), wipe: 8, edge: [0.5, 1.6, 2.2] };
export const dry: Scene = { ...campus("dry", { desert: [0, 18, -80], dry: [20, 17, -152] }), wipe: 6, edge: [0.9, 1.3, 2.0] };

export const room: Scene = {
  ...plate("room", { set: "hall", air: INDOOR, near: 0.1, dress: roomFlow, marks: { rack: [1.0, 1.4, -9], loop: [0.84, 2.22, -13], return: [-0.66, 2.22, -12], unit: [0, 1.9, -37.4], pumps: [-1.85, 0.7, -37.3] } }),
  wipe: 1,
  focus: { mark: "unit", of: "from" },
  edge: [0.5, 1.2, 2.4],
};
export const yard: Scene = { ...plate("yard", { set: "hall", air: YARD, dress: yardAir, marks: { intake: [62, 1.55, 6], drain: [71.2, 1.4, 9.4], plume: [73, 10.4, -4], towers: [78, 7, -4] } }), wipe: 3, edge: [2.0, 1.3, 0.35] };

export const dam: Scene = {
  ...plate("dam", {
    set: "canyon", air: CANYON, dress: canyonAir,
    after(w, p, s) {
      const x = Math.min(1, Math.max(0, (p - 0.6) / 0.2)), show = x * x * (3 - 2 * x);
      const share = [1, 0.23, 0][s.rule];
      w.paint = [share, show, 24, 0];
      (w.parts.lots as { power: PuffBatch; other: PuffBatch }[] | undefined)?.forEach((lot, i) => {
        const charged = (i + 0.5) / 10 < share;
        lot.power.visible = charged;
        lot.other.visible = !charged;
        lot.power.amount = lot.other.amount = show * 0.5;
      });
    },
  }),
  wipe: 7,
  edge: [1.2, 1.9, 2.4],
};
