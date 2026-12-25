// Đường tới U-ories 2. Giữ nguyên vị trí xe của người chơi sau khi đã đỗ.
import { noi, goc, NG, dauXe } from './kit.js';

export const ban = NG.slice(1);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const near = (a, r) => a.on === 'xe' && dist(a.cur.b, r) < 5 && a.cur.b.speed < .3;
export const parking = m => m.roadside(...noi('quan_uories2').W(0, 9.5), undefined, 1.5);

export function avoidGroup(m, x, z) {
  const t = m.a.traffic;
  if (!t) return;
  const circle = t.group = { x, z };
  m.clean.push(() => { if (t.group === circle) t.group = null; });
}

// Cắt từ cổng vào chỗ hẹn. Không đưa xe lên phần sân cấm xe.
export async function hello(m, f, c) {
  const a = m.a, v = m.car('ab_duyno'), b = v.b;
  const s = Math.sin(b.yaw), h = Math.cos(b.yaw), y = b.y - v.S.h0;
  const at = (u, z, dy) => [b.x + u * h + z * s, y + dy, b.z - u * s + z * h];
  f.hold = 1;
  if (dist(b, { x:c[0], z:c[1] }) < 140 && !v.rider) {
    a.friends.board('duyno', v, -1, true);
    v.open.chong = 0;
    v.pose(0);
    f.shot(goc(at(3.5, 1.75, 1.35), at(.3, 0, .95), 42));
    a.friends.leave('duyno');
    await m.guard(f.wait(1.22));
    // Để Transfer kết thúc cả khi người chơi chạm Bỏ qua ngay khung đầu.
    await m.until(() => !a.trs.some(t => t.m.id === 'duyno'));
    const d = m.man('duyno');
    d.w.look = -.95;
    m.act('duyno', 'vay_tay', { look: -.85 });
    await m.say('duyno', 'Ê, ở bên này!');
    m.halt('duyno', 1);
  }
  const elapsed = m.chosen('m01.den');
  return elapsed == null ? 'Tới đủ chưa? Để tao đếm coi.' :
    elapsed > 110 ? 'Năm phút của mày dài ghê. Tao coi giờ ba lần rồi.' :
    elapsed > 55 ? 'Vừa kịp. Thêm chút nữa là tao gọi món luôn rồi.' :
    'Ủa, nay Tienno tới sớm? Rom, chụp lại làm bằng chứng!';
}

function warm(m) {
  const V = m.a.V, s = V.stream, lm = 'quan_uories2';
  if (!s.lm.has(lm) && ![...s.wait.values()].some(q => q.lm === lm)) s.ask({ lm });
  if (!m.host) m.host = Promise.all([
    V.assets.model('characters/npc_co_hang', { pri: 2 }),
    V.assets.texture('textures/characters/npc_a_512', { pri: 3 })
  ]).catch(() => null);
}

