/* 태스크 대화 이어 가기 · 끝맺음 시험 — 가짜 자료만(실제 대화 · 맥 · 볼트 · 계정에 닿지 않는다).
   QA 폴더: node test/talk-context.cjs [base|new]  — <폴더>/base/src · <폴더>/new/src 를 읽는다.
   저장소(tests/wt/ 로 옮긴 뒤): node tests/wt/talk-context.cjs — 저장소 src/ 를 읽는다(base 비교 시험은 건너뜀).
   work-talk.js 는 고치지 않은 판을 쓰고, 보낼 때 앞 답을 만드는 줄은 아래 sendHist 로 같은 식을 옮겨 쓴다. */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert/strict");
const WHICH = process.argv[2] || "new";
const QA = d => path.join(__dirname, "..", d, "src");
const dirOf = w => (fs.existsSync(QA(w)) ? QA(w) : path.join(__dirname, "..", "..", "src"));   /* QA 폴더면 base|new, 저장소면 src */
const HAS_BASE = fs.existsSync(QA("base"));
const src = (w, f) => fs.readFileSync(path.join(dirOf(w), f), "utf8");
let pass = 0, fail = 0, skip = 0; const out = [];
function t(name, fn) { try { fn(); pass++; out.push("✓ " + name); } catch (e) { fail++; out.push("✗ " + name + "\n    " + String(e.message).split("\n").slice(0, 4).join("\n    ")); } }

/* o.ttr false 면 task-talk-rules.js 를 넣지 않는다(지금 강의 실습 course.html 배치) */
function ctx(which, o) {
  o = o || {};
  const L = [];
  const doc = { addEventListener(type, fn) { L.push([type, fn]); }, getElementById() { return null; }, querySelector() { return null; }, documentElement: { classList: { toggle() {}, remove() {} } }, hidden: true, createElement() { return {}; } };
  const c = { console, document: doc, setInterval() {}, setTimeout() {}, clearTimeout() {}, location: { hash: "" }, Date, JSON, Math, String, Array, Object, RegExp, Error, Promise };
  c.window = c; c.__listeners = L; c.__toasts = []; c.toast = m => c.__toasts.push(m);
  c.esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  c.WM = { toDate: v => (v ? new Date(v) : null), isLog: () => false, report: () => null, cards: () => "", steps: () => [], at: v => String(v || "") };
  vm.createContext(c);
  vm.runInContext(src("base", "work-talk.js"), c, { filename: "work-talk.js" });
  if (o.ttr !== false) vm.runInContext(src("new", "wrap-ask.js") + "\n" + src(which, "task-talk-rules.js") + "\n;window.TTR = TTR;", c, { filename: "task-talk-rules.js" });
  vm.runInContext(src(which, "practice-talk.js") + "\n;window.practiceTalk = practiceTalk; window.practicePrepareReport = practicePrepareReport;", c, { filename: "practice-talk.js" });
  return c;
}
/* work-talk.js send() 와 같은 식 — 보낼 때 AI 에게 주는 앞 대화 */
function sendHist(c, cfg, turns) {
  const WT = c.WT;
  return turns.filter(x => x.content && !x.err && !x.wait).slice(-10).map(x => ({ role: x.role, content: (x.imgs ? "(사진 " + x.imgs + "장을 같이 보냄) " : "") + (cfg.history && x.role === "assistant" ? cfg.history(x.content) : WT.report(x.content).say || x.content) }));
}
const J = o => JSON.stringify(o);
const RPT = r => "\n```report\n" + J(r) + "\n```";
const CHO = L => "\n```choices\n" + J(L) + "\n```";

