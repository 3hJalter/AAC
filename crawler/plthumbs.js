// Chụp ảnh màn hình playable chưa có ảnh đại diện (cần Playwright + Chromium; thiếu thì bỏ qua).
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { DATA_DIR, readJSON, writeJSON, log } from './lib.js';
import { mechanicsOf } from './mechanics.js';

const MAX_PER_RUN = 20;

export async function playableExtras() {
  const pl = await readJSON('playables.json', null);
  if (!pl) return;
  for (const p of pl.items) p.mech = mechanicsOf(p.name);
  const todo = pl.items.filter((p) => !p.thumb && !p.shot).slice(0, MAX_PER_RUN);
  if (todo.length) {
    let chromium;
    try { ({ chromium } = await import('playwright')); } catch { chromium = null; }
    if (chromium) {
      let browser;
      try {
        browser = await chromium.launch();
        const dir = path.join(DATA_DIR, 'pl-shots');
        await fs.mkdir(dir, { recursive: true });
        let ok = 0;
        for (const p of todo) {
          const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
          try {
            await page.goto(p.url, { timeout: 30000, waitUntil: 'load' });
            await page.waitForTimeout(5000);
            const name = `${crypto.createHash('sha1').update(p.url).digest('hex').slice(0, 16)}.jpg`;
            await page.screenshot({ path: path.join(dir, name), type: 'jpeg', quality: 70 });
            p.shot = `pl-shots/${name}`; ok++;
          } catch { /* playable lỗi hoặc quá chậm */ }
          await page.close();
        }
        log(`  ✓ Ảnh playable: ${ok}/${todo.length}`);
      } catch (e) { log('  – bỏ qua ảnh playable:', e.message.slice(0, 120)); }
      finally { await browser?.close(); }
    } else log('  – bỏ qua ảnh playable (chưa cài Playwright)');
  }
  await writeJSON('playables.json', pl);
}
