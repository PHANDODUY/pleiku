// Cây dựng từ bản quét 3D (Poly Haven, CC0), lưu dạng GLB. Ba mức lưới khi ở gần, ảnh chụp 8 hướng có pháp tuyến khi ở xa.
// Mức chi tiết chuyển bằng cách tan dần nên không giật hình. Lưới chỉ tải khi loài cây đó xuất hiện quanh người chơi.
import { T, G, standard, caster, CAST } from '../gfx/shader.js';
import { gmMat, GML } from '../gfx/groundmap.js';
import { flat, leafFallback } from '../assets/assets.js';
import { hash } from '../core/util.js';

// Danh sách loài: H cao, R bán kính tán (m), leaf lớp ảnh thẻ lá đầu tiên, imp lớp ảnh nhìn xa đầu tiên. Số liệu do tools/pack_plants.py ghi ra.
import { SPECIES, LAYERS, RHO } from './plantlist.js';

// Loại cây trong dữ liệu ô bản đồ -> [loài, tỷ lệ, ngưỡng chọn cộng dồn]
const KIND = [
  [['pine_a', 1, .42], ['pine_c', 1.05, .8], ['pine_s', 1.25, 1]],            // 0 thông ba lá
  [['xoai', 1.15, .55], ['bode', .8, .8], ['banglang', 1, 1]],                 // 1 cây tán tròn
  [['tall', .95, 1]],                                                         // 2 dầu, sao đen
  [['phuong', .85, .22], ['xoai', 1.2, .46], ['taydu', .9, .66], ['broad', .66, .86], ['banglang', .95, 1]], // 3 cây tạp
  [['palm', 1, 1]],                                                           // 4 cau
  [['banglang', .95, 1]],                                                     // 5 bằng lăng
  [['phuong', 1, 1]],                                                         // 6 phượng (tháng 12 không có hoa)
  [['banana', 1, 1]], [['bamboo', 1, 1]],                                     // 7 chuối, 8 tre
  [['bush_a', 1, .5], ['bush_b', 1.2, 1]], [['coffee', 1, 1]], [['daquy', 1, 1]], [['ficus3', 1, 1]], [['ficus1', 1, 1]], [['ficus2', 1, 1]], // 9 bụi, 10 cà phê, 11 dã quỳ, 12-14 cây thế
  [['broad', .72, 1]], [['che', 1, 1]], [['hedge', 1, 1]], [['hoagiay', 1, 1]], [['bode', 1, 1]],                                          // 15 phượng tím, 16 chè, 17 hàng rào xén, 18 hoa giấy, 19 bồ đề
  [['bangdl', 1, 1]], [['taydu', 1.02, 1]],                                                                                                  // 20 bàng Đài Loan, 21 cây tán dù
];
export const TREE_R = [.3, .35, .35, .3, .14, .2, .35, .3, .9, 0, .2, 0, .3, .35, .35, .35, .4, .5, .3, .45, .16, .26];   // bán kính va chạm thân
const LODS = [30, 100, 200], FADE = .14;

