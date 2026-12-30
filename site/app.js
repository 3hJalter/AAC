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
    news: { tag: '', src: '', q: '', days: 30 },
    fopen: false, full: false,
    day: '',
    rep: { date: '', sort: 'score', pins: ['pathrpg'] },
  };
  let S;
  try { S = deepMerge(structuredClone(DEFAULT), JSON.parse(localStorage.getItem('ct-state') || '{}')); } catch { S = structuredClone(DEFAULT); }
  if (S.ver !== 2) { S.ver = 2; S.mech = ''; S.news.tag = ''; } // bản giao diện mới: trang Cơ chế mở ở danh sách
  const save = () => { try { localStorage.setItem('ct-state', JSON.stringify(S)); } catch {} };
  const more = {};
  function deepMerge(a, b) { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] ? deepMerge(a[k], b[k]) : b[k]; return a; }
  const getP = (p) => (p.startsWith('prof.') ? prof()[p.slice(5)] : p.split('.').reduce((o, k) => o?.[k], S));
  const setP = (p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((o, k) => (o[k] ??= {}), S)[last] = v; save(); };

  // 5 mục chính. Mỗi mục có vài trang con hiện thành tab ngang ở đầu trang.
  // [khoá, tên mục, biểu tượng, [[khoá trang, tên, mục đích]]]
  const GROUPS = [
    ['today', 'Hôm nay', 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4', [
      ['home', 'Báo cáo', 'Hôm nay có gì thay đổi, tuần này nên thử hướng nào, và các gợi ý trước đúng hay sai.'],
      ['overview', 'Biến động', 'Kiểu game và game nào đang lên, xuống so với ngày bạn chọn.'],
      ['news', 'Tin chọn lọc', 'Chỉ giữ tin về thể loại, số liệu thị trường, quảng cáo, kiếm tiền và chính sách store.'],
    ]],
    ['find', 'Khám phá', 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', [
      ['genres', 'Thể loại', 'Thể loại nào đang nóng, thể loại nào đã đông, và hướng lai nào còn ít người làm.'],
      ['mechs', 'Cơ chế', 'Cơ chế nào còn cửa, cơ chế nào đã đông. Bấm vào một cơ chế để xem game, quảng cáo và lịch sử.'],
      ['newgames', 'Game mới', 'Game phát hành trong 60 ngày, xếp theo đà tăng.'],
    ]],
    ['rank', 'Bảng xếp hạng', 'M5 20V11M12 20V4M19 20v-6', [
      ['chart', 'Mobile', 'Google Play và App Store ở 5 nước.'],
      ['china', 'Trung Quốc', 'WeChat, Douyin, TapTap, App Store Trung Quốc, Tencent, Xiaomi.'],
      ['steam', 'Steam', 'Bán chạy, mới ra và sắp ra mắt, theo nhóm puzzle, idle, quản lý.'],
    ]],
    ['learn', 'Đối thủ', 'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-4 3-6 6-6s6 2 6 6M16 4a3.5 3.5 0 0 1 0 7M18 14c2.500.8 4 3 4 6', [
      ['ads', 'Quảng cáo', 'Đối thủ cùng kiểu game đang chạy quảng cáo gì. Chạy lâu và nhiều bản thường là đang có lãi.'],
      ['playable', 'Playable & video', 'Chơi thử quảng cáo playable và xem video gameplay.'],
      ['reviews', 'Đánh giá', 'Người chơi bỏ các game cùng kiểu vì lý do gì.'],
      ['pubs', 'Nhà phát hành', 'Studio bạn theo dõi và game mới của họ.'],
    ]],
    ['mine', 'Của tôi', 'M12 4l2.500 5 5.500.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.8z', [
      ['watch', 'Theo dõi', 'Hạng, lượt tải và quảng cáo của game bạn đánh dấu.'],
      ['compare', 'So sánh', 'Đặt tối đa 3 game cạnh nhau.'],
      ['ideas', 'Sổ ý tưởng', 'Ghi chú và concept đã lưu trên trình duyệt này.'],
    ]],
  ];
  const HEALTH = ['health', 'Tình trạng nguồn', 'Nguồn nào chạy tốt, nguồn nào lấy thiếu, và việc cần bạn xử lý.'];
  const ALIAS = { report: 'home', digest: 'overview' }; // link cũ
  const TABS = [...GROUPS.flatMap((g) => g[3]), HEALTH];
  const groupOf = (t) => GROUPS.find((g) => g[3].some(([k]) => k === t));
  const pageOf = (t) => TABS.find(([k]) => k === t) || TABS[0];

  /* ================= Dữ liệu ================= */
  const D = { hist: {}, cache: {} };
  const ver = () => D.meta?.lastRun?.finished || '';
  async function load(p) {
    if (D.cache[p] !== undefined) return D.cache[p];
    try {
      const r = await fetch(`data/${p}?v=${encodeURIComponent(ver())}`);
      D.cache[p] = r.ok ? await r.json() : null;
      // icon game Trung Quốc: dùng bản đã lưu kèm trang, vì máy chủ gốc hay chặn trang nước ngoài
      if (p === 'china.json' && D.cache[p]) for (const x of [...(D.cache[p].aggregate || []), ...Object.values(D.cache[p].boards || {}).flat()]) if (x.li) x.icon = 'data/' + x.li;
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
  const icon = (src, cls = '') => `<img class="icon ${cls}" loading="lazy" src="${esc(src || '')}" alt="">`;
  const moreBtn = (id, total, shown) => total > shown ? `<div class="more"><button class="btn" data-more="${id}">Xem thêm (${total - shown})</button></div>` : '';
  const lim = (id, def) => more[id] || def;

  const { spark, line: lineChart, bubble } = window.Charts; // site/charts.js
  // Một hàng bộ lọc: phần hay dùng luôn hiện, phần ít dùng nằm trong "Lọc thêm". active = số bộ lọc phụ đang bật.
  function fbar(main, extra = [], active = 0) {
    const ex = extra.filter(Boolean);
    return `<div class="fbar">${main.filter(Boolean).join('')}${ex.length ? `<button class="btn more-f ${S.fopen ? 'on' : ''}" data-act="fopen" aria-expanded="${!!S.fopen}">Lọc thêm${active ? ` <b class="cnt">${active}</b>` : ''}</button>` : ''}${ex.length && S.fopen ? `<div class="fextra">${ex.join('')}</div>` : ''}</div>`;
  }
  // trạng thái nguồn; dữ liệu cũ chưa có "state" thì suy ra
  const srcState = (x) => x.state || (x.ok ? 'ok' : /chưa xác minh danh tính/i.test(x.error || '') ? 'blocked' : 'error');


  /* ================= Thẻ màu =================
     Mỗi trang chỉ hiện ý chính trên thẻ; số liệu đầy đủ nằm trong hộp chi tiết khi bấm vào thẻ.
     Màu thẻ lấy từ icon game (đọc điểm ảnh khi ảnh tải xong), rồi chọn tông gần nhất chưa bị thẻ cạnh dùng. */
  const HUES = [346, 14, 32, 48, 72, 104, 150, 174, 194, 214, 262, 304];
  const LANE_HUE = { green: 150, yellow: 48, red: 8 };
  const hueCache = (() => { try { return JSON.parse(localStorage.getItem('ct-hue') || '{}'); } catch { return {}; } })();
  let hueSave;
  const hashHue = (s) => { let n = 7; for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return HUES[n % HUES.length]; };
  const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
  function hueOfImage(img) {
    try {
      const n = 24, c = document.createElement('canvas'); c.width = c.height = n;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n);
      const d = x.getImageData(0, 0, n, n).data, bin = new Array(36).fill(0);
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), sp = hi - lo;
        if (d[i + 3] < 128 || sp < 0.2) continue;
        const h = hi === r ? ((g - b) / sp + 6) % 6 : hi === g ? (b - r) / sp + 2 : (r - g) / sp + 4;
        bin[Math.floor(h * 6) % 36] += sp * hi;
      }
      const best = bin.indexOf(Math.max(...bin));
      return bin[best] > 0 ? best * 10 + 5 : null;
    } catch { return null; } // ảnh từ máy chủ khác: trình duyệt không cho đọc điểm ảnh
  }
  function paint(el) {
    const twin = el.previousElementSibling;
    if (twin?.dataset.hue && twin.dataset.hk === el.dataset.hk) { el.dataset.hue = twin.dataset.hue; el.style.setProperty('--h', twin.dataset.hue); el.classList.toggle('cool', twin.classList.contains('cool')); return; } // cùng một game thì cùng màu
    const want = hueCache[el.dataset.hi] ?? hashHue(el.dataset.hk);
    const near = [];
    let p = el; for (let i = 0; i < 4 && (p = p.previousElementSibling); i++) if (p.dataset.hue) near.push(+p.dataset.hue);
    if (el.nextElementSibling?.dataset.hue) near.push(+el.nextElementSibling.dataset.hue);
    const free = HUES.filter((h) => !near.includes(h));
    const h = free.sort((a, b) => hueGap(a, want) - hueGap(b, want))[0];
    el.dataset.hue = h; el.style.setProperty('--h', h); el.classList.toggle('cool', h >= 200 && h < 330);
  }
  // icon lưu sẵn chỉ rộng khoảng 100px: trên thẻ lớn, thay bằng bản nét của store khi tải được
  const BIG = {};
  const bigUrl = (u) => (/play-lh\.googleusercontent/.test(u) ? u.replace(/=[^/]*$/, '') + '=s360' : u.replace(/\/\d+x\d+bb\./, '/360x360bb.'));
  document.addEventListener('load', (e) => {
    const m = e.target; if (m.tagName !== 'IMG' || !m.matches('.art, .icon.lg') || m.dataset.b) return;
    const src = m.getAttribute('src'); m.dataset.b = 1; if (!BIG[src]) return;
    const n = new Image(); n.onload = () => { m.src = n.src; }; n.src = bigUrl(BIG[src]);
  }, true);
  // Ảnh ở máy chủ khác có thể bị chặn khi biết trang nào gọi: thử lại một lần không gửi nguồn.
  // Vẫn hỏng thì lần lượt dùng icon của game (data-alt), rồi ô màu có chữ cái đầu của tên.
  const firstChar = (t) => (String(t || '').replace(/^\d+\.\s+/, '').match(/[\p{L}\p{N}]/u)?.[0] || '?').toUpperCase();
  const letter = (name, cls) => `<span class="${cls} ltr" aria-hidden="true">${esc(firstChar(name))}</span>`;
  const noPic = (icon, name) => (icon ? `<img class="ic" loading="lazy" src="${esc(icon)}" alt="">` : letter(name, 'ic'));
  document.addEventListener('error', (e) => {
    const m = e.target; if (m.tagName !== 'IMG' || !m.isConnected) return;
    const src = m.getAttribute('src');
    if (/^https?:/.test(src || '') && !m.dataset.r) { m.dataset.r = 1; m.referrerPolicy = 'no-referrer'; m.src = src.replace(/^http:/, 'https:'); return; }
    const im = m.closest('.shot .im');
    if (im) { const name = im.parentNode.querySelector('h3')?.textContent; m.insertAdjacentHTML('afterend', noPic(m.classList.contains('ic') ? '' : m.dataset.alt, name)); m.remove(); return; }
    const link = m.closest('.shots a'); if (link) { link.remove(); return; }
    if (!m.classList.contains('icon') || m.closest('.ics')) { m.remove(); return; }
    const name = m.closest('.li, .tname, .tile, .dh, .card, .ref-h, .gr')?.querySelector('.gt, h2, h3, a')?.textContent;
    m.outerHTML = letter(name, m.className);
  }, true);
  const paintAll = (root) => root.querySelectorAll('[data-hk]').forEach(paint);
  document.addEventListener('load', (e) => {
    const box = e.target.closest?.('[data-hi]');
    if (!box || e.target.tagName !== 'IMG' || !e.target.classList.contains('icon') || hueCache[box.dataset.hi] !== undefined) return;
    const h = hueOfImage(e.target); if (h == null) return;
    hueCache[box.dataset.hi] = h; paint(box);
    clearTimeout(hueSave); hueSave = setTimeout(() => { try { localStorage.setItem('ct-hue', JSON.stringify(Object.fromEntries(Object.entries(hueCache).slice(-1500)))); } catch { /* chỉ giữ trong phiên */ } }, 800);
  }, true);

  // tên game trên thẻ: bỏ phần mô tả sau dấu hai chấm / gạch ngang nếu phần đầu đủ dài
  const shortName = (t) => { const s = String(t || ''); const a = s.split(/\s*[:|–—]\s*|\s+-\s+/)[0]; return a.length >= 4 ? a : s; };
  const press = (at) => (at ? `${at} role="button" tabindex="0"` : '');
  // size: xl (6 cột × 2 hàng), tall (3 × 2), wide (6 × 1), mid (4 × 1), small (3 × 1), full (12 cột)
  function tile({ key, img, title, label, line, big, at, size = 'mid', hue, plain, icons, body, done }) {
    const color = plain ? '' : hue != null ? `style="--h:${hue}"${hue >= 200 && hue < 330 ? ' data-cool' : ''}` : `data-hk="${esc(key || title)}"${img ? ` data-hi="${esc(img)}"` : ''}`;
    return `<article class="tile ${size}${plain ? ' plain' : ''}${img ? ' pic' : ''}${done ? ' done' : ''}" ${color} ${press(at)}>
      ${label ? `<div class="lb">${esc(label)}</div>` : ''}${big != null ? `<div class="big">${esc(big)}</div>` : ''}<h3>${esc(title)}</h3>${line ? `<p>${esc(line)}</p>` : ''}${body || ''}
      ${icons?.length ? `<div class="ics">${icons.slice(0, 5).map((i) => icon(i, 'sm')).join('')}</div>` : ''}${img ? icon(img, 'art') : ''}</article>`;
  }
  const tiles = (list, cls = '') => `<div class="tiles ${cls}">${list.join('')}</div>`;
  // một dòng trong danh sách: hạng, icon, tên, một con số
  const rowItem = ({ at, n, img, t, s, v }) => `<div class="li" ${press(at)}>${n != null ? `<b class="n">${n}</b>` : ''}${img !== undefined ? icon(img, 'sm') : ''}<div class="tx"><div class="gt">${esc(t)}</div>${s ? `<div class="gd">${esc(s)}</div>` : ''}</div>${v ? `<span class="v">${v}</span>` : ''}</div>`;
  const rows = (list) => `<div class="rows">${list.join('')}</div>`;
  const listTile = (title, list, { size = 'tall', at, more: m } = {}) => `<article class="tile plain list ${size}"><h3 ${press(at)}>${esc(title)}</h3>${list.join('') || '<p>Không có.</p>'}${m || ''}</article>`;
  const move = (d, isNew) => (isNew ? '<span class="nw">mới</span>' : d > 0 ? `<span class="up">▲${d}</span>` : d < 0 ? `<span class="down">▼${-d}</span>` : '');
  const viewSeg = () => seg('full', [[false, 'Thẻ'], [true, 'Bảng số liệu']], 'Cách xem');
  const kv = (list) => `<div class="kv">${list.filter(Boolean).map(([l, v]) => `<div><b>${v ?? '–'}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
  const ext = (url, text, cls = '') => (url ? `<a class="btn ${cls}" target="_blank" rel="noopener" href="${esc(url)}">${esc(text)}</a>` : '');
  const ytUrl = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
  // icon của một nhóm khoá game: bỏ game không có icon và game trùng tên ở hai store
  const uniqTitle = (keys) => { const s = new Set(); return keys.filter((k) => { const t = shortName(D.apps[k]?.t || k).toLowerCase(); return !s.has(t) && s.add(t); }); };
  const iconsOf = (keys) => uniqTitle(keys).map((k) => D.apps[k]?.i || D.cache['newgames.json']?.items?.find((x) => x.key === k)?.icon).filter(Boolean);

  /* ----- hộp chi tiết ----- */
  const DT = {}; // loại -> hàm (khoá) => { title, sub, img, hue, acts, body }
  let lastFocus = null;
  function showModal(html) { lastFocus = $('#modal').hidden ? document.activeElement : lastFocus; $('#modal-body').innerHTML = html; paintAll($('#modal-body')); $('#modal').hidden = false; $('.modal-box').scrollTop = 0; $('.modal-x').focus({ preventScroll: true }); }
  function closeModal() { if ($('#modal').hidden) return; $('#modal').hidden = true; $('#modal-body').innerHTML = ''; PF = null; if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true }); }
  const detail = ({ key, title, sub, img, hue, acts, body }) => `<header class="dh${img ? ' pic' : ''}" ${hue != null ? `style="--h:${hue}"${hue >= 200 && hue < 330 ? ' data-cool' : ''}` : `data-hk="${esc(key || title)}"${img ? ` data-hi="${esc(img)}"` : ''}`}>${img ? icon(img, 'lg') : ''}<div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div></header>
    <div class="db">${acts ? `<div class="row acts">${acts}</div>` : ''}${body}</div>`;
  async function openDt(ref) { const i = ref.indexOf('|'); const o = await DT[ref.slice(0, i)]?.(ref.slice(i + 1)); if (o) { showModal(detail(o)); o.after?.(); } }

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
    const cur = groupOf(S.tab);
    const links = GROUPS.map(([gk, gn, ic, pages]) => `<a href="#/${pages[0][0]}" class="${cur?.[0] === gk ? 'on' : ''}" ${cur?.[0] === gk ? 'aria-current="true"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic}"/></svg><span>${esc(gn)}</span>${gk === 'today' && playedToday > 0 ? `<b class="cnt" title="Game chưa chơi hôm nay">${playedToday}</b>` : ''}</a>`).join('');
    $('#tabs').innerHTML = links; $('#bottomnav').innerHTML = links;
    const [, title, purpose] = pageOf(S.tab);
    const day = S.tab === 'home' && (S.rep.day || D.meta?.latest);
    $('#ptitle').innerHTML = day ? `<h1>${esc(new Date(day + 'T12:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase()))}</h1>` : `<h1>${esc(title)}</h1><p>${esc(purpose)}</p>`;
    document.title = `${title} – Chart Tracker`;
    $('#subtabs').innerHTML = cur ? cur[3].map(([k, n]) => `<a href="#/${k}" class="${S.tab === k ? 'on' : ''}" ${S.tab === k ? 'aria-current="page"' : ''}>${esc(n)}</a>`).join('') : '';
  }
  function renderStatus() {
    const m = D.meta;
    const lr = m.lastRun || {};
    const t = lr.finished ? new Date(lr.finished).toLocaleString('vi-VN') : '–';
    const bits = [];
    if (m.mock) bits.push('<span class="badge-mock">DỮ LIỆU MẪU</span>');
    bits.push(`Dữ liệu: ${esc(t)}`);
    if (lr.failed) bits.push(`<span class="down">${lr.failed} bảng lỗi</span>`);
    const hb = (D.cache['health.json']?.items || []).filter((x) => ['error', 'partial'].includes(srcState(x)));
    bits.push(`<a href="#/health">${hb.length ? `${hb.length} nguồn cần xem` : 'Nguồn dữ liệu'}</a>`);
    if (m.repo) bits.push(`<a target="_blank" rel="noopener" href="https://github.com/${esc(m.repo)}/actions/workflows/daily.yml">Chạy cập nhật trên GitHub</a>`);
    $('#status').innerHTML = bits.map((b) => `<span>${b}</span>`).join('');
  }
  // các ô lọc dùng chung cho nhiều trang; mỗi trang tự chọn ô nào hiện sẵn, ô nào nằm trong "Lọc thêm"
  async function globalFields() {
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
    const cmpOpts = [[1, '1 ngày trước'], [3, '3 ngày trước'], [7, '7 ngày trước'], [30, '30 ngày trước']];
    return {
      cc: sel('cc', D.meta.countries.map((c) => [c.code, c.name]), 'Quốc gia'),
      day: sel('day', [['', `Mới nhất (${dmy(h.dates.at(-1))})`], ...h.dates.slice(0, -1).reverse().map((d) => [d, dmy(d)])], 'Ngày'),
      cmp: sel('cmp', cmpOpts, 'So với' + (j >= 0 ? ` (${dmy(h.dates[j])})` : '')),
      store: sel('store', [['all', 'Cả hai store'], ['gplay', 'Google Play'], ['ios', 'App Store']], 'Store'),
      genre: D.tags ? sel('g1', [['all', `Mọi thể loại (${gc.all})`], ...D.tagDefs.genres.filter((x) => gc[x.key] || x.key === S.g1).map((x) => [x.key, `${x.name} (${gc[x.key] || 0})`])], 'Thể loại')
        : sel('genre', [['all', `Mọi game (${counts.all})`], ['puzzle', `Tất cả puzzle (${counts.puzzle})`], ...window.GENRES.map(([k, n]) => [k, `${n} (${counts[k] || 0})`]), ['other', 'Puzzle khác']], 'Kiểu game'),
      mech: D.tags ? sel('g2', [['', 'Mọi cơ chế'], ...D.tagDefs.mechs.filter((m) => mc[m.key] || m.key === S.g2).sort((a, b) => (mc[b.key] || 0) - (mc[a.key] || 0)).map((m) => [m.key, `${m.name} (${mc[m.key] || 0})`])], 'Cơ chế') : '',
      fit: D.fit ? `<div class="field"><span>Phạm vi</span>${chk('fitOnly', 'Chỉ game đúng hồ sơ')}</div>` : '',
      ng: `<div class="field"><span>&nbsp;</span>${chk('hideNG', 'Ẩn app không phải game')}</div>`,
      nMech: S.g2 ? 1 : 0, nDay: (S.day ? 1 : 0) + (S.cmp !== 1 ? 1 : 0), nNg: S.hideNG ? 0 : 1,
    };
  }

  /* ================= Thẻ game ================= */

  /* ================= Tab: Tổng quan ================= */
  async function vOverview() {
    const h = await hist(S.cc);
    if (h.dates.length < 2) return emptyHist(h);
    const F = await globalFields();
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
    const best = (es) => es.filter((e) => !e.isNew).sort((a, b) => b.delta - a.delta)[0] || es[0];
    // mỗi game một dòng trong danh sách, giữ lượt mạnh nhất
    const uniq = (l) => { const s = new Set(); return l.filter((e) => !s.has(e.k) && s.add(e.k)); };
    const where = (ck) => { const [st, cat, coll] = ck.split('.'); return `${STORE_NAME[st]}, ${D.meta.categories.find((c) => c.key === cat)?.name || cat}${coll === 'grossing' ? ', doanh thu' : ''}`; };
    const row = (e) => rowItem({ at: `data-app="${esc(e.k)}"`, img: D.apps[e.k]?.i, t: shortName(D.apps[e.k]?.t), s: `#${e.now} ${where(e.ck)}`, v: move(e.delta, e.isNew) });
    const col = (id, title, l) => { const u = uniq(l), L = lim(id, 8); return listTile(`${title} (${u.length})`, u.slice(0, L).map(row), { size: 'third', more: moreBtn(id, u.length, L) }); };
    const M = lim('ov-m', 9), D2 = digestData(h, i, j);
    return `${fbar([F.cc, F.store, F.genre, F.cmp], [F.day, F.mech, seg('ov.sort', [['delta', 'Theo số bậc tăng'], ['weighted', 'Ưu tiên hạng cao']], 'Sắp xếp'), F.fit, F.ng], (S.day ? 1 : 0) + F.nMech + F.nNg + (S.ov.sort !== 'delta' ? 1 : 0))}
      <section class="section"><h2>Lên ở nhiều bảng cùng lúc</h2><p class="desc">${multi.length} game tăng mạnh hoặc mới vào ở từ 2 bảng trở lên, ${dmy(h.dates[i])} so với ${dmy(h.dates[j])}.</p>
        ${multi.length ? tiles(multi.slice(0, M).map(([k, es], n) => { const b = best(es); return tile({ key: k, img: D.apps[k]?.i, size: n === 0 ? 'xl' : n < 3 ? 'tall' : 'mid', big: b.isNew ? `#${b.now}` : `+${b.delta}`, title: shortName(D.apps[k]?.t || k), line: b.isNew ? `Mới vào, có mặt ở ${es.length} bảng` : `Lên #${b.now}, tăng ở ${es.length} bảng`, at: `data-app="${esc(k)}"` }); })) : '<div class="empty">Không có.</div>'}
        ${moreBtn('ov-m', multi.length, M)}</section>
      <section class="section">${tiles([col('ov-c', 'Tăng hạng mạnh', climbers), col('ov-n', 'Mới vào top 50', newcomers), col('ov-f', 'Rớt hạng mạnh', fallers)])}</section>
      <section class="section"><h2>Cơ chế trong top 100 miễn phí</h2><p class="desc">Bấm vào thẻ để xem ${D2.span} ngày gần nhất.</p>
        ${tiles(D2.rows.slice(0, lim('dg', 8)).map((r) => { const d = r.now - r.prev; return tile({ hue: d > 0 ? 150 : d < 0 ? 8 : 48, size: 'small', big: r.now, title: (window.GENRE_NAME[r.k] || r.k).split(/ [(/]/)[0], line: d ? `${d > 0 ? 'Thêm' : 'Bớt'} ${Math.abs(d)} game` : 'Không đổi', at: `data-dt="dig|${esc(r.k)}"` }); }))}${moreBtn('dg', D2.rows.length, lim('dg', 8))}</section>
      <section class="section">${tiles([`<article class="tile plain full"><h3>Điểm chính</h3><ul class="summary">${D2.bullets.map((x) => `<li>${x}</li>`).join('')}</ul></article>`])}</section>`;
  }
  DT.dig = async (k) => {
    const h = await hist(S.cc), { i, j } = idx(h), d = digestData(h, i, j), r = d.rows.find((x) => x.k === k); if (!r) return null;
    return { key: k, title: window.GENRE_NAME[k] || k, sub: `${r.now} game trong top 100 miễn phí, ${ccName(S.cc)}`, acts: `<button class="btn primary" data-mech="${esc(k)}">Chi tiết cơ chế</button><button class="btn" data-gm="|${esc(k)}">Xem game trong bảng</button>`,
      body: `${kv([['Hiện tại', r.now], [dmy(h.dates[j]), r.prev], ['Thay đổi', move(r.now - r.prev) || '0']])}<h3>${d.span} ngày gần nhất</h3>${lineChart([{ name: 'Số game', vals: r.s }], h.dates.slice(i - d.span + 1, i + 1), { h: 220, invert: false })}` };
  };
  function emptyHist(h) {
    return `<div class="note">Chưa đủ dữ liệu để so sánh (cần ít nhất 2 ngày crawl; hiện có ${h.dates.length}). Hãy đợi lần chạy tiếp theo, hoặc chạy <code>npm run mock</code> để xem thử với dữ liệu mẫu.</div>`;
  }

  /* Số liệu tóm tắt cho trang Biến động */
  function digestData(h, i, j) {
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
    return { rows, bullets, span };
  }

  /* ================= Tab: Báo cáo & đề xuất ================= */
  const bar = (v, color = 'var(--accent)') => `<div class="meter" style="width:70px"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${color}"></i></div>`;
  // Báo cáo kiểu cũ (trước khi có phần "thay đổi" và "hướng của tuần"): chỉ dùng khi xem lại ngày cũ
  // Bản tin hành động (crawler/brief.js): game nên chơi thử, làn cơ chế, cơ chế ghim, concept, việc hôm nay
  function briefCard(b) {
    if (!b) return '';
    const LI = { green: '🟢', yellow: '🟡', red: '🔴' };
    const games = b.games.map((g, i) => `<li><b>${i + 1}. <a href="#" data-ng="${esc(g.key)}">${esc(g.title)}</a></b> – ${esc(g.dev)} (${esc(g.storeName)}) · <a href="${esc(g.url)}" target="_blank" rel="noopener">store ↗</a><br>
      <span class="muted">${LI[g.lane] || '⚪'} ${esc(g.mechName)} · ra mắt ${g.age} ngày${g.speed ? ` · ${esc(g.speed)}` : ''}</span><br>Vì sao: ${esc(g.why.join('; '))}${g.pain ? `<br><span class="down">⚠️ ${esc(g.pain)}</span>` : ''}</li>`).join('');
    const lane = (k, t) => b.lanes[k].length ? `<h3 style="margin:12px 0 4px">${LI[k]} ${t}</h3><ul class="summary">${b.lanes[k].map((x) => `<li><b>${esc(x.name)}</b>: ${esc(x.reason)}${x.examples.length ? ` <span class="muted">(vd: ${esc(x.examples.join(', '))})</span>` : ''}</li>`).join('')}</ul>` : '';
    const pinned = b.pinned.map((p) => `<h3 style="margin:12px 0 4px">Cơ chế bạn ghim: ${esc(p.name)} ${p.lane ? LI[p.lane] : ''}</h3><ul class="summary">${p.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`).join('');
    const concepts = (b.concepts || []).map((c, i) => `<div class="card" style="margin:8px 0"><b>Concept ${i + 1}: ${esc(c.name)}</b>
      <ul class="summary"><li>Core: ${esc(c.core)}</li><li>Meta: ${esc(c.meta)}</li>${c.ref ? `<li>Tham chiếu: ${esc(c.ref)}</li>` : ''}${c.why ? `<li>Vì sao lúc này: ${esc(c.why)}</li>` : ''}${c.risk ? `<li>Rủi ro: ${esc(c.risk)}</li>` : ''}${c.test ? `<li>Đo khi test: ${esc(c.test)}</li>` : ''}</ul>
      <button class="btn no-print" data-idea="${esc(JSON.stringify({ title: c.name, notes: `Core: ${c.core}\nMeta: ${c.meta}\nTham chiếu: ${c.ref || ''}\nRủi ro: ${c.risk}\nĐo: ${c.test}`, source: 'Bản tin ' + b.date }))}">Lưu vào sổ ý tưởng</button></div>`).join('');
    const cross = (b.crossovers || []).length ? `<h3 style="margin:12px 0 4px">Hướng lai thể loại đáng chú ý <a class="gd" href="#/genres">ma trận →</a></h3><ul class="summary">${b.crossovers.map((c) => `<li><b>${esc(c.label)}</b>: ${esc(c.reason)}${c.examples.length ? ` <span class="muted">(vd: ${esc(c.examples.join(', '))})</span>` : ''}</li>`).join('')}</ul>` : '';
    return `<div>
      ${cross}
      ${games ? `<h3 style="margin:8px 0 4px">Game mới tăng mạnh</h3><ul class="summary" style="list-style:none;padding-left:4px">${games}</ul>` : ''}
      ${lane('green', 'Cơ chế còn cửa')}${lane('yellow', 'Nóng nhưng đông')}${lane('red', 'Nên tránh')}${pinned}
      ${concepts ? `<h3 style="margin:12px 0 4px">Concept để prototype <span class="tag gray">${esc(b.conceptSource || '')}</span></h3>${concepts}` : ''}
      ${b.todo?.length ? `<h3 style="margin:12px 0 4px">Việc hôm nay</h3><ol>${b.todo.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
      <p class="gd">${esc(b.confidence.join(' '))}</p></div>`;
  }

  // Thẻ cho các bảng xếp hạng: 5 vị trí đầu là thẻ màu, phần còn lại là danh sách; bấm để xem số liệu
  const podium = (list, make, row, id, total) => `${tiles(list.slice(0, 5).map((x, i) => make(x, i, ['xl', 'tall', 'tall', 'half1', 'half1'][i])))}${list.length > 5 ? `<div style="height:22px"></div>${rows(list.slice(5).map(row))}` : ''}${moreBtn(id, total, list.length)}`;
  function chartCards(list, total, W, gname) {
    const says = (r) => (r.isNew ? 'Mới vào bảng' : r.delta > 0 ? `Lên ${r.delta} bậc` : r.delta < 0 ? `Xuống ${-r.delta} bậc` : `Giữ hạng, có mặt ${r.days}/${W} ngày`);
    return podium(list, (r, i, size) => tile({ key: r.k, img: D.apps[r.k]?.i, size, big: `#${r.now}`, title: shortName(D.apps[r.k]?.t || r.k), line: says(r), at: `data-app="${esc(r.k)}"` }),
      (r) => rowItem({ at: `data-app="${esc(r.k)}"`, n: r.now, img: D.apps[r.k]?.i, t: D.apps[r.k]?.t, s: gname(r.k), v: move(r.delta, r.isNew) }), 'chart', total);
  }
  const ngSpeed = (x) => (x.store === 'gplay' ? (x.installsPerDay ? `${fmt(x.installsPerDay)} lượt cài mỗi ngày` : 'Chưa có lượt cài') : `${fmt(x.ratingsPerDay || 0)} đánh giá mỗi ngày`);
  const ngShort = (x) => (x.store === 'gplay' ? `${fmt(x.installsPerDay || 0)}/ngày` : `${fmt(x.ratingsPerDay || 0)} đg/ngày`);
  function ngCards(list, total) {
    return podium(list, (x, i, size) => tile({ key: x.key, img: x.icon, size, label: `Ra mắt ${x.age} ngày`, title: shortName(x.title), line: ngSpeed(x) + (x.best < 999 ? `, đang ở #${x.best}` : ''), at: `data-ng="${esc(x.key)}"` }),
      (x) => rowItem({ at: `data-ng="${esc(x.key)}"`, img: x.icon, t: x.title, s: `${x.age} ngày, ${STORE_NAME[x.store]}${x.best < 999 ? `, #${x.best}` : ''}`, v: ngShort(x) }), 'ng', total);
  }
  const cnTitle = (g) => (g.titleVi && g.titleVi !== g.title ? cap(g.titleVi) : g.title);
  const cnMove = (g) => (g.prev == null ? move(0, true) : move(g.prev - g.rank));
  function cnCards(list, total, ref, id) {
    return podium(list, (g, i, size) => tile({ key: g.title, img: g.icon, size, big: `#${g.rank}`, title: cnTitle(g), line: g.channels ? `Có mặt ở ${g.channels.length} kênh` : g.taglineVi || g.dev || '', at: `data-dt="${esc(ref(g))}"` }),
      (g) => rowItem({ at: `data-dt="${esc(ref(g))}"`, n: g.rank, img: g.icon, t: cnTitle(g), s: g.titleVi && g.titleVi !== g.title ? g.title : g.dev || '', v: cnMove(g) }), id, total);
  }
  const cnBoardName = (d, src, b) => `${CN_SRC_NAME[src] || src}, ${d.sources.find((s) => s.key === src)?.boards.find((x) => x.key === b)?.name || b}`;
  function cnDetail(d, g) {
    const tags = (g.genres || []).map((k) => d.genres.find((x) => x.key === k)?.name || k).concat((g.tags || []).slice(0, 8).map((t, i) => (typeof t === 'string' ? g.tagsVi?.[i] || t : t.vi || t.zh)));
    return { key: g.title, img: g.icon, title: cnTitle(g), sub: [g.titleVi !== g.title && g.title, g.dev].filter(Boolean).join(', '),
      acts: `${ext(g.url, 'Mở trang game', 'primary')}${ext(`https://search.bilibili.com/all?keyword=${encodeURIComponent(g.title)}`, 'Bilibili')}${ext(ytUrl(g.title + ' 游戏'), 'YouTube')}`,
      body: `${kv([['Hạng', `#${g.rank}`], ['Thay đổi', cnMove(g) || 'Không đổi'], g.score != null && ['Điểm tổng hợp', g.score], g.stats?.score != null && ['Điểm trên store', g.stats.score], ['Phát hành', esc(g.released || '–')], g.firstSeen && ['Thấy lần đầu', dmy(g.firstSeen)]])}
        ${g.tagline ? `<p>${esc(g.taglineVi || g.tagline)}</p>` : ''}${tags.length ? `<div class="chips">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
        ${g.channels ? `<h3>Có mặt ở</h3>${rows(g.channels.map((c) => rowItem({ t: cnBoardName(d, c.src, c.board), v: `#${c.rank}` })))}` : ''}` };
  }
  DT.cn = async (k) => { const d = await load('china.json'); const g = d.aggregate.find((x) => String(x.key ?? x.title) === k); return g && cnDetail(d, g); };
  DT.cnb = async (ref) => { const d = await load('china.json'); const i = ref.lastIndexOf('|'); const g = d.boards[ref.slice(0, i)]?.find((x) => x.rank === +ref.slice(i + 1)); return g && cnDetail(d, g); };

  // thẻ có ảnh lớn; bấm vào ảnh (imAt) có thể khác bấm vào thẻ (at)
  const shot = ({ key, img, alt, title, line, at, imAt, play }) => `<article class="tile shot" data-hk="${esc(key)}" ${press(at)}><div class="im" ${imAt || ''}>${img ? `<img loading="lazy" src="${esc(img)}" data-alt="${esc(alt || '')}" alt="">` : noPic(alt, title)}${play ? `<span class="play">${esc(play)}</span>` : ''}</div><h3>${esc(title)}</h3>${line ? `<p>${esc(line)}</p>` : ''}</article>`;
  function steamCards(list, total) {
    const says = (r) => [r.g.reviews ? `${r.g.pct}% khen` : 'Chưa có đánh giá', r.g.price].filter(Boolean).join(', ');
    return `<div class="shots-g">${list.slice(0, 12).map((r) => shot({ key: r.id, img: r.g.img, title: `${r.rank}. ${r.g.name || r.id}`, line: says(r), at: `data-dt="st|${esc(r.id)}"` })).join('')}</div>
      ${list.length > 12 ? `<div style="height:22px"></div>${rows(list.slice(12).map((r) => rowItem({ at: `data-dt="st|${esc(r.id)}"`, n: r.rank, t: r.g.name || r.id, s: says(r), v: r.prev === undefined ? '' : r.prev == null ? move(0, true) : move(r.prev - r.rank) })))}` : ''}`;
  }
  DT.st = async (id) => {
    const d = await load('steam.json'), g = d.games[id]; if (!g) return null;
    const on = d.boardList.filter((b) => d.boards[b.key]?.ids.map(String).includes(id)).map((b) => ({ b, B: d.boards[b.key], n: d.boards[b.key].ids.map(String).indexOf(id) + 1 }));
    const peak = on.find((x) => x.B.peak)?.B.peak[id], weeks = on.find((x) => x.B.weeks)?.B.weeks[id];
    return { key: id, title: g.name || id, sub: [g.dev, g.pub !== g.dev && g.pub].filter(Boolean).join(', '),
      acts: `${ext(`https://store.steampowered.com/app/${id}/`, 'Mở trên Steam', 'primary')}${g.trailer ? `<button class="btn" data-mp4="${esc(g.trailer)}">Xem trailer</button>` : ''}${ext(`https://steamdb.info/app/${id}/`, 'SteamDB')}${ext(ytUrl((g.name || '') + ' gameplay'), 'YouTube')}${ext(`https://search.bilibili.com/all?keyword=${encodeURIComponent(g.name || '')}`, 'Bilibili')}`,
      body: `${g.img ? `<img class="banner" src="${esc(g.img)}" alt="">` : ''}${kv([['Người chơi khen', g.reviews ? `${g.pct}%` : '–'], ['Số đánh giá', fmt(g.reviews)], ['Giá', `${esc(g.price || '–')}${g.discount ? ` <span class="up">-${g.discount}%</span>` : ''}`], ['Phát hành', esc(g.rel || '–')], peak != null && ['Đỉnh người chơi hôm qua', fmt(peak)], weeks != null && ['Số tuần trên bảng bán chạy', weeks]])}
        ${g.desc ? `<p>${esc(g.desc)}</p>` : ''}<div class="chips">${(g.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        <h3>Đang nằm trong bảng</h3>${rows(on.map((x) => rowItem({ n: x.n, t: x.b.name, v: x.B.prev === undefined ? '' : x.B.prev?.[id] == null ? move(0, true) : move(x.B.prev[id] - x.n) })))}${rvBox(`steam:${id}`)}`, after: () => fillReviews(`steam:${id}`) };
  };

  /* ================= Tab: Bảng xếp hạng ================= */
  async function vChart() {
    const h = await hist(S.cc);
    if (!h.dates.length) return emptyHist(h);
    const C = S.chart;
    const ck = `${C.store}.${C.cat}.${C.coll}`;
    const { i, j } = idx(h);
    const catOpts = D.meta.categories.filter((c) => c[C.store]).map((c) => [c.key, c.name]);
    const F = await globalFields();
    const filters = fbar([viewSeg(), F.cc,
      `${seg('chart.store', [['gplay', 'Google Play'], ['ios', 'App Store']], 'Store')}
      ${sel('chart.cat', catOpts, 'Danh mục')}
      ${seg('chart.coll', D.meta.collections.map((c) => [c.key, c.name]), 'Bảng')}
      ${search('chart.q', 'Tên game, NPH…')}`], [F.genre, F.mech, F.cmp, F.day,
      `${seg('chart.move', [['all', 'Tất cả'], ['up', 'Đang tăng'], ['down', 'Đang giảm'], ['new', 'Mới vào']], 'Biến động')}
      ${sel('chart.win', [[7, '7 ngày'], [14, '14 ngày'], [30, '30 ngày'], [60, '60 ngày'], [90, '90 ngày'], [120, '120 ngày']], 'Khoảng thời gian')}
      ${sel('chart.sort', [['rank', 'Hạng hiện tại'], ['delta', 'Thay đổi hạng'], ['score', 'Điểm tổng hợp'], ['days', 'Số ngày trong bảng'], ['best', 'Hạng tốt nhất']], 'Sắp xếp')}`, F.fit, F.ng], F.nMech + F.nDay + F.nNg + (S.g1 !== 'all' ? 1 : 0) + (C.move !== 'all' ? 1 : 0) + (C.sort !== 'rank' ? 1 : 0));
    if (!h.charts[ck]) return filters + `<div class="empty">Không có bảng này (danh mục này không có trên store đã chọn, hoặc chưa có dữ liệu ngày này).</div>`;
    const W = Math.min(C.win, h.dates.length), w0 = i - W + 1;
    const q = C.q.trim().toLowerCase();
    let rows_ = entries(h, ck, i, j).filter((e) => e.now && passes(h, e.k, 'all')).map((e) => {
      const win = e.arr.slice(w0, i + 1);
      while (win.length < W) win.push(0);
      const on = win.filter(Boolean);
      const days = on.length, best = on.length ? Math.min(...on) : 0;
      const score = Math.round((201 - e.now) * 0.5 + Math.max(e.delta || 0, 0) + (days / W) * 40 + (e.isNew ? 15 : 0));
      return { ...e, win, days, best, score };
    });
    if (C.move === 'up') rows_ = rows_.filter((r) => r.delta > 0);
    if (C.move === 'down') rows_ = rows_.filter((r) => r.delta < 0);
    if (C.move === 'new') rows_ = rows_.filter((r) => r.isNew);
    if (q) rows_ = rows_.filter((r) => `${D.apps[r.k]?.t} ${D.apps[r.k]?.d}`.toLowerCase().includes(q));
    const sorters = { rank: (a, b) => a.now - b.now, delta: (a, b) => (b.delta ?? 999) - (a.delta ?? 999), score: (a, b) => b.score - a.score, days: (a, b) => b.days - a.days || a.now - b.now, best: (a, b) => a.best - b.best };
    rows_.sort(sorters[C.sort] || sorters.rank);
    const L = lim('chart', S.full ? 100 : 53);
    const g = genreCtx(h);
    if (!S.full) return `${filters}<p class="desc">${esc(soft(chartLabel(ck)))}, ${dmy(h.dates[i])}. ${rows_.length} game${S.fitOnly && D.fit ? ' đúng hồ sơ' : ''}.</p>${chartCards(rows_.slice(0, L), rows_.length, W, (k) => window.GENRE_NAME[g(k)] || '')}`;
    return filters + `<p class="desc" style="color:var(--muted);margin:0 0 8px">${esc(chartLabel(ck))} · ${dmy(h.dates[i])} · ${rows_.length} game${S.fitOnly && D.fit ? ' đúng hồ sơ' : ''} · so với ${dmy(h.dates[j])}</p>
      <table><thead><tr><th class="num">#</th><th class="num">±</th><th>Game</th><th>Hạng ${W} ngày</th><th class="num">Tốt nhất</th><th class="num">Ngày trong bảng</th><th>Cơ chế</th><th class="num">Rating</th></tr></thead><tbody>
      ${rows_.slice(0, L).map((r) => { const a = D.apps[r.k] || {}; const gg = g(r.k); return `<tr class="click" data-app="${esc(r.k)}">
        <td class="num"><b>${r.now}</b></td>
        <td class="num">${r.isNew ? '<span class="pill nw">MỚI</span>' : r.delta == null ? '' : r.delta > 0 ? `<span class="up">▲${r.delta}</span>` : r.delta < 0 ? `<span class="down">▼${-r.delta}</span>` : '<span style="color:var(--muted)">–</span>'}</td>
        <td><div class="tname">${icon(a.i, 'sm')}<div><div class="gt">${esc(a.t)}</div><div class="gd">${esc(a.d || '')}</div></div></div></td>
        <td>${spark(r.win, { w: 130, h: 32 })}</td><td class="num">#${r.best}</td><td class="num">${r.days}/${W}</td>
        <td>${gg ? `<span class="tag">${esc(window.GENRE_NAME[gg])}</span>` : ''}</td><td class="num">${a.sc ? a.sc.toFixed(1) + '★' : '–'}</td></tr>`; }).join('')}
      </tbody></table>${moreBtn('chart', rows_.length, L)}`;
  }

  // game của một nhà phát hành: theo mã tài khoản, nếu thiếu thì theo tên
  function pubGames(accs) {
    const ids = new Set(accs.map((p) => `${p.store}:${p.devId}`)), names = new Set(accs.map((p) => normDev(p.name)));
    return Object.keys(D.apps).filter((k) => ids.has(`${store(k)}:${D.apps[k].di}`) || names.has(normDev(D.apps[k].d)));
  }
  const bestNow = (h) => { const n = h.dates.length - 1, m = {}; for (const ch of Object.values(h.charts)) for (const [k, a] of Object.entries(ch)) if (a[n] && a[n] < (m[k] || 999)) m[k] = a[n]; return m; };
  async function pubCards(d) {
    const best = bestNow(await hist('us')), by = {};
    for (const p of d.publishers) (by[p.seed || p.name] ||= []).push(p);
    const list = Object.entries(by).map(([n, a]) => ({ n, a, inChart: a.reduce((s, p) => s + (p.inChart || 0), 0), best: Math.min(...a.map((p) => p.bestRank || 999)), fresh: a.reduce((s, p) => s + (p.newApps || 0), 0), g: pubGames(a).sort((x, y) => (best[x] || 999) - (best[y] || 999)) })).sort((a, b) => b.inChart - a.inChart);
    const L = lim('pubnew', 6);
    return `<section class="section"><h2>Game mới của họ</h2><p class="desc">Thấy lần đầu trong 14 ngày.</p>${d.newApps.length ? tiles(d.newApps.slice(0, L).map((x) => tile({ key: x.key, img: x.icon, size: 'mid', label: x.seed || x.dev, title: shortName(x.title), line: x.chart ? `Đang ở #${x.chart.rank}` : x.released ? `Phát hành ${dmy(x.released)}` : '', at: `data-ng="${esc(x.key)}"` }))) : '<div class="empty">Chưa có game mới.</div>'}${moreBtn('pubnew', d.newApps.length, L)}</section>
      <section class="section"><h2>Nhà phát hành đang theo dõi</h2>${tiles(list.map((p, i) => tile({ key: p.n, size: i < 2 ? 'wide' : 'small', title: p.n, line: p.inChart ? `${p.inChart} game trong bảng, tốt nhất #${p.best}` : 'Chưa có game trong bảng', icons: iconsOf(p.g.slice(0, 5)), at: `data-dt="pub|${esc(p.n)}"` })))}</section>`;
  }
  DT.pub = async (n) => {
    const a = (await load('publishers.json')).publishers.filter((p) => (p.seed || p.name) === n); if (!a.length) return null;
    const best = bestNow(await hist('us')), g = pubGames(a).sort((x, y) => (best[x] || 999) - (best[y] || 999)).slice(0, 24), sum = (f) => a.reduce((s, p) => s + (p[f] || 0), 0), b = Math.min(...a.map((p) => p.bestRank || 999));
    return { key: n, title: n, sub: `${a.length} tài khoản đang theo dõi`, body: `${kv([['Tổng số game', sum('apps')], ['Game trong bảng', sum('inChart')], ['Hạng tốt nhất', b < 999 ? '#' + b : '–'], ['Game mới', sum('newApps')]])}
      ${g.length ? `<h3>Game trên bảng xếp hạng</h3>${rows(g.map((k) => rowItem({ at: `data-app="${esc(k)}"`, img: D.apps[k].i, t: D.apps[k].t, s: STORE_NAME[store(k)], v: best[k] ? `#${best[k]} Mỹ` : '' })))}` : ''}
      <h3>Tài khoản</h3>${a.map((p) => `<div class="acc"><div><a target="_blank" rel="noopener" href="${p.store === 'gplay' ? 'https://play.google.com/store/apps/developer?id=' + encodeURIComponent(p.devId) : 'https://apps.apple.com/us/developer/id' + esc(p.devId)}">${esc(p.name)}</a><div class="gd">${STORE_NAME[p.store]}, ${p.apps ?? 0} game, lấy ngày ${p.lastFetch ? new Date(p.lastFetch).toLocaleDateString('vi-VN') : '–'}</div>${p.lastError ? `<div class="gd down">${esc(p.lastError)}</div>` : ''}</div>${followBtn(p.store, p.devId, p.seed)}</div>`).join('')}` };
  };

  /* ================= Tab: Nhà phát hành ================= */
  async function vPubs() {
    const view = seg('pub.view', [['watch', 'Nhà phát hành đang theo dõi'], ['charts', 'Thống kê từ bảng xếp hạng']], '');
    if (S.pub.view === 'charts') { const F = await globalFields(); return `<div class="fbar">${view}</div>` + fbar([F.cc, F.store, F.genre], [F.mech, F.cmp, F.day, F.fit, F.ng], F.nMech + F.nDay + F.nNg) + await vPubsCharts(); }
    const d = await load('publishers.json');
    if (!d?.publishers) return view + '<div class="note">Chưa có dữ liệu nhà phát hành. Dữ liệu sẽ có sau lần crawl đầu tiên.</div>';
    return `<div class="fbar">${view}</div>${await pubCards(d)}`;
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
    const L = lim('ng', S.full ? 60 : 47);
    const puzzleCount = total.filter((x) => window.genreOf(x.title, /puzzle/i.test(x.genre || ''))).length;
    const F = await globalFields();
    const table = S.full;
    return `${fbar([viewSeg(), `${D.tags ? '' : seg('ng.cat', [['all', `Tất cả game ${total.length}`], ['puzzle', `Puzzle ${puzzleCount}`]], 'Nhóm')}
      ${seg('ng.win', [[7, '7 ngày'], [14, '14 ngày'], [30, '30 ngày'], [60, '60 ngày']], 'Phát hành trong')}
      ${seg('ng.store', [['all', 'Cả hai'], ['gplay', 'Google Play'], ['ios', 'App Store']], 'Store')}`, F.genre, F.mech, search('ng.q', 'Tên game, NPH, từ khoá…')], [`${sel('ng.scale', SCALES, 'Quy mô tối thiểu')}
      ${seg('ng.rating', [[0, 'Mọi rating'], [4, '≥ 4.0★'], [4.5, '≥ 4.5★']], 'Rating')}
      ${sel('ng.sort', [['mom', 'Đà tăng'], ['gain', 'Tăng gần đây'], ['inst', 'Lượt cài / đánh giá'], ['rating', 'Rating'], ['rel', 'Mới phát hành trước'], ['rank', 'Hạng hiện tại']], 'Sắp xếp')}
      `, `<div class="field"><span>Phạm vi</span><div class="row">${chk('ng.hideCharted', 'Ẩn game đã vào chart')} ${D.fit ? chk('fitOnly', 'Chỉ game đúng hồ sơ') : ''}</div></div>`], (N.scale ? 1 : 0) + (N.rating ? 1 : 0) + (N.sort !== 'mom' ? 1 : 0) + (N.hideCharted ? 1 : 0))}
      <p class="desc">${list.length} game, quét ngày ${dmy(data.updated)} theo ${data.terms.length} từ khoá. Đây không phải toàn bộ game mới trên store.</p>
      ${data.trends?.length ? `<details class="section fold" ${N.cluster ? 'open' : ''}><summary>Kiểu game đang bị clone (${data.trends.length})</summary><p class="desc">Tên game có từ 3 studio cùng ra trong ${data.days} ngày. Bấm để lọc.</p>
        <div class="chips">${N.cluster ? `<button class="chip on" data-k="ng.cluster" data-v="">✕ ${esc(data.trends.find((t) => t.key === N.cluster)?.name || N.cluster)}</button>` : ''}
        ${data.trends.filter((t) => !S.fitOnly || !D.fit || data.items.some((x) => x.cluster === t.key && isFit(x.key))).map((t) => `<button class="chip ${N.cluster === t.key ? 'on' : ''}" data-k="ng.cluster" data-v="${esc(t.key)}">${esc(t.name)} · ${t.devs} studio <b>(Android ${t.gplay}, iOS ${t.ios})</b></button>`).join('')}</div></details>` : ''}
      ${!table ? ngCards(list.slice(0, L), list.length) : `<table><thead><tr><th>Game</th><th>Phát hành</th><th class="num">Lượt cài / đánh giá</th><th class="num">Tốc độ</th><th class="num">Tăng</th><th class="num">Đà tăng</th><th>Tìm thấy qua</th></tr></thead><tbody>
      ${list.slice(0, L).map((x) => { const gg = D.tags ? tagOf(x.key)?.m?.[0] : window.genreOf(x.title, /puzzle/i.test(x.genre || '')); const gain = x.store === 'gplay' ? x.installsGain : x.ratingsGain; return `<tr class="click" data-ng="${esc(x.key)}">
        <td><div class="tname">${icon(x.icon, 'sm')}<div><div class="gt">${esc(x.title)}</div><div class="gd">${esc(x.dev || '')} · ${STORE_NAME[x.store]}${x.best < 999 ? ` · <span class="up">đã vào chart #${x.best}</span>` : ''}</div>
          ${gg ? `<span class="tag">${esc(window.GENRE_NAME[gg])}</span>` : x.genre ? `<span class="tag gray">${esc(x.genre)}</span>` : ''}${followed.has(`${x.store}:${x.devId}`) ? '<span class="tag" style="background:var(--new-soft);color:var(--new)">NPH đang theo dõi</span>' : ''}</div></div></td>
        <td class="gd">${dmy(x.rel)}<br>${x.age} ngày</td>
        <td class="num">${x.installs ? fmt(x.installs) + '+<br>' : ''}<span class="gd">${fmt(x.ratings)} đánh giá${x.score ? ' · ' + x.score.toFixed(1) + '★' : ''}</span></td>
        <td class="num">${x.store === 'gplay' ? fmt(x.installsPerDay) + '/ngày' : (x.ratingsPerDay ?? 0) + ' đg/ngày'}</td>
        <td class="num">${gain ? `<span class="up">+${fmt(gain)}</span><br><span class="gd">${x.gainDays} ngày</span>` : '–'}</td>
        <td class="num"><div class="meter"><i style="width:${x.momentum}%"></i></div> ${x.momentum}</td>
        <td class="gd">${esc(x.foundBy || '')}<br>thấy ${dmy(x.firstSeen)}</td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Không có game phù hợp.</td></tr>'}
      </tbody></table>${moreBtn('ng', list.length, L)}`}`;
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
    return `${fbar([`${hasFit ? seg('ads.scope', [['fit', 'Đúng hồ sơ'], ['all', 'Tất cả']], 'Phạm vi') : ''}${sel('ads.mech', [['', 'Mọi cơ chế'], ...Object.entries(mechCount).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, `${MN[k] || k} · ${n} QC`])], 'Cơ chế')}${sel('ads.game', [['', `Mọi game (${games.length})`], ...games], 'Game')}${search('ads.q', 'Game, trang, nội dung…')}`], [`${D.tags ? sel('ads.ug', [['', 'Mọi thể loại'], ...D.tagDefs.genres.map((g) => [g.key, g.name])], 'Thể loại') : ''}${seg('ads.src', [['', 'Mọi nguồn'], ...Object.entries(d.sources).filter(([k]) => d.sourceCounts?.[k]).map(([k, v]) => [k, `${v} ${d.sourceCounts?.[k] || 0}`])], 'Nguồn')}${sel('ads.format', [['', 'Mọi định dạng'], ...formats.map((f) => [f, f])], 'Định dạng')}${seg('ads.run', [[0, 'Mọi thời lượng'], [7, '≥ 7 ngày'], [30, '≥ 30 ngày'], [60, '≥ 60 ngày']], 'Thời gian chạy')}${sel('ads.sort', [['score', 'Điểm'], ['days', 'Số ngày chạy'], ['variants', 'Số bản nhân'], ['new', 'Mới bắt đầu']], 'Sắp xếp')}`, `<div class="field"><span>Phạm vi</span><div class="row">${chk('ads.onlyActive', 'Chỉ đang chạy')} ${chk('ads.onlyNew', 'Chỉ mới thấy (7 ngày)')} ${chk('ads.perGame', 'Tối đa 3 QC mỗi game')}</div></div>`], ['ug', 'src', 'format', 'run', 'onlyActive', 'onlyNew'].filter((k) => A[k]).length + (A.sort !== 'score' ? 1 : 0))}
      <p class="desc">${list.length} quảng cáo${A.perGame !== false && !A.game ? ', tối đa 3 bản tốt nhất mỗi game' : ''}. Bản chạy lâu và được nhân nhiều lên trước, vì thường đang có lãi. Quét ngày ${dmy(d.updated)}.</p>
      ${(() => { // chỉ báo khi nguồn đang dùng bị lấy thiếu; chi tiết kỹ thuật nằm ở trang Tình trạng nguồn
        const v = d.sourceStatus?.Google; const all = v ? v.ok + v.fail + v.skipped : 0;
        return v && d.sourceCounts?.google && v.ok < 0.9 * all ? `<p class="gd">Google giới hạn lượt gọi nên hôm nay chỉ làm mới được ${v.ok}/${all} game; phần còn lại dùng dữ liệu lần trước. <a href="#/health">Tình trạng nguồn</a></p>` : '';
      })()}
      ${list.length ? `<div class="shots-g">${list.slice(0, L).map(adCard).join('')}</div>` : '<div class="empty">Không có quảng cáo phù hợp.</div>'}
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
      <p class="desc">${list.length} playable từ trang công khai của các studio, cập nhật ${dmy(d.updated)}. Chưa gồm quảng cáo đang chạy trên AppLovin hay Unity vì nguồn đó trả phí.</p>
      <div class="shots-g">${list.slice(0, L).map((x) => shot({ key: x.name, img: x.thumb, alt: D.apps[x.chart?.key]?.i || x.icon, title: x.name, line: `${x.source}${x.chart ? `, game đang ở #${x.chart.rank}` : ''}${x.isNew ? ', mới thấy' : ''}`, imAt: `data-playable="${esc(x.url)}" data-land="${x.landscape ? 1 : 0}"`, play: 'Chơi thử', at: x.chart ? `data-app="${esc(x.chart.key)}"` : `data-playable="${esc(x.url)}" data-land="${x.landscape ? 1 : 0}"` })).join('')}</div>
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
    const tabs = `<div class="fbar">${seg('cn.view', [['agg', 'Tổng hợp'], ['new', 'Game mới'], ['puzzle', 'Puzzle'], ['boards', 'Từng bảng'], ['news', 'Tin ngành']], 'Danh sách')}${C.view === 'news' ? '' : viewSeg()}</div>`;
    const kindOk = (src) => !C.kind || d.sources.find((s) => s.key === src)?.kind === C.kind;
    const broken = Object.entries(d.status || {}).filter(([, v]) => typeof v !== 'number').map(([k]) => CN_SRC_NAME[k] || k);
    const head = `<p class="desc">Tên game và tin do máy dịch. Cập nhật ${dmy(d.updated)}.${broken.length ? ` Hôm nay không lấy được: ${esc(broken.join(', '))}.` : ''}</p>`;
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
        ${!S.full ? cnCards(items, items.length, (g) => `cnb|${C.board}|${g.rank}`, 'cnb') : `<table><thead><tr><th class="num">#</th><th class="num">Đổi</th><th>Game</th><th>Thể loại</th><th class="num">Điểm</th><th>Ghi chú</th></tr></thead><tbody>
        ${items.map((x) => { const dd = x.prev ? x.prev - x.rank : null; return `<tr><td class="num"><b>${x.rank}</b></td>
          <td class="num">${x.prev == null ? '<span class="pill nw">MỚI</span>' : dd > 0 ? `<span class="up">▲${dd}</span>` : dd < 0 ? `<span class="down">▼${-dd}</span>` : '–'}</td>
          <td><div class="tname">${icon(x.icon, 'sm')}<div><a target="_blank" rel="noopener" href="${esc(x.url)}">${esc(x.title)}</a>${vi(x.title, x.titleVi)}<div class="gd">${esc(x.dev || '')}</div></div></div></td>
          <td>${genreTags(x)}<div>${(x.tags || []).slice(0, 4).map((t, i) => `<span class="tag gray" title="${esc(t)}">${esc(x.tagsVi?.[i] || t)}</span>`).join('')}</div></td>
          <td class="num">${x.stats?.score ?? '–'}</td><td class="gd">${esc(x.taglineVi || x.tagline || (x.released ? 'Phát hành ' + x.released : ''))}<br>${links(x.title)}</td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">Không có.</td></tr>'}
        </tbody></table>`}`;
    }
    let list = d.aggregate.filter((g) => match(g) && g.channels.some((c) => kindOk(c.src)));
    if (C.view === 'new') list = list.filter((g) => daysAgo(g.firstSeen, d.updated) <= 14 || g.channels.some((c) => /new|fresh/.test(c.board)));
    if (C.view === 'puzzle') list = list.filter((g) => g.genres.includes('puzzle') || g.puzzle);
    const L = lim('cn', S.full ? 100 : 47);
    if (!S.full) return tabs + head + filt + `<p class="desc">${list.length} game, gộp cùng một game ở mọi nguồn. Game có mặt ở nhiều kênh thì lên cao.</p>${cnCards(list.slice(0, L), list.length, (g) => `cn|${g.key ?? g.title}`, 'cn')}`;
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
    let rows_ = b.ids.map((id, n) => ({ id, rank: n + 1, prev: q ? undefined : b.prev?.[id], g: d.games[id] || {} }));
    const tagCount = {};
    for (const r of rows_) for (const t of r.g.tags || []) tagCount[t] = (tagCount[t] || 0) + 1;
    if (T.tag) rows_ = rows_.filter((r) => (r.g.tags || []).includes(T.tag));
    const sg = D.cache['tags.json']?.steam;
    if (sg && T.ug) rows_ = rows_.filter((r) => sg[r.id] === T.ug);
    if (T.fresh) rows_ = rows_.filter((r) => /^\d{4}-/.test(r.g.rel || '') && daysAgo(r.g.rel, d.updated) <= (d.freshDays || 30));
    const desc = { topsellers: `Top bán chạy trong tuần trên Steam (doanh thu, cửa hàng Mỹ), như Steam Charts nhưng chỉ tính game. Tuần bắt đầu ${dmy(b.week)}.`, mostplayed: 'Số người chơi cùng lúc cao nhất hôm qua.', trending: 'Game mới ra được nhiều người quan tâm.', upcoming: 'Game sắp ra mắt được thêm vào danh sách mong muốn nhiều.' }[T.list] || '';
    return `      <div class="filters">${viewSeg()}${groups.length > 1 ? `<div class="field"><span>Nhóm</span><div class="seg">${groups.map((g) => `<button data-k="steam.list" data-v="${esc(boards.find((x) => (x.group || 'Chung') === g).key)}" class="${g === grp ? 'on' : ''}">${esc(g)}</button>`).join('')}</div></div>` : ''}
        ${sel('steam.list', boards.filter((x) => (x.group || 'Chung') === grp).map((x) => [x.key, x.name]), 'Bảng')}</div>
      <div class="filters">${sg ? sel('steam.ug', [['', 'Mọi thể loại'], ...D.tagDefs.genres.filter((g) => Object.values(sg).includes(g.key)).map((g) => [g.key, g.name])], 'Thể loại (chung mọi tab)') : ''}${sel('steam.tag', [['', 'Mọi tag'], ...Object.entries(tagCount).sort((a, b) => b[1] - a[1]).map(([t, n]) => [t, `${t} (${n})`])], 'Tag')}
        ${search('steam.q', 'Tên game, studio…')} ${chk('steam.fresh', `Chỉ game mới ra (${d.freshDays || 30} ngày)`)}</div>
      <p class="desc muted">${q ? `Tìm "${esc(T.q)}" trong cả ${boards.length} bảng (${Object.keys(d.games).length} game đang theo dõi): ${rows_.length} kết quả.` : `${esc(desc)} ${rows_.length}/${b.ids.length} game.`}
        ${q ? ` Không thấy game bạn cần? Web chỉ lưu game đang nằm trong ${boards.length} bảng trên: <a target="_blank" rel="noopener" href="https://store.steampowered.com/search/?term=${encodeURIComponent(T.q)}">tìm "${esc(T.q)}" trực tiếp trên Steam</a> hoặc <a target="_blank" rel="noopener" href="https://steamdb.info/search/?a=app&q=${encodeURIComponent(T.q)}">SteamDB</a>.` : ''}</p>
      ${!S.full ? (rows_.length ? steamCards(rows_, rows_.length) : '<div class="empty">Không có.</div>') : `<table><thead><tr><th class="num">#</th><th class="num">Đổi</th><th>Game</th><th>Tag</th><th class="num">Đánh giá</th><th>Phát hành</th><th class="num">Giá</th>${b.peak ? '<th class="num">Đỉnh người chơi</th>' : ''}<th></th></tr></thead><tbody>
      ${rows_.map((r) => { const g = r.g; const dd = r.prev ? r.prev - r.rank : null; return `<tr>
        <td class="num"><b>${r.rank}</b></td><td class="num">${r.prev === undefined ? '' : r.prev == null ? '<span class="pill nw">MỚI</span>' : dd > 0 ? `<span class="up">▲${dd}</span>` : dd < 0 ? `<span class="down">▼${-dd}</span>` : '–'}</td>
        <td><div class="tname"><img loading="lazy" src="${esc(g.img)}" style="width:110px;border-radius:5px" alt=""><div><a target="_blank" rel="noopener" href="https://store.steampowered.com/app/${r.id}/">${esc(g.name || r.id)}</a><div class="gd">${esc(g.dev || '')}${g.pub && g.pub !== g.dev ? ' · ' + esc(g.pub) : ''}</div></div></div></td>
        <td>${(g.tags || []).slice(0, 4).map((t) => `<span class="tag gray">${esc(t)}</span>`).join('')}</td>
        <td class="num ${!g.reviews ? '' : g.pct >= 80 ? 'up' : g.pct < 60 ? 'down' : ''}">${g.reviews ? `${g.pct}%<div class="gd">${fmt(g.reviews)} đánh giá</div>` : '–<div class="gd">chưa có đánh giá</div>'}</td>
        <td class="gd">${esc(g.rel || '')}</td><td class="num">${esc(g.price || '')}${g.discount ? ` <span class="up">-${g.discount}%</span>` : ''}</td>
        ${b.peak ? `<td class="num">${fmt(b.peak[r.id])}</td>` : ''}
        <td class="gd">${q && where[r.id] ? `${esc(where[r.id].join(', '))}<br>` : ''}${b.weeks ? `${b.weeks[r.id]} tuần trên bảng${b.prev?.[r.id] ? ` · tuần trước #${b.prev[r.id]}` : ''}<br>` : ''}${g.trailer ? `<a href="#" data-mp4="${esc(g.trailer)}">▶ Trailer</a> · ` : ''}<a target="_blank" rel="noopener" href="https://steamdb.info/app/${r.id}/">SteamDB</a> · <a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent((g.name || '') + ' gameplay')}">YouTube</a> · <a target="_blank" rel="noopener" href="https://search.bilibili.com/all?keyword=${encodeURIComponent(g.name || '')}">Bilibili</a></td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">Không có.</td></tr>'}
      </tbody></table>`}`;
  }

  DT.news = async (link) => {
    const d = await load('news.json'), g = (Array.isArray(d.aiDigest) ? d.aiDigest : []).find((x) => x.link === link), x = d.items.find((q) => q.link === link) || g; if (!x) return null;
    return { key: x.source, title: x.title, sub: `${x.source}, ${dmy(x.date)}`, acts: ext(link, 'Đọc bài gốc', 'primary'),
      body: `${g?.summary ? `<p class="lead">${esc(g.summary)}</p>` : ''}${g?.why ? `<h3>Vì sao nên đọc</h3><p>${esc(g.why)}</p>` : ''}${x.desc ? `<h3>Mở đầu bài viết</h3><p>${esc(x.desc)}</p>` : ''}${x.tags?.length ? `<div class="chips">${x.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
        ${x.games?.length ? `<h3>Game được nhắc tới</h3>${rows(x.games.map((q) => rowItem({ at: `data-app="${esc(q.key)}"`, img: D.apps[q.key]?.i, t: q.title, v: `#${q.rank}` })))}` : ''}` };
  };

  /* ================= Tab: Tin ngành ================= */
  async function vNews() {
    const data = await load('news.json');
    if (!data?.items?.length) return '<div class="empty">Chưa có tin.</div>';
    const N = S.news;
    const old = data.read == null; // dữ liệu trước khi có bộ chấm mức liên quan
    const count = {}; for (const x of data.items) for (const t of x.tags || []) count[t] = (count[t] || 0) + 1;
    const tags = Object.keys(count).sort((a, b) => count[b] - count[a]);
    if (N.tag && !count[N.tag]) N.tag = '';
    const srcs = [...new Set(data.items.map((x) => x.source))]; if (N.src && !srcs.includes(N.src)) N.src = '';
    const q = N.q.trim().toLowerCase();
    const list = data.items.filter((x) => (!N.tag || (x.tags || []).includes(N.tag)) && (!N.src || x.source === N.src)
      && (!q || (x.title + ' ' + (x.desc || '')).toLowerCase().includes(q)) && daysAgo(x.date, data.updated) <= N.days);
    const L = lim('news', 20);
    const ago = (d) => { const n = daysAgo(d, D.meta.latest || data.updated); return n <= 0 ? 'hôm nay' : n === 1 ? 'hôm qua' : `${n} ngày trước`; };
    const dg = Array.isArray(data.aiDigest) ? data.aiDigest : [];
    const TAG_HUE = [214, 32, 150, 304, 72, 8, 194, 262];
    const lead = N.tag || N.src || q ? [] : dg.length ? dg : list.slice(0, 5);
    const shown = new Set(lead.map((x) => x.link)), rest = list.filter((x) => !shown.has(x.link));
    return `${old ? '<div class="note">Bộ lọc tin mới chạy từ lần cập nhật dữ liệu tiếp theo. Danh sách bên dưới vẫn là tin cũ chưa lọc.</div>' : ''}
      ${lead.length ? `<section class="section">${tiles(lead.map((x, i) => tile({ hue: TAG_HUE[i % TAG_HUE.length], size: i < 2 ? 'wide read' : 'mid read', label: x.source, title: x.title, line: x.summary || '', at: `data-dt="news|${esc(x.link)}"` })))}</section>` : ''}
      <section class="section"><h2>Các tin khác</h2>
      ${fbar([search('news.q', 'Từ khoá…'), seg('news.days', [[7, '7 ngày'], [14, '14 ngày'], [30, '30 ngày'], [60, '60 ngày']], 'Trong'), sel('news.tag', [['', `Mọi chủ đề (${data.items.length})`], ...tags.map((t) => [t, `${t} (${count[t]})`])], 'Chủ đề')], [sel('news.src', [['', 'Tất cả nguồn'], ...srcs.map((x) => [x, x])], 'Nguồn')], N.src ? 1 : 0)}
      <p class="desc">${old ? `${list.length} tin` : `Giữ ${data.items.length} trên ${data.read} tin đã đọc, bỏ những tin không liên quan`}. Cập nhật ${dmy(data.updated)}.</p>
      ${rest.length ? rows(rest.slice(0, L).map((x) => rowItem({ at: `data-dt="news|${esc(x.link)}"`, t: x.title, s: `${x.source}, ${ago(x.date)}` }))) : '<div class="empty">Không có tin nào khớp bộ lọc.</div>'}
      ${moreBtn('news', rest.length, L)}</section>`;
  }

  /* ================= Tiện ích dùng chung cho các tab mới ================= */
  const MECH_CACHE = {};
  async function reportLatest() { const ix = await load('reports/index.json'); return ix?.dates?.[0] ? load(`reports/${ix.dates[0]}.json`) : null; }
  async function aiMechs() { return (await load('ai-mechanics.json')) || {}; }
  function mechMatch(m, key, title, aim) {
    if (D.tags?.[key]) return (D.tags[key].m || []).includes(m.key); // cùng cách xếp với báo cáo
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
    return `<button class="btn" data-watch="${esc(k)}">${on ? 'Bỏ theo dõi game' : 'Theo dõi game'}</button>${issue && on && !repoOn ? `<a class="btn" target="_blank" rel="noopener" href="${issue}" title="Lưu vào repo để nhận cảnh báo Telegram/email">Nhận cảnh báo</a>` : ''}`;
  }
  const compareBtn = (k) => `<button class="btn" data-cmp="${esc(k)}">${(S.compare || []).includes(k) ? 'Bỏ so sánh' : 'So sánh'}</button>`;
  const lineSmall = (vals, dates, { invert = false, h = 140 } = {}) => lineChart([{ name: '', vals }], dates, { h, invert });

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
    renderSettings(); $('#modal').hidden = false;
  }
  function renderSettings() {
    const mechs = (D.cache['reports/latest.json']?.mechanics || []).slice().sort((a, b) => a.name.localeCompare(b.name));
    const ok = mechs.filter((m) => m.feasibility >= PF.minFeasibility && m.build <= PF.maxBuild && !PF.hides.includes(m.key));
    const chips = (f, hint) => `<div class="chips" style="margin:4px 0 10px"><span class="lbl">${hint}</span>${mechs.map((m) => `<button class="chip ${PF[f].includes(m.key) ? 'on' : ''}" data-pfchip="${f}:${esc(m.key)}" title="Khả thi ${m.feasibility} · độ khó ${m.build}/5">${esc(m.name)}</button>`).join('')}</div>`;
    const segP = (f, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${PF[f] === v ? 'on' : ''}" data-pfset="${f}" data-pfv='${JSON.stringify(v)}'>${esc(l)}</button>`).join('')}</div>`;
    const local = hasLocalProf();
    $('#modal-body').innerHTML = `<header class="dh" style="--h:262" data-cool><div><h2>Hồ sơ của bạn</h2></div></header><div class="db">
      <p class="gd" style="margin:0 0 12px">Hồ sơ quyết định game nào được coi là "đúng hồ sơ" ở mọi trang, bản tin sáng chọn game và cơ chế nào, và AI viết concept cho ai.${local ? ' <b class="nw">Trình duyệt này đang dùng hồ sơ riêng chưa lưu vào repo.</b>' : ''}</p>
      <label class="field"><span>Mô tả về bạn (AI đọc đoạn này)</span><textarea rows="3" data-pftext="description">${esc(PF.description)}</textarea></label>
      <div class="field"><span>Cơ chế đang ghim (luôn có mục riêng trong bản tin, concept 1 xoay quanh nó)</span></div>${chips('pins', '')}
      <div class="field"><span>Cơ chế thích (được ưu tiên khi chọn game nên chơi thử)</span></div>${chips('likes', '')}
      <div class="field"><span>Cơ chế không muốn làm (loại khỏi "đúng hồ sơ")</span></div>${chips('hides', '')}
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
        <button class="btn primary" data-act="pf-save-repo">Lưu vào repo (áp dụng cho bản tin, Telegram, AI)</button>
        <button class="btn" data-act="pf-save-local">Chỉ áp dụng trên trình duyệt này</button>
        ${local ? '<button class="btn" data-act="pf-reset">Bỏ hồ sơ riêng, dùng theo repo</button>' : ''}</div>
      <p class="gd" style="margin-top:8px">"Lưu vào repo" mở một issue GitHub đã điền sẵn: bạn chỉ cần bấm <b>Submit new issue</b>. Workflow sẽ ghi vào <code>config/profile.json</code> và tự đóng issue; bản tin dùng hồ sơ mới từ lần crawl tiếp theo. Web áp dụng ngay trên trình duyệt này.</p></div>`;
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
  /* ================= Trang chủ ================= */
  const KIND = { chart: 'Lên hạng', new: 'Game mới', mech: 'Cơ chế', pub: 'Nhà phát hành', cn: 'Trung Quốc' };
  const LANE = { green: 'Còn cửa', yellow: 'Nóng nhưng đông', red: 'Nên tránh' };
  const laneTag = (k) => (LANE[k] ? `<span class="lane-tag ${k}">${LANE[k]}</span>` : '');
  const gameLink = (x) => (x.key ? (D.apps[x.key] ? `data-app="${esc(x.key)}"` : `data-ng="${esc(x.key)}"`) : x.mechKey ? `data-mech="${esc(x.mechKey)}"` : '');
  // Hướng của tuần (crawler/insight.js): đọc mô tả, ảnh và đánh giá của 3 game rồi mới đề xuất
  function directionCard(d, week) {
    const c = d.concept, e = d.experiment;
    const notes = [c && `Core: ${c.core}\nMeta: ${c.meta}\nKhác biệt: ${c.different}`, d.gap && `Khoảng trống: ${d.gap}`, d.against && `Lý do không nên làm: ${d.against}`, e && `Thử: ${e.build}\nĐo: ${e.measure}\nDừng khi: ${e.stop}`].filter(Boolean).join('\n');
    const ref = (g) => { const R = g.read || {}; return `<article class="ref">
      <div class="ref-h" ${gameLink(g)}>${icon(g.icon)}<div><div class="gt">${esc(g.title)}</div><div class="gd">${esc(g.dev || '')}${g.storeName ? `, ${esc(g.storeName)}` : ''}</div></div></div>
      ${g.shots?.length ? `<div class="shots">${g.shots.slice(0, 4).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(u)}" alt="Ảnh store của ${esc(g.title)}"></a>`).join('')}</div>` : ''}
      <p class="gd">${esc(g.note || '')}${g.rating?.count ? `. ${g.rating.count} đánh giá gần đây, trung bình ${String(g.rating.avg).replace('.', ',')}★` : ''}</p>
      ${R.core ? `<dl>${[['Core loop', R.core], ['Meta', R.meta], ['Kiếm tiền', R.money], ['Điểm khác', R.different], ['Người chơi chê', R.complaint]].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : g.excerpt ? `<p class="gd clamp3">${esc(g.excerpt)}</p>` : ''}
      ${!R.core && g.topics?.length ? `<p class="gd">Bị chê nhiều nhất: ${g.topics.map((t) => `${esc(t.name.toLowerCase())} (${t.pct}%)`).join(', ')}</p>` : ''}
      ${R.quote ? `<blockquote>${esc(R.quote)}</blockquote>` : ''}
      ${g.url ? `<a class="gd" href="${esc(g.url)}" target="_blank" rel="noopener">Mở trên store</a>` : ''}</article>`; };
    const row = (k, v) => (v ? `<div><b>${k}</b><p>${esc(v)}</p></div>` : '');
    return `<article class="direction"><div class="row">${laneTag(d.lane)}<button class="btn" data-mech="${esc(d.mech)}">Chi tiết cơ chế</button></div>
      <ul class="facts">${(d.facts || []).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <div class="refs">${d.refs.map(ref).join('')}</div>
      ${d.gap || d.common || c ? `<div class="verdict">${row('Điểm chung', d.common)}${row('Khoảng trống', d.gap)}${row('Lý do không nên làm', d.against)}</div>
      ${c ? `<div class="concept"><h3>Hướng thử: ${esc(c.name)}</h3><dl><dt>Core loop</dt><dd>${esc(c.core)}</dd><dt>Meta loop</dt><dd>${esc(c.meta)}</dd><dt>Khác biệt</dt><dd>${esc(c.different)}</dd>${e ? `<dt>Làm bản thử</dt><dd>${esc(e.build)}</dd><dt>Đo</dt><dd>${esc(e.measure)}</dd><dt>Dừng khi</dt><dd>${esc(e.stop)}</dd>` : ''}</dl>
        <div class="row no-print" style="margin-top:10px"><button class="btn" data-idea="${esc(JSON.stringify({ title: c.name, core: c.core, meta: c.meta, notes, source: `Hướng tuần ${week}` }))}">Lưu vào sổ ý tưởng</button></div></div>` : ''}`
      : `<p class="gd">Phần phân tích chưa có${d.aiError ? ' vì AI đang quá tải' : ''}. Hệ thống sẽ thử lại ở lần cập nhật sau; số liệu và ảnh ở trên là dữ liệu thật từ store.</p>`}
      ${d.ai ? `<p class="gd">AI phân tích từ mô tả, ${d.ai.images || 0} ảnh store và đánh giá của các game trên. Nên chơi thử để kiểm lại.</p>` : ''}</article>`;
  }
  function scoreBlock(sc) {
    if (!sc) return '';
    const seg3 = (h, t) => { if (!h?.n) return `<div class="card"><h3>${t}</h3><p class="gd">Chưa có gợi ý nào đủ ngày để chấm.</p></div>`; const p = (n) => Math.round((100 * n) / h.n); return `<div class="card"><h3>${t}</h3>
      <div class="stack" role="img" aria-label="${h.up} tăng tiếp, ${h.slow} chậm lại, ${h.down} đuối">${[['up', h.up], ['slow', h.slow], ['down', h.down]].filter(([, n]) => n).map(([k, n]) => `<i class="${k}" style="flex:${n}"></i>`).join('')}</div>
      <div class="legend"><span><i class="dot" style="background:var(--s3)"></i>${h.up} tăng tiếp</span><span><i class="dot" style="background:var(--s4)"></i>${h.slow} chậm lại</span><span><i class="dot" style="background:var(--s2)"></i>${h.down} đuối</span></div>
      <p>${p(h.up)}% tăng tiếp${h.base != null ? `, mức chung của game mới là ${h.base}%. ${p(h.up) >= h.base + 10 ? 'Gợi ý đang tốt hơn chọn ngẫu nhiên.' : p(h.up) <= h.base - 10 ? 'Gợi ý đang kém hơn chọn ngẫu nhiên.' : 'Gợi ý chưa tốt hơn chọn ngẫu nhiên.'}` : '.'}</p></div>`; };
    const V = { up: ['up', 'tăng tiếp'], slow: ['warn', 'chậm lại'], down: ['down', 'đuối'] };
    const cell = (v, x) => (V[v] ? `<td><span class="${V[v][0]}">${V[v][1]}</span>${x != null ? ` <span class="gd">×${String(x).replace('.', ',')}</span>` : ''}</td>` : '<td class="gd">chưa đủ dữ liệu</td>');
    const done = (sc.items || []).filter((x) => x.v7 || x.v14);
    return `<section class="block"><div class="dash2">${seg3(sc.h7, 'Sau 7 ngày')}${seg3(sc.h14, 'Sau 14 ngày')}</div>
      ${done.length ? `<details class="fold"><summary>Xem từng game đã gợi ý (${done.length})</summary><div class="tscroll"><table><thead><tr><th>Ngày</th><th>Game</th><th>Sau 7 ngày</th><th>Sau 14 ngày</th></tr></thead><tbody>${done.map((x) => `<tr><td data-v="${esc(x.date)}">${dmy(x.date)}</td><td><a href="#" ${gameLink(x)}>${esc(x.title)}</a></td>${cell(x.v7, x.r7)}${cell(x.v14, x.r14)}</tr>`).join('')}</tbody></table></div></details>` : ''}
      <p class="gd">So tốc độ tăng của game sau khi được gợi ý với tốc độ lúc gợi ý. Chỉ tính game có đủ số liệu cùng một nước.</p></section>`;
  }
  const soft = (s) => String(s ?? '').replace(/ · /g, ', ');
  const cap = (s) => { const t = soft(s); return t.charAt(0).toUpperCase() + t.slice(1); };
  const firstSentence = (s) => soft(s).split(/;|\. |, tuần trước/)[0].replace(/\.$/, '').replace(/ \([^)]*\)/g, '');
  const pageUrl = (x) => (x.url ? `data-url="${esc(x.url)}"` : '');
  // Game bứt phá mạnh nhất: tăng nhiều lần nhất về hạng trong khoảng 2 tuần, hiện đang top 20
  function breakout(h) {
    const n = h.dates.length - 1; if (n < 2) return null;
    const from = Math.max(0, n - 13); let best = null;
    for (const ck of orderedCharts(h)) {
      if (!ck.endsWith('.free') || !hasDay(h, ck, from)) continue;
      for (const [k, arr] of Object.entries(h.charts[ck])) {
        const now = arr[n], a = D.apps[k]; if (!now || now > 20 || !a || a.ng || !isFit(k)) continue;
        const w = arr.slice(from, n + 1), prev = w.find(Boolean);
        if (!w[0] && w.filter(Boolean).length < 4) continue; // mới vào vài ngày: chưa đủ để vẽ đường
        const s = Math.log(prev / now); if (prev - now >= 10 && (!best || s > best.s)) best = { s, k, ck, a, now, prev, w, dates: h.dates.slice(from, n + 1) };
      }
    }
    return best;
  }
  function rankLine(w, dates) {
    const v = w.map((x, i) => [i, x]).filter(([, x]) => x); const hi = Math.log(Math.max(...v.map(([, x]) => x))), lo = Math.log(Math.min(...v.map(([, x]) => x)));
    const X = (i) => 6 + (i / (w.length - 1)) * 388, Y = (r) => 14 + ((Math.log(r) - lo) / (hi - lo || 1)) * 84;
    const a = v[0], b = v.at(-1);
    return `<svg class="rankline" viewBox="0 0 400 132" role="img" aria-label="Hạng từ ${a[1]} lên ${b[1]}"><polyline points="${v.map(([i, r]) => `${X(i).toFixed(1)},${Y(r).toFixed(1)}`).join(' ')}"/><circle cx="${X(b[0])}" cy="${Y(b[1])}" r="7"/><text x="${X(a[0])}" y="128">${dm(dates[a[0]])}</text><text x="394" y="128" text-anchor="end">${dm(dates[b[0]])}</text></svg>`;
  }
  DT.daily = async (k) => {
    const B = (await load(`reports/${S.rep.day || D.cache['reports/index.json'].dates[0]}.json`))?.brief; const g = B?.daily.find((x) => x.key === k); if (!g) return null;
    const P = played();
    return { key: g.key, img: g.icon, title: g.title, sub: [g.dev, g.storeName, g.genre?.split(' /')[0]].filter(Boolean).join(', '),
      acts: `${ext(g.url, 'Mở trên store', 'primary')}<button class="btn" ${gameLink(g)}>Số liệu của game</button>
        <button class="btn" data-idea="${esc(JSON.stringify({ title: `Ghi chú: ${g.title}`, notes: `${g.label} – ${g.reason}\nCâu hỏi: ${g.focus}\n\nGhi chú của bạn: `, source: 'Chơi thử ' + B.date }))}">Ghi chú</button>
        <label class="chk"><input type="checkbox" data-played="${esc(g.key)}" ${P[g.key] ? 'checked' : ''}> Đã chơi</label>`,
      body: `<h3>Vì sao chọn game này</h3><p>${esc(cap(g.reason))}.</p>${g.pain ? `<p class="down">${esc(cap(g.pain))}</p>` : ''}${g.about ? `<h3>Game nói gì về mình</h3><p>${esc(g.about)}</p>` : ''}
        <h3>Khi chơi, để ý</h3>${g.look?.length ? `<ul class="summary">${g.look.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>` : `<p>${esc(g.focus)}</p>`}` };
  };
  const curReport = () => load(`reports/${S.rep.day || D.cache['reports/index.json'].dates[0]}.json`);
  DT.dir = async (i) => { const r = await curReport(); const d = r?.focus?.directions?.[+i]; return d && { key: d.mech, hue: LANE_HUE[d.lane] ?? 262, title: d.name, sub: d.hook, body: directionCard(d, r.focus.week) }; };
  DT.score = async () => ({ title: 'Gợi ý trước đây có đúng không', hue: 262, body: scoreBlock((await curReport())?.scorecard) });
  DT.brief = async () => { const r = await curReport(); return { title: 'Bản tin kiểu cũ', sub: dmy(r?.date), hue: 48, body: briefCard(r?.brief) }; };
  const mechTile = (m, lane, size = 'small') => tile({ hue: LANE_HUE[lane] ?? 262, size, title: m.name.split(/ [(/]/)[0], line: m.newGames ? `${m.hotNewGames}/${m.newGames} game mới tăng mạnh, ${m.cloneDevs} studio` : `${m.top100} game trong top 100`, icons: iconsOf((m.topGames || []).map((g) => g.key)), at: `data-mech="${esc(m.key)}"` });
  const laneOf = (r, m) => (m.lane !== undefined ? m.lane : ['green', 'yellow', 'red'].find((k) => r.brief?.lanes?.[k]?.some((x) => x.key === m.key)) || null);

  async function vHome() {
    const ix = await load('reports/index.json');
    if (!ix?.dates?.length) return '<div class="note">Chưa có báo cáo. Báo cáo được tạo sau mỗi lần cập nhật dữ liệu.</div>';
    const day = S.rep.day && ix.dates.includes(S.rep.day) ? S.rep.day : ix.dates[0];
    const latest = day === ix.dates[0];
    const r = await load(`reports/${day}.json`);
    if (!r) return '<div class="empty">Không tải được báo cáo.</div>';
    const [h, news, health] = [await hist(S.cc), await load('news.json'), await load('health.json')];
    await load('config-watchlist.json');
    const B = r.brief, P = played(), out = [];
    const bad = (health?.items || []).filter((x) => ['error', 'partial'].includes(srcState(x)));
    const cname = ccName(S.cc);

    // hàng đầu: bứt phá, game chơi thử đầu tiên, bảng Puzzle
    const b = latest ? breakout(h) : null;
    if (b) { const [st, cat] = b.ck.split('.'); const cn = D.meta.categories.find((c) => c.key === cat)?.name || cat;
      out.push(tile({ key: b.k, img: b.a.i, size: 'xl', label: 'Bứt phá trong 2 tuần', title: `${shortName(b.a.t)} từ #${b.prev} lên #${b.now} bảng ${cn} ${cname}`, body: rankLine(b.w, b.dates), at: `data-app="${esc(b.k)}"` })); }
    const play = (g, size) => tile({ key: g.key, img: g.icon, size, label: P[g.key] ? 'Đã chơi' : g.slot === 'cross' ? 'Chơi thử, game lai' : g.slot === 'leader' ? 'Chơi thử, game dẫn đầu' : 'Chơi thử hôm nay', title: shortName(g.title), line: cap(String(g.reason).split(' · ')[0]), at: `data-dt="daily|${esc(g.key)}"`, done: P[g.key] });
    const daily = B?.daily || [];
    if (daily[0]) out.push(play(daily[0], 'tall'));
    if (latest && h.dates.length) {
      const ck = ['gplay.puzzle.free', 'ios.puzzle.free', 'gplay.all.free'].find((c) => h.charts[c]); const { i, j } = idx(h, 1);
      const top = ck ? entries(h, ck, i, j).filter((e) => e.now).sort((x, y) => x.now - y.now).slice(0, 7) : [];
      out.push(listTile(`Puzzle ${cname}`, top.map((e) => rowItem({ at: `data-app="${esc(e.k)}"`, n: e.now, img: D.apps[e.k]?.i, t: shortName(D.apps[e.k]?.t), v: move(e.delta, e.isNew) })), { at: `data-url="#/chart"` }));
    }
    daily.slice(1).forEach((g) => out.push(play(g, 'mid')));

    // thay đổi trong ngày
    const seen = new Set([b?.k, ...daily.map((g) => g.key)]);
    for (const c of (r.changes || []).filter((x) => !x.key || !seen.has(x.key))) {
      const ic = c.key && (iconsOf([c.key])[0] || c.icon), m = c.mechKey && r.mechanics.find((x) => x.key === c.mechKey);
      out.push(tile({ key: c.id, img: ic, size: 'mid', label: KIND[c.kind] || 'Khác', title: shortName(c.title), line: firstSentence(c.text), at: gameLink(c) || pageUrl(c), hue: m ? LANE_HUE[laneOf(r, m)] ?? 262 : undefined, icons: m && iconsOf((m.topGames || []).map((g) => g.key)) }));
    }
    if (r.changes && !r.changes.length) out.push(tile({ plain: true, size: 'mid', title: 'Hôm nay không có thay đổi đáng kể' }));

    // hướng của tuần, chấm điểm gợi ý
    (r.focus?.directions || []).forEach((d, i) => out.push(tile({ hue: LANE_HUE[d.lane] ?? 262, size: 'wide side', label: `Hướng tuần này, ${(LANE[d.lane] || 'chưa xếp loại').toLowerCase()}`, title: d.concept ? d.concept.name : d.name, line: cap(d.gap || d.hook), icons: d.refs.map((g) => g.icon).filter(Boolean), at: `data-dt="dir|${i}"` })));
    const s7 = r.scorecard?.h7;
    if (s7?.n) out.push(tile({ hue: 262, size: 'mid', label: 'Gợi ý trước đây có đúng không', title: `${s7.up} trên ${s7.n} game còn tăng tiếp sau 7 ngày`, line: s7.base != null ? `Chọn ngẫu nhiên thì khoảng ${s7.base}% tăng tiếp` : '', at: 'data-dt="score|"' }));
    if (!r.changes && B) out.push(tile({ hue: 48, size: 'mid', title: 'Bản tin kiểu cũ', line: latest ? 'Báo cáo kiểu mới có từ lần cập nhật sau' : 'Ngày này chưa có báo cáo kiểu mới', at: 'data-dt="brief|"' }));

    // cơ chế, tin, theo dõi
    const green = (r.mechanics || []).filter((m) => laneOf(r, m) === 'green').slice(0, 4);
    const picks = latest ? (Array.isArray(news?.aiDigest) && news.aiDigest.length ? news.aiDigest : news?.items || []).slice(0, 4) : [];
    const wr = []; if (latest) for (const k of watchKeys().slice(0, 7)) { const a = await appOrNg(k), x = bestRanks(h, k); wr.push(rowItem({ at: a.ng && !D.apps[k] ? `data-ng="${esc(k)}"` : `data-app="${esc(k)}"`, img: a.i, t: shortName(a.t), v: x.now ? `#${x.now}` : '–' })); }
    return `<div class="daybar">${sel('rep.day', [['', `Mới nhất (${dmy(ix.dates[0])})`], ...ix.dates.slice(1).map((d) => [d, dmy(d)])], '')}<span>Dữ liệu ngày ${dmy(r.chartDate || r.date)}. <a href="#/health">${bad.length ? `${bad.length} nguồn lỗi hoặc lấy thiếu` : 'Các nguồn đang bật đều chạy tốt'}</a></span></div>
      ${tiles(out)}
      ${green.length ? `<section class="section"><h2>Cơ chế còn cửa <a href="#/mechs">Tất cả cơ chế</a></h2>${tiles(green.map((m) => mechTile(m, 'green')))}</section>` : ''}
      ${picks.length || wr.length ? `<section class="section">${tiles([picks.length ? listTile('Tin chọn lọc', picks.map((x) => rowItem({ at: pageUrl({ url: x.link }), t: x.title, s: x.why || x.source })), { size: wr.length ? 'half' : 'full', at: 'data-url="#/news"' }) : '', wr.length ? listTile('Đang theo dõi', wr, { size: picks.length ? 'half' : 'full', at: 'data-url="#/watch"' }) : ''])}</section>` : ''}`;
  }

  /* ===== 3 game chơi thử mỗi ngày (crawler/brief.js → dailyPlay) ===== */
  function played() { try { return JSON.parse(localStorage.getItem('ct-played') || '{}'); } catch { return S._played || {}; } }
  function setPlayed(k, v) { const p = played(); if (v) p[k] = new Date().toISOString().slice(0, 10); else delete p[k]; S._played = p; try { localStorage.setItem('ct-played', JSON.stringify(p)); } catch { /* chỉ trong phiên */ } }
  document.addEventListener('change', (e) => { const c = e.target.closest('[data-played]'); if (c) { setPlayed(c.dataset.played, c.checked); render(); } });

  /* ================= Thị trường theo thể loại + ma trận thể loại × cơ chế ================= */
  function genreTables(r) {
    const pct = (v) => (v == null ? '–' : `${String(v).replace('.', ',')}%`);
    const gAct = (g, m = '') => `data-gm="${esc(g)}|${esc(m)}"`;
    const genres = r.genres;
    const cols = (r.genres || []).filter((g) => !['other', 'casino', 'sport'].includes(g.key)).map((g) => g.key);
    const mechs = [...new Set(r.matrix.map((c) => c.mech))];
    const cellOf = {}; for (const c of r.matrix) cellOf[`${c.mech}|${c.genre}`] = c;
    const maxC = Math.max(1, ...r.matrix.map((c) => c.charted));
    const mechRows = mechs.map((m) => ({ m, name: r.matrix.find((c) => c.mech === m).mechName, tot: r.matrix.filter((c) => c.mech === m).reduce((a, c) => a + c.charted + c.hot * 3, 0) })).sort((a, b) => b.tot - a.tot);
    return `<div class="section"><div class="tscroll"><table><thead><tr><th>Thể loại</th><th class="num">Top 100</th><th style="width:16%"></th><th class="num">±7 ngày</th><th class="num">Game mới tăng mạnh</th><th class="num">Studio</th><th class="num">Mỹ</th><th class="num">Trung Quốc</th><th>Tín hiệu</th></tr></thead><tbody>
        ${genres.map((g) => `<tr class="click" ${gAct(g.key)}><td><b>${esc(g.name)}</b></td><td class="num">${g.top100}</td><td><div class="bar" style="width:${Math.round((100 * g.top100) / Math.max(1, ...genres.map((x) => x.top100)))}%"></div></td><td class="num ${g.delta7 > 0 ? 'up' : g.delta7 < 0 ? 'down' : ''}">${g.delta7 == null ? '–' : (g.delta7 > 0 ? '+' : '') + g.delta7}</td>
          <td class="num" data-v="${g.hotRatio ?? ''}">${g.hotRatio != null ? `<b>${g.hotRatio}%</b> ` : ''}<span class="gd">${g.hot}/${g.newGames}</span></td><td class="num">${g.studios}</td><td class="num">${pct(g.usShare)}</td><td class="num ${g.cnShare - g.usShare >= 5 ? 'nw' : ''}">${pct(g.cnShare)}</td>
          <td>${g.flags.map((f) => `<span class="tag ${f === 'TQ đi trước' ? 'warn' : ''}">${esc(f)}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table></div></div>
      <details class="section fold" open><summary>Ma trận thể loại × cơ chế</summary>
        <p class="desc">Mỗi ô: số game trong bảng xếp hạng có cơ chế (dòng) thuộc/lai với thể loại (cột). <span class="tag nw">🔥n</span> = n game mới tăng mạnh. Ô viền đứt = hướng lai (khác họ thể loại). Bấm ô để lọc bảng xếp hạng.</p>
        <div style="overflow:auto"><table data-nosort class="matrix"><thead><tr><th>Cơ chế \ Thể loại</th>${cols.map((g) => `<th class="num" style="writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap">${esc(genreName(g).split(' /')[0])}</th>`).join('')}</tr></thead><tbody>
        ${mechRows.map(({ m, name }) => `<tr><td style="white-space:nowrap">${esc(name)}</td>${cols.map((g) => { const c = cellOf[`${m}|${g}`]; if (!c) return '<td></td>'; const a = Math.min(0.85, 0.12 + (c.charted / maxC) * 0.9);
          return `<td class="num click" ${gAct(g, m)} title="${esc(`${c.mechName} × ${c.genreName}: ${c.charted} game trong bảng (${c.top100} top 100), ${c.newGames} game mới (${c.hot} tăng mạnh), ${c.studios} studio`)}" style="background:color-mix(in srgb, var(--accent) ${Math.round(a * 100)}%, transparent);${c.cross ? 'outline:1px dashed var(--muted);outline-offset:-3px;' : ''}">${c.charted || ''}${c.hot ? ` <span class="nw">🔥${c.hot}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}
        </tbody></table></div></details>`;
  }
  async function vGenres() {
    const r = await reportLatest();
    if (!r?.genres) return '<div class="note">Chưa có dữ liệu thể loại. Phần này có từ lần crawl tiếp theo.</div>';
    await load('newgames.json');
    const genres = r.genres.filter((g) => g.key !== 'other').sort((a, b) => b.top100 - a.top100);
    const heat = (g) => (g.hotRatio == null ? null : g.hotRatio >= 30 ? 'green' : g.hotRatio >= 18 ? 'yellow' : 'red');
    const head = `<div class="fbar">${viewSeg()}</div>`;
    if (S.full) return head + genreTables(r);
    const sizes = ['xl', 'tall', 'tall'];
    return `${head}<section class="section"><p class="desc">Xanh: nhiều game mới đang tăng mạnh. Vàng: mức trung bình. Đỏ: ít game mới lên nổi. Thẻ lớn là thể loại chiếm nhiều chỗ nhất trong top 100.</p>
        ${tiles(genres.map((g, i) => tile({ hue: LANE_HUE[heat(g)] ?? 262, size: sizes[i] || 'small', big: g.hotRatio != null ? `${g.hotRatio}%` : '–', title: g.name.split(' /')[0], line: `game mới tăng mạnh${g.flags.includes('TQ đi trước') ? ', Trung Quốc đi trước' : ''}`, icons: i < 3 ? iconsOf(genreGames(r, g.key)) : null, at: `data-dt="genre|${esc(g.key)}"` })))}</section>
      <section class="section"><h2>Đông hay vắng</h2><p class="desc">Càng lên cao càng nhiều game mới tăng mạnh, càng sang phải càng đông studio.</p>
        <article class="tile plain full">${bubble(genres.filter((g) => g.newGames >= 5).map((g) => ({ label: g.name.split(' /')[0], name: g.name, x: g.studios, y: g.hotRatio, r: g.top100, attrs: `data-dt="genre|${esc(g.key)}"`, tip: [[`${g.hotRatio ?? '–'}%`, 'game mới tăng mạnh'], [g.studios, 'studio trong 60 ngày'], [g.top100, 'game trong top 100']] })), { lanes: false })}</article></section>
      <section class="section"><h2>Hướng lai đáng chú ý</h2><p class="desc">Cơ chế puzzle đem sang thể loại khác, ưu tiên chỗ còn ít studio làm.</p>
        ${tiles((r.crossovers || []).map((c, i) => tile({ key: c.label, size: 'mid', title: `${c.mechName.split(' /')[0].split(' (')[0]} ghép ${c.genreName.split(' /')[0]}`, line: `${c.hot}/${c.newGames} game mới tăng mạnh, ${c.studios} studio`, icons: iconsOf(c.examples.map((e) => e.key)), at: `data-dt="cross|${i}"` })))}</section>`;
  }
  const genreGames = (r, g) => { const s = new Set(); for (const c of r.matrix.filter((x) => x.genre === g).sort((a, b) => b.top100 - a.top100)) for (const e of c.examples || []) s.add(e.key); if (s.size < 4) for (const [k, t] of Object.entries(D.tags || {})) { if (s.size >= 5) break; if (t.g === g && D.apps[k]) s.add(k); } return [...s].slice(0, 5); };
  DT.genre = async (k) => {
    const r = await reportLatest(), g = r.genres.find((x) => x.key === k); if (!g) return null;
    const pct = (v) => (v == null ? '–' : `${String(v).replace('.', ',')}%`);
    const ms = r.matrix.filter((c) => c.genre === k).sort((a, b) => b.charted - a.charted).slice(0, 8);
    return { key: k, hue: LANE_HUE[g.hotRatio >= 30 ? 'green' : g.hotRatio >= 18 ? 'yellow' : 'red'], title: g.name, sub: g.flags.join(', '), acts: `<button class="btn primary" data-gm="${esc(k)}|">Xem game trong bảng xếp hạng</button><button class="btn" data-gm="${esc(k)}|" data-go="newgames">Game mới cùng thể loại</button>`,
      body: `${kv([['Game mới tăng mạnh', `${g.hot}/${g.newGames}`], ['Game trong top 100', g.top100], ['So với 7 ngày trước', g.delta7 == null ? '–' : move(g.delta7) || '0'], ['Studio trong 60 ngày', g.studios], ['Thị phần Mỹ', pct(g.usShare)], ['Thị phần Trung Quốc', pct(g.cnShare)], ['Quảng cáo đang chạy', fmt(g.ads)], ['Game lai', g.hybrid]])}
        ${ms.length ? `<h3>Cơ chế hay gặp</h3>${rows(ms.map((c) => rowItem({ at: `data-gm="${esc(k)}|${esc(c.mech)}"`, t: c.mechName, s: `${c.hot}/${c.newGames} game mới tăng mạnh, ${c.studios} studio`, v: `${c.charted} game` })))}` : ''}` };
  };
  DT.cross = async (i) => {
    const c = (await reportLatest()).crossovers[+i];
    return c && { key: c.label, title: c.label, sub: c.reason, acts: `<button class="btn primary" data-gm="${esc(c.genre)}|${esc(c.mech)}">Xem game trong bảng xếp hạng</button><button class="btn" data-mech="${esc(c.mech)}">Chi tiết cơ chế</button>`,
      body: `${kv([['Game mới tăng mạnh', `${c.hot}/${c.newGames}`], ['Game trong bảng', c.charted], ['Trong top 100', c.top100], ['Studio', c.studios]])}<h3>Game tiêu biểu</h3>${rows(c.examples.map((e) => rowItem({ at: e.ng ? `data-ng="${esc(e.key)}"` : `data-app="${esc(e.key)}"`, img: iconsOf([e.key])[0] || '', t: e.title, s: e.fit ? '' : 'Khó làm một mình' })))}` };
  };

  /* ================= Chi tiết cơ chế ================= */
  // Danh sách cơ chế: bong bóng (đông hay vắng, có tăng không) + bảng số liệu
  function mechCards(r) {
    const pins = new Set(S.rep.pins || []);
    const ranked = (prof().on ? personalRank(r.mechanics) : r.mechanics.map((m) => ({ ...m, pScore: m.score }))).sort((a, b) => pins.has(b.key) - pins.has(a.key) || b.pScore - a.pScore);
    const pc = (m) => (m.newGames ? Math.round((100 * m.hotNewGames) / m.newGames) : null);
    const sec = (lane, t, p, big) => { const l = ranked.filter((m) => laneOf(r, m) === lane); return l.length ? `<section class="section"><h2>${t}</h2><p class="desc">${p}</p>${tiles(l.map((m, i) => mechTile(m, lane, big && i < 2 ? 'wide' : 'small')))}</section>` : ''; };
    return `<div class="fbar">${viewSeg()}<button class="btn" data-act="settings">Sửa hồ sơ</button></div>
      ${sec('green', 'Còn cửa', 'Game mới vẫn lên được và chưa quá đông studio.', true)}${sec('yellow', 'Nóng nhưng đông', 'Vẫn tăng tốt nhưng nhiều người cùng làm, cần điểm khác biệt rõ.')}${sec('red', 'Nên tránh', 'Quá đông hoặc ít game mới lên nổi.')}${sec(null, 'Chưa xếp loại', 'Hoặc còn quá ít game mới, hoặc đang nóng nhưng đã có hãng lớn, nên cần xem kỹ từng game.')}
      <section class="section"><h2>Đông hay vắng</h2><p class="desc">Góc trên bên trái đáng xem nhất: nhiều game mới tăng mạnh mà còn ít studio làm.</p><article class="tile plain full">${bubble(ranked.filter((m) => m.newGames >= 5).map((m) => ({ label: m.name.split(/ [(/]/)[0], name: m.name, x: m.cloneDevs, y: pc(m), r: m.top100, lane: laneOf(r, m), attrs: `data-mech="${esc(m.key)}"`, tip: [[`${pc(m)}%`, `game mới tăng mạnh (${m.hotNewGames}/${m.newGames})`], [m.cloneDevs, 'studio trong 60 ngày'], [m.top100, 'game trong top 100'], [LANE[laneOf(r, m)] || 'Chưa xếp loại', '']] })))}</article></section>`;
  }
  function mechList(r, mh) {
    const lane = (m) => (m.lane !== undefined ? m.lane : ['green', 'yellow', 'red'].find((k) => r.brief?.lanes?.[k]?.some((x) => x.key === m.key)) || null);
    const pins = new Set(S.rep.pins || []);
    const ranked = prof().on ? personalRank(r.mechanics) : r.mechanics.map((m) => ({ ...m, pScore: m.score, pFeas: m.feasibility }));
    const by = { score: (m) => m.pScore, opp: (m) => m.opportunity, feas: (m) => m.pFeas, growth: (m) => m.parts.growth, newg: (m) => m.parts.newGames }[S.rep.sort] || ((m) => m.pScore);
    const list = ranked.sort((a, b) => pins.has(b.key) - pins.has(a.key) || by(b) - by(a));
    const pc = (m) => (m.newGames ? Math.round((100 * m.hotNewGames) / m.newGames) : null);
    const n = Math.min(21, mh?.dates?.length || 0);
    return `<section class="section"><h2>Tất cả cơ chế</h2>
        ${fbar([viewSeg(), seg('rep.sort', [['score', 'Điểm đề xuất'], ['opp', 'Cơ hội'], ['feas', 'Dễ làm'], ['growth', 'Đang lên'], ['newg', 'Game mới']], 'Sắp xếp'), seg('prof.on', [[true, 'Theo hồ sơ của bạn'], [false, 'Mặc định']], 'Cách tính'), '<button class="btn" data-act="settings">Sửa hồ sơ</button>'])}
        <div class="tscroll"><table><thead><tr><th></th><th>Cơ chế</th><th>Tín hiệu</th><th class="num">Điểm đề xuất</th><th class="num">Cơ hội</th><th class="num">Dễ làm</th><th class="num">Top 100</th><th class="num">±7 ngày</th><th>${n} ngày</th><th class="num">Game mới tăng mạnh</th><th class="num">Studio</th></tr></thead><tbody>
        ${list.map((m) => `<tr class="click ${pins.has(m.key) ? 'pinned' : ''}" data-mech="${esc(m.key)}"><td><button class="pin ${pins.has(m.key) ? 'on' : ''}" data-pin="${esc(m.key)}" aria-label="Ghim ${esc(m.name)}" title="Ghim lên đầu">📌</button></td>
          <td><b>${esc(m.name)}</b></td><td>${laneTag(lane(m))}</td><td class="num"><b>${m.pScore}</b></td><td class="num">${m.opportunity}</td><td class="num">${m.pFeas}</td><td class="num">${m.top100}</td>
          <td class="num ${m.top100Delta > 0 ? 'up' : m.top100Delta < 0 ? 'down' : ''}">${m.top100Delta == null ? '–' : (m.top100Delta > 0 ? '+' : '') + m.top100Delta}</td><td>${spark((mh?.series?.[m.key]?.top100 || []).slice(-n), { invert: false, w: 90 })}</td>
          <td class="num" data-v="${pc(m) ?? -1}">${m.newGames ? `<b>${pc(m)}%</b> <span class="gd">${m.hotNewGames}/${m.newGames}</span>` : '–'}</td><td class="num">${m.cloneDevs}</td></tr>`).join('')}</tbody></table></div>
        <p class="gd">Điểm đề xuất = 65% cơ hội thị trường + 35% mức dễ làm khi làm một mình. Mức dễ làm là ước lượng, chỉnh được trong hồ sơ.</p></section>`;
  }
  async function vMechs() {
    const r = await reportLatest();
    if (!r) return '<div class="note">Chưa có báo cáo.</div>';
    const mh = await load('reports/mechanics-history.json');
    const aim = await aiMechs();
    const ng = await load('newgames.json');
    const ads = await load('ads.json');
    const pl = await load('playables.json');
    if (!r.mechanics.some((m) => m.key === S.mech)) return S.full ? mechList(r, mh) : mechCards(r);
    const m = r.mechanics.find((x) => x.key === S.mech);
    const s = mh?.series?.[m.key] || {};
    const dates = mh?.dates || [r.date];
    const newG = (ng?.items || []).filter((x) => mechMatch(m, x.key, x.title, aim)).sort((a, b) => b.momentum - a.momentum).slice(0, 12);
    const adG = (ads?.items || []).filter((x) => mechMatch(m, `${x.store}:${x.appId}`, x.gameName, aim)).slice(0, 8);
    const plG = (pl?.items || []).filter((x) => (x.mech || []).includes(m.key)).slice(0, 8);
    const pf = personalFeas(m), ln = laneOf(r, m), risks = risksOf(m);
    const chartCard = (t, v) => `<article class="tile plain half"><h3>${t}</h3>${dates.length > 1 ? lineSmall((v || []).map((q) => q || 0), dates, { h: 190 }) : '<p>Cần ít nhất 2 ngày dữ liệu.</p>'}</article>`;
    return `<div class="fbar"><button class="btn" data-k="mech" data-v="">Tất cả cơ chế</button>${sel('mech', r.mechanics.map((x) => [x.key, x.name]), '')}</div>
      <article class="tile lead-t" style="--h:${LANE_HUE[ln] ?? 262}"><div class="lb">${esc(LANE[ln] || 'Chưa xếp loại')}</div><h3>${esc(m.name)}</h3><p>${esc(m.hook)}</p><div class="ics">${iconsOf(m.topGames.map((g) => g.key)).slice(0, 6).map((q) => icon(q)).join('')}</div>
        <div class="row no-print">${watchMechBtn(m.key)}<button class="btn" data-idea="${esc(JSON.stringify({ title: m.name, core: m.hook, meta: m.twists[0] || '', notes: whyOf(m).join('; '), source: 'Cơ chế ' + r.date }))}">Lưu vào sổ ý tưởng</button></div></article>
      ${kv([['Game mới tăng mạnh', `${m.hotNewGames}/${m.newGames}`], ['Studio trong 60 ngày', m.cloneDevs], ['Game trong top 100', m.top100], ['Game trong các bảng', m.inCharts], ['Top 150 Trung Quốc', m.china], ['Quảng cáo đang chạy', m.activeAds], ['Cơ hội, thang 100', m.opportunity], ['Dễ làm theo hồ sơ, thang 100', pf]])}
      <section class="section">${tiles([`<article class="tile plain half"><h3>Hướng biến tấu</h3><ul class="summary">${m.twists.map((q) => `<li>${esc(q)}</li>`).join('')}</ul></article>`, `<article class="tile plain half"><h3>${risks.length ? 'Rủi ro' : 'Khi làm một mình'}</h3><ul class="summary">${risks.map((q) => `<li>${esc(q)}</li>`).join('')}<li>Độ khó ${m.build}/5, art ${m.art}/3${m.threeD ? ', thường làm 3D' : ''}</li><li>Kiếm tiền: ${esc(m.monet)}</li></ul></article>`, chartCard('Số game trong top 100', s.top100), chartCard('Điểm cơ hội', s.opportunity)])}</section>
      <section class="section">${tiles([listTile('Game dẫn đầu', m.topGames.slice(0, 8).map((g) => rowItem({ at: `data-app="${esc(g.key)}"`, img: D.apps[g.key]?.i, t: g.title, s: ccName(g.cc), v: `#${g.rank}` })), { size: 'half' }), listTile('Game mới', newG.slice(0, 8).map((x) => rowItem({ at: `data-ng="${esc(x.key)}"`, img: x.icon, t: x.title, s: `${x.age} ngày`, v: ngShort(x) })), { size: 'half' })])}</section>
      ${adG.length ? `<section class="section"><h2>Quảng cáo</h2><div class="shots-g">${adG.map(adCard).join('')}</div></section>` : ''}
      ${plG.length ? `<section class="section"><h2>Playable</h2><div class="shots-g">${plG.map((x) => shot({ key: x.name, img: x.thumb, alt: D.apps[x.chart?.key]?.i || x.icon, title: x.name, line: x.source, at: `data-playable="${esc(x.url)}"`, play: 'Chơi thử' })).join('')}</div></section>` : ''}`;
  }
  function watchMechBtn(k) { const pins = new Set(S.rep.pins || []); return `<button class="btn" data-pin="${esc(k)}">${pins.has(k) ? 'Bỏ ghim' : 'Ghim cơ chế'}</button>`; }

  /* ================= Theo dõi game ================= */
  async function vWatch() {
    await load('config-watchlist.json');
    const keys = watchKeys();
    if (!keys.length) return `<div class="note">Chưa theo dõi game nào. Mở một game bất kỳ rồi bấm <b>Theo dõi game</b>. Muốn nhận cảnh báo Telegram hoặc email khi game đổi hạng, bấm thêm <b>Nhận cảnh báo</b> để lưu vào repo.</div>`;
    const hs = await allHists(), list = [];
    for (const k of keys) {
      const a = await appOrNg(k);
      const per = D.meta.countries.map((c) => ({ c, b: hs[c.code] ? bestRanks(hs[c.code], k) : { now: 0 } })).filter((x) => x.b.now).sort((x, y) => x.b.now - y.b.now);
      list.push({ k, a, top: per[0], n: per.length });
    }
    return `<p class="desc">${keys.length} game, xếp theo hạng tốt nhất. Danh sách lưu trên trình duyệt này; game đã bật cảnh báo thì lưu trong repo.</p>
      ${tiles(list.sort((x, y) => (x.top?.b.now || 999) - (y.top?.b.now || 999)).map(({ k, a, top, n }) => { const d = top?.b.prev ? top.b.prev - top.b.now : 0; return tile({ key: k, img: a.i, size: 'mid', big: top ? `#${top.b.now}` : null, title: shortName(a.t), line: top ? `${top.c.name}${d > 0 ? `, lên ${d} bậc` : d < 0 ? `, xuống ${-d} bậc` : ''}` : 'Ngoài các bảng xếp hạng', at: `data-dt="watch|${esc(k)}"` }); }))}`;
  }
  DT.watch = async (k) => {
    const a = await appOrNg(k), hs = await allHists(), [ads, pl, news, rv] = [await load('ads.json'), await load('playables.json'), await load('news.json'), await load('reviews.json')];
    const per = D.meta.countries.map((c) => ({ c, b: hs[c.code] ? bestRanks(hs[c.code], k) : { now: 0, series: [] } })).filter((x) => x.b.series.some(Boolean));
    const id = k.slice(k.indexOf(':') + 1), n = Math.min(30, hs.us?.dates.length || 0);
    const myAds = (ads?.items || []).filter((x) => x.appId === id || (x.gameName || '').toLowerCase() === (a.t || '').toLowerCase());
    const myNews = (news?.items || []).filter((x) => (x.games || []).some((g) => g.key === k)).slice(0, 3), r = rv?.games?.[k], dl = estDl(D.apps[k] || {});
    return { key: k, img: a.i, title: a.t, sub: `${a.d || ''}, ${STORE_NAME[store(k)]}${(D.cache['config-watchlist.json'] || []).some((w) => w.key === k) ? ', có cảnh báo hằng ngày' : ''}`,
      acts: `<button class="btn primary" ${D.apps[k] ? `data-app="${esc(k)}"` : `data-ng="${esc(k)}"`}>Số liệu đầy đủ</button>${compareBtn(k)}${watchBtn(k, a.t)}`,
      body: `${kv([['Ước lượng lượt tải mỗi ngày', dl ? fmt(dl) : '–'], ['Quảng cáo đang chạy', myAds.filter((x) => x.active).length], ['Playable', (pl?.items || []).filter((x) => x.chart?.key === k).length], ['Điểm đánh giá mới', r ? `${r.avg}★` : '–']])}
        ${per.length ? `<h3>Hạng tốt nhất hôm nay</h3>${rows(per.map(({ c, b }) => rowItem({ t: c.name, v: `${b.now ? `#${b.now}` : 'ngoài bảng'} ${b.now && b.prev ? move(b.prev - b.now) : ''}` })))}<h3>${n} ngày gần nhất</h3>${lineChart(per.slice(0, 4).map((x) => ({ name: x.c.name, vals: x.b.series.slice(-n) })), hs.us.dates.slice(-n), { h: 220 })}` : '<p>Game chưa có trong bảng xếp hạng nào.</p>'}
        ${r?.ai?.summary ? `<h3>Người chơi nói gì</h3><p>${esc(r.ai.summary)}</p>` : ''}${myNews.length ? `<h3>Tin liên quan</h3>${rows(myNews.map((x) => rowItem({ at: `data-url="${esc(x.link)}"`, t: x.title, s: x.source })))}` : ''}` };
  };

  /* ================= So sánh game ================= */
  async function vCompare() {
    const keys = (S.compare || []).slice(0, 3);
    if (!keys.length) return '<div class="note">Chưa chọn game để so sánh. Mở một game và bấm <b>So sánh</b> (tối đa 3 game).</div>';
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
    return `${fbar([sel('cc', D.meta.countries.map((c) => [c.code, c.name]), 'Quốc gia')])}<p class="desc muted">Bấm ✕ để bỏ game khỏi so sánh.</p>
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
  const AD_PL = { TIKTOK: 'TikTok', FACEBOOK: 'Facebook', INSTAGRAM: 'Instagram', AUDIENCE_NETWORK: 'Audience Network', MESSENGER: 'Messenger', THREADS: 'Threads', GOOGLE: 'Google', APPSTORE_SEARCH_RESULTS: 'Kết quả tìm kiếm', APPSTORE_TODAY_TAB: 'Tab Today', APPSTORE_SEARCH_TAB: 'Tab tìm kiếm', APPSTORE_PRODUCT_PAGE: 'Trang sản phẩm' };
  const adCard = (x) => shot({ key: x.game, img: x.thumb, alt: D.apps[`${x.store}:${x.appId}`]?.i || x.icon, title: x.gameName, line: `Chạy ${x.days} ngày${x.variants > 1 ? `, ${x.variants} bản` : ''}${x.active ? '' : ', đã dừng'}`, imAt: x.video ? `data-play="${esc(x.video)}"` : '', play: x.video ? 'Xem video' : '', at: `data-dt="ad|${esc(x.id)}"` });
  DT.ad = async (id) => {
    const d = await load('ads.json'), x = d.items.find((q) => q.id === id); if (!x) return null;
    const k = `${x.store}:${x.appId}`;
    return { key: x.game, img: D.apps[k]?.i || x.icon, title: x.gameName, sub: `${d.sources[x.source] || x.source}, ${x.page || ''}`,
      acts: `${x.video ? `<button class="btn primary" data-play="${esc(x.video)}">Xem video</button>` : ''}${ext(x.libraryUrl, 'Mở thư viện quảng cáo')}<button class="btn" data-app="${esc(k)}">Số liệu của game</button><button class="btn" data-adgame="${esc(x.game)}">Mọi quảng cáo của game này</button>`,
      body: `<div class="adfull">${x.thumb ? `<img src="${esc(x.thumb)}" alt="">` : ''}<div>${x.title && x.title !== x.gameName ? `<h3>${esc(x.title)}</h3>` : ''}${x.body ? `<p>${esc(soft(x.body))}</p>` : ''}
        ${kv([['Số ngày chạy', x.days], ['Số bản nhân', x.variants], ['Hạng hiển thị', x.imprRank ? `#${x.imprRank} trên ${x.imprTotal}` : '–'], ['Điểm', x.score], ['Tình trạng', x.active ? 'Đang chạy' : 'Đã dừng'], ['Định dạng', esc(x.format || '–')], ['Bắt đầu', dmy(x.startDate)], ['Lần cuối thấy', x.active ? 'hôm nay' : dmy(x.endDate)]])}
        <p class="gd">Hiện ở: ${esc((x.platforms || []).map((p) => AD_PL[p] || p).join(', ') || 'không rõ')}.</p></div></div>` };
  };
  const topicName = (t) => t.name.charAt(0).toLowerCase() + t.name.slice(1);
  const lowPct = (g) => { const t = g.dist.reduce((a, b) => a + b, 0) || 1; return Math.round(((g.dist[0] + g.dist[1]) / t) * 100); };
  const topicBars = (list, good) => `<div class="bars${good ? ' good' : ''}">${list.map((t) => `<div><span>${esc(t.name)}</span><i style="width:${Math.max(2, Math.min(100, t.pct))}%"></i><b>${t.pct}%</b></div>`).join('')}</div>`;
  async function vReviews() {
    const d = await load('reviews.json');
    await load('reports/latest.json'); await load('newgames.json');
    if (!d || !Object.keys(d.games || {}).length) return '<div class="note">Chưa có dữ liệu đánh giá. Hệ thống đọc review của game đúng hồ sơ sau mỗi lần cập nhật.</div>';
    const scope = S.rvScope || 'fit';
    const hasFit = Object.values(d.games).some((g) => g.fit !== undefined);
    const list = Object.values(d.games).filter((g) => !hasFit || scope === 'all' || g.fit).sort((a, b) => (b.nLow || 0) - (a.nLow || 0) || b.updated.localeCompare(a.updated));
    const L = lim('rv', 24);
    const byTitle = {}; for (const [k, a] of Object.entries(D.apps)) byTitle[a.t] ??= a.i;
    return `${hasFit ? `<div class="fbar">${seg('rvScope', [['fit', 'Đúng hồ sơ'], ['all', 'Tất cả']], 'Phạm vi')}</div>` : ''}
      ${d.mechs?.length ? `<section class="section"><h2>Người chơi từng dòng game chê gì nhiều nhất</h2><p class="desc">Lời chê lặp lại ở nhiều game là chỗ game của bạn có thể làm khác.</p>
        ${tiles(d.mechs.map((m, i) => tile({ key: m.key, size: i < 2 ? 'wide' : 'small', big: m.topics[0] ? `${m.topics[0].pct}%` : '', title: m.name.split(/ [(/]/)[0], line: m.topics[0] ? `chê ${topicName(m.topics[0])}` : '', icons: i < 2 ? m.games.map((t) => byTitle[t]).filter(Boolean) : null, at: `data-dt="rm|${esc(m.key)}"` })))}</section>` : ''}
      <section class="section"><h2>Từng game</h2><p class="desc">${list.length} game. Số lớn là tỉ lệ đánh giá 1 đến 2 sao trong các đánh giá mới nhất.</p>
        ${list.length ? tiles(list.slice(0, L).map((g) => tile({ key: g.key, img: D.apps[g.key]?.i || iconsOf([g.key])[0], size: 'mid', big: `${lowPct(g)}%`, title: shortName(g.title), line: g.topics?.length ? `Chê ${topicName(g.topics[0])}` : 'Chưa rõ lý do chê', at: `data-dt="rv|${esc(g.key)}"` }))) : '<div class="empty">Chưa có game đúng hồ sơ nào được phân tích.</div>'}${moreBtn('rv', list.length, L)}</section>`;
  }
  const bullets = (t, arr, cls = '') => { const l = [].concat(arr || []).filter(Boolean); return l.length ? `<h3 class="${cls}">${t}</h3><ul class="summary">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; };
  DT.rm = async (k) => { const m = (await load('reviews.json')).mechs.find((x) => x.key === k); return m && { key: k, title: m.name, sub: `${m.games.length} game, ${m.nLow} đánh giá 1 đến 2 sao`, acts: `<button class="btn primary" data-mech="${esc(k)}">Chi tiết cơ chế</button>`, body: `<h3>Lý do chê</h3>${topicBars(m.topics)}${bullets('Nên làm khác', m.ideas)}<h3>Game đã đọc</h3><p>${esc(m.games.join(', '))}.</p>` }; };
  DT.rv = async (k) => {
    const g = (await load('reviews.json')).games[k]; if (!g) return null; const A = g.ai || {};
    const quote = (l) => (l || []).map((x) => `${x.s}★ ${x.t}`);
    return { key: k, img: D.apps[k]?.i || iconsOf([k])[0], title: g.title, sub: `${String(g.avg).replace('.', ',')}★ từ ${g.count} đánh giá mới, đọc ngày ${dmy(g.updated)}`, acts: `<button class="btn primary" data-app="${esc(k)}">Số liệu của game</button>`,
      body: `${A.summary ? `<p class="lead">${esc(A.summary)}</p>` : ''}${g.topics?.length ? `<h3>Lý do cho 1 đến 2 sao</h3>${topicBars(g.topics)}` : ''}${g.likes?.length ? `<h3>Được khen</h3>${topicBars(g.likes, true)}` : ''}
        ${bullets('Game của bạn nên làm khác', A.opportunities)}<div class="dash2"><div>${bullets('Thích', A.likes)}</div><div>${bullets('Chê', A.dislikes)}</div></div>${bullets('Người chơi muốn', A.requests)}
        <details class="fold"><summary>Trích đánh giá</summary>${bullets('Thấp', quote(g.low))}${bullets('Cao', quote(g.high))}</details>` };
  };


  /* ================= Sổ ý tưởng ================= */
  const IDEA_STATUS = [['idea', 'Ý tưởng'], ['proto', 'Đang prototype'], ['test', 'Đang test'], ['go', 'Làm tiếp'], ['drop', 'Bỏ']];
  function ideas() { try { return JSON.parse(localStorage.getItem('ct-ideas') || '[]'); } catch { return S._ideas || []; } }
  function saveIdeas(list) { S._ideas = list; try { localStorage.setItem('ct-ideas', JSON.stringify(list)); } catch { /* chỉ giữ trong phiên */ } }
  function addIdea(x) { const list = ideas(); list.unshift({ id: Date.now().toString(36), status: 'idea', created: new Date().toISOString().slice(0, 10), title: '', core: '', meta: '', notes: '', source: '', ...x }); saveIdeas(list); }
  const IDEA_HUE = { idea: 48, proto: 194, test: 262, go: 150, drop: 14 };
  async function vIdeas() {
    const list = ideas();
    const f = S.ideaFilter || '';
    const shown = list.filter((x) => !f || x.status === f);
    return `<div class="fbar">${seg('ideaFilter', [['', `Tất cả (${list.length})`], ...IDEA_STATUS.map(([k, n]) => [k, `${n} (${list.filter((x) => x.status === k).length})`])], 'Trạng thái')}
        <button class="btn primary" data-act="idea-new">Thêm ý tưởng</button><button class="btn" data-act="idea-export">Xuất file</button><label class="btn">Nhập file<input type="file" accept=".json" id="idea-import" hidden></label></div>
      <p class="desc">Lưu trên trình duyệt này. Thêm nhanh bằng nút "Lưu vào sổ ý tưởng" ở trang Báo cáo và Cơ chế. Nên xuất file định kỳ để sao lưu.</p>
      ${shown.length ? tiles(shown.map((x) => tile({ hue: IDEA_HUE[x.status] ?? 48, size: 'mid', label: IDEA_STATUS.find(([k]) => k === x.status)?.[1], title: x.title || 'Chưa đặt tên', line: x.core || x.notes, at: `data-dt="idea|${esc(x.id)}"` }))) : '<div class="empty">Chưa có ý tưởng.</div>'}`;
  }
  DT.idea = async (id) => {
    const x = ideas().find((q) => q.id === id); if (!x) return null;
    const area = (k, n, r) => `<label class="field"><span>${n}</span><textarea data-f="${k}" rows="${r}">${esc(x[k])}</textarea></label>`;
    return { title: x.title || 'Chưa đặt tên', sub: `${x.source ? `${x.source}, ` : ''}tạo ${dmy(x.created)}`, hue: IDEA_HUE[x.status] ?? 48,
      body: `<div class="idea" data-id="${esc(id)}"><div class="row"><label class="field" style="flex:1"><span>Tên ý tưởng</span><input type="text" data-f="title" value="${esc(x.title)}"></label><label class="field"><span>Trạng thái</span><select data-f="status">${IDEA_STATUS.map(([k, n]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
        ${area('core', 'Core loop', 3)}${area('meta', 'Meta loop', 3)}${area('notes', 'Ghi chú và kết quả test', 7)}<div class="row" style="margin-top:14px"><button class="btn primary" data-act="close">Xong</button><button class="btn" data-act="idea-del">Xoá ý tưởng này</button></div></div>` };
  };

  /* ================= Tình trạng nguồn ================= */
  async function vHealth() {
    const d = await load('health.json');
    if (!d) return '<div class="note">Chưa có dữ liệu tình trạng nguồn.</div>';
    const st = { error: [8, 'Đang lỗi'], blocked: [48, 'Cần bạn xử lý'], partial: [32, 'Lấy thiếu'] };
    const f = D.meta.features || {};
    const off = [['AI (Gemini hoặc Anthropic)', f.ai], ['Video YouTube', f.videos], ['Telegram', f.telegram], ['Email', f.email]].filter(([, on]) => !on).map(([n]) => n);
    const need = d.items.filter((x) => st[srcState(x)]).sort((a, b) => Object.keys(st).indexOf(srcState(a)) - Object.keys(st).indexOf(srcState(b)));
    const ok = d.items.filter((x) => srcState(x) === 'ok');
    const say = (x) => (srcState(x) === 'blocked' ? 'Hệ thống không tự sửa được' : x.failDays > 1 ? `Lỗi ${x.failDays} ngày liền` : srcState(x) === 'partial' ? 'Phần thiếu dùng số liệu lần trước' : 'Lần chạy gần nhất không lấy được');
    return `<p class="desc">Cập nhật ${dmy(d.updated)}.${off.length ? ` Chưa bật: ${esc(off.join(', '))} (cần khoá riêng, xem README).` : ''}</p>
      ${tiles([...need.map((x) => tile({ hue: st[srcState(x)][0], size: 'mid', label: st[srcState(x)][1], title: x.name, line: say(x), at: `data-dt="src|${esc(x.name)}"` })), tile({ hue: 150, size: 'mid', big: ok.length, title: 'nguồn chạy tốt', line: need.length ? '' : 'Không có nguồn nào lỗi' })])}
      <section class="section" style="margin-top:40px"><h2>Đang chạy tốt</h2>${rows(ok.map((x) => rowItem({ at: `data-dt="src|${esc(x.name)}"`, t: x.name, s: x.group, v: x.count != null ? fmt(x.count) : '' })))}</section>`;
  }
  DT.src = async (n) => {
    const x = (await load('health.json')).items.find((q) => q.name === n); if (!x) return null; const s = srcState(x);
    const a = x.action || (s === 'blocked' ? { text: 'Xác minh danh tính tài khoản Facebook tạo token', url: 'https://www.facebook.com/ID' } : null);
    return { title: x.name, sub: x.group, hue: { error: 8, blocked: 48, partial: 32, ok: 150 }[s], acts: a ? ext(a.url, a.text, 'primary') : '',
      body: `${kv([['Tình trạng', { error: 'Đang lỗi', blocked: 'Bị chặn', partial: 'Lấy thiếu', ok: 'Chạy tốt' }[s]], ['Số mục', x.count != null ? fmt(x.count) : '–'], ['Lần tốt gần nhất', dmy(x.lastOk)], ['Số ngày lỗi liền', x.failDays || 0]])}${s === 'blocked' ? '<p>Meta chỉ mở dữ liệu quảng cáo cho tài khoản đã xác minh danh tính. Nguồn này đang được ẩn khỏi trang Quảng cáo và tự bật lại khi dùng được.</p>' : ''}${x.error ? `<h3>Thông báo kỹ thuật</h3><p class="gd mono">${esc(x.error)}</p>` : ''}` };
  };

  /* ================= Theo dõi nhà phát hành ================= */
  function followBtn(st, devId, name) {
    if (!devId) return '';
    const pubs = D.cache['publishers.json']?.publishers || [];
    const on = pubs.some((p) => p.store === st && String(p.devId) === String(devId));
    if (!D.meta.repo) return `<span class="gd" title="Thêm vào config/publishers.json">${on ? '✓ Đang theo dõi NPH' : 'NPH: ' + esc(devId)}</span>`;
    const title = `[${on ? 'unfollow' : 'follow'}] ${st}:${devId}${on ? '' : ' | ' + (name || devId)}`;
    return `<a class="btn" target="_blank" rel="noopener" title="Mở issue trên GitHub; workflow sẽ tự cập nhật danh sách theo dõi" href="https://github.com/${esc(D.meta.repo)}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent('Tạo tự động từ Chart Tracker. Bấm "Submit new issue" để ' + (on ? 'bỏ theo dõi' : 'theo dõi') + ' nhà phát hành này.')}">${on ? 'Bỏ theo dõi nhà phát hành' : 'Theo dõi nhà phát hành'}</a>`;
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
    showModal(detail({ key: k, img: x.icon, title: x.title, sub: [x.dev || x.seed, STORE_NAME[st]].filter(Boolean).join(', '),
      acts: `${ext(url, 'Mở trên store', 'primary')}${ext(ytUrl(x.title + ' gameplay'), 'Xem gameplay')}${followBtn(st, x.devId, x.dev)}${watchBtn(k, x.title)}${compareBtn(k)}`,
      body: `${kv([['Ngày phát hành', dmy(x.rel || x.released)], [st === 'gplay' ? 'Lượt cài mỗi ngày' : 'Đánh giá mỗi ngày', fmt(st === 'gplay' ? x.installsPerDay : x.ratingsPerDay)], ['Tổng lượt cài', x.installs ? fmt(x.installs) + '+' : '–'], ['Số đánh giá', fmt(x.ratings)], [`Rating (${ccName(x.rc || 'us')})`, x.score ? x.score.toFixed(2) + '★' : '–'], ['Đà tăng, thang 100', x.momentum ?? '–']])}
        ${x.momentum != null ? `<p>Tăng nhanh hơn ${x.momentum}% game mới trên cùng store.${x.foundBy ? ` Tìm thấy qua từ khoá "${esc(x.foundBy)}".` : ''}</p>` : ''}<p class="gd">Game này chưa vào bảng xếp hạng nào nên chưa có biểu đồ hạng.</p>${rvBox(k)}` }));
    fillReviews(k);
  }
  function openPlayable(url, land) {
    showModal('<div class="db media">' + (`<div class="pl-frame-wrap"><div class="row" style="justify-content:center;margin-bottom:10px">
      <button class="btn" data-act="rotate">Xoay ngang/dọc</button><button class="btn" data-act="replay">Chơi lại</button><a class="btn" target="_blank" rel="noopener" href="${esc(url)}">Mở tab mới</a></div>
      <div class="phone ${land ? 'land' : ''}" id="phone"><iframe id="plframe" src="${esc(url)}" sandbox="allow-scripts allow-same-origin allow-popups" allow="autoplay; fullscreen"></iframe></div></div>`) + '</div>');
  }
  function openMedia(url) {
    const yt = url.match(/(?:v=|youtu\.be\/)([\w-]{11})/);
    showModal('<div class="db media">' + (yt ? `<div style="aspect-ratio:16/9"><iframe width="100%" height="100%" style="border:0;border-radius:10px" src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`
      : `<video src="${esc(url)}" controls autoplay style="width:100%;max-height:75vh;border-radius:10px;background:#000"></video>`) + '</div>');
  }

  // Review người chơi viết: tải riêng sau khi hộp chi tiết đã mở. Mỗi game một file, do crawler/playerreviews.js tạo.
  const RV = { d: null, f: 'new', n: 6 };
  const RV_TABS = [['new', 'Mới nhất', () => true], ['low', 'Chê', (x) => x.s <= 2], ['high', 'Khen', (x) => x.s >= 4]];
  const rvBox = (k) => `<section id="rvbox" data-rvkey="${esc(k)}"><h3>Người chơi viết gì</h3><p class="gd">Đang tải review…</p></section>`;
  function rvList() {
    const { d, f, n, steam } = RV, l = d.list.filter(RV_TABS.find((x) => x[0] === f)[2]).slice(0, 12);
    const mark = (x) => (steam ? `<b class="${x.s > 2 ? 'up' : 'down'}">${x.s > 2 ? 'Khen' : 'Chê'}</b>` : `<b class="st" aria-label="${x.s} sao">${'★'.repeat(x.s)}<i>${'★'.repeat(5 - x.s)}</i></b>`);
    return `<div class="seg">${RV_TABS.map(([k, name]) => `<button data-rvf="${k}" class="${k === f ? 'on' : ''}" aria-pressed="${k === f}">${name}</button>`).join('')}</div>
      ${l.length ? `<div class="rvs">${l.slice(0, n).map((x) => `<article><div class="gd">${mark(x)}<span>${dmy(x.d)}</span>${x.h ? `<span>đã chơi ${String(x.h).replace('.', ',')} giờ</span>` : ''}<a target="_blank" rel="noopener" href="https://translate.google.com/?sl=auto&tl=vi&op=translate&text=${encodeURIComponent(x.t)}">Dịch</a></div><p>${esc(x.t)}</p></article>`).join('')}</div>` : `<p>Không có review ${f === 'low' ? 'chê' : 'khen'} trong các review mới nhất.</p>`}
      ${l.length > n ? `<button class="btn" data-rvf="more">Xem thêm ${l.length - n} review</button>` : ''}`;
  }
  async function fillReviews(k) {
    const steam = k.startsWith('steam:');
    const [file, sum] = await Promise.all([load(`rv/${k.replace(':', '-')}.json`), steam ? null : load('reviews.json')]);
    const box = $('#rvbox'); if (box?.dataset.rvkey !== k) return; // đã đóng hoặc mở game khác
    const old = sum?.games?.[k];
    // chưa có file riêng thì dùng vài trích dẫn của phần phân tích ở trang Đánh giá
    const d = file || (old && { ...old, list: [...(old.low || []), ...(old.high || [])].map((x) => (x.t.length >= 260 ? { ...x, t: x.t + '…' } : x)).sort((a, b) => String(b.d || '').localeCompare(String(a.d || ''))) });
    const head = '<h3>Người chơi viết gì</h3>';
    if (!d) { box.innerHTML = `${head}<p class="gd">Chưa lấy review của game này. Mỗi sáng hệ thống lấy thêm một phần, ưu tiên game trong bảng của Mỹ và game mới tăng mạnh.</p>`; return; }
    if (!d.count) { box.innerHTML = `${head}<p class="gd">Chưa có ai viết review bằng lời, kiểm tra ngày ${dmy(d.updated)}.</p>`; return; }
    Object.assign(RV, { d, f: 'new', n: 6, steam });
    const pc = (n) => Math.round((n / d.count) * 100), low = d.dist[0] + d.dist[1], high = d.dist[3] + d.dist[4];
    box.innerHTML = `${head}<p class="gd">${steam ? `${pc(high)}% khen` : `Trung bình ${String(d.avg).replace('.', ',')}★, ${pc(low)}% cho 1 đến 2 sao`}, tính trên ${d.count} review có lời mới nhất${d.cc ? ` ở ${esc(ccName(d.cc))}` : ''}. Lấy ngày ${dmy(d.updated)}.</p>
      ${old?.ai?.summary ? `<p class="lead">${esc(old.ai.summary)}</p>` : ''}
      ${d.topics?.length || d.likes?.length ? `<div class="dash2"><div>${d.topics?.length ? `<h4>Người chê nhắc tới</h4>${topicBars(d.topics)}` : ''}</div><div>${d.likes?.length ? `<h4>Người khen nhắc tới</h4>${topicBars(d.likes, true)}` : ''}</div></div>` : ''}
      <div id="rvlist">${rvList()}</div>`;
  }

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
      .sort((a, b) => (h.charts[a][k].at(-1) || 999) - (h.charts[b][k].at(-1) || 999))
      .map((ck) => ({ name: chartLabel(ck), vals: (() => { const v = h.charts[ck][k].slice(w0); while (v.length < W) v.push(0); return v; })() }));
    const mom = momentum(a);
    const g = genreCtx(h)(k);
    const st = a.st || [];
    const statSeries = st.length > 1 ? `<h3>Số đánh giá theo ngày</h3>${lineChart([{ name: 'Đánh giá', vals: st.map((s) => s[2] || 0) }], st.map((s) => s[0]), { h: 160, invert: false })}` : '';
    const nowR = series.map((x) => x.vals.at(-1)).filter(Boolean), top = nowR.length ? Math.min(...nowR) : 0;
    const best = Math.min(...series.flatMap((x) => x.vals.filter(Boolean)));
    showModal(detail({ key: k, img: a.i, title: a.t || k, sub: [a.d, STORE_NAME[store(k)], g && window.GENRE_NAME[g]].filter(Boolean).join(', '),
      acts: `${ext(storeUrl(k, ratingCc(a)), 'Mở trên store', 'primary')}${ext(ytUrl((a.t || '') + ' gameplay'), 'Xem gameplay')}${watchBtn(k, a.t)}${compareBtn(k)}${followBtn(store(k), a.di, a.d)}`,
      body: `${kv([[`Hạng hôm nay, ${ccName(S.cc)}`, top ? `#${top}` : 'ngoài bảng'], best < 999 && [`Hạng cao nhất ${W} ngày qua, ${ccName(S.cc)}`, `#${best}`], ['Ước lượng lượt tải mỗi ngày', estDl(a) ? fmt(estDl(a)) : '–'], [`Rating (${ccName(ratingCc(a))})`, a.sc ? a.sc.toFixed(2) + '★' : '–'], [`Tổng lượt cài${a.inst && a.upd ? `, ${dmy(a.upd)}` : ''}`, a.inst ? fmt(a.inst) : '–'], ['Số đánh giá', fmt(a.rv)], ['Đánh giá mới mỗi ngày', mom != null ? '+' + fmt(mom) : '–'], ['Ngày phát hành', dmy(a.rel)], ['Thấy lần đầu trong bảng', dmy(a.first)]])}
      <h3>Hạng ${W} ngày gần nhất, ${esc(ccName(S.cc))}</h3>
      ${series.length ? lineChart(series, h.dates.slice(w0)) + (series.length > 4 ? `<p class="gd">Đang vẽ 4 bảng có hạng tốt nhất. Các bảng khác: ${series.slice(4).map((x) => `${esc(soft(x.name))} ${x.vals.at(-1) ? '#' + x.vals.at(-1) : '(đã rời bảng)'}`).join('; ')}.</p>` : '') : '<p>Không xuất hiện trong bảng nào của nước này.</p>'}
      ${myAds.length ? `<h3>Quảng cáo đã thu thập (${myAds.length})</h3><div class="shots-g sm">${myAds.slice(0, 6).map(adCard).join('')}</div>${myAds.length > 6 ? `<button class="btn" style="margin-top:12px" data-adgame="${esc(myAds[0].game)}">Xem tất cả quảng cáo</button>` : ''}` : ''}
      ${statSeries}
      ${rvBox(k)}
      <details class="fold"><summary>Tra thêm ở trang khác</summary><div class="row">${ext(`https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(a.t || '')}&search_type=keyword_unordered`, 'Meta Ads')}${ext('https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en?period=30&region=US', 'TikTok Top Ads')}${ext('https://library.tiktok.com/ads', 'TikTok Ad Library')}${ext(adv, 'Google Ads')}${ext('https://adrepository.apple.com/', 'Apple Ads')}${ext(`https://app.sensortower.com/overview/${encodeURIComponent(k.slice(k.indexOf(':') + 1))}?country=US`, 'Sensor Tower')}${ext('https://appgrowing.net/', 'AppGrowing')}</div></details>` }));
    fillReviews(k);
  }
  function openVideo(id) {
    showModal('<div class="db media">' + (`<div style="aspect-ratio:16/9"><iframe width="100%" height="100%" style="border:0;border-radius:10px" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`) + '</div>');
  }

  /* ================= Render & sự kiện ================= */
  const VIEWS = { genres: vGenres, home: vHome, mechs: vMechs, watch: vWatch, compare: vCompare, reviews: vReviews, ideas: vIdeas, health: vHealth, overview: vOverview, chart: vChart, pubs: vPubs, newgames: vNewGames, ads: vAds, playable: vPlayable, china: vChina, steam: vSteam, news: vNews };
  let renderId = 0;
  async function render() {
    const id = ++renderId;
    renderTabs();
    const html = await VIEWS[S.tab]().catch((e) => { console.error(e); return `<div class="empty">Lỗi hiển thị: ${esc(e.message)}</div>`; });
    if (id === renderId) { $('#main').innerHTML = html; paintAll($('#main')); reapplySorts(); }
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
    const b = e.target.closest('[data-k][data-i], [data-k][data-v], [data-more], [data-app], [data-vid], [data-toggle], [data-act], [data-ng], [data-play], [data-playable], [data-mp4], [data-adgame], [data-pin], [data-watch], [data-cmp], [data-idea], [data-mech], [data-plike], [data-phide], [data-gm], [data-dt], [data-url], [data-rvf]');
    if (!b) { if (e.target.id === 'modal') closeModal(); return; }
    if (e.target.closest('a[href], label, input, select, textarea') && !e.target.closest('a[href="#"]') && b.matches('[role=button]')) return; // liên kết nằm trong thẻ
    if (b.dataset.act === 'close') { const idea = !!$('#modal-body .idea'); closeModal(); if (idea) render(); return; }
    if (b.dataset.rvf) { const f = b.dataset.rvf; if (f === 'more') RV.n = 12; else Object.assign(RV, { f, n: 6 }); $('#rvlist').innerHTML = rvList(); $(`#rvlist [data-rvf=${RV.f}]`).focus({ preventScroll: true }); return; }
    if (b.dataset.url) { if (b.dataset.url.startsWith('#')) location.hash = b.dataset.url; else window.open(b.dataset.url, '_blank', 'noopener'); return; }
    if (b.dataset.act === 'fopen') { S.fopen = !S.fopen; save(); render(); return; }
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
    if (b.dataset.idea) { e.preventDefault(); try { addIdea(JSON.parse(b.dataset.idea)); b.textContent = 'Đã lưu vào sổ ý tưởng'; } catch { /* bỏ qua */ } return; }
    if (b.dataset.mech) { e.preventDefault(); closeModal(); setP('mech', b.dataset.mech); if (S.tab === 'mechs') { render(); window.scrollTo(0, 0); } else location.hash = '#/mechs'; return; }
    if (b.dataset.plike || b.dataset.phide) { const f = b.dataset.plike ? 'likes' : 'hides'; const k = b.dataset.plike || b.dataset.phide; const p = prof(); const l = new Set(p[f]); l.has(k) ? l.delete(k) : l.add(k); setP('prof', { ...p, [f]: [...l] }); render(); return; }
    if (b.dataset.act === 'theme') { const order = ['auto', 'light', 'dark']; setP('theme', order[(order.indexOf(S.theme || 'auto') + 1) % 3]); applyTheme(); return; }
    if (b.dataset.act === 'idea-new') { addIdea({ title: 'Ý tưởng mới' }); render(); openDt(`idea|${ideas()[0].id}`); return; }
    if (b.dataset.act === 'idea-del') { const id = b.closest('.idea')?.dataset.id; if (id) { saveIdeas(ideas().filter((x) => x.id !== id)); closeModal(); render(); } return; }
    if (b.dataset.act === 'idea-export') { const blob = new Blob([JSON.stringify(ideas(), null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'chart-tracker-y-tuong.json'; a.click(); return; }
    if (b.dataset.adgame) { setP('ads.game', b.dataset.adgame); closeModal(); if (S.tab === 'ads') render(); else location.hash = '#/ads'; return; }
    if (b.dataset.play) { openMedia(b.dataset.play); return; }
    if (b.dataset.mp4) { e.preventDefault(); openMedia(b.dataset.mp4); return; }
    if (b.dataset.playable) { openPlayable(b.dataset.playable, b.dataset.land === '1'); return; }
    if (b.dataset.more) { more[b.dataset.more] = (more[b.dataset.more] || 0) + 60 + (lim(b.dataset.more, 0)); render(); return; }
    if (b.dataset.app) { e.preventDefault(); openApp(b.dataset.app); return; }
    if (b.dataset.dt) { openDt(b.dataset.dt); return; }
    if (b.dataset.vid) { openVideo(b.dataset.vid); return; }
    if (b.dataset.toggle) { const r = document.getElementById(b.dataset.toggle); if (r) r.hidden = !r.hidden; return; }
    if (b.dataset.i != null) { setP(b.dataset.k, OPTS[b.dataset.k][+b.dataset.i][0]); }
    else if (b.dataset.v != null) { setP(b.dataset.k, b.dataset.v); if (b.dataset.k === 'g1') setP('g2', ''); }
    if (b.dataset.gm) { closeModal(); const [g1, g2] = b.dataset.gm.split('|'); setP('g1', g1 || 'all'); setP('g2', g2 || ''); location.hash = '#/' + (b.dataset.go || 'chart'); return; }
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
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const idea = !!$('#modal-body .idea'); closeModal(); if (idea) render(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button]')) { e.preventDefault(); e.target.click(); } });
  window.addEventListener('hashchange', () => { const raw = location.hash.replace('#/', ''), tab = ALIAS[raw] || raw; if (VIEWS[tab]) { if (tab !== S.tab) closeModal(); S.tab = tab; save(); render(); window.scrollTo(0, 0); } });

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
    for (const a of Object.values(D.apps)) if (a.li) { BIG['data/' + a.li] = a.i; a.i = 'data/' + a.li; }
    const ngd = await load('newgames.json'); for (const x of ngd?.items || []) if (x.li) { BIG['data/' + x.li] = x.icon; x.icon = 'data/' + x.li; }
    const pbd = await load('publishers.json'); for (const x of pbd?.newApps || []) if (x.li) x.icon = 'data/' + x.li;
    const pld = await load('playables.json'); for (const x of pld?.items || []) if (!x.thumb && x.shot) x.thumb = 'data/' + x.shot;
    await load('config-watchlist.json'); await load('health.json');
    if (!D.meta.countries.some((c) => c.code === S.cc)) S.cc = D.meta.countries[0].code;
    S.rep.day = ''; // mỗi lần mở trang luôn hiện báo cáo mới nhất
    const raw = location.hash.replace('#/', ''), tab = ALIAS[raw] || raw;
    if (!VIEWS[S.tab]) S.tab = ALIAS[S.tab] || 'home';
    if (VIEWS[tab]) S.tab = tab; else location.replace('#/' + S.tab);
    renderStatus();
    render();
  })().catch(bootError);
})();
