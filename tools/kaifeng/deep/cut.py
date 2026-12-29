"""The cut face below the six cities: 100 m across, 0 to 15 m down, path traced as a scraped earth section.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I tools/kaifeng/deep/cut.py

What the records place, stands at its recorded depth (public/data/research/kaifeng/evidence.csv):
  R   -49..-45  Ming-Qing wall from 3 m, Song inner wall to 11 m, Tang footing to 11.4 m, natural soil below
  T1  -43..-9   the outer wall: 34.2 m at the foot, 4 m at the top, 8.7 m high; first Song deposits
                about 8 m down on the left (outside), nearly 11 m on the right (inside)
  T2  -2..16    a rutted road at 4 m, about 0.8 m of broken brick, a Song road at 5.7 m, 1.1 m thick
  Z1  19..28    the Ming bridge's paving at 4.3 m over an arch of 5.8 m
  Zn  29..35    the Song stone facing, top at 6.8 m, 5.3 m high, the upper 3.3 m carved
  Ze  35..45    the old river: banks at 9.5-10 m, bed at 14.5 m
  We  45..50    pounded earth met between 4.5 and 8 m
Everything between them, and every boundary, is drawn from imagination: the sites are kilometres apart.
"""
import bpy, sys, os, math
import numpy as np
from math import sin, cos, pi, tau
from pathlib import Path
from mathutils import Vector



def gaussian_filter1d(a, s, axis=-1, mode="reflect"):
    """a Gaussian by FFT, the ends mirrored"""
    if s < 0.15:
        return a
    a = np.moveaxis(np.asarray(a, "f"), axis, -1)
    n = a.shape[-1]
    p = min(n - 1, int(4 * s) + 1)
    b = np.concatenate([a[..., p:0:-1], a, a[..., -2 : -p - 2 : -1]], -1)
    f = np.fft.rfftfreq(b.shape[-1])
    out = np.fft.irfft(np.fft.rfft(b, axis=-1) * np.exp(-2 * (np.pi * f * s) ** 2), b.shape[-1], axis=-1)[..., p : p + n]
    return np.moveaxis(out.astype("f"), -1, axis)


def gaussian_filter(a, s, mode="reflect"):
    sz, sx = (s, s) if np.isscalar(s) else s
    return gaussian_filter1d(gaussian_filter1d(a, sx, 1), sz, 0)


sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit
from kit import srgb, Net, Build, MAT

OUT = Path(__file__).resolve().parents[3] / ".astro/deep"
PX = int(os.getenv("PX", 64))  # pixels a metre
ONLY = os.getenv("ONLY", "")  # "t1": the outer wall by itself, 46 m across, for the report (.astro/deep/cut-t1.png)
W, D = 100.0, 15.0
g = np.random.default_rng(1642)
N = 32  # samples a metre in the relief
nx, nz = int(W * N) + 1, int(D * N) + 1
x = np.linspace(-W / 2, W / 2, nx)[None, :]
z = np.linspace(0, -D, nz)[:, None]
X, Z = np.broadcast_to(x, (nz, nx)), np.broadcast_to(z, (nz, nx))


def field(sx, sz, seed):
    """smooth noise with a grain of sx by sz metres, unit variance"""
    f = gaussian_filter(np.random.default_rng(seed).normal(size=(nz, nx)).astype("f"), (sz * N, sx * N), mode="reflect")
    return f / f.std()


def wave(s, seed, a=1.0):
    f = gaussian_filter1d(np.random.default_rng(seed).normal(size=nx), s * N, mode="reflect")
    return (a * f / f.std())[None, :]


C = lambda h: np.array(srgb(h), "f")
grain = 0.55 * field(0.035, 0.035, 1) + 0.45 * field(0.16, 0.1, 2)
blot = field(1.2, 0.35, 3)
lens = 0.6 * field(1.7, 0.035, 4) * np.clip(0.55 + 0.6 * field(1.1, 0.3, 5), 0, 1.6) + 0.55 * field(0.5, 0.06, 6)  # thin sheets that come and go
col = np.zeros((nz, nx, 3), "f")
hi = np.zeros((nz, nx), "f")  # out of the face, metres


