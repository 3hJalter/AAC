/* Chart Tracker – giao diện tĩnh, đọc dữ liệu JSON do crawler xuất ra trong ./data */
(() => {
  'use strict';

  /* ================= Trạng thái ================= */
  const DEFAULT = {
    tab: 'overview', cc: 'us', cmp: 1, store: 'all', genre: 'all', hideNG: true,
    ov: { sort: 'delta' },
    chart: { store: 'gplay', cat: 'all', coll: 'free', move: 'all', win: 30, sort: 'rank', q: '' },
    pub: { view: 'watch', store: 'all', win: 30, sort: 'games', q: '' },
    ng: { win: 60, store: 'all', cat: 'all', scale: 0, rating: 0, sort: 'mom', hideCharted: false, cluster: '', q: '' },
    ads: { src: '', format: '', run: 0, onlyNew: false, onlyActive: false, sort: 'score', game: '', q: '' },
    vid: { tab: 'playable', src: '', onlyChart: false, onlyNew: false, game: '', sort: 'views', q: '' },
    cn: { view: 'agg', kind: '', genre: '', q: '', board: '' },
    steam: { list: 'topsellers', tag: '', q: '', fresh: false },
    news: { tag: '', src: '', q: '', days: 30, onlyMatched: false, onlyData: false },
    day: '',
    rep: { date: '', sort: 'score', pins: ['pathrpg'] },
  };
  let S;
  try { S = deepMerge(structuredClone(DEFAULT), JSON.parse(localStorage.getItem('ct-state') || '{}')); } catch { S = structuredClone(DEFAULT); }
  const save = () => { try { localStorage.setItem('ct-state', JSON.stringify(S)); } catch {} };
  const more = {};
  function deepMerge(a, b) { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] ? deepMerge(a[k], b[k]) : b[k]; return a; }
  const getP = (p) => p.split('.').reduce((o, k) => o?.[k], S);
  const setP = (p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], S)[last] = v; save(); };

  const TABS = [
    ['overview', 'Tổng quan'], ['digest', 'Tóm tắt'], ['report', 'Báo cáo & đề xuất'], ['chart', 'Bảng xếp hạng'], ['pubs', 'Nhà phát hành'], ['news', 'Tin ngành'],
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
    const di = S.day ? h.dates.indexOf(S.day) : -1;
    const i = di >= 0 ? di : h.dates.length - 1;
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
        ${['overview', 'digest', 'chart', 'pubs'].includes(S.tab) ? sel('day', [['', `Mới nhất (${dmy(h.dates.at(-1))})`], ...h.dates.slice(0, -1).reverse().map((d) => [d, dmy(d)])], 'Ngày') : ''}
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
    return `<h2 style="margin:0 0 4px;font-size:18px">Tóm tắt ngày ${dmy(h.dates[i])}</h2><p class="desc muted">So với ${dmy(h.dates[j])} · ${esc(D.meta.countries.find((c) => c.code === S.cc)?.name)} · tự tạo mỗi ngày sau khi crawl. Chọn ngày ở trên để xem tóm tắt các ngày trước.</p>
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

  /* ================= Tab: Báo cáo & đề xuất ================= */
  function md(text) {
    // markdown tối giản: tiêu đề, gạch đầu dòng, in đậm
    const lines = esc(text || '').split('\n');
    let out = '', inList = false;
    for (const l of lines) {
      const t = l.trim();
      const inline = (x) => x.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (/^[-*] /.test(t)) { if (!inList) { out += '<ul class="summary">'; inList = true; } out += `<li>${inline(t.slice(2))}</li>`; continue; }
      if (inList) { out += '</ul>'; inList = false; }
      if (/^#{1,4} /.test(t)) out += `<h3 style="font-size:15px;margin:14px 0 6px">${inline(t.replace(/^#+ /, ''))}</h3>`;
      else if (t) out += `<p style="margin:6px 0">${inline(t)}</p>`;
    }
    if (inList) out += '</ul>';
    return out;
  }
  const bar = (v, color = 'var(--accent)') => `<div class="meter" style="width:70px"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${color}"></i></div>`;
  async function vReport() {
    const idxR = await load('reports/index.json');
    if (!idxR?.dates?.length) return '<div class="note">Chưa có báo cáo. Báo cáo được tạo tự động sau mỗi lần crawl.</div>';
    const R = S.rep;
    if (!idxR.dates.includes(R.date)) R.date = idxR.dates[0];
    const r = await load(`reports/${R.date}.json`);
    if (!r) return '<div class="empty">Không tải được báo cáo.</div>';
    const pins = new Set(R.pins || []);
    const sorters = { score: (a, b) => b.score - a.score, opp: (a, b) => b.opportunity - a.opportunity, feas: (a, b) => b.feasibility - a.feasibility, growth: (a, b) => b.parts.growth - a.parts.growth, newg: (a, b) => b.parts.newGames - a.parts.newGames };
    const mech = [...r.mechanics].sort((a, b) => (pins.has(b.key) - pins.has(a.key)) || (sorters[R.sort] || sorters.score)(a, b));
    const ex = (e) => e.key ? `<a href="#" ${e.ng ? `data-ng="${esc(e.key)}"` : `data-app="${esc(e.key)}"`}>${esc(e.text)}</a>` : esc(e.text);
    return `<div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:6px">
        <div><h2 style="margin:0;font-size:20px">Báo cáo ngày ${dmy(r.date)}</h2>
        <p class="desc muted" style="margin:2px 0 0">Tạo lúc ${new Date(r.generated).toLocaleString('vi-VN')} · dữ liệu chart ${dmy(r.chartDate)}${r.prevDate ? `, so với ${dmy(r.prevDate)}` : ''}</p></div>
        <div class="row no-print">${sel('rep.date', idxR.dates.map((d) => [d, dmy(d)]), 'Xem ngày')}<button class="btn" onclick="window.print()">🖨 In / lưu PDF</button></div></div>
      ${r.historyDays < 7 ? `<div class="note">Lịch sử mới có ${r.historyDays + 1} ngày: điểm "đang lên" (tăng hạng, thay đổi top 100 so với 7 ngày trước) sẽ chính xác hơn sau khoảng 1 tuần chạy. Hiện tại đề xuất dựa nhiều vào game mới, Trung Quốc và quảng cáo.</div>` : ''}
      <div class="section card"><h2 style="margin-top:0">Điểm nổi bật</h2><ul class="summary">${r.highlights.map((h) => `<li>${h.text}</li>`).join('') || '<li>Chưa có.</li>'}</ul></div>
      ${r.ai ? `<div class="section card"><h2 style="margin-top:0">Nhận định AI <span class="tag gray">${esc(r.ai.provider || '')} ${esc(r.ai.model || '')}</span></h2>${r.ai.error ? `<div class="down">Lỗi: ${esc(r.ai.error)}</div>` : md(r.ai.text)}<p class="gd">Do AI viết dựa trên số liệu bên dưới, cần tự kiểm chứng trước khi quyết định.</p></div>`
        : `<div class="note no-print">Muốn có phần <b>nhận định AI</b> (tóm tắt + 3 concept đề xuất viết bằng lời) mỗi ngày: thêm secret <code>GEMINI_API_KEY</code> (miễn phí tại aistudio.google.com) hoặc <code>ANTHROPIC_API_KEY</code>.</div>`}
      <div class="section"><h2>Đề xuất core gameplay để thử nghiệm</h2>
        <p class="desc">Xếp theo <b>điểm đề xuất</b> = 65% điểm cơ hội thị trường (dữ liệu hôm nay) + 35% độ khả thi khi làm một mình (màn hình dọc, điều khiển 1 ngón, khối lượng làm, hợp meta loop). Độ khả thi là ước lượng chủ quan, sửa trong <code>crawler/mechanics.js</code>.</p>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr))">${r.proposals.map((p, i) => `<div class="card">
          <div class="row" style="justify-content:space-between"><h3 style="margin:0;font-size:16px">${i + 1}. ${esc(p.name)}</h3><span class="score">${p.score}</span></div>
          <div class="row gd" style="margin:6px 0">Cơ hội ${bar(p.opportunity, 'var(--up)')} ${p.opportunity} · Khả thi ${bar(p.feasibility)} ${p.feasibility} · ${esc(p.monet)}</div>
          <p style="margin:6px 0">${esc(p.hook)}</p>
          <div class="gd"><b>Vì sao lúc này</b></div><ul class="summary">${p.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
          ${p.examples.length ? `<div class="gd"><b>Ví dụ</b></div><ul class="summary">${p.examples.map((e) => `<li>${ex(e)}</li>`).join('')}</ul>` : ''}
          ${p.risks.length ? `<div class="gd"><b>Rủi ro</b></div><ul class="summary down">${p.risks.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
          <div class="gd"><b>Hướng biến tấu</b></div><ul class="summary">${p.twists.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
          <div class="gd"><b>Prototype 2 tuần</b></div><ul class="summary">${p.prototype.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`).join('')}</div></div>
      <div class="section"><h2>Tín hiệu theo cơ chế gameplay</h2>
        <p class="desc">Nhận diện theo tên game (tiếng Anh/Trung), một game có thể thuộc nhiều cơ chế. Bấm 📌 để ghim cơ chế bạn đang theo dõi lên đầu. Bấm vào dòng để xem game tiêu biểu.</p>
        <div class="filters no-print">${seg('rep.sort', [['score', 'Điểm đề xuất'], ['opp', 'Cơ hội'], ['feas', 'Khả thi'], ['growth', 'Đang lên'], ['newg', 'Game mới nóng']], 'Sắp xếp')}</div>
        <table><thead><tr><th></th><th>Cơ chế</th><th class="num">Đề xuất</th><th class="num">Cơ hội</th><th class="num">Khả thi</th><th class="num">Trong chart</th><th class="num">Top 100 ±7 ngày</th><th class="num">Tăng hạng</th><th class="num">Game mới (nóng)</th><th class="num">Studio clone</th><th class="num">TQ</th><th class="num">QC chạy</th></tr></thead><tbody>
        ${mech.map((m, i) => `<tr class="click ${pins.has(m.key) ? 'pinned' : ''}" data-toggle="mech${i}">
          <td><button class="pin ${pins.has(m.key) ? 'on' : ''}" data-pin="${esc(m.key)}" title="Ghim">📌</button></td>
          <td><b>${esc(m.name)}</b><div class="gd">${esc(m.monet)}</div></td>
          <td class="num"><b>${m.score}</b></td><td class="num">${bar(m.opportunity, 'var(--up)')} ${m.opportunity}</td><td class="num">${bar(m.feasibility)} ${m.feasibility}</td>
          <td class="num">${m.inCharts}</td><td class="num ${m.top100Delta > 0 ? 'up' : m.top100Delta < 0 ? 'down' : ''}">${m.top100Delta == null ? '–' : (m.top100Delta > 0 ? '+' : '') + m.top100Delta}</td>
          <td class="num up">${m.climbers || ''}</td><td class="num">${m.newGames}${m.hotNewGames ? ` <span class="up">(${m.hotNewGames})</span>` : ''}</td>
          <td class="num ${m.cloneDevs >= 10 ? 'down' : ''}">${m.cloneDevs || ''}</td><td class="num">${m.china || ''}</td><td class="num">${m.activeAds || ''}</td></tr>
          <tr id="mech${i}" hidden><td></td><td colspan="11"><div class="gd">${esc(m.hook)}</div>
            <div class="row" style="margin-top:6px">${m.topGames.map((g) => `<a href="#" class="chip" data-app="${esc(g.key)}">${esc(g.title)} <b>#${g.rank}</b></a>`).join('')}</div>
            ${m.examples.length ? `<ul class="summary">${m.examples.map((e) => `<li>${ex(e)}</li>`).join('')}</ul>` : ''}
            <div class="gd">Thành phần điểm: đang lên ${m.parts.growth} · có mặt trên chart ${m.parts.chart} · game mới nóng ${m.parts.newGames} · TQ ${m.parts.china} · quảng cáo ${m.parts.ads} · Steam ${m.parts.steam} · bão hoà −${m.parts.saturation}</div></td></tr>`).join('')}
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
      <table><thead><tr><th class="num">#</th><th class="num">±</th><th>Game</th><th>Kiểu</th><th class="num">Rating</th><th class="num">Ngày trong bảng</th><th class="num">Hạng tốt nhất</th><th class="num">Điểm</th><th>Theo dõi từ</th><th>Hạng ${W} ngày</th></tr></thead><tbody>
      ${rows.slice(0, L).map((r) => { const a = D.apps[r.k] || {}; const gg = g(r.k); return `<tr class="click" data-app="${esc(r.k)}">
        <td class="num"><b>${r.now}</b></td>
        <td class="num">${r.isNew ? '<span class="pill nw">MỚI</span>' : r.delta == null ? '' : r.delta > 0 ? `<span class="up">▲${r.delta}</span>` : r.delta < 0 ? `<span class="down">▼${-r.delta}</span>` : '<span style="color:var(--muted)">–</span>'}</td>
        <td><div class="tname">${icon(a.i, 'sm')}<div><div class="gt">${esc(a.t)}</div><div class="gd">${esc(a.d || '')}</div></div></div></td>
        <td>${gg ? `<span class="tag">${esc(window.GENRE_NAME[gg])}</span>` : ''}</td>
        <td class="num">${a.sc ? a.sc.toFixed(1) + '★' : '–'}</td><td class="num">${r.days}/${W}</td><td class="num">#${r.best}</td><td class="num">${r.score}</td><td class="gd">${dmy(a.first)}</td>
        <td>${spark(r.win)}</td></tr>`; }).join('')}
      </tbody></table>${moreBtn('chart', rows.length, L)}`;
  }

  /* ================= Tab: Nhà phát hành ================= */
  async function vPubs() {
    const view = seg('pub.view', [['watch', 'Nhà phát hành đang theo dõi'], ['charts', 'Thống kê từ bảng xếp hạng']], '');
    if (S.pub.view === 'charts') return view + '<div style="height:12px"></div>' + await vPubsCharts();
    const d = await load('publishers.json');
    if (!d?.publishers) return view + '<div class="note">Chưa có dữ liệu nhà phát hành. Dữ liệu sẽ có sau lần crawl đầu tiên.</div>';
    const seeds = new Set(d.publishers.map((p) => p.seed));
    const L = lim('pubnew', 40);
    return view + `<p class="desc muted" style="margin-top:12px">${d.publishers.length} tài khoản của ${seeds.size} nhà phát hành · cập nhật cùng quy trình hằng ngày. Theo dõi thêm: mở trang một game rồi bấm "Theo dõi nhà phát hành"${D.meta.repo ? '' : ' (hoặc sửa <code>config/publishers.json</code>)'}.</p>
      <div class="section"><h2>Game mới phát hiện (14 ngày)</h2><p class="desc">Lần lấy đầu tiên của mỗi tài khoản chỉ ghi nhận danh sách gốc; game ra sau đó mới được tính là mới.</p>
        <div class="grid">${d.newApps.slice(0, L).map((x) => `<div class="card game" data-ng="${esc(x.key)}">${icon(x.icon)}<div><div class="gt">${esc(x.title)}</div><div class="gd">${esc(x.seed || x.dev)} · ${STORE_NAME[x.store]}</div>
          <div class="badges"><span>thấy lần đầu ${dmy(x.firstSeen)}</span>${x.released ? `<span>phát hành ${dmy(x.released)}</span>` : ''}${x.installs != null ? `<span>${fmt(x.installs)}+ lượt cài</span>` : x.ratings != null ? `<span>${fmt(x.ratings)} đánh giá</span>` : ''}${x.chart ? `<span class="up">đang ở #${x.chart.rank}</span>` : ''}</div></div><div class="mv"></div></div>`).join('') || '<div class="empty">Chưa có game mới (cần ít nhất 2 lần crawl).</div>'}</div>${moreBtn('pubnew', d.newApps.length, L)}</div>
      <div class="section"><h2>Tài khoản đang theo dõi</h2>
      <table><thead><tr><th>Nhà phát hành</th><th>Store</th><th>Tài khoản</th><th class="num">Số game</th><th class="num">Game mới</th><th class="num">Trong chart</th><th class="num">Hạng tốt nhất</th><th>Lần lấy</th><th></th></tr></thead><tbody>
      ${d.publishers.map((p) => `<tr><td><b>${esc(p.seed || '')}</b></td><td>${STORE_NAME[p.store]}</td>
        <td><a target="_blank" rel="noopener" href="${p.store === 'gplay' ? 'https://play.google.com/store/apps/developer?id=' + encodeURIComponent(p.devId) : 'https://apps.apple.com/us/developer/id' + esc(p.devId)}">${esc(p.name)}</a>${p.lastError ? `<div class="down gd">${esc(p.lastError)}</div>` : ''}</td>
        <td class="num">${p.apps ?? '–'}</td><td class="num nw">${p.newApps || ''}</td><td class="num">${p.inChart || ''}</td><td class="num">${p.bestRank ? '#' + p.bestRank : '–'}</td>
        <td class="gd">${p.lastFetch ? new Date(p.lastFetch).toLocaleDateString('vi-VN') : ''}</td><td>${followBtn(p.store, p.devId, p.seed)}</td></tr>`).join('')}
      </tbody></table></div>`;
  }

  async function vPubsCharts() {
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
  const SCALES = [[0, 'Bất kỳ'], [1, '≥ 1K lượt cài / 10 đánh giá'], [2, '≥ 10K / 100'], [3, '≥ 100K / 1K'], [4, '≥ 1M / 10K']];
  const SCALE_V = [[0, 0], [1e3, 10], [1e4, 100], [1e5, 1e3], [1e6, 1e4]];
  async function vNewGames() {
    const data = await load('newgames.json');
    await load('publishers.json');
    const h = await hist(S.cc);
    const N = S.ng;
    if (!data?.items?.length) return '<div class="note">Chưa có dữ liệu game mới. Dữ liệu sẽ có sau lần crawl đầu tiên.</div>';
    const g = genreCtx(h);
    const chartBest = (k) => { let b = 999; for (const ch of Object.values(h.charts)) { const r = ch[k]?.[h.dates.length - 1]; if (r && r < b) b = r; } return b; };
    const followed = new Set((D.cache['publishers.json']?.publishers || []).map((p) => `${p.store}:${p.devId}`));
    let list = data.items.filter((x) => x.age <= N.win && (N.store === 'all' || x.store === N.store))
      .filter((x) => !N.cluster || x.cluster === N.cluster)
      .filter((x) => { const [mi, mr] = SCALE_V[N.scale]; return x.store === 'gplay' ? (x.installs || 0) >= mi : (x.ratings || 0) >= mr; })
      .filter((x) => !N.rating || (x.score || 0) >= N.rating)
      .filter((x) => N.cat === 'all' || (N.cat === 'puzzle' ? !!window.genreOf(x.title, /puzzle/i.test(x.genre || '')) : true))
      .filter((x) => S.genre === 'all' || (S.genre === 'puzzle' ? !!window.genreOf(x.title, /puzzle/i.test(x.genre || '')) : window.genreOf(x.title, true) === S.genre))
      .map((x) => ({ ...x, best: chartBest(x.key) }))
      .filter((x) => !N.hideCharted || x.best === 999);
    const q = (N.q || '').trim().toLowerCase();
    if (q) list = list.filter((x) => `${x.title} ${x.dev} ${x.foundBy}`.toLowerCase().includes(q));
    const speed = (x) => (x.store === 'gplay' ? x.installsPerDay || 0 : x.ratingsPerDay || 0);
    const sorters = { mom: (a, b) => b.momentum - a.momentum || speed(b) - speed(a), inst: (a, b) => (b.installs || b.ratings || 0) - (a.installs || a.ratings || 0), gain: (a, b) => (b.store === 'gplay' ? b.installsGain : b.ratingsGain) - (a.store === 'gplay' ? a.installsGain : a.ratingsGain), rating: (a, b) => (b.score || 0) - (a.score || 0), rel: (a, b) => b.rel.localeCompare(a.rel), rank: (a, b) => a.best - b.best };
    list.sort(sorters[N.sort] || sorters.mom);
    const total = data.items.filter((x) => x.age <= N.win);
    const L = lim('ng', 60);
    const puzzleCount = total.filter((x) => window.genreOf(x.title, /puzzle/i.test(x.genre || ''))).length;
    return `<div class="filters">
      ${seg('ng.cat', [['all', `Tất cả game ${total.length}`], ['puzzle', `Puzzle ${puzzleCount}`]], 'Nhóm')}
      ${seg('ng.win', [[7, '7 ngày'], [14, '14 ngày'], [30, '30 ngày'], [60, '60 ngày']], 'Phát hành trong')}
      ${seg('ng.store', [['all', 'Cả hai'], ['gplay', 'Google Play'], ['ios', 'App Store']], 'Store')}
      ${sel('ng.scale', SCALES, 'Quy mô tối thiểu')}
      ${seg('ng.rating', [[0, 'Mọi rating'], [4, '≥ 4.0★'], [4.5, '≥ 4.5★']], 'Rating')}
      ${sel('ng.sort', [['mom', 'Đà tăng'], ['gain', 'Tăng gần đây'], ['inst', 'Lượt cài / đánh giá'], ['rating', 'Rating'], ['rel', 'Mới phát hành trước'], ['rank', 'Hạng hiện tại']], 'Sắp xếp')}
      ${search('ng.q', 'Tên game, NPH, từ khoá…')}
      ${chk('ng.hideCharted', 'Ẩn game đã vào chart')}</div>
      <p class="desc muted">${list.length} game · tổng ${data.items.filter((x) => x.store === 'gplay').length} Google Play + ${data.items.filter((x) => x.store === 'ios').length} App Store phát hành trong ${data.days} ngày · quét ${dmy(data.updated)}. Quét riêng từng store theo ${data.terms.length} từ khoá thể loại (Mỹ); Google Play lan thêm theo "game tương tự". Đà tăng = phân vị tốc độ trong cùng store (Android: lượt cài/ngày theo mốc của Google; iOS: đánh giá/ngày). Không phải toàn bộ game mới trên store.</p>
      ${data.trends?.length ? `<div class="section"><h2>Kiểu game đang bị clone</h2><p class="desc">Tên game có từ 3 studio cùng ra trong ${data.days} ngày. Bấm để lọc.</p>
        <div class="chips">${N.cluster ? `<button class="chip on" data-k="ng.cluster" data-v="">✕ ${esc(data.trends.find((t) => t.key === N.cluster)?.name || N.cluster)}</button>` : ''}
        ${data.trends.map((t) => `<button class="chip ${N.cluster === t.key ? 'on' : ''}" data-k="ng.cluster" data-v="${esc(t.key)}">${esc(t.name)} · ${t.devs} studio <b>(Android ${t.gplay}, iOS ${t.ios})</b></button>`).join('')}</div></div>` : ''}
      <table><thead><tr><th>Game</th><th>Phát hành</th><th class="num">Lượt cài / đánh giá</th><th class="num">Tốc độ</th><th class="num">Tăng</th><th class="num">Đà tăng</th><th>Tìm thấy qua</th></tr></thead><tbody>
      ${list.slice(0, L).map((x) => { const gg = window.genreOf(x.title, /puzzle/i.test(x.genre || '')); const gain = x.store === 'gplay' ? x.installsGain : x.ratingsGain; return `<tr class="click" data-ng="${esc(x.key)}">
        <td><div class="tname">${icon(x.icon, 'sm')}<div><div class="gt">${esc(x.title)}</div><div class="gd">${esc(x.dev || '')} · ${STORE_NAME[x.store]}${x.best < 999 ? ` · <span class="up">đã vào chart #${x.best}</span>` : ''}</div>
          ${gg ? `<span class="tag">${esc(window.GENRE_NAME[gg])}</span>` : x.genre ? `<span class="tag gray">${esc(x.genre)}</span>` : ''}${followed.has(`${x.store}:${x.devId}`) ? '<span class="tag" style="background:var(--new-soft);color:var(--new)">NPH đang theo dõi</span>' : ''}</div></div></td>
        <td class="gd">${dmy(x.rel)}<br>${x.age} ngày</td>
        <td class="num">${x.installs ? fmt(x.installs) + '+<br>' : ''}<span class="gd">${fmt(x.ratings)} đánh giá${x.score ? ' · ' + x.score.toFixed(1) + '★' : ''}</span></td>
        <td class="num">${x.store === 'gplay' ? fmt(x.installsPerDay) + '/ngày' : (x.ratingsPerDay ?? 0) + ' đg/ngày'}</td>
        <td class="num">${gain ? `<span class="up">+${fmt(gain)}</span><br><span class="gd">${x.gainDays} ngày</span>` : '–'}</td>
        <td class="num"><div class="meter"><i style="width:${x.momentum}%"></i></div> ${x.momentum}</td>
        <td class="gd">${esc(x.foundBy || '')}<br>thấy ${dmy(x.firstSeen)}</td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Không có game phù hợp.</td></tr>'}
      </tbody></table>${moreBtn('ng', list.length, L)}`;
  }

  /* ================= Tab: Quảng cáo ================= */
  async function vAds() {
    const d = await load('ads.json');
    const A = S.ads;
    if (!d?.items?.length) return '<div class="note">Chưa có dữ liệu quảng cáo. Dữ liệu sẽ có sau lần crawl đầu tiên.</div>';
    let list = d.items.filter((x) => (!A.src || x.source === A.src) && (!A.format || x.format === A.format) && (!A.onlyActive || x.active) && (!A.onlyNew || x.isNew) && (!A.run || x.days >= A.run) && (!A.game || x.game === A.game));
    const q = (A.q || '').trim().toLowerCase();
    if (q) list = list.filter((x) => `${x.gameName} ${x.page} ${x.title || ''} ${x.body || ''}`.toLowerCase().includes(q));
    const sorters = { score: (a, b) => b.score - a.score, days: (a, b) => b.days - a.days, variants: (a, b) => b.variants - a.variants, new: (a, b) => (b.startDate || '').localeCompare(a.startDate || '') };
    list.sort(sorters[A.sort] || sorters.score);
    const formats = [...new Set(d.items.map((x) => x.format))].filter(Boolean);
    const games = [...new Map(d.items.map((x) => [x.game, x.gameName])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    const W = d.weights || {};
    const L = lim('ads', 48);
    const PL = { TIKTOK: 'TikTok', FACEBOOK: 'FB', INSTAGRAM: 'IG', AUDIENCE_NETWORK: 'AN', MESSENGER: 'MSG', THREADS: 'TH', GOOGLE: 'Google', APPSTORE_SEARCH_RESULTS: 'Kết quả tìm kiếm', APPSTORE_TODAY_TAB: 'Tab Today', APPSTORE_SEARCH_TAB: 'Tab tìm kiếm', APPSTORE_PRODUCT_PAGE: 'Trang sản phẩm' };
    return `<div class="filters">
      ${seg('ads.src', [['', 'Mọi nguồn'], ...Object.entries(d.sources).filter(([k]) => d.sourceCounts?.[k] || (k === 'meta' && d.meta) || (k === 'tiktok' && d.tiktok)).map(([k, v]) => [k, `${v} ${d.sourceCounts?.[k] || 0}`])], 'Nguồn')}
      ${sel('ads.format', [['', 'Mọi định dạng'], ...formats.map((f) => [f, f])], 'Định dạng')}
      ${seg('ads.run', [[0, 'Mọi thời lượng'], [7, '≥ 7 ngày'], [30, '≥ 30 ngày'], [60, '≥ 60 ngày']], 'Thời gian chạy')}
      ${sel('ads.game', [['', `Mọi game (${games.length})`], ...games], 'Game')}
      ${sel('ads.sort', [['score', 'Điểm'], ['days', 'Số ngày chạy'], ['variants', 'Số bản nhân'], ['new', 'Mới bắt đầu']], 'Sắp xếp')}
      ${search('ads.q', 'Game, trang, nội dung…')}
      ${chk('ads.onlyActive', 'Chỉ đang chạy')} ${chk('ads.onlyNew', 'Chỉ mới thấy (7 ngày)')}</div>
      <p class="desc muted">${d.total} quảng cáo · ${games.length} game · quét lần cuối ${dmy(d.updated)}. Một kho chung từ ${d.meta ? 'Meta Ad Library, ' : ''}${d.tiktok ? 'TikTok Commercial Content Library, ' : ''}App Store (Apple Ad Repository, chỉ các nước EU) và Google Ads Transparency, xếp theo cùng một điểm: ${Math.round(W.days * 100)}% số ngày chạy + ${Math.round(W.impressions * 100)}% thứ tự hiển thị nguồn trả về + ${Math.round(W.variants * 100)}% số bản nhân (App Store: số nước; Google: số QC dùng cùng video) + ${Math.round(W.platforms * 100)}% số nền tảng; quảng cáo đã dừng nhân ${d.stoppedFactor}. Không nguồn nào công khai lượt xem nên số ngày chạy là chỉ số chính.${d.meta ? '' : ' <b>Meta chưa bật</b>: thêm secret <code>META_TOKEN</code>.'}${d.tiktok ? '' : ' <b>TikTok chưa bật</b>: cần được duyệt Commercial Content API rồi thêm <code>TIKTOK_CLIENT_KEY</code>, <code>TIKTOK_CLIENT_SECRET</code> (xem README).'}</p>
      ${(() => { const errs = {}; for (const g of d.games || []) for (const part of String(g.lastError || '').split(' · ')) { const src = part.split(':')[0]; if (src && part) (errs[src] ||= { n: 0, msg: part }).n++; } return Object.entries(errs).map(([src, e]) => `<div class="note" style="margin:0 0 10px"><b>${esc(src)}</b> lỗi ở ${e.n} game. Ví dụ: <code>${esc(e.msg.slice(0, 260))}</code></div>`).join(''); })()}
      <div class="grid ads">${list.slice(0, L).map((x, i) => `<div class="card ad">
        <div class="ad-media" ${x.video ? `data-play="${esc(x.video)}"` : ''}>${x.thumb ? `<img loading="lazy" src="${esc(x.thumb)}" alt="" onerror="this.remove()">` : `<div class="ad-text">${esc(x.body || x.title || x.format)}</div>`}${x.video ? '<span class="play">▶ video</span>' : ''}</div>
        <div class="b"><div class="row" style="justify-content:space-between"><span class="pill" style="background:var(--accent-soft);color:var(--accent)">#${i + 1} · ${esc(d.sources[x.source] || x.source)}</span>
          <b class="score" title="Ngày chạy ${(x.parts?.days * 100 | 0)}% · Hiển thị ${(x.parts?.impressions * 100 | 0)}% · Bản nhân ${(x.parts?.variants * 100 | 0)}% · Nền tảng ${(x.parts?.platforms * 100 | 0)}%">${x.score}</b></div>
          <div class="gt" style="margin-top:6px">${esc(x.gameName)}</div><div class="gd">${esc(x.page || '')}</div>
          ${x.body ? `<div class="gd clamp">${esc(x.body)}</div>` : ''}
          <div class="kv3"><div><b>${x.days}</b><span>ngày chạy</span></div><div><b>#${x.imprRank}</b><span>hiển thị /${x.imprTotal}</span></div><div><b>${x.variants}</b><span>bản nhân</span></div></div>
          <div class="gd">${x.active ? '🟢 đang chạy' : '⏹ đã dừng'}${x.isNew ? ' · <span class="nw">mới</span>' : ''} · ${esc(x.format)} · ${(x.platforms || []).map((p) => PL[p] || p).join(' ')}</div>
          <div class="gd">từ ${dmy(x.startDate)}${x.active ? '' : ' đến ' + dmy(x.endDate)} · <a target="_blank" rel="noopener" href="${esc(x.libraryUrl)}">Thư viện ↗</a></div></div></div>`).join('') || '<div class="empty">Không có quảng cáo phù hợp.</div>'}</div>
      ${moreBtn('ads', list.length, L)}`;
  }

  /* ================= Tab: Playable ================= */
  async function vPlayable() {
    const d = await load('playables.json');
    const V = S.vid;
    const sub = seg('vid.tab', [['playable', 'Playable chơi thử'], ['video', 'Video gameplay']], '');
    if (V.tab === 'video') return sub + await vVideos();
    if (!d?.items?.length) return sub + '<div class="note">Chưa có dữ liệu playable.</div>';
    let list = d.items.filter((x) => (!V.src || x.source === V.src) && (!V.onlyChart || x.chart) && (!V.onlyNew || x.isNew));
    const q = (V.q || '').trim().toLowerCase();
    if (q) list = list.filter((x) => `${x.name} ${x.category}`.toLowerCase().includes(q));
    const L = lim('pl', 48);
    const srcs = [...new Set(d.items.map((x) => x.source))];
    return sub + `<div class="filters" style="margin-top:12px">
      ${sel('vid.src', [['', 'Mọi nguồn'], ...srcs.map((s) => [s, `${s} (${d.items.filter((x) => x.source === s).length})`])], 'Nguồn')}
      ${search('vid.q', 'Tên game…')} ${chk('vid.onlyChart', 'Chỉ game đang trong chart')} ${chk('vid.onlyNew', 'Chỉ mới thấy')}</div>
      <p class="desc muted">${list.length}/${d.items.length} playable · ${d.items.filter((x) => x.chart).length} của game đang trong chart · cập nhật ${dmy(d.updated)}. Nguồn: showcase công khai của ${d.sources.filter((s) => s.site).map((s) => `<a target="_blank" rel="noopener" href="${esc(s.site)}">${esc(s.key)}</a>`).join(', ')} và portfolio studio khác. Đây là playable studio làm cho khách hoặc bản demo, không phải toàn bộ playable đang chạy trên thị trường. Playable AppLovin/Unity cần công cụ trả phí.</p>
      <div class="grid pl">${list.slice(0, L).map((x) => `<div class="card pl-card">
        <div class="pl-thumb" data-playable="${esc(x.url)}" data-land="${x.landscape ? 1 : 0}">${x.thumb ? `<img loading="lazy" src="${esc(x.thumb)}" alt="" onerror="this.remove()">` : x.icon ? `<img loading="lazy" src="${esc(x.icon)}" alt="" class="pl-icon">` : '<div class="ad-text">▶</div>'}<span class="play">▶ Chơi thử</span></div>
        <div class="b"><div class="gd">${esc(x.source)}${x.isNew ? ' · <span class="nw">mới</span>' : ''}</div><div class="gt">${esc(x.name)}</div>
          ${x.chart ? `<a href="#" data-app="${esc(x.chart.key)}" class="gd up">#${x.chart.rank} · ${x.chart.charts} bảng</a>` : ''}
          <div class="gd">${esc(x.type || '')} ${x.category ? '· ' + esc(x.category) : ''} · <a target="_blank" rel="noopener" href="${esc(x.url)}">↗</a></div></div></div>`).join('')}</div>
      ${moreBtn('pl', list.length, L)}`;
  }
  async function vVideos() {
    const data = await load('videos.json');
    const V = S.vid;
    if (!data || !Object.keys(data.videos || {}).length) {
      const h = await hist('us');
      const g = genreCtx(h);
      const { i, j } = idx(h);
      const top = orderedCharts(h).flatMap((ck) => entries(h, ck, i, j)).filter((e) => e.delta >= 10 && g(e.k)).sort((a, b) => b.delta - a.delta);
      const seen = new Set();
      const games = top.filter((e) => !seen.has(e.k) && seen.add(e.k)).slice(0, 24);
      return `<div class="note" style="margin-top:12px"><b>Kho video gameplay chưa bật.</b> Thêm secret <code>YT_API_KEY</code> (YouTube Data API v3) để tự gom video gameplay của game puzzle đang lên. Trong lúc chờ, bấm để tìm video:</div>
        <div class="grid">${games.map((e) => { const a = D.apps[e.k]; return `<div class="card game">${icon(a.i)}<div><div class="gt">${esc(a.t)}</div><div class="gd">${esc(a.d)}</div><span class="tag">${esc(window.GENRE_NAME[g(e.k)])}</span></div>
          <div class="mv"><a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.t + ' gameplay')}">▶ YouTube</a></div></div>`; }).join('')}</div>`;
    }
    const vids = Object.values(data.videos);
    const games = [...new Set(vids.map((v) => v.game).filter(Boolean))];
    let list = vids.filter((v) => !V.game || v.game === V.game);
    const q = (V.q || '').trim().toLowerCase();
    if (q) list = list.filter((v) => (v.title + ' ' + v.channel).toLowerCase().includes(q));
    const sorters = { views: (a, b) => (b.views || 0) - (a.views || 0), likes: (a, b) => (b.likes || 0) - (a.likes || 0), new: (a, b) => b.published.localeCompare(a.published) };
    list.sort(sorters[V.sort]);
    const L = lim('vid', 24);
    return `<div class="filters" style="margin-top:12px">
      ${sel('vid.game', [['', 'Kho video gameplay puzzle'], ...games.map((k) => [k, D.apps[k]?.t || k])], 'Game')}
      ${seg('vid.sort', [['views', 'Nhiều lượt xem'], ['likes', 'Lượt thích nhiều nhất'], ['new', 'Mới nhất']], 'Sắp xếp')}
      ${search('vid.q', 'Tiêu đề, kênh…')}</div>
      <div class="grid">${list.slice(0, L).map((v) => `<div class="card vid" data-vid="${esc(v.id)}"><img loading="lazy" src="${esc(v.thumb)}" alt=""><div class="b"><div class="gt">${esc(v.title)}</div>
        <div class="gd">${esc(v.channel)} · ${dmy(v.published)}</div><div class="gd">${fmt(v.views)} lượt xem · ${fmt(v.likes)} thích</div></div></div>`).join('')}</div>${moreBtn('vid', list.length, L)}`;
  }

  /* ================= Tab: Trung Quốc ================= */
  const CN_SRC_NAME = { wechat: 'WeChat', douyin: 'Douyin', taptap: 'TapTap', ios: 'App Store', tencent: '应用宝', xiaomi: 'Xiaomi' };
  const vi = (zh, v) => v && v !== zh ? `<div class="gd">${esc(v)}</div>` : '';
  async function vChina() {
    const d = await load('china.json');
    const C = S.cn;
    if (!d?.sources) return '<div class="note">Chưa có dữ liệu Trung Quốc.</div>';
    const tabs = seg('cn.view', [['agg', 'Bảng tổng hợp'], ['new', 'Game mới'], ['puzzle', 'Puzzle'], ['boards', 'Bảng xếp hạng'], ['news', 'Tin ngành']], '');
    const kindOk = (src) => !C.kind || d.sources.find((s) => s.key === src)?.kind === C.kind;
    const head = `<p class="desc muted">Mini game WeChat / Douyin · TapTap · App Store Trung Quốc · Tencent 应用宝 · Xiaomi. Tên, thể loại và tin đã dịch sang tiếng Việt (máy dịch). Cập nhật ${dmy(d.updated)}.${Object.entries(d.status || {}).filter(([, v]) => typeof v !== 'number').map(([k, v]) => ` <span class="down">${esc(CN_SRC_NAME[k])}: ${esc(v)}</span>`).join('')}</p>`;
    const filt = `<div class="filters" style="margin-top:12px">
      ${seg('cn.kind', [['', 'Tất cả kênh'], ['app', 'App (store)'], ['mini', 'Mini game']], 'Kênh')}
      ${sel('cn.genre', [['', 'Tất cả thể loại'], ...d.genres.map((g) => [g.key, g.name])], 'Thể loại')}
      ${search('cn.q', 'Tên game (Trung / Việt)…')}</div>`;
    const q = (C.q || '').trim().toLowerCase();
    const match = (g) => (!C.genre || (g.genres || []).includes(C.genre)) && (!q || `${g.title} ${g.titleVi || ''} ${g.dev || ''}`.toLowerCase().includes(q));
    const links = (t) => `<a class="gd" target="_blank" rel="noopener" href="https://search.bilibili.com/all?keyword=${encodeURIComponent(t)}">Bilibili ↗</a> · <a class="gd" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(t + ' 游戏')}">YouTube ↗</a>`;
    const genreTags = (g) => (g.genres || []).slice(0, 3).map((k) => `<span class="tag">${esc(d.genres.find((x) => x.key === k)?.name || k)}</span>`).join('') + (g.puzzle ? `<span class="tag" style="background:var(--new-soft);color:var(--new)">${esc(window.GENRE_NAME[g.puzzle] || g.puzzle)}</span>` : '');
    if (C.view === 'news') {
      return tabs + head + `<div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">${(d.news || []).map((n) => `<div class="card news-item"><a class="t" target="_blank" rel="noopener" href="${esc(n.link)}">${esc(n.titleVi || n.title)}</a>
        <div class="gd">${esc(n.title)}</div><div class="gd">${esc(n.source)} · ${dmy(n.date)}</div></div>`).join('') || '<div class="empty">Chưa có tin.</div>'}</div>`;
    }
    if (C.view === 'boards') {
      const keys = Object.keys(d.boards).filter((k) => kindOk(k.split('/')[0]));
      if (!d.boards[C.board] || !keys.includes(C.board)) C.board = keys[0];
      const [src, b] = (C.board || '').split('/');
      const bname = (k) => { const [s, bb] = k.split('/'); const so = d.sources.find((x) => x.key === s); const bo = so?.boards.find((x) => x.key === bb); return `${CN_SRC_NAME[s]} · ${bo?.name || bb}`; };
      const items = (d.boards[C.board] || []).filter(match);
      return tabs + head + filt + `<div class="filters">${sel('cn.board', keys.map((k) => [k, bname(k)]), 'Bảng')}</div>
        <table><thead><tr><th class="num">#</th><th class="num">Đổi</th><th>Game</th><th>Thể loại</th><th class="num">Điểm</th><th>Ghi chú</th></tr></thead><tbody>
        ${items.map((x) => { const dd = x.prev ? x.prev - x.rank : null; return `<tr><td class="num"><b>${x.rank}</b></td>
          <td class="num">${x.prev == null ? '<span class="pill nw">MỚI</span>' : dd > 0 ? `<span class="up">▲${dd}</span>` : dd < 0 ? `<span class="down">▼${-dd}</span>` : '–'}</td>
          <td><div class="tname">${icon(x.icon, 'sm')}<div><a target="_blank" rel="noopener" href="${esc(x.url)}">${esc(x.title)}</a>${vi(x.title, x.titleVi)}<div class="gd">${esc(x.dev || '')}</div></div></div></td>
          <td>${genreTags(x)}<div>${(x.tags || []).slice(0, 4).map((t, i) => `<span class="tag gray" title="${esc(t)}">${esc(x.tagsVi?.[i] || t)}</span>`).join('')}</div></td>
          <td class="num">${x.stats?.score ?? '–'}</td><td class="gd">${esc(x.taglineVi || x.tagline || (x.released ? 'Phát hành ' + x.released : ''))}<br>${links(x.title)}</td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">Không có.</td></tr>'}
        </tbody></table>`;
    }
    let list = d.aggregate.filter((g) => match(g) && g.channels.some((c) => kindOk(c.src)));
    if (C.view === 'new') list = list.filter((g) => daysAgo(g.firstSeen, d.updated) <= 14 || g.channels.some((c) => /new|fresh/.test(c.board)));
    if (C.view === 'puzzle') list = list.filter((g) => g.genres.includes('puzzle') || g.puzzle);
    const L = lim('cn', 100);
    return tabs + head + filt + `<p class="desc muted">Gộp cùng một game ở mọi nguồn. Điểm = cộng điểm của từng nguồn; mỗi nguồn lấy bảng tốt nhất, hạng 1 được 100, hạng cuối bảng gần 0. Game có mặt ở nhiều kênh sẽ lên cao. Bảng "đặt trước" không tính. ${list.length} game.</p>
      <table><thead><tr><th class="num">#</th><th class="num">Đổi</th><th>Game</th><th class="num">Điểm</th><th>Có mặt ở</th><th>Thể loại</th><th>Phát hành</th></tr></thead><tbody>
      ${list.slice(0, L).map((g) => { const dd = g.prev ? g.prev - g.rank : null; return `<tr><td class="num"><b>${g.rank}</b></td>
        <td class="num">${g.prev == null ? '<span class="pill nw">MỚI</span>' : dd > 0 ? `<span class="up">▲${dd}</span>` : dd < 0 ? `<span class="down">▼${-dd}</span>` : '–'}</td>
        <td><div class="tname">${icon(g.icon, 'sm')}<div><a target="_blank" rel="noopener" href="${esc(g.url)}">${esc(g.title)}</a>${vi(g.title, g.titleVi)}<div class="gd">${esc(g.dev || '')}</div><div>${links(g.title)}</div></div></div></td>
        <td class="num"><b>${g.score}</b></td>
        <td class="gd">${g.channels.map((c) => { const so = d.sources.find((s) => s.key === c.src); return `${esc(CN_SRC_NAME[c.src])} #${c.rank}<br><span style="font-size:11px">${esc(so?.boards.find((b) => b.key === c.board)?.name || c.board)}</span>`; }).join('<br>')}</td>
        <td>${genreTags(g)}<div>${(g.tags || []).slice(0, 4).map((t) => `<span class="tag gray" title="${esc(t.zh)}">${esc(t.vi || t.zh)}</span>`).join('')}</div></td>
        <td class="gd">${esc(g.released || '')}</td></tr>`; }).join('')}
      </tbody></table>${moreBtn('cn', list.length, L)}`;
  }

  /* ================= Tab: Steam ================= */
  async function vSteam() {
    const d = await load('steam.json');
    const T = S.steam;
    if (!d?.boards) return '<div class="note">Chưa có dữ liệu Steam.</div>';
    const boards = (d.boardList || []).filter((b) => d.boards[b.key]);
    if (!d.boards[T.list]) T.list = boards[0]?.key;
    const b = d.boards[T.list] || { ids: [] };
    let rows = b.ids.map((id, n) => ({ id, rank: n + 1, prev: b.prev?.[id], g: d.games[id] || {} }));
    const tagCount = {};
    for (const r of rows) for (const t of r.g.tags || []) tagCount[t] = (tagCount[t] || 0) + 1;
    if (T.tag) rows = rows.filter((r) => (r.g.tags || []).includes(T.tag));
    if (T.fresh) rows = rows.filter((r) => /^\d{4}-/.test(r.g.rel || '') && daysAgo(r.g.rel, d.updated) <= (d.freshDays || 30));
    const q = (T.q || '').trim().toLowerCase();
    if (q) rows = rows.filter((r) => `${r.g.name} ${r.g.dev} ${r.g.pub}`.toLowerCase().includes(q));
    const desc = { topsellers: `Top bán chạy trong tuần trên Steam (doanh thu, cửa hàng Mỹ), như Steam Charts nhưng chỉ tính game. Tuần bắt đầu ${dmy(b.week)}.`, mostplayed: 'Số người chơi cùng lúc cao nhất hôm qua.', trending: 'Game mới ra được nhiều người quan tâm.', upcoming: 'Game sắp ra mắt được thêm vào danh sách mong muốn nhiều.' }[T.list] || '';
    return `<p class="desc muted">Game trên Steam toàn cầu (cửa hàng Mỹ). Dữ liệu lấy qua API Steam; trang store.steampowered.com có thể cần VPN ở Việt Nam. Cập nhật ${dmy(d.updated)}.</p>
      <div class="filters">${seg('steam.list', boards.map((x) => [x.key, x.name]), 'Bảng')}</div>
      <div class="filters">${sel('steam.tag', [['', 'Mọi tag'], ...Object.entries(tagCount).sort((a, b) => b[1] - a[1]).map(([t, n]) => [t, `${t} (${n})`])], 'Tag')}
        ${search('steam.q', 'Tên game, studio…')} ${chk('steam.fresh', `Chỉ game mới ra (${d.freshDays || 30} ngày)`)}</div>
      <p class="desc muted">${esc(desc)} ${rows.length}/${b.ids.length} game.</p>
      <table><thead><tr><th class="num">#</th><th class="num">Đổi</th><th>Game</th><th>Tag</th><th class="num">Đánh giá</th><th>Phát hành</th><th class="num">Giá</th>${b.peak ? '<th class="num">Đỉnh người chơi</th>' : ''}<th></th></tr></thead><tbody>
      ${rows.map((r) => { const g = r.g; const dd = r.prev ? r.prev - r.rank : null; return `<tr>
        <td class="num"><b>${r.rank}</b></td><td class="num">${r.prev === undefined ? '' : r.prev == null ? '<span class="pill nw">MỚI</span>' : dd > 0 ? `<span class="up">▲${dd}</span>` : dd < 0 ? `<span class="down">▼${-dd}</span>` : '–'}</td>
        <td><div class="tname"><img loading="lazy" src="${esc(g.img)}" style="width:110px;border-radius:5px" alt="" onerror="this.style.visibility='hidden'"><div><a target="_blank" rel="noopener" href="https://store.steampowered.com/app/${r.id}/">${esc(g.name || r.id)}</a><div class="gd">${esc(g.dev || '')}${g.pub && g.pub !== g.dev ? ' · ' + esc(g.pub) : ''}</div></div></div></td>
        <td>${(g.tags || []).slice(0, 4).map((t) => `<span class="tag gray">${esc(t)}</span>`).join('')}</td>
        <td class="num ${g.pct >= 80 ? 'up' : g.pct != null && g.pct < 60 ? 'down' : ''}">${g.pct != null ? g.pct + '%' : '–'}<div class="gd">${fmt(g.reviews)} đánh giá</div></td>
        <td class="gd">${esc(g.rel || '')}</td><td class="num">${esc(g.price || '')}${g.discount ? ` <span class="up">-${g.discount}%</span>` : ''}</td>
        ${b.peak ? `<td class="num">${fmt(b.peak[r.id])}</td>` : ''}
        <td class="gd">${b.weeks ? `${b.weeks[r.id]} tuần trên bảng${b.prev?.[r.id] ? ` · tuần trước #${b.prev[r.id]}` : ''}<br>` : ''}${g.trailer ? `<a href="#" data-mp4="${esc(g.trailer)}">▶ Trailer</a> · ` : ''}<a target="_blank" rel="noopener" href="https://steamdb.info/app/${r.id}/">SteamDB</a> · <a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent((g.name || '') + ' gameplay')}">YouTube</a> · <a target="_blank" rel="noopener" href="https://search.bilibili.com/all?keyword=${encodeURIComponent(g.name || '')}">Bilibili</a></td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">Không có.</td></tr>'}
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
    const list = data.items.filter((x) => (!N.tag || x.tags.includes(N.tag)) && (!N.src || x.source === N.src) && (!N.onlyMatched || x.games?.length) && (!N.onlyData || x.isData)
      && (!q || (x.title + ' ' + x.desc).toLowerCase().includes(q)) && daysAgo(x.date, data.updated) <= N.days);
    const L = lim('news', 40);
    const ago = (d) => { const n = daysAgo(d, D.meta.latest || data.updated); return n <= 0 ? 'hôm nay' : n === 1 ? 'hôm qua' : `${n} ngày trước`; };
    return `<div class="filters">${sel('news.src', [['', 'Tất cả nguồn'], ...srcs.map((s) => [s, s])], 'Nguồn')}
      ${seg('news.days', [[7, '7 ngày'], [14, '14 ngày'], [30, '30 ngày'], [60, '60 ngày']], 'Trong')} ${search('news.q', 'Từ khoá…')}
      ${chk('news.onlyMatched', 'Chỉ bài nhắc game trong chart')} ${chk('news.onlyData', 'Chỉ bài số liệu')}</div>
      <div class="chips" style="margin-bottom:14px"><button class="chip ${!N.tag ? 'on' : ''}" data-k="news.tag" data-v="">Tất cả chủ đề</button>
        ${tags.map((t) => `<button class="chip ${N.tag === t ? 'on' : ''}" data-k="news.tag" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <p class="desc muted">${data.items.length} bài · ${data.matched || 0} bài nhắc game trong chart · cập nhật ${dmy(data.updated)}</p>
      <div style="display:flex;flex-direction:column;gap:8px">${list.slice(0, L).map((x) => `<div class="card news-item">
        <div class="gd">${esc(x.source)} · ${ago(x.date)} ${x.isData ? '<span class="tag">Số liệu</span>' : ''}</div>
        <a class="t" target="_blank" rel="noopener" href="${esc(x.link)}">${esc(x.title)}</a>
        ${x.desc ? `<div class="gd">${esc(x.desc)}</div>` : ''}
        ${x.games?.length ? `<div class="row">${x.games.map((g) => `<a href="#" class="chip" data-app="${esc(g.key)}">${esc(g.title)} <b>#${g.rank}</b> ${g.delta > 0 ? '<span class="up">▲ đang lên</span>' : ''}</a>`).join('')}</div>` : ''}</div>`).join('')}</div>
      ${moreBtn('news', list.length, L)}`;
  }

  /* ================= Theo dõi nhà phát hành ================= */
  function followBtn(st, devId, name) {
    if (!devId) return '';
    const pubs = D.cache['publishers.json']?.publishers || [];
    const on = pubs.some((p) => p.store === st && String(p.devId) === String(devId));
    if (!D.meta.repo) return `<span class="gd" title="Thêm vào config/publishers.json">${on ? '✓ Đang theo dõi NPH' : 'NPH: ' + esc(devId)}</span>`;
    const title = `[${on ? 'unfollow' : 'follow'}] ${st}:${devId}${on ? '' : ' | ' + (name || devId)}`;
    return `<a class="btn" target="_blank" rel="noopener" title="Mở issue trên GitHub; workflow sẽ tự cập nhật danh sách theo dõi" href="https://github.com/${esc(D.meta.repo)}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent('Tạo tự động từ Chart Tracker. Bấm "Submit new issue" để ' + (on ? 'bỏ theo dõi' : 'theo dõi') + ' nhà phát hành này.')}">${on ? '✓ Đang theo dõi · Bỏ' : '+ Theo dõi nhà phát hành'}</a>`;
  }

  /* ================= Chi tiết game ================= */
  async function openNg(k) {
    if (D.apps[k]) return openApp(k);
    await load('publishers.json');
    const ng = (await load('newgames.json'))?.items?.find((x) => x.key === k);
    const pn = (D.cache['publishers.json']?.newApps || []).find((x) => x.key === k);
    const x = ng || pn;
    if (!x) return;
    const st = k.split(':')[0], id = k.slice(st.length + 1);
    const url = x.url || (st === 'gplay' ? `https://play.google.com/store/apps/details?id=${id}` : `https://apps.apple.com/us/app/id${id}`);
    $('#modal-body').innerHTML = `<div class="row" style="gap:14px">${icon(x.icon)}<div><h2 style="margin:0;font-size:18px">${esc(x.title)}</h2><div class="gd">${esc(x.dev || x.seed || '')} · ${STORE_NAME[st]}</div></div>
      <div style="margin-left:auto" class="row"><a class="btn" target="_blank" rel="noopener" href="${esc(url)}">Mở trên store ↗</a>
      <a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.title + ' gameplay')}">▶ Gameplay</a>${followBtn(st, x.devId, x.dev)}</div></div>
      <div class="kv"><div><b>${dmy(x.rel || x.released)}</b><span>Ngày phát hành</span></div><div><b>${x.installs ? fmt(x.installs) + '+' : '–'}</b><span>Lượt cài</span></div>
      <div><b>${fmt(x.ratings)}</b><span>Đánh giá</span></div><div><b>${x.score ? x.score.toFixed(2) + '★' : '–'}</b><span>Rating</span></div>
      <div><b>${x.momentum ?? '–'}</b><span>Đà tăng (phân vị)</span></div><div><b>${esc(x.foundBy || 'NPH theo dõi')}</b><span>Tìm thấy qua</span></div></div>
      <p class="gd">Game này chưa vào bảng xếp hạng nào nên chưa có biểu đồ hạng.</p>`;
    $('#modal').hidden = false;
  }
  function openPlayable(url, land) {
    $('#modal-body').innerHTML = `<div class="pl-frame-wrap"><div class="row" style="justify-content:center;margin-bottom:10px">
      <button class="btn" data-act="rotate">⟳ Xoay ngang/dọc</button><button class="btn" data-act="replay">↺ Chơi lại</button><a class="btn" target="_blank" rel="noopener" href="${esc(url)}">Mở tab mới ↗</a></div>
      <div class="phone ${land ? 'land' : ''}" id="phone"><iframe id="plframe" src="${esc(url)}" sandbox="allow-scripts allow-same-origin allow-popups" allow="autoplay; fullscreen"></iframe></div></div>`;
    $('#modal').hidden = false;
  }
  function openMedia(url) {
    const yt = url.match(/(?:v=|youtu\.be\/)([\w-]{11})/);
    $('#modal-body').innerHTML = yt ? `<div style="aspect-ratio:16/9"><iframe width="100%" height="100%" style="border:0;border-radius:10px" src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`
      : `<video src="${esc(url)}" controls autoplay style="width:100%;max-height:75vh;border-radius:10px;background:#000"></video>`;
    $('#modal').hidden = false;
  }

  const ADSRC = { meta: 'Meta', tiktok: 'TikTok', apple: 'App Store', google: 'Google' };
  async function openApp(k) {
    await load('publishers.json');
    const a = D.apps[k] || {};
    const adsData = await load('ads.json');
    const appId = k.slice(k.indexOf(':') + 1);
    const tl = (a.t || '').toLowerCase();
    const myAds = (adsData?.items || []).filter((x) => x.appId === appId || (x.gameName || '').toLowerCase() === tl || (x.source === 'google' && a.d && (x.page || '').toLowerCase().startsWith((a.d || '').toLowerCase().split(/[ ,.]/)[0]))).sort((p, q) => q.score - p.score);
    const adv = myAds.find((x) => x.source === 'google')?.libraryUrl?.replace(/\/creative\/.*$/, '?region=US') || null;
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
        <a class="btn" target="_blank" rel="noopener" href="https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(a.t || '')}&search_type=keyword_unordered">Meta Ads ↗</a>
        ${followBtn(store(k), a.di, a.d)}</div></div>
      <div class="row" style="margin-top:10px;gap:6px"><span class="gd">Tra quảng cáo:</span>
        <a class="btn" target="_blank" rel="noopener" href="https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en?period=30&region=US" title="Gõ tên game vào ô tìm kiếm của trang">TikTok Top Ads ↗</a>
        <a class="btn" target="_blank" rel="noopener" href="https://library.tiktok.com/ads" title="Thư viện quảng cáo TikTok (EU)">TikTok Ad Library ↗</a>
        ${adv ? `<a class="btn" target="_blank" rel="noopener" href="${esc(adv)}">Google Ads ↗</a>` : ''}
        <a class="btn" target="_blank" rel="noopener" href="https://adrepository.apple.com/" title="Gõ tên game hoặc nhà phát hành">Apple Ads ↗</a>
        <a class="btn" target="_blank" rel="noopener" href="https://app.sensortower.com/overview/${encodeURIComponent(k.slice(k.indexOf(':') + 1))}?country=US">Sensor Tower ↗</a>
        <a class="btn" target="_blank" rel="noopener" href="https://appgrowing.net/" title="Gõ tên game vào ô tìm kiếm của trang">AppGrowing ↗</a></div>
      ${myAds.length ? `<h3 style="font-size:14px;margin:16px 0 6px">Quảng cáo đã thu thập (${myAds.length}) <a href="#/ads" data-adgame="${esc(myAds[0].game)}" class="gd">xem tất cả →</a></h3>
        <div class="grid ads" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">${myAds.slice(0, 8).map((x) => `<div class="card ad"><div class="ad-media" ${x.video ? `data-play="${esc(x.video)}"` : ''}>${x.thumb ? `<img loading="lazy" src="${esc(x.thumb)}" alt="" onerror="this.remove()">` : `<div class="ad-text">${esc(x.format)}</div>`}${x.video ? '<span class="play">▶</span>' : ''}</div>
          <div class="b gd">${esc(ADSRC[x.source] || x.source)} · ${x.days} ngày · điểm ${x.score}<br>${x.active ? '🟢 đang chạy' : '⏹ đã dừng'} · <a target="_blank" rel="noopener" href="${esc(x.libraryUrl)}">↗</a></div></div>`).join('')}</div>` : ''}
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
  const VIEWS = { overview: vOverview, digest: vDigest, report: vReport, chart: vChart, pubs: vPubs, newgames: vNewGames, ads: vAds, playable: vPlayable, china: vChina, steam: vSteam, news: vNews };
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
    const b = e.target.closest('[data-k][data-i], [data-k][data-v], [data-more], [data-app], [data-vid], [data-toggle], [data-act], [data-ng], [data-play], [data-playable], [data-mp4], [data-adgame], [data-pin]');
    if (!b) { if (e.target.id === 'modal') $('#modal').hidden = true; return; }
    if (b.dataset.act === 'close') { $('#modal').hidden = true; $('#modal-body').innerHTML = ''; return; }
    if (b.dataset.act === 'rotate') { $('#phone')?.classList.toggle('land'); return; }
    if (b.dataset.act === 'replay') { const f = $('#plframe'); if (f) f.src = f.src; return; }
    if (b.dataset.pin) { e.stopPropagation(); const pins = new Set(S.rep.pins || []); pins.has(b.dataset.pin) ? pins.delete(b.dataset.pin) : pins.add(b.dataset.pin); setP('rep.pins', [...pins]); render(); return; }
    if (b.dataset.ng) { e.preventDefault(); openNg(b.dataset.ng); return; }
    if (b.dataset.adgame) { setP('ads.game', b.dataset.adgame); $('#modal').hidden = true; if (S.tab === 'ads') render(); return; }
    if (b.dataset.play) { openMedia(b.dataset.play); return; }
    if (b.dataset.mp4) { e.preventDefault(); openMedia(b.dataset.mp4); return; }
    if (b.dataset.playable) { openPlayable(b.dataset.playable, b.dataset.land === '1'); return; }
    if (b.dataset.more) { more[b.dataset.more] = (more[b.dataset.more] || 0) + 60 + (lim(b.dataset.more, 0)); render(); return; }
    if (b.dataset.app) { e.preventDefault(); openApp(b.dataset.app); return; }
    if (b.dataset.vid) { openVideo(b.dataset.vid); return; }
    if (b.dataset.toggle) { const r = document.getElementById(b.dataset.toggle); if (r) r.hidden = !r.hidden; return; }
    if (b.dataset.i != null) { setP(b.dataset.k, OPTS[b.dataset.k][+b.dataset.i][0]); }
    else if (b.dataset.v != null) { setP(b.dataset.k, b.dataset.v); }
    Object.keys(more).forEach((m) => delete more[m]);
    render();
  });
  // Tìm game nhanh ở thanh trên cùng
  let st2;
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'gsearch') return;
    clearTimeout(st2);
    st2 = setTimeout(async () => {
      const q = e.target.value.trim().toLowerCase();
      const box = $('#gresults');
      if (q.length < 2) { box.hidden = true; return; }
      const h = await hist(S.cc);
      const n = h.dates.length - 1;
      const best = (k) => { let r = 999; for (const ch of Object.values(h.charts)) { const v = ch[k]?.[n]; if (v && v < r) r = v; } return r; };
      const res = Object.entries(D.apps).filter(([, a]) => `${a.t} ${a.d}`.toLowerCase().includes(q))
        .map(([k, a]) => ({ k, a, r: best(k), hit: (a.t || '').toLowerCase().includes(q) })).sort((x, y) => y.hit - x.hit || x.r - y.r).slice(0, 12);
      box.innerHTML = res.map(({ k, a, r }) => `<div class="gr" data-app="${esc(k)}">${icon(a.i, 'sm')}<div><div class="gt">${esc(a.t)}</div><div class="gd">${esc(a.d || '')} · ${STORE_NAME[store(k)]}${r < 999 ? ' · #' + r : ''}</div></div></div>`).join('') || '<div class="gd" style="padding:10px">Không thấy game.</div>';
      box.hidden = false;
    }, 200);
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.gsearch')) { const b = $('#gresults'); if (b) b.hidden = true; } }, true);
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
