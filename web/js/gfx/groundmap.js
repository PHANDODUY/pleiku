// Ảnh chụp từ trên xuống quanh camera (256 m): R mặt đường và vỉa hè, G nhà, B tán cây, A cao độ vật cản.
// Dùng để: cỏ không mọc trên đường, bụi đất bám quanh mép đường và chân tường, lá rụng dưới tán,
// và tính độ thoáng của bầu trời ở mỗi điểm (ánh sáng gián tiếp trong phố hẹp, dưới tán cây).
import { T, G, NEAR } from './shader.js';
import { quad } from './quad.js';
export const GML = 3, SPAN = 256, CELLS = 128, SLICES = 12, SLH = 2.5;
const black = new T.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
export const GM = { uGm: { value: black }, uGmO: { value: new T.Vector4(0, 0, 1 / SPAN, 0) }, uGmY: { value: 0 } };

// vật liệu ghi vào ảnh này. body: đoạn GLSL gán vec4 o; vPars, vBegin: biến dạng đỉnh nếu có
export const gmMat = (o = {}) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...G, uGmY: GM.uGmY, ...(o.uniforms || {}) }, blending: o.blending ?? T.NoBlending, transparent: !!o.blending, depthWrite: !o.blending, depthTest: o.depthTest !== false, ...(o.eq ? { blendEquation: o.eq, blendSrc: T.OneFactor, blendDst: T.OneFactor } : {}),
  vertexShader: `varying vec3 vW; ${o.vPars || ''} void main(){ vec3 transformed=position; ${o.vBegin || ''} vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\n w=modelMatrix*w; vW=w.xyz; ${o.vEnd || ''} gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `varying vec3 vW; uniform float uGmY; ${o.fPars || ''} void main(){ vec4 o=vec4(0.,0.,0.,vW.y-uGmY); ${o.body || ''} gl_FragColor=o; }` });

export class GroundMap {
  constructor(r, H) {
    this.H = H;
    this.r = r; this.rt = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true }); this.cam = new T.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, 1200); this.cam.up.set(0, 0, -1); this.cam.layers.set(GML); this.at = new T.Vector3(1e9, 0, 0); this.dirty = 1; this.q = 0;
    this.vol = [0, 1].map(() => { const t = new T.WebGL3DRenderTarget(CELLS, CELLS, SLICES, { type: T.UnsignedByteType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), x = t.texture; x.minFilter = x.magFilter = T.LinearFilter; x.wrapS = x.wrapT = x.wrapR = T.ClampToEdgeWrapping; return t; });   // three r170 bỏ qua lựa chọn lọc của ảnh 3D nên phải đặt lại this.slice = -1; this.cur = 0;
    // Độ thoáng: 8 hướng, mỗi hướng tìm góc chân trời cao nhất rồi quy ra phần trời còn thấy.
    // R, B: hướng thoáng hơn (x, z); G: mặt đứng trung bình; A: mặt nằm ngang.
    const pre = `varying vec2 vUv; uniform sampler2D uM; uniform float uY; uniform highp sampler2D uHt; uniform vec4 uHg,uGmO; uniform vec2 uHs;
