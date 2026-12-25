// Cỏ 3D. Mỗi bụi là một thẻ cong mang ảnh chụp từ cỏ quét thật (tools/herbs.py), dựng nghiêng, gió uốn được.
// Mỗi mảnh đất là một bản sao (instancing); vị trí, loại, chiều cao, màu, độ nghiêng từng bụi tính trong vertex shader.
// Cỏ đọc lớp phủ thật của bản đồ và ảnh nhìn từ trên (GroundMap) nên không mọc trên đường, vỉa hè, nhà, gốc cây, mặt nước.
import { LAWN_GLSL } from './square-layout.js';
import { T, G, standard } from '../gfx/shader.js';
import { GM } from '../gfx/groundmap.js';
import { CLS, clsColor } from './ground.js';
import { HERBS } from './herblist.js';
import { flat } from '../assets/assets.js';
import { rng } from '../core/util.js';

// Mức cỏ: r bán kính từng vòng (m), n số bụi mỗi m² ở từng vòng, seg số đốt dọc thân
export const GRASS_NAMES = ['Tắt', 'Thấp', 'Vừa', 'Cao', 'Rất cao'];
const LV = [null, { r: [6, 16, 32], n: [9, 3.6, 1.2], seg: [2, 1, 1] }, { r: [9, 24, 50], n: [15, 5.5, 1.7], seg: [2, 1, 1] }, { r: [13, 34, 80], n: [22, 8, 2.3], seg: [3, 1, 1] }, { r: [18, 50, 120], n: [30, 11, 3], seg: [3, 2, 1] }];
const SIZE = [3, 6, 12], WIDE = [1, 1.35, 2.1], NT = HERBS.length, ID = Object.fromEntries(HERBS.map((h, i) => [h.id, i]));   // cạnh mảnh đất của từng vòng; hệ số bề ngang

