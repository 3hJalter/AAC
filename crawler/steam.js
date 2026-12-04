// Steam: bán chạy theo tuần (như Steam Charts, chỉ tính game), mới & thịnh hành, sắp ra mắt, nhiều người chơi, và bản Puzzle.
import { fetchJSON, readJSON, writeJSON, log, sleep } from './lib.js';

const CTX = { country_code: 'US', language: 'english' };
const DATA_REQ = { include_basic_info: true, include_tag_count: 8, include_reviews: true, include_release: true, include_trailers: true, include_assets: true };
const api = (svc, input) => `https://api.steampowered.com/${svc}/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`;
const PUZZLE_TAG = 1664;

export const STEAM_BOARDS = [
  ['topsellers', 'Bán chạy tuần này'], ['trending', 'Mới & thịnh hành'], ['upcoming', 'Sắp ra mắt được chú ý'], ['mostplayed', 'Nhiều người chơi nhất'],
  ['puzzle-top', 'Puzzle bán chạy'], ['puzzle-new', 'Puzzle mới & thịnh hành'], ['puzzle-upcoming', 'Puzzle sắp ra mắt'],
];

async function weekly(startDate) {
  const input = { country_code: 'US', page_start: 0, page_count: 100, context: CTX, data_request: { include_basic_info: true } };
  if (startDate) input.start_date = startDate;
  const j = await fetchJSON(api('IStoreTopSellersService/GetWeeklyTopSellers', input));
  // chỉ giữ game (type 0), bỏ phần mềm / phần cứng
  return { start: j.response?.start_date, ids: (j.response?.ranks || []).filter((r) => r.item?.type === 0 || r.item?.type == null).map((r) => r.appid) };
}
async function search(filter, tag) {
  const j = await fetchJSON(`https://store.steampowered.com/search/results/?filter=${filter}${tag ? `&tags=${tag}` : ''}&json=1&count=50&cc=us&l=english&category1=998`);
  return (j.items || []).map((x) => Number(x.logo?.match(/\/apps\/(\d+)\//)?.[1])).filter(Boolean);
}

export async function crawlSteam(date) {
  const old = await readJSON('steam.json', { boards: {}, games: {} });
  const hist = await readJSON('steam-history.json', { weeks: {} }); // start_date -> ids
  const boards = {};
  const status = {};
  // bán chạy tuần: tuần hiện tại + 8 tuần trước để biết số tuần trên bảng và hạng tuần trước
  try {
    const cur = await weekly();
    boards.topsellers = { ids: cur.ids };
    hist.weeks[cur.start] = cur.ids;
    let start = cur.start;
    for (let w = 0; w < 8; w++) {
      start -= 7 * 86400;
      if (!hist.weeks[start]) { try { hist.weeks[start] = (await weekly(start)).ids; } catch { break; } await sleep(300); }
    }
    const starts = Object.keys(hist.weeks).map(Number).sort((a, b) => b - a).slice(0, 12);
    hist.weeks = Object.fromEntries(starts.map((s) => [s, hist.weeks[s]]));
    const lastWeek = hist.weeks[cur.start - 7 * 86400] || [];
    boards.topsellers.prev = Object.fromEntries(cur.ids.map((id) => [id, lastWeek.indexOf(id) + 1 || null]));
    boards.topsellers.weeks = Object.fromEntries(cur.ids.map((id) => [id, starts.filter((s) => hist.weeks[s].includes(id)).length]));
    boards.topsellers.week = new Date(cur.start * 1000).toISOString().slice(0, 10);
    status.topsellers = cur.ids.length;
  } catch (e) { status.topsellers = 'lỗi: ' + e.message; }
  const lists = { trending: ['popularnew'], upcoming: ['popularcomingsoon'], 'puzzle-top': ['topsellers', PUZZLE_TAG], 'puzzle-new': ['popularnew', PUZZLE_TAG], 'puzzle-upcoming': ['popularcomingsoon', PUZZLE_TAG] };
  for (const [k, [f, tag]] of Object.entries(lists)) {
    try { boards[k] = { ids: await search(f, tag) }; status[k] = boards[k].ids.length; } catch (e) { status[k] = 'lỗi: ' + e.message; }
  }
  try {
    const mp = await fetchJSON('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/');
    const ranks = (mp.response?.ranks || []).slice(0, 100);
    boards.mostplayed = { ids: ranks.map((r) => r.appid), peak: Object.fromEntries(ranks.map((r) => [r.appid, r.peak_in_game])) };
    status.mostplayed = ranks.length;
  } catch (e) { status.mostplayed = 'lỗi: ' + e.message; }
  // hạng so với lần chạy trước (các bảng ngày)
  for (const [k, b] of Object.entries(boards)) {
    if (k === 'topsellers') continue;
    const prev = old.boards?.[k]?.ids || [];
    b.prev = Object.fromEntries(b.ids.map((id) => [id, prev.length ? prev.indexOf(id) + 1 || null : undefined]));
  }
  for (const [k] of STEAM_BOARDS) if (!boards[k] && old.boards?.[k]) boards[k] = old.boards[k];

  // tên tag
  let tagNames = old.tagNames || {};
  try { const t = await fetchJSON('https://api.steampowered.com/IStoreService/GetTagList/v1/?language=english'); tagNames = Object.fromEntries((t.response?.tags || []).map((x) => [x.tagid, x.name])); } catch { /* giữ bản cũ */ }

  // chi tiết game theo lô
  const ids = [...new Set(Object.values(boards).flatMap((b) => b.ids || []))];
  const games = {};
  for (let i = 0; i < ids.length; i += 50) {
    try {
      const j = await fetchJSON(api('IStoreBrowseService/GetItems', { ids: ids.slice(i, i + 50).map((appid) => ({ appid })), context: CTX, data_request: DATA_REQ }));
      for (const it of j.response?.store_items || []) {
        if (!it.appid) continue;
        const rv = it.reviews?.summary_filtered;
        const tr = it.trailers?.highlights?.[0];
        const mp4 = tr?.microtrailer?.find((m) => m.type === 'video/mp4')?.filename;
        const price = it.best_purchase_option;
        games[it.appid] = {
          name: it.name, img: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${it.appid}/header.jpg`,
          dev: it.basic_info?.developers?.[0]?.name || null, pub: it.basic_info?.publishers?.[0]?.name || null,
          tags: (it.tags || []).map((t) => tagNames[t.tagid]).filter(Boolean),
          reviews: rv?.review_count ?? null, pct: rv?.percent_positive ?? null, label: rv?.review_score_label || null,
          rel: it.release?.steam_release_date ? new Date(it.release.steam_release_date * 1000).toISOString().slice(0, 10) : (it.release?.custom_release_date_message || it.release?.coming_soon_display || null),
          free: !!it.is_free, price: it.is_free ? 'Free' : price?.formatted_final_price || '', discount: price?.discount_pct || 0,
          trailer: mp4 ? `https://video.akamai.steamstatic.com/store_trailers/${mp4}` : null, desc: it.basic_info?.short_description?.trim().slice(0, 300) || null,
        };
      }
    } catch (e) { log('  ✗ Steam GetItems', e.message); }
    await sleep(300);
  }
  await writeJSON('steam-history.json', hist);
  await writeJSON('steam.json', { updated: date, boards, boardList: STEAM_BOARDS.map(([key, name]) => ({ key, name })), games, tagNames, status, freshDays: 30 });
  log(`  ✓ Steam: ${ids.length} game ${JSON.stringify(status)}`);
}
