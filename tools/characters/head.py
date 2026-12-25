"""Vẽ da (màu theo vị trí 3D trên cơ thể, trải lên uv của bộ mẫu) và dựng tóc bằng thẻ."""
import numpy as np
from PIL import Image, ImageDraw
from human import *
from outfit import sm, SIDE, HAIR, SKIN
SZ = 1024
def noise3(p, seed=0):  # nhiễu giá trị 3 chiều, trơn
    i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): h = ((i[..., 0] + a) * 73856093 ^ (i[..., 1] + b) * 19349663 ^ (i[..., 2] + c) * 83492791 ^ seed * 2654435761) & 0x7fffffff; h = (h ^ (h >> 13)) * 1274126177 & 0x7fffffff; o = o + (h / 0x7fffffff) * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return o
fbm = lambda p, n=4, s=0: sum(noise3(p * 2 ** k, s + k) * .5 ** k for k in range(n)) / sum(.5 ** k for k in range(n))
_b = {}
def bake(B):
    """Ảnh vị trí: mỗi điểm ảnh uv ứng với tam giác nào, toạ độ trọng tâm ra sao"""
    if 'id' not in _b:
        f = B.G['body']; F, FT = B.F[f], B.FT[f]; tri = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); tt = np.concatenate([FT[:, [0, 1, 2]], FT[:, [0, 2, 3]]]); im = Image.new('I', (SZ, SZ), -1); d = ImageDraw.Draw(im); uv = B.T[tt] * SZ; uv[..., 1] = SZ - uv[..., 1]
        for i, t in enumerate(uv): d.polygon([tuple(x) for x in t], fill=i)
        a = np.array(im); y, x = np.nonzero(a >= 0); i = a[y, x]; q = np.stack([x + .5, y + .5], 1); A, C, D = uv[i, 0], uv[i, 1], uv[i, 2]; e0, e1, e2 = C - A, D - A, q - A; den = e0[:, 0] * e1[:, 1] - e1[:, 0] * e0[:, 1]; den = np.where(np.abs(den) < 1e-9, 1e-9, den); v = (e2[:, 0] * e1[:, 1] - e1[:, 0] * e2[:, 1]) / den; w = (e0[:, 0] * e2[:, 1] - e2[:, 0] * e0[:, 1]) / den; b = np.clip(np.stack([1 - v - w, v, w], 1), 0, 1); b /= b.sum(1, keepdims=True); _b.update(id=tri[i], b=b, y=y, x=x)
    return _b
def mask(name, sides=('',)):  # vùng mặt lấy từ chính các bản nặn của bộ mẫu
    m = 0
    for s in sides: d = np.linalg.norm(target(name.replace('*', s)), axis=1); m = np.maximum(m, d / max(d.max(), 1e-9))
    return m
def hairline(B, p):
    """>0 ở vùng mọc tóc. p: điểm trên da đầu"""
    e = (B.j('mat_t') + B.j('mat_p')) / 2; k = B.o['cao'] / 1.73; x, y, z = np.abs(p[..., 0]) / k, (p[..., 1] - e[1]) / k, (p[..., 2] - B.j('dau')[2]) / k; fr = np.interp(x, [0, .03, .05, .062, .075], [.062, .060, .050, .030, .0]); th = np.where(z > .030, fr, np.interp(z, [-.10, -.045, -.010, .012, .030], [-.075, -.060, .006, .004, .0])); return y - th

