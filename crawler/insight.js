// Phần "đáng đọc" của báo cáo: (1) hôm nay có gì THAY ĐỔI, (2) 1–2 hướng đi theo TUẦN dựa trên trang store, ảnh chụp và
// review của game tham chiếu, (3) chấm lại các gợi ý cũ sau 7 và 14 ngày để biết gợi ý đúng hay sai.
import gplay from 'google-play-scraper';
import { COUNTRIES, FOCUS_GROUPS } from './config.js';
import { readJSON, writeJSON, log, daysBetween, fetchJSON } from './lib.js';
import { askJSON, aiEnabled, aiError } from './ai.js';
import { profileText, getProfile } from './profile.js';
import { fitOf } from './brief.js';
import { recentSpeed } from './newgames.js';
import { fetchReviews, reviewStats } from './reviews.js';

const STORE = { gplay: 'Google Play', ios: 'App Store' };
const CC = Object.fromEntries(COUNTRIES.map((c) => [c.code, c.name]));
const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const fmtN = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} triệu` : n >= 1e3 ? `${Math.round(n / 1e3)} nghìn` : String(Math.round(n * 10) / 10).replace('.', ','));
const speedText = (x) => { const v = recentSpeed(x); return v ? `${fmtN(v)} ${x.store === 'gplay' ? 'lượt cài' : 'đánh giá'}/ngày` : null; };

/* ---------------- 1. Hôm nay có gì thay đổi ---------------- */
// Những gì các báo cáo trước đã nêu, để không lặp lại cùng một tin
async function alreadyTold(date) {
  const idx = await readJSON('reports/index.json', { dates: [] });
  const told = new Map(); // id -> ngày nêu gần nhất
  for (const d of idx.dates.filter((x) => x < date && daysBetween(x, date) <= 14)) {
    const r = await readJSON(`reports/${d}.json`, null);
    const ids = [...(r?.changes || []).map((c) => c.id), ...(r?.changes ? [] : (r?.brief?.games || []).map((g) => `game:${g.key}`))];
    for (const id of ids) if (!told.has(id) || told.get(id) < d) told.set(id, d);
  }
  return told;
}

export async function dailyChanges({ date, apps, ng, cn, pubs, rows, info, fitMap }) {
  const told = await alreadyTold(date);
  const fresh = (id, days = 14) => !told.has(id) || daysBetween(told.get(id), date) > days;
  const nameOf = Object.fromEntries(rows.map((r) => [r.key, r.name]));
  const out = [];
  const push = (list, max) => out.push(...list.sort((a, b) => b.w - a.w).slice(0, max));

  // game đúng hồ sơ vừa vào top 50 (7 ngày trước chưa có trong top 100 bảng nào)
  push(Object.entries(info).filter(([k, o]) => fitMap[k] && o.t100c && !o.t100w && o.bestc?.rank <= 50 && fresh(`game:${k}`)).map(([k, o]) => ({
    id: `game:${k}`, kind: 'chart', key: k, w: 100 - o.bestc.rank, title: apps[k].t,
    text: `Vào #${o.bestc.rank} ở ${CC[o.bestc.cc]} (${o.bestc.label}); tuần trước chưa có trong top 100.`, mech: nameOf[fitMap[k][0]] || null,
  })), 2);
  // game mới đúng hồ sơ đang tăng TỐC (nhanh hơn trung bình từ lúc ra mắt), không chỉ là đang lớn
  const taken = new Set(out.map((x) => x.key));
  const steady = (x) => x.store === 'gplay' || x.rc; // App Store: chỉ tin mức tăng khi biết chuỗi số lấy từ cùng một nước
  const life = (x) => (x.store === 'gplay' ? x.installsPerDay : x.ratingsPerDay) || 0;
  push(ng.items.filter((x) => fitMap[x.key] && x.momentum >= 80 && x.gainDays >= 3 && steady(x) && life(x) > 0 && recentSpeed(x) / life(x) >= 1.3 && fresh(`game:${x.key}`) && !taken.has(x.key)).map((x) => ({
    id: `game:${x.key}`, kind: 'new', key: x.key, ng: true, w: x.momentum + Math.min(20, 5 * (recentSpeed(x) / life(x))), title: x.title,
    text: `Ra mắt ${x.age} ngày, đang tăng tốc: ${speedText(x)}, gấp ${(recentSpeed(x) / life(x)).toFixed(1).replace('.', ',')} lần trung bình từ lúc ra mắt.`, mech: nameOf[fitMap[x.key][0]] || null,
  })), 2);
  // cơ chế nở ra / co lại rõ rệt trong top 100
  push(rows.filter((r) => !r.noPropose && r.top100Delta != null && Math.abs(r.top100Delta) >= Math.max(6, 0.12 * (r.top100 - r.top100Delta))).map((r) => ({ r, id: `mech:${r.key}:${r.top100Delta > 0 ? 'up' : 'down'}` }))
    .filter((x) => fresh(x.id, 7)).map(({ r, id }) => ({
      id, kind: 'mech', mechKey: r.key, dir: r.top100Delta > 0 ? 'up' : 'down', w: Math.abs(r.top100Delta), title: r.name,
      text: `${r.top100Delta > 0 ? 'Thêm' : 'Bớt'} ${Math.abs(r.top100Delta)} game trong top 100 so với 7 ngày trước (hiện có ${r.top100}).`,
    })), 2);
  // nhà phát hành đang theo dõi vừa ra game đúng hồ sơ
  push((pubs.newApps || []).filter((x) => fitMap[x.key] && daysBetween(x.firstSeen || date, date) <= 1 && fresh(`game:${x.key}`)).map((x) => ({
    id: `game:${x.key}`, kind: 'pub', key: x.key, ng: true, w: 50, title: x.title, text: `${x.seed || x.dev} vừa đưa lên ${STORE[x.store] || 'store'}.`, mech: nameOf[fitMap[x.key][0]] || null,
  })), 1);
  // Trung Quốc: game puzzle / casual / mô phỏng mới vào top 60
  push((cn.aggregate || []).filter((g) => g.prev == null && g.rank <= 60 && daysBetween(g.firstSeen || date, date) <= 1 && (g.puzzle || (g.genres || []).some((x) => /puzzle|casual|sim|idle|tycoon/.test(x))) && fresh(`cn:${g.title}`)).map((g) => ({
    id: `cn:${g.title}`, kind: 'cn', w: 60 - g.rank, title: g.titleVi || g.title, url: g.url, text: `Mới vào #${g.rank} bảng tổng hợp Trung Quốc (${g.title}).`,
  })), 1);
  return out.map(({ w, ...x }) => x);
}

