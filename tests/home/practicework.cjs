#!/usr/bin/env node
/* 🧭 실습 → 일로 추출 시험 (src/practice-work.js) — 브라우저 없이. 돌리기: node tests/home/practicework.cjs */
const assert = require("node:assert/strict");
const P = require("../../src/practice-work.js");
let n = 0, bad = 0;
function t(name, f) { n++; try { f(); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + "\n  " + e.message); } }

const turns = [
  { role: "user", content: "할 일: 가브랜드 문의 기록표 칸 정하기", at: "2026-12-28T01:00:00Z" },
  { role: "assistant", at: "2026-12-28T01:01:00Z", content: [
    "## 오늘 배운 것", "- 전환 캠페인은 목표 행동을 먼저 정한다", "- 픽셀은 이벤트를 기록하는 코드다",
    "## 실제 할 일", "- 광고 계정에서 전환 이벤트 이름 확인하기", "- [ ] 소재 3개 문구 초안 고르기",
    "## 반복할 업무 방식", "1. 새 캠페인 전 목표 · 예산 · 기간 체크리스트 확인", "2. 매주 월요일 성과표 갱신",
    "```quiz", "- [ ] 정답 고르기 (이건 문제)", "할 일: 퀴즈 안의 가짜 할 일", "```",
    "```approve", "할 일: 승인 카드 안 줄", "```",
    "매번: 광고를 켜기 전에 문구 법 점검"
  ].join("\n") },
  { role: "assistant", content: "- 매주 반복해서 키워드 단가를 본다", at: "2026-12-28T01:02:00Z" },
  { role: "assistant", content: "할 일: 대기 중", wait: true },
  { role: "assistant", content: "할 일: 오류 난 답", err: "x" },
  { role: "user", content: "## 핵심\n- 내가 쓴 핵심 줄은 배움 후보가 아님" }
];
const X = P.extract(turns);

