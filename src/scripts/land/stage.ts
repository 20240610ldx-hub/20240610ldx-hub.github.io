/**
 * The landscape's stage: loads the painted sheets, keeps the hour, the eye and the things in it, and
 * draws one frame when asked. It knows nothing of the page around it (index.ts does).
 */
import { program, type Prog } from "../gl";
import { atlas, BLUE, COLS, FLAT_H, FLAT_W, flats, ROWS, shapes, at } from "./signs";
import { PAGE, SCENE, VERT } from "./shader";
import { ARCH, BOAT, BOAT_SMALL, CAT, CITY, CRANE, HOUSE, INK, KITE, STONES, TRAIN, windowAt, type Thing } from "./sprites";

type V2 = [number, number];
type RGB = [number, number, number];
const hex = (s: string): RGB => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as RGB;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

/** the four hours. First what the sheets are painted with, in the shader's order; then the inks. */
const HOURS = [
  /* dawn  */ "faf9f5 fbebd8 fad0a4 f7b876 f8efe3 dfe3e0 9db4b8 eae6dc 2f5450 b9c4ae 23413e 8fae9c 1d3247 b4bcbf|2b3a44 8c979c b5611f 3c4650 c8472c c9b9a0 5b6b73 f8f2e4 3f6b57 9aa3a3 aab2ae dcd6c8 6f7b80 a8502a",
  /* day   */ "faf9f5 eef4f2 fae9cb fbd79c f5f7f3 d9e5e6 86acb4 dfeaea 2c6156 c3d3ac 1e4d42 93b88f 1f3f58 c3cdd0|24434e 88a0a8 c07a2c 41515a c8472c b8c4c4 4e6b78 f8f4e8 3f7a55 93a9ae b2bcbb dcd6c8 6a7f86 a8502a",
  /* dusk  */ "39457a f0a878 f78f58 ffd48a d9977f a47588 5a5580 8d6a8a 1d2646 b9808a 1a1f3e a4707c 141a35 9a7088|1a1c36 6a527c ffd27a 2a2a4c ff6a48 ffe9c8 ffe6d0 ffe9d2 e89a78 ffe6da 85698c c9b0c8 8a6a8a ffb35c",
  /* night */ "0d1322 1d2c50 4f74ac f3ecd2 25365e 2a3d68 16223f 131e38 070c1a 24375a 060b17 263a5c 050914 22324f|b9c8e4 86a2d4 ffcf6b 1a2542 ff6a4a dfe8ff c8d6f2 e9e4d4 7fa58f eef4ff 2b3b5e 6d82ac 8398c0 ffb55a",
].map((s) => s.split("|").map((p) => p.trim().split(" ").map(hex)));
const PAPER: RGB[] = [hex("faf9f5"), hex("faf9f5"), hex("232a50"), hex("0d1322")];
const NIGHT = [0, 0, 0.72, 1];

export interface Files {
  cliff: string;
  tree: string;
  hill: string;
  spit: string;
}
export type Place = "gorge" | "fields" | "steles" | "city" | "mountains" | "viaduct" | "dormitory" | "tree" | "boat" | "crane" | "cat" | "kite" | "disc" | "water" | "train" | "window";

export interface Hit {
  place: Place;
  n?: number;
  top?: number;
  foot?: number;
}

/** how far into the picture each named thing stands (the shader's sheets: cliff 1 … ridges 2.7–13) */
const Z = { city: 11, bridge: 8.6, crane: 6, kite: 3, house: 2.7, stones: 1.9, boat: 2.4, leaf: 1.15 };

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: string;
  ink: number;
  dep: number;
  life: number;
  sway: number;
}

