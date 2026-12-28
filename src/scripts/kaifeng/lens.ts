/** 4x MSAA offscreen renderbuffer + single-sample resolve + quarter-res golden
 * bloom/halation + subtle DOF + local contact SSAO + GPU storm rain streaks +
 * cinematic vignette. */
import { program } from '../gl';

const quadVert = `#version 300 es
out vec2 uv;
void main(){
  uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(uv * 2. - 1., 0., 1.);
}`;

const thresholdFrag = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D src;
uniform float dusk;
out vec4 pixel;
void main(){
  vec4 c = texture(src, uv);
  vec3 col = c.rgb * c.a;
  float l = max(col.r, max(col.g, col.b));
  float thresh = mix(0.54, 0.44, dusk);
  float soft = smoothstep(thresh, thresh + 0.36, l);
  vec3 over = max(col - vec3(thresh), vec3(0.0)) * (0.45 + 0.55 * soft);
  vec3 tint = mix(vec3(1.12, 0.97, 0.78), vec3(1.30, 0.88, 0.56), dusk);
  pixel = vec4(over * tint, 1.0);
}`;

const blurFrag = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D src;
uniform vec2 stepDir;
out vec4 pixel;
void main(){
  vec3 sum = texture(src, uv).rgb * 0.227027;
  sum += texture(src, uv + stepDir * 1.384615).rgb * 0.316216;
  sum += texture(src, uv - stepDir * 1.384615).rgb * 0.316216;
  sum += texture(src, uv + stepDir * 3.230769).rgb * 0.070270;
  sum += texture(src, uv - stepDir * 3.230769).rgb * 0.070270;
  pixel = vec4(sum, 1.0);
}`;

const resolveFrag = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D scene, zBuffer, bloomTex;
uniform float amount, focus, halation, storm, dusk, clock;
out vec4 pixel;

float hash21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float rainLayer(vec2 st, float scale, float speed, float slant, float t){
  vec2 p = vec2(st.x + st.y * slant, st.y) * vec2(scale, scale * 0.16);
  p.y += t * speed;
  vec2 id = floor(p);
  vec2 gv = fract(p);
  float rnd = hash21(id);
  float xOff = 0.18 + 0.64 * fract(rnd * 17.3);
  float width = 0.035 + 0.02 * fract(rnd * 31.7);
  float line = smoothstep(width, 0.0, abs(gv.x - xOff));
  float tail = smoothstep(0.0, 0.25, gv.y) * (1.0 - smoothstep(0.55, 0.96, gv.y));
  return line * tail * step(0.52, rnd);
}

