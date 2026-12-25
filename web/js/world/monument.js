// Khối điêu khắc và mặt sân của địa danh (GLB dựng bởi tools/landmarks): một lưới ba mức, một lệnh vẽ. Chỉ tải khi người chơi tới gần.
import { T, NEAR, standard, caster, castShadow } from '../gfx/shader.js';
import { MU, MAT_FN } from '../gfx/mats.js';
import { gmMat, onGround } from '../gfx/groundmap.js';
import { flat } from '../assets/assets.js';
import { QT, PD } from './patch.js';

const NL = 6, SITES = [{ id: 'quang_truong', x: QT.x, y: QT.y, z: QT.z, a: QT.a, r: 1100 }, { id: 'thap_phu_dong', x: PD.x, y: PD.y, z: PD.z, a: PD.a, r: 900 }];
const VP = `attribute vec4 _vm; flat varying ivec3 vT; varying vec2 vU; varying float vA; varying vec3 vO,vWN; flat varying vec3 vON;`;
const VN = `vWN=normalize(mat3(modelMatrix)*normal);`;
const VB = `vT=ivec3(int(_vm.x+.5),int(_vm.z+.5),int(_vm.w+.5)); vA=_vm.y/255.; vU=uv; vO=position*64.; vON=normal;`;
// mã chất liệu: 0 đồng, 1 phù điêu, 2 đá trắng trơn, 3 đá bệ tượng, 4 granit đỏ, 5 granit xám, 6 đá khắc thư, 7 bazan, 8 chậu men, 9 sân lát, 10 đất trồng, 11 đồng vàng (vành phù điêu, mặt chiêng), 12 đá granit khối
const FP = `uniform highp sampler2DArray uLA; uniform mediump sampler2DArray uLN; uniform sampler2D uNoise; flat varying ivec3 vT; varying vec2 vU; varying float vA; varying vec3 vO,vWN; flat varying vec3 vON; ${MAT_FN}
float jnt(float d,float w){ float f=fwidth(d)+1e-5; return (1.-smoothstep(w-f*.5,w+f,d))*min(1.,w/f*1.6); }`;
const FS = `int k=vT.x; vec3 N=normalize(vWN)*(gl_FrontFacing?1.:-1.),Nw=N,c=vec3(.5),an=abs(vON); float ro=.8,me=0.,ao=vA,dst=length(vW-cameraPosition),nk=1.-smoothstep(14.,70.,dst);
vec2 q=an.y>.6?vO.xz:an.x>an.z?vO.zy:vO.xy, dx=dFdx(q),dy=dFdy(q); vec4 n0=texture2D(uNoise,q*.061),n1=texture2D(uNoise,q*.37),n2=texture2D(uNoise,q*2.3); float sp=mix(.5,texture2D(uNoise,q*7.7).g,nk);
if(k==1){ vec4 t=texture(uLA,vec3(vU,float(vT.y)),-.5); vec2 n=texture(uLN,vec3(vU,float(vT.y)),-.5).ra*2.-1.; c=t.rgb*(.99+.17*n0.g); ao*=t.a*t.a; Nw=bumpN(N,n*1.05+(n2.rg-.5)*.16*nk,vU,vW); ro=.80; }
else if(k==9){ // sân: ô granit 0,6 m, cứ 7,2 m có dải đỏ, mỗi viên đậm nhạt khác nhau
  vec2 g=q/7.2, gf=(g-floor(g))*7.2, t=q/.6, id=floor(t), e=.3-abs(fract(t)-.5)*.6; float far=smoothstep(30.,140.,dst), bw=fwidth(gf.x)+fwidth(gf.y), rd=max(1.-smoothstep(.6-bw*.2,.6+bw*.4,gf.x),1.-smoothstep(.6-bw*.2,.6+bw*.4,gf.y)); rd=mix(rd,max(rd,0.),1.-far); float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453); c=mix(vec3(.355,.334,.307),vec3(.18,.089,.061),rd)*mix(.88+.24*h,1.,far)*(.86+.30*n0.g)*(.90+.20*sp); c*=1.-.24*smoothstep(.55,.85,n1.r*.6+n0.b*.5);
  float j=jnt(min(e.x,e.y),.004); c*=1.-.55*j*(1.-far); ro=mix(.33,.53,n1.g)-.075*rd;
  // Mặt sân đá mài, cạnh viên phản sáng nhẹ và tiếp giáp bậc thềm sẫm hơn.
  vec2 bev=sign(fract(t)-.5)*(1.-smoothstep(.0,.014,e))*nk;
  Nw=normalize(N+vec3(bev.x*.075,0.,bev.y*.075)+(n2.rgb-.5)*.038*nk);
  ao*=.79+.21*smoothstep(.0,.36,abs(q.y-15.)+max(0.,abs(q.x)-30.));
   float pd=uWet*smoothstep(.60,.42,n0.r*.6+n1.b*.4); ro=mix(ro,.05,pd); c*=mix(1.,.55,uWet*.8); }
else if(k==0){ // đồng nâu đỏ, chỗ lõm tối, chỗ nhô sáng bóng hơn
  float w=texture2D(uNoise,vec2(q.x*.9,q.y*.12)).g; c=mix(vec3(.34,.125,.066),vec3(.45,.20,.115),smoothstep(.45,.8,n1.g)); c=mix(c,vec3(.065,.052,.044),.62*(1.-ao)+.18*smoothstep(.62,.85,w)); me=.88; ro=mix(.34,.50,n1.r)+.10*(1.-ao); Nw=bumpN(N,(n2.rg-.5)*.10*nk,q,vW); }
else if(k==3||k==6){ bool d=k==6; Mt m=mtx(d?M_CONCRETE:M_BASALT,q*.8,dx*.8,dy*.8); vec3 av=textureLod(uMA,vec3(.5,.5,float(d?M_CONCRETE:M_BASALT)),12.).rgb; float r=dot(m.c/max(av,vec3(.004)),vec3(.3,.5,.2)); c=(d?vec3(.43,.365,.265):vec3(.068,.091,.105))*mix(1.,r,.55)*(.74+.52*n1.g)*(.88+.24*n0.r); Nw=bumpN(N,(m.n*(d?.7:1.)+(n1.ba-.5)*.5)*mix(.35,1.,nk),q,vW); ro=d?.78:.66;
  if(vT.y==5){ vec4 t=texture(uLA,vec3(vU,5.),-.4); vec2 n=texture(uLN,vec3(vU,5.),-.4).ra*2.-1.; float l=1.-t.a; if(d){ c*=1.-1.3*l; Nw=bumpN(N,n*.8,vU,vW); } else { c=mix(c,vec3(.067,.078,.083),.55*(1.-l)); c=mix(c,vec3(.62,.145,.055),smoothstep(.15,.6,l)); me=l*.45; ro=mix(ro,.42,l); Nw=normalize(mix(Nw,bumpN(N,n,vU,vW),.35+.65*l)); } } }   /* chữ đồng đỏ gắn nổi trên đá xám xanh */
else if(k==4){ c=vec3(.190,.062,.044)*(.72+.56*sp)*(.86+.28*n1.g); ro=.20+.16*n1.r; vec2 t=q/vec2(1.2,.6), e=.5-abs(fract(t)-.5); c*=1.-.5*jnt(min(e.x*1.2,e.y*.6),.003)*nk; }
else if(k==5){ c=vec3(.285,.275,.262)*(.74+.52*sp)*(.84+.32*n1.g); ro=.52; }
else if(k==7){ vec4 v=texture2D(uNoise,vec2(q.x*.55+dot(vON.xz,vec2(3.7,1.3)),q.y*.055)), g=texture2D(uNoise,q*1.15); c=vec3(.082,.080,.082)*(.60+.55*v.g+.35*g.r)*(.8+.4*sp); c=mix(c,vec3(.150,.155,.105),.45*smoothstep(.58,.80,g.b*.6+n1.r*.5+N.y*.12)); Nw=bumpN(N,((g.rg-.5)*.55+(n2.ba-.5)*.30)*mix(.4,1.,nk),q,vW); ro=.80; }   // trụ bazan: thớ dọc, địa y xám xanh
else if(k==8){ c=vec3(.060,.082,.084)*(.75+.5*n1.g); ro=.28+.2*n2.r; }
else if(k==11){ float h=1.; vec2 n=vec2(0.); if(vT.z==1){ vec4 t=texture(uLA,vec3(vU,float(vT.y)),-.5); n=texture(uLN,vec3(vU,float(vT.y)),-.5).ra*2.-1.; h=clamp(t.a*1.15-.08,0.,1.); } float w=texture2D(uNoise,vec2(q.x*1.1,q.y*.16)).g; h*=mix(.62,1.,ao); c=mix(vec3(.040,.026,.015),mix(vec3(.27,.150,.052),vec3(.40,.245,.092),smoothstep(.4,.75,n1.g)),h*h); c=mix(c,vec3(.085,.075,.040),.45*smoothstep(.56,.80,w)); me=.62; ro=.40+.22*(1.-h)+.10*n1.r; Nw=bumpN(N,n*1.15+(n2.rg-.5)*.14*nk,vT.z==1?vU:q,vW); ao*=mix(.6,1.,h); }
else if(k==12){ vec2 t=q/vec2(.92,.56); t.x+=.5*mod(floor(t.y),2.); vec2 e=.5-abs(fract(t)-.5), id=floor(t); float hh=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), w=texture2D(uNoise,vec2(q.x*.8+vON.x*3.,q.y*.045)).g; c=vec3(.158,.142,.124)*(.70+.42*hh)*(.66+.70*sp)*(.80+.40*n1.g); c*=1.-.52*smoothstep(.46,.78,w); c*=1.-.45*jnt(min(e.x*.92,e.y*.56),.006)*nk; ro=.62; Nw=bumpN(N,(n2.rg-.5)*.22*nk,q,vW); }
else if(k==10){ Mt m=mtx(M_RED,q,dx,dy); c=m.c*.8; ro=.95; }
else { c=vec3(.52,.525,.505)*(.78+.40*n1.g)*(.86+.26*sp); c*=1.-.30*smoothstep(.55,.85,texture2D(uNoise,vec2(q.x*.9,q.y*.05)).g); ro=.82; }
if(k!=9){ c*=mix(1.,.62,uWet*(1.-me)); ro=mix(ro,ro*.45,uWet); } gAO=ao; gSpecO=mix(.35,1.,ao); diffuseColor.rgb=clamp(c,vec3(.004),vec3(.92)); roughnessFactor=clamp(ro,.04,1.); metalnessFactor=me; normal=normalize((viewMatrix*vec4(Nw,0.)).xyz);`;