def lay(mask, a, b, streak=0.3, rough=1.0, out=0.0, soft=1.5):
    """fill a mask with earth between two colours; `streak` how much it is laminated"""
    m = gaussian_filter(mask.astype("f"), soft / 2)
    t = np.clip(0.5 + 0.15 * grain + 0.17 * blot + streak * 0.17 * lens, 0, 1)[..., None]
    c = C(a) * (1 - t) + C(b) * t
    c = c * 0.76 + c.mean(-1, keepdims=True) * np.array([0.252, 0.24, 0.221], "f")
    col[:] = col * (1 - m[..., None]) + c * m[..., None]
    hi[:] = hi * (1 - m) + (out + 0.011 * rough * grain + 0.02 * blot * rough + 0.007 * streak * lens) * m


# ---------------------------------------------------------------- the general run of the ground
top = lambda d, seed, a=0.16, s=1.8: -d + wave(s, seed, a) + wave(0.35, seed + 50, a * 0.22)
lay(Z < 1, "#b08a56", "#cba671", 0.12)  # natural soil: yellow, even, with lime nodules
bands = [  # from the bottom up: where it ends, its two colours, how laminated, how rough
    (13.65, "#5d4128", "#7d5a38", 0.35, 1.5),  # Warring States: dark, trodden
    (12.95, "#b99562", "#d9bb88", 1.5, 0.5),  # pale silt
    (12.3, "#a5794a", "#c39b69", 1.2, 0.6),
    (11.55, "#67482d", "#8a6540", 0.4, 1.5),  # Tang
    (10.85, "#b18a58", "#cfae7b", 1.4, 0.5),
    (9.95, "#94704a", "#b38c5e", 0.8, 0.9),
    (9.25, "#5b4230", "#7b5b41", 0.5, 1.7),  # Song, three floors of it
    (8.7, "#7d5c3e", "#9c7750", 0.6, 1.2),
    (8.35, "#54402f", "#74573f", 0.45, 1.8),
    (7.75, "#a98459", "#c9a677", 1.2, 0.6),
    (7.15, "#8e6a45", "#ab865a", 0.8, 0.9),
    (6.55, "#604731", "#7f6143", 0.45, 1.6),  # Jin
    (6.0, "#aa8557", "#c7a373", 1.1, 0.6),
    (5.35, "#84644a", "#a17f5c", 0.6, 1.0),
    (4.75, "#665040", "#866b54", 0.5, 1.5),  # Yuan, Ming
    (4.3, "#594437", "#775d49", 0.45, 1.8),
    (3.3, "#b0825e", "#d3ac88", 2.1, 0.4),  # 1642: reddish silt in sheets
    (2.5, "#ba9069", "#d9b892", 1.9, 0.4),
    (1.95, "#a87a54", "#c79a72", 1.2, 0.6),
    (1.5, "#6d5542", "#8d725a", 0.5, 1.5),  # Qing
    (1.15, "#cdaa7b", "#e6cda3", 1.5, 0.4),  # 1841, a thin pale sheet
    (0.42, "#7c6248", "#9b7f60", 0.5, 1.4),
    (0.2, "#4e3b2a", "#6c5540", 0.3, 1.6),
]
for i, (d, a, b, s, r) in enumerate(bands):
    lay(Z > top(d, 100 + i, 0.13 if d < 12 else 0.24), a, b, s, r)

# pits, post holes and ditches dug from the old floors
r = np.random.default_rng(77)
for lev, n in ((13.0, 7), (10.95, 9), (8.2, 16), (6.3, 10), (4.35, 15), (0.95, 14)):
    for _ in range(n):
        c, w, h = r.uniform(-49, 49), r.uniform(0.35, 1.7), r.uniform(0.5, 1.7)
        u = np.clip(np.abs(X - c - 0.05 * wave(0.4, int(r.integers(1e6)))) / w, 0, 1)
        deep = -lev - h * (1 - u ** r.uniform(2, 5))
        lay((Z < -lev) & (Z > deep) & (u < 1), *(("#4c382a", "#69503c") if r.random() < 0.6 else ("#8d7153", "#a88b69")), 0.8, 1.7, -0.012)

