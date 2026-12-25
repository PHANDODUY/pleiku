// Mây khối: dò tia qua lớp mây thật trong không gian 3 chiều, kết quả ghi vào một ảnh toàn cảnh bầu trời.
// Mỗi khung hình chỉ tính vài hàng nên điện thoại cũng kham được. Ba ảnh luân phiên và hoà dần để mây trôi mượt.
import { T, G, SKY_FN } from './shader.js';
import { quad } from './quad.js';

const NOISE = /* glsl */`
vec3 h33(vec3 p,float per){ p=mod(p,per); p=fract(p*vec3(.1031,.1030,.0973)+.017); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float worley(vec3 x,float f){ x*=f; vec3 i=floor(x),w=fract(x); float d=1.; for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++) for(int c=-1;c<=1;c++){ vec3 g=vec3(a,b,c), o=g+h33(i+g,f)-w; d=min(d,dot(o,o)); } return 1.-clamp(sqrt(d),0.,1.); }
float grad(vec3 x,float f){ x*=f; vec3 i=floor(x),w=fract(x),q=w*w*w*(w*(w*6.-15.)+10.); 
#define GR(o) dot(h33(i+o,f)*2.-1.,w-o)
 return mix(mix(mix(GR(vec3(0,0,0)),GR(vec3(1,0,0)),q.x),mix(GR(vec3(0,1,0)),GR(vec3(1,1,0)),q.x),q.y),mix(mix(GR(vec3(0,0,1)),GR(vec3(1,0,1)),q.x),mix(GR(vec3(0,1,1)),GR(vec3(1,1,1)),q.x),q.y),q.z); }
`;

