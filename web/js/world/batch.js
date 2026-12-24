// Vẽ gộp đạo cụ: mọi loại đồ vật cùng nhóm ảnh nằm trong một BatchedMesh, một lệnh vẽ cho tất cả (multi-draw).
// Mỗi vật tự chọn một trong ba mức chi tiết theo khoảng cách; vật ngoài khung nhìn bị loại trước khi vẽ, tính riêng cho từng tầng bóng.
import { T, standard, caster, castShadow } from '../gfx/shader.js';
import { propMaterial } from './materials.js';
import { VNPROPS } from './vnlist.js';
import { flat } from '../assets/assets.js';
import { PROPS, LAYERS } from './proplist.js';

const ALL = [...PROPS, ...VNPROPS]; export const PROP = Object.fromEntries(ALL.map(p => [p.id, p]));
// nhóm: thư mục GLB, số vật tối đa, ngưỡng đổi mức chi tiết (tính theo bội số bán kính của vật)
const GROUPS = { street: { dir: 'props', cap: 1600, t: [9, 28] }, nature: { dir: 'nature', cap: 2200, t: [9, 28] }, vn: { dir: 'vietnam', cap: 1100, t: [6.5, 24] } };
const NEAR = { pole: .55, poleT: .6, lamp: .5, lamp2: .5, signal: .6 };   // vật cao mà mảnh thì đổi mức sớm hơn
const _m = new T.Matrix4(), _f = new T.Frustum(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _e = new T.Euler();

const mat = (g, u) => { const N = LAYERS[g].length, key = 'prop_' + g; return {
  key, uniforms: { ...u, uPL: { value: LAYERS[g].map(l => new T.Vector4(l[0], l[1], l[2], 0)) } }, vPars: `attribute vec4 _aux; flat varying int vL; varying vec2 vU; varying vec3 vX; flat varying vec4 vS;`,
  vBegin: `vL=int(_aux.x*255.+.5); vU=uv*exp2(floor(_aux.z*255.+.5)); vX=vec3(_aux.y,_aux.w,0.); vec4 bc_=vec4(1.,1.,1.,.5);
#ifdef USE_BATCHING
{ int i_=int(getIndirectIndex(gl_DrawID)), z_=textureSize(batchingColorTexture,0).x; bc_=texelFetch(batchingColorTexture,ivec2(i_%z_,i_/z_),0); }
#endif
vS=bc_; if(_aux.w>.4){ vec3 o_=(batchingMatrix*vec4(transformed,1.)).xyz; float k_=length(batchingMatrix[0].xyz), a_=_aux.w*40.; transformed+=vec3(sin(uTime*2.3+a_+o_.x),.4*sin(uTime*3.1+a_),cos(uTime*2.1+a_+o_.z))*.006*uWind*max(position.y,0.)*2./max(k_,.05)*min(k_,1.); }`,
  fPars: `uniform highp sampler2DArray uPA; uniform mediump sampler2DArray uPN; uniform vec4 uPL[${N}]; uniform sampler2D uNoise; flat varying int vL; varying vec2 vU; varying vec3 vX; flat varying vec4 vS;`,
  fSurf: `vec4 L=uPL[vL], t=texture(uPA,vec3(vU,float(vL)),L.z>.5?-.6:0.); if(L.z>.5){ float a=t.a;
#ifdef PLK_A2C
a=clamp((a-.42)/max(fwidth(a),.05)+.5,0.,1.); if(a<.04) discard; diffuseColor.a=a;
#else
if(a<.42) discard;
#endif
}
vec3 c=t.rgb; float ro=L.z>.5?L.x:t.a, me=smoothstep(.25,.75,L.y), lm=dot(c,vec3(.3,.6,.1)); vec3 ti=vS.rgb; c=mix(c*ti,ti*lm*1.6,step(.5,vS.a)*.85); vec2 n=texture(uPN,vec3(vU,float(vL))).ra*2.-1.;
vec3 N0=normalize(vNormal)*(gl_FrontFacing?1.:-1.), p1=dFdx(vViewPosition),p2=dFdy(vViewPosition); vec2 d1=dFdx(vU),d2=dFdy(vU); vec3 a1=cross(p2,N0),b1=cross(N0,p1),X=a1*d1.x+b1*d2.x,Y=a1*d1.y+b1*d2.y; float m=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-20)); normal=normalize(N0*sqrt(max(1.-dot(n,n),.05))-(X*n.x+Y*n.y)*m);
vec3 Nw=inverseTransformDirection(normal,viewMatrix); float up=max(Nw.y,0.), nz=texture2D(uNoise,vW.xz*.7+vW.y*.4).g; // bụi đất đỏ bám mặt trên và chân đồ vật
float du=.10*up*nz+.42*smoothstep(.22,.0,vGH)*smoothstep(.25,.75,nz); if(L.z<.5) c=mix(c,vec3(.17,.075,.045),du*(1.-uWet*.6)); ro=mix(ro,.93,du); float wt=uWet*(L.z>.5?.5:1.); c*=mix(1.,.68,wt*(1.-me)*step(.35,ro)); ro=mix(ro,ro*.45,wt*(.4+.6*up));
diffuseColor.rgb=c; roughnessFactor=clamp(ro,.05,1.); metalnessFactor=me; gAO=vX.x*mix(1.,.72,smoothstep(.16,.0,vGH)*(1.-up)); gSpecO=vX.x; if(vX.y>.4) gTrans=c*vec3(1.1,1.35,.5)*.7;` }; };

// màu sơn, màu nhựa thay đổi giữa các vật cùng loại: [r, g, b, 1 = đổi hẳn màu, 0 = nhân nhẹ]
const TINT = { ghe_nhua: [[.05, .16, .42, 1], [.42, .035, .03, 1], [.03, .22, .12, 1], [.8, .8, .78, 1], [.05, .16, .42, 1]], thung_1: [[.42, .05, .03, 1], [.04, .14, .4, 1], [.5, .3, .02, 1]], thung_3: [[.04, .14, .4, 1], [.03, .2, .1, 1], [.42, .05, .03, 1]], can_nhua: [[1, 1, 1, 0], [.05, .15, .4, 1]], o_to_phu_bat: [[1, 1, 1, 0], [.62, .68, .78, 0]] };
const PAINT = [0xe9e9e6, 0x141518, 0xa81a18, 0x173f86, 0x8f959b, 0x2b2f36, 0x6d1a20, 0x1f4d38, 0xc9ccd0, 0x3d4a5c, 0x7a5236, 0xe9e9e6, 0x141518].map(c => new T.Color(c).toArray()), STOOL = [0xa81d16, 0x17468c, 0x1b6b40, 0xc96a18, 0xa81d16].map(c => new T.Color(c).toArray()), BIKE = { xe_so: 1, xe_ga: 1, xe_dap: 1 };
const tintOf = (id, r) => { if (PROP[id].g === 'vn') { const L = id === 'ghe_dau' ? STOOL : BIKE[id] ? PAINT : null, c = L ? L[Math.min(L.length - 1, r * L.length | 0)] : [1, 1, 1]; return [c[0], c[1], c[2], r]; } const L = TINT[id]; if (L) return L[Math.min(L.length - 1, r * L.length | 0)]; const v = .86 + .22 * r; return [v, v * (1 - .03 * r), v * (1 - .06 * r), 0]; };

class Batch extends T.BatchedMesh {
  constructor(g, cap, nv, ni, u, tx) { const o = g === 'vn' ? null : mat(g, u); super(cap, nv, ni, o ? standard({ side: T.DoubleSide }, o) : propMaterial(tx)); this.sortObjects = false; this.perObjectFrustumCulled = true; this.frustumCulled = false; this._initColorsTexture(); this.n = 0; this.C = new Float32Array(cap * 4); this.lod = new Uint8Array(cap); this.def = new Array(cap); this.vis = new Uint8Array(cap); const c = !o ? {} : { ...o, castPars: `uniform highp sampler2DArray uPA; flat varying int vL; varying vec2 vU; uniform vec4 uPL[${LAYERS[g].length}];`, castDiscard: `if(uPL[vL].z>.5&&texture(uPA,vec3(vU,float(vL))).a<.42) discard;` }; castShadow(this, caster(c)); this.stat = { draw: 0, tris: 0 }; }
  // thay phần chọn vật của three.js: dùng khối cầu tính sẵn, và cho phép tầng bóng dùng mức thô hơn
  onBeforeRender(r, scene, cam, geo) {
    const sh = cam.isOrthographicCamera, B = geo.index ? geo.index.array.BYTES_PER_ELEMENT : 1, S = this._multiDrawStarts, K = this._multiDrawCounts, I = this._indirectTexture.image.data, C = this.C, P = _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes, small = sh ? (cam.right - cam.left) * .0022 : 0; let k = 0, tr = 0;
    for (let i = 0; i < this.n; i++) { if (!this.vis[i]) continue; const o = i * 4, x = C[o], y = C[o + 1], z = C[o + 2], R = C[o + 3]; if (R < small) continue; let ok = 1; for (let j = 0; j < 6; j++) { const p = P[j]; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -R) { ok = 0; break; } } if (!ok) continue; const d = this.def[i], q = d.ids[sh ? Math.min(2, this.lod[i] + 1) : this.lod[i]]; S[k] = q.start * B; K[k] = q.count; I[k++] = i; tr += q.count / 3; }
    this._indirectTexture.needsUpdate = true; this._multiDrawCount = k; this._visibilityChanged = false; if (!sh) { this.stat.draw = k; this.stat.tris = tr; }
  }
}

