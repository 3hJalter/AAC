/* Chart Tracker – giao diện tĩnh, đọc dữ liệu JSON do crawler xuất ra trong ./data */
(() => {
  'use strict';

  /* ================= Trạng thái ================= */
  const DEFAULT = {
    tab: 'home', cc: 'us', watchLocal: [], compare: [], mech: '', prof: null, ideaFilter: '', rvScope: 'fit', theme: 'auto', cmp: 1, store: 'all', genre: 'all', g1: 'all', g2: '', hideNG: true, fitOnly: true,
    ov: { sort: 'delta' },
    chart: { store: 'gplay', cat: 'all', coll: 'free', move: 'all', win: 30, sort: 'rank', q: '' },
    pub: { view: 'watch', store: 'all', win: 30, sort: 'games', q: '' },
    ng: { win: 60, store: 'all', cat: 'all', scale: 0, rating: 0, sort: 'mom', hideCharted: false, cluster: '', q: '' },
    ads: { scope: 'fit', ug: '', mech: '', perGame: true, src: '', format: '', run: 0, onlyNew: false, onlyActive: false, sort: 'score', game: '', q: '' },
    vid: { tab: 'playable', src: '', mech: '', onlyChart: false, onlyNew: false, game: '', sort: 'views', q: '' },
    cn: { view: 'agg', kind: '', genre: '', ug: '', q: '', board: '' },
    steam: { list: 'puzzle-top', tag: '', ug: '', q: '', fresh: false },
    news: { tag: '', src: '', q: '', days: 30, onlyMatched: false, onlyData: false },
    day: '',
    rep: { date: '', sort: 'score', pins: ['pathrpg'] },
  };
  let S;
  try { S = deepMerge(structuredClone(DEFAULT), JSON.parse(localStorage.getItem('ct-state') || '{}')); } catch { S = structuredClone(DEFAULT); }
  const save = () => { try { localStorage.setItem('ct-state', JSON.stringify(S)); } catch {} };
  const more = {};
  function deepMerge(a, b) { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] ? deepMerge(a[k], b[k]) : b[k]; return a; }
  const getP = (p) => (p.startsWith('prof.') ? prof()[p.slice(5)] : p.split('.').reduce((o, k) => o?.[k], S));
  const setP = (p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((o, k) => (o[k] ??= {}), S)[last] = v; save(); };

  // Menu theo luồng làm việc: hôm nay làm gì → tìm cơ hội → học từ đối thủ → quốc tế → hệ thống
  // [khoá, tên, mục đích hiển thị dưới tiêu đề trang]
  const GROUPS = [
    ['today', 'Hôm nay', [
      ['home', 'Việc hôm nay', '3 game nên chơi thử, concept để prototype và tín hiệu thị trường đáng chú ý trong ngày.'],
      ['report', 'Báo cáo ngày', 'Bản tin đầy đủ: điểm từng cơ chế, đề xuất, nhận định AI và lịch sử các ngày.'],
      ['ideas', 'Sổ ý tưởng', 'Ghi chú khi chơi thử và các concept bạn đã lưu. Lưu trên trình duyệt này, có thể xuất ra file.'],
    ]],
    ['find', 'Tìm cơ hội', [
      ['genres', 'Thể loại & hướng lai', 'Thể loại nào đang chiếm chỗ, đang nóng hay đang lên ở Trung Quốc, và cơ chế nào đem sang thể loại khác còn ít người làm.'],
      ['mechs', 'Cơ chế gameplay', 'Từng cơ chế với điểm cơ hội, độ khả thi khi làm một mình, game tiêu biểu và quảng cáo.'],
      ['newgames', 'Game mới', 'Game phát hành trong 60 ngày, xếp theo đà tăng lượt cài / đánh giá. Bắt tín hiệu trước khi game lên bảng xếp hạng.'],
      ['chart', 'Bảng xếp hạng', 'Top miễn phí và doanh thu của 2 store, 5 nước, theo danh mục.'],
      ['overview', 'Biến động hạng', 'Game tăng / giảm hạng mạnh, game mới vào bảng, so với ngày bạn chọn.'],
      ['digest', 'Tóm tắt thị trường', 'Tóm tắt tự động mỗi ngày: kiểu game đang lên, tín hiệu mạnh nhất, NPH nổi bật.'],
    ]],
    ['learn', 'Học từ đối thủ', [
      ['ads', 'Quảng cáo', 'Đối thủ cùng kiểu game đang chạy quảng cáo gì. Quảng cáo chạy lâu, nhiều bản thường đang có lãi.'],
      ['playable', 'Playable & video', 'Chơi thử quảng cáo playable và xem video gameplay của game đang lên.'],
      ['reviews', 'Đánh giá người chơi', 'Lý do người chơi bỏ các game cùng kiểu: chỗ game của bạn có thể làm khác.'],
      ['pubs', 'Nhà phát hành', 'Các studio bạn theo dõi: game mới ra và game đang có mặt trên bảng xếp hạng.'],
      ['watch', 'Đang theo dõi', 'Game bạn đánh dấu theo dõi: hạng, lượt cài, đánh giá theo thời gian.'],
      ['compare', 'So sánh game', 'Đặt 2–4 game cạnh nhau để so hạng, lượt cài, rating, quảng cáo.'],
    ]],
    ['world', 'Quốc tế', [
      ['china', 'Trung Quốc', 'Mini game WeChat / Douyin, TapTap, App Store TQ, Tencent, Xiaomi – thường đi trước thị trường quốc tế.'],
      ['steam', 'Steam', 'Bảng bán chạy, mới & thịnh hành, puzzle, idle và quản lý trên Steam để tham khảo ý tưởng.'],
    ]],
    ['sys', 'Hệ thống', [
      ['news', 'Tin ngành', 'Tin từ các trang ngành game, AI chọn bài đáng đọc.'],
      ['health', 'Tình trạng nguồn', 'Nguồn dữ liệu nào đang chạy tốt, nguồn nào lỗi và vì sao.'],
    ]],
  ];
  const TABS = GROUPS.flatMap((g) => g[2]);
  const groupOf = (t) => GROUPS.find((g) => g[2].some(([k]) => k === t)) || GROUPS[0];
  const pageOf = (t) => TABS.find(([k]) => k === t) || TABS[0];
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
  // Rating (và số đánh giá App Store) khác nhau theo nước: luôn ghi rõ nước, và mở store đúng nước đó để đối chiếu được
  const ccName = (c) => D.meta?.countries?.find((x) => x.code === c)?.name || ({ ph: 'Philippines', ca: 'Canada', au: 'Úc' })[c] || String(c || '').toUpperCase();
  const ratingCc = (a) => a?.scc || a?.cc || 'us';
  const storeUrl = (k, cc) => { const id = k.slice(k.indexOf(':') + 1); return k.startsWith('gplay:') ? `https://play.google.com/store/apps/details?id=${encodeURIComponent(id)}&hl=en&gl=${cc}` : `https://apps.apple.com/${cc}/app/id${id}`; };
  const STORE_NAME = { gplay: 'Google Play', ios: 'App Store' };
  const COLORS = ['#2f6bff', '#12a150', '#e8590c', '#b25dff', '#d6336c', '#0ca5b0', '#c27b00', '#5c7cfa', '#868e96', '#37b24d', '#f03e3e', '#7048e8', '#1098ad', '#f59f00'];
  const OPTS = {};

  function sel(path, opts, label) {
    OPTS[path] = opts;
    const cur = getP(path);
    // phần tử thứ 3 (nếu có) = tên nhóm <optgroup>
    let html = '', grp = null;
    opts.forEach(([v, l, g], i) => {
      if ((g || null) !== grp) { if (grp) html += '</optgroup>'; grp = g || null; if (grp) html += `<optgroup label="${esc(grp)}">`; }
      html += `<option value="${i}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
    });
    if (grp) html += '</optgroup>';
    const h = `<select data-k="${path}">${html}</select>`;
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
  // Phân loại thống nhất 2 cấp (crawler/genres.js → data/tags.json): thể loại (g, phụ s) → cơ chế (m)
  const tagOf = (k) => D.tags?.[k] || null;
  const genreName = (k) => D.tagDefs?.genres.find((g) => g.key === k)?.name || k;
  function passTags(k) {
    if (!D.tags) return true;
    const t = tagOf(k);
    if (S.g1 && S.g1 !== 'all' && (!t || (t.g !== S.g1 && !(t.s || []).includes(S.g1)))) return false;
    if (S.g2 && (!t || !t.m.includes(S.g2))) return false;
    return true;
  }
  function genreCtx(h) {
    if (h._g) return h._g;
    if (D.tags) { h._g = (k) => tagOf(k)?.m?.[0] || null; return h._g; } // "kiểu" = cơ chế chính
    const puzzle = new Set();
    for (const [ck, ch] of Object.entries(h.charts)) if (ck.includes('.puzzle.')) for (const k of Object.keys(ch)) puzzle.add(k);
    const cache = {};
    h._g = (k) => (k in cache ? cache[k] : (cache[k] = window.genreOf(D.apps[k]?.t, puzzle.has(k))));
    return h._g;
  }
  // "đúng hồ sơ": casual/puzzle, cơ chế làm được một mình, không phải NPH lớn (crawler/brief.js → data/fit.json)
  // fit.json do crawler tính theo hồ sơ trong repo; hồ sơ riêng trên trình duyệt (⚙ Hồ sơ) lọc thêm ngay tại chỗ
  const isFit = (k) => {
    if (!S.fitOnly || !D.fit) return true;
    const ms = D.fit[k]; if (!ms) return false;
    const p = prof(); const M = D.cache['reports/latest.json']?.mechanics;
    return ms.some((m) => !p.hides.includes(m) && (!M || (M.find((x) => x.key === m)?.build ?? 0) <= p.maxBuild));
  };
  function passes(h, k, storeFilter = S.store) {
    const a = D.apps[k];
    if (S.hideNG && a?.ng) return false;
    if (!isFit(k)) return false;
    if (storeFilter !== 'all' && store(k) !== storeFilter) return false;
    if (D.tags) return passTags(k);
    if (S.genre === 'all') return true;
    const g = genreCtx(h)(k);
    return S.genre === 'puzzle' ? !!g : g === S.genre;
  }
  const hasDay = (h, ck, d) => Object.values(h.charts[ck] || {}).some((r) => r[d]);
  function entries(h, ck, i, j) {
    const out = [];
    // bảng mới thêm chưa có dữ liệu ở ngày so sánh: không coi cả bảng là "mới vào"
    if (j >= 0 && !hasDay(h, ck, j)) j = -1;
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
    const playedToday = (() => { try { const P = JSON.parse(localStorage.getItem('ct-played') || '{}'); const d = D.cache['reports/latest.json']?.brief?.daily || []; return d.length - d.filter((g) => P[g.key]).length; } catch { return 0; } })();
    $('#tabs').innerHTML = GROUPS.map(([gk, gn, pages]) => `<div class="grp"><span>${esc(gn)}</span>${pages.map(([k, n]) =>
      `<a href="#/${k}" class="${S.tab === k ? 'on' : ''}" ${S.tab === k ? 'aria-current="page"' : ''}>${esc(n)}${k === 'home' && playedToday > 0 ? `<span class="cnt" title="Game chưa chơi hôm nay">${playedToday}</span>` : ''}</a>`).join('')}</div>`).join('');
    const [, title, purpose] = pageOf(S.tab);
    $('#ptitle').innerHTML = `<h1>${esc(title)}</h1><p>${esc(purpose)}</p>`;
    document.title = `${title} – Chart Tracker`;
    $('#subtabs').innerHTML = '';
    document.body.classList.remove('menu-open');
  }
  function renderStatus() {
    const m = D.meta;
    const lr = m.lastRun || {};
    const t = lr.finished ? new Date(lr.finished).toLocaleString('vi-VN') : '–';
    const bits = [];
    if (m.mock) bits.push('<span class="badge-mock">DỮ LIỆU MẪU</span>');
    bits.push(`Dữ liệu: ${esc(t)}`);
    if (lr.failed) bits.push(`<span class="down">${lr.failed} bảng lỗi</span>`);
    if (m.repo) bits.push(`<a target="_blank" rel="noopener" href="https://github.com/${esc(m.repo)}/actions/workflows/daily.yml">Chạy cập nhật trên GitHub</a>`);
    $('#status').innerHTML = bits.map((b) => `<span>${b}</span>`).join('');
  }
  async function renderGlobal() {
    if (!GLOBAL_TABS.includes(S.tab)) { $('#globalbar').innerHTML = ''; return; }
    const h = await hist(S.cc);
    const { i, j } = idx(h);
    const g = genreCtx(h);
    const counts = { all: 0, puzzle: 0 };
    const gc = { all: 0 }, mc = {};
    const seen = new Set();
    for (const ch of Object.values(h.charts)) for (const [k, arr] of Object.entries(ch)) {
      if (!arr[i] || seen.has(k)) continue;
      seen.add(k);
      if (S.hideNG && D.apps[k]?.ng) continue;
      if (!isFit(k)) continue;
      counts.all++; gc.all++;
      const gg = g(k);
      if (gg) { counts.puzzle++; counts[gg] = (counts[gg] || 0) + 1; }
      const t = tagOf(k);
      if (t) {
        for (const x of new Set([t.g, ...(t.s || [])])) gc[x] = (gc[x] || 0) + 1;
        if (!S.g1 || S.g1 === 'all' || t.g === S.g1 || (t.s || []).includes(S.g1)) for (const m of t.m) mc[m] = (mc[m] || 0) + 1;
      }
    }
    const genreSel = D.tags ? `${sel('g1', [['all', `Mọi thể loại (${gc.all})`], ...D.tagDefs.genres.filter((x) => gc[x.key]).map((x) => [x.key, `${x.name} (${gc[x.key]})`])], 'Thể loại')}
        ${sel('g2', [['', 'Mọi cơ chế'], ...D.tagDefs.mechs.filter((m) => mc[m.key]).sort((a, b) => mc[b.key] - mc[a.key]).map((m) => [m.key, `${m.name} (${mc[m.key]})`])], 'Cơ chế')}`
      : sel('genre', [['all', `Mọi game (${counts.all})`], ['puzzle', `Tất cả puzzle (${counts.puzzle})`], ...window.GENRES.map(([k, n]) => [k, `${n} (${counts[k] || 0})`]), ['other', 'Puzzle khác']], 'Kiểu game');
    const cmpOpts = [[1, '1 ngày trước'], [3, '3 ngày trước'], [7, '7 ngày trước'], [30, '30 ngày trước']];
    $('#globalbar').innerHTML = `
      <div class="fbar">
        ${sel('cc', D.meta.countries.map((c) => [c.code, c.name]), 'Quốc gia')}
        ${['overview', 'digest', 'chart', 'pubs'].includes(S.tab) ? sel('day', [['', `Mới nhất (${dmy(h.dates.at(-1))})`], ...h.dates.slice(0, -1).reverse().map((d) => [d, dmy(d)])], 'Ngày') : ''}
        ${S.tab !== 'newgames' ? sel('cmp', cmpOpts, 'So với' + (j >= 0 ? ` (${dmy(h.dates[j])})` : '')) : ''}
        ${!['chart', 'newgames'].includes(S.tab) ? sel('store', [['all', 'Cả hai store'], ['gplay', 'Google Play'], ['ios', 'App Store']], 'Store') : ''}
        <span class="sep"></span>
        ${genreSel}
        <span class="sep"></span>
        <div class="field"><span>Phạm vi</span><div class="row" style="gap:12px">${D.fit ? chk('fitOnly', 'Chỉ game đúng hồ sơ') : ''} ${chk('hideNG', 'Ẩn app không phải game')}</div></div>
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
    const freeCharts = charts.filter((ck) => ck.endsWith('.free') && (S.store === 'all' || ck.startsWith(S.store)) && hasDay(h, ck, j));
    const span = Math.min(30, h.dates.length);
    const series = {};
    for (let d = i - span + 1; d <= i; d++) {
      const seen = new Set();
      for (const ck of freeCharts) for (const [k, arr] of Object.entries(h.charts[ck])) {
        if (!arr[d] || arr[d] > 100 || seen.has(k) || (S.hideNG && D.apps[k]?.ng) || !isFit(k)) continue;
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
  // Bản tin hành động (crawler/brief.js): game nên chơi thử, làn cơ chế, cơ chế ghim, concept, việc hôm nay
  function briefCard(b) {
    if (!b) return '';
    const LI = { green: '🟢', yellow: '🟡', red: '🔴' };
    const games = b.games.map((g, i) => `<li><b>${i + 1}. <a href="#" data-ng="${esc(g.key)}">${esc(g.title)}</a></b> – ${esc(g.dev)} (${esc(g.storeName)}) · <a href="${esc(g.url)}" target="_blank" rel="noopener">store ↗</a><br>
      <span class="muted">${LI[g.lane] || '⚪'} ${esc(g.mechName)} · ra mắt ${g.age} ngày${g.speed ? ` · ${esc(g.speed)}` : ''}</span><br>Vì sao: ${esc(g.why.join('; '))}${g.pain ? `<br><span class="down">⚠️ ${esc(g.pain)}</span>` : ''}</li>`).join('');
    const lane = (k, t) => b.lanes[k].length ? `<h3 style="margin:12px 0 4px">${LI[k]} ${t}</h3><ul class="summary">${b.lanes[k].map((x) => `<li><b>${esc(x.name)}</b>: ${esc(x.reason)}${x.examples.length ? ` <span class="muted">(vd: ${esc(x.examples.join(', '))})</span>` : ''}</li>`).join('')}</ul>` : '';
    const pinned = b.pinned.map((p) => `<h3 style="margin:12px 0 4px">Cơ chế bạn ghim: ${esc(p.name)} ${p.lane ? LI[p.lane] : ''}</h3><ul class="summary">${p.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`).join('');
    const concepts = b.concepts.map((c, i) => `<div class="card" style="margin:8px 0"><b>Concept ${i + 1}: ${esc(c.name)}</b>
      <ul class="summary"><li>Core: ${esc(c.core)}</li><li>Meta: ${esc(c.meta)}</li>${c.ref ? `<li>Tham chiếu: ${esc(c.ref)}</li>` : ''}${c.why ? `<li>Vì sao lúc này: ${esc(c.why)}</li>` : ''}${c.risk ? `<li>Rủi ro: ${esc(c.risk)}</li>` : ''}${c.test ? `<li>Đo khi test: ${esc(c.test)}</li>` : ''}</ul>
      <button class="btn no-print" data-idea="${esc(JSON.stringify({ title: c.name, notes: `Core: ${c.core}\nMeta: ${c.meta}\nTham chiếu: ${c.ref || ''}\nRủi ro: ${c.risk}\nĐo: ${c.test}`, source: 'Bản tin ' + b.date }))}">💡 Lưu vào sổ ý tưởng</button></div>`).join('');
    const cross = (b.crossovers || []).length ? `<h3 style="margin:12px 0 4px">Hướng lai thể loại đáng chú ý <a class="gd" href="#/genres">ma trận →</a></h3><ul class="summary">${b.crossovers.map((c) => `<li><b>${esc(c.label)}</b>: ${esc(c.reason)}${c.examples.length ? ` <span class="muted">(vd: ${esc(c.examples.join(', '))})</span>` : ''}</li>`).join('')}</ul>` : '';
    return `${b.daily?.length ? dailyCard(b) : ''}<div class="section card"><h2 style="margin-top:0">Bản tin hành động <span class="tag">lọc theo hồ sơ của bạn</span></h2>
      ${cross}
      ${games ? `<h3 style="margin:8px 0 4px">Game mới tăng mạnh</h3><ul class="summary" style="list-style:none;padding-left:4px">${games}</ul>` : ''}
      ${lane('green', 'Cơ chế còn cửa')}${lane('yellow', 'Nóng nhưng đông')}${lane('red', 'Nên tránh')}${pinned}
      ${concepts ? `<h3 style="margin:12px 0 4px">Concept để prototype <span class="tag gray">${esc(b.conceptSource || '')}</span></h3>${concepts}` : ''}
      ${b.todo.length ? `<h3 style="margin:12px 0 4px">Việc hôm nay</h3><ol>${b.todo.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
      <p class="gd">${esc(b.confidence.join(' '))}</p></div>`;
  }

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
      ${briefCard(r.brief)}
      <div class="section card"><h2 style="margin-top:0">Điểm nổi bật</h2><ul class="summary">${r.highlights.map((h) => `<li>${h.text}</li>`).join('') || '<li>Chưa có.</li>'}</ul></div>
      ${r.ai ? `<div class="section card"><h2 style="margin-top:0">Nhận định AI <span class="tag gray">${esc(r.ai.provider || '')} ${esc(r.ai.model || '')}</span></h2>${r.ai.error ? `<div class="down">Lỗi: ${esc(r.ai.error)}</div>` : md(r.ai.text) + `<button class="btn no-print" data-idea="${esc(JSON.stringify({ title: 'Concept AI ' + r.date, notes: r.ai.text.slice(0, 1500), source: 'Nhận định AI ' + r.date }))}">💡 Lưu nhận định vào sổ ý tưởng</button>`}<p class="gd">Do AI viết dựa trên số liệu bên dưới, cần tự kiểm chứng trước khi quyết định.</p></div>`
        : `<div class="note no-print">Muốn có phần <b>nhận định AI</b> (tóm tắt + 3 concept đề xuất viết bằng lời) mỗi ngày: thêm secret <code>GEMINI_API_KEY</code> (miễn phí tại aistudio.google.com) hoặc <code>ANTHROPIC_API_KEY</code>.</div>`}
      ${profilePanel(r.mechanics)}
      <div class="section"><h2>Đề xuất core gameplay để thử nghiệm ${prof().on ? '<span class="tag">theo hồ sơ của bạn</span>' : ''}</h2>
        <p class="desc">Xếp theo <b>điểm đề xuất</b> = 65% điểm cơ hội thị trường (dữ liệu hôm nay) + 35% độ khả thi khi làm một mình (màn hình dọc, điều khiển 1 ngón, khối lượng làm, hợp meta loop). Độ khả thi là ước lượng chủ quan, sửa trong <code>crawler/mechanics.js</code>.</p>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr))">${(prof().on ? personalRank(r.mechanics).filter((m) => !m.noPropose && (m.inCharts >= 2 || m.newGames >= 3)).slice(0, 5).map((m) => ({ ...m, prototype: r.proposals.find((p) => p.key === m.key)?.prototype || [`Tuần 1: core loop "${m.name}" với 15–20 màn, điều khiển 1 ngón trên màn hình dọc`, `Tuần 2: thêm 1 twist (${m.twists[0]}) + meta tối giản, đo thời gian chơi mỗi phiên và số màn/phiên`, 'Song song: làm 2–3 video creative 15 giây để test CPI/CTR'] })) : r.proposals).map(proposalCard).join('')}</div></div>
      <div class="section"><h2>Tín hiệu theo cơ chế gameplay</h2>
        <p class="desc">Nhận diện theo tên game (tiếng Anh/Trung), một game có thể thuộc nhiều cơ chế. Bấm 📌 để ghim cơ chế bạn đang theo dõi lên đầu. Bấm vào dòng để xem game tiêu biểu.</p>
        <div class="filters no-print">${seg('rep.sort', [['score', 'Điểm đề xuất'], ['opp', 'Cơ hội'], ['feas', 'Khả thi'], ['growth', 'Đang lên'], ['newg', 'Game mới nóng']], 'Sắp xếp')}</div>
        <table><thead><tr><th></th><th>Cơ chế</th><th class="num">Đề xuất</th><th class="num">Cơ hội</th><th class="num">Khả thi</th><th class="num">Trong chart</th><th class="num">Top 100 ±7 ngày</th><th class="num">Tăng hạng</th><th class="num">Game mới (nóng)</th><th class="num">Studio clone</th><th class="num">TQ</th><th class="num">QC chạy</th></tr></thead><tbody>
        ${mech.map((m, i) => `<tr class="click ${pins.has(m.key) ? 'pinned' : ''}" data-toggle="mech${i}">
          <td><button class="pin ${pins.has(m.key) ? 'on' : ''}" data-pin="${esc(m.key)}" title="Ghim">📌</button></td>
          <td><b><a href="#/mechs" data-mech="${esc(m.key)}">${esc(m.name)}</a></b><div class="gd">${esc(m.monet)}</div></td>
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
    if (!h.charts[ck]) return filters + `<div class="empty">Không có bảng này (danh mục này không có trên store đã chọn, hoặc chưa có dữ liệu ngày này).</div>`;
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
    let list = data.items.filter((x) => x.age <= N.win && (N.store === 'all' || x.store === N.store) && isFit(x.key))
      .filter((x) => !N.cluster || x.cluster === N.cluster)
      .filter((x) => { const [mi, mr] = SCALE_V[N.scale]; return x.store === 'gplay' ? (x.installs || 0) >= mi : (x.ratings || 0) >= mr; })
      .filter((x) => !N.rating || (x.score || 0) >= N.rating)
      .filter((x) => D.tags ? passTags(x.key) : (N.cat === 'all' || (N.cat === 'puzzle' ? !!window.genreOf(x.title, /puzzle/i.test(x.genre || '')) : true)))
      .filter((x) => D.tags || S.genre === 'all' || (S.genre === 'puzzle' ? !!window.genreOf(x.title, /puzzle/i.test(x.genre || '')) : window.genreOf(x.title, true) === S.genre))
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
      ${D.tags ? '' : seg('ng.cat', [['all', `Tất cả game ${total.length}`], ['puzzle', `Puzzle ${puzzleCount}`]], 'Nhóm')}
      ${seg('ng.win', [[7, '7 ngày'], [14, '14 ngày'], [30, '30 ngày'], [60, '60 ngày']], 'Phát hành trong')}
      ${seg('ng.store', [['all', 'Cả hai'], ['gplay', 'Google Play'], ['ios', 'App Store']], 'Store')}
      ${sel('ng.scale', SCALES, 'Quy mô tối thiểu')}
      ${seg('ng.rating', [[0, 'Mọi rating'], [4, '≥ 4.0★'], [4.5, '≥ 4.5★']], 'Rating')}
      ${sel('ng.sort', [['mom', 'Đà tăng'], ['gain', 'Tăng gần đây'], ['inst', 'Lượt cài / đánh giá'], ['rating', 'Rating'], ['rel', 'Mới phát hành trước'], ['rank', 'Hạng hiện tại']], 'Sắp xếp')}
      ${search('ng.q', 'Tên game, NPH, từ khoá…')}
      ${chk('ng.hideCharted', 'Ẩn game đã vào chart')}</div>
      <p class="desc muted">${list.length} game · tổng ${data.items.filter((x) => x.store === 'gplay').length} Google Play + ${data.items.filter((x) => x.store === 'ios').length} App Store phát hành trong ${data.days} ngày · quét ${dmy(data.updated)}. Quét riêng từng store theo ${data.terms.length} từ khoá thể loại (Mỹ); Google Play lan thêm theo "game tương tự". Đà tăng = phân vị tốc độ khoảng 7 ngày gần nhất trong cùng store (Android: lượt cài/ngày; iOS: đánh giá/ngày ở Mỹ); game mới thấy dưới 3 ngày tạm dùng trung bình từ ngày ra mắt. Không phải toàn bộ game mới trên store.</p>
      ${data.trends?.length ? `<div class="section"><h2>Kiểu game đang bị clone</h2><p class="desc">Tên game có từ 3 studio cùng ra trong ${data.days} ngày. Bấm để lọc.</p>
        <div class="chips">${N.cluster ? `<button class="chip on" data-k="ng.cluster" data-v="">✕ ${esc(data.trends.find((t) => t.key === N.cluster)?.name || N.cluster)}</button>` : ''}
        ${data.trends.filter((t) => !S.fitOnly || !D.fit || data.items.some((x) => x.cluster === t.key && isFit(x.key))).map((t) => `<button class="chip ${N.cluster === t.key ? 'on' : ''}" data-k="ng.cluster" data-v="${esc(t.key)}">${esc(t.name)} · ${t.devs} studio <b>(Android ${t.gplay}, iOS ${t.ios})</b></button>`).join('')}</div></div>` : ''}
      <table><thead><tr><th>Game</th><th>Phát hành</th><th class="num">Lượt cài / đánh giá</th><th class="num">Tốc độ</th><th class="num">Tăng</th><th class="num">Đà tăng</th><th>Tìm thấy qua</th></tr></thead><tbody>
      ${list.slice(0, L).map((x) => { const gg = D.tags ? tagOf(x.key)?.m?.[0] : window.genreOf(x.title, /puzzle/i.test(x.genre || '')); const gain = x.store === 'gplay' ? x.installsGain : x.ratingsGain; return `<tr class="click" data-ng="${esc(x.key)}">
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
    const hasFit = d.items.some((x) => x.fit !== undefined);
    const inScope = (x) => !hasFit || A.scope === 'all' || (x.fit && !x.byPub);
    const base = d.items.filter((x) => inScope(x) && (!A.mech || (x.mechs || []).includes(A.mech)) && (!A.ug || tagOf(`${x.store}:${x.appId}`)?.g === A.ug));
    let list = base.filter((x) => (!A.src || x.source === A.src) && (!A.format || x.format === A.format) && (!A.onlyActive || x.active) && (!A.onlyNew || x.isNew) && (!A.run || x.days >= A.run) && (!A.game || x.game === A.game));
    const q = (A.q || '').trim().toLowerCase();
    if (q) list = list.filter((x) => `${x.gameName} ${x.page} ${x.title || ''} ${x.body || ''}`.toLowerCase().includes(q));
    const sorters = { score: (a, b) => b.score - a.score, days: (a, b) => b.days - a.days, variants: (a, b) => b.variants - a.variants, new: (a, b) => (b.startDate || '').localeCompare(a.startDate || '') };
    list.sort(sorters[A.sort] || sorters.score);
    if (A.perGame !== false && !A.game) { const c = {}; list = list.filter((x) => (c[x.game] = (c[x.game] || 0) + 1) <= 3); } // đa dạng: tối đa 3 QC mỗi game
    const formats = [...new Set(d.items.map((x) => x.format))].filter(Boolean);
    const gMap = new Map();
    for (const x of base) { const g = gMap.get(x.game) || { n: 0, name: x.gameName, grp: x.byPub ? 'Theo nhà phát hành (Google không tách theo game)' : x.fit ? 'Đúng hồ sơ (casual/puzzle, làm được một mình)' : 'Game khác (tham khảo)' }; g.n++; gMap.set(x.game, g); }
    const GO = ['Đúng hồ sơ (casual/puzzle, làm được một mình)', 'Game khác (tham khảo)', 'Theo nhà phát hành (Google không tách theo game)'];
    const games = [...gMap.entries()].sort((a, b) => GO.indexOf(a[1].grp) - GO.indexOf(b[1].grp) || b[1].n - a[1].n).map(([k, g]) => [k, `${g.name} · ${g.n} QC`, hasFit ? g.grp : undefined]);
    const mechCount = {};
    for (const x of d.items.filter(inScope)) for (const m of x.mechs || []) mechCount[m] = (mechCount[m] || 0) + 1;
    if (D.cache['reports/latest.json'] === undefined) await load('reports/latest.json');
    const MN = Object.fromEntries((D.cache['reports/latest.json']?.mechanics || []).map((m) => [m.key, m.name]));
    const W = d.weights || {};
    const L = lim('ads', 48);
    const PL = { TIKTOK: 'TikTok', FACEBOOK: 'FB', INSTAGRAM: 'IG', AUDIENCE_NETWORK: 'AN', MESSENGER: 'MSG', THREADS: 'TH', GOOGLE: 'Google', APPSTORE_SEARCH_RESULTS: 'Kết quả tìm kiếm', APPSTORE_TODAY_TAB: 'Tab Today', APPSTORE_SEARCH_TAB: 'Tab tìm kiếm', APPSTORE_PRODUCT_PAGE: 'Trang sản phẩm' };
    return `<details class="howto"><summary>Cách dùng trang này</summary><div>Xem đối thủ <b>cùng kiểu game với bạn</b> đang quảng cáo thế nào: video mở đầu ra sao, bán cảm giác gì.
      Quảng cáo <b>chạy càng lâu</b> và <b>nhân càng nhiều bản</b> thì càng có khả năng đang có lãi, nên đáng học để làm video test cho prototype. Mặc định chỉ hiện game đúng hồ sơ; chọn "Tất cả" để xem cả game lớn.</div></details>
      <div class="filters">
      ${hasFit ? seg('ads.scope', [['fit', 'Đúng hồ sơ'], ['all', 'Tất cả']], 'Phạm vi') : ''}
      ${D.tags ? sel('ads.ug', [['', 'Mọi thể loại'], ...D.tagDefs.genres.map((g) => [g.key, g.name])], 'Thể loại') : ''}
      ${sel('ads.mech', [['', 'Mọi cơ chế'], ...Object.entries(mechCount).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, `${MN[k] || k} · ${n} QC`])], 'Cơ chế')}
      ${seg('ads.src', [['', 'Mọi nguồn'], ...Object.entries(d.sources).filter(([k]) => d.sourceCounts?.[k] || (k === 'meta' && d.meta) || (k === 'tiktok' && d.tiktok)).map(([k, v]) => [k, `${v} ${d.sourceCounts?.[k] || 0}`])], 'Nguồn')}
      ${sel('ads.format', [['', 'Mọi định dạng'], ...formats.map((f) => [f, f])], 'Định dạng')}
      ${seg('ads.run', [[0, 'Mọi thời lượng'], [7, '≥ 7 ngày'], [30, '≥ 30 ngày'], [60, '≥ 60 ngày']], 'Thời gian chạy')}
      ${sel('ads.game', [['', `Mọi game (${games.length})`], ...games], 'Game')}
      ${sel('ads.sort', [['score', 'Điểm'], ['days', 'Số ngày chạy'], ['variants', 'Số bản nhân'], ['new', 'Mới bắt đầu']], 'Sắp xếp')}
      ${search('ads.q', 'Game, trang, nội dung…')}
      ${chk('ads.onlyActive', 'Chỉ đang chạy')} ${chk('ads.onlyNew', 'Chỉ mới thấy (7 ngày)')} ${chk('ads.perGame', 'Tối đa 3 QC mỗi game')}</div>
      <p class="desc"><b>${list.length}</b> quảng cáo khớp bộ lọc${A.perGame !== false && !A.game ? ' (đang hiện tối đa 3 quảng cáo tốt nhất mỗi game; bỏ chọn ô trên hoặc chọn 1 game để xem hết)' : ''}.</p>
      <p class="desc muted">${d.total} quảng cáo · ${games.length} game · quét lần cuối ${dmy(d.updated)}. Một kho chung từ ${d.meta ? 'Meta Ad Library, ' : ''}${d.tiktok ? 'TikTok Commercial Content Library, ' : ''}App Store (Apple Ad Repository, chỉ các nước EU) và Google Ads Transparency, xếp theo cùng một điểm: ${Math.round(W.days * 100)}% số ngày chạy + ${Math.round(W.impressions * 100)}% thứ tự hiển thị nguồn trả về + ${Math.round(W.variants * 100)}% số bản nhân (App Store: số nước; Google: số QC dùng cùng video) + ${Math.round(W.platforms * 100)}% số nền tảng; quảng cáo đã dừng nhân ${d.stoppedFactor}. Không nguồn nào công khai lượt xem nên số ngày chạy là chỉ số chính.${d.meta ? '' : ' <b>Meta chưa bật</b>: thêm secret <code>META_TOKEN</code>.'}${d.tiktok ? '' : ' <b>TikTok chưa bật</b>: cần được duyệt Commercial Content API rồi thêm <code>TIKTOK_CLIENT_KEY</code>, <code>TIKTOK_CLIENT_SECRET</code> (xem README).'}</p>
      ${(() => {
        if (d.sourceStatus) {
          // lần chạy gần nhất: mỗi nguồn quét được bao nhiêu game, lỗi bao nhiêu, có bị dừng không
          return Object.entries(d.sourceStatus).filter(([, v]) => v.fail || (v.stopped && !/^chưa có/.test(v.stopped))).map(([src, v]) =>
            `<div class="note" style="margin:0 0 10px"><b>${esc(src)}</b> (lần quét ${dmy(d.updated)}): ${v.ok} game OK, ${v.fail} lỗi${v.skipped ? `, ${v.skipped} để lần sau` : ''}.${v.stopped ? ` ${esc(v.stopped)}` : ''}${v.lastError ? `<div class="gd">Lỗi gần nhất: <code>${esc(v.lastError.slice(0, 220))}</code></div>` : ''}</div>`).join('');
        }
        const errs = {}; for (const g of d.games || []) { if (g.lastTry !== d.updated) continue; for (const part of String(g.lastError || '').split(' · ')) { const src = part.split(':')[0]; if (src && part) (errs[src] ||= { n: 0, msg: part }).n++; } }
        return Object.entries(errs).map(([src, e]) => `<div class="note" style="margin:0 0 10px"><b>${esc(src)}</b> lỗi ở ${e.n} game. Ví dụ: <code>${esc(e.msg.slice(0, 260))}</code></div>`).join('');
      })()}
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
    let list = d.items.filter((x) => (!V.src || x.source === V.src) && (!V.onlyChart || x.chart) && (!V.onlyNew || x.isNew) && (!V.mech || (x.mech || []).includes(V.mech)));
    const rp = await reportLatest();
    const mechOpts = (rp?.mechanics || []).filter((m) => d.items.some((x) => (x.mech || []).includes(m.key))).map((m) => [m.key, `${m.name} (${d.items.filter((x) => (x.mech || []).includes(m.key)).length})`]);
    const q = (V.q || '').trim().toLowerCase();
    if (q) list = list.filter((x) => `${x.name} ${x.category}`.toLowerCase().includes(q));
    const L = lim('pl', 48);
    const srcs = [...new Set(d.items.map((x) => x.source))];
    return sub + `<div class="filters" style="margin-top:12px">
      ${sel('vid.src', [['', 'Mọi nguồn'], ...srcs.map((s) => [s, `${s} (${d.items.filter((x) => x.source === s).length})`])], 'Nguồn')}
      ${sel('vid.mech', [['', 'Mọi cơ chế'], ...mechOpts], 'Cơ chế')} ${search('vid.q', 'Tên game…')} ${chk('vid.onlyChart', 'Chỉ game đang trong chart')} ${chk('vid.onlyNew', 'Chỉ mới thấy')}</div>
      <p class="desc muted">${list.length}/${d.items.length} playable · ${d.items.filter((x) => x.chart).length} của game đang trong chart · cập nhật ${dmy(d.updated)}. Nguồn: showcase công khai của ${d.sources.filter((s) => s.site).map((s) => `<a target="_blank" rel="noopener" href="${esc(s.site)}">${esc(s.key)}</a>`).join(', ')} và portfolio studio khác. Đây là playable studio làm cho khách hoặc bản demo, không phải toàn bộ playable đang chạy trên thị trường. Playable AppLovin/Unity cần công cụ trả phí.</p>
      <div class="grid pl">${list.slice(0, L).map((x) => `<div class="card pl-card">
        <div class="pl-thumb" data-playable="${esc(x.url)}" data-land="${x.landscape ? 1 : 0}">${x.thumb ? `<img loading="lazy" src="${esc(x.thumb)}" alt="" onerror="this.remove()">` : x.icon ? `<img loading="lazy" src="${esc(x.icon)}" alt="" class="pl-icon">` : '<div class="ad-text">▶</div>'}<span class="play">▶ Chơi thử</span></div>
        <div class="b"><div class="gd">${esc(x.source)}${x.isNew ? ' · <span class="nw">mới</span>' : ''}</div><div class="gt">${esc(x.name)}</div>
          ${x.chart ? `<a href="#" data-app="${esc(x.chart.key)}" class="gd up">#${x.chart.rank} · ${x.chart.charts} bảng</a>` : ''}
          <div class="gd">${esc(x.type || '')} ${x.category ? '· ' + esc(x.category) : ''} · <a target="_blank" rel="noopener" href="${esc(x.url)}">↗</a></div>${(x.mech || []).map((k) => `<span class="tag">${esc(rp?.mechanics.find((m) => m.key === k)?.name || k)}</span>`).join('')}</div></div>`).join('')}</div>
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
      ${D.tagDefs?.cn ? sel('cn.ug', [['', 'Tất cả thể loại'], ...D.tagDefs.genres.filter((g) => Object.values(D.tagDefs.cn).includes(g.key)).map((g) => [g.key, g.name])], 'Thể loại (chung mọi tab)') : sel('cn.genre', [['', 'Tất cả thể loại'], ...d.genres.map((g) => [g.key, g.name])], 'Thể loại')}
      ${search('cn.q', 'Tên game (Trung / Việt)…')}</div>`;
    const q = (C.q || '').trim().toLowerCase();
    const cnMap = D.tagDefs?.cn;
    const match = (g) => (cnMap ? (!C.ug || (g.genres || []).some((k) => cnMap[k] === C.ug)) : (!C.genre || (g.genres || []).includes(C.genre))) && (!q || `${g.title} ${g.titleVi || ''} ${g.dev || ''}`.toLowerCase().includes(q));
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
    const groupOfBoard = (k) => boards.find((x) => x.key === k)?.group || 'Chung';
    const groups = [...new Set(boards.map((x) => x.group || 'Chung'))];
    const grp = groupOfBoard(T.list);
    const q = (T.q || '').trim().toLowerCase();
    // có từ khoá: tìm trong TẤT CẢ các bảng (không chỉ bảng đang chọn), ghi kèm game nằm ở bảng nào
    const where = {};
    for (const x of boards) for (const [n, id] of d.boards[x.key].ids.entries()) (where[id] ||= []).push(`${x.name} #${n + 1}`);
    const b = q ? { ids: Object.keys(d.games).filter((id) => `${d.games[id].name} ${d.games[id].dev} ${d.games[id].pub}`.toLowerCase().includes(q)) } : d.boards[T.list] || { ids: [] };
    let rows = b.ids.map((id, n) => ({ id, rank: n + 1, prev: q ? undefined : b.prev?.[id], g: d.games[id] || {} }));
    const tagCount = {};
    for (const r of rows) for (const t of r.g.tags || []) tagCount[t] = (tagCount[t] || 0) + 1;
    if (T.tag) rows = rows.filter((r) => (r.g.tags || []).includes(T.tag));
    const sg = D.cache['tags.json']?.steam;
    if (sg && T.ug) rows = rows.filter((r) => sg[r.id] === T.ug);
    if (T.fresh) rows = rows.filter((r) => /^\d{4}-/.test(r.g.rel || '') && daysAgo(r.g.rel, d.updated) <= (d.freshDays || 30));
    const desc = { topsellers: `Top bán chạy trong tuần trên Steam (doanh thu, cửa hàng Mỹ), như Steam Charts nhưng chỉ tính game. Tuần bắt đầu ${dmy(b.week)}.`, mostplayed: 'Số người chơi cùng lúc cao nhất hôm qua.', trending: 'Game mới ra được nhiều người quan tâm.', upcoming: 'Game sắp ra mắt được thêm vào danh sách mong muốn nhiều.' }[T.list] || '';
    return `<p class="desc muted">Game trên Steam toàn cầu (cửa hàng Mỹ). Dữ liệu lấy qua API Steam; trang store.steampowered.com có thể cần VPN ở Việt Nam. Cập nhật ${dmy(d.updated)}.</p>
      <div class="filters">${groups.length > 1 ? `<div class="field"><span>Nhóm</span><div class="seg">${groups.map((g) => `<button data-k="steam.list" data-v="${esc(boards.find((x) => (x.group || 'Chung') === g).key)}" class="${g === grp ? 'on' : ''}">${esc(g)}</button>`).join('')}</div></div>` : ''}
        ${sel('steam.list', boards.filter((x) => (x.group || 'Chung') === grp).map((x) => [x.key, x.name]), 'Bảng')}</div>
      <div class="filters">${sg ? sel('steam.ug', [['', 'Mọi thể loại'], ...D.tagDefs.genres.filter((g) => Object.values(sg).includes(g.key)).map((g) => [g.key, g.name])], 'Thể loại (chung mọi tab)') : ''}${sel('steam.tag', [['', 'Mọi tag'], ...Object.entries(tagCount).sort((a, b) => b[1] - a[1]).map(([t, n]) => [t, `${t} (${n})`])], 'Tag')}
        ${search('steam.q', 'Tên game, studio…')} ${chk('steam.fresh', `Chỉ game mới ra (${d.freshDays || 30} ngày)`)}</div>
      <p class="desc muted">${q ? `Tìm "${esc(T.q)}" trong cả ${boards.length} bảng (${Object.keys(d.games).length} game đang theo dõi): ${rows.length} kết quả.` : `${esc(desc)} ${rows.length}/${b.ids.length} game.`}
        ${q ? ` Không thấy game bạn cần? Web chỉ lưu game đang nằm trong ${boards.length} bảng trên: <a target="_blank" rel="noopener" href="https://store.steampowered.com/search/?term=${encodeURIComponent(T.q)}">tìm "${esc(T.q)}" trực tiếp trên Steam</a> hoặc <a target="_blank" rel="noopener" href="https://steamdb.info/search/?a=app&q=${encodeURIComponent(T.q)}">SteamDB</a>.` : ''}</p>
      <table><thead><tr><th class="num">#</th><th class="num">Đổi</th><th>Game</th><th>Tag</th><th class="num">Đánh giá</th><th>Phát hành</th><th class="num">Giá</th>${b.peak ? '<th class="num">Đỉnh người chơi</th>' : ''}<th></th></tr></thead><tbody>
      ${rows.map((r) => { const g = r.g; const dd = r.prev ? r.prev - r.rank : null; return `<tr>
        <td class="num"><b>${r.rank}</b></td><td class="num">${r.prev === undefined ? '' : r.prev == null ? '<span class="pill nw">MỚI</span>' : dd > 0 ? `<span class="up">▲${dd}</span>` : dd < 0 ? `<span class="down">▼${-dd}</span>` : '–'}</td>
        <td><div class="tname"><img loading="lazy" src="${esc(g.img)}" style="width:110px;border-radius:5px" alt="" onerror="this.style.visibility='hidden'"><div><a target="_blank" rel="noopener" href="https://store.steampowered.com/app/${r.id}/">${esc(g.name || r.id)}</a><div class="gd">${esc(g.dev || '')}${g.pub && g.pub !== g.dev ? ' · ' + esc(g.pub) : ''}</div></div></div></td>
        <td>${(g.tags || []).slice(0, 4).map((t) => `<span class="tag gray">${esc(t)}</span>`).join('')}</td>
        <td class="num ${!g.reviews ? '' : g.pct >= 80 ? 'up' : g.pct < 60 ? 'down' : ''}">${g.reviews ? `${g.pct}%<div class="gd">${fmt(g.reviews)} đánh giá</div>` : '–<div class="gd">chưa có đánh giá</div>'}</td>
        <td class="gd">${esc(g.rel || '')}</td><td class="num">${esc(g.price || '')}${g.discount ? ` <span class="up">-${g.discount}%</span>` : ''}</td>
        ${b.peak ? `<td class="num">${fmt(b.peak[r.id])}</td>` : ''}
        <td class="gd">${q && where[r.id] ? `${esc(where[r.id].join(', '))}<br>` : ''}${b.weeks ? `${b.weeks[r.id]} tuần trên bảng${b.prev?.[r.id] ? ` · tuần trước #${b.prev[r.id]}` : ''}<br>` : ''}${g.trailer ? `<a href="#" data-mp4="${esc(g.trailer)}">▶ Trailer</a> · ` : ''}<a target="_blank" rel="noopener" href="https://steamdb.info/app/${r.id}/">SteamDB</a> · <a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent((g.name || '') + ' gameplay')}">YouTube</a> · <a target="_blank" rel="noopener" href="https://search.bilibili.com/all?keyword=${encodeURIComponent(g.name || '')}">Bilibili</a></td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">Không có.</td></tr>'}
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
      ${Array.isArray(data.aiDigest) && data.aiDigest.length ? `<div class="card section"><h2 style="margin-top:0">🤖 5 tin nên đọc (AI chọn)</h2>${data.aiDigest.map((x) => `<div style="padding:6px 0;border-bottom:1px solid var(--line)"><a class="t" target="_blank" rel="noopener" href="${esc(x.link)}"><b>${esc(x.title)}</b></a><div>${esc(x.summary || '')}</div><div class="gd">${esc(x.source)} · ${esc(x.why || '')}</div></div>`).join('')}</div>` : ''}
      <div style="display:flex;flex-direction:column;gap:8px">${list.slice(0, L).map((x) => `<div class="card news-item">
        <div class="gd">${esc(x.source)} · ${ago(x.date)} ${x.isData ? '<span class="tag">Số liệu</span>' : ''}</div>
        <a class="t" target="_blank" rel="noopener" href="${esc(x.link)}">${esc(x.title)}</a>
        ${x.desc ? `<div class="gd">${esc(x.desc)}</div>` : ''}
        ${x.games?.length ? `<div class="row">${x.games.map((g) => `<a href="#" class="chip" data-app="${esc(g.key)}">${esc(g.title)} <b>#${g.rank}</b> ${g.delta > 0 ? '<span class="up">▲ đang lên</span>' : ''}</a>`).join('')}</div>` : ''}</div>`).join('')}</div>
      ${moreBtn('news', list.length, L)}`;
  }

  /* ================= Tiện ích dùng chung cho các tab mới ================= */
  const MECH_CACHE = {};
  async function reportLatest() { const ix = await load('reports/index.json'); return ix?.dates?.[0] ? load(`reports/${ix.dates[0]}.json`) : null; }
  async function aiMechs() { return (await load('ai-mechanics.json')) || {}; }
  function mechMatch(m, key, title, aim) {
    try { if (new RegExp(m.re, 'i').test(title || '')) return true; } catch { /* bỏ qua */ }
    return !!(aim && key && (aim[key] || []).includes(m.key));
  }
  // ước lượng thô lượt tải/ngày = đánh giá mới/ngày × tỉ lệ lượt cài/đánh giá (trung vị của Google Play)
  let RATIO = null;
  function dlRatio() {
    if (RATIO) return RATIO;
    const rs = Object.values(D.apps).filter((a) => a.inst && a.rv > 200).map((a) => a.inst / a.rv).sort((a, b) => a - b);
    RATIO = rs.length ? rs[Math.floor(rs.length / 2)] : 100;
    return RATIO;
  }
  const estDl = (a) => { const m = momentum(a); return m != null && m > 0 ? Math.round(m * dlRatio()) : null; };
  async function allHists() { for (const c of D.meta.countries) await hist(c.code); return D.hist; }
  function bestRanks(h, k) {
    const n = h.dates.length;
    const series = new Array(n).fill(0);
    let charts = 0;
    for (const ch of Object.values(h.charts)) {
      const a = ch[k]; if (!a) continue;
      if (a[n - 1]) charts++;
      for (let i = 0; i < n; i++) if (a[i] && (!series[i] || a[i] < series[i])) series[i] = a[i];
    }
    return { series, now: series[n - 1] || 0, prev: series[n - 2] || 0, charts };
  }
  const appOrNg = async (k) => {
    if (D.apps[k]) return { ...D.apps[k], key: k };
    const x = (await load('newgames.json'))?.items?.find((i) => i.key === k);
    return x ? { t: x.title, d: x.dev, i: x.icon, u: x.url, rel: x.rel, sc: x.score, rv: x.ratings, inst: x.installs, key: k, ng: true } : { t: k, key: k };
  };
  const watchKeys = () => [...new Set([...(D.cache['config-watchlist.json'] || []).map((w) => w.key), ...(S.watchLocal || [])])];
  function watchBtn(k, title) {
    const on = watchKeys().includes(k);
    const repoOn = (D.cache['config-watchlist.json'] || []).some((w) => w.key === k);
    const st = k.slice(0, k.indexOf(':')), id = k.slice(k.indexOf(':') + 1);
    const issue = D.meta.repo ? `https://github.com/${D.meta.repo}/issues/new?title=${encodeURIComponent(`[${repoOn ? 'unwatch' : 'watch'}] ${st}:${id}${repoOn ? '' : ' | ' + (title || id)}`)}&body=${encodeURIComponent('Tạo tự động từ Chart Tracker. Bấm "Submit new issue" để ' + (repoOn ? 'bỏ theo dõi' : 'theo dõi (nhận cảnh báo hằng ngày)') + ' game này.')}` : null;
    return `<button class="btn" data-watch="${esc(k)}">${on ? '★ Đang theo dõi' : '☆ Theo dõi game'}</button>${issue && on && !repoOn ? `<a class="btn" target="_blank" rel="noopener" href="${issue}" title="Lưu vào repo để nhận cảnh báo Telegram/email">🔔 Nhận cảnh báo</a>` : ''}`;
  }
  const compareBtn = (k) => `<button class="btn" data-cmp="${esc(k)}">${(S.compare || []).includes(k) ? '⇄ Bỏ so sánh' : '⇄ So sánh'}</button>`;
  function lineSmall(vals, dates, { invert = false, h = 120 } = {}) { return lineChart([{ name: '', vals }], dates, { h, invert, max: invert ? 200 : undefined }).replace(/<div class="legend">.*<\/div>$/, ''); }

  /* ================= Hồ sơ cá nhân hoá đề xuất ================= */
  const PROF_DEFAULT = { on: true, art: 'low', threeD: false, weeks: 4, likes: [], hides: [], pins: ['pathrpg'], maxBuild: 3, minFeasibility: 70, excludeDevs: [], description: '' };
  const repoProf = () => ({ ...PROF_DEFAULT, ...(D.cache['config-profile.json'] || {}) });
  const prof = () => ({ ...repoProf(), ...(S.prof || {}) });
  const hasLocalProf = () => (!!S.prof && Object.keys(S.prof).some((k) => k !== 'on')) || !!S.rep.pinsTouched;

  /* ===== ⚙ Hồ sơ: sửa trên web, lưu vào repo bằng issue "[profile]" (workflow follow.yml ghi config/profile.json) ===== */
  const PF_KEYS = ['description', 'pins', 'likes', 'hides', 'art', 'threeD', 'weeks', 'maxBuild', 'minFeasibility', 'excludeDevs'];
  let PF = null; // bản nháp trong hộp thoại
  async function openSettings() {
    await load('reports/latest.json');
    const cur = prof();
    PF = Object.fromEntries(PF_KEYS.map((k) => [k, structuredClone(k === 'pins' ? (S.rep.pinsTouched ? S.rep.pins : cur.pins) : cur[k])]));
    $('#modal').hidden = false; renderSettings();
  }
  function renderSettings() {
    const mechs = (D.cache['reports/latest.json']?.mechanics || []).slice().sort((a, b) => a.name.localeCompare(b.name));
    const ok = mechs.filter((m) => m.feasibility >= PF.minFeasibility && m.build <= PF.maxBuild && !PF.hides.includes(m.key));
    const chips = (f, hint) => `<div class="chips" style="margin:4px 0 10px"><span class="lbl">${hint}</span>${mechs.map((m) => `<button class="chip ${PF[f].includes(m.key) ? 'on' : ''}" data-pfchip="${f}:${esc(m.key)}" title="Khả thi ${m.feasibility} · độ khó ${m.build}/5">${esc(m.name)}</button>`).join('')}</div>`;
    const segP = (f, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${PF[f] === v ? 'on' : ''}" data-pfset="${f}" data-pfv='${JSON.stringify(v)}'>${esc(l)}</button>`).join('')}</div>`;
    const local = hasLocalProf();
    $('#modal-body').innerHTML = `<h2 style="margin:0 0 4px">⚙ Hồ sơ của bạn</h2>
      <p class="gd" style="margin:0 0 12px">Hồ sơ quyết định game nào được coi là "đúng hồ sơ" ở mọi trang, bản tin sáng chọn game và cơ chế nào, và AI viết concept cho ai.${local ? ' <b class="nw">Trình duyệt này đang dùng hồ sơ riêng chưa lưu vào repo.</b>' : ''}</p>
      <label class="field"><span>Mô tả về bạn (AI đọc đoạn này)</span><textarea rows="3" data-pftext="description">${esc(PF.description)}</textarea></label>
      <div class="field"><span>📌 Cơ chế đang ghim (luôn có mục riêng trong bản tin, concept 1 xoay quanh nó)</span></div>${chips('pins', '')}
      <div class="field"><span>👍 Cơ chế thích (được ưu tiên khi chọn game nên chơi thử)</span></div>${chips('likes', '')}
      <div class="field"><span>🚫 Cơ chế không muốn làm (loại khỏi "đúng hồ sơ")</span></div>${chips('hides', '')}
      <div class="filters">
        <div class="field"><span>Khả năng art</span>${segP('art', [['low', 'Ít / tự làm'], ['mid', 'Trung bình'], ['high', 'Tốt / có artist']])}</div>
        <div class="field"><span>3D</span>${segP('threeD', [[false, 'Chỉ 2D'], [true, 'Làm được 3D']])}</div>
        <div class="field"><span>Thời gian cho prototype</span>${segP('weeks', [[2, '2 tuần'], [4, '4 tuần'], [8, '8 tuần'], [12, '12+ tuần']])}</div>
        <div class="field"><span>Độ khó tối đa khi làm một mình</span>${segP('maxBuild', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5 (mọi mức)']])}</div>
        <div class="field"><span>Độ khả thi tối thiểu</span>${segP('minFeasibility', [[50, '50'], [60, '60'], [70, '70'], [80, '80']])}</div>
      </div>
      <label class="field"><span>NPH muốn loại thêm (mỗi dòng một tên; NPH lớn như Playrix, King, Supercell… đã loại sẵn)</span><textarea rows="2" data-pftext="excludeDevs">${esc(PF.excludeDevs.join('\n'))}</textarea></label>
      <div class="note" style="margin:10px 0">Với cài đặt này, <b>${ok.length}/${mechs.length}</b> cơ chế được coi là làm được: ${ok.map((m) => esc(m.name.split(' (')[0])).join(', ') || '<i>không có</i>'}.</div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn" style="background:var(--accent);color:#fff" data-act="pf-save-repo">💾 Lưu vào repo (áp dụng cho bản tin, Telegram, AI)</button>
        <button class="btn" data-act="pf-save-local">Chỉ áp dụng trên trình duyệt này</button>
        ${local ? '<button class="btn" data-act="pf-reset">Bỏ hồ sơ riêng, dùng theo repo</button>' : ''}</div>
      <p class="gd" style="margin-top:8px">"Lưu vào repo" mở một issue GitHub đã điền sẵn: bạn chỉ cần bấm <b>Submit new issue</b>. Workflow sẽ ghi vào <code>config/profile.json</code> và tự đóng issue; bản tin dùng hồ sơ mới từ lần crawl tiếp theo. Web áp dụng ngay trên trình duyệt này.</p>`;
  }
  function applyLocal() {
    const { pins, ...rest } = PF;
    setP('prof', { on: prof().on, ...rest });
    S.rep.pins = pins; S.rep.pinsTouched = true; save();
  }
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-pfchip], [data-pfset]');
    if (!c || !PF) return;
    if (c.dataset.pfchip) { const [f, k] = c.dataset.pfchip.split(':'); const l = new Set(PF[f]); l.has(k) ? l.delete(k) : l.add(k); PF[f] = [...l]; }
    else PF[c.dataset.pfset] = JSON.parse(c.dataset.pfv);
    renderSettings();
  });
  document.addEventListener('input', (e) => {
    const t = e.target.closest('[data-pftext]');
    if (!t || !PF) return;
    const f = t.dataset.pftext;
    PF[f] = f === 'excludeDevs' ? t.value.split('\n').map((x) => x.trim()).filter(Boolean) : t.value;
  });
  function personalFeas(m) {
    const p = prof();
    let f = m.feasibility;
    f -= (m.art - 1) * (p.art === 'low' ? 9 : p.art === 'mid' ? 4 : 0);
    if (!p.threeD && m.threeD) f -= 15;
    if (p.weeks <= 4 && m.build > 2) f -= (m.build - 2) * 6;
    if (p.likes.includes(m.key)) f += 12;
    return Math.max(0, Math.min(100, Math.round(f)));
  }
  function personalRank(mechs) {
    const p = prof();
    return mechs.filter((m) => !p.hides.includes(m.key)).map((m) => { const pf = personalFeas(m); return { ...m, pFeas: pf, pScore: Math.round(0.65 * m.opportunity + 0.35 * pf) }; }).sort((a, b) => b.pScore - a.pScore);
  }
  function whyOf(r) {
    const w = [];
    if (r.climbers) w.push(`${r.climbers} lượt tăng hạng ≥10 bậc`);
    if (r.top100Delta) w.push(`${r.top100Delta > 0 ? '+' : ''}${r.top100Delta} game trong top 100 so với 7 ngày trước`);
    if (r.inCharts) w.push(`${r.inCharts} game đang trong bảng xếp hạng`);
    if (r.hotNewGames) w.push(`${r.hotNewGames}/${r.newGames} game mới có đà tăng thuộc top 25%`);
    if (r.china) w.push(`${r.china} game cùng kiểu trong top 150 Trung Quốc`);
    if (r.activeAds) w.push(`${r.activeAds} quảng cáo đang chạy`);
    return w;
  }
  function risksOf(r) {
    const k = [];
    if (r.cloneDevs >= 10) k.push(`Cạnh tranh cao: ${r.cloneDevs} studio ra game kiểu này trong 60 ngày`);
    else if (r.cloneDevs >= 4) k.push(`${r.cloneDevs} studio đang làm, cần điểm khác biệt`);
    if (r.bigPubs?.length) k.push(`NPH lớn ở top 50: ${r.bigPubs.join(', ')}`);
    if (r.art >= 3 && prof().art === 'low') k.push('Cần nhiều art so với hồ sơ của bạn');
    if (r.threeD && !prof().threeD) k.push('Thường làm 3D');
    return k;
  }
  function profilePanel() {
    const p = prof();
    const MN = (k) => mechName(k);
    return `<div class="card no-print" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div><b>⚙ Hồ sơ của bạn</b> <span class="gd">· ghim: ${esc((S.rep.pins || []).map(MN).join(', ') || 'chưa có')} · art ${({ low: 'ít', mid: 'trung bình', high: 'tốt' })[p.art]} · ${p.threeD ? '2D + 3D' : 'chỉ 2D'} · prototype ${p.weeks} tuần · độ khó ≤ ${p.maxBuild}${p.hides.length ? ` · không làm: ${esc(p.hides.map(MN).join(', '))}` : ''}${hasLocalProf() ? ' · <span class="nw">đang dùng hồ sơ riêng của trình duyệt</span>' : ''}</span></div>
      <div class="row" style="gap:6px">${seg('prof.on', [[true, 'Xếp theo hồ sơ'], [false, 'Xếp mặc định']])}<button class="btn" data-act="settings">Sửa hồ sơ</button></div></div>`;
  }
  function proposalCard(p, i) {
    const why = p.why || whyOf(p), risks = p.risks || risksOf(p);
    const feas = p.pFeas ?? p.feasibility, score = p.pScore ?? p.score;
    const ex = (e) => e.key ? `<a href="#" ${e.ng ? `data-ng="${esc(e.key)}"` : `data-app="${esc(e.key)}"`}>${esc(e.text)}</a>` : esc(e.text);
    return `<div class="card">
      <div class="row" style="justify-content:space-between"><h3 style="margin:0;font-size:16px">${i + 1}. <a href="#/mechs" data-mech="${esc(p.key)}">${esc(p.name)}</a></h3><span class="score">${score}</span></div>
      <div class="row gd" style="margin:6px 0">Cơ hội ${bar(p.opportunity, 'var(--up)')} ${p.opportunity} · Khả thi ${bar(feas)} ${feas} · ${esc(p.monet)}</div>
      <p style="margin:6px 0">${esc(p.hook)}</p>
      <div class="gd"><b>Vì sao lúc này</b></div><ul class="summary">${why.map((w) => `<li>${esc(w)}</li>`).join('') || '<li>Chưa đủ dữ liệu</li>'}</ul>
      ${p.examples?.length ? `<div class="gd"><b>Ví dụ</b></div><ul class="summary">${p.examples.map((e) => `<li>${ex(e)}</li>`).join('')}</ul>` : ''}
      ${risks.length ? `<div class="gd"><b>Rủi ro</b></div><ul class="summary down">${risks.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
      <div class="gd"><b>Hướng biến tấu</b></div><ul class="summary">${p.twists.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
      ${p.prototype ? `<div class="gd"><b>Prototype 2 tuần</b></div><ul class="summary">${p.prototype.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
      <div class="row no-print" style="margin-top:8px"><button class="btn" data-idea="${esc(JSON.stringify({ title: p.name, core: p.hook, meta: p.twists[0] || '', notes: why.join('; '), source: 'Đề xuất ' + (D.cache['reports/index.json']?.dates?.[0] || '') }))}">💡 Lưu vào sổ ý tưởng</button></div></div>`;
  }

  /* ================= Trang chủ ================= */
  async function vHome() {
    const r = await reportLatest();
    const h = await hist(S.cc === 'us' ? 'us' : S.cc);
    const ng = await load('newgames.json');
    const ads = await load('ads.json');
    const health = await load('health.json');
    const news = await load('news.json');
    const cn = await load('china.json');
    await load('config-watchlist.json');
    const n = h.dates.length - 1;
    const inChart = new Set(); for (const ch of Object.values(h.charts)) for (const [k, a] of Object.entries(ch)) if (a[n] && isFit(k)) inChart.add(k);
    const bad = (health?.items || []).filter((x) => !x.ok && !x.optional);
    const mh = await load('reports/mechanics-history.json');
    const topM = r ? r.mechanics.slice(0, 5) : [];
    const wk = watchKeys().slice(0, 6);
    const wrows = [];
    for (const k of wk) { const a = await appOrNg(k); const b = bestRanks(h, k); wrows.push({ k, a, b }); }
    const digest = (Array.isArray(news?.aiDigest) ? news.aiDigest : (news?.items || []).filter((x) => x.games?.length)).slice(0, 4);
    const cnUp = (cn?.aggregate || []).filter((g) => g.prev == null || g.prev - g.rank >= 10).slice(0, 4);
    const B = r?.brief;
    const country = D.meta.countries.find((c) => c.code === (S.cc || 'us'))?.name;
    const status = `<div class="statusline">
        <span>Dữ liệu ngày <b>${r ? dmy(r.chartDate || r.date) : '–'}</b></span>
        <span><b>${inChart.size}</b> game ${S.fitOnly && D.fit ? 'đúng hồ sơ ' : ''}trong bảng xếp hạng ${esc(country)}</span>
        <span><b>${(ng?.items || []).filter((x) => x.age <= 7 && isFit(x.key)).length}</b> game mới trong 7 ngày</span>
        <span><b>${fmt((ads?.items || []).filter((x) => x.active).length)}</b> quảng cáo đang chạy</span>
        <a href="#/health" class="${bad.length ? 'down' : ''}">${bad.length ? `${bad.length} nguồn đang lỗi` : 'Mọi nguồn dữ liệu chạy tốt'}</a></div>`;
    if (!B) return status + '<div class="note">Bản tin hôm nay chưa có. Bản tin được tạo sau mỗi lần cập nhật dữ liệu (lịch 7:27 sáng, GitHub có thể chạy trễ).</div>';
    const concept = (c, i) => `<div class="concept"><h3>${B.concepts.length > 1 ? `Concept ${i + 1}: ` : ''}${esc(c.name)}</h3><dl>
        <dt>Core loop</dt><dd>${esc(c.core)}</dd><dt>Meta loop</dt><dd>${esc(c.meta)}</dd>
        ${c.ref ? `<dt>Tham chiếu</dt><dd>${esc(c.ref)}</dd>` : ''}${c.why ? `<dt>Vì sao lúc này</dt><dd>${esc(c.why)}</dd>` : ''}
        ${c.risk ? `<dt>Rủi ro</dt><dd>${esc(c.risk)}</dd>` : ''}${c.test ? `<dt>Đo khi test</dt><dd>${esc(c.test)}</dd>` : ''}</dl>
        <div class="row" style="margin-top:10px"><button class="btn" data-idea="${esc(JSON.stringify({ title: c.name, notes: `Core: ${c.core}\nMeta: ${c.meta}\nTham chiếu: ${c.ref || ''}\nRủi ro: ${c.risk}\nĐo: ${c.test}`, source: 'Bản tin ' + B.date }))}">Lưu vào sổ ý tưởng</button></div></div>`;
    const laneTitle = { green: 'Còn cửa', yellow: 'Nóng nhưng đông', red: 'Nên tránh' };
    const lanes = ['green', 'yellow', 'red'].filter((k) => B.lanes[k].length).map((k) => `<div class="lane ${k}"><b>${laneTitle[k]}</b>${B.lanes[k].map((x) => `<span><a href="#/mechs" data-mech="${esc(x.key)}">${esc(x.name.split(' (')[0])}</a></span>`).join(', ')}</div>`).join('');
    return `${status}
      ${B.daily?.length ? dailyCard(B) : ''}
      <div class="cols">
        <div>
          ${B.concepts.length ? `<div class="block"><h2>Concept để prototype <span class="gd">${esc(B.conceptSource || '')}</span></h2>${B.concepts.map(concept).join('')}</div>` : ''}
          ${B.todo.length ? `<div class="block"><h2>Việc hôm nay</h2><ul class="todo">${B.todo.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
          ${B.games.length ? `<div class="block"><h2>Game mới tăng mạnh <a href="#/newgames">Tất cả game mới</a></h2><div class="card" style="padding:4px 6px">${B.games.map((g) => `<div class="gr" data-ng="${esc(g.key)}"><div style="flex:1"><div class="gt">${esc(g.title)}</div><div class="gd">${esc(g.mechName)} · ra mắt ${g.age} ngày${g.speed ? ' · ' + esc(g.speed) : ''}</div>${g.pain ? `<div class="gd down">${esc(g.pain)}</div>` : ''}</div></div>`).join('')}</div></div>` : ''}
          ${wrows.length ? `<div class="block"><h2>Đang theo dõi <a href="#/watch">Xem tất cả</a></h2><div class="card" style="padding:4px 6px">${wrows.map(({ k, a, b }) => `<div class="gr" data-app="${esc(k)}">${icon(a.i, 'sm')}<span style="flex:1">${esc(a.t)}</span><b>${b.now ? '#' + b.now : '–'}</b></div>`).join('')}</div></div>` : ''}
        </div>
        <div>
          <div class="block"><h2>Tín hiệu cơ chế <a href="#/report">Bản tin đầy đủ</a></h2><div class="lanes">${lanes}</div></div>
          ${(B.crossovers || []).length ? `<div class="block"><h2>Hướng lai thể loại <a href="#/genres">Ma trận</a></h2><ul class="linklist">${B.crossovers.map((c) => `<li><b>${esc(c.label)}</b><div class="gd">${esc(c.reason)}</div></li>`).join('')}</ul></div>` : ''}
          ${B.pinned.map((p) => `<div class="block"><h2>Cơ chế bạn ghim</h2><div class="card"><b>${esc(p.name)}</b><ul class="summary" style="margin-top:6px">${p.lines.map((l) => `<li class="gd">${esc(l)}</li>`).join('')}</ul></div></div>`).join('')}
          ${mh && mh.dates.length > 1 ? `<div class="block"><h2>Số game trong top 100 <a href="#/mechs">Cơ chế</a></h2><div class="card">${lineChart(topM.map((m) => ({ name: m.name, vals: (mh.series[m.key]?.top100 || []).map((v) => v || 0) })), mh.dates, { h: 180, invert: false })}</div></div>` : ''}
          ${digest.length ? `<div class="block"><h2>Tin nên đọc <a href="#/news">Tất cả tin</a></h2><ul class="linklist">${digest.map((x) => `<li><a target="_blank" rel="noopener" href="${esc(x.link)}">${esc(x.title)}</a><div class="gd">${esc(x.source)}</div></li>`).join('')}</ul></div>` : ''}
          ${cnUp.length ? `<div class="block"><h2>Trung Quốc mới lên <a href="#/china">Xem tất cả</a></h2><ul class="linklist">${cnUp.map((g) => `<li class="row" style="flex-wrap:nowrap">${icon(g.icon, 'sm')}<div style="flex:1"><div class="gt">${esc(g.titleVi || g.title)}</div><div class="gd">${esc(g.title)}</div></div><b>#${g.rank}</b></li>`).join('')}</ul></div>` : ''}
        </div>
      </div>`;
  }

  /* ===== 3 game chơi thử mỗi ngày (crawler/brief.js → dailyPlay) ===== */
  function played() { try { return JSON.parse(localStorage.getItem('ct-played') || '{}'); } catch { return S._played || {}; } }
  function setPlayed(k, v) { const p = played(); if (v) p[k] = new Date().toISOString().slice(0, 10); else delete p[k]; S._played = p; try { localStorage.setItem('ct-played', JSON.stringify(p)); } catch { /* chỉ trong phiên */ } }
  function dailyCard(B) {
    const P = played();
    const done = B.daily.filter((g) => P[g.key]).length;
    const ASK = { new: 'Khi chơi, để ý', leader: 'Khi chơi, để ý', cross: 'Khi chơi, để ý' };
    return `<div class="today-head"><h2>Chơi thử ${B.daily.length} game này hôm nay</h2>
        <div class="prog"><span>${done}/${B.daily.length} đã chơi</span><span class="dots">${B.daily.map((g) => `<i class="${P[g.key] ? 'on' : ''}"></i>`).join('')}</span><span>Đổi mỗi ngày, không lặp lại trong 14 ngày</span></div></div>
      <div class="plays">${B.daily.map((g) => `<article class="playcard s-${esc(g.slot)} ${P[g.key] ? 'done' : ''}">
        <div class="slot"><span>${esc(g.label)}</span></div>
        <div class="head" ${D.apps[g.key] ? `data-app="${esc(g.key)}"` : `data-ng="${esc(g.key)}"`}>${icon(g.icon, 'lg')}<div><div class="t">${esc(g.title)}</div><div class="gd">${esc(g.dev || '')}${g.storeName ? ', ' + esc(g.storeName) : ''}${g.genre ? ` – ${esc(g.genre.split(' /')[0])}` : ''}</div></div></div>
        <div class="why">${esc(g.reason)}</div>
        ${g.pain ? `<div class="pain">${esc(g.pain.charAt(0).toUpperCase() + g.pain.slice(1))}</div>` : ''}
        <div class="ask"><b>${ASK[g.slot] || 'Khi chơi, để ý'}</b>${esc(g.focus)}</div>
        <div class="acts">${g.url ? `<a class="btn primary" target="_blank" rel="noopener" href="${esc(g.url)}">Mở trên store</a>` : ''}
          <button class="btn" data-idea="${esc(JSON.stringify({ title: `Ghi chú: ${g.title}`, notes: `${g.label} – ${g.reason}\nCâu hỏi: ${g.focus}\n\nGhi chú của bạn: `, source: 'Chơi thử ' + B.date }))}">Ghi chú</button>
          <label class="chk"><input type="checkbox" data-played="${esc(g.key)}" ${P[g.key] ? 'checked' : ''}> Đã chơi</label></div>
      </article>`).join('')}</div>`;
  }
  document.addEventListener('change', (e) => { const c = e.target.closest('[data-played]'); if (c) { setPlayed(c.dataset.played, c.checked); render(); } });

  /* ================= Thị trường theo thể loại + ma trận thể loại × cơ chế ================= */
  async function vGenres() {
    const r = await reportLatest();
    if (!r?.genres) return '<div class="note">Chưa có dữ liệu thể loại. Phần này có từ lần crawl tiếp theo.</div>';
    const pct = (v) => (v == null ? '–' : `${String(v).replace('.', ',')}%`);
    const gAct = (g, m = '') => `data-gm="${esc(g)}|${esc(m)}"`;
    const genres = r.genres;
    const cols = (r.genres || []).filter((g) => !['other', 'casino', 'sport'].includes(g.key)).map((g) => g.key);
    const mechs = [...new Set(r.matrix.map((c) => c.mech))];
    const cellOf = {}; for (const c of r.matrix) cellOf[`${c.mech}|${c.genre}`] = c;
    const maxC = Math.max(1, ...r.matrix.map((c) => c.charted));
    const mechRows = mechs.map((m) => ({ m, name: r.matrix.find((c) => c.mech === m).mechName, tot: r.matrix.filter((c) => c.mech === m).reduce((a, c) => a + c.charted + c.hot * 3, 0) })).sort((a, b) => b.tot - a.tot);
    return `<details class="howto"><summary>Cách dùng trang này</summary><div>(1) Xem thể loại nào đang chiếm chỗ, đang nóng hoặc đang lên ở Trung Quốc trước. (2) Tìm <b>hướng lai</b>: cơ chế puzzle đem sang thể loại khác (RPG, idle, chiến thuật…). Game lai thường giữ chân lâu hơn nhờ meta sâu, và hợp hướng 2 vòng lặp của bạn. Bấm vào thể loại hoặc ô ma trận để lọc bảng xếp hạng theo đúng nhóm đó.</div></details>
      <div class="section"><h2>Thị trường theo thể loại</h2>
        <p class="desc">Top 100 = số game khác nhau trong top 100 các bảng của 5 nước. "Có yếu tố lai" = game thể loại khác nhưng mang yếu tố thể loại này. Mỹ/TQ = thị phần trong top 100 Mỹ và top 150 tổng hợp Trung Quốc. Game mới = 60 ngày; "tăng mạnh" = đà tăng thuộc top 25%.</p>
        <table><thead><tr><th>Thể loại</th><th class="num">Top 100</th><th class="num">Thị phần</th><th class="num">±7 ngày</th><th class="num">Có yếu tố lai</th><th class="num">Mỹ</th><th class="num">TQ</th><th class="num">Game mới</th><th class="num">Tăng mạnh</th><th class="num">Studio</th><th class="num">QC đang chạy</th><th>Tín hiệu</th></tr></thead><tbody>
        ${genres.map((g) => `<tr class="click" ${gAct(g.key)}><td><b>${esc(g.name)}</b>${g.examples.length ? `<div class="gd">vd: ${esc(g.examples.join(', '))}</div>` : ''}</td><td class="num">${g.top100}</td><td class="num">${pct(g.share)}</td><td class="num ${g.delta7 > 0 ? 'up' : g.delta7 < 0 ? 'down' : ''}">${g.delta7 == null ? '–' : (g.delta7 > 0 ? '+' : '') + g.delta7}</td><td class="num">${g.hybrid}</td>
          <td class="num">${pct(g.usShare)}</td><td class="num ${g.cnShare - g.usShare >= 5 ? 'nw' : ''}">${pct(g.cnShare)}</td><td class="num">${g.newGames}</td><td class="num">${g.hot}${g.hotRatio != null ? ` <span class="gd">(${g.hotRatio}%)</span>` : ''}</td><td class="num">${g.studios}</td><td class="num">${g.ads}</td>
          <td>${g.flags.map((f) => `<span class="tag ${f === 'TQ đi trước' ? 'warn' : ''}">${esc(f)}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>
      <div class="section"><h2>Hướng lai đáng chú ý</h2>
        <p class="desc">Cơ chế đem sang thể loại khác họ: xếp theo số game mới tăng mạnh, số game trong top 100 và số studio đang làm (ít studio = còn chỗ).</p>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">${(r.crossovers || []).map((c) => `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(c.label)}</b><button class="btn" ${gAct(c.genre, c.mech)}>Xem game →</button></div>
          <div class="gd" style="margin:4px 0">${esc(c.reason)}</div>
          <div class="gd">${c.examples.map((e) => `<a href="#" ${e.ng ? `data-ng="${esc(e.key)}"` : `data-app="${esc(e.key)}"`}>${esc(e.title)}</a>${e.fit ? '' : ' <span class="gd">(khó làm một mình)</span>'}`).join(' · ')}</div></div>`).join('') || '<div class="gd">Chưa có.</div>'}</div></div>
      <div class="section"><h2>Ma trận thể loại × cơ chế</h2>
        <p class="desc">Mỗi ô: số game trong bảng xếp hạng có cơ chế (dòng) thuộc/lai với thể loại (cột). <span class="tag nw">🔥n</span> = n game mới tăng mạnh. Ô viền đứt = hướng lai (khác họ thể loại). Bấm ô để lọc bảng xếp hạng.</p>
        <div style="overflow:auto"><table data-nosort class="matrix"><thead><tr><th>Cơ chế \ Thể loại</th>${cols.map((g) => `<th class="num" style="writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap">${esc(genreName(g).split(' /')[0])}</th>`).join('')}</tr></thead><tbody>
        ${mechRows.map(({ m, name }) => `<tr><td style="white-space:nowrap">${esc(name)}</td>${cols.map((g) => { const c = cellOf[`${m}|${g}`]; if (!c) return '<td></td>'; const a = Math.min(0.85, 0.12 + (c.charted / maxC) * 0.9);
          return `<td class="num click" ${gAct(g, m)} title="${esc(`${c.mechName} × ${c.genreName}: ${c.charted} game trong bảng (${c.top100} top 100), ${c.newGames} game mới (${c.hot} tăng mạnh), ${c.studios} studio`)}" style="background:color-mix(in srgb, var(--accent) ${Math.round(a * 100)}%, transparent);${c.cross ? 'outline:1px dashed var(--muted);outline-offset:-3px;' : ''}">${c.charted || ''}${c.hot ? ` <span class="nw">🔥${c.hot}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}
        </tbody></table></div></div>`;
  }

  /* ================= Chi tiết cơ chế ================= */
  async function vMechs() {
    const r = await reportLatest();
    if (!r) return '<div class="note">Chưa có báo cáo.</div>';
    const mh = await load('reports/mechanics-history.json');
    const aim = await aiMechs();
    const ng = await load('newgames.json');
    const ads = await load('ads.json');
    const pl = await load('playables.json');
    if (!r.mechanics.some((m) => m.key === S.mech)) S.mech = r.mechanics[0].key;
    const m = r.mechanics.find((x) => x.key === S.mech);
    const s = mh?.series?.[m.key] || {};
    const dates = mh?.dates || [r.date];
    const newG = (ng?.items || []).filter((x) => mechMatch(m, x.key, x.title, aim)).sort((a, b) => b.momentum - a.momentum).slice(0, 12);
    const adG = (ads?.items || []).filter((x) => mechMatch(m, `${x.store}:${x.appId}`, x.gameName, aim)).slice(0, 8);
    const plG = (pl?.items || []).filter((x) => (x.mech || []).includes(m.key)).slice(0, 8);
    const pf = personalFeas(m);
    return `<div class="filters">${sel('mech', r.mechanics.map((x) => [x.key, x.name]), 'Cơ chế')}</div>
      <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(m.name)}</h2><span class="score">${m.score}</span></div>
        <p>${esc(m.hook)}</p>
        <div class="kv"><div><b>${m.opportunity}</b><span>Cơ hội thị trường</span></div><div><b>${m.feasibility}${pf !== m.feasibility ? ` → ${pf}` : ''}</b><span>Khả thi (→ theo hồ sơ)</span></div>
          <div><b>${m.inCharts}</b><span>Game trong bảng</span></div><div><b>${m.top100}</b><span>Trong top 100</span></div><div><b>${m.newGames} (${m.hotNewGames})</b><span>Game mới (nóng)</span></div>
          <div><b>${m.cloneDevs}</b><span>Studio clone 60 ngày</span></div><div><b>${m.china}</b><span>Top 150 Trung Quốc</span></div><div><b>${m.activeAds}</b><span>Quảng cáo đang chạy</span></div></div>
        <div class="gd">Kiếm tiền: ${esc(m.monet)} · Độ khó làm một mình: ${m.build}/5 · Art: ${m.art}/3${m.threeD ? ' · thường 3D' : ''} · Hướng biến tấu: ${m.twists.map(esc).join('; ')}</div>
        <div class="row no-print" style="margin-top:8px">${watchMechBtn(m.key)}<button class="btn" data-idea="${esc(JSON.stringify({ title: m.name, core: m.hook, meta: m.twists[0] || '', notes: whyOf(m).join('; '), source: 'Cơ chế ' + r.date }))}">💡 Lưu vào sổ ý tưởng</button></div></div>
      <div class="dash" style="margin-top:14px">
        <div class="card"><h2 class="ch">Số game trong top 100 theo ngày</h2>${dates.length > 1 ? lineSmall((s.top100 || []).map((v) => v || 0), dates) : '<div class="gd">Cần ít nhất 2 ngày dữ liệu.</div>'}</div>
        <div class="card"><h2 class="ch">Điểm cơ hội theo ngày</h2>${dates.length > 1 ? lineSmall((s.opportunity || []).map((v) => v || 0), dates) : '<div class="gd">Cần ít nhất 2 ngày dữ liệu.</div>'}</div>
        <div class="card"><h2 class="ch">Game tiêu biểu trên bảng xếp hạng</h2>${m.topGames.map((g) => `<div class="gr" data-app="${esc(g.key)}" style="padding:4px 0">${icon(D.apps[g.key]?.i, 'sm')}<div style="flex:1"><div class="gt">${esc(g.title)}</div><div class="gd">${esc(g.chart)} · ${esc(D.meta.countries.find((c) => c.code === g.cc)?.name || '')}</div></div><b>#${g.rank}</b></div>`).join('') || '<div class="gd">Không có.</div>'}</div>
        <div class="card"><h2 class="ch">Game mới cùng cơ chế</h2>${newG.map((x) => `<div class="gr" data-ng="${esc(x.key)}" style="padding:4px 0">${icon(x.icon, 'sm')}<div style="flex:1"><div class="gt">${esc(x.title)}</div><div class="gd">${esc(x.dev || '')} · ${x.age} ngày · ${x.store === 'gplay' ? fmt(x.installsPerDay) + '/ngày' : x.ratingsPerDay + ' đg/ngày'}</div></div><span class="up">${x.momentum}</span></div>`).join('') || '<div class="gd">Không có.</div>'}</div>
        <div class="card"><h2 class="ch">Quảng cáo</h2><div class="grid ads" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">${adG.map((x) => `<div class="card ad"><div class="ad-media" ${x.video ? `data-play="${esc(x.video)}"` : ''}>${x.thumb ? `<img loading="lazy" src="${esc(x.thumb)}" alt="" onerror="this.remove()">` : `<div class="ad-text">${esc(x.format)}</div>`}${x.video ? '<span class="play">▶</span>' : ''}</div><div class="b gd">${esc(x.gameName)}<br>${x.days} ngày · ${x.score} điểm</div></div>`).join('') || '<div class="gd">Không có.</div>'}</div></div>
        <div class="card"><h2 class="ch">Playable</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">${plG.map((x) => `<div class="card pl-card"><div class="pl-thumb" data-playable="${esc(x.url)}">${x.thumb ? `<img loading="lazy" src="${esc(x.thumb)}" alt="" onerror="this.remove()">` : '<div class="ad-text">▶</div>'}<span class="play">▶</span></div><div class="b gd">${esc(x.name)}<br>${esc(x.source)}</div></div>`).join('') || '<div class="gd">Không có.</div>'}</div></div>
      </div>`;
  }
  function watchMechBtn(k) { const pins = new Set(S.rep.pins || []); return `<button class="btn" data-pin="${esc(k)}">${pins.has(k) ? '📌 Đang ghim' : '📌 Ghim cơ chế'}</button>`; }

  /* ================= Theo dõi game ================= */
  async function vWatch() {
    await load('config-watchlist.json');
    const keys = watchKeys();
    if (!keys.length) return `<div class="note">Chưa theo dõi game nào. Mở một game bất kỳ (bấm vào tên game ở các tab) rồi bấm <b>☆ Theo dõi game</b>. Muốn nhận cảnh báo Telegram/email khi game tăng/giảm hạng, bấm thêm <b>🔔 Nhận cảnh báo</b> để lưu vào repo.</div>`;
    const hs = await allHists();
    const ads = await load('ads.json');
    const pl = await load('playables.json');
    const news = await load('news.json');
    const rv = await load('reviews.json');
    const repoKeys = new Set((D.cache['config-watchlist.json'] || []).map((w) => w.key));
    const cards = [];
    for (const k of keys) {
      const a = await appOrNg(k);
      const us = hs.us ? bestRanks(hs.us, k) : { series: [] };
      const per = D.meta.countries.map((c) => ({ c, b: hs[c.code] ? bestRanks(hs[c.code], k) : { now: 0 } })).filter((x) => x.b.now);
      const id = k.slice(k.indexOf(':') + 1);
      const myAds = (ads?.items || []).filter((x) => x.appId === id || (x.gameName || '').toLowerCase() === (a.t || '').toLowerCase());
      const myPl = (pl?.items || []).filter((x) => x.chart?.key === k);
      const myNews = (news?.items || []).filter((x) => (x.games || []).some((g) => g.key === k)).slice(0, 3);
      const r = rv?.games?.[k];
      const dl = estDl(D.apps[k] || {});
      cards.push(`<div class="card">
        <div class="row" style="justify-content:space-between"><div class="gr" data-app="${esc(k)}" style="padding:0">${icon(a.i)}<div><div class="gt">${esc(a.t)}</div><div class="gd">${esc(a.d || '')} · ${STORE_NAME[k.slice(0, k.indexOf(':'))]}${repoOn(repoKeys, k)}</div></div></div>
          <div class="row">${compareBtn(k)}<button class="btn" data-watch="${esc(k)}" title="Bỏ theo dõi trên trình duyệt này">✕</button></div></div>
        <div class="row" style="margin:8px 0;gap:14px">${per.map(({ c, b }) => `<span><b>#${b.now}</b> ${esc(c.name)} ${b.prev ? (b.prev - b.now > 0 ? `<span class="up">▲${b.prev - b.now}</span>` : b.prev - b.now < 0 ? `<span class="down">▼${b.now - b.prev}</span>` : '') : ''}</span>`).join('') || '<span class="gd">Không có trong bảng xếp hạng nào</span>'}</div>
        ${us.series.some(Boolean) ? `<div class="gd">Hạng tốt nhất ở Mỹ (30 ngày)</div>${spark(us.series.slice(-30), { w: 300, h: 40 })}` : ''}
        <div class="kv3"><div><b>${dl ? fmt(dl) : '–'}</b><span>≈ lượt tải/ngày</span></div><div><b>${myAds.filter((x) => x.active).length}</b><span>QC đang chạy</span></div><div><b>${myPl.length}</b><span>playable</span></div></div>
        ${r ? `<div class="gd"><b>Người chơi:</b> ${r.avg}★ (${r.count} review mới)${r.ai?.summary ? ' · ' + esc(r.ai.summary) : ''} <a href="#/reviews">xem →</a></div>` : ''}
        ${myNews.map((x) => `<div class="gd">📰 <a target="_blank" rel="noopener" href="${esc(x.link)}">${esc(x.title)}</a></div>`).join('')}</div>`);
    }
    return `<p class="desc muted">${keys.length} game. ★ lưu trên trình duyệt này; game có 🔔 đã lưu vào repo nên sẽ có cảnh báo hằng ngày (Telegram/email). "≈ lượt tải/ngày" là ước lượng thô từ tốc độ tăng đánh giá.</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(360px,1fr))">${cards.join('')}</div>`;
  }
  const repoOn = (set, k) => (set.has(k) ? ' · 🔔 có cảnh báo' : '');

  /* ================= So sánh game ================= */
  async function vCompare() {
    const keys = (S.compare || []).slice(0, 3);
    if (!keys.length) return '<div class="note">Chưa chọn game để so sánh. Mở một game và bấm <b>⇄ So sánh</b> (tối đa 3 game).</div>';
    const h = await hist(S.cc);
    const ads = await load('ads.json');
    const rv = await load('reviews.json');
    const aim = await aiMechs();
    const r = await reportLatest();
    const games = [];
    for (const k of keys) {
      const a = await appOrNg(k);
      const b = bestRanks(h, k);
      const id = k.slice(k.indexOf(':') + 1);
      const myAds = (ads?.items || []).filter((x) => x.appId === id || (x.gameName || '').toLowerCase() === (a.t || '').toLowerCase());
      const mechs = (r?.mechanics || []).filter((m) => mechMatch(m, k, a.t, aim)).map((m) => m.name);
      games.push({ k, a, b, myAds, mechs, rv: rv?.games?.[k], mom: momentum(D.apps[k] || {}), dl: estDl(D.apps[k] || {}) });
    }
    const row = (label, f) => `<tr><td class="gd">${label}</td>${games.map((g) => `<td>${f(g)}</td>`).join('')}</tr>`;
    const W = Math.min(60, h.dates.length);
    return `<p class="desc muted">So sánh ở ${esc(D.meta.countries.find((c) => c.code === S.cc)?.name)} (đổi quốc gia ở thanh trên). Bấm ✕ để bỏ khỏi so sánh.</p>
      <table data-nosort><thead><tr><th></th>${games.map((g) => `<th><div class="tname">${icon(g.a.i, 'sm')}<a href="#" data-app="${esc(g.k)}">${esc(g.a.t)}</a> <button class="pin on" data-cmp="${esc(g.k)}">✕</button></div></th>`).join('')}</tr></thead><tbody>
      ${row('Nhà phát hành', (g) => esc(g.a.d || '–'))}
      ${row('Store', (g) => STORE_NAME[g.k.slice(0, g.k.indexOf(':'))])}
      ${row('Phát hành', (g) => dmy(g.a.rel))}
      ${row('Cơ chế', (g) => g.mechs.map((x) => `<span class="tag">${esc(x)}</span>`).join('') || '–')}
      ${row('Hạng tốt nhất hôm nay', (g) => (g.b.now ? `<b>#${g.b.now}</b> (${g.b.charts} bảng)` : '–'))}
      ${row('Thay đổi so với hôm trước', (g) => (g.b.now && g.b.prev ? (g.b.prev - g.b.now > 0 ? `<span class="up">▲${g.b.prev - g.b.now}</span>` : g.b.prev - g.b.now < 0 ? `<span class="down">▼${g.b.now - g.b.prev}</span>` : '–') : '–'))}
      ${row('Rating (theo nước)', (g) => (g.a.sc ? `${g.a.sc.toFixed(2)}★ <span class="gd">${esc(ccName(ratingCc(g.a)))}</span>` : '–'))}
      ${row('Số đánh giá', (g) => fmt(g.a.rv))}
      ${row('Lượt cài (Google Play)', (g) => (g.a.inst ? '≈' + fmt(g.a.inst) : '–'))}
      ${row('Đánh giá mới/ngày', (g) => (g.mom != null ? fmt(g.mom) : '–'))}
      ${row('≈ Lượt tải/ngày (thô)', (g) => (g.dl ? fmt(g.dl) : '–'))}
      ${row('Quảng cáo đang chạy / tổng', (g) => `${g.myAds.filter((x) => x.active).length} / ${g.myAds.length}`)}
      ${row('Người chơi nói gì', (g) => (g.rv ? `${g.rv.avg}★ · ${esc(g.rv.ai?.summary || '')}` : '–'))}
      </tbody></table>
      <div class="card" style="margin-top:14px"><h2 class="ch">Hạng tốt nhất ${W} ngày gần nhất</h2>${lineChart(games.map((g) => ({ name: g.a.t, vals: g.b.series.slice(-W) })), h.dates.slice(-W))}</div>`;
  }

  /* ================= Đánh giá người chơi ================= */
  const mechName = (k) => (D.cache['reports/latest.json']?.mechanics || []).find((m) => m.key === k)?.name || k;
  async function vReviews() {
    const d = await load('reviews.json');
    await load('reports/latest.json');
    if (!d || !Object.keys(d.games || {}).length) return '<div class="note">Chưa có dữ liệu đánh giá. Crawler phân tích review của game đúng hồ sơ (game đang theo dõi, game dẫn đầu cơ chế bạn ghim, game mới đang lên) sau mỗi lần chạy.</div>';
    const scope = S.rvScope || 'fit';
    const hasFit = Object.values(d.games).some((g) => g.fit !== undefined);
    const list = Object.values(d.games).filter((g) => !hasFit || scope === 'all' || g.fit).sort((a, b) => (b.nLow || 0) - (a.nLow || 0) || b.updated.localeCompare(a.updated));
    const bar = (pct, cls = 'var(--down)') => `<div class="meter" style="width:120px;display:inline-block;vertical-align:middle"><i style="width:${Math.min(100, pct)}%;background:${cls}"></i></div>`;
    const mechHtml = (d.mechs || []).length ? `<div class="section card"><h2 style="margin-top:0">Người chơi từng dòng game chê gì nhiều nhất</h2>
      <p class="desc">Gộp review 1–2★ của các game cùng cơ chế. Lời chê lặp lại ở nhiều game = <b>điểm đau của cả dòng game</b>, cũng là chỗ game của bạn có thể làm khác để nổi bật.</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr))">${d.mechs.map((m) => `<div class="card"><b>${esc(m.name)}</b> <span class="gd">· ${m.games.length} game · ${m.nLow} review thấp</span>
        <table data-nosort style="margin-top:6px">${m.topics.map((t) => `<tr><td style="border:0;padding:3px 6px 3px 0">${esc(t.name)}</td><td style="border:0;padding:3px 0;white-space:nowrap">${bar(t.pct)} ${t.pct}%</td></tr>`).join('')}</table>
        ${m.ideas.length ? `<div class="gd nw" style="margin-top:6px"><b>Nên làm khác</b></div><ul class="summary">${m.ideas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <div class="gd">Game: ${esc(m.games.join(', '))}</div></div>`).join('')}</div></div>` : '';
    return `<details class="howto"><summary>Cách dùng trang này</summary><div>Đọc lý do người chơi <b>bỏ</b> các game cùng kiểu với game bạn định làm (quảng cáo dày, quá khó, hết màn…). Mỗi lời chê phổ biến là một điểm khác biệt bạn có thể thiết kế ngay từ prototype. Chỉ phân tích game đúng hồ sơ: game bạn theo dõi, game dẫn đầu cơ chế bạn ghim, game mới đang lên.</div></details>
      <div class="filters">${hasFit ? seg('rvScope', [['fit', 'Đúng hồ sơ'], ['all', 'Tất cả (cả game cũ)']], 'Phạm vi') : ''}</div>
      ${mechHtml}
      <p class="desc muted">${list.length} game · làm mới mỗi 3 ngày · ${d.ai ? 'tóm tắt AI từ khoảng 100–150 review mới nhất' : 'thêm GEMINI_API_KEY để có tóm tắt AI'}.</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(380px,1fr))">${list.map((g) => {
        const total = g.dist.reduce((a, b) => a + b, 0) || 1;
        const L = (arr, cls = '') => [].concat(arr || []).map((x) => `<li class="${cls}">${esc(x)}</li>`).join('');
        const lowPct = Math.round(((g.dist[0] + g.dist[1]) / total) * 100);
        return `<div class="card"><div class="row" style="justify-content:space-between"><div class="gr" data-app="${esc(g.key)}" style="padding:0">${icon(D.apps[g.key]?.i, 'sm')}<div><div class="gt">${esc(g.title)}</div><div class="gd">${esc(g.why)}${(g.mechs || []).length ? ` · ${esc(g.mechs.map((k) => mechName(k)).join(', '))}` : ''} · ${g.count} review · ${dmy(g.updated)}</div></div></div><b style="font-size:18px">${g.avg}★</b></div>
          <div class="gd" style="margin:6px 0">${lowPct}% review là 1–2★ ${bar(lowPct)}</div>
          ${g.topics?.length ? `<div class="gd"><b>Lý do cho 1–2★</b></div><table data-nosort>${g.topics.map((t) => `<tr><td style="border:0;padding:2px 6px 2px 0">${esc(t.name)}</td><td style="border:0;padding:2px 0;white-space:nowrap">${bar(t.pct)} ${t.pct}% <span class="gd">(${t.n})</span></td></tr>`).join('')}</table>` : ''}
          ${g.likes?.length ? `<div class="gd" style="margin-top:4px"><b>Được khen</b>: ${g.likes.map((t) => `${esc(t.name)} (${t.pct}%)`).join(' · ')}</div>` : ''}
          ${g.ai ? `<p style="margin:8px 0 4px"><b>${esc(g.ai.summary || '')}</b></p>${(g.ai.opportunities || []).length ? `<div class="gd nw"><b>Game của bạn nên làm khác</b></div><ul class="summary">${L(g.ai.opportunities)}</ul>` : ''}
            <details><summary class="gd">Thích / chê / muốn chi tiết</summary><div class="dash2"><div><div class="gd up"><b>Thích</b></div><ul class="summary">${L(g.ai.likes)}</ul></div><div><div class="gd down"><b>Chê</b></div><ul class="summary">${L(g.ai.dislikes)}</ul></div></div><div class="gd"><b>Người chơi muốn</b></div><ul class="summary">${L(g.ai.requests)}</ul></details>` : ''}
          <details><summary class="gd">Trích review</summary><div class="gd"><b>Thấp</b></div><ul class="summary">${(g.low || []).map((x) => `<li>${x.s}★ ${esc(x.t)}</li>`).join('')}</ul><div class="gd"><b>Cao</b></div><ul class="summary">${(g.high || []).map((x) => `<li>${x.s}★ ${esc(x.t)}</li>`).join('')}</ul></details></div>`;
      }).join('') || '<div class="empty">Chưa có game đúng hồ sơ nào được phân tích. Lần crawl tới sẽ có.</div>'}</div>`;
  }

  /* ================= Sổ ý tưởng ================= */
  const IDEA_STATUS = [['idea', '💡 Ý tưởng'], ['proto', '🛠 Đang prototype'], ['test', '🧪 Đang test'], ['go', '🚀 Làm tiếp'], ['drop', '🗑 Bỏ']];
  function ideas() { try { return JSON.parse(localStorage.getItem('ct-ideas') || '[]'); } catch { return S._ideas || []; } }
  function saveIdeas(list) { S._ideas = list; try { localStorage.setItem('ct-ideas', JSON.stringify(list)); } catch { /* chỉ giữ trong phiên */ } }
  function addIdea(x) { const list = ideas(); list.unshift({ id: Date.now().toString(36), status: 'idea', created: new Date().toISOString().slice(0, 10), title: '', core: '', meta: '', notes: '', source: '', ...x }); saveIdeas(list); }
  async function vIdeas() {
    const list = ideas();
    const f = S.ideaFilter || '';
    const shown = list.filter((x) => !f || x.status === f);
    return `<div class="filters">${seg('ideaFilter', [['', `Tất cả (${list.length})`], ...IDEA_STATUS.map(([k, n]) => [k, `${n} (${list.filter((x) => x.status === k).length})`])], 'Trạng thái')}
        <div class="field"><span>Dữ liệu</span><div class="row"><button class="btn" data-act="idea-new">+ Ý tưởng mới</button><button class="btn" data-act="idea-export">⬇ Xuất JSON</button><label class="btn" style="cursor:pointer">⬆ Nhập JSON<input type="file" accept=".json" id="idea-import" hidden></label></div></div></div>
      <p class="desc muted">Lưu trên trình duyệt này. Thêm nhanh bằng nút "💡 Lưu vào sổ ý tưởng" trong Báo cáo và Chi tiết cơ chế. Nên xuất JSON định kỳ để sao lưu.</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(360px,1fr))">${shown.map((x) => `<div class="card idea" data-id="${esc(x.id)}">
        <div class="row" style="justify-content:space-between"><input type="text" class="ititle" data-f="title" value="${esc(x.title)}" placeholder="Tên ý tưởng" style="flex:1;font-weight:600">
          <select data-f="status">${IDEA_STATUS.map(([k, n]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <label class="field" style="margin-top:8px"><span>Core loop</span><textarea data-f="core" rows="2">${esc(x.core)}</textarea></label>
        <label class="field"><span>Meta loop</span><textarea data-f="meta" rows="2">${esc(x.meta)}</textarea></label>
        <label class="field"><span>Ghi chú / kết quả test</span><textarea data-f="notes" rows="3">${esc(x.notes)}</textarea></label>
        <div class="row gd" style="justify-content:space-between;margin-top:6px"><span>${esc(x.source || '')} · tạo ${dmy(x.created)}</span><button class="btn" data-act="idea-del">Xoá</button></div></div>`).join('') || '<div class="empty">Chưa có ý tưởng.</div>'}</div>`;
  }

  /* ================= Tình trạng nguồn ================= */
  async function vHealth() {
    const d = await load('health.json');
    if (!d) return '<div class="note">Chưa có dữ liệu tình trạng nguồn.</div>';
    const groups = [...new Set(d.items.map((x) => x.group))];
    const f = D.meta.features || {};
    return `<p class="desc muted">Cập nhật ${dmy(d.updated)}. Nguồn lỗi từ 2 ngày liền sẽ được báo qua Telegram/email (nếu đã cấu hình). Nguồn "tuỳ chọn" cần secret riêng.</p>
      <div class="kpis">${[['Meta Ads', f.meta], ['Video YouTube', f.videos], ['AI (Gemini/Anthropic)', f.ai], ['Telegram', f.telegram], ['Email', f.email]].map(([n, on]) => `<div class="card kpi"><div class="v ${on ? 'up' : ''}">${on ? '✓' : '–'}</div><div class="l">${n}${on ? '' : ' (chưa bật)'}</div></div>`).join('')}</div>
      <table><thead><tr><th>Nhóm</th><th>Nguồn</th><th>Trạng thái</th><th class="num">Số lượng</th><th>Lần tốt gần nhất</th><th>Lỗi</th></tr></thead><tbody>
      ${groups.map((g) => d.items.filter((x) => x.group === g).map((x) => `<tr><td class="gd">${esc(g)}</td><td>${esc(x.name)}${x.optional ? ' <span class="tag gray">tuỳ chọn</span>' : ''}</td>
        <td>${x.ok ? '<span class="pill up">ổn</span>' : `<span class="pill down">lỗi${x.failDays > 1 ? ` ${x.failDays} ngày` : ''}</span>`}</td><td class="num">${x.count ?? ''}</td><td class="gd">${dmy(x.lastOk)}</td><td class="gd" style="max-width:420px">${esc(x.error || '')}</td></tr>`).join('')).join('')}
      </tbody></table>`;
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
    const url = storeUrl(k, x.rc || 'us');
    $('#modal-body').innerHTML = `<div class="row" style="gap:14px">${icon(x.icon)}<div><h2 style="margin:0;font-size:18px">${esc(x.title)}</h2><div class="gd">${esc(x.dev || x.seed || '')} · ${STORE_NAME[st]}</div></div>
      <div style="margin-left:auto" class="row"><a class="btn" target="_blank" rel="noopener" href="${esc(url)}">Mở trên store ↗</a>
      <a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.title + ' gameplay')}">▶ Gameplay</a>${followBtn(st, x.devId, x.dev)}${watchBtn(k, x.title)}${compareBtn(k)}</div></div>
      <div class="kv"><div><b>${dmy(x.rel || x.released)}</b><span>Ngày phát hành</span></div><div><b>${x.installs ? '≈' + fmt(x.installs) : '–'}</b><span>Lượt cài</span></div>
      <div><b>${fmt(x.ratings)}</b><span>Đánh giá</span></div><div><b>${x.score ? x.score.toFixed(2) + '★' : '–'}</b><span>Rating (${esc(ccName(x.rc || 'us'))})</span></div>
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
        <div style="margin-left:auto" class="row"><a class="btn" target="_blank" rel="noopener" href="${esc(storeUrl(k, ratingCc(a)))}">Mở trên store ↗</a>
        <a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent((a.t || '') + ' gameplay')}">▶ Gameplay</a>
        <a class="btn" target="_blank" rel="noopener" href="https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(a.t || '')}&search_type=keyword_unordered">Meta Ads ↗</a>
        ${followBtn(store(k), a.di, a.d)}${watchBtn(k, a.t)}${compareBtn(k)}</div></div>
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
        <div title="Google Play chỉ hiện mốc làm tròn (vd 1M+); đây là số chi tiết trong mã trang"><b>${a.inst ? '≈' + fmt(a.inst) : '–'}</b><span>Lượt cài${a.inst && a.upd ? ` (${dmy(a.upd)})` : ''}</span></div>
        <div><b>${fmt(a.rv)}</b><span>Số đánh giá</span></div>
        <div title="Mỗi nước có rating riêng, nên có thể khác trang store bạn đang xem"><b>${a.sc ? a.sc.toFixed(2) + '★' : '–'}</b><span>Rating (${esc(ccName(ratingCc(a)))})</span></div>
        <div><b>${mom != null ? '+' + fmt(mom) : '–'}</b><span>Đánh giá mới/ngày</span></div>
        <div><b>${estDl(a) ? '≈' + fmt(estDl(a)) : '–'}</b><span>Lượt tải/ngày (ước lượng thô)</span></div>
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
  const VIEWS = { genres: vGenres, home: vHome, mechs: vMechs, watch: vWatch, compare: vCompare, reviews: vReviews, ideas: vIdeas, health: vHealth, overview: vOverview, digest: vDigest, report: vReport, chart: vChart, pubs: vPubs, newgames: vNewGames, ads: vAds, playable: vPlayable, china: vChina, steam: vSteam, news: vNews };
  let renderId = 0;
  async function render() {
    const id = ++renderId;
    renderTabs();
    await renderGlobal();
    const html = await VIEWS[S.tab]().catch((e) => { console.error(e); return `<div class="empty">Lỗi hiển thị: ${esc(e.message)}</div>`; });
    if (id === renderId) { $('#main').innerHTML = html; reapplySorts(); }
  }

  /* ===== Bấm tiêu đề cột để sắp xếp mọi bảng (bấm lần 2 để đảo chiều) ===== */
  const SORTS = new Map(); // "tab|chỉ số bảng" -> { col, dir }
  const sortTables = () => [...document.querySelectorAll('#main table:not([data-nosort])')];
  function cellVal(td) {
    if (!td) return null;
    const t = (td.dataset.v ?? td.textContent).trim();
    if (!t || t === '–' || t === '-') return null;
    const d = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); // ngày dd/mm/yyyy
    if (d) return +d[3] * 1e4 + +d[2] * 100 + +d[1];
    const m = t.replace(/\u2212/g, '-').match(/^[#▲▼+±]*\s*(-?[\d.,]+)\s*([KMB]|nghìn|triệu)?/i);
    if (m && /\d/.test(m[1])) {
      let s = m[1];
      if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');      // 1.257.796
      else if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');     // 1,257,796
      else s = s.replace(',', '.');
      let n = parseFloat(s); const u = (m[2] || '').toLowerCase();
      if (u === 'k' || u === 'nghìn') n *= 1e3; else if (u === 'm' || u === 'triệu') n *= 1e6; else if (u === 'b') n *= 1e9;
      if (t.startsWith('▼')) n = -n;
      return n;
    }
    return t.toLocaleLowerCase('vi');
  }
  function sortTable(tbl, col, dir) {
    const tb = tbl.tBodies[0]; if (!tb) return;
    const rows = [...tb.rows];
    const groups = []; const tail = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.dataset.toggle) { const g = [r]; while (rows[i + 1] && rows[i + 1].id === r.dataset.toggle) g.push(rows[++i]); groups.push(g); }
      else if (r.cells.length === 1 && r.cells[0].colSpan > 1) tail.push(r); // dòng "xem thêm"/ghi chú
      else groups.push([r]);
    }
    groups.sort((a, b) => {
      const x = cellVal(a[0].cells[col]), y = cellVal(b[0].cells[col]);
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'vi', { numeric: true });
      return dir === 'asc' ? c : -c;
    });
    for (const g of groups) for (const r of g) tb.appendChild(r);
    for (const r of tail) tb.appendChild(r);
    tbl.querySelectorAll('thead th').forEach((th, i) => { th.dataset.sorted = i === col ? dir : ''; });
  }
  function reapplySorts() {
    sortTables().forEach((tbl, ti) => {
      tbl.querySelectorAll('thead th').forEach((th) => { if (th.textContent.trim()) th.classList.add('sortable'); });
      const st = SORTS.get(`${S.tab}|${ti}`);
      if (st) sortTable(tbl, st.col, st.dir);
    });
  }
  document.addEventListener('click', (e) => {
    const th = e.target.closest('#main table:not([data-nosort]) thead th.sortable');
    if (!th || e.target.closest('a,button,select,input')) return;
    const tbl = th.closest('table'); const ti = sortTables().indexOf(tbl);
    const col = [...th.parentNode.children].indexOf(th);
    const key = `${S.tab}|${ti}`; const cur = SORTS.get(key);
    // lần đầu: cột số giảm dần, cột chữ tăng dần; bấm lại để đảo
    const firstVal = [...tbl.tBodies[0].rows].map((r) => cellVal(r.cells[col])).find((v) => v != null);
    const dir = cur && cur.col === col ? (cur.dir === 'asc' ? 'desc' : 'asc') : (typeof firstVal === 'number' ? 'desc' : 'asc');
    SORTS.set(key, { col, dir });
    sortTable(tbl, col, dir);
  });

  function onChange(el) {
    const k = el.dataset.k;
    if (!k) return;
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.tagName === 'SELECT') v = OPTS[k][el.selectedIndex][0];
    else v = el.value;
    setP(k, v);
    if (k === 'g1') setP('g2', '');
    Object.keys(more).forEach((m) => delete more[m]);
    render();
  }
  document.addEventListener('change', (e) => {
    if (e.target.matches('select[data-k], input[type=checkbox][data-k]')) onChange(e.target);
    const card = e.target.closest('.idea');
    if (card && e.target.dataset.f) { const list = ideas(); const it = list.find((x) => x.id === card.dataset.id); if (it) { it[e.target.dataset.f] = e.target.value; saveIdeas(list); if (e.target.dataset.f === 'status') render(); } }
    if (e.target.id === 'idea-import' && e.target.files?.[0]) { e.target.files[0].text().then((t) => { try { const inc = JSON.parse(t); if (Array.isArray(inc)) { const have = new Set(ideas().map((x) => x.id)); saveIdeas([...ideas(), ...inc.filter((x) => x.id && !have.has(x.id))]); render(); } } catch { alert('File không hợp lệ'); } }); }
  });
  let t;
  document.addEventListener('input', (e) => {
    if (!e.target.matches('input[type=search][data-k]')) return;
    clearTimeout(t);
    const el = e.target, pos = el.selectionStart;
    t = setTimeout(async () => { onChange(el); await new Promise((r) => setTimeout(r, 30)); const n = document.querySelector(`input[data-k="${el.dataset.k}"]`); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 300);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k][data-i], [data-k][data-v], [data-more], [data-app], [data-vid], [data-toggle], [data-act], [data-ng], [data-play], [data-playable], [data-mp4], [data-adgame], [data-pin], [data-watch], [data-cmp], [data-idea], [data-mech], [data-plike], [data-phide], [data-gm]');
    if (!b) { if (e.target.id === 'modal') $('#modal').hidden = true; return; }
    if (b.dataset.act === 'close') { $('#modal').hidden = true; $('#modal-body').innerHTML = ''; PF = null; return; }
    if (b.dataset.act === 'menu') { document.body.classList.toggle('menu-open'); return; }
    if (b.dataset.act === 'settings') { openSettings(); return; }
    if (b.dataset.act === 'pf-save-local') { applyLocal(); $('#modal').hidden = true; PF = null; render(); return; }
    if (b.dataset.act === 'pf-reset') { setP('prof', S.prof?.on === false ? { on: false } : null); S.rep.pinsTouched = false; S.rep.pins = repoProf().pins; save(); $('#modal').hidden = true; PF = null; render(); return; }
    if (b.dataset.act === 'pf-save-repo') {
      const body = 'Cập nhật hồ sơ từ nút ⚙ Hồ sơ trên Chart Tracker. Bấm Submit để lưu.\n\n```json\n' + JSON.stringify(PF, null, 2) + '\n```';
      if (!D.meta.repo) { alert('Chưa biết tên repo (meta.json thiếu "repo").'); return; }
      window.open(`https://github.com/${D.meta.repo}/issues/new?title=${encodeURIComponent('[profile] cập nhật hồ sơ')}&body=${encodeURIComponent(body)}`, '_blank', 'noopener');
      applyLocal(); $('#modal').hidden = true; PF = null; render(); return;
    }
    if (b.dataset.act === 'rotate') { $('#phone')?.classList.toggle('land'); return; }
    if (b.dataset.act === 'replay') { const f = $('#plframe'); if (f) f.src = f.src; return; }
    if (b.dataset.pin) { e.stopPropagation(); const pins = new Set(S.rep.pins || []); pins.has(b.dataset.pin) ? pins.delete(b.dataset.pin) : pins.add(b.dataset.pin); S.rep.pinsTouched = true; setP('rep.pins', [...pins]); render(); return; }
    if (b.dataset.ng) { e.preventDefault(); openNg(b.dataset.ng); return; }
    if (b.dataset.watch) { e.preventDefault(); const k = b.dataset.watch; const l = new Set(S.watchLocal || []); l.has(k) ? l.delete(k) : l.add(k); setP('watchLocal', [...l]); if ($('#modal').hidden) render(); else b.outerHTML = watchBtn(k, D.apps[k]?.t); return; }
    if (b.dataset.cmp) { e.preventDefault(); const k = b.dataset.cmp; let l = (S.compare || []).filter((x) => x !== k); if (l.length === (S.compare || []).length) l = [...l, k].slice(-3); setP('compare', l); if ($('#modal').hidden) render(); else b.outerHTML = compareBtn(k); return; }
    if (b.dataset.idea) { e.preventDefault(); try { addIdea(JSON.parse(b.dataset.idea)); b.textContent = '✓ Đã lưu vào sổ ý tưởng'; } catch { /* bỏ qua */ } return; }
    if (b.dataset.mech) { setP('mech', b.dataset.mech); if (S.tab === 'mechs') { e.preventDefault(); render(); } return; }
    if (b.dataset.plike || b.dataset.phide) { const f = b.dataset.plike ? 'likes' : 'hides'; const k = b.dataset.plike || b.dataset.phide; const p = prof(); const l = new Set(p[f]); l.has(k) ? l.delete(k) : l.add(k); setP('prof', { ...p, [f]: [...l] }); render(); return; }
    if (b.dataset.act === 'theme') { const order = ['auto', 'light', 'dark']; setP('theme', order[(order.indexOf(S.theme || 'auto') + 1) % 3]); applyTheme(); return; }
    if (b.dataset.act === 'idea-new') { addIdea({ title: 'Ý tưởng mới' }); render(); return; }
    if (b.dataset.act === 'idea-del') { const id = b.closest('.idea')?.dataset.id; if (id) { saveIdeas(ideas().filter((x) => x.id !== id)); render(); } return; }
    if (b.dataset.act === 'idea-export') { const blob = new Blob([JSON.stringify(ideas(), null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'chart-tracker-y-tuong.json'; a.click(); return; }
    if (b.dataset.adgame) { setP('ads.game', b.dataset.adgame); $('#modal').hidden = true; if (S.tab === 'ads') render(); return; }
    if (b.dataset.play) { openMedia(b.dataset.play); return; }
    if (b.dataset.mp4) { e.preventDefault(); openMedia(b.dataset.mp4); return; }
    if (b.dataset.playable) { openPlayable(b.dataset.playable, b.dataset.land === '1'); return; }
    if (b.dataset.more) { more[b.dataset.more] = (more[b.dataset.more] || 0) + 60 + (lim(b.dataset.more, 0)); render(); return; }
    if (b.dataset.app) { e.preventDefault(); openApp(b.dataset.app); return; }
    if (b.dataset.vid) { openVideo(b.dataset.vid); return; }
    if (b.dataset.toggle) { const r = document.getElementById(b.dataset.toggle); if (r) r.hidden = !r.hidden; return; }
    if (b.dataset.i != null) { setP(b.dataset.k, OPTS[b.dataset.k][+b.dataset.i][0]); }
    else if (b.dataset.v != null) { setP(b.dataset.k, b.dataset.v); if (b.dataset.k === 'g1') setP('g2', ''); }
    if (b.dataset.gm) { const [g1, g2] = b.dataset.gm.split('|'); setP('g1', g1 || 'all'); setP('g2', g2 || ''); location.hash = '#/' + (b.dataset.go || 'chart'); return; }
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

  function applyTheme() { document.documentElement.dataset.theme = S.theme || 'auto'; const b = document.querySelector('[data-act=theme]'); if (b) b.textContent = 'Giao diện: ' + { auto: 'theo máy', light: 'sáng', dark: 'tối' }[S.theme || 'auto']; }
  function bootError(e) {
    console.error(e);
    $('#status').textContent = '';
    $('#main').innerHTML = `<div class="note">Không tải được dữ liệu (${esc(e?.message || e)}). Mạng chậm hoặc trang vừa cập nhật xong: bấm <button class="btn" onclick="location.reload()">Tải lại</button>. Nếu vẫn lỗi, thử Ctrl+F5.</div>`;
  }
  (async function init() {
    applyTheme();
    D.meta = await fetch('data/meta.json?t=' + Date.now()).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!D.meta) { $('#main').innerHTML = '<div class="note">Chưa có dữ liệu. Chạy <code>npm run crawl</code> (hoặc <code>npm run mock</code> để thử) rồi tải lại trang.</div>'; $('#status').textContent = ''; return; }
    D.apps = (await load('apps.json')) || {};
    D.fit = await load('fit.json');
    const tg = await load('tags.json');
    if (tg?.items) {
      D.tags = tg.items; D.tagDefs = tg.defs;
      for (const m of tg.defs.mechs) window.GENRE_NAME[m.key] = m.name;
      for (const g of tg.defs.genres) window.GENRE_NAME['g:' + g.key] = g.name;
    }
    await load('reports/latest.json');
    await load('config-profile.json');
    if (!S.rep.pinsTouched) S.rep.pins = repoProf().pins;
    for (const a of Object.values(D.apps)) if (a.li) a.i = 'data/' + a.li;
    const ngd = await load('newgames.json'); for (const x of ngd?.items || []) if (x.li) x.icon = 'data/' + x.li;
    const pbd = await load('publishers.json'); for (const x of pbd?.newApps || []) if (x.li) x.icon = 'data/' + x.li;
    const pld = await load('playables.json'); for (const x of pld?.items || []) if (!x.thumb && x.shot) x.thumb = 'data/' + x.shot;
    await load('config-watchlist.json');
    if (!D.meta.countries.some((c) => c.code === S.cc)) S.cc = D.meta.countries[0].code;
    const tab = location.hash.replace('#/', '');
    if (VIEWS[tab]) S.tab = tab; else location.replace('#/' + S.tab);
    renderStatus();
    render();
  })().catch(bootError);
})();
