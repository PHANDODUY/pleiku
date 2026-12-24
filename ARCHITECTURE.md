# Kiến trúc

## Luồng dữ liệu

```text
Overture/OpenStreetMap ─┐
Copernicus DEM ─────────┤ 01, 02         03_build_world.py
ESA WorldCover ─────────┼───► gis/raw/ ───► gis/out/world.npz, world.json ─┬─► gói cho web (chưa có) ─► game trên điện thoại
Sentinel-2 ─────────────┘                                                  └─► gói cho Unreal (chưa có)
```

## Thư mục

| Đường dẫn | Nội dung |
|---|---|
| `gis/common.py` | Phép chiếu, gốc toạ độ, danh sách 14 địa danh |
| `gis/01_fetch_overture.py` | Tải đường, nhà, hồ, vùng đất, địa điểm |
| `gis/02_fetch_raster.py` | Tải độ cao, lớp phủ, ảnh vệ tinh |
| `gis/03_build_world.py` | Dựng thế giới game từ dữ liệu trên, khoảng 11 giây |
| `gis/raw/` | Dữ liệu gốc, 142 MB, không đưa lên Git |
| `gis/out/` | Kết quả dựng, khoảng 10 MB, có trong Git |

## Dữ liệu thế giới

`world.npz`:

| Mảng | Kích thước | Ý nghĩa |
|---|---|---|
| `height` | 986 × 956 | Độ cao trừ 700 m, ô 40 m, hàng theo z, cột theo x, góc (−13400, −26000) |
| `cover` | 1332 × 935 | Mã lớp phủ, ô 20 m, góc (−5632, −18432) |
| `node` | 20104 × 2 | Nút giao (x, z) |
| `eA eB eC eN eO eR eW eS` | 25991 | Đoạn đường: nút đầu, nút cuối, loại, tên, một chiều (từ A đến B), cầu, bề rộng lòng đường, bề rộng vỉa hè |
| `ePtr`, `eP` | 25992; 86507 × 2 | Các điểm của từng đoạn đường |
| `b_x b_z b_w b_d b_a b_f b_t b_c` | 142195 | Nhà: tâm, rộng mặt tiền, sâu, góc, số tầng, loại cửa hàng, loại đường trước nhà |

- Góc nhà `a`: mặt tiền chạy dọc theo (cos a, sin a) và nhìn ra phía (sin a, −cos a).
- Độ cao phải nội suy bằng B-spline bậc ba không lọc trước (như `cubic_sampler`), nếu không đường và nhà sẽ lệch mặt đất.
- Mã lớp phủ: 0 cỏ, 1 đô thị, 2 cà phê, 3 chè, 4 thông, 5 cây tạp, 6 đất đỏ, 7 nước, 8 hoa màu, 9 cỏ hồng, 10 đá, 11 ruộng (chưa dùng), 12 dã quỳ, 13 lát đá, 14 cỏ công viên.
- Loại đường: 0 quốc lộ, 1 trục chính, 2 đường lớn, 3 đường vừa, 4 khu dân cư, 5 liên xã, 6 ngõ, 7 đường đất, 8 lối đi bộ.
- Loại cửa hàng: 0 nhà ở, 1 cà phê, 2 ăn uống, 3 tạp hóa, 4 thời trang, 5 tóc và spa, 6 thuốc và nha khoa, 7 sửa xe, 8 điện tử, 9 khách sạn, 10 ngân hàng, 11 cơ quan, 12 gym, 13 hoa và quà, 14 vật liệu xây dựng, 15 cây xăng.

`world.json`: khung toạ độ, tên đường, nút có đèn giao thông, nhãn, nơi công cộng, vùng (công viên, trường, bệnh viện, quảng trường, sân), nhà có tên, địa danh, hồ.

## Địa danh

| Địa danh | Kinh độ, vĩ độ | x, z (m) | Vị trí |
|---|---|---|---|
| Quảng trường Đại Đoàn Kết | 108.00595, 13.98260 | 0, 0 | Chắc chắn (OSM) |
| Sân vận động Pleiku | 108.00490, 13.97916 | −113, 381 | Chắc chắn (OSM) |
| Chợ Pleiku | 107.99777, 13.97819 | −884, 488 | Chắc chắn (Overture) |
| Chợ đêm Pleiku | 107.99729, 13.97921 | −936, 375 | Chắc chắn (OSM) |
| Bùng binh Hoa Lư | 108.00683, 13.98600 | 95, −376 | Chắc chắn (OSM) |
| Bùng binh Phù Đổng | 108.01444, 13.97131 | 917, 1249 | Chắc chắn (OSM) |
| Chùa Minh Thành | 108.00657, 13.96627 | 67, 1807 | Chắc chắn (Overture) |
| Công viên Diên Hồng | 107.99794, 13.96873 | −866, 1534 | Chắc chắn (OSM) |
| Biển Hồ T'Nưng | 107.99950, 14.03955 | −697, −6301 | Chắc chắn (OSM) |
| Biển Hồ Chè (đầu Hàng Thông Trăm Tuổi) | 108.00990, 14.06250 | 427, −8840 | Chắc chắn (OSM, Overture) |
| Núi lửa Chư Đang Ya | 108.05441, 14.12954 | 5232, −16258 | Chắc chắn (OSM) |
| Núi Đá | 107.97710, 13.97020 | −3117, 1372 | **Cần xác minh** |
| Đồi Thông Diên Phú | 107.99900, 13.93050 | −751, 5764 | **Cần xác minh** |
| Đồi cỏ hồng Glar | 108.10300, 13.96200 | 10486, 2277 | **Cần xác minh** |

## Nguồn dữ liệu và giấy phép

| Nguồn | Dùng cho | Giấy phép |
|---|---|---|
| Overture Maps 2026-12-16.0: đường (OpenStreetMap, TomTom), nhà (Microsoft, Google, OpenStreetMap), hồ, vùng đất | Đường, nhà, hồ, công viên | ODbL 1.0; ghi công © OpenStreetMap contributors, Overture Maps Foundation |
| Overture Maps, lớp địa điểm (Meta, Microsoft, Foursquare, AllThePlaces) | Loại hình cửa hàng, vị trí chùa, chợ | CDLA-Permissive 2.0, Apache 2.0, CC0 |
| Copernicus DEM GLO-30 | Độ cao | © DLR e.V. 2010–2014 và © Airbus Defence and Space GmbH 2014–2018, cung cấp qua COPERNICUS bởi EU và ESA |
| ESA WorldCover 2021 | Lớp phủ | CC BY 4.0 |
| Sentinel-2 L2A, cảnh S2B_48PZA_20250131 | Phân loại đất, rừng | Có dữ liệu Copernicus Sentinel 2025 đã chỉnh sửa |
| MakeHuman (phần asset) | Người mẫu 3D, chưa dùng | CC0 1.0. Mã nguồn MakeHuman là AGPL, không chép vào dự án |

## Thư viện

Python 3.13: numpy 2.5.5, scipy 1.18.1, duckdb 2.0.1, pyarrow 27.0.0, rasterio 1.5.2, shapely 2.2.0, pyproj 3.8.0, pillow 13.0.0.

Container: Node 22.24, g++ 13.3, clang 18.1, cmake 3.28, Playwright và Chromium. Không có GPU, Unreal Engine, Blender.