/* ---------- 가짜 대화 (내용은 지어낸 것) ---------- */
const Q = "원본 2곳(태스크 노트 · 프로젝트 노트)에 반영할까요?";
const A_DEC = "두 원본의 차이를 정리했어요. 반영할 줄은 3줄이에요." + RPT({ say: "차이 정리 끝", done: [{ part: "대조", what: "두 원본 차이 정리", files: ["1 차이 정리.md"] }], review: [], next: "고르면 원본 2곳에 반영", decide: [{ q: Q, pick: ["둘 다 반영", "태스크 노트만", "보류"] }] });
const A_CHO = "두 원본의 차이를 정리했어요." + RPT({ say: "차이 정리 끝", done: [], review: [], next: "원본 반영", decide: [{ q: Q, pick: [] }] }) + CHO(["둘 다 반영해 줘", "태스크 노트만 반영해 줘", "아직 보류"]);
const A_BOTH = "두 원본의 차이를 정리했어요." + RPT({ say: "차이 정리 끝", done: [], review: [], next: "", decide: [{ q: Q, pick: ["숨은 보기 가", "숨은 보기 나"] }] }) + CHO(["보이는 보기 1", "보이는 보기 2"]);
const A_GO = "어느 쪽으로 갈까요?" + RPT({ say: "", done: [], review: [], next: "", decide: [{ q: "이어서 할까요?", pick: [] }] }) + CHO(["계속", "멈춰"]);
const APPROVE = "보낼 안내를 준비했어요.\n```approve\n제목: 가짜 받는 사람 3명에게 안내\n받는 사람 · 없음 · 3명 · 안내\n```" + RPT({ say: "안내 준비", done: [], review: [], next: "승인 뒤 보냄", decide: [] });
const T0 = "2026-01-01T01:00:00.000Z", T1 = "2026-01-01T02:00:00.000Z";
const turns = (ai, me) => [{ role: "user", content: "원본 대조해 줘", at: "2026-01-01T00:50:00.000Z" }, { role: "assistant", content: ai, at: T0 }, { role: "user", content: me, at: T1 }, { role: "assistant", content: "", at: T1, wait: true }];

const c = ctx(WHICH), WT = c.WT, TTR = c.TTR;
const has = (s, x) => String(s).indexOf(x) >= 0;
const NEW = WHICH === "new";
const pwCfgLike = NEW ? { history: TTR.history } : {};   /* pwCfg · 홈 ttCfg(작업실 일)가 주는 history */
const OL = (ai, me) => TTR.openLines(turns(ai, me), TTR.wait).join("\n");
const ASK = "원문 그대로 판단한다", PICK = "그 보기를 고른 답이다";

