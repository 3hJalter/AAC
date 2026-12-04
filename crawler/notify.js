// Gửi tóm tắt hằng ngày + cảnh báo qua Telegram và/hoặc email.
// Telegram: TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID. Email: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_TO.
import fs from 'node:fs/promises';
import { COUNTRIES } from './config.js';
import { readJSON, log, fetchText } from './lib.js';
import { briefTelegram } from './brief.js';

const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const strip = (s) => String(s ?? '').replace(/<[^>]+>/g, '');
const CC = Object.fromEntries(COUNTRIES.map((c) => [c.code, c.name]));

async function readConfig(f, d) { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return d; } }

async function watchMoves(apps) {
  const watch = await readConfig('config/watchlist.json', []);
  const moves = [];
  for (const w of watch) {
    for (const c of COUNTRIES) {
      const h = await readJSON(`history/${c.code}.json`, null);
      if (!h || h.dates.length < 2) continue;
      const i = h.dates.length - 1;
      let now = 999, prev = 999;
      for (const ch of Object.values(h.charts)) { const a = ch[w.key]; if (!a) continue; if (a[i] && a[i] < now) now = a[i]; if (a[i - 1] && a[i - 1] < prev) prev = a[i - 1]; }
      const title = apps[w.key]?.t || w.title;
      if (now < 999 && prev < 999 && prev - now >= 10) moves.push(`📈 ${title}: #${prev} → #${now} (${CC[c.code]})`);
      else if (now < 999 && prev - now <= -20) moves.push(`📉 ${title}: #${prev} → #${now} (${CC[c.code]})`);
      else if (now <= 50 && prev === 999) moves.push(`🆕 ${title} vào bảng ở #${now} (${CC[c.code]})`);
      else if (now === 999 && prev < 999) moves.push(`⚠️ ${title} rời khỏi bảng (${CC[c.code]})`);
    }
  }
  return moves;
}

export async function sendNotifications(date) {
  const tg = process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID;
  const mail = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_TO;
  if (!tg && !mail) { log('  – bỏ qua thông báo (chưa cấu hình Telegram / email)'); return; }
  const apps = await readJSON('apps.json', {});
  const report = await readJSON(`reports/${date}.json`, null);
  const health = await readJSON('health.json', { items: [] });
  const pubs = await readJSON('publishers.json', { newApps: [] });
  const mh = await readJSON('reports/mechanics-history.json', null);
  const profile = await readConfig('config/profile.json', { pins: [] });
  const meta = await readJSON('meta.json', {});
  const site = meta.repo ? `https://${meta.repo.split('/')[0].toLowerCase()}.github.io/${meta.repo.split('/')[1]}/` : null;

  const extras = [];
  const moves = await watchMoves(apps);
  if (moves.length) extras.push(['👀 Game đang theo dõi', moves.slice(0, 10)]);
  const bad = health.items.filter((x) => !x.ok && x.failDays >= 2 && !x.optional);
  if (bad.length) extras.push(['⚠️ Nguồn lỗi nhiều ngày', bad.map((x) => `${x.group} – ${x.name}: lỗi ${x.failDays} ngày${x.error ? ` (${x.error.slice(0, 80)})` : ''}`)]);
  const extraHtml = extras.map(([h, lines]) => `\n<b>${esc(h)}</b>\n${lines.map((l) => `• ${esc(l)}`).join('\n')}`).join('\n');

  const title = `Chart Tracker – ${date.split('-').reverse().join('/')}`;
  let text;
  if (report?.brief) {
    text = briefTelegram(report.brief, site);
    if (extraHtml) text = text.replace(/\n<i>⚠️/, `${extraHtml}\n\n<i>⚠️`);
  } else {
    // dự phòng khi chưa có bản tin hành động
    const sections = [];
    if (report) sections.push(['📊 Nổi bật', report.highlights.slice(0, 4).map((h) => strip(h.text))]);
    text = [`<b>${esc(title)}</b>`, ...sections.map(([h, lines]) => `\n<b>${esc(h)}</b>\n${lines.map((l) => `• ${esc(l)}`).join('\n')}`), extraHtml, site ? `\n<a href="${site}#/report">Mở báo cáo đầy đủ</a>` : ''].join('\n');
  }
  if (tg) {
    try {
      // Cắt theo dòng để không làm gãy thẻ HTML (Telegram giới hạn 4096 ký tự/tin)
      const chunks = [];
      let cur = '';
      for (const line of text.split('\n')) {
        if (cur && cur.length + line.length + 1 > 3900) { chunks.push(cur); cur = ''; }
        cur += (cur ? '\n' : '') + line.slice(0, 3900);
      }
      if (cur.trim()) chunks.push(cur);
      for (const c of chunks) {
        await fetchText(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: c, parse_mode: 'HTML', disable_web_page_preview: true }),
        }, 2);
      }
      log('  ✓ Đã gửi Telegram');
    } catch (e) { log('  ✗ Telegram:', e.message.split(process.env.TELEGRAM_BOT_TOKEN).join('***').slice(0, 200)); }
  }
  if (mail) {
    try {
      const { default: nodemailer } = await import('nodemailer');
      const port = Number(process.env.SMTP_PORT || 465);
      const tr = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
      const html = `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6">${text.replace(/\n/g, '<br>')}</div>`;
      await tr.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to: process.env.MAIL_TO, subject: title, html });
      log('  ✓ Đã gửi email');
    } catch (e) { log('  ✗ Email:', e.message.slice(0, 200)); }
  }
}
