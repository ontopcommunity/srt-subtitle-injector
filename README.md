# SRT Subtitle Injector

Chèn file phụ đề `.srt` (hoặc `.vtt`) vào video đang phát trên bất kỳ website nào, chạy trực tiếp từ console của DevTools — không cần cài extension.

## Chạy nhanh — bản gộp 1 file duy nhất (phụ đề + chặn chuyển hướng)

```js
fetch('https://raw.githubusercontent.com/ontopcommunity/srt-subtitle-injector/main/all-in-one.js?v='+Date.now(),{cache:'no-store'}).then(r => r.text()).then(t => eval(t))
```

`all-in-one.js` chứa cả hai: SRT Subtitle Injector (bảng điều khiển góc phải) + Redirect Blocker (huy hiệu góc trái dưới, bấm để BẬT/TẮT). Chỉ muốn phụ đề, không chặn chuyển hướng thì dùng file riêng:

```js
fetch('https://raw.githubusercontent.com/ontopcommunity/srt-subtitle-injector/main/subtitle-injector.js?v='+Date.now(),{cache:'no-store'}).then(r => r.text()).then(t => eval(t))
```

> Vì file raw trên GitHub trả về dạng `text/plain` nên không nhúng bằng thẻ `<script src>` được — phải tải về rồi `eval` như trên. Chạy lại lệnh bất cứ lúc nào để reset sạch (bản cũ tự gỡ trước khi chạy mới).

## Cách dùng

1. Mở trang có video, mở DevTools (`F12` hoặc `Ctrl+Shift+J`), dán dòng lệnh trên vào console, Enter.
2. Bảng điều khiển hiện ở góc phải màn hình. Chọn file `.srt` **1 lần duy nhất** — file được lưu sẵn trong máy, lần sau chạy lệnh là có sẵn, không cần chọn lại (cũng có thể dán link `.srt` hoặc kéo-thả file vào bảng).
3. Bấm **▶ Bắt đầu** — tool quét video đang chạy 1 lần duy nhất, chèn phụ đề vào rồi ngừng quét hẳn. Phụ đề tự hiện theo đúng thời gian trong file, bám theo video kể cả khi xem fullscreen. Nút là **1 nút đổi trạng thái**: bấm xong thành **⏸ Dừng** (đang chạy), bấm nữa thì dừng. Chưa có phụ đề thì bấm không chạy mà bảng báo rõ + cuộn tới khung tìm phụ đề. Đã chọn khung iframe mà không có video trực tiếp thì bấm **Bắt đầu** sẽ chạy phụ đề ngay ở trang chính, lớp nằm trên khung player, theo đồng hồ (bấm cùng lúc bấm play; lệch thì chỉnh ±1s/±5s).

## Tự chuyển sang tab video

Khi chạy lệnh trên trang có video nằm trong khung player (không có video trực tiếp), tool hiện **popup giữa màn hình, đếm ngược 10 giây** rồi tự mở tab video — sang tab mới, chạy lại lệnh 1 dòng rồi bấm **Bắt đầu** là phụ đề chạy theo video. Popup ghi rõ video nằm trong khung nên phụ đề không chạy được ở trang này, và dặn chạy lại lệnh sau khi chuyển tab.

- Bấm **"Chuyển ngay"** để chuyển luôn không cần đợi; bấm **"Hủy"** để ở lại trang này (dùng đồng hồ hoặc thay player như cũ).
- Trình duyệt chỉ cho mở tab trong cú bấm thật nên nếu hết 10 giây mà mở bị chặn thì popup giữ lại và báo rõ để bấm **"Chuyển ngay"**.
- Lưu ý: phải mở tab từ trang đang nhúng — mở tab bằng tay (dán link) thì player có thể không trả link video.

Nút **⏯** trong bảng để tạm dừng / tiếp tục video đang chạy.

## Tìm phụ đề trên SubtitleCat — không cần tải file về máy

Trong bảng có khung **"🔍 Tìm phụ đề (SubtitleCat)"**:

1. Gõ tên phim (vd `SONE-567`) → bấm **Tìm** (hoặc Enter) → hiện list kết quả.
2. Bấm 1 kết quả → hiện list ngôn ngữ (tiếng Việt lên đầu, rồi English, rồi các tiếng khác).
3. Bấm 1 ngôn ngữ → file `.srt` được tải về và **chạy phụ đề luôn** (đồng thời lưu sẵn trong máy như file tự chọn).

