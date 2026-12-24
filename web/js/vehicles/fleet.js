// Xe chạy phố và xe đậu: mỗi mẫu một lưới ba mức, vẽ hàng loạt bằng instancing. Màu sơn, biển số, đèn, góc quay bánh khác nhau cho từng chiếc.
import { T, G, standard, caster, castShadow } from '../gfx/shader.js';
export const CARS = ['sedan_b', 'sedan_d', 'hatch_a', 'mpv', 'suv', 'pickup', 'van16', 'truck'];   // thứ tự lớp ảnh, trùng tools/traffic/specs.mjs
const V = `attribute vec4 _vm,iP,iQ,iC; attribute vec2 _wh; uniform float uLay; flat varying ivec2 vT; varying vec2 vU; varying float vA; flat varying vec4 vPt,vLt; varying vec3 vO;
mat3 rotI(){ float a=iP.w,b=iQ.x,c=iQ.y, sa=sin(a),ca=cos(a),sb=sin(b),cb=cos(b),sc=sin(c),cc=cos(c); return mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca)*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb)*mat3(cc,sc,0.,-sc,cc,0.,0.,0.,1.); }`;
const VN = `mat3 rI_=rotI(); vec3 lp_=position*4.; { if(_vm.z>.5){ float s=sin(iQ.z),k=cos(iQ.z); vec2 c=_wh*4., r=lp_.yz-c; lp_.yz=c+vec2(r.x*k-r.y*s,r.x*s+r.y*k); objectNormal.yz=vec2(objectNormal.y*k-objectNormal.z*s,objectNormal.y*s+objectNormal.z*k); } } objectNormal=rI_*objectNormal;`;
const VB = `vT=ivec2(int(_vm.x+.5),int(uLay+.5)); vU=uv; vA=_vm.y/255.; vO=lp_; vPt=iC; vLt=vec4(fract(iQ.w),floor(mod(iQ.w,8.)),floor(iQ.w/8.),0.); transformed=iP.xyz+rI_*lp_;`;
// iQ.w: phần lẻ là đèn phanh; phần nguyên mod 8 là độ bụi 0..7; phần còn lại là số thứ tự biển số
const F = `uniform highp sampler2DArray uCA,uCM; uniform sampler2D uPl,uNoise; uniform float uOn; flat varying ivec2 vT; varying vec2 vU; varying float vA; flat varying vec4 vPt,vLt; varying vec3 vO;`;
const FS = `vec3 c,em=vec3(0.); float ro,me=0.; vec4 nz=texture2D(uNoise,vec2(vO.z+vO.x*.7,vO.y*1.3)*.55);
if(vT.x==1){ float i=vLt.z; vec2 q=vec2(mod(i,4.)+clamp(vU.x,.01,.99),floor(i/4.)+clamp(vU.y,.02,.98))/vec2(4.,16.); c=texture2D(uPl,vec2(q.x,1.-(floor(i/4.)+1.-clamp(vU.y,.02,.98))/16.)).rgb; ro=.42; gAO=vA; }
else { vec3 q=vec3(vU,float(vT.y)); vec4 a=texture(uCA,q,-.6),m=texture(uCM,q,-.6); c=mix(a.rgb,vPt.rgb*a.rgb*2.,a.a); ro=m.r; me=a.a*vPt.w*.55; gAO=vA*mix(.25,1.,m.a); c*=mix(.55,1.,m.a);
 float off=step(.95,vLt.x), br=vLt.x*(1.-off), on=uOn*(1.-off); em=vec3(1.,.95,.86)*m.g*on*3.2+vec3(1.,.035,.014)*m.b*(on*.30+br*2.6); if(m.g>.2) c=mix(c,vec3(.55,.57,.60),.35*m.g); }
float du=(.05+vLt.y*.13)*(.35+.65*smoothstep(.02,.12,dot(c,vec3(.33))))*clamp(smoothstep(.75,.10,vO.y)*(.35+.9*nz.r)+smoothstep(.60,.9,nz.b)*.25,0.,1.); c=mix(c,vec3(.21,.12,.078),du*.7); ro=mix(ro,.85,du); me*=1.-du; ro=mix(ro,max(.05,ro*.5),uWet*.6);
diffuseColor.rgb=max(c,vec3(.003)); roughnessFactor=clamp(ro,.03,1.); metalnessFactor=me; gSpecO=mix(.35,1.,smoothstep(.1,.6,vA)); totalEmissiveRadiance+=em;`;
const white = (n = 1) => { const t = new T.DataArrayTexture(new Uint8Array(4 * n).fill(128), 1, 1, n); t.needsUpdate = true; return t; };
// 64 biển số Gia Lai ngẫu nhiên, không trùng biển thật nào được tra cứu
function plates() { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); let s = 77; const R = n => (s = s * 48271 % 2147483647) % n; for (let i = 0; i < 64; i++) { const x = (i % 4) * 256, y = (i >> 2) * 64; g.fillStyle = i % 9 === 4 ? '#e9c94a' : '#eeeeea'; g.fillRect(x, y, 256, 64); g.strokeStyle = '#1b1c1e'; g.lineWidth = 4; g.strokeRect(x + 5, y + 5, 246, 54); g.fillStyle = '#17181a'; g.font = '700 46px "Arial Narrow","Roboto Condensed",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`81A-${100 + R(900)}.${10 + R(90)}`, x + 128, y + 34, 226); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
// màu xe hay gặp trên phố: trắng, đen, xám, bạc là chính
export const COLORS = [[.80, .80, .77, 0], [.80, .80, .77, 0], [.012, .013, .015, 0], [.012, .013, .015, .2], [.10, .11, .12, .7], [.34, .35, .36, .8], [.34, .35, .36, .8], [.20, .012, .014, .3], [.33, .018, .013, .1], [.018, .045, .13, .5], [.05, .065, .05, .3], [.30, .24, .16, .7]];

export class Fleet {
  constructor(scene, assets, tx) {
    this.scene = scene; this.as = assets; this.kinds = {}; this.u = { uCA: { value: white(8) }, uCM: { value: white(8) }, uPl: { value: plates() }, uNoise: { value: tx.noise }, uOn: { value: 0 } }; this.cap = 64;
  }
  async load(size, aniso) { const s = size >= 1024 ? '1k' : '512', id = c => `textures/vehicles/cars_${c}_${s}`; if (this.size === s) return; const old = this.size, o = { aniso, wrap: T.ClampToEdgeWrapping, pri: 6 }, [a, m] = await Promise.all([this.as.texture(id('a'), { ...o, fb: () => white(8) }), this.as.texture(id('m'), { ...o, fb: () => white(8) })]); this.u.uCA.value = a; this.u.uCM.value = m; this.size = s; if (old) for (const c of 'am') this.as.release(`textures/vehicles/cars_${c}_${old}`); }
  // nạp một mẫu khi có xe loại đó quanh người chơi
  need(k) {
    const q = this.kinds[k] ||= { s: 'idle' }; if (q.s !== 'idle') return q.s === 'ready' ? q : null; q.s = 'loading'; this.as.model('vehicles/traffic/' + k, { pri: 7 }).then(M => {
      if (!M) { q.s = 'failed'; return; } q.x = M.extras; const lay = { value: M.extras.layer ?? CARS.indexOf(k) }, u = { ...this.u, uLay: lay }, o = { key: 'xepho', uniforms: u, vPars: V, vNormal: VN, vBegin: VB, fPars: F, fSurf: FS }, mat = standard({ side: T.FrontSide }, o), cast = caster({ uniforms: u, vPars: V, vNormal: VN, vBegin: VB }, T.FrontSide); q.mat = mat;
      q.lod = M.lods.slice(0, 3).map(L => { const src = L[0].geometry, g = new T.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'uv', '_vm', '_wh']) g.setAttribute(n, src.attributes[n]); g.setIndex(src.index); const at = ['iP', 'iQ', 'iC'].map(n => { const a = new T.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.visible = false; castShadow(m, cast); this.scene.add(m); return { m, at, n: 0 }; }); q.s = 'ready';
    }); return null;
  }
  begin() { for (const k in this.kinds) { const q = this.kinds[k]; if (q.lod) for (const L of q.lod) L.n = 0; } }
  // v: {x,y,z,yaw,pitch,roll,spin,brake,dirt,plate,col}. Toạ độ thế giới, vẽ theo gốc ô để không rung
  put(k, l, v, ox, oz) { const q = this.need(k); if (!q || !q.lod) return false; const L = q.lod[Math.min(l, q.lod.length - 1)]; if (L.n >= this.cap) return false; const o = L.n++ * 4, [a, b, c] = L.at.map(t => t.array); a[o] = v.x - ox; a[o + 1] = v.y; a[o + 2] = v.z - oz; a[o + 3] = v.yaw; b[o] = v.pitch || 0; b[o + 1] = v.roll || 0; b[o + 2] = v.spin || 0; b[o + 3] = (v.park ? .98 : Math.min(.9, v.brake || 0)) + Math.min(7, v.dirt | 0) + (v.plate | 0) * 8; c[o] = v.col[0]; c[o + 1] = v.col[1]; c[o + 2] = v.col[2]; c[o + 3] = v.col[3]; return true; }
  end(ox, oz) { this.u.uOn.value = G.uLampOn.value; for (const k in this.kinds) { const q = this.kinds[k]; if (q.lod) for (const L of q.lod) { L.m.visible = L.n > 0; L.m.geometry.instanceCount = L.n; L.m.position.set(ox, 0, oz); if (L.n) for (const t of L.at) { t.clearUpdateRanges(); t.addUpdateRange(0, L.n * 4); t.needsUpdate = true; } } } }
  size_(k) { return this.kinds[k] && this.kinds[k].x; }
}
