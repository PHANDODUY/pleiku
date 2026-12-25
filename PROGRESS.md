# Tiến độ

Cập nhật 25/12/2026, 14 giờ, giờ Việt Nam.

**Chơi được khám phá tự do và chín nhiệm vụ đầu của cốt truyện (chương 1 đến 3), có lưu và chơi tiếp. Chưa thử trên điện thoại thật.**

"Xong" nghĩa là đã chạy thật và có kết quả kiểm tra. "Một phần" là đã có trong game nhưng còn thiếu. "Chưa làm" là chưa có mã.

## M02 · Cà phê ai bao?

| Phần đã thử | Cách kiểm tra |
|---|---|
| Từ m01 tới m03, đi bộ, nổ máy, mời bạn, lái, đỗ và trở về xe | `node tests/cafeRide.cjs` |
| Bàn ngoài hiên, chọn món, ảnh cũ, uống, hủy và trả tiền | `node tests/cafe.cjs` |
| Ba giá đồ uống, chia tiền khi thiếu, chạm hai lần, nạp biên lai cũ | `node tests/bill.mjs` |
| Mốc lưu chương 1, gồm định dạng cũ của bước uong | `node tests/story.cjs --ids=m01,m02,m03 --moc=1` |

Ảnh Chromium trong [thư mục đối chiếu](docs/so_sanh/m02). Chưa đo trên máy iPhone thật.

## Kế hoạch

| # | Hạng mục | Trạng thái | Đã có | Còn thiếu |
|---|---|---|---|---|
| 1 | Dữ liệu bản đồ thật | Xong cho bản web | Bản đồ 1:1, gói `web/data/world.bin` | Gói cho Unreal |
| 2 | Nhân vật 3D | Một phần | Bốn nhân vật, bộ xương 47 khớp, IK; đi, chạy, nhảy, leo, ngồi, lái xe, khoảng 45 động tác có đạo cụ, đánh nhau, cầm súng; đổi trang phục và kiểu tóc; 8 kiểu người đi đường | Biểu cảm khuôn mặt; tóc và áo quần chuyển động vật lý |
| 3 | Đồ họa thế giới | Một phần | Xem `GRAPHICS_ROADMAP.md` | Phản chiếu, nước, địa danh, đo trên điện thoại |
| 4 | Địa danh | Một phần | Quảng trường, tháp Phù Đổng, hai trường THPT, chợ Pleiku, công viên Diên Hồng, sân vận động, chùa Minh Thành, nhà vọng cảnh Biển Hồ, trại Đồi Thông, đỉnh Núi Đá, hàng thông Biển Hồ Chè | Chợ đêm, Chư Đang Ya, Glar, V7, La La Land; 3 nơi cần xác minh vị trí |
| 5 | Gameplay trên điện thoại | Một phần | Nút theo trạng thái, vòng hành động, GPS, bản đồ lớn, điện thoại, túi đồ, cửa hàng, cắm trại, chụp ảnh, bạn đi theo và tự lái xe, cận chiến, vũ khí hư cấu, kỹ năng riêng, đội tuần tra, đồ sưu tầm giấu | Trò câu cá, trường bắn, đấu trường, đường đua, công việc, bạn bè sinh hoạt riêng theo giờ |
| 6 | Cốt truyện 15 nhiệm vụ, lưu và tải | Một phần | Mission Manager, nhiệm vụ 01 đến 09, mốc lưu, bỏ qua cảnh phim, chơi lại, tạm dừng để đi dạo | Nhiệm vụ 10 đến 15, bốn kết thúc |
| 7 | Bản Unreal 5 | Chưa làm | | Người dùng đã chọn làm tiếp bằng three.js |
| 8 | Kiểm thử, phát hành | Một phần | Khởi động ở ba mức đồ họa, vật lý, giao thông, địa danh, chơi thử bằng chạm giả lập, máy tự chơi cốt truyện (`tests/story.cjs`) | Kiểm thử trên điện thoại thật |
| 9 | Phương tiện | Bước 1 gần xong | Hai xe mẫu lái được: xe ga 160, SUV cỡ C; vật lý, chuyển động, đèn, âm thanh | Người lái, thử trên điện thoại thật; 163 xe còn lại. Xem `VEHICLE_ROADMAP.md` |

## Số liệu thế giới

| Mục | Số |
|---|---|
| Đường | 2.984 km, 25.991 đoạn, 20.104 nút |
| Nhà | 142.182 căn, đúng vị trí và nền nhà theo Overture và OpenStreetMap |
| Vùng chơi | 18,7 × 26,6 km, tỷ lệ 1:1 |
| Loài cây | 25 (10 từ bản quét, 15 tự dựng với lá quét thật) |
| Ô tô chạy phố | 8 dáng nguyên bản, mỗi mẫu một thân riêng |
| Người đi đường | 8 kiểu người lớn, áo quần đổi màu theo từng người |
| Đạo cụ | 113 từ bản quét, 16 tự dựng kiểu Việt Nam |
| Vật liệu mặt phẳng | 42 |
| Mẫu mặt tiền | 23 |

## Lượt 1 của GRAPHICS OVERHAUL V2

