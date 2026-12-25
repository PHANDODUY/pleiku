// Bầu trời, mặt trời thật theo vị trí Pleiku, trăng, sao, mây, sương, mưa, sét, cầu vồng và ánh sáng môi trường.
import { T, G, SKY_FN, Q } from './shader.js';
import { Atmos, skySH, SKY_W, SKY_H } from './atmos.js';
import { Clouds } from './clouds.js';
import { TRI } from './quad.js';
import { clamp, lerp, damp, smooth, sat, hash } from '../core/util.js';

export const WEATHER = {
  nang_nhe: { n: 'Nắng nhẹ', cloud: .4, haze: 1, mist: 0, rain: 0, wind: .7, sun: 1 },
  nang_gat: { n: 'Nắng gắt', cloud: .24, haze: 1.3, mist: 0, rain: 0, wind: .45, sun: 1.1, hot: 1 },
  nhieu_may: { n: 'Trời nhiều mây', cloud: .72, haze: 1.7, mist: 0, rain: 0, wind: 1, sun: .5 },
  suong_mu: { n: 'Sương mù', cloud: .55, haze: 3.5, mist: 1, rain: 0, wind: .3, sun: .5 },
  mua_phun: { n: 'Mưa phùn', cloud: .86, haze: 4.5, mist: .28, rain: .3, wind: .8, sun: .12 },
  mua_lon: { n: 'Mưa lớn Tây Nguyên', cloud: .97, haze: 9, mist: .2, rain: 1, wind: 1.7, sun: .04 },
  giong_set: { n: 'Giông sét', cloud: 1, haze: 7, mist: .1, rain: .85, wind: 2.4, sun: .03, storm: 1 },
  cau_vong: { n: 'Cầu vồng sau mưa', cloud: .5, haze: 1.6, mist: .06, rain: 0, wind: .8, sun: .95, wet: .75, bow: 1 },
  da_quy: { n: 'Mùa hoa dã quỳ', cloud: .34, haze: .9, mist: 0, rain: 0, wind: 1, sun: 1.05, season: 1 },
};
const NEXT = { nang_nhe: ['nang_gat', 'nhieu_may', 'da_quy', 'nang_nhe'], nang_gat: ['nang_nhe', 'nhieu_may', 'giong_set'], nhieu_may: ['mua_phun', 'mua_lon', 'nang_nhe'], suong_mu: ['nang_nhe', 'da_quy'], mua_phun: ['nhieu_may', 'mua_lon', 'cau_vong'], mua_lon: ['cau_vong', 'mua_phun', 'giong_set'], giong_set: ['mua_lon', 'cau_vong'], cau_vong: ['nang_nhe', 'da_quy'], da_quy: ['nang_nhe', 'nhieu_may', 'da_quy'] };

// Các mốc giờ trong yêu cầu đồ họa
export const PRESET_HOURS = [[6, 'Sáng sớm có sương'], [9, 'Buổi sáng trong'], [12, 'Giữa trưa'], [15.5, 'Chiều ấm'], [17.25, 'Giờ vàng'], [18, 'Giờ xanh'], [20, 'Phố đêm'], [23, 'Khuya']];
export const START_HOUR = 16.75;

const D = Math.PI / 180, LAT = 13.98 * D, LON = 108, DOY = 358;       // 24/12, múi giờ +7
// Hướng mặt trời thật tại Pleiku. x đông, y lên, z nam.
export function sunAt(hour, day, out) {
  const n = DOY + day - 1, b = 2 * Math.PI * (n - 81) / 365, eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), dc = -23.44 * D * Math.cos(2 * Math.PI * (n + 10) / 365), H = (hour + (LON - 105) / 15 + eot / 60 - 12) * 15 * D;
  return out.set(-Math.cos(dc) * Math.sin(H), Math.sin(LAT) * Math.sin(dc) + Math.cos(LAT) * Math.cos(dc) * Math.cos(H), -(Math.sin(dc) * Math.cos(LAT) - Math.cos(dc) * Math.sin(LAT) * Math.cos(H)));
}
const lum = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722, SKYL = 2, GAIN = 1.5;   // GAIN: bù phần tán xạ nhiều lần và bụi khí mà bảng màu trời tính thiếu (trời thật cho khoảng 14% độ rọi của nắng)

