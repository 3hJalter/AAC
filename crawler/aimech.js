// Dùng AI phân loại cơ chế gameplay dựa trên tên + thể loại + mô tả ngắn (chính xác hơn đoán theo tên).
// Kết quả lưu data/ai-mechanics.json { "store:id": ["key", ...] } và được báo cáo dùng kèm luật theo tên.
import { readJSON, writeJSON, log } from './lib.js';
import { MECHANICS } from './mechanics.js';
import { askJSON, aiEnabled, aiError } from './ai.js';

const BATCH = 40, MAX_BATCHES = 8;

export async function classifyMechanics(apps, chart) {
  if (!aiEnabled()) { log('  – bỏ qua AI phân loại cơ chế (chưa có key AI)'); return; }
  const cache = await readJSON('ai-mechanics.json', {});
  const ng = await readJSON('newgames.json', { items: [] });
  const cands = new Map();
  for (const e of Object.values(chart.byKey).sort((a, b) => a.rank - b.rank)) {
    const a = apps[e.key];
    if (e.rank <= 100 && a && !a.ng && !(e.key in cache)) cands.set(e.key, { t: a.t, g: a.gn || '', d: a.sm || '' });
  }
  for (const x of ng.items.filter((x) => x.momentum >= 50).sort((a, b) => b.momentum - a.momentum)) if (!(x.key in cache)) cands.set(x.key, { t: x.title, g: x.genre || '', d: '' });
  const list = [...cands.entries()].slice(0, BATCH * MAX_BATCHES);
  const mlist = MECHANICS.map((m) => `${m.key}: ${m.name} – ${m.hook}`).join('\n');
  let done = 0;
  for (let i = 0; i < list.length; i += BATCH) {
    const batch = list.slice(i, i + BATCH);
    const items = batch.map(([, v], n) => `${n}. ${v.t} | ${v.g} | ${v.d.slice(0, 150)}`).join('\n');
    try {
      const r = await askJSON(`Phân loại các game mobile sau vào cơ chế core gameplay (0–2 cơ chế mỗi game, mảng rỗng nếu không thuộc cơ chế nào trong danh sách).
DANH SÁCH CƠ CHẾ (key: tên – mô tả):
${mlist}

GAME (số. tên | thể loại store | mô tả ngắn):
${items}

Trả về JSON dạng {"0":["key"],"1":[],...} chỉ dùng key trong danh sách.`, { maxTokens: 2500 });
      const valid = new Set(MECHANICS.map((m) => m.key));
      batch.forEach(([key], n) => { const v = r?.data?.[n] ?? r?.data?.[String(n)]; cache[key] = Array.isArray(v) ? v.filter((k) => valid.has(k)).slice(0, 2) : []; });
      done += batch.length;
    } catch (e) { log('  ✗ AI phân loại:', aiError(e)); break; }
  }
  await writeJSON('ai-mechanics.json', cache);
  log(`  ✓ AI phân loại cơ chế: ${done} game mới, tổng ${Object.keys(cache).length}`);
}
