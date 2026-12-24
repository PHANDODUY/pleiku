// Vật liệu công trình và mặt đường. Hoa văn tính bằng công thức theo mét nên không bị nhòe khi lại gần.
import { T, G, NEAR, standard } from '../gfx/shader.js';
import { MU, MAT_FN } from '../gfx/mats.js';

export const L = { uLit: { value: new T.Vector4(0, 0, 0, 0) }, uSig: { value: 0 } }; // x: tỷ lệ nhà sáng đèn, y: quán mở cửa, z: độ sáng biển hiệu
const WALL_V = { vPars: `attribute vec2 aUv; attribute vec4 aC,aK; flat varying vec4 vK; varying float vGh; varying vec4 vCo; varying vec2 vU; varying vec3 vWN;`,
  vBegin: `vK=aK; vGh=aK.w*.125; vCo=aC; vU=aUv; vec3 wn_=normal;
#ifdef USE_INSTANCING
wn_=mat3(instanceMatrix)*wn_;
#endif
vWN=normalize(mat3(modelMatrix)*wn_);` };
const WALL_F = `flat varying vec4 vK; varying float vGh; varying vec4 vCo; varying vec2 vU; varying vec3 vWN; uniform sampler2D uFac,uSign,uNoise; uniform vec4 uLit; uniform float uSig;
float h1(float n){ return fract(sin(n*12.9898)*43758.5453); } vec3 gEm; float gRef;`;
const wallColor = cut => `
int k=int(vK.x+.5); vec3 c=vCo.rgb; c*=c; vec2 uv=vU; float sd=vK.y; gEm=vec3(0.); gRef=0.; vec4 nz=texture2D(uNoise,uv*.11+sd*.137); float dst=length(vW-cameraPosition), nearK=1.-smoothstep(30.,110.,dst); vec3 VD=(vW-cameraPosition)/max(dst,.01);
#ifdef USE_INSTANCING_COLOR
vec3 ic=vColor;
#else
vec3 ic=c;
#endif
${cut ? `if(k==29){ vec4 t=texture2D(uFac,uv); if(t.a<.5) discard; c*=t.rgb*1.1; }
else if(k==23){ vec2 g=abs(fract(vec2(uv.x+uv.y,uv.x-uv.y)*3.2)-.5); if(max(g.x,g.y)<.38) discard; }
else if(k==30){ float a=abs(fract(uv.x*6.)-.5); if(a<.24&&abs(uv.y-.25)>.06&&abs(uv.y-.8)>.06) discard; }
else { float a=texture2D(uNoise,uv*.9+sd*.1).g*.6+texture2D(uNoise,uv*2.3).a*.4; if(a<.46) discard; c*=.55+a*.95; }` : `
if(k==0){ vec4 t=texture2D(uFac,uv); float ti=clamp(1.-abs(t.a-.5)*2.4,0.,1.); c=mix(t.rgb,t.rgb*c*1.12,ti); float w=smoothstep(.72,.97,t.a); float on=step(h1(sd+floor(vK.w*.04)*7.3),vK.w<36.?max(uLit.x,uLit.y*step(40.,vK.z)):uLit.x); gEm=t.rgb*mix(vec3(1.,.78,.5),vec3(.92,.97,1.),step(.62,h1(sd*3.1+vK.w)))*w*on*uNight*1.5; gRef=w*.35; }
else if(k==1){ vec4 t=texture2D(uSign,uv); c=t.rgb; gEm=c*uLit.z*(.55+.5*h1(sd)); }
else if(k==2){ float r=abs(fract(uv.x*4.5)-.5)*2.; c*=mix(.9,.66+.42*smoothstep(.12,.55,r),nearK); c=mix(c,vec3(.24,.1,.05),smoothstep(.6,.86,nz.r)*.55); c*=.86+.3*nz.g; }
else if(k==3||k==16){ vec2 g=vec2(uv.x*4.6,uv.y*3.3); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g); float e=smoothstep(0.,.22,f.y)*(.72+.28*sin(f.x*3.1416)); c*=mix(.84,.5+.62*e,nearK)*(.8+.4*nz.g); if(k==16){ gRef=.3; } else c=mix(c,vec3(.09,.1,.05),smoothstep(.62,.9,nz.r)*.5); }
else if(k==4){ float g=texture2D(uNoise,vec2(uv.x*.55+sd*.21,uv.y*.045)).g; c*=.9+.16*nz.g; c*=1.-.12*smoothstep(.6,.95,g); c=mix(c,vec3(.3,.13,.075),.35*smoothstep(1.,.05,vGh)*step(.02,vK.w)); }
else if(k==5||k==38){ c*=.8+.36*nz.g; c*=1.-.14*smoothstep(.55,.95,texture2D(uNoise,vec2(uv.x*.4+sd*.3,uv.y*.05)).r); }
else if(k==6||k==21){ float n=k==6?uv.x*5.5:uv.y*6.5, f=fract(n); c*=mix(.9,.7+.36*smoothstep(0.,.12,f),nearK)*(.84+.3*h1(floor(n)+sd)*nz.g); }
else if(k==7){ c*=.88+.2*nz.g; gRef=.22; }
else if(k==8){ float n=texture2D(uNoise,vec2(uv.x*1.7,uv.y*.12)).g; c*=.5+.9*n; c*=.86+.14*step(.12,fract(uv.y*1.4)); }
else if(k==9){ c=mix(c,vec3(.78),step(.5,fract(uv.x*1.35))*.85); c*=.9+.16*nz.g; }
else if(k==10){ gEm=c*uNight*3.2; }
else if(k==11){ vec2 g=abs(fract(uv*vec2(.55,.42))-.5); float f=step(.47,max(g.x,g.y)); c=mix(c,vec3(.6),f*.6); gRef=.6*(1.-f); gEm=c*step(h1(sd+floor(uv.x*.55)+floor(uv.y*.42)*9.),uLit.x)*uNight*.9*(1.-f); }
else if(k==12){ vec2 g=uv*vec2(1.7,2.4); g.x+=.5*mod(floor(g.y),2.)+nz.r*.5; g.y+=nz.g*.35; vec2 f=fract(g); float e=min(min(f.x,1.-f.x)*1.4,min(f.y,1.-f.y)); c*=mix(.8,.5+.5*smoothstep(.02,.12,e),nearK)*(.68+.5*h1(floor(g.x)*3.+floor(g.y)*17.)+.1*nz.a); }
else if(k==13){ vec2 g=vec2(uv.x*4.4,uv.y*12.5); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g); float e=step(.05,f.x)*step(.13,f.y); c=mix(vec3(.42,.4,.36),c*(.8+.4*h1(floor(g.x)*5.+floor(g.y)*31.)),mix(.85,e,nearK)); }
else if(k==14){ float n=texture2D(uNoise,uv*.7+sd*.1).g; c*=.45+1.05*n; }
else if(k==15){ gRef=.45; c*=.85+.3*nz.g; }
else if(k==17){ c*=.93+.12*nz.r; gRef=.1; }
else if(k==18){ float a=texture2D(uNoise,uv*.23).g,b=texture2D(uNoise,uv*.23+vec2(.006,.009)).g; c*=.9+clamp((a-b)*7.,-.4,.3); }
else if(k==19){ c*=.75+.45*nz.g; gRef=.2; }
else if(k==20){ gEm=c*(.7+.3*sin(uTime*7.+sd))*1.3; }
else if(k==22){ c*=.6+.8*texture2D(uNoise,uv*1.1).a; }
else if(k==24){ gEm=c*(.35+uNight*2.4); }
else if(k==26){ vec2 f=fract(uv*2.); c*=mix(.94,.78+.22*step(.04,min(f.x,f.y)),nearK)*(.92+.12*h1(floor(uv.x*2.)+floor(uv.y*2.)*13.)); }
else if(k==27){ vec2 g=vec2(uv.x/2.35+sd*.13,(uv.y-.6)/3.35), f=fract(g); float w=step(.24,f.x)*step(f.x,.78)*step(.28,f.y)*step(f.y,.78)*step(0.,g.y); c=mix(c*(.9+.16*nz.g),vec3(.045,.06,.075),w*.8); gEm=vec3(1.,.74,.42)*w*step(h1(floor(g.x)*3.7+floor(g.y)*11.3+sd),uLit.x*.8)*uNight*.85; }
else if(k==28){ c=ic; gRef=.42; }
else if(k==32){ c*=.8+.3*nz.a; }
else if(k==33){ gRef=.7; }
else if(k==34){ gEm=vec3(1.,.95,.82)*(.05+uNight*2.6); }
else if(k==35){ gEm=vec3(.9,.05,.02)*(.06+uNight*1.1); }
else if(k==36){ float ph=fract(uSig+sd*.5/127.); int st=ph<.42?2:ph<.48?1:0; float on=(st==int(vCo.a*255.+.5)/64)?1.:.06; gEm=c*on*2.6; c*=.2; }`}
float ao=k==36?1.:vCo.a; c*=mix(1.,.74,uWet*step(-.2,vWN.y)); diffuseColor.rgb=c; gAO=ao; roughnessFactor=mix(.92,.12,clamp(gRef,0.,1.)); totalEmissiveRadiance+=gEm*.35;`;