// iP: vị trí, tỷ lệ. iR: cos, sin góc xoay, sắc độ, độ tan. iV: tỷ lệ bề ngang, mật độ tán, độ nghiêng x và z
const V_INST = `attribute vec4 iP,iR,iV,_aux; flat varying int vL; varying vec2 vU; varying vec4 vC; flat varying vec2 vF;`;
const V_POS = `float sc_=iP.w; vec3 lp_=position*vec3(sc_*iV.x,sc_,sc_*iV.x); float h_=lp_.y, leaf_=step(.5,_aux.w), ph_=_aux.z; vL=int(_aux.x*255.+.5); vU=uv; vF=iR.wz; vC=vec4(_aux.y,ph_,leaf_,h_);
if(leaf_>.5&&fract(ph_*7.31+.13)>iV.y) lp_=vec3(0.,-9.,0.);
{ float t_=uTime, ph=iP.x*.071+iP.z*.093, k=uWind; // thân lắc
  vec2 sw_=vec2(sin(t_*.83+ph)+.45*sin(t_*2.1+ph*3.)+.8,cos(t_*.71+ph*1.3)*.6+.3)*k; float a_=h_*h_*.00011; a_=min(a_,.0013*h_); lp_.xz+=sw_*a_+iV.zw*h_;
#if PLK_LOD < 2
  float r_=length(lp_.xz), p1=ph_*39.+ph*7.; lp_.y+=(sin(t_*1.35+p1)*.55-.35)*r_*r_*.0016*k*leaf_; lp_.xz+=vec2(sin(t_*1.7+p1),cos(t_*1.5+p1*1.3))*r_*.0042*k*leaf_; // cành uốn
#endif
#if PLK_LOD == 0
  if(leaf_>.5){ vec3 fl_=vec3(sin(t_*4.3+p1+uv.x*5.)+.4*sin(t_*9.7+p1*1.7+uv.y*7.),.7*sin(t_*5.1+p1*1.3+uv.y*6.),cos(t_*4.7+p1+uv.x*4.)); lp_+=fl_*(.006+.012*_aux.y)*k; } // lá rung
#endif
}
mat2 rt_=mat2(iR.x,-iR.y,iR.y,iR.x); lp_.xz=rt_*lp_.xz; transformed=iP.xyz+lp_;`;
const V_NRM = `objectNormal.xz=mat2(iR.x,-iR.y,iR.y,iR.x)*objectNormal.xz;`;
const IGN2 = `float ign2(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); } float hsh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
// nhiễu bám vào mặt lá, cỡ hạt luôn xấp xỉ một điểm ảnh: lá ở xa vẫn lốm đốm sáng tối như thật, không bết thành mảng và không nhấp nháy khi di chuyển
float leafN(vec2 u,float fp,float s){ float l=log2(.8/max(fp,1e-6)), b=floor(l), a0=hsh(floor(u*exp2(b))+s), a1=hsh(floor(u*exp2(b+1.))+s*1.7); return mix(a0,a1,l-b); }
// màu lá ngoài đời nhạt và ngả ô liu: lớp sáp trên mặt lá phản chiếu trời làm màu xanh dịu đi
uniform vec4 uLeaf; vec3 leafC(vec3 c){ float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l)*vec3(.98,1.02,.88),c,uLeaf.x)*uLeaf.y,0.); return c/(1.+max(0.,dot(c,vec3(.2126,.7152,.0722))-.065)*7.5); }   // lá non rất sáng thì ghìm lại, tránh cháy trắng dưới nắng`;
// pháp tuyến ảnh theo khung tiếp tuyến suy từ đạo hàm màn hình
const TBN = `vec3 p1=dFdx(vViewPosition),p2=dFdy(vViewPosition); vec2 d1=dFdx(vU),d2=dFdy(vU); vec3 a1=cross(p2,N0),b1=cross(N0,p1),X=a1*d1.x+b1*d2.x,Y=a1*d1.y+b1*d2.y; float m=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-20));`;

export class Plants {
  constructor(scene, assets) {
    this.scene = scene; this.as = assets; this.pool = {}; this.near = []; this.q = 1; this.org = new T.Vector3(1e9, 0, 0); this.fr = new T.Frustum(); this.m4 = new T.Matrix4(); this.sph = new T.Sphere(); this.now = 0; this.on = true;
    this.sp = {}; SPECIES.forEach((s, i) => { this.sp[s.id] = { ...s, i, state: 'idle', used: 0 }; });
    const g = () => ({ value: null }); this.u = { uLA: g(), uLN: g(), uBA: g(), uBN: g(), uIA: g(), uIN: g(), uSz: { value: SPECIES.map(s => new T.Vector4(s.R, s.H, s.imp, 0)) }, uImpR: { value: LODS[2] }, uLeaf: { value: new T.Vector4(.86, 1.04, 0, 0) }, uRho: { value: Array.from({ length: 32 }, (_, i) => new T.Vector4(...[0, 1, 2, 3].map(k => RHO.leaf[i * 4 + k] ?? .5))) } }; this.materials(); this.far();
  }
  async load(size, aniso) {
    const s = size >= 2048 ? ['512', '1k', '256'] : size >= 1024 ? ['256', '512', '256'] : ['256', '512', '128'], V = 'textures/vegetation/', C = T.ClampToEdgeWrapping, a = Math.min(aniso, 8); if (this.size === s.join()) return; const old = this.ids;
    const L = [['uLA', 'leaf_a_' + s[0], { aniso: a, wrap: C, fb: () => leafFallback(LAYERS.leaf) }], ['uLN', 'leaf_n_' + s[0], { aniso: a, wrap: C }], ['uBA', 'bark_a_' + s[1], { aniso: a, fb: () => flat([112, 92, 74, 128], LAYERS.bark, true) }], ['uBN', 'bark_n_' + s[1], { aniso: a }], ['uIA', 'imp_a_' + s[2], { aniso: 2, wrap: C, pri: 2, fb: () => leafFallback(LAYERS.imp, true) }], ['uIN', 'imp_n_' + s[2], { aniso: 2, wrap: C, pri: 2 }]];
    const t = await Promise.all(L.map(([, id, o]) => this.as.texture(V + id, { pri: 3, ...o }))); L.forEach(([k], i) => this.u[k].value = t[i]); this.size = s.join(); this.ids = L.map(x => V + x[1]); if (old) for (const id of old) this.as.release(id);
  }

