// Nạp và dỡ các ô bản đồ quanh camera (tương đương World Partition). Worker dựng hình, luồng chính chỉ đưa lên GPU.
import { T, castShadow } from '../gfx/shader.js';
import { wireMaterial, wireGeo } from './wires.js';
import { gmMat, onGround } from '../gfx/groundmap.js';
// phần ghi vào ảnh nhìn từ trên: đường (R) và nhà (G)
const GR = gmMat({ vPars: 'attribute vec4 aR,aE; varying vec4 vR,vE;', vBegin: 'vR=aR; vE=aE;', fPars: 'varying vec4 vR,vE;', body: 'int k=int(vE.z+.5); o.r=k==5?0.:k==6?.75*smoothstep(1.05,.8,abs(vR.x)/vR.z)*(1.-.6*smoothstep(.35,.1,abs(vR.x))):1.;' }), GB = gmMat({ body: 'o.g=1.;' });
import { toGeo } from './props.js';
import { Gen } from './gen.js';
import { buildLandmark, LANDMARK_LIST } from './landmarks.js';
import { SITE_LIST } from './sites.js';
import { wallCast, L } from './materials.js';

const SUB = 64, EDGE = 22;   // cạnh ô con chứa nhà chi tiết (m); phần nhà có thể nhô ra ngoài ô con

