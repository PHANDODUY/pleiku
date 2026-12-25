// Vật liệu công trình và mặt đường. Hoa văn tính bằng công thức theo mét nên không bị nhòe khi lại gần.
import { T, G, NEAR, standard, caster } from '../gfx/shader.js';
import { MU, MAT_FN } from '../gfx/mats.js';

export const L = { uLit: { value: new T.Vector4(0, 0, 0, 0) }, uSig: { value: 0 }, uR0: { value: 0 }, uEye: { value: new T.Vector2() } }; // uLit x: tỷ lệ nhà sáng đèn, y: quán mở cửa, z: độ sáng biển hiệu; uR0: bán kính vùng nhà chi tiết quanh mắt người chơi uEye
const flat1 = (c, n) => { const d = new Uint8Array(4 * n); for (let i = 0; i < n; i++) d.set(c, i * 4); const t = new T.DataArrayTexture(d, 1, 1, n); t.needsUpdate = true; return t; };
export const FU = { uFA: { value: flat1([200, 200, 200, 255], 32) }, uFN: { value: flat1([128, 128, 128, 128], 32) }, uFM: { value: flat1([0, 0, 0, 200], 32) } };   // ảnh mặt tiền chụp từ các mẫu trong facade.js

// nạp ảnh mặt tiền theo mức texture; lỗi thì giữ tường trơn
export async function loadFacades(assets, size, aniso) {
  const s = size >= 1024 ? 512 : 256, old = FU.size; if (old === s) return; const id = (c, z) => `textures/building/facade_${c}_${z}`, o = { aniso, pri: 2, wrap: T.ClampToEdgeWrapping }, d = [FU.uFA.value, FU.uFN.value, FU.uFM.value], [a, n, m] = await Promise.all(['a', 'n', 'm'].map((c, i) => assets.texture(id(c, s), { ...o, fb: () => d[i] }))); FU.uFA.value = a; FU.uFN.value = n; FU.uFM.value = m; Object.defineProperty(FU, 'size', { value: s, configurable: true, enumerable: false }); if (old) for (const c of 'anm') assets.release(id(c, old));
}

// aK: chất liệu, số ngẫu nhiên, độ sáng phố, cao trên nền nhà. aH: tâm nhà trong ô (m), biến thể, cờ mức chi tiết (1: ẩn khi tới gần, 2: ẩn khi ra xa)
const FADE_V = `attribute vec4 aH; uniform float uR0; uniform vec2 uEye; flat varying float vFade;
float lodFade(){ int fl_=int(aH.w*255.+.5); if(fl_==0) return 1.; float d_=distance(uEye,modelMatrix[3].xz+aH.xy*255.), f_=clamp((d_-uR0*.88)/max(uR0*.12,.01),0.,1.); return fl_==1?(uR0<1.?1.:f_):(f_>=1.?0.:-max(1.-f_,.0001)); }`;
const FADE_B = `vFade=lodFade(); if(vFade==0.) transformed=vec3(0.,-1e5,0.);`;
// Cùng pha ở lượt tô màu và đổ bóng, mép gắn với cột đứng yên.
const FLAG_WIND = `
if (aK.x==58.) {
  float x=aUv.x, t=uTime*(2.1+uWind), a=9.*x-t+.55*aUv.y;
  float gust=.52+.32*sin(.84*t)+.16*sin(1.47*t);
  float fold=sin(a)*.44+.12*sin(2.4*a+.63*t);
  transformed.xz+=vec2(.562,.827)*x*fold*(.72+.48*gust);
  transformed.y-=x*(.68-.46*gust+.14*sin(a));
}
`;
const WALL_V = { vPars: `attribute vec2 aUv; attribute vec4 aC,aK; flat varying vec4 vK; flat varying int vHv; varying float vGh; varying vec4 vCo; varying vec2 vU; varying vec3 vWN; ${FADE_V}`,
  vBegin: `vK=aK; vHv=int(aH.z*255.+.5); vGh=aK.w*.125; vCo=aC; vU=aUv; vec3 wn_=normal;
#if defined(USE_INSTANCING)
wn_=mat3(instanceMatrix)*wn_; vFade=1.;
#elif defined(USE_BATCHING)
wn_=mat3(batchingMatrix)*wn_; vFade=1.; { int i_=int(getIndirectIndex(gl_DrawID)), z_=textureSize(batchingColorTexture,0).x; vK.y=255.*texelFetch(batchingColorTexture,ivec2(i_%z_,i_/z_),0).a; }
#else
${FADE_B}
${FLAG_WIND}
#endif
vWN=normalize(mat3(modelMatrix)*wn_);` };
const WALL_F = `#define TIN_N 61.
flat varying vec4 vK; flat varying int vHv; flat varying float vFade; varying float vGh; varying vec4 vCo; varying vec2 vU; varying vec3 vWN; uniform sampler2D uFac,uSign,uNoise; uniform vec4 uLit; uniform float uSig; uniform highp sampler2DArray uFA; uniform mediump sampler2DArray uFN,uFM; ${MAT_FN}
float h1(float n){ return fract(sin(n*12.9898)*43758.5453); } float ignW(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
// Nội thất giả sau lớp kính: bắn tia vào một căn phòng 4 x 3,3 x 4,5 m. Trả về độ sáng bề mặt (chưa nhân ánh sáng), a = 1 nếu đèn phòng bật
vec4 interior(vec2 uv,vec3 V,vec3 N,float sd,float lit){ vec3 T_=normalize(cross(vec3(0.,1.,0.),N)); vec3 R=vec3(4.,3.3,4.5), p=vec3(mod(uv.x+sd*3.7+40.,R.x),clamp(uv.y,.02,3.25),0.), d=vec3(dot(V,T_),V.y,max(-dot(V,N),.02)); float rid=floor((uv.x+sd*3.7+40.)/R.x);
  vec3 t3=(step(vec3(0.),d)*R-p)/(d+sign(d)*1e-4); float t=min(t3.x,min(t3.y,t3.z)); vec3 h=p+d*t; float s1=h1(rid*3.1+sd*7.7); vec3 wc=mix(vec3(.62,.60,.54),s1<.33?vec3(.55,.62,.58):s1<.66?vec3(.66,.58,.46):vec3(.6,.62,.66),.6), c=wc;
  if(t==t3.y) c=d.y>0.?vec3(.72,.71,.68):vec3(.36,.28,.22); else if(t==t3.z){ float a=step(.2,fract(h.x*.31+s1))*step(h.y,1.05+.9*step(.5,fract(h.x*.31+s1*3.))); c=mix(c,vec3(.20,.14,.10)+.10*h1(floor(h.x*1.9)+s1),a*.85); c=mix(c,vec3(.10,.13,.16),step(.62,fract(h.x*.27+s1*5.))*step(1.35,h.y)*step(h.y,2.2)); }
  float dep=1./(1.+h.z*h.z*.10); c*=mix(.30+.70*dep,.75,lit); // rèm
  float cu=h1(rid+sd*13.1); if(cu>.42){ float w=mix(.18,.48,h1(sd*5.3+rid)), x=p.x/R.x, e=min(x,1.-x); if(e<w){ float fo=.72+.28*sin(p.x*46.+sin(p.x*9.)*2.); vec3 cc=cu>.8?vec3(.55,.46,.34):cu>.6?vec3(.62,.60,.56):vec3(.32,.40,.46); c=cc*fo*(lit>.5?.9:.62); } } return vec4(c,lit); }`;
