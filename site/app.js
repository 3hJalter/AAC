/* Chart Tracker – giao diện tĩnh, đọc dữ liệu JSON do crawler xuất ra trong ./data */
(() => {
  'use strict';

  /* ================= Trạng thái ================= */
  const DEFAULT = {
    tab: 'overview', cc: 'us', cmp: 1, store: 'all', genre: 'all', hideNG: true,
    ov: { sort: 'delta' },
    chart: { store: 'gplay', cat: 'all', coll: 'free', move: 'all', win: 30, sort: 'rank', q: '' },
    pub: { store: 'all', win: 30, sort: 'games', q: '' },
    ng: { win: 30, store: 'all', cat: 'all', scale: 0, rating: 0, sort: 'mom', hideCharted: false },
    ads: { run: 0, onlyNew: false, onlyActive: true, sort: 'active' },
    vid: { game: '', sort: 'views', q: '' },
    cn: { list: 'hot' },
    steam: { list: 'top_sellers', puzzle: false },
    news: { tag: '', src: '', q: '' },
  };
  let S;
  try { S = deepMerge(structuredClone(DEFAULT), JSON.parse(localStorage.getItem('ct-state') || '{}')); } catch { S = structuredClone(DEFAULT); }
  const save = () => { try { localStorage.setItem('ct-state', JSON.stringify(S)); } catch {} };
  const more = {};
  function deepMerge(a, b) { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] ? deepMerge(a[k], b[k]) : b[k]; return a; }
  const getP = (p) => p.split('.').reduce((o, k) => o?.[k], S);
  const setP = (p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], S)[last] = v; save(); };

  const TABS = [
    ['overview', 'Tổng quan'], ['digest', 'Tóm tắt'], ['chart', 'Bảng xếp hạng'], ['pubs', 'Nhà phát hành'], ['news', 'Tin ngành'],
    ['newgames', 'Game mới'], ['ads', 'Quảng cáo'], ['playable', 'Playable'], ['china', 'Trung Quốc'], ['steam', 'Steam'],
  ];
  const GLOBAL_TABS = ['overview', 'digest', 'chart', 'pubs', 'newgames'];

  /* ================= Dữ liệu ================= */
  const D = { hist: {}, cache: {} };
  const ver = () => D.meta?.lastRun?.finished || '';
  async function load(p) {
    if (D.cache[p] !== undefined) return D.cache[p];
    try {
      const r = await fetch(`data/${p}?v=${encodeURIComponent(ver())}`);
      D.cache[p] = r.ok ? await r.json() : null;
    } catch { D.cache[p] = null; }
    return D.cache[p];
  }
  async function hist(cc) {
    if (!D.hist[cc]) D.hist[cc] = (await load(`history/${cc}.json`)) || { dates: [], charts: {} };
    return D.hist[cc];
  }

  /* ================= Tiện ích ================= */
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => n == null || isNaN(n) ? '–' : n >= 1e9 ? (n / 1e9).toFixed(1).replace('.0', '') + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + 'K' : String(Math.round(n));
  const dmy = (d) => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '–';
  const dm = (d) => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
  const daysAgo = (d, ref) => Math.round((Date.parse(ref) - Date.parse(d)) / 86400e3);
  const store = (k) => k.slice(0, k.indexOf(':'));
  const STORE_NAME = { gplay: 'Google Play', ios: 'App Store' };
  const COLORS = ['#2f6bff', '#12a150', '#e8590c', '#b25dff', '#d6336c', '#0ca5b0', '#c27b00', '#5c7cfa', '#868e96', '#37b24d', '#f03e3e', '#7048e8', '#1098ad', '#f59f00'];
  const OPTS = {};

  function sel(path, opts, label) {
    OPTS[path] = opts;
    const cur = getP(path);
    const h = `<select data-k="${path}">${opts.map(([v, l], i) => `<option value="${i}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    return label ? `<label class="field"><span>${esc(label)}</span>${h}</label>` : h;
  }
  function seg(path, opts, label) {
    OPTS[path] = opts;
    const cur = getP(path);
    const h = `<div class="seg">${opts.map(([v, l], i) => `<button data-k="${path}" data-i="${i}" class="${v === cur ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
    return label ? `<div class="field"><span>${esc(label)}</span>${h}</div>` : h;
  }
  const chk = (path, label) => `<label class="chk"><input type="checkbox" data-k="${path}" ${getP(path) ? 'checked' : ''}> ${esc(label)}</label>`;
  const search = (path, ph) => `<label class="field"><span>Tìm</span><input type="search" data-k="${path}" value="${esc(getP(path))}" placeholder="${esc(ph)}"></label>`;
  const icon = (src, cls = '') => `<img class="icon ${cls}" loading="lazy" src="${esc(src || '')}" alt="" onerror="this.style.visibility='hidden'">`;
  const moreBtn = (id, total, shown) => total > shown ? `<div class="more"><button class="btn" data-more="${id}">Xem thêm (${total - shown})</button></div>` : '';
  const lim = (id, def) => more[id] || def;

  function spark(vals, { w = 110, h = 28, invert = true, max = 200 } = {}) {
    const pts = vals.map((v, i) => [i, v]).filter(([, v]) => v);
    if (pts.length < 2) return '';
    const n = vals.length - 1 || 1;
    const lo = invert ? 1 : Math.min(...pts.map((p) => p[1])), hi = invert ? max : Math.max(...pts.map((p) => p[1]));
    const y = (v) => invert ? 2 + ((v - 1) / (max - 1)) * (h - 4) : h - 2 - ((v - lo) / ((hi - lo) || 1)) * (h - 4);
    let d = '', prev = -2;
    for (const [i, v] of pts) { d += `${i === prev + 1 ? 'L' : 'M'}${(i / n * (w - 2) + 1).toFixed(1)},${y(v).toFixed(1)}`; prev = i; }
    return `<svg class="spark" width="${w}" height="${h}"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="1.5"/></svg>`;
  }

  function lineChart(series, dates, { h = 260, max = 200, invert = true } = {}) {
    const w = 860, pl = 34, pr = 10, pt = 10, pb = 22;
    const n = dates.length - 1 || 1;
    const all = series.flatMap((s) => s.vals.filter(Boolean));
    const top = invert ? 1 : 0, bot = invert ? Math.min(max, Math.max(...all, 10)) : Math.max(...all, 1);
    const x = (i) => pl + (i / n) * (w - pl - pr);
    const y = (v) => invert ? pt + ((v - top) / (bot - top || 1)) * (h - pt - pb) : h - pb - (v / bot) * (h - pt - pb);
    let g = '';
    const ticks = invert ? [1, Math.round(bot / 4), Math.round(bot / 2), Math.round(bot * 3 / 4), bot] : [0, bot / 2, bot];
    for (const t of ticks) g += `<line x1="${pl}" x2="${w - pr}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${pl - 4}" y="${y(t) + 3}" text-anchor="end">${invert ? '#' + t : fmt(t)}</text>`;
    const step = Math.max(1, Math.ceil(dates.length / 8));
    dates.forEach((d, i) => { if ((i % step === 0 && dates.length - 1 - i >= step / 2) || i === dates.length - 1) g += `<text x="${x(i)}" y="${h - 6}" text-anchor="middle">${dm(d)}</text>`; });
    series.forEach((s, si) => {
      let d = '', prev = -2;
      s.vals.forEach((v, i) => { if (!v) return; d += `${i === prev + 1 ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; prev = i; });
      g += `<path d="${d}" fill="none" stroke="${COLORS[si % COLORS.length]}" stroke-width="2"><title>${esc(s.name)}</title></path>`;
      const last = s.vals.map((v, i) => [v, i]).filter(([v]) => v).pop();
      if (last) g += `<circle cx="${x(last[1])}" cy="${y(last[0])}" r="3" fill="${COLORS[si % COLORS.length]}"><title>${esc(s.name)}: ${last[0]}</title></circle>`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" width="100%">${g}</svg><div class="legend">${series.map((s, i) => `<span><i style="background:${COLORS[i % COLORS.length]}"></i>${esc(s.name)}</span>`).join('')}</div>`;
  }

  /* ================= Mô hình bảng xếp hạng ================= */
  function chartLabel(ck) {
    const [st, cat, coll] = ck.split('.');
    const c = D.meta.categories.find((x) => x.key === cat)?.name || cat;
    const l = D.meta.collections.find((x) => x.key === coll)?.name || coll;
    return `${STORE_NAME[st]} · ${c} · ${l}`;
  }
  function orderedCharts(h) {
    const keys = [];
    for (const s of D.meta.stores) for (const c of D.meta.categories) for (const l of D.meta.collections) {
      const k = `${s.key}.${c.key}.${l.key}`;
      if (h.charts[k]) keys.push(k);
    }
    return keys;
  }
  function idx(h, cmpDays = S.cmp) {
    const i = h.dates.length - 1;
    if (i < 1) return { i, j: -1 };
    const target = new Date(Date.parse(h.dates[i]) - cmpDays * 86400e3).toISOString().slice(0, 10);
    let j = -1;
    for (let k = i - 1; k >= 0; k--) if (h.dates[k] <= target) { j = k; break; }
    if (j < 0) j = 0;
    return { i, j };
  }
  // genre theo quốc gia hiện tại
  function genreCtx(h) {
    if (h._g) return h._g;
    const puzzle = new Set();
    for (const [ck, ch] of Object.entries(h.charts)) if (ck.includes('.puzzle.')) for (const k of Object.keys(ch)) puzzle.add(k);
    const cache = {};
    h._g = (k) => (k in cache ? cache[k] : (cache[k] = window.genreOf(D.apps[k]?.t, puzzle.has(k))));
    return h._g;
  }
  function passes(h, k, storeFilter = S.store) {
    const a = D.apps[k];
    if (S.hideNG && a?.ng) return false;
    if (storeFilter !== 'all' && store(k) !== storeFilter) return false;
    if (S.genre === 'all') return true;
    const g = genreCtx(h)(k);
    return S.genre === 'puzzle' ? !!g : g === S.genre;
  }
  function entries(h, ck, i, j) {
    const out = [];
    for (const [k, arr] of Object.entries(h.charts[ck] || {})) {
      const now = arr[i] || 0, prev = j >= 0 ? arr[j] || 0 : 0;
      if (now || prev) out.push({ k, ck, now, prev, delta: now && prev ? prev - now : null, isNew: !!now && !prev && j >= 0, arr });
    }
    return out;
  }
  function momentum(a) {
    const st = a?.st;
    if (!st || st.length < 2) return null;
    const last = st[st.length - 1];
    let base = st[0];
    for (let x = st.length - 2; x >= 0; x--) { if (daysAgo(st[x][0], last[0]) >= 7) { base = st[x]; break; } }
    const days = daysAgo(base[0], last[0]);
    if (!days || last[2] == null || base[2] == null) return null;
    return (last[2] - base[2]) / days;
  }
  const normDev = (s) => (s || '').toLowerCase().replace(/[.,()™®"']/g, ' ')
    .replace(/\b(ltd|limited|llc|l\.l\.c|inc|gmbh|co|corp|corporation|pte|sa|srl|ab|oy|as|bv|b\.v|plc|sas|kft|jsc|company|technology|technologies|tech|games?|studios?)\b/g, ' ')
    .replace(/\s+/g, ' ').trim() || (s || '').toLowerCase();

  /* ================= Khung & thanh lọc chung ================= */
  function renderTabs() {
    $('#tabs').innerHTML = TABS.map(([k, n]) => `<a href="#/${k}" class="${S.tab === k ? 'on' : ''}">${n}</a>`).join('');
  }
  function renderStatus() {
    const m = D.meta;
    const lr = m.lastRun || {};
    const t = lr.finished ? new Date(lr.finished).toLocaleString('vi-VN') : '–';
    const bits = [];
    if (m.mock) bits.push('<span class="badge-mock">DỮ LIỆU MẪU</span>');
    bits.push(`Cập nhật: ${esc(t)}`);
    if (lr.failed) bits.push(`<span class="down">${lr.failed} bảng lỗi</span>`);
    if (m.repo) bits.push(`<a class="btn" target="_blank" rel="noopener" href="https://github.com/${esc(m.repo)}/actions/workflows/daily.yml">Cập nhật ngay ↗</a>`);
    $('#status').innerHTML = bits.join(' · ');
  }
  async function renderGlobal() {
    if (!GLOBAL_TABS.includes(S.tab)) { $('#globalbar').innerHTML = ''; return; }
    const h = await hist(S.cc);
    const { i, j } = idx(h);
    const g = genreCtx(h);
    const counts = { all: 0, puzzle: 0 };
    const seen = new Set();
    for (const ch of Object.values(h.charts)) for (const [k, arr] of Object.entries(ch)) {
      if (!arr[i] || seen.has(k)) continue;
      seen.add(k);
      if (S.hideNG && D.apps[k]?.ng) continue;
      counts.all++;
      const gg = g(k);
      if (gg) { counts.puzzle++; counts[gg] = (counts[gg] || 0) + 1; }
    }
    const chips = [['all', 'Mọi game'], ['puzzle', 'Tất cả puzzle'], ...window.GENRES.map(([k, n]) => [k, n]), ['other', 'Puzzle khác']];
    const cmpOpts = [[1, '1 ngày trước'], [3, '3 ngày trước'], [7, '7 ngày trước'], [30, '30 ngày trước']];
    $('#globalbar').innerHTML = `
      <div class="filters" style="margin:0">
        ${sel('cc', D.meta.countries.map((c) => [c.code, c.name]), 'Quốc gia')}
        ${S.tab !== 'newgames' ? seg('cmp', cmpOpts, 'So với' + (j >= 0 ? ` (${dmy(h.dates[j])})` : '')) : ''}
        ${!['chart', 'newgames'].includes(S.tab) ? seg('store', [['all', 'Cả hai store'], ['gplay', 'Google Play'], ['ios', 'App Store']], 'Store') : ''}
        ${chk('hideNG', 'Ẩn app không phải game')}
      </div>
      <div class="chips"><span class="lbl">Kiểu game <span title="Đoán theo tên game">ⓘ</span></span>
        ${chips.map(([k, n]) => `<button class="chip ${S.genre === k ? 'on' : ''}" data-k="genre" data-v="${k}">${esc(n)}<b>${counts[k] || 0}</b></button>`).join('')}
      </div>`;
  }

  /* ================= Thẻ game ================= */
  function gameCard(k, { delta, from, to, isNew, badges = [], extra = '' }) {
    const a = D.apps[k] || {};
    const g = D.hist[S.cc] ? genreCtx(D.hist[S.cc])(k) : null;
    const mv = isNew ? `<span class="pill nw">MỚI</span><div class="rk">#${to}</div>`
      : `<div class="delta ${delta >= 0 ? 'up' : 'down'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}</div><div class="rk">#${from} → #${to}</div>`;
    return `<div class="card game" data-app="${esc(k)}">
      ${icon(a.i)}
      <div><div class="gt">${esc(a.t || k)}</div><div class="gd">${esc(a.d || '')}</div>
        ${g ? `<span class="tag">${esc(window.GENRE_NAME[g])}</span>` : ''}${a.ng ? '<span class="tag warn">Không phải game</span>' : ''}${extra}
        ${badges.length ? `<div class="badges">${badges.join('')}</div>` : ''}</div>
      <div class="mv">${mv}</div></div>`;
  }

  /* ================= Tab: Tổng quan ================= */
  async function vOverview() {
    const h = await hist(S.cc);
    if (h.dates.length < 2) return emptyHist(h);
    const { i, j } = idx(h);
    const all = orderedCharts(h).flatMap((ck) => entries(h, ck, i, j)).filter((e) => passes(h, e.k));
    const weight = (e) => e.delta * (1 + (200 - e.now) / 200);
    const sortFn = S.ov.sort === 'weighted' ? (a, b) => weight(b) - weight(a) : (a, b) => b.delta - a.delta;
    const climbers = all.filter((e) => e.delta >= 10).sort(sortFn);
    const fallers = all.filter((e) => e.now && e.delta <= -20).sort((a, b) => a.delta - b.delta);
    const newcomers = all.filter((e) => e.isNew && e.now <= 50).sort((a, b) => a.now - b.now);
    const byApp = {};
    for (const e of all) if (e.delta >= 10 || e.isNew) (byApp[e.k] ||= []).push(e);
    const multi = Object.entries(byApp).filter(([, es]) => es.length >= 2)
      .sort((a, b) => b[1].length - a[1].length || Math.max(...b[1].map((e) => e.delta || 0)) - Math.max(...a[1].map((e) => e.delta || 0)));
    const badge = (e) => `<span>${esc(chartLabel(e.ck))} ${e.isNew ? '<span class="nw">mới #' + e.now + '</span>' : '<span class="up">▲' + e.delta + '</span>'}</span>`;
    const best = (es) => es.filter((e) => !e.isNew).sort((a, b) => b.delta - a.delta)[0] || es[0];
    const L = { m: lim('ov-m', 24), c: lim('ov-c', 36), n: lim('ov-n', 24), f: lim('ov-f', 12) };
    return `
      <div class="filters">${seg('ov.sort', [['delta', 'Theo số bậc tăng'], ['weighted', 'Ưu tiên hạng cao']], 'Sắp xếp')}</div>
      <div class="section"><h2>Nổi bật trên nhiều bảng <span class="tag gray">${multi.length}</span></h2>
        <p class="desc">Game vừa tăng mạnh hoặc mới vào top ở từ 2 bảng trở lên: tín hiệu trend mạnh nhất.</p>
        <div class="grid">${multi.slice(0, L.m).map(([k, es]) => { const b = best(es); return gameCard(k, { delta: b.delta, from: b.prev, to: b.now, isNew: b.isNew, badges: es.map(badge) }); }).join('') || '<div class="empty">Không có.</div>'}</div>
        ${moreBtn('ov-m', multi.length, L.m)}</div>
      <div class="section"><h2>Tăng hạng mạnh <span class="tag gray">${climbers.length}</span></h2><p class="desc">Tăng từ 10 bậc trở lên.</p>
        <div class="grid">${climbers.slice(0, L.c).map((e) => gameCard(e.k, { delta: e.delta, from: e.prev, to: e.now, badges: [`<span>${esc(chartLabel(e.ck))}</span>`] })).join('') || '<div class="empty">Không có.</div>'}</div>
        ${moreBtn('ov-c', climbers.length, L.c)}</div>
      <div class="section"><h2>Mới vào top 50 <span class="tag gray">${newcomers.length}</span></h2><p class="desc">Không có trong bảng ở ngày so sánh.</p>
        <div class="grid">${newcomers.slice(0, L.n).map((e) => gameCard(e.k, { isNew: true, to: e.now, badges: [`<span>${esc(chartLabel(e.ck))}</span>`] })).join('') || '<div class="empty">Không có.</div>'}</div>
        ${moreBtn('ov-n', newcomers.length, L.n)}</div>
      <div class="section"><h2>Rớt hạng mạnh <span class="tag gray">${fallers.length}</span></h2><p class="desc">Giảm từ 20 bậc trở lên.</p>
        <div class="grid">${fallers.slice(0, L.f).map((e) => gameCard(e.k, { delta: e.delta, from: e.prev, to: e.now, badges: [`<span>${esc(chartLabel(e.ck))}</span>`] })).join('') || '<div class="empty">Không có.</div>'}</div>
        ${moreBtn('ov-f', fallers.length, L.f)}</div>`;
  }
  function emptyHist(h) {
    return `<div class="note">Chưa đủ dữ liệu để so sánh (cần ít nhất 2 ngày crawl; hiện có ${h.dates.length}). Hãy đợi lần chạy tiếp theo, hoặc chạy <code>npm run mock</code> để xem thử với dữ liệu mẫu.</div>`;
  }

  /* ================= Tab: Tóm tắt ================= */
  async function vDigest() {
    const h = await hist(S.cc);
    if (h.dates.length < 2) return emptyHist(h);
    const { i, j } = idx(h);
    const g = genreCtx(h);
    const charts = orderedCharts(h);
    const all = charts.flatMap((ck) => entries(h, ck, i, j)).filter((e) => passes(h, e.k));
    const uniq = new Set(all.filter((e) => e.now).map((e) => e.k));
    const climbers = all.filter((e) => e.delta >= 10);
    const newTop50 = all.filter((e) => e.isNew && e.now <= 50);
    const freshGames = [...uniq].filter((k) => D.apps[k]?.rel && daysAgo(D.apps[k].rel, h.dates[i]) <= 30);
    // đếm kiểu game trong top 100 các bảng miễn phí theo từng ngày
    const freeCharts = charts.filter((ck) => ck.endsWith('.free') && (S.store === 'all' || ck.startsWith(S.store)));
    const span = Math.min(30, h.dates.length);
    const series = {};
    for (let d = i - span + 1; d <= i; d++) {
      const seen = new Set();
      for (const ck of freeCharts) for (const [k, arr] of Object.entries(h.charts[ck])) {
        if (!arr[d] || arr[d] > 100 || seen.has(k) || (S.hideNG && D.apps[k]?.ng)) continue;
        seen.add(k);
        const gg = g(k); if (!gg) continue;
        (series[gg] ||= new Array(span).fill(0))[d - (i - span + 1)]++;
      }
    }
    const jj = j - (i - span + 1);
    const rows = Object.entries(series).map(([k, s]) => ({ k, now: s[span - 1], prev: jj >= 0 ? s[jj] : s[0], s })).sort((a, b) => b.now - a.now);
    const maxNow = Math.max(1, ...rows.map((r) => r.now));
    const risingG = [...rows].sort((a, b) => (b.now - b.prev) - (a.now - a.prev)).filter((r) => r.now - r.prev > 0).slice(0, 3);
    const pubCount = {};
    for (const e of climbers) { const d = D.apps[e.k]?.d; if (d) (pubCount[normDev(d)] ||= { name: d, n: 0, games: new Set() }).n++, pubCount[normDev(d)].games.add(D.apps[e.k].t); }
    const topPubs = Object.values(pubCount).sort((a, b) => b.n - a.n).slice(0, 3);
    const byApp = {};
    for (const e of all) if (e.delta >= 10 || e.isNew) (byApp[e.k] ||= []).push(e);
    const multi = Object.entries(byApp).filter(([, es]) => es.length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 3);
    const bestNew = freshGames.map((k) => ({ k, best: Math.min(...charts.map((ck) => h.charts[ck][k]?.[i] || 999)) })).sort((a, b) => a.best - b.best)[0];
    const bullets = [];
    if (risingG.length) bullets.push(`Kiểu game đang lên trong top 100 miễn phí: ${risingG.map((r) => `<b>${esc(window.GENRE_NAME[r.k])}</b> (${r.prev} → ${r.now} game)`).join(', ')}.`);
    if (multi.length) bullets.push(`Tín hiệu mạnh nhất (lên ở nhiều bảng): ${multi.map(([k, es]) => `<a href="#" data-app="${esc(k)}">${esc(D.apps[k]?.t)}</a> (${es.length} bảng)`).join(', ')}.`);
    if (topPubs.length) bullets.push(`Nhà phát hành có nhiều lượt tăng hạng nhất: ${topPubs.map((p) => `<b>${esc(p.name)}</b> (${p.n} lượt, ${p.games.size} game)`).join(', ')}.`);
    if (bestNew) bullets.push(`Game mới phát hành (≤ 30 ngày) có hạng tốt nhất: <a href="#" data-app="${esc(bestNew.k)}">${esc(D.apps[bestNew.k]?.t)}</a> – hạng #${bestNew.best}, phát hành ${dmy(D.apps[bestNew.k].rel)}.`);
    bullets.push(`So sánh ngày ${dmy(h.dates[i])} với ${dmy(h.dates[j])} tại ${esc(D.meta.countries.find((c) => c.code === S.cc)?.name)}.`);
    return `
      <div class="kpis">
        <div class="card kpi"><div class="v">${uniq.size}</div><div class="l">Game trong các bảng hôm nay</div></div>
        <div class="card kpi"><div class="v up">${climbers.length}</div><div class="l">Lượt tăng ≥ 10 bậc</div></div>
        <div class="card kpi"><div class="v nw">${newTop50.length}</div><div class="l">Lượt mới vào top 50</div></div>
        <div class="card kpi"><div class="v">${freshGames.length}</div><div class="l">Game phát hành ≤ 30 ngày đang trong bảng</div></div>
        <div class="card kpi"><div class="v">${Object.keys(byApp).filter((k) => byApp[k].length >= 2).length}</div><div class="l">Game lên ở ≥ 2 bảng</div></div>
      </div>
      <div class="section card"><h2 style="margin-top:0">Điểm chính</h2><ul class="summary">${bullets.map((b) => `<li>${b}</li>`).join('')}</ul></div>
      <div class="section"><h2>Kiểu game trong top 100 miễn phí</h2><p class="desc">Số game duy nhất theo kiểu (đoán theo tên), gộp các bảng miễn phí${S.store !== 'all' ? ' của ' + STORE_NAME[S.store] : ''}. Biểu đồ nhỏ: ${span} ngày gần nhất.</p>
        <table><thead><tr><th>Kiểu game</th><th class="num">Hiện tại</th><th class="num">Ngày so sánh</th><th class="num">Thay đổi</th><th style="width:30%"></th><th>Xu hướng</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${esc(window.GENRE_NAME[r.k])}</td><td class="num">${r.now}</td><td class="num">${r.prev}</td>
          <td class="num ${r.now > r.prev ? 'up' : r.now < r.prev ? 'down' : ''}">${r.now - r.prev > 0 ? '+' : ''}${r.now - r.prev}</td>
          <td><div class="bar" style="width:${(r.now / maxNow * 100).toFixed(0)}%"></div></td><td>${spark(r.s, { invert: false })}</td></tr>`).join('')}
        </tbody></table></div>`;
  }

  /* ================= Tab: Bảng xếp hạng ================= */
  async function vChart() {
    const h = await hist(S.cc);
    if (!h.dates.length) return emptyHist(h);
    const C = S.chart;
    const ck = `${C.store}.${C.cat}.${C.coll}`;
    const { i, j } = idx(h);
    const catOpts = D.meta.categories.filter((c) => c[C.store]).map((c) => [c.key, c.name]);
    const filters = `<div class="filters">
      ${seg('chart.store', [['gplay', 'Google Play'], ['ios', 'App Store']], 'Store')}
      ${sel('chart.cat', catOpts, 'Danh mục')}
      ${seg('chart.coll', D.meta.collections.map((c) => [c.key, c.name]), 'Bảng')}
      ${seg('chart.move', [['all', 'Tất cả'], ['up', 'Đang tăng'], ['down', 'Đang giảm'], ['new', 'Mới vào']], 'Biến động')}
      ${sel('chart.win', [[7, '7 ngày'], [14, '14 ngày'], [30, '30 ngày'], [60, '60 ngày'], [90, '90 ngày'], [120, '120 ngày']], 'Khoảng thời gian')}
      ${sel('chart.sort', [['rank', 'Hạng hiện tại'], ['delta', 'Thay đổi hạng'], ['score', 'Điểm tổng hợp'], ['days', 'Số ngày trong bảng'], ['best', 'Hạng tốt nhất']], 'Sắp xếp')}
      ${search('chart.q', 'Tên game, NPH…')}</div>`;
    if (!h.charts[ck]) return filters + `<div class="empty">Không có bảng này (App Store không có danh mục Casual).</div>`;
    const W = Math.min(C.win, h.dates.length), w0 = i - W + 1;
    const q = C.q.trim().toLowerCase();
    let rows = entries(h, ck, i, j).filter((e) => e.now && passes(h, e.k, 'all')).map((e) => {
      const win = e.arr.slice(w0, i + 1);
      while (win.length < W) win.push(0);
      const on = win.filter(Boolean);
      const days = on.length, best = on.length ? Math.min(...on) : 0;
      const score = Math.round((201 - e.now) * 0.5 + Math.max(e.delta || 0, 0) + (days / W) * 40 + (e.isNew ? 15 : 0));
      return { ...e, win, days, best, score };
    });
    if (C.move === 'up') rows = rows.filter((r) => r.delta > 0);
    if (C.move === 'down') rows = rows.filter((r) => r.delta < 0);
    if (C.move === 'new') rows = rows.filter((r) => r.isNew);
    if (q) rows = rows.filter((r) => `${D.apps[r.k]?.t} ${D.apps[r.k]?.d}`.toLowerCase().includes(q));
    const sorters = { rank: (a, b) => a.now - b.now, delta: (a, b) => (b.delta ?? 999) - (a.delta ?? 999), score: (a, b) => b.score - a.score, days: (a, b) => b.days - a.days || a.now - b.now, best: (a, b) => a.best - b.best };
    rows.sort(sorters[C.sort] || sorters.rank);
    const L = lim('chart', 100);
    const g = genreCtx(h);
    return filters + `<p class="desc" style="color:var(--muted);margin:0 0 8px">${esc(chartLabel(ck))} · ${dmy(h.dates[i])} · ${rows.length} game · so với ${dmy(h.dates[j])}. Điểm tổng hợp = hạng hiện tại + mức tăng + độ bền trong bảng + điểm cộng nếu mới vào.</p>
      <table><thead><tr><th class="num">#</th><th class="num">±</th><th>Game</th><th>Kiểu</th><th class="num">Rating</th><th class="num">Ngày trong bảng</th><th class="num">Hạng tốt nhất</th><th class="num">Điểm</th><th>Hạng ${W} ngày</th></tr></thead><tbody>
      ${rows.slice(0, L).map((r) => { const a = D.apps[r.k] || {}; const gg = g(r.k); return `<tr class="click" data-app="${esc(r.k)}">
        <td class="num"><b>${r.now}</b></td>
        <td class="num">${r.isNew ? '<span class="pill nw">MỚI</span>' : r.delta == null ? '' : r.delta > 0 ? `<span class="up">▲${r.delta}</span>` : r.delta < 0 ? `<span class="down">▼${-r.delta}</span>` : '<span style="color:var(--muted)">–</span>'}</td>
        <td><div class="tname">${icon(a.i, 'sm')}<div><div class="gt">${esc(a.t)}</div><div class="gd">${esc(a.d || '')}</div></div></div></td>
        <td>${gg ? `<span class="tag">${esc(window.GENRE_NAME[gg])}</span>` : ''}</td>
        <td class="num">${a.sc ? a.sc.toFixed(1) + '★' : '–'}</td><td class="num">${r.days}/${W}</td><td class="num">#${r.best}</td><td class="num">${r.score}</td>
        <td>${spark(r.win)}</td></tr>`; }).join('')}
      </tbody></table>${moreBtn('chart', rows.length, L)}`;
  }

  /* ================= Tab: Nhà phát hành ================= */
  async function vPubs() {
    const h = await hist(S.cc);
    if (!h.dates.length) return emptyHist(h);
    const P = S.pub;
    const { i, j } = idx(h);
    const W = Math.min(P.win, h.dates.length), w0 = i - W + 1;
    const pubs = {};
    for (const ck of orderedCharts(h)) {
      if (S.store !== 'all' && !ck.startsWith(S.store)) continue;
      for (const [k, arr] of Object.entries(h.charts[ck])) {
        if (!passes(h, k)) continue;
        const a = D.apps[k]; if (!a?.d) continue;
        const inWin = arr.slice(w0, i + 1).some(Boolean);
        if (!inWin) continue;
        const nd = normDev(a.d);
        const p = (pubs[nd] ||= { names: {}, games: {}, entries: 0, best: 999, rising: 0, newIn: 0 });
        p.names[a.d] = (p.names[a.d] || 0) + 1;
        const gm = (p.games[k] ||= { k, best: 999, charts: 0 });
        const now = arr[i] || 0, prev = j >= 0 ? arr[j] || 0 : 0;
        if (now) { p.entries++; gm.charts++; p.best = Math.min(p.best, now); gm.best = Math.min(gm.best, now); }
        if (now && prev && prev - now >= 10) p.rising++;
        const firstOn = arr.findIndex(Boolean);
        if (firstOn >= w0 && w0 > 0) p.newIn++;
      }
    }
    const q = P.q.trim().toLowerCase();
    let list = Object.values(pubs).map((p) => ({ ...p, name: Object.entries(p.names).sort((a, b) => b[1] - a[1])[0][0], variants: Object.keys(p.names), nGames: Object.values(p.games).filter((g) => g.charts).length }))
      .filter((p) => p.nGames || p.newIn);
    if (q) list = list.filter((p) => p.variants.join(' ').toLowerCase().includes(q));
    const sorters = { games: (a, b) => b.nGames - a.nGames || b.entries - a.entries, entries: (a, b) => b.entries - a.entries, best: (a, b) => a.best - b.best, rising: (a, b) => b.rising - a.rising, newIn: (a, b) => b.newIn - a.newIn };
    list.sort(sorters[P.sort]);
    const L = lim('pubs', 50);
    return `<div class="filters">
      ${sel('pub.win', [[7, '7 ngày'], [14, '14 ngày'], [30, '30 ngày'], [60, '60 ngày'], [120, '120 ngày']], 'Khoảng thời gian')}
      ${sel('pub.sort', [['games', 'Số game trong bảng'], ['entries', 'Số lượt trong bảng'], ['best', 'Hạng tốt nhất'], ['rising', 'Số lượt tăng ≥10'], ['newIn', 'Game mới vào bảng']], 'Sắp xếp')}
      ${search('pub.q', 'Tên nhà phát hành')}</div>
      <p class="desc" style="color:var(--muted);margin:0 0 8px">${list.length} nhà phát hành. Tên được gộp tự động (bỏ Ltd, LLC, Inc, Games, Studio…). Bấm vào một dòng để xem danh sách game.</p>
      <table><thead><tr><th>Nhà phát hành</th><th class="num">Game trong bảng</th><th class="num">Lượt trong bảng</th><th class="num">Hạng tốt nhất</th><th class="num">Lượt tăng ≥10</th><th class="num">Game mới vào (${W} ngày)</th></tr></thead><tbody>
      ${list.slice(0, L).map((p, n) => `<tr class="click" data-toggle="pub${n}"><td><b>${esc(p.name)}</b>${p.variants.length > 1 ? `<div class="gd">Gộp: ${esc(p.variants.join(' · '))}</div>` : ''}</td>
        <td class="num">${p.nGames}</td><td class="num">${p.entries}</td><td class="num">${p.best < 999 ? '#' + p.best : '–'}</td><td class="num up">${p.rising || ''}</td><td class="num nw">${p.newIn || ''}</td></tr>
        <tr id="pub${n}" hidden><td colspan="6"><div class="grid">${Object.values(p.games).sort((a, b) => a.best - b.best).map((gm) => {
          const a = D.apps[gm.k];
          return `<div class="card game" data-app="${esc(gm.k)}">${icon(a.i)}<div><div class="gt">${esc(a.t)}</div><div class="gd">${STORE_NAME[store(gm.k)]} · ${gm.charts} bảng</div></div><div class="mv">${gm.best < 999 ? '<b>#' + gm.best + '</b>' : '<span class="gd">ngoài bảng</span>'}</div></div>`;
        }).join('')}</div></td></tr>`).join('')}
      </tbody></table>${moreBtn('pubs', list.length, L)}`;
  }

  /* ================= Tab: Game mới ================= */
  const SCALES = [[0, 'Bất kỳ'], [1, '≥ 1K installs / 10 đánh giá'], [2, '≥ 10K / 100'], [3, '≥ 100K / 1K'], [4, '≥ 1M / 10K']];
  const SCALE_V = [[0, 0], [1e3, 10], [1e4, 100], [1e5, 1e3], [1e6, 1e4]];
  async function vNewGames() {
    const h = await hist(S.cc);
    const N = S.ng;
    const ref = D.meta.latest;
    const { i } = idx(h);
    const inChartNow = new Set(), inCat = {};
    for (const [ck, ch] of Object.entries(h.charts)) {
      const cat = ck.split('.')[1];
      for (const [k, arr] of Object.entries(ch)) { if (arr[i]) inChartNow.add(k); (inCat[cat] ||= new Set()).add(k); }
    }
    const bestNow = (k) => Math.min(...Object.values(h.charts).map((ch) => ch[k]?.[i] || 999));
    let list = Object.entries(D.apps).filter(([k, a]) => a.rel && daysAgo(a.rel, ref) <= N.win && daysAgo(a.rel, ref) >= 0)
      .filter(([k, a]) => (!S.hideNG || !a.ng) && (N.store === 'all' || store(k) === N.store))
      .filter(([k]) => N.cat === 'all' || inCat[N.cat]?.has(k))
      .filter(([k]) => S.genre === 'all' || (S.genre === 'puzzle' ? !!genreCtx(h)(k) : genreCtx(h)(k) === S.genre))
      .filter(([k]) => !N.hideCharted || !inChartNow.has(k))
      .filter(([k, a]) => { const [mi, mr] = SCALE_V[N.scale]; return store(k) === 'gplay' ? (a.inst || 0) >= mi : (a.rv || 0) >= mr; })
      .filter(([, a]) => !N.rating || (a.sc || 0) >= N.rating)
      .map(([k, a]) => ({ k, a, mom: momentum(a), best: bestNow(k) }));
    const moms = list.map((x) => x.mom).filter((m) => m != null).sort((a, b) => a - b);
    const pct = (p) => moms.length ? moms[Math.min(moms.length - 1, Math.floor(p * moms.length))] : Infinity;
    const p50 = pct(0.5), p75 = pct(0.75), p90 = pct(0.9);
    const sorters = { mom: (x, y) => (y.mom ?? -1) - (x.mom ?? -1), inst: (x, y) => (y.a.inst || y.a.rv || 0) - (x.a.inst || x.a.rv || 0), rating: (x, y) => (y.a.sc || 0) - (x.a.sc || 0), rel: (x, y) => y.a.rel.localeCompare(x.a.rel), rank: (x, y) => x.best - y.best };
    list.sort(sorters[N.sort]);
    const L = lim('ng', 48);
    const g = genreCtx(h);
    return `<div class="filters">
      ${seg('ng.win', [[7, '7 ngày'], [14, '14 ngày'], [30, '30 ngày'], [60, '60 ngày']], 'Phát hành trong')}
      ${seg('ng.store', [['all', 'Cả hai'], ['gplay', 'Google Play'], ['ios', 'App Store']], 'Store')}
      ${sel('ng.cat', [['all', 'Tất cả thể loại'], ...D.meta.categories.filter((c) => c.key !== 'all').map((c) => [c.key, c.name])], 'Thể loại')}
      ${sel('ng.scale', SCALES, 'Quy mô tối thiểu')}
      ${seg('ng.rating', [[0, 'Mọi rating'], [4, '≥ 4.0★'], [4.5, '≥ 4.5★']], 'Rating')}
      ${sel('ng.sort', [['mom', 'Đà tăng'], ['inst', 'Installs / đánh giá'], ['rating', 'Rating'], ['rel', 'Mới phát hành trước'], ['rank', 'Hạng hiện tại']], 'Sắp xếp')}
      ${chk('ng.hideCharted', 'Ẩn game đang có trong bảng ' + (D.meta.countries.find((c) => c.code === S.cc)?.name || ''))}</div>
      <p class="desc" style="color:var(--muted);margin:0 0 10px">${list.length} game. Đà tăng = số đánh giá mới mỗi ngày (7 ngày gần nhất). Nhãn P50/P75/P90 = thuộc nhóm 50/25/10% đà tăng cao nhất. Chỉ gồm game từng xuất hiện trong một bảng xếp hạng nào đó.</p>
      <div class="grid">${list.slice(0, L).map(({ k, a, mom, best }) => {
        const tier = mom == null ? '' : mom >= p90 ? 'P90' : mom >= p75 ? 'P75' : mom >= p50 ? 'P50' : '';
        const gg = g(k);
        return `<div class="card game" data-app="${esc(k)}">${icon(a.i)}<div><div class="gt">${esc(a.t)}</div><div class="gd">${esc(a.d || '')} · ${STORE_NAME[store(k)]}</div>
          ${gg ? `<span class="tag">${esc(window.GENRE_NAME[gg])}</span>` : ''}${tier ? `<span class="tag" style="background:var(--up-soft);color:var(--up)">🔥 ${tier}</span>` : ''}
          <div class="badges"><span>Phát hành ${dmy(a.rel)} (${daysAgo(a.rel, ref)} ngày)</span>
          <span>${a.inst ? fmt(a.inst) + '+ installs · ' : ''}${fmt(a.rv)} đánh giá · ${a.sc ? a.sc.toFixed(1) + '★' : '–'}</span>
          ${mom != null ? `<span class="up">+${fmt(mom)} đánh giá/ngày</span>` : ''}</div></div>
          <div class="mv">${best < 999 ? `<b>#${best}</b><div class="rk">hạng tốt nhất</div>` : '<span class="gd">ngoài bảng</span>'}</div></div>`;
      }).join('') || '<div class="empty">Không có game phù hợp.</div>'}</div>${moreBtn('ng', list.length, L)}`;
  }

  /* ================= Tab: Quảng cáo ================= */
  async function vAds() {
    const ads = await load('ads.json');
    const A = S.ads, ref = D.meta.latest;
    // Tín hiệu UA: tăng đánh giá nhanh so với quy mô
    const ua = Object.entries(D.apps).filter(([, a]) => !a.ng && (a.rv || 0) >= 200)
      .map(([k, a]) => { const m = momentum(a); return { k, a, m, ratio: m != null ? (m * 7) / a.rv : null }; })
      .filter((x) => x.m != null && x.m >= 5).sort((x, y) => y.ratio - x.ratio);
    const uaTotal = ua.length; ua.splice(lim('ua', 18));
    const uaHtml = `<div class="section"><h2>Tín hiệu đang chạy UA</h2><p class="desc">Game có số đánh giá tăng nhanh bất thường so với quy mô (thường do đẩy mạnh quảng cáo). Tính từ dữ liệu store, không cần token.</p>
      <div class="grid">${ua.map(({ k, a, m, ratio }) => `<div class="card game" data-app="${esc(k)}">${icon(a.i)}<div><div class="gt">${esc(a.t)}</div><div class="gd">${esc(a.d || '')} · ${STORE_NAME[store(k)]}</div>
        <div class="badges"><span class="up">+${(ratio * 100).toFixed(1)}% đánh giá/tuần</span><span>+${fmt(m)}/ngày · tổng ${fmt(a.rv)}</span></div></div><div class="mv">${a.sc ? a.sc.toFixed(1) + '★' : ''}</div></div>`).join('') || '<div class="empty">Chưa đủ dữ liệu (cần vài ngày crawl).</div>'}</div>${moreBtn('ua', uaTotal, lim('ua', 18))}</div>`;
    if (!ads || !Object.keys(ads.games || {}).length) {
      return `<div class="note"><b>Thư viện quảng cáo Meta chưa bật.</b> Để xem quảng cáo Facebook/Instagram của các game đang lên, tạo access token tại <a href="https://www.facebook.com/ads/library/api" target="_blank" rel="noopener">Meta Ad Library API</a> rồi thêm secret <code>META_TOKEN</code> vào repo (Settings → Secrets → Actions). API chỉ trả quảng cáo thương mại chạy ở EU nên mặc định lấy ở Đức và Pháp.</div>` + uaHtml;
    }
    let list = Object.entries(ads.games).map(([k, g]) => {
      const active = g.ads.filter((x) => !x.stop);
      const fresh = g.ads.filter((x) => x.start && daysAgo(x.start, ref) <= 7);
      const longest = Math.max(0, ...active.map((x) => daysAgo(x.start, ref)));
      return { k, g, active: active.length, fresh: fresh.length, longest, total: g.ads.length };
    }).filter((x) => x.total);
    if (A.onlyActive) list = list.filter((x) => x.active);
    if (A.onlyNew) list = list.filter((x) => x.fresh);
    if (A.run) list = list.filter((x) => x.longest >= A.run);
    const sorters = { active: (a, b) => b.active - a.active, fresh: (a, b) => b.fresh - a.fresh, longest: (a, b) => b.longest - a.longest, mom: (a, b) => (momentum(D.apps[b.k]) || 0) - (momentum(D.apps[a.k]) || 0), rating: (a, b) => (D.apps[b.k]?.sc || 0) - (D.apps[a.k]?.sc || 0) };
    list.sort(sorters[A.sort]);
    return `<div class="filters">
      ${seg('ads.run', [[0, 'Mọi thời lượng'], [7, 'Chạy ≥ 7 ngày'], [30, '≥ 30 ngày'], [60, '≥ 60 ngày']], 'Thời gian chạy')}
      ${sel('ads.sort', [['active', 'Số quảng cáo đang chạy'], ['fresh', 'Quảng cáo mới (7 ngày)'], ['longest', 'Chạy lâu nhất'], ['mom', 'Đà tăng'], ['rating', 'Rating']], 'Sắp xếp')}
      ${chk('ads.onlyActive', 'Chỉ game đang chạy')} ${chk('ads.onlyNew', 'Chỉ game có quảng cáo mới')}</div>
      <div class="section"><h2>Quảng cáo Meta của game đang lên</h2><p class="desc">Nguồn: Meta Ad Library (${esc((ads.countries || []).join(', '))}), cập nhật ${dmy(ads.updated)}. Bấm vào game để xem từng quảng cáo.</p>
      <table><thead><tr><th>Game</th><th class="num">Đang chạy</th><th class="num">Mới 7 ngày</th><th class="num">Chạy lâu nhất</th><th class="num">Tổng</th></tr></thead><tbody>
      ${list.map((x, n) => `<tr class="click" data-toggle="ad${n}"><td><div class="tname">${icon(x.g.icon, 'sm')}<div><div class="gt">${esc(x.g.title)}</div><div class="gd">${esc(x.g.dev || '')}</div></div></div></td>
        <td class="num"><b>${x.active}</b></td><td class="num nw">${x.fresh || ''}</td><td class="num">${x.longest ? x.longest + ' ngày' : '–'}</td><td class="num">${x.total}</td></tr>
        <tr id="ad${n}" hidden><td colspan="5">${x.g.ads.slice(0, 40).map((ad) => `<div class="gd" style="padding:4px 0">${ad.stop ? '⏹' : '🟢'} <a target="_blank" rel="noopener" href="https://www.facebook.com/ads/library/?id=${esc(ad.id)}">${esc(ad.page || 'Quảng cáo')}</a> · từ ${dmy(ad.start)}${ad.stop ? ' đến ' + dmy(ad.stop) : ''} · ${esc((ad.platforms || []).join(', '))} — ${esc(ad.text)}</div>`).join('')}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Không có.</td></tr>'}
      </tbody></table></div>` + uaHtml;
  }

  /* ================= Tab: Playable (video gameplay) ================= */
  async function vPlayable() {
    const data = await load('videos.json');
    const V = S.vid;
    if (!data || !Object.keys(data.videos || {}).length) {
      const h = await hist('us');
      const g = genreCtx(h);
      const { i, j } = idx(h);
      const top = orderedCharts(h).flatMap((ck) => entries(h, ck, i, j)).filter((e) => e.delta >= 10 && g(e.k)).sort((a, b) => b.delta - a.delta);
      const seen = new Set();
      const games = top.filter((e) => !seen.has(e.k) && seen.add(e.k)).slice(0, 24);
      return `<div class="note"><b>Kho video gameplay chưa bật.</b> Thêm secret <code>YT_API_KEY</code> (YouTube Data API v3, miễn phí trong Google Cloud Console) để crawler tự gom video gameplay của các game puzzle đang lên. Trong lúc chờ, bấm vào nút để tìm video trên YouTube:</div>
        <div class="grid">${games.map((e) => { const a = D.apps[e.k]; return `<div class="card game">${icon(a.i)}<div><div class="gt">${esc(a.t)}</div><div class="gd">${esc(a.d)}</div><span class="tag">${esc(window.GENRE_NAME[g(e.k)])}</span></div>
          <div class="mv"><a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.t + ' gameplay')}">▶ YouTube</a></div></div>`; }).join('')}</div>`;
    }
    const vids = Object.values(data.videos);
    const games = [...new Set(vids.map((v) => v.game).filter(Boolean))];
    let list = vids.filter((v) => !V.game || v.game === V.game);
    const q = V.q.trim().toLowerCase();
    if (q) list = list.filter((v) => (v.title + ' ' + v.channel).toLowerCase().includes(q));
    const sorters = { views: (a, b) => (b.views || 0) - (a.views || 0), likes: (a, b) => (b.likes || 0) - (a.likes || 0), new: (a, b) => b.published.localeCompare(a.published) };
    list.sort(sorters[V.sort]);
    const L = lim('vid', 24);
    return `<div class="filters">
      ${sel('vid.game', [['', 'Kho video gameplay puzzle'], ...games.map((k) => [k, D.apps[k]?.t || k])], 'Game')}
      ${seg('vid.sort', [['views', 'Nhiều lượt xem'], ['likes', 'Lượt thích nhiều nhất'], ['new', 'Mới nhất']], 'Sắp xếp')}
      ${search('vid.q', 'Tiêu đề, kênh…')}</div>
      <div class="grid">${list.slice(0, L).map((v) => `<div class="card vid" data-vid="${esc(v.id)}"><img loading="lazy" src="${esc(v.thumb)}" alt=""><div class="b"><div class="gt">${esc(v.title)}</div>
        <div class="gd">${esc(v.channel)} · ${dmy(v.published)}</div><div class="gd">${fmt(v.views)} lượt xem · ${fmt(v.likes)} thích</div></div></div>`).join('')}</div>${moreBtn('vid', list.length, L)}`;
  }

  /* ================= Tab: Trung Quốc ================= */
  async function vChina() {
    const data = await load('china.json');
    if (!data || !Object.keys(data.lists || {}).length) return '<div class="empty">Chưa có dữ liệu TapTap.</div>';
    const lists = Object.entries(data.lists);
    if (!data.lists[S.cn.list]) S.cn.list = lists[0][0];
    const l = data.lists[S.cn.list];
    return `<div class="filters">${seg('cn.list', lists.map(([k, v]) => [k, v.name]), 'Bảng')}</div>
      <p class="desc" style="color:var(--muted);margin:0 0 8px">Nguồn: TapTap (Android, Trung Quốc), cập nhật ${dmy(data.updated)}. Thay đổi hạng tính theo lần crawl trước.</p>
      <table><thead><tr><th class="num">#</th><th class="num">±</th><th>Game</th><th>Tag</th><th class="num">Điểm</th><th class="num">Đặt trước</th><th class="num">Người theo dõi</th><th>Ghi chú</th></tr></thead><tbody>
      ${l.items.map((x) => { const d = x.prevRank ? x.prevRank - x.rank : null; return `<tr><td class="num"><b>${x.rank}</b></td>
        <td class="num">${d == null ? '<span class="pill nw">MỚI</span>' : d > 0 ? `<span class="up">▲${d}</span>` : d < 0 ? `<span class="down">▼${-d}</span>` : '–'}</td>
        <td><div class="tname">${icon(x.icon, 'sm')}<a target="_blank" rel="noopener" href="${esc(x.url)}">${esc(x.title)}</a></div></td>
        <td>${(x.tags || []).map((t) => `<span class="tag gray">${esc(t)}</span>`).join('')}</td>
        <td class="num">${x.score || '–'}</td><td class="num">${fmt(x.reserve)}</td><td class="num">${fmt(x.fans)}</td><td class="gd">${esc(x.hint || (x.released ? 'Phát hành ' + dmy(x.released) : ''))}</td></tr>`; }).join('')}
      </tbody></table>`;
  }

  /* ================= Tab: Steam ================= */
  async function vSteam() {
    const data = await load('steam.json');
    if (!data) return '<div class="empty">Chưa có dữ liệu Steam.</div>';
    const lists = Object.entries(data.lists);
    if (!data.lists[S.steam.list]) S.steam.list = lists[0][0];
    const l = data.lists[S.steam.list];
    let rows = l.ids.map((id, n) => ({ id, rank: n + 1, prev: l.prev?.[id] || 0, g: data.games[id] || {} }));
    if (S.steam.puzzle) rows = rows.filter((r) => (r.g.genres || []).some((x) => /casual|puzzle|indie/i.test(x)));
    return `<div class="filters">${seg('steam.list', lists.map(([k, v]) => [k, v.name]), 'Bảng')} ${chk('steam.puzzle', 'Chỉ Casual / Puzzle / Indie')}</div>
      <p class="desc" style="color:var(--muted);margin:0 0 8px">Nguồn: Steam Store (Mỹ), cập nhật ${dmy(data.updated)}.</p>
      <table><thead><tr><th class="num">#</th><th class="num">±</th><th>Game</th><th>Thể loại</th><th>Nhà phát triển</th><th class="num">Giá</th><th class="num">Đánh giá</th><th class="num">Tích cực</th>${l.peak ? '<th class="num">Đỉnh người chơi</th>' : ''}<th>Phát hành</th></tr></thead><tbody>
      ${rows.map((r) => { const d = r.prev ? r.prev - r.rank : null; const pos = r.g.reviews ? Math.round(r.g.positive / r.g.reviews * 100) : null; return `<tr>
        <td class="num"><b>${r.rank}</b></td><td class="num">${d == null ? '<span class="pill nw">MỚI</span>' : d > 0 ? `<span class="up">▲${d}</span>` : d < 0 ? `<span class="down">▼${-d}</span>` : '–'}</td>
        <td><div class="tname">${r.g.img ? `<img loading="lazy" src="${esc(r.g.img)}" style="width:92px;border-radius:5px" alt="">` : ''}<a target="_blank" rel="noopener" href="https://store.steampowered.com/app/${r.id}">${esc(r.g.name || r.id)}</a></div></td>
        <td>${(r.g.genres || []).slice(0, 3).map((x) => `<span class="tag gray">${esc(x)}</span>`).join('')}</td><td class="gd">${esc(r.g.dev || '')}</td>
        <td class="num">${esc(r.g.price || '')}</td><td class="num">${fmt(r.g.reviews)}</td><td class="num ${pos >= 80 ? 'up' : pos != null && pos < 60 ? 'down' : ''}">${pos != null ? pos + '%' : '–'}</td>
        ${l.peak ? `<td class="num">${fmt(l.peak[r.id])}</td>` : ''}<td class="gd">${esc(r.g.rel || '')}</td></tr>`; }).join('')}
      </tbody></table>`;
  }

  /* ================= Tab: Tin ngành ================= */
  async function vNews() {
    const data = await load('news.json');
    if (!data?.items?.length) return '<div class="empty">Chưa có tin.</div>';
    const N = S.news;
    const tags = [...new Set(data.items.flatMap((x) => x.tags))];
    const srcs = [...new Set(data.items.map((x) => x.source))];
    const q = N.q.trim().toLowerCase();
    const list = data.items.filter((x) => (!N.tag || x.tags.includes(N.tag)) && (!N.src || x.source === N.src) && (!q || (x.title + ' ' + x.desc).toLowerCase().includes(q)));
    const L = lim('news', 40);
    return `<div class="filters">${sel('news.src', [['', 'Tất cả nguồn'], ...srcs.map((s) => [s, s])], 'Nguồn')} ${search('news.q', 'Từ khoá…')}</div>
      <div class="chips" style="margin-bottom:14px"><button class="chip ${!N.tag ? 'on' : ''}" data-k="news.tag" data-v="">Tất cả chủ đề</button>
        ${tags.map((t) => `<button class="chip ${N.tag === t ? 'on' : ''}" data-k="news.tag" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:8px">${list.slice(0, L).map((x) => `<div class="card news-item"><a class="t" target="_blank" rel="noopener" href="${esc(x.link)}">${esc(x.title)}</a>
        <div class="gd">${esc(x.source)} · ${dmy(x.date)} ${x.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>${x.desc ? `<div class="gd">${esc(x.desc)}</div>` : ''}</div>`).join('')}</div>
      ${moreBtn('news', list.length, L)}`;
  }

  /* ================= Chi tiết game ================= */
  async function openApp(k) {
    const a = D.apps[k] || {};
    const h = await hist(S.cc);
    const W = Math.min(60, h.dates.length), w0 = h.dates.length - W;
    const series = orderedCharts(h).filter((ck) => h.charts[ck][k]?.slice(w0).some(Boolean))
      .map((ck) => ({ name: chartLabel(ck), vals: (() => { const v = h.charts[ck][k].slice(w0); while (v.length < W) v.push(0); return v; })() }));
    const mom = momentum(a);
    const g = genreCtx(h)(k);
    const st = a.st || [];
    const statSeries = st.length > 1 ? `<h3 style="font-size:14px;margin:18px 0 4px">Số đánh giá</h3>${lineChart([{ name: 'Đánh giá', vals: st.map((s) => s[2] || 0) }], st.map((s) => s[0]), { h: 160, invert: false })}` : '';
    $('#modal-body').innerHTML = `
      <div class="row" style="gap:14px">${icon(a.i)}<div><h2 style="margin:0;font-size:18px">${esc(a.t)}</h2><div class="gd">${esc(a.d || '')} · ${STORE_NAME[store(k)]} ${g ? `<span class="tag">${esc(window.GENRE_NAME[g])}</span>` : ''}</div></div>
        <div style="margin-left:auto" class="row"><a class="btn" target="_blank" rel="noopener" href="${esc(a.u)}">Mở trên store ↗</a>
        <a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent((a.t || '') + ' gameplay')}">▶ Gameplay</a>
        <a class="btn" target="_blank" rel="noopener" href="https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(a.t || '')}&search_type=keyword_unordered">Quảng cáo ↗</a></div></div>
      <div class="kv">
        <div><b>${dmy(a.rel)}</b><span>Ngày phát hành</span></div>
        <div><b>${a.inst ? fmt(a.inst) + '+' : '–'}</b><span>Installs</span></div>
        <div><b>${fmt(a.rv)}</b><span>Số đánh giá</span></div>
        <div><b>${a.sc ? a.sc.toFixed(2) + '★' : '–'}</b><span>Rating</span></div>
        <div><b>${mom != null ? '+' + fmt(mom) : '–'}</b><span>Đánh giá mới/ngày</span></div>
        <div><b>${dmy(a.first)}</b><span>Lần đầu thấy trong bảng</span></div>
      </div>
      <h3 style="font-size:14px;margin:8px 0 4px">Hạng ${W} ngày gần nhất – ${esc(D.meta.countries.find((c) => c.code === S.cc)?.name)}</h3>
      ${series.length ? lineChart(series, h.dates.slice(w0)) : '<div class="empty">Không xuất hiện trong bảng nào của quốc gia này.</div>'}
      ${statSeries}`;
    $('#modal').hidden = false;
  }
  function openVideo(id) {
    $('#modal-body').innerHTML = `<div style="aspect-ratio:16/9"><iframe width="100%" height="100%" style="border:0;border-radius:10px" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
    $('#modal').hidden = false;
  }

  /* ================= Render & sự kiện ================= */
  const VIEWS = { overview: vOverview, digest: vDigest, chart: vChart, pubs: vPubs, newgames: vNewGames, ads: vAds, playable: vPlayable, china: vChina, steam: vSteam, news: vNews };
  let renderId = 0;
  async function render() {
    const id = ++renderId;
    renderTabs();
    await renderGlobal();
    const html = await VIEWS[S.tab]().catch((e) => { console.error(e); return `<div class="empty">Lỗi hiển thị: ${esc(e.message)}</div>`; });
    if (id === renderId) $('#main').innerHTML = html;
  }

  function onChange(el) {
    const k = el.dataset.k;
    if (!k) return;
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.tagName === 'SELECT') v = OPTS[k][el.selectedIndex][0];
    else v = el.value;
    setP(k, v);
    Object.keys(more).forEach((m) => delete more[m]);
    render();
  }
  document.addEventListener('change', (e) => { if (e.target.matches('select[data-k], input[type=checkbox][data-k]')) onChange(e.target); });
  let t;
  document.addEventListener('input', (e) => {
    if (!e.target.matches('input[type=search][data-k]')) return;
    clearTimeout(t);
    const el = e.target, pos = el.selectionStart;
    t = setTimeout(async () => { onChange(el); await new Promise((r) => setTimeout(r, 30)); const n = document.querySelector(`input[data-k="${el.dataset.k}"]`); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 300);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k][data-i], [data-k][data-v], [data-more], [data-app], [data-vid], [data-toggle], [data-act]');
    if (!b) { if (e.target.id === 'modal') $('#modal').hidden = true; return; }
    if (b.dataset.act === 'close') { $('#modal').hidden = true; $('#modal-body').innerHTML = ''; return; }
    if (b.dataset.more) { more[b.dataset.more] = (more[b.dataset.more] || 0) + 60 + (lim(b.dataset.more, 0)); render(); return; }
    if (b.dataset.app) { e.preventDefault(); openApp(b.dataset.app); return; }
    if (b.dataset.vid) { openVideo(b.dataset.vid); return; }
    if (b.dataset.toggle) { const r = document.getElementById(b.dataset.toggle); if (r) r.hidden = !r.hidden; return; }
    if (b.dataset.i != null) { setP(b.dataset.k, OPTS[b.dataset.k][+b.dataset.i][0]); }
    else if (b.dataset.v != null) { setP(b.dataset.k, b.dataset.v); }
    Object.keys(more).forEach((m) => delete more[m]);
    render();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#modal').hidden = true; $('#modal-body').innerHTML = ''; } });
  window.addEventListener('hashchange', () => { const tab = location.hash.replace('#/', ''); if (VIEWS[tab]) { S.tab = tab; save(); render(); window.scrollTo(0, 0); } });

  (async function init() {
    D.meta = await (await fetch('data/meta.json?t=' + Date.now())).json().catch(() => null);
    if (!D.meta) { $('#main').innerHTML = '<div class="note">Chưa có dữ liệu. Chạy <code>npm run crawl</code> (hoặc <code>npm run mock</code> để thử) rồi tải lại trang.</div>'; $('#status').textContent = ''; return; }
    D.apps = (await load('apps.json')) || {};
    if (!D.meta.countries.some((c) => c.code === S.cc)) S.cc = D.meta.countries[0].code;
    const tab = location.hash.replace('#/', '');
    if (VIEWS[tab]) S.tab = tab; else location.replace('#/' + S.tab);
    renderStatus();
    render();
  })();
})();
