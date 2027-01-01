/**
 * Draws the table of the thinning-money opening: a linen or slate top under one lamp, coins with the relief of their
 * photographs, a paper note and the thousand copper cash it stood for. A coin can be swept by a line behind which it is
 * drawn as its metal: grains of silver and copper in the measured proportion, under the same relief.
 */
import { attributes, bitmap, camera, onScreen, program, type Prog, type V3 } from "../gl";

export interface Shape {
  pts: [number, number][];
  mm: number;
  thick: number;
}
export interface CoinState {
  key: string;
  x: number;
  y: number;
  z: number;
  /** turn about the vertical, radians */
  turn: number;
  /** tip towards or away from the eye, radians */
  tip: number;
  scale: number;
  /** how far the sweep has crossed: 0 all as it looks, 1 all as metal */
  reveal: number;
  silver: number;
  shown: boolean;
}
export interface Frame {
  eye: { x: number; y: number; dist: number; pitch: number; ox: number; oy: number };
  lamp: [number, number];
  /** direction to the light */
  sun: V3;
  coins: CoinState[];
  note: { x: number; y: number; z: number; turn: number; alpha: number } | null;
  cash: { x: number; y: number; left: number; alpha: number } | null;
}
export interface Look {
  table: V3;
  lamp: V3;
  dark: number;
}