const wallColor = cut => `
if(abs(vFade)<.9995){ float h=ignW(gl_FragCoord.xy+17.); if(vFade>=0.?h<1.-vFade:h>=-vFade) discard; }
int k=int(vK.x+.5); vec3 c0=vCo.rgb; c0*=c0; vec3 c=c0; vec2 uv=vU; float sd=vK.y/255., ro=.88, me=0., dst=length(vW-cameraPosition), nk=1.-smoothstep(25.,120.,dst), wet=uWet*step(-.25,vWN.y), gl=0.; vec4 nz=texture2D(uNoise,uv*.11+sd*.137); vec3 N=normalize(vWN)*(gl_FrontFacing?1.:-1.), Nw=N, V=(vW-cameraPosition)/max(dst,.01), em=vec3(0.); vec2 dx=dFdx(uv),dy=dFdy(uv); int ly=-1; float tn=1., bp=1.; vec2 q=uv;
#if defined(USE_INSTANCING_COLOR) || defined(USE_BATCHING_COLOR) || defined(USE_COLOR)
vec3 ic=vColor;
#else
vec3 ic=c0;
#endif
${cut ? `if(k==47){ if(ignW(gl_FragCoord.xy+floor(vK.w))>.34+.5*pow(1.-abs(dot(V,N)),2.)) discard; ro=.05; c=vec3(.03,.045,.045); }
else if(k==54){ float st=float(vHv), L=.13, x=uv.x, y=uv.y, a=0.; if(vHv==0) a=max(step(.88,y),max(step(abs(y-.84),.012),step(abs(fract(x/.11)-.5),.075)*step(y,.86))); else if(vHv==1) a=max(step(abs(fract(x/.13)-.5),.07),max(step(.97,y),max(step(abs(y-.84),.02),step(y,.10)*step(.08,y)))); else if(vHv==2) a=max(step(.95,y),max(step(abs(fract(x/1.15)-.5),.47)*step(.08,y)*step(ignW(gl_FragCoord.xy),.4),step(.485,abs(fract(x/1.15)-.5)))); else if(vHv==3) a=max(step(.9,y),max(step(y,.1),step(abs(fract(x/.2)-.5),.17+.1*sin(y*9.)))); else a=1.; if(a<.5) discard; if(vHv==0){ c=vec3(.55); me=.9; ro=.3; } else if(vHv==2) ro=.15; }
else if(k==55){ float st=mod(floor(vK.y+.5),4.); vec2 g2=vec2(.25,.0625); vec4 t=textureGrad(uFac,vec2(fract(uv.x*.25),1.-(6.+.5*st+.5*(1.-clamp(uv.y,.015,.985)))/8.),dx*g2,dy*g2); if(t.a<.42) discard; c=t.rgb*c0*1.05; ro=.42; em=t.rgb*(uSH[0]*.012+vec3(1.,.94,.84)*uNight*uLit.y*.30); }
else if(k==29){ vec4 t=texture2D(uFac,uv); if(t.a<.5) discard; c*=t.rgb*1.1; }
else if(k==23){ vec2 g=abs(fract(vec2(uv.x+uv.y,uv.x-uv.y)*3.2)-.5); if(max(g.x,g.y)<.38) discard; }
else if(k==30){ float a=abs(fract(uv.x*6.)-.5); if(a<.24&&abs(uv.y-.25)>.06&&abs(uv.y-.8)>.06) discard; }
else { float a=texture2D(uNoise,uv*.9+sd*.1).g*.6+texture2D(uNoise,uv*2.3).a*.4; if(a<.46) discard; c*=.55+a*.95; }` : `
if(k==4){ ly=h1(sd*5.7)<.62?M_PLASTER:M_PLASTER2; bp=.5; }
else if(k==5) ly=M_CEMENT; else if(k==38){ ly=M_CONCRETE; tn=.75; } else if(k==2){ ly=M_TIN; q=uv; bp=1.25; ro=.5; } else if(k==3||k==16) ly=M_ROOFTILE; else if(k==50) ly=M_ROOFOLD; else if(k==6||k==21) { ly=M_WOOD; } else if(k==12) { ly=M_STONEWALL; tn=.5; } else if(k==13) { ly=M_BRICK; tn=.25; } else if(k==8) { ly=M_THATCH; tn=.4; } else if(k==39) ly=M_SHUTTER; else if(k==45||k==17) { ly=M_GRANITE; } else if(k==26) ly=M_TERRAZZO; else if(k==48) ly=M_WALLTILE; else if(k==49) { ly=M_BASALT; tn=0.; } else if(k==51) { ly=M_BAMBOO; tn=.2; } else if(k==7) { ly=M_METAL; q=uv*.7; bp=.6; }
if(ly>=0){ Mt m; if(k==2){ float fb=1.+13.*smoothstep(9.,38.,dst); dx*=fb; dy*=fb; // nhìn xa thì lấy màu trung bình để không lộ đốm lặp, vết ố lớn do nhiễu tạo ra
    // tôn: trượt mẫu dọc theo sóng tôn và sang ngang đúng bội số bước sóng để không thấy ô lặp
    float z=texture2D(uNoise,uv*.034+sd*.7).g*8., i=floor(z), f=smoothstep(.35,.65,z-i); vec2 o1=vec2(floor(fract(sin(i*7.13+sd)*43.7)*TIN_N)/TIN_N,fract(sin(i*3.31+sd)*71.3))*2., o2=vec2(floor(fract(sin(i*7.13+7.13+sd)*43.7)*TIN_N)/TIN_N,fract(sin(i*3.31+3.31+sd)*71.3))*2.; m=mtx(ly,q+o1,dx,dy); if(f>.01){ Mt b=mtx(ly,q+o2,dx,dy); m=Mt(mix(m.c,b.c,f),mix(m.h,b.h,f),mix(m.n,b.n,f),mix(m.r,b.r,f)); } } else m=mtx(ly,q,dx,dy); vec3 av=textureLod(uMA,vec3(.5,.5,float(ly)),12.).rgb; bool fl=k==4||k==5||k==38; float nb=nk; if(fl){ nb=1.-smoothstep(4.,24.,dst)*.95; m.h=mix(.8,m.h,.5); }   // tường trát, xi măng: vân nổi chỉ thấy khi đứng gần
  vec3 rt=m.c/max(av,vec3(.004)); c=mix(m.c,c0*mix(vec3(dot(rt,vec3(.3,.5,.2))),rt,.35),tn); ro=m.r; Nw=bumpN(N,m.n*bp*(fl?nb:mix(.35,1.,nk)),q,vW); gAO*=mix(1.,.72+.28*m.h,nk);
  if(k==4||k==5){ // bụi đất, vệt nước mưa, rêu mốc
    c=mix(c,c0,.32);
    c*=mix(vec3(.70,.56,.46),vec3(1.),smoothstep(.02,.86,vGh+.14*nz.g));
    float st=texture2D(uNoise,vec2(uv.x*1.35+sd*3.1,uv.y*.045)).g, sf=texture2D(uNoise,vec2(uv.x*6.1+sd,uv.y*.16)).r, ag=.25+.75*h1(sd*17.), tp=texture2D(uNoise,uv*.045+sd).b; c*=1.-.26*ag*smoothstep(.52,.90,st*.55+sf*.32+tp*.25-.06); c=mix(c,vec3(.155,.066,.038)*(.7+.6*nz.g),(.10+.42*ag)*smoothstep(.95,.02,vGh+nz.r*.5-.15)*step(.02,vK.w)); float mo=ag*smoothstep(.55,.88,tp*.42+st*.34+sf*.22+smoothstep(1.4,.0,vGh)*.22+(k==5?.04:0.)); if(mo>.02){ Mt w=mtx(M_MOSSWALL,q,dx,dy); c=mix(c,w.c*.9,mo*.55); } ro=mix(ro,.95,.5); }
  else if(k==2){ float ag=h1(sd*31.7); c=mix(c,c0*clamp(dot(c,vec3(.33))/max(dot(c0,vec3(.33)),.01),.75,1.25),.55); float r1=texture2D(uNoise,vec2(uv.x*.8+sd*2.,uv.y*.05)).r, r2=texture2D(uNoise,uv*.33+sd).g; float ru=ag*ag*smoothstep(.52,.78,r1*.6+r2*.5); if(ru>.02){ Mt w=mtx(M_TINRUST,q,dx,dy); c=mix(c,w.c*1.35,ru*.8); ro=mix(ro,.9,ru); } float r3=texture2D(uNoise,vec2(uv.x*.37+sd*5.,uv.y*.021+sd)).b; c*=.80+.42*r3; c=mix(c,vec3(.20,.10,.065),.06+.18*r2*r3); ro=mix(.42,.72,r2); me=.12; }
  else if(k==3||k==16){ c=mix(c,vec3(.055,.060,.035),.55*h1(sd*9.)*smoothstep(.52,.80,nz.r*.7+nz.g*.4)); }
  else if(k==39){ c*=.88+.2*nz.g; c=mix(c,vec3(.17,.08,.05),.35*smoothstep(.6,.0,vGh)); ro=.52; } else if(k==7){ ro=.46; c=mix(c,vec3(.16,.065,.03),.5*smoothstep(.70,.86,nz.r)); } else if(k==26){ ro=.42; float g=min(abs(fract(uv.x/.4)-.5),abs(fract(uv.y/.4)-.5)); c*=1.-.35*nk*smoothstep(.485,.497,.5-min(.5-abs(fract(uv.x/.4)-.5),.5-abs(fract(uv.y/.4)-.5))); } else if(k==48) ro=.18; else if(k==45||k==17) ro=.30; else if(k==6||k==21) ro=.55; }
