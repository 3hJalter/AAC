// Bản tin hành động hằng ngày: lọc đúng hồ sơ dev (game dọc, 1 ngón, 2 vòng lặp, làm một mình),
// chọn 3 game nên chơi thử, phân làn cơ chế (còn cửa / nóng nhưng đông / nên tránh),
// tình trạng cơ chế đang ghim. Phần thay đổi trong ngày, hướng của tuần và chấm lại gợi ý nằm ở insight.js.
// Dùng chung cho Telegram/email, reports/latest.md và trang Báo cáo.
import { profileText, getProfile } from './profile.js';
import { MECHANICS, feasibility } from './mechanics.js';
import { readJSON, writeJSON, daysBetween } from './lib.js';
import { GENRES } from './genres.js';

const OK_GENRE = /puzzle|casual|arcade|board|word|card|trivia|family|educat/i;
// "Đúng hồ sơ" xét KHẢ NĂNG LÀM (cơ chế, độ khó, NPH), không giới hạn thể loại: game lai puzzle × RPG/idle/chiến thuật vẫn được giữ.
// Chỉ loại các thể loại gần như chắc chắn ngoài tầm: đua xe, thể thao, casino, âm nhạc, bắn súng.
const BAD_GENRE = /racing|sports|casino|music|shooter/i;
export const BIG_PUBS = /playrix|dream games|\bking\b|peak games|\bpeak\b|moon active|scopely|supercell|zynga|playtika|tencent|netease|miniclip|rovio|level infinite|garena|funplus|mihoyo|hoyoverse|activision|electronic arts|ubisoft|lilith|krafton|century games|nexters|vng\b/i;
const BASE_HOT = 0.25; // "đang tăng mạnh" = top 25% đà tăng trong game mới → tỉ lệ trung bình 25%
const MECH = Object.fromEntries(MECHANICS.map((m) => [m.key, m]));

