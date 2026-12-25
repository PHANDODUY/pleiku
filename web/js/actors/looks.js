// Vẻ ngoài từng nhân vật. mau: mã vật liệu (skin.js) -> [màu, độ nhám, kiểu vải, cỡ nhăn, bạc màu, độ bóng]. Kiểu vải: 0 trơn, 1 thun, 2 jean, 3 kaki, 4 nỉ, 5 da.
// lop: lớp trong mảng ảnh da skin_a, theo thứ tự LAYER ở tools/characters/build.py.
const DEN = ['#120d0b', .4];
export const LOOK = {
  tienno: { ten: 'Tienno', vai: 'The Leader', cao: 1.73, lop: 0, mauDaiDien: '#e5484d', mau: { 1: ['#16171b', .82, 1, .8], 2: ['#4a493d', .86, 3, .9, .2], 5: ['#dcd9d2', .62], 6: ['#1e1f23', .62, 3, .2], 7: DEN, 11: ['#0b0b0d', .28, 0, 0, 0, .4], 12: ['#0d0d0f', .55, 5, 0], 13: ['#e9e6df', .7], 14: ['#7d1418', .2] } },
  duyno: { ten: 'Duyno', vai: 'The Speedster', cao: 1.71, lop: 1, mauDaiDien: '#3b82f6', mau: { 3: ['#17418f', .42, 0, .8, 0, .2], 4: ['#d9a3ad', .82, 3, .7], 2: ['#2c3d57', .84, 2, .9, .55], 5: ['#e8e6e1', .6], 6: ['#dfe2e6', .55, 5, .2], 7: DEN, 11: ['#08080a', .22, 0, 0, 0, 0], 12: ['#15161a', .5, 5, 0], 13: ['#c9ccd1', .3, 0, 0], 14: ['#15398a', .2] } },
  duccong: { ten: 'Duccong', vai: 'The Strategist', cao: 1.80, lop: 2, mauDaiDien: '#22a06b', mau: { 3: ['#3b5476', .84, 2, .8, .7], 4: ['#e6e5e0', .80, 3, .8], 2: ['#1c212b', .86, 2, .8, .25], 5: ['#efede7', .6], 6: ['#e4e1d9', .6, 5, .2], 7: DEN, 11: ['#8d8f93', .25, 0, 0, 0, 1], 12: ['#2a2420', .55, 5, 0], 13: ['#b98d55', .35, 0, 0], 14: ['#e9e9e6', .2] } },
  rom: { ten: 'Rom', vai: 'The Explorer', cao: 1.69, lop: 3, mauDaiDien: '#eab308', mau: { 1: ['#cdb896', .84, 1, .8], 3: ['#4d5338', .80, 3, 1.0, .2], 2: ['#6d6047', .86, 3, .9, .2], 5: ['#2a2622', .8], 6: ['#6a4a2e', .7, 5, .4], 7: DEN, 11: ['#74777a', .35, 0, 0, 0, 0], 12: ['#5b3c22', .6, 5, 0], 13: ['#2b2b29', .5], 14: ['#c99a14', .2], 15: ['#b5801b', .82, 3, .6] } },
};