else if(k==52||k==53){ int lay; vec2 fu=uv; vec3 wc=c0; float fl0=0., rs=sd; if(k==52){ lay=vHv; fl0=floor(vK.w/26.8); rs=h1(sd*7.+fl0*3.1); } else { float cw=4.6, fx=uv.x/cw, fh=vGh; vec2 g; if(fh<3.6) g=vec2(fx,fh/3.6); else g=vec2(fx,(fh-3.6)/3.35); vec2 id=floor(g); fu=g-id; rs=h1(id.x*3.7+id.y*11.3+sd*91.+(fh<3.6?0.:7.)); lay=fh<3.6?int(h1(id.x*5.1+sd*37.)*14.):15+vHv; fl0=id.y; dx=vec2(dFdx(uv.x)/cw,dFdx(uv.y)/3.4); dy=vec2(dFdy(uv.x)/cw,dFdy(uv.y)/3.4); }
  vec3 qf=vec3(fu,float(lay)); vec4 a=textureGrad(uFA,qf,dx,dy), mm=textureGrad(uFM,qf,dx,dy); vec2 n=textureGrad(uFN,qf,dx,dy).ra*2.-1.; c=mix(a.rgb,a.rgb*2.*wc,a.a); gl=mm.g; ro=1.-mm.a; me=step(.5,mm.b); vec3 T_=normalize(cross(vec3(0.,1.,0.),N)); Nw=normalize(N*sqrt(max(1.-dot(n,n),.05))+T_*n.x+vec3(0.,n.y,0.)); float st=texture2D(uNoise,vec2((vW.x+vW.z)*.4,vW.y*.03)).g; c*=1.-.24*smoothstep(.55,.9,st)*(1.-gl);
  float on=step(rs,lay<15?max(uLit.x,uLit.y*step(40.,vK.z)):uLit.x); vec3 ec=mix(vec3(1.,.72,.42),vec3(.86,.94,1.),step(.6,h1(rs*9.1))); em=ec*mm.r*on*uNight*(.35+.65*h1(rs*5.))*.55*mix(vec3(1.),c*2.5+.15,1.-gl); }
