/* Biểu đồ dùng chung: đường (rê chuột / phím ← → xem số từng ngày), bong bóng, và đường nhỏ trong bảng.
   Mỗi hàm trả về chuỗi HTML; hydrate() vẽ theo đúng chiều rộng thật nên chữ không bị co nhỏ. */
(() => {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => (Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : Math.abs(n) >= 1e4 ? (n / 1e3).toFixed(1).replace('.0', '') + 'K' : Number(n.toFixed(1)).toLocaleString('vi-VN'));
  const dm = (d) => d.slice(8, 10) + '/' + d.slice(5, 7);
  const COLOR = (i) => `var(--s${(i % 4) + 1})`;
  const REG = new Map(); let seq = 0;
  const reg = (o) => { const id = 'c' + ++seq; REG.set(id, o); if (REG.size > 400) REG.delete(REG.keys().next().value); return id; };

  function ticks(lo, hi, n = 4) {
    const span = hi - lo || 1; const raw = span / n; const mag = 10 ** Math.floor(Math.log10(raw));
    const step = Math.max([1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw), 1e-9);
    const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(6))); return out;
  }

  /* ---------- đường ---------- */
  function line(series, dates, { h = 260, invert = true } = {}) {
    const s = series.slice(0, 4); // tối đa 4 đường để còn phân biệt được
    if (!s.some((x) => x.vals.some(Boolean))) return '<div class="gd">Chưa có dữ liệu.</div>';
    const id = reg({ type: 'line', series: s, dates, h, invert });
    const legend = s.length > 1 ? `<div class="legend">${s.map((x, i) => `<span><i style="background:${COLOR(i)}"></i>${esc(x.name)}</span>`).join('')}</div>` : '';
    return `${legend}<div class="viz" data-viz="${id}" style="height:${h}px"></div>${h >= 160 ? `<details class="viz-table" data-viztable="${id}"><summary>Xem bảng số</summary></details>` : ''}`;
  }
  function drawLine(el, c) {
    const w = Math.max(200, el.clientWidth), h = c.h, n = c.dates.length;
    const all = c.series.flatMap((s) => s.vals.filter(Boolean));
    let lo = Math.min(...all), hi = Math.max(...all);
    const pad = Math.max((hi - lo) * 0.12, c.invert ? 3 : hi * 0.04, 0.5);
    lo = Math.max(c.invert ? 1 : 0, lo - pad); hi += pad;
    const tk = c.invert ? [...new Set([Math.round(lo), ...ticks(lo, hi, h < 150 ? 3 : 4)])].filter((v, i, a) => !i || Math.abs(v - a[0]) > (hi - lo) * 0.1) : ticks(lo, hi, h < 150 ? 3 : 4);
    if (!c.invert && tk.length < 2) tk.splice(0, 1, ...ticks(lo, hi, 5)); // luôn có ít nhất 2 mốc để đọc được độ lớn
    const lab = (v) => (c.invert ? '#' + Math.round(v) : num(v));
    const pl = 10 + Math.max(...tk.map((v) => lab(v).length)) * 7, pr = 12, pt = 10, pb = 22;
    const x = (i) => pl + (n > 1 ? i / (n - 1) : 0.5) * (w - pl - pr);
    const y = (v) => { const t = (v - lo) / (hi - lo || 1); return c.invert ? pt + t * (h - pt - pb) : h - pb - t * (h - pt - pb); };
    let g = tk.map((v) => `<line x1="${pl}" x2="${w - pr}" y1="${y(v)}" y2="${y(v)}" class="grid-l"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${lab(v)}</text>`).join('');
    const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((w - pl) / 70))));
    for (let i = n - 1; i >= 0; i -= step) g += `<text x="${Math.min(x(i), w - 18)}" y="${h - 5}" text-anchor="middle">${dm(c.dates[i])}</text>`;
    c.series.forEach((s, si) => {
      let d = '', prev = -2, last = null;
      s.vals.forEach((v, i) => { if (!v || i >= n) return; d += `${i === prev + 1 ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; prev = i; last = i; });
      g += `<path d="${d}" fill="none" stroke="${COLOR(si)}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (last != null) g += `<circle cx="${x(last)}" cy="${y(s.vals[last])}" r="4" fill="${COLOR(si)}" stroke="var(--card)" stroke-width="2"/>`;
    });
    el.innerHTML = `<svg width="${w}" height="${h}" role="img" tabindex="0" aria-label="Biểu đồ đường, dùng phím mũi tên để xem số từng ngày">${g}<g class="cross" visibility="hidden"><line y1="${pt}" y2="${h - pb}"/>${c.series.map((_, i) => `<circle r="4" fill="${COLOR(i)}" stroke="var(--card)" stroke-width="2"/>`).join('')}</g></svg>`;
    const svg = el.firstChild, cross = svg.querySelector('.cross'), dots = cross.querySelectorAll('circle');
    let cur = n - 1;
    const show = (i) => {
      cur = Math.max(0, Math.min(n - 1, i)); cross.setAttribute('visibility', 'visible');
      const l = cross.querySelector('line'); l.setAttribute('x1', x(cur)); l.setAttribute('x2', x(cur));
      const rows = c.series.map((s, si) => { const v = s.vals[cur]; dots[si].setAttribute('visibility', v ? 'visible' : 'hidden'); if (v) { dots[si].setAttribute('cx', x(cur)); dots[si].setAttribute('cy', y(v)); } return { v: v || null, name: s.name, color: COLOR(si) }; });
      const r = svg.getBoundingClientRect();
      tip(dm(c.dates[cur]) + '/' + c.dates[cur].slice(0, 4), rows.sort((a, b) => (a.v == null) - (b.v == null) || (c.invert ? a.v - b.v : b.v - a.v)).map((q) => ({ ...q, v: q.v == null ? (c.invert ? 'ngoài bảng' : 'chưa có số') : lab(q.v) })), r.left + x(cur), r.top + pt);
    };
    const hide = () => { cross.setAttribute('visibility', 'hidden'); untip(); };
    svg.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(); show(Math.round(((e.clientX - r.left - pl) / (w - pl - pr)) * (n - 1))); });
    svg.addEventListener('pointerleave', hide); svg.addEventListener('blur', hide); svg.addEventListener('focus', () => { if (svg.matches(':focus-visible')) show(cur); });
    svg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(cur + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  }
  function lineTable(c) {
    const t = document.createElement('div'); t.className = 'tscroll';
    t.innerHTML = `<table data-nosort><thead><tr><th>Ngày</th>${c.series.map((s) => `<th class="num">${esc(s.name || 'Giá trị')}</th>`).join('')}</tr></thead><tbody>${c.dates.map((d, i) => `<tr><td>${dm(d)}</td>${c.series.map((s) => `<td class="num">${s.vals[i] ? (c.invert ? '#' + s.vals[i] : num(s.vals[i])) : '–'}</td>`).join('')}</tr>`).reverse().join('')}</tbody></table>`;
    return t;
  }

  /* ---------- bong bóng: x = độ đông (log), y = % game mới tăng mạnh, cỡ = số game trong top 100 ---------- */
  const LANE = { green: ['var(--s3)', 'Còn cửa'], yellow: ['var(--s4)', 'Nóng nhưng đông'], red: ['var(--s2)', 'Nên tránh'], none: ['var(--muted)', 'Chưa xếp loại'] };
  function bubble(points, { h = 420, xName = 'Số studio ra game trong 60 ngày', yName = 'Game mới tăng mạnh', lanes = true } = {}) {
    const p = points.filter((q) => q.x > 0 && q.y != null);
    if (p.length < 2) return '<div class="gd">Chưa đủ dữ liệu để vẽ.</div>';
    const id = reg({ type: 'bubble', points: p, h, xName, yName, lanes });
    const used = lanes ? ['green', 'yellow', 'red', 'none'].filter((k) => p.some((q) => (q.lane || 'none') === k)) : [];
    return `<div class="legend">${used.map((k) => `<span><i class="dot" style="background:${LANE[k][0]}"></i>${LANE[k][1]}</span>`).join('')}<span>Cỡ bong bóng = số game trong top 100. Bấm để xem chi tiết.</span></div><div class="viz" data-viz="${id}" style="height:${h}px"></div>`;
  }
  function drawBubble(el, c) {
    const w = Math.max(280, el.clientWidth), h = c.h, pl = 46, pr = 16, pt = 18, pb = 40;
    const xs = c.points.map((p) => Math.log10(p.x)), x0 = Math.min(...xs) - 0.12, x1 = Math.max(...xs) + 0.12;
    const y1 = Math.min(100, Math.ceil((Math.max(30, ...c.points.map((p) => p.y)) + 6) / 10) * 10);
    const X = (v) => pl + ((Math.log10(v) - x0) / (x1 - x0)) * (w - pl - pr), Y = (v) => h - pb - (v / y1) * (h - pt - pb);
    const mr = w < 560 ? 20 : 30, mx = Math.max(...c.points.map((p) => p.r), 1), R = (v) => 5 + Math.sqrt(v / mx) * (mr - 5);
    let g = '';
    for (const t of ticks(0, y1, 5)) g += `<line x1="${pl}" x2="${w - pr}" y1="${Y(t)}" y2="${Y(t)}" class="grid-l"/><text x="${pl - 6}" y="${Y(t) + 4}" text-anchor="end">${t}%</text>`;
    for (const t of [3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]) if (Math.log10(t) > x0 && Math.log10(t) < x1) g += `<text x="${X(t)}" y="${h - pb + 16}" text-anchor="middle">${t}</text>`;
    g += `<line x1="${pl}" x2="${w - pr}" y1="${Y(25)}" y2="${Y(25)}" class="ref-l"/><text x="${pl + 4}" y="${Y(25) + 14}">mức chung 25%</text>`;
    g += `<text x="${pl}" y="${pt - 6}">↑ ${esc(c.yName)}</text><text x="${w - pr}" y="${h - 6}" text-anchor="end">${esc(c.xName)} →</text>`;
    const pts = [...c.points].sort((a, b) => b.r - a.r).map((p) => ({ ...p, cx: X(p.x), cy: Y(p.y), cr: R(p.r) }));
    const boxes = [[pl, Y(25) + 2, pl + 90, Y(25) + 18]];
    const lbls = pts.map((p) => {
      const tw = p.label.length * 6.6;
      for (const [lx, ly, a] of [[p.cx + p.cr + 4, p.cy + 4, 'start'], [p.cx - p.cr - 4, p.cy + 4, 'end'], [p.cx, p.cy - p.cr - 5, 'middle'], [p.cx, p.cy + p.cr + 13, 'middle']]) {
        const bx = a === 'start' ? lx : a === 'end' ? lx - tw : lx - tw / 2, b = [bx, ly - 11, bx + tw, ly + 3];
        if (b[0] < pl || b[2] > w - 2 || b[1] < pt || b[3] > h - pb) continue;
        const hit = (q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1];
        if (boxes.some(hit) || pts.some((q) => q !== p && hit([q.cx - q.cr, q.cy - q.cr, q.cx + q.cr, q.cy + q.cr]))) continue;
        boxes.push(b); return `<text class="lb" x="${lx}" y="${ly}" text-anchor="${a}">${esc(p.label)}</text>`;
      }
      return '';
    }).join('');
    g += pts.map((p, i) => `<g class="bub" data-b="${i}" ${p.attrs || ''} tabindex="0" role="button" aria-label="${esc(p.label)}"><circle cx="${p.cx}" cy="${p.cy}" r="${Math.max(12, p.cr)}" fill="transparent"/><circle class="m" cx="${p.cx}" cy="${p.cy}" r="${p.cr}" fill="${c.lanes ? LANE[p.lane || 'none'][0] : 'var(--s1)'}" fill-opacity=".72" stroke="var(--card)" stroke-width="2"/></g>`).join('') + lbls;
    el.innerHTML = `<svg width="${w}" height="${h}" role="group" aria-label="Biểu đồ bong bóng">${g}</svg>`;
    el.querySelectorAll('.bub').forEach((b) => {
      const p = pts[+b.dataset.b];
      const on = () => { const r = b.getBoundingClientRect(); tip(p.name || p.label, p.tip.map(([v, name]) => ({ v, name })), r.left + r.width / 2, r.top); };
      b.addEventListener('pointerenter', on); b.addEventListener('focus', on); b.addEventListener('pointerleave', untip); b.addEventListener('blur', untip);
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter') b.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    });
  }

  /* ---------- đường nhỏ trong bảng: mỗi dòng dùng thang riêng để thấy được biến động ---------- */
  function spark(vals, { w = 110, h = 28, invert = true } = {}) {
    const pts = vals.map((v, i) => [i, v]).filter(([, v]) => v);
    if (pts.length < 2) return '<span class="gd">mới vào</span>';
    const vs = pts.map((p) => p[1]); let lo = Math.min(...vs), hi = Math.max(...vs);
    const title = invert ? `Tốt nhất #${lo}, thấp nhất #${hi}` : `Từ ${num(lo)} đến ${num(hi)}`;
    const min = invert ? 10 : Math.max(2, hi * 0.1); // dao động rất nhỏ thì vẫn vẽ gần phẳng, không phóng đại
    if (hi - lo < min) { const m = (hi + lo) / 2; lo = m - min / 2; hi = m + min / 2; }
    const n = vals.length - 1 || 1, X = (i) => 3 + (i / n) * (w - 8), Y = (v) => { const t = (v - lo) / (hi - lo); return 4 + (invert ? t : 1 - t) * (h - 8); };
    let d = '', prev = -2; for (const [i, v] of pts) { d += `${i === prev + 1 ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`; prev = i; }
    const [li, lv] = pts.at(-1);
    return `<svg class="spark" width="${w}" height="${h}" role="img" aria-label="${title}"><title>${title}</title><path d="${d}" fill="none" stroke="var(--s1)" stroke-width="2" stroke-linejoin="round"/><circle cx="${X(li)}" cy="${Y(lv)}" r="3" fill="var(--s1)"/></svg>`;
  }

  /* ---------- chú thích khi rê chuột ---------- */
  let T;
  function tip(head, rows, x, y) {
    if (!T) { T = document.createElement('div'); T.className = 'viz-tip'; document.body.appendChild(T); }
    T.replaceChildren();
    const hd = document.createElement('div'); hd.className = 'h'; hd.textContent = head; T.appendChild(hd);
    for (const r of rows) {
      const d = document.createElement('div');
      if (r.color) { const k = document.createElement('i'); k.style.background = r.color; d.appendChild(k); }
      const b = document.createElement('b'); b.textContent = r.v; const s = document.createElement('span'); s.textContent = r.name || ''; d.append(b, s); T.appendChild(d);
    }
    T.style.display = 'block';
    const bw = T.offsetWidth, bh = T.offsetHeight;
    T.style.left = Math.max(6, Math.min(innerWidth - bw - 6, x + 14 + bw > innerWidth ? x - bw - 14 : x + 14)) + 'px';
    T.style.top = Math.max(6, Math.min(innerHeight - bh - 6, y - 8)) + 'px';
  }
  function untip() { if (T) T.style.display = 'none'; }

  const RO = new ResizeObserver((es) => { for (const e of es) { const c = REG.get(e.target.dataset.viz); const w = Math.round(e.contentRect.width); if (c && w && e.target._w !== w) { e.target._w = w; (c.type === 'line' ? drawLine : drawBubble)(e.target, c); } } });
  function hydrate(root) { untip(); RO.disconnect(); document.querySelectorAll('[data-viz]').forEach((el) => RO.observe(el)); }
  document.addEventListener('toggle', (e) => { const d = e.target; if (d.dataset?.viztable && d.open && d.children.length === 1) { const c = REG.get(d.dataset.viztable); if (c) d.appendChild(lineTable(c)); } }, true);
  document.addEventListener('scroll', untip, true);
  addEventListener('DOMContentLoaded', () => { const mo = new MutationObserver(hydrate); for (const id of ['main', 'modal-body']) { const el = document.getElementById(id); if (el) mo.observe(el, { childList: true }); } });
  window.Charts = { line, bubble, spark };
})();
