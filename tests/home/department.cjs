#!/usr/bin/env node
/* 🎯 담당 · 개선 목표 전환 계산 시험 (src/home-department.js DEPT) — 꾸민 값만. 돌리기: node tests/home/department.cjs */
const D = require("../../src/home-department.js");
const TH = require("../../src/talk-hub.js");
const T = require("../../src/work-kinds.json");
let n = 0, bad = 0;
function test(name, fn) { n++; try { fn(); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const ctx = { wk: "wk-0000aaaa", proj: "다 프로젝트 따로", title: "따로 콘텐츠 대본 쓰기", from: "script" };
const info = id => TH.kindInfo(id);

test("분류표 15종을 그대로 쓴다 — 모든 부서 · 스킬 · 검수 · 지킬 선", () => {
  ok(T.order.length === 15 && T.order.every(id => TH.isKind(id)), "15종");
  ok(info("subtitle").skills.includes("subtitle-review") && info("ads").review.label === "광고 한눈에", "표 값");
});

test("다음 담당 제안 — 한 곳만 · 끝 마디 먼저 · 보조 낱말은 표가 안 맞을 때만", () => {
  ok(D.suggest("조회값을 고쳐야 돼", "script").id === "dev", "조회값 → 개발");
  ok(D.suggest("광고 실습 중 문의 응대", "practice").id === "sales", "실습 중 문의 응대 → 고객 응대");
  ok(D.suggest("대본→자막", "script").id === "subtitle", "대본→자막 → 자막");
  ok(D.suggest("대본 다 쓰고 나서 자막 달기", "script").id === "subtitle", "하고 나서");
  ok(D.suggest("대본 고쳐야 돼", "script").same === true, "대본 고치기는 지금 담당(표가 먼저)");
  ok(D.suggest("", "script") === null && D.suggest("음 글쎄", "script") === null, "없으면 제안 없음");
  ok(D.suggest("중요한 문의 응대", "script").id === "sales", "「중요」는 마디가 아님");
});

test("상위 · 세부 · 이번/반복 추천은 또렷할 때만 — 아니면 후보(빈 값)", () => {
  ok(D.levelGuess("주간 광고 보고 전체 흐름") === "up", "전체 흐름 → 상위");
  ok(D.levelGuess("문의 접수 누락 대조") === "detail", "누락 대조 → 세부");
  ok(D.levelGuess("전체 흐름에서 누락 대조") === "" && D.levelGuess("자료 모으기") === "", "섞이면 · 없으면 후보");
  ok(D.modeGuess("매주 보고 자동화") === "repeat" && D.modeGuess("이번만 고치기") === "once" && D.modeGuess("이번 주 반복") === "", "이번/반복");
});

test("저장 값은 이 일 번호 · 프로젝트 · 제목이 다 맞을 때만 — 다른 일 · 다른 프로젝트에 안 섞임", () => {
  const rec = Object.assign(D.blank(ctx), { to: "dev", level: "detail", what: "문의 누락 대조", at: "x" });
  ok(D.norm(rec, ctx).to === "dev", "같은 일");
  ok(D.norm(rec, Object.assign({}, ctx, { wk: "wk-0000bbbb" })) === null, "다른 번호");
  ok(D.norm(rec, Object.assign({}, ctx, { proj: "가 프로젝트 큰 방향" })) === null, "같은 제목 다른 프로젝트");
  ok(D.norm(rec, Object.assign({}, ctx, { title: "따로 콘텐츠 대본 쓰기2" })) === null, "다른 제목");
  ok(D.norm(Object.assign({}, rec, { to: "hack" }), ctx).to === "script", "모르는 담당은 원래 담당");
  ok(D.norm(Object.assign({}, rec, { level: "x", mode: "y" }), ctx).level === "", "모르는 값 버림");
  ok(D.norm(Object.assign({}, rec, { title: "따로 콘텐츠 대본 쓰기".normalize("NFD") }), ctx) !== null, "NFD 제목도 같은 일");
});

test("세부 → 상위로 돌아오면 재검증 줄 · 다시 세부로 가면 지움", () => {
  let s = Object.assign(D.blank(ctx), { level: "detail", what: "문의 접수 누락 대조" });
  s = D.setLevel(s, "up"); ok(s.level === "up" && s.recheck && s.recheck.what === "문의 접수 누락 대조", "재검증");
  s = D.setLevel(s, "detail"); ok(!s.recheck, "세부로 가면 지움");
  ok(!D.setLevel(D.blank(ctx), "up").recheck, "처음부터 상위면 재검증 없음");
});

test("막기 — 답하는 중 · 진짜 승인 카드는 바꾸기만 막음 / 일반 정할 것 · 업무판 결정은 안 막음 / 동명이인 · 보관 · 보류 · 끝 · 연결 부족은 적용 안 함", () => {
  const s = Object.assign(D.blank(ctx), { to: "dev" }), base = { linked: true, base: "doing" };
  ok(D.effective(s, base) === s && !D.lock(base).hard && !D.lock(base).soft && !D.lock(base).info, "열린 일");
  for (const [k, v] of [["busy", true], ["ap", true]]) { const c = Object.assign({}, base, { [k]: v }); ok(D.lock(c).soft && !D.lock(c).hard && D.effective(s, c) === s, "soft " + k); }
  for (const c of [{ linked: false }, { linked: true, twin: true }, { linked: true, arch: true }, { linked: true, base: "hold" }, { linked: true, base: "done" }]) ok(D.lock(c).hard && D.effective(s, c) === null, "hard " + JSON.stringify(c));
  const ap = D.lock({ linked: true, ap: true, dec: 2, mine: 1 });
  ok(ap.ap && /승인 카드/.test(ap.soft) && /건너뛰지 않아요/.test(ap.soft) && !/결재/.test(ap.soft) && !ap.info, "진짜 승인 — 막고 카드로(정할 것 줄은 겹쳐 안 보임)");
  ok(!D.lock({ linked: true, busy: true, ap: true }).ap, "답하는 중엔 카드 단추 없음");
});

test("회귀 — 대화의 일반 정할 것(report+choices) · 업무판 decide 건은 승인 잠금이 아님(2026-12-30 「이 승인카드 이오류」)", () => {
  const base = { linked: true, base: "doing" };
  for (const c of [{ dec: 1 }, { mine: 2 }, { dec: 1, mine: 1 }, { waitMine: true }]) {
    const L = D.lock(Object.assign({}, base, c));
    ok(!L.hard && !L.soft && !L.ap && /정할 것이 있어요/.test(L.info) && /담당과 스킬은 지금 바꿀 수 있어요/.test(L.info) && !/결재/.test(L.info), "안 막음 " + JSON.stringify(c));
  }
  ok(/이 대화 1건 · 업무판 2건/.test(D.lock(Object.assign({}, base, { dec: 1, mine: 2 })).info), "건수");
  ok(D.lock({ linked: true, base: "done", mine: 3 }).info === "" && D.lock({ linked: true, base: "hold", dec: 1 }).info === "", "끝 · 보류는 원래대로 잠금(정할 것 줄 없음)");
  const s = Object.assign(D.blank(ctx), { to: "sales", skill: "email-ops" });
  const L = D.rules(s, { from: info("script"), to: info("sales"), info: D.lock({ linked: true, mine: 1 }).info }).join("\n");
  ok(/남은 정할 것\(승인 아님\)/.test(L) && !/지금 막힘/.test(L), "다음 요청 규칙 — 막힘이 아니라 정할 것");
});

test("스킬 설치 표시 글(markText) — 주어지면 그것만 · 「모름」은 한 번만 적으라는 줄", () => {
  const s = Object.assign(D.blank(ctx), { to: "sales", skill: "email-ops" });
  const L = D.rules(s, { from: info("script"), to: info("sales"), mark: () => "unknown", markText: () => "계정 공통으로 설치된 스킬 · 맥이 폴더 확인" }).join("\n");
  ok(/email-ops \(계정 공통으로 설치된 스킬 · 맥이 폴더 확인\)/.test(L) && !/설치 확인 안 함/.test(L) && /답마다 되풀이하지 않는다/.test(L), "표시");
});

test("기존 방 먼저 — 같은 프로젝트 · 그 전문방의 열린 일 하나면 또렷, 여럿이면 후보, 보류 · 끝 · 다른 프로젝트 · 자기 자신 · 단독은 안 고름", () => {
  const row = (wk, title, proj, kindId, base, o) => Object.assign({ wk, title, proj, kindId, src: "task", state: { base } }, o);
  const rows = [row("wk-1", "따로 영상 자막 달기", "다 프로젝트 따로", "subtitle", "todo"), row("wk-2", "다른 데 자막", "가 프로젝트 큰 방향", "subtitle", "todo"),
    row("wk-3", "따로 문의 답장", "다 프로젝트 따로", "sales", "todo"), row("wk-4", "따로 고객 문의 기록", "다 프로젝트 따로", "sales", "doing"),
    row("wk-5", "멈춘 자막", "다 프로젝트 따로", "subtitle", "hold"), row("wk-6", "보관 자막", "다 프로젝트 따로", "subtitle", "todo", { arch: true }), row("wk-0000aaaa", "따로 콘텐츠 대본 쓰기", "다 프로젝트 따로", "script", "doing"),
    row("wk-7", "업무판 자막", "다 프로젝트 따로", "subtitle", "todo", { src: "ops" })];
  const a = D.candidates(rows, ctx, "subtitle"); ok(a.one && a.one.wk === "wk-1" && a.list.length === 1 && a.skip === 2, "자막 하나: " + JSON.stringify(a));
  const b = D.candidates(rows, ctx, "sales"); ok(!b.one && b.list.length === 2, "문의 둘 = 후보");
  ok(D.candidates(rows, ctx, "script").list.length === 0, "자기 자신 뺌");
  ok(D.candidates(rows, { wk: "wk-x", proj: "" }, "subtitle").list.length === 0, "단독 일은 후보 없음");
});

test("보내는 규칙 — 지금 담당 · 스킬 · 검수 · 두 담당 지킬 선 · 전환은 발송/승인/자동 실행 아님 · 설치 단정 금지", () => {
  const s = Object.assign(D.blank(ctx), { to: "sales", level: "detail", what: "문의 접수 누락 대조", skill: "email-ops", why: "보고에서 문의가 빠짐", mode: "repeat" });
  const L = D.rules(s, { from: info("script"), to: info("sales"), mark: () => "unknown" }).join("\n");
  ok(/wk-0000aaaa/.test(L) && /원래 담당: ✍️ 대본 · 기획 → 지금 담당: 🤝 고객 응대 · 영업/.test(L), "담당");
  ok(/세부\(작업 하나의 입력 · 판정 · 출력\) — 「문의 접수 누락 대조」/.test(L) && /보완할 스킬 · 절차: email-ops \(설치 확인 안 함\)/.test(L) && /왜: 보고에서 문의가 빠짐/.test(L), "목표");
  ok(/다음 검수 기준: 「작업실 그 태스크 노트」에서 사람이 검수/.test(L), "검수 기본값 = 지금 담당 검수 자리");
  ok(/고객에게 나가는 글은 사용자 검수 뒤에만/.test(L) && /대본 컨펌은 콘텐츠 기획에서 한다/.test(L) && /계속 지킴/.test(L), "두 지킬 선");
  ok(/발송 · 중지 · 승인 · 자동 실행이 아니다/.test(L) && /운영 설정을 바꾸지 않는다/.test(L) && /직접 고치거나 설치 · 등록하지 않는다/.test(L), "금지");
  ok(/설치돼 있다 · 썼다고 말하지 않는다/.test(L) && /담당 에이전트를 실제로 불렀다고 말하지 않는다/.test(L), "단정 금지");
  ok(/지우거나 덮지 않는다/.test(L), "원래 담당 초안 보존");
  ok(D.rules(D.blank(ctx), { from: info("script"), to: info("script") }).length === 0, "안 건드리면 규칙 없음");
  const once = D.rules(Object.assign(D.blank(ctx), { mode: "once" }), { from: info("script"), to: info("script") }).join("\n");
  ok(/원래 담당 그대로/.test(once) && /이번 수정: 이 태스크의 이번 결과에만/.test(once) && !/계속 지킴/.test(once), "이번 수정 · 담당 그대로");
  ok(/맥 목록에 없음 — 후보/.test(D.rules(s, { from: info("script"), to: info("sales"), mark: () => "missing" }).join("\n")), "목록에 없으면 후보");
});

test("맥락 바꿔 끼우기 — 원래 스킬 · 흐름 줄은 빠지고 지금 담당 것만 · 자리는 원래 방", () => {
  const r = { title: "따로 콘텐츠 대본 쓰기", proj: "다 프로젝트 따로", kindId: "script", st: "doing", ops: [] };
  const a = TH.ctxLines(r), b = TH.ctxLines(Object.assign({}, r, { kindId: "subtitle" })), ctx0 = "[홈 업무 판]\n" + a.join("\n") + "\n끝";
  const x = D.ctxSwap(ctx0, a, b);
  ok(!/content-source/.test(x) && /subtitle-review/.test(x), "스킬 바뀜: " + x);
  ok(/자리: 다 프로젝트 따로 > 대본 · 기획 > 따로 콘텐츠 대본 쓰기 \(대화가 사는 원래 방/.test(x), "자리 그대로");
  ok(/^\[홈 업무 판\]/.test(x) && /끝$/.test(x), "앞뒤 그대로");
  ok(D.ctxSwap("다른 글", a, b) === "다른 글", "없으면 그대로");
});

test("스킬 목록 표시 — 받아 둔 맥 목록이 있을 때만 있음/없음, 아니면 확인 안 함", () => {
  ok(D.skillMark("email-ops", null) === "unknown", "모름");
  const cat = { ok: true, items: [{ k: "skill", n: "email-ops" }, { k: "agent", n: "content-check" }] };
  ok(D.skillMark("email-ops", cat) === "listed" && D.skillMark("content-check", cat) === "missing", "있음 · 에이전트는 스킬 아님");
});


test("업무스킬 추천 — 직접 보낸 말만 · 다른 대화 · AI · 명령 · 인용 · 취소 제외 · 피드백은 실제 담당만", () => {
  const K = info("subtitle");
  ok(D.skillRec({ task: "자막", kind: K, msgs: [] }).cls === "thin", "근거 부족");
  ok(D.skillRec({ task: "자막", kind: K, talk: "t1", msgs: [{ role: "user", talk: "t1", text: "이번만 싱크 맞춰" }] }).cls === "once", "이번 수정");
  const rec = (...texts) => D.skillRec({ kind: K, task: "자동화", msgs: texts.map(text => ({role:"user", text})) }).cls;
  ok(rec("다음에도 싱크 맞춰") === "patch" && rec("다음에도 맞춰", "이번만 바꿔") === "once" && rec("새 업무스킬 만들어") === "new", "이번 요청 우선 · 기존 절차 먼저");
  const p = D.skillRec({ task: "자막", kind: K, talk: "t1", msgs: [{ role: "user", talk: "t1", text: "매번 싱크 틀려 앞으로 이렇게" }] });
  ok(p.cls === "patch" && p.auto === false && p.check.indexOf("검수") === 0, "기존 스킬 보완");
  const x = m => D.skillRec({ task: "자막", kind: K, talk: "t1", msgs: [m] }).cls;
  ok(x({ role: "assistant", talk: "t1", text: "매번 하세요" }) === "thin", "AI 말 제외");
  ok(x({ role: "user", talk: "t2", text: "매번 해" }) === "thin", "다른 대화 제외");
  ok(x({ role: "user", talk: "t1", text: "/log 매번" }) === "thin" && x({ role: "user", talk: "t1", text: "> 매번 해" }) === "thin", "명령 · 인용 제외");
  ok(x({ role: "user", talk: "t1", text: "매번 하던 거 취소" }) === "thin", "취소 제외");
  ok(D.skillRec({ kind: K, fb: [{ kind: "ads" }, { kind: "ads" }] }).cls === "thin", "다른 담당 피드백은 안 셈");
  ok(D.skillRec({ kind: K, fb: [{ kind: "subtitle" }, { kind: "subtitle" }] }).cls === "patch", "같은 담당 피드백 2번 → 보완");
  ok(D.skillRec({ kind: Object.assign({}, K, { skills: [] }), talk: "t", msgs: [{ role: "user", talk: "t", text: "앞으로 매주" }] }).cls === "new", "새 후보");
});
test("상단 이름표 — 지금 담당이 먼저, 원래 방은 대화 자리로만", () => {
  const h = D.head("가상 프로젝트", info("script"), info("dev"));
  ok(h.indexOf("가상 프로젝트") >= 0 && h.indexOf("지금 담당 " + info("dev").icon) >= 0 && h.indexOf("대화 자리: " + info("script").label) >= 0, h);
  ok(D.head("", info("dev"), info("dev")).indexOf("대화 자리") < 0, "안 바꿨으면 자리 줄 없음");
});

console.log(bad ? `✗ ${n - bad}/${n}` : `✓ ${n}/${n}`); process.exit(bad ? 1 : 0);