const VP = `${LAWN_GLSL}
attribute vec4 aB,iO; uniform sampler2D uGm,uNoise,uCov,uNrmT; uniform vec4 uGmO,uCg,uTl[${NT}],uTc[${NT}],uGt[15],uGc[15]; uniform vec3 uGcol[15]; uniform float uGmY; uniform vec2 uCs; uniform vec3 uGOrg,uCamG,uPush; uniform vec4 uRg; varying vec4 vGc; varying vec4 vGt; flat varying float vTi;`;
// uRg: cạnh mảnh, bán kính trong, bán kính ngoài, hệ số bề ngang. aB: gốc bụi trong mảnh (0..1), hai số ngẫu nhiên. position: x cạnh trái phải -1..1, y dọc thân 0..1, z số ngẫu nhiên
const VB = `
vec2 l_=aB.xy-.5; int k_=int(iO.z); if(k_==1) l_=vec2(-l_.y,l_.x); else if(k_==2) l_=-l_; else if(k_==3) l_=vec2(l_.y,-l_.x);
vec2 P_=iO.xy+(l_+.5)*uRg.x, Pw_=P_+uGOrg.xz; float r1=fract(aB.z+iO.w), r2=fract(aB.w+iO.w*1.7), r3=fract(position.z+iO.w*2.3), r4=fract(r1*17.3+r2*5.1), t_=position.y; vec2 dc_=P_-uCamG.xz; float d_=length(dc_);
vec4 nL_=textureLod(uNoise,Pw_*.0047,0.), nM_=textureLod(uNoise,Pw_*.043,0.), nS_=textureLod(uNoise,Pw_*.23,0.), nC_=textureLod(uNoise,Pw_*.61+.17,0.);
vec4 gm_=textureLod(uGm,(Pw_-uGmO.xy)*uGmO.z+.5,0.); vec2 q_=(Pw_-uCg.xy)/uCg.z+(nM_.rg-.5)*1.1+(nL_.gr-.5)*.6+(nS_.rg-.5)*.16; int c_=int(texelFetch(uCov,clamp(ivec2(floor(q_+.5)),ivec2(0),ivec2(uCs)-1),0).r*255.+.5); vec4 cl_=uGc[c_];
float tm_=clamp(nM_.g*.62+nL_.r*.42+nS_.r*.22-.13,0.,1.); // cùng công thức pha vật liệu của mặt đất: chỗ đất trống thì cỏ thưa
float cp_=smoothstep(.28,.62,nC_.r*.55+nS_.g*.45); // cụm cỏ
float wild_=smoothstep(.03,.22,gm_.r)*step(gm_.r,.62); // mép đường cỏ cao và rậm hơn
float den_=cl_.x*mix(.45,1.,cp_)*(1.-cl_.w*smoothstep(.45,.75,tm_)); den_=max(den_,wild_*.45*step(.01,cl_.x)); den_*=smoothstep(.42,.10,gm_.r)*smoothstep(.25,.02,gm_.g)*smoothstep(1.35,.95,gm_.b)*mix(1.,.62,smoothstep(.1,.7,gm_.b));
if(all(lessThan(abs(Pw_),vec2(180.)))){
  vec2 sq=sqLocal(Pw_);
  if(sqInside(sq)) den_*=smoothstep(.035,.16,sqGrass(sq));
}
float fo_=1.-smoothstep(uRg.z*.68,uRg.z,d_+(r1-.5)*uRg.z*.22), fi_=uRg.y>0.?smoothstep(uRg.y*.66,uRg.y,d_+(r1-.5)*uRg.y*.22):1.;
float dry_=clamp(cl_.z+(nM_.b-.5)*1.1+(nL_.b-.5)*.8,0.,1.), ac_=cl_.y<1.02&&cl_.x>.99?.018:.13; vec4 gt_=uGt[c_]; int ti_=int(r4<ac_?gt_.w:r4>1.-dry_*dry_*.9?gt_.z:r4*7.<3.6?gt_.x:gt_.y); vec4 tl_=uTl[ti_];
float on_=step(r1,den_)*step(.002,fo_*fi_)*step(-900.,gm_.a), H_=tl_.y*max(cl_.y,1.*wild_)*(.62+.62*r2)*mix(.72,1.18,cp_)*(1.+.45*wild_)*mix(.4,1.,fo_)*mix(.6,1.,fi_)*on_, Wd_=tl_.x*.5*(.85+.35*r3)*uRg.w*mix(1.,max(cl_.y,.8),.5)*on_;
float an_=r3*6.2832+nC_.g*3.; vec2 sd_=vec2(cos(an_),sin(an_)), up_=vec2(-sd_.y,sd_.x); if(dot(up_,dc_)>0.) up_=-up_; float fc_=abs(dot(sd_,dc_/max(d_,.1))); sd_=normalize(mix(sd_,vec2(-dc_.y,dc_.x)/max(d_,.1)*sign(dot(sd_,vec2(-dc_.y,dc_.x))+.0001),smoothstep(.55,1.,fc_)*.55)); up_=vec2(-sd_.y,sd_.x); if(dot(up_,dc_)<0.) up_=-up_;
float le_=.10+.42*r2; // nghiêng ra xa mắt nhìn để thấy được mặt thẻ
float g1=textureLod(uNoise,Pw_*.021-uTime*vec2(.031,.012)*(.6+uWind),0.).r, w_=(g1-.32)*1.35*uWind+sin(uTime*(2.7+r2*2.)+r3*40.+position.x*1.3)*.06*uWind; vec2 b_=up_*le_+vec2(.92,.38)*w_*.55; vec2 pu_=Pw_-uPush.xy; float pd_=length(pu_); b_+=pu_/max(pd_,.05)*smoothstep(uPush.z,uPush.z*.25,pd_)*1.4; float bl_=length(b_); b_*=min(1.,1.2/max(bl_,.001));
vec3 cr_=vec3(b_.x*t_*(.45+.55*t_),t_/sqrt(1.+dot(b_,b_)*.7*t_),b_.y*t_*(.45+.55*t_))*H_; transformed=vec3(P_.x,gm_.a+uGmY,P_.y)+cr_+vec3(sd_.x,0.,sd_.y)*position.x*Wd_; transformed.y-=(1.-on_)*4.+.012*H_/.125;
vec2 ns_=(textureLod(uNrmT,((Pw_-uHg.xy)/uHg.z+.5)/uHs,0.).rg-.5)*2.56; vec3 gn_=normalize(vec3(-ns_.x,1.,-ns_.y)); objectNormal=normalize(gn_*1.25-vec3(up_.x,-.2,up_.y)*.55+vec3(sd_.x,0.,sd_.y)*position.x*.30);
vec3 tc_=uTc[ti_].rgb, gc_=uGcol[c_]; float ma_=min(.95,mix(.42,.86,smoothstep(3.,uRg.z*.6,d_))*step(.99,cl_.x)+.14); vec3 tn_=mix(vec3(1.),clamp(gc_*1.06/tc_,vec3(.30),vec3(2.2)),ma_); tn_*=(.66+.26*nL_.g+.22*(r3-.5))*mix(vec3(1.),vec3(1.05,1.0,.86),dry_*.5);
if(c_==14) tn_*=vec3(.68,.97,.72);
vGc=vec4(tn_,mix(1.,.72,smoothstep(.2,.8,gm_.b))); vGt=vec4((r2>.5?position.x:-position.x)*.5+.5,t_,H_,r1); vTi=float(ti_); vNormal=normalize(normalMatrix*objectNormal);
`;
const FS = `
vec3 q=vec3(vGt.xy,vTi); vec2 dx=dFdx(vGt.xy),dy=dFdy(vGt.xy); float fp=max(length(dx*vec2(1.,.5)),length(dy*vec2(1.,.5))), ml=max(0.,log2(fp*512.)); vec4 t=texture(uHA,q,-.8);
// ngưỡng cắt theo nhiễu bám vào bề mặt, để cỏ xa vẫn lơ thơ chứ không bết thành mảng
float ps=.9/max(fp,1e-5), l2=log2(ps), lf=fract(l2), a0=hsh(floor(vGt.xy*vec2(1.,.5)*exp2(floor(l2)))+vTi+vGt.w*7.), a1=hsh(floor(vGt.xy*vec2(1.,.5)*exp2(floor(l2)+1.))+vTi+vGt.w*7.), hn=mix(a0,a1,lf), th=mix(.42,clamp(.10+.55*hn,.12,.60),smoothstep(.4,2.2,ml));
#ifdef PLK_A2C
float a=clamp((t.a-th)/max(fwidth(t.a),.05)+.5,0.,1.); if(a<.05) discard; diffuseColor.a=a;
#else
if(t.a<th) discard;
#endif
vec2 n=texture(uHN,q,-.8).ra*2.-1.; float lw=smoothstep(.10,.32,vGt.z), ao=mix(mix(.80,.40,lw),1.,smoothstep(0.,.55,vGt.y))*vGc.w; vec3 c=t.rgb*vGc.rgb*mix(mix(.92,1.,lw),1.04,smoothstep(.1,.7,vGt.y))*mix(1.,.80+.40*hn,smoothstep(.5,2.5,ml)); vec3 N0=normalize(vNormal), S=normalize(dFdx(vViewPosition)*dy.y-dFdy(vViewPosition)*dx.y+1e-9); normal=normalize(N0+S*n.x*.45*sign(dx.x*dy.y-dx.y*dy.x+1e-9));
diffuseColor.rgb=c*mix(1.,.72,uWet); gAO=ao; roughnessFactor=mix(.74,.45,uWet); gSpecO=.35*vGt.y; gTrans=c*vec3(.95,1.15,.60)*vGt.y*mix(.28,.62,lw);`;