uniform float uGmY; float hT(ivec2 p){ return texelFetch(uHt,clamp(p,ivec2(0),ivec2(uHs)-1),0).r; } vec4 bs(float f){ float a=1.-f; vec4 w; w.x=a*a*a/6.; w.y=(3.*f*f*f-6.*f*f+4.)/6.; w.w=f*f*f/6.; w.z=1.-w.x-w.y-w.w; return w; }
float uGr(vec2 u){ vec2 p=(u-.5)/uGmO.z+uGmO.xy, q=(p-uHg.xy)/uHg.z, b=floor(q); ivec2 i=ivec2(b)-1; vec4 wx=bs(q.x-b.x),wy=bs(q.y-b.y); float s=0.; for(int j=0;j<4;j++) s+=wy[j]*dot(wx,vec4(hT(i+ivec2(0,j)),hT(i+ivec2(1,j)),hT(i+ivec2(2,j)),hT(i+ivec2(3,j)))); return s-uGmY; }\n`;
    this.pass = quad(pre + `void main(){ float y=uGr(vUv)+uY, cn=clamp(textureLod(uM,vUv,2.).b,0.,1.)*smoothstep(7.5,3.5,uY), up=0., sd=0.; vec2 b=vec2(0.); for(int k=0;k<8;k++){ float a=(float(k)+.5)*.7853982, h=0.; vec2 d=vec2(cos(a),sin(a)); for(int i=1;i<=9;i++){ float t=float(i*i)*.62+.9; vec4 m=textureLod(uM,vUv+d*t/${SPAN}.,min(4.,log2(t)*.55)); float z=m.a-y; h=max(h,z/sqrt(z*z+t*t)); } h=clamp(h,0.,.999); float e=asin(h), s=1.-(e+h*sqrt(1.-h*h))*.6366198; up+=1.-h*h; sd+=s; b+=d*s; } float c=1.-cn*.58; gl_FragColor=vec4(b.x*.125*c+.5,sd*.125*c,b.y*.125*c+.5,up*.125*c); }`, { uM: { value: null }, uY: { value: 0 }, uHt: G.uHt, uHg: G.uHg, uHs: G.uHs, uGmO: { value: new T.Vector4() }, uGmY: GM.uGmY });
    // nền: cao độ mặt đất
    this.base = quad(pre + 'void main(){ gl_FragColor=vec4(0.,0.,0.,uGr(vUv)); }', this.pass.u);
  }
  update(scene, cam, gi, force) {
    const p = cam.position, mv = Math.max(Math.abs(p.x - this.at.x), Math.abs(p.z - this.at.z)); if (mv > 24 || (this.dirty && this.slice < 0) || force) this.shoot(scene, p);
    if (!gi) { this.slice = -1; G.uPrbO.value.w = 0; return; } if (this.slice < 0) return; const n = force ? SLICES : 3, t = this.vol[this.cur ^ 1]; for (let i = 0; i < n && this.slice < SLICES; i++, this.slice++) { this.pass.u.uY.value = this.slice * SLH + .9; this.pass.draw(this.r, t, this.slice); }
    if (this.slice >= SLICES) { this.slice = -1; this.cur ^= 1; G.uPrb.value = t.texture; const o = this.org; G.uPrbO.value.set(o.x, o.z, 1, 1); } this.r.setRenderTarget(null);
  }
  shoot(scene, p) {
    this.dirty = 0; this.at.copy(p); GM.uGmY.value = Math.round(this.H ? this.H(p.x, p.z) : p.y); const s = SPAN / 1024 * 8, x = Math.round(p.x / s) * s, z = Math.round(p.z / s) * s, r = this.r, L = []; this.org = { x, z }; this.pass.u.uGmO.value.set(x, z, 1 / SPAN, 1); this.pass.u.uM.value = this.rt.texture; this.cam.position.set(x, p.y + 600, z); this.cam.lookAt(x, p.y, z); this.cam.updateMatrixWorld();
    scene.traverse(o => { if (o.userData.gm && (o.layers.mask & (1 << GML))) { L.push(o, o.material, o.visible); o.material = o.userData.gm; o.visible = true; } }); const env = scene.environment, ac = r.autoClear; scene.environment = null; r.autoClear = false; r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); this.flip(1); this.base.draw(r, this.rt); r.render(scene, this.cam); this.flip(0); r.autoClear = ac; scene.environment = env; for (let i = 0; i < L.length; i += 3) { L[i].material = L[i + 1]; L[i].visible = L[i + 2]; }
    r.setRenderTarget(null); GM.uGm.value = this.rt.texture; GM.uGmO.value.set(x, z, 1 / SPAN, 1); this.slice = 0;
  }
  flip() { /* camera nhìn xuống với trục lên là -z nên v của ảnh giảm theo z; đảo lại ở ma trận chiếu */ const e = this.cam.projectionMatrix.elements; if (e[5] > 0) { e[5] = -e[5]; this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert(); } }
}
export const onGround = (mesh, mat) => { mesh.layers.enable(GML); mesh.userData.gm = mat; return mesh; };
