# Chart Tracker

Công cụ theo dõi bảng xếp hạng game Google Play & App Store, thiên về nghiên cứu game puzzle/casual, idle và mô phỏng.
Một crawler Node.js chạy mỗi ngày trên **GitHub Actions**, lưu dữ liệu dạng JSON và đưa giao diện web tĩnh lên **GitHub Pages**. Không cần máy chủ, không tốn phí.

## Có gì

| Trang | Nội dung | Nguồn |
|---|---|---|
| Hôm nay › Báo cáo | Thay đổi thật sự trong ngày (không có gì thì nói rõ), 3 game chơi thử kèm câu hỏi riêng, 1–2 **hướng nên thử của tuần** (đọc mô tả, ảnh store, đánh giá của 3 game tham chiếu), chấm lại gợi ý cũ sau 7 và 14 ngày. Xem lại được ngày cũ | (tổng hợp từ mọi nguồn) |
| Hôm nay › Biến động | Game tăng / giảm hạng, mới vào top 50, cơ chế đang lên trong top 100. Chọn được ngày | Google Play + App Store |
| Khám phá › Thể loại, Cơ chế | Biểu đồ bong bóng (số studio đang làm × tỉ lệ game mới tăng mạnh), bảng điểm, hướng lai, trang chi tiết từng cơ chế | (tổng hợp từ mọi nguồn) |
| Bảng xếp hạng | Bảng đầy đủ theo store / danh mục / quốc gia, đường hạng, số ngày trong bảng | Google Play + App Store |
| Nhà phát hành | Danh sách NPH theo dõi (`config/publishers.json`), game mới họ vừa đưa lên store (kể cả chưa vào chart); thống kê NPH từ chart | Google Play developer + iTunes lookup |
| Tin chọn lọc | Tin RSS được chấm mức liên quan (thể loại puzzle / idle / mô phỏng, số liệu thị trường, quảng cáo, kiếm tiền, chính sách store); tin không đủ điểm bị bỏ, tối đa 5 tin nên đọc | PocketGamer.biz, MobileGamer.biz, GamesIndustry.biz, Game Developer, Deconstructor of Fun, GameDev Reports |
| Game mới | Quét gần 60 từ khoá thể loại (puzzle, idle/mô phỏng) trên từng store + "game tương tự" của Google Play; tốc độ lượt cài, đà tăng (phân vị); **kiểu game đang bị clone** | Google Play search/similar + iTunes Search API |
| Quảng cáo | Kho quảng cáo chung, chấm điểm theo số ngày chạy / thứ tự hiển thị / bản nhân / nền tảng; xem video. Trang chi tiết game có các quảng cáo đã thu thập + link tra nhanh TikTok Top Ads, TikTok/Meta/Google/Apple Ad Library, Sensor Tower, AppGrowing | Apple Ad Repository (API chính thức), Google Ads Transparency, Meta Ad Library (cần `META_TOKEN`), TikTok Commercial Content API (cần được duyệt) |
| Playable | Playable ad HTML5 **chơi thử ngay trên trang** (xoay ngang/dọc, chơi lại), khớp với game trong chart; video gameplay | Showcase công khai của Playable Factory, Playin, Playturbo, MarketJS… ; YouTube (tuỳ chọn) |
| Trung Quốc | Bảng tổng hợp gộp mọi nguồn, game mới, puzzle, từng bảng, tin ngành TQ; **dịch tiếng Việt** | WeChat/Douyin mini game (bảng công khai của 引力引擎), TapTap, App Store TQ, Tencent 应用宝, Xiaomi |
| Steam | Bán chạy tuần (số tuần trên bảng, hạng tuần trước), mới & thịnh hành, sắp ra mắt, nhiều người chơi; bảng riêng cho Puzzle, Idler, Incremental, Management; lọc tag, trailer | Steam Web API |