/* ---------- ① 이어 가기 ---------- */
t("[①재현] 앞 답의 질문 · 보기가 「다음 단계」 보낼 때 AI 에게 가나", () => {
  const prev = sendHist(c, pwCfgLike, turns(A_DEC, "다음 단계 해 줘.")).find(h => h.role === "assistant").content;
  assert.ok(has(prev, Q), "앞 답 history 에 물은 것이 없다 → 같은 질문 되풀이 원인\n history=" + prev);
  assert.ok(has(prev, "1) 둘 다 반영") && has(prev, "3) 보류"), "보기 번호가 없다");
  assert.ok(has(prev, "고르면 원본 2곳에 반영"), "다음 한 줄이 없다");
});
t("[①] choices 단추 보기도 남고, 블록 원문은 넣지 않는다", () => {
  const prev = sendHist(c, pwCfgLike, turns(A_CHO, "다음 단계 해 줘.")).find(h => h.role === "assistant").content;
  assert.ok(has(prev, "보기 단추: 1) 둘 다 반영해 줘"), prev);
  assert.ok(!has(prev, "```choices"));
});
t("[①] choices 단추가 있으면 숨은 decide.pick 에 번호를 매기지 않는다(화면 순서 하나)", () => {
  const h = TTR.history(A_BOTH);
  assert.ok(has(h, "보기 단추: 1) 보이는 보기 1 2) 보이는 보기 2"), h);
  assert.ok(!has(h, "숨은 보기") && has(h, "물은 것: " + Q), h);
});
t("[①] 「다음 단계」 — 열린 것만 알리고 답 여부는 원문으로(질문 글을 규칙에 다시 넣지 않음)", () => {
  const R = TTR.pw({ name: "가짜 태스크", project: "가짜 프로젝트" }, { turns: turns(A_DEC, "다음 단계 해 줘."), wait: TTR.wait }).join("\n");
  assert.ok(has(R, "[이어 가기]") && has(R, "[바로 앞 답에 열린 것] 질문 1개"), R.slice(-500));
  assert.ok(has(R, ASK) && !has(R, PICK), "다음 단계를 답이라 단정하면 안 됨");
  assert.ok(!has(R.split("[바로 앞 답에 열린 것]")[1], Q), "질문 글은 history 로만");
});
t("[①] 단추 글과 똑같은 말만 「그 답」 — 보기 단추 · 정할 것 칩 글", () => {
  assert.ok(has(OL(A_CHO, "둘 다 반영해 줘"), PICK));
  assert.ok(has(OL(A_DEC, Q + " — 둘 다 반영(으)로 할게."), PICK));
  assert.ok(has(OL(A_DEC, "  둘 다 반영 "), PICK), "앞뒤 빈칸은 같은 글");
});
t("[①] 모호한 말은 답이라 단정하지 않는다 — 번호 · 뜻 묻기 · 일부 일치 · 자유 답", () => {
  for (const me of ["1번", "1번은 무슨 뜻?", "보류하지 말고 둘 다 해 줘", "둘 다 반영인데 표는 빼고", "태스크 노트만 하고 프로젝트 노트는 내일"]) {
    const L = OL(A_DEC, me); assert.ok(has(L, ASK) && !has(L, PICK), me + " → " + L);
  }
});
t("[①] 「계속」이 보기에 있으면 그 보기 — 규칙과 모순 없음", () => {
  assert.ok(has(OL(A_GO, "계속"), PICK));
  assert.ok(has(TTR.FLOW.join("\n"), "앞 답 보기 글과 똑같을 때만 그 보기를 고른 것"));
  assert.ok(has(OL(A_GO, "계속 하되 표는 빼 줘"), ASK));
});
t("[①] 승인: 「승인」 단추 글만 승인 · 「승인하지 마」 · 「다음 단계」는 넓히지 않음", () => {
  const ok = OL(APPROVE, TTR.BTN.pw.ok); assert.ok(has(ok, "그 승인 블록의 줄만 승인한 것이다") && !has(ok, "넓히지 않는다"), ok);
  assert.ok(has(OL(APPROVE, TTR.BTN.ad.ok), "줄만 승인한 것이다"));
  const no = OL(APPROVE, TTR.BTN.pw.no); assert.ok(has(no, "하지 않는다"), no);
  for (const me of ["승인하지 마", "다음 단계 해 줘.", "승인 — 근데 받는 사람은 바꿔서"]) {
    const L = OL(APPROVE, me); assert.ok(has(L, "승인 기다림") && has(L, ASK) && has(L, "다른 말을 승인으로 넓히지 않는다") && !has(L, "줄만 승인한 것"), me + " → " + L);
  }
  const h = TTR.history(APPROVE); assert.ok(has(h, "```approve") && has(h, "승인 기다림"), "승인 블록 원문 · 표시 보존");
});
t("[회귀] 열린 것 없는 답 · 보고 없는 답은 예전 history · 규칙 덧붙임 없음", () => {
  const plain = "이 태스크는 2단계까지 왔어요.";
  assert.equal(TTR.history(plain), WT.report(plain).say);
  const done = "표를 만들었어요." + RPT({ say: "", done: [{ part: "표", what: "만듦", files: [] }], review: [], next: "", decide: [] });
  assert.equal(TTR.history(done), WT.report(done).say, "next · decide 없는 보고는 그대로");
  assert.equal(TTR.openLines(turns(done, "다음 단계 해 줘."), TTR.wait).length, 0);
  assert.equal(TTR.openLines([{ role: "user", content: "첫 말", at: T1 }], TTR.wait).length, 0, "첫 말");
});
t("[회귀] 보고 블록만 있는 답은 원문 JSON 대신 한 줄 · 다음으로", () => {
  const only = RPT({ say: "1단계 끝", done: [], review: [], next: "2단계 초안", decide: [] }).trim();
  const h = TTR.history(only); assert.ok(has(h, "한 줄: 1단계 끝") && has(h, "다음(그 답이 적은 것): 2단계 초안") && !has(h, "```report"), h);
});
t("[회귀 · QA 폴더만] 광고 · 강의 실습 practiceHistory · 질문 카드는 base 와 같은 결과", () => {
  if (!HAS_BASE) { skip++; pass--; out.push("  (건너뜀 — base 없음)"); return; }
  const b = ctx("base");
  const quiz = "설명했어요." + RPT({ say: "복습", decide: [], quiz: { q: "어디서 보나요?", pick: ["A 화면", "B 화면"], answer: "A 화면", why: "교과서 3쪽" } });
  for (const tx of [A_DEC, A_CHO, quiz, "그냥 설명이에요.", APPROVE, "진행 중이에요." + "\n```ask\n확인: 가짜 자료\n```"]) {
    assert.equal(c.practiceTalk.history(tx), b.practiceTalk.history(tx), "history 다름: " + tx.slice(0, 30));
    const R = c.WT.report(tx), R0 = b.WT.report(tx);
    assert.equal(c.practiceTalk.questionCard(R.r, c.WT.choices(tx), true, R.say), b.practiceTalk.questionCard(R0.r, b.WT.choices(tx), true, R0.say), "카드 다름: " + tx.slice(0, 30));
  }
});

