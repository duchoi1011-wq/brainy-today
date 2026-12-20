/* 오늘 탭 상단 탭 바 (2026-12-20 동욱: 오늘 · 확인(예약·후크·결산)과 아침 · 하루 결산 · 주간 결산 · 월간 결산을 오늘 탭 위에 구분·통합)
   순수 계산 — 브라우저(window.BRIEF)와 Node 단위 시험 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var TABS = [
    { id: "today", icon: "", label: "오늘", full: "오늘", group: "main" },
    { id: "confirm", icon: "✅", label: "확인", full: "확인", group: "main" },
    { id: "morning", icon: "☀️", label: "아침", full: "아침 제안", group: "settle" },
    { id: "daily", icon: "🧭", label: "하루", full: "하루 결산", group: "settle" },
    { id: "weekly", icon: "📅", label: "주간", full: "주간 결산", group: "settle" },
    { id: "monthly", icon: "🗓", label: "월간", full: "월간 결산", group: "settle" }
  ];
  var KEYS = TABS.map(function (x) { return x.id; });
  var SUB_KEYS = ["confirm", "morning", "daily", "weekly", "monthly"];
  var SETTLE_KEYS = ["morning", "daily", "weekly", "monthly"];

  function fromHash(hash) {
    var s = String(hash || "");
    if (/^#today\/confirm(\/|$)/.test(s) || /^#confirm(\/|$)/.test(s) || s === "#today/alerts") return "confirm";
    var m = /^#today\/([a-z]+)$/.exec(s);
    return m && SETTLE_KEYS.indexOf(m[1]) >= 0 ? m[1] : "today";
  }

  function hashFor(v) {
    return SUB_KEYS.indexOf(v) >= 0 ? "#today/" + v : "#today";
  }

  function sortReports(reports) {
    return (Array.isArray(reports) ? reports : []).filter(function (r) { return r && typeof r === "object"; }).slice().sort(function (a, b) {
      var da = String(a.date || ""), db = String(b.date || "");
      if (da !== db) return da < db ? 1 : -1;
      var ca = String(a.createdAt || ""), cb = String(b.createdAt || "");
      if (ca !== cb) return ca < cb ? 1 : -1;
      var ia = String(a.id || ""), ib = String(b.id || "");
      return ia < ib ? 1 : ia > ib ? -1 : 0;
    });
  }

  function byTab(reports, tab, today, limitPast) {
    var lim = limitPast > 0 ? limitPast : 14;
    var all = sortReports(reports);
    if (tab === "morning") {
      var ms = all.filter(function (r) { return r.kind === "morning" && (!today || r.date !== today); });
      return { latest: null, extra: null, past: ms.slice(0, lim) };
    }
    if (tab === "daily") {
      var ds = all.filter(function (r) { return r.kind === "daily"; });
      return { latest: ds[0] || null, extra: null, past: ds.slice(1, 1 + lim) };
    }
    if (tab === "weekly") {
      var ws = all.filter(function (r) { return r.kind === "weekly"; });
      var fs = all.filter(function (r) { return r.kind === "friction"; });
      var latest = ws[0] || fs[0] || null;
      var extra = ws[0] && fs[0] ? fs[0] : null;
      var used = {};
      if (latest) used[latest.id || "__l"] = 1;
      if (extra) used[extra.id || "__e"] = 1;
      var past = all.filter(function (r) {
        return (r.kind === "weekly" || r.kind === "friction") && !used[r.id || ""];
      }).slice(0, lim);
      return { latest: latest, extra: extra, past: past };
    }
    if (tab === "monthly") {
      var mo = all.filter(function (r) { return r.kind === "monthly"; });
      return { latest: mo[0] || null, extra: null, past: mo.slice(1, 1 + lim) };
    }
    return { latest: null, extra: null, past: [] };
  }

  function tabState(reports, morning, today, confirmN) {
    var cn = confirmN > 0 ? +confirmN : 0;
    var out = {
      today: { badge: "", tone: "", aria: "" },
      confirm: cn ? { badge: cn > 99 ? "99+" : String(cn), tone: "warn", aria: "확인할 것 " + cn + "개" } : { badge: "", tone: "", aria: "" }
    };
    if (morning && today && morning.date === today) {
      out.morning = morning.status === "올림"
        ? { badge: "✓", tone: "good", aria: "올림" }
        : { badge: "대기", tone: "accent", aria: "내 답 기다림" };
    } else {
      out.morning = { badge: "", tone: "", aria: "" };
    }
    ["daily", "weekly", "monthly"].forEach(function (k) {
      var g = byTab(reports, k, today, 1);
      var r = g.latest, ex = g.extra;
      var isFresh = (r && r.status === "새로") || (ex && ex.status === "새로");
      var isDone = r && r.status === "답함" && (!ex || ex.status === "답함");
      out[k] = isFresh ? { badge: "새로", tone: "accent", aria: "새 결과" }
        : isDone ? { badge: "✓", tone: "good", aria: "답함" }
        : { badge: "", tone: "", aria: "" };
    });
    return out;
  }

  var api = {
    TABS: TABS,
    KEYS: KEYS,
    SUB_KEYS: SUB_KEYS,
    SETTLE_KEYS: SETTLE_KEYS,
    fromHash: fromHash,
    hashFor: hashFor,
    sortReports: sortReports,
    byTab: byTab,
    tabState: tabState
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.BRIEF = api;
})(typeof window !== "undefined" ? window : globalThis);
