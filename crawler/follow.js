// Thêm / bỏ theo dõi nhà phát hành từ tiêu đề issue: "[follow] gplay:Dev Name | Tên hiển thị" hoặc "[unfollow] ios:12345"
import fs from 'node:fs/promises';
const title = process.argv.slice(2).join(' ').trim();
const m = title.match(/^\[(follow|unfollow)\]\s*(gplay|ios):(.+?)(?:\s*\|\s*(.+))?$/i);
if (!m) { console.log('Tiêu đề không đúng mẫu, bỏ qua:', title); process.exit(0); }
const [, action, store, rawId, seedName] = m;
const devId = rawId.trim();
const file = 'config/publishers.json';
const list = JSON.parse(await fs.readFile(file, 'utf8'));
const has = (p) => (p[store] || []).map(String).includes(devId);
if (action.toLowerCase() === 'follow') {
  if (list.some(has)) { console.log('Đã theo dõi từ trước:', store, devId); process.exit(0); }
  const seed = (seedName || devId).trim();
  let p = list.find((x) => x.seed.toLowerCase() === seed.toLowerCase());
  if (!p) list.push((p = { seed, gplay: [], ios: [] }));
  (p[store] ||= []).push(devId);
} else {
  for (const p of list) p[store] = (p[store] || []).filter((x) => String(x) !== devId);
}
const cleaned = list.filter((p) => (p.gplay || []).length || (p.ios || []).length).sort((a, b) => a.seed.localeCompare(b.seed));
await fs.writeFile(file, JSON.stringify(cleaned, null, 2) + '\n');
console.log(`${action} ${store}:${devId} OK`);