/* ---------- ② 답이 하는 중 말로 끝남 ---------- */
const HANG = "광고 계정 성과 표를 불러와서 키워드별로 나누는 작업을 진행 중이에요.";
const fin = (content, o) => [{ role: "user", content: "진행해 줘", at: T0 }, Object.assign({ role: "assistant", content, at: T1, done: T1 }, o || {})];
t("[②재현] 끝난 답이 하는 중 말로 끝나면 대화 끝 안내가 뜬다", () => {
  assert.ok(TTR.endNote, "base 에는 안내가 없다(재현: 화면은 계속 하는 줄로 보임)");
  const h = TTR.endNote(fin(HANG));
  assert.ok(has(h, "이 답은 여기서 끝났어요 · 결과 미확인"), h);
});
t("[②] 안내는 맥 작업 유무를 단정하지 않는다 — 안내 · 규칙 · 다시 확인 말", () => {
  const all = [TTR.endNote(fin(HANG)), TTR.FLOW.join("\n"), TTR.RECHECK].join("\n");
  for (const bad of ["도는 작업은 없", "더 도는 작업", "멈춘 상태", "맥에서"]) assert.ok(!has(all, bad), "단정 문구: " + bad);
});
t("[②] 결과 다시 확인하기 단추 — 공용 덮어쓰기(data-wt-fill) · 자동 전송 없음, 그린 대화 표시", () => {
  const cur = WT.cur; WT.cur = () => "room-A";
  try {
    const h = TTR.endNote(fin(HANG));
    assert.ok(has(h, 'data-tt-refill="1"') && has(h, 'data-tt-room="room-A"'), h);
    assert.ok(!has(h, "data-wt-fill") && !has(h, "data-wt-send"), "공용 단추는 입력칸을 덮어쓴다 · 보내면 안 됨");
  } finally { WT.cur = cur; }
});
/* 가짜 눌림 — closest 가 단추를 돌려준다 */
const press = room => ({ target: { closest: s => (s === "[data-tt-refill]" ? { getAttribute: k => (k === "data-tt-room" ? room : null) } : null) } });
t("[②] 단추 누름 — 지금 대화에만 WT.fill append(쓰던 글 보존 · 중복 방지는 work-talk append), 다른 방은 안 건드림", () => {
  const cur = WT.cur, fill = WT.fill, calls = []; WT.fill = (id, text, o) => calls.push([id, text, o]);
  try {
    WT.cur = () => "room-A";
    assert.ok(c.__listeners.some(([ty, fn]) => ty === "click" && fn === TTR.refill), "문서 click 에 붙어 있어야 함");
    assert.equal(TTR.refill(press("room-A")), true);
    assert.deepEqual(JSON.parse(J(calls)), [["room-A", TTR.RECHECK, { append: true }]], "append 로만, send 없음");
    calls.length = 0; c.__toasts.length = 0;
    assert.equal(TTR.refill(press("room-B")), false, "다른 방에서 그린 단추");
    assert.equal(calls.length, 0); assert.equal(c.__toasts.length, 1, "알림 한 번");
    assert.equal(TTR.refill(press("")), false, "방 표시 없음");
    WT.cur = () => null; assert.equal(TTR.refill(press("room-A")), false, "열린 대화 없음");
    assert.equal(calls.length, 0);
    assert.equal(TTR.refill({ target: { closest: () => null } }), false, "다른 단추");
  } finally { WT.cur = cur; WT.fill = fill; }
});
t("[②] 하는 중 · 「~할게요」 끝맺음 여러 꼴을 잡는다", () => {
  for (const s of [HANG, "표를 저장했어요. 이제 2단계를 진행할게요.", "잠시만 기다려 주세요.", "지금 결과 폴더를 확인하고 있어요.", "곧 알려 드릴게요."])
    assert.ok(TTR.dangling(s), "놓침: " + s);
});
t("[②] 끝난 결과 · 질문 · 승인 · 고를 것 · 볼 것이 있는 답엔 안 뜬다", () => {
  const no = [
    "분석을 마쳤어요. 결과는 「1 키워드 표.md」에 있어요.",
    "2단계를 진행할까요?",
    "지금 진행 중인 작업은 없어요.",
    "표 작업은 실패했어요 — 로그인이 풀렸어요.",
    APPROVE, A_DEC, A_CHO,
    "진행 중이에요.\n```ask\n확인: 가짜 자료\n```",
    "진행 중이에요." + RPT({ say: "", done: [], review: [{ file: "1 표.md", look: "숫자" }], next: "", decide: [] }),
  ];
  for (const s of no) assert.equal(TTR.dangling(s), "", "잘못 잡음: " + s.slice(0, 40));
});
t("[②] 하는 중(wait) · 오류 · 이 화면에서 답하는 중 · 마지막이 내 말이면 안 뜬다", () => {
  assert.equal(TTR.endNote(fin(HANG, { wait: true })), "");
  assert.equal(TTR.endNote(fin(HANG, { err: 1 })), "");
  const busy = WT.busy; WT.busy = () => true; try { assert.equal(TTR.endNote(fin(HANG)), ""); } finally { WT.busy = busy; }
  assert.equal(TTR.endNote(fin(HANG).concat([{ role: "user", content: "다음", at: T1 }])), "");
});
t("[②] 실습 질문 카드(광고 · 강의 공용) — 하는 중 끝맺음이면 안내, 마지막 답이 아니면 없음", () => {
  const R = WT.report(HANG);
  const h = c.practiceTalk.questionCard(R.r, [], true, R.say);
  assert.ok(has(h, "이 답은 여기서 끝났어요") && has(h, "data-tt-refill") && !has(h, "data-wt-fill"), h);
  assert.equal(c.practiceTalk.questionCard(R.r, [], false, R.say), "");
});
t("[②] 강의 실습 — task-talk-rules.js 를 넣기 전(지금 course.html)엔 안내 없음 · 넣으면 뜸", () => {
  const no = ctx(WHICH, { ttr: false }), R0 = no.WT.report(HANG);
  assert.equal(no.practiceTalk.questionCard(R0.r, [], true, R0.say), "", "TTR 없으면 예전 그대로(오류 없음)");
  const R = WT.report(HANG); assert.ok(has(c.practiceTalk.questionCard(R.r, [], true, R.say), "결과 미확인"));
});
t("[②] 규칙에 끝맺음 줄 — 작업실 · 광고 실습 둘 다", () => {
  const p = TTR.pw({ name: "가" }).join("\n"), a = TTR.ad({ id: "A1", name: "가", crit: [] }).join("\n");
  assert.ok(has(p, "[끝맺음]") && has(a, "[끝맺음]"));
});

