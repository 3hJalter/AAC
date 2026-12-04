// Đánh giá người chơi: lấy review mới của game đang theo dõi / đang lên / game mới nóng,
// thống kê sao, trích mẫu, và (nếu có key AI) tóm tắt người chơi thích gì / chê gì bằng tiếng Việt.
import fs from 'node:fs/promises';
import gplay from 'google-play-scraper';
import { fetchJSON, readJSON, writeJSON, log, daysBetween, sleep } from './lib.js';
import { askJSON, aiEnabled, aiError } from './ai.js';

const MAX_GAMES = 15, REFRESH_DAYS = 3;

async function loadWatch() { try { return JSON.parse(await fs.readFile('config/watchlist.json', 'utf8')); } catch { return []; } }

async function fetchReviews(key) {
  const [store, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  if (store === 'gplay') {
    const r = await gplay.reviews({ appId: id, sort: gplay.sort.NEWEST, num: 150, country: 'us', lang: 'en' });
    return (r.data || r || []).map((x) => ({ s: x.score, t: (x.text || '').replace(/\s+/g, ' ').trim(), d: x.date ? new Date(x.date).toISOString().slice(0, 10) : null }));
  }
  const out = [];
  for (const page of [1, 2]) {
    const j = await fetchJSON(`https://itunes.apple.com/us/rss/customerreviews/page=${page}/id=${id}/sortby=mostrecent/json`);
    let e = j.feed?.entry || []; if (!Array.isArray(e)) e = [e];
    for (const x of e) if (x['im:rating']) out.push({ s: Number(x['im:rating'].label), t: `${x.title?.label || ''}. ${x.content?.label || ''}`.replace(/\s+/g, ' ').trim(), d: x.updated?.label?.slice(0, 10) || null });
    if (e.length < 40) break;
  }
  return out;
}

export async function crawlReviews(date, apps, chart) {
  const old = await readJSON('reviews.json', { games: {} });
  const games = old.games || {};
  const ng = await readJSON('newgames.json', { items: [] });
  const watch = await loadWatch();
  const cands = [];
  for (const w of watch) cands.push({ key: w.key, title: w.title, why: 'Đang theo dõi' });
  const rising = Object.values(chart.byKey).filter((e) => (e.delta ?? 0) >= 15 && !apps[e.key]?.ng).sort((a, b) => b.delta - a.delta).slice(0, 8);
  for (const e of rising) cands.push({ key: e.key, title: apps[e.key]?.t, why: `Tăng ${e.delta} bậc` });
  for (const x of ng.items.filter((x) => x.momentum >= 90 && (x.ratings || 0) >= 20).sort((a, b) => b.momentum - a.momentum).slice(0, 5)) cands.push({ key: x.key, title: x.title, why: `Game mới nóng (${x.age} ngày)` });
  const seen = new Set();
  const todo = cands.filter((c) => c.title && !seen.has(c.key) && seen.add(c.key) && (!games[c.key] || daysBetween(games[c.key].updated, date) >= REFRESH_DAYS)).slice(0, MAX_GAMES);
  let n = 0;
  for (const c of todo) {
    try {
      const rv = (await fetchReviews(c.key)).filter((x) => x.t.length > 8);
      if (!rv.length) continue;
      const dist = [1, 2, 3, 4, 5].map((s) => rv.filter((x) => x.s === s).length);
      const avg = Math.round((rv.reduce((a, x) => a + x.s, 0) / rv.length) * 100) / 100;
      const pick = (arr) => arr.sort((a, b) => b.t.length - a.t.length).slice(0, 3).map((x) => ({ s: x.s, t: x.t.slice(0, 260), d: x.d }));
      const g = { key: c.key, title: c.title, why: c.why, updated: date, count: rv.length, dist, avg, low: pick(rv.filter((x) => x.s <= 2)), high: pick(rv.filter((x) => x.s >= 4)) };
      if (aiEnabled()) {
        try {
          const sample = rv.slice(0, 120).map((x) => `[${x.s}★] ${x.t.slice(0, 300)}`).join('\n');
          const r = await askJSON(`Đây là các đánh giá mới nhất của game mobile "${c.title}". Hãy phân tích bằng tiếng Việt và trả về JSON đúng dạng:
{"likes":["điểm người chơi thích", ...tối đa 4], "dislikes":["điểm người chơi chê", ...tối đa 4], "requests":["tính năng người chơi muốn", ...tối đa 3], "opportunities":["ý tưởng cho một game cạnh tranh, rút ra từ điểm yếu", ...tối đa 3], "summary":"1-2 câu tổng kết"}
Mỗi ý ngắn gọn (dưới 20 từ), chỉ dựa trên nội dung review.
REVIEW:
${sample}`, { maxTokens: 1500 });
          if (r?.data) g.ai = { ...r.data, provider: r.provider };
        } catch (e) { g.aiError = aiError(e); }
      }
      games[c.key] = g; n++;
    } catch (e) { log('  ✗ review', c.title, e.message.slice(0, 100)); }
    await sleep(500);
  }
  for (const [k, g] of Object.entries(games)) if (daysBetween(g.updated, date) > 30) delete games[k];
  await writeJSON('reviews.json', { updated: date, games, ai: aiEnabled() });
  log(`  ✓ Đánh giá: phân tích ${n} game, tổng ${Object.keys(games).length}`);
}
