// Gộp giao diện (site/) + dữ liệu (data/) vào dist/ để đưa lên GitHub Pages
import fs from 'node:fs/promises';
await fs.rm('dist', { recursive: true, force: true });
await fs.cp('site', 'dist', { recursive: true });
await fs.cp(process.env.DATA_DIR || 'data', 'dist/data', { recursive: true }).catch(() => console.warn('Chưa có thư mục data/'));
await fs.writeFile('dist/.nojekyll', '');
// cấu hình mới nhất trong repo (hồ sơ, danh sách theo dõi) ghi đè bản trong dữ liệu crawl để web thấy ngay
for (const f of await fs.readdir('config').catch(() => [])) if (f.endsWith('.json')) await fs.copyFile(`config/${f}`, `dist/data/config-${f}`).catch(() => {});
// gắn phiên bản vào file giao diện để trình duyệt không dùng bản cũ trong bộ nhớ đệm sau mỗi lần cập nhật
const v = (process.env.GITHUB_SHA || String(Date.now())).slice(0, 10);
const html = await fs.readFile('dist/index.html', 'utf8');
await fs.writeFile('dist/index.html', html.replace(/(href|src)="(style\.css|genre\.js|charts\.js|app\.js)"/g, `$1="$2?v=${v}"`));
console.log('Đã build vào dist/');
