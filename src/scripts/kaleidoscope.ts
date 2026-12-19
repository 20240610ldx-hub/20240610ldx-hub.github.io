/**
 * Kaleidoscope (WebGL2), written for this site.
 *
 * Optics: the plane is folded by three mirrors into one equilateral triangle, so any texture
 * becomes an endless kaleidoscope. The mirrors must disappear: each triangle shows only a small
 * window of the texture (one or two big shapes), so its reflections join into whole rosettes, and
 * the glass is kept to a hairline: a faint seam, a thin bevel that splits colour, a glint that
 * slides along the edge as the barrel turns. No per-piece tone or offset: those read as tiles.
 *
 * Film: one clock drives everything.
 *   0 s      a feathered peephole on ink black; the first scene is already moving
 *   1 s      the words fade in over it
 *   3–5.2 s  the peephole opens past the corners (log-scale radius, eased)
 *   then     every 8 s a new scene grows out of the old one along a front in folded space
 * Hand: drag to turn the barrel; let go and it coasts. Turning fast "stirs" the picture inside
 * the glass, so the form changes, then settles. Scrolling turns it a little too (parallax).
 * Reduced motion: one settled still frame; dragging still turns it, without coasting.
 */

const VERT = `#version 300 es
void main() {
  vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;        // canvas, device px
uniform float uPx;        // device px per css px
uniform float uCell;      // mirror triangle side, device px
uniform float uTurn;      // barrel rotation
uniform float uStir;      // picture rotation inside the glass
uniform float uRim;       // peephole radius, device px
uniform float uFeather;   // peephole feather, device px
uniform vec2 uWords;      // half-size of the words zone, css px
uniform float uCalm;      // 0..1: settle the glass behind the words
uniform float uClock;
uniform float uLift;      // the visible centre sits this far above the canvas centre, device px
uniform sampler2D uTexA, uTexB;
uniform vec4 uViewA, uViewB; // window into each texture: centre.xy, zoom, turn
uniform float uGrow;      // < 0: scene A only; 0..1: B grows over A
uniform vec2 uFront;      // direction of the growth front
uniform float uMode;      // how B grows: 0 a front, 1 bright parts first
uniform vec4 uAccentA, uAccentB; // each scene's spot ink (rgb) and how much of it (a)
out vec4 outColor;

const float H = 0.8660254;
const vec2 L1 = vec2(1.5, H), L2 = vec2(1.5, -H);
const vec2 N1 = vec2(-H, 0.5), N2 = vec2(H, 0.5);
const vec2 A = vec2(1.0, 0.0);
const vec2 MID = vec2(0.5, 0.2886751);

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

// Fold any point into the triangle O(0,0) A(1,0) B(.5,H).
vec2 fold(vec2 p) {
  float a = 0.5 * (p.x / 1.5 + p.y / H);
  float b = 0.5 * (p.x / 1.5 - p.y / H);
  p = fract(a) * L1 + fract(b) * L2;
  for (int i = 0; i < 10; i++) {
    if (p.y < 0.0) p.y = -p.y;
    float d1 = dot(p, N1);
    if (d1 > 0.0) p -= 2.0 * d1 * N1;
    float d2 = dot(p - A, N2);
    if (d2 > 0.0) p -= 2.0 * d2 * N2;
  }
  return p;
}

// Which glass piece (mirror cell) an unfolded point is in: one integer per family of mirror lines.
vec3 piece(vec2 p) {
  return floor(vec3(p.y, dot(p, N1), dot(p, N2)) / H);
}

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(vec3(i, 1.0)), b = hash(vec3(i + vec2(1, 0), 1.0));
  float c = hash(vec3(i + vec2(0, 1), 1.0)), d = hash(vec3(i + vec2(1, 1), 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Print: split the picture into four plates and print them again in our own inks on rice paper,
// then print the lighter half of the picture in the scene's spot ink, like a second plate. Mixed back with part of
// the original, each scene comes out as two strong colours with the texture still underneath.
const vec3 PAPER = vec3(0.962, 0.946, 0.905);
const vec3 INK_C = vec3(0.02, 0.5, 0.86);   // azurite
const vec3 INK_M = vec3(0.9, 0.14, 0.4);    // rouge
const vec3 INK_Y = vec3(1.0, 0.8, 0.1);     // gamboge
const vec3 INK_K = vec3(0.15, 0.14, 0.16);  // ink
vec3 printed(vec3 x, vec4 spot, vec2 at) {
  x = clamp(x, 0.0, 1.0);
  float hi = max(x.r, max(x.g, x.b)), lo = min(x.r, min(x.g, x.b));
  float l = dot(x, vec3(0.3, 0.55, 0.15));
  float k = pow(1.0 - hi, 1.7) * 0.85;
  vec3 cmy = clamp((1.0 - x - 0.8 * k) * 1.08, 0.0, 1.0);
  cmy *= 0.9 + 0.14 * vnoise(at * 0.02); // ink lies a little unevenly
  vec3 o = PAPER;
  o *= mix(vec3(1.0), INK_C, cmy.x);
  o *= mix(vec3(1.0), INK_M, cmy.y);
  o *= mix(vec3(1.0), INK_Y, cmy.z);
  o *= mix(vec3(1.0), INK_K, k);
  vec3 own = clamp(mix(vec3(l), x, 1.1), 0.0, 1.0);
  o = mix(o, own, 0.45);
  // the second plate, printed last so it stays clean: the lighter half of the picture takes the
  // spot ink, shaded by the picture underneath
  float lift = smoothstep(0.36, 0.62, l);
  vec3 spotted = spot.rgb * (0.5 + 0.62 * l);
  return mix(o, spotted, lift * spot.a);
}

vec2 window(vec4 view, vec2 tri) {
  return view.xy + rot(view.w + uStir) * (tri - MID) * view.z;
}

vec3 look(sampler2D t, vec4 view, vec2 tri, vec2 split, float lod) {
  return vec3(
    textureLod(t, window(view, tri + split), lod).r,
    textureLod(t, window(view, tri), lod).g,
    textureLod(t, window(view, tri - split), lod).b);
}

void main() {
  vec2 q = gl_FragCoord.xy - 0.5 * uRes - vec2(0.0, uLift);
  vec2 qn = q / (0.5 * min(uRes.x, uRes.y));
  // a faint lens: the middle swells a little, as if seen through the eyepiece
  vec2 u = rot(uTurn) * q * (1.0 + 0.14 * exp(-1.2 * dot(qn, qn))) / uCell;
  vec2 tri = fold(u);

  vec2 wq = q / (uWords * uPx);
  float calm = uCalm * (1.0 - smoothstep(0.6, 1.5, length(wq)));

  // the glass piece
  vec3 id = piece(u);
  float r1 = hash(id + 0.17), r2 = hash(id + 3.71);
  float e0 = tri.y, e1 = -dot(tri, N1), e2 = -dot(tri - A, N2);
  float d = min(e0, min(e1, e2));                 // to the nearest mirror, triangle units
  float dpx = d * uCell;
  float along = e0 == d ? tri.x : (e1 == d ? dot(tri, vec2(0.5, H)) : dot(tri - A, vec2(-0.5, H)));
  float bevelW = (2.5 + 3.0 * r2) * uPx;
  float bevel = 1.0 - smoothstep(0.0, bevelW, dpx);
  bevel *= bevel * 0.6 * (1.0 - calm);
  vec2 split = vec2(0.7, -0.45) * (0.0015 + 0.006 * bevel);
  float far = smoothstep(0.55, 1.0, length(q) / uRim);
  float lod = 1.2 * bevel + 2.2 * far + 0.6 * calm;

  float grown = 0.0;
  if (uGrow >= 0.0) {
    vec3 probe = textureLod(uTexB, window(uViewB, tri), 4.0).rgb;
    vec2 rp = rot(uStir) * (tri - MID);
    // a front across the folded picture, bent by brightness; or the bright parts first.
    // (Growing from each piece's centre or seams drew the triangles; those modes are gone.)
    float w = (uMode < 0.5 ? 2.0 : 0.7) * dot(rp, uFront);
    w += (0.5 - lum(probe)) * (uMode > 0.5 ? 1.8 : 0.8);
    float edge = mix(-1.8, 1.8, uGrow);
    grown = 1.0 - smoothstep(edge - 0.12, edge + 0.12, w);
  }
  vec3 col = vec3(0.0);
  if (grown < 1.0) col = look(uTexA, uViewA, tri, split, lod);
  if (grown > 0.0) col = mix(col, look(uTexB, uViewB, tri, split, lod), grown);

  // cut glass, kept to a hairline: a faint seam, and a glint running along the edge
  col *= 1.0 - 0.12 * (1.0 - smoothstep(0.3 * uPx, 1.3 * uPx, dpx)) * (1.0 - calm);
  float run = 0.5 + 0.42 * sin(uTurn * 2.6 + r1 * 6.2832 + uClock * 0.15);
  float glint = exp(-pow((dpx - 1.2 * uPx) / (0.9 * uPx), 2.0)) * exp(-pow((along - run) / 0.05, 2.0));
  col += vec3(1.0, 0.95, 0.86) * glint * (0.12 + 0.2 * r2) * (1.0 - calm);

  col = printed(col, mix(uAccentA, uAccentB, grown), gl_FragCoord.xy / uPx);

  // tone: a little more colour, shadows lifted to ink blue, highlights rolled off like print
  col = max(vec3(0.0), mix(vec3(lum(col)), col, 1.12));
  col = col / (1.0 + 0.35 * col) * 1.3;
  col = mix(vec3(0.035, 0.04, 0.07), vec3(1.0), col);

  // the words: hold the glass still and dim it behind them
  float words = 1.0 - smoothstep(0.35, 1.25, length(wq));
  col *= 1.0 - 0.42 * words * uCalm;
  col *= 1.0 - 0.3 * smoothstep(0.55, 1.15, length(qn));

  // grain
  float g = hash(vec3(gl_FragCoord.xy, floor(uClock * 24.0))) - 0.5;
  col += g * 0.04;

  // the peephole
  float inside = 1.0 - smoothstep(uRim - uFeather, uRim, length(q));
  col = mix(col * 0.05 + vec3(0.03, 0.032, 0.04), col, inside);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

/** One composition: a window onto one texture. */
interface Scene {
  tex: number;
  center: [number, number];
  zoom: number;
  turn: number;
  /** Phase of the window's slow drift. */
  drift: number;
  spin: 1 | -1;
  /** Size of the glass, relative to the base. */
  cell: number;
  /** How this scene grows over the last one: 0 a front, 1 bright parts first. */
  mode: 0 | 1;
}

/**
 * Opening scenes (blue leaves), then a loop through the other tiles. Textures, in order:
 * 0 blue leaves · 1 green cells · 2 cinnabar scales · 3 plum blossom on ink · 4 indigo silk ·
 * 5 kingfisher feathers · 6 peach-blossom cells · 7 violet silk.
 */
const SCENES: Scene[] = [
  { tex: 0, center: [0.42, 0.4], zoom: 0.369, turn: 1.9, drift: 4.0, spin: -1, cell: 1.0, mode: 0 },
  { tex: 0, center: [0.62, 0.58], zoom: 0.298, turn: 3.2, drift: 1.6, spin: 1, cell: 0.92, mode: 1 },
  { tex: 0, center: [0.3, 0.7], zoom: 0.446, turn: 4.6, drift: 0.4, spin: -1, cell: 1.08, mode: 0 },
  { tex: 1, center: [0.5, 0.45], zoom: 0.327, turn: 0.8, drift: 2.2, spin: 1, cell: 1.25, mode: 0 },
  { tex: 5, center: [0.4, 0.55], zoom: 0.357, turn: 2.4, drift: 3.3, spin: -1, cell: 0.85, mode: 1 },
  { tex: 2, center: [0.55, 0.4], zoom: 0.34, turn: 5.1, drift: 0.9, spin: 1, cell: 1.1, mode: 1 },
  { tex: 4, center: [0.45, 0.5], zoom: 0.416, turn: 1.4, drift: 2.6, spin: -1, cell: 1.35, mode: 1 },
  { tex: 6, center: [0.6, 0.35], zoom: 0.298, turn: 3.7, drift: 1.1, spin: 1, cell: 0.9, mode: 0 },
  { tex: 3, center: [0.5, 0.5], zoom: 0.476, turn: 0.3, drift: 3.9, spin: -1, cell: 0.75, mode: 1 },
  { tex: 7, center: [0.35, 0.6], zoom: 0.392, turn: 2.9, drift: 1.2, spin: 1, cell: 1.2, mode: 1 },
  { tex: 0, center: [0.7, 0.3], zoom: 0.268, turn: 1.1, drift: 2.8, spin: -1, cell: 0.8, mode: 1 },
  { tex: 5, center: [0.66, 0.62], zoom: 0.476, turn: 4.0, drift: 3.6, spin: 1, cell: 1.3, mode: 0 },
  { tex: 1, center: [0.3, 0.3], zoom: 0.25, turn: 2.0, drift: 0.6, spin: -1, cell: 0.82, mode: 1 },
];
/** Each texture's spot ink for the print pass: rgb, amount. Two strong colours per scene. */
const ACCENTS: [number, number, number, number][] = [
  [1.0, 0.72, 0.14, 0.8], // 0 blue leaves → gamboge
  [0.96, 0.5, 0.32, 0.7], // 1 green cells → coral
  [0.98, 0.84, 0.46, 0.3], // 2 cinnabar scales → pale gold
  [1.0, 0.8, 0.3, 0.4], // 3 plum on ink → gold
  [0.98, 0.56, 0.46, 0.7], // 4 indigo silk → coral pink
  [1.0, 0.78, 0.2, 0.4], // 5 kingfisher feathers (already blue and orange)
  [0.36, 0.72, 0.56, 0.6], // 6 peach cells → malachite
  [1.0, 0.74, 0.2, 0.7], // 7 violet silk → gamboge
];
const INTRO = 3; // scenes 0..2 play while the peephole opens (all on the first texture)

const OPEN_FROM = 3.0;
const OPEN_TO = 5.2;
const WORDS_AT = 1.0;
const STILL_AT = 7.0; // reduced motion: open, and the third scene settled

/** When scene i starts and how long it takes to grow in. */
function slot(i: number) {
  if (i === 0) return { at: 0, take: 0 };
  if (i === 1) return { at: 0.6, take: 1.6 };
  if (i === 2) return { at: 2.2, take: 1.6 };
  return { at: 9 + (i - INTRO) * 8, take: 3 };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const inOutCubic = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

async function loadImage(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

/** A software renderer would make the page crawl: keep the poster instead. */
function capable() {
  const probe = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!probe) return false;
  const info = probe.getExtension("WEBGL_debug_renderer_info");
  const renderer = String(probe.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : probe.RENDERER));
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|basic render/i.test(renderer);
}

export async function mountKaleidoscope(root: HTMLElement) {
  const canvas = root.querySelector("canvas")!;
  const words = root.querySelector<HTMLElement>(".content")!;
  const button = root.querySelector<HTMLButtonElement>(".pause")!;
  const sources = (root.dataset.textures ?? "").split(",").filter(Boolean);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fail = () => {
    root.classList.remove("is-arming", "is-live");
    root.classList.add("has-words", "is-failed");
  };
  if (!sources.length || !capable()) return fail();
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return fail();
  root.classList.add("is-arming");

  let prog: WebGLProgram;
  try {
    prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  } catch (e) {
    console.warn("kaleidoscope disabled:", e);
    return fail();
  }
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  const loc = new Map<string, WebGLUniformLocation | null>();
  const u = (n: string) => {
    if (!loc.has(n)) loc.set(n, gl.getUniformLocation(prog, n));
    return loc.get(n)!;
  };

  // Textures: the first starts the film; the rest download once the page has settled and go to
  // the GPU only when their scene comes up (an upload is a long task; none crowd the page load).
  // Scenes whose texture is broken drop out of the playlist; the film waits at the door of one
  // still downloading.
  const textures: (WebGLTexture | null)[] = sources.map(() => null);
  const images: (HTMLImageElement | null)[] = sources.map(() => null);
  const broken = new Set<number>();
  const upload = (i: number, img: HTMLImageElement) => {
    if (textures[i]) return;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    textures[i] = tex;
  };
  try {
    upload(0, await loadImage(sources[0]));
  } catch {
    return fail();
  }
  setTimeout(async () => {
    for (let i = 1; i < sources.length; i++) {
      try {
        images[i] = await loadImage(sources[i]);
      } catch {
        broken.add(i);
      }
    }
  }, 2500);
  const loop = () => SCENES.slice(INTRO).filter((s) => s.tex < sources.length && !broken.has(s.tex));
  const sceneAt = (i: number) => {
    if (i < INTRO) return SCENES[i];
    const rest = loop();
    return rest.length ? rest[(i - INTRO) % rest.length] : SCENES[INTRO - 1];
  };
  const ready = (i: number) => {
    const t = sceneAt(i).tex;
    return textures[t] != null || images[t] != null;
  };
  const bind = (unit: number, t: number) => {
    if (!textures[t] && images[t]) upload(t, images[t]!);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[t]);
  };

  gl.uniform1i(u("uTexA"), 0);
  gl.uniform1i(u("uTexB"), 1);

  // ── state ──
  let clock = still ? STILL_AT : 0; // film seconds
  let play = still ? 0 : 1; // eased 0..1, so stopping and starting never jolts
  let paused = false;
  let visible = true;
  let spin = 0; // turned by hand, radians
  let spinVel = 0; // rad/s, coasting after release
  let lastSpin = 0;
  let stir = 0;
  let wordsShown = false;
  let calmSince = 0;
  let wordsBox: [number, number] = [420, 260];
  let rest = { x: 0, b: 0 }; // the resting inset in css px (see Kaleidoscope.astro)
  let raf = 0;
  let last = 0;

  const showWords = () => {
    if (wordsShown) return;
    wordsShown = true;
    calmSince = performance.now();
    root.classList.add("has-words");
  };
  if (still) showWords();
  setTimeout(showWords, 5000); // never keep the words hidden for long, whatever happens

  // ── drawing ──
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3e6 / Math.max(1, w * h)));
    const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    gl.viewport(0, 0, cw, ch);
    const r = words.firstElementChild?.getBoundingClientRect();
    if (r) wordsBox = [Math.max(260, r.width * 0.62), Math.max(160, r.height * 0.9)];
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;width:var(--rest-x);height:var(--rest-b)";
    root.append(probe);
    rest = { x: probe.offsetWidth, b: probe.offsetHeight };
    probe.remove();
  };

  const scrollTurn = () => {
    if (still) return 0;
    const r = root.getBoundingClientRect();
    return (clamp01((innerHeight - r.top) / (innerHeight + r.height)) - 0.5) * 0.6;
  };

  const view = (s: Scene, t: number): [number, number, number, number] => [
    s.center[0] + 0.04 * Math.cos(s.drift + t * 0.07),
    s.center[1] + 0.04 * Math.sin(s.drift * 1.3 + t * 0.05),
    s.zoom,
    s.turn + s.spin * 0.015 * t,
  ];

  const draw = () => {
    const W = canvas.width, Hh = canvas.height;
    const px = W / Math.max(1, canvas.clientWidth);
    const open = 1 - (parseFloat(root.style.getPropertyValue("--grow")) || 0);
    const VW = W - 2 * rest.x * open * px, VH = Hh - rest.b * open * px; // the visible window
    // which scenes are on screen
    let i = 0;
    while (slot(i + 1).at <= clock && ready(i + 1)) i++;
    const { at, take } = slot(i);
    const grow = take > 0 && clock < at + take ? clamp01((clock - at) / take) : -1;
    const sa = sceneAt(grow < 0 ? i : i - 1), sb = sceneAt(i);

    bind(0, sa.tex);
    bind(1, sb.tex);
    gl.uniform4f(u("uViewA"), ...view(sa, clock));
    gl.uniform4f(u("uViewB"), ...view(sb, clock));
    gl.uniform1f(u("uGrow"), grow < 0 ? -1 : 0.7 * grow + 0.3 * smooth(grow));
    const fa = 2.6 + 2.2 * i;
    gl.uniform2f(u("uFront"), Math.cos(fa), Math.sin(fa));
    gl.uniform1f(u("uMode"), sb.mode);
    gl.uniform4f(u("uAccentA"), ...ACCENTS[sa.tex]);
    gl.uniform4f(u("uAccentB"), ...ACCENTS[sb.tex]);

    const base = (VH > VW ? Math.min(0.8 * VH, 1.5 * VW) : VH) * 0.36;
    gl.uniform1f(u("uCell"), base * mix(sa.cell, sb.cell, grow < 0 ? 1 : smooth(grow)));

    // the peephole opens on a log scale, so it seems to open at an even pace
    const opening = inOutCubic((clock - OPEN_FROM) / (OPEN_TO - OPEN_FROM));
    const r0 = Math.min(0.47 * VH, 0.57 * VW), r1 = 0.75 * Math.hypot(W, Hh);
    gl.uniform1f(u("uRim"), Math.exp(mix(Math.log(r0), Math.log(r1), opening)));
    gl.uniform1f(u("uFeather"), mix(0.18 * r0, 0.2 * r1, opening));
    gl.uniform1f(u("uLift"), (rest.b * open * px) / 2);

    // the opening unwinds: a strong stir and turn that relax over the first seconds
    const unwind = (1 - clamp01(clock / 6.4)) ** 1.9;
    gl.uniform1f(u("uTurn"), -0.2 + 0.02 * clock - spin - 0.8 * unwind + scrollTurn());
    gl.uniform1f(u("uStir"), stir - 2.2 * unwind);

    const settle = still ? 1 : smooth(calmSince ? (performance.now() - calmSince) / 900 : 0);
    gl.uniform1f(u("uCalm"), wordsShown ? settle : 0);
    gl.uniform2f(u("uWords"), ...wordsBox);

    gl.uniform2f(u("uRes"), W, Hh);
    gl.uniform1f(u("uPx"), px);
    gl.uniform1f(u("uClock"), clock);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ── the loop ──
  const tick = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
    last = now;
    let busy = false;

    if (!still) {
      // keep playing until the peephole has opened, even if paused
      const want = !paused || clock < OPEN_TO ? 1 : 0;
      play += (want - play) * Math.min(1, 4 * dt);
      if (!want && play < 0.01) play = 0;
      let next = clock + Math.min(dt, clock < OPEN_TO ? 0.25 : 0.05) * play;
      let n = 0;
      while (slot(n).at <= clock) n++;
      if (!ready(n)) next = Math.min(next, slot(n).at - 0.01);
      // hand the next scene's texture to the GPU a little ahead, not in the frame it appears
      const t = sceneAt(n).tex;
      if (slot(n).at - clock < 1.5 && images[t] && !textures[t]) upload(t, images[t]!);
      clock = Math.max(clock, next);
      if (clock >= WORDS_AT) showWords();
      busy ||= play > 0 || performance.now() - calmSince < 1000;
      // coasting
      if (!grab && Math.abs(spinVel) > 0.002) {
        spin += spinVel * dt;
        spinVel *= Math.exp(-3.2 * dt);
        busy = true;
      }
      // turning fast stirs the picture; it settles back on its own
      stir = Math.max(-1.1, Math.min(1.1, stir + (spin - lastSpin) * 1.4));
      lastSpin = spin;
      if (stir) {
        stir *= Math.exp(-1.5 * dt);
        if (Math.abs(stir) < 0.002) stir = 0;
        busy = true;
      }
    }
    draw();
    if (busy && visible) kick();
    else last = 0;
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  // ── hands ──
  let grab: { x: number; y: number; armed: boolean; angle: number; t: number } | null = null;
  const angleOf = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    return Math.atan2(y - r.top - r.height / 2, x - r.left - r.width / 2);
  };
  const release = (e: PointerEvent) => {
    if (!grab) return;
    if (still || e.type !== "pointerup" || e.timeStamp - grab.t > 80) spinVel = 0;
    grab = null;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    root.classList.remove("is-grabbing");
    kick();
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    grab = { x: e.clientX, y: e.clientY, armed: e.pointerType === "mouse", angle: angleOf(e.clientX, e.clientY), t: e.timeStamp };
    spinVel = 0;
    canvas.setPointerCapture(e.pointerId);
    root.classList.add("is-grabbing");
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!grab) return;
    if (!grab.armed) {
      // on touch, a mostly vertical move is a scroll, not a turn
      const dx = Math.abs(e.clientX - grab.x), dy = Math.abs(e.clientY - grab.y);
      if (Math.max(dx, dy) < 8) return;
      if (dy > dx) return release(e);
      grab.armed = true;
      grab.angle = angleOf(e.clientX, e.clientY);
      grab.t = e.timeStamp;
      return;
    }
    const a = angleOf(e.clientX, e.clientY);
    let d = a - grab.angle;
    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
    // near the centre a small move is a big angle: damp it
    const r = canvas.getBoundingClientRect();
    d *= Math.min(1, Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / 120);
    spin += d;
    spinVel = mix(spinVel, d / Math.max(1 / 240, (e.timeStamp - grab.t) / 1000), 0.5);
    grab.angle = a;
    grab.t = e.timeStamp;
    kick();
  });
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    fail();
  });

  button.addEventListener("click", () => {
    paused = !paused;
    button.setAttribute("aria-pressed", String(paused));
    button.setAttribute("aria-label", paused ? button.dataset.play! : button.dataset.pause!);
    button.dataset.tooltip = button.getAttribute("aria-label")!;
    kick();
  });

  new ResizeObserver(() => {
    resize();
    draw();
  }).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) kick();
  }).observe(root);
  addEventListener("scroll", () => visible && kick(), { passive: true });

  resize();
  draw();
  root.classList.add("is-live");
  kick();
}
