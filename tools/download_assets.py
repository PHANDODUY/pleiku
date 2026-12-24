#!/usr/bin/env python3
"""Tải tài nguyên ghi trong tools/catalog.json về tools/cache/raw, kiểm tra dung lượng và mã băm, ghi kết quả vào tools/lock.json.
  python tools/download_assets.py [--type=model|material|hdri|atlas] [mã...]
Chỉ dùng API công khai. Poly Haven cho sẵn md5 từng tệp nên tệp tải hỏng bị phát hiện ngay."""
import concurrent.futures as cf, datetime, hashlib, io, json, os, sys, threading, zipfile
from search_assets import get, polyhaven, ambientcg
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = HERE + '/cache/raw'; CAT = json.load(open(HERE + '/catalog.json', encoding='utf8')); LOCK = HERE + '/lock.json'; lock = json.load(open(LOCK, encoding='utf8')) if os.path.exists(LOCK) else {}; mu = threading.Lock(); DAY = datetime.date.today().isoformat()
def save(p, d, size=None, md5=None):
    if size and len(d) != size: raise IOError(f'sai dung lượng {os.path.basename(p)}: {len(d)}/{size}')
    if md5 and hashlib.md5(d).hexdigest() != md5: raise IOError('sai md5 ' + os.path.basename(p))
    os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(d); return len(d)
def ok(p, size, md5): return os.path.exists(p) and os.path.getsize(p) == size and hashlib.md5(open(p, 'rb').read()).hexdigest() == md5
def ph(a):
    j = json.loads(get('https://api.polyhaven.com/files/' + a['name'])); b = f"{RAW}/{ {'model': 'polyhaven_gltf', 'hdri': 'hdri'}.get(a['type'], 'materials')}/{a['name']}"; res = a.get('res', '1k'); L = []
    if a['type'] == 'hdri': f = j['hdri'][res]['hdr']; L = [(f['url'], f"{RAW}/hdri/{a['name']}.hdr", f)]
    elif a['type'] == 'model':
        g = j['gltf']; r = res if res in g else sorted(g, key=lambda x: int(x[:-1]))[0]; e = g[r]['gltf']; L = [(e['url'], f"{b}/{a['name']}.gltf", e)]
        for k, v in e['include'].items(): p = os.path.normpath(f'{b}/{k}'); assert p.startswith(b + os.sep), k; L.append((v['url'], p, v))
        for k, v in j.items():  # glTF của Poly Haven không kèm ảnh độ trong; lấy riêng
            if any(w in k.lower() for w in ('alpha', 'opacity', 'dry_diff')) and res in v: f = v[res].get('png') or v[res]['jpg']; L.append((f['url'], f"{b}/textures/{os.path.basename(f['url'])}", f))
    n = 0
    for u, p, f in L: n += f['size'] if ok(p, f['size'], f['md5']) else save(p, get(u), f['size'], f['md5'])
    return n, len(L)
def acg(a):
    b = f"{RAW}/ambientcg/{a['name']}"; d = get(f"https://ambientcg.com/get?file={a['name']}_{a.get('res', '1K')}-{a.get('fmt', 'JPG')}.zip"); z = zipfile.ZipFile(io.BytesIO(d)); bad = z.testzip(); n = 0
    if bad: raise IOError('zip hỏng: ' + bad)
    for i in z.infolist():
        if i.filename.lower().endswith(('.jpg', '.png', '.exr')): save(f'{b}/{os.path.basename(i.filename)}', z.read(i)); n += 1     # chỉ lấy ảnh, bỏ qua tệp khác trong gói
    return len(d), n
def meta(a):
    if a['src'] == 'polyhaven': v = polyhaven({'model': 'models', 'hdri': 'hdris', 'material': 'textures'}[a['type']]).get(a['name'], {}); return dict(title=v.get('name', a['name']), author=', '.join(v.get('authors', {})) or 'Poly Haven', url='https://polyhaven.com/a/' + a['name'], license='CC0 1.0', raw_tris=v.get('polycount'))
    return dict(title=a['name'], author='Lennart Demes (ambientCG)', url='https://ambientcg.com/view?id=' + a['name'], license='CC0 1.0')
def one(a):
    k = f"{a['src']}/{a['name']}"
    try: n, c = (ph if a['src'] == 'polyhaven' else acg)(a); r = dict(status='DOWNLOADED', type=a['type'], bytes=n, files=c, date=lock.get(k, {}).get('date', DAY), res=a.get('res', '1k'), use=a.get('use', ''), **meta(a))
    except Exception as e: r = dict(status='FAILED', type=a['type'], error=str(e)[:160], **meta(a))
    with mu: lock[k] = {**lock.get(k, {}), **r}; json.dump(dict(sorted(lock.items())), open(LOCK, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(r['status'], k, round(r.get('bytes', 0) / 1e6, 1), 'MB', r.get('error', ''), flush=True)
if __name__ == '__main__':
    t = next((x[7:] for x in sys.argv[1:] if x.startswith('--type=')), None); ids = [x for x in sys.argv[1:] if not x.startswith('--')]; L = [a for a in CAT['assets'] if (not t or a['type'] == t) and (not ids or a['name'] in ids) and not (not ids and lock.get(f"{a['src']}/{a['name']}", {}).get('status') in ('DOWNLOADED', 'VALIDATED', 'OPTIMIZED', 'INTEGRATED'))]
    with cf.ThreadPoolExecutor(8) as x: list(x.map(one, L))
    print('xong', len(L), 'mục, tổng', round(sum(v.get('bytes', 0) for v in lock.values()) / 1e6), 'MB trong lock.json')