Theo dõi 5 quốc gia (Mỹ, Việt Nam, Ấn Độ, Brazil, Anh) × danh mục Tất cả / Puzzle / Casual / Arcade (chỉ Google Play) / Simulation × Top miễn phí / Top doanh thu = 90 bảng mỗi ngày, mỗi bảng 200 hạng, lưu 120 ngày.

Kiểu game (Sort/Tidy, Screw, Tile match, Merge…) được **đoán theo tên game**, sửa luật trong `site/genre.js`.

### Báo cáo và hướng của tuần

- Danh sách cơ chế, cách nhận diện theo tên game và **hồ sơ khả thi** (hợp màn hình dọc, độ đơn giản điều khiển, độ khó làm một mình, hợp meta loop) nằm trong `crawler/mechanics.js`. Đây là ước lượng chủ quan, sửa theo kinh nghiệm của bạn. Game mà AI đã đọc mô tả (`ai-mechanics.json`) thì theo nhãn AI, chỉ đoán theo tên khi chưa có nhãn (`mechResolver`).
- Trọng số điểm nằm trong `crawler/report.js`. Điểm "đang lên" cần vài ngày lịch sử mới chính xác.
- Hướng của tuần (`crawler/insight.js`) đổi mỗi thứ Hai, mỗi nhóm trong `FOCUS_GROUPS` (`crawler/config.js`) một hướng, lưu ở `data/reports/focus.json`. Phần phân tích và câu hỏi chơi thử cần secret `GEMINI_API_KEY` (miễn phí tại aistudio.google.com) hoặc `ANTHROPIC_API_KEY`; không có thì vẫn hiện số liệu, ảnh và đánh giá. Đổi model bằng biến repo `AI_MODEL`, mô tả người đọc: `DEV_PROFILE`.
- Chấm gợi ý cũ: so tốc độ tăng của game sau 7 / 14 ngày với lúc gợi ý, đặt cạnh mức chung của game mới. App Store chỉ tính khi hai lần đo cùng một nước.
- Từ khoá và điểm lọc tin: `NEWS_TOPICS` trong `crawler/extras.js`.

### Theo dõi nhà phát hành

Mở một game bất kỳ → bấm **"+ Theo dõi nhà phát hành"**. Nút này mở một issue GitHub đã điền sẵn tiêu đề; bấm *Submit* là workflow `follow.yml` tự thêm vào `config/publishers.json` và đóng issue (chỉ chủ repo mới thêm được). Lần lấy đầu tiên của một tài khoản chỉ ghi nhận danh sách gốc; game ra sau đó mới được tính là "mới". Cũng có thể sửa tay `config/publishers.json`.

## Các công cụ (bản mở rộng)

Menu có 5 mục, mỗi mục có vài trang con ở đầu trang: **Hôm nay** (Báo cáo, Biến động, Tin chọn lọc) · **Khám phá** (Thể loại, Cơ chế, Game mới) · **Bảng xếp hạng** (Mobile, Trung Quốc, Steam) · **Đối thủ** (Quảng cáo, Playable & video, Đánh giá, Nhà phát hành) · **Của tôi** (Theo dõi, So sánh, Sổ ý tưởng). Tình trạng nguồn nằm ở cuối menu.