/* ---------------- 2. Hồ sơ một game từ trang store + review ---------------- */
export async function dossier(key, base = {}, rvGames = {}) {
  const [store, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  const d = { key, store, storeName: STORE[store], title: base.title, dev: base.dev, icon: base.icon, url: base.url, desc: '', shots: [], iap: null, ads: null, review: null };
  try {
    if (store === 'gplay') {
      const a = await gplay.app({ appId: id, country: 'us', lang: 'en' });
      Object.assign(d, { title: a.title || d.title, desc: a.description || a.summary || '', shots: (a.screenshots || []).slice(0, 4), iap: a.offersIAP ? a.IAPRange || 'có' : 'không', ads: !!a.adSupported });
    } else {
      const a = (await fetchJSON(`https://itunes.apple.com/lookup?id=${id}&country=us`)).results?.[0];
      if (a) Object.assign(d, { title: a.trackName || d.title, desc: a.description || '', shots: (a.screenshotUrls || []).slice(0, 4) });
    }
  } catch (e) { d.error = String(e.message).slice(0, 120); }
  d.desc = d.desc.replace(/\s+/g, ' ').trim();
  try {
    const known = rvGames[key];
    const r = known?.topics ? known : reviewStats(await fetchReviews(key));
    if (r?.count) d.review = { count: r.count, avg: r.avg, topics: r.topics, low: r.low, high: r.high };
  } catch { /* chưa có review */ }
  return d;
}

async function shotImages(ds, perGame = 2) {
  const out = [];
  for (const d of ds) for (const [i, u] of d.shots.slice(0, perGame).entries()) {
    try {
      const url = /play-lh\.googleusercontent\.com/.test(u) && !/=/.test(u) ? `${u}=w400` : u;
      const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { accept: 'image/jpeg,image/png' } });
      const mime = (res.headers.get('content-type') || '').split(';')[0];
      if (!res.ok || !/^image\/(jpeg|png|webp)$/.test(mime)) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1.5e6) out.push({ mime, data: buf.toString('base64'), label: `Ảnh ${i + 1} của "${d.title}"` });
    } catch { /* bỏ ảnh lỗi */ }
  }
  return out;
}
const forAI = (d, n) => ({ key: d.key, title: d.title, dev: d.dev, store: d.storeName, description: d.desc.slice(0, n), inAppPurchases: d.iap, showsAds: d.ads,
  reviews: d.review ? { avg: d.review.avg, count: d.review.count, complaintTopics: (d.review.topics || []).map((t) => `${t.name} ${t.pct}%`), lowSamples: (d.review.low || []).map((x) => x.t), highSamples: (d.review.high || []).map((x) => x.t) } : null });
