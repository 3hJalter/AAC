// Tình trạng từng nguồn dữ liệu: lần chạy tốt gần nhất, số lượng, số ngày lỗi liên tiếp.
import { readJSON, writeJSON, log } from './lib.js';

export async function buildHealth(date) {
  const meta = await readJSON('meta.json', {});
  const ng = await readJSON('newgames.json', null);
  const pubs = await readJSON('publishers.json', null);
  const ads = await readJSON('ads.json', null);
  const pl = await readJSON('playables.json', null);
  const cn = await readJSON('china.json', null);
  const steam = await readJSON('steam.json', null);
  const news = await readJSON('news.json', null);
  const vids = await readJSON('videos.json', null);
  const rv = await readJSON('reviews.json', null);
  const idx = await readJSON('reports/index.json', null);
  const report = idx?.dates?.[0] ? await readJSON(`reports/${idx.dates[0]}.json`, null) : null;
  const H = [];
  // state: ok | partial (có dữ liệu nhưng lấy thiếu) | blocked (cần bạn cấp quyền, crawler tự bật lại khi được) | error
  const add = (group, name, ok, count, error = null, optional = false, extra = {}) => H.push({ group, name, ok: !!ok, state: ok ? 'ok' : 'error', count: count ?? null, error: error ? String(error).slice(0, 240) : null, optional, ...extra });
  const NEED_ID = /chưa cho phép truy cập Ad Library|chưa xác minh danh tính/i;
  const partial = (src) => { const v = ads?.sourceStatus?.[src]; return v && v.ok && v.fail + v.skipped > 0.1 * (v.ok + v.fail + v.skipped) ? { state: 'partial', error: `Lấy được ${v.ok}/${v.ok + v.fail + v.skipped} game.${v.stopped ? ` ${v.stopped}` : ''}`.slice(0, 240) } : {}; };
  const lr = meta.lastRun || {};
  add('Bảng xếp hạng', 'Google Play + App Store', lr.ok > 0 && lr.ok >= 0.85 * (lr.ok + (lr.failed || 0)), lr.ok, lr.failed ? `${lr.failed} bảng lỗi: ${(lr.errors || [])[0] || ''}` : null);
  add('Game mới', 'Quét từ khoá + game tương tự', ng?.items?.length > 0, ng?.items?.length, ng?.errors?.[0]);
  const pe = (pubs?.publishers || []).filter((p) => p.lastError);
  add('Nhà phát hành', 'Tài khoản theo dõi', pubs && pe.length < (pubs.publishers?.length || 1) / 2, (pubs?.publishers?.length || 0) - pe.length, pe[0] ? `${pe.length} tài khoản lỗi: ${pe[0].lastError}` : null);
  const adErr = {};
  if (ads?.sourceStatus) { for (const [k, v] of Object.entries(ads.sourceStatus)) if (v.stopped && !/^chưa có/.test(v.stopped)) adErr[k] = v.stopped; else if (v.fail && !v.ok) adErr[k] = v.lastError; }
  else for (const g of ads?.games || []) for (const part of String(g.lastError || '').split(' · ')) { const s = part.split(':')[0]; if (part) (adErr[s] ||= part); }
  const sc = ads?.sourceCounts || {};
  add('Quảng cáo', 'Apple Ad Repository', sc.apple > 0, sc.apple || 0, adErr.Apple, false, sc.apple > 0 ? partial('Apple') : {});
  add('Quảng cáo', 'Google Ads Transparency', sc.google > 0, sc.google || 0, adErr.Google, false, sc.google > 0 ? partial('Google') : {});
  if (ads?.meta || adErr.Meta) add('Quảng cáo', 'Meta Ad Library', sc.meta > 0, sc.meta || 0, adErr.Meta, true, !sc.meta && NEED_ID.test(adErr.Meta || '') ? { state: 'blocked', action: { text: 'Xác minh danh tính tài khoản Facebook tạo token', url: 'https://www.facebook.com/ID' } } : {});
  if (ads?.tiktok || adErr.TikTok) add('Quảng cáo', 'TikTok Commercial Content', sc.tiktok > 0, sc.tiktok || 0, adErr.TikTok, true);
  for (const [k, v] of Object.entries(pl?.status || {})) add('Playable', k, typeof v === 'number' && v > 0, typeof v === 'number' ? v : 0, typeof v === 'number' ? null : v);
  for (const [k, v] of Object.entries(cn?.status || {})) add('Trung Quốc', k, typeof v === 'number' && v > 0, typeof v === 'number' ? v : 0, typeof v === 'number' ? null : v);
  if (cn) add('Trung Quốc', 'Tin ngành TQ', (cn.news || []).length > 0, (cn.news || []).length, (cn.news || []).length ? null : 'không lấy được tin');
  for (const [k, v] of Object.entries(steam?.status || {})) add('Steam', k, typeof v === 'number' && v > 0, typeof v === 'number' ? v : 0, typeof v === 'number' ? null : v);
  for (const [k, v] of Object.entries(news?.status || {})) add('Tin ngành', k, v === 'ok', null, v === 'ok' ? null : v, true);
  if (meta.features?.videos) add('Video', 'YouTube', vids && Object.keys(vids.videos || {}).length > 0, Object.keys(vids?.videos || {}).length, vids?.error, true);
  if (rv) add('Đánh giá', 'Review người chơi', Object.keys(rv.games || {}).length > 0, Object.keys(rv.games || {}).length, rv.error, true);
  const PR = { gplay: 'Nội dung review Google Play', ios: 'Nội dung review App Store', steam: 'Nội dung review Steam' };
  for (const [k, v] of Object.entries((await readJSON('rv/index.json', {})).status || {})) add('Đánh giá', PR[k], v.ok > 0 || !v.fail, v.ok, v.fail ? `${v.fail} game lỗi: ${v.error}` : null, true, v.ok && v.fail > 0.1 * (v.ok + v.fail) ? { state: 'partial' } : {});
  const fd = report?.focus?.directions || [];
  if (fd.length && meta.features?.ai) add('AI', 'Mổ xẻ hướng của tuần', fd.every((d) => d.ai), fd.filter((d) => d.ai).length, fd.find((d) => d.aiError)?.aiError, true);

  const prev = await readJSON('health.json', { items: [] });
  const prevBy = Object.fromEntries((prev.items || []).map((x) => [`${x.group}|${x.name}`, x]));
  for (const x of H) {
    const p = prevBy[`${x.group}|${x.name}`] || {};
    x.lastOk = x.ok ? date : p.lastOk || null;
    x.failDays = x.ok ? 0 : (p.lastRunDate === date ? p.failDays || 1 : (p.failDays || 0) + 1);
    x.lastRunDate = date;
  }
  await writeJSON('health.json', { updated: date, items: H });
  const bad = H.filter((x) => !x.ok);
  log(`  ✓ Tình trạng nguồn: ${H.filter((x) => x.state === 'ok').length}/${H.length} ổn${bad.length ? `, lỗi: ${bad.map((x) => x.name).join(', ')}` : ''}`);
  return H;
}
