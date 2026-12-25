# Kiến trúc

## Luồng dữ liệu

```text
Overture/OpenStreetMap ─┐
Copernicus DEM ─────────┤ gis/01, 02   gis/03_build_world.py          gis/04_export_web.py
ESA WorldCover ─────────┼───► gis/raw/ ───► gis/out/world.npz, .json ───► web/data/world.bin
Sentinel-2 ─────────────┘

Poly Haven, ambientCG ─► tools/download_assets.py ─► tools/cache/raw/
  vật liệu ─► pack_materials.py ─┐
  cây ─────► plants.py, plants_gen.py (Blender) ─► pack_plants.py ─► build_glb.mjs ─┐
  cỏ ──────► herbs.py ─► pack_herbs.py ─┤                                           ├─► web/assets/
  đạo cụ ──► build_props.mjs ───────────┤                                           │
  lớp dán ─► build_decals.py ───────────┴─► compress_textures.py (KTX2) ────────────┘
Tự dựng: build_vn.mjs (đồ vật Việt Nam), bake_facades.cjs (ảnh mặt tiền), vehicles/build.mjs (xe lái được),
         traffic/build.mjs (ô tô chạy phố), characters/build.py, npc.py (người)
Cuối cùng: generate_manifest.py ─► web/assets/manifests/assets.json (game chỉ nạp tệp có trong danh mục này)
```

`tools/cache/` không đưa lên Git. Cách chạy từng bước: `tools/README.md`.

## Thư mục

| Đường dẫn | Nội dung |
|---|---|
| `gis/` | Tải dữ liệu bản đồ thật và dựng thế giới. `gis/raw/` không đưa lên Git, `gis/out/` là kết quả |
| `tools/` | Tải, kiểm tra, tối ưu, đóng gói tài nguyên; `tools/vehicles/` dựng xe |
| `web/index.html`, `web/js/main.js`, `web/css/game.css` | Game: tải, menu, vòng lặp chơi |
| `web/js/dev.js` | Trang thử hình ảnh, mở bằng `index.html?dev` |
| `web/js/core/`, `web/js/game/`, `web/js/ui/` | Nhập lệnh (phím, chạm, tay cầm), camera, đi bộ, giao thông, HUD, bản đồ nhỏ, menu |
| `web/asset-viewer.html`, `web/js/viewer.js` | Trang xem tài nguyên, vẽ bằng đúng bộ dựng hình trong game |
| `web/js/gfx/` | Lõi đồ họa HDR |
| `web/js/assets/` | Nạp GLB, KTX2; đếm tham chiếu; bản thay thế khi tệp lỗi |
| `web/js/world/` | Địa hình, đường, nhà, cây, cỏ, đạo cụ, lớp dán, hồ, nạp ô bản đồ |
| `web/js/actors/` | Nhân vật: vật liệu da, vải, tóc; bộ xương, IK, tư thế, vẻ ngoài |
| `web/js/vehicles/` | Xe lúc chạy: mẫu, sơn, đèn, vật lý, vật cản, âm thanh |
| `web/assets/` | Mô hình, texture, danh mục, ảnh nhỏ |
| `web/data/vehicles/` | Danh mục phương tiện, mỗi hãng một tệp |
| `tests/` | Kiểm tra khởi động, chụp ảnh so sánh, chụp từng tài nguyên |
| `docs/so_sanh/` | Ảnh trước và sau ở các vị trí cố định |
| `REFERENCES.md` | Mô tả địa điểm thật và nguồn |

## Lõi đồ họa `web/js/gfx/`

| Tệp | Việc |
|---|---|
| `shader.js` | Phần chiếu sáng chung cho mọi `MeshStandardMaterial` và `MeshPhysicalMaterial`: nắng, bóng, trời, phản chiếu, đèn đường, phối cảnh khí quyển. `standard()`, `physical()`, `caster()`; chế độ soi lỗi `dbg` 1 đến 7 |
| `atmos.js`, `sky.js` | Tán xạ Rayleigh và Mie, mặt trời theo vị trí thật của Pleiku, trăng, sao, 9 kiểu thời tiết, đo sáng, cân bằng trắng |
| `clouds.js` | Mây khối dò tia, ghi dần vào ảnh toàn cảnh |
| `shadows.js` | Bóng nắng 2 đến 4 tầng trong một tấm độ sâu, lọc PCF hoặc PCSS |
| `groundmap.js` | Ảnh nhìn từ trên quanh camera và độ thoáng bầu trời ở 12 độ cao: ánh sáng gián tiếp trong phố, bụi đất ven đường |
| `lamps.js` | Tới 254 đèn đêm chia theo lưới ô 4 m |
| `mats.js`, `matlist.js` | 42 vật liệu quét, lấy mẫu không lộ vết lặp, trộn theo độ cao |
| `post.js` | AO (GTAO), bóng tiếp xúc, tia nắng, TAA, bloom, phơi sáng tự động, AgX, khử răng cưa, làm nét |
| `quality.js` | Năm mức đồ họa, mỗi mức là thiết lập thật |

