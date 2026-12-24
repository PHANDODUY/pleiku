# Báo cáo tài nguyên

Tệp này do `tools/asset_report.py` viết ra từ dữ liệu thật trong `tools/lock.json`, `tools/validation.json`, `tools/render_check.json` và manifest.

## Số lượng theo trạng thái

| Trạng thái | Nghĩa | Số tài nguyên nguồn |
|---|---|---|
| FOUND | Có trong danh mục, giấy phép rõ ràng, hoặc tìm thấy nhưng chưa dùng được | 257 |
| DOWNLOADED | Đã tải tệp gốc | 243 |
| VALIDATED | Mở được, đủ ảnh, số liệu hợp lệ | 242 |
| OPTIMIZED | Đã giảm lưới, nén GLB/KTX2 | 162 |
| INTEGRATED | Nằm trong danh sách game nạp | 162 |
| RENDER VERIFIED | Đã dựng hình thật và kiểm tra ảnh | 162 |

## Dung lượng

| Phần | Tệp | Dung lượng |
|---|---|---|
| Tệp gốc đã tải (không đưa lên Git) | 3277 | 3448.1 MB |
| Trong game, sau tối ưu | 227 | 128.7 MB |
| – Cây (GLB) | 25 | 5.3 MB |
| – Đạo cụ phố (GLB) | 75 | 2.2 MB |
| – Đá, cành, bụi (GLB) | 38 | 1.3 MB |
| – Đồ Việt Nam (GLB) | 16 | 584 KB |
| – Ảnh cây, cỏ | 16 | 39.2 MB |
| – Ảnh vật liệu | 4 | 40.9 MB |
| – Ảnh đạo cụ | 8 | 21.9 MB |
| – Ảnh mặt tiền | 10 | 4.4 MB |

Mỗi máy chỉ tải một trong hai cỡ ảnh theo mức đồ họa, nên dung lượng tải thật nhỏ hơn tổng trên.

## So với mục tiêu trong yêu cầu

| Nhóm | Mục tiêu | Hiện có trong game |
|---|---|---|
| Thông | 5 | 3 |
| Cây đô thị | 8 | 11 |
| Cà phê | 3 | 1 |
| Bụi cây | 5 | 10 |
| Cỏ | 10 | 12 dải ảnh |
| Hoa dại | 5 | 4 |
| Cây cảnh | 5 | 10 |
| Đá | 10 | 17 |
| Đạo cụ đường phố | 50 | 101 |

## Tìm thấy nhưng chưa dùng

Những thứ dưới đây đúng nhu cầu nhưng không tải: cần mua, cần đăng nhập, hoặc quá sơ sài. Nếu bạn có tài khoản hoặc muốn mua thì gửi tệp, tôi tích hợp.

| Tên | Loại | Vì sao chưa dùng |
|---|---|---|
| [Hanoi Townhouse](https://cgtrader.com/3d-models/exterior/cityscape/hanoi-townhouse) | Nhà ống | Phải mua, 199 USD |
| [Hue townhouse](https://www.turbosquid.com/fr/3d-models/3d-hue-townhouse-model-1796600) | Nhà ống | Phải mua, 199 USD |
| [Vietnamese House and Cuckoo](https://www.cgtrader.com/3d-models/exterior/house/vietnamese-house-and-cuckoo) | Nhà quê | Phải mua, 15 USD |
| [Hoi An ancient house](https://www.renderhub.com/oleksandr-1987/hoi-an-ancient-house-3d-model-traditional-vietnamese-arc) | Nhà cổ | Phải mua |
| [SE Asian street, 30 models](https://www.cgtrader.com/3d-models/various/various-models/se-asian-street-30-models) | Đạo cụ phố | Phải mua, 19,99 USD |
| [Asian street food carts and stalls](https://www.cgtrader.com/3d-models/exterior/street-exterior/asian-street-food-carts-and-stalls) | Xe hàng rong | Phải mua |
| [Traditional Vietnamese communal house](https://www.cgtrader.com/3d-models/architectural/other/traditional-vietnamese-communal-house) | Đình, nhà rông | Phải mua |
| [Arabica coffee plant](https://www.cgtrader.com/3d-models/plant/other/arabica-coffee-plant) | Cây cà phê | Phải mua |
| [Street shop](https://sketchfab.com/3d-models/street-shop-4896f731506e402c81408c4658f30e06) | Cửa hàng | CC BY, phải đăng nhập Sketchfab mới tải được |
| [Benches](https://sketchfab.com/3d-models/benches-2ee5bddd1e7e4d64b319d2e2647eae94) | Ghế đá | CC BY, phải đăng nhập Sketchfab mới tải được |
| [City props collection vol. 1](https://sketchfab.com/3d-models/city-props-collection-volume-1-32b8b82bb1e9489c993799c91967a916) | Đạo cụ phố | Phải đăng nhập Sketchfab mới tải được |
| [Mô hình của thanhnguyenld97](https://sketchfab.com/thanhnguyenld97) | Cảnh Việt Nam | Phải đăng nhập và kiểm tra giấy phép từng mẫu |
| [A coffee tree](https://sketchfab.com/3d-models/a-coffee-tree-045dba854c8d4b9e8a5dff2d18892df1) | Cây cà phê | Phải đăng nhập Sketchfab mới tải được |
| [Scooter (styloo)](https://styloo.itch.io/scooter) | Xe ga | CC0 nhưng quá ít chi tiết |

## Không tìm thấy bản miễn phí có giấy phép rõ ràng

- Nhà phố, nhà rông, chùa kiểu Việt Nam ở mức chi tiết cao: tự dựng bằng mã từ các mô-đun.
- Xe máy phổ thông ở Việt Nam: tự dựng.
- Cây cà phê, dã quỳ, sao đen, bằng lăng, phượng, chè, tre, cau, chuối: tự dựng khung cành, dùng ảnh lá và vỏ cây quét thật (CC0).
