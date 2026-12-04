// Gộp giao diện (site/) + dữ liệu (data/) vào dist/ để đưa lên GitHub Pages
import fs from 'node:fs/promises';
await fs.rm('dist', { recursive: true, force: true });
await fs.cp('site', 'dist', { recursive: true });
await fs.cp(process.env.DATA_DIR || 'data', 'dist/data', { recursive: true }).catch(() => console.warn('Chưa có thư mục data/'));
await fs.writeFile('dist/.nojekyll', '');
console.log('Đã build vào dist/');
