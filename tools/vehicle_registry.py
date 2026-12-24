#!/usr/bin/env python3
"""Danh mục phương tiện. Lần đầu đọc danh sách trong docs/YEU_CAU_PHUONG_TIEN.md để tạo web/data/vehicles/*.json; những lần sau chỉ giữ dữ liệu JSON
đã có và viết lại VEHICLE_ROADMAP.md từ đó. Thông số kỹ thuật để null cho tới khi có nguồn công khai (trường spec_source), không điền số đoán.
  python tools/vehicle_registry.py"""
import json, os, re, unicodedata
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = R + '/web/data/vehicles'; os.makedirs(D, exist_ok=True)
STATE = ['PLANNED', 'MODEL_FOUND', 'LICENSE_VERIFIED', 'MODEL_READY', 'INTEGRATED', 'DRIVABLE', 'TESTED']; VI = dict(zip(STATE, ['Dự kiến', 'Đã tìm được mẫu', 'Đã xác minh giấy phép', 'Mẫu xong', 'Đã vào game', 'Lái được', 'Đã kiểm thử']))
FIRST = ['Honda Air Blade 160', 'Honda Winner X', 'Honda SH 160i', 'Honda Vision', 'Honda Wave Alpha', 'Yamaha Exciter 155 VVA', 'Honda CR-V', 'Kia K5', 'Kia Carnival', 'Mazda CX-5', 'Ford Ranger', 'Toyota Vios']
slug = lambda s: re.sub(r'[^a-z0-9]+', '_', unicodedata.normalize('NFD', s.replace('đ', 'd').replace('Đ', 'D')).encode('ascii', 'ignore').decode().lower()).strip('_')
SPEC = ['year', 'displacement_cc', 'engine', 'power_hp', 'torque_nm', 'mass_kg', 'wheelbase_mm', 'length_mm', 'width_mm', 'height_mm', 'gears', 'transmission', 'fuel_l', 'battery_kwh', 'accel_0_100_s', 'top_speed_kmh', 'seats']
FILES = {'PIAGGIO / VESPA': 'vespa', 'MERCEDES-BENZ': 'mercedes', 'BMW MOTORRAD': 'bmw', 'XE ĐIỆN': 'vinfast', 'XE THỂ THAO VÀ SIÊU XE': 'supercars', 'XE CHUYÊN DỤNG': 'special'}
MAKER = {'PIAGGIO / VESPA': None, 'MERCEDES-BENZ': 'Mercedes-Benz', 'BMW MOTORRAD': 'BMW', 'XE ĐIỆN': 'VinFast', 'XE THỂ THAO VÀ SIÊU XE': None, 'XE CHUYÊN DỤNG': None, 'VINFAST': 'VinFast', 'BMW': 'BMW', 'KIA': 'Kia'}
def parse():
    t = open(R + '/docs/YEU_CAU_PHUONG_TIEN.md', encoding='utf8').read(); a = t.index('1. MOTORCYCLE COLLECTION'); b = t.index('2. CAR COLLECTION'); c = t.index('3. REALISTIC VEHICLE MODELS'); out = {}
    for kind, s in (('moto', t[a:b]), ('car', t[b:c])):
        g = None
        for l in s.split('\n'):
            l = l.strip(); m = re.match(r'^([A-ZÀ-Ỹ][A-ZÀ-Ỹ /\-]+):$', l)
            if m: g = m[1]; continue
            if l.startswith('- ') and g:
                n = l[2:].rstrip('.'); mk = MAKER.get(g, g.title()); full = n if not mk or n.lower().startswith(mk.lower()) else mk + ' ' + n
                if g == 'XE CHUYÊN DỤNG': full = n
                f = FILES.get(g, g.lower()); out.setdefault(f, []).append(dict(id=slug(full), ref=full, maker=mk or full.split()[0], kind='special' if g == 'XE CHUYÊN DỤNG' else kind, segment=None, priority=next((i + 1 for i, x in enumerate(FIRST) if x == full), None), status='PLANNED', name=None, model=None, license=None, spec={k: None for k in SPEC}, spec_source=None))
    return out