# lines of ash and charcoal, lime floors
for lev, a, t in ((13.05, "#3a2c22", 0.05), (11.1, "#38291f", 0.05), (8.42, "#2f2620", 0.07), (8.05, "#cbb794", 0.035), (6.33, "#33271f", 0.05), (4.42, "#2e2621", 0.07), (4.32, "#bfae92", 0.03), (1.02, "#362b23", 0.05)):
    y = top(lev, int(lev * 100), 0.07, 1.2)
    gap = wave(1.6, int(lev * 100) + 7) > -0.55
    lay((np.abs(Z - y) < t * (0.7 + 0.5 * np.abs(wave(0.5, int(lev * 90))))) & gap, a, a, 0.1, 0.7)

# ---------------------------------------------------------------- what the records place


def rammed(m, a, b, course=0.11, out=0.03, tone=1):
    """pounded earth: thin even courses with a hollow line between, tamping dents"""
    lay(m, a, b, 0.1, 0.9, out, 0.8)
    k = (Z + 0.012 * wave(0.7, 31)) / course
    f = k - np.floor(k)
    line = np.exp(-((np.minimum(f, 1 - f) / 0.09) ** 2)) * gaussian_filter(m.astype("f"), 0.7)
    tone_ = 1 + 0.1 * np.sin(np.floor(k) * 2.399) * gaussian_filter(m.astype("f"), 0.7)
    col[:] = col * tone_[..., None] * (1 - 0.42 * line[..., None])
    hi[:] -= 0.018 * line


def road(m, a, b, tracks=(), out=0.01):
    lay(m, a, b, 2.4, 0.6, out, 0.8)
    f = (Z / 0.055) % 1
    ln = np.exp(-((np.minimum(f, 1 - f) / 0.16) ** 2)) * gaussian_filter(m.astype("f"), 0.7) * (0.4 + 0.3 * np.clip(field(0.9, 0.04, 9), -1, 1))
    col[:] = col * (1 - 0.34 * ln[..., None])
    hi[:] -= 0.008 * ln


# T1: outside is left. The first Song deposits lie shallower there than inside.
cx = -26.0
foot, crest, high = 34.2 / 2, 2.0, 8.7
bot = -11.0
tall = (Z - bot) / high
half = foot + (crest - foot) * np.clip(tall, 0, 1) ** 0.82
wob = 0.16 * field(0.5, 0.35, 41) + 0.1 * field(0.12, 0.1, 40)
left = (X < cx) & (X > (-50 if ONLY else -44))
right = (X >= cx) & (X < (-2 if ONLY else -8.2))
lay(right & (Z < -7.2) & (Z > -11.05 + wave(1.4, 45, 0.06)), "#a07a50", "#bf9a6b", 1.1, 0.7, 0, 9)  # inside: later fill down to nearly 11 m
lay(left & (Z < -8.0 + wave(1.2, 46, 0.05)) & (Z > -9.0), "#523c2c", "#72543b", 0.5, 1.8, 0, 6)
lay(right & (Z < -10.95 + wave(1.2, 47, 0.05)) & (Z > -11.9), "#523c2c", "#72543b", 0.5, 1.8, 0, 6)
wall = (np.abs(X - cx + wob) < half) & (Z > bot + wave(1.5, 42, 0.05)) & (Z < bot + high + wave(0.7, 43, 0.09))
rammed(wall, "#94693f", "#b88f5f", 0.12, 0.05)

# R: one wall on another
rx = (np.abs(X + 47.0) < 2.0 + 0.1 * field(0.3, 0.3, 51)) & (not ONLY)
rammed(rx & (Z < -11.0) & (Z > -11.4), "#7f6a4e", "#9c8767", 0.1, 0.05)
rammed(rx & (Z < -3.0) & (Z >= -11.0), "#97703f", "#b8925f", 0.12, 0.05)
rammed(rx & (Z >= -3.0) & (Z < -0.9), "#8e7355", "#ab9070", 0.14, 0.05)
lay((np.abs(X + 47.0) < 2.3 + 0.5 * field(0.8, 0.5, 52)) & (Z < -11.4) & (not ONLY), "#b08a56", "#cba671", 0.12, 0.6, 0, 14)