- **Theo dõi game**: mở một game → "☆ Theo dõi game" (lưu trên trình duyệt). Bấm thêm "🔔 Nhận cảnh báo" để lưu vào `config/watchlist.json` (qua issue, giống theo dõi NPH) → có cảnh báo hằng ngày khi game tăng/giảm hạng, vào/rời bảng.
- **So sánh**: "⇄ So sánh" tối đa 3 game: hạng, rating, lượt cài, đánh giá mới/ngày, ước lượng lượt tải/ngày (thô), quảng cáo, người chơi nói gì, biểu đồ hạng.
- **Đánh giá người chơi**: crawler lấy review mới của game đang theo dõi, game tăng hạng mạnh và game mới nóng (làm mới mỗi 3 ngày). Có key AI thì tóm tắt thích / chê / mong muốn / cơ hội cho game cạnh tranh.
- **Người chơi viết gì** (trong hộp chi tiết game): review mới nhất, lọc theo chê / khen, kèm tỉ lệ sao và chủ đề hay nhắc tới. Có cho Google Play, App Store và Steam. Mỗi ngày lấy tối đa 1800 game mobile, mỗi game làm mới sau 7 ngày; game chưa tới lượt thì ghi rõ là chưa có.
- **Cơ chế gameplay**: trang chi tiết từng cơ chế: xu hướng theo ngày, game tiêu biểu, game mới, quảng cáo, playable.
- **Cá nhân hoá**: "Hồ sơ của bạn" ở cuối menu (khả năng art, 2D/3D, thời gian prototype, cơ chế thích / ẩn). Lưu trên trình duyệt.
- **Sổ ý tưởng**: lưu concept từ báo cáo, ghi core/meta loop, trạng thái (ý tưởng → prototype → test → làm tiếp / bỏ), xuất/nhập JSON. Lưu trên trình duyệt, nên xuất JSON để sao lưu.
- **Tình trạng nguồn**: chia theo đang lỗi / lấy thiếu / cần bạn xử lý / chạy tốt.
- **AI (tuỳ chọn, `GEMINI_API_KEY` miễn phí)**: phân tích hướng của tuần, câu hỏi chơi thử, phân loại cơ chế chính xác hơn (đọc mô tả store), tóm tắt review, chọn tối đa 5 tin nên đọc.
- Icon game được lưu về dữ liệu (không phụ thuộc link store); playable chưa có ảnh được chụp tự động.
- Giao diện sáng / tối (nút 🌓), dùng được trên điện thoại.

### Thông báo hằng ngày (Telegram / email)

Mỗi sáng sau khi crawl xong: thay đổi trong ngày, 3 game chơi thử, hướng của tuần, kết quả chấm gợi ý cũ, game đang theo dõi tăng/giảm hạng, NPH theo dõi vừa ra game, cơ chế đang ghim (`config/profile.json` → `pins`), nguồn lỗi từ 2 ngày liền.

**Telegram** (khuyên dùng):
1. Trong Telegram, nhắn **@BotFather** → `/newbot` → đặt tên → nhận **token**.
2. Nhắn một tin bất kỳ cho bot vừa tạo, rồi mở `https://api.telegram.org/bot<TOKEN>/getUpdates` trên trình duyệt, tìm `"chat":{"id": ...}` → đó là **chat id**.
3. Thêm secret `TELEGRAM_BOT_TOKEN` và `TELEGRAM_CHAT_ID`.

**Email** (ví dụ Gmail): bật xác minh 2 bước → tạo **App password** (myaccount.google.com/apppasswords) → thêm secret `SMTP_HOST` = `smtp.gmail.com`, `SMTP_PORT` = `465`, `SMTP_USER` = địa chỉ Gmail, `SMTP_PASS` = app password, `MAIL_TO` = email nhận.

### Rating và lượt cài khác trang store?

- **Rating** trên Google Play được tính riêng cho từng nước (App Store thì cả số đánh giá cũng riêng). Web lấy ở **Mỹ** cho mọi game; game không phát hành ở Mỹ mới dùng nước khác, và luôn ghi rõ nước cạnh rating. Nút "Mở trên store" mở đúng nước đó.
- **Lượt cài**: Google Play chỉ hiện mốc làm tròn (vd 1M+); web dùng số chi tiết có trong mã trang (vd ≈3.6M).
- Game cũ được làm mới 14 ngày một lần, nên số có thể chậm vài ngày; ngày cập nhật ghi cạnh lượt cài.

### Ước lượng lượt tải

"≈ Lượt tải/ngày" = số đánh giá mới mỗi ngày × tỉ lệ lượt cài / đánh giá (trung vị của các game Google Play trong dữ liệu). Chỉ là ước lượng thô để so sánh tương đối, không thay được số liệu của công cụ trả phí. Doanh thu không ước lượng vì không có dữ liệu nền đáng tin.

