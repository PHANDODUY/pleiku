// Mô hình địa danh. Tạm thời rỗng, sẽ thêm ở bước sau.
import { Buf } from './meshbuf.js';
export const LANDMARK_LIST = [];
export function buildLandmark(W, id) { return { wall: new Buf(16).done(), x: 0, z: 0 }; }
