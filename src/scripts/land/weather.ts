/**
 * The weather in the landscape. It is fair for a while, then something comes: which, and when, is left to chance, but
 * each season has its own. A shower in summer keeps to the west and leaves a rainbow; a storm brings its clouds with it.
 * What is in the air at all times is here too: petals, fireflies, leaves, snow. Lengths are points.
 */
import { INK } from "./sprites";
import { HIGH, STEP } from "./strokes";

export type Sky = "fair" | "rain" | "shower" | "bow" | "storm" | "mist" | "wind" | "snow";
/** what may come in each season, and how often */
const CHANCE: [Sky, number][][] = [
  [["rain", 4], ["mist", 3], ["wind", 3]],
  [["shower", 5], ["storm", 4], ["wind", 1]],
  [["mist", 4], ["wind", 4], ["rain", 2]],
  [["snow", 6], ["wind", 2], ["mist", 2]],
];
const LAST: Record<Sky, [number, number]> = { fair: [16, 34], rain: [16, 26], shower: [13, 18], bow: [13, 16], storm: [17, 25], mist: [22, 34], wind: [11, 18], snow: [18, 30] };
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (t: number) => t * t * (3 - 2 * t);

export interface Air {
  T: number;
  X: number;
  Y: number;
  C: number;
  /** where the water begins */
  water: number;
  hour: number;
  small: boolean;
  /** how much there is of each season */
  much: number[];
  sun: [x: number, y: number, r: number];
  /** where the page's own words stand */
  quiet: number[];
}
export interface Tools {
  stroke: (x: number, y: number, turn: number, size: number, c: string, ink: number, seed: number, whose?: number) => void;
  block: (x: number, y: number, ink: number) => void;
  hash: (i: number, j?: number) => number;
  n1: (x: number, k?: number) => number;
  /** the ink at a point */
  on: (x: number, y: number) => number;
  sky: number;
  water: number;
}

