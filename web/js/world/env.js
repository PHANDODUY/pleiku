// Trời, mặt trời, mặt trăng, mây, sao, sương, mưa, sét, cầu vồng và độ ướt.
import { T, G, SKY_FN } from './shade.js';
import { L } from './materials.js';
import { clamp, lerp, damp, smooth, sat, hash, TAU } from '../core/util.js';

// bảng màu theo độ cao mặt trời: [độ, đỉnh trời, chân trời, phía mặt trời, màu nắng, cường độ nắng, trời hắt, đất hắt, cường độ hắt, phơi sáng]
const KEY = [
  [-18, '#040813', '#0b1428', '#0b1428', '#8fb0ff', .5, '#20304f', '#0c1018', .62, 1.0],
  [-10, '#091228', '#1b2546', '#372c4e', '#8fb0ff', .4, '#2a3858', '#12141c', .75, 1.0],
  [-5, '#1a2a5c', '#4b3f72', '#c9604a', '#ff9a6a', .02, '#5a5a86', '#2a2226', .95, .98],
  [-1, '#2e467f', '#8d6a93', '#ff8a3c', '#ff7a3a', .5, '#8a7da0', '#4a3428', 1.05, .92],
  [3, '#3f67a8', '#c9a79c', '#ffb05e', '#ff9a4e', 1.9, '#b3aec2', '#7c5e4a', 1.45, .88],
  [10, '#417fc6', '#cbd6dc', '#ffe2b0', '#ffcf94', 2.9, '#bccbe0', '#957a60', 1.65, .8],
  [30, '#2f72c4', '#bcd6ea', '#e8eef0', '#fff0d8', 3.5, '#c6d8f0', '#a08a70', 1.75, .74],
  [60, '#2768bd', '#afd1ea', '#d0e3f0', '#fff8ec', 3.9, '#cadcf4', '#a68c72', 1.8, .7],
].map(k => k.map(v => typeof v === 'string' ? new T.Color(v) : v));

export const WEATHER = {
  nang_nhe: { n: 'Nắng nhẹ', cloud: .34, haze: 1, mist: 0, rain: 0, wind: .7, sun: 1 },
  nang_gat: { n: 'Nắng gắt', cloud: .16, haze: 1.25, mist: 0, rain: 0, wind: .45, sun: 1.12, hot: 1 },
  nhieu_may: { n: 'Trời nhiều mây', cloud: .72, haze: 1.6, mist: 0, rain: 0, wind: 1, sun: .42 },
  suong_mu: { n: 'Sương mù', cloud: .6, haze: 9, mist: 1, rain: 0, wind: .3, sun: .34 },
  mua_phun: { n: 'Mưa phùn', cloud: .84, haze: 4.5, mist: .3, rain: .3, wind: .8, sun: .2 },
  mua_lon: { n: 'Mưa lớn Tây Nguyên', cloud: .97, haze: 9, mist: .2, rain: 1, wind: 1.7, sun: .07 },
  giong_set: { n: 'Giông sét', cloud: 1, haze: 7, mist: .1, rain: .85, wind: 2.4, sun: .05, storm: 1 },
  cau_vong: { n: 'Cầu vồng sau mưa', cloud: .42, haze: 1.8, mist: .08, rain: 0, wind: .8, sun: .95, wet: .75, bow: 1 },
  da_quy: { n: 'Mùa hoa dã quỳ', cloud: .26, haze: .9, mist: 0, rain: 0, wind: 1, sun: 1.05, season: 1 },
};
const NEXT = { nang_nhe: ['nang_gat', 'nhieu_may', 'da_quy', 'nang_nhe'], nang_gat: ['nang_nhe', 'nhieu_may', 'giong_set'], nhieu_may: ['mua_phun', 'mua_lon', 'nang_nhe'], suong_mu: ['nang_nhe', 'da_quy'], mua_phun: ['nhieu_may', 'mua_lon', 'cau_vong'], mua_lon: ['cau_vong', 'mua_phun', 'giong_set'], giong_set: ['mua_lon', 'cau_vong'], cau_vong: ['nang_nhe', 'da_quy'], da_quy: ['nang_nhe', 'nhieu_may', 'da_quy'] };

