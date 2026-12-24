# Công cụ dựng tài nguyên

Game không cần thư mục này để chạy: mọi tệp game dùng đã nằm trong `web/`. Chỉ cần tới khi muốn thêm hoặc dựng lại tài nguyên.
Dữ liệu gốc tải về nằm ở `tools/cache/` (không đưa lên Git).

| Bước | Lệnh |
|---|---|
| Cài công cụ (Python, Blender dạng module, gltf-transform, basisu) | `bash tools/setup.sh` |
| Cây: từ bản quét sang lưới ba mức, thẻ lá, ảnh nhìn xa | `tools/cache/blender/bin/python tools/plants.py <mã cây> tools/cache/raw/polyhaven_models tools/cache/plants` |
| Gộp cây, xuất GLB nén meshopt | `python tools/pack_plants.py`, `node tools/build_glb.mjs` |
| Vật liệu mặt phẳng | `python tools/fetch_materials.py`, `python tools/pack_materials.py` |
| Nén KTX2 | `bash tools/encode.sh ...` (cú pháp ở đầu tệp) |
| Cập nhật danh mục sau khi đổi tệp trong `web/assets` | `python tools/generate_manifest.py` |

Kiểm tra:

```bash
node tests/smoke.cjs --q=medium
```

```bash
node tests/smoke.cjs --q=low --block=models/
```
