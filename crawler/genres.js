// Phân loại thống nhất 2 cấp cho mọi tab: THỂ LOẠI (cấp 1) → CƠ CHẾ (cấp 2, danh sách trong mechanics.js).
// Một game có 1 thể loại chính (g) và có thể thêm thể loại phụ (s) – ví dụ "Match-3 RPG" = puzzle + rpg.
import { MECHANICS, mechanicsOf } from './mechanics.js';

export const GENRES = [
  { key: 'puzzle', name: 'Puzzle / giải đố' },
  { key: 'casual', name: 'Casual / Hyper-casual' },
  { key: 'arcade', name: 'Arcade / hành động nhẹ' },
  { key: 'idle', name: 'Idle / Mô phỏng / Tycoon' },
  { key: 'lifesim', name: 'Life sim / lái xe 3D' },
  { key: 'rpg', name: 'RPG / Roguelike' },
  { key: 'strategy', name: 'Chiến thuật / SLG / Thủ thành' },
  { key: 'card', name: 'Thẻ bài / Board' },
  { key: 'word', name: 'Word / Trivia' },
  { key: 'casino', name: 'Casino / Slots' },
  { key: 'action', name: 'Action / Bắn súng / MOBA' },
  { key: 'sport', name: 'Đua xe / Thể thao' },
  { key: 'other', name: 'Khác (âm nhạc, phiêu lưu, sandbox…)' },
];
const GKEYS = new Set(GENRES.map((g) => g.key));

// cơ chế thuộc thể loại nào
export const MECH_GENRE = {
  arrow: 'puzzle', screw: 'puzzle', yarn: 'puzzle', goodsort: 'puzzle', tidy: 'puzzle', jam: 'puzzle', colorsort: 'puzzle',
  tile: 'puzzle', block: 'puzzle', merge: 'puzzle', match3: 'puzzle', number: 'puzzle', find: 'puzzle', draw: 'puzzle',
  brain: 'puzzle', coloring: 'puzzle', hole: 'arcade', pathrpg: 'rpg', survivor: 'rpg', idle: 'idle', clicker: 'idle', idlerpg: 'idle', shop: 'idle', farm: 'idle', lifesim: 'lifesim', solitaire: 'card',
  casino: 'card', word: 'word',
};