# T2: the road that kept rising
rd = np.abs(X - 7.0) < 8.6 + 0.5 * field(0.5, 0.3, 61)
road(rd & (Z < -5.7) & (Z > -6.8), "#5f4a38", "#8a6d50")
lay(rd & (Z < -4.7) & (Z >= -5.7), "#8f7050", "#ad8c67", 1.2, 0.8)
road(rd & (Z < -3.35) & (Z >= -4.0), "#75593f", "#98775a")
lay(rd & (Z < -4.0) & (Z >= -4.7), "#7b6450", "#9d846b", 0.5, 1.6)
for lev, deep in ((-5.7, 0.16), (-4.0, 0.2)):
    for c in (3.1, 4.6, 7.9, 9.4, 11.4) if lev < -5 else (5.2, 6.7, 8.9):
        rut = lev - deep * np.exp(-(((X - c) / 0.17) ** 2))
        lay((Z < lev + 0.03) & (Z > rut) & (np.abs(X - c) < 0.5), "#c49a6e", "#e0bd92", 1.4, 0.4, -0.01, 0.8)

# the 1642 channel cut down through the road, filled with sheets of sand then reddish silt
u = (X - 15.2 + 0.2 * wave(0.6, 71)) / 3.0
ch = -2.2 - 3.1 * np.clip(1 - np.abs(u) ** 2.2, 0, 1)
m = (Z < -2.2) & (Z > ch) & (np.abs(u) < 1)
lay(m, "#c08a62", "#e0b48c", 2.6, 0.4)
lay(m & (Z < ch + 0.34 + 0.12 * field(0.6, 0.3, 72)) & (Z < -4.1), "#cdb184", "#e0cda2", 1.6, 0.5)

# the river: banks at 9.5-10 m, bed at 14.5 m, silted in courses until the flood closed it
c0, w0 = 39.9, 4.0
open_ = np.clip((Z + 9.7) / 5.3, 0, 1)
u = np.abs(X - c0 + 0.2 * field(0.7, 0.4, 81)) / (w0 + 0.9 * open_)
bed = -14.5 + 4.8 * np.clip(u, 0, 1) ** 2.6
m = (u < 1) & (Z > bed) & (Z < -4.35)
lay(m, "#a08560", "#bfa57c", 1.6, 0.5)
lay(m & (Z < -11.4 + 0.2 * field(1.2, 0.3, 82)), "#7d6f55", "#9a8a6b", 1.7, 0.6)
lay(m & (Z < -13.3 + 0.2 * field(1.0, 0.3, 83)), "#565142", "#6f6853", 1.5, 0.8)
lay(m & (Z > -6.4 + 0.2 * field(1.2, 0.3, 84)), "#b4845f", "#d3a985", 1.9, 0.4)
rammed((u >= 1) & (np.abs(X - c0) < 5.3 + 0.1 * field(0.3, 0.3, 85)) & (Z < -9.5 - 0.5 * (X > c0)) & (Z > -12.7), "#836a4c", "#a08664", 0.16, 0.05)

# silt under the arch at Zhou Bridge
ar = (np.abs(X - 23.2) < np.sqrt(np.clip(2.95**2 - np.clip(Z + 7.52, 0, 9) ** 2, 0, None))) & (Z > -9.45) & (Z < -4.6)
lay(ar, "#ab7f5b", "#cda37c", 1.6, 0.5)
lay(ar & (Z < -8.5), "#6b5f4b", "#867760", 1.4, 0.7)

# candidate water gate: pounded earth between 4.5 and 8 m
rammed((X > 45.3 + 0.1 * field(0.3, 0.3, 91)) & (Z < -4.5) & (Z > -8.0), "#8f6c46", "#ad8960", 0.12, 0.05)

# scraped by trowel: faint slanting facets over all of it
scrape = field(0.5, 0.12, 95)
hi += 0.012 * scrape
# lime nodules in the natural soil
for _ in range(420):
    a, b, q = r.uniform(-50, 50), r.uniform(-15, -13.7), r.uniform(0.015, 0.05)
    i, j = int(-b * N), int((a + 50) * N)
    s = 1
    col[max(0, i - s) : i + s, max(0, j - s) : j + s] = C("#d9cba6")

