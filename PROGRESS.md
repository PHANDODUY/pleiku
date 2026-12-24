# Tiến độ

Cập nhật 24/12/2026, buổi tối, giờ Việt Nam.

**Chơi được ở mức khám phá tự do: lái xe ga hoặc ô tô khắp bản đồ Pleiku bằng nút cảm ứng, đổi giờ, thời tiết, đi nhanh tới địa danh. Có bốn nhân vật: đi bộ, chạy, nhảy, lên xuống xe, đổi nhân vật bằng menu tròn. Chưa có người đi đường, giao thông, nhiệm vụ.**

"Xong" nghĩa là đã chạy thật và có kết quả kiểm tra. "Một phần" là đã có trong game nhưng còn thiếu. "Chưa làm" là chưa có mã.

## Kế hoạch

| # | Hạng mục | Trạng thái | Đã có | Còn thiếu |
|---|---|---|---|---|
| 1 | Dữ liệu bản đồ thật | Xong cho bản web | Bản đồ 1:1, gói `web/data/world.bin` | Gói cho Unreal |
| 2 | Nhân vật 3D | Một phần | Bốn nhân vật có mặt, tóc, trang phục riêng, bộ xương 47 khớp, IK tay chân; đứng, đi, chạy, nhảy, lái xe máy, lái ô tô; mũ bảo hiểm | Ngồi, leo; biểu cảm; đổi trang phục, kiểu tóc; NPC |
| 3 | Đồ họa thế giới | Một phần | Xem `GRAPHICS_ROADMAP.md` | Phản chiếu, nước, địa danh, đo trên điện thoại |
| 4 | Địa danh | Chưa làm | Toạ độ 16 địa danh và 7 quán; 3 nơi cần xác minh | Mô hình từng nơi |
| 5 | Gameplay trên điện thoại | Một phần | Menu, lái xe, đi bộ, chạy, nhảy, lên xuống xe, chuyển nhân vật (camera bay lên rồi hạ xuống), ba góc nhìn, bản đồ nhỏ, thể lực, cài đặt, đi nhanh | Giao thông, NPC, ba người bạn sinh hoạt độc lập, các chỉ số còn lại, kinh tế, điện thoại, GPS chỉ đường |
| 6 | Cốt truyện, 6 nhiệm vụ, lưu và tải | Chưa làm | | Tất cả |
| 7 | Bản Unreal 5 | Chưa làm | | Người dùng đã chọn làm tiếp bằng three.js |
| 8 | Kiểm thử, phát hành | Một phần | Khởi động, thiếu tài nguyên, dựng hình từng tài nguyên, vật lý xe, chơi thử bằng chạm giả lập | Kiểm thử trên điện thoại, xuất bản |
| 9 | Phương tiện | Bước 1 gần xong | Hai xe mẫu lái được: xe ga 160, SUV cỡ C; vật lý, chuyển động, đèn, âm thanh | Người lái, thử trên điện thoại thật; 163 xe còn lại. Xem `VEHICLE_ROADMAP.md` |

## Số liệu thế giới

| Mục | Số |
|---|---|
| Đường | 2.984 km, 25.991 đoạn, 20.104 nút |
| Nhà | 142.182 căn, đúng vị trí và nền nhà theo Overture và OpenStreetMap |
| Vùng chơi | 18,7 × 26,6 km, tỷ lệ 1:1 |
| Loài cây | 23 (10 từ bản quét, 13 tự dựng với lá quét thật) |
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
