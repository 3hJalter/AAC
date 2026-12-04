// Bản tin hành động hằng ngày: lọc đúng hồ sơ dev (game dọc, 1 ngón, 2 vòng lặp, làm một mình),
// chọn 3 game nên chơi thử, phân làn cơ chế (còn cửa / nóng nhưng đông / nên tránh),
// tình trạng cơ chế đang ghim, concept AI có dẫn chứng, và việc cần làm hôm nay.
// Dùng chung cho Telegram/email, reports/latest.md và trang Báo cáo.
import { profileText, getProfile } from './profile.js';
import { askJSON, aiEnabled, aiError } from './ai.js';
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
  const devL = (dev || '').toLowerCase();
  const onlyJam = mechs.length === 1 && mechs[0] === 'jam';
  const fit = !!mechs.length && !BIG_PUBS.test(dev || '') && !P.excludeDevs.some((x) => devL.includes(x.toLowerCase()))
    && !(g && !OK_GENRE.test(g) && BAD_GENRE.test(g)) && !(onlyJam && /simulat|racing|driving/i.test(`${g} ${title}`))
    // game mô phỏng 3D kiểu "life simulator / driving / open world" chỉ khớp idle: không phải idle tycoon thật
    && !(/simulat/i.test(g) && !OK_GENRE.test(g) && mechs.every((m) => m === 'idle' || m === 'jam') && !/idle|tycoon|clicker|merge/i.test(title || ''))
    && !/casino|slots?\b|poker|bingo/i.test(`${title} ${g}`);
  return { fit, mechs };
}

