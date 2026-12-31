// Nội dung review của người chơi cho hộp chi tiết game: mỗi game một file nhỏ rv/<store>-<id>.json, giao diện chỉ tải khi mở game.
// Google Play và App Store: game đang có trong bảng, game mới tăng mạnh, game đang theo dõi. Steam: game trong các bảng Steam.
import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR, fetchJSON, readJSON, writeJSON, log, daysBetween, pool, sleep } from './lib.js';
import { COUNTRIES, REVIEW_REFRESH_DAYS, REVIEW_MAX_FETCH, REVIEW_MAX_MINUTES } from './config.js';
import { fetchReviews, reviewStats, usable } from './reviews.js';

const PER_GROUP = 12;    // giữ 12 review mới nhất, cộng thêm cho đủ 12 review chê và 12 review khen
const MAX_FAIL = 15;     // một store lỗi liên tiếp chừng này lần thì ngừng gọi store đó tới lần chạy sau
const KEEP_DAYS = 45;    // xoá file của game không còn được làm mới
export const reviewFile = (key) => `rv/${key.replace(':', '-')}.json`;

async function steamReviews(id) {
  const j = await fetchJSON(`https://store.steampowered.com/ajaxappreviews/${id}?json=1&filter=recent&language=english&purchase_type=all&num_per_page=100`, {}, 2);
  if (j.success !== 1) throw new Error('Steam không trả review');
  return (j.reviews || []).map((x) => ({
    s: x.voted_up ? 5 : 1, t: String(x.review || '').replace(/\[\/?[a-z][a-z0-9]*(=[^\]]*)?\]/gi, ' ').replace(/\s+/g, ' ').trim(),
    d: x.timestamp_created ? new Date(x.timestamp_created * 1000).toISOString().slice(0, 10) : null,
    h: Math.round((x.author?.playtime_at_review ?? x.author?.playtime_forever ?? 0) / 6) / 10,
  }));
}

// all: review mới nhất trước. 12 phần tử đầu của list luôn là 12 review mới nhất.
export function sampleReviews(all) {
  const rv = usable(all).sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')));
  const keep = new Set([...rv.slice(0, PER_GROUP), ...rv.filter((x) => x.s <= 2).slice(0, PER_GROUP), ...rv.filter((x) => x.s >= 4).slice(0, PER_GROUP)]);
  return rv.filter((x) => keep.has(x)).map((x) => ({ ...x, t: x.t.length > 500 ? x.t.slice(0, 500).trimEnd() + '…' : x.t }));
}

// Danh sách game cần review, quan trọng trước
async function wanted(date, apps, chart) {
  const ng = await readJSON('newgames.json', { items: [] }), steam = await readJSON('steam.json', { games: {} });
  const watch = await fs.readFile('config/watchlist.json', 'utf8').then(JSON.parse).catch(() => []);
  const real = (k) => !apps[k]?.ng && !apps[k]?.gone;
  const charted = Object.values(chart.byKey).filter((e) => real(e.key));
  const us = new Set(Object.values((await readJSON('history/us.json', { charts: {} })).charts).flatMap((c) => Object.keys(c).filter((k) => c[k].at(-1))));
  const byRank = (a, b) => a.rank - b.rank;
  return {
    mobile: [...new Set([
      ...watch.map((w) => w.key),
      ...ng.items.filter((x) => x.momentum >= 85).sort((a, b) => b.momentum - a.momentum).map((x) => x.key),
      ...charted.filter((e) => us.has(e.key)).sort(byRank).map((e) => e.key),
      ...charted.filter((e) => !us.has(e.key)).sort(byRank).map((e) => e.key),
      // game vừa rời bảng vẫn hay được mở xem
      ...Object.keys(apps).filter((k) => real(k) && apps[k].last && daysBetween(apps[k].last, date) <= 14).sort((a, b) => apps[b].last.localeCompare(apps[a].last)),
    ])],
    steam: Object.entries(steam.games).filter(([, g]) => g.reviews).map(([id]) => `steam:${id}`),
    ccOf: (k) => apps[k]?.scc || ng.items.find((x) => x.key === k)?.rc || 'us',
  };
}

export async function crawlPlayerReviews(date, apps, chart) {
  const idx = (await readJSON('rv/index.json', {})).games || {};
  const { mobile, steam, ccOf } = await wanted(date, apps, chart);
  const due = (k) => !idx[k] || daysBetween(idx[k], date) >= REVIEW_REFRESH_DAYS;
  // game chưa có review đi trước game cần làm mới; trong mỗi nhóm giữ thứ tự ưu tiên
  const order = (l) => [...l.filter((k) => !idx[k]), ...l.filter((k) => idx[k] && due(k))];
  const stop = Date.now() + REVIEW_MAX_MINUTES * 60e3;
  const status = {};
  const run = (store, keys, limit) => {
    const st = (status[store] = { ok: 0, fail: 0, error: null });
    let streak = 0;
    return pool(keys, limit, async (k) => {
      if (streak >= MAX_FAIL || Date.now() > stop) return;
      try {
        const cc = ccOf(k), c = COUNTRIES.find((x) => x.code === cc);
        const all = store === 'steam' ? await steamReviews(k.slice(6)) : await fetchReviews(k, { cc, lang: c?.lang || 'en', num: 100 });
        // nhiều người đánh giá mà không trả review nào: store đang chặn, đừng ghi thành "chưa ai viết"
        if (!all.length && (apps[k]?.rv || 0) > 100) throw new Error('store trả về rỗng');
        const { count, dist, avg, topics, likes } = reviewStats(all);
        await writeJSON(reviewFile(k), { updated: date, cc: store === 'steam' ? undefined : cc, count, dist, avg, ...(store === 'steam' ? {} : { topics, likes }), list: sampleReviews(all) });
        idx[k] = date; st.ok++; streak = 0;
      } catch (e) {
        // 404: game đã gỡ khỏi store, không phải store chặn
        if (/404/.test(e.message)) { idx[k] = date; return; }
        st.fail++; streak++; st.error = e.message.slice(0, 160);
      }
      await sleep(250);
    });
  };
  const todo = order(mobile).slice(0, REVIEW_MAX_FETCH);
  await Promise.all([
    run('gplay', todo.filter((k) => k.startsWith('gplay:')), 4),
    run('ios', todo.filter((k) => k.startsWith('ios:')), 2),
    run('steam', order(steam), 2),
  ]);
  for (const [k, d] of Object.entries(idx)) if (daysBetween(d, date) > KEEP_DAYS) { delete idx[k]; await fs.rm(path.join(DATA_DIR, reviewFile(k)), { force: true }); }
  await writeJSON('rv/index.json', { updated: date, status, games: idx });
  log(`  ✓ Nội dung review: ${Object.entries(status).map(([s, x]) => `${s} ${x.ok}${x.fail ? ` (lỗi ${x.fail}: ${x.error})` : ''}`).join(', ')}; có sẵn ${Object.keys(idx).length} game`);
}
