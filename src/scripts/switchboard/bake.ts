/** Two tiles worked out on the card when the page starts, so that nothing of them comes down the line: mahogany, and the
 *  braid of a switchboard cord. Both repeat without a seam. */
export const FLAT_V = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;
const NOISE = `#version 300 es
precision highp float;
uniform vec2 uSize;
out vec4 o;
float h(uvec2 p) { p = p * uvec2(1597334673u, 3812015801u); uint n = (p.x ^ p.y) * 1597334673u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13; return float(n) * (1. / 4294967295.); }
/** noise that repeats after n cells */
float vn(vec2 x, vec2 n, uint s) {
  vec2 i = floor(x), f = x - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); uvec2 a = uvec2(mod(i, n)), b = uvec2(mod(i + 1., n)); a += s * 977u; b += s * 977u;
  return mix(mix(h(a), h(uvec2(b.x, a.y)), f.x), mix(h(uvec2(a.x, b.y)), h(b), f.x), f.y);
}
float fb(vec2 p, vec2 n, uint s) { float v = 0., k = .5; for (int i = 0; i < 4; i++) { v += k * vn(p * n, n, s + uint(i)); n *= 2.; k *= .5; } return v / .9375; }
`;
/** 900 by 300 mm, the grain along x: wide enough that no piece of the case shows any of it twice */
export const WOOD_F = `${NOISE}
void main() {
  vec2 p = gl_FragCoord.xy / uSize;
  float y = p.y + (fb(p, vec2(2., 2.), 1u) - .5) * .30 + (fb(p, vec2(6., 5.), 2u) - .5) * .045;
  // one year after another: each darkens slowly and ends at an edge. The years are not of one width
  float w = y * 9. + (fb(vec2(p.x, y), vec2(1., 7.), 3u) - .5) * 1.7, g = fract(w), year = g * g * (1. - smoothstep(.90, 1., g)), dim = h(uvec2(uint(mod(floor(w), 9.)), 5u));
  float w2 = y * 31. + (fb(vec2(p.x, y), vec2(2., 13.), 4u) - .5) * 2.4, g2 = fract(w2), thin = g2 * (1. - smoothstep(.85, 1., g2));
  // where the grain leans the other way the light comes back differently
  float lean = fb(vec2(p.x, y), vec2(2., 17.), 6u), fig = fb(p + vec2(0., .02 * sin(p.x * 25.1327)), vec2(26., 3.), 7u);
  float fine = vn(vec2(p.x, y) * vec2(9., 340.), vec2(9., 340.), 8u), hair = vn(vec2(p.x, y) * vec2(24., 980.), vec2(24., 980.), 9u);
  float t = .47 - .20 * year * (.5 + dim) - .09 * thin + .30 * (lean - .5) + .24 * (fig - .5) * (.5 + lean) + .26 * (fine - .5) + .22 * (hair - .5);
  // open pores: fine, short, everywhere, closer together in the early wood
  float pore = smoothstep(.56 + .22 * g, .98, vn(vec2(p.x, y) * vec2(330., 1040.), vec2(330., 1040.), 11u)) * (.35 + .9 * hair);
  t = clamp(t, 0., 1.);
  vec3 a = vec3(.0386, .0085, .0032), b = vec3(.205, .0415, .0106), c = vec3(.450, .140, .0415);
  vec3 col = (t < .5 ? mix(a, b, t * 2.) : mix(b, c, t * 2. - 1.)) * (1. - .52 * clamp(pore, 0., 1.));
  o = vec4(sqrt(col), 1.);
}`;
/** one turn of the cord by the same length: eight threads each way, over two and under two. red, green: slope; blue: how
 *  far down between the threads; alpha: which thread is on top */
export const BRAID_F = `${NOISE}
vec2 at(vec2 p) {
  vec2 best = vec2(-9., 0.); float along = 0., across = 0.;
  for (int w = 0; w < 2; w++) {
    float s = w == 0 ? 1. : -1., a = (p.x + s * p.y) * 8., i = floor(a), f = a - i - .5, q = (p.x - s * p.y) * 8.;
    float z = .40 * tanh(cos((q + i - (w == 0 ? 1. : 3.)) * 1.5708) * 1.6) + .62 * sqrt(max(0., 1. - f * f / .36));
    if (z > best.x) { best = vec2(z, mod(i, 8.) + 8. * float(w)); along = q; across = f; }
  }
  // each thread is two strands of cotton twisted together
  best.x += .055 * cos((along * 3. + across * 2.2) * 6.2832) + .02 * cos((along * 11. + across * 9.) * 6.2832) + .05 * (vn(p * 170., vec2(170.), 21u) - .5) + .04 * (vn(p * vec2(260., 60.), vec2(260., 60.), 22u) - .5);
  return best;
}
void main() {
  vec2 p = gl_FragCoord.xy / uSize; float e = .5 / 768.; vec2 c = at(p);
  vec2 s = vec2(at(p + vec2(e, 0.)).x - at(p - vec2(e, 0.)).x, at(p + vec2(0., e)).x - at(p - vec2(0., e)).x) / (2. * e) * .22 / 24.;
  float t = c.y, two = float((t > 1.5 && t < 3.5) || (t > 9.5 && t < 11.5));
  o = vec4(.5 + .5 * tanh(s), clamp((c.x + .30) / 1.30, 0., 1.), .55 + .45 * two);
}`;
