  /* ---------- 프로젝트 탭 재료 — 방향 · 지금 진행 · 다음 할 일 (2026-12-18 동욱 「오늘·기록·프로젝트·몸·위키의 홈은 방향, 현재 진행, 다음 할 일을 한눈에 보는 아름답고 단순한 지도, 실제 실행은 지정 앱 해당 자리로」).
     · 태스크 모으기 tasksAll(): 밤 점검 목록 snapshot/main.tasks(열린 것 · 다음 걸음 · 완료 기준) + 맥이 올린 프로젝트 문서 proj/*(열린 태스크 · 끝난 태스크).
       프로젝트 이름은 snapshot 의 짧은 이름(short)도 받는다. 어느 프로젝트에도 안 맞으면 「미분류 · 그 이름」(정정 안내), 이름이 비면 「단독 태스크」 — 오류가 아니라 프로젝트 없이 하는 정상 묶음(내부 열쇠는 옛 「미소속」 그대로 — 주소 · 접기 열쇠 · 거르기 유지).
     · 중요 · 급함 A~D 와 열 앱은 marks/prio { p: {태스크: "A"…}, app: {태스크: 앱 key}, at: {태스크: 시각} } 한 문서 — 서버에서 한 번 읽기 전엔 저장하지 않는다(앱 규칙 19).
       저장 실패면 그 칸만 되돌리고 화면 사본이 실패한 값을 다시 들이지 않게 prioBad 로 거른다. 태스크 상태(할 일 · 진행 · 보류)는 여기서 바꾸지 않는다.
     · 열 앱: 정한 앱 › 제목 · 다음 걸음에 앱 이름 › 낱말 규칙 › 프로젝트 작업실(#t/<태스크>). 주소는 build.py 앱 표(BRAINY_APP.apps) 그대로.
       관제는 맞는 편 · 채널까지(cwMatch), 낱말 규칙으로 관제인데 맞는 채널이 없으면 작업실로. 줄마다 「열 곳」에 그 근거 한 줄.
     · 펼친 줄의 「한눈에」(taskBrief): 무슨 일 · 완료 기준 · 진행 · 다음 행동 — 작업실 문서 + 다른 앱의 반영 대기(taskwork synced:false) + 밤 점검.
     · 완료 기준은 남은 칸 전부를 원문 그대로 체크 칸으로(끝낸 칸은 접어 두고 해제 가능) — 칸마다 taskwork/hc<태스크>-<칸 번호> 한 문서만 쓴다(hcToggle).
       다 채워도 저절로 상태를 안 바꾼다 — 끝내기는 「🔄 처리함」(누를 때만 · 맥이 노트와 대조 · stGo) 또는 작업실(#work/pw/t/). 모든 태스크에 「완료 기준」 거르기(남은 기준 있음 · 다 채움 · 기준 없음, 열린 일만) (2026-12-18 동욱 「어느 부분이 마무리가 안 되는지 체크」). ---------- */
  var PRIO = { A: "중요 · 급함", B: "중요 · 여유", C: "덜 중요 · 급함", D: "덜 중요 · 여유" };
  var PRIO_KEYS = ["A", "B", "C", "D"];
  var APP_RULES = [[/강의|Part\s*\d|CH\s*\d|수강/i, "course"], [/광고/, "ad"], [/콘텐츠|영상|쇼츠|릴스|대본|유튜브|인스타|틱톡/, "cw"], [/운동|턱걸이|풀업|자세/, "pose"], [/단어|암기|외우/, "vocab"], [/큰바위|말하기|대화 연습/, "bigrock"], [/단축키/, "shortcuts"]];
  var prioChain = Promise.resolve();
  function tkey(title) { return String(title || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(); }
  function tid(key) { var h = 5381; for (var i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) >>> 0; return "tk" + h.toString(36); }
  function stNorm(s) { s = String(s || "").trim(); return /끝|완료|done/i.test(s) ? "done" : /진행/.test(s) ? "doing" : /보류|멈춤|대기/.test(s) ? "hold" : "todo"; }
  var ST_KO = { doing: "진행", todo: "다음", wait: "기다림", hold: "보류", done: "끝" };   /* 「다음」 = 볼트 상태 할일 — 프로젝트 탭 칸 이름(진행 · 다음 · 보류 · 끝)과 같은 말 */
  /* 프로젝트 목록 — 정본(snapshot projects, 동욱이 놓은 차례) 그대로 + 맥이 올린 L3 허브 중 목록에 없는 것을 뒤에(L3.merge). L3 재료가 없으면 예전 목록 그대로 */
  /* 기억은 재료 내용으로 — 프로젝트 문서 수만 보면 같은 수에서 태스크가 생기거나 비거나 이름이 바뀐 것을 놓친다(2026-12-20 검수). 합치기가 읽는 이름 줄을 그대로 비교 */
  var pmMemo = { a: null, b: null, k: null, r: [] };
  function projMain() {
    var base = (S.main && S.main.projects) || [], d = L3.data(S.main), tk = S.main && S.main.tasks;
    var raws = (tk || []).map(function (t) { return String((t && t.project) || ""); }).concat(Object.keys(S.proj || {}).map(function (id) { var P = S.proj[id] || {}; return (P.tasks || []).length || (P.done || []).length ? String(P.name || "") : ""; })), k = raws.join("\u0001");
    if (pmMemo.a === base && pmMemo.b === d && pmMemo.k === k) return pmMemo.r;
    pmMemo = { a: base, b: d, k: k, r: L3.merge(base, d, raws) };
    return pmMemo.r;
  }
  /* 원래 이름 → 프로젝트. 규칙은 L3.pick 한 곳(합치기가 보관 허브를 붙일지 볼 때와 같은 셈 · 부분 일치는 더 길게 맞은 것 › 보관 아닌 것) */
  function projOf(raw) { return L3.pick(projMain(), raw, l3D()); }
  /* 허브 찾기 — 정본 이름과 허브 이름이 띄어쓰기 · 줄임 이름만 달라도 같은 허브(L3.merge 와 한 규칙) */
  function hubOf(name) { return L3.hub(l3D(), name, projMain()); }
  /* 기억은 재료 자체로 — 개수만 보면 같은 수에서 이름이 바뀐 프로젝트 · 태스크를 놓친다(2026-12-20 재검수). 스냅숏이 오면 S.main · S.proj 가 새 것으로 바뀐다 */
  var tasksMemo = { refs: null, list: [] };
  function tasksAll() {
    var refs = [S.main, S.proj, projMain(), l3D(), soloKey(), S.pw, S.tidyGone];
    if (tasksMemo.refs && refs.every(function (x, i) { return x === tasksMemo.refs[i]; })) return tasksMemo.list;
    pwMainKick();   /* 새 snapshot 이 작업실 사본보다 새로 왔으면 사본도 한 번 다시(조건부 · 판마다 한 번) */
    var by = {}, order = [];
    function put(o) {
      var k = tkey(o.title); if (!k) return;
      var cur = by[k];
      if (!cur) { o.key = k; o.title = k; o.dispAt = o.disp ? o.at || 0 : 0; by[k] = o; order.push(k); return; }
      /* 보이는 제목은 더 새로 올라온 쪽 — 맥이 본문 제목을 고치면 늦게 올라온 재료(snapshot · 작업실)의 것 (2026-12-30) */
      if (o.disp && (!cur.disp || (o.at || 0) > (cur.dispAt || 0))) { cur.disp = o.disp; cur.dispAt = o.at || 0; }
      Object.keys(o).forEach(function (f) { if (f === "st" || f === "status" || f === "at" || f === "disp") return; if ((cur[f] == null || cur[f] === "" || cur[f] === 0) && o[f] != null && o[f] !== "") cur[f] = o[f]; });
      /* 상태는 더 새로 올라온 쪽 — 밤 점검 목록(snapshot)은 아침 6시 사본이라 그 뒤 맥이 올린 프로젝트 문서의 보류 · 진행이 덮이지 않게(2026-12-18 검수 ①).
         「끝난 태스크」는 시각과 상관없이 끝 */
      if ((o.st === "done" && !o.timed) || (o.at && o.at > (cur.at || 0))) { cur.st = o.st; cur.status = o.status; cur.at = o.at; if (o.st === "done" && o.doneAt) cur.doneAt = o.doneAt; }
    }
    var mainAt = S.main ? (Date.parse(S.main.tasksUpdatedAt || S.main.generatedAt || "") || 0) : 0;
    ((S.main && S.main.tasks) || []).forEach(function (t) { put({ title: t.title, st: stNorm(t.status), status: t.status || "", at: mainAt, due: t.due || "", done: +t.done || 0, total: +t.total || 0, next: t.next || "", raw: t.project || "", disp: t.displayTitle || "", last: t.last || "", lastAt: mainAt }); });   /* disp · last — 맥이 준 본문 최신 제목 · 마지막 기록(보이기만, 열쇠는 title) */
    Object.keys(S.proj).forEach(function (id) {
      var P = S.proj[id] || {}, pAt = L3.stamp(P.exportedAt, Date.now());   /* 맥은 「12/20 13:45」 — Date.parse 는 2001년으로 읽는다 */
      (P.tasks || []).forEach(function (t) { put({ title: t.title, st: stNorm(t.status), status: t.status || "", at: pAt, due: t.due || "", raw: P.name || "", est: t.estimate || "", worker: t.worker || "" }); });
      (P.done || []).forEach(function (d) { put({ title: d.title, st: "done", status: "끝", at: pAt, doneAt: d.done || "", raw: P.name || "" }); });
    });
    /* 작업실 문서(pw.data/main — 맥 pw_app 이 볼트 32_태스크 + 14일 안 보관을 올림)에만 있는 일도 — 광고 · 강의 실습에서 끝낸 과가 「끝」 · 프로젝트에 빠지지 않게
       (2026-12-27 동욱 「브레이니홈과 광고실습에 나온 내용들이 … 다 통일성과 동기화」 — G2 · C2 가 목록에 없었음). 다른 재료와 같은 put 규칙이되,
       끝은 「더 새로 올라온 쪽」일 때만(timed) — 늦게 받은 작업실 사본이 다시 연 일을 끝으로 되돌리지 않게. 완료 기준 수는 본 기준만(하위 칸 빼고) */
    var pwAt = S.pw ? Date.parse(S.pw.at || "") || 0 : 0;
    if (S.pw) Object.keys(S.pw.by).forEach(function (k) {
      var x = S.pw.by[k], C = (x.crit || []).filter(function (c) { return c && !c.sub; }), st = stNorm(x.status);
      put({ title: x.name, st: st, status: x.status || "", at: pwAt, timed: true, due: x.due || "", done: C.filter(function (c) { return c.done; }).length, total: C.length,
        raw: x.project || "", est: x.estimate || "", worker: x.worker || "", doneAt: st === "done" ? x.done || "" : "", disp: x.displayTitle || "" });
    });
    var list = order.filter(function (k) { return !TIDY.gone(k, S.pw && S.pw.at, !!(S.pw && (S.pw.all || S.pw.by)[k])); }).map(function (k) {   /* 🗑 지운 태스크는 아침 목록 사본에 남아 있어도 뺀다 */
      var t = by[k], p = projOf(t.raw);
      t.proj = p ? p.name : ""; t.group = p ? p.name : t.raw ? "미분류 · " + t.raw : soloKey(); t.solo = !p && !t.raw;
      t.id = tid(k); return t;
    });
    tasksMemo = { refs: refs, list: list };
    return list;
  }
  /* ---------- 자동 중요 · 급함 (2026-12-18 동욱 「ABCD 판단은 더 자율적으로 내가 프로젝트에 중요성에 둔 걸 바탕으로 … 보류인 것들은 내가 컨펌 할 수 있게 한구석에 따로」) ----------
     직접 정한 값(marks/prio p)이 늘 먼저 — 같은 칸을 다시 누르거나 「↺ 자동으로」를 누르면 지우고 자동으로 돌아간다. 안 정한 열린 일만 자동:
     · 중요 — 정본 프로젝트 목록(snapshot projects 차례 · parent 그대로)의 보관 아닌 맨 위 두 갈래와 그 하위(보관 하위 빼고), 또는 그 밖 프로젝트마다 대표 한 걸음 하나
       (보관 프로젝트는 대표 한 걸음도 없음 · 차례 미정 허브는 대표 한 걸음만 — rootInfo)
       (진행 › 직접 A·B › 기한 › 이름 첫 일 — 상위 두 갈래가 다른 진행 프로젝트를 다 밀어내지 않게)
     · 급함 — 기한 지남 · AUTO_SOON 일 안 · 진행 중.   A 중요·급함 · B 중요·여유 · C 덜 중요·급함 · D 덜 중요·여유
     · 끝 · 보류는 자동으로 매기지 않는다 — 보류는 추천 · 재개하지 않고 오늘 탭 「보류 확인함」에서만 (holdBox).
     표시(prioBtns · 줄 칩) · 정렬(tSort) · 추천(nxHome · home-day) 모두 prioOf 한 곳을 쓴다. 근거는 prioWhy. 프로젝트 이름은 자료에서 읽기만 — 코드에 이름을 두지 않는다 */
  var AUTO_TOP = 2, AUTO_SOON = 3;
  function prioManual(t) { var v = ((S.prio && S.prio.p) || {})[t.key]; return PRIO[v] ? v : ""; }
  var riMemo = { src: null, d: null, r: {} }, NO_RANK = 999;
  /* 프로젝트 이름 → { root: 맨 위 갈래 이름, rank: 자동 순위(맨 위 갈래 차례, 0부터 — 순위 밖은 NO_RANK), ord: 화면 차례(projTree), arch: 보관, unset: 차례 미정 }.
     순위는 정본 목록의 보관 아닌 맨 위 갈래만 센다 — 보관 갈래 · 보관 하위 · 차례 미정(fromHub) 허브는 순위 밖(2026-12-20 검수: 12/18 목록 맨 앞 둘이 보관이라 상위 두 칸을 차지).
     차례 미정은 정본 목록에 넣기 전까지 상위로 올리지 않는다 */
  function rootInfo() {
    var src = projMain(), d = l3D();
    if (riMemo.src === src && riMemo.d === d) return riMemo.r;
    var r = {}, i = -1, ord = 0, cur = NO_RANK;
    projTree().forEach(function (x) {
      if (!x.d) cur = x.a || x.p.fromHub ? NO_RANK : ++i;
      r[x.p.name] = { root: x.root, rank: x.a ? NO_RANK : cur, ord: ord++, arch: x.a, unset: !!x.p.fromHub };
    });
    riMemo = { src: src, d: d, r: r }; return r;
  }
  function projRank(t) { var x = t.proj && rootInfo()[t.proj]; return x ? x.ord : NO_RANK * 10; }   /* 정본 프로젝트 차례(화면 차례 — 보관은 뒤) */
  function topTier(t) { var x = t.proj && rootInfo()[t.proj]; return Math.min(x ? x.rank : NO_RANK, AUTO_TOP); }   /* 상위 두 사업(0 · 1) › 그 밖(2) */
  function leadCmp(a, b) {
    var so = { doing: 0, todo: 1 }, ra = PRIO_KEYS.indexOf(prioManual(a)), rb = PRIO_KEYS.indexOf(prioManual(b));
    return so[stLive(a)] - so[stLive(b)] || (ra < 0 ? 4 : ra) - (rb < 0 ? 4 : rb) || (a.due || "9").localeCompare(b.due || "9") || a.title.localeCompare(b.title, "ko");
  }
  var autoMemo = { sig: null, by: {} };
  function autoAll() {
    var list = tasksAll(), sig = [list, projMain(), S.pw, S.tw, S.twV || 0, JSON.stringify((S.prio && S.prio.p) || {}), TODAY];
    if (autoMemo.sig && autoMemo.sig.every(function (v, i) { return v === sig[i]; })) return autoMemo.by;
    var ri = rootInfo(), by = {}, lead = {};
    list.forEach(function (t) {
      var st = stLive(t), m = prioManual(t), inf = t.proj && ri[t.proj];
      if (!inf || inf.arch || inf.rank < AUTO_TOP || (st !== "doing" && st !== "todo") || m === "C" || m === "D") return;
      if (!lead[t.proj] || leadCmp(t, lead[t.proj]) < 0) lead[t.proj] = t;
    });
    list.forEach(function (t) {
      var st = stLive(t), why = [], inf = t.proj && ri[t.proj], imp = false, urg = false;
      if (st === "done") { by[t.key] = { p: "", why: [] }; return; }
      if (st === "hold") { by[t.key] = { p: "", why: ["보류 — 자동으로 매기거나 추천하지 않아요"] }; return; }
      if (inf && inf.rank < AUTO_TOP) { imp = true; why.push("상위 사업 " + (inf.rank + 1) + "순위 「" + inf.root + "」"); }
      else if (inf && lead[t.proj] === t) { imp = true; why.push("「" + t.proj + "」 대표 한 걸음" + (inf.unset ? " · 차례 미정" : "")); }
      else why.push(!inf ? "프로젝트 밖" : inf.arch ? "보관한 허브 — 자동 순위에서 빼요" : inf.unset ? "차례 미정 — 정본 목록에 넣으면 순위가 붙어요" : "상위 두 사업 밖");
      if (/^\d{4}-\d\d-\d\d$/.test(t.due || "")) {
        if (t.due < TODAY) { urg = true; why.push("기한 " + daysBetween(t.due, TODAY) + "일 지남"); }
        else if (daysBetween(TODAY, t.due) <= AUTO_SOON) { urg = true; why.push("기한 " + md(t.due) + (t.due === TODAY ? " 오늘" : " 임박")); }
      }
      if (st === "doing") { urg = true; why.push("진행 중"); }
      by[t.key] = { p: imp ? (urg ? "A" : "B") : (urg ? "C" : "D"), why: why };
    });
    autoMemo = { sig: sig, by: by };
    return by;
  }
  function prioAuto(t) { return autoAll()[t.key] || { p: "", why: [] }; }
  function prioOf(t) { return prioManual(t) || prioAuto(t).p; }
  function prioWhy(t) { var m = prioManual(t), a = prioAuto(t); return m ? "직접 정함" + (a.p && a.p !== m ? " · 자동이면 " + a.p : "") : a.p ? "자동 · " + a.why.join(" · ") : a.why.join(" · "); }
  function prioRank(t) { var p = prioOf(t); return p ? PRIO_KEYS.indexOf(p) : 4; }
  /* 실행 순서 한 벌 — 중요도(A→D→안 정함, 같은 칸이면 직접 정한 것 먼저 › 상위 두 사업 먼저) › 상태(진행 › 다음 › 보류 › 끝, 지금 상태 stLive) › 기한 이른 것 › 정본 프로젝트 차례 › 이름.
     단계별 보기 「지금 · 다음」 · 모든 태스크 · 프로젝트 상세 · 오늘 A·B · 지금 한 걸음이 같이 쓴다 */
  function tSort(a, b) {
    var so = { doing: 0, todo: 1, wait: 2, hold: 3, done: 4 };
    return prioRank(a) - prioRank(b) || (!prioManual(a)) - (!prioManual(b)) || topTier(a) - topTier(b) || so[stLive(a)] - so[stLive(b)] || (a.due || "9").localeCompare(b.due || "9") || projRank(a) - projRank(b) || a.title.localeCompare(b.title, "ko");
  }
  /* 끝난 것은 최근에 끝낸 것부터 */
  function doneSort(a, b) { return String(b.doneAt || "").localeCompare(String(a.doneAt || "")) || a.title.localeCompare(b.title, "ko"); }
  /* 프로젝트 하나의 흐름 — 끝 · 진행 · 다음(중요도 순) · 보류.
     「지금 · 다음」 추천에는 C · D(뒤로 둔 일)를 올리지 않는다 — A · B · 안 정한 일만 (2026-12-18 검수). 보류는 따로 늘 보인다 */
  function upFront(t) { var p = prioOf(t); return p !== "C" && p !== "D"; }
  function flowOf(list) {
    var by = { doing: [], todo: [], wait: [], hold: [], done: [] };
    list.forEach(function (t) { by[stLive(t)].push(t); });
    var done = by.done.sort(doneSort), doing = by.doing.sort(tSort), todo = by.todo.sort(tSort), wait = by.wait.sort(tSort), hold = by.hold.sort(tSort);
    var open = doing.length + todo.length + wait.length, all = open + done.length + hold.length;
    return { done: done, doing: doing, todo: todo, wait: wait, hold: hold, open: open, all: all, pct: all ? Math.round(done.length / all * 100) : 0,
      now: doing.filter(upFront)[0] || null, next: todo.filter(upFront)[0] || null, back: doing.concat(todo).filter(function (t) { return !upFront(t); }).length };
  }
  /* 정본 프로젝트 순서 — 볼트 프로젝트 목록(snapshot projects) 차례 그대로, 하위 프로젝트는 위 프로젝트 바로 뒤(깊이 우선 — 손자까지).
     단계별 보기 · 모든 태스크 묶음 · 프로젝트 밖 묶음이 이 한 순서를 쓴다 (2026-12-18 동욱 「지도와 목록에서 정본 프로젝트 순서 유지」) */
  /* 보관(볼트 39_보관 · l3.hubs.arch) 프로젝트는 같은 줄 맨 뒤로 — 보관 갈래는 모든 갈래 뒤, 보관 하위는 형제 뒤. 그 밖 차례는 정본 그대로.
     줄마다 a = 보관. 화면(단계별 보기 · 모든 태스크)은 보관을 맨 뒤 접힌 칸에 따로 모은다 — 열린 일은 빼지 않는다 */
  function archOf(name) { var h = hubOf(name); return !!(h && h.arch); }
  function projTree() {
    var ps = projMain(), has = {}, kids = {}, seen = {}, out = [];
    var back = function (arr) { return arr.filter(function (p) { return !archOf(p.name); }).concat(arr.filter(function (p) { return archOf(p.name); })); };
    ps.forEach(function (p) { has[p.name] = true; });
    ps.forEach(function (p) { if (p.parent && has[p.parent] && p.parent !== p.name) (kids[p.parent] = kids[p.parent] || []).push(p); });
    function walk(p, d, root) { if (seen[p.name]) return; seen[p.name] = true; out.push({ p: p, d: d, root: root, a: archOf(p.name) }); back(kids[p.name] || []).forEach(function (k) { walk(k, d + 1, root); }); }
    back(ps.filter(function (p) { return !p.parent || !has[p.parent]; })).forEach(function (p) { walk(p, 0, p.name); });
    ps.forEach(function (p) { if (!seen[p.name]) walk(p, 0, p.name); });   /* 서로를 위로 가리키는 고리는 맨 위로 */
    return out;
  }
  /* 프로젝트 밖 묶음 — 「미분류 · 이름」 가나다 순, 「미소속」 맨 뒤 */
  function extraSort(a, b) { var sk = soloKey(); return (a === sk) - (b === sk) || a.localeCompare(b, "ko"); }
  /* 프로젝트 밖 두 종류 — 「단독 태스크」(project 가 비어 있음 = 정상 · 열쇠 「미소속」 그대로) · 「미분류」(project 값이 목록과 안 맞음 = 정정 안내).
     실제 프로젝트 이름이 같으면 열쇠 · 보이는 이름이 섞이지 않게 실제 프로젝트가 우선 */
  function isRealProj(n) { return projMain().some(function (p) { return p.name === n; }); }
  function soloKey() { var k = "미소속"; while (isRealProj(k)) k += "·"; return k; }   /* 실제 프로젝트 이름과 안 겹치는 안 보이는 열쇠 — 화면에는 늘 grpLabel */
  function isSoloG(n) { return n === soloKey(); }
  function isMiscG(n) { return /^미분류 · /.test(n) && !isRealProj(n); }
  function grpLabel(n) { return isSoloG(n) ? (isRealProj("단독 태스크") ? "단독 태스크 (프로젝트 밖)" : "단독 태스크") : n; }
  function tgWhere(t) { return t.solo ? grpLabel(t.group) : t.proj || t.group || ""; }   /* 줄 · 오늘 · 검색에 보이는 「어디 소속」 — 안쪽 열쇠(미소속)를 그대로 보이지 않게 */
  var SOLO_NOTE = "프로젝트 없이 따로 관리하는 일";
  var MISC_NOTE = "프로젝트 이름이 목록과 안 맞아요 — 볼트 태스크 노트의 프로젝트 칸을 목록의 이름으로 고치면 제자리로 가요.";
  var NO_MIS = "미션 없이 하는 일";
  var AMIS_NOTE = "허브에서 보관한 미션 — 미션 수에는 안 세요. 태스크 소속은 이 허브 그대로예요";
  /* 묶음 차례 — 보관 아닌 프로젝트(정본 차례) › 단독 · 미분류 › 보관 프로젝트 맨 뒤 */
  function groupsOf(list) {
    var gs = {}, names = [], arch = [], extra = [];
    projTree().forEach(function (x) { gs[x.p.name] = []; (x.a ? arch : names).push(x.p.name); });
    list.forEach(function (t) { if (!gs[t.group]) { gs[t.group] = []; extra.push(t.group); } gs[t.group].push(t); });
    return { by: gs, names: names.concat(extra.sort(extraSort), arch) };
  }

  /* ---------- L3 태그 · 거르기 (2026-12-20 동욱 「L3별 어디 포함되는지 태그처럼 · 프로젝트 칸은 내가 놓은 중요도 별로도 보면서 프로젝트 미션 태스크가 진행되도록」) ----------
     재료는 src/home-l3.js(L3) — 맥이 올린 snapshot/main.l3. 없으면 L3 칸 · 태그를 하나도 그리지 않는다(예전 화면 그대로).
     거르기는 빼기만 한다 — 차례(정본 프로젝트 차례 · 중요도 A~D · tSort)는 그대로라 「전체」로 돌리면 원래 순서. 단독 · 미분류 · L3 없는 프로젝트는 「L3 밖」 칸.
     고른 칸은 S.l3sel { v } (이 창 ANAV.state — 다른 앱에 갔다 와도 그대로) */
  function l3D() { return L3.data(S.main); }
  function l3Name(name) { return isRealProj(name) ? L3.of(l3D(), name, projMain()) : ""; }
  function l3SlotG(name) { return L3.slot(l3D(), l3Name(name)); }
  function l3Cur() { var d = l3D(), v = (S.l3sel && S.l3sel.v) || ""; return d && v && (v === L3.OUT || L3.keys(d).indexOf(v) >= 0) ? v : ""; }
  function l3OkG(name) { var f = l3Cur(); return !f || l3SlotG(name) === f; }
  /* how: "big" = L3 가 없으면 「L3 없음」도 · "row" = 태스크 줄 — L3 칩 하나만 */
  function l3Tag(name, how) {
    var d = l3D(); if (!d) return "";
    var k = l3Name(name), h = hubOf(name), inf = k && L3.info(d, k), out = "";
    if (k) out += '<span class="pill l3t' + (inf ? "" : " old") + '" title="' + esc(inf ? "L3 " + k + (inf.goal ? " — " + inf.goal : "") : "지금 L3 목록에 없는 앵커 「" + k + "」 — 볼트 허브 l3: 를 확인해요") + '">🧭 ' + esc(k) + (inf ? "" : " · 옛 L3") + "</span>";
    else if (how === "big" && isRealProj(name)) out += '<span class="pill l3t old" title="볼트 허브에 l3: 가 없어요">🧭 L3 없음</span>';
    if (how === "row") return out;
    if (h && h.arch) out += '<span class="pill" title="볼트 39_보관">보관' + (/^\d{4}-\d\d-\d\d$/.test(h.arch) ? " " + esc(md(h.arch)) : "") + "</span>";
    var p = projMain().filter(function (x) { return x.name === name; })[0];
    if (p && p.fromHub) out += '<span class="pill" title="정본 프로젝트 목록(중요도 차례)에 아직 없는 허브 — 목록 맨 뒤에 둬요">차례 미정</span>';
    return out;
  }
  function l3Bar(countOf) {
    var d = l3D(); if (!d) return "";
    var f = l3Cur(), ks = L3.keys(d), out = countOf(L3.OUT);
    var chip = function (v, lbl, n) { return '<button type="button" class="chip" data-act="l3f" data-v="' + esc(v) + '" aria-pressed="' + (f === v) + '">' + lbl + ' <span class="num">' + n + "</span></button>"; };
    return '<div class="l3bar"><p class="small muted l3-h">🧭 L3' + (d.period ? " · " + esc(d.period) : "") + ' — 열린 태스크 수 · 고르면 그 L3만, 차례는 그대로</p><div class="chips" role="group" aria-label="L3로 거르기">' +
      chip("", "전체", countOf("")) + ks.map(function (k) { return chip(k, esc(k), countOf(k)); }).join("") + (out || f === L3.OUT ? chip(L3.OUT, "L3 밖", out) : "") + "</div></div>";
  }
  /* ---------- 프로젝트 작업실 기록 (pw.data/main 한 문서만 — 2026-12-18 검수) ----------
     맥 pw_app.py 가 올린 태스크 { key(sha1 10자), name(파일명에서 T- 뺀 것), status, next, log[], ad(광고 실습 과 번호) … }.
     홈이 늘 받는 묶음엔 넣지 않고 태스크 화면을 그릴 때 BRAINY.fetch 로 이것 하나만 읽는다(5분에 한 번까지). 이름(tkey)으로 맞춘다. */
  S.pw = null; S.pwAt = 0; S.pwBusy = false; S.pwErr = ""; S.pwSince = 0;
  /* 돌려주는 것: 읽는 중이면 그 약속(처리함이 정본을 다시 읽은 뒤 보내려고 기다림) · 안 읽으면 null */
  /* 🗑 지운 태스크는 작업실 사본에서도 뺀다 — 사본을 읽는 모든 화면(한눈에 · 후보 · 목록)이 한꺼번에 맞게. 온 그대로는 all 에 두어 되돌리면 다시 보인다 */
  function pwTidy() {
    if (!S.pw) return;
    var all = S.pw.all || S.pw.by, by = {}; Object.keys(all).forEach(function (k) { if (!TIDY.gone(all[k].name, S.pw.at, true)) by[k] = all[k]; });
    if (Object.keys(by).join() !== Object.keys(S.pw.by).join()) S.pw = { by: by, all: all, proj: S.pw.proj, at: S.pw.at };
  }
  function pwLoad(force) {
    if (S.pwBusy) return S.pwP || null;
    if (!(window.BRAINY && window.BRAINY.fetch) || !S.db) return null;
    if (!force && S.pwAt && Date.now() - S.pwAt < 300000) return null;
    S.pwBusy = true; S.pwSince = Date.now();
    return (S.pwP = window.BRAINY.fetch("pw.data/main").then(function (d) {
      /* 늦게 온 옛 사본은 버린다 — 이미 받은 더 새 기록(updatedAt)을 덮지 않게 */
      var nAt = Date.parse((d && d.updatedAt) || "") || 0, oAt = S.pw ? Date.parse(S.pw.at || "") || 0 : 0;
      if (S.pw && nAt && oAt && nAt < oAt) { S.pwErr = ""; S.pwOk = true; return; }
      var by = {}, pj = {}; ((d && d.tasks) || []).forEach(function (x) { var k = tkey(x && x.name); if (k) { T3CHAT.applyAck(x); by[k] = x; } });
      ((d && d.projects) || []).forEach(function (p) { if (p && p.name) pj[p.name] = { about: p.about || "", deliverable: p.deliverable || "" }; });
      S.pw = { by: by, proj: pj, at: (d && d.updatedAt) || "" }; S.pwErr = ""; S.pwOk = true; pwTidy();
      TaskWait.readChats(Object.values(by), function (chats) {
        if (S.pw?.by !== by) return;
        Object.assign(S.pr.talk, chats);
        softRender();
      });
    }, function () { S.pwErr = "작업실 기록을 못 읽었어요 (연결)"; S.pwOk = false; }).then(function () { S.pwBusy = false; S.pwAt = Date.now(); softRender(); if (typeof roomPing === "function") roomPing(); }));
  }
  /* 새 snapshot(맥 dash_sync — tasks · tasksUpdatedAt)이 작업실 사본(pw.data/main updatedAt)보다 새로 왔을 때만 사본을 한 번 다시 읽는다 (2026-12-30).
     · 작업실 사본을 한 번도 안 쓴 화면이면 읽지 않는다(S.pwAt 0) · snapshot 판(tasksUpdatedAt)마다 한 번 · 앞 읽기에서 15초 안이면 그때까지 미룬다(타이머 하나).
     · 맥 pw_app 은 노트가 안 바뀌면 updatedAt 을 그대로 두므로 다시 읽어도 사본이 더 옛 것일 수 있다 — 그래도 같은 판으로는 다시 안 읽는다. 화면은 그동안 pwLast · disp 가 더 새 snapshot 값을 쓴다 */
  S.pwKick = ""; var pwKickT = 0;
  function pwMainKick() {
    var ver = S.main ? String(S.main.tasksUpdatedAt || "") : "", mAt = Date.parse(ver) || 0;
    if (!mAt || !S.pwAt || S.pwKick === ver || !(window.BRAINY && window.BRAINY.fetch) || !S.db) return;
    if ((S.pw ? Date.parse(S.pw.at || "") || 0 : 0) >= mAt) return;
    var wait = S.pwBusy ? 15000 : 15000 - (Date.now() - S.pwAt);
    if (wait > 0) { if (!pwKickT) pwKickT = setTimeout(function () { pwKickT = 0; pwMainKick(); }, wait); return; }
    S.pwKick = ver; setTimeout(function () { pwLoad(true); }, 0);
  }
  /* 🔄 처리함 전용 — 누른 뒤 시작한 읽기가 성공했을 때만 참(옛 사본이 남아 있어도 이번 읽기가 실패면 거짓). 누르기 전에 시작된 읽기는 기다린 뒤 한 번 더 */
  function pwFresh() {
    var t0 = Date.now();
    return Promise.resolve(S.pwBusy ? S.pwP : null).then(null, function () {}).then(function () {
      var p = pwLoad(true);
      if (!p) return false;
      return p.then(function () { return S.pwOk === true && S.pwAt >= t0 && !!S.pw; }, function () { return false; });
    });
  }
  /* 이름 열쇠가 글자 조합(맥 파일명 NFD)만 다르면 같은 일 — 저장 열쇠(tkey)는 그대로 두고 찾을 때만 맞춘다 */
  function nfKey(s) { s = tkey(s); return s.normalize ? s.normalize("NFC") : s; }
  function pwByName(name) {
    if (!S.pw) return null; var k = tkey(name); if (S.pw.by[k]) return S.pw.by[k];
    if (!S.pw.nf) { S.pw.nf = {}; Object.keys(S.pw.by).forEach(function (y) { S.pw.nf[nfKey(y)] = S.pw.by[y]; }); }
    return S.pw.nf[nfKey(k)] || null;
  }
  function pwOf(t) { return pwByName(t.key); }

  /* ---------- 다른 앱에서 방금 누른 것 — taskwork/<id> 중 아직 볼트에 안 넣은 것(synced:false) (2026-12-18 동욱 「다른 앱에서 진행된다면 … 동기해도 반드시」) ----------
     작업실(pw-) · 광고 실습(ad-) · 강의 실습(cr-) · 홈 작업 칸(tw…)이 같은 모양 { task(이름), from, status, steps{본문 체크칸 번호: 참/거짓}, log, next, updatedAt } 으로 쓰고,
     맥 task_sync.py 가 노트에 넣으면 synced:true 로 비운다. 홈은 taskwork 를 늘 받으므로(build.py colls) 앱에서 체크하고 돌아오면 서버를 더 읽지 않고 바로 보인다.
     화면에는 「앱에서 바꿈 · 볼트 반영 대기」로 따로 표시한다 — 노트에 들어간 값처럼 보이지 않게. 여러 앱이 같은 태스크에 썼으면 늦게 쓴 것이 이긴다(같은 칸만) */
  S.hcLocal = {}; S.hcBad = {}; S.hcMsg = {};   /* 홈 완료 기준 체크 — 아래 「홈에서 완료 기준 체크」 */
  var twMemo = { src: null, v: -1, by: {} };
  function twLive(t) {
    if (twMemo.src !== S.tw || twMemo.v !== (S.twV || 0)) {
      var by = {};
      /* 홈에서 저장에 실패한 체크(hcBad — 그 시각의 값)는 화면 사본에 남아 있어도 들이지 않는다 */
      /* 🔄 처리함 문서(kind settle)는 맥이 노트와 대조해 답하기 전엔 들이지 않는다 — 서버가 거절할 「완료」로 업무판에서 빼거나 오늘 줄을 끝내지 않게(2026-12-28 검수) */
      Object.keys(S.tw || {}).forEach(function (id) { var d = S.tw[id], k = d && d.synced === false && d.kind !== "settle" && d.kind !== "tidy" && d.kind !== "duet-sync" && !(S.hcBad[id] && S.hcBad[id] === d.updatedAt) && tkey(d.task); if (k) (by[k] = by[k] || []).push(d); });
      Object.keys(by).forEach(function (k) {
        var ds = by[k].sort(function (a, b) { return String(a.updatedAt || "").localeCompare(String(b.updatedAt || "")); }), o = { steps: {}, stepAt: {}, st: "", next: "", log: [], from: [], at: "" };
        ds.forEach(function (d) {
          Object.keys(d.steps || {}).forEach(function (b) { if (typeof d.steps[b] === "boolean") { o.steps[b] = d.steps[b]; o.stepAt[b] = d.updatedAt || ""; } });
          if (/^(할일|진행|완료|보류)$/.test(d.status || "")) o.st = d.status;
          if (String(d.next || "").trim()) o.next = String(d.next).trim();
          (d.log || []).forEach(function (l) { var tx = typeof l === "string" ? l : l && l.text; if (String(tx || "").trim()) o.log.push({ at: (l && l.at) || d.updatedAt || "", tx: String(tx).trim() }); });
          if (d.from && o.from.indexOf(d.from) < 0) o.from.push(d.from);
          o.at = d.updatedAt || o.at;
        });
        by[k] = o;
      });
      twMemo = { src: S.tw, v: S.twV || 0, by: by };
    }
    return twMemo.by[t.key] || null;
  }
  /* 추천에 쓰는 지금 상태 — ① 다른 앱에서 바꾸고 아직 볼트에 안 들어간 상태(작업실 앱이 보이는 값과 같은 셈) ② 작업실 문서(pw.data/main)가 태스크 목록보다 새로 올라왔으면 그 상태
     ③ 태스크 목록 (2026-12-18 검수 ① — 오래된 스냅샷보다 갱신된 상태) */
  function stLive(t) {
    var s = stBase(t), f = wtStage(t, s);
    return f && !f.decision && !f.ready ? "wait" : s;
  }
  function stBase(t) { var w = twLive(t); if (w && w.st) return stNorm(w.st); var x = pwOf(t), at = S.pw && Date.parse(S.pw.at || "") || 0; return x && x.status && at > (t.at || 0) ? stNorm(x.status) : t.st; }
  function pwAd(t) { var x = pwOf(t); return x && /^[A-Za-z]{1,3}\d{1,3}$/.test(String(x.ad || "")) ? String(x.ad) : ""; }
  function logParse(l) { var m = String(l || "").match(/^\[(\d{4}-\d\d-\d\d)\]\s*([^|]*?)\s*\|\s*(.*)$/); return m ? { d: m[1], kind: m[2], tx: m[3] } : { d: "", kind: "", tx: String(l || "") }; }
  /* 마지막 기록 — 작업실 사본(pw.data/main log, 5분까지 묵음)과 snapshot/main.tasks[].last(맥 dash_sync 가 「## 로그」 마지막 줄) 중 더 새로 올라온 문서의 것.
     둘 다 맥이 그 시각 노트 전체를 읽어 올린 사본이라 문서 시각(tasksUpdatedAt · updatedAt — 둘 다 +09:00 ISO)으로 고른다. 같으면 작업실 · 한쪽만 있으면 그것 (2026-12-30) */
  function pwLast(t) {
    var x = pwOf(t), L = (x && x.log) || [], snap = t && typeof t.last === "string" ? t.last.trim() : "", pa = S.pw ? Date.parse(S.pw.at || "") || 0 : 0;
    if (snap && (!L.length || (t.lastAt || 0) > pa)) return logParse(snap);
    return L.length ? logParse(L[L.length - 1]) : null;
  }
  /* 태스크를 누르면 — 작업실의 상태 · 다음 걸음 · 최근 로그(실제 결과) */
  function pwInfo(t) {
    var x = pwOf(t);
    if (!x) return '<div class="tk-info small muted" role="region" aria-label="' + esc(t.title) + ' 기록">' + (S.pwBusy || !S.pwAt ? "작업실 기록을 읽는 중…" : S.pwErr ? esc(S.pwErr) : "프로젝트 작업실에 이 태스크 기록이 아직 없어요 (맥이 볼트에서 올리면 보여요)") + "</div>";
    var L = (x.log || []).slice(-4).reverse().map(logParse), pl = pwLast(t);
    if (pl && (!L.length || L[0].tx !== pl.tx || L[0].d !== pl.d)) L = [pl].concat(L).slice(0, 4);   /* snapshot 이 더 새 기록을 가져왔으면 맨 위에 */
    return '<div class="tk-info" role="region" aria-label="' + esc(t.title) + ' 기록"><p class="small"><b>작업실 상태</b> ' + esc(x.status || "—") + (x.updated ? ' <span class="muted">· ' + esc(String(x.updated).slice(0, 10)) + " 고침</span>" : "") + (x.ad ? ' <span class="pill">광고 실습 ' + esc(x.ad) + "</span>" : "") + "</p>" +
      (x.next ? '<p class="small"><b>▶ 다음</b> ' + esc(noT(x.next)) + "</p>" : "") +
      (L.length ? '<p class="small"><b>최근 로그</b></p><ul class="tk-log small">' + L.map(function (l) { return "<li>" + (l.d ? '<span class="num muted">' + esc(md(l.d)) + "</span> " : "") + (l.kind ? "<b>" + esc(l.kind) + "</b> " : "") + esc(clip(l.tx, 220)) + "</li>"; }).join("") + "</ul>" : '<p class="small muted">로그가 아직 없어요</p>') +
      '<p class="small"><a href="' + esc(pwHref(t)) + '">작업실에서 전체 보기 →</a></p></div>';
  }

  /* ---------- 태스크 한눈에 — 무슨 일 · 완료 기준 · 진행 · 다음 행동 · 열 곳 (2026-12-18 동욱 「테스크가 어떤 일인지에 대한 설명이 없어」) ----------
     재료는 이미 있는 것만: 작업실 문서(pw.data/main — 노트 「왜」 첫 문단 · 완료 기준 체크 칸 · 로그 3줄 · 「다음 한 걸음」) › 다른 앱의 반영 대기(twLive) › 밤 점검 목록(snapshot next · 기준 수).
     없으면 근거를 밝힌 대신 글(프로젝트 결과물)이나 「아직 없어요」— 지어내지 않는다. 완료 기준 원문은 한 번만(다음 행동으로 쓴 칸은 남은 목록에서 뺀다) */
  /* 완료 기준 칸 하나하나 — 작업실 문서 crit[] 순서 그대로, 칸 번호는 crit.box(본문 체크칸 번호 · 0부터 · 건너뛸 수 있음 — 배열 자리로 세지 않는다).
     값: 작업실 문서 › 다른 앱 반영 대기(taskwork synced:false, 칸마다 늦게 쓴 것) › 홈에서 방금 누른 것(hcLocal — 더 늦을 때만) */
  function boxOf(k) { var b = k && k.box; return b !== "" && b != null && /^\d+$/.test(String(b)) ? +b : null; }
  function critLive(t) {
    var x = pwOf(t), w = twLive(t), st = (w && w.steps) || {}, sa = (w && w.stepAt) || {}, L = hcOf(t);
    return ((x && x.crit) || []).map(function (k) {
      var b = boxOf(k), base = !!k.done, p = b != null && typeof st[b] === "boolean", d = p ? st[b] : base, l = b != null ? L[b] : null, sv = "";
      if (l && !(sa[b] && sa[b] > l.at)) { d = l.done; sv = l.state; p = true; }
      return { t: String(k.t || ""), sub: !!k.sub, box: b, done: d, pend: p && d !== base, sv: sv };
    });
  }
  /* 기준 n/N — 작업실 체크 칸(+ 반영 대기)이 있으면 그것, 없으면 밤 점검 수. left = 남은 칸 수 */
  function critCount(t) {
    var C = critLive(t), r = C.length ? { n: C.filter(function (c) { return c.done; }).length, N: C.length, pend: C.some(function (c) { return c.pend; }), live: true } : { n: Math.min(+t.done || 0, +t.total || 0), N: +t.total || 0, pend: false, live: false };
    r.left = r.N - r.n; return r;
  }
  /* 거르기 칸 — left 남은 기준 있음 · full 기준 다 채움(마무리 확인) · none 기준 없음 */
  var CR_F = [["all", "기준 전부"], ["left", "남은 기준 있음"], ["full", "마무리 확인"], ["none", "기준 없음"]];
  function critKind(t) { var c = critCount(t); return !c.N ? "none" : c.left > 0 ? "left" : "full"; }

  /* ---------- 홈에서 완료 기준 체크 (2026-12-18 동욱 「어느 부분이 마무리가 안 되는지 … 체크가 돼야지」) ----------
     칸 하나를 누르면 그 태스크 + 그 칸 전용 taskwork 문서 hc<태스크>-<칸 번호> 하나만 통째로 쓴다 — { task, from, steps: {칸: 참/거짓}, log: [한 줄], synced:false, updatedAt }.
     홈 작업 칸(tw…) · 작업실(pw-) · 광고(ad-) · 강의(cr-) 문서 · 다른 칸 · 상태 · 다음 걸음은 건드리지 않는다. 맥 task_sync.py 가 노트에 넣고 synced:true 로 비우는 길은 그대로.
     · 다 체크해도 태스크를 끝내지 않는다(상태 · 승인 그대로) — 끝내기는 작업실 그 태스크(#work/pw/t/)에서.
     · 저장 실패: 그 칸만 전 값으로 되돌리고, 실패한 값은 화면 사본에 남아 있어도 들이지 않는다(hcBad).
     · 맥이 넣은 뒤(synced:true, 칸이 비워짐) 작업실 문서가 아직 옛 값이면 옛 체크가 되살아나 보이던 것 — 작업실 문서가 같은 값이 되거나
       그 뒤에 새로 올라올 때까지(최대 10분) 방금 누른 값을 잡아 두고, 작업실 기록을 다시 읽는다 */
  var hcQueue = {};
  function hcId(t, box) { return "hc" + ((pwOf(t) || {}).key || tid(t.key).slice(2)) + "-" + box; }
  function hcOf(t) {
    var o = {}, x = pwOf(t), pat = (S.pw && Date.parse(S.pw.at || "")) || 0, w = null;
    Object.keys(S.hcLocal).forEach(function (id) {
      var L = S.hcLocal[id]; if (!L || L.key !== t.key) return;
      if (L.state === "saved") {
        var k = ((x && x.crit) || []).filter(function (c) { return boxOf(c) === L.box; })[0], sv = (S.tw || {})[id], la = Date.parse(L.at) || 0;
        if (w === null) w = twLive(t) || {};
        if (w.stepAt && w.stepAt[L.box] && w.stepAt[L.box] > L.at) { delete S.hcLocal[id]; return; }   /* 다른 앱이 그 칸을 더 늦게 씀 */
        if (k && !!k.done === L.done && pat > la) { delete S.hcLocal[id]; return; }                      /* 작업실 문서가 같은 값으로 따라옴 */
        if (sv && sv.synced === true && String(sv.updatedAt || "") >= L.at) {
          if (!L.seen) L.seen = Date.now();
          if (pat && pat >= (Date.parse(sv.updatedAt) || 0)) { delete S.hcLocal[id]; return; }           /* 노트에 넣은 뒤 작업실 문서가 새로 올라옴 — 그 값을 믿는다 */
          if (Date.now() - L.seen > 600000) { delete S.hcLocal[id]; return; }
          if (!S.pwBusy && S.pwAt && Date.now() - S.pwAt > 15000) setTimeout(function () { pwLoad(true); }, 0);
        }
      }
      o[L.box] = L;
    });
    return o;
  }
  /* 다시 그린 뒤 키보드 초점을 그 칸으로 — 끝낸 칸이 접힌 목록으로 갔으면 그 접기 머리로 */
  function hcFocus(key, box) {
    var q = '[data-k="' + (window.CSS && CSS.escape ? CSS.escape(key) : key) + '"]', b = document.querySelector('#app .tb-ck' + q + '[data-b="' + box + '"]');
    var vis = function (el) { return el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden"; };
    if (!vis(b)) b = [].filter.call(document.querySelectorAll('#app .fhead[data-act="fold"]'), function (el) { return el.getAttribute("data-k") === "tkc:" + key; })[0];
    if (vis(b)) try { b.focus({ preventScroll: true }); } catch (e) {}
  }
  function hcToggle(key, box, label) {
    var t = tasksAll().filter(function (x) { return x.key === key; })[0];
    if (!t || box == null) return;
    if (!S.db || S.readOnly) { S.hcMsg[key] = S.readOnly ? "보기 전용이라 체크를 저장할 수 없어요" : "서버에 연결되기 전이라 체크를 저장하지 않았어요"; render(); return; }
    var c = critLive(t).filter(function (z) { return z.box === box; })[0];
    if (!c || c.t !== label) { S.hcMsg[key] = "이 칸을 작업실 기록에서 못 찾았어요 — 기록을 다시 읽는 중이에요. 잠시 뒤 다시 눌러 주세요"; pwLoad(true); render(); return; }
    var id = hcId(t, box), at = new Date().toISOString(), v = !c.done, before = S.hcLocal[id];
    var doc = { task: t.title, from: "Brainy 홈", kind: "crit", box: box, steps: {}, log: [{ at: at, text: (v ? "☑ 완료 기준 체크 · " : "☐ 완료 기준 해제 · ") + clip(c.t, 80) }], synced: false, updatedAt: at };
    doc.steps[box] = v;
    S.hcLocal[id] = { key: key, box: box, done: v, at: at, state: "saving" };
    delete S.hcMsg[key]; S.twV = (S.twV || 0) + 1;
    var kb = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("tb-ck");
    render(); if (kb) hcFocus(key, box);
    hcQueue[id] = (hcQueue[id] || Promise.resolve()).then(function () { return S.db.collection("taskwork").doc(id).set(doc); }).then(function () {
      var L = S.hcLocal[id]; if (L && L.at === at) L.state = "saved";
      S.twV = (S.twV || 0) + 1; softRender();
    }, function (e) {
      S.hcBad[id] = at;
      var L = S.hcLocal[id]; if (L && L.at === at) { if (before && before.state === "saved") S.hcLocal[id] = before; else delete S.hcLocal[id]; }
      S.hcMsg[key] = "「" + clip(c.t, 30) + "」 " + (v ? "체크" : "해제") + "를 저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결") + ") — 잠시 뒤 다시 눌러 주세요";
      S.twV = (S.twV || 0) + 1; render();
    });
  }
  /* ---------- 🔄 처리함 — 진행 · 끝낸 일을 노트(정본)에 맞추기 (규칙 · 문서 꼴은 task-settle.js TSET 한 곳) ----------
     누르면 ① 작업실 기록(pw.data/main — 맥이 노트에서 올린 정본 사본)을 다시 읽고 ② 다시 셈해 맞출 게 남았을 때만 ③ taskwork/st<번호> 한 문서를 「읽은 상태」와 함께 쓴다.
     맥 task_sync 가 노트와 대조해 같을 때만 노트 · 허브 · 데일리에 쓰고 결과(res)를 같은 문서로 돌려준다 — 홈은 taskwork 를 늘 받아 바로 보인다.
     보류 · 결재 대기 · 잠긴 광고 과는 막고 까닭만 · 기준이 남았으면 「진행」까지만 · 다른 칸 · 다른 앱 문서는 안 건드린다. */
  S.stLocal = {};
  /* 업무판 항목 — 맥 판 그대로(S.opsRaw · 끝난 일 빼기 전) 에서 이름이 정확히 같은 태스크. 화면 판(S.ops)은 홈 셈으로 일부를 빼서 결재 대기를 놓칠 수 있다 */
  function stOps(t) {
    var B = S.opsRaw && S.opsRaw.ok ? S.opsRaw : S.ops, it = (B && B.items) || [], k = TSET.nameKey(t.key);
    for (var i = 0; i < it.length; i++) if (it[i].kind === "task" && TSET.nameKey(it[i].title) === k && TSET.opsHold(it[i])) return it[i];
    return null;
  }
  /* 아직 노트에 안 들어간 다른 앱 · 홈의 체크 · 상태(처리함 문서 빼고) — 있으면 그 글, 없으면 "" */
  function stPend(t) {
    var n = critLive(t).filter(function (c) { return c.pend; }).length, w = twLive(t), x = pwOf(t);
    var sp = w && w.st && x && stNorm(w.st) !== stNorm(x.status) ? w.st : "";
    if (!n && !sp) return "";
    return (n ? "앱에서 바꾼 완료 기준 " + n + "칸" : "") + (n && sp ? "과 " : "") + (sp ? "다른 앱에서 보낸 상태 「" + sp + "」" : "") + "이 아직 노트에 반영 전이에요";
  }
  /* 셈은 정본 사본(작업실 기록)만 — 사본이 없으면 맞출 것도 없음(누르면 어차피 다시 읽음). 반영 전 체크 · 상태가 있으면 「기다림」 까닭 */
  function stPlan(t) {
    var x = pwOf(t);
    if (!x) { if (!S.pw) pwLoad(); return { op: "", why: "", stop: "" }; }   /* 오늘 탭(업무진행 줄)에서 처음 그릴 때도 사본을 한 번 읽게 — 5분에 한 번까지 */
    var C = (x.crit || []), n = C.filter(function (c) { return c && c.done; }).length, st = stNorm(x.status), pend = stPend(t);
    if (pend) {   /* 반영 전 것이 맞출 일을 바꿀 때만 기다림을 보인다 — 그냥 한 칸 체크한 일까지 목록에 올리지 않게 */
      var cc = critCount(t), live = TSET.plan({ st: stLive(t), n: cc.n, N: cc.N });
      if (!live.op && !TSET.plan({ st: st, n: n, N: C.length }).op) pend = "";
    }
    return TSET.plan({ st: st, raw: x.status || "", n: n, N: C.length, arch: !!x.archived, pend: pend, ops: stOps(t), block: adBlock(t) ? "광고 실습에서 이 과가 아직 안 열렸어요 — 앞 과를 먼저" : "" });
  }
  function stDoc(t) { return (S.tw || {})[TSET.idOf(t.key)] || null; }
  function stBeat() { return (S.alDoc && S.alDoc.updatedAt) || ""; }
  function stView(t) {
    var L = S.stLocal[t.key];
    if (L && L.state === "none") return { k: "none", tx: L.msg, retry: false };
    return TSET.state(stDoc(t), L, Date.now(), stBeat());
  }
  /* 다른 앱이 쓴 반영 대기 문서 중 가장 오래된 것이 늦었으면 그 이유 */
  function stLagOf(key) {
    var tw = S.tw || {}, old = null;
    Object.keys(tw).forEach(function (id) { var d = tw[id]; if (d && d.synced === false && d.kind !== "settle" && d.kind !== "tidy" && d.kind !== "duet-sync" && tkey(d.task) === key && (!old || String(d.updatedAt || "") < String(old.updatedAt || ""))) old = d; });
    return old ? TSET.lag(old, Date.now(), stBeat()) : "";
  }
  function stLag(t) { return stLagOf(t.key); }
  /* 맥이 「됨」을 돌려주면 작업실 기록을 한 번 다시 읽는다(문서 시각마다 한 번) — 프로젝트 · 진척 칸이 새 상태로 */
  S.stKick = {};
  function stFresh(t, v) {
    var d = stDoc(t);
    if (d && (v.k === "ok" || v.k === "same") && S.stKick[t.key] !== d.updatedAt) { S.stKick[t.key] = d.updatedAt; setTimeout(function () { pwLoad(true); }, 0); }
    return !!v.recent;
  }
  /* 화면 조각 — 맞출 게 있거나 보낸 결과가 있을 때만. 보기 전용 · 연결 전이면 단추를 끄고 까닭 */
  function stBox(t) {
    var p0 = stPlan(t), v = stView(t), lagTx = stLag(t), w = S.db && !S.readOnly, busy = v.k === "send" || v.k === "wait";
    /* 방금 맞춘 그 동작만 — 화면 사본이 따라올 때까지 같은 단추를 다시 내지 않음(다른 동작 단추는 그대로) */
    var p = stFresh(t, v) && p0.op && (!v.op || v.op === p0.op) ? { op: "", why: p0.why, stop: "" } : p0;
    if (!p.op && !p.stop && !v.k && !lagTx) return "";
    var h = '<span class="tb-settle sv-' + (v.k || (p.stop ? (p.wait ? "wait" : "stop") : "todo")) + '" role="status">';
    if (p.op && !busy) h += '<button type="button" class="btn small primary" data-act="tksettle" data-k="' + esc(t.key) + '" data-op="' + esc(p.op) + '"' + (w ? "" : " disabled") + ' title="' + esc(w ? "작업실 기록을 다시 읽고, 맥이 노트와 대조해 「" + p.op + "」로 맞춰요" : S.readOnly ? "보기 전용" : "서버에 연결된 뒤에") + '">✓ 처리함 → ' + esc(p.op) + "</button> ";
    if (p.op && !busy) h += muted(esc(p.why)) + " ";
    if (p.stop) h += '<span class="small">' + (p.wait ? "⏳ " : "⏸ ") + esc(p.stop) + "</span> ";
    if (v.tx) h += '<span class="small tb-stv">' + (v.k === "ok" || v.k === "same" ? "✓ " : v.k === "stop" || v.k === "late" || v.k === "fail" ? "⚠️ " : "⏳ ") + esc(v.tx) + "</span> ";
    if (lagTx && v.k !== "ok") h += '<span class="small tb-stv">⚠️ ' + esc(lagTx) + "</span>";
    return h + "</span>";
  }
  /* 완료 직전 — 업무판을 새로 읽는다(화면에 있는 판은 몇 분 묵었을 수 있음). 못 읽으면 null → 막음. 문서가 아예 없으면 빈 판 */
  function stOpsFresh() {
    if (!(window.BRAINY && window.BRAINY.fetch)) return Promise.resolve(null);
    return window.BRAINY.fetch("ops.board/main").then(function (d) {
      if (typeof opsSetBoard === "function") { S.opsRead = true; S.opsErr = ""; opsSetBoard(d); }
      if (d == null) return [];
      var B = OPS.norm(d, location.href);
      return B.ok ? B.items : null;
    }, function () { return null; });
  }
  function stNone(key, msg) { S.stLocal[key] = { state: "none", msg: msg }; render(); }
  /* op — 누른 단추의 동작. 정본을 새로 읽어 다시 셈한 동작이 같을 때만 보낸다 */
  function stGo(key, op) {
    var t0 = taskByKey(key);
    if (!t0) return;
    if (!S.db || S.readOnly) return stNone(key, S.readOnly ? "보기 전용이라 보낼 수 없어요" : "서버에 연결되기 전이에요 — 잠시 뒤 다시");
    var at0 = new Date().toISOString(), mine = function () { var L = S.stLocal[key]; return L && L.t0 === at0; };
    S.stLocal[key] = { state: "send", at: "", t0: at0 }; render();
    pwFresh().then(function (fresh) {
      if (!mine()) return;   /* 그 사이 또 누름 */
      if (!fresh) return stNone(key, (S.pwErr || "작업실 기록(정본 사본)을 다시 읽지 못했어요") + " — 화면에 남은 옛 기록으로는 보내지 않아요. 잠시 뒤 다시 눌러 주세요");
      var t = taskByKey(key), x = t && pwOf(t);
      if (!t || !x) return stNone(key, "작업실 기록에 이 태스크가 없어 정본 상태를 확인하지 못했어요 — 노트가 지워졌거나 이름이 바뀌었을 수 있어요");
      var p = stPlan(t);
      if (!p.op) return stNone(key, "정본을 다시 읽어 보니 — " + (p.stop || p.why || "맞출 게 없어요"));
      var chg = TSET.recheck(op, p.op);
      if (chg) return stNone(key, chg);
      var old = TSET.stale(stDoc(t), S.pw && S.pw.at);
      if (old) return stNone(key, old);
      return (p.op === "완료" ? stOpsFresh() : Promise.resolve([])).then(function (items) {
        if (!mine()) return;
        var ow = p.op === "완료" ? TSET.opsWhy(items, x.name || t.title) : "";
        if (ow) return stNone(key, ow);
        var at = new Date().toISOString(), doc = TSET.doc({ task: x.name || t.title, raw: x.status, op: p.op, N: (x.crit || []).length, why: p.why, at: at });
        S.stLocal[key] = { state: "send", at: at, t0: at0 };
        return S.db.collection("taskwork").doc(TSET.idOf(key)).set(doc).then(function () {
          var L2 = S.stLocal[key]; if (L2 && L2.at === at) L2.state = "sent";
          S.twV = (S.twV || 0) + 1; softRender();
        }, function (e) {
          var L2 = S.stLocal[key]; if (L2 && L2.at === at) S.stLocal[key] = { state: "fail", err: (e && e.code) || "연결" };
          render();
        });
      });
    }).then(null, function (e) { if (mine()) stNone(key, "처리함을 준비하다 멈췄어요 (" + ((e && e.message) || "오류") + ") — 보내지 않았어요"); });
  }
  /* 🔄 맞출 일 — 열린 일 중 처리함이 필요하거나 · 보낸 결과를 기다리거나 · 반영 대기가 늦은 것 (프로젝트 탭 「모든 태스크」 위 · 숨기지 않고 모아 보기만) */
  function stList() {
    return tasksAll().filter(function (t) { var p = stPlan(t), v = stView(t); return (p.op && !(v.recent && (!v.op || v.op === p.op))) || (p.wait && p.stop) || (v.k && v.k !== "ok" && v.k !== "same") || stLag(t); });
  }
  /* 목록(tasksAll)에 없는 일의 오래된 반영 대기 · 처리함 문서 — 노트가 없어져 목록에서 빠져도 까닭은 보이게 */
  function stOrphans() {
    var tw = S.tw || {}, seen = {}, out = [];
    Object.keys(tw).forEach(function (id) {
      var d = tw[id], k = d && d.synced === false && d.kind !== "tidy" && d.kind !== "duet-sync" && tkey(d.task);
      if (!k || seen[k] || taskByKey(k)) return;
      var tx = d.kind === "settle" ? (function () { var v = TSET.state(d, null, Date.now(), stBeat()); return v.k === "late" || v.k === "stop" ? v.tx : ""; })() : stLagOf(k);
      if (!tx) return;
      seen[k] = 1; out.push({ name: k, tx: tx });
    });
    return out;
  }
  function stCard() {
    pwLoad();   /* 칸 목록 · 정본 상태 — 5분 안에 읽었으면 다시 안 읽음 */
    var L = stList(), O = stOrphans();
    if (!L.length && !O.length) return "";
    var rows = L.slice(0, 12).map(function (t) { return '<li class="st-row"><a href="#work/tasks/' + esc(encodeURIComponent(t.title)) + '"><b>' + esc(noT(t.title)) + "</b></a> " + muted(esc(tgWhere(t))) + "<br>" + stBox(t) + "</li>"; }).join("");
    rows += O.slice(0, 6).map(function (o) { return '<li class="st-row st-orphan"><b>' + esc(noT(o.name)) + "</b> " + muted("목록에 없는 일") + '<br><span class="tb-settle sv-late" role="status"><span class="small tb-stv">⚠️ ' + esc(o.tx) + "</span></span></li>"; }).join("");
    var n = L.length + O.length;
    return '<section class="card st-card" aria-label="노트와 맞출 일"><p><b>🔄 노트와 맞출 일 ' + n + "개</b></p>" +
      '<p class="small muted">앱에서 체크 · 진행한 것이 태스크 노트 상태와 다른 일이에요. 결과를 확인했으면 「처리함」 — 맥이 노트와 대조한 뒤에만 맞추고, 안 되면 까닭을 보여 줘요. 저절로 끝내지 않아요.</p>' +
      '<ul class="st-list">' + rows + "</ul>" + (L.length > 12 ? '<p class="small muted">그 밖 ' + (L.length - 12) + "개 — 아래 「마무리 확인」 거르기로 보세요</p>" : "") + "</section>";
  }
  function normTx(s) { return String(s || "").normalize("NFC").replace(/[*`#>\-\s·—:()（）「」\[\]①-⑳]/g, ""); }
  /* 밤 점검 「다음」(그날 아침 첫 빈 완료 기준)이 그 뒤 체크돼 끝났으면 묵은 것 */
  function nextStale(tx, C) {
    var a = normTx(tx).slice(0, 12); if (!a) return false;
    var hit = C.filter(function (c) { var b = normTx(c.t); return b && (b.indexOf(a) === 0 || a.indexOf(b.slice(0, 12)) === 0); })[0];
    return !!(hit && hit.done);
  }
  /* 다음 행동 — ① 다른 앱에서 방금 적은 다음 한 걸음 ② 밤 점검의 남은 첫 기준(아직 안 끝났을 때) ③ 노트 「다음 한 걸음」 ④ 지금 남은 첫 기준. 순서는 지금 한 걸음(NX)과 같다 */
  function nextOf(t) {
    var f = wtStage(t);
    if (f && !f.decision) return { tx: f.action, src: f.ready ? "재개 조건 충족" : "기다림 · " + f.why };
    var w = twLive(t), x = pwOf(t), C = critLive(t), open = C.filter(function (c) { return !c.done; });
    if (C.length && !open.length) return { tx: "", src: "", all: true };
    if (w && w.next && !nextStale(w.next, C)) return { tx: w.next, src: "앱에서 방금 적음 · 볼트 반영 대기" };
    /* t.next 는 아침 목록 것이라 그 목록 시각(lastAt)과 견준다 — t.at 은 tasksAll 이 작업실 시각까지 합쳐 올려 둔 값이라 늘 같아져 옛 다음 걸음이 남았다 (2027-01-02).
       작업실 문서가 태스크 목록(밤 점검)보다 새로 올라왔으면 그쪽이 먼저 — 작업실의 구체적 다음 걸음 › 남은 첫 기준, 모두 끝났으면 옛 다음 걸음을 되살리지 않는다 */
    var pat = S.pw && Date.parse(S.pw.at || "") || 0, pwNew = !!(x && C.length && pat > (t.lastAt || 0)), xn = x ? String(x.next || "").replace(/^\s*[-*]\s+/, "").trim() : "";
    if (pwNew) {
      if (!open.length) return { tx: "", src: "", all: true };
      if (xn && !nextStale(xn, C)) return { tx: xn, src: "태스크 노트 「다음 한 걸음」" };
      return { tx: open[0].t, src: "남은 첫 완료 기준" + (C.some(function (c) { return c.pend; }) ? " · 앱에서 체크한 것 반영" : "") };
    }
    if (t.next && !nextStale(t.next, C)) return { tx: t.next, src: "남은 첫 완료 기준" };
    if (xn && !nextStale(xn, C)) return { tx: xn, src: "태스크 노트 「다음 한 걸음」" };
    if (open.length) return { tx: open[0].t, src: "남은 첫 완료 기준" + (C.some(function (c) { return c.pend; }) ? " · 앱에서 체크한 것 반영" : "") };
    if (C.length) return { tx: "", src: "", all: true };
    return null;
  }
  /* 무슨 일 — 노트 「왜」 첫 문단, 없으면 프로젝트 결과물(근거 밝힘). T3 초안(home-t3.js)이 쓴다 */
  function whatOf(t) {
    var x = pwOf(t); if (x && String(x.why || "").trim()) return { tx: x.why, src: "" };
    if (!x && !S.pwErr && (S.pwBusy || !S.pwAt)) return null;   /* 작업실 기록을 읽기 전엔 대신 글을 먼저 띄우지 않는다(깜빡임) */
    var sp = projMain().filter(function (p) { return p.name === t.proj; })[0], pp = S.pw && S.pw.proj && S.pw.proj[t.proj], d = (sp && sp.deliverable) || (pp && (pp.deliverable || pp.about)) || "";
    return d ? { tx: "「" + t.proj + "」 프로젝트 일 — " + d, src: "노트에 「왜」가 없어 프로젝트 결과물로 대신" } : null;
  }
  /* 한눈에의 「이 일의 목적」 — 노트 「왜」만. 프로젝트 결과물은 바로 위 「프로젝트 목표」 줄에 있으니 대신 글로 되풀이하지 않는다(중복 줄 정리) */
  function purposeOf(t) {
    var x = pwOf(t); if (!x || !String(x.why || "").trim()) return "";
    var pj = function (v) { return String(v || "").normalize("NFC").replace(/\[\[|\]\]/g, "").split("|")[0].replace(/\s+/g, " ").trim(); };
    var a = pj(x.project), b = pj(t.proj || t.raw);
    if (a && b && !sameProj(a, b)) return "";   /* 같은 이름 다른 프로젝트 일의 목적은 안 보임 */
    return String(x.why).trim();
  }
  /* 바로 할 일과 같은 완료 기준 칸 — 내용이 같을 때만(원문 그대로, 또는 띄어쓰기 · 기호 · 마크다운만 다름) 하나로 잇는다.
     닮기만 한 글은 잇지 않는다 — 「중단」과 「재개」처럼 한 낱말이 반대여도 비슷해 보여 엉뚱한 칸을 체크할 수 있다(2026-12-18 검수). 그땐 바로 할 일은 글만, 기준은 아래 목록에 원문 그대로.
     같은 내용의 칸이 둘 이상이면 원문까지 똑같은 첫 칸, 아니면 잇지 않는다 */
  function critMatch(tx, C) {
    var a = String(tx || "").normalize("NFC").trim(), open = C.filter(function (c) { return !c.done; });
    var ex = open.filter(function (c) { return c.t.normalize("NFC").trim() === a; })[0];
    if (ex) return ex;
    var na = normTx(a); if (!na) return null;
    var same = open.filter(function (c) { return normTx(c.t) === na; });
    return same.length === 1 ? same[0] : null;
  }
  /* 글 안의 마크다운 링크 [이름](주소) · 맨 주소 · `코드` — 주소를 글로 늘어놓지 않고 이름만 링크로(2026-12-18 동욱 「원문 링크 노출」).
     n 글자(보이는 글 기준)에서 자른다. 주소는 http(s)만 */
  var RICH_RE = /\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()「」"']*[^\s<>()「」"'.,;:!?…])|`([^`\n]{1,200})`/g;
  function urlHost(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch (e) { return "링크"; } }
  function richTx(s, n) {
    s = noT(String(s || "")); n = n || 1e9;
    var out = "", used = 0, last = 0, cut = false, m;
    var put = function (x, wrap) { if (cut) return; if (used + x.length > n) { x = x.slice(0, Math.max(0, n - used)); cut = true; wrap = null; } used += x.length; out += wrap ? wrap(esc(x)) : esc(x); };
    RICH_RE.lastIndex = 0;
    while (!cut && (m = RICH_RE.exec(s))) {
      put(s.slice(last, m.index));
      if (m[4] != null) put(m[4], function (h) { return "<code>" + h + "</code>"; });
      else { var u = m[2] || m[3]; put(m[1] || urlHost(u), function (h) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + h + "</a>"; }); }
      last = RICH_RE.lastIndex;
    }
    put(s.slice(last));
    return out + (cut ? "…" : "");
  }
  /* 보이는 글만(링크 이름) — 대화 맥락 · 비교용 */
  function plainTx(s) { return noT(String(s || "")).replace(/\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]+)\)/g, "$1 ($2)").replace(/`([^`\n]{1,200})`/g, "$1"); }
  /* 프로젝트 목표 — 볼트 프로젝트 목록의 결과물 › 작업실 문서의 결과물 · 개요 */
  function projGoal(t) {
    if (!t.proj) return null;
    var sp = projMain().filter(function (p) { return p.name === t.proj; })[0], pp = S.pw && S.pw.proj && S.pw.proj[t.proj];
    return { name: t.proj, goal: (sp && sp.deliverable) || (pp && (pp.deliverable || pp.about)) || "", parent: (sp && sp.parent) || "" };
  }
  /* 작업실 그 태스크 — 홈 프로젝트 탭 안 「🛠 작업실」(home-pwdock.js, 2026-12-24 합침). 따로 열던 ../pw/#t/ 는 작업실이 이 주소로 넘긴다 */
  function pwHref(t) { var x = pwOf(t); return "#work/pw/t/" + encodeURIComponent((x && x.name) || t.title); }   /* 작업실이 아는 이름 그대로(띄어쓰기 · 글자 조합이 달라도 그 방으로) */
  /* 체크 칸 — 누를 곳은 폰에서 44px(css), 글은 칸 옆 원문 그대로 */
  function ckBtn(t, c) {
    var w = S.db && !S.readOnly && c.box != null;
    return '<button type="button" class="tb-ck' + (c.done ? " on" : "") + '" role="checkbox" aria-checked="' + c.done + '" data-act="tkcrit" data-k="' + esc(t.key) + '" data-b="' + (c.box == null ? "" : c.box) + '" aria-label="' + esc(c.t) + '"' +
      (c.sv === "saving" ? ' aria-busy="true"' : "") + (w ? "" : " disabled") + ' title="' + esc(w ? (c.done ? "누르면 체크 해제" : "누르면 체크") : c.box == null ? "칸 번호가 없어 여기서 못 바꿔요 — 작업실에서" : "보기 전용") + '"></button>';
  }
  function ckSt(c) { return c.sv === "saving" ? ' <span class="small muted">저장 중…</span>' : c.pend ? ' <span class="pill">반영 대기</span>' : ""; }
  /* 칸 번호 = 작업실 기준 목록에서 몇 번째(1부터) — 바로 할 일로 올린 칸도 같은 번호로 불러 어느 칸을 체크하는지 헷갈리지 않게 */
  function critNo(C, c) { var i = C.indexOf(c); return i < 0 ? "" : '<span class="tb-no num">' + (i + 1) + ".</span> "; }
  function critUl(t, cs, C) { return '<ul class="tb-cl">' + cs.map(function (c) { return '<li class="tb-ci' + (c.sub ? " sub" : "") + (c.done ? " done" : "") + '">' + ckBtn(t, c) + '<span class="tb-ct">' + (C ? critNo(C, c) : "") + richTx(c.t) + ckSt(c) + "</span></li>"; }).join("") + "</ul>"; }
  /* 기준을 다 채워도 저절로 끝내지 않는다 — 마무리 확인 뒤 「처리함」(노트와 대조해 맞춤) 또는 작업실 그 태스크에서 상태를 바꾸게 */
  function finLine(t) {
    var pre = '<span class="tb-fin">모든 기준을 체크했어요. 결과와 보류 사유를 확인했으면 「처리함」으로 노트 상태를 맞춰요.';
    if (roomOf(t)) return pre + " 직접 바꾸려면 작업실 화면 「진행」에서. " + stBox(t) + "</span>";   /* 바로 옆 톡방 단추와 같은 곳이라 링크는 한 번만 */
    return pre + ' <a href="' + esc(pwHref(t)) + '">작업실에서 직접 바꾸기 →</a> ' + stBox(t) + "</span>";
  }
  function tbRow(k, v, cls) { return '<div class="tb-r' + (cls ? " " + cls : "") + '"><b class="tb-k small">' + k + '</b><div class="tb-v small">' + v + "</div></div>"; }
  /* 한눈에 — 폰에서 펼치자마자 위에서부터: 프로젝트 목표 → 이 일의 목적 → ▶ 바로 할 일 → 진척(상태 · 기준 n/N · 최근 진행) → 남은 기준(체크) · 끝낸 칸(접힘) → 열 곳
     (2026-12-18 동욱 「프로젝트 목표 → 이 일의 목적 → 바로 할 일 · 진척이 폰에서 즉시」). 링크는 이름만, 같은 일은 한 줄만 */
  function muted(tx) { return '<span class="muted">' + tx + "</span>"; }
  function taskGoals(t) {
    var pg = projGoal(t), pu = purposeOf(t), wait = !pwOf(t) && (S.pwBusy || !S.pwAt) && !S.pwErr;
    var goals = "";
    if (pg) goals += tbRow("프로젝트 목표", "<b>「" + esc(pg.name) + "」</b> " + (pg.goal ? richTx(pg.goal) : muted("목표(결과물)가 아직 안 적혔어요")), "tb-goal");
    goals += tbRow("이 일의 목표", pu ? richTx(pu) : muted(wait ? "작업실 기록을 읽는 중…" : S.pwErr ? esc(S.pwErr) : "설명이 아직 없어요 — 태스크 노트에 「## 왜」를 쓰면 여기 보여요"), "tb-why");
    return '<div class="tb-goals tb-goals-top">' + goals + "</div>";   /* 프로젝트 목표 · 이 일의 목적 — 접지 않고 맨 위에서 전체 글로 */
  }
  function taskBrief(t, ta, o) {
    var x = pwOf(t), w = twLive(t), st = stLive(t), C = critLive(t), cc = critCount(t), nx = st !== "done" ? nextOf(t) : null;
    var wait = !x && (S.pwBusy || !S.pwAt) && !S.pwErr;
    var h = '<div class="tk-brief" role="group" aria-label="' + esc(t.title) + ' 한눈에">';
    var nxC = nx && !nx.all && nx.tx ? critMatch(nx.tx, C) : null, msg = S.hcMsg[t.key] ? '<span class="tb-err small" role="status">' + esc(S.hcMsg[t.key]) + "</span>" : "";
    /* 바로 할 일이 남은 완료 기준 한 칸이면 여기서 바로 체크 — 그 칸은 아래 남은 목록에서 뺀다.
       체크 칸 옆 글은 그 기준 원문 전체 + 번호(무엇을 체크하는지 가리지 않게). 내용이 다르면 체크 칸 없이 글만 — 기준은 아래 「남은 기준」에서 */
    var nxRow = "";
    if (nx && nx.all) nxRow = finLine(t);
    else if (nx && nxC) nxRow = '<div class="tb-ci tb-nx">' + ckBtn(t, nxC) + '<span class="tb-ct">' + critNo(C, nxC) + richTx(nxC.t) + " " + muted("(" + esc(nx.src) + ")") + ckSt(nxC) + "</span></div>";
    else if (nx) nxRow = richTx(nx.tx, 260) + " " + muted("(" + esc(nx.src) + ")");
    h += taskGoals(t);
    h += dcTaskTop(t, nxRow);   /* 맨 위 세 칸 — AI가 한 일 · 지금 내가 할 일(예전 「바로 할 일」 줄 그대로) · 정할 것(home-decide.js) */
    /* 진척 — 상태 · 기준 수 · 막대 · 남은 수 한 줄, 그 아래 최근 진행 한 줄(앱 반영 대기 › 작업실 로그). 로그 종류가 상태와 같은 말이면 되풀이하지 않는다 */
    var prog = '<b class="tb-st">' + esc(ST_KO[st]) + "</b>" + (w && w.st ? ' <span class="pill">' + esc((w.from[w.from.length - 1] || "앱") + "에서 바꿈 · 볼트 반영 대기") + "</span>" : "");
    if (cc.N) prog += ' · 완료 기준 <span class="num">' + cc.n + "/" + cc.N + '</span> <span class="meter tb-m" role="img" aria-label="완료 기준 ' + cc.N + "개 중 " + cc.n + '개"><i style="width:' + Math.round(cc.n / cc.N * 100) + '%"></i></span>' +
      (cc.left > 0 ? ' <b class="tb-left">남은 ' + cc.left + "개</b>" : "") + (cc.pend ? ' <span class="pill">앱에서 체크 · 볼트 반영 대기</span>' : "");
    else if (st !== "done") prog += " · " + muted(wait ? "작업실 기록을 읽는 중…" : S.pwErr ? esc(S.pwErr) : "완료 기준 없음 — 태스크 노트 「완료 기준」에 체크 칸을 쓰면 여기서 체크해요");
    if (!(st !== "done" && ((nx && nx.all) || (cc.N && cc.left <= 0)))) prog += stBox(t);   /* 🔄 처리함 · 보낸 결과 · 늦은 반영 대기 — 마무리 줄(finLine)이 보이면 거기에 한 번만 */
    var lg = w && w.log.length ? w.log[w.log.length - 1] : null, pl = pwLast(t), kind = pl && pl.kind && pl.kind !== ST_KO[st] && pl.kind !== "진행" ? pl.kind : "";
    var last = lg ? muted(esc(String(lg.at).slice(5, 10).replace("-", "/"))) + " " + richTx(lg.tx, 140) + (w && w.st ? "" : " " + muted("(반영 대기)"))
      : pl && pl.tx ? (pl.d ? muted(esc(md(pl.d))) + " " : "") + (kind ? "<b>" + esc(kind) + "</b> " : "") + richTx(pl.tx, 140) : "";
    var cwl = cwProg(t, ta);
    h += tbRow("진척", prog + (last ? '<span class="tb-rest tb-last">' + last + "</span>" : "") + (cwl ? '<span class="tb-rest">' + cwl + "</span>" : "") + (cc.N ? "" : msg), "tb-prog") + (o && o.chat ? taskChatBtn(t) : "");
    var lh = typeof learnTaskHtml === "function" ? learnTaskHtml(t) : ""; if (lh) h += foldHtml("tkl:" + t.key, "자세히 보기 — 이 일에서 배운 노트 · 낱말", lh, { flat: true, cls: "tb-goals" });   /* 📒 이 일 학습 — 업무 판의 같은 태스크에 붙은 학습 노트 · 낱말(home-ops-learn-view.js · 없으면 안 그림) */
    if (cc.N) {
      /* 남은 칸은 원문 그대로 전부(바로 할 일에 올린 칸만 빼고) · 끝낸 칸은 접어 두되 펼쳐서 해제할 수 있게 */
      var rest = C.filter(function (c) { return !c.done && c !== nxC; }), dn = C.filter(function (c) { return c.done; }), fin = cc.left <= 0 && st !== "done";
      var body = (!C.length ? '<span class="tb-rest muted">' + (wait ? "작업실 기록을 읽는 중 — 읽으면 칸마다 체크할 수 있어요" : S.pwErr ? esc(S.pwErr) + " — 수는 밤 점검 기준" : "칸 목록이 작업실 기록에 아직 없어요 — 수는 밤 점검 기준. ") + (wait || S.pwErr ? "" : '<a href="' + esc(pwHref(t)) + '">작업실에서 보기 →</a>') + "</span>" : "") +
        (rest.length ? critUl(t, rest, C) : C.length && !fin && nxC ? muted("위 「지금 내가 할 일」 한 칸만 남았어요") : "") +
        (fin && !(nx && nx.all) ? finLine(t) : "") +
        (dn.length ? foldHtml("tkc:" + t.key, "✓ 끝낸 칸 " + dn.length + "개", critUl(t, dn, C), { flat: true, cls: "tb-dn" }) : "") + msg;
      if (body) h += tbRow("남은 기준", body, "tb-crit");
    }
    if (ta && st !== "done") h += '<p class="small muted tb-go">열 곳: ' + esc(goWhy(t, ta)) + "</p>";
    if (st !== "done") h += TIDY.box(t.key);   /* 🗑 지우기 · 합치기 (task-tidy.js) */
    return h + "</div>";
  }


  /* ---------- 이 일 AI와 대화 (2026-12-18 동욱 「업무를 열면 … 이 일 AI와 대화로 … 실제 대화창 · 프로젝트 · 태스크 · 남은 기준 · 다음 행동 맥락 자동 연결 · 바로 질문」) ----------
     단추는 대화창(공통 #sheet)을 그 일의 대화로 연다 — 답할 AI(Claude 등)는 대화창 위 고르기(BRAINY_ENGINE)를 그대로 쓴다. 열기만 하고 보내지 않는다.
     맥락은 보낼 때마다 이 화면과 같은 자료(taskChatCtx)로 새로 만든다 — 대화 사이에 체크 · 다음 걸음이 바뀌어도 지금 값. 다른 대화 · 쓰던 글은 brainy-home.html 쪽이 지킨다 */
  function taskByKey(k) {
    k = tkey(k); if (!k) return null; var A = tasksAll(), n = nfKey(k);
    return A.filter(function (x) { return x.key === k; })[0] || A.filter(function (x) { return nfKey(x.key) === n; })[0] || null;   /* 글자 조합(NFC · NFD)만 다른 이름도 같은 일 */
  }
  function taskChatBtn(t, pl) {
    var room = roomOf(t);   /* 방이 있으면 방으로(home-pwdock.js) — 아래 홈 대화창은 방이 없는 일만 */
    if (room) return '<div class="tk-chat">' + ttApps(t, "primary") + "</div>" + ttBox(t.key, pl || "t", !pl);   /* 전체는 그 앱 화면을 새 탭으로, 대화는 이 자리에서(home-talk.js · 2026-12-28 동욱) */
    var on = !!(S.chat && S.chat.task && tkey(S.chat.task) === t.key);
    return '<div class="tk-chat"><button type="button" class="btn tk-chatb" data-act="taskchat" data-k="' + esc(t.key) + '" aria-haspopup="dialog" aria-label="' + esc(t.title) + ' — 이 일 AI와 대화">💬 이 일 AI와 대화' + (on ? ' <span class="small">· 이어서</span>' : "") + "</button>" + ttApps(t, "quiet") + "</div>";   /* 방이 없어도 이어진 앱이 있으면 새 탭 단추 — 없으면 아무것도 안 나온다 */
  }
  /* 맥락 한 덩이 — 대화창 chatRules() 가 「지금 같이 보는 일」로 붙인다. 화면에 보이는 것과 같은 값(목표 · 목적 · 바로 할 일 · 진척 · 남은 기준 · 열 곳) */
  function taskChatCtx(k) {
    var t = taskByKey(k); if (!t) return "";
    var st = stLive(t), C = critLive(t), cc = critCount(t), nx = st !== "done" ? nextOf(t) : null, pg = projGoal(t), pu = purposeOf(t), pl = pwLast(t), w = twLive(t), L = [];
    L.push("## 지금 같이 보는 일 — 동욱이 홈 업무 카드에서 「이 일 AI와 대화」로 열었다. 아래는 앱 화면과 같은 값이고, 질문은 특별히 다른 말이 없으면 이 일에 대한 것이다.");
    L.push("- 일: " + t.title + " (상태 " + ST_KO[st] + (t.due ? " · 기한 " + t.due : "") + (prioOf(t) ? " · 중요도 " + prioOf(t) + " " + PRIO[prioOf(t)] : "") + (t.est ? " · 예상 " + t.est : "") + (t.worker ? " · 담당 " + t.worker : "") + ")");
    L.push("- 프로젝트: " + (pg ? pg.name + (pg.parent ? " (" + pg.parent + " 아래)" : "") + " — 목표: " + (pg.goal ? plainTx(pg.goal) : "(안 적힘)") : t.solo ? "단독 태스크 (프로젝트 없이 따로 관리하는 일)" : t.group));
    L.push("- 이 일의 목적: " + (pu ? plainTx(pu) : "(태스크 노트에 「왜」가 없음)"));
    L.push("- 바로 할 일: " + (nx ? (nx.all ? "완료 기준을 모두 체크함 — 결과 확인 뒤 작업실에서 상태를 바꿀 차례" : plainTx(nx.tx) + " (" + nx.src + ")") : st === "done" ? "(끝난 일)" : "(정해진 다음 걸음 없음)"));
    L.push("- 진척: 완료 기준 " + (cc.N ? cc.n + "/" + cc.N + (cc.pend ? " (앱에서 체크 · 볼트 반영 대기 포함)" : "") : "없음"));
    var open = C.filter(function (c) { return !c.done; }), done = C.filter(function (c) { return c.done; });
    if (open.length) L.push("- 남은 완료 기준:\n" + open.map(function (c) { return "  - [ ] " + plainTx(c.t); }).join("\n"));
    if (done.length) L.push("- 끝낸 완료 기준:\n" + done.slice(0, 20).map(function (c) { return "  - [x] " + plainTx(c.t); }).join("\n") + (done.length > 20 ? "\n  - … 외 " + (done.length - 20) + "개" : ""));
    var lg = w && w.log.length ? w.log[w.log.length - 1] : null;
    if (lg) L.push("- 최근 진행(앱에서, 볼트 반영 대기): " + plainTx(lg.tx));
    else if (pl && pl.tx) L.push("- 최근 진행(작업실 로그 " + (pl.d || "") + "): " + plainTx(pl.tx));
    if (st !== "done") L.push("- 일하는 곳: " + goWhy(t, taskApp(t)) + " · 작업실 " + pwHref(t));
    L.push("- 지킬 것: 완료 기준 체크 · 상태 바꾸기 · 볼트 쓰기는 동욱이 분명히 시킬 때만 한다. 답은 바로 할 일부터, 쉬운 말로.");
    return L.join("\n");
  }
  /* 대화창이 빈 채로 열렸을 때 보여 줄 「연결된 맥락」 — 무엇을 보고 답하는지 확인하고 바로 물을 수 있게(보내기는 동욱) */
  function taskChatHello(k) {
    var t = taskByKey(k); if (!t) return "";
    var st = stLive(t), cc = critCount(t), nx = st !== "done" ? nextOf(t) : null, pg = projGoal(t), pu = purposeOf(t);
    var row = function (a, b) { return "<dt>" + a + "</dt><dd>" + b + "</dd>"; };
    return '<div class="tkc-ctx" role="note" aria-label="이 대화에 연결된 맥락"><p class="small muted">이 대화에 연결된 맥락 — 보낼 때마다 지금 값으로 같이 가요</p><dl>' +
      (pg ? row("프로젝트 목표", "「" + esc(pg.name) + "」 " + (pg.goal ? esc(clip(plainTx(pg.goal), 90)) : muted("안 적힘"))) : "") +
      row("이 일", esc(t.title) + " " + muted("· " + esc(ST_KO[st]))) +
      row("목적", pu ? esc(clip(plainTx(pu), 110)) : muted("노트에 「왜」 없음")) +
      (nx ? row("바로 할 일", nx.all ? "기준 다 채움 — 마무리 확인" : esc(clip(plainTx(nx.tx), 110))) : "") +
      row("진척", cc.N ? "완료 기준 " + cc.n + "/" + cc.N + (cc.left > 0 ? " · 남은 " + cc.left + "개" : "") : muted("완료 기준 없음")) +
      "</dl></div>";
  }

  /* ---------- 콘텐츠 관제 — 태스크에 맞는 채널 · 편 (cw.data/main 한 문서, 관제로 가는 일을 화면에 펼칠 때만 · 10분에 한 번까지) ----------
     편: 태스크 제목에 관제 편 제목이 그대로 있으면(6자 넘게) 그 편 #w/<채널>/<편>. 채널: 제목 · 프로젝트 이름에 채널 이름(또는 별칭)이 하나만 있으면 #b/<채널>.
     둘 다 아니면 — 직접 정한 관제는 첫 화면, 자동 추측(낱말 규칙)이면 작업실 그 태스크로(엉뚱한 채널로 보내지 않게). 관제 문서를 못 읽었거나 비었으면 예전처럼 관제 첫 화면.
     관제의 편 진행은 「진행」 칸에 보여 주기만 한다 — 태스크 상태 · 완료 기준은 바꾸지 않는다(편이 끝나도 태스크 완료가 아니다) */
  S.cw = null; S.cwAt = 0; S.cwBusy = false; S.cwErr = ""; S.cwSince = 0;
  function cwLoad(force) {
    if (S.cwBusy || !(window.BRAINY && window.BRAINY.fetch) || !S.db) return;
    if (!force && S.cwAt && Date.now() - S.cwAt < 600000) return;
    S.cwBusy = true; S.cwSince = Date.now();
    window.BRAINY.fetch("cw.data/main").then(function (d) {
      var bs = (d && Array.isArray(d.brands)) ? d.brands : null;
      S.cw = bs ? bs.map(function (b) { return { id: String(b.id || ""), name: String(b.name || ""), alias: String(b.alias || ""),
        works: (b.works || []).map(function (w) { return { key: String(w.key || ""), title: String(w.title || ""), next: String(w.next || ""), finished: !!w.finished,
          /* 관문 상태 — 조직도(org-flow.js)가 채널별 검수 단계 줄에 쓴다. 관제가 정한 값만(new · gates[].s) · blocked 게시가 막힌 곳 수(관제 blockedOf 와 같은 셈) */
          new: !!w.new, paused: !!w.paused, blocked: (Array.isArray(w.matrix) ? w.matrix : []).filter(function (r) { return r && !r.url && /막힘/.test(String(r.result || "")); }).length, gates: (Array.isArray(w.gates) ? w.gates : []).map(function (g) { return { n: +(g && g.n) || 0, s: String((g && g.s) || "") }; }) }; }),
        scripts: ((b.plan && b.plan.scripts) || []).length, inactive: HFIRST.slim(b).inactive, scr: HFIRST.slim(b).scripts }; }).filter(function (b) { return b.id; }) : null;
      S.cwErr = "";
    }, function () { S.cwErr = "관제 채널을 못 읽었어요 (연결)"; }).then(function () { S.cwBusy = false; S.cwAt = Date.now(); softRender(); });
  }
  function cwCore(s) { return String(s || "").normalize("NFC").replace(/(제작안|숏폼 대본|대본|초안)$/, "").replace(/[\s,.·!?「」"'…—\-]+/g, ""); }
  /* undefined = 아직 모름(안 읽음 · 문서 없음) · null = 읽었는데 맞는 채널 · 편 없음 · {b, w?} = 맞음 */
  var cwMemo = { src: null, by: {} };
  function cwMatch(t) {
    if (!S.cw || !S.cw.length) return undefined;
    if (cwMemo.src !== S.cw) cwMemo = { src: S.cw, by: {} };
    if (t.key in cwMemo.by) return cwMemo.by[t.key];
    var ct = cwCore(t.title), hits = [];
    S.cw.forEach(function (b) { b.works.forEach(function (w) { var c = cwCore(w.title); if (c.length >= 6 && ct.indexOf(c) >= 0) hits.push({ b: b, w: w }); }); });
    var r = null;
    if (hits.length === 1) r = hits[0];
    else if (hits.length > 1 && hits.every(function (x) { return x.b === hits[0].b; })) r = { b: hits[0].b, w: null };   /* 한 채널의 편 여럿 — 편은 못 정하고 채널만 */
    else if (!hits.length) {
      var hay = String(t.title + " " + (t.proj || t.raw || "")).normalize("NFC").replace(/\s+/g, "");
      var bs = S.cw.filter(function (b) { return [b.name, b.alias].some(function (n) { n = String(n || "").normalize("NFC").replace(/\s+/g, ""); return n.length >= 2 && hay.indexOf(n) >= 0; }); });
      if (bs.length === 1) r = { b: bs[0], w: null };
    }
    cwMemo.by[t.key] = r;
    return r;
  }
  /* 관제로 갈 수 있는 일 — 직접 정한 관제, 또는 정한 앱 없이 낱말 규칙이 관제(광고 실습 과로 이어진 일은 아님) */
  function cwCand(t) { var k = ((S.prio && S.prio.app) || {})[t.key]; return k ? k === "cw" : !pwAd(t) && appGuess(t) === "cw"; }
  function cwProg(t, ta) {
    if (!ta || !ta.app || ta.app.key !== "cw") return "";
    var m = cwMatch(t);
    if (!m) return "";
    if (m.w) return "관제 편 「" + esc(clip(m.w.title, 40)) + "」 — " + esc(m.w.finished ? "끝난 편" : clip(m.w.next || "진행 중", 80));
    return "";   /* 채널만 맞으면 「열 곳」 줄에 한 번만 — 진행 칸에 되풀이하지 않는다 */
  }
  /* 열 곳의 근거 한 줄 — 오연결이 없게 왜 그 자리인지 밝힌다 */
  function goWhy(t, ta) {
    var a = ta.app;
    if (appWait(t)) return "열 곳을 확인하는 중이에요 — 작업실 · 관제 기록을 읽고 나면 정확한 자리로 열려요";
    if (!a) return "프로젝트 작업실 그 태스크";
    if (!ta.auto) return a.name + " — 직접 정한 앱" + (a.key === "cw" && cwMatch(t) ? " · " + cwWhere(cwMatch(t)) : "");
    if (ta.shoot) return "촬영실 — 태스크 노트 「실행 위치」가 가리키는 작품 편집 단계" + (ta.local ? " · 이 맥에서는 노트 「재료」의 로컬 주소로 열어요" : "");
    if (ta.ad) return "광고 실습 " + pwAd(t) + " 과 — 작업실이 이 태스크와 이어 둔 과";
    if (ta.cwMiss) return "프로젝트 작업실 그 태스크 — 콘텐츠 관제에서 이 일의 채널 · 편을 못 찾았어요(관제에서 하려면 ⚙에서 정해요)";
    if (a.key === "pw") return "프로젝트 작업실 그 태스크";
    if (a.key === "course") return "강의 실습 — 같은 이름의 태스크를 찾아 그 칸을 열어요(없으면 「지금」)";
    if (a.key === "cw") { var m = cwMatch(t); return m ? "콘텐츠 관제 " + cwWhere(m) : S.cwBusy ? "콘텐츠 관제 — 맞는 채널을 찾는 중…" : "콘텐츠 관제 첫 화면 — 제목 낱말로 고른 앱"; }
    return a.name + " 첫 화면 — 제목 낱말로 고른 앱이라 그 안의 자리는 앱에서 골라요";
  }
  function cwWhere(m) { return m.w ? "편 「" + clip(m.w.title, 30) + "」 — 태스크 제목에 편 제목이 있어요" : "「" + m.b.name + "」 채널 — 편은 정해지지 않았어요. 편 " + m.b.works.length + "개" + (m.b.works.length ? "(끝 " + m.b.works.filter(function (w) { return w.finished; }).length + ")" : "") + (m.b.scripts ? " · 대본 후보 " + m.b.scripts + "개" : "") + " 중 편 목록에서 골라요"; }

  /* ---------- 다른 앱에서 돌아오면 — 화면에 태스크 한눈에가 있을 때만 작업실 기록을, 관제로 가는 줄이 보일 때만 관제 채널을 다시 읽는다.
     taskwork 반영 대기는 홈이 늘 받아 이미 보인다. ---------- */
  function syncBack() {
    if (document.visibilityState && document.visibilityState !== "visible") return;
    if (S.pwAt && Date.now() - S.pwAt > 15000 && document.querySelector("#app .tk.tk-c, #app .tk-brief")) pwLoad(true);   /* 닫힌 줄 머리도 기준 수 · 상태를 보인다 */
    if (S.cwAt && Date.now() - S.cwAt > 60000 && document.querySelector('#app .tk.open .tk-go a[href^="../cw/"], #app .tk:not(.tk-c) .tk-go a[href^="../cw/"], #app .stepnow a[href^="../cw/"]')) cwLoad(true);
  }
  document.addEventListener("visibilitychange", syncBack);
  window.addEventListener("pageshow", function (e) { if (e.persisted) syncBack(); });

  /* ---------- 열 앱 ---------- */
  function appsAll() { return (window.BRAINY_APP && window.BRAINY_APP.apps) || []; }
  function appByKey(k) { return appsAll().filter(function (a) { return a.key === k; })[0] || null; }
  function appGuess(t) {
    var tx = t.title + " " + (t.next || ""), hit = appsAll().filter(function (a) { return a.name && a.key !== "pw" && tx.indexOf(a.name) >= 0; })[0];
    if (hit) return hit.key;
    for (var i = 0; i < APP_RULES.length; i++) if (APP_RULES[i][0].test(tx) && appByKey(APP_RULES[i][1])) return APP_RULES[i][1];
    return "pw";
  }
  /* 촬영실 작품 편집 단계 — 태스크 노트 「## 실행 위치」 절 첫 줄이 「- [촬영실 편집](https://<기기>.<tailnet>.ts.net/shoot.html#p=<작품id>&s=send)」이고
     그 절 안의 유일한 링크일 때만(2026-12-18). https · ts.net · 포트 없음 · 경로 /shoot.html · 조각 p=<영소문자숫자>&s=send 만 — query · user · 키 · 다른 주소 · 로컬 주소는 모두 거절하고 기존 동작으로 둔다.
     노트(S.proj 의 해당 태스크 body)가 늦게 와도 부를 때마다 읽으므로 바로 반영된다(없으면 null). */
  var SHOOT_URL = /^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.ts\.net\/shoot\.html#p=[a-z0-9]{1,64}&s=send$/;
  function shootParse(body) {
    var L = String(body || "").replace(/\r\n?/g, "\n").split("\n"), at = -1, i;
    for (i = 0; i < L.length; i++) if (/^##[ \t]+실행 위치[ \t]*$/.test(L[i])) { if (at >= 0) return null; at = i; }   /* 절이 둘이면 어느 쪽인지 모른다 */
    if (at < 0) return null;
    var end = L.length;
    for (i = at + 1; i < L.length; i++) if (/^#{1,2}[ \t]/.test(L[i])) { end = i; break; }
    var sec = L.slice(at + 1, end), first = -1;
    for (i = 0; i < sec.length; i++) if (sec[i].trim()) { first = i; break; }
    if (first < 0) return null;
    var m = sec[first].match(/^- \[촬영실 편집\]\((https:\/\/[^\s()<>]+)\)[ \t]*$/);
    if (!m || !SHOOT_URL.test(m[1])) return null;
    var rest = sec.slice(0, first).concat(sec.slice(first + 1)).join("\n");
    if (/https?:|\]\(|<[a-z]+:|www\./i.test(rest)) return null;   /* 같은 절에 다른 링크가 있으면 유일하지 않다 */
    return m[1];
  }
  /* 이 맥 전용 로컬 주소 — 맥 자체는 Tailscale DNS 를 못 쓰므로, 같은 노트 「## 재료」 절에
     「- [맥에서 촬영실 열기](http://127.0.0.1:4610/shoot.html#p=<같은 작품id>&s=send)」 줄이 정확히 하나일 때만 맥 데스크톱에서 그 주소를 쓴다(2026-12-18).
     http · 127.0.0.1 · 포트 4610 · 같은 작품id 만 — 다른 호스트 · 포트 · query · 다른 id · 줄 둘은 모두 거절하고 폰 주소를 그대로 둔다. 접속을 시험하는 요청은 하지 않는다. */
  var SHOOT_LOCAL = /^http:\/\/127\.0\.0\.1:4610\/shoot\.html#p=([a-z0-9]{1,64})&s=send$/;
  function shootLocal(body, url) {
    var id = String(url || "").match(/#p=([a-z0-9]{1,64})&s=send$/);
    if (!id) return null;
    var L = String(body || "").replace(/\r\n?/g, "\n").split("\n"), at = -1, i;
    for (i = 0; i < L.length; i++) if (/^##[ \t]+재료[ \t]*$/.test(L[i])) { if (at >= 0) return null; at = i; }
    if (at < 0) return null;
    var end = L.length;
    for (i = at + 1; i < L.length; i++) if (/^#{1,2}[ \t]/.test(L[i])) { end = i; break; }
    var hits = [];
    for (i = at + 1; i < end; i++) if (/\[맥에서 촬영실 열기\]|127\.0\.0\.1|localhost/i.test(L[i])) hits.push(L[i]);
    if (hits.length !== 1) return null;   /* 없거나 둘이면 어느 쪽인지 모른다 */
    var m = hits[0].match(/^- \[맥에서 촬영실 열기\]\((http:\/\/[^\s()<>]+)\)[ \t]*$/);
    if (!m) return null;
    var q = m[1].match(SHOOT_LOCAL);
    return q && q[1] === id[1] ? m[1] : null;
  }
  /* 맥 데스크톱인가 — navigator · window 가 없어도(단위시험) 던지지 않고 「아니다」. 아이폰 · 아이패드(맥처럼 보이는 터치) · 안드로이드 · 터치 · 700px 이하 화면은 제외 */
  function macDesktop() {
    try {
      if (typeof navigator === "undefined" || !navigator) return false;
      var ua = String(navigator.userAgent || ""), pf = String(navigator.platform || "");
      if (!/Mac/i.test(pf + " " + ua) || /iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return false;
      if (navigator.maxTouchPoints > 0) return false;
      if (typeof window !== "undefined" && window) {
        if (typeof window.innerWidth === "number" && window.innerWidth <= 700) return false;
        if (typeof window.matchMedia === "function") { var mq = window.matchMedia("(pointer: coarse)"); if (mq && mq.matches) return false; }
      }
      return true;
    } catch (e) { return false; }
  }
  function shootOf(t) {
    if (typeof findTask !== "function") return null;
    var hit = null; try { hit = findTask(t.title); } catch (e) { return null; }
    if (!hit || !hit.task) return null;
    if (t.proj && hit.proj && hit.proj.name && String(t.proj) !== String(hit.proj.name)) return null;   /* 프로젝트가 다르면 같은 이름의 다른 태스크 — 잘못 연결하지 않는다 */
    var sh = shootParse(hit.task.body);
    if (!sh) return null;
    return (macDesktop() && shootLocal(hit.task.body, sh)) || sh;
  }
  function taskApp(t) {
    var k = ((S.prio && S.prio.app) || {})[t.key], a = k && appByKey(k);
    if (a) return { app: a, auto: false };   /* 직접 정한 앱이 먼저 */
    var sh = shootOf(t);
    if (sh) return { app: { key: "shoot", name: "촬영실", url: sh }, auto: true, shoot: true, local: sh.indexOf("http://127.0.0.1:") === 0 };   /* 노트가 가리키는 작품 편집 단계 — 수동 지정 다음, 광고 · 낱말 규칙보다 먼저 */
    if (pwAd(t) && appByKey("ad")) return { app: appByKey("ad"), auto: true, ad: true };   /* 작업실이 광고 실습 과와 이어 둔 태스크 */
    var g = appGuess(t);
    /* 낱말 규칙이 관제인데 관제를 읽어 보니 맞는 채널 · 편이 없으면 엉뚱한 채널 대신 작업실 그 태스크로 */
    if (g === "cw" && cwMatch(t) === null && appByKey("pw")) return { app: appByKey("pw"), auto: true, cwMiss: true };
    return { app: appByKey(g) || appByKey("pw"), auto: true };
  }
  /* 그 앱의 그 자리 — 작업실은 그 태스크, 광고 실습은 작업실이 맞춰 둔 과(task.ad → #book/<과>),
     강의 실습은 #task/<태스크 이름> — 강의 실습이 자기 자료에서 이름이 똑같은 태스크를 찾아 그 강의 · 그 칸을 연다(못 찾으면 「지금」 + 알림, 2026-12-18) */
  function appHref(a, t) {
    if (appWait(t)) return pwHref(t);   /* 아직 읽는 중이면 추정 자리 대신 어느 태스크든 있는 작업실 그 태스크(다른 파일이 이 함수만 써도 잘못 가지 않게) */
    if (a && a.key === "cw") { var m = cwMatch(t); if (m) return a.url + (m.w ? "#w/" + encodeURIComponent(m.b.id) + "/" + encodeURIComponent(m.w.key) : "#b/" + encodeURIComponent(m.b.id)); }   /* 관제는 맞는 편 › 그 채널의 편 목록(#b — 편을 고를 수 있는 자리, cw.html route) */
    return !a || a.key === "pw" ? pwHref(t) : a.key === "ad" && pwAd(t) ? a.url + "#book/" + encodeURIComponent(pwAd(t)) : a.key === "course" ? a.url + "#task/" + encodeURIComponent(t.title) : a.url;
  }
  function appLabel(a, t) { if (appWait(t)) return "작업실"; var m = a && a.key === "cw" && cwMatch(t); return a ? a.name + (a.key === "ad" && pwAd(t) ? " " + pwAd(t) : m ? " · " + (m.w ? "편" : m.b.name) : "") : "작업실"; }

  /* ---------- 열 곳을 아직 모르는 동안 (2026-12-18 「홈이 작업실 · 관제 자료를 읽는 동안 잘못된 추정 링크」)
     광고 실습 과(#book)는 작업실 문서, 관제 채널 · 편(#b · #w)은 관제 문서를 읽어야 정해진다. 읽는 중(최대 WAIT_MS)에는 추정한 앱으로 보내지 않고 「확인 중」으로 두며,
     읽기를 마치면(성공 · 실패 · 시간 초과) 바로 다시 그려 정확한 자리(못 찾으면 예전 대체 자리)로 연다. 직접 정한 앱은 그 앱이 작업실 · 광고 실습 · 관제일 때만 기다린다 — 연결이 없으면(오프라인 · 읽기 전용) 기다리지 않는다 */
  var WAIT_MS = 8000;
  function waitKick() { if (!S.waitT) S.waitT = setTimeout(function () { S.waitT = 0; softRender(); }, WAIT_MS + 100); }   /* 응답이 끝내 안 와도 시간이 되면 다시 그린다 */
  function loadPending(L) {
    if (S[L] || !(window.BRAINY && window.BRAINY.fetch && S.db)) return false;
    /* 관제 요청은 보이는 추천 카드와 펼친 태스크에서만 시작한다. 접힌 줄도 링크를 미리 그린다. */
    if (L === "pw" && !S.pwBusy && !S.pwAt) pwLoad();
    if (!S[L + "Busy"] || S[L + "Err"] || Date.now() - (S[L + "Since"] || 0) > WAIT_MS) return false;
    waitKick(); return true;
  }
  function appWait(t) {
    var d = ((S.prio && S.prio.app) || {})[t.key];
    if (!(d && appByKey(d)) && shootOf(t)) return false;   /* 정확한 자리를 이미 아니 작업실 · 관제를 기다리지 않는다 */
    if (d && appByKey(d)) return d === "ad" ? loadPending("pw") : d === "cw" ? loadPending("cw") : false;   /* 직접 정한 앱 */
    if (appByKey("ad") && loadPending("pw")) return true;   /* 작업실이 광고 실습 과와 이어 뒀는지 */
    return !!appByKey("cw") && cwCand(t) && loadPending("cw");
  }
  /* 새 탭 버튼은 실제 업무 도구만. 홈·공통 작업실로 되돌아가는 링크는 제외한다. */
  function specialistLink(href, name) {
    if (!href || !name) return "";
    var url; try { url = new URL(href, location.href); } catch (e) { return ""; }
    if (!(url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "127.0.0.1")) || url.username || url.password) return "";
    var local = function (a) { return a && a.url && new URL(a.url, location.href).pathname === url.pathname; };
    if (url.pathname === new URL("./", location.href).pathname || local(appByKey("home")) || local(appByKey("pw")) || /\/brainy-today\/(home|pw)\/$/.test(url.pathname)) return "";
    return '<a class="btn quiet specialist" target="_blank" rel="noopener noreferrer" href="' + esc(href) + '">' + esc(name) + ' 새 탭에서 열기 ↗</a>';
  }
  function specialistFor(r, t, unit) {
    if (t) {
      if (cwCand(t)) cwLoad();
      if (appWait(t)) return "";
      var ta = taskApp(t), a = ta.app;
      if (!ta.auto) return a && a.key !== "pw" ? specialistLink(appHref(a, t), appLabel(a, t)) : "";
      if (r.course && appByKey("course")) return specialistLink(appHref(appByKey("course"), t), "강의 실습");
      if (a && (ta.shoot || ta.ad || (a.key === "cw" && cwMatch(t)))) return specialistLink(appHref(a, t), appLabel(a, t));
      if (ta.cwMiss) return "";
    }
    var org = thOrgD(), team = !unit && org && TOPEN.team(org, TOPEN.ownTeam(org, r));
    var link = unit ? specialistLink(unit.app, unit.name) : team && team.app ? specialistLink(team.app, team.uLabel) : "";
    if (link || !t || !a || /^(pw|cw|course)$/.test(a.key)) return link;
    return specialistLink(appHref(a, t), appLabel(a, t));
  }
  function goBtn(ta, t, cls, tail) {
    if (roomGone(ta, t)) return '<button type="button" class="btn' + cls + '" data-act="taskchat" data-k="' + esc(t.key) + '" aria-haspopup="dialog">💬 이 일 AI와 대화</button>';   /* 작업실 목록에 없는 일 — 못 찾는 화면으로 보내지 않는다 */
    if (appWait(t)) return '<button type="button" class="btn' + cls + '" disabled aria-busy="true">열 곳 확인 중…</button>';
    return '<a class="btn' + cls + '" href="' + esc(appHref(ta.app, t)) + '">' + (roomDup(ta, t) ? "💬 톡방" : esc(appLabel(ta.app, t))) + tail + "</a>";
  }

  /* ---------- 지금 할 한 가지 (규칙은 next-one.js NX 한 곳) — 오늘 탭 「지금 한 걸음」이 오늘 계획 · 올린 아침 계획 다음에 쓴다.
     재료: tasksAll() · A~D(marks/prio) · 다음 한 걸음(밤 점검의 첫 빈 완료 기준 › 작업실 「다음 한 걸음」). 이어진 프로젝트 = 목록에 이름이 맞는 진행 프로젝트(t.proj)뿐.
     근거(A · B · 진행 프로젝트의 진행 · 기한 · 다음 걸음)가 없으면 null → 예전 순서(아침 제안 · 어젯밤 브리핑). A~D 를 서버에서 아직 못 읽었고 사본도 비었으면 고르지 않는다(C · D 가 잠깐 뜨지 않게) ---------- */
  /* 오늘 계획에서 체크한 줄의 태스크 — 오늘은 다시 추천하지 않는다(2026-12-18 검수 ①) */
  function planDoneMap() { return NX.planDoneKeys(S.morning, TODAY); }
  /* 광고 실습 과와 이어진 일인데 그 과가 아직 안 열렸으면(공통 기반 뒤) 선행 조건 — 광고 문서를 못 읽었으면 막지 않는다(null) */
  function adBlock(t) { var id = pwAd(t); return id && NX.adLocked(id, softRender) ? "lock" : ""; }
  /* 지금 할 한 가지에서 뺄 일 — 끝 · 보류(새 상태 기준) · C · D · 안 열린 광고 과 · 오늘 체크한 줄. 오늘 계획 · 올린 아침 계획 줄도 이것으로 거른다 */
  function nxSkip(t, pd) { var st = stLive(t), p = prioOf(t); return st === "done" || st === "hold" || st === "wait" || p === "C" || p === "D" || !!(pd || planDoneMap())[t.key] || !!adBlock(t); }
  /* 오늘 추천(home-day.js dayRecs)과 같은 dayWaitOf 로 업무판 「조건 대기」인 일을 지금 한 걸음 후보에서만 뺀다 — 대기만 건너뛰고 바로 다음 가능한 일을 권한다.
     home-day.js 가 없는 환경(분리 시험)이면 옛 동작. 이미 담은 오늘 계획 · 아침 제안 줄과 직접 지정 · 우선순위 · 저장값은 건드리지 않는다. 시험: tests/home/day-wait.cjs */
  function nxWait(t) {
    if (typeof dayWaitOf !== "function") return "";
    try { return dayWaitOf(t, S.ops, Date.now(), function (raw) { var p = projOf(raw); return p ? p.name : ""; }) || ""; } catch (e) { return ""; }
  }
  function nxHome() {
    if (!S.main) return null;
    if (!S.prioReady && !Object.keys((S.prio && S.prio.p) || {}).length) return null;
    pwLoad();
    var pd = planDoneMap(), base = tasksAll().filter(function (t) { return stLive(t) !== "done" && !nxWait(t); }).sort(tSort);
    /* 중요도는 표시 · 정렬과 같은 prioOf(직접 › 자동). 같은 A · B 칸 안에서는 직접 정한 일이 자동보다 먼저(NX 칸 안 순서는 그대로 유지) */
    var rs = NX.rank(base.map(function (t, i) { var st = stLive(t), p = prioOf(t), nn = nextOf(t); return { key: t.key, t: t, st: st, prio: p, due: t.due, next: (nn && nn.tx) || "", proj: t.proj, today: !!pd[t.key], block: st !== "hold" && p !== "C" && p !== "D" ? adBlock(t) : "", ord: i }; }), { today: TODAY });
    rs.forEach(function (x, i) { x.i = i; x.man = (x.tier === 3 || x.tier === 4) && !prioManual(x.it.t) ? 1 : 0; });
    var r = rs.sort(function (a, b) { return a.tier - b.tier || a.man - b.man || (a.tier === 3 || a.tier === 4 ? topTier(a.it.t) - topTier(b.it.t) : 0) || a.i - b.i; })[0] || null;
    if (!r || r.tier > 5) return null;
    r.strong = true;
    if (r.man) { r.label += " · 자동"; r.facts = prioAuto(r.it.t).why.filter(function (w) { return !/진행 중|기한/.test(w); }).concat(r.facts); }   /* 자동이면 근거(상위 사업 · 대표 한 걸음)도 */
    return r;
  }
  /* 오늘 계획 · 아침 제안 줄의 태스크 — 이름(T- 뗌)이 목록에 똑같이 있을 때만. 없으면 null(줄 글 그대로 보인다) */
  function taskByName(n) { var k = tkey(n); return k ? tasksAll().filter(function (t) { return t.key === k; })[0] || null : null; }
  function nxCard(s) {
    var r = s.nx, t = r.it.t, ta = (cwCand(r.it.t) && cwLoad(), taskApp(t)), p = projMain().filter(function (q) { return q.name === t.proj; })[0];
    var h = '<section class="card brief stepnow" aria-label="지금 한 걸음"><p class="small muted">☀️ 지금 한 걸음 · ' + esc(s.from) + '</p><p class="stept">' + esc(noT(t.title)) + "</p>";
    if (r.it.next) h += '<p class="small stepd"><b>▶ 다음</b> ' + esc(noT(r.it.next)) + "</p>";
    if (r.facts.length) h += '<p class="small muted">' + esc(r.facts.join(" · ")) + (p && p.deliverable ? " — " + esc(p.deliverable) : "") + "</p>";
    return h + '<div class="row">' + goBtn(ta, t, " primary", "에서 이어서 →") + roomSide(ta, t) + "</div></section>";
  }

  /* ---------- A~D · 앱 저장 ---------- */
  function prioWrite(key, mut, what) {
    if (!S.db || S.readOnly) return;
    if (!S.prioReady) { S.prioMsg = "아직 서버에서 정한 값을 못 읽어서 저장하지 않았어요 — 연결되면 다시 눌러 주세요"; render(); return; }
    var before = {}; PRIO_F.forEach(function (f) { before[f] = ((S.prio || {})[f] || {})[key]; });
    var next = JSON.parse(JSON.stringify(S.prio || {})); PRIO_F.concat(["at"]).forEach(function (f) { next[f] = next[f] || {}; });
    mut(next); next.at[key] = new Date().toISOString(); next.updatedAt = next.at[key];
    S.prio = next; S.prioMsg = ""; S.prioSaving[key] = what; delete S.prioBad[key];
    render();
    prioChain = prioChain.then(function () { return S.db.doc("marks/prio").set(next); }).then(function () {
      delete S.prioSaving[key]; S.prioBad = {}; S.prioDone[key] = Date.now(); softRender();   /* 문서 전체를 썼으니 되돌린 칸도 서버와 같아짐 */
      setTimeout(function () { if (S.prioDone[key] && Date.now() - S.prioDone[key] >= 1900) { delete S.prioDone[key]; softRender(); } }, 2000);
    }, function (e) {
      delete S.prioSaving[key]; S.prioBad[key] = before;
      prioApplyBad(S.prio);
      S.prioMsg = "「" + key + "」 " + what + "을(를) 저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결") + ") — 잠시 뒤 다시 눌러 주세요";
      render();
    });
  }
  /* 저장 실패한 칸은 서버에서 다시 읽힐 때까지 전 값으로 (shim 화면 사본에 실패한 값이 남아 있어도) */
  var PRIO_F = ["p", "app", "how", "sent", "hold"];   /* 중요도 · 열 앱 · 진행 방법(t3/app) · T3로 넘긴 시각 · 보류 유지 확인 시각 */
  function prioApplyBad(d) {
    PRIO_F.forEach(function (f) { d[f] = d[f] || {}; });
    Object.keys(S.prioBad).forEach(function (k) { var b = S.prioBad[k]; PRIO_F.forEach(function (f) { if (b[f]) d[f][k] = b[f]; else delete d[f][k]; }); });
    return d;
  }
  function setPrio(key, v) { prioWrite(key, function (n) { if (n.p[key] === v) delete n.p[key]; else n.p[key] = v; }, "중요도"); }
  function setApp(key, k) { prioWrite(key, function (n) { if (!k) delete n.app[key]; else n.app[key] = k; }, "열 앱"); }
  function setHow(key, v) { prioWrite(key, function (n) { if (v !== "t3" && v !== "app") delete n.how[key]; else n.how[key] = v; }, "진행 방법"); }
  /* 보류 유지 확인 — 표시만 저장(marks/prio hold{태스크: 시각}), 되돌리기는 지움. 태스크 상태는 안 바꾼다(재개는 작업실 그 태스크에서) */
  /* 값 { at: 확인한 시각, sig: 그때의 보류 사유 표시(holdSig) } — 보류가 풀렸다 새 사유로 다시 보류되면 sig 가 달라져 다시 「확인 필요」. 옛 값은 지우지 않고 무시만 */
  function setHoldKeep(key, on) {
    var t = tasksAll().filter(function (x) { return x.key === key; })[0];
    prioWrite(key, function (n) { if (on && t) n.hold[key] = { at: new Date().toISOString(), sig: holdSig(t) }; else delete n.hold[key]; }, "보류 유지 확인");
  }
  function holdKept(t) { var v = ((S.prio && S.prio.hold) || {})[t.key]; return v && typeof v === "object" && v.at && v.sig === holdSig(t) ? String(v.at) : ""; }

  /* ---------- 그림 조각 ---------- */
  function ringHtml(pct, big, small, label) {
    return '<span class="mring" style="--p:' + Math.max(0, Math.min(100, pct)) + '" role="img" aria-label="' + esc(label || big + " " + (small || "")) + '"><span><b class="num">' + esc(big) + "</b>" + (small ? "<small>" + esc(small) + "</small>" : "") + "</span></span>";
  }
  /* 점 줄 — 태스크 하나가 점 하나: 끝 ● · 진행 ◉ · 할 일 ○ · 보류 ◌ (순서대로, 많으면 앞뒤를 줄임) */
  function dotsHtml(f) {
    var a = [];
    f.done.forEach(function (t) { a.push(["done", t]); }); f.doing.forEach(function (t) { a.push(["doing", t]); }); f.todo.forEach(function (t) { a.push(["todo", t]); }); f.wait.forEach(function (t) { a.push(["wait", t]); }); f.hold.forEach(function (t) { a.push(["hold", t]); });
    if (!a.length) return '<p class="small muted">태스크가 아직 없어요</p>';
    var cut = a.length > 28 ? a.slice(Math.max(0, f.done.length - 6), Math.max(0, f.done.length - 6) + 28) : a;
    var lead = a.length > 28 && f.done.length > 6 ? '<span class="dlead small muted">끝 ' + (f.done.length - 6) + "개 더 ·</span>" : "";
    return '<div class="dots" aria-hidden="true">' + lead + cut.map(function (x) { return '<i class="d-' + x[0] + '" title="' + esc(ST_KO[x[0]] + " · " + x[1].title) + '"></i>'; }).join("") + "</div>";
  }
  function dueChip(t) {
    if (stLive(t) === "done") return t.doneAt ? '<span class="pill good">' + esc(String(t.doneAt).slice(5).replace("-", "/")) + " 끝</span>" : '<span class="pill good">끝</span>';
    if (!/^\d{4}-\d\d-\d\d$/.test(t.due || "")) return "";
    return t.due < TODAY ? '<span class="pill warn">' + daysBetween(t.due, TODAY) + "일 지남</span>" : '<span class="pill">' + md(t.due) + " 까지</span>";
  }
  function prioBtns(t, w) {
    /* 눌린 칸(aria-pressed) = 직접 정한 값. 자동 값은 점선 칸(pq-auto)과 근거 한 줄 — 자동 칸을 누르면 그 값으로 직접 정함, 「↺ 자동으로」는 직접 값을 지움 */
    var p = prioManual(t), a = prioAuto(t), sv = S.prioSaving[t.key], ok = S.prioDone[t.key];
    return '<div class="pq" role="group" aria-label="' + esc(t.title) + ' 중요·급함">' + PRIO_KEYS.map(function (k) {
      var au = !p && a.p === k;
      return '<button type="button" class="pq-b pq-' + k + (au ? " pq-auto" : "") + '" data-act="tkprio" data-k="' + esc(t.key) + '" data-v="' + k + '" aria-pressed="' + (p === k) + '" title="' + k + " " + PRIO[k] + (au ? " — 자동 추천, 누르면 직접 정함" : "") + '" aria-label="' + k + " " + PRIO[k] + (au ? " (자동)" : "") + '"' + (w ? "" : " disabled") + ">" + k + "</button>";
    }).join("") + '<span class="pq-st small muted" aria-live="polite">' + (sv ? "저장 중…" : ok ? "저장됨 ✓" : "") + "</span>" +
      (p ? '<button type="button" class="btn quiet pq-reset" data-act="tkprioauto" data-k="' + esc(t.key) + '"' + (w ? "" : " disabled") + ">↺ 자동으로</button>" : "") +
      '<span class="pq-why small muted">' + esc(prioWhy(t)) + "</span></div>";
  }
  /* 태스크 한 줄 — 상태 · 이름 · 프로젝트 · 기한 · 완료 기준 · 다음 걸음, 그리고 A~D · 앱으로 가기 · 앱 바꾸기.
     o.full(오늘 탭 A·B · C·D · 안 정한 일): 예전처럼 다 펼친 채. 프로젝트 탭(모든 태스크 · 프로젝트 상세)은 한 줄(상태 점 · 이름 · 중요도 · 기한 · 프로젝트 · 기준)만 보이고,
     그 줄을 누르면 다음 걸음 · 기록 · A~D · 앱/T3 · 방법이 열리고 닫힌다. 연 줄은 S.tkOpen(이 창 ANAV.state) — 다시 그려도 · 뒤로 와도 그대로 (2026-12-18 동욱 「태스크가 길게 일렬이라 불편」) */
  function tkOpenOf(k) { return !!(S.tkOpen && S.tkOpen[k]); }
  /* 접힌 줄 아래 「→ 열리는 곳」 — 업무 대화 목록과 같은 thDestHtml 글.
     줄은 열쇠(t.key)로만 찾는다(제목이 같은 다른 프로젝트 일과 섞이지 않게). thRows 는 기억해 둔 것을 쓰고, 열쇠 지도는 그 기억이 바뀔 때만 한 번 만든다 — thBuild 는 부르지 않는다.
     실제 대화(💬 이 일의 전용 대화 · 🎓 광고 실습 과 대화)가 확인된 일만 그 대화로 바로 가는 링크 — 접기 단추(tk-h) 밖 별도 줄이라 단추 안에 링크가 들어가지 않는다 */
  var tkDestM = { rows: null, by: null };
  function tkDestRow(t) {
    if (typeof thRows !== "function" || typeof thDest !== "function") return null;
    try {
      var rows = thRows();
      if (tkDestM.rows !== rows) { var by = Object.create(null); rows.forEach(function (x) { if (x.src === "task") by[x.key] = x.key in by ? null : x; }); tkDestM = { rows: rows, by: by }; }
      var r = tkDestM.by[t.key]; if (!r || (r.proj || "") !== (t.proj || "")) return null;
      var kd = TALKHUB.kindOf(r);
      return Object.assign({}, r, { kindId: kd.id, also: kd.also, state: TALKHUB.stateOf(r) });
    } catch (e) { return null; }
  }
  /* ---------- 카드 한 장에 읽히게 (2026-12-30 동욱 「프로제트와 미션 보이고 할일 남은 일 수치로 보이게 하고 대화방 어디열건지 보이게」) ----------
     · 머리 위 한 줄 — 📁 프로젝트 › 🎯 미션(어느 미션에도 없으면 「미션 없음」을 분명히)
     · 수치 — 이 업무 안 완료 기준(「기준」)만: 할 일 · 완료 · 남음 + 짧은 막대. 프로젝트 · 미션 칸의 수는 「업무」 수(미션 머리)라 말을 나눠 쓴다
     · 열릴 곳 — 예전 「→ 열리는 곳 …」 긴 줄 + 「💬 대화 열기」 두 개를 단추 하나로. 이름은 이 일 대화방의 🚪 이어갈 곳(TOPEN.pick — 이 기기에서 고른 곳 › 기존 대화)과 같은 값,
       누르면 그 대화방(#work/talk/id/<wk>)이 열리고 실제 열기 · 복사는 거기 단추로만(여기서 보내거나 바깥을 열지 않음). 고른 곳도 기존 대화도 없으면 「대화 방법 선택」 */
  function tkCrumb(t) {
    var m = missionOf(t);
    return '<span class="tk-crumb small"><span class="tk-cp">' + (t.proj ? "📁 " : "📎 ") + esc(grpLabel(t.group)) + '</span> › <span class="tk-cm' + (m ? "" : " none") + '">' + (m ? "🎯 " + esc(m) : "미션 없음") + "</span></span>";
  }
  function tkCount(st, cc) {
    if (!cc.N) return '<span class="small muted tk-cnt">기준 없음</span>';
    var pct = Math.max(0, Math.min(100, Math.round(cc.n / cc.N * 100)));
    var seg = function (x) { return '<span class="tk-cs">' + x + "</span>"; };   /* 좁은 폭에서도 「할 일 3」 같은 조각 안에서는 안 끊기게 */
    return '<span class="small tk-cnt tk-cr' + (st !== "done" && cc.left > 0 ? " left" : " muted") + '">' + seg("기준 할 일 " + cc.N) + " · " + seg("완료 " + cc.n) + " · " + seg(cc.left > 0 ? "<b>남음 " + cc.left + "</b>" : st === "done" ? "다 채움" : "다 채움 ✓ 마무리 확인") + (cc.pend ? " · " + seg("반영 대기") : "") +
      ' <span class="tk-bar" role="presentation"><i style="width:' + pct + '%"></i></span></span>';
  }
  var TK_WHERE = { linked: { slack: "원글", t3: "원래 대화", duet: "등록된 방" }, alt: { brainy: "새 AI 대화", slack: "방에서 새 글", t3: "새 초안", duet: "방 고르기" } }, tkWayM = { sig: null, by: {} };
  function tkWayLine(t) {
    var stage = wtStage(t);
    if (stage && !stage.decision && !stage.ready) return '<span class="wait-note">기다림 · ' + esc(stage.why + " · " + stage.action) + '</span>';
    var r = tkDestRow(t); if (!r || !TH_WK.test(r.wk || "")) return "";
    var sig = [r, S.thSlack, S.thDuet, S.pw, S.pwErr, S.prio, S.tw], saved = typeof toWaySaved === "function" ? toWaySaved(r.wk) : "";
    if (!tkWayM.sig || !sig.every(function (v, i) { return v === tkWayM.sig[i]; })) tkWayM = { sig: sig, by: {} };
    var mk = r.wk + "\u0001" + saved; if (tkWayM.by[mk] != null) return tkWayM.by[mk];
    var d = thDest(r) || {}, X = null, W = null;
    try { X = typeof twTask === "function" ? twTask(r) : null; W = X ? X.L.filter(function (x) { return x.id === X.P.id; })[0] || null : null; } catch (e) { X = W = null; }
    var choose = !W || (!X.P.saved && W.st !== "linked"), where = W ? (W.id === "brainy" && W.st === "linked" ? d.tx : (TK_WHERE[W.st] || {})[W.id] || W.stLabel) : d.tx;
    var lbl = choose ? "💬 대화 방법 선택" + (W ? '<span class="tk-wsub">추천 ' + W.icon + " " + esc(W.label) + "</span>" : "") : W.icon + " " + esc(W.label) + " · " + esc(where || "");
    var room = !choose && W && W.id !== "brainy" && d.tx ? '<span class="tk-wsub">대화방 ' + esc(d.tx) + "</span>" : "";
    return (tkWayM.by[mk] = '<p class="tk-dest tk-way"><a class="btn quiet tk-dgo tk-wgo" href="' + esc(thIdHref(r.wk)) + '" title="' + esc((choose ? "이 일 대화방에서 이어갈 곳을 골라요 — " : "이 일 대화방이 열려요 — ") + thDestText(d)) + '">' + lbl + room + ' <span aria-hidden="true">→</span></a></p>');
  }
  /* 접힌 속은 펼칠 때 그린다 (2027-01-02 동욱 「램 최적화」 — 업무 화면 요소의 87%가 안 보이는 접힌 속이었다). 닫힌 칸에는 표시 하나만 두고 만드는 함수를 기억한다.
     번호는 다시 쓰지 않는다 — 옛 화면의 표시면 함수가 없으니 통째로 다시 그린다(열림 상태는 이미 S 에 있다) */
  var LZ = {}, lzN = 0;
  function lzReset() { LZ = {}; }
  function lzBody(on, fn, kind) { if (on) return fn(); LZ[++lzN] = fn; return '<i hidden data-lz="' + lzN + '"' + (kind ? ' data-lzk="' + kind + '"' : "") + "></i>"; }
  function lzFill(box) {
    var e = box && box.querySelector(":scope > .fbody > .fin > [data-lz]"); if (!e) return;
    var k = e.getAttribute("data-lz"), fn = LZ[k], fin = e.parentNode; if (!fn) { render(); return; }
    delete LZ[k]; e.insertAdjacentHTML("afterend", fn()); e.remove(); noTDom(fin);
    if (fin.querySelector(".tk-c.open .tt[data-auto]")) setTimeout(ttMount, 0);   /* 이미 열어 둔 줄이 든 묶음을 펼치면 대화 칸도 바로 */
  }
  function lzFillTree() { for (var e; (e = document.querySelector('#app [data-lzk="ol"]'));) { var n = e.closest(".fold"); lzFill(n); if (e.isConnected) return; } }   /* 「모두 펼치기 · 접기」 — 안쪽 칸 열쇠까지 알아야 한다 */
  function taskRow(t, o) {
    o = o || {}; var w = S.db && !S.readOnly, ta = taskApp(t), st = stLive(t), open = S.tkAppOpen === t.key, info = S.tkInfo === t.key, last = pwLast(t);
    var meta = [o.full && !o.noProj ? grpLabel(t.group) : "", t.est ? "예상 " + t.est : "", t.worker ? "담당 " + t.worker : ""].filter(Boolean).join(" · "), cc = critCount(t);   /* 완료 기준 수는 한눈에 칸에 */
    var ib = '<button type="button" class="btn quiet tk-ib" data-act="tkinfo" data-k="' + esc(t.key) + '" aria-expanded="' + info + '" aria-label="' + esc(t.title) + ' 작업실 기록 보기">📋 기록' + (last && last.d ? " · " + esc(md(last.d)) : "") + "</button>";
    if ((o.full || tkOpenOf(t.key)) && cwCand(t)) cwLoad();   /* 관제로 갈 일을 펼쳤을 때만 관제 채널을 읽는다 */
    var inner = function () {   /* 줄 속 — 닫힌 줄은 펼칠 때 만든다(lzBody) */
    var brief = taskBrief(t, ta, { chat: true });   /* 한눈에 안 진척 아래 — 이 일 AI와 대화 */
    var acts = "";
    if (st !== "done") {
      var hw = howOf(t), appA = taskAppButton(t, ta) || roomDup(ta, t) || roomGone(ta, t) ? "" : goBtn(ta, t, hw.how === "app" && !roomOf(t) ? " primary" : "", "에서 진행 →"),   /* 방이 있는 일의 첫 단추는 톡방 하나 · 위 「💬 톡방에서 바로 진행」과 같은 곳이면 한 번만 */
        t3B = '<button type="button" class="btn' + (hw.how === "t3" && !roomOf(t) ? " primary" : "") + '" data-act="t3open" data-k="' + esc(t.key) + '" aria-expanded="' + (S.t3Open === t.key) + '">🧵 T3 Code와 함께하기</button>';
      acts += dayTkBtn(t, { big: true });
      acts += '<div class="tk-acts">' + prioBtns(t, w) + '<span class="tk-go">' + (hw.how === "t3" ? t3B + appA : appA + t3B) + '<button type="button" class="btn quiet" data-act="tkappopen" data-k="' + esc(t.key) + '" aria-expanded="' + open + '">방법 · 앱 ⚙</button></span></div>';
      acts += '<p class="small muted tk-why">' + (hw.set ? "직접 정한 방법: " : "추천: ") + (hw.how === "t3" ? "🧵 T3 Code" : appWait(t) ? "열 곳 확인 중…" : esc(appLabel(ta.app, t))) + (hw.set || (hw.how !== "t3" && appWait(t)) ? "" : " — " + esc(hw.why)) + " " + t3Sent(t.key) + "</p>";
      if (open) {
        var cur = ((S.prio && S.prio.app) || {})[t.key] || "", curH = ((S.prio && S.prio.how) || {})[t.key] || "";
        acts += '<div class="tk-appsel"><label class="small muted" for="tkhow-' + t.id + '">진행 방법</label><select id="tkhow-' + t.id + '" data-tkhow="' + esc(t.key) + '"' + (w ? "" : " disabled") + '><option value="">자동 추천</option><option value="t3"' + (curH === "t3" ? " selected" : "") + '>🧵 T3 Code와 함께</option><option value="app"' + (curH === "app" ? " selected" : "") + ">앱에서 진행</option></select>" +
          '<label class="small muted" for="tkapp-' + t.id + '">열 앱</label><select id="tkapp-' + t.id + '" data-tkapp="' + esc(t.key) + '"' + (w ? "" : " disabled") + '><option value="">자동 — ' + esc(ta.shoot ? "촬영실" : (appByKey(appGuess(t)) || {}).name || "프로젝트 작업실") + "</option>" + appsAll().map(function (a) { return '<option value="' + esc(a.key) + '"' + (cur === a.key ? " selected" : "") + ">" + esc(a.name) + "</option>"; }).join("") + "</select>" + (ta.auto ? "" : '<span class="small muted">앱 직접 정함</span>') + "</div>";
      }
      if (S.t3Open === t.key) acts += t3Panel(t3ItTask(t));
    }
    return { brief: brief, acts: acts }; };
    if (o.full) { var full = inner();
      return '<div class="tk st-' + st + '" id="' + t.id + '"><div class="tk-main"><span class="tk-dot" aria-hidden="true"></span><div class="tk-tx"><b class="tk-t">' + esc(wtDisp(t)) + "</b> " + dueChip(t) + '<span class="small muted tk-m">' + esc(meta) + "</span></div>" + ib + "</div>" +
        dayTkMsg(t) + full.brief + (info ? pwInfo(t) : "") + full.acts + "</div>";
    }
    var on = tkOpenOf(t.key), p = prioOf(t);
    var bits = (o.st ? '<span class="tk-st st-' + st + '">' + ST_KO[st] + "</span>" : "") + (p ? '<span class="pq-k pq-' + p + (prioManual(t) ? "" : " auto") + '" title="' + esc(PRIO[p] + (prioManual(t) ? " · 직접 정함" : " · 자동")) + '" aria-label="' + esc(p + " " + PRIO[p] + (prioManual(t) ? " 직접 정함" : " 자동")) + '">' + p + "</span>" : "") + dueChip(t) + (!o.noProj && t.proj && l3D() ? l3Tag(t.proj, "row") : "") +
      tkCount(st, cc) + (typeof learnTaskPill === "function" ? learnTaskPill(t) : "");   /* 접어도 몇 개 남았는지 · 📒 학습 자료 수 */
    var head = '<div class="tk-hr"><button type="button" class="tk-h" data-act="tkrow" data-k="' + esc(t.key) + '" aria-expanded="' + on + '" aria-controls="' + t.id + '-d"><span class="tk-dot" aria-hidden="true"></span><span class="tk-tx">' + tkCrumb(t) + '<b class="tk-t">' + esc(wtDisp(t)) + "</b>" +
      (bits ? '<span class="tk-bits">' + bits + "</span>" : "") + '</span><span class="fx">' + (on ? "닫기 ▴" : "열기 ▾") + "</span></button>" + dayTkBtn(t) + "</div>" + tkWayLine(t) + (o.pq && st !== "done" ? pqMini(t) : "") + dayTkMsg(t);
    var body = '<div class="fbody" id="' + t.id + '-d" role="region" aria-label="' + esc(t.title) + ' 자세히"><div class="fin">' + lzBody(on, function () { var q = inner(); return (meta ? '<p class="small muted tk-m">' + esc(meta) + "</p>" : "") + q.brief + '<div class="tk-ibr">' + ib + myBtn("t", t.key, "", noT(t.title), dayWhere(t)) + "</div>" + myMsgAt(myId("t", t.key)) + (info ? pwInfo(t) : "") + q.acts; }) + "</div></div>";
    return '<div class="tk tk-c st-' + st + (on ? " open" : "") + '" id="' + t.id + '" data-k="' + esc(t.key) + '">' + head + body + "</div>";
  }
  function prioLegend() { return '<p class="small muted pq-leg">' + PRIO_KEYS.map(function (k) { return '<b class="pq-k pq-' + k + '">' + k + "</b> " + PRIO[k]; }).join(" · ") + ' · <span class="pq-k pq-auto-k">점선</span> 자동 — 직접 안 정한 일은 상위 두 사업 · 프로젝트마다 대표 한 걸음 · 기한 · 진행으로 매겨요. 보류는 매기지 않아요</p>'; }
  function prioNotice() {
    var h = "";
    if (S.prioMsg) h += '<p class="notice warn" role="status">' + esc(S.prioMsg) + "</p>";
    else if (S.db && !S.prioReady && S.dbState === "ok") h += '<p class="notice small">중요도 표시를 서버에서 읽는 중 — 읽기 전엔 바꿔도 저장하지 않아요</p>';
    return h;
  }

  /* ---------- 오늘 탭 — A · B 먼저(한 줄씩, 앞 AB_TOP 개만 · 나머지 접기), C · D 는 접어서 따로, 보류는 C · D 와 떼어 「보류 확인함」 (상태는 그대로) ----------
     줄은 프로젝트 탭과 같은 한 줄(taskRow 접힌 모양) — 누르면 자세히 · 조작. 긴 카드가 줄줄이 펼쳐지지 않게 (2026-12-18 동욱 「오늘 A/B 장문 카드 나열」) */
  var AB_TOP = 5;
  function prRow(t) {
    var p = prioOf(t), m = prioManual(t);
    /* 글자(A~D)는 줄 안 칩에 이미 있다 — 바깥 배지 없이 근거 한 줄만. 펼친 자세히의 근거 줄은 css 로 숨긴다(같은 글 두 번 안 보이게) */
    return '<div class="tkpr pr-' + (p || "none") + (m ? "" : " pr-auto") + '"><div class="tkpr-b"><p class="pq-why small muted">' + esc(prioWhy(t)) + "</p>" + taskRow(t, {}) + "</div></div>";
  }
  function todayPrioSection() {
    if (!S.main) return "";
    pwLoad();
    var open = tasksAll().filter(function (t) { return stLive(t) !== "done"; });   /* 끝은 새로 올라온 상태 기준 — 단계별 보기 · 목록과 같은 셈 */
    if (!open.length) return "";
    var by = { A: [], B: [], C: [], D: [], "": [] }, held = [];
    /* 보류(새 상태 기준)는 직접 정한 A~D 가 있어도 위 칸 · C·D 에 올리지 않고 보류 확인함으로 — 자동 재개 · 추천 없음 */
    open.forEach(function (t) { if (stLive(t) === "hold") held.push(t); else by[prioOf(t)].push(t); });
    Object.keys(by).forEach(function (k) { by[k].sort(tSort); }); held.sort(tSort);
    var ab = by.A.concat(by.B), nMan = ab.filter(function (t) { return prioManual(t); }).length;
    var h = '<section class="section" id="today-prio"><div class="progress-row"><div><h2>오늘 할 일 — A · B</h2><p class="small muted">A 중요·급함 → B 중요·여유. 직접 정한 것이 먼저, 나머지는 상위 사업 · 기한 · 진행으로 자동(점선). 줄을 누르면 자세히</p></div><a class="btn quiet" href="#work/tasks">모든 태스크 →</a></div>' + prioNotice();
    if (ab.length) {
      h += '<p class="small muted tk-abn">A ' + by.A.length + " · B " + by.B.length + (nMan ? " · 직접 정함 " + nMan : "") + (held.length ? ' · <button type="button" class="linkish" data-act="tkholdgo">보류 ' + held.length + "개는 아래 확인함 ↓</button>" : "") + "</p>";
      h += '<div class="tklist tk-ab">' + ab.slice(0, AB_TOP).map(prRow).join("") + "</div>";
      if (ab.length > AB_TOP) h += foldHtml("tdABmore", "A · B 나머지 <span class=\"pill\">" + (ab.length - AB_TOP) + '</span> <span class="small muted">중요도 · 기한 순</span>', '<div class="tklist">' + ab.slice(AB_TOP).map(prRow).join("") + "</div>", { flat: true, cls: "tk-abmore" });
    } else h += '<div class="card"><p class="small muted">A · B 인 일이 지금 없어요 — 상위 두 사업에 열린 일이 없거나, 보류 중이거나, C · D 로 내렸어요. 아래 C · D 에서 올리거나 보류 확인함에서 작업실로 재개해요.</p></div>';
    var cd = by.C.concat(by.D);
    if (cd.length) h += '<section class="card fcard">' + foldHtml("tdCD", "⬇ C · D — 지금은 뒤로 둔 일 <span class=\"pill\">" + cd.length + "</span>", '<p class="small muted">오늘 순서만 뒤로 — 태스크 상태는 그대로예요.</p><div class="tklist">' + cd.map(prRow).join("") + "</div>", { flat: true }) + "</section>";
    /* 자동으로도 못 매긴 열린 일(보류 · 끝 아님)은 거의 없다 — 있으면 접어 둔다 */
    if (by[""].length) h += '<section class="card fcard">' + foldHtml("tdNone", "🗂 아직 A~D 안 정한 일 <span class=\"pill\">" + by[""].length + '</span> <span class="small muted">펼쳐서 A~D 정하기</span>', prioLegend() + '<div class="tklist">' + by[""].map(prRow).join("") + "</div>", { flat: true }) + "</section>";
    return h + holdBox(held) + "</section>";
  }
  /* ---------- 보류 확인함 — 보류만 따로, 개수 · 사유 · 유지 확인(표시 저장 · 되돌리기) · 재개는 작업실 그 태스크 ----------
     보류는 자동으로 다시 시작하거나 추천하지 않는다. 사유: 다른 앱의 반영 대기 로그 › 작업실 로그 중 보류 줄 › 상태 글 › 작업실 다음 한 걸음 — 없으면 「사유 없음」 */
  function holdWhy(t) {
    var w = twLive(t), x = pwOf(t), hit = function (s) { return /보류|멈춤/.test(String(s || "")); };
    if (w && w.st === "보류") { var wl = w.log.filter(function (l) { return hit(l.tx); }); if (wl.length) return { tx: wl[wl.length - 1].tx, src: "앱에서 바꿈 · 볼트 반영 대기" }; }
    var L = ((x && x.log) || []).map(logParse).filter(function (l) { return hit(l.kind) || hit(l.tx); });
    if (L.length) { var z = L[L.length - 1]; return { tx: z.tx, src: "작업실 로그" + (z.d ? " " + md(z.d) : "") }; }
    var s = String(t.status || "").replace(/^\s*(보류|멈춤|대기)\s*[·:\-—]?\s*/, "").trim();
    if (s) return { tx: s, src: "태스크 상태" };
    return null;   /* 적힌 사유가 없으면 없다고 — 다음 걸음 · 다른 글로 사유를 짐작하지 않는다 */
  }
  /* 보류 한 번을 가리키는 표시 — 사유 글 + 출처(로그 날짜 포함). 사유가 없으면 작업실 문서가 그 태스크를 고친 날(매일 아침 목록 시각은 안 씀 — 확인이 날마다 풀리지 않게) */
  function holdSig(t) { var y = holdWhy(t), x = pwOf(t); return y ? y.src + "|" + normTx(y.tx).slice(0, 80) : "none|" + String((x && x.updated) || ""); }
  function holdBox(held) {
    if (!held.length) return "";
    var w = S.db && !S.readOnly, need = held.filter(function (t) { return !holdKept(t); }).length;
    var head = '⏸ 보류 확인함 <span class="pill warn">' + held.length + "</span> " + (!S.prioReady && S.db ? '<span class="small muted">확인 표시를 읽는 중…</span>' : need ? '<span class="small hold-need">유지 확인 필요 ' + need + "</span>" : '<span class="small muted">모두 유지 확인함</span>');
    var body = '<p class="small muted">보류는 자동으로 다시 시작하지 않아요 — 상태는 작업실 그 태스크에서 바꿔요.</p><ul class="hold-l">' + held.map(function (t) {
      var why = holdWhy(t), kept = holdKept(t), sv = S.prioSaving[t.key], m = prioManual(t);
      return '<li class="hold-i' + (kept ? " kept" : "") + '" data-k="' + esc(t.key) + '"><div class="hold-tx"><b>' + esc(t.title) + '</b> <span class="small muted">' + esc(grpLabel(t.group)) + (m ? " · 직접 정한 " + m : "") + "</span>" +
        '<p class="small hold-why"><b>사유</b> ' + (why ? esc(clip(noT(why.tx), 160)) + ' <span class="muted">(' + esc(why.src) + ")</span>" : '<span class="muted">적힌 사유가 없어요 — 작업실 그 태스크 로그에 적어 두면 여기 보여요</span>') + "</p></div>" +
        '<div class="row hold-act">' + (kept ? '<span class="pill good">✓ 유지 확인 ' + esc(md(kept.slice(0, 10))) + '</span><button type="button" class="btn quiet" data-act="tkholdkeep" data-k="' + esc(t.key) + '" data-v="undo"' + (w ? "" : " disabled") + ">되돌리기</button>"
          : '<button type="button" class="btn" data-act="tkholdkeep" data-k="' + esc(t.key) + '" data-v="keep"' + (w ? "" : " disabled") + ">보류 유지 확인</button>") +
        '<a class="btn quiet" href="' + esc(pwHref(t)) + '">작업실에서 재개 →</a>' + (sv ? '<span class="small muted" aria-live="polite">저장 중…</span>' : "") + "</div></li>";
    }).join("") + "</ul>";
    return '<section class="card fcard holdbox" id="today-hold">' + foldHtml("tdHold", head, body, { flat: true }) + "</section>";
  }

  /* ---------- 프로젝트 탭 = 🧭 단계별 보기 (#work · 옛 #work/tree) · 모든 태스크 (#work/tasks) · 프로젝트 하나 (#work/p/<이름>) ----------
     2026-12-20 동욱 「지도와 한눈에라는 부분을 없애고 … L3와 프로젝트와 미션과 테스크가 펼치기 접기로 … 바로바로 넘어가서 확인」 — 지도 · 한눈에 두 보기를 단계별 보기 하나로.
     바로 가는 주소(내 앱 바로가기도 이것): #work/l3/<L3> · #work/m/<허브>/<미션|__none> — 그 칸까지 펼치고 그 자리로(저장 안 함). 옛 #work/tree 는 #work 와 같은 화면(멈춘 허브 칸만 펼치고 그 자리로).
     2026-12-20 정정 — 「프로젝트」는 정의문 L3 표의 줄(L3 프로젝트), 볼트 31_프로젝트 노트는 그 아래 「허브」. 이 탭의 보이는 말도 그렇게(프로젝트 상세 #work/p/<이름> = 허브 자세히) */
  function workRoute() {
    var p = String(location.hash || "").replace(/^#/, "").split("/"), dec = function (x) { try { return decodeURIComponent(x || ""); } catch (e) { return null; } };
    if (p[0] !== "work") return { v: "outline" };
    if (p[1] === "pw") return { v: "pw" };   /* #work/pw/<작업실 주소> = 탭 안 작업실(home-pwdock.js) */
    if (p[1] === "talk") return { v: "talk" };
    if ((p[1] === "sug" || p[1] === "now") && !p[2]) return { v: p[1] };   /* 업무 세 탭 중 제안 · 업무진행 첫 화면(home-worktabs.js) */   /* #work/talk(/<프로젝트>(/<전문방>)) = 💬 업무 대화(home-talkhub.js) */
    if (p[1] === "tasks") { var fk = ""; if (p[2]) { try { fk = decodeURIComponent(p.slice(2).join("/")); } catch (e) { fk = ""; } } return { v: "tasks", focus: fk }; }   /* #work/tasks/<태스크 이름> = 그 태스크 하나를 바로(작업실에서 오는 길) */
    if (p[1] === "dept" && /^(open|doing|ask)$/.test(p[2])) return { v: "outline", dept: p[2] };
    if (p[1] === "tree") return { v: "outline", tree: true };
    if (p[1] === "l3" && p[2]) { var lk = dec(p.slice(2).join("/")); return lk ? { v: "outline", at: { l3: lk } } : { v: "outline" }; }
    if (p[1] === "m" && p[2] && p.length > 3) { var mp = dec(p[2]), mm = dec(p.slice(3).join("/")); return mp && mm != null ? { v: "outline", at: { p: mp, m: mm === "__none" ? "" : mm } } : { v: "outline" }; }
    if (p[1] === "p" && p[2]) { try { return { v: "proj", name: decodeURIComponent(p.slice(2).join("/")) }; } catch (e) { return { v: "outline" }; } }
    return { v: "outline" };
  }
  /* 모든 태스크 맨 위 흐름 — 다음(할 일) → 진행 → 끝 (+ 보류). 누르면 그 상태만 */
  function statusFlow(list) {
    var c = { todo: 0, doing: 0, done: 0, wait: 0, hold: 0 }; list.forEach(function (t) { c[stLive(t)]++; });
    var node = function (st, lbl) { return '<button type="button" class="fnode fn-' + st + '" data-act="tkfilter" data-st="' + st + '" aria-label="' + lbl + " " + c[st] + '개 보기"><b class="num">' + c[st] + "</b><small>" + lbl + "</small></button>"; };
    return '<div class="sflow" role="group" aria-label="태스크 흐름">' + node("todo", "다음") + '<span class="fl" aria-hidden="true"></span>' + node("doing", "진행") + '<span class="fl" aria-hidden="true"></span>' + node("done", "끝") + '<span class="fhold">' + (c.wait ? node("wait", "기다림") : "") + node("hold", "보류") + "</span></div>";
  }
  /* 보관한 허브 칸 머리 설명 — 단계별 보기 맨 뒤, 처음엔 접힘. 머리에 허브 수 · 열린 일 수(빼지 않고 보이게) */
  var ARCH_NOTE = "볼트 39_보관으로 옮긴 허브 — 자동 중요도 · 순위에서 빼고 뒤로 접어 둬요. 남은 열린 일도 여기 다 있어요.";

  /* ---------- 상태별 묶음 — 진행 · 다음 · 보류 · 끝 (모든 태스크의 프로젝트 묶음 안 · 프로젝트 상세가 같은 모양 · 같은 접기 열쇠) ----------
     처음엔 짧게: 진행만 펼침(진행이 없으면 다음), 모든 태스크의 프로젝트 묶음은 진행이 있는 것만 펼침. 상태 · 중요도로 걸러 보면 걸린 것은 다 펼침.
     접기 열쇠 tkg:<프로젝트> · tks:<프로젝트>:<상태> 는 S.thOpen(이 창에 남음). 거르기 칩을 바꾸면 이 열쇠를 지워 그 거르기의 처음 모양으로 */
  var ST_ORDER = ["doing", "todo", "wait", "hold", "done"], ST_HEAD = { doing: "▶ 진행", todo: "→ 다음", wait: "⏳ 기다림", hold: "⏸ 보류", done: "✓ 끝" };
  function bySt(ts) { var f = flowOf(ts); return { doing: f.doing, todo: f.todo, wait: f.wait, hold: f.hold, done: f.done }; }
  function stPills(o, all) {
    return '<span class="stc">' + ST_ORDER.filter(function (k) { return all || o[k].length; }).map(function (k) { return '<span class="pill' + (k === "doing" && o[k].length ? " accent" : "") + '">' + ST_HEAD[k].replace(/^\S+ /, "") + " " + o[k].length + "</span>"; }).join("") + "</span>";
  }
  function stSecs(name, o, wide, rowOpt) {
    return ST_ORDER.map(function (k) {
      var arr = o[k]; if (!arr.length) return "";
      var def = wide || k === "doing" || (k === "todo" && !o.doing.length);
      return foldHtml("tks:" + name + ":" + k, ST_HEAD[k] + ' <span class="pill">' + arr.length + "</span>" + (k === "todo" ? ' <span class="small muted">중요도 · 기한 순</span>' : k === "done" ? ' <span class="small muted">최근 끝낸 것부터</span>' : ""),
        '<div class="tklist">' + arr.map(function (t) { return taskRow(t, rowOpt); }).join("") + "</div>", { flat: true, open: def, cls: "tks tks-" + k });
    }).join("");
  }
  /* ---------- 미션별 묶음 — 프로젝트 → 미션(접기 · 개수) → 태스크(진행 · 다음 · 보류 · 끝 표시) (2026-12-18 동욱 「프로젝트 미션 태스크로 다시 정리」) ----------
     미션은 볼트 허브 「## 미션」 → ### 미션 → - [[T-…]] (MISSION.parse, 열쇠는 tkey 그대로). 태스크는 처음 나온 미션 하나에만, 없으면 「미션 없이 하는 일」 — 빠짐 · 중복 없음. (보이는 이름은 「미션 없이 하는 일」 — 미션이 없는 건 오류가 아니라 정상.)
     접기 열쇠 tkm:<프로젝트>:<미션>(미지정은 __none). 미션이 없는 프로젝트 · 「상태별」 보기는 예전 상태 칸 그대로 */
  var misMemo = {};
  function missionsOf(name) {
    var P = projByExact(name), hb = hubOf(name), b = (P && P.body) || (hb && hb.mis) || "", c = misMemo[name];   /* 프로젝트 문서가 없는 새 허브는 맥이 올린 미션 절(l3.hubs.mis) */
    if (c && c.b === b) return c.m;
    var m = typeof MISSION !== "undefined" && b ? MISSION.parse(b, tkey) : [];
    misMemo[name] = { b: b, m: m }; return m;
  }
  /* 강의 미션(2026-12-25) — 허브 미션 안 [[C-<강의> 수강·실습 분류|강의 지도]] 링크의 강의(MISSION.parse course).
     미션 머리에 「강의」 작은 표지 한 번, 칸 안에 강의 실습 앱의 그 강의 지도(칸 상태 · 실습 결과 · 확인 문제) 링크 — 태스크가 없는 강의 미션도 그 길로 결과를 본다 */
  function misCourse(n, mname) { var ms = missionsOf(n); for (var i = 0; i < ms.length; i++) if (ms[i].name === mname) return ms[i].course || ""; return ""; }
  function crsTag(c) { return c ? '<span class="pill crs-tag">강의</span>' : ""; }
  function crsLink(c) {
    if (!c) return "";
    var a = appsAll().filter(function (y) { return y.key === "course"; })[0];
    return '<a class="btn quiet crs-go" target="_blank" rel="noopener noreferrer" href="' + esc(((a && a.url) || "../course/") + "#course/" + encodeURIComponent(c)) + '">📘 강의 지도 · 실습 결과 새 탭에서 열기 ↗</a>';
  }
  function missionOf(t) {
    if (!t || !t.proj) return "";
    var ms = missionsOf(t.group);
    for (var i = 0; i < ms.length; i++) if (ms[i].keys.indexOf(t.key) >= 0) return ms[i].name;
    return "";
  }
  /* 보관한 미션(허브 「## 보관한 미션」, 2026-12-20 동욱 「AI 도구 갖추기 미션 보관」) — 미션 수 밖 · 태스크 소속은 허브 그대로.
     「미션 없이 하는 일」(어느 미션에도 안 적힌 일)과 섞지 않고 보관 미션 이름으로 따로 묶는다. 재료 차례는 missionsOf 와 같다(프로젝트 문서 본문 › 맥이 올린 l3.hubs.amis) */
  var amisMemo = {}, ARCH_M = "__arch:";
  function archMissionsOf(name) {
    var P = projByExact(name), hb = hubOf(name), b = (P && P.body) || (hb && hb.amis) || "", c = amisMemo[name];
    if (c && c.b === b) return c.m;
    var m = typeof MISSION !== "undefined" && MISSION.parseArch && b ? MISSION.parseArch(b, tkey) : [];
    amisMemo[name] = { b: b, m: m }; return m;
  }
  /* 태스크의 미션 자리 — 미션 이름 · 보관 미션이면 ARCH_M + 이름 · 진짜 미션 없음은 "" (오늘에 추가 범위 · 바로가기 · 펼치기가 같은 셈) */
  function misSlot(t) {
    var m = missionOf(t); if (m || !t || !t.proj) return m;
    var am = archMissionsOf(t.group);
    for (var i = 0; i < am.length; i++) if (am[i].keys.indexOf(t.key) >= 0) return ARCH_M + am[i].name;
    return "";
  }
  /* 미션에 안 든 태스크 → { groups: 보관 미션별(태스크 있는 것만, 허브 차례), none: 진짜 미션 없이 } */
  function archSplit(name, ts) {
    var am = archMissionsOf(name); if (!am.length) return { groups: [], none: ts };
    var G = MISSION.group(am, ts);
    return { groups: G.groups.filter(function (g) { return g.tasks.length; }), none: G.none };
  }
  /* 목록에 태스크가 없는 미션의 링크 — 맥이 센 닫힌 태스크(l3.hubs.mc { 미션: { d: 완료, a: 볼트 39_보관 기록 } }), 나머지는 확증이 없으니 미확인 */
  function misShut(name, mis, links) {
    var h = hubOf(name), c = (h && h.mc && h.mc[mis]) || {}, d = Math.max(0, +c.d || 0), a = Math.max(0, +c.a || 0);
    return { d: d, a: a, u: Math.max(0, links - d - a) };
  }
  function misCount(name, ts) { var ms = missionsOf(name); return ms.length ? MISSION.group(ms, ts).groups.filter(function (g) { return g.tasks.length; }).length : 0; }   /* 보이는 태스크가 있는 미션 수 */
  function misView() { return S.tkView !== "status"; }
  function misOrder(arr) { var o = bySt(arr); return o.doing.concat(o.todo, o.wait, o.hold, o.done); }
  function misSecs(name, ts, wide, rowOpt) {
    var ms = missionsOf(name); if (!ms.length) return "";
    var G = MISSION.group(ms, ts), A = archSplit(name, G.none);
    var all = G.groups.concat(A.groups.map(function (g) { return { name: g.name, tasks: g.tasks, missing: [], am: true }; }), A.none.length ? [{ name: "", tasks: A.none, missing: [], none: true }] : []);
    var hasDoing = all.some(function (g) { return g.tasks.some(function (t) { return stLive(t) === "doing"; }); }), firstOpen = -1;
    all.forEach(function (g, i) { if (firstOpen < 0 && g.tasks.some(function (t) { var s2 = stLive(t); return s2 === "doing" || s2 === "todo"; })) firstOpen = i; });
    var ro = Object.assign({ st: true }, rowOpt || {});
    return '<div class="tkms">' + all.map(function (g, i) {
      var crs = i < ms.length ? ms[i].course || "" : "";   /* all 앞 ms.length 개 = 허브 미션 차례(G.groups) */
      if (!g.tasks.length) return crs ? '<div class="tkm-crs"><span class="tkm-n">🎯 ' + esc(g.name) + "</span>" + crsTag(crs) + '<span class="small muted">연결 태스크 없음</span>' + (typeof learnMisPill === "function" ? learnMisPill(name, g.name, false, []) : "") + crsLink(crs) + "</div>" + (typeof learnMisFoldFor === "function" ? learnMisFoldFor(name, g.name, false, []) : "") : "";   /* 강의만 있는 미션 — 업무 판 강의의 학습 자료도 */   /* 빈 미션은 숨김 — 강의 미션은 강의 지도 길만 남긴다 */
      var o = bySt(g.tasks), n = g.tasks.length, def = wide || o.doing.length > 0 || (!hasDoing && i === firstOpen);
      var head = '<span class="tkm-n">' + (g.none ? "📎 " + NO_MIS : g.am ? "🗄 보관한 미션 · " + esc(g.name) : "🎯 " + esc(g.name)) + "</span>" + crsTag(crs) + '<span class="stc"><span class="pill">' + (n ? "업무 " + o.done.length + "/" + n + " 끝" : "업무 0") + "</span>" + (o.doing.length ? '<span class="pill accent">진행 ' + o.doing.length + "</span>" : "") + (o.todo.length ? '<span class="pill">다음 ' + o.todo.length + "</span>" : "") + (o.wait.length ? '<span class="pill wait">기다림 ' + o.wait.length + "</span>" : "") + (o.hold.length ? '<span class="pill">보류 ' + o.hold.length + "</span>" : "") + (typeof learnMisPill === "function" ? learnMisPill(name, g.none ? "" : g.name, g.am, g.tasks) : "") + "</span>" + (g.am ? "" : dcMisHead(g.tasks));
      var body = (g.am ? "" : dcMisTop(g.tasks, name + ":" + (g.none ? "" : g.name))) + (crs ? '<p class="tkm-crsl">' + crsLink(crs) + "</p>" : "") + (typeof learnMisFoldFor === "function" ? learnMisFoldFor(name, g.none ? "" : g.name, g.am, g.tasks) : "") + '<div class="tklist">' + misOrder(g.tasks).map(function (t) { return taskRow(t, ro); }).join("") + "</div>";
      return foldHtml("tkm:" + name + ":" + (g.none ? "__none" : g.am ? ARCH_M + g.name : g.name), head, body, { flat: true, open: def, cls: "tkm" + (g.none ? " tkm-none" : g.am ? " tkm-arch" : "") });
    }).join("") + "</div>";
  }
  function viewSeg(has) {
    if (!has) return "";
    var m = misView();
    return '<div class="seg tkvseg" role="group" aria-label="태스크 보기"><button type="button" data-act="tkview" data-v="mission" aria-pressed="' + m + '">🎯 미션별</button><button type="button" data-act="tkview" data-v="status" aria-pressed="' + !m + '">상태별</button></div>';
  }
  /* 딥링크 · 자세히로 갈 때 그 태스크가 실제로 보이게 — 프로젝트 묶음 · 상태 칸 · 미션 칸 · 그 줄을 함께 연다 */
  function tkReveal(t) {
    S.thOpen["tkg:" + t.group] = true; S.thOpen["tks:" + t.group + ":" + stLive(t)] = true;
    if (missionsOf(t.group).length) S.thOpen["tkm:" + t.group + ":" + (misSlot(t) || "__none")] = true;
    S.tkOpen = S.tkOpen || {}; S.tkOpen[t.key] = true;
  }
  function foldAllBar(pre) {
    return '<div class="row tk-fall">' + (pre || "") + '<button type="button" class="btn quiet" data-act="tkfoldall" data-v="open">전체 펼치기 ▾</button><button type="button" class="btn quiet" data-act="tkfoldall" data-v="close">전체 접기 ▴</button>' +
      '<span class="small muted" role="status" aria-live="polite">' + esc(S.tkFoldMsg || "") + "</span></div>";
  }

  function viewAllTasks(focus) {
    var ft = focus ? taskByName(focus) : null;
    if (!focus) S.tkFocusSeen = "";
    else if (S.tkFocusSeen !== focus + "|" + !!ft) {   /* 처음 한 번만 — 그 태스크가 걸러지지 않게 거르기를 풀고, 묶음 · 칸 · 줄을 연다(저장은 안 함) */
      S.tkFocusSeen = focus + "|" + !!ft;
      if (ft) { S.tkFilter = { st: stLive(ft) === "done" ? "all" : "open", pr: "all", cr: "all" }; if (l3Cur() && l3SlotG(ft.group) !== l3Cur()) S.l3sel = { v: "" }; tkReveal(ft); }   /* 다른 L3 만 보던 중이면 그것도 풀기 */
      dayOneJump();
    }
    var list = tasksAll(), f = S.tkFilter || {}, st = f.st || "open", pr = f.pr || "all", cr = f.cr || "all";
    var stOk = function (t) { var s2 = stLive(t); return st === "all" ? true : st === "open" ? s2 !== "done" && s2 !== "hold" : s2 === st; };
    var prOk = function (t) { return pr === "all" ? true : (prioOf(t) || "none") === pr; };
    /* 완료 기준으로 거르기 — 열린 일(끝 아님) 중에서만. 상태 · 중요도 거르기와 겹쳐 쓴다(세 칸 모두 맞는 것) */
    var ckd = Object.create(null), crOf = function (t) { return t.key in ckd ? ckd[t.key] : (ckd[t.key] = stLive(t) === "done" ? "" : critKind(t)); };
    var crOk = function (t, k) { k = k || cr; return k === "all" || crOf(t) === k; };
    var l3Ok = function (t, k) { k = k == null ? l3Cur() : k; return !k || l3SlotG(t.group) === k; };   /* L3 — 빼기만, 차례는 그대로 */
    var shown = list.filter(function (t) { return stOk(t) && prOk(t) && crOk(t) && l3Ok(t); });
    var h = (focus ? dayOneCard(focus, ft) : "") + (typeof wtWho === "function" ? wtWho(shown) : "") + stCard() + TIDY.trash() + prioNotice();
    var fx = "";   /* 세부 — 흐름 · 중요도 설명 · 거르기(2026-12-30 업무파악 단순화 — 첫 화면은 누구 차례 · 프로젝트 묶음, 거르는 중이면 펼침) */
    var stc = function (k) { return list.filter(function (t) { var s2 = stLive(t); return (k === "all" || (k === "open" ? s2 !== "done" && s2 !== "hold" : s2 === k)) && prOk(t) && crOk(t) && l3Ok(t); }).length; };
    var prc = function (k) { return list.filter(function (t) { return stOk(t) && crOk(t) && l3Ok(t) && (k === "all" || (prioOf(t) || "none") === k); }).length; };
    var crc = function (k) { return list.filter(function (t) { return stOk(t) && prOk(t) && l3Ok(t) && crOk(t, k); }).length; };
    fx += statusFlow(list) + prioLegend();
    fx += l3Bar(function (k) { return list.filter(function (t) { return stOk(t) && prOk(t) && crOk(t) && l3Ok(t, k); }).length; }).replace("열린 태스크 수", "아래 거르기에 맞는 태스크 수");
    fx += '<div class="chips" role="group" aria-label="상태로 거르기">' + [["open", "열린 것"], ["doing", "진행"], ["todo", "다음"], ["wait", "기다림"], ["hold", "보류"], ["done", "끝"], ["all", "전부"]].map(function (x) { return '<button class="chip" data-act="tkfilter" data-st="' + x[0] + '" aria-pressed="' + (st === x[0]) + '">' + x[1] + " " + stc(x[0]) + "</button>"; }).join("") + "</div>";
    fx += '<div class="chips" role="group" aria-label="중요·급함으로 거르기">' + [["all", "A~D 전부"], ["A", "A"], ["B", "B"], ["C", "C"], ["D", "D"], ["none", "안 정함"]].map(function (x) { return '<button class="chip" data-act="tkfilter" data-pr="' + x[0] + '" aria-pressed="' + (pr === x[0]) + '">' + x[1] + " " + prc(x[0]) + "</button>"; }).join("") + "</div>";
    fx += '<div class="chips crchips" role="group" aria-label="완료 기준으로 거르기 — 열린 일만">' + CR_F.map(function (x) { return '<button class="chip" data-act="tkfilter" data-cr="' + x[0] + '" aria-pressed="' + (cr === x[0]) + '">' + x[1] + " " + crc(x[0]) + "</button>"; }).join("") + "</div>";
    var l3c = l3Cur(), crNote = (l3c ? " · L3 「" + (l3c === L3.OUT ? "L3 밖" : l3c) + "」만" : "") + (cr === "all" ? "" : " · 완료 기준 「" + CR_F.filter(function (x) { return x[0] === cr; })[0][1] + "」(열린 일만" + (cr === "full" ? " — 다 채워도 자동으로 끝내지 않아요, 결과를 확인했으면 「처리함」으로 맞춰요" : "") + ")" + (!S.pw && !S.pwErr ? " · 작업실 기록을 읽는 중이라 수가 바뀔 수 있어요" : ""));
    h += '<details class="wt-fx"' + (st !== "open" || pr !== "all" || cr !== "all" || l3Cur() ? " open" : "") + '><summary>상태 · 중요도 필터 ▾</summary>' + fx + "</details>";
    h += '<p class="small muted">' + shown.length + "개 보임 · 전체 " + list.length + "개" + esc(crNote) + "</p>";
    if (!shown.length) return h + '<div class="card"><p class="small muted">이 조건에 맞는 태스크가 없어요 — 위 칩에서 「열린 것」 · 「A~D 전부」' + (cr !== "all" ? " · 「기준 전부」" : "") + (l3Cur() ? " · L3 「전체」" : "") + "로 바꿔 보세요.</p></div>";
    var wide = !(st === "open" || st === "all") || pr !== "all" || cr !== "all", g = groupsOf(shown), depth = {};
    projTree().forEach(function (x) { depth[x.p.name] = x; });
    var hasM = g.names.some(function (n) { return depth[n] && missionsOf(n).length; });
    h += foldAllBar(viewSeg(hasM));
    var archNs = g.names.filter(function (n) { return depth[n] && depth[n].a && (g.by[n] || []).length; });
    if (archNs.length) { var archOpen = archNs.reduce(function (a, n) { return a + g.by[n].filter(function (t) { return olStOk(t, "open"); }).length; }, 0); }
    g.names.forEach(function (n) {
      var ts = g.by[n] || []; if (!ts.length) return;
      var o = bySt(ts), real = !!depth[n], solo = isSoloG(n), arch = real && depth[n].a, lead = o.doing[0] ? "▶ " + o.doing[0].title : o.todo[0] ? "→ " + o.todo[0].title : "";
      if (arch && n === archNs[0]) h += '<p class="small muted tk-arch-h">🗄 보관한 허브 ' + archNs.length + "개" + (archOpen ? " · 열린 일 " + archOpen : "") + " — 뒤로 접어 둬요(자동 순위 밖)</p>";
      var head = (real && depth[n].d ? '<span class="small muted">↳ ' + esc(depth[n].p.parent) + " 아래</span>" : "") + '<span class="pn">' + esc(grpLabel(n)) + "</span>" + (real && l3D() ? '<span class="l3tags">' + l3Tag(n) + "</span>" : "") + stPills(o) + (lead ? '<span class="small muted tkg-lead">' + esc(clip(noT(lead), 70)) + "</span>" : "");
      var body = (real ? '<p class="small"><a href="#work/p/' + esc(encodeURIComponent(n)) + '">이 허브 자세히 →</a></p>' : solo ? '<p class="small muted">' + SOLO_NOTE + '</p><p class="small"><a href="#work/p/' + esc(encodeURIComponent(n)) + '">단독 태스크 자세히 · 오늘 고르기 →</a></p>' : '<p class="small muted">' + MISC_NOTE + "</p>") + (real && misView() && missionsOf(n).length ? misSecs(n, ts, wide, { noProj: true }) : stSecs(n, o, wide, { noProj: true }));
      h += foldHtml("tkg:" + n, head, body, { open: wide || (!arch && o.doing.length > 0), cls: "pcard tkgrp" + (real ? (arch ? " tkarch" : "") : solo ? " tksolo" : " tkx") });
    });
    return h;
  }
  function viewProj2(name) {
    var sp = projMain().filter(function (p) { return p.name === name; })[0] || { name: name, deliverable: isSoloG(name) ? SOLO_NOTE : isMiscG(name) ? MISC_NOTE : "" };
    var list = tasksAll().filter(function (t) { return t.group === name; }), f = flowOf(list), P = projByExact(name);
    var real = projMain().some(function (p) { return p.name === name; }), pk = "p:" + name, solo = isSoloG(name);
    var h = '<div class="row"><a class="btn quiet" href="#work">← 단계별 보기</a></div>' + headView(esc(grpLabel(name)), esc(sp.deliverable || ""), real ? '<button class="btn" data-act="chatproj" data-name="' + esc(name) + '">이 허브 묻기</button>' : "");
    if (real) {
      h += '<div class="row pj-go"><button class="btn primary" data-act="t3open" data-k="' + esc(pk) + '" aria-expanded="' + (S.t3Open === pk) + '">🧵 T3 Code와 함께하기</button><a class="btn" href="#work/pw/p/' + esc(encodeURIComponent(name)) + '">프로젝트 작업실에서 진행 →</a>' + myBtn("p", name, "", name, l3Name(name) ? "🧭 " + l3Name(name) : "") + t3Sent(pk) + "</div>" + myMsgAt(myId("p", name, ""));
      if (S.t3Open === pk) h += t3Panel(t3ItProj(sp));
    }
    var l3k = real ? l3Name(name) : "", l3i = l3k && L3.info(l3D(), l3k);
    if (real && l3D()) h += '<p class="small l3line"><span class="muted">이 허브가 속한 L3 프로젝트</span> <span class="l3tags">' + l3Tag(name, "big") + "</span>" + (l3i ? ' <span class="muted">' + esc((l3D().period ? l3D().period + " · " : "") + (l3i.goal || "")) + "</span>" : "") + "</p>";
    h += '<section class="card pdet"><div class="pc-h">' + ringHtml(f.pct, f.all ? f.pct + "%" : "–", f.all ? f.done.length + "/" + f.all + " 끝" : "", "끝낸 태스크 " + f.done.length + " / " + f.all) + '<div class="pc-tt">' + (sp.parent ? '<span class="small muted">🧭 ' + esc(sp.parent) + " 아래</span>" : "") +
      (sp.metrics || []).map(function (x) { var r = pct(x.start, x.now, x.goal); return '<div class="pc-met"><span class="small muted">' + esc(x.label) + '</span><span class="num small">' + fmt(x.now, x.unit) + ' <span class="muted">/ ' + fmt(x.goal, x.unit) + "</span></span><div class=\"meter\"><i style=\"width:" + r + '%"></i></div></div>'; }).join("") + "</div></div>" + dotsHtml(f);
    if (sp.milestones && sp.milestones.length) h += '<ol class="msflow" aria-label="마일스톤">' + sp.milestones.map(function (s, i) { return '<li class="' + (s.done ? "ms-done" : s.doing ? "ms-doing" : "") + '"><span class="ms-dot" aria-hidden="true"></span><span class="small">M' + (i + 1) + " " + esc(s.label) + (s.done ? " ✓" : s.doing ? " · 진행" : "") + "</span></li>"; }).join("") + "</ol>";
    h += "</section>" + (real || solo ? dayPrjAddBox(name) : "") + prioLegend() + prioNotice();   /* ＋ 이 프로젝트 할 일 (2026-12-27 · home-day.js dayPrjAddBox) */
    if (f.all) {
      var hasM = real && missionsOf(name).length > 0, secs = hasM && misView() ? misSecs(name, list, false, { noProj: true }) : stSecs(name, f, false, { noProj: true });
      h += '<section class="card tksum"><div class="progress-row"><h2>태스크 ' + f.all + (hasM && misCount(name, list) ? ' <span class="small muted">· 미션 ' + misCount(name, list) + "</span>" : "") + '</h2><span class="small muted">줄을 누르면 자세히 · 조작</span></div>' + stPills(f, true) +
        (real || solo ? dayPkSection(name, list) : "") + (S.dpk && S.dpk.proj === name ? "" : foldAllBar(viewSeg(hasM)) + secs) + "</section>";
    }
    else h += '<div class="card"><p class="small muted">' + (S.projLoaded ? "이 프로젝트에 걸린 태스크가 아직 없어요." : "태스크를 불러오는 중이에요…") + "</p></div>";
    return h + projDocs(P);
  }

  /* ---------- 멈춘 프로젝트 (2026-12-19 동욱 「진행이 안 되는 부분」) ----------
     판정은 STALL.judge(src/home-stall.js) — 볼트 프로젝트 목록의 진짜 프로젝트만, 상태는 stLive. 칸은 단계별 보기 맨 위(id work-stall, 옛 #work/tree 로 오면 펼침 · 아니면 접힘),
     단계별 보기의 그 프로젝트 줄에 「⚠ 멈춤」, 오늘 탭엔 한 줄 알림(→ #work/tree). */
  function stallAll() {
    if (typeof STALL === "undefined") return [];
    var g = groupsOf(tasksAll());
    /* 볼트에서 보관한 프로젝트는 멈춤이 아니라 일부러 쉰 것 — 빼고 판정 */
    return STALL.judge(projTree().filter(function (x) { return !x.a; }).map(function (x) { return { name: x.p.name, tasks: (g.by[x.p.name] || []).map(function (t) { return { st: stLive(t), due: t.due, doneAt: t.doneAt }; }) }; }), TODAY);
  }
  function stallCard(open) {
    var L = stallAll(); if (!L.length) return "";
    var body = '<p class="small muted">진행 중인 일 · 기한 · 최근 끝낸 날로 골랐어요. 누르면 그 허브 자세히로 가요.</p><ul class="stl">' + L.map(function (x) {
      return '<li><a class="stl-a" href="#work/p/' + esc(encodeURIComponent(x.name)) + '"><b>' + esc(x.name) + '</b><span class="small">' + esc(x.line) + "</span></a></li>";
    }).join("") + "</ul>";
    return '<section class="card fcard stallbox" id="work-stall">' + foldHtml("wStall", '⚠ 멈춘 허브 <span class="pill warn">' + L.length + "</span>", body, { flat: true, open: !!open }) + "</section>";
  }
  function stallJump() {   /* #work/tree 로 왔을 때 처음 한 번 — 멈춘 허브 칸으로(지난 스크롤 위치 복원보다 먼저) */
    var sig = location.hash; if (S.stallSeen === sig) return; S.stallSeen = sig;
    setTimeout(function () {
      if (location.hash !== sig) return;
      dayStopRestore();
      var el = document.getElementById("work-stall"); if (!el) return;
      el.scrollIntoView({ block: "start" }); var hb = el.querySelector(".fhead"); if (hb) try { hb.focus({ preventScroll: true }); } catch (e) {}
    }, 60);
  }
  function stallLine() {   /* 오늘 탭 한 줄 알림 */
    var n = stallAll().length;
    return n ? '<p class="stall-note small"><a href="#work/tree">⚠ 멈춘 허브 ' + n + "개 — 이유 보기 →</a></p>" : "";
  }
  /* ---------- 🧭 단계별 보기 (#work) — L3 → 프로젝트 → 🎯 미션 → 태스크, 펼치기 · 접기 (2026-12-20 동욱 「지도와 한눈에라는 부분을 없애고 … L3와 이제 프로젝트와 미션과 테스크가
     이제 펼치기 접기로 … 그 영역들을 내 앱이나 오늘 할 일로 바로 추가할 수 있게 버튼도 … 옆에 해놨던 그 부분은 중요도나 일에 분류에 따라서 내가 바로바로 클릭해서 볼 수 있게」).
     · 차례는 그대로: L3 는 Purpose 표 차례(L3.keys), 프로젝트는 projTree()(정본 차례 · 하위는 위 프로젝트 바로 뒤), 미션은 허브 「## 미션」 차례, 태스크는 진행 › 다음 › 보류 › 끝 안에서 tSort.
       L3 가 없는 프로젝트 · 단독 · 미분류는 「L3 밖」, 보관 프로젝트는 맨 뒤 「보관한 허브」(처음 접힘). L3 자료(snapshot/main.l3)가 없으면 L3 층 없이 허브부터.
       2026-12-20 정정: L3 자료가 있으면 허브 층을 없애고 L1 → L2 → L3 프로젝트 → 미션 → 태스크(아래 olL3Tree). 이 머리글의 「프로젝트」 칸(pNode)은 L3 자료가 없을 때만 쓴다.
     · 바로 보기: 중요도 · 프로젝트. 옆 거르기(좁은 화면은 아래): 상태 / 분류(미션 안 · 미션 없음 · 단독 · 미분류 · 보관). 빼기만 하고 차례는 그대로.
       칩 수는 다른 거르기를 건 채 그 칩을 누르면 남을 수(앱 규칙 25). 값은 S.olF { pr, st, kd } · L3 는 모든 태스크와 같은 S.l3sel — 이 창(ANAV.state)에 남는다.
     · 접기 열쇠 ol:l3:<L3> · ol:p:<프로젝트> · ol:m:<프로젝트>:<미션|__none> · ol:arch (S.thOpen — 다시 그려도 · 다른 앱 다녀와도 그대로).
       처음엔 L3 만 펼침, 프로젝트를 펴면 진행 있는 미션(없으면 첫 열린 미션)이 펴져 있다. 중요도 · 상태 · 분류를 걸면 걸린 칸을 다 펴고, 바꾸면 ol: 열쇠를 지워 그 거르기의 처음 모양으로.
     · 칸을 펴면 맨 위 한 줄: 📅 오늘에 추가(그 아래 진행 · 다음 태스크를 골라 오늘 계획에 — home-day.js dayPk 한 길, 이미 오늘에 있는 일 · 보류 · 끝은 못 고름) ·
       ☆ 내 앱에 추가(앱 모음 「내 바로가기」 — home-myapps.js) · 자세히. 태스크 줄은 모든 태스크와 같은 taskRow(＋ 오늘 · 열면 앱으로 · T3 · A~D · ☆ 내 앱). ---------- */
  var OL_PR = [["all", "전부"], ["A", "A"], ["B", "B"], ["C", "C"], ["D", "D"], ["none", "안 정함"]];
  var OL_ST = [["open", "열린 것"], ["doing", "진행"], ["todo", "다음"], ["wait", "기다림"], ["hold", "보류"], ["done", "끝"], ["all", "전부"]];
  var OL_KD = [["all", "전부"], ["mis", "🎯 미션 안"], ["nomis", "📎 미션 없음"], ["solo", "📌 단독"], ["misc", "🗂 미분류"], ["arch", "🗄 보관"]];
  var OL_DEF = { pr: "all", st: "open", kd: "all" };
  function olF() { var f = S.olF || {}, o = {}; Object.keys(OL_DEF).forEach(function (k) { o[k] = f[k] || OL_DEF[k]; }); return o; }
  function olWide(f) { return f.pr !== "all" || f.st !== "open" || f.kd !== "all"; }   /* 칸을 다 펼 거르기(L3 는 칸만 좁히므로 빼고) */
  function olKind(t) { return isSoloG(t.group) ? "solo" : !isRealProj(t.group) ? "misc" : archOf(t.group) ? "arch" : missionOf(t) ? "mis" : "nomis"; }
  function olStOk(t, v) { var s = stLive(t); return v === "all" || (v === "open" ? s !== "done" && s !== "hold" : s === v); }
  function olOk(t, f, skip) {   /* skip — 그 칸은 빼고 본다(칩 수) */
    return (skip === "st" || olStOk(t, f.st)) && (skip === "pr" || f.pr === "all" || (prioOf(t) || "none") === f.pr) &&
      (skip === "kd" || f.kd === "all" || olKind(t) === f.kd) && (skip === "l3" || !l3Cur() || l3SlotG(t.group) === l3Cur());
  }
  function olKey(kind, a, b) { return "ol:" + kind + ":" + a + (b != null ? ":" + b : ""); }
  function olId(k) { return "ol" + tid(k).slice(2); }
  function olOpenable(arr) { return arr.filter(function (t) { var s = stLive(t); return s === "doing" || s === "todo"; }).length; }   /* 오늘에 고를 수 있는(진행 · 다음) 수 — 거르기와 무관 */
  function olSide(list, f) {
    var cnt = function (skip, test) { return list.filter(function (t) { return olOk(t, f, skip) && test(t); }).length; };
    var row = function (lbl, aria, grp, options, matches) {
      var chips = options.map(function (x) {
        var n = cnt(grp, function (t) { return matches(t, x[0]); }), on = f[grp] === x[0];
        if (grp === "kd" && x[0] !== "all" && !on && !n) return "";
        return '<button type="button" class="chip" data-act="olf" data-g="' + grp + '" data-v="' + x[0] + '" aria-pressed="' + on + '">' + x[1] + ' <span class="num">' + n + "</span></button>";
      }).join("");
      return '<div class="ol-fg"><span class="ol-fl small">' + lbl + '</span><div class="chips ol-chips" role="group" aria-label="' + aria + '">' + chips + "</div></div>";
    };
    return '<aside class="card ol-side" id="ol-side" aria-label="상태와 분류로 거르기"><p class="ol-sh">🔎 거르기</p>' +
      row("상태", "상태로 거르기", "st", OL_ST, olStOk) +
      row("분류", "일 분류로 거르기", "kd", OL_KD, function (t, k) { return k === "all" || olKind(t) === k; }) + "</aside>";
  }
  /* ---------- 📌 바로 보기 — 단계별 보기 맨 위 (2026-12-27 동욱 「프로젝트와 미션, 태스크 이것들이 직관적으로 보일 수 있게 프로젝트 칸을 좀 더 지정 … 중요도나 그런 부분들을
     바로 체크해서 바로 볼 수 있게 … A, B, C, D와 프로젝트 뭐 이런 걸 누르면 그에 맞게 뜰 수 있는 그런 칸도 기존에 있던 대로」).
     · 중요도 칩과 프로젝트 칸은 여기 한 곳에만 둔다. 옆의 상태·분류와 조합한다.
     · 프로젝트 칸(L3 모드만 — 정의문 L3 표 한 줄 = 프로젝트): 「전체」 + L3 마다 + 「L3 밖」(걸린 일이 있을 때). 누르면 그 L3 만(다시 누르면 전체).
       큰 수 = 현재 상태·중요도·분류에 맞는 일(프로젝트 선택만 제외), 막대 = 그 L3 의 전체 태스크 끝 수(거르기 무관).
     · 프로젝트를 고르면 그 아래 「미션별 남은 일」 줄 — 미션마다 남은 수 · 끝 수, 누르면 그 미션 칸으로(#work/m/<허브>/<미션> — olAt 이 펴고 그 자리로).
     · ✎ 중요도 바로 정하기(S.olPq · 이 창에서만): 켜면 단계별 보기 태스크 줄마다 A~D 단추가 줄 아래에 — tkprio · setPrio 한 길(같은 칸 다시 누르면 자동으로).
       거르는 중에 바꿔 그 줄이 지금 보기에서 빠지면 맨 위에 한 줄 + 되돌리기(S.olPqMsg). ---------- */
  function olCountLabel(f) {
    var priority = f.pr === "all" ? "" : f.pr === "none" ? "중요도 안 정한 " : f.pr + " ";
    var labels = { open: "남은 일", doing: "진행 중인 일", todo: "다음 일", wait: "기다리는 일", hold: "보류한 일", done: "끝낸 일", all: "전체 일" };
    return priority + labels[f.st];
  }
  function olMisSum(k, list, f) {   /* 고른 L3 의 미션별 일 — 허브 차례 › 미션 차례 › 보관 미션 › 미션 없이 */
    var hubs = projTree().filter(function (x) { return !x.a && l3SlotG(x.p.name) === k; }).map(function (x) { return x.p.name; });
    if (k === L3.OUT) groupsOf(list).names.forEach(function (n) { if (!isRealProj(n) && hubs.indexOf(n) < 0) hubs.push(n); });
    var rows = [];
    hubs.forEach(function (n) {
      var all = list.filter(function (t) { return t.group === n; }); if (!all.length) return;
      var real = isRealProj(n), order = (real ? missionsOf(n).map(function (m) { return m.name; }).concat(archMissionsOf(n).map(function (m) { return ARCH_M + m.name; })) : []).concat([""]), by = {};
      all.forEach(function (t) { var s = misSlot(t); (by[s] = by[s] || []).push(t); });
      order.forEach(function (s) {
        var ts = by[s]; if (!ts || !ts.length) return;
        var matched = ts.filter(function (t) { return olOk(t, f, "l3"); }).length, done = ts.filter(function (t) { return stLive(t) === "done"; }).length;
        if (!matched) return;
        var nm = s === "" ? (real ? "📎 " + NO_MIS : isSoloG(n) ? "📌 " + grpLabel(n) : "🗂 " + n) : s.indexOf(ARCH_M) === 0 ? "🗄 " + s.slice(ARCH_M.length) : "🎯 " + s;
        rows.push({ href: "#work/m/" + encodeURIComponent(n) + "/" + encodeURIComponent(s === "" ? "__none" : s), nm: nm, hub: real && n !== k ? n : "", matched: matched, done: done, all: ts.length });
      });
    });
    return rows;
  }
  function olQuick(list, f) {
    var d = l3D(), cur = l3Cur(), label = olCountLabel(f), w = S.db && !S.readOnly;
    var cntPr = function (k) { return list.filter(function (t) { return olOk(t, f, "pr") && (k === "all" || (prioOf(t) || "none") === k); }).length; };
    var h = '<section class="card ol-quick" id="ol-quick" aria-label="바로 보기 — 중요도 · 프로젝트"><div class="ol-qh"><b>📌 바로 보기</b>' +
      '<button type="button" class="btn quiet ol-pqt" data-act="olpq" aria-pressed="' + !!S.olPq + '"' + (w ? "" : ' disabled title="읽기 전용 — 연결되면 정할 수 있어요"') + ">✎ 중요도 바로 정하기 · " + (S.olPq ? "켜짐" : "꺼짐") + "</button></div>";
    h += '<div class="ol-fg ol-qpr"><span class="ol-fl small">중요도</span><div class="chips ol-chips" role="group" aria-label="중요도로 바로 보기">' + OL_PR.map(function (x) {
      var k = x[0], lbl = k === "all" ? "전체" : k === "none" ? x[1] : '<b class="pq-k pq-' + k + '">' + k + "</b>", n = cntPr(k);
      return '<button type="button" class="chip" data-act="olf" data-g="pr" data-v="' + k + '" aria-pressed="' + (f.pr === k) + '" aria-label="' + esc((PRIO[k] ? k + " " + PRIO[k] : "중요도 " + (k === "all" ? "전체" : x[1])) + " " + n + "개") + '">' + lbl + ' <span class="num">' + n + "</span></button>";
    }).join("") + "</div></div>";
    if (d) {
      var ks = L3.keys(d), slotOf = function (t) { return l3SlotG(t.group); };
      var outAll = list.filter(function (t) { return slotOf(t) === L3.OUT; });
      if (outAll.length || cur === L3.OUT) ks = ks.concat([L3.OUT]);
      var card = function (k) {
        var mine = k === "" ? list : list.filter(function (t) { return slotOf(t) === k; }), matched = mine.filter(function (t) { return olOk(t, f, "l3"); }), fl = flowOf(matched);
        var done = mine.filter(function (t) { return stLive(t) === "done"; }).length, pct = mine.length ? Math.round(done / mine.length * 100) : 0;
        var inf = k && k !== L3.OUT ? L3.info(d, k) : null, nm = k === "" ? "전체 프로젝트" : k === L3.OUT ? "L3 밖" : k;
        var nMis = 0; if (k !== "") projTree().forEach(function (x) { if (!x.a && slotOf({ group: x.p.name }) === k) nMis += missionsOf(x.p.name).length; });
        var nx = fl.now || fl.next, on = cur === k;
        return '<button type="button" class="ol-pc' + (on ? " on" : "") + (matched.length ? "" : " zero") + '" data-act="l3f" data-v="' + esc(k) + '" aria-pressed="' + on + '" aria-label="' + esc(nm + " — " + label + " " + matched.length + "개 · 전체 끝 " + done + "/" + mine.length) + '">' +
          '<span class="ol-pcn">' + (k === "" ? "🗂 " : k === L3.OUT ? "🗂 " : "🧭 ") + esc(nm) + "</span>" +
          (inf && inf.goal ? '<span class="ol-pcg small muted">' + esc(inf.goal) + "</span>" : k === "" ? '<span class="ol-pcg small muted">모든 L3 프로젝트 · 단독 일</span>' : k === L3.OUT ? '<span class="ol-pcg small muted">L3 가 없는 허브 · 단독 태스크</span>' : "") +
          '<span class="ol-pcl"><b class="num">' + matched.length + '</b> <span class="small">' + esc(label) + "</span>" + (nMis ? ' <span class="small muted">· 미션 ' + nMis + "</span>" : "") + "</span>" +
          (fl.open && (f.st === "open" || f.st === "all") ? '<span class="ol-pcs small muted">' + ["doing", "todo", "wait", "hold"].filter(function (s) { return fl[s].length; }).map(function (s) { return ST_HEAD[s].replace(/^\S+\s/, "") + " " + fl[s].length; }).join(" · ") + "</span>" : "") +
          '<span class="ol-pcb"><span class="meter ol-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span><span class="small muted num">전체 끝 ' + done + "/" + mine.length + "</span></span>" +
          (nx ? '<span class="ol-pcx small"><b>' + (nx === fl.now ? "▶ 지금" : "→ 다음") + (prioOf(nx) ? " " + prioOf(nx) : "") + "</b> " + esc(noT(nx.title)) + "</span>" : "") + "</button>";
      };
      h += '<div class="ol-fg ol-qpj"><span class="ol-fl small">프로젝트</span><div class="ol-pcs-row" role="group" aria-label="프로젝트(L3)로 바로 보기">' + [""].concat(ks).map(card).join("") + "</div></div>";
      if (cur) {
        var ms = olMisSum(cur, list, f);
        h += '<div class="ol-qms"><p class="small ol-qmh"><b>🎯 ' + esc(cur === L3.OUT ? "L3 밖" : cur) + "</b> 미션별 " + esc(label) + " — 누르면 그 미션 칸으로</p>" + (ms.length ? '<div class="ol-qml">' + ms.map(function (m) {
          return '<a class="ol-qm" href="' + esc(m.href) + '"><span class="ol-qmn">' + esc(m.nm) + (m.hub ? ' <span class="small muted">📁 ' + esc(m.hub) + "</span>" : "") + '</span><span class="small num"><b>' + m.matched + "</b>" + (f.st === "open" ? " 남음 · 끝 " + m.done + "/" + m.all : "개") + "</span></a>";
        }).join("") + "</div>" : '<p class="small muted">이 조건에 맞는 미션이 없어요.</p>') + "</div>";
      }
    }
    if (S.olPqMsg && !olPqLive(S.olPqMsg)) S.olPqMsg = null;
    var M = S.olPqMsg && S.olPqMsg.sig === olPqSig() ? S.olPqMsg : null;
    h += (S.olPq ? '<p class="small muted ol-qft">✎ 아래 태스크 줄마다 A~D — 누르면 바로 저장 · 같은 칸을 다시 누르면 자동으로 · 거른 보기는 바로 바뀌어요</p>' : "") +
      (M ? '<p class="dq-msg ol-pqmsg small" role="status">「' + esc(M.title) + "」 → " + esc(M.to || "자동") + " · 지금 보기(" + esc(M.view) + ")에서 빠졌어요" + (M.undo ? ' <button type="button" class="btn quiet" data-act="olpqundo">되돌리기</button>' : "") + "</p>" : "") +
      (S.olPq && S.prioMsg ? prioNotice() : "");   /* ✎ 켠 채 저장이 실패하면 여기서도 알림(단계별 보기엔 다른 알림 자리가 없음) */
    return h + "</section>";
  }
  function olPqSig() { var f = olF(); return f.pr + "|" + f.st + "|" + f.kd + "|" + l3Cur(); }
  /* 되돌리기 알림이 아직 맞는지 — 그 뒤 다른 화면에서 다시 바꿨거나(값 · 쓴 시각이 다름) 저장이 실패해 되돌아갔으면 낡은 알림이라 버린다(낡은 「바꾸기 전」 값으로 새 값을 덮지 않게) */
  function olPqLive(M) {
    if (!M) return false;
    var t = tasksAll().filter(function (x) { return x.key === M.key; })[0];
    return !!t && !S.prioBad[M.key] && prioManual(t) === (M.to || "") && ((S.prio && S.prio.at) || {})[M.key] === M.at;
  }
  /* 프로젝트 칸 줄(.ol-pcs-row)은 폰에서 옆으로 민다 — 다시 그려도(중요도 바꾸기 · 저장 뒤) 민 자리를 두고, 고른 칸이 바뀌었거나 고른 칸이 다 보이던 중이면 그 칸 전체가 줄 안에 보이게.
     줄의 scrollLeft 만 바꾼다(scrollIntoView 는 화면 세로까지 움직여서 쓰지 않음). 컴퓨터(줄이 접혀 넘침 없음)는 할 일 없음 (2026-12-27 — 끝 칸을 고르면 0으로 돌아가 사라지던 것) */
  function olRowVis(row, on) { var a = row.getBoundingClientRect(), b = on.getBoundingClientRect(); return b.left >= a.left - 0.5 && b.right <= a.right + 0.5; }
  function olRowSave(root) {
    var row = root.querySelector(".ol-pcs-row"); if (!row) return null;
    var on = row.querySelector(".ol-pc.on");
    return { left: row.scrollLeft, sel: on ? on.getAttribute("data-v") : null, vis: !!on && olRowVis(row, on) };
  }
  function olRowRestore(root, was) {
    var row = root.querySelector(".ol-pcs-row"); if (!row || row.scrollWidth <= row.clientWidth) return;
    var on = row.querySelector(".ol-pc.on"), sel = on ? on.getAttribute("data-v") : null;
    if (was) row.scrollLeft = was.left;
    if (!on || (was && was.sel === sel && !was.vis)) return;   /* 고른 칸을 일부러 밀어 둔 채면 그 자리 그대로 */
    var a = row.getBoundingClientRect(), b = on.getBoundingClientRect(), pad = 4;
    if (b.left < a.left || b.width > a.width) row.scrollLeft += b.left - a.left - pad;
    else if (b.right > a.right) row.scrollLeft += b.right - a.right + pad;
  }
  function pqMini(t) {   /* ✎ 켜졌을 때 줄 아래 A~D — prioBtns 와 같은 값 · 같은 단추 동작(tkprio), 근거 글 · 자동으로 단추 없이 */
    var p = prioManual(t), a = prioAuto(t), sv = S.prioSaving[t.key], ok = S.prioDone[t.key], w = S.db && !S.readOnly;
    return '<div class="pq pq-mini" role="group" aria-label="' + esc(noT(t.title)) + ' 중요도 바로 정하기">' + PRIO_KEYS.map(function (k) {
      var au = !p && a.p === k;
      return '<button type="button" class="pq-b pq-' + k + (au ? " pq-auto" : "") + '" data-act="tkprio" data-k="' + esc(t.key) + '" data-v="' + k + '" aria-pressed="' + (p === k) + '" aria-label="' + k + " " + PRIO[k] + (p === k ? " (직접 정함 — 다시 누르면 자동으로)" : au ? " (자동)" : "") + '"' + (w ? "" : " disabled") + ">" + k + "</button>";
    }).join("") + '<span class="pq-st small muted" aria-live="polite">' + (sv ? "저장 중…" : ok ? "저장됨 ✓" : p ? "직접 정함" : a.p ? "자동 " + a.p : "안 정함") + "</span></div>";
  }
  /* 펴진 칸 맨 위 한 줄 — 자세히 · 📅 오늘에 추가 · ☆ 내 앱에 추가 + 고르기 칸(열렸으면) + 알림 */
  function olActs(sc, o) {
    var key = dpkKey(sc), w = S.db && !S.readOnly, pick = !!(S.dpk && S.dpk.proj === key), M = S.dpkMsg && S.dpkMsg.proj === key ? S.dpkMsg : null, myk = myScope(sc);
    var h = '<div class="row ol-acts">' + (o.go ? '<a class="btn quiet" href="' + esc(o.go) + '">' + o.goTx + "</a>" : "") +
      (o.cand ? '<button type="button" class="btn ol-day" data-act="daypkopen" data-key="' + esc(key) + '" data-sc="' + sc.kind + '" data-v="' + esc(sc.p || "") + '" data-l3="' + esc(sc.l3 || "") + '" data-m="' + esc(sc.m || "") + '" data-lbl="' + esc(o.label) + '" aria-expanded="' + pick + '"' + (w ? "" : " disabled") + ">담기</button>" : '<span class="small muted ol-none">오늘에 담을 진행 · 다음 일이 없어요</span>') +
      (o.noMy ? "" : myBtn(myk.kind, myk.a, myk.b, o.label, o.sub)) + "</div>" + (o.noMy ? "" : myMsgAt(myId(myk.kind, myk.a, myk.b)));   /* noMy — 보관 미션 칸(내 바로가기 자리 주소가 없음) */
    if (M) h += '<p class="dq-msg dpk-msg' + (M.err ? " err" : "") + '" role="status">' + esc(M.t) + (M.undo && S.dayUndo === M.undo ? ' <button type="button" class="btn quiet" data-act="daypkundo">되돌리기</button>' : "") + (!M.err ? ' <a href="#today/run">오늘 보기 →</a>' : "") + "</p>";
    return h + (pick ? dayPkHtml(S.dpk) : "");
  }
  function olPicking(sc) { return !!(S.dpk && S.dpk.proj === dpkKey(sc)); }
  /* 칸 하나 — 접기(.fold) 머리 단추 + 펴면 속. 머리는 단추라 안에 다른 단추를 넣지 않는다(할 일 단추는 속 맨 위 한 줄) */
  var OL_NOTE = null;   /* 바로가기 안내 — 그리는 동안만: 그 칸이 그려지면 칸 속 맨 위에(스크롤해도 보이게), 못 그리면 화면 맨 위에 */
  function olNoteHtml(t) { return '<p class="notice small ol-atnote" role="status">' + esc(t) + ' <button type="button" class="linkish" data-act="olatnoteok">알겠어요</button></p>'; }
  function olNode(key, head, body, o) {
    var on = foldOpen(key, o.open), id = olId(key);
    if (OL_NOTE && !OL_NOTE.used && OL_NOTE.k === key) { OL_NOTE.used = true; body = olNoteHtml(OL_NOTE.t) + body; }
    return '<div class="fold ol-n ol-' + o.lv + (o.cls ? " " + o.cls : "") + (on ? " open" : "") + '" id="' + id + '"' + (o.indent ? ' style="margin-left:' + o.indent + 'px"' : "") + '><button type="button" class="fhead" data-act="fold" data-k="' + esc(key) + '" aria-expanded="' + on + '" aria-controls="' + id + '-b"><span class="ft">' + head + '</span><span class="fx">' + (on ? "접기 ▴" : "펼치기 ▾") + '</span></button><div class="fbody" id="' + id + '-b"><div class="fin">' + lzBody(on, function () { return body; }, "ol") + "</div></div></div>";
  }
  function olTasks(ts) { return '<div class="tklist">' + misOrder(ts).map(function (t) { return taskRow(t, { noProj: true, st: true, pq: !!S.olPq }); }).join("") + "</div>"; }
  function olPick(f) {   /* 칸 머리 한 줄 — 지금(진행) 없으면 다음. C · D 는 올리지 않는다(지금 · 다음 추천과 같은 셈) */
    var nx = f.now || f.next;
    if (nx) return '<span class="small ol-sub"><b>' + (nx === f.now ? "▶ 지금" : "→ 다음") + (prioOf(nx) ? " " + prioOf(nx) : "") + "</b> " + esc(noT(nx.title)) + "</span>";
    return f.back ? '<span class="small muted ol-sub">C · D 로 뒤로 둔 일 ' + f.back + "개만 남았어요</span>" : f.wait.length ? '<span class="small muted ol-sub">기다림 ' + f.wait.length + '개</span>' : f.hold.length ? '<span class="small muted ol-sub">열린 일은 보류만 남았어요</span>' : "";
  }
  /* 미션 칸들 — 지금 거르기에 걸린 태스크가 있는 미션만, 다 끝낸 미션은 수만 */
  function olMissions(n, ts, all, wide, f) {
    var ms = missionsOf(n), G = MISSION.group(ms, ts), GA = MISSION.group(ms, all);
    var gs = G.groups.concat(G.none.length ? [{ name: "", tasks: G.none, none: true }] : []).filter(function (q) { return q.tasks.length; });
    var h = gs.map(function (q) {
      var mAll = q.none ? GA.none : ((GA.groups.filter(function (z) { return z.name === q.name; })[0] || {}).tasks || q.tasks), mo = bySt(q.tasks), ma = bySt(mAll);
      var sc = { kind: "m", p: n, m: q.none ? "" : q.name }, lbl = q.none ? NO_MIS : q.name, crs = q.none ? "" : misCourse(n, q.name);
      var head = '<span class="ol-hd"><b class="ol-name">' + (q.none ? "📎 " + NO_MIS : "🎯 " + esc(q.name)) + "</b>" + crsTag(crs) + '<span class="pill">' + ma.done.length + "/" + mAll.length + " 끝</span>" + stPills(mo) + (typeof learnMisPill === "function" ? learnMisPill(n, q.none ? "" : q.name, false, mAll) : "") + "</span>" + olPick(flowOf(q.tasks));
      var body = olActs(sc, { label: lbl, sub: grpLabel(n), cand: olOpenable(mAll) }) + (crs ? '<p class="small ol-note">' + crsLink(crs) + "</p>" : "") + (typeof learnMisFoldFor === "function" ? learnMisFoldFor(n, q.none ? "" : q.name, false, mAll) : "") + (olPicking(sc) ? "" : olTasks(q.tasks));
      return olNode(olKey("m", n, q.none ? "__none" : q.name), head, body, { lv: "m", open: wide || olOpenable(q.tasks) > 0, cls: q.none ? "ol-mnone" : "" });   /* 진행 · 다음이 있는 미션은 펼침(2026-12-20 「기본 펼침」) */
    }).join("");
    var gone = f.st === "open" && !wide ? GA.groups.filter(function (z) { return z.tasks.length && !gs.some(function (q) { return !q.none && q.name === z.name; }); }).length : 0;
    return h + (gone ? '<p class="small muted ol-gone">다 끝낸 미션 ' + gone + "개 — 상태 「전부」나 「끝」에서 보여요</p>" : "");
  }
  /* ---------- L3 모드(snapshot/main.l3 있음) — L1 → L2 역할 → L3 프로젝트 → 미션 → 태스크 한 열 (2026-12-20 동욱 「프로젝트는 우리가 L3로 만든 게 프로젝트 … L2 L1까지도 어느 정도 볼 수 있게
     … 그 안에 미션이 있고 미션 안에 태스크 … 일렬로 정리 … 항목별로 확인하는 것보다 더 우선」).
     · 정본 정의문: L3 표의 줄이 곧 프로젝트(「L3 — 진행 중인 프로젝트」). 볼트 31_프로젝트 노트는 그 L3 를 가리키는(l3:) 허브 — 화면에선 칸(층)이 아니라 미션 머리의 꼬리표 「📁 허브」.
       허브 칸과 미션 칸이 겹친 층이 되지 않게 한다. 허브 하나는 자기 「## 미션」 미션들로, 미션에 안 든 태스크(또는 미션 절이 없는 허브)는 「📎 미션 없이 하는 일」 칸 하나로 L3 아래에 바로 선다.
       「미션 없이」 칸은 미션이 아니다 — 「미션」 층 이름표를 달지 않고 L3 머리 「미션 N」 수에서도 뺀다. 볼트에 적혔지만 태스크가 없는 미션은 기본 계층(거르기 없음)에서
       제목 + 「태스크 없음」 한 줄(.ol-mempty · 펼칠 속이 없어 접기 칸이 아님 · 허브 자세히 링크)로 허브의 미션 차례 그대로 선다 — 거르기를 걸면 숨는다.
     · L2 는 L3 표 「어느 역할(L2)에서?」 칸의 첫 번호(L3.l2Of)로만 묶는다 — 번호가 없으면 「L2 미정」, 이름으로 짐작해 잇지 않는다. 뒤 번호(+ …)는 L3 머리에 「돕는 역할」로만.
     · L1 은 한 문장 카드(맨 위), L2 는 칸이 아닌 소제목(이번 분기 L3 가 없는 역할도 한 줄). 펼치기 · 접기 층은 L3 프로젝트 · 미션 둘뿐 — L3 는 처음 펼침, 미션은 진행 · 다음이 있으면 펼침.
     · 열린 일이 없는 허브(태스크 없음 · 다 끝냄)는 L3 칸 끝 한 줄 링크(→ 허브 자세히 #work/p/<허브>). 보관 허브는 맨 뒤 「🗄 보관한 허브」 접힌 칸, 단독 · 미분류 · L3 없는 허브는 「L3 밖」.
     · 미션 칸 열쇠 ol:m:<허브>:<미션|__none> · 오늘에 추가 · 내 바로가기 범위({ kind: "m", p: 허브, m })는 예전 그대로라 home-day.js · home-myapps.js 는 안 바뀐다. ---------- */
  function olMisL(n, x, c) {   /* 허브(또는 단독 · 미분류 묶음) 하나 → 미션 층 칸들. { h, idle(열린 일 없는 허브), gone(다 끝낸 미션 수), n(미션 수 — 「미션 없이」 · 단독 · 미분류 빼고) } */
    var ts = c.g.by[n] || [], all = c.gA.by[n] || [], real = isRealProj(n), solo = isSoloG(n), ms = real ? missionsOf(n) : [], out = { h: "", idle: null, gone: 0, n: 0 };
    var G = ms.length ? MISSION.group(ms, ts) : null, GA = ms.length ? MISSION.group(ms, all) : null;
    /* 볼트 「## 미션」에 적혔지만 이 목록에 태스크가 하나도 없는 미션 — 기본 계층(거르기 없음 · 보관 아님)에서만 한 줄(.ol-mrow, 2026-12-20 정정 「확정된 빈 미션도 보여 줘」).
       링크가 아예 없으면 「태스크 없음」(.ol-mempty), 링크가 있으면 맥이 센 완료 · 보관 기록(misShut) · 나머지는 「미확인」 — 링크가 있는데 「태스크 없음」으로 보이지 않게(2026-12-20 라이브 검수) */
    var showEmpty = !c.wide && !c.arch;
    var hasEmpty = showEmpty && !!GA && GA.groups.some(function (z) { return !z.tasks.length; });
    if (!ts.length && !hasEmpty) { if (real && !c.wide) out.idle = { n: n, fa: flowOf(all) }; return out; }
    var pm = real ? projMain().filter(function (p) { return p.name === n; })[0] : null;
    var tag = real && n !== c.l3 ? '<span class="ol-hub">📁 ' + (x && x.d && x.p.parent ? esc(x.p.parent) + " › " : "") + esc(n) + (pm && pm.fromHub ? " · 차례 미정" : "") + "</span>" : "";
    if (real && c.stl[n]) tag += '<span class="pill warn" title="' + esc(c.stl[n]) + '">⚠ 멈춤</span>';
    var gs = [];
    if (GA) {
      GA.groups.forEach(function (z, i) {   /* 허브에 적힌 미션 차례 그대로 */
        var q = G.groups[i];
        if (q.tasks.length) gs.push({ name: q.name, tasks: q.tasks, all: z.tasks });
        else if (!z.tasks.length) { if (showEmpty) gs.push({ name: z.name, empty: true, links: z.missing.length }); }
        else if (c.f.st === "open" && !c.wide) out.gone++;
      });
    }
    var noneTs = G ? G.none : ts, noneAll = GA ? GA.none : all, am = real ? archMissionsOf(n) : [];
    if (am.length) {   /* 보관한 미션 — 「미션 없이」와 따로, 허브 차례 · 미션 수 밖 */
      var AG = MISSION.group(am, noneTs), AGA = MISSION.group(am, noneAll);
      AGA.groups.forEach(function (z, i) { var q = AG.groups[i]; if (q.tasks.length) gs.push({ name: q.name, am: true, tasks: q.tasks, all: z.tasks }); });
      noneTs = AG.none; noneAll = AGA.none;
    }
    if (noneTs.length) gs.push({ name: "", none: true, tasks: noneTs, all: noneAll });
    out.n = real ? gs.filter(function (q) { return !q.none && !q.am; }).length : 0;
    out.h = gs.map(function (q) {
      var key = olKey("m", n, q.none ? "__none" : q.am ? ARCH_M + q.name : q.name);
      if (q.empty) {
        var sh = misShut(n, q.name, q.links), pl = !q.links ? '<span class="pill">태스크 없음</span>' :
          (sh.d ? '<span class="pill">완료 ' + sh.d + "개</span>" : "") + (sh.a ? '<span class="pill">보관 기록' + (sh.d || sh.u ? " " : "만 ") + sh.a + "개</span>" : "") + (sh.u ? '<span class="pill warn">미확인 ' + sh.u + "개</span>" : "");
        var ec = real ? misCourse(n, q.name) : "";
        if (ec && !q.links) pl = '<span class="pill">연결 태스크 없음</span>';
        if (real && typeof learnMisPill === "function") pl += learnMisPill(n, q.name, false, []);   /* 📒 강의만 있는 미션도 업무 판 소속으로 */
        return '<div class="ol-m ol-mrow ' + (!q.links ? "ol-mempty" : sh.u ? "ol-munk" : "ol-mshut") + '" id="' + olId(key) + '" tabindex="-1"><span class="ol-hd"><span class="ol-lv">미션</span><b class="ol-name">🎯 ' + esc(q.name) + "</b>" + crsTag(ec) + pl + "</span>" +
          (tag ? '<span class="ol-tags">' + tag + "</span>" : "") +
          (q.links ? '<span class="small muted">' + (sh.u ? "허브에 적힌 태스크 " + sh.u + "개를 지금 목록과 맥 기록에서 확인하지 못했어요 — 볼트 원문에서 확인해요" : "열린 일 없음") + "</span>" : "") +
          crsLink(ec) + '<a class="ol-ego small" href="#work/p/' + esc(encodeURIComponent(n)) + '">허브 자세히 →</a></div>' + (real && typeof learnMisFoldFor === "function" ? learnMisFoldFor(n, q.name, false, []) : "");
      }
      var mo = bySt(q.tasks), ma = bySt(q.all), sc = { kind: "m", p: n, m: q.none ? "" : q.am ? ARCH_M + q.name : q.name };
      var nm = solo ? "📌 " + esc(grpLabel(n)) : !real ? "🗂 " + esc(n) : q.none ? "📎 " + NO_MIS : q.am ? "🗄 " + esc(q.name) : "🎯 " + esc(q.name);
      var lbl = !real ? grpLabel(n) : q.none ? NO_MIS : q.am ? "보관한 미션 · " + q.name : q.name;
      var mc = real && !q.none && !q.am ? misCourse(n, q.name) : "";
      var head = '<span class="ol-hd">' + (real && !q.none ? '<span class="ol-lv">' + (q.am ? "보관한 미션" : "미션") + "</span>" : "") + '<b class="ol-name">' + nm + "</b>" + crsTag(mc) + '<span class="pill">' + ma.done.length + "/" + q.all.length + " 끝</span>" + stPills(mo) + (typeof learnMisPill === "function" ? learnMisPill(n, real && !q.none ? q.name : "", q.am, q.all) : "") + "</span>" +
        (tag ? '<span class="ol-tags">' + tag + "</span>" : "") + (real && !q.am ? dcMisHead(q.all) : "") + olPick(flowOf(q.tasks));
      var body = olActs(sc, { label: lbl, sub: real ? "📁 " + n : solo ? SOLO_NOTE : "프로젝트 밖", go: "#work/p/" + encodeURIComponent(n), goTx: real ? "허브 자세히 →" : solo ? "단독 태스크 자세히 →" : "미분류 자세히 →", cand: olOpenable(q.all), noMy: q.am });
      if (real && !q.am && !olPicking(sc)) body = dcMisTop(q.all, n + ":" + q.name) + body;
      if (mc) body += '<p class="small ol-note">' + crsLink(mc) + "</p>";
      if (typeof learnMisFoldFor === "function") body += learnMisFoldFor(n, real && !q.none ? q.name : "", q.am, q.all);   /* 📒 학습 자료 자세히(기본 접힘) */
      if (!olPicking(sc)) body += (real ? q.am ? '<p class="small muted ol-note">' + AMIS_NOTE + "</p>" : "" : '<p class="small muted ol-note">' + (solo ? SOLO_NOTE : MISC_NOTE) + "</p>") + olTasks(q.tasks);
      return olNode(key, head, body, { lv: "m", open: c.wide || olOpenable(q.tasks) > 0, cls: (q.none ? "ol-mnone" : q.am ? "ol-amis" : "") + (solo ? " ol-solo" : !real ? " ol-misc" : "") + (c.arch ? " ol-archp" : "") });
    }).join("");
    return out;
  }
  function olIdle(idle) {   /* L3 칸 끝 한 줄 — 열린 일이 없는 허브(태스크 없음 · 다 끝냄) → 허브 자세히 */
    if (!idle.length) return "";
    return '<div class="ol-idle"><span class="small muted">열린 일 없는 허브</span>' + idle.map(function (i) {
      return '<a class="ol-ilink small" href="#work/p/' + esc(encodeURIComponent(i.n)) + '">📁 ' + esc(i.n) + ' <span class="muted">' + (i.fa.all ? "끝 " + i.fa.done.length + "/" + i.fa.all : "태스크 없음") + "</span></a>";
    }).join("") + "</div>";
  }
  function olBarOf(ts) { var fa = flowOf(ts); return fa.all ? '<span class="ol-prog"><span class="meter ol-bar" aria-hidden="true"><i style="width:' + fa.pct + '%"></i></span><span class="small muted num">끝 ' + fa.done.length + "/" + fa.all + "</span></span>" : ""; }
  function olL3Node(k, xs, ex, c, L2N) {
    var d = c.d, cc = Object.assign({}, c, { l3: k }), parts = "", idle = [], gone = 0, nm = 0, ts = [];
    xs.forEach(function (x) { var r = olMisL(x.p.name, x, cc); parts += r.h; if (r.idle) idle.push(r.idle); gone += r.gone; nm += r.n; ts = ts.concat(c.g.by[x.p.name] || []); });
    ex.forEach(function (n) { var r = olMisL(n, null, cc); parts += r.h; nm += r.n; ts = ts.concat(c.g.by[n] || []); });
    if (!ts.length && c.wide) return "";
    var out = k === L3.OUT, inf = out ? null : L3.info(d, k), sc = { kind: "l3", l3: k }, lbl = out ? "L3 밖" : k;
    var help = out ? [] : L3.l2Of(d, k).slice(1).map(function (no) { return "L2 " + String.fromCharCode(0x245f + no) + (L2N[no] ? " " + L2N[no] : ""); });
    var head = '<span class="ol-hd"><span class="ol-lv">' + (out ? "L3 밖" : "L3 프로젝트") + '</span><b class="ol-name">' + (out ? "🗂 L3 밖" : "🧭 " + esc(k)) + "</b>" + (nm ? '<span class="pill">미션 ' + nm + "</span>" : "") + stPills(bySt(ts)) + "</span>" +
      (help.length ? '<span class="small muted ol-sub">돕는 역할 ' + esc(help.join(" · ")) + "</span>" : "") + (ts.length ? olPick(flowOf(ts)) : "") + olBarOf(xs.map(function (x) { return x.p.name; }).concat(ex).reduce(function (a, n) { return a.concat(c.gA.by[n] || []); }, []));   /* L3 목표 설명은 펼친 칸(olActs)에만 · 진행률 먼저 */
    var nb = olActs(sc, { label: lbl, sub: out ? "L3 밖" : (inf && inf.goal) || "", cand: olOpenable(dayPkList(sc)) });
    if (!out && inf && inf.goal) nb += '<details class="ol-def ol-goal"><summary class="small muted">프로젝트 목표</summary><p class="small">' + esc(inf.goal) + '</p></details>';
    if (!olPicking(sc)) nb += (parts || (out ? "" : '<p class="small muted">아직 이 L3 프로젝트에 걸린 열린 일이 없어요 — 볼트 허브 앞머리 l3: 로 이어요.</p>')) + olIdle(idle) +
      (gone ? '<p class="small muted ol-gone">다 끝낸 미션 ' + gone + "개 — 옆 거르기 상태 「전부」나 「끝」에서 보여요</p>" : "");
    return olNode(olKey("l3", k), head, nb, { lv: "l3", open: true, cls: out ? "ol-out" : "" });
  }
  function olL3Tree(c, live, arch, extra) {
    var d = c.d, cur = l3Cur(), L2 = L3.l2s(d), L2N = {}, used = {}, h = "";
    L2.forEach(function (x) { L2N[x.no] = x.name; });
    var node = function (k) { return olL3Node(k, live.filter(function (x) { return l3SlotG(x.p.name) === k; }), [], c, L2N); };
    var l1 = L3.l1(d);
    if (l1 || d.period) h += '<section class="ol-l1" aria-label="L1 인생 정의문"><details class="ol-l1d"><summary><span class="ol-lv">L1 인생 정의문</span>' + (d.period ? ' <span class="small muted">· ' + esc(d.period) + "</span>" : "") + "</summary>" + (l1 ? '<p class="ol-l1t">' + esc(l1) + "</p>" : "") + (d.period ? '<p class="small muted">L3 프로젝트 기간 · ' + esc(d.period) + "</p>" : "") + "</details></section>";   /* 설명은 접기(2026-12-30) */
    var ks = L3.keys(d).filter(function (k) { return !cur || k === cur; });
    var grp = function (no, title, def, mine) {
      mine.forEach(function (k) { used[k] = 1; });
      var inner = mine.map(node).join("");
      if (!inner && (cur || c.wide)) return "";
      return '<section class="ol-l2" aria-label="' + esc(title) + '"><div class="ol-l2h"><span class="ol-lv">L2 역할</span><b>' + esc(title) + "</b>" + "</div>" + (def ? '<details class="ol-def"><summary class="small muted">역할 설명</summary><p class="small muted">' + esc(def) + "</p></details>" : "") +
        (inner || '<p class="small muted ol-l2none">이번 분기 L3 프로젝트 없음</p>') + "</section>";
    };
    L2.forEach(function (x) { h += grp(x.no, String.fromCharCode(0x245f + x.no) + " " + x.name, x.def, ks.filter(function (k) { return L3.l2Of(d, k)[0] === x.no; })); });
    var rest = ks.filter(function (k) { return !used[k]; });
    if (rest.length) h += grp(0, "L2 미정", "L3 표 「어느 역할(L2)에서?」 칸에 번호(① · ② …)가 없어요", rest);
    if (!cur || cur === L3.OUT) {
      var xs = live.filter(function (x) { return l3SlotG(x.p.name) === L3.OUT; });
      if (xs.length || extra.length) h += olL3Node(L3.OUT, xs, extra, c, L2N);
    }
    if (arch.length) {
      var cA = Object.assign({}, c, { arch: true, l3: "" }), ah = "", aOpen = 0;
      arch.forEach(function (x) { ah += olMisL(x.p.name, x, cA).h; aOpen += (c.gA.by[x.p.name] || []).filter(function (t) { return olStOk(t, "open"); }).length; });
      if (ah) h += olNode("ol:arch", '<span class="ol-hd"><b class="ol-name">🗄 보관한 허브</b><span class="pill">' + arch.length + "</span>" + (aOpen ? '<span class="pill warn">열린 일 ' + aOpen + "</span>" : "") + "</span>", '<p class="small muted">' + ARCH_NOTE + "</p>" + ah, { lv: "arch", open: c.f.kd === "arch" });
    }
    return h;
  }
  function olView(r) {
    var list = tasksAll(), f = olF(), d = l3D();
    var at = r.at ? olAt(r.at, list) : (S.olAtSeen = "", null);
    if (at) f = olF();   /* 바로 가는 주소가 거르기 · L3 를 풀었으면 다시 읽음 */
    var wide = olWide(f);
    OL_NOTE = S.olAtNote && S.olAtNote.sig === location.hash ? { k: S.olAtNote.k, t: S.olAtNote.t, used: false } : null;
    var shown = list.filter(function (t) { return olOk(t, f); }), g = groupsOf(shown), gA = groupsOf(list), tree = projTree(), stl = {};
    stallAll().forEach(function (x) { stl[x.name] = x.line; });
    var pNode = function (n, x, arch) {
      var ts = g.by[n] || [], all = gA.by[n] || [], real = isRealProj(n);
      if (!ts.length && (wide || !real)) return "";   /* 걸러 볼 때는 걸린 것만 · 단독 · 미분류는 태스크가 있을 때만 */
      var o = bySt(ts), fa = flowOf(all), pm = real ? projMain().filter(function (p) { return p.name === n; })[0] : null, ms = real ? missionsOf(n) : [];
      var tags = arch ? (l3D() ? l3Tag(n) : '<span class="pill">보관</span>') : pm && pm.fromHub ? '<span class="pill" title="정본 프로젝트 목록(중요도 차례)에 아직 없는 허브 — 목록 맨 뒤에 둬요">차례 미정</span>' : "";
      var head = (x && x.d ? '<span class="small muted ol-up">↳ ' + esc(x.p.parent) + " 아래</span>" : "") +
        '<span class="ol-hd"><b class="ol-name">' + (isSoloG(n) ? "📌 " : real ? "" : "🗂 ") + esc(grpLabel(n)) + "</b>" + (tags ? '<span class="l3tags">' + tags + "</span>" : "") + (stl[n] ? '<span class="pill warn" title="' + esc(stl[n]) + '">⚠ 멈춤</span>' : "") + stPills(o) + "</span>" +
        (ts.length ? olPick(flowOf(ts)) : '<span class="small muted ol-sub">' + (fa.all ? "열린 일 없음 · 끝 " + fa.done.length + "/" + fa.all : "아직 태스크가 없어요") + "</span>") +
        (fa.all ? '<span class="ol-prog"><span class="meter ol-bar" aria-hidden="true"><i style="width:' + fa.pct + '%"></i></span><span class="small muted num">끝 ' + fa.done.length + "/" + fa.all + "</span></span>" : "");
      var sc = { kind: "p", p: n }, l3k = real && d ? l3Name(n) : "";
      var body = olActs(sc, { label: grpLabel(n), sub: isSoloG(n) ? SOLO_NOTE : (l3k ? "🧭 " + l3k : real ? "" : "프로젝트 밖"), go: "#work/p/" + encodeURIComponent(n), goTx: "허브 자세히 →", cand: olOpenable(all) });
      if (!olPicking(sc)) {
        if (!ts.length) body += '<p class="small muted">' + (fa.all ? "지금 거르기에 맞는 태스크가 없어요 — 끝낸 " + fa.done.length + "개는 상태 「끝」에서 보여요" : "이 허브에 걸린 태스크가 아직 없어요") + "</p>";
        else if (ms.length) body += olMissions(n, ts, all, wide, f);
        else body += '<p class="small muted ol-note">' + (real ? "미션 아직 없음 — 볼트 허브 노트에 「## 미션」을 적으면 미션별로 묶여요" : isSoloG(n) ? SOLO_NOTE : MISC_NOTE) + "</p>" + olTasks(ts);
      }
      return olNode(olKey("p", n), head, body, { lv: "p", open: wide, cls: (isSoloG(n) ? "ol-solo" : real ? "" : "ol-misc") + (arch ? " ol-archp" : ""), indent: x && x.d ? Math.min(x.d, 3) * 14 : 0 });
    };
    var live = tree.filter(function (x) { return !x.a; }), arch = tree.filter(function (x) { return x.a && l3OkG(x.p.name); });
    var extra = gA.names.filter(function (n) { return !isRealProj(n) && l3OkG(n); });   /* 단독 · 미분류 묶음 */
    var body = "";
    if (d) body = olL3Tree({ d: d, f: f, wide: wide, g: g, gA: gA, stl: stl }, live, arch, extra);
    else {   /* L3 자료가 아직 없으면 예전처럼 허브부터(허브 → 미션 → 태스크) */
      body += live.map(function (x) { return pNode(x.p.name, x); }).join("") + extra.map(function (n) { return pNode(n, null); }).join("");
      if (arch.length) {
        var ah = arch.map(function (x) { return pNode(x.p.name, x, true); }).join(""), aOpen = arch.reduce(function (a, x) { return a + (gA.by[x.p.name] || []).filter(function (t) { return olStOk(t, "open"); }).length; }, 0);
        if (ah) body += olNode("ol:arch", '<span class="ol-hd"><b class="ol-name">🗄 보관한 허브</b><span class="pill">' + arch.length + "</span>" + (aOpen ? '<span class="pill warn">열린 일 ' + aOpen + "</span>" : "") + "</span>", '<p class="small muted">' + ARCH_NOTE + "</p>" + ah, { lv: "arch", open: f.kd === "arch" });
      }
    }
    /* 거르기 · 점검은 뒤로(2026-12-20 동욱 「그게 … 항목별로 확인하는 것보다 더 우선」) — 거르기 칸은 줄기 뒤(PC 는 왼쪽 고정 그대로), 거르는 중이면 맨 위에 한 줄 */
    var act = wide || !!l3Cur();
    var main = olQuick(list, f) + (at && at.miss ? '<p class="notice small" role="status">' + esc(at.miss) + "</p>" : "") +
      (OL_NOTE && !OL_NOTE.used ? olNoteHtml(OL_NOTE.t) : "") +
      foldAllBar("") +
      '<div class="small ol-fnow"><span class="ol-cnt" role="status">' + (act ? "거르는 중 · " : "") + '<b class="num">' + shown.length + "</b>개 보임 · 전체 " + list.length + "개</span>" +
      (act ? '<button type="button" class="linkish" data-act="olfclear">거르기 풀기</button>' : "") +
      '<button type="button" class="linkish" data-act="olside">상태·분류 바꾸기 ↓</button></div>';
    if (!shown.length) main += '<div class="card"><p class="small muted">' + (act ? "이 조건에 맞는 태스크가 없어요. 위에서 거르기를 풀어 보세요." : "열린 태스크가 없어요. 상태를 「전부」로 바꾸면 끝낸 일도 보여요.") + "</p></div>";
    return '<div class="ol-grid"><div class="ol-main" aria-label="' + (d ? "L1 → L2 역할 → L3 프로젝트 → 미션 → 태스크" : "허브 → 미션 → 태스크") + '">' + main + '<div class="ol-tree">' + body + "</div></div>" + olSide(list, f) + "</div>";
  }
  /* 바로 가는 주소(#work/l3/… · #work/m/…) — 들어올 때마다 한 번(주소가 바뀌거나 같은 바로가기를 다시 누르면 S.olAtSeen 을 비움 — home-myapps.js):
     그 칸까지 다 펴고(사용자가 접어 둔 칸도) 그 자리로 · 머리에 초점. 평소 다시 그리기는 사용자가 접은 그대로. 저장은 안 함.
     거르기가 그 칸을 가리면 가리는 칸만 풀고(olRelax — 나머지 거르기는 그대로) 맨 위에 무엇을 풀었는지 한 줄(S.olAtNote).
     못 찾으면(이름이 바뀜 · 아직 불러오는 중) 한 줄 알림 — 불러오는 중이면 다 받은 뒤 다시 본다 */
  function olFName(k, v) { var arr = k === "pr" ? OL_PR : k === "st" ? OL_ST : OL_KD, x = arr.filter(function (z) { return z[0] === v; })[0]; return (k === "pr" ? "중요도 " : k === "st" ? "상태 " : "분류 ") + (x ? x[1] : v).replace(/^[^\s가-힣A-Za-z0-9]+\s/, ""); }
  function olFDesc(f, cur) {   /* 지금 걸린 거르기 이름들 — 처음 값이 아닌 것만 */
    var out = [];
    ["pr", "st", "kd"].forEach(function (k) { if (f[k] !== OL_DEF[k]) out.push(olFName(k, f[k])); });
    if (cur) out.push("L3 " + (cur === L3.OUT ? "L3 밖" : cur));
    return out;
  }
  /* T(그 칸의 태스크) 중 하나라도 보이게 하는 가장 작은 거르기 풀기 — 적게 바꾼 것 먼저(분류 › 중요도 › 상태 차례), 상태는 「열린 것」을 「전부」보다 먼저.
     T 가 비었으면 처음 값(넓게 거르지 않아야 빈 칸도 그려진다) */
  function olRelax(T, f) {
    var ok = function (nf) { return T.some(function (t) { return olOk(t, nf, "l3"); }); };
    if (!T.length) return { pr: OL_DEF.pr, st: OL_DEF.st, kd: OL_DEF.kd };
    if (ok(f)) return f;
    var opts = [["kd", ["all"]], ["pr", ["all"]], ["st", f.st === "open" ? ["all"] : ["open", "all"]]].filter(function (o) { return f[o[0]] !== "all"; });
    var bits = function (m) { var c = 0; while (m) { c += m & 1; m >>= 1; } return c; }, masks = [];
    for (var m = 1; m < (1 << opts.length); m++) masks.push(m);
    masks.sort(function (a, b) { return bits(a) - bits(b) || a - b; });
    for (var i = 0; i < masks.length; i++) {
      var combos = [Object.assign({}, f)];
      opts.forEach(function (o, j) { if (!(masks[i] & (1 << j))) return; var nx = []; combos.forEach(function (c) { o[1].forEach(function (v) { var z = Object.assign({}, c); z[o[0]] = v; nx.push(z); }); }); combos = nx; });
      for (var c = 0; c < combos.length; c++) if (ok(combos[c])) return combos[c];
    }
    return { pr: "all", st: "all", kd: "all" };
  }
  function olAt(at, list) {
    var keys = [], ok = false, sig = location.hash, lbl = "";
    if (at.l3 != null) {
      var d = l3D(); lbl = at.l3 === L3.OUT ? "L3 밖" : at.l3;
      ok = !!d && (at.l3 === L3.OUT || L3.keys(d).indexOf(at.l3) >= 0);
      keys = [olKey("l3", at.l3)];
    } else {
      var n = at.p, real = isRealProj(n), has = real || list.some(function (t) { return t.group === n; });
      lbl = grpLabel(n) + " › " + (at.m || NO_MIS);
      ok = has && (at.m ? missionsOf(n).some(function (m) { return m.name === at.m; }) : true);
      var l3m = !!l3D();   /* L3 모드엔 허브 칸이 없다 — L3(또는 보관) › 미션 칸(미션 없는 허브 · 단독 · 미분류는 「미션 없이」 칸) */
      if (real && archOf(n)) keys.push("ol:arch"); else if (l3m) keys.push(olKey("l3", real ? l3SlotG(n) : L3.OUT));
      if (!l3m) keys.push(olKey("p", n));
      if (l3m || (real && missionsOf(n).length)) keys.push(olKey("m", n, at.m || "__none"));
    }
    if (!ok) return S.projLoaded && S.main ? { miss: "바로가기 자리 「" + lbl + "」를 지금 목록에서 못 찾았어요 — 이름이 바뀌었으면 앱 모음 「내 바로가기」에서 빼고 다시 넣어 주세요" } : null;
    if (S.olAtSeen === sig) return null;
    S.olAtSeen = sig;
    keys.forEach(function (k) { S.thOpen[k] = true; });
    var slot = at.l3 != null ? at.l3 : !isRealProj(at.p) ? L3.OUT : l3SlotG(at.p), cur0 = l3Cur(), f0 = olF(), chg = [];
    if (cur0 && cur0 !== slot) { S.l3sel = { v: "" }; chg.push("L3 " + (cur0 === L3.OUT ? "L3 밖" : cur0) + " 풂"); }   /* 다른 L3 만 보던 중이면 풀기 */
    var T = at.l3 != null ? list.filter(function (t) { return dayPkIs({ kind: "l3", l3: at.l3 }, t); })
      : list.filter(function (t) { return t.group === at.p && misSlot(t) === at.m; });
    var pass = function (f) { return T.some(function (t) { return olOk(t, f, "l3"); }); };
    /* L3 칸은 넓게 거를 때만 걸린 태스크가 있어야 그려지고, 미션 칸은 늘 걸린 태스크가 있어야 그려진다 — 태스크 없는 미션은 기본 계층에만 한 줄(.ol-mrow — 태스크 없음 · 완료 · 보관 기록 · 미확인)로 그려지므로 처음 값으로(olRelax), 못 그리면 위 칸으로 */
    var need = at.l3 != null ? olWide(f0) && !pass(f0) : T.length ? !pass(f0) : olWide(f0);
    if (need) {
      var nf = olRelax(T, f0);
      ["pr", "st", "kd"].forEach(function (k) { if (f0[k] !== nf[k]) chg.push(nf[k] === OL_DEF[k] ? olFName(k, f0[k]) + " 풂" : olFName(k, f0[k]) + " → " + olFName(k, nf[k]).replace(/^\S+ /, "")); });
      S.olF = nf;
    }
    var kept = olFDesc(olF(), l3Cur());
    S.olAtNote = chg.length ? { sig: sig, k: keys[keys.length - 1], t: "바로가기 「" + lbl + "」 자리가 보이도록 가리던 거르기만 풀었어요 — " + chg.join(", ") + (kept.length ? " · 그대로 둔 거르기: " + kept.join(", ") : "") } : null;
    setTimeout(function () {
      if (location.hash !== sig) return;
      dayStopRestore();
      var el = null; for (var i = keys.length - 1; i >= 0 && !el; i--) el = document.getElementById(olId(keys[i]));   /* 빈 미션이면 그 위 칸으로 */
      if (!el) return;
      el.scrollIntoView({ block: "start" }); el.classList.add("ol-hit"); setTimeout(function () { el.classList.remove("ol-hit"); }, 2400);
      var hb = el.querySelector(".fhead") || (el.classList.contains("ol-mrow") ? el : null); if (hb) try { hb.focus({ preventScroll: true }); } catch (e) {}
    }, 60);
    return { jump: keys[keys.length - 1] };
  }
  function viewWork() {
    var m = S.main, r = workRoute();
    S.projOpen = r.v === "proj" ? r.name : null;   /* Brainy 대화창이 이 프로젝트를 보고 답한다 */
    if (r.v === "pw") return pwDockHead();   /* 탭 안 작업실 — 본문은 #app 뒤 틀(home-pwdock.js) */
    if (r.v === "sug" || r.v === "now") return viewWorkTab(r.v);   /* 제안 · 업무진행 첫 화면 */
    if (m && S.taskOpen) return viewTask(S.taskOpen);
    if (r.v === "talk") { if (!m) return headView("업무 대화", "") + emptyMain(); pwLoad(); return viewTalkHub(); }   /* 💬 업무 대화 — 홈 첫 화면 · 아래 탭 맨 앞 칸(home-nav.js). 여러 일 T3 넘기기(viewT3)는 프로젝트 화면(#work)에 그대로 */
    /* 업무 윗줄 — 1단 진행 · 프로젝트 · 제안, 2단 단계별 보기 · 모든 태스크 · 작업실(home-nav.js VIEWS). 진행 · 제안과 같은 자리 · 같은 모양이라 본문 가운데 큰 「프로젝트」 제목 · 설명과 보기 줄(옛 workSeg)은 없앰(2026-12-30 동욱 「탭은 통일성있게 잡아」) */
    var h = (r.v === "proj" ? "" : headView("업무파악", "단계별 보기 · 모든 태스크", "", true)) + secBar(secCur()) + statusNotice();   /* 제목은 읽기 프로그램용으로만(허브 자세히는 제 제목이 있다) */
    if (!m) return h + emptyMain();
    pwLoad();
    if (r.v === "proj") return h + viewProj2(r.name);
    /* 단계별 보기가 먼저, 멈춘 허브 점검은 그 뒤(2026-12-20 동욱 — 첫 화면을 멈춘 목록이 다 차지하던 것). 옛 #work/tree(오늘 탭 알림)는 그 칸을 펴고 한 번 그 자리로 */
    if (r.v === "outline" && !r.at && !r.tree) h += deptOverviewHtml(r.dept);
    h += r.v === "tasks" ? viewAllTasks(r.focus) : olView(r) + stCard() + stallCard(!!r.tree);
    if (r.v === "outline" && r.tree) stallJump(); else S.stallSeen = "";
    h += viewT3();
    var tt = viewTodayTasks();
    if (tt) h += '<section class="card fcard">' + foldHtml("wTodayTw", "🛠 오늘 할 태스크 — 로그 · 작업 칸", tt, { flat: true }) + "</section>";
    return h;
  }
  function mapAct(act, t) {
    if (act === "tkprio") {
      var pk = t.getAttribute("data-k"), pt = tasksAll().filter(function (x) { return x.key === pk; })[0], pb = pt ? prioManual(pt) : "", f0 = olF(), ol = !!t.closest(".ol-tree") && workRoute().v === "outline";
      setPrio(pk, t.getAttribute("data-v"));
      /* 단계별 보기에서 중요도로 거르는 중에 바꿔 그 줄이 빠지면 맨 위 한 줄 + 되돌리기(바꾸기 전 직접 값으로 — 없었으면 자동으로) */
      if (ol && pt && f0.pr !== "all" && (prioOf(pt) || "none") !== f0.pr) { S.olPqMsg = { sig: olPqSig(), key: pk, title: noT(pt.title), to: prioManual(pt), from: pb, undo: true, view: olFDesc(f0, l3Cur()).join(" · "), at: ((S.prio && S.prio.at) || {})[pk] }; render(); }
      else if (ol || (S.olPqMsg && S.olPqMsg.key === pk)) S.olPqMsg = null;   /* 다른 화면에서 같은 줄을 바꿔도 그 알림은 낡음 */
      return true;
    }
    if (act === "olpq") { S.olPq = !S.olPq; S.olPqMsg = null; render(); return true; }
    if (act === "olpqundo") {
      var um = S.olPqMsg; S.olPqMsg = null;
      if (um && olPqLive(um)) prioWrite(um.key, function (n) { if (um.from) n.p[um.key] = um.from; else delete n.p[um.key]; }, "중요도"); else render();
      return true;
    }
    if (act === "tkprioauto") { var ak = t.getAttribute("data-k"); if (S.olPqMsg && S.olPqMsg.key === ak) S.olPqMsg = null; prioWrite(ak, function (n) { delete n.p[ak]; }, "중요도"); return true; }   /* 직접 정한 값을 지우고 자동으로 */
    if (act === "tkholdgo") {   /* 오늘 탭 주소는 그대로(#today) — 확인함만 펼치고 그 자리로 */
      S.thOpen.tdHold = true; render();
      var hb = document.getElementById("today-hold"); if (hb) { hb.scrollIntoView({ block: "start", behavior: "smooth" }); var fh = hb.querySelector(".fhead"); if (fh) try { fh.focus({ preventScroll: true }); } catch (e) {} }
      return true;
    }
    if (act === "tkholdkeep") { setHoldKeep(t.getAttribute("data-k"), t.getAttribute("data-v") !== "undo"); return true; }
    if (act === "tksettle") { if (!t.disabled) stGo(t.getAttribute("data-k"), t.getAttribute("data-op") || ""); return true; }   /* 🔄 처리함 — 정본 다시 읽고 노트와 대조해 맞추기 */
    if (act === "tkcrit") { if (!t.disabled) { var cb = t.getAttribute("data-b"); hcToggle(t.getAttribute("data-k"), /^\d+$/.test(cb || "") ? +cb : null, t.getAttribute("aria-label")); } return true; }   /* 완료 기준 한 칸 — 그 칸 전용 문서만 */
    if (act === "tkrow") {   /* 한 줄 열기 · 닫기 — 다시 그리지 않고 그 줄만, 연 것은 이 창에 남김 */
      var rk = t.getAttribute("data-k"), ron = !tkOpenOf(rk); S.tkOpen = S.tkOpen || {}; if (ron) S.tkOpen[rk] = true; else delete S.tkOpen[rk];
      S.tkFoldMsg = "";
      document.querySelectorAll("#app .tk.tk-c").forEach(function (el) { if (el.getAttribute("data-k") !== rk) return; el.classList.toggle("open", ron); if (ron) lzFill(el); var hb = el.querySelector(".tk-h"); if (hb) { hb.setAttribute("aria-expanded", String(ron)); var fx = hb.querySelector(".fx"); if (fx) fx.textContent = ron ? "닫기 ▴" : "열기 ▾"; } });
      if (ron) { pwLoad(); var rt = tasksAll().filter(function (x) { return x.key === rk; })[0]; if (rt && cwCand(rt)) cwLoad(); }
      if (ron) S.ttKey = "t|" + rk; else if (S.ttKey === "t|" + rk) S.ttKey = null;
      ttMount(); keepState(); return true;
    }
    if (act === "tkfoldall") {   /* 이 화면의 프로젝트 묶음 · 상태 칸 전부 (열면 줄은 한 줄 그대로, 닫으면 연 줄도 닫음) */
      var fon = t.getAttribute("data-v") === "open", changed = 0; lzFillTree();
      document.querySelectorAll('#app [data-act="fold"]').forEach(function (b) { var k = b.getAttribute("data-k") || ""; if (!/^(tk[gsm]|ol):/.test(k)) return; if ((b.getAttribute("aria-expanded") === "true") !== fon) changed++; S.thOpen[k] = fon; });
      if (!fon) document.querySelectorAll("#app .tk.tk-c").forEach(function (el) { var k = el.getAttribute("data-k"); if (tkOpenOf(k)) { delete S.tkOpen[k]; changed++; } });
      S.tkFoldMsg = changed ? "" : fon ? "이미 모두 펼쳐져 있어요" : "이미 모두 접혀 있어요";
      render(); return true;
    }
    if (act === "taskchat") { openTaskChat(t.getAttribute("data-k")); return true; }   /* 이 일 AI와 대화 — 대화창(brainy-home.html openTaskChat) */
    if (act === "tkinfo") { var ik = t.getAttribute("data-k"); S.tkInfo = S.tkInfo === ik ? null : ik; if (S.tkInfo) pwLoad(); render(); return true; }
    if (act === "tkappopen") { var k = t.getAttribute("data-k"); S.tkAppOpen = S.tkAppOpen === k ? null : k; render(); return true; }
    if (act === "tkfilter") {
      var f = S.tkFilter = S.tkFilter || {};
      if (t.getAttribute("data-st")) { f.st = t.getAttribute("data-st"); if (f.st === "done") f.cr = "all"; }
      if (t.getAttribute("data-pr")) f.pr = t.getAttribute("data-pr");
      if (t.getAttribute("data-cr")) { f.cr = t.getAttribute("data-cr"); if (f.cr !== "all" && f.st === "done") f.st = "open"; }
      Object.keys(S.thOpen).forEach(function (k) { if (/^tk[gsm]:/.test(k)) delete S.thOpen[k]; });   /* 거르기가 바뀌면 묶음 · 상태 칸은 그 거르기의 처음 모양으로 */
      S.tkFoldMsg = "";
      if (workRoute().v !== "tasks") { location.hash = "#work/tasks"; return true; }
      render(); return true;
    }
    if (act === "l3f") {   /* L3 칸 — 같은 칸을 다시 누르면 전체로. 접기 열쇠는 그대로(거르기는 빼기만) */
      var lv = t.getAttribute("data-v") || "", cur = l3Cur();
      S.l3sel = { v: lv && lv === cur ? "" : lv }; S.tkFoldMsg = ""; S.olAtNote = null; keepState(); render(); return true;
    }
    if (act === "tkview") { S.tkView = t.getAttribute("data-v") === "status" ? "status" : "mission"; S.tkFoldMsg = ""; keepState(); render(); return true; }
    if (act === "olside") {   /* 맨 위 「상태·분류 바꾸기 ↓」 — 줄기 뒤 거르기 칸으로 */
      var sd = document.getElementById("ol-side"); if (sd) { sd.scrollIntoView({ block: "start", behavior: "smooth" }); var c1 = sd.querySelector(".chip"); if (c1) try { c1.focus({ preventScroll: true }); } catch (e) {} }
      return true;
    }
    if (act === "olf" || act === "olfclear") {   /* 단계별 보기 옆 거르기 — 같은 칩을 다시 누르면 처음 값. 바꾸면 ol: 접기 열쇠를 지워 그 거르기의 처음 모양으로 */
      if (act === "olfclear") { S.olF = {}; S.l3sel = { v: "" }; }
      else { var g = t.getAttribute("data-g"), fv = t.getAttribute("data-v"), nf = olF(); nf[g] = nf[g] === fv ? OL_DEF[g] : fv; S.olF = nf; }
      Object.keys(S.thOpen).forEach(function (k) { if (/^ol:/.test(k)) delete S.thOpen[k]; });
      S.tkFoldMsg = ""; S.olAtNote = null; keepState(); render();
      if (act === "olfclear") {
        var all = document.querySelector('.ol-quick [data-g="pr"][data-v="all"]');
        if (all) all.focus();
      }
      return true;
    }
    if (act === "olatnoteok") { S.olAtNote = null; render(); var tr = document.querySelector(".ol-hit .fhead, .ol-tree .fhead"); if (tr) try { tr.focus({ preventScroll: true }); } catch (e) {} return true; }
    return myAct(act, t);
  }
  document.addEventListener("change", function (ev) { var el = ev.target; if (!el || !el.getAttribute) return; if (el.getAttribute("data-tkapp") != null) setApp(el.getAttribute("data-tkapp"), el.value); if (el.getAttribute("data-tkhow") != null) setHow(el.getAttribute("data-tkhow"), el.value); });

  /* ---------- 기록 탭 맨 위 — 이번 주 체크 흐름 (칸마다 7일 점) ---------- */
  function notesMap() {
    if (!S.main) return "";
    var list = todayList(), mon = mondayOf(NOW), days = [];
    for (var i = 0; i < 7; i++) days.push(ymd(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)));
    var h = '<section class="card wkmap"><div class="progress-row"><h2>이번 주 기록 흐름</h2><span class="small muted">' + md(days[0]) + "~" + md(days[6]) + '</span></div><div class="wk-grid" role="table" aria-label="이번 주 칸마다 쓴 날"><div class="wk-r" role="row"><span role="columnheader"></span>' + days.map(function (d) { return '<span role="columnheader" class="wk-d' + (d === TODAY ? " today" : "") + '">' + DOW[parse(d).getDay()] + "</span>"; }).join("") + "</div>";
    list.forEach(function (x) {
      h += '<div class="wk-r" role="row"><span role="rowheader" class="wk-l small">' + esc(x.label) + "</span>" + days.map(function (d) { var c = S.checks[d], on = !!(c && c.items && c.items[x.key]), fut = d > TODAY; return '<span role="cell" class="wk-c' + (on ? " on" : "") + (fut ? " fut" : "") + '" aria-label="' + esc(md(d) + " " + x.label + (on ? " 함" : fut ? " 아직" : " 안 함")) + '"></span>'; }).join("") + "</div>";
    });
    return h + '</div><p class="small muted">칠한 칸 = 그날 체크한 것. 오늘 쓰기는 「🔁 오늘 루틴」, 지난 날은 아래에서 날짜를 골라요.</p></section>';
  }

  /* ---------- 몸 탭 맨 위 — 몸 한눈에 (이번 주 운동 · 턱걸이 · 체중) + 오늘 운동 · 식단 바로 쓰기 ---------- */
  function bodyGlance() {
    var m = S.main || {}, x = m.health || {}, wk = ymd(mondayOf(NOW));
    var pr = (m.promises || []).filter(function (p) { return keyForPromise(p.key) === "workout" || /운동|workout/i.test((p.key || "") + " " + (p.label || "")); })[0];
    var done = 0; if (pr) done = weekCount(pr).done; else Object.keys(S.checks).forEach(function (d) { if (d >= wk && S.checks[d].items && S.checks[d].items.workout) done++; });
    var goal = pr ? pr.goal : 5, pu = x.pullup || {}, puN = num(pu.now != null ? pu.now : pu.max), puG = num(pu.goal) || 20;
    var w = x.weight || {}, wN = num(w.now), wG = num(w.goal) || 75, wS = num(w.start);
    var day = curDay(TODAY), wo = woEntries(day.notes.workout).filter(function (e) { return e.raw == null; }), meals = day.meals || [];
    var cell = function (ring, t, s) { return '<div class="gl-c">' + ring + '<b class="small">' + t + '</b><span class="small muted">' + s + "</span></div>"; };
    var h = '<section class="card glance"><h2>몸 한눈에</h2><div class="gl">' +
      cell(ringHtml(goal ? done / goal * 100 : 0, String(done), "/" + goal + "회", "이번 주 운동 " + done + " / " + goal), "이번 주 운동", goal > done ? goal - done + "회 남았어요" : "이번 주 목표 채움") +
      (puN != null ? cell(ringHtml(puN / puG * 100, String(puN), "/" + puG + "개", "턱걸이 한 세트 " + puN + " / " + puG), "턱걸이 한 세트", pu.asOf ? md(pu.asOf) + " 기록" : "") : "") +
      (wN != null ? cell(ringHtml(wS != null ? pct(wS, wN, wG) : 0, String(wN), "kg", "체중 " + wN + "kg, 목표 " + wG + "kg"), "체중", "목표 " + wG + "kg" + (w.asOf ? " · " + md(w.asOf) : "")) : "") +
      "</div>" + bodyGarminTiles() + "</section>";
    h += '<section class="card today-body"><div class="tb-r"><div><b>오늘 운동</b><p class="small muted">' + (wo.length ? esc(woSpanText(wo)) : "아직 안 적었어요") + '</p></div><button class="btn primary" data-act="gowrite" data-key="workout">운동 쓰기 →</button></div>' +
      '<div class="tb-r"><div><b>오늘 식단</b><p class="small muted">' + (meals.length ? meals.length + "끼 · " + esc(meals.map(function (x2) { return x2.when; }).join("·")) + (meals.some(function (x2) { return x2.pic; }) ? " · 사진 " + meals.filter(function (x2) { return x2.pic; }).length : "") : "아직 안 적었어요") + '</p></div><button class="btn" data-act="gowrite" data-key="meal">식단 쓰기 →</button></div></section>';
    return h;
  }
  /* ⌚ 가민 한눈에 (2026-12-27 동욱 「몸 체크 가민기록으로 몸 기록 및 운동 기록 한눈에 볼수 있게」) — 마지막 날의 수면 · HRV · 안정 심박 · 트레이닝 준비 · 활동을
     몸 한눈에 카드 안 한 줄로. 값은 가민 자료(gm.data/main · 캡처) 그대로 읽기만 — 자세한 추세는 아래 「가민 커넥트」 칸(누르면 그리로) */
  function bodyGarminTiles() {
    var G = S.garmin; if (!G) return '<p class="small muted gg-h">⌚ 가민 기록을 불러오는 중…</p>';
    var days = (Array.isArray(G.days) ? G.days : []).filter(function (d) { return d && d.d; }), last = days[days.length - 1] || null, now = G.now || {}, tiles = [];
    var t = function (label, val, unit, sub) { tiles.push('<div class="gg-t"><span class="small muted">' + label + '</span><b class="num">' + val + (unit ? "<small> " + unit + "</small>" : "") + "</b>" + (sub ? '<span class="small muted">' + sub + "</span>" : "") + "</div>"); };
    var dt = "";
    if (last) {
      dt = last.d;
      if (last.sleep != null || last.sleepMin) t("수면", last.sleep != null ? esc(last.sleep) : "—", last.sleep != null ? "점" : "", last.sleepMin ? Math.floor(last.sleepMin / 60) + "시간 " + Math.round(last.sleepMin % 60) + "분" : "");
      if (last.hrvW || last.hrv) t("HRV", esc(last.hrvW || last.hrv), "ms", last.hrvW ? "7일" + (last.hrv ? " · 지난밤 " + esc(last.hrv) : "") : "지난밤");
      if (last.rhr) t("안정 심박", esc(last.rhr), "bpm", "");
      if (now.readiness && now.readiness.score != null) t("트레이닝 준비", esc(now.readiness.score), "", esc(now.readiness.level || ""));
      if (last.active != null) t("활동", esc(last.active), "kcal", last.total ? "총 " + esc(last.total) : "");
    } else {
      var gm = garminMerged(); dt = gm.last || "";
      gm.metrics.slice(0, 4).forEach(function (x) { t(esc(x.label), esc(x.value), esc(x.unit || ""), x.date ? md(x.date) : ""); });
    }
    if (!tiles.length) return "";
    var old = dt ? daysBetween(dt, TODAY) : 0;
    return '<div class="gg" role="group" aria-label="가민 한눈에"><p class="small muted gg-h">⌚ 가민 · ' + (dt ? md(dt) + " 기준" + (old > 2 ? ' · <span class="gg-old">' + old + "일 전 자료</span>" : "") : "날짜 모름") +
      ' <button type="button" class="more" data-act="bodyjump" data-to="body-garmin">가민 자세히 ↓</button></p><div class="gg-g">' + tiles.join("") + "</div></div>";
  }
  function woSpanText(es) {
    var by = {}, order = []; es.forEach(function (e) { if (!by[e.ex]) { by[e.ex] = 0; order.push(e.ex); } by[e.ex]++; });
    return order.map(function (k) { return k + " " + by[k] + "세트"; }).join(" · ");
  }

  /* ---------- 학습 탭(#wiki, 옛 위키 탭) — 체화 단어장(이해 단계 흐름 · 다음에 외울 것) · 러닝 노트(기억의 궁전) 장소 · 볼트 구조 요약 · 실행으로 잇기 · 위키 페이지(맨 뒤, 접음) ---------- */
  /* 러닝 노트 장소 — vo.data/palace 한 문서만 BRAINY.fetch 로(vo.data 전체는 안 받는다). { palaces: [{ name, cat, for, kind, goal, chapters: [{ n, name, faces, slots: [{ no, name, placed }] }] }] } */
  S.pal = null; S.palAt = 0; S.palBusy = false; S.palErr = "";
  function palLoad() {
    if (S.palBusy || !(window.BRAINY && window.BRAINY.fetch) || !S.db || (S.palAt && Date.now() - S.palAt < 300000)) return;
    S.palBusy = true;
    window.BRAINY.fetch("vo.data/palace").then(function (d) { S.pal = (d && Array.isArray(d.palaces)) ? d.palaces : []; S.palErr = ""; }, function () { S.palErr = "러닝 노트 장소를 못 읽었어요 (연결)"; })
      .then(function () { S.palBusy = false; S.palAt = Date.now(); softRender(); });
  }
  function palaceCard() {
    palLoad();
    var ps = S.pal, app = appByKey("palace"), base = app ? app.url : "../palace/";
    var h = '<section class="card palc"><div class="progress-row"><h2>러닝 노트 — 기억의 궁전 장소</h2>' + (app ? '<a class="btn quiet" href="' + esc(base + "#place") + '">장소 전체 →</a>' : "") + "</div>";
    if (!ps) return h + '<p class="small muted">' + (S.palErr ? esc(S.palErr) : "장소를 읽는 중…") + "</p></section>";
    if (!ps.length) return h + '<p class="small muted">장소가 아직 없어요 — 러닝 노트 「장소」에서 만들어요.</p></section>';
    h += '<p class="small muted">장소마다 장 → 면. 누르면 러닝 노트 그 장소로 가요</p><div class="pal-list">';
    ps.forEach(function (x) {
      var ch = x.chapters || [], faces = 0, named = 0, placed = 0;
      ch.forEach(function (c) { var sl = c.slots || []; faces += sl.length || +c.faces || 0; sl.forEach(function (z) { if (String(z.name || "").trim()) named++; if (String(z.placed || "").trim()) placed++; }); });
      var nm = String(x.name || "").replace(/^궁전-/, ""), chn = ch.map(function (c) { return c.n + "장" + (String(c.name || "").trim() ? " " + c.name : ""); });
      h += '<a class="pal-i" href="' + esc(base + "#place/" + encodeURIComponent(nm)) + '"><b>' + esc(nm) + "</b>" + (x.cat || x.for ? '<span class="small muted">' + esc(x.cat || x.for) + "</span>" : "") +
        '<span class="small num">장 ' + ch.length + " · 면 " + faces + (faces ? " · 이름 붙인 면 " + named + " · 놓은 것 " + placed : "") + "</span>" +
        (chn.length ? '<span class="small muted pal-ch">' + esc(chn.slice(0, 6).join(" · ") + (chn.length > 6 ? " 외 " + (chn.length - 6) + "장" : "")) + "</span>" : "") + "</a>";
    });
    return h + "</div></section>";
  }
  var LEARN_APPS = ["vocab", "palace", "course", "ad", "bigrock"];
  function vocabFlow(all) {
    var c = { 1: 0, 2: 0, 3: 0, 4: 0 }; all.forEach(function (t) { c[t.lv || 1]++; });
    var coreLow = all.filter(function (t) { return t.core && (t.lv || 1) < 3; });
    return '<div class="lvflow" role="img" aria-label="' + [1, 2, 3, 4].map(function (L) { return VLV[L] + " " + c[L] + "개"; }).join(", ") + '">' + [1, 2, 3, 4].map(function (L) { return '<span class="lv"><b class="num">' + c[L] + '</b><small>' + L + " " + VLV[L] + '</small><i style="background:var(--d' + (L + 1) + ')"></i></span>' + (L < 4 ? '<span class="lv-ar" aria-hidden="true">→</span>' : ""); }).join("") + "</div>" +
      (coreLow.length ? '<p class="small vnext"><b>다음에 체화할 것</b> ' + coreLow.slice(0, 6).map(function (t) { return '<span class="pill accent">' + esc(t.t) + "</span>"; }).join(" ") + (coreLow.length > 6 ? ' <span class="muted">외 ' + (coreLow.length - 6) + "개</span>" : "") + "</p>" : "");
  }
  function wikiStruct(m) {
    var f = m && m.flow; if (!f) return "";
    var know = (f.areas || []).reduce(function (a, x) { return a + (+x.n || 0); }, 0), act = (+f.project || 0) + (+f.task || 0) + (+f.card || 0);
    var z = function (n, l, sub) { return '<span class="z"><b class="num">' + n + "</b><small>" + l + "</small>" + (sub ? '<small class="muted">' + esc(sub) + "</small>" : "") + "</span>"; };
    return '<div class="zflow" role="img" aria-label="볼트 흐름: 입구 ' + (+f.inbox || 0) + ", 지식 " + know + ", 실행 " + act + ", 산출 " + (+f.out || 0) + '장">' + z(+f.inbox || 0, "입구", "00_Inbox") + '<span class="zl" aria-hidden="true">→</span>' + z(know, "지식", (f.areas || []).length + "영역") + '<span class="zl" aria-hidden="true">→</span>' + z(act, "실행", "프로젝트·태스크·카드") + '<span class="zl" aria-hidden="true">→</span>' + z(+f.out || 0, "산출", "") + "</div>";
  }
  function wikiExec() {
    var apps = LEARN_APPS.map(appByKey).filter(Boolean);
    if (!apps.length) return "";
    return '<section class="card"><h2>실행으로 잇기 — 배운 것을 쓰는 앱</h2><p class="small muted">단어 · 위키에서 이해한 것을 몸으로 옮기는 곳</p><div class="appgrid">' + apps.map(function (a) { return '<a class="appi" href="' + esc(a.url) + '"><img src="' + esc(a.icon) + '" alt="" loading="lazy"><div><b>' + esc(a.name) + "</b><span>" + esc(a.sub) + "</span></div></a>"; }).join("") + "</div></section>";
  }