export class Grass {
  constructor(scene, terrain, tx, assets) {
    this.scene = scene; this.as = assets; this.lv = 0; this.rings = []; this.org = new T.Vector3(); this.fr = new T.Frustum(); this.m4 = new T.Matrix4(); this.box = new T.Box3(); this.push = new T.Vector3(0, 0, .5);
    const t = terrain.u, C = CLS.map((_, i) => clsColor(i)); this.u = { uGm: GM.uGm, uGmO: GM.uGmO, uGmY: GM.uGmY, uNoise: { value: tx.noise }, uCov: t.uCov, uCg: t.uCg, uCs: t.uCs, uNrmT: terrain.nrm.uNrm, uGOrg: { value: this.org }, uCamG: { value: new T.Vector3() }, uPush: { value: this.push }, uHA: { value: flat([120, 130, 70, 0], NT) }, uHN: { value: flat([128, 128, 128, 128], NT) },
      uGc: { value: CLS.map(c => new T.Vector4(c.g, c.gh, c.gc, c.k > 0 ? .62 : 0)) }, uGt: { value: CLS.map(c => new T.Vector4(...c.h.map(k => ID[k]))) }, uGcol: { value: C.map(c => new T.Vector3(...c)) }, uTl: { value: HERBS.map(h => new T.Vector4(h.w, h.h, h.rho, 0)) }, uTc: { value: HERBS.map(h => new T.Vector4(...h.c, 1)) } };
  }
  async load(size, aniso) { const s = size >= 1024 ? 512 : 256, old = this.size; if (old === s) return; this.size = s; const id = (c, z) => `textures/vegetation/herb_${c}_${z}`, o = { aniso: Math.min(aniso, 4), wrap: T.ClampToEdgeWrapping, pri: 3 }, [a, n] = await Promise.all([this.as.texture(id('a', s), { ...o, fb: bladeFallback }), this.as.texture(id('n', s), { ...o, fb: () => flat([128, 128, 128, 128], NT) })]); this.u.uHA.value = a; this.u.uHN.value = n; if (old) for (const c of 'an') this.as.release(id(c, old)); }
  level(n) {
    if (n === this.lv) return; this.lv = n; for (const R of this.rings) { this.scene.remove(R.m); R.m.geometry.dispose(); R.m.material.dispose(); } this.rings = []; const L = LV[n]; if (!L) return;
    L.r.forEach((r1, i) => {
      const S = SIZE[i], N = Math.round(L.n[i] * S * S), sg = L.seg[i], r = rng(31 + i), pos = [], ab = [], idx = [];
      for (let b = 0; b < N; b++) { const g = Math.ceil(Math.sqrt(N)), x = ((b % g) + r()) / g, z = ((b / g | 0) + r()) / g, A = [x, z % 1, r(), r()], r3 = r(), o = pos.length / 3; for (let s = 0; s <= sg; s++) { const t = s / sg; pos.push(-1, t, r3, 1, t, r3); ab.push(...A, ...A); } for (let s = 0; s < sg; s++) { const q = o + s * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, k) => k % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aB', new T.Float32BufferAttribute(ab, 4)); g.setIndex(idx); const cap = Math.ceil((2 * r1 / S + 3) ** 2), a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('iO', a); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
      const uRg = { value: new T.Vector4(S, i ? L.r[i - 1] : 0, r1, WIDE[i]) }, m = new T.Mesh(g, standard({ side: T.DoubleSide, roughness: .8 }, { key: 'grass', uniforms: { ...this.u, uRg }, defines: '#define PLK_FOLIAGE\n#define PLK_GH .1\n', vPars: VP, vBegin: VB, fPars: 'uniform highp sampler2DArray uHA; uniform mediump sampler2DArray uHN; varying vec4 vGc; varying vec4 vGt; flat varying float vTi; float hsh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }', fSurf: FS })); if (this.a2) { m.material.alphaToCoverage = true; m.material.defines.PLK_A2C = 1; } m.frustumCulled = false; m.renderOrder = 5; this.scene.add(m); this.rings.push({ m, a, S, r0: i ? L.r[i - 1] * .62 : 0, r1, tris: idx.length / 3, uRg });
    });
  }
  a2c(on) { if (this.a2 === on) return; this.a2 = on; for (const R of this.rings) { const m = R.m.material; m.alphaToCoverage = on; m.defines = m.defines || {}; if (on) m.defines.PLK_A2C = 1; else delete m.defines.PLK_A2C; m.needsUpdate = true; } }
  update(cam) {
    if (!this.rings.length) return; const p = cam.position, o = this.org; if (Math.abs(p.x - o.x) > 64 || Math.abs(p.z - o.z) > 64) o.set(Math.round(p.x / 48) * 48, 0, Math.round(p.z / 48) * 48); const gy = GM.uGmY.value; this.u.uCamG.value.set(p.x - o.x, p.y - gy, p.z - o.z); this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const hi = Math.max(0, p.y - gy - 2); this.tris = 0;
    for (const R of this.rings) {
      const a = R.a.array, S = R.S, r1 = R.r1; let n = 0; if (hi < r1) for (let j = Math.floor((p.z - r1) / S); j * S < p.z + r1; j++) for (let i = Math.floor((p.x - r1) / S); i * S < p.x + r1; i++) {
        const x = i * S, z = j * S, dx = Math.max(x - p.x, 0, p.x - x - S), dz = Math.max(z - p.z, 0, p.z - z - S), d = Math.hypot(dx, dz), fx = Math.max(Math.abs(x - p.x), Math.abs(x + S - p.x)), fz = Math.max(Math.abs(z - p.z), Math.abs(z + S - p.z)); if (d > r1 || Math.hypot(fx, fz) < R.r0) continue; this.box.min.set(x, gy - 14, z); this.box.max.set(x + S, gy + 14, z + S); if (!this.fr.intersectsBox(this.box)) continue; if (n * 4 >= a.length) break; let h = (i * 374761 ^ j * 668265) >>> 0; h = Math.imul(h ^ h >>> 13, 1274126177) >>> 0; a[n * 4] = x - o.x; a[n * 4 + 1] = z - o.z; a[n * 4 + 2] = h & 3; a[n * 4 + 3] = (h >>> 8 & 1023) / 1024; n++; }
      R.m.geometry.instanceCount = n; R.m.visible = n > 0; R.m.position.set(o.x, 0, o.z); this.tris += n * R.tris; R.a.clearUpdateRanges(); R.a.addUpdateRange(0, n * 4); R.a.needsUpdate = true;
    }
  }
}
// Ảnh thay thế khi dải cỏ thật không tải được: các ngọn cỏ vẽ bằng công thức
function bladeFallback() { const W = 64, H = 32, d = new Uint8Array(W * H * 4 * NT), r = rng(5); for (let l = 0; l < NT; l++) { const B = Array.from({ length: 26 }, () => [r(), (r() - .5) * .3, .45 + r() * .5]), c = HERBS[l].c.map(v => 255 * v ** (1 / 2.2)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = (y + .5) / H, on = B.some(b => v < b[2] && Math.abs(u - b[0] - b[1] * v * v) < .016 * (1 - v / b[2] * .8)); d.set([c[0], c[1], c[2], on ? 255 : 0], (l * W * H + y * W + x) * 4); } } const t = new T.DataArrayTexture(d, W, H, NT); t.colorSpace = T.SRGBColorSpace; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }
