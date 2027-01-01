/**
 * The eleven shots of the closures opening. `at` is the place the shared scroll gives: k + 0..1 past
 * shot k. A shot holds from k - 0.2 to k + 0.15 while its line is read; the move to the next one runs
 * between k + 0.15 and k + 0.8.
 */
import {runOpening, clamp01, type Stage} from '../opening';
import {createCity, type City, type Block, type Exhibit} from './engine';

type School = [string, number, number, [string, number, number][]];
type Shot = {x: number; y: number; z: number; ax: number; ay: number; focus: number; spread: number; blur: number; haze: number};
type Look = {share: number; dim: number; warm: number; cool: number};

const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const noise = (n: number) => {
  const v = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
  return v - Math.floor(v);
};
const LENS = [1.2, 1.3, 1.25, 1.9, 1.35, 1.25, 1.2, 1.6, 1.3, 1.5, 1.4];
const TOTALS = [6598, 3464, 646];
const ENROLMENT = [403461, 304687]; // autumn 2012 and 2026 (CPS)

const el = document.querySelector<HTMLElement>('[data-opening="closures"]');
if (el) mount(el);

function mount(root: HTMLElement) {
  const zh = root.dataset.lang === 'zh';
  const schools: School[] = JSON.parse(root.querySelector('[data-cl-json]')!.textContent!);
  const after: {years: string[]; math: [number, number][]} = JSON.parse(root.querySelector('[data-cl-after]')!.textContent!);
  const closed = new Map(schools.map((s) => [s[0], s]));
  const receiving = new Map(schools.flatMap((s) => s[3].map((t) => [t[0], t] as const)));
  const canvas = root.querySelector<HTMLCanvasElement>('[data-canvas]')!;
  const tagBox = root.querySelector<HTMLElement>('[data-tags]')!;
  const ledger = root.querySelector<HTMLElement>('[data-ledger]')!;
  const rollcall = root.querySelector<HTMLElement>('[data-rollcall]')!;
  const names = [...rollcall.children] as HTMLElement[];
  const wave = new Float32Array(names.length);
  const order = new Map(schools.map((s, i) => [s[0], i]));
  const legend = root.querySelector<HTMLElement>('[data-legend]')!;
  const chapters = [...root.querySelectorAll<HTMLElement>('[data-scene]')];
  const play = root.querySelector<HTMLButtonElement>('[data-play]')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let city: City | null = null;
  let stage: Stage | null = null;
  let time = 0, ratio = 1, shown = '', dotSet = '', arrivals: number[][] = [[], [], []];
  const exhibits: Exhibit[] = [0, 1].map(() => ({x: 0, y: 0, k: 1, share: 0, dim: 0, warm: 0, cool: 0, alpha: 0}));

  // ---------- tags ----------
  const pool = new Map<string, HTMLElement>();
  function tag(key: string, x: number, y: number, html: string, cls: string, alpha: number) {
    let t = pool.get(key);
    if (!t) {
      t = document.createElement('div');
      pool.set(key, t);
      tagBox.append(t);
    }
    if (t.dataset.html !== html) {
      t.innerHTML = html;
      t.dataset.html = html;
    }
    t.className = `tag ${cls}`;
    t.style.opacity = alpha.toFixed(2);
    t.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    t.dataset.used = '1';
  }

  // ---------- where things are ----------
  const block = (role: string, name: string) => city!.byName.get(`${role}:${name}`)!;
  const centre = (b: Block) => [b.x - 25, b.y - 45] as const;

  function shots(w: number, h: number, stacked: boolean): Shot[] {
    const meta = city!.meta, [NI, NJ] = meta.grid;
    const mid = [(meta.E[0] * (NI - 1) + meta.N[0] * (NJ - 1)) / 2, (meta.E[1] * (NI - 1) + meta.N[1] * (NJ - 1)) / 2];
    const pw = stacked ? Math.min(1.16 * w, 0.64 * h) : Math.min(0.66 * w, 1.02 * h);
    const z0 = pw / 511.08;
    const zc = stacked ? Math.min((w * 2.15) / 6500, (h * 0.6) / 3400) : Math.min((w * 1.06) / 6500, (h * 0.96) / 3400);
    const ax = stacked ? 0.5 : 0.64, ay = stacked ? 0.68 : 0.54;
    const wx = stacked ? 0.5 : 0.62, wy = stacked ? 0.66 : 0.55;
    const hero = centre(block('closed', 'Altgeld')), cather = centre(block('receiving', 'Cather'));
    const went = centre(block('receiving', 'Wentworth'));
    const at = (p: readonly number[], z: number, fx = ax, fy = ay, blur = 0.55, spread = 0.2, haze = 0): Shot =>
      ({x: p[0], y: p[1], z, ax: fx, ay: fy, focus: 1 - fy, spread, blur, haze});
    return [
      at(hero, z0, ax, ay, 0.35, 0.3),
      at(hero, z0 * 1.1, ax, ay, 0.45, 0.28),
      at(mid, zc, wx, wy, 0.8, 0.13, 0.55),
      at(mid, zc * 1.14, wx, wy, 0.75, 0.15, 0.45),
      at([mid[0] - 150, mid[1] + 40], zc * 1.04, wx, wy, 0.7, 0.17, 0.4),
      at(cather, z0 * 0.56, ax, ay, 0.7, 0.16, 0.2),
      at(hero, z0 * 0.84, ax, ay, 0.45, 0.25),
      at([(hero[0] + went[0]) / 2, (hero[1] + went[1]) / 2], z0 * (stacked ? 0.52 : 0.56), ax, ay, 0.55, 0.24, 0.1),
      at(hero, z0 * 0.5, ax, stacked ? 0.68 : 0.56, 0.9, 0.04, 0.3),
      at(mid, zc * 0.98, wx, wy, 0.7, 0.16, 0.45),
      at([mid[0] - 80, mid[1] + 150], zc * 1.08, wx, wy, 1.0, 0.04, 0.3),
      at([mid[0] + 260, mid[1] - 120], zc * 0.74, 0.55, 0.56, 0.9, 0.12, 0.8),
    ];
  }

  /** What shot k shows of one block. */
  function look(k: number, b: Block, out: Look) {
    const house = b.role === 'house';
    const use = house ? b.base : b.role === 'closed' ? closed.get(b.name!)![1] / 100 : receiving.get(b.name!)![1] / 100;
    const hero = b.role === 'closed' && b.name === 'Altgeld';
    let share = use, dim = 0, warm = 0, cool = 0;
    if (k <= 1) {
      dim = hero ? 0 : k === 0 ? 0.3 : 0.66;
    } else if (k === 2) {
      if (b.role === 'closed') warm = 0.9;
      if (house) dim = 0.72;
      if (b.role === 'receiving') dim = 0.62;
    } else {
      if (b.role === 'closed') { share = 0; cool = 0.2; }
      if (k === 3) { dim = house ? 0.6 : b.role === 'closed' ? 0.72 : 0.12; }
      if (k === 4) { dim = house ? 0.66 : b.role === 'closed' ? 0.6 : 0; if (b.role === 'receiving') warm = 0.45; }
      if (k === 5) {
        const under = b.role === 'receiving' && receiving.get(b.name!)![1] < 70;
        dim = under ? 0 : 0.74;
        if (under) cool = b.name === 'Cather' ? 0.25 : 0.7;
      }
      if (k === 6) { dim = hero ? 0 : 0.6; if (hero) { share = 0.41; warm = 0.3; } }
      if (k === 7) {
        const went = b.role === 'receiving' && b.name === 'Wentworth';
        dim = hero || went ? 0 : 0.68;
        if (hero) { share = 0.41; warm = 0.3; }
        if (went) { share = 0; cool = 0.55; }
      }
      if (k === 8) dim = 0.86;
      if (k === 9) { dim = house ? 0.45 : b.role === 'closed' ? 0.4 : 0.3; }
      if (k === 10) dim = 0.84;
      if (k === 11) {
        dim = house ? 0.3 : b.role === 'closed' ? 0.3 : 0.2;
        if (b.role === 'closed') cool = 0.5;
        share *= ENROLMENT[1] / ENROLMENT[0]; // the lights that stay on, by the fall in enrolment
      }
    }
    // parks, shops and landmarks keep a little more of themselves than the rows of houses
    if (house && !b.use.startsWith('h')) dim *= 0.72;
    out.share = share; out.dim = dim; out.warm = warm; out.cool = cool;
  }

  // ---------- pupils in flight ----------
  /** Screen places of the score chart at its resting camera: the zero line and one point a year. */
  function chart(w: number, h: number, stacked: boolean) {
    const x0 = (stacked ? 0.08 : 0.45) * w, x1 = (stacked ? 0.92 : 0.93) * w;
    const zero = (stacked ? 0.55 : 0.34) * h, unit = (stacked ? 0.2 : 0.34) * h / 0.15;
    const points = after.math.map(([v], i) => [x0 + ((x1 - x0) * (i + 0.5)) / 5, zero - v * unit] as const);
    return {x0, x1, zero, points};
  }

  function dots(kind: string, w = 0, h = 0, rest?: Shot) {
    const out: number[] = [];
    arrivals = [[], [], []];
    if (kind === 'chart' && rest) {
      const stacked = w < h || w <= 760;
      const c = chart(w, h, stacked);
      const z = rest.z, cx = rest.x - (rest.ax * w - w / 2) / z, cy = rest.y - (rest.ay * h - h / 2) / z;
      const world = (sx: number, sy: number) => [cx + (sx - w / 2) / z, cy + (sy - h / 2) / z];
      let n = 0;
      const rise = (sx: number, sy: number, hue: number, delay: number) => {
        const s = schools[n % 47], from = block('closed', s[0]);
        const [tx, ty] = world(sx + (noise(n) - 0.5) * 2.2, sy + (noise(n + 3) - 0.5) * 2.2);
        out.push(from.x - 25 + (noise(n + 5) - 0.5) * 150, from.y - 90, delay + noise(n + 9) * 0.08, 0.24 + noise(n + 11) * 0.1, tx, ty, (30 + noise(n + 13) * 110) / z, hue);
        n++;
      };
      const span = c.x1 - c.x0;
      for (let x = c.x0; x <= c.x1; x += 4) rise(x, c.zero, 1, 0.02 + ((x - c.x0) / span) * 0.12);
      const path = [c.points[0], ...c.points, c.points[4]];
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = c.points[i], [bx, by] = c.points[i + 1], len = Math.hypot(bx - ax, by - ay);
        for (let d = 0; d < len; d += 2.6) rise(mix(ax, bx, d / len), mix(ay, by, d / len), 0, 0.14 + ((mix(ax, bx, d / len) - c.x0) / span) * 0.28);
      }
      for (const [px, py] of path.slice(1, -1)) {
        for (let y = c.zero + 7; y < py - 5; y += 7) rise(px, y, 0, 0.2 + ((px - c.x0) / span) * 0.28);
        for (let k = 0; k < 14; k++) rise(px + Math.cos(k * 0.45) * 4.5, py + Math.sin(k * 0.45) * 4.5, 0, 0.22 + ((px - c.x0) / span) * 0.28);
      }
      city!.setDots(new Float32Array(out));
      return;
    }
    const houses = city!.blocks.filter((b) => b.use.startsWith('h') || b.use === 'a0');
    const [NI, NJ] = city!.meta.grid;
    const push = (from: Block, to: readonly number[], hue: number, delay: number, dur: number, arc: number, n: number) => {
      out.push(from.x - 25 + (noise(n) - 0.5) * 150, from.y - 88 + (noise(n + 7) - 0.5) * 66, delay, dur,
        to[0] + (noise(n + 13) - 0.5) * 120, to[1] + (noise(n + 29) - 0.5) * 50, arc, hue);
      arrivals[hue].push(delay + dur);
    };
    if (kind === 'went') {
      const a = block('receiving', 'Wentworth'), b = block('closed', 'Altgeld');
      for (let i = 0; i < 160; i++) push(a, [b.x - 25, b.y - 60], 0, noise(i + 3) * 0.55, 0.3 + noise(i + 5) * 0.12, 30 + noise(i + 9) * 50, i);
    } else {
      // the report gives district totals only; they are shared evenly among the 47 schools for the picture
      const each = TOTALS.map((t) => schools.map((_, i) => Math.floor((t * (i + 1)) / 47) - Math.floor((t * i) / 47)));
      let n = 0;
      schools.forEach((s, i) => {
        const from = block('closed', s[0]);
        const lag = (Math.hypot(from.i - NI / 2, from.j - NJ / 2) / 10) * 0.16;
        for (let hue = 0; hue < 3; hue++) {
          if (kind === 'away' && hue !== 1) continue;
          for (let k = 0; k < each[hue][i]; k++, n++) {
            let to: readonly number[];
            if (hue === 0) {
              const t = block('receiving', s[3][k % s[3].length][0]);
              to = [t.x - 25, t.y - 72];
            } else if (hue === 1) {
              const t = houses[Math.floor(noise(n + 101) * houses.length)];
              const far = 0.35 + 0.65 * noise(n + 57);
              to = [mix(from.x, t.x, far * 0.62), mix(from.y - 60, t.y, far * 0.62)];
            } else {
              const a = noise(n + 71) * Math.PI * 2;
              to = [from.x + Math.cos(a) * 500, from.y - 650 - noise(n + 3) * 500];
            }
            push(from, to, hue, lag + noise(n) * 0.34, 0.3 + noise(n + 17) * 0.2, hue === 2 ? 40 : 90 + noise(n + 41) * 230, n);
          }
        }
      });
    }
    arrivals.forEach((a) => a.sort((x, y) => x - y));
    city!.setDots(new Float32Array(out));
  }
  const arrived = (a: number[], p: number) => {
    let lo = 0, hi = a.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (a[m] <= p) lo = m + 1; else hi = m;
    }
    return lo;
  };

  // ---------- one frame ----------
  function draw(at: number, s: Stage, dt: number) {
    const w = s.vw, h = s.vh;
    if (!city || !city.hasHero || !w || !h || document.documentElement.hasAttribute('data-focus')) return false;
    const onScreen = root.getBoundingClientRect().bottom > 0;
    if (!onScreen) return false;
    time += dt;
    const stacked = matchMedia('(max-width: 960px) and (orientation: portrait), (max-width: 760px)').matches;
    const all = shots(w, h, stacked);
    const k = Math.min(all.length - 1, Math.max(0, Math.floor(at)));
    const f = at - k;
    const next = Math.min(all.length - 1, k + 1);
    const t = smooth(0.12, 0.72, f);
    const a = all[k], b = all[next];
    // zoom in log space; pan at the pace of the change of scale, so a far move does not swoop
    const z = Math.exp(mix(Math.log(a.z), Math.log(b.z), t));
    const pan = Math.abs(b.z - a.z) > a.z * 0.02 ? clamp01((1 / z - 1 / a.z) / (1 / b.z - 1 / a.z)) : t;
    const ax = mix(a.ax, b.ax, t) * w, ay = mix(a.ay, b.ay, t) * h;
    const drift = k === 11 || next === 11 ? smooth(10.6, 11.4, at) : 0;
    const cam = {
      x: mix(a.x, b.x, pan) - (ax - w / 2) / z + drift * 90,
      y: mix(a.y, b.y, pan) - (ay - h / 2) / z - drift * 40,
      zoom: z,
    };
    const screen = (x: number, y: number) => [(x - cam.x) * z + w / 2, (y - cam.y) * z + h / 2];

    // blocks
    const [NI, NJ] = city.meta.grid;
    const from: Look = {share: 0, dim: 0, warm: 0, cool: 0}, to: Look = {share: 0, dim: 0, warm: 0, cool: 0};
    city.blocks.forEach((blk, n) => {
      look(k, blk, from);
      look(next, blk, to);
      // the lights go out as a wave from the middle of the city
      const d = Math.min(1, Math.hypot(blk.i - NI / 2, blk.j - NJ / 2) / 9) * 0.55 + noise(n) * 0.2;
      const tb = k === 2 ? smooth(0, 1, clamp01((f - 0.1) * 3 - d)) : t;
      if (blk.role === 'closed') wave[order.get(blk.name!)!] = k > 2 ? 1 : k === 2 ? tb : 0;
      blk.share = mix(from.share, to.share, tb);
      blk.dim = mix(from.dim, to.dim, tb);
      blk.warm = mix(from.warm, to.warm, tb);
      blk.cool = mix(from.cool, to.cool, tb);
      if (k === 4 && blk.role === 'receiving' && !still) blk.warm += Math.sin(time * 3 + n) * 0.08;
    });
    const hero = block('closed', 'Altgeld');
    let full = 0;
    if (k === 0) {
      // every seat the building has, then only the ones in use
      full = smooth(0.08, 0.3, f) * (1 - smooth(0.46, 0.68, f));
      hero.share = mix(0.48, 1, full);
      hero.warm = full * 0.12;
    }

    // exhibits: two buildings side by side, lit to the share who took the assigned school
    const show = smooth(7.25, 7.68, at) * (1 - smooth(8.34, 8.62, at));
    const phase = at < 7.88 ? 0 : at < 8.1 ? 1 : 2;
    const pairs = [
      {v: [0.83, 0.53], l: zh ? ['接收校搬进原楼', '要换一栋楼'] : ['Into the old building', 'Had to change']},
      {v: [0.76, 0.53], l: zh ? ['家在半英里内', '超过半英里'] : ['Within ½ mile', 'Farther']},
      {v: [0.79, 0.56], l: zh ? ['路上安全感高', '安全感一般或更低'] : ['Felt safer', 'Average or less']},
    ];
    const ew = stacked ? Math.min(0.74 * w, 0.27 * h) : Math.min(0.36 * w, 0.62 * h);
    const spots = stacked ? [[0.5, 0.6], [0.5, 0.825]] : [[0.5, 0.6], [0.82, 0.6]];
    exhibits.forEach((e, i) => {
      const [sx, sy] = [spots[i][0] * w, spots[i][1] * h];
      e.x = cam.x + (sx - w / 2) / z;
      e.y = cam.y + (sy - h / 2) / z + (1 - show) * 130 / z;
      e.k = ew / (511.08 * z);
      e.share += ((show > 0.5 ? pairs[phase].v[i] : 0) - e.share) * Math.min(1, dt * 6);
      e.alpha = show;
      if (show > 0.02) {
        tag(`ex${i}`, sx, sy - ew * 0.34, `<b>${Math.round(pairs[phase].v[i] * 100)}%</b><span>${pairs[phase].l[i]}</span>`, i ? 'blue' : 'gold', show);
      }
    });

    // flights
    const set = at > 2.9 && at < 4.45 ? 'all' : at > 6.05 && at < 7.4 ? 'went' : at > 8.25 && at < 9.12 ? 'away' : at >= 9.12 && at < 10.55 ? 'chart' : '';
    const key = set === 'chart' ? `chart:${w}x${h}` : set;
    if (set && key !== dotSet) { dots(set, w, h, all[10]); dotSet = key; }
    // each flight lands by the time its shot is at rest, and fades as the camera leaves
    const progress = set === 'all' ? clamp01((at - 3.1) / 0.62) : set === 'went' ? clamp01((at - 6.2) / 0.52) : set === 'away' ? clamp01((at - 8.34) / 0.4) : set === 'chart' ? clamp01((at - 9.16) / 0.5) : 0;
    const fade = set === 'all' ? 1 - smooth(4.15, 4.42, at) : set === 'went' ? 1 - smooth(7.12, 7.38, at) : set === 'away' ? 1 - smooth(8.92, 9.1, at) : 1 - smooth(10.2, 10.48, at);

    city.resize(Math.round(w * ratio), Math.round(h * ratio));
    city.render({
      cam, ratio, heroName: 'closed:Altgeld', heroMix: smooth(0.9, 1.25, z * ratio),
      dots: progress, dotFade: fade, dotSize: Math.max(5, Math.min(8, 7.6 * Math.sqrt(z))), flow: set === 'went', time: still ? 0 : time,
      focus: mix(a.focus, b.focus, t), spread: mix(a.spread, b.spread, t), blur: mix(a.blur, b.blur, t), haze: mix(a.haze, b.haze, t),
      exhibits,
    });
    if (!root.hasAttribute('data-live')) root.setAttribute('data-live', '');

    // tags pinned to roofs
    const pin = (b: Block, up = 112) => screen(b.x - 25, b.y - up);
    const on = (lo: number, hi: number) => smooth(lo, lo + 0.12, at) * (1 - smooth(hi - 0.12, hi, at));
    if (on(0.12, 1.3) > 0) {
      const [x, y] = pin(hero);
      const pct = Math.round(hero.share * 100);
      tag('hero', x, y, `<b>${k === 0 && full > 0.9 ? (zh ? '满座' : 'Full') : `${pct}%`}</b><span>Altgeld · ${zh ? '2012—13 学年' : '2012–13'}</span>`, 'gold', on(0.12, 1.3));
    }
    if (on(4.4, 5.3) > 0) {
      const [x, y] = pin(block('receiving', 'Cather'));
      tag('cather', x, y, `<b>30%</b><span>Cather · ${zh ? '最高一档评级' : 'top rating band'}</span>`, 'blue', on(4.4, 5.3));
    }
    if (on(5.45, 7.4) > 0) {
      const [x, y] = pin(hero);
      const renamed = at > 5.55;
      tag('door', x, y, `<b>${renamed ? 'Wentworth' : 'Altgeld'}</b><span>${renamed ? (zh ? '迁入 Altgeld 原址' : 'moved into Altgeld’s building') : (zh ? '校名撤销' : 'name retired')}</span>`, 'gold', on(5.45, 7.4));
    }
    if (on(6.35, 7.35) > 0) {
      const [x, y] = pin(block('receiving', 'Wentworth'));
      tag('oldw', x, y, `<b>${zh ? '空出' : 'Vacated'}</b><span>${zh ? 'Wentworth 原来的楼' : 'Wentworth’s old building'}</span>`, 'blue', on(6.35, 7.35));
    }
    if (on(9.5, 10.3) > 0) {
      const c = chart(w, h, stacked), a10 = on(9.5, 10.3);
      tag('zero', c.x0 + 4, c.zero - 4, `<span>${zh ? '对照：同类学校没撤的学生' : 'Comparison: similar schools that stayed open'}</span>`, 'left', a10);
      c.points.forEach(([px, py], i) => {
        // at a peak both segments fall away through the label's own place: drop it by half its width times the slope
        const sides = [c.points[i - 1], c.points[i + 1]];
        const peak = sides.every((q) => q && q[1] > py);
        const em = stacked ? 24 : Math.min(46, Math.max(26, w * 0.032));
        const drop = peak ? em * 1.2 * Math.max(...sides.map((q) => Math.abs((q[1] - py) / (q[0] - px)))) + 6 : 14;
        const shownAt = smooth(9.44 + i * 0.045, 9.56 + i * 0.045, at) * a10;
        tag(`pt${i}`, px, py + drop, `<b>−${Math.abs(after.math[i][0]).toFixed(2)}</b><span>${after.years[i].replace('-', '—')}${i === 0 ? (zh ? ' 宣布' : ' announced') : ''}</span>`, 'below gold', shownAt);
      });
    }
    if (on(10.3, 12) > 0) {
      const n = Math.round(mix(ENROLMENT[0], ENROLMENT[1], smooth(10.28, 10.64, at)));
      tag('enrol', (stacked ? 0.5 : 0.66) * w, (stacked ? 0.56 : 0.34) * h, `<b>${n.toLocaleString('en-US')}</b><span>${zh ? '全学区在校生 · 2012 → 2026 年秋' : 'District enrolment · autumn 2012 → 2026'}</span>`, 'big gold', on(10.3, 12));
    }
    for (const [key, t_] of pool) {
      if (t_.dataset.used) delete t_.dataset.used;
      else { t_.remove(); pool.delete(key); }
    }

    // the running count
    const counting = at > 3.05 && at < 4.3 ? 'all' : at > 8.3 && at < 9.12 ? 'away' : '';
    const calling = at > 1.4 && at < 3.0;
    rollcall.toggleAttribute('data-on', calling);
    if (calling) names.forEach((li, i) => li.toggleAttribute('data-out', wave[i] > 0.5));
    ledger.toggleAttribute('data-on', !!counting);
    if (counting) {
      // on the way out only the third who went elsewhere is counted again
      [0, 1, 2].forEach((i) => {
        const value = counting === 'all' || i === 1 ? arrived(arrivals[i], progress) : TOTALS[i];
        ledger.querySelector(`[data-n="${i}"]`)!.textContent = value.toLocaleString('en-US');
        (ledger.querySelector(`[data-bar="${i}"]`) as HTMLElement).style.setProperty('--v', (value / TOTALS[0]).toFixed(3));
      });
    }

    const line = Math.min(11, Math.floor(at + 0.78));
    const words = line === 4 ? (zh ? '一点光 = 一名学生；人数按全区总数均摊到各校' : 'One light = one pupil; district totals shared evenly by school')
      : line === 7 ? (zh ? '接送人数未公布，光点仅示意方向' : 'Pupil numbers not published; lights show direction only')
      : line === 8 ? (zh ? '亮窗比例 = 入读指定校的学生占比' : 'Lit share = pupils who took the assigned school')
      : line === 9 ? (zh ? '光点 = 3,464 名学生；落点为示意，不是实际学校' : 'Lights = 3,464 pupils; landing points are schematic')
      : line === 10 ? (zh ? 'NWEA 数学，撤校学生与对照组之差，单位标准差；* 显著性见正文图' : 'NWEA maths gap, displaced vs comparison pupils, in standard deviations')
      : line === 11 ? (zh ? '亮窗按全学区在校生减幅同比调暗（示意）' : 'Lit share scaled down with district enrolment (illustrative)')
      : (zh ? '亮窗比例 = 2012—13 学年利用率 · 布局为示意，非地图' : 'Lit share = utilisation 2012–13 · schematic, not a map');
    if (words !== shown) legend.textContent = shown = words;
    const playing = play.getAttribute('aria-pressed') === 'true';
    return !still && (playing || show > 0.01 && show < 0.999 || !!set && progress > 0 && fade > 0 || exhibits.some((e, i) => show > 0.5 && Math.abs(e.share - pairs[phase].v[i]) > 0.004));
  }

  root.querySelector('[data-enter]')?.addEventListener('click', () => chapters[1].click());
  if (still) { root.dataset.flat = ''; return; } // the text runs as a page, over the first picture
  stage = runOpening(root, {
    lens: LENS,
    lag: 0.2,
    chapters,
    size(s) {
      ratio = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(2_800_000 / Math.max(1, s.vw * s.vh))) * Math.max(0.6, s.fine);
    },
    draw,
  });

  createCity(canvas, '/closures/').then(async (c) => {
    if (!c) { root.dataset.flat = ''; return; }
    city = c;
    await c.loadHero();
    stage?.kick();
    await c.loadTiles();
    root.dataset.city = '';
    stage?.kick();
  }).catch((e) => {
    console.error(e);
    root.dataset.flat = '';
  });
}
