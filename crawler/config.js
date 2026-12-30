// Cấu hình chung cho crawler. Sửa ở đây để thêm quốc gia / danh mục.
export const COUNTRIES = [
  { code: 'us', name: 'Mỹ', lang: 'en' },
  { code: 'vn', name: 'Việt Nam', lang: 'vi' },
  { code: 'in', name: 'Ấn Độ', lang: 'en' },
  { code: 'br', name: 'Brazil', lang: 'pt' },
  { code: 'gb', name: 'Anh', lang: 'en' },
];

export const STORES = [
  { key: 'gplay', name: 'Google Play' },
  { key: 'ios', name: 'App Store' },
];

// gplay: mã category của google-play-scraper; ios: mã genre của iTunes RSS (null = không có)
export const CATEGORIES = [
  { key: 'all', name: 'Tất cả game', gplay: 'GAME', ios: 6014 },
  { key: 'puzzle', name: 'Puzzle', gplay: 'GAME_PUZZLE', ios: 7012 },
  { key: 'casual', name: 'Casual', gplay: 'GAME_CASUAL', ios: 7003 },   // 7003 là Casual; App Store không còn thể loại Arcade
  { key: 'arcade', name: 'Arcade', gplay: 'GAME_ARCADE', ios: null },
  { key: 'sim', name: 'Simulation', gplay: 'GAME_SIMULATION', ios: 7015 },
];

export const COLLECTIONS = [
  { key: 'free', name: 'Top miễn phí', gplay: 'TOP_FREE', ios: 'topfreeapplications' },
  { key: 'grossing', name: 'Top doanh thu', gplay: 'GROSSING', ios: 'topgrossingapplications' },
];

export const CHART_SIZE = 200;        // số hạng lấy mỗi bảng
export const HISTORY_DAYS = 120;      // số ngày giữ lịch sử hạng
export const NEW_GAME_DAYS = 60;      // game phát hành trong N ngày được coi là "mới"
export const STAT_DAYS = 45;          // số ngày giữ lịch sử installs/reviews mỗi app
export const DETAIL_REFRESH_DAYS = 14;// làm mới thông tin app cũ sau N ngày
export const MAX_DETAIL_FETCH = 1500; // giới hạn số lần lấy chi tiết app Google Play mỗi lần chạy

// Nội dung review hiện trong hộp chi tiết game (crawler/playerreviews.js)
export const REVIEW_REFRESH_DAYS = 7;   // lấy lại review của một game sau N ngày
export const REVIEW_MAX_FETCH = 1800;   // số game mobile tối đa mỗi lần chạy (Steam tính riêng)
export const REVIEW_MAX_MINUTES = 12;   // quá số phút này thì dừng, phần còn lại để lần chạy sau

// Nguồn tin ngành (RSS). Chỉ lấy trang viết cho người LÀM game; trang cho người chơi (code quà, sự kiện) gây nhiễu.
export const NEWS_FEEDS = [
  { name: 'PocketGamer.biz', url: 'https://www.pocketgamer.biz/rss/' },
  { name: 'MobileGamer.biz', url: 'https://mobilegamer.biz/feed/' },
  { name: 'GamesIndustry.biz', url: 'https://www.gamesindustry.biz/feed' },
  { name: 'Game Developer', url: 'https://www.gamedeveloper.com/rss.xml' },
  { name: 'Deconstructor of Fun', url: 'https://www.deconstructoroffun.com/blog?format=rss' },
];

// Từ khoá tìm video gameplay (tab Playable) – dùng thêm tên các game puzzle đang lên
export const VIDEO_KEYWORDS = ['puzzle game gameplay', 'sort puzzle gameplay', 'tile match gameplay', 'screw puzzle gameplay'];


