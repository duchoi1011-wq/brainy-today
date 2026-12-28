/* 🛰 업무 판 미션별 보기 계산 (2026-12-25 동욱 「그리고 프로젝트 미션별로 확인하게 해줘」)
   업무 판(ops.board/main) 항목마다 「프로젝트 → 미션」 자리를 정한다. 미션 재료는 홈이 이미 쓰는 것 그대로 —
   프로젝트 문서 본문 › 맥이 올린 l3.hubs.mis(home-map.js missionsOf) · 보관 미션(archMissionsOf · 「## 보관한 미션」) · 태스크 열쇠는 tkey.
   이 파일은 그 함수들을 모른다 — 화면(home-ops-mis.js)이 ctx 로 넘긴다. 순수 계산 · 브라우저(window.OPSM)와 Node 시험(tests/home/ops-mission.cjs) 둘 다에서 돈다.

   자리(slot) 종류 — 빠짐 · 중복 없이 항목 하나가 자리 하나에만:
     mission  허브 「## 미션」의 미션(태스크가 처음 나온 미션 하나 — MISSION.group 과 같은 규칙)
     arch     「## 보관한 미션」 — 보관했지만 태스크 소속은 그대로
     none     프로젝트에 속했지만 어느 미션에도 안 적힌 일(오류가 아니라 정상)
     hub      프로젝트 항목(kind project — 열린 태스크가 없는 프로젝트 점검) — 특정 미션 밖
     loose    프로젝트 이름이 홈 프로젝트 목록에 없음 — 「미분류 · 원래 이름」
     course   강의 실습 — 프로젝트를 모를 때만(옛 판: project 칸이 강의 이름) 강의 이름으로
     solo     프로젝트 없는 태스크 — 「독립 일」 하나
     wait     홈 프로젝트 · 미션 자료를 아직 못 받음(비동기) — 받으면 다시 셈. 거르기는 이때 걸지 않는다
   열쇠(key) = encodeURIComponent(묶음) + "/" + encodeURIComponent(자리) — 같은 미션 이름이라도 프로젝트가 다르면 다른 열쇠(섞이지 않음).
   주소 · 선택 상자 값에 그대로 쓴다(#today/ops/m/<열쇠>).
   새 판(ctx.server — 판 caps 에 missionPause, 2026-12-25 동욱 「미션과 태스크를 지정해서 끄고 킬수 있게」): 미션 소속은 서버(맥)가 준 값이 먼저 —
     항목 missionId(「m-…」)가 있으면 그 미션(열쇠 mid/<id> — 이름이 같아도 id 가 다르면 따로), 없으면 「미션 없이」. 홈 허브 미션으로 덮지 않는다.
     묶음 열쇠는 맥이 준 프로젝트 이름 그대로(홈 자료가 늦게 와도 열쇠가 안 바뀜) · 보이는 이름만 홈 프로젝트 이름으로.
   강의(kind course, 2026-12-25):
     실행기가 project = 실제 프로젝트 · 미션 칸 · title = 강의 이름으로 보내면 태스크와 똑같이 프로젝트 → 미션에 든다(서버 미션 먼저,
     없으면 허브 미션 중 강의 지도 링크 [[C-<강의> 수강·실습 분류]]가 그 강의인 것 — MISSION.parse 의 course, 이름이 띄어쓰기 빼고 똑같을 때만).
     project 가 홈 프로젝트가 아니면(옛 판 — project 칸이 강의 이름) 예전처럼 「강의」 묶음. 표시는 「강의」 작은 표지 한 번(pathOf unit) — 제목 앞 「강의 · 」는 courseName 이 뗀다. */
