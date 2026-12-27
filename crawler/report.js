// Báo cáo tổng hợp hằng ngày + chấm điểm cơ chế gameplay + đề xuất core gameplay để thử nghiệm.
// Chạy sau các phần khác (đọc lại dữ liệu đã crawl). Lưu data/reports/<ngày>.json và data/reports/index.json.
import { COUNTRIES, CATEGORIES, COLLECTIONS } from './config.js';
import { profileText, getProfile } from './profile.js';
import { readJSON, writeJSON, log, daysBetween } from './lib.js';
import { askAI, aiEnabled, aiName, aiError } from './ai.js';
import { MECHANICS, mechanicsOf, feasibility } from './mechanics.js';
import { buildBrief, briefMarkdown, BIG_PUBS, fitOf } from './brief.js';
import { buildGenreMarket } from './genremarket.js';

const STORE = { gplay: 'Google Play', ios: 'App Store' };
const CC = Object.fromEntries(COUNTRIES.map((c) => [c.code, c.name]));
const chartLabel = (ck) => { const [s, c, l] = ck.split('.'); return `${STORE[s]} · ${CATEGORIES.find((x) => x.key === c)?.name} · ${COLLECTIONS.find((x) => x.key === l)?.name}`; };
const PUZZLE_TO_MECH = { screw: 'screw', yarn: 'yarn', word: 'word', sort: 'goodsort', merge: 'merge', jam: 'jam', tile: 'tile', block: 'block', match3: 'match3', solitaire: 'solitaire', find: 'find', jigsaw: 'coloring', brain: 'brain', number: 'number', draw: 'draw' };
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function idxAtOrBefore(dates, target) { let j = -1; for (let k = dates.length - 1; k >= 0; k--) if (dates[k] <= target) { j = k; break; } return j; }

let AIM = {};
const mech = (key, title) => [...new Set([...mechanicsOf(title), ...(AIM[key] || [])])];

async function chartSignals(apps) {
  const per = Object.fromEntries(MECHANICS.map((m) => [m.key, { charted: new Map(), top100Now: new Set(), top100Cmp: new Set(), top100Week: new Set(), climbers: [], newTop50: 0, pubs: new Set(), bigPubs: new Set() }]));
  const multi = {};
  const info = {}; // key -> { best:{rank,ck,cc}, cats:Set, t100:boolean, t100w:boolean, us100:boolean }
  let latest = null, weekDate = null, prevDate = null, days = 0;
  for (const c of COUNTRIES) {
    const h = await readJSON(`history/${c.code}.json`, null);
    if (!h?.dates?.length) continue;
    const i = h.dates.length - 1, p = i - 1;
    latest = h.dates[i]; prevDate = p >= 0 ? h.dates[p] : null; days = Math.max(days, h.dates.length);
    const w = idxAtOrBefore(h.dates, new Date(Date.parse(latest) - 7 * 864e5).toISOString().slice(0, 10));
    weekDate = w >= 0 ? h.dates[w] : null;
    for (const [ck, chart] of Object.entries(h.charts)) {
      // bảng vừa thêm chưa có ngày trước / tuần trước: không tính "mới vào" hay ±7 ngày, tránh nhảy số giả
      const ranks = Object.values(chart);
      const hasPrev = p >= 0 && ranks.some((r) => r[p]), hasWeek = w >= 0 && ranks.some((r) => r[w]);
      for (const [k, arr] of Object.entries(chart)) {
        const a = apps[k]; if (!a || a.ng) continue;
        {
          const now0 = arr[i] || 0, wk0 = w >= 0 ? arr[w] || 0 : 0;
          const o = (info[k] ||= { best: null, cats: new Set(), t100: false, t100c: false, t100w: false, us100: false });
          const cat = ck.split('.')[1];
          if (now0) {
            if (cat && cat !== 'all') o.cats.add(cat);
            if (!o.best || now0 < o.best.rank) o.best = { rank: now0, ck, cc: c.code };
            if (now0 <= 100) { o.t100 = true; if (hasWeek) o.t100c = true; if (c.code === 'us') o.us100 = true; }
          }
          if (wk0 && wk0 <= 100) o.t100w = true;
        }
        const ms = (a._m ||= mech(k, a.t));
        if (!ms.length && !(c.code === 'us')) continue;
        const now = arr[i] || 0, prev = p >= 0 ? arr[p] || 0 : 0, week = w >= 0 ? arr[w] || 0 : 0;
        const isClimb = now && prev && prev - now >= 10, isNew = now && now <= 50 && hasPrev && !prev;
        if (c.code === 'us' && (isClimb || isNew)) (multi[k] ||= []).push({ ck, delta: isNew ? null : prev - now, now, prev });
        for (const mk of ms) {
          const s = per[mk];
          if (now) {
            const best = s.charted.get(k);
            if (!best || now < best.rank) s.charted.set(k, { key: k, rank: now, ck, cc: c.code });
            if (now <= 100) { s.top100Now.add(k); if (hasWeek) s.top100Cmp.add(k); }
            if (now <= 50 && a.d) { s.pubs.add(a.d.toLowerCase()); if (BIG_PUBS.test(a.d)) s.bigPubs.add(a.d); }
          }
          if (week && week <= 100) s.top100Week.add(k);
          if (isClimb) s.climbers.push({ key: k, title: a.t, delta: prev - now, from: prev, to: now, chart: chartLabel(ck), cc: c.code });
          if (isNew) s.newTop50++;
        }
      }
    }
  }
  return { per, multi, info, latest, prevDate, weekDate, days };
}