export class Env {
  constructor(scene, renderer, noise) {
    Object.assign(this, { scene, r: renderer, hour: START_HOUR, day: 1, rate: 1 / 60, auto: true, kind: 'nang_nhe', left: 240, flash: 0, nextBolt: 6, onThunder: null, elev: 8, night: 0, exposure: 1, frame: 0, envAge: 1e9 });
    this.w = { cloud: .4, haze: 1, mist: 0, rain: 0, wind: .7, sun: 1, wet: 0, bow: 0, season: 0, hot: 0, storm: 0 };
    this.look = { key: .88, pow: .62, amb: 1.04, sat: .64, wb: .42 };   // key: mức sáng, pow: mắt thích nghi, amb: ánh sáng trời, sat: độ màu của ánh sáng trời, wb: cân bằng trắng
    this.sd = new T.Vector3(); this.moon = new T.Vector3(); this.key = new T.Vector3(); this.off = new T.Vector2(); this.sunC = [1, 1, 1]; this.atm = new Atmos(2);
    this.half = new Uint16Array(SKY_W * SKY_H * 2 * 4); const lt = this.lut = new T.DataTexture(this.half, SKY_W, SKY_H * 2, T.RGBAFormat, T.HalfFloatType); lt.minFilter = lt.magFilter = T.LinearFilter; G.uSkyLut.value = lt; noise.wrapS = noise.wrapT = T.RepeatWrapping; G.uCloudW.value = noise;
    this.clouds = new Clouds(renderer, noise);
    this.u = { ...this.clouds.out, uFlash: { value: 0 }, uBow: { value: 0 }, uStar: { value: 0 }, uMoon: { value: this.moon }, uMoonK: { value: 0 }, uSunL: { value: new T.Vector3() }, uGroundL: { value: new T.Vector3() }, uEnv: { value: 0 }, uNoise: { value: noise } };
    this.sky = new T.Mesh(TRI, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...G, ...this.u }, depthWrite: false, depthTest: true, vertexShader: 'varying vec3 vD; void main(){ vec4 p=inverse(projectionMatrix)*vec4(position.xy,1.,1.); vD=inverse(mat3(viewMatrix))*(p.xyz/p.w); gl_Position=vec4(position.xy,.9999999,1.); }',
      fragmentShader: /* glsl */`varying vec3 vD; uniform sampler2D uCA,uCB,uNoise; uniform float uCMix,uFlash,uBow,uStar,uMoonK,uEnv; uniform vec3 uMoon,uSunL,uGroundL; ${SKY_FN}
vec4 cub(sampler2D t,vec2 q){ vec2 s=vec2(textureSize(t,0)), p=q*s-.5, i=floor(p), f=p-i; f=f*f*(3.-2.*f); return textureLod(t,(i+f+.5)/s,0.); }
void main(){ vec3 d=normalize(vD), dh=normalize(vec3(d.x,max(d.y,.0005),d.z)); vec3 c=skyLut(dh); vec4 cl=vec4(0.,0.,0.,1.);
if(d.y>0.){ vec2 q=vec2(atan(d.z,d.x)/6.2831853+.5,sqrt(asin(clamp(d.y,0.,1.))*.6366198)); // Biến thiên nhỏ ở mép mây, cố định trong không gian thay vì bám màn hình.
  vec2 air=d.xz/(d.y+.23);
  vec2 grain=texture2D(uNoise,air*.12).rg-.5;
  grain+=.41*(texture2D(uNoise,air*.55).ba-.5);
  q+=grain*vec2(.005,.019)*smoothstep(.015,.24,d.y);
  cl=mix(cub(uCA,q),cub(uCB,q),uCMix); }
if(uEnv<.5){ float sd=dot(d,uSunDir), r=acos(clamp(sd,-1.,1.))/.0052; if(r<1.6){ float m=sqrt(max(0.,1.-r*r)); c+=uSunL*smoothstep(1.06,.94,r)*(.45+.55*m)*smoothstep(-.012,.004,d.y); }
 float md=dot(d,uMoon); if(uMoonK>.01&&md>.999){ vec3 x=normalize(cross(uMoon,vec3(0.,1.,.01))), y=cross(x,uMoon); vec2 p=vec2(dot(d,x),dot(d,y))/.0068; float a=smoothstep(1.03,.95,length(p)); vec4 n=texture2D(uNoise,p*.09+.3), n2=texture2D(uNoise,p*.31+.6); c+=vec3(.95,.97,1.)*uMoonK*a*(.72+.42*smoothstep(.35,.7,n.r)-.16*n2.g); }
 if(uMoonK>.01) c+=vec3(.55,.68,1.)*uMoonK*(pow(max(md,0.),900.)*.055+pow(max(md,0.),60.)*.006);
 if(uStar>.01&&d.y>0.){ vec3 a=d*230.,i=floor(a); float h=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.55), g=fract(h*913.7), s=smoothstep(.36,.0,length(fract(a)-.5))*step(.9962,h); c+=mix(vec3(1.,.86,.7),vec3(.78,.88,1.),g)*s*uStar*(.12+g*g*.9)*smoothstep(0.,.25,d.y);
  float mw=dot(d,vec3(.62,.35,.7)); vec2 mp=vec2(mw,dot(d,vec3(-.7,.1,.7))); c+=vec3(.10,.115,.17)*uStar*.09*smoothstep(.36,.0,abs(mw))*(.35+texture2D(uNoise,mp*1.3).r)*smoothstep(0.,.3,d.y); } }
// Khí trời trong xanh hơn ở cao độ lớn, giữ sắc ấm ở chân trời lúc chiều và mây mưa.
float clear=smoothstep(.01,.43,uSunDir.y)*(1.-uGrey.w);
c*=mix(vec3(1.),vec3(.54,.85,1.19),clear*smoothstep(.01,.44,d.y));
c=c*cl.a+cl.rgb; c+=vec3(.62,.72,1.)*uFlash*(.25+(1.-cl.a)*1.6);
if(uBow>.01&&d.y>-.01){ float a=degrees(acos(clamp(dot(d,-uSunDir),-1.,1.))), t=(a-40.4)/2.2, t2=(a-50.6)/3.2; vec3 b=vec3(0.); if(t>-.3&&t<1.3) b=clamp(vec3(1.-abs(t-1.)*2.1,1.-abs(t-.52)*2.3,1.-abs(t-.08)*2.3),0.,1.); if(t2>-.3&&t2<1.3) b+=.22*clamp(vec3(1.-abs(t2)*2.1,1.-abs(t2-.5)*2.3,1.-abs(t2-.95)*2.3),0.,1.); c+=(b*.17+vec3(.028)*step(a,40.4))*uBow*smoothstep(-.02,.08,d.y); }
if(d.y<0.) c=mix(c,uGroundL,uEnv>.5?smoothstep(.02,-.10,d.y):smoothstep(0.,-.05,d.y)*.6); gl_FragColor=vec4(c,0.); }` }));
    this.sky.frustumCulled = false; this.sky.renderOrder = 60; this.sky.layers.enable(SKYL); scene.add(this.sky);
    this.cube = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType, format: T.RGBAFormat, generateMipmaps: false, depthBuffer: false }); this.cubeCam = new T.CubeCamera(.1, 10, this.cube); this.cubeCam.layers.set(SKYL); for (const c of this.cubeCam.children) c.layers.set(SKYL); this.pm = new T.PMREMGenerator(renderer); this.pmrt = null;
    this.makeRain(); this.tick(0, new T.Vector3(), true);
  }
  makeRain() { // max(0, ...): khi khử răng cưa nhiều mẫu, vX có thể vượt ra ngoài -1..1 và làm vệt mưa thành màu đen
    const n = 2600, rp = new Float32Array(n * 18), re = new Float32Array(n * 12), C = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]; for (let i = 0; i < n; i++) { const p = [hash(i, 1) * 26, hash(i, 2) * 16, hash(i, 3) * 26]; for (let k = 0; k < 6; k++) { rp.set(p, (i * 6 + k) * 3); re.set(C[k], (i * 6 + k) * 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(rp, 3)); g.setAttribute('e', new T.BufferAttribute(re, 2)); this.ru = { uTime: G.uTime, uRain: G.uRain, uC: { value: new T.Color() }, uWd: { value: new T.Vector2() } };
    this.rain = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: this.ru, vertexShader: 'attribute vec2 e; uniform float uTime,uRain; uniform vec2 uWd; varying float vA; varying float vX; void main(){ vec3 b=vec3(26.,16.,26.), v=vec3(uWd.x,-15.,uWd.y); vec3 p=mod(position+v*uTime-cameraPosition+b*.5,b)-b*.5; float d=length(p); vec3 ax=normalize(v), sd=normalize(cross(ax,p)); p+=sd*e.x*(.0011+.0009*d*.35)-v*e.y*.028*(.7+uRain*.5); vX=e.x; vA=(.16+.3*uRain)*step(fract(position.x*7.13+position.z*3.7),uRain)*smoothstep(13.,9.,d)*smoothstep(.4,1.6,d); gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.); }', fragmentShader: 'uniform vec3 uC; varying float vA,vX; void main(){ if(vA<.004) discard; gl_FragColor=vec4(uC,vA*max(0.,1.-vX*vX)); }' }));
    this.rain.frustumCulled = false; this.rain.renderOrder = 90; this.rain.visible = false; this.scene.add(this.rain);
  }

  quality(q) { this.clouds.config(q.clouds > 1 ? { w: 2048, steps: 128, cycle: 128 } : q.clouds ? { w: 1536, steps: 96, cycle: 128 } : { w: 768, steps: 64, cycle: 96 }); this.force = true; }
  setWeather(k, now) { if (!WEATHER[k]) return; this.kind = k; this.left = 200 + Math.random() * 260; if (now) { const t = WEATHER[k]; for (const q in this.w) if (q !== 'wet') this.w[q] = t[q] || 0; this.w.wet = Math.max(t.rain ? .9 : 0, t.wet || 0); this.now = 1; } }
  get isRain() { return this.w.rain > .12; }
  get grip() { return 1 - this.w.wet * .32; }

  tick(dt, cam, force) {
    const w = this.w, tg = WEATHER[this.kind], k = force ? 1e3 : .07; this.frame++; force = force || this.now; this.now = 0;
    for (const q of ['cloud', 'haze', 'mist', 'rain', 'wind', 'sun', 'bow', 'season', 'hot', 'storm']) w[q] = damp(w[q], tg[q] || 0, k, dt);
    w.wet = clamp(w.wet + dt * (w.rain > .05 ? .02 + w.rain * .06 : -(.004 + .008 * sat(this.elev / 40))), 0, 1); if (tg.wet && w.wet < tg.wet && force) w.wet = tg.wet;
    this.hour += dt * this.rate; if (this.hour >= 24) { this.hour -= 24; this.day++; }
    if (this.auto && !force) { this.left -= dt; if (this.left < 0) { const h = this.hour, l = NEXT[this.kind]; this.setWeather(h > 4 && h < 7 && Math.random() < .45 ? 'suong_mu' : l[Math.random() * l.length | 0]); } }
    const s = sunAt(this.hour, this.day, this.sd), el = this.elev = Math.asin(clamp(s.y, -1, 1)) / D, night = this.night = 1 - smooth(-9, 0, el), cov = w.cloud, grey = smooth(.62, .96, cov);

    // bảng màu trời: tính lại khi mặt trời đi được một quãng nhỏ, chia ra nhiều khung hình
    const hz = clamp(1.6 + w.haze * .7, 1.5, 5); if (force || !this.lutY || (!this.atm.job && Math.abs(s.y - this.lutY[0]) > .0022) || (!this.atm.job && Math.abs(hz - this.atm.haze) > .35)) { this.atm.set(hz); this.atm.begin(s.y); this.jobS = s.clone(); }
    if (this.atm.job && this.atm.step(force ? 99 : 4)) { const L = this.L = this.atm.job.out, h = this.half; this.atm.job = null; for (let i = 0; i < L.length; i++) if (i % 4 < 3) L[i] *= GAIN; this.lutY = [this.jobS.y]; for (let i = 0; i < h.length; i++) h[i] = T.DataUtils.toHalfFloat(L[i]); this.lut.needsUpdate = true; this.dirty = true; }
    const E0 = G.uE0.value = 4, st = this.atm.sun(s.y), sun = st.map(v => v * E0 * w.sun), clearSun = lum(st) * E0;
    // trời đêm: trăng tròn ngày 24/12, ánh thành phố nhạt ở chân trời
    const nk = 1 - smooth(-12, -3, el), mk = this.moonK = nk * (1 - grey * .85); G.uNightZ.value.set(.0024, .0043, .0105).multiplyScalar(nk * (1 - grey * .3)); G.uNightH.value.set(.0085, .0088, .0125).multiplyScalar(nk);
    this.moon.set(-s.x * .82 + .2, Math.max(.32, -s.y), -s.z * .82 - .28).normalize(); const useMoon = el < -2.4, moonE = [.030, .042, .064].map(v => v * mk * 1.25);
    this.key.copy(useMoon ? this.moon : s); if (this.key.y < .035) { this.key.y = .035; this.key.normalize(); }
    const kE = useMoon ? moonE : sun; G.uKeyE.value.set(...kE); G.uKeyDir.value.copy(this.key); G.uSunDir.value.copy(s);
    if (w.storm > .4) { this.nextBolt -= dt; if (this.nextBolt < 0) { this.nextBolt = 4 + Math.random() * 11; this.flash = 1; this.onThunder && this.onThunder(.5 + Math.random() * 2.5); } } this.flash = Math.max(0, this.flash - dt * 3.4); const fl = this.flash * (Math.sin(this.flash * 40) > -.2 ? 1 : .2);

    // ánh sáng gián tiếp: chiếu trời lên điều hoà cầu, cộng phần đất và nhà hắt lại. amb: đưa độ rọi khuếch tán về mức đo thực tế
    // (khoảng 15% nắng trực tiếp lúc trưa, 20% khi nắng xiên, thêm phần mây trắng hắt xuống)
    const K0 = this.look, amb = lerp(1.95, 1.5, smooth(5, 35, el)) * (1 + cov * .25) * lerp(1, K0.amb, 1 - night), L = this.L, sy = Math.max(s.y, 0), pre = skySH(L, [s.x, s.y, s.z], E0, [0, 0, 0], null), skyE = pre.up.map(v => v * amb), direct = sun.map(v => v * sy), clear = lum(st) * E0 * sy + lum(skyE);
    const gl = clear * (.30 - .16 * w.rain - .06 * w.storm) / Math.PI, gc = [gl * .97, gl, gl * 1.05]; const mixE = skyE.map((v, i) => lerp(v + nk * [.012, .019, .040][i] * .55, gc[i] * Math.PI * .95 + nk * .012, grey)); const day = 1 - night;
    const gr = [.17, .135, .095].map((a, i) => a * (direct[i] * (1 - grey * .6) + mixE[i]) / Math.PI); const res = skySH(L, [s.x, s.y, s.z], E0, gr, [0, 1, 2].map(i => nk * [.0042, .0066, .0135][i])), S = res.sh;
    for (let i = 0; i < 9; i++) { const o = i * 3, g0 = i ? (i === 1 ? .488603 * Math.PI * .8 : 0) : .282095 * Math.PI * 4 * .72; G.uSH.value[i].set(...[0, 1, 2].map(q => lerp(S[o + q] * amb, gc[q] * g0, grey) + fl * (i ? 0 : 1.2))); }
    // trời thật có mây trắng và hơi nước, nên ánh sáng trong bóng râm ngả xanh ít hơn nhiều so với trời quang tính bằng tán xạ
    const nt = 1 - K0.sat, gy = v => { const l = lum(v); return v.map(c => lerp(l, c, 1 - nt * (1 - night * .5))); }; for (const v of G.uSH.value) v.set(...gy([v.x, v.y, v.z])); const mE = gy(mixE); mixE.splice(0, 3, ...mE);
    const cl = 1 - grey * .5; this.skyE = mixE; G.uGrey.value.set(gc[0], gc[1], gc[2], grey * .94); G.uBounce.value.set(...[.33, .285, .225].map((a, i) => a * (direct[i] * .55 * cl + kE[i] * .10 * day + mixE[i] * .62)));
    this.u.uGroundL.value.set(...gr); this.u.uSunL.value.set(...st.map(v => v * 950 * w.sun)); this.u.uMoonK.value = mk * .9; this.u.uStar.value = smooth(-6, -13, el) * (1 - grey) * .5; this.u.uFlash.value = fl * .8; this.u.uBow.value = w.bow * sat(el / 5) * (el < 42 ? 1 : 0) * .5 * clearSun / 3;

    // không khí và sương
    const dawn = smooth(4.4, 5.6, this.hour) * (1 - smooth(6.9, 8.4, this.hour)), mist = Math.max(w.mist, dawn * .42), hk = w.haze * (1 + dawn * 1.1); G.uBeta.value.set(3.4e-5 + 4.6e-5 * hk, 6.3e-5 + 4.7e-5 * hk, 1.13e-4 + 4.9e-5 * hk);
    G.uMist.value.set(mist * .0052 + w.rain * .0006, .034 - .016 * w.mist, this.fogY ?? 60, .62); G.uMistC.value.set(...mixE.map(v => v / Math.PI * .92));
    // Phơi sáng cơ sở như máy đo sáng: trung bình có trọng số của mặt đất, tường và bầu trời, đưa về mức xám trung bình.
    // Số mũ dưới 1 để trưa vẫn sáng hơn chiều, như mắt người thích nghi một phần. Trưa khoảng 1,19; 16:45 khoảng 1,85.
    const lE = lum(mixE), lS = lum(sun), Eh = lE + lum(direct), avg = .45 * .17 * Eh / Math.PI + .20 * .40 * (lE * .7 + lS * .5 * Math.sqrt(Math.max(0, 1 - sy * sy))) / Math.PI + .35 * lE / Math.PI + (useMoon ? lum(moonE) * .03 : 0) + .0006; const day1 = smooth(-4, 8, el); this.exposure = clamp(K0.key * lerp(.40, 1, day1) * (1 - .20 * w.rain) * (1 + .14 * smooth(20, 50, el)) / Math.pow(avg, K0.pow), .5, lerp(9, 16, day1)) * (1 + w.hot * .06);   // đêm giữ tối, trưa sáng thêm một chút
    // cân bằng trắng một phần theo màu ánh sáng trời, như máy ảnh để tự động: bóng râm bớt xanh, nắng chiều vẫn ấm
    { const A = mixE.map(v => v / Math.max(1e-6, lE)), K = lS > 1e-4 ? sun.map(v => v / lS) : [1, 1, 1], g = [0, 1, 2].map(i => Math.pow(Math.max(.05, A[i]), -K0.wb * day) * Math.pow(Math.max(.05, K[i]), -.10 * day)), l = lum(g); this.wb = g.map(v => v / l); }
    G.uWind.value = w.wind; G.uWet.value = w.wet; G.uRain.value = w.rain; G.uNight.value = night; G.uHour.value = this.hour; G.uSeason.value = w.season; G.uCloudP.value.set(this.off.x, this.off.y, cov, (1 - grey) * smooth(-1, 6, el)); this.off.x += dt * 26 * w.wind; this.off.y += dt * 11 * w.wind;
    const lamp = Math.max(1 - smooth(-3.5, 1.2, el), smooth(.5, .9, w.rain) * .6); this.lamp = G.uLampOn.value = lamp; const h = this.hour, late = h < 4.5 ? 0 : h < 6 ? smooth(4.5, 6, h) : h < 21 ? 1 : 1 - smooth(21, 23.6, h); this.late = late;
    this.lit = [lerp(.07, .62, late) * (h > 5 && h < 17 ? .4 : 1), h > 6 && h < 21.5 ? .92 : h >= 21.5 && h < 23.5 ? .4 : .1, lamp * lerp(.25, 1, late) * .95];

    // mây
    const P = this.cp = this.cp || { sun: new T.Vector3(), dir: new T.Vector3(), ambT: new T.Vector3(), ambB: new T.Vector3() }, hi = this.atm.sun(Math.min(1, s.y + .035)); P.x = this.off.x; P.z = this.off.y; P.cover = cov; P.t = (G.uTime.value * .0004) % 1; P.dark = w.rain * 1.1 + w.storm * .6; P.sun.set(...(useMoon ? moonE : hi.map(v => v * E0))); P.dir.copy(this.key); P.ambT.set(...[0, 1, 2].map(i => lerp(mixE[i] / Math.PI * 1.25, gc[i] * 1.15, grey))); P.ambB.set(...gr); P.air = 1.1e-5 + 9e-6 * w.haze;
    this.ru.uC.value.setRGB(...mixE.map(v => v / Math.PI * 1.35 + .012 * lamp)); this.ru.uWd.value.set(w.wind * 2.2, w.wind * .9); this.rain.visible = w.rain > .02; this.force = this.force || force;
  }
  // phần việc cần GPU: mây và bản đồ môi trường. Gọi sau tick(), trước khi vẽ cảnh.
  render(dt) {
    const f = this.force; this.force = false; this.clouds.update(this.cp, f); this.envAge += dt; if (!f && this.pmrt && this.envAge < (Q.envRate || 6)) return; this.envAge = 0;
    const vis = this.scene.visible, e = this.scene.environment; this.u.uEnv.value = 1; this.scene.environment = null; this.cubeCam.position.set(0, 0, 0); this.cubeCam.update(this.r, this.scene); this.u.uEnv.value = 0; this.scene.visible = vis; const rt = this.pm.fromCubemap(this.cube.texture, this.pmrt); this.pmrt = rt; this.scene.environment = rt.texture; this.r.setRenderTarget(null);
  }
}
