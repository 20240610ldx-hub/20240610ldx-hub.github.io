/**
 * The board: a round plate of heaven on a square plate of earth, after the diviners' boards of the Han.
 * The round one carries the names of the twenty-four terms and holds still, since the Sun sets their
 * days. The marks of warmth and cold lie in a channel in the square one, and those move: from where
 * they stood in 1951-1980 to where they stand in 1996-2025. One degree round the board is one degree of
 * the Sun's path. The camera is held to the page by CSS: each pose has a frame in the stage, and the
 * board, or the part of it the pose is about, is fitted to that frame.
 */
import { ahead, program, attributes, cross, unit, type Prog, type V3 } from "../gl";
import { ELEVEN, MARKS, PLACES, SHIFTS, TERMS, at, bearing, placeOf, tagDay, termOn, type MarkId, type Place } from "../../data/forms/shipan";
import { CAP, CHANNEL, CHANNEL_W, COVER, E, R, paintCap, paintDisc, paintEarth } from "./paint";
import type { Lang } from "../../i18n/ui";
import { BAKE_FS, BAKE_VS, NOISE_FS, PLATE_FS, PLATE_VS, SLIP_FS, SLIP_VS, SLOPE_FS, TABLE_FS, TABLE_VS } from "./shaders";
import { round, square, type Body, type Nick } from "./shapes";

const rad = Math.PI / 180;
const DISC_H = 0.058, CAP_H = 0.034, EARTH_H = 0.17;
const out = (b: number): [number, number] => [-Math.sin(b * rad), Math.cos(b * rad)];
const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
const settle = (t: number) => 1 - (1 - t) ** 3;

/** which way is far, how steeply it is looked down on, from how far, at what, how large and where on the stage */
interface View {
  far: number;
  el: number;
  dist: number;
  x: number;
  z: number;
  /** pixels to a unit at the middle of the view, as a logarithm so that it moves evenly */
  zoom: number;
  sx: number;
  sy: number;
}
type PoseId = "all" | "thaw" | "seasons" | "autumn" | "frost" | "wuhan" | "pick";
type CloseId = "thaw" | "autumn" | "frost";
interface Close {
  b: number;
  r: number;
  span: number;
  far: number;
  el: number;
  dist: number;
}
/** the part of the channel a close pose looks at: the bearing in the middle, how far out, and how much of it the frame holds */
const NEAR: Record<CloseId, Close> = {
  thaw: { b: 50, r: 1.12, span: 0.88, far: 80, el: 55, dist: 6.4 },
  autumn: { b: 245, r: 1.12, span: 1.07, far: 268, el: 55, dist: 6.4 },
  frost: { b: 306, r: 1.12, span: 0.7, far: 335, el: 56, dist: 6.4 },
};
/** a narrow stage has its text above the board, so there the corner points straight up */
const NARROW: Record<CloseId, Partial<Close>> = {
  thaw: { b: 44, span: 0.62, far: 45, el: 58 },
  autumn: { b: 247, span: 1.1, far: 251, el: 58 },
  frost: { b: 305, span: 0.96, far: 306, el: 58 },
};
const isClose = (id: PoseId): id is CloseId => id in NEAR;
/** the marks a pose shows on the large board, and those of them that make their way again when it is reached */
const FIVE: string[] = [...MARKS];
const SHOW: Record<PoseId, string[]> = { all: FIVE, thaw: FIVE, seasons: [], autumn: FIVE, frost: ["jiexiu", "zhengzhou"], wuhan: FIVE, pick: FIVE };
const TELL: Partial<Record<PoseId, string[]>> = { thaw: ["thaw"], autumn: ["cool"], frost: ["jiexiu", "zhengzhou"], wuhan: ["w-five", "w-warm", "w-cool", "w-frost"] };
/** Wuhan's board: smaller, and set down beside the other */
const GUEST = { x: 2.78, z: -0.1, s: 0.66 };
const LIGHT = {
  day: { sky: [0.3, 0.36, 0.44], low: [0.16, 0.18, 0.21], lamp: [2.3, 2.27, 2.16], box: [0.115, 0.3, 0, 0], night: 0, pool: 0 },
  dark: { sky: [0.05, 0.066, 0.095], low: [0.008, 0.01, 0.014], lamp: [2.5, 2.2, 1.85], box: [0.07, 0.5, 0, 0], night: 1, pool: 0.22 },
};

