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

console.log((bad ? "✗ " : "✓ ") + (n - bad) + "/" + n + " 통과");
process.exit(bad ? 1 : 0);
