"""Quần áo, giày, phụ kiện: dựng từ lưới 'helper-tights' của bộ mẫu (bó sát, trơn) rồi nới rộng, làm phẳng, thêm gấu và độ dày.
Mỗi món trả về danh sách (Mesh, mã vật liệu, mức nhăn). Mã vật liệu trùng với web/js/actors/skin.js."""
import numpy as np
from human import *
SKIN, TEE, PANTS, JACKET, SHIRT, SOLE, SHOE, HAIR, EYE, LASH, LENS, FRAME, STRAP, TRIM, MOUTH, PACK = range(16)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
SIDE = (('_t', 1), ('_p', -1))

def tights(B): m = B.sub(B.G['helper-tights']); m.uv[:] = 0; u, i, j = np.unique(np.round(m.V * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True); j = j.reshape(-1); q = m.copy(); q.V, q.W, q.uv, q.src, q.F = m.V[i], m.W[i], m.uv[i], m.src[i], j[m.F]; q.F = q.F[[len(set(f)) == 4 for f in q.F]]; return q
def seg(p, a, b): d = b - a; return ((p - a) @ d) / (d @ d)   # vị trí dọc đoạn a-b, 0 ở a, 1 ở b
def where(B, m):
    """Vị trí từng đỉnh: a dọc cánh tay (0 vai, 1 khuỷu, 2 cổ tay), l dọc chân (0 háng, 1 gối, 2 cổ chân), arm, leg: thuộc tay, chân"""
    W, p = m.W, m.V; arm = sum(W[:, i] for n, i in BI.items() if n[:-2] in ('tay1', 'tay2', 'xoay', 'ban') or n[:-3] in ('cai', 'tro', 'giua', 'nhan', 'ut')); leg = sum(W[:, BI[n + s]] for s, _ in SIDE for n in ('dui', 'cang', 'chan', 'ngonchan')); a, l = np.zeros(m.n), np.zeros(m.n)
    for s, k in SIDE:
        q = p[:, 0] * k > 0; t1 = seg(p, B.j('tay1' + s), B.j('tay2' + s)); t2 = seg(p, B.j('tay2' + s), B.j('ban' + s)); a = np.where(q, np.where(t2 > 0, 1 + t2, np.minimum(t1, 1)), a); g1 = seg(p, B.j('dui' + s), B.j('cang' + s)); g2 = seg(p, B.j('cang' + s), B.j('chan' + s)); l = np.where(q, np.where(g2 > 0, 1 + g2, np.minimum(g1, 1)), l)
    return a, l, arm, leg

def hem(m, loops, d=.012, th=.0035, up=None):
    """Gấu: gập mép vào trong để thấy được độ dày của vải"""
    N = m.N(); V, W, F, U, S = [m.V], [m.W], [m.F], [m.uv], [m.src]; n = m.n
    for L in loops:
        k = len(L); c = m.V[L].mean(0); p, q = m.V[L], N[L]; t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); inw = np.cross(q, t); nb = np.zeros_like(p); e = m.adj(); near = {}
        for a, b in e:
            for x, y in ((a, b), (b, a)): near.setdefault(x, []).append(y)
        L_ = set(L.tolist()); dirn = np.array([np.mean([m.V[y] - m.V[x] for y in near[x] if y not in L_] or [[0, 0, 0]], axis=0) for x in L]); inw *= np.sign((inw * dirn).sum(1, keepdims=True) + 1e-12); r1 = p - q * th - inw * .001; r2 = p - q * (th + .001) + inw * d
        V += [r1, r2]; W += [m.W[L], m.W[L]]; U += [m.uv[L]] * 2; S += [m.src[L]] * 2; i1, i2 = n, n + k; n += 2 * k; F += [[[L[(i + 1) % k], L[i], i1 + i, i1 + (i + 1) % k] for i in range(k)], [[i1 + (i + 1) % k, i1 + i, i2 + i, i2 + (i + 1) % k] for i in range(k)]]; void = c, nb
    m.V, m.W, m.uv, m.src, m.F = np.concatenate(V), np.concatenate(W), np.concatenate(U), np.concatenate(S), np.concatenate([np.asarray(f, int) for f in F]); return m

