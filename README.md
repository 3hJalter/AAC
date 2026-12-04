# Chart Tracker

Công cụ theo dõi bảng xếp hạng game Google Play & App Store, thiên về nghiên cứu game puzzle/casual.
Một crawler Node.js chạy mỗi ngày trên **GitHub Actions**, lưu dữ liệu dạng JSON và đưa giao diện web tĩnh lên **GitHub Pages**. Không cần máy chủ, không tốn phí.

## Có gì

| Tab | Nội dung | Nguồn |
|---|---|---|
| Tổng quan | Game nổi bật trên nhiều bảng, tăng hạng mạnh, mới vào top 50, rớt hạng | Google Play + App Store |
| Tóm tắt | Số liệu chính, kiểu game đang lên trong top 100, nhà phát hành nổi bật | (tính từ bảng xếp hạng) |
| Bảng xếp hạng | Bảng đầy đủ theo store / danh mục / quốc gia, điểm tổng hợp, số ngày trong bảng, biểu đồ hạng | Google Play + App Store |
| Nhà phát hành | Gộp tên NPH (bỏ Ltd/LLC/Inc…), số game, lượt tăng hạng, game mới vào | (tính từ bảng xếp hạng) |
| Tin ngành | Tin tổng hợp từ RSS, tự gắn chủ đề | PocketGamer.biz, MobileGamer.biz, GamesIndustry.biz, Game Developer, Deconstructor of Fun |
| Game mới | Game phát hành ≤ 60 ngày, lọc theo quy mô/rating, xếp theo đà tăng (đánh giá mới/ngày) | Chi tiết app trên store |
| Quảng cáo | Quảng cáo Meta của game đang lên + "tín hiệu UA" từ tốc độ tăng đánh giá | Meta Ad Library (tuỳ chọn) |
| Playable | Kho video gameplay của game puzzle đang lên | YouTube Data API (tuỳ chọn) |
| Trung Quốc | Bảng Hot / Đặt trước / Thịnh hành / Bán chạy | TapTap |
| Steam | Bán chạy, mới phát hành, nhiều người chơi, kèm % đánh giá tích cực | Steam Store |

Theo dõi 5 quốc gia (Mỹ, Việt Nam, Ấn Độ, Brazil, Anh) × danh mục Tất cả / Puzzle / Casual / Arcade × Top miễn phí / Top doanh thu = 70 bảng mỗi ngày, mỗi bảng 200 hạng, lưu 120 ngày.

Kiểu game (Sort/Tidy, Screw, Tile match, Merge…) được **đoán theo tên game**, sửa luật trong `site/genre.js`.

## Cài đặt (khoảng 5 phút)

1. Tạo repo mới trên GitHub (public để dùng Pages miễn phí) và đẩy toàn bộ thư mục này lên nhánh `main`.
2. Vào **Settings → Pages → Build and deployment → Source** chọn **GitHub Actions**.
3. Vào **Settings → Actions → General → Workflow permissions** chọn **Read and write permissions**.
4. Vào tab **Actions → Crawl & deploy → Run workflow** để chạy lần đầu (mất khoảng 10–20 phút vì phải lấy chi tiết của mọi game).
5. Mở `https://<tên-github>.github.io/<tên-repo>/`.

Sau đó workflow tự chạy mỗi ngày lúc 08:17 giờ Việt Nam. Các tab so sánh (tăng hạng, mới vào…) cần **ít nhất 2 ngày** dữ liệu mới có nội dung.

Dữ liệu được lưu ở nhánh `data` (ghi đè mỗi ngày nên repo không phình to).

### Tuỳ chọn: bật tab Quảng cáo và Playable

Thêm trong **Settings → Secrets and variables → Actions → New repository secret**:

- `META_TOKEN`: access token của [Meta Ad Library API](https://www.facebook.com/ads/library/api) (cần xác minh danh tính trên Facebook). API chỉ trả quảng cáo thương mại chạy ở EU, mặc định lấy ở Đức và Pháp (`META_AD_COUNTRIES` trong `crawler/config.js`).
- `YT_API_KEY`: API key YouTube Data API v3 (tạo miễn phí trong Google Cloud Console, hạn mức 10.000 đơn vị/ngày là đủ).

Không có hai secret này thì hai tab vẫn hoạt động ở chế độ cơ bản (tín hiệu UA từ đà tăng đánh giá, nút tìm video trên YouTube).

## Chạy trên máy

```bash
npm install
npm run mock     # tạo dữ liệu GIẢ để xem thử giao diện
npm run build    # gộp site/ + data/ vào dist/
npx serve dist   # mở http://localhost:3000
```

Crawl thật trên máy: `npm run crawl` (cần mạng truy cập được Google Play/App Store). Chỉ chạy một phần: `node crawler/run.js news,steam,china`.

## Tuỳ chỉnh

- Quốc gia, danh mục, số hạng, số ngày lưu: `crawler/config.js`
- Nguồn tin RSS, từ khoá video: `crawler/config.js`
- Luật đoán kiểu game: `site/genre.js`
- Giờ chạy: dòng `cron` trong `.github/workflows/daily.yml` (giờ UTC)

## Cấu trúc

```
crawler/   run.js (điểm vào) · charts.js · details.js · extras.js · config.js · mock.js · build.js
site/      index.html · app.js · genre.js · style.css   (giao diện tĩnh, không cần build)
data/      meta.json · apps.json · history/<quốc gia>.json · news/steam/china/ads/videos.json
```

## Lưu ý

- Google Play không có API chính thức; crawler dùng thư viện `google-play-scraper`. Nếu Google đổi giao diện, bảng Google Play có thể lỗi tạm thời cho tới khi thư viện được cập nhật (`npm update google-play-scraper`). Bảng App Store dùng RSS chính thức của Apple nên ổn định hơn.
- API TapTap là API web không công khai, có thể thay đổi.
- Hãy tôn trọng điều khoản sử dụng của từng nguồn; crawler đã giới hạn số luồng và chỉ chạy mỗi ngày một lần.
