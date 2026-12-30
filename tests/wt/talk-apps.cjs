/* 앱 조각 연결 시험 — pw-talk.js(pwCfg) · home-talk.js(ttCfg) 를 가짜 앱 함수로 띄워 history · rules · extra 가 실제로 이어졌는지 본다. 가짜 자료만.
   QA 폴더: node test/talk-apps.cjs [base|new] · 저장소(tests/wt/ 로 옮긴 뒤): node tests/wt/talk-apps.cjs — 저장소 src/ 를 읽는다. */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert/strict");
const WHICH = process.argv[2] || "new";
const QA = d => path.join(__dirname, "..", d, "src");
const dirOf = w => (fs.existsSync(QA(w)) ? QA(w) : path.join(__dirname, "..", "..", "src"));
const src = (w, f) => fs.readFileSync(path.join(dirOf(w), f), "utf8");
let pass = 0, fail = 0; const out = [];
function t(name, fn) { try { fn(); pass++; out.push("✓ " + name); } catch (e) { fail++; out.push("✗ " + name + "\n    " + String(e.message).split("\n").slice(0, 3).join("\n    ")); } }
const has = (s, x) => String(s).indexOf(x) >= 0, J = o => JSON.stringify(o), RPT = r => "\n```report\n" + J(r) + "\n```";