/* ---------- ③ 이어 마무리 (2026-12-29 검수 지적) — 숨은 보기 · 복습 문제 · 확인된 결과 뒤 다음 제안 · 강의 규칙 ---------- */
t("[③] choices 단추가 있으면 숨은 decide.pick 글은 「그 답」이 아니다 · 보이는 단추 글만", () => {
  for (const me of ["숨은 보기 가", Q + " — 숨은 보기 나", Q + " — 숨은 보기 가(으)로 할게."]) { const L = OL(A_BOTH, me); assert.ok(has(L, ASK) && !has(L, PICK), me + " → " + L); }
  assert.ok(has(OL(A_BOTH, "보이는 보기 1"), PICK));
  const same = "정리했어요." + RPT({ say: "", done: [], review: [], next: "", decide: [{ q: Q, pick: ["보이는 보기 1"] }] }) + CHO(["보이는 보기 1", "보이는 보기 2"]);
  assert.ok(has(OL(same, Q + " — 보이는 보기 1"), PICK), "화면 단추와 같은 pick 의 질문 붙은 글은 그대로 그 답");
  assert.ok(has(OL(A_DEC, "보류"), PICK), "choices 없으면 decide.pick 은 예전처럼 그 답");
});
const QZ = "설명했어요." + RPT({ say: "복습", done: [], review: [], next: "", decide: [], quiz: { q: "결과는 어디서 보나요?", pick: ["A 화면", "B 화면"], answer: "A 화면", why: "교과서 3쪽" } });
const QZ_D = "설명했어요." + RPT({ say: "복습", done: [], review: [], next: "", decide: [{ kind: "quiz", q: "결과는 어디서 보나요?", pick: ["A 화면", "B 화면"] }] });
t("[③] 복습 문제는 업무 질문 · 승인과 따로 — 보기 글을 보내도 「그 답」 · 승인 아님", () => {
  for (const tx of [QZ, QZ_D]) {
    const L = OL(tx, "A 화면");
    assert.ok(has(L, "복습 문제") && has(L, "채점만") && !has(L, "질문 1개") && !has(L, PICK) && !has(L, "승인한 것"), L);
  }
  const mix = QZ.replace("설명했어요.", APPROVE.split("```report")[0]);
  const ok = OL(mix, TTR.BTN.pw.ok); assert.ok(has(ok, "복습 문제") && has(ok, "줄만 승인한 것이다"), ok);
  const L = OL(mix, "A 화면"); assert.ok(has(L, "넓히지 않는다") && !has(L, "승인한 것"), L);
  assert.ok(has(TTR.history(QZ_D), "복습 문제(채점만 · 업무 선택 아님)") && !has(TTR.history(QZ_D), "물은 것:"), TTR.history(QZ_D));
});
t("[③] 확인된 결과(report.done) · 결과 뒤 단순 다음 제안이면 미확인 안내 없음", () => {
  for (const s of [
    "초안 3개를 저장했어요. 다음엔 표지를 볼게요.",
    "표를 고쳤어요.\n다음 단계로 표지를 만들게요.",
    "2단계를 진행할게요." + RPT({ say: "", done: [{ part: "초안", what: "초안 3개", files: ["1 초안.md"] }], review: [], next: "", decide: [] }),
    "이어서 볼게요." + RPT({ say: "", done: [{ part: "대조", what: "두 원본 대조 끝", files: [] }], review: [], next: "", decide: [] }),
  ]) assert.equal(TTR.dangling(s), "", "잘못 잡음: " + s.slice(0, 40));
});
t("[③] 결과 없는 하는 중 말은 안내 유지 — 「만들고 있어요」 · 「정리하고 있어요」 · 결과 없는 다음 제안", () => {
  for (const s of [
    "초안을 만들고 있어요.",
    "확인 결과를 정리하고 있어요.",
    "확인 결과를 정리하고 있어요." + RPT({ say: "", done: [], review: [], next: "", decide: [] }),
    "결과를 정리하는 중이에요." + RPT({ say: "", done: [{ part: "정리", what: "정리하는 중", files: [] }], review: [], next: "", decide: [] }),
    "다음엔 표지를 볼게요.",
    "표를 저장했어요. 이제 2단계를 진행할게요.",
  ]) assert.ok(TTR.dangling(s), "놓침: " + s.slice(0, 40));
});
t("[③] 강의 실습 crRules — [이어 가기] · [끝맺음] · 지금 대화의 열린 것(ask 카드 · 복습 · 승인 구분)", () => {
  const k = ctx(WHICH);
  Object.assign(k, { ER: { RULE: "[설명하는 법]", mediaNote: () => "" }, ASK: /```ask\s*\n([\s\S]*?)\n?```/, S: {} });
  vm.runInContext(src(WHICH, "course-talk.js"), k, { filename: "course-talk.js" });
  const C = { id: "c1", name: "가짜 강의", parts: [] }, X = { key: "k1", title: "가짜 칸", req: [] };
  const ASKED = "자료가 필요해요.\n```ask\n확인: 가짜 자료\n```";
  const run = (ai, me) => { k.WT.turns = () => turns(ai, me); return k.crRules(C, X, "「가짜 칸」 칸"); };
  let R = run(ASKED, "다음 단계 해 줘.");
  assert.ok(has(R, "[이어 가기]") && has(R, "[끝맺음]") && has(R, "답을 기다리는 확인 카드") && has(R, ASK), R.slice(-700));
  assert.ok(R.trim().endsWith("진행 · 실행 보고만 짧게."), "crLast 가 맨 끝");
  R = run(QZ, "A 화면"); assert.ok(has(R, "복습 문제") && has(R, "채점만") && !has(R, PICK));
  R = run(APPROVE, "다음 단계 해 줘."); assert.ok(has(R, "승인 기다림") && has(R, "넓히지 않는다") && !has(R, "줄만 승인한 것"));
  R = run(APPROVE, TTR.BTN.pw.ok); assert.ok(has(R, "줄만 승인한 것이다"));
  R = run("표를 만들었어요.", "다음 단계 해 줘."); assert.ok(has(R, "[이어 가기]") && !has(R, "[바로 앞 답에 열린 것]"));
  const no = ctx(WHICH, { ttr: false }); Object.assign(no, { ER: k.ER, ASK: k.ASK, S: {} });
  vm.runInContext(src(WHICH, "course-talk.js"), no, { filename: "course-talk.js" });
  assert.ok(!has(no.crRules(C, X, "칸"), "[이어 가기]"), "TTR 없으면 예전 그대로(오류 없음)");
});
t("[③] 홈 강의 칸(hprCfg) 규칙에도 TTR.FLOW · 지금 대화 openLines(hprWait)", () => {
  const h = src(WHICH, "home-practice-view.js"), line = h.split("\n").find(l => has(l, "rules: function () { return") && has(l, "HPR.courseRules"));
  assert.ok(line && has(line, "HPR.STOP") && has(line, "TTR.FLOW") && has(line, "TTR.openLines(WT.cur() === it.doc ? WT.turns() : [], hprWait)"), line);
});

