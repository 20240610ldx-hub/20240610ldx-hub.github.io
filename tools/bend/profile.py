"""profile.py name css_width north south up mountains scale [dark]: the wide valley from the river to the lake, cut open"""
import sys, time, json; from land import *
from PIL import Image
from scipy.interpolate import PchipInterpolator
t0 = time.time(); D = Dem(); L = np.load(WORK+'/lines.npz'); V = L['valley'][:, :2]-O; J = L['jinsha_down'][:, :2]-O
TAG, CSS, N1, N0, UP, MT, K = sys.argv[1], *map(float, sys.argv[2:8]); DARK = 'dark' in sys.argv; N1, N0 = N1*1000, N0*1000
SS = 2; W = int(CSS*K); S = W*SS; ds = (N1-N0)/S; km = 1000/ds                                  # samples per km across
F = json.load(open(ROOT+'/src/data/forms/bend.json', encoding='utf-8'))
s_ = np.r_[0, np.cumsum(np.hypot(*np.diff(V, axis=0).T))]; s_ = s_/s_[-1]*45.5; f = np.array(F['floor']+F['beyond']); f[f[:, 0] == 12, 1] = F['sill']
j = J[(J[:, 1] > V[0, 1]+30)]; j = j[np.argsort(j[:, 1])]; nn = np.r_[j[::-1, 1], V[:, 1], V[-1, 1]-8000]; ee = np.r_[j[::-1, 0], V[:, 0], V[-1, 0]+400]; o = np.argsort(nn)
n = N1-ds/2-ds*np.arange(S); le = np.interp(n, nn[o], ee[o]); le = G(le, 330/ds)
along = np.where(n > V[0, 1], (V[0, 1]-n)/1000, np.interp(-n, -np.r_[V[:, 1], V[-1, 1]-3000], np.r_[s_, 48.5])); g0 = np.where(along < 0, 1815., PchipInterpolator(f[:, 0], f[:, 1])(np.clip(along, 0, f[-1, 0]))); g0 = G(g0, 60/ds)
d = np.arange(0, 13500, 16.); E = le[None]+d[:, None]; NN = np.broadcast_to(n, E.shape); z = D.at(E, NN); wat = D.at(E, NN, 'w'); cell = (16., ds)
near = 1-np.exp(-(d/420)**1.4); z = g0+np.where(z > g0, (z-g0)*np.maximum(near[:, None], .0), (z-g0)*.3)
st, slope = streaks(z, cell, 3, 18, .7); st2, _ = streaks(z, cell, 7, 12, .5); zf = z+(st*4.2+st2*2.6)*np.clip(slope*2.2-.12, 0, 1.2)      # ribs finer than the 30 m grid carries, for the light only
big, mid = G(z, (420/16, 420/ds)), G(z, (85/16, 85/ds)); sun = np.array([-.46, -.68, .57]); sun /= np.linalg.norm(sun); ha = np.hypot(*sun[:2])
Lb, Lm, Lf = light(big, cell, 5.5, sun), light(mid, cell, 3.4, sun), light(zf, cell, 2.0, sun)
sh = G(shadow(mid, cell, 1.0, sun[:2]/ha, .5, 6000), 2); ao = np.clip((z-G(z, (240/16, 240/ds)))/75, -1, 1)
lum = .34*Lb+.34*Lm+.32*Lf; lum = np.clip((lum+.05)/.97, 0, 1)*(1-.48*sh)+.15*ao
r = np.random.default_rng(11); leaf = G(r.standard_normal(z.shape).astype('f4'), .8); leaf /= leaf.std(); wood = np.clip(1-np.abs(z-2650)/640, 0, 1)*np.clip(slope*4-.25, 0, 1)*np.clip(.75+noise(z.shape, 16, 21)*.6, 0, 1); lum += leaf*.06*wood
el = np.clip((z-1800)/1500, 0, 1); lum = np.clip(.5+(lum-.5)*(.80+.42*el)*1.42, 0, 1)
LIT = [(0, '#b3b7a1'), (.3, '#beb797'), (.55, '#cfc09d'), (.8, '#e2d6bb'), (1, '#f5efe3')]; DIM = [(0, '#4d5c56'), (.35, '#445056'), (.7, '#485067'), (1, '#5f6482')]
v = noise(z.shape, 9, 5)*.05+noise(z.shape, 28, 6)*.06; lit, dim = ramp(el+v, LIT), ramp(el+v, DIM); green = np.array([.80, .87, .73]); lit = lit*(1-wood[..., None]*.6*(1-green)); dim = dim*(1-wood[..., None]*.7*(1-green))
col = mix(dim, lit, lum**1.05); wet = np.clip(wat*1.7-.4, 0, 1)*(slope < .12); wet = np.maximum(wet, ndi.maximum_filter(wet, (9, 5))*(z < g0+14)*(np.abs(g0-1815)+np.abs(z-1815) < 60)); w = G(wet.astype('f4'), .8)
jade = hx('#558b84')+np.clip(d/4500, 0, 1)[:, None, None]*(hx('#a9c9c0')-hx('#558b84')); col = mix(col, np.broadcast_to(jade, col.shape), w)
paper = hx('#14161b') if DARK else hx('#ebe7e1'); air = hx('#2a303e') if DARK else hx('#dcdde0')
if DARK: col = np.clip(col*.70, 0, 1)**1.18*np.array([.93, 1.0, 1.10]); col = mix(col, col.mean(-1, keepdims=True)*np.array([.86, 1.04, 1.06]), w*.45)
hz = 1-np.exp(-(np.maximum(d-1100, 0)/8000)**1.25); hz = np.clip(hz[:, None]+.12*np.clip(1-(z-g0)/240, 0, 1)*np.clip(d[:, None]/2500, 0, 1), 0, .9); col = mix(col, air+(paper-air)*np.clip(d/11000, 0, 1)[:, None, None], hz)
px = km/1000; py = px*UP; tilt = .34*px; BASE = 1590.; y = (g0-BASE)*py+(z-g0)*px*MT+d[:, None]*tilt*np.exp(-d[:, None]/14000)
H = int(np.ceil(y.max()/SS)+6)*SS; Q = project(y, H); rgb = pick(col, Q); a = (~np.isnan(Q)).astype('f4')*np.clip((d[-1]-np.nan_to_num(Q)*16)/4000, 0, 1)
gy = (g0-BASE)*py; rows = np.arange(H)[:, None]+.5; cut = rows < gy[None]; dep = (gy[None]-rows)/py*UP/12*(K*CSS/1912)      # about the same grain on every drawing
nr = lambda s_, sd: (lambda q: q/q.std())(G(np.random.default_rng(sd).standard_normal((H, S)).astype('f4'), s_)); t = K/2
fine, grit, vert, cloud = nr(.7*t, 4), nr((1.5*t, 1.7*t), 8), nr((60*t, .9*t), 9), nr(60*t, 10)
soil = np.exp(-dep/26); deep = 1-np.exp(-dep/190); tone = .50+.20*deep+.048*fine*(1-.4*deep)+.032*grit*(1+2.2*soil)*(1-.4*deep)+.018*vert+.018*cloud-.24*np.exp(-dep/7)-.12*soil; tone -= .20*np.clip(grit-1.7+.8*soil, 0, 1)*(1-.5*deep)
FACE = [(0, '#3a3129'), (.35, '#86775f'), (.6, '#bfae95'), (.8, '#d8ccb9'), (1, '#ebe4d8')] if not DARK else [(0, '#0f0d0b'), (.35, '#37322b'), (.6, '#4d473d'), (.8, '#5a5348'), (1, '#6e6658')]
face = ramp(np.clip(tone, 0, 1), FACE); lev = (F['river']-BASE)*py; keep = np.clip(rows[:, 0]/lev, 0, 1)**1.3; over = np.clip((rows[:, 0]-lev)/2, 0, 1)
fa = (over+(1-over)*.42*keep)[:, None]*(1-.30*deep*over[:, None]); rgb = np.where(cut[..., None], face, rgb); a = np.where(cut, fa, a)
line = np.clip(1.1*t+.6-np.abs(rows-gy[None]), 0, 1)*.85; river = (along < 0)[None]; rgb = mix(rgb, np.where(river[..., None], hx('#2f7f78') if not DARK else hx('#6fc0b4'), hx('#2b2620') if not DARK else hx('#cfc6b6')), line); a = np.maximum(a, line*.85)
side = np.clip(np.minimum(np.arange(S), S-1-np.arange(S))/(34*K*SS), 0, 1); a = a*(side**2*(3-2*side))[None]
rgb, a = rgb[::-1], a[::-1]; im = save(f'{TAG}.png', rgb, a, (W, H//SS))
# where things stand on the page, in its own pixels: for the lettering
X = lambda north: (N1-north)/(N1-N0)*CSS; Y = lambda m: (H-(m-BASE)*py)/SS/K; at = lambda k: float(np.interp(k, along, n))
json.dump(dict(w=CSS, h=round(H/SS/K, 1), river=round(Y(F['river']), 1), sill=[round(X(at(12)), 1), round(Y(F['sill']), 1)], m=round(py/SS/K, 5), km=round(CSS/(N1-N0)*1000, 3), floor=[[k, round(X(at(k)), 1), round(Y(float(np.interp(k, f[:, 0], f[:, 1]))), 1)] for k in (0, 2, 4, 6, 8, 10, 12, 14, 17, 20, 23, 26.6, 30, 35, 40.3, 44.5, 45.5) if N0 < at(k)]), open(f'{TAG}.json', 'w')); print(TAG, im.size, round(time.time()-t0, 1), open(f'{TAG}.json').read())