def cut(m, val, lo):
    """Cắt phẳng lưới tại val = lo: kéo các đỉnh gần đường cắt về đúng vị trí, bỏ phần val < lo. Mép vì thế thẳng, không răng cưa."""
    f = val[m.F]; keep = (f >= lo).all(1) | ((f >= lo).sum(1) >= 2); e = m.adj(); V = m.V.copy(); out = val < lo
    used = np.zeros(m.n, bool); used[np.unique(m.F[keep])] = True; mv = out & used; acc, cnt = np.zeros_like(V), np.zeros(m.n)
    for a, b in e:
        for x, y in ((a, b), (b, a)):
            if mv[x] and val[y] >= lo and used[y]: t = (lo - val[x]) / max(val[y] - val[x], 1e-9); acc[x] += V[x] + (V[y] - V[x]) * t; cnt[x] += 1
    q = cnt > 0; m.V[q] = acc[q] / cnt[q, None]; return m.pick(keep)

def puff(B, m, d, it, gap, hold=None):  # nới theo pháp tuyến, làm phẳng, rồi giữ cách da
    m.V += m.N() * np.broadcast_to(d, (m.n,))[:, None]; m.smooth(it, .5, hold); return m.clear(B, gap, 3)

def around(an, r, A, w): return np.array([(lambda q: r[q].max() if q.any() else np.median(r))(np.abs(np.angle(np.exp(1j * (an - t)))) < w) for t in A])   # bán kính theo góc
def torso(B, sleeve, bottom, d_belly, d_arm, it=14, gap=.006, neck=.035, wide=0.):
    """Áo: sleeve độ dài tay (0 vai, 1 khuỷu, 2 cổ tay), bottom cao độ gấu áo, neck độ trễ cổ. Thân áo cắt ngang hông, phần dưới hông là vạt nối thêm quanh hông."""
    m = tights(B); hip = B.j('hong')[1]; yh = hip + .015; a, l, arm, leg = where(B, m); isarm = arm > .5; m = m.pick(~((~isarm[m.F]).all(1) & (m.V[:, 1][m.F] < yh - .06).all(1))); a, l, arm, leg = where(B, m); m = cut(m, np.where(arm > .5, 9., m.V[:, 1] - yh), 0.); a, l, arm, leg = where(B, m)
    if sleeve < 1.97: m = cut(m, np.where(arm > .35, sleeve - a, 9.), 0.)
    p = m.V; rn = np.hypot(p[:, 0], p[:, 2] - (B.j('co')[2] + .004)); val = (B.j('co')[1] + .010 - neck * sm(-.02, .07, p[:, 2] - B.j('co')[2])) - p[:, 1] + np.maximum(rn - .064, 0) * 3; m = cut(m, val, 0.)
    a, l, arm, leg = where(B, m); y = m.V[:, 1]; t = sm(B.j('nguc')[1] + .06, yh, y); d = np.where(arm > .5, d_arm * (.35 + .65 * sm(.05, .6, a)), .004 + (d_belly - .004) * t + wide * sm(B.j('co')[1] - .05, B.j('nguc')[1], y)); hold = np.zeros(m.n, bool); [hold.__setitem__(q, True) for q in m.border()]; m = puff(B, m, d, it, gap, hold)
    L = min(m.border(), key=lambda q: m.V[q, 1].mean()); P = m.V[L]; c = np.array([0, 0, (P[:, 2].min() + P[:, 2].max()) / 2]); an = np.arctan2(P[:, 0], P[:, 2] - c[2]); o = np.argsort(an); L, P = L[o], P[o]; n = len(L); D = (P - c) * [1, 0, 1]; R0 = np.linalg.norm(D, axis=1, keepdims=True); U = D / R0; hq = np.unique(B.F[B.G['body']]); V = B.V[hq]; hw = sum(B.W[hq][:, BI[x]] for x in ('hong', 'dui_t', 'dui_p')) > .5; K = 7; rows, W = [P], [m.W[L]]; A = np.arctan2(U[:, 0], U[:, 2]); k = np.linspace(0, 1, K + 1)[1:]; prev = R0[:, 0]
    for f in k:
        y = yh + (bottom - yh) * f; q = hw & (np.abs(V[:, 1] - y) < .022); vx = V[q] - [0, 0, c[2]]; va, vr = np.arctan2(vx[:, 0], vx[:, 2]), np.hypot(vx[:, 0], vx[:, 2]); need = around(va, vr, A, .22) + d_belly * .55 + gap; need = np.where(np.abs(A) < .35, np.maximum(need, np.interp(np.abs(A), [0, .35], [prev[np.abs(A) < .35].mean() * .985 if (np.abs(A) < .35).any() else 0, 0])), need); r = np.clip(need, prev * .985, prev + .0035 + .004 * f); r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4; r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4; prev = r; q3 = c * [1, 0, 1] + U * r[:, None]; q3[:, 1] = P[:, 1] * (1 - f) + bottom * f; s_ = np.where(U[:, 0] > 0, 1., 0.); mid = np.clip(np.abs(U[:, 0]) * 1.6, 0, 1); kk = .42 * f * mid; w = one(n, ('hong', 1.)); w = w * (1 - kk)[:, None]; w[:, BI['dui_t']] += kk * s_; w[:, BI['dui_p']] += kk * (1 - s_); rows.append(q3); W.append(w * min(1, f * 2.5) + m.W[L] * (1 - min(1, f * 2.5)))
    g = grid(rows, W, True); fn = normals(g.V, g.F); g.F = g.F if ((fn[n:2 * n] * U).sum(1).mean() > 0) else g.F[:, ::-1]; x = merge([m, g]); _, ii, jj = np.unique(np.round(x.V * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True); jj = jj.reshape(-1); y = object.__new__(Mesh); y.V, y.W, y.uv, y.src, y.F = x.V[ii], x.W[ii], x.uv[ii], x.src[ii], jj[x.F]; y.F = y.F[[len(set(q)) == 4 for q in y.F]]; return y

def legs(B, top, bottom, knee, ankle, d=.010, it=10, gap=.006, break_=.0):
    """Quần: top cao độ cạp, bottom vị trí gấu theo ống chân (2 = cổ chân), knee, ankle: bán kính tối thiểu của ống ở gối và gấu"""
    m = tights(B); a, l, arm, leg = where(B, m); y = m.V[:, 1]; m = m.pick(~((arm[m.F] > .5).any(1) | (y[m.F] > top + .06).all(1))); m = cut(m, top - m.V[:, 1], 0.); a, l, arm, leg = where(B, m); m = cut(m, bottom - l, 0.); a, l, arm, leg = where(B, m); m.V += m.N() * (.004 + d * sm(0, .35, l))[:, None]
    for s, k in SIDE:
        h, g, f = B.j('dui' + s), B.j('cang' + s), B.j('chan' + s); q = (m.V[:, 0] * k > 0) & (l > .10); p = m.V[q]; lq = l[q][:, None]; ax = np.where(lq < 1, h + (g - h) * lq, g + (f - g) * (lq - 1)); r = p - ax; dr = np.where(lq < 1, (g - h) / np.linalg.norm(g - h), (f - g) / np.linalg.norm(f - g)); r -= dr * (r * dr).sum(1, keepdims=True); R = np.linalg.norm(r, axis=1, keepdims=True); want = np.where(lq < 1, .098 + (knee - .098) * sm(.15, 1, lq), knee + (ankle - knee) * sm(1, 1.8, lq)) * B.o['cao'] / 1.73; R2 = np.maximum(R, want * np.array([1.])) if want.ndim else R; m.V[q] = p + r / np.maximum(R, 1e-6) * (R2 - R) * sm(.10, .45, lq)
    m.smooth(it, .5); m.clear(B, gap, 3)
    if break_:  # vải dồn nhẹ ở gấu
        a, l, arm, leg = where(B, m); m.V += m.N() * (break_ * np.sin((l - 1.5) * 34) * sm(1.45, 1.75, l))[:, None]
    return m

def ring(m, val):  # vòng hở có giá trị trung bình gần val nhất, dùng để chọn cổ, gấu, tay
    return m

def shoe(B, s, k, L=None, sole=.030, w=.050, h=.062, heel=.012, hi=0.):
    """Giày thể thao dựng bằng mặt cắt dọc bàn chân: đế, thân, lưỡi gà, dây"""
    an, to = B.j('chan' + s), B.j('ngonchan' + s); f = np.unique(B.F[B.G['body']]); V = B.V[f]; W = B.W[f]; q = (W[:, BI['chan' + s]] + W[:, BI['ngonchan' + s]] > .5) & (V[:, 1] < an[1] + .02); P = V[q]; d = to - an; d[1] = 0; d /= np.linalg.norm(d); x = np.array([d[2], 0, -d[0]]); u = (P - an) @ d; v = (P - an) @ x; u0, u1 = u.min() - .012, u.max() + .020; Ls = u1 - u0; mid = lambda t: np.interp(t, [0, .3, .6, .85, 1], [0, 0, .004 * k, .006 * k, .002 * k]); tt = np.linspace(0, 1, 19); out = []; vc = (v.min() + v.max()) / 2
    hw = lambda t: w * B.o['cao'] / 1.73 * np.interp(t, [0, .04, .12, .3, .5, .68, .82, .92, .975, 1], [.10, .50, .72, .74, .80, .98, .95, .74, .42, .02]); top = lambda t: np.interp(t, [0, .05, .14, .30, .42, .55, .70, .85, .95, 1], [.060 + hi, .084 + hi, .094 + hi, .096 + hi * .8, .088, .072, .056, .046, .034, .020]) * (h / .062); lift = lambda t: .012 * sm(.78, 1, t) + .004 * (1 - sm(0, .10, t)); n = 22
    def sec(t, y0, y1, g, e=.55):  # tiết diện: đáy phẳng, má cong
        A = np.linspace(0, 2 * np.pi, n, endpoint=False); c, z = np.cos(A), np.sin(A); xx = np.sign(c) * np.abs(c) ** e * (hw(t) + g); yy = y0 + (y1 - y0) * (.5 + .5 * np.sign(z) * np.abs(z) ** (e if y1 - y0 < .04 else .75)); taper = 1 - .22 * np.clip((yy - y0) / max(y1 - y0, 1e-6), 0, 1) ** 2 * (y1 - y0 > .04); return an * [1, 0, 1] + d * (u0 + Ls * t) + x * ((vc + mid(t) + xx * taper)[:, None]) + np.outer(yy, [0, 1, 0])
    tw = lambda t: one(n, ('chan' + s, 1 - sm(.60, .74, t)), ('ngonchan' + s, sm(.60, .74, t)))
    out.append((grid([sec(t, lift(t), sole + lift(t) * .8 + heel * (1 - sm(.1, .6, t)) * .5, .004) for t in tt], [tw(t) for t in tt], True), SOLE, 0)); th = np.linspace(.012, .992, 19); up = grid([sec(t, sole * .7 + lift(t), top(t) + lift(t), -.0015, .8) for t in th], [tw(t) for t in th], True); out.append((up, SHOE, .25))
    for i in range(5): t = .40 + i * .055; c = sec(t, sole, top(t) + lift(t), .0005, .8); a = c[[3, 4, 5, 6, 7, 8]]; e = np.array([d * .0035] * 6); P2 = np.stack([a - e + [0, .0012, 0], a + [0, .0042, 0], a + e + [0, .0012, 0]]); out.append((grid(P2, [tw(t)[:6]] * 3), TRIM, 0))
    return out, (u0, u1, d, x)

def tube(P, r, w, n=6, flat=1., ref=(0, 1, 0)):
    P = np.asarray(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); R = []
    for p, t in zip(P, T): a = np.cross(t, ref); a = a / max(np.linalg.norm(a), 1e-6); b = np.cross(a, t); A = np.linspace(0, 2 * np.pi, n, endpoint=False); R.append(p + np.outer(np.cos(A) * r, a) + np.outer(np.sin(A) * r * flat, b))
    return grid(R, np.broadcast_to(w[:1], (len(P) * n, w.shape[1])) if len(w) == 1 else np.repeat(w, n, 0), True)

HELMET = 14
def open_front(B, m, w0, w1):  # mở vạt trước: w0 nửa khe ở cổ, w1 ở gấu
    y = m.V[:, 1]; t = sm(B.j('hong')[1] - .1, B.j('co')[1], y); w = w1 + (w0 - w1) * t; front = m.V[:, 2] > B.j('nguc')[2] + .03; val = np.where(front, np.abs(m.V[:, 0]) - w, 9.); return cut(m, val, 0.)
def neck_r(B, y, A):  # bán kính cổ theo góc A (0 là phía trước) ở cao độ y
    f = np.unique(B.F[B.G['body']]); V = B.V[f]; hw = sum(B.W[f][:, BI[n]] for n in ('co', 'dau', 'nguc', 'lung2', 'ham')); q = (np.abs(V[:, 1] - y) < .014) & (hw > .5) & (np.abs(V[:, 0]) < .10); P = V[q]; c = np.array([0, y, (P[:, 2].min() + P[:, 2].max()) / 2]); a = np.arctan2(P[:, 0], P[:, 2] - c[2]); r = np.hypot(P[:, 0], P[:, 2] - c[2]); return c, np.array([np.percentile(r[np.abs(np.angle(np.exp(1j * (a - t)))) < .35], 70) if (np.abs(np.angle(np.exp(1j * (a - t)))) < .35).any() else .06 for t in A])
def collar(B, mat, h=.040, gap=.35, fold=.0, out=.010, y0=None, lean=.0, wr=.2):
    """Cổ áo dựng quanh cổ. gap: góc hở phía trước (rad), fold: chiều dài phần gập ra ngoài (cổ sơ mi), 0 là cổ đứng"""
    A = np.linspace(gap, 2 * np.pi - gap, 30); y0 = B.j('co')[1] + .004 if y0 is None else y0; c, r = neck_r(B, y0 + .018, A); drop = -.034 * np.cos(A) - .012; D = np.stack([np.sin(A), np.zeros_like(A), np.cos(A)], 1); row = lambda dy, dr: c * [1, 0, 1] + D * (r + out + dr)[:, None] + np.outer(y0 + drop + dy, [0, 1, 0]); th = .003; R = [row(-.012, .010), row(0, .004), row(h * .55, .001 + lean * .5), row(h, .001 + lean)]
    if fold: tip = 1 + .55 * np.exp(-((np.minimum(A, 2 * np.pi - A) - gap) / .30) ** 2); R += [row(h + .002, .004 + lean), row(h - .006, .008 + lean), row(h - fold * .55 * tip, .015 + lean), row(h - fold * tip, .021 + lean)]
    else: R += [row(h + .001, .002 + lean), row(h - .002, .004 + lean), row(h * .4, .005 + lean * .5), row(-.012, .0125)]
    w = [one(30, ('nguc', 1 - k), ('co', k)) for k in np.interp(range(len(R)), [0, 3, len(R)], [.15, .55, .35])]; return [(grid(R, w), mat, wr)]
def zipper(B, m, mat=TRIM):  # khóa kéo dọc mép vạt áo
    L = []
    for s, k in SIDE:
        q = (m.V[:, 0] * k > 0) & (m.V[:, 2] > B.j('nguc')[2] + .02); P, W = m.V[q], m.W[q]; ys = np.linspace(P[:, 1].min() + .01, P[:, 1].max() - .03, 26); c, w = [], []
        for y in ys: j = np.where(np.abs(P[:, 1] - y) < .022)[0]; j = j[np.argsort(np.abs(P[j, 0]))[:3]]; c.append([P[j, 0].mean(), y, P[j, 2].mean() + .0025]); w.append(W[j].mean(0))
        L.append((tube(c, .0035, np.array(w), 4, .5), mat, 0))
    return L
def glasses(B, kind):
    """Kính: 'wayfarer' gọng nhựa dày, 'tron' tròn mảnh, 'bau' bầu dục"""
    eT, eP = B.j('mat_t'), B.j('mat_p'); e = (eT + eP) / 2; k = B.o['cao'] / 1.73; ear = B.V[np.unique(B.F[B.G['body']])]; W1 = one(1, ('dau', 1)); L = []; hx = .0345 * k; hw, hh, p, r = {'wayfarer': (.0262, .0200, 3.2, .0026), 'tron': (.0232, .0228, 2.0, .0011), 'bau': (.0250, .0205, 2.5, .0020)}[kind]; z0 = e[2] + .0315; mask = B.j('dau'); void = ear, mask
    for s in (1, -1):
        A = np.linspace(0, 2 * np.pi, 41); c, d = np.cos(A), np.sin(A); x = np.sign(c) * np.abs(c) ** (2 / p) * hw; y = np.sign(d) * np.abs(d) ** (2 / p) * hh; x = x * (1 + (.10 * d if kind == 'wayfarer' else 0)); y = y + (.10 * np.maximum(c, 0) * hh * (d > 0) if kind == 'wayfarer' else 0); P = np.stack([s * (hx + x), e[1] - .004 + y, z0 - .010 * ((hx + x) / .06) ** 2], 1); g = tube(P, r, W1, 6, 1.25 if kind == 'wayfarer' else 1., (0, 0, 1)); L.append((g, FRAME, 0)); o = np.array([s * (hx + hw * .98), e[1] + hh * .35, z0 - .010 * ((hx + hw) / .06) ** 2]); bx = s * .0765 * k; L.append((tube([o, [bx * .985, o[1] + .001, o[2] - .014], [bx, e[1] + .006, e[2] - .045], [bx * 1.0, e[1] + .002, e[2] - .088], [bx * .985, e[1] - .020, e[2] - .104]], r * .95, W1, 5, 1.5 if kind == 'wayfarer' else 1.), FRAME, 0))
    L.append((tube([[-(hx - hw * .93), e[1] + .002, z0 - .0015], [0, e[1] + .0055, z0 + .0015], [hx - hw * .93, e[1] + .002, z0 - .0015]], r, W1, 5), FRAME, 0)); return L
def watch(B, s='_t', strap=STRAP):
    a, b = B.j('xoay' + s), B.j('ban' + s); ax = (b - a) / np.linalg.norm(b - a); c = b - ax * .024; f = np.unique(B.F[B.G['body']]); V = B.V[f]; q = np.abs((V - c) @ ax) < .010; q &= np.linalg.norm(V - c, axis=1) < .06; P = V[q] - c; P -= np.outer(P @ ax, ax); u = B.j('tro1' + s) - B.j('ut1' + s); u -= ax * (u @ ax); u /= np.linalg.norm(u); w = np.cross(ax, u); w = w if w[1] > 0 else -w; an = np.arctan2(P @ u, P @ w); r = np.linalg.norm(P, axis=1); A = np.linspace(0, 2 * np.pi, 24, endpoint=False); R = around(an, r, A, .4) + .0016; D = np.outer(np.cos(A), w) + np.outer(np.sin(A), u); W1 = lambda n: one(n, ('xoay' + s, .55), ('ban' + s, .45)); G = [c + D * (R + dr)[:, None] + ax * h for h, dr in ((-.009, 0), (-.009, .0022), (.009, .0022), (.009, 0))]; L = [(grid(G, [W1(24)] * 4, True), strap, 0)]; t = c + w * (R[0] + .004); K = 20; An = np.linspace(0, 2 * np.pi, K, endpoint=False); disc = lambda r, h: t + np.outer(np.cos(An) * r, u) + np.outer(np.sin(An) * r, ax) + w * h; L.append((grid([disc(.0175, -.004), disc(.0195, 0), disc(.0195, .004), disc(.0165, .0062), disc(.0160, .0050), disc(.001, .0050)], [W1(K)] * 6, True), FRAME, 0)); return L
def backpack(B):
    y0, y1 = B.j('lung1')[1] - .02, B.j('nguc')[1] + .13; V = B.V[np.unique(B.F[B.G['body']])]; zb = V[(np.abs(V[:, 0]) < .08) & (V[:, 1] > y0) & (V[:, 1] < y1), 2].min() - .030; R = []; n = 28
    for t in np.linspace(0, 1, 13): A = np.linspace(0, 2 * np.pi, n, endpoint=False); c, d = np.cos(A), np.sin(A); s = np.interp(t, [0, .06, .2, .75, .92, 1], [.70, .93, 1, .96, .76, .30]); dp = .068 * np.interp(t, [0, .08, .25, .6, .9, 1], [.70, .95, 1.10, 1., .66, .28]); R.append(np.stack([np.sign(c) * np.abs(c) ** .5 * .142 * s, np.full(n, y0 + (y1 - y0) * t), zb - dp + np.sign(d) * np.abs(d) ** .55 * dp], 1))
    W = lambda n: one(n, ('nguc', .62), ('lung2', .38)); L = [(grid(R, [W(n)] * 13, True), PACK, .35)]; P = []
    for t in np.linspace(0, 1, 7): A = np.linspace(0, 2 * np.pi, n, endpoint=False); c, d = np.cos(A), np.sin(A); s = np.interp(t, [0, .15, .85, 1], [.6, 1, 1, .7]); P.append(np.stack([np.sign(c) * np.abs(c) ** .45 * .104 * s, np.full(n, y0 + .025 + .17 * t), zb - .150 + np.sign(d) * np.abs(d) ** .5 * .026 * s], 1))
    L.append((grid(P, [W(n)] * 7, True), PACK, .3)); t = cKDTree(V); Nn = normals(B.V, B.F[B.G['body']])[np.unique(B.F[B.G['body']])]
    for s, k in SIDE:
        C = np.array([[.060 * k, y1 - .035, zb - .01], [.078 * k, y1 + .030, zb + .045], [.082 * k, y1 + .028, zb + .115], [.092 * k, y1 - .045, zb + .190], [.112 * k, y1 - .135, zb + .175], [.135 * k, y1 - .225, zb + .105], [.125 * k, y1 - .275, zb + .015]]); u = np.linspace(0, 6, 25); C = np.stack([np.interp(u, range(7), C[:, i]) for i in range(3)], 1); C[1:-1] = (C[:-2] + C[1:-1] * 2 + C[2:]) / 4
        for _ in range(2): d, i = t.query(C); h = ((C - V[i]) * Nn[i]).sum(1); C += Nn[i] * np.maximum(.046 - h, 0)[:, None] * (np.arange(25) > 1)[:, None]
        L.append((tube(C, .024, np.array([one(1, ('nguc', .8), ('vai' + s, .2))[0]] * 25), 6, .24, (k, 0, 0)), STRAP, 0))
    return L
def bracelet(B, s, n, r=.0042):
    a, b = B.j('xoay' + s), B.j('ban' + s); ax = (b - a) / np.linalg.norm(b - a); f = np.unique(B.F[B.G['body']]); V = B.V[f]; L = []
    for i in range(n): c = b - ax * (.018 + i * .0095); q = (np.abs((V - c) @ ax) < .012) & (np.linalg.norm(V - c, axis=1) < .06); P = V[q] - c; P -= np.outer(P @ ax, ax); u = np.cross(ax, [0, 0, 1]); u /= np.linalg.norm(u); w = np.cross(ax, u); an = np.arctan2(P @ u, P @ w); rr = np.linalg.norm(P, axis=1); A = np.linspace(0, 2 * np.pi, 25); R = around(an, rr, A, .5) + r * .8; L.append((tube(c + np.outer(np.cos(A) * R, w) + np.outer(np.sin(A) * R, u), r, one(1, ('xoay' + s, .6), ('ban' + s, .4)), 5), STRAP, 0))
    return L
def helmet(B, H):
    """Mũ bảo hiểm nửa đầu có lưỡi trai và quai, kiểu phổ biến ở Việt Nam"""
    k = B.o['cao'] / 1.73; e = (B.j('mat_t') + B.j('mat_p')) / 2; V = B.V[np.unique(B.F[B.G['body']])]; q = V[:, 1] > e[1] + .045 * k; P = V[q]; c = np.array([0, e[1] + .030 * k, (P[:, 2].min() + P[:, 2].max()) / 2]); ax = np.array([np.abs(P[:, 0]).max() + .026, P[:, 1].max() - c[1] + .030, np.ptp(P[:, 2]) / 2 + .027]); n = 44; R, W = [], one(n, ('dau', 1)); A = np.linspace(0, 2 * np.pi, n, endpoint=False); low = lambda a: np.interp(np.abs(np.angle(np.exp(1j * a))), [0, .6, 1.2, 1.7, 2.4, 3.15], [.030, .020, -.010, -.018, -.026, -.034]) * k
    def pt(t, d=0): ph = t * np.pi / 2; y = np.sin(ph); r = np.cos(ph) ** .92; b = low(A) * (1 - y) ** 1.5; return c + np.stack([np.sin(A) * r * (ax[0] + d), y * (ax[1] + d) + b, np.cos(A) * r * (ax[2] + d)], 1)
    R = [pt(0, -.014), pt(0, -.003), pt(.015, .001)] + [pt(t) for t in (.06, .14, .25, .38, .52, .66, .79, .90, .97, 1.)]; L = [(grid(R, [W] * len(R), True), HELMET, 0)]; a = np.linspace(-.95, .95, 21); w = one(21, ('dau', 1)); bz = lambda d, dy: c + np.stack([np.sin(a) * (ax[0] + d * np.cos(a * 1.2)), low(a) + dy + .004 - .010 * (a / .95) ** 2, np.cos(a) * (ax[2] + d * np.cos(a * 1.4))], 1); L.append((grid([bz(-.004, .004), bz(.020, .0015), bz(.040, -.004), bz(.041, -.0065), bz(.020, -.002), bz(-.004, .000)], [w] * 6), HELMET, 0))
    J = B.j('ham'); ch = np.array([0, e[1] - .112 * k, e[2] - .030])
    for s in (1, -1): L.append((tube([c + [s * (ax[0] - .008), -.012, .012], [s * .0785 * k, e[1] - .028, e[2] - .085], [s * .062 * k, e[1] - .078 * k, e[2] - .070], [s * .030, ch[1] + .004, ch[2] - .012], ch - [0, .001, .010]], .0062, one(1, ('dau', 1)), 5, .3, (s, 0, 0)), STRAP, 0))
    void = J, H; return L
