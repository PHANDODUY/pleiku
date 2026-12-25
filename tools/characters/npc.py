#!/usr/bin/env python3
"""Người đi đường: tám kiểu người lớn, nam và nữ, trẻ và lớn tuổi. Cùng bộ mẫu, bộ xương và cách may đồ với bốn nhân vật chính, lưới nhẹ hơn.
  tools/cache/venv/bin/python tools/characters/npc.py [mã...]  ->  node tools/characters/pack.mjs npc_<mã>...  ->  compress_textures.py npc"""
import sys
from build import *
TEE, PANTS, JACKET, SHIRT, TRIM, PACK, STRAP = O.TEE, O.PANTS, O.JACKET, O.SHIRT, O.TRIM, O.PACK, O.STRAP
F_ = {'eyes/*eye-epicanthus-in': .35}
NPC = {
    'nu_tre': dict(gt='female', cao=1.59, co=.45, can=.42, mat={**F_, 'head/head-oval': .3}),
    'nu_vp': dict(gt='female', cao=1.62, co=.45, can=.46, mat={**F_, 'head/head-oval': .4}),
    'nu_nang': dict(gt='female', cao=1.57, co=.45, can=.50, mat={**F_, 'head/head-round': .3}),
    'co_hang': dict(gt='female', tuoi={'young': .5, 'old': .5}, cao=1.54, co=.45, can=.64, mat={**F_, 'head/head-round': .45}),
    'nam_tre': dict(cao=1.70, co=.52, can=.44, mat={**F_, 'head/head-oval': .2}),
    'nam_somi': dict(tuoi={'young': .65, 'old': .35}, cao=1.68, co=.48, can=.66, mat={**F_, 'head/head-square': .25}),
    'bac_trai': dict(tuoi={'young': .25, 'old': .75}, cao=1.65, co=.42, can=.46, mat={**F_, 'head/head-rectangular': .2} if os.path.exists(MH + 'targets/head/head-rectangular.target') else F_),
    'tai_xe': dict(cao=1.71, co=.55, can=.50, mat={**F_, 'head/head-square': .15}),
}
SK = {'nu_tre': dict(da=[218, 176, 150], toc=TOC, may=.70, rau=0, moi=[176, 92, 88]), 'nu_vp': dict(da=[222, 182, 157], toc=[34, 24, 20], may=.75, rau=0, moi=[178, 84, 82]), 'nu_nang': dict(da=[212, 168, 141], toc=TOC, may=.7, rau=0, moi=[172, 92, 88]), 'co_hang': dict(da=[190, 146, 118], toc=[40, 36, 34], may=.8, rau=0, moi=[158, 90, 82]),
      'nam_tre': dict(da=[204, 160, 131], toc=TOC, may=1.05, rau=.12), 'nam_somi': dict(da=[188, 143, 114], toc=TOC, may=1.1, rau=.35), 'bac_trai': dict(da=[184, 138, 110], toc=[150, 148, 145], may=1.0, rau=.40), 'tai_xe': dict(da=[192, 146, 117], toc=TOC, may=1.1, rau=.28)}
ST = {'nu_tre': ('buoc', 'duoi'), 'nu_vp': ('ngang_vai', None), 'nu_nang': ('buoc', 'duoi'), 'co_hang': ('buoc', 'bui'), 'nam_tre': ('mai_thang', None), 'nam_somi': ('lech', None), 'bac_trai': ('bac', None), 'tai_xe': ('mai_thang', None)}

def non_la(B):  # nón lá: hình nón, vành cong nhẹ, quai
    k = B.o['cao'] / 1.73; h = B.j('dau'); top = max(v[1] for v in B.V[np.unique(B.F[B.G['body']])]) + .035; n = 26; T = [0, .12, .35, .62, .86, 1.]; R = .212 * k; H_ = .185 * k; tilt = .10; rows = []
    for t in T + [.985, .6, .25]:
        i = len(rows); r = R * (t if i < 6 else t) + .001; y = top - H_ * t ** 1.04 - (.0 if i < 6 else .006); A = np.arange(n) / n * 2 * np.pi; q = np.stack([np.sin(A) * r, np.full(n, y), np.cos(A) * r + h[2] + .012], 1); q[:, 1] -= (q[:, 2] - h[2]) * tilt; rows.append(q)
    g = grid(rows, one(n * len(rows), ('dau', 1)), True); f = normals(g.V, g.F); g.F = g.F if f[:n * 5, 1].mean() > 0 else g.F[:, ::-1]; g.uv = np.stack([np.tile(np.arange(n) / n, len(rows)), np.repeat(np.linspace(0, 1, len(rows)), n)], 1); return [(g, PACK, 0)]
