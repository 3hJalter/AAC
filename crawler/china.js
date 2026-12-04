// Trung Quốc: mini game WeChat / Douyin (bảng công khai của 引力引擎), TapTap, App Store TQ, Tencent 应用宝, Xiaomi.
// Gộp cùng một game ở mọi nguồn, chấm điểm, dịch tên / thể loại / tin sang tiếng Việt.
import { XMLParser } from 'fast-xml-parser';
import { fetchText, fetchJSON, readJSON, writeJSON, pool, log, daysBetween, sleep } from './lib.js';

export const CN_SOURCES = [
  { key: 'wechat', name: 'WeChat mini game', kind: 'mini', boards: [['popularity', 'Nhân khí', '人气榜'], ['bestseller', 'Doanh thu', '畅销榜'], ['most_played', 'Chơi nhiều', '畅玩榜']] },
  { key: 'douyin', name: 'Douyin mini game', kind: 'mini', boards: [['popularity', 'Thịnh hành', '热门榜'], ['bestseller', 'Doanh thu', '畅销榜'], ['fresh_game', 'Game mới', '新游榜'], ['publisher_heat', 'Hot trên video/livestream', '发行人热度榜']] },
  { key: 'taptap', name: 'TapTap', kind: 'app', boards: [['hot', 'Thịnh hành', '热门榜'], ['new', 'Game mới', '新品榜'], ['reserve', 'Đặt trước', '预约榜'], ['pop', 'Chơi nhiều', '热玩榜'], ['sell', 'Bán chạy', '热卖榜'], ['casual', 'Casual', '休闲'], ['idle', 'Idle', '放置'], ['management', 'Quản lý / kinh doanh', '经营'], ['roguelike', 'Roguelike', 'Roguelike'], ['independent', 'Game indie', '独立']] },
  { key: 'ios', name: 'App Store Trung Quốc', kind: 'app', boards: [['free-all', 'Miễn phí · Tất cả game'], ['grossing-all', 'Doanh thu · Tất cả game'], ['free-puzzle', 'Miễn phí · Puzzle'], ['grossing-puzzle', 'Doanh thu · Puzzle'], ['free-casual', 'Miễn phí · Casual'], ['grossing-casual', 'Doanh thu · Casual'], ['free-sim', 'Miễn phí · Mô phỏng'], ['grossing-sim', 'Doanh thu · Mô phỏng'], ['free-strategy', 'Miễn phí · Chiến thuật'], ['grossing-strategy', 'Doanh thu · Chiến thuật']] },
  { key: 'tencent', name: 'Tencent 应用宝', kind: 'app', boards: [['hot', 'Thịnh hành', '流行榜'], ['new', 'Game mới', '新品榜'], ['reserve', 'Đặt trước', '预约榜']] },
  { key: 'xiaomi', name: 'Xiaomi', kind: 'app', boards: [['all', 'Tải nhiều · Tất cả', '下载榜'], ['new', 'Game mới', '新品榜'], ['casual', 'Casual / giải đố', '休闲益智'], ['strategy', 'Chiến thuật', '战争策略'], ['action', 'Hành động', '动作射击'], ['rpg', 'Nhập vai', '角色扮演']] },
];

export const CN_GENRES = [
  ['puzzle', 'Puzzle / giải đố', /益智|解谜|消除|休闲益智|烧脑|拼图|找茬|三消|合成|puzzle/i],
  ['casual', 'Casual / giải trí', /休闲|casual/i],
  ['idle', 'Idle / treo máy', /放置|挂机|idle/i],
  ['sim', 'Mô phỏng / kinh doanh', /模拟|经营|养成|模拟经营/],
  ['strategy', 'Chiến thuật / SLG', /策略|SLG|战略|国战|战争/i],
  ['towerdef', 'Thủ thành (塔防)', /塔防/],
  ['rpg', 'Nhập vai (RPG)', /角色扮演|RPG|MMO|仙侠|传奇|回合/i],
  ['action', 'Hành động / bắn súng', /动作|射击|FPS|格斗|吃鸡|ARPG/i],
  ['roguelike', 'Roguelike', /roguelike|肉鸽|割草/i],
  ['card', 'Thẻ bài / cờ bài', /卡牌|棋牌|牌类|棋类|麻将|斗地主/],
  ['runner', 'Chạy / vượt màn', /跑酷|闯关/],
  ['racing', 'Đua xe / thể thao', /赛车|竞速|体育|足球|篮球/],
  ['sandbox', 'Sandbox / sinh tồn', /沙盒|生存|建造|开放世界/],
  ['moba', 'MOBA / đối kháng', /MOBA|竞技|对战/i],
  ['story', 'Cốt truyện / hẹn hò', /剧情|恋爱|乙女|文字|互动叙事|女性向/],
  ['music', 'Âm nhạc', /音乐|节奏|音游/],
  ['horror', 'Kinh dị', /恐怖|惊悚/],
  ['indie', 'Indie', /独立/],
];
const CN_PUZZLE = [['screw', /螺丝|螺钉/], ['yarn', /毛线|绳|解绳|打结/], ['word', /文字|成语|汉字|填字/], ['sort', /排序|整理|收纳|分类|收杂物|清洁/], ['merge', /合成|合并/], ['jam', /挪车|停车|堵车|巴士|车位/], ['tile', /麻将|三消|三连|配对/], ['block', /方块|俄罗斯方块/], ['match3', /消除|消消|泡泡/], ['solitaire', /纸牌|接龙/], ['find', /找茬|找不同|寻物|找找/], ['jigsaw', /拼图|涂色|填色/], ['brain', /脑洞|烧脑|智力|脑筋/], ['number', /数独|数字/], ['draw', /画线|连线|箭头|一笔|箭/]];

const XUA = encodeURIComponent('V=1&PN=WebApp&LANG=zh_CN&VN_CODE=102&LOC=CN&PLT=PC&DS=Android&UID=1&DT=PC&OS=Windows&OSV=10');
const iso = (t) => (t ? new Date(t).toISOString().slice(0, 10) : null);

/* ---------- Nguồn ---------- */
async function gravity(platform) {
  const html = await fetchText(`https://rank.gravity-engine.com/${platform}/day/`);
  const m = html.match(/<script id="rank-initial-state" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('không thấy dữ liệu bảng');
  const st = JSON.parse(m[1]);
  const out = {};
  for (const r of st.ranks || []) {
    out[r.type] = (r.data?.list || []).map((x) => ({
      id: String(x.app_id), rank: x.ranking, title: x.app_info?.app_name, dev: x.app_info?.publisher_name, icon: x.app_info?.icon_url,
      tags: [x.app_info?.game_type_main_name, x.app_info?.game_type_sub_name, ...(x.tag_list || []).map((t) => t.name || t)].filter(Boolean),
      genre: x.app_info?.game_type_main_name, url: `https://rank.gravity-engine.com/${platform}/day/`, change: x.change ?? null,
    }));
  }
  return out;
}
async function taptap() {
  const out = {};
  for (const [board] of CN_SOURCES.find((s) => s.key === 'taptap').boards) {
    const items = [];
    try {
      // API chỉ nhận tối đa 15 game mỗi lần gọi
      for (let from = 0; from < 60; from += 15) {
        const j = await fetchJSON(`https://www.taptap.cn/webapiv2/app-top/v2/hits?from=${from}&limit=15&platform=android&type_name=${board}&X-UA=${XUA}`);
        if (j.success === false) throw new Error(`TapTap từ chối: ${j.data?.error || 'invalid_request'}`);
        const list = j.data?.list || [];
        for (const x of list) {
          const a = x.app; if (!a) continue;
          items.push({
            id: String(a.id), rank: items.length + 1, title: a.title, dev: a.developers?.[0]?.name || null, icon: a.icon?.medium_url || a.icon?.url,
            tags: (a.tags || []).map((t) => t.value), genre: (a.tags || [])[0]?.value || null, url: `https://www.taptap.cn/app/${a.id}`,
            released: a.released_time ? iso(a.released_time * 1000) : null, tagline: (a.hints || [])[0] || a.rec_text || null,
            stats: { score: a.stat?.rating?.score, fans: a.stat?.fans_count, reserve: a.stat?.reserve_count, reviews: a.stat?.review_count },
          });
        }
        if (list.length < 15) break;
      }
      out[board] = items;
    } catch (e) { log('  ✗ TapTap', board, e.message); }
    await sleep(300);
  }
  if (!Object.values(out).some((x) => x.length)) throw new Error('không lấy được bảng nào');
  return out;
}
async function iosCn() {
  const G = { all: 6014, puzzle: 7012, casual: 7003, sim: 7015, strategy: 7017 };
  const C = { free: 'topfreeapplications', grossing: 'topgrossingapplications' };
  const out = {};
  for (const [g, gid] of Object.entries(G)) for (const [c, feed] of Object.entries(C)) {
    const j = await fetchJSON(`https://itunes.apple.com/cn/rss/${feed}/limit=100/genre=${gid}/json`);
    let e = j.feed?.entry || []; if (!Array.isArray(e)) e = [e];
    out[`${c}-${g}`] = e.map((x, i) => ({
      id: x.id.attributes['im:id'], rank: i + 1, title: x['im:name'].label, dev: x['im:artist']?.label, icon: x['im:image']?.at(-1)?.label,
      url: x.id.label?.split('?')[0], tags: [x.category?.attributes?.label].filter(Boolean), genre: g === 'all' ? null : g, released: x['im:releaseDate']?.label?.slice(0, 10),
    }));
  }
  return out;
}
async function tencent() {
  const out = {};
  for (const [board, path] of [['hot', 'hot-game-list'], ['new', 'new-game-list'], ['reserve', 'reserve-game-list']]) {
    const html = await fetchText(`https://sj.qq.com/${path}`);
    const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) continue;
    const d = JSON.parse(m[1]);
    const items = (d.props?.pageProps?.dynamicCardResponse?.data?.components || []).flatMap((c) => c.data?.itemData || []);
    out[board] = items.map((x, i) => ({
      id: x.pkg_name, rank: i + 1, title: x.name, dev: x.developer, icon: x.icon, url: `https://sj.qq.com/appdetail/${x.pkg_name}`,
      tags: String(x.tags || '').split(',').filter((t) => t && !/支持iOS|可预约/.test(t)), genre: x.cate_name_new || null, tagline: x.editor_intro || null,
      stats: { score: Number(x.average_rating) || null },
    }));
  }
  return out;
}
async function xiaomi() {
  const out = {};
  const boards = { all: [5, ''], new: [6, ''], casual: [5, 1], strategy: [5, 4], action: [5, 8], rpg: [5, 3] };
  for (const [board, [type, tag]] of Object.entries(boards)) {
    const items = [];
    for (let page = 1; page <= 2; page++) {
      const j = await fetchJSON(`https://game.xiaomi.com/api/getRankList?type=${type}&tagId=${tag}&page=${page}`, { headers: { referer: 'https://game.xiaomi.com/rank' } });
      for (const x of j.list || []) {
        const g = x.gameInfo || {};
        items.push({
          id: String(g.gameId), rank: items.length + 1, title: g.displayName, dev: g.publisherName, icon: g.icon ? `https://t1.g.mi.com/thumbnail/jpeg/w120h120/${g.icon}` : null,
          url: `https://game.xiaomi.com/game/${g.gameId}`, tags: (x.tag || []).map((t) => t.name), genre: (x.tag || [])[0]?.name || null,
          tagline: g.introduction?.slice(0, 80) || null, stats: { score: Number(x.userScore) || null, downloads: x.downloadCount || null },
        });
      }
      if ((j.list || []).length < 20) break;
    }
    out[board] = items;
  }
  return out;
}

