/**
 * The opening of the supply study as one long take (components/supply/Opening.astro): a carrier at a berth in the
 * low sun, up through the cloud to the whole Gulf, the strait falling quiet, the pipelines and columns, the ships no
 * receiver sees, and a question. The scroll, the lines and the controls are scripts/opening.ts.
 */
import { DAYS, KEYS, LANES, LENS, PIPES, PORTS, SEAS, VIA, type LL } from "../../data/forms/supply";
import { cssVar, runOpening, type Stage } from "../opening";
import { onScreen, type V3 } from "../gl";
import { between, through, clamp01, lerp, logStep, METRES, smooth, view, world, type Key, type View } from "./camera";
import { CLOUDS, Scene, type Column, type Frame, type Layer, type ShipDraw } from "./scene";
import { Port } from "./port";

interface Data {
  start: string;
  total: number[];
  tanker: number[];
  container: number[];
  dry: number[];
  outlets: { months: string[]; yanbu: number[]; fujairah: number[]; ceyhan: number[] };
  ports: Record<string, [number, number]>;
  /** tonnes of tanker cargo per tanker transit in 2025, to draw the outlets' loadings as ships */
  perShip: number;
  /** EIA's oil flow as a share of the same quarter of 2025: [quarter start, share] */
  eia: [string, number][];
  base: Record<string, number>;
}

const DAY = 864e5;
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const RAD = Math.PI / 180;
const sunAt = (az: number, alt: number): V3 => [Math.sin(az * RAD) * Math.cos(alt * RAD), Math.sin(alt * RAD), -Math.cos(az * RAD) * Math.cos(alt * RAD)];
/** the evening sun in the west-south-west; by night the moon, higher */
const SUN = sunAt(273, 6.5), MOON = sunAt(276, 17);

/** a lane as evenly spaced points of the world, for placing ships along it */
function resample(path: LL[], step = 0.02) {
  const p = path.map(world);
  const cr = (a: number, b: number, c: number, d: number, t: number) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const pts: [number, number][] = [];
  for (let k = 0; k + 1 < p.length; k++) {
    const [a, b, c, d] = [p[Math.max(0, k - 1)], p[k], p[k + 1], p[Math.min(p.length - 1, k + 2)]];
    for (let i = 0; i < 20; i++) pts.push([cr(a[0], b[0], c[0], d[0], i / 20), cr(a[1], b[1], c[1], d[1], i / 20)]);
  }
  pts.push(p[p.length - 1]);
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1], n = Math.max(2, Math.ceil(total / step));
  const out = new Float32Array((n + 1) * 2);
  for (let i = 0, j = 0; i <= n; i++) {
    const s = (i / n) * total;
    while (j < len.length - 2 && len[j + 1] < s) j++;
    const t = (s - len[j]) / (len[j + 1] - len[j] || 1);
    out[i * 2] = lerp(pts[j][0], pts[j + 1][0], t);
    out[i * 2 + 1] = lerp(pts[j][1], pts[j + 1][1], t);
  }
  return { pts: out, n, len: total };
}

/** the share of Hormuz traffic drawn on each Gulf lane (the lanes are schematic; only the total is data) */
const SPLIT: Record<string, number> = { tanura: 0.27, kuwait: 0.12, basra: 0.18, laffan: 0.17, jebel: 0.18, abbas: 0.08 };
const MAX = 1600;
/** ships drawn for one transit a day */
const K = 3.2;