// use[i] = false: không lấy giá trị đó làm mốc 100% (cơ chế noPropose), để nhóm ngoài tầm không kéo thấp điểm các cơ chế khác
function norm(values, use) { const mx = Math.max(...values.filter((_, i) => use[i]), 0); return values.map((v) => (mx > 0 ? Math.min(1, v / mx) : 0)); }

async function aiNarrative(report) {
  if (!aiEnabled()) return null;
  const compact = {
    date: report.date, profile: profileText(),
    highlights: report.highlights.map((h) => h.text.replace(/<[^>]+>/g, '')),
    mechanics: report.mechanics.slice(0, 12).map((m) => ({ name: m.name, score: m.score, opportunity: m.opportunity, feasibility: m.feasibility, inCharts: m.inCharts, top100Change: m.top100Delta, climbers: m.climbers, newGames60d: m.newGames, hotNewGames: m.hotNewGames, cloneStudios: m.cloneDevs, china: m.china, activeAds: m.activeAds, bigPublishers: m.bigPubs, examples: m.examples.map((e) => e.text) })),
  };
  const prompt = `Bạn là chuyên gia phân tích thị trường game mobile. Dữ liệu JSON dưới đây là tín hiệu hôm nay từ bảng xếp hạng Google Play/App Store (5 nước), game mới phát hành, quảng cáo, Trung Quốc và Steam, đã gom theo cơ chế core gameplay.
Người đọc: ${profileText()}
Viết bằng tiếng Việt, ngắn gọn, dạng markdown với 3 phần:
## Nhận định hôm nay
3–5 gạch đầu dòng về xu hướng đáng chú ý, dẫn số liệu cụ thể từ dữ liệu.
## 3 concept nên prototype
Với mỗi concept: **tên**, core loop (1 câu), meta loop (1 câu), vì sao lúc này (dẫn số liệu), rủi ro, phạm vi prototype 2 tuần (3–4 gạch). Ưu tiên kết hợp cơ chế đang lên với điều khiển đơn giản, màn hình dọc.
## Theo dõi tiếp
2–3 điều nên xem lại ở các ngày tới.
Chỉ dùng số liệu có trong dữ liệu, không bịa số. Nếu dữ liệu lịch sử còn ít (vài ngày), nói rõ mức độ tin cậy.
DỮ LIỆU:
${JSON.stringify(compact)}`;
  try {
    const r = await askAI(prompt, { maxTokens: 3000 });
    return r ? { provider: r.provider, model: r.model, text: r.text } : null;
  } catch (e) {
    return { provider: aiName(), error: aiError(e) };
  }
}

