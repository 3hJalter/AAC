// Lấy bảng xếp hạng Google Play + App Store, cập nhật lịch sử hạng theo từng quốc gia.
import gplay from 'google-play-scraper';
import { COUNTRIES, CATEGORIES, COLLECTIONS, CHART_SIZE, HISTORY_DAYS } from './config.js';
import { fetchJSON, readJSON, writeJSON, pool, log, sleep } from './lib.js';

async function fetchGplayChart(cc, lang, cat, coll) {
  for (let i = 0; i < 3; i++) {
    try {
      const list = await gplay.list({
        category: cat.gplay, collection: gplay.collection[coll.gplay], country: cc, lang, num: CHART_SIZE,
      });
      if (list?.length) {
        return list.map((a) => ({
          key: `gplay:${a.appId}`, title: a.title, dev: a.developer, icon: a.icon,
          url: `https://play.google.com/store/apps/details?id=${a.appId}`, score: a.score,
        }));
      }
    } catch (e) {
      log('  gplay lỗi', cc, cat.key, coll.key, e.message);
    }
    await sleep(3000 * (i + 1));
  }
  throw new Error(`gplay ${cc}/${cat.key}/${coll.key} không lấy được`);
}

async function fetchIosChart(cc, cat, coll) {
  const url = `https://itunes.apple.com/${cc}/rss/${coll.ios}/limit=${CHART_SIZE}/genre=${cat.ios}/json`;
  const json = await fetchJSON(url);
  const entries = json.feed?.entry || [];
  return (Array.isArray(entries) ? entries : [entries]).map((e) => {
    const id = e.id.attributes['im:id'];
    return {
      key: `ios:${id}`, title: e['im:name'].label, dev: e['im:artist']?.label,
      icon: e['im:image']?.at(-1)?.label, url: `https://apps.apple.com/${cc}/app/id${id}`,
      released: e['im:releaseDate']?.label?.slice(0, 10),
    };
  });
}

export function chartJobs() {
  const jobs = [];
  for (const c of COUNTRIES) for (const cat of CATEGORIES) for (const coll of COLLECTIONS) {
    if (cat.gplay) jobs.push({ c, cat, coll, store: 'gplay' });
    if (cat.ios) jobs.push({ c, cat, coll, store: 'ios' });
  }
  return jobs;
}

// Thêm một ngày vào lịch sử: hist = {dates:[], charts:{chartKey:{appKey:[rank...]}}}
function pushDay(hist, date, chartKey, ranked) {
  const chart = (hist.charts[chartKey] ||= {});
  const col = hist.dates.indexOf(date);
  const n = hist.dates.length;
  for (const k of Object.keys(chart)) {
    while (chart[k].length < n) chart[k].push(0);
    chart[k][col] = 0;
  }
  ranked.forEach((key, i) => {
    if (!chart[key]) chart[key] = new Array(n).fill(0);
    if (!chart[key][col]) chart[key][col] = i + 1;
  });
}

// Trước 12/2026 bảng Casual của App Store (mã 7003) bị lưu nhầm tên "arcade" -> đổi tên để giữ liền lịch sử
export function migrateHistory(hist) {
  for (const coll of COLLECTIONS) {
    const from = `ios.arcade.${coll.key}`, to = `ios.casual.${coll.key}`;
    if (!hist.charts[from]) continue;
    if (!hist.charts[to]) hist.charts[to] = hist.charts[from];
    delete hist.charts[from];
  }
  return hist;
}

function trimHistory(hist) {
  const extra = hist.dates.length - HISTORY_DAYS;
  if (extra > 0) {
    hist.dates.splice(0, extra);
    for (const chart of Object.values(hist.charts)) {
      for (const [k, arr] of Object.entries(chart)) arr.splice(0, extra);
    }
  }
  for (const chart of Object.values(hist.charts)) {
    for (const [k, arr] of Object.entries(chart)) if (!arr.some(Boolean)) delete chart[k];
  }
}

export async function crawlCharts(date, apps) {
  const jobs = chartJobs();
  const histories = {};
  for (const c of COUNTRIES) {
    const h = migrateHistory(await readJSON(`history/${c.code}.json`, { dates: [], charts: {} }));
    if (!h.dates.includes(date)) h.dates.push(date);
    h.dates.sort();
    histories[c.code] = h;
  }
  let ok = 0;
  const errors = [];
  log(`Lấy ${jobs.length} bảng xếp hạng...`);
  await pool(jobs, 4, async (j) => {
    try {
      const list = j.store === 'gplay'
        ? await fetchGplayChart(j.c.code, j.c.lang, j.cat, j.coll)
        : await fetchIosChart(j.c.code, j.cat, j.coll);
      const chartKey = `${j.store}.${j.cat.key}.${j.coll.key}`;
      for (const a of list) {
        const cur = (apps[a.key] ||= { first: date, cc: j.c.code });
        cur.t = a.title; cur.d = a.dev || cur.d; cur.i = a.icon || cur.i; cur.u = a.url;
        if (a.released && !cur.rel) cur.rel = a.released;
        cur.last = date;
      }
      pushDay(histories[j.c.code], date, chartKey, list.map((a) => a.key));
      ok++;
      log(`  ✓ ${j.c.code} ${chartKey} (${list.length})`);
    } catch (e) {
      errors.push(`${j.c.code}/${j.store}/${j.cat.key}/${j.coll.key}: ${e.message}`);
      log('  ✗', e.message);
    }
  });
  for (const [cc, h] of Object.entries(histories)) {
    trimHistory(h);
    await writeJSON(`history/${cc}.json`, h);
  }
  return { ok, failed: errors.length, errors };
}
