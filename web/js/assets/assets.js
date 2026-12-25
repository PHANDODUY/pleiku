// Quản lý tài nguyên: manifest, tải bất đồng bộ theo độ ưu tiên, cache, đếm tham chiếu, giải phóng GPU, dự phòng khi lỗi.
// Một tệp hỏng không bao giờ làm dừng game: texture() trả về ảnh thay thế, model() trả về null để nơi gọi tự xử lý.
import * as T from '../../lib/three.module.min.js';
import { GLTFLoader } from '../../lib/gltf/GLTFLoader.js';
import { MeshoptDecoder } from '../../lib/gltf/meshopt_decoder.module.js';
import { KTX2Loader } from '../../lib/ktx2/KTX2Loader.js';

const ROOT = new URL('../../assets/', import.meta.url), GRACE = 20000, sleep = ms => new Promise(r => setTimeout(r, ms));

export class Assets {
  constructor(renderer) {
    this.r = renderer; this.man = { files: {} }; this.map = new Map(); this.queue = []; this.active = 0; this.max = 6; this.errors = []; this.got = 0; this.want = 0; this.onprogress = null;
    this.ktx = new KTX2Loader().setTranscoderPath(new URL('../../lib/ktx2/', import.meta.url).href).setWorkerLimit(Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1))); this.ktx.detectSupport(renderer);
    this.gltf = new GLTFLoader().setKTX2Loader(this.ktx).setMeshoptDecoder(MeshoptDecoder); this.aniso = renderer.capabilities.getMaxAnisotropy();
  }
  // Danh mục hỏng thì vẫn chạy: đường dẫn suy từ mã tài nguyên, chỉ thiếu thông tin dung lượng.
  async open() { try { this.man = JSON.parse(new TextDecoder().decode(await this.bytes('manifests/assets.json', null))); } catch (e) { this.fail('manifests/assets', e); } return this; }
  info(id) { return this.man.files[id] || null; }
  url(id, ext) { const f = this.info(id); return new URL(f ? f.url + (f.hash ? '?v=' + f.hash : '') : id + ext, ROOT).href; }
  // bản phát hành gom nhiều mô hình nhỏ vào một gói (tools/release.mjs): tải gói một lần rồi cắt phần cần dùng
  async part(id, ext, e) { const f = this.info(id); if (!f || f.off === undefined) return this.bytes(this.url(id, ext), e); const P = this.packs ||= {}, k = f.url, b = await (P[k] ||= this.bytes(this.url(id, ext), null).catch(x => { delete P[k]; throw x; })); if (e) { this.got += f.len; e.got += f.len; } return b.slice(f.off, f.off + f.len); }
  fail(id, e) { const m = String(e && e.message || e).slice(0, 200); this.errors.push({ id, error: m }); console.warn(`Tài nguyên lỗi, dùng bản thay thế: ${id} (${m})`); }

  // tải thô, có thử lại và báo số byte
  async bytes(url, entry) {
    let last; for (let k = 0; k < 3; k++) {
      if (k) await sleep(350 * k * k); const ac = new AbortController(); let tm = setTimeout(() => ac.abort(), 45000);
      try {
        const res = await fetch(new URL(url, ROOT), { signal: ac.signal }); if (!res.ok) { last = new Error('HTTP ' + res.status); if (res.status >= 400 && res.status < 500) break; continue; }
        const rd = res.body && res.body.getReader ? res.body.getReader() : null; if (!rd) return new Uint8Array(await res.arrayBuffer());
        const L = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; clearTimeout(tm); tm = setTimeout(() => ac.abort(), 45000); L.push(value); n += value.length; if (entry) { this.got += value.length; entry.got += value.length; this.onprogress && this.onprogress(this.got, this.want); } }
        const o = new Uint8Array(n); let i = 0; for (const c of L) { o.set(c, i); i += c.length; } return o;
      } catch (e) { last = ac.signal.aborted ? new Error('quá thời gian chờ') : e; } finally { clearTimeout(tm); if (last && entry) { this.got -= entry.got; entry.got = 0; } }
    } throw last;
  }
  // xếp hàng: số ưu tiên nhỏ được tải trước
  task(pri, fn) { return new Promise((ok, no) => { this.queue.push({ pri, fn, ok, no }); this.pump(); }); }
  pump() { while (this.active < this.max && this.queue.length) { let b = 0; for (let i = 1; i < this.queue.length; i++) if (this.queue[i].pri < this.queue[b].pri) b = i; const t = this.queue.splice(b, 1)[0]; this.active++; t.fn().then(t.ok, t.no).finally(() => { this.active--; this.pump(); }); } }

  entry(id, make) {
    let e = this.map.get(id); if (e) { e.refs++; clearTimeout(e.timer); return e; }
    e = { id, refs: 1, got: 0, size: 0, state: 'loading', obj: null, timer: 0 }; this.map.set(id, e); const f = this.info(id); if (f) this.want += f.bytes; e.promise = make(e); return e;
  }
  // id ví dụ 'textures/vegetation/leaf_a_512'. fb: hàm tạo ảnh thay thế
  texture(id, { aniso = 4, wrap = T.RepeatWrapping, pri = 5, fb } = {}) {
    return this.entry(id, async e => {
      try { const b = await this.task(pri, () => this.bytes(this.url(id, '.ktx2'), e)), t = await new Promise((ok, no) => this.ktx.parse(b.buffer, ok, no)); t.wrapS = t.wrapT = wrap; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = Math.min(aniso, this.aniso); t.needsUpdate = true; e.obj = t; e.state = 'ready'; e.size = t.mipmaps.reduce((s, m) => s + m.data.byteLength, 0); }
      catch (x) { this.fail(id, x); e.state = 'failed'; e.obj = fb ? fb() : flat([128, 128, 128, 255], (this.info(id) || {}).layers || 1); }
      if (!e.refs) this.free(e); return e.obj;
    }).promise;
  }
  // GLB -> { lods: [{ geo, scale, extras }], scene, extras }. Trả về null nếu không tải được.
  model(id, { pri = 6 } = {}) {
    return this.entry(id, async e => {
      try {
        const b = await this.task(pri, () => this.part(id, '.glb', e)), g = await this.gltf.parseAsync(b.buffer, new URL(id, ROOT).href.replace(/[^/]*$/, '')); g.scene.updateMatrixWorld(true);
        const L = []; g.scene.traverse(o => { if (o.isMesh) { const n = o.userData.lod ?? (/LOD(\d)/.exec(o.name) || /LOD(\d)/.exec(o.parent && o.parent.name || '') || [0, 0])[1]; (L[+n] ||= []).push(o); } }); e.obj = { id, scene: g.scene, extras: g.scene.userData, lods: L.filter(Boolean) }; e.state = 'ready'; e.size = geoBytes(g.scene);
      } catch (x) { this.fail(id, x); e.state = 'failed'; e.obj = null; }
      if (!e.refs) this.free(e); return e.obj;
    }).promise;
  }
  release(id) { const e = this.map.get(id); if (!e || e.refs <= 0) return; if (--e.refs === 0 && e.state !== 'loading') { clearTimeout(e.timer); e.timer = setTimeout(() => { if (!e.refs) this.free(e); }, GRACE); } }
  free(e) { if (this.map.get(e.id) !== e) return; this.map.delete(e.id); const o = e.obj; e.obj = null; if (!o) return; if (o.isTexture) o.dispose(); else if (o.scene) o.scene.traverse(m => { if (m.isMesh) { m.geometry.dispose(); for (const x of [].concat(m.material)) { for (const k in x) if (x[k] && x[k].isTexture) x[k].dispose(); x.dispose(); } } }); }
  stats() { let tex = 0, geo = 0, gpu = 0, load = 0; for (const e of this.map.values()) { if (e.state === 'loading') load++; else if (e.obj && e.obj.isTexture) tex++; else if (e.obj) geo++; gpu += e.size; } return { tex, geo, gpu, load, errors: this.errors.length, bytes: this.got }; }
}
export function flat(c, n = 1, srgb = false) { const d = new Uint8Array(4 * n); for (let i = 0; i < n; i++) d.set(c, i * 4); const t = new T.DataArrayTexture(d, 1, 1, n); if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; }
const geoBytes = s => { let n = 0; s.traverse(o => { if (o.isMesh) { for (const k in o.geometry.attributes) n += o.geometry.attributes[k].array.byteLength; if (o.geometry.index) n += o.geometry.index.array.byteLength; } }); return n; };

// Ảnh thay thế có hình tán lá, dùng khi ảnh thẻ lá hoặc ảnh cây nhìn xa không tải được
export function leafFallback(n, tree) { const S = 32, d = new Uint8Array(S * S * 4 * n); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let l = 0; l < n; l++) { const B = Array.from({ length: tree ? 26 : 30 }, () => [tree ? .5 + (r() - .5) * .7 : .1 + r() * .8, tree ? .42 + r() * .5 : .1 + r() * .8, .05 + r() * (tree ? .07 : .06)]); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = (x + .5) / S, v = (y + .5) / S, o = (l * S * S + y * S + x) * 4, on = B.some(b => Math.hypot(u - b[0], v - b[1]) < b[2]), tr = tree && Math.abs(u - .5) < .025 && v < .55; d.set(tr && !on ? [92, 74, 56, 255] : [70 + r() * 18, 88 + r() * 20, 40, on ? 255 : 0], o); } } const t = new T.DataArrayTexture(d, S, S, n); t.colorSpace = T.SRGBColorSpace; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }
