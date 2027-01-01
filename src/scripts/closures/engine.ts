/**
 * The dusk city of the closures study, drawn from the Blender tiles (tools/world): every block is one
 * instanced quad that mixes the unlit render with its window glow, lighting the share of panes it is
 * given; pupils are points of light flying between roofs; the last pass softens the top and bottom of
 * the frame the way a tilt-shift lens does.
 */
export type Meta = {
  tile: [number, number]; ppm: number; heroPpm: number; kinds: string[]; cols: number; pad: number;
  atlas: [number, number]; grid: [number, number]; E: [number, number]; N: [number, number];
  tiles: Record<string, { size: [number, number]; origin: [number, number] }>;
  hero: { size: [number, number]; origin: [number, number] };
  closed: Record<string, [number, number]>; receiving: Record<string, [number, number]>;
  margin: number; plan: Record<string, string>;
};

export type Block = {
  i: number; j: number; kind: number; name?: string; role: 'closed' | 'receiving' | 'house';
  x: number; y: number; // world position of the block's origin, in tile pixels
  share: number; dim: number; warm: number; cool: number; alpha: number; lift: number;
  base: number; // the share of its windows a block of scenery keeps lit
  use: string;  // which kind of tile it is
};

export type Camera = { x: number; y: number; zoom: number };
/** A close-up building set on the frame by itself (k times the size of a block), lit to a share. */
export type Exhibit = { x: number; y: number; k: number; share: number; dim: number; warm: number; cool: number; alpha: number };

const SPRITE_VS = `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec4 rect;   // world x,y,w,h
layout(location=2) in vec4 uvr;    // atlas u,v,du,dv
layout(location=3) in vec4 look;   // share, dim, warm, cool
layout(location=4) in float alpha;
uniform vec3 cam;                  // x, y, zoom
uniform vec2 view;
out vec2 uv; out vec4 vlook; out float va; out vec2 local;
void main(){
  vec2 world = rect.xy + corner*rect.zw;
  vec2 px = (world - cam.xy)*cam.z + view*0.5;
  gl_Position = vec4(px.x/view.x*2.0-1.0, 1.0-px.y/view.y*2.0, 0.0, 1.0);
  uv = uvr.xy + corner*uvr.zw; vlook = look; va = alpha; local = corner;
}`;

const SPRITE_FS = `#version 300 es
precision highp float;
in vec2 uv; in vec4 vlook; in float va; in vec2 local;
uniform sampler2D dark, glow, mask;
uniform vec2 maskSize;
uniform float pane;          // texels across a window in this texture
out vec4 color;
void main(){
  vec4 d = texture(dark, uv);
  if (d.a < 0.004) discard;
  vec3 g = texture(glow, uv).rgb;
  float share = vlook.x;
  float m = texelFetch(mask, ivec2(uv*maskSize), 0).r*255.0;
  vec2 fw = fwidth(uv*maskSize);
  // single panes are lit while they are a few pixels wide; below that the whole front dims evenly
  float far = smoothstep(pane*0.3, pane*0.65, max(fw.x, fw.y));
  float sel = share;
  if (m > 0.5) {
    float rank = (m - 1.0)/254.0;
    sel = mix(smoothstep(rank - 0.004, rank + 0.004, share*1.008 - 0.004), share, far);
  }
  // window light carries further than the panes that make it: boost it where they blur together
  vec3 c = d.rgb + g*sel*d.a*(1.0 + far*1.7);
  float grey = dot(c, vec3(0.299, 0.587, 0.114));
  // dimmed blocks sink into the blue of the hour
  c = mix(c, vec3(grey)*vec3(0.42, 0.48, 0.7), vlook.y*0.82);
  c *= 1.0 - vlook.y*0.3;
  c = mix(c, c*vec3(1.38, 1.12, 0.82) + vec3(0.05, 0.018, 0.0)*d.a, vlook.z);
  c = mix(c, c*vec3(0.62, 0.92, 1.4) + vec3(0.0, 0.02, 0.06)*d.a, vlook.w);
  color = vec4(c, d.a)*va;
}`;

