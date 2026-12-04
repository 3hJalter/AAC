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
  { key: 'casual', name: 'Casual', gplay: 'GAME_CASUAL', ios: null },
  { key: 'arcade', name: 'Arcade', gplay: 'GAME_ARCADE', ios: 7003 },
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

// Nguồn tin ngành (RSS)
export const NEWS_FEEDS = [
  { name: 'PocketGamer.biz', url: 'https://www.pocketgamer.biz/rss/' },
  { name: 'MobileGamer.biz', url: 'https://mobilegamer.biz/feed/' },
  { name: 'GamesIndustry.biz', url: 'https://www.gamesindustry.biz/feed' },
  { name: 'Game Developer', url: 'https://www.gamedeveloper.com/rss.xml' },
  { name: 'Deconstructor of Fun', url: 'https://www.deconstructoroffun.com/blog?format=rss' },
];

// Từ khoá tìm video gameplay (tab Playable) – dùng thêm tên các game puzzle đang lên
export const VIDEO_KEYWORDS = ['puzzle game gameplay', 'sort puzzle gameplay', 'tile match gameplay', 'screw puzzle gameplay'];

// Quốc gia EU dùng cho Meta Ad Library (API chỉ trả quảng cáo thương mại chạy ở EU)
export const META_AD_COUNTRIES = ['DE', 'FR'];