/* ---------- [④] 막힌 것부터 푼다 (2026-12-29) ---------- */
const FIX = { stuck: "인스타 표시가 안 뜸", cause: "링크가 스토어 홈으로 감", sure: true, did: "통계 화면 확인", solved: false, you: "폰에서 상품 링크 한 번 열기", then: "내일 통계 확인" };
const SAY = FIX.you + " — 했어, 이어서 풀어 줘";
t("[④] 규칙 — 막힌 것이 맨 앞 · 해결 요청 · 새 선택 금지 · 승인 규칙 유지", () => {
  const f = TTR.FLOW.join("\n");
  assert.ok(has(TTR.FLOW[0], "막힌 것부터 푼다") && has(TTR.FLOW[0], "승인 규칙은 그대로") && has(f, "해결 요청이다") && has(f, "새 선택지") && has(f, '"fix":{'));
});
t("[④] fix 카드 자료 — 내 차례 맨 앞 · 풀렸으면 할 것 없음 · 꼴이 틀리면 없는 것", () => {
  const k = ctx(WHICH), tx = "확인했어요." + RPT({ say: "", done: [], decide: [], fix: FIX });
  let s = k.WT.state({ turns: [{ role: "user", content: "왜 안돼?", at: "2026-01-01T00:00:00Z" }, { role: "assistant", content: tx, at: "2026-01-01T00:00:01Z" }] }, TTR.wait);
  assert.equal(s.k, "mine"); assert.equal(s.dec[0].q + " — " + s.dec[0].pick[0], SAY);
  assert.equal(k.WT.fixOf({ fix: Object.assign({}, FIX, { solved: true }) }).you, "");
  [null, {}, { fix: "글" }, { fix: [] }, { fix: { stuck: 3 } }].forEach(r => assert.equal(k.WT.fixOf(r), null));
});
t("[④] 다음 말에 이어짐 — 앞 답 기록 · 단추로 「했어」 · 풀린 뒤엔 안 붙음", () => {
  const k = ctx(WHICH), tx = "확인했어요." + RPT({ say: "", done: [], decide: [], fix: FIX });
  [k.TTR.history(tx), k.practiceTalk.history(tx)].forEach(h => assert.ok(has(h, FIX.stuck) && has(h, FIX.cause) && has(h, FIX.you), h));
  assert.ok(has(k.TTR.openLines(turns(tx, SAY), k.TTR.wait).join(), "실제로 됐는지 먼저 확인"));
  assert.ok(has(k.TTR.openLines(turns(tx, "왜 안돼?"), k.TTR.wait).join(), "안 풀린 막힘"));
  assert.equal(k.TTR.openLines(turns("됐어요." + RPT({ decide: [], fix: Object.assign({}, FIX, { solved: true }) }), "다음"), k.TTR.wait).length, 0);
});
t("[④] 승인 카드가 같이 열려 있으면 「했어」를 승인으로 치지 않음", () => {
  const k = ctx(WHICH), tx = APPROVE.replace(/```report[\s\S]*?\n```/, "") + RPT({ decide: [], fix: FIX }), L = k.TTR.openLines(turns(tx, SAY), k.TTR.wait).join();
  assert.ok(has(L, "답한 것은 아니다") && !has(L, "줄만 승인한 것이다"), L);
});

