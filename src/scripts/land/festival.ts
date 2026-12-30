/**
 * What is kept in the landscape, one thing for each day: fireworks that end in the number of the year, lanterns under
 * the bridge, lamps let go into the sky, two dragon boats, magpies that make a bridge over the moon, and a moon larger
 * than on other nights with a hare on it. All of it is strokes and points like the rest (stage.ts).
 */
import { OPEN } from "./brush";
import { fine, INK, LETTER, type Sprite } from "./sprites";
import { HIGH } from "./strokes";

const art = (s: string): Sprite => s.replace(/^\n|\n\s*$/g, "").split("\n");
/** in a lantern the light is above, and below it a tassel */
const LANTERN = art(`
   k
  lll
 rrrrr
rrlrrrr
rrlrrrr
rrlrrrr
 rrrrr
  lll
   l
   l`);
const LANTERN_SMALL = art(`
 k
lll
rrr
rrr
 l`);
const HEAD = fine(art(`
  l  l
  ll ll
 rrrrrr
rrrirrrrr
rrrrrrrrrr
 rrrrpppp
 rrrr
  rrrr`)), TAIL = fine(art(`
l
ll  l
 rl ll
 rrlrl
  rrrr
   rrrr`));
/** the hare in the moon, at its mortar */
const HARE = fine(fine(art(`
      kk  kk
      kk  kk
      kk kkk
      kk kk
      kkkkk
     kkkkkkk
     kkkkkkkk
     kkkkkkkk     k
      kkkkkk      k
      kkkkkkk     k
     kkkkkkkkkkkkkk
    kkkkkkkkkkkkkkk
    kkkkkkkkk     k
   kkkkkkkkk      k
   kkkkkkkkk    k k k
   kkkkkkkkkk   kkkkk
 kkkkkkkkkkkk    kkk
kkkkkkkkkkkkk    kkk
 kkkkkkkkkkkkk  kkkkk`)));
const HARE_W = Math.max(...HARE.map((r) => r.length));
/** whether a point of the moon, -1 … 1 from its middle, is in shade on the night of the hare */
export const hare = (u: number, v: number) => {
  const x = Math.floor(((u + 0.44) / 0.88) * HARE_W), y = Math.floor(((v + 0.4) / 0.78) * HARE.length);
  return (HARE[y]?.[x] ?? " ") === "k";
};

/** a word as dots: `n` of them to its height, its middle at 0 */
const words = new Map<string, [number, number][]>();
function figure(word: string, n: number) {
  const key = word + n, had = words.get(key);
  if (had) return had;
  const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!, out: [number, number][] = [];
  [c.width, c.height] = [n * word.length * 2, Math.ceil(n * 1.6)];
  g.font = `${word.length > 1 && n > 17 ? 900 : 700} ${n * 1.32}px "Noto Sans SC", "Microsoft YaHei", "PingFang SC", Arial, sans-serif`;
  [g.textAlign, g.textBaseline] = ["center", "middle"];
  g.fillText(word, c.width / 2, c.height / 2);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > (word.length > 1 ? 120 : 145)) out.push([x - c.width / 2 + 0.5, y - c.height / 2 + 0.5]);
  words.set(key, out);
  return out;
}

export interface Tools {
  stroke: (x: number, y: number, turn: number, size: number, c: string, ink: number, seed: number, whose?: number) => void;
  block: (x: number, y: number, ink: number) => void;
  stamp: (g: Sprite, x: number, y: number, inks?: Record<string, number>) => void;
  hash: (i: number, j?: number) => number;
  /** whose the sky is, and the water */
  sky: number;
  water: number;
}
/** where things are, in points */
export interface Frame {
  T: number;
  /** since when it has been kept, in seconds, and how much of it is there */
  age: number;
  much: number;
  /** how dark it is, 0 … 1 */
  dark: number;
  X: number;
  Y: number;
  water: number;
  small: boolean;
  /** where the page's own words stand */
  quiet: number[];
  moon: [x: number, y: number, r: number];
}
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (t: number) => t * t * (3 - 2 * t);

