// Điểm vào: node crawler/run.js  (chạy mỗi ngày bằng GitHub Actions)
import { COUNTRIES, STORES, CATEGORIES, COLLECTIONS, NEW_GAME_DAYS } from './config.js';
import { today, readJSON, writeJSON, log, daysBetween } from './lib.js';
import { crawlCharts } from './charts.js';
import { crawlDetails } from './details.js';
import { crawlNews, crawlSteam, crawlChina, crawlAds, crawlVideos } from './extras.js';

const only = (process.argv[2] || '').split(',').filter(Boolean); // vd: node crawler/run.js charts,news
const want = (k) => !only.length || only.includes(k);

// Game đang lên ở Mỹ (dùng để tìm quảng cáo & video)
async function trendingTitles(apps) {
  const h = await readJSON('history/us.json', null);
  if (!h) return [];
  const n = h.dates.length;
  const score = {};
  for (const [ck, chart] of Object.entries(h.charts)) {
    if (!ck.endsWith('.free')) continue;
    for (const [k, r] of Object.entries(chart)) {
      const now = r[n - 1] || 0, prev = r[n - 2] || 0;
      if (!now) continue;
      const delta = prev ? prev - now : 201 - now;
      score[k] = Math.max(score[k] || 0, delta);
    }
  }
  for (const [k, a] of Object.entries(apps)) {
    if (a.rel && daysBetween(a.rel, h.dates[n - 1]) <= NEW_GAME_DAYS && score[k] != null) score[k] += 50;
  }
  const seen = new Set();
  return Object.entries(score).sort((a, b) => b[1] - a[1])
    .map(([k]) => ({ key: k, title: apps[k]?.t, dev: apps[k]?.d, icon: apps[k]?.i }))
    .filter((t) => t.title && !apps[t.key]?.ng && !seen.has(t.title) && seen.add(t.title));
}

async function main() {
  const date = today();
  const started = new Date().toISOString();
  log('Ngày crawl:', date);
  const apps = await readJSON('apps.json', {});
  let charts = { ok: 0, failed: 0, errors: [] };

  if (want('charts')) {
    charts = await crawlCharts(date, apps);
    await crawlDetails(date, apps);
    await writeJSON('apps.json', apps);
  }
  const titles = await trendingTitles(apps);
  const extras = [];
  if (want('news')) extras.push(crawlNews(date).catch((e) => log('news lỗi', e.message)));
  if (want('steam')) extras.push(crawlSteam(date).catch((e) => log('steam lỗi', e.message)));
  if (want('china')) extras.push(crawlChina(date).catch((e) => log('china lỗi', e.message)));
  if (want('ads')) extras.push(crawlAds(date, titles).catch((e) => log('ads lỗi', e.message)));
  if (want('videos')) extras.push(crawlVideos(date, titles).catch((e) => log('videos lỗi', e.message)));
  await Promise.all(extras);

  const old = await readJSON('meta.json', {});
  const meta = {
    stores: STORES, countries: COUNTRIES.map(({ code, name }) => ({ code, name })),
    categories: CATEGORIES.map(({ key, name, gplay, ios }) => ({ key, name, gplay: !!gplay, ios: !!ios })),
    collections: COLLECTIONS.map(({ key, name }) => ({ key, name })),
    latest: want('charts') ? date : old.latest,
    lastRun: want('charts') ? { started, finished: new Date().toISOString(), ...charts, errors: charts.errors.slice(0, 20) } : old.lastRun,
    repo: process.env.GITHUB_REPOSITORY || old.repo || null,
    features: { ads: !!process.env.META_TOKEN || !!old.features?.ads, videos: !!process.env.YT_API_KEY || !!old.features?.videos },
  };
  await writeJSON('meta.json', meta);
  log(`Xong. Bảng OK ${charts.ok}, lỗi ${charts.failed}.`);
  if (want('charts') && charts.ok === 0) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
