#!/usr/bin/env node
/* 업무 판 네 칸 나누기(src/home-ops-lane.js OPSL) 단위 시험 — 꾸민 자료만, 브라우저 · 바깥 연결 없음.
   맥 실행기(ops_runner.py)가 지금 쓰는 글 꼴 그대로를 넣는다 — 새 칸(필드)에 기대지 않는다.
   1 남은 결정·실행 읽기 — 결정 · 앞일에 달린 결정 · 실행 · 「없음」 · 괄호 안 쉼표
   2 칸 — 판단 · 추천은 내 결정, 실습 · 현장 · 실측 · 자료 필요 · 바깥 · 오류는 직접 할 일, 대기 · 완료는 AI, 가리킴은 참고
   3 딱지 · 누락 막기 — 원본 바뀜 · 자료 필요 · 외부 보류 · 오류 수 · 차례(내 결정 → 직접 → AI → 참고)
   4 화면 체류 — 보이는 동안만 · 한 토막 15초 상한 · 1분 넘게 손 안 대면 조작 아님 · 14일만 · 복사 글에 이름 없음
   돌리기: node tests/home/ops-lane.cjs */
"use strict";
const path = require("path");
const OPSL = require(path.join(__dirname, "..", "..", "src", "home-ops-lane.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

const R_DEC = "후속 1단계까지 미리 준비 · 동욱 결정이 걸린 단계 — 초안의 「남은 결정·실행」 2건만 보고 정해 주세요 · 컨펌하면 다음 단계, 고칠 점은 의견으로";
const R_ASK = (n) => "후속 1단계까지 미리 준비 · 내부 준비자료라 자료 자체는 따로 확정할 필요 없어요 — 동욱 몫은 「남은 결정·실행」 " + n + "건 · 컨펌은 다음 단계로 넘길 때만";
const R_USE = "내부 준비자료라 따로 확정할 필요 없이 바로 써도 돼요 — 다음 단계로 넘길 때만 컨펌(태스크 완료 아님) · 고칠 점은 의견으로";
const R_EXT = "바깥 일(게시·발송·결제·로그인·신청 등) 단계 — 판·대상을 정한 동욱의 명시 지시와 기존 검수 뒤 동욱이 직접. 실행기는 준비 체크자료만 만들어요.";
const draft = (asks) => "요약: 가상\n\n## 초안\n가상 표\n\n## 자체 검수\n- 가상\n\n## 남은 결정·실행 (동욱)\n" + asks.map((a) => "- " + a).join("\n") + "\n\n## 근거로 쓴 자료\n- 가상";
const it = (id, state, x) => Object.assign({ id, title: "가상 " + id, project: "가상", kind: "task", state, step: "다음 단계", reason: "", summary: "", text: "", updatedAt: 1000 }, x || {});
const L = (x) => OPSL.lane(x), at = (x) => { const r = L(x); return r.lane + ":" + r.sub; };

t("1 남은 결정·실행 읽기 — 결정 · 앞일에 달린 결정 · 실행 · 없음 · 괄호 안 쉼표", () => {
  const A = OPSL.asks(draft(["결정: 장소, 비용, 보낼 문구(A, B 중)", "결정: 점검 후 이전 키를 유지할지 정하기", "실행: 두 답을 받아 채점하기", "실행(바깥 일): 승인한 문구 보내기", "실행(자료 준비): 거래 자료 붙이기"]));
  ok(A.found, "칸 찾음");
  eq(A.picks, ["장소", "비용", "보낼 문구(A, B 중)"], "조건 없는 결정");
  eq(A.later.length, 1, "앞일에 달린 결정");
  eq(A.acts.map((a) => a.k), ["plain", "ext", "data"], "실행 종류");
  const N = OPSL.asks(draft(["결정: 없음", "실행: 없음"]));
  eq([N.picks.length, N.later.length, N.acts.length], [0, 0, 0], "없음은 안 셈");
  const O = OPSL.oldAsks("## 초안\n가\n\n## 동욱이 확인·결정할 것\n- 날짜가 정해졌나요?\n- 자료 위치");
  eq(O.length, 2, "옛 꼴");
});

t("2 칸 — 판단 · 추천만 내 결정, 실습 · 현장 · 실측 · 자료 · 바깥 · 오류는 직접, 대기 · 완료는 AI, 가리킴은 참고", () => {
  eq(at(it("a", "review", { reason: R_ASK(2), text: draft(["결정: 장소, 비용", "실행(바깥 일): 문구 보내기"]) })), "decide:pick", "조건 없는 결정");
  const a = L(it("a", "review", { reason: R_ASK(2), text: draft(["결정: 장소, 비용", "실행(바깥 일): 문구 보내기"]) }));
  ok(/장소 · 비용/.test(a.line), "결정 줄 " + a.line);
  eq(at(it("b", "review", { kind: "project", reason: R_USE, step: "현황 점검과 다음 태스크 후보 초안", summary: "「날짜 확정」을 먼저 열기를 제안합니다.", text: "## 초안\n가" })), "decide:pick", "AI 추천안 승인");
  eq(at(it("c", "review", { reason: R_DEC, step: "CH01-01 시험 기준 쓰기 — 초안만", text: draft(["결정: 채점 기준을 이대로 쓸지", "실행: 두 답 채점"]) })), "do:learn", "실습안은 결정이 있어도 직접 할 일");
  eq(at(it("c2", "review", { kind: "course", reason: R_USE, step: "가상 차시", text: "## 초안\n가" })), "do:learn", "강의 칸");
  const later = L(it("d", "review", { reason: R_ASK(2), step: "시험 대상에서 확인 경로가 정상인지 확인한다.", text: draft(["결정: 사용처 점검 후 이전 키를 유지할지 정하기", "실행(바깥 일): 앱에서 시험 요청 보내고 점검표 채우기"]) }));
  ok(later.lane === "do" && later.tags.some((g) => /뒤에 정할 것 1/.test(g.t)), "앞일에 달린 결정은 직접 할 일 + 딱지 " + JSON.stringify(later));
  eq(at(it("e", "review", { reason: R_USE, step: "기존 주문 자료를 대조한다.", summary: "거래 자료가 붙어 있지 않아 모두 미확인입니다.", text: "## 초안\n가" })), "do:data", "자료 필요");
  eq(at(it("f", "review", { reason: R_USE, step: "식당 한 곳과 대화하고 주문량을 노트에 남긴다.", text: "## 초안\n가" })), "do:field", "현장");
  eq(at(it("g", "review", { reason: R_USE, step: "기록표를 채워 실제 값과 대조한다.", text: "## 초안\n가" })), "do:check", "실측");
  eq(at(it("g2", "review", { reason: "동욱 결정이 걸린 단계 — 🔑 키 넣기", step: "🔑 앱에 키 넣기", text: "## 초안\n가" })), "do:field", "🔑 만 걸린 단계는 결정 아님");
  eq(at(it("h", "blocked", { reason: R_EXT, summary: "준비 체크자료만" })), "do:ext", "바깥 단계");
  ok(L(it("h", "blocked", { reason: R_EXT, summary: "준비 체크자료만" })).tags.some((g) => /실행 안 함/.test(g.t)), "바깥 단계 딱지");
  eq(at(it("i", "error", { reason: "AI 초안 실패: 시간 초과" })), "do:error", "오류");
  eq(at(it("j", "waiting", { reason: "완료 기준이 모두 체크됨 — 태스크 완료 처리는 동욱이 노트에서 직접", step: "" })), "do:finish", "마무리");
  eq(at(it("k", "waiting", { reason: "AI 초안 차례 대기 — 앞에 3개" })), "ai:wait", "AI 차례");
  eq(at(it("l", "waiting", { reason: "판정 대기 — 다른 일과 겹침" })), "ai:wait", "판정 대기는 결재 아님");
  eq(at(it("m", "accepted", { summary: "확정" })), "ai:done", "완료");
  eq(at(it("n", "running")), "ai:run", "진행 중");
  eq(at(it("o", "waiting", { kind: "course", reason: "남은 실습 칸은 모두 연결 태스크에서 진행 중 — 태스크 항목에서 봐요 (중복 방지)", step: "" })), "ref:ref", "가리킴");
  eq(at(it("p", "review", { reason: R_USE, step: "문구 후보를 세 줄로 다듬는다.", summary: "세 줄 문구 후보입니다.", text: "## 초안\n가" })), "ai:prep", "그냥 준비자료");
  eq(at(it("q", "review", { reason: R_USE, step: "주간 현황 요약", summary: "이번 주 현황입니다.", text: "## 초안\n가" })), "ref:ref", "현황 · 요약은 참고");
});

t("3 딱지 · 누락 막기 · 차례", () => {
  const w = L(it("w", "review", { reason: "⚠ 이 판 뒤에 원본이 바뀌었어요 · " + R_ASK(1), text: draft(["결정: 장소"]) }));
  ok(w.tags.some((g) => g.t === "원본 바뀜" && g.tone === "warn"), "원본 바뀜 " + JSON.stringify(w.tags));
  const B = OPSL.board([
    it("1", "waiting", { reason: "AI 초안 차례 대기" }), it("2", "error", { reason: "실패" }), it("3", "blocked", { reason: R_EXT, summary: "가" }),
    it("4", "review", { reason: R_ASK(1), text: draft(["결정: 장소"]) }), it("5", "review", { reason: R_USE, summary: "자료가 없어 미확인", text: "## 초안\n가" }),
    it("6", "accepted", { summary: "가" }), it("7", "review", { reason: R_USE, step: "주간 현황 요약", summary: "가", text: "## 초안\n가" })
  ]);
  eq(OPSL.LANES.map((l) => B.n[l.id]), [1, 3, 2, 1], "칸 수");
  eq([B.err, B.ext, B.lack], [1, 1, 1], "오류 · 외부 · 자료 필요 수");
  eq(B.by.do.map((x) => x.id), ["2", "3", "5"], "직접 할 일 차례 — 오류 · 바깥 먼저");
  eq(OPSL.subsOf(B, "ai").map((s) => s.id), ["done", "wait"], "AI 작은 묶음");
  ok(B.n.all === 7, "전체");
});

t("4 화면 체류 — 보이는 동안만 · 상한 · 조작 · 14일 · 이름 없음", () => {
  const D = 24 * 3600e3, T0 = new Date(2026, 11, 1, 10).getTime();
  let r = OPSL.dwNorm(null);
  OPSL.dwCount(r, T0, "ses");
  OPSL.dwTick(r, T0 + 5000, 5000, T0 + 1000);   /* 방금 만짐 → 보임 · 조작 둘 다 */
  OPSL.dwTick(r, T0 + 90000, 85000, T0 + 1000); /* 잠자기 틈 — 15초까지만, 1분 넘게 손 안 댐 → 조작 아님 */
  const k = OPSL.dayKey(T0), d = r.days[k];
  eq([d.vis, d.act, d.ses], [20000, 5000, 1], "보임 · 조작 · 열기");
  OPSL.dwCount(r, T0, "open", "decide"); OPSL.dwCount(r, T0, "cmd", "accept");
  for (let i = 1; i <= 20; i++) OPSL.dwTick(r, T0 + i * D, 1000, 0);
  r = OPSL.dwNorm(JSON.parse(JSON.stringify(r)));
  ok(Object.keys(r.days).length <= 14, "14일만 " + Object.keys(r.days).length);
  const txt = OPSL.dwText(OPSL.dwNorm({ days: { [k]: d } }), T0 + 1000);
  ok(/실제 업무 시간이 아님/.test(txt.split("\n")[0]) && !/가상/.test(txt), "복사 글 — 안내 · 이름 없음");
  eq(OPSL.dwNorm("깨진 값").days, {}, "깨진 값은 빈 기록");
});

console.log("\n" + pass + "/" + (pass + fail) + " 통과");
process.exit(fail ? 1 : 0);
