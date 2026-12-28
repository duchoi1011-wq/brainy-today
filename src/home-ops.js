/* 🛰 업무 판 계산 (2026-12-25 — 동욱이 실습 · 프로젝트를 함께 진행하고 검토 · 수정 지시 · 자료 확정만 하게)
   맥 실행기가 올리는 ops.board/main 을 읽어 고르고, 단추가 보낼 ops.cmd/<id> 새 문서를 만든다. 화면은 home-ops-view.js.
   계약(맥 실행기와 같이 씀 — 바꾸면 양쪽 같이):
     ops.board/main = { version: 1, updatedAt: ms, paused: bool,
       items: [{ id: 영숫자·하이픈, title, project, kind: task|course|project, state: ready|running|review|blocked|accepted|waiting|error,
                 step: 다음 단계, reason, href: 홈 기준 상대 주소 또는 #해시, rev: 문자열, summary: 짧은 결과, text: 검토할 결과 본문, updatedAt: ms,
                 goal: 프로젝트 목표 · 강의 목적, why: 판단 근거 · 판정, sources: [{ label, path(볼트 안 상대 경로 — 글로만) }], next: 다음 행동,
                 prepared?: [{ step, summary, path, verified }] — 검토 중 초안 뒤로 컨펌 전에 미리 만든 다음 단계 초안(있을 때만). 웹은 step · summary · verified 만 읽고 path(맥 결과 폴더 경로)는 버린다 }],
       acks: { <명령 id>: { ok: bool, message } } }
     ops.cmd/<명령 id> = { action: accept|revise|pause|resume|retry|delegate|undelegate, itemId, rev, note(2000자까지 — 맥 validate_cmd 와 같게), at: ms }   — 새 문서만(덮어쓰기 없음).
       pause · resume 은 itemId "" 면 판 전체 · 항목 id 면 그 일만(caps 에 itemPause 가 있을 때만). delegate · undelegate 는 판 전체만(itemId "" · rev "").
     2026-12-25 칸만 더함(일 다 맡기기 — 동욱 「일다맡기기 버튼으로 태스크 다 알아서 진행」): 판에 caps: ["delegate","itemPause","context","refresh"] — 이 실행기가 아는 동작.
       옛 실행기 판에는 없다 → 「일 다 맡기기」 · 이 일만 멈춤 단추를 끄고 까닭을 적는다(옛 실행기는 모르는 동작을 「모르는 동작이에요」로 거절).
       delegate?: { on, id, startedAt, endedAt, end: ""|done|stopped|expired|idle, status, resumeAt, made, prepped, refreshed, failed, rounds, touched, handed, handedBy: {갈래: 수} } — 맡긴 적이 있을 때만.
       항목 칸: paused(개별 멈춤) · context{ why, before[], done[], log[], accepted[] }(왜 · 이전 태스크 · 끝낸 것 · 최근 기록 · 이 판에서 확정한 앞 단계)
         · delegate?{ did, kind: ""|stop|hold|me|decide|practice|error|unsure, handoff } — 맡긴 뒤 이 일에 한 것 · 동욱에게 넘긴 까닭.
       맡기기는 확정 · 태스크 완료 · 발송 · 유료 호출을 하지 않는다 — 판정 · 잠금 · 하루 AI 한도 · 자동 검수는 맥 그대로.
     2026-12-25 이름 · 칸 더함(동욱 「일다 맡기기에 미션과 태스크를 지정해서 끄고 킬수 있게 … 세련되고 직관적 단어로」): 화면 이름은 「자동 진행」(시작 · 종료) — 전체 일시정지(pause · resume)는 따로.
       계약 이름(delegate · undelegate · caps "delegate")은 그대로. 판 caps 에 "missionPause" 가 있으면 미션 스위치를 켠다.
       항목 칸: missionId("m-…" · 서버가 준 것만 씀) · missionRev(문자열) · mission(이름) · missionArchived(bool) · missionPaused(bool) — 없으면 "" · false.
         paused 는 이제 「이 일만 끔」(개별)만 뜻한다. 미션 끔이 먼저 — 미션을 다시 켜도 개별로 끈 일은 꺼진 채, 미션이 꺼진 동안에도 개별 스위치는 바꿀 수 있다.
       ops.cmd 미션 스위치 = { action: pauseMission|resumeMission, itemId: missionId, rev: missionRev, note: "", at } — 이 일 스위치는 예전 그대로 pause · resume + itemId.
       새 판(caps.missionPause)이면 미션 소속은 서버(맥) 값이 먼저다(홈 허브 미션으로 덮지 않음 — home-ops-mission.js).
     2026-12-25 flow 칸 더함(맥이 정한 다음 걸음 — 동욱 「보안·방향만 내 결정, 나머지는 자동 진행」): 항목 칸 flow?: { kind: ready|wait|security|direction|human|done, why: 구체적인 한 줄 사유,
         next: 재개 조건 또는 이어갈 행동, needs: [관련 선행 태스크 이름 …] } — 선택. 없거나 꼴이 틀리면 null 로 버리고 옛 셈(home-ops-lane.js)을 그대로 쓴다.
       security · direction 만 「내 결정」 · human 은 직접 할 일 · wait 는 조건 대기(참고자료) · ready 는 내부에서 진행할 수 있는 일 · done 은 끝난 일. 웹은 읽어 보여 줄 뿐 대기를 다시 시작하거나 승인 명령을 보내지 않는다.
     2026-12-27 ask 칸 더함(결재 한 장 — 동욱 「어떤 맥락인지도 모르고 어떻게 해야할지도 모르는 … 대본 컨펌도 안됐는데 너만 아는 내용으로 컨펌하게는 절대 하지마」): 판 caps 에 "ask" · 항목 칸 ask?: {
         v: 1, kind: script(대본부터 — 뒤 단계는 아직 묻지 않음) | decide(동욱이 정함) | use(자료를 쓰고 넘어갈지), ok: 지금 승인받아도 되는가, code · why: 안 되는 까닭,
         n · of: 몇 번째 단계, look: 볼 것, body: [내용 세 줄까지], q: 물음 하나, rec: 추천 하나와 까닭, then: 승인하면 이어질 일,
         prev: { how: step(앞에서 승인한 단계) | checked(노트에서 끝낸 단계) | dep(먼저 끝나야 했던 태스크), title } | null, made: { date: "YYYY-MM-DD", text } | null(이 태스크를 만든 기록), src?: 대본 원문(script 만) }.
       **승인(accept)은 ask.ok 가 참일 때만 보낸다.** 칸이 없거나(옛 실행기) 꼴이 틀리면 맥락을 모르는 것으로 보고 막는다 — 추측으로 승인하지 않는다.
       kind script 면 수정 지시 · 다시 시도도 막는다(뒤 단계를 건드리는 명령이라서). 대본 컨펌은 콘텐츠 기획에서 하고, 맥이 그 컨펌을 읽은 뒤에만 다음 물음을 올린다. 맥도 같은 규칙으로 한 번 더 거절한다.
     ops.learn/main = { version: 1, updatedAt: ms, items: { <항목 id>: { noteHref: "../notes/#n/<소문자 16진 10자>", terms: ["말"] } } }   — 읽기만.
       없거나 틀리면 일반 학습 노트(../notes/#today) · 체화 단어장 학습 목록(../vocab/#list?area=learn)으로. 이걸 못 읽어도 업무는 그대로 돈다.
     2026-12-25 칸 더함(동욱 「자동으로 일진행할때 단어와 학습장에 넣을 자료들도 미션 태스크에서 자세히 보기랑 보이게 … 이번주 오늘 등 진행해서 넣음 자료를 보기좋게」) — 모두 선택, 없으면 옛 판 그대로:
       항목에 noteTitle(제목) · noteSummary(학습 요점) · noteDate("YYYY-MM-DD" 한국 날짜 · 실제 최초 등록일, 모르면 "") · noteStatus(added|existing|pending|unknown)
       · words: [{ term, meaning(짧은 뜻), date(같은 꼴), status(같은 넷) }]. added = 업무 학습이 실제 넣은 근거가 있는 것 · existing = 전부터 있던 것 · pending = 넣을 것 · unknown = 미확인(틀린 값도 여기로).
       웹은 날짜를 업무 시각으로 짐작하지 않는다(받은 날짜만) — 모아보기 · 합치기는 home-ops-learn.js OPLN.
   맥 실행기 리듬: 명령 확인 5분마다 · 전체 다시 셈 30분마다 · 판이 같으면 올리지 않음 — 그래서 updatedAt 은 「마지막으로 바뀐 때」지 「살아 있음」이 아니다.
     확정(accept)이 받아들여지면(ack ok) 같은 판 안에서 rev 가 오르고 다음 단계(waiting · ready · running · review · blocked …)로 바로 간다 — accepted 에 머문다고 기대하지 않는다.
   「확정(accept)」은 결과 자료를 맞다고 정하는 것뿐 — 발송 · 집행 · 태스크 완료가 아니다.
   순수 계산 — 브라우저(window.OPS)와 Node 단위 시험 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var ID_RE = /^[A-Za-z0-9-]{1,80}$/;                       /* 명령 id(웹이 만듦) */
  var MID_RE = /^m-[A-Za-z0-9-]{1,80}$/;                    /* 미션 id(맥이 줌 — 이 꼴만 명령에 씀) */
  var ITEM_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,79}$/;          /* 항목 id — 맥 ITEM_ID 와 같게 */
  var NOTE_RE = /^\.\.\/notes\/#n\/[0-9a-f]{10}$/;           /* 학습 노트 주소 — 이 모양만 */
  var LEARN_GENERAL = { note: "../notes/#today", vocab: "../vocab/#list?area=learn" };
  var KINDS = { task: "태스크", course: "강의", project: "프로젝트" };
  var KIND_ICON = { task: "📋", course: "🎓", project: "📁" };
  /* 상태 — 순서 = 볼 자료 먼저(같은 칸은 최근 것 먼저).
     2026-12-25 (Codex 검수 · 동욱 「다방면 일을 단계적으로 다 진행하고 내가 파악」): review 는 「내 결정」이 아니라 준비된 자료 — 볼 때 확정 · 고칠 점을 적으면 되고, 안 봐도 다른 일은 계속 돈다.
     blocked 는 맥이 못 하는 바깥 단계(직접 할 일 · 승인 · 자료)에서 멈춘 그 일 하나 — 판 전체를 막지 않는다. */
  var GO_ON = "다른 업무는 계속 진행할 수 있어요";
  var STATES = {
    review: { label: "준비된 자료", short: "자료", tone: "accent", group: "decide", rank: 0, help: "준비된 자료를 검토하고 필요하면 수정을 요청하세요. 검토 전에도 " + GO_ON },
    blocked: { label: "밖에서 할 일 남음", short: "보류", tone: "", group: "stuck", rank: 1, help: "맥이 할 수 없는 바깥 단계(직접 할 일 · 승인 · 자료)라 이 일만 멈춰 뒀어요 — 준비자료를 보고 직접 하거나 다시 시도하면 돼요. " + GO_ON },
    error: { label: "오류", short: "오류", tone: "warn", group: "stuck", rank: 2, help: "실행 중 오류가 나 이 일만 멈췄어요 — 다시 시도하거나 지시를 보내 주세요. " + GO_ON },
    running: { label: "처리 중", short: "처리 중", tone: "run", group: "run", rank: 3, help: "맥에서 지금 하고 있어요" },
    ready: { label: "시작 대기", short: "대기", tone: "", group: "run", rank: 4, help: "차례가 오면 맥이 시작해요" },
    waiting: { label: "기다림", short: "기다림", tone: "", group: "run", rank: 5, help: "다른 일이나 조건을 기다리고 있어요" },
    accepted: { label: "확정됨", short: "확정", tone: "good", group: "done", rank: 6, help: "결과 자료를 확정했어요 — 발송 · 집행 · 태스크 완료는 아니에요" }
  };
  var GROUPS = [
    { id: "all", label: "전체", full: "전체" },
    { id: "decide", label: "준비된 자료", full: "준비된 자료" },
    { id: "stuck", label: "보류 · 오류", full: "밖에서 할 일 남음 · 오류" },
    { id: "run", label: "진행", full: "처리 중 · 대기" },
    { id: "done", label: "확정", full: "확정" }
  ];
  var ACTIONS = ["accept", "revise", "pause", "resume", "retry", "delegate", "undelegate", "pauseMission", "resumeMission"];
  var ACT_LABEL = { accept: "확정", revise: "수정 지시", pause: "전체 일시정지", resume: "전체 다시 진행", retry: "다시 시도", delegate: "자동 진행 시작", undelegate: "자동 진행 종료",
    pauseMission: "미션 자동 진행 끔", resumeMission: "미션 자동 진행 켬" };
  var CAPS_KNOWN = ["delegate", "itemPause", "context", "refresh", "missionPause", "ask"];
  function isMis(action) { return action === "pauseMission" || action === "resumeMission"; }
  /* 자동 진행 중 넘긴 갈래 — 차례 = 동욱이 먼저 볼 것 */
  var HAND = { decide: { label: "내가 정할 것", rank: 0 }, me: { label: "직접 할 일 · 바깥 일", rank: 1 }, error: { label: "오류", rank: 2 }, unsure: { label: "확인 필요 · 노트가 바뀜", rank: 3 },
    practice: { label: "실습(직접)", rank: 4 }, hold: { label: "판정 대기", rank: 5 }, stop: { label: "개별 멈춤", rank: 6 } };
  var DLG_END = { done: "할 수 있는 일을 다 진행하고 끝났어요", stopped: "멈췄어요", expired: "시간이 지나 끝났어요", idle: "더 나아갈 일이 없어 끝났어요" };
  /* 명령 이름 — 이 일 스위치(끔 · 켬)는 판 전체 일시정지와 다르게 부른다 */
  function actLabel(c) { return c && c.itemId && (c.action === "pause" || c.action === "resume") ? (c.action === "pause" ? "이 일 자동 진행 끔" : "이 일 자동 진행 켬") : ACT_LABEL[c && c.action] || ""; }
  /* pause · resume 은 늘 판 전체(옛 계약 그대로). 이 일만 멈춤 · 다시는 웹 안 이름 pauseOne · resumeOne → 보낼 때 pause · resume + itemId */
  var ONE = { pauseOne: "pause", resumeOne: "resume" };
  function isWhole(action) { return action === "delegate" || action === "undelegate" || action === "pause" || action === "resume"; }
  /* 맥은 5분마다 명령을 확인하고, 한 바퀴(AI 초안 최대 5분)가 돌고 있으면 그다음 확인까지 기다린다 — 늦음을 너무 일찍 말하지 않는다 */
  var POLL = 5 * 60 * 1000;           /* 맥 명령 확인 간격 */
  var SEND_SLOW = 20 * 1000;          /* 서버가 저장을 이만큼 확인 안 해 주면 「서버 응답이 늦어요」(그래도 다시 보내지 않음) */
  var WAIT_SLOW = 8 * 60 * 1000;      /* 이만큼 안 받으면 「한 바퀴 도는 중일 수 있어요」(안내만) */
  var WAIT_LATE = 20 * 60 * 1000;     /* 이만큼 안 받으면 「맥 소식 없음」 */
  var WAIT_GIVEUP = 45 * 60 * 1000;   /* 이만큼 지나도 안 받은 명령은 막지 않는다(다시 보낼 수 있음 · 같은 판은 맥이 한 번만 처리) */
  var RUN_STALE = 20 * 60 * 1000;     /* 「만드는 중」인데 판이 이만큼 그대로면 「맥 소식 없음」(AI 한 번 최대 5분 + 확인 5분 + 여유) */
  var STALE_BOARD = RUN_STALE;        /* 옛 이름 */
  var LIM = { title: 200, project: 80, step: 300, reason: 600, summary: 500, text: 60000, rev: 64, msg: 400, note: 2000,
    goal: 300, why: 400, next: 300, flowWhy: 200, flowNext: 240, flowNeed: 80, flowNeeds: 6, srcLabel: 40, srcPath: 200, srcN: 5, term: 40, terms: 24, noteTitle: 120, noteSummary: 400, meaning: 160, prepN: 5, prepStep: 160, prepSum: 160,
    askLook: 140, askBody: 200, askBodyN: 3, askQ: 180, askRec: 240, askThen: 200, askWhy: 240, askTitle: 160, askMade: 200, askSrc: 6000 };

  function str(v, n) { return typeof v === "string" ? (n && v.length > n ? v.slice(0, n) : v) : typeof v === "number" && isFinite(v) ? String(v) : ""; }
  function line(v, n) { return str(v, n * 2).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n); }
  function ms(v) { return typeof v === "number" && isFinite(v) && v > 0 ? v : 0; }

  /* 원래 앱으로 가는 주소 — 홈 안 #해시 또는 홈 기준 상대 주소(풀어서 같은 사이트)만. 그 밖(스킴 · // · 역슬래시 · 공백 · 따옴표 · 꺾쇠)은 버린다.
     base = 지금 페이지 주소(브라우저 location.href). 돌려주는 href 는 그대로 링크에 써도 되는 값. */
  function safeHref(h, base) {
    if (typeof h !== "string") return null;
    h = h.trim();
    if (!h || h.length > 500) return null;
    if (/[\s"'<>`\\\u0000-\u001f\u007f]/.test(h)) return null;
    if (h.charAt(0) === "#") return /^#[A-Za-z0-9가-힣_.~!$&()*+,;=:@%\/?-]*$/.test(h) ? { href: h, where: "home" } : null;
    if (/^[a-z][a-z0-9+.-]*:/i.test(h) || h.charAt(0) === "/" || h.indexOf("@") >= 0) return null;
    if (typeof URL !== "function" || !base) return null;
    var b, u;
    try { b = new URL(base); u = new URL(h, b); } catch (e) { return null; }
    if (u.origin !== b.origin || (u.protocol !== "https:" && u.protocol !== "http:")) return null;   /* 같은 사이트(내 앱들)만 */
    return { href: u.pathname + u.search + u.hash, where: "app" };
  }

  /* 판 읽기 — 모르는 판 · 틀린 줄은 버리고 몇 줄을 버렸는지 센다(화면에 한 줄로) */
  function norm(doc, base) {
    var out = { ok: false, why: "", version: 0, updatedAt: 0, paused: false, items: [], acks: {}, dropped: 0, caps: {}, delegate: null };
    if (!doc || typeof doc !== "object") { out.why = "none"; return out; }
    if (doc.version !== 1) { out.why = "version"; out.version = doc.version; return out; }
    out.ok = true; out.version = 1;
    out.updatedAt = ms(doc.updatedAt);
    out.paused = doc.paused === true;
    (Array.isArray(doc.caps) ? doc.caps : []).forEach(function (c) { if (CAPS_KNOWN.indexOf(c) >= 0) out.caps[c] = true; });
    out.delegate = dlgNorm(doc.delegate);
    var seen = {};
    (Array.isArray(doc.items) ? doc.items : []).forEach(function (x) {
      if (!x || typeof x !== "object" || typeof x.id !== "string" || !ITEM_RE.test(x.id) || seen[x.id] || !STATES[x.state]) { out.dropped++; return; }
      seen[x.id] = 1;
      var go = safeHref(x.href, base);
      out.items.push({
        id: x.id,
        title: line(x.title, LIM.title) || "(제목 없음)",
        project: line(x.project, LIM.project),
        kind: KINDS[x.kind] ? x.kind : "task",
        state: x.state,
        step: line(x.step, LIM.step),
        reason: str(x.reason, LIM.reason).trim(),
        href: go ? go.href : "",
        hrefWhere: go ? go.where : "",
        hrefBad: !!(x.href && !go),
        workHref: typeof x.workHref === "string" && x.workHref.length <= 2000 ? x.workHref : "",   /* 맥 업무판이 직접 보낸 대본 주소 — 검증은 home-ops-target.js */
        workHrefBad: x.workHref !== undefined && x.workHref !== null && !(typeof x.workHref === "string" && x.workHref.length <= 2000),
        rev: line(x.rev, LIM.rev),
        summary: str(x.summary, LIM.summary).trim(),
        text: str(x.text, LIM.text),
        textCut: typeof x.text === "string" && x.text.length > LIM.text,
        updatedAt: ms(x.updatedAt),
        goal: line(x.goal, LIM.goal),
        why: line(x.why, LIM.why),
        next: line(x.next, LIM.next),
        sources: srcList(x.sources),
        prepared: prepList(x.prepared),
        paused: x.paused === true,
        missionId: typeof x.missionId === "string" && MID_RE.test(x.missionId) ? x.missionId : "",
        missionRev: line(x.missionRev, LIM.rev),
        mission: line(x.mission, LIM.project),
        missionArchived: x.missionArchived === true,
        missionPaused: x.missionPaused === true,
        flow: flowNorm(x.flow),
        context: ctxNorm(x.context),
        ask: askNorm(x.ask),
        deleg: itemDlgNorm(x.delegate)
      });
    });
    var acks = doc.acks && typeof doc.acks === "object" && !Array.isArray(doc.acks) ? doc.acks : {};
    Object.keys(acks).forEach(function (k) {
      var a = acks[k];
      if (!ID_RE.test(k) || !a || typeof a !== "object") return;
      out.acks[k] = { ok: a.ok === true, message: line(a.message, LIM.msg) };
    });
    return out;
  }

  /* 맡긴 진행 요약(판 전체) — 꼴이 틀리면 없음(null). 숫자는 0 이상 정수만 */
  function cnt(v) { return typeof v === "number" && isFinite(v) && v >= 0 ? Math.floor(v) : 0; }
  function dlgNorm(d) {
    if (!d || typeof d !== "object" || Array.isArray(d)) return null;
    var by = {}, hb = d.handedBy && typeof d.handedBy === "object" && !Array.isArray(d.handedBy) ? d.handedBy : {};
    Object.keys(hb).forEach(function (k) { if (HAND[k]) by[k] = cnt(hb[k]); });
    return { on: d.on === true, id: line(d.id, 80), startedAt: ms(d.startedAt), endedAt: ms(d.endedAt), end: DLG_END[d.end] ? d.end : "", status: line(d.status, 240), resumeAt: ms(d.resumeAt),
      made: cnt(d.made), prepped: cnt(d.prepped), refreshed: cnt(d.refreshed), failed: cnt(d.failed), rounds: cnt(d.rounds), touched: cnt(d.touched), handed: cnt(d.handed), handedBy: by };
  }
  /* 맥이 정한 다음 걸음 — kind 가 여섯 중 하나일 때만 읽는다(아니면 null → 옛 셈 그대로). 글은 한 줄로 다듬고 길이를 자른다. needs 는 중복 없이 몇 개만 */
  var FLOW_KINDS = { ready: 1, wait: 1, security: 1, direction: 1, human: 1, done: 1 };
  function flowNorm(f) {
    if (!f || typeof f !== "object" || Array.isArray(f) || typeof f.kind !== "string" || !FLOW_KINDS.hasOwnProperty(f.kind)) return null;
    var needs = [];
    (Array.isArray(f.needs) ? f.needs : []).forEach(function (n) { var t = typeof n === "string" ? line(n, LIM.flowNeed) : ""; if (t && needs.length < LIM.flowNeeds && needs.indexOf(t) < 0) needs.push(t); });
    return { kind: f.kind, why: line(f.why, LIM.flowWhy), next: line(f.next, LIM.flowNext), needs: needs };
  }
  /* 이 일의 맥락 — 왜 · 이전 태스크 · 끝낸 것 · 최근 기록 · 확정한 앞 단계(글 줄 몇 개만) */
  function lines(v, n, k) { var out = []; (Array.isArray(v) ? v : []).forEach(function (s) { var t = typeof s === "string" ? line(s, k) : ""; if (t && out.length < n && out.indexOf(t) < 0) out.push(t); }); return out; }
  function ctxNorm(c) {
    if (!c || typeof c !== "object" || Array.isArray(c)) return null;
    var o = { why: line(c.why, 300), before: lines(c.before, 3, 200), done: lines(c.done, 3, 160), log: lines(c.log, 3, 200), accepted: lines(c.accepted, 3, 160) };
    return o.why || o.before.length || o.done.length || o.log.length || o.accepted.length ? o : null;
  }
  /* 결재 한 장 — 꼴이 틀리면 null(= 맥락을 모름 → 승인 막힘). ok 는 참일 때만 참이고, 정할 일(decide)은 볼 것 · 내용 · 물음 · 추천이 다 있어야 한다 */
  var ASK_KINDS = { script: 1, decide: 1, use: 1 }, ASK_PREV = { step: 1, checked: 1, dep: 1 };
  function askNorm(a) {
    if (!a || typeof a !== "object" || Array.isArray(a) || a.v !== 1 || typeof a.kind !== "string" || !ASK_KINDS.hasOwnProperty(a.kind)) return null;
    var pv = a.prev && typeof a.prev === "object" && typeof a.prev.how === "string" && ASK_PREV.hasOwnProperty(a.prev.how) ? { how: a.prev.how, title: line(a.prev.title, LIM.askTitle) } : null;
    var md = a.made && typeof a.made === "object" ? { date: /^\d{4}-\d{2}-\d{2}$/.test(a.made.date) ? a.made.date : "", text: line(a.made.text, LIM.askMade) } : null;
    var o = { kind: a.kind, ok: a.ok === true && a.kind !== "script", code: line(a.code, 40), why: line(a.why, LIM.askWhy), n: cnt(a.n), of: cnt(a.of),
      look: line(a.look, LIM.askLook), body: lines(a.body, LIM.askBodyN, LIM.askBody), q: line(a.q, LIM.askQ), rec: line(a.rec, LIM.askRec), then: line(a.then, LIM.askThen),
      prev: pv && pv.title ? pv : null, made: md && (md.date || md.text) ? md : null, src: a.kind === "script" ? str(a.src, LIM.askSrc).trim() : "" };
    if (o.ok && (!o.look || !o.q || (o.kind === "decide" && (!o.body.length || !o.rec)))) { o.ok = false; o.code = "card"; o.why = "볼 것 · 내용 · 물음 · 추천 중 빠진 것이 있어요 — 맥이 다시 정리해 올리면 정해요"; }
    if (!o.ok && !o.why) o.why = "맥이 아직 결재로 올리지 않은 단계예요";
    return o;
  }
  /* 대본부터 정할 차례 — 뒤 단계의 승인 · 수정 지시 · 다시 시도를 모두 막는다 */
  function scriptGate(x) { return !!(x && x.ask && x.ask.kind === "script"); }
  var SCRIPT_WHY = "대본부터 정할 차례예요 — 대본을 컨펌한 뒤에 다음 단계를 물어봐요";
  /* 지금 이 단계를 승인받아도 되나 — 안 되면 까닭 한 줄, 되면 "" */
  function askBlock(board, x) {
    if (scriptGate(x)) return SCRIPT_WHY;
    if (!x || !x.ask) return board && board.caps && board.caps.ask ? "맥이 이 결재의 맥락을 아직 올리지 않았어요 — 추측으로 승인하지 않게 막아 뒀어요" : "맥 실행기가 아직 옛 판이라 이 결재의 맥락을 확인할 수 없어요 — 맥이 새 판을 올리면 승인할 수 있어요";
    return x.ask.ok ? "" : x.ask.why;
  }
  function itemDlgNorm(d) {
    if (!d || typeof d !== "object" || Array.isArray(d)) return null;
    var o = { did: line(d.did, 120), kind: HAND[d.kind] ? d.kind : "", handoff: line(d.handoff, 240) };
    if (!o.kind) o.handoff = "";
    return o.did || o.kind ? o : null;
  }
  /* 미션 하나(서버 id) — { id, rev, paused, name, archived, ids, mixed: 항목마다 rev · 끔이 달라 지금 판을 믿기 어려움 } · 없으면 null */
  function missionOf(board, mid) {
    if (!board || !board.ok || !mid) return null;
    var o = null;
    board.items.forEach(function (x) {
      if (x.missionId !== mid) return;
      if (!o) { o = { id: mid, rev: x.missionRev, paused: x.missionPaused, name: x.mission, archived: x.missionArchived, ids: [], mixed: false }; }
      else if (x.missionRev !== o.rev || x.missionPaused !== o.paused) o.mixed = true;
      o.ids.push(x.id);
    });
    return o;
  }
  /* 자동 진행 대상인지 — 빠지는 까닭 차례: 전체 일시정지 › 미션 꺼짐(먼저) › 이 일 꺼짐. 미션이 꺼져 있어도 개별 끔은 따로 적는다 */
  function autoOf(x, board) {
    var why = [];
    if (board && board.paused) why.push("전체 일시정지 중");
    if (x.missionPaused) why.push("미션 「" + (x.mission || "이름 없음") + "」 꺼짐");
    if (x.paused) why.push(x.missionPaused ? "이 일도 따로 꺼 둠(미션을 켜도 꺼진 채)" : "이 일 꺼 둠");
    return { on: !why.length, mis: x.missionPaused, own: x.paused, why: why };
  }
  /* 켠 일 수 — 판 전체 일시정지는 빼고 센다(스위치 기준). off = 미션 꺼짐 + 이 일만 꺼짐(겹치면 한 번) · own = 이 일 스위치를 끈 일 전부(미션 꺼짐과 겹쳐도) */
  function autoCount(items) {
    var c = { all: 0, on: 0, off: 0, offMis: 0, offOwn: 0, own: 0 };
    (items || []).forEach(function (x) { c.all++; if (x.paused) c.own++; if (x.missionPaused || x.paused) { c.off++; if (x.missionPaused) c.offMis++; else c.offOwn++; } else c.on++; });
    return c;
  }
  /* 자동 진행 화면 값 — 켜짐/끝 · 한 줄 · 넘긴 일(갈래 차례) · 자동 진행으로 한 일 */
  function delegateView(board, now) {
    var d = board && board.ok ? board.delegate : null;
    if (!d) return null;
    var handed = [], did = [];
    board.items.forEach(function (x) {
      if (x.deleg && x.deleg.kind) handed.push(x);
      if (x.deleg && x.deleg.did) did.push(x);
    });
    handed.sort(function (a, b) { return HAND[a.deleg.kind].rank - HAND[b.deleg.kind].rank || byRecent(a, b); });
    did.sort(byRecent);
    var head = d.on ? "자동 진행 중" : (DLG_END[d.end] || "끝났어요");
    var since = d.startedAt ? ago(Math.max(0, now - d.startedAt)) + " 시작" : "";
    var tally = ["초안 " + d.made, d.refreshed ? "새 판 " + d.refreshed : "", "미리 준비 " + d.prepped, d.failed ? "실패 " + d.failed : "", "넘긴 일 " + handed.length].filter(Boolean).join(" · ");
    var left = d.on && d.resumeAt > now ? Math.round((d.resumeAt - now) / 60000) : 0;
    var wait = left <= 0 ? "" : left < 60 ? "다음 진행 약 " + left + "분 뒤" : "다음 진행 약 " + Math.round(left / 60) + "시간 뒤";
    return { on: d.on, head: head, since: since, status: d.status, tally: tally, wait: wait, handed: handed, did: did, d: d };
  }

  /* 근거 자료 — 이름 · 볼트 안 경로를 글로만(링크로 만들지 않는다). 꼴이 틀린 줄은 버린다 */
  function srcList(v) {
    var out = [], seen = {};
    (Array.isArray(v) ? v : []).forEach(function (s) {
      if (out.length >= LIM.srcN || !s || typeof s !== "object") return;
      var label = line(s.label, LIM.srcLabel), path = line(s.path, LIM.srcPath);
      if (!label || !path || seen[label + "|" + path]) return;
      seen[label + "|" + path] = 1; out.push({ label: label, path: path });
    });
    return out;
  }

  /* 미리 만든 다음 단계 초안 — 단계 · 요약 · 자동 검수 통과만. 경로(path) 같은 맥 · 서버 쪽 위치는 읽지 않는다(화면에 안 나감).
     이건 「자료 확정」도 「업무 완료」도 아니다 — 지금 단계를 확정해야 이어서 보이는 초안일 뿐. 꼴이 틀린 칸은 버린다 */
  function prepList(v) {
    var out = [];
    (Array.isArray(v) ? v : []).forEach(function (p) {
      if (out.length >= LIM.prepN || !p || typeof p !== "object" || Array.isArray(p)) return;
      var step = line(p.step, LIM.prepStep), sum = line(p.summary, LIM.prepSum);
      if (!step && !sum) return;
      out.push({ step: step, summary: sum, verified: p.verified === true });
    });
    return out;
  }

  function sort(items) {
    return items.slice().sort(function (a, b) {
      var r = STATES[a.state].rank - STATES[b.state].rank;
      if (r) return r;
      if (a.updatedAt !== b.updatedAt) return b.updatedAt - a.updatedAt;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
  }
  function groupOf(x) { return STATES[x.state] ? STATES[x.state].group : "run"; }
  function counts(items) {
    var c = { all: items.length, decide: 0, stuck: 0, run: 0, done: 0, running: 0, wait: 0, blocked: 0, error: 0 };
    items.forEach(function (x) { c[groupOf(x)]++; if (x.state === "running") c.running++; else if (x.state === "ready" || x.state === "waiting") c.wait++; else if (x.state === "blocked") c.blocked++; else if (x.state === "error") c.error++; });
    return c;
  }
  function projects(items) {
    var m = {};
    items.forEach(function (x) { var p = x.project || ""; m[p] = (m[p] || 0) + 1; });
    return Object.keys(m).sort(function (a, b) { if (!a) return 1; if (!b) return -1; return m[b] - m[a] || (a < b ? -1 : 1); }).map(function (p) { return { name: p, n: m[p] }; });
  }
  function fold(s) { return String(s || "").toLowerCase().replace(/\s+/g, ""); }
  /* 거르기 — 빼기만(차례는 sort 그대로). q 는 띄어쓰기 · 대소문자 무시, 제목 · 프로젝트 · 다음 단계 · 결과 요약 · 이유에서.
     2026-12-25 미션별 보기: mis(자리 열쇠) + misOf(x) → 그 항목의 열쇠 · more(x) → 찾기에 더할 글(미션 이름). 계산은 home-ops-mission.js OPSM */
  function filter(items, f) {
    f = f || {};
    var g = f.st && f.st !== "all" ? f.st : "", p = f.proj, q = fold(f.q), mis = f.mis && typeof f.misOf === "function" ? f.mis : "";
    return items.filter(function (x) {
      if (g && groupOf(x) !== g) return false;
      if (p != null && p !== "*" && (x.project || "") !== p) return false;
      if (mis && f.misOf(x) !== mis) return false;
      if (q && fold([x.title, x.project, x.step, x.summary, x.reason, KINDS[x.kind], STATES[x.state].label, x.flow ? [x.flow.why, x.flow.next, x.flow.needs.join(" ")].join(" ") : "", typeof f.more === "function" ? f.more(x) : ""].join(" ")).indexOf(q) < 0) return false;
      return true;
    });
  }

  /* 판 신선도 — 맥은 바뀐 게 있을 때만 판을 올린다. 그래서 「오래됨」만으로는 맥이 꺼졌다고 하지 않는다.
     「맥 소식 없음」은 둘 중 하나일 때만: ① 「만드는 중」(running)인데 판이 RUN_STALE 넘게 그대로 ② 보낸 명령을 WAIT_LATE 넘게 아무도 안 받음.
     시작 대기 · 기다림(ready · waiting)만 있는 판은 몇 시간 그대로여도 정상(하루 AI 상한 · 판정 대기). */
  function fresh(board, now, cmds) {
    if (!board || !board.ok) return { age: null, stale: false, why: "" };
    var age = board.updatedAt ? Math.max(0, now - board.updatedAt) : null;
    if (age != null && !board.paused && age > RUN_STALE && board.items.some(function (x) { return x.state === "running"; })) return { age: age, stale: true, why: "run" };
    var late = null;
    (cmds || []).forEach(function (c) { var s = cmdState(c, board, now); if (s.phase === "late" && (!late || c.at < late.at)) late = c; });
    if (late) return { age: age, stale: true, why: "cmd", cmdAge: now - late.at };
    return { age: age, stale: false, why: "" };
  }
  function ago(msAgo) {
    if (msAgo == null) return "";
    var s = Math.floor(msAgo / 1000);
    if (s < 45) return "방금";
    var m = Math.round(s / 60); if (m < 60) return m + "분 전";
    var h = Math.floor(m / 60); if (h < 24) return h + "시간 " + (m % 60 ? (m % 60) + "분 " : "") + "전";
    return Math.floor(h / 24) + "일 전";
  }

  /* ---------- 명령 ---------- */
  function cmdId(now, rnd) {
    var r = typeof rnd === "function" ? rnd : Math.random, s = "";
    for (var i = 0; i < 8; i++) s += "abcdefghijklmnopqrstuvwxyz0123456789".charAt(Math.floor(r() * 36));
    return "c" + Math.floor(now).toString(36) + s;
  }
  function cmdNorm(list) {
    return (Array.isArray(list) ? list : []).filter(function (c) {
      return c && typeof c.id === "string" && ID_RE.test(c.id) && ACTIONS.indexOf(c.action) >= 0 && ms(c.at);
    }).map(function (c) {
      return { id: c.id, action: c.action, itemId: typeof c.itemId === "string" ? c.itemId : "", rev: str(c.rev, LIM.rev), note: str(c.note, LIM.note), at: c.at };
    }).sort(function (a, b) { return b.at - a.at; });
  }
  /* 보낸 명령 하나의 지금 — 전송 확인 중(서버 미확인) · 보냄(맥 접수 기다림) · 늦음 안내 · 맥 소식 없음 · 반영됨 · 거절 · 그 뒤 판이 바뀜 · 오래돼 그만 기다림
     pend = 서버가 아직 저장을 확인해 주지 않은 명령 { <명령 id>: 누른 시각 } (이 화면만 앎). open = 이 항목에 새 명령을 막는지.
     ack ok 는 「맥이 반영함」 — 확정은 rev 가 오르며 곧바로 다음 단계로 가므로 accepted 를 기다리지 않는다(2026-12-25 실제 판). */
  function cmdState(c, board, now, pend) {
    var ack = board && board.acks ? board.acks[c.id] : null, age = Math.max(0, now - c.at), mis = isMis(c.action);
    var it = c.itemId && board && board.ok ? (mis ? missionOf(board, c.itemId) : itemOf(board, c.itemId)) : null;
    if (ack && !ack.ok) return { phase: "rejected", tone: "warn", t: "맥이 받지 않았어요" + (ack.message ? " — " + ack.message : ""), open: false };
    if (ack && ack.ok) {
      var t = c.action === "accept" ? "맥이 확정을 반영했어요" + (it && it.state !== "accepted" ? " — 다음 단계로 넘어갔어요 (지금 「" + STATES[it.state].label + "」)" : "")
        : c.action === "revise" ? "맥이 지시를 반영했어요 — 고친 결과를 만들 차례예요"
        : c.action === "retry" ? "맥이 다시 시도를 반영했어요"
        : c.action === "delegate" ? "맥이 자동 진행을 시작했어요 — 진행 · 넘긴 일은 위 「자동 진행」 칸에서 봐요"
        : c.action === "undelegate" ? "맥이 자동 진행을 끝냈어요 — 만든 자료는 그대로예요"
        : c.action === "pauseMission" ? "맥이 이 미션 자동 진행을 껐어요 — 그 안 일은 자동 진행에서 빠져요"
        : c.action === "resumeMission" ? "맥이 이 미션 자동 진행을 켰어요 — 개별로 끈 일은 꺼진 채예요"
        : "맥이 접수해 반영했어요";
      return { phase: "done", tone: "good", t: t + (ack.message ? " · " + ack.message : ""), open: false };
    }
    var pe = pend && Object.prototype.hasOwnProperty.call(pend, c.id) ? pend[c.id] : null, pst = pe && typeof pe === "object" ? pe.st : pe ? "sending" : "";
    if (pst === "unknown") return { phase: "unknown", tone: "warn", t: "저장됐는지 확인하지 못했어요 — 쓴 글은 그대로 있고, 저절로 다시 보내지 않아요. 연결이 돌아오면 「저장 확인」을 눌러 주세요", open: true };
    if (pst === "sending" || pst === "checking") {
      var w = Math.max(0, now - (typeof pe === "object" ? pe.at : pe));
      if (pst === "checking") return { phase: "sending", tone: "warn", t: "응답이 끊겨 서버에 저장됐는지 확인하는 중이에요(다시 보내지 않아요)", open: true };
      return w > SEND_SLOW ? { phase: "sending", tone: "warn", t: "서버 응답이 늦어요 — 전송 확인 중이에요(저장됐는지 아직 몰라요). 다시 누르지 않아도 돼요", open: true }
        : { phase: "sending", tone: "run", t: "전송 확인 중 — 서버가 저장을 확인하는 중이에요", open: true };
    }
    /* 접수 기록 없이 그 항목의 판이 이미 바뀜 — 맥이 받아도 옛 판이라 처리하지 않는다(맥이 오래된 접수 기록을 정리했을 수도) */
    if (it && c.rev && it.rev !== c.rev) return { phase: "moved", tone: "", t: "그 뒤 판이 바뀌었어요 — 지금 판 기준으로 보면 돼요(같은 판 명령은 맥이 한 번만 처리해요)", open: false };
    if (c.itemId && board && board.ok && !it) return { phase: "moved", tone: "", t: mis ? "그 미션이 판에서 빠졌어요" : "그 항목이 판에서 빠졌어요", open: false };
    var m = Math.round(age / 60000);
    if (age > WAIT_GIVEUP) return { phase: "lost", tone: "warn", t: "맥이 " + m + "분째 받지 않았어요 — 맥이 꺼져 있을 수 있어요. 다시 보낼 수 있어요(같은 판 명령은 맥이 한 번만 처리해요)", open: false };
    if (age > WAIT_LATE) return { phase: "late", tone: "warn", t: "보냈어요 · 맥이 " + m + "분째 받지 않았어요 — 맥이 꺼져 있거나 실행기가 멈췄을 수 있어요", open: true };
    if (age > WAIT_SLOW) return { phase: "slow", tone: "run", t: "보냈어요 · 맥이 한 바퀴 도는 중이면 조금 더 걸려요 (" + m + "분째)", open: true };
    return { phase: "sent", tone: "run", t: "보냈어요 · 맥이 받기를 기다리는 중 (맥은 5분마다 확인해요)", open: true };
  }
  function itemOf(board, id) { for (var i = 0; i < board.items.length; i++) if (board.items[i].id === id) return board.items[i]; return null; }
  /* mis: true = 미션 스위치 명령만 · false = 그 밖만 · 안 주면 다(항목 id 와 미션 id 가 우연히 같아도 섞이지 않게) */
  function cmdsFor(cmds, itemId, mis) { return cmds.filter(function (c) { return c.itemId === itemId && (mis == null || isMis(c.action) === !!mis); }); }
  /* 이 항목(또는 판 전체 "")에 아직 끝나지 않은 명령 — 있으면 새 명령을 막는다(두 번 누름 · 다른 기기에서 먼저 보냄) */
  function openCmd(cmds, board, itemId, now, pend, mis) {
    var L = cmdsFor(cmds, itemId, mis);
    for (var i = 0; i < L.length; i++) { var s = cmdState(L[i], board, now, pend); if (s.open) return { cmd: L[i], st: s }; }
    return null;
  }
  /* 이 판(rev)에 이미 받아들여진 명령 — 맥은 한 판에 명령 하나만 받는다(옛 판 다시 쓰기 방지) */
  function usedRev(cmds, board, item, now, action) {
    if (!item || !item.rev) return null;
    var L = cmdsFor(cmds, item.id, action ? isMis(action) : null);
    for (var i = 0; i < L.length; i++) if (L[i].rev === item.rev && (!action || L[i].action === action) && cmdState(L[i], board, now).phase === "done") return L[i];
    return null;
  }

  /* 단추를 켤지 — 화면이 먼저 막고 맥이 rev 로 다시 본다 */
  function can(action, item, board, cmds, now, note, pend) {
    if (!board || !board.ok) return { ok: false, why: "업무 판을 아직 못 읽었어요" };
    if (ACTIONS.indexOf(action) < 0 && !ONE[action]) return { ok: false, why: "모르는 일" };
    if (isWhole(action)) {
      var dl = board.delegate;
      if (action === "pause" && board.paused) return { ok: false, why: "이미 전체 일시정지 중이에요" };
      if (action === "resume" && !board.paused) return { ok: false, why: "전체 일시정지 중이 아니에요" };
      if (action === "delegate") {
        if (!board.caps.delegate) return { ok: false, why: "맥 실행기가 아직 옛 판이라 「자동 진행」을 몰라요 — 맥 실행기를 새 판으로 바꿔야 해요" };
        if (board.paused) return { ok: false, why: "전체 일시정지 중이에요 — 「전체 다시 진행」 뒤에 시작할 수 있어요" };
        if (dl && dl.on) return { ok: false, why: "이미 자동 진행 중이에요" };
      }
      if (action === "undelegate" && !(dl && dl.on)) return { ok: false, why: "자동 진행 중이 아니에요" };
      var og = openCmd(cmds, board, "", now, pend);
      return og ? { ok: false, why: og.st.phase === "unknown" ? "앞서 누른 「" + actLabel(og.cmd) + "」이 저장됐는지 아직 몰라요 — 「저장 확인」을 먼저 눌러 주세요" : "앞서 보낸 「" + actLabel(og.cmd) + "」을 맥이 처리하는 중이에요" } : { ok: true, why: "" };
    }
    if (isMis(action)) {   /* 미션 스위치 — item 은 missionOf 로 찾은 미션(서버 id · rev). 미션 끔이 먼저, 개별 끔은 그대로 둔다 */
      if (!board.caps.missionPause) return { ok: false, why: "맥 실행기가 아직 옛 판이라 미션 자동 진행을 끄고 켤 수 없어요 — 이 일 스위치는 따로 쓸 수 있어요" };
      if (!item || !item.id || !MID_RE.test(item.id)) return { ok: false, why: "맥이 미션 id 를 주지 않은 미션이라 끄고 켤 수 없어요" };
      var cur = missionOf(board, item.id);
      if (!cur) return { ok: false, why: "그 미션이 판에서 빠졌어요" };
      if (cur.mixed || !cur.rev) return { ok: false, why: "미션 상태가 항목마다 달라 지금 판을 믿기 어려워요 — 「다시 받기」 뒤에 해 주세요" };
      if (action === "pauseMission" && cur.paused) return { ok: false, why: "이 미션은 이미 꺼져 있어요" };
      if (action === "resumeMission" && !cur.paused) return { ok: false, why: "이 미션은 이미 켜져 있어요" };
      var om = openCmd(cmds, board, cur.id, now, pend, true);
      if (om) return { ok: false, why: om.st.phase === "unknown" ? "앞서 누른 「" + actLabel(om.cmd) + "」이 저장됐는지 아직 몰라요 — 「저장 확인」을 먼저 눌러 주세요" : "앞서 보낸 「" + actLabel(om.cmd) + "」을 맥이 처리하는 중이에요" };
      if (usedRev(cmds, board, cur, now, action)) return { ok: false, why: "이 미션 판에는 같은 명령을 이미 보냈어요 — 판 반영을 기다려 주세요" };
      return { ok: true, why: "" };
    }
    if (!item) return { ok: false, why: "항목이 판에서 사라졌어요" };
    if (ONE[action]) {   /* 이 일 자동 진행 끔 · 켬 — 자동 진행도 이 일은 건너뛴다(맥 개별 끔). 미션이 꺼져 있어도 바꿀 수 있다(미션을 켤 때 그대로 남음) */
      if (!board.caps.itemPause) return { ok: false, why: "맥 실행기가 옛 판이라 이 일만 끌 수 없어요" };
      if (action === "pauseOne" && item.paused) return { ok: false, why: "이 일은 이미 꺼져 있어요" };
      if (action === "resumeOne" && !item.paused) return { ok: false, why: "이 일은 이미 켜져 있어요" };
      var oi = openCmd(cmds, board, item.id, now, pend);
      return oi ? { ok: false, why: "앞서 보낸 「" + actLabel(oi.cmd) + "」을 맥이 처리하는 중이에요" } : { ok: true, why: "" };
    }
    if (action === "accept" && item.state !== "review") return { ok: false, why: "검토할 결과가 있을 때만 확정할 수 있어요" };
    if (scriptGate(item) && (action === "accept" || action === "revise" || action === "retry")) return { ok: false, why: SCRIPT_WHY };
    if (action === "accept" && askBlock(board, item)) return { ok: false, why: askBlock(board, item) };
    if (action === "retry" && item.state !== "blocked" && item.state !== "error") return { ok: false, why: "막히거나 오류 난 일만 다시 시도해요" };
    if (action === "revise") {
      if (item.state === "accepted") return { ok: false, why: "확정한 결과예요" };
      if (!String(note || "").trim()) return { ok: false, why: "무엇을 고칠지 적어 주세요" };
      if (String(note).trim().length > LIM.note) return { ok: false, why: "지시가 너무 길어요 (" + LIM.note + "자까지)" };
    }
    var o = openCmd(cmds, board, item.id, now, pend);
    if (o) return { ok: false, why: o.st.phase === "sending" ? "앞서 누른 「" + actLabel(o.cmd) + "」의 전송을 확인하는 중이에요" : o.st.phase === "unknown" ? "앞서 누른 「" + actLabel(o.cmd) + "」이 저장됐는지 아직 몰라요 — 「저장 확인」을 먼저 눌러 주세요" : "앞서 보낸 「" + actLabel(o.cmd) + "」을 맥이 아직 처리하는 중이에요" };
    if (usedRev(cmds, board, item, now)) return { ok: false, why: "이 판에는 이미 명령을 보냈어요 — 새 결과를 기다려 주세요" };
    return { ok: true, why: "" };
  }
  function newCmd(action, item, note, now) {
    if (ONE[action]) return item ? { action: ONE[action], itemId: item.id, rev: "", note: "", at: Math.floor(now) } : null;
    if (isMis(action)) return item && item.id && MID_RE.test(item.id) ? { action: action, itemId: item.id, rev: String(item.rev || ""), note: "", at: Math.floor(now) } : null;
    if (ACTIONS.indexOf(action) < 0) return null;
    var whole = isWhole(action);
    if (!whole && !item) return null;
    return { action: action, itemId: whole ? "" : item.id, rev: whole ? "" : item.rev, note: action === "revise" ? String(note || "").trim().slice(0, LIM.note) : "", at: Math.floor(now) };
  }

  /* ---------- 보내기 상자 — 명령당 한 번만 보내고, 응답이 끊기면 같은 id 만 서버에서 읽어 확인 (2026-12-25) ----------
     out = { <명령 id>: { cid, key, doc, at: 누른 시각, st } } — 이 화면만 안다. 서버 문서는 지우지 않는다(타임아웃 뒤 실제로 저장된 명령을 지우던 일).
       sending  = 보냄 · 응답 기다림           checking = 응답이 끊겨 같은 id 를 읽는 중
       unknown  = 읽기도 실패 — 저장됐는지 모름. 새 명령을 막고 자동 재전송 없음(사람이 「저장 확인」)
       failed   = 서버에 없음을 확인 — 사람이 다시 누를 수 있음(같은 내용이면 같은 id 로 보내 두 번 저장되지 않게)
       saved    = 서버 저장 확인 — 실시간 목록에 올 때까지 목록에 끼워 두 번 보내기를 막는다 */
  function sameCmd(a, b) { return !!a && !!b && a.action === b.action && (a.itemId || "") === (b.itemId || "") && (a.rev || "") === (b.rev || "") && (a.note || "") === (b.note || ""); }
  function outCmd(e) { return { id: e.cid, action: e.doc.action, itemId: e.doc.itemId || "", rev: e.doc.rev || "", note: e.doc.note || "", at: e.doc.at }; }
  /* 서버 목록 + 아직 목록에 없는 내 명령(실패 확인된 것은 빼고) */
  function outMerge(cmds, out) {
    var L = (cmds || []).slice(), have = {};
    L.forEach(function (c) { have[c.id] = 1; });
    Object.keys(out || {}).forEach(function (k) { var e = out[k]; if (e && e.st !== "failed" && !have[e.cid]) L.push(outCmd(e)); });
    return L.sort(function (a, b) { return b.at - a.at; });
  }
  /* 서버 목록에 온 것은 상자에서 뺀다 → { out: 남은 상자, landed: [뺀 것] } (실패로 봤던 것도 오면 저장된 것) */
  function outSync(out, cmds) {
    var have = {}, next = {}, landed = [];
    (cmds || []).forEach(function (c) { have[c.id] = 1; });
    Object.keys(out || {}).forEach(function (k) { if (have[k]) landed.push(out[k]); else next[k] = out[k]; });
    return { out: next, landed: landed };
  }
  /* 그 단추(key = 항목 id · 판 전체 "*")의 상자 칸 — 가장 최근 것 */
  function outFor(out, key) {
    var r = null;
    Object.keys(out || {}).forEach(function (k) { var e = out[k]; if (e && e.key === key && (!r || e.at > r.at)) r = e; });
    return r;
  }
  /* 보내기 결과 → 다음 단계. 성공이면 saved, 실패는 어떤 것이든 같은 id 를 읽어 본다(오류 종류로 저장 여부를 짐작하지 않음) */
  function afterPut(err) { return err ? "check" : "saved"; }
  /* 같은 id 읽기 결과 → saved(있음) · failed(서버에 없음 확인) · unknown(읽기 실패) */
  function afterRead(err, got) { if (err) return "unknown"; return got && got.data ? "saved" : "failed"; }
  /* 수정 지시 글이 지금 판이 아닌 판을 보며 쓴 것인지 — 그렇다면 사람이 「지금 판에 쓰기」를 눌러야 보낸다(소리 없이 새 판에 쓰지 않음) */
  function draftOld(d, item) { return !!(d && d.t && d.rev && item && item.rev && d.rev !== item.rev); }
  /* 보낸 지시가 저장된 뒤 칸을 비울지 — 보내는 사이 고친 글이면 남긴다 */
  function draftSent(d, doc) { return !!(d && typeof d.t === "string" && doc && String(d.t).trim().slice(0, LIM.note) === doc.note); }

  /* 오늘 첫 화면 한 줄 · 탭 배지 — 업무 화면 네 칸(home-ops-lane.js OPSL)과 같은 셈. 「내 결정」이 먼저.
     badge = 오류가 있으면 오류 수(경고) · 없으면 내 결정 수(조용한 숫자) — 준비된 자료(AI 준비)는 결정으로 세지 않고 따로 적는다.
     first = 가장 최근 오류 → 없으면 먼저 정할 결정(칸 차례 그대로) → 없으면 latest. latest = 가장 최근에 나온 자료(검토 · 확정) — 「최근 자료」 링크로 늘 남긴다.
     lanes = OPSL.board(판 전체) — 안 주면 여기서 센다(브라우저 window.OPSL · Node require). 못 세면 칸 수는 0 · 배지는 오류만. */
  function byRecent(a, b) { return b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); }
  function laneApi() {
    if (root.OPSL) return root.OPSL;
    try { if (typeof module === "object" && module.exports && typeof require === "function") return require("./home-ops-lane.js"); } catch (e) { /* 칸 계산 없이도 돈다 */ }
    return null;
  }
  function laneCounts(items, LB) {
    var api = LB ? null : laneApi(), B = LB || (api ? api.board(items) : null);
    if (!B) return { decide: 0, do: 0, ai: 0, ref: 0, prep: 0, first: null };
    var prep = (B.sub["ai:prep"] || 0) + (B.sub["ai:done"] || 0);
    return { decide: B.n.decide, do: B.n.do, ai: B.n.ai, ref: B.n.ref, prep: prep, first: B.by.decide[0] || null };
  }
  function glance(board, cmds, now, lanes) {
    if (!board || !board.ok) return { show: false, badge: 0 };
    var c = counts(board.items), fr = fresh(board, now, cmds), L = laneCounts(board.items, lanes);
    var errs = board.items.filter(function (x) { return x.state === "error"; }).sort(byRecent);
    var latest = board.items.filter(function (x) { return x.state === "review" || x.state === "accepted"; }).sort(byRecent)[0] || null;
    var dec = L.first ? itemOf(board, L.first.id) : null;
    return { show: c.all > 0 || board.paused, badge: c.error, c: c, L: L, first: errs[0] || dec || latest, decide: dec, latest: latest, paused: board.paused, stale: fr.stale, staleWhy: fr.why, age: fr.age,
      delegating: !!(board.delegate && board.delegate.on) };
  }
  /* 위 탭 「🛰 업무」 배지 · 읽어 주는 글 — 경고 숫자는 오류만, 그 밖엔 내 결정 수(조용한 숫자). 준비(AI 준비 · 확정 자료)는 결정과 따로 */
  function tabInfo(g) {
    if (!g || !g.show) return { badge: "", tone: "", aria: "" };
    var c = g.c, L = g.L || { decide: 0, do: 0, prep: 0 }, n = function (v) { return v > 99 ? "99+" : String(v); };
    var parts = ["내 결정 " + L.decide + "개", "직접 할 일 " + L.do + "개", "AI 준비 자료 " + L.prep + "개(승인 · 완료 아님)", "처리 중 " + c.running + "개", "대기 " + c.wait + "개", "밖에서 할 일 남음 " + c.blocked + "개"];
    if (c.error) parts.unshift("오류 " + c.error + "개 — 다시 시도 필요");
    var aria = parts.join(" · ") + " — " + GO_ON;
    if (g.paused) return { badge: "⏸", tone: "warn", aria: "전체 일시정지 · " + aria };
    if (c.error) return { badge: n(c.error), tone: "warn", aria: aria };
    if (L.decide) return { badge: n(L.decide), tone: "", aria: aria };
    return { badge: "", tone: "", aria: aria };
  }

  /* ---------- 개관 — 업무(프로젝트 · 강의 · 독립 일)별로 묶어 목표 중심으로 한눈에 ----------
     묶음 열쇠: 강의(course) = 그 강의 이름 · 프로젝트가 있는 태스크 · 프로젝트 = 그 프로젝트 · 프로젝트 없는 태스크 = 「독립 일」 하나.
     누르면 그 묶음의 project 값으로 거른다(filter 의 proj). 최근 결과는 실제로 나온 결과(검토 · 확정)만 — 대기 중 체크자료를 결과로 부풀리지 않는다. */
  var CATS = { project: { icon: "📁", label: "프로젝트" }, course: { icon: "🎓", label: "강의" }, solo: { icon: "📋", label: "독립 일" } };
  var GOAL_HEAD = /^(?:프로젝트(?: 「[^」]{0,120}」)? 목표|강의 목적|태스크 목적)\s*[—-]\s*/;
  function goalText(g) {
    g = String(g || "").trim();
    var m = GOAL_HEAD.exec(g), body = m ? g.slice(m[0].length).trim() : g;
    if (!body || body === "-" || /^목표가 노트에 없어요/.test(g)) return { t: "", missing: true, kind: m && /목적/.test(m[0]) ? "목적" : "목표" };
    return { t: body, missing: false, kind: m && /목적/.test(m[0]) ? "목적" : "목표" };
  }
  /* 강의는 project 가 실제 프로젝트(isProj — 홈 프로젝트 목록)면 그 프로젝트 묶음에, 아니면(옛 판 — project 칸이 강의 이름) 강의 묶음 (2026-12-25) */
  function catOf(x, isProj) { return x.kind === "course" && !(x.project && isProj && isProj(x.project)) ? "course" : x.project ? "project" : "solo"; }
  /* 결정할 것 — 칸은 두되 강요하지 않는다(review 는 볼 때 · 기다리지 않고 다른 일은 계속) */
  function decideText(x) {
    return x.state === "review" ? "자료 확정 또는 수정 요청 · 다른 업무는 이 결정을 기다리지 않아요" : x.state === "blocked" ? "바깥 단계를 직접 하고 준비자료 확정 · 또는 다시 시도" : x.state === "error" ? "다시 시도할지 · 지시를 보낼지" : "";
  }
  function isResult(x) { return (x.state === "review" || x.state === "accepted") && !!x.summary; }
  function overview(items, isProj) {
    var by = {}, order = [];
    sort(items).forEach(function (x) {
      var cat = catOf(x, isProj), key = cat === "solo" ? "solo" : cat + ":" + x.project;
      if (!by[key]) { by[key] = { key: key, cat: cat, name: cat === "solo" ? CATS.solo.label : x.project, proj: cat === "solo" ? "" : x.project, goal: null, n: 0,
        c: { decide: 0, stuck: 0, running: 0, wait: 0, done: 0, blocked: 0, error: 0 }, first: x, decideItem: null, latest: null, updatedAt: 0 }; order.push(key); }
      var g = by[key], gr = groupOf(x);
      g.n++;
      if (gr === "decide") g.c.decide++; else if (gr === "stuck") { g.c.stuck++; g.c[x.state === "error" ? "error" : "blocked"]++; } else if (gr === "done") g.c.done++; else if (x.state === "running") g.c.running++; else g.c.wait++;
      if (x.state === "error" ? !g.decideItem || g.decideItem.state !== "error" : !g.decideItem && (gr === "decide" || gr === "stuck")) g.decideItem = x;
      if (isResult(x) && (!g.latest || x.updatedAt > g.latest.updatedAt)) g.latest = x;
      if (x.updatedAt > g.updatedAt) g.updatedAt = x.updatedAt;
      if ((!g.goal || g.goal.missing) && !(cat === "project" && x.kind === "course")) { var gt = goalText(x.goal); if (!g.goal || !gt.missing) g.goal = gt; }   /* 프로젝트 묶음의 목표는 강의 목적으로 채우지 않는다 */
    });
    var catRank = { project: 0, course: 1, solo: 2 };
    /* 오류 있는 묶음 → 자료 · 보류 있는 묶음 → 그 밖. 같은 칸은 최근에 움직인 묶음 먼저(옛 자료만 쌓인 묶음이 위에 머물지 않게) */
    var urg = function (g) { return g.c.error ? 0 : g.c.decide + g.c.stuck ? 1 : 2; };
    return order.map(function (k) { return by[k]; }).sort(function (a, b) {
      var ua = urg(a), ub = urg(b);
      if (ua !== ub) return ua - ub;
      if (a.updatedAt !== b.updatedAt) return b.updatedAt - a.updatedAt;
      if (catRank[a.cat] !== catRank[b.cat]) return catRank[a.cat] - catRank[b.cat];
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
  }

  /* ---------- 학습 — 이 일의 학습 노트 · 체화 단어장 낱말 (ops.learn/main · 읽기만) ---------- */
  var LEARN_ST = { added: 1, existing: 1, pending: 1, unknown: 1 };
  var DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  /* 날짜 — 「YYYY-MM-DD」 꼴이고 달력에 있는 날만(2026-02-30 같은 것은 "") */
  function learnDay(v) {
    var m = typeof v === "string" ? DAY_RE.exec(v.trim()) : null; if (!m) return "";
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? m[0] : "";
  }
  function learnSt(v) { return typeof v === "string" && LEARN_ST[v] === 1 ? v : "unknown"; }
  function wordKey(t) { return String(t).normalize ? String(t).normalize("NFC").toLowerCase() : String(t).toLowerCase(); }
  /* → { ok, updatedAt, legacy(새 칸이 하나도 없는 옛 판), items: { id: { note, noteTitle, noteSummary, noteDate, noteStatus, old, words: [{ t, meaning, date, status }], terms: [낱말] } } }
     words 는 새 words 먼저, 그다음 옛 terms 중 아직 없는 말(뜻 · 날짜 없음 · 미확인). 같은 말(대소문자 · 유니코드 꼴 무시)은 한 번만. terms 는 그 낱말 글 목록(옛 쓰임) */
  function learnNorm(doc) {
    var out = { ok: false, updatedAt: 0, legacy: true, items: {} };
    try {
      if (!doc || typeof doc !== "object" || doc.version !== 1 || !doc.items || typeof doc.items !== "object" || Array.isArray(doc.items)) return out;
      out.ok = true; out.updatedAt = ms(doc.updatedAt);
      Object.keys(doc.items).forEach(function (id) {
        var v = doc.items[id];
        if (!ITEM_RE.test(id) || !v || typeof v !== "object") return;
        var old = !("noteTitle" in v || "noteSummary" in v || "noteDate" in v || "noteStatus" in v || "words" in v);
        if (!old) out.legacy = false;
        var note = typeof v.noteHref === "string" && NOTE_RE.test(v.noteHref) ? v.noteHref : "", words = [], seen = {};
        var add = function (t, w) {
          var term = line(t, LIM.term), k = term && wordKey(term); if (!term || seen[k] || words.length >= LIM.terms) return; seen[k] = 1;
          words.push({ t: term, meaning: w ? line(w.meaning, LIM.meaning) : "", date: w ? learnDay(w.date) : "", status: w ? learnSt(w.status) : "unknown" });
        };
        (Array.isArray(v.words) ? v.words : []).forEach(function (w) { if (w && typeof w === "object") add(w.term, w); });
        (Array.isArray(v.terms) ? v.terms : []).forEach(function (t) { add(t, null); });
        var title = line(v.noteTitle, LIM.noteTitle);
        if (!note && !title && !words.length) return;
        out.items[id] = { note: note, noteTitle: title, noteSummary: line(v.noteSummary, LIM.noteSummary), noteDate: learnDay(v.noteDate), noteStatus: learnSt(v.noteStatus), old: old,
          words: words, terms: words.map(function (w) { return w.t; }) };
      });
    } catch (e) { return { ok: false, updatedAt: 0, legacy: true, items: {} }; }
    return out;
  }
  function vocabHref(term) { return "../vocab/#list?term=" + encodeURIComponent(term); }
  /* → { note: 주소, noteOwn: 이 일 노트인지, hasNote(제목만 있어도), noteTitle · noteSummary · noteDate · noteStatus, old(옛 판 항목),
         terms: [{ t, href }], words: [{ t, meaning, date, status, href }], n(노트 1 + 낱말 수), added(넣음 수), general: 이 일 것이 없어 일반으로 보냄 } */
  function learnFor(L, id) {
    var v = L && L.ok && L.items && Object.prototype.hasOwnProperty.call(L.items, id) ? L.items[id] : null;
    var words = v ? v.words.map(function (w) { return { t: w.t, meaning: w.meaning, date: w.date, status: w.status, href: vocabHref(w.t) }; }) : [], hasNote = !!(v && (v.note || v.noteTitle));
    return { note: v && v.note ? v.note : LEARN_GENERAL.note, noteOwn: !!(v && v.note), hasNote: hasNote,
      noteTitle: v ? v.noteTitle : "", noteSummary: v ? v.noteSummary : "", noteDate: v ? v.noteDate : "", noteStatus: v && hasNote ? v.noteStatus : "", old: !!(v && v.old),
      terms: words.map(function (w) { return { t: w.t, href: w.href }; }), words: words, n: (hasNote ? 1 : 0) + words.length,
      added: (hasNote && v.noteStatus === "added" ? 1 : 0) + words.filter(function (w) { return w.status === "added"; }).length, vocab: LEARN_GENERAL.vocab, general: !v };
  }

  var api = {
    GO_ON: GO_ON, tabInfo: tabInfo, ID_RE: ID_RE, ITEM_RE: ITEM_RE, NOTE_RE: NOTE_RE, LEARN_GENERAL: LEARN_GENERAL, KINDS: KINDS, KIND_ICON: KIND_ICON, STATES: STATES, GROUPS: GROUPS, ACTIONS: ACTIONS, ACT_LABEL: ACT_LABEL, LIM: LIM, CATS: CATS,
    HAND: HAND, DLG_END: DLG_END, ONE: ONE, actLabel: actLabel, MID_RE: MID_RE, isMis: isMis, missionOf: missionOf, autoOf: autoOf, autoCount: autoCount, isWhole: isWhole, dlgNorm: dlgNorm, ctxNorm: ctxNorm, itemDlgNorm: itemDlgNorm, delegateView: delegateView,
    POLL: POLL, SEND_SLOW: SEND_SLOW, WAIT_SLOW: WAIT_SLOW, WAIT_LATE: WAIT_LATE, WAIT_GIVEUP: WAIT_GIVEUP, RUN_STALE: RUN_STALE, STALE_BOARD: STALE_BOARD,
    safeHref: safeHref, norm: norm, sort: sort, groupOf: groupOf, counts: counts, projects: projects, filter: filter, fresh: fresh, ago: ago,
    cmdId: cmdId, cmdNorm: cmdNorm, cmdState: cmdState, itemOf: itemOf, cmdsFor: cmdsFor, openCmd: openCmd, usedRev: usedRev, can: can, newCmd: newCmd, glance: glance,
    askNorm: askNorm, askBlock: askBlock, scriptGate: scriptGate, SCRIPT_WHY: SCRIPT_WHY,
    sameCmd: sameCmd, outCmd: outCmd, outMerge: outMerge, outSync: outSync, outFor: outFor, afterPut: afterPut, afterRead: afterRead, draftOld: draftOld, draftSent: draftSent,
    goalText: goalText, catOf: catOf, prepList: prepList, laneCounts: laneCounts, decideText: decideText, isResult: isResult, overview: overview, learnNorm: learnNorm, learnFor: learnFor, vocabHref: vocabHref, learnDay: learnDay, wordKey: wordKey
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OPS = api;
})(typeof window !== "undefined" ? window : globalThis);
