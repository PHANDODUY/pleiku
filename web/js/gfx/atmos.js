// Khí quyển theo vật lý: tán xạ Rayleigh, Mie, hấp thụ ozone và tán xạ nhiều lần (xấp xỉ theo Hillaire 2020).
// Tệp này không dùng three.js hay DOM nên chạy được trong Worker và trong Node để kiểm thử.
const RG = 6360, RT = 6460, HR = 8, HM = 1.2;                       // km
const BR = [5.802e-3, 13.558e-3, 33.1e-3], OZ = [.65e-3, 1.881e-3, .085e-3];
const MS = 3.996e-3, MA = .85e-3;                                    // Mie: tán xạ và hấp thụ khi haze = 1
const TW = 96, TH = 32, MW = 24, MH = 12;
export const SKY_W = 48, SKY_H = 56;                                 // bảng màu trời: góc phương vị x độ cao
export const ALT = .76;                                              // Pleiku nằm ở khoảng 760 m
const PI = Math.PI, clamp = (x, a, b) => x < a ? a : x > b ? b : x;

export class Atmos {
  constructor(haze = 2) { this.haze = -1; this.set(haze); }

  set(haze) {
    if (Math.abs(haze - this.haze) < .02) return false;
    this.haze = haze; this.ms = MS * haze; this.mx = (MS + MA) * haze;
    this.buildTrans(); this.buildMulti(); return true;
  }

