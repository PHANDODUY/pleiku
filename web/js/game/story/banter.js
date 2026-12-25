// Lời qua tiếng lại của bốn người bạn: nhóm chat, nói chuyện trực tiếp, chuyện trên xe. t: Tienno, d: Duyno, c: Duccong, r: Rom.
const K = { t: 'tienno', d: 'duyno', c: 'duccong', r: 'rom' }, L = s => s.trim().split('\n').map(x => { const i = x.indexOf(':'); return [K[x.slice(0, i).trim()], x.slice(i + 1).trim()]; });
// nhóm chat: khi nào thì nói (h giờ, tt thời tiết, sao truy nã, tien ví, doi đói...) và nói gì
export const CHAT = [
  { id: 'sang', khi: x => x.h > 5.5 && x.h < 8.5, L: L(`d: Dậy hết chưa mấy ông thần\nr: Tao dậy từ 5 giờ đi bộ rồi nha\nc: Mày đi bộ hay đi kiếm bánh mì\nr: Thì đi bộ ra chỗ bán bánh mì`) },
  { id: 'cf', khi: x => x.h > 7 && x.h < 10.5, L: L(`c: Cà phê không?\nd: Ông bao thì đi\nc: Tao hỏi cà phê không chứ có hỏi ai bao đâu\nt: Vậy là share đều nha`) },
  { id: 'trua', khi: x => x.h > 11 && x.h < 13, L: L(`r: Trưa nay ăn gì\nd: Phở khô\nc: Hôm qua ăn phở khô rồi\nd: Thì hôm nay ăn phở khô chỗ khác\nt: Nghe cũng hợp lý`) },
  { id: 'chieu', khi: x => x.h > 15.5 && x.h < 18, L: L(`r: Trời đẹp dữ, ai lên Biển Hồ ngắm hoàng hôn không\nd: Xe đổ xăng chưa ông\nr: Rồi... hình như rồi\nc: "Hình như" là chưa đó`) },
  { id: 'toi', khi: x => x.h > 19 && x.h < 22.5, L: L(`d: Tối nay ra quảng trường ngồi không\nt: 8 giờ tao ra\nc: 8 giờ của ông là 10 giờ\nt: Hôm nay 8 giờ thiệt\nr: Câu này nghe quen quen`) },
  { id: 'khuya', khi: x => x.h > 23 || x.h < 3, L: L(`r: Còn ai thức không\nd: Thức nè\nr: Ngủ đi chớ thức chi\nd: ???`) },
  { id: 'mua', khi: x => x.mua, L: L(`c: Mưa rồi, ai ngoài đường mặc áo mưa vô\nd: Mưa Pleiku mà, tạnh liền à\nr: Mưa Pleiku tạnh liền rồi mưa tiếp liền\nt: Chạy chậm lại, đường trơn đó`) },
  { id: 'suong', khi: x => x.suong, L: L(`r: Sương mù đẹp quá trời, tao đang đứng ngắm\nc: Coi chừng xe người ta không thấy mày\nd: Rom mặc áo khoác màu đất nữa, ngụy trang luôn`) },
  { id: 'lanh', khi: x => x.h < 7 || x.h > 21, L: L(`d: Lạnh dữ bây\nt: Mặc áo khoác vô\nd: Tao mặc hai cái rồi\nc: Pleiku mà ông, 18 độ mà kêu như tuyết rơi`) },
  { id: 'xang', khi: x => x.xang < .2, L: L(`d: Tao đi ngang thấy đèn xăng xe mày đỏ kìa\nr: Người khác thì nhắc, còn tao thì tụi bây cười`) },
  { id: 'xehu', khi: x => x.hu > .35, L: L(`d: Trời ơi cái xe... mày lái hay mày đập nó vậy\nc: Để tao tính tiền sửa... thôi để tao khỏi tính, buồn lắm`) },
  { id: 'giau', khi: x => x.tien > 8e6, L: L(`c: Dạo này có người rủng rỉnh ha\nd: Bữa nay khỏi hỏi ai bao cà phê nữa\nr: Tao chọn món mắc nhất`) },
  { id: 'ngheo', khi: x => x.tien < 60000, L: L(`t: Ai cho mượn 50 nghìn không\nc: Lãi suất bao nhiêu\nt: Tình bạn\nc: Lãi suất đó thấp quá`) },
  { id: 'sao', khi: x => x.sao > 0, L: L(`r: Sao đội tuần tra chạy rần rần vậy\nd: Mày lại làm gì rồi đúng không\nc: Đóng phạt lẹ đi, để lâu cộng dồn đó`) },
  { id: 'meme1', khi: () => 1, L: L(`d: Đố bây: con gì chạy nhanh nhất Pleiku\nr: Con xe mày\nd: Sai, tiền lương tao\nc: Đau`) },
  { id: 'meme2', khi: () => 1, L: L(`c: Tao vừa tính, trung bình mỗi tháng thằng Tienno trễ hẹn 11 lần\nt: Ông rảnh dữ\nc: Tao có làm cái biểu đồ nữa\nr: Gửi coi`) },
  { id: 'meme3', khi: () => 1, L: L(`r: Tao mới tìm được đường tắt nè\nd: Lần trước đường tắt của mày xa hơn 4 cây số\nr: Nhưng mà đẹp\nt: Đẹp thiệt`) },
  { id: 'meme4', khi: () => 1, L: L(`d: Bữa nay tao chạy xe mà không ai khen tao hết\nc: Vì mày chạy đúng tốc độ\nd: Ờ ha`) },
  { id: 'nho', khi: x => x.ch >= 1, L: L(`t: Tự nhiên nhớ hồi lớp 12 ghê\nr: Nhớ gì\nt: Nhớ thằng Duyno chở ba\nd: Suỵt, giờ người lớn rồi, không nhắc chuyện vi phạm giao thông nữa`) },
  { id: 'quan', khi: x => x.ch >= 4, L: L(`c: Quán mình hôm nay có khách khen cà phê ngon nha\nd: Khen người pha không\nc: Khen cái ly đẹp\nr: Ly tao chọn đó`) },
  { id: 'mayanh', khi: x => x.ch >= 3, L: L(`r: Tao cứ nghĩ về mấy tấm ảnh trong cái máy cũ\nc: Bốn người trong ảnh chắc giờ bằng tuổi ba mẹ mình\nd: Không biết họ còn chơi với nhau không ha\nt: Mình tìm cho ra đi`) },
];
// nói chuyện trực tiếp: theo từng người. Mỗi mục: [câu hỏi của mình, [câu trả lời...], tình bạn cộng thêm]
export const TALK = {
  tienno: [['Dạo này sao rồi?', ['Bình thường. Mà cũng vui, có tụi mày về đông đủ.', 'Đang tính coi nên làm gì tiếp. Ở lại Pleiku cũng hay mà.'], 1], ['Mày hay trễ hẹn quá nha.', ['Trễ có năm phút.', 'Người quan trọng luôn tới sau cùng.'], 1], ['Có gì cần tao giúp không?', ['Có tao kêu liền. Cảm ơn nha.', 'Ngồi đây chơi là giúp rồi đó.'], 2]],
  duyno: [['Xe cộ sao rồi?', ['Mới thay nhớt xong. Nghe tiếng máy êm chưa?', 'Tao đang tính độ lại cái phuộc sau. Mày thấy sao?'], 2], ['Chạy chậm thôi nha cha.', ['Tao chạy nhanh hồi nào? Tại đường ngắn đó.', 'Rồi rồi. Muốn nhanh thì vô trường đua, ngoài đường tao hiền lắm.'], 1], ['Hồi đó thi trượt môn gì nhớ không?', ['Môn nào? Tao có trượt đâu, tao chỉ chưa đậu thôi.', 'Nhắc chi trời, đang vui mà.'], 1]],
  duccong: [['Làm ăn sao rồi?', ['Lời ít mà đều. Tao tính rồi, đều quan trọng hơn nhiều.', 'Đang ngắm một cái mặt bằng. Chưa nói đâu, nói ra nó mắc lên.'], 2], ['Cho tao mượn tiền đi.', ['Mượn thì được. Ký giấy, hai người làm chứng, một người khóc.', 'Mày còn nợ tao ly cà phê từ năm lớp 11 đó.'], 1], ['Ông tính toán riết không mệt hả?', ['Mệt chứ. Nên tao mới cần tụi mày rủ đi chơi.', 'Có lúc cũng mệt. Mà nhờ vậy mới dám nghĩ tới cái quán chung.'], 2]],
  rom: [['Đi đâu về đó?', ['Tao mới leo lên đồi coi mây. Sương nó tràn xuống như sông luôn.', 'Đi kiếm đường mới. Lạc có chút xíu à.'], 2], ['Đổ xăng chưa?', ['Trời ơi hỏi câu nào khác được không!', 'Rồi! Lần này tao có hóa đơn nè.'], 1], ['Chụp được gì đẹp không?', ['Có tấm bốn đứa mình cười, mắt thằng Duyno nhắm tịt.', 'Ảnh đẹp nhất là ảnh chưa kịp chụp. Nghe hay chưa?'], 2]],
};
// chuyện khi cả nhóm chạy xe đường dài
export const RIDE = [L(`d: Gió mát dữ\nr: Mở miệng ra là ăn bụi đó\nd: Khụ... biết rồi`), L(`c: Đi chậm chậm coi cảnh\nt: Lâu rồi mới chạy đường này\nr: Hồi đó đường này còn đất đỏ, mưa một cái là trượt té`), L(`r: Bên trái kìa, đẹp chưa\nd: Nhìn đường đi ông\nr: Tao ngồi sau mà`), L(`t: Ai nhớ hồi đó đi học bằng gì không\nc: Xe đạp, thồ nhau\nd: Tao toàn bị ngồi sau vì không ai tin tao cầm lái`), L(`c: Cây số này tốn khoảng một nghìn rưỡi tiền xăng\nr: Ngồi chơi mà cũng tính nữa\nc: Tính cho vui`), L(`d: Tới nơi ai xuống sau cùng thì trả tiền nước\nr: Ủa sao lúc nào cũng luật của mày\nd: Tại tao nói trước`)];
export const lines = L;