function boot(which) {
  const doc = { addEventListener() {}, getElementById() { return null; }, querySelector() { return null; }, body: {}, documentElement: { classList: { toggle() {}, remove() {} } }, hidden: true, createElement() { return {}; } };
  const c = { console, document: doc, setInterval() {}, setTimeout() {}, clearTimeout() {}, location: { hash: "" }, Date, JSON, Math, String, Array, Object, RegExp, Error, Promise };
  c.window = c;
  c.esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  c.enc = encodeURIComponent; c.toast = () => {};
  c.WM = { toDate: v => (v ? new Date(v) : null), isLog: () => false, report: () => null, cards: () => "", steps: () => [], at: v => String(v || "") };
  vm.createContext(c);
  vm.runInContext(src("base", "work-talk.js"), c);
  vm.runInContext(src("new", "wrap-ask.js") + "\n" + src(which, "task-talk-rules.js") + "\n;window.TTR = TTR;", c);
  vm.runInContext(src(which, "practice-talk.js") + "\n;window.practiceTalk = practiceTalk; window.practicePrepareReport = practicePrepareReport;", c);
  /* 작업실(pw.html) 쪽 가짜 함수 */
  const TASK = { key: "k1", name: "가짜 태스크", project: "가짜 프로젝트", crit: [{ box: 0, t: "초안" }] };
  Object.assign(c, { TASK, askKey: "", tByKey: () => TASK, curTask: () => TASK, view: () => "t", stateOf: () => "진행", crit: () => ({ n: 0, N: 1 }), critDone: () => false,
    statePending: () => false, critPending: () => false, pendLogs: () => [], canWrite: () => false, firstOpenCrit: t => t.crit[0], isOpen: () => true, days: () => 1, today: () => "2026-01-01",
    pxBtn: () => "", mdt: s => s, md: s => s, meterHtml: () => "", proj: () => null, STATES: ["할 일"], TASKS: [TASK], $: () => null, D: null, DB: null, tHref: () => "#" });
  vm.runInContext(src(which, "pw-talk.js") + "\n;window.pwCfg = pwCfg; window.pwAsks = pwAsks; window.TALKS = TALKS;", c);
  /* 홈 쪽 가짜 함수 */
  Object.assign(c, { S: { ttWork: {} }, app: { querySelectorAll: () => [] }, pwByName: n => ({ name: n, key: "k2", ad: c.__ad || "", crit: [] }), tabsOk: () => true, roomOf: () => "", taskApp: () => null, appWait: () => false, roomGone: () => false, roomDup: () => false,
    taskByKey: () => null, tkey: n => n, stLive: () => "doing", critLive: () => [], critCount: () => ({ n: 0, N: 0 }), critUl: () => "", hprAfter() {}, hprDeco: () => null, hprWait: tx => c.TTR.wait(tx) || /```ask/.test(tx || ""), hprFind: () => null, hprCfg: () => ({}),
    HPR: { STOP: "[STOP]" }, ER: { mediaNote: () => "", RULE: "[설명하는 법]" }, clip: (s, n) => String(s || "").slice(0, n), softRender() {}, sheet: {}, closeChat() {}, dcChat() {}, render() {} });
  vm.runInContext(src(which, "task-tidy.js"), c);
  vm.runInContext(src(which, "home-talk.js") + "\n;window.ttCfg = ttCfg;", c);
  return c;
}
const Q = "원본 2곳에 반영할까요?";
const A_DEC = "차이를 정리했어요." + RPT({ say: "차이 정리", done: [], review: [], next: "고르면 반영", decide: [{ q: Q, pick: ["둘 다", "보류"] }] });
const HANG = "성과 표를 나누는 작업을 진행 중이에요.";
const T0 = "2026-01-01T01:00:00.000Z", T1 = "2026-01-01T02:00:00.000Z";
const convo = (ai, me) => [{ role: "user", content: "대조해 줘", at: T0 }, { role: "assistant", content: ai, at: T0 }].concat(me ? [{ role: "user", content: me, at: T1 }, { role: "assistant", content: "", at: T1, wait: true }] : []);
const NEW = WHICH === "new";

const c = boot(WHICH), WT = c.WT;
let TURNS = []; WT.turns = () => TURNS; WT.cur = () => "k1"; WT.busy = () => false;
const histOf = (cfg, x) => (cfg.history ? cfg.history(x) : WT.report(x).say || x);   /* work-talk.js:326 */

t("작업실 pwCfg — 앞 답 history 에 물은 것 · 보기", () => {
  const h = histOf(c.pwCfg(c.TASK), A_DEC); assert.ok(has(h, Q) && has(h, "1) 둘 다"), h);
});
t("작업실 pwCfg — 「다음 단계」 보낼 때 규칙에 열린 질문 · 이어 가기", () => {
  TURNS = convo(A_DEC, "다음 단계 해 줘."); const r = c.pwCfg(c.TASK).rules();
  assert.ok(has(r, "[이어 가기]") && has(r, "[바로 앞 답에 열린 것] 질문 1개") && has(r, "원문 그대로 판단한다"), r.slice(-400));
});
t("작업실 pwCfg — 하는 중 말로 끝난 답이면 대화 끝 안내(넣기만)", () => {
  TURNS = convo(HANG); const e = c.pwCfg(c.TASK).extra(); assert.ok(has(e, "이 답은 여기서 끝났어요") && has(e, 'data-tt-room="k1"') && !has(e, "data-wt-fill") && !has(e, "data-wt-send"), e);
  TURNS = convo("표를 만들었어요."); assert.equal(c.pwCfg(c.TASK).extra(), "");
});
t("작업실 첫 화면 「맡긴 것」 — 하는 중 끝맺음은 「결과 미확인」", () => {
  c.TALKS.k1 = { turns: convo(HANG) }; TURNS = []; WT.cur = () => "x";
  const L = c.pwAsks(); assert.ok(L.length && has(L[0].h, "결과 미확인"), L.map(x => x.h).join("\n"));
  c.TALKS.k1 = { turns: convo("표를 만들었어요.") }; assert.ok(!has(c.pwAsks()[0].h, "결과 미확인"));
  WT.cur = () => "k1";
});
t("홈 ttCfg(작업실 일) — history · 규칙 · 안내", () => {
  c.__ad = ""; const cfg = c.ttCfg("가짜 태스크");
  assert.ok(has(histOf(cfg, A_DEC), Q), "history");
  TURNS = convo(A_DEC, "다음 단계 해 줘."); const r = cfg.rules(); assert.ok(has(r, "바로 앞 답") && has(r, "[STOP]"), "rules");
  TURNS = convo(HANG); assert.ok(has(cfg.extra(), "이 답은 여기서 끝났어요"), "extra");
});
t("홈 ttCfg(광고 실습 과) — practiceHistory 그대로 · 안내는 질문 카드 한 곳(겹치지 않음)", () => {
  c.__ad = "A1"; const cfg = c.ttCfg("가짜 과");
  assert.equal(cfg.history, c.practiceTalk.history, "practiceHistory 보존");
  TURNS = convo(HANG); assert.ok(!has(cfg.extra(), "이 답은 여기서 끝났어요"), "extra 에는 안 그림");
  const R = WT.report(HANG); assert.ok(has(cfg.questionCard(R.r, [], true, R.say), "이 답은 여기서 끝났어요"), "질문 카드에 그림");
  TURNS = convo(A_DEC, "다음 단계 해 줘."); assert.ok(has(cfg.rules(), "바로 앞 답"), "rules 열린 질문");
});

console.log(out.join("\n") + `\n— ${WHICH}: ${pass} 통과 · ${fail} 실패`);
process.exitCode = fail ? 1 : 0;
