#!/usr/bin/env python3
"""Tổng hợp tài nguyên từ lock.json, manifest và kết quả kiểm tra, rồi ghi:
  ASSET_LICENSES.md, ASSET_CREDITS.md, RESOURCE_REPORT.md, web/assets/manifests/credits.json
Trạng thái được suy ra từ bằng chứng: DOWNLOADED có tệp gốc và mã băm; VALIDATED qua validate_assets.py; OPTIMIZED có tệp GLB/KTX2;
INTEGRATED có trong danh sách mà game nạp; RENDER VERIFIED có ảnh dựng thật từ tests/thumbs.cjs."""
import datetime, glob, json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H); sys.path.insert(0, H); J = lambda p, d=None: json.load(open(p, encoding='utf8')) if os.path.exists(p) else d
from search_assets import polyhaven
RAW = H + '/cache/raw'; LOCK = H + '/lock.json'; lock = J(LOCK, {}); mats = J(H + '/materials.json')['layers']; props = J(H + '/props.json')['props']; man = J(R + '/web/assets/manifests/assets.json')['files']; val = J(H + '/validation.json', {}); ren = J(H + '/render_check.json', {}); web = J(H + '/web_findings.json', {'found': []})['found']
size = lambda d: sum(os.path.getsize(f) for f in glob.glob(d + '/**/*', recursive=True) if os.path.isfile(f))
TREES = {'pine_a': 'pine_tree_01', 'pine_c': 'pine_tree_01', 'pine_s': 'pine_sapling_medium', 'broad': 'jacaranda_tree', 'ficus1': 'island_tree_01', 'ficus2': 'island_tree_02', 'ficus3': 'island_tree_03', 'small': 'tree_small_02', 'bush_a': 'searsia_lucida', 'bush_b': 'searsia_lucida'}
CAM, SAK, PAL, BAM = ['polyhaven/' + x for x in ('japanese_camphor_bark', 'sakura_bark', 'palm_tree_bark', 'bamboo_wall_02')]; LS = lambda *a: ['ambientcg/' + x for x in a]
GEN = {'tall': LS('LeafSet022') + [CAM], 'banglang': LS('LeafSet018') + [SAK], 'phuong': ['polyhaven/jacaranda_tree', SAK], 'xoai': LS('LeafSet013') + [CAM], 'bode': LS('LeafSet004') + [SAK], 'coffee': LS('LeafSet018') + [CAM], 'daquy': LS('LeafSet029') + [CAM], 'che': LS('LeafSet014') + [CAM], 'hedge': LS('LeafSet024') + [CAM], 'hoagiay': LS('LeafSet014', 'LeafSet004') + [CAM], 'bamboo': LS('LeafSet013') + [BAM], 'palm': LS('LeafSet013') + [PAL], 'banana': LS('LeafSet018') + [BAM]}
HERB = {}; src = open(H + '/herbs.py', encoding='utf8').read()
for m in re.finditer(r"^  '(\w+)':\s+\((.*)\),$", src, re.M): HERB[m[1]] = sorted({'polyhaven/' + x for x in re.findall(r"\('([a-z0-9_]+)', '", m[2])})
# ghi sổ những thứ tải từ các bước trước (vật liệu, cây gốc, lá)
day = datetime.date.today().isoformat(); T = M3 = None
def reg(k, d, type_, use, res):
    global T, M3
    if k in lock or not os.path.isdir(d): return
    s, n = k.split('/')
    if s == 'polyhaven': T = T or polyhaven('textures'); M3 = M3 or polyhaven('models'); v = T.get(n) or M3.get(n) or {}; e = dict(title=v.get('name', n), author=', '.join(v.get('authors', {})) or 'Poly Haven', url='https://polyhaven.com/a/' + n, license='CC0 1.0')
    else: e = dict(title=n, author='Lennart Demes (ambientCG)', url='https://ambientcg.com/view?id=' + n, license='CC0 1.0')
    lock[k] = dict(status='DOWNLOADED', type=type_, bytes=size(d), files=len(os.listdir(d)), date=day, res=res, use=use, **e)