export async function initSupply(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("canvas[data-relief]");
  const json = root.querySelector<HTMLScriptElement>("script[data-supply]");
  if (!canvas || !json) return;
  const D = JSON.parse(json.textContent || "{}") as Data;
  const zh = root.dataset.lang === "zh";
  const small = Math.min(innerWidth, innerHeight) < 760;
  const dark = () => document.documentElement.dataset.mode === "dark";
  let scene: Scene;
  let port: Port;
  try {
    scene = await Scene.make(canvas, small);
    scene.night = dark() ? 1 : 0;
    await scene.load("port");
    await scene.load("coast");
    port = await Port.make(scene, dark() ? MOON : SUN);
  } catch (e) {
    console.warn(e);
    root.dataset.flat = "";
    root.dataset.nogl = "";
    return;
  }
  const lanes = Object.fromEntries(Object.entries(LANES).map(([k, v]) => [k, resample(v)])) as Record<string, ReturnType<typeof resample>>;

  // ---------------------------------------------------------------- the calendar
  const start = Date.parse(D.start);
  const dayOf = (s: string) => Math.round((Date.parse(s) - start) / DAY);
  const last = D.total.length - 1;
  const at3 = (a: number[], d: number) => {
    const i = Math.max(1, Math.min(last - 1, Math.round(d)));
    return (a[i - 1] + a[i] + a[i + 1]) / 3;
  };
  const perDay = (key: "yanbu" | "fujairah" | "ceyhan", d: number) => {
    const m = new Date(start + d * DAY).toISOString().slice(0, 7);
    const i = Math.max(0, D.outlets.months.indexOf(m));
    return D.outlets[key][i] / 30 / D.perShip;
  };
  const eiaShare = (d: number) => {
    const s = new Date(start + d * DAY).toISOString().slice(0, 10);
    let got = 0;
    for (const [from, share] of D.eia) if (s >= from) got = share;
    return got;
  };
  const quarterOf = (d: number) => {
    const t = new Date(start + d * DAY);
    return `${Math.floor(t.getUTCMonth() / 3) + 1}Q${String(t.getUTCFullYear()).slice(2)}`;
  };

  // ---------------------------------------------------------------- ships on the lanes, fixed seats on each
  type Seat = { lane: string; u: number; v: number; back: boolean; off: number; type: number; rank: number; kind: "gulf" | "out" | "dark" };
  const seats: Seat[] = [];
  let seed = 1;
  const seat = (lane: string, rank: number, kind: Seat["kind"]) => {
    const k = seed++;
    seats.push({ lane, u: rand(k), v: 0.8 + rand(k + 7) * 0.4, back: rand(k + 13) < 0.5, off: (rand(k + 23) - 0.5) * 2, type: rand(k + 31), rank, kind });
  };
  for (const [lane, share] of Object.entries(SPLIT)) for (let i = 0; i < Math.round(330 * share); i++) seat(lane, i, "gulf");
  for (const [lane, n] of [["yanbu", 40], ["yanbuNorth", 24], ["fujairah", 24], ["ceyhan", 24]] as const) for (let i = 0; i < n; i++) seat(lane, i, "out");
  for (const [lane, share] of Object.entries(SPLIT)) for (let i = 0; i < Math.round(160 * share); i++) seat(lane, i, "dark");

  const P = new Float32Array(MAX * 4), S = new Float32Array(MAX * 4);
  function fleet(v: View, day: number, time: number, ghosts: number, outlets: number): ShipDraw {
    const total = at3(D.total, day), tanker = at3(D.tanker, day) / Math.max(1, total), box = at3(D.container, day) / Math.max(1, total), dry = at3(D.dry, day) / Math.max(1, total);
    const gulf = total * K;
    const ghost = ghosts > 0 ? Math.max(0, eiaShare(day) * (D.base[quarterOf(day)] ?? 0) - total) * K * ghosts : 0;
    const out: Record<string, number> = { yanbu: perDay("yanbu", day) * K * 0.62, yanbuNorth: perDay("yanbu", day) * K * 0.38, fujairah: perDay("fujairah", day) * K, ceyhan: perDay("ceyhan", day) * K };
    let n = 0;
    for (const s of seats) {
      const want = s.kind === "gulf" ? gulf * SPLIT[s.lane] : s.kind === "dark" ? ghost * SPLIT[s.lane] : out[s.lane] * outlets;
      const a = clamp01(want - s.rank);
      if (a <= 0.01 || n >= MAX) continue;
      const L = lanes[s.lane];
      let u = (s.u + (time * 0.05 * s.v) / L.len) % 1;
      if (s.back) u = 1 - u;
      const x = u * L.n, i = Math.min(L.n - 1, Math.floor(x)), f = x - i;
      const ax = L.pts[i * 2], az = L.pts[i * 2 + 1], bx = L.pts[i * 2 + 2], bz = L.pts[i * 2 + 3];
      let dx = bx - ax, dz = bz - az;
      const l = Math.hypot(dx, dz) || 1;
      [dx, dz] = [dx / l, dz / l];
      if (s.back) [dx, dz] = [-dx, -dz];
      const side = (s.back ? -1 : 1) * 0.006 + s.off * 0.008;
      const px = lerp(ax, bx, f) - dz * side, pz = lerp(az, bz, f) + dx * side;
      const ends = clamp01(u * 18) * clamp01((1 - u) * 18);
      const type = s.kind === "out" ? 0 : s.type < tanker ? 0 : s.type < tanker + box ? 1 : s.type < tanker + box + dry ? 2 : 3;
      P.set([px - v.eye[0], 0.0006 - v.eye[1], pz - v.eye[2], Math.atan2(dz, dx)], n * 4);
      S.set([s.kind === "dark" ? 1.25 : type === 0 ? 1.15 : 0.95, s.kind === "dark" ? 3 : type, a * ends, s.kind === "dark" ? 1 : 0], n * 4);
      n++;
    }
    return { p: P, s: S, n };
  }

  // ---------------------------------------------------------------- labels, readouts, the strip
  /** as `hang` (scripts/opening.ts), with the label's width measured once instead of read back every frame */
  function put(m: (typeof marks)[number], s: { x: number; y: number } | null, o: number, vw: number) {
    const vis = !!s && o > 0.01 && s.x > 0 && s.x < vw;
    if (vis !== m.vis) m.el.style.visibility = (m.vis = vis) ? "visible" : "hidden";
    if (!s || !vis) return;
    if (!m.w) (m.w = m.tag.offsetWidth), (m.h = m.tag.offsetHeight);
    m.el.style.opacity = o.toFixed(3);
    m.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
    // the tag hangs right of its stem, and slides back where the screen ends
    m.tag.style.translate = `${Math.min(-8, vw - 12 - s.x - m.w).toFixed(1)}px 0`;
  }
  const marks = Array.from(root.querySelectorAll<HTMLElement>("[data-place]")).map((el) => {
    const id = el.dataset.place!;
    const p = PORTS.find((q) => q.id === id);
    const sea = SEAS[Number(id.slice(4))];
    const tag = el.lastElementChild as HTMLElement;
    return { el, tag, at: (p?.at ?? sea?.at) as LL, port: p, sea, value: el.querySelector<HTMLElement>("[data-val]"), w: 0, h: 0, vis: false };
  });
  const note = root.querySelector<HTMLElement>("[data-note]");
  const notes = Array.from(root.querySelectorAll<HTMLElement>("[data-note-for]"));
  const dateEl = root.querySelector<HTMLElement>("[data-date]"), countEl = root.querySelector<HTMLElement>("[data-count]");
  const guess = root.querySelector<HTMLElement>("[data-guess]");
  const captions = Array.from(root.querySelectorAll<HTMLElement>(".lines li"));
  // measured when the line on screen changes, never frame by frame
  let floor = 0, floorFor = -9, film = -1;
  const darkBtn = root.querySelector<HTMLButtonElement>("[data-dark]");
  const line = new Timeline(root.querySelector<HTMLCanvasElement>("canvas[data-timeline]")!, D);

  let ghosts = 0, ghostsOn = false, manual: number | null = null, manualAt = 0, lastAt = 0, clock = 0, shownDay = dayOf(DAYS[0][0]), lastStep = -2;
  let wide = true;
  darkBtn?.addEventListener("click", () => {
    ghostsOn = !ghostsOn;
    darkBtn.setAttribute("aria-pressed", String(ghostsOn));
    stage?.kick();
  });
  line.onScrub = (d) => {
    manual = d;
    manualAt = lastAt;
    stage?.kick();
  };

  /** the camera at a place in the scroll */
  const keyAt = (at: number, still: boolean): Key => {
    const keys = wide ? KEYS.wide : KEYS.tall;
    const k = Math.min(keys.length - 2, Math.floor(at)), f = clamp01(at - k);
    const t = smooth(clamp01(f / 0.7)), via = (wide ? VIA.wide : VIA.tall)[k];
    const c = via ? through(keys[k], via, keys[k + 1], t) : between(keys[k], keys[k + 1], t);
    if (still) return c;
    // while it holds, the camera keeps turning a little
    const hold = clamp01((f - 0.7) / 0.3);
    c.yaw += hold * 3;
    c.dist *= 1 - hold * 0.025;
    if (at < 0.05) {
      c.yaw += Math.sin(clock * 0.045) * 4;
      c.dist *= 1 - 0.07 * smooth(clamp01(clock / 45));
    }
    return c;
  };

  let pipesDone = false;
  const draw = (at: number, st: Stage, dt: number, warm = false) => {
    if (root.getBoundingClientRect().bottom < 0) return false;
    lastAt = at;
    clock += st.still ? 0 : dt;
    scene.time = clock;
    scene.night = dark() ? 1 : 0;
    const bg = cssVar(root, "--sc-deep") || "#12324a";
    scene.mapBg = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16) / 255) as V3;
    const lines = DAYS.length - 1;
    const k = Math.min(lines - 1, Math.max(0, Math.floor(at))), f = clamp01(at - k);
    const step = at < 0.12 ? -1 : k;
    const cam = keyAt(at, st.still);
    const v = view(cam, st.vw / st.vh);
    const cine = 1 - logStep(v.dist, 3e4, 4e5);
    const exag = 1 + 6 * logStep(v.dist, 1.2e4, 3.5e5);

    // which day is on the stage
    if (manual !== null && Math.abs(at - manualAt) > 0.06) manual = null;
    let day: number;
    if (manual !== null) day = manual;
    else if (at < 0.12) {
      const a = dayOf(DAYS[0][0]), b = dayOf(DAYS[0][1]);
      day = a + ((clock * 4) % (b - a));
    } else {
      const [from, to] = DAYS[k + 1];
      day = lerp(dayOf(from), dayOf(to), clamp01((f - 0.16) / 0.7));
    }
    day = Math.max(0, Math.min(last, day));
    shownDay += (day - shownDay) * (st.still || manual !== null ? 1 : 1 - Math.exp(-dt * 7));
    if (Math.abs(shownDay - day) > 120) shownDay = day;

    const wanted = step === 6 ? (ghostsOn || f > 0.45 ? 1 : 0) : ghostsOn && step >= 2 ? 1 : 0;
    ghosts += (wanted - ghosts) * (1 - Math.exp(-dt * 4));
    const pipes = step > 4 ? 1 : step === 4 ? clamp01((f - 0.35) / 0.45) : 0;
    const pipeAlpha = step === 4 || step === 5 ? 1 : step >= 6 ? 0.55 : 0;
    const outlets = step === 4 || step === 5 ? 1 : step >= 6 ? 0.6 : 0.25;
    const colAlpha = step === 5 ? clamp01((f - 0.2) / 0.2) * (1 - clamp01((f - 0.94) / 0.06)) : 0;
    const grow = smooth(clamp01((f - 0.3) / 0.4));
    if (pipes > 0 && scene.has("arabia") && !pipesDone) {
      scene.buildPipes(PIPES, 7);
      pipesDone = true;
    }

    const columns: Column[] = [];
    const tops: Record<string, number> = {};
    if (colAlpha > 0.01) {
      for (const p of PORTS) {
        const q = D.ports[p.id];
        if (!q) continue;
        const h = (m: number) => Math.max(0.004, (m / 1e6 / 75) * 0.95);
        const col: V3 = p.out ? [1.0, 0.74, 0.2] : [0.93, 0.24, 0.12];
        columns.push({ at: p.at, height: 0.003, width: 0.085, color: [0.07, 0.04, 0.03], kind: 2 });
        columns.push({ at: p.at, height: h(q[0]) * grow, width: 0.052, color: col, kind: 1 });
        columns.push({ at: p.at, height: h(q[1]) * grow, width: 0.033, color: col, kind: 0 });
        tops[p.id] = Math.max(h(q[0]), h(q[1])) * grow;
      }
    }

    const shipPx = lerp(wide ? 11 : 9, wide ? 5.5 : 4.5, logStep(v.dist, 6e5, 3e6));
    // thinner when looked straight down on, where a sheet reads as a smear
    const clouds = (1 - logStep(Math.max(1, v.alt), 4e4, 1.3e5)) * (0.22 + 0.78 * clamp01((cam.pitch - 55) / 22))
      // from the ground the sky's own clouds are enough: the sheets are for flying up through
      * logStep(Math.max(1, v.alt), 600, 2600);
    // inside a sheet the view goes white for a moment
    const veil = st.still ? 0 : Math.max(...CLOUDS.map((c) => Math.exp(-(((v.alt - c) / 330) ** 2)))) * 0.38 * clouds;
    const frame: Frame = {
      cine,
      exag,
      // the air clears as the camera climbs, so the far shore comes into sight before it is looked down on
      haze: Math.max(16000, v.dist * 7, 2.4e5 * logStep(v.dist, 1.5e3, 2.5e4)),
      sun: scene.night ? MOON : SUN,
      dim: step === 7 ? 0.6 : 0,
      ships: fleet(v, shownDay, clock, ghosts, outlets),
      shipPx,
      // the day's traffic comes into sight as the camera lifts off the line it was following
      shipAlpha: logStep(v.dist, 2.5e3, 9e3),
      cssH: st.vh,
      pipes: Object.fromEntries(PIPES.map((q) => [q.id, pipes])),
      pipeAlpha,
      columns,
      colAlpha,
      veil,
      clouds: st.still ? 0 : clouds,
      port,
      portAlpha: v.dist < 1.5e5 ? 1 : 0,
      // the tankers under way come on with the reading, and a little on their own
      sail: st.still ? 0 : 260 * clamp01(at - 1.2) + 3 * Math.min(clock, 40),
    };
    scene.draw(v, frame);
    if (warm) return true;
    // the wider land may still be on its way when the reader gets there: say so (components/Waiting.astro)
    const lack = v.dist > 2e4 && !(scene.has("west") && scene.has("strait") && scene.has("arabia"));
    if (lack !== root.hasAttribute("data-busy")) lack ? root.setAttribute("data-busy", zh ? "海湾的地形还在路上|430" : "The wider Gulf is on its way|430") : root.removeAttribute("data-busy");

    // ---- what is written over it
    if (Math.abs(cine - film) > 0.004) root.style.setProperty("--film", (film = cine).toFixed(3));
    const d = new Date(start + Math.round(shownDay) * DAY);
    const count = D.total[Math.max(0, Math.min(last, Math.round(shownDay)))];
    const label = zh ? `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日` : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    if (dateEl && dateEl.textContent !== label) dateEl.textContent = label;
    if (countEl && countEl.textContent !== String(count)) countEl.textContent = String(count);
    line.draw(shownDay, ghosts > 0.5);
    root.toggleAttribute("data-hud", step >= 2 && at >= 2.3);

    // where the caption begins, from the top of the stage: labels stay above it
    if (floorFor !== step) {
      floorFor = step;
      floor = st.vw < 768 && step >= 0 && captions[step] ? captions[step].getBoundingClientRect().top - canvas.getBoundingClientRect().top - 8 : st.vh;
    }
    const shown: { m: (typeof marks)[number]; x: number; y: number }[] = [];
    for (const m of marks) {
      const y = (Math.max(0, scene.elevation(m.at)) * exag) / METRES + 0.02 + (m.port ? tops[m.port.id] ?? 0 : 0);
      const [x, z] = world(m.at);
      const s = onScreen(v.M, [x - v.eye[0], y - v.eye[1], z - v.eye[2]], st.vw, st.vh);
      let o = 0;
      if (m.sea) o = v.dist >= (m.sea.from ?? 0) && v.dist <= (m.sea.to ?? 1e12) && at >= 2.4 ? (step === 7 ? 0.4 : 1) : 0;
      else if (m.port) {
        if (step === 4) o = m.port.out ? clamp01((f - 0.5) / 0.15) : 0;
        else if (step === 5) o = m.port.out || ["laffan", "tanura", "basra", "jubail"].includes(m.port.id) ? clamp01((f - 0.45) / 0.2) : 0;
      }
      if (m.value && m.port && o > 0) {
        const q = D.ports[m.port.id];
        const t = q && step === 5 ? `${Math.round(q[0] / 1e6)} → ${Math.round(q[1] / 1e6)} ${zh ? "百万吨" : "Mt"}` : "";
        if (m.value.textContent !== t) (m.value.textContent = t), (m.w = 0);
      }
      put(m, s, s && s.y > floor ? 0 : o, st.vw);
      if (m.port && s && o > 0.01 && s.x > 0 && s.x < st.vw) shown.push({ m, x: s.x, y: s.y });
    }
    // from the lowest point up, each label takes the shortest stem that clears the ones already placed
    const placed: [number, number, number, number][] = [];
    for (const { m, x, y } of shown.sort((a, b) => b.y - a.y)) {
      if (!m.w) (m.w = m.tag.offsetWidth), (m.h = m.tag.offsetHeight);
      const left = x + Math.min(-8, st.vw - 12 - x - m.w);
      let stem = 26;
      for (let tries = 0; tries < 6; tries++) {
        const hit = placed.find((q) => left < q[2] && left + m.w > q[0] && y - stem - m.h < q[3] && y - stem > q[1]);
        if (!hit) break;
        stem = y - hit[1] + 4;
      }
      placed.push([left, y - stem - m.h, left + m.w, y - stem]);
      m.el.style.setProperty("--stem", `${stem.toFixed(0)}px`);
    }
    if (step !== lastStep) {
      lastStep = step;
      root.dataset.step = String(step);
      for (const n of notes) n.hidden = Number(n.dataset.noteFor) !== step;
      if (note) note.hidden = step < 0 || step === 1;
    }
    if (guess) {
      const on = step === 7 && f > 0.08;
      guess.toggleAttribute("data-on", on);
      guess.inert = !on;
    }
    return !st.still;
  };

  const stage = runOpening(root, {
    lens: LENS,
    size: ({ vw, vh, fine }) => {
      wide = vw / vh > 1.05;
      // no more than about two million pixels of film: the words over it are HTML and stay sharp
      scene.size(vw, vh, Math.min(devicePixelRatio || 1, small ? 1.6 : 1.5, Math.sqrt(2.1e6 / (vw * vh))) * fine);
      line.size();
      floorFor = -9;
      for (const m of marks) m.w = 0;
    },
    recolour: () => {
      scene.night = dark() ? 1 : 0;
      port.setSun(scene.night ? MOON : SUN);
    },
    draw,
  });
  // Before anyone sees the film, draw along it once into a single pixel. The card then compiles what each part needs
  // behind the still picture and its waiting mark, instead of stalling the first frames of the scroll.
  if (stage && !stage.still) {
    const gl = scene.gl;
    const next = () => new Promise(requestAnimationFrame);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, 1, 1);
    for (const at of [0, 1.7, 2.6, 3.5, 5.7, 7.6]) {
      draw(at, stage, 0, true);
      await next();
    }
    const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    for (let i = 0; done && i < 120 && gl.clientWaitSync(done, 0, 0) === gl.TIMEOUT_EXPIRED; i++) await next();
    gl.deleteSync(done);
    gl.disable(gl.SCISSOR_TEST);
    await letters(root);
  }
  root.dataset.ready = "";
  stage?.kick();
  // the rest comes once the berth stands: its satellite picture, then the Gulf, the strait and the whole peninsula
  const drape = (name: Layer) => scene.drape(name, stage?.still).then(() => stage?.kick(), (e) => console.warn(e));
  void (async () => {
    await drape("port");
    await drape("coast");
    for (const name of ["west", "strait", "arabia"] as const) {
      await scene.load(name);
      stage?.kick();
      await drape(name);
    }
  })();
}

