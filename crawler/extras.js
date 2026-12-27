// Các nguồn phụ: tin ngành, Steam, Trung Quốc (TapTap), quảng cáo (Meta Ad Library), video gameplay (YouTube).
import { XMLParser } from 'fast-xml-parser';
import { NEWS_FEEDS, VIDEO_KEYWORDS } from './config.js';
import { fetchText, fetchJSON, readJSON, writeJSON, log, daysBetween, normTitle } from './lib.js';
import { askJSON, aiEnabled, aiError } from './ai.js';

/* ---------------- Tin ngành ---------------- */
// Chỉ giữ tin giúp quyết định làm game gì và bán thế nào. Điểm < 3 thì bỏ.
export const NEWS_TOPICS = [
  ['Thể loại', 3, /puzzle|match-?3|\bmerge[- ](games?|mansion|2)\b|\b(color|block|bus|toon) (blast|jam|block)|\bsort(ing)? (game|puzzle|genre|perfect)|block blast|\bidle\b|incremental game|clicker|tycoon|simulat(or|ion)|\bcosy\b|\bcozy\b|casual|solitaire|mahjong|word game/i],
  ['Số liệu thị trường', 2, /revenue|grossing|downloads?\b|downloaded|sensor tower|appmagic|appfigures|market (growth|size|share)|consumer spending|earned \$|market.{0,20}\$|\$[\d.]+ ?(m|bn).{0,12}market|top.{0,20}games of|game stats/i],
  ['Quảng cáo & UA', 2, /\bUA\b|user acquisition|ad network|applovin|unity ads|ironsource|playable|ad creative|\bCPI\b|\bROAS\b|advertis/i],
  ['Kiếm tiền', 2, /moneti[sz]|in-app purchase|\bIAPs?\b|rewarded|subscription|web ?shop|retention|\bLTV\b|live ?ops/i],
  ['Chính sách store', 2, /app store|google play|play store|steam (tighten|rule|polic|chang|next fest)|platform fee|sideload/i],
  ['Thiết kế & indie', 2, /soft.?launch(es)? games?|prototype|game design|core loop|solo dev|indie|postmortem/i],
];
const NEWS_MOBILE = /mobile|app store|google play|android|\bios\b|casual/i;
const NEWS_MOBILE_SRC = new Set(['PocketGamer.biz', 'MobileGamer.biz', 'Deconstructor of Fun']);
const NEWS_NOISE = /esports?|movie|film|trailer|netflix|podcast|\bcodes?\b|gacha|\bPGC\b|summit|to speak|speaker|seminar|webinar|company spotlight|awards?\b|happy holidays|xbox|playstation|nintendo|\bconsole\b|\bPC\b|roblox|lawsuit|\bsues?\b|tariff|layoffs?|laid off|appoints?|leaves board|joins as|\bjobs?\b/i;
export function newsScore({ title, desc, source, games = [] }) {
  const text = `${title} ${desc || ''}`;
  const hits = NEWS_TOPICS.filter(([, , re]) => re.test(text));
  // chủ đề xuất hiện ngay ở tiêu đề đáng tin hơn chỉ nhắc trong mô tả
  let s = hits.reduce((a, [, w, re]) => a + (re.test(title) ? w : w / 2), 0) + (games.length ? 2 : 0);
  s += NEWS_MOBILE_SRC.has(source) ? 1 : NEWS_MOBILE.test(text) ? 0 : -2;
  if (NEWS_NOISE.test(title) && !/grossing|sensor tower|appmagic|most downloaded/i.test(title)) s -= 3;
  return { score: s, tags: hits.map(([n]) => n) };
}

function textOf(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'object') return v['#text'] || v['@_href'] || '';
  return String(v);
}