export function weather({ stroke, block, hash, n1, on, sky, water: WATER }: Tools) {
  /** what there is, how much of it, how long it has been and will be; and the lightning */
  const w = { kind: "fair" as Sky, much: 0, age: 0, long: 14 + Math.random() * 8, next: "" as Sky | "", bolt: 0, seed: 1, blow: 0, gloom: 0, clouds: 0, season: -1 };
  const is = (k: Sky) => (w.kind === k ? ease(w.much) : 0);
  return {
    now: w,
    /** something is asked for */
    call(kind: Sky) {
      [w.next, w.long] = [kind, 0];
    },
    /** `quiet`: nothing is to come now */
    pass(dt: number, season: number, hour: number, quiet: boolean) {
      w.age += dt;
      // what does not belong to the season that has come goes with the one that left
      if (w.season !== season) {
        if (w.season >= 0 && w.kind !== "fair" && !CHANCE[season].some(([k]) => k === w.kind)) w.long = Math.min(w.long, w.age);
        w.season = season;
      }
      const over = w.age > w.long || (quiet && w.kind !== "fair");
      w.much = clamp(w.much + (over ? -dt / 2.6 : dt / 3.2));
      if (over && w.much <= 0) {
        let k: Sky = w.next || "fair";
        if (!w.next && w.kind === "shower" && hour < 1.6) k = "bow";
        else if (!w.next && w.kind === "fair" && !quiet) {
          const list = CHANCE[season], sum = list.reduce((a, [, n]) => a + n, 0);
          let r = Math.random() * sum;
          k = (list.find(([, n]) => (r -= n) < 0) ?? list[0])[0];
          // a shower and its bow want the day
          if (k === "shower" && hour > 1.6) k = "storm";
        }
        const [a, b] = LAST[k];
        [w.kind, w.age, w.long, w.next, w.seed] = [k, 0, a + Math.random() * (b - a), "", Math.floor(Math.random() * 900)];
      }
      const soft = 1 - Math.exp(-dt * 1.4);
      w.blow += (is("wind") + is("storm") * 0.7 + is("snow") * 0.35 - w.blow) * soft;
      w.gloom += (is("storm") + is("rain") * 0.45 + is("snow") * 0.25 - w.gloom) * soft;
      w.clouds += (Math.max(is("storm"), is("rain") * 0.7, is("shower") * 0.55) - w.clouds) * soft;
      w.bolt -= dt;
      if (is("storm") > 0.7 && w.bolt < -2 && Math.random() < dt * 0.42) [w.bolt, w.seed] = [0.62, Math.floor(Math.random() * 900)];
    },
    /** Mist lies before the hills in long level strokes with round ends, a handful to a bank, the way it is cut in wood.
     *  The caller says whose they are */
    bars({ T, X, water, small }: Air) {
      const m = is("mist");
      if (m < 0.02) return;
      const banks = small ? 4 : 6;
      for (let i = 0; i < banks; i++) {
        // one bank to each stretch of the picture, so that they never all lie on one side
        const long = X * (small ? 0.62 : 0.36 + 0.16 * hash(i, 401)), mid = X * ((((i * 0.37 + 0.2 + (T * (i & 1 ? 1 : -1) * (0.006 + 0.005 * hash(i, 403)))) % 1.3) + 1.3) % 1.3) - X * 0.15, y0 = water + (small ? 40 : 84) - i * (small ? 22 : 25) + 2 * Math.sin(T * 0.23 + i);
        for (let k = 0; k < 6; k++) {
          const part = [0.34, 0.72, 1, 0.86, 0.52, 0.22][k] * (0.9 + 0.2 * hash(i, k + 410)), y = Math.round(y0 + k * 4), half = (long * part * ease(clamp(m * 1.5 - hash(i, k + 420) * 0.5))) / 2, cx = mid + long * 0.16 * (hash(i, k + 430) - 0.5) + 6 * Math.sin(T * 0.19 + i * 2 + k * 0.7);
          for (let j = 0; j < 3; j++) for (let x = Math.max(0, Math.round(cx - half + (j === 1 ? 0 : 1))); x < Math.min(X, cx + half - (j === 1 ? 0 : 1)); x++) block(x, y + j, INK.ground);
          for (const e of [-1, 1]) for (let n = 0; n < 3; n++) stroke(cx + e * (half + 4 + n * STEP), y + 1.5, 0, HIGH * (0.9 - n * 0.22) * m, n & 1 ? "-" : "~", INK.far, 1);
        }
      }
    },
    draw(f: Air) {
      const { T, X, Y, C, water, hour, small, much: [spring, summer, autumn, winter] } = f, { blow, clouds } = w, lean = 1 + blow * 5;
      /** light things are not seen on light paper: there they are drawn darker */
      const over = (x: number, y: number, light: number, dark: number) => (hour < 2.5 && [INK.ground, INK.disc, INK.paper, INK.wall].includes(on(x, y)) ? dark : light);
      const fall = (n: number, salt: number, speed: number, drift: number) => [((((hash(n, salt) + T * drift * (0.6 + 0.8 * hash(n, salt + 1)) + 0.02 * Math.sin(T * 0.7 + n)) % 1) + 1) % 1) * X, ((hash(n, salt + 2) + T * speed * (0.6 + 0.8 * hash(n, salt + 1))) % 1) * Y] as const;
      // ---- what the season has in the air; more of it when it blows
      const crowd = (k: number) => clamp((1 + blow * 1.6 - k * 2.6) * 6);
      for (let i = 0; i < C * 0.88 * spring; i++) {
        const [x, y] = fall(i, 201, 0.035, -0.014), k = hash(i, 77), n = crowd(hash(i, 78));
        if (n) stroke(x + blow * 14 * Math.sin(T * 2.2 + i), y, T * (0.8 + k) * lean ** 0.5 + i, (2.6 + 1.7 * k) * n, k > 0.6 ? "v" : k > 0.3 ? "'" : ",", over(x, y, INK.bloom, INK.petal), k);
      }
      for (let i = 0; i < C * 0.52 * autumn; i++) {
        const [x, y] = fall(i, 211, 0.05, -0.022), k = hash(i, 77), n = crowd(hash(i, 78));
        if (n) stroke(x + blow * 18 * Math.sin(T * 1.9 + i), y, T * (1 + k) * lean ** 0.5 + i * 2, (4.3 + 2.4 * k) * (0.7 + 0.3 * Math.sin(T * (2 + k * 2) + i)) * n, k > 0.66 ? "v" : k > 0.33 ? "^" : ",", k > 0.7 ? INK.rust : k > 0.35 ? INK.gold : INK.russet, k);
      }
      const thick = is("snow");
      for (let i = 0; i < C * (1.2 + 3.2 * thick) * winter; i++) {
        const near = hash(i, 63), [x, y] = fall(i, 221, 0.03 + 0.05 * near, -0.006), slant = thick * (y / Y) * 60 * (0.5 + near);
        stroke(((x - slant) % X + X) % X, y, 0, 0.42 + near * near * (1.05 + 0.5 * thick), "●", over(x, y, INK.snow, INK.ice), hash(i, 64));
      }
      const late = clamp((hour - 1.7) * 1.6) * summer * (1 - clouds);
      for (let i = 0; i < (small ? 16 : 34) * late; i++) {
        const k = hash(i, 77), glow = Math.max(0, Math.sin(T * (0.8 + k * 0.9) + i * 2.7)) ** 3;
        stroke((0.5 + 0.5 * hash(i, 231)) * X + 13 * Math.sin(T * 0.21 * (1 + k) + i), (0.52 + 0.44 * hash(i, 232)) * Y + 8 * Math.cos(T * 0.27 + i * 1.7), 0, 1.5 * glow, "●", INK.lamp, k);
      }

      // ---- clouds come in along the upper edge, heavy signs above and light ones below
      if (clouds > 0.02) {
        const wide = w.kind === "shower" ? 0.5 : 1.02, high = (small ? 46 : 62) * clouds;
        for (let y = 2; y < high; y += STEP)
          for (let x = 2; x < X * wide; x += STEP) {
            const edge = w.kind === "shower" ? clamp((wide - x / X) * 5) : 1, hem = high * edge * (0.42 + 0.72 * n1((x + T * 3) / 34, 3) - 0.16 * n1((x - T * 5) / 11, 4)), t = 1 - y / Math.max(1, hem);
            if (t <= 0) continue;
            const lump = n1((x + T * 3) / 13 + y * 0.31, 5) * 0.5 + t * 0.62;
            // on a phone the name stands up here
            if (lump > 0.34 && !(small && y < 30 && x < X * (0.5 + 0.06 * hash(y | 0, 9)))) stroke(x, y, 0, HIGH * clamp(t * 7), lump > 0.78 ? "#" : lump > 0.62 ? "%" : lump > 0.48 ? "=" : "~", lump > 0.62 ? INK.stroke : INK.mid, hash(x | 0, y | 0) * 0.98, sky);
          }
      }
      // ---- rain
      const storm = is("storm"), rain = Math.max(is("rain") * 0.6, is("shower") * 0.8, storm * 1.5), edge = w.kind === "shower" ? 0.44 : 1;
      if (rain > 0.01) {
        const slope = w.kind === "rain" ? 0.12 : storm ? 0.42 : 0.24, turn = w.kind === "rain" ? -0.28 : storm ? 0.02 : -0.12;
        for (let i = 0; i < C * 3 * rain; i++) {
          const u = edge < 1 ? hash(i, 241) ** 1.35 * edge + 0.05 : hash(i, 241) * 1.3, k = hash(i, 242), y = ((hash(i, 243) + T * (1.1 + 0.5 * k) * (storm ? 1.35 : 1)) % 1) * Y * 1.02, x = u * X - y * slope;
          stroke(x, y, turn, (w.kind === "rain" ? 2.4 : 3.2) + 2.6 * k, "/", y > water ? INK.stroke : INK.mid, k * 0.98);
        }
        for (let i = 0; i < C * 0.62 * rain; i++) {
          const t = (T * 1.6 + hash(i, 251)) % 1, n = Math.floor(T * 1.6 + hash(i, 251)) & 255;
          stroke(hash(i, n) * edge * X, water + 5 + hash(i + 7, n) * (Y - water - 6), 0, 5.4 * Math.sin(t * 3.14), t < 0.4 ? "." : "o", INK.wave, 1, WATER);
        }
      }
      // ---- lightning, twice in quick succession, down to the hills
      if (w.bolt > 0) {
        const on_ = w.bolt > 0.44 || (w.bolt < 0.34 && w.bolt > 0.06), ink = hour < 0.6 || hour > 1.6 ? INK.lamp : INK.paper;
        if (on_) {
          let x = X * (0.3 + 0.42 * hash(w.seed, 3)), y = 14;
          const down = water * (0.7 + 0.24 * hash(w.seed, 4)), branch = 0.4 + 0.3 * hash(w.seed, 5);
          for (let n = 0, side: [number, number] | null = null; y < down && n < 90; n++) {
            const d = hash(w.seed + n, 9) - 0.48, c = d > 0.16 ? "\\" : d < -0.16 ? "/" : "|";
            stroke(x, y, 0, HIGH * 1.35, c, ink, 1);
            stroke(x + 1.2, y, 0, HIGH * 1.35, c, ink, 1);
            x += c === "\\" ? 2.6 : c === "/" ? -2.6 : 0;
            y += 4.4;
            if (!side && y > down * branch) side = [x, y];
            if (side && side[1] < down * (branch + 0.3)) {
              const e = hash(w.seed + n, 12) > 0.35;
              stroke(side[0], side[1], 0, HIGH, e ? "\\" : "|", ink, 1);
              side = [side[0] + (e ? 2.6 : 0), side[1] + 4.2];
            }
          }
        }
      }
      // ---- the bow after a shower
      const bow = is("bow") * clamp((1.7 - hour) * 3) * clamp(w.age / 3);
      if (bow > 0.01) {
        const far = small ? 128 : 236, cx = f.sun[0] - far * (small ? 0.72 : 0.9), cy = water + 8, bands = [INK.seal, hour > 0.5 ? INK.lamp : INK.disc, INK.gold, INK.shoot, INK.mid];
        for (const [j, ink] of bands.entries())
          for (let a = 0.06, r = far - j * 4; a < 3.1; a += STEP / r) {
            const u = 1 - a / 3.1, k = hash(Math.round(a * r), j);
            if (u < bow * 1.3 && k < 0.9) stroke(cx + Math.cos(a) * r, cy - Math.sin(a) * r, 0, HIGH * 0.9 * clamp((bow * 1.3 - u) * 6), j % 2 ? "-" : "=", ink, 0.4 + 0.6 * k, sky);
          }
      }
      // ---- wind one can see: long lines in pairs that roll up at their end, as they are cut in wood
      const gust = is("wind");
      if (gust > 0.02)
        for (let i = 0; i < (small ? 3 : 6); i++) {
          const speed = 0.15 + 0.05 * hash(i, 501), at = T * speed + i * 0.41, t = at % 1.5, n = Math.floor(at / 1.5), size = (small ? 0.7 : 1) * (0.8 + 0.5 * hash(i + n * 5, 504)), long = 130 * size, y0 = Y * (0.14 + 0.13 * ((i * 5 + n * 2) % 6)) + 10 * hash(i, n + 503);
          const head = mix(-40, X * 1.3, t / 1.1), flow = (x: number) => y0 + 6 * Math.sin(x / 41 + i);
          for (const [e, share] of [[0, 1], [1, 0.62]] as const) {
            const turnAt = head - e * 26 * size, R = (9 - e * 3.4) * size, y1 = flow(turnAt) + e * 5, put = (x: number, y: number, k: number) => {
              const X_ = Math.round(x), Y_ = Math.round(y), under = on(X_, Y_ + 1), q = f.quiet;
              if (X_ > q[0] && X_ < q[2] && Y_ > q[1] && Y_ < q[3]) return;
              // white on the sun, dark on the sky, light on the land; where it crosses itself it stays as it is
              const ink = under === INK.mid || under === INK.paper ? under : under === INK.disc ? INK.paper : over(X_, Y_ + 1, INK.spark, INK.mid);
              for (let d = 0; d < (k > 0.35 ? 2 : 1); d++) block(X_, Y_ + d, ink);
            };
            for (let d = 0; d < long * share; d++) {
              const k = (1 - d / (long * share)) * gust * 1.4;
              // towards its tail the line breaks up
              if (k < 0.5 && hash(Math.floor((turnAt - d) / 6), i + e * 9) > k * 2) continue;
              put(turnAt - d, flow(turnAt - d) + e * 5, k);
            }
            for (let w = 0; w < 5.4 * gust; w += 1 / R) {
              const r = R * (1 - w / 7.4);
              put(turnAt + Math.sin(w) * r, y1 - R + Math.cos(w) * r + (R - r) * 0.2, 1 - w / 7);
            }
          }
        }
    },
  };
}
