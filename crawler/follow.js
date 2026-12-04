// Cập nhật danh sách theo dõi từ tiêu đề issue:
//   "[follow] gplay:Dev Name | Tên hiển thị"   /  "[unfollow] ios:12345"     -> config/publishers.json
//   "[watch] gplay:com.app.id | Tên game"        /  "[unwatch] ios:12345"     -> config/watchlist.json
//   "[profile] ..." + thân issue chứa JSON                                   -> config/profile.json
import fs from 'node:fs/promises';
const title = process.argv.slice(2).join(' ').trim();
if (/^\[profile\]/i.test(title)) {
  const { cleanProfile } = await import('./profile.js');
  const body = process.env.BODY || '';
  const raw = (body.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, body])[1];
  let p;
  try { p = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); } catch (e) { console.error('Không đọc được JSON hồ sơ:', e.message); process.exit(1); }
  const clean = cleanProfile(p);
  await fs.writeFile('config/profile.json', JSON.stringify(clean, null, 2) + '\n');
  console.log('Đã cập nhật hồ sơ:', JSON.stringify(clean));
  process.exit(0);
}
const m = title.match(/^\[(follow|unfollow|watch|unwatch)\]\s*(gplay|ios):(.+?)(?:\s*\|\s*(.+))?$/i);
if (!m) { console.log('Tiêu đề không đúng mẫu, bỏ qua:', title); process.exit(0); }
const [, rawAction, store, rawId, label] = m;
const action = rawAction.toLowerCase();
const id = rawId.trim();

if (action === 'watch' || action === 'unwatch') {
  const file = 'config/watchlist.json';
  let list = [];
  try { list = JSON.parse(await fs.readFile(file, 'utf8')); } catch { /* tạo mới */ }
  const key = `${store}:${id}`;
  if (action === 'watch') { if (!list.some((x) => x.key === key)) list.push({ key, title: (label || id).trim(), added: new Date().toISOString().slice(0, 10) }); }
  else list = list.filter((x) => x.key !== key);
  await fs.writeFile(file, JSON.stringify(list, null, 2) + '\n');
  console.log(`${action} ${key} OK`);
  process.exit(0);
}

const file = 'config/publishers.json';
const list = JSON.parse(await fs.readFile(file, 'utf8'));
const has = (p) => (p[store] || []).map(String).includes(id);
if (action === 'follow') {
  if (list.some(has)) { console.log('Đã theo dõi từ trước:', store, id); process.exit(0); }
  const seed = (label || id).trim();
  let p = list.find((x) => x.seed.toLowerCase() === seed.toLowerCase());
  if (!p) list.push((p = { seed, gplay: [], ios: [] }));
  (p[store] ||= []).push(id);
} else {
  for (const p of list) p[store] = (p[store] || []).filter((x) => String(x) !== id);
}
const cleaned = list.filter((p) => (p.gplay || []).length || (p.ios || []).length).sort((a, b) => a.seed.localeCompare(b.seed));
await fs.writeFile(file, JSON.stringify(cleaned, null, 2) + '\n');
console.log(`${action} ${store}:${id} OK`);