/**
 * The page's own letters, brought in behind the waiting mark. While a scene is awaited the page is set in system fonts
 * (html[data-wait], styles/base.css). Putting its own back lays the whole report out again, and so does every subset
 * that arrives; left to `data-ready` that falls on the reader's first scroll, as does the first sight of a hidden line.
 */
async function letters(root: HTMLElement) {
  document.documentElement.removeAttribute("data-wait");
  const later = "0123456789 年月日百万吨→ Mt";
  const asked = Array.from(root.querySelectorAll<HTMLElement>("*"))
    .filter((el) => Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) && !el.closest("script"))
    .map((el) => {
      const s = getComputedStyle(el);
      return document.fonts.load(`${s.fontStyle} ${s.fontWeight} 16px ${s.fontFamily}`, el.textContent + later);
    });
  // on a slow line the reader is not kept waiting for type
  await Promise.race([Promise.allSettled(asked).then(() => document.fonts.ready), new Promise((done) => setTimeout(done, 2500))]);
}

/** the two years of daily transits under the stage; drag it to set the day */
class Timeline {
  private g: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private shown = -1;
  private ghosts = false;
  private ink = "";
  onScrub: (day: number) => void = () => {};
  constructor(private c: HTMLCanvasElement, private D: Data) {
    this.g = c.getContext("2d")!;
    const set = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      this.onScrub(Math.round(clamp01((e.clientX - r.left) / r.width) * (D.total.length - 1)));
    };
    c.addEventListener("pointerdown", (e) => {
      c.setPointerCapture(e.pointerId);
      set(e);
      e.preventDefault();
    });
    c.addEventListener("pointermove", (e) => c.hasPointerCapture(e.pointerId) && set(e));
    c.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1, PageDown: -30, PageUp: 30 }[e.key];
      if (d) {
        e.preventDefault();
        this.onScrub(Math.max(0, Math.min(D.total.length - 1, this.shown + d)));
      }
    });
  }
  size() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.w = this.c.clientWidth;
    this.h = this.c.clientHeight;
    this.c.width = Math.round(this.w * dpr);
    this.c.height = Math.round(this.h * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the canvas has been cleared: draw again, in whatever ink the page now asks for
    this.shown = -1;
    this.ink = "";
    this.shown = -1;
  }
  draw(day: number, ghosts: boolean) {
    const d = Math.round(day);
    if ((d === this.shown && ghosts === this.ghosts) || !this.w) return;
    this.shown = d;
    this.ghosts = ghosts;
    this.c.setAttribute("aria-valuenow", String(d));
    const { g, w, h, D } = this, n = D.total.length, max = 130;
    const x = (i: number) => (i / (n - 1)) * w, y = (v: number) => h - 2 - (v / max) * (h - 12);
    const ink = (this.ink ||= cssVar(this.c, "color") || "#f4f1ea");
    g.clearRect(0, 0, w, h);
    const area = (from: number, to: number, alpha: number) => {
      g.beginPath();
      g.moveTo(x(from), h);
      for (let i = from; i <= to; i++) g.lineTo(x(i), y(D.total[i]));
      g.lineTo(x(to), h);
      g.closePath();
      g.globalAlpha = alpha;
      g.fillStyle = ink;
      g.fill();
      g.globalAlpha = 1;
    };
    area(0, d, 0.75);
    area(d, n - 1, 0.22);
    if (ghosts) {
      g.beginPath();
      g.setLineDash([3, 3]);
      g.lineWidth = 1.5;
      g.strokeStyle = "#f0b25c";
      let pen = false;
      const start = Date.parse(D.start);
      for (const [from, share] of D.eia) {
        const a = Math.round((Date.parse(from) - start) / DAY), b = Math.min(n - 1, a + 91);
        if (a >= n || share <= 0) continue;
        const v = D.base[`${Math.floor(new Date(from).getUTCMonth() / 3) + 1}Q26`] * share;
        if (!pen) g.moveTo(x(a), y(v));
        else g.lineTo(x(a), y(v));
        g.lineTo(x(b), y(v));
        pen = true;
      }
      g.stroke();
      g.setLineDash([]);
    }
    g.fillStyle = "#f0b25c";
    g.fillRect(x(d) - 1, 0, 2, h);
  }
}
