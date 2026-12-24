/* 🛰 업무 판 「네 칸」 계산 (2026-12-25 — 동욱 승인: 자율 처리 강화 · 브레이니 홈 업무판 개편)
   맥 실행기(ops_runner.py)가 올리는 지금 판 그대로를 읽는다 — 새 필드에 기대지 않는다(state · reason · step · summary · text · kind · title 만).
   네 칸 = 동욱이 다음에 해야 할 것 기준 하나씩(겹치지 않음):
     decide 내 결정      — 판단 · 추천안 승인(조건 없는 「결정:」 줄 · 맥이 「동욱 결정」으로 표시한 단계 · AI 추천안)
     do     직접 할 일   — 오류 · 외부 단계 보류 · 실습(학습) · 자료 필요 · 현장 · 실측 · 마무리
     ai     AI가 처리한 일 — 완료(확정) · 준비(내 몫 없이 쓰면 되는 자료) · 진행 · 대기
     ref    참고자료     — 다른 항목에서 보는 일 · 현황 정리
   결재로 몰지 않는다: 실습안 · 빈 표 · 참고 · 단순 대기는 내 결정이 아니다. 「…이면 / 점검 후 / 할 때」 처럼 앞일에 달린 결정도 지금 결정이 아니다.
   누락 막기: 오류 · 외부 보류 · 자료 필요는 어느 칸에 있든 딱지로 남기고 따로 센다.
   읽는 글 꼴(ops_runner.py review_reason · local_material · 초안 「## 남은 결정·실행 (동욱)」 · 옛 초안 「## 동욱이 확인·결정할 것」)이 바뀌면 여기와 tests/home/ops-lane.cjs 를 같이.
   ⏱ 화면 체류(1주 시험) — 이 기기 localStorage 에만. 서버 · 개인정보 없음. 화면이 보이고 창에 초점이 있을 때만 잼(실제 업무 시간이 아님).
   순수 계산 — 브라우저(window.OPSL)와 Node 단위 시험 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var LANES = [
    { id: "decide", label: "내 결정", short: "내 결정", icon: "🖊", help: "판단 · 추천안 승인이 필요한 일 — 이것만 정하면 맥이 이어 가요" },
    { id: "do", label: "직접 할 일", short: "직접", icon: "✋", help: "현장 · 실측 · 실습 · 로그인처럼 직접 해야 하는 일 — AI가 준비자료를 만들어 뒀어요" },
    { id: "ai", label: "AI가 처리한 일", short: "AI 처리", icon: "🤖", help: "지금 내 몫이 없는 일 — 준비(써도 되는 자료) · 완료(확정) · 진행 · 대기" },
    { id: "ref", label: "참고자료", short: "참고", icon: "📎", help: "볼 때 보면 되는 것 — 다른 항목에서 진행하거나 현황만 정리한 것" }
  ];
  var LANE = {}; LANES.forEach(function (l, i) { LANE[l.id] = l; l.rank = i; });
  /* 칸 안의 작은 묶음 — 차례 = 먼저 볼 것 */
  var SUBS = {
    decide: [["pick", "결정"]],
    do: [["error", "오류"], ["ext", "외부 단계"], ["data", "자료 필요"], ["learn", "실습"], ["field", "현장"], ["check", "실측"], ["finish", "마무리"], ["hand", "직접"]],
    ai: [["done", "완료"], ["prep", "준비"], ["run", "진행 중"], ["wait", "대기"]],
    ref: [["ref", "참고"]]
  };
  var SUB_LABEL = {}, SUB_RANK = {};
  Object.keys(SUBS).forEach(function (k) { SUBS[k].forEach(function (s, i) { SUB_LABEL[k + ":" + s[0]] = s[1]; SUB_RANK[k + ":" + s[0]] = i; }); });

  /* ---------- 글 읽기 ---------- */
  var ASK_HEAD = /^##\s*남은 결정[^\n]*$/m, OLD_HEAD = /^##\s*동욱이 확인[^\n]*$/m;
  function section(text, re) {
    var m = re.exec(text || ""); if (!m) return null;
    var body = String(text).slice(m.index + m[0].length);
    var nx = /^##\s/m.exec(body); if (nx) body = body.slice(0, nx.index);
    return body.split("\n").map(function (l) { return l.trim(); }).filter(function (l) { return /^[-*]\s/.test(l); }).map(function (l) { return l.replace(/^[-*]\s+/, "").replace(/\*\*/g, "").trim(); }).filter(Boolean);
  }
  var NONE = /^(?:없음|해당 없음|none)[.。]?$/i;
  var ROW = /^(결정|실행)\s*(?:\(([^)]{0,20})\))?\s*[:：]\s*(.*)$/;
  var DECIDE_W = /확정|정하|정해|정할|결정|고르|골라|선택|승인|할지|볼지|쓸지|갈지/;
  /* 앞일에 달린 결정 — 지금 정할 것이 아님 */
  var COND = /(?:점검|확인|대조|비교|실행|측정|시험)\s?(?:후|뒤)|본 뒤|보고 나서|결과를 보고|(?:이|라|으|하|나오|있으|없으|려)면(?=[\s,.]|$)|(?:없을|있을|할|일|될)\s?때|뒤에도|이후에/;
  /* 초안의 「남은 결정·실행」 → { found, picks: 지금 정할 결정 조각, later: 앞일에 달린 결정, acts: [{ t, k: ext|data|plain }] } */
  function asks(text) {
    var L = section(text, ASK_HEAD), out = { found: !!L, picks: [], later: [], acts: [] };
    (L || []).forEach(function (l) {
      var m = ROW.exec(l), kind = m ? m[1] : DECIDE_W.test(l) ? "결정" : "실행", tag = m ? m[2] || "" : "", body = (m ? m[3] : l).trim();
      if (!body || NONE.test(body)) return;
      if (kind === "결정") {
        parts(body).forEach(function (p) { (COND.test(p) ? out.later : out.picks).push(p); });
      } else out.acts.push({ t: body, k: /바깥/.test(tag) ? "ext" : /자료/.test(tag) ? "data" : "plain" });
    });
    return out;
  }
  /* 결정 한 줄을 조각으로 — 「A, B, C」 · 「문장. 문장」 (괄호 안 쉼표는 그대로) */
  function parts(s) {
    var out = [], buf = "", depth = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if ("(（「『[".indexOf(ch) >= 0) depth++;
      else if (")）」』]".indexOf(ch) >= 0) depth = Math.max(0, depth - 1);
      if (!depth && (ch === "," || ch === ";" || ((ch === "." || ch === "。") && /\s/.test(s.charAt(i + 1) || " ")))) { if (buf.trim()) out.push(buf.trim()); buf = ""; continue; }
      buf += ch;
    }
    if (buf.trim()) out.push(buf.trim().replace(/[.。]$/, ""));
    return out;
  }
  function oldAsks(text) { return section(text, OLD_HEAD) || []; }

  /* ---------- 신호 ---------- */
  var PRACTICE_T = /실습|연습|강의/;
  var PRACTICE_S = /(?:^|[\s(])(?:CH|Ch)\s?\d|(?:^|[\s(])P\d\b|Part\s?\d/;
  var LACK = /(?:자료|원문|목록|기록|출처|이름|내용|결과|대본|녹음|파일|링크|코드|화면)[^.,。\n]{0,14}(?:없어|없고|없으니|없습니다|없음|붙어 있지 않|붙지 않)|못\s?했|미확인|확인 필요|보지 못했|붙여 주|알려 주|찾아 붙|준비해 주/;
  var FIELD = /방문|상담|대화하|통화|연락|만나|만남|촬영|녹음하|발송|게시|집행|결제|신청하|로그인|설치|🔑/;
  var CHECK = /확인|대조|측정|재기|재고|점검|시험|숫자|수치|채우|기록표|실측|조회/;
  var RECO = /권(?:합니다|하며|해요|장합니다)|제안합니다|추천합니다|추천해요/;
  var REF_STEP = /현황|요약|보고|조사|정리본|브리핑/;
  var FORM_DECIDE = /동욱 결정이 걸린/;          /* review_reason — 맥이 판단 단계로 본 것 */
  var FORM_ASKS = /동욱 몫은 「남은 결정·실행」/;   /* review_reason — 자료는 내부용 · 남은 결정·실행 N건 */
  var POINT = /태스크 항목에서|중복 방지|판정에서 봐요|남은 실습 칸 없음|할 단계가 없어요/;
  var FINISH = /동욱이 (?:노트에서 )?직접|완료 처리/;
  function practice(x) { return x.kind === "course" || PRACTICE_T.test(x.title || "") || PRACTICE_S.test(x.step || ""); }
  function first(re, list) { for (var i = 0; i < list.length; i++) if (list[i] && re.test(list[i])) return list[i]; return ""; }
  function cut(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  /* 「초안」이 들어간 단계는 AI가 만든 것 — 단계 글로 현장 · 실측을 정하지 않는다 */
  function stepSig(step) { return /초안/.test(step || "") ? "" : String(step || ""); }

  /* 항목 하나 → { lane, sub, line, tags: [{ t, tone }], picks, later, acts, lack, prep, why } */
  function lane(x) {
    var st = x.state, text = x.text || "", reason = x.reason || "", step = x.step || "", sum = x.summary || "";
    var A = asks(text), O = A.found ? [] : oldAsks(text);
    var actsT = A.acts.map(function (a) { return a.t; });
    var lackSrc = [sum].concat(actsT, O, A.picks), lackHit = first(LACK, lackSrc) || (A.acts.some(function (a) { return a.k === "data"; }) ? (A.acts.filter(function (a) { return a.k === "data"; })[0].t) : "");
    var r = { lane: "ai", sub: "wait", line: "", tags: [], picks: A.picks, later: A.later, acts: A.acts, old: O, lack: !!lackHit, prep: !!(sum || text) && (st === "review" || st === "blocked" || st === "error"), why: "" };
    var tag = function (t, tone) { r.tags.push({ t: t, tone: tone || "" }); };
    var set = function (ln, sb, why, line) { r.lane = ln; r.sub = sb; r.why = why; r.line = cut(line, 140); };
    var sig = [stepSig(step)].concat(actsT, O).join(" \n ");
    if (st === "error") set("do", "error", "오류", reason || step);
    else if (st === "blocked") set("do", "ext", "외부 단계 보류", "직접: " + (step || sum));
    else if (st === "accepted") set("ai", "done", "확정됨", sum || step);
    else if (st === "running") set("ai", "run", "처리 중", step || reason);
    else if (st === "ready" || st === "waiting") {
      if (FINISH.test(reason)) set("do", "finish", "마무리는 직접", reason);
      else if (POINT.test(reason)) set("ref", "ref", "다른 항목에서 봄", reason);
      else set("ai", "wait", /^판정 대기/.test(reason) ? "판정 대기" : /^멈춤/.test(reason) ? "멈춤" : "AI 차례 대기", reason || step);
    } else if (st === "review") {
      var formD = FORM_DECIDE.test(reason), formA = FORM_ASKS.test(reason);
      if (practice(x)) set("do", "learn", "실습 — 직접 해 보는 일", step || sum);
      else if (A.picks.length) set("decide", "pick", "조건 없는 결정 " + A.picks.length + "개", "결정: " + A.picks.join(" · "));
      else if (formD && !A.found && DECIDE_W.test(step)) set("decide", "pick", "맥이 판단 단계로 표시", step);
      else if (!A.found && RECO.test(sum)) set("decide", "pick", "AI 추천안 — 승인 또는 수정", sum);
      else if (lackHit) set("do", "data", "자료가 없어 AI가 멈춘 곳", lackHit);
      else if (FIELD.test(sig)) set("do", "field", "현장 · 바깥 확인", first(FIELD, actsT.concat(O)) || step);
      else if (CHECK.test(sig)) set("do", "check", "실측 · 대조", first(CHECK, actsT.concat(O)) || step);
      else if (formD || formA || A.acts.length) set("do", "hand", "직접 할 몫이 남음", actsT[0] || step);
      else if (REF_STEP.test(step)) set("ref", "ref", "현황 정리", sum || step);
      else set("ai", "prep", "준비 — 내 몫 없이 써도 되는 자료", sum || step);
      if (A.later.length) tag("뒤에 정할 것 " + A.later.length);
      if (/^⚠/.test(reason)) tag("원본 바뀜", "warn");
    }
    if (r.lack && r.sub !== "data") tag("자료 필요", "warn");
    if (r.prep && r.lane !== "ai") tag(st === "blocked" ? "준비만 함 · 실행 안 함" : "AI 준비자료", "");
    if (!r.line) r.line = cut(sum || step || reason, 140);
    return r;
  }

  /* 판 전체 → { by: { decide: [항목…] … }, n, sub: { "do:ext": n … }, lack, ext, err, prep, prepMine } — 항목마다 x.lane 을 붙인 얕은 사본 */
  function board(items) {
    var by = { decide: [], do: [], ai: [], ref: [] }, n = { all: 0, decide: 0, do: 0, ai: 0, ref: 0 }, sub = {}, c = { lack: 0, ext: 0, err: 0, prep: 0, prepMine: 0 };
    (items || []).forEach(function (x) {
      var L = lane(x), y = Object.assign({}, x, { lane: L });
      by[L.lane].push(y); n[L.lane]++; n.all++;
      var k = L.lane + ":" + L.sub; sub[k] = (sub[k] || 0) + 1;
      if (L.lack) c.lack++; if (x.state === "blocked") c.ext++; if (x.state === "error") c.err++;
      if (L.prep || x.state === "accepted") { c.prep++; if (L.lane === "decide" || L.lane === "do") c.prepMine++; }
    });
    Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return (SUB_RANK[k + ":" + a.lane.sub] - SUB_RANK[k + ":" + b.lane.sub]) || (b.updatedAt || 0) - (a.updatedAt || 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); }); });
    return { by: by, n: n, sub: sub, lack: c.lack, ext: c.ext, err: c.err, prep: c.prep, prepMine: c.prepMine };
  }
  function subsOf(B, laneId) {
    return SUBS[laneId].map(function (s) { return { id: s[0], label: s[1], n: B.sub[laneId + ":" + s[0]] || 0 }; }).filter(function (s) { return s.n; });
  }

  /* ---------- ⏱ 화면 체류 — 1주 시험(이 기기만) ----------
     rec = { v: 1, days: { "YYYY-MM-DD": { vis: ms, act: ms, open: { decide, do, ai, ref }, cmd: { accept, revise, retry, other }, ses: n } } }
     vis = 업무 화면이 보이고(탭 앞 · 창 초점) 있던 시간 · act = 그중 마지막 손길(누름 · 입력 · 스크롤) 60초 안 — 둘 다 「실제 업무 시간」이 아니다. */
  var DW = { KEEP: 14, IDLE: 60 * 1000, STEP_MAX: 15 * 1000, KEY: "brainy-ops-dwell" };
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dwNorm(rec) {
    var out = { v: 1, days: {} };
    if (!rec || typeof rec !== "object" || rec.v !== 1 || !rec.days || typeof rec.days !== "object") return out;
    Object.keys(rec.days).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); }).sort().slice(-DW.KEEP).forEach(function (k) {
      var d = rec.days[k] || {}, num = function (v) { return typeof v === "number" && isFinite(v) && v > 0 ? v : 0; };
      out.days[k] = { vis: num(d.vis), act: num(d.act), ses: num(d.ses),
        open: { decide: num(d.open && d.open.decide), do: num(d.open && d.open.do), ai: num(d.open && d.open.ai), ref: num(d.open && d.open.ref) },
        cmd: { accept: num(d.cmd && d.cmd.accept), revise: num(d.cmd && d.cmd.revise), retry: num(d.cmd && d.cmd.retry), other: num(d.cmd && d.cmd.other) } };
    });
    return out;
  }
  function dwDay(rec, k) {
    if (!rec.days[k]) rec.days[k] = { vis: 0, act: 0, ses: 0, open: { decide: 0, do: 0, ai: 0, ref: 0 }, cmd: { accept: 0, revise: 0, retry: 0, other: 0 } };
    return rec.days[k];
  }
  /* 시간 더하기 — dt 는 마지막 잰 때부터(잠자기 · 탭 뒤로 간 틈은 STEP_MAX 까지만) */
  function dwTick(rec, now, dt, lastInput) {
    dt = Math.max(0, Math.min(dt, DW.STEP_MAX)); if (!dt) return rec;
    var d = dwDay(rec, dayKey(now)); d.vis += dt; if (lastInput && now - lastInput <= DW.IDLE) d.act += dt;
    return rec;
  }
  function dwCount(rec, now, kind, key) {
    var d = dwDay(rec, dayKey(now));
    if (kind === "ses") d.ses++;
    else if (kind === "open" && d.open.hasOwnProperty(key)) d.open[key]++;
    else if (kind === "cmd") d.cmd[d.cmd.hasOwnProperty(key) && key !== "other" ? key : "other"]++;
    var keys = Object.keys(rec.days).sort(); while (keys.length > DW.KEEP) delete rec.days[keys.shift()];
    return rec;
  }
  /* 지난 7일(오늘 포함) 줄과 합계 */
  function dwWeek(rec, now) {
    var rows = [], tot = { vis: 0, act: 0, ses: 0, opens: 0, cmds: 0, days: 0 };
    for (var i = 6; i >= 0; i--) {
      var k = dayKey(now - i * 864e5), d = rec.days[k];
      var opens = d ? d.open.decide + d.open.do + d.open.ai + d.open.ref : 0, cmds = d ? d.cmd.accept + d.cmd.revise + d.cmd.retry + d.cmd.other : 0;
      rows.push({ day: k, vis: d ? d.vis : 0, act: d ? d.act : 0, ses: d ? d.ses : 0, open: d ? d.open : null, opens: opens, cmds: cmds, cmd: d ? d.cmd : null });
      if (d) { tot.vis += d.vis; tot.act += d.act; tot.ses += d.ses; tot.opens += opens; tot.cmds += cmds; if (d.vis) tot.days++; }
    }
    return { rows: rows, tot: tot };
  }
  function mins(ms) { var m = Math.round(ms / 60000); return m < 1 ? (ms > 0 ? "1분 미만" : "0분") : m < 60 ? m + "분" : Math.floor(m / 60) + "시간 " + (m % 60) + "분"; }
  /* 복사용 글 — 날짜 · 시간 · 수만(항목 이름 없음) */
  function dwText(rec, now) {
    var W = dwWeek(rec, now);
    return ["Brainy 홈 업무 화면 체류 (이 기기 · 7일) — 화면이 보인 시간이며 실제 업무 시간이 아님"].concat(W.rows.map(function (r) {
      return r.day + " · 보임 " + mins(r.vis) + " · 조작 " + mins(r.act) + " · 열기 " + r.ses + "번 · 항목 연 수 " + r.opens + (r.open ? " (결정 " + r.open.decide + " · 직접 " + r.open.do + " · AI " + r.open.ai + " · 참고 " + r.open.ref + ")" : "") + " · 보낸 명령 " + r.cmds;
    }), ["합계 · 보임 " + mins(W.tot.vis) + " · 조작 " + mins(W.tot.act) + " · 쓴 날 " + W.tot.days + "일 · 항목 연 수 " + W.tot.opens + " · 보낸 명령 " + W.tot.cmds]).join("\n");
  }

  var api = { LANES: LANES, LANE: LANE, SUBS: SUBS, SUB_LABEL: SUB_LABEL, asks: asks, parts: parts, oldAsks: oldAsks, practice: practice, lane: lane, board: board, subsOf: subsOf,
    DW: DW, dayKey: dayKey, dwNorm: dwNorm, dwTick: dwTick, dwCount: dwCount, dwWeek: dwWeek, dwText: dwText, mins: mins,
    RE: { COND: COND, LACK: LACK, FIELD: FIELD, CHECK: CHECK, RECO: RECO } };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OPSL = api;
})(typeof window !== "undefined" ? window : globalThis);