/* 바로 갈 길 (2026-12-29 동욱 「한일이나 자료를 대화에 남기기보다 바로 일이 뚫어가기위한 대안들위주로」) */
const WAYS = [{ go: "가상 길 하나", gain: "가상 이득" }, { go: "가상 길 둘" }];
t("[⑤] 바로 갈 길 — 규칙이 들어가고, 두 이력에 번호로 이어지고, 진행 보고 글은 없음", () => {
  const k = ctx(WHICH), tx = RPT({ decide: [], done: [{ part: "가", what: "나" }], next: "", ways: WAYS });
  assert.ok(has(k.TTR.FLOW.join(), "[바로 갈 길]"));
  [k.TTR.history(tx), k.practiceTalk.history(tx)].forEach(h => assert.ok(has(h, "1) 가상 길 하나") && has(h, "2) 가상 길 둘"), h));
  const R = k.WT.report(tx); assert.ok(!has(k.practiceTalk.questionCard(R.r, [], true, R.say), "답변 필요 없음"));
});
t("[⑤] 정할 것 · 틀린 꼴이면 길 없음", () => {
  const k = ctx(WHICH), tx = RPT({ decide: [{ q: "가상 질문?", pick: ["가"] }], ways: WAYS });
  assert.ok(!has(k.TTR.history(tx), "바로 갈 길"));
  [undefined, "글", [null, 3, { gain: "만" }]].forEach(w => assert.ok(!has(k.TTR.history(RPT({ decide: [], ways: w })), "바로 갈 길")));
});