const fmtN = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} triệu` : n >= 1e3 ? `${Math.round(n / 1e3)} nghìn` : String(Math.round(n)));
const pct = (x) => `${Math.round(x * 100)}%`;
const STORE = { gplay: 'Google Play', ios: 'App Store' };

// Game có đúng hồ sơ dev không: không phải NPH lớn, thể loại casual/puzzle, khớp cơ chế làm được một mình
export function fitOf({ key, title, dev, genre }, mechOf) {
  const P = getProfile();
  const mechs = mechOf(key, title || '').filter((k) => MECH[k] && feasibility(MECH[k]) >= P.minFeasibility && MECH[k].build <= P.maxBuild && !P.hides.includes(k));
  const g = genre || '';
  const lifesim = mechOf(key, title || '').includes('lifesim'); // lái xe / đóng vai 3D: ngoài tầm làm một mình
  const devL = (dev || '').toLowerCase();
  const onlyJam = mechs.length === 1 && mechs[0] === 'jam';
  const fit = !!mechs.length && !lifesim && !BIG_PUBS.test(dev || '') && !P.excludeDevs.some((x) => devL.includes(x.toLowerCase()))
    && !(g && !OK_GENRE.test(g) && BAD_GENRE.test(g)) && !(onlyJam && /simulat|racing|driving/i.test(`${g} ${title}`))
    && !/casino|slots?\b|poker|bingo/i.test(`${title} ${g}`);
  return { fit, mechs };
}

export function laneOf(r) {
  const ratio = r.newGames >= 5 ? r.hotNewGames / r.newGames : null;
  const big = r.bigPubs.length;
  if (ratio != null && ratio >= 0.3 && r.cloneDevs <= 30 && big <= 1) return { lane: 'green', ratio };
  if ((big >= 2 && (ratio ?? 0) < 0.3) || (ratio != null && ratio < 0.12 && r.cloneDevs >= 15)) return { lane: 'red', ratio };
  if (r.hotNewGames >= 6 && big <= 1) return { lane: 'yellow', ratio };
  return { lane: null, ratio };
}

export async function buildBrief({ date, apps, ng, ads, rows, historyDays, pins = [], mechOf, reviews = {}, tags = {}, info = {}, crossovers = [] }) {
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
  const lanes = Object.fromEntries(rows.map((r) => [r.key, laneOf(r)]));
  const adCount = {};
  for (const x of ads.items || []) if (x.active) { const k = `${x.store}:${x.appId}`; adCount[k] = (adCount[k] || 0) + 1; }

  // 1) game mới đúng hồ sơ
  const fit = [];
  for (const x of ng.items || []) {
    const { fit: ok, mechs: ms } = fitOf({ key: x.key, title: x.title, dev: x.dev, genre: x.genre }, mechOf);
    if (!ok) continue;
    // cơ chế chính: ưu tiên cơ chế đang ghim, rồi làn xanh, vàng
    const rank = (k) => (pins.includes(k) ? 0 : lanes[k]?.lane === 'green' ? 1 : lanes[k]?.lane === 'yellow' ? 2 : lanes[k]?.lane === 'red' ? 4 : 3);
    const main = [...ms].sort((a, b) => rank(a) - rank(b))[0];
    fit.push({ ...x, mech: main, mechs: ms });
  }
  const laneBonus = { green: 15, yellow: 0, red: -25 };
  const scored = fit.filter((x) => x.momentum >= 80 && x.age <= 60)
    .map((x) => ({ x, s: x.momentum + (laneBonus[lanes[x.mech]?.lane] ?? 0) + (pins.includes(x.mech) ? 20 : 0) + (getProfile().likes.some((k) => x.mechs.includes(k)) ? 12 : 0) + (x.age <= 30 ? 5 : 0) }))
    .sort((a, b) => b.s - a.s);
  const picks = [];
  const usedMech = new Set();
  for (const { x } of scored) {
    if (usedMech.has(x.mech)) continue;
    usedMech.add(x.mech); picks.push(x);
    if (picks.length >= 3) break;
  }
  const examplesOf = (mk, n = 2) => fit.filter((x) => x.mechs.includes(mk)).sort((a, b) => b.momentum - a.momentum).slice(0, n).map((x) => x.title);

  const games = picks.map((x) => {
    const r = byKey[x.mech]; const m = MECH[x.mech];
    const speed = x.store === 'gplay' && x.installsPerDay ? `~${fmtN(x.installsPerDay)} lượt cài/ngày` : x.ratingsPerDay ? `${String(x.ratingsPerDay).replace('.', ',')} đánh giá/ngày` : null;
    const why = [`đà tăng thuộc top ${Math.max(1, 100 - x.momentum)}% game mới`];
    if (adCount[x.key]) why.push(`${adCount[x.key]} quảng cáo đang chạy → họ đang chi tiền mua người chơi`);
    if (apps[x.key]) why.push('đã lọt bảng xếp hạng');
    const rv = reviews.games?.[x.key];
    const pain = rv?.topics?.length && rv.nLow >= 5 ? `người chơi chê: ${rv.topics.slice(0, 2).map((t) => `${t.name.toLowerCase()} (${t.pct}% review 1–2★)`).join(', ')}` : null;
    return {
      key: x.key, title: x.title, dev: x.dev, store: x.store, storeName: STORE[x.store], url: x.url, age: x.age, speed,
      mech: x.mech, mechName: m.name, hook: m.hook, lane: lanes[x.mech]?.lane || null, studios: r?.cloneDevs ?? 0, ads: adCount[x.key] || 0, why, pain,
    };
  });

  // 2) phân làn cơ chế
  const laneRows = (lane) => rows.filter((r) => !r.noPropose && lanes[r.key].lane === lane);
  const green = laneRows('green').sort((a, b) => lanes[b.key].ratio - lanes[a.key].ratio).slice(0, 3).map((r) => ({
    key: r.key, name: r.name, examples: examplesOf(r.key),
    reason: `${r.hotNewGames}/${r.newGames} game mới đang tăng mạnh (gấp ${(lanes[r.key].ratio / BASE_HOT).toFixed(1).replace('.', ',')} lần mức chung), chỉ ${r.cloneDevs} studio làm, chưa có NPH lớn`,
  }));
  const yellow = laneRows('yellow').sort((a, b) => b.hotNewGames - a.hotNewGames).slice(0, 3).map((r) => ({
    key: r.key, name: r.name, examples: examplesOf(r.key),
    reason: `${r.hotNewGames} game mới tăng mạnh nhưng ${r.cloneDevs} studio đã nhảy vào trong 60 ngày → chỉ vào nếu có điểm khác biệt rõ`,
  }));
  const red = laneRows('red').sort((a, b) => b.bigPubs.length - a.bigPubs.length || b.cloneDevs - a.cloneDevs).slice(0, 3).map((r) => ({
    key: r.key, name: r.name, examples: [],
    reason: r.bigPubs.length >= 2
      ? `NPH lớn giữ top 50 (${r.bigPubs.slice(0, 2).join(', ')}), game mới khó bứt lên (${r.hotNewGames}/${r.newGames})`
      : `${r.cloneDevs} studio ra game nhưng chỉ ${r.hotNewGames}/${r.newGames} tăng mạnh (${pct(lanes[r.key].ratio)}) → đã bão hoà`,
  }));

  // 3) cơ chế đang ghim
  const pinned = pins.filter((k) => byKey[k]).map((k) => {
    const r = byKey[k]; const l = lanes[k];
    const lines = [`${r.inCharts} game trong bảng xếp hạng 5 nước (${r.top100} trong top 100)${r.top100Delta != null ? `, ${r.top100Delta >= 0 ? '+' : ''}${r.top100Delta} so với 7 ngày trước` : ''}`];
    lines.push(r.newGames ? `${r.newGames} game mới trong 60 ngày, ${r.hotNewGames} đang tăng mạnh, ${r.cloneDevs} studio` : 'Chưa thấy game mới cùng kiểu trong 60 ngày: ít người làm (tốt), nhưng cũng chưa có bằng chứng nhu cầu mới');
    if (r.topGames?.length) lines.push(`Đang có mặt: ${r.topGames.slice(0, 3).map((g) => `${g.title} #${g.rank} (${g.cc.toUpperCase()})`).join(', ')}`);
    if (r.activeAds) lines.push(`${r.activeAds} quảng cáo đang chạy cho game cùng kiểu`);
    const rm = (reviews.mechs || []).find((x) => x.key === k);
    if (rm?.topics?.length) lines.push(`Người chơi dòng game này hay chê: ${rm.topics.slice(0, 3).map((t) => `${t.name.toLowerCase()} (${t.pct}%)`).join(', ')} → cơ hội làm khác`);
    return { key: k, name: r.name, lane: l.lane, lines, topGames: (r.topGames || []).slice(0, 5).map((g) => g.title) };
  });

  const confidence = [];
  if (historyDays < 7) confidence.push(`Mới có ${historyDays + 1} ngày dữ liệu bảng xếp hạng nên chưa đo được game tăng/giảm hạng; tín hiệu hôm nay chủ yếu từ game mới phát hành. Đủ 8 ngày sẽ có so sánh tuần.`);
  confidence.push('Số game mới phụ thuộc từ khoá đang quét; "tăng mạnh" = đà tăng thuộc top 25% trong số game mới.');

  // 4) hướng lai: cơ chế đem sang thể loại khác (từ ma trận thể loại × cơ chế)
  const cross = crossovers.slice(0, 3).map((c) => ({ label: c.label, reason: c.reason, mech: c.mech, genre: c.genre, examples: c.examples.map((e) => e.title).filter(Boolean).slice(0, 2) }));

  // 5) 3 game chơi thử mỗi ngày: 1 game mới đang lên · 1 game dẫn đầu cơ chế bạn quan tâm · 1 game lai thể loại. Không lặp lại trong 14 ngày.
  const daily = await dailyPlay({ date, apps, tags, info, fit, picks, pins, crossovers, adCount, reviews, byKey, lanes });

  const brief = { date, profile: profileText(), daily, games, lanes: { green, yellow, red }, pinned, crossovers: cross, confidence };
  return brief;
}

const GN = Object.fromEntries(GENRES.map((g) => [g.key, g.name]));
const FOCUS = {
  new: 'Xem 3 phút đầu: game dạy chơi thế nào, lúc nào thấy "à, hay" (hook), bao lâu thì hiện quảng cáo đầu tiên.',
  leader: 'Xem meta loop: tiền kiếm từ màn chơi dùng vào đâu, điều gì kéo người chơi quay lại ngày mai, họ bán gì (gói, xoá quảng cáo, battle pass).',
  cross: 'Xem cách họ ghép 2 thể loại: phần nào là lõi puzzle, phần nào mượn từ thể loại kia, phần nào bạn mượn được cho game của mình.',
};
async function dailyPlay({ date, apps, tags, info, fit, picks, pins, crossovers, adCount, reviews, byKey, lanes }) {
  const hist = await readJSON('reports/daily-play.json', { days: {} });
  const recent = new Set(Object.entries(hist.days).filter(([d]) => d !== date && daysBetween(d, date) <= 14).flatMap(([, ks]) => ks));
  const used = new Set();
  const ok = (k) => k && !recent.has(k) && !used.has(k);
  const likes = getProfile().likes;
  const out = [];
  const mk = (slot, k, extra) => {
    const a = apps[k] || {}; const x = fit.find((y) => y.key === k) || {};
    const t = tags[k] || {};
    const rv = reviews.games?.[k];
    used.add(k);
    out.push({
      slot, key: k, title: a.t || x.title, dev: a.d || x.dev, store: k.split(':')[0], storeName: STORE[k.split(':')[0]], url: a.u || x.url,
      icon: a.li ? `data/${a.li}` : a.i || (x.li ? `data/${x.li}` : x.icon), genre: t.g ? GN[t.g] : null, mechs: (t.m || x.mechs || []).map((m) => MECH[m]?.name).filter(Boolean).slice(0, 2),
      pain: rv?.topics?.length && rv.nLow >= 5 ? `người chơi chê: ${rv.topics.slice(0, 2).map((q) => `${q.name.toLowerCase()} (${q.pct}%)`).join(', ')}` : null,
      ads: adCount[k] || 0, focus: FOCUS[slot], ...extra,
    });
  };
  // ô 1: game mới đang lên, đúng hồ sơ
  // cơ chế đã gợi ý trong 4 ngày qua: ưu tiên cơ chế khác để không lặp một kiểu game
  const lastSeen = {};
  for (const [d, ks] of Object.entries(hist.days)) if (d !== date) for (const k of ks) for (const m of tags[k]?.m || []) if (!lastSeen[m] || lastSeen[m] < d) lastSeen[m] = d;
  const stale = (m) => !lastSeen[m] || daysBetween(lastSeen[m], date) > 4;
  const n1 = picks.find((x) => ok(x.key) && stale(x.mech)) || fit.filter((x) => x.momentum >= 85 && x.age <= 60 && ok(x.key) && stale(x.mech) && lanes[x.mech]?.lane !== 'red').sort((a, b) => b.momentum - a.momentum)[0] || picks.find((x) => ok(x.key)) || fit.filter((x) => x.momentum >= 80 && x.age <= 60).sort((a, b) => b.momentum - a.momentum).find((x) => ok(x.key));
  if (n1) mk('new', n1.key, { label: 'Game mới đang lên', reason: `ra mắt ${n1.age} ngày, đà tăng thuộc top ${Math.max(1, 100 - n1.momentum)}% game mới · ${MECH[n1.mech]?.name || ''}` });
  // ô 2: game dẫn đầu (hạng cao nhất) của cơ chế đang ghim / thích / làn xanh
  const focusMechs = [...pins, ...likes, ...Object.entries(lanes).filter(([k, l]) => l.lane && l.lane !== 'red' && !MECH[k].noPropose).map(([k]) => k).sort((a, b) => (lastSeen[a] || '').localeCompare(lastSeen[b] || ''))];
  for (const m of focusMechs) {
    const lead = Object.entries(tags).filter(([k, t]) => info[k]?.best && t.m.includes(m) && ok(k) && !BIG_PUBS.test(apps[k]?.d || '')).sort((a, b) => info[a[0]].best.rank - info[b[0]].best.rank)[0];
    if (lead) { const b = info[lead[0]].best; mk('leader', lead[0], { label: pins.includes(m) ? 'Dẫn đầu cơ chế bạn ghim' : likes.includes(m) ? 'Dẫn đầu cơ chế bạn thích' : 'Dẫn đầu cơ chế đáng xem', reason: `${MECH[m].name}: đang #${b.rank} (${b.cc.toUpperCase()})${byKey[m] ? `, ${byKey[m].inCharts} game cùng cơ chế trong bảng` : ''}` }); break; }
  }
  // ô 3: game lai thể loại (từ ma trận); không có thì lấy game mới đúng hồ sơ thuộc thể loại khác
  for (const c of [...crossovers].sort((a, b) => stale(b.mech) - stale(a.mech))) {
    const e = c.examples.find((y) => ok(y.key) && (y.fit || !BIG_PUBS.test(apps[y.key]?.d || '')) && tags[y.key]?.g !== 'casino');
    if (e) { mk('cross', e.key, { label: 'Game lai thể loại', reason: `${c.label}: ${c.reason}` }); break; }
  }
  if (out.length < 3) {
    const g0 = new Set(out.map((o) => tags[o.key]?.g));
    const alt = fit.filter((x) => x.momentum >= 75 && ok(x.key) && !g0.has(tags[x.key]?.g)).sort((a, b) => b.momentum - a.momentum)[0]
      || fit.filter((x) => x.momentum >= 75 && ok(x.key)).sort((a, b) => b.momentum - a.momentum)[0];
    if (alt) mk(out.some((o) => o.slot === 'cross') ? 'new' : 'cross', alt.key, { label: 'Thêm một hướng khác', reason: `${MECH[alt.mech]?.name || ''}, ra mắt ${alt.age} ngày, đà tăng top ${Math.max(1, 100 - alt.momentum)}%` });
  }
  hist.days[date] = out.map((o) => o.key);
  for (const d of Object.keys(hist.days)) if (daysBetween(d, date) > 60) delete hist.days[d];
  await writeJSON('reports/daily-play.json', hist);
  return out.slice(0, 3);
}

