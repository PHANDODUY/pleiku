# Lộ trình đồ họa V2

Yêu cầu gốc: `docs/YEU_CAU_DO_HOA_V2.md` và `docs/YEU_CAU_TAI_NGUYEN.md`. Bảng này ghi trạng thái thật, kèm cách kiểm tra.

Quy ước: **Xong** là đã chạy và xem bằng mắt trên ảnh chụp. **Một phần** là đã có trong game nhưng còn thiếu. **Chưa** là chưa làm.

| Phase | Nội dung | Trạng thái | Đã có | Còn thiếu |
|---|---|---|---|---|
| 0 | Khôi phục game | Xong | Khởi động được khi thiếu bất kỳ nhóm tài nguyên nào; bản tải sạch từ GitHub chạy đủ | |
| 1 | Hệ thống tài nguyên | Xong phần nền | Manifest, GLB nén meshopt, KTX2, đếm tham chiếu, tải theo nhu cầu, dự phòng khi lỗi; đạo cụ vẽ gộp bằng BatchedMesh; trang `asset-viewer.html` | Đo bộ nhớ GPU trên điện thoại thật |
| 2 | Cây | Xong lượt 2 | 10 loài từ bản quét, 15 loài tự dựng (thêm bàng Đài Loan, cây tán dù; tán gồm nhiều chùm, cành lớn xòe từ chỗ thân chẻ) khung cành với lá quét thật; ba mức lưới và ảnh nhìn xa 8 hướng, chuyển mức bằng tan dần; gió, ánh sáng xuyên lá | Quả, hoa theo mùa; thân non của phượng và bằng lăng ở cự ly dưới 1 m còn đơn giản |
| 3 | Cỏ | Xong lượt 1 | 12 dải cỏ chụp từ bản quét, 5 mức thật sự đổi mật độ và tầm nhìn, không mọc trên đường, nhà, nước | Cỏ rạp theo bánh xe |
| 4 | Mặt đất | Xong lượt 1 | 42 vật liệu quét, ba lớp cho mỗi loại đất, pha theo độ cao và độ dốc, chống lặp, đá chiếu ba mặt trên sườn dốc, viền đất ven đường, chi tiết mịn sát mắt | Vết lún bánh xe trên đất ướt |
| 5 | Nhà | Một phần | 15 mẫu tầng trệt, 8 mẫu tầng trên có cửa lùi sâu, khung, song sắt, ban công, mái hiên; nhà trong bán kính 34 đến 130 m dựng chi tiết, xa hơn dùng ảnh chụp từ chính các mẫu đó | Nội thất nhìn được từ ngoài mới ở mức giả lập; khối phố gộp cho cự ly trên 500 m |
| 6 | Chi tiết phố và lớp dán | Một phần | Người đi bộ, người ngồi quán, xe chạy, xe đậu; hơn 80 loại đồ vật xếp theo loại cửa hàng; 16 lớp dán: vá đường, ổ gà, vệt dầu, vệt phanh, lá rụng, chữ sơn trên tường | Dây điện chằng chịt hơn, biển quảng cáo đứng, hàng rong có người |
| 7 | Kiểm tra ánh sáng | Một phần | Phơi sáng và bão hòa khớp số đo ảnh mẫu của người dùng; ánh sáng trời theo độ thoáng của phố, AO không nhân chồng, sửa sọc trên mặt đường, cân bằng trắng tự động một phần | Đối chiếu với ảnh chụp thật ở cùng giờ |
| 8 | Phản chiếu | Chưa | Bản đồ môi trường từ bầu trời | Phản chiếu màn hình cho đường ướt, kính, hồ |
| 9 | Nước | Một phần | Màu theo độ sâu, sóng theo gió, bờ xa in bóng, lấp lánh nắng | Phản chiếu cây và nhà, khúc xạ, bọt |
| 10 | Hậu kỳ | Một phần | AgX, bloom, phơi sáng tự động, TAA, MSAA, FXAA, tia nắng | Mờ chuyển động, độ sâu trường ảnh, chỉnh màu theo giờ |
| 11 | Địa danh | Một phần | Quảng trường Đại Đoàn Kết, tháp vòng xoay Phù Đổng; vị trí thật trên bản đồ | Biển Hồ, Biển Hồ Chè, chùa Minh Thành, chợ, sân vận động, các quán |
| 12 | Tối ưu và đo | Chưa | Năm mức đồ họa | Đo FPS trên iPhone 15 và máy Android tầm trung |

## Thứ tự tiếp theo

1. Phase 8 và 9 cùng lúc: phản chiếu cho đường ướt và Biển Hồ.
2. Phase 11: địa danh tiếp theo.
3. Phase 5 và 6 phần còn lại, rồi phase 12.

## Cách chụp lại ảnh so sánh

```bash
node tests/shots.cjs --out=docs/so_sanh/v2_sau --q=high
```

Camera cố định ở `tests/cameras.cjs`. Ảnh trước: `docs/so_sanh/v2_truoc/`. Ảnh sau: `docs/so_sanh/v2_sau/`.
