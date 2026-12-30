// Điểm vào: node crawler/run.js [phần,phần...]   (chạy mỗi ngày bằng GitHub Actions)
// Các phần: charts, newgames, publishers, news, ads, playables, china, steam, videos, reviews, playerreviews, aimech, icons, report, notify
import { COUNTRIES, STORES, CATEGORIES, COLLECTIONS, NEW_GAME_DAYS } from './config.js';
import { today, readJSON, writeJSON, log, daysBetween, chartIndex } from './lib.js';
import { crawlCharts } from './charts.js';
import { crawlDetails } from './details.js';
import { crawlNews, crawlVideos } from './extras.js';
import { crawlNewGames } from './newgames.js';
import { crawlPublishers } from './publishers.js';
import { crawlAds } from './ads.js';
import { crawlPlayables } from './playables.js';
import { crawlChina } from './china.js';
import { crawlSteam } from './steam.js';
import { buildReport } from './report.js';
import { classifyMechanics } from './aimech.js';
import { crawlReviews } from './reviews.js';
import { crawlPlayerReviews } from './playerreviews.js';
import { cacheIcons } from './icons.js';
import { playableExtras } from './plthumbs.js';
import { buildHealth } from './health.js';
import { sendNotifications } from './notify.js';
import fs from 'node:fs/promises';
import { loadProfile } from './profile.js';

const only = (process.argv[2] || '').split(',').filter(Boolean);
const want = (k) => !only.length || only.includes(k);

// Game đang lên ở Mỹ (dùng để tìm video)
async function trendingTitles(apps) {
  const h = await readJSON('history/us.json', null);
  if (!h || !h.dates.length) return [];
  const n = h.dates.length;
  const score = {};
  for (const [ck, chart] of Object.entries(h.charts)) {
    if (!ck.endsWith('.free')) continue;
    for (const [k, r] of Object.entries(chart)) {
      const now = r[n - 1] || 0, prev = r[n - 2] || 0;
      if (!now) continue;
      score[k] = Math.max(score[k] || 0, prev ? prev - now : 201 - now);
    }
  }
  for (const [k, a] of Object.entries(apps)) if (a.rel && daysBetween(a.rel, h.dates[n - 1]) <= NEW_GAME_DAYS && score[k] != null) score[k] += 50;
  const seen = new Set();
  return Object.entries(score).sort((a, b) => b[1] - a[1])
    .map(([k]) => ({ key: k, title: apps[k]?.t, dev: apps[k]?.d, icon: apps[k]?.i }))
    .filter((t) => t.title && !apps[t.key]?.ng && !seen.has(t.title) && seen.add(t.title));
}

async function step(name, fn) {
  const t = Date.now();
  try { await fn(); log(`[${name}] xong sau ${Math.round((Date.now() - t) / 1000)}s`); return null; } catch (e) { log(`[${name}] LỖI: ${e.stack || e.message}`); return `${name}: ${e.message}`; }
}

async function main() {
  const date = today();
  await loadProfile();
  const started = new Date().toISOString();
  log('Ngày crawl:', date, only.length ? `(chỉ: ${only.join(', ')})` : '');
  const apps = await readJSON('apps.json', {});
  let charts = { ok: 0, failed: 0, errors: [] };
  const errors = [];

  if (want('charts')) {
    charts = await crawlCharts(date, apps);
    await crawlDetails(date, apps);
    await writeJSON('apps.json', apps);
  }
  const chart = await chartIndex(apps);
  const titles = await trendingTitles(apps);

  // các phần độc lập chạy song song theo nhóm để tiết kiệm thời gian
  const group1 = [];
  if (want('newgames')) group1.push(step('newgames', () => crawlNewGames(date, apps, chart)));
  if (want('publishers')) group1.push(step('publishers', () => crawlPublishers(date, apps, chart)));
  if (want('china')) group1.push(step('china', () => crawlChina(date)));
  if (want('steam')) group1.push(step('steam', () => crawlSteam(date)));
  errors.push(...(await Promise.all(group1)));
  const group2 = [];
  if (want('news')) group2.push(step('news', () => crawlNews(date, apps, chart)));
  if (want('ads')) group2.push(step('ads', () => crawlAds(date, apps, chart)));
  if (want('playables')) group2.push(step('playables', () => crawlPlayables(date, apps, chart)));
  if (want('videos')) group2.push(step('videos', () => crawlVideos(date, titles)));
  errors.push(...(await Promise.all(group2)));
  const group3 = [];
  if (want('reviews')) group3.push(step('reviews', () => crawlReviews(date, apps, chart)));
  if (want('aimech')) group3.push(step('aimech', () => classifyMechanics(apps, chart)));
  if (want('playables')) group3.push(step('playable-extras', () => playableExtras()));
  errors.push(...(await Promise.all(group3)));
  if (want('icons')) errors.push(await step('icons', () => cacheIcons()));
  // chép cấu hình cần cho giao diện
  for (const f of ['watchlist', 'profile', 'publishers']) {
    try { await writeJSON(`config-${f}.json`, JSON.parse(await fs.readFile(`config/${f}.json`, 'utf8'))); } catch { /* không có */ }
  }
  if (want('playerreviews')) errors.push(await step('playerreviews', () => crawlPlayerReviews(date, apps, chart)));
  if (want('report')) errors.push(await step('report', () => buildReport(date)));

  const old = await readJSON('meta.json', {});
  const meta = {
    stores: STORES, countries: COUNTRIES.map(({ code, name }) => ({ code, name })),
    categories: CATEGORIES.map(({ key, name, gplay, ios }) => ({ key, name, gplay: !!gplay, ios: !!ios })),
    collections: COLLECTIONS.map(({ key, name }) => ({ key, name })),
    latest: want('charts') ? date : old.latest,
    lastRun: want('charts') ? { started, finished: new Date().toISOString(), ...charts, errors: charts.errors.slice(0, 20) } : old.lastRun,
    sectionErrors: errors.filter(Boolean),
    repo: process.env.GITHUB_REPOSITORY || old.repo || null,
    features: { meta: !!process.env.META_TOKEN || !!old.features?.meta, videos: !!process.env.YT_API_KEY || !!old.features?.videos, ai: !!(process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY), telegram: !!process.env.TELEGRAM_BOT_TOKEN, email: !!process.env.SMTP_HOST },
  };
  await writeJSON('meta.json', meta);
  await step('health', () => buildHealth(date));
  if (want('notify')) await step('notify', () => sendNotifications(date));
  log(`Xong. Bảng OK ${charts.ok}, lỗi ${charts.failed}. Phần lỗi: ${meta.sectionErrors.length}`);
  if (want('charts') && charts.ok === 0) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