export class Clouds {
  constructor(r, noise) {
    this.r = r; const S = 64, n3 = this.n3 = new T.WebGL3DRenderTarget(S, S, S, { format: T.RGBAFormat, type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false }), nt = n3.texture; nt.wrapS = nt.wrapT = nt.wrapR = T.RepeatWrapping; nt.minFilter = nt.magFilter = T.LinearFilter;   // three r170 bỏ qua lựa chọn lọc của ảnh 3D
    this.gen = quad(`uniform float uZ; varying vec2 vUv; ${NOISE}
void main(){ vec3 p=vec3(vUv,uZ); float pn=0.,a=.6; for(int i=0;i<3;i++){ pn+=grad(p,4.*exp2(float(i)))*a; a*=.5; } pn=clamp(pn*.75+.5,0.,1.);
float w1=worley(p,4.),w2=worley(p,8.),w3=worley(p,14.),w4=worley(p,20.),w5=worley(p,28.); float wf=w1*.625+w2*.25+w3*.125; float pw=clamp((pn-(wf-1.))/(1.-(wf-1.)),0.,1.); pw=clamp((pw-.35)/.6,0.,1.);
gl_FragColor=vec4(pw,w3*.55+w4*.3+w5*.15,wf,pn); }`, { uZ: { value: 0 } }); this.layer = 0;
    this.u = { uN3: { value: n3.texture }, uP: { value: new T.Vector4() }, uJ: { value: 0 }, uSunC: { value: new T.Vector3() }, uSunD: { value: new T.Vector3() }, uAmbT: { value: new T.Vector3() }, uAmbB: { value: new T.Vector3() }, uDark: { value: 0 }, uAir: { value: 2e-5 }, uG: { value: new T.Vector4() } };
    this.noise = noise; this.maps = []; this.cur = 0; this.row = 0; this.mix = 1; this.out = { uCA: { value: null }, uCB: { value: null }, uCMix: { value: 1 } };
  }
  config({ w, steps, cycle }) {
    if (this.w === w && this.steps === steps) return; for (const m of [...this.maps, this.raw]) m && m.dispose(); this.w = w; this.h = w >> 2; this.steps = steps; this.cycle = cycle; this.row = 0; this.out.uCA.value = this.out.uCB.value = null;
    [this.raw, ...this.maps] = [0, 1, 2, 3].map(i => { const t = new T.WebGLRenderTarget(this.w, this.h, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.ClampToEdgeWrapping, depthBuffer: false }); t.scissorTest = !i; return t; });
    // làm mịn hạt nhiễu của bước dò tia trước khi đưa lên bầu trời
    this.blur = quad('varying vec2 vUv; uniform sampler2D uA; uniform vec2 uTx; void main(){ vec4 s=vec4(0.); float w=0.; for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ float k=exp(-float(i*i+j*j)*.42); s+=textureLod(uA,vUv+vec2(i,j)*uTx,0.)*k; w+=k; } gl_FragColor=s/w; }', { uA: { value: this.raw.texture }, uTx: { value: new T.Vector2(1 / this.w, 1 / this.h) } });
    this.pass = quad(`varying vec2 vUv; precision highp sampler3D; uniform sampler3D uN3; uniform sampler2D uCloudW; uniform vec4 uP; uniform float uJ,uDark,uAir; uniform vec3 uSunC,uSunD,uAmbT,uAmbB; ${SKY_FN}
const float B=1350.,H=2300.,ER=6371000.;
float cov(vec2 p){ return texture2D(uCloudW,p/21000.).r*.68+texture2D(uCloudW,p/6700.+.37).g*.32; }
float covL(vec2 p){ return textureLod(uCloudW,p/21000.,4.5).r*.68+textureLod(uCloudW,p/6700.+.37,3.5).g*.32; }   /* độ phủ đã làm mịn: chỗ nào quanh đó không có mây thì không mọc đốm lẻ */
float rm(float v,float a,float b){ return clamp((v-a)/max(b-a,1e-4),0.,1.); }
// Mây tích: đáy phẳng, đỉnh vồng. c là độ dày theo bản đồ thời tiết, nhiễu 3 chiều đẩy bề mặt thành từng búi.
float dens(vec3 p,float h,bool hi){ vec2 q=p.xz+uP.xy-vec2(520.,190.)*h; float k=1.-uP.z, c=clamp((cov(q)-k)/.26,0.,1.); if(c<.004) return 0.; c*=smoothstep(-.02,.09,covL(q)-k+.01); if(c<.004) return 0.;
  vec3 s=vec3(q.x,p.y*1.1,q.y); vec4 n=textureLod(uN3,s/5200.,0.); float hh=h/mix(.62,1.,uDark), b=min(n.r*.42+n.b*.58,.86);
  float d=c*1.05-hh*1.12+(b-.60)*1.15; d*=smoothstep(0.,.10,c)*smoothstep(-.005,.035,h); if(d<=0.) return 0.;
  if(hi){ float e=textureLod(uN3,s/1500.+vec3(0.,uP.w,0.),0.).g*.62+textureLod(uN3,s/560.+vec3(uP.w,.3,0.),0.).g*.38; d-=mix(.26,.10,clamp(c*1.4-.3,0.,1.))*(1.-e)*(1.-smoothstep(.0,.5,d)); }
  return clamp(d*3.4,0.,1.)*(.7+.6*h); }
float hgt(vec3 o,vec3 d,float t){ return d.y*t+dot(d.xz,d.xz)*t*t/(2.*ER); }
float hit(vec3 d,float h){ float k=dot(d.xz,d.xz)/(2.*ER); return k<1e-10?h/max(d.y,1e-4):(-d.y+sqrt(d.y*d.y+4.*k*h))/(2.*k); }
float hg(float c,float g){ return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
void main(){
  float az=(vUv.x-.5)*6.2831853, el=vUv.y*vUv.y*1.5707963; vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)); float t0=hit(d,B),t1=min(hit(d,B+H),t0+15000.); vec3 L=vec3(0.); float T=1.;
  float ct=dot(d,uSunD), j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uJ), dz=0., wsum=0., dt=46.*exp2(floor(max(log2(t0*.0075/46.),0.)*3.)/3.), t=(floor(t0/dt)+j)*dt;
  if(t0<95000.) for(int i=0;i<${steps};i++){ if(T<.012||t>t1) break; vec3 p=d*t; float y=hgt(vec3(0.),d,t), h=(y-B)/H; p.y=y; float q=dens(p,h,true); dt=max(46.,t*.0075);
    if(q>.002){ float od=0.,st=55.,s=0.; for(int k=0;k<6;k++){ s+=st; vec3 lp=p+uSunD*(s-st*.4); float lh=(lp.y-B)/H; if(lh>1.) break; od+=dens(lp,lh,k<2)*st; st*=1.8; }
      float ext=q*.018*(1.+uDark), tau=od*.027*(1.+uDark), a=1.,b=1.,c=1.; vec3 S=vec3(0.); for(int m=0;m<4;m++){ S+=uSunC*a*exp(-tau*b)*mix(hg(ct,.80*c),hg(ct,-.18*c),.42); a*=.62; b*=.27; c*=.5; }
      S*=1.55*(1.-.42*exp(-q*7.)*(1.-.5*max(ct,0.))); S+=uAmbT*(.31+.63*h)+uAmbB*(1.-h)*.43; float e=exp(-ext*dt); L+=T*S*(1.-e); wsum+=T*(1.-e); dz+=t*T*(1.-e); T*=e; }
    else if(cov(p.xz+uP.xy)<.985-uP.z) dt*=2.; t+=dt; }
  // mây ti mỏng trên cao
  { float tc=hit(d,8600.); vec2 q=(d.xz*tc+uP.xy*1.6)/vec2(26000.,9000.); float n=texture2D(uCloudW,q).r*.6+texture2D(uCloudW,q*vec2(2.7,2.1)+.21).g*.4; float a=smoothstep(.52,.95,n)*.42*smoothstep(.02,.22,d.y); vec3 c=uSunC*(hg(ct,.72)*.9+.045)+uAmbT*.8; L+=T*c*a; T*=1.-a*.75; }
  float md=wsum>0.?dz/wsum:t0, air=exp(-md*uAir); float al=1.-T; L=mix(skyLut(d)*al,L,air); float fade=smoothstep(95000.,52000.,t0); L*=fade; T=mix(1.,T,fade); gl_FragColor=vec4(L,T); }`, { ...this.u, uCloudW: { value: this.noise }, uSkyLut: G.uSkyLut, uSunDir: G.uSunDir, uNightZ: G.uNightZ, uNightH: G.uNightH, uE0: G.uE0, uGrey: this.u.uG });
  }
  noise3() { // dựng nhiễu 3 chiều một lần, mỗi lần gọi vài lớp
    if (this.layer >= 64) return true; const r = this.r; for (let i = 0; i < 16 && this.layer < 64; i++, this.layer++) { this.gen.mat.uniforms.uZ.value = (this.layer + .5) / 64; this.gen.draw(r, this.n3, this.layer); } return this.layer >= 64;
  }
  // p: thông số mây hiện tại do sky.js đặt
  update(p, all) {
    if (all) { while (!this.noise3()); this.row = 0; } else if (!this.noise3()) return; let left = all ? this.h : Math.max(1, Math.ceil(this.h / this.cycle)); const o = this.out;
    while (left > 0) {
      if (!this.row) { const u = this.u; u.uP.value.set(p.x, p.z, p.cover, p.t); u.uJ.value = (u.uJ.value + .618) % 1; u.uSunC.value.copy(p.sun); u.uSunD.value.copy(p.dir); u.uAmbT.value.copy(p.ambT); u.uAmbB.value.copy(p.ambB); u.uDark.value = p.dark; u.uAir.value = p.air; u.uG.value.copy(G.uGrey.value); }
      const k = Math.min(left, this.h - this.row); this.raw.scissor.set(0, this.row, this.w, k); this.pass.draw(this.r, this.raw); this.row += k; left -= k;
      if (this.row >= this.h) { const t = this.maps[this.cur]; this.blur.draw(this.r, t); this.row = 0; o.uCA.value = all || !o.uCB.value ? t.texture : o.uCB.value; o.uCB.value = t.texture; this.cur = (this.cur + 1) % 3; }
    }
    o.uCMix.value = this.row / this.h;
  }
}
