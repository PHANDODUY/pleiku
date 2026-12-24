// Mức đồ họa. Mỗi mức là một bộ thiết lập thật, dùng trực tiếp khi dựng hình.
export const PRESETS = {
  low:    { name: 'Thấp', geo: 34,     scale: .75, dprMax: 1,   tex: 512,  aniso: 2,  shadow: 1, refl: 0, gi: 0, ao: 0, veg: .45, grass: 1, view: .6,  water: 1, aa: 'fxaa', bloom: 1, vol: 0, clouds: 0, lamps: 2 },
  medium: { name: 'Vừa', geo: 48,      scale: 1,   dprMax: 1.25, tex: 512,  aniso: 4,  shadow: 2, refl: 1, gi: 1, ao: 0, veg: .7,  grass: 2, view: .85, water: 1, aa: 'msaa2', bloom: 1, vol: 0, clouds: 1, lamps: 3 },
  high:   { name: 'Cao', geo: 70,      scale: 1,   dprMax: 1.5, tex: 1024, aniso: 8,  shadow: 3, refl: 1, gi: 1, ao: 1, veg: 1,   grass: 3, view: 1,   water: 2, aa: 'msaa4', bloom: 1, vol: 1, clouds: 1, lamps: 4 },
  vhigh:  { name: 'Rất cao', geo: 95,  scale: 1,   dprMax: 2,   tex: 2048, aniso: 16, shadow: 4, refl: 2, gi: 1, ao: 2, veg: 1.2, grass: 3, view: 1.25, water: 3, aa: 'taa', bloom: 1, vol: 1, clouds: 2, lamps: 4 },
  ultra:  { name: 'Tối đa', geo: 130,   scale: 1,   dprMax: 2,   tex: 2048, aniso: 16, shadow: 5, refl: 2, gi: 1, ao: 3, veg: 1.5, grass: 4, view: 1.6, water: 3, aa: 'taa', bloom: 1, vol: 2, clouds: 2, lamps: 4 },
};
const EXTRA = { motionBlur: 0, dof: 0, grading: 1, fps: 0, sharpen: .25, bright: 1 };
const KEY = 'plk.gfx.v1';

// Số tầng bóng, độ phân giải mỗi tầng, số mẫu lọc
export const SHADOW = [null, { n: 2, size: 1024, taps: 4, hw: 1 }, { n: 2, size: 1536, taps: 9, hw: 1 }, { n: 3, size: 2048, taps: 9, hw: 1 }, { n: 4, size: 2048, taps: 12, hw: 1, noise: 1 }, { n: 4, size: 4096, taps: 18, hw: 0, noise: 1 }];

const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
// iPhone Pro đời mới (màn hình rộng từ 402 điểm) đủ sức dựng hình nét hơn
const fine = () => { try { return ios() && devicePixelRatio >= 3 && Math.min(screen.width, screen.height) >= 402; } catch { return false; } };
export const LADDER = ['low', 'medium', 'high', 'vhigh', 'ultra'];
export function guess() {
  try {
    const t = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4, cpu = navigator.hardwareConcurrency || 4, big = Math.min(screen.width, screen.height) > 700;
    if (!t) return cpu >= 8 && mem >= 8 ? 'vhigh' : 'high';
    if (ios()) return devicePixelRatio >= 3 && Math.min(screen.width, screen.height) >= 390 || big ? 'high' : 'medium';   // iPhone 12 trở lên; máy không kham nổi thì game tự hạ mức
    return cpu <= 4 && mem <= 3 ? 'low' : big || cpu >= 8 && mem >= 6 ? 'high' : 'medium';
  } catch { return 'medium'; }
}
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && PRESETS[s.preset]) return { ...PRESETS[s.preset], ...EXTRA, ...s, own: 1 }; } catch { /* chưa lưu hoặc trình duyệt chặn */ } return make(guess()); }
export function make(p) { const q = { ...PRESETS[p], ...EXTRA, preset: p }; if (p === 'high' && fine()) q.dprMax = 2; return q; }
export function save(q) { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch { /* chế độ riêng tư */ } }
