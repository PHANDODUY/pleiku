# Kiến trúc

## Luồng dữ liệu

```text
Overture/OpenStreetMap ─┐
Copernicus DEM ─────────┤ 01, 02       03_build_world.py            04_export_web.py
ESA WorldCover ─────────┼───► gis/raw/ ───► gis/out/world.npz, .json ───► web/data/world.bin (2,45 MB)
Sentinel-2 ─────────────┘                          └─► gói cho Unreal (chưa có)

Poly Haven, ambientCG ──► art/fetch_materials.py ─► art/pack_materials.py ─► art/encode.sh ─► web/tex/*.ktx2
Cây quét Poly Haven ────► art/plants*.py (Blender) ─► web/tex, web/data (đang làm)
```

## Thư mục

| Đường dẫn | Nội dung |
|---|---|
| `gis/` | Tải dữ liệu bản đồ thật và dựng thế giới. `gis/raw/` 142 MB không đưa lên Git, `gis/out/` là kết quả |
| `art/materials.json` | Danh sách vật liệu PBR: nguồn, tên, cỡ thật của ô lặp |
| `art/*.py`, `art/encode.sh` | Tải ảnh gốc, đóng gói, nén KTX2. Ảnh gốc không đưa vào repo |
| `web/index.html`, `web/js/dev.js` | Trang chạy thử hiện tại (chưa phải giao diện game) |
| `web/js/gfx/` | Lõi đồ họa HDR, xem mục dưới |
| `web/js/world/` | Địa hình, đường, nhà, cây, hồ, nạp ô bản đồ |
| `web/tex/`, `web/data/`, `web/lib/` | Texture nén, dữ liệu bản đồ, thư viện |
| `docs/so_sanh/` | Ảnh trước và sau ở 8 vị trí cố định |
| `REFERENCES.md` | Mô tả địa điểm thật và nguồn |

## Lõi đồ họa `web/js/gfx/`

| Tệp | Việc |
|---|---|
| `shader.js` | Phần chiếu sáng chung cho mọi `MeshStandardMaterial`/`MeshPhysicalMaterial`: nắng, bóng, trời, phản chiếu, đèn đường, phối cảnh khí quyển. `standard()`, `physical()`, `caster()` |
| `atmos.js`, `sky.js` | Tán xạ Rayleigh và Mie, mặt trời theo vị trí thật của Pleiku, trăng, sao, 9 kiểu thời tiết, bản đồ môi trường |
| `clouds.js` | Mây khối dò tia, ghi dần vào ảnh toàn cảnh |
| `shadows.js` | Bóng nắng 2–4 tầng trong một tấm độ sâu, lọc PCF hoặc PCSS |
| `groundmap.js` | Ảnh nhìn từ trên quanh camera và độ thoáng bầu trời ở 12 độ cao: ánh sáng gián tiếp trong phố, bụi đất ven đường |
| `lamps.js` | Tới 254 đèn đêm chia theo lưới ô 4 m |
| `mats.js`, `matlist.js` | Mảng vật liệu quét thật, hàm lấy mẫu không lộ vết lặp, trộn theo độ cao |
| `post.js` | AO (GTAO), bóng tiếp xúc, tia nắng, TAA, bloom, phơi sáng tự động, AgX, khử răng cưa, làm nét |
| `quality.js` | Năm mức đồ họa, mỗi mức là thiết lập thật |

Kênh alpha của ảnh HDR lưu tỷ lệ ánh sáng gián tiếp, nên AO chỉ làm tối phần đó. Trình duyệt không có ray tracing phần cứng và game không tự nhận là có.

## Dữ liệu thế giới

`world.npz`:

| Mảng | Kích thước | Ý nghĩa |
|---|---|---|
| `height` | 986 × 956 | Độ cao trừ 700 m, ô 40 m, hàng theo z, cột theo x, góc (−13400, −26000) |
| `cover` | 1332 × 935 | Mã lớp phủ, ô 20 m, góc (−5632, −18432) |
| `node` | 20104 × 2 | Nút giao (x, z) |
| `eA eB eC eN eO eR eW eS` | 25991 | Đoạn đường: nút đầu, nút cuối, loại, tên, một chiều (từ A đến B), cầu, bề rộng lòng đường, bề rộng vỉa hè |
| `ePtr`, `eP` | 25992; 86507 × 2 | Các điểm của từng đoạn đường |
| `b_x b_z b_w b_d b_a b_f b_t b_c` | 142182 | Nhà: tâm, rộng mặt tiền, sâu, góc, số tầng, loại cửa hàng, loại đường trước nhà |