def paint(B, o):
    """o: da (màu sRGB 0..255), toc, may (dày lông mày), rau (0..1), do (độ đỏ)"""
    b = bake(B); mixv = lambda a: (a[b['id']] * b['b'][..., None]).sum(1) if a.ndim == 2 else (a[b['id']] * b['b']).sum(1); f = B.F[B.G['body']]; Nn = normals(B.V, f); P, N = mixv(B.V), mixv(Nn); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); W = B.W; g = lambda *n: mixv(sum(W[:, BI[x]] for x in n)); hd = np.clip(g('dau', 'ham', 'mat_t', 'mat_p'), 0, 1); base = np.array(o['da'], float) / 255; lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); C = np.tile(lin(base), (len(P), 1)); gl = np.full(len(P), .30); n1, n2, n3 = fbm(P * 38, 4), fbm(P * 150, 3, 5), fbm(P * 700, 2, 9); mul = lambda m, c, k=1.: (lambda m: C * (1 - m) + C * np.array(c) * m)((m * k)[:, None]); eT, eP = B.j('mat_t'), B.j('mat_p'); e = (eT + eP) / 2; k = B.o['cao'] / 1.73; X, Y, Z = np.abs(P[:, 0]) / k, (P[:, 1] - e[1]) / k, (P[:, 2] - e[2]) / k
    C = C * (1 + (n1 - .5)[:, None] * [.16, .22, .24] + (n2 - .5)[:, None] * [.08, .12, .12] + (n3 - .5)[:, None] * .05); red = o.get('do', 1.)
    ch = mixv(mask('cheek/*-cheek-volume-incr', 'lr')); C = mul(np.clip(ch, 0, 1) ** 1.5 * hd * .55 * red, [1.05, .80, .78]); nose = np.exp(-((X / .016) ** 2 + ((Y + .043) / .016) ** 2)) * (Z > .01) * hd; C = mul(nose * .5 * red, [1.05, .80, .76]); ear = sm(.55, .9, mixv(mask('ears/*-ear-trans-up', 'lr'))); C = mul(np.clip(ear, 0, 1) * .45, [1.10, .74, .70]); fore = sm(.02, .05, Y) * hd * (Z > -.02); C = mul(fore * .3, [1.03, 1.0, .92]); under = np.exp(-(((X - .031) / .016) ** 2 + ((Y + .014) / .0075) ** 2)) * (Z > -.02) * hd; C = mul(under * .45, [.86, .78, .80])
    mm = lambda *n: np.max([mask('mouth/mouth-' + x) for x in n], axis=0); up, lo = mixv(mm('upperlip-volume-incr', 'upperlip-height-incr', 'upperlip-ext-up')), mixv(mm('lowerlip-volume-incr', 'lowerlip-height-incr', 'lowerlip-ext-down')); lip = np.maximum(sm(.30, .62, up), sm(.34, .66, lo)) * hd; lc = lin(np.array(o.get('moi', [158, 92, 84]), float) / 255) * (1 + (fbm(P * [900, 120, 300], 2, 3) - .5)[:, None] * .35); C = C * (1 - lip[:, None] * .82) + lc * lip[:, None] * .82; gl = gl * (1 - lip) + .62 * lip
    rau = o.get('rau', .25); j = (np.exp(-((X / .026) ** 2 + ((Y + .063) / .010) ** 2)) + np.exp(-((X / .030) ** 2 + ((Y + .098) / .020) ** 2)) * .8 + .35 * sm(.02, .05, X) * sm(-.06, -.09, Y) * sm(-.10, -.02, Z)) * hd * (1 - lip) * (Z > -.075); dots = (noise3(P * 2600, 21) > .62).astype(float); C = mul(np.clip(j, 0, 1) * rau * (.45 + .55 * dots), [.56, .57, .62])
    # lông mày: sợi nằm chéo ra ngoài
    x0, x1 = .0125, .0560; t = np.clip((X - x0) / (x1 - x0), 0, 1); yc = np.interp(t, [0, .25, .62, 1], [.0175, .0215, .0255, .0180]) + o.get('may_cao', 0); th = o.get('may', 1.) * .0052 * np.interp(t, [0, .12, .5, .8, 1], [.62, 1, .92, .62, .25]); d = (Y - yc) / th; a = np.interp(t, [0, .3, 1], [1.15, .62, -.20]); u = X * np.cos(a) + Y * np.sin(a); v = -X * np.sin(a) + Y * np.cos(a); st = noise3(np.stack([u * 330 + n2 * 2, v * 1500 + n2 * 3, X * 0 + 3], 1), 31); br = np.clip(1.25 - np.abs(d) ** 2.2, 0, 1) * sm(-.0015, .002, X - x0) * sm(-.002, .003, x1 - X) * (Z > -.045) * hd; ba = np.clip(br * (.50 + .9 * st * (st > .35)), 0, 1); hc = lin(np.array(o['toc'], float) / 255); C = C * (1 - ba[:, None]) + hc * 1.1 * ba[:, None]; gl *= 1 - ba * .5
    lid = np.exp(-(((X - .031) / .018) ** 2)) * np.exp(-((Y - .0085) / .0045) ** 2) * (Z > -.02) * hd; C = mul(lid * .35, [.80, .72, .72]); hl = sm(-.006, .010, hairline(B, P)) * hd * (1 - np.clip(ear * 1.4, 0, 1)); C = C * (1 - hl[:, None] * .80) + hc * (1 + .5 * (n3 - .5))[:, None] * hl[:, None] * .80; gl *= 1 - hl * .6
    for s, q in SIDE:  # bàn tay: lòng bàn hồng sáng, khớp ngón sậm, móng
        h = np.clip(g(*[n for n in BI if n.endswith(s) and n[:3] in ('ban', 'cai', 'tro', 'giu', 'nha', 'ut1', 'ut2')]), 0, 1); A = B.j('giua1' + s) - B.j('ban' + s); L = B.j('ut1' + s) - B.j('tro1' + s); back = np.cross(A, L) * -q; back /= np.linalg.norm(back); back = back if back[1] > 0 else -back; f = N @ back; C = mul(h * sm(.1, -.5, f), [1.12, 1.02, .98], .8); gl = gl * (1 - h * .3)
        for n in ('cai', 'tro', 'giua', 'nhan', 'ut'):
            T, J2, J1 = B.tip[n + '2' + s], B.j(n + '2' + s), B.j(n + '1' + s); ax = T - J2; ln = np.linalg.norm(ax); ax /= ln; r = P - T; al = r @ ax; pr = np.linalg.norm(r - al[:, None] * ax, axis=1); side_ = np.cross(ax, back); nd = N @ (back if n != 'cai' else (back * .55 + np.array([q, 0, 0]) * .2 + np.array([0, 0, .6])) / 1.0); na = sm(-.0135, -.0115, al) * sm(.35, .62, nd) * (pr < .012) * h; C = C * (1 - na[:, None] * .7) + lin(np.array([226, 176, 160]) / 255.) * na[:, None] * .7; gl = gl * (1 - na) + .55 * na
            for J in (J1, J2): C = mul(np.exp(-(np.linalg.norm(P - J, axis=1) / .009) ** 2) * sm(0, .5, f) * h * .45, [.88, .70, .68])
    im = np.zeros((SZ, SZ, 4), np.float32); w = np.zeros((SZ, SZ), np.float32); s8 = np.where(np.clip(C, 0, 1) <= .0031308, np.clip(C, 0, 1) * 12.92, 1.055 * np.clip(C, 1e-9, 1) ** (1 / 2.4) - .055); im[b['y'], b['x'], :3] = s8; im[b['y'], b['x'], 3] = np.clip(gl, 0, 1); w[b['y'], b['x']] = 1
    for _ in range(10):  # loang ra ngoài mép uv
        a, c = im * w[..., None], w.copy(); s = sum(np.roll(a, (dy, dx), (0, 1)) for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0))); n = sum(np.roll(c, (dy, dx), (0, 1)) for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0))); q = (w == 0) & (n > 0); im[q] = s[q] / n[q, None]; w[q] = 1
    m = w == 0; im[m] = [*(base), .3]; return Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')

