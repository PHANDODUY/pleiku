#!/usr/bin/env python3
"""Lớp dán lên mặt đường và tường: vá nhựa, ổ gà, lá rụng (ambientCG, CC0), vệt dầu, vệt phanh, đất đỏ tràn, chữ sơn trên tường, giấy dán (tự vẽ).
   python build_decals.py   -> tools/cache/pack/decal/{A,N}##.png, web/js/world/decallist.js"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter, zoom
H = os.path.dirname(os.path.abspath(__file__)); R, O = H + '/cache/raw/ambientcg', H + '/cache/pack/decal'; os.makedirs(O, exist_ok=True); S = 512; rng = np.random.default_rng(4); L = []
def noise(n, o=5, s=S): a = sum(zoom(rng.random((n * 2 ** i + 1,) * 2), s / (n * 2 ** i + 1), order=1)[:s, :s] * .55 ** i for i in range(o)); return (a - a.min()) / np.ptp(a)
def put(id, rgb, a, n=None, w=1, h=1, ro=.9, wall=0):  # rgb 0..1 sRGB, a 0..1
    i = len(L); rgb, a = np.clip(rgb, 0, 1), np.clip(a, 0, 1); m = a[..., None] > .05; mean = (rgb * m).sum((0, 1)) / max(1, m.sum()); c = np.where(m, rgb, mean); bl = np.stack([gaussian_filter(np.where(m, rgb, 0)[..., k], 6) / np.maximum(gaussian_filter(m[..., 0].astype(float), 6), 1e-3) for k in range(3)], -1); c = np.where(m, c, np.where(gaussian_filter(m[..., 0].astype(float), 6)[..., None] > .02, bl, mean))
    Image.fromarray((np.dstack([c, a]) * 255).astype(np.uint8), 'RGBA').save(f'{O}/A{i:02d}.png'); n = np.full((S, S, 3), (.5, .5, 1.)) if n is None else n; Image.fromarray((np.clip(n, 0, 1) * 255).astype(np.uint8)).save(f'{O}/N{i:02d}.png'); L.append(dict(id=id, w=w, h=h, ro=ro, wall=wall))
def acg(name, box, rot=0):
    d = f'{R}/{name}/{name}_1K-JPG_'; out = []
    for k in ('Color', 'NormalGL', 'Opacity'): im = Image.open(d + k + '.jpg').convert('RGB'); W, Hh = im.size; out.append(np.asarray(im.crop([int(box[0] * W), int(box[1] * Hh), int(box[2] * W), int(box[3] * Hh)]).resize((S, S), Image.LANCZOS)).astype(np.float32) / 255)
    return out[0], out[1], out[2][..., 0]
for i, (y0, y1) in enumerate(((0, .25), (.27, .48), (.50, .71), (.74, .99))): c, n, a = acg('AsphaltDamageSet001', (0, y0, 1, y1)); put(f'va_{i}', c * .62, a * .92, n, 4.2, 1.0, .95)
for i, b in enumerate(((.08, .06, .48, .44), (.54, .0, 1., .46), (.08, .52, .50, .98), (.58, .58, .96, .93))): c, n, a = acg('AsphaltDamageSet002', b); put(f'o_ga_{i}', c * [.72, .58, .50], a, n, 1.15, 1.1, .97)
y, x = np.mgrid[-1:1:S * 1j, -1:1:S * 1j]; r = np.hypot(x, y); c, n, a = acg('ScatteredLeaves001', (0, 0, 1, 1))
for id, k, w in (('la_day', 1.25, 2.4), ('la_thua', .62, 2.8)): q = noise(7, 4); m = (k * (1.05 - r) + (q - .5) * .9) > .42; put(id, c * [.92, .80, .62], a * np.where(gaussian_filter(m.astype(float), 1.5) > .5, 1, 0), n, w, w, .85)
q = noise(4); a = np.clip((1.02 - r * 1.35 + (q - .5) * 1.1) * 2.2 - .5, 0, 1) * (.55 + .45 * noise(9)); sp = np.zeros((S, S)); [sp.__setitem__(slice(None), np.maximum(sp, np.clip(1.6 - np.hypot(x - rng.normal(0, .55), y - rng.normal(0, .55)) / rng.uniform(.01, .045), 0, 1))) for _ in range(26)]; put('dau', np.full((S, S, 3), (.055, .05, .055)), np.maximum(a, sp) * .72, None, .95, .85, .28)
v = np.exp(-((np.abs(x) - .30) / .17) ** 4) * np.clip((1 - np.abs(y)) * 3, 0, 1) * np.clip(.35 + .8 * noise(3) - .5 * (np.sin(x * 60) > .6), 0, 1); put('phanh', np.full((S, S, 3), (.07, .068, .07)), v * .58, None, .55, 5.0, .8)
src = Image.open(f"{H}/cache/raw/materials/red_laterite_soil_stones/color.jpg").convert('RGB').resize((S, S), Image.LANCZOS); nm = Image.open(f"{H}/cache/raw/materials/red_laterite_soil_stones/normal.jpg").convert('RGB').resize((S, S), Image.LANCZOS); q = noise(5); a = np.clip((1.05 - np.hypot(x * .95, y * 1.05) + (q - .5) * 1.3) * 2.4 - .55, 0, 1) * (.45 + .55 * noise(12)); put('dat_do', np.asarray(src) / 255. * [1.15, 1.05, .98], a * .85, np.asarray(nm) / 255., 3.0, 1.7, .97)
F = lambda s, b=1: ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-' + ('ExtraBold' if b else 'Regular') + '.otf', s)   # phông Inter, giấy phép OFL, có đủ dấu tiếng Việt
def stencil(id, lines, col, w, h):  # chữ phun sơn qua khuôn, mòn theo thời gian
    im = Image.new('L', (S * 2, int(S * 2 * h / w)), 0); d = ImageDraw.Draw(im); hh = im.size[1] / len(lines)
    for i, t in enumerate(lines):
        s = int(hh * .92)
        while d.textlength(t, font=F(s)) > im.size[0] * .94: s -= 2
        d.text((im.size[0] / 2, hh * (i + .5)), t, font=F(s), fill=255, anchor='mm')
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(1.6)).resize((S, S), Image.LANCZOS)) / 255.; put(id, np.full((S, S, 3), col) * (.86 + .2 * noise(6)[..., None]), a * np.clip(noise(10) * 1.5 + .12, 0, 1) * .86, None, w, h, .85, 1)
stencil('khoan_cat', ['KHOAN CẮT', 'BÊ TÔNG', '09xx.81.xx.81'], (.62, .10, .08), 1.05, .62); stencil('hut_ham', ['HÚT HẦM CẦU', '09xx.18.xx.18'], (.10, .20, .52), 1.1, .42)
im = Image.new('RGB', (S * 2, S * 2), (240, 238, 228)); d = ImageDraw.Draw(im); d.text((S, 230), 'CHO THUÊ', font=F(210), fill=(190, 24, 20), anchor='mm'); d.text((S, 470), 'MẶT BẰNG', font=F(196), fill=(190, 24, 20), anchor='mm'); d.text((S, 700), 'Liên hệ chủ nhà', font=F(110, 0), fill=(20, 20, 24), anchor='mm'); d.text((S, 870), '09xx.xx.81.81', font=F(130), fill=(20, 20, 24), anchor='mm'); g = np.asarray(im.resize((S, S), Image.LANCZOS)) / 255. * (.80 + .22 * noise(5)[..., None]); e = (np.abs(x) < .97 + .03 * (noise(9) - .5)) & (np.abs(y) < .975 + .03 * (noise(9) - .5)); put('giay_dan', g * [1, .97, .88], e.astype(float), None, .32, .42, .8, 1)
open(H + '/../web/js/world/decallist.js', 'w', encoding='utf8').write('// Tạo tự động bởi tools/build_decals.py. Không sửa tay. w, h: cỡ thật (m); ro: độ nhám; wall: 1 nếu dán lên tường.\nexport const DECALS = [\n' + ''.join('  ' + json.dumps(q) + ',\n' for q in L) + '];\n'); print(len(L), 'lớp dán:', ', '.join(q['id'] for q in L))
