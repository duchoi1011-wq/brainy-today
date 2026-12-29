#!/usr/bin/env node
/* 광고 실습 ✋ 내 검수 · 🧭 다음 대화 — 순수 계산(src/ad-room.js) 단위 시험 (2026-12-29). 돌리기: node tests/ad/review.cjs · 꾸민 자료만 */
const A = require("../../src/ad-room.js");
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log("✗ " + m); } };
const iso = ms => new Date(Date.now() + ms).toISOString();

/* 1 열쇠 — 「/」 · 「_」 예약 · 이상한 과 번호 · 없는 방은 만들지 않는다 */
ok(A.key("C1", "conv") === "wk-C1-conv", "기본 열쇠");
ok(A.key("1-1", "lead") === "wk-1-1-lead", "과 번호에 - 하나");
ok(A.key("C1/x", "conv") === "" && A.key("_seen", "conv") === "" && A.key("", "conv") === "" && A.key("C1", "nope") === "" && A.key("C1", "../x") === "", "위험한 열쇠 거름");
ok(JSON.stringify(A.parseKey("wk-1-1-lead")) === '{"lesson":"1-1","room":"lead"}' && A.parseKey("_ex-C1") === null && A.parseKey("wk-C1-zzz") === null && A.parseKey("C1") === null, "열쇠 읽기");
ok(A.ROOMS.every(r => /^[a-z]{3,5}$/.test(r.id)), "방 id 는 주소에 안전");

/* 2 추천 — 이름 › 문장 › 기준 · 단서 없으면 단정 안 함 · 같은 점수면 후보만 · 사업 범위 */
const P1 = [{ name: "상품 A", goal: "목표", metric: "지표" }], P2 = P1.concat([{ name: "상품 B" }]);
let r = A.recommend({ name: "전환 태그 설치와 측정 확인", crit: [], products: P1 }, "");
ok(r.room && r.room.id === "conv" && A.deptName(r.room) === "개발팀" && r.scope === "사업 「상품 A」 한정", "전환 측정 · 개발팀 · 사업 한정");
r = A.recommend({ name: "아무 단서 없는 과", crit: ["꾸민 기준"], products: P2 }, "");
ok(r.room === null && !r.ambiguous && /단서|말이 없어요/.test(r.why) && r.scope === "여러 사업 공통", "단서 없음 → 단정 안 함");
r = A.recommend({ name: "꾸민 과", crit: [], products: [] }, "문의 캠페인");
ok(r.room === null && r.ambiguous && r.tied.length === 2 && r.scope === "공통", "같은 점수 → 후보만: " + JSON.stringify(r.tied));
r = A.recommend({ name: "꾸민 과", recurring: true, crit: ["리뷰 하기"] }, "");
ok(r.room && r.room.id === "week", "매주 되풀이 과 → 주간 검토");
ok(A.skillFor("camp", "way") === "marketing-campaign" && A.skillFor("conv", "do") === "course-practice" && A.skillFor("perf", "learn") === "learn-log" && A.skillFor("", "") === "course-practice", "보완 후보 스킬");
ok(A.skillName("course-practice") === "course-practice(실습 절차)" && A.skillName("없는-스킬") === "", "있는 이름만 — 지어내지 않음");

/* 3 검수 판정 — 승인 › 질문 › 결과, 부풀리지 않음 */
const S = (k, o) => Object.assign({ k, me: {}, ai: { at: iso(-1000) }, dec: [], rv: [], ap: false }, o);
ok(A.classify(S("mine", { ap: true, dec: [{ q: "q" }] })).kind === "ap", "승인");
ok(A.classify(S("mine", { dec: [{ q: "고를 것" }] })).kind === "dec", "질문");
ok(A.classify(S("done", { rv: [{ file: "a.md", look: "볼 것" }] })).kind === "rv", "미확인 결과");
ok(A.classify(S("done", { rv: [{ file: "a.md" }] }), { seen: iso(0) }) === null, "본 뒤에는 결과 아님");
ok(A.classify(S("run", { dec: [{ q: "x" }] })) === null && A.classify(S("stop", { dec: [{ q: "x" }] })) === null && A.classify(S("none")) === null, "진행 · 멈춤 · 없음은 검수 아님");
ok(A.classify(S("mine", { ap: true }), { hold: true }) === null, "보류 과는 검수 아님");
ok(A.classify(S("done", {})) === null, "일반 완료 · 이미 답한 질문은 검수 아님");
const rep = { p: "결과/C1/보고서.md", at: iso(-10) };
ok(A.classify(S("none"), { report: rep }).kind === "rv" && A.classify(S("stop"), { report: rep }).files[0].file === "보고서.md", "대화가 멈춰도 새 보고서는 결과");
ok(A.classify(S("none"), { report: rep, seen: iso(0) }) === null, "본 보고서는 아님");
ok(A.classify(S("done", { rv: [{ file: "보고서.md" }] }), { report: rep }).files.length === 1, "보고서 두 번 안 셈");
const ra = A.classify(S("done", {}), { roomAp: true });
ok(ra.kind === "dec" && ra.roomAp && /원래 과 대화에서만/.test(ra.q[0]), "업무 대화의 승인 블록은 질문(원래 과로)");