function laneOf(r) {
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
  const laneRows = (lane) => rows.filter((r) => lanes[r.key].lane === lane);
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

  const brief = { date, profile: profileText(), daily, games, lanes: { green, yellow, red }, pinned, crossovers: cross, confidence, concepts: [], conceptSource: null, todo: [] };
  await addConcepts(brief, fit);
  brief.todo = todo(brief);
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
  const n1 = picks.find((x) => ok(x.key)) || fit.filter((x) => x.momentum >= 80 && x.age <= 60).sort((a, b) => b.momentum - a.momentum).find((x) => ok(x.key));
  if (n1) mk('new', n1.key, { label: 'Game mới đang lên', reason: `ra mắt ${n1.age} ngày, đà tăng thuộc top ${Math.max(1, 100 - n1.momentum)}% game mới · ${MECH[n1.mech]?.name || ''}` });
  // ô 2: game dẫn đầu (hạng cao nhất) của cơ chế đang ghim / thích / làn xanh
  const focusMechs = [...pins, ...likes, ...Object.entries(lanes).filter(([, l]) => l.lane === 'green').map(([k]) => k)];
  for (const m of focusMechs) {
    const lead = Object.entries(tags).filter(([k, t]) => info[k]?.best && t.m.includes(m) && ok(k) && !BIG_PUBS.test(apps[k]?.d || '')).sort((a, b) => info[a[0]].best.rank - info[b[0]].best.rank)[0];
    if (lead) { const b = info[lead[0]].best; mk('leader', lead[0], { label: pins.includes(m) ? 'Dẫn đầu cơ chế bạn ghim' : likes.includes(m) ? 'Dẫn đầu cơ chế bạn thích' : 'Dẫn đầu cơ chế còn cửa', reason: `${MECH[m].name}: đang #${b.rank} (${b.cc.toUpperCase()})${byKey[m] ? `, ${byKey[m].inCharts} game cùng cơ chế trong bảng` : ''}` }); break; }
  }
  // ô 3: game lai thể loại (từ ma trận); không có thì lấy game mới đúng hồ sơ thuộc thể loại khác
  for (const c of crossovers) {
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

async function addConcepts(brief, fit) {
  const allowed = [...new Set([...brief.daily.map((g) => g.title), ...brief.crossovers.flatMap((c) => c.examples), ...brief.games.map((g) => g.title), ...['green', 'yellow'].flatMap((l) => brief.lanes[l].flatMap((x) => x.examples)), ...brief.pinned.flatMap((p) => p.topGames)])];
  if (aiEnabled() && (brief.games.length || brief.pinned.length)) {
    const data = {
      games: brief.games.map((g) => ({ title: g.title, mechanic: g.mechName, hook: g.hook, age: g.age, speed: g.speed, ads: g.ads, studiosSameMechanic: g.studios, playerComplaints: g.pain })),
      openLanes: brief.lanes.green.map((x) => ({ mechanic: x.name, reason: x.reason, examples: x.examples })),
      crowdedLanes: brief.lanes.yellow.map((x) => ({ mechanic: x.name, reason: x.reason, examples: x.examples })),
      avoid: brief.lanes.red.map((x) => x.name),
      crossovers: brief.crossovers.map((c) => ({ hybrid: c.label, evidence: c.reason, examples: c.examples })),
      pinned: brief.pinned.map((p) => ({ mechanic: p.name, hook: MECH[p.key]?.hook, twists: MECH[p.key]?.twists, signals: p.lines })),
    };
    const prompt = `Bạn là game designer giàu kinh nghiệm về game mobile casual/hybrid-casual.
Người đọc: ${profileText()}
Dữ liệu thị trường hôm nay (đã lọc đúng hồ sơ người đọc) ở dạng JSON bên dưới.
Hãy đề xuất ĐÚNG 2 concept game để prototype:
- Concept 1: dựa trên cơ chế đang ghim (pinned) nếu có, mượn một điểm hấp dẫn cụ thể từ một game trong "games" hoặc "openLanes".
- Concept 2: dựa trên một hướng lai trong "crossovers" (cơ chế puzzle đem sang thể loại khác) hoặc game mạnh nhất trong "games"/"openLanes", thêm một biến tấu để khác biệt.
Nếu có "playerComplaints" hoặc lời chê trong "signals", hãy dùng nó làm điểm khác biệt (ví dụ người chơi ghét quảng cáo ép buộc → thiết kế quảng cáo tự nguyện).
Ràng buộc: màn hình dọc, điều khiển 1 ngón, có 2 vòng lặp (core + meta), một người làm được bản chơi thử trong 2 tuần. Không chọn cơ chế trong "avoid".
Mỗi trường viết tiếng Việt, tối đa 25 từ, cụ thể (người chơi làm gì, nhận gì), không chung chung.
"ref" phải là tên một game có trong dữ liệu, chép y nguyên. Không bịa số liệu; "why" chỉ dùng số có trong dữ liệu.
Trả về JSON đúng dạng:
{"concepts":[{"name":"","core":"","meta":"","ref":"","why":"","risk":"","test":"chỉ số cần đo khi test (vd: % người chơi qua màn 10, thời gian phiên)"}]}
DỮ LIỆU:
${JSON.stringify(data)}`;
    try {
      const r = await askJSON(prompt, { maxTokens: 1500 });
      const cs = (r?.data?.concepts || []).filter((c) => c && c.name && c.core).slice(0, 2).map((c) => {
        const ref = allowed.find((t) => t && c.ref && (t.toLowerCase() === String(c.ref).toLowerCase() || t.toLowerCase().includes(String(c.ref).toLowerCase()) || String(c.ref).toLowerCase().includes(t.toLowerCase())));
        return { name: String(c.name), core: String(c.core || ''), meta: String(c.meta || ''), ref: ref || null, why: String(c.why || ''), risk: String(c.risk || ''), test: String(c.test || '') };
      });
      if (cs.length) { brief.concepts = cs; brief.conceptSource = `AI (${r.provider})`; return; }
    } catch (e) { brief.conceptError = aiError(e); }
  }
  // không có AI: concept từ cơ chế đang ghim + concept từ game mạnh nhất
  const cs = [];
  const p = brief.pinned[0] && MECH[brief.pinned[0].key];
  if (p) cs.push({ name: `${p.name}: ${p.twists[0]}`, core: p.hook, meta: p.twists[1] || p.twists[0], ref: brief.pinned[0].topGames[0] || null,
    why: brief.pinned[0].lines[0], risk: p.build >= 4 ? 'Khối lượng nội dung lớn khi làm một mình' : 'Cần thử xem điều khiển 1 ngón có đủ chiều sâu không', test: '% người chơi qua màn 10 và độ dài phiên chơi đầu tiên' });
  const g = brief.games.find((x) => x.mech !== p?.key);
  const m = g && MECH[g.mech];
  if (m) cs.push({ name: `${m.name} + ${m.twists[0]}`, core: m.hook, meta: m.twists[1] || m.twists[0], ref: g.title,
    why: g.why[0], risk: g.lane === 'yellow' ? `${g.studios} studio đang làm cùng kiểu, cần khác biệt rõ` : 'Chưa rõ giữ chân lâu dài', test: 'Tỉ lệ quay lại ngày 1 và số màn mỗi phiên' });
  if (cs.length) { brief.concepts = cs; brief.conceptSource = 'tự động (chưa bật AI)'; }
}

function todo(b) {
  const t = [];
  if (b.daily.length) t.push(`Chơi ${b.daily.length} game gợi ý hôm nay, mỗi game 10–15 phút, ghi lại theo câu hỏi kèm theo từng game (lưu vào Sổ ý tưởng nếu thấy hay).`);
  const withAds = [...b.daily, ...b.games].find((x) => x.ads >= 3);
  if (withAds) t.push(`Xem quảng cáo của ${withAds.title} (tab Quảng cáo trên web): họ bán cảm giác gì trong 3 giây đầu?`);
  const c = b.concepts[0];
  if (c) t.push(`Phác concept "${c.name}" trên giấy (1 màn chơi + 1 nâng cấp meta) rồi quyết định có prototype tuần này không.`);
  return t;
}

// ---------- định dạng ----------
const LANE_ICON = { green: '🟢', yellow: '🟡', red: '🔴' };
const LANE_TEXT = { green: 'còn cửa', yellow: 'nóng nhưng đông', red: 'nên tránh' };
const escH = (x) => String(x ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export function briefTelegram(b, site) {
  const L = [];
  L.push(`<b>Chart Tracker – ${b.date.split('-').reverse().join('/')}</b>`, '<i>Lọc cho: game dọc, 1 ngón, 2 vòng lặp, làm một mình</i>');
  if (b.daily?.length) {
    L.push('', '<b>🎯 3 game chơi thử hôm nay</b>');
    b.daily.forEach((g, i) => {
      L.push(`${i + 1}. <b>${escH(g.label)}</b>: ${g.url ? `<a href="${escH(g.url)}">${escH(g.title)}</a>` : escH(g.title)} – ${escH(g.dev || '')} (${g.storeName})`);
      L.push(`   ${escH(g.reason)}`);
      if (g.pain) L.push(`   ⚠️ ${escH(g.pain)}`);
      L.push(`   👉 ${escH(g.focus)}`);
    });
  }
  if (b.games.length) L.push('', `<b>📈 Game mới tăng mạnh:</b> ${b.games.map((g) => `${escH(g.title)} (${LANE_ICON[g.lane] || '⚪'} ${escH(g.mechName.split(' (')[0])})`).join(', ')}`);
  if (b.crossovers?.length) {
    L.push('', '<b>🧬 Hướng lai thể loại đáng chú ý</b>');
    for (const c of b.crossovers) L.push(`• <b>${escH(c.label)}</b>: ${escH(c.reason)}${c.examples.length ? ` (vd: ${escH(c.examples.join(', '))})` : ''}`);
  }
  const lanePart = (key, title) => {
    const xs = b.lanes[key]; if (!xs.length) return;
    L.push('', `<b>${LANE_ICON[key]} ${title}</b>`);
    for (const x of xs) L.push(`• <b>${escH(x.name)}</b>: ${escH(x.reason)}${x.examples.length ? ` (vd: ${escH(x.examples.join(', '))})` : ''}`);
  };
  lanePart('green', 'Cơ chế còn cửa');
  lanePart('yellow', 'Nóng nhưng đông');
  lanePart('red', 'Nên tránh');
  for (const p of b.pinned) {
    L.push('', `<b>📌 Cơ chế bạn ghim: ${escH(p.name)}</b>${p.lane ? ` ${LANE_ICON[p.lane]} ${LANE_TEXT[p.lane]}` : ''}`);
    for (const l of p.lines) L.push(`• ${escH(l)}`);
  }
  b.concepts.forEach((c, i) => {
    L.push('', `<b>💡 Concept${b.concepts.length > 1 ? ` ${i + 1}` : ''} để prototype: ${escH(c.name)}</b>`);
    L.push(`• Core: ${escH(c.core)}`, `• Meta: ${escH(c.meta)}`);
    if (c.ref) L.push(`• Tham chiếu: ${escH(c.ref)}`);
    if (c.why) L.push(`• Vì sao lúc này: ${escH(c.why)}`);
    if (c.risk) L.push(`• Rủi ro: ${escH(c.risk)}`);
    if (c.test) L.push(`• Đo khi test: ${escH(c.test)}`);
  });
  if (b.todo.length) { L.push('', '<b>✅ Việc hôm nay</b>'); b.todo.forEach((t, i) => L.push(`${i + 1}. ${escH(t)}`)); }
  L.push('', `<i>⚠️ ${escH(b.confidence.join(' '))}</i>`);
  if (site) L.push(`<a href="${site}#/report">Mở báo cáo đầy đủ</a>`);
  return L.join('\n');
}

export function briefMarkdown(b) {
  const L = ['## Bản tin hành động (đã lọc theo hồ sơ dev)', ''];
  if (b.daily?.length) {
    L.push('### 3 game chơi thử hôm nay');
    b.daily.forEach((g, i) => L.push(`${i + 1}. **${g.label}: ${g.title}** – ${g.dev || ''} (${g.storeName}). ${g.reason}.${g.pain ? ` Lưu ý: ${g.pain}.` : ''} Khi chơi: ${g.focus} ${g.url || ''}`));
    L.push('');
  }
  if (b.crossovers?.length) L.push('### Hướng lai thể loại đáng chú ý', ...b.crossovers.map((c) => `- **${c.label}**: ${c.reason}${c.examples.length ? ` (vd: ${c.examples.join(', ')})` : ''}`), '');
  if (b.games.length) {
    L.push('### Game mới tăng mạnh (đúng hồ sơ)');
    b.games.forEach((g, i) => L.push(`${i + 1}. **${g.title}** – ${g.dev} (${g.storeName}) – ${g.mechName} [${LANE_TEXT[g.lane] || 'chưa phân làn'}], ra mắt ${g.age} ngày${g.speed ? `, ${g.speed}` : ''}. Vì sao: ${g.why.join('; ')}.${g.pain ? ` Lưu ý: ${g.pain}.` : ''} ${g.url}`));
    L.push('');
  }
  for (const [k, t] of [['green', 'Cơ chế còn cửa'], ['yellow', 'Nóng nhưng đông'], ['red', 'Nên tránh']]) {
    if (!b.lanes[k].length) continue;
    L.push(`### ${t}`, ...b.lanes[k].map((x) => `- **${x.name}**: ${x.reason}${x.examples.length ? ` (vd: ${x.examples.join(', ')})` : ''}`), '');
  }
  for (const p of b.pinned) L.push(`### Cơ chế đang ghim: ${p.name}${p.lane ? ` (${LANE_TEXT[p.lane]})` : ''}`, ...p.lines.map((l) => `- ${l}`), '');
  b.concepts.forEach((c, i) => L.push(`### Concept ${i + 1}: ${c.name}`, `- Core: ${c.core}`, `- Meta: ${c.meta}`, ...(c.ref ? [`- Tham chiếu: ${c.ref}`] : []), `- Vì sao: ${c.why}`, `- Rủi ro: ${c.risk}`, `- Đo khi test: ${c.test}`, ''));
  if (b.todo.length) L.push('### Việc hôm nay', ...b.todo.map((t, i) => `${i + 1}. ${t}`), '');
  L.push(`> ${b.confidence.join(' ')}`, '');
  return L.join('\n');
}
