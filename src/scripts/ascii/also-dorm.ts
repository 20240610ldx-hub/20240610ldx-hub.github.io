/**
 * Interactive preview of the《论宅》("十六扇窗") dormitory at the foot of /ascii.
 * Reuses the real WebGL2 ray-marched building (scripts/dorm/scene.ts) and character
 * screen (scripts/ascii/screen.ts). Navigation is strictly scoped to the "去看论宅"
 * button beside it — hovering windows reads their quote, clicking toggles room lights,
 * and switching 夜深/天亮 plays the dawn transition with six students walking out.
 */
import { ahead, program, type Prog } from "../gl";
import { Plate, Screen, hex, type Look } from "./screen";
import { BAYS, FLOORS, SCENE, WALKERS, WIN } from "../dorm/scene";

interface AlsoWin {
  n: number;
  tag: string;
  line: string;
  flow: string;
  cold: boolean;
  change: boolean;
}

const QUAD = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;
const LOOK: Look = {
  night: hex("#262724"),
  nightInk: hex("#ece9de"),
  day: hex("#faf9f5"),
  dayInk: hex("#3a3833"),
  warm: hex("#f0b46a"),
  cool: hex("#8fb8d6"),
  warmDay: hex("#c6613f"),
  coolDay: hex("#4f7fa8"),
};
const BULB_SVG = `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path class="bulb-rays" d="M12 2v1.6M4.9 4.9l1.1 1.1M19.1 4.9l-1.1 1.1M2.5 11.5h1.6M19.9 11.5h1.6"/><path class="bulb-glass" d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 21h4"/></svg>`;
const DIST = 30;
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
const LEAVE = 0.16;
const APART = 0.032;

const wide2 = (c: string) => c > "\u2dff" || "“”‘’…—·".includes(c);

