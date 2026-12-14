(function (window, document) {
  "use strict";

  var ROOT_ID = "wa-chat-widget-root";
  var HEX_RE = /^#[0-9a-fA-F]{6}$/;
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || "";

  var PRESET_SVGS = {
    support:
      '<svg viewBox="0 0 120 72" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="60" cy="36" r="30" fill="#ECFDF5"/>' +
      '<path d="M40 38c0-11 9-20 20-20s20 9 20 20" stroke="#10B981" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="34" y="34" width="10" height="16" rx="5" fill="#059669"/>' +
      '<rect x="76" y="34" width="10" height="16" rx="5" fill="#059669"/>' +
      '<circle cx="60" cy="40" r="12" fill="#A7F3D0"/>' +
      '<path d="M48 56c3 4 7 6 12 6h8" stroke="#059669" stroke-width="3" stroke-linecap="round"/>' +
      "</svg>",
    team:
      '<svg viewBox="0 0 120 72" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="42" cy="30" r="10" fill="#D1FAE5"/><circle cx="78" cy="30" r="10" fill="#D1FAE5"/>' +
      '<circle cx="60" cy="26" r="12" fill="#6EE7B7"/>' +
      '<path d="M26 58c0-8 7-14 16-14s16 6 16 14" fill="#A7F3D0"/>' +
      '<path d="M62 58c0-8 7-14 16-14s16 6 16 14" fill="#A7F3D0"/>' +
      '<path d="M42 60c0-10 8-17 18-17s18 7 18 17" fill="#10B981"/>' +
      "</svg>",
    finance:
      '<svg viewBox="0 0 120 72" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="28" y="16" width="64" height="42" rx="10" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="2"/>' +
      '<path d="M40 46l12-12 10 8 16-16" stroke="#059669" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="78" cy="26" r="4" fill="#10B981"/>' +
      "</svg>",
    store:
      '<svg viewBox="0 0 120 72" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M32 28h56l-5 28H37l-5-28z" fill="#A7F3D0" stroke="#059669" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M46 28v-4a14 14 0 0128 0v4" stroke="#059669" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="51" cy="40" r="2.5" fill="#047857"/><circle cx="69" cy="40" r="2.5" fill="#047857"/>' +
      "</svg>",
  };

  var WA_ICON_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.12c-.24.69-1.42 1.32-1.97 1.4-.52.08-1.18.11-1.91-.12-.45-.14-1.02-.34-1.75-.66-3.08-1.33-5.09-4.43-5.24-4.63-.15-.2-1.25-1.66-1.25-3.17 0-1.51.79-2.25 1.07-2.56.28-.3.61-.38.81-.38.2 0 .41.01.59.01.19 0 .45-.07.7.54.26.62.88 2.14.95 2.3.08.15.13.34.03.54-.1.2-.15.33-.3.5-.15.18-.32.4-.46.54-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.41-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.36.08.13.08.76-.16 1.45z"/>' +
    "</svg>";

  var state = {
    host: null,
    shadow: null,
    wrap: null,
    card: null,
    launcher: null,
    textarea: null,
    startBtn: null,
    config: null,
    isOpen: false,
    hidden: false,
    mql: null,
    onMediaChange: null,
    onKeyDown: null,
    fetchSeq: 0,
  };

  function safeHex(val, fallback) {
    return typeof val === "string" && HEX_RE.test(val.trim()) ? val.trim() : fallback;
  }

  function safeHttpsUrl(val) {
    if (typeof val !== "string") return null;
    try {
      var parsed = new URL(val);
      return parsed.protocol === "https:" ? parsed.toString() : null;
    } catch (_) {
      return null;
    }
  }

  function clampSpacing(val, fallback) {
    var num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(0, Math.min(200, Math.round(num)));
  }

  function resolveOrigin(opts) {
    if (opts && typeof opts.apiBase === "string" && opts.apiBase) {
      return opts.apiBase.replace(/\/$/, "");
    }
    if (SCRIPT_SRC) {
      try {
        return new URL(SCRIPT_SRC).origin;
      } catch (_) {}
    }
    return window.location.origin;
  }

  function resolveMessage(template) {
    var txt = String(template || "");
    try {
      txt = txt.replace(/\{pageUrl\}/g, window.location.href);
      txt = txt.replace(/\{pageTitle\}/g, document.title || "");
    } catch (_) {}
    return txt;
  }

  function buildWaUrl(phone, text) {
    var digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return "#";
    var msg = String(text || "").trim();
    return msg ? "https://wa.me/" + digits + "?text=" + encodeURIComponent(msg) : "https://wa.me/" + digits;
  }

  function applyPlacement() {
    if (!state.wrap || !state.config) return;
    var cfg = state.config;
    var mobile = state.mql ? state.mql.matches : window.innerWidth <= 767;
    var pos = (mobile ? cfg.mobilePosition : cfg.desktopPosition) === "left" ? "left" : "right";
    var side = clampSpacing(mobile ? cfg.mobileSideSpacing : cfg.desktopSideSpacing, mobile ? 16 : 20);
    var bottom = clampSpacing(mobile ? cfg.mobileBottomSpacing : cfg.desktopBottomSpacing, mobile ? 16 : 20);

    state.wrap.style.bottom = bottom + "px";
    state.wrap.style.left = pos === "left" ? side + "px" : "auto";
    state.wrap.style.right = pos === "right" ? side + "px" : "auto";
    state.wrap.style.alignItems = pos === "left" ? "flex-start" : "flex-end";
  }

  function syncOpenState() {
    if (!state.card || !state.launcher) return;
    state.card.classList.toggle("open", state.isOpen);
    state.card.setAttribute("aria-hidden", state.isOpen ? "false" : "true");
    state.launcher.setAttribute("aria-expanded", state.isOpen ? "true" : "false");
    if (state.isOpen && state.textarea) {
      setTimeout(function () {
        if (state.textarea) state.textarea.focus();
      }, 40);
    }
  }

  function destroyWidget() {
    if (state.mql && state.onMediaChange) {
      if (state.mql.removeEventListener) state.mql.removeEventListener("change", state.onMediaChange);
      else if (state.mql.removeListener) state.mql.removeListener(state.onMediaChange);
    }
    if (state.onKeyDown) {
      document.removeEventListener("keydown", state.onKeyDown);
    }
    if (state.host && state.host.parentNode) {
      state.host.parentNode.removeChild(state.host);
    }
    state.host = null;
    state.shadow = null;
    state.wrap = null;
    state.card = null;
    state.launcher = null;
    state.textarea = null;
    state.startBtn = null;
    state.mql = null;
    state.onMediaChange = null;
    state.onKeyDown = null;
    state.isOpen = false;
  }

  function renderWidget(cfg) {
    destroyWidget();
    state.config = cfg;

    var colorFrom = safeHex(cfg.colorFrom, "#12c665");
    var colorTo = safeHex(cfg.colorTo, "#009446");
    var gradient = "linear-gradient(135deg, " + colorFrom + " 0%, " + colorTo + " 100%)";

    var host = document.createElement("div");
    host.id = ROOT_ID;
    var shadow = host.attachShadow({ mode: "open" });

    var style = document.createElement("style");
    style.textContent =
      ":host{all:initial;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}" +
      "*{box-sizing:border-box;margin:0;padding:0;}" +
      ".wrap{position:fixed;z-index:2147483000;display:flex;flex-direction:column;gap:12px;}" +
      ".wrap.hidden{display:none!important;}" +
      ".card{width:min(340px,calc(100vw - 32px));background:#fff;border-radius:18px;border:1px solid rgba(15,23,42,.08);box-shadow:0 20px 45px rgba(15,23,42,.18);overflow:hidden;opacity:0;transform:translateY(10px) scale(.97);pointer-events:none;transition:opacity .18s ease,transform .18s ease;display:none;}" +
      ".card.open{display:block;opacity:1;transform:translateY(0) scale(1);pointer-events:auto;}" +
      ".hdr{padding:16px 18px;color:#fff;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;background:" + gradient + ";}" +
      ".hdr-text{min-width:0;}" +
      ".hdr-title{font-size:15.5px;font-weight:700;line-height:1.25;word-break:break-word;}" +
      ".hdr-sub{font-size:12px;line-height:1.35;color:rgba(255,255,255,.92);margin-top:2px;word-break:break-word;}" +
      ".close{background:rgba(255,255,255,.2);border:none;color:#fff;width:28px;height:28px;border-radius:999px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1;flex-shrink:0;}" +
      ".close:hover{background:rgba(255,255,255,.32);}" +
      ".body{padding:16px 18px;display:flex;flex-direction:column;gap:12px;background:#fff;color:#1e293b;}" +
      ".media{display:flex;justify-content:center;align-items:center;}" +
      ".media svg{width:112px;height:68px;display:block;}" +
      ".media img{width:72px;height:72px;object-fit:cover;border-radius:14px;border:1px solid #e2e8f0;}" +
      ".intro{font-size:13.5px;line-height:1.45;color:#475569;white-space:pre-line;word-break:break-word;}" +
      ".input{width:100%;min-height:66px;resize:none;border:1px solid #cbd5e1;border-radius:12px;padding:10px 12px;font:inherit;font-size:13.5px;line-height:1.4;color:#0f172a;background:#f8fafc;outline:none;}" +
      ".input:focus{border-color:" + colorFrom + ";background:#fff;}" +
      ".cta{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:11px 16px;border-radius:999px;color:#fff;font-size:14px;font-weight:600;text-decoration:none;background:" + gradient + ";box-shadow:0 6px 16px rgba(0,0,0,.12);transition:filter .15s ease,transform .15s ease;}" +
      ".cta:hover{filter:brightness(1.05);transform:translateY(-1px);}" +
      ".cta svg{width:18px;height:18px;flex-shrink:0;}" +
      ".ftr{padding:0 18px 12px;text-align:center;font-size:11px;color:#94a3b8;}" +
      ".launcher{border:none;cursor:pointer;color:#fff;background:" + gradient + ";box-shadow:0 8px 24px rgba(15,23,42,.2);display:inline-flex;align-items:center;justify-content:center;gap:10px;font:inherit;font-weight:600;transition:transform .16s ease,box-shadow .16s ease;}" +
      ".launcher:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(15,23,42,.24);}" +
      ".launcher.full{height:50px;padding:0 20px;border-radius:999px;font-size:15px;}" +
      ".launcher.mini{width:56px;height:56px;padding:0;border-radius:999px;}" +
      ".launcher svg{width:24px;height:24px;flex-shrink:0;}" +
      ".launcher.mini svg{width:28px;height:28px;}";

    var wrap = document.createElement("div");
    wrap.className = "wrap" + (state.hidden ? " hidden" : "");

    var card = document.createElement("div");
    card.className = "card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", cfg.greeting || "WhatsApp Chat");
    card.setAttribute("aria-hidden", "true");

    var hdr = document.createElement("div");
    hdr.className = "hdr";
    var hdrText = document.createElement("div");
    hdrText.className = "hdr-text";
    var hdrTitle = document.createElement("div");
    hdrTitle.className = "hdr-title";
    hdrTitle.textContent = cfg.greeting || "Hi there!";
    hdrText.appendChild(hdrTitle);
    if (cfg.headerSubtitle) {
      var hdrSub = document.createElement("div");
      hdrSub.className = "hdr-sub";
      hdrSub.textContent = cfg.headerSubtitle;
      hdrText.appendChild(hdrSub);
    }
    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "close";
    closeBtn.setAttribute("aria-label", "Close chat widget");
    closeBtn.textContent = "\u00d7";
    closeBtn.addEventListener("click", function () {
      state.isOpen = false;
      syncOpenState();
    });
    hdr.appendChild(hdrText);
    hdr.appendChild(closeBtn);

    var body = document.createElement("div");
    body.className = "body";

    var customUrl = cfg.imagePreset === "custom" ? safeHttpsUrl(cfg.customImageUrl) : null;
    if (customUrl) {
      var imgWrap = document.createElement("div");
      imgWrap.className = "media";
      var img = document.createElement("img");
      img.src = customUrl;
      img.alt = cfg.greeting || "Business avatar";
      imgWrap.appendChild(img);
      body.appendChild(imgWrap);
    } else if (cfg.imagePreset && cfg.imagePreset !== "none" && PRESET_SVGS[cfg.imagePreset]) {
      var svgWrap = document.createElement("div");
      svgWrap.className = "media";
      svgWrap.innerHTML = PRESET_SVGS[cfg.imagePreset];
      body.appendChild(svgWrap);
    }

    if (cfg.introMessage) {
      var intro = document.createElement("p");
      intro.className = "intro";
      intro.textContent = cfg.introMessage;
      body.appendChild(intro);
    }

    var textarea = document.createElement("textarea");
    textarea.className = "input";
    textarea.rows = 2;
    textarea.setAttribute("aria-label", "Message");
    textarea.value = resolveMessage(cfg.prefilledMessage || "");
    body.appendChild(textarea);

    var startBtn = document.createElement("a");
    startBtn.className = "cta";
    startBtn.target = "_blank";
    startBtn.rel = "noopener noreferrer";
    startBtn.innerHTML = WA_ICON_SVG;
    var startTxt = document.createElement("span");
    startTxt.textContent = cfg.ctaText || "Start Chat";
    startBtn.appendChild(startTxt);

    var updateHref = function () {
      startBtn.href = buildWaUrl(cfg.phoneNumber, textarea.value);
    };
    updateHref();
    textarea.addEventListener("input", updateHref);
    startBtn.addEventListener("click", updateHref);
    body.appendChild(startBtn);

    card.appendChild(hdr);
    card.appendChild(body);

    if (cfg.poweredBy) {
      var ftr = document.createElement("div");
      ftr.className = "ftr";
      ftr.textContent = "Powered by " + cfg.poweredBy;
      card.appendChild(ftr);
    }

    var launcher = document.createElement("button");
    launcher.type = "button";
    var isMini = cfg.formFactor === "mini";
    launcher.className = "launcher " + (isMini ? "mini" : "full");
    launcher.setAttribute("aria-label", cfg.buttonText || "Chat on WhatsApp");
    launcher.setAttribute("aria-expanded", "false");
    launcher.innerHTML = WA_ICON_SVG;
    if (!isMini) {
      var lbl = document.createElement("span");
      lbl.textContent = cfg.buttonText || "Chat with us";
      launcher.appendChild(lbl);
    }
    launcher.addEventListener("click", function () {
      state.isOpen = !state.isOpen;
      syncOpenState();
    });

    wrap.appendChild(card);
    wrap.appendChild(launcher);
    shadow.appendChild(style);
    shadow.appendChild(wrap);

    state.host = host;
    state.shadow = shadow;
    state.wrap = wrap;
    state.card = card;
    state.launcher = launcher;
    state.textarea = textarea;
    state.startBtn = startBtn;

    state.mql = window.matchMedia ? window.matchMedia("(max-width: 767px)") : null;
    state.onMediaChange = function () {
      applyPlacement();
    };
    if (state.mql) {
      if (state.mql.addEventListener) state.mql.addEventListener("change", state.onMediaChange);
      else if (state.mql.addListener) state.mql.addListener(state.onMediaChange);
    }

    state.onKeyDown = function (ev) {
      if (ev.key === "Escape" && state.isOpen) {
        state.isOpen = false;
        syncOpenState();
        launcher.focus();
      }
    };
    document.addEventListener("keydown", state.onKeyDown);

    applyPlacement();

    var mount = function () {
      var prev = document.getElementById(ROOT_ID);
      if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
      if (document.body) document.body.appendChild(host);
    };
    if (document.body) mount();
    else document.addEventListener("DOMContentLoaded", mount, { once: true });
  }

  function initWidget(token, opts) {
    if (!token || typeof token !== "string") return;
    var seq = ++state.fetchSeq;
    var origin = resolveOrigin(opts);
    var url = origin + "/api/public/chat-widget/" + encodeURIComponent(token);

    fetch(url, { credentials: "omit" })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (payload) {
        if (seq !== state.fetchSeq || !payload || !payload.data || !payload.data.phoneNumber) return;
        renderWidget(payload.data);
      })
      .catch(function () {});
  }

  function dispatch(cmd) {
    var args = Array.prototype.slice.call(arguments, 1);
    switch (cmd) {
      case "init":
        initWidget(args[0], args[1]);
        break;
      case "open":
        state.isOpen = true;
        syncOpenState();
        break;
      case "close":
        state.isOpen = false;
        syncOpenState();
        break;
      case "toggle":
        state.isOpen = !state.isOpen;
        syncOpenState();
        break;
      case "show":
        state.hidden = false;
        if (state.wrap) state.wrap.classList.remove("hidden");
        break;
      case "hide":
        state.hidden = true;
        if (state.wrap) state.wrap.classList.add("hidden");
        break;
      case "destroy":
        destroyWidget();
        break;
    }
  }

  var globalKey = window.WaWidgetObject || "waWidget";
  var existing = window[globalKey];
  var queue = existing && Array.isArray(existing.q) ? existing.q.slice() : [];
  window[globalKey] = dispatch;
  for (var i = 0; i < queue.length; i++) {
    dispatch.apply(null, queue[i]);
  }

  if (document.currentScript) {
    var attrToken = document.currentScript.getAttribute("data-token");
    if (attrToken) {
      dispatch("init", attrToken);
    }
  }
})(window, document);