void main(){
  vec2 px = 1. / vec2(textureSize(scene, 0));
  vec4 base = texture(scene, uv);
  float depth = texture(zBuffer, uv).r;

  if (depth < 0.99999) {
    float range = 0.02 / max(0.0001, 1. - depth);
    float lens = abs(range - 1.06 + 0.10 * (uv.x - 0.5));
    float radius = smoothstep(0.30, 0.72, lens) * amount * min(2.0, 0.00145 / px.x);
    if (focus > 0.) {
      range = 980. / (980. - 979. * depth) / focus;
      radius = smoothstep(0.055, 0.32, abs(range - 0.965)) * min(4.2, 0.0036 / px.x);
    }
    if (radius > 0.16) {
      vec3 sum = base.rgb;
      float weight = 1.;
      for (int j = 0; j < 8; j++) {
        float a = float(j) * 2.4;
        vec2 d = vec2(cos(a), sin(a)) * sqrt((float(j) + 0.5) * 0.1);
        vec4 tap = texture(scene, uv + px * d * radius);
        vec3 c = tap.a < 0.99 ? base.rgb : tap.rgb;
        float w = 1. + dot(c, c) * 0.35;
        sum += w * c;
        weight += w;
      }
      base.rgb = sum / weight;
    }
    float occlusion = 0.;
    if (amount > 0.02) {
      for (int i = 0; i < 6; i++) {
        float a = float(i) * 2.4;
        float z = texture(zBuffer, uv + vec2(cos(a), sin(a)) * px * (1.5 + float(i) * 0.75)).r;
        float dz = (depth - z) * range * (focus > 0. ? focus * 0.017 : 1.);
        occlusion += smoothstep(0.000028, 0.00022, dz) * (1. - smoothstep(0.00030, 0.0011, dz));
      }
    }
    float aoStrength = focus > 0. ? 0.055 : 0.046;
    base.rgb *= 1. - amount * aoStrength * occlusion * (1. - smoothstep(1.28, 1.88, range));
  }

  if (halation > 0.005) {
    vec3 bloom = texture(bloomTex, uv).rgb * halation;
    base.rgb += bloom * base.a;
  }

  // Two parallax layers of diagonal wind-driven GPU rain streaks during peak flood storm
  if (storm > 0.02 && focus == 0.) {
    float r1 = rainLayer(uv, 68., 9.5, 0.24, clock);
    float r2 = rainLayer(uv + vec2(0.37, 0.19), 112., 13.5, 0.22, clock);
    vec3 rainCol = vec3(0.76, 0.84, 0.90);
    base.rgb = mix(base.rgb, rainCol, clamp((r1 * 0.26 + r2 * 0.18) * storm, 0., 0.42));
  }

  // Subtle golden atmospheric sun-bloom in upper horizon during sunset
  if (dusk > 0.02 && focus == 0.) {
    vec2 sunPos = vec2(0.72, 0.80);
    float glow = exp(-5.2 * dot(uv - sunPos, uv - sunPos));
    base.rgb += vec3(0.16, 0.09, 0.03) * glow * dusk;
  }

  // Subtle cinema lens vignette on full-bleed city views
  if (focus == 0.) {
    vec2 v = uv - 0.5;
    base.rgb *= 1. - (0.12 + 0.16 * storm) * dot(v, v) * 2.2;
  }

  pixel = base;
}`;

export function createLens(gl: WebGL2RenderingContext) {
  const resolvePass = program(gl, quadVert, resolveFrag);
  const thresholdPass = program(gl, quadVert, thresholdFrag);
  const blurPass = program(gl, quadVert, blurFrag);

  const maxSamples = Math.min(4, Number(gl.getParameter(gl.MAX_SAMPLES)) || 0);
  const msaaFrame = gl.createFramebuffer()!;
  const msaaColor = gl.createRenderbuffer()!;
  const msaaDepth = gl.createRenderbuffer()!;

  const resolveFrame = gl.createFramebuffer()!;
  const resolveColor = gl.createTexture()!;
  const resolveDepth = gl.createTexture()!;

  const bloomFrames = [gl.createFramebuffer()!, gl.createFramebuffer()!];
  const bloomTex = [gl.createTexture()!, gl.createTexture()!];

  let w = 0;
  let h = 0;
  let bw = 0;
  let bh = 0;

  function allocateTexture(unit: number, tex: WebGLTexture, tw: number, th: number, isDepth: boolean) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      isDepth ? gl.DEPTH_COMPONENT24 : gl.RGBA8,
      tw,
      th,
      0,
      isDepth ? gl.DEPTH_COMPONENT : gl.RGBA,
      isDepth ? gl.UNSIGNED_INT : gl.UNSIGNED_BYTE,
      null,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, isDepth ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, isDepth ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function ensureSize(width: number, height: number) {
    if (w === width && h === height) return;
    w = width;
    h = height;
    bw = Math.max(1, width >> 2);
    bh = Math.max(1, height >> 2);

    gl.bindFramebuffer(gl.FRAMEBUFFER, msaaFrame);
    gl.bindRenderbuffer(gl.RENDERBUFFER, msaaColor);
    if (maxSamples > 1) {
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, maxSamples, gl.RGBA8, w, h);
    } else {
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
    }
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msaaColor);

    gl.bindRenderbuffer(gl.RENDERBUFFER, msaaDepth);
    if (maxSamples > 1) {
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, maxSamples, gl.DEPTH_COMPONENT24, w, h);
    } else {
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    }
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msaaDepth);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw Error('MSAA lens attachments unavailable');
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, resolveFrame);
    allocateTexture(5, resolveColor, w, h, false);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, resolveColor, 0);
    allocateTexture(6, resolveDepth, w, h, true);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, resolveDepth, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw Error('Resolve lens attachments unavailable');
    }

    for (let i = 0; i < 2; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFrames[i]);
      allocateTexture(10 + i, bloomTex[i], bw, bh, false);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomTex[i], 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw Error('Bloom attachments unavailable');
      }
    }
  }

  function capture(width: number, height: number) {
    ensureSize(width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, msaaFrame);
    return msaaFrame;
  }

  function resolve(
    amount: number,
    target: WebGLFramebuffer | null,
    focus = 0,
    halation = 0.28,
    storm = 0,
    dusk = 0,
    clock = 0,
  ) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msaaFrame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolveFrame);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);

    if (target) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, resolveFrame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    }

    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    if (halation > 0.005) {
      gl.viewport(0, 0, bw, bh);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, resolveColor);

      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFrames[0]);
      gl.useProgram(thresholdPass.p);
      gl.uniform1i(thresholdPass.u.src, 5);
      gl.uniform1f(thresholdPass.u.dusk, dusk);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(blurPass.p);
      gl.activeTexture(gl.TEXTURE10);
      gl.bindTexture(gl.TEXTURE_2D, bloomTex[0]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFrames[1]);
      gl.uniform1i(blurPass.u.src, 10);
      gl.uniform2f(blurPass.u.stepDir, 1.35 / bw, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.activeTexture(gl.TEXTURE11);
      gl.bindTexture(gl.TEXTURE_2D, bloomTex[1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFrames[0]);
      gl.uniform1i(blurPass.u.src, 11);
      gl.uniform2f(blurPass.u.stepDir, 0, 1.35 / bh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, resolveColor);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, resolveDepth);
    gl.activeTexture(gl.TEXTURE10);
    gl.bindTexture(gl.TEXTURE_2D, bloomTex[0]);

    gl.useProgram(resolvePass.p);
    gl.uniform1i(resolvePass.u.scene, 5);
    gl.uniform1i(resolvePass.u.zBuffer, 6);
    gl.uniform1i(resolvePass.u.bloomTex, 10);
    gl.uniform1f(resolvePass.u.amount, amount);
    gl.uniform1f(resolvePass.u.focus, focus);
    gl.uniform1f(resolvePass.u.halation, halation);
    gl.uniform1f(resolvePass.u.storm, storm);
    gl.uniform1f(resolvePass.u.dusk, dusk);
    gl.uniform1f(resolvePass.u.clock, clock);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
  }

  return { capture, resolve };
}