np.save(OUT / "cut-col.npy", col.astype("f2"))

# ---------------------------------------------------------------- into Blender
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = "CYCLES"
P = bpy.context.preferences.addons["cycles"].preferences
P.compute_device_type = "OPTIX"
P.get_devices()
for d in P.devices:
    d.use = d.type == "OPTIX"
S.cycles.device, S.cycles.samples, S.cycles.use_denoising, S.cycles.denoiser = "GPU", int(os.getenv("SPP", 192)), True, "OPENIMAGEDENOISE"
S.cycles.max_bounces = 4
kit.materials()

s = Net("Section")
c = s.n("Attribute", attribute_name="earth").outputs["Color"]
f1, f2 = s.noise(9, detail=10, rough=0.78), s.noise(42, detail=6, rough=0.7)
c = s.mix(0.75, c, s.ramp(f1, [(0.32, (0.62, 0.6, 0.57)), (0.5, (1, 1, 1)), (0.68, (1.34, 1.3, 1.24))]), "MULTIPLY")
c = s.mix(s.math("MULTIPLY", s.span(f2, 0.64, 0.74), 0.5), c, srgb("#d8c9a8"))
c = s.mix(s.math("MULTIPLY", s.span(f2, 0.36, 0.28), 0.5), c, srgb("#3a2c20"))
earth = s.done(c, 0.97, s.bump(s.math("ADD", f1, s.math("MULTIPLY", f2, 0.4)), 0.035, 0.9), 0.08)
b = Build()
PT = np.stack([X, -hi - 0.0, Z], -1)
b.grid(PT[::-1], earth)
me = b.mesh("Section")
a = me.color_attributes.new("earth", "FLOAT_COLOR", "POINT")
rgba = np.ones((nz * nx, 4), "f")
rgba[:, :3] = col[::-1].reshape(-1, 3)
a.data.foreach_set("color", rgba.ravel())
me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
S.collection.objects.link(bpy.data.objects.new("Section", me))


def add(build, name, smooth=()):
    o = bpy.data.objects.new(name, build.mesh(name, smooth))
    S.collection.objects.link(o)
    return o


# broken tile, brick and pots in the old floors
sherd = lambda c: kit.Net(c)
clay = []
for nme, h in (("Tile grey", "#7c7b74"), ("Tile dark", "#55554f"), ("Brick", "#8d8779"), ("Red pot", "#a4603c"), ("White ware", "#dcd6c4"), ("Green ware", "#7f927a"), ("Bone", "#d8cba6"), ("Charcoal", "#241d18")):
    q = Net(nme)
    clay.append(q.done(q.mix(s and 0.4, srgb(h), q.ramp(q.noise(30, detail=5), [(0.35, tuple(v * 0.55 for v in srgb(h))), (0.7, srgb(h))])), 0.8 if "ware" not in nme else 0.35, None, 0.3))
B = Build()
floors = [(13.1, 110, (0, 3, 6, 7)), (11.15, 170, (0, 1, 3, 7)), (8.45, 640, (0, 1, 2, 4, 5, 3)), (8.1, 260, (0, 2, 4)), (6.35, 300, (0, 1, 2, 3)), (4.45, 560, (1, 2, 4, 0, 7)), (1.1, 420, (2, 1, 4, 0)), (0.6, 260, (2, 0, 1))]
for lev, n, kinds in floors:
    for _ in range(n):
        a, d = r.uniform(-50, 50), lev + abs(r.normal(0, 0.28))
        if -44 < a < -8 and abs(a - cx) < 17 and 2.3 < d < 11:
            continue
        if abs(a + 47) < 2.2 or (abs(a - c0) < 5.4 and d > 4.2) or (a > 45.2 and 4.4 < d < 8.1) or (abs(a - 7) < 9 and 3.3 < d < 6.9):
            continue
        L, h = r.uniform(0.06, 0.26), r.uniform(0.014, 0.04)
        t = r.normal(0, 0.35)
        k = clay[kinds[r.integers(len(kinds))]]
        v = np.array([[-L / 2, -1, -h / 2], [L / 2, -1, -h / 2], [L / 2, -1, h / 2], [-L / 2, -1, h / 2], [-L / 2, 1, -h / 2], [L / 2, 1, -h / 2], [L / 2, 1, h / 2], [-L / 2, 1, h / 2]])
        v[:, 1] *= 0.06
        v[:, 1] -= 0.03
        bend = v[:, 0] ** 2 * r.uniform(0, 3.0)
        v[:, 2] += bend
        q = v.copy()
        q[:, 0], q[:, 2] = v[:, 0] * cos(t) - v[:, 2] * sin(t) + a, v[:, 0] * sin(t) + v[:, 2] * cos(t) - d
        B.add(q, [[0, 1, 2, 3], [3, 2, 6, 7], [0, 4, 5, 1], [1, 5, 6, 2], [0, 3, 7, 4]], k)