t("세 갈래로 나눔 — 배우는 것 · 실제 할 일 · 반복할 방식", () => {
  assert.deepEqual(X.learn.map(c => c.text).sort(), ["전환 캠페인은 목표 행동을 먼저 정한다", "픽셀은 이벤트를 기록하는 코드다"].sort());
  assert.ok(X.do.some(c => c.text === "광고 계정에서 전환 이벤트 이름 확인하기"));
  assert.ok(X.do.some(c => c.text === "소재 3개 문구 초안 고르기"));
  assert.ok(X.do.some(c => c.text === "가브랜드 문의 기록표 칸 정하기" && c.role === "user"));
  assert.ok(X.way.some(c => /체크리스트 확인/.test(c.text)));
  assert.ok(X.way.some(c => c.text === "광고를 켜기 전에 문구 법 점검"));
  assert.ok(X.way.some(c => /키워드 단가/.test(c.text)), "「매주 반복」 줄은 방식 후보");
});
t("코드 · 확인 문제 · 승인 블록 · 대기 · 오류 답은 후보가 아님", () => {
  const all = X.learn.concat(X.do, X.way).map(c => c.text).join("|");
  assert.ok(!/퀴즈|승인 카드|정답 고르기|대기 중|오류 난/.test(all), all);
});
t("내 말의 「핵심」 머리 아래 줄은 배움 후보로 넣지 않음(Brainy 답만)", () => {
  assert.ok(!X.learn.some(c => /내가 쓴/.test(c.text)));
});
t("근거 — 원문 · 누가 · 언제가 같이", () => {
  const c = X.do.find(c => /전환 이벤트/.test(c.text));
  assert.equal(c.role, "assistant"); assert.equal(c.at, "2026-12-28T01:01:00Z"); assert.match(c.quote, /전환 이벤트 이름/); assert.equal(c.idx, 1);
});
t("같은 줄 두 번이면 한 번만 · 열쇠는 글로 고정", () => {
  const Y = P.extract(turns.concat([{ role: "assistant", content: "할 일: 광고 계정에서 전환 이벤트 이름 확인하기" }]));
  assert.equal(Y.do.filter(c => c.text === "광고 계정에서 전환 이벤트 이름 확인하기").length, 1);
  assert.equal(P.extract(turns).do[0].id, X.do[0].id);
});
t("최근 것부터 · 최대 개수", () => {
  const many = [{ role: "assistant", content: Array.from({ length: 12 }, (_, i) => "할 일: 일 번호 " + i).join("\n") }];
  const Z = P.extract(many);
  assert.equal(Z.do.length, 8); assert.equal(Z.do[0].text, "일 번호 11");
});
t("빈 대화 · 이상한 값에도 깨지지 않음", () => {
  assert.deepEqual(P.extract(null), { learn: [], do: [], way: [] });
  assert.deepEqual(P.extract([null, {}, { content: 3 }]).do, []);
});
t("굵은 머리(**실제 할 일**)도 갈래 머리 · 굵게 시작하는 보통 문장은 머리가 아님", () => {
  const Y = P.extract([{ role: "assistant", content: "**실제 할 일**\n- 굵은 머리 아래 할 일\n**할 일**은 내일 정하자\n- 그냥 줄" }]);
  assert.deepEqual(Y.do.map(c => c.text), ["굵은 머리 아래 할 일"]);
});
t("내 말의 보통 말투 — 「~때마다 ~하자」 「매주 ~해야겠다」는 반복 방식 · 「~바꿔야겠다」는 할 일 · 묻는 말 · 맞장구는 아님", () => {
  const Y = P.extract([{ role: "user", content: "문의가 들어올 때마다 계약 결과를 남기자" }, { role: "user", content: "이거 매주 확인해야겠다. 광고 문구를 내일 바꿔야겠다. 이거 어떻게 해? 좋아요 그렇게 할게요. 네 그렇게 하자" }]);
  assert.deepEqual(Y.way.map(c => c.text).sort(), ["문의가 들어올 때마다 계약 결과를 남기자", "이거 매주 확인해야겠다"].sort());
  assert.deepEqual(Y.do.map(c => c.text), ["광고 문구를 내일 바꿔야겠다"]);
  assert.equal(Y.way[0].role, "user");
});
t("Brainy 답의 보통 문장은 말투만으로 후보가 되지 않음(목록 · 머리 · 「할 일:」만)", () => {
  const Y = P.extract([{ role: "assistant", content: "매주 확인하는 게 좋겠어요. 그럼 내일 바꾸자고 정리할게요." }]);
  assert.equal(Y.do.length + Y.way.length, 0);
});
t("직접 고르기 문장 — 실제 문장만(코드 · 승인 블록 · 머리 · 표 빼고) · 최근 것부터", () => {
  const S = P.sentences([{ role: "user", content: "첫 문장은 이거예요. 두 번째 문장도 있어요" }, { role: "assistant", content: "## 머리\n| 표 | 줄 |\n```approve\n승인 블록 안 문장입니다\n```\n답의 문장 하나입니다." }]);
  assert.deepEqual(S.map(x => x.text), ["답의 문장 하나입니다.", "두 번째 문장도 있어요", "첫 문장은 이거예요."]);
});
t("기존 일 목록 — 같은 일 두 줄(광고 과 = 이어 둔 작업실 태스크) · 자기 자신 · 같은 주소는 하나", () => {
  const L = P.linkList([
    { name: "1-1 이 과", href: "#book/1-1", same: "ad:1-1", here: true }, { name: "1-2 다른 과", href: "#book/1-2", same: "ad:1-2", here: true, st: "보류" },
    { name: "1-2와 이어 둔 작업실 태스크", proj: "가", href: "../home/#work/pw/t/x", same: "ad:1-2" }, { name: "이 과와 이어 둔 작업실 태스크", proj: "가", href: "../home/#work/pw/t/y", same: "ad:1-1" },
    { name: "같은 이름", proj: "가", href: "../home/#work/pw/t/a" }, { name: "같은 이름", proj: "나", href: "../home/#work/pw/t/b" }, { name: "주소 겹침", href: "../home/#work/pw/t/a" }
  ], ["ad:1-1", "#book/1-1"]);
  assert.deepEqual(L.map(x => x.name), ["1-2 다른 과", "같은 이름", "같은 이름"]);
  assert.deepEqual(L.filter(x => x.name === "같은 이름").map(x => x.proj), ["가", "나"]);
});
t("💡 제안 — 실제 글(시작 조건 · 주기)과 분류표(스킬 · 지킬 선)에서만", () => {
  const f = P.suggest("way", "문의가 들어올 때마다 계약 결과를 남기자");
  assert.equal(f.in, "문의가 들어올 때마다"); assert.match(f.skill, /email-ops/); assert.match(f.who, /사용자 검수/);
  assert.match(P.suggest("way", "이거 매주 확인해야겠다").in, /주기 매주/);
  assert.deepEqual(Object.keys(P.suggest("do", "아무 말 없는 일")), []);
  assert.deepEqual(P.planLines("way", { in: "문의", steps: " ", skill: "x" }), ["언제 시작 · 입력: 문의", "기존 스킬 대조: x"]);
});
console.log(`\n${n - bad}/${n} 통과`); process.exit(bad ? 1 : 0);
