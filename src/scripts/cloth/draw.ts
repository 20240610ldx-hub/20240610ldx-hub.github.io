/**
 * The guessing game: a pair of threads that began level (components/cloth/Draw.astro). A year is a
 * row of weft; a thread's distance to the side is its income, on a scale that doubles at every line
 * and lets itself out when one of them runs far. Nothing is kept once the page is left.
 */
import { FROM, PAIRS, growth, income, logInc, nameOf, pair } from "../../data/forms/cloth";
import { css, dye, dyes, type Dyes } from "./dye";
import type { Lang } from "../../i18n/ui";

const YEARS = 30;
const LN2 = Math.LN2;

export function initDraw(root: HTMLElement) {
  const lang = root.dataset.lang as Lang, zh = lang === "zh";
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const cv = $<HTMLCanvasElement>("[data-threads]"), fig = $("[data-pair]"), said = $("[data-said]"), again = $<HTMLButtonElement>("[data-again]");
  const picks = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-pick]"));
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  $("[data-play]").hidden = false;
  fig.hidden = false;
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  let D: Dyes = dyes(root), ink = "", soft = "", ground = "";
  const colours = () => {
    D = dyes(root);
    const cs = getComputedStyle(root);
    [ink, soft, ground] = ["--ink", "--ink-3", "--ground"].map((v) => cs.getPropertyValue(v).trim());
  };

  // each pair is dealt once before any comes back
  const deck = Array.from({ length: PAIRS }, (_, i) => i);
  let left = 0;
  const next = () => {
    if (!left) left = PAIRS;
    const j = Math.floor(Math.random() * left--);
    [deck[j], deck[left]] = [deck[left], deck[j]];
    return pair(deck[left]);
  };
  let from = 1950, two: [number, number] = [0, 0], gold = 0, rows = 0, mine = -1, over = false, t0 = 0;
  const total = { of: 0, you: 0, score: 0 };
  /** log income shown at the left and right edge */
  const view = { a: 0, b: 1 };
  const money = (v: number) => `$${Math.round(v / (v < 3000 ? 10 : 100)) * (v < 3000 ? 10 : 100)}`.replace(/\B(?=(\d{3})+$)/g, ",");

  const want = () => {
    const base = (logInc(two[0], from) + logInc(two[1], from)) / 2;
    let a = base - 1.75 * LN2, b = base + 2.75 * LN2;
    for (const k of two)
      for (let r = 0; r <= rows; r++) {
        const v = logInc(k, from + r);
        a = Math.min(a, v - 0.45);
        b = Math.max(b, v + 0.55);
      }
    return { a, b };
  };
  const deal = () => {
    const p = next();
    from = p.from;
    // the slightly poorer of the two stands on the left, whoever scores higher
    two = logInc(p.high, from) <= logInc(p.low, from) ? [p.high, p.low] : [p.low, p.high];
    gold = two.indexOf(p.high);
    rows = 0;
    mine = -1;
    over = false;
    Object.assign(view, want());
    picks.forEach((b, i) => {
      b.disabled = false;
      delete b.dataset.mine;
      b.querySelector("span")!.toggleAttribute("data-on", i === gold);
    });
    again.hidden = true;
    said.textContent = zh
      ? `${from} 年，甲的人均收入是 ${money(income(two[0], from))}，乙是 ${money(income(two[1], from))}。`
      : `In ${from} income per head was ${money(income(two[0], from))} in A and ${money(income(two[1], from))} in B.`;
    paint(performance.now());
    wake();
  };
  const guess = (i: number) => {
    if (mine >= 0) return;
    mine = i;
    picks.forEach((b, j) => {
      b.disabled = true;
      if (j === i) b.dataset.mine = "";
    });
    t0 = performance.now();
    if (still.matches) {
      rows = YEARS;
      Object.assign(view, want());
      end();
    }
    wake();
  };
  const end = () => {
    if (over) return;
    over = true;
    const v = two.map((k) => income(k, from + YEARS)), won = v[0] > v[1] ? 0 : 1, times = Math.max(...v) / Math.min(...v);
    total.of++;
    if (won === mine) total.you++;
    if (won === gold) total.score++;
    $("[data-you]").textContent = String(total.you);
    $("[data-score]").textContent = String(total.score);
    root.querySelectorAll("[data-of]").forEach((e) => (e.textContent = String(total.of)));
    const [w, l] = [nameOf(two[won], lang), nameOf(two[1 - won], lang)];
    const far = times < 1.1 ? (zh ? "只多出一点" : "by a little") : times < 1.95 ? (zh ? `多出 ${Math.round((times - 1) * 100)}%` : `by ${Math.round((times - 1) * 100)}%`) : zh ? `是后者的 ${times.toFixed(1)} 倍` : `${times.toFixed(1)} times over`;
    said.replaceChildren(
      Object.assign(document.createElement("strong"), { textContent: won === mine ? (zh ? "猜中了。" : "Right. ") : zh ? "没猜中。" : "Not this time. " }),
      zh ? `${from + YEARS} 年，${w}（${won ? "乙" : "甲"}）比${l}（${won ? "甲" : "乙"}）富，${far}。得分较高的一方这次${won === gold ? "领先" : "落后"}。` : `In ${from + YEARS} ${w} (${won ? "B" : "A"}) was richer than ${l} (${won ? "A" : "B"}), ${far}. The higher scorer was ${won === gold ? "ahead" : "behind"}.`,
    );
    again.hidden = false;
  };

  // ---- drawing
  let W = 0, H = 0, dpr = 1;
  const PAD = { t: 64, b: 54, l: 44, r: 6 };
  const X = (v: number) => PAD.l + ((v - view.a) / (view.b - view.a)) * (W - PAD.l - PAD.r);
  const label = (text: string, x: number, y: number, o: { size?: number; weight?: number; fill?: string; align?: CanvasTextAlign; plate?: boolean } = {}) => {
    const g = ctx;
    g.font = `${o.weight ?? 400} ${o.size ?? 13}px ${getComputedStyle(root).fontFamily}`;
    const w = g.measureText(text).width, al = o.align ?? "center";
    // keep a name whole inside the picture
    const cx = al === "center" ? Math.min(W - w / 2 - 4, Math.max(PAD.l + w / 2, x)) : x;
    if (o.plate) {
      g.fillStyle = ground;
      g.fillRect(cx - w / 2 - 5, y - (o.size ?? 13), w + 10, (o.size ?? 13) + 6);
    }
    g.textAlign = al;
    g.fillStyle = o.fill ?? ink;
    g.fillText(text, cx, y);
  };
  function paint(ms: number) {
    const g = ctx!, R = (H - PAD.t - PAD.b) / YEARS, thick = W < 460 ? 13 : 18;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    // a stitched line at every doubling, counted from round sums
    g.lineCap = "round";
    const lines: [number, string][] = [];
    for (let v = 125; v < 200000; v *= 2) lines.push([Math.log(v), money(v)]);
    for (const [v, t] of lines) {
      const x = X(v);
      if (x < PAD.l + 8 || x > W - PAD.r) continue;
      g.strokeStyle = css(D["--warp"]);
      g.globalAlpha = 0.55;
      g.lineWidth = 1;
      g.setLineDash([5, 6]);
      g.beginPath();
      g.moveTo(x, PAD.t - 18);
      g.lineTo(x, H - PAD.b);
      g.stroke();
      g.globalAlpha = 1;
      label(t, x, 14, { size: 12, fill: soft });
    }
    g.setLineDash([]);
    for (let r = 0; r <= YEARS; r += 10) label(String(from + r), 0, PAD.t + r * R + 4, { align: "left", fill: soft });
    // the pair, the leader of the moment in front
    const at = (k: number, r: number) => X(logInc(k, from + r));
    const now = Math.min(YEARS, rows), whole = Math.floor(now);
    const o = logInc(two[0], from + whole) > logInc(two[1], from + whole) ? [1, 0] : [0, 1];
    for (const s of o) {
      const k = two[s];
      const pos = (r: number) => {
        const i = Math.min(YEARS - 1, Math.floor(r));
        return at(k, i) + (at(k, i + 1) - at(k, i)) * (r - i);
      };
      // bare warp below the last row
      const x0 = pos(now), y0 = PAD.t + now * R, sway = still.matches ? 0 : 1;
      g.strokeStyle = css(D["--warp"]);
      g.lineWidth = 1.2;
      for (let j = -2; j <= 2; j++) {
        g.beginPath();
        for (let y = y0 - 8; y <= H - PAD.b + 14; y += 14) {
          const d = Math.max(0, y - y0), x = x0 + (j * thick) / 5.4 + Math.sin(ms / 900 + y * 0.018 + s * 2 + j * 0.3) * Math.min(5, d * 0.03) * sway;
          y === y0 - 8 ? g.moveTo(x, y) : g.lineTo(x, y);
        }
        g.globalAlpha = 0.8;
        g.stroke();
      }
      g.globalAlpha = 1;
      // the woven part, a row at a time, each row three passes of weft
      for (let i = 0; i < Math.ceil(now); i++) {
        const part = Math.min(1, now - i), y = PAD.t + i * R, [r, gg, b] = dye(growth(k, from + i - FROM), D);
        const c0 = pos(i), c1 = pos(i + part);
        for (let q = 0; q < 3; q++) {
          if (q / 3 >= part) break;
          const f = 1 - 0.09 * ((i * 7 + q * 5 + s) % 3) * 0.5;
          const xa = c0 + ((c1 - c0) * q) / 3, xb = c0 + ((c1 - c0) * (q + 1)) / 3, ya = y + (q * R) / 3, yb = y + ((q + 1) * R) / 3 + 0.6;
          g.fillStyle = css([r * f, gg * f, b * f]);
          g.beginPath();
          g.moveTo(xa - thick / 2, ya);
          g.lineTo(xa + thick / 2, ya);
          g.lineTo(xb + thick / 2, yb);
          g.lineTo(xb - thick / 2, yb);
          g.fill();
        }
        // ribs of the warp under the weft
        g.fillStyle = "rgb(0 0 0 / 0.13)";
        for (const e of [-0.5, -0.17, 0.17]) {
          g.beginPath();
          g.moveTo(c0 + e * thick, y);
          g.lineTo(c0 + e * thick + 1.6, y);
          g.lineTo(c1 + e * thick + 1.6, y + part * R + 0.5);
          g.lineTo(c1 + e * thick, y + part * R + 0.5);
          g.fill();
        }
      }
    }
    // the ends of the threads: letter at the top, name and sum at the foot
    const xs = two.map((k) => at(k, 0)), near = Math.abs(xs[0] - xs[1]) < 30;
    [zh ? "甲" : "A", zh ? "乙" : "B"].forEach((t, s) => {
      const x = near ? (xs[0] + xs[1]) / 2 + (s ? 15 : -15) : xs[s];
      if (s === gold) {
        g.fillStyle = css(D["--weld-2"]);
        g.beginPath();
        g.arc(x, PAD.t - 38 + 5, 13, 0, Math.PI * 2);
        g.fill();
      }
      label(t, x, PAD.t - 28, { size: 16, weight: 700, fill: s === gold ? "#1d1810" : ink });
    });
    if (over) {
      const ends = two.map((k) => at(k, YEARS)), gap = Math.abs(ends[0] - ends[1]);
      two.forEach((k, s) => {
        const low = gap < 130 && ends[s] < ends[1 - s];
        // two names that would run into each other stand apart, the poorer to the left
        const x = gap < 130 ? (ends[0] + ends[1]) / 2 + (low ? -68 : 68) : ends[s];
        label(nameOf(k, lang), x, H - PAD.b + 24, { size: 15, weight: 650, plate: true });
        label(money(income(k, from + YEARS)), x, H - PAD.b + 43, { size: 13, fill: soft, plate: true });
      });
    }
  }
  let raf = 0, seen = false, last = 0;
  const frame = (ms: number) => {
    raf = 0;
    if (!seen || document.hidden) return;
    const dt = Math.min(50, ms - last || 16);
    last = ms;
    if (mine >= 0 && !over) {
      rows = Math.min(YEARS, (ms - t0) / 105);
      if (rows >= YEARS) end();
    }
    const w = want(), f = 1 - Math.exp(-dt / 160);
    view.a += (w.a - view.a) * f;
    view.b += (w.b - view.b) * f;
    paint(ms);
    raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (still.matches) return paint(0);
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    wake();
  }).observe(cv);
  new ResizeObserver(() => {
    W = cv.clientWidth;
    H = cv.clientHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    paint(0);
  }).observe(cv);
  new MutationObserver(() => {
    colours();
    paint(0);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  document.addEventListener("visibilitychange", wake);
  picks.forEach((b, i) => b.addEventListener("click", () => guess(i)));
  again.addEventListener("click", () => {
    deal();
    picks[0].focus({ preventScroll: true });
  });
  colours();
  deal();
}