// thể loại store (Google Play genreId, tên thể loại App Store / Google Play, nhiều ngôn ngữ) → thể loại chung
const STORE_RULES = [
  [/casino|slots?|cassino|tragamonedas/i, 'casino'],
  [/role.?playing|\brpg\b|nhập vai|rol\b|ação e rpg/i, 'rpg'],
  [/strateg|chiến thuật|estrat/i, 'strategy'],
  [/\bcard|\bboard|thẻ|bàn cờ|cartas|tabuleiro/i, 'card'],
  [/\bword|trivia|đố chữ|palavras|palabras|educat/i, 'word'],
  [/simulat|mô phỏng|simula/i, 'idle'],
  [/racing|sports|đua xe|thể thao|corrida|esportes|deportes/i, 'sport'],
  [/\baction|hành động|ação|acción/i, 'action'],
  [/puzzle|giải đố|quebra|rompecabezas/i, 'puzzle'],
  [/casual|thông thường|informal/i, 'casual'],
  [/arcade/i, 'arcade'],
  [/music|adventure|family|âm nhạc|phiêu lưu|aventura|música/i, 'other'],
];
export function storeGenre(s) {
  if (!s) return null;
  const t = String(s).replace(/^GAME_/, '').replace(/_/g, ' ');
  for (const [re, g] of STORE_RULES) if (re.test(t)) return g;
  return null;
}
// từ khoá trong tên game gợi ý thể loại phụ (để bắt các game lai)
const TITLE_RULES = [
  [/\brpg\b|\bhero(es)?\b|dungeon|\bquest\b|legends?\b|\bknights?\b|\bmonsters?\b|\bbattle\b|roguelike|\brogue\b|survivor/i, 'rpg'],
  [/\bidle\b|tycoon|simulator|\bempire\b|restaurant|\bfarm\b|\bcafe\b|cooking/i, 'idle'],
  [/defen[cs]e|\bwar\b|kingdom|clash|conquer|tower/i, 'strategy'],
  [/solitaire|\bcards?\b|domino|ludo|mahjong solitaire|\bdice\b/i, 'card'],
  [/\bwords?\b|crossword|trivia|quiz/i, 'word'],
  [/casino|slots?\b|poker|bingo|jackpot/i, 'casino'],
];
// Trung Quốc: khoá thể loại trong china.json → thể loại chung
export const CN_GENRE = { puzzle: 'puzzle', casual: 'casual', idle: 'idle', sim: 'idle', strategy: 'strategy', towerdef: 'strategy', rpg: 'rpg', roguelike: 'rpg', action: 'action', moba: 'action', card: 'card', runner: 'arcade', racing: 'sport', sandbox: 'other', story: 'other', music: 'other', horror: 'other', indie: 'other' };
// Steam: tag → thể loại chung (tag đầu tiên khớp)
const STEAM_RULES = [
  [/^(puzzle|logic|match 3|hidden object|word game|point & click)$/i, 'puzzle'],
  [/^(roguelike|roguelite|rpg|action rpg|jrpg|dungeon crawler|turn-based rpg)$/i, 'rpg'],
  [/^(strategy|tower defense|rts|4x|grand strategy|city builder)$/i, 'strategy'],
  [/^(card game|deckbuilding|card battler|board game)$/i, 'card'],
  [/^(simulation|idler|clicker|management|life sim|farming sim|automation|incremental|shop keeper|colony sim)$/i, 'idle'],
  [/^(casual|cozy|relaxing)$/i, 'casual'],
  [/^(fps|shooter|action|moba|battle royale|hack and slash|fighting)$/i, 'action'],
  [/^(racing|sports|football|soccer)$/i, 'sport'],
  [/^(arcade|platformer|runner)$/i, 'arcade'],
];
export function steamGenre(tags = []) {
  for (const t of tags) for (const [re, g] of STEAM_RULES) if (re.test(t)) return g;
  return tags.length ? 'other' : null;
}

/**
 * Gán thể loại cho một game.
 * @param {object} o { title, storeGenres: [chuỗi thể loại store], chartCats: ['puzzle'|'casual'|'arcade'], mechs: [khoá cơ chế] }
 * @returns {{ g: string, s: string[], m: string[] }}
 */
export function classify({ title = '', storeGenres = [], chartCats = [], mechs = null }) {
  const m = mechs || mechanicsOf(title);
  const set = new Set();
  const store = storeGenres.map(storeGenre).filter(Boolean);
  const fromTitle = TITLE_RULES.filter(([re]) => re.test(title)).map(([, g]) => g);
  const fromMech = m.map((k) => MECH_GENRE[k]).filter(Boolean);
  // thể loại chính: thể loại store "đặc thù" > cơ chế > thể loại store chung > bảng xếp hạng > từ khoá tên
  const SPECIFIC = ['casino', 'rpg', 'strategy', 'sport', 'action', 'card', 'word', 'idle'];
  let g = store.find((x) => SPECIFIC.includes(x)) || fromMech[0] || store[0] || chartCats.find((c) => GKEYS.has(c)) || fromTitle[0] || 'other';
  if (g === 'casual' && fromMech[0]) g = fromMech[0];
  // store xếp cả game lái xe / đóng vai 3D vào "Simulation": tách khỏi idle nếu không có cơ chế nào khác
  if (g === 'idle' && m.length && m.every((k) => k === 'lifesim')) g = 'lifesim';
  for (const x of [...store, ...fromMech, ...fromTitle, ...chartCats]) if (GKEYS.has(x) && x !== g) set.add(x);
  // casual/arcade là nhãn chung: chỉ giữ làm phụ khi không có gì cụ thể hơn
  return { g, s: [...set].slice(0, 3), m };
}

export const MECH_LIST = MECHANICS.map((x) => ({ key: x.key, name: x.name, genre: MECH_GENRE[x.key] || 'other' }));
