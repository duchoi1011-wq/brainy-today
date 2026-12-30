/* 업무 세 탭 순수 계산(src/work-tabs.js WTAB) — 꾸민 자료만. 돌리기: node tests/home/worktabs.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const W = require(path.join(__dirname, "..", "..", "src", "work-tabs.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + " — " + e.message); } }
function ok(v, m) { if (!v) throw new Error(m || "아님"); }
function eq(a, b, m) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((m || "") + " " + x + " ≠ " + y); }
const done = { "흑염소 매출 성장 기획안 만들기": 1 };
const refDone = nm => !!done[nm];

t("대기·거절·참고 링크는 제안 근거에서 제외", () => {
  for (const txt of ["동욱 승인 대기", "동욱 요청 아님", "동욱 승인 없이 AI 제안", "동욱이 요청 취소", "동욱 컨펌 필요", "동욱 승인 요청", "[[T-참고]]에서 배운 점"]) eq(W.basis(txt, () => true).basis, "", txt);
  eq(W.basis("[[T-원래 일]] 완료 후 후속", () => true).basis, "follow");
});
t("1 근거 — 생성 줄 글만", () => {
  eq(W.basis("할일 — [[T-진액 키워드 광고 집행하기]]를 실행 단위로 쪼갬 (동욱 요청)", refDone).basis, "ask");
  eq(W.basis("할일 — Brainy 제안, /log에서 동욱 OK").basis, "ask", "AI 제안이어도 동욱 OK 가 있으면 근거");
  eq(W.basis("할일 — Brainy 제안").basis, "", "AI 추천만이면 근거 없음");
  eq(W.basis("[[T-촬영실 기본값]] · [[AI 최적화]] · 대화에서 이어받음").basis, "", "대화에서 이어받음만으론 요청 아님");
  eq(W.basis("할일 — 동욱 「이거 좀 정리해 두면 좋겠다」").basis, "", "동욱 말 인용만으론 요청 아님");
  eq(W.basis("할일 — 정리 (동욱, 12/28 대화)").basis, "", "출처 표시만으론 요청 아님");
  eq(W.basis("할일 — 동욱이 요청").basis, "ask");
  eq(W.basis("할일 — Codex 추천 · 동욱 승인").basis, "ask", "승인");
  const f = W.basis("할일 — [[T-흑염소 매출 성장 기획안 만들기]]에서 정한 두 갈래·채널 방식으로 쪼갬", refDone);
  eq([f.basis, f.ref], ["follow", "흑염소 매출 성장 기획안 만들기"], "끝난 일에서 나온 후속");
  eq(W.basis("할일 — [[T-아직 하는 일]]에서 쪼갬", refDone).basis, "", "앞 일이 안 끝났으면 후속 아님");
  eq(W.basis("대화 정리 중 남은 일과 확인할 내용을 옮김").basis, "", "누가인지 모름");
  eq(W.basis("").basis, "");
});
t("2 제안 목록 — 근거 있고 열린 일 · 업무진행에 있는 것 빼기 · 요청 먼저", () => {
  const rows = [
    { key: "a", title: "가", st: "todo", made: "Brainy 추천" },
    { key: "b", title: "나", st: "todo", made: "[[T-흑염소 매출 성장 기획안 만들기]]에서 쪼갬", prio: "A" },
    { key: "c", title: "다", st: "todo", made: "동욱 요청", prio: "B", next: "자료 모으기" },
    { key: "d", title: "라", st: "done", made: "동욱 요청" },
    { key: "e", title: "마", st: "todo", made: "동욱 요청" },
    { key: "f", title: "바", st: "hold", made: "동욱 요청" },
    { key: "c", title: "다(겹침)", st: "todo", made: "동욱 요청" }
  ];
  const R = W.sugList(rows, { e: 1 }, refDone);
  eq(R.list.map(x => x.key), ["c", "b"]); eq(R.skipped, 1); eq(R.list[0].need, "자료 모으기"); eq(R.list[1].ref, "흑염소 매출 성장 기획안 만들기");
});
t("3 업무진행 — 담은 일 + 진행 중, 같은 태스크 한 번 · 끝/미룸 뺌", () => {
  const day = [{ id: "d1", task: "k1", text: "일1", state: "todo" }, { id: "d2", task: "", text: "그냥 할 일", state: "doing", proj: "P" }, { id: "d3", task: "k3", text: "끝", state: "done" }, { id: "d4", task: "k4", state: "later" }, { id: "d5", task: "k1", text: "일1 또", state: "todo" }];
  const doing = [{ key: "k1", title: "일1" }, { key: "k9", title: "진행 중", proj: "Q", mission: "M" }];
  const L = W.nowList(day, doing);
  eq(L.map(x => x.k), ["t:k1", "d:d2", "t:k9"]); eq(L[1].state, "doing"); eq(L[2].src, "doing");
  eq(W.group(L).map(g => [g.proj, g.mission, g.items.length]), [["", "", 1], ["P", "", 1], ["Q", "M", 1]]);
});
t("4 남긴 말 반영 여부 — synced 칸 그대로", () => {
  eq([W.memoState({ synced: true }), W.memoState({ synced: false }), W.memoState({}), W.memoState(null)], ["in", "wait", "unknown", "none"]);
  eq(W.MEMO.in, "최신 반영");
});
t("5 정적 — 화면 · 문구", () => {
  const v = fs.readFileSync(path.join(__dirname, "..", "..", "src", "home-worktabs.js"), "utf8"), home = fs.readFileSync(path.join(__dirname, "..", "..", "src", "brainy-home.html"), "utf8");
  ok(/dayNew\(\{ text: nm \}, tk, "제안"\)/.test(v), "담기는 day 항목에 태스크 열쇠(dayNew task)로");
  ok(!/전체 진행/.test(v + home), "「전체 진행」 문구 없음");
  ok(/displayTitle/.test(v) && /function wtDisp/.test(v), "보이는 제목만 displayTitle");
  ok(/\/\*@include work-tabs\.js\*\//.test(home) && /\/\*@include home-worktabs\.js\*\//.test(home) && /\/\*@include home-worktabs\.css\*\//.test(home), "include");
  ok(!/<input|<textarea/.test(v), "첫 화면에 기본으로 열린 입력칸 없음(대화 칸은 펼친 일 안 기존 칸)");
});
t("6 내가 직접 할 손 이름표 — 로그인 · 결제 · 밖 · 누르기, 없으면 없음", () => {
  eq(["네이버 광고 로그인", "광고비 카드 등록", "촬영 장소 방문", "승인 버튼 누르기", "자료 정리"].map(x => (W.act(x) || {}).id || ""), ["login", "pay", "out", "click", ""]);
});
t("7 업무진행 — 오늘 목록에 끝 · 미룸 · 보류로 남은 열쇠는 진행 중이어도 뺌 · 안 담은 진행 일은 inDay false", () => {
  const day = [{ id: "d1", task: "k1", state: "done" }, { id: "d2", task: "k2", state: "later" }, { id: "d3", task: "k3", state: "hold" }, { id: "d4", task: "k4", text: "담음", state: "todo" }];
  const doing = [{ key: "k1", title: "끝" }, { key: "k2", title: "미룸" }, { key: "k3", title: "보류" }, { key: "k4", title: "담음" }, { key: "k5", title: "안 담은 진행" }];
  const L = W.nowList(day, doing);
  eq(L.map(x => x.k + ":" + x.inDay), ["t:k4:true", "t:k5:false"]);
});
console.log(`\n${pass} 통과 · ${fail} 실패`); if (fail) process.exit(1);
