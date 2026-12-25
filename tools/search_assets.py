#!/usr/bin/env python3
"""Tìm tài nguyên qua API công khai của Poly Haven và ambientCG (đều CC0).
  python tools/search_assets.py <từ khóa...> [--type=models|textures|hdris|materials] [--limit=30]
Danh mục được lưu ở tools/cache/catalog/ và dùng lại trong 7 ngày."""
import json, os, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); C = HERE + '/cache/catalog'; UA = {'User-Agent': 'Mozilla/5.0 (compatible; asset-fetch/1.0)'}
def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()
        except Exception:
            if i == 3: raise
            time.sleep(1 + i)
def cached(name, fn):
    p = f'{C}/{name}.json'
    if not os.path.exists(p) or time.time() - os.path.getmtime(p) > 7 * 86400: os.makedirs(C, exist_ok=True); d = fn(); json.dump(d, open(p, 'w'))
    return json.load(open(p))
def polyhaven(t): return cached('ph_' + t, lambda: json.loads(get('https://api.polyhaven.com/assets?type=' + t)))
def ambientcg():
    def f():
        o = {}
        for k in range(0, 4000, 250):
            j = json.loads(get(f'https://ambientcg.com/api/v2/full_json?limit=250&offset={k}&include=labelData,tagData,dimensionsData'))
            for a in j['foundAssets']: o[a['assetId']] = dict(type=a.get('dataType'), category=a.get('displayCategory'), tags=a.get('tags'), date=a.get('releaseDate'), x=a.get('dimensionX'), y=a.get('dimensionY'))
            if len(j['foundAssets']) < 250: break
        return o
    return cached('acg', f)
def main():
    kw = [a.lower() for a in sys.argv[1:] if not a.startswith('--')]; opt = dict(a[2:].split('=') for a in sys.argv[1:] if a.startswith('--')); t = opt.get('type'); out = []
    for ty in (['models', 'textures', 'hdris'] if not t else [t] if t != 'materials' else ['textures']):
        for k, v in polyhaven(ty).items():
            s = ' '.join([k, v.get('name', ''), *v.get('tags', []), *v.get('categories', [])]).lower(); n = sum(w in s for w in kw)
            if n: out.append((n, v.get('download_count', 0), 'polyhaven', ty, k, f"https://polyhaven.com/a/{k}", ', '.join(v.get('authors', {})), v.get('polycount', '')))
    if t in (None, 'materials', 'textures'):
        for k, v in ambientcg().items():
            s = ' '.join([k, str(v['category']), ' '.join(v['tags'] or [])]).lower(); n = sum(w in s for w in kw)
            if n: out.append((n, 0, 'ambientcg', v['type'], k, f"https://ambientcg.com/view?id={k}", 'Lennart Demes', ''))
    out.sort(key=lambda r: (-r[0], -r[1])); print(len(out), 'kết quả, giấy phép CC0')
    for r in out[:int(opt.get('limit', 30))]: print(f'{r[0]} từ | {r[2]:9} | {r[3]:9} | {r[4]:36} | {r[7]:>9} tam giác | {r[6]} | {r[5]}')
if __name__ == '__main__': main()