| Việc | Trạng thái | Bằng chứng |
|---|---|---|
| Phase 0, khôi phục game | Xong | `tests/smoke.cjs` đạt; bản tải sạch từ GitHub khởi động được |
| Hệ thống tài nguyên | Xong | Chặn từng nhóm tệp, game vẫn khởi động |
| Cây thật | Xong lượt 1 | Ảnh `docs/so_sanh/v2_sau/3_*`, `6_*` |
| Cỏ 3D | Xong lượt 1 | 5 mức đổi mật độ và tầm nhìn |
| Mặt đất V2 | Xong lượt 1 | Ba lớp vật liệu, sườn dốc, ven đường |
| Khu phố mẫu (Hùng Vương) | Xong lượt 1 | Ảnh `2_*`, `4_*`, `5_*` |
| Ảnh trước và sau | Xong | `docs/so_sanh/v2_truoc`, `docs/so_sanh/v2_sau`, cùng camera, giờ, độ phân giải |
| Trang xem tài nguyên | Xong | `web/asset-viewer.html` |
| Báo cáo, giấy phép | Xong | `RESOURCE_REPORT.md`, `ASSET_LICENSES.md`, `ASSET_CREDITS.md` |

## Lượt 2: đạt mức ảnh mẫu người dùng gửi

Người dùng gửi ảnh một game lái xe và yêu cầu "ít nhất phải được như này chứ". Số đo trên ảnh mẫu và trên cảnh phố Hùng Vương của mình, cùng một công cụ đo:

| | Sáng trung bình (0 đến 255) | Bão hòa màu |
|---|---|---|
| Ảnh mẫu | 124 | 0,14 |
| Bản trước | 70 đến 75 | 0,30 |
| Bản này, nhiều mây 8:30 | 111 | 0,14 |
| Bản này, trưa nắng | 122 | 0,16 |

| Việc | Trạng thái | Bằng chứng |
|---|---|---|
| Phơi sáng, cân bằng trắng, lá cây | Xong | `docs/so_sanh/luot2/` |
| Cây phố: bàng Đài Loan, cây tán dù; dựng lại tán 5 loài | Xong | `tools/plants_gen.py` |
| Mặt đường nhựa, tường trát, kệ hàng | Xong | |
| 8 ô tô chạy phố, xe máy có người lái, xe đậu | Xong | `node tests/traffic.cjs`: không vượt đèn đỏ, chồng xe dưới 0,2%, kẹt dưới 1% |
| Người đi bộ, đứng, ngồi quán | Xong | |
| Đồng hồ tròn, tên khu, bản đồ nhỏ nền tối | Xong | `node tests/play.cjs` |
| Tự hạ mức đồ họa khi máy chạy dưới 24 hình/giây | Có mã, chưa thử được trên máy thật | `main.js`, `stats()` |

## Địa danh, đợt 1

| Việc | Trạng thái | Bằng chứng |
|---|---|---|
| Quảng trường Đại Đoàn Kết | Xong lượt 1 | Ảnh `docs/so_sanh/dia_danh/quang_truong_*`; `node tests/landmark.cjs` |
| Tháp vành đồng ở vòng xoay Phù Đổng | Xong lượt 1 | Ảnh `docs/so_sanh/dia_danh/phu_dong_*` |
| Đoạn Trần Hưng Đạo có cổng chặn xe | Xong | Xe phố không vào, xe máy của người chơi lọt được khe giữa |
| Hàng rào cây, mặt hồ, thông, cỏ, mây | Xong | Thay khối xanh neon bằng cây thật; hồ sẫm màu có bóng bờ; bỏ đốm mây lẻ |

Chưa xác minh ở Quảng trường: đá khắc thư ở bên phải và tháp bazan ở bên trái tượng là vị trí tự chọn; cảnh khắc trên phù điêu là hình tự vẽ (nhà rông, voi, cồng chiêng, múa xoang), không chép tác phẩm gốc.

## Phương tiện, bước 1

| Việc | Trạng thái | Bằng chứng |
|---|---|---|
| Hai mẫu xe nguyên bản, ba mức chi tiết | Xong | `node tools/vehicles/check.mjs`, ảnh từ `tests/viewer.cjs` |
| Vật lý | Xong cho hai xe | `node tests/physics.mjs`: 42 phép đo đạt (tăng tốc, phanh khô và ướt, quay đầu, dốc, va chạm, bùn) |
| Lái bằng nút chạm | Xong trên trình duyệt giả lập | `node tests/play.cjs` |
| Âm thanh máy | Có, chưa nghe thử được trong container | `web/js/vehicles/audio.js` |
| Người lái | Xong cho bốn nhân vật | Tay theo tay lái, chân trên sàn, người nghiêng theo cua, đội mũ bảo hiểm khi đi xe máy; ảnh từ `tests/play.cjs --steps=canh` |

## Chưa đo được

- FPS trên điện thoại hoặc máy có card đồ họa. Container chỉ dựng hình bằng CPU, mỗi ảnh mất 20 đến 30 giây, nên không có con số nào về FPS.
- Cảm giác chạm, độ nóng máy, dung lượng bộ nhớ trên iPhone.
