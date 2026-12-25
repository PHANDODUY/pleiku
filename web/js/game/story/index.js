// Cốt truyện "PLEIKU – NHỮNG NGÀY KHÔNG QUÊN": danh sách nhiệm vụ, tên chương, tin nhắn nhóm sau mỗi nhiệm vụ, bốn kết thúc.
import ch1 from './ch1.js';
import ch2 from './ch2.js';
import ch3 from './ch3.js';
export const list = [...ch1, ...ch2, ...ch3];
export const chuong = { 1: 'Anh em hội ngộ', 2: 'Một chiều phố núi', 3: 'Bí mật Núi Đá', 4: 'Từ hai bàn tay trắng', 5: 'Bốn thằng một ước mơ' };
// tin nhắn nhóm gửi tới sau khi xong từng nhiệm vụ: [người, câu]
export const tin = {
  m01: [['duccong', 'Ghi nhận: Tienno trễ 27 phút. Kỷ lục cũ là 1 tiếng 40.'], ['rom', 'Tiến bộ vượt bậc']],
  m02: [['duyno', 'Cà phê ngon ghê, nhất là khi không phải trả tiền'], ['duccong', 'Tao lưu hóa đơn rồi']],
  m03: [['duyno', 'Ai đăng cái hình lớp 12 của tao lên là tao nghỉ chơi'], ['rom', 'Trễ rồi'], ['duccong', 'Lên gara Duyno đi, chiều nay nó tính đi đâu đó']],
  m05: [['duccong', 'Hình bốn đứa ở Biển Hồ đẹp ghê'], ['duyno', 'Tao đẹp nhất'], ['rom', 'Mai đi cắm trại không? Hẹn ở siêu thị, tao có chuyện muốn kể']],
  m07: [['duccong', 'Mười hai tấm ảnh, mười hai chỗ. Tao đánh dấu lên bản đồ rồi'], ['duyno', 'Tự nhiên thấy mình như thám tử'], ['rom', 'Thám tử gì đi đâu cũng đòi ăn']],
  m09: [['duccong', 'Kế hoạch mở quán. Trang 1/47'], ['duyno', '47 trang???'], ['rom', 'Tao đọc trang có hình thôi nha']],
  m06: [['rom', 'Leo Núi Đá nhớ mang giày. Dép là tao cõng không nổi đâu'], ['duccong', 'Tao đem theo hộp cứu thương']],
};
export const ket = [['Thanh xuân trọn vẹn', 'Cả nhóm vẫn thân thiết, quán mở thành công, tiếp tục sống ở Pleiku.', 'Giữ tình bạn và mở quán thành công'], ['Mỗi người một hướng', 'Có người rời Pleiku theo ước mơ riêng. Cả nhóm hẹn ngày gặp lại.', 'Để mỗi người chọn con đường của mình'], ['Ông trùm phố núi', 'Sự nghiệp lớn, nhiều nhà, nhiều xe, nhiều cửa hàng.', 'Gây dựng sự nghiệp thật lớn'], ['Best Friends Forever', 'Căn biệt thự chung của bốn người.', '']];
