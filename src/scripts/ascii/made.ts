/**
 * How the landscape is made, step by step: the same characters as the picture above, set down in the
 * order in which it is thought out, with the bones it is hung on shown before anything is on them.
 * A step at rest is drawn as type; while the eye travels from one to the next it looks at a picture of it.
 */
import { PART } from "./shanhai.js";

const P = PART as Record<string, number>;
type Eye = { x: number; y: number; w: number; h: number };
type Pt = [number, number];
interface Step {
  eye: Eye;
  /** what this step adds */
  add?: number[];
  /** how the new characters come in: a number from 0 to 1 for each */
  when?: (x: number, y: number, ch: number, r: number) => number;
  over?: (d: Draw, p: number) => void;
}
interface Draw {
  g: CanvasRenderingContext2D;
  z: number;
  ink: (a: number) => string;
  mark: string;
}
const CH = { block: 0, hash: 2, plus: 3 };

export function initMade(root: HTMLElement, art: any, still: MediaQueryList, family: string) {
  const zh = document.documentElement.lang.startsWith("zh");
  const canvas = root.querySelector<HTMLCanvasElement>("[data-stage]")!, g = canvas.getContext("2d")!, words = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));
  const dots = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-made-goto]"));
  const stepsWrap = root.querySelector<HTMLElement>("[data-steps]") ?? words[0]?.parentElement?.parentElement!;
  const B = art.bones(), list = art.strokes(), px = (p: Pt): Pt => [p[0] * B.unitX, B.sceneTop + p[1] * B.unitY];
  const path = (d: Draw, pts: Pt[], p: number, shut = false) => {
    const q = (shut ? [...pts, pts[0]] : pts).map(px), n = (q.length - 1) * p;
    d.g.beginPath();
    d.g.moveTo(...q[0]);
    for (let i = 1; i <= Math.ceil(n) && i < q.length; i++) {
      const f = Math.min(1, n - i + 1);
      d.g.lineTo(q[i - 1][0] + (q[i][0] - q[i - 1][0]) * f, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * f);
    }
    d.g.stroke();
  };
  /** a Bézier curve with the four points that hold it */
  const curve = (d: Draw, c: Pt[], p: number, handles: number) => {
    const q = c.map(px);
    if (handles > 0) {
      d.g.save();
      d.g.globalAlpha *= handles;
      d.g.strokeStyle = d.g.fillStyle = d.mark;
      d.g.lineWidth = 1 / d.z;
      d.g.beginPath();
      d.g.moveTo(...q[0]);
      d.g.lineTo(...q[1]);
      d.g.moveTo(...q[3]);
      d.g.lineTo(...q[2]);
      d.g.stroke();
      const s = 3 / d.z;
      [1, 2].forEach((i) => (d.g.beginPath(), d.g.arc(q[i][0], q[i][1], s, 0, 7), d.g.fill()));
      [0, 3].forEach((i) => d.g.fillRect(q[i][0] - s, q[i][1] - s, 2 * s, 2 * s));
      d.g.restore();
    }
    d.g.beginPath();
    for (let i = 0; i <= 24 * p; i++) {
      const t = i / 24, u = 1 - t;
      d.g.lineTo(...([0, 1].map((k) => u ** 3 * q[0][k] + 3 * u * u * t * q[1][k] + 3 * u * t * t * q[2][k] + t ** 3 * q[3][k]) as Pt));
    }
    d.g.stroke();
  };
  const note = (d: Draw, s: string, x: number, y: number, a = 1, right = false) => {
    d.g.globalAlpha = a;
    d.g.fillStyle = d.ink(1);
    d.g.font = `600 ${13.5 / d.z}px ${getComputedStyle(root).fontFamily}`;
    d.g.textAlign = right ? "right" : "left";
    d.g.textBaseline = "middle";
    const w = d.g.measureText(s).width, t = art.tones().paper.join(" ");
    d.g.save();
    d.g.fillStyle = `rgb(${t} / .86)`;
    d.g.fillRect(x - (right ? w : 0) - 5 / d.z, y - 11 / d.z, w + 10 / d.z, 22 / d.z);
    d.g.restore();
    d.g.fillText(s, x, y);
    d.g.textAlign = "left";
    d.g.globalAlpha = 1;
  };
  const part = (p: number, a: number, b: number) => Math.max(0, Math.min(1, (p - a) / (b - a)));

  const STEPS: Step[] = [
    {
      eye: { x: 480, y: 606, w: 960, h: 1212 },
      over(d, p) {
        // the grid, every fourth line of it: any closer and it is a grey
        d.g.lineWidth = 1 / d.z;
        d.g.strokeStyle = d.ink(0.1);
        const a = part(p, 0, 0.3);
        d.g.beginPath();
        for (let x = 0; x <= 960; x += 20) d.g.moveTo(x, 0), d.g.lineTo(x, 1212 * a);
        for (let y = 0; y <= 1212; y += 24) d.g.moveTo(0, y), d.g.lineTo(960 * a, y);
        d.g.stroke();
        d.g.strokeStyle = d.ink(0.45);
        d.g.lineWidth = 1.2 / d.z;
        B.far.forEach((pts: Pt[], i: number) => path(d, pts.slice(0, -2), part(p, 0.2 + i * 0.06, 0.5 + i * 0.06)));
        d.g.strokeStyle = d.ink(0.95);
        B.peaks.forEach((pts: Pt[], i: number) => path(d, pts, part(p, 0.35 + i * 0.03, 0.62 + i * 0.03), true));
        d.g.lineWidth = 2 / d.z;
        B.banks.forEach((curves: Pt[][]) => curves.forEach((c, i) => curve(d, c, part(p, 0.6 + i * 0.06, 0.72 + i * 0.06), part(p, 0.6 + i * 0.06, 0.66 + i * 0.06))));
      },
    },
    {
      eye: { x: 480, y: 470, w: 900, h: 300 },
      add: [P.far3, P.far2, P.far1, P.cloud],
      when: (x, _y, _c, r) => (x / 960) * 0.75 + r * 0.25,
      over(d, p) {
        const a = part(p, 0.55, 0.85);
        (zh ? ["墨 26%", "墨 43%", "墨 56%"] : ["26% ink", "43% ink", "56% ink"]).forEach((s, i) => note(d, s, 60 + i * 26, 392 + i * 58, a));
      },
    },
    {
      eye: { x: 652, y: 520, w: 420, h: 330 },
      add: [P.middle, P.left, P.right],
      when: (x, y, _c, r) => ((x - 500) / 280) * 0.45 + ((y - 380) / 300) * 0.3 + r * 0.25,
      over(d, p) {
        const f = 1 - part(p, 0.35, 0.7);
        d.g.setLineDash([4 / d.z, 4 / d.z]);
        d.g.strokeStyle = d.ink(0.5 * f);
        d.g.lineWidth = 1.2 / d.z;
        if (f > 0) path(d, B.peaks[B.peaks.length - 1], 1, true);
        d.g.setLineDash([]);
        const a = part(p, 0.6, 0.9);
        // the light, from the upper left
        d.g.globalAlpha = a;
        d.g.strokeStyle = d.mark;
        d.g.lineWidth = 2 / d.z;
        d.g.beginPath();
        for (let i = 0; i < 3; i++) d.g.moveTo(500 + i * 14, 432 - i * 16), d.g.lineTo(500 + i * 14 + 34 * a, 432 - i * 16 + 22 * a);
        d.g.stroke();
        note(d, zh ? "亮：: . /" : "Lit  : . /", 556, 600, a, true);
        note(d, zh ? "暗：| \\ #" : "Shaded  | \\ #", 758, 470, a);
      },
    },
    {
      eye: { x: 440, y: 790, w: 800, h: 400 },
      add: [P.water, P.shore, P.flood, P.field, P.ground, P.stone, P.path, P.house],
      when: (x, y, _c, r) => Math.min(1, Math.abs(y - 800) / 420) * 0.6 + r * 0.4,
      over(d, p) {
        // the two curves are only ever there in the arithmetic
        const f = 1 - part(p, 0.55, 0.85);
        d.g.strokeStyle = d.ink(0.9);
        d.g.globalAlpha = f;
        d.g.lineWidth = 2 / d.z;
        if (f > 0) B.banks.forEach((curves: Pt[][]) => curves.forEach((c) => curve(d, c, 1, 1)));
        d.g.globalAlpha = 1;
        note(d, zh ? `河里 ${WATER[0].toLocaleString("en")} 格，有字的 ${WATER[1]} 格` : `${WATER[0].toLocaleString("en")} cells of river, ${WATER[1]} with a character`, 470, 806, part(p, 0.7, 0.95));
      },
    },
    {
      eye: { x: 480, y: 1070, w: 940, h: 290 },
      add: [P.dark, P.black],
      // first every +, then every #, then the solid cells
      when: (_x, _y, c, r) => (c === CH.block ? 0.62 : c === CH.hash ? 0.3 : 0) + r * 0.36,
    },
    { eye: { x: 330, y: 852, w: 560, h: 170 } },
    { eye: { x: 480, y: 606, w: 960, h: 1212 } },
  ];
  const all = STEPS.map((s, i) => new Set(STEPS.slice(0, i + 1).flatMap((t) => t.add ?? [])));
  const WATER = (() => {
    let cells = 0, set = 0;
    list.water.forEach((v: number) => (cells += v));
    for (let i = 0; i < list.n; i++) if ((list.part[i] & 31) === P.water) set++;
    return [cells, set];
  })();

  // ---------------------------------------------------------------- looking
  let W = 0, H = 0, dpr = 1, cur = -1, eye: Eye = { ...STEPS[0].eye }, raf = 0, live = 0, shown = false;
  const view = (e: Eye) => {
    const z = Math.min((W * 0.94) / e.w, (H * 0.94) / e.h);
    // the picture's top and bottom do not come into the window while there is more of it to show
    const half = H / z / 2, y = half * 2 < art.H ? Math.max(half, Math.min(art.H - half, e.y)) : e.y;
    return { z, tx: W / 2 - e.x * z, ty: H / 2 - y * z };
  };
  const clear = () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
  };
  const stand = (e: Eye) => {
    const v = view(e);
    g.setTransform(v.z * dpr, 0, 0, v.z * dpr, v.tx * dpr, v.ty * dpr);
    return v;
  };
  const boxOf = (v: { z: number; tx: number; ty: number }) => [-v.tx / v.z, -v.ty / v.z, (W - v.tx) / v.z, (H - v.ty) / v.z];
  // the picture as far as a step, for looking at on the way
  const far = document.createElement("canvas"), fg = far.getContext("2d")!;
  let farOf = "";
  const keep = (i: number) => {
    const id = `${i}:${art.tones().ink}`, k = 1.4;
    if (farOf === id || i < 0) return;
    farOf = id;
    if (far.width !== Math.round(art.W * k)) [far.width, far.height] = [Math.round(art.W * k), Math.round(art.H * k)];
    art.some(fg, k, { want: (p: number) => all[i].has(p), sky: false, season: false });
  };
  const draw = (): Draw => ({ g, z: view(eye).z, ink: (a) => `rgb(${art.tones().ink.join(" ")} / ${a})`, mark: art.tones().night ? "#f0a07e" : "#c6613f" });
  const over = (i: number, p: number) => {
    g.save();
    STEPS[i].over?.(draw(), p);
    g.restore();
  };
  // what is drawn under the notes, kept as it grows
  const under = document.createElement("canvas"), ug = under.getContext("2d")!;
  const still_ = (i: number) => {
    // everything up to this step as type, on the kept canvas
    ug.setTransform(1, 0, 0, 1, 0, 0);
    ug.clearRect(0, 0, under.width, under.height);
    if (i < 0) return;
    const v = view(eye), box = boxOf(v);
    ug.setTransform(v.z * dpr, 0, 0, v.z * dpr, v.tx * dpr, v.ty * dpr);
    art.part(ug, { box, want: (p: number) => all[i].has(p) });
  };
  const put = () => {
    clear();
    g.drawImage(under, 0, 0);
    stand(eye);
  };

  /** the characters a step adds, in the order in which they come */
  const coming = (i: number) => {
    const s = STEPS[i], out: [number, number][] = [], box = boxOf(view(eye));
    if (!s.add) return out;
    const has = new Set(s.add);
    for (let j = 0; j < list.n; j++) {
      if (!has.has(list.part[j] & 31)) continue;
      const x = list.x[j], y = list.y[j];
      if (x < box[0] - 9 || x > box[2] || y < box[1] - 9 || y > box[3]) continue;
      const r = Math.sin(j * 12.9898) * 43758.5453;
      // grass is cut out of the black after the black is there
      out.push([list.part[j] & 128 ? 1 : Math.max(0, Math.min(0.98, s.when?.(x, y, list.char[j], r - Math.floor(r)) ?? 0)), j]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  };

  const life = () => {
    // the boat and the ox go on moving in the step that is about them
    if (cur !== 5) return;
    put();
    art.moving(g, "life");
    typed(1);
  };
  // the boat again beside itself, as the twelve lines it is
  const typed = (p: number) => {
    const v = view(eye), b = boxOf(v), rows: string[] = art.type.boat, w = b[2] - b[0], h = b[3] - b[1], x = b[0] + w * 0.44, size = Math.min(h / 15.5, (w * 0.54) / 16.4), y = b[1] + (h - size * 12.4) / 2;
    g.fillStyle = `rgb(${art.tones().paper.join(" ")})`;
    g.fillRect(x - size * 0.6, b[1], b[2] - x + size, h);
    g.font = `600 ${size}px ${family}`;
    g.textBaseline = "top";
    let left = Math.floor(rows.reduce((n, r) => n + r.trimEnd().length, 0) * p);
    rows.forEach((r, i) => {
      const t = r.trimEnd().slice(0, Math.max(0, left));
      left -= r.trimEnd().length;
      g.fillStyle = `rgb(${art.tones().ink.join(" ")} / .38)`;
      g.fillText(String(i + 1).padStart(2), x - size * 0.2, y + i * size * 1.04);
      g.fillStyle = `rgb(${art.tones().ink.join(" ")})`;
      g.fillText(t, x + size * 1.5, y + i * size * 1.04);
    });
  };

  const syncUI = (to: number) => {
    words.forEach((w, i) => w.toggleAttribute("data-on", i === to));
    dots.forEach((d, i) => d.setAttribute("aria-current", i === to ? "step" : "false"));
    root.toggleAttribute("data-sixteen", to === STEPS.length - 1);
  };

  const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
  const go = (to: number) => {
    if (to === cur || !W) return;
    const was = cur, from = { ...eye }, end = STEPS[to].eye, fresh = to > was, quick = still.matches || !shown;
    cur = to;
    cancelAnimationFrame(raf);
    clearInterval(live);
    syncUI(to);
    const base = Math.min(to - (STEPS[to].add ? 1 : 0), STEPS.length - 1), travel = was < 0 || quick ? 0 : 520, show = quick ? 0 : to === 0 ? 1350 : to === 4 ? 1350 : STEPS[to].add ? 1050 : 760;
    if (travel) keep(Math.max(0, fresh ? base : to));
    const t0 = performance.now();
    let landed = false, queue: [number, number][] = [], done = 0;
    const land = () => {
      landed = true;
      eye = { ...end };
      still_(fresh && !quick ? base : to);
      queue = fresh && !quick ? coming(to) : [];
    };
    const tick = (now: number) => {
      const t = Math.max(0, now - t0);
      if (t < travel) {
        const p = ease(t / travel);
        // the eye's window changes size by its logarithm, so that going in does not seem to rush
        const mix = (a: number, b: number) => a + (b - a) * p, grow = (a: number, b: number) => a * (b / a) ** p;
        eye = { x: mix(from.x, end.x), y: mix(from.y, end.y), w: grow(from.w, end.w), h: grow(from.h, end.h) };
        clear();
        stand(eye);
        g.imageSmoothingQuality = "high";
        g.drawImage(far, 0, 0, art.W, art.H);
        raf = requestAnimationFrame(tick);
        return;
      }
      if (!landed) land();
      const p = show ? Math.min(1, (t - travel) / show) : 1;
      if (queue.length) {
        const v = view(eye);
        ug.setTransform(v.z * dpr, 0, 0, v.z * dpr, v.tx * dpr, v.ty * dpr);
        const next: number[] = [];
        while (done < queue.length && queue[done][0] <= p * 1.02) next.push(queue[done++][1]);
        if (next.length) art.set(ug, next);
      }
      put();
      if (to === 5) {
        art.moving(g, "life");
        typed(p);
      }
      over(to, p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else if (to === 5 && !still.matches) live = window.setInterval(() => shown && !document.hidden && life(), 100);
    };
    tick(t0);
  };

  // ---------------------------------------------------------------- the size, and which step is being read
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || (Math.round(r.width) === W && Math.round(r.height) === H)) return;
    [W, H] = [Math.round(r.width), Math.round(r.height)];
    dpr = Math.min(2, devicePixelRatio || 1);
    [canvas.width, canvas.height] = [under.width, under.height] = [Math.round(W * dpr), Math.round(H * dpr)];
    const at = Math.max(0, cur);
    if (shown) again(at);
    else cur = -1;
  };
  const again = (at: number) => {
    cancelAnimationFrame(raf);
    clearInterval(live);
    cur = at;
    eye = { ...STEPS[at].eye };
    still_(at);
    put();
    if (at === 5) {
      art.moving(g, "life");
      typed(1);
      if (!still.matches) live = window.setInterval(() => shown && !document.hidden && life(), 100);
    }
    over(at, 1);
    syncUI(at);
  };
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(
    ([e]) => {
      shown = e.isIntersecting;
      if (shown && cur < 0) fit(), read();
    },
    { rootMargin: "0px 0px -20% 0px" },
  ).observe(canvas);

  // ---------------------------------------------------------------- magnetic step snapping & progress rail
  let glideRaf = 0;
  let glidingTo = -1;
  let userScrolled = false;
  let idleTimer = 0;
  let gestureDir = 0;
  let gestureStart = 0;
  let gestureLockUntil = 0;
  let lastWheelAt = 0;
  let lastAbsDy = 0;
  let wheelAcc = 0;

  const stepScrollY = (i: number) => {
    const r = words[i].getBoundingClientRect();
    if (innerWidth < 1000) {
      return Math.round(scrollY + r.top - innerHeight * 0.56);
    }
    const wrapRect = stepsWrap.getBoundingClientRect();
    const minPin = wrapRect.top + scrollY;
    const maxPin = Math.max(minPin, wrapRect.bottom + scrollY - innerHeight);
    const raw = scrollY + (r.top + r.bottom) / 2 - innerHeight * 0.5;
    return Math.round(Math.max(minPin, Math.min(maxPin, raw)));
  };

  const nearestStep = () => {
    const line = innerHeight * (innerWidth < 1000 ? 0.78 : 0.5);
    let best = 0, dist = 1e9;
    words.forEach((w, i) => {
      const r = w.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - line);
      if (d < dist) [dist, best] = [d, i];
    });
    return best;
  };

  const stopGlide = () => {
    if (glideRaf) cancelAnimationFrame(glideRaf);
    glideRaf = 0;
    glidingTo = -1;
  };

  const glideToStep = (idx: number, dur = 450) => {
    const target = Math.max(0, Math.min(STEPS.length - 1, idx));
    stopGlide();
    clearTimeout(idleTimer);
    userScrolled = false;
    shown = true;
    fit();
    go(target);
    const from = scrollY;
    const toY = stepScrollY(target);
    if (still.matches || Math.abs(toY - from) < 2) {
      scrollTo(0, toY);
      return;
    }
    glidingTo = target;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      const eased = 1 - (1 - t) ** 3;
      scrollTo(0, from + (toY - from) * eased);
      if (t < 1) {
        glideRaf = requestAnimationFrame(step);
      } else {
        glideRaf = 0;
        glidingTo = -1;
      }
    };
    glideRaf = requestAnimationFrame(step);
  };

  words.forEach((w, i) =>
    w.addEventListener("click", () => {
      if (cur !== i || Math.abs(scrollY - stepScrollY(i)) > 20) glideToStep(i);
    }),
  );
  dots.forEach((d, i) => d.addEventListener("click", () => glideToStep(i)));

  // the step whose words are nearest the reading line
  const read = () => {
    if (!shown || !W || glideRaf) return;
    go(nearestStep());
  };

  const onWheel = (e: WheelEvent) => {
    if (still.matches || innerWidth < 1000 || e.ctrlKey || e.metaKey || !words.length) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (Math.abs(dy) < 0.5) return;
    userScrolled = true;
    const asciiRoot = root.closest("[data-ascii]");
    const y0 = stepScrollY(0);
    const yLast = stepScrollY(STEPS.length - 1);
    if (asciiRoot?.hasAttribute("data-apart") && scrollY < y0) return;

    let want = -1;
    if (dy > 0 && scrollY >= y0 - innerHeight * 0.34 && scrollY < y0 - 6) {
      want = 0;
    } else if (dy < 0 && scrollY > yLast + 6 && scrollY <= yLast + innerHeight * 0.28) {
      want = STEPS.length - 1;
    } else if (scrollY >= y0 - 6 && scrollY <= yLast + 6) {
      const base = glidingTo >= 0 ? glidingTo : cur >= 0 ? cur : nearestStep();
      // clean boundary exit: never trap scroll at Step 0 (up) or Step 6 (down)
      if (dy < 0 && base === 0 && scrollY <= y0 + 28) {
        stopGlide();
        return;
      }
      if (dy > 0 && base === STEPS.length - 1 && scrollY >= yLast - 28) {
        stopGlide();
        return;
      }
      want = Math.max(0, Math.min(STEPS.length - 1, base + (dy > 0 ? 1 : -1)));
    } else {
      return;
    }

    e.preventDefault();
    const now = performance.now();
    const dir = dy > 0 ? 1 : -1;
    const absDy = Math.abs(dy);
    const freshPause = now - lastWheelAt > 135;
    const reversed = dir !== gestureDir;
    const spike = absDy > lastAbsDy * 1.4 && now - gestureStart > 250;
    const expired = now >= gestureLockUntil && (e.deltaMode === 1 || absDy >= 75 || spike || now - gestureStart > 850);

    if (reversed || freshPause || expired) {
      gestureLockUntil = 0;
      wheelAcc = 0;
    }
    if (now < gestureLockUntil || (!reversed && !freshPause && !expired && now - gestureStart <= 850)) {
      lastWheelAt = now;
      lastAbsDy = absDy;
      return;
    }
    wheelAcc += dy;
    lastWheelAt = now;
    lastAbsDy = absDy;
    if (Math.abs(wheelAcc) < 20) return;

    wheelAcc = 0;
    gestureDir = dir;
    gestureStart = now;
    gestureLockUntil = now + 380;
    glideToStep(want, 440);
  };

  addEventListener("wheel", onWheel, { passive: false });
  addEventListener("mousedown", stopGlide, { passive: true });
  addEventListener("touchstart", stopGlide, { passive: true });
  addEventListener("touchmove", () => (userScrolled = true), { passive: true });

  let asked = 0;
  addEventListener(
    "scroll",
    () => {
      if (!asked) asked = requestAnimationFrame(() => ((asked = 0), read()));
      clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        if (!userScrolled || glideRaf || still.matches || innerWidth < 1000 || !words.length) return;
        const y0 = stepScrollY(0);
        const yLast = stepScrollY(STEPS.length - 1);
        if (scrollY >= y0 - innerHeight * 0.12 && scrollY <= yLast + innerHeight * 0.12) {
          const best = nearestStep();
          if (Math.abs(scrollY - stepScrollY(best)) > 16) glideToStep(best, 340);
        }
        userScrolled = false;
      }, 190);
    },
    { passive: true },
  );
  return { repaint: () => cur >= 0 && again(cur) };
}