Vì subtitlecat.com chặn đọc từ web khác (CORS) và nhiều trang xem phim chặn luôn kết nối ra ngoài bằng CSP, script tải qua shop ontopdz.shop bằng 3 đường đua nhau: fetch thẳng proxy riêng (/api/subtitle-proxy — tải hộ bằng server, không giới hạn lượt), iframe cầu nối (/subtitle-bridge — qua được CSP connect-src), thẻ script JSONP (qua được cả frame-src). Cả ba rớt mới đua các đường công cộng: r.jina.ai (trang HTML), api.cors.lol / allorigins / codetabs (file .srt) — đường nào trả về nội dung đúng trước thì lấy ngay (thường 2–3 giây), trang báo lỗi bị loại. Nếu tất cả đều bận, bảng báo rõ lý do từng đường kèm CSP của trang, đợi 1 phút rồi bấm Tìm lại.

## Chặn quảng cáo nhảy trang

Mặc định **BẬT** (tick "Chặn quảng cáo nhảy trang" trong bảng):

- Chặn cửa sổ bật ra (`window.open`) — quảng cáo popunder không mở được tab mới.
- Chặn bấm vào link quảng cáo sang web khác.
- Hỏi trước khi trang tự nhảy đi (trình duyệt hiện bảng "Rời khỏi trang?").

Nút "Mở tab player" vẫn mở được bình thường. Muốn duyệt web bình thường thì bỏ tick.

## Redirect Blocker — chặn chuyển hướng siêu cấp (script riêng)

Script riêng `redirect-blocker.js`: dán 1 dòng vào console là trang bị "đóng đinh", mọi cố gắng chuyển hướng từ trong trang đều bị chặn và ghi log (console + đếm số lần chặn trên huy hiệu góc trái dưới, bấm huy hiệu để BẬT/TẮT):

```js
fetch('https://raw.githubusercontent.com/ontopcommunity/srt-subtitle-injector/main/redirect-blocker.js?v='+Date.now(),{cache:'no-store'}).then(r => r.text()).then(t => eval(t))
```

Chặn được: `location.href/assign/replace/reload`, bấm link (kể cả middle-click), submit form + `form.submit()`, `window.open`, `<meta refresh>`, `history.pushState/back/forward/go`, service worker chuyển hướng ngầm, và lớp cuối `beforeunload` hỏi "Ở lại?" nếu còn đường lọt. Nhảy neo `#mục` trong trang và tải file vẫn cho qua. Giới hạn thật của trình duyệt: redirect HTTP từ server ngay khi tải trang lần đầu và người dùng tự gõ địa chỉ thì script trong trang không chặn được.

## Chọn video bằng cách bấm vào nó

Bấm nút **"🎯 Chọn video"** trong bảng → bảng **ẩn ngay**, toàn màn hình là web để nhận diện (bảng che mất video là hay bị lỗi không chọn được). Di chuột lên video đang phát (nó viền xanh) → bấm vào video để lưu lại làm video mục tiêu. Trên điện thoại thì chạm thẳng vào khung video — script tự nhận diện element tại điểm chạm, bấm đúng mảng chứa video (kể cả bấm vào lớp phủ nút bấm/quảng cáo trên mặt video) là lấy video đó và bám theo thời gian của nó luôn. Bấm vào khung player (iframe) thì lưu khung đó. Hủy bằng nút nổi ở cuối màn hình ("Đang chọn video — bấm đây để hủy") hoặc phím Esc. Lần sau chạy lệnh, video/khung đã lưu được dùng luôn, khỏi quét lại.

## Video nằm trong iframe (player nhúng)

Nhiều web phim nhúng player kiểu này:

```html
<div id="player-wrapper"><iframe src="https://e.streamforester.name/videos/.../play?..."></iframe></div>
```

Trang chính **không đọc được giờ phát** của video trong iframe khác origin, và player cũng không gửi giờ ra ngoài (đã đọc code player JW 8.38.10: không có `postMessage` nào). Có 2 cách chạy:

1. **Thay player (khớp 100%, tua thoải mái — khuyên dùng):** chọn khung trong dropdown **"Video/Khung"** rồi bấm **"▶ Thay player (khớp 100%)"** — tool lấy link HLS gốc của video qua proxy trên shop rồi tạo `<video>` thật thế chỗ iframe trong trang. Phụ đề gắn vào video thật nên bám đúng giờ video: tua tới đâu là đúng đoạn phụ đề tới đó, không cần đồng hồ riêng. Chỉ Safari (iPhone/Mac) phát được HLS gốc — Chrome bị host video chặn nên không tải được playlist (bấm nút sẽ báo rõ). Video thay ra bắt đầu từ 0, quảng cáo của player gốc không còn; bấm **"Khôi phục player"** để về lại player cũ.
2. **Đồng hồ (mọi trình duyệt):** bấm **Bắt đầu cùng lúc bấm play** trên video — phụ đề là **lớp nằm trên khung player ở trang chính**, chạy theo đồng hồ riêng. Lệch thì chỉnh bằng hàng **"Đồng hồ"** trong bảng (±1s/±5s, ↺ về 0:00); bấm **Dừng** thì đồng hồ đứng theo, bấm **Bắt đầu** lại thì tiếp tục từ chỗ cũ.

Nút **"Quét lại"** quét **hết iframe còn hiện trên trang** (chỉ bỏ khung 0×0, xếp hạng giống player lên đầu); dropdown **"Video/Khung"** liệt kê cả video trực tiếp lẫn các khung (Khung 1, Khung 2...), nhiều cái thì chọn trong đó. Bảng dài hơn màn hình thì lướt ngay trong bảng (tiêu đề vẫn đứng yên). Chạy lệnh trên trang có video trong khung thì tool tự mở tab video sau 10 giây (popup đếm ngược giữa màn hình) — xem mục **Tự chuyển sang tab video** ở trên. Nút **"Mở tab player"** trong bảng cũng mở tab đó bất cứ lúc nào.

Lưu ý: file `.srt` lưu theo host của player — chọn 1 lần cho mỗi host là xong.

## Siêu tối ưu (bật mặc định, tắt được trong bảng)

- **Hẹn giờ đúng mốc đổi câu:** giữa 2 câu phụ đề CPU nghỉ hoàn toàn — không vòng lặp, không interval quét, không `requestAnimationFrame`. Tìm câu bằng binary search, chỉ ghi DOM khi câu thật sự đổi, lớp phụ đề có lớp vẽ riêng (`contain` + `translateZ(0)`) nên đổi câu không vẽ lại trang/video. Tua đến đâu phụ đề bay đến đó ngay lập tức.
- **Tạm dừng mọi video/audio khác trên trang**, chỉ giữ video đang xem; **đóng băng animation của trang** (banner/quảng cáo nhấp nháy là nguồn lag chính).
- **Parse nhẹ:** file `.srt` vài nghìn câu parse trong vài ms; trang SubtitleCat bóc bằng regex thay vì DOMParser cả trang ~500KB; lưu file/cài đặt lúc trình duyệt rảnh.
- **Phụ đề tự hồi phục:** player gỡ lớp phủ/thay thẻ video thì tự gắn lại; chạy lại lệnh hay tải lại trang lúc đang chạy dở thì tự nối tiếp đúng chỗ cũ, không mất phụ đề.
- Dòng trạng thái cập nhật tối đa 1 lần/giây.

## Chỉnh được gì trong bảng điều khiển

| Mục | Chức năng |
|---|---|
| ▶ Bắt đầu / ⏸ Dừng (1 nút đổi trạng thái) | Quét video 1 lần rồi chạy / dừng hẳn; chưa có phụ đề thì báo rõ; đã chọn khung iframe thì chạy phụ đề trên khung theo đồng hồ |
| ▶ Thay player (khớp 100%) | Thế iframe bằng video gốc (HLS) — phụ đề khớp 100% theo giờ video, tua thoải mái; chỉ Safari phát được, Chrome sẽ báo rõ |
| Video | Chọn video nếu trang có nhiều video, nút Quét lại để tìm video mới mở |
| File .srt | Chọn file `.srt` / `.vtt` trên máy (lưu sẵn, lần sau khỏi chọn lại) |
| Link .srt | Tải phụ đề từ link (web nào chặn CORS thì tải file về rồi chọn file) |
| Cỡ chữ | 12–64px |
| Vị trí | Khoảng cách từ đáy video (0–40% chiều cao video) |
| Lệch giờ | Đồng bộ phụ đề sớm/trễ hơn video (±10s, chỉnh nhanh ±0.5s) |
| Màu chữ / Nền đen / Căn lề / Chữ đậm | Tuỳ biến hiển thị |
| Hiện phụ đề | Bật/tắt phụ đề mà không gỡ công cụ |
| Siêu tối ưu | Tắt hiệu ứng trang + dừng video khác (bật mặc định) |

Cài đặt + file `.srt` được lưu trong `localStorage` nên lần sau chạy lại vẫn giữ nguyên. Bấm `✕` để gỡ sạch công cụ khỏi trang.

## File mẫu `.srt`

```
1
00:00:12,930 --> 00:00:14,590
Gần đây tôi đã suy nghĩ về điều này rất nhiều.

2
00:00:15,570 --> 00:00:17,010
Thời gian yêu thích của nhân loại
```

## Lưu ý

- Code chạy hoàn toàn trên trình duyệt của bạn, không gửi dữ liệu đi đâu.
- File `.srt` quá lớn (> ~4MB) vẫn chạy được nhưng không lưu sẵn được (giới hạn `localStorage`).
- Một số web chặn `eval` (CSP nghiêm ngặt) — nếu console báo lỗi về CSP, thử chạy trên tab ẩn danh hoặc trang khác.
- File duy nhất: [`subtitle-injector.js`](subtitle-injector.js).
