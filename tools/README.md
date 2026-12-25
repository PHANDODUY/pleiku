# Công cụ dựng tài nguyên

Game không cần thư mục này để chạy: mọi tệp game dùng đã nằm trong `web/`. Chỉ cần tới khi muốn thêm hoặc dựng lại tài nguyên.
Dữ liệu gốc tải về nằm ở `tools/cache/` (không đưa lên Git).

## Chuẩn bị

```bash
bash tools/setup.sh
```

```bash
tools/cache/venv/bin/python tools/download_assets.py
```

Lệnh thứ hai tải lại đúng các tài nguyên ghi trong `tools/lock.json` (nguồn, địa chỉ, mã băm).

## Dựng lại từng phần

| Phần | Lệnh, theo thứ tự |
|---|---|
| Tìm thêm tài nguyên trên Poly Haven, ambientCG | `search_assets.py` |
| Vật liệu mặt phẳng (`materials.json`) | `pack_materials.py cache/raw/materials cache/pack/surface` → `compress_textures.py surface` |
| Cây từ bản quét, cây tự dựng | chạy trong `tools/cache`: `blender/bin/python ../plants.py <mã> raw/polyhaven_models plants`, `blender/bin/python ../plants_gen.py <mã> plants` → `pack_plants.py` → `node build_glb.mjs` → `compress_textures.py leaf imp bark` |
| Cỏ | `herbs.py` → `pack_herbs.py` → `compress_textures.py herb` |
| Đạo cụ quét (`props.json`) | `node build_props.mjs` → `compress_textures.py street nature` |
| Đồ vật Việt Nam tự dựng | `node build_vn.mjs` |
| Lớp dán | `build_decals.py` → `compress_textures.py decal` |
| Ảnh mặt tiền nhà cho cự ly xa | `node bake_facades.cjs` → `compress_textures.py facade` |
| Xe | `node vehicles/check.mjs <mẫu>` → `node vehicles/build.mjs <mẫu>` |
| Nhân vật | `characters/build.py <mã>` → `node characters/pack.mjs <mã>` → `compress_textures.py skin`. Cần `cache/raw/makehuman` (thư mục `data` trong kho makehumancommunity/makehuman) |
| Ô tô chạy phố | `node traffic/build.mjs [mã] [--mesh] [--art]` → `compress_textures.py cars` |
| Người đi đường | `characters/npc.py [mã]` → `node characters/pack.mjs npc_<mã>` → `compress_textures.py npc` |
| Địa danh | `landmarks/statue.py` (tượng, cần `cache/raw/makehuman`) → `landmarks/relief.py` (phù điêu, chữ khắc) → `landmarks/square.py`, `landmarks/ring_tower.py` → `node landmarks/pack.mjs quang_truong`, `node landmarks/pack.mjs thap_phu_dong`. Ảnh: `encode.sh` với thư mục `cache/pack/quangtruong`, 6 lớp, kiểu A và N |
| Danh mục xe | `vehicle_registry.py` |
| Bản phát hành gọn | `node release.mjs` |

`MESH_ONLY=1` trước lệnh dựng cây: chỉ dựng lại lưới, giữ ảnh đã chụp.

## Sau mỗi lần thay đổi

```bash
python3 tools/generate_manifest.py
```

```bash
tools/cache/venv/bin/python tools/validate_assets.py
```

```bash
python3 tools/asset_report.py
```

Lệnh cuối viết lại `ASSET_LICENSES.md`, `ASSET_CREDITS.md`, `RESOURCE_REPORT.md`. Cột RENDER VERIFIED lấy từ `tools/render_check.json`, do `tests/thumbs.cjs` ghi.

Tổng quan các công cụ còn lại: `optimize_models.py` và `generate_lod.py` gọi các bước giảm lưới và kiểm tra ba mức chi tiết; `web_findings.json` ghi những tài nguyên tìm thấy ngoài hai nguồn trên cùng lý do dùng hoặc không dùng.