Kênh alpha của ảnh HDR lưu tỷ lệ ánh sáng gián tiếp (nhân 0,8; từ 0,8 trở lên là lá cây), nên AO chỉ làm tối phần đó. Các số chỉnh ánh sáng nằm ở `look` trong `sky.js`. Trình duyệt không có ray tracing phần cứng và game không tự nhận là có.

## Thế giới `web/js/world/`

| Phần | Tệp | Cách làm |
|---|---|---|
| Nạp ô | `stream.js`, `worker.js`, `gen.js` | Ô 256 m; ô con 64 m dựng chi tiết khi lại gần (bán kính theo thiết lập `geo`, 34 đến 130 m) |
| Nhà | `houses.js`, `kit.js`, `facade.js`, `materials.js` | 15 mẫu tầng trệt và 8 mẫu tầng trên. Gần thì là hình khối thật, xa thì dùng ảnh chụp từ chính mẫu đó |
| Cây | `plants.js`, `plantlist.js` | 25 loài, ba mức lưới và ảnh nhìn xa 8 hướng, chuyển mức bằng tan dần |
| Cỏ | `grass.js`, `ground.js`, `herblist.js` | Thẻ cong dùng ảnh cỏ quét, vẽ theo lô; loại đất quyết định loài và mật độ |
| Mặt đất | `terrain.js` | Ba lớp vật liệu mỗi loại đất, đá chiếu ba mặt trên sườn dốc, viền đất ven đường |
| Đạo cụ | `batch.js`, `proplist.js`, `vnlist.js` | Ba nhóm BatchedMesh: phố, thiên nhiên, đồ Việt Nam |
| Lớp dán | `decals.js`, `decallist.js` | 16 kiểu: vá đường, ổ gà, vệt dầu, vệt phanh, lá rụng, chữ sơn |
| Địa danh | `patch.js`, `landmarks.js`, `monument.js` | `patch.js` sửa dữ liệu bản đồ quanh địa danh (cả Worker và luồng chính); `landmarks.js` trồng cây, đặt đèn, ghế; `monument.js` vẽ khối điêu khắc GLB ba mức bằng một lệnh vẽ, chất liệu tính theo mã trong thuộc tính `_VM` |
| Đường | `roadnet.js` | Giao lộ, `surfaceAt()` cho biết loại mặt và cao độ, `route()` tìm đường |

## Xe `tools/vehicles/`, `web/js/vehicles/`

Mẫu xe dựng bằng mã trong `tools/vehicles/<mẫu>.mjs`, đóng gói bằng `build.mjs` thành GLB. Quy ước trong GLB:

- Mỗi bộ phận chuyển động là một nút; gốc nút là điểm quay; `extras.parent` là bộ phận cha, `extras.wheel` = 1 nếu là bánh.
- Nút con `<bộ phận>@0`, `<bộ phận>@1` là hai mức chi tiết; nút `gop@2` là cả xe gộp một lưới cho cự ly xa.
- Thuộc tính `_VM` của đỉnh: mã vật liệu, độ che khuất, cao độ điểm quay (cm), 1 nếu là bánh xe. Bảng vật liệu ở `web/js/vehicles/model.js`.
- `check.mjs` phát hiện tấm vỏ bị lật mặt; phải đạt trước khi đóng gói.

## Người `tools/characters/`, `web/js/actors/`

- `human.py`: thân từ bộ mẫu MakeHuman (CC0), nặn dáng và nét mặt, gộp 163 xương thành 47 khớp. `outfit.py`: quần áo, giày, kính, đồng hồ, balo, mũ. `head.py`: vẽ da theo vị trí 3D, tóc bằng thẻ. `build.py` ghép từng nhân vật, `pack.mjs` tính độ che khuất, giảm lưới ba mức, ghi GLB.
- Ảnh da của mọi người nằm trong một mảng `textures/characters/skin_a_*`; thứ tự lớp là `LAYER` trong `build.py`, `lop` trong `looks.js`.
- Biến dạng theo xương tự viết (`skin.js`): ma trận xương nằm trong ảnh dữ liệu, mỗi người một hàng, nên sau này vẽ đám đông bằng instancing được.
- Mọi khớp ở tư thế gốc trùng trục thế giới. `actor.js` có IK hai đoạn; `poses.js` chứa các tư thế.
- Thuộc tính `_VM`: mã vật liệu, độ che khuất, độ nhăn, độ dày tóc (để ép tóc khi đội mũ).

## Phố có người và xe