  materials() {
    const um = this.u, mk = lod => ({ key: 'plant' + lod, uniforms: um, defines: `#define PLK_FOLIAGE\n#define PLK_LOD ${lod}\n#define PLK_GH max(vC.w,0.)\n`, vPars: V_INST, vNormal: V_NRM, vBegin: V_POS,
      fPars: `uniform highp sampler2DArray uLA,uBA; uniform mediump sampler2DArray uLN,uBN; uniform vec4 uRho[32]; float rhoOf(int i){ return uRho[i>>2][i&3]; } flat varying int vL; varying vec2 vU; varying vec4 vC; flat varying vec2 vF; ${IGN2}`,
      fSurf: `
if(abs(vF.x)<.999){ float h=ign2(gl_FragCoord.xy+17.); if(vF.x>=0.?h>=vF.x:h<-vF.x) discard; } float hv=vF.y; vec3 c,N0=normalize(vNormal);
if(vL>=128){ vec3 q=vec3(vU,float(vL-128)); vec4 t=texture(uLA,q,-1.15); float fp=max(length(dFdx(vU)),length(dFdy(vU))), ml=smoothstep(.2,2.4,log2(fp*512.)-1.15), hn=leafN(vU,fp,floor(vC.y*61.)), hm=leafN(vU+.37,fp,floor(vC.y*47.)+9.), a=t.a, th=mix(.45,rhoOf(vL-128)*(.50+.95*hn),ml);
#ifdef PLK_A2C
 a=clamp((a-th)/max(fwidth(a),.04)+.5,0.,1.); if(a<.03) discard; diffuseColor.a=a;
#else
 if(a<th) discard;
#endif
 c=t.rgb; vec2 n=texture(uLN,q,-1.15).ra*2.-1.; ${TBN} n+=(vec2(hn,hm)-.5)*1.15*ml; normal=normalize(N0-(X*n.x+Y*n.y)*m*.60);
 vec3 tn=mix(vec3(1.03,1.02,.82),vec3(.80,1.,.94),hv); c*=tn*(.86+.28*fract(hv*7.3+vC.y*3.1))*mix(1.,.76+.48*hm,ml); if(vL<136) c*=vec3(1.02,1.42,.86); c=leafC(c); if(vL>=234&&vL<238) c*=.52; float ao=(.56+.44*vC.x)*mix(1.,.76+.40*hn,ml); gAO=min(ao,1.); roughnessFactor=mix(.70,.45,uWet); gSpecO=ao*.5;
 gTrans=c*vec3(1.06,1.28,.56)*mix(.42,.74,vC.x); }
else { vec3 q=vec3(vU,float(vL)); c=texture(uBA,q).rgb; vec2 n=texture(uBN,q).ra*2.-1.; ${TBN} normal=normalize(N0-(X*n.x+Y*n.y)*m*.9); float gb=smoothstep(0.,.55,vC.w); gAO=(.30+.70*vC.x)*mix(.40,1.,gb); c*=mix(vec3(.80,.62,.50),vec3(1.),smoothstep(.05,.85,vC.w)); roughnessFactor=mix(.88,.5,uWet*.7); c*=mix(1.,.62,uWet); }
diffuseColor.rgb=c;` });
    this.spec = [0, 1, 2].map(mk); this.mat = this.spec.map(o => standard({ side: T.DoubleSide }, o)); const o = { ...this.spec[2], castPars: `uniform highp sampler2DArray uLA; uniform vec4 uRho[32]; float rhoOf(int i){ return uRho[i>>2][i&3]; } flat varying int vL; varying vec2 vU; varying vec4 vC;`, castDiscard: `if(vL>=128){ float ml=max(0.,.5*log2(max(dot(dFdx(vU),dFdx(vU)),dot(dFdy(vU),dFdy(vU)))*262144.)); if(texture(uLA,vec3(vU,float(vL-128))).a<mix(.45,rhoOf(vL-128),smoothstep(.6,3.2,ml))) discard; }` }; this.cast = caster(o);
  }
  inst(cap, n = 3) { return Array.from({ length: n }, () => { const a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); return a; }); }
  // lưới từ GLB: mỗi mức chi tiết là một lệnh vẽ cho mọi cây cùng loài
  build(s, M) {
    const P = { lod: [], sh: [] }, CAP = [60, 260, 520], SCAP = [0, 180, 420]; M.lods.slice(0, 3).forEach((L, l) => {
      const src = L[0].geometry, uvS = L[0].userData.uvS || (L[0].parent && L[0].parent.userData.uvS) || 1, S = L[0].getWorldScale(new T.Vector3()).x, uv0 = src.attributes.uv, uv = new Float32Array(uv0.count * 2); for (let i = 0; i < uv0.count; i++) { uv[i * 2] = uv0.getX(i) * uvS; uv[i * 2 + 1] = uv0.getY(i) * uvS; } const uvA = new T.BufferAttribute(uv, 2);
      const mk = (cap, mat, sh) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', src.attributes.position); g.setAttribute('normal', src.attributes.normal); g.setAttribute('uv', uvA); g.setAttribute('_aux', src.attributes._aux); g.setIndex(src.index); const [a, b, c] = this.inst(cap); g.setAttribute('iP', a); g.setAttribute('iR', b); g.setAttribute('iV', c); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.position.set(this.org.x < 1e8 ? this.org.x : 0, 0, this.org.z); if (sh) { m.layers.set(CAST); m.userData.cast = mat; } this.scene.add(m); return { m, a, b, c, cap, n: 0, S, tris: src.index.count / 3 }; };
      P.lod.push(mk(CAP[l], this.mat[l])); P.sh.push(l ? mk(SCAP[l], this.cast, 1) : null);
    }); return this.pool[s.id] = P;
  }
  need(s) { // gọi khi loài này có mặt quanh người chơi
    s.used = this.now; if (s.state !== 'idle') return; s.state = 'loading'; this.as.model('models/vegetation/' + s.id, { pri: 6 }).then(M => { if (!M || !M.lods.length || !M.lods[0][0].geometry.attributes._aux) { s.state = 'failed'; return; } while (M.lods.length < 3) M.lods.push(M.lods[M.lods.length - 1]); this.build(s, M); s.state = 'ready'; this.u.uSz.value[s.i].w = 1; });
  }
  drop(s) { const P = this.pool[s.id]; if (P) for (const L of [...P.lod, ...P.sh]) if (L) { this.scene.remove(L.m); L.m.geometry.dispose(); } delete this.pool[s.id]; this.u.uSz.value[s.i].w = 0; s.state = 'idle'; this.as.release('models/vegetation/' + s.id); }

  far() { // cây ở xa: mặt phẳng quay về camera, ảnh theo hướng nhìn. Loài chưa tải lưới thì dùng ảnh này ở mọi khoảng cách.
    const n = SPECIES.length; this.icap = 30000; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); [this.ia, this.ib, this.ic] = this.inst(this.icap); g.setAttribute('iP', this.ia); g.setAttribute('iR', this.ib); g.setAttribute('iV', this.ic); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    this.imp = new T.Mesh(g, standard({ side: T.DoubleSide }, { key: 'plantimp', uniforms: this.u, defines: '#define PLK_FOLIAGE\n#define PLK_GH 4.\n#define NSP ' + n + '\n', vPars: `attribute vec4 iP,iR,iV; uniform vec4 uSz[NSP]; uniform float uImpR; varying vec2 vU; flat varying vec4 vI; varying vec3 vR3; varying vec3 vD3; flat varying float vHv,vFd;`,
      vBegin: `vec3 cc_=cameraPosition-modelMatrix[3].xyz, dv_=cc_-iP.xyz; float dd_=length(dv_.xz); vec2 d_=dv_.xz/max(dd_,.01); vec4 sz_=uSz[int(iR.z+.5)]; float near_=uImpR*clamp(sz_.y*iP.w/11.,sz_.y<3.?.30:.72,1.35); vFd=sz_.w<.5?1.:clamp((dd_-near_)/(near_*${FADE}),0.,1.); vec2 lc_=vec2(d_.x*iR.x-d_.y*iR.y,d_.x*iR.y+d_.y*iR.x); float az_=atan(-lc_.y,lc_.x)/6.2831853*8.; az_=az_<0.?az_+8.:az_; float f0_=floor(az_); vI=vec4(sz_.z+mod(f0_,8.),sz_.z+mod(f0_+1.,8.),az_-f0_,mix(.90,.64,sz_.w<.5?1.:smoothstep(90.,210.,dd_))); vR3=vec3(d_.y,0.,-d_.x); vD3=vec3(d_.x,0.,d_.y); vU=vec2(position.x*.5+.5,position.y); vHv=iR.w; float s_=iP.w*step(.001,vFd), h_=position.y*sz_.y*s_, sw_=sin(uTime*.83+iP.x*.071+iP.z*.093)*uWind*.0009*h_*position.y; transformed=iP.xyz+vR3*(position.x*sz_.x*s_*iV.x+sw_)+vec3(iV.z*h_,h_,iV.w*h_);`,
      fPars: `uniform highp sampler2DArray uIA; uniform mediump sampler2DArray uIN; varying vec2 vU; flat varying vec4 vI; varying vec3 vR3,vD3; flat varying float vHv,vFd; ${IGN2}`,
      fSurf: `if(vFd<.999&&ign2(gl_FragCoord.xy+17.)<1.-vFd) discard; vec4 a=texture(uIA,vec3(vU,vI.x),-.7),b=texture(uIA,vec3(vU,vI.y),-.7); float k=smoothstep(.2,.8,vI.z), fp=max(length(dFdx(vU)),length(dFdy(vU))), ml=smoothstep(-1.5,1.6,log2(fp*256.)), hn=leafN(vU,fp,floor(vHv*61.)), hm=leafN(vU+.37,fp,floor(vHv*47.)+9.); vec4 t=mix(a,b,k); float al=t.a, th=.42*mix(1.,.45+1.1*hn,ml*.8);
#ifdef PLK_A2C
al=clamp((al-th)/max(fwidth(al),.04)+.5,0.,1.); if(al<.03) discard; diffuseColor.a=al;
#else
if(al<th) discard;
#endif
vec2 n=mix(texture(uIN,vec3(vU,vI.x)).ra,texture(uIN,vec3(vU,vI.y)).ra,k)*2.-1.; n+=(vec2(hn,hm)-.5)*.8*ml; n*=min(1.,.98/max(length(n),.01)); vec3 Nw=normalize(vR3*n.x*1.05+vec3(0.,n.y*.85+.28,0.)+vD3*(sqrt(max(0.,1.-dot(n,n)))*.55+.10)); normal=normalize((viewMatrix*vec4(Nw,0.)).xyz); vec3 c=t.rgb*mix(vec3(1.03,1.02,.82),vec3(.80,1.,.94),vHv)*(.90+.18*fract(vHv*7.3))*mix(1.,.78+.44*hm,ml); { float gn=smoothstep(.0,.06,c.g-max(c.r,c.b)*1.02); if(vI.x<24.) c=mix(c,c*vec3(1.02,1.42,.86),step(c.r,c.g*1.35)); c=mix(c*.62,leafC(c)*.86,gn)*vI.w; if(vI.x>=168.&&vI.x<176.) c*=.60; } float ao=.62+.38*smoothstep(.0,.55,vU.y); gAO=ao; gSpecO=.35; roughnessFactor=.7; gTrans=c*vec3(1.10,1.34,.52)*.6; diffuseColor.rgb=c;` })); this.imp.frustumCulled = false; this.imp.visible = false; this.scene.add(this.imp);
    // tán cây và gốc cây trong ảnh nhìn từ trên: bóng râm khuếch tán, lá rụng, đất tối quanh gốc
    const cg = new T.InstancedBufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); cg.setIndex([0, 2, 1, 0, 3, 2]); [this.ca] = this.inst(4000, 1); cg.setAttribute('iP', this.ca); cg.instanceCount = 0; cg.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    this.can = new T.Mesh(cg, null); this.can.frustumCulled = false; this.can.layers.set(GML); this.can.material = this.can.userData.gm = gmMat({ blending: T.CustomBlending, eq: T.MaxEquation, vPars: 'attribute vec4 iP; varying vec2 vQ; varying float vRr;', vBegin: 'vQ=position.xz; vRr=iP.w; transformed=iP.xyz+vec3(position.x,4.,position.z)*vec3(iP.w,1.,iP.w);', fPars: 'varying vec2 vQ; varying float vRr;', body: 'float d=length(vQ), m=d*vRr; o=vec4(0.,0.,smoothstep(1.,.35,d)*.9+1.2*exp(-m*m*1.6),-1000.);' }); this.scene.add(this.can);
  }
  a2c(on) { if (this.a2 === on) return; this.a2 = on; for (const m of [...this.mat, this.imp.material]) { m.alphaToCoverage = on; m.defines = m.defines || {}; if (on) m.defines.PLK_A2C = 1; else delete m.defines.PLK_A2C; m.needsUpdate = true; } }
  pick(kind, seed) { const L = KIND[kind] || KIND[1], h = hash(seed, 77); let q = L[L.length - 1]; for (const c of L) if (h < c[2]) { q = c; break; } return this.sp[q[0]] ? q : ['broad', .7, 1]; }

  // gom cây từ các ô đang nạp; mỗi cây có chiều cao, bề ngang, độ nghiêng, mật độ tán và sắc độ riêng
  refill(chunks, cam) {
    const ox = Math.round(cam.x / 64) * 64, oz = Math.round(cam.z / 64) * 64; this.org.set(ox, 0, oz); const N = this.near = [], a = this.ia.array, b = this.ib.array, v = this.ic.array, ca = this.ca.array; let n = 0, k = 0; const R = Math.min(330, LODS[2] * this.q * 1.6);
    for (const c of chunks) { const t = c.trees; if (!t) continue; const nr = Math.abs(c.cx - cam.x) < 128 + R && Math.abs(c.cz - cam.z) < 128 + R; for (let i = 0; i < t.length; i += 6) {
      const x = t[i], z = t[i + 2], sd = (x * 7.3 | 0) * 31 + (z * 5.1 | 0), q = this.pick(t[i + 5], sd), s = this.sp[q[0]], gr = hash(sd, 11), sc = t[i + 3] * q[1] * (.80 + .42 * gr), ro = t[i + 4], hv = hash(sd, 5), sx = .86 + .30 * hash(sd, 6), dn = .74 + .26 * Math.min(1, gr * .7 + hash(sd, 8) * .6), le = .055 * hash(sd, 9), la = hash(sd, 10) * 6.283, lx = Math.cos(la) * le, lz = Math.sin(la) * le, cs = Math.cos(ro), sn = Math.sin(ro);
      if (n < this.icap) { const o = n * 4; a[o] = x - ox; a[o + 1] = t[i + 1]; a[o + 2] = z - oz; a[o + 3] = sc; b[o] = cs; b[o + 1] = sn; b[o + 2] = s.i; b[o + 3] = hv; v[o] = sx; v[o + 1] = dn; v[o + 2] = lx; v[o + 3] = lz; n++; }
      if (nr) { N.push({ x, y: t[i + 1], z, sc, c: cs, s: sn, hv, sx, dn, lx, lz, sp: s, R: Math.max(s.H * .5, s.R * sx) * sc }); if (k < 4000 && s.H * sc > 2) { const o = k++ * 4; ca[o] = x - ox; ca[o + 1] = t[i + 1]; ca[o + 2] = z - oz; ca[o + 3] = Math.max(1.6, s.R * sc * sx * .86); } }
    } }
    this.imp.position.set(ox, 0, oz); this.can.position.copy(this.imp.position); this.imp.geometry.instanceCount = this.nFar = n; this.imp.visible = this.on && n > 0; this.can.geometry.instanceCount = k; for (const q of [this.ia, this.ib, this.ic, this.ca]) { q.clearUpdateRanges(); q.addUpdateRange(0, (q === this.ca ? k : n) * 4); q.needsUpdate = true; }
    for (const id in this.pool) for (const L of [...this.pool[id].lod, ...this.pool[id].sh]) if (L) L.m.position.set(ox, 0, oz);
  }
  // xem riêng một cây ở một mức cố định (trang asset-viewer). lod 3 là ảnh nhìn xa
  solo(id, lod = 0) {
    this.only = id ? lod : null; this.org.set(0, 0, 0); this.near = []; this.imp.position.set(0, 0, 0); this.imp.geometry.instanceCount = this.nFar = 0; this.imp.visible = false; for (const k in this.pool) for (const L of [...this.pool[k].lod, ...this.pool[k].sh]) if (L) L.m.position.set(0, 0, 0); if (!id) return; const s = this.sp[id]; this.near = [{ x: 0, y: 0, z: 0, sc: 1, c: 1, s: 0, hv: .5, sx: 1, dn: 1, lx: 0, lz: 0, sp: s, R: Math.max(s.H, s.R) }];
    if (lod === 3) { const put = (q, v) => { q.array.set(v, 0); q.clearUpdateRanges(); q.needsUpdate = true; }; put(this.ia, [0, 0, 0, 1]); put(this.ib, [1, 0, s.i, .5]); put(this.ic, [1, 1, 0, 0]); this.imp.geometry.instanceCount = 1; this.imp.visible = true; }
  }
  // mỗi khung hình: chọn mức chi tiết và loại cây ngoài tầm nhìn
  update(cam, dt = 0) {
    this.now += dt; const p = cam.position, F = this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), P = this.pool, S = this.sph, ox = this.org.x, oz = this.org.z, D = LODS.map(v => v * this.q), W = 1 + FADE; this.u.uImpR.value = D[2];
    for (const id in P) for (const L of [...P[id].lod, ...P[id].sh]) if (L) L.n = 0;
    const put = (L, t, f) => { if (L.n >= L.cap) return; const o = L.n++ * 4, a = L.a.array, b = L.b.array, c = L.c.array; a[o] = t.x - ox; a[o + 1] = t.y; a[o + 2] = t.z - oz; a[o + 3] = t.sc * L.S; b[o] = t.c; b[o + 1] = t.s; b[o + 2] = t.hv; b[o + 3] = f; c[o] = t.sx; c[o + 1] = t.dn; c[o + 2] = t.lx; c[o + 3] = t.lz; };
    if (this.on) for (const t of this.near) {
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), h = t.sp.H * t.sc, k = Math.min(1.35, Math.max(t.sp.H < 3 ? .3 : .72, h / 11)), d0 = D[0] * k, d1 = D[1] * k, d2 = D[2] * k; if (d > d2 * W && this.only == null) continue; this.need(t.sp); const Q = P[t.sp.id]; if (!Q) continue; if (this.only != null) { put(Q.sh[1], t, 1); if (this.only < 3) put(Q.lod[this.only], t, 1); else this.u.uSz.value[t.sp.i].w = 0; continue; }
      if (d < 40 * this.q + 8) put(Q.sh[1], t, 1); else if (d < 130) put(Q.sh[2], t, 1);
      S.center.set(t.x, t.y + h * .5, t.z); S.radius = t.R; if (!F.intersectsSphere(S)) continue; const e0 = d0 * W, e1 = d1 * W, e2 = d2 * W;
      if (d < d0) put(Q.lod[0], t, 1); else if (d < e0) { const f = (d - d0) / (e0 - d0); put(Q.lod[0], t, 1 - f); put(Q.lod[1], t, Math.min(-.0001, f - 1)); } else if (d < d1) put(Q.lod[1], t, 1); else if (d < e1) { const f = (d - d1) / (e1 - d1); put(Q.lod[1], t, 1 - f); put(Q.lod[2], t, Math.min(-.0001, f - 1)); } else if (d < d2) put(Q.lod[2], t, 1); else if (d < e2) put(Q.lod[2], t, 1 - (d - d2) / (e2 - d2));
    }
    this.stat = [0, 0, 0]; for (const id in P) { P[id].lod.forEach((L, i) => this.stat[i] += L.n); for (const L of [...P[id].lod, ...P[id].sh]) if (L) { L.m.geometry.instanceCount = L.n; L.m.visible = L.n > 0; if (L.n) for (const q of [L.a, L.b, L.c]) { q.clearUpdateRanges(); q.addUpdateRange(0, L.n * 4); q.needsUpdate = true; } } }
    for (const id in P) if (this.now - this.sp[id].used > 45) this.drop(this.sp[id]);
  }
}
