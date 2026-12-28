// Danh mục cơ chế core gameplay để chấm điểm cơ hội.
// en/cn: nhận diện theo tên game (tiếng Anh / tiếng Trung). all: phải khớp thêm điều kiện này.
// Hồ sơ khả thi (ước lượng chủ quan, sửa tuỳ ý):
//   portrait: hợp màn hình dọc (0-1) · control: độ đơn giản điều khiển (0-1) · build: độ khó làm một mình (1 dễ - 5 khó)
//   meta: hợp vòng lặp thứ 2 / meta game (0-1) · art: lượng art cần (1 ít - 3 nhiều) · threeD: thường làm 3D · monet: kiểu kiếm tiền chính
export const MECHANICS = [
  { key: 'arrow', name: 'Arrow / gỡ mũi tên', en: /\barrows?\b(?!\s*words)|untangle arrow/i, cn: /箭|拔箭/, portrait: 1, control: 1, build: 1, meta: 0.6, art: 1, threeD: false, monet: 'IAA + hybrid',
    hook: 'Chạm vào mũi tên để nó bay ra theo hướng chỉ, gỡ dần cả khối mà không bị kẹt.', twists: ['Mũi tên có màu phải bay vào đúng cổng', 'Khối 3D xoay được', 'Mỗi màn gỡ xong mở một mảnh tranh/căn phòng'] },
  { key: 'screw', name: 'Screw / ốc vít', en: /\bscrews?\b|\bnuts?\b|\bbolts?\b|pin out|unscrew/i, cn: /螺丝|螺钉/, portrait: 1, control: 1, build: 2, meta: 0.6, art: 2, threeD: true, monet: 'IAA + hybrid',
    hook: 'Tháo ốc theo đúng màu vào hộp, các tấm kim loại rơi dần theo vật lý.', twists: ['Ốc mở khoá nhân vật/công cụ', 'Tháo rời đồ vật để sửa (repair meta)', 'Chế độ thời gian ngắn'] },
  { key: 'yarn', name: 'Yarn / Rope / gỡ rối', en: /\byarn|\bwool|\bknit|tangle|\brope|\bknots?\b|thread/i, cn: /毛线|绳|打结|解绳/, portrait: 1, control: 0.9, build: 3, meta: 0.6, art: 2, threeD: true, monet: 'IAA + hybrid',
    hook: 'Kéo/gỡ cuộn len hoặc dây theo thứ tự để không bị rối.', twists: ['Len đan thành áo/đồ trang trí (meta sưu tầm)', 'Gỡ rối kết hợp sắp màu'] },
  { key: 'goodsort', name: 'Goods / Triple sort (xếp hàng hoá)', en: /\bgoods\b|stuff sort|sort master|\bshelf|\bshelves|triple sort|match 3d|sort 3d/i, cn: /货架|收纳|三消/, portrait: 1, control: 1, build: 2, meta: 0.7, art: 2, threeD: true, monet: 'Hybrid',
    hook: 'Chạm để gom 3 món giống nhau trên kệ, kệ phía sau lộ ra dần.', twists: ['Kệ là cửa hàng của người chơi (meta kinh doanh)', 'Đơn hàng khách yêu cầu'] },
  { key: 'tidy', name: 'Tidy / Clean / ASMR dọn dẹp', en: /\btidy|clean|declutter|organi[sz]e|pack the|\bmess\b|asmr|room\b/i, cn: /整理|清洁|解压|收拾/, portrait: 1, control: 0.9, build: 3, meta: 0.8, art: 3, threeD: false, monet: 'IAA + hybrid',
    hook: 'Dọn và sắp xếp đồ vật về đúng chỗ, cảm giác thoả mãn (satisfying).', twists: ['Dọn xong căn phòng thì trang trí lại (2 vòng lặp)', 'Câu chuyện nhân vật qua đồ vật'] },
  { key: 'hole', name: 'Hole / nuốt vật', en: /\bhole\b|swallow|black hole/i, cn: /黑洞|吞噬/, portrait: 0.8, control: 0.9, build: 3, meta: 0.7, art: 2, threeD: true, monet: 'IAA + hybrid',
    hook: 'Điều khiển hố đen nuốt đồ vật, hố to dần.', twists: ['Nuốt đúng màu/loại theo đơn', 'PvP thời gian ngắn'] },
  { key: 'jam', name: 'Bus / Parking jam', en: /\bjams?\b|parking|\bbus\b|car out|traffic|\bseats?\b|unblock car/i, cn: /挪车|停车|堵车|车位|巴士/, portrait: 1, control: 1, build: 2, meta: 0.7, art: 2, threeD: true, monet: 'Hybrid',
    hook: 'Đưa xe/khách ra đúng chỗ theo màu, tránh tắc nghẽn.', twists: ['Xây thành phố từ phần thưởng (meta)', 'Thêm vật cản thời tiết/sự kiện'] },
  { key: 'colorsort', name: 'Color / Ball / Water / Hexa sort', en: /ball sort|water sort|colou?r sort|hexa|sort puzzle|liquid|color slide|sand sort/i, cn: /排序|倒水|颜色分类|六边形/, portrait: 1, control: 1, build: 1, meta: 0.6, art: 1, threeD: false, monet: 'IAA',
    hook: 'Đổ/xếp các khối cùng màu về chung một cột.', twists: ['Hexa sort + merge số', 'Sort kết hợp sản xuất (pha chế, nhuộm vải)'] },
  { key: 'tile', name: 'Tile / Triple match / Mahjong', en: /\btiles?\b|mahjong|triple match|zen match|tile match/i, cn: /麻将|三连|方块配对/, portrait: 1, control: 1, build: 1, meta: 0.7, art: 2, threeD: false, monet: 'Hybrid',
    hook: 'Chạm 3 ô giống nhau để gom vào khay, dọn sạch bàn.', twists: ['Mỗi bộ ô là một chủ đề sưu tầm', 'Kết hợp xây/trang trí khu vườn'] },
  { key: 'block', name: 'Block puzzle (kéo khối)', en: /\bblocks?\b|block blast|woodoku|tetris|\bbrick/i, cn: /方块|俄罗斯/, portrait: 1, control: 0.9, build: 1, meta: 0.5, art: 1, threeD: false, monet: 'IAA',
    hook: 'Kéo khối vào lưới, xoá hàng/cột đầy để ghi điểm.', twists: ['Adventure mode có mục tiêu màn', 'Block + RPG (xoá hàng gây sát thương)'] },
  { key: 'merge', name: 'Merge (ghép vật / 2048)', en: /\bmerge|2048|fusion/i, cn: /合成|合并/, portrait: 1, control: 0.9, build: 3, meta: 0.9, art: 3, threeD: false, monet: 'IAP + hybrid',
    hook: 'Ghép 2 vật giống nhau thành vật cấp cao hơn.', twists: ['Merge + câu chuyện/trang trí', 'Merge chiến đấu (merge defense)'] },
  { key: 'match3', name: 'Match-3 / Bubble', en: /crush|match.?3|match three|\bbubble|candy|jewel|\bgems?\b|royal match|toon|cookie/i, cn: /消消|泡泡|三消/, portrait: 1, control: 0.9, build: 4, meta: 0.9, art: 3, threeD: false, monet: 'IAP',
    hook: 'Vuốt đổi chỗ để tạo hàng 3, dùng power-up.', twists: ['Match-3 + RPG/battle', 'Meta trang trí là chuẩn của thể loại'] },
  { key: 'word', name: 'Word / Crossword', en: /\bwords?\b|crossword|wordle|\bletters?\b|spell|anagram/i, cn: /成语|文字|汉字|填字/, portrait: 1, control: 0.9, build: 2, meta: 0.6, art: 1, threeD: false, monet: 'IAA + hybrid',
    hook: 'Nối chữ cái thành từ để lấp ô chữ.', twists: ['Word + du lịch/ảnh đẹp', 'Đa ngôn ngữ cho thị trường mới'] },
  { key: 'number', name: 'Sudoku / Number / Logic', en: /sudoku|\bnumbers?\b|nonogram|kakuro|\bmath\b|2248|\b10\b/i, cn: /数独|数字/, portrait: 1, control: 1, build: 1, meta: 0.4, art: 1, threeD: false, monet: 'IAA',
    hook: 'Giải câu đố số/logic theo luật đơn giản.', twists: ['Number match + sưu tầm', 'Chế độ thử thách hằng ngày'] },
  { key: 'find', name: 'Find / Hidden objects / Spot difference', en: /\bfind\b|hidden|\bspot\b|differen|\bseek|i spy/i, cn: /找茬|找不同|寻物|找找/, portrait: 1, control: 1, build: 4, meta: 0.7, art: 3, threeD: false, monet: 'IAA + hybrid',
    hook: 'Tìm vật/khác biệt trong tranh.', twists: ['Tranh do AI hỗ trợ sản xuất nhanh', 'Câu chuyện trinh thám'] },
  { key: 'draw', name: 'Draw / Line / Pin pull (vật lý)', en: /\bdraw|\blines?\b|connect|pull the pin|pin pull|physics|\bpath\b/i, cn: /画线|连线|一笔|拔针/, portrait: 1, control: 0.8, build: 3, meta: 0.5, art: 2, threeD: false, monet: 'IAA',
    hook: 'Vẽ đường/kéo chốt để giải câu đố vật lý.', twists: ['Kết hợp nhân vật có câu chuyện', 'Level do người chơi tạo'] },
  { key: 'pathrpg', name: 'Kéo nối ô RPG (match-path)', en: /(connect|link|chain|path|match|tile|merge|swipe).*(rpg|hero|dungeon|knight|quest|battle|monster|legend)|(rpg|hero|dungeon|knight|quest|battle|monster|legend).*(connect|link|chain|path|match|tile|swipe)/i, cn: /(消除|连线|三消).*(RPG|冒险|战斗|地牢)|(RPG|冒险|战斗|地牢).*(消除|连线|三消)/i, portrait: 1, control: 0.9, build: 3, meta: 0.95, art: 2, threeD: false, monet: 'Hybrid / IAP',
    hook: 'Kéo nối các ô cùng loại (kiếm, khiên, máu, vàng) để đánh, thủ, hồi máu, thu tiền.', twists: ['Roguelike: chọn kỹ năng sau mỗi tầng', 'Meta nâng cấp nhân vật/trang bị', 'Ô đặc biệt tạo combo theo hình dạng đường nối'] },
  { key: 'survivor', name: 'Survivor / Roguelike / Defense', en: /survivor|roguelike|\brogue\b|vampire|tower defen[cs]e|\bdefen[cs]e\b|archero|zombies? (defen|survi|tower)|plants vs/i, cn: /肉鸽|割草|roguelike|塔防|射击|幸存/i, portrait: 0.9, control: 0.8, build: 4, meta: 0.9, art: 2, threeD: false, monet: 'Hybrid / IAP',
    hook: 'Tự động bắn/đánh, chọn kỹ năng nâng cấp sau mỗi đợt.', twists: ['Survivor màn hình dọc 1 ngón', 'Kết hợp puzzle để nạp đạn'] },
  // Nhóm idle / mô phỏng: tách theo vòng lặp chính, vì độ khó làm và cách kiếm tiền rất khác nhau.
  // steam: tag Steam ứng với cơ chế (tên tag khác từ khoá trong tên game).
  { key: 'idle', name: 'Idle tycoon (đầu tư, tự chạy)', en: /^(?!.*\b(rpg|hero(es)?|afk|legends?|immortal|coin)\b).*(\bidle\b|tycoon)/i, cn: /放置|挂机/, steam: ['Idler'], portrait: 1, control: 1, build: 3, meta: 0.95, art: 2, threeD: false, monet: 'IAA + IAP',
    hook: 'Đầu tư, nâng cấp, thu nhập tự chạy kể cả khi tắt game; vòng lặp tăng trưởng và prestige.', twists: ['Idle làm meta cho một core puzzle', 'Arcade idle (nhân vật đi lại phục vụ)'] },
  { key: 'clicker', name: 'Clicker / Incremental', en: /\bclicker\b|incremental|\btap (tap|to|titans?)\b|evolution clicker/i, cn: /点点|点击/, steam: ['Clicker', 'Incremental'], portrait: 1, control: 1, build: 1, meta: 0.8, art: 1, threeD: false, monet: 'IAA',
    hook: 'Chạm để tạo tài nguyên, mua nâng cấp để con số tăng ngày càng nhanh.', twists: ['Mỗi mốc mở một hệ thống mới thay vì chỉ tăng số', 'Phá khối/vật thể thay cho nút bấm'] },
  { key: 'idlerpg', name: 'Idle RPG / AFK', en: /\b(idle|afk)\b.*\b(rpg|hero(es)?|legends?|immortal|quest|knight|dungeon|adventure)\b|\b(rpg|hero(es)?|legends?|immortal|quest|knight|dungeon|adventure)\b.*\b(idle|afk)\b|\bafk\b/i, cn: /(放置|挂机).*(RPG|冒险|勇者|修仙|仙)|(RPG|冒险|勇者|修仙|仙).*(放置|挂机)/i, portrait: 1, control: 1, build: 4, meta: 0.95, art: 3, threeD: false, monet: 'IAP',
    hook: 'Đội hình tự chiến đấu, người chơi nâng cấp trang bị và đội để qua ải.', twists: ['Puzzle ngắn để quay trang bị', 'Một nhân vật duy nhất, build kỹ năng kiểu roguelike'] },
  { key: 'shop', name: 'Quản lý cửa hàng / nấu ăn', en: /^(?!.*\b(match|merge|sort|puzzle|jam|homescapes)\b).*(restaurant|\bcook(ing)?\b|\bchefs?\b|\bcaf[eé]|\bbakery\b|\bpizza\b|\bhotel\b|supermarket|grocery|\b(shop|store) (simulator|manager|sim)\b|laundry)/i, cn: /经营|开店|餐厅|超市|厨/, steam: ['Management', 'Shop Keeper', 'Cooking'], portrait: 0.9, control: 0.9, build: 3, meta: 0.95, art: 3, threeD: false, monet: 'IAA + IAP',
    hook: 'Phục vụ khách đúng đơn, đúng lúc; dùng tiền mở rộng và trang trí cửa hàng.', twists: ['Mỗi đơn hàng là một puzzle ngắn', 'Ca làm ngắn 2–3 phút, giữa các ca chọn nâng cấp'] },
  { key: 'farm', name: 'Nông trại / xây dựng', en: /^(?!.*\b(match|merge|sort|puzzle|jam|block|heroes|defen[cs]e|td|tractor)\b).*(\bfarm(s|ing|ville)?\b|\bharvest\b|\bcity ?build(er|ing)?\b|\bvillage\b|\btownship\b|\bhay day\b)/i, cn: /农场|种田|小镇|农庄/, steam: ['Farming Sim', 'City Builder', 'Colony Sim'], portrait: 0.8, control: 0.9, build: 4, meta: 0.95, art: 3, threeD: false, monet: 'IAP + hybrid',
    hook: 'Trồng, thu hoạch, chế biến theo đơn rồi mở rộng khu đất.', twists: ['Lô đất nhỏ, mỗi vụ là một bài toán xếp chỗ', 'Mùa ngắn có mục tiêu rõ thay cho hẹn giờ dài'] },
  // noPropose: vẫn nhận diện để không làm nhiễu nhóm idle, nhưng không đưa vào đề xuất
  { key: 'lifesim', name: 'Life sim / lái xe 3D', en: /\bbhai\b|\bjoshi ji\b|^(?!.*\b(idle|tycoon|cozy|cosy|bus jam|puzzle)\b).*(\blife (sim(ulator)?|game|roleplay)\b|\b(bus|truck|car|bike|train|flight|driving|vehicles?|tractor|moto|farm) (simulator|sim|driving)\b|\bdriving\b|\boffroad\b|open world|\bgangster\b)/i, cn: /人生模拟|模拟驾驶|驾驶/, portrait: 0.2, control: 0.4, build: 5, meta: 0.5, art: 3, threeD: true, monet: 'IAA', noPropose: true,
    hook: 'Đi lại tự do trong thế giới 3D: lái xe, làm nhiệm vụ, đóng vai một nhân vật.', twists: ['Thu nhỏ thành một công việc duy nhất'] },
  { key: 'coloring', name: 'Jigsaw / Coloring / Art', en: /jigsaw|colou?ring|\bpaint(?!ball)|art puzzle|color by|pixel art|point out/i, cn: /拼图|涂色|填色/, portrait: 1, control: 1, build: 2, meta: 0.5, art: 3, threeD: false, monet: 'IAA + subscription',
    hook: 'Ghép tranh/tô màu thư giãn.', twists: ['Tranh kể chuyện theo chương', 'Ghép tranh để trang trí nhà'] },
  { key: 'brain', name: 'Brain / Trick / IQ', en: /\bbrain|\biq\b|tricky|\btrick|riddle|\bdop\b|genius|think/i, cn: /脑洞|烧脑|智力|脑筋/, portrait: 1, control: 0.9, build: 3, meta: 0.4, art: 2, threeD: false, monet: 'IAA',
    hook: 'Câu đố mẹo, đánh lừa tư duy, mỗi màn một ý tưởng.', twists: ['Câu đố theo câu chuyện nhân vật', 'Cập nhật màn theo trend mạng xã hội'] },
  { key: 'solitaire', name: 'Solitaire / bài', en: /solitaire|spider|klondike|tripeaks|freecell|\bcards?\b|patience/i, cn: /纸牌|接龙/, portrait: 1, control: 1, build: 2, meta: 0.6, art: 1, threeD: false, monet: 'IAA + hybrid',
    hook: 'Xếp bài theo luật quen thuộc.', twists: ['Solitaire + trang trí/du lịch', 'Solitaire + RPG'] },
  { key: 'casino', name: 'Dice / Board / Coin (casual-casino)', en: /coin master|\bdice\b|monopoly|\bslots?\b|bingo|board adventure|ludo/i, cn: /大富翁|骰子/, portrait: 1, control: 1, build: 4, meta: 0.9, art: 3, threeD: false, monet: 'IAP (live ops nặng)',
    hook: 'Gieo xúc xắc/quay để nhận tài nguyên, xây và tấn công làng.', twists: ['Gieo xúc xắc kết hợp puzzle', 'Sự kiện xã hội nhỏ cho bạn bè'] },
];