| Phần | Tệp | Cách làm |
|---|---|---|
| Ô tô chạy phố | `tools/traffic/body.mjs`, `paint.mjs`, `specs.mjs` | Thân xe sinh từ đường dáng riêng của từng mẫu, ba mức lưới; cửa, đèn, ca-lăng, mâm bánh vẽ bằng SVG theo mét rồi nén thành mảng ảnh |
| Vẽ xe | `web/js/vehicles/fleet.js` | Mỗi mẫu, mỗi mức một lệnh vẽ. Từng chiếc có màu sơn, biển số, bụi, đèn phanh, góc quay bánh |
| Người đi đường | `tools/characters/npc.py`, `web/js/actors/crowd.js` | Mọi khung chuyển động tính sẵn vào ảnh xương khi nạp, mỗi khung một hàng; vẽ hàng loạt, CPU gần như không làm gì |
| Giao thông | `web/js/game/traffic.js` | Xe chạy theo mạng đường thật, bên phải, giữ khoảng cách, dừng đèn đỏ, nhường nhau trong giao lộ. Xe đậu và người đứng có vị trí cố định theo bản đồ. Số lượng theo mức đồ họa (`COUNT`) và cài đặt mật độ |

`Ground.movers()` và `Walker.push()` lấy vòng va chạm từ `Traffic.circles()`.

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
| Bùng binh Phù Đổng | `phu_dong` | 917, 1249; tâm vườn tròn 943,5, 1225,4 | Chắc chắn | OSM: park, lối đi tròn bán kính 20 và 30 m |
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

## U-ories 2

`game/story/toCafe.js` điều khiển tuyến đi và kiểm tra ô địa danh trong `stream.lm` trước khi mở bàn. `world/sites.js` lưu chung cao độ ghế và bàn cho `sitebuild.js` và `game/story/cafe.js`. Các hình khối tĩnh gộp vào lưới quán. `actors/coffee.js` dùng lại hình học của từng loại ly và khay. Chỉ tạo vật thể khi nhận món và gỡ chúng khi thoát nhiệm vụ.

`truyen.cur.v.cafe` giữ món, số ngụm, đáp án và biên lai. `game/story/bill.js` đối chiếu với giá trong `game/items.js` và ghi toàn bộ khoản trả trong một lần lưu. `truyen.chon` giữ `m02.bao`, `m02.xe`, `m02.mon`, `m02.anh`, `m02.olai` và `m02.hoadon`. Cờ ảnh chỉ mở thêm câu nhận xét ở m09.

Bàn ghế, ly, khay, hình minh họa `assets/story/anh-quan.svg` và hiệu ứng âm thanh của cảnh được tạo trong dự án. Không có giấy phép bên thứ ba mới.

## Nguồn dữ liệu và giấy phép

| Nguồn | Dùng cho | Giấy phép |
|---|---|---|
| Overture Maps 2026-12-16.0: đường (OpenStreetMap, TomTom), nhà (Microsoft, Google, OpenStreetMap), hồ, vùng đất | Đường, nhà, hồ, công viên | ODbL 1.0; ghi công © OpenStreetMap contributors, Overture Maps Foundation |
| Overture Maps, lớp địa điểm (Meta, Microsoft, Foursquare, AllThePlaces) | Loại hình cửa hàng, vị trí chùa, chợ | CDLA-Permissive 2.0, Apache 2.0, CC0 |
| Copernicus DEM GLO-30 | Độ cao | © DLR e.V. 2010–2014 và © Airbus Defence and Space GmbH 2014–2018, cung cấp qua COPERNICUS bởi EU và ESA |
| ESA WorldCover 2021 | Lớp phủ | CC BY 4.0 |
| Sentinel-2 L2A, cảnh S2B_48PZA_20250131 | Phân loại đất, rừng | Có dữ liệu Copernicus Sentinel 2025 đã chỉnh sửa |
| [Poly Haven](https://polyhaven.com/license) | Vật liệu, cây, cỏ, đạo cụ, đá, lớp dán. Danh sách từng mục: `ASSET_LICENSES.md` | CC0 |
| [ambientCG](https://docs.ambientcg.com/license/) | Mặt cỏ, đất, bộ lá LeafSet và Foliage, lớp dán | CC0 |
| MakeHuman (phần dữ liệu) | Thân người, bộ xương, các bản nặn | CC0 1.0. Mã nguồn MakeHuman là AGPL, không chép vào dự án |

## Thư viện

| Thư viện | Giấy phép | Ghi chú |
|---|---|---|
| three.js r170 (`web/lib/three.module.min.js`, `web/lib/ktx2/`) | MIT | `KTX2Loader` chỉ sửa đường dẫn import |
| Basis Universal transcoder (`web/lib/ktx2/basis_transcoder.*`) | Apache 2.0 | Giải nén texture trên máy người chơi |
| GLTFLoader, BufferGeometryUtils (đi kèm three.js, `web/lib/gltf/`) | MIT | Chỉ sửa đường dẫn import |
| meshoptimizer decoder (`web/lib/gltf/meshopt_decoder.module.js`) | MIT | Giải nén lưới |
| ktx-parse, zstddec (đi kèm three.js) | MIT | |

Python 3.13: numpy, scipy, duckdb, pyarrow, rasterio, shapely, pyproj, pillow, OpenEXR. Blender 5.3.1 dạng module Python để dựng cây. gltf-transform, meshoptimizer, sharp cho Node. `basisu` biên dịch từ mã nguồn GitHub để nén texture.

Container: Node 22.24, g++ 13.3, Playwright và Chromium (dựng hình bằng CPU). Không có GPU, không có Unreal Engine.