export class PropSet {
  constructor(scene, assets, tx) {
    const noise = tx.noise; this.as = assets; this.k = 1; this.g = {}; this.st = {}; for (const g in GROUPS) { const L = ALL.filter(p => p.g === g), nv = L.reduce((s, p) => s + p.nv.reduce((a, b) => a + b), 0), ni = L.reduce((s, p) => s + p.tris.reduce((a, b) => a + b) * 3, 0), n = (LAYERS[g] || [0]).length, u = { uPA: { value: flat([128, 128, 128, 200], n, true) }, uPN: { value: flat([128, 128, 128, 128], n) }, uNoise: { value: noise } }; const b = new Batch(g, GROUPS[g].cap, nv + 16, ni + 16, u, tx); b.visible = false; scene.add(b); this.g[g] = { b, u }; }
    this.near = [];
  }
  async load(size, aniso) { const s = size >= 1024 ? 512 : 256, old = this.size; if (old === s) return; this.size = s; const id = (g, c, z) => `textures/props/${g}_${c}_${z}`, o = { aniso: Math.min(aniso, 8), pri: 4 }; await Promise.all(Object.entries(this.g).filter(([g]) => LAYERS[g]).flatMap(([g, G]) => [['a', 'uPA', [128, 128, 128, 200]], ['n', 'uPN', [128, 128, 128, 128]]].map(async ([c, k, f]) => { G.u[k].value = await this.as.texture(id(g, c, s), { ...o, fb: () => flat(f, LAYERS[g].length, c === 'a') }); if (old) this.as.release(id(g, c, old)); }))); }
  a2c(on) { for (const g in LAYERS) { const m = this.g[g].b.material; if (m.alphaToCoverage === on) continue; m.alphaToCoverage = on; m.defines = m.defines || {}; if (on) m.defines.PLK_A2C = 1; else delete m.defines.PLK_A2C; m.needsUpdate = true; } }
  // tải lưới của một loại khi loại đó xuất hiện quanh người chơi
  need(id) { const s = this.st[id]; if (s) return s.ids ? s : null; const d = PROP[id]; if (!d) return null; this.st[id] = { ...d }; const url = `models/${GROUPS[d.g].dir}/${id}`; this.as.model(url, { pri: 7 }).then(M => { const S = this.st[id]; const vn = d.g === 'vn'; if (!M || !M.lods.length || !M.lods[0][0].geometry.attributes[vn ? '_kind' : '_aux']) { S.bad = 1; return; } const b = this.g[d.g].b; S.ids = []; S.scale = []; for (let l = 0; l < 3; l++) { const m = (M.lods[l] || M.lods[M.lods.length - 1])[0], a = m.geometry.attributes, q = new T.BufferGeometry(), n = a.position.count, cp = (A, C, w, nrm = true) => { const o = new C(n * w); if (!A.isInterleavedBufferAttribute && A.array.constructor === C && A.itemSize === w) o.set(A.array.subarray(0, n * w)); else { const I = A.isInterleavedBufferAttribute, src = I ? A.data.array : A.array, st = I ? A.data.stride : A.itemSize, of = I ? A.offset : 0; for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) o[i * w + j] = src[i * st + of + j]; } return new T.BufferAttribute(o, w, nrm); }; q.setAttribute('position', cp(a.position, Int16Array, 3)); q.setAttribute('normal', cp(a.normal, Int8Array, 3)); if (vn) { const k = (m.userData.uvS || (m.parent && m.parent.userData.uvS) || d.uv), w = new Float32Array(n * 2); for (let i = 0; i < n; i++) { w[i * 2] = a.uv.getX(i) * k; w[i * 2 + 1] = a.uv.getY(i) * k; } q.setAttribute('aUv', new T.BufferAttribute(w, 2)); q.setAttribute('aC', cp(a.color, Uint8Array, 4)); q.setAttribute('aK', cp(a._kind, Uint8Array, 4, false)); } else { q.setAttribute('uv', cp(a.uv, Int16Array, 2)); q.setAttribute('_aux', cp(a._aux, Uint8Array, 4)); } q.setIndex(new T.BufferAttribute(Uint32Array.from(m.geometry.index.array), 1)); const gi = b.addGeometry(q); S.ids.push(b._geometryInfo[gi]); S.scale.push(m.getWorldScale(new T.Vector3()).x); } this.as.release(url); this.dirty = true; }); return null; }
  // danh sách vật quanh người chơi: { id, x, y, z, a, s, tint: [r, g, b, chế độ], rx, rz }
  set(list) { this.list = list; this.dirty = true; }   // forceLod: ép một mức chi tiết (trang asset-viewer)
  // gom đạo cụ từ các ô đang nạp; mỗi loại chỉ lấy tới tầm nhìn thấy được của nó
  gather(chunks, cam) {
    const L = [], C = Object.fromEntries(Object.keys(GROUPS).map(g => [g, []])); for (const c of chunks) for (const id in c.props || {}) { const d = PROP[id]; if (!d) continue; const a = c.props[id], R = (Math.max(.18, d.r) * 95 * this.k + 50) ** 2; for (let i = 0; i < a.length; i += 6) { const e = (a[i] - cam.x) ** 2 + (a[i + 2] - cam.z) ** 2; if (e < R) C[d.g].push([e / Math.max(.2, d.r), id, a, i]); } }
    for (const g in C) { const cap = this.g[g].b.maxInstanceCount; if (C[g].length > cap) C[g].sort((x, y) => x[0] - y[0]).length = cap; for (const [, id, a, i] of C[g]) L.push({ id, x: a[i], y: a[i + 1], z: a[i + 2], a: a[i + 3], s: a[i + 4], tint: tintOf(id, a[i + 5]) }); } this.set(L);
  }
  fill() {
    this.dirty = false; for (const g in this.g) this.g[g].b.n = 0; for (const o of this.list || []) { const S = this.need(o.id); if (!S) continue; const b = this.g[S.g].b; if (b.n >= b.maxInstanceCount) continue; const i = b.n++, d = b._matricesTexture.image.data, c = b._colorsTexture.image.data; _q.setFromEuler(_e.set(o.rx || 0, o.a, o.rz || 0, 'YXZ')); const z = o.s || 1; b.def[i] = S; b.C.set([o.x, o.y + S.size[1] * z * .5, o.z, S.r * z * 1.05], i * 4); o.i = i; b.lod[i] = 255; o.m = _m.compose(_p.set(o.x, o.y, o.z), _q, _s.set(z, z, z)).toArray(o.m || []); const t = o.tint; c[i * 4] = t ? t[0] : 1; c[i * 4 + 1] = t ? t[1] : 1; c[i * 4 + 2] = t ? t[2] : 1; c[i * 4 + 3] = t ? t[3] : 0; b.src ||= []; b.src[i] = o; void d; }
    for (const g in this.g) { const b = this.g[g].b; b._colorsTexture.needsUpdate = true; b.visible = b.n > 0; }
  }
  update(cam) {
    if (this.dirty) this.fill(); const p = cam.position; this.f = (this.f || 0) + 1; for (const g in this.g) {
      const b = this.g[g].b, th = GROUPS[g].t, C = b.C, D = b._matricesTexture.image.data; let ch = 0; for (let i = 0; i < b.n; i++) { const o = i * 4, R = C[o + 3], e = Math.hypot(C[o] - p.x, C[o + 1] - p.y, C[o + 2] - p.z) / (Math.max(.18, R) * this.k), kn = NEAR[b.def[i].id] || 1, fl = this.forceLod, v = e < 95 || fl != null ? 1 : 0, l = fl != null ? fl : e < th[0] * kn ? 0 : e < th[1] * kn ? 1 : 2; b.vis[i] = v; if (!v || l === b.lod[i]) continue; b.lod[i] = l; const s = b.def[i].scale[l], m = b.src[i].m; for (let j = 0; j < 12; j++) D[i * 16 + j] = m[j] * (j % 4 === 3 ? 1 : s); D[i * 16 + 12] = m[12]; D[i * 16 + 13] = m[13]; D[i * 16 + 14] = m[14]; D[i * 16 + 15] = 1; ch = 1; } if (ch) b._matricesTexture.needsUpdate = true;
    }
  }
  stats() { let n = 0, d = 0, t = 0; for (const g in this.g) { const b = this.g[g].b; n += b.n; d += b.stat.draw; t += b.stat.tris; } return { n, draw: d, tris: t, types: Object.values(this.st).filter(s => s.ids).length }; }
}
