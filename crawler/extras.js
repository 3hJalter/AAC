// Các nguồn phụ: tin ngành, Steam, Trung Quốc (TapTap), quảng cáo (Meta Ad Library), video gameplay (YouTube).
import { XMLParser } from 'fast-xml-parser';
import { NEWS_FEEDS, VIDEO_KEYWORDS, META_AD_COUNTRIES } from './config.js';
import { fetchText, fetchJSON, readJSON, writeJSON, pool, log, daysBetween } from './lib.js';

/* ---------------- Tin ngành ---------------- */
const NEWS_TAGS = [
  ['Puzzle/Casual', /puzzle|casual|match-?3|merge|hyper-?casual|hybrid-?casual|sort/i],
  ['UA / Quảng cáo', /\bUA\b|user acquisition|advertis|ad network|applovin|unity ads|ironsource|\bads?\b|creative/i],
  ['Doanh thu', /revenue|earnings|grossing|downloads|sensor tower|appmagic|data\.ai|quarter|Q[1-4]/i],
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

export async function crawlNews(date) {
  const parser = new XMLParser({ ignoreAttributes: false });
  const old = await readJSON('news.json', { items: [] });
  const items = new Map(old.items.map((i) => [i.link, i]));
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
    } catch (e) {
      log(`  ✗ tin: ${f.name}: ${e.message}`);
    }
  }
  const list = [...items.values()].filter((i) => daysBetween(i.date, date) <= 30)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 400);
  await writeJSON('news.json', { updated: date, items: list });
  return list.length;
}