// ---------- định dạng ----------
const escH = (x) => String(x ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

const upShare = (h) => `${h.up}/${h.n} (${Math.round((100 * h.up) / h.n)}%)`;
export const scoreLine = (sc) => { const h = sc?.h7; return h ? `Sau 7 ngày, ${upShare(h)} game đã gợi ý vẫn tăng nhanh như trước hoặc hơn${h.base != null ? `; mức chung của game mới đúng hồ sơ là ${h.base}%` : ''}.` : null; };

export function reportTelegram(r, site) {
  const b = r.brief, L = [`<b>Chart Tracker – ${r.date.split('-').reverse().join('/')}</b>`];
  L.push('', '<b>Hôm nay có gì thay đổi</b>');
  if (r.changes?.length) for (const c of r.changes) L.push(`• <b>${escH(c.title)}</b>: ${escH(c.text)}`);
  else L.push('Không có thay đổi đáng kể.');
  if (r.focus?.directions?.length && r.focus.date === r.date) {
    L.push('', '<b>Hướng của tuần này</b>');
    for (const d of r.focus.directions) {
      L.push(`• <b>${escH(d.name)}</b>: ${escH(d.facts.join('; '))}`);
      if (d.gap) L.push(`   Chỗ trống: ${escH(d.gap)}`);
      if (d.experiment) L.push(`   Thử nhanh: ${escH(d.experiment.build)}`);
      if (d.against) L.push(`   Lý do không nên làm: ${escH(d.against)}`);
    }
  }
  if (b?.daily?.length) {
    L.push('', '<b>Chơi thử hôm nay</b>');
    b.daily.forEach((g, i) => { L.push(`${i + 1}. ${g.url ? `<a href="${escH(g.url)}">${escH(g.title)}</a>` : escH(g.title)} – ${escH(g.reason)}`, `   ${escH(g.focus)}`); });
  }
  const sl = scoreLine(r.scorecard); if (sl) L.push('', `<i>${escH(sl)}</i>`);
  if (site) L.push('', `<a href="${site}#/home">Mở báo cáo đầy đủ</a>`);
  return L.join('\n');
}

export function reportMarkdown(r) {
  const b = r.brief, L = ['## Hôm nay có gì thay đổi', ...(r.changes?.length ? r.changes.map((c) => `- **${c.title}**: ${c.text}`) : ['Không có thay đổi đáng kể so với các ngày trước.']), ''];
  for (const d of r.focus?.directions || []) {
    L.push(`## Hướng của tuần (${r.focus.week}): ${d.name}`, ...d.facts.map((f) => `- ${f}`));
    for (const g of d.refs) L.push(`- Tham chiếu: **${g.title}** – ${g.dev || ''} (${g.storeName}), ${g.note}. ${g.read ? `Core: ${g.read.core} Meta: ${g.read.meta} Khác biệt: ${g.read.different} Bị chê: ${g.read.complaint}${g.read.quote ? ` ("${g.read.quote}")` : ''}` : g.excerpt} ${g.url || ''}`);
    if (d.common) L.push(`- Cả nhóm giống nhau: ${d.common}`);
    if (d.gap) L.push(`- Chỗ trống: ${d.gap}`);
    if (d.concept) L.push(`- Concept "${d.concept.name}": ${d.concept.core} Meta: ${d.concept.meta} Khác: ${d.concept.different}`);
    if (d.experiment) L.push(`- Thử nhanh: ${d.experiment.build} Đo: ${d.experiment.measure} Dừng khi: ${d.experiment.stop}`);
    if (d.against) L.push(`- Lý do không nên làm: ${d.against}`);
    L.push('');
  }
  if (b?.daily?.length) L.push('## Chơi thử hôm nay', ...b.daily.map((g, i) => `${i + 1}. **${g.title}** – ${g.dev || ''} (${g.storeName}). ${g.reason}. ${g.about || ''} Khi chơi: ${g.focus} ${g.url || ''}`), '');
  const sl = scoreLine(r.scorecard); if (sl) L.push(`> ${sl}`, '');
  if (b) for (const [k, t] of [['green', 'Cơ chế còn cửa'], ['yellow', 'Nóng nhưng đông'], ['red', 'Nên tránh']]) if (b.lanes[k].length) L.push(`### ${t}`, ...b.lanes[k].map((x) => `- **${x.name}**: ${x.reason}${x.examples.length ? ` (vd: ${x.examples.join(', ')})` : ''}`), '');
  return L.join('\n');
}
