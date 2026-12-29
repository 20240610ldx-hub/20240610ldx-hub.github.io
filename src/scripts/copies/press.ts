/**
 * A photocopier in WebGL2. A sheet of type is copied as a machine would copy it: the optics soften
 * it, the drum keeps what is dark enough and drops the rest, the toner is thin in places, the feed
 * is a little crooked, and dust on the glass stays on every copy after. Then the copy is copied.
 * Nothing is drawn "old": a word that is five generations old has been through this five times,
 * and a word typed in later has been through it only as often as the sheets since.
 */
import { SHEETS, SLOTS, trace, type Slot } from "../../data/forms/copies";
import type { Lang } from "../../i18n/ui";
import { ahead, program, type Prog } from "../gl";

/** a sheet's own units: A4, a thousand wide */
export const W = 1000, H = 1414;
const LEFT = 92, RIGHT = 88, TOP = 118;

export interface Run {
  t: string;
  x: number;
  y: number;
  w: number;
  size: number;
  slot: Slot;
  born: number;
}

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p; gl_Position = vec4(p*2.-1., 0., 1.); }`;
const NOISE = `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.5+noise(p*2.03+7.1)*.27+noise(p*4.1+3.7)*.15+noise(p*8.3)*.08; }`;
/** one pass through the machine */
const COPY = `#version 300 es
precision highp float; precision highp int;
in vec2 v; out vec4 o;
uniform sampler2D was, typed; uniform float seed, drift; uniform vec2 px;
const vec2 A4 = vec2(${W}., ${H}.);
${NOISE}
float at(vec2 u){ return max(texture(was, u).r, texture(typed, u).r); }
void main(){
  vec2 q = (v-.5)*A4;
  // the feed: a little turned, a little large, never quite straight on its way through
  float a = drift*(hash(vec2(seed,1.))-.5)*.0085, c = cos(a), s = sin(a);
  vec2 f = mat2(c,-s,s,c)*q*(1.-drift*.0016);
  f += drift*(vec2(hash(vec2(seed,2.)),hash(vec2(seed,3.)))-.5)*7.;
  f.x += drift*(noise(vec2(q.y*.006,seed*3.1))-.5)*2.6;
  vec2 u = f/A4+.5;
  vec2 e = px*1.05;
  float k = at(u)*.28 + (at(u+vec2(e.x,0))+at(u-vec2(e.x,0))+at(u+vec2(0,e.y))+at(u-vec2(0,e.y)))*.125
    + (at(u+e)+at(u-e)+at(u+vec2(e.x,-e.y))+at(u+vec2(-e.x,e.y)))*.055;
  // past the edge of the sheet the machine sees the dark under its lid
  vec2 d = abs(f)-A4*.5; float out_ = max(d.x,d.y);
  k = max(k, smoothstep(-1.5,1.5,out_)*.95);
  // toner: grain everywhere, and patches where the drum was starved
  float fine = noise(q*.62+seed*31.)*.6+hash(floor(q*.9)+seed*17.)*.4;
  float thin = smoothstep(.52,.80,fbm(q*vec2(.0052,.0034)+seed*5.3));
  float streak = smoothstep(.80,.97,noise(vec2(q.x*.055,seed*9.)))*.5*smoothstep(.35,.7,noise(vec2(q.y*.004,seed*2.)));
  float t = k*(1.-.22*thin-.26*streak) + (fine-.5)*.30;
  float r = smoothstep(.36,.62,t);
  r = mix(k, r, .84);
  // dust on the glass, a hair now and then, and the drum's own gray
  vec2 cell = floor(q/52.); vec2 h2 = vec2(hash(cell+seed*3.),hash(cell+seed*7.));
  float rad = mix(.7,2.7,pow(hash(cell+seed*11.),5.));
  r = max(r, step(h2.x*h2.y,.035)*(1.-smoothstep(rad-.7,rad+.7,length(q-(cell+.2+.6*vec2(hash(cell+seed),hash(cell+seed*2.)))*52.)))*.95);
  r = max(r, step(.99935,hash(floor(q/1.9)+seed*13.))*.8);
  float line = hash(vec2(seed,8.))*.8-.4;
  r = max(r, (1.-smoothstep(.4,1.5,abs(q.x-line*A4.x)))*smoothstep(.62,.72,noise(vec2(q.y*.013,seed)))*.55);
  o = vec4(r,0,0,1);
}`;
/** a sheet on the stage: shadow, paper, one or two inks, highlighter, and the lamp under it */
const SHEET_V = `#version 300 es
in vec2 p; out vec2 v; uniform vec4 box; uniform vec2 view; uniform float turn, grow;
void main(){ vec2 q = mix(vec2(-grow),vec2(1.+grow),p); v = q; vec2 d = (q-.5)*box.zw; float c=cos(turn),s=sin(turn);
  vec2 w = box.xy + vec2(d.x*c-d.y*s, d.x*s+d.y*c); gl_Position = vec4(w.x/view.x*2.-1., 1.-w.y/view.y*2., 0., 1.); }`;
const SHEET_F = `#version 300 es
precision highp float; precision highp int;
in vec2 v; out vec4 o;
uniform sampler2D a, b, mark; uniform vec3 paper, inkA, inkB, pen; uniform float two, marked, cut, lamp, alpha, dim, seedP; uniform vec2 offB; uniform vec4 box; uniform float soft;
${NOISE}
void main(){
  if (soft > 0.) { // its shadow
    vec2 d = abs(v-.5)*box.zw - box.zw*.5; float l = length(max(d,0.))+min(max(d.x,d.y),0.);
    float s = 1.-smoothstep(-soft*.35,soft,l); o = vec4(0.,0.,0.,s*s*alpha); return;
  }
  if (v.x<0.||v.x>1.||v.y<0.||v.y>1.||v.x>cut) discard;
  vec2 q = v*vec2(${W}.,${H}.);
  float fibre = fbm(q*vec2(.05,.03)+seedP)-.5;
  vec3 c = paper*(1.+fibre*.035);
  float ka = texture(a,v).r;
  float m = texture(mark,v).r;
  float wipe = smoothstep(0.,.05,marked*1.12-v.x-(hash(vec2(floor(v.y*18.),seedP))-.5)*.04);
  c = mix(c, c*pen, m*wipe);
  if (two > 0.) {
    vec2 w = v-offB; float kb = (w.x<0.||w.x>1.||w.y<0.||w.y>1.) ? 0. : texture(b,w).r;
    c *= mix(vec3(1.),inkA,ka*.96); c *= mix(vec3(1.),inkB,kb*.96*two);
  } else c = mix(c, inkA*(.92+.16*noise(q*.4)), ka*.95);
  c *= dim;
  c += lamp*vec3(.9,1.,.86);
  o = vec4(c,1.)*alpha;
}`;
/** the lamp: a tube of light from edge to edge of the glass */
const LAMP_F = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float power; uniform vec4 box;
void main(){ float x=(v.x-.5)*box.z; float y=abs(v.y-.5)*2.;
  float e = 1.-smoothstep(.965,1.,y);
  float core = exp(-x*x/38.), glow = exp(-abs(x)/46.)*.42+exp(-abs(x)/150.)*.16;
  vec3 c = vec3(1.,1.,.96)*core+vec3(.80,1.,.78)*glow; o = vec4(c*power*e,0.); }`;

