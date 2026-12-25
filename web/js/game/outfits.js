// Trang phục: mỗi bộ đổi màu và chất liệu của áo, quần, giày, áo khoác, balo trên đúng mẫu người của nhân vật đó.
// Mã vật liệu trùng looks.js: 1 áo thun, 2 quần, 3 áo khoác, 4 áo trong, 5 đế giày, 6 thân giày, 15 balo. Giá trị: [màu, độ nhám, kiểu vải, cỡ nhăn, bạc màu, độ bóng]
import { LOOK } from '../actors/looks.js';
export const DOBO = {
  mac_dinh: { ten: 'Đồ quen thuộc', mo: 'Bộ đồ ra đường hằng ngày', gia: 0, mau: {} },
  ngu: { ten: 'Đồ ngủ', mo: 'Áo thun cũ, quần nỉ, dép lê', gia: 0, mau: { 1: ['#c9c6bd', .9, 1, 1.0, .35], 3: ['#b9bfc6', .9, 4, 1.0, .3], 4: ['#d8d5cc', .9, 1, .9], 2: ['#7c838c', .92, 4, 1.0, .3], 5: ['#4a4f55', .7], 6: ['#565c63', .7, 0, .1] } },
  phuot: { ten: 'Đồ đi phượt', mo: 'Áo khoác gió chống nước, giày cổ cao', gia: 420000, mau: { 1: ['#c65a1e', .55, 0, .7], 3: ['#c65a1e', .45, 0, .7, 0, .15], 4: ['#2b2f33', .84, 1, .8], 2: ['#39403a', .8, 3, .9, .1], 5: ['#26221e', .8], 6: ['#5e4630', .7, 5, .4] } },
  the_thao: { ten: 'Đồ thể thao', mo: 'Áo đấu của đội Phố Núi FC', gia: 260000, mau: { 1: ['#0f7a4a', .7, 1, .6], 3: ['#0f7a4a', .6, 1, .6], 4: ['#f0efe9', .8, 1, .6], 2: ['#f0f1f0', .75, 1, .7], 5: ['#f4f4f0', .6], 6: ['#1c1d20', .55, 5, .2] } },
  lich_su: { ten: 'Đồ lịch sự', mo: 'Sơ mi trắng, quần tây, giày da', gia: 650000, mau: { 1: ['#eceef0', .7, 3, .6], 3: ['#23303f', .72, 3, .5], 4: ['#f2f3f3', .7, 3, .6], 2: ['#1b1d22', .7, 3, .5], 5: ['#14100c', .5], 6: ['#2b1c12', .3, 5, .3, 0, .3] } },
  tho_cam: { ten: 'Áo thổ cẩm', mo: 'Sắc đỏ đen của Tây Nguyên', gia: 780000, mau: { 1: ['#7d1a1c', .88, 4, .9], 3: ['#7d1a1c', .88, 4, .9], 4: ['#17130f', .88, 4, .8], 2: ['#1b1714', .88, 4, .9], 5: ['#3b2c1f', .8], 6: ['#4b3522', .75, 5, .3] } },
  len_am: { ten: 'Áo len mùa lạnh', mo: 'Tối Pleiku mười mấy độ mặc vừa ấm', gia: 380000, mau: { 1: ['#a58a5b', .95, 4, 1.0], 3: ['#4c5a6b', .95, 4, 1.0], 4: ['#d9cfb8', .92, 4, .9], 2: ['#2d3440', .86, 2, .9, .3], 5: ['#d9d5cc', .6], 6: ['#6e5136', .7, 5, .3] } },
  quan: { ten: 'Đồng phục quán', mo: 'Áo nâu đất có thêu tên quán', gia: 0, mau: { 1: ['#4a2f1f', .82, 3, .6], 3: ['#4a2f1f', .82, 3, .6], 4: ['#efe6d2', .8, 3, .6], 2: ['#23252a', .82, 3, .7], 5: ['#e9e6df', .6], 6: ['#1e1f23', .6, 3, .2] } },
};
// mặc bộ id cho nhân vật m
export function dress(m, id) { const o = DOBO[id] || DOBO.mac_dinh, B = LOOK[m.id]; if (!B) return; const mau = {}; for (const i in B.mau) mau[i] = o.mau[i] || B.mau[i]; m.a.look({ mau }); m.bo = id; }