const S = (v, n = 260) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const list = (v, n) => [].concat(v ?? []).map((x) => S(x)).filter(Boolean).slice(0, n);

/* ---------------- 3. Hướng của tuần ---------------- */
export const weekStart = (date) => addDays(date, -((new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7)); // thứ Hai

export function pickDirections(rows, past, date, overused = new Set()) {
  const P = getProfile();
  const recent = new Set([...overused, ...past.filter((w) => w.week < weekStart(date) && daysBetween(w.week, weekStart(date)) <= 28).flatMap((w) => w.directions.map((d) => d.mech))]);
  const score = (r) => 40 * Math.min(1, r.hotNewGames / Math.max(5, r.newGames) / 0.5) + 0.25 * r.parts.growth + 0.1 * r.parts.china + 20 * (1 - r.parts.saturation / 100)
    + (P.pins.includes(r.key) ? 25 : 0) + (P.likes.includes(r.key) ? 15 : 0);
  const usable = rows.filter((r) => !r.noPropose && r.lane !== 'red' && !P.hides.includes(r.key) && r.build <= P.maxBuild && r.newGames >= 10 && r.hotNewGames >= 3); // ít hơn 10 game mới thì tỉ lệ tăng mạnh chưa nói lên điều gì
  const out = [];
  for (const [group, mechs] of Object.entries(FOCUS_GROUPS)) {
    const c = usable.filter((r) => mechs.includes(r.key));
    // không lặp lại hướng đã nêu trong 4 tuần, trừ khi nhóm không còn cơ chế nào khác
    const best = [...(c.some((r) => !recent.has(r.key)) ? c.filter((r) => !recent.has(r.key)) : c)].sort((a, b) => score(b) - score(a))[0];
    if (best) out.push({ group, row: best });
  }
  return out;
}

async function buildDirection({ row, group }, { ng, apps, info, fitMap, rvGames }) {
  const hot = ng.items.filter((x) => fitMap[x.key]?.includes(row.key) && x.momentum >= 75).sort((a, b) => ((b.ratings || 0) >= 30) - ((a.ratings || 0) >= 30) || b.momentum - a.momentum || recentSpeed(b) - recentSpeed(a));
  // ưu tiên game đã có từ 30 đánh giá: ít hơn thì AI không có lời người chơi để đọc
  const refs = [], devs = new Set();
  const add = (k, title, dev, icon, url, note) => { const dk = (dev || '').toLowerCase(); if (refs.length < 3 && !devs.has(dk)) { devs.add(dk); refs.push({ key: k, title, dev, icon, url, note }); } };
  for (const x of hot) if (refs.length < 2) add(x.key, x.title, x.dev, x.li ? `data/${x.li}` : x.icon, x.url, `ra mắt ${x.age} ngày, ${speedText(x) || 'chưa đo được tốc độ'}`);
  for (const g of row.topGames) if (fitMap[g.key]) add(g.key, g.title, apps[g.key]?.d, apps[g.key]?.li ? `data/${apps[g.key].li}` : apps[g.key]?.i, apps[g.key]?.u, `đang #${g.rank} (${g.chart}, ${CC[g.cc]})`);
  const ds = [];
  for (const r of refs) ds.push({ ...(await dossier(r.key, r, rvGames)), note: r.note });
  const dir = {
    group, mech: row.key, name: row.name, hook: row.hook, lane: row.lane,
    facts: [`${row.hotNewGames}/${row.newGames} game mới đang tăng mạnh (mức chung là 1/4)`, `${row.cloneDevs} studio ra game kiểu này trong 60 ngày`,
      row.top100Delta != null ? `${row.top100} game trong top 100, ${row.top100Delta ? `${row.top100Delta > 0 ? 'thêm' : 'bớt'} ${Math.abs(row.top100Delta)}` : 'không đổi'} so với 7 ngày trước` : `${row.top100} game trong top 100`],
    base: { top100: row.top100, hot: row.hotNewGames, studios: row.cloneDevs },
    refs: ds.map((d) => ({ key: d.key, title: d.title, dev: d.dev, storeName: d.storeName, icon: d.icon, url: d.url, note: d.note, shots: d.shots.slice(0, 3), iap: d.iap, ads: d.ads,
      excerpt: d.desc.slice(0, 220), rating: d.review ? { avg: d.review.avg, count: d.review.count } : null, topics: (d.review?.topics || []).slice(0, 3).map((t) => ({ name: t.name, pct: t.pct })) })),
  };
  if (!aiEnabled() || !ds.some((d) => d.desc)) return dir;
  const images = await shotImages(ds);
  const prompt = `Bạn là game designer mobile, đang mổ xẻ các game tham chiếu để giúp người đọc quyết định có nên thử hướng "${row.name}" hay không.
Người đọc: ${profileText()}
Bằng chứng gồm: mô tả store, ${images.length ? 'ảnh chụp màn hình (kèm theo), ' : ''}và review thật. CHỈ kết luận từ bằng chứng này. Điều gì không thấy thì ghi "chưa rõ", không đoán. Lời chê lấy từ game có dưới 10 review thì không dùng làm khoảng trống thị trường.
Tín hiệu thị trường: ${dir.facts.join('; ')}.
Viết tiếng Việt, cụ thể tới mức người chưa chơi hình dung được thao tác. Cấm câu chung chung như "gameplay gây nghiện", "tạo điểm khác biệt", "tối ưu trải nghiệm".
Trả về JSON:
{"games":[{"key":"chép y nguyên","core":"người chơi làm gì trong 10 giây, thắng/thua thế nào","meta":"tiền/tiến trình dùng vào đâu","money":"kiếm tiền ở điểm nào","different":"điểm game này làm khác hai game kia","complaint":"người chơi chê gì","quote":"trích NGUYÊN VĂN một câu ngắn trong review làm bằng chứng, hoặc rỗng"}],
"common":"cả nhóm đang giống nhau ở điểm nào","gap":"chỗ trống cụ thể, suy ra từ lời chê hoặc điều cả nhóm chưa làm",
"concept":{"name":"","core":"","meta":"","different":"khác game tham chiếu nào, ở điểm nào"},
"experiment":{"build":"bản thử nhỏ nhất làm trong tối đa 5 ngày","measure":"đo gì ngay trong buổi chơi thử với 5 đến 20 người; KHÔNG dùng tỉ lệ quay lại ngày sau vì bản thử quá nhỏ","stop":"kết quả nào thì bỏ hướng này"},
"against":"lý do mạnh nhất để KHÔNG làm hướng này"}
GAME THAM CHIẾU:
${JSON.stringify(ds.map((d) => forAI(d, 1800)))}`;
  try {
    const r = await askJSON(prompt, { maxTokens: 4000, images });
    const x = r?.data; if (!x || typeof x !== 'object') throw new Error('AI trả về sai định dạng');
    const squash = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    for (const g of [].concat(x.games || [])) {
      const ref = dir.refs.find((q) => q.key === g?.key || q.title === g?.title); if (!ref) continue;
      const src = ds.find((q) => q.key === ref.key);
      const said = squash([...(src.review?.low || []), ...(src.review?.high || [])].map((q) => q.t).join(' '));
      const quote = S(g.quote, 160);
      ref.read = { core: S(g.core), meta: S(g.meta), money: S(g.money), different: S(g.different), complaint: S(g.complaint), quote: squash(quote).length > 8 && said.includes(squash(quote)) ? quote : '' }; // chỉ giữ câu trích có thật
    }
    dir.common = S(x.common, 400); dir.gap = S(x.gap, 400); dir.against = S(x.against, 400);
    if (x.concept?.core) dir.concept = { name: S(x.concept.name, 80), core: S(x.concept.core, 400), meta: S(x.concept.meta, 400), different: S(x.concept.different, 400) };
    if (x.experiment?.build) dir.experiment = { build: S(x.experiment.build, 400), measure: S(x.experiment.measure, 300), stop: S(x.experiment.stop, 300) };
    dir.ai = { provider: r.provider, model: r.model, images: images.length };
  } catch (e) { dir.aiError = aiError(e); }
  return dir;
}

// Tuần đầu tiên chưa có lịch sử hướng tuần: coi cơ chế đứng đầu gợi ý ≥ 5 trong 14 báo cáo trước là đã nêu rồi
async function overusedMechs(date) {
  const idx = await readJSON('reports/index.json', { dates: [] });
  const n = {};
  for (const d of idx.dates.filter((x) => x < date).slice(0, 14)) { const m = (await readJSON(`reports/${d}.json`, null))?.brief?.games?.[0]?.mech; if (m) n[m] = (n[m] || 0) + 1; }
  return new Set(Object.keys(n).filter((m) => n[m] >= 5));
}

export async function weeklyFocus({ date, rows, ...ctx }) {
  const store = await readJSON('reports/focus.json', { weeks: [] });
  const week = weekStart(date);
  let cur = store.weeks.find((w) => w.week === week);
  // làm một lần mỗi tuần; chỉ làm lại hướng mà lần trước AI lỗi, hoặc có game tham chiếu nay biết là xếp nhầm cơ chế
  const keep = (d) => d.ai && d.refs.every((r) => ctx.mechOf(r.key, r.title).includes(d.mech));
  if (!cur || (aiEnabled() && !cur.directions.every(keep))) {
    const old = cur;
    const picks = old ? old.directions.filter((d) => rows.some((r) => r.key === d.mech)).map((d) => ({ group: d.group, row: rows.find((r) => r.key === d.mech), keep: keep(d) ? d : null })) : pickDirections(rows, store.weeks, date, store.weeks.length ? undefined : await overusedMechs(date));
    const directions = [];
    for (const p of picks) directions.push(p.keep || await buildDirection(p, ctx));
    cur = { week, date: old?.date || date, directions };
    store.weeks = [cur, ...store.weeks.filter((w) => w.week !== week)].sort((a, b) => b.week.localeCompare(a.week)).slice(0, 26);
    await writeJSON('reports/focus.json', store);
  }
  return cur;
}

// Câu hỏi riêng cho từng game chơi thử, thay cho câu mẫu giống nhau mỗi ngày
export async function specificQuestions(daily, rvGames) {
  if (!aiEnabled() || !daily?.length) return;
  const ds = [];
  for (const g of daily) ds.push(await dossier(g.key, g, rvGames));
  const have = ds.filter((d) => d.desc);
  if (!have.length) return;
  try {
    const r = await askJSON(`Người đọc: ${profileText()}
Hôm nay họ sẽ chơi thử các game dưới đây, mỗi game khoảng 10 phút, để học cách thiết kế. Với mỗi game, dựa vào mô tả store và review:
- "about": 1 câu tả người chơi làm gì (thao tác cụ thể).
- "look": đúng 2 câu hỏi CHỈ đúng với game này, trả lời được sau 10 phút chơi, có nhắc tới một chi tiết có trong mô tả hoặc review. Cấm câu hỏi dùng được cho mọi game (vd "hook là gì", "bao lâu thì có quảng cáo").
Viết tiếng Việt, mỗi ý dưới 30 từ. Trả về JSON: [{"key":"chép y nguyên","about":"","look":["",""]}]
GAME:
${JSON.stringify(have.map((d) => forAI(d, 1200)))}`, { maxTokens: 1500 });
    for (const x of [].concat(r?.data || [])) {
      const g = daily.find((q) => q.key === x?.key); if (!g) continue;
      const look = list(x.look, 2);
      if (look.length) { g.look = look; g.focus = look.join(' '); }
      if (S(x.about)) g.about = S(x.about);
    }
  } catch (e) { log('  ✗ Câu hỏi chơi thử:', aiError(e)); }
}

/* ---------------- 4. Chấm lại gợi ý cũ ---------------- */
// So tốc độ (lượt cài hoặc đánh giá mỗi ngày) SAU khi gợi ý với TRƯỚC khi gợi ý.
export function paceChange(st, field, rel, date, days) {
  const s = (st || []).filter((x) => x[field] != null);
  const at = s.filter((x) => x[0] <= date).at(-1);
  if (!at || daysBetween(at[0], date) > 2) return null;
  const later = s.filter((x) => x[0] >= addDays(date, days - 2) && x[0] <= addDays(date, days + 2)).at(-1);
  if (!later) return null;
  const prev = s.find((x) => x[0] >= addDays(date, -7) && daysBetween(x[0], at[0]) >= 3);
  const before = prev ? (at[field] - prev[field]) / daysBetween(prev[0], at[0]) : rel && daysBetween(rel, at[0]) > 0 ? at[field] / daysBetween(rel, at[0]) : null;
  if (!before || before <= 0) return null;
  return (later[field] - at[field]) / daysBetween(at[0], later[0]) / before;
}
const verdictOf = (ratio) => (ratio == null ? null : ratio >= 1 ? 'up' : ratio >= 0.5 ? 'slow' : 'down');

export async function scorecard({ date, apps, fitMap }) {
  const play = await readJSON('reports/daily-play.json', { days: {} });
  const focus = await readJSON('reports/focus.json', { weeks: [] });
  const cache = await readJSON('newgames-cache.json', {});
  const picks = [];
  for (const [d, keys] of Object.entries(play.days)) for (const k of keys) picks.push({ date: d, key: k, from: 'Chơi thử' });
  for (const w of focus.weeks) for (const x of w.directions) for (const r of x.refs) picks.push({ date: w.date, key: r.key, from: `Hướng tuần: ${x.name}` });
  const data = (k) => { const a = apps[k], c = cache[k]; const st = (a?.st?.length || 0) >= (c?.st?.length || 0) ? a?.st : c?.st; if (k.startsWith('ios:') && !(st === a?.st ? a?.scc : c?.rc)) return { t: a?.t || c?.t }; // số App Store cũ trộn nhiều nước
    return { t: a?.t || c?.t, st, rel: a?.rel || c?.rel, f: k.startsWith('gplay:') ? 1 : 2 }; };
  const pace = (k, d, n) => { const x = data(k); return paceChange(x.st, x.f, x.rel, d, n); };
  const items = picks.filter((p) => p.date < date && daysBetween(p.date, date) <= 30 && data(p.key).t).map((p) => {
    const r7 = daysBetween(p.date, date) >= 7 ? pace(p.key, p.date, 7) : null, r14 = daysBetween(p.date, date) >= 14 ? pace(p.key, p.date, 14) : null;
    return { ...p, title: data(p.key).t, r7: r7 == null ? null : Math.round(r7 * 100) / 100, r14: r14 == null ? null : Math.round(r14 * 100) / 100, v7: verdictOf(r7), v14: verdictOf(r14) };
  }).sort((a, b) => b.date.localeCompare(a.date));
  // mốc so sánh: mọi game mới đúng hồ sơ ở cùng những ngày đó. Gợi ý chỉ có ích khi tốt hơn mốc này.
  const pool = Object.keys(cache).filter((k) => fitMap[k] && cache[k].st);
  const sum = (n) => {
    const v = `v${n}`; const done = items.filter((x) => x[v]);
    if (!done.length) return null;
    let up = 0, all = 0;
    for (const d of new Set(done.map((x) => x.date))) for (const k of pool) { const r = pace(k, d, n); if (r != null) { all++; if (r >= 1) up++; } }
    return { n: done.length, up: done.filter((x) => x[v] === 'up').length, slow: done.filter((x) => x[v] === 'slow').length, down: done.filter((x) => x[v] === 'down').length, base: all ? Math.round((100 * up) / all) : null, baseN: all };
  };
  return { items: items.slice(0, 60), h7: sum(7), h14: sum(14) };
}
