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
  return u;
}

export async function cacheIcons() {
  const apps = await readJSON('apps.json', {});
  const ng = await readJSON('newgames.json', null);
  const pubs = await readJSON('publishers.json', null);
  const map = await readJSON('icons/map.json', {}); // url -> file
  const dir = path.join(DATA_DIR, 'icons');
  await fs.mkdir(dir, { recursive: true });
  const want = new Map(); // url gốc -> url nhỏ
  for (const a of Object.values(apps)) if (a.i && /^https?:/.test(a.i)) want.set(a.i, smallUrl(a.i));
  for (const x of ng?.items || []) if (x.icon && /^https?:/.test(x.icon)) want.set(x.icon, smallUrl(x.icon));
  for (const x of pubs?.newApps || []) if (x.icon && /^https?:/.test(x.icon)) want.set(x.icon, smallUrl(x.icon));
  const todo = [...want.keys()].filter((u) => !map[u]).slice(0, MAX_PER_RUN);
  let ok = 0;
  await pool(todo, 8, async (u) => {
    try {
      const res = await fetch(want.get(u), { signal: AbortSignal.timeout(15000) });
      if (!res.ok) return;
      const type = res.headers.get('content-type') || '';
      const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 200000) return;
      const name = `${crypto.createHash('sha1').update(u).digest('hex').slice(0, 20)}.${ext}`;
      await fs.writeFile(path.join(dir, name), buf);
      map[u] = name; ok++;
    } catch { /* bỏ qua */ }
  });
  // gắn đường dẫn icon nội bộ, dọn icon không còn dùng
  const used = new Set();
  for (const a of Object.values(apps)) if (map[a.i]) { a.li = `icons/${map[a.i]}`; used.add(map[a.i]); }
  if (ng) for (const x of ng.items) if (map[x.icon]) { x.li = `icons/${map[x.icon]}`; used.add(map[x.icon]); }
  if (pubs) for (const x of pubs.newApps || []) if (map[x.icon]) { x.li = `icons/${map[x.icon]}`; used.add(map[x.icon]); }
  for (const [u, f] of Object.entries(map)) if (!used.has(f)) { delete map[u]; await fs.rm(path.join(dir, f), { force: true }); }
  await writeJSON('icons/map.json', map);
  await writeJSON('apps.json', apps);
  if (ng) await writeJSON('newgames.json', ng);
  if (pubs) await writeJSON('publishers.json', pubs);
  log(`  ✓ Icon: tải mới ${ok}/${todo.length}, tổng ${used.size}`);
}
