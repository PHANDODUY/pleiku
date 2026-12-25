// Mẫu xe lúc chạy: nạp GLB có các bộ phận chuyển động, vật liệu sơn phủ bóng dùng chung, đèn, biển số, tư thế.
import { T, G, physical, castShadow, caster } from '../gfx/shader.js';

// Bảng vật liệu theo mã trong tools/vehicles/kit.mjs: [r, g, b tuyến tính, độ nhám, kim loại, lớp phủ bóng, độ nhám lớp phủ, kiểu]
// kiểu: 1 sơn, 2 nhựa nhám, 3 lốp, 4 da yên, 5 đĩa phanh, 6 đèn trắng, 7 đèn hậu, 8 xi nhan, 9 biển số, 10 đồng hồ, 11 nền tối, 12 màn hình, 13 đèn lùi, 14 vải
const TB = [[.5, .5, .5, .38, 0, 1, .035, 1], [.02, .02, .022, .38, 0, 1, .035, 1], [.017, .0175, .0185, .58, 0, 0, 0, 2], [.0085, .0085, .009, .16, 0, .7, .05, 0], [.0125, .0125, .013, .86, 0, 0, 0, 3], [.015, .015, .016, .52, 0, 0, 0, 4], [.70, .71, .72, .07, 1, 0, 0, 0], [.38, .39, .40, .40, 1, 0, 0, 2], [.040, .041, .044, .34, .55, .5, .12, 0], [.46, .46, .47, .26, 1, 0, 0, 5], [.02, .022, .025, .03, 0, 0, 0, 0], [.80, .82, .85, .10, 0, 0, 0, 6], [.75, .78, .82, .20, 0, 0, 0, 6], [.24, .008, .007, .10, 0, 1, .03, 7], [.62, .20, .02, .12, 0, 1, .03, 8], [.80, .80, .78, .42, 0, .3, .2, 9], [.006, .007, .009, .08, 0, 1, .02, 10], [.010, .011, .012, .03, 0, 0, 0, 0], [.022, .022, .024, .96, 0, 0, 0, 14], [.050, .049, .048, .64, 0, 0, 0, 2], [.16, .095, .052, .50, 0, 0, 0, 4], [.88, .89, .90, .02, 1, 0, 0, 0], [.020, .020, .021, .46, .35, 0, 0, 2], [.42, .42, .43, .32, 1, 0, 0, 0], [.009, .009, .010, .48, 0, 0, 0, 0], [.004, .005, .006, .10, 0, 1, .02, 12], [.86, .87, .88, .05, 1, 0, 0, 0], [.011, .011, .012, .82, 0, 0, 0, 2], [.16, .16, .165, .46, .7, 0, 0, 2], [.72, .73, .74, .10, 1, 0, 0, 0], [.0035, .0035, .004, .92, 0, 0, 0, 11], [.70, .72, .76, .15, 0, 1, .03, 13]];
// Bảng màu sơn: [tên, r, g, b, kim loại 0..1, nhám 0..1]
const S = (h, k = 1) => { const c = new T.Color(h); return [c.r * k, c.g * k, c.b * k]; };
export const PAINTS = { trang_ngoc_trai: ['Trắng ngọc trai', ...S(0xeceae4), .12, 0], den_bong: ['Đen bóng', ...S(0x0b0c0e), 0, 0], den_nham: ['Đen nhám', ...S(0x17181a), .10, 1], xam_xi_mang: ['Xám xi măng', ...S(0x8d9293), 0, 0], xam_anh_kim: ['Xám ánh kim', ...S(0x5d646b), .55, 0], do_do: ['Đỏ đô', ...S(0x5a0f16), .30, 0], do_the_thao: ['Đỏ thể thao', ...S(0xb1120f), .05, 0], xanh_duong: ['Xanh dương', ...S(0x123f8c), .35, 0], xanh_reu: ['Xanh rêu', ...S(0x3a4331), .20, 0], bac: ['Bạc', ...S(0xb4b9bd), .65, 0], vang: ['Vàng', ...S(0xe0a80e), .05, 0], cam: ['Cam', ...S(0xd4560e), .10, 0] };

