/**
 * The dormitory study's opening: sixteen windows, each filled with what the person in it said.
 * The building is drawn by scripts/dorm/scene.ts and set in type by scripts/ascii/screen.ts; this
 * file decides whose light is on, what each window says, where the reader stands and, at the end,
 * when it gets light.
 *
 * The windows are links (drawn over the canvas by the view), so the picture can be used with a
 * keyboard; the text over it is ordinary page text and does not depend on any of this.
 */
import { ahead, program, type Prog } from "../gl";
import { Plate, Screen, hex, type Look } from "../ascii/screen";
import { BAYS, FLOORS, SCENE, WALKERS, WIN } from "./scene";

export interface Win {
  n: number;
  /** all they said, run together */
  flow: string;
  line: string;
}
/** what a window shows at one step */
export interface Pane {
  lit: number;
  cold?: boolean;
  /** lines set in the middle instead of the running words */
  sign?: string[];
  /** words set once, from the top */
  say?: string;
}
export interface Step {
  panes: Pane[];
  /** dawn and the six on their way, driven by the step's own scroll */
  dawn?: boolean;
}

const QUAD = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;
export const LOOK: Look = {
  night: hex("#161614"), nightInk: hex("#e4e1d6"), day: hex("#faf9f5"), dayInk: hex("#3a3833"),
  warm: hex("#f0b46a"), cool: hex("#8fb8d6"), warmDay: hex("#c6613f"), coolDay: hex("#4f7fa8"),
};
const DIST = 30;
/** someone walking to the left, with a bag and without, in two strides */
const BODY = [
  ["  @@ ", "  @@ ", " /##]", "//##]", " \\##]", "  ## "],
  ["  @@ ", "  @@ ", " /## ", "//##\\", " \\##/", "  ## "],
];
const LEGS = [
  [" /  \\", "/    \\"],
  ["  /|  ", " / |  "],
  ["  ||  ", "  |\\  "],
  ["  /|  ", " / \\  "],
];
/** when, on the way through the last step, the first light goes out, and how far apart the others follow */
const LEAVE = 0.2, APART = 0.022;

