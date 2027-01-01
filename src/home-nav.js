/* 홈 아래 탭 네 칸 — [업무] [루틴·기록] [몸] [학습] (2026-12-29:
   옛 아래 「프로젝트·제안」 칸을 「업무」에 합침. 업무 안 화면 어디서나 같은 윗줄 「진행 · 프로젝트 · 제안」 세 보기로 한 번에 오가고, 보기 안 칸은 몇 개만 + 더보기.
   「조직도」는 화면 맨 위 고정 줄(동기화 · 데이터 절약 · 조직도 · Brainy)의 #hm-org(brainy-home.html — 동욱 「조직도는 위에 브레이니와 절약 등 그 위에서 볼 수 있게」). 어느 탭에서나 지금 화면 위에 조직도 창(home-org.js thOrgOpen)을 연다. 안쪽 칸 id(run · work)와 주소는 그대로 — 화면 묶음만 VIEWS 에서 정한다.)
   (2026-12-29 업무 대화와 업무진행을 「업무」 한 칸으로 합침 — 대화 · 한눈에 · 맡긴 업무 · 오늘 할 일 · 제안 담기 · 말로 추가가 한 탭 안 윗줄.
   같은 날 앞서 💬 업무 대화를 맨 앞 칸으로 더했던 것을 합친 것 · 2026-12-27 정정 — 반복되는 화면을 줄이고 루틴·기록 / 제안 점검 / 프로젝트 / 업무진행 / 몸 / 학습으로 직관적으로 나눔).
   전에는 「오늘」 안에 탭이 두 겹(실행 · 업무 · 브리핑·결산 · 확인 → 진행 · 루틴 · 기록 · 추천)이고 아래 「기록」 탭에 제안 · 결산이 또 있었다.
   같은 날 추가 지시로 제안·점검을 프로젝트 탭에 묶고 ⏰ 훅·예약 칸을 더해 아래 탭은 다섯(루틴·기록 · 프로젝트·제안 · 업무진행 · 몸 · 학습).
   이제 아래 탭 하나 = 한 가지 일, 그 안 윗줄 하나(#sec-bar)에서 칸을 고른다. 주소는 예전 그대로 — 어느 주소가 어느 칸인지만 여기 한 곳에서 정한다.
   순수 계산 — 브라우저(window.HNAV)와 Node 시험(tests/home/nav.cjs) 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var SECS = [
    /* 2026-12-29 「업무」 한 칸 — 업무 대화(첫 화면 · 왼쪽 목록 맨 위 「지금 할 일」 · 오른쪽 고른 일의 원래 대화와 진행 카드)와 옛 업무진행 칸 전부.
       칸 id 는 옛 업무진행(run) 그대로 — 아래 탭 단추 #tab-run · 주소 · 기억(brainy-seclast-run)이 그대로 이어진다 */
    { id: "run", icon: "💬", label: "업무", full: "업무 — 제안 · 업무진행 · 업무파악", subs: [
      /* 2026-12-30 업무 첫 화면 세 탭 — 제안 · 업무진행 첫 화면(home-worktabs.js). 아래 칸들은 윗줄 2단(VIEWS)에서 연다 */
      { id: "sug", hash: "#work/sug", icon: "☀️", label: "제안", full: "제안 — 내가 요청한 일 · 끝난 일 다음 후보를 담기" },
      { id: "now", hash: "#work/now", icon: "▶", label: "업무진행", full: "업무진행 — 담은 일 · 진행 중인 일" },
      { id: "talk", hash: "#work/talk", icon: "💬", label: "내 일", full: "내 일 — 지금 할 일 한 건 · 내 확인 · 진행 중 · 원래 대화 · 검수" },
      { id: "first", hash: "#today", icon: "🏠", label: "한눈에", full: "한눈에 — 지금 정할 것 · 내 프로젝트" },
      { id: "ops", hash: "#today/ops", icon: "🛰", label: "맡긴 업무", full: "맡긴 업무 — 자동 진행 · 결재 · 준비된 자료" },
      { id: "run", hash: "#today/run", icon: "▶", label: "오늘 할 일", full: "오늘 할 일 — 확정한 일을 중요도 순으로" },
      { id: "pick", hash: "#today/pick", icon: "☀️", label: "제안 담기", full: "제안 담기 — 아침 추천 · 우선순위에서 오늘에 담기" },
      { id: "add", hash: "#today/day", icon: "🎤", label: "말로 추가", full: "말로 추가 — 할 일을 말하거나 적으면 정리해 담기" }
    ] },
    { id: "rec", icon: "🔁", label: "루틴·기록", full: "루틴 · 기록 — 오늘 루틴 체크 · 기록 칸 · 지난 기록", subs: [
      { id: "routine", hash: "#today/routine", icon: "🔁", label: "오늘 루틴", full: "오늘 루틴 — 체크 · 기록 칸 쓰기" },
      { id: "cal", hash: "#notes/cal", icon: "📅", label: "지난 기록", full: "지난 기록 — 날짜별로 보고 고치기 · 이번 주 흐름" }
    ] },
    /* 2026-12-27 동욱 추가 「제안 점검을 프로젝트랑 묶어서 만들어 … 내가 만든 훅과 예약들을 정리해서 볼수 있는 칸도」 — 제안·점검은 프로젝트 탭 안 칸으로 */
    { id: "work", icon: "📁", label: "업무", full: "업무 · 프로젝트 · 제안 — 프로젝트 목록 · 아침 · 저녁 · 주간 · 월간 점검 · 확인 · 훅·예약", subs: [
      /* 2026-12-30 프로젝트 보기 2단 — 옛 본문 가운데 「단계별 보기 · 모든 태스크 · 작업실」 줄(home-map.js workSeg)을 진행 · 제안과 같은 2단 칩으로 (동욱 「그래 탭은 통일성있게 잡아」) */
      { id: "proj", hash: "#work", icon: "🧭", label: "단계별 보기", full: "단계별 보기 — L3 · 미션 · 태스크 · 할 일 추가" },
      { id: "tasks", hash: "#work/tasks", icon: "☰", label: "모든 태스크", full: "모든 태스크 — 상태 · 프로젝트별 태스크 전체" },
      { id: "pw", hash: "#work/pw", icon: "🛠", label: "작업실", full: "작업실 — 태스크 대화 · 진행 · 노트" },
      { id: "morning", hash: "#today/morning", icon: "☀️", label: "아침", full: "아침 제안" },
      { id: "daily", hash: "#today/daily", icon: "🌙", label: "저녁", full: "저녁 점검 — 하루 결산" },
      { id: "weekly", hash: "#today/weekly", icon: "📅", label: "주간", full: "주간 결산" },
      { id: "monthly", hash: "#today/monthly", icon: "🗓", label: "월간", full: "월간 결산" },
      { id: "confirm", hash: "#today/confirm", icon: "✅", label: "확인", full: "확인 — 결산 대기 · 새 점검 · 답하기" },
      { id: "auto", hash: "#today/auto", icon: "⏰", label: "훅·예약", full: "훅 · 예약 — 내가 만든 예약 작업과 후크 전체 · 종류 · 시점 · 상태" }
    ] },
    { id: "body", icon: "", label: "몸", full: "몸 — 가민 · 체중 · 운동 기록 한눈에", subs: [] },
    { id: "wiki", icon: "", label: "학습", full: "학습 — 단어 복습 · 학습장 자료 · 위키", subs: [] }
  ];
  /* 2026-12-29 「업무」 안 세 보기 — 아래 탭은 하나(run), 안쪽 칸(run · work)은 그대로 두고 보는 묶음만 여기서.
     subs: [칸, 윗줄 칸 id, 더보기면 1]. 진행 = 내 일 진행화면(#work/talk)부터 · 프로젝트 = 목록(#work) · 제안 = 제안 담기 · 아침 · 확인(+ 저녁 · 주간 · 월간 · 훅·예약은 더보기) */
  /* 2026-12-30 동욱 — 순서 「제안 | 업무진행 | 업무파악」, 첫 화면은 단순하게. 제안 · 업무진행의 옛 칸은 2단 「세부」에 접는다.
     정정(2027-01-01 동욱 「탭을 잘못 만들었어. 없어져서 보이지가 않아」) — 2단은 첫 화면에서도 늘 같은 자리에 보이고, 「오늘 할 일」은 세부가 아니라 업무진행 옆 고정 칸.
     업무파악 2단은 단계별 보기 · 모든 태스크 둘(작업실 칸은 뺌 — #work/pw 주소는 그대로 열린다) */
  var VIEWS = [
    { id: "sug", icon: "☀️", label: "제안", full: "제안 — 내가 요청한 일 · 끝난 일 다음 후보 · 담기", hash: "#work/sug",
      subs: [["run", "sug"], ["run", "pick", 1], ["work", "morning", 1], ["work", "confirm", 1], ["work", "daily", 1], ["work", "weekly", 1], ["work", "monthly", 1], ["work", "auto", 1]] },
    { id: "go", icon: "▶", label: "업무진행", full: "업무진행 — 담은 일 · 진행 중인 일 · 대화로 이어가기", hash: "#work/now",
      subs: [["run", "now"], ["run", "run"], ["run", "talk", 1], ["run", "ops", 1], ["run", "first", 1], ["run", "add", 1]] },
    { id: "proj", icon: "🧭", label: "업무파악", full: "업무파악 — 단계별 보기 · 모든 태스크", hash: "#work", subs: [["work", "proj"], ["work", "tasks"]] }
  ];
  /* 아래 탭 단추 — 안쪽 칸 work(프로젝트 · 제안)도 「업무」(run) 단추가 켜진다 */
  var PROJ_SUBS = ["proj", "tasks", "pw"];   /* 프로젝트 보기 안 칸 — 단계별 보기(#work · 허브 자세히 · L3 · 미션 바로가기) · 모든 태스크 · 작업실 */
  function tabOf(sec) { return sec === "work" ? "run" : sec; }
  function isWork(sec) { return sec === "run" || sec === "work"; }
  /* 지금 칸 → 업무 안 보기 id(go · proj · sug). 업무가 아니면 "" */
  function viewOf(sc) {
    if (!sc || !isWork(sc.sec)) return "";
    if (sc.sec === "work") return PROJ_SUBS.indexOf(sc.sub) >= 0 ? "proj" : "sug";   /* 맨 #notes · #notes/sug(옛 제안·점검 모아보기)도 제안 */
    return sc.sub === "pick" || sc.sub === "sug" ? "sug" : "go";
  }
  function viewById(id) { for (var i = 0; i < VIEWS.length; i++) if (VIEWS[i].id === id) return VIEWS[i]; return null; }
  /* 보기 단추가 갈 주소 — 제안은 그 보기에서 마지막에 본 칸(있으면), 진행 · 프로젝트는 늘 첫 자리 */
  function viewHome(id) { var v = viewById(id); return v ? v.hash : "#work/now"; }   /* 세 탭은 늘 그 첫 화면으로 */
  var IDS = SECS.map(function (x) { return x.id; });
  var HOME = { run: "#work/now", rec: "#today/routine", work: "#work", body: "#body", wiki: "#wiki" };
  var SETTLE = ["morning", "daily", "weekly", "monthly"];

  function byId(id) { for (var i = 0; i < SECS.length; i++) if (SECS[i].id === id) return SECS[i]; return null; }

  /* 주소 → { sec, sub }. 모르는 주소면 null(지난번 탭을 그대로 쓴다) */
  function secOf(hash) {
    var s = String(hash || "");
    if (/^#work\/sug\/?$/.test(s)) return { sec: "run", sub: "sug" };
    if (/^#work\/now\/?$/.test(s)) return { sec: "run", sub: "now" };
    if (/^#work\/talk(\/|$)/.test(s)) return { sec: "run", sub: "talk" };   /* #work/talk · /id/<번호> · /skill/<방> · /<프로젝트>(/<방>) */
    if (/^#work\/tasks(\/|$)/.test(s)) return { sec: "work", sub: "tasks" };   /* #work/tasks(/<태스크>) */
    if (/^#work\/pw(\/|$)/.test(s)) return { sec: "work", sub: "pw" };   /* #work/pw(/<작업실 주소>) */
    if (/^#work(\/|$)/.test(s)) return { sec: "work", sub: "proj" };
    if (/^#body(\/|$)/.test(s)) return { sec: "body", sub: "" };
    if (/^#wiki(\/|$)/.test(s)) return { sec: "wiki", sub: "" };
    if (/^#notes\/cal(\/|$)/.test(s)) return { sec: "rec", sub: "cal" };
    if (/^#notes\/led\/?$/.test(s)) return { sec: "work", sub: "confirm" };   /* 결산 답하기 — 「✅ 확인」에서 들어가는 자리 */
    if (/^#notes(\/|$)/.test(s)) return { sec: "work", sub: "" };   /* 옛 「제안·점검」 모아보기(#notes/sug) · 맨 #notes — 칸 표시 없이 프로젝트·제안 */
    if (/^#today\/ops(\/|$)/.test(s)) return { sec: "run", sub: "ops" };
    if (/^#today\/confirm(\/|$)/.test(s) || /^#confirm(\/|$)/.test(s) || s === "#today/alerts") return { sec: "work", sub: "confirm" };
    if (/^#today\/auto(\/|$)/.test(s)) return { sec: "work", sub: "auto" };
    var m = /^#today\/([a-z]+)\/?$/.exec(s);
    if (m) {
      var k = m[1];
      if (SETTLE.indexOf(k) >= 0) return { sec: "work", sub: k };
      if (k === "routine") return { sec: "rec", sub: "routine" };
      if (k === "day") return { sec: "run", sub: "add" };
      if (k === "pick") return { sec: "run", sub: "pick" };
      return { sec: "run", sub: k === "run" ? "run" : "first" };
    }
    if (/^#today(\/|$)/.test(s)) return { sec: "run", sub: "first" };
    return null;
  }
  /* 지금 화면(탭 · 오늘 보기 · 오늘 칸 · 기록 보기) → 칸 — 주소가 아직 안 붙은 첫 그리기에도 맞게 */
  function secOfState(tab, todayView, pane, noteView) {
    if (tab === "notes") return noteView === "cal" ? { sec: "rec", sub: "cal" } : noteView === "led" ? { sec: "work", sub: "confirm" } : { sec: "work", sub: "" };
    if (tab === "work") return { sec: "work", sub: "proj" };
    if (tab !== "today") return IDS.indexOf(tab) >= 0 ? { sec: tab, sub: "" } : { sec: "run", sub: "first" };
    if (todayView === "ops") return { sec: "run", sub: "ops" };
    if (todayView === "confirm" || todayView === "auto" || SETTLE.indexOf(todayView) >= 0) return { sec: "work", sub: todayView };
    if (pane === "routine") return { sec: "rec", sub: "routine" };
    if (pane === "day") return { sec: "run", sub: "add" };
    if (pane === "pick") return { sec: "run", sub: "pick" };
    if (pane === "first") return { sec: "run", sub: "first" };
    return { sec: "run", sub: "run" };
  }
  /* 아래 탭을 누르면 갈 주소 — 그 칸에서 마지막에 본 윗줄 칸(있으면) › 칸의 첫 자리 */
  function homeOf(sec, last) {
    var x = byId(sec); if (!x) return "#today";
    if (last && x.subs.some(function (s) { return s.hash === last; })) return last;
    return HOME[sec];
  }
  /* 윗줄 칸의 기본 주소(마지막에 본 칸으로 기억할 값) — 깊은 주소(#today/ops/t-… · #notes/cal/<날짜>)도 그 칸 첫 자리로 */
  function subHash(sec, sub) {
    var x = byId(sec); if (!x) return "";
    for (var i = 0; i < x.subs.length; i++) if (x.subs[i].id === sub) return x.subs[i].hash;
    return "";
  }

  var api = { SECS: SECS, IDS: IDS, HOME: HOME, VIEWS: VIEWS, byId: byId, secOf: secOf, secOfState: secOfState, homeOf: homeOf, subHash: subHash, tabOf: tabOf, isWork: isWork, viewOf: viewOf, viewById: viewById, viewHome: viewHome };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.HNAV = api;
})(typeof window !== "undefined" ? window : globalThis);
