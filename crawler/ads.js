// Kho quảng cáo chung: Apple Ad Repository (API chính thức, EU), Google Ads Transparency (dữ liệu công khai),
// Meta Ad Library (API chính thức, cần META_TOKEN). Xếp theo cùng một điểm.
import { mechanicsOf } from './mechanics.js';
import { fitOf } from './brief.js';
import { AD_GAMES_PER_RUN, AD_WEIGHTS, AD_STOPPED_FACTOR, EU_COUNTRIES } from './config.js';
import { fetchJSON, fetchText, readJSON, writeJSON, pool, log, daysBetween, normTitle, coreTitle, sleep } from './lib.js';

const DAY = 86400e3;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const normDev = (s) => normTitle(s).replace(/\b(ltd|limited|llc|inc|gmbh|co|corp|pte|sa|srl|ab|oy|as|bv|plc|sas|jsc|company|technology|technologies|games?|studios?)\b/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- Apple ---------- */
// API giới hạn tối đa 5 nước mỗi lần gọi và giới hạn tốc độ chặt -> gọi tuần tự, giãn cách, thử lại khi 429
let appleQueue = Promise.resolve();
function appleGet(url) {
  const run = appleQueue.then(async () => {
    let last = 0;
    for (let t = 0; t < 4; t++) {
      const res = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 ChartTracker' }, signal: AbortSignal.timeout(30000) });
      if (res.status === 429 || res.status >= 500) { last = res.status; await sleep(15000 * (t + 1)); continue; }
      await sleep(2500);
      if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)}`);
      return res.json();
    }
    throw new Error(last === 429 ? 'HTTP 429 (giới hạn tốc độ)' : `HTTP ${last} (máy chủ Apple tạm lỗi)`);
  });
  appleQueue = run.catch(() => {});
  return run;
}
async function appleAds(iosId) {
  const rows = [];
  let end = 0;
  for (let i = 0; i < EU_COUNTRIES.length; i += 5) {
    const ql = `type==APP;id==${iosId};countryOrRegion=in=(${EU_COUNTRIES.slice(i, i + 5).join(',')});datePreset==LAST_90_DAYS`;
    const j = await appleGet(`https://adrepository.apple.com/api/v1/ad-repository-ads?ql=${encodeURIComponent(ql)}&offset=0&limit=100`);
    rows.push(...(j.data || []));
    if (j.dataEndDate) end = Math.max(end, Date.parse(j.dataEndDate.replace(' ', 'T') + 'Z'));
    if (i === 0 && !(j.data || []).length && i + 5 < EU_COUNTRIES.length) {
      // thị trường lớn nhất không có quảng cáo -> thử thêm 1 nhóm rồi dừng để tiết kiệm lượt gọi
      const ql2 = `type==APP;id==${iosId};countryOrRegion=in=(${EU_COUNTRIES.slice(5, 10).join(',')});datePreset==LAST_90_DAYS`;
      const j2 = await appleGet(`https://adrepository.apple.com/api/v1/ad-repository-ads?ql=${encodeURIComponent(ql2)}&offset=0&limit=100`);
      if (!(j2.data || []).length) break;
      rows.push(...j2.data); i += 5;
    }
  }
  if (!end) end = Date.now();
  const byId = new Map();
  rows.forEach((a, idx) => {
    const g = byId.get(a.adId) || { a, idx, countries: new Set(), first: Infinity, last: 0 };
    g.countries.add(a.countryOrRegion);
    g.first = Math.min(g.first, Date.parse(a.firstImpressionDate.replace(' ', 'T') + 'Z'));
    g.last = Math.max(g.last, Date.parse(a.lastImpressionDate.replace(' ', 'T') + 'Z'));
    byId.set(a.adId, g);
  });
  const list = [...byId.values()];
  return list.map((g, n) => {
    const a = g.a;
    const video = (a.adAssets || []).find((x) => x.videoUrl)?.videoUrl || null;
    const pic = (a.adAssets || []).find((x) => x.pictureUrl)?.pictureUrl || a.adBanner?.iconPictureUrl || null;
    return {
      id: `apple:${a.adId}`, source: 'apple', active: end - g.last <= 3 * DAY, page: a.developerName, startDate: iso(g.first), endDate: iso(g.last),
      days: Math.max(1, Math.round((g.last - g.first) / DAY) + 1), variants: g.countries.size, platforms: [a.placement],
      format: video ? 'VIDEO' : String(a.format || '').toUpperCase(), cta: null, title: a.appName,
      body: `${a.adBanner?.subtitle || ''} · Nước: ${[...g.countries].sort().join(', ')}`, link: `https://apps.apple.com/app/id${a.appId}`,
      thumb: pic, video, imprRank: n + 1, imprTotal: list.length, libraryUrl: 'https://adrepository.apple.com/',
    };
  });
}

/* ---------- Google Ads Transparency ---------- */
let gQueue = Promise.resolve();
async function gRpc(svc, req) {
  // gọi tuần tự, giãn cách để tránh 429
  const run = gQueue.then(() => gRpcRaw(svc, req))
    .catch(async (e) => { if (/HTTP 429/.test(e.message)) await sleep(45000); throw e; }) // bị giới hạn: nghỉ lâu trước lượt sau
    .finally(() => sleep(3000));
  gQueue = run.catch(() => {});
  return run;
}
async function gRpcRaw(svc, req) {
  const txt = await fetchText(`https://adstransparency.google.com/anji/_/rpc/${svc}?authuser=`, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'f.req=' + encodeURIComponent(JSON.stringify(req)),
  }, 2);
  return JSON.parse(txt);
}
async function googleAdvertiser(dev) {
  const j = await gRpc('SearchService/SearchSuggestions', { 1: dev, 2: 10, 3: 10 });
  const want = normDev(dev);
  const hit = (j['1'] || []).map((x) => x['1']).filter(Boolean).find((a) => normDev(a['1']) === want || normDev(a['1']).startsWith(want) || want.startsWith(normDev(a['1'])));
  return hit ? { id: hit['2'], name: hit['1'] } : null;
}
const FORMAT = { 1: 'IMAGE', 2: 'TEXT', 3: 'VIDEO' };
async function googleAds(adv) {
  const j = await gRpc('SearchService/SearchCreatives', { 2: 40, 3: { 13: { 1: [adv.id] } }, 7: { 1: 1, 2: 0, 3: 2840 } });
  const list = j['1'] || [];
  const out = list.map((c, n) => {
    const first = Number(c['6']?.['1'] || 0) * 1000, last = Number(c['7']?.['1'] || 0) * 1000;
    const img = c['3']?.['3']?.['2']?.match(/src="([^"]+)"/)?.[1] || null;
    return {
      id: `google:${c['2']}`, source: 'google', active: Date.now() - last <= 2 * DAY, page: c['12'] || adv.name,
      startDate: first ? iso(first) : null, endDate: last ? iso(last) : null, days: c['13'] || Math.max(1, Math.round((last - first) / DAY)),
      variants: 1, platforms: ['GOOGLE'], format: FORMAT[c['4']] || 'OTHER', cta: null, title: null, body: null, link: null,
      thumb: img, video: null, preview: c['3']?.['1']?.['4'] || null, imprRank: n + 1, imprTotal: list.length,
      libraryUrl: `https://adstransparency.google.com/advertiser/${adv.id}/creative/${c['2']}?region=US`,
    };
  });
  // lấy video YouTube của quảng cáo video
  await pool(out.filter((x) => x.format === 'VIDEO' && x.preview).slice(0, 25), 4, async (x) => {
    try {
      const js = await fetchText(x.preview, {}, 1);
      const yt = js.match(/(?:ytimg\.com\/vi\/|youtube\.com\/(?:embed\/|watch\?v=)|video_?id["':=\\]+)([\w-]{11})/);
      if (yt) { x.video = `https://www.youtube.com/watch?v=${yt[1]}`; x.link = x.video; x.thumb = `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`; }
    } catch { /* bỏ qua */ }
  });
  // số bản nhân = số quảng cáo dùng cùng video
  const count = {};
  for (const x of out) if (x.video) count[x.video] = (count[x.video] || 0) + 1;
  for (const x of out) { if (x.video) x.variants = count[x.video]; delete x.preview; }
  return out;
}

/* ---------- Meta (cần META_TOKEN) ---------- */
async function metaAds(title, dev, token) {
  const fields = 'id,page_name,ad_delivery_start_time,ad_delivery_stop_time,publisher_platforms,ad_creative_bodies,ad_creative_link_titles,ad_creative_link_captions';
  const url = `https://graph.facebook.com/v21.0/ads_archive?access_token=${token}&ad_type=ALL&ad_active_status=ALL`
    + `&ad_reached_countries=${encodeURIComponent(JSON.stringify(EU_COUNTRIES))}&search_terms=${encodeURIComponent(title)}`
    + `&search_type=KEYWORD_EXACT_PHRASE&fields=${fields}&limit=100`;
  const j = await fetchJSON(url, {}, 2);
  const want = coreTitle(title), wd = normDev(dev);
  const rows = (j.data || []).filter((a) => {
    const hay = normTitle(`${a.page_name} ${(a.ad_creative_link_titles || []).join(' ')} ${(a.ad_creative_link_captions || []).join(' ')}`);
    return hay.includes(want) || (wd && normDev(a.page_name).includes(wd));
  });
  const bodyCount = {};
  for (const a of rows) { const b = (a.ad_creative_bodies || [''])[0]; bodyCount[b] = (bodyCount[b] || 0) + 1; }
  return rows.map((a, n) => {
    const start = a.ad_delivery_start_time?.slice(0, 10), stop = a.ad_delivery_stop_time?.slice(0, 10) || null;
    const end = stop || iso(Date.now());
    return {
      id: `meta:${a.id}`, source: 'meta', active: !stop, page: a.page_name, startDate: start, endDate: end,
      days: start ? daysBetween(start, end) + 1 : 1, variants: bodyCount[(a.ad_creative_bodies || [''])[0]] || 1,
      platforms: (a.publisher_platforms || []).map((p) => p.toUpperCase()), format: 'AD', cta: null,
      title: (a.ad_creative_link_titles || [])[0] || null, body: (a.ad_creative_bodies || [])[0]?.slice(0, 220) || null, link: null,
      thumb: null, video: null, imprRank: n + 1, imprTotal: rows.length, libraryUrl: `https://www.facebook.com/ads/library/?id=${a.id}`,
    };
  });
}

/* ---------- TikTok (Commercial Content API chính thức, cần TIKTOK_CLIENT_KEY + TIKTOK_CLIENT_SECRET) ---------- */
let ttToken = null;
async function tiktokToken() {
  if (ttToken && ttToken.exp > Date.now()) return ttToken.v;
  const body = new URLSearchParams({ client_key: process.env.TIKTOK_CLIENT_KEY, client_secret: process.env.TIKTOK_CLIENT_SECRET, grant_type: 'client_credentials' });
  const j = JSON.parse(await fetchText('https://open.tiktokapis.com/v2/oauth/token/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body }, 2));
  if (!j.access_token) throw new Error(`không lấy được token: ${j.error_description || j.error || 'lỗi'}`);
  ttToken = { v: j.access_token, exp: Date.now() + ((j.expires_in || 7200) - 300) * 1000 };
  return ttToken.v;
}
const ymd = (t) => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
const fromYmd = (s) => (s ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : null);
async function tiktokAds(title, dev) {
  const token = await tiktokToken();
  const fields = 'ad.id,ad.first_shown_date,ad.last_shown_date,ad.status,ad.videos,ad.image_urls,ad.reach,advertiser.business_id,advertiser.business_name,advertiser.paid_for_by';
  const rows = [];
  let searchId = '';
  for (let page = 0; page < 3; page++) {
    const body = {
      filters: { ad_published_date_range: { min: ymd(Date.now() - 360 * DAY), max: ymd(Date.now()) }, country_code_list: EU_COUNTRIES },
      search_term: title.slice(0, 50), search_type: 'exact_phrase', max_count: 10, ...(searchId ? { search_id: searchId } : {}),
    };
    const j = JSON.parse(await fetchText(`https://open.tiktokapis.com/v2/research/adlib/ad/query/?fields=${fields}`, {
      method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body),
    }, 2));
    if (j.error?.code && j.error.code !== 'ok') throw new Error(`${j.error.code}: ${j.error.message}`);
    rows.push(...(j.data?.ads || []));
    searchId = j.data?.search_id || '';
    if (!(j.data?.has_more === true || j.data?.has_more === 'true') || !searchId) break;
    await sleep(1200);
  }
  const want = coreTitle(title), wd = normDev(dev);
  const keep = rows.filter((r) => { const n = normDev(r.advertiser?.business_name || r.advertiser?.paid_by || ''); return !wd || !n || n.includes(wd) || wd.includes(n) || normTitle(n).includes(want); });
  return keep.map((r, n) => {
    const a = r.ad || {};
    const start = fromYmd(a.first_shown_date), end = fromYmd(a.last_shown_date) || iso(Date.now());
    const video = a.videos?.[0]?.url || null;
    return {
      id: `tiktok:${a.id}`, source: 'tiktok', active: a.status === 'active', page: r.advertiser?.business_name || r.advertiser?.paid_by || null,
      startDate: start, endDate: end, days: start ? daysBetween(start, end) + 1 : 1, variants: (a.videos?.length || 0) + (a.image_urls?.length || 0) || 1,
      platforms: ['TIKTOK'], format: video ? 'VIDEO' : a.image_urls?.length ? 'IMAGE' : 'TEXT', cta: null, title: null,
      body: a.reach?.unique_users_seen ? `Tiếp cận ${a.reach.unique_users_seen} người dùng (EU)` : null, link: null,
      thumb: a.image_urls?.[0] || null, video, imprRank: n + 1, imprTotal: keep.length,
      libraryUrl: `https://library.tiktok.com/ads/detail/?ad_id=${a.id}`,
    };
  });
}

/* ---------- Ngắt nguồn khi lỗi liên tục (tránh gọi dồn khi bị chặn/giới hạn, và tránh ghi lỗi cho mọi game) ---------- */
const FATAL = {
  Meta: [/HTTP 40[03]|OAuthException|"code":\s*(10|190|200)\b|2332002|access token/i, 'Meta chưa cho phép truy cập Ad Library API (thường do tài khoản chưa xác minh danh tính tại facebook.com/ID, hoặc token hết hạn). Đã dừng gọi Meta trong lần chạy này.'],
  TikTok: [/token|unauthori[sz]ed|access_token|scope|permission|HTTP 40[13]/i, 'TikTok từ chối truy cập (ứng dụng chưa được duyệt hoặc khoá sai). Đã dừng gọi TikTok trong lần chạy này.'],
};
const STREAK = { Apple: 5, Google: 3, Meta: 3, TikTok: 3 };
function newSources() {
  return Object.fromEntries(['Apple', 'Google', 'Meta', 'TikTok'].map((k) => [k, { ok: 0, fail: 0, skipped: 0, streak: 0, stopped: null, lastError: null }]));
}
async function guarded(S, src, fn) {
  const st = S[src];
  if (st.stopped) { st.skipped++; return { skipped: true }; }
  try { const v = await fn(); st.ok++; st.streak = 0; return { v }; } catch (err) {
    const msg = err.message;
    st.fail++; st.streak++; st.lastError = msg.slice(0, 300);
    const f = FATAL[src];
    if (f && f[0].test(msg)) st.stopped = f[1];
    else if (st.streak >= STREAK[src]) st.stopped = /429/.test(msg)
      ? `${src} giới hạn tốc độ (HTTP 429) sau ${st.streak} lần liên tiếp. Đã dừng gọi ${src} ở lần chạy này; các game chưa quét sẽ được ưu tiên ở lần sau.`
      : `${src} lỗi ${st.streak} lần liên tiếp (${msg.slice(0, 80)}). Đã dừng gọi ${src} ở lần chạy này.`;
    return { err: msg };
  }
}

/* ---------- Điểm ---------- */
function scoreAll(items) {
  const maxV = {};
  for (const x of items) maxV[x.source] = Math.max(maxV[x.source] || 1, x.variants || 1);
  for (const x of items) {
    const parts = {
      days: Math.min(x.days || 0, 180) / 180,
      impressions: x.imprTotal > 1 ? 1 - (x.imprRank - 1) / x.imprTotal : 1,
      variants: Math.log1p(x.variants || 1) / Math.log1p(maxV[x.source]),
      platforms: Math.min((x.platforms || []).length, 5) / 5,
    };
    const s = Object.entries(AD_WEIGHTS).reduce((acc, [k, w]) => acc + w * parts[k], 0) * (x.active ? 1 : AD_STOPPED_FACTOR);
    x.parts = parts;
    x.score = Math.round(s * 100);
  }
}

export async function crawlAds(date, apps, chart) {
  const state = await readJSON('ads-state.json', { games: {}, adv: {}, seen: {}, items: {} });
  const token = process.env.META_TOKEN;
  const tiktok = !!(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET);
  // Chọn game để quét, ưu tiên game ĐÚNG HỒ SƠ (casual/puzzle, cơ chế làm được một mình, không phải NPH lớn):
  //  1) game mới đang tăng mạnh đúng hồ sơ, 2) game trong chart đúng hồ sơ, 3) một ít game top chart khác để tham khảo.
  const AIM = await readJSON('ai-mechanics.json', {});
  const mechOf = (k, t) => [...new Set([...mechanicsOf(t || ''), ...(AIM[k] || [])])];
  const ng = await readJSON('newgames.json', { items: [] });
  const info = {}; // key -> { t, d, i, rank, fit, mechs, src }
  for (const e of Object.values(chart.byKey)) {
    const a = apps[e.key]; if (!a || a.ng || !(e.rank <= 50 || (e.delta ?? 0) >= 10)) continue;
    const f = fitOf({ key: e.key, title: a.t, dev: a.d, genre: a.gn }, mechOf);
    info[e.key] = { t: a.t, d: a.d, i: a.i, rank: e.rank, ...f, src: 'chart' };
  }
  for (const x of ng.items || []) {
    if (x.momentum < 75 || info[x.key]) continue;
    const f = fitOf({ key: x.key, title: x.title, dev: x.dev, genre: x.genre }, mechOf);
    if (f.fit) info[x.key] = { t: x.title, d: x.dev, i: x.icon, rank: 200 - x.momentum, ...f, src: 'new' };
  }
  const byTitle = new Map();
  for (const [k, v] of Object.entries(info)) { const n = coreTitle(v.t); if (n && (!byTitle.has(n) || byTitle.get(n).v.rank > v.rank)) byTitle.set(n, { key: k, v }); }
  const all = [...byTitle.entries()].map(([n, { key, v }]) => ({ n, e: { key, rank: v.rank }, v, g: (state.games[n] ||= { key: n }) }));
  const order = (a, b) => (a.g.lastScan || '').localeCompare(b.g.lastScan || '') || a.e.rank - b.e.rank;
  const fitList = all.filter((x) => x.v.fit).sort(order);
  const other = all.filter((x) => !x.v.fit).sort(order);
  const nOther = Math.min(other.length, Math.round(AD_GAMES_PER_RUN * 0.2));
  const games = [...fitList.slice(0, AD_GAMES_PER_RUN - nOther), ...other.slice(0, nOther)];
  // cập nhật nhãn đúng hồ sơ / cơ chế cho mọi game đã biết (để web lọc)
  for (const x of all) Object.assign(x.g, { fit: x.v.fit, mechs: x.v.mechs, src: x.v.src });
  // tìm id App Store tương ứng theo tên
  const iosByTitle = {};
  for (const [k, a] of Object.entries(apps)) if (k.startsWith('ios:') && a.t) iosByTitle[coreTitle(a.t)] ||= k.slice(4);
  for (const x of ng.items || []) if (x.key.startsWith('ios:')) iosByTitle[coreTitle(x.title)] ||= x.key.slice(4);
  const advDone = new Set();
  const SRC = newSources();
  if (!token) SRC.Meta.stopped = 'chưa có META_TOKEN';
  if (!tiktok) SRC.TikTok.stopped = 'chưa có TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET';
  let scanned = 0;
  await pool(games, 3, async ({ n: name, e, v, g }) => {
    const a = { t: v.t, d: v.d, i: v.i };
    Object.assign(g, { name: a.t, store: e.key.split(':')[0], appId: e.key.split(':')[1], icon: a.i });
    const found = [];
    const errs = [];
    let skipped = false;
    const run = async (src, fn, clean = (m) => m) => {
      const r = await guarded(SRC, src, fn);
      if (r.skipped) { if (!/chưa có/.test(SRC[src].stopped)) skipped = true; return; }
      if (r.err) { errs.push(`${src}: ${clean(r.err)}`); return; }
      found.push(...r.v);
    };
    const iosId = e.key.startsWith('ios:') ? e.key.slice(4) : iosByTitle[name];
    if (iosId) await run('Apple', () => appleAds(iosId));
    const dn = normDev(a.d);
    if (a.d && !advDone.has(dn)) {
      advDone.add(dn);
      await run('Google', async () => {
        if (state.adv[dn] === undefined) state.adv[dn] = (await googleAdvertiser(a.d)) || null;
        const adv = state.adv[dn];
        return adv ? (await googleAds(adv)).map((x) => ({ ...x, gameName: `${adv.name} (mọi game)` })) : [];
      });
    }
    if (token) await run('Meta', () => metaAds(a.t, a.d, token), (m) => m.split(token).join('***').replace(/https:\/\/graph\.facebook\.com\S*/, '').trim());
    if (tiktok) await run('TikTok', () => tiktokAds(a.t, a.d), (m) => m.slice(0, 160));
    for (const x of found) {
      state.seen[x.id] ||= date;
      state.items[x.id] = { game: name, gameName: x.gameName || a.t, store: g.store, appId: g.appId, icon: a.i, fit: v.fit, mechs: v.mechs, byPub: !!x.gameName, ...x, firstSeen: state.seen[x.id] };
    }
    g.adCount = found.length;
    g.lastError = errs.length ? errs.join(' · ').slice(0, 300) : null;
    if (!skipped) g.lastScan = date; // nguồn nào bị dừng giữa chừng thì game giữ ưu tiên quét lại lần sau
    g.lastTry = date;
    scanned++;
  });
  for (const [k, v] of Object.entries(SRC)) log(`  · Quảng cáo ${k}: ${v.ok} ok, ${v.fail} lỗi, ${v.skipped} bỏ qua${v.stopped ? ` – ${v.stopped}` : ''}`);
  // dọn quảng cáo cũ
  for (const [id, x] of Object.entries(state.items)) if (!x.endDate || daysBetween(x.endDate, date) > 120) delete state.items[id];
  for (const id of Object.keys(state.seen)) if (!state.items[id] && daysBetween(state.seen[id], date) > 180) delete state.seen[id];
  const items = Object.values(state.items);
  for (const x of items) { const g = state.games[x.game]; if (g && x.fit === undefined) { x.fit = !!g.fit; x.mechs = g.mechs || []; } if (x.byPub === undefined) x.byPub = /\(mọi game\)$/.test(x.gameName || ''); }
  for (const x of items) x.isNew = daysBetween(x.firstSeen, date) <= 7;
  scoreAll(items);
  items.sort((a, b) => b.score - a.score);
  const sourceCounts = {};
  for (const x of items) sourceCounts[x.source] = (sourceCounts[x.source] || 0) + 1;
  await writeJSON('ads-state.json', state);
  await writeJSON('ads.json', {
    updated: date, total: items.length, items: items.slice(0, 3000), sourceStatus: SRC,
    games: Object.values(state.games).sort((a, b) => (a.name || a.key).localeCompare(b.name || b.key)),
    sources: { meta: 'Meta', tiktok: 'TikTok', apple: 'App Store', google: 'Google' }, sourceCounts, weights: AD_WEIGHTS, stoppedFactor: AD_STOPPED_FACTOR,
    meta: !!token, tiktok,
  });
  log(`  ✓ Quảng cáo: quét ${scanned} game, tổng ${items.length} quảng cáo (${Object.entries(sourceCounts).map(([k, v]) => `${k} ${v}`).join(', ')})`);
}
