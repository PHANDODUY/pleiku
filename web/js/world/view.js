// Gộp các phần của thế giới lại: renderer, đường ống hình ảnh, vật liệu, địa hình, trời, bộ nạp ô.
import { T, G, NEAR, FAR, setQ, Q } from '../gfx/shader.js';
import { Env } from '../gfx/sky.js';
import { Shadows } from '../gfx/shadows.js';
import { Lamps } from '../gfx/lamps.js';
import { Post } from '../gfx/post.js';
import { loadMats } from '../gfx/mats.js';
import { Assets } from '../assets/assets.js';
import { GroundMap, gmMat, onGround } from '../gfx/groundmap.js';
import { SHADOW, load } from '../gfx/quality.js';
import { parseWorld } from './data.js';
import { buildTrims, buildDrive } from './roadnet.js';
import { buildTextures } from './textures.js';
import { wallMaterials, roadMaterial, loadFacades, L } from './materials.js';
import { Terrain } from './terrain.js';
import { farMap } from './farmap.js';
import { Props } from './props.js';
import { PropSet } from './batch.js';
import { Decals } from './decals.js';
import { Plants } from './plants.js';
import { Grass } from './grass.js';
import { lakes } from './water.js';
import { Stream } from './stream.js';
import { Monuments } from './monument.js';

