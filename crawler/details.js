// Lấy chi tiết app (ngày phát hành, installs, số đánh giá, rating) để tính game mới & đà tăng.
import gplay from 'google-play-scraper';
import { NEW_GAME_DAYS, STAT_DAYS, DETAIL_REFRESH_DAYS, MAX_DETAIL_FETCH, HISTORY_DAYS, COUNTRIES } from './config.js';
import { fetchJSON, pool, log, daysBetween } from './lib.js';

function pushStat(app, date, installs, ratings) {
  const st = (app.st ||= []);
  if (st.length && st.at(-1)[0] === date) st.pop();
  st.push([date, installs ?? null, ratings ?? null]);
  if (st.length > STAT_DAYS) st.splice(0, st.length - STAT_DAYS);
}

const isNew = (a, date) => !a.rel || daysBetween(a.rel, date) <= NEW_GAME_DAYS;

// Rating trên Google Play (và cả số đánh giá trên App Store) khác nhau theo từng nước. Lấy cùng một nước cho mọi game
// thì mới so sánh được với nhau; game không phát hành ở đó mới dùng nước thấy trong bảng xếp hạng. Nước đã dùng lưu ở a.scc.
const RATING_COUNTRY = COUNTRIES[0].code;

async function gplayApp(appId, cc) {
  try { return { d: await gplay.app({ appId, country: RATING_COUNTRY, lang: 'en' }), scc: RATING_COUNTRY }; } catch (e) {
    if (!cc || cc === RATING_COUNTRY || !/404/.test(e.message)) throw e;
    return { d: await gplay.app({ appId, country: cc, lang: 'en' }), scc: cc };
  }
}

async function gplayDetails(date, apps) {
  const keys = Object.keys(apps).filter((k) => k.startsWith('gplay:'));
  const recent = (a) => a.last && daysBetween(a.last, date) <= 7;
  const never = keys.filter((k) => !apps[k].upd);
  const fresh = keys.filter((k) => apps[k].upd && apps[k].upd !== date && recent(apps[k]) && isNew(apps[k], date));
  const stale = keys.filter((k) => apps[k].upd && recent(apps[k]) && daysBetween(apps[k].upd, date) >= DETAIL_REFRESH_DAYS);
  // rating cũ còn lấy theo nước khác: làm mới dần (tối đa MAX_DETAIL_FETCH mỗi ngày)
  const wrongCc = keys.filter((k) => apps[k].upd && recent(apps[k]) && !apps[k].scc && !apps[k].gone && apps[k].cc && apps[k].cc !== RATING_COUNTRY);
  const todo = [...new Set([...never, ...fresh, ...stale, ...wrongCc])].slice(0, MAX_DETAIL_FETCH);
  log(`Chi tiết Google Play: ${todo.length} app (mới thấy ${never.length}, game mới ${fresh.length}, cần làm mới ${stale.length}, đổi nước rating ${wrongCc.length})`);
  let ok = 0;
  await pool(todo, 6, async (k) => {
    const a = apps[k];
    const appId = k.slice(6);
    try {
      const { d, scc } = await gplayApp(appId, a.cc);
      a.scc = scc;
      a.g = d.genreId; a.gn = d.genre; a.sm = (d.summary || d.description || '').replace(/\s+/g, ' ').slice(0, 180);
      a.ng = d.genreId && !String(d.genreId).startsWith('GAME') ? 1 : undefined; // không phải game
      if (d.released) { const t = Date.parse(d.released + ' UTC'); if (!isNaN(t)) a.rel = new Date(t).toISOString().slice(0, 10); }
      a.sc = d.score ? Math.round(d.score * 100) / 100 : a.sc;
      a.inst = d.maxInstalls; a.rv = d.ratings;
      a.d = d.developer || a.d; a.i = d.icon || a.i; a.di = d.developerId || a.di;
      a.upd = date;
      pushStat(a, date, d.maxInstalls, d.ratings);
      ok++;
    } catch (e) {
      if (/404/.test(e.message)) { a.upd = date; a.gone = 1; }
    }
  });
  log(`  ✓ ${ok}/${todo.length}`);
}

async function iosDetails(date, apps) {
  const keys = Object.keys(apps).filter((k) => k.startsWith('ios:') && apps[k].last && daysBetween(apps[k].last, date) <= 7);
  let ok = 0;
  const done = new Set();
  const lookup = async (cc, list) => {
    const batches = [];
    for (let i = 0; i < list.length; i += 150) batches.push(list.slice(i, i + 150));
    await pool(batches, 2, async (batch) => {
      const ids = batch.map((k) => k.slice(4)).join(',');
      const json = await fetchJSON(`https://itunes.apple.com/lookup?id=${ids}&country=${cc}`);
      for (const r of json.results || []) {
        const a = apps[`ios:${r.trackId}`];
        if (!a) continue;
        done.add(`ios:${r.trackId}`);
        // số đánh giá App Store tính riêng từng nước: đổi nước thì bỏ chuỗi số cũ, nếu không sẽ thành "tăng" giả
        if ((a.scc || a.cc || RATING_COUNTRY) !== cc) a.st = [];
        a.scc = cc;
        a.rel = r.releaseDate?.slice(0, 10) || a.rel;
        a.sc = r.averageUserRating ? Math.round(r.averageUserRating * 100) / 100 : a.sc;
        a.rv = r.userRatingCount; a.gn = r.primaryGenreName; a.gs = (r.genres || []).filter((x) => x && x !== "Games").slice(0, 4); a.sm = (r.description || '').replace(/\s+/g, ' ').slice(0, 180);
        a.ng = r.genreIds && !r.genreIds.includes('6014') ? 1 : undefined;
        a.d = r.sellerName || r.artistName || a.d; a.di = r.artistId ? String(r.artistId) : a.di;
        a.upd = date;
        pushStat(a, date, null, r.userRatingCount);
        ok++;
      }
    });
  };
  await lookup(RATING_COUNTRY, keys);
  const byCc = {};
  for (const k of keys) if (!done.has(k) && apps[k].cc && apps[k].cc !== RATING_COUNTRY) (byCc[apps[k].cc] ||= []).push(k);
  for (const [cc, list] of Object.entries(byCc)) await lookup(cc, list);
  log(`Chi tiết App Store: ${ok}/${keys.length}`);
}

export async function crawlDetails(date, apps) {
  await iosDetails(date, apps).catch((e) => log('iOS lookup lỗi', e.message));
  await gplayDetails(date, apps).catch((e) => log('gplay details lỗi', e.message));
  // dọn app lâu không xuất hiện
  for (const [k, a] of Object.entries(apps)) {
    if (a.last && daysBetween(a.last, date) > HISTORY_DAYS) delete apps[k];
  }
}
