// Vũ khí hư cấu của game. Đạn là đạn cao su hoặc đạn sơn, người trúng chỉ ngã rồi đứng dậy bỏ chạy; không có máu, không có người chết.
// st sát thương, nhip giây giữa hai phát, bang số đạn một băng, nap giây thay đạn, giat độ giật, tam tầm xa (m), xoe độ tản (rad), dai: súng cầm hai tay tì vai, tudong: giữ nút bắn liên tục, zoom khi ngắm.
export const VK = {
  tay: { ten: 'Tay không', ic: 'dam', kieu: 'tay', mo: 'Đấm, đá, đỡ, né' },
  gay: { ten: 'Gậy thể thao', ic: 'gay', kieu: 'gay', st: 16, tam: 1.7, nhip: .62, mo: 'Gậy bóng chày gỗ' },
  sungluc: { ten: 'Súng lục Thông 6', ic: 'sungluc', kieu: 'sung', st: 24, nhip: .34, bang: 6, nap: 1.9, giat: 1.5, tam: 55, xoe: .010, zoom: 1.35, tieng: [150, .24, 900], mo: 'Ổ xoay sáu viên, chậm mà chắc' },
  sungngan: { ten: 'Súng ngắn PN-15', ic: 'sungngan', kieu: 'sung', st: 14, nhip: .15, bang: 15, nap: 1.35, giat: .75, tam: 45, xoe: .015, zoom: 1.3, tieng: [190, .15, 1500], mo: 'Băng 15 viên, bắn nhanh' },
  sungtruong: { ten: 'Súng trường Bazan', ic: 'sungtruong', kieu: 'sung', dai: 1, tudong: 1, st: 13, nhip: .105, bang: 30, nap: 2.0, giat: .62, tam: 130, xoe: .013, zoom: 1.6, tieng: [130, .17, 1250], mo: 'Giữ nút để bắn liên tục' },
  sungtia: { ten: 'Súng bắn tỉa Đỉnh 37', ic: 'sungtia', kieu: 'sung', dai: 1, st: 70, nhip: 1.25, bang: 5, nap: 2.6, giat: 2.6, tam: 420, xoe: .0012, zoom: 6, ong: 1, tieng: [90, .42, 700], mo: 'Có ống ngắm, bắn xa' },
  sungdochoi: { ten: 'Súng đồ chơi', ic: 'sungdochoi', kieu: 'sung', st: 0, xop: 1, nhip: .32, bang: 8, nap: 1.6, giat: .25, tam: 16, xoe: .03, zoom: 1.2, tieng: [420, .06, 2600], mo: 'Bắn mút xốp, chọc ghẹo bạn bè' },
  sungson: { ten: 'Súng sơn', ic: 'sungson', kieu: 'sung', dai: 1, st: 34, son: 1, nhip: .20, bang: 20, nap: 1.8, giat: .35, tam: 60, xoe: .017, zoom: 1.4, tieng: [260, .09, 1900], mo: 'Dùng trong Đấu trường Sơn Màu' },
};
export const SUNG = Object.keys(VK).filter(k => VK[k].kieu === 'sung');
