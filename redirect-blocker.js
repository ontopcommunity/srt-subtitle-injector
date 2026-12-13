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
