"""valley.py name css_width scale up mountains half_km east north floor top "(axis east, axis north)" middle [dark]:
a valley cut across at one of the measured sections (metres from Shigu), seen along its length. The axis runs across
the page from left to right; `middle` moves the opening to the middle of the page."""
import ast, sys, time, json; from land import *
from PIL import Image
t0 = time.time(); D = Dem(box=(-30000, -62000, 34000, 64000)); a_ = sys.argv; TAG = a_[1]; CSS, K, UP, MT, HALF, E0, N_0, BASEZ, TOP = map(float, a_[2:11]); DARK = 'dark' in a_
ax = np.array(ast.literal_eval(a_[11])); ax = ax/np.hypot(*ax); fw = np.array([-ax[1], ax[0]])               # ax: across the page, left to right (east, north); fw: away from the reader
SS = 2; W = int(CSS*K); S = W*SS; ds = 2*HALF*1000/S; MIDT = float(a_[12]); t = MIDT-HALF*1000+ds*(np.arange(S)+.5); dd = 6.; d = np.arange(0, 8400, dd)
E = E0+ax[0]*t+fw[0]*d[:, None]; NN = N_0+ax[1]*t+fw[1]*d[:, None]; z = D.at(E, NN); wat = D.at(E, NN, 'w'); cell = (dd, ds)
z = G(z, (18/dd, 18/ds)); g0 = z[0].copy()
_g = np.hypot(*np.gradient(G(z, (30/dd, 30/ds)), *cell)); grove = np.clip((noise(z.shape, (150/dd, 150/ds), 21)*.55+noise(z.shape, (45/dd, 45/ds), 22)*.35+_g*3.0-.75)*2.2, 0, 1)          # woods on the steeper ground, in patches
crown = noise(z.shape, (3.9/dd, 3.1/ds), 12); crown = np.maximum(crown+.45, 0)*3.6; canopy = grove*np.clip(crown, 0, 9)*(.8+.25*np.clip(noise(z.shape, (40/dd, 40/ds), 23), -1.5, 1.5))*np.clip(d/60, 0, 1)[:, None]
st, slope = streaks(z, cell, 3, 26, 5.5); n3, n4, n5 = (noise(z.shape, (q_/dd, q_/ds), k_) for q_, k_ in ((60, 31), (26, 32), (12, 33))); st = G(st, 1.2); st /= st.std(); cg = np.gradient(canopy, axis=1)/ds*.55+np.gradient(canopy, axis=0)/dd*.35; cs = np.clip(cg/.55, -1, 1); zf = z+(st*2.2+n3*3.6+n4*2.0+n5*.8)*np.clip(slope*2.2-.10, 0.04, 1.1)
big, mid = G(z, (190/dd, 190/ds)), G(z, (45/dd, 45/ds)); sun = np.array([-.40, -.70, .59]); sun /= np.linalg.norm(sun); ha = np.hypot(*sun[:2])
Lb, Lm, Lf = light(big, cell, 2.6, sun), light(mid, cell, 2.0, sun), light(zf, cell, 1.25, sun)
q = slice(None, None, 3); sh = ndi.zoom(G(shadow(mid[q, q], (dd*3, ds*3), 1.0, sun[:2]/ha, .52, 4500), 2), 3, order=1)[:z.shape[0], :z.shape[1]]; sh = np.pad(sh, [(0, z.shape[0]-sh.shape[0]), (0, z.shape[1]-sh.shape[1])], mode='edge'); ao = np.clip((z-G(z, (130/dd, 130/ds)))/38, -1, 1)
lum = .32*Lb+.34*Lm+.34*Lf; lum = np.clip((lum+.05)/.97, 0, 1)*(1-.46*sh)+.13*ao
r = np.random.default_rng(11); f2 = lambda s_, k: (lambda q_: q_/q_.std())(G(np.random.default_rng(k).standard_normal(z.shape).astype('f4'), s_)); wood = grove
h = z-BASEZ; el = np.clip(h/900, 0, 1); lum = np.clip(.5+(lum-.5)*(.92+.3*el)*1.42, 0, 1); lum = np.clip(lum*(1-.20*wood)+wood*(cs*(.10+.26*lum)+(np.clip(canopy/5, 0, 1.5)-.7)*(.05+.14*lum)), 0, 1)
LIT = [(0, '#bfbba6'), (.25, '#c6bc9f'), (.55, '#d2c4a5'), (1, '#efe6d3')]; DIM = [(0, '#4f5d55'), (.35, '#455156'), (1, '#525a72')]
v = noise(z.shape, (60/dd, 60/ds), 5)*.05+noise(z.shape, (190/dd, 190/ds), 6)*.07; lit, dim = ramp(el+v, LIT), ramp(el+v, DIM); green = np.array([.70, .77, .66]); lit = lit*(1-wood[..., None]*.75*(1-green)); dim = dim*(1-wood[..., None]*.8*(1-green)); col = mix(dim, lit, lum**1.05)
# fields on the flat: strips of slightly different tone
flat = np.clip(1-slope*9, 0, 1)*np.clip(1-h/70, 0, 1); pa = noise(z.shape, (22/dd, 70/ds), 41); pb = noise(z.shape, (55/dd, 16/ds), 42); col = col*(1+(.030*np.sign(pa)+.026*np.sign(pb))[..., None]*flat[..., None])
wet = G((np.clip(wat*1.7-.45, 0, 1)*(h < 14)).astype('f4'), 1.2); wet = np.clip((G(wet, (20/dd, 20/ds))-.42)*7, 0, 1); canopy *= 1-wet; far = np.clip(d/3500, 0, 1)[:, None]
jade = hx('#628f88')+far[..., None]*(hx('#b9cec7')-hx('#628f88')); shine = np.clip(.016*noise(z.shape, (14/dd, 170/ds), 51), -.03, .035); col = mix(col, np.broadcast_to(jade, col.shape)+shine[..., None], wet)
paper = hx('#14161b') if DARK else hx('#ebe7e1'); air = hx('#2a303e') if DARK else hx('#dcdde0')
if DARK: col = np.clip(col*.70, 0, 1)**1.18*np.array([.93, 1.0, 1.10]); col = mix(col, col.mean(-1, keepdims=True)*np.array([.86, 1.04, 1.06]), wet*.45)
hz = 1-np.exp(-(np.maximum(d-500, 0)/4300)**1.2); hz = np.clip(hz[:, None]+.10*np.clip(1-h/220, 0, 1)*np.clip(d[:, None]/1800, 0, 1), 0, .92); col = mix(col, air+(paper-air)*np.clip(d/7500, 0, 1)[:, None, None], hz)
px = 1/ds; py = px*UP; tilt = .30*px; UND = 62.; y = (g0-BASEZ+UND)*py+(z+canopy-g0)*px*MT+d[:, None]*tilt*np.exp(-d[:, None]/6000); H = int((TOP+UND)*py/SS)*SS
Q = project(y, H); rgb = pick(col, Q); a = (~np.isnan(Q)).astype('f4')*np.clip((d[-1]-np.nan_to_num(Q)*dd)/3000, 0, 1)
gy = (g0-BASEZ+UND)*py; rows = np.arange(H)[:, None]+.5; cut = rows < gy[None]; dep = (gy[None]-rows)/SS/K                       # depth in page pixels
nr = lambda s_, sd: (lambda q_: q_/q_.std())(G(np.random.default_rng(sd).standard_normal((H, S)).astype('f4'), s_)); u = K/2
fine, grit, vert, cloud = nr(.7*u, 4), nr((1.5*u, 1.7*u), 8), nr((60*u, .9*u), 9), nr(60*u, 10); soil = np.exp(-dep/7); deep = 1-np.exp(-dep/55)
tone = .50+.20*deep+.048*fine*(1-.4*deep)+.032*grit*(1+2.2*soil)*(1-.4*deep)+.018*vert+.018*cloud-.24*np.exp(-dep/2)-.12*soil; tone -= .20*np.clip(grit-1.7+.8*soil, 0, 1)*(1-.5*deep)
FACE = [(0, '#3a3129'), (.35, '#86775f'), (.6, '#bfae95'), (.8, '#d8ccb9'), (1, '#ebe4d8')] if not DARK else [(0, '#0f0d0b'), (.35, '#37322b'), (.6, '#4d473d'), (.8, '#5a5348'), (1, '#6e6658')]
face = ramp(np.clip(tone, 0, 1), FACE); fade = np.clip(rows/(UND*py*.98), 0, 1)**1.1; rgb = np.where(cut[..., None], face, rgb); a = np.where(cut, fade*(1-.12*deep), a)
sl = np.sqrt(1+np.gradient(gy)**2); line = np.clip(1.15*u*SS/2+.6-np.abs(rows-gy[None])/sl, 0, 1)*.85; wl = (wet[0] > .5)[None]; rgb = mix(rgb, np.where(wl[..., None], hx('#2f7f78') if not DARK else hx('#6fc0b4'), hx('#2b2620') if not DARK else hx('#cfc6b6')), line); a = np.maximum(a, line*.85)
side = np.clip(np.minimum(np.arange(S), S-1-np.arange(S))/(46*K*SS), 0, 1); a = a*(side**2*(3-2*side))[None]; top = np.clip((H-rows[:, 0])/(40*K*SS), 0, 1); a = a*(top**2*(3-2*top))[:, None]
rgb, a = rgb[::-1], a[::-1]; im = save(f'{TAG}.png', rgb, a, (W, H//SS))
def edges(h_):
    k0 = np.nonzero(np.abs(t) <= 600)[0]; k = k0[np.argmin(g0[k0])]; lev = BASEZ+h_; l = k; r_ = k
    while l > 0 and g0[l] <= lev: l -= 1
    while r_ < S-1 and g0[r_] <= lev: r_ += 1
    return float(t[l]), float(t[r_])
ii = np.linspace(0, S-1, 240).astype(int); json.dump(dict(mid=MIDT, line=[[round(float(t[i]-MIDT), 1), round(float(g0[i]-BASEZ), 1)] for i in ii], w=CSS, h=round(H/SS/K, 1), floor=round((H-UND*py)/SS/K, 2), px=round(CSS/(2*HALF*1000), 5), py=round(py/SS/K, 5), edges={str(k): [round(x-MIDT) for x in edges(k)] for k in (50, 100, 200)}), open(f'{TAG}.json', 'w')); print(TAG, im.size, round(time.time()-t0, 1), open(f'{TAG}.json').read()[-190:])
