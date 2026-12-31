/* ---------- 🎓 실습에서 지금 진행할 수 있는 단계 — 고르기와 규칙 글 (HPR, 2026-12-28 동욱 「실습 앱 같은 경우는 단계별로 … 진행할 수 있는 바에 관련된 태스크가 뭔지가
   그 홈에 떴으면 좋겠어. 그래서 바로 진행 버튼 누르면 다 진행이 되고 거기서 컨펌하거나 내가 입력해 줘야 되는 부분들은 입력해 주는 방향」). 화면은 home-practice-view.js.
   · 단계는 실습 앱이 고르는 것과 같다: 강의 = 강의마다 다음 칸 하나(course.html nextCell), 광고 = 아직 안 끝났고 열린 과(ad.html adLocked). 시험 tests/home/practice.cjs 가 course.html 의 함수와 견준다.
   · 이어진 태스크는 자료에 적힌 것만 — 강의는 태스크 완료 기준의 칸 번호(crit.cell), 광고는 과 = 태스크. 없으면 "" (화면이 「이어진 태스크 없음」). 이름이 비슷하다고 잇지 않는다.
   · 대화 문서는 실습 앱과 같다: cr.talk/<강의 id>-c<칸 번호표> · ad.talk/<과>. ---------- */
var HPR = (function () {
  "use strict";
  function nm(s) { return String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(); }
  function hid(s) { var h = 2166136261; for (var c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }   /* work-talk.js WT.hid 와 같은 꼴 */
  function stOf(s) { s = String(s || ""); return /완료/.test(s) ? "done" : /진행/.test(s) ? "doing" : /보류/.test(s) ? "hold" : "todo"; }
  function plain(s) { return String(s || "").replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim(); }
  function live(x) { return ["similar", "doing", "todo"].indexOf(x.st) >= 0; }
  function cells(c) { return [].concat.apply([], (c.parts || []).map(function (p) { return p.cells || []; })); }
  /* o { st(이름, 자료 값) 지금 상태, prio(이름) A~D, planDone(이름) 오늘 계획에서 체크, crit(이름, box, 자료 값) 체크됐나 } */
  function opt(o) {
    o = o || {};
    return { st: function (t) { return o.st ? o.st(nm(t.name || t.title), stOf(t.status)) : stOf(t.status); }, prio: function (t) { return o.prio ? o.prio(nm(t.name || t.title)) : ""; },
      today: function (t) { return !!(o.planDone && o.planDone(nm(t.name || t.title))); }, on: function (t, k) { return o.crit ? !!o.crit(nm(t.name || t.title), k.box, !!k.done) : !!k.done; } };
  }
  function taskCell(c, t, O) {
    var L = cells(c), K = t.crit || [];
    for (var i = 0; i < K.length; i++) { if (O.on(t, K[i]) || !K[i].cell) continue; var x = L.filter(function (y) { return y.key === K[i].cell; })[0]; if (x && live(x)) return x; }
    return null;
  }
  /* 강의 하나의 다음 칸 { x, t } — t 는 그 칸을 완료 기준으로 가진 열린 태스크(없으면 null) */
  function nextCell(c, o) {
    var O = opt(o), T = c.tasks || [], back = function (t) { var p = O.prio(t); return O.st(t) === "wait" || O.st(t) === "hold" || p === "C" || p === "D" || O.today(t); };
    var ab = NX.rank(T.filter(function (t) { return O.st(t) !== "wait"; }).map(function (t, i) { return { key: t.name, t: t, st: O.st(t), prio: O.prio(t), due: t.due || "", next: taskCell(c, t, O) ? "1" : "", plan: -1, today: O.today(t), ord: i }; }), {}).filter(function (r) { return r.tier === 3 || r.tier === 4; })[0];
    var x, t = ab ? ab.it.t : null;
    if (t) { x = taskCell(c, t, O); return x ? { x: x, t: t } : null; }   /* A · B 로 정한 태스크에 빈 칸이 없으면 다른 칸을 묶지 않는다(강의 실습과 같게) */
    var ok = T.filter(function (y) { return O.st(y) !== "done" && !back(y); });
    t = ok.filter(function (y) { return taskCell(c, y, O); })[0]; if (t) return { x: taskCell(c, t, O), t: t };
    var off = {}; T.filter(back).forEach(function (y) { (y.crit || []).forEach(function (k) { if (k.cell && !O.on(y, k)) off[k.cell] = 1; }); });
    x = cells(c).filter(function (y) { return live(y) && !off[y.key]; })[0];
    return x ? { x: x, t: null } : null;   /* 태스크의 완료 기준에 이 칸이 없다 = 이어진 태스크 없음 */
  }
  function naItem(it) { return /해당 없음/.test((it.note || "") + " " + (it.t || "")); }
  function reqs(x) { return (x.req || []).filter(function (it) { return it.id && it.t && !it.skip && !naItem(it); }); }
  function chks(x) { return (x.chk || []).filter(function (it) { return it.id && it.t && !it.skip; }); }
  /* 화면 줄 — { id, kind, doc, place, title, task(이름 · ""), n/N, unit, next, st, due, prio, today, ord, note } */
  function courseItems(d, o) {
    return ((d && d.courses) || []).map(function (c, i) {
      var r = nextCell(c, o); if (!r) return null;
      var x = r.x, t = r.t, R = reqs(x), left = R.filter(function (it) { return !it.ok; }), Q = chks(x).filter(function (it) { return !it.ok; }), O = opt(o);
      return { id: "cr:" + c.id + ":" + x.key, kind: "course", doc: "cr.talk/" + c.id + "-c" + hid(x.key), place: "강의 실습 · " + c.name, title: x.title, task: t ? nm(t.name) : "", n: R.length - left.length, N: R.length, unit: "교안에서 하라는 것",
        next: left.length ? plain(left[0].t) : Q.length ? "확인 질문 " + Q.length + "개에 답하기" : plain(x.desc), nq: Q.length, st: x.st === "doing" || t && O.st(t) === "doing" ? "doing" : "todo", due: t ? t.due || "" : "", prio: t ? O.prio(t) : "", today: false, ord: (t ? 100 : 200) + i, c: c, x: x, t: t };
    }).filter(Boolean);
  }
  /* 먼저 끝나야 하는 태스크 — 자료의 after(이름 · 과 번호)에 적힌 것만 본다. 지금 자료에는 이 칸이 없다(구조 초안에서 제안) — 글을 읽고 짐작해 잇지 않는다 */
  function afterOf(t, T, O) {
    var L = [].concat(t.after || []).map(nm).filter(Boolean), y = T.filter(function (x) { return (L.indexOf(nm(x.name || x.title)) >= 0 || (x.id && L.indexOf(x.id) >= 0)) && O.st(x) !== "done"; })[0];
    return y ? (y.id ? y.id + " " : "") + nm(y.name || y.title) : "";
  }
  /* 강의 하나의 길 — { done 끝난 칸 수, now 지금 칸, later 그 뒤에 남은 칸 }. 한 강의는 교안 순서로 한 칸씩(course-practice §1-1 · 「챕터의 선을 넘지 않는다」), 같은 지도 카드에 적으므로 동시에 하지 않는다 */
  function path(c, it) {
    var L = cells(c); return { done: L.filter(function (x) { return x.st === "done"; }).length, now: it ? it.x : null, later: it ? L.filter(function (x) { return live(x) && x.key !== it.x.key; }) : [] };
  }
  var AT_ONCE = 3;   /* 맥 ai_runner.py MAX_PARALLEL(2026-12-28 확인) — 모든 Brainy 대화가 같이 쓰는 자리. 넘치면 맥이 「차례 기다림」으로 줄 세운다 */
  /* 광고 — { items, locked(공통 기반을 끝내야 열리는 과 수), base(공통 기반 이름), hold } */
  function adItems(d, o) {
    var plan = (d && d.plan) || {}, T = (d && d.tasks) || [], O = opt(o), ch = (plan.order && plan.order.channels) || Object.keys(plan.channels || {});
    var wait = [], base = (plan.tracks || []).filter(function (tr) { return ch.indexOf(tr.id) < 0; })[0] || {}, baseOpen = T.some(function (x) { return x.track === base.id && O.st(x) !== "done"; }), locked = 0, out = [];
    T.forEach(function (t, i) {
      var s = O.st(t), p = O.prio(t); if (s === "done" || s === "wait" || s === "hold" || t.archived || p === "C" || p === "D" || O.today(t)) return;
      if (ch.indexOf(t.track) >= 0 && s === "todo" && baseOpen) { locked++; wait.push({ title: t.id + " " + nm(t.title), why: "「" + (base.name || "공통 기반") + "」이 끝나면" }); return; }
      var pre = afterOf(t, T, O); if (pre && s === "todo") { wait.push({ title: t.id + " " + nm(t.title), why: "「" + pre + "」이 끝나면" }); return; }
      var K = (t.crit || []), left = K.filter(function (k) { return !O.on(t, k); }), tr = (plan.tracks || []).filter(function (y) { return y.id === t.track; })[0] || {};
      out.push({ id: "ad:" + t.id, kind: "ad", doc: "ad.talk/" + t.id, place: "광고 실습 · " + (tr.name || t.track || "") + (t.recurring ? " · 매주 되풀이" : ""), title: t.id + " " + nm(t.title), task: t.exists === false ? "" : nm(t.title), n: K.length - left.length, N: K.length, unit: "완료 기준",
        next: left.length ? plain(left[0].t) : "", nq: 0, st: s, due: t.due || "", prio: p, today: false, ord: (t.recurring ? 190 : 0) + i, lesson: t.id });
    });
    return { items: out, locked: locked, wait: wait, done: T.filter(function (x) { return O.st(x) === "done"; }).length, base: base.name || "공통 기반" };
  }
  /* 나머지 모든 태스크 — 실습(강의 칸 · 광고 과)으로 이미 나온 것은 빼고 같은 틀로(2026-12-28 동욱 「모든 업무 진행이 그런 프로세스로 맞춰야 돼」).
     o 에 더해 gate(이름) → { kind, why, needs[] } 맥 업무 판이 노트에서 읽은 까닭(없으면 null) · pick(이름) 지금 정할 것에 떠 있나 · today YYYY-MM-DD · course(이름) → { c, x } 같은 강의에서 먼저 할 칸.
     grp: go 지금 시작 · self 내가 직접 · wait 앞 일 기다림. 까닭은 자료에 적힌 것만 — 없으면 시작할 수 있는 일로 본다 */
  var SELF = /동욱 직접|실측|실제 결과|다른 도구|동욱 실습|로그인/;
  function taskItems(T, o, skip) {
    var O = opt(o), all = T || [], by = {}, out = []; all.forEach(function (t) { by[nm(t.name)] = t; });
    var full = function (t) { var K = t.crit || []; return K.length && K.every(function (k) { return O.on(t, k); }); }, over = function (n) { var t = by[nm(n)]; return !!t && (O.st(t) === "done" || !!full(t)); };
    all.forEach(function (t, i) {
      var n = nm(t.name), s = O.st(t); if (!n || !t.key || t.archived || s === "done" || s === "wait" || s === "hold" || skip[n]) return;
      var K = t.crit || [], left = K.filter(function (k) { return !O.on(t, k); }), p = O.prio(t), g = (o.gate && o.gate(n)) || {}, N = (g.needs || []).map(String), pre = N.filter(function (y) { return by[nm(y)]; }), open = pre.filter(function (y) { return !over(y); }), day = (/^(\d{4}-\d{2}-\d{2}) 이후/.exec(N[0] || "") || [])[1], cr = o.course && o.course(n), grp = "go", why = "", tag = "";
      if (K.length && !left.length) { grp = "self"; why = "완료 기준을 다 채웠어요. 결과를 보고 완료로 바꿀지 정해 주세요."; }
      else if (cr) { grp = "wait"; why = cr.c.name + " 순서대로 — 지금은 「" + cr.x.title + "」 차례예요"; }
      else if (open.length) { grp = "wait"; why = "「" + nm(open[0]) + "」" + (open.length > 1 ? " 외 " + (open.length - 1) + "개" : "") + "이 끝나면"; }
      else if (day && day > (o.today || "")) { grp = "wait"; why = day.slice(5).replace("-", "/") + "부터"; }
      else if (N.indexOf("대본 컨펌") >= 0) { grp = "wait"; why = "대본을 확정하면"; }
      else if (o.pick && o.pick(n)) { grp = "wait"; why = "「지금 정할 것」에서 답하면"; }
      else if (p === "C" || p === "D" || O.today(t)) { grp = "wait"; why = O.today(t) ? "오늘 몫은 끝냈어요" : "나중에 하기로 한 일이에요"; }
      else if (N.some(function (y) { return SELF.test(y); })) { grp = "self"; why = String(g.why || ""); }
      else if (N.indexOf("동욱 실행") >= 0) tag = "준비 뒤 승인";
      else if (N.indexOf("동욱의 실제 자료") >= 0) tag = "자료를 물어볼 수 있음";
      out.push({ id: "pw:" + t.key, kind: "task", doc: "pw.talk/" + t.key, place: t.project || "프로젝트 없음", proj: t.project || "", inCourse: !!cr && grp === "wait", title: n, task: n, n: K.length - left.length, N: K.length, unit: "단계", next: left.length ? plain(left[0].t) : "", nq: 0, st: s, due: t.due || "", prio: p, today: false, ord: 300 + i, grp: grp, why: why, tag: tag });
    });
    return out;
  }
  /* 순서 — 내가 답할 것 → 하는 중 → 홈에서 정한 A · B → 진행 중 → 원래 순서(태스크가 이어진 것 먼저). state(it) = WT.state 의 k */
  function order(L, state) {
    return NX.rank(L.map(function (it) { var k = state ? state(it) : ""; return { key: it.id, x: it, st: it.st, prio: it.prio, due: it.due, next: it.next, proj: it.task && it.st === "doing" ? it.task : "", plan: -1, mine: k === "mine", run: k === "run", today: false, ord: it.ord }; }), {}).map(function (r) { return r.it.x; });
  }
  /* 강의 답 끝의 「내 차례」 블록 — 강의 실습 course-jobs.js ASK 와 같은 모양 */
  var ASK = /```ask\s*\n([\s\S]*?)\n?```/;
  function ask(text) {
    var m = ASK.exec(String(text || "")); if (!m) return null;
    return { rows: m[1].split("\n").map(function (l) { return l.replace(/^\s*[•\-]\s*/, "").trim(); }).filter(Boolean).map(function (l) { var k = /^(정할 것|확인|볼 것)\s*[:：]\s*(.+)$/.exec(l), P = (k ? k[2] : l).split(/\s+·\s+/); return { k: k ? k[1] : "확인", t: k && k[1] === "정할 것" ? P[0] : (k ? k[2] : l), pick: k && k[1] === "정할 것" ? P.slice(1) : [] }; }),
      rest: String(text).replace(ASK, "").trim() };
  }
  /* 「진행」으로 넘어가지 않는 것 — 홈의 모든 대화 칸이 같이 보낸다 */
  var STOP = ["[「진행」이 허락하지 않는 것 — 다른 규칙보다 먼저]",
    "- 「진행」은 이 칸 · 이 과 · 이 태스크 하나에서 네가 할 수 있는 데까지 이어서 하라는 말이다. 다른 칸 · 다른 과 · 다른 태스크로 넘어가지 않는다.",
    "- ① 돈이 나가는 일(결제 · 충전 · 구독 · 예산 · 입찰 · 광고 켜기) ② 다른 사람에게 보내기(문자 · 메일 · DM · 신청서 제출) ③ 지우기(파일 · 자료 · 계정) ④ 공개 배포(게시 · 업로드 · 푸시 · 공개 범위 바꾸기)는 「진행」이라는 말로 허락된 것이 아니다. 하기 직전까지만 준비하고, 답 맨 끝에 ```approve 블록을 넣고 멈춘다. 한 블록에는 한 종류만 넣는다.",
    "- 동욱이 그 블록에 「승인」이라고 답한 줄만 한다. 앞서 받은 승인을 다른 줄 · 다음 단계에 쓰지 않는다. 확실하지 않으면 묻는다.",
    "- 다른 과정이나 태스크가 동시에 돌고 있을 수 있다. 이 단계의 결과 폴더 · 이 강의 지도 카드와 학습 노트 · 이어진 태스크 노트만 고친다. 그 밖의 파일이나 로그인된 계정의 설정을 바꿔야 하면 하지 말고 decide 로 묻는다.",
    "- 동욱이 고르거나 적어 줘야 하는 것은 보고 블록 decide 로 짧게 묻고(고를 것이 있으면 pick), 그 답이 없어도 되는 일은 먼저 끝낸다. 로그인 · 비밀번호 · 결제 정보는 받아 적지 않고 그 화면까지만 준비해 넘긴다."].join("\n");
  function coursePath(c, x, dir) { return "4_Outputs/강의 실습 앱/결과/" + dir(c.name) + "/" + dir(x.title); }
  function sayCourse(c, x) { return "/course-practice " + c.name + " — " + x.title + " 진행하자"; }   /* 강의 실습 sayDo 와 같은 말 */
  /* 강의 칸 규칙 글 — 강의 실습 앱이 보내는 것(course-talk.js crRules · course-brainy.js work · ctx)의 이 칸 몫. 고치면 시험 practice.cjs 가 빠진 줄을 알린다 */
  function courseRules(it, dir, how, media) {   /* how 설명하는 법(ER.RULE) · media 확인된 파일(ER.mediaNote) */
    var c = it.c, x = it.x, t = it.t, P = coursePath(c, x, dir), list = function (L) { return L.map(function (r) { return (r.ok ? "[충족] " : r.skip ? "[넘김] " : "[남음] ") + r.t + (r.note ? " — " + r.note : ""); }).join(" / "); };
    return ["[강의 실습 — 같이 하기 칸] 동욱은 지금 Brainy 홈의 강의 실습 「" + c.name + " · " + x.title + "」 칸 카드 안 대화 칸에서 너와 실습하고 있다(폰일 수 있음). 강의 실습 앱의 그 칸과 같은 대화다.",
      "- 이건 앱 고치기가 아니라 볼트 일이다. 먼저 볼트 `.claude/skills/course-practice/SKILL.md` 를 읽고 그 규칙대로 한다 — 앱에서 온 칸은 §1-4-1 「Brainy가 진행」.",
      "- 한국어 해요체. 진행 보고는 한두 줄 + 필요하면 흐름 · 표 하나. 설명 · 개념 질문은 아래 [설명하는 법]대로 충분히 설명한다.", how || "", media || "",
      "- 「진행하자 · 진행해 줘」면 교안 단계를 네가 직접 한다(교안의 프롬프트 · 명령 · 설정을 동욱 재료로 실행해 결과 파일 만들기). 이미 한 일은 결과를 대조하고 이 칸 안에서 가능한 단계는 이어서 한다.",
      "- 이 칸의 결과 폴더: 볼트 「" + P + "/」 (없으면 만든다). 실습하며 만든 것(프롬프트·초안·결과 글·표·그림·캡처)은 하나도 빠짐없이 이 폴더에 파일로 저장한다. 파일 이름은 사람이 알아보게.",
      "- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · [요구ID] 실제 작업 결과 한 문장 · 만든 파일 이름 · 다음 단계. 요구 목록은 " + JSON.stringify((x.req || []).map(function (r) { return [r.id, r.t]; })) + ".",
      "- 칸을 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 요구 대조표(충족 근거 / 미충족 / 확인 불가) · 확인 질문과 동욱의 답 · 배운 것 한 줄 · 다음 칸.",
      "- 동욱의 자료나 검토가 필요할 때만 보고 블록 앞에 내 차례 블록을 넣고 멈춘다. 모양: 첫 줄 ```ask · 다음 줄부터 한 줄에 하나 「확인: 필요한 자료」 「볼 것: 결과 폴더 파일 이름 · 무엇을 보면 되는지」 · 끝 줄 ```. 업무 선택은 decide 로만.",
      "- 승인 블록 모양: 첫 줄 ```approve · 「제목: 무엇을 하나」 · 한 줄에 하나 「항목 · 지금 · 바꿀 값 · 이유」 · 끝 줄 ```.",
      "- ✅ 는 요구가 전부 충족이고 동욱이 확인 질문에 답했을 때만, 볼트 지도 카드에 쓴다. 쓰기 전에 바꿀 줄을 보여 주고 확인받는다.",
      "[이 칸] 지도 카드 `" + c.map + "` " + x.line + "번째 줄" + (t ? " · 이어진 태스크 `" + (t.path || t.name) + "`" : " · 이어진 태스크 없음(있다고 하지 말 것)"),
      x.src ? "  · 원문: " + x.src : "", x.desc ? "  · 지도에 적힌 것: " + x.desc : "", x.remain ? "  · 남은 것: " + x.remain : "",
      (x.req || []).length ? "  · 요구: " + list(x.req) : "", (x.chk || []).length ? "  · 확인 질문: " + list(x.chk) : "", (x.out || []).length ? "  · 결과: " + x.out.join(" / ") : "",
      (x.err || []).length ? "  · 교안 오류: " + x.err.join(" / ") : "", x.mat ? "  · 재료: " + x.mat : "", x.need ? "  · 열쇠: " + x.need : "",
      t ? "[이어진 태스크 완료 기준]\n" + (t.crit || []).map(function (k) { return "  " + (k.done ? "[x] " : "[ ] ") + k.text; }).join("\n") : ""].filter(Boolean).join("\n");
  }
  return { AT_ONCE: AT_ONCE, path: path, nm: nm, hid: hid, nextCell: nextCell, courseItems: courseItems, adItems: adItems, taskItems: taskItems, order: order, ask: ask, STOP: STOP, sayCourse: sayCourse, courseRules: courseRules, coursePath: coursePath, reqs: reqs, chks: chks };
})();
if (typeof module !== "undefined" && module.exports) module.exports = HPR;