/* ---------------- Steam ---------------- */
export async function crawlSteam(date) {
  const old = await readJSON('steam.json', { lists: {} });
  const feat = await fetchJSON('https://store.steampowered.com/api/featuredcategories?cc=us&l=english');
  const lists = {};
  for (const [key, name] of [['top_sellers', 'Bán chạy'], ['new_releases', 'Mới phát hành'], ['coming_soon', 'Sắp ra mắt'], ['specials', 'Đang giảm giá']]) {
    lists[key] = { name, ids: (feat[key]?.items || []).map((i) => i.id) };
  }
  try {
    const mp = await fetchJSON('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/');
    const ranks = mp.response?.ranks || [];
    lists.most_played = { name: 'Nhiều người chơi', ids: ranks.slice(0, 50).map((r) => r.appid), peak: Object.fromEntries(ranks.map((r) => [r.appid, r.peak_in_game])) };
  } catch (e) { log('  ✗ steam most played', e.message); }
  // tính thay đổi hạng so với lần trước
  for (const [k, l] of Object.entries(lists)) {
    const prev = old.lists?.[k]?.ids || [];
    l.prev = Object.fromEntries(l.ids.map((id) => [id, prev.indexOf(id) + 1]));
  }
  const ids = [...new Set(Object.values(lists).flatMap((l) => l.ids))];
  const games = old.games || {};
  await pool(ids, 4, async (id) => {
    const g = (games[id] ||= { first: date });
    if (!g.upd || daysBetween(g.upd, date) >= 3) {
      try {
        const d = (await fetchJSON(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=us&l=english`))[id]?.data;
        if (d) {
          Object.assign(g, {
            name: d.name, img: d.header_image, dev: d.developers?.[0], pub: d.publishers?.[0],
            genres: (d.genres || []).map((x) => x.description), rel: d.release_date?.date, free: d.is_free,
            price: d.price_overview?.final_formatted || (d.is_free ? 'Free' : ''),
          });
        }
        const r = (await fetchJSON(`https://store.steampowered.com/appreviews/${id}?json=1&language=all&purchase_type=all&num_per_page=0`)).query_summary;
        if (r) Object.assign(g, { reviews: r.total_reviews, positive: r.total_positive, desc: r.review_score_desc });
        g.upd = date;
      } catch (e) { /* bỏ qua */ }
    }
  });
  for (const id of Object.keys(games)) if (!ids.includes(Number(id)) && daysBetween(games[id].upd || date, date) > 30) delete games[id];
  await writeJSON('steam.json', { updated: date, lists, games });
  return ids.length;
}

/* ---------------- Trung Quốc: TapTap ---------------- */
const TAP_XUA = encodeURIComponent('V=1&PN=WebApp&LANG=zh_CN&VN_CODE=102&LOC=CN&PLT=PC&DS=Android&UID=1&DT=PC&OS=Windows&OSV=10');
export async function crawlChina(date) {
  const old = await readJSON('china.json', { lists: {} });
  const lists = {};
  for (const [type, name] of [['hot', 'TapTap · Hot'], ['reserve', 'TapTap · Đặt trước'], ['pop', 'TapTap · Thịnh hành'], ['sell', 'TapTap · Bán chạy']]) {
    const items = [];
    try {
      for (let from = 0; from < 60; from += 15) {
        const j = await fetchJSON(`https://www.taptap.cn/webapiv2/app-top/v2/hits?from=${from}&limit=15&platform=android&type_name=${type}&X-UA=${TAP_XUA}`);
        const list = j.data?.list || [];
        for (const x of list) {
          const a = x.app; if (!a) continue;
          items.push({
            id: a.id, title: a.title, icon: a.icon?.medium_url || a.icon?.url, url: `https://www.taptap.cn/app/${a.id}`,
            score: a.stat?.rating?.score, hits: a.stat?.hits_total, reserve: a.stat?.reserve_count, fans: a.stat?.fans_count,
            reviews: a.stat?.review_count, released: a.released_time ? new Date(a.released_time * 1000).toISOString().slice(0, 10) : null,
            tags: (a.tags || []).map((t) => t.value).slice(0, 5), hint: (a.hints || [])[0] || '',
          });
        }
        if (list.length < 15) break;
      }
      const prev = (old.lists?.[type]?.items || []).map((i) => i.id);
      items.forEach((it, i) => { it.rank = i + 1; it.prevRank = prev.indexOf(it.id) + 1; });
      lists[type] = { name, items };
      log(`  ✓ TapTap ${type}: ${items.length}`);
    } catch (e) {
      log(`  ✗ TapTap ${type}: ${e.message}`);
      if (old.lists?.[type]) lists[type] = old.lists[type];
    }
  }
  await writeJSON('china.json', { updated: date, lists });
}

/* ---------------- Quảng cáo: Meta Ad Library (cần META_TOKEN) ---------------- */
export async function crawlAds(date, titles) {
  const token = process.env.META_TOKEN;
  if (!token) { log('  – bỏ qua Meta Ad Library (chưa có META_TOKEN)'); return; }
  const old = await readJSON('ads.json', { games: {} });
  const games = old.games || {};
  const fields = 'id,page_name,ad_delivery_start_time,ad_delivery_stop_time,publisher_platforms,ad_creative_bodies,ad_creative_link_titles';
  await pool(titles.slice(0, 60), 3, async (t) => {
    try {
      const url = `https://graph.facebook.com/v21.0/ads_archive?access_token=${token}&ad_type=ALL&ad_active_status=ALL`
        + `&ad_reached_countries=${encodeURIComponent(JSON.stringify(META_AD_COUNTRIES))}&search_terms=${encodeURIComponent(t.title)}`
        + `&search_type=KEYWORD_EXACT_PHRASE&fields=${fields}&limit=100`;
      const j = await fetchJSON(url, {}, 2);
      const ads = (j.data || []).map((a) => ({
        id: a.id, page: a.page_name, start: a.ad_delivery_start_time?.slice(0, 10), stop: a.ad_delivery_stop_time?.slice(0, 10) || null,
        platforms: a.publisher_platforms, text: (a.ad_creative_bodies || [])[0]?.slice(0, 160) || (a.ad_creative_link_titles || [])[0] || '',
      }));
      games[t.key] = { title: t.title, dev: t.dev, icon: t.icon, upd: date, ads };
    } catch (e) { log('  ✗ ads', t.title, e.message.replace(token, '***')); }
  });
  await writeJSON('ads.json', { updated: date, countries: META_AD_COUNTRIES, games });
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
