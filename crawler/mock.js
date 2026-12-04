// Sinh dữ liệu GIẢ để thử giao diện khi chưa chạy crawler thật: npm run mock
import { COUNTRIES, CATEGORIES, COLLECTIONS, STORES } from './config.js';
import { writeJSON, today } from './lib.js';

let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const A = ['Tidy', 'Screw', 'Yarn', 'Tile', 'Block', 'Merge', 'Bus', 'Hole', 'Word', 'Color', 'Arrow', 'Hexa', 'Sort', 'Match', 'Jam', 'Solitaire', 'Find', 'Number', 'Bubble', 'Cozy'];
const B = ['Master', 'Jam', 'Out 3D', 'Puzzle', 'Blast', 'Story', 'Escape', 'Sort', 'Mania', 'Quest', 'Home', 'Away', 'Connect', 'Valley', 'Journey'];
const DEV = ['Gimica GmbH', 'Easybrain Ltd', 'SayGames Ltd', 'Rollic Games', 'Playrix', 'Voodoo', 'Lion Studios Plus', 'Supersonic Studios LTD', 'Tripledot Studios', 'Dream Games', 'Moon Active', 'Unico Studio', 'Loyalty Gaming', 'Oakever Games', 'Tactile Games'];

const date = today();
const N = 45;
const dates = Array.from({ length: N }, (_, i) => new Date(Date.parse(date) - (N - 1 - i) * 86400e3).toISOString().slice(0, 10));
const apps = {};
const pool = [];
for (let i = 0; i < 600; i++) {
  const store = i % 3 === 0 ? 'ios' : 'gplay';
  const key = store === 'ios' ? `ios:${1000000 + i}` : `gplay:com.mock.game${i}`;
  const relAgo = rnd() < 0.2 ? Math.floor(rnd() * 60) : 60 + Math.floor(rnd() * 1500);
  const rel = new Date(Date.parse(date) - relAgo * 86400e3).toISOString().slice(0, 10);
  const base = Math.floor(10 ** (2 + rnd() * 4));
  const growth = relAgo < 60 ? 1 + rnd() * 0.08 : 1 + rnd() * 0.005;
  const st = dates.slice(-30).map((d, j) => [d, store === 'gplay' ? 10 ** Math.ceil(Math.log10(base * 50 * growth ** j)) : null, Math.floor(base * growth ** j)]);
  apps[key] = {
    t: `${pick(A)} ${pick(B)}${rnd() < 0.3 ? '!' : ''}`, d: pick(DEV), i: `https://picsum.photos/seed/${i}/64`,
    u: store === 'ios' ? `https://apps.apple.com/us/app/id${1000000 + i}` : `https://play.google.com/store/apps/details?id=com.mock.game${i}`,
    cc: 'us', first: dates[Math.floor(rnd() * N)], last: date, rel, sc: Math.round((3.8 + rnd() * 1.1) * 100) / 100,
    inst: st.at(-1)[1], rv: st.at(-1)[2], st, upd: date,
  };
  pool.push(key);
}
for (const c of COUNTRIES) {
  const charts = {};
  for (const cat of CATEGORIES) for (const coll of COLLECTIONS) for (const s of STORES) {
    if (!cat[s.key]) continue;
    const ck = `${s.key}.${cat.key}.${coll.key}`;
    const keys = pool.filter((k) => k.startsWith(s.key)).sort(() => rnd() - 0.5).slice(0, 220);
    let order = keys.map((k) => ({ k, v: rnd() * 260, drift: rnd() < 0.12 ? -4 - rnd() * 10 : (rnd() - 0.5) * 4 }));
    const chart = {};
    dates.forEach((d, di) => {
      order.forEach((o) => { o.v += o.drift + (rnd() - 0.5) * 30; if (o.v < -40) o.v = 200 + rnd() * 60; });
      const ranked = [...order].sort((a, b) => a.v - b.v).slice(0, 200);
      ranked.forEach((o, i) => { (chart[o.k] ||= new Array(N).fill(0))[di] = i + 1; });
    });
    charts[ck] = chart;
  }
  await writeJSON(`history/${c.code}.json`, { dates, charts });
}
await writeJSON('apps.json', apps);
await writeJSON('meta.json', {
  stores: STORES, countries: COUNTRIES.map(({ code, name }) => ({ code, name })),
  categories: CATEGORIES.map(({ key, name, gplay, ios }) => ({ key, name, gplay: !!gplay, ios: !!ios })),
  collections: COLLECTIONS.map(({ key, name }) => ({ key, name })), latest: date, mock: true,
  lastRun: { started: new Date().toISOString(), finished: new Date().toISOString(), ok: 70, failed: 0, errors: [] },
  features: { ads: true, videos: true },
});
await writeJSON('news.json', { updated: date, items: Array.from({ length: 30 }, (_, i) => ({
  title: `Tin mẫu #${i + 1}: ${pick(['Puzzle game soft-launches globally', 'Studio raises Series A funding', 'Q3 mobile revenue report', 'AppLovin updates ad network', 'Publisher announces layoffs'])}`,
  link: `https://example.com/news/${i}`, source: pick(['PocketGamer.biz', 'MobileGamer.biz', 'GamesIndustry.biz']), date: dates[N - 1 - Math.floor(i / 3)],
  desc: 'Đây là dữ liệu mẫu để thử giao diện.', tags: [pick(['Puzzle/Casual', 'Doanh thu', 'M&A / Đầu tư', 'UA / Quảng cáo'])],
})) });
const vids = {};
for (let i = 0; i < 24; i++) vids[`v${i}`] = { id: 'dQw4w9WgXcQ', title: `${apps[pool[i]].t} gameplay #${i}`, channel: 'Mock Channel', published: dates[N - 1 - i], query: 'puzzle game gameplay', game: pool[i], thumb: `https://picsum.photos/seed/v${i}/320/180`, views: Math.floor(rnd() * 1e6), likes: Math.floor(rnd() * 2e4) };
await writeJSON('videos.json', { updated: date, videos: vids });
console.log('Đã tạo dữ liệu mẫu trong ./data');
