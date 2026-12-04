// Các nguồn phụ: tin ngành, Steam, Trung Quốc (TapTap), quảng cáo (Meta Ad Library), video gameplay (YouTube).
import { XMLParser } from 'fast-xml-parser';
import { NEWS_FEEDS, VIDEO_KEYWORDS } from './config.js';
import { fetchText, fetchJSON, readJSON, writeJSON, log, daysBetween, normTitle } from './lib.js';
import { askJSON, aiEnabled, aiError } from './ai.js';

/* ---------------- Tin ngành ---------------- */
const NEWS_TAGS = [
  ['Puzzle/Casual', /puzzle|casual|match-?3|merge|hyper-?casual|hybrid-?casual|sort/i],
  ['UA / Quảng cáo', /\bUA\b|user acquisition|advertis|ad network|applovin|unity ads|ironsource|\bads?\b|creative/i],
  ['Số liệu', /revenue|earnings|grossing|downloads|sensor tower|appmagic|data\.ai|quarter|Q[1-4]/i],
  ['M&A / Đầu tư', /acqui|merger|funding|raises|investment|invests|buys|series [a-d]/i],
  ['Sa thải', /layoff|lay off|cuts|redundanc|closes|shut/i],
  ['Ra mắt', /launch|soft-?launch|release|global|beta/i],
  ['AI', /\bAI\b|generative|LLM|machine learning/i],
];

function textOf(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'object') return v['#text'] || v['@_href'] || '';
  return String(v);
}

export async function crawlNews(date, apps, chart) {
  const parser = new XMLParser({ ignoreAttributes: false });
  const old = await readJSON('news.json', { items: [] });
  const items = new Map(old.items.map((i) => [i.link, i]));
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
        const tags = NEWS_TAGS.filter(([, re]) => re.test(title + ' ' + desc)).map(([n]) => n);
        if (!items.has(link)) items.set(link, { title, link, source: f.name, date: isNaN(pub) ? date : pub.toISOString().slice(0, 10), desc, tags });
      }
      log(`  ✓ tin: ${f.name}`);
      status[f.name] = 'ok';
    } catch (e) {
      log(`  ✗ tin: ${f.name}: ${e.message}`);
      status[f.name] = e.message.slice(0, 160);
    }
  }
  const list = [...items.values()].filter((i) => daysBetween(i.date, date) <= 60)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 400);
  // bài nhắc tới game đang trong bảng xếp hạng (khớp nguyên cụm tên, bỏ tên quá chung chung)
  const GENERIC = new Set(['solitaire', 'sudoku', 'mahjong', 'chess', 'roblox', 'minecraft', 'puzzle', 'match', 'block', 'word', 'tiles', 'merge', 'bingo', 'poker', 'slots', 'pool', 'golf', 'snake']);
  const names = [];
  for (const e of Object.values(chart?.byKey || {})) {
    const t = apps[e.key]?.t; if (!t) continue;
    const core = normTitle(t.split(/\s[-–—|:]\s|[:：|]/)[0]);
    if (core.length < 6 || GENERIC.has(core) || !/\s/.test(core) && core.length < 8) continue;
    names.push({ core, key: e.key, rank: e.rank, delta: e.delta });
  }
  for (const it of list) {
    const hay = ' ' + normTitle(it.title + ' ' + it.desc) + ' ';
    const hits = new Map();
    for (const n of names) if (hay.includes(' ' + n.core + ' ') && (!hits.has(n.core) || hits.get(n.core).rank > n.rank)) hits.set(n.core, n);
    it.games = [...hits.values()].slice(0, 4).map((n) => ({ key: n.key, title: apps[n.key].t, rank: n.rank, delta: n.delta }));
    it.isData = it.tags.includes('Số liệu');
  }
  // AI chọn và tóm tắt 5 tin đáng đọc nhất trong 2 ngày
  let aiDigest = null;
  if (aiEnabled()) {
    const recent = list.filter((x) => daysBetween(x.date, date) <= 2).slice(0, 60);
    if (recent.length) {
      try {
        const r = await askJSON(`Bạn là biên tập viên tin ngành game mobile. Từ danh sách tin dưới đây, chọn 5 tin hữu ích nhất cho một nhà phát triển game indie làm game mobile casual/puzzle, rồi tóm tắt mỗi tin 1–2 câu tiếng Việt và nói vì sao đáng đọc.
Trả về JSON: [{"i": số thứ tự tin, "summary": "...", "why": "..."}]
TIN:
${recent.map((x, i) => `${i}. [${x.source}] ${x.title} — ${x.desc.slice(0, 200)}`).join('\n')}`, { maxTokens: 1500 });
        aiDigest = (Array.isArray(r?.data) ? r.data : []).filter((d) => recent[d.i]).slice(0, 5)
          .map((d) => ({ title: recent[d.i].title, link: recent[d.i].link, source: recent[d.i].source, date: recent[d.i].date, summary: d.summary, why: d.why }));
      } catch (e) { aiDigest = { error: aiError(e) }; }
    }
  }
  await writeJSON('news.json', { updated: date, items: list, matched: list.filter((x) => x.games.length).length, status, aiDigest });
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