def hair(B, o, seed=1):
    """Tóc: mũ tóc sát da đầu + các thẻ mọc theo hướng chải. o: dai(p) độ dài, chai(p) hướng chải, phong độ bồng, so số thẻ, rong bề rộng"""
    R = np.random.default_rng(seed); m = B.sub(B.G['body']); hw = m.W[:, BI['dau']]; h = hairline(B, m.V); ear = mask('ears/*-ear-trans-up', 'lr')[m.src]; ok = (hw > .6) & (h > -.004) & (ear < .5); cap = m.pick(ok[m.F].all(1)); N = cap.N(); hh = hairline(B, cap.V); lift = o.get('nen', .006) * sm(-.002, .022, hh); cap.V += N * lift[:, None] + N * .0008; cap.uv = np.stack([cap.V[:, 0] * 4 + cap.V[:, 2] * 3, cap.V[:, 1] * 2], 1); cap.uv = cap.uv - np.floor(cap.uv); cap.W = one(cap.n, ('dau', 1)); parts = [(cap, HAIR, 0, np.clip(lift / .10, 0, 1))]
    tr = np.concatenate([cap.F[:, [0, 1, 2]], cap.F[:, [0, 2, 3]]]); a = cap.V[tr]; ar = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); n = o['so']; pk = R.choice(len(tr), n, p=ar / ar.sum()); r = np.sqrt(R.random(n)); q = R.random(n); bc = np.stack([1 - r, r * (1 - q), r * q], 1); P = (a[pk] * bc[..., None]).sum(1); Nn = (N[tr[pk]] * bc[..., None]).sum(1); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True); order = np.argsort(P[:, 1]); P, Nn = P[order], Nn[order]
    t = cKDTree(m.V[hw > .5]); hv = m.V[hw > .5]; hn = m.N()[hw > .5]; e = (B.j('mat_t') + B.j('mat_p')) / 2; k = B.o['cao'] / 1.73; loc = lambda p: np.stack([p[..., 0] / k, (p[..., 1] - e[1]) / k, (p[..., 2] - B.j('dau')[2]) / k], -1); V, F, U, Of = [], [], [], []; K = 6
    for i in range(n):
        p, nn = P[i].copy(), Nn[i]; l = loc(p); ln = o['dai'](l) * (.78 + .44 * R.random()); fl = np.array(o['chai'](l), float) + R.normal(0, o.get('roi', .16), 3); fl -= nn * (fl @ nn); fl /= max(np.linalg.norm(fl), 1e-6); d = nn * o.get('phong', .6) + fl; d /= np.linalg.norm(d); w0 = o.get('rong', .011) * (.75 + .5 * R.random()); lay = .002 + .010 * R.random() * min(1, ln / .05); c = [p - nn * .002]; side = [np.cross(d, nn)]
        for s in range(1, K):
            step = ln / (K - 1); p = c[-1] + d * step; dd, j = t.query(p, k=3); w = 1 / np.maximum(dd, 1e-4); w /= w.sum(); q0 = (hv[j] * w[:, None]).sum(0); n0 = (hn[j] * w[:, None]).sum(0); n0 /= np.linalg.norm(n0); hgt = (p - q0) @ n0; need = lay * min(1, s / 2.) + .0015
            if hgt < need: p = p + n0 * (need - hgt)
            c.append(p); d = p - c[-2]; d /= max(np.linalg.norm(d), 1e-6); f2 = np.array(o['chai'](loc(p)), float); f2 -= n0 * (f2 @ n0); d = d * .62 + f2 / max(np.linalg.norm(f2), 1e-6) * .42 - n0 * o.get('om', .22) + np.array([0, -o.get('nang', .10), 0]); d /= np.linalg.norm(d); side.append(np.cross(d, n0))
        c = np.array(c); side = np.array(side); side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-6); wd = w0 * np.interp(np.linspace(0, 1, K), [0, .15, .6, 1], [.7, 1, .9, .28]); tile = R.integers(0, 4); b0 = len(V) and sum(len(x) for x in V); vv = np.concatenate([c - side * wd[:, None] / 2, c + side * wd[:, None] / 2]); V.append(vv); U.append(np.concatenate([np.stack([np.full(K, tile / 4 + .01), np.linspace(.02, .98, K)], 1), np.stack([np.full(K, tile / 4 + .24), np.linspace(.02, .98, K)], 1)])); F += [[b0 + s, b0 + K + s, b0 + K + s + 1, b0 + s + 1] for s in range(K - 1)]; dd, j = t.query(vv); Of.append(np.clip(((vv - hv[j]) * hn[j]).sum(1) / .10, 0, 1))
    g = new(np.concatenate(V), F, one(sum(len(x) for x in V), ('dau', 1)), np.concatenate(U)); g.nrm = None; dd, j = t.query(g.V, k=4); w = 1 / np.maximum(dd, 1e-4); w /= w.sum(1, keepdims=True); g.nrm = (hn[j] * w[..., None]).sum(1); parts.append((g, HAIR, 1., np.concatenate(Of))); return parts