# brick rubble under the road at 4 m
for _ in range(300):
    a, d = r.uniform(-1.6, 15.4), r.uniform(4.05, 4.75)
    L, h, t = r.uniform(0.1, 0.32), r.uniform(0.05, 0.11), r.normal(0, 0.5)
    k = clay[2] if r.random() < 0.6 else clay[r.integers(0, 2)]
    c_, s_ = cos(t), sin(t)
    p = np.array([[-L / 2, -h / 2], [L / 2, -h / 2], [L / 2, h / 2], [-L / 2, h / 2]]) @ np.array([[c_, s_], [-s_, c_]]) + [a, -d]
    v = np.array([[*q[:1], -0.07 - r.uniform(0, 0.05), q[1]] for q in p] + [[*q[:1], 0.1, q[1]] for q in p])
    B.add(v, [[0, 1, 2, 3], [3, 2, 6, 7], [0, 4, 5, 1], [1, 5, 6, 2], [0, 3, 7, 4]], k)
# pots, whole in section
for a, d, w, k in ((-5.3, 8.5, 0.34, 4), (18.2, 8.42, 0.42, 3), (28.6, 6.42, 0.3, 0), (-46.5, 0.7, 0.24, 4), (0.6, 11.2, 0.4, 3), (29.0, 13.1, 0.46, 0), (-4.6, 13.15, 0.36, 3), (27.9, 4.5, 0.32, 4), (-6.6, 1.2, 0.3, 4)):
    t = np.linspace(0, tau, 21)
    pr = [(0.45, 0), (0.75, 0.12), (1.0, 0.5), (0.95, 0.85), (0.62, 1.12), (0.55, 1.2), (0.66, 1.28)]
    B.grid(np.array([[[a + w * q * np.cos(u_), -0.02 + 0.5 * w * q * np.sin(u_), -d + w * h_] for u_ in t] for q, h_ in pr]), clay[k], flip=True)
add(B, "Finds")

# Z1: the Ming arch, its paving at 4.3 m
B = Build()
bx, span = 23.2, 5.8
R_ = span / 2
yb = -4.3 - 0.42 - 0.75 - R_ + 0.55
n = 27
for ring, (r0, r1) in enumerate(((R_, R_ + 0.36), (R_ + 0.38, R_ + 0.74))):
    m_ = n + ring * 3
    for i in range(m_):
        a0, a1 = pi * (i + 0.06) / m_, pi * (i + 0.94) / m_
        o = r.uniform(-0.012, 0.012)
        p = [(bx + q * cos(t), yb + q * sin(t)) for q, t in ((r0, a0), (r1, a0), (r1, a1), (r0, a1))]
        v = np.array([[p_[0], -0.13 + o, p_[1]] for p_ in p] + [[p_[0], 0.2, p_[1]] for p_ in p])
        B.add(v, [[3, 2, 1, 0], [2, 3, 7, 6], [1, 5, 4, 0], [1, 2, 6, 5], [0, 4, 7, 3]], "brick")
for i in range(9):  # courses of the abutments below the springing
    for sx in (-1, 1):
        for k in range(2):
            a = bx + sx * (R_ + 0.02 + k * 0.4)
            a0, a1 = sorted((a, a + sx * 0.38))
            B.box((a0, -0.12 + r.uniform(-0.01, 0.01), yb - 0.13 * (i + 1) * 1.6), (a1, 0.2, yb - 0.13 * i * 1.6 - 0.015), "brick")