export function wallMaterials(tx) {
  const uniforms = { uFac: { value: tx.fac }, uSign: { value: tx.sign }, uNoise: { value: tx.noise }, ...L }, mk = (cut, key) => standard({ side: cut ? T.DoubleSide : T.FrontSide }, { key, uniforms, ...WALL_V, fPars: WALL_F, fSurf: wallColor(cut) });
  return [mk(false, 'wall'), mk(true, 'wallcut')];
}

// Mặt đường, vỉa hè, bó vỉa, đường đất. u: mét từ tim đường sang phải, v: mét dọc đường.
export function roadMaterial(tx, nrm) {
  return standard({}, {
    key: 'road', defines: '#define PLK_GH 0.\n#define PLK_GEO_N normalize(vWN)\n', uniforms: { uNoise: { value: tx.noise }, ...L, ...nrm, ...MU },
    vPars: `attribute vec4 aR,aE; varying vec4 vR,vE; uniform sampler2D uNrm; varying vec3 vWN;`,
    vNormal: `vec2 wq=(modelMatrix*vec4(position,1.)).xz; vec2 ns=(texture2D(uNrm,((wq-uHg.xy)/uHg.z+.5)/uHs).rg-.5)*2.56; objectNormal=normalize(vec3(-ns.x,1.,-ns.y)); vWN=objectNormal; vR=aR; vE=aE;`,
    vEnd: `gl_Position.z-=2.*${NEAR.toFixed(2)}*(.03/gl_Position.w+.004);`,
    fPars: `varying vec4 vR,vE; varying vec3 vWN; uniform sampler2D uNoise; uniform vec4 uLit; ${MAT_FN}
float band(float x,float w){ float f=fwidth(x); return 1.-smoothstep(w-f*.5,w+f*.9,abs(x)); } float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }`,
    fSurf: `
float u=vR.x,v=vR.y,hw=vR.z,sd=vE.w,dA=v-vE.x,dB=vE.y-v; int fl=int(vR.w+.5),cl=fl&15,kd=int(vE.z+.5); bool ow=(fl&16)!=0; vec2 P=vW.xz,gx=dFdx(P),gy=dFdy(P),Q=vec2(u,v),lx=dFdx(Q),ly=dFdy(Q); float dst=length(vW-cameraPosition), pud=0., nk=1.-smoothstep(30.,160.,dst), gl=0.; vec3 N=normalize(vWN), Nw=N; Mt m; bool loc=false;
vec4 nL=texture2D(uNoise,P*.0061),n1=texture2D(uNoise,P*.017),n2=texture2D(uNoise,P*.13),n3=texture2D(uNoise,P*.71); float z=fract(n1.g*1.7+n2.r*.35);
if(kd<=2){
  float lane=kd==1?1.:0.; bool conc=kd==1&&sd<.30; float age=clamp(nL.r*.9+n1.r*.35-.18+lane*.18,0.,1.);
  if(conc){ m=mtn(M_CONCRETE,P,gx,gy,z); float j=min(abs(fract(v/4.+.5)-.5)*4.,abs(u)); m.c*=1.-.6*exp(-j*j*1800.)*nk; m.h*=1.-.8*exp(-j*j*1800.); m.c*=.95+.25*hh(vec2(floor(v/4.),sd)); }
  else { Mt a=mtn(M_ASPHALT,P,gx,gy,z), b=mtx(M_ASPHOLD,P,gx,gy); m=mBlend(a,b,smoothstep(.22,.78,age)); m.n=mix(m.n,a.n,.6);
    float ck=smoothstep(.50,.74,n1.g*.55+n2.b*.25+lane*.12+age*.12); if(ck>.02){ Mt c=mtx(M_ASPHCRACK,P.yx,gx.yx,gy.yx); float d=clamp(c.c.g/.112,0.,1.25); m.c*=mix(1.,d,ck*.9); m.n+=c.n.yx*ck*.9; m.h=mix(m.h,c.h,ck*.5); }
    float bd=lane*smoothstep(.56,.72,n1.r*.7+n2.r*.35); if(bd>.03) m=mBlend(m,mtn(M_ASPHBAD,P,gx,gy,z),bd*.8);
    if(kd!=2){ vec2 g=vec2(u/2.1+.5,v/6.7), id=floor(g), f=(g-id-.5)*vec2(2.1,6.7); float h=hh(id+floor(sd*97.)); if(h<.11){ vec2 hs=vec2(.35+.6*fract(h*71.),.6+2.3*fract(h*313.)), e=hs-abs(f+(n2.rg-.5)*.05); float in_=min(e.x,e.y), k=smoothstep(-.006,.006,in_); m.c=mix(m.c,m.c*mix(.52,.72,fract(h*911.)),k*.92); m.c*=1.-.55*smoothstep(.035,.0,abs(in_)); m.r=mix(m.r,.96,k*.6); } } }
  float w=abs(abs(u)-hw*.5); if(kd!=2&&!conc){ float tr=smoothstep(1.25,.35,abs(w-.78)); m.c*=1.+.10*tr; m.r-=.05*tr; m.c*=1.-.20*smoothstep(.55,.0,w)*(.4+.9*n2.g); }
  float oil=smoothstep(.71,.76,texture2D(uNoise,P*.083+.41).r)*smoothstep(.45,.6,n3.g*.4+n2.r*.6); m.c*=1.-.45*oil; m.r=mix(m.r,.55,oil*.7);
  float ed=kd==2?0.:smoothstep(.60,1.03,abs(u)/hw+(n2.g-.5)*.34+(n3.r-.5)*.10)*(kd==1?.95:cl>=3?.62:.34); ed=max(ed,lane*.30*smoothstep(.55,.75,n1.b)); if(ed>.03){ Mt d=mtx(M_RED,P,gx,gy); d.c*=vec3(1.45,1.35,1.25); m=mBlend(m,d,ed); }
  m.c=mix(m.c,vec3(.24,.105,.062),(.05+.10*n1.b+lane*.10)*(1.-uWet*.7));
  if(kd==0){ float wear=smoothstep(.16,.60,n2.g*.55+n3.r*.30+m.h*.28), q=0., yl=0.;
    if(hw>3.1&&dA>1.&&dB>1.){ if(!ow){ float dash=step(fract(v/9.),.36), dbl=cl<=1?1.:0.; q=max(band(u,.075)*max(dash,0.),dbl*(band(u-.16,.06)+band(u+.16,.06))); yl=1.; if(hw>6.){ float d2=step(fract(v/8.),.34), wl=band(abs(u)-hw*.5,.07)*d2; if(wl>q){ q=wl; yl=0.; } } }
      else { float ln=max(2.,floor(hw*2./3.4+.5)), lw=hw*2./ln, x=u+hw, o=abs(fract(x/lw+.5)-.5)*lw; if(x>lw*.5&&x<hw*2.-lw*.5) q=band(o,.07)*step(fract(v/8.),.34); }
      float el=band(abs(u)-hw+.32,.07); if(cl<=2&&el>q){ q=el; yl=0.; } }
    bool sA=(fl&32)!=0,sB=(fl&64)!=0; if((cl<=2&&hw>4.)||sA||sB){ float zc=0.; if((sA||cl<=2)&&dA>.8&&dA<4.) zc=1.; if((sB||cl<=2)&&dB>.8&&dB<4.) zc=1.; if(zc>0.&&vE.y-vE.x>24.){ q=max(q,step(.5,fract(u*1.05))*step(abs(u),hw-.5)); yl=0.; } if(sB&&dB>5.&&dB<5.45&&(ow||u>0.)){ q=1.; yl=0.; } if(sA&&dA>5.&&dA<5.45&&!ow&&u<0.){ q=1.; yl=0.; } }
    q=clamp(q,0.,1.)*(.12+.86*wear)*(1.-smoothstep(200.,460.,dst)); m.c=mix(m.c,mix(vec3(.60,.59,.56),vec3(.62,.38,.055),yl)*(.72+.4*n3.g),q); m.r=mix(m.r,.62,q); m.n*=1.-q*.5; }
  pud=smoothstep(.56,.76,n2.r*.52+n1.b*.34+.24*smoothstep(.75,1.,abs(u)/hw)+lane*.05-m.h*.10);
}
else if(kd==3){ loc=true; float s=fract(sd*5.17); int t=cl<=1?(s<.5?M_GRANITE:M_TERRAZZO):s<.34?M_PAVEI:s<.62?M_TERRAZZO:s<.86?M_PAVESQ:M_CONCRETE; m=mtx(t,Q,lx,ly); if(t==M_TERRAZZO){ m.c*=s<.5?vec3(1.02,.92,.90):vec3(.78,.92,1.02); m.r=max(m.r,.55); } if(t==M_PAVEI) m.c*=vec3(1.18,1.06,1.); if(t==M_GRANITE) m.c*=1.5;
  m.c*=.84+.30*n2.g; float d=smoothstep(.42,.85,n1.r*.6+n2.g*.45+(.35-m.h)*.5); m=mBlend(m,Mt(vec3(.20,.092,.052)*(.7+.6*n3.r),.45,vec2(0.),.96),d*.42); m.c*=1.-.35*smoothstep(.68,.75,texture2D(uNoise,P*.19+.2).b); pud=smoothstep(.66,.84,n2.r*.6+n1.g*.4-m.h*.15)*.8; }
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
