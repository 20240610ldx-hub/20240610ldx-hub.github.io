/**
 * The stage of the study's opening: two railway lines running to a horizon with a red sun on it. How far each train has
 * gone is its country's GDP per head that year (Maddison Project 2023), so the gap on screen is the gap in the data.
 * The scroll keys the camera to the narration: the line at dawn, the factories of the thirties, the war, a model
 * kitchen in Moscow, the promise of 1961, a compartment with its curtains drawn, the end of the rails, a flag coming
 * down, and a third train passing where the first one stopped. Canvas 2D, flat colour, no pictures to wait for.
 */
import { runOpening, clamp01, cssVar, type Stage } from "../opening";

interface Series {
  years: number[];
  su: (number | null)[];
  us: (number | null)[];
  cn: (number | null)[];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
/** eased through [place, value] keys */
const keyed = (at: number, keys: readonly (readonly [number, number])[]) => {
  if (at <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [a, v] = keys[i];
    if (at <= a) {
      const [a0, v0] = keys[i - 1];
      return lerp(v0, v, ease((at - a0) / (a - a0)));
    }
  }
  return keys[keys.length - 1][1];
};
/** 0 → 1 between a and b, 1 until c, back to 0 at d */
const bump = (x: number, a: number, b: number, c: number, d: number) => ease(clamp01((x - a) / (b - a))) * (1 - ease(clamp01((x - c) / (d - c))));

const YEAR = [[0, 1928], [1.05, 1928], [1.92, 1937], [2.08, 1941], [2.85, 1946], [3.2, 1959], [4.02, 1959], [4.2, 1961], [4.92, 1970], [5.12, 1975], [5.92, 1985], [6.12, 1985], [6.92, 1991], [8.12, 1991], [8.3, 2008], [8.62, 2013], [8.95, 2022]] as const;
const CAM_Y = [[0, 7.2], [1, 4.5], [2.2, 3.9], [3, 4.4], [5.9, 4.1], [6.2, 7.4], [7, 7.4], [8.1, 5.6], [8.3, 9]] as const;
const HZ = [[0, 0.5], [1, 0.47], [8.1, 0.47], [8.3, 0.43]] as const;
/** how far behind the Soviet engine the eye stands; in the last shot it falls back to watch the Chinese one pass */
const BACK = [[0, 42], [1, 27], [2.2, 25], [5, 29], [6.2, 33], [7, 33], [8.1, 30], [8.3, 44]] as const;

/** a repeatable scatter of 0..1 */
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** what stands beside the line: sheds with chimneys in the thirties, five-storey blocks from the late fifties */
const TOWN = Array.from({ length: 120 }, (_, i) => {
  const z = 36 + i * 9.5 + rnd(i) * 7;
  const block = z > 260 && rnd(i + 7) > 0.45;
  return {
    z,
    // on the left they stand well back: the words are there
    x: i % 2 ? -(25 + rnd(i + 3) * 30) : 15 + rnd(i + 3) * 20,
    w: 4 + rnd(i + 5) * 6,
    h: block ? 6 + rnd(i + 9) * 3 : 2.4 + rnd(i + 9) * 3.6,
    block,
    born: block ? 1957 + rnd(i + 11) * 18 : 1928 + rnd(i + 11) * 10,
    chim: 1 + Math.round(rnd(i + 13) * 2),
  };
});

export function initSovietOpening(root: HTMLElement) {
  const art = root.querySelector<HTMLElement>("[data-su-art]");
  const canvas = art?.querySelector("canvas");
  const json = art?.querySelector("[data-su-series]")?.textContent;
  const ctx = canvas?.getContext("2d");
  if (!art || !canvas || !ctx || !json) return;
  const zh = root.dataset.lang === "zh";
  const series = JSON.parse(json) as Series;
  const at0 = series.years[0];
  const value = (s: (number | null)[], year: number) => {
    const k = Math.max(0, Math.min(s.length - 1, year - at0));
    const a = Math.floor(k), b = Math.min(s.length - 1, a + 1);
    // where the database has no figure the train is drawn between the nearest two, and the board says so
    let i = a, j = b;
    while (i > 0 && s[i] == null) i--;
    while (j < s.length - 1 && s[j] == null) j++;
    const va = s[i] ?? s[j] ?? 0, vb = s[j] ?? va;
    return j > i ? lerp(va, vb, clamp01((k - i) / (j - i))) : va;
  };

  const hud = {
    year: art.querySelector<HTMLElement>("[data-hud-year]"),
    su: art.querySelector<HTMLElement>("[data-hud-su]"),
    us: art.querySelector<HTMLElement>("[data-hud-us]"),
    cn: art.querySelector<HTMLElement>("[data-hud-cn]"),
    ratio: art.querySelector<HTMLElement>("[data-hud-ratio]"),
    ratioK: art.querySelector<HTMLElement>("[data-hud-ratio-k]"),
    box: art.querySelector<HTMLElement>("[data-hud]"),
    bars: Array.from(art.querySelectorAll<HTMLElement>("[data-bar]")),
  };
  const tags = Object.fromEntries(Array.from(art.querySelectorAll<HTMLElement>("[data-tag]")).map((e) => [e.dataset.tag!, e]));
  const slips = Array.from(art.querySelectorAll<HTMLElement>("[data-slip]")).map((el) => ({ el, from: Number(el.dataset.from), to: Number(el.dataset.to) }));

  let C: Record<string, string> = {};
  const colours = () => {
    const c = (n: string) => cssVar(art, `--su-${n}`);
    C = Object.fromEntries(["sky", "sky2", "ground", "field", "far", "ink", "red", "red2", "steel", "olive", "ochre", "paper", "snow", "wall", "cream", "dome"].map((n) => [n, c(n)]));
    C.font = cssVar(art, "--font-sans") || "sans-serif";
  };
  colours();

  /* What changes on the page while scrolling is written only when it differs, and text is changed in place: the
     site has :has() rules that are checked again whenever a node is inserted, and a style written and then measured
     in the same frame forces a layout. */
  const setText = (el: Element | null, v: string) => {
    if (!el) return;
    const t = el.firstChild;
    if (!(t instanceof Text)) el.textContent = v;
    else if (t.data !== v) t.data = v;
  };
  const written = new WeakMap<HTMLElement, Record<string, string>>();
  const put = (el: HTMLElement, prop: string, v: string) => {
    let w = written.get(el);
    if (!w) written.set(el, (w = {}));
    if (w[prop] !== v) el.style.setProperty(prop, (w[prop] = v));
  };
  /** the widths of the hanging labels, measured once for each size of the screen */
  const widths = new Map<HTMLElement, number>();
  document.fonts?.ready.then(() => widths.clear());
  /** hangs a label from a point on the stage, to the right of its stem, sliding back where the screen ends */
  const pin = (el: HTMLElement, at: [number, number] | null, o: number) => {
    const vis = !!at && o > 0.01 && at[0] > 0 && at[0] < W;
    put(el, "visibility", vis ? "visible" : "hidden");
    if (!at || !vis) return;
    const tag = el.lastElementChild as HTMLElement;
    let w = widths.get(tag);
    if (!w) widths.set(tag, (w = tag.offsetWidth));
    put(el, "opacity", o.toFixed(3));
    put(el, "transform", `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px)`);
    put(tag, "translate", `${Math.min(-8, W - 12 - at[0] - w).toFixed(1)}px 0`);
  };

  let W = 0, H = 0, dpr = 1, narrow = false, clock = 0;
  const size = (S: Stage) => {
    widths.clear();
    W = S.vw;
    H = S.vh;
    narrow = W < 768;
    dpr = Math.min(devicePixelRatio || 1, narrow ? 2 : 1.6) * S.fine;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };

  /** draws the stage at a place; returns where the labels hang */
  function render(g: CanvasRenderingContext2D, W: number, H: number, at: number, clock: number) {
    const narrow = W < 768;
    const year = keyed(at, YEAR);
    const su = value(series.su, Math.min(year, 1991)), us = value(series.us, year), cn = value(series.cn, year);
    const dSu = su / 40, dUs = us / 40, dCn = cn / 40;
    const war = bump(at, 2.0, 2.2, 2.85, 3.02);
    const kitchen = bump(at, 3.05, 3.28, 3.9, 4.08);
    const compartment = bump(at, 5.12, 5.3, 5.92, 6.08);
    const dusk = bump(at, 6.98, 7.18, 8.0, 8.18);
    const end = ease(clamp01((at - 8.1) / 0.3));
    const cut = ease(clamp01((at - 6.02) / 0.35));

    const hz = H * keyed(at, HZ) * (narrow ? 1.26 : 1);
    const vpx = W * (narrow ? 0.6 : 0.68);
    const f = narrow ? W * 1.22 : Math.min(W * 0.76, H * 1.3);
    const camX = narrow ? lerp(2.5, -2.6, end) : lerp(3, -2.6, end);
    const camY = keyed(at, CAM_Y) * (narrow ? 1.06 : 1);
    // the eye stays with the stopped Soviet train, and the Chinese one comes past from behind
    const camZ = dSu - keyed(at, BACK);
    const P = (x: number, y: number, z: number): [number, number] => [vpx + ((x - camX) * f) / z, hz + ((camY - y) * f) / z];

    const poly = (pts: [number, number][], fill: string) => {
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    };
    const flat = (x0: number, x1: number, y: number, z0: number, z1: number, fill: string) => {
      if (z1 <= 1.2) return;
      z0 = Math.max(1.2, z0);
      poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)], fill);
    };
    /** adds a shape to the path being built, so that many of one colour are filled at once */
    const add = (pts: [number, number][]) => {
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath();
    };
    const fillAll = (fill: string) => {
      g.fillStyle = fill;
      g.fill();
    };
    /** a box seen from behind: the side towards the eye, the roof, the back */
    const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, back: string, side: string, top: string) => {
      if (z1 <= 1.4) return;
      z0 = Math.max(1.4, z0);
      const sx = camX > x1 ? x1 : camX < x0 ? x0 : null;
      if (sx !== null) poly([P(sx, y0, z0), P(sx, y0, z1), P(sx, y1, z1), P(sx, y1, z0)], side);
      if (camY > y1) poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], top);
      poly([P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)], back);
    };

    g.save();
    // the carriage rocks while its curtains are drawn
    if (compartment > 0.5) g.translate(0, Math.sin(clock * 12) * 2.4 * compartment);

    /* sky, the sun on the horizon and its rays */
    g.fillStyle = C.sky;
    g.fillRect(-10, -10, W + 20, H + 20);
    const sunY = hz - H * (narrow ? 0.045 : 0.075), sunR = Math.min(W, H) * (narrow ? 0.1 : 0.078);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, hz);
    g.clip();
    g.fillStyle = C.sky2;
    const rays = 18, R = Math.hypot(W, H);
    for (let i = 0; i < rays; i++) {
      const a0 = Math.PI + (i / rays) * Math.PI, a1 = a0 + Math.PI / rays / 2;
      g.beginPath();
      g.moveTo(vpx, sunY);
      g.lineTo(vpx + Math.cos(a0) * R, sunY + Math.sin(a0) * R);
      g.lineTo(vpx + Math.cos(a1) * R, sunY + Math.sin(a1) * R);
      g.closePath();
      g.fill();
    }
    g.fillStyle = C.red;
    g.beginPath();
    g.arc(vpx, sunY, sunR, 0, Math.PI * 2);
    g.fill();
    g.restore();

    /* ground: two flat fields and the furrows that run to the vanishing point */
    g.fillStyle = C.ground;
    g.fillRect(-10, hz, W + 20, H - hz + 10);
    g.fillStyle = C.field;
    for (const [a, b] of [[-90, -52], [-34, -24], [22, 34], [48, 90]] as const) flat(a, b, 0, 2, 900, C.field);

    /* far off: a line of low hills */
    g.fillStyle = C.far;
    g.beginPath();
    g.moveTo(0, hz);
    for (let i = 0; i <= 24; i++) g.lineTo((i / 24) * W, hz - (4 + rnd(i + 40) * 16) * (H / 900));
    g.lineTo(W, hz);
    g.closePath();
    g.fill();

    /* what stands beside the line */
    for (let i = TOWN.length - 1; i >= 0; i--) {
      const t = TOWN[i], z = t.z - camZ;
      if (z < 7 || z > 260) continue;
      const grown = ease(clamp01((year - t.born) / 2));
      if (!grown) continue;
      const h = t.h * grown, x0 = t.x - t.w / 2, x1 = t.x + t.w / 2;
      if (t.block) {
        box(x0, x1, 0, h, z, z + 4, C.paper, C.far, C.ochre);
        if (z < 95) {
          g.beginPath();
          for (let r = 0; r < 5; r++)
            for (let k = 0; k < 4; k++) {
              const wx = x0 + 0.4 + (k * (t.w - 0.8)) / 4, wy = 0.5 + (r * (h - 0.6)) / 5;
              add([P(wx, wy, z), P(wx + (t.w - 0.8) / 7, wy, z), P(wx + (t.w - 0.8) / 7, wy + h / 11, z), P(wx, wy + h / 11, z)]);
            }
          fillAll(C.steel);
        }
      } else {
        for (let c = 0; c < t.chim; c++) {
          const cx = x0 + 0.8 + c * 1.5;
          box(cx - 0.3, cx + 0.3, h, h * 2.1, z + 1, z + 1.6, C.red2, C.red, C.ink);
          if (z < 130 && year < 1942)
            for (let p = 0; p < 4; p++) {
              const age = (clock * 0.12 + p / 4 + c * 0.3 + i * 0.1) % 1;
              const [px, py] = P(cx + age * 2.4, h * 2.1 + age * 3.4, z + 1);
              g.globalAlpha = 0.5 * (1 - age) * grown;
              g.fillStyle = C.ink;
              g.beginPath();
              g.arc(px, py, ((0.3 + age * 1.1) * f) / z, 0, Math.PI * 2);
              g.fill();
              g.globalAlpha = 1;
            }
        }
        box(x0, x1, 0, h, z, z + 3, C.red, C.red2, C.ink);
        const teeth = 4;
        g.beginPath();
        for (let k = 0; k < teeth; k++) {
          const a = x0 + (k * t.w) / teeth, b = a + t.w / teeth;
          add([P(a, h, z), P(b, h, z), P(a, h + 0.9, z)]);
        }
        fillAll(C.ink);
      }
    }

    /* a railway line: ballast, sleepers, two rails */
    const track = (x0: number, until: number, alpha = 1) => {
      const far = Math.min(520, until - camZ);
      if (far <= 2 || alpha <= 0) return;
      g.globalAlpha = alpha;
      flat(x0 - 1.7, x0 + 1.7, 0, 1.2, far, C.far);
      const step = 2.3;
      for (const [from, to, fill] of [[1.4, 70, C.wall], [70, 120, C.far]] as const) {
        g.beginPath();
        for (let z = Math.ceil((camZ + 1.4) / step) * step; z - camZ < Math.min(far, to); z += step) {
          const r = z - camZ;
          if (r <= from) continue;
          const r1 = Math.min(far, r + 0.6);
          add([P(x0 - 1.3, 0.04, r), P(x0 + 1.3, 0.04, r), P(x0 + 1.3, 0.04, r1), P(x0 - 1.3, 0.04, r1)]);
        }
        fillAll(fill);
      }
      for (const s of [-0.74, 0.74]) flat(x0 + s - 0.075, x0 + s + 0.075, 0.16, 1.2, far, C.ink);
      g.globalAlpha = 1;
    };
    // the line ends a little past the farthest the Soviet train ever got (1989)
    const stopAt = Math.max(...series.su.slice(0, 1992 - at0).map((v) => v ?? 0)) / 40 + 18;
    const suEnd = cut > 0 ? lerp(camZ + 520, stopAt, cut) : camZ + 520;
    track(8, camZ + 520);
    if (end > 0) track(-9, camZ + 520, end);
    track(0, at > 8.1 ? stopAt : suEnd);

    /* where the rails stop: the line as planned goes on in dashes; a buffer, drifts and a sign */
    if (cut > 0.02) {
      const z = suEnd - camZ;
      if (z > 2 && z < 400) {
        g.globalAlpha = cut * 0.75;
        for (let d = z + 4; d < 420; d += 11) for (const s of [-0.74, 0.74]) flat(s - 0.09, s + 0.09, 0.05, d, d + 5, C.red);
        g.globalAlpha = cut;
        g.fillStyle = C.snow;
        for (let k = 0; k < 9; k++) {
          const [sx, sy] = P((rnd(k) - 0.6) * 11, 0, z + 1.5 + rnd(k + 5) * 14);
          g.beginPath();
          g.ellipse(sx, sy, ((0.6 + rnd(k + 2)) * f) / (z + 8), ((0.14 + rnd(k + 3) * 0.16) * f) / (z + 8), 0, 0, Math.PI * 2);
          g.fill();
        }
        box(-1.6, -1.05, 0, 2.1, z, z + 0.6, C.ink, C.ink, C.ink);
        box(1.05, 1.6, 0, 2.1, z, z + 0.6, C.ink, C.ink, C.ink);
        box(-1.8, 1.8, 1.1, 2.2, z - 0.1, z + 0.3, C.red, C.red2, C.ink);
        box(-0.16, 0.16, 2.2, 5.2, z, z + 0.1, C.ink, C.ink, C.ink);
        box(-2.95, 2.95, 4.95, 8.25, z + 0.06, z + 0.1, "#1c1915", "#1c1915", "#1c1915");
        box(-2.7, 2.7, 5.2, 8, z, z + 0.04, "#f6eedb", "#f6eedb", "#f6eedb");
        const [tx, ty] = P(0, 6.6, z), px = (1.6 * f) / z;
        if (px >= 7) {
          g.fillStyle = "#1c1915";
          g.font = `800 ${px.toFixed(1)}px ${C.font}`;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(zh ? "到头了" : "END OF LINE", tx, ty, (4.9 * f) / z);
        }
        g.globalAlpha = 1;
      }
    }

    /* kilometre posts that count dollars a head along the first line */
    for (let v = 2000; v <= 60000; v += 1000) {
      const z = v / 40 - camZ;
      if (z < 17 || z > 110) continue;
      box(2.5, 2.66, 0, 1.3, z, z + 0.15, C.ink, C.ink, C.ink);
      box(2.05, 3.1, 1.3, 2.0, z, z + 0.1, C.cream, C.cream, C.cream);
      const [tx, ty] = P(2.575, 1.65, z);
      const px = Math.min(30, (0.5 * f) / z);
      if (px >= 7) {
        g.fillStyle = "#1c1915";
        g.font = `700 ${px.toFixed(1)}px "Hanken Grotesk Variable", sans-serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(`$${v / 1000}k`, tx, ty);
      }
    }

    /* telegraph poles along the left */
    let prev: [number, number] | null = null;
    for (let z = Math.ceil((camZ + 8) / 15) * 15 + 150; z > camZ + 7; z -= 15) {
      const r = z - camZ;
      box(-4.1, -3.9, 0, 4.6, r, r + 0.2, C.wall, C.ink, C.ink);
      box(-4.7, -3.3, 4.2, 4.4, r, r + 0.2, C.ink, C.ink, C.ink);
      const top = P(-4.6, 4.4, r);
      if (prev) {
        g.strokeStyle = C.ink;
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(prev[0], prev[1]);
        g.quadraticCurveTo((prev[0] + top[0]) / 2, Math.max(prev[1], top[1]) + 14 * (20 / r), top[0], top[1]);
        g.stroke();
      }
      prev = top;
    }

    /* trains: the engine's nose stands at the country's GDP per head */
    const train = (x: number, nose: number, body: string, dark: string, trim: string, moving: number, smoke: boolean, least = 15, star = false) => {
      const n = nose - camZ;
      if (n < 3) return null;
      const s = Math.max(1, least / ((1.9 * f) / Math.max(1, n)));
      const X = (d: number) => x + d * s, Y = (d: number) => d * s;
      const wheel = (cz: number, r: number) => {
        const sx = camX > x ? X(0.97) : X(-0.97);
        if (cz - r < 1.6) return;
        const ring = (rr: number) => Array.from({ length: 14 }, (_, i) => P(sx, Y(rr * Math.sin((i / 14) * Math.PI * 2) + r), cz + rr * s * Math.cos((i / 14) * Math.PI * 2)));
        poly(ring(r), C.ink);
        poly(ring(r * 0.45), trim);
      };
      // engine
      box(X(-0.8), X(0.8), Y(0.7), Y(2.25), n - 2.9 * s, n, dark, body, dark);
      box(X(-0.24), X(0.24), Y(2.25), Y(3.35), n - 0.95 * s, n - 0.5 * s, C.ink, C.ink, C.ink);
      box(X(-0.92), X(0.92), Y(2.25), Y(2.42), n - 1.9 * s, n - 1.3 * s, trim, trim, trim);
      box(X(-0.97), X(0.97), Y(0.7), Y(3.05), n - 4.5 * s, n - 2.9 * s, body, dark, C.ink);
      for (const cz of [0.7, 1.85, 3.7]) wheel(n - cz * s, 0.46);
      // the star on the cab
      const cz = n - 3.7 * s;
      if (star && cz > 2) {
        const sx = camX > x ? X(0.98) : X(-0.98);
        poly(Array.from({ length: 10 }, (_, i) => {
          const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.17 : 0.42;
          return P(sx, Y(2.2 + r * Math.sin(a)), cz + r * s * Math.cos(a));
        }), trim);
      }
      // two carriages
      for (const [a, b] of [[9.6, 5.1], [14.9, 10.4]] as const) {
        const z0 = n - a * s, z1 = n - b * s;
        box(X(-0.95), X(0.95), Y(0.62), Y(2.75), z0, z1, body, dark, C.ink);
        const sx = camX > x ? X(0.96) : X(-0.96);
        if (z0 > 2 && (z0 < 60 || s > 1))
          for (let k = 0; k < 4; k++) {
            const wz = z0 + (0.45 + k * 1.05) * s;
            poly([P(sx, Y(1.55), wz), P(sx, Y(1.55), wz + 0.6 * s), P(sx, Y(2.25), wz + 0.6 * s), P(sx, Y(2.25), wz)], C.cream);
          }
        if (z0 > 2) {
          poly([P(sx, Y(1.05), z0), P(sx, Y(1.05), z1), P(sx, Y(1.3), z1), P(sx, Y(1.3), z0)], trim);
          // the end of the car: a door with its window, a window each side, two tail lamps
          const pane = (x0: number, x1: number, y0: number, y1: number, fill: string) =>
            poly([P(X(x0), Y(y0), z0), P(X(x1), Y(y0), z0), P(X(x1), Y(y1), z0), P(X(x0), Y(y1), z0)], fill);
          pane(-0.95, 0.95, 1.05, 1.3, trim);
          pane(-0.3, 0.3, 0.66, 2.5, dark);
          pane(-0.19, 0.19, 1.6, 2.28, C.cream);
          pane(-0.78, -0.47, 1.55, 2.25, C.cream);
          pane(0.47, 0.78, 1.55, 2.25, C.cream);
          pane(-0.8, -0.62, 0.78, 0.96, "#ffd27a");
          pane(0.62, 0.8, 0.78, 0.96, "#ffd27a");
        }
        wheel(z0 + 0.8 * s, 0.34);
        wheel(z1 - 0.8 * s, 0.34);
      }
      if (smoke)
        for (let i = 0; i < 11; i++) {
          const age = (clock * (0.1 + 0.3 * moving) + i / 11) % 1;
          const pz = n - 0.72 * s - age * 11 * s * moving;
          if (pz < 2) continue;
          const [px, py] = P(X(Math.sin(i * 2.4) * age), Y(3.4 + age * 3.4), pz);
          g.globalAlpha = 0.85 * (1 - age);
          g.fillStyle = C.cream;
          g.beginPath();
          g.arc(px, py, ((0.26 + age * 0.9) * s * f) / pz, 0, Math.PI * 2);
          g.fill();
          g.globalAlpha = 1;
        }
      return P(x, Y(3.9), Math.max(2, n - 2 * s));
    };

    const moving = clamp01(Math.abs(keyed(at + 0.04, YEAR) - keyed(at - 0.04, YEAR)) * 1.2);
    const halted = cut > 0.6 && at < 8.1 ? 0 : 1;
    const usAt = train(8, dUs, C.steel, C.ink, C.cream, moving, true);
    const cnAt = end > 0 ? train(-9, dCn, C.olive, C.ink, C.red, 1, true, 26) : null;
    const suAt = train(0, dSu, C.red, C.red2, C.ochre, moving * halted, halted > 0, 15, true);

    /* 1961: the goal hung over the train to be passed */
    const promise = bump(at, 4.15, 4.35, 4.95, 5.1);
    if (promise > 0 && usAt) {
      const [ux, uy] = usAt, bw = narrow ? 128 : 190, bx = Math.min(W - bw - 8, ux - bw / 2), by = uy - (narrow ? 66 : 96);
      g.globalAlpha = promise;
      g.fillStyle = C.red;
      g.fillRect(bx, by, bw, narrow ? 24 : 32);
      g.strokeStyle = C.ink;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(ux, by + (narrow ? 24 : 32));
      g.lineTo(ux, uy - 8);
      g.stroke();
      g.fillStyle = "#fbf3e2";
      g.font = `800 ${narrow ? 12 : 15}px "Hanken Grotesk Variable", sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(zh ? "1970 年前超过它" : "PASS IT BY 1970", bx + bw / 2, by + (narrow ? 12 : 16));
      g.globalAlpha = 1;
    }

    /* war: the sky goes dark, two searchlights */
    if (war > 0) {
      g.fillStyle = `rgba(14,10,8,${(0.62 * war).toFixed(3)})`;
      g.fillRect(-10, -10, W + 20, H + 20);
      g.globalAlpha = 0.16 * war;
      g.fillStyle = C.cream;
      for (const [bx, a] of [[W * 0.5, -1.9 + Math.sin(clock * 0.5) * 0.16], [W * 0.94, -1.25 + Math.cos(clock * 0.4) * 0.14]] as const) {
        g.beginPath();
        g.moveTo(bx, hz);
        g.lineTo(bx + Math.cos(a - 0.05) * H, hz + Math.sin(a - 0.05) * H);
        g.lineTo(bx + Math.cos(a + 0.05) * H, hz + Math.sin(a + 0.05) * H);
        g.closePath();
        g.fill();
      }
      g.globalAlpha = 1;
    }

    if (dusk > 0) evening(g, W, H, hz, at, clock, dusk, narrow);
    g.restore();
    if (kitchen > 0) cookery(g, W, H, kitchen, at, narrow);
    if (compartment > 0) carriage(g, W, H, compartment, at, clock, narrow);

    return { year, su, us, cn, suAt, usAt, cnAt, sun: [vpx, sunY - sunR] as [number, number], end, hidden: Math.max(kitchen, compartment, dusk), war, moving };
  }

  /** 1959: a cardboard kitchen set, pushed on from the right */
  function cookery(g: CanvasRenderingContext2D, W: number, H: number, k: number, at: number, narrow: boolean) {
    // below the board of figures, and to the right of the words
    const y = narrow ? H * 0.47 : Math.max(H * 0.44, 396);
    const ph = narrow ? H * 0.34 : Math.min(H - y - 56, Math.min(W * 0.44, 660) * 0.74), pw = narrow ? W * 0.92 : ph / 0.74;
    const x = (narrow ? W * 0.04 : W - pw - Math.max(40, W * 0.055)) + (1 - k) * W;
    const u = pw / 100, v = ph / 74;
    const r = (a: number, b: number, c: number, d: number, fill: string) => {
      g.fillStyle = fill;
      g.fillRect(x + a * u, y + b * v, c * u, d * v);
    };
    const disc = (a: number, b: number, rad: number, fill: string) => {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(x + a * u, y + b * v, rad * u, 0, Math.PI * 2);
      g.fill();
    };
    r(2, 2, 100, 74, "rgba(0,0,0,0.22)");
    r(0, 0, 100, 74, "#e9d6a4");
    r(0, 52, 100, 22, "#cdbb8e");
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) r(i * 8.4, 55 + j * 6.4, 8.4, 6.4, "#8d3a2a");
    // the window, with its short curtain
    r(38, 9, 26, 22, "#4a4034");
    r(39.4, 10.4, 23.2, 19.2, "#a9c7d6");
    r(50.4, 10.4, 1.2, 19.2, "#4a4034");
    for (let i = 0; i < 8; i++) r(38 + i * 3.25, 8, 3.25, 6 + (i % 2) * 1.6, i % 2 ? "#b8321f" : "#d9503a");
    // wall cupboards
    r(6, 6, 28, 18, "#f4ecd8");
    r(68, 6, 26, 18, "#f4ecd8");
    for (const [a, b] of [[19.7, 6], [80.7, 6]] as const) r(a, b, 0.6, 18, "#b9a87f");
    for (const a of [17, 22, 78, 83]) r(a, 17, 1.2, 4, "#6d5d3f");
    // the refrigerator
    r(5, 27, 20, 40, "#f7f4ea");
    r(5, 40, 20, 0.9, "#c9c2ad");
    r(21.5, 31, 1.4, 7, "#8b867a");
    r(21.5, 43, 1.4, 12, "#8b867a");
    r(6.5, 67, 3, 2.4, "#4a4034");
    r(20.5, 67, 3, 2.4, "#4a4034");
    // counter, stove and sink
    r(27, 41, 46, 3, "#4a4034");
    r(27, 44, 24, 23, "#efe9da");
    r(30, 49, 18, 14, "#3f4a52");
    r(32, 51, 14, 9, "#6d7f8a");
    for (let i = 0; i < 4; i++) disc(31 + i * 5.4, 46.4, 1.2, "#3b352b");
    r(51, 44, 22, 23, "#d9c48a");
    r(61.6, 46, 0.6, 19, "#a8915a");
    r(55, 37.6, 14, 3.4, "#b9bfc2");
    r(60.6, 31, 1.4, 7, "#8b9196");
    r(60.6, 31, 6, 1.4, "#8b9196");
    // kettle on the stove
    disc(35, 38.4, 3.6, "#b8321f");
    r(32, 38, 6, 3.4, "#b8321f");
    r(38, 36.6, 3.4, 1.2, "#b8321f");
    // the washing machine
    r(76, 38, 19, 29, "#f7f4ea");
    r(76, 38, 19, 6, "#d8d2c0");
    disc(80, 41, 1.1, "#b8321f");
    disc(85.5, 55, 7, "#8b9196");
    disc(85.5, 55, 5.4, "#4d6676");
    disc(83.6, 53.2, 1.6, "#a9c7d6");
    // the plate that says where this is
    const tag = bump(at, 3.3, 3.45, 3.9, 4.0);
    g.globalAlpha = tag;
    g.fillStyle = "#1c1915";
    g.fillRect(x, y - (narrow ? 26 : 34), pw, narrow ? 26 : 34);
    g.fillStyle = "#f4ecd8";
    g.font = `700 ${narrow ? 12 : 15}px "Hanken Grotesk Variable", sans-serif`;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(zh ? "美国展览 · 莫斯科索科尔尼基公园 · 1959 年 7 月" : "AMERICAN EXHIBITION · SOKOLNIKI PARK, MOSCOW · JULY 1959", x + 12, y - (narrow ? 13 : 17), pw - 24);
    g.globalAlpha = 1;
  }

  /** the compartment: a window in a panelled wall, curtains drawn across it, a glass of tea in its holder */
  function carriage(g: CanvasRenderingContext2D, W: number, H: number, k: number, at: number, clock: number, narrow: boolean) {
    const wy = narrow ? H * 0.47 : Math.max(H * 0.42, 376);
    const ww = narrow ? W * 0.86 : W * 0.5, wh = narrow ? H * 0.32 : H - wy - 132;
    const wx = narrow ? W * 0.07 : W * 0.45;
    const rock = Math.sin(clock * 12) * 2.4 * k;
    g.save();
    g.globalAlpha = k;
    g.translate(0, rock);
    g.beginPath();
    g.rect(-20, -20, W + 40, H + 40);
    g.roundRect(wx, wy, ww, wh, 22);
    g.fillStyle = "#3a1d16";
    g.fill("evenodd");
    g.strokeStyle = "#c98f1f";
    g.lineWidth = 7;
    g.beginPath();
    g.roundRect(wx, wy, ww, wh, 22);
    g.stroke();
    g.strokeStyle = "#5a2e22";
    g.lineWidth = 3;
    for (let i = 1; i < 12; i++) {
      const x = (i / 12) * W;
      if (x > wx - 16 && x < wx + ww + 16) continue;
      g.beginPath();
      g.moveTo(x, -20);
      g.lineTo(x, H + 20);
      g.stroke();
    }
    // outside stands quite still while the carriage rocks: the sun, and one telegraph pole that never goes by
    g.save();
    g.beginPath();
    g.roundRect(wx + 4, wy + 4, ww - 8, wh - 8, 18);
    g.clip();
    g.translate(0, -rock);
    const hy = wy + wh * 0.64;
    g.fillStyle = C.sky;
    g.fillRect(wx, wy - 8, ww, wh + 16);
    g.fillStyle = C.red;
    g.beginPath();
    g.arc(wx + ww * 0.53, hy - wh * 0.06, wh * 0.08, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = C.ground;
    g.fillRect(wx, hy, ww, wh);
    // two crossarms, insulators and wires, so that it cannot be taken for anything but a telegraph pole
    const px = wx + ww * 0.488 + 3.5, top = hy - wh * 0.36;
    g.fillStyle = C.ink;
    g.fillRect(px - 3.5, top, 7, wh * 0.54);
    g.strokeStyle = C.ink;
    g.lineWidth = 1.4;
    for (const [dy, half] of [[wh * 0.035, 34], [wh * 0.1, 26]] as const) {
      g.fillRect(px - half, top + dy, half * 2, 5);
      for (const side of [-1, 1]) {
        const ix = px + side * (half - 4);
        g.fillRect(ix - 2.5, top + dy - 6, 5, 6);
        g.beginPath();
        g.moveTo(ix, top + dy - 5);
        g.quadraticCurveTo((ix + (side < 0 ? wx : wx + ww)) / 2, top + dy + wh * 0.07, side < 0 ? wx : wx + ww, top + dy - 5);
        g.stroke();
      }
    }
    g.restore();
    // curtains, which do not quite meet
    const drawn = ease(clamp01((at - 5.36) / 0.3));
    const half = (ww / 2 - 46) * drawn + 16;
    for (const side of [0, 1]) {
      const folds = 7;
      for (let i = 0; i < folds; i++) {
        const a = (i / folds) * half, b = ((i + 1) / folds) * half;
        const x0 = side ? wx + ww - b : wx + a;
        g.fillStyle = i % 2 ? "#8f2416" : "#b8321f";
        g.beginPath();
        g.moveTo(x0, wy - 8);
        g.lineTo(x0 + (b - a) + 0.5, wy - 8);
        g.lineTo(x0 + (b - a) + 0.5, wy + wh + 6 + Math.sin(i * 1.7 + clock * 3) * 4);
        g.quadraticCurveTo(x0 + (b - a) / 2, wy + wh + 16, x0, wy + wh + 6 + Math.cos(i * 1.3 + clock * 3) * 4);
        g.closePath();
        g.fill();
      }
    }
    g.fillStyle = "#c98f1f";
    g.fillRect(wx - 22, wy - 18, ww + 44, 9);
    // the table under the window and the tea
    const ty = wy + wh + (narrow ? 30 : 48), cx = wx + ww * (narrow ? 0.82 : 0.86), s = narrow ? 0.7 : 1;
    g.fillStyle = "#6b3826";
    g.fillRect(wx + ww * 0.2, ty, ww * 0.82, 12);
    g.fillStyle = "rgba(244,236,216,0.55)";
    g.fillRect(cx - 17 * s, ty - 56 * s, 34 * s, 46 * s);
    g.fillStyle = "#a5661f";
    g.fillRect(cx - 14 * s, ty - 44 * s + Math.sin(clock * 12) * 1.5 * k, 28 * s, 34 * s);
    g.strokeStyle = "#c9ccce";
    g.lineWidth = 3 * s;
    g.strokeRect(cx - 18 * s, ty - 28 * s, 36 * s, 27 * s);
    g.beginPath();
    g.arc(cx + 22 * s, ty - 15 * s, 9 * s, -1.4, 1.4);
    g.stroke();
    // a spoon left in the glass, rattling
    const tip = Math.sin(clock * 12) * 2 * k;
    g.lineWidth = 2.4 * s;
    g.beginPath();
    g.moveTo(cx - 6 * s, ty - 24 * s);
    g.lineTo(cx + 13 * s + tip, ty - 74 * s);
    g.stroke();
    g.fillStyle = "#c9ccce";
    g.beginPath();
    g.ellipse(cx + 14 * s + tip, ty - 77 * s, 3.4 * s, 5 * s, 0.4, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  /** December 1991: the wall, a tower with its star, a green dome and the flags on it */
  function evening(g: CanvasRenderingContext2D, W: number, H: number, hz: number, at: number, clock: number, k: number, narrow: boolean) {
    g.globalAlpha = k;
    g.fillStyle = "rgba(20,24,44,0.74)";
    g.fillRect(-10, -10, W + 20, H + 20);
    const u = (narrow ? W / 390 : H / 900) * (narrow ? 0.7 : 1);
    const base = hz + (1 - k) * 120;
    // the wall with its swallow-tailed merlons
    g.fillStyle = "#6e2318";
    const x0 = narrow ? 0 : W * 0.4;
    g.fillRect(x0, base - 46 * u, W - x0 + 10, 70 * u);
    for (let x = x0; x < W; x += 30 * u) {
      g.beginPath();
      g.moveTo(x, base - 46 * u);
      g.lineTo(x, base - 68 * u);
      g.lineTo(x + 9 * u, base - 58 * u);
      g.lineTo(x + 18 * u, base - 68 * u);
      g.lineTo(x + 18 * u, base - 46 * u);
      g.fill();
    }
    // the tower
    const tx = W * (narrow ? 0.86 : 0.72);
    g.fillStyle = "#8a2d1f";
    g.fillRect(tx - 34 * u, base - 176 * u, 68 * u, 156 * u);
    g.fillRect(tx - 24 * u, base - 224 * u, 48 * u, 52 * u);
    g.fillStyle = "#f4ecd8";
    g.beginPath();
    g.arc(tx, base - 142 * u, 17 * u, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#2f5a48";
    g.beginPath();
    g.moveTo(tx - 28 * u, base - 224 * u);
    g.lineTo(tx, base - 306 * u);
    g.lineTo(tx + 28 * u, base - 224 * u);
    g.fill();
    const star = (cx: number, cy: number, r: number, fill: string) => {
      g.fillStyle = fill;
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r;
        g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      g.closePath();
      g.fill();
    };
    star(tx, base - 316 * u, 13 * u, "#e2543b");
    // the dome with the pole on it
    const dx = W * (narrow ? 0.46 : 0.56), top = base - 190 * u;
    g.fillStyle = "#d9c48a";
    g.fillRect(dx - 100 * u, base - 104 * u, 200 * u, 80 * u);
    g.fillStyle = "#f4ecd8";
    for (let i = 0; i < 9; i++) g.fillRect(dx - 92 * u + i * 22 * u, base - 96 * u, 9 * u, 46 * u);
    g.fillStyle = "#3d6e58";
    g.beginPath();
    g.ellipse(dx, base - 104 * u, 76 * u, 66 * u, 0, Math.PI, Math.PI * 2);
    g.fill();
    g.fillRect(dx - 12 * u, top - 4 * u, 24 * u, 30 * u);
    const pole = 150 * u;
    g.strokeStyle = "#f4ecd8";
    g.lineWidth = 3 * u;
    g.beginPath();
    g.moveTo(dx, top);
    g.lineTo(dx, top - pole);
    g.stroke();
    const flag = (y: number, stripes: string[]) => {
      const w = 112 * u, h = 68 * u, n = 14;
      stripes.forEach((c, s) => {
        g.fillStyle = c;
        g.beginPath();
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          g.lineTo(dx + t * w, y + (s / stripes.length) * h + Math.sin(t * 5 - clock * 3.4) * 5 * u * t);
        }
        for (let i = n; i >= 0; i--) {
          const t = i / n;
          g.lineTo(dx + t * w, y + ((s + 1) / stripes.length) * h + 0.6 + Math.sin(t * 5 - clock * 3.4) * 5 * u * t);
        }
        g.fill();
      });
    };
    const down = ease(clamp01((at - 7.3) / 0.32)), up = ease(clamp01((at - 7.6) / 0.26));
    if (down < 1) {
      const y = lerp(top - pole, top - 70 * u, down);
      flag(y, ["#c8311f"]);
      star(dx + 18 * u, y + 17 * u, 9 * u, "#e8b33c");
    }
    if (up > 0) flag(lerp(top - 70 * u, top - pole, up), ["#f6f4ee", "#2b56a6", "#c8311f"]);
    // snow
    g.fillStyle = "#f4ecd8";
    for (let i = 0; i < (narrow ? 40 : 90); i++) {
      const px = (rnd(i) * W + Math.sin(clock + i) * 8) % W, py = (rnd(i + 3) * H + clock * (14 + rnd(i + 5) * 22)) % H;
      g.fillRect(px, py, 2.2 * u, 2.2 * u);
    }
    g.globalAlpha = 1;
  }

  const money = (n: number) => `$${(Math.round(n / 10) * 10).toLocaleString("en-US")}`;
  const has = (s: (number | null)[], year: number) => s[year - at0] != null;
  let lastHud = "";
  const update = (r: ReturnType<typeof render>, at: number) => {
    const y = Math.round(r.year), showCn = r.end > 0.05;
    const key = `${y}|${Math.round(r.su)}|${Math.round(r.us)}|${showCn ? Math.round(r.cn) : 0}`;
    if (key !== lastHud) {
      lastHud = key;
      setText(hud.year, String(y));
      const gap = y <= 1991 && !has(series.su, y);
      setText(hud.su, y > 1991 ? "—" : gap ? (zh ? "无数据" : "no data") : money(r.su));
      setText(hud.us, money(r.us));
      setText(hud.cn, money(r.cn));
      setText(hud.ratio, gap && !showCn ? "—" : `${((100 * (showCn ? r.cn : r.su)) / r.us).toFixed(1)}%`);
      setText(hud.ratioK, showCn ? (zh ? "中国对美国" : "China to US") : zh ? "苏联对美国" : "USSR to US");
      const max = 62000;
      for (const b of hud.bars) {
        const v = b.dataset.bar === "su" ? (y > 1991 || gap ? 0 : r.su) : b.dataset.bar === "us" ? r.us : r.cn;
        put(b, "--w", `${Math.min(100, (100 * v) / max).toFixed(1)}%`);
      }
      hud.box?.toggleAttribute("data-cn", showCn);
    }
    const free = 1 - clamp01(r.hidden * 2);
    pin(tags.su, r.suAt, free);
    pin(tags.us, r.usAt, free * (at > 4.1 && at < 5.1 ? 0 : 1));
    pin(tags.cn, r.cnAt, r.end * free);
    pin(tags.sun, r.sun, bump(at, -1, -0.5, 0.95, 1.1));
    for (const s of slips) {
      const o = bump(at, s.from, s.from + 0.14, s.to - 0.14, s.to);
      put(s.el, "opacity", o.toFixed(3));
      put(s.el, "visibility", o > 0.01 ? "visible" : "hidden");
      put(s.el, "translate", `0 ${((1 - o) * 12).toFixed(1)}px`);
    }
  };

  /* The first time a kind of shape is drawn the graphics card has to prepare for it, which costs one slow frame in
     the middle of the first scroll. The later shots are drawn once off screen, one at a time while the page is idle. */
  const warm = () => {
    const off = document.createElement("canvas"), sink = document.createElement("canvas").getContext("2d");
    off.width = canvas.width;
    off.height = canvas.height;
    const g = off.getContext("2d");
    if (!g || !sink) return;
    const places = [0.8, 1.6, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.6];
    const idle = (fn: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 300 }) : setTimeout(fn, 60));
    const next = () => {
      const at = places.shift();
      if (at === undefined) {
        off.width = off.height = 0;
        return;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(g, W, H, at, clock);
      // reading it as a picture makes the drawing happen now
      sink.drawImage(off, 0, 0, 1, 1);
      idle(next);
    };
    idle(next);
  };

  let drawn = false, onScreen = true, warmed = false;
  const S = runOpening(root, {
    lens: [1.0, 1.25, 0.9, 1.35, 1.1, 1.3, 1.2, 1.15, 1.6],
    size,
    recolour: () => {
      colours();
      drawn = false;
    },
    draw(at, s, dt) {
      if (s.still) at = 0;
      clock += s.still ? 0 : dt;
      // once it has been drawn and is out of sight there is nothing to do
      if (!onScreen && drawn) return false;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      update(render(ctx, W, H, at, clock), at);
      // the war, the drawn curtains and the last evening are dark: the words turn light with them, and what keeps
      // them clear takes the colour of the scene behind
      const [night, tone] = ([[bump(at, 2.0, 2.2, 2.85, 3.02), "#191411"], [bump(at, 5.12, 5.3, 5.92, 6.08), "#3a1d16"], [bump(at, 6.98, 7.18, 8.0, 8.18), "#1a1c2e"]] as const)
        .reduce((a, b) => (b[0] > a[0] ? b : a));
      put(root, "--su-night", night.toFixed(3));
      put(root, "--su-night-c", tone);
      // on a narrow screen the flags of the last evening sit high: the veil under the words draws back to clear them
      put(root, "--su-high", bump(at, 6.98, 7.18, 8.0, 8.18).toFixed(3));
      art.setAttribute("data-drawn", "");
      drawn = true;
      if (!warmed && !s.still) {
        warmed = true;
        warm();
      }
      // smoke, snow and curtains go on moving while they can be seen
      return !s.still && !s.slow && onScreen;
    },
  });
  if (!S) return;
  addEventListener("scroll", S.kick, { passive: true });
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen) S.kick();
  }).observe(root);

  // without motion every line gets its own still picture
  if (S.still) {
    const lines = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));
    const stills = () => {
      lines.forEach((li, k) => {
        let c = li.querySelector("canvas");
        if (!c) {
          c = document.createElement("canvas");
          c.className = "su-still";
          c.setAttribute("aria-hidden", "true");
          li.prepend(c);
        }
        const w = Math.round(li.clientWidth), h = Math.round(w * (w < 480 ? 1.25 : 0.56)), d = Math.min(devicePixelRatio || 1, 2);
        if (!w) return;
        c.width = w * d;
        c.height = h * d;
        const g = c.getContext("2d")!;
        g.setTransform(d, 0, 0, d, 0, 0);
        render(g, w, h, k + [0.6, 0.9, 0.55, 0.6, 0.6, 0.7, 0.75, 0.75, 0.95][k], 2.4);
      });
    };
    stills();
    let t = 0;
    addEventListener("resize", () => {
      clearTimeout(t);
      t = window.setTimeout(stills, 200);
    });
    new MutationObserver(() => {
      colours();
      stills();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  }
}