export async function crawlNews(date, apps, chart) {
  const parser = new XMLParser({ ignoreAttributes: false });
  const old = await readJSON('news.json', { items: [] });
  const feeds = new Set(NEWS_FEEDS.map((f) => f.name));
  const items = new Map((old.all || old.items).filter((i) => feeds.has(i.source)).map((i) => [i.link, i]));
  const status = {};
  for (const f of NEWS_FEEDS) {
    try {
      const xml = parser.parse(await fetchText(f.url, { timeout: 20000 }, 2));
      let entries = xml.rss?.channel?.item || xml.feed?.entry || xml['rdf:RDF']?.item || [];
      if (!Array.isArray(entries)) entries = [entries];
      for (const e of entries.slice(0, 60)) {
        let link = textOf(e.link);
        if (Array.isArray(e.link)) link = textOf(e.link.find((l) => l['@_rel'] !== 'self') || e.link[0]);
        const title = textOf(e.title).trim();
        if (!link || !title) continue;
        const desc = textOf(e.description || e.summary || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 280);
        const pub = new Date(textOf(e.pubDate || e.published || e.updated || e['dc:date']) || date);
        if (!items.has(link)) items.set(link, { title, link, source: f.name, date: isNaN(pub) ? date : pub.toISOString().slice(0, 10), desc });
      }
      log(`  ✓ tin: ${f.name}`);
      status[f.name] = 'ok';
    } catch (e) {
      log(`  ✗ tin: ${f.name}: ${e.message}`);
      status[f.name] = e.message.slice(0, 160);
    }
  }
  const all = [...items.values()].filter((i) => daysBetween(i.date, date) <= 60)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 400);
  // bài nhắc tới game đang trong bảng xếp hạng (khớp nguyên cụm tên, bỏ tên quá chung chung)
  const GENERIC = new Set(['solitaire', 'sudoku', 'mahjong', 'chess', 'roblox', 'minecraft', 'puzzle', 'match', 'block', 'word', 'tiles', 'merge', 'bingo', 'poker', 'slots', 'pool', 'golf', 'snake']);
  const names = [];
  const fitMap = await readJSON('fit.json', null); // chỉ tính game đúng hồ sơ, không tính game lớn như MOBA
  for (const e of Object.values(chart?.byKey || {})) {
    const t = apps[e.key]?.t; if (!t || (fitMap && !fitMap[e.key])) continue;
    const core = normTitle(t.split(/\s[-–—|:]\s|[:：|]/)[0]);
    if (core.length < 6 || GENERIC.has(core) || !/\s/.test(core) && core.length < 8) continue;
    names.push({ core, key: e.key, rank: e.rank, delta: e.delta });
  }
  for (const it of all) {
    const hay = ' ' + normTitle(it.title + ' ' + it.desc) + ' ';
    const hits = new Map();
    for (const n of names) if (hay.includes(' ' + n.core + ' ') && (!hits.has(n.core) || hits.get(n.core).rank > n.rank)) hits.set(n.core, n);
    it.games = [...hits.values()].slice(0, 4).map((n) => ({ key: n.key, title: apps[n.key].t, rank: n.rank, delta: n.delta }));
    Object.assign(it, newsScore(it));
    delete it.isData;
  }
  const list = all.filter((x) => x.score >= 3);
  // AI chọn và tóm tắt tối đa 5 tin trong 3 ngày; ít tin đáng đọc thì trả ít, không độn cho đủ
  let aiDigest = null;
  if (aiEnabled()) {
    const recent = list.filter((x) => daysBetween(x.date, date) <= 3).slice(0, 40);
    if (recent.length) {
      try {
        const r = await askJSON(`Bạn là biên tập viên tin ngành game mobile. Từ danh sách tin dưới đây, chọn TỐI ĐA 5 tin giúp một nhà phát triển indie làm game mobile puzzle, idle, mô phỏng quyết định làm game gì, quảng cáo hoặc kiếm tiền thế nào. Bỏ tin về game lớn, sự kiện, nhân sự, phim ảnh. Không có tin nào đáng đọc thì trả mảng rỗng. Tóm tắt mỗi tin 1–2 câu tiếng Việt; "why" nói rõ họ dùng thông tin này vào việc gì, không viết chung chung.
Trả về JSON: [{"i": số thứ tự tin, "summary": "...", "why": "..."}]
TIN:
${recent.map((x, i) => `${i}. [${x.source}] ${x.title} — ${x.desc.slice(0, 200)}`).join('\n')}`, { maxTokens: 1500 });
        aiDigest = (Array.isArray(r?.data) ? r.data : []).filter((d) => recent[d.i]).slice(0, 5)
          .map((d) => ({ title: recent[d.i].title, link: recent[d.i].link, source: recent[d.i].source, date: recent[d.i].date, summary: d.summary, why: d.why }));
      } catch (e) { aiDigest = { error: aiError(e) }; }
    }
  }
  await writeJSON('news.json', { updated: date, items: list, all: all.map(({ score, tags, games, ...x }) => x), read: all.length, status, aiDigest });
  return list.length;
}

/* ---------------- Video gameplay: YouTube (cần YT_API_KEY) ---------------- */
export async function crawlVideos(date, titles) {
  const key = process.env.YT_API_KEY;
  if (!key) { log('  – bỏ qua YouTube (chưa có YT_API_KEY)'); return; }
  const old = await readJSON('videos.json', { videos: {} });
  const videos = old.videos || {};
  const after = new Date(Date.parse(date) - 30 * 86400e3).toISOString();
  const queries = [...VIDEO_KEYWORDS.map((q) => ({ q, game: null })), ...titles.slice(0, 20).map((t) => ({ q: `${t.title} gameplay`, game: t.key }))];
  for (const { q, game } of queries) {
    try {
      const j = await fetchJSON(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&order=relevance&publishedAfter=${after}&q=${encodeURIComponent(q)}&key=${key}`, {}, 1);
      for (const it of j.items || []) {
        const id = it.id.videoId;
        videos[id] = { ...(videos[id] || {}), id, title: it.snippet.title, channel: it.snippet.channelTitle, published: it.snippet.publishedAt.slice(0, 10), query: q, game: game || videos[id]?.game || null, thumb: it.snippet.thumbnails?.medium?.url };
      }
    } catch (e) { log('  ✗ yt', q, e.message.replace(key, '***')); }
  }
  const ids = Object.keys(videos);
  for (let i = 0; i < ids.length; i += 50) {
    try {
      const j = await fetchJSON(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${ids.slice(i, i + 50).join(',')}&key=${key}`, {}, 1);
      for (const v of j.items || []) Object.assign(videos[v.id], { views: +v.statistics.viewCount || 0, likes: +v.statistics.likeCount || 0 });
    } catch { /* bỏ qua */ }
  }
  for (const [id, v] of Object.entries(videos)) if (daysBetween(v.published, date) > 60) delete videos[id];
  await writeJSON('videos.json', { updated: date, videos });
}
