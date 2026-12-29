/* 💬 업무 탭 · 태스크 방 안내 (2026-12-29 — 업무 대화와 업무진행을 한 탭으로 합치며)
   태스크 방에서 처음 쓰는 사람이 한눈에: 무엇을 쓰나 → 어떤 스킬이 돌고 → 결과가 어디 생기고 → 어디서 검수 · 고치나.
   종류별 글은 새로 적지 않고 분류표(work-kinds.json — in · skills · out · review · how · gate)를 그대로 쓴다(15가지 모두 같은 틀).
   · 채우기 글(재료 · 예문 · 수정 요청 · 연습)은 대화 칸에 「뒤에 붙이기」로만 넣는다 — 보내기 · 확정은 사람이 누른다(여기엔 보내는 길이 없다).
   · 진행 상황은 기록에서 읽은 것만(상태 · 이 일 번호가 적힌 결과 기록 · 내 확인 · 오늘 할 일) — 기록이 없으면 「아직 없음」이라 쓰고 완료로 짐작하지 않는다.
   · 영상 · 외부 자료 링크는 도움말(참고) — Brainy 의 기능이 아니라 남의 화면에서 같은 흐름을 보는 곳.
   순수 계산 — 브라우저(window.TGUIDE)와 node 시험(tests/home/talkguide.cjs) 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var V = "https://www.youtube.com/watch?v=70fqh_KXjeY&t=";
  /* 참고 영상 · 자료 — 종류(kinds)가 맞는 것 먼저, 나머지는 「공통」. 시각은 실제 장면 */
  var VIDEOS = [
    { id: "sync", href: V + "458s", at: "7:38", label: "자막 싱크 고치기", kinds: ["subtitle"] },
    { id: "skill", href: V + "551s", at: "9:11", label: "작업지시서로 스킬 만들기", kinds: [] },
    { id: "compare", href: V + "581s", at: "9:41", label: "기존 결과와 비교해 검수", kinds: [] },
    { id: "retest", href: V + "622s", at: "10:22", label: "새 영상으로 다시 시험", kinds: ["shorts", "subtitle"] }
  ];
  var PAGES = [
    { id: "grow", href: "https://jocoding.net/macbookguyver/gmovie/#grow", label: "채널 키우기 흐름" },
    { id: "apply", href: "https://jocoding.net/macbookguyver/gmovie/#apply", label: "스킬 적용 흐름" }
  ];
  function s(x) { return String(x == null ? "" : x).trim(); }
  function skillsTx(K) { return (K.skills || []).length ? K.skills.join(" → ") : "정해진 스킬 없음"; }
  function reviewTx(K) { return K.review && K.review.label ? K.review.label : "이 대화 안 결과"; }

  /* 대화 칸에 붙일 글 — 모두 「뒤에 붙이기」 전용 */
  function fills(K) {
    var inn = s(K.in) || "이 일에 쓸 자료", out = s(K.out) || "결과", rv = reviewTx(K);
    return {
      material: "[재료] " + inn + "\n- (여기에 붙이거나 위치를 적어요)\n[원하는 결과] " + out + "\n[검수할 곳] " + rv,
      example: "이 재료로 「" + out + "」 만들어 줘. 순서는 " + skillsTx(K) + ". 다 되면 결과 위치와 내가 볼 곳(" + rv + ")을 알려 줘. 확정 · 게시는 내가 볼 때까지 하지 마.",
      revise: "검수해 보니 고칠 점이 있어:\n- 어디: (몇 번째 줄 · 몇 초 · 어느 칸)\n- 지금: \n- 이렇게: \n다른 부분은 그대로 두고 이것만 고쳐 줘.",
      practice: "[연습 한 건] 1분 안팎의 연습용 자료 하나로 「" + out + "」을 만들어 보자. 다 되면 고칠 점 한 곳만 골라 수정 요청을 해 볼게. 실제 게시 · 전송은 하지 마.",
      /* 고치기 세 갈래 — 이번 결과만(기본) · 이 프로젝트 기준 제안 · 되풀이 스킬 개선 제안. 제안 둘은 정하지 않고 「제안」으로만 적는다 */
      rule: "[프로젝트 기준 제안 — 이번 결과 수정과 따로] 이 프로젝트에서 앞으로도 지킬 기준으로 제안해:\n- 기준: \n- 왜: (이번 결과에서 본 점)\n이번 건은 이번 건대로 고치고, 이 기준은 제안으로만 남겨 줘(내가 정하기 전엔 적용 · 저장하지 마).",
      skill: "[스킬 개선 제안 — 이번 결과 수정과 따로] 같은 일을 되풀이할 때 " + skillsTx(K) + " 쪽에 고칠 점으로 제안해:\n- 무엇을: \n- 왜: (이번에 되풀이된 실수)\n스킬 · 지침은 바꾸지 말고 제안 글로만 보여 줘(내가 「넣어」 한 뒤에만)."
    };
  }
  /* 검수할 항목 — 분류표 값에서만 */
  function checks(K) {
    var L = [];
    if (s(K.out)) L.push("결과가 「" + s(K.out) + "」 모양인가");
    if (s(K.in)) L.push("재료(" + s(K.in) + ")를 빠짐없이 썼나");
    if (s(K.gate)) L.push("지킬 선 — " + s(K.gate));
    L.push("검수 자리 — " + reviewTx(K));
    return L;
  }
  function videos(kindId) {
    var mine = VIDEOS.filter(function (v) { return v.kinds.indexOf(kindId) >= 0; }), rest = VIDEOS.filter(function (v) { return v.kinds.indexOf(kindId) < 0; });
    return mine.map(function (v) { return Object.assign({ fit: true }, v); }).concat(rest.map(function (v) { return Object.assign({ fit: false }, v); }));
  }
  /* 지금 크게 보일 행동 하나 — 기록에 있는 사실로만 고른다.
     o: { mine(내 확인 수), done(끝), reviewHref, hasRun(이 일 번호 결과 기록) } */
  function main(o) {
    o = o || {};
    if (o.mine) return { id: "decide", label: "✋ 검수하기 — 결재 한 장 열기", why: "맥이 올린 확인할 것이 " + o.mine + "개 있어요" };
    if (o.done) return o.reviewHref ? { id: "see", label: "👀 결과 보기", why: "끝난 일이에요 — 결과만 볼 수 있어요" } : { id: "none", label: "", why: "끝난 일이에요" };
    if (o.hasRun && o.reviewHref) return { id: "review", label: "👀 결과 검수하러 가기", why: "이 일 번호로 적힌 결과 기록이 있어요 — 검수 자리에서 보고, 고칠 점은 아래 「수정 요청 예문」으로" };
    return { id: "write", label: "✍ 재료 · 요청 쓰기", why: "대화 칸에 재료와 원하는 결과를 채워요 — 넣기만 하고, 보내기는 직접 눌러요" };
  }
  /* 진행 상황 — 근거가 있는 줄만. 근거 없는 칸은 「아직 없음」 */
  function steps(o) {
    o = o || {};
    var L = [];
    L.push({ id: "state", label: "상태", value: s(o.stateLabel) || "모름", src: "태스크 · 업무판" });
    L.push(o.run ? { id: "run", label: "결과 기록", value: (o.run.d ? o.run.d + " " : "") + s(o.run.tx), src: "작업실 기록 중 이 일 번호 " + s(o.wk), ok: true }
      : { id: "run", label: "결과 기록", value: "아직 없음", src: "이 일 번호(" + s(o.wk) + ")가 적힌 기록이 없어요 — 완료로 보지 않아요" });
    L.push(o.mine ? { id: "review", label: "검수", value: "확인 기다림 " + o.mine + "개", src: "업무판 결재 한 장", warn: true }
      : { id: "review", label: "검수", value: o.done ? "끝(태스크 · 업무판 기준)" : "기다리는 확인 없음", src: o.reviewLabel ? "검수 자리 · " + o.reviewLabel : "업무판" });
    if (o.today) L.push({ id: "today", label: "오늘 할 일", value: o.today, src: "오늘 할 일 목록" });
    return L;
  }
  /* 고치기 세 갈래 — 기본은 이번 결과 수정 */
  var FIX = [
    { id: "revise", label: "🔧 이번 결과 수정", note: "기본 — 이번 결과만 고쳐요" },
    { id: "rule", label: "📏 프로젝트 기준 제안", note: "앞으로도 지킬 기준 — 제안으로만" },
    { id: "skill", label: "🧰 스킬 개선 제안", note: "되풀이되는 일의 스킬 — 제안으로만" }
  ];

  /* ---------- 내 일 — 지금 할 일 한 건 고르기 ----------
     rows: [{ wk, title, state: { main, base, mine, direct }, day: "doing" | "todo" | "" }] — 보류 · 끝은 뺀다.
     급한 순: 내 확인 › 오늘 하는 중 › 오늘 담은 일 › 진행 중 › 직접 몫 › 다음. 같은 칸이면 들어온 차례 그대로. 이유는 기록에 있는 사실만 */
  var NOW_ORDER = [
    ["mine", function (r) { return r.state.mine > 0; }, function (r) { return "맥이 올린 확인 " + r.state.mine + "개가 기다려요"; }],
    ["daydoing", function (r) { return r.day === "doing"; }, function () { return "오늘 할 일에서 하는 중이에요"; }],
    ["daytodo", function (r) { return r.day === "todo"; }, function () { return "오늘 할 일에 담은 일이에요"; }],
    ["doing", function (r) { return r.state.base === "doing"; }, function () { return "진행 중인 일이에요"; }],
    ["direct", function (r) { return !!r.state.direct; }, function () { return "사람이 직접 할 몫이 있어요"; }],
    ["todo", function (r) { return r.state.base === "todo"; }, function () { return "다음에 할 일이에요"; }]
  ];
  function rank(rows) {
    var out = [];
    (rows || []).forEach(function (r, i) {
      if (!r || !r.state || r.state.main === "hold" || r.state.main === "done") return;
      for (var k = 0; k < NOW_ORDER.length; k++) if (NOW_ORDER[k][1](r)) { out.push({ r: r, why: NOW_ORDER[k][2](r), tier: NOW_ORDER[k][0], at: k, i: i }); return; }
    });
    return out.sort(function (a, b) { return a.at - b.at || a.i - b.i; });
  }
  /* 큰 단추 글 — 내 확인은 결재로(두 번 안에), 그 밖은 그 일 대화로. 동사는 분류표 이름 그대로 */
  function verb(tier, kindLabel) {
    if (tier === "mine") return "✋ 검수하기";
    return "💬 " + (s(kindLabel) || "이 일") + " 이어 하기";
  }
  /* 세는 기준 — 화면에 그대로 적는다 */
  var COUNT_RULE = "내 확인 = 맥이 올린 결재를 기다리는 일 · 진행 중 = 태스크 상태가 「진행」인 일(겹치면 둘 다 셈)";
  function counts(rows) {
    var m = 0, d = 0;
    (rows || []).forEach(function (r) { if (!r || !r.state || r.state.main === "hold" || r.state.main === "done") return; if (r.state.mine > 0) m++; if (r.state.base === "doing") d++; });
    return { mine: m, doing: d };
  }

  /* ---------- ＋ 새 일 — 비슷한 기존 일 먼저(낱말이 겹치는 것만 · 합치지 않음) ---------- */
  function words(t) {
    var x = s(t); try { x = x.normalize("NFC"); } catch (e) {}
    return x.toLowerCase().replace(/^t-\s*/, "").split(/[^0-9a-z\uac00-\ud7a3]+/).filter(function (w) { return w.length >= 2; });
  }
  function similar(q, rows, max) {
    var Q = words(q); if (!Q.length) return [];
    var hit = function (w, W) { return W.some(function (x) { return x === w || (w.length >= 2 && x.indexOf(w) === 0) || (x.length >= 2 && w.indexOf(x) === 0); }); };
    return (rows || []).map(function (r, i) {
      var W = words(r.title), n = Q.filter(function (w) { return hit(w, W); }).length;
      return { r: r, n: n, i: i, score: n / Q.length };
    }).filter(function (x) { return x.n > 0 && (x.n >= 2 || x.score >= 0.5); })
      .sort(function (a, b) { return b.score - a.score || b.n - a.n || a.i - b.i; }).slice(0, max || 5).map(function (x) { return x.r; });
  }

  /* ---------- 보류 · 끝 — 재개 조건 글(바꾸는 곳은 작업실 그 태스크) ---------- */
  function holdTx(why) {
    var w = why && s(why.tx);
    return { why: w ? w : "적힌 보류 사유가 없어요", src: why && why.src ? s(why.src) : "", resume: w ? "이 사유가 풀리면 작업실 그 태스크에서 「진행」으로 바꿔 다시 시작해요" : "무엇이 풀리면 다시 할지 먼저 적어 두면 좋아요 — 상태는 작업실 그 태스크에서 바꿔요" };
  }

  /* ---------- T3 — 요청 · 실행 · 완료를 나눠 읽기 ----------
     o: { sent(초안 열기를 누른 시각), run(이 일 번호가 적힌 결과 기록), mine, done } — 기록에 있는 만큼만 */
  function t3Stage(o) {
    o = o || {};
    if (o.done) return { id: "done", label: "끝", note: "태스크 · 업무판이 끝이라고 적은 일" };
    if (o.run && o.mine) return { id: "review", label: "실행 기록 있음 · 검수 기다림", note: "실행은 됐지만 완료는 사람이 검수한 뒤" };
    if (o.run) return { id: "ran", label: "실행 기록 있음 · 완료 아님", note: "이 일 번호가 적힌 결과 기록이 있어요 — 검수 전에는 완료가 아니에요" };
    if (o.sent) return { id: "asked", label: "요청만 함 · 실행 미확인", note: "T3 초안 열기를 누른 시각만 있어요 — 보낸 것 · 실행된 것이 아니에요" };
    return { id: "none", label: "아직 요청 없음", note: "" };
  }

  /* ---------- Slack 글 연결 — 붙인 주소만 보고 검증 요청 초안을 만든다(읽기 · 저장 · 보내기 없음) ----------
     c: TSLACK.parse 결과(팀 · 채널 · 방). 주소의 팀 · 회사 주소 · 채널이 설정 안의 것일 때만 「설정 안의 방」 */
  var SL_ARCH = /^\/archives\/([CG][A-Z0-9]{8,12})\/p(\d{16})$/, SL_CLIENT = /^\/client\/(T[A-Z0-9]{8,12})\/([CG][A-Z0-9]{8,12})(?:\/thread\/([CG][A-Z0-9]{8,12})-(\d{10}\.\d{6}))?$/;
  function slackChans(c) {
    var L = [];
    if (!c) return L;
    L.push({ ch: c.channel, label: "업무 입구" });
    Object.keys(c.rooms || {}).forEach(function (k) { L.push({ ch: c.rooms[k], label: "공통 전문방 · " + k }); });
    Object.keys(c.projects || {}).forEach(function (p) {
      var P = c.projects[p] || {};
      if (P.channel) L.push({ ch: P.channel, label: p + " · 기본방", project: p });
      Object.keys(P.rooms || {}).forEach(function (k) { L.push({ ch: P.rooms[k], label: p + " · " + k, project: p }); });
      Object.keys(P.spaces || {}).forEach(function (k) { L.push({ ch: P.spaces[k].channel, label: p + " · " + (P.spaces[k].label || k), project: p }); });
    });
    return L;
  }
  function slackLink(url, c) {
    var u; try { u = new URL(s(url)); } catch (e) { return { ok: false, why: "Slack 글 주소가 아니에요 — 글의 「링크 복사」로 받은 주소를 붙여요" }; }
    if (u.protocol !== "https:") return { ok: false, why: "https 주소만 받아요" };
    if (!c) return { ok: false, why: "Slack 설정(팀 · 채널)이 아직 없어요 — 설정을 먼저 맥에서 정해요" };
    var host = u.hostname.toLowerCase(), ch = "", ts = "", parent = "", m;
    if ((m = SL_ARCH.exec(u.pathname)) && /\.slack\.com$/.test(host) && host !== "app.slack.com") {
      if (!c.domain || host !== c.domain) return { ok: false, why: "설정한 회사 Slack 주소가 아니에요" };
      ch = m[1]; ts = m[2].slice(0, 10) + "." + m[2].slice(10);
      var tt = u.searchParams.get("thread_ts") || "";
      if (tt) { if (!/^\d{10}\.\d{6}$/.test(tt)) return { ok: false, why: "댓글 주소의 원글 번호가 이상해요" }; if (tt !== ts) parent = tt; }
    } else if ((m = SL_CLIENT.exec(u.pathname)) && host === "app.slack.com") {
      if (m[1] !== c.team) return { ok: false, why: "설정한 팀이 아니에요" };
      ch = m[2]; if (m[4]) { if (m[3] !== ch) return { ok: false, why: "채널과 스레드가 서로 달라요" }; ts = m[4]; }
      if (!ts) return { ok: false, why: "채널 주소예요 — 원글이나 댓글의 「링크 복사」 주소를 붙여요" };
    } else return { ok: false, why: "Slack 글 주소 꼴이 아니에요 — 글의 「링크 복사」로 받은 주소를 붙여요" };
    var known = slackChans(c).filter(function (x) { return x.ch === ch; })[0];
    if (!known) return { ok: false, why: "설정한 팀 · 채널 밖의 글이에요 — 여기서는 받지 않아요" };
    return { ok: true, ch: ch, ts: parent || ts, reply: parent ? ts : "", place: known.label, project: known.project || "" };
  }
  function slackDraft(x, o) {
    o = o || {};
    return ["Slack 글 연결 검증 요청 — 아직 연결 아님", "- 일 번호: " + s(o.wk), "- 붙인 글: " + (x.reply ? "댓글(원글 번호 " + x.ts + " · 댓글 번호 " + x.reply + ")" : "원글(번호 " + x.ts + ")"),
      "- 채널: " + x.ch + " (설정의 " + x.place + ")", "- 부탁: 이 글이 이 일의 원글이 맞는지 맥에서 확인한 뒤, 맞으면 원글 연결(bindings)에 넣을지 물어봐 줘.",
      "- 홈은 Slack 글을 읽거나 연결을 저장하거나 보내지 않았어요. 기존 원글 연결은 그대로 둬요."].join("\n");
  }

  var api = { FIX: FIX, rank: rank, verb: verb, COUNT_RULE: COUNT_RULE, counts: counts, similar: similar, holdTx: holdTx, t3Stage: t3Stage, slackLink: slackLink, slackDraft: slackDraft, VIDEOS: VIDEOS, PAGES: PAGES, fills: fills, checks: checks, videos: videos, main: main, steps: steps, skillsTx: skillsTx, reviewTx: reviewTx };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TGUIDE = api;
})(typeof window !== "undefined" ? window : globalThis);