else if(k==11){ float lit=step(h1(sd*3.3+floor(uv.x*.25+.5)),uLit.x)*uNight; vec4 r=interior(uv,V,N,sd,lit); vec3 dl=uSH[0]*.886*.13; em=r.rgb*mix(dl,vec3(1.,.76,.48)*.55,lit); c=vec3(.012); ro=.045; }
else if(k==43||k==42){ ro=.82; float room=k==43?1.:0.; c*=.9+.16*nz.g; em=room*c*(uSH[0]*.05+vec3(1.,.93,.82)*uNight*uLit.y*.55); if(k==42) em=c*vec3(1.,.93,.82)*uNight*uLit.y*.10*(1.-step(.95,vCo.a)); }
else if(k==44) em=vec3(1.,.97,.92)*(.18+uNight*uLit.y*2.2);
else if(k==57){ vec2 t=uv/3.2, g=abs(fract(t)-.5), id=floor(t); float j=smoothstep(.4955,.4985,max(g.x,g.y))*nk, h=h1(id.x*5.17+id.y*9.31), a=texture2D(uNoise,uv*.043+h).g, b=texture2D(uNoise,uv*.21).r, d=texture2D(uNoise,uv*1.7).g; c=c0*(.80+.22*a+.10*b+.07*(d-.5)+.05*h); c=mix(c,c*vec3(.62,.60,.58),smoothstep(.66,.82,b*.6+a*.5)*.55); c*=1.-.45*j; ro=.72+.14*d; }
else if(k==56){ vec2 t=uv/.6, g=abs(fract(t)-.5), id=floor(t); float j=smoothstep(.4915,.4965,max(g.x,g.y))*nk, h=h1(id.x*3.17+id.y*7.31), v=texture2D(uNoise,uv*.31+vec2(h,h*.7)).g, w=texture2D(uNoise,uv*.9+h).r; c=c0*(.90+.13*v+.03*h); c=mix(c,c*vec3(.86,.83,.78),smoothstep(.60,.72,w)*.45); c*=1.-.42*j; ro=mix(.20,.6,j)+.10*nz.g; }
else if(k==1){ vec4 t=texture2D(uSign,uv); c=t.rgb*(.86+.2*nz.g); em=t.rgb*uLit.z*(.35+.35*h1(sd)); ro=.38; }
else if(k==40){ ro=.38; me=.25; } else if(k==41||k==33){ me=1.; ro=.24+.12*nz.g; c=max(c,vec3(.45)); } else if(k==46) ro=.45;
else if(k==9){ float s=step(.5,fract(uv.x*1.35)); c=mix(c,vec3(.74,.73,.69),s*.9); c*=(.82+.22*nz.g)*(1.-.25*smoothstep(.55,.8,nz.r)); ro=.92; }
else if(k==10) em=c*uNight*3.2;
else if(k==14){ float n=texture2D(uNoise,uv*.7+sd*.1).g; c*=.45+1.05*n; }
else if(k==15){ me=1.; ro=.3; }
else if(k==18){ float a=texture2D(uNoise,uv*.23).g,b=texture2D(uNoise,uv*.23+vec2(.006,.009)).g; c*=.9+clamp((a-b)*7.,-.4,.3); }
else if(k==19){ c*=.75+.45*nz.g; me=.9; ro=.45; }
else if(k==20) em=c*(.7+.3*sin(uTime*7.+sd))*1.3;
else if(k==22) c*=.6+.8*texture2D(uNoise,uv*1.1).a;
else if(k==24) em=c*(.35+uNight*2.4);
else if(k==58){
  vec2 p=(uv-.5)*vec2(1.5,1.);
  float a=abs(mod(atan(p.x,p.y)+.62831853,1.25663706)-.62831853);
  float sd=length(p)*cos(a-1.25663706)-.278*.30901699;
  float star=1.-smoothstep(-.005,.005,sd);
  float t=uTime*(2.1+uWind), fold=cos(9.*uv.x-t+.55*uv.y);
  c=mix(vec3(.69,.006,.009),vec3(1.,.79,.008),star)*(.82+.18*fold);
  em=c*(.09+.075*uNight);
  ro=.92;
}
else if(k==60){ em=c*.17; ro=.7; }
else if(k==61){
  vec4 ink=texture2D(uSign,uv);
  vec4 grain=texture2D(uNoise,vW.xy*.24+vW.z*.31);
  c=mix(ink.rgb,c0,.11+.29*smoothstep(.48,.92,grain.g));
  ro=.88;
}
else if(k==59){
  float pane=floor(uv.x*.44);
  c*=.76+.26*h1(pane+sd*23.);
  ro=.16; me=.34;
  em=vec3(1.,.69,.31)*uLit.z*.33*step(.67,h1(sd*5.3+pane));
}
else if(k==25){ ro=1.; c*=.9+.15*nz.g; }
else if(k==28){ c=ic; ro=.20+.16*nz.g; c=mix(c,vec3(.17,.075,.045),.30*smoothstep(.45,.0,vGh)*nz.r+.06*nz.g); }
else if(k==32){ c*=.8+.3*nz.a; ro=.86; c=mix(c,vec3(.13,.06,.038),.34*smoothstep(.35,.0,vGh)*(.4+.9*nz.r)); }
else if(k==34){ ro=.06; c*=.6; em=vec3(1.,.95,.82)*uNight*2.6; }
else if(k==35){ ro=.10; em=vec3(.9,.05,.02)*(.03+uNight*1.1); }
else if(k==36){ float ph=fract(uSig+sd*.5); int st=ph<.42?2:ph<.48?1:0; float on=(st==int(vCo.a*255.+.5)/64)?1.:.06; em=c*on*2.6; c*=.2; }`}
if(k!=36) gAO*=vCo.a; c*=mix(1.,.62,wet*(1.-me)*step(.3,ro)); ro=mix(ro,ro*.45,wet); diffuseColor.rgb=clamp(c,vec3(.004),vec3(.92)); roughnessFactor=clamp(ro,.03,1.); metalnessFactor=me; gSpecO=mix(.4,1.,vCo.a); totalEmissiveRadiance+=em; normal=normalize((viewMatrix*vec4(Nw,0.)).xyz);
#ifdef PLK_BAKE
{ bool wl=vCo.r>.9&&vCo.g<.1&&vCo.b>.9; vec3 T_=normalize(cross(vec3(0.,1.,0.),vec3(0.,0.,1.))); if(uBake==0) gBk=wl?vec4(clamp(vec3(dot(textureLod(uMA,vec3(q*uMT[ly].xy,float(ly)),1.).rgb/max(textureLod(uMA,vec3(.5,.5,float(ly)),12.).rgb,vec3(.004)),vec3(.33)))*.5*gAO,0.,1.),1.):vec4(k==11?vec3(.05,.06,.07):clamp(c*mix(.5,1.,gAO),0.,1.),0.); else if(uBake==1) gBk=vec4(Nw.x*.5+.5,Nw.y*.5+.5,0.,1.); else if(uBake==2) gBk=vec4(k==11||k==43||k==44?1.:0.,k==11?1.:0.,me,1.-ro); else gBk=vec4(vW.z,vCo.a,0.,1.); }
#endif`;