# kiểu tóc: l = (x sang trái, y từ mắt lên, z từ tâm đầu ra trước)
def style(name):
    top = lambda l: float(sm(.045, .085, l[1])); fr = lambda l: float(sm(.02, .07, l[2])); sd = lambda l: float(sm(.045, .075, abs(l[0])))
    if name == 'mai_thang': return dict(so=430, dai=lambda l: .016 + .040 * top(l) + .022 * fr(l) * top(l), chai=lambda l: (l[0] * 3, -.25 - .9 * sd(l), 1 - .6 * sd(l)), phong=.50, nen=.007, rong=.012, om=.20, nang=.12, roi=.16)          # cắt ngắn, mái thẳng
    if name == 'lech': return dict(so=460, dai=lambda l: .018 + .062 * top(l) + .020 * fr(l) * top(l), chai=lambda l: (-1.0 * top(l) + l[0] * 5 * (1 - top(l)), .10 * fr(l) - .8 * (1 - top(l)), .55 - .3 * sd(l)), phong=.85, nen=.010, rong=.013, om=.16, nang=.08, roi=.18)          # rẽ lệch
    if name == 'xu': return dict(so=520, dai=lambda l: .020 + .040 * top(l), chai=lambda l: (l[0] * 6, .25 * top(l) - .7 * (1 - top(l)), .8 * fr(l) + .2), phong=1.15, nen=.010, rong=.010, om=.06, nang=.04, roi=.46)          # ngắn, tơi
    bk = lambda l: float(sm(.02, -.05, l[2]))
    if name == 'ngang_vai': return dict(so=640, dai=lambda l: .10 + .11 * float(sm(.09, .02, l[1])) + .05 * bk(l), chai=lambda l: (l[0] * 7 * top(l) + l[0] * 2, -1.0 - .3 * bk(l), -.45 + .5 * fr(l) * top(l)), phong=.36, nen=.010, rong=.017, om=.17, nang=.34, roi=.10)          # dài ngang vai, rẽ giữa
    if name == 'buoc': return dict(so=430, dai=lambda l: .040 + .030 * top(l), chai=lambda l: (-l[0] * 4, .12, -1.0), phong=.12, nen=.007, rong=.013, om=.30, nang=.02, roi=.06)          # chải ngược ra sau để buộc hoặc búi
    if name == 'bac': return dict(so=360, dai=lambda l: .016 + .030 * top(l), chai=lambda l: (-.7 * top(l) + l[0] * 5 * (1 - top(l)), -.1 - .7 * (1 - top(l)), -.2 + .5 * fr(l)), phong=.40, nen=.006, rong=.012, om=.22, nang=.10, roi=.14)          # người lớn tuổi, thưa
    return dict(so=520, dai=lambda l: .026 + .056 * top(l) + .030 * fr(l) * top(l), chai=lambda l: (l[0] * 5, -.45 - .7 * sd(l), 1.0 - .5 * sd(l)), phong=.72, nen=.012, rong=.013, om=.18, nang=.16, roi=.17)          # mái dày phủ trán

