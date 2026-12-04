// Hồ sơ dev: một nguồn duy nhất (config/profile.json) cho bản tin, bộ lọc "đúng hồ sơ", AI và web.
// Sửa trên web bằng nút ⚙ Hồ sơ (mở issue "[profile]" → workflow follow.yml ghi vào file này).
import fs from 'node:fs/promises';
import { MECHANICS } from './mechanics.js';

export const PROFILE_DEFAULT = {
  description: 'Nhà phát triển game indie làm một mình, đang tìm core gameplay cho game mobile màn hình dọc, điều khiển dễ (1 ngón), có 2 vòng lặp (core + meta), làm prototype trước rồi mới mở rộng, hướng tới thương mại hoá.',
  pins: ['pathrpg'],    // cơ chế đang ghim: luôn có mục riêng trong bản tin, concept 1 xoay quanh nó
  likes: [],            // cơ chế thích: được ưu tiên khi chọn game nên chơi thử
  hides: [],            // cơ chế không muốn làm: bị loại khỏi "đúng hồ sơ"
  art: 'low',           // khả năng art: low | mid | high
  threeD: false,        // làm được 3D không
  weeks: 4,             // thời gian cho prototype (tuần)
  maxBuild: 3,          // độ khó tối đa khi làm một mình (1 dễ – 5 khó, xem crawler/mechanics.js)
  minFeasibility: 70,   // độ khả thi tối thiểu (0–100)
  excludeDevs: [],      // NPH muốn loại thêm (ngoài danh sách NPH lớn có sẵn)
};
const KEYS = new Set(MECHANICS.map((m) => m.key));

export function cleanProfile(p = {}) {
  const d = PROFILE_DEFAULT;
  const arr = (v, ok = () => true) => (Array.isArray(v) ? [...new Set(v.map(String).filter(ok))] : undefined);
  const num = (v, lo, hi) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.round(+v))) : undefined);
  const out = {
    description: typeof p.description === 'string' && p.description.trim() ? p.description.trim().slice(0, 600) : undefined,
    pins: arr(p.pins, (k) => KEYS.has(k)),
    likes: arr(p.likes, (k) => KEYS.has(k)),
    hides: arr(p.hides, (k) => KEYS.has(k)),
    art: ['low', 'mid', 'high'].includes(p.art) ? p.art : undefined,
    threeD: typeof p.threeD === 'boolean' ? p.threeD : undefined,
    weeks: num(p.weeks, 1, 52),
    maxBuild: num(p.maxBuild, 1, 5),
    minFeasibility: num(p.minFeasibility, 0, 100),
    excludeDevs: arr(p.excludeDevs, (s) => s.trim().length >= 2)?.map((s) => s.trim().slice(0, 60)).slice(0, 50),
  };
  return Object.fromEntries(Object.keys(d).map((k) => [k, out[k] ?? d[k]]));
}

let cache = null;
export async function loadProfile(file = 'config/profile.json') {
  let raw = {};
  try { raw = JSON.parse(await fs.readFile(file, 'utf8')); } catch { /* dùng mặc định */ }
  cache = cleanProfile(raw);
  return cache;
}
export const getProfile = () => cache || PROFILE_DEFAULT;

const ART = { low: 'ít, tự làm art đơn giản', mid: 'trung bình', high: 'tốt / có artist' };
const MN = Object.fromEntries(MECHANICS.map((m) => [m.key, m.name]));
// Đoạn mô tả người đọc để đưa vào prompt AI
export function profileText() {
  const p = getProfile();
  const parts = [p.description, `Khả năng art: ${ART[p.art]}; ${p.threeD ? 'làm được 3D' : 'chỉ làm 2D'}; thời gian cho prototype: ${p.weeks} tuần.`];
  if (p.pins.length) parts.push(`Đang quan tâm nhất: ${p.pins.map((k) => MN[k]).join(', ')}.`);
  if (p.likes.length) parts.push(`Thích: ${p.likes.map((k) => MN[k]).join(', ')}.`);
  if (p.hides.length) parts.push(`Không muốn làm: ${p.hides.map((k) => MN[k]).join(', ')}.`);
  return parts.join(' ');
}
