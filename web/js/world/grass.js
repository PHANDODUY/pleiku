// Cỏ 3D. Quanh người chơi là từng ngọn cỏ dựng bằng hình học, xa hơn ngọn thưa và to dần, xa nữa chỉ còn vật liệu mặt đất.
// Mỗi mảnh đất là một bản sao (instancing); vị trí, chiều cao, màu, độ cong từng ngọn tính trong vertex shader.
// Cỏ đọc lớp phủ thật của bản đồ và ảnh nhìn từ trên (GroundMap) nên không mọc trên đường, vỉa hè, nhà, gốc cây, mặt nước.
import { T, G, standard } from '../gfx/shader.js';
import { GM } from '../gfx/groundmap.js';
import { CLS } from './ground.js';
import { rng } from '../core/util.js';

// Mức cỏ: r bán kính từng vòng (m), n số ngọn mỗi m² ở từng vòng, seg số đốt của ngọn cỏ
export const GRASS_NAMES = ['Tắt', 'Thấp', 'Vừa', 'Cao', 'Rất cao'];
const LV = [null, { r: [6, 15, 30], n: [34, 10, 3], seg: [3, 2, 1] }, { r: [9, 22, 46], n: [58, 16, 4.2], seg: [3, 2, 1] }, { r: [13, 32, 72], n: [96, 26, 6], seg: [4, 2, 1] }, { r: [18, 46, 105], n: [150, 38, 8.5], seg: [5, 3, 1] }];
const SIZE = [3, 6, 12];   // cạnh mảnh đất của từng vòng