def khau_trang(B):  # khẩu trang vải: phủ từ sống mũi xuống cằm
    e = (B.j('mat_t') + B.j('mat_p')) / 2; k = B.o['cao'] / 1.73; m = B.sub(B.G['body']); y, z, x = (m.V[:, 1] - e[1]) / k, (m.V[:, 2] - e[2]) / k, np.abs(m.V[:, 0]) / k; hw = m.W[:, BI['dau']] + m.W[:, BI['ham']]; keep = (hw > .5) & (y < -.018 - .25 * x) & (y > -.118 + .35 * x) & (z > -.052) & (x < .062); m = m.pick(keep[m.F].all(1)); m.V += m.N() * .006; hold = np.zeros(m.n, bool); m.smooth(22, .5, hold); m.V += m.N() * .004; m.clear(B, .004, 2); m.uv[:] = 0; O.hem(m, m.border(), .004, .0015); return [(m, TRIM, .3)]
def dress(key, B):
    hip = B.j('hong')[1]; L = []; add = lambda m, mid, wr: (O.hem(m, m.border()), L.append((m, mid, wr)))[0]; arms = 1.55; nu = B.o.get('gt') == 'female'; nt = 10
    if key == 'nu_tre': add(O.torso(B, .50, hip - .075, .012, .012, nt, .006, .024, .001), TEE, .4); add(O.legs(B, hip + .055, 1.86, .074, .058, .004, 8, .005, .002), PANTS, .5); arms = .42
    elif key == 'nu_vp': add(O.torso(B, 1.90, hip - .045, .014, .012, nt, .006, .030, .001), SHIRT, .4); L += O.collar(B, SHIRT, .026, .42, .034, .006, None, .004); add(O.legs(B, hip + .06, 1.96, .088, .088, .006, 8, .006, .002), PANTS, .4)
    elif key == 'nu_nang': add(O.torso(B, 1.96, hip - .150, .034, .024, 14, .010, .004, .006), JACKET, .6); L += O.collar(B, JACKET, .050, .22, 0, .014, None, .012); add(O.legs(B, hip + .055, 1.93, .080, .068, .006, 8, .006, .003), PANTS, .5); L += khau_trang(B)
    elif key == 'co_hang': add(O.torso(B, .85, hip - .150, .026, .024, nt, .008, .024, .003), TEE, .6); add(O.legs(B, hip + .055, 1.90, .104, .104, .010, 9, .008, .004), PANTS, .6); L += non_la(B); arms = .78
    elif key == 'nam_tre': add(O.torso(B, .66, hip - .110, .024, .020, 13, .007, .012, .003), TEE, .5); L += O.collar(B, TEE, .028, .42, .034, .006, None, .004); add(O.legs(B, hip + .055, 1.97, .088, .076, .009, 9, .007, .004), PANTS, .6); arms = .55
    elif key == 'nam_somi': add(O.torso(B, .74, hip - .120, .020, .026, 13, .007, .012, .002), SHIRT, .5); L += O.collar(B, SHIRT, .030, .36, .036, .006, None, .004); add(O.legs(B, hip + .055, 1.98, .098, .092, .010, 9, .007, .004), PANTS, .5); L += O.watch(B); arms = .62
    elif key == 'bac_trai': add(O.torso(B, 1.90, hip - .125, .026, .018, 13, .007, .014, .003), SHIRT, .6); L += O.collar(B, SHIRT, .030, .40, .034, .006, None, .004); add(O.legs(B, hip + .055, 1.96, .104, .100, .012, 9, .008, .005), PANTS, .6)
    else: t = O.torso(B, .12, hip - .115, .020, .012, 11, .006, .014, .002); add(t, TEE, .5); m = O.open_front(B, O.torso(B, 1.95, hip - .110, .042, .028, 14, .014, .008, .008), .016, .030); add(m, JACKET, .7); L += O.collar(B, JACKET, .036, .40, 0, .014, None, .010); add(O.legs(B, hip + .055, 1.97, .092, .080, .010, 9, .007, .005), PANTS, .6); L += O.backpack(B)
    for s, k in SIDE: L += O.shoe(B, s, k, **(dict(sole=.022, h=.050, heel=.016, w=.043) if nu else {}))[0]
    return L + O.helmet(B, H), arms
KEYS = list(NPC)
if __name__ == '__main__':
    for key in [a for a in sys.argv[1:]] or KEYS:
        B = Body(NPC[key]); L, arms = dress(key, B); st, tl = ST[key]; parts = [(skin(B, arms), O.SKIN, 0)] + eyes(B) + L + H.hair(B, dict(H.style(st), so=int(H.style(st)['so'] * .55), rong=H.style(st)['rong'] * 1.35), len(key)) + (H.tail(B, tl) if tl else []); write('npc_' + key, B, parts); f = f'{OUT}/npc_{key}.json'; j = json.load(open(f)); j['t'] = [7600, 2600, 700]; json.dump(j, open(f, 'w')); os.makedirs(HERE + '/../cache/pack/npc', exist_ok=True); H.paint(B, SK[key]).resize((512, 512)).save(HERE + f'/../cache/pack/npc/A{KEYS.index(key):02d}.png', compress_level=1)