export async function stage(canvas: HTMLCanvasElement, files: Files, family: string) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("no webgl2");
  const load = async (url: string) => {
    const im = new Image();
    im.src = url;
    await im.decode();
    return im;
  };
  const names = ["cliff", "tree", "hill", "spit"] as const;
  const [ims] = await Promise.all([Promise.all(names.map((n) => load(files[n]))), document.fonts.load(`500 16px ${family}`)]);
  const scene = program(gl, VERT, SCENE), page = program(gl, VERT, PAGE);
  gl.bindVertexArray(gl.createVertexArray());

  // ---- textures
  const tex = (unit: number, filter: number, wrap: number = gl.CLAMP_TO_EDGE) => {
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  ims.forEach((im, i) => {
    tex(i, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
  });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

  // which way the brush went, read off each sheet once: the direction the light changes least in.
  // The same small pictures say later what the pointer is on.
  const F = 128, flow = new Uint8Array(F * F * 4), cover: Uint8Array[] = [];
  ims.forEach((im, n) => {
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true })!, B = F * 2;
    [c.width, c.height] = [B, B];
    x.drawImage(im, 0, 0, B, B);
    const d = x.getImageData(0, 0, B, B).data, g = (i: number, j: number) => d[(clamp(j, 0, B - 1) * B + clamp(i, 0, B - 1)) * 4];
    const jx = new Float32Array(F * F), jy = new Float32Array(F * F), jz = new Float32Array(F * F), a = new Uint8Array(F * F);
    const [sx, sy] = [B / im.width, B / im.height];
    for (let j = 0; j < F; j++)
      for (let i = 0; i < F; i++) {
        const k = j * F + i, u = i * 2, v = j * 2, dx = (g(u + 1, v) - g(u - 1, v)) * sx, dy = (g(u, v + 1) - g(u, v - 1)) * sy;
        [jx[k], jy[k], jz[k]] = [dx * dx - dy * dy, 2 * dx * dy, 1];
        a[k] = d[(v * B + u) * 4 + 3];
      }
    cover.push(a);
    const R = 4;
    for (let j = 0; j < F; j++)
      for (let i = 0; i < F; i++) {
        let p = 0, q = 0;
        for (let y = -R; y <= R; y++) for (let e = -R; e <= R; e++) {
          const k = clamp(j + y, 0, F - 1) * F + clamp(i + e, 0, F - 1);
          p += jx[k];
          q += jy[k];
        }
        // along the stroke, 0 flat … ¼ rising … ½ upright … ¾ falling, as the eye sees it (y upward)
        const along = -(Math.atan2(q, p) / 2 + Math.PI / 2), turn = (((along / Math.PI + 0.125) % 1) + 1) % 1;
        flow[(j * F + i) * 4 + n] = Math.floor(turn * 4) * 64 + 32;
      }
  });
  tex(4, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, F, F, 0, gl.RGBA, gl.UNSIGNED_BYTE, flow);
  const table = (unit: number, w: number, h: number, data: Uint8Array) => {
    tex(unit, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, w, h, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, data);
  };
  table(5, FLAT_W, FLAT_H, flats());
  table(6, 32, 32, BLUE);
  const washT = tex(7, gl.LINEAR), inkT = tex(8, gl.NEAREST);
  tex(9, gl.NEAREST); // the signs' atlas
  tex(10, gl.NEAREST); // the signs by shape
  const thingsT = tex(11, gl.NEAREST);
  const target = (t: WebGLTexture) => {
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return f;
  };
  const washF = target(washT), inkF = target(inkT);
  const one = (p: Prog, n: string, v: number) => gl.uniform1i(p.u[n], v);
  gl.useProgram(scene.p);
  ["uCliff", "uTree", "uHill", "uSpit", "uFlow"].forEach((n, i) => one(scene, n, i));
  gl.useProgram(page.p);
  Object.entries({ uFlats: 5, uBlue: 6, uWash: 7, uInkMap: 8, uAtlas: 9, uShapes: 10, uThings: 11 }).forEach(([n, i]) => one(page, n, i));

  // ---- the page it lies on
  let W = 0, H = 0, dpr = 1, cw = 8, ch = 14, C = 0, R = 0, asp = 1.6, wash: V2 = [0, 0], things = new Uint8Array(0), boxes = new Float32Array(20);
  const sun: V2 = [0, 0], hor = 0.355;
  /** on a tall or squarish screen only the tree's crown is in the picture, its trunk stands outside */
  let crown = 1;
  /** where the sheets stand: x, y of the lower left corner, width, height; wide screens and tall ones */
  const setting = () => {
    const wide = clamp((asp - 0.62) / 0.7), R_ = asp / 2;
    crown = wide < 0.8 ? 0.46 : 1;
    const put = (i: number, x: number, y: number, h: number, of = i) => {
      const w = (h * ims[of].width) / ims[of].height;
      boxes.set([x, y, w, h], i * 4);
      return w;
    };
    const ch_ = mix(0.86, 1.18, wide);
    put(0, -R_ - mix(0.24, 0.20, wide), -0.12, ch_);
    const th = mix(0.34, 0.80, wide), tw = th * 1.479, top = mix(1.02, 1.04, wide);
    // (the tree and the hill were given more ground below than was painted: tools/land/cut.py)
    boxes.set([R_ + mix(0.23, 0.27, wide) - tw, top - th * 1.42, tw, th * 1.42], 4);
    const hh = mix(0.30, 0.50, wide) * 1.35, hw = mix(0.38, 0.95, wide);
    put(2, R_ + mix(0.035, 0.06, wide) - hw, 0.115 - hh * 0.26, hh);
    boxes[10] = hw;
    const sh = mix(0.10, 0.175, wide);
    put(3, -R_ + mix(-0.06, 0.12, wide), 0.10, sh);
    // the near bank at the right is the same tongue of land, turned round and closer
    const bw = mix(0.50, 1.12, wide);
    put(4, R_ + mix(0.12, 0.14, wide) - bw, mix(-0.08, -0.13, wide), mix(0.26, 0.42, wide), 3);
    boxes[18] = bw;
    [sun[0], sun[1]] = [mix(0.055, 0.185, wide) + (asp - 1.6) * 0.06 * wide, mix(0.45, 0.455, wide)];
  };
  const fit = () => {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return false;
    dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(b.width * dpr), h = Math.round(b.height * dpr), nw = Math.round((b.width < 700 ? 5.6 : 7) * dpr);
    if (w === W && h === H && nw === cw) return false;
    [W, H, cw] = [w, h, nw];
    ch = Math.round(cw * 1.72);
    [canvas.width, canvas.height] = [W, H];
    [C, R, asp] = [Math.ceil(W / cw), Math.ceil(H / ch), W / H];
    setting();
    wash = [Math.ceil(W / (2 * dpr)), Math.ceil(H / (2 * dpr))];
    gl.activeTexture(gl.TEXTURE7);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wash[0], wash[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.activeTexture(gl.TEXTURE8);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, C * 2, R * 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.activeTexture(gl.TEXTURE9);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, atlas(cw, ch, family, 450));
    gl.activeTexture(gl.TEXTURE10);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, 64, 64, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, shapes(family, 500, ch / cw));
    gl.activeTexture(gl.TEXTURE11);
    things = new Uint8Array(C * R * 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, C, R, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, things);
    return true;
  };

  // ---- what changes
  const s = {
    /** 0 dawn … 3 night */
    hour: 0,
    dolly: 0,
    pan: [0, 0] as V2,
    time: 0,
    born: 0,
    focus: [0, 0, 1, 1] as [number, number, number, number],
    clear: 0,
    wind: 1,
    /** windows lit by hand, by number */
    lit: new Set<number>(),
    /** the train's place on the bridge, 0..1; off it otherwise */
    train: -1,
    snow: 0,
    fled: 0,
    catUp: 0,
  };
  const leaves: Bit[] = [], lanterns: { x: number; y: number; t: number }[] = [], puffs: Bit[] = [];
  const nightness = () => {
    const i = Math.min(2, Math.floor(s.hour)), u = s.hour - i;
    return mix(NIGHT[i], NIGHT[i + 1], u);
  };

  // ---- setting things down on the grid
  const spots: { place: Place; n?: number; x0: number; y0: number; x1: number; y1: number; dep: number }[] = [];
  /** a point of the picture as it was laid out, at depth z, to where it is seen now */
  const seen = (x: number, y: number, z: number): V2 => {
    const k = z / Math.max(0.05, z - s.dolly);
    return [sun[0] + (x - sun[0]) * k - s.pan[0] / z, sun[1] + (y - sun[1]) * k - s.pan[1] / z];
  };
  const cell = (x: number, y: number, z: number): V2 => {
    const p = seen(x, y, z);
    return [Math.round((p[0] / asp + 0.5) * (W / cw)), Math.round((1 - p[1]) * (H / ch))];
  };
  const put = (x: number, y: number, c: string, ink: number, dep: number, a = 1, ground = 15) => {
    if (x < 0 || y < 0 || x >= C || y >= R) return;
    const i = (y * C + x) * 4;
    if (things[i] && things[i + 2] < dep) return;
    things[i] = (c === "·" ? 0 : at(c)) + 1;
    things[i + 1] = ink | (ground << 4);
    things[i + 2] = dep;
    things[i + 3] = clamp(a) * 255;
  };
  /** sets a thing with the middle of its last row at (x, y) */
  const set = (t: Thing, [x, y]: V2, ink: number, dep: number, o: { a?: number; ground?: number; place?: Place } = {}) => {
    const w = Math.max(...t.rows.map((r) => r.length)), x0 = x - (w >> 1), y0 = y - t.rows.length + 1;
    t.rows.forEach((r, j) =>
      [...r].forEach((c, i) => {
        if (c === " ") return;
        const k = t.inks?.[j]?.[i];
        put(x0 + i, y0 + j, c, k && k in INK ? INK[k] : ink, dep, o.a ?? 1, k === "l" ? 15 : (o.ground ?? 15));
      }),
    );
    if (o.place) spots.push({ place: o.place, x0, y0, x1: x0 + w, y1: y0 + t.rows.length, dep });
    return [x0, y0] as V2;
  };

  const furnish = () => {
    things.fill(0);
    spots.length = 0;
    const night = nightness(), T = s.time, small = C < 110;
    const R_ = asp / 2;

    // stars, and one that falls now and then
    if (night > 0.35)
      for (let i = 0; i < 90; i++) {
        const h = (n: number) => (((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1) + 1) % 1, x = Math.floor(h(1) * C), y = Math.floor(h(2) ** 1.4 * R * 0.5);
        const tw = 0.5 + 0.5 * Math.sin(T * (0.6 + h(3) * 1.4) + i);
        put(x, y, h(4) > 0.93 ? "+" : h(4) > 0.7 ? "*" : h(4) > 0.35 ? "." : "'", INK.s, 15, (night - 0.35) * 1.5 * (0.25 + 0.6 * tw));
      }

    const at_ = cell(sun[0] + 0.004, hor + 0.022, Z.city);
    set(CITY, at_, INK.f, 9, { place: "city", a: 0.95 });
    if (night > 0.3)
      for (let i = 0; i < 26; i++) {
        const x = at_[0] - 14 + ((i * 11) % 29), y = at_[1] - (i % 4);
        const q = (y * C + x) * 4;
        if (y > 0 && things[q] === at(":") + 1) put(x, y, ":", INK.l, 9, night);
      }

    // the viaduct from the left ridge to the middle of the valley, and the train on it
    const b1 = cell(sun[0] - 0.13, hor + 0.075, Z.bridge), n = Math.ceil(Math.min(small ? 5 : 9, (b1[0] + 4) / 8));
    for (let k = 0; k < n; k++)
      ARCH.forEach((r, j) => [...r].forEach((c, i) => c !== " " && put(b1[0] - 8 * (k + 1) + i, b1[1] + j, c, INK.f, 9, 1 - j * 0.13)));
    spots.push({ place: "viaduct", x0: b1[0] - 8 * n, y0: b1[1] - 1, x1: b1[0], y1: b1[1] + 6, dep: 9 });
    if (s.train >= 0) {
      const len = TRAIN.rows[0].length, x0 = Math.round(mix(b1[0] - 8 * n - len, b1[0] + 1, s.train));
      [...TRAIN.rows[0]].forEach((c, i) => {
        const x = x0 + i;
        if (x >= b1[0] - 8 * n && x < b1[0]) put(x, b1[1] - 1, c, TRAIN.inks![0][i] === "l" && night > 0.2 ? INK.l : INK.i, 9, 1);
      });
      spots.push({ place: "train", x0: Math.max(x0, b1[0] - 8 * n), y0: b1[1] - 2, x1: Math.min(x0 + len, b1[0]), y1: b1[1], dep: 9 });
    }
    for (const p of puffs) put(...cell(p.x, p.y, Z.bridge), p.life > 0.66 ? "o" : p.life > 0.33 ? "O" : "(", INK.t, 9, p.life * 0.8);

    // cranes: five in a loose line, and off in all directions when they are startled
    for (let i = 0; i < 5; i++) {
      const u = ((T * 0.011 + 0.32) % 1.25) - 0.12, x = -R_ + u * asp + i * 0.036 - Math.abs(i - 1.6) * 0.012 + s.fled * Math.cos(i * 2.2) * 0.35;
      const y = 0.55 + 0.02 * Math.sin(T * 0.23 + i * 0.7) + (i % 2) * 0.026 + s.fled * (0.12 + 0.3 * Math.abs(Math.sin(i * 1.7)));
      const p = cell(x, y, Z.crane), fr = CRANE[Math.floor(T * (s.fled > 0.05 ? 7 : 2.2) + i * 1.3) % 4];
      [...fr].forEach((c, j) => put(p[0] + j - 1, p[1], c, INK.p, 7, 1 - s.fled * 0.9));
      if (s.fled < 0.4) spots.push({ place: "crane", x0: p[0] - 2, y0: p[1] - 1, x1: p[0] + 3, y1: p[1] + 2, dep: 7 });
    }

    // the dormitory on its terrace; windows come on one by one as it gets dark
    const [hx, hy, hw, hh] = boxes.subarray(8, 12), terrace = cell(hx + hw * mix(0.60, 0.755, clamp((asp - 0.62) / 0.7)), hy + hh * mix(0.70, 0.778, clamp((asp - 0.62) / 0.7)), Z.house);
    const home = set(HOUSE, terrace, INK.h, 5, { ground: INK.w, place: "dormitory" });
    for (let k = 0; k < 16; k++) {
      const [x, y] = windowAt(k), on = s.lit.has(k) !== night * 1.25 > ((k * 7) % 16) / 16 + 0.12;
      put(home[0] + x, home[1] + y, on ? "#" : "[", on ? INK.l : INK.h, 4, 1, on ? INK.y : INK.w);
      put(home[0] + x + 1, home[1] + y, on ? "#" : "]", on ? INK.l : INK.h, 4, 1, on ? INK.y : INK.w);
      spots.push({ place: "window", n: k, x0: home[0] + x, y0: home[1] + y, x1: home[0] + x + 2, y1: home[1] + y + 1, dep: 5 });
    }
    // on its roof, by day asleep
    const wake = night > 0.6 || s.catUp > 0, walk = wake ? Math.round(7 + 6 * Math.sin(T * 0.35)) : 15;
    const cat = !wake ? CAT.asleep : T % 4 < 0.18 ? CAT.blink : CAT.awake;
    [...cat].forEach((c, i) => put(home[0] + walk + i, home[1] - (wake && s.catUp > 0.6 ? 1 : 0), c, INK.i, 4));
    spots.push({ place: "cat", x0: home[0] + walk, y0: home[1] - 1, x1: home[0] + walk + cat.length, y1: home[1] + 1, dep: 4 });

    // a kite over the fields, on a line
    const field = cell(hx + hw * 0.30, hy + hh * 0.51, Z.house);
    if (night < 0.75) {
      const k = cell(hx + hw * 0.40 + 0.02 * Math.sin(T * 0.5), hy + hh * 1.0 + 0.014 * Math.sin(T * 0.83), Z.kite);
      const steps = Math.max(Math.abs(k[0] - field[0]), Math.abs(k[1] - field[1]));
      for (let i = 2; i < steps; i += 2) {
        const u = i / steps, sag = Math.sin(u * Math.PI) * 1.6;
        put(Math.round(mix(k[0], field[0], u)), Math.round(mix(k[1], field[1], u) + sag), i % 4 ? "." : "'", INK.t, 5, 0.7);
      }
      KITE.forEach((r, j) => [...r].forEach((c, i) => c !== " " && put(k[0] - 2 + i, k[1] + j, c, j < 2 ? INK.b : INK.r, 3, 1, j < 2 ? INK.r : 15)));
      spots.push({ place: "kite", x0: k[0] - 3, y0: k[1] - 1, x1: k[0] + 3, y1: k[1] + 2, dep: 3 });
    }

    const [px, py, pw, ph] = boxes.subarray(12, 16);
    set(STONES, cell(px + pw * mix(0.60, 0.50, clamp(asp - 0.6)), py + ph * 0.56, Z.stones), INK.i, 3, { ground: INK.o, place: "steles" });

    // the paper boat, its lanterns and what the water keeps of it
    const bob = Math.sin(T * 0.6) > 0.55 ? 1 : 0, by = mix(0.262, 0.165, clamp((asp - 0.6) * 1.6)), bx = sun[0] - mix(0.14, 0.21, clamp(asp - 0.6)) + 0.02 * Math.sin(T * 0.11), here = cell(bx, by, Z.boat), boat = small ? BOAT_SMALL : BOAT;
    here[1] += bob;
    const o = set(boat, here, INK.w, 3, { ground: INK.b, place: "boat" }), w = boat.rows[boat.rows.length - 1].trimEnd().length;
    for (let j = 1; j < 4; j++)
      for (let i = j + 1; i < w - j; i++) {
        const c = Math.sin(i * 2.7 + j * 5 + Math.floor(T * 1.6) * (1 + (i % 3)));
        if (c > 0.1) put(o[0] + i, here[1] + j, c > 0.6 ? "~" : "-", INK.t, 7, 0.75 - j * 0.15);
      }

    for (const l of lanterns) {
      const u = l.t, y = mix(l.y, hor - 0.012, 1 - (1 - u) ** 1.6), x = mix(l.x, sun[0] - 0.02, u) + 0.012 * Math.sin(u * 14 + l.x * 40), p = cell(x, y, mix(1.6, 7, u)), a = Math.min(1, (1 - u) * 4);
      (u < 0.28 ? "(*)" : u < 0.6 ? "(*" : "*").split("").forEach((c, i) => put(p[0] + i - 1, p[1], c, INK.l, 7, a));
      if (u < 0.5) put(p[0], p[1] + 1, "'", INK.l, 7, a * 0.5);
    }
    for (const l of leaves) put(...cell(l.x, l.y, Z.leaf), l.c, l.ink, l.dep, Math.min(1, l.life));
    if (s.snow > 0.02)
      for (let i = 0; i < C * 0.7 * s.snow; i++) {
        const h = (n: number) => (((Math.sin(i * 91.7 + n * 47.3) * 24634.6345) % 1) + 1) % 1, near = h(3), sp = 0.035 + near * 0.06;
        const y = 1 - ((h(2) + T * sp) % 1), x = h(1) + 0.018 * Math.sin(T * 0.6 + i) - T * 0.004 * near;
        put(Math.floor((((x % 1) + 1) % 1) * C), Math.floor((1 - y) * R), near > 0.75 ? "*" : near > 0.4 ? "." : "'", INK.n, near > 0.75 ? 1 : near > 0.4 ? 5 : 12, 0.85);
      }
  };

  /** what stands at a point of the canvas, and where a made thing begins and ends, in CSS pixels */
  const find = (cx: number, cy: number): Hit => {
    const x = Math.floor((cx * dpr) / cw), y = Math.floor((cy * dpr) / ch);
    const qx = ((cx * dpr) / W - 0.5) * asp, qy = 1 - (cy * dpr) / H;
    const on = (i: number, z: number) => {
      const px = sun[0] + ((qx + s.pan[0] / z - sun[0]) * (z - s.dolly)) / z, py = sun[1] + ((qy + s.pan[1] / z - sun[1]) * (z - s.dolly)) / z;
      const u = (px - boxes[i * 4]) / boxes[i * 4 + 2], v = 1 - (py - boxes[i * 4 + 1]) / boxes[i * 4 + 3];
      return u >= 0 && u < 1 && v >= 0 && v < (i === 1 ? crown : 1) && cover[i][Math.floor(v * F) * F + Math.floor(u * F)] > 128;
    };
    const sheetAt = on(0, 1) ? 1 : on(1, 1.22) ? 2 : on(3, 1.9) ? 4 : on(2, 2.7) ? 6 : 99;
    const hits = spots.filter((p) => x >= p.x0 && x < p.x1 && y >= p.y0 && y < p.y1 && p.dep <= sheetAt).sort((a, b) => a.dep - b.dep || (a.x1 - a.x0) - (b.x1 - b.x0));
    if (hits[0]) {
      const whole = (hits[0].place === "window" && spots.find((p) => p.place === "dormitory")) || hits[0];
      return { place: hits[0].place, n: hits[0].n, top: (whole.y0 * ch) / dpr, foot: (whole.y1 * ch) / dpr };
    }
    if (sheetAt === 1) return { place: "gorge" };
    if (sheetAt === 2) return { place: "tree" };
    if (sheetAt === 6) return { place: "fields" };
    if (sheetAt === 4) return { place: "steles" };
    if (Math.hypot(qx - sun[0], qy - sun[1]) < 0.1) return { place: "disc" };
    return { place: qy < hor ? "water" : "mountains" };
  };

  // ---- one frame
  const pal = new Float32Array(48), cols = new Float32Array(42), shift = new Int32Array(32);
  const DEPTH = [1, 1, 1.22, 1.5, 1.9, 2.4, 2.7, 1.6, 3.4, 3.6, 5.95, 8.3, 10.65, 13, 1e4, 1e4];
  const draw = (dt: number) => {
    s.time += dt;
    // things that fall, float and blow away
    for (const l of leaves) {
      l.x += (l.vx + 0.018 * Math.sin(s.time * 2.1 + l.sway)) * dt;
      l.y -= l.vy * dt;
      l.life -= dt * 0.09;
      if (l.y < 0.12 + (l.sway % 1) * 0.08) l.vy = l.vx = 0;
    }
    for (const l of lanterns) l.t += dt * 0.028;
    for (const p of puffs) [p.x, p.y, p.life] = [p.x + p.vx * dt, p.y + p.vy * dt, p.life - dt * 0.5];
    const sweep = <T>(a: T[], gone: (x: T) => boolean) => {
      for (let i = a.length; i--; ) if (gone(a[i])) a.splice(i, 1);
    };
    sweep(leaves, (l) => l.life <= 0);
    sweep(lanterns, (l) => l.t >= 1);
    sweep(puffs, (p) => p.life <= 0);
    s.fled = Math.max(0, s.fled - dt * 0.16);
    s.catUp = Math.max(0, s.catUp - dt * 0.25);

    furnish();
    gl.activeTexture(gl.TEXTURE11);
    gl.bindTexture(gl.TEXTURE_2D, thingsT);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, C, R, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, things);

    const i = Math.min(2, Math.floor(s.hour)), u = ease(s.hour - i), blend = (a: RGB, b: RGB, k: number) => mix(a[k], b[k], u);
    HOURS[i][0].forEach((c, n) => [0, 1, 2].forEach((k) => (cols[n * 3 + k] = blend(c, HOURS[i + 1][0][n], k))));
    HOURS[i][1].forEach((c, n) => [0, 1, 2].forEach((k) => (pal[n * 3 + k] = blend(c, HOURS[i + 1][1][n], k))));
    const night = nightness();
    gl.useProgram(scene.p);
    gl.uniform1f(scene.u.uAspect, asp);
    gl.uniform1f(scene.u.uHor, hor);
    gl.uniform1f(scene.u.uDolly, s.dolly);
    gl.uniform1f(scene.u.uTime, s.time);
    gl.uniform1f(scene.u.uNight, night);
    gl.uniform1f(scene.u.uWind, s.wind);
    gl.uniform1f(scene.u.uDisc, 1);
    gl.uniform1f(scene.u.uCrown, crown);
    gl.uniform2f(scene.u.uPan, ...s.pan);
    gl.uniform2f(scene.u.uSun, ...sun);
    gl.uniform3fv(scene.u["uC[0]"], cols);
    gl.uniform4fv(scene.u["uBox[0]"], boxes);
    for (const [f, w, h, ink] of [[washF, wash[0], wash[1], 0], [inkF, C * 2, R * 3, 1]] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.viewport(0, 0, w, h);
      // the grid runs a little past the canvas; the wash does not
      gl.uniform2f(scene.u.uSize, ink ? (W / cw) * 2 : w, ink ? (H / ch) * 3 : h);
      gl.uniform1f(scene.u.uDrop, ink ? 1 - (R * ch) / H : 0);
      gl.uniform1f(scene.u.uInk, ink);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.useProgram(page.p);
    DEPTH.forEach((z, k) => {
      shift[k * 2] = Math.round((-s.pan[0] / z / asp) * (W / cw));
      shift[k * 2 + 1] = Math.round((s.pan[1] / z) * (H / ch));
    });
    gl.uniform2i(page.u.uCell, cw, ch);
    gl.uniform2i(page.u.uGrid, C, R);
    gl.uniform2f(page.u.uSize, W, H);
    gl.uniform2iv(page.u["uShift[0]"], shift);
    gl.uniform3fv(page.u["uPal[0]"], pal);
    gl.uniform4f(page.u.uFocus, s.focus[0] * dpr, s.focus[1] * dpr, Math.max(1, s.focus[2] * dpr), Math.max(1, s.focus[3] * dpr));
    gl.uniform1f(page.u.uClear, s.clear);
    gl.uniform1f(page.u.uNight, night);
    gl.uniform1f(page.u.uBorn, s.born);
    gl.uniform1f(page.u.uTime, s.time);
    gl.uniform3f(page.u.uSky, cols[0], cols[1], cols[2]);
    gl.uniform1f(page.u.uTop, (W / dpr < 768 ? 64 : 84) * dpr);
    gl.uniform3f(page.u.uPaper, blend(PAPER[i], PAPER[i + 1], 0), blend(PAPER[i], PAPER[i + 1], 1), blend(PAPER[i], PAPER[i + 1], 2));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    state: s,
    fit,
    draw,
    find,
    night: nightness,
    /** a handful of leaves comes down */
    shake(n: number) {
      const [x, y, w, h] = boxes.subarray(4, 8);
      for (let i = 0; i < n; i++) {
        const r = Math.random();
        leaves.push({ x: x + w * (0.08 + 0.6 * r), y: y + h * (0.70 + 0.22 * r + 0.05 * Math.random()), vx: -0.03 - Math.random() * 0.04, vy: 0.06 + Math.random() * 0.07, c: "'`,\"*^"[Math.floor(Math.random() * 6)], ink: INK.g, dep: 1, life: 1.6 + Math.random(), sway: Math.random() * 9 });
      }
    },
    /** a lantern is set on the water at a point of the canvas, in CSS pixels */
    float(cx: number, cy: number) {
      const y = 1 - (cy * dpr) / H;
      if (lanterns.length < 24) lanterns.push({ x: ((cx * dpr) / W - 0.5) * asp, y: Math.min(y, hor - 0.03), t: 0 });
    },
    puff() {
      const b = [sun[0] - 0.13, hor + 0.105];
      puffs.push({ x: mix(b[0] - 0.55, b[0], s.train), y: b[1], vx: -0.03, vy: 0.05, c: "o", ink: INK.t, dep: 9, life: 1, sway: 0 });
    },
  };
}
export type Stage = Awaited<ReturnType<typeof stage>>;