const HEAD = `#version 300 es
precision highp float;`;
const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }`;

const TABLE_V = `${HEAD}
in vec2 p; uniform mat4 M; out vec2 w;
void main(){ w=p; gl_Position=M*vec4(p,0.,1.); }`;
const TABLE_F = `${HEAD}
in vec2 w; out vec4 o; uniform vec3 base, warm; uniform vec2 lamp; uniform float dark;
${NOISE}
void main(){
  vec2 d=(w-lamp)*vec2(.78,1.);
  float r=length(d);
  float pool=exp(-r*r/9.);
  float grain=noise(w*31.)*.45+noise(w*7.)*.35+noise(w*113.)*.2;
  float thread=sin(w.x*96.+noise(w*3.)*6.)*sin(w.y*96.+noise(w*3.+7.)*6.);
  vec3 c=base*(.93+.12*grain+mix(.025,.012,dark)*thread);
  c+=warm*pool*mix(.07,.13,dark);
  c*=1.-mix(.16,.55,dark)*smoothstep(1.8,8.5,r);
  c+=(hash(gl_FragCoord.xy)-.5)/180.;
  o=vec4(c,1.);
}`;

const COIN_V = `${HEAD}
in vec3 p; in vec3 n; in vec2 uv; in float kind;
uniform mat4 M, W;
out vec2 vUv; out vec3 vN, vW; out vec2 vL; out float vKind, vH;
void main(){
  vec4 w=W*vec4(p,1.);
  vW=w.xyz; vN=mat3(W)*n; vUv=uv; vL=p.xy; vKind=kind; vH=p.z;
  gl_Position=M*w;
}`;
const COIN_F = `${HEAD}
in vec2 vUv; in vec3 vN, vW; in vec2 vL; in float vKind, vH;
out vec4 o;
uniform sampler2D tex; uniform float reveal, silver, rad, thick, seed, dark; uniform vec3 sun, eye, mean;
${NOISE}
const vec3 AG=vec3(.83,.84,.86), CU=vec3(.74,.42,.25);
/* the two phases of a silver-copper alloy, as grains: x = which grain, y = how near its edge */
vec2 grains(vec2 q){
  vec2 i=floor(q), f=fract(q); float a=8., b=8.; float id=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y); vec2 j=vec2(hash(i+g+seed), hash(i+g+seed+17.1));
    float d=length(g+.12+.76*j-f);
    if(d<a){ b=a; a=d; id=hash(i+g+seed+5.7); } else if(d<b) b=d;
  }
  return vec2(id, b-a);
}
void main(){
  vec4 t=texture(tex, vUv);
  vec2 e=vec2(1.6/384.,0.);
  float hx=dot(texture(tex,vUv+e.xy).rgb-texture(tex,vUv-e.xy).rgb, vec3(.333));
  float hy=dot(texture(tex,vUv+e.yx).rgb-texture(tex,vUv-e.yx).rgb, vec3(.333));
  bool side=vKind>.5;
  vec3 n=normalize(side ? vN : vN+mat3(1.)*vec3(-hx, hy, 0.)*2.6);
  vec3 V=normalize(eye-vW), H=normalize(sun+V);
  float dif=max(dot(n,sun),0.), spec=pow(max(dot(n,H),0.), 38.);
  float lum=dot(t.rgb, vec3(.3,.59,.11));
  float across=vL.x/rad*.5+.5;
  float line=reveal*1.14-.07;
  float inner=step(across,line);
  vec2 g=grains(vL/rad*26.);
  float isAg=step(g.x, silver);
  vec3 metal=mix(CU,AG,isAg)*(.82+.34*hash(vec2(g.x,3.1)))*(.72+.28*smoothstep(0.,.14,g.y));
  vec3 outside, inside;
  if(!side){
    outside=t.rgb*(.7+.52*dif)+vec3(1.,.96,.9)*spec*.2;
    inside=metal*(.42+.72*dif)*(.52+.92*lum)+mix(CU,vec3(1.),isAg)*spec*.42;
  } else {
    float z=vH/thick;
    float skin=max(step(z,.17), step(.83,z));
    outside=mean*(.45+.6*dif)+spec*.18;
    vec3 face=mix(metal, AG*(.9+.1*g.y), skin*step(silver,.9));
    inside=face*(.4+.7*dif)+spec*.2;
  }
  vec3 c=mix(outside, inside, inner);
  float glow=exp(-pow((across-line)/.011,2.))*step(.002,reveal)*step(reveal,.998);
  c+=vec3(1.,.9,.72)*glow*.85;
  c*=mix(1.,.93,dark);
  o=vec4(c,1.);
}`;

const SHADOW_V = `${HEAD}
in vec2 p; uniform mat4 M; uniform vec2 at; uniform float r; out vec2 q;
void main(){ q=p; gl_Position=M*vec4(at+p*r,.001,1.); }`;
const SHADOW_F = `${HEAD}
in vec2 q; out vec4 o; uniform float k;
void main(){ float d=length(q); o=vec4(0.,0.,0., k*(1.-smoothstep(.55,1.,d))); }`;

const NOTE_V = `${HEAD}
in vec2 p; uniform mat4 M, W; out vec2 uv; out float lift;
void main(){
  uv=vec2(p.x+.5, .5-p.y);
  float z=.035*sin((p.x+.5)*3.14159)*sin((p.y+.5)*2.3)+.012*sin(p.y*21.);
  lift=cos((p.x+.5)*3.14159);
  gl_Position=M*W*vec4(p.x, p.y, z, 1.);
}`;
const NOTE_F = `${HEAD}
in vec2 uv; in float lift; out vec4 o; uniform sampler2D tex; uniform float alpha, dark;
void main(){
  vec3 c=texture(tex,uv).rgb*(1.+.09*lift)*mix(1.03,.86,dark);
  o=vec4(c,alpha);
}`;

const CASH_V = `${HEAD}
in vec2 p; in vec4 i;
uniform mat4 M; uniform vec2 at; uniform float left; out vec2 q; out float fade; out float shade; out float part;
${NOISE}
void main(){
  // a coin falls once the count drops below it, and is gone by the time it has dropped a third further
  float k=clamp((i.w+1.-max(left,1.))/(left*.45+1.3), 0., 1.);
  part=clamp(left-i.w, 0., 1.);
  vec3 c=vec3(at.x+i.x+(hash(vec2(i.w,2.))-.5)*1.1*k, at.y+i.y-k*(1.1+1.3*hash(vec2(i.w,4.))), .012+.25*k*hash(vec2(i.w,6.)));
  float a=(hash(vec2(i.w,9.))-.5)*(.5+5.*k);
  mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
  q=R*p; shade=hash(vec2(i.w,5.)); fade=1.-smoothstep(.15,.95,k);
  gl_Position=M*vec4(c+vec3(p*.0362,0.),1.);
}`;
const CASH_F = `${HEAD}
in vec2 q; in float fade, shade, part; out vec4 o; uniform float alpha, dark;
void main(){
  float d=length(q), sq=max(abs(q.x),abs(q.y));
  float aa=fwidth(d)*.9;
  float a=(1.-smoothstep(1.-aa,1.+aa,d))*smoothstep(.3-aa,.3+aa,sq);
  if(a<.02) discard;
  // less than one coin is drawn as part of one
  if(part>0. && part<1. && q.x>part*2.-1.) discard;
  float rim=smoothstep(.7,.82,d)+1.-smoothstep(.34,.46,sq);
  vec3 c=mix(vec3(.45,.31,.17), vec3(.63,.47,.26), shade);
  c*=.8+.34*rim-.14*(q.x-q.y)*.5;
  c*=mix(1.,.9,dark);
  o=vec4(c, a*alpha*fade);
}`;

type Mesh = { vao: WebGLVertexArrayObject; n: number };
interface Coin {
  mesh: Mesh;
  tex: WebGLTexture;
  rad: number;
  thick: number;
  mean: V3;
}

/** column-major model matrix: move * turn about z * tip about x * scale */
function model(x: number, y: number, z: number, turn: number, tip: number, s: number) {
  const c = Math.cos(turn), n = Math.sin(turn), ct = Math.cos(tip), st = Math.sin(tip);
  return new Float32Array([c * s, n * s, 0, 0, -n * ct * s, c * ct * s, st * s, 0, n * st * s, -c * st * s, ct * s, 0, x, y, z, 1]);
}

export class View {
  gl: WebGL2RenderingContext;
  private P: Record<"table" | "coin" | "shadow" | "note" | "cash", Prog>;
  private quad!: Mesh;
  private sheet!: Mesh;
  private shadowQ!: Mesh;
  private cashM!: Mesh;
  private coins = new Map<string, Coin>();
  private note: WebGLTexture | null = null;
  private M = new Float32Array(16);
  private eyeAt: V3 = [0, 0, 8];
  W = 1;
  H = 1;
  noteSize: [number, number] = [1.9, 3.08];
  onload: () => void = () => {};

  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.P = {
      table: program(gl, TABLE_V, TABLE_F),
      coin: program(gl, COIN_V, COIN_F),
      shadow: program(gl, SHADOW_V, SHADOW_F),
      note: program(gl, NOTE_V, NOTE_F),
      cash: program(gl, CASH_V, CASH_F),
    };
    this.build();
  }
  static make(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return null;
    return new View(gl);
  }

  private mesh(p: Prog, data: Float32Array, layout: [string, number][], index?: Uint16Array): Mesh {
    const gl = this.gl, vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    attributes(gl, p, layout);
    let n = data.length / layout.reduce((s, [, k]) => s + k, 0);
    if (index) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
      n = index.length;
    }
    gl.bindVertexArray(null);
    return { vao, n };
  }
  private build() {
    const gl = this.gl;
    this.quad = this.mesh(this.P.table, new Float32Array([-40, -40, 40, -40, -40, 40, -40, 40, 40, -40, 40, 40]), [["p", 2]]);
    this.shadowQ = this.mesh(this.P.shadow, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), [["p", 2]]);
    const nx = 14, ny = 22, v: number[] = [], ix: number[] = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx - 0.5, j / ny - 0.5);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      ix.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
    }
    this.sheet = this.mesh(this.P.note, new Float32Array(v), [["p", 2]], new Uint16Array(ix));
    // the thousand cash of one string, laid out 25 by 40 over the same ground as the note
    const inst: number[] = [];
    for (let k = 0; k < 1000; k++) inst.push((k % 25) * 0.077, -Math.floor(k / 25) * 0.077, 0, k);
    const p = this.P.cash, vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    attributes(gl, p, [["p", 2]]);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW);
    attributes(gl, p, [["i", 4]], 1);
    gl.bindVertexArray(null);
    this.cashM = { vao, n: 1000 };
  }

  private texture(img: ImageBitmap) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }

  /** a coin: its face as a fan, a narrow bevel, and its edge */
  async coin(key: string, shape: Shape, url: string) {
    const img = await bitmap(url);
    const c = document.createElement("canvas");
    c.width = c.height = 24;
    const x = c.getContext("2d")!;
    x.drawImage(img, 0, 0, 24, 24);
    const px = x.getImageData(0, 0, 24, 24).data, sum = [0, 0, 0];
    let weight = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) (weight++, sum.forEach((_, k) => (sum[k] += px[i + k])));
    const mean = sum.map((s) => (s / Math.max(1, weight) / 255) * 0.92) as V3;

    const rad = shape.mm / 20.5, thick = (shape.thick / 20.5) * 2 * rad * 1.25, n = shape.pts.length;
    const at = shape.pts.map(([u, v]) => [(u - 0.5) * 2 * rad, (0.5 - v) * 2 * rad]);
    const cx = at.reduce((s, q) => s + q[0], 0) / n, cy = at.reduce((s, q) => s + q[1], 0) / n;
    const data: number[] = [];
    const put = (q: number[], z: number, nrm: V3, uv: number[], kind: number) => data.push(q[0], q[1], z, ...nrm, uv[0], uv[1], kind);
    const inner = at.map(([a, b]) => [cx + (a - cx) * 0.965, cy + (b - cy) * 0.965]);
    const uvOf = (q: number[]) => [q[0] / (2 * rad) + 0.5, 0.5 - q[1] / (2 * rad)];
    const out = (i: number) => {
      const a = at[(i + n - 1) % n], b = at[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
      // the outline runs clockwise or not; the normal is turned to point away from the centre
      let nx = ty / l, ny = -tx / l;
      if (nx * (at[i][0] - cx) + ny * (at[i][1] - cy) < 0) (nx = -nx), (ny = -ny);
      return [nx, ny];
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ni = out(i), nj = out(j);
      // face
      for (const q of [[cx, cy], inner[i], inner[j]]) put(q, thick, [0, 0, 1], uvOf(q), 0);
      // bevel from the face down to the edge
      const bz = thick * 0.82;
      const bev = (k: number[]): V3 => [k[0] * 0.62, k[1] * 0.62, 0.78];
      const tri: [number[], number, V3][] = [[inner[i], thick, [0, 0, 1]], [at[i], bz, bev(ni)], [at[j], bz, bev(nj)], [inner[i], thick, [0, 0, 1]], [at[j], bz, bev(nj)], [inner[j], thick, [0, 0, 1]]];
      for (const [q, z, m] of tri) put(q, z, m, uvOf([cx + (q[0] - cx) * 0.985, cy + (q[1] - cy) * 0.985]), 0);
      // edge
      const wall: [number[], number, number[]][] = [[at[i], bz, ni], [at[i], 0, ni], [at[j], 0, nj], [at[i], bz, ni], [at[j], 0, nj], [at[j], bz, nj]];
      for (const [q, z, m] of wall) put(q, z, [m[0], m[1], 0], uvOf(q), 1);
    }
    const mesh = this.mesh(this.P.coin, new Float32Array(data), [["p", 3], ["n", 3], ["uv", 2], ["kind", 1]]);
    this.coins.set(key, { mesh, tex: this.texture(img), rad, thick, mean });
    this.onload();
  }
  async paper(url: string) {
    this.note = this.texture(await bitmap(url));
    this.onload();
  }
  has(key: string) {
    return this.coins.has(key);
  }

  size(w: number, h: number, dpr: number) {
    const c = this.gl.canvas as HTMLCanvasElement;
    this.W = w;
    this.H = h;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    this.gl.viewport(0, 0, c.width, c.height);
  }

  /** where a point of the world falls on the stage, in CSS pixels */
  screen(x: number, y: number, z = 0) {
    return onScreen(this.M, [x, y, z], this.W, this.H);
  }

  draw(f: Frame, look: Look) {
    const gl = this.gl, e = f.eye, FOV = 0.6;
    const eye: V3 = [e.x, e.y - e.dist * Math.sin(e.pitch), e.dist * Math.cos(e.pitch)];
    this.eyeAt = eye;
    this.M = camera(eye, [e.x, e.y, 0], FOV, this.W / this.H, e.ox, e.oy, 0.1, 200) as Float32Array<ArrayBuffer>;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.clearColor(...look.table, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    let p = this.P.table;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u.M, false, this.M);
    gl.uniform3fv(p.u.base, look.table);
    gl.uniform3fv(p.u.warm, look.lamp);
    gl.uniform2fv(p.u.lamp, f.lamp);
    gl.uniform1f(p.u.dark, look.dark);
    gl.bindVertexArray(this.quad.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // shadows lie on the table under what stands above it
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    p = this.P.shadow;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u.M, false, this.M);
    gl.bindVertexArray(this.shadowQ.vao);
    const soft = (x: number, y: number, r: number, k: number) => {
      gl.uniform2f(p.u.at, x, y);
      gl.uniform1f(p.u.r, r);
      gl.uniform1f(p.u.k, k);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    const lean = 0.12 / Math.max(0.3, f.sun[2]);
    for (const s of f.coins) {
      const c = this.coins.get(s.key);
      if (!c || !s.shown) continue;
      const r = c.rad * s.scale * (1.2 + s.z * 0.2), k = (look.dark ? 0.55 : 0.3) / (1 + s.z * 0.8);
      soft(s.x - f.sun[0] * (lean + s.z * 0.3), s.y - f.sun[1] * (lean + s.z * 0.3), r, k);
    }
    if (f.note && this.note) {
      const n = f.note;
      soft(n.x + 0.05, n.y - 0.08, 1.9, ((look.dark ? 0.42 : 0.2) * n.alpha) / (1 + n.z));
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    p = this.P.coin;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u.M, false, this.M);
    gl.uniform3fv(p.u.sun, f.sun);
    gl.uniform3fv(p.u.eye, this.eyeAt);
    gl.uniform1f(p.u.dark, look.dark);
    gl.uniform1i(p.u.tex, 0);
    f.coins.forEach((s, k) => {
      const c = this.coins.get(s.key);
      if (!c || !s.shown) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, c.tex);
      gl.uniformMatrix4fv(p.u.W, false, model(s.x, s.y, s.z, s.turn, s.tip, s.scale));
      gl.uniform1f(p.u.reveal, s.reveal);
      gl.uniform1f(p.u.silver, s.silver);
      gl.uniform1f(p.u.rad, c.rad);
      gl.uniform1f(p.u.thick, c.thick);
      gl.uniform1f(p.u.seed, k * 13.7);
      gl.uniform3fv(p.u.mean, c.mean);
      gl.bindVertexArray(c.mesh.vao);
      gl.drawArrays(gl.TRIANGLES, 0, c.mesh.n);
    });

    gl.enable(gl.BLEND);
    if (f.note && this.note && f.note.alpha > 0.004) {
      const n = f.note;
      p = this.P.note;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.M, false, this.M);
      const W = model(n.x, n.y, n.z + 0.02, n.turn, 0, 1);
      W[0] *= this.noteSize[0];
      W[1] *= this.noteSize[0];
      W[4] *= this.noteSize[1];
      W[5] *= this.noteSize[1];
      gl.uniformMatrix4fv(p.u.W, false, W);
      gl.uniform1f(p.u.alpha, n.alpha);
      gl.uniform1f(p.u.dark, look.dark);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.note);
      gl.uniform1i(p.u.tex, 0);
      gl.bindVertexArray(this.sheet.vao);
      gl.drawElements(gl.TRIANGLES, this.sheet.n, gl.UNSIGNED_SHORT, 0);
    }
    if (f.cash && f.cash.alpha > 0.004) {
      p = this.P.cash;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.M, false, this.M);
      gl.uniform2f(p.u.at, f.cash.x, f.cash.y);
      gl.uniform1f(p.u.left, f.cash.left);
      gl.uniform1f(p.u.alpha, f.cash.alpha);
      gl.uniform1f(p.u.dark, look.dark);
      gl.bindVertexArray(this.cashM.vao);
      gl.depthMask(false);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.cashM.n);
      gl.depthMask(true);
    }
    gl.bindVertexArray(null);
  }
}