const VP = `attribute vec4 aB,iO; uniform sampler2D uGm,uNoise,uCov,uNrmT; uniform vec4 uGmO,uCg; uniform float uGmY; uniform vec2 uCs; uniform vec4 uGc[15]; uniform vec3 uGOrg,uCamG,uPush; uniform vec4 uRg; varying vec3 vCol; varying vec4 vGt;
float h11(float n){ return fract(sin(n*91.3458)*47453.5453); }`;
// uRg: cạnh mảnh, bán kính trong, bán kính ngoài, hệ số bề ngang. aB: gốc ngọn trong mảnh (0..1), hai số ngẫu nhiên. position: x cạnh trái phải, y dọc ngọn 0..1, z số ngẫu nhiên
const VB = `
vec2 l_=aB.xy-.5; int k_=int(iO.z); if(k_==1) l_=vec2(-l_.y,l_.x); else if(k_==2) l_=-l_; else if(k_==3) l_=vec2(l_.y,-l_.x);
vec2 P_=iO.xy+(l_+.5)*uRg.x, Pw_=P_+uGOrg.xz; float r1=fract(aB.z+iO.w), r2=fract(aB.w+iO.w*1.7), r3=fract(position.z+iO.w*2.3), t_=position.y; vec2 dc_=P_-uCamG.xz; float d_=length(dc_);
vec4 nL_=textureLod(uNoise,Pw_*.0047,0.), nM_=textureLod(uNoise,Pw_*.043,0.), nS_=textureLod(uNoise,Pw_*.23,0.), nC_=textureLod(uNoise,Pw_*.61+.17,0.);
vec4 gm_=textureLod(uGm,(Pw_-uGmO.xy)*uGmO.z+.5,0.); vec2 q_=(Pw_-uCg.xy)/uCg.z+(nM_.rg-.5)*1.1+(nL_.gr-.5)*.6+(nS_.rg-.5)*.16; int c_=int(texelFetch(uCov,clamp(ivec2(floor(q_+.5)),ivec2(0),ivec2(uCs)-1),0).r*255.+.5); vec4 cl_=uGc[c_];
float tm_=clamp(nM_.g*.62+nL_.r*.42+nS_.r*.22-.13,0.,1.); // cùng công thức pha vật liệu của mặt đất: chỗ đất trống thì cỏ thưa
float cp_=smoothstep(.28,.62,nC_.r*.55+nS_.g*.45); // cụm cỏ
float den_=cl_.x*mix(.30,1.,cp_)*(1.-cl_.w*smoothstep(.45,.75,tm_)); den_*=smoothstep(.30,.05,gm_.r)*smoothstep(.25,.02,gm_.g)*smoothstep(1.35,.95,gm_.b)*mix(1.,.62,smoothstep(.1,.7,gm_.b));
float wild_=smoothstep(.04,.30,gm_.r)*step(gm_.r,.55); // mép đường cỏ cao và rậm hơn
float fo_=1.-smoothstep(uRg.z*.68,uRg.z,d_+(r1-.5)*uRg.z*.22), fi_=uRg.y>0.?smoothstep(uRg.y*.66,uRg.y,d_+(r1-.5)*uRg.y*.22):1.;
float H_=cl_.y*(.45+1.05*r2)*mix(.62,1.32,cp_)*(1.+.5*wild_*step(cl_.y,.2)), on_=step(r1,den_)*step(.002,fo_*fi_); H_*=mix(.35,1.,fo_)*fi_; if(gm_.a<-900.) on_=0.;
float an_=r3*6.2832+nC_.g*3., le_=(.16+.62*r2*r2)*mix(1.,1.35,cl_.z); vec2 dir_=vec2(cos(an_),sin(an_)); float dry_=clamp(cl_.z+(nM_.b-.5)*.7+(r1-.5)*.35+(nL_.b-.5)*.5,0.,1.);
// gió: sóng gió chạy qua đồng cỏ
float g1=textureLod(uNoise,Pw_*.021-uTime*vec2(.031,.012)*(.6+uWind),0.).r, w_=(g1-.32)*1.5*uWind+sin(uTime*(3.1+r2*2.)+r3*40.)*.07*uWind; vec2 wd_=normalize(vec2(.88,.37))*w_*.55;
vec2 pu_=Pw_-uPush.xy; float pd_=length(pu_); wd_+=pu_/max(pd_,.05)*smoothstep(uPush.z,uPush.z*.25,pd_)*1.4;
vec2 b_=dir_*le_+wd_; float bl_=length(b_); b_*=min(1.,1.25/max(bl_,.001)); float dr_=1./sqrt(1.+dot(b_,b_)*.55*t_); vec3 cr_=vec3(b_.x*t_*t_,t_*dr_,b_.y*t_*t_)*H_;
float px_=d_*uRg.w; float wi_=max((.0030+.0034*r1)*(1.+1.4*step(.18,cl_.y)),px_)*(1.-t_*t_*.80); vec3 vw_=normalize(vec3(dc_.x,uCamG.y*-1.,dc_.y)); vec2 sd_=normalize(mix(vec2(-dir_.y,dir_.x),vec2(-dc_.y,dc_.x)/max(d_,.1)*sign(dot(vec2(-dir_.y,dir_.x),vec2(-dc_.y,dc_.x))+.001),.55));
transformed=vec3(P_.x,gm_.a+uGmY,P_.y)+cr_*on_+vec3(sd_.x,0.,sd_.y)*position.x*wi_*on_; transformed.y-=(1.-on_)*4.+.012;
vec3 tg_=normalize(vec3(b_.x*2.*t_,1.,b_.y*2.*t_)), nb_=normalize(cross(vec3(sd_.x,0.,sd_.y),tg_)); if(dot(nb_,vw_)>0.) nb_=-nb_; vec2 ns_=(textureLod(uNrmT,((Pw_-uHg.xy)/uHg.z+.5)/uHs,0.).rg-.5)*2.56; vec3 gn_=normalize(vec3(-ns_.x,1.,-ns_.y));
objectNormal=normalize(gn_*(.95+.5*t_)+nb_*.62+vec3(sd_.x,0.,sd_.y)*position.x*.35);
vec3 gr_=mix(vec3(.062,.118,.020),vec3(.105,.165,.032),nM_.a*.6+r2*.4), dy_=mix(vec3(.30,.235,.105),vec3(.38,.31,.16),r2); vCol=mix(gr_,dy_,smoothstep(.34,.92,dry_+t_*.16-.05))*(.66+.40*nL_.g+.34*r3); vCol=mix(vCol*.85,vCol*vec3(1.42,1.30,.86),t_*t_);
vGt=vec4(t_,mix(.26,1.,smoothstep(0.,.75,t_)),H_,cp_);
vNormal=normalize(normalMatrix*objectNormal);
`;