/* ---------- Dịch (Google Translate công khai), có bộ nhớ đệm ---------- */
async function translateAll(strings, cache) {
  const todo = [...new Set(strings.filter((s) => s && /[㐀-鿿]/.test(s) && !(s in cache)))];
  const batches = [];
  let cur = [];
  for (const s of todo) { if (cur.join('\n').length + s.length > 1500) { batches.push(cur); cur = []; } cur.push(s.replace(/\n/g, ' ')); }
  if (cur.length) batches.push(cur);
  await pool(batches, 2, async (b) => {
    try {
      const j = await fetchJSON(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=vi&dt=t&q=${encodeURIComponent(b.join('\n'))}`, {}, 2);
      const lines = (j[0] || []).map((p) => p[0]).join('').split('\n');
      if (lines.length === b.length) b.forEach((s, i) => { cache[s] = lines[i].trim(); });
    } catch { /* thử lại lần sau */ }
    await sleep(400);
  });
  return cache;
}

function classify(item) {
  const hay = [item.title, item.genre, ...(item.tags || [])].join(' ');
  const genres = CN_GENRES.filter(([, , re]) => re.test(hay)).map(([k]) => k);
  const puzzle = CN_PUZZLE.find(([, re]) => re.test(hay))?.[0] || null;
  if (puzzle && !genres.includes('puzzle')) genres.unshift('puzzle');
  return { genres, puzzle };
}
const gameKey = (t) => String(t || '').split(/[：:（(\-—|]/)[0].replace(/[\s·・!！?？]/g, '').toLowerCase();

/* ---------- Tin ngành Trung Quốc ---------- */
const CN_FEEDS = [
  { name: 'GameLook', url: 'http://www.gamelook.com.cn/feed/' },
  { name: '游戏陀螺', url: 'https://www.youxituoluo.com/feed' },
];
async function cnNews(date, old) {
  const parser = new XMLParser({ ignoreAttributes: false });
  const items = new Map((old || []).map((x) => [x.link, x]));
  for (const f of CN_FEEDS) {
    try {
      const xml = parser.parse(await fetchText(f.url, { timeout: 20000 }, 2));
      let e = xml.rss?.channel?.item || []; if (!Array.isArray(e)) e = [e];
      for (const x of e.slice(0, 40)) {
        const link = String(x.link || ''); if (!link || items.has(link)) continue;
        const pub = new Date(x.pubDate || date);
        items.set(link, { title: String(x.title || '').trim(), link, source: f.name, date: isNaN(pub) ? date : pub.toISOString().slice(0, 10), desc: String(x.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) });
      }
    } catch (e) { log('  ✗ tin TQ', f.name, e.message); }
  }
  return [...items.values()].filter((x) => daysBetween(x.date, date) <= 30).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 150);
}

export async function crawlChina(date) {
  const old = await readJSON('china.json', { boards: {}, aggregate: [] });
  const state = await readJSON('china-state.json', { first: {} });
  const cache = await readJSON('china-translate.json', {});
  const boards = {};
  const status = {};
  const fetchers = { wechat: () => gravity('wechat'), douyin: () => gravity('douyin'), taptap, ios: iosCn, tencent, xiaomi };
  for (const s of CN_SOURCES) {
    try {
      const r = await fetchers[s.key]();
      let n = 0;
      for (const [b, items] of Object.entries(r)) { if (items?.length) { boards[`${s.key}/${b}`] = items; n += items.length; } }
      status[s.key] = n;
    } catch (e) {
      status[s.key] = 'lỗi: ' + e.message.slice(0, 80);
      for (const [k, v] of Object.entries(old.boards || {})) if (k.startsWith(s.key + '/')) boards[k] = v;
    }
    log(`  ${typeof status[s.key] === 'number' ? '✓' : '✗'} TQ ${s.key}: ${status[s.key]}`);
  }
  // thay đổi hạng theo lần trước
  for (const [bk, items] of Object.entries(boards)) {
    const prev = Object.fromEntries((old.boards?.[bk] || []).map((x) => [x.id, x.rank]));
    for (const it of items) { it.prev = prev[it.id] ?? null; Object.assign(it, classify(it)); it.firstSeen = (state.first[gameKey(it.title)] ||= date); }
  }
  // gộp theo game
  const agg = {};
  for (const [bk, items] of Object.entries(boards)) {
    const [src, board] = bk.split('/');
    if (board === 'reserve') continue;
    for (const it of items) {
      const k = gameKey(it.title); if (!k) continue;
      const pts = Math.max(0, 100 * (1 - (it.rank - 1) / Math.max(items.length, 1)));
      const g = (agg[k] ||= { key: k, title: it.title, dev: it.dev, icon: it.icon, url: it.url, genres: new Set(), puzzle: null, tags: new Set(), released: it.released || null, firstSeen: it.firstSeen, best: {} });
      it.genres.forEach((x) => g.genres.add(x)); (it.tags || []).forEach((x) => g.tags.add(x));
      g.puzzle ||= it.puzzle; g.released ||= it.released || null;
      if (!g.best[src] || g.best[src].pts < pts) g.best[src] = { pts, rank: it.rank, board };
    }
  }
  const news = await cnNews(date, old.news);
  // dịch
  const strs = [];
  for (const items of Object.values(boards)) for (const it of items) strs.push(it.title, it.genre, it.tagline, ...(it.tags || []));
  for (const n of news) strs.push(n.title);
  await translateAll(strs, cache);
  const vi = (s) => (s && cache[s]) || null;
  const prevAgg = Object.fromEntries((old.aggregate || []).map((x) => [x.key, x.rank]));
  const aggregate = Object.values(agg).map((g) => ({
    key: g.key, title: g.title, titleVi: vi(g.title), dev: g.dev, icon: g.icon, url: g.url, genres: [...g.genres], puzzle: g.puzzle,
    tags: [...g.tags].slice(0, 8).map((t) => ({ zh: t, vi: vi(t) })), released: g.released, firstSeen: g.firstSeen,
    score: Math.round(Object.values(g.best).reduce((a, b) => a + b.pts, 0)), channels: Object.entries(g.best).map(([src, b]) => ({ src, rank: b.rank, board: b.board })),
  })).sort((a, b) => b.score - a.score).slice(0, 300);
  aggregate.forEach((g, i) => { g.rank = i + 1; g.prev = prevAgg[g.key] ?? null; });
  for (const items of Object.values(boards)) for (const it of items) { it.titleVi = vi(it.title); it.taglineVi = vi(it.tagline); it.tagsVi = (it.tags || []).map(vi); }
  for (const n of news) n.titleVi = vi(n.title);
  await writeJSON('china-translate.json', cache);
  await writeJSON('china-state.json', state);
  await writeJSON('china.json', {
    updated: date, status, sources: CN_SOURCES.map((s) => ({ key: s.key, name: s.name, kind: s.kind, boards: s.boards.map(([key, name, zh]) => ({ key, name, zh: zh || null })) })),
    genres: CN_GENRES.map(([key, name]) => ({ key, name })), boards, aggregate, news,
  });
  log(`  ✓ Trung Quốc: ${Object.keys(boards).length} bảng, ${aggregate.length} game gộp, ${news.length} tin`);
}
