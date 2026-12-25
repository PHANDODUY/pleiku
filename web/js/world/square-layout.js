// Trục địa phương theo Trần Hưng Đạo. Dùng chung cho địa hình, cây, vật cản và hình vẽ.
// Kích thước ước từ ảnh trên cao, căn theo bốn trụ đèn có trên OSM.
export const AX = { x: -37.1, z: -79.5, c: .5724, s: -.8200 };
export const toW = (X, Z) => [AX.x + X * AX.c - Z * AX.s, AX.z + X * AX.s + Z * AX.c];
export const toL = (x, z) => {
  const a = x - AX.x, b = z - AX.z;
  return [a * AX.c + b * AX.s, -a * AX.s + b * AX.c];
};
export const FIELD = { center: 2, start: 54, col: 6.8, row: 12, nx: 11, nz: 9 };
export const POLE = [FIELD.center, FIELD.start - 2.5];
export const OFFICE = [-142, -30];
export const inField = (x, z) => {
  if (Math.abs(x) > 175 || Math.abs(z) > 140) return false;
  const [u, v] = toL(x, z);
  return Math.abs(u - FIELD.center) < 87 && v > 47 && v < 165;
};
export const inOffice = (x, z) => {
  if (x > -95 || x < -190 || z < -45 || z > 66) return false;
  const [u, v] = toL(x, z);
  return Math.abs(u - OFFICE[0]) < 22 && v > -42 && v < -12;
};

// Khoảng cách tới mép cỏ, dương ở trong ô (m).
// 9 hàng, 11 ô mỗi bên và 1 ô rộng giữa. Hai góc hàng cuối nhường chỗ cho lối vào.
// Cùng hàm chạy ở vertex shader của cỏ và fragment shader của nền để cỏ không xuyên gạch.
const F = FIELD, fl = n => n.toFixed(5);
export const LAWN_GLSL = `
vec2 sqLocal(vec2 p) {
  p -= vec2(${fl(AX.x)},${fl(AX.z)});
  return vec2(dot(p,vec2(${fl(AX.c)},${fl(AX.s)})),dot(p,vec2(${fl(-AX.s)},${fl(AX.c)}))) - vec2(${fl(F.center)},${fl(F.start)});
}
float sqGrass(vec2 p) {
  vec2 w = vec2(${fl(F.col)},${fl(F.row)});
  vec2 d = (.5-abs(fract(p/w)-.5))*w;
  if(abs(p.x)<w.x) d.x = w.x-abs(p.x);
  if(p.y>=w.y*${fl(F.nz-1)} && abs(p.x)>=w.x*${fl(F.nx)}) return -1.;
  if(abs(p.x)>w.x*${fl(F.nx+1)} || p.y<0. || p.y>w.y*${fl(F.nz)}) return -1.;
  return min(d.x-.66,d.y-.82);
}
bool sqInside(vec2 p) {
  return p.y>=-5.55 && p.y<111. && abs(p.x)<86. && p.y+.39*max(0.,p.x)<139.;
}
`;
