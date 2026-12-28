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
  float thresh = mix(0.76, 0.66, dusk);
  float soft = smoothstep(thresh, thresh + 0.34, l);
  vec3 over = max(col - vec3(thresh), vec3(0.0)) * (0.42 + 0.58 * soft);
  vec3 tint = mix(vec3(1.08, 0.96, 0.80), vec3(1.18, 0.90, 0.62), dusk);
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

const ssgiFrag = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D scene, zBuffer;
uniform float focus, amount;
out vec4 pixel;

float ign(vec2 p){
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

float linDepth(float d, float isCoin){
  if (isCoin > 0.5) {
    return 980.0 / max(1.0, 980.0 - 979.0 * d);
  }
  return 0.02 / max(0.0001, 1.0 - d);
}

void main(){
  float depth = texture(zBuffer, uv).r;
  if (depth >= 0.99999) {
    pixel = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  float isCoin = focus > 0. ? 1.0 : 0.0;
  float z0 = linDepth(depth, isCoin);
  vec2 texSize = vec2(textureSize(scene, 0));
  vec2 px = 1.0 / texSize;
  float phi = ign(gl_FragCoord.xy) * 6.2831853;

  // Dual-scale screen-space ray-traced AO (GTAO-style) + indirect diffuse bounce (SSGI):
  // 6 tight contact rays (2.5..11px) for crisp eaves/bridge/corner occlusion,
  // 6 wide bounce rays (16..56px) for warm-wall / lush-foliage / bronze-rim color bleeding.
  float occ = 0.0;
  vec3 bounce = vec3(0.0);
  float bounceW = 0.0;
  float depthWindow = isCoin > 0.5 ? (0.045 * z0 + 0.015) : (0.10 * z0 + 0.006);
  float minDelta = isCoin > 0.5 ? (0.0008 * z0) : (0.00035 * z0);

  for (int i = 0; i < 12; i++) {
    bool outer = i >= 6;
    float idx = float(outer ? i - 6 : i);
    float ang = phi + idx * 1.0471975 + (outer ? 0.5235988 : 0.0);
    float rad = outer ? (16.0 + idx * 8.0) : (2.5 + idx * 1.7);
    vec2 sUv = uv + vec2(cos(ang), sin(ang)) * px * rad;
    if (any(lessThan(sUv, vec2(0.002))) || any(greaterThan(sUv, vec2(0.998)))) continue;

    float sz = texture(zBuffer, sUv).r;
    if (sz >= 0.99999) continue;
    float zs = linDepth(sz, isCoin);
    float dz = z0 - zs;

    if (dz > minDelta && dz < depthWindow) {
      float falloff = 1.0 - smoothstep(depthWindow * 0.28, depthWindow, dz);
      float w = outer ? 0.65 : 1.15;
      occ += falloff * w;

      if (outer) {
        vec3 sc = texture(scene, sUv).rgb;
        float lum = dot(sc, vec3(0.2126, 0.7152, 0.0722));
        float bw = falloff * (0.28 + 0.72 * smoothstep(0.08, 0.72, lum));
        bounce += sc * bw;
        bounceW += bw;
      }
    } else if (outer && abs(dz) < depthWindow * 1.6) {
      // Soft ambient bounce even from neighboring coplanar sunlit walls/ground
      vec3 sc = texture(scene, sUv).rgb;
      float bw = 0.22;
      bounce += sc * bw;
      bounceW += bw;
    }
  }

  float aoVis = clamp(1.0 - (occ / 7.2) * (0.72 + 0.28 * amount), 0.22, 1.0);
  vec3 gi = bounceW > 0.01 ? (bounce / bounceW) : vec3(0.0);
  // Gently saturate indirect bounce for richer warm-key / cool-shadow color bleeding
  float gl = dot(gi, vec3(0.2126, 0.7152, 0.0722));
  gi = clamp(mix(vec3(gl), gi, 1.18), 0.0, 1.0);
  pixel = vec4(gi, aoVis);
}`;

const giBlurFrag = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D src, zBuffer;
uniform vec2 stepDir;
uniform float focus;
out vec4 pixel;

float linDepth(float d, float isCoin){
  return isCoin > 0.5 ? (980.0 / max(1.0, 980.0 - 979.0 * d)) : (0.02 / max(0.0001, 1.0 - d));
}

void main(){
  float isCoin = focus > 0. ? 1.0 : 0.0;
  float zc = linDepth(texture(zBuffer, uv).r, isCoin);
  float tol = max(0.004, zc * (isCoin > 0.5 ? 0.06 : 0.14));
  vec4 acc = texture(src, uv) * 0.26;
  float wSum = 0.26;
  float weights[4] = float[4](0.20, 0.12, 0.06, 0.03);
  for (int i = 1; i <= 4; i++) {
    float k = float(i) * 1.45;
    vec2 u1 = clamp(uv + stepDir * k, 0.002, 0.998);
    vec2 u2 = clamp(uv - stepDir * k, 0.002, 0.998);
    float z1 = linDepth(texture(zBuffer, u1).r, isCoin);
    float z2 = linDepth(texture(zBuffer, u2).r, isCoin);
    float w1 = weights[i - 1] * exp(-pow((z1 - zc) / tol, 2.0));
    float w2 = weights[i - 1] * exp(-pow((z2 - zc) / tol, 2.0));
    acc += texture(src, u1) * w1 + texture(src, u2) * w2;
    wSum += w1 + w2;
  }
  pixel = acc / max(wSum, 0.001);
}`;

const resolveFrag = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D scene, zBuffer, bloomTex, giTex;
uniform float amount, focus, halation, storm, dusk, clock, horizon, wet;
out vec4 pixel;

float hash21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sheetFlash(float t, float s){
  float gate = smoothstep(0.35, 0.72, s);
  float ph = fract(t / 5.5);
  float f1 = exp(-pow((ph - 0.14) / 0.014, 2.0));
  float f2 = 0.65 * exp(-pow((ph - 0.185) / 0.018, 2.0));
  return gate * clamp(f1 + f2, 0.0, 1.0);
}

float vNoise(vec2 p){
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float wFbm(vec2 p){
  float v = 0.0;
  float a = 0.52;
  mat2 m = mat2(1.6, -1.2, 1.2, 1.6);
  for (int i = 0; i < 4; i++) {
    v += a * vNoise(p);
    p = m * p + vec2(2.3, -1.7);
    a *= 0.48;
  }
  return v;
}

// Soft antialiased rain streak matching weather.py's Gaussian-blurred multi-plane showers.
float rainLayer(vec2 st, float scaleX, float scaleY, float speed, float slant, float t, float densityCut){
  vec2 p = vec2((st.x + st.y * slant) * scaleX, st.y * scaleY + t * speed);
  vec2 id = floor(p);
  vec2 gv = fract(p);
  float rnd = hash21(id);
  float present = smoothstep(densityCut, densityCut + 0.08, rnd);
  float xOff = 0.22 + 0.56 * fract(rnd * 17.3);
  float width = 0.075 + 0.045 * fract(rnd * 31.7);
  float streak = smoothstep(width, 0.0, abs(gv.x - xOff));
  float taper = smoothstep(0.04, 0.30, gv.y) * (1.0 - smoothstep(0.55, 0.96, gv.y));
  return streak * taper * present * (0.45 + 0.55 * fract(rnd * 9.1));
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
    // Subtle local micro-contrast contact shadow kept light because GTAO handles full occlusion
    float aoStrength = focus > 0. ? 0.032 : 0.025;
    base.rgb *= 1. - amount * aoStrength * occlusion * (1. - smoothstep(1.28, 1.88, range));

    // Energy-conserving half-res SSGI diffuse bounce + dual-scale GTAO visibility
    vec4 gi = texture(giTex, uv);
    float aoFactor = mix(1.0, gi.a, focus > 0. ? 0.58 : 0.46);
    float giGain = focus > 0. ? 0.44 : 0.36;
    base.rgb = base.rgb * aoFactor + base.rgb * gi.rgb * giGain;

    // Subtle wet-surface screen-space reflection (SSR) on lower horizontal flood/moat/wet-road pixels
    if (focus == 0. && wet > 0.05 && uv.y < 0.62) {
      float zBelow = texture(zBuffer, uv - vec2(0.0, px.y * 2.0)).r;
      float zAbove = texture(zBuffer, uv + vec2(0.0, px.y * 2.0)).r;
      float flatMask = smoothstep(0.0005, 0.00008, abs(zAbove - zBelow));
      float lowerMask = 1.0 - smoothstep(0.28, 0.58, uv.y);
      float ssrW = flatMask * lowerMask * wet * 0.16;
      if (ssrW > 0.005) {
        vec3 reflCol = vec3(0.0);
        float rw = 0.0;
        for (int k = 1; k <= 5; k++) {
          vec2 ruv = uv + vec2(0.0, float(k) * 0.042);
          if (ruv.y > 0.98) break;
          float rz = texture(zBuffer, ruv).r;
          if (rz < depth + 0.0003) {
            float kw = 1.0 - float(k) * 0.16;
            reflCol += texture(scene, ruv).rgb * kw;
            rw += kw;
          }
        }
        if (rw > 0.01) base.rgb = mix(base.rgb, reflCol / rw, ssrW);
      }
    }
  }

  if (halation > 0.005) {
    vec3 bloom = texture(bloomTex, uv).rgb * halation;
    base.rgb += bloom * base.a;
  }

  // Art-directed weather pass ported from Cycles tools/kaifeng/weather.py
  // (BGR -> RGB converted, WebGL uv.y = 0 bottom -> 1 top).
  if (focus == 0. && (wet > 0.01 || storm > 0.01 || dusk > 0.01)) {
    float distance = uv.y - (1.0 - clamp(horizon, 0.16, 0.55));
    float yTop = 1.0 - uv.y;
    float vapor = wFbm(vec2(uv.x * 2.8 + clock * 0.045, uv.y * 4.6 - clock * 0.02)) - 0.5;
    float roof = smoothstep(-0.025, 0.055, distance + vapor * 0.055);
    float front = wFbm(vec2(uv.x * 3.8 + clock * 0.055 + 1.4, uv.y * 3.1 + clock * 0.022));
    float edge = smoothstep(0.18, 0.78, front + 0.16 - uv.x * 0.22 + wet * 0.34);

    // Broad moving cloud shadow band sweeping across land independent of rain
    float shadowN = wFbm(vec2(uv.x * 4.2 + clock * 0.08 + 3.1, uv.y * 4.4 - clock * 0.045));
    float overcast = wet * (0.11 + 0.14 * smoothstep(0.28, 0.72, shadowN));

    // Dusk god-ray shafts breaking through parting clouds (ref_dusk_740.jpg)
    float rays = wFbm(vec2((uv.x + 0.39 * yTop) * 5.6 + clock * 0.030, yTop * 0.58 + 2.1));
    float streaks = smoothstep(0.30, 0.78, rays + 0.06) * smoothstep(0.06, 0.90, uv.y);
    float shafts = dusk * (0.24 + 0.76 * streaks) * smoothstep(0.06, 0.90, uv.y);
    float sunGlow = dusk * exp(-3.4 * dot(uv - vec2(0.68, 0.78), uv - vec2(0.68, 0.78)));

    float gain = 1.0 - overcast - 0.28 * wet * roof * (0.60 + 0.40 * edge) + 0.075 * shafts;
    base.rgb *= max(0.36, gain);

    // Distant sheet lightning glow rippling inside heavy upper storm clouds
    float flash = sheetFlash(clock, storm);
    if (flash > 0.005) {
      base.rgb += vec3(0.20, 0.26, 0.34) * flash * roof * smoothstep(0.15, 0.85, front);
    }

    // Horizon-hugging cool slate-blue rain mist shrouding distant towers & roofs
    float mist = wet * (0.14 + 0.86 * edge) * exp(-pow((distance + 0.065) / 0.28, 2.0));
    base.rgb += mist * vec3(0.14, 0.19, 0.24);
    // Storm cloud-base vapour veil
    base.rgb += wet * roof * max(0.0, front - 0.18) * vec3(0.08, 0.095, 0.11);
    // Volumetric warm golden dusk sun shafts & atmospheric dust halo
    base.rgb += shafts * vec3(0.16, 0.10, 0.034) + sunGlow * vec3(0.14, 0.088, 0.030);

    // Three parallax planes of soft, fine wind-driven rain curtains modulated by squall front
    if (storm > 0.02) {
      float rFar  = rainLayer(uv + vec2(0.13, 0.07), 155., 26., 11.5, 0.21, clock, 0.66);
      float rMid  = rainLayer(uv + vec2(0.41, 0.23), 108., 15., 18.0, 0.24, clock, 0.62);
      float rNear = rainLayer(uv + vec2(0.73, 0.51), 64.,  8.5, 26.5, 0.27, clock, 0.72);
      float rainAlpha = (rFar * 0.10 + rMid * 0.13 + rNear * 0.11) * storm * (0.35 + 0.65 * edge);
      vec3 rainCol = vec3(0.66, 0.74, 0.82);
      base.rgb = mix(base.rgb, rainCol, clamp(rainAlpha, 0.0, 0.28));
    }
  }

  // Subtle cinema lens vignette on full-bleed city views
  if (focus == 0.) {
    vec2 v = uv - 0.5;
    base.rgb *= 1. - (0.10 + 0.14 * max(wet, storm)) * dot(v, v) * 2.2;
  }

  // Ultra-fine 35mm film grain (+/-0.0055) eliminates 8-bit dark-cloud banding
  float grain = (hash21(gl_FragCoord.xy + fract(clock * 7.13) * 197.0) - 0.5) * 0.011;
  base.rgb = clamp(base.rgb + vec3(grain), 0.0, 1.0);

  pixel = base;
}`;

export function createLens(gl: WebGL2RenderingContext) {
  const resolvePass = program(gl, quadVert, resolveFrag);
  const thresholdPass = program(gl, quadVert, thresholdFrag);
  const blurPass = program(gl, quadVert, blurFrag);
  const ssgiPass = program(gl, quadVert, ssgiFrag);
  const giBlurPass = program(gl, quadVert, giBlurFrag);

  const maxSamples = Math.min(4, Number(gl.getParameter(gl.MAX_SAMPLES)) || 0);
  const msaaFrame = gl.createFramebuffer()!;
  const msaaColor = gl.createRenderbuffer()!;
  const msaaDepth = gl.createRenderbuffer()!;

  const resolveFrame = gl.createFramebuffer()!;
  const resolveColor = gl.createTexture()!;
  const resolveDepth = gl.createTexture()!;

  const bloomFrames = [gl.createFramebuffer()!, gl.createFramebuffer()!];
  const bloomTex = [gl.createTexture()!, gl.createTexture()!];

  const giFrames = [gl.createFramebuffer()!, gl.createFramebuffer()!];
  const giTex = [gl.createTexture()!, gl.createTexture()!];

  let w = 0;
  let h = 0;
  let bw = 0;
  let bh = 0;
  let gw = 0;
  let gh = 0;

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
    gw = Math.max(1, width >> 1);
    gh = Math.max(1, height >> 1);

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

    for (let i = 0; i < 2; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, giFrames[i]);
      allocateTexture(13 + i, giTex[i], gw, gh, false);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, giTex[i], 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw Error('SSGI attachments unavailable');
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
    halation = 0.22,
    storm = 0,
    dusk = 0,
    clock = 0,
    horizon = 0.30,
    wet = storm,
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

    // Half-resolution screen-space ray-traced GI (diffuse bounce) + dual-scale GTAO
    gl.viewport(0, 0, gw, gh);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, resolveColor);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, resolveDepth);

    gl.bindFramebuffer(gl.FRAMEBUFFER, giFrames[0]);
    gl.useProgram(ssgiPass.p);
    gl.uniform1i(ssgiPass.u.scene, 5);
    gl.uniform1i(ssgiPass.u.zBuffer, 6);
    gl.uniform1f(ssgiPass.u.focus, focus);
    gl.uniform1f(ssgiPass.u.amount, amount);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Depth-aware separable bilateral blur (horizontal then vertical)
    gl.useProgram(giBlurPass.p);
    gl.uniform1i(giBlurPass.u.zBuffer, 6);
    gl.uniform1f(giBlurPass.u.focus, focus);

    gl.activeTexture(gl.TEXTURE13);
    gl.bindTexture(gl.TEXTURE_2D, giTex[0]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, giFrames[1]);
    gl.uniform1i(giBlurPass.u.src, 13);
    gl.uniform2f(giBlurPass.u.stepDir, 1.0 / gw, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.activeTexture(gl.TEXTURE14);
    gl.bindTexture(gl.TEXTURE_2D, giTex[1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, giFrames[0]);
    gl.uniform1i(giBlurPass.u.src, 14);
    gl.uniform2f(giBlurPass.u.stepDir, 0, 1.0 / gh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, resolveColor);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, resolveDepth);
    gl.activeTexture(gl.TEXTURE10);
    gl.bindTexture(gl.TEXTURE_2D, bloomTex[0]);
    gl.activeTexture(gl.TEXTURE13);
    gl.bindTexture(gl.TEXTURE_2D, giTex[0]);

    gl.useProgram(resolvePass.p);
    gl.uniform1i(resolvePass.u.scene, 5);
    gl.uniform1i(resolvePass.u.zBuffer, 6);
    gl.uniform1i(resolvePass.u.bloomTex, 10);
    gl.uniform1i(resolvePass.u.giTex, 13);
    gl.uniform1f(resolvePass.u.amount, amount);
    gl.uniform1f(resolvePass.u.focus, focus);
    gl.uniform1f(resolvePass.u.halation, halation);
    gl.uniform1f(resolvePass.u.storm, storm);
    gl.uniform1f(resolvePass.u.dusk, dusk);
    gl.uniform1f(resolvePass.u.clock, clock);
    gl.uniform1f(resolvePass.u.horizon, horizon);
    gl.uniform1f(resolvePass.u.wet, wet);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
  }

  return { capture, resolve };
}