new = parse(); allv = []
for f, L in new.items():
    p = f'{D}/{f}.json'; old = {v['id']: v for v in json.load(open(p, encoding='utf8'))['vehicles']} if os.path.exists(p) else {}; V = [old.get(v['id'], v) for v in L] + [v for k, v in old.items() if k not in {x['id'] for x in L}]
    json.dump(dict(version=1, vehicles=V), open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); allv += [(f, v) for v in V]
json.dump(dict(version=1, files=[f + '.json' for f in new], states=STATE), open(D + '/index.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
M = [(f, v) for f, v in allv if v['kind'] == 'moto']; C = [(f, v) for f, v in allv if v['kind'] == 'car']; X = [(f, v) for f, v in allv if v['kind'] == 'special']; cnt = {s: sum(v['status'] == s for _, v in allv) for s in STATE}
DONE = [v for _, v in allv if v['status'] in ('DRIVABLE', 'TESTED')]
o = ['# Lộ trình phương tiện', '', f'Danh mục hiện có {len(allv)} mục: {len(M)} xe máy và mô tô, {len(C)} ô tô, {len(X)} xe chuyên dụng. Yêu cầu gốc: `docs/YEU_CAU_PHUONG_TIEN.md`. Tệp này do `tools/vehicle_registry.py` viết ra từ `web/data/vehicles/*.json`; sửa dữ liệu ở JSON rồi chạy lại công cụ.', '',
     '## Trạng thái', '', '| Trạng thái | Nghĩa | Số xe |', '|---|---|---|'] + [f'| {s} | {VI[s]} | {cnt[s]} |' for s in STATE] + ['',
     '## Cách làm', '', '1. Hoàn thiện một chiếc xe ga cỡ Air Blade 160 và một chiếc SUV cỡ CR-V, lái được, có vật liệu, chuyển động và vật lý riêng.', '2. Dựng nốt 10 xe còn lại trong nhóm ưu tiên.', '3. Nhân rộng theo hãng. Mỗi xe có hình dáng, kích thước, nội thất, thông số riêng; không đổi màu một mẫu để thay cho xe khác.', '',
     'Về bản quyền: tên xe thật ở cột "Xe tham chiếu" chỉ dùng để chọn phân khúc, tỷ lệ và tìm thông số công khai. Mẫu 3D trong game chỉ mang nhãn hiệu, logo khi có giấy phép phù hợp; chưa có thì dùng thiết kế nguyên bản cùng phân khúc.', '',
     'Thông số kỹ thuật để trống cho tới khi có nguồn công khai ghi ở `spec_source`.', '', '## Xe đã lái được', '', '| Xe trong game | Cỡ theo xe tham chiếu | Tệp | Quyền sử dụng |', '|---|---|---|---|'] + [f"| {v['name']} | {v['ref']} | `web/assets/{v['model']}.glb` | {v['license']} |" for v in DONE] + ['', 'Chưa ghi TESTED vì mới kiểm tra tự động và trên trình duyệt giả lập, chưa thử trên điện thoại thật.', '', '## 12 xe ưu tiên', '', '| Thứ tự | Xe tham chiếu | Trạng thái |', '|---|---|---|'] + [f"| {v['priority']} | {v['ref']} | {v['status']} |" for _, v in sorted((x for x in allv if x[1]['priority']), key=lambda x: x[1]['priority'])]
o += ['', '## Ô tô chạy phố và xe đậu', '', 'Tám dáng xe nguyên bản cho giao thông: sedan hạng B, sedan hạng D, xe nhỏ 5 cửa, MPV 7 chỗ, SUV đô thị, bán tải ca-bin kép, xe khách 16 chỗ, xe tải nhẹ (`tools/traffic/specs.mjs`). Mỗi mẫu có thân riêng, không đổi màu một mẫu thay cho mẫu khác. Chỉ nhìn từ ngoài: chưa có nội thất, chưa mở cửa được, chưa lái được, nên **không** tính vào danh mục bên dưới.']
for t, L in (('Xe máy và mô tô', M), ('Ô tô', C), ('Xe chuyên dụng', X)):
    o += ['', f'## {t}', '', '| Mã | Xe tham chiếu | Trạng thái |', '|---|---|---|'] + [f"| `{v['id']}` | {v['ref']} | {v['status']} |" for _, v in L]
PARTS = [('Mẫu và vật liệu', 'Chi tiết xe máy (mục 4), ô tô có nội thất (mục 5), sơn phủ bóng, kính, cao su, kim loại, bảng màu sơn (mục 6)', 'Xong cho hai xe mẫu: 12 màu sơn, kính, bụi đất đỏ, nội thất, ba mức chi tiết'), ('Chuyển động', 'Bánh, tay lái, phuộc, cửa, cốp, gạt mưa, chân chống, lên xuống xe (mục 4, 5)', 'Có cho hai xe mẫu; lên xuống xe và mũ bảo hiểm chờ nhân vật'), ('Vật lý', 'CVT, số, côn tay, điện; ảnh hưởng mặt đường, dốc, mưa (mục 7)', 'Có hộp số vô cấp và hộp số cấp, bám đường theo mặt đường và mưa, phanh, trượt, va chạm; côn tay và xe điện chưa làm. Kiểm tra: `node tests/physics.mjs`'), ('Âm thanh', '10 nhóm động cơ theo vòng tua và tải (mục 8)', 'Có 2 trong 10 nhóm (xe ga, ô tô 4 máy), gió, lốp, còi, xi nhan; đều tự tổng hợp'), ('Biển số 81', 'Tạo, đăng ký, chọn biển hư cấu (mục 9)', 'Mới có biển mẫu 81-B1 và 81A; chưa có đăng ký, chọn biển'), ('Showroom, chợ xe cũ', 'Xem, lái thử, mua, bán, trả góp (mục 10)', 'PLANNED'), ('Gara độ xe', 'Thay chi tiết, xem trước và sau, lưu theo từng xe (mục 11)', 'Mới đổi được màu sơn ở menu'), ('Xe riêng của bốn nhân vật', 'Chìa khóa, gara, nhiên liệu, odometer, mượn xe, chở nhau (mục 12)', 'PLANNED'), ('Giao thông', 'Tỷ lệ xe theo khu vực và giờ (mục 13)', 'PLANNED'), ('Tối ưu', 'iPhone 15 trở lên, tải theo nhu cầu, ba mức chi tiết (mục 14)', 'Có ba mức chi tiết và tự giảm độ phân giải; chưa đo trên máy thật')]
o += ['', '## Hệ thống đi kèm', '', '| Phần | Nội dung | Trạng thái |', '|---|---|---|'] + [f'| {a} | {b} | {c} |' for a, b, c in PARTS]
o += ['', '## Xe mặc định của bốn nhân vật (theo yêu cầu, tạm thời)', '', '| Nhân vật | Xe máy | Ô tô |', '|---|---|---|', '| Tienno | Honda Air Blade 160 đen nhám | Honda CR-V đen |', '| Duyno | Honda Winner X đỏ đen | Ford Ranger Raptor |', '| Duccong | Honda SH 160i trắng | Kia K5 trắng |', '| Rom | Yamaha Exciter 155 xanh | Mazda CX-5 xám |', '']
open(R + '/VEHICLE_ROADMAP.md', 'w', encoding='utf8').write('\n'.join(o)); print(len(allv), 'xe:', len(M), 'xe máy,', len(C), 'ô tô,', len(X), 'chuyên dụng;', 'ưu tiên', sum(1 for _, v in allv if v['priority']))