def tail(B, kind, seed=3):
    """Phần tóc buộc sau gáy: 'duoi' đuôi ngựa, 'bui' búi tròn"""
    R = np.random.default_rng(seed); k = B.o['cao'] / 1.73; h = B.j('dau'); o = h + np.array([0, .062, -.092]) * k if kind == 'duoi' else h + np.array([0, .030, -.098]) * k; P, W, N = [], [], []
    if kind == 'bui':
        n, m = 9, 14; r = .034 * k
        for i in range(n + 1):
            a = i / n * np.pi
            for j in range(m): b = j / m * 2 * np.pi; d = np.array([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)]); P.append(o + d * r * (1 + .10 * np.sin(b * 5 + a * 3)) * [1, .85, .85]); N.append(d)
        g = grid(np.array(P).reshape(n + 1, m, 3), one((n + 1) * m, ('dau', 1)), True); f = normals(g.V, g.F); g.F = g.F if ((g.V - o) * f).sum() > 0 else g.F[:, ::-1]; g.uv = np.stack([g.V[:, 0] * 9 + g.V[:, 1] * 5, g.V[:, 1] * 6 + g.V[:, 2] * 4], 1); g.uv -= np.floor(g.uv); return [(g, HAIR, 0, np.full(g.n, .4))]
    V, F, U, Nr = [], [], [], []; K = 8
    for i in range(46):
        a = R.uniform(0, 2 * np.pi); q = R.random() ** .5; e = np.array([np.cos(a), np.sin(a) * .8, 0]) * .012 * k * q; L = R.uniform(.17, .25) * k; T = np.linspace(0, 1, K); c = o + e + np.stack([np.cos(a) * .014 * np.sin(T * 2.6) * q, -L * T ** 1.35 + .012 * np.sin(T * 3.1), -.050 * np.sin(np.clip(T * 1.9, 0, 1.57)) + np.sin(a) * .012 * T - .004], 1); sd = np.array([np.sin(a + 1.2), 0, np.cos(a + 1.2)]); wd = .015 * k * np.interp(T, [0, .1, .6, 1], [.5, 1, .95, .3]); tile = R.integers(0, 4); b0 = sum(len(x) for x in V); V.append(np.concatenate([c - sd * wd[:, None] / 2, c + sd * wd[:, None] / 2])); U.append(np.concatenate([np.stack([np.full(K, tile / 4 + .01), np.linspace(.02, .98, K)], 1), np.stack([np.full(K, tile / 4 + .24), np.linspace(.02, .98, K)], 1)])); F += [[b0 + s, b0 + K + s, b0 + K + s + 1, b0 + s + 1] for s in range(K - 1)]; Nr.append(np.tile(np.array([np.cos(a) * .7, .1, -.7 + np.sin(a) * .3]), (2 * K, 1)))
    n = sum(len(x) for x in V); w = one(n, ('dau', 1)); vv = np.concatenate(V); t = sm(0, .16 * k, o[1] - vv[:, 1])[:, None] * .45; w = w * (1 - t) + one(n, ('nguc', 1)) * t; g = new(vv, F, w, np.concatenate(U)); g.nrm = np.concatenate(Nr); return [(g, HAIR, 1., np.full(n, .5))]
