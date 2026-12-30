// Đánh giá người chơi: lấy review mới của game đang theo dõi / đang lên / game mới nóng,
// thống kê sao, trích mẫu, và (nếu có key AI) tóm tắt người chơi thích gì / chê gì bằng tiếng Việt.
import fs from 'node:fs/promises';
import gplay from 'google-play-scraper';
import { fetchJSON, readJSON, writeJSON, log, daysBetween, sleep } from './lib.js';
import { askJSON, aiEnabled, aiError } from './ai.js';
import { profileText, getProfile } from './profile.js';
import { MECHANICS, mechResolver } from './mechanics.js';
import { fitOf } from './brief.js';

// Nhóm lời phàn nàn / lời khen (nhận diện theo từ khoá, tiếng Anh + một ít tiếng Việt/Bồ/Tây Ban Nha)
export const TOPICS = [
  ['ads', 'Quảng cáo quá nhiều', /\bads?\b|advert|commercial|anúncio|propaganda|anuncio|quảng cáo/i],
  ['hard', 'Quá khó / kẹt màn', /too hard|difficult|impossible|stuck|can'?t (pass|beat)|unfair|rigged|difícil/i],
  ['boring', 'Nhàm / quá dễ / lặp lại', /boring|too easy|repetitive|same levels?|gets old|monoton|chán/i],
  ['pay', 'Ép trả tiền / đắt', /pay to win|p2w|expensive|money grab|cash grab|purchase|in-app|spend|paywall|caro|dinheiro/i],
  ['lives', 'Năng lượng / mạng / phải chờ', /lives|energy|wait(ing)? (time|for)|refill|hearts?\b/i],
  ['bugs', 'Lỗi / giật / văng game', /bug|crash|lag|freez|glitch|not loading|won'?t (load|open)|black screen|travando|lỗi|giật/i],
  ['content', 'Hết màn / thiếu nội dung', /more levels|run out|finished all|no more levels|need (an )?update|out of levels/i],
  ['controls', 'Điều khiển khó', /control|hard to (tap|touch|drag|see)|too small|accidentally|misclick|sensitiv/i],
  ['progress', 'Mất tiến trình / lưu', /lost (my )?progress|save|reset|start over|account/i],
  ['fake', 'Quảng cáo khác game thật', /fake|misleading|not like the ad|nothing like|ad (is|was) different|bait/i],
];
const LIKE = [
  ['relax', 'Thư giãn / giải trí', /relax|chill|calm|satisf|stress|asmr|zen/i],
  ['brain', 'Thử thách trí não', /brain|challeng|think|logic|smart|puzzle/i],
  ['art', 'Đẹp / dễ thương', /beautiful|cute|graphics|art|design|colou?rful|pretty/i],
  ['easy', 'Dễ chơi', /easy to (play|learn)|simple|addict/i],
];
const topicShare = (rv, list) => {
  const n = rv.length || 1;
  return list.map(([k, name, re]) => ({ k, name, n: rv.filter((x) => re.test(x.t)).length })).filter((x) => x.n).map((x) => ({ ...x, pct: Math.round((x.n / n) * 100) })).sort((a, b) => b.n - a.n);
};

const MAX_GAMES = 15, REFRESH_DAYS = 3;

async function loadWatch() { try { return JSON.parse(await fs.readFile('config/watchlist.json', 'utf8')); } catch { return []; } }
async function loadPins() { try { return JSON.parse(await fs.readFile('config/profile.json', 'utf8')).pins || []; } catch { return []; } }
const MN = Object.fromEntries(MECHANICS.map((m) => [m.key, m.name]));

// mã cửa hàng App Store theo nước (gồm cả nước quét game mới)
const IOS_STOREFRONT = { us: '143441-1', vn: '143471-2', in: '143467-2', br: '143503-2', gb: '143444-2', ph: '143474-2', ca: '143455-6', au: '143460' };
export async function fetchReviews(key, { cc = 'us', lang = 'en', num = 150 } = {}) {
  const [store, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  if (store === 'gplay') {
    const r = await gplay.reviews({ appId: id, sort: gplay.sort.NEWEST, num, country: cc, lang });
    return (r.data || r || []).map((x) => ({ s: x.score, t: (x.text || '').replace(/\s+/g, ' ').trim(), d: x.date ? new Date(x.date).toISOString().slice(0, 10) : null }));
  }
  // Không dùng RSS customerreviews: từ 30/12/2026 nó thường trả danh sách rỗng dù game có nhiều review
  // cc nằm trong đường dẫn vì bộ nhớ đệm của Apple không tách theo header: thiếu nó thì nhận nhầm review của nước vừa gọi trước
  const j = await fetchJSON(`https://itunes.apple.com/WebObjects/MZStore.woa/wa/userReviewsRow?id=${id}&displayable-kind=11&startIndex=0&endIndex=${num}&sort=4&cc=${cc}`, { headers: { 'x-apple-store-front': `${IOS_STOREFRONT[cc] || IOS_STOREFRONT.us},29` } });
  return (j.userReviewList || []).map((x) => ({ s: x.rating, t: `${x.title || ''}. ${x.body || ''}`.replace(/\s+/g, ' ').trim(), d: x.date?.slice(0, 10) || null }));
}

export const usable = (rv) => rv.filter((x) => x.t.length > 8);
// thống kê sao, chủ đề khen/chê và vài review mẫu của một game
export function reviewStats(all) {
  const rv = usable(all);
  if (!rv.length) return { count: 0 };
  const pick = (arr) => [...arr].sort((a, b) => b.t.length - a.t.length).slice(0, 3).map((x) => ({ s: x.s, t: x.t.slice(0, 260), d: x.d }));
  const lowRv = rv.filter((x) => x.s <= 2), highRv = rv.filter((x) => x.s >= 4);
  return { count: rv.length, dist: [1, 2, 3, 4, 5].map((s) => rv.filter((x) => x.s === s).length), avg: Math.round((rv.reduce((a, x) => a + x.s, 0) / rv.length) * 100) / 100,
    nLow: lowRv.length, nHigh: highRv.length, topics: topicShare(lowRv, TOPICS).slice(0, 5), likes: topicShare(highRv, LIKE).slice(0, 3), low: pick(lowRv), high: pick(highRv) };
}

// AI đôi khi trả chuỗi thay vì mảng, hoặc tách thành doDifferently, doDifferently2, doDifferently3
const toList = (v) => [].concat(v ?? []).filter((x) => typeof x === 'string' && x.trim());
export function cleanAi(d, provider) {
  const all = (name) => Object.keys(d).filter((k) => new RegExp(`^${name}\\d*$`).test(k)).sort().flatMap((k) => toList(d[k])).slice(0, 3);
  const diff = all('doDifferently');
  return { summary: String(d.summary || ''), likes: all('likes'), dislikes: all('dislikes'), requests: all('requests'), opportunities: diff.length ? diff : all('opportunities'), provider };
}

export async function crawlReviews(date, apps, chart) {
  const old = await readJSON('reviews.json', { games: {} });
  const games = old.games || {};
  const ng = await readJSON('newgames.json', { items: [] });
  const watch = await loadWatch();
  const pins = getProfile().pins;
  const mechOf = mechResolver(await readJSON('ai-mechanics.json', {}), apps, ng.items);
  // Chỉ phân tích game ĐÚNG HỒ SƠ: casual/puzzle, cơ chế làm được một mình, không phải NPH lớn.
  const cands = [];
  for (const w of watch) cands.push({ key: w.key, title: w.title, why: 'Đang theo dõi', ...fitOf({ key: w.key, title: w.title, dev: apps[w.key]?.d, genre: apps[w.key]?.gn }, mechOf) });
  // 1) game dẫn đầu của cơ chế đang ghim (để biết người chơi dòng game đó ghét gì)
  const charted = Object.values(chart.byKey).filter((e) => apps[e.key] && !apps[e.key].ng)
    .map((e) => ({ e, a: apps[e.key], ...fitOf({ key: e.key, title: apps[e.key].t, dev: apps[e.key].d, genre: apps[e.key].gn }, mechOf) }));
  for (const p of pins) for (const x of charted.filter((x) => x.mechs.includes(p)).sort((a, b) => a.e.rank - b.e.rank).slice(0, 3)) cands.push({ key: x.e.key, title: x.a.t, why: `Dẫn đầu cơ chế bạn ghim (#${x.e.rank})`, fit: true, mechs: x.mechs });
  // 2) game mới đúng hồ sơ đang tăng mạnh, mỗi cơ chế 1 game
  const usedM = new Set();
  for (const x of ng.items.filter((x) => x.momentum >= 85 && (x.ratings || 0) >= 20).sort((a, b) => b.momentum - a.momentum)) {
    const f = fitOf({ key: x.key, title: x.title, dev: x.dev, genre: x.genre }, mechOf);
    if (!f.fit || usedM.has(f.mechs[0])) continue;
    usedM.add(f.mechs[0]); cands.push({ key: x.key, title: x.title, why: `Game mới đang lên (${x.age} ngày)`, ...f });
    if (usedM.size >= 6) break;
  }
  // 3) game đúng hồ sơ tăng hạng mạnh
  for (const x of charted.filter((x) => x.fit && (x.e.delta ?? 0) >= 15).sort((a, b) => b.e.delta - a.e.delta).slice(0, 4)) cands.push({ key: x.e.key, title: x.a.t, why: `Tăng ${x.e.delta} bậc`, fit: true, mechs: x.mechs });
  const seen = new Set();
  const todo = cands.filter((c) => c.title && !seen.has(c.key) && seen.add(c.key) && (!games[c.key] || !games[c.key].topics || daysBetween(games[c.key].updated, date) >= REFRESH_DAYS)).slice(0, MAX_GAMES);
  // cập nhật nhãn cho game đã có
  for (const c of cands) if (games[c.key]) Object.assign(games[c.key], { fit: c.fit, mechs: c.mechs });
  let n = 0;
  for (const c of todo) {
    try {
      const rv = usable(await fetchReviews(c.key));
      if (!rv.length) continue;
      const g = { key: c.key, title: c.title, why: c.why, fit: c.fit, mechs: c.mechs, updated: date, ...reviewStats(rv) };
      if (aiEnabled()) {
        try {
          const sample = rv.slice(0, 120).map((x) => `[${x.s}★] ${x.t.slice(0, 300)}`).join('\n');
          const r = await askJSON(`Đây là các đánh giá mới nhất của game mobile "${c.title}" (cơ chế: ${(c.mechs || []).map((k) => MN[k]).join(', ') || 'không rõ'}).
Người đọc: ${profileText()} Họ đọc để biết nên làm game cùng kiểu KHÁC đi thế nào.
Phân tích bằng tiếng Việt, trả về JSON đúng dạng:
{"summary":"1 câu: người chơi giữ lại vì gì và bỏ đi vì gì","likes":["điều giữ chân người chơi", ...tối đa 3],"dislikes":["lý do bỏ game / cho 1-2 sao", ...tối đa 3],"requests":["tính năng người chơi đòi", ...tối đa 3],"doDifferently":["việc cụ thể game của người đọc nên làm khác (thiết kế, quảng cáo, độ khó, meta…)", ...tối đa 3]}
Mỗi ý dưới 20 từ, cụ thể, chỉ dựa trên nội dung review, không chung chung.
REVIEW:
${sample}`, { maxTokens: 1500 });
          if (r?.data) g.ai = cleanAi(r.data, r.provider);
        } catch (e) { g.aiError = aiError(e); }
      }
      games[c.key] = g; n++;
    } catch (e) { log('  ✗ review', c.title, e.message.slice(0, 100)); }
    await sleep(500);
  }
  for (const [k, g] of Object.entries(games)) if (daysBetween(g.updated, date) > 30) delete games[k];
  // gộp theo cơ chế: người chơi dòng game này chê gì nhiều nhất
  const byMech = {};
  for (const g of Object.values(games)) {
    if (!g.fit || !g.topics) continue;
    for (const m of (g.mechs || []).slice(0, 1)) {
      const b = (byMech[m] ||= { key: m, name: MN[m], games: [], nLow: 0, topics: {}, ideas: [] });
      b.games.push(g.title); b.nLow += g.nLow;
      for (const t of g.topics) (b.topics[t.k] ||= { k: t.k, name: t.name, n: 0 }).n += t.n;
      for (const o of toList(g.ai?.opportunities)) b.ideas.push(`${o} (${g.title})`);
    }
  }
  const mechs = Object.values(byMech).map((b) => ({ ...b, topics: Object.values(b.topics).map((t) => ({ ...t, pct: Math.round((t.n / (b.nLow || 1)) * 100) })).sort((a, c) => c.n - a.n).slice(0, 4), ideas: b.ideas.slice(0, 4) }))
    .sort((a, b) => b.nLow - a.nLow);
  await writeJSON('reviews.json', { updated: date, games, mechs, ai: aiEnabled() });
  log(`  ✓ Đánh giá: phân tích ${n} game, tổng ${Object.keys(games).length}`);
}
