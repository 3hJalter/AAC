// Playable ad HTML5 công khai từ showcase của các studio làm playable (chơi thử ngay trên web).
import { fetchText, fetchJSON, readJSON, writeJSON, log, daysBetween, normTitle, coreTitle } from './lib.js';

// Một vài bản demo công khai lẻ (không có trang danh sách để quét)
const STATIC = [
  { source: 'MarketJS', name: 'Gardenscapes', url: 'https://cdn-factory.marketjs.com/en/gardenscapes-playable-ad-demo/index.html' },
  { source: 'MarketJS', name: 'Color Fill', url: 'https://cdn-factory.marketjs.com/en/color-fill-playable-ad-demo/index.html' },
  { source: 'Playable Foundry', name: 'Tasty Travels', url: 'https://playablefoundry.com/portfolio/Tasty-travel-sample-1.html' },
  { source: 'Playable Foundry', name: 'Hexa Away', url: 'https://playablefoundry.com/portfolio/HexaAwayWater.html' },
  { source: 'eJaw', name: 'Royal Match', url: 'https://ejaw.net/playable/royal_match.html' },
  { source: 'mraid.io', name: 'Forge of Empires', url: 'https://mraid.io/examples/forge-of-empires/forge-of-empires.html' },
];

export const PLAYABLE_SOURCES = [
  { key: 'Playable Factory', site: 'https://playablefactory.com/our-works' },
  { key: 'Playin', site: 'https://www.playin.com.tr/playables/' },
  { key: 'Playturbo', site: 'https://www.playturbo.com/ourwork' },
  { key: 'MarketJS', site: null }, { key: 'Playable Foundry', site: null }, { key: 'eJaw', site: null }, { key: 'mraid.io', site: null },
];

async function playableFactory() {
  const html = (await fetchText('https://playablefactory.com/our-works')).replace(/\\+"/g, '"');
  const out = [];
  const re = /"name":"([^"]+)","imageSrc":"([^"]*)","htmlSrc":"([^"]+)"([^}]*)/g;
  let m;
  while ((m = re.exec(html))) {
    const type = m[4].match(/"playableType":"([^"]*)"/)?.[1] || '';
    const cdn = 'https://d13gainv9c9spf.cloudfront.net/';
    out.push({ source: 'Playable Factory', name: m[1], url: cdn + m[3], thumb: m[2] ? cdn + m[2] : null, type, category: 'playable', updated: m[4].match(/"updatedAt":"([^"]+)"/)?.[1]?.slice(0, 10) || null });
  }
  return out;
}
async function playin() {
  const j = await fetchJSON('https://www.playin.com.tr/data/playables.json');
  return (j.playables || []).map((p) => ({
    source: 'Playin', name: p.title, url: p.s3Link, thumb: p.logoUrl ? new URL(p.logoUrl, 'https://www.playin.com.tr').href : null,
    type: 'game', category: p.category || '', store: p.appStoreUrl || null,
  }));
}
async function playturbo() {
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const body = { componentType: 'ReuseTable', method: 'POST', page_num: page, mid: 'excel-ast-page', path: '/v1/action', page_id: 'ourwork', field: 'card_list', configId: 'card_table_001', lang: 'en', nodePageId: 'ourwork', app_id: 'PlayturboWebsite', page_size: 50 };
    const j = JSON.parse(await fetchText('https://www.playturbo.com/v1/action', { method: 'POST', headers: { 'content-type': 'application/json', language: 'en', origin: 'https://www.playturbo.com', referer: 'https://www.playturbo.com/ourwork' }, body: JSON.stringify(body) }));
    const list = j.data?.data_list || [];
    for (const p of list) if (p.html_url) out.push({ source: 'Playturbo', name: p.e_name, url: p.html_url.split('?')[0], thumb: p.thumb_url || null, type: 'game', category: p.labels_text || '', updated: p.updated_time?.slice(0, 10) || null, landscape: !!p.horizontal_view });
    if (out.length >= (j.data?.data_total || 0) || list.length < 50) break;
  }
  return out;
}

export async function crawlPlayables(date, apps, chart) {
  const old = await readJSON('playables.json', { items: [] });
  const firstSeen = Object.fromEntries(old.items.map((x) => [x.url, x.firstSeen]));
  const status = {};
  const all = [...STATIC];
  for (const [name, fn] of [['Playable Factory', playableFactory], ['Playin', playin], ['Playturbo', playturbo]]) {
    try { const r = await fn(); all.push(...r); status[name] = r.length; } catch (e) {
      status[name] = 'lỗi: ' + e.message.slice(0, 80);
      all.push(...old.items.filter((x) => x.source === name)); // giữ bản cũ nếu nguồn lỗi
    }
  }
  const seen = new Set();
  const items = [];
  for (const p of all) {
    if (!p.url || seen.has(p.url)) continue;
    seen.add(p.url);
    // khớp với game trong bảng xếp hạng theo tên
    const c = chart.byName[normTitle(p.name)] || chart.byName[coreTitle(p.name)];
    p.firstSeen = firstSeen[p.url] || date;
    p.isNew = daysBetween(p.firstSeen, date) <= 7;
    p.chart = c ? { key: c.key, rank: c.rank, charts: c.charts } : null;
    p.icon = c ? apps[c.key]?.i : null;
    items.push(p);
  }
  items.sort((a, b) => (a.chart?.rank ?? 9999) - (b.chart?.rank ?? 9999) || (b.chart?.charts ?? 0) - (a.chart?.charts ?? 0));
  await writeJSON('playables.json', { updated: date, items, sources: PLAYABLE_SOURCES, status });
  log(`  ✓ Playable: ${items.length} (${items.filter((x) => x.chart).length} của game đang trong chart) ${JSON.stringify(status)}`);
}
