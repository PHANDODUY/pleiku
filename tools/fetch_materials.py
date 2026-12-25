#!/usr/bin/env python3
"""Tải ảnh gốc của các vật liệu trong materials.json về một thư mục tạm (không đưa vào repo).
Dùng: python -I fetch_materials.py <thư mục đích> [độ phân giải, mặc định 2k]"""
import concurrent.futures as cf, io, json, os, sys, time, urllib.request, zipfile
UA = {'User-Agent': 'Mozilla/5.0 (compatible; asset-fetch/1.0)'}
DST, RES = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else '2k').lower()
HERE = os.path.dirname(os.path.abspath(__file__))

def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read()
        except Exception:
            if i == 3: raise
            time.sleep(1 + i)

def ph(name, d):
    j = json.loads(get('https://api.polyhaven.com/files/' + name))
    for out, keys in {'color': ['Diffuse', 'diff'], 'normal': ['nor_gl'], 'rough': ['Rough'], 'ao': ['AO'], 'height': ['Displacement'], 'arm': ['arm']}.items():
        k = next((k for k in keys if k in j), None)
        if not k or (out == 'arm' and 'Rough' in j and 'AO' in j): continue
        r = j[k].get(RES) or j[k][sorted(j[k], key=lambda x: int(x[:-1]))[-1]]; f = r.get('jpg') or r.get('png')
        open(f"{d}/{out}.{f['url'].split('.')[-1]}", 'wb').write(get(f['url']))

def acg(name, d):
    z = zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={name}_{RES.upper()}-JPG.zip')))
    for n in z.namelist():
        for k, o in {'_Color.': 'color', '_NormalGL.': 'normal', '_Roughness.': 'rough', '_AmbientOcclusion.': 'ao', '_Displacement.': 'height', '_Opacity.': 'alpha'}.items():
            if k in n: open(f"{d}/{o}.{n.split('.')[-1]}", 'wb').write(z.read(n))

def one(l):
    d = f"{DST}/{l['name']}"
    if os.path.exists(d + '/ok'): return
    os.makedirs(d, exist_ok=True); (ph if l['src'] == 'ph' else acg)(l['name'], d); open(d + '/ok', 'w').close(); print(l['id'], sorted(os.listdir(d)), flush=True)

L = json.load(open(HERE + '/materials.json'))['layers']
with cf.ThreadPoolExecutor(8) as x: list(x.map(one, L))
print('xong', len(L), 'vật liệu')
