// Thị trường theo thể loại + ma trận "thể loại × cơ chế" (tìm hướng lai) + nhãn thể loại cho mọi game (tags.json).
import { GENRES, MECH_GENRE, MECH_LIST, classify, CN_GENRE, steamGenre } from './genres.js';
import { MECHANICS } from './mechanics.js';

const MN = Object.fromEntries(MECHANICS.map((m) => [m.key, m.name]));
const GN = Object.fromEntries(GENRES.map((g) => [g.key, g.name]));
// "họ" thể loại: lai trong cùng họ (puzzle ↔ word ↔ card ↔ casual) không tính là hướng lai
const FAM = { puzzle: 'casual', casual: 'casual', arcade: 'casual', word: 'casual', card: 'casual', idle: 'idle', lifesim: 'lifesim', rpg: 'rpg', strategy: 'strategy', action: 'action', sport: 'sport', casino: 'casino', other: 'other' };

const dedupe = (arr) => { const seen = new Set(); return arr.filter((e) => { const n = String(e.t || '').toLowerCase().split(/[:\-–—|(]/)[0].trim(); if (!n || seen.has(n)) return false; seen.add(n); return true; }); };

export function buildGenreMarket({ apps, ng, ads, cn, steam = {}, info, mechOf, fitMap }) {
  // 1) nhãn cho từng game (đang/đã vào bảng xếp hạng + game mới)
  const tags = {};
  for (const [k, a] of Object.entries(apps)) {
    if (a.ng) continue;
    const t = classify({ title: a.t, storeGenres: [a.g, a.gn, ...(a.gs || [])].filter(Boolean), chartCats: [...(info[k]?.cats || [])], mechs: mechOf(k, a.t) });
    tags[k] = { ...t, f: fitMap[k] ? 1 : 0 };
  }
  for (const x of ng.items || []) {
    if (tags[x.key]) continue;
    const t = classify({ title: x.title, storeGenres: String(x.genre || '').split(',').map((s) => s.trim()).filter(Boolean), mechs: mechOf(x.key, x.title) });
    tags[x.key] = { ...t, f: fitMap[x.key] ? 1 : 0 };
  }

  // 2) thị trường theo thể loại
  const row = () => ({ top100: 0, top100c: 0, top100w: 0, us100: 0, any: 0, newGames: 0, hot: 0, studios: new Set(), ads: 0, examples: [] });
  const G = Object.fromEntries(GENRES.map((g) => [g.key, row()]));
  let tot100 = 0, totUs = 0;
  for (const [k, o] of Object.entries(info)) {
    const t = tags[k]; if (!t) continue;
    if (o.t100) { G[t.g].top100++; tot100++; }
    if (o.t100c) G[t.g].top100c++;
    if (o.t100w) G[t.g].top100w++;
    if (o.us100) { G[t.g].us100++; totUs++; }
    if (o.t100) for (const s of t.s) G[s].any++;
  }
  const ngList = ng.items || [];
  for (const x of ngList) {
    const t = tags[x.key]; if (!t) continue;
    const r = G[t.g]; r.newGames++; if (x.momentum >= 75) r.hot++; r.studios.add((x.dev || '').toLowerCase());
    if (x.momentum >= 90) r.examples.push(x.title);
  }
  for (const x of ads.items || []) { if (!x.active) continue; const t = tags[`${x.store}:${x.appId}`]; if (t) G[t.g].ads++; }
  const cnTop = (cn.aggregate || []).slice(0, 150);
  const cnCount = {};
  for (const g of cnTop) { const k = CN_GENRE[(g.genres || [])[0]] || 'other'; cnCount[k] = (cnCount[k] || 0) + 1; }
  const haveWeek = Object.values(info).some((o) => o.t100w);
  const genres = GENRES.map((g) => {
    const r = G[g.key];
    const usShare = totUs ? Math.round((r.us100 / totUs) * 1000) / 10 : 0;
    const cnShare = cnTop.length ? Math.round(((cnCount[g.key] || 0) / cnTop.length) * 1000) / 10 : 0;
    const hotRatio = r.newGames >= 5 ? r.hot / r.newGames : null;
    const flags = [];
    if (cnShare - usShare >= 5) flags.push('TQ đi trước');
    if (hotRatio != null && hotRatio >= 0.3) flags.push('game mới đang nóng');
    if (haveWeek && r.top100c - r.top100w >= 3) flags.push('đang tăng trong top 100');
    return {
      key: g.key, name: g.name, top100: r.top100, share: tot100 ? Math.round((r.top100 / tot100) * 1000) / 10 : 0, delta7: haveWeek ? r.top100c - r.top100w : null,
      hybrid: r.any, usShare, cnShare, newGames: r.newGames, hot: r.hot, hotRatio: hotRatio == null ? null : Math.round(hotRatio * 100), studios: r.studios.size, ads: r.ads,
      examples: r.examples.slice(0, 3), flags,
    };
  }).sort((a, b) => b.top100 - a.top100);

  // 3) ma trận thể loại × cơ chế: game có cơ chế X nhưng thuộc (hoặc lai với) thể loại Y
  const cells = {};
  const cell = (m, g) => (cells[`${m}|${g}`] ||= { mech: m, genre: g, charted: 0, top100: 0, newGames: 0, hot: 0, studios: new Set(), fit: 0, ex: [] });
  for (const [k, t] of Object.entries(tags)) {
    const o = info[k];
    for (const m of t.m) for (const g of [t.g, ...t.s]) {
      const c = cell(m, g);
      if (o?.best) { c.charted++; if (o.t100) c.top100++; c.ex.push({ t: apps[k]?.t, r: o.best.rank, key: k, f: t.f }); }
      if (t.f) c.fit++;
    }
  }
  for (const x of ngList) {
    const t = tags[x.key]; if (!t) continue;
    for (const m of t.m) for (const g of [t.g, ...t.s]) {
      const c = cell(m, g); c.newGames++; c.studios.add((x.dev || '').toLowerCase());
      if (x.momentum >= 75) { c.hot++; c.ex.push({ t: x.title, mom: x.momentum, key: x.key, ng: 1, f: t.f }); }
    }
  }
  const matrix = Object.values(cells).map((c) => ({
    mech: c.mech, mechName: MN[c.mech], genre: c.genre, genreName: GN[c.genre], cross: FAM[MECH_GENRE[c.mech]] !== FAM[c.genre],
    charted: c.charted, top100: c.top100, newGames: c.newGames, hot: c.hot, studios: c.studios.size, fit: c.fit,
    examples: dedupe(c.ex.sort((a, b) => (b.f || 0) - (a.f || 0) || (b.mom || 0) - (a.mom || 0) || (a.r || 999) - (b.r || 999))).slice(0, 4).map((e) => ({ title: e.t, key: e.key, ng: !!e.ng, fit: !!e.f })),
  })).filter((c) => c.charted || c.newGames);

  // 4) hướng lai đáng chú ý: cơ chế đem sang thể loại khác, có game mới tăng mạnh hoặc đã có chỗ trong top 100, ít studio
  const crossovers = matrix.filter((c) => c.cross && (c.hot >= 1 || c.top100 >= 2) && !['other', 'casino', 'sport', 'casual', 'arcade', 'lifesim'].includes(c.genre) && !['casino', 'lifesim'].includes(c.mech)
    && !(c.mech === 'idlerpg' && c.genre === 'rpg')) // idle RPG vốn đã là RPG, không phải hướng lai
    .map((c) => ({ ...c, score: c.hot * 3 + c.top100 * 1.5 + Math.min(c.charted, 10) * 0.3 - Math.max(0, c.studios - 5) * 0.4 }))
    .sort((a, b) => b.score - a.score).slice(0, 12)
    .map((c) => ({ ...c, label: `${c.mechName.split(' (')[0]} × ${c.genreName.split(' /')[0]}`, reason: [c.top100 ? `${c.top100} game trong top 100` : null, c.hot ? `${c.hot}/${c.newGames} game mới tăng mạnh` : null, `${c.studios} studio làm trong 60 ngày`].filter(Boolean).join(', ') }));

  const steamG = Object.fromEntries(Object.entries(steam.games || {}).map(([id, g]) => [id, steamGenre(g.tags || [])]).filter(([, g]) => g));
  return { tags, genres, matrix, crossovers, steamG, defs: { genres: GENRES, mechs: MECH_LIST, cn: CN_GENRE } };
}