export async function initNight(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("[data-night]");
  const stage = root.querySelector<HTMLElement>("[data-stage]");
  if (!canvas || !stage) return;
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
  if (!gl) return void (root.dataset.lost = "");
  const wins = JSON.parse(root.querySelector("[data-wins]")!.textContent!) as Win[];
  const steps = JSON.parse(root.querySelector("[data-steps]")!.textContent!) as Step[];
  const links = Array.from(root.querySelectorAll<HTMLElement>("[data-win]"));
  const sections = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));
  const bar = root.querySelector<HTMLElement>("[data-studybar]"), night = stage.parentElement as HTMLElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const family = getComputedStyle(root.querySelector("[data-face]") ?? root).fontFamily;

  await ahead(gl, [[QUAD, SCENE], ...Screen.shaders]);
  let scene: Prog, screen: Screen, plate: Plate;
  const every = wins.map((w) => w.flow + w.line).join("") + steps.flatMap((s) => s.panes.flatMap((p) => [p.say ?? "", ...(p.sign ?? [])])).join("");
  try {
    scene = program(gl, QUAD, SCENE);
    screen = new Screen(gl, { family, cell: [7, 14], size: 11.7, weight: 500 }, every);
    plate = new Plate(gl);
  } catch (e) {
    console.warn(e);
    root.dataset.lost = "";
    return;
  }
  root.dataset.live = "";

  // ---------------------------------------------------------------- where things are
  let W = 0, H = 0, aspect = 1, k = 0.09, ax = 0, ay = 0, ex = 1.7, fine = 2;
  const eye = 4.6;
  const px = (x: number, z = 0) => ((((x - ex) * k * DIST) / (DIST - z) + ax) / aspect + 1) / 2;
  const py = (y: number, z = 0) => (1 - (((y - eye) * k * DIST) / (DIST - z) + ay)) / 2;
  const fit = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    if (!r.width || !r.height) return;
    [W, H] = [r.width, r.height];
    [canvas.width, canvas.height] = [Math.round(W * dpr), Math.round(H * dpr)];
    aspect = W / H;
    const wide = W >= 900, room = aspect * 2 * (wide ? 0.63 : 1);
    k = Math.min(0.0955, room / 2 / (wide ? 9.5 : 9.9));
    ax = wide ? aspect - room / 2 + 0.02 : 0;
    // the ground lies near the foot of the page
    ay = -0.955 + (eye + 1.1) * k;
    screen.set(wide ? [7, 14] : [5, 10], wide ? 11.7 : 8.5);
    screen.fit(W, H, dpr);
    plate.fit(...screen.size(fine));
    links.forEach((a, i) => {
      const x = BAYS[i % 4], y = FLOORS[3 - Math.floor(i / 4)];
      a.style.cssText = `left:${(px(x - WIN.w) * 100).toFixed(3)}%;right:${((1 - px(x + WIN.w)) * 100).toFixed(3)}%;top:${(py(y + WIN.h) * 100).toFixed(3)}%;bottom:${((1 - py(y - WIN.h)) * 100).toFixed(3)}%`;
    });
    dirty = true;
  };

  // ---------------------------------------------------------------- what the windows say
  const wide2 = (c: string) => c > "\u2dff" || "“”‘’…—·".includes(c);
  /** breaks words into lines no wider than w cells; Latin words are kept whole */
  const cache = new Map<string, string[]>();
  const lines = (s: string, w: number) => {
    const key = `${w}|${s}`;
    let out = cache.get(key);
    if (out) return out;
    out = [];
    let line = "", n = 0;
    for (const tok of s.match(/[\x21-\x7e]+|\s+|[^\x20-\x7e]/g) ?? []) {
      const len = Screen.width(tok);
      if (n + len > w && n > 0) {
        // no line starts with a stop: the character before it comes along
        const last = "，。；：？！、”）］".includes(tok) ? line.slice(-1) : "";
        out.push(last ? line.slice(0, -1) : line);
        line = last;
        n = last ? Screen.width(last) : 0;
        if (/^\s+$/.test(tok)) continue;
      }
      if (len > w) {
        for (const c of tok) {
          if (n + (wide2(c) ? 2 : 1) > w) {
            out.push(line);
            line = "";
            n = 0;
          }
          line += c;
          n += wide2(c) ? 2 : 1;
        }
      } else {
        line += tok;
        n += len;
      }
    }
    if (line) out.push(line);
    cache.set(key, out);
    return out;
  };

  const lit = new Float32Array(16), cold = new Float32Array(16);
  let hot = -1, at = 0, day = 0, march = 0, time = 0, dirty = true, shown = true;
  const wrote: string[] = [];
  const speak = () => {
    screen.clear();
    const step = steps[at];
    wins.forEach((w, i) => {
      const x = BAYS[i % 4], y = FLOORS[3 - Math.floor(i / 4)], z = WIN.z;
      const c0 = Math.ceil((px(x - WIN.w, z) * W * screen.dpr) / screen.cw), c1 = Math.floor((px(x + WIN.w, z) * W * screen.dpr) / screen.cw);
      const r0 = Math.ceil((py(y + WIN.h, z) * H * screen.dpr) / screen.ch - 0.35), r1 = Math.floor((py(y - WIN.h, z) * H * screen.dpr) / screen.ch + 0.35);
      const cols = c1 - c0, rows = r1 - r0;
      if (cols < 4 || rows < 2) return;
      const pane = step.panes[i], on = lit[i], c = cold[i] > 0.5 ? 2 : 1, up = hot === i;
      const force = Math.min(1, up ? 1 : 0.1 + on * 0.82 + day * 0.35), panel = on > 0.5 || up;
      const put = (row: number, s: string, indent = 0) => {
        const pad = " ".repeat(Math.max(0, indent)), rest = Math.max(0, cols - indent - Screen.width(s));
        screen.write(c0, r0 + row, pad + s + " ".repeat(rest), force, panel || on > 0.2 ? c : 0, true, panel);
      };
      const edge = cols > 11 ? 1 : 0, inner = cols - edge * 2;
      let body: string[] = [];
      if (up) body = lines(w.line, inner).slice(0, rows);
      else if (pane.sign) {
        const s = pane.sign.length > rows ? pane.sign.slice(-rows) : pane.sign, top = Math.floor((rows - s.length) / 2);
        for (let q = 0; q < rows; q++) {
          const t = s[q - top] ?? "";
          put(q, t, Math.floor((cols - Screen.width(t)) / 2));
        }
        return;
      } else if (pane.say) body = lines(pane.say, inner).slice(0, rows);
      else {
        // typed as if being spoken: the last lines of what has been said so far
        const all = lines(w.flow, inner), total = all.reduce((n, l) => n + l.length, 0);
        let said = still.matches ? Math.floor(total * 0.4) + i * 3 : Math.floor(time * (5 + (i % 3)) + i * 97) % total;
        const so: string[] = [];
        for (const l of all) {
          if (said <= 0) break;
          so.push(l.slice(0, said));
          said -= l.length;
        }
        body = so.slice(-rows);
      }
      // a thing said once stands in the middle; running talk fills the window from the top
      const top = up || pane.say ? Math.floor((rows - body.length) / 2) : 0;
      for (let q = 0; q < rows; q++) put(q, body[q - top] ?? "", edge);
    });
  };

  // ---------------------------------------------------------------- scroll: which step, and how far into the last
  const read = () => {
    const mid = innerHeight * 0.62;
    let now = 0;
    sections.forEach((s, i) => s.getBoundingClientRect().top < mid && (now = i));
    if (now !== at) {
      at = now;
      root.dataset.at = String(at);
      dirty = true;
    }
    const last = sections[sections.length - 1].getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (mid - last.top) / Math.max(1, last.height - innerHeight * 0.15)));
    march = steps[steps.length - 1].dawn ? p : 0;
    const d = Math.max(0, Math.min(1, (march - 0.42) / 0.4));
    if (d !== day) {
      day = d;
      dirty = true;
    }
    root.toggleAttribute("data-day", day > 0.62);
    // the bars lie at the top of the page, where the light comes last
    const theme = day > 0.86 ? "ivory" : "slate";
    if (stage.dataset.theme !== theme) stage.dataset.theme = theme;
    // past the building the page is the site's own paper again
    const past = night.getBoundingClientRect().bottom < 40;
    if (bar && past === bar.hasAttribute("data-theme")) {
      if (past) bar.removeAttribute("data-theme");
      else bar.dataset.theme = theme;
    } else if (bar && !past && bar.dataset.theme !== theme) bar.dataset.theme = theme;
  };

  /** out of the porch, down the way, then along it to the left */
  const go = () => {
    if (!march) return;
    for (let i = WALKERS - 1; i >= 0; i--) {
      const s = (march - LEAVE - 0.05) * 62 - i * 2.4, left = Math.max(0, s - 6), z = 0.8 + Math.min(s, 6) + (i % 2) * 0.5;
      if (s < 0 || left > 30) continue;
      const x = Math.round((px(9.15 - left, z) * W * screen.dpr) / screen.cw) - 3, y = Math.round((py(0, z) * H * screen.dpr) / screen.ch) - 8;
      [...BODY[i % 2], ...LEGS[Math.floor(s * 1.5 + i) & 3]].forEach((l, q) => {
        // each stands in a little clear air
        const a = l.search(/\S/);
        screen.write(x + a - 1, y + q, ` ${l.trim()} `, 1, 1, true);
      });
    }
  };
  let slow = 0, was = 0, tick = 0;
  const draw = () => {
    const u = scene.u;
    speak();
    go();
    gl.useProgram(scene.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, plate.fbo);
    gl.viewport(0, 0, plate.w, plate.h);
    // the plate is a whole number of cells, a little larger than the page
    const sx = (screen.cols * screen.cw) / canvas.width, sy = (screen.rows * screen.ch) / canvas.height;
    gl.uniform2f(u.size, plate.w, plate.w * ((screen.rows * screen.ch) / (screen.cols * screen.cw)));
    // …so the picture is drawn with that page's own proportions, its samples not being square
    const tall = (screen.rows * screen.ch) / (screen.cols * screen.cw) * plate.w;
    gl.uniform2f(u.size, plate.w, tall);
    gl.uniform1f(u.squash, plate.h / tall);
    gl.uniform3f(u.eye, ex, eye, DIST);
    gl.uniform2f(u.at, (ax + aspect) / sy - (aspect * sx) / sy, 1 - (1 - ay) / sy);
    gl.uniform1f(u.zoom, (k * DIST) / sy);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.day, day);
    const wide = W >= 900;
    gl.uniform2f(u.moon, (wide ? -0.36 : 0.36 * aspect - ax) / (k * DIST), ((wide ? 0.62 : 0.66) - ay) / (k * DIST));
    gl.uniform1fv(u["lit[0]"], lit);
    gl.uniform1fv(u["cold[0]"], cold);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // the words on the page stand on quiet ground
    const from = wide ? screen.cols * 0.3 : 1, to = wide ? screen.cols * 0.42 : 0;
    screen.draw(plate.tex, LOOK, { crisp: 1.6, calm: [from, to, at === 0 && !day ? 0.3 : 0.2 - day * 0.08] });
  };
  const frame = (ms: number) => {
    raf = 0;
    const dt = Math.min(0.1, (ms - was) / 1000 || 0.016);
    // type and stars need no more than thirty pictures a second
    if (ms - was < 30 && !dirty) return next();
    was = ms;
    if (!still.matches) time += dt;
    let moving = false, gone1 = 0;
    steps[at].panes.forEach((p, i) => {
      const gone = steps[at].dawn && p.lit < 0 && march > LEAVE + APART * gone1++ ? 0 : Math.abs(p.lit);
      const flick = still.matches || !gone ? 0 : 0.04 * Math.sin(time * 2.1 + i * 2.7) * Math.sin(time * 0.7 + i);
      const a = still.matches ? 1 : 1 - Math.exp(-dt * 5);
      lit[i] += (gone * (1 - day * 0.75) + flick - lit[i]) * a;
      cold[i] += ((p.cold ? 1 : 0) - cold[i]) * a;
      if (Math.abs(gone - lit[i]) > 0.02) moving = true;
    });
    const t0 = performance.now();
    draw();
    // a slow machine gets a coarser picture rather than a jerky one
    if (fine > 1 && tick++ > 6) {
      slow = slow * 0.9 + (dt > 0.055 || performance.now() - t0 > 24 ? 1 : 0) * 0.1;
      if (slow > 0.6) {
        fine = 1;
        plate.fit(...screen.size(fine));
      }
    }
    dirty = moving && still.matches;
    if (!still.matches || dirty) next();
  };
  let raf = 0;
  const next = () => {
    if (!raf && shown) raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    dirty = true;
    next();
  };

  links.forEach((a, i) => {
    const set = (v: number) => () => {
      hot = v;
      wake();
    };
    a.addEventListener("pointerenter", set(i));
    a.addEventListener("pointerleave", set(-1));
    a.addEventListener("focus", set(i));
    a.addEventListener("blur", set(-1));
  });
  addEventListener("scroll", () => {
    read();
    if (still.matches && dirty) next();
  }, { passive: true });
  new ResizeObserver(() => {
    fit();
    read();
    next();
  }).observe(canvas);
  new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    if (shown) wake();
  }, { rootMargin: "80px" }).observe(stage);
  still.addEventListener("change", wake);
  // the page's own typeface has to be there before its letters can be measured
  Promise.all([document.fonts.load(`500 14px ${family}`), document.fonts.ready]).finally(() => {
    fit();
    read();
    steps[at].panes.forEach((p, i) => {
      lit[i] = Math.abs(p.lit);
      cold[i] = p.cold ? 1 : 0;
    });
    wake();
    root.dataset.ready = "";
  });
  Object.assign(root, { asText: () => (draw(), screen.read()) });
  void wrote;
}