- Góc nhà `a`: mặt tiền chạy dọc theo (cos a, sin a) và nhìn ra phía (sin a, −cos a).
- Độ cao phải nội suy bằng B-spline bậc ba không lọc trước (như `cubic_sampler`), nếu không đường và nhà sẽ lệch mặt đất.
- Mã lớp phủ: 0 cỏ, 1 đô thị, 2 cà phê, 3 chè, 4 thông, 5 cây tạp, 6 đất đỏ, 7 nước, 8 hoa màu, 9 cỏ hồng, 10 đá, 11 ruộng (chưa dùng), 12 dã quỳ, 13 lát đá, 14 cỏ công viên.
- Loại đường: 0 quốc lộ, 1 trục chính, 2 đường lớn, 3 đường vừa, 4 khu dân cư, 5 liên xã, 6 ngõ, 7 đường đất, 8 lối đi bộ.
- Loại cửa hàng: 0 nhà ở, 1 cà phê, 2 ăn uống, 3 tạp hóa, 4 thời trang, 5 tóc và spa, 6 thuốc và nha khoa, 7 sửa xe, 8 điện tử, 9 khách sạn, 10 ngân hàng, 11 cơ quan, 12 gym, 13 hoa và quà, 14 vật liệu xây dựng, 15 cây xăng.

`world.json`: khung toạ độ, tên đường, nút có đèn giao thông, nhãn, nơi công cộng, vùng (công viên, trường, bệnh viện, quảng trường, sân), nhà có tên, địa danh, hồ.

## Địa danh

| Địa danh | Mã | x, z (m) | Vị trí | Nguồn |
|---|---|---|---|---|
| Quảng trường Đại Đoàn Kết | `quang_truong` | 0, 0 | Chắc chắn | OSM: plaza |
| Sân vận động Pleiku | `san_van_dong` | -113, 381 | Chắc chắn | OSM: stadium |
| Chợ Pleiku | `cho_pleiku` | -884, 488 | Chắc chắn | Overture place: Trung tâm thương mại Pleiku |
| Chợ đêm Pleiku | `cho_dem` | -936, 375 | Chắc chắn | OSM: information |
| Bùng binh Hoa Lư | `hoa_lu` | 95, -376 | Chắc chắn | OSM: park |
| Bùng binh Phù Đổng | `phu_dong` | 917, 1249 | Chắc chắn | OSM: park |
| Chùa Minh Thành | `minh_thanh` | 67, 1807 | Chắc chắn | Overture place |
| Công viên Diên Hồng | `dien_hong` | -866, 1534 | Chắc chắn | OSM: park |
| Biển Hồ T'Nưng | `bien_ho` | -697, -6301 | Chắc chắn | OSM: viewpoint + lake |
| Biển Hồ Chè | `bien_ho_che` | 427, -8840 | Chắc chắn | OSM: vườn Chè Biển Hồ; Overture: Hàng Thông Trăm Tuổi |
| THPT Chuyên Hùng Vương | `chuyen_hung_vuong` | -694, 731 | Chắc chắn | OSM: school |
| THPT Pleiku | `thpt_pleiku` | 1084, -864 | Chắc chắn | Overture place: Trường THPT Pleiku |
| Núi Đá | `nui_da` | -3117, 1372 | **Cần xác minh** | Suy ra từ mô tả báo chí + đỉnh đồi hình nón 859 m trên DEM cạnh đường Nguyễn Văn Cừ |
| Đồi Thông Diên Phú | `doi_thong` | -1041, 5519 | Chắc chắn | Đo theo ảnh chụp Google Maps trong bài của MIA.vn, nắn bằng 3 điểm mốc |
| Núi lửa Chư Đang Ya | `chu_dang_ya` | 5232, -16258 | Chắc chắn | OSM: peak |
| Đồi cỏ hồng Glar | `glar` | 10486, 2277 | **Cần xác minh** | Mảng đồi cỏ khô lớn cạnh rừng thông trên ảnh Sentinel-2, giữa Đak Đoa và Glar |

Quán người dùng nêu tên:

| Quán | Mã | x, z (m) | Địa chỉ | Nguồn |
|---|---|---|---|---|
| V7 Coffee | `v7` | -2095, 1451 | 3/73 Nguyễn Thiếp | Overture 0.99 |
| U-ories 1 | `uories1` | -1207, 26 | 70 Cao Bá Quát | Overture 0.90 |
| U-ories 2 | `uories2` | 278, 1 | 86 Phan Đình Giót | Overture 0.87 |
| Tiệm cà phê La La Land | `lalaland` | 1099, -1140 | 147 Bùi Đình Túy | Overture 0.93 |
| Bảo An Gaming | `baoan` | -423, -184 | 76 Phan Đình Phùng | Overture 0.92 |
| Net Bảo An | `baoan_xua` | -342, -234 | 32A Lý Tự Trọng | Overture 0.98 |
| Cybercore Gia Lai | `cybercore` | -1640, -650 | 310 Lý Thái Tổ | Nội suy theo số nhà |

Link share.google người dùng gửi mở ra bản đồ Google của thành phố Pleiku.

## Nguồn dữ liệu và giấy phép

| Nguồn | Dùng cho | Giấy phép |
|---|---|---|
| Overture Maps 2026-12-16.0: đường (OpenStreetMap, TomTom), nhà (Microsoft, Google, OpenStreetMap), hồ, vùng đất | Đường, nhà, hồ, công viên | ODbL 1.0; ghi công © OpenStreetMap contributors, Overture Maps Foundation |
| Overture Maps, lớp địa điểm (Meta, Microsoft, Foursquare, AllThePlaces) | Loại hình cửa hàng, vị trí chùa, chợ | CDLA-Permissive 2.0, Apache 2.0, CC0 |
| Copernicus DEM GLO-30 | Độ cao | © DLR e.V. 2010–2014 và © Airbus Defence and Space GmbH 2014–2018, cung cấp qua COPERNICUS bởi EU và ESA |
| ESA WorldCover 2021 | Lớp phủ | CC BY 4.0 |
| Sentinel-2 L2A, cảnh S2B_48PZA_20250131 | Phân loại đất, rừng | Có dữ liệu Copernicus Sentinel 2025 đã chỉnh sửa |
| [Poly Haven](https://polyhaven.com/license), vật liệu: brown_mud_leaves_01, red_laterite_soil_stones, red_mud_stones, red_dirt_mud_01, forest_leaves_04, forest_leaves_03, farm_soil, rock_face_04, park_dirt, brown_mud_02, tarred_gravel, asphalt_04, asphalt_02, road_damaged, concrete_floor_02, concrete_pavers, terrazzo_tiles, patterned_concrete_pavers, granite_tile_03, volcanic_rock_tiles, painted_plaster_wall, white_plaster_02, worn_mossy_plasterwall, plastered_wall_03, red_brick, corrugated_iron_03, rusty_corrugated_iron, clay_roof_tiles_03, roof_07, painted_metal_shutter, weathered_planks, rock_wall_08, long_white_tiles, green_metal_rust, bamboo_wall_02, thatch_roof_angled, pine_bark, japanese_camphor_bark, sakura_bark, palm_tree_bark | Đất, đường, vỉa hè, tường, mái, vỏ cây | CC0 |
| [ambientCG](https://docs.ambientcg.com/license/), vật liệu: Grass004, Ground037; bộ lá LeafSet, Foliage | Cỏ, lá cây | CC0 |
| Poly Haven, mô hình cây: pine_tree_01, pine_sapling_medium, jacaranda_tree, island_tree_01/02/03, tree_small_02, searsia_lucida, pachira_aquatica_01 | Dáng cây, thẻ lá, ảnh cây ở xa (đang làm) | CC0 |
| MakeHuman (phần asset) | Người mẫu 3D, chưa dùng | CC0 1.0. Mã nguồn MakeHuman là AGPL, không chép vào dự án |

## Thư viện

| Thư viện | Giấy phép | Ghi chú |
|---|---|---|
| three.js r170 (`web/lib/three.module.min.js`, `web/lib/ktx2/`) | MIT | `KTX2Loader` chỉ sửa đường dẫn import |
| Basis Universal transcoder (`web/lib/ktx2/basis_transcoder.*`) | Apache 2.0 | Giải nén texture trên máy người chơi |
| ktx-parse, zstddec (đi kèm three.js) | MIT | |

Python 3.13: numpy, scipy, duckdb, pyarrow, rasterio, shapely, pyproj, pillow. Blender 5.3.1 dạng module Python để dựng cây và đồ vật. `basisu` biên dịch từ mã nguồn GitHub để nén texture.

Container: Node 22.24, g++ 13.3, Playwright và Chromium (dựng hình bằng CPU). Không có GPU, không có Unreal Engine.