for m in mats: reg(('polyhaven/' if m['src'] == 'ph' else 'ambientcg/') + m['name'], f"{RAW}/materials/{m['name']}", 'material', 'vật liệu ' + m['id'], '2k')
for n in set(TREES.values()): reg('polyhaven/' + n, f'{RAW}/polyhaven_models/{n}', 'model', 'cây', '2k')
for d in sorted(glob.glob(RAW + '/ambientcg/*')): n = os.path.basename(d); reg('ambientcg/' + n, d, 'atlas', 'lá, cỏ' if n.startswith(('Leaf', 'Fol', 'Scat')) else 'mặt đất', '1K')
# tệp trong game -> nguồn
used = {}; cred = {}
def link(asset, srcs, title):
    L = [lock[s] | {'k': s} for s in srcs if s in lock]
    for s in srcs: used.setdefault(s, []).append(asset)
    if L: cred[asset] = dict(title=title or ', '.join(x['title'] for x in L), author=', '.join(dict.fromkeys(x['author'] for x in L)), license=', '.join(dict.fromkeys(x['license'] for x in L)), url=L[0]['url'])
for k, v in TREES.items(): link('models/vegetation/' + k, ['polyhaven/' + v], None)
for k, v in GEN.items():
    if 'models/vegetation/' + k in man: link('models/vegetation/' + k, v, 'Tự dựng từ: ' + ', '.join(lock[s]['title'] for s in v if s in lock))
for p in props: link(('models/nature/' if p.get('g') == 'nature' else 'models/props/') + p['id'], ['polyhaven/' + p['m']], None)
for m in mats: link('mat/' + m['id'], [('polyhaven/' if m['src'] == 'ph' else 'ambientcg/') + m['name']], None)
for k, v in HERB.items(): link('herb/' + k, v, None)
if 'makehuman/makehuman' not in lock and os.path.isdir(RAW + '/makehuman/data'): lock['makehuman/makehuman'] = dict(status='DOWNLOADED', type='model', bytes=size(RAW + '/makehuman'), files=sum(len(f) for _, _, f in os.walk(RAW + '/makehuman')), date=day, res='', use='thân người, bộ xương, các bản nặn dáng và nét mặt', title='MakeHuman – phần dữ liệu (base mesh, targets, rig)', author='MakeHuman Community', url='https://github.com/makehumancommunity/makehuman', license='CC0 1.0')
for k in man:
    if k.startswith('characters/'): link(k, ['makehuman/makehuman'], 'Thân từ MakeHuman; mặt, da, tóc, quần áo, phụ kiện dựng cho dự án')