export class Stream {
  constructor(scene, W, raw, mats, road, props, trees, opt = {}) {
    Object.assign(this, { scene, W, mats, road, props, trees }); this.map = new Map(); this.wait = new Map(); this.id = 0; this.rn = opt.near || 300; this.rf = opt.far || 1200; this.dirty = true; this.last = new T.Vector3(1e9, 0, 0); this.lastN = new T.Vector3(1e9, 0, 0); this.group = new T.Group(); scene.add(this.group); this.lm = new Map(); this.sub = new Map(); this.r0 = opt.geo ?? 60; this.pset = opt.pset; this.decals = opt.decals; this.cast = wallCast();
    this.wire = wireMaterial(); this.inbox = []; this.max = 3; this.ready = false;
    try { this.wk = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); this.wk.onmessage = e => { const m = e.data; if (m.ready) { this.ready = true; return; } if (m.err) console.error('Worker:', m.err); this.inbox.push(m); }; this.wk.onerror = e => { console.warn('Không chạy được Worker, dựng trên luồng chính', e.message || ''); this.fallback(); }; const c = raw.slice(); this.wk.postMessage({ init: c.buffer }, [c.buffer]); } catch (e) { this.fallback(); }
  }
  fallback() { if (this.gen) return; this.wk = null; this.gen = new Gen(this.W); this.ready = true; const w = [...this.wait.values()]; this.wait.clear(); this.max = 1; for (const q of w) this.ask(q); }
  ask(q) { const id = ++this.id; this.wait.set(id, q); if (this.wk) this.wk.postMessage({ ...q, id }); else setTimeout(() => { try { this.inbox.push({ id, ...(q.lm ? { lm: q.lm, ...buildLandmark(this.W, q.lm) } : q.sub ? this.gen.detail(q.c, q.i, q.j) : this.gen.chunk(q.c, q.near)) }); } catch (e) { console.error(e); this.inbox.push({ id, err: 1 }); } }, 0); }
  want(cam) { // các ô cần có, gần trước
    const W = this.W, C = W.chunk, r = this.rf + 160, L = [], i0 = Math.max(0, Math.floor((cam.x - r - W.x0) / C)), i1 = Math.min(W.nx - 1, Math.floor((cam.x + r - W.x0) / C)), j0 = Math.max(0, Math.floor((cam.z - r - W.z0) / C)), j1 = Math.min(W.nz - 1, Math.floor((cam.z + r - W.z0) / C));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = W.x0 + i * C, z = W.z0 + j * C, dx = Math.max(x - cam.x, 0, cam.x - x - C), dz = Math.max(z - cam.z, 0, cam.z - z - C), h = Math.max(0, cam.y - this.gy - 40), d = Math.sqrt(dx * dx + dz * dz + h * h); if (d < r) L.push([d, j * W.nx + i]); } return L.sort((a, b) => a[0] - b[0]);
  }
  update(cam) {
    if (!this.ready) return; this.gy = this.W.H(cam.x, cam.z); let up = 0; while (this.inbox.length && up < 2) { const m = this.inbox.shift(), q = this.wait.get(m.id); this.wait.delete(m.id); if (q && !m.err) { if (q.sub) m.sub = q.sub; this.put(m); up += m.near || m.lm || m.sub ? 2 : 1; } }
    const list = this.want(cam), seen = new Set(), pend = new Set([...this.wait.values()].map(q => q.lm ? 'L' + q.lm : q.sub ? q.sub : q.c)); this.detail(cam, pend); for (const [d, c] of list) { const h = this.map.get(c), near = d < this.rn || (h && h.near && d < this.rn + 70); if (d < this.rf || h) seen.add(c); if ((!h || h.near !== near) && d < this.rf && this.wait.size < this.max && !pend.has(c)) { this.ask({ c, near }); pend.add(c); } }
    for (const [c, h] of this.map) if (!seen.has(c)) { this.drop(h); this.map.delete(c); this.dirty = true; }
    for (const l of this.lms ||= [...LANDMARK_LIST, ...SITE_LIST]) { const d = Math.hypot(l.x - cam.x, l.z - cam.z), h = this.lm.get(l.id); if (!h && d < l.range && this.wait.size < this.max + 1 && !pend.has('L' + l.id)) this.ask({ lm: l.id }); else if (h && d > l.range + 300) { this.drop(h); this.lm.delete(l.id); this.dirty = true; } }
    const mv = this.last.distanceTo(cam), A = this.dirty || mv > 45, vals = () => [...this.map.values(), ...this.lm.values(), ...this.sub.values()]; if (A) { this.last.copy(cam); this.dirty = false; const v = vals(); this.trees.refill(v, cam); this.props.refill(v, cam); if (this.pset) this.pset.gather(v, cam); if (this.decals) this.decals.refill(v, cam); }
  }
  // Nhà chi tiết: tải từng ô con 64 m quanh người chơi. Vùng hiện chi tiết (uR0) chỉ mở rộng tới chỗ đã tải xong nên không bao giờ thấy nhà biến mất.
  detail(cam, pend) {
    const W = this.W, h = Math.max(0, cam.y - this.gy - 12), R = h < this.r0 ? Math.sqrt(this.r0 * this.r0 - h * h) : 0, n = W.chunk / SUB, far = R + EDGE + 6, i0 = Math.floor((cam.x - far - W.x0) / SUB), i1 = Math.floor((cam.x + far - W.x0) / SUB), j0 = Math.floor((cam.z - far - W.z0) / SUB), j1 = Math.floor((cam.z + far - W.z0) / SUB), need = []; let ok = R;
    if (R > 1) for (let j = Math.max(0, j0); j <= Math.min(W.nz * n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(W.nx * n - 1, i1); i++) { const x = W.x0 + i * SUB, z = W.z0 + j * SUB, d = Math.hypot(Math.max(x - cam.x, 0, cam.x - x - SUB), Math.max(z - cam.z, 0, cam.z - z - SUB)); if (d < far) need.push([d, i, j]); }
    need.sort((a, b) => a[0] - b[0]); const keep = new Set(); for (const [d, i, j] of need) { const key = 's' + i + ',' + j; keep.add(key); if (this.sub.has(key)) continue; ok = Math.min(ok, Math.max(0, d - EDGE)); if (this.wait.size < this.max && !pend.has(key)) { this.ask({ sub: key, c: (j / n | 0) * W.nx + (i / n | 0), i: i % n, j: j % n }); pend.add(key); } }
    for (const [k, v] of this.sub) if (!keep.has(k) && Math.hypot(v.cx - cam.x, v.cz - cam.z) > far + SUB) { this.drop(v); this.sub.delete(k); this.dirty = true; } const u = L.uR0; u.value = ok < u.value || this.snap ? ok : Math.min(ok, u.value + 2.5); this.want0 = R; L.uEye.value.set(cam.x, cam.z);
  }
  get full() { return !this.busy && Math.abs(L.uR0.value - this.want0) < .01; }
  get busy() { return this.wait.size + this.inbox.length; }
  get progress() { return this.map.size; }
  put(m) {
    const W = this.W; if (m.lm) { this.put_ = (this.put_ || 0) + 1; const g = onGround(new T.Mesh(toGeo(m.wall), this.mats), [GB, GB]); g.position.set(m.x, 0, m.z); castShadow(g); g.matrixAutoUpdate = false; g.updateMatrix(); this.group.add(g); this.lm.set(m.lm, { objs: [g], props: m.props, trees: m.trees, cx: m.x, cz: m.z, solids: m.solids, lights: m.lights }); this.dirty = true; this.onLandmark && this.onLandmark(m.lm, m); return; }
    if (m.sub) { const ox = W.x0 + (m.c % W.nx) * W.chunk, oz = W.z0 + (m.c / W.nx | 0) * W.chunk, h = { objs: [], props: m.props, sub: 1, cx: ox + (m.i + .5) * SUB, cz: oz + (m.j + .5) * SUB }; if (m.wall.i.length) { const g = new T.Mesh(toGeo(m.wall), this.mats); g.position.set(ox, 0, oz); castShadow(g, this.cast); g.matrixAutoUpdate = false; g.updateMatrix(); this.group.add(g); h.objs.push(g); } this.sub.set(m.sub, h); this.dirty = true; return; }
    const ox = W.x0 + (m.c % W.nx) * W.chunk, oz = W.z0 + (m.c / W.nx | 0) * W.chunk, objs = [], old = this.map.get(m.c); const add = (o, cast) => { o.position.set(ox, 0, oz); o.matrixAutoUpdate = false; o.updateMatrix(); if (cast) castShadow(o, this.cast); this.group.add(o); objs.push(o); };
    this.put_ = (this.put_ || 0) + 1; if (m.wall.i.length) add(onGround(new T.Mesh(toGeo(m.wall), this.mats), [GB, GB]), m.near); if (m.road.i.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(m.road.p, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(m.road.p.length / 3 * 4), 4, true)); g.setAttribute('aR', new T.BufferAttribute(m.road.r, 4)); g.setAttribute('aE', new T.BufferAttribute(m.road.e, 4)); g.setIndex(new T.BufferAttribute(m.road.i, 1)); add(onGround(new T.Mesh(g, this.road), GR), false); }
    if (m.wires && m.wires.length) { const o = new T.Mesh(wireGeo(m.wires), this.wire); o.renderOrder = 80; add(o, false); }
    this.map.set(m.c, { c: m.c, near: m.near, objs, props: m.props, trees: m.trees, cx: ox + 128, cz: oz + 128 }); if (old) this.drop(old); this.dirty = true;
  }
  drop(h) { for (const o of h.objs) { this.group.remove(o); o.geometry.dispose(); } }
}