export function initAlsoDorm(root: HTMLElement, family: string) {
  const stage = root.querySelector<HTMLElement>("[data-also-stage]");
  const canvas = root.querySelector<HTMLCanvasElement>("[data-also-canvas]");
  const quoteEl = root.querySelector<HTMLElement>("[data-also-quote]");
  const winBtns = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-also-win]"));
  const phaseBtns = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-also-phase]"));
  const dataEl = root.querySelector<HTMLElement>("[data-also-wins]");
  if (!stage || !canvas || !dataEl) return;

  const zh = document.documentElement.lang.startsWith("zh");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const wins = JSON.parse(dataEl.textContent || "[]") as AlsoWin[];
  const defaultQuote = quoteEl ? quoteEl.innerHTML : "";

  let started = false;
  let shown = false;
  let raf = 0;
  let hot = -1;
  let selectedWin = -1;
  let phase: "night" | "dawn" = "night";
  let march = 0;
  let day = 0;
  let time = 0;
  let was = 0;
  let fine = 2;
  let slow = 0;
  let tick = 0;
  let baseEx = 1.45;
  let baseEye = 5.1;
  let ex = baseEx;
  let eye = baseEye;
  let targetDx = 0;
  let targetDy = 0;
  let W = 0;
  let H = 0;
  let aspect = 1.6;
  let k = 0.1;
  let ax = 0;
  let ay = 0;

  const offSet = new Set<number>();
  const lit = new Float32Array(16).fill(1);
  const cold = new Float32Array(16);
  wins.forEach((w, i) => {
    cold[i] = w.cold ? 1 : 0;
  });

  const lineCache = new Map<string, string[]>();
  const wrap = (s: string, w: number) => {
    const key = `${w}|${s}`;
    let out = lineCache.get(key);
    if (out) return out;
    out = [];
    let line = "";
    let n = 0;
    for (const tok of s.match(/[\x21-\x7e]+|\s+|[^\x20-\x7e]/g) ?? []) {
      const len = Screen.width(tok);
      if (n + len > w && n > 0) {
        const last = "，。；：？！、”）］".includes(tok) ? line.slice(-1) : "";
        out.push(last ? line.slice(0, -1) : line);
        line = last;
        n = last ? Screen.width(last) : 0;
        if (/^\s+$/.test(tok)) continue;
      }
      if (len > w) {
        for (const c of tok) {
          const cw = wide2(c) ? 2 : 1;
          if (n + cw > w) {
            out.push(line);
            line = "";
            n = 0;
          }
          line += c;
          n += cw;
        }
      } else {
        line += tok;
        n += len;
      }
    }
    if (line) out.push(line);
    lineCache.set(key, out);
    return out;
  };

  const renderQuote = (i: number) => {
    if (!quoteEl) return;
    if (i < 0) {
      quoteEl.removeAttribute("data-cold");
      quoteEl.innerHTML = defaultQuote;
      return;
    }
    const w = wins[i];
    const isOff = offSet.has(i);
    quoteEl.toggleAttribute("data-cold", w.cold);
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const label = isOff
      ? zh
        ? "已熄灯，点击开灯"
        : "Light is off; click to turn on"
      : zh
        ? "灯亮着，点击熄灯"
        : "Light is on; click to turn off";
    quoteEl.innerHTML = `<div class="also-q-head"><b>${esc(w.tag)}</b><button type="button" class="also-bulb" data-also-bulb="${i}" data-lit="${!isOff}" aria-pressed="${!isOff}" aria-label="${label}" title="${label}">${BULB_SVG}</button></div><span>“${esc(w.line)}”</span>`;
  };

  const px = (x: number, z = 0) => ((((x - ex) * k * DIST) / (DIST - z) + ax) / aspect + 1) / 2;
  const py = (y: number, z = 0) => (1 - (((y - eye) * k * DIST) / (DIST - z) + ay)) / 2;

  const placeButtons = () => {
    winBtns.forEach((b, i) => {
      const x = BAYS[i % 4];
      const y = FLOORS[3 - Math.floor(i / 4)];
      b.style.left = `${(px(x - WIN.w, WIN.z) * 100).toFixed(2)}%`;
      b.style.right = `${((1 - px(x + WIN.w, WIN.z)) * 100).toFixed(2)}%`;
      b.style.top = `${(py(y + WIN.h, WIN.z) * 100).toFixed(2)}%`;
      b.style.bottom = `${((1 - py(y - WIN.h, WIN.z)) * 100).toFixed(2)}%`;
      b.setAttribute("aria-pressed", String(!offSet.has(i)));
    });
  };

  const start = async () => {
    if (started) return;
    started = true;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) return;

    await document.fonts.load(`500 12px ${family}`).catch(() => {});
    await ahead(gl, [[QUAD, SCENE], ...Screen.shaders]);

    let scene: Prog;
    let screen: Screen;
    let plate: Plate;
    const every = wins.map((w) => w.flow + w.line).join("");
    try {
      scene = program(gl, QUAD, SCENE);
      screen = new Screen(gl, { family, cell: [6, 12], size: 10.2, weight: 500 }, every);
      plate = new Plate(gl);
    } catch {
      return;
    }

    const syncCam = () => {
      k = Math.min(0.118, aspect / 10.2);
      ay = -0.9 + (eye + 0.52) * k;
    };

    const fit = () => {
      const r = stage.getBoundingClientRect();
      const dpr = Math.min(2, devicePixelRatio || 1);
      if (!r.width || !r.height) return;
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      aspect = W / H;
      syncCam();
      ax = 0;
      screen.set(W >= 560 ? [6, 12] : [5, 10], W >= 560 ? 10.2 : 8.5);
      screen.fit(W, H, dpr);
      plate.fit(...screen.size(fine));
      placeButtons();
    };

    const speak = () => {
      screen.clear();
      wins.forEach((w, i) => {
        const x = BAYS[i % 4];
        const y = FLOORS[3 - Math.floor(i / 4)];
        const c0 = Math.ceil((px(x - WIN.w, WIN.z) * W * screen.dpr) / screen.cw);
        const c1 = Math.floor((px(x + WIN.w, WIN.z) * W * screen.dpr) / screen.cw);
        const r0 = Math.ceil((py(y + WIN.h, WIN.z) * H * screen.dpr) / screen.ch - 0.35);
        const r1 = Math.floor((py(y - WIN.h, WIN.z) * H * screen.dpr) / screen.ch + 0.35);
        const cols = c1 - c0;
        const rows = r1 - r0;
        if (cols < 4 || rows < 2) return;
        const on = lit[i];
        const color = cold[i] > 0.5 ? 2 : 1;
        const up = hot === i;
        const panel = on > 0.45 || (up && !offSet.has(i));
        const force = Math.min(1, up ? (offSet.has(i) ? 0.55 : 1) : 0.1 + on * 0.84 + day * 0.3);
        const edge = cols > 10 ? 1 : 0;
        const inner = cols - edge * 2;
        let body: string[] = [];
        if (up) {
          body = wrap(w.line, inner).slice(0, rows);
        } else {
          const all = wrap(w.flow, inner);
          const total = all.reduce((n, l) => n + l.length, 0) || 1;
          let said = still.matches ? Math.floor(total * 0.42) + i * 5 : Math.floor(time * (4.5 + (i % 3)) + i * 73) % total;
          const so: string[] = [];
          for (const l of all) {
            if (said <= 0) break;
            so.push(l.slice(0, said));
            said -= l.length;
          }
          body = so.slice(-rows);
        }
        const top = up ? Math.floor((rows - body.length) / 2) : 0;
        for (let q = 0; q < rows; q++) {
          const s = body[q - top] ?? "";
          const pad = " ".repeat(edge);
          const rest = Math.max(0, cols - edge - Screen.width(s));
          screen.write(c0, r0 + q, pad + s + " ".repeat(rest), force, panel || on > 0.18 ? color : 0, true, panel);
        }
      });
    };

    const drawWalkers = () => {
      if (march < LEAVE) return;
      for (let i = WALKERS - 1; i >= 0; i--) {
        const s = (march - LEAVE - 0.03) * 56 - i * 2.5;
        const left = Math.max(0, s - 5.5);
        const z = 0.8 + Math.min(s, 5.5) + (i % 2) * 0.5;
        if (s < 0 || left > 28) continue;
        const x = Math.round((px(9.15 - left, z) * W * screen.dpr) / screen.cw) - 3;
        const y = Math.round((py(0, z) * H * screen.dpr) / screen.ch) - 8;
        [...BODY[i % 2], ...LEGS[Math.floor(s * 1.5 + i) & 3]].forEach((l, q) => {
          const a = l.search(/\S/);
          screen.write(x + a - 1, y + q, ` ${l.trim()} `, 1, 1, true);
        });
      }
    };

    const draw = () => {
      const u = scene.u;
      speak();
      drawWalkers();
      gl.useProgram(scene.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, plate.fbo);
      gl.viewport(0, 0, plate.w, plate.h);
      const sx = (screen.cols * screen.cw) / canvas.width;
      const sy = (screen.rows * screen.ch) / canvas.height;
      const tall = ((screen.rows * screen.ch) / (screen.cols * screen.cw)) * plate.w;
      gl.uniform2f(u.size, plate.w, tall);
      gl.uniform1f(u.squash, plate.h / tall);
      gl.uniform3f(u.eye, ex, eye, DIST);
      gl.uniform2f(u.at, (ax + aspect) / sy - (aspect * sx) / sy, 1 - (1 - ay) / sy);
      gl.uniform1f(u.zoom, (k * DIST) / sy);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.day, day);
      gl.uniform2f(u.moon, -0.32 / (k * DIST), (0.64 - ay) / (k * DIST));
      gl.uniform1fv(u["lit[0]"], lit);
      gl.uniform1fv(u["cold[0]"], cold);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      screen.draw(plate.tex, LOOK, { crisp: 1.6, calm: [1, 0, 1] });
    };

    const frame = (ms: number) => {
      raf = 0;
      const dt = Math.min(0.1, (ms - was) / 1000 || 0.016);
      if (ms - was < 30) {
        if (shown) raf = requestAnimationFrame(frame);
        return;
      }
      was = ms;
      if (!still.matches) time += dt;

      // Smooth pointer parallax
      const prevEx = ex;
      const prevEye = eye;
      ex += (baseEx + targetDx - ex) * (still.matches ? 1 : 0.09);
      eye += (baseEye + targetDy - eye) * (still.matches ? 1 : 0.09);
      syncCam();
      if (Math.abs(ex - prevEx) > 0.002 || Math.abs(eye - prevEye) > 0.002) placeButtons();

      // Smooth Night ↔ Dawn transition
      const marchGoal = phase === "dawn" ? 1 : 0;
      const mStep = still.matches ? 1 : dt / 5.4;
      if (march < marchGoal) march = Math.min(marchGoal, march + mStep);
      else if (march > marchGoal) march = Math.max(marchGoal, march - dt / 1.4);
      day = Math.max(0, Math.min(1, (march - 0.34) / 0.44));

      // Per-window light levels (click toggle + dawn extinguish for the 6 who want change)
      let goneIdx = 0;
      wins.forEach((w, i) => {
        const dawnOff = phase === "dawn" && w.change && march > LEAVE + APART * goneIdx++;
        const manualOff = offSet.has(i);
        const goal = manualOff || dawnOff ? 0.04 : 1;
        const flick = still.matches || goal < 0.2 ? 0 : 0.04 * Math.sin(time * 2.1 + i * 2.7) * Math.sin(time * 0.7 + i);
        const a = still.matches ? 1 : 1 - Math.exp(-dt * 6);
        lit[i] += (goal * (1 - day * 0.65) + flick - lit[i]) * a;
      });

      const t0 = performance.now();
      draw();
      if (fine > 1 && tick++ > 8) {
        slow = slow * 0.9 + (dt > 0.055 || performance.now() - t0 > 24 ? 1 : 0) * 0.1;
        if (slow > 0.6) {
          fine = 1;
          plate.fit(...screen.size(fine));
        }
      }
      if (shown && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (shown && !raf && !document.hidden) {
        was = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    root.dataset.live = "";
    fit();
    draw();

    new ResizeObserver(() => {
      fit();
      if (shown) draw();
    }).observe(stage);
    document.addEventListener("visibilitychange", wake);
    new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      if (shown) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }).observe(root);

    // Subtle parallax on pointer move
    stage.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      targetDx = ((e.clientX - r.left) / r.width - 0.5) * 1.1;
      targetDy = (0.5 - (e.clientY - r.top) / r.height) * 0.42;
      wake();
    });
    stage.addEventListener("pointerleave", () => {
      targetDx = 0;
      targetDy = 0;
    });

    // Window hover / click interactions (never navigates away)
    winBtns.forEach((b, i) => {
      b.addEventListener("pointerenter", () => {
        hot = i;
        selectedWin = i;
        renderQuote(i);
        wake();
      });
      b.addEventListener("pointerleave", () => {
        if (hot === i) hot = -1;
      });
      b.addEventListener("focus", () => {
        hot = i;
        selectedWin = i;
        renderQuote(i);
        wake();
      });
      b.addEventListener("blur", () => {
        if (hot === i) hot = -1;
      });
      b.addEventListener("click", () => {
        if (offSet.has(i)) offSet.delete(i);
        else offSet.add(i);
        selectedWin = i;
        b.setAttribute("aria-pressed", String(!offSet.has(i)));
        renderQuote(i);
        wake();
      });
    });

    // Clickable lightbulb icon inside the quote box
    quoteEl?.addEventListener("click", (e) => {
      const btn = (e.target as Element | null)?.closest<HTMLButtonElement>("[data-also-bulb]");
      if (!btn) return;
      const idx = Number(btn.dataset.alsoBulb);
      if (Number.isNaN(idx)) return;
      if (offSet.has(idx)) offSet.delete(idx);
      else offSet.add(idx);
      winBtns[idx]?.setAttribute("aria-pressed", String(!offSet.has(idx)));
      renderQuote(idx);
      wake();
    });

    // Night ↔ Dawn toggle
    phaseBtns.forEach((b) =>
      b.addEventListener("click", () => {
        const next = b.dataset.alsoPhase as "night" | "dawn";
        phase = next;
        phaseBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        if (next === "night") offSet.clear();
        winBtns.forEach((wb, i) => wb.setAttribute("aria-pressed", String(!offSet.has(i))));
        if (selectedWin >= 0) renderQuote(selectedWin);
        wake();
      }),
    );

    shown = true;
    wake();
  };

  new IntersectionObserver(
    ([entry], obs) => {
      if (!entry.isIntersecting) return;
      obs.disconnect();
      start();
    },
    { rootMargin: "320px" },
  ).observe(root);
}