  // Truyền qua từ bán kính r theo hướng có cos góc thiên đỉnh mu tới hết khí quyển
  buildTrans() {
    const T = this.T = new Float32Array(TW * TH * 3), H2 = RT * RT - RG * RG, H = Math.sqrt(H2);
    for (let j = 0; j < TH; j++) {
      const rho = H * (j / (TH - 1)), r = Math.sqrt(rho * rho + RG * RG), d0 = RT - r, d1 = rho + H;
      for (let i = 0; i < TW; i++) {
        const d = d0 + (d1 - d0) * (i / (TW - 1)), mu = d < 1e-4 ? 1 : clamp((H2 - rho * rho - d * d) / (2 * r * d), -1, 1), N = 40;
        let R = 0, M = 0, O = 0;
        for (let k = 0; k < N; k++) {
          const t = d * (k + .5) / N, h = Math.sqrt(r * r + t * t + 2 * r * mu * t) - RG;
          R += Math.exp(-h / HR); M += Math.exp(-h / HM); O += Math.max(0, 1 - Math.abs(h - 25) / 15);
        }
        const s = d / N, o = (j * TW + i) * 3;
        for (let c = 0; c < 3; c++) T[o + c] = Math.exp(-(BR[c] * R + this.mx * M + OZ[c] * O) * s);
      }
    }
  }
  trans(r, mu, out) {
    r = clamp(r, RG + .001, RT);
    if (mu < 0 && r * r * (1 - mu * mu) < RG * RG) { out[0] = out[1] = out[2] = 0; return out; }   // bị Trái Đất che
    const H2 = RT * RT - RG * RG, H = Math.sqrt(H2), rho = Math.sqrt(Math.max(0, r * r - RG * RG)), d = Math.max(0, -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RT * RT)));
    const u = clamp((d - (RT - r)) / (rho + H - (RT - r) || 1), 0, 1) * (TW - 1), v = clamp(rho / H, 0, 1) * (TH - 1), i = Math.min(TW - 2, u | 0), j = Math.min(TH - 2, v | 0), f = u - i, g = v - j, o = (j * TW + i) * 3, T = this.T, q = TW * 3;
    for (let c = 0; c < 3; c++) out[c] = (T[o + c] * (1 - f) + T[o + 3 + c] * f) * (1 - g) + (T[o + q + c] * (1 - f) + T[o + q + 3 + c] * f) * g;
    return out;
  }

  // Ánh sáng tán xạ từ lần thứ hai trở đi, coi là đẳng hướng
  buildMulti() {
    const F = this.F = new Float32Array(MW * MH * 3), ts = [0, 0, 0], dirs = [];
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const z = 1 - 2 * (a + .5) / 8, p = 2 * PI * (b + .5) / 8, s = Math.sqrt(1 - z * z); dirs.push([s * Math.cos(p), z, s * Math.sin(p)]); }
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
      const r0 = RG + .01 + (RT - RG - .02) * (j / (MH - 1)) ** 2, mus = -.35 + 1.35 * i / (MW - 1), sx = Math.sqrt(Math.max(0, 1 - mus * mus)), L = [0, 0, 0], K = [0, 0, 0];
      for (const d of dirs) {
        const mu = d[1], disc = r0 * r0 * (mu * mu - 1) + RG * RG, hit = mu < 0 && disc > 0, tm = hit ? -r0 * mu - Math.sqrt(disc) : -r0 * mu + Math.sqrt(r0 * r0 * (mu * mu - 1) + RT * RT), N = 16, th = [1, 1, 1]; let tp = 0;
        for (let k = 0; k < N; k++) {
          const t1 = tm * ((k + 1) / N) ** 2, dt = t1 - tp, t = tp + dt * .4; tp = t1;
          const y = r0 + mu * t, x = d[0] * t, z = d[2] * t, r = Math.sqrt(x * x + y * y + z * z), h = r - RG, dR = Math.exp(-h / HR), dM = Math.exp(-h / HM), dO = Math.max(0, 1 - Math.abs(h - 25) / 15); this.trans(r, (x * sx + y * mus) / r, ts);
          for (let c = 0; c < 3; c++) { const s = BR[c] * dR + this.ms * dM, e = BR[c] * dR + this.mx * dM + OZ[c] * dO, q = (1 - Math.exp(-e * dt)) / e * th[c]; L[c] += s * ts[c] * q / (4 * PI); K[c] += s * q; th[c] *= Math.exp(-e * dt); }
        }
        if (hit) { const x = d[0] * tm, y = r0 + mu * tm, z = d[2] * tm, r = Math.hypot(x, y, z), n = (x * sx + y * mus) / r; this.trans(RG + .002, n, ts); for (let c = 0; c < 3; c++) L[c] += th[c] * ts[c] * Math.max(0, n) * .2 / PI; }
      }
      const o = (j * MW + i) * 3; for (let c = 0; c < 3; c++) F[o + c] = (L[c] / 64) / (1 - K[c] / 64);
    }
  }
  multi(r, mus, out) {
    const u = clamp((mus + .35) / 1.35, 0, 1) * (MW - 1), v = Math.sqrt(clamp((r - RG) / (RT - RG), 0, 1)) * (MH - 1), i = Math.min(MW - 2, u | 0), j = Math.min(MH - 2, v | 0), f = u - i, g = v - j, o = (j * MW + i) * 3, F = this.F, q = MW * 3;
    for (let c = 0; c < 3; c++) out[c] = (F[o + c] * (1 - f) + F[o + 3 + c] * f) * (1 - g) + (F[o + q + c] * (1 - f) + F[o + q + 3 + c] * f) * g; return out;
  }

  // Bảng màu trời khi mặt trời ở độ cao có sin = sy. Hai lớp: Rayleigh + nhiều lần, và Mie chưa nhân hàm pha.
  // begin() rồi gọi step() nhiều lần để chia việc ra nhiều khung hình.
  begin(sy) { this.job = { sy, j: 0, out: new Float32Array(SKY_W * SKY_H * 2 * 4) }; return this; }
  step(rows = SKY_H) {
    const J = this.job, W = SKY_W, H = SKY_H, { out, sy } = J, sx = Math.sqrt(Math.max(0, 1 - sy * sy)), r0 = RG + ALT, ts = [0, 0, 0], ms = [0, 0, 0], N = 26, end = Math.min(H, J.j + rows);
    for (let j = J.j; j < end; j++) {
      const el = (j / (H - 1)) ** 2 * PI / 2, ce = Math.cos(el), se = Math.max(Math.sin(el), .0008), tm = -r0 * se + Math.sqrt(r0 * r0 * (se * se - 1) + RT * RT);
      for (let i = 0; i < W; i++) {
        const u = i / (W - 1), ca = 1 - 2 * u * u, vx = ce * ca, vz = ce * Math.sqrt(Math.max(0, 1 - ca * ca)), cth = vx * sx + se * sy, pR = 3 / (16 * PI) * (1 + cth * cth), A = [0, 0, 0], B = [0, 0, 0], th = [1, 1, 1]; let tp = 0;
        for (let k = 0; k < N; k++) {
          const t1 = tm * ((k + 1) / N) ** 2.4, dt = t1 - tp, t = tp + dt * .45; tp = t1;
          const x = vx * t, y = r0 + se * t, z = vz * t, r = Math.sqrt(x * x + y * y + z * z), h = r - RG, mus = (x * sx + y * sy) / r, dR = Math.exp(-h / HR), dM = Math.exp(-h / HM), dO = Math.max(0, 1 - Math.abs(h - 25) / 15);
          this.trans(r, mus, ts); this.multi(r, mus, ms);
          for (let c = 0; c < 3; c++) { const sR = BR[c] * dR, sM = this.ms * dM, e = sR + this.mx * dM + OZ[c] * dO, q = (1 - Math.exp(-e * dt)) / e * th[c]; A[c] += (sR * pR * ts[c] + (sR + sM) * ms[c]) * q; B[c] += sM * ts[c] * q; th[c] *= Math.exp(-e * dt); }
        }
        const o = (j * W + i) * 4, p = o + W * H * 4; for (let c = 0; c < 3; c++) { out[o + c] = A[c]; out[p + c] = B[c]; } out[o + 3] = out[p + 3] = 1;
      }
    }
    J.j = end; return end === H;
  }
  sky(sy) { this.begin(sy).step(); const o = this.job.out; this.job = null; return o; }
  // Màu nắng tới mặt đất, tính cả lúc đĩa mặt trời lặn dần
  sun(sy) { const o = [0, 0, 0]; this.trans(RG + ALT, Math.max(sy, -.013), o); const k = clamp((sy + .0125) / .015, 0, 1); return o.map(v => v * k * k * (3 - 2 * k)); }
}