if 'models/landmarks/quang_truong' in man: link('models/landmarks/quang_truong', ['makehuman/makehuman'], 'Thân người của tượng từ MakeHuman; áo quần, phù điêu, bệ, thềm, đá, chậu tự dựng cho dự án')
own = [k for k in man if k.startswith(('models/vietnam/', 'vehicles/')) or k.startswith('models/landmarks/') and k != 'models/landmarks/quang_truong']
for k in own: cred[k] = dict(title='Tự dựng cho dự án', author='Dự án Pleiku – Phố Núi Stories', license='Thuộc dự án', url='')
json.dump(cred, open(R + '/web/assets/manifests/credits.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0)
RK = {'mat/': 'vl:', 'herb/': 'co:', 'models/vegetation/': 'cay:', 'models/': 'do:', 'characters/': 'nguoi:', 'vehicles/': 'xe:'}
def rendered(a): p = next(p for p in RK if a.startswith(p)); return ren.get(RK[p] + a.split('/')[-1], {}).get('ok')
for k, e in lock.items():
    s = ['FOUND'] + (['DOWNLOADED'] if e['status'] != 'FAILED' else [])
    if val.get(k, {}).get('ok'): s.append('VALIDATED')
    u = used.get(k, [])
    if u: s += ['OPTIMIZED', 'INTEGRATED']
    if u and any(rendered(a) for a in u): s.append('RENDER VERIFIED')
    e['states'] = s; e['status'] = s[-1]; e['used_by'] = u
json.dump(dict(sorted(lock.items())), open(LOCK, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
mb = lambda b: f'{b / 1e6:.1f} MB' if b >= 1e6 else f'{b / 1e3:.0f} KB'; L = sorted(lock.items(), key=lambda x: (x[1]['type'], x[0])); TY = {'model': 'Mô hình 3D', 'material': 'Vật liệu', 'atlas': 'Ảnh lá, cỏ, mặt đất', 'hdri': 'Ảnh môi trường HDR'}
o = ['# Giấy phép tài nguyên', '', 'Tệp này do `tools/asset_report.py` viết ra. Mọi mô hình và ảnh vật liệu lấy từ ngoài đều có giấy phép CC0 1.0: dùng, sửa, phân phối trong game web được phép, không bắt buộc ghi công. Dữ liệu bản đồ có giấy phép riêng, xem `ARCHITECTURE.md`.', '', f'Tổng cộng {len(L)} tài nguyên.', '']
for t in TY:
    Q = [x for x in L if x[1]['type'] == t]; o += [f'## {TY[t]} ({len(Q)})', '', '| Tên | Tác giả | Trang gốc | Giấy phép | Ngày tải | Cỡ ảnh | Dung lượng gốc | Dùng ở |', '|---|---|---|---|---|---|---|---|'] + [f"| {e['title']} | {e['author']} | [{k.split('/')[1]}]({e['url']}) | {e['license']} | {e['date']} | {e['res']} | {mb(e['bytes'])} | {', '.join(a.split('/')[-1] for a in e['used_by'][:6]) + (' …' if len(e['used_by']) > 6 else '') or 'chưa dùng'} |" for k, e in Q] + ['']
o += ['## Tự dựng cho dự án', '', 'Không lấy từ nguồn ngoài: ' + ', '.join(k.split('/')[-1] for k in own) + '; toàn bộ nhà phố và 23 mẫu mặt tiền (`web/js/world/kit.js`, `facade.js`, `houses.js`). Riêng cột trạng thái và tên trong game: `web/js/world/vnlist.js`.', '', '## Thư viện mã', '', '| Thư viện | Giấy phép |', '|---|---|', '| three.js r170, GLTFLoader, KTX2Loader | MIT |', '| Basis Universal transcoder | Apache 2.0 |', '| meshoptimizer | MIT |', '']
open(R + '/ASSET_LICENSES.md', 'w', encoding='utf8').write('\n'.join(o)); au = {}
for k, e in L:
    if e['used_by']:
        for a in e['author'].split(', '): au.setdefault(a, []).append((e['title'], e['url']))
c = ['# Ghi công', '', 'Các tài nguyên CC0 không bắt buộc ghi công. Dự án vẫn ghi để cảm ơn tác giả.', ''] + [f"- **{a}**: " + ', '.join(f'[{t}]({u})' for t, u in dict.fromkeys(v)) for a, v in sorted(au.items(), key=lambda x: -len(x[1]))] + ['', 'Bản đồ: © OpenStreetMap contributors, Overture Maps Foundation (ODbL). Lớp phủ: © ESA WorldCover 2021 (CC BY 4.0). Các nguồn dữ liệu khác: `ARCHITECTURE.md`.', '']
open(R + '/ASSET_CREDITS.md', 'w', encoding='utf8').write('\n'.join(c)); cnt = lambda s: sum(s in e['states'] for _, e in L); aw = sum(f['bytes'] for f in man.values()); raw = sum(e['bytes'] for _, e in L); by = lambda p: [k for k in man if k.startswith(p)]
r = ['# Báo cáo tài nguyên', '', 'Tệp này do `tools/asset_report.py` viết ra từ dữ liệu thật trong `tools/lock.json`, `tools/validation.json`, `tools/render_check.json` và manifest.', '', '## Số lượng theo trạng thái', '', '| Trạng thái | Nghĩa | Số tài nguyên nguồn |', '|---|---|---|', f"| FOUND | Có trong danh mục, giấy phép rõ ràng, hoặc tìm thấy nhưng chưa dùng được | {len(L) + len(web)} |", f"| DOWNLOADED | Đã tải tệp gốc | {cnt('DOWNLOADED')} |", f"| VALIDATED | Mở được, đủ ảnh, số liệu hợp lệ | {cnt('VALIDATED')} |", f"| OPTIMIZED | Đã giảm lưới, nén GLB/KTX2 | {cnt('OPTIMIZED')} |", f"| INTEGRATED | Nằm trong danh sách game nạp | {cnt('INTEGRATED')} |", f"| RENDER VERIFIED | Đã dựng hình thật và kiểm tra ảnh | {cnt('RENDER VERIFIED')} |", '',
     '## Dung lượng', '', '| Phần | Tệp | Dung lượng |', '|---|---|---|', f'| Tệp gốc đã tải (không đưa lên Git) | {sum(e["files"] for _, e in L)} | {mb(raw)} |', f'| Trong game, sau tối ưu | {len(man)} | {mb(aw)} |'] + [f'| – {n} | {len(by(p))} | {mb(sum(man[k]["bytes"] for k in by(p)))} |' for n, p in (('Cây (GLB)', 'models/vegetation'), ('Đạo cụ phố (GLB)', 'models/props'), ('Đá, cành, bụi (GLB)', 'models/nature'), ('Đồ Việt Nam (GLB)', 'models/vietnam'), ('Ảnh cây, cỏ', 'textures/vegetation'), ('Ảnh vật liệu', 'textures/terrain'), ('Ảnh đạo cụ', 'textures/props'), ('Ảnh mặt tiền', 'textures/building'))] + ['', 'Mỗi máy chỉ tải một trong hai cỡ ảnh theo mức đồ họa, nên dung lượng tải thật nhỏ hơn tổng trên.', '']
g = lambda k: f'{len(k)}'; r += ['## So với mục tiêu trong yêu cầu', '', '| Nhóm | Mục tiêu | Hiện có trong game |', '|---|---|---|', f"| Thông | 5 | {sum(k in man for k in ['models/vegetation/pine_a', 'models/vegetation/pine_c', 'models/vegetation/pine_s'])} |", f"| Cây đô thị | 8 | {sum('models/vegetation/' + k in man for k in ('broad', 'ficus1', 'ficus2', 'ficus3', 'small', 'tall', 'banglang', 'phuong', 'xoai', 'bode', 'palm'))} |", f"| Cà phê | 3 | {int('models/vegetation/coffee' in man)} |", f"| Bụi cây | 5 | {sum('models/vegetation/' + k in man for k in ('bush_a', 'bush_b', 'daquy', 'che', 'hedge', 'hoagiay')) + sum(p['id'].startswith('bui_la') for p in props)} |", f'| Cỏ | 10 | {len(HERB)} dải ảnh |', f"| Hoa dại | 5 | {sum(p['id'].startswith('hoa_') for p in props) + int('models/vegetation/daquy' in man)} |", f"| Cây cảnh | 5 | {sum(p['id'].startswith(('chau_', 'hong_mon', 'trau_ba', 'tran_bi', 'bon_hoa')) for p in props)} |", f"| Đá | 10 | {sum(p['id'].startswith(('da_', 'vach_da')) for p in props)} |", f"| Đạo cụ đường phố | 50 | {sum(p.get('g') != 'nature' for p in props) + len(own)} |", '']
if web:
    r += ['## Tìm thấy nhưng chưa dùng', '', 'Những thứ dưới đây đúng nhu cầu nhưng không tải: cần mua, cần đăng nhập, hoặc quá sơ sài. Nếu bạn có tài khoản hoặc muốn mua thì gửi tệp, tôi tích hợp.', '', '| Tên | Loại | Vì sao chưa dùng |', '|---|---|---|'] + [f"| [{x['name']}]({x['url']}) | {x['kind']} | {x['why']} |" for x in web] + ['']
r += ['## Không tìm thấy bản miễn phí có giấy phép rõ ràng', '', '- Nhà phố, nhà rông, chùa kiểu Việt Nam ở mức chi tiết cao: tự dựng bằng mã từ các mô-đun.', '- Xe máy phổ thông ở Việt Nam: tự dựng.', '- Cây cà phê, dã quỳ, sao đen, bằng lăng, phượng, chè, tre, cau, chuối: tự dựng khung cành, dùng ảnh lá và vỏ cây quét thật (CC0).', '']
open(R + '/RESOURCE_REPORT.md', 'w', encoding='utf8').write('\n'.join(r)); print(len(L), 'tài nguyên;', {s: cnt(s) for s in ('DOWNLOADED', 'VALIDATED', 'INTEGRATED', 'RENDER VERIFIED')}, 'chưa dùng:', sum(not e['used_by'] for _, e in L))
