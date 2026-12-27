// Lưu icon game về data/icons (cỡ nhỏ) để web không phụ thuộc link store và tải nhanh hơn.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { DATA_DIR, readJSON, writeJSON, pool, log } from './lib.js';

const MAX_PER_RUN = 3000;

function smallUrl(u) {
  if (!u) return null;
  if (/googleusercontent\.com/.test(u)) return u.replace(/=[swh]\d+.*$/, '') + '=s96';
  if (/mzstatic\.com/.test(u)) return u.replace(/\/\d+x\d+bb\.(png|jpg|jpeg|webp)$/i, '/100x100bb.jpg');
  if (/aliyuncs\.com/.test(u) && !u.includes('?')) return u + '?x-oss-process=image/resize,w_120';
  return u.replace(/^http:/, 'https:');
}

// Thử ảnh nhỏ trước, không được thì ảnh gốc. Trả về { buf, ext } hoặc { err }.
async function getImage(u) {
  let err = '';
  for (const x of new Set([smallUrl(u), u])) {
    try {
      const res = await fetch(x, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) { err = `HTTP ${res.status}`; continue; }
      const buf = Buffer.from(await res.arrayBuffer());
      const ext = imageExt(buf);
      if (!ext) { err = 'không phải ảnh'; continue; }
      if (buf.length > 200000) { err = 'quá nặng'; continue; }
      return { buf, ext };
    } catch (e) { err = e.cause?.code || e.name; }
  }
  return { err };
}

// Nhận dạng theo nội dung vì nhiều máy chủ báo sai content-type
function imageExt(b) {
  if (b.length < 100) return null;
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (b.toString('latin1', 1, 4) === 'PNG') return 'png';
  if (b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (b.toString('latin1', 0, 3) === 'GIF') return 'gif';
  return null;
}

export async function cacheIcons() {
  const apps = await readJSON('apps.json', {});
  const ng = await readJSON('newgames.json', null);
  const pubs = await readJSON('publishers.json', null);
  const cn = await readJSON('china.json', null);
  const cnGames = cn ? [...(cn.aggregate || []), ...Object.values(cn.boards || {}).flat()] : [];
  const map = await readJSON('icons/map.json', {}); // url -> file
  const dir = path.join(DATA_DIR, 'icons');
  await fs.mkdir(dir, { recursive: true });
  const want = new Set();
  for (const a of Object.values(apps)) if (a.i && /^https?:/.test(a.i)) want.add(a.i);
  for (const x of ng?.items || []) if (x.icon && /^https?:/.test(x.icon)) want.add(x.icon);
  for (const x of pubs?.newApps || []) if (x.icon && /^https?:/.test(x.icon)) want.add(x.icon);
  for (const x of cnGames) if (x.icon && /^https?:/.test(x.icon)) want.add(x.icon);
  const todo = [...want].filter((u) => !map[u]).slice(0, MAX_PER_RUN);
  let ok = 0;
  const miss = {}; // máy chủ + lý do -> số ảnh không tải được
  await pool(todo, 8, async (u) => {
    const { buf, ext, err } = await getImage(u);
    if (err) { const k = `${u.split('/')[2]} ${err}`; miss[k] = (miss[k] || 0) + 1; return; }
    const name = `${crypto.createHash('sha1').update(u).digest('hex').slice(0, 20)}.${ext}`;
    await fs.writeFile(path.join(dir, name), buf);
    map[u] = name; ok++;
  });
  // gắn đường dẫn icon nội bộ, dọn icon không còn dùng
  const used = new Set();
  for (const a of Object.values(apps)) if (map[a.i]) { a.li = `icons/${map[a.i]}`; used.add(map[a.i]); }
  if (ng) for (const x of ng.items) if (map[x.icon]) { x.li = `icons/${map[x.icon]}`; used.add(map[x.icon]); }
  if (pubs) for (const x of pubs.newApps || []) if (map[x.icon]) { x.li = `icons/${map[x.icon]}`; used.add(map[x.icon]); }
  for (const x of cnGames) if (map[x.icon]) { x.li = `icons/${map[x.icon]}`; used.add(map[x.icon]); }
  for (const [u, f] of Object.entries(map)) if (!used.has(f)) { delete map[u]; await fs.rm(path.join(dir, f), { force: true }); }
  await writeJSON('icons/map.json', map);
  await writeJSON('apps.json', apps);
  if (ng) await writeJSON('newgames.json', ng);
  if (pubs) await writeJSON('publishers.json', pubs);
  if (cn) await writeJSON('china.json', cn);
  log(`  ✓ Icon: tải mới ${ok}/${todo.length}, tổng ${used.size}`);
  for (const [k, n] of Object.entries(miss)) log(`  – Icon không tải được: ${k} (${n})`);
}
