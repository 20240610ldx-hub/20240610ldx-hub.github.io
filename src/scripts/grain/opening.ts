/** Moves the pole with the page. How far the page has been scrolled (in screens) says where the eye is and what year it
 *  is; the dealing-out of the grain, the walk of the pad and the painting of the wall run on their own clock. */
import { Heap, type Data } from "./heap";
import { View, WALL, breath, clamp, mixed, smooth, type Eye, type Sign } from "./view";

interface Say { el: HTMLElement; pose: string; at: number; run: number; head: HTMLElement; sign: Sign | null; on: number; off: number; room: boolean; keep: number[] }

export async function initGrain(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const all = <T extends HTMLElement = HTMLElement>(q: string) => [...root.querySelectorAll<T>(q)];
  const stage = $("[data-stage]"), canvas = $<HTMLCanvasElement>("canvas"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const zh = root.dataset.lang === "zh", D: Data = JSON.parse($("[data-grain-json]").textContent!), [Y0, Y1] = D.years;
  await breath();
  const heap = new Heap(D);
  await breath();
  let made: View | null = null;
  try {
    // this type is in the page itself
    await document.fonts.load(`900 40px "Grain Title"`, zh ? "粮" : "g").catch(() => []);
    made = await View.make(canvas, heap, zh ? ["南", "北"] : ["S", "N"]);
  } catch (e) {
    console.warn(e);
  }
  if (!made) {
    root.removeAttribute("data-live");
    all("[data-still]").forEach((s) => s.prepend(Object.assign(new Image(), { loading: "lazy", alt: "", src: `/grain/still-${s.dataset.still}.avif`, className: "alone" })));
    return;
  }
  const V = made;
  const steps = all(".step"), says: Say[] = all("[data-say]").map((el, i) => ({ el, pose: el.dataset.pose!, at: Number(steps[i].style.getPropertyValue("--at")), run: Number(steps[i].style.getPropertyValue("--span")), head: el.querySelector<HTMLElement>("h1, h2")!, sign: null, on: 0, off: 0, room: true, keep: [] }));
  const K = Object.fromEntries(says.map((s, i) => [s.pose, i])) as Record<string, number>, at = (k: string) => says[K[k]].at;
  const range = $<HTMLInputElement>("[data-pad]"), told = $("[data-told]"), whens = all("[data-when]"), tags = all("[data-tag]").map((el) => ({ el, i: D.p.findIndex((p) => p.en === el.dataset.tag), pose: el.dataset.in!, n: el.querySelector("b")! }));
  const marks = all("[data-mark]").map((el) => ({ el, y: Number(el.dataset.mark), who: el.dataset.who })), grip = $("[data-grip]"), tip = $("[data-tip]"), tipB = tip.querySelector("b")!, tipS = tip.querySelector("small")!;
  const pick = $<HTMLInputElement>("[data-year]"), said = $("[data-said]"), out = $<HTMLOutputElement>("[data-out]"), lift = $<HTMLButtonElement>("[data-lift]"), deal = $<HTMLButtonElement>("[data-deal]"), back = $<HTMLButtonElement>("[data-back]");
  const num = (x: number) => Math.round(x).toLocaleString("en-US"), deg = (x: number) => (zh ? `北纬 ${x.toFixed(2)} 度` : `${x.toFixed(2)}°N`);

  let W = 1, H = 1, want = 0, now = -1, seen = false, raf = 0, before = 0, clock = 0, pose = -1;
  let year = Y0, share = 0, pour = 0, speed = 0, spin = 0, held: number | null = null, hop = 0, from = 0, last = "";
  const free = { year: Y1, on: D.p.map(() => 1), deal: false }, shown = D.p.map(() => 1);
  /** the first year's stroke on the wall, how much higher each following one is, and how long and thick they are */
  let TOP = 3.1, RISE = 0.098, LONG = 1;
  let eyes: Record<string, Eye> = {}, coal: ReturnType<View["strokes"]>, chalk: ReturnType<View["strokes"]>;

  // ---------------------------------------------------------------- where the eye goes
  let lettered = false;
  function measure() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    size();
    const a = W / H, wide = W >= 900, w = wide ? Math.max(35.4, 19.4 * a) : 34, h = w / a;
    // the pole lies about two thirds of the way down
    const main: Eye = { x: wide ? 32.6 : 32.8, y: wide ? h * 0.115 + clamp((790 - H) / 160) * 1.5 : h * 0.5 - mixed(6.6, 8.6, clamp((H - 580) / 180)), w, pitch: 0.26, yaw: 0 };
    if (wide) (TOP = 3.1), (RISE = 0.098), (LONG = 1);
    else (TOP = 4), (LONG = 1.9);
    // on a phone the strokes stand between the words and the pole; where there is no room for them they are left out
    const e0 = V.aim(main), foot = (k: string) => { const el = says[K[k]].el; return V.onWall(W / 2, el.offsetTop + el.offsetHeight + 26, main)[1]; };
    if (!wide) {
      const all = Math.min(...["still", "even", "now", "deal", "hand"].map(foot)), few = Math.min(...["still", "now"].map(foot));
      RISE = clamp(((all - TOP) / 78 > 0.08 ? all - TOP : few - TOP) / 78, 0.07, 0.32);
    }
    for (const s of says) s.room = wide || foot(s.pose) > TOP + 78 * RISE - 0.05;
    V.shade = wide ? [90, 100] : [8, 26];
    const near = (x: number, yaw: number, drop: number): Eye => (wide ? { x, y: 1.25, w: Math.max(12.8, 7.3 * a), pitch: 0.37, yaw } : { x, y: drop, w: 9, pitch: 0.42, yaw: yaw * 1.15 });
    eyes = { main, south: near(wide ? 26 : 27.2, 0.28, 4.1), north: near(wide ? 42.5 : 43.4, -0.28, 4.1) };
    V.lines.length = 0;
    // a stroke on the wall is seen past the pole, so it stands a little inside the latitude it marks
    const far = w / a / 2 / Math.tan(0.22), put = (lat: number) => main.x + (lat - main.x) * (1 - WALL / far), list: Parameters<View["strokes"]>[0] = [];
    let jig = 7;
    const r = () => (jig = (jig * 16807) % 2147483647) / 2147483647 - 0.5;
    D.balance.forEach((b, i) => {
      const y = TOP + i * RISE, l = (((Y0 + i) % 10 === 0 ? 0.44 : 0.24) + r() * 0.06) * LONG;
      list.push([put(b) - l + r() * 0.05, y + r() * 0.03, put(b) + l + r() * 0.05, y + r() * 0.03, 0.026 * LONG ** 1.3, Y0 + i]);
    });
    coal = V.strokes(list, [0.17, 0.15, 0.145], [0.86, 0.82, 0.74]);
    const P = Object.entries(D.people).map(([y, l]) => [Number(y), l]), red: typeof list = [];
    const up = (y: number) => TOP + (y - Y0) * RISE;
    P.forEach(([y, l]) => {
      red.push([put(l) - 0.36 * LONG + r() * 0.05, up(y) + r() * 0.03, put(l) + 0.36 * LONG + r() * 0.05, up(y) + r() * 0.03, 0.045 * LONG, y]);
    });
    chalk = V.strokes(red, [0.62, 0.15, 0.09], [0.96, 0.46, 0.34]);
    const first = says[lettered ? Math.max(pose, 0) : 0];
    letter(first);
    says.forEach(clear);
    if (lettered) letters(first);
    // the hand's own handle lies along the pole
    const p = V.screen([18, -0.2, 1.6], e0.M), q = V.screen([47, -0.2, 1.6], e0.M);
    range.style.cssText = `left:${p.x}px;width:${q.x - p.x}px;top:${p.y - 34}px;`;
    wake();
  }
  /** the headings but the one being read, one to a frame so that nothing stutters */
  let round = 0;
  async function letters(done: Say) {
    const n = ++round;
    for (const q of says) {
      if (q === done) continue;
      await breath();
      if (n !== round) return;
      letter(q);
      clear(q);
    }
    root.setAttribute("data-lettered", "");
    wake();
  }
  /** where the words of a step stand on the page: no grain comes down behind them */
  function clear(s: Say) {
    const st = stage.getBoundingClientRect(), all = [...s.el.querySelectorAll(".body, .aside, .play, .told, .go")].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    s.keep = [Math.min(...all.map((r) => r.left)) - st.left - 6, Math.min(...all.map((r) => r.top)) - st.top - 2, Math.max(...all.map((r) => r.right)) - st.left + 6, Math.max(...all.map((r) => r.bottom)) - st.top + 4];
  }
  /** take the heading as the page has set it and make a picture of it for the wall */
  function letter(s: Say) {
    const box = s.head.getBoundingClientRect(), st = stage.getBoundingClientRect(), dpr = Math.min(2.5, (devicePixelRatio || 1) * 1.4), pad = 12;
    if (!box.width) return;
    const c = Object.assign(document.createElement("canvas"), { width: Math.ceil((box.width + pad * 2) * dpr), height: Math.ceil((box.height + pad * 2) * dpr) }), g = c.getContext("2d")!;
    g.fillRect(0, 0, c.width, c.height);
    g.scale(dpr, dpr);
    g.fillStyle = "#fff";
    g.textBaseline = "alphabetic";
    const walk = document.createTreeWalker(s.head, NodeFilter.SHOW_TEXT), rg = document.createRange(), lines = new Map<number, [number, number, number]>();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const f = getComputedStyle(n.parentElement!), t = n.textContent!;
      g.font = `${f.fontWeight} ${f.fontSize} ${f.fontFamily}`;
      (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = f.letterSpacing === "normal" ? "0px" : f.letterSpacing;
      const m = g.measureText("永g"), rise = m.fontBoundingBoxAscent, tall = rise + m.fontBoundingBoxDescent;
      let run = "", x = 0, y = -1e9;
      const flush = () => (run.trim() && g.fillText(run, x, y), (run = ""));
      for (let i = 0; i < t.length; i++) {
        rg.setStart(n, i);
        rg.setEnd(n, i + 1);
        const r = rg.getBoundingClientRect();
        if (!r.width) continue;
        const base = r.top - box.top + pad + (r.height - tall) / 2 + rise;
        if (Math.abs(base - y) > 4) flush(), (x = r.left - box.left + pad), (y = base);
        run += t[i];
        // how far down each line reaches, tails and all
        const l = lines.get(Math.round(y)) ?? [1e9, 0, y + parseFloat(f.fontSize) * 0.2];
        lines.set(Math.round(y), [Math.min(l[0], r.left - box.left + pad), Math.max(l[1], r.right - box.left + pad), l[2]]);
      }
      flush();
    }
    if (s.sign) V.gl.deleteTexture(s.sign.t);
    const E = eye(s.at + s.run * 0.5), x0 = box.left - st.left - pad, y0 = box.top - st.top - pad, x1 = x0 + box.width + pad * 2, y1 = y0 + box.height + pad * 2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const l = V.onWall(x0, my, E)[0], q = V.onWall(x1, my, E)[0], t = V.onWall(mx, y0, E)[1], b = V.onWall(mx, y1, E)[1];
    // seen from the side it runs along the wall; seen from the front it stands exactly where the page has it
    const at = E.yaw ? [l, b, q, b, l, t, q, t] : [V.onWall(x0, y1, E), V.onWall(x1, y1, E), V.onWall(x0, y0, E), V.onWall(x1, y0, E)].flat();
    s.sign = { t: V.picture(c, false), at, on: s.on, off: s.off };
    if (!E.yaw) return;
    // what follows on the page starts below the letters as they stand on the wall, where they run askew
    const M = V.aim(E).M, seen = (x: number, y: number) => V.screen([mixed(l, q, x / (x1 - x0)), mixed(t, b, y / (y1 - y0)), WALL], M);
    const feet = [...lines.values()].map(([a, z, y]) => [seen(a, y), seen(z, y)]);
    for (const el of [s.el.querySelector<HTMLElement>("[data-when]")!, s.el.querySelector<HTMLElement>(".body")!]) {
      el.style.marginTop = "";
      const r = el.getBoundingClientRect(), left = r.left - st.left, right = left + (el.matches(".body") ? r.width : parseFloat(getComputedStyle(el).fontSize) * 2.4);
      const low = Math.max(...feet.flatMap(([a, z]) => [left, right, a.x, z.x].filter((x) => x >= Math.max(left, a.x) && x <= Math.min(right, z.x)).map((x) => mixed(a.y, z.y, (x - a.x) / (z.x - a.x)))));
      if (low + 4 > r.top - st.top) el.style.marginTop = `${Math.ceil(low + 4 - r.top + st.top)}px`;
    }
  }
  const go = (a: Eye, b: Eye, t: number): Eye => ({ x: mixed(a.x, b.x, t), y: mixed(a.y, b.y, t), w: Math.exp(mixed(Math.log(a.w), Math.log(b.w), t)), pitch: mixed(a.pitch, b.pitch, t), yaw: mixed(a.yaw, b.yaw, t) });
  function eye(y: number): Eye {
    const s = at("south"), n = at("north"), m = at("now"), a = smooth(s - 0.28, s + 0.22, y), b = smooth(n - 0.32, n + 0.24, y), c = smooth(m - 0.28, m + 0.24, y);
    return c > 0 ? go(eyes.north, eyes.main, c) : b > 0 ? go(eyes.south, eyes.north, b) : go(eyes.main, eyes.south, a);
  }
  /** the year the page has come to */
  function due(y: number) {
    const f = (k: string, a: number, b: number) => clamp((y - at(k) - a) / (says[K[k]].run - a - b));
    if (y >= at("hand") - 0.1) return free.year;
    if (y >= at("deal")) return 2025;
    if (y >= at("now")) return mixed(2015, 2026, f("now", 0.3, 0.25));
    if (y >= at("north")) return mixed(2003, 2015, f("north", 0.3, 0.1));
    if (y >= at("south")) return mixed(1980, 2003, f("south", 0.25, 0.1));
    return mixed(Y0, 1980, f("still", 0.05, 0.15));
  }

  // ---------------------------------------------------------------- one moment
  function step(dt: number, calm: boolean) {
    const s = dt / 1000, y = now, hand = y >= at("hand") - 0.1;
    clock += s;
    let i = says.findIndex((q, k) => y < (says[k + 1]?.at ?? 1e9) - (says[k + 1]?.pose === "deal" ? 0 : 0.12));
    if (i < 0) i = says.length - 1;
    if (i !== pose) take(i);
    const p = says[i].pose;

    // without motion the page is always where it will end up
    if (calm) year = due(y);
    // dealt out equally, or not
    const goal = p === "even" || p === "deal" || (hand && free.deal) ? 1 : 0, key = year < 2000 ? 1980 : 2025, can = Math.abs(year - key) < 0.02;
    if (goal && can) share = calm ? 1 : Math.min(1, share + s / (key === 1980 ? 2.2 : 4.6));
    else if (!goal) share = calm ? 0 : Math.max(0, share - s / 1.4);
    // years pass no faster than one can see
    const to = due(y);
    if (share <= 0) {
      const d = to - year;
      year = calm || Math.abs(d) < 0.01 ? to : year + Math.sign(d) * Math.min(Math.abs(d), Math.max(Math.abs(d) * 2.2, 3) * s, 26 * s);
    }
    pour = calm ? 1 : Math.min(1, pour + s / 2.6);
    D.p.forEach((_, k) => {
      const w = hand ? free.on[k] : 1;
      shown[k] = calm ? w : w > shown[k] ? Math.min(w, shown[k] + s * 1.6) : Math.max(w, shown[k] - s * 1.6);
      heap.on[k] = shown[k] * pour * pour * (3 - 2 * pour);
    });
    // only the heaps in the picture are laid out
    V.eye = eye(y);
    const [west, east] = V.span();
    heap.from = Math.floor(west);
    heap.to = Math.ceil(east);
    heap.drop = W < 900 ? 26 : 15; // on a phone, the picture is that much higher
    const id = `${heap.from} ${heap.to} ${year.toFixed(3)} ${share.toFixed(4)} ${pour.toFixed(3)} ${shown.map((v) => v.toFixed(2)).join()}`;
    if (id !== last || busy || half) {
      // the heaps themselves are laid in every other picture
      half = !half && !calm;
      busy = heap.set(year, share, clock, calm, !half) && !calm;
      last = id;
      V.fresh(!half);
    }

    // the pad looks for the place where the pole lies level
    const lost = y < at("guess") + says[K.guess].run - 0.15 && held === null, aim = held !== null && p === "guess" ? held : lost ? 40.6 : heap.mean;
    if (p !== "guess" && held !== null && p !== "rain") held = null;
    if (calm) (V.pad = aim), (speed = 0);
    else {
      const quick = held !== null ? 14 : 3.1;
      speed += ((aim - V.pad) * quick * quick - 2 * quick * speed) * Math.min(s, 0.033);
      V.pad += speed * Math.min(s, 0.033);
    }
    const lean = clamp((V.pad - heap.mean) * 0.021, -0.078, 0.078) * smooth(0, 0.3, pour);
    if (calm) V.tilt = lean;
    else {
      spin += ((lean - V.tilt) * 38 - 5.4 * spin) * Math.min(s, 0.033);
      V.tilt += spin * Math.min(s, 0.033);
    }
    // the foot of the staff stays where it is until the pad has gone too far ahead
    if (hop > 0) {
      hop = Math.max(0, hop - s / 0.24);
      const e = 1 - hop;
      V.foot = [mixed(from, V.pad + clamp(speed * 0.12, -0.4, 0.4), smooth(0, 1, e)), Math.sin(Math.PI * e) * 0.34];
    } else if (calm) V.foot = [V.pad, 0];
    else if (Math.abs(V.pad - V.foot[0]) > 0.42 || (Math.abs(speed) < 0.02 && Math.abs(V.pad - V.foot[0]) > 0.12)) (hop = 1), (from = V.foot[0]);

    // the painter
    says.forEach((q, k) => {
      const on = k === i;
      if (on && q.off > 0) (q.off = 0), (q.on = calm ? 1.1 : 0);
      if (on) q.on = calm ? 1.1 : Math.min(1.1, q.on + s / (k ? 0.8 : 1.5));
      else if (q.on > 0) (q.off = calm ? 1.1 : Math.min(1.1, q.off + s / 0.55)), q.off >= 1.1 && ((q.on = 0), (q.off = 0));
      if (q.sign) (q.sign.on = q.on * 1.03), (q.sign.off = q.off);
    });
    V.signs = says.flatMap((q) => (q.sign && q.on > 0 ? [q.sign] : []));
    const drawn = y < at("still") - 0.1 ? 0 : hand ? Y1 : Math.max(y >= at("deal") ? 2026 : 0, year);
    coal.upto = says[i].room ? drawn : 0;
    chalk.upto = says[i].room && y >= at("deal") - 0.1 ? (goal || hand ? 1980 + 46 * smooth(0.55, 1, hand ? 1 : share) : 0) : 0;

    // the words on the page wait until the eye has come to rest; those on the wall go with the wall
    const rest = eye(says[i].at + says[i].run * 0.5), going = Math.abs(V.eye.x - rest.x) + Math.abs(V.eye.w - rest.w) > 0.03 * rest.w;
    root.toggleAttribute("data-going", going);
    V.keep = going ? [0, 0, 0, 0] : says[i].keep;
    V.hour = clamp(y / (at("hand") + 0.5)) * 0.9 + 0.03;
    if (!calm) V.time += s;
    V.M = V.aim().M;
    label(p);
  }
  let busy = true, half = true;

  function take(i: number) {
    pose = i;
    root.dataset.view = says[i].pose;
    says.forEach((q, j) => q.el.toggleAttribute("data-on", j === i));
    range.disabled = says[i].pose !== "guess";
    if (says[i].pose === "guess") tell();
  }
  const place = (el: HTMLElement, x: number, y: number) => (el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
  const write = (el: Element, t: string) => el.textContent !== t && (el.textContent = t);
  /** names over the heaps, years beside the strokes on the wall */
  function label(p: string) {
    const y = String(Math.floor(year + 1e-3));
    for (const w of whens) write(w, y);
    for (const t of tags) {
      const on = t.pose === p && share === 0;
      t.el.toggleAttribute("data-on", on);
      if (!on) continue;
      const q = V.screen(V.onPole([heap.at[t.i], Math.max(heap.topAt(heap.at[t.i]) + 0.3, 0.25), -1.1]));
      const n = D.p[t.i].n[Number(y) - Y0];
      write(t.n, zh ? `${num(n)} 万吨` : `${(n / 100).toFixed(1)} Mt`);
      place(t.el, q.x, q.y);
    }
    const upto = coal.upto, main = V.eye.w > eyes.main.w * 0.9, tall = (RISE * W) / eyes.main.w; // px from one stroke to the next
    for (const m of marks) {
      const line = m.who === "people" ? chalk : coal, moving = m.y === 0, yy = moving ? upto : m.y;
      const on = main && !(tall * 11 < 17 && m.y === 1960) && line.upto >= yy - 0.5 && line.upto > 0 && (moving ? p === "still" || p === "now" : !(moving || (Math.abs(yy - upto) * tall < 22 && (p === "still" || p === "now"))));
      m.el.toggleAttribute("data-on", on);
      if (!on) continue;
      const k = clamp(Math.round(yy) - Y0, 0, D.balance.length - 1), lat = m.who === "people" ? D.people["2025"] : D.balance[k], e = eyes.main, far = e.w / (W / H) / 2 / Math.tan(0.22);
      const q = V.screen([e.x + (lat + (m.who === "people" ? -0.45 : 0.62) * LONG - e.x) * (1 - WALL / far), TOP + (yy - Y0) * RISE, WALL]);
      if (moving) write(m.el, y);
      place(m.el, q.x, q.y);
    }
    // which way to push, until it has been pushed
    const push = p === "guess" && held === null, g = V.screen([V.pad, -1.75, 1.6]);
    grip.toggleAttribute("data-on", push);
    if (push) place(grip, g.x, g.y);
    if (p === "hand") result();
  }

  // ---------------------------------------------------------------- the hand
  function tell() {
    const v = held ?? V.pad, d = v - heap.balance(Y0, D.p.map(() => 1)), ok = Math.abs(d) < 0.3;
    if (held === null) return write(told, "");
    write(told, ok ? (zh ? `平了。担点在${deg(heap.balance(Y0, D.p.map(() => 1)))}，河南南部。` : `Level. The balance point is ${deg(heap.balance(Y0, D.p.map(() => 1)))}, in the south of Henan.`) : d > 0 ? (zh ? "南头沉。往南挪。" : "The southern end sinks. Move it south.") : zh ? "北头沉。往北挪。" : "The northern end sinks. Move it north.");
    range.setAttribute("aria-valuetext", deg(v));
  }
  range.addEventListener("input", () => ((held = Number(range.value)), tell(), wake()));
  function result() {
    const m = heap.mean, off = free.on.map((v, i) => (v ? "" : zh ? D.p[i].zh : D.p[i].en)).filter(Boolean), y = Math.round(year);
    write(out, String(Math.round(free.year)));
    const base = `${y}${zh ? " 年" : ""}`, who = off.length ? (zh ? `，拿掉${off.join("、")}` : ` without ${off.join(", ")}`) : "", eq = free.deal ? (zh ? "，按人头平分" : ", shared equally per head") : "";
    write(said, zh ? `${base}${who}${eq}：担点在${deg(m)}。` : `${base}${who}${eq}: the balance point is ${deg(m)}.`);
    lift.setAttribute("aria-pressed", String(!free.on[HLJ]));
    deal.setAttribute("aria-pressed", String(free.deal));
    back.hidden = !off.length && !free.deal && free.year === Y1;
  }
  const HLJ = D.p.findIndex((p) => p.en === "Heilongjiang");
  const turn = (i: number) => {
    // equal shares are worked out with every province on the pole
    if (free.deal) free.deal = false;
    free.on[i] = free.on[i] ? 0 : 1;
    if (free.on.every((v) => !v)) free.on[i] = 1;
    wake();
  };
  pick.addEventListener("input", () => ((free.deal = false), (free.year = Number(pick.value)), wake()));
  lift.addEventListener("click", () => turn(HLJ));
  deal.addEventListener("click", () => {
    free.deal = !free.deal;
    if (free.deal) free.on.fill(1), (free.year = free.year < 2003 ? 1980 : 2025), (pick.value = String(free.year));
    wake();
  });
  back.addEventListener("click", () => (free.on.fill(1), (free.deal = false), (free.year = Y1), (pick.value = String(Y1)), wake()));
  /** which heap is under the pointer */
  function under(e: PointerEvent | MouseEvent) {
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, d = 1e9;
    heap.at.forEach((lat, i) => {
      const top = V.screen(V.onPole([lat, Math.max(heap.topAt(lat), 0), 0])), foot = V.screen(V.onPole([lat, -1, 1.6])), gap = Math.abs(top.x - x);
      if (y > top.y - 26 && y < foot.y + 6 && gap < d && gap < 0.9 * (W / V.eye.w) + 6) (d = gap), (best = i);
    });
    return best;
  }
  stage.addEventListener("pointermove", (e) => {
    const p = says[pose]?.pose, i = e.pointerType === "touch" || p === "guess" ? -1 : under(e);
    tip.toggleAttribute("data-on", i >= 0);
    stage.toggleAttribute("data-over", i >= 0 && p === "hand");
    if (i >= 0) name(i);
  });
  stage.addEventListener("pointerleave", () => tip.removeAttribute("data-on"));
  stage.addEventListener("click", (e) => {
    if (says[pose]?.pose !== "hand" || (e.target as Element).closest("button, input, a, label")) return;
    const i = under(e);
    if (i >= 0) turn(i), name(i), tip.setAttribute("data-on", "");
  });
  function name(i: number) {
    const p = D.p[i], k = clamp(Math.round(year), Y0, Y1) - Y0, q = V.screen(V.onPole([heap.at[i], Math.max(heap.topAt(heap.at[i]), 0) + 0.3, 0])), both = p.was !== null && !D.p.find((o) => o.en === p.with)!.n[k];
    write(tipB, both ? (zh ? `${p.zh}和${D.p.find((o) => o.en === p.with)!.zh}` : `${p.en} and ${p.with}`) : zh ? p.zh : p.en);
    write(tipS, zh ? `${Y0 + k} 年，${num(p.n[k])} 万吨` : `${Y0 + k}, ${(p.n[k] / 100).toFixed(1)} Mt`);
    place(tip, clamp(q.x, 80, W - 80), q.y);
  }

  // ---------------------------------------------------------------- frames
  const frame = (t: number) => {
    raf = 0;
    if (!seen || document.hidden) return void (before = 0);
    const dt = before ? Math.min(60, t - before) : 16, calm = still.matches;
    before = t;
    now = calm || now < 0 ? want : Math.abs(want - now) < 0.0005 ? want : now + (want - now) * (1 - Math.exp(-dt / 95));
    step(dt, calm);
    V.render();
    keepUp(dt);
    if (!calm || now !== want) raf = requestAnimationFrame(frame);
    else before = 0;
  };
  /** Sixty pictures a second come before how fine they are. A coarser picture that is no quicker was not what held it up
   *  (a screen or a battery that allows no more), and is taken back. */
  let sharp = 1, sum = 0, many = -60, tried = 0, settled = false;
  function keepUp(dt: number) {
    if (settled || (many++ >= 0 && (sum += Math.min(dt, 40)), many < 45)) return;
    const mean = sum / many;
    sum = many = 0;
    if (tried && mean > tried * 0.95) (sharp /= 0.84), (settled = true), size();
    else if (mean > 18.4 && sharp > 0.56) (sharp *= 0.84), (tried = mean), size();
    else tried = 0;
  }
  const wake = () => {
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  const size = () => V.size(W, H, Math.min(W < 768 ? 2 : 1.75, devicePixelRatio || 1) * sharp);
  const paint = () => ((V.night = document.documentElement.dataset.mode === "dark" ? 1 : 0), wake());
  const read = () => {
    const r = root.getBoundingClientRect();
    want = Math.max(0, -(r.top - 60) / innerHeight);
    document.documentElement.toggleAttribute("data-past-opening", r.bottom < 80);
    wake();
  };
  let soon = 0;
  addEventListener("scroll", () => (tip.removeAttribute("data-on"), (soon ||= requestAnimationFrame(() => ((soon = 0), read())))), { passive: true });
  new IntersectionObserver(([e]) => ((seen = e.isIntersecting), wake())).observe(stage);
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  canvas.addEventListener("webglcontextlost", () => (root.removeAttribute("data-drawn"), root.removeAttribute("data-lettered")));

  root.setAttribute("data-live", "");
  paint();
  measure();
  await breath();
  new ResizeObserver(() => (stage.clientWidth !== W || stage.clientHeight !== H) && measure()).observe(stage);
  read();
  now = want;
  // the first heading has been on the page all along; now it is on the wall
  if (now < at("guess")) says[0].on = 1.1;
  step(0, still.matches);
  V.render();
  root.setAttribute("data-drawn", "");
  document.documentElement.removeAttribute("data-wait"); // from here on the page may have the rest of its type
  // the other headings are painted once their type has come; and what stands where is worked out again whenever more type
  // comes and the words run longer or shorter in it
  const tall = () => says.flatMap((q) => [...q.el.children].map((e) => (e as HTMLElement).offsetHeight)).join();
  let was = "";
  const paintWords = () => {
    lettered = true;
    measure();
    was = tall();
  };
  document.fonts.load(`900 40px "Grain Wall"`, "粮").then(paintWords, paintWords);
  document.fonts.addEventListener("loadingdone", () => lettered && tall() !== was && paintWords());
  // for the pictures and timings taken of this page
  (root as HTMLElement & { grain?: unknown }).grain = {
    V, heap,
    finish: (secs = 8) => {
      now = want;
      for (let i = 0; i < secs * 30; i++) step(33, still.matches);
      if (half) step(0, still.matches);
      V.render();
      return [year, share, heap.mean, V.pad];
    },
    time: (n = 20) => {
      const px = new Uint8Array(4), a = performance.now();
      for (let i = 0; i < n; i++) step(16, false), V.render(), V.gl.readPixels(0, 0, 1, 1, V.gl.RGBA, V.gl.UNSIGNED_BYTE, px);
      return (performance.now() - a) / n;
    },
  };
}