const DOT_VS = `#version 300 es
layout(location=0) in vec4 from;   // x, y, delay, duration
layout(location=1) in vec4 to;     // x, y, arc height, hue
uniform vec3 cam; uniform vec2 view; uniform float progress, size, time, fade, flow;
out float vhue; out float va;
void main(){
  float t = clamp((progress - from.z)/from.w, 0.0, 1.0);
  float e = t*t*(3.0-2.0*t);
  // a stream: the dot goes round its route for as long as the shot is held, and never piles up at the end
  if (flow > 0.5) { t = fract(time*0.2 + from.z*1.82); e = t; }
  vec2 world = mix(from.xy, to.xy, e);
  world.y -= sin(3.14159*e)*to.z;
  world += vec2(sin(time*1.7 + from.z*91.0), cos(time*2.3 + from.x))*1.6*sin(3.14159*e);
  vec2 px = (world - cam.xy)*cam.z + view*0.5;
  gl_Position = vec4(px.x/view.x*2.0-1.0, 1.0-px.y/view.y*2.0, 0.0, 1.0);
  gl_PointSize = size*(0.9 + 0.5*sin(3.14159*e));
  vhue = to.w;
  // they stay where they land and twinkle; those who left the rolls fade as they rise
  float rest = to.w > 1.5 ? 0.0 : 0.92 + 0.22*sin(time*2.1 + from.x*0.7);
  float fly = min(1.0, t*7.0)*(to.w > 1.5 ? 1.0 - t*t : 1.0);
  va = fade*(progress <= from.z ? 0.0 : (t >= 1.0 ? rest : fly));
  if (flow > 0.5) va = fade*smoothstep(0.0, 0.35, progress)*smoothstep(0.0, 0.1, t)*(1.0 - smoothstep(0.82, 1.0, t));
}`;

const DOT_FS = `#version 300 es
precision highp float;
in float vhue; in float va;
out vec4 color;
void main(){
  vec2 p = gl_PointCoord*2.0-1.0;
  float r = dot(p,p);
  if (r > 1.0) discard;
  float a = exp(-r*2.4)*va;
  vec3 warm = vec3(1.0, 0.78, 0.45), cool = vec3(0.48, 0.74, 1.0), grey = vec3(0.7, 0.68, 0.66);
  vec3 c = vhue < 0.5 ? warm : (vhue < 1.5 ? cool : grey);
  color = vec4(c*a*1.3, a*0.55);
}`;

const LENS_VS = `#version 300 es
layout(location=0) in vec2 corner;
out vec2 uv;
void main(){ uv = corner; gl_Position = vec4(corner*2.0-1.0, 0.0, 1.0); }`;