## Cài đặt (khoảng 5 phút)

1. Tạo repo mới trên GitHub (public để dùng Pages miễn phí) và đẩy toàn bộ thư mục này lên nhánh `main`.
2. Vào **Settings → Pages → Build and deployment → Source** chọn **GitHub Actions**.
3. Vào **Settings → Actions → General → Workflow permissions** chọn **Read and write permissions**.
4. Vào tab **Actions → Crawl & deploy → Run workflow** để chạy lần đầu (lần đầu mất khoảng 20–40 phút vì phải lấy chi tiết của mọi game; các lần sau nhanh hơn).
5. Mở `https://<tên-github>.github.io/<tên-repo>/`.

Sau đó workflow tự chạy mỗi ngày lúc 07:27 giờ Việt Nam (lịch của GitHub có thể trễ vài tiếng; muốn đúng giờ thì dùng dịch vụ hẹn giờ bên ngoài gọi API "Run workflow" – lần chạy theo lịch sẽ tự bỏ qua nếu hôm nay đã cập nhật). Các tab so sánh (tăng hạng, mới vào…) cần **ít nhất 2 ngày** dữ liệu mới có nội dung.

Dữ liệu được lưu ở nhánh `data` (ghi đè mỗi ngày nên repo không phình to).

### Tuỳ chọn: thêm Meta và video YouTube

Thêm trong **Settings → Secrets and variables → Actions → New repository secret**:

