/**
 * The three specimens of the geography page. Each picture has a twin that carries numbers (red: what
 * part a pixel is; green, blue: its values), so the page can colour exactly the pixels the reader's
 * answer reaches: water up the valleys, a pit down the trench face, one year after another on the silt.
 *
 * Kept light: the pixels that can ever change are listed once, each frame looks its colour up in a small
 * table, a frame is drawn at most once, and text is rewritten in place (the site's body:has() rules
 * make every change of structure dear).
 */

interface Data {
  w: number;
  h: number;
  px: Uint8ClampedArray;
}
interface Geo {
  size: [number, number];
  river: [number, number][];
  valley: [number, number][];
  sill: number;
  face: Record<"west0" | "west15" | "east0" | "east15", [number, number]>;
  need: number;
  layers: { year: number; load: number; z1: number }[];
  stack: { base: [number, number]; per: number; rx: number; ry: number };
}
type Setup = (root: HTMLElement, canvas: HTMLCanvasElement, base: ImageBitmap, data: Data, geo: Geo, zh: boolean) => void;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const dir = "/field/geography";
/** a colour as one 32-bit word of canvas pixels */
const word = (r: number, g: number, b: number, a: number) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;

async function picture(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return createImageBitmap(await res.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
}
async function numbers(url: string): Promise<Data> {
  const im = await picture(url);
  const c = document.createElement("canvas");
  c.width = im.width;
  c.height = im.height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(im, 0, 0);
  return { w: c.width, h: c.height, px: g.getImageData(0, 0, c.width, c.height).data };
}
/** a layer of colour the size of the data picture, laid over the block with the block's own shading */
function layer(d: Data) {
  const canvas = document.createElement("canvas");
  canvas.width = d.w;
  canvas.height = d.h;
  const g = canvas.getContext("2d")!;
  const image = g.createImageData(d.w, d.h);
  return { canvas, words: new Uint32Array(image.data.buffer), put: () => g.putImageData(image, 0, 0) };
}
/** the pixels of the data picture that pass a test, as positions */
function where(d: Data, test: (part: number, g: number) => boolean) {
  const found: number[] = [];
  for (let p = 0; p < d.w * d.h; p++) if (test(d.px[p * 4], d.px[p * 4 + 1])) found.push(p);
  return Uint32Array.from(found);
}
/** run a value towards a goal, frame by frame */
function glide(from: number, to: number, ms: number, step: (v: number) => void, done?: () => void) {
  if (still || ms <= 0) {
    step(to);
    done?.();
    return () => {};
  }
  let raf = 0;
  const t0 = performance.now();
  const go = (now: number) => {
    const k = clamp01((now - t0) / ms);
    step(from + (to - from) * k * k * (3 - 2 * k));
    if (k < 1) raf = requestAnimationFrame(go);
    else done?.();
  };
  raf = requestAnimationFrame(go);
  return () => cancelAnimationFrame(raf);
}
/** at most one drawing a frame, however many things changed */
function once(draw: (now: number) => void) {
  let raf = 0;
  return () => {
    raf ||= requestAnimationFrame((now) => {
      raf = 0;
      draw(now);
    });
  };
}
/** rewrite an element's words in place, and only when they differ */
function say(el: Element, words: string) {
  const node = el.firstChild;
  if (node && node.nodeType === 3 && el.childNodes.length === 1) {
    if ((node as Text).data !== words) (node as Text).data = words;
  } else if (words || node) el.textContent = words;
}
/** put a label at a point of the picture */
function put(el: HTMLElement, x: number, y: number, size: [number, number]) {
  el.style.left = `${((x / size[0]) * 100).toFixed(2)}%`;
  el.style.top = `${((y / size[1]) * 100).toFixed(2)}%`;
}

/** on a narrow screen the controls sit under the block: bring the block back before it answers */
function show(el: HTMLElement) {
  // the page already keeps room for the header when it scrolls (base.css, scroll-padding-top)
  const box = el.getBoundingClientRect(), top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  if (box.top < top - 24 || box.bottom > innerHeight) el.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
}

// ---------------------------------------------------------------- the First Bend: raise the water
const bend: Setup = (root, canvas, base, data, geo, zh) => {
  const g = canvas.getContext("2d")!;
  const water = layer(data);
  const range = root.querySelector<HTMLInputElement>("[data-range]")!;
  const out = root.querySelector<HTMLOutputElement>("[data-level]")!;
  const rise = root.querySelector<HTMLButtonElement>("[data-rise]")!;
  const answer = root.querySelector<HTMLElement>("[data-answer]")!;
  const sill = root.querySelector<HTMLElement>("[data-sill]")!;
  const RIVER = 1817, SILL = 2398;
  // green: where the lake first reaches, in steps of 5 m from 1800 (255: never); blue: the ground, 6 m from 1500
  const cells = where(data, (part, code) => part === 2 && code !== 255);
  const first = Uint8Array.from(cells, (p) => data.px[p * 4 + 1]);
  const ground = Uint8Array.from(cells, (p) => data.px[p * 4 + 2]);
  const tone = new Uint32Array(256), SHORE = word(214, 236, 240, 235);
  const south = geo.valley.slice(geo.sill);
  let level = RIVER, painted = -1, spill = 0, seen = false, on = true, until = 0, stop = () => {};

  const paint = () => {
    for (let a = 0; a < 256; a++) {
      const depth = level - (1800 + a * 5), deep = clamp01(depth / 260);
      tone[a] = level <= RIVER + 1 || depth < 0 ? 0 : word(104 - 68 * deep, 190 - 92 * deep, 212 - 62 * deep, 178 + 62 * deep);
    }
    const shore = (level - 1509) / 6; // ground this close under the water is its edge
    for (let k = 0; k < cells.length; k++) {
      const c = tone[first[k]];
      water.words[cells[k]] = c && ground[k] > shore ? SHORE : c;
    }
    water.put();
  };
  const path = (p: [number, number][], to: number) => {
    g.beginPath();
    for (let i = 0; i <= Math.min(to, p.length - 1); i++) i ? g.lineTo(p[i][0], p[i][1]) : g.moveTo(p[i][0], p[i][1]);
  };
  const draw = (t: number) => {
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(base, 0, 0);
    g.drawImage(water.canvas, 0, 0, canvas.width, canvas.height);
    // the river as it runs now
    g.lineCap = g.lineJoin = "round";
    path(geo.river, geo.river.length);
    g.strokeStyle = "rgba(186, 231, 244, .85)";
    g.lineWidth = 2.4;
    g.stroke();
    if (spill <= 0) return;
    // past the highest point it runs on south, where the old guess had it
    path(south, Math.ceil(1 + spill * (south.length - 1)));
    g.strokeStyle = "rgba(143, 220, 243, .9)";
    g.lineWidth = 6;
    g.stroke();
    g.setLineDash([3, 16]);
    g.lineDashOffset = -t * 34;
    g.strokeStyle = "#fff";
    g.lineWidth = 2.4;
    g.stroke();
    g.setLineDash([]);
  };
  const frame = (now: number) => {
    // the water's numbers come in steps of 5 and 6 m: repainting finer than that shows nothing
    const step = level >= SILL || level <= RIVER + 1 ? level : level - (level % 4);
    if (painted !== step) {
      paint();
      painted = step;
    }
    const want = level >= SILL ? 1 : 0;
    spill = still ? want : spill + Math.sign(want - spill) * Math.min(Math.abs(want - spill), 0.016);
    draw(now / 1000);
    // the running water moves on for a while, then rests
    if (on && !still && spill > 0 && (spill !== want || now < until)) ask();
  };
  const ask = once(frame);
  const set = (v: number) => {
    level = Math.round(v);
    if (range.value !== String(level)) range.value = String(level);
    say(out, zh ? `${level} 米` : `${level.toLocaleString("en-US")} m`);
    const over = level >= SILL;
    if (over !== sill.hasAttribute("data-over")) sill.toggleAttribute("data-over", over);
    if (over) {
      until = performance.now() + 9000;
      if (!seen) {
        seen = true;
        answer.hidden = false;
        say(sill, sill.dataset.height!);
      }
    }
    ask();
  };
  range.addEventListener("input", () => {
    stop();
    set(Number(range.value));
  });
  rise.addEventListener("click", () => {
    stop();
    show(canvas.parentElement!);
    const from = level >= SILL ? RIVER : level;
    stop = glide(from, SILL, ((SILL - from) / 600) * 6500, set);
  });
  new IntersectionObserver(([e]) => {
    on = e.isIntersecting;
    if (on && level >= SILL) {
      until = performance.now() + 9000;
      ask();
    }
  }).observe(canvas);
  answer.hidden = true;
  set(RIVER);
};

// ---------------------------------------------------------------- Kaifeng: dig on both sides of the wall
const kaifeng: Setup = (root, canvas, base, data, geo, zh) => {
  const g = canvas.getContext("2d")!;
  const earth = layer(data);
  const gOut = root.querySelector<HTMLInputElement>("[data-g-out]")!;
  const gIn = root.querySelector<HTMLInputElement>("[data-g-in]")!;
  const oOut = root.querySelector<HTMLOutputElement>("[data-out]")!;
  const oIn = root.querySelector<HTMLOutputElement>("[data-in]")!;
  const button = root.querySelector<HTMLButtonElement>("[data-dig]")!;
  const answer = root.querySelector<HTMLElement>("[data-answer]")!;
  const mOut = root.querySelector<HTMLElement>("[data-mark-out]")!;
  const mIn = root.querySelector<HTMLElement>("[data-mark-in]")!;
  const { west0, west15, east0, east15 } = geo.face;
  /** a point of the front face: metres from the west end, metres down */
  const at = (x: number, d: number): [number, number] => {
    const u = x / 46, v = d / 15;
    return [
      (west0[0] * (1 - u) + east0[0] * u) * (1 - v) + (west15[0] * (1 - u) + east15[0] * u) * v,
      (west0[1] * (1 - u) + east0[1] * u) * (1 - v) + (west15[1] * (1 - u) + east15[1] * u) * v,
    ];
  };
  const half = (d: number) => 17.1 - 15.1 * Math.min(1, Math.max(0, (11 - d) / 8.7)) ** 0.82;
  const tall = (d: number) => d >= 2.3 && d <= 11;
  /** half the width the wall takes at a depth, nothing above its top or below its foot */
  const edge = (d: number) => (tall(d) ? half(d) + 0.2 : 0.2);

  // each pixel of earth once: which pit it belongs to (0 outside, 1 inside, 2 the wall between, 3 the far side),
  // whether it was filled in by hand (+4), and its depth in sixteenths of a metre
  const scale = canvas.width / data.w;
  const cells = where(data, (part) => part === 1 || part === 2);
  const key = new Uint16Array(cells.length);
  for (let k = 0; k < cells.length; k++) {
    const p = cells[k], code = data.px[p * 4 + 1], depth = code / 16, x = (p % data.w) * scale;
    const front = x <= east0[0] + 1, m = ((x - west0[0]) / (east0[0] - west0[0])) * 46;
    const pit = !front ? 3 : tall(depth) && Math.abs(m - 23) <= half(depth) ? 2 : m < 23 ? 0 : 1;
    const drawn = front && data.px[p * 4] === 1 ? 4 : 0;
    key[k] = ((pit + drawn) << 8) | code;
  }
  const tone = new Uint32Array(8 << 8), SHADOW = word(22, 17, 13, 212), PALE = word(46, 38, 30, 104);
  const dug = { out: 0, in: 0 };
  let opened = false, painted = "", stop = () => {};

  const paint = () => {
    const now = `${Math.round(dug.out * 16)} ${Math.round(dug.in * 16)} ${opened}`;
    if (now === painted) return;
    painted = now;
    const reach = [dug.out, dug.in, Math.max(dug.out, dug.in), Math.min(dug.out, dug.in)];
    for (let kind = 0; kind < 8; kind++)
      for (let c = 0; c < 256; c++) tone[(kind << 8) | c] = c / 16 > reach[kind & 3] ? SHADOW : opened && kind > 3 ? PALE : 0;
    for (let k = 0; k < cells.length; k++) earth.words[cells[k]] = tone[key[k]];
    earth.put();
  };
  const trace = () => {
    g.beginPath();
    for (let k = 0; k <= 18; k++) {
      const [x, y] = at(23 - half(2.3 + (8.7 * k) / 18), 2.3 + (8.7 * k) / 18);
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    for (let k = 18; k >= 0; k--) g.lineTo(...at(23 + half(2.3 + (8.7 * k) / 18), 2.3 + (8.7 * k) / 18));
    g.closePath();
  };
  const line = (from: number, to: number, d: number) => {
    g.beginPath();
    g.moveTo(...at(from, d));
    g.lineTo(...at(to, d));
    g.stroke();
  };
  /** the Song deposits from `top`, as far as the pit has gone */
  const light = (top: number, foot: number, deep: number, ends: (d: number) => [number, number]) => {
    const to = Math.min(foot, deep);
    if (to <= top) return;
    const [a, b] = ends(top), [c, d] = ends(to);
    g.beginPath();
    g.moveTo(...at(a, top));
    g.lineTo(...at(b, top));
    g.lineTo(...at(d, to));
    g.lineTo(...at(c, to));
    g.closePath();
    g.fill();
  };
  const draw = () => {
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(base, 0, 0);
    // what has not been dug is in shadow; what was filled in by hand stays paler than what was measured
    paint();
    g.drawImage(earth.canvas, 0, 0, canvas.width, canvas.height);
    const met = { out: opened ? Math.min(dug.out, 8) : dug.out, in: opened ? Math.min(dug.in, 11) : dug.in };
    if (opened) {
      g.fillStyle = "rgba(255, 186, 92, .5)";
      light(8, 9, dug.out, (d) => [0, 23 - half(d)]);
      light(11, 11.95, dug.in, () => [23, 46]);
    }
    g.lineWidth = 3;
    g.strokeStyle = "#ffc273";
    line(0.3, 23 - edge(met.out), met.out);
    line(23 + edge(met.in), 45.7, met.in);
    if (opened) {
      g.lineWidth = 2;
      g.strokeStyle = "rgba(255, 248, 232, .9)";
      trace();
      g.stroke();
    }
    put(mOut, ...at(0.3, dug.out), geo.size);
    put(mIn, ...at(45.7, dug.in), geo.size);
  };
  const ask = once(draw);
  const metres = (v: number) => (zh ? `${v} 米` : `${v} m`);
  const label = () => {
    say(oOut, metres(Number(gOut.value)));
    say(oIn, metres(Number(gIn.value)));
  };
  for (const input of [gOut, gIn]) {
    input.addEventListener("input", () => {
      stop();
      if (opened) {
        opened = false;
        answer.hidden = true;
        say(mOut, zh ? "墙外" : "Outside");
        say(mIn, zh ? "墙里" : "Inside");
        mOut.removeAttribute("data-found");
        mIn.removeAttribute("data-found");
      }
      dug.out = Number(gOut.value);
      dug.in = Number(gIn.value);
      label();
      ask();
    });
  }
  button.addEventListener("click", () => {
    stop();
    show(canvas.parentElement!);
    const guess = { out: Number(gOut.value), in: Number(gIn.value) };
    opened = true;
    answer.hidden = true;
    stop = glide(0, 1, 3600, (k) => {
      // both sides go down together; each stops a metre into the Song, met at 8 m and at 11 m
      dug.out = Math.min(9, k * 11.95);
      dug.in = Math.min(11.95, k * 11.95);
      ask();
    }, () => {
      answer.hidden = false;
      say(mOut, zh ? `墙外约 8 米（你猜 ${guess.out}）` : `Outside about 8 m (you: ${guess.out})`);
      say(mIn, zh ? `墙里近 11 米（你猜 ${guess.in}）` : `Inside nearly 11 m (you: ${guess.in})`);
      mOut.setAttribute("data-found", "");
      mIn.setAttribute("data-found", "");
    });
  });
  answer.hidden = true;
  dug.out = Number(gOut.value);
  dug.in = Number(gIn.value);
  label();
  draw();
};

// ---------------------------------------------------------------- the Yellow River: stack the years
const river = (column: ImageBitmap, cap: ImageBitmap): Setup => (root, canvas, base, _data, geo, zh) => {
  const g = canvas.getContext("2d")!;
  const range = root.querySelector<HTMLInputElement>("[data-range]")!;
  const out = root.querySelector<HTMLOutputElement>("[data-years]")!;
  const button = root.querySelector<HTMLButtonElement>("[data-pour]")!;
  const answer = root.querySelector<HTMLElement>("[data-answer]")!;
  const sum = root.querySelector<HTMLElement>("[data-sum]")!;
  const layers = geo.layers;
  const [cx, cy] = geo.stack.base, { rx, ry, per } = geo.stack;
  const finding = answer.textContent!;
  let shown = 0, stop = () => {};

  const draw = () => {
    const whole = Math.min(layers.length, Math.floor(shown)), part = shown - whole;
    const under = whole ? layers[whole - 1].z1 : 0;
    const top = whole >= layers.length ? under : under + part * (layers[whole].z1 - under);
    const lift = top * per;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(base, 0, 0);
    if (top > 0) {
      // as much of the column as is stacked: its foot, its two sides, up to the height reached
      g.save();
      g.beginPath();
      g.moveTo(cx - rx * 1.02, cy - lift);
      g.lineTo(cx - rx * 1.02, cy);
      g.ellipse(cx, cy, rx * 1.02, ry * 1.02, 0, Math.PI, 0, true);
      g.lineTo(cx + rx * 1.02, cy - lift);
      g.closePath();
      g.clip();
      g.drawImage(column, 0, 0);
      g.restore();
      g.drawImage(cap, 0, -lift);
    }
    const n = Math.floor(shown + 0.001);
    const total = layers.slice(0, n).reduce((s, l) => s + l.load, 0);
    put(sum, cx, cy - lift, geo.size);
    say(sum, n ? (zh ? `${layers[n - 1].year}—2025 · ${total.toFixed(1)} 亿吨` : `${layers[n - 1].year}–2025: ${Math.round(total * 100).toLocaleString("en-US")} Mt`) : "");
  };
  const ask = once(draw);
  const pick = () => Number(range.value);
  const label = () => say(out, zh ? `${pick()} 年` : `${pick()} ${pick() === 1 ? "year" : "years"}`);
  range.addEventListener("input", () => {
    stop();
    answer.hidden = true;
    label();
    shown = pick();
    ask();
  });
  button.addEventListener("click", () => {
    stop();
    show(canvas.parentElement!);
    answer.hidden = true;
    const guess = pick();
    stop = glide(0, geo.need, geo.need * 260, (v) => {
      shown = v;
      ask();
    }, () => {
      answer.hidden = false;
      const miss = guess - geo.need;
      const verdict = miss === 0 ? (zh ? "猜中了。" : "Spot on. ") : zh ? `你猜 ${guess} 年，${miss < 0 ? "少" : "多"}了 ${Math.abs(miss)} 年。` : `You said ${guess}: ${Math.abs(miss)} too ${miss < 0 ? "few" : "many"}. `;
      say(answer, verdict + finding);
    });
  });
  answer.hidden = true;
  label();
  draw();
};

async function start(root: HTMLElement, zh: boolean) {
  const id = root.dataset.specimen as "bend" | "kaifeng" | "river";
  const frame = root.querySelector<HTMLElement>("[data-frame]")!;
  const canvas = frame.querySelector("canvas")!;
  frame.dataset.loading = zh ? "正在搬标本" : "Setting out the specimen";
  const geo = JSON.parse(root.querySelector("[data-geo]")!.textContent!) as Geo;
  const [base, data, layers] = await Promise.all([
    picture(`${dir}/${id}.avif`),
    id === "river" ? Promise.resolve({ w: 0, h: 0, px: new Uint8ClampedArray() }) : numbers(`${dir}/${id}-data.webp`),
    id === "river" ? Promise.all([picture(`${dir}/river-col.avif`), picture(`${dir}/river-cap.avif`)]) : Promise.resolve(null),
  ]);
  // the pictures and the points of the geometry share one frame
  const setup = id === "bend" ? bend : id === "kaifeng" ? kaifeng : river(layers![0], layers![1]);
  canvas.width = geo.size[0];
  canvas.height = geo.size[1];
  root.querySelector<HTMLElement>("[data-ctl]")!.hidden = false;
  setup(root, canvas, base, data, geo, zh);
  frame.dataset.live = "";
  delete frame.dataset.loading;
}

const host = document.querySelector<HTMLElement>("[data-specimens]");
if (host) {
  const zh = host.dataset.lang === "zh";
  // the three on the table arrive one by one on a slow line: say so while they are on the way
  host.querySelectorAll<HTMLElement>(".hall .pic").forEach((pic) => {
    const wanted = [...pic.querySelectorAll("img")].filter((im) => !im.complete);
    if (!wanted.length) return;
    pic.dataset.loading = zh ? "正在搬标本" : "Setting out the specimen";
    Promise.all(wanted.map((im) => im.decode().catch(() => {}))).then(() => delete pic.dataset.loading);
  });
  // each block fetches its pictures only as it comes near
  const near = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        near.unobserve(e.target);
        start(e.target as HTMLElement, zh).catch((err) => {
          delete (e.target as HTMLElement).querySelector<HTMLElement>("[data-frame]")!.dataset.loading;
          console.error(err);
        });
      }
    },
    { rootMargin: "400px 0px" },
  );
  host.querySelectorAll("[data-specimen]").forEach((el) => near.observe(el));
}