export function mechanicsOf(enText = '', cnText = '') {
  const out = [];
  for (const m of MECHANICS) if ((enText && m.en.test(enText)) || (cnText && m.cn && m.cn.test(cnText))) out.push(m.key);
  return out;
}
// Từ trong tên hay trùng nghĩa khác (candy, traffic, paint…). Nhóm này chỉ được tính khi game đúng là dòng nhẹ nhàng.
const LOOSE = new Set(['arrow', 'screw', 'yarn', 'goodsort', 'tidy', 'hole', 'jam', 'colorsort', 'tile', 'block', 'merge', 'match3', 'number', 'find', 'draw', 'coloring', 'brain', 'solitaire']);
const RPG_WORD = /\brpg\b|\bdungeon|\bhero(es)?\b|\bknights?\b|\bbattle\b/i;
const PUZZLE_HINT = /puzzle|\bword|trivia|\bboard|\bcard/i;
const HARD_GENRE = /action|racing|sports|strateg|role.?playing|casino|music/i;
const SIM_OK = new Set(['tidy', 'goodsort', 'merge']); // store hay xếp game dọn dẹp, xếp hàng vào Simulation

/**
 * Cơ chế của một game. AI đã đọc mô tả thì tin nhãn AI; chưa có hoặc AI không xếp được thì mới đoán theo tên.
 * @param {object} labels ai-mechanics.json: { "store:id": [khoá cơ chế] }
 * @param {object} apps apps.json
 * @param {object[]} newGames newgames.json → items
 * @returns {(key: string, title: string) => string[]}
 */