// ---------------- Game mới (quét theo từ khoá, Mỹ) ----------------
// Từ khoá chia theo nhóm. Mỹ quét đủ mọi nhóm; các nước phụ lấy N từ khoá ĐẦU của từng nhóm (secondary),
// nên từ khoá quan trọng đặt lên trước. Thêm nhóm mới ở đây thì nhóm đó tự được quét ở mọi nước.
export const NEWGAME_GROUPS = {
  puzzle: {
    secondary: { ios: 25, gplay: 20 },
    terms: [
      'arrow puzzle', 'screw puzzle', 'nuts and bolts', 'yarn puzzle', 'tangle rope', 'sort puzzle', 'ball sort', 'water sort',
      'goods sort', 'tidy room', 'triple match', 'tile match', 'mahjong', 'match 3', 'bubble shooter', 'block puzzle',
      'block blast', 'merge game', 'merge story', 'bus jam', 'parking jam', 'hexa sort', 'color sort', 'jigsaw puzzle',
      'coloring game', 'hidden objects', 'find differences', 'word puzzle', 'crossword', 'sudoku', 'number match', 'brain test',
      'draw puzzle', 'connect lines', 'pin pull', 'escape room', 'puzzle rpg', 'dungeon puzzle', 'tidy up',
    ],
  },
  idle: {
    secondary: { ios: 12, gplay: 12 },
    terms: [
      'idle game', 'idle tycoon', 'tycoon simulator', 'clicker game', 'incremental game', 'idle rpg', 'shop simulator', 'supermarket simulator',
      'cooking game', 'restaurant game', 'farm game', 'cozy game', 'cafe game', 'hotel manager', 'city builder', 'afk rpg', 'factory tycoon',
    ],
  },
  other: { secondary: { ios: 0, gplay: 0 }, terms: ['survival', 'shooter'] },
};
export const NEWGAME_TERMS = Object.values(NEWGAME_GROUPS).flatMap((g) => g.terms);
export const NEWGAME_COUNTRIES_IOS = ['us', 'ph', 'ca', 'au'];   // nước đầu quét đủ từ khoá; các nước sau thường dùng để soft-launch
export const NEWGAME_COUNTRIES_GPLAY = ['us', 'ph', 'ca'];
// từ khoá cần quét cho nước thứ ci (0 = nước chính) của một store
export const newgameTerms = (store, ci) => (ci === 0 ? NEWGAME_TERMS : Object.values(NEWGAME_GROUPS).flatMap((g) => g.terms.slice(0, g.secondary[store])));
export const NEWGAME_RISING_DEVS = 15;                          // số NPH đang lên (có game tăng hạng mạnh) được quét danh sách game
export const NEWGAME_MAX_DETAILS = 2500; // số lần lấy chi tiết app Google Play tối đa mỗi lần chạy
export const NEWGAME_SIMILAR = 60;       // số game mới dùng làm gốc để lan "game tương tự"

// ---------------- Quảng cáo ----------------
export const AD_GAMES_PER_RUN = 80;      // số game quét quảng cáo mỗi ngày (xoay vòng)
export const AD_WEIGHTS = { days: 0.4, impressions: 0.3, variants: 0.2, platforms: 0.1 };
export const AD_STOPPED_FACTOR = 0.7;
// sắp theo quy mô thị trường; Apple Ad Repository chỉ nhận tối đa 5 nước mỗi lần gọi và không hỗ trợ LT, MT
export const EU_COUNTRIES = ['DE', 'FR', 'IT', 'ES', 'NL', 'PL', 'SE', 'BE', 'AT', 'PT', 'DK', 'FI', 'IE', 'CZ', 'RO', 'GR', 'HU', 'SK', 'BG', 'HR', 'SI', 'LV', 'EE', 'LU', 'CY'];

// ---------------- Báo cáo & đề xuất ----------------
// Hướng của tuần: mỗi nhóm chọn 1 cơ chế để mổ xẻ (khoá cơ chế xem crawler/mechanics.js)
export const FOCUS_GROUPS = {
  Puzzle: ['arrow', 'screw', 'yarn', 'goodsort', 'tidy', 'hole', 'jam', 'colorsort', 'tile', 'block', 'merge', 'match3', 'word', 'number', 'find', 'draw', 'pathrpg', 'coloring', 'brain', 'solitaire'],
  'Idle / mô phỏng': ['idle', 'clicker', 'idlerpg', 'shop', 'farm'],
};
// Mô tả người đọc báo cáo, dùng cho phần nhận định AI (sửa theo nhu cầu của bạn)
// Mô tả mặc định; hồ sơ thật nằm ở config/profile.json (sửa bằng nút ⚙ Hồ sơ trên web)
export const DEV_PROFILE = 'Nhà phát triển game indie làm một mình, đang tìm core gameplay cho game mobile màn hình dọc, điều khiển dễ (1 ngón), có 2 vòng lặp (core + meta), làm prototype trước rồi mới mở rộng, hướng tới thương mại hoá.';