export async function initBoard(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>("[data-stage]")!;
  const canvas = stage.querySelector<HTMLCanvasElement>("canvas")!;
  const steps = Array.from(root.querySelectorAll<HTMLElement>("[data-pose]"));
  const poses = steps.map((s) => s.dataset.pose as PoseId);
  const frames = poses.map((p) => stage.querySelector<HTMLElement>(`[data-frame="${p}"]`)!);
  const tags = Array.from(stage.querySelectorAll<HTMLElement>("[data-tag]"));
  const says = Array.from(stage.querySelectorAll<HTMLElement>("[data-say]"));
  const lang = root.dataset.lang as Lang, zh = lang === "zh";
  /** without WebGL the picture meant for a page without scripts takes its place */
  const plain = () => {
    root.removeAttribute("data-live");
    const n = stage.querySelector("noscript");
    if (n) n.outerHTML = n.textContent ?? "";
  };
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return plain();
  await ahead(gl, [[BAKE_VS, NOISE_FS, ["aAt"]], [BAKE_VS, BAKE_FS, ["aAt"]], [BAKE_VS, SLOPE_FS, ["aAt"]], [PLATE_VS, PLATE_FS, ["aPos", "aNor"]], [SLIP_VS, SLIP_FS, ["aAt"]], [TABLE_VS, TABLE_FS, ["aAt"]]]);
  let chance: Prog, bake: Prog, slope: Prog, plate: Prog, slip: Prog, table: Prog;
  try {
    chance = program(gl, BAKE_VS, NOISE_FS, ["aAt"]);
    bake = program(gl, BAKE_VS, BAKE_FS, ["aAt"]);
    slope = program(gl, BAKE_VS, SLOPE_FS, ["aAt"]);
    plate = program(gl, PLATE_VS, PLATE_FS, ["aPos", "aNor"]);
    slip = program(gl, SLIP_VS, SLIP_FS, ["aAt"]);
    table = program(gl, TABLE_VS, TABLE_FS, ["aAt"]);
  } catch (e) {
    console.warn(e);
    return plain();
  }
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // ---- bodies
  const array = (data: BufferSource, kind: number = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(kind, b);
    gl.bufferData(kind, data, gl.STATIC_DRAW);
    return b;
  };
  const nicks: Record<"disc" | "earth", Nick[]> = {
    disc: [[...out(97).map((v) => v * 1.004), 0.05], [...out(263).map((v) => v * 1.01), 0.036]] as Nick[],
    earth: [[-1.44, 0.62, 0.07], [1.43, 1.4, 0.085], [1.445, -0.35, 0.045]],
  };
  const solid = (b: Body) => {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    array(b.verts as unknown as BufferSource);
    attributes(gl, plate, [["aPos", 3], ["aNor", 3]]);
    array(b.index as unknown as BufferSource, gl.ELEMENT_ARRAY_BUFFER);
    return { vao, count: b.index.length };
  };
  const bodies = [solid(round(R, DISC_H, nicks.disc)), solid(square(E, EARTH_H, nicks.earth)), solid(round(CAP, CAP_H))];
  const quad = gl.createVertexArray()!;
  gl.bindVertexArray(quad);
  const corners = array(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]) as unknown as BufferSource);
  attributes(gl, bake, [["aAt", 2]]);
  const flat = gl.createVertexArray()!;
  gl.bindVertexArray(flat);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  attributes(gl, table, [["aAt", 2]]);
  // a mark is a grid, finest where its edges turn down
  const U = 40, V = 14, grid: number[] = [], mesh: number[] = [];
  const bend = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * (0.5 - 0.5 * Math.cos(Math.PI * t)));
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) grid.push(bend(i / U), bend(j / V));
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) mesh.push(...[0, 1, U + 1, 1, U + 2, U + 1].map((k) => k + j * (U + 1) + i));
  const slips = gl.createVertexArray()!;
  gl.bindVertexArray(slips);
  array(new Float32Array(grid) as unknown as BufferSource);
  attributes(gl, slip, [["aAt", 2]]);
  array(new Uint32Array(mesh) as unknown as BufferSource, gl.ELEMENT_ARRAY_BUFFER);

  // ---- the lacquer and what is painted on it, worked out once
  const small = Math.min(screen.width, screen.height) < 700, most = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const sizes = (small ? [2048, 2048, 512] : [3072, 3072, 1024]).map((s) => Math.min(s, most));
  const covers = [COVER.disc, COVER.earth, COVER.cap], edges = [R, E, CAP];
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  /** draws a shader over the whole of a new texture */
  const onto = (p: Prog, size: number, levels: number, set: () => void) => {
    const t = gl.createTexture()!, f = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, size, size);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, size, size);
    gl.useProgram(p.p);
    set();
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(f);
    if (levels > 1) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    return t;
  };
  const levels = (n: number) => Math.floor(Math.log2(n)) + 1;
  const grit = onto(chance, 512, levels(512), () => {});
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, grit);
  gl.activeTexture(gl.TEXTURE0);
  const wear: WebGLTexture[] = [];
  for (const [k, paint] of [paintDisc, paintEarth, paintCap].entries()) {
    // a breath before each plate, so that the mark on the stage goes on moving
    await new Promise((go) => setTimeout(go, 24));
    const size = sizes[k], sheet = paint(size), src = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src);
    // all four channels, though two are used: the sheet then goes over within the graphics card. Asked for two, the
    // browser fetches it back and sorts it out by hand, a second and more.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    sheet.width = 0;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const list = k === 0 ? nicks.disc : k === 1 ? nicks.earth : [];
    const high = onto(bake, size, 1, () => {
      gl.uniform1i(bake.u.uPaint, 0);
      gl.uniform1i(bake.u.uNoise, 1);
      gl.uniform1i(bake.u.uKind, k);
      gl.uniform1f(bake.u.uCover, covers[k]);
      gl.uniform1f(bake.u.uEdge, edges[k]);
      gl.uniform2f(bake.u.uChannel, CHANNEL, CHANNEL_W);
      gl.uniform3fv(bake.u["uNick[0]"], new Float32Array(24).map((_, i) => list[Math.floor(i / 3)]?.[i % 3] ?? 0));
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, high);
    const t = onto(slope, size, levels(size), () => {
      gl.uniform1i(slope.u.uPaint, 0);
      gl.uniform1f(slope.u.uTexel, (2 * covers[k]) / size);
    });
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    for (const x of [src, high]) gl.deleteTexture(x);
    wear.push(t);
  }
  gl.activeTexture(gl.TEXTURE0);

  // ---- today, and the marks at the eleven stations
  const now = Date.now(), term = termOn(now);
  /** where the Dipper's handle points: into today's term, as far along it as the day is */
  const today = term * 15 + Math.min(11.5, Math.max(3.5, (((bearing(now) - term * 15) % 360) + 360) % 360));
  const gone = (b: number) => ((((b + 180) % 360) + 360) % 360) - 180;
  /** a mark's place in one period: its middle, half its length, where its median is cut, and whether there is one */
  interface Spot {
    c: number;
    half: number;
    mid: number;
    on: number;
  }
  /** a single station has no interval: its slips are all of one length */
  const spots = (p: Place, id: MarkId): [Spot, Spot] => {
    const two = p.marks[id].at.map((d): Spot | null => {
      if (!d) return null;
      const [m, lo, hi] = d;
      if (!lo || !hi) return { c: at(m), half: 1.7, mid: 0, on: 1 };
      const a = at(lo, 0), z = at(hi, 24), c = a + gone(z - a) / 2;
      return { c, half: gone(z - a) / 2, mid: gone(at(m) - c), on: 1 };
    });
    const some = two[0] ?? two[1] ?? { c: at(id === "thaw" ? [2, 4] : [1, 1]), half: 1.7, mid: 0, on: 0 };
    return [two[0] ?? { ...some, on: 0 }, two[1] ?? { ...some, on: 0 }];
  };
  interface Mark {
    id: string;
    gilt: number;
    two: [Spot, Spot];
    /** how far it has gone from the one period to the other, and whether the pose shows it */
    go: number;
    show: number;
    c: number;
    half: number;
    mid: number;
    there: number;
  }
  const mark = (id: string, p: Place, of: MarkId, show = 0): Mark => ({ id, gilt: of === "warm" || of === "cool" ? 1 : 0, two: spots(p, of), go: still.matches ? 1 : 0, show, c: 0, half: 0, mid: 0, there: 0 });
  const main = [...MARKS.map((id) => mark(id, ELEVEN, id, 1)), mark("jiexiu", placeOf("Jiexiu"), "frost"), mark("zhengzhou", placeOf("Zhengzhou"), "frost")];
  const beside = MARKS.map((id) => mark(`w-${id}`, placeOf("Wuhan"), id, 1));
  const marks = [...main, ...beside], markOf = (id: string) => marks.find((m) => m.id === id)!;
  const place = () => {
    for (const m of marks) {
      const [a, b] = m.two;
      m.c = mixed(a.c, b.c, m.go);
      m.half = mixed(a.half, b.half, m.go);
      m.mid = mixed(a.mid, b.mid, m.go);
      m.there = m.show * mixed(a.on, b.on, m.go);
    }
  };

  // ---- the stage and the view
  let W = 0, H = 0, sharp = 1, slow = 0, pose = 0;
  let view!: View, from!: View, goal!: View;
  let turn = still.matches ? 0 : -410, cap = still.matches ? today - 180 : today - 180 - 560, lit = still.matches ? 1 : 0, arc = 0, year = 0, sweep = 0, guest = 0, arrived = still.matches, opened = still.matches;
  /** the eye, the screen's right and up, and the way to the table, for a view */
  function basis(v: View) {
    const [ox, oz] = out(v.far), c = Math.cos(v.el * rad), s = Math.sin(v.el * rad);
    const eye: V3 = [v.x - ox * c * v.dist, s * v.dist, v.z - oz * c * v.dist];
    const f: V3 = [ox * c, -s, oz * c], r = unit(cross(f, [0, 1, 0])), u = cross(r, f);
    return { eye, f, r, u };
  }
  function project(v: View, p: V3, b = basis(v)): [number, number] {
    const d: V3 = [p[0] - b.eye[0], p[1] - b.eye[1], p[2] - b.eye[2]], dot = (a: V3) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    const k = (Math.exp(v.zoom) * v.dist) / dot(b.f);
    return [v.sx + dot(b.r) * k, v.sy - dot(b.u) * k];
  }
  function viewOf(i: number): View {
    const s = stage.getBoundingClientRect(), f = frames[i].getBoundingClientRect(), id = poses[i];
    const cx = f.left - s.left + f.width / 2, cy = f.top - s.top + f.height / 2;
    if (isClose(id)) {
      const n = { ...NEAR[id], ...(s.width < 1024 ? NARROW[id] : {}) }, [ox, oz] = out(n.b);
      return { far: n.far, el: n.el, dist: n.dist, x: ox * n.r, z: oz * n.r, zoom: Math.log(f.width / n.span), sx: cx, sy: cy };
    }
    // today's name stands at the far side, and the square lies askew whatever the day; for the year's run
    // of arcs the board is turned as the Han laid it, summer away from the reader and spring at the left,
    // and on a narrow stage, where names go above and below, with spring away and autumn near
    const narrow = s.width < 1024, want = (narrow ? [16, 74] : [28, 62]).map((q) => q + 90 * Math.round((today - q) / 90)).sort((a, b) => Math.abs(a - today) - Math.abs(b - today))[0];
    const far = id === "seasons" ? (narrow ? 80 : 174) : id === "wuhan" ? (narrow ? 20 : 28) : want;
    const v: View = { far, el: id === "seasons" ? 63 : narrow ? 57 : 48, dist: 8.4, x: 0, z: 0, zoom: Math.log(100), sx: 0, sy: 0 };
    const pts: V3[] = [];
    for (const x of [-E, E]) for (const z of [-E, E]) for (const y of [0, -EARTH_H]) pts.push(id === "wuhan" ? beyond([x, y, z], 1) : [x, y, z]);
    if (id === "wuhan") [v.x, v.z] = [GUEST.x, GUEST.z];
    const b = basis(v), q = pts.map((p) => project(v, p, b));
    const [l, r2, t, bt] = [Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1]))];
    const k = Math.min(f.width / (r2 - l), f.height / (bt - t));
    return { ...v, zoom: Math.log(100 * k), sx: cx - ((l + r2) / 2) * k, sy: cy - ((t + bt) / 2) * k };
  }
  /** a place on Wuhan's board, as it lies on the table beside the other */
  function beyond([x, y, z]: V3, come = guest): V3 {
    const [fx, fz] = out(28), k = (1 - come) * 3.4;
    return [GUEST.x - fx * k + x * GUEST.s, y * GUEST.s - EARTH_H * (1 - GUEST.s), GUEST.z - fz * k + z * GUEST.s];
  }
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width;
    H = r.height;
    const dpr = Math.max(1, Math.min(2, devicePixelRatio || 1) * sharp);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gauge();
    goal = viewOf(pose);
    view = { ...goal };
    from = { ...goal };
  }

  // ---- what moves, and when
  type Move = { t: number; wait: number; dur: number; step: (k: number) => void; key: string; ease: (t: number) => number };
  let moves: Move[] = [];
  const play = (key: string, wait: number, dur: number, step: (k: number) => void, e = ease) => {
    moves = moves.filter((m) => m.key !== key);
    if (still.matches) return step(1);
    moves.push({ key, t: 0, wait, dur, step, ease: e });
  };
  const slide = (m: Mark, to: number, wait: number, dur: number) => {
    let a = -1;
    play(m.id, wait, dur, (k) => {
      if (a < 0) a = m.go;
      m.go = mixed(a, to, k);
    });
  };
  const fade = (m: Mark, to: number, dur: number) => {
    const a = m.show;
    if (a !== to) play(`${m.id}-show`, 0, dur, (k) => (m.show = mixed(a, to, k)));
  };
  function take(i: number, force = false) {
    if (i === pose && !force) return;
    pose = i;
    const id = poses[i];
    root.dataset.pose = String(i);
    root.dataset.view = id;
    steps.forEach((s, j) => s.toggleAttribute("data-on", j === i));
    says.forEach((s, j) => s.toggleAttribute("data-on", j === i));
    from = { ...view };
    goal = viewOf(i);
    arrived = false;
    const round0 = gone(goal.far - from.far), swing = Math.min(1, Math.abs(round0) / 120), dur = 1500 + 900 * swing;
    play("view", 0, dur, (k) => {
      for (const q of ["el", "dist", "x", "z", "zoom", "sx", "sy"] as const) view[q] = mixed(from[q], goal[q], k);
      view.far = from.far + round0 * k;
      // going round to the other side, the eye draws back
      view.zoom -= Math.sin(Math.PI * k) * 0.42 * swing;
      arrived ||= k > 0.985;
    });
    tellPlace(wanted);
    const arcFrom = arc, yearFrom = year, guestFrom = guest;
    play("arc", id === "autumn" ? dur * 0.7 : 0, id === "autumn" ? 900 : 300, (k) => (arc = mixed(arcFrom, id === "autumn" ? 1 : 0, k)));
    play("year", 0, id === "seasons" ? 600 : 300, (k) => (year = mixed(yearFrom, id === "seasons" ? 1 : 0, k)));
    if (id === "seasons") play("sweep", dur * 0.75, 2600, (k) => (sweep = k), (t) => t);
    play("guest", 0, dur, (k) => (guest = mixed(guestFrom, id === "wuhan" ? 1 : 0, k)), id === "wuhan" ? settle : ease);
    // only the last pose keeps the place the reader has picked
    if (id !== "pick" && picked !== 0) settleAt(0, false);
    else if (id === "pick" && wanted !== picked) settleAt(wanted, false);
    // the mark a pose is about goes back to where it lay, stops there, and makes its way again
    const told = TELL[id] ?? [];
    for (const m of marks) {
      if (main.includes(m)) fade(m, SHOW[id].includes(m.id) ? 1 : 0, 500);
      if (!told.includes(m.id) || still.matches) {
        if (opened || still.matches) slide(m, 1, 0, 700);
        continue;
      }
      let a = -1;
      const back = dur * 0.6, rest = 1300, total = dur + rest + 1700;
      play(m.id, 0, total, (k) => {
        if (a < 0) a = m.show < 0.05 ? 0 : m.go;
        const t = k * total;
        m.go = t < back ? mixed(a, 0, ease(t / back)) : t < dur + rest ? 0 : ease((t - dur - rest) / 1700);
      }, (t) => t);
    }
    wake();
  }
  function open() {
    if (opened) return;
    opened = true;
    const c0 = cap, t0 = turn;
    play("turn", 150, 2700, (k) => (turn = mixed(t0, 0, k)), settle);
    play("cap", 150, 3500, (k) => (cap = mixed(c0, today - 180, k)), settle);
    play("lit", 3000, 900, (k) => {
      lit = k;
      if (k > 0.02) root.setAttribute("data-open", "");
    });
    const first = poses[pose] === "all", told = TELL[poses[pose]] ?? [];
    if (first) arrived = true;
    marks.forEach((m, i) => !told.includes(m.id) && slide(m, 1, first ? 3300 + (i % 5) * 170 : 0, 1500));
  }

  // ---- another place, chosen by the reader: the five marks go to where that station has them
  let picked = 0, wanted = 0;
  const choices = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-place]"));
  function settleAt(n: number, replay = true) {
    picked = n;
    const p = PLACES[n];
    MARKS.forEach((id, j) => {
      const m = main[j], old = m.two.map((s) => ({ ...s })), to = spots(p, id);
      // one that was not there does not travel: it comes up where it belongs
      const path = to.map((s, k) => ({ c: old[k].on < 0.05 ? s.c : s.on ? old[k].c + gone(s.c - old[k].c) : old[k].c, from: old[k].on < 0.05 ? s.c : old[k].c }));
      play(`${id}-place`, j * 60, 900, (k) => {
        m.two = to.map((s, q) => ({ c: mixed(path[q].from, path[q].c, k), half: mixed(old[q].half, s.half, k), mid: mixed(old[q].mid, s.mid, k), on: mixed(old[q].on, s.on, k) })) as [Spot, Spot];
        if (k >= 1) m.two = to;
      });
      if (replay) slide(m, 1, 0, 400);
    });
    wake();
  }
  function tellPlace(n: number) {
    const p = PLACES[n];
    for (const b of choices) b.setAttribute("aria-pressed", String(Number(b.dataset.place) === n));
    for (const c of root.querySelectorAll<HTMLElement>("[data-cell]")) {
      const [id, k] = c.dataset.cell!.split("-") as [MarkId, string], d = p.marks[id].at[Number(k)];
      c.textContent = d ? tagDay(d[0], lang) : zh ? "没有" : "none";
      c.toggleAttribute("data-none", !d);
    }
    for (const t of tags) {
      const s = t.querySelector<HTMLElement>("[data-late]");
      if (s && t.dataset.mark) s.textContent = poses[pose] === "pick" && p.marks[t.dataset.mark as MarkId]?.at[1] ? tagDay(p.marks[t.dataset.mark as MarkId].at[1]![0], lang) : "";
    }
    gauge();
  }
  for (const b of choices)
    b.addEventListener("click", () => {
      wanted = Number(b.dataset.place);
      if (wanted !== picked) settleAt(wanted);
      tellPlace(wanted);
    });

  // ---- drawing
  let night = false;
  const paintMode = () => (night = document.documentElement.dataset.mode === "dark");
  const hand = { x: 0, y: 0, tx: 0, ty: 0 };
  const m4 = new Float32Array(16);
  function draw() {
    place();
    const L = night ? LIGHT.dark : LIGHT.day;
    const b = basis(view), focal = Math.exp(view.zoom) * view.dist;
    // a column at a time: the screen, set so that what the view looks at falls on (sx, sy)
    const near = 0.6, far = 40, kx = (2 * focal) / W, ky = (2 * focal) / H, ox = (2 * view.sx) / W - 1, oy = 1 - (2 * view.sy) / H;
    const row = (a: V3) => [...a, -(a[0] * b.eye[0] + a[1] * b.eye[1] + a[2] * b.eye[2])];
    const r = row(b.r), u = row(b.u), f = row(b.f);
    for (let c = 0; c < 4; c++) {
      m4[c * 4] = kx * r[c] + ox * f[c];
      m4[c * 4 + 1] = ky * u[c] + oy * f[c];
      m4[c * 4 + 2] = ((far + near) / (far - near)) * f[c] - (c === 3 ? (2 * far * near) / (far - near) : 0);
      m4[c * 4 + 3] = f[c];
    }
    // the light keeps its place beside the reader: far, and to the left
    const side = (az: number, el: number): V3 => {
      const [x, z] = out(view.far + az);
      return [x * Math.cos(el * rad), Math.sin(el * rad), z * Math.cos(el * rad)];
    };
    const key = side((night ? -13 : -16) + hand.x * 7, view.el + (night ? 2 : 9) + hand.y * 5), keyU = unit(cross(key, [0, 1, 0])), keyV = cross(keyU, key), sunAt = side(-62 + hand.x * 5, 46);
    // a board is lit and drawn as if it lay at the middle of the world: its own place goes into the view
    let here = m4, eye = b.eye, size = 1;
    const settleOn = (o: V3, k: number) => {
      here = new Float32Array(m4);
      for (let q = 0; q < 4; q++) {
        here[12 + q] += m4[q] * o[0] + m4[4 + q] * o[1] + m4[8 + q] * o[2];
        for (let c = 0; c < 3; c++) here[c * 4 + q] *= k;
      }
      eye = [(b.eye[0] - o[0]) / k, (b.eye[1] - o[1]) / k, (b.eye[2] - o[2]) / k];
      size = k;
    };
    const scene = (p: Prog) => {
      gl!.useProgram(p.p);
      gl!.uniformMatrix4fv(p.u.uView, false, here);
      gl!.uniform3fv(p.u.uEye, eye);
      gl!.uniform3fv(p.u.uSun, sunAt);
      gl!.uniform3fv(p.u.uKey, key);
      gl!.uniform3fv(p.u.uKeyU, keyU);
      gl!.uniform3fv(p.u.uKeyV, keyV);
      gl!.uniform3fv(p.u.uSky, L.sky);
      gl!.uniform3fv(p.u.uLow, L.low);
      gl!.uniform3fv(p.u.uLamp, L.lamp);
      gl!.uniform4fv(p.u.uBox, L.box);
      gl!.uniform1f(p.u.uNight, L.night);
      gl!.uniform2f(p.u.uChannel, CHANNEL, CHANNEL_W);
      gl!.uniform1f(p.u.uDiscH, DISC_H);
      gl!.uniform1i(p.u.uNoise, 1);
      gl!.uniform1f(p.u.uPix, Math.exp(view.zoom) * size * (canvas.width / W));
    };
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);

    const pad = (v: number[], n: number) => new Float32Array(n * 4).map((_, i) => v[i] ?? 0);
    const lay = (set: Mark[], own: boolean) => {
      gl!.disable(gl!.BLEND);
      gl!.enable(gl!.DEPTH_TEST);
      scene(plate);
      gl!.uniform1i(plate.u.uWear, 0);
      gl!.uniform4fv(plate.u["uNow[0]"], pad(set.flatMap((m) => [m.c * rad, m.half * rad, m.there, m.gilt]), 8));
      gl!.uniform4fv(plate.u["uWas[0]"], pad(set.flatMap((m) => [m.two[0].c * rad, m.two[0].half * rad, m.show * m.two[0].on * Math.min(1, m.go * 6) * (m.two[1].on < 0.5 || Math.abs(m.c - m.two[0].c) > 0.2 ? 1 : 0), 0]), 8));
      const cool = main[3], start = 225;
      gl!.uniform4f(plate.u.uArc, start * rad, (cool.c + cool.mid - start) * rad * settle(arc), own && arc > 0.01 ? 1 : 0, 0);
      gl!.uniform1f(plate.u.uYear, own ? year : 0);
      // spring's arcs are drawn first, then autumn's, each a little after the last
      gl!.uniform4fv(plate.u["uShift[0]"], SHIFTS.flatMap((t, i) => (t ? [...t.map((d) => ((d * 360) / 365.25) * rad), settle(Math.min(1, Math.max(0, sweep * 2.2 - (((i + 21) % 24) / 24) * 1.2)))] : [0, 0, 0, 0])));
      // what lies on top is drawn first, so that what it covers is never lit
      [2, 0, 1].forEach((k) => {
        const spin = (k === 0 ? turn : k === 2 ? cap : 0) * rad;
        gl!.uniform1i(plate.u.uKind, k);
        gl!.uniform1f(plate.u.uCover, covers[k]);
        gl!.uniform1f(plate.u.uTexel, 1 / sizes[k]);
        gl!.uniform1f(plate.u.uUp, k === 1 ? 0 : k === 0 ? DISC_H : DISC_H + CAP_H);
        gl!.uniform2f(plate.u.uTurn, Math.cos(spin), Math.sin(spin));
        gl!.uniform1f(plate.u.uLit, k === 0 ? lit : 0);
        gl!.uniform1f(plate.u.uToday, (term * 15 + 7.5) * rad);
        gl!.bindTexture(gl!.TEXTURE_2D, wear[k]);
        gl!.bindVertexArray(bodies[k].vao);
        gl!.drawElements(gl!.TRIANGLES, bodies[k].count, gl!.UNSIGNED_INT, 0);
      });
      scene(slip);
      gl!.bindVertexArray(slips);
      for (const m of set) {
        if (m.there < 0.02) continue;
        // a mark that is not there has sunk into the board
        gl!.uniform1f(slip.u.uRise, (m.there - 1) * 0.022);
        gl!.uniform4f(slip.u.uOne, m.c * rad, m.half * rad, 1, m.gilt);
        gl!.uniform1f(slip.u.uMid, m.mid * rad);
        gl!.drawElements(gl!.TRIANGLES, mesh.length, gl!.UNSIGNED_INT, 0);
      }
    };
    /** the table under a board: its shadow, and in the dark the light that falls there */
    const ground = (pool: number) => {
      gl!.enable(gl!.BLEND);
      gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
      gl!.depthMask(false);
      scene(table);
      gl!.uniform1f(table.u.uEdge, E);
      gl!.uniform1f(table.u.uFloor, -EARTH_H);
      const [px, pz] = out(view.far - 70);
      gl!.uniform3f(table.u.uPool, px * 1.5, pz * 1.5, pool);
      gl!.bindVertexArray(flat);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.depthMask(true);
    };
    const there = beyond([0, 0, 0]);
    if (guest > 0.002) {
      settleOn(there, GUEST.s);
      lay(beside, false);
    }
    settleOn([0, 0, 0], 1);
    lay(main, true);
    ground(L.pool);
    if (guest > 0.002) {
      settleOn(there, GUEST.s);
      ground(0);
    }
    write();
  }

  const said = root.querySelector<HTMLElement>("[data-today]");
  if (said) said.textContent = zh ? `斗柄指着今天的节气，${TERMS[term].zh}。` : ` The Dipper's handle points to today's term, ${TERMS[term].en}.`;

  // ---- what is written beside it: each tag is pinned to a place on the board
  const hairs = stage.querySelector<SVGSVGElement>("[data-hairs]");
  const widths = new Map<HTMLElement, number>();
  let clear = 0;
  const line = () => hairs?.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "line"));
  const hair = new Map(tags.filter((t) => t.dataset.out !== undefined || t.dataset.rule).map((t) => [t, line()]));
  /** how wide the names are that stand off the board, so that none runs over the stage's side or the text */
  function gauge() {
    for (const t of tags) if (t.dataset.out !== undefined) widths.set(t, t.firstElementChild!.getBoundingClientRect().width);
    const say = says[pose]?.getBoundingClientRect(), box = stage.getBoundingClientRect();
    clear = say && box.width >= 1024 ? say.right - box.left + 12 : 0;
  }
  function write() {
    const b = basis(view), narrow = W < 768, id = poses[pose], rows = W < 1024;
    /** names in a row above the board and one below, where there is no room at its sides */
    const row: { el: HTMLElement; l?: SVGLineElement; px: number; py: number; up: boolean; w: number; x: number; guest: boolean }[] = [];
    const set = (l: SVGLineElement | undefined, a: [number, number], z: [number, number]) => [["x1", a[0]], ["y1", a[1]], ["x2", z[0]], ["y2", z[1]]].forEach(([k, v]) => l?.setAttribute(k as string, (v as number).toFixed(1)));
    for (const el of tags) {
      const d = el.dataset, m = d.mark ? markOf(d.mark) : null, l = hair.get(el);
      const lies = m ? (d.when === "0" ? m.two[0].on > 0.5 : m.there > 0.9 && m.go > 0.985) : d.arc !== undefined ? main[3].go > 0.5 : d.turn === undefined || sweep > 0.72;
      const shown = arrived && lies && d.in!.split(" ").includes(id) && (id !== "all" || root.hasAttribute("data-open"));
      el.toggleAttribute("data-show", shown);
      l?.toggleAttribute("data-show", shown);
      if (!shown && !arrived) continue;
      const at0 = m ? (d.when === "0" ? m.two[0].c + m.two[0].mid : m.c + m.mid) : d.arc !== undefined ? mixed(225, main[3].c + main[3].mid, narrow ? 0.3 : 0.5) : Number(d.b);
      const r = Number((narrow && d.near) || d.r || CHANNEL), [x, z] = out(at0), guestTag = d.on === "guest";
      const put = (q: V3) => project(view, guestTag ? beyond(q) : q, b);
      const [px, py] = put([x * r, Number(d.y ?? 0.02), z * r]);
      el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      if (d.rule) {
        const [r0, r1] = ((narrow && d.ruleNear) || d.rule).split(" ").map(Number);
        set(l, put([x * r0, 0, z * r0]), put([x * r1, 0, z * r1]));
      }
      if (d.out !== undefined) {
        // off the board, in the direction from its middle
        const [fx, fz] = out(view.far), near = x * fx + z * fz < 0.1;
        if (rows) {
          if (d.in!.split(" ").includes(id)) row.push({ el, l, px, py, up: x * fx + z * fz > -0.2, w: widths.get(el) ?? 0, x: px, guest: guestTag });
          continue;
        }
        // on the reader's side the name has to clear the thickness of the board as well
        const reach = (E + (near ? 0.24 : 0.15)) / Math.max(Math.abs(x), Math.abs(z)), q = put([x * reach, near ? -EARTH_H : 0, z * reach]), [nx, ny] = (d.nudge ?? "0 0").split(" ").map((v) => Number(v) * Math.exp(view.zoom)), qy = q[1] + ny;
        q[0] += nx;
        const wide = widths.get(el) ?? 0, qx = q[0] < px ? Math.max(clear + wide + 14, q[0]) : Math.min(W - wide - 32, q[0]);
        el.style.setProperty("--dx", `${(qx - px).toFixed(1)}px`);
        el.style.setProperty("--dy", `${(qy - py).toFixed(1)}px`);
        set(l, [px + (qx - px) * 0.1, py + (qy - py) * 0.1], [qx, qy]);
        el.dataset.side = qx < px - 30 ? "left" : qx > px + 30 ? "right" : qy < py ? "up" : "down";
      }
    }
    for (const up of [true, false]) {
      const set1 = row.filter((q) => q.up === up).sort((p, q) => p.x - q.x);
      if (!set1.length) continue;
      const guestRow = set1[0].guest, edge = [-E, E].flatMap((x) => [-E, E].map((z) => { const q: V3 = [x, up ? 0 : -EARTH_H, z]; return project(view, guestRow ? beyond(q) : q, b); }));
      const y = up ? Math.min(...edge.map((q) => q[1])) - 32 : Math.max(...edge.map((q) => q[1])) + 30, gap = 12;
      // beside Wuhan's board lies the other one, and no name runs onto it
      const most = guestRow && up ? Math.min(W - 14, project(view, [-out(view.far - 90)[0] > 0 ? -E : E, 0, E], b)[0] - 8) : W - 14;
      // pushed apart to the right, then back from the side of the stage
      set1.forEach((q, i) => (q.x = Math.max(q.x, 14 + q.w / 2, i ? set1[i - 1].x + (set1[i - 1].w + q.w) / 2 + gap : 0)));
      for (let i = set1.length - 1; i >= 0; i--) set1[i].x = Math.min(set1[i].x, i === set1.length - 1 ? most - set1[i].w / 2 : set1[i + 1].x - (set1[i + 1].w + set1[i].w) / 2 - gap);
      // no room for all of them: the names keep to the left side of the stage
      set1.forEach((q, i) => (q.x = Math.max(q.x, i ? set1[i - 1].x + (set1[i - 1].w + q.w) / 2 + 6 : 14 + q.w / 2)));
      for (const q of set1) {
        q.el.style.setProperty("--dx", `${(q.x - q.px).toFixed(1)}px`);
        q.el.style.setProperty("--dy", `${(y - q.py).toFixed(1)}px`);
        q.el.dataset.side = up ? "above" : "below";
        set(q.l, [q.px + (q.x - q.px) * 0.08, q.py + (y - q.py) * 0.08], [q.x, y + (up ? 22 : -22)]);
      }
    }
  }

  let raf = 0, seen = false, last = 0;
  const frame = (ms: number) => {
    raf = 0;
    if (!seen || document.hidden) return (last = 0), undefined;
    const dt = last ? Math.min(50, ms - last) : 16;
    last = ms;
    for (const m of [...moves]) {
      m.t += dt;
      const k = Math.min(1, Math.max(0, (m.t - m.wait) / m.dur));
      if (m.t >= m.wait) m.step(k >= 1 ? 1 : m.ease(k));
      if (k >= 1) moves = moves.filter((q) => q !== m);
    }
    // a run of long frames, and the picture is drawn a little less finely from then on
    slow = dt > 26 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 12 && sharp > 0.55) {
      sharp *= 0.78;
      slow = 0;
      const dpr = Math.max(1, Math.min(2, devicePixelRatio || 1) * sharp);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const f = 1 - Math.exp(-dt / 160), dx = hand.tx - hand.x, dy = hand.ty - hand.y;
    hand.x += dx * f;
    hand.y += dy * f;
    draw();
    // nothing moves: nothing is drawn
    if (moves.length || Math.abs(dx) + Math.abs(dy) > 0.002) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const wake = () => {
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  if (matchMedia("(hover: hover)").matches)
    stage.addEventListener("pointermove", (e) => {
      if (still.matches) return;
      const r = stage.getBoundingClientRect();
      hand.tx = ((e.clientX - r.left) / W) * 2 - 1;
      hand.ty = 1 - ((e.clientY - r.top) / H) * 2;
      wake();
    });
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) open();
    wake();
  }).observe(stage);
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(() => {
    paintMode();
    wake();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });

  // ---- the pose follows the page
  const read = () => {
    const mark = innerHeight * 0.6;
    let i = 0;
    steps.forEach((s, j) => {
      if (s.getBoundingClientRect().top <= mark) i = j;
    });
    take(i);
    document.documentElement.toggleAttribute("data-past-opening", root.getBoundingClientRect().bottom < 80);
  };
  let due = 0;
  addEventListener("scroll", () => (due ||= requestAnimationFrame(() => ((due = 0), read()))), { passive: true });
  new ResizeObserver(() => {
    moves = moves.filter((m) => m.key !== "view");
    arrived = true;
    measure();
    wake();
  }).observe(stage);

  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  paintMode();
  // the texts that step back do so at once, not in a fade, when the page is first taken over
  root.setAttribute("data-cold", "");
  root.setAttribute("data-live", "");
  setTimeout(() => root.removeAttribute("data-cold"), 120);
  root.dataset.pose = "0";
  root.dataset.view = poses[0];
  steps[0]?.toggleAttribute("data-on", true);
  says[0]?.toggleAttribute("data-on", true);
  if (still.matches) root.setAttribute("data-open", "");
  measure();
  read();
  requestAnimationFrame(() => requestAnimationFrame(() => root.setAttribute("data-drawn", "")));
  // for the pictures taken of this page: every move at its end
  (root as HTMLElement & { board?: unknown }).board = {
    take,
    finish: () => {
      open();
      root.setAttribute("data-open", "");
      for (const m of moves) m.step(1);
      moves = [];
      wake();
    },
    time: () => {
      const a = performance.now(), px = new Uint8Array(4);
      for (let i = 0; i < 20; i++) draw();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return (performance.now() - a) / 20;
    },
  };
}