// bake: uniform chọn lớp xuất ra khi tools/bake_facades.cjs chụp mặt tiền thành ảnh; lúc chơi không dùng
export function wallMaterials(tx, bake) {
  const uniforms = { uFac: { value: tx.fac }, uSign: { value: tx.sign }, uNoise: { value: tx.noise }, ...L, ...MU, ...FU, ...(bake ? { uBake: bake } : {}) }, mk = (cut, key) => standard({ side: cut ? T.DoubleSide : T.FrontSide }, { key: key + (bake ? 'B' : ''), defines: bake ? '#define PLK_BAKE\n' : '', uniforms, ...WALL_V, fPars: WALL_F, fSurf: wallColor(cut) });
  return [mk(false, 'wall'), mk(true, 'wallcut')];
}
// vật liệu cho đồ vật tự dựng vẽ gộp (web/assets/models/vietnam): cùng công thức với tường, gồm cả chất liệu trong suốt
export const propMaterial = tx => standard({ side: T.DoubleSide }, { key: 'wallprop', uniforms: { uFac: { value: tx.fac }, uSign: { value: tx.sign }, uNoise: { value: tx.noise }, ...L, ...MU, ...FU }, ...WALL_V, fPars: WALL_F, fSurf: `if(int(vK.x+.5)==47&&ignW(gl_FragCoord.xy)>.30) discard;\n` + wallColor(false) });
// vật liệu đổ bóng của nhà: cùng cách ẩn hiện theo mức chi tiết
export const wallCast = () => { const o = { uniforms: L, vPars: FADE_V + `attribute vec2 aUv; attribute vec4 aK;`, vBegin: FADE_B+FLAG_WIND }; return [caster(o, T.FrontSide), caster(o, T.DoubleSide)]; };