export class View {
  constructor(cv, q) {
    this.q = q = q || load(); const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = false; this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new T.PerspectiveCamera(60, 1, NEAR, FAR); this.cam.rotation.order = 'YXZ'; this.post = new Post(r); this.sh = new Shadows(r); this.lamps = new Lamps(); this.assets = new Assets(r); this.errors = this.assets.errors; this.dyn = 1; this.n = 0; this.lampList = []; this.apply(q);
  }
  // áp dụng thiết lập đồ họa ngay, không cần tải lại
  apply(q) {
    this.q = q; const s = SHADOW[q.shadow]; this.sh.config(s ? { ...s } : { n: 0 }); setQ({ csm: s ? s.n : 0, hw: s ? s.hw : 1, taps: s ? s.taps : 0, noise: s && s.noise && q.aa === 'taa' ? 1 : 0, lamps: q.lamps, probes: q.gi ? 1 : 0, detail: q.tex >= 1024 ? 1 : 0, cloudShadow: q.shadow ? 1 : 0 }); if (this.grass) { this.grass.a2c(q.aa.startsWith('msaa')); this.grass.level(q.grass); this.grass.load(q.tex, q.aniso); } if (this.trees) { this.trees.q = q.veg; this.trees.a2c(q.aa.startsWith('msaa')); this.trees.load(q.tex, q.aniso); if (this.stream) this.stream.dirty = true; } if (this.stream) this.stream.r0 = q.geo; if (this.mon) this.mon.set(q); if (this.decals) this.decals.load(q.tex, q.aniso); if (this.pset) { this.pset.k = q.veg; this.pset.a2c(q.aa.startsWith('msaa')); this.pset.load(q.tex, q.aniso); } if (this.env) { this.env.quality(q); loadMats(this.assets, q.tex, q.aniso); loadFacades(this.assets, q.tex, q.aniso); } this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, this.q.dprMax), ow = Math.round(w * d), oh = Math.round(h * d), k = this.q.scale * this.dyn, r = this.r; r.setPixelRatio(d); r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.post.config(this.q, Math.max(64, Math.round(ow * k)), Math.max(64, Math.round(oh * k)), ow, oh); }
  // Phần nào hỏng thì bỏ phần đó, các phần khác vẫn chạy. Chỉ dữ liệu bản đồ là bắt buộc.
  async guard(name, fn, alt = null) { try { return await fn(); } catch (e) { this.assets.fail('hệ thống/' + name, e); return alt; } }
  async load(url, prog) {
    const as = this.assets, open = as.open(); as.onprogress = g => prog(g, 'map'); const raw = await as.bytes(new URL(url, location.href).href, { got: 0 }); prog(0, 'parse'); const W = this.W = await parseWorld(raw); buildTrims(W); buildDrive(W); prog(.2, 'build'); await open; as.onprogress = (g, w) => prog(Math.min(1, g / Math.max(1, w)), 'asset');
    this.trees = new Plants(this.scene, as); this.trees.q = this.q.veg; this.trees.a2c(this.q.aa.startsWith('msaa')); const wait = Promise.all([loadMats(as, this.q.tex, this.q.aniso), this.trees.load(this.q.tex, this.q.aniso), loadFacades(as, this.q.tex, this.q.aniso)]);
    const tx = this.tx = await buildTextures(true, k => prog(.2 + k * .5, 'build')); this.terrain = new Terrain(W, tx, farMap(W, true)); this.scene.add(this.terrain.mesh); prog(.78, 'build'); await wait; this.gmap = new GroundMap(this.r, (x, z) => W.H(x, z)); this.grass = await this.guard('cỏ', () => new Grass(this.scene, this.terrain, tx, as)); if (this.grass) { this.grass.a2c(this.q.aa.startsWith('msaa')); this.grass.level(this.q.grass); await this.grass.load(this.q.tex, this.q.aniso); }
    this.env = new Env(this.scene, this.r, tx.noise); this.env.quality(this.q); this.mats = wallMaterials(tx); this.road = roadMaterial(tx, this.terrain.nrm); this.props = new Props(this.scene, this.mats, W); this.pset = await this.guard('đạo cụ', () => new PropSet(this.scene, as, tx)); if (this.pset) { this.pset.k = this.q.veg; this.pset.a2c(this.q.aa.startsWith('msaa')); this.pset.load(this.q.tex, this.q.aniso); } this.decals = await this.guard('lớp dán', () => new Decals(this.scene, as, this.terrain)); if (this.decals) this.decals.load(this.q.tex, this.q.aniso); this.lakes = await this.guard('hồ', () => lakes(W, tx, this.terrain)); if (this.lakes) this.scene.add(this.lakes); prog(.92, 'build');
    this.mon = await this.guard('địa danh', () => { const m = new Monuments(this.scene, as, tx); m.set(this.q); return m; });
    this.stream = new Stream(this.scene, W, raw, this.mats, this.road, this.props, this.trees, { pset: this.pset, decals: this.decals, near: 300 * this.q.view, far: 1100 * this.q.view, geo: this.q.geo }); return W;
  }
  // đèn thêm lúc chơi (lửa trại, đèn sân khấu): 12 số như trong lamps.js; trả về hàm tắt đèn
  lamp(L) { (this.den ||= []).push(L); this.lampV = null; return () => { this.den = this.den.filter(q => q !== L); this.lampV = null; }; }
  frame(dt) {
    const c = this.cam, e = this.env, r = this.r; c.updateMatrixWorld(); this.n++; G.uTime.value = (G.uTime.value + dt) % 3600; L.uSig.value = (G.uTime.value / 48) % 1; e.fogY = this.W.H(c.position.x, c.position.z) + 1; e.tick(dt, this.focus || c.position); L.uLit.value.set(e.lit[0], e.lit[1], e.lit[2], 0);
    this.terrain.update(c); this.stream.update(c.position); if (this.mon) { this.mon.update(c); if (this.mon.dirty) { this.mon.dirty = false; this.gmap.dirty = 1; } } this.trees.update(c, dt); if (this.pset) this.pset.update(c); if (e.lamp > .01 && (this.lampV !== this.props.version || this.lamps.at.distanceTo(c.position) > 10)) { this.lampV = this.props.version; this.lamps.rebuild(c.position, this.den && this.den.length ? [...this.props.lights(), ...this.den.flat()] : this.props.lights()); }
    if (this.stream.put_ !== this.putN) { this.putN = this.stream.put_; this.gmap.dirty = 1; } this.gmap.update(this.scene, c, this.q.gi, this.cut); if (this.grass) this.grass.update(c); this.sh.update(this.scene, c, e.key, this.n, this.cut); e.csmN = this.sh.n; e.render(dt); this.post.render(this.scene, c, e, dt); this.cut = false;
  }
}
export { T, G, L };
