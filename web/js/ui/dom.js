// Vài hàm dựng giao diện dùng chung.
import { icon, IC } from './icons.js';
export const el = (t, o = {}, ...c) => { const e = document.createElement(t); for (const k in o) if (o[k] !== undefined && o[k] !== null) k in e && k !== 'style' && k !== 'list' ? (e[k] = o[k]) : e.setAttribute(k, o[k]); e.append(...c.flat().filter(x => x != null && x !== false)); return e; };
// nút giữ: gọi f(1) khi nhấn, f(0) khi nhả hoặc trượt mất ngón
export function hold(e, f) { let id = null; const up = p => { if (p.pointerId !== id) return; id = null; e.classList.remove('nhan'); f(0, p); }; e.addEventListener('pointerdown', p => { if (id !== null) return; p.preventDefault(); id = p.pointerId; try { e.setPointerCapture(id); } catch { /* trình duyệt cũ */ } e.classList.add('nhan'); f(1, p); }); e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('contextmenu', p => p.preventDefault()); return e; }
export const vnd = v => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ₫';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export { icon, IC };
