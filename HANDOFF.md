# Bàn giao

Cập nhật 24/12/2026, 15:10 giờ Việt Nam.

## 1. Đang ở đâu

- Dữ liệu bản đồ Pleiku tỷ lệ 1:1 đã dựng trong `gis/out/`, tái lập được từ đầu.
- Chưa có game, chưa có mô hình 3D, chưa xuất bản gì.
- Dự án nằm trong repo `PHANDODUY/pleiku` (đang công khai), nhánh `claude/pho-nui-stories`.
- Không có tiến trình nào của dự án đang chạy.

## 2. Tệp đã tạo

`CLAUDE.md`, `PROGRESS.md`, `ARCHITECTURE.md`, `HANDOFF.md`, `.gitignore`, và thư mục `gis/` (mô tả trong `ARCHITECTURE.md`).

## 3. Lỗi còn tồn tại

| # | Lỗi | Cách sửa đề xuất |
|---|---|---|
| 1 | Quảng trường bị tô thành cỏ: `build_cover` tô công viên đè lên quảng trường. Theo ảnh vệ tinh, 34% đa giác là mặt lát, x −67…103, z −107…63 | Trong đa giác quảng trường, ô có NDVI dưới 0,45 là lát đá, còn lại là cỏ |
| 2 | Chè bị tô ép trong bán kính 330 m quanh mốc Biển Hồ Chè. Vườn chè thật là hai vùng OSM, tâm (758, −9230) và (−725, −9966) | Chỉ tô theo đa giác OSM |
| 3 | Số tầng nhà là ước lượng: nguồn chỉ có 24 nhà ghi số tầng | Giữ, ghi rõ là ước lượng |
| 4 | Khoảng 3.270 cửa hàng trên trục đường được điền ngẫu nhiên, 3.469 cửa hàng theo dữ liệu thật | Giữ, ghi rõ |
| 5 | OSM chỉ có đèn giao thông ở 3 giao lộ | Đặt thêm ở ngã tư lớn, ghi là ước đoán |
| 6 | Lớp phủ ngoại ô có phần suy đoán: WorldCover chỉ ghi "cây", mã nguồn gán thành cà phê | Ghi rõ là suy đoán |
| 7 | Độ cao là mô hình bề mặt 30 m đã làm mượt: đường chưa có mặt bằng riêng, 80 cầu chưa có cao độ, Núi Đá chưa có chi tiết đá | Xử lý khi dựng 3D |
| 8 | Nhà là hình hộp chữ nhật; khối lớn có thể gồm nhiều nhà liền nhau | Chia thành ô nhà phố khi dựng 3D |

Ba địa danh cần người dùng xác minh:

- **Núi Đá.** Báo chí mâu thuẫn: có nguồn ghi đi 3 km về phía tây theo đường Nguyễn Văn Cừ, có nguồn ghi xã Ia Dêr, huyện Ia Grai ([MIA](https://mia.vn/cam-nang-du-lich/nui-da-pleiku-doi-37-phao-binh-dia-diem-ngam-canh-cuc-chat-tai-gia-lai-8035)).
- **Đồi Thông.** Có ít nhất ba đồi thông; đang chọn Diên Phú, đường Trường Sa ([MIA](https://mia.vn/cam-nang-du-lich/doi-thong-dien-phu-diem-den-quoc-dan-cho-team-dam-me-song-ao-7963)).
- **Đồi cỏ hồng Glar.** Không có nguồn nào ghi toạ độ; vị trí suy từ ảnh vệ tinh.

## 4. Lệnh bị thất bại

| Việc | Lỗi | Xử lý |
|---|---|---|
| Tải OpenStreetMap trực tiếp (overpass-api.de, geofabrik.de, api.openstreetmap.org) | Mạng của phiên chặn | Dùng Overture trên AWS, cùng dữ liệu OSM |
| Lấy Unreal Engine (unrealengine.com, GitHub EpicGames) | Chặn, 403 | Chưa có Unreal |
| Mở link share.google của người dùng | Chặn, 403 | **Chưa biết link chỉ tới đâu** |
| Đọc bài báo (mia.vn, nhandan.vn, baophapluat.vn, vnexpress) | Chặn | Chỉ có tóm tắt từ kết quả tìm kiếm |
| Tải `makehuman-assets` (tóc, quần áo, da) | 404, đòi đăng nhập | Tự dựng tóc và quần áo |
| Chọn cảnh Sentinel-2 lần đầu | Quá thời gian | Đọc song song, đã xong |
| Truy vấn DuckDB | Không có cột `categories`; bản 2.0 bỏ `fetchone()` | Dùng `basic_category`, `fetchall()` |

## 5. Quyết định kỹ thuật

Người dùng đã quyết: chơi chính trên điện thoại, nút gọn và rõ; ảnh nào là nhân vật nào; bản đồ giống trên Maps; lưu từng phần lên GitHub.

Claude chọn, người dùng chưa xác nhận (xem thêm `CLAUDE.md` mục 3):

- Bản chơi được làm bằng web, vì container không có Unreal.
- Tỷ lệ 1:1. Từ Quảng trường tới Biển Hồ là 6,3 km đường chim bay, nên cần GPS tự lái hoặc đi nhanh.
- Cửa hàng mang tên hư cấu, dữ liệu thật chỉ dùng cho loại hình.
- Âm thanh tự tổng hợp, không dùng tệp ngoài.

## 6. Bước tiếp theo

1. Sửa lỗi 1 và 2 ở mục 3, dựng lại bản đồ.
2. Viết `gis/04_export_web.py`. Đo thử: độ cao 1,07 MB, lớp phủ 0,24 MB, nhà 0,93 MB, đường 0,32 MB sau nén.
3. Làm game web trong `web/`: Quảng trường, Tienno, xe máy, nút cảm ứng, ngày đêm.
4. Kiểm thử bằng Chromium giả lập điện thoại, dọc và ngang.
5. Làm tiếp các mục 2–8 trong `PROGRESS.md`.

## 7. Dành cho phiên mới

Chuẩn bị môi trường (đã thử, 5 giây):

```bash
python3 -m venv /tmp/venv && /tmp/venv/bin/pip install -q numpy==2.5.5 scipy==1.18.1 duckdb==2.0.1 pyarrow==27.0.0 rasterio==1.5.2 shapely==2.2.0 pyproj==3.8.0 pillow==13.0.0
```

Chỉ cần tải lại dữ liệu gốc nếu muốn dựng lại bản đồ (đã thử, khoảng 40 giây khi chạy song song):

```bash
/tmp/venv/bin/python gis/01_fetch_overture.py
```

```bash
/tmp/venv/bin/python gis/02_fetch_raster.py dem worldcover s2
```

```bash
/tmp/venv/bin/python gis/03_build_world.py
```

Overture có thể gỡ bản phát hành cũ; khi đó đổi `RELEASE` trong `gis/01_fetch_overture.py`.

## 8. Thông tin cần giữ

Ngoại hình nhân vật (ảnh gốc không nằm trong repo):

- **Tienno:** tóc ngắn, mái ngắn thẳng, hai bên gọn, lông mày rậm; đồng hồ đen; áo thun đen, quần cargo, sneaker.
- **Duyno:** kính gọng đen dày, tóc đen rẽ lệch, hai bên ngắn; áo khoác racing xanh dương ngoài sơ mi hồng, quần jeans.
- **Duccong:** cao, gầy; kính tròn gọng đen mảnh, tóc đen ngắn, khuyên tai nhỏ; sơ mi trắng trong áo khoác, quần tối; bộ khác là hoodie tối màu.
- **Rom:** tóc đen mái dày phủ trán, kính gọng xám trong; áo thun be, áo khoác rộng, balo, giày trekking, vòng gỗ ở cổ tay.

Số liệu địa danh, lấy từ tóm tắt tìm kiếm:

- Tượng đài Bác Hồ bằng đồng, cao 10,8 m trên bệ 4,5 m ([VOV](https://vov.vn/chinh-tri/khanh-thanh-tuong-dai-bac-ho-voi-cac-dan-toc-tay-nguyen-238971.vov)). Quảng trường hơn 12 ha, có bộ cồng chiêng và phù điêu đá hình hoa sen ([Nhân Dân](https://nhandan.vn/noi-the-hien-tinh-than-dai-doan-ket-cac-dan-toc-tay-nguyen-post743363.html)).
- Chùa Minh Thành: bảo tháp chín tầng, 70 hoặc 72 m tùy nguồn; ảnh hưởng kiến trúc Nhật Bản; tượng Quan Thế Âm ở sân trước ([Việt Nam News](https://vietnamnews.vn/travel/971287/minh-thanh-a-peaceful-and-unique-pagoda-in-a-mountainous-city.html), [VietnamPlus](https://www.vietnamplus.vn/kham-pha-ngoi-chua-phong-cach-xu-phu-tang-giua-long-pho-nui-gia-lai-post1114259.vnp)).
- Biển Hồ: cách trung tâm khoảng 7 km, đường xanh dẫn vào, tượng Quan Thế Âm bên hồ khánh thành ngày 30/11/2018 ([Báo Pháp Luật](https://baophapluat.vn/bien-ho-vien-ngoc-bich-tren-cao-nguyen-post421839.html)).
- Núi Đá: còn gọi đồi 37 pháo binh, mỏ đá cũ có hồ trên đỉnh, dã quỳ nở khoảng tháng 11, nhìn được toàn cảnh thành phố ([MIA](https://mia.vn/cam-nang-du-lich/nui-da-pleiku-doi-37-phao-binh-dia-diem-ngam-canh-cuc-chat-tai-gia-lai-8035)).
- Đồi thông Diên Phú: khoảng 80 ha, nhìn xuống thung lũng lúa và thành phố, là nơi cắm trại.