(function (root) {
  "use strict";
  var KINDS = {
    mission: { icon: "🎯", label: "" },
    arch: { icon: "🗄", label: "보관한 미션" },
    none: { icon: "◌", label: "미션 없이 하는 일" },
    hub: { icon: "📁", label: "프로젝트 전체 점검(미션 밖)" },
    loose: { icon: "◌", label: "미션 없음(홈 프로젝트 목록에 없는 이름)" },
    course: { icon: "🎓", label: "강의 실습(미션 대신 강의)" },
    solo: { icon: "📋", label: "독립 일(프로젝트 없음)" },
    wait: { icon: "⏳", label: "미션 확인 중" }
  };
  /* 같은 프로젝트 안 차례 — 미션(허브 차례) › 보관 미션 › 미션 없이 › 프로젝트 점검 */
  var KIND_RANK = { mission: 0, arch: 1, none: 2, hub: 3, loose: 4, course: 5, solo: 6, wait: 7 };
  var CAT_RANK = { proj: 0, loose: 1, course: 2, solo: 3, wait: 4 };

  function str(v) { return typeof v === "string" ? v : ""; }
  function key(group, slot) { return encodeURIComponent(group) + "/" + encodeURIComponent(slot); }
  function splitKey(k) {
    var m = /^([^/]*)\/([^/]*)$/.exec(String(k || "")); if (!m) return null;
    try { return { group: decodeURIComponent(m[1]), slot: decodeURIComponent(m[2]) }; } catch (e) { return null; }
  }
  function defKey(s) { return String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(); }
  function safe(fn, dflt) { try { var v = fn(); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function fold(v) { return String(v || "").normalize ? String(v || "").normalize("NFC").replace(/\s+/g, "").toLowerCase() : String(v || "").replace(/\s+/g, "").toLowerCase(); }
  /* 강의 항목의 보이는 이름 — 옛 판 제목 「강의 · 이름」의 앞머리만 뗀다(태스크 제목은 그대로) */
  function courseName(x) { var t = str(x && x.title).trim(); return x && x.kind === "course" ? t.replace(/^(?:🎓\s*)?강의\s*[·:：]\s*/, "").trim() || t : t; }

  /* 항목 하나의 자리.
     ctx = { ready: 홈 프로젝트 · 미션 자료를 받았는지, projOf(원래 이름) → 홈 프로젝트 이름 | "",
             missions(이름) → [{ name, keys }], arch(이름) → [{ name, keys }], tkey(제목) → 태스크 열쇠, soloLabel } */
  function slotOf(x, ctx) {
    ctx = ctx || {};
    var tk = ctx.tkey || defKey, raw = str(x && x.project).trim(), kind = x && x.kind;
    var mk = function (cat, group, groupLabel, k, name, extra) {
      var o = { cat: cat, group: group, groupLabel: groupLabel, kind: k, name: name || "", key: key(cat + ":" + group, k === "mission" ? "m:" + name : k === "arch" ? "a:" + name : k),
        label: k === "mission" ? name : k === "arch" ? KINDS.arch.label + " · " + name : KINDS[k].label, icon: KINDS[k].icon, task: "", total: 0, archived: k === "arch" };
      if (extra) Object.keys(extra).forEach(function (f) { o[f] = extra[f]; });
      return o;
    };
    var crs = kind === "course", cn = crs ? courseName(x) : "";
    var inProj = function () { return !!raw && ctx.ready && !!safe(function () { return ctx.projOf ? ctx.projOf(raw) : ""; }, ""); };
    if (crs && !(raw && ctx.server && (str(x.missionId) || str(x.mission).trim())) && !inProj()) return mk("course", raw || cn || "강의", "🎓 " + (raw || cn || "강의"), "course");
    if (!raw) return mk("solo", "", ctx.soloLabel || "독립 일", "solo");
    if (ctx.server) {   /* 새 판 — 서버 소속 먼저 */
      var lab = ctx.ready ? safe(function () { return ctx.projOf ? ctx.projOf(raw) : ""; }, "") || raw : raw;
      var mid = str(x.missionId), mn = str(x.mission).trim();
      if (crs && !mid && !mn) return mk("proj", raw, lab, "none", "", { server: true });   /* 프로젝트는 맞는데 실행기가 미션을 안 붙인 강의 — 이름으로 짐작하지 않는다 */
      if (kind === "project") return mk("proj", raw, lab, "hub");
      if (mid || mn) {
        var tkk = tk(x.title), s = mk("proj", raw, lab, x.missionArchived ? "arch" : "mission", mn || "이름 없는 미션", { mid: mid, task: tkk, server: true, total: hubTotal(x, raw, mn, tkk, ctx) });
        if (mid) s.key = key("mid", mid);
        return s;
      }
      return mk("proj", raw, lab, "none", "", { task: tk(x.title), server: true });
    }
    if (!ctx.ready) return mk("wait", raw, raw, "wait");
    var p = safe(function () { return ctx.projOf ? ctx.projOf(raw) : ""; }, "");
    if (!p) return mk("loose", raw, "미분류 · " + raw, "loose");
    if (kind === "project") return mk("proj", p, p, "hub");
    var k = tk(x.title), ms = safe(function () { return ctx.missions ? ctx.missions(p) : []; }, []);
    if (crs) {   /* 강의 — 강의 지도 링크가 이 강의인 미션 하나(둘 이상이면 어느 쪽인지 몰라 미션 없이) */
      var hits = ms.map(function (m, i) { return m && m.name && m.course && fold(m.course) === fold(cn) ? i : -1; }).filter(function (i) { return i >= 0; });
      return hits.length === 1 ? mk("proj", p, p, "mission", ms[hits[0]].name, { total: (ms[hits[0]].keys || []).length, order: hits[0] }) : mk("proj", p, p, "none", "");
    }
    for (var i = 0; i < ms.length; i++) if (ms[i] && ms[i].name && (ms[i].keys || []).indexOf(k) >= 0) return mk("proj", p, p, "mission", ms[i].name, { task: k, total: (ms[i].keys || []).length, order: i });
    var am = safe(function () { return ctx.arch ? ctx.arch(p) : []; }, []);
    for (var j = 0; j < am.length; j++) if (am[j] && am[j].name && (am[j].keys || []).indexOf(k) >= 0) return mk("proj", p, p, "arch", am[j].name, { task: k, total: (am[j].keys || []).length, order: j });
    return mk("proj", p, p, "none", "", { task: k });
  }

  /* 새 판 — 서버 미션과 이름이 같고 이 태스크를 담은 허브 미션이 있을 때만 그 허브 태스크 수(전체 대비 표기용). 모르면 0.
     소속은 서버 값 그대로 두고 수만 빌린다. 보관 여부도 서버와 허브가 같은 쪽이어야 한다 */
  function hubTotal(x, raw, mn, k, ctx) {
    if (!ctx.ready || !mn) return 0;
    var p = safe(function () { return ctx.projOf ? ctx.projOf(raw) : ""; }, ""); if (!p) return 0;
    var ms = safe(function () { return x.missionArchived ? (ctx.arch ? ctx.arch(p) : []) : (ctx.missions ? ctx.missions(p) : []); }, []), hit = 0;
    for (var i = 0; i < ms.length; i++) if (ms[i] && ms[i].name === mn && (ms[i].keys || []).indexOf(k) >= 0) { if (hit) return 0; hit = (ms[i].keys || []).length; }
    return hit;   /* 같은 이름 허브 미션이 둘 이상 이 태스크를 담으면 어느 쪽인지 몰라 0 */
  }

  /* 판 전체 → { ready, of: { 항목 id: 자리 }, list: [자리 묶음 { key, cat, group, groupLabel, kind, name, label, icon, ids, total, archived }], byKey, groups: [{ group, label, cat, entries }] }
     items 는 화면 차례(OPS.sort) 그대로 — 묶음 · 자리 안 항목 차례가 화면과 같다. 묶음 차례: 처음 나온 차례(급한 일이 위). 묶음 안은 미션(허브 차례) › 보관 › 미션 없이 › 점검 */
  function index(items, ctx) {
    var of = {}, byKey = {}, groups = {}, gOrder = [];
    (items || []).forEach(function (x) {
      if (!x || !x.id) return;
      var s = slotOf(x, ctx); of[x.id] = s;
      var gk = s.cat + ":" + s.group;
      if (!groups[gk]) { groups[gk] = { gk: gk, group: s.group, label: s.groupLabel, cat: s.cat, entries: [], first: gOrder.length }; gOrder.push(gk); }
      var e = byKey[s.key];
      if (!e) { e = byKey[s.key] = { key: s.key, cat: s.cat, group: s.group, groupLabel: s.groupLabel, kind: s.kind, name: s.name, label: s.label, icon: s.icon, ids: [], total: s.total || 0, order: s.order == null ? 999 : s.order, archived: s.archived, mid: s.mid || "", server: !!s.server }; groups[gk].entries.push(e); }
      else if (e.server && e.total !== (s.total || 0)) e.total = 0;   /* 새 판 — 항목마다 허브 수가 다르거나 하나라도 허브에 없으면 모름 */
      e.ids.push(x.id);
    });
    /* 허브 수보다 판에 더 많으면 허브가 오래됨 — 전체 대비 수를 적지 않는다 */
    Object.keys(byKey).forEach(function (k) { var e = byKey[k]; if (e.server && e.total && e.total < e.ids.length) e.total = 0; });
    var gl = gOrder.map(function (k) { return groups[k]; }).sort(function (a, b) { return (CAT_RANK[a.cat] - CAT_RANK[b.cat]) || a.first - b.first; });
    gl.forEach(function (g) { g.entries.sort(function (a, b) { return (KIND_RANK[a.kind] - KIND_RANK[b.kind]) || a.order - b.order || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); }); });
    var list = []; gl.forEach(function (g) { list = list.concat(g.entries); });
    return { ready: !!(ctx && (ctx.ready || ctx.server)), server: !!(ctx && ctx.server), of: of, byKey: byKey, list: list, groups: gl };
  }
  /* 진짜 미션(mission · arch)이 하나라도 있는지 — 첫 화면에 「미션별로 보기」를 꺼낼지 */
  function hasMissions(I) { return !!(I && I.list.some(function (e) { return e.kind === "mission" || e.kind === "arch"; })); }

  /* 칸 수 — 진행(처리 중 · 대기 · 기다림) · 보류(밖에서 할 일) · 오류 · 내 결정 · 직접 · AI 처리 · 참고 · 확정 · 개별 멈춤.
     laneOf(x) → 칸 id(decide · do · ai · ref) — 업무 화면 네 칸(OPSL.lane)과 같은 셈을 넘겨받는다 */
  function tally(items, laneOf) {
    var c = { all: 0, run: 0, running: 0, wait: 0, hold: 0, err: 0, done: 0, paused: 0, decide: 0, do: 0, ai: 0, ref: 0 };
    (items || []).forEach(function (x) {
      if (!x) return; c.all++;
      if (x.state === "running") { c.run++; c.running++; } else if (x.state === "ready" || x.state === "waiting") { c.run++; c.wait++; }
      else if (x.state === "blocked") c.hold++; else if (x.state === "error") c.err++; else if (x.state === "accepted") c.done++;
      if (x.paused) c.paused++;
      var l = laneOf ? safe(function () { return laneOf(x); }, "") : "";
      if (c.hasOwnProperty(l) && (l === "decide" || l === "do" || l === "ai" || l === "ref")) c[l]++;
    });
    return c;
  }
  /* 쉬운 한 줄 — 0 인 칸은 뺀다(진행 · 내 결정은 0이어도 남김: 「지금 정할 것 없음」을 보이게) */
  function tallyText(c) {
    var out = ["진행 " + c.run, "내 결정 " + c.decide];
    if (c.hold) out.push("보류 " + c.hold);
    if (c.err) out.push("오류 " + c.err);
    if (c.do) out.push("직접 " + c.do);
    if (c.ai) out.push("AI 처리 " + c.ai);
    if (c.ref) out.push("참고 " + c.ref);
    return out.join(" · ");
  }
  /* 거르기용 — 그 항목의 자리 열쇠 · 찾기에 더할 글(미션 이름 · 묶음 이름) */
  function keyOf(I, x) { var s = I && x && I.of[x.id]; return s ? s.key : ""; }
  function textOf(I, x) { var s = I && x && I.of[x.id]; return s ? [s.label, s.groupLabel, s.kind === "none" ? "미션 없음" : "", x.kind === "course" ? "강의" : ""].join(" ") : ""; }
  /* 표시 — 목록 한 줄 · 자세히 머리에 쓰는 짧은 말 */
  function shortLabel(s) {
    if (!s) return "";
    if (s.kind === "mission") return "🎯 " + s.name;
    if (s.kind === "arch") return "🗄 보관 미션 " + s.name;
    if (s.kind === "none") return "미션 없음";
    if (s.kind === "hub") return "프로젝트 점검";
    if (s.kind === "wait") return "미션 확인 중";
    if (s.kind === "loose") return "미션 없음 · 미분류";
    return "";   /* 강의 · 독립 일은 줄에 이미 종류가 보인다 */
  }
  /* 카드 한 줄 소속 — 접힌 목록 카드에 「태스크 · 프로젝트 · 미션」을 한글 표지로 따로 적는다 (2026-12-25 동욱 「이게 어느 프로젝트 미션의 어느 태스크인지 구분이 안가」).
     x = 업무 항목, s = slotOf 자리(없으면 null). 돌려줌 { unit: 첫 줄 표지(태스크 · 강의 실습 · 프로젝트 점검), rows: [{ lb: 표지, text: 이름, note: 덧말(없으면 ""), tone: ""|"arch"|"none"|"wait" }] }.
     프로젝트 이름 = 홈 프로젝트 탭 이름(자리의 묶음 이름). 맥이 올린 원래 이름(업무 거르기 「프로젝트」 고르기 이름)이 다르면 덧말로 같이 보여 둘 다 찾게 한다.
     강의 · 독립 일 · 미분류 · 점검 · 미션 없음 · 보관 미션을 서로 다른 말로 적어 섞어 오해하지 않게 한다. */
  function pathOf(x, s, upOf) {
    var raw = str(x && x.project).trim(), kind = x && x.kind;
    var unit = kind === "course" ? "강의" : kind === "project" ? "프로젝트 점검" : "태스크", rows = [];
    var P = function (text, note) { rows.push({ lb: "프로젝트", text: text, note: note || "", tone: "" }); };
    var Mi = function (text, note, tone) { rows.push({ lb: "미션", text: text, note: note || "", tone: tone || "" }); };
    var k = s ? s.kind : "";
    if (kind === "course" && (!s || s.cat === "course")) {
      /* 프로젝트를 모르는 강의(옛 판) — 「강의」 표지 + 제목(강의 이름)이면 충분. 같은 이름을 「강의 · 이름」 줄로 또 적지 않는다(2026-12-25 첨부 「강의 실습 / 강의 · 이름 / 강의 이름」 세 번).
         project 칸이 강의 이름과 다를 때만 그 이름을 덧말로 */
      if (raw && fold(raw) !== fold(courseName(x))) rows.push({ lb: "강의", text: raw, note: "", tone: "" });
    } else if (!s) {
      if (raw) P(raw); else P("없음", "프로젝트에 속하지 않은 독립 일");
      Mi("확인 중", "", "wait");
    } else if (k === "solo") {
      P("없음", "프로젝트에 속하지 않은 독립 일"); Mi("없음", "", "none");
    } else {
      var hubName = s.cat === "proj" ? str(s.groupLabel) : "";
      if (k === "loose") P(raw, "홈 프로젝트 목록에 없는 이름이라 미분류예요");
      else if (k === "wait") P(raw, "홈 프로젝트 확인 중");
      else {
        var up = hubName && typeof upOf === "function" ? str(upOf(hubName)).trim() : "";   /* 실제 상위 프로젝트(L3)가 확인될 때만 「상위 › 허브」 — 같은 이름은 한 번만 */
        P(up && up !== hubName ? up + " › " + hubName : hubName || raw, hubName && raw && raw !== hubName ? "업무 거르기 이름 「" + raw + "」" : "");
      }
      if (k === "mission") Mi("🎯 " + s.name);
      else if (k === "arch") Mi("🗄 " + s.name, "보관한 미션 — 태스크 소속은 그대로예요", "arch");
      else if (k === "none") Mi("없음", "이 프로젝트의 어느 미션에도 안 적힌 일이에요", "none");
      else if (k === "hub") Mi("해당 없음", "프로젝트 전체 점검이라 특정 미션 밖이에요", "none");
      else if (k === "loose") Mi("없음", "", "none");
      else Mi("확인 중", "", "wait");
    }
    return { unit: unit, rows: rows };
  }

  /* 범위 이름 — 「미션 X · 프로젝트 P」 */
  function scopeName(e) {
    if (!e) return "";
    if (e.kind === "mission") return "미션 「" + e.name + "」 · " + e.groupLabel;
    if (e.kind === "arch") return "보관한 미션 「" + e.name + "」 · " + e.groupLabel;
    return e.groupLabel + " · " + e.label;
  }

  var api = { KINDS: KINDS, courseName: courseName, key: key, splitKey: splitKey, slotOf: slotOf, index: index, hasMissions: hasMissions, tally: tally, tallyText: tallyText, keyOf: keyOf, textOf: textOf, shortLabel: shortLabel, pathOf: pathOf, scopeName: scopeName };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OPSM = api;
})(typeof window !== "undefined" ? window : globalThis);