const KINSOKU = /[，。；：、！？）》”’』」·,.;:!?)\]]/u;

export class Press {
  readonly gl: WebGL2RenderingContext;
  private copy: Prog;
  private sheet: Prog;
  private lamp: Prog;
  private quad: WebGLVertexArrayObject[] = [];
  private tw = 0;
  private th = 0;
  private blank!: WebGLTexture;
  runs: Run[][] = [];
  private vw = 1;
  private vh = 1;
  private sheets = new Map<string, WebGLTexture>();
  private marks = new Map<string, WebGLTexture>();
  private family = "serif";

  /** has its shaders built while the page goes on; then it can be made at once */
  static warm(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    return gl ? ahead(gl, [[VERT, COPY, ["p"]], [SHEET_V, SHEET_F, ["p"]], [SHEET_V, LAMP_F, ["p"]]]) : undefined;
  }
  constructor(private canvas: HTMLCanvasElement, private lang: Lang) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.copy = program(gl, VERT, COPY, ["p"]);
    this.sheet = program(gl, SHEET_V, SHEET_F, ["p"]);
    this.lamp = program(gl, SHEET_V, LAMP_F, ["p"]);
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.quad = [vao];
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }

  /** the page's own serif, loaded before anything is set in it */
  async ready(family: string) {
    this.family = `${this.lang === "zh" ? '"Noto Serif SC", ' : ""}${family}`;
    const text = SHEETS.flatMap((s) => SLOTS.map((k) => s.say[k][this.lang])).join("");
    await Promise.race([Promise.all([document.fonts.load(this.font(60), text), document.fonts.load(this.font(60), "3.5")]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
    this.layout();
  }
  private get weight() {
    return this.lang === "zh" ? 700 : 600;
  }
  private font(size: number) {
    return `${this.weight} ${size}px ${this.family}`;
  }

  /** sheets are set at the size they are shown at, in steps, so that a resize seldom copies again */
  size(vw: number, vh: number, dpr: number, sheetW: number) {
    const { gl, canvas } = this;
    const w = Math.round(vw * dpr), h = Math.round(vh * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    [this.vw, this.vh] = [vw, vh];
    const want = Math.min(1500, Math.max(640, Math.ceil((sheetW * dpr) / 160) * 160));
    if (want === this.tw) return;
    this.tw = want;
    this.th = Math.round((want * H) / W);
    for (const t of [...this.sheets.values(), ...this.marks.values()]) gl.deleteTexture(t);
    this.sheets.clear();
    this.marks.clear();
    this.blank ??= this.texture(1, 1, new Uint8Array([0]));
  }

  // ---------------------------------------------------------------- setting the type
  private layout() {
    const c = document.createElement("canvas").getContext("2d")!;
    const zh = this.lang === "zh";
    const big = zh ? 63 : 61, small = zh ? 27 : 26, lead = zh ? 1.42 : 1.2;
    const words = trace(this.lang);
    const wide = W - LEFT - RIGHT;
    /** a line's words, broken where the measure ends: Chinese between any two signs, English between words */
    const set = (slot: Slot, g: number): { runs: Run[]; lines: number } => {
      const size = slot === "note" ? small : big, step = size * (slot === "note" ? (zh ? 1.5 : 1.36) : lead);
      c.font = this.font(size);
      const runs: Run[] = [];
      let x = 0, line = 0;
      let last = "";
      for (const w of words[g][slot]) {
        // a little air where Chinese meets Latin
        if (zh && last && x > 0 && /[A-Za-z0-9.] ?$/.test(last) !== /^[A-Za-z0-9]/.test(w.t)) x += size * (/ $/.test(last) ? 0 : 0.2) * (KINSOKU.test(w.t[0]) ? 0 : 1);
        last = w.t;
        // what every telling says of the point keeps a line to itself, so that it falls on itself in the overlay
        if (zh && slot === "slip" && w === words[g][slot][1]) [x, line] = [0, line + 1];
        const units = zh ? w.t.match(/[A-Za-z0-9.]+ ?(?:年(?!代)|毫克|倍)?|[^A-Za-z0-9]/gu)! : w.t.match(/\S+\s*/g)!;
        let t = "", from = x;
        const flush = () => {
          if (t) runs.push({ t, x: LEFT + from, y: line * step, w: c.measureText(t.trimEnd()).width, size, slot, born: w.born });
          t = "";
        };
        for (const u of units) {
          const width = c.measureText(u.trimEnd()).width;
          if (x + width > wide + (zh && KINSOKU.test(u) ? size * 1.05 : 0) && x > 0) {
            flush();
            line++;
            x = from = 0;
          }
          t += u;
          x = from + c.measureText(t).width;
        }
        flush();
      }
      return { runs, lines: runs.length ? line + 1 : 0 };
    };
    const all = SHEETS.map((_, g) => SLOTS.map((s) => set(s, g)));
    const most = SLOTS.map((_, k) => Math.max(...all.map((r) => r[k].lines)));
    let y = TOP + big;
    const tops = SLOTS.map((s, k) => {
      const top = y;
      if (s === "note") return H - 74 - (most[k] - 1) * small * (zh ? 1.5 : 1.36);
      y += most[k] * big * lead + (zh ? 6 : 10);
      return top;
    });
    this.runs = all.map((r) => r.flatMap((l, k) => l.runs.map((q) => ({ ...q, y: q.y + tops[k] }))));
    this.rule = tops[SLOTS.length - 1] - small * 1.7;
  }
  private rule = 1200;

  private texture(w: number, h: number, data: Uint8Array | null | HTMLCanvasElement) {
    const { gl } = this;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (data instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  private page(draw: (c: CanvasRenderingContext2D) => void) {
    const cv = document.createElement("canvas");
    [cv.width, cv.height] = [this.tw, this.th];
    const c = cv.getContext("2d")!;
    c.fillStyle = "#000";
    c.fillRect(0, 0, cv.width, cv.height);
    c.scale(this.tw / W, this.tw / W);
    c.fillStyle = c.strokeStyle = "#fff";
    draw(c);
    return this.texture(this.tw, this.th, cv);
  }
  /** what is typed on sheet g in generation b: the words new then, and the edges of the slip they came on */
  private typed(g: number, b: number) {
    return this.page((c) => {
      if (b === 0) c.fillRect(LEFT, this.rule, 210, 2.4);
      for (const [i, r] of this.runs[g].entries()) {
        if (r.born !== b) continue;
        c.save();
        const e = b === 0 ? 0 : 1;
        c.translate(r.x, r.y + e * wob(i, b) * 3.2);
        c.rotate(e * wob(b, i + 5) * 0.006);
        c.font = this.font(r.size);
        c.fillText(r.t, 0, 0);
        if (e) {
          // a slip was pasted in: its edges catch the light and copy as a broken hairline
          c.lineWidth = 1.5;
          c.globalAlpha = 0.62;
          const h = r.size * 1.16;
          c.strokeRect(-7 + wob(i, 3) * 2, -r.size * 0.92, r.w + 14, h);
        }
        c.restore();
      }
    });
  }
  /** the first page: the two numbers the story turns on, nothing else */
  private poster() {
    return this.page((c) => {
      const size = 660;
      c.font = this.font(size);
      c.textAlign = "center";
      c.fillText("3.5", W / 2, 610);
      c.fillText("35", W / 2, 1200);
    });
  }

  // ---------------------------------------------------------------- copying
  /** sheet g (or the poster), copied as often as it has been in life; `straight` keeps every pass in register */
  get(g: number | "poster", straight = false): WebGLTexture {
    const key = `${g}${straight ? "s" : ""}`;
    const had = this.sheets.get(key);
    if (had) return had;
    const { gl } = this;
    const passes = g === "poster" ? 7 : g + 1;
    const fb = gl.createFramebuffer();
    let was = this.blank;
    gl.bindVertexArray(this.quad[0]);
    gl.disable(gl.BLEND);
    for (let i = 0; i < passes; i++) {
      const typed = g === "poster" ? (i === 0 ? this.poster() : this.blank) : this.typed(g, i);
      const to = this.texture(this.tw, this.th, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0);
      gl.viewport(0, 0, this.tw, this.th);
      gl.useProgram(this.copy.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, was);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, typed);
      gl.uniform1i(this.copy.u.was, 0);
      gl.uniform1i(this.copy.u.typed, 1);
      // the same machine at every step: pass i leaves the same dust on every sheet that has been through it
      gl.uniform1f(this.copy.u.seed, 1.37 + i * 2.11);
      gl.uniform1f(this.copy.u.drift, straight ? 0 : 1);
      gl.uniform2f(this.copy.u.px, 1 / W, 1 / H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (was !== this.blank) gl.deleteTexture(was);
      if (typed !== this.blank) gl.deleteTexture(typed);
      was = to;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.bindTexture(gl.TEXTURE_2D, was);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.sheets.set(key, was);
    return was;
  }
  /** the reader's highlighter over what is new on sheet g; on the poster, over the point */
  private pen(g: number | "poster") {
    const key = `${g}`;
    let t = this.marks.get(key);
    if (!t) {
      t = this.page((c) => {
        const swipe = (x: number, y: number, w: number, h: number, s: number) => {
          c.beginPath();
          c.moveTo(x - 6 + wob(s, 1) * 5, y + wob(s, 2) * 4);
          c.lineTo(x + w * 0.5, y + wob(s, 3) * 5);
          c.lineTo(x + w + 5 + wob(s, 4) * 4, y + wob(s, 5) * 4);
          c.lineTo(x + w + 4 + wob(s, 6) * 4, y + h + wob(s, 7) * 4);
          c.lineTo(x + w * 0.4, y + h + wob(s, 8) * 5);
          c.lineTo(x - 5 + wob(s, 9) * 5, y + h + wob(s, 10) * 4);
          c.fill();
        };
        if (g === "poster") {
          c.font = this.font(660);
          const w3 = c.measureText("3").width, wd = c.measureText(".").width, w = c.measureText("3.5").width;
          c.beginPath();
          c.ellipse(W / 2 - w / 2 + w3 + wd / 2, 565, 112, 104, -0.2, 0, Math.PI * 2);
          c.fill();
        } else if (g > 0) for (const [i, r] of this.runs[g].entries()) if (r.born === g) swipe(r.x, r.y - r.size * 0.86, r.w, r.size * 1.06, i + g * 7);
      });
      this.marks.set(key, t);
    }
    return t;
  }

  // ---------------------------------------------------------------- the stage
  begin() {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.quad[0]);
  }
  put(o: Put) {
    const { gl, sheet: { p, u } } = this;
    const a = this.get(o.g, o.straight), b = o.over === undefined ? this.blank : this.get(o.over, true), mark = this.pen(o.g);
    gl.bindVertexArray(this.quad[0]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.enable(gl.BLEND);
    gl.useProgram(p);
    [a, b, mark].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.uniform1i(u.a, 0);
    gl.uniform1i(u.b, 1);
    gl.uniform1i(u.mark, 2);
    gl.uniform2f(u.view, this.vw, this.vh);
    gl.uniform4f(u.box, o.x, o.y, o.w, (o.w * H) / W);
    gl.uniform1f(u.turn, o.turn ?? 0);
    gl.uniform1f(u.alpha, 1);
    const sh = o.shadow ?? 0;
    if (sh > 0) {
      const soft = o.w * 0.045;
      gl.uniform4f(u.box, o.x + soft * 0.25, o.y + soft * 0.4, o.w, (o.w * H) / W);
      gl.uniform1f(u.grow, 0.08);
      gl.uniform1f(u.soft, soft);
      gl.uniform1f(u.alpha, sh);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.uniform4f(u.box, o.x, o.y, o.w, (o.w * H) / W);
    }
    gl.uniform1f(u.alpha, o.alpha ?? 1);
    gl.uniform1f(u.grow, 0);
    gl.uniform1f(u.soft, 0);
    gl.uniform3fv(u.paper, o.paper);
    gl.uniform3fv(u.inkA, o.ink);
    gl.uniform3fv(u.inkB, o.ink2 ?? [0, 0, 0]);
    gl.uniform3fv(u.pen, o.pen ?? [1, 1, 1]);
    gl.uniform1f(u.two, o.over === undefined ? 0 : (o.two ?? 1));
    gl.uniform2f(u.offB, o.off?.[0] ?? 0, o.off?.[1] ?? 0);
    gl.uniform1f(u.marked, o.marked ?? 0);
    gl.uniform1f(u.cut, o.cut ?? 2);
    gl.uniform1f(u.dim, o.dim ?? 1);
    gl.uniform1f(u.lamp, o.lamp ?? 0);
    gl.uniform1f(u.seedP, typeof o.g === "number" ? o.g * 3.7 : 1.9);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** the lamp at x, as tall as the glass */
  shine(x: number, y: number, h: number, power: number, turn = 0) {
    const { gl, lamp: { p, u } } = this;
    gl.useProgram(p);
    gl.bindVertexArray(this.quad[0]);
    gl.uniform2f(u.view, this.vw, this.vh);
    gl.uniform4f(u.box, x, y, 700, h);
    gl.uniform1f(u.turn, turn);
    gl.uniform1f(u.grow, 0);
    gl.uniform1f(u.power, power);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
type RGB = [number, number, number];
export interface Put {
  g: number | "poster";
  /** centre and width, in CSS pixels */
  x: number;
  y: number;
  w: number;
  turn?: number;
  paper: RGB;
  ink: RGB;
  /** a second sheet laid over it, in an ink of its own, moved by `off` (shares of the sheet) */
  over?: number;
  ink2?: RGB;
  two?: number;
  off?: [number, number];
  straight?: boolean;
  /** the highlighter's colour, and how far it has gone */
  pen?: RGB;
  marked?: number;
  /** drawn only left of here (0..1) */
  cut?: number;
  lamp?: number;
  dim?: number;
  alpha?: number;
  shadow?: number;
}
/** a fixed small unevenness, -1..1 */
export const wob = (i: number, k: number) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};