export class Env {
  constructor(scene, renderer, tx) {
    this.scene = scene; this.r = renderer; this.hour = 16.6; this.day = 1; this.rate = 1 / 60; this.auto = true; this.w = { cloud: .34, haze: 1, mist: 0, rain: 0, wind: .7, sun: 1, wet: 0, bow: 0, season: 0, hot: 0, storm: 0 }; this.kind = 'nang_nhe'; this.left = 240; this.flash = 0; this.nextBolt = 6; this.onThunder = null; this.shadowR = 62; this.elev = 20;
    this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(1024, 1024); s.camera.near = 1; s.camera.far = 420; s.bias = -.0006; s.normalBias = .35; this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1); scene.add(this.sun, this.sun.target, this.hemi); scene.fog = new T.FogExp2(0xffffff, .001);
    this.u = { uNoise: { value: tx.noise }, uCloud: { value: .3 }, uFlash: { value: 0 }, uBow: { value: 0 }, uMoon: { value: new T.Vector3() }, uCT: { value: 0 }, uCloudC: { value: new T.Color() }, uCloudS: { value: new T.Color() }, uStar: { value: 0 } };
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    this.sky = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...G, ...this.u }, depthWrite: false, fog: false, vertexShader: `varying vec3 vD; void main(){ vec4 p=inverse(projectionMatrix)*vec4(position.xy,1.,1.); vD=inverse(mat3(viewMatrix))*(p.xyz/p.w); gl_Position=vec4(position.xy,.99999,1.); }`,
      fragmentShader: `varying vec3 vD; uniform sampler2D uNoise; uniform float uCloud,uFlash,uBow,uCT,uStar,uNight; uniform vec3 uMoon,uCloudC,uCloudS; ${SKY_FN}
float cl(vec2 q){ return texture2D(uNoise,q*.11+uCT).r*.56+texture2D(uNoise,q*.31-uCT*.6).g*.29+texture2D(uNoise,q*.83+uCT*1.7).a*.15; }
void main(){ vec3 d=normalize(vD); vec3 c=skyBase(vec3(d.x,max(d.y,0.),d.z)); float sd=max(dot(d,uSunDir),0.), up=max(d.y,0.); float den=0.;
if(d.y>.004){ vec2 q=d.xz/(d.y+.09); float n=cl(q),e=1.02-uCloud*.86; den=smoothstep(e-.16,e+.17,n)*smoothstep(0.,.13,d.y); if(den>.002){ vec2 L=uSunDir.xz/(abs(uSunDir.y)+.35)*.16; float n2=cl(q+L); float lit=clamp((n-n2)*2.6+.62-den*.28,0.,1.); vec3 cc=mix(uCloudS,uCloudC,lit); cc+=uSunCol*pow(sd,10.)*.22*(1.-den*.6); c=mix(c,mix(cc,c,.35*pow(1.-up,8.)),den*.94); } }
float clr=1.-den; c+=uSunCol*(smoothstep(.99955,.99985,sd)*9.*step(-.03,uSunDir.y)+pow(sd,420.)*.7+pow(sd,38.)*.11)*clr;
float md=dot(d,uMoon); if(uNight>.02&&md>.9){ c+=vec3(.9,.95,1.)*uNight*(smoothstep(.99962,.99975,md)*(.75+.5*texture2D(uNoise,d.xz*9.).r)*1.4+pow(max(md,0.),260.)*.12)*clr; }
if(uStar>.01&&d.y>0.){ vec3 a=d*170.; vec3 i=floor(a); float h=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.55); float s=smoothstep(.42,.0,length(fract(a)-.5))*step(.9965,h); c+=vec3(.85,.92,1.)*s*uStar*clr*(.5+fract(h*913.))*2.2*smoothstep(0.,.2,d.y); vec2 mw=vec2(dot(d,vec3(.62,.35,.7)),dot(d,vec3(-.7,.1,.7))); c+=vec3(.11,.12,.18)*uStar*clr*smoothstep(.34,.0,abs(mw.x))*texture2D(uNoise,mw*1.3).r*.5; }
if(uBow>.01){ float a=acos(clamp(dot(d,-uSunDir),-1.,1.))*57.2958; float t=(a-40.2)/2.4; if(t>-.2&&t<1.2){ vec3 r=clamp(vec3(1.-abs(t-1.)*2.2,1.-abs(t-.5)*2.4,1.-abs(t-.08)*2.4),0.,1.); c+=r*uBow*.34*smoothstep(-.02,.1,d.y); } c+=vec3(.05)*uBow*step(a,40.2)*step(0.,d.y); }
c+=vec3(.7,.78,1.)*uFlash*(.25+den); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.sky.frustumCulled = false; this.sky.renderOrder = 50; scene.add(this.sky);
    // mưa: vệt rơi quanh camera
    const n = 1700, rp = new Float32Array(n * 6), rs = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = hash(i, 1) * 30, y = hash(i, 2) * 18, z = hash(i, 3) * 30; rp.set([x, y, z, x, y, z], i * 6); rs[i * 2] = 0; rs[i * 2 + 1] = 1; }
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('e', new T.BufferAttribute(rs, 1)); this.ru = { uTime: G.uTime, uRain: { value: 0 }, uC: { value: new T.Color() }, uWd: { value: new T.Vector2() } };
    this.rain = new T.LineSegments(rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: this.ru, vertexShader: `attribute float e; uniform float uTime,uRain; uniform vec2 uWd; varying float vA; void main(){ vec3 b=vec3(30.,18.,30.), v=vec3(uWd.x,-17.,uWd.y); vec3 p=position+v*uTime; p=mod(p-cameraPosition+b*.5,b)-b*.5; p-=v*e*.034*(.6+uRain*.6); vA=(.1+.24*uRain)*(1.-e*.7)*step(fract(position.x*7.13+position.z*3.7),uRain); gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.); }`, fragmentShader: `uniform vec3 uC; varying float vA; void main(){ if(vA<.005) discard; gl_FragColor=vec4(uC,vA); }` })); this.rain.frustumCulled = false; this.rain.renderOrder = 90; scene.add(this.rain); this.tick(0, new T.Vector3(), true);
  }
  setWeather(k, now) { if (!WEATHER[k]) return; this.kind = k; this.left = 200 + Math.random() * 260; if (now) { const t = WEATHER[k]; for (const q in this.w) if (q !== 'wet') this.w[q] = t[q] || 0; this.w.wet = Math.max(t.rain ? .9 : 0, t.wet || 0); } }
  get isRain() { return this.w.rain > .12; }
  get grip() { return 1 - this.w.wet * .32; }
  tick(dt, cam, force) {
    const w = this.w, tg = WEATHER[this.kind], k = force ? 1e3 : .07; for (const q of ['cloud', 'haze', 'mist', 'rain', 'wind', 'sun', 'bow', 'season', 'hot', 'storm']) w[q] = damp(w[q], tg[q] || 0, k, dt); w.wet = clamp(w.wet + dt * (w.rain > .05 ? .02 + w.rain * .06 : -(.004 + .008 * sat(this.elev / 40))), 0, 1); if (tg.wet && w.wet < tg.wet && force) w.wet = tg.wet;
    this.hour += dt * this.rate; if (this.hour >= 24) { this.hour -= 24; this.day++; } if (this.auto && !force) { this.left -= dt; if (this.left < 0) { const h = this.hour, l = NEXT[this.kind]; this.setWeather(h > 4 && h < 7 && Math.random() < .45 ? 'suong_mu' : l[Math.random() * l.length | 0]); } }
    const H = (this.hour - 11.6) * Math.PI / 12, dc = -18 * Math.PI / 180, la = 14 * Math.PI / 180, sd = new T.Vector3(-Math.cos(dc) * Math.sin(H), Math.sin(la) * Math.sin(dc) + Math.cos(la) * Math.cos(dc) * Math.cos(H), -(Math.cos(la) * Math.sin(dc) - Math.sin(la) * Math.cos(dc) * Math.cos(H))); const el = this.elev = Math.asin(clamp(sd.y, -1, 1)) * 57.2958;
    let i = 0; while (i < KEY.length - 2 && KEY[i + 1][0] < el) i++; const A = KEY[i], B = KEY[i + 1], t = sat((el - A[0]) / (B[0] - A[0])), C = j => A[j].clone().lerp(B[j], t), N = j => lerp(A[j], B[j], t);
    const grey = sat((w.cloud - .45) * 1.7), night = this.night = 1 - smooth(-9, 1, el), zen = C(1), hor = C(2), glow = C(3), dayK = 1 - night, gz = new T.Color().setRGB(.36, .4, .46).multiplyScalar(.05 + dayK * (.95 - w.rain * .45)); zen.lerp(gz, grey * .86); hor.lerp(gz.clone().multiplyScalar(1.35), grey * .8); glow.lerp(gz.clone().multiplyScalar(1.4), grey * .88);
    G.uZen.value.copy(zen); G.uHor.value.copy(hor); G.uGlow.value.copy(glow); const moon = this.u.uMoon.value.set(-sd.x * .8 + .15, Math.max(.35, -sd.y), -sd.z * .8 - .3).normalize(), useMoon = el < -5, dir = useMoon ? moon : sd, sc = C(4), si = N(5) * lerp(1, w.sun, useMoon ? .7 : 1);
    G.uSunDir.value.copy(sd); G.uSunCol.value.copy(sc).multiplyScalar(si * (useMoon ? 0 : .36) * (1 - grey * .9)); this.lightDir = (this.lightDir || new T.Vector3()).copy(dir); if (dir.y < .06) this.lightDir.setY(.06).normalize();
    if (w.storm > .4) { this.nextBolt -= dt; if (this.nextBolt < 0) { this.nextBolt = 4 + Math.random() * 11; this.flash = 1; this.onThunder && this.onThunder(.5 + Math.random() * 2.5); } } this.flash = Math.max(0, this.flash - dt * 3.4); const fl = this.flash * (Math.sin(this.flash * 40) > -.2 ? 1 : .2);
    this.sun.color.copy(sc); this.sun.intensity = si * (1 - .25 * grey) + fl * 2.4; this.hemi.color.copy(C(6)).lerp(gz.clone().multiplyScalar(2.2), grey * .7); this.hemi.groundColor.copy(C(7)); this.hemi.intensity = N(8) * lerp(1, 1.12, grey) * (1 - w.rain * .28) + fl * 1.6; this.r.toneMappingExposure = N(9) * (1 + w.hot * .08);
    const dawn = smooth(4, 5.4, this.hour) * (1 - smooth(7, 8.6, this.hour)), mist = Math.max(w.mist, dawn * .55); G.uFogD.value = .000055 * w.haze * (1 + dawn * .9); G.uFogMix.value = mist * .0042; G.uFogH.value = .018 - .006 * w.mist; G.uFogY.value = this.fogY ?? 60; G.uWind.value = w.wind; G.uWet.value = w.wet; G.uNight.value = night; G.uHour.value = this.hour; G.uSeason.value = w.season; G.uRainK.value = w.rain;
    const lamp = Math.max(1 - smooth(-3.5, 1.5, el), smooth(.5, .9, w.rain) * .6); G.uLampOn.value = lamp; const h = this.hour, late = h < 4.5 ? 0 : h < 6 ? smooth(4.5, 6, h) : h < 21 ? 1 : 1 - smooth(21, 23.6, h); L.uLit.value.set(lerp(.07, .62, late) * (h > 5 && h < 17 ? .4 : 1), h > 6 && h < 21.5 ? .92 : h >= 21.5 && h < 23.5 ? .4 : .1, lamp * lerp(.25, 1, late) * .95, 0);
    const u = this.u; u.uCloud.value = w.cloud; u.uFlash.value = fl; u.uBow.value = w.bow * sat(el / 12) * (el < 42 ? 1 : 0); u.uCT.value += dt * .0011 * w.wind; u.uStar.value = smooth(-5, -13, el) * (1 - grey); const cb = this.sun.color.clone().multiplyScalar(useMoon ? .05 : .16 * si * (1 - grey * .4)); u.uCloudC.value.copy(hor).multiplyScalar(.5).add(cb).add(new T.Color(.16, .17, .19).multiplyScalar(dayK)); u.uCloudS.value.copy(zen).multiplyScalar(.45).add(hor.clone().multiplyScalar(.42)).multiplyScalar(1 - w.rain * .3 - w.storm * .2);
    this.ru.uRain.value = w.rain; this.rain.visible = w.rain > .02; this.ru.uC.value.copy(hor).multiplyScalar(.8).addScalar(.12 + .1 * lamp); this.ru.uWd.value.set(w.wind * 2.2, w.wind * .9);
    this.follow(cam);
  }
  follow(cam) { const r = this.shadowR, c = this.sun.shadow.camera, t = this.sun.target, step = r * 2 / 1024, d = this.lightDir; if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); } const q = v => Math.round(v / (step * 8)) * step * 8; t.position.set(q(cam.x), cam.y, q(cam.z)); this.sun.position.copy(t.position).addScaledVector(d, 200); t.updateMatrixWorld(); this.sun.updateMatrixWorld(); }
}