export function festival({ stroke, block, stamp, hash, sky, water }: Tools) {
  /** when the n-th rocket goes up: a volley to begin with, then one after the other, now and then three at once */
  const lit = (n: number) => (n < 10 ? n * 0.26 : 2.6 + (n - 10 - (n % 5 === 3 ? 0.8 : n % 5 === 4 ? 1.6 : 0)) * 0.74 + hash(n, 5) * 0.3);
  const ROUND = 20, SPELL = 13, UP = 0.85, LIFE = 3.6;
  /** rockets, and in every round one that leaves a word behind: a year over the bridge, a sign in the dark of the moon */
  const fireworks = (f: Frame, word: string) => {
    const inks = f.dark > 0.5 ? [INK.seal, INK.lamp, INK.bloom, INK.seal, INK.ice] : [INK.seal, INK.rust, INK.gold, INK.petal, INK.seal], big = f.small ? 0.6 : 1, inMoon = word.length === 1, [mx, my, mr] = f.moon;
    for (let n = Math.max(0, Math.floor((f.age - 12) / 0.74)); n < 10 || lit(n) - 1 < f.age; n++) {
      const spells = n % ROUND === SPELL, a = f.age - lit(n), round = n % ROUND;
      // beside a word there are none
      if (a < 0 || (!spells && (a > UP + LIFE || (round > SPELL - 4 && round < SPELL + 6)))) continue;
      // two in three stand free in the sky on the left and right of the moon
      const u = hash(n, 1), x = spells ? (inMoon ? mx - mr * 0.1 : f.small ? Math.max(mx - mr * 0.3, f.X * 0.3) : f.X * 0.235) : f.X * (f.small ? 0.1 + 0.8 * u : 0.4 + 0.54 * u), y = spells ? (inMoon || f.small ? my : f.Y * 0.475) : f.water * (f.small ? 0.5 + 0.28 * hash(n, 2) : 0.16 + 0.4 * hash(n, 2));
      const main = inks[Math.floor(hash(n, 3) * inks.length)], other = inks[Math.floor(hash(n, 4) * inks.length)];
      if (a < UP) {
        const t = 1 - (1 - a / UP) ** 2, h = f.water - 14 + (y - f.water + 14) * t;
        for (let i = 0; i < 11; i++) stroke(x + Math.sin(i + a * 9) * 0.6, h + i * 3.2, 0, (i ? 4.6 : 6) * (1 - i / 12) * f.much, i ? (i & 1 ? "'" : "|") : "*", i ? INK.gold : main, 1, OPEN);
        continue;
      }
      const b = a - UP;
      if (spells) {
        const tall = inMoon ? 26 : f.small ? 17 : 19, apart = inMoon ? (mr * 1.28) / tall : f.small ? 2.1 : 2.6, away = clamp((b - 5) / 1.6);
        if (away >= 1) continue;
        for (const [i, [u, v]] of figure(word, tall).entries()) {
          const k = hash(i, n), t = 1 - (1 - clamp(b / (0.75 + k * 0.35))) ** 3, fall = away * away;
          stroke(x + u * apart * t + (k - 0.5) * 26 * fall, y + v * apart * t + fall * (18 + 40 * k), 0, apart * ((inMoon ? 0.37 : 0.41) + 0.06 * Math.sin(f.T * 6 + i)) * (1 - away) * f.much, "●", inMoon ? (k > 0.86 ? INK.paper : INK.lamp) : k > 0.8 ? INK.seal : INK.lamp, k, OPEN);
        }
        continue;
      }
      // three kinds: a chrysanthemum of long rays, a ball of stars within a ring, and a willow that hangs down
      const t = b / LIFE, kind = hash(n, 6), size = (54 + 38 * hash(n, 7)) * big * (n < 10 ? 0.9 : 1), open = (q: number) => 1 - Math.exp(-5.2 * q), fade = clamp((1 - t) * 2);
      const spark = (w: number, r: number, drop: number, c: string, ink: number, high: number, k: number) => high > 0.8 && stroke(x + Math.cos(w) * r, y + Math.sin(w) * r * 0.95 + drop, 0, high * f.much, c, ink, k, OPEN);
      if (kind < 0.42) {
        const rays = Math.round(30 * (0.55 + 0.45 * big));
        for (let i = 0; i < rays; i++)
          for (let j = 0; j < 9; j++) {
            const k = hash(i, n), q = Math.max(0, t - j * 0.018 - 0.05 * t * j), r = size * open(q) * (i & 1 ? 1 : 0.74);
            // their inner ends go out first
            if (j > 9 * (1.25 - t * 1.2)) continue;
            spark(((i + k * 0.3) / rays) * 6.2832, r, 20 * q * q * big, j ? (j < 3 ? "+" : "·") : t < 0.5 ? "*" : "+", j < 1 ? INK.paper : j < 6 ? main : INK.lamp, HIGH * (j ? 1.12 - j * 0.07 : 1.35) * (0.35 + 0.65 * fade) * (fade < 0.1 ? 0 : 1), k);
          }
      } else if (kind < 0.74) {
        for (const [ring, many, ink] of [[1, 40, main], [0.7, 26, main], [0.4, 14, INK.paper]] as const)
          for (let i = 0, all = Math.round(many * (0.6 + 0.4 * big)); i < all; i++) {
            const k = hash(i + many, n), glint = Math.sin(f.T * 15 + k * 40) > 0.75 - t;
            for (let j = 0; j < 3; j++) spark(((i + k * 0.35) / all) * 6.2832, size * 0.86 * ring * open(Math.max(0, t - j * 0.022)) * (0.94 + 0.12 * k), 16 * t * t * big, j ? "'" : t < 0.4 ? "●" : "*", j ? other : glint ? INK.paper : ink, (j ? HIGH * 0.8 : t < 0.4 ? 1.5 : HIGH * 1.1) * fade * (t > 0.4 && !glint ? 0.7 : 1), k);
          }
        // the hoop about it
        for (let i = 0, all = Math.round(54 * big); i < all; i++) {
          const w = (i / all) * 6.2832, r = size * 1.24 * open(t), tilt = 0.5 * (hash(n, 8) - 0.5), ex = Math.cos(w) * r, ey = Math.sin(w) * r * 0.26;
          if (fade > 0.1) stroke(x + ex * Math.cos(tilt) - ey * Math.sin(tilt), y + ex * Math.sin(tilt) + ey * Math.cos(tilt) + 10 * t * t, 0, HIGH * 0.9 * fade * f.much, "-", other, 1, OPEN);
        }
      } else {
        const arms = Math.round(24 * (0.6 + 0.4 * big));
        for (let i = 0; i < arms; i++)
          for (let j = 0; j < 14; j++) {
            const k = hash(i, n), q = Math.max(0, t - j * 0.032), r = size * 1.05 * open(q) * (0.72 + 0.4 * k);
            spark(((i + k * 0.5) / arms) * 6.2832, r, 92 * q * q * big, j ? (j & 1 ? "'" : ":") : "*", j < 2 ? INK.paper : j < 8 ? INK.lamp : INK.gold, HIGH * (1.2 - j * 0.055) * (0.3 + 0.7 * fade) * (fade < 0.08 ? 0 : 1), k);
          }
      }
      // the river has it too, for as long as it is bright
      const shine = clamp(1.1 - t * 1.6) * f.much;
      if (shine > 0.05) for (let i = 0; i < 26; i++) stroke(x + (hash(i, n + 40) - 0.5) * size * (0.7 + i * 0.05), f.water + 6 + i * 4 + 2 * hash(i, n), 0, HIGH * 1.15 * shine * (1 - i / 40), i % 3 ? "~" : "=", i % 3 === 1 ? other : main, 1, water);
    }
  };

  return {
    fireworks,
    /** lanterns under a bridge: the middle of an arch, and how high it is */
    hang(x: number, y: number, T: number, much: number, small: boolean) {
      const g = small ? LANTERN_SMALL : LANTERN, w = g[small ? 1 : 3].length, sway = Math.round(1.3 * Math.sin(T * 1.1 + x * 0.05)), drop = Math.round((1 - ease(much)) * -(g.length + 4));
      if (much < 0.05) return;
      block(x, y - 1, INK.bridge);
      g.forEach((r, j) => j + drop >= 0 && [...r].forEach((c, i) => c !== " " && block(x - (w >> 1) + i + (j > 1 ? sway : 0), y + j + drop, LETTER[c])));
    },
    /** lamps of paper let go into the sky, near ones and far ones */
    lamps(f: Frame) {
      const many = f.small ? 26 : 58;
      for (let i = 0; i < many; i++) {
        const near = hash(i, 91) ** 1.7, gone = f.age * (0.042 + 0.034 * near) - hash(i, 92) * 0.62;
        // they start from the water, one after the other
        if (gone <= 0) continue;
        const go = gone % 1;
        const w = Math.round((f.small ? 3 : 4) + near * (f.small ? 4 : 7)), h = Math.round(w * 1.25), x = Math.round(f.X * (0.04 + 0.9 * hash(i, 93)) + 9 * Math.sin(f.T * 0.32 + i) + go * 26 * (hash(i, 94) - 0.3)), y = Math.round(f.water - 4 - go * (f.water + 20)), flick = Math.sin(f.T * 5 + i * 2.1) > 0.7;
        if (hash(i, 95) > f.much * 1.2 || (x + w > f.quiet[0] && x < f.quiet[2] && y > f.quiet[1] && y - h < f.quiet[3])) continue;
        for (let b = 0; b < h; b++)
          for (let a = 0; a < w; a++) {
            // round above, drawn in below
            const in_ = b === 0 || b > h * 0.72 ? 1 : b === h - 1 ? 2 : 0;
            if (a < in_ || a >= w - in_) continue;
            block(x + a, y - h + b, b >= h - 1 ? INK.seal : b >= h - (h > 7 ? 3 : 2) ? (flick ? INK.paper : INK.lamp) : a === in_ || a === w - 1 - in_ ? INK.gold : INK.lamp);
          }
        // what the river has of it
        const deep = f.water + 5 + (f.water - y) * 0.42;
        if (deep < f.Y) for (let j = 0; j < 3; j++) stroke(x + w / 2 + (j - 1) * 3 + Math.sin(f.T * 1.4 + i) * 2, deep + (j & 1) * 3, 0, (3.4 + near * 1.6) * f.much * (1 - go * 0.6), j & 1 ? "~" : "-", INK.lamp, 1, water);
      }
    },
    /** a boat with a dragon's head, its crew pulling to one drum */
    boat(x: number, y: number, T: number, size: number, ink: number) {
      const w = Math.round(78 * size), beat = T * 7.2, seats = Math.floor(w / 9);
      for (let i = 0; i < w; i++) {
        const u = Math.abs(i - w / 2) / (w / 2), lift = Math.round(7 * size * u ** 4);
        for (let j = 0; j < 5; j++) if (j > 1 || u < 0.98) block(x + i, y - lift + j - 4, j < 1 ? INK.lamp : j > 3 ? INK.ink : (i + j * 2) % 6 < 1 ? INK.lamp : ink);
      }
      stamp(HEAD, x + w - 5, y - Math.round(7 * size) - HEAD.length + 1, { ...LETTER, r: ink });
      stamp(TAIL, x - 7, y - Math.round(7 * size) - TAIL.length + 3, { ...LETTER, r: ink });
      for (let n = 0; n < seats; n++) {
        const px = x + 9 + n * 9, pull = Math.sin(beat - 0.12 * n), lean = Math.round(pull * 1.6);
        if (n === seats - 1) {
          // the drummer
          for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) block(px + i, y - 11 + j, j < 3 ? INK.wall : INK.lamp);
          for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) block(px - 6 + i, y - 8 + j, j < 1 ? INK.paper : ink);
          continue;
        }
        for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) block(px + lean + i, y - 11 + j, INK.wall);
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) block(px + Math.round(lean * (1 - j / 4)) + i, y - 8 + j, n % 2 ? INK.paper : INK.lamp);
        for (let j = 0; j < 9; j++) block(Math.round(px + 2 + lean + (j * (pull * 0.9 - 0.2))), y - 6 + j, j > 6 ? INK.ink : INK.bridge);
        if (pull < -0.4) for (let k = 0; k < 2; k++) stroke(px - 1 - k * 3, y + 3 - k * 1.6, 0, 3.6, k ? "'" : "~", INK.glint, 1);
      }
      for (let k = 0; k < 9; k++) stroke(x - 6 - k * 5 - ((T * 14) % 5), y + 2 + (k % 3) * 3, 0, HIGH * (1 - k / 10), k % 2 ? "-" : "~", INK.glint, 1, water);
    },
    /** the river of stars, a star on either side of the moon, and the magpies */
    bridge(f: Frame) {
      const on = f.much * f.dark, [mx, my, mr] = f.moon;
      if (on < 0.02) return;
      const many = f.small ? 700 : 2400;
      for (let i = 0; i < many; i++) {
        const u = hash(i, 101), v = (hash(i, 102) + hash(i, 103) + hash(i, 104) - 1.5) * 0.3, k = hash(i, 105);
        // in its middle there is a lane without any
        if (Math.abs(v + 0.02 * Math.sin(u * 19)) < 0.018 && k < 0.8) continue;
        stroke(f.X * (u * 1.1 - 0.05), f.water * (0.94 - u * 0.92 + v), 0, (k > 0.97 ? 1.15 : 0.42 + 0.36 * k) * on * (0.8 + 0.2 * Math.sin(f.T * (0.5 + k) + i)), "●", k > 0.6 ? INK.star : k > 0.3 ? INK.ice : INK.petal, k, sky);
      }
      const rise = mr + (f.small ? 16 : 24), wide = mr * 1.9, ends = [-1, 1].map((e) => [mx + e * wide, my - mr * 0.12] as const);
      for (const [e, [x, y]] of ends.entries()) {
        const arm = 5 + Math.sin(f.T * 1.1 + e * 2) * 0.7;
        for (let k = 0; k <= arm; k++) for (const [a, b] of k ? [[k, 0], [-k, 0], [0, k], [0, -k]] : [[0, 0]]) stroke(x + a * 2.6, y + b * 2.6, 0, 1.6 * (1 - k / (arm + 1)) * on, "●", e ? INK.lamp : INK.star, 1, OPEN);
      }
      const birds = f.small ? 17 : 27;
      for (let i = 0; i < birds; i++) {
        const u = (i + 0.5) / birds, a = Math.PI * (1 - u), k = hash(i, 111), t = ease(clamp((f.age - 1.2 - Math.abs(u - 0.5) * -3.4 - 1.7 - k * 0.8) / 2.6)), side = u < 0.5 ? -1 : 1;
        const x1 = mx + Math.cos(a) * wide * 0.93, y1 = my - Math.sin(a) * rise * 1.06 - mr * 0.1, x0 = x1 + side * f.X * (0.3 + 0.3 * k), y0 = y1 - 30 + 80 * k;
        const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - Math.sin(t * 3.1416) * 18 + (t > 0.99 ? Math.sin(f.T * 1.7 + i * 0.8) * 1.1 : 0), beat = Math.sin(f.T * (t > 0.99 ? 5 : 11) + i * 1.9);
        // wings, and a long tail
        for (const e of [-1, 1]) for (let j = 0; j < 7; j++) for (const d of j < 4 ? [0, 1] : [0]) block(Math.round(x + e * (1 + j)), Math.round(y + d - beat * j * 0.72 - (j > 4 ? 1 : 0)), j === 2 || j === 3 ? INK.paper : INK.crater);
        for (let j = 0; j < 9; j++) block(Math.round(x + (j - 3) * side), Math.round(y + (j > 5 ? 2 : 1)), j > 1 && j < 5 ? INK.paper : INK.crater);
      }
    },
  };
}
