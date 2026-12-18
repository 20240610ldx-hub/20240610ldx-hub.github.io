/**
 * Three-mirror kaleidoscope (WebGL2). The plane is folded into one equilateral triangle by its
 * three mirror lines, so any texture becomes an endless hexagonal kaleidoscope; a faint glass seam
 * marks the mirrors. Two textures cross-fade slowly; scrolling the block through the viewport turns
 * the barrel. Centre darkening keeps the overlaid words readable.
 */

const VERT = `#version 300 es
void main() {
  vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;        // canvas size in px
uniform float uTime;      // seconds of drift
uniform float uTurn;      // barrel rotation from scroll, radians
uniform float uScale;     // triangle side in px (device)
uniform sampler2D uA;
uniform sampler2D uB;
out vec4 outColor;

const float H = 0.8660254;              // sin 60
const vec2 L1 = vec2(1.5, H);           // translation lattice of the mirror group (side = 1)
const vec2 L2 = vec2(1.5, -H);
const vec2 N1 = vec2(-H, 0.5);          // outward normal of edge O-B
const vec2 N2 = vec2(H, 0.5);           // outward normal of edge A-B
const vec2 A = vec2(1.0, 0.0);

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// Fold any point into the triangle O(0,0) A(1,0) B(.5,H). Returns the folded point.
vec2 fold(vec2 p) {
  // bring p near the origin with a lattice translation, then reflect until inside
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

// distance (in triangle units) to the nearest mirror line
float seam(vec2 p) {
  return min(p.y, min(-dot(p, N1), -dot(p - A, N2)));
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 sampleTex(sampler2D t, vec2 tri, float drift) {
  // the triangle is a window onto the texture: slide and turn that window slowly
  vec2 uv = rot(0.35 + drift * 0.21) * (tri - vec2(0.5, 0.29)) * 0.75 + vec2(0.5) + vec2(sin(drift * 0.37), cos(drift * 0.29)) * 0.16;
  return texture(t, uv).rgb;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 c = frag - 0.5 * uRes;
  vec2 p = rot(uTurn + uTime * 0.012) * c / uScale;
  vec2 tri = fold(p);

  float t = uTime * 0.045;
  vec3 colA = sampleTex(uA, tri, t);
  vec3 colB = sampleTex(uB, tri, t + 1.7);
  float mixAB = 0.5 + 0.5 * sin(uTime * 0.05);
  vec3 col = mix(colA, colB, smoothstep(0.15, 0.85, mixAB));

  // glass seams: a dark hairline with a soft light edge beside it
  float px = uScale;                         // px per triangle unit
  float d = seam(tri) * px;
  col *= 0.72 + 0.28 * smoothstep(0.0, 1.4, d);
  col += vec3(0.55, 0.62, 0.8) * 0.07 * exp(-pow((d - 2.2) / 1.3, 2.0));

  // centre darkening for the words, gentle vignette at the rim
  vec2 q = c / min(uRes.x, uRes.y);
  float words = 1.0 - smoothstep(0.05, 0.55, length(q * vec2(0.8, 1.15)));
  col *= mix(1.0, 0.55, words);
  col *= 1.0 - 0.35 * smoothstep(0.45, 1.05, length(q));

  // film grain
  float g = hash(frag + fract(uTime * 7.0) * 113.0) - 0.5;
  col += g * 0.045;

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function mountKaleidoscope(root: HTMLElement) {
  const canvas = root.querySelector("canvas")!;
  const button = root.querySelector<HTMLButtonElement>(".pause")!;
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
  if (!gl) return; // poster stays

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let prog: WebGLProgram;
  try {
    prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  } catch (e) {
    console.warn("kaleidoscope disabled:", e);
    return;
  }
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());

  const [imgA, imgB] = await Promise.all([loadImage(root.dataset.texA!), loadImage(root.dataset.texB!)]).catch(() => [null, null]);
  if (!imgA || !imgB) return;
  [imgA, imgB].forEach((img, i) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  });
  const u = (n: string) => gl.getUniformLocation(prog, n);
  gl.uniform1i(u("uA"), 0);
  gl.uniform1i(u("uB"), 1);
  const uRes = u("uRes"), uTime = u("uTime"), uTurn = u("uTurn"), uScale = u("uScale");

  let dpr = 1;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.75);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  // Scroll parallax: the barrel turns as the block travels through the viewport.
  const turnFromScroll = () => {
    const r = root.getBoundingClientRect();
    const progress = (innerHeight - r.top) / (innerHeight + r.height); // 0 → 1 while visible
    return (Math.min(1, Math.max(0, progress)) - 0.5) * (Math.PI / 3);
  };

  let paused = false;
  let visible = true;
  let clock = 94; // start where texture A (blue) is fully in and B is about to fade up
  let last = performance.now();
  let raf = 0;

  const draw = () => {
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, clock);
    gl.uniform1f(uTurn, reduce.matches ? 0 : turnFromScroll());
    gl.uniform1f(uScale, Math.max(canvas.width, canvas.height) * 0.25);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused && !reduce.matches) clock += dt;
    draw();
    if (visible && !paused && !reduce.matches) raf = requestAnimationFrame(tick);
  };
  const kick = () => {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };

  resize();
  draw();
  root.classList.add("is-live");

  new ResizeObserver(() => {
    resize();
    draw();
  }).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) kick();
  }).observe(root);
  addEventListener(
    "scroll",
    () => {
      if (visible && (paused || reduce.matches)) requestAnimationFrame(draw);
    },
    { passive: true },
  );
  reduce.addEventListener("change", kick);

  button.addEventListener("click", () => {
    paused = !paused;
    button.setAttribute("aria-pressed", String(paused));
    button.setAttribute("aria-label", paused ? button.dataset.play! : button.dataset.pause!);
    kick();
  });
  kick();
}
