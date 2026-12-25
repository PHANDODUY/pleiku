// node tests/bill.mjs
import assert from 'node:assert/strict';
import { State, NV } from '../web/js/game/state.js';
import { order, total, settle, shares } from '../web/js/game/story/bill.js';

const data = new Map();
globalThis.localStorage = { getItem:k=>data.get(k), setItem:(k,s)=>data.set(k,s) };
let n=0;
for (const i of [0,1,2]) for (const payer of [0,null,2,1]) {
  const S = new State().new(), drinks=order(i), sum=total(drinks);
  assert.equal(sum,[61000,63000,48000][i]);
  const visit={drinks}, wallet=()=>NV.map(k=>S.who(k).vi);
  S.d.truyen.cur={id:'m02',buoc:2,v:{cafe:visit}};
  const before=wallet(), due=shares(sum,payer,before);
  assert.equal(due.reduce((a,b)=>a+b),sum);
  if (payer===null) assert(due.every(x=>x===sum/4));
  else assert.equal(due[payer],sum);
  const receipt=settle(S,visit,due);
  assert.equal(receipt.debt,0);
  assert.equal(settle(S,visit,due),receipt);
  assert.deepEqual(wallet(),before.map((x,i)=>x-due[i]));
  const loaded=new State();
  assert(loaded.load());
  assert.deepEqual(settle(loaded,loaded.d.truyen.cur.v.cafe,due),receipt);
  assert.deepEqual(NV.map(k=>loaded.who(k).vi),wallet());
  n++;
}
assert.deepEqual(shares(61000,0,[1000,50000,50000,50000]),[1000,20000,20000,20000]);
assert.deepEqual(shares(61000,0,[0,0,0,0]),[0,0,0,0]);
const S=new State().new(), v={drinks:order(0)};
S.who('rom').vi=0;
const wallet=S.who('tienno').vi;
assert.equal(settle(S,v,[60000,0,0,1000]),null);
assert.equal(S.who('tienno').vi,wallet);
assert(!v.receipt);
console.log('ĐẠT',n,'hóa đơn, ví thiếu, chạm đúp, lưu và nạp lại');
