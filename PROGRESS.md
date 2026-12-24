# Tiến độ

Cập nhật 24/12/2026, 15:10 giờ Việt Nam.

**Hiện mới xong phần dữ liệu bản đồ. Chưa có game để chơi.**

"Xong" nghĩa là đã chạy thật và có kết quả kiểm tra. "Làm dở" là mới có một phần. "Chưa làm" là chưa có mã.

## Kế hoạch

| # | Hạng mục | Trạng thái | Đã có | Còn thiếu |
|---|---|---|---|---|
| 1 | Dữ liệu bản đồ thật | Làm dở | Tải dữ liệu, dựng bản đồ 1:1 | Sửa lỗi dữ liệu (HANDOFF.md mục 3), xuất cho web, xuất cho Unreal |
| 2 | Nhân vật 3D: 4 nhân vật chính và NPC | Chưa làm | Đã tải bộ người mẫu MakeHuman (CC0), chưa dùng | Mô hình, tóc, trang phục, khung xương, animation |
| 3 | Engine web | Chưa làm | | Địa hình, đường, nhà phố, cây, hồ, trời, ngày đêm, thời tiết |
| 4 | Địa danh | Chưa làm | Toạ độ 14 mốc, 3 mốc cần xác minh | Mô hình từng địa danh |
| 5 | Gameplay trên điện thoại | Chưa làm | | Điều khiển, xe, giao thông, NPC, chuyển nhân vật, chỉ số, kinh tế, điện thoại |
| 6 | Cốt truyện, 6 nhiệm vụ, lưu/tải | Chưa làm | | Tất cả |
| 7 | Bản Unreal 5 | Chưa làm | | Project C++, lõi C++ có test, dữ liệu để import |
| 8 | Kiểm thử, phát hành, báo cáo | Chưa làm | | Tất cả |

## Mục 1: dữ liệu bản đồ

| Việc | Trạng thái | Bằng chứng |
|---|---|---|
| Tải đường, nhà, hồ, vùng đất, địa điểm từ Overture/OpenStreetMap | Xong | 299.551 đối tượng; tải lại từ đầu ra đúng số lượng từng lớp |
| Tải độ cao, lớp phủ, ảnh vệ tinh | Xong | 3 tệp raster |
| Dựng thế giới tỷ lệ 1:1 | Xong, còn lỗi dữ liệu | 2.984 km đường, 20.104 nút, 142.195 nhà, vùng chơi 18,7 × 26,6 km |
| Kiểm tra tỷ lệ và hướng | Xong | 13 địa danh lệch không quá 0,008% so với trắc địa, hướng trùng tới 0,1° |
| Kiểm tra bằng mắt | Làm dở | Đã xem toàn vùng, trung tâm, Quảng trường; chưa soát từng khu |
| Sửa lỗi dữ liệu | Chưa làm | HANDOFF.md mục 3 |
| Xuất gói cho điện thoại | Chưa làm | |
| Xuất cho Unreal | Chưa làm | |

## Đối chiếu bốn giai đoạn trong yêu cầu gốc

| Giai đoạn 1 – Prototype | Trạng thái |
|---|---|
| Tạo project Unreal Engine 5 | Chưa làm; container không có Unreal |
| Địa hình và đường phố từ dữ liệu bản đồ | Làm dở: có dữ liệu, chưa có cảnh 3D |
| Khu vực Quảng trường Đại Đoàn Kết | Chưa làm |
| Nhân vật Tienno | Chưa làm |
| Camera góc nhìn thứ ba | Chưa làm |
| Di chuyển, chạy, nhảy, lái xe máy | Chưa làm |
| Ánh sáng, cây xanh, chu kỳ ngày đêm | Chưa làm |

Giai đoạn 2, 3 và 4: chưa bắt đầu mục nào.

## Kiểm tra đã chạy

| Kiểm tra | Kết quả |
|---|---|
| Chạy lại bước dựng bản đồ từ dữ liệu có sẵn | Giống hệt bản đang lưu |
| Môi trường Python sạch, tải lại toàn bộ rồi dựng lại | Giống hệt bản đang lưu |
| Mạng đường liền một khối | Đạt |
| Mặt lát Quảng trường | **Không đạt**: 21/163 ô là lát đá, 142 ô bị tô thành cỏ |
| FPS, cảm ứng, hiển thị 3D | Chưa kiểm được vì chưa có game |
