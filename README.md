# Chart Tracker

Công cụ theo dõi bảng xếp hạng game Google Play & App Store, thiên về nghiên cứu game puzzle/casual.
Một crawler Node.js chạy mỗi ngày trên **GitHub Actions**, lưu dữ liệu dạng JSON và đưa giao diện web tĩnh lên **GitHub Pages**. Không cần máy chủ, không tốn phí.

## Có gì

| Tab | Nội dung | Nguồn |
|---|---|---|
| Tổng quan | Game nổi bật trên nhiều bảng, tăng hạng mạnh, mới vào top 50, rớt hạng. Chọn được ngày cũ | Google Play + App Store |
| Tóm tắt | Tóm tắt từng ngày (xem lại ngày cũ), kiểu game đang lên trong top 100, NPH nổi bật | (tính từ bảng xếp hạng) |
| Báo cáo & đề xuất | Báo cáo tự tạo mỗi ngày (lưu lại để xem ngày cũ, in/lưu PDF): điểm nổi bật, **chấm điểm 23 cơ chế core gameplay** theo tín hiệu chart / game mới / clone / TQ / quảng cáo / Steam, kết hợp độ khả thi khi làm một mình → **top 5 core gameplay đề xuất prototype** (lý do, ví dụ, rủi ro, hướng biến tấu, kế hoạch 2 tuần); tuỳ chọn nhận định AI | (tổng hợp từ mọi nguồn) |
| Bảng xếp hạng | Bảng đầy đủ theo store / danh mục / quốc gia, điểm tổng hợp, số ngày trong bảng, "theo dõi từ" | Google Play + App Store |
| Nhà phát hành | Danh sách NPH theo dõi (`config/publishers.json`), game mới họ vừa đưa lên store (kể cả chưa vào chart); thống kê NPH từ chart | Google Play developer + iTunes lookup |
| Tin ngành | Tin RSS, gắn chủ đề, nhận diện bài nhắc game đang trong chart | PocketGamer.biz, Pocket Gamer, MobileGamer.biz, GamesIndustry.biz, Game Developer, Deconstructor of Fun, GameDev Reports |
| Game mới | Quét 40 từ khoá thể loại trên từng store + "game tương tự" của Google Play; tốc độ lượt cài, đà tăng (phân vị); **kiểu game đang bị clone** | Google Play search/similar + iTunes Search API |
| Quảng cáo | Kho quảng cáo chung, chấm điểm theo số ngày chạy / thứ tự hiển thị / bản nhân / nền tảng; xem video. Trang chi tiết game có các quảng cáo đã thu thập + link tra nhanh TikTok Top Ads, TikTok/Meta/Google/Apple Ad Library, Sensor Tower, AppGrowing | Apple Ad Repository (API chính thức), Google Ads Transparency, Meta Ad Library (cần `META_TOKEN`), TikTok Commercial Content API (cần được duyệt) |
| Playable | Playable ad HTML5 **chơi thử ngay trên trang** (xoay ngang/dọc, chơi lại), khớp với game trong chart; video gameplay | Showcase công khai của Playable Factory, Playin, Playturbo, MarketJS… ; YouTube (tuỳ chọn) |
| Trung Quốc | Bảng tổng hợp gộp mọi nguồn, game mới, puzzle, từng bảng, tin ngành TQ; **dịch tiếng Việt** | WeChat/Douyin mini game (bảng công khai của 引力引擎), TapTap, App Store TQ, Tencent 应用宝, Xiaomi |
| Steam | Bán chạy tuần (số tuần trên bảng, hạng tuần trước), mới & thịnh hành, sắp ra mắt, nhiều người chơi, bản Puzzle; lọc tag, trailer | Steam Web API |

Theo dõi 5 quốc gia (Mỹ, Việt Nam, Ấn Độ, Brazil, Anh) × danh mục Tất cả / Puzzle / Casual / Arcade × Top miễn phí / Top doanh thu = 70 bảng mỗi ngày, mỗi bảng 200 hạng, lưu 120 ngày.

Kiểu game (Sort/Tidy, Screw, Tile match, Merge…) được **đoán theo tên game**, sửa luật trong `site/genre.js`.

### Báo cáo & đề xuất core gameplay

- Danh sách cơ chế, cách nhận diện theo tên game và **hồ sơ khả thi** (hợp màn hình dọc, độ đơn giản điều khiển, độ khó làm một mình, hợp meta loop) nằm trong `crawler/mechanics.js`. Đây là ước lượng chủ quan, sửa theo kinh nghiệm của bạn.
- Trọng số điểm nằm trong `crawler/report.js`. Điểm "đang lên" cần vài ngày lịch sử mới chính xác.
- Nhận định AI (tuỳ chọn): thêm secret `GEMINI_API_KEY` (miễn phí tại aistudio.google.com) hoặc `ANTHROPIC_API_KEY`. Đổi model bằng biến repo `AI_MODEL`. Mô tả người đọc dùng cho AI: `DEV_PROFILE` trong `crawler/config.js`.

### Theo dõi nhà phát hành

Mở một game bất kỳ → bấm **"+ Theo dõi nhà phát hành"**. Nút này mở một issue GitHub đã điền sẵn tiêu đề; bấm *Submit* là workflow `follow.yml` tự thêm vào `config/publishers.json` và đóng issue (chỉ chủ repo mới thêm được). Lần lấy đầu tiên của một tài khoản chỉ ghi nhận danh sách gốc; game ra sau đó mới được tính là "mới". Cũng có thể sửa tay `config/publishers.json`.

## Cài đặt (khoảng 5 phút)

1. Tạo repo mới trên GitHub (public để dùng Pages miễn phí) và đẩy toàn bộ thư mục này lên nhánh `main`.
2. Vào **Settings → Pages → Build and deployment → Source** chọn **GitHub Actions**.
3. Vào **Settings → Actions → General → Workflow permissions** chọn **Read and write permissions**.
4. Vào tab **Actions → Crawl & deploy → Run workflow** để chạy lần đầu (lần đầu mất khoảng 20–40 phút vì phải lấy chi tiết của mọi game; các lần sau nhanh hơn).
5. Mở `https://<tên-github>.github.io/<tên-repo>/`.

Sau đó workflow tự chạy mỗi ngày lúc 08:17 giờ Việt Nam. Các tab so sánh (tăng hạng, mới vào…) cần **ít nhất 2 ngày** dữ liệu mới có nội dung.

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

Crawl thật trên máy: `npm run crawl` (cần mạng truy cập được Google Play/App Store). Chỉ chạy một phần: `node crawler/run.js news,steam,china` (các phần: charts, newgames, publishers, news, ads, playables, china, steam, videos).

## Tuỳ chỉnh

- Quốc gia, danh mục, số hạng, số ngày lưu: `crawler/config.js`
- Nguồn tin RSS, từ khoá video: `crawler/config.js`
- Luật đoán kiểu game: `site/genre.js`
- Giờ chạy: dòng `cron` trong `.github/workflows/daily.yml` (giờ UTC)

## Cấu trúc

```
crawler/   run.js (điểm vào) · charts.js · details.js · newgames.js · publishers.js · ads.js · playables.js
           china.js · steam.js · extras.js (tin, video) · follow.js · config.js · mock.js · build.js
config/    publishers.json (danh sách nhà phát hành theo dõi)
site/      index.html · app.js · genre.js · style.css   (giao diện tĩnh, không cần build)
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
