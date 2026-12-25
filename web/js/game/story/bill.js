// Giá, chỉ số lấy từ cùng danh mục với túi đồ. Tiền tính theo đồng, không làm tròn theo nghìn.
import { ITEMS } from '../items.js';
import { NV } from '../state.js';

export const MENU = ['ca_phe_den', 'ca_phe', 'tra_da'];
export const order = i => [MENU[i], 'ca_phe_den', 'tra_da', 'ca_phe'];
export const total = drinks => drinks.reduce((n, id) => n + ITEMS[id].gia, 0);

export function shares(sum, who, cash) {
  const due = [0, 0, 0, 0];
  if (who != null && cash[who] >= sum) { due[who] = sum; return due; }
  // Chia lại phần còn thiếu giữa những người vẫn còn tiền.
  let left = sum;
  while (left) {
    const count = due.filter((n, i) => cash[i] > n).length;
    if (!count) break;
    const part = Math.ceil(left / count);
    for (let i = 0; i < due.length; i++) {
      const add = Math.min(left, part, Math.max(0, cash[i] - due[i]));
      due[i] += add;
      left -= add;
    }
  }
  return due;
}

export function settle(S, visit, due) {
  if (visit.receipt) return visit.receipt;
  const sum = total(visit.drinks);
  const paid = due.reduce((n, x) => n + x, 0);
  if (due.length !== NV.length || paid !== Math.min(sum, NV.reduce((s,k)=>s+S.who(k).vi,0)) ||
      due.some((n,i) => !Number.isSafeInteger(n) || n < 0 || n > S.who(NV[i]).vi)) return null;
  // Không có await giữa kiểm tra, ghi biên lai và cập nhật ví.
  const receipt = visit.receipt = { due:[...due], sum, debt:sum-paid };
  due.forEach((n,i) => { if (n) S.money(NV[i], -n, 'Cà phê U-ories 2'); });
  S.d.truyen.chon['m02.hoadon'] = receipt;
  S.stat1('caphe', 1);
  S.save();
  return receipt;
}