t("[⑥] 직접 완성할 길을 먼저 보여 주고, 같은 번호와 문구로 이어 간다", () => {
  const k = ctx(WHICH), prep = {go:"사이트 원본에서 이메일 연결 방법 확인하기"}, direct = {go:"문의 양식 만들고 시험하기"};
  const r = {decide:[],ways:[prep, {go:"서버 설정 위치 찾기"}, {go:"발송 가능 여부 점검하기"}, direct]};
  const tx = RPT(r);
  for (const h of [k.TTR.history(tx), k.practiceTalk.history(tx)]) {
    assert.ok(h.includes("1) "+direct.go) && !h.includes(prep.go), h);
  }
  assert.equal(k.TALK_WAYS.of(r).length,1);
  assert.equal(r.ways.length,4);
  assert.equal(k.TALK_WAYS.of({ways:[{...prep,kind:"research"}]})[0].go,prep.go);
  assert.equal(k.TALK_WAYS.of({ways:[{go:"접수 결과 확인하기"}]})[0].go,"접수 결과 확인하기");
  for (const go of [prep.go,"연결 방법 확인해 보기","연결 방법 확인해보기","가능한지 확인하기","원본 위치 찾기","가능 여부 점검"]) {
    assert.equal(k.TALK_WAYS.of({ways:[{go}]}).length,0,go);
    assert.equal(k.TALK_WAYS.of({ways:[{go},direct],decide:[{q:""}],quiz:{}})[0].go,direct.go);
  }
});
t("[⑥] 초안만 있고 방법 확인을 제안한 옛 답은 같은 결과를 완성한다", () => {
  const k = ctx(WHICH), r = {ways:[{go:"연결 방법 확인하기"}],done:[{part:"수신처 확인"},{part:"견적 양식 초안 작성"}]};
  const way = k.TALK_WAYS.of(r)[0];
  assert.equal(way.go,"견적 양식 만들고 모의 제출까지 시험하기");
  assert.ok(k.TALK_WAYS.say(way).endsWith(way.go));
  const blocked = {...r, fix:{stuck:"양식이 없어요",you:"",then:"이메일 전달 기능을 확인해요."}};
  const prepared = k.practicePrepareReport(blocked, []);
  assert.equal(k.TALK_WAYS.of(prepared)[0].go,way.go);
  assert.equal(prepared.fix.then,way.go);
  assert.equal(blocked.fix.then,"이메일 전달 기능을 확인해요.");
  assert.equal(k.TALK_WAYS.prepare(blocked,["보기"]).fix.then,blocked.fix.then);
  for (const extra of [{quiz:{q:"문제"}},{decide:[{q:"질문"}]},{fix:{you:"로그인"}},{done:[...r.done,{part:"대본 초안 작성"}]}, {done:[{part:"계정 삭제 초안 작성"}]}])
    assert.equal(k.TALK_WAYS.of({...r,...extra}).length,0);
  assert.equal(k.TALK_WAYS.of({...r, done:[{part:"대본 초안 작성"}]})[0].go,"대본 완성하고 검토하기");
  for (const rules of [k.TTR.ad({id:"G1",name:"가상 과",crit:[]}),k.TTR.pw({name:"가상 일"})])
    assert.ok(rules.join("\n").includes("중간 작업") || rules.join("\n").includes("별도 태스크"));
});

console.log(out.join("\n") + `\n— ${WHICH}: ${pass} 통과 · ${fail} 실패` + (skip ? ` · ${skip} 건너뜀` : ""));
process.exitCode = fail ? 1 : 0;