- `META_TOKEN`: access token của [Meta Ad Library API](https://www.facebook.com/ads/library/api) (cần xác minh danh tính trên Facebook). API chỉ trả quảng cáo thương mại chạy ở EU, mặc định lấy ở Đức và Pháp (`META_AD_COUNTRIES` trong `crawler/config.js`).
- `YT_API_KEY`: API key YouTube Data API v3 (tạo miễn phí trong Google Cloud Console, hạn mức 10.000 đơn vị/ngày là đủ).

- `TIKTOK_CLIENT_KEY` + `TIKTOK_CLIENT_SECRET`: của dự án được duyệt **TikTok Commercial Content API** (đăng ký tài khoản tại developers.tiktok.com → nộp đơn cho Commercial Content API → khi được duyệt, lấy Client key / Client secret trong trang Research). Chỉ có quảng cáo chạy ở EU/EEA, Thụy Sĩ, Anh.

Không có các secret này: tab Quảng cáo vẫn có Apple + Google; tab Playable vẫn có playable chơi thử, phần video chỉ có nút tìm trên YouTube.

### Chạy crawl trên máy của bạn (IP Việt Nam, giống bản gốc)

Mặc định crawl chạy trên máy chủ GitHub ở Mỹ; một số nguồn Trung Quốc có thể chặn IP này. Để crawl chạy trên máy Windows của bạn (web vẫn do GitHub Pages phục vụ):

1. Cài **Node.js 22** (nodejs.org) và **Git for Windows** (git-scm.com) trên máy.
2. Trên GitHub: **Settings → Actions → Runners → New self-hosted runner → Windows x64**, làm theo các lệnh PowerShell GitHub hiện ra (tạo thư mục `C:\actions-runner`, tải, chạy `config.cmd`). Khi được hỏi *run as service*, chọn **Y** để runner tự chạy nền khi bật máy.
3. Trên GitHub: **Settings → Secrets and variables → Actions → tab Variables → New repository variable**: Name `CRAWL_RUNNER`, Value `self-hosted`.
4. Chạy thử **Actions → Crawl & deploy → Run workflow**.

Muốn quay lại chạy trên máy chủ GitHub: xoá biến `CRAWL_RUNNER`. Nếu máy tắt đúng giờ chạy, lượt crawl sẽ xếp hàng chờ (tối đa 24 giờ) và tự chạy khi máy bật lại.

## Chạy trên máy

```bash
npm install
npm run mock     # tạo dữ liệu GIẢ để xem thử giao diện
npm run build    # gộp site/ + data/ vào dist/
npx serve dist   # mở http://localhost:3000
```

Crawl thật trên máy: `npm run crawl` (cần mạng truy cập được Google Play/App Store). Chỉ chạy một phần: `node crawler/run.js news,steam,china` (các phần: charts, newgames, publishers, news, ads, playables, china, steam, videos, reviews, playerreviews, aimech, icons, report, notify).

## Tuỳ chỉnh

- Quốc gia, danh mục, số hạng, số ngày lưu: `crawler/config.js`
- Từ khoá quét game mới (chia nhóm puzzle / idle): `NEWGAME_GROUPS` trong `crawler/config.js`
- Bảng Steam theo tag: `TAG_GROUPS` trong `crawler/steam.js`
- Đổi danh sách cơ chế trong `crawler/mechanics.js` thì tăng `TAXONOMY` trong `crawler/aimech.js` để AI phân loại lại
- Nguồn tin RSS, từ khoá video: `crawler/config.js`
- Luật đoán kiểu game: `site/genre.js`
- Giờ chạy: dòng `cron` trong `.github/workflows/daily.yml` (giờ UTC)

## Cấu trúc

```
crawler/   run.js (điểm vào) · charts.js · details.js · newgames.js · publishers.js · ads.js · playables.js · plthumbs.js
           china.js · steam.js · extras.js (tin, video) · reviews.js · playerreviews.js · aimech.js · ai.js · report.js · brief.js · insight.js · mechanics.js
           icons.js · health.js · notify.js · follow.js · config.js · mock.js · build.js
config/    publishers.json (NPH theo dõi) · watchlist.json (game theo dõi) · profile.json (cơ chế ghim cho cảnh báo)
site/      index.html · app.js · charts.js · genre.js · style.css   (giao diện tĩnh, không cần build)
data/      meta.json · apps.json · history/<quốc gia>.json · news/steam/china/ads/videos.json
```

## Lưu ý

- Google Play không có API chính thức; crawler dùng thư viện `google-play-scraper`. Nếu Google đổi giao diện, phần Google Play có thể lỗi tạm thời cho tới khi thư viện được cập nhật (`npm update google-play-scraper`). App Store dùng RSS / Search API chính thức của Apple nên ổn định hơn.
- TapTap, Tencent 应用宝, Xiaomi, 引力引擎, Google Ads Transparency và các trang showcase playable là dữ liệu công khai trên web nhưng không phải API chính thức, có thể đổi cấu trúc bất cứ lúc nào. Mỗi nguồn chạy độc lập: nguồn lỗi sẽ giữ dữ liệu cũ và hiện trạng thái lỗi trên trang, không làm hỏng các nguồn khác.
- Một số nguồn Trung Quốc có thể chặn IP của máy chủ GitHub (ở Mỹ). Nếu tab Trung Quốc báo lỗi thường xuyên, có thể chạy `node crawler/run.js china` trên máy ở Việt Nam rồi đẩy dữ liệu lên.
- Video Bilibili chỉ có link tìm kiếm (Bilibili chặn truy cập tự động).
- Bản dịch tiếng Việt là máy dịch, có bộ nhớ đệm để không dịch lại.
- Meta Ad Library và TikTok chỉ lấy qua API chính thức; cả hai chỉ có quảng cáo thương mại chạy ở châu Âu. Trang thư viện TikTok công khai dùng cơ chế chống bot nên không lấy tự động.
- Nguồn miễn phí không có dữ liệu mạng quảng cáo trong game (AppLovin, Unity, ironSource, Mintegral) và không có chi tiêu thật; cần công cụ trả phí (Ad Insights, AppGrowing, SocialPeta, Sensor Tower) cho phần này.
- Hãy tôn trọng điều khoản sử dụng của từng nguồn; crawler giới hạn số luồng và chỉ chạy mỗi ngày một lần.