// Mặt đường, vỉa hè, bó vỉa, đường đất. u: mét từ tim đường sang phải, v: mét dọc đường.
export function roadMaterial(tx, nrm) {
  return standard({}, {
    key: 'road', defines: '#define PLK_GH 0.\n#define PLK_GEO_N normalize(vWN)\n', uniforms: { uNoise: { value: tx.noise }, ...L, ...nrm, ...MU },
    vPars: `attribute vec4 aR,aE; varying vec4 vR,vE; uniform sampler2D uNrm; varying vec3 vWN;`,
    vNormal: `vec2 wq=(modelMatrix*vec4(position,1.)).xz; vec2 ns=(texture2D(uNrm,((wq-uHg.xy)/uHg.z+.5)/uHs).rg-.5)*2.56; objectNormal=normalize(vec3(-ns.x,1.,-ns.y)); vWN=objectNormal; vR=aR; vE=aE;`,
    vEnd: `gl_Position.z-=2.*${NEAR.toFixed(2)}*(.03/gl_Position.w+.004);`,
    fPars: `varying vec4 vR,vE; varying vec3 vWN; uniform sampler2D uNoise; uniform vec4 uLit; ${MAT_FN}
float band(float x,float w){ float f=fwidth(x); return 1.-smoothstep(w-f*.5,w+f*.9,abs(x)); } float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
// vết nứt mảnh: rộng w mét, khi nhỏ hơn một điểm ảnh thì nhạt dần chứ không nhấp nháy
float crk(float d,float w){ float f=fwidth(d)+1e-5, q=max(w,f*.75); return (1.-smoothstep(q*.5-f*.35,q*.5+f*.65,abs(d)))*min(1.,w/q*1.35); }`,
    fSurf: `
float u=vR.x,v=vR.y,hw=vR.z,sd=vE.w,dA=v-vE.x,dB=vE.y-v; int fl=int(vR.w+.5),cl=fl&15,kd=int(vE.z+.5); bool ow=(fl&16)!=0; vec2 P=vW.xz,gx=dFdx(P),gy=dFdy(P),Q=vec2(u,v),lx=dFdx(Q),ly=dFdy(Q); float dst=length(vW-cameraPosition), pud=0., nk=1.-smoothstep(30.,160.,dst), gl=0.; vec3 N=normalize(vWN), Nw=N; Mt m; bool loc=false;
vec4 nL=texture2D(uNoise,P*.0061),n1=texture2D(uNoise,P*.017),n2=texture2D(uNoise,P*.13),n3=texture2D(uNoise,P*.71); float z=fract(n1.g*1.7+n2.r*.35);
if(kd<=2){
  float lane=kd==1?1.:0.; bool conc=kd==1&&sd<.30; float age=clamp(nL.r*.9+n1.r*.35+.06+lane*.14,0.,1.);
  if(conc){ m=mtn(M_CONCRETE,P,gx,gy,z); float j=min(abs(fract(v/4.+.5)-.5)*4.,abs(u)); m.c*=1.-.6*exp(-j*j*1800.)*nk; m.h*=1.-.8*exp(-j*j*1800.); m.c*=.95+.25*hh(vec2(floor(v/4.),sd)); }
  else { Mt a=mtn(M_ASPHALT,P,gx,gy,z), b=mtx(M_ASPHOLD,P,gx,gy); vec3 aA=textureLod(uMA,vec3(.5,.5,float(M_ASPHALT)),12.).rgb, aB=textureLod(uMA,vec3(.5,.5,float(M_ASPHOLD)),12.).rgb; float gs=mix(.62,.30,smoothstep(2.5,14.,dst)); a.c=mix(aA,a.c,gs)*1.95; b.c=mix(aB,b.c,mix(.8,.5,smoothstep(4.,30.,dst)))*1.18; m=mBlend(a,b,smoothstep(.22,.86,age)*.82); m.n=mix(m.n,a.n,.6)*mix(1.,.45,smoothstep(3.,20.,dst)); m.c=mix(m.c,vec3(dot(m.c,vec3(.3,.5,.2)))*vec3(1.,1.005,1.02),.75); m.r=mix(m.r,.66,.55);
    float bl=n1.b*.55+n2.r*.30+nL.g*.35; m.c*=.80+.42*smoothstep(.35,.85,bl); m.r-=.10*smoothstep(.62,.40,bl);   // mảng đậm nhạt lớn, chỗ đậm nhẵn hơn nên hắt trời nhiều hơn
    float ck=smoothstep(.50,.74,n1.g*.55+n2.b*.25+lane*.12+age*.12); if(ck>.02){ Mt c=mtx(M_ASPHCRACK,P.yx,gx.yx,gy.yx); float d=clamp(c.c.g/.112,0.,1.25); m.c*=mix(1.,d,ck*.9); m.n+=c.n.yx*ck*.9; m.h=mix(m.h,c.h,ck*.5); }
    float bd=lane*smoothstep(.56,.72,n1.r*.7+n2.r*.35); if(bd>.03) m=mBlend(m,mtn(M_ASPHBAD,P,gx,gy,z),bd*.8);
    if(kd!=2){ vec2 g=vec2(u/2.1+.5,v/6.7), id=floor(g), f=(g-id-.5)*vec2(2.1,6.7); float h=hh(id+floor(sd*97.)); if(h<.11){ vec2 hs=vec2(.35+.6*fract(h*71.),.6+2.3*fract(h*313.)), e=hs-abs(f+(n2.rg-.5)*.05); float in_=min(e.x,e.y), k=smoothstep(-.006,.006,in_); m.c=mix(m.c,m.c*mix(.52,.72,fract(h*911.)),k*.92); m.c*=1.-.55*smoothstep(.035,.0,abs(in_)); m.r=mix(m.r,.96,k*.6); } } }
  if(kd==0&&dst<140.){ float w1=texture2D(uNoise,vec2(v*.021+sd*3.,sd)).r-.5, w2=texture2D(uNoise,vec2(v*.19+sd*7.,.3)).g-.5, md=smoothstep(.42,.56,texture2D(uNoise,vec2(v*.007+sd,.7)).b), c1=crk(u-hw*.46-w1*1.1-w2*.16,.013)*md, c2=crk(u+hw*.52+w1*1.3-w2*.14,.012)*(1.-md*.7); // nứt dọc theo mối nối thảm nhựa
    float id=floor(v/13.), h=hh(vec2(id,sd*91.)), v0=(id+.25+.5*h)*13., t1=texture2D(uNoise,vec2(u*.045+h*9.,id*.37)).r-.5, t2=texture2D(uNoise,vec2(u*.31+h*5.,id*.71)).g-.5; float c3=crk(v-v0-t1*5.-t2*.5,.014)*step(h,.62)*smoothstep(hw,hw*.6,abs(u-hw*(h*2.6-.8))); float cx=max(max(c1,c2)*.85,c3)*(1.-smoothstep(70.,140.,dst)); m.c*=1.-.62*cx; m.h*=1.-.5*cx; m.r=mix(m.r,.95,cx); }
  float w=abs(abs(u)-hw*.5); if(kd!=2&&!conc){ float tr=smoothstep(1.25,.35,abs(w-.78)); m.c*=1.+.10*tr; m.r-=.05*tr; m.c*=1.-.20*smoothstep(.55,.0,w)*(.4+.9*n2.g); }
  float oil=smoothstep(.71,.76,texture2D(uNoise,P*.083+.41).r)*smoothstep(.45,.6,n3.g*.4+n2.r*.6); m.c*=1.-.45*oil; m.r=mix(m.r,.55,oil*.7);
  float ed=kd==2?0.:smoothstep(.60,1.03,abs(u)/hw+(n2.g-.5)*.34+(n3.r-.5)*.10)*(kd==1?.95:cl>=3?.62:.34); ed=max(ed,lane*.30*smoothstep(.55,.75,n1.b)); if(ed>.03){ Mt d=mtx(M_RED,P,gx,gy); d.c=mix(vec3(dot(d.c,vec3(.35,.45,.2))),d.c,.74)*vec3(1.52,1.45,1.38); m=mBlend(m,d,ed*.85); }
  m.c=mix(m.c,vec3(.24,.105,.062),(.012+.05*n1.b+lane*.10)*(1.-uWet*.7));
  if(kd==0){ float wear=smoothstep(.16,.60,n2.g*.55+n3.r*.30+m.h*.28), q=0., yl=0.;
    if(hw>3.1&&dA>1.&&dB>1.){ if(!ow){ float dash=step(fract(v/9.),.36), dbl=cl<=1?1.:0.; q=max(band(u,.075)*max(dash,0.),dbl*(band(u-.16,.06)+band(u+.16,.06))); yl=1.; if(hw>6.){ float d2=step(fract(v/8.),.34), wl=band(abs(u)-hw*.5,.07)*d2; if(wl>q){ q=wl; yl=0.; } } }
      else { float ln=max(2.,floor(hw*2./3.4+.5)), lw=hw*2./ln, x=u+hw, o=abs(fract(x/lw+.5)-.5)*lw; if(x>lw*.5&&x<hw*2.-lw*.5) q=band(o,.07)*step(fract(v/8.),.34); }
      float el=band(abs(u)-hw+.32,.07); if(cl<=2&&el>q){ q=el; yl=0.; } }
    bool sA=(fl&32)!=0,sB=(fl&64)!=0; if((cl<=2&&hw>4.)||sA||sB){ float zc=0.; if((sA||cl<=2)&&dA>.8&&dA<4.) zc=1.; if((sB||cl<=2)&&dB>.8&&dB<4.) zc=1.; if(zc>0.&&vE.y-vE.x>24.){ q=max(q,step(.5,fract(u*1.05))*step(abs(u),hw-.5)); yl=0.; } if(sB&&dB>5.&&dB<5.45&&(ow||u>0.)){ q=1.; yl=0.; } if(sA&&dA>5.&&dA<5.45&&!ow&&u<0.){ q=1.; yl=0.; } }
    q=clamp(q,0.,1.)*(.12+.86*wear)*(1.-smoothstep(200.,460.,dst)); m.c=mix(m.c,mix(vec3(.60,.59,.56),vec3(.62,.38,.055),yl)*(.72+.4*n3.g),q); m.r=mix(m.r,.62,q); m.n*=1.-q*.5; }
  pud=smoothstep(.56,.76,n2.r*.52+n1.b*.34+.24*smoothstep(.75,1.,abs(u)/hw)+lane*.05-m.h*.10);
}
else if(kd==3){ loc=true; float s=fract(sd*5.17); int t=cl<=1?(s<.5?M_GRANITE:M_TERRAZZO):s<.34?M_PAVEI:s<.62?M_TERRAZZO:s<.86?M_PAVESQ:M_CONCRETE; m=mtx(t,Q,lx,ly); if(t==M_TERRAZZO){ float g=dot(m.c,vec3(.3,.6,.1)); m.c=mix(vec3(g),m.c,.55)*(s<.5?vec3(1.02,.96,.94):vec3(.94,1.,1.02)); m.r=max(m.r,.55); } if(t==M_PAVEI) m.c*=vec3(1.18,1.06,1.); if(t==M_GRANITE) m.c*=1.5;
  m.c*=.84+.30*n2.g; float d=smoothstep(.42,.85,n1.r*.6+n2.g*.45+(.35-m.h)*.5); m=mBlend(m,Mt(vec3(.20,.092,.052)*(.7+.6*n3.r),.45,vec2(0.),.96),d*.24); m.c*=1.18; m.c*=1.-.28*smoothstep(.68,.75,texture2D(uNoise,P*.19+.2).b); pud=smoothstep(.66,.84,n2.r*.6+n1.g*.4-m.h*.15)*.8; }
else if(kd==4){ loc=true; m=mtx(M_CONCRETE,Q.yx,lx.yx,ly.yx); m.c*=1.25*(.78+.4*n2.g); m.c=mix(m.c,vec3(.17,.075,.045),.55*smoothstep(.55,.0,u)*(.5+.7*n2.r)); float jt=abs(fract(v+.5)-.5); m.c*=1.-.5*exp(-jt*jt*9000.)*nk; }
else if(kd==5){ m=mtn(M_GRASS,P,gx,gy,z); m=mBlend(m,mtx(M_RED,P,gx,gy),smoothstep(.55,.8,n2.r)*.8); m.c*=vec3(1.,1.,.9); }
else if(kd==6){ float rut=smoothstep(.55,.12,abs(abs(u)-.78)+(n2.g-.5)*.3); m=mtn(M_RED,P,gx,gy,z); m.c*=vec3(1.5,1.36,1.24); m=mBlend(m,mtx(M_REDGRAVEL,P,gx,gy),smoothstep(.45,.75,n1.r*.6+n2.r*.5-rut*.25)*.85); m.c*=1.-.16*rut; m.h*=1.-.5*rut; float gs=smoothstep(.32,.08,abs(u))*step(1.6,hw)*.55+.85*smoothstep(.72,1.05,abs(u)/hw+(n2.g-.5)*.3); m=mBlend(m,mtn(M_PATCHY,P,gx,gy,z),clamp(gs*(.4+.9*n2.b),0.,1.)); pud=rut*smoothstep(.46,.66,n2.r*.6+n1.g*.4); }
else if(kd==7){ loc=true; m=mtx(M_PAVESQ,Q,lx,ly); m.c*=vec3(1.02,.95,.9)*(.8+.35*n2.g); }
else { m=mtn(M_CONCRETE,P,gx,gy,z); }
float wt=uWet*(kd==5?.4:1.); pud*=smoothstep(.25,.8,wt); m.c*=mix(1.,.44,wt*(1.-.35*pud)); m.r=mix(mix(m.r,.36,wt*.75),.035,pud); m.n*=mix(1.,.0,pud)*mix(.35,1.,nk); gAO=mix(1.,.55+.45*m.h,nk*.8*(1.-pud));
if(loc) Nw=bumpN(N,m.n,Q,vW); else Nw=normalize(vec3(N.x+m.n.x,N.y,N.z+m.n.y)); if(pud>.01&&uRain>.01){ vec2 r=texture2D(uNoise,P*.9+uTime*vec2(.31,.23)).rg-texture2D(uNoise,P*.8-uTime*vec2(.27,.35)).gb; Nw=normalize(Nw+vec3(r.x,0.,r.y)*.22*uRain*pud); }
diffuseColor.rgb=max(m.c,vec3(.008)); roughnessFactor=m.r; normal=normalize((viewMatrix*vec4(Nw,0.)).xyz);`,
  });
}
