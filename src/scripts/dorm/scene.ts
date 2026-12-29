/**
 * The dormitory at night, as light alone: a ray-marched drawing for the character screen
 * (scripts/ascii/screen.ts), which only wants brightness, where it is warm, where it is cool and
 * whether day has reached it. Nothing here is a particular building.
 *
 * Units are metres. The front lies on z = 0 and the reader stands before it at +z; the view is
 * square on, so that a window's place on the page can be worked out in the script too (`WIN`).
 */
export const BAYS = [-5.25, -1.75, 1.75, 5.25], FLOORS = [2.3, 5.2, 8.1, 11];
/** half a window's width and height, and how deep its glass lies */
export const WIN = { w: 1.38, h: 0.86, z: -0.32 };
export const WALKERS = 6;

export const SCENE = `#version 300 es
precision highp float;
uniform vec2 size;     // the page in samples, as if they were square
uniform float squash;  // how much lower the samples really stand
uniform vec3 eye;      // where the reader stands
uniform vec2 at;       // the page's place, in half-heights, of the point straight ahead
uniform float zoom;    // half-heights of the page to a metre at a distance of one
uniform float time, day;
uniform vec2 moon;
uniform float lit[16];
uniform float cold[16];
out vec4 o;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.17; }
float box(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 d = p - a, e = b - a; return length(d - e * clamp(dot(d, e) / dot(e, e), 0.0, 1.0)) - r; }
float tube(vec3 p, float r, float h) { vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }

// what a point belongs to
const float GROUND = 0.0, WALL = 1.0, GLASS = 2.0, METAL = 3.0, LEAF = 4.0, LAMP = 5.0, TRIM = 7.0, DOOR = 8.0, STAIR = 9.0;
vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
/** the window nearest a place on the front: its middle, and its number */
vec3 pane(vec2 p) {
  float i = clamp(floor((p.x + 7.0) / 3.5), 0.0, 3.0), j = clamp(floor((p.y - 0.85) / 2.9), 0.0, 3.0);
  return vec3(-5.25 + i * 3.5, 2.3 + j * 2.9, (3.0 - j) * 4.0 + i);
}
float tree(vec3 p, float r, float k) {
  p.y -= 0.0;
  float d = cap(p, vec3(0, 0, 0), vec3(0.1, 3.0, 0), 0.13);
  vec3 q = p - vec3(0.0, 4.6, 0.0);
  float n = noise(q.xy * 1.7 + k) + noise(q.zy * 1.9 - k);
  float c = length(q / vec3(1.0, 1.55, 1.0)) - r - (n - 1.0) * 0.75;
  return min(d, c * 0.62);
}
vec2 map(vec3 p) {
  vec2 r = vec2(p.y + 0.02, GROUND);
  // the block
  float b = box(p - vec3(0, 6.75, -3.2), vec3(7.35, 6.05, 3.2));
  vec3 w = pane(p.xy);
  vec3 q = vec3(p.xy - w.xy, p.z);
  if (b < 1.6) {
    b = max(b, -box(q - vec3(0, 0, 0), vec3(${WIN.w}, ${WIN.h}, 0.36)));
    r = near(r, vec2(b, WALL));
    r = near(r, vec2(box(q - vec3(0, 0, -0.38), vec3(${WIN.w}, ${WIN.h}, 0.03)), GLASS));
    // sills run the whole length, under every row
    r = near(r, vec2(box(vec3(p.x, p.y - w.y + ${(WIN.h + 0.16).toFixed(2)}, p.z - 0.16), vec3(7.5, 0.07, 0.22)), TRIM));
    // air conditioners hang in the piers, on some of them
    float h = hash(w.xy + 3.1);
    if (h > 0.34) r = near(r, vec2(box(q - vec3(1.75, -0.38, 0.24), vec3(0.27, 0.27, 0.2)), METAL));
    // a drainpipe between the two middle bays, and washing on a few lines
    r = near(r, vec2(length(p.xz - vec2(-3.5, 0.1)) - 0.07, METAL));
  } else r = near(r, vec2(b, WALL));
  // the low plinth and the parapet
  r = near(r, vec2(box(p - vec3(0, 12.95, -3.2), vec3(7.55, 0.17, 3.4)), TRIM));
  r = near(r, vec2(box(p - vec3(0, 0.4, -3.1), vec3(7.5, 0.42, 3.4)), TRIM));
  // on the roof: a tank on legs, a row of water heaters
  vec3 k = p - vec3(-4.4, 14.6, -3.4);
  if (length(k) < 3.4) {
    r = near(r, vec2(tube(k, 0.95, 0.75), METAL));
    r = near(r, vec2(tube(k - vec3(0, -1.1, 0), 0.5, 0.42), METAL));
  }
  vec3 s = vec3(p.x - clamp(floor(p.x / 1.5 + 0.5), 0.0, 3.0) * 1.5, p.yz) - vec3(0.4, 13.7, -2.6);
  s.yz = mat2(0.86, -0.5, 0.5, 0.86) * s.yz;
  r = near(r, vec2(box(s, vec3(0.52, 0.55, 0.05)), METAL));
  // the stair tower, a storey higher, and its porch
  float t = box(p - vec3(9.15, 7.55, -2.7), vec3(1.75, 7.6, 3.0));
  if (t < 1.4) {
    vec3 g = p - vec3(9.15, clamp(floor((p.y - 2.6) / 2.9 + 0.5), 0.0, 3.0) * 2.9 + 3.9, 0.3);
    t = max(t, -box(g, vec3(0.34, 0.95, 0.3)));
    r = near(r, vec2(box(g - vec3(0, 0, -0.27), vec3(0.34, 0.95, 0.03)), STAIR));
    t = max(t, -box(p - vec3(9.15, 1.15, 0.3), vec3(0.95, 1.25, 0.5)));
    r = near(r, vec2(box(p - vec3(9.15, 1.15, -0.25), vec3(0.95, 1.25, 0.05)), DOOR));
  }
  r = near(r, vec2(t, WALL));
  r = near(r, vec2(box(p - vec3(9.15, 2.75, 1.1), vec3(1.7, 0.09, 1.0)), TRIM));
  r = near(r, vec2(cap(p, vec3(10.6, 0, 1.9), vec3(10.6, 2.7, 1.9), 0.09), METAL));
  r = near(r, vec2(box(p - vec3(9.15, 0.08, 1.2), vec3(1.7, 0.1, 1.1)), TRIM));
  // hedges either side of the way, trees, lamps
  vec3 h = p - vec3(-1.2, 0.35, 3.0);
  float n = noise(p.xy * 2.4) * 0.16 + noise(p.xz * 2.2) * 0.16;
  r = near(r, vec2((box(h, vec3(6.6, 0.42, 0.5)) - n) * 0.8, LEAF));
  if (p.x < -7.0) r = near(r, vec2(min(tree(p - vec3(-11.0, 0, 1.2), 1.7, 2.0), tree(p - vec3(-15.2, 0, -2.0), 2.1, 9.0)), LEAF));
  if (p.x > 10.0) r = near(r, vec2(min(tree(p - vec3(14.2, 0, -0.5), 1.8, 5.0), tree(p - vec3(18.6, 0, -4.0), 2.2, 13.0)), LEAF));
  for (int i = 0; i < 2; i++) {
    vec3 l = p - vec3(i == 0 ? -8.6 : 6.35, 0, 6.0);
    r = near(r, vec2(cap(l, vec3(0), vec3(0, 4.1, 0), 0.06), METAL));
    r = near(r, vec2(cap(l, vec3(0, 4.1, 0), vec3(0.75, 4.4, 0), 0.05), METAL));
    r = near(r, vec2(box(l - vec3(0.95, 4.36, 0), vec3(0.32, 0.07, 0.16)), LAMP));
  }
  return r;
}
/** the four corners round a point from which its slope is felt */
vec3 corner(int i) { return vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) * 2.0 - 1.0; }
void main() {
  vec2 frag = vec2(gl_FragCoord.x, gl_FragCoord.y / squash);
  vec2 uv = (frag * 2.0 - size) / size.y - at;
  vec3 rd = normalize(vec3(uv / zoom, -1.0));
  // day comes up from the ground and from the right, a cell at a time
  vec2 page = frag / size;
  float grain = hash(floor(gl_FragCoord.xy / vec2(4.0, 6.0)));
  float dawn = smoothstep(0.0, 1.0, day);
  float here = step(page.y * 0.55 + (1.0 - page.x) * 0.3 + grain * 0.22, dawn * 1.12 - 0.02);

  float t = 0.0, m = -1.0;
  // nothing stands more than ten metres before the front
  t = max(0.0, (eye.z - 9.5) / -rd.z * 1.0);
  vec3 sun = normalize(vec3(0.75, 0.42, 0.55)), luna = normalize(vec3(-0.45, 0.72, 0.6));
  // One loop for the way to the thing, its slope (1 to 4) and the way on to the light (5): each place in the program that
  // asks for map() carries a copy of it, and the graphics driver took three seconds over the seven there used to be.
  int part = 0;
  float u = 0.12, open = 1.0;
  vec3 at3 = eye + rd * t, p = at3, n = vec3(0), s = p, from = here > 0.5 ? sun : luna;
  for (int i = 0; i < 112; i++) {
    vec2 d = map(at3);
    if (part == 0) {
      if (d.x < 0.002 * t) {
        m = d.y;
        p = at3;
        at3 = p + corner(0) * 0.007;
        part = 1;
      } else {
        t += d.x;
        if (t > 90.0 || i > 83) break;
        at3 = eye + rd * t;
      }
    } else if (part < 5) {
      n += corner(part - 1) * d.x;
      part++;
      at3 = p + corner(part - 1) * 0.007;
      if (part == 5) {
        n = normalize(n);
        if (dot(n, from) <= 0.0) break;
        s = p + n * 0.03;
        at3 = s + from * u;
      }
    } else {
      open = min(open, 9.0 * d.x / u);
      u += clamp(d.x, 0.1, 1.6);
      if (open < 0.02 || u > 26.0) break;
      at3 = s + from * u;
    }
  }
  float v = 0.0, warm = 0.0, cool = 0.0;
  if (m < -0.5) {
    // the sky: a moon with its seas, thin cloud drifting, a few stars
    vec2 q = rd.xy / -rd.z;
    float c = fbm(vec2(q.x * 5.0 - time * 0.006, q.y * 15.0));
    float cloud = smoothstep(0.56, 0.8, c) * smoothstep(0.16, 0.36, q.y);
    vec2 g = gl_FragCoord.xy / vec2(4.0, 6.0);
    vec2 gs = abs(fract(g) - 0.5);
    float star = step(0.9962, hash(floor(g))) * step(gs.x + gs.y * 0.6, 0.42) * (0.5 + 0.34 * sin(time * 1.3 + hash(floor(g).yx) * 40.0));
    vec2 k = q - moon;
    float disc = length(k) / 0.047;
    float mo = smoothstep(1.04, 0.92, disc) * (0.72 + 0.4 * fbm(k * 46.0 + 4.0));
    float halo = exp(-max(disc - 1.0, 0.0) * 1.15) * 0.2;
    v = max(max(star, cloud * 0.2 + halo * step(1.0, disc)), mo);
    // by day: light paper, with only the undersides of the clouds
    float dv = 1.0 - cloud * 0.4 - smoothstep(0.3, -0.05, q.y) * 0.06;
    v = mix(v, dv, here);
    warm = mix(0.0, smoothstep(0.35, 0.0, q.y) * 0.5, here);
  } else {
    float a = 0.5;
    if (m == WALL) a = 0.44 + 0.08 * noise(p.xy * vec2(1.2, 5.0)); 
    if (m == TRIM) a = 0.74;
    if (m == METAL) a = 0.66;
    if (m == LEAF) a = 0.3 + 0.25 * noise(p.xy * 5.0);
    if (m == GROUND) {
      // the way from the porch to the gate, paved
      float path = smoothstep(1.35, 1.1, abs(p.z - 7.0)) + smoothstep(1.5, 1.2, abs(p.x - 9.2)) * step(p.z, 7.2) * step(0.0, p.z);
      a = mix(0.25 + 0.14 * noise(p.xz * 3.0), 0.62, clamp(path, 0.0, 1.0));
    }
    float ml = max(dot(n, from), 0.0) * clamp(open, 0.0, 1.0);
    float e = a * (0.1 + (m == WALL ? 0.5 : m == METAL ? 1.15 : 0.62) * ml + 0.05 * max(n.y, 0.0));
    float lamp = 0.0;
    for (int i = 0; i < 2; i++) {
      vec3 l = vec3(i == 0 ? -7.65 : 7.3, 4.2, 6.0) - p;
      float d = length(l);
      l /= d;
      lamp += max(dot(n, l), 0.0) * (0.25 + 0.75 * smoothstep(0.1, 0.8, l.y)) * 11.0 / (d * d + 3.0);
    }
    vec3 pl = vec3(9.15, 2.5, 1.2) - p;
    float porch = max(dot(n, normalize(pl)), 0.0) * 3.4 / (dot(pl, pl) + 0.8);
    // light from the windows on the wall round them, the sills and the ground
    float spill = 0.0, chill = 0.0;
    vec3 w = pane(p.xy);
    int id = int(w.z);
    if (p.z > -0.4 && p.z < 1.0 && p.x < 7.6) {
      float d = length(max(abs(p.xy - w.xy) - vec2(${WIN.w}, ${WIN.h}), 0.0));
      float g = exp(-d * 2.6) * (m == WALL ? 0.34 : 0.62);
      spill += g * lit[id] * (1.0 - cold[id]);
      chill += g * lit[id] * cold[id];
    }
    if (m == GROUND && p.z > 0.0) {
      for (int i = 0; i < 4; i++) {
        float g = exp(-pow((p.x - (-5.25 + 3.5 * float(i))) / 1.7, 2.0)) * exp(-p.z * 0.42) * 0.42;
        spill += g * lit[12 + i] * (1.0 - cold[12 + i]);
        chill += g * lit[12 + i] * cold[12 + i];
      }
    }
    float glow = a * (lamp + porch) + spill * (0.5 + a);
    v = e + glow + chill * (0.5 + a);
    warm = clamp((glow) / (v + 0.05) * 1.1, 0.0, 1.0);
    cool = clamp(chill * (0.5 + a) / (v + 0.05), 0.0, 1.0);
    if (m == GLASS) { v = 0.05 + 0.1 * lit[id]; warm = 1.0 - cold[id]; cool = cold[id]; }
    if (m == LAMP) { v = 1.0; warm = 1.0; }
    if (m == DOOR) { v = 0.75; warm = 1.0; }
    if (m == STAIR) { v = 0.42; warm = 0.8; }
    if (here > 0.5) {
      float dv = (0.35 + a * 0.75) * (0.42 + 0.72 * ml + 0.12 * n.y);
      if (m == GLASS) dv = 0.3;
      if (m == LEAF) dv *= 0.72;
      if (m == DOOR || m == STAIR) dv = 0.2;
      if (m == LAMP) dv = 0.5;
      v = dv;
      warm = ml * 0.35;
      cool = 0.0;
    }
    // haze takes what is far
    float far = smoothstep(26.0, 60.0, t);
    v = mix(v, here > 0.5 ? 0.97 : 0.02, far);
  }
  o = vec4(clamp(v, 0.0, 1.0), clamp(warm, 0.0, 1.0), clamp(cool, 0.0, 1.0), here);
}`;
