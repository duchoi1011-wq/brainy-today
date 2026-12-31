/* 오늘 탭 상단 탭 바 (2026-12-20 동욱: 오늘 · 확인(예약·후크·결산)과 아침 · 하루 결산 · 주간 결산 · 월간 결산을 오늘 탭 위에 구분·통합)
   2026-12-20 재정리 (동욱 「주간 일간 아침은 한 탭 안을 볼 수 있게 … 따로 귀찮게」): 위 줄은 목적 3개(▶ 오늘 실행 · 🗂 브리핑·결산 · ✅ 확인)만,
   아침 · 하루 · 주간 · 월간은 「브리핑·결산」 안의 두 번째 줄에서 고른다. 주소(#today/morning|daily|weekly|monthly · #today/confirm)와 배지는 그대로.
   2026-12-27 홈 6칸 개편: 위 2단 탭(TOP · topOf)을 지우고 구역 이동은 home-nav.js(HNAV)가 맡는다. 여기는 주소 ↔ 보기 · 배지 계산만.
   순수 계산 — 브라우저(window.BRIEF)와 Node 단위 시험 둘 다에서 돈다. */
(function (root) {
  "use strict";
  /* 브리핑·결산 안 두 번째 줄 */
  var TABS = [
    { id: "today", icon: "", label: "오늘", full: "오늘", group: "main" },
    { id: "ops", icon: "🛰", label: "업무", full: "업무", group: "main" },
    { id: "confirm", icon: "✅", label: "확인", full: "확인", group: "main" },
    { id: "auto", icon: "⏰", label: "훅·예약", full: "훅 · 예약 전체", group: "main" },
    { id: "morning", icon: "☀️", label: "아침", full: "아침 제안", group: "settle" },
    { id: "daily", icon: "🧭", label: "하루", full: "하루 결산", group: "settle" },
    { id: "weekly", icon: "📅", label: "주간", full: "주간 결산", group: "settle" },
    { id: "monthly", icon: "🗓", label: "월간", full: "월간 결산", group: "settle" }
  ];
  var SUBS = TABS.filter(function (x) { return x.group === "settle"; });
  var KEYS = TABS.map(function (x) { return x.id; });
  var SUB_KEYS = ["ops", "confirm", "auto", "morning", "daily", "weekly", "monthly"];
  var SETTLE_KEYS = ["morning", "daily", "weekly", "monthly"];

  function fromHash(hash) {
    var s = String(hash || "");
    if (/^#today\/ops(\/|$)/.test(s)) return "ops";
    if (/^#today\/confirm(\/|$)/.test(s) || /^#confirm(\/|$)/.test(s) || s === "#today/alerts") return "confirm";
    if (/^#today\/auto(\/|$)/.test(s)) return "auto";   /* ⏰ 훅·예약 전체(2026-12-27 · home-confirm.js viewAuto) */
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

  /* 제안 첫 화면도 상세 화면과 같은 자료를 쓴다. 지난 아침은 오늘 제안으로 쓰지 않는다. */
  function newerDay(dayend, latest) {
    var day = Object.keys(dayend || {}).sort().reverse().slice(0, 3).find(function (d) {
      var r = dayend[d];
      return r && r.status === "끝" && r.date === d && (r.summary || (r.lines || []).length) && (!latest || d > latest.date);
    });
    return day ? dayend[day] : null;
  }
  function hasMorning(morning, today) {
    var live = morning && morning.live;
    return !!(morning && (morning.date === today || (live && live.date === today && (live.plan || []).length)));
  }
  /* 표만 있는 결산은 머리글과 구분선을 빼고 첫 자료 행을 읽는다. */
  function previewLine(value) {
    var text = String(value || "").trim();
    if (text[0] === "{") {
      try {
        var obj = JSON.parse(text);
        text = typeof obj.text === "string" ? obj.text : "";
      } catch (e) { /* 일반 문장으로 읽는다. */ }
    }
    var rows = text.split("\n").map(function (s) { return s.trim(); });
    var rule = function (s) { return !!s && /^[|:\s-]*---[|:\s-]*$/.test(s); };
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (!row || /^#/.test(row) || rule(row)) continue;
      if (row.includes("|") && rule(rows[i + 1])) continue;
      if (row.startsWith("|") || row.endsWith("|") || rule(rows[i - 1])) {
        row = row.split("|").map(function (s) { return s.trim(); }).filter(Boolean).join(" · ");
      }
      if (row) return row;
    }
    return "";
  }
  function preview(tab, reports, morning, today, dayend) {
    if (tab === "morning" && hasMorning(morning, today)) {
      var live = morning && morning.live;
      var mo = morning && morning.date === today ? morning : null;
      if (live && live.date === today && live.plan && live.plan.length) {
        var left = live.plan.filter(function (x) { return !x.done; });
        return { date: today, line: left.length ? left[0].text : "오늘 계획을 다 끝냈어요" };
      }
      if (!mo) return null;
      var rows = mo.status === "올림" && mo.final && mo.final.length ? mo.final : mo.rows || [];
      return { date: today, line: (rows[0] || {}).what || mo.coach || "오늘 제안 보기" };
    }
    var group = byTab(reports, tab, today, 1);
    var r = tab === "morning" ? group.past[0] : group.latest;
    var cloud = tab === "daily" && newerDay(dayend, r);
    if (cloud) return { date: cloud.date, line: previewLine(cloud.summary) || previewLine((cloud.lines || []).join("\n")) || "하루 결산 보기", cloud: true };
    if (!r) return null;
    var line = previewLine((r.lines || []).join("\n")) || previewLine(r.body) || previewLine((r.items && r.items[0] || {}).text);
    return { date: r.date, line: line || r.title || "결과 보기" };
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

  /* 「브리핑·결산」 위 줄 배지 — 안쪽에서 답을 기다리거나(아침 대기) 새로 올라온 결산 수 */
  function briefState(st) {
    var n = SETTLE_KEYS.filter(function (k) { return st && st[k] && st[k].tone === "accent"; });
    if (!n.length) return { badge: "", tone: "", aria: "" };
    return { badge: String(n.length), tone: "accent", aria: "새로 볼 것 " + n.length + "개 (" + n.map(function (k) { return SUBS.filter(function (x) { return x.id === k; })[0].full; }).join(" · ") + ")" };
  }
  /* 「브리핑·결산」을 누르면 열 칸 — 답을 기다리는 아침 → 새로 올라온 하루 · 주간 · 월간 → 마지막에 본 칸 → 아침 */
  function pickSub(st, last) {
    for (var i = 0; i < SETTLE_KEYS.length; i++) { var k = SETTLE_KEYS[i]; if (st && st[k] && st[k].tone === "accent") return k; }
    return SETTLE_KEYS.indexOf(last) >= 0 ? last : "morning";
  }

  var api = {
    SUBS: SUBS,
    briefState: briefState,
    pickSub: pickSub,
    TABS: TABS,
    KEYS: KEYS,
    SUB_KEYS: SUB_KEYS,
    SETTLE_KEYS: SETTLE_KEYS,
    fromHash: fromHash,
    hashFor: hashFor,
    sortReports: sortReports,
    byTab: byTab,
    preview: preview,
    newerDay: newerDay,
    hasMorning: hasMorning,
    tabState: tabState
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.BRIEF = api;
})(typeof window !== "undefined" ? window : globalThis);
