// Thông số vật lý từng mẫu xe.
// "nguồn": số lấy từ thông số công khai của xe tham chiếu, địa chỉ ghi ở web/data/vehicles/honda.json.
// Các số còn lại là ước lượng để có cảm giác lái hợp lý (độ cứng lò xo, giảm chấn, cản gió, mô-men quán tính, tỷ số truyền), không phải số đo của xe thật.
const R14 = .281, KW = 1000;
export const SPECS = {
  xe_ga_160: {
    kind: 'bike', name: 'Xe ga thể thao 160', ref: 'honda_air_blade_160', file: 'vehicles/motorcycles/xe_ga_160', paint: 'den_nham', paint2: 'den_bong', plate: ['81-B1', '123.45'],
    mass: 114 + 66 /* nguồn: 114 kg; cộng người lái 66 kg */, wheelbase: 1.286 /* nguồn */, h0: .5, hcg: .60, Iz: 28, Ip: 21, cda: .50, Rf: R14, Rr: R14, reach: 1.6, circles: [[.62, .22], [.1, .26], [-.55, .24]],
    wheels: [{ x: 0, z: .643, share: .44, spring: 9800, damp: 640, travel: .085 }, { x: 0, z: -.643, share: .56, spring: 15500, damp: 900, travel: .075 }],
    steerMax: .60, leanMax: .72, agile: 1.05, brakeF: 1080, brakeR: 620, abs: true, fuelIdle: 1.1e-6, fuelPerJ: 7.4e-9,
    drive: { type: 'cvt', idle: 1700, launch: 4300, rpmLo: 3900, rpmP: 8000 /* nguồn */, rpmT: 6500 /* nguồn */, power: 11.2 * KW /* nguồn */, torque: 14.6 /* nguồn */, eff: .78, low: 28, high: 8.6, wheelR: R14, maxF: 760, vmax: 33, engBrake: 95 },
    // chỗ người lái trong hệ trục của xe: yên, tay nắm trái và phải, sàn để chân (x, y, z, độ chúc mũi chân)
    rider: { seat: [0, .770, -.235], grip: [[.285, 1.010, .225], [-.285, 1.010, .225]], feet: [[.128, .318, .150, .06], [-.128, .318, .150, .06]] },
    ghe: [{ seat: [0, .770, -.235], ben: [.62, -.52] }],   // chỗ người ngồi sau; ben: chỗ đứng khi lên xuống (sang trái, dọc xe)
    cam: { d: 3.1, h: 1.45, fov: 62, eye: [0, 1.30, -.10], look: 1.05 },
  },
  suv_c: {
    kind: 'car', name: 'SUV cỡ C', ref: 'honda_cr_v', file: 'vehicles/cars/suv_c', paint: 'den_bong', paint2: 'den_bong', plate: ['81A', '123.45'],
    mass: 1613 + 75 /* nguồn: 1.613 kg; cộng người lái 75 kg */, wheelbase: 2.70 /* nguồn */, track: 1.60, R: .369, h0: .6, hcg: .62, Iz: 2700, Ip: 2350, Ir: 640, cda: .86, reach: 3.6, circles: [[1.75, .74], [.85, .92], [0, .93], [-.85, .92], [-1.8, .74]],
    wheels: [[.8, 1.35], [-.8, 1.35], [.8, -1.35], [-.8, -1.35]].map(([x, z]) => ({ x, z, share: z > 0 ? .29 : .21, steer: z > 0, drive: z > 0 })), bars: [[0, 1, 14000], [2, 3, 9000]],
    spring: 31000, damp: 2900, travel: .13, steerMax: .62, steerRate: 1.9, tyB: 8.5, tyC: 1.42, brake: 17500, bias: .64, abs: true, tcs: true, fuelIdle: 4.5e-6, fuelPerJ: 1.35e-9,
    drive: { type: 'cvt', idle: 750, launch: 2300, rpmLo: 1500, rpmP: 6000 /* nguồn */, rpmT: 3300, flat: [1700, 5000] /* nguồn */, power: 140 * KW /* nguồn */, torque: 240 /* nguồn */, eff: .82, low: 14.2, high: 2.17, wheelR: .369, maxF: 6900, vmax: 54, engBrake: 520 },
    rider: { seat: [.37, .585, -.02], wheel: [.37, .985, .455], feet: [[.45, .455, .62], [.29, .470, .66]] },
    ghe: [{ seat: [-.37, .585, -.02], cua: 'cua_tp', ben: [-1.42, .22] }, { seat: [-.39, .600, -.90], cua: 'cua_sp', ben: [-1.42, -.70] }, { seat: [.39, .600, -.90], cua: 'cua_st', ben: [1.42, -.70] }],   // ghế phụ, sau phải, sau trái
    cam: { d: 6.3, h: 2.5, fov: 60, eye: [.37, 1.24, .02], look: 1.25 },
  },
};
