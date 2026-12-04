// Theo dõi tài khoản nhà phát hành (config/publishers.json): phát hiện game mới họ vừa đưa lên store,
// kể cả khi game chưa lọt vào bảng xếp hạng.
import fs from 'node:fs/promises';
import gplay from 'google-play-scraper';
import { fetchJSON, readJSON, writeJSON, pool, log, daysBetween } from './lib.js';

export async function loadWatchlist() {
  try { return JSON.parse(await fs.readFile('config/publishers.json', 'utf8')); } catch { return []; }
}

export async function crawlPublishers(date, apps, chart) {
  const list = await loadWatchlist();
  const state = await readJSON('publishers-state.json', {}); // "store:devId" -> {name, apps:{id:{t,first}}, baseline}
  const accounts = list.flatMap((p) => [...(p.gplay || []).map((id) => ({ store: 'gplay', devId: id, seed: p.seed })), ...(p.ios || []).map((id) => ({ store: 'ios', devId: String(id), seed: p.seed }))]);
  const newApps = [];
  const out = [];
  await pool(accounts, 3, async (acc) => {
    const sk = `${acc.store}:${acc.devId}`;
    const st = (state[sk] ||= { apps: {}, baseline: null });
    const res = { store: acc.store, devId: acc.devId, seed: acc.seed, name: st.name || acc.devId, lastFetch: new Date().toISOString(), lastError: null };
    try {
      let found = [];
      if (acc.store === 'gplay') {
        const r = await gplay.developer({ devId: acc.devId, num: 300, country: 'us', lang: 'en' });
        found = r.map((a) => ({ id: a.appId, t: a.title, i: a.icon, sc: a.score, d: a.developer }));
      } else {
        const j = await fetchJSON(`https://itunes.apple.com/lookup?id=${acc.devId}&entity=software&limit=200&country=us`);
        found = (j.results || []).filter((r) => r.wrapperType === 'software').map((r) => ({ id: String(r.trackId), t: r.trackName, i: r.artworkUrl100, sc: r.averageUserRating, d: r.artistName, rel: r.releaseDate?.slice(0, 10), rv: r.userRatingCount }));
        const artist = (j.results || []).find((r) => r.wrapperType === 'artist');
        if (artist) st.name = artist.artistName;
      }
      if (found[0]?.d && acc.store === 'gplay') st.name = found[0].d;
      const isBaseline = !st.baseline;
      for (const a of found) {
        const k = `${acc.store}:${a.id}`;
        if (!st.apps[a.id]) {
          st.apps[a.id] = { t: a.t, first: date };
          if (!isBaseline) {
            const item = { key: k, store: acc.store, title: a.t, icon: a.i, dev: st.name, seed: acc.seed, firstSeen: date, released: a.rel || null, ratings: a.rv ?? null };
            if (acc.store === 'gplay') {
              try {
                const d = await gplay.app({ appId: a.id, country: 'us', lang: 'en' });
                const t = Date.parse(`${d.released} UTC`);
                Object.assign(item, { released: isNaN(t) ? null : new Date(t).toISOString().slice(0, 10), installs: d.maxInstalls, ratings: d.ratings, genre: d.genre });
              } catch { /* app có thể chưa công khai */ }
            }
            st.apps[a.id].item = item;
          }
        }
      }
      if (isBaseline) st.baseline = date;
      res.name = st.name || acc.devId;
      res.apps = found.length;
      const keys = found.map((a) => `${acc.store}:${a.id}`);
      const inChart = keys.filter((k) => chart.byKey[k]);
      res.inChart = inChart.length;
      res.bestRank = inChart.length ? Math.min(...inChart.map((k) => chart.byKey[k].rank)) : null;
    } catch (e) {
      res.lastError = e.message.slice(0, 200);
    }
    st.lastFetch = res.lastFetch;
    out.push(res);
  });
  // game mới phát hiện trong 14 ngày
  for (const [sk, st] of Object.entries(state)) {
    for (const [id, a] of Object.entries(st.apps)) {
      if (!a.item || daysBetween(a.first, date) > 14) continue;
      if (a.item.released && daysBetween(a.item.released, date) > 60) continue; // game cũ mới được phát hiện, không phải game mới ra
      const c = chart.byKey[a.item.key];
      newApps.push({ ...a.item, chart: c ? { rank: c.rank, charts: c.charts } : null });
    }
    for (const a of Object.values(st.apps)) if (a.item && daysBetween(a.first, date) > 30) delete a.item;
  }
  for (const r of out) r.newApps = newApps.filter((n) => n.store === r.store && state[`${r.store}:${r.devId}`]?.apps[n.key.split(':')[1]]).length;
  newApps.sort((a, b) => b.firstSeen.localeCompare(a.firstSeen));
  out.sort((a, b) => (a.seed || '').localeCompare(b.seed || '') || a.store.localeCompare(b.store));
  await writeJSON('publishers-state.json', state);
  await writeJSON('publishers.json', { updated: date, publishers: out, newApps });
  log(`  ✓ Nhà phát hành: ${out.length} tài khoản, ${newApps.length} game mới (14 ngày)`);
}