const NUM = TB.length, FP = `uniform vec4 uVA[${NUM}],uVB[${NUM}]; uniform vec3 uPa,uPb; uniform vec4 uPq,uLt,uTl; uniform float uDirt; uniform sampler2D uPlate,uDash,uNoise; flat varying int vK; varying vec2 vU; varying float vA,vY; varying vec3 vO; float gCoat,gCoatR;
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 hv(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }`;
// uPq: kim loại A, nhám A, kim loại B, nhám B. uLt: đèn pha, định vị, xi nhan trái, xi nhan phải. uTl: đèn hậu, phanh, đèn lùi, đồng hồ
const FS = `
int k=vK; vec4 a=uVA[k],b=uVB[k]; vec3 c=a.rgb,em=vec3(0.),Nn=vec3(0.); float ro=a.w,me=b.x,ty=b.w,dst=length(vViewPosition),nr=1.-smoothstep(1.5,7.,dst); gCoat=b.y; gCoatR=b.z; vec4 nz=texture2D(uNoise,vec2(vO.x+vO.z,vO.y+vO.z*.37)*1.7);
if(ty<1.5&&ty>.5){ bool A=k==0; c=A?uPa:uPb; vec2 q=A?uPq.xy:uPq.zw; me=q.x*.85; ro=mix(.40,.62,q.y); gCoat=1.-q.y; if(q.x>.02&&nr>.01){ vec3 cell=floor(vO*900.); vec3 h=hv(cell)-.5; Nn+=h*.55*q.x*nr; c*=1.+(h3(cell)-.5)*.35*q.x*nr; } gCoatR=.03+.05*nz.g; float sc=smoothstep(.80,.92,texture2D(uNoise,vec2(vO.z*9.+vO.y*2.,vO.y*31.+vO.x*17.)).r); gCoatR+=sc*.10*nr; }
else if(ty<2.5&&ty>1.5){ vec3 h=hv(floor(vO*1400.))-.5; Nn+=h*.16*nr*(1.-me); ro+=(nz.g-.5)*.10; }
else if(ty<3.5&&ty>2.5){ ro=.84+.10*nz.r; c*=.85+.4*nz.g; }
else if(ty<4.5&&ty>3.5){ vec3 q=vO*vec3(520.,520.,520.); vec3 i=floor(q),f=fract(q)-.5; vec3 h=hv(i)-.5; Nn+=(f*.35+h*.25)*nr*.55; ro+=(nz.g-.5)*.12; }
else if(ty<5.5&&ty>4.5){ float r=length(vO.yz); Nn.x+=(h3(vec3(floor(r*4200.),1.,2.))-.5)*.10; ro=.24+.14*h3(vec3(floor(r*2600.),4.,2.)); }
else if(ty<6.5&&ty>5.5){ bool dr=k==12; em=vec3(1.,.97,.92)*(dr?uLt.y*3.2:uLt.x*26.+uLt.y*.12); }
else if(ty<7.5&&ty>6.5) em=vec3(1.,.030,.012)*(.004+uTl.x*.75+uTl.y*3.4);
else if(ty<8.5&&ty>7.5) em=vec3(1.,.36,.02)*(vO.x>0.?uLt.w:uLt.z)*4.5;
else if(ty<9.5&&ty>8.5){ c=texture2D(uPlate,vU).rgb; }
else if(ty<10.5&&ty>9.5){ vec4 t=texture2D(uDash,vU); em=t.rgb*uTl.w*.9; }
else if(ty<12.5&&ty>11.5){ em=texture2D(uDash,vU).rgb*uTl.w*.7; }
else if(ty<13.5&&ty>12.5) em=vec3(1.)*uTl.z*3.;
else if(ty>13.5){ Nn+=(hv(floor(vO*1100.))-.5)*.5*nr; }
// bụi đất đỏ bám thấp dần lên cao, bám nhiều sau bánh; nước mưa rửa bớt
float du=uDirt*(1.-uWet*.7)*clamp(smoothstep(.62,.02,vY)*(.35+.9*nz.r)+smoothstep(.55,.9,nz.b)*.18,0.,1.); if(ty>4.5&&ty<8.5) du*=.35; c=mix(c,vec3(.20,.095,.055),du*.72); ro=mix(ro,.92,du); me*=1.-du*.8; gCoat*=1.-du*.85;
float w=uWet*(1.-smoothstep(.1,.5,uDirt)*.0); ro=mix(ro,max(.05,ro*.5),w*.7);
vec3 N=normalize(vNormal)*(gl_FrontFacing?1.:-1.); normal=normalize(N+(viewMatrix*modelMatrixF*vec4(Nn,0.)).xyz); diffuseColor.rgb=c; roughnessFactor=clamp(ro,.025,1.); metalnessFactor=me; gAO=vA; gSpecO=smoothstep(.0,.55,vA); totalEmissiveRadiance+=em;`;
const VP = 'attribute vec4 _vm; flat varying int vK; varying vec2 vU; varying float vA,vY; varying vec3 vO;', VB = 'vK=int(_vm.x+.5); vA=_vm.y/255.; vU=uv; vO=transformed; vY=_vm.w>.5?.62-min(length(transformed.yz)*1.6,.6):transformed.y+_vm.z*.01;';
const coat = s => { const c = T.ShaderChunk.lights_physical_fragment.replace('material.clearcoat = clearcoat;', 'material.clearcoat = gCoat;').replace('material.clearcoatRoughness = clearcoatRoughness;', 'material.clearcoatRoughness = gCoatR;'); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', c); };
let blankT; const blank = () => blankT || (blankT = (() => { const t = new T.DataTexture(new Uint8Array([235, 235, 230, 255]), 1, 1); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; })());

export function vehicleMaterials(noise) {
  const u = { uVA: { value: TB.map(t => new T.Vector4(t[0], t[1], t[2], t[3])) }, uVB: { value: TB.map(t => new T.Vector4(t[4], t[5], t[6], t[7])) }, uPa: { value: new T.Vector3(.5, .5, .5) }, uPb: { value: new T.Vector3(.02, .02, .02) }, uPq: { value: new T.Vector4(0, 0, 0, 0) }, uLt: { value: new T.Vector4() }, uTl: { value: new T.Vector4(0, 0, 0, 1) }, uDirt: { value: .15 }, uPlate: { value: blank() }, uDash: { value: blank() }, uNoise: { value: noise } };
  const body = physical({ clearcoat: 1, clearcoatRoughness: .04, side: T.DoubleSide }, { key: 'xe', uniforms: u, vPars: VP, vBegin: VB, fPars: FP + ' varying vec3 vMx,vMy,vMz;', fSurf: FS.replace('viewMatrix*modelMatrixF*vec4(Nn,0.)', 'vec4(vMx*Nn.x+vMy*Nn.y+vMz*Nn.z,0.)'), after: coat });
  body.userData.plk.vPars = VP + ' varying vec3 vMx,vMy,vMz;'; body.userData.plk.vBegin = VB + ' { mat3 m_=mat3(viewMatrix*modelMatrix); vMx=normalize(m_[0]); vMy=normalize(m_[1]); vMz=normalize(m_[2]); }';
  const glass = physical({ transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .03 }, { key: 'xekinh', kind: 'glass', uniforms: { ...u, uTint: { value: new T.Vector4(.010, .012, .012, .38) } }, vPars: VP, vBegin: VB, fPars: FP + ' uniform vec4 uTint;', fSurf: `gCoat=0.; gCoatR=.05; vec4 nz=texture2D(uNoise,vec2(vO.x+vO.z,vO.y)*1.3); bool L=vK==10; vec3 V=normalize(vViewPosition),N=normalize(vNormal)*(gl_FrontFacing?1.:-1.); diffuseColor=L?vec4(.015,.017,.02,.10):vec4(uTint.rgb,uTint.a); float du=uDirt*(.12+.5*smoothstep(.55,.9,nz.b)); diffuseColor=mix(diffuseColor,vec4(.22,.12,.08,.55),du*.35); vec3 Nn=vec3(0.);
if(uRain>.02){ vec2 q=vec2(vO.x+vO.z*.7,vO.y)*46.; vec2 i=floor(q),f=fract(q)-.5; float h=h3(vec3(i,1.)); vec2 o=(vec2(h,fract(h*7.7))-.5)*.5; float r=length(f-o)/(.10+.22*fract(h*3.3)); if(h<uRain*.8&&r<1.){ Nn=vec3((f-o)*1.6,0.); diffuseColor.a=mix(diffuseColor.a,.02,.5); } }
normal=normalize(N+Nn); roughnessFactor=.03+du*.25; metalnessFactor=0.;`, after: coat }); glass.userData.plk.uniforms.uVA = u.uVA;
  return { body, glass, u };
}
// biển số vẽ bằng canvas: hai dòng cho xe máy, một dòng dài cho ô tô
export function plateTexture(l1, l2, long) { const c = document.createElement('canvas'); c.width = long ? 520 : 380; c.height = long ? 110 : 280; const g = c.getContext('2d'); g.fillStyle = '#f1f1ec'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#1b1c1e'; g.lineWidth = 7; g.strokeRect(9, 9, c.width - 18, c.height - 18); g.fillStyle = '#17181a'; g.textAlign = 'center'; g.textBaseline = 'middle'; const f = (s) => g.font = `700 ${s}px "Arial Narrow", "Roboto Condensed", Arial, sans-serif`; if (long) { f(84); g.fillText(l1 + '-' + l2, c.width / 2, c.height / 2 + 5, c.width - 50); } else { f(112); g.fillText(l1, c.width / 2, 84, c.width - 46); f(128); g.fillText(l2, c.width / 2, 200, c.width - 46); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
export function dashCanvas() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return { t, c, draw(kmh, fuel, rpm = 0, on = 1) { const g = c.getContext('2d'); g.fillStyle = '#04070a'; g.fillRect(0, 0, 256, 128); if (on) { g.fillStyle = '#cfe8ff'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = '700 74px "Roboto Condensed", Arial, sans-serif'; g.fillText(String(Math.round(kmh)), 172, 60); g.font = '600 18px Arial, sans-serif'; g.fillText('km/h', 222, 84); g.fillStyle = '#2f7fd6'; g.fillRect(14, 112, 228 * Math.min(1, rpm), 6); g.fillStyle = fuel < .15 ? '#ff5a3c' : '#7fd0a0'; for (let i = 0; i < 6; i++) if (fuel > i / 6) g.fillRect(222, 60 - i * 9, 20, 6); } t.needsUpdate = true; } }; }

export class VehicleModel {
  constructor(M, noise, opt = {}) {
    this.root = new T.Group(); this.x = M.extras || M.scene.userData; this.parts = {}; this.lod = -1; const mt = this.mt = vehicleMaterials(noise); this.u = mt.u; this.cast = caster({}, T.DoubleSide); const src = {}; M.scene.traverse(o => { if (o.parent === M.scene) src[o.name] = o; });
    this.whole = null; for (const k in src) { const s = src[k]; if (k.startsWith('gop')) { this.whole = this.clone(s, [0]); this.whole.visible = false; this.root.add(this.whole); continue; } const g = new T.Group(); g.name = k; g.position.copy(s.position); g.userData = { ...s.userData, rest: s.position.clone(), lod: [] }; for (const c of s.children) { const l = +c.name.split(/[@_]/).pop() || 0, m = this.clone(c); m.visible = l === 0; g.userData.lod[l] = m; g.add(m); } this.parts[k] = g; }
    for (const k in this.parts) { const p = this.parts[k], q = p.userData.parent && this.parts[p.userData.parent]; if (q) { p.position.sub(q.userData.rest); q.add(p); } else this.root.add(p); } for (const k in this.parts) this.parts[k].userData.home = this.parts[k].position.clone(); this.setLod(0); if (opt.paint) this.paint(opt.paint, opt.paint2);
  }
  // nhân bản node GLB sang vật liệu của xe; hình học dùng chung
  clone(n) { const g = new T.Group(); g.scale.copy(n.scale); const add = m => { const q = new T.Mesh(m.geometry, /kinh/.test(m.material.name) ? this.mt.glass : this.mt.body); if (!m.geometry.userData.uv4) { const a = m.geometry.attributes.uv, u = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { u[i * 2] = a.getX(i) * 4; u[i * 2 + 1] = a.getY(i) * 4; } m.geometry.setAttribute('uv', new T.BufferAttribute(u, 2)); m.geometry.userData.uv4 = 1; } q.renderOrder = q.material === this.mt.glass ? 30 : 0; if (q.material !== this.mt.glass) castShadow(q, this.cast); g.add(q); }; if (n.isMesh) add(n); n.children.forEach(c => c.isMesh && add(c)); return g; }
  setLod(l) { if (l === this.lod) return; this.lod = l; const far = l > 1 && this.whole; if (this.whole) this.whole.visible = !!far; for (const k in this.parts) { const p = this.parts[k].userData.lod; p.forEach((m, i) => m.visible = !far && i === Math.min(l, p.length - 1)); } }
  paint(a, b = 'den_bong') { const A = PAINTS[a] || PAINTS.xam_anh_kim, B = PAINTS[b] || PAINTS.den_bong; this.u.uPa.value.set(A[1], A[2], A[3]); this.u.uPb.value.set(B[1], B[2], B[3]); this.u.uPq.value.set(A[4], A[5], B[4], B[5]); }
  lights({ head = 0, drl = 1, left = 0, right = 0, tail = head, brake = 0, reverse = 0, dash = 1 } = {}) { this.u.uLt.value.set(head, drl, left, right); this.u.uTl.value.set(tail, brake, reverse, dash); }
  plate(a, b, long) { this.u.uPlate.value = plateTexture(a, b, long); }
  dispose() { this.root.removeFromParent(); this.mt.body.dispose(); this.mt.glass.dispose(); this.cast.dispose(); }
}