export class Grass {
  constructor(scene, terrain, tx) {
    this.scene = scene; this.lv = 0; this.rings = []; this.org = new T.Vector3(); this.fr = new T.Frustum(); this.m4 = new T.Matrix4(); this.box = new T.Box3(); this.push = new T.Vector3(0, 0, .5);
    const t = terrain.u; this.u = { uGm: GM.uGm, uGmO: GM.uGmO, uGmY: GM.uGmY, uNoise: { value: tx.noise }, uCov: t.uCov, uCg: t.uCg, uCs: t.uCs, uNrmT: terrain.nrm.uNrm, uGc: { value: CLS.map(c => new T.Vector4(c.g, c.gh, c.gc, c.k > 0 ? .75 : 0)) }, uGOrg: { value: this.org }, uCamG: { value: new T.Vector3() }, uPush: { value: this.push } };
  }
  level(n) {
    if (n === this.lv) return; this.lv = n; for (const R of this.rings) { this.scene.remove(R.m); R.m.geometry.dispose(); R.m.material.dispose(); } this.rings = []; const L = LV[n]; if (!L) return;
    L.r.forEach((r1, i) => {
      const S = SIZE[i], N = Math.round(L.n[i] * S * S), sg = L.seg[i], r = rng(31 + i), pos = [], ab = [], idx = [];
      for (let b = 0; b < N; b++) { const g = Math.ceil(Math.sqrt(N)), x = ((b % g) + r()) / g, z = ((b / g | 0) + r()) / g, A = [x, z % 1, r(), r()], r3 = r(), o = pos.length / 3; for (let s = 0; s < sg; s++) { const t = s / sg; pos.push(-1, t, r3, 1, t, r3); ab.push(...A, ...A); } pos.push(0, 1, r3); ab.push(...A); for (let s = 0; s < sg - 1; s++) { const q = o + s * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } const q = o + (sg - 1) * 2; idx.push(q, q + 1, q + 2); }
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, k) => k % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aB', new T.Float32BufferAttribute(ab, 4)); g.setIndex(idx); const cap = Math.ceil((2 * r1 / S + 3) ** 2), a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('iO', a); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
      const uRg = { value: new T.Vector4(S, i ? L.r[i - 1] : 0, r1, .00042 * [1, 1.5, 2.6][i]) }, m = new T.Mesh(g, standard({ side: T.DoubleSide, roughness: .8 }, { key: 'grass', uniforms: { ...this.u, uRg }, defines: '#define PLK_FOLIAGE\n#define PLK_GH .1\n', vPars: VP, vBegin: VB, fPars: 'varying vec3 vCol; varying vec4 vGt;', fSurf: `diffuseColor.rgb=vCol*mix(.52,1.,vGt.y)*mix(1.,.70,uWet); normal=normalize(vNormal); gAO=vGt.y; roughnessFactor=mix(.72,.45,uWet); gSpecO=.35*vGt.x; gTrans=vCol*vec3(1.2,1.35,.45)*vGt.x*.9;` })); m.frustumCulled = false; m.renderOrder = 5; this.scene.add(m); this.rings.push({ m, a, S, r0: i ? L.r[i - 1] * .62 : 0, r1, tris: idx.length / 3, uRg });
    });
  }
  update(cam) {
    if (!this.rings.length) return; const p = cam.position, o = this.org; if (Math.abs(p.x - o.x) > 64 || Math.abs(p.z - o.z) > 64) o.set(Math.round(p.x / 48) * 48, 0, Math.round(p.z / 48) * 48); const gy = GM.uGmY.value; this.u.uCamG.value.set(p.x - o.x, p.y - gy, p.z - o.z); this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const hi = Math.max(0, p.y - gy - 2); this.tris = 0;
    for (const R of this.rings) {
      const a = R.a.array, S = R.S, r1 = R.r1; let n = 0; if (hi < r1) for (let j = Math.floor((p.z - r1) / S); j * S < p.z + r1; j++) for (let i = Math.floor((p.x - r1) / S); i * S < p.x + r1; i++) {
        const x = i * S, z = j * S, dx = Math.max(x - p.x, 0, p.x - x - S), dz = Math.max(z - p.z, 0, p.z - z - S), d = Math.hypot(dx, dz), fx = Math.max(Math.abs(x - p.x), Math.abs(x + S - p.x)), fz = Math.max(Math.abs(z - p.z), Math.abs(z + S - p.z)); if (d > r1 || Math.hypot(fx, fz) < R.r0) continue; this.box.min.set(x, gy - 14, z); this.box.max.set(x + S, gy + 14, z + S); if (!this.fr.intersectsBox(this.box)) continue; if (n * 4 >= a.length) break; let h = (i * 374761 ^ j * 668265) >>> 0; h = Math.imul(h ^ h >>> 13, 1274126177) >>> 0; a[n * 4] = x - o.x; a[n * 4 + 1] = z - o.z; a[n * 4 + 2] = h & 3; a[n * 4 + 3] = (h >>> 8 & 1023) / 1024; n++; }
      R.m.geometry.instanceCount = n; R.m.visible = n > 0; R.m.position.set(o.x, 0, o.z); this.tris += n * R.tris; R.a.clearUpdateRanges(); R.a.addUpdateRange(0, n * 4); R.a.needsUpdate = true;
    }
  }
}
