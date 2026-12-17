/* =========================================================
   Studio d A1 — Shared Script & Analytics (assets/shared.js)
   - Microsoft Clarity (zufcovawu5)
   - Google Analytics 4 (G-D2H15CF4Y6)
   - Shared helpers: goHome, speakDe, showToast, hydrateGhAudio
   - Automatic site-wide interaction tracking (tabs, audio, TTS,
     flashcards, exercises, exams, scroll depth, time on page, links)
   ========================================================= */

(function () {
  "use strict";

  var CLARITY_ID = "zufcovawu5";
  var GA4_ID = "G-D2H15CF4Y6";

  // ---------------------------------------------------------
  // 1. Page / Unit Context Detection
  // ---------------------------------------------------------
  function detectUnitId() {
    var path = (window.location.pathname || "").toLowerCase();
    var file = path.split("/").pop() || "index.html";
    if (!file || file === "index.html") return "index";
    var m = file.match(/(?:^|_)([1-9][0-9]?)(?:_|$)/);
    if (m) return "unit_" + m[1];
    return file.replace(/\.html$/, "");
  }

  var UNIT_ID = detectUnitId();
  var PAGE_START_MS = Date.now();
  var maxScrollPct = 0;
  var scrollSent = {};

  // ---------------------------------------------------------
  // 2. Microsoft Clarity Bootstrap
  // ---------------------------------------------------------
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r);
    t.async = 1;
    t.src = "https://www.clarity.ms/tag/" + i;
    y = l.getElementsByTagName(r)[0];
    if (y && y.parentNode) y.parentNode.insertBefore(t, y);
    else l.head.appendChild(t);
  })(window, document, "clarity", "script", CLARITY_ID);

  // ---------------------------------------------------------
  // 3. Google Analytics 4 (GA4) Bootstrap
  // ---------------------------------------------------------
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GA4_ID, {
    send_page_view: true,
    unit_id: UNIT_ID
  });

  (function loadGtagScript() {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
    document.head.appendChild(s);
  })();

  // Set initial Clarity session tags
  try {
    window.clarity("set", "unit", UNIT_ID);
    window.clarity("set", "device_type", window.innerWidth < 1024 ? "mobile_tablet" : "desktop");
  } catch (_) {}

  // ---------------------------------------------------------
  // 4. Unified Event Tracking Helper
  // ---------------------------------------------------------
  function trackEvent(eventName, params) {
    var payload = Object.assign({
      unit_id: UNIT_ID,
      page_path: window.location.pathname || "/"
    }, params || {});

    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", eventName, payload);
      }
    } catch (_) {}

    try {
      if (typeof window.clarity === "function") {
        window.clarity("event", eventName);
        if (payload.tab_id) window.clarity("set", "last_tab", String(payload.tab_id));
        if (payload.track) window.clarity("set", "last_audio", String(payload.track));
      }
    } catch (_) {}
  }

  window.trackEvent = trackEvent;

  // ---------------------------------------------------------
  // 5. Shared Site Utilities (deduplicated from all units)
  // ---------------------------------------------------------
  window.goHome = function goHome() {
    trackEvent("nav_go_home", { from_unit: UNIT_ID });
    if (window.location.protocol === "http:" || window.location.protocol === "https:" || window.location.protocol === "file:") {
      window.location.href = "./index.html";
    } else if (typeof window.showToast === "function") {
      window.showToast("للعودة إلى الفهرس افتح ملف index.html في نفس المجلد.");
    }
  };

  window.showToast = function showToast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    if (typeof msg === "string" && msg.indexOf("<") !== -1) {
      el.innerHTML = msg;
    } else {
      el.textContent = msg;
    }
    el.classList.remove("hidden");
    clearTimeout(window._yannToastTimer);
    window._yannToastTimer = setTimeout(function () {
      el.classList.add("hidden");
    }, 2200);
  };

  window.speakDe = function speakDe(text) {
    var clean = String(text || "").trim();
    if (clean) {
      trackEvent("tts_speak", {
        word: clean.slice(0, 80)
      });
    }
    try {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(clean);
      u.lang = "de-DE";
      u.rate = 0.92;
      var voices = window.speechSynthesis.getVoices();
      var deVoice = voices.find(function (v) { return (v.lang || "").toLowerCase().startsWith("de"); });
      if (deVoice) u.voice = deVoice;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  };

  window.hydrateGhAudio = function hydrateGhAudio() {
    document.querySelectorAll("audio.gh-audio").forEach(function (a) {
      if (a.dataset.mp3 && !a.getAttribute("src")) {
        a.src = "StudioD-A1.1/" + encodeURIComponent(a.dataset.mp3);
      }
    });
  };

  // ---------------------------------------------------------
  // 6. Automatic Interaction Tracking (Zero-Touch Delegation)
  // ---------------------------------------------------------
  function cleanLabel(el) {
    if (!el) return "";
    var txt = (el.innerText || el.getAttribute("aria-label") || el.getAttribute("title") || "").replace(/\s+/g, " ").trim();
    return txt.slice(0, 80);
  }

  function wrapGlobalFn(fnName, onCall) {
    var orig = window[fnName];
    if (typeof orig !== "function" || orig.__yannTracked) return;
    var wrapped = function () {
      try { onCall.apply(null, arguments); } catch (_) {}
      return orig.apply(this, arguments);
    };
    wrapped.__yannTracked = true;
    window[fnName] = wrapped;
  }

  function installAutoTracking() {
    window.hydrateGhAudio();

    // Wrap unit tab & sub-tab navigation functions if defined by the page
    wrapGlobalFn("switchMainTab", function (tabId) {
      trackEvent("tab_switch", { tab_id: String(tabId || "") });
    });
    wrapGlobalFn("openSubFromNav", function (group, subId) {
      trackEvent("subtab_switch", { group: String(group || ""), sub_id: String(subId || ""), source: "sidebar_or_drawer" });
    });
    ["switchP1Tab", "switchU2P1", "showU3P1Tab", "showU4P1Tab", "switchGramTab", "showU2GTab", "switchUbTab", "showU2UTab", "showU2P5Sub", "showU3Tab6Sub"].forEach(function (fn) {
      wrapGlobalFn(fn, function (subId) {
        trackEvent("subtab_switch", { switcher: fn, sub_id: String(subId || ""), source: "in_page" });
      });
    });
    wrapGlobalFn("setUnitFilter", function (filter) {
      trackEvent("index_filter", { filter: String(filter || "") });
    });
    wrapGlobalFn("toggleSidebarExpand", function () {
      trackEvent("nav_sidebar_toggle", {});
    });
    wrapGlobalFn("openMobileDrawer", function () {
      trackEvent("nav_mobile_drawer_open", {});
    });

    // Audio playback tracking (capture phase catches all <audio> tags)
    document.addEventListener("play", function (e) {
      var el = e.target;
      if (!el || el.tagName !== "AUDIO") return;
      var track = el.dataset.mp3 || (el.currentSrc || "").split("/").pop() || "unknown";
      trackEvent("audio_play", {
        track: decodeURIComponent(track).slice(0, 80),
        current_time: Math.round(el.currentTime || 0)
      });
    }, true);

    document.addEventListener("ended", function (e) {
      var el = e.target;
      if (!el || el.tagName !== "AUDIO") return;
      var track = el.dataset.mp3 || (el.currentSrc || "").split("/").pop() || "unknown";
      trackEvent("audio_complete", {
        track: decodeURIComponent(track).slice(0, 80),
        duration: Math.round(el.duration || 0)
      });
    }, true);

    document.addEventListener("pause", function (e) {
      var el = e.target;
      if (!el || el.tagName !== "AUDIO" || el.ended) return;
      if ((el.currentTime || 0) < 3) return;
      var track = el.dataset.mp3 || (el.currentSrc || "").split("/").pop() || "unknown";
      var pct = el.duration ? Math.round((el.currentTime / el.duration) * 100) : 0;
      trackEvent("audio_pause", {
        track: decodeURIComponent(track).slice(0, 80),
        current_time: Math.round(el.currentTime || 0),
        percent_played: pct
      });
    }, true);

    // Click delegation for unit links, outbound links, exercises, exams, flashcards
    document.addEventListener("click", function (e) {
      var link = e.target.closest("a[href]");
      if (link) {
        var href = link.getAttribute("href") || "";
        if (link.target === "_blank" || /^https?:\/\//i.test(href)) {
          trackEvent("outbound_click", {
            url: href.slice(0, 120),
            label: cleanLabel(link)
          });
        } else if (/\.html($|#|\?)/i.test(href)) {
          trackEvent("unit_navigation", {
            target_file: href.slice(0, 80),
            label: cleanLabel(link)
          });
        }
        return;
      }

      var btn = e.target.closest("button");
      if (!btn) return;
      var label = cleanLabel(btn);
      var oc = (btn.getAttribute("onclick") || "").toLowerCase();

      if (oc.indexOf("speakde(") !== -1) return; // already tracked inside speakDe

      if (/(تحقق|تصحيح|إظهار الحل|الحل|اعرف نتيجتك|نتيجة|إنهاء الامتحان|تحقق من الإجابات)/.test(label) ||
          /(check|solve|grade|submit|exam)/.test(oc)) {
        trackEvent("exercise_or_exam_action", {
          label: label,
          handler: oc.slice(0, 60)
        });
      } else if (/(إعادة|تصفير|ابدأ)/.test(label) || /(reset|restart|startexam)/.test(oc)) {
        trackEvent("exercise_reset_or_start", {
          label: label
        });
      } else if (/(⭐|☆)/.test(label) || /(master|star|bookmark)/.test(oc)) {
        trackEvent("flashcard_mastery_toggle", {
          label: label
        });
      } else if (/(الاختبار الذاتي|إظهار كل الحلول|وضع الاختبار|وضع الدراسة)/.test(label)) {
        trackEvent("study_mode_toggle", {
          label: label
        });
      }
    }, false);

    // Scroll depth milestones (25%, 50%, 75%, 100%)
    var scrollTick = false;
    window.addEventListener("scroll", function () {
      if (scrollTick) return;
      scrollTick = true;
      window.requestAnimationFrame(function () {
        scrollTick = false;
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        if (docH <= 0) return;
        var pct = Math.min(100, Math.round((window.scrollY / docH) * 100));
        if (pct > maxScrollPct) maxScrollPct = pct;
        [25, 50, 75, 100].forEach(function (m) {
          if (pct >= m && !scrollSent[m]) {
            scrollSent[m] = true;
            trackEvent("scroll_milestone", { percent: m });
          }
        });
      });
    }, { passive: true });

    // Engagement summary when leaving or hiding tab
    var engagementSent = false;
    function sendEngagement() {
      if (engagementSent) return;
      var secs = Math.round((Date.now() - PAGE_START_MS) / 1000);
      if (secs < 2) return;
      engagementSent = true;
      trackEvent("page_engagement_summary", {
        seconds_spent: secs,
        max_scroll_pct: maxScrollPct
      });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") sendEngagement();
    });
    window.addEventListener("pagehide", sendEngagement);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installAutoTracking);
  } else {
    installAutoTracking();
  }
})();