for a in np.arange(bx - 4.4, bx + 4.3, 0.98):  # paving slabs
    B.box((a, -0.16 + r.uniform(-0.02, 0.02), -4.3 - 0.4), (a + 0.95, 0.2, -4.3 + r.uniform(-0.02, 0.01)), "ashlar")
add(B, "Bridge")

# Zn: sixteen carved courses standing on plain ones (the relief: carve.py)
B = Build()
zt, zb, zc = -6.8, -6.8 - 5.3, -6.8 - 3.3
stone = Net("Carved stone")
f = stone.noise(5, detail=9, rough=0.72)
sc = stone.ramp(f, [(0.3, srgb("#8b8576")), (0.55, srgb("#b0a996")), (0.75, srgb("#cbc3ae"))])
sc = stone.mix(stone.math("MULTIPLY", stone.span(stone.noise(1.4, detail=7, rough=0.7), 0.48, 0.66), 0.6), sc, srgb("#8d6f4e"))
q = stone.done(sc, 0.85, stone.bump(f, 0.008, 0.8), 0.2)
X0, X1 = 28.7, 34.7
cv = np.load(OUT / "carve.npy").astype("f")
rows = np.concatenate([np.linspace(zt, zc, 17), np.linspace(zc, zb, 6)[1:]])
hh, ww = int((zt - zb) * 90), int((X1 - X0) * 90)
zz = np.linspace(zt, zb, hh)[:, None] * np.ones((1, ww))
xx = np.linspace(X0, X1, ww)[None, :] * np.ones((hh, 1))
ii = np.clip(((zt - zz) / 3.3 * (cv.shape[0] - 1)), 0, cv.shape[0] - 1).astype(int)
jj = np.clip((0.09 + 0.86 * (xx - X0) / (X1 - X0)) * (cv.shape[1] - 1), 0, cv.shape[1] - 1).astype(int)
rel = np.where(zz > zc, cv[ii, jj], 0) * 0.11
for a in rows[1:-1]:  # joints: beds, then uprights that break from course to course
    rel -= 0.04 * np.exp(-(((zz - a) / 0.012) ** 2))
for k, (a, c_) in enumerate(zip(rows[:-1], rows[1:])):
    inn = (zz < a) & (zz >= c_)
    for v in np.arange(X0 + (k % 2) * 0.45 + r.uniform(0, 0.2), X1, 0.92):
        rel -= 0.04 * np.exp(-(((xx - v) / 0.012) ** 2)) * inn
    rel += r.normal(0, 0.006) * inn
chip = r.random((hh, ww)) * 0.004
B.grid(np.stack([xx, -0.16 - rel - chip, zz], -1), q)
B.box((X0, -0.15, zb), (X1, 0.2, zt), q)
add(B, "Bank", (q,))

cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye"))
S.collection.objects.link(cam)
S.camera = cam
cam.data.type, cam.data.ortho_scale = "ORTHO", W
cam.location, cam.rotation_euler = (0, -30, -D / 2), (pi / 2, 0, 0)
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
S.collection.objects.link(sun)
sun.data.energy, sun.data.color, sun.data.angle = 6.6, srgb("#fff0d8"), 0.02
sun.rotation_euler = Vector((0.62, 0.42, -0.66)).to_track_quat("-Z", "Y").to_euler()
w = S.world = bpy.data.worlds.new("Sky")
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (*srgb("#cfd9e6"), 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.72
S.render.resolution_x, S.render.resolution_y = int(W * PX), int(D * PX)
S.view_settings.view_transform = "Standard"
S.render.image_settings.file_format = "PNG"
S.render.filepath = str(OUT / "cut.png")
if ONLY == "t1":
    cam.data.ortho_scale, cam.location.x = 46, cx
    S.render.resolution_x, S.render.filepath = 46 * PX, str(OUT / "cut-t1.png")
bpy.ops.render.render(write_still=True)
print("cut", S.render.resolution_x, S.render.resolution_y)
