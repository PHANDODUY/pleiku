// Dây điện, dây viễn thông: dải mỏng luôn quay về camera. Khi dây mảnh hơn một điểm ảnh thì giữ bề rộng một điểm ảnh
// và làm mờ theo tỷ lệ, nhờ vậy dây không bị đứt đoạn hay nhấp nháy.
import { T, G, SKY_FN, FOG_FN } from '../gfx/shader.js';

export function wireGeo(s) { // s: các đoạn [x0,y0,z0,x1,y1,z1]
  const n = s.length / 6, a = new Float32Array(n * 12), b = new Float32Array(n * 12), e = new Int8Array(n * 8), ix = new (n * 4 < 65536 ? Uint16Array : Uint32Array)(n * 6);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) { const q = k < 2 ? 0 : 3, o = i * 12 + k * 3; for (let c = 0; c < 3; c++) { a[o + c] = s[i * 6 + q + c]; b[o + c] = s[i * 6 + 3 - q + c]; } e[i * 8 + k * 2] = k & 1 ? 1 : -1; e[i * 8 + k * 2 + 1] = k < 2 ? 1 : -1; } ix.set([0, 1, 2, 1, 3, 2].map(v => v + i * 4), i * 6); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('aB', new T.BufferAttribute(b, 3)); g.setAttribute('aE', new T.BufferAttribute(e, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
}
export function wireMaterial() {
  return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: G, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: `attribute vec3 aB; attribute vec2 aE; uniform vec2 uRes; uniform float uTime,uWind; varying vec3 vW; varying float vA,vS;
void main(){ vec3 a=(modelMatrix*vec4(position,1.)).xyz, b=(modelMatrix*vec4(aB,1.)).xyz; vec3 d=normalize(b-a)*aE.y, v=a-cameraPosition; vec3 s=normalize(cross(d,v)); vec4 p=projectionMatrix*viewMatrix*vec4(a,1.); float px=2.*p.w/(projectionMatrix[1][1]*uRes.y), r=.013, w=max(r,px*.62); vA=min(1.,r/(px*.62))*smoothstep(330.,140.,p.w); vS=aE.x; vW=a+s*w*aE.x; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: `varying vec3 vW; varying float vA,vS; uniform vec3 uSH[9],uKeyE,uKeyDir; ${SKY_FN} ${FOG_FN}
void main(){ if(vA<.01) discard; float up=sqrt(max(0.,1.-vS*vS)); vec3 c=.028*(uSH[0]*.8862+uKeyE*(.18+.35*up))*.3183; vec3 t,i; airTI(vW,cameraPosition,uKeyE,uKeyDir,t,i); gl_FragColor=vec4(c*t+i,vA); }` });
}
