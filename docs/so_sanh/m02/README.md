# M02 · Cà phê ai bao?

Từ m01, đi bộ gặp nhóm ở Quảng trường Đại Đoàn Kết. Chọn người bao, lên xe, **Nổ máy** và **Mời bạn**. Chờ bạn lên xe rồi chạy theo GPS. Phanh dừng gần điểm đỗ, xác nhận đỗ và đi bộ vào U-ories 2. Có thể **Gọi cả nhóm** nếu bạn bị kẹt.

Chọn bàn ngoài hiên, gọi món và thử **Xem ảnh cũ** trước khi uống. Sau khi thanh toán, nhóm đứng dậy và m03 bắt đầu. Trong Khám phá tự do vẫn ngồi được ở bàn ngoài hiên.

## Đối chiếu lúc nâng ly

Ở bản 1d416c9, người vẫn đứng xuyên ghế đẩu, ly lơ lửng cạnh tay và trên bàn vẫn có đủ ly khi cả nhóm đang uống. Ở bản 9b98990, mỗi người có một ly từ lúc bà chủ bưng ra đến khi đặt lại lên bàn.

| [Trước · 1d416c9](truoc.jpg) | [Sau · 9b98990](sau.jpg) |
|---|---|
| ![Trước khi sửa](truoc.jpg) | ![Sau khi sửa](sau.jpg) |

[Cận cảnh ống hút và bàn tay](uong.jpg) dùng góc máy riêng. Ảnh cũ mà Rom xem trong game là minh họa SVG vẽ cho câu chuyện.

## Cách đo

Chụp lúc 07 giờ 36, nắng nhẹ, mức trung bình, Chromium cảm ứng 852 × 393, DPR 1. Tọa độ cục bộ ở quán theo hàm `p3`, máy tại `(0.1, 7.4, 1.48)`, nhìn về `(0, 4.7, 0.81)`, góc nhìn dọc 39°. Ẩn HUD để xem điểm tiếp xúc. Khách nền và chuyển động đường phố có thể khác giữa hai lần chạy.

| Chỉ số | Trước | Sau |
|---|---:|---:|
| Lệnh vẽ | 118 | 119 |
| Tam giác | 489 623 | 480 114 |
| Dung lượng tài nguyên đã tải, MB | 40,52 | 40,44 |
| Thời gian khung hình thứ hai trên SwiftShader, giây | 13,22 | 16,32 |

Dung lượng là tổng `encodedBodySize` của các tài nguyên tại thời điểm chụp. Mỗi lần đo chỉ vẽ hai khung hình và đọc một điểm ảnh bằng `gl.readPixels` để đợi hoàn tất. SwiftShader chạy bằng CPU trên máy dùng chung. Mẫu thứ hai sau chỉnh sửa chậm hơn. Hai mẫu chưa đủ để kết luận về tốc độ ổn định hay xác nhận mục tiêu 30 FPS trên Safari iPhone 15.

Chạy từ thư mục gốc repo. Để đối chiếu bản cũ, thêm `--root=/đường-dẫn-tới-worktree-cũ/web` với worktree ở 1d416c9.

```sh
node tests/cafeFrame.cjs --out=tests/out/ban.jpg
node tests/cafeFrame.cjs --can --out=tests/out/uong.jpg
node tests/cafeRide.cjs
node tests/cafe.cjs
node tests/bill.mjs
```

Bài thử tuyến đường bắt đầu ở mốc gặp nhóm của m01. Bài thử chạm nút, đưa tín hiệu vào cần lái, ga và phanh, giữ va chạm và GPS, tắt vẽ để mô phỏng nhanh. Xe máy chở một bạn đi khoảng 739 m, đỗ trước quán và vẫn ở đó sau hóa đơn sữa đá 63 000 đồng. Phần chụp ảnh ở trên chạy riêng với WebGL2.