export async function driveToCafe(m) {
  const a = m.a, r = parking(m), friends = a.friends, own = m.car('ab_tienno');
  m.follow(ban);
  friends.manualInvite = true;
  const clear = () => { friends.manualInvite = false; };
  m.clean.push(clear);
  for (const v of a.cars) if (v === own || v.uid === 'suv_duccong') v.lock = 0;
  let parked = null, warmup = false, phase = '', driving = false;
  const c = m.cho = { k:'di', ...r, r:5, o:{ veh:1, stop:1, park:1 } };
  function park() {
    if (m.dead || m.cho !== c || parked || !near(a, r) || a.busy()) return;
    const v = a.cur, b = v.b;
    b.ignite(0);
    if (v.S.kind === 'car') b.shift('P');
    else v.stand = 1;
    // Giữ nguyên hướng và vị trí người chơi chọn, kể cả khi đến từ chiều ngược lại.
    a.use();
    if (a.tr) parked = v;
  }
  const off = a.ctl.from((p, L, v) => {
    if (!v || parked || m.cho !== c) return;
    if (near(a, r)) {
      L.push({ ic:'khoa', ten:v.S.kind === 'car' ? 'Đỗ xe · P' : 'Gạt chống, đỗ xe', uu:12, fn:park });
    } else if (v.b.speed < .8) {
      const n = v.S.ghe.filter((_, i) => !v.pax[i] && !v.hold?.[i]).length;
      if (n) L.push({ ic:'moiban', ten:'Mời bạn', phu:n + ' chỗ trống', uu:10, fn:() => friends.invite(v) });
      if (!v.b.on && !v.b.crank) L.push({ ic:'dongco', ten:'Nổ máy', uu:11, fn:() => a.ctl.engine(1) });
    }
  });
  m.clean.push(off);
  try {
    await m.until(() => {
      // Nút Xuống xe của HUD cũng là xác nhận nếu đã dừng trong vùng đỗ.
      if (!parked && a.tr && !a.tr.e && a.tr.seat < 0 && dist(a.tr.v.b,r)<5) parked=a.tr.v;
      if (parked) return a.on === 'bo' && !a.tr;
      const car = a.on === 'xe', p = a.gps.pos(), d = dist(p, r);
      if (car && d < 170 && !warmup) { warm(m); warmup = true; }
      if (car && a.cur.b.speed > 2 && !driving) {
        driving = true;
        a.talk.sub('rom', 'Đứa nào đi riêng cứ tới U-ories 2 nha. Bàn cũ ngoài hiên!');
      }
      const boarding = car && a.cur.S.ghe.some((_,i) => a.cur.hold?.[i]);
      const k = car ? boarding ? 'wait' : d < 5 ? 'park' : d < 32 ? 'brake' : driving ? 'drive' : 'start' : 'walk';
      if (phase !== k && a.on !== 'chuyen') {
        phase = k;
        const dest = car ? r : a.cur && driving ? a.cur.b : own.b;
        m.goal({wait:'Chờ bạn lên xe rồi mới nhấn ga', walk:'Lấy xe máy hoặc ô tô của Duccong', start:'Mời bạn nếu muốn, nổ máy rồi đi', drive:'Tự lái đến U-ories 2', brake:'Nhả ga, phanh bên lề đường', park:'Dừng hẳn rồi chạm đỗ xe'}[k]);
        a.marker.show(dest.x, m.ground(dest.x, dest.z), dest.z, car ? 2.3 : 1);
        a.gps.set(dest.x, dest.z, car ? 'Chỗ đỗ U-ories 2' : 'Lấy xe', 1);
        a.hud.kA = null;
      }
      return false;
    });
  } finally { off(); clear(); a.marker.hide(); a.gps.set(null); a.hud.kA = null; m.cho = null; }
  const b = parked.b;
  m.v.park = [parked.uid, b.x, b.z, b.yaw];
  m.S.d.truyen.chon['m02.xe'] = m.v.park;
  a.gps.set(...noi('quan_uories2').W(0, 6.1), 'Cửa U-ories 2', 1);
}

export function resumeCafe(m, next = false) {
  const P = noi('quan_uories2'), r = parking(m);
  const spot = next ? m.chosen('m02.xe') : m.v.park;
  const [id, x, z, yaw] = spot || ['ab_tienno', r.x, r.z, r.yaw];
  dauXe(m, ...P.W(0, 10), r.yaw, ['ab_duyno','ab_rom','suv_duccong'].filter(u => u !== id));
  m.parkAt(id, x, z, yaw);
  m.time(next ? 8.4 : 7.6);
  m.put('tienno', ...P.W(1.2, 7), P.yaw(Math.PI));
  ban.forEach((k,i) => m.put(k, ...P.W(-1.6 + i * 1.25, 6.8), P.yaw(Math.PI)));
}

export async function enterCafe(m) {
  const a = m.a, P = noi('quan_uories2'), stream = a.V.stream;
  warm(m);
  await m.go(...P.W(0, 6.1), { foot:1, r:2.25, text:'Đi bộ tới cửa U-ories 2', ten:'Cửa U-ories 2' });
  let t = 0, elapsed = 0;
  const ready = await m.until(dt => {
    if (stream.lm.has(P.id)) return 'ok';
    if ((elapsed += dt) > 18) return 'timeout';
    if ((t -= dt) <= 0) { t = .35; stream.update(a.me.w.p); warm(m); }
    return false;
  });
  if (ready !== 'ok') m.fail('Chưa tải được bàn ghế U-ories 2. Thử lại ở cửa quán nhé.');
  const here = k => {
    const o = m.man(k);
    return !o.veh && !o.fr.up && !a.trs.some(q => q.m === o) && dist(o.w.p,P) < 13;
  };
  if (!ban.every(here)) {
    let wait = 0;
    await m.until(dt => ban.every(here) || (wait += dt) > 4);
    if (!ban.every(here)) {
      await m.use(...P.W(0,6.1), { r:3, ten:'Gọi cả nhóm', text:'Gọi bạn còn kẹt đường tới cửa quán', ic:'dienthoai' });
      await m.until(() => !a.trs.length);
      const lost = ban.filter(k => !here(k));
      const cars = lost.map(k => a.friends.own(m.man(k))?.uid).filter(u => u && u !== m.v.park?.[0]);
      dauXe(m, ...P.W(0,10), parking(m).yaw, cars);
      lost.forEach((k,i) => {
        const o = m.man(k), u = o.fr.up;
        if (u) { u.v.hold[u.seat] = 0; o.fr.up = null; }
        m.put(k, ...P.W(-2.2 + i * 1.25, 8), P.yaw(Math.PI));
      });
    }
  }
  m.follow(ban, 0);
}
