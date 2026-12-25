/* 🔗 결산 「주요 일 — 이어진 맥락」 읽기 (2026-12-25 동욱 「그리고 프로젝트 미션별로 확인하게 해줘」)
   하루 · 주간 · 월간 결산 보고서(reports/<id>)의 context[] 를 프로젝트 → 미션으로 묶어 고르고, 일마다 이전 · 왜 · 결과 · 다음 · 출처를 보이게.
   재료는 맥 결산(settle_context.py 가 만든 context 초안) 그대로 — 홈은 읽기만:
     context: [{ work, task: "T-이름" | "", project, mission: 문자열("" = 미션 없음) — 새 칸, missionArchived: bool — 새 칸,
                 goal, why, result, next, limit, src: ["볼트 상대 경로:줄"], prev?: { task, rel: 앞 단계|나온 곳|관련, status, result, left, more },
                 history?: { date, text, src } }]
     본문(body) 끝의 「### 🔗 주요 일 — 이어진 맥락」 절은 같은 내용의 글 — context 를 그릴 수 있을 때만 그 절을 빼서 두 번 보이지 않게(strip).
   mission 칸이 아예 없는(옛 생성기) 항목은 홈 자료(프로젝트 허브 「## 미션」)로만 보완한다(enrich · resolve 는 화면이 넘김 — OPSM.slotOf 와 같은 규칙).
   context 가 없거나 모양이 틀린 옛 보고서는 그대로(본문 · 답변 · 접기 손대지 않음).
   순수 계산 — 브라우저(window.SCTX)와 Node 시험(tests/home/settle-ctx.cjs) 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var MAX = 8, REL = { "앞 단계": 1, "나온 곳": 1, "관련": 1 };
  var CAP = { work: 120, task: 140, project: 120, mission: 120, goal: 300, why: 400, result: 400, next: 300, limit: 400, src: 300, srcN: 12,
    pTask: 140, pStatus: 40, pResult: 300, pLeft: 240, hText: 300, hDate: 10 };
  function line(v, n) {
    var s = typeof v === "string" ? v : typeof v === "number" && isFinite(v) ? String(v) : "";
    s = s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
    return n && s.length > n ? s.slice(0, n - 1) + "…" : s;
  }
  function prevNorm(p) {
    if (!p || typeof p !== "object" || Array.isArray(p)) return null;
    var o = { task: line(p.task, CAP.pTask), rel: REL[p.rel] ? p.rel : "관련", status: line(p.status, CAP.pStatus), result: line(p.result, CAP.pResult), left: line(p.left, CAP.pLeft),
      more: typeof p.more === "number" && isFinite(p.more) && p.more > 0 ? Math.floor(p.more) : 0 };
    return o.task ? o : null;
  }
  function histNorm(h) {
    if (!h || typeof h !== "object" || Array.isArray(h)) return null;
    var d = line(h.date, CAP.hDate), t = line(h.text, CAP.hText);
    return t && /^\d{4}-\d{2}-\d{2}$/.test(d) ? { date: d, text: t, src: line(h.src, CAP.src) } : null;
  }
  /* context → 고른 항목들(모양이 틀린 칸 · 빈 일은 뺌). hasMission = 생성기가 mission 칸을 줬는지(빈 문자열도 「미션 없음」이라는 답) */
  function norm(ctx) {
    var out = [];
    (Array.isArray(ctx) ? ctx : []).forEach(function (it) {
      if (out.length >= MAX || !it || typeof it !== "object" || Array.isArray(it)) return;
      var work = line(it.work, CAP.work), task = line(it.task, CAP.task);
      if (!work && !task) return;
      var src = [], seen = {};
      (Array.isArray(it.src) ? it.src : []).forEach(function (s) { var v = line(s, CAP.src); if (v && !seen[v] && src.length < CAP.srcN) { seen[v] = 1; src.push(v); } });
      out.push({ n: out.length + 1, work: work || task.replace(/^T-/, ""), task: task, project: line(it.project, CAP.project),
        hasMission: typeof it.mission === "string", mission: line(it.mission, CAP.mission), missionArchived: it.missionArchived === true, misFrom: typeof it.mission === "string" ? "report" : "",
        goal: line(it.goal, CAP.goal), why: line(it.why, CAP.why), result: line(it.result, CAP.result), next: line(it.next, CAP.next), limit: line(it.limit, CAP.limit),
        src: src, prev: prevNorm(it.prev), history: histNorm(it.history) });
    });
    return out;
  }
  /* mission 칸이 없는 항목만 홈 자료로 — resolve(project, task) → { mission, archived } | null(홈 자료를 아직 못 받음). 보고서에 있는 값은 덮지 않는다 */
  function enrich(items, resolve) {
    return (items || []).map(function (it) {
      if (it.hasMission || typeof resolve !== "function") return it;
      var r = null; try { r = resolve(it.project, it.task); } catch (e) { r = null; }
      var o = Object.assign({}, it);
      if (!r) { o.misFrom = "wait"; o.mission = ""; o.missionArchived = false; return o; }
      o.mission = line(r.mission, CAP.mission); o.missionArchived = !!(r.archived && o.mission); o.misFrom = "home";
      return o;
    });
  }
  /* 자리 — 프로젝트(없으면 「프로젝트 없음」) → 미션(보관 · 미션 없이 · 프로젝트 기록 · 확인 중). 같은 미션 이름도 프로젝트가 다르면 따로 */
  function slot(it) {
    if (it.misFrom === "wait") return { s: "wait", label: "미션 확인 중", icon: "⏳" };
    if (it.mission) return it.missionArchived ? { s: "a:" + it.mission, label: "보관한 미션 · " + it.mission, icon: "🗄", name: it.mission } : { s: "m:" + it.mission, label: it.mission, icon: "🎯", name: it.mission };
    if (!it.task) return { s: "hub", label: "프로젝트 전체 기록", icon: "📁" };
    return { s: "none", label: "미션 없이 하는 일", icon: "◌" };
  }
  function pkey(p) { return encodeURIComponent(p || ""); }
  function mkey(p, s) { return encodeURIComponent(p || "") + "/" + encodeURIComponent(s); }
  /* → [{ key, project, label, items, missions: [{ key, s, label, icon, items }] }] — 처음 나온 차례(보고서가 정한 중요도 차례) */
  function groups(items) {
    var by = {}, order = [];
    (items || []).forEach(function (it) {
      var pk = pkey(it.project);
      if (!by[pk]) { by[pk] = { key: pk, project: it.project, label: it.project || "프로젝트 없음", items: [], missions: [], mby: {} }; order.push(pk); }
      var g = by[pk], sl = slot(it), mk = mkey(it.project, sl.s);
      if (!g.mby[mk]) { g.mby[mk] = { key: mk, s: sl.s, label: sl.label, icon: sl.icon, items: [] }; g.missions.push(g.mby[mk]); }
      g.items.push(it); g.mby[mk].items.push(it);
    });
    return order.map(function (k) { var g = by[k]; delete g.mby; return g; });
  }
  /* 고르기 거르기 — sel = { p: 프로젝트 열쇠 | "", m: 미션 열쇠 | "" } → 보일 묶음(빈 것 뺌). 없는 열쇠면 전체로 */
  function pick(G, sel) {
    sel = sel || {};
    var g = sel.p ? G.filter(function (x) { return x.key === sel.p; }) : G;
    if (!g.length) return { groups: G, p: "", m: "" };
    if (!sel.p || !sel.m) return { groups: g, p: sel.p || "", m: "" };
    var ms = g[0].missions.filter(function (m) { return m.key === sel.m; });
    if (!ms.length) return { groups: g, p: sel.p, m: "" };
    return { groups: [{ key: g[0].key, project: g[0].project, label: g[0].label, items: ms[0].items, missions: ms }], p: sel.p, m: sel.m };
  }
  /* 본문의 「🔗 주요 일 — 이어진 맥락」 절(머리 ~ 같은 깊이 이상 다음 머리 앞)을 뺀다 → { body, cut } */
  var HEAD = /^\s{0,3}(#{1,6})\s*🔗\s*(?:주요\s*일\s*[—–-]+\s*)?이어진\s*맥락\s*#*\s*$/;
  function strip(body) {
    var L = String(body || "").split("\n"), out = [], skip = 0, cut = false;
    L.forEach(function (ln) {
      var h = /^\s{0,3}(#{1,6})\s/.exec(ln);
      if (skip && h && h[1].length <= skip) skip = 0;
      if (!skip) { var m = HEAD.exec(ln); if (m) { skip = m[1].length; cut = true; return; } }
      if (!skip) out.push(ln);
    });
    return { body: out.join("\n").replace(/\n{3,}/g, "\n\n").replace(/\s+$/, ""), cut: cut };
  }
  /* 출처 줄 — 「볼트 상대 경로:줄」 → 「노트 이름:줄」(경로를 길게 보이지 않게 · 생성기 short_src 와 같은 모양) */
  function shortSrc(s) {
    s = String(s || ""); var i = s.lastIndexOf(":"), p = i > 0 ? s.slice(0, i) : s, no = i > 0 ? s.slice(i + 1) : "";
    if (!/^\d+$/.test(no)) { p = s; no = ""; }
    var name = p.split("/").pop().replace(/\.[A-Za-z0-9]{1,6}$/, "");
    return no ? name + ":" + no : name;
  }
  /* 이전 — 직전 태스크(앞 단계 · 나온 곳) · 이 일의 지난 기록(전 태스크 아님) · 관련(선후 불명) 을 쉬운 줄로 */
  function prevLines(it) {
    var out = [], p = it.prev;
    if (p && p.rel !== "관련") {
      var s = (p.rel === "앞 단계" ? "직전 태스크" : "직전 태스크(여기서 나옴)") + ": " + p.task.replace(/^T-/, "") + (p.status ? " (" + p.status + ")" : "");
      if (p.result) s += " — 결과: " + p.result;
      if (p.left) s += " · 남은 문제: " + p.left;
      if (p.more) s += " · 앞 단계 " + p.more + "개 더";
      out.push({ k: "prev", t: s });
    }
    if (it.history) { var d = it.history.date.split("-"); out.push({ k: "hist", t: "이 일의 지난 기록(전 태스크 아님): " + (+d[1]) + "/" + (+d[2]) + " " + it.history.text + (it.history.src ? " [" + shortSrc(it.history.src) + "]" : "") }); }
    if (p && p.rel === "관련") out.push({ k: "rel", t: "관련(선후 불명): " + p.task.replace(/^T-/, "") + (p.status ? " (" + p.status + ")" : "") });
    return out;
  }
  function whyLine(it) {
    if (it.why) return it.why + (it.goal ? " (프로젝트 목표: " + it.goal + ")" : "");
    return it.goal ? "따로 적힌 이유 없음 · 프로젝트 목표 — " + it.goal : "";
  }
  var api = { MAX: MAX, CAP: CAP, norm: norm, enrich: enrich, slot: slot, groups: groups, pick: pick, strip: strip, shortSrc: shortSrc, prevLines: prevLines, whyLine: whyLine, pkey: pkey, mkey: mkey };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SCTX = api;
})(typeof window !== "undefined" ? window : globalThis);