export function mechResolver(labels, apps, newGames = []) {
  const genre = new Map(newGames.map((x) => [x.key, x.genre || '']));
  for (const [k, a] of Object.entries(apps)) if (!a.ng) genre.set(k, [a.g, a.gn, ...(a.gs || [])].filter(Boolean).join(' '));
  return (key, title) => {
    const ai = labels[key];
    const byName = mechanicsOf(title || '');
    // AI chỉ chọn thao tác chính nên hay bỏ sót game lai puzzle + RPG; tên ghi rõ thì giữ thêm
    if (ai?.length) return byName.includes('pathrpg') && !ai.includes('pathrpg') && RPG_WORD.test(title) ? [...ai, 'pathrpg'] : ai;
    const hint = `${genre.get(key) || ''} ${title || ''}`.replace(/_/g, ' ');
    if (PUZZLE_HINT.test(hint)) return byName;
    // AI đã xem mà không thấy cơ chế nào, hoặc store xếp vào thể loại khác hẳn: bỏ cách đoán theo từ dễ nhầm
    if (ai || HARD_GENRE.test(hint)) return byName.filter((m) => !LOOSE.has(m));
    return /simulat/i.test(hint) ? byName.filter((m) => !LOOSE.has(m) || SIM_OK.has(m)) : byName;
  };
}
export const feasibility = (m) => Math.round(((m.portrait + m.control + (6 - m.build) / 5 + m.meta) / 4) * 100);