const LENS_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D scene;
uniform float focus, spread, strength, haze;
uniform vec2 px;
out vec4 color;
void main(){
  float away = max(0.0, abs(uv.y - focus) - spread);
  float lod = min(3.2, away*strength*9.0);
  vec3 c = textureLod(scene, uv, lod).rgb;
  if (lod > 0.2) {
    vec2 o = px*pow(2.0, lod)*0.6;
    c = (c + textureLod(scene, uv+o, lod).rgb + textureLod(scene, uv-o, lod).rgb
           + textureLod(scene, uv+vec2(o.x,-o.y), lod).rgb + textureLod(scene, uv+vec2(-o.x,o.y), lod).rgb)/5.0;
  }
  // a little air at the far edge, a vignette at the corners
  c = mix(c, vec3(0.36, 0.33, 0.45), smoothstep(0.62, 1.05, uv.y)*haze);
  vec2 v = uv - 0.5;
  c *= 1.0 - dot(v, v)*0.46;
  color = vec4(c, 1.0);
}`;

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
  const u: Record<string, WebGLUniformLocation | null> = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let k = 0; k < n; k++) {
    const name = gl.getActiveUniform(p, k)!.name;
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

async function bitmap(url: string, premultiply: boolean) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url);
  return createImageBitmap(await res.blob(), { premultiplyAlpha: premultiply ? 'premultiply' : 'none', colorSpaceConversion: 'none' });
}

export async function createCity(canvas: HTMLCanvasElement, base: string) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const meta: Meta = await (await fetch(`${base}meta.json`)).json();

  const sprite = program(gl, SPRITE_VS, SPRITE_FS);
  const dots = program(gl, DOT_VS, DOT_FS);
  const lens = program(gl, LENS_VS, LENS_FS);

  const quad = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);

  const texture = (img: ImageBitmap | null, filter: number, mip = true) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    if (img && mip) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    return t;
  };
  const set = async (name: string) => {
    const [d, g, m] = await Promise.all([
      bitmap(`${base}${name}.avif`, true), bitmap(`${base}${name}-glow.avif`, false), bitmap(`${base}${name}-mask.webp`, false),
    ]);
    return { dark: texture(d, gl.LINEAR), glow: texture(g, gl.LINEAR), mask: texture(m, gl.NEAREST, false), size: [m.width, m.height], pane: name === 'hero' ? 30 : 9 };
  };
  let tiles: Awaited<ReturnType<typeof set>> | null = null;
  let hero: Awaited<ReturnType<typeof set>> | null = null;

  // ---------- blocks ----------
  const [NI, NJ] = meta.grid, margin = meta.margin;
  const schoolAt = new Map<string, { name: string; role: 'closed' | 'receiving' }>();
  for (const [name, [i, j]] of Object.entries(meta.closed)) schoolAt.set(`${i},${j}`, { name, role: 'closed' });
  for (const [name, [i, j]] of Object.entries(meta.receiving)) schoolAt.set(`${i},${j}`, { name, role: 'receiving' });
  const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const blocks: Block[] = [];
  for (let j = -margin; j < NJ + margin; j++) {
    for (let i = -margin; i < NI + margin; i++) {
      const s = schoolAt.get(`${i},${j}`);
      const h = hash(s ? s.name : `${i}:${j}`);
      const use = s ? `s${s.name === 'Altgeld' ? 0 : h % 6}` : meta.plan[`${i},${j}`];
      const kind = meta.kinds.indexOf(use);
      const lit = ({ c0: 0.72, c1: 0.6, l2: 0.85, l0: 0.6, l1: 0.45, r0: 0.3 } as Record<string, number>)[use] ?? 0.16 + (h % 100) / 420;
      blocks.push({
        i, j, kind, use, name: s?.name, role: s?.role ?? 'house', base: s ? 0 : lit,
        x: i * meta.E[0] + j * meta.N[0], y: i * meta.E[1] + j * meta.N[1],
        share: s ? 0 : lit, dim: 0, warm: 0, cool: 0, alpha: 1, lift: 0,
      });
    }
  }
  // far blocks first
  blocks.sort((a, b) => (b.j * 30.74 - b.i * 19.46) - (a.j * 30.74 - a.i * 19.46));
  const byName = new Map(blocks.filter((b) => b.name).map((b) => [`${b.role}:${b.name}`, b]));

  const STRIDE = 13;
  const inst = new Float32Array((blocks.length + 4) * STRIDE);
  const instBuf = gl.createBuffer()!;
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  const attrs: [number, number, number][] = [[1, 4, 0], [2, 4, 4], [3, 4, 8], [4, 1, 12]];
  for (const [loc, size, off] of attrs) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribDivisor(loc, 1);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE * 4, off * 4);
  }
  const [tw, th] = meta.tiles[meta.kinds[0]].size;
  const [ox, oy] = meta.tiles[meta.kinds[0]].origin;
  const [aw, ah] = meta.atlas;
  const uvOf = (k: number): [number, number, number, number] => {
    const c = k % meta.cols, r = Math.floor(k / meta.cols);
    return [(c * (tw + 2 * meta.pad) + meta.pad) / aw, (r * (th + 2 * meta.pad) + meta.pad) / ah, tw / aw, th / ah];
  };
  const put = (n: number, rect: number[], uv: number[], b: Block, alpha: number) => {
    inst.set([...rect, ...uv, b.share, b.dim, b.warm, b.cool, alpha], n * STRIDE);
  };

  // ---------- dots ----------
  const dotBuf = gl.createBuffer()!;
  const dotVao = gl.createVertexArray()!;
  gl.bindVertexArray(dotVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf);
  for (const [loc, off] of [[0, 0], [1, 4]]) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 32, off * 4);
  }
  let dotCount = 0;
  const lensVao = gl.createVertexArray()!;
  gl.bindVertexArray(lensVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // ---------- the frame ----------
  const fb = gl.createFramebuffer()!;
  let target = gl.createTexture()!, W = 0, H = 0;
  function resize(w: number, h: number) {
    if (w === W && h === H) return;
    W = w; H = h;
    canvas.width = w; canvas.height = h;
    gl!.deleteTexture(target);
    target = gl!.createTexture()!;
    gl!.bindTexture(gl!.TEXTURE_2D, target);
    gl!.texStorage2D(gl!.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl!.RGBA8, w, h);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fb);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, target, 0);
  }

  const bind = (unit: number, t: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
  };

  function render(o: { cam: Camera; ratio: number; heroName?: string; heroMix: number; dots: number; dotFade: number; dotSize: number; flow?: boolean; time: number; focus: number; spread: number; blur: number; haze: number; exhibits?: Exhibit[] }) {
    if (!tiles && !hero) return;
    const view = [W, H];
    const cam = { x: o.cam.x, y: o.cam.y, z: o.cam.zoom * o.ratio };
    const halfW = W / 2 / cam.z, halfH = H / 2 / cam.z;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fb);
    gl!.viewport(0, 0, W, H);
    gl!.clearColor(0.071, 0.078, 0.122, 1);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);

    // blocks in view, batched by which texture set they use
    const scale = meta.ppm / meta.heroPpm;
    const heroBlock = o.heroName ? byName.get(o.heroName) : undefined;
    let n = 0, split = -1;
    for (const b of blocks) {
      const x = b.x - ox, y = b.y - oy - b.lift;
      if (b.alpha <= 0.003 || x > cam.x + halfW || x + tw < cam.x - halfW || y > cam.y + halfH || y + th < cam.y - halfH) continue;
      if (b === heroBlock && hero && o.heroMix > 0) {
        if (o.heroMix < 1) put(n++, [x, y, tw, th], uvOf(b.kind), b, b.alpha);
        split = n;
        const [hw, hh] = meta.hero.size, [hx, hy] = meta.hero.origin;
        put(n++, [b.x - hx * scale, b.y - b.lift - hy * scale, hw * scale, hh * scale], [0, 0, 1, 1], b, b.alpha * o.heroMix);
        continue;
      }
      put(n++, [x, y, tw, th], uvOf(b.kind), b, b.alpha);
    }
    const city = n;
    if (hero) {
      const [hw, hh] = meta.hero.size, [hx, hy] = meta.hero.origin;
      for (const e of (o.exhibits ?? []).slice(0, 3)) {
        if (e.alpha <= 0.003) continue;
        const f = scale * e.k;
        put(n++, [e.x - hx * f, e.y - hy * f, hw * f, hh * f], [0, 0, 1, 1], e as unknown as Block, e.alpha);
      }
    }
    gl!.useProgram(sprite.p);
    gl!.uniform3f(sprite.u.cam, cam.x, cam.y, cam.z);
    gl!.uniform2f(sprite.u.view, view[0], view[1]);
    gl!.uniform1i(sprite.u.dark, 0);
    gl!.uniform1i(sprite.u.glow, 1);
    gl!.uniform1i(sprite.u.mask, 2);
    gl!.bindVertexArray(vao);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, instBuf);
    gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, inst, 0, n * STRIDE);
    const draw = (from: number, count: number, s: NonNullable<typeof tiles>) => {
      if (count <= 0) return;
      bind(0, s.dark); bind(1, s.glow); bind(2, s.mask);
      gl!.uniform2f(sprite.u.maskSize, s.size[0], s.size[1]);
      gl!.uniform1f(sprite.u.pane, s.pane);
      for (const [loc, size, off] of attrs) gl!.vertexAttribPointer(loc, size, gl!.FLOAT, false, STRIDE * 4, (from * STRIDE + off) * 4);
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, count);
    };
    if (split < 0) {
      if (tiles) draw(0, city, tiles);
    } else {
      if (tiles) draw(0, split, tiles);
      draw(split, 1, hero!);
      if (tiles) draw(split + 1, city - split - 1, tiles);
    }
    if (hero) draw(city, n - city, hero);

    gl!.disable(gl!.BLEND);
    bind(0, target);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, W, H);
    gl!.useProgram(lens.p);
    gl!.uniform1i(lens.u.scene, 0);
    gl!.uniform1f(lens.u.focus, o.focus);
    gl!.uniform1f(lens.u.spread, o.spread);
    gl!.uniform1f(lens.u.strength, o.blur);
    gl!.uniform1f(lens.u.haze, o.haze);
    gl!.uniform2f(lens.u.px, 1 / W, 1 / H);
    gl!.bindVertexArray(lensVao);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    // the pupils are drawn over the lens: they are the figures, not part of the model
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    if (dotCount && o.dots > 0 && o.dotFade > 0.003) {
      gl!.useProgram(dots.p);
      gl!.uniform3f(dots.u.cam, cam.x, cam.y, cam.z);
      gl!.uniform2f(dots.u.view, view[0], view[1]);
      gl!.uniform1f(dots.u.progress, o.dots);
      gl!.uniform1f(dots.u.size, o.dotSize * o.ratio);
      gl!.uniform1f(dots.u.time, o.time);
      gl!.uniform1f(dots.u.fade, o.dotFade);
      gl!.uniform1f(dots.u.flow, o.flow ? 1 : 0);
      gl!.bindVertexArray(dotVao);
      gl!.drawArrays(gl!.POINTS, 0, dotCount);
    }

    gl!.bindVertexArray(null);
  }

  return {
    meta, blocks, byName,
    size: (): [number, number] => [tw, th],
    async loadHero() { hero = await set('hero'); },
    async loadTiles() { tiles = await set('tiles'); },
    get hasTiles() { return !!tiles; },
    get hasHero() { return !!hero; },
    /** Each dot: start x,y,delay,duration; end x,y,arc,hue. */
    setDots(data: Float32Array) {
      gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      dotCount = data.length / 8;
    },
    resize,
    render,
    lost: () => gl.isContextLost(),
  };
}
export type City = NonNullable<Awaited<ReturnType<typeof createCity>>>;
