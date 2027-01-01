/* skill-make.js(SKM) 시험 — 가짜 자료만. 돌리기: node tests/home/skillmake.cjs */
const assert = require("assert");
const K = require("../../src/skill-make.js");
let n = 0, bad = 0;
function test(name, fn) { n++; try { fn(); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (v, m) => assert.ok(v, m);

/* 맥 org-6 skillSt 꼴 — 팀 둘(콘텐츠 이벤트랩 · 모솔), 공통 · 보관함 */
const RAW = { v: 1, common: ["app-check", "content-check", "health-log"], store: ["mixer", "email-ops"],
  teams: { "content/eventlab": ["content-team", "script"], "content/mosol": ["mosol-hook", "script"], "sales/localfit": ["lf-reply"] } };
const ST = K.stNorm(RAW);

test("형제 조직 전용과 같은 이름의 공통 원본을 구분한다", () => {
  const st = K.stNorm({v:1,common:["shared"],teams:{sky:["root-only"],"sky/moon":["shared","private"]}});
  assert.strictEqual(K.mark("root-only",st,"sky"),"team");
  assert.strictEqual(K.mark("root-only",st,"sky/sun"),"other");
  assert.strictEqual(K.mark("shared",st,"sky/sun"),"common");
  assert.strictEqual(K.mark("private",st,"sky/sun"),"other");
});

test("있는 곳 — 팀 먼저 · 공통 · 보관함(연결 안 됨) · 다른 팀 전용 · 팀 모름 · 없음", () => {
  ok(K.mark("content-team", ST, "content/eventlab") === "team", "그 팀 것");
  ok(K.mark("script", ST, "content") === "other", "부서 공통과 하위 팀 전용을 구분");
  ok(K.mark("content-check", ST, "content/eventlab") === "common", "공통");
  ok(K.mark("mixer", ST, "content/eventlab") === "store", "보관함만 — 연결 안 됨");
  ok(K.mark("mosol-hook", ST, "content/eventlab") === "other", "다른 팀 전용은 섞지 않음");
  ok(K.mark("lf-reply", ST, "") === "noteam", "팀 모르면 팀 스킬이라 짐작 안 함");
  ok(K.mark("content-check", ST, "") === "common", "팀 몰라도 공통은 공통");
  ok(K.mark("work-log", ST, "dev/home") === "missing", "어디에도 없음");
  ok(K.installed("team") && K.installed("common") && !K.installed("store") && !K.installed("other") && !K.installed("noteam"), "설치됨은 팀 · 공통만");
});

test("옛 자료 · 실패 — 칸마다 「모름」 대신 한 줄(note) · 짧은 표시는 빈칸", () => {
  const none = K.stNorm(undefined), fail = K.stNorm({ v: 1, err: "read" }), odd = K.stNorm({ v: 2, common: ["x"] });
  ok(K.mark("app-check", none, "") === "wait" && K.mark("app-check", fail, "") === "fail" && K.mark("app-check", odd, "") === "wait", "모름 두 가지");
  ok(K.MARK.wait.short === "" && K.MARK.fail.short === "", "칸 옆엔 안 붙음");
  ok(/맥 자료 오기 전/.test(K.note(none)) && /못 읽음/.test(K.note(fail)) && K.note(ST) === "", "한 줄 안내 · 자료 있으면 없음");
  ok(!/설치 확인 안 함/.test(JSON.stringify(K.MARK)), "옛 문구 없음");
});

test("받은 자료 거르기 — 이상한 이름 · 팀 경로 · 경로 모양은 버림", () => {
  const s = K.stNorm({ v: 1, common: ["ok-1", "../x", "/home/demo", 3], store: [], teams: { "a/b": ["t1"], "../evil": ["t2"], "a/b/c": ["t3"] } });
  ok(s.common["ok-1"] && !s.common["../x"] && !s.common["/home/demo"], "이름");
  ok(s.teams["a/b"] && !s.teams["../evil"] && !s.teams["a/b/c"], "팀 경로");
});

test("새 스킬 — 이름 · 언제 · 방법 필수 · 비밀 · 경로 · 주소 막음 · 이미 있는 스킬은 합치기로", () => {
  const o = { st: ST, team: "content/eventlab" };
  ok(/이름/.test(K.why(K.draft({}), o)) && /언제/.test(K.why(K.draft({ name: "a" }), o)) && /방법/.test(K.why(K.draft({ name: "a", when: "b" }), o)), "필수");
  const d = K.draft({ name: "inquiry-digest", when: "주간 보고 때마다 문의가 빠짐", how: "문의와 보고를 대조해 빠진 건 표시", check: "빠진 문의 0건" });
  ok(K.why(d, o) === "", "통과");
  ok(/비밀번호/.test(K.why(Object.assign({}, d, { how: "토큰: abcd1234 넣기" }), o)), "비밀");
  ok(/경로/.test(K.why(Object.assign({}, d, { how: "/home/demo/x 읽기" }), o)) && /주소/.test(K.why(Object.assign({}, d, { how: "https://x.io 열기" }), o)), "경로 · 주소");
  ok(/이미 있는 스킬/.test(K.why(Object.assign({}, d, { name: "content-team" }), o)) && /합치기/.test(K.why(Object.assign({}, d, { name: "app-check" }), o)), "있는 이름 → 합치기");
  for (const name of ["App-Check", "문의 정리", "../bad"]) ok(K.why({ ...d, name }, o), "잘못된 이름 거절");
  ok(K.why(Object.assign({}, d, { name: "mixer" }), o) === "", "보관함에만 있는 이름은 후보로 둘 수 있음(설치 아님)");
  ok(K.draft({ name: "x".repeat(99) }).name.length === K.LIM.name, "길이 제한");
});

test("미리보기 글 · 후보 메모 — 아직 안 만듦 · 기존 스킬 먼저 대조 · 넣어 전엔 파일 안 만듦 · 메모 300자 안", () => {
  const d = K.draft({ name: "inquiry-digest", when: "주간 보고 때마다", how: "대조", check: "" });
  const t = K.request(d, { where: "광고 › 주간 보고 (wk-1)" });
  ok(/아직 안 만듦/.test(t) && /기존 스킬이 있는지 먼저 대조/.test(t) && /「넣어」 하기 전에는 스킬 파일을 만들거나 고치거나 켜지 않는다/.test(t) && /범위: 광고 › 주간 보고 \(wk-1\)/.test(t), "요청 글");
  ok(/사람이 결과를 직접 확인/.test(t), "검수 기준 비면 기본");
  const m = K.memo(K.draft({ name: "a", when: "w".repeat(90), how: "h".repeat(120), check: "c".repeat(80) }), { where: "p".repeat(200) });
  ok(m.length <= 300 && /승인 대기/.test(K.memo(d, {})), "메모");
});

test("합치기 추천 — 고침 · 실패 신호가 있을 때만 · 설치된 관련 스킬 · 근거 · 추가할 줄 · 검수 기준", () => {
  const o = { st: ST, team: "content/eventlab", skills: ["mixer", "content-check"], kindLabel: "대본 · 기획", check: "" };
  ok(K.mergeRec(Object.assign({ msgs: ["좋아 그대로 가자"] }, o)) === null, "신호 없음");
  for (const msg of ["또 잘못 됐어", "결과가 안 됐어", "그만 좀 틀려"]) ok(K.mergeRec({ ...o, msgs: [msg] }), "오류 신호 " + msg);
  const r = K.mergeRec(Object.assign({ msgs: ["첫 줄 좋아", "또 훅이 빠졌어 다시 써 줘"] }, o));
  ok(r && r.skill === "content-check" && r.mark === "common" && r.n === 1, "설치 안 된 mixer 는 건너뛰고 설치된 것");
  ok(/고침 · 실패 신호 1번/.test(r.why) && /훅이 빠졌어/.test(r.why) && /^- 대본 · 기획 일에서/.test(r.line) && r.check, "근거 · 줄 · 검수");
  const a = K.mergeAsk(r, { where: "wk-9" });
  ok(/아직 안 고침/.test(a) && /content-check \(공통 · 설치됨\)/.test(a) && /SKILL\.md 를 실제로 읽고/.test(a) && /따로 만들기안/.test(a) && /「넣어」 하기 전에는/.test(a), "요청 글");
  const r2 = K.mergeRec(Object.assign({}, o, { skills: ["mixer"], msgs: ["순서가 틀렸어 고쳐 줘"] }));
  ok(r2 && !r2.skill && r2.newOnly && K.mergeAsk(r2) === "", "설치된 관련 스킬 없으면 따로 만들기만");
  const r3 = K.mergeRec(Object.assign({}, o, { msgs: ["content-check 기준이 안 맞아 고쳐야 해", "mixer 도 이상해"] , skills: ["content-check", "app-check"] }));
  ok(r3.skill === "content-check" && r3.n === 2, "말에 나온 설치 스킬 먼저 · 두 번");
});

test("합치기 추천 빼는 것 — 묻는 말 · 이번만 · 취소 · 명령 · 인용 · 끝 · 보류 · 잠금", () => {
  const o = { st: ST, team: "content/eventlab", skills: ["content-check"] };
  for (const m of ["왜 또 틀렸어?", "이번만 다시 해 줘", "틀렸다고 한 거 취소", "/log 다시 해 줘", "> 또 틀렸어", "그게 아니라 어떻게 해?"])
    ok(K.mergeRec(Object.assign({ msgs: [m] }, o)) === null, "뺌: " + m);
  ok(K.mergeRec(Object.assign({ msgs: ["또 틀렸어"], base: "done" }, o)) === null && K.mergeRec(Object.assign({ msgs: ["또 틀렸어"], base: "hold" }, o)) === null, "끝 · 보류");
  ok(K.mergeRec(Object.assign({ msgs: ["또 틀렸어"], lock: { hard: "x" } }, o)) === null, "잠금");
  ok(K.mergeRec(Object.assign({ msgs: ["또 틀렸어"], lock: { hard: "", soft: "답하는 중" } }, o)) !== null, "soft 는 추천만 보임(바꾸기는 막힘)");
  ok(K.mergeRec(Object.assign({ msgs: ["a", "b", "c", "d", "e", "f", "또 틀렸어"].slice(0, 1).concat(["1", "2", "3", "4", "5", "6"]) }, o)) === null, "최근 6개만");
});

console.log("\n" + (n - bad) + "/" + n + (bad ? " — 실패 있음" : " 통과"));
process.exit(bad ? 1 : 0);