export class Monuments {
  constructor(scene, assets, tx) { this.scene = scene; this.as = assets; this.k = 1; this.S = SITES.map(s => ({ ...s, st: 0 })); this.u = { uLA: { value: flat([190, 190, 184, 255], NL, true) }, uLN: { value: flat([128, 128, 128, 128], NL) }, uNoise: { value: tx.noise }, ...MU }; }
  set(q) { this.q = q; if (this.size) this.tex(); }
  async tex() { const s = this.q.tex >= 1024 ? '1k' : '512', old = this.size; if (old === s) return; this.size = s; const id = (c, z) => `textures/landmarks/quang_truong_${c}_${z}`, o = { aniso: this.q.aniso, wrap: T.ClampToEdgeWrapping, pri: 5 }, [a, n] = await Promise.all([this.as.texture(id('a', s), { ...o, fb: () => flat([190, 190, 184, 255], NL, true) }), this.as.texture(id('n', s), { ...o, fb: () => flat([128, 128, 128, 128], NL) })]); this.u.uLA.value = a; this.u.uLN.value = n; if (old) for (const c of 'an') this.as.release(id(c, old)); }
  async load(s) {
    s.st = 1; this.tex(); const M = await this.as.model('models/landmarks/' + s.id, { pri: 5 }); if (!M) return; const o = { key: 'diadanh', uniforms: this.u, vPars: VP, vNormal: VN, vBegin: VB, vEnd: `if(_vm.x>8.5&&_vm.x<9.5) gl_Position.z-=2.*${NEAR.toFixed(2)}*(.03/gl_Position.w+.004);`, fPars: FP, fSurf: FS }; this.mat ||= standard({ side: T.DoubleSide }, o); this.cast ||= caster({}, T.FrontSide); this.gm ||= gmMat({ body: 'o.g=1.;' });
    s.lod = M.lods.map(L => { const m = new T.Mesh(L[0].geometry, this.mat), S = L[0].getWorldScale(new T.Vector3()).x; m.position.set(s.x, s.y, s.z); m.rotation.y = s.a; m.scale.setScalar(S); m.updateMatrix(); m.matrixAutoUpdate = false; m.visible = false; castShadow(m, this.cast); this.scene.add(m); return m; }); onGround(s.lod[s.lod.length - 1], this.gm); s.st = 2; this.dirty = true;
  }
  update(cam) { for (const s of this.S) { const d = Math.hypot(cam.position.x - s.x, cam.position.z - s.z, (cam.position.y - s.y) * .6); if (!s.st && d < s.r) this.load(s).catch(e => this.as.fail('địa danh/' + s.id, e)); if (s.st !== 2) continue; const k = this.k, l = d < 58 * k ? 0 : d < 190 * k ? 1 : 2; s.lod.forEach((m, i) => { m.visible = i === Math.min(l, s.lod.length - 1) && d < s.r * 1.6; }); } }
}
