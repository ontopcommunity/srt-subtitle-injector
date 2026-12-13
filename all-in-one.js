/* ============================================================================
 * ONTOP ALL-IN-ONE — 1 file duy nhất: Phụ đề SRT + Chặn chuyển hướng
 * ----------------------------------------------------------------------------
 * Dán 1 dòng vào console của DevTools:
 *   fetch('https://raw.githubusercontent.com/ontopcommunity/srt-subtitle-injector/main/all-in-one.js?v='+Date.now(),{cache:'no-store'})
 *     .then(r=>r.text()).then(t=>eval(t))
 *
 * Gồm 2 phần chạy chung:
 *   PHẦN 1 — SRT Subtitle Injector: chèn phụ đề .srt vào video, tìm/tải
 *            phụ đề SubtitleCat, siêu tối ưu không lag, tự hồi phục.
 *   PHẦN 2 — Redirect Blocker: chặn tuyệt đối chuyển hướng từ trong trang
 *            (huy hiệu góc trái dưới, bấm để BẬT/TẮT).
 * Chạy lại lệnh bất cứ lúc nào để reset sạch cả hai.
 * ========================================================================== */

/* ============================================================================
 * SRT Subtitle Injector v1.3.1 — chèn phụ đề .srt vào video đang phát
 * ----------------------------------------------------------------------------
 * CÁCH DÙNG (dán 1 dòng vào console của DevTools):
 *   fetch('https://raw.githubusercontent.com/ontopcommunity/srt-subtitle-injector/main/subtitle-injector.js?v='+Date.now(),{cache:'no-store'})
 *     .then(r => r.text()).then(t => eval(t))
 *
 * LUỒNG MỚI:
 *   1. Chọn file .srt 1 lần — file được LƯU SẴN trong máy (localStorage),
 *      lần sau chạy lệnh là có sẵn, không cần chọn lại.
 *   2. Bấm "▶ Bắt đầu" (1 nút đổi trạng thái: chạy rồi thành "⏸ Dừng") —
 *      tool quét video đang chạy 1 lần duy nhất, chèn phụ đề vào rồi NGỪNG
 *      QUÉT hẳn (không còn vòng lặp nào chạy nền). Chưa có phụ đề thì bấm
 *      không chạy mà bảng báo rõ + cuộn tới khung tìm phụ đề. Đã chọn khung
 *      iframe mà không có video trực tiếp thì bấm Bắt đầu sẽ mở tab player
 *      + chép sẵn lệnh để dán vào tab mới (phụ đề phải tìm lại ở tab mới).
 *   3. Phụ đề đồng bộ theo sự kiện của video (timeupdate/seeked), không dùng
 *      requestAnimationFrame: tua đến đâu phụ đề bay đến đó ngay lập tức,
 *      kể cả bấm sang mốc thời gian khác trong video.
 *
 * SIÊU TỐI ƯU (bật mặc định, tắt được trong bảng):
 *   - Hẹn giờ đúng mốc đổi câu tiếp theo: giữa 2 câu CPU nghỉ hoàn toàn —
 *     không vòng lặp, không interval quét, không rAF. Tìm câu bằng binary
 *     search, chỉ ghi DOM khi câu thật sự đổi, lớp phủ có contain + lớp vẽ
 *     riêng nên đổi câu không vẽ lại trang/video.
 *   - Tạm dừng mọi video/audio khác trên trang (chỉ giữ video đang xem),
 *     đóng băng animation của trang (banner/quảng cáo nhấp nháy).
 *   - Parse .srt và bóc trang SubtitleCat bằng regex nhẹ (không DOMParser
 *     cả trang 500KB), lưu file/cài đặt lúc trình duyệt rảnh + debounce.
 *   - Dòng trạng thái chỉ cập nhật tối đa 1 lần/giây.
 *   - Phụ đề tự hồi phục: player gỡ lớp phủ/thay thẻ video thì gắn lại
 *     ngay; chạy lại lệnh hay tải lại trang lúc đang chạy dở thì tự nối
 *     tiếp đúng chỗ cũ (kể cả đồng hồ khung player), không mất phụ đề.
 *
 * VIDEO NẰM TRONG IFRAME (player nhúng kiểu <div id="player-wrapper"><iframe ...>):
 *   Trang chính không đọc được giờ phát của video trong iframe khác origin,
 *   và player cũng không gửi giờ ra ngoài (đã đọc code player JW 8.38.10:
 *   không có postMessage nào) — nên có 2 cách:
 *   Cách 1 — THAY PLAYER (khớp 100%, tua thoải mái, khuyên dùng): bấm
 *   "▶ Thay player (khớp 100%)" — tool lấy link HLS gốc của video qua
 *   proxy cấu hình trên shop ontopdz.shop rồi tạo <video> thật thế chỗ
 *   iframe trong trang; phụ đề gắn vào video thật nên bám đúng giờ video,
 *   tua tới đâu là đúng đoạn phụ đề tới đó. Chỉ Safari (iPhone/Mac) phát
 *   được HLS gốc — Chrome bị host video chặn CORS nên không tải playlist.
 *   Video thay ra bắt đầu từ 0, quảng cáo của player gốc không còn; bấm
 *   "Khôi phục player" để về lại player cũ. Cách 2 — ĐỒNG HỒ (mọi trình
 *   duyệt): bấm Bắt đầu cùng lúc bấm play trên video, phụ đề là lớp nằm
 *   TRÊN khung player, chạy theo đồng hồ riêng; lệch thì chỉnh ±1s/±5s
 *   (hàng "Đồng hồ" trong bảng), Dừng thì đồng hồ đứng theo. Nút "Quét
 *   lại" quét HẾT iframe còn hiện trên trang (chỉ bỏ khung 0×0) rồi xếp
 *   hạng theo độ giống player; dropdown "Video/Khung" liệt kê cả video
 *   trực tiếp lẫn các khung (Khung 1, 2...), nhiều cái thì chọn trong đó.
 *   Chuyển sang tab video: chạy lệnh trên trang có video trong khung thì
 *   tool tự mở tab video sau 10 giây (popup đếm ngược giữa màn hình) —
 *   sang tab mới chạy lại lệnh là phụ đề bám video. (Lưu ý: phải mở tab
 *   từ trang đang nhúng — mở tab bằng tay, không có trang giới thiệu,
 *   thì player có thể không trả link video.)
 *   File .srt lưu theo host của player.
 *
 * TỰ CHUYỂN TAB (khi chạy lệnh trên trang có video trong khung player):
 *   Hiện popup giữa màn hình, đếm ngược 10 giây rồi tự mở tab video —
 *   sang tab mới, chạy lại lệnh 1 dòng rồi bấm Bắt đầu là phụ đề chạy
 *   theo video. Bấm "Chuyển ngay" để chuyển luôn, "Hủy" để ở lại trang
 *   này (dùng đồng hồ / thay player). Trình duyệt chỉ cho mở tab trong
 *   cú bấm thật nên sau 10 giây mà mở bị chặn thì popup giữ lại và báo
 *   rõ để bấm "Chuyển ngay".
 *
 * TÌM PHỤ ĐỀ TRÊN SUBTITLECAT (khung "🔍 Tìm phụ đề" trong bảng):
 *   Gõ tên phim → bấm Tìm → bấm 1 kết quả để xem danh sách ngôn ngữ
 *   (tiếng Việt lên đầu) → bấm 1 ngôn ngữ là tải file .srt về và chạy
 *   phụ đề luôn, không cần tải file về máy trước.
 *   Vì subtitlecat.com chặn đọc từ web khác (CORS) và nhiều trang xem
 *   phim chặn luôn kết nối ra ngoài bằng CSP, script tải qua shop
 *   ontopdz.shop bằng 3 đường đua nhau: fetch thẳng proxy riêng
 *   (/api/subtitle-proxy), iframe cầu nối (/subtitle-bridge, qua được
 *   CSP connect-src), thẻ script JSONP (qua được cả frame-src). Cả ba
 *   rớt mới đua các đường công cộng (r.jina.ai cho trang HTML,
 *   api.cors.lol / allorigins / codetabs cho file .srt), đường nào trả
 *   về nội dung đúng trước thì lấy ngay (thường 2–3 giây), nội dung sai
 *   (trang báo lỗi) bị loại; nếu tất cả đều bận thì báo rõ lý do từng
 *   đường kèm CSP của trang, đợi 1 phút rồi bấm lại.
 *
 * CHẶN QUẢNG CÁO NHẢY TRANG (mặc định BẬT, tắt được bằng tick trong bảng):
 *   Chặn cửa sổ bật ra (window.open), chặn bấm vào link quảng cáo sang
 *   web khác, và hỏi trước khi trang tự nhảy đi (beforeunload). Nút
 *   "Mở tab player" vẫn mở được bình thường. Muốn duyệt web bình thường
 *   thì bỏ tick.
 *
 * CHỌN VIDEO BẰNG CÁCH BẤM VÀO NÓ (nút "🎯 Chọn video" trong bảng):
 *   Bấm nút → panel ẨN NGAY, toàn màn hình là web để nhận diện element
 *   (panel che mất video là hay bị lỗi không chọn được). Di chuột lên video
 *   đang phát (nó viền xanh) → bấm vào video, hoặc chạm thẳng vào khung
 *   video trên điện thoại. Script tự nhận diện element tại điểm bấm: đúng
 *   mảng chứa video (kể cả bấm vào lớp phủ trên mặt video) là lấy video đó
 *   và bám theo thời gian của nó luôn. Bấm vào khung player (iframe) thì
 *   lưu khung đó. Hủy bằng nút nổi "Đang chọn video — bấm đây để hủy" ở
 *   cuối màn hình, hoặc phím Esc. Lần sau chạy lệnh, video/khung đã lưu
 *   được dùng luôn, khỏi quét lại.
 *
 * Chạy lại lệnh bất cứ lúc nào để reset sạch (bản cũ tự gỡ trước khi chạy mới).
 * Không gửi dữ liệu đi đâu. Cài đặt + file .srt lưu trong localStorage.
 * ========================================================================== */
(() => {
  'use strict';

  /* ---------- Dọn bản cũ nếu chạy lại lệnh ---------- */
  if (window.__srtInjector && typeof window.__srtInjector.destroy === 'function') {
    window.__srtInjector.destroy();
  }

  const STORE_KEY = 'srtInjectorSettings';
  const FILE_KEY = 'srtInjectorFile';       // { name, text, savedAt }
  const FILE_MAX = 4000000;                // ~4MB, chừa chỗ cho localStorage (~5MB)
  const RESUME_KEY = 'srtInjectorResume';  // sessionStorage: đang chạy dở thì chạy lại lệnh/tải lại trang là phụ đề tự nối tiếp, không mất
  function saveResume() {
    try {
      sessionStorage.setItem(RESUME_KEY, JSON.stringify({
        iframeMode, clock: getTime(), at: Date.now(),
      }));
    } catch (_) { /* kệ */ }
  }
  function clearResume() {
    try { sessionStorage.removeItem(RESUME_KEY); } catch (_) { /* kệ */ }
  }
  function loadResume() {
    try { return JSON.parse(sessionStorage.getItem(RESUME_KEY) || 'null'); }
    catch (_) { return null; }
  }
  const DEFAULTS = {
    fontSize: 24,        // px
    bottomPct: 8,        // vị trí phụ đề tính từ đáy video (% chiều cao video)
    offsetSec: 0,        // lệch thời gian: + là phụ đề chạy sớm hơn, - là chạy trễ hơn
    color: '#ffffff',
    bgAlpha: 0.55,       // độ đậm nền đen sau chữ (0 = không nền)
    align: 'center',     // left | center | right
    bold: true,
    show: true,
    turbo: true,         // chế độ siêu tối ưu
    adBlock: true,       // chặn quảng cáo nhảy trang (window.open, link ngoài, hỏi trước khi rời trang)
  };

  // Lệnh 1 dòng để chạy lại tool (dùng cho nút "Sao chép lệnh")
  const LOADER = "fetch('https://raw.githubusercontent.com/ontopcommunity/srt-subtitle-injector/main/subtitle-injector.js?v='+Date.now(),{cache:'no-store'}).then(r=>r.text()).then(t=>eval(t))";
  const IN_IFRAME = window.self !== window.top;   // đang chạy trong iframe hay trang chính

  /* ---------- Đọc / lưu cài đặt ---------- */
  let settings = { ...DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') settings = { ...DEFAULTS, ...saved };
  } catch (e) { /* kệ, dùng mặc định */ }
  // Lưu cài đặt có debounce: kéo slider bắn oninput liên tục, ghi
  // localStorage mỗi nhịp sẽ giật trang — gom lại ghi 1 lần sau 250ms.
  let saveSettingsTimer = 0;
  function saveSettings() {
    clearTimeout(saveSettingsTimer);
    saveSettingsTimer = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch (e) { /* kệ */ }
    }, 250);
  }

  /* ---------- Parse file .srt / .vtt ---------- */
  // "00:00:12,930" hoặc "00:00:12.930" -> giây (số thực)
  function parseTime(s) {
    const m = s.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})[,.](\d{1,3})$/);
    if (!m) return null;
    const h = +(m[1] || 0), min = +m[2], sec = +m[3], ms = +m[4].padEnd(3, '0');
    return h * 3600 + min * 60 + sec + ms / 1000;
  }

  // Chỉ giữ lại các thẻ định dạng hay gặp trong .srt, còn lại escape hết (chống HTML lạ)
  function cleanText(raw) {
    let t = raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    t = t.replace(/&lt;(\/?)(i|b|u)&gt;/gi, '<$1$2>');                       // <i> <b> <u>
    t = t.replace(/&lt;font\s+color=["']?([^"'&; ]+)["']?&gt;/gi, '<span style="color:$1">');
    t = t.replace(/&lt;\/font&gt;/gi, '</span>');
    return t;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Trả về mảng [{ start, end, html }] đã sắp xếp theo thời gian.
  // Parse bằng 1 regex quét thẳng (không split/map/filter tạo rác bộ nhớ):
  // file 500KB / vài nghìn câu parse trong vài ms, không khựng trang.
  function parseSRT(text) {
    const cues = [];
    const norm = text.replace(/^\uFEFF/, '')              // bỏ BOM
      .replace(/\r\n?/g, '\n')
      .replace(/^WEBVTT[^\n]*\n(?:\n)?/i, '');             // bỏ header nếu là .vtt
    const re = /((?:\d+:)?\d{1,2}:\d{2}[,.]\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}[,.]\d{1,3})[^\n]*\n([\s\S]*?)(?=\n[ \t]*\n|\s*$)/g;
    let m;
    while ((m = re.exec(norm)) !== null) {
      const start = parseTime(m[1]), end = parseTime(m[2]);
      if (start === null || end === null || end <= start) continue;
      const html = m[3].split('\n').map(l => l.trim()).filter(Boolean).map(cleanText).join('<br>');
      if (html) cues.push({ start, end, html });
    }
    cues.sort((a, b) => a.start - b.start);
    return cues;
  }

  /* ---------- Tìm video đang phát (quét 1 lần, không quét liên tục) ---------- */
  function findVideos() {
    return [...document.querySelectorAll('video')].filter(v => {
      const r = v.getBoundingClientRect();
      return r.width > 50 && r.height > 50 && getComputedStyle(v).visibility !== 'hidden';
    });
  }
  function pickVideo(list) {
    if (!list.length) return null;
    const playing = list.filter(v => !v.paused && v.currentTime > 0);
    const pool = playing.length ? playing : list;
    return pool.sort((a, b) => {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return (rb.width * rb.height) - (ra.width * ra.height);
    })[0];
  }

  // Tìm iframe giống player (video nhúng kiểu <div id="player-wrapper"><iframe ...>).
  // Trang chính không đọc được nội dung iframe khác origin, nên chỉ nhận diện
  // để hướng dẫn user chạy tool TRONG iframe (hoặc mở player ra tab mới).
  // Quét HẾT iframe còn hiện trên trang (chỉ bỏ khung 0×0) rồi xếp hạng theo
  // độ giống player — đảm bảo quét ra được, kể cả iframe nhỏ/lạ; nếu nhiều
  // cái thì user chọn trong dropdown. minScore: chỉ lấy iframe có điểm
  // giống player (dùng cho các chỗ tự hiện nút, tránh nhận nhầm quảng cáo).
  function findPlayerIframes(minScore) {
    const out = [];
    document.querySelectorAll('iframe').forEach(f => {
      const r = f.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;   // bỏ khung không hiện
      const wrap = f.closest('[id*="player"], [class*="player"], [id*="video"], [class*="video"]');
      const src = f.getAttribute('src') || '';
      let host = '', url = '';
      if (src) {
        try {
          const u = new URL(src, location.href);
          host = u.hostname;
          url = u.href;
        } catch (e) { /* kệ */ }
      }
      let score = 0;
      if (wrap) score += 2;                                            // nằm trong khối player
      if (/play|embed|video|player|stream/i.test(src)) score += 1;     // link kiểu player
      if (r.width >= 480 && r.height >= 270) score += 1;              // đủ lớn để xem
      out.push({ el: f, src, url, host, score, w: Math.round(r.width), h: Math.round(r.height) });
    });
    return out
      .filter(p => p.score >= (minScore || 0))
      .sort((a, b) => (b.score - a.score) || ((b.w * b.h) - (a.w * a.h)));
  }

  /* ---------- State ---------- */
  let video = null;
  let cues = [];
  let savedName = '';
  let lastIdx = -1;          // cue đang hiển thị
  let running = false;       // đã bấm Bắt đầu hay chưa
  let scanning = false;      // đang quét tìm video (nút hiện "Đang quét…")
  // Chế độ khung player (không có video trực tiếp): phụ đề là lớp nằm TRÊN
  // khung iframe ở trang chính, chạy theo đồng hồ riêng — player không gửi
  // giờ phát ra ngoài (đã kiểm tra code player JW 8.38.10: không có
  // postMessage nào), nên đồng hồ phải bấm Bắt đầu cùng lúc bấm play,
  // lệch thì chỉnh tay bằng nút ±1s/±5s.
  let iframeMode = false;   // đang chạy phụ đề trên khung player (không video)
  let clockBase = 0;        // mốc giờ phụ đề (giây) lúc đồng hồ chạy lại
  let clockT0 = 0;          // performance.now() lúc đồng hồ chạy lại
  let clockFrozen = null;   // null = đồng hồ đang chạy; số = giờ đang đứng yên
  let clockTimer = null;    // interval 250ms — CHỈ chạy ở chế độ khung player
  let lastFrameRect = '';   // rect khung lần cuối gắn lớp phủ (khỏi ghi DOM thừa)
  // Chế độ THAY PLAYER (khớp 100% theo giờ video, tua thoải mái): lấy link
  // HLS gốc của video qua proxy cấu hình rồi tạo <video> thật thế chỗ
  // iframe trong DOM (iframe bị gỡ thì dừng hẳn, khỏi chồng tiếng). Phụ đề
  // gắn vào <video> thật nên bám theo currentTime + sự kiện seeked — tua
  // tới đâu là đúng đoạn phụ đề tới đó, không cần đồng hồ riêng nữa.
  // Chỉ Safari phát được HLS gốc (Chrome bị host video chặn CORS nên không
  // tải được playlist — hls.js cũng chịu). Proxy cấu hình là route riêng
  // trên shop của user (ontopdz.shop/api/player-config).
  const PROXY_BASE = 'https://ontopdz.shop';
  let nativeVideo = null;   // <video> gốc đang thế chỗ iframe player
  let replacedIframe = null; // iframe gốc đã thay ra (để khôi phục lại)
  let destroyed = false;
  let scanTimer = 0;         // timer quét thử lại (tối đa vài lần rồi dừng hẳn)
  let scanLeft = 0;
  let parentOrigPos = '';
  let parentEl = null;
  let turboStyleEl = null;
  let adBlockOn = false;     // chặn quảng cáo nhảy trang đang bật hay không
  let origOpen = null;       // window.open gốc (để nút "Mở tab player" vẫn mở được)
  let pickMode = false;      // đang ở chế độ bấm chọn video hay không
  let pickHL = null;         // phần tử đang viền xanh khi di chuột chọn video
  let pickedIframe = null;   // iframe player đã lưu bằng cách bấm chọn
  let pickCancelBtn = null;  // nút Hủy nổi khi đang chọn video (panel đã ẩn)

  /* ---------- Lớp phủ phụ đề (bám theo video, kể cả fullscreen) ---------- */
  const overlay = document.createElement('div');
  overlay.id = 'srt-injector-overlay';
  Object.assign(overlay.style, {
    position: 'absolute', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '2147483647', overflow: 'hidden',
    contain: 'layout style paint',   // vẽ phụ đề không kéo theo layout/vẽ lại cả trang
  });

  const subEl = document.createElement('div');
  subEl.id = 'srt-injector-text';
  subEl.style.display = 'none';
  overlay.appendChild(subEl);

  function applySubStyle() {
    Object.assign(subEl.style, {
      position: 'absolute',
      left: '4%', right: '4%',
      bottom: settings.bottomPct + '%',
      textAlign: settings.align,
      fontSize: settings.fontSize + 'px',
      lineHeight: '1.35',
      fontWeight: settings.bold ? '700' : '400',
      fontFamily: 'Arial, Helvetica, sans-serif',
      color: settings.color,
      background: settings.bgAlpha > 0 ? `rgba(0,0,0,${settings.bgAlpha})` : 'transparent',
      padding: settings.bgAlpha > 0 ? '2px 10px' : '0',
      borderRadius: '6px',
      // 1 lớp bóng duy nhất: nhiều lớp text-shadow là thứ vẽ lại đắt nhất
      // mỗi lần đổi câu; nền đen mờ đã đủ tách chữ khỏi video.
      textShadow: '0 1px 2px rgba(0,0,0,.9)',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
      contain: 'content',
      transform: 'translateZ(0)',   // lớp vẽ riêng, đổi câu không vẽ lại video/trang
      // KHÔNG ép display ở đây: chỉnh cài đặt lúc đang chạy mà ẩn mất
      // phụ đề là lỗi cũ — hiện/ẩn do updateSub quyết định duy nhất.
    });
  }
  applySubStyle();

  // Track phụ đề gốc: chỉ bật khi fullscreen chính thẻ <video> (lớp phủ
  // DOM bị trình duyệt giấu trong fullscreen kiểu đó).
  let nativeTrack = null, nativeTrackUrl = '';
  function cueTimeVtt(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor(sec % 3600 / 60)).padStart(2, '0');
    const s2 = (sec % 60).toFixed(3).padStart(6, '0');
    return `${h}:${m}:${s2}`;
  }
  function ensureNativeTrack() {
    if (!video || !cues.length) return null;
    if (nativeTrack && nativeTrack.parentElement === video) return nativeTrack;
    removeNativeTrack();
    const vtt = 'WEBVTT\n\n' + cues.map(c =>
      `${cueTimeVtt(c.start)} --> ${cueTimeVtt(c.end)}\n` +
      c.html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
    ).join('\n\n');
    nativeTrackUrl = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }));
    nativeTrack = document.createElement('track');
    nativeTrack.kind = 'subtitles';
    nativeTrack.label = 'SRT Injector';
    nativeTrack.srclang = 'vi';
    nativeTrack.src = nativeTrackUrl;
    video.appendChild(nativeTrack);
    if (nativeTrack.track) nativeTrack.track.mode = 'hidden';
    return nativeTrack;
  }
  function removeNativeTrack() {
    if (nativeTrack) { nativeTrack.remove(); nativeTrack = null; }
    if (nativeTrackUrl) { URL.revokeObjectURL(nativeTrackUrl); nativeTrackUrl = ''; }
  }
  function syncNativeTrack() {
    const fs = document.fullscreenElement;
    const useNative = !!(running && video && fs === video && cues.length && settings.show);
    if (useNative) {
      const tr = ensureNativeTrack();
      if (tr && tr.track) tr.track.mode = 'showing';
      subEl.style.display = 'none';
    } else if (nativeTrack && nativeTrack.track) {
      nativeTrack.track.mode = 'hidden';
    }
  }

  // Gắn lớp phủ vào thẻ cha của video; nếu đang fullscreen thì gắn vào chính
  // phần tử fullscreen (để phụ đề không bị mất khi xem full màn hình).
  function attachOverlay() {
    if (!video || destroyed) return;
    const fs = document.fullscreenElement;
    // Fullscreen chính thẻ <video>: lớp phủ DOM không hiện được (video
    // không vẽ phần tử con) — chuyển sang track phụ đề gốc của trình
    // duyệt trong onFs. Ở đây chỉ gắn vào thẻ cha như thường.
    const host = (fs && fs !== video && fs.contains(video)) ? fs : video.parentElement;
    if (!host) return;
    if (overlay.parentElement !== host) {
      if (parentEl && parentEl.contains(overlay)) parentEl.removeChild(overlay);
      parentEl = host;
      const cs = getComputedStyle(host);
      if (cs.position === 'static') {
        parentOrigPos = host.style.position || '';
        host.style.position = 'relative';
      }
      host.appendChild(overlay);
    }
  }

  /* ---------- Đồng bộ phụ đề — hẹn giờ đúng mốc đổi câu, không quét vòng ---------- */
  // Tìm câu tại giờ t bằng binary search (file vài nghìn câu vẫn O(log n),
  // tua xa hay ở khoảng trống giữa 2 câu đều không quét tuyến tính).
  function cueIndexAt(t) {
    let lo = 0, hi = cues.length - 1, ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (cues[mid].start <= t) { ans = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    return ans;
  }
  function currentCue(t) {
    if (!cues.length) return -1;
    if (lastIdx >= 0 && lastIdx < cues.length) {
      const c = cues[lastIdx];
      if (t >= c.start && t < c.end) return lastIdx;   // vẫn đang ở câu cũ
    }
    const i = cueIndexAt(t);
    if (i >= 0 && t < cues[i].end) return i;
    return -1;
  }
  // Mốc giờ tiếp theo phụ đề sẽ đổi (cuối câu hiện tại hoặc đầu câu kế).
  function nextCueBoundary(t) {
    const i = cueIndexAt(t);
    if (i >= 0 && t < cues[i].end) return cues[i].end;
    const next = cues[i + 1];
    return next ? next.start : Infinity;
  }

  // Giờ phát hiện tại: video trực tiếp thì lấy giờ thật của video;
  // khung player thì lấy đồng hồ riêng (bấm Bắt đầu cùng lúc bấm play).
  function getTime() {
    if (video) return video.currentTime;
    if (clockFrozen !== null) return clockFrozen;
    return clockBase + (performance.now() - clockT0) / 1000;
  }
  function clockStart(fromT) {
    clockBase = fromT;
    clockT0 = performance.now();
    clockFrozen = null;
  }
  function clockReset() { clockBase = 0; clockT0 = performance.now(); clockFrozen = null; }
  function clockFreeze() {
    if (clockFrozen === null) clockFrozen = getTime();
  }
  function clockNudge(d) {
    const t = Math.max(0, getTime() + d);
    if (clockFrozen !== null) clockFrozen = t;
    else { clockBase = t; clockT0 = performance.now(); }
    lastIdx = -1;
    updateSub();
    updateSyncRow();
  }
  function fmtTime(t) {
    t = Math.max(0, t || 0);
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  // Gắn lớp phủ lên TRÊN khung iframe (ở trang chính, không vào trong iframe):
  // lớp phủ nằm trong thẻ cha của khung, đúng bằng khung hình của khung.
  // Theo khung khi cuộn trang (cùng thẻ cha nên tự đi theo); đổi cỡ thì tính
  // lại ở nhịp đồng hồ + khi resize (chỉ ghi DOM khi rect thật sự đổi).
  function positionIframeOverlay(frameEl) {
    if (!frameEl) return false;
    const host = frameEl.parentElement || document.body;
    if (overlay.parentElement !== host) {
      if (overlay.parentElement) overlay.parentElement.removeChild(overlay);
      parentEl = host;
      const cs = getComputedStyle(host);
      if (cs.position === 'static') {
        parentOrigPos = host.style.position || '';
        host.style.position = 'relative';
      }
      host.appendChild(overlay);
    }
    const r = frameEl.getBoundingClientRect();
    const pr = host.getBoundingClientRect();
    const key = [r.left - pr.left, r.top - pr.top, r.width, r.height].map(Math.round).join(',');
    if (key === lastFrameRect) return true;
    lastFrameRect = key;
    Object.assign(overlay.style, {
      position: 'absolute',
      left: Math.round(r.left - pr.left) + 'px',
      top: Math.round(r.top - pr.top) + 'px',
      right: 'auto', bottom: 'auto',
      width: Math.round(r.width) + 'px', height: Math.round(r.height) + 'px',
      transform: '',
    });
    return true;
  }
  function attachIframeOverlay(frameEl) { lastFrameRect = ''; return positionIframeOverlay(frameEl); }

  // Hẹn giờ đúng mốc đổi câu tiếp theo: giữa 2 mốc, CPU nghỉ hoàn toàn —
  // không interval quét, không rAF. timeupdate của video chỉ là lưới an
  // toàn (tua/đổi tốc độ/pause đều hẹn lại qua sự kiện riêng).
  let cueTimer = 0;
  let lastHtml = '';
  function scheduleCueTimer(t) {
    clearTimeout(cueTimer);
    if (destroyed || !running || !cues.length || !settings.show) return;
    if (video && video.paused) return;   // pause thì playing sẽ hẹn lại
    const boundary = nextCueBoundary(t);
    if (!isFinite(boundary)) return;
    const rate = video ? (video.playbackRate || 1) : 1;
    const delay = Math.min(5000, Math.max(30, ((boundary - t) / rate) * 1000 + 10));
    cueTimer = setTimeout(updateSub, delay);
  }
  // Chỉ ghi DOM khi câu phụ đề thật sự đổi — tua đến đâu bay đến đó ngay.
  // Tự hồi phục: trang/player gỡ mất lớp phủ hay thay thẻ video thì gắn
  // lại ngay, phụ đề không bao giờ "mất tích" giữa chừng.
  function updateSub() {
    if (destroyed || !running || (!video && !iframeMode)) return;
    if (video && !video.isConnected) {
      const v = pickVideo(findVideos());
      if (v && v !== video) setVideo(v);
    }
    if (video && !overlay.isConnected) attachOverlay();
    if (iframeMode && pickedIframe && !overlay.isConnected) attachIframeOverlay(pickedIframe);
    if (!cues.length || !settings.show) {
      if (subEl.style.display !== 'none') subEl.style.display = 'none';
      lastHtml = '';
      updateStatus();
      return;
    }
    const t = getTime() + settings.offsetSec;
    const idx = currentCue(t);
    if (idx >= 0) {
      const html = cues[idx].html;
      if (idx !== lastIdx || html !== lastHtml) {
        subEl.innerHTML = html;
        lastHtml = html;
      }
      if (subEl.style.display !== 'block') subEl.style.display = 'block';
    } else {
      if (subEl.style.display !== 'none') subEl.style.display = 'none';
      lastHtml = '';
    }
    lastIdx = idx;
    scheduleCueTimer(t);
    updateStatus();
  }

  // Các sự kiện của video — đây là toàn bộ "vòng lặp": không rAF, không interval.
  function onTimeUpdate() { updateSub(); }
  function onSeeking() { updateSub(); }    // bấm sang mốc khác -> đổi phụ đề ngay
  function onSeeked() { updateSub(); }
  function onPlaying() { updateSub(); }
  function onPause() { clearTimeout(cueTimer); updateSub(); }
  function onRateChange() { updateSub(); }
  function attachVideoListeners(v) {
    v.addEventListener('timeupdate', onTimeUpdate);
    v.addEventListener('seeking', onSeeking);
    v.addEventListener('seeked', onSeeked);
    v.addEventListener('playing', onPlaying);
    v.addEventListener('pause', onPause);
    v.addEventListener('ratechange', onRateChange);
  }
  function detachVideoListeners(v) {
    v.removeEventListener('timeupdate', onTimeUpdate);
    v.removeEventListener('seeking', onSeeking);
    v.removeEventListener('seeked', onSeeked);
    v.removeEventListener('playing', onPlaying);
    v.removeEventListener('pause', onPause);
    v.removeEventListener('ratechange', onRateChange);
  }

  /* ---------- Siêu tối ưu: cắt mọi thứ trừ video đang phát ---------- */
  // Đóng băng animation của trang (quảng cáo/banner nhấp nháy là nguồn
  // vẽ lại liên tục gây lag nhất) bằng animation-play-state: paused —
  // rẻ hơn hẳn việc ép duration/iteration (cái đó bắt trình duyệt tính
  // lại style toàn trang và làm giao diện nhảy). Transition giữ nguyên
  // để bấm nút/menu của trang vẫn mượt bình thường.
  const TURBO_CSS = [
    '.srt-turbo, .srt-turbo * {',
    '  animation-play-state: paused !important;',
    '  scroll-behavior: auto !important;',
    '}',
    '#srt-injector-panel, #srt-injector-panel *,',
    '#srt-injector-overlay, #srt-injector-overlay * {',
    '  animation-play-state: running !important;',
    '}',
  ].join('\n');

  function applyTurbo(on) {
    const root = document.documentElement;
    if (on) {
      if (!turboStyleEl) {
        turboStyleEl = document.createElement('style');
        turboStyleEl.id = 'srt-turbo-style';
        turboStyleEl.textContent = TURBO_CSS;
        document.head.appendChild(turboStyleEl);
      }
      root.classList.add('srt-turbo');
      // Tạm dừng mọi video/audio khác trên trang, chỉ giữ video đang xem
      // (video quảng cáo chạy nền là nguồn ngốn CPU/GPU âm thầm nhất).
      document.querySelectorAll('video, audio').forEach(v => {
        if (v !== video && !v.paused) { try { v.pause(); } catch (e) { /* kệ */ } }
      });
    } else {
      root.classList.remove('srt-turbo');
      if (turboStyleEl && turboStyleEl.parentElement) {
        turboStyleEl.parentElement.removeChild(turboStyleEl);
        turboStyleEl = null;
      }
    }
  }

  function onKey(e) {
    if (e.key !== 'Escape') return;
    if (pickMode) exitPickMode();
  }

  /* ---------- Chặn quảng cáo nhảy trang ---------- */
  function onAdClick(e) {
    if (!adBlockOn) return;
    const t = e.target;
    if (!t || !t.closest) return;
    const a = t.closest('a[href]');
    if (!a) return;
    try {
      const u = new URL(a.getAttribute('href'), location.href);
      if (u.origin !== location.origin) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    } catch (_) { /* link lỗi -> để yên */ }
  }
  function onBeforeUnload(e) {
    if (!adBlockOn) return;
    e.preventDefault();
    e.returnValue = '';
  }
  function applyAdBlock(on) {
    adBlockOn = !!on;
    const blockerOn = !!(window.__redirectBlocker && window.__redirectBlocker.enabled);
    if (adBlockOn) {
      if (!origOpen) origOpen = window.open;
      if (!blockerOn) window.open = function () { return null; };   // chặn popunder / tab quảng cáo
      document.addEventListener('click', onAdClick, true);
      window.addEventListener('beforeunload', onBeforeUnload);
    } else {
      // Bản gộp all-in-one: Redirect Blocker đang bật thì giữ nguyên
      // window.open của nó, không khôi phục đè lên.
      if (origOpen && !blockerOn) { window.open = origOpen; origOpen = null; }
      document.removeEventListener('click', onAdClick, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    }
    if (adBlockChk) adBlockChk.checked = adBlockOn;   // chỉ gọi sau khi bảng đã dựng xong
  }

  /* ---------- Bấm chọn video đang phát + lưu lại ---------- */
  const PICK_KEY = 'srtInjectorPicked';
  function savePicked(p) {
    try { localStorage.setItem(PICK_KEY, JSON.stringify({ ...p, savedAt: Date.now() })); } catch (_) {}
  }
  function loadPicked() {
    try { const s = localStorage.getItem(PICK_KEY); return s ? JSON.parse(s) : null; } catch (_) { return null; }
  }
  function cssPath(el) {
    if (!el || el === document.body) return 'body';
    const parts = [];
    let n = el;
    while (n && n !== document.body && parts.length < 6) {
      if (n.id) { parts.unshift('#' + n.id); break; }
      let s = n.tagName.toLowerCase();
      const parent = n.parentElement;
      if (parent) {
        const sibs = Array.from(parent.children).filter(c => c.tagName === n.tagName);
        if (sibs.length > 1) s += ':nth-of-type(' + (sibs.indexOf(n) + 1) + ')';
      }
      parts.unshift(s);
      n = parent;
    }
    return parts.join(' > ');
  }
  // Tìm video/iframe mà điểm bấm (x, y) đang nằm trên: chính nó, hoặc video
  // con cháu trong mảng đó, hoặc video trong mảng tổ tiên chứa nó — miễn là
  // khung hình của video ôm điểm bấm (bấm vào mảng chứa video là được, kể cả
  // bấm vào lớp phủ nút bấm/quảng cáo trên mặt video). Chỉ nhận video mà
  // khung hình thực sự chứa điểm bấm, tránh nhận nhầm video khác trên trang.
  function videoAtPoint(root, x, y) {
    if (!root || !root.querySelectorAll) return null;
    const list = root.querySelectorAll('video, iframe');
    for (const v of list) {
      const r = v.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return v;
    }
    return null;
  }
  function resolvePickTarget(el, x, y) {
    if (!el) return null;
    if (el.tagName === 'VIDEO' || el.tagName === 'IFRAME') return el;
    const inner = videoAtPoint(el, x, y);
    if (inner) return inner;
    let p = el.parentElement, n = 0;
    while (p && n++ < 6) {
      const v = videoAtPoint(p, x, y);
      if (v) return v;
      p = p.parentElement;
    }
    return null;
  }
  function clearPickHL() {
    if (pickHL) { try { pickHL.el.style.outline = pickHL.orig; } catch (_) {} pickHL = null; }
  }
  function onPickMove(e) {
    if (!pickMode) return;
    const el = resolvePickTarget(e.target, e.clientX, e.clientY);
    if (el === (pickHL && pickHL.el)) return;
    clearPickHL();
    if (el) {
      pickHL = { el, orig: el.style.outline || '' };
      el.style.outline = '3px solid #14B8A6';
      el.style.outlineOffset = '2px';
    }
  }
  // Bấm vào 1 điểm (chuột hoặc chạm): nhận diện element tại đó, đúng mảng
  // chứa video thì lấy video đó và bám theo thời gian của nó luôn.
  function pickAtPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    const hit = resolvePickTarget(el, x, y);
    if (!hit) { setStatus('Không thấy video ở chỗ bấm — bấm đúng vào khung video đang phát.'); return false; }
    pickElement(hit);
    return true;
  }
  // Lưu khung player đã chọn (bấm chọn, hoặc chọn trong dropdown quét được).
  function setPickedIframe(el) {
    const src = el.getAttribute('src') || '';
    let host = '';
    try { host = new URL(src, location.href).host; } catch (_) {}
    savePicked({ type: 'iframe', src, host });
    pickedIframe = el;
    clockReset();   // đổi khung = video khác, đồng hồ về 0
    setStatus('Đã lưu khung player (' + (host || 'iframe') + ') — bấm Bắt đầu để chạy phụ đề trên khung (theo đồng hồ).');
  }
  function pickElement(el) {
    if (el.tagName === 'VIDEO') {
      savePicked({ type: 'video', selector: cssPath(el), src: el.currentSrc || el.src || '' });
      pickedIframe = null;
      setVideo(el);
      exitPickMode();
      if (cues.length && !running) startRunning();   // bám theo thời gian video luôn
      else setStatus('Đã lưu video đã chọn — ' + (running ? 'đang chạy.' : 'chọn file .srt hoặc tìm phụ đề bên dưới.'));
    } else {
      setPickedIframe(el);
      exitPickMode();
    }
  }
  function onPickClick(e) {
    if (!pickMode) return;
    if (pickCancelBtn && pickCancelBtn.contains(e.target)) return;   // để nút Hủy nhận bấm
    if (panel.contains(e.target)) { exitPickMode(); return; }   // bấm vào bảng = hủy chọn
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    pickAtPoint(e.clientX, e.clientY);
  }
  // Chạm trên điện thoại: chuột không có hover nên click thường bị trình
  // phát video nuốt mất — bắt touchstart (capture) để nhận diện điểm chạm
  // trước khi video/quảng cáo kịp phản ứng. Chỉ chặn chạm khi đúng mảng
  // video; chạm chỗ khác thì để yên cho trang lướt/bấm bình thường.
  function onPickTouch(e) {
    if (!pickMode) return;
    if (pickCancelBtn && pickCancelBtn.contains(e.target)) return;   // để nút Hủy nhận chạm
    const t = e.touches && e.touches[0];
    if (!t) return;
    if (panel.contains(e.target)) { exitPickMode(); return; }   // chạm vào bảng = hủy chọn
    const el = document.elementFromPoint(t.clientX, t.clientY);
    const hit = resolvePickTarget(el, t.clientX, t.clientY);
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    pickElement(hit);
  }
  // Nút Hủy nổi khi đang chọn video — panel đã ẩn nên cần 1 lối thoát riêng.
  function ensurePickCancelBtn() {
    if (!pickCancelBtn) {
      pickCancelBtn = document.createElement('button');
      pickCancelBtn.textContent = '🎯 Đang chọn video — bấm đây để hủy';
      Object.assign(pickCancelBtn.style, {
        position: 'fixed', left: '50%', bottom: '16px', transform: 'translateX(-50%)',
        zIndex: '2147483647', background: 'rgba(20,20,25,.92)', color: '#fff',
        border: '1px solid #14B8A6', borderRadius: '999px', padding: '10px 16px',
        fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap',
        boxShadow: '0 4px 16px rgba(0,0,0,.5)',
      });
      pickCancelBtn.onclick = () => exitPickMode();
    }
    if (!pickCancelBtn.parentElement) document.body.appendChild(pickCancelBtn);
  }
  function enterPickMode() {
    pickMode = true;
    pickBtn.textContent = '✕ Hủy chọn video';
    panel.style.display = 'none';   // ẩn panel ngay — toàn màn hình là web, bấm đâu cũng nhận diện được
    ensurePickCancelBtn();
    pickCancelBtn.style.display = '';
    window.addEventListener('mousemove', onPickMove, true);
    window.addEventListener('click', onPickClick, true);
    window.addEventListener('touchstart', onPickTouch, { capture: true, passive: false });
  }
  function exitPickMode() {
    if (!pickMode && !pickHL) return;
    pickMode = false;
    clearPickHL();
    window.removeEventListener('mousemove', onPickMove, true);
    window.removeEventListener('click', onPickClick, true);
    window.removeEventListener('touchstart', onPickTouch, true);
    if (pickCancelBtn) pickCancelBtn.style.display = 'none';
    panel.style.display = '';   // hiện lại bảng
    if (pickBtn) pickBtn.textContent = '🎯 Chọn video';   // chỉ gọi sau khi bảng đã dựng xong
  }
  function applyPicked() {
    const p = loadPicked();
    if (!p) return false;
    if (p.type === 'video') {
      let v = null;
      if (p.src) v = findVideos().find(x => (x.currentSrc || x.src || '') === p.src);
      if (!v && p.selector) {
        try { const el = document.querySelector(p.selector); if (el && el.tagName === 'VIDEO') v = el; } catch (_) {}
      }
      if (v) { setVideo(v); return true; }
    } else if (p.type === 'iframe') {
      const list = findPlayerIframes();
      const f = list.find(x => (x.el.getAttribute('src') || '') === p.src)
        || list.find(x => x.host === p.host);
      if (f) { pickedIframe = f.el; return true; }
    }
    return false;
  }

  /* ---------- Tìm phụ đề trên SubtitleCat (qua proxy, vì web chặn CORS) ---------- */
  // Kiểm tra nội dung trả về có đúng thứ cần không — proxy lỗi hay trả trang
  // báo lỗi với HTTP 200 thì phải loại, không được nhận bừa (trước đây chỉ
  // kiểm tra dài > 50 ký tự nên trang lỗi cũng được nhận rồi parse ra 0 câu).
  function isGoodCatText(text, kind, needle) {
    if (!text || text.length < 50) return false;
    if (kind === 'srt') return /\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}\s*-->/.test(text);   // phải có mốc giờ SRT
    return !needle || text.indexOf(needle) !== -1;
  }
  // Đường tải phụ đề — nhiều lớp để trang xem phim chặn kiểu nào cũng lọt:
  //   1) fetch thẳng proxy riêng trên shop (nhanh nhất).
  //   2) iframe cầu nối ontopdz.shop/subtitle-bridge: trang chặn fetch
  //      bằng CSP connect-src thì iframe thường vẫn qua được frame-src;
  //      trang cầu nối cùng origin với shop nên tự fetch proxy rồi
  //      postMessage nội dung về.
  //   3) thẻ <script> JSONP (format=js): trang chặn cả connect-src lẫn
  //      frame-src thì script-src thường lỏng hơn.
  // Đường 1 chạy trước, 2+3 khởi động trễ 2,5 giây (hoặc ngay khi 1 rớt),
  // đường nào trả nội dung đúng trước lấy ngay. Cả ba rớt mới đua proxy
  // công cộng miễn phí như cũ.
  let lastCspBlock = '';
  document.addEventListener('securitypolicyviolation', (e) => {
    lastCspBlock = (e.violatedDirective || 'CSP') + ' chặn ' + (e.blockedURI || 'kết nối ra ngoài');
  });
  async function transportFetch(rawUrl, fails) {
    try {
      const r = await fetch(`${PROXY_BASE}/api/subtitle-proxy?url=${encodeURIComponent(rawUrl)}`,
        { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } catch (e) {
      fails.push('shop-fetch: ' + (e && e.message ? e.message : 'lỗi mạng'));
      throw e;
    }
  }
  let bridgeFrame = null, bridgeReady = null, bridgeSeq = 0, bridgeIdleTimer = 0;
  const bridgeWaiters = new Map();
  // Cầu nối xong việc thì tự gỡ iframe sau 60 giây rảnh — không để trang
  // shop chạy nền trong trang xem phim gây tốn RAM/CPU.
  function scheduleBridgeCleanup() {
    clearTimeout(bridgeIdleTimer);
    bridgeIdleTimer = setTimeout(() => {
      if (bridgeWaiters.size) { scheduleBridgeCleanup(); return; }
      if (bridgeFrame) bridgeFrame.remove();
      bridgeFrame = null;
      bridgeReady = null;
    }, 60000);
  }
  window.addEventListener('message', (e) => {
    if (e.origin !== PROXY_BASE || !e.data) return;
    if (e.data.type === 'srt-bridge-result' && bridgeWaiters.has(e.data.id)) {
      const w = bridgeWaiters.get(e.data.id);
      bridgeWaiters.delete(e.data.id);
      if (e.data.ok) w.resolve(e.data.text);
      else w.reject(new Error(e.data.error || 'cầu nối lỗi'));
    }
  });
  function ensureBridge() {
    if (bridgeFrame && bridgeFrame.isConnected && bridgeReady) return bridgeReady;
    bridgeFrame = document.createElement('iframe');
    bridgeFrame.style.cssText = 'display:none;width:0;height:0;border:0;position:absolute;';
    bridgeFrame.src = PROXY_BASE + '/subtitle-bridge';
    bridgeReady = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('iframe cầu nối bị chặn (frame-src)')), 6000);
      const onMsg = (e) => {
        if (e.origin === PROXY_BASE && e.data && e.data.type === 'srt-bridge-ready') {
          clearTimeout(timer);
          window.removeEventListener('message', onMsg);
          resolve(bridgeFrame);
        }
      };
      window.addEventListener('message', onMsg);
      bridgeFrame.addEventListener('error', () => {
        clearTimeout(timer);
        window.removeEventListener('message', onMsg);
        reject(new Error('không tải được iframe cầu nối'));
      }, { once: true });
    });
    // Lần sau gọi lại mà cầu nối đã chết thì tạo lại từ đầu.
    bridgeReady.catch(() => { bridgeFrame = null; bridgeReady = null; });
    (document.body || document.documentElement).appendChild(bridgeFrame);
    return bridgeReady;
  }
  async function transportBridge(rawUrl, fails) {
    try {
      const frame = await ensureBridge();
      const id = 'b' + (++bridgeSeq) + '-' + Date.now();
      const text = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          bridgeWaiters.delete(id);
          reject(new Error('cầu nối quá 20 giây không trả lời'));
        }, 20000);
        bridgeWaiters.set(id, {
          resolve: (t) => { clearTimeout(timer); resolve(t); },
          reject: (err) => { clearTimeout(timer); reject(err); },
        });
        frame.contentWindow.postMessage(
          { type: 'srt-bridge-fetch', id, url: rawUrl }, PROXY_BASE);
      });
      scheduleBridgeCleanup();
      return text;
    } catch (e) {
      scheduleBridgeCleanup();
      fails.push('shop-bridge: ' + (e && e.message ? e.message : 'lỗi'));
      throw e;
    }
  }
  let jsonpSeq = 0;
  function transportJsonp(rawUrl, fails) {
    return new Promise((resolve, reject) => {
      const cb = '__srtJsonp' + (++jsonpSeq) + '_' + Date.now();
      const script = document.createElement('script');
      const timer = setTimeout(() => done(new Error('script JSONP quá 15 giây')), 15000);
      function done(err, text) {
        clearTimeout(timer);
        delete window[cb];
        script.remove();
        if (err) {
          fails.push('shop-jsonp: ' + err.message);
          reject(err);
        } else resolve(text);
      }
      window[cb] = (text) => {
        if (typeof text === 'string' && text) done(null, text);
        else done(new Error('proxy trả rỗng'));
      };
      script.onerror = () => done(new Error('thẻ script bị chặn (script-src)'));
      script.src = `${PROXY_BASE}/api/subtitle-proxy?format=js&cb=${cb}&url=${encodeURIComponent(rawUrl)}`;
      (document.head || document.documentElement).appendChild(script);
    });
  }
  async function fetchTextVia(rawUrl, kind, needle) {
    const enc = encodeURIComponent(rawUrl);
    const fails = [];
    lastCspBlock = '';
    let settled = false;
    const validate = async (p) => {
      const text = await p;
      if (!isGoodCatText(text, kind, needle)) throw new Error('nội dung không đúng');
      return text;
    };
    const delayed = (ms, fn) => new Promise((resolve, reject) => {
      let started = false;
      const start = () => {
        if (started) return;
        started = true;
        if (settled) return reject(new Error('đã có đường khác xong'));
        validate(fn()).then(resolve, reject);
      };
      const timer = setTimeout(start, ms);
      // Đường fetch rớt nhanh (CSP chặn là rớt ngay) thì khởi động
      // đường dự phòng luôn, không đợi hết thời gian trễ.
      fetchJob.catch(() => { clearTimeout(timer); start(); });
    });
    const fetchJob = validate(transportFetch(rawUrl, fails));
    try {
      const text = await Promise.any([
        fetchJob,
        delayed(2500, () => transportBridge(rawUrl, fails)),
        delayed(2500, () => transportJsonp(rawUrl, fails)),
      ]);
      settled = true;
      return text;
    } catch (_) {
      settled = true;
      /* cả ba đường shop đều rớt — đua proxy công cộng */
    }
    // Đua song song các proxy công cộng (mỗi đường 10 giây).
    const tries = [{ url: rawUrl, name: 'trực tiếp' }];
    if (kind === 'html') {
      tries.push({ url: 'https://r.jina.ai/' + rawUrl, name: 'jina', headers: { 'X-Return-Format': 'html' } });
    }
    tries.push(
      { url: 'https://api.allorigins.win/raw?url=' + enc, name: 'allorigins' },
      { url: 'https://api.codetabs.com/v1/proxy?quest=' + enc, name: 'codetabs' },
      { url: 'https://api.cors.lol/?url=' + enc, name: 'cors.lol' }
    );
    const jobs = tries.map(t => (async () => {
      try {
        const r = await fetch(t.url, { headers: t.headers || {}, signal: AbortSignal.timeout(10000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const text = await r.text();
        if (!isGoodCatText(text, kind, needle)) throw new Error('trả về không đúng nội dung');
        return text;
      } catch (e) {
        fails.push(t.name + ': ' + (e && e.message ? e.message : 'lỗi mạng'));
        throw e;
      }
    })());
    try {
      return await Promise.any(jobs);
    } catch (_) {
      if (lastCspBlock) fails.push('CSP trang này: ' + lastCspBlock);
      fetchTextVia.lastError = fails.join(' | ');   // để báo đúng lý do từng đường
      return null;
    }
  }
  // Giải mã entity HTML cơ bản cho text bóc bằng regex.
  function decodeEntities(t) {
    return String(t || '')
      .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#0?39;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
  }
  function stripTags(t) {
    return decodeEntities(String(t || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  }
  // Trang tìm kiếm: bảng table.sub-table, mỗi hàng 1 link subs/*.html.
  // Bóc bằng regex trên chuỗi (trang chi tiết nặng ~500KB, DOMParser cả
  // trang làm khựng máy yếu); regex không ra mới fallback DOMParser.
  function parseCatSearch(html) {
    const out = [];
    for (const chunk of html.split(/<tr[\s>]/i).slice(1)) {
      const m = chunk.match(/<a\s+[^>]*href="([^"]*subs\/[^"]+\.html)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!m) continue;
      const title = stripTags(m[2]);
      if (!title) continue;
      let url;
      try { url = new URL(decodeEntities(m[1]), 'https://www.subtitlecat.com/').href; } catch (_) { continue; }
      const meta = [...chunk.matchAll(/sub-table__metric-value">([\s\S]*?)<\/span>/gi)]
        .map(x => stripTags(x[1])).filter(Boolean).join(' · ');
      out.push({ title, url, meta });
      if (out.length >= 30) break;
    }
    if (out.length) return out;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('table.sub-table tbody tr').forEach(tr => {
      const a = tr.querySelector('a[href*="subs/"]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || !/\.html$/i.test(href)) return;
      const title = (a.textContent || '').trim().replace(/\s+/g, ' ');
      if (!title) return;
      let url;
      try { url = new URL(href, 'https://www.subtitlecat.com/').href; } catch (_) { return; }
      const meta = Array.from(tr.querySelectorAll('.sub-table__metric-value'))
        .map(e => (e.textContent || '').trim()).filter(Boolean).join(' · ');
      out.push({ title, url, meta });
    });
    return out.slice(0, 30);
  }
  // Trang chi tiết: mỗi .sub-single là 1 ngôn ngữ (cờ + tên + nút Download .srt).
  // Regex trước (nhẹ), DOMParser chỉ là lưới dự phòng khi web đổi cấu trúc.
  function parseCatDetail(html) {
    const out = [];
    for (const rawChunk of html.split('class="sub-single"').slice(1)) {
      const chunk = rawChunk.slice(0, 4000);
      const link = chunk.match(/href="([^"]+\.srt)"/i);
      if (!link) continue;   // chỉ lấy mục có file tải được, bỏ nút Translate
      const flag = chunk.match(/alt="([^"]+)"\s+class="flag"/i)
        || chunk.match(/class="flag"[^>]*alt="([^"]+)"/i);
      const code = flag ? flag[1].trim().toLowerCase() : '';
      let name = '';
      for (const sm of chunk.matchAll(/<span>([^<]+)<\/span>/gi)) {
        const t = stripTags(sm[1]);
        if (t && !/^(download|translate)$/i.test(t)) { name = t; break; }
      }
      let url;
      try { url = new URL(decodeEntities(link[1]), 'https://www.subtitlecat.com/').href; } catch (_) { continue; }
      out.push({ code, name: name || code, url });
    }
    if (out.length) {
      const rank0 = x => (x.code === 'vi' || /viet/i.test(x.name) ? 0
        : (x.code === 'en' || /english/i.test(x.name) ? 1 : 2));
      out.sort((a, b) => rank0(a) - rank0(b) || a.name.localeCompare(b.name));
      return out;
    }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('.sub-single').forEach(el => {
      const link = el.querySelector('a.green-link[href$=".srt"], a[href$=".srt"]');
      if (!link) return;   // chỉ lấy mục có file tải được, bỏ nút Translate
      const img = el.querySelector('img.flag');
      const code = (img ? img.getAttribute('alt') : '') || '';
      let name = '';
      el.querySelectorAll('span').forEach(s => {
        const t = (s.textContent || '').trim();
        if (t && !s.querySelector('img') && !s.querySelector('a')) name = t;
      });
      let url;
      try { url = new URL(link.getAttribute('href'), 'https://www.subtitlecat.com/').href; } catch (_) { return; }
      out.push({ code: code.trim().toLowerCase(), name: name || code, url });
    });
    const rank = x => (x.code === 'vi' || /viet/i.test(x.name) ? 0
      : (x.code === 'en' || /english/i.test(x.name) ? 1 : 2));
    out.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
    return out;
  }
  async function catSearch() {
    const q = catInput.value.trim();
    if (!q) { catStatus.textContent = 'Gõ tên phim rồi bấm Tìm.'; return; }
    catBtn.disabled = true;
    catStatus.textContent = 'Đang tìm trên SubtitleCat…';
    catResults.innerHTML = '';
    catLangs.style.display = 'none';
    catResults.style.display = '';
    const html = await fetchTextVia('https://www.subtitlecat.com/index.php?search=' + encodeURIComponent(q), 'html', 'sub-table');
    catBtn.disabled = false;
    if (!html) {
      catStatus.textContent = 'Không tải được trang tìm kiếm (' + (fetchTextVia.lastError || 'proxy bận') + ') — đợi 1 phút rồi bấm Tìm lại.';
      return;
    }
    const res = parseCatSearch(html);
    if (!res.length) { catStatus.textContent = 'Không thấy kết quả nào cho "' + q + '". Thử gõ tên khác / mã phim.'; return; }
    catStatus.textContent = 'Thấy ' + res.length + ' kết quả — bấm 1 cái để xem ngôn ngữ.';
    res.forEach(r => {
      const b = document.createElement('button');
      b.style.cssText = 'display:block;width:100%;text-align:left;background:#1a1d2e;color:#fff;border:1px solid #2a2f45;border-radius:6px;padding:6px 8px;margin:4px 0;cursor:pointer;font-size:12px;';
      b.textContent = r.title + (r.meta ? '  (' + r.meta + ')' : '');
      b.title = r.title;
      b.onclick = () => catShowLangs(r);
      catResults.appendChild(b);
    });
  }
  async function catShowLangs(r) {
    catResults.style.display = 'none';
    catLangs.style.display = '';
    catLangs.innerHTML = '';
    catStatus.textContent = 'Đang lấy danh sách ngôn ngữ…';
    const html = await fetchTextVia(r.url, 'html', 'sub-single');
    if (!html) { catStatus.textContent = 'Không tải được trang chi tiết (' + (fetchTextVia.lastError || 'proxy bận') + ') — đợi 1 phút rồi thử lại.'; return; }
    const langs = parseCatDetail(html);
    if (!langs.length) { catStatus.textContent = 'Trang này không có file phụ đề tải được (chỉ có nút Translate).'; return; }
    catStatus.textContent = 'Chọn ngôn ngữ cho: ' + r.title.slice(0, 60);
    const back = document.createElement('button');
    back.textContent = '← Quay lại kết quả';
    back.style.cssText = 'display:block;width:100%;text-align:left;background:transparent;color:#9aa3b2;border:1px solid #2a2f45;border-radius:6px;padding:6px 8px;margin:4px 0;cursor:pointer;font-size:12px;';
    back.onclick = () => { catLangs.style.display = 'none'; catResults.style.display = ''; catStatus.textContent = ''; };
    catLangs.appendChild(back);
    langs.forEach(l => {
      const b = document.createElement('button');
      b.textContent = (l.code === 'vi' ? '🇻🇳 ' : '') + l.name + (l.code ? ' (' + l.code + ')' : '');
      b.style.cssText = 'display:block;width:100%;text-align:left;background:#1a1d2e;color:#fff;border:1px solid #2a2f45;border-radius:6px;padding:6px 8px;margin:4px 0;cursor:pointer;font-size:12px;';
      b.onclick = () => catDownload(l);
      catLangs.appendChild(b);
    });
  }
  async function catDownload(l) {
    catStatus.textContent = 'Đang tải phụ đề ' + l.name + '…';
    const text = await fetchTextVia(l.url, 'srt');
    if (!text) { catStatus.textContent = 'Tải file .srt thất bại (' + (fetchTextVia.lastError || 'proxy bận') + ') — đợi 1 phút rồi bấm lại.'; return; }
    const name = fileNameFromUrl(l.url);
    if (!loadText(text, name)) { catStatus.textContent = 'File tải về không phải phụ đề SRT hợp lệ.'; return; }
    catStatus.textContent = 'Đã tải ' + l.name + ' (' + cues.length + ' câu) — đang dùng luôn.';
    if (!running) {
      if (video) startRunning();
      else requestStart(false);
    }
  }
  function fileNameFromUrl(u) {
    try { const p = decodeURIComponent(new URL(u).pathname); return p.split('/').pop() || 'subtitle.srt'; }
    catch (_) { return 'subtitle.srt'; }
  }

  /* ---------- Bảng điều khiển ---------- */
  const panel = document.createElement('div');
  panel.id = 'srt-injector-panel';
  Object.assign(panel.style, {
    position: 'fixed', top: '12px', right: '12px', width: '300px',
    zIndex: '2147483647', background: 'rgba(17,17,22,.94)', color: '#eee',
    fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '13px',
    border: '1px solid #333', borderRadius: '10px', boxShadow: '0 8px 30px rgba(0,0,0,.5)',
    userSelect: 'none', contain: 'layout style paint', transform: 'translateZ(0)',
  });

  const row = (label, inner) => {
    const d = document.createElement('div');
    d.style.cssText = 'display:flex;align-items:center;gap:8px;margin:7px 0;';
    const l = document.createElement('label');
    l.style.cssText = 'flex:0 0 86px;color:#bbb;';
    l.textContent = label;
    d.appendChild(l);
    d.appendChild(inner);
    return d;
  };
  const mkInput = (type, attrs = {}) => {
    const el = document.createElement('input');
    el.type = type;
    Object.assign(el, attrs);
    el.style.cssText = 'flex:1;min-width:0;background:#222;color:#eee;border:1px solid #444;border-radius:6px;padding:5px 7px;';
    return el;
  };
  const mkBtn = (text, bg) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.style.cssText = `background:${bg || '#0ea5a4'};color:#fff;border:none;border-radius:6px;padding:5px 10px;cursor:pointer;font-size:12px;`;
    return b;
  };
  const mkVal = (text) => {
    const s = document.createElement('span');
    s.style.cssText = 'flex:0 0 46px;text-align:right;color:#7dd3d2;font-variant-numeric:tabular-nums;';
    s.textContent = text;
    return s;
  };

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:9px 12px;cursor:move;border-bottom:1px solid #2a2a2a;font-weight:bold;';
  header.innerHTML = '<span>🎬 Phụ đề SRT v1.3.1' + (IN_IFRAME ? ' — trong iframe' : '') + '</span>';
  const headerBtns = document.createElement('span');
  const minBtn = document.createElement('button');
  minBtn.textContent = '—';
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '✕';
  [minBtn, closeBtn].forEach(b => b.style.cssText = 'background:none;border:none;color:#aaa;font-size:14px;cursor:pointer;padding:2px 7px;');
  headerBtns.append(minBtn, closeBtn);
  header.appendChild(headerBtns);
  panel.appendChild(header);

  const body = document.createElement('div');
  body.style.cssText = 'padding:4px 12px 12px;max-height:calc(100vh - 70px);overflow-y:auto;';   // bảng dài hơn màn hình thì lướt trong bảng (tiêu đề vẫn đứng yên)
  panel.appendChild(body);

  // Kéo thả panel bằng tiêu đề
  let drag = null;
  header.addEventListener('mousedown', e => {
    if (e.target === minBtn || e.target === closeBtn) return;
    drag = { x: e.clientX - panel.getBoundingClientRect().left, y: e.clientY - panel.getBoundingClientRect().top };
  });
  let dragRaf = 0, dragPos = null;
  document.addEventListener('mousemove', e => {
    if (!drag) return;
    dragPos = { x: e.clientX - drag.x, y: e.clientY - drag.y };
    if (dragRaf) return;
    dragRaf = requestAnimationFrame(() => {
      dragRaf = 0;
      if (!drag || !dragPos) return;
      panel.style.left = Math.max(0, dragPos.x) + 'px';
      panel.style.top = Math.max(0, dragPos.y) + 'px';
      panel.style.right = 'auto';
    });
  }, { passive: true });
  document.addEventListener('mouseup', () => (drag = null), { passive: true });

  minBtn.onclick = () => (body.style.display = body.style.display === 'none' ? '' : 'none');

  // Nút Bắt đầu / Dừng là MỘT nút đổi trạng thái (không tách 2 nút):
  // chưa chạy -> "▶ Bắt đầu", đang chạy -> "⏸ Dừng", đang quét -> "Đang quét…"
  const toggleBtn = mkBtn('▶ Bắt đầu', '#16a34a');
  toggleBtn.style.cssText += 'flex:1;padding:8px;font-size:14px;font-weight:bold;';
  const startRow = document.createElement('div');
  startRow.style.cssText = 'display:flex;gap:8px;margin:10px 0 4px;';
  startRow.append(toggleBtn);
  body.appendChild(startRow);
  function updateToggleBtn() {
    if (running) {
      toggleBtn.textContent = '⏸ Dừng';
      toggleBtn.style.background = '#555';
      toggleBtn.disabled = false;
    } else if (scanning) {
      toggleBtn.textContent = 'Đang quét…';
      toggleBtn.style.background = '#555';
      toggleBtn.disabled = true;
    } else {
      toggleBtn.textContent = '▶ Bắt đầu';
      toggleBtn.style.background = '#16a34a';
      toggleBtn.disabled = false;
    }
  }

  // Hàng đồng bộ đồng hồ (chỉ hiện khi chạy phụ đề trên khung player):
  // hiện giờ đồng hồ + nút chỉnh ±1s/±5s để khớp lại với video khi lệch.
  const syncRow = document.createElement('div');
  syncRow.style.cssText = 'display:none;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap;';
  const syncTime = document.createElement('span');
  syncTime.style.cssText = 'font-weight:bold;font-size:13px;color:#7dd3d2;min-width:52px;';
  syncTime.textContent = '0:00';
  function mkNudge(label, d) {
    const b = mkBtn(label, '#333');
    b.style.cssText += 'padding:5px 9px;font-size:12px;';
    b.onclick = () => clockNudge(d);
    return b;
  }
  const syncReset = mkBtn('↺ 0:00', '#333');
  syncReset.style.cssText += 'padding:5px 9px;font-size:12px;';
  syncReset.onclick = () => { clockStart(0); lastIdx = -1; updateSub(); updateSyncRow(); };
  syncRow.append(document.createTextNode('Đồng hồ:'), syncTime,
    mkNudge('−5s', -5), mkNudge('−1s', -1), mkNudge('+1s', 1), mkNudge('+5s', 5), syncReset);
  body.appendChild(syncRow);
  let lastSyncStr = '';
  function updateSyncRow() {
    const show = iframeMode && running;
    const disp = show ? 'flex' : 'none';
    if (syncRow.style.display !== disp) syncRow.style.display = disp;
    if (show) {
      const str = fmtTime(getTime());
      if (str !== lastSyncStr) { lastSyncStr = str; syncTime.textContent = str; }
    }
  }

  // Hàng nút: "Thay player" (thế iframe bằng video gốc, khớp 100%) +
  // "Mở tab player" (chỉ hiện khi video nằm trong iframe) kề bên nút
  // "Quét lại" (dò video thủ công) — 3 nút hay dùng nằm cùng 1 chỗ
  const playerRow = document.createElement('div');
  playerRow.style.cssText = 'display:flex;gap:8px;margin:4px 0;flex-wrap:wrap;';
  const replaceBtn = mkBtn('▶ Thay player (khớp 100%)', '#16a34a');
  replaceBtn.style.display = 'none';
  const openPlayerBtn = mkBtn('Mở tab player', '#16a34a');
  openPlayerBtn.style.display = 'none';
  const restoreBtn = mkBtn('Khôi phục player', '#555');
  restoreBtn.style.display = 'none';
  const rescanBtn = mkBtn('Quét lại');
  playerRow.append(replaceBtn, openPlayerBtn, restoreBtn, rescanBtn);
  body.appendChild(playerRow);
  let noticePlayer = null;
  function showPlayerNotice(players) {
    noticePlayer = players[0];
    openPlayerBtn.style.display = '';
    if (!replacedIframe) replaceBtn.style.display = '';
  }
  function hidePlayerNotice() { openPlayerBtn.style.display = 'none'; replaceBtn.style.display = 'none'; }
  function updateReplaceBtn() { restoreBtn.style.display = replacedIframe ? '' : 'none'; }
  replaceBtn.onclick = () => replacePlayer();
  restoreBtn.onclick = () => restorePlayer();
  openPlayerBtn.onclick = () => {
    if (noticePlayer && noticePlayer.url) (origOpen || window.open).call(window, noticePlayer.url, '_blank');   // dùng window.open gốc để không bị chặn quảng cáo chặn luôn
  };

  // Hàng: chọn video/khung (nếu trang có nhiều video hoặc nhiều iframe player)
  const videoSel = document.createElement('select');
  videoSel.style.cssText = 'flex:1;min-width:0;background:#222;color:#eee;border:1px solid #444;border-radius:6px;padding:5px 7px;';
  videoSel.innerHTML = '<option value="">Bấm Bắt đầu để quét video / khung</option>';
  let scanList = [];   // [{kind:'video'|'iframe', el, ...}] — danh sách quét được, dùng chung cho dropdown + nút Quét lại
  function refreshVideoList() {
    const cur = videoSel.value;
    const videos = findVideos();
    const players = findPlayerIframes();   // quét HẾT iframe còn hiện, xếp hạng giống player
    scanList = [
      ...videos.map(el => ({ kind: 'video', el })),
      ...players.map(p => ({ kind: 'iframe', el: p.el, host: p.host, url: p.url, w: p.w, h: p.h, score: p.score })),
    ];
    videoSel.innerHTML = '';
    if (!scanList.length) {
      videoSel.innerHTML = '<option value="">Không thấy video hay khung nào</option>';
      return scanList;
    }
    let vn = 0, fn = 0;
    scanList.forEach((it, i) => {
      const o = document.createElement('option');
      const r = it.el.getBoundingClientRect();
      o.value = String(i);
      if (it.kind === 'video') {
        vn++;
        o.textContent = `Video ${vn} — ${Math.round(r.width)}×${Math.round(r.height)}${it.el.paused ? '' : ' ▶'}`;
      } else {
        fn++;
        o.textContent = `Khung ${fn} — ${it.host || 'iframe'} (${Math.round(r.width)}×${Math.round(r.height)})`;
      }
      videoSel.appendChild(o);
    });
    const idx = Math.max(0, Math.min(+cur || 0, scanList.length - 1));
    videoSel.value = String(idx);
    return scanList;
  }
  function setVideo(v) {
    if (video && video !== v) detachVideoListeners(video);
    video = v;
    lastIdx = -1;
    attachOverlay();
    if (running) attachVideoListeners(v);
    updateStatus();
    updatePlayBtn();
  }
  videoSel.onchange = () => {
    const it = scanList[+videoSel.value];
    if (!it) return;
    if (it.kind === 'video') { setVideo(it.el); hidePlayerNotice(); }
    else { setPickedIframe(it.el); showPlayerNotice([it]); }   // chọn khung -> hiện nút Thay player/Mở tab player cho đúng khung đó
  };
  rescanBtn.onclick = () => {
    refreshVideoList();
    const it = scanList[+videoSel.value || 0];
    if (!it) { setStatus('Không thấy video hay khung nào — mở video rồi bấm Quét lại.'); return; }
    if (it.kind === 'video') {
      setVideo(it.el);
      hidePlayerNotice();
    } else {
      setPickedIframe(it.el);
      showPlayerNotice([it]);   // hiện nút Thay player/Mở tab player cho đúng khung vừa chọn
    }
    updateStatus();
  };
  const videoRow = row('Video/Khung', videoSel);
  body.appendChild(videoRow);

  // Hàng: chọn file .srt (lưu sẵn trong máy)
  const fileInput = mkInput('file', { accept: '.srt,.vtt' });
  fileInput.style.padding = '3px';
  fileInput.onchange = () => {
    const f = fileInput.files && fileInput.files[0];
    if (f) loadFile(f);
  };
  body.appendChild(row('File .srt', fileInput));

  // Dòng: file đã lưu sẵn trong máy
  const savedLine = document.createElement('div');
  savedLine.style.cssText = 'color:#7dd3d2;font-size:12px;margin:-2px 0 4px 94px;min-height:16px;';
  body.appendChild(savedLine);
  function showSaved() {
    savedLine.textContent = cues.length
      ? `Đã lưu sẵn: ${savedName} — ${cues.length} câu`
      : 'Chưa có file phụ đề nào được lưu.';
  }

  // Hàng: tải .srt từ link
  const urlInput = mkInput('text', { placeholder: 'https://.../phude.srt' });
  const urlBtn = mkBtn('Tải');
  urlBtn.onclick = async () => {
    const url = urlInput.value.trim();
    if (!url) return setStatus('Dán link file .srt vào ô trên đã.');
    setStatus('Đang tải file...');
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      loadText(await res.text(), url.split('/').pop() || 'phude.srt');
    } catch (e) {
      setStatus('Không tải được link (thường do web đó chặn CORS). Hãy tải file về máy rồi chọn file ở trên.');
    }
  };
  const urlRow = row('Link .srt', urlInput);
  const urlWrap = document.createElement('span');
  urlWrap.appendChild(urlBtn);
  urlRow.appendChild(urlWrap);
  body.appendChild(urlRow);

  // ---------- Tìm phụ đề trên SubtitleCat ----------
  const catBox = document.createElement('div');
  catBox.style.cssText = 'margin:6px 0 8px;padding:8px;border:1px solid #2a2f45;border-radius:8px;background:#12141f;';
  const catTitle = document.createElement('div');
  catTitle.textContent = '🔍 Tìm phụ đề (SubtitleCat)';
  catTitle.style.cssText = 'font-weight:bold;font-size:13px;margin-bottom:6px;';
  const catRow = document.createElement('div');
  catRow.style.cssText = 'display:flex;gap:6px;';
  const catInput = document.createElement('input');
  catInput.type = 'text';
  catInput.placeholder = 'Gõ tên phim, vd SONE-567';
  catInput.style.cssText = 'flex:1;background:#0d0f1a;color:#fff;border:1px solid #333;padding:6px 8px;border-radius:6px;font-size:13px;min-width:0;';
  const catBtn = mkBtn('Tìm', '#14B8A6');
  const catStatus = document.createElement('div');
  catStatus.style.cssText = 'font-size:12px;color:#9aa3b2;margin-top:6px;';
  const catResults = document.createElement('div');
  catResults.style.cssText = 'max-height:180px;overflow-y:auto;margin-top:4px;';
  const catLangs = document.createElement('div');
  catLangs.style.cssText = 'max-height:180px;overflow-y:auto;margin-top:4px;display:none;';
  catRow.append(catInput, catBtn);
  catBox.append(catTitle, catRow, catStatus, catResults, catLangs);
  body.appendChild(catBox);
  catBtn.onclick = catSearch;
  catInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') catSearch(); });

  // Kéo-thả file vào bảng
  panel.addEventListener('dragover', e => e.preventDefault());
  panel.addEventListener('drop', e => {
    e.preventDefault();
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) loadFile(f);
  });

  // Hàng: cỡ chữ
  const sizeInput = mkInput('range', { min: 12, max: 64, step: 1, value: settings.fontSize });
  const sizeVal = mkVal(settings.fontSize + 'px');
  sizeInput.oninput = () => {
    settings.fontSize = +sizeInput.value;
    sizeVal.textContent = settings.fontSize + 'px';
    applySubStyle(); saveSettings();
  };
  const sizeRow = row('Cỡ chữ', sizeInput); sizeRow.appendChild(sizeVal);
  body.appendChild(sizeRow);

  // Hàng: vị trí (cách đáy video)
  const posInput = mkInput('range', { min: 0, max: 40, step: 1, value: settings.bottomPct });
  const posVal = mkVal(settings.bottomPct + '%');
  posInput.oninput = () => {
    settings.bottomPct = +posInput.value;
    posVal.textContent = settings.bottomPct + '%';
    applySubStyle(); saveSettings();
  };
  const posRow = row('Vị trí', posInput); posRow.appendChild(posVal);
  body.appendChild(posRow);

  // Hàng: lệch thời gian (đồng bộ) — kèm nút chỉnh nhanh ±0.5s
  const offInput = mkInput('range', { min: -10, max: 10, step: 0.1, value: settings.offsetSec });
  const offVal = mkVal((settings.offsetSec > 0 ? '+' : '') + settings.offsetSec.toFixed(1) + 's');
  function setOffset(v) {
    settings.offsetSec = Math.max(-10, Math.min(10, Math.round(v * 10) / 10));
    offInput.value = settings.offsetSec;
    offVal.textContent = (settings.offsetSec > 0 ? '+' : '') + settings.offsetSec.toFixed(1) + 's';
    lastIdx = -1; saveSettings();
    updateSub();   // đổi lệch giờ -> tính lại câu hiện tại ngay
  }
  offInput.oninput = () => setOffset(+offInput.value);
  const offRow = row('Lệch giờ', offInput);
  offRow.appendChild(offVal);
  const minusBtn = mkBtn('−0.5s'); minusBtn.onclick = () => setOffset(settings.offsetSec - 0.5);
  const plusBtn = mkBtn('+0.5s'); plusBtn.onclick = () => setOffset(settings.offsetSec + 0.5);
  const offBtns = document.createElement('div');
  offBtns.style.cssText = 'display:flex;gap:6px;margin:-2px 0 7px 94px;';
  offBtns.append(minusBtn, plusBtn);
  body.appendChild(offRow);
  body.appendChild(offBtns);

  // Hàng: màu chữ / nền / căn lề / đậm
  const colorInput = mkInput('color', { value: settings.color });
  colorInput.style.padding = '2px';
  colorInput.oninput = () => { settings.color = colorInput.value; applySubStyle(); saveSettings(); };
  body.appendChild(row('Màu chữ', colorInput));

  const bgInput = mkInput('range', { min: 0, max: 0.9, step: 0.05, value: settings.bgAlpha });
  const bgVal = mkVal(Math.round(settings.bgAlpha * 100) + '%');
  bgInput.oninput = () => {
    settings.bgAlpha = +bgInput.value;
    bgVal.textContent = Math.round(settings.bgAlpha * 100) + '%';
    applySubStyle(); saveSettings();
  };
  const bgRow = row('Nền đen', bgInput); bgRow.appendChild(bgVal);
  body.appendChild(bgRow);

  const alignSel = document.createElement('select');
  alignSel.style.cssText = 'flex:1;min-width:0;background:#222;color:#eee;border:1px solid #444;border-radius:6px;padding:5px 7px;';
  [['left', 'Trái'], ['center', 'Giữa'], ['right', 'Phải']].forEach(([v, t]) => {
    const o = document.createElement('option');
    o.value = v; o.textContent = t; alignSel.appendChild(o);
  });
  alignSel.value = settings.align;
  alignSel.onchange = () => { settings.align = alignSel.value; applySubStyle(); saveSettings(); };
  body.appendChild(row('Căn lề', alignSel));

  const boldChk = document.createElement('input');
  boldChk.type = 'checkbox'; boldChk.checked = settings.bold;
  boldChk.onchange = () => { settings.bold = boldChk.checked; applySubStyle(); saveSettings(); };
  const showChk = document.createElement('input');
  showChk.type = 'checkbox'; showChk.checked = settings.show;
  showChk.onchange = () => { settings.show = showChk.checked; saveSettings(); updateSub(); };
  const turboChk = document.createElement('input');
  turboChk.type = 'checkbox'; turboChk.checked = settings.turbo;
  turboChk.onchange = () => {
    settings.turbo = turboChk.checked; saveSettings();
    if (running) applyTurbo(settings.turbo);
  };
  const chkRow = document.createElement('div');
  chkRow.style.cssText = 'display:flex;gap:14px;margin:8px 0;flex-wrap:wrap;';
  const mkChkLab = (chk, text) => {
    const lab = document.createElement('label');
    lab.style.cssText = 'display:flex;gap:6px;align-items:center;cursor:pointer;';
    lab.append(chk, document.createTextNode(text));
    return lab;
  };
  chkRow.append(mkChkLab(boldChk, 'Chữ đậm'), mkChkLab(showChk, 'Hiện phụ đề'));
  body.appendChild(chkRow);
  const turboRow = document.createElement('div');
  turboRow.style.cssText = 'display:flex;gap:6px;align-items:center;margin:2px 0 8px;';
  const turboLab = mkChkLab(turboChk, 'Siêu tối ưu (tắt hiệu ứng trang, dừng video khác)');
  turboRow.appendChild(turboLab);
  body.appendChild(turboRow);

  // Nút play/pause video đang chạy (đi cùng hàng chặn quảng cáo bên dưới).
  const ppBtn = mkBtn('⏯');
  ppBtn.onclick = () => {
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };
  function updatePlayBtn() {
    // Chỉ được gọi sau khi bảng đã dựng xong (mọi đường gọi đều sau init).
    ppBtn.disabled = !video;
  }

  // Hàng: chặn quảng cáo nhảy trang + bấm chọn video
  const adBlockChk = document.createElement('input');
  adBlockChk.type = 'checkbox'; adBlockChk.checked = settings.adBlock;
  adBlockChk.onchange = () => {
    settings.adBlock = adBlockChk.checked; saveSettings(); applyAdBlock(settings.adBlock);
  };
  const pickBtn = mkBtn('🎯 Chọn video');
  pickBtn.onclick = () => (pickMode ? exitPickMode() : enterPickMode());
  const abRow = document.createElement('div');
  abRow.style.cssText = 'display:flex;gap:6px;align-items:center;margin:2px 0 8px;flex-wrap:wrap;';
  abRow.append(mkChkLab(adBlockChk, 'Chặn quảng cáo nhảy trang'), pickBtn, ppBtn);
  body.appendChild(abRow);

  // Dòng trạng thái (cập nhật tối đa 1 lần/giây)
  const statusEl = document.createElement('div');
  statusEl.style.cssText = 'margin-top:6px;padding-top:8px;border-top:1px solid #2a2a2a;color:#999;font-size:12px;line-height:1.5;min-height:18px;';
  body.appendChild(statusEl);
  let statusText = '';
  let lastStatusWrite = 0;
  let lastStatusStr = '';
  function setStatus(s) { statusText = s; lastStatusStr = ''; updateStatus(true); }
  function updateStatus(force) {
    if (!statusEl.isConnected) return;
    if (!force && body.style.display === 'none') return;   // bảng thu gọn thì khỏi vẽ lại mỗi giây
    const now = Date.now();
    if (!force && now - lastStatusWrite < 1000) return;   // throttle 1s
    const hasT = video || (running && iframeMode);
    const vt = hasT ? getTime().toFixed(1) + 's' : '—';
    const label = video ? 'Video' : 'Đồng hồ';
    const str = statusText
      ? statusText + (hasT ? ` | ${label}: ${vt}` : '')
      : (running
        ? `Đang chạy | ${label}: ${vt} | ${cues.length} câu phụ đề`
        : (video ? `Video: ${vt} | ${cues.length ? cues.length + ' câu phụ đề' : 'Chưa có phụ đề'}` : 'Chưa chạy — bấm "Bắt đầu".'));
    if (str === lastStatusStr) return;
    lastStatusStr = str;
    lastStatusWrite = now;
    statusEl.textContent = str;
  }

  /* ---------- Nạp file phụ đề + LƯU SẴN trong máy ---------- */
  function loadText(text, name, saveIt) {
    cues = parseSRT(text);
    lastIdx = -1;
    if (!cues.length) {
      setStatus('File không đọc được câu nào — kiểm tra lại định dạng .srt.');
      return false;
    }
    clockReset();   // phụ đề mới = video mới, đồng hồ về 0
    savedName = name;
    if (saveIt !== false) {
      if (text.length > FILE_MAX) {
        setStatus(`Đã tải "${name}" — ${cues.length} câu (file quá lớn nên không lưu sẵn được, vẫn chạy lần này).`);
      } else {
        // Ghi file vài trăm KB vào localStorage là việc đồng bộ, để lúc
        // trình duyệt rảnh mới ghi — phụ đề hiện ngay, trang không khựng.
        const saveFile = () => {
          try {
            localStorage.setItem(FILE_KEY, JSON.stringify({ name, text, savedAt: Date.now() }));
          } catch (e) { /* đầy bộ nhớ -> vẫn chạy, chỉ không lưu được */ }
        };
        if (window.requestIdleCallback) requestIdleCallback(saveFile, { timeout: 2000 });
        else setTimeout(saveFile, 0);
        setStatus(`Đã tải + lưu sẵn "${name}" — ${cues.length} câu.`);
      }
    } else {
      setStatus(`Đã tải "${name}" — ${cues.length} câu.`);
    }
    showSaved();
    updateStatus(true);
    removeNativeTrack();         // track gốc dựng lại theo file mới khi cần
    if (running) { syncNativeTrack(); updateSub(); }   // đang chạy mà đổi file -> áp dụng ngay
    return true;
  }
  function loadFile(file) {
    const reader = new FileReader();
    reader.onload = () => loadText(String(reader.result || ''), file.name);
    reader.onerror = () => setStatus('Không đọc được file.');
    reader.readAsText(file);
  }
  function loadSavedFile() {
    try {
      const raw = JSON.parse(localStorage.getItem(FILE_KEY) || 'null');
      if (raw && raw.text) {
        if (loadText(raw.text, raw.name || 'phude.srt', false)) {
          setStatus(`Đã nạp file lưu sẵn "${savedName}" — ${cues.length} câu. Bấm Bắt đầu để chạy.`);
        }
      }
    } catch (e) { /* kệ */ }
    showSaved();
  }

  /* ---------- Bắt đầu / Dừng ---------- */
  // Quét video 1 lần; nếu chưa thấy (video chưa load) thì thử lại vài lần rồi DỪNG HẲN.
  function scanAndStart() {
    clearTimeout(scanTimer);
    const list = refreshVideoList();
    const v = pickVideo(list.filter(x => x.kind === 'video').map(x => x.el));
    if (v) {
      setVideo(v);
      startRunning();
      return;
    }
    if (scanLeft > 0) {
      scanLeft--;
      setStatus(`Chưa thấy video đang chạy, thử quét lại... (${scanLeft})`);
      scanTimer = setTimeout(scanAndStart, 500);
      return;
    }
    const players = findPlayerIframes(1);   // chỉ iframe giống player mới tự hiện nút
    if (players.length) {
      showPlayerNotice(players);
      setStatus('Video nằm trong iframe — chọn khung trong dropdown rồi bấm Bắt đầu (phụ đề chạy trên khung theo đồng hồ).');
    } else {
      setStatus('Chưa thấy video — đang canh, video hiện ra là phụ đề tự bám luôn.');
      watchForVideo();
    }
    scanning = false;
    updateToggleBtn();
  }

  // Video xuất hiện muộn (player SPA tải chậm): theo dõi DOM tối đa 60
  // giây, thấy video là bám luôn — không bắt user bấm Bắt đầu lại.
  let videoObserver = null, videoObserverTimer = 0;
  function stopWatchForVideo() {
    if (videoObserver) { videoObserver.disconnect(); videoObserver = null; }
    clearTimeout(videoObserverTimer);
  }
  function watchForVideo() {
    if (videoObserver || destroyed || !cues.length) return;
    videoObserver = new MutationObserver(() => {
      const v = pickVideo(findVideos());
      if (v) {
        stopWatchForVideo();
        setVideo(v);
        if (!running) startRunning();
      }
    });
    videoObserver.observe(document.documentElement, { childList: true, subtree: true });
    videoObserverTimer = setTimeout(stopWatchForVideo, 60000);
  }

  function startRunning() {
    running = true;
    scanning = false;
    iframeMode = !video && !!pickedIframe;
    hidePlayerNotice();
    updateToggleBtn();
    if (video) {
      attachVideoListeners(video);
    } else if (iframeMode) {
      // Lớp phụ đề nằm TRÊN khung player ở trang chính, chạy theo đồng hồ.
      clockStart(clockFrozen !== null ? clockFrozen : 0);   // dừng rồi chạy lại thì tiếp tục từ chỗ cũ
      attachIframeOverlay(pickedIframe);
      clearInterval(clockTimer);
      // Nhịp 1 giây chỉ để: canh lại vị trí khung (nếu trang tự đổi layout),
      // cập nhật đồng hồ hiển thị + lưu mốc nối tiếp. Đổi câu phụ đề đã có
      // hẹn giờ đúng mốc riêng (scheduleCueTimer) nên không cần quét nhanh.
      clockTimer = setInterval(() => {
        if (!running || !iframeMode || destroyed) return;
        positionIframeOverlay(pickedIframe);
        updateSyncRow();
        saveResume();
      }, 1000);
      window.addEventListener('resize', onFrameResize, { passive: true });
      window.addEventListener('scroll', onFrameResize, { passive: true });
    }
    if (settings.turbo) applyTurbo(true);
    saveResume();
    updateSub();   // hiện đúng câu tại thời điểm hiện tại ngay
    setStatus(iframeMode
      ? 'Đang chạy — phụ đề nằm trên khung player, theo đồng hồ. Bấm Bắt đầu cùng lúc bấm play; lệch thì chỉnh ±1s/±5s bên dưới.'
      : 'Đang chạy — phụ đề theo video.');
    updatePlayBtn();
    updateSyncRow();
  }
  function onFrameResize() { if (running && iframeMode) positionIframeOverlay(pickedIframe); }

  function stopRunning(clearResumeFlag) {
    if (clearResumeFlag) stopWatchForVideo();
    clearTimeout(scanTimer);
    clearTimeout(cueTimer);
    clearInterval(clockTimer);
    clockTimer = null;
    if (clearResumeFlag) clearResume();
    window.removeEventListener('resize', onFrameResize);
    window.removeEventListener('scroll', onFrameResize);
    if (iframeMode) clockFreeze();   // đứng yên ở giờ hiện tại, chạy lại thì tiếp tục
    iframeMode = false;
    running = false;
    scanning = false;
    if (video) detachVideoListeners(video);
    applyTurbo(false);
    if (overlay.parentElement) overlay.parentElement.removeChild(overlay);
    subEl.style.display = 'none';
    updateToggleBtn();
    updateSyncRow();
    setStatus('Đã dừng.');
  }

  // Chép lệnh 1 dòng vào clipboard (để dán vào console tab player mới)
  async function copyLoader() {
    try { await navigator.clipboard.writeText(LOADER); return true; }
    catch (_) {
      try {
        const ta = document.createElement('textarea');
        ta.value = LOADER;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return !!ok;
      } catch (_) { return false; }
    }
  }
  // Mở khung player ra tab mới + chép sẵn lệnh (chỉ gọi trong cú bấm của user
  // thì trình duyệt mới cho mở tab). Phụ đề đã tải ở trang này không sang
  // tab mới được (localStorage khác origin) nên phải tìm lại ở tab mới.
  function openPlayerTab(p) {
    const el = p.el;
    let url = p.url || '';
    if (!url && el) {
      const s = el.getAttribute('src') || '';
      try { url = new URL(s, location.href).href; } catch (_) {}
    }
    if (url) (origOpen || window.open).call(window, url, '_blank');
    showPlayerNotice([{ el, url }]);
    copyLoader().then(ok => setStatus(ok
      ? 'Đã mở tab player + chép lệnh — sang tab mới, dán lệnh vào console rồi bấm Bắt đầu. (Phụ đề ở trang này không sang tab mới được — tìm lại ở tab mới.)'
      : 'Đã mở tab player — sang tab mới, dán lệnh 1 dòng vào console rồi bấm Bắt đầu.'));
  }
  // Lấy id video từ src của iframe player: /videos/<24 ký tự hex>/
  function playerVideoId(frameEl) {
    const s = (frameEl && frameEl.getAttribute('src')) || '';
    const m = s.match(/\/videos\/([0-9a-f]{24})\b/i);
    return m ? m[1].toLowerCase() : '';
  }
  // Trình duyệt có phát HLS gốc được không (Safari: có; Chrome: không —
  // host video không gửi CORS nên không tải được playlist, hls.js cũng chịu).
  function canPlayNativeHls() {
    try {
      const v = document.createElement('video');
      return !!v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl') !== '';
    } catch (_) { return false; }
  }
  // THAY PLAYER: lấy link HLS gốc qua proxy cấu hình rồi tạo <video> thật
  // thế chỗ iframe trong DOM. Phụ đề gắn vào video thật nên khớp 100% theo
  // giờ video — tua tới đâu là đúng đoạn phụ đề tới đó, không đồng hồ riêng.
  // Video thay ra bắt đầu từ 0 (giờ của iframe cũ không đọc được); quảng cáo
  // của player gốc không còn. Bấm "Khôi phục player" để về lại player cũ.
  async function replacePlayer() {
    if (nativeVideo) { setStatus('Đã thay player rồi — đang chạy video gốc.'); return; }
    const sel = scanList[+videoSel.value];
    const frame = (sel && sel.kind === 'iframe') ? sel.el
      : pickedIframe || (findPlayerIframes(1)[0] || {}).el;
    if (!frame || !document.contains(frame)) {
      setStatus('Chưa chọn khung player nào — bấm Quét lại rồi chọn Khung trong dropdown.');
      return;
    }
    const id = playerVideoId(frame);
    if (!id) { setStatus('Không lấy được id video từ khung này — chỉ thay được player của wogplayer.'); return; }
    if (!canPlayNativeHls()) {
      setStatus('Trình duyệt này không phát được video gốc (host video chặn Chrome tải playlist) — dùng iPhone/Safari để thay player. Ở lại đây thì bấm Bắt đầu để chạy theo đồng hồ.');
      return;
    }
    setStatus('Đang lấy link video gốc…');
    let cfg = null;
    try {
      const r = await fetch(`${PROXY_BASE}/api/player-config?id=${id}&d=${encodeURIComponent(location.hostname)}`);
      cfg = await r.json();
    } catch (_) { /* rớt xuống báo lỗi bên dưới */ }
    const file = cfg && cfg.sources && cfg.sources[0] && cfg.sources[0].file;
    if (!file) { setStatus('Không lấy được link video gốc — kiểm tra mạng rồi thử lại.'); return; }
    const v = document.createElement('video');
    v.src = file;
    v.controls = true;      // thanh tua/chỉnh âm lượng của video gốc — tua thoải mái
    v.playsInline = true;
    v.preload = 'auto';
    v.style.cssText = 'width:100%;height:100%;display:block;background:#000;';
    const parent = frame.parentElement;
    if (!parent) { setStatus('Không thế chỗ được khung player.'); return; }
    stopRunning();   // dừng chế độ đồng hồ nếu đang chạy
    parent.replaceChild(v, frame);   // iframe bị gỡ thì nó dừng hẳn, khỏi chồng tiếng
    replacedIframe = frame;
    nativeVideo = v;
    pickedIframe = null;   // không còn khung để chạy đồng hồ nữa
    setVideo(v);
    hidePlayerNotice();
    updateReplaceBtn();
    if (cues.length) {
      startRunning();
      setStatus('Đã thay player bằng video gốc — phụ đề khớp 100% theo video, tua thoải mái. (Quảng cáo của player gốc không còn; bấm "Khôi phục player" để về lại.)');
    } else {
      setStatus('Đã thay player bằng video gốc — chưa có phụ đề: chọn file .srt hoặc tìm trên SubtitleCat rồi bấm Bắt đầu (sẽ khớp 100%, tua thoải mái).');
    }
  }
  // Trả lại player gốc (iframe cũ gắn lại chỗ cũ, tải lại từ đầu).
  function restorePlayer() {
    if (!replacedIframe || !nativeVideo) return;
    stopRunning();
    const parent = nativeVideo.parentElement;
    if (parent) parent.replaceChild(replacedIframe, nativeVideo);
    nativeVideo = null;
    pickedIframe = replacedIframe;
    replacedIframe = null;
    setVideo(null);
    showPlayerNotice([{ el: pickedIframe, url: pickedIframe.getAttribute('src') || '' }]);
    updateReplaceBtn();
    setStatus('Đã khôi phục player gốc. Bấm Bắt đầu để chạy phụ đề theo đồng hồ.');
  }
  // Popup tự chuyển sang tab video (hiện giữa màn hình, đếm ngược 10 giây):
  // video chính nằm trong khung player nên phụ đề không chạy được ở trang
  // này — chuyển sang tab video rồi chạy lại lệnh ở đó là phụ đề bám video.
  // Trình duyệt chỉ cho mở tab trong cú bấm thật nên sau 10 giây mà mở bị
  // chặn (window.open trả null) thì popup giữ lại, báo rõ để bấm "Chuyển ngay".
  let jumpTimer = null;
  let jumpEl = null;
  function showJumpPopup(p) {
    if (jumpEl) return;   // chỉ hiện 1 lần mỗi lần chạy lệnh
    const url = (p && p.url) || '';
    jumpEl = document.createElement('div');
    Object.assign(jumpEl.style, {
      position: 'fixed', inset: '0', zIndex: '2147483647',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,.65)', fontFamily: 'system-ui, sans-serif',
    });
    const box = document.createElement('div');
    Object.assign(box.style, {
      background: '#18181b', color: '#fff', border: '1px solid #0ea5a4',
      borderRadius: '12px', padding: '20px 22px', maxWidth: '330px', width: 'calc(100vw - 48px)',
      textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,.6)',
    });
    const title = document.createElement('div');
    title.textContent = 'Chuyển sang tab video';
    title.style.cssText = 'font-size:17px;font-weight:700;margin-bottom:10px;';
    const msg = document.createElement('div');
    msg.textContent = 'Video chính nằm trong khung player nên phụ đề không chạy được ở trang này. Sẽ tự chuyển sang tab video sau 10 giây — sang đó, chạy lại lệnh 1 dòng rồi bấm Bắt đầu là phụ đề chạy theo video.';
    msg.style.cssText = 'font-size:14px;line-height:1.5;color:#e4e4e7;margin-bottom:12px;text-align:left;';
    const count = document.createElement('div');
    count.style.cssText = 'font-size:32px;font-weight:700;color:#14b8a6;margin-bottom:12px;';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;justify-content:center;';
    const goBtn = mkBtn('Chuyển ngay', '#16a34a');
    const cancelBtn = mkBtn('Hủy', '#555');
    row.append(goBtn, cancelBtn);
    const warn = document.createElement('div');
    warn.style.cssText = 'font-size:13px;color:#fbbf24;margin-top:10px;display:none;';
    box.append(title, msg, count, row, warn);
    jumpEl.appendChild(box);
    document.body.appendChild(jumpEl);
    const doJump = () => {
      if (!url) { hideJumpPopup(); setStatus('Không lấy được link tab video.'); return; }
      const w = (origOpen || window.open).call(window, url, '_blank');
      if (!w) {
        // Trình duyệt chặn mở tab tự động (không phải cú bấm) — giữ popup
        // lại, hiện cảnh báo rõ để bấm "Chuyển ngay".
        clearTimeout(jumpTimer);
        warn.textContent = 'Trình duyệt đã chặn mở tab tự động — bấm "Chuyển ngay" để chuyển.';
        warn.style.display = '';
        count.textContent = 'Đã chặn';
        return;
      }
      hideJumpPopup();
    };
    goBtn.onclick = doJump;
    cancelBtn.onclick = () => {
      hideJumpPopup();
      setStatus('Đã hủy chuyển tab — bấm Bắt đầu để chạy phụ đề theo đồng hồ, hoặc bấm "Thay player" để khớp 100%.');
    };
    let left = 10;
    const tick = () => {
      count.textContent = left + ' giây';
      if (left <= 0) { doJump(); return; }
      left--;
      jumpTimer = setTimeout(tick, 1000);
    };
    tick();
  }
  function hideJumpPopup() {
    clearTimeout(jumpTimer);
    jumpTimer = null;
    if (jumpEl && jumpEl.parentElement) jumpEl.parentElement.removeChild(jumpEl);
    jumpEl = null;
  }
  // Cuộn tới khung tìm phụ đề + focus ô gõ (khi bấm Bắt đầu mà chưa có phụ đề)
  function focusSubSearch() {
    try { catBox.scrollIntoView({ block: 'nearest' }); catInput.focus(); } catch (_) {}
  }
  // Bấm nút Bắt đầu/Dừng (1 nút đổi trạng thái). fromUserGesture=true chỉ khi
  // gọi từ cú bấm thật — khi đó mới được mở tab player (trình duyệt chặn
  // popup nếu mở ngoài cử chỉ). Gọi tự động (tải xong phụ đề, chạy lại lệnh)
  // thì đi đường quét bình thường, không tự mở tab.
  function requestStart(fromUserGesture) {
    if (running) { stopRunning(true); return; }
    if (scanning) return;
    if (!cues.length) {
      setStatus('Chưa có phụ đề — chọn file .srt hoặc tìm trên SubtitleCat bên dưới.');
      focusSubSearch();
      return;
    }
    if (!video && !findVideos().length) {
      const sel = scanList[+videoSel.value];
      const frame = (sel && sel.kind === 'iframe') ? sel
        : (pickedIframe ? { el: pickedIframe } : null);
      const players = frame ? [frame] : findPlayerIframes(1);
      // Đã chọn khung player: chạy phụ đề NGAY Ở TRANG CHÍNH, lớp nằm trên
      // khung, theo đồng hồ (chỉ khi bấm thật — đồng hồ phải bấm cùng lúc play).
      if (players.length && fromUserGesture) {
        pickedIframe = players[0].el;
        savePicked({ type: 'iframe', src: pickedIframe.getAttribute('src') || '', host: players[0].host || '' });
        startRunning();
        return;
      }
    }
    scanning = true;
    updateToggleBtn();
    scanLeft = 8;   // quét tối đa ~4 giây rồi dừng hẳn
    scanAndStart();
  }
  toggleBtn.onclick = () => requestStart(true);

  /* ---------- Gỡ bỏ sạch ---------- */
  function destroy(userClose) {
    destroyed = true;
    clearTimeout(scanTimer);
    clearTimeout(cueTimer);
    // Chạy lại lệnh (không phải bấm ✕): lưu mốc đang chạy để bản mới tự
    // nối tiếp phụ đề ngay, kể cả chế độ đồng hồ trên khung player.
    if (userClose) clearResume();
    else if (running) saveResume();
    if (replacedIframe) restorePlayer();   // trả lại player gốc trước khi gỡ tool
    stopRunning();
    hideJumpPopup();
    removeNativeTrack();
    stopWatchForVideo();
    clearTimeout(bridgeIdleTimer);
    if (bridgeFrame) { bridgeFrame.remove(); bridgeFrame = null; bridgeReady = null; }
    exitPickMode();
    applyAdBlock(false);
    document.removeEventListener('fullscreenchange', onFs);
    document.removeEventListener('keydown', onKey);
    if (panel.parentElement) panel.parentElement.removeChild(panel);
    if (pickCancelBtn && pickCancelBtn.parentElement) pickCancelBtn.parentElement.removeChild(pickCancelBtn);
    if (parentEl && parentEl.style.position === 'relative') {
      parentEl.style.position = parentOrigPos;
    }
    if (window.__srtInjector && window.__srtInjector.destroy === destroy) {
      delete window.__srtInjector;
    }
  }
  closeBtn.onclick = () => destroy(true);

  function onFs() {
    if (!running) return;
    attachOverlay();
    syncNativeTrack();
    updateSub();
  }
  document.addEventListener('fullscreenchange', onFs);

  window.__srtInjector = {
    destroy,
    start: () => requestStart(false),
    stop: stopRunning,
    setVideo,
    replacePlayer,
    restorePlayer,
    refreshVideoList,
    loadText,
    get cues() { return cues; },
    get video() { return video; },
    get nativeVideo() { return nativeVideo; },
    get running() { return running; },
    get time() { return getTime(); },
    get iframeMode() { return iframeMode; },
  };

  /* ---------- Khởi động ---------- */
  document.body.appendChild(panel);
  loadSavedFile();   // nạp file .srt đã lưu sẵn (nếu có) — chưa chạy phụ đề
  applyAdBlock(settings.adBlock);
  const pickedOk = applyPicked();   // dùng lại video/khung đã lưu bằng cách bấm chọn
  // Nếu trang không có video trực tiếp mà có iframe player thì hiện hướng dẫn
  // ngay + popup tự chuyển sang tab video sau 10 giây.
  if (!video && !findVideos().length) {
    const players = findPlayerIframes(1);   // chỉ iframe giống player mới tự hiện nút
    if (players.length) { showPlayerNotice(players); showJumpPopup(players[0]); }
  }
  document.addEventListener('keydown', onKey);   // Esc hủy chọn video
  updateStatus(true);
  // Tự động khi chạy lệnh: có file lưu sẵn thì chạy phụ đề luôn.
  // Đang chạy dở mà chạy lại lệnh/tải lại trang: nối tiếp đúng chỗ cũ
  // (kể cả đồng hồ khung player, cộng thêm thời gian đã trôi qua).
  if (cues.length) {
    const resume = loadResume();
    if (video) startRunning();
    else if (pickedIframe && resume && resume.iframeMode) {
      const elapsed = Math.max(0, (Date.now() - (resume.at || Date.now())) / 1000);
      clockFrozen = Math.max(0, (resume.clock || 0) + elapsed);
      startRunning();
    } else requestStart(false);
  }
  console.log('%c[SRT Injector] đã sẵn sàng. Chọn file .srt (chỉ cần 1 lần, sẽ lưu sẵn) rồi bấm Bắt đầu.',
    'color:#0ea5a4;font-weight:bold;');
})();

/* ================= PHẦN 2: REDIRECT BLOCKER ================= */
// =====================================================================
// Redirect Blocker — chặn chuyển hướng siêu cấp (DevTools console)
// ---------------------------------------------------------------------
// Dán 1 dòng loader vào console (xem README) là trang bị "đóng đinh":
// mọi cố gắng chuyển hướng từ trong trang đều bị chặn và ghi log.
//
// Các lớp chặn:
//   1. Navigation API (Chrome/Edge): hủy mọi sự kiện navigate —
//      location.href/assign/replace, bấm link, submit form,
//      meta refresh, back/forward, reload, pushState đổi đường dẫn.
//   2. Bắt click / middle-click vào link (capture) — cho cả
//      Firefox/Safari không có Navigation API.
//   3. Bắt submit form + vá form.submit()/requestSubmit().
//   4. Vá window.open() — mở tab/cửa sổ mới bị chặn, trả cửa sổ giả.
//   5. Xóa <meta http-equiv="refresh"> hiện có và mới thêm vào.
//   6. Vá history.pushState/replaceState/back/forward/go.
//   7. Gỡ service worker hiện có + chặn đăng ký mới (SW hay dùng
//      để chuyển hướng ngầm).
//   8. beforeunload — lớp cuối: trình duyệt hỏi "Ở lại?" nếu còn
//      đường nào lọt qua (kể cả khi đóng tab/tải lại trang).
//
// Giới hạn thật của trình duyệt (không script nào trong trang vượt
// được): redirect HTTP từ server ngay khi tải trang lần đầu, và
// người dùng tự gõ địa chỉ/bấm bookmark. Ngoài 2 cái đó, chuyển
// hướng từ trong trang bị chặn hết.
//
// Bấm vào huy hiệu góc trái dưới để BẬT/TẮT. Chạy lại lệnh loader
// để reset sạch. API: __redirectBlocker.on()/off()/toggle()/log
// =====================================================================
(() => {
  'use strict';

  // ---------------- cấu hình ----------------
  const ALLOW_HASH = true;        // cho phép nhảy neo #mục trong trang
  const ALLOW_DOWNLOAD = true;    // cho phép tải file (không rời trang)
  const BLOCK_FETCH_REDIRECT = false; // true: fetch không được theo redirect

  // Chạy lại = gỡ bản cũ trước, tránh chồng lớp.
  if (window.__redirectBlocker && window.__redirectBlocker._destroy) {
    window.__redirectBlocker._destroy();
  }

  const state = {
    enabled: true,
    count: 0,
    log: [],
    observer: null,
    badge: null,
    orig: {},
  };

  function note(kind, target) {
    state.count++;
    const entry = { time: new Date().toISOString(), kind, target: String(target || '') };
    state.log.push(entry);
    console.warn(`[RedirectBlocker] Đã chặn ${kind}: ${entry.target} (tổng ${state.count})`);
    renderBadge();
  }

  function isHashOnly(url) {
    try {
      const u = new URL(url, location.href);
      const c = new URL(location.href);
      return u.origin === c.origin && u.pathname === c.pathname && u.search === c.search;
    } catch {
      return false;
    }
  }

  // ---------------- lớp 1: Navigation API ----------------
  function onNavigate(e) {
    if (!state.enabled) return;
    if (ALLOW_DOWNLOAD && e.downloadRequest) return;
    const dest = e.destination && e.destination.url;
    if (ALLOW_HASH && dest && e.destination.sameDocument && isHashOnly(dest)) return;
    e.preventDefault();
    note(`navigate:${e.navigationType}`, dest);
  }
  if (window.navigation && window.navigation.addEventListener) {
    window.navigation.addEventListener('navigate', onNavigate);
  }

  // ---------------- lớp 2: click vào link ----------------
  function anchorOf(node) {
    return node && node.closest ? node.closest('a[href], area[href]') : null;
  }
  function onClick(e) {
    if (!state.enabled) return;
    const a = anchorOf(e.target);
    if (!a) return;
    const href = a.href || '';
    if (ALLOW_DOWNLOAD && a.hasAttribute('download')) return;
    if (ALLOW_HASH && href && isHashOnly(href) && !/^javascript:/i.test(href)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    note('click-link', href);
  }
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);

  // ---------------- lớp 3: form ----------------
  function onSubmit(e) {
    if (!state.enabled) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    note('submit-form', (e.target && e.target.action) || location.href);
  }
  document.addEventListener('submit', onSubmit, true);

  state.orig.formSubmit = HTMLFormElement.prototype.submit;
  state.orig.formRequestSubmit = HTMLFormElement.prototype.requestSubmit;
  HTMLFormElement.prototype.submit = function () {
    if (!state.enabled) return state.orig.formSubmit.apply(this, arguments);
    note('form.submit()', this.action || location.href);
  };
  if (state.orig.formRequestSubmit) {
    HTMLFormElement.prototype.requestSubmit = function () {
      if (!state.enabled) return state.orig.formRequestSubmit.apply(this, arguments);
      note('form.requestSubmit()', this.action || location.href);
    };
  }

  // ---------------- lớp 4: window.open ----------------
  state.orig.open = window.open;
  window.open = function (url) {
    if (!state.enabled) return state.orig.open.apply(window, arguments);
    note('window.open', url || '(trống)');
    // Cửa sổ giả để code của trang không vỡ khi gọi .focus()/.close()
    return {
      closed: false,
      opener: null,
      focus() {}, blur() {},
      close() { this.closed = true; },
      postMessage() {},
      location: { href: '', assign() {}, replace() {}, reload() {} },
      document: { write() {}, writeln() {}, open() {}, close() {} },
    };
  };

  // ---------------- lớp 5: meta refresh ----------------
  function killMetaRefresh(root) {
    if (!state.enabled || !root || !root.querySelectorAll) return;
    root.querySelectorAll('meta[http-equiv="refresh" i]').forEach((m) => {
      note('meta-refresh', m.getAttribute('content') || '');
      m.remove();
    });
  }
  killMetaRefresh(document);
  state.observer = new MutationObserver((mutations) => {
    if (!state.enabled) return;
    for (const mu of mutations) {
      if (mu.type === 'attributes' && mu.target.tagName === 'META') {
        killMetaRefresh(document);
      }
      mu.addedNodes && mu.addedNodes.forEach((n) => {
        if (n.nodeType === 1) {
          if (n.tagName === 'META') killMetaRefresh(document);
          else killMetaRefresh(n);
        }
      });
    }
  });
  state.observer.observe(document.documentElement, {
    childList: true, subtree: true,
    attributes: true, attributeFilter: ['http-equiv', 'content'],
  });

  // ---------------- lớp 6: history ----------------
  state.orig.pushState = history.pushState;
  state.orig.replaceState = history.replaceState;
  state.orig.back = history.back;
  state.orig.forward = history.forward;
  state.orig.go = history.go;
  function guardState(orig, kind) {
    return function (data, unused, url) {
      if (!state.enabled) return orig.apply(history, arguments);
      if (url != null && !(ALLOW_HASH && isHashOnly(url))) {
        note(kind, url);
        return;
      }
      return orig.apply(history, arguments);
    };
  }
  history.pushState = guardState(state.orig.pushState, 'history.pushState');
  history.replaceState = guardState(state.orig.replaceState, 'history.replaceState');
  history.back = function () {
    if (!state.enabled) return state.orig.back.apply(history, arguments);
    note('history.back', location.href);
  };
  history.forward = function () {
    if (!state.enabled) return state.orig.forward.apply(history, arguments);
    note('history.forward', location.href);
  };
  history.go = function () {
    if (!state.enabled) return state.orig.go.apply(history, arguments);
    note('history.go', location.href);
  };

  // ---------------- lớp 7: service worker ----------------
  if (navigator.serviceWorker) {
    navigator.serviceWorker.getRegistrations
      && navigator.serviceWorker.getRegistrations()
        .then((regs) => regs.forEach((r) => r.unregister()))
        .catch(() => {});
    if (navigator.serviceWorker.register) {
      state.orig.swRegister = navigator.serviceWorker.register.bind(navigator.serviceWorker);
      navigator.serviceWorker.register = function (url) {
        if (!state.enabled) return state.orig.swRegister.apply(null, arguments);
        note('serviceWorker.register', url);
        return Promise.reject(new Error('[RedirectBlocker] Đăng ký service worker bị chặn'));
      };
    }
  }

  // ---------------- lớp 8: beforeunload (lớp cuối) ----------------
  function onBeforeUnload(e) {
    if (!state.enabled) return;
    e.preventDefault();
    e.returnValue = '';
    return '';
  }
  window.addEventListener('beforeunload', onBeforeUnload);

  // ---------------- tùy chọn: fetch redirect ----------------
  if (BLOCK_FETCH_REDIRECT && window.fetch) {
    state.orig.fetch = window.fetch;
    window.fetch = function (input, init) {
      if (!state.enabled) return state.orig.fetch.apply(window, arguments);
      const opts = Object.assign({}, init, { redirect: 'error' });
      return state.orig.fetch.call(window, input, opts);
    };
  }

  // ---------------- huy hiệu BẬT/TẮT ----------------
  function renderBadge() {
    if (!state.badge) return;
    state.badge.textContent = state.enabled
      ? `🛡️ Chặn chuyển hướng: BẬT • Đã chặn: ${state.count} (bấm để tắt)`
      : `🔓 Chặn chuyển hướng: TẮT • Đã chặn: ${state.count} (bấm để bật)`;
    state.badge.style.background = state.enabled ? '#0f5132' : '#6c757d';
  }
  function mountBadge() {
    const b = document.createElement('div');
    b.id = '__redirect-blocker-badge';
    b.style.cssText = [
      'position:fixed', 'left:12px', 'bottom:12px', 'z-index:2147483647',
      'color:#fff', 'font:13px/1.4 system-ui,sans-serif',
      'padding:8px 12px', 'border-radius:999px', 'cursor:pointer',
      'box-shadow:0 2px 10px rgba(0,0,0,.35)', 'user-select:none',
    ].join(';');
    b.title = 'Redirect Blocker — bấm để bật/tắt chặn chuyển hướng';
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      api.toggle();
    }, true);
    (document.body || document.documentElement).appendChild(b);
    state.badge = b;
    renderBadge();
  }
  if (document.body) mountBadge();
  else document.addEventListener('DOMContentLoaded', mountBadge, { once: true });

  // ---------------- API + gỡ sạch ----------------
  const api = {
    on() { state.enabled = true; renderBadge(); console.warn('[RedirectBlocker] BẬT'); },
    off() { state.enabled = false; renderBadge(); console.warn('[RedirectBlocker] TẮT'); },
    toggle() { state.enabled = !state.enabled; renderBadge(); console.warn('[RedirectBlocker] ' + (state.enabled ? 'BẬT' : 'TẮT')); },
    get enabled() { return state.enabled; },
    get count() { return state.count; },
    get log() { return state.log.slice(); },
    _destroy() {
      state.enabled = false;
      if (window.navigation && window.navigation.removeEventListener) {
        window.navigation.removeEventListener('navigate', onNavigate);
      }
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('auxclick', onClick, true);
      document.removeEventListener('submit', onSubmit, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (state.observer) state.observer.disconnect();
      HTMLFormElement.prototype.submit = state.orig.formSubmit;
      if (state.orig.formRequestSubmit) HTMLFormElement.prototype.requestSubmit = state.orig.formRequestSubmit;
      window.open = state.orig.open;
      history.pushState = state.orig.pushState;
      history.replaceState = state.orig.replaceState;
      history.back = state.orig.back;
      history.forward = state.orig.forward;
      history.go = state.orig.go;
      if (state.orig.swRegister && navigator.serviceWorker) {
        navigator.serviceWorker.register = state.orig.swRegister;
      }
      if (state.orig.fetch) window.fetch = state.orig.fetch;
      if (state.badge) state.badge.remove();
      if (window.__redirectBlocker === api) delete window.__redirectBlocker;
    },
  };
  window.__redirectBlocker = api;
  console.warn('[RedirectBlocker] Đã bật chặn chuyển hướng. Bấm huy hiệu góc trái dưới để tắt, hoặc __redirectBlocker.off()');
})();
