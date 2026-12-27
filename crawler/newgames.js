// Tìm game MỚI PHÁT HÀNH trên từng store theo từ khoá thể loại (Mỹ) + "game tương tự" của Google Play.
// Bắt được game trước khi lên chart. Phát hiện "kiểu game đang bị clone".
import gplay from 'google-play-scraper';
import { NEW_GAME_DAYS, NEWGAME_TERMS, NEWGAME_MAX_DETAILS, NEWGAME_SIMILAR, NEWGAME_COUNTRIES_IOS, NEWGAME_COUNTRIES_GPLAY, newgameTerms, NEWGAME_RISING_DEVS } from './config.js';
import { fetchJSON, readJSON, writeJSON, pool, log, daysBetween, coreTitle } from './lib.js';

const DAY = 86400e3;
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);

function pushStat(e, date, installs, ratings) {
  const st = (e.st ||= []);
  if (st.length && st.at(-1)[0] === date) st.pop();
  st.push([date, installs ?? null, ratings ?? null]);
  if (st.length > 30) st.splice(0, st.length - 30);
}

async function iosSearch(term, cc = 'us') {
  const j = await fetchJSON(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=software&country=${cc}&limit=200`);
  return (j.results || []).filter((r) => (r.genreIds || []).includes('6014'));
}

export function recentSpeed(x) {
  const gp = x.store === 'gplay';
  const gain = gp ? x.installsGain : x.ratingsGain;
  if (gain != null && x.gainDays >= 3) return Math.max(0, gain) / x.gainDays;
  return (gp ? x.installsPerDay : x.ratingsPerDay) || 0;
}

export async function crawlNewGames(date, apps, chart) {
  const cache = await readJSON('newgames-cache.json', {}); // key -> {rel,t,d,...}; game cũ chỉ giữ {old:1}
  const cutoff = isoDay(Date.parse(date) - NEW_GAME_DAYS * DAY);
  const found = {}; // key -> term
  const errors = [];
  const iosSeen = {}; // key -> { nước: { sc, rv } }

  // ---------- App Store: iTunes Search API trả luôn ngày phát hành ----------
  const iosJobs = NEWGAME_COUNTRIES_IOS.flatMap((cc, ci) => newgameTerms('ios', ci).map((term) => ({ term, cc })));
  await pool(iosJobs, 3, async ({ term, cc }) => {
    const via = cc === 'us' ? term : `${term} (${cc.toUpperCase()})`;
    try {
      for (const r of await iosSearch(term, cc)) {
        const rel = r.releaseDate?.slice(0, 10);
        const key = `ios:${r.trackId}`;
        if (!rel || rel < cutoff) { cache[key] = { old: 1 }; continue; }
        const e = (cache[key] ||= { first: date, found: via });
        Object.assign(e, {
          t: r.trackName, d: r.sellerName || r.artistName, di: String(r.artistId || ''), i: r.artworkUrl100, u: r.trackViewUrl?.split('?')[0],
          g: (r.genres || []).filter((x) => x !== 'Games').join(', '), rel, last: date,
        });
        (iosSeen[key] ||= {})[cc] = { sc: r.averageUserRating || 0, rv: r.userRatingCount || 0 };
        found[key] ||= via;
      }
    } catch (err) { errors.push(`iOS "${term}" ${cc}: ${err.message.slice(0, 80)}`); }
  });
  // Số đánh giá App Store tính riêng từng nước: lấy ở Mỹ cho mọi game, game chưa có ở Mỹ thì dùng nước tìm thấy đầu tiên.
  // Nếu trộn nước giữa các ngày, mức tăng sẽ sai.
  const iosIds = Object.keys(iosSeen).filter((k) => !iosSeen[k].us).map((k) => k.slice(4));
  const batches = [];
  for (let i = 0; i < iosIds.length; i += 150) batches.push(iosIds.slice(i, i + 150));
  await pool(batches, 2, async (ids) => {
    try {
      const j = await fetchJSON(`https://itunes.apple.com/lookup?id=${ids.join(',')}&country=us`);
      for (const r of j.results || []) if (iosSeen[`ios:${r.trackId}`]) iosSeen[`ios:${r.trackId}`].us = { sc: r.averageUserRating || 0, rv: r.userRatingCount || 0 };
    } catch (err) { errors.push(`iOS lookup: ${err.message.slice(0, 80)}`); }
  });
  for (const [key, by] of Object.entries(iosSeen)) {
    const e = cache[key];
    const rc = NEWGAME_COUNTRIES_IOS.find((c) => by[c]);
    if (e.rc !== rc) { e.st = []; e.rc = rc; }
    Object.assign(e, by[rc]);
    pushStat(e, date, null, e.rv);
  }
  log(`  Game mới App Store: ${Object.keys(found).length}`);

  // ---------- Google Play: search (không có ngày phát hành) -> lấy chi tiết app chưa biết ----------
  const gIds = {};
  const gJobs = NEWGAME_COUNTRIES_GPLAY.flatMap((cc, ci) => newgameTerms('gplay', ci).map((term) => ({ term, cc })));
  await pool(gJobs, 3, async ({ term, cc }) => {
    try {
      const res = await gplay.search({ term, num: cc === 'us' ? 120 : 60, country: cc, lang: 'en' });
      for (const r of res) gIds[r.appId] ||= cc === 'us' ? term : `${term} (${cc.toUpperCase()})`;
    } catch (err) { errors.push(`gplay "${term}" ${cc}: ${err.message.slice(0, 80)}`); }
  });
  // nhà phát hành đang lên: studio có game tăng mạnh trên chart -> xem họ vừa ra game gì
  const risingDevs = new Map();
  for (const e of Object.values(chart?.byKey || {}).filter((e) => (e.delta ?? 0) >= 10 && e.key.startsWith('gplay:')).sort((a, b) => b.delta - a.delta)) {
    const a = apps[e.key];
    if (a?.di && !risingDevs.has(a.di)) risingDevs.set(a.di, a.d || a.di);
    if (risingDevs.size >= NEWGAME_RISING_DEVS) break;
  }
  await pool([...risingDevs.entries()], 3, async ([devId, name]) => {
    try { for (const r of await gplay.developer({ devId, num: 60, country: 'us', lang: 'en' })) gIds[r.appId] ||= `NPH đang lên: ${name}`; } catch { /* bỏ qua */ }
  });
  async function gDetail(appId, term) {
    const key = `gplay:${appId}`;
    const c = cache[key];
    if (c?.old) return null;
    if (c && c.upd === date) return c;
    try {
      const d = await gplay.app({ appId, country: 'us', lang: 'en' });
      if (!String(d.genreId || '').startsWith('GAME')) { cache[key] = { old: 1 }; return null; }
      const t = Date.parse(`${d.released} UTC`);
      const rel = isNaN(t) ? null : isoDay(t);
      if (!rel || rel < cutoff) { cache[key] = { old: 1 }; return null; }
      const e = (cache[key] ||= { first: date, found: term });
      Object.assign(e, {
        t: d.title, d: d.developer, di: d.developerId, i: d.icon, u: d.url, g: d.genre, rel,
        sc: d.score || 0, rv: d.ratings || 0, inst: d.maxInstalls ?? null, minInst: d.minInstalls ?? null, upd: date, last: date,
      });
      pushStat(e, date, e.inst, e.rv);
      return e;
    } catch { return null; }
  }
  // app đã biết là mới -> làm mới mỗi ngày; app chưa biết -> lấy chi tiết (có giới hạn)
  const known = Object.keys(cache).filter((k) => k.startsWith('gplay:') && !cache[k].old && cache[k].rel >= cutoff).map((k) => k.slice(6));
  const unknown = Object.keys(gIds).filter((id) => !cache[`gplay:${id}`]);
  const todo = [...new Set([...known, ...unknown])].slice(0, NEWGAME_MAX_DETAILS);
  await pool(todo, 6, async (id) => { const e = await gDetail(id, gIds[id] || cache[`gplay:${id}`]?.found); if (e) found[`gplay:${id}`] ||= gIds[id] || e.found; });
  // lan theo "game tương tự" từ các game mới nổi bật nhất
  const seeds = Object.entries(cache).filter(([k, e]) => k.startsWith('gplay:') && !e.old && e.rel >= cutoff)
    .sort((a, b) => (b[1].inst || 0) / (daysBetween(b[1].rel, date) + 1) - (a[1].inst || 0) / (daysBetween(a[1].rel, date) + 1)).slice(0, NEWGAME_SIMILAR);
  const simIds = {};
  await pool(seeds, 3, async ([k, e]) => {
    try { for (const r of await gplay.similar({ appId: k.slice(6), country: 'us', lang: 'en' })) if (!cache[`gplay:${r.appId}`]) simIds[r.appId] ||= `tương tự: ${e.t}`; } catch { /* bỏ qua */ }
  });
  await pool(Object.keys(simIds).slice(0, 400), 6, async (id) => { const e = await gDetail(id, simIds[id]); if (e) found[`gplay:${id}`] ||= simIds[id]; });
  log(`  Game mới Google Play: ${Object.keys(found).filter((k) => k.startsWith('gplay:')).length} (đã lấy chi tiết ${todo.length + Math.min(400, Object.keys(simIds).length)})`);

  // game mới đã vào chart (từ crawler bảng xếp hạng)
  for (const [k, a] of Object.entries(apps)) {
    if (!a.rel || a.rel < cutoff || a.ng) continue;
    if (!cache[k] || cache[k].old) cache[k] = { first: a.first || date, found: 'bảng xếp hạng', t: a.t, d: a.d, di: a.di, i: a.i, u: a.u, g: a.gn, rel: a.rel, sc: a.sc, rv: a.rv, inst: a.inst, rc: a.scc, last: date };
    else cache[k].last = date;
    if (a.st?.length) { cache[k].st = a.st.slice(-30); cache[k].rc = a.scc; cache[k].rv = a.rv ?? cache[k].rv; cache[k].sc = a.sc ?? cache[k].sc; }
  }

  // ---------- Tính tốc độ / đà tăng ----------
  const items = [];
  for (const [k, e] of Object.entries(cache)) {
    if (e.old || !e.rel || e.rel < cutoff || daysBetween(e.last || e.first, date) > 7) continue;
    const age = Math.max(1, daysBetween(e.rel, date));
    const st = e.st || [];
    const base = st.find((s) => daysBetween(s[0], date) <= 7) || st[0];
    const last = st.at(-1);
    const gainDays = base && last ? daysBetween(base[0], last[0]) : 0;
    const store = k.startsWith('ios:') ? 'ios' : 'gplay';
    items.push({
      key: k, store, title: e.t, dev: e.d, devId: e.di, icon: e.i, url: e.u, genre: e.g, rel: e.rel, age,
      installs: e.inst ?? null, ratings: e.rv ?? 0, score: e.sc ?? 0, rc: e.rc || 'us', foundBy: e.found, firstSeen: e.first,
      installsPerDay: e.inst ? Math.round(e.inst / age) : null, ratingsPerDay: Math.round(((e.rv || 0) / age) * 10) / 10,
      installsGain: gainDays && base[1] != null && last[1] != null ? last[1] - base[1] : null,
      ratingsGain: gainDays && base[2] != null && last[2] != null ? last[2] - base[2] : null, gainDays,
    });
  }
  // đà tăng = phân vị tốc độ GẦN ĐÂY trong cùng store (Android: lượt cài/ngày, iOS: đánh giá/ngày).
  // Dùng mức tăng ~7 ngày gần nhất để game đã nguội tụt xuống; game mới thấy (<3 ngày số liệu) tạm dùng trung bình từ ngày ra mắt.
  for (const store of ['gplay', 'ios']) {
    const list = items.filter((x) => x.store === store);
    const speed = (x) => recentSpeed(x);
    const sorted = list.map(speed).sort((a, b) => a - b);
    for (const x of list) {
      const v = speed(x);
      let lo = 0; while (lo < sorted.length && sorted[lo] < v) lo++;
      x.momentum = sorted.length > 1 ? Math.round((lo / (sorted.length - 1)) * 100) : 0;
    }
  }
  // ---------- Kiểu game đang bị clone: cùng tên chính, ≥3 studio trong 60 ngày ----------
  const groups = {};
  for (const x of items) {
    const c = coreTitle(x.title).replace(/\b\d+\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (c.length < 4 || !/\p{L}{3,}/u.test(c)) continue;
    const g = (groups[c] ||= { key: c, name: x.title.split(/\s[-–—|:]\s|[:：|]/)[0].trim(), ios: 0, gplay: 0, devs: new Set() });
    g[x.store]++; g.devs.add((x.dev || '').toLowerCase());
  }
  // gộp nhóm có tên là tiền tố của nhóm khác ("arrow" vào "arrow puzzle") để không bị tách đôi
  const keys = Object.keys(groups).sort((a, b) => a.length - b.length);
  for (const k of keys) {
    const targets = keys.filter((o) => o !== k && groups[o] && o.startsWith(k + ' '));
    if (!targets.length || !groups[k]) continue;
    const t = groups[targets.sort((a, b) => groups[b].devs.size - groups[a].devs.size)[0]];
    t.ios += groups[k].ios; t.gplay += groups[k].gplay; for (const d of groups[k].devs) t.devs.add(d);
    (t.alias ||= []).push(k); delete groups[k];
  }
  const aliasOf = {};
  for (const g of Object.values(groups)) for (const a of g.alias || []) aliasOf[a] = g.key;
  const trends = Object.values(groups).filter((g) => g.devs.size >= 3)
    .map((g) => ({ key: g.key, name: g.name, ios: g.ios, gplay: g.gplay, devs: g.devs.size })).sort((a, b) => b.devs - a.devs).slice(0, 40);
  const clusterOf = Object.fromEntries(trends.map((t) => [t.key, t.key]));
  for (const x of items) { const c = coreTitle(x.title).replace(/\b\d+\b/g, ' ').replace(/\s+/g, ' ').trim(); x.cluster = clusterOf[aliasOf[c] || c] || null; }

  // dọn cache: bỏ game quá hạn, giữ đánh dấu "old" để không lấy lại chi tiết
  for (const [k, e] of Object.entries(cache)) if (!e.old && e.rel && e.rel < cutoff) cache[k] = { old: 1 };
  await writeJSON('newgames-cache.json', cache);
  await writeJSON('newgames.json', { updated: date, days: NEW_GAME_DAYS, terms: NEWGAME_TERMS, items, trends, errors: errors.slice(0, 20) });
  log(`  ✓ Game mới: ${items.length} game, ${trends.length} kiểu đang bị clone`);
}