export const phaseM = (c, g = .78) => 3 / (8 * PI) * ((1 - g * g) * (1 + c * c)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * c, 1.5));

// Đọc bảng màu trời theo hướng thế giới d, giống hệt hàm GLSL skyLut()
export function readSky(L, d, sun, out) {
  const W = SKY_W, H = SKY_H, dl = Math.hypot(d[0], d[2]) || 1e-6, sl = Math.hypot(sun[0], sun[2]) || 1e-6, ca = clamp((d[0] * sun[0] + d[2] * sun[2]) / (dl * sl), -1, 1), u = Math.sqrt(.5 - .5 * ca) * (W - 1), v = Math.sqrt(Math.asin(clamp(d[1], 0, 1)) / (PI / 2)) * (H - 1), i = Math.min(W - 2, u | 0), j = Math.min(H - 2, v | 0), f = u - i, g = v - j, pm = phaseM(d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2]);
  const g4 = (o, c) => (L[o + c] * (1 - f) + L[o + 4 + c] * f) * (1 - g) + (L[o + W * 4 + c] * (1 - f) + L[o + W * 4 + 4 + c] * f) * g, o = (j * W + i) * 4, p = o + W * H * 4;
  for (let c = 0; c < 3; c++) out[c] = g4(o, c) + g4(p, c) * pm; return out;
}

// Chiếu ánh sáng trời lên 9 hệ số điều hoà cầu. ground: độ rọi hắt lên từ mặt đất (màu đã nhân phản xạ)
export function skySH(L, sun, E, ground, extra) {
  const S = new Float32Array(27), NA = 24, NE = 14, c = [0, 0, 0], add = (x, y, z, r, w) => { const b = [.282095, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; for (let k = 0; k < 9; k++) for (let q = 0; q < 3; q++) S[k * 3 + q] += b[k] * r[q] * w; };
  let up = [0, 0, 0];
  for (let j = 0; j < NE; j++) { const y = (j + .5) / NE, s = Math.sqrt(1 - y * y), w = 2 * PI / (NA * NE); for (let i = 0; i < NA; i++) { const a = (i + .5) / NA * 2 * PI, x = Math.cos(a) * s, z = Math.sin(a) * s; readSky(L, [x, y, z], sun, c); for (let q = 0; q < 3; q++) { c[q] = c[q] * E + (extra ? extra[q] : 0); up[q] += c[q] * y * w; } add(x, y, z, c, w); add(x, -y, z, [0, 1, 2].map(q => ground[q]), w); } }
  return { sh: S, up };
}