export async function buildReport(date) {
  const apps = await readJSON('apps.json', {});
  const ng = await readJSON('newgames.json', { items: [], trends: [] });
  const ads = await readJSON('ads.json', { items: [] });
  const cn = await readJSON('china.json', { aggregate: [] });
  const steam = await readJSON('steam.json', { boards: {}, games: {} });
  const news = await readJSON('news.json', { items: [] });
  const pubs = await readJSON('publishers.json', { newApps: [] });
  AIM = await readJSON('ai-mechanics.json', {});

  const { per, multi, info, latest, prevDate, weekDate, days } = await chartSignals(apps);
  const steamIds = [...new Set(['topsellers', 'puzzle-top', 'puzzle-new', 'idler-top', 'idler-new', 'incremental-top', 'incremental-new', 'manage-top', 'manage-new'].flatMap((b) => steam.boards?.[b]?.ids || []))];
  const rows = MECHANICS.map((m) => {
    const s = per[m.key];
    const newG = ng.items.filter((x) => mech(x.key, x.title).includes(m.key));
    const hot = newG.filter((x) => x.momentum >= 75).sort((a, b) => b.momentum - a.momentum);
    const devs = new Set(newG.map((x) => (x.dev || '').toLowerCase())).size;
    const adItems = (ads.items || []).filter((x) => mech(`${x.store}:${x.appId}`, x.gameName || '').includes(m.key));
    const cnItems = (cn.aggregate || []).slice(0, 150).filter((g) => m.cn?.test(`${g.title} ${(g.tags || []).map((t) => t.zh).join(' ')}`) || PUZZLE_TO_MECH[g.puzzle] === m.key);
    // chặn ở 10 để cơ chế có bảng Steam riêng (vd Management) không lấn át các cơ chế khác
    const steamHits = Math.min(10, steamIds.filter((id) => { const g = steam.games?.[id]; return g?.tags?.length && (m.steam?.some((t) => g.tags.includes(t)) || m.en.test(`${g.name} ${g.tags.join(' ')}`)); }).length);
    const charted = [...s.charted.values()].sort((a, b) => a.rank - b.rank);
    const climbers = s.climbers.sort((a, b) => b.delta - a.delta);
    const examples = [];
    for (const c of climbers.slice(0, 2)) examples.push({ key: c.key, text: `${c.title} ▲${c.delta} (#${c.from}→#${c.to}, ${c.chart}, ${CC[c.cc]})` });
    for (const x of hot.slice(0, 2)) examples.push({ key: x.key, ng: true, text: `${x.title} – game mới ${x.age} ngày, ${x.store === 'gplay' ? `${(x.installsPerDay || 0).toLocaleString('vi-VN')} lượt cài/ngày` : `${x.ratingsPerDay} đánh giá/ngày`} (đà tăng ${x.momentum})` });
    if (!examples.length) for (const c of charted.slice(0, 2)) examples.push({ key: c.key, text: `${apps[c.key]?.t} đang #${c.rank} (${chartLabel(c.ck)}, ${CC[c.cc]})` });
    for (const g of cnItems.slice(0, 1)) examples.push({ text: `TQ: ${g.titleVi || g.title} (${g.title}) – hạng tổng hợp #${g.rank}` });
    return {
      key: m.key, name: m.name, hook: m.hook, twists: m.twists, monet: m.monet, feasibility: feasibility(m),
      build: m.build, control: m.control, portrait: m.portrait, meta: m.meta, art: m.art, threeD: m.threeD, noPropose: !!m.noPropose, re: m.en.source, reCn: m.cn?.source || null,
      inCharts: s.charted.size, top100: s.top100Now.size, top100Delta: weekDate && weekDate !== latest ? s.top100Cmp.size - s.top100Week.size : null,
      climbers: climbers.length, newTop50: s.newTop50, presence: charted.reduce((acc, c) => acc + (201 - c.rank) / 200, 0),
      newGames: newG.length, hotNewGames: hot.length, cloneDevs: devs, activeAds: adItems.filter((x) => x.active).length, newAds: adItems.filter((x) => x.isNew).length,
      china: cnItems.length, steam: steamHits, pubs: s.pubs.size, bigPubs: [...s.bigPubs].slice(0, 4), examples,
      topGames: charted.slice(0, 15).map((c) => ({ key: c.key, title: apps[c.key]?.t, rank: c.rank, chart: chartLabel(c.ck), cc: c.cc })),
    };
  });
  // chuẩn hoá & điểm
  const use = rows.map((r) => !r.noPropose);
  const N = (f) => norm(rows.map(f), use);
  const nClimb = N((r) => r.climbers), nDelta = N((r) => Math.max(0, r.top100Delta || 0)), nNew50 = N((r) => r.newTop50), nPres = N((r) => r.presence);
  // tỷ lệ game mới có đà tăng cao (cần ≥5 game) để nhóm nhỏ nhưng nóng không bị lấn át bởi nhóm rộng
  const nHotAbs = N((r) => r.hotNewGames), nHotRatio = N((r) => (r.newGames >= 5 ? r.hotNewGames / r.newGames : 0));
  const nHot = nHotAbs.map((v, i) => 0.5 * v + 0.5 * nHotRatio[i]);
  const nCn = N((r) => r.china), nAds = N((r) => r.activeAds + r.newAds), nSat = N((r) => r.cloneDevs), nSteam = N((r) => r.steam);
  rows.forEach((r, i) => {
    const growth = 0.5 * nClimb[i] + 0.3 * nDelta[i] + 0.2 * nNew50[i];
    r.parts = { growth: Math.round(growth * 100), chart: Math.round(nPres[i] * 100), newGames: Math.round(nHot[i] * 100), china: Math.round(nCn[i] * 100), ads: Math.round(nAds[i] * 100), saturation: Math.round(nSat[i] * 100), steam: Math.round(nSteam[i] * 100) };
    const raw = 0.3 * growth + 0.15 * nPres[i] + 0.25 * nHot[i] + 0.1 * nCn[i] + 0.1 * nAds[i] + 0.05 * nSteam[i];
    r.opportunity = Math.max(0, Math.min(100, Math.round(raw * 105 - 15 * nSat[i])));
    r.score = Math.round(0.65 * r.opportunity + 0.35 * r.feasibility);
  });
  rows.sort((a, b) => b.score - a.score);

  // đề xuất: top 5 có đủ bằng chứng
  const proposals = rows.filter((r) => !r.noPropose && (r.inCharts >= 2 || r.newGames >= 3)).slice(0, 5).map((r) => {
    const why = [];
    if (r.climbers) why.push(`${r.climbers} lượt tăng hạng ≥10 bậc so với hôm trước`);
    if (r.top100Delta) why.push(`${r.top100Delta > 0 ? '+' : ''}${r.top100Delta} game trong top 100 so với 7 ngày trước`);
    if (r.inCharts) why.push(`${r.inCharts} game đang trong bảng xếp hạng (5 nước)`);
    if (r.hotNewGames) why.push(`${r.hotNewGames}/${r.newGames} game mới (60 ngày) có đà tăng thuộc top 25%`);
    if (r.china) why.push(`${r.china} game cùng kiểu trong top 150 Trung Quốc (tín hiệu sớm)`);
    if (r.activeAds) why.push(`${r.activeAds} quảng cáo đang chạy (đối thủ đang chi UA)`);
    const risks = [];
    if (r.cloneDevs >= 10) risks.push(`Cạnh tranh cao: ${r.cloneDevs} studio ra game kiểu này trong 60 ngày`);
    else if (r.cloneDevs >= 4) risks.push(`Đang có ${r.cloneDevs} studio làm, cần điểm khác biệt rõ`);
    if (r.bigPubs.length) risks.push(`NPH lớn có mặt ở top 50: ${r.bigPubs.join(', ')}`);
    if (r.build >= 4) risks.push('Khối lượng nội dung/kỹ thuật lớn khi làm một mình');
    if (!r.climbers && !r.top100Delta) risks.push('Chưa thấy đà tăng rõ trên chart, chủ yếu dựa vào game mới/TQ');
    return {
      key: r.key, name: r.name, score: r.score, opportunity: r.opportunity, feasibility: r.feasibility, hook: r.hook, twists: r.twists, monet: r.monet, why, risks, examples: r.examples,
      prototype: [
        `Tuần 1: core loop "${r.name}" với 15–20 màn, điều khiển 1 ngón trên màn hình dọc`,
        `Tuần 2: thêm 1 twist (${r.twists[0]}) + meta tối giản (tiền tệ → mở khoá/trang trí), đo thời gian chơi mỗi phiên và số màn/phiên`,
        `Song song: làm 2–3 video creative 15 giây từ bản prototype để test CPI/CTR trước khi mở rộng`,
      ],
    };
  });

  // điểm nổi bật trong ngày
  const highlights = [];
  const multiTop = Object.entries(multi).filter(([, es]) => es.length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 3);
  if (multiTop.length) highlights.push({ text: `Mỹ – nổi bật trên nhiều bảng: ${multiTop.map(([k, es]) => `<a data-app="${esc(k)}">${esc(apps[k]?.t)}</a> (${es.length} bảng)`).join(', ')}.` });
  const growing = [...rows].filter((r) => r.parts.growth > 0).sort((a, b) => b.parts.growth - a.parts.growth).slice(0, 3);
  if (growing.length) highlights.push({ text: `Cơ chế đang lên mạnh nhất trên chart: ${growing.map((r) => `<b>${esc(r.name)}</b> (${r.climbers} lượt tăng hạng)`).join(', ')}.` });
  const bestNew = [...ng.items].filter((x) => x.age <= 30).sort((a, b) => b.momentum - a.momentum || (b.installsPerDay || 0) - (a.installsPerDay || 0))[0];
  if (bestNew) highlights.push({ text: `Game mới đáng chú ý: <a data-ng="${esc(bestNew.key)}">${esc(bestNew.title)}</a> (${esc(bestNew.dev)}, ${STORE[bestNew.store]}) – phát hành ${bestNew.age} ngày, ${bestNew.store === 'gplay' ? `${(bestNew.installsPerDay || 0).toLocaleString('vi-VN')} lượt cài/ngày` : `${bestNew.ratingsPerDay} đánh giá/ngày`}.` });
  if (ng.trends?.length) highlights.push({ text: `Đang bị clone nhiều: ${ng.trends.slice(0, 3).map((t) => `<b>${esc(t.name)}</b> (${t.devs} studio)`).join(', ')}.` });
  const cnNew = (cn.aggregate || []).filter((g) => g.prev == null && g.rank <= 60 && daysBetween(g.firstSeen || date, date) <= 1).slice(0, 3);
  if (cnNew.length) highlights.push({ text: `Trung Quốc – mới vào top 60: ${cnNew.map((g) => `${esc(g.titleVi || g.title)} (#${g.rank})`).join(', ')}.` });
  const sp = (steam.boards?.['puzzle-top']?.ids || []).find((id) => (steam.games?.[id]?.tags || []).includes('Puzzle') && !/EA Play|Game Pass|Ubisoft\+|subscription/i.test(steam.games[id].name));
  if (sp && steam.games?.[sp]) highlights.push({ text: `Steam – puzzle bán chạy nhất: ${esc(steam.games[sp].name)}${steam.games[sp].pct != null ? ` (${steam.games[sp].pct}% đánh giá tích cực)` : ''}.` });
  const adNew = {};
  for (const x of ads.items || []) if (x.isNew) adNew[x.gameName] = (adNew[x.gameName] || 0) + 1;
  const adTop = Object.entries(adNew).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (adTop.length) highlights.push({ text: `Tung nhiều quảng cáo mới (7 ngày): ${adTop.map(([g, n]) => `${esc(g)} (${n})`).join(', ')}.` });
  if (pubs.newApps?.length) highlights.push({ text: `NPH đang theo dõi vừa đưa lên store: ${pubs.newApps.slice(0, 3).map((x) => `<a data-ng="${esc(x.key)}">${esc(x.title)}</a> (${esc(x.seed)})`).join(', ')}.` });
  const nm = (news.items || []).filter((x) => x.games?.length && daysBetween(x.date, date) <= 1).slice(0, 2);
  if (nm.length) highlights.push({ text: `Tin nhắc game đang trong chart: ${nm.map((x) => `<a href="${esc(/^https?:/.test(x.link) ? x.link : '#')}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(' · ')}.` });

  const report = {
    date, chartDate: latest, prevDate, weekDate, generated: new Date().toISOString(), profile: profileText(),
    historyDays: Math.max(0, days - 1),
    highlights, proposals, mechanics: rows,
    weights: { growth: 0.3, chart: 0.15, newGames: 0.25, china: 0.1, ads: 0.1, steam: 0.05, saturation: -0.15, opportunityVsFeasibility: [0.65, 0.35] },
  };
  // fit.json: game nào "đúng hồ sơ" (casual/puzzle, cơ chế làm được một mình, không phải NPH lớn) để web lọc ở mọi tab
  const fitMap = {};
  for (const [k, a] of Object.entries(apps)) { if (a.ng) continue; const f = fitOf({ key: k, title: a.t, dev: a.d, genre: a.gn }, mech); if (f.fit) fitMap[k] = f.mechs; }
  for (const x of ng.items || []) { if (fitMap[x.key]) continue; const f = fitOf({ key: x.key, title: x.title, dev: x.dev, genre: x.genre }, mech); if (f.fit) fitMap[x.key] = f.mechs; }
  await writeJSON('fit.json', fitMap);
  // phân loại thống nhất 2 cấp (thể loại → cơ chế) cho mọi tab, thị trường theo thể loại, ma trận lai
  const gm = buildGenreMarket({ apps, ng, ads, cn, steam, info, mechOf: mech, fitMap });
  await writeJSON('tags.json', { defs: gm.defs, steam: gm.steamG, items: Object.fromEntries(Object.entries(gm.tags).map(([k, t]) => [k, t.s.length ? t : { g: t.g, m: t.m, f: t.f }])) });
  Object.assign(report, { genres: gm.genres, matrix: gm.matrix, crossovers: gm.crossovers });
  const profile = getProfile();
  try {
    report.brief = await buildBrief({ date, apps, ng, ads, rows, historyDays: report.historyDays, pins: profile.pins || [], mechOf: mech, reviews: await readJSON('reviews.json', {}), tags: gm.tags, info, crossovers: gm.crossovers });
  } catch (e) { log('  ✗ Bản tin hành động:', e.message); }
  report.ai = await aiNarrative(report);
  const mh = await readJSON('reports/mechanics-history.json', { dates: [], series: {} });
  if (!mh.dates.includes(date)) mh.dates.push(date);
  mh.dates.sort();
  const di = mh.dates.indexOf(date);
  for (const r of rows) {
    const s = (mh.series[r.key] ||= {});
    for (const f of ['top100', 'inCharts', 'climbers', 'newGames', 'hotNewGames', 'activeAds', 'china', 'score', 'opportunity']) {
      const arr = (s[f] ||= []);
      while (arr.length < mh.dates.length) arr.push(null);
      arr[di] = r[f];
    }
  }
  if (mh.dates.length > 120) { const cut = mh.dates.length - 120; mh.dates.splice(0, cut); for (const s of Object.values(mh.series)) for (const a of Object.values(s)) a.splice(0, cut); }
  await writeJSON('reports/mechanics-history.json', mh);
  // bản dễ đọc cho AI bất kỳ (Claude, ChatGPT...): link cố định reports/latest.md và reports/latest.json
  await writeJSON('reports/latest.json', report);
  const strip = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const L = [];
  L.push(`# Báo cáo thị trường game mobile – ${date}`, '', `Người đọc: ${profileText()}`, '', `Dữ liệu: bảng xếp hạng Google Play/App Store 5 nước (Mỹ, Việt Nam, Ấn Độ, Brazil, Anh), game mới 60 ngày, quảng cáo (Apple/Google/Meta), Trung Quốc, Steam. Lịch sử: ${report.historyDays + 1} ngày.`, '');
  if (report.brief) L.push(briefMarkdown(report.brief));
  L.push('## Điểm nổi bật', ...report.highlights.map((h) => `- ${strip(h.text)}`), '');
  L.push('## Top 5 core gameplay đề xuất (điểm = 65% cơ hội thị trường + 35% khả thi khi làm một mình)');
  report.proposals.forEach((p, i) => {
    L.push('', `### ${i + 1}. ${p.name} – ${p.score} điểm (cơ hội ${p.opportunity}, khả thi ${p.feasibility}, kiếm tiền: ${p.monet})`, p.hook);
    L.push(...p.why.map((w) => `- Vì sao: ${w}`), ...p.examples.map((e) => `- Ví dụ: ${e.text}`), ...p.risks.map((w) => `- Rủi ro: ${w}`), `- Hướng biến tấu: ${p.twists.join('; ')}`);
  });
  L.push('', '## Bảng tín hiệu theo cơ chế', '', '| Cơ chế | Điểm | Cơ hội | Khả thi | Game trong chart | Top100 ±7 ngày | Tăng hạng | Game mới (nóng) | Studio clone | TQ | QC đang chạy |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const m of rows) L.push(`| ${m.name} | ${m.score} | ${m.opportunity} | ${m.feasibility} | ${m.inCharts} | ${m.top100Delta ?? '–'} | ${m.climbers} | ${m.newGames} (${m.hotNewGames}) | ${m.cloneDevs} | ${m.china} | ${m.activeAds} |`);
  L.push('', '## Game tiêu biểu theo cơ chế (top 5 mỗi cơ chế)');
  for (const m of rows.slice(0, 12)) L.push(`- **${m.name}**: ${m.topGames.slice(0, 5).map((g) => `${g.title} #${g.rank} (${g.chart}, ${g.cc})`).join('; ') || 'không có'}`);
  if (report.ai?.text) L.push('', '## Nhận định AI (tự động)', report.ai.text);
  L.push('', '---', 'Dữ liệu chi tiết dạng JSON: reports/latest.json, newgames.json, ads.json, china.json, steam.json, news.json, reviews.json (cùng thư mục data/).');
  const fsMod = await import('node:fs/promises');
  const pathMod = await import('node:path');
  const { DATA_DIR } = await import('./lib.js');
  await fsMod.writeFile(pathMod.join(DATA_DIR, 'reports/latest.md'), L.join('\n'));
  await writeJSON(`reports/${date}.json`, report);
  const idx = await readJSON('reports/index.json', { dates: [] });
  idx.dates = [...new Set([date, ...idx.dates])].sort().reverse().slice(0, 120);
  await writeJSON('reports/index.json', idx);
  log(`  ✓ Báo cáo ${date}: ${proposals.length} đề xuất, ${highlights.length} điểm nổi bật${report.ai ? `, AI: ${report.ai.error ? 'lỗi' : report.ai.provider}` : ''}`);
}