/* 4 정렬 · 중복 · 다음 */
const L = A.sort([{ key: "C3", kind: "rv", at: "3" }, { key: "C2", kind: "dec", at: "1" }, { key: "C1", kind: "ap", at: "0" }, { key: "C2", kind: "rv", at: "9" }, { key: "w", kind: "dec", at: "5" }]);
ok(L.map(x => x.key).join(",") === "C1,w,C2,C3", "승인 › 질문(새것 먼저) › 결과 · 같은 대화 한 번: " + L.map(x => x.key));
ok(A.next(L, "C1").key === "w" && A.next(L, "C3").key === "C1" && A.next(L, "없음").key === "C1" && A.next([L[0]], "C1") === null, "다음 검수");

/* 5 새 업무 방식 방 · 이번 건 추천 — AI 발화 · 인용 · 부정 · 취소 · 명령 제외, 근거 부족이면 추측 안 함 */
ok(A.key("C1", "new") === "wk-C1-new" && A.room("new").free && A.room("new").words.length === 0, "새 업무 방식 설계 방 — 말로 추천 안 함");
ok(A.recommend({ name: "아무 단서 없는 과", crit: [] }, "").room === null, "새 방은 자동 추천 안 됨");
ok(A.roomName("<b>새/방</b>  이름../") === "새방 이름" && A.roomName("x".repeat(50)).length === 30, "직접 이름 좁힘");
const U = c => ({ role: "user", content: c }), AI = c => ({ role: "assistant", content: c });
ok(A.intent([U("앞으로 매번 이렇게 해 줘")]).kind === "improve", "반복은 기존 스킬 먼저");
ok(A.intent([U("새 업무스킬 만들어")]).kind === "new", "새 업무스킬 후보");
ok(A.intent([U("매번 표로 정리"), U("취소")]).kind === null, "직전 요청 취소");
ok(A.intent([U("매번 표로 정리"), U("이번만 다르게")]).kind === "once", "이번 검수 우선");
ok(A.intent([U("기존 방식 보완해 줘")]).kind === "improve", "기존 스킬 보완");
ok(A.intent([U("이번만 이렇게")]).kind === "once", "이번만");
ok(A.intent([AI("앞으로 매번 반복해서 하세요")]).kind === null, "AI 발화 제외");
ok(A.intent([U("> 앞으로 매번"), U("/log 매번"), U("[업무 대화 · 매번 반복]")]).kind === null, "인용 · 명령 · 앱이 붙인 줄 제외");
ok(A.intent([U("매번 하지 마"), U("새 스킬 필요 없어"), U("반복 취소")]).kind === null, "부정 · 취소 제외");
ok(A.intent([U("그가 「매번」이라고 했어")]).kind === null, "따옴표 안 인용 제외");
ok(A.intent([U("C1 진행해 줘")]).kind === null && /직접/.test(A.intent([]).why), "근거 부족 → 직접 고르기");
ok(A.intent([U("이번만"), U("앞으로 매번")]).kind === null, "엇갈리면 단정 안 함");
ok(A.intent([], { recurring: true }).kind === null, "흐름만으로는 단정 안 함");

for (const [s, expected] of [["이 문구 고쳐줘", "once"], ["헤드라인 개선해 줘", "once"], ["새 방식으로 해볼까?", null], ["클릭 말고 전환으로 매번 봐줘", "improve"], ["앞으로 이렇게 하지 마", "improve"]]) ok(A.intent([U(s)]).kind === expected, s);
console.log((bad ? "✗ " : "✓ ") + (n - bad) + "/" + n + " 통과");
process.exit(bad ? 1 : 0);
