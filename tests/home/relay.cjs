#!/usr/bin/env node
/* 🎙 음성·협업으로 이어가기(src/home-relay.js RELAY) — 꾸민 자료만, 브라우저 · 바깥 연결 없음. 돌리기: node tests/home/relay.cjs */
"use strict";
const path = require("path");
const R = require(path.join(__dirname, "..", "..", "src", "home-relay.js"));
let pass = 0, fail = 0;
const jobs = [];
function t(name, fn) { jobs.push([name, fn]); }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

/* 꾸민 일 · 설정 — 실제 이름 · 주소가 아니다 */
const W = { wk: "wk-demo-1", project: "가상 프로젝트", title: "가짜 일 하나" };
const W2 = { wk: "wk-demo-2", project: "가상 프로젝트", title: "가짜 일 둘" };
const CFG = { rooms: { demoA: "https://claude.ai/duet/chan_DEMO0000", bad: "https://evil.example/duet/x" },
  byWork: { "wk-demo-1": { project: "가상 프로젝트", title: "가짜 일 하나", room: "demoA" },
            "wk-demo-2": { project: "다른 프로젝트", title: "가짜 일 둘", room: "demoA" },
            "wk-demo-3": { project: "가상 프로젝트", title: "가짜 셋", room: "bad" } } };
function fakeIO(fail) { const io = { copied: [], opened: [] };
  io.copy = (s) => { if (fail) return Promise.reject(new Error("x")); io.copied.push(s); return Promise.resolve(); };
  io.open = (u) => io.opened.push(u); return io; }

t("check: 평범한 말은 통과", () => eq(R.check("내일 오전까지 초안 마무리하고 공유할게요"), [], "통과"));
t("check: 주소 · 경로 · 비밀 의심을 잡는다", () => {
  eq(R.check("자료 https://example.com/a 봐 줘"), ["url"], "url");
  eq(R.check("www.example.org 참고"), ["url"], "www");
  eq(R.check("파일은 ~/Desktop/a.txt"), ["path"], "path ~");
  eq(R.check("경로 /home/demo/x"), ["path"], "path abs");
  eq(R.check("C:\\demo\\x"), ["path"], "path win");
  ok(R.check("키 sk-ABCDEFGHIJKLMNOP1234").includes("secret"), "sk-");
  ok(R.check("비밀번호: Demo1234!").includes("secret"), "비밀번호");
  ok(R.check("토큰=abcd1234").includes("secret"), "토큰");
  ok(R.check("QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo0NTY3ODk=").includes("secret"), "긴 base64");
});
t("check: 한국어 문장 속 '토큰'은 비밀로 안 본다", () => eq(R.check("토큰이 만료됐다고 떠요"), [], "오탐 없음"));
t("teamText: 종류 · 일 번호 · 적은 말만", () => {
  eq(R.teamText("req", W, "  검토 부탁해요 "), "[요청] 일 wk-demo-1\n검토 부탁해요", "req");
  eq(R.teamText("done", W, "끝"), "[결과] 일 wk-demo-1\n끝", "done");
  const s = R.teamText("prog", W, "진행 중");
  ok(!s.includes(W.project) && !s.includes(W.title), "프로젝트 · 제목은 팀용에 안 들어감");
  eq(R.teamText("prog", W, "   "), "", "빈 말");
  eq(R.teamText("zzz", W, "a"), "", "모르는 종류");
});
t("duetText: 프로젝트 · 제목 · wk · 스킬/범위 · 적은 말 · 확인 지시", () => {
  const s = R.duetText(W, { skill: "demo-skill", scope: "초안만" }, "이어서 해 줘");
  ["프로젝트: 가상 프로젝트", "일: 가짜 일 하나 (wk-demo-1)", "자동화 스킬: demo-skill", "범위: 초안만", "내가 쓴 말: 이어서 해 줘", "원래 일과 대조하고, 실행하기 전에"].forEach((x) => ok(s.includes(x), "빠짐: " + x));
  ok(!R.duetText(W, {}, "a").includes("자동화 스킬"), "스킬 안 고르면 줄 없음");
});
t("room: 등록 · 대조가 맞으면 그 방, 아니면 목록", () => {
  eq(R.room(CFG, W), { url: "https://claude.ai/duet/chan_DEMO0000", matched: true, why: "" }, "맞음");
  eq(R.room(CFG, W2).url, R.DUET_LIST, "프로젝트 다름");
  eq(R.room(CFG, { wk: "wk-demo-3", project: "가상 프로젝트", title: "가짜 셋" }).url, R.DUET_LIST, "다른 도메인 주소");
  eq(R.room(CFG, { wk: "nope", project: "a", title: "b" }).url, R.DUET_LIST, "등록 없음");
  eq(R.room(null, W).url, R.DUET_LIST, "설정 없음");
  eq(R.room(CFG, { wk: "toString" }).url, R.DUET_LIST, "프로토타입 이름(wk)");
  eq(R.room({ rooms: {}, byWork: { "wk-demo-1": { project: W.project, title: W.title, room: "toString" } } }, W).url, R.DUET_LIST, "프로토타입 이름(room)");
});
t("html: 접힌 칸 · 빈 입력 · 받아쓰기 안내 · 걸러 쓰기", () => {
  R._reset();
  const h = R.html(W, { skills: ["demo-skill", "<b>x</b>"] });
  ok(/^<details class="fold relay" data-relay="wk-demo-1">/.test(h), "닫힌 details");
  ok(h.includes("음성·협업으로 이어가기") && h.includes("받아쓰기"), "제목 · 안내");
  ok(/<textarea[^>]*><\/textarea>/.test(h), "입력 칸 빈칸");
  ok(!h.includes("<b>x</b>") && h.includes("&lt;b&gt;x&lt;/b&gt;"), "스킬 이름 이스케이프");
  ok(!/localStorage/.test(require("fs").readFileSync(path.join(__dirname, "..", "..", "src", "home-relay.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")), "영속 저장 안 씀");
});
t("메모리: 같은 일 다시 그려도 남고, 다른 일로 새지 않는다", () => {
  R._reset();
  R._st("wk-demo-1").text = "적던 <말>"; R._st("wk-demo-1").open = true;
  const h1 = R.html(W);
  ok(h1.includes("적던 &lt;말&gt;</textarea>") && h1.includes(" open>"), "같은 일 재렌더 보존");
  ok(/<textarea[^>]*><\/textarea>/.test(R.html(W2)), "다른 일은 빈칸");
  ok(R.html(W).includes("적던 &lt;말&gt;"), "돌아오면 그대로");
});
t("team: 비었으면 · 막힐 글이면 복사 안 함", async () => {
  R._reset(); const io = fakeIO();
  eq((await R.team(W, io)).ok, false, "빈칸");
  R._st("wk-demo-1").text = "https://example.com 봐 줘";
  const r = await R.team(W, io); eq(r.ok, false, "url 거절"); ok(r.msg.includes("주소"), "이유 표시"); eq(io.copied.length, 0, "복사 안 됨");
});
t("team: 통과하면 미리보기와 같은 글을 복사 · 방은 안 연다", async () => {
  R._reset(); const io = fakeIO(); const s = R._st("wk-demo-1"); s.text = "검토 끝났어요"; s.kind = "done";
  const r = await R.team(W, io); eq(r.ok, true, "ok"); eq(io.copied, ["[결과] 일 wk-demo-1\n검토 끝났어요"], "복사 글"); eq(io.opened, [], "열지 않음");
});
t("duet: 복사 뒤 등록된 방만 연다 · 자동 전송 없음", async () => {
  R._reset(); const io = fakeIO(); const s = R._st("wk-demo-1"); s.text = "이어서"; s.skill = "demo-skill";
  const r = await R.duet(W, CFG, io); eq(r.ok, true, "ok"); eq(io.opened, ["https://claude.ai/duet/chan_DEMO0000"], "그 방"); ok(io.copied[0].includes("demo-skill"), "스킬 포함");
  R._st("wk-demo-2").text = "이어서"; const io2 = fakeIO(); const r2 = await R.duet(W2, CFG, io2);
  eq(io2.opened, [R.DUET_LIST], "대조 실패면 목록"); ok(r2.msg.includes("목록"), "목록 안내");
});
t("duet: 비밀 의심 · 복사 실패면 방도 안 연다", async () => {
  R._reset(); R._st("wk-demo-1").text = "비밀번호: Demo1234!"; const io = fakeIO();
  eq((await R.duet(W, CFG, io)).ok, false, "비밀 거절"); eq(io.opened, [], "안 엶");
  R._st("wk-demo-1").text = "그냥 말"; const io2 = fakeIO(true);
  eq((await R.duet(W, CFG, io2)).ok, false, "복사 실패"); eq(io2.opened, [], "안 엶");
});

t("room: 바꾼 담당은 byKind 방만 · 없으면 목록(원래 방 안 엶)", () => {
  const C = { rooms: { a: "https://claude.ai/duet/chan_DEMO0000", b: "https://claude.ai/duet/chan_DEMO1111" },
    byWork: { "wk-demo-1": { project: "가상 프로젝트", title: "가짜 일 하나", room: "a", byKind: { dev: "b" } } } };
  eq(R.room(C, W).url, C.rooms.a, "원래 담당은 원래 방");
  eq(R.room(C, Object.assign({}, W, { kindFrom: "script", kindTo: "dev" })).url, C.rooms.b, "바꾼 담당 방");
  const x = R.room(C, Object.assign({}, W, { kindFrom: "script", kindTo: "sales" })); eq(x.url, R.DUET_LIST, "대응 방 없음 → 목록"); eq(x.matched, false, "안 맞음");
  eq(R.room(C, Object.assign({}, W, { kindFrom: "script", kindTo: "__proto__" })).url, R.DUET_LIST, "이상한 키");
});
t("teamText: 프로젝트·담당 · 추천은 누를 때만, 개인 제목 · 목표는 안 넣음", () => {
  const w = Object.assign({}, W, { kindLabel: "개발", goal: "개인 목표" });
  ok(!R.teamText("prog", w, "진행 중").includes("가상 프로젝트"), "기본은 안 넣음");
  const on = R.teamText("prog", w, "진행 중", { ctx: true, rec: "patch" });
  ok(on.includes("프로젝트: 가상 프로젝트 · 담당: 개발") && on.includes("추천: 기존 스킬 보완"), on);
  ok(!on.includes("가짜 일 하나") && !on.includes("개인 목표"), "제목 · 목표 없음");
});
t("team: 포함한 프로젝트에 주소가 있으면 막는다", async () => {
  R._reset(); const w = Object.assign({}, W, { project: "x https://example.com" }); const s = R._st(w.wk); s.text = "진행"; s.ctx = true;
  eq((await R.team(w, fakeIO())).ok, false, "막음");
});
t("duetText: 담당 전환 · 추천이 인계에 들어간다(일 번호 그대로)", () => {
  const d = R.duetText(Object.assign({}, W, { kindFrom: "script", kindTo: "dev", kindLabel: "개발", kindFromLabel: "대본", rec: { cls: "new", why: "반복 요청" } }), {}, "이어서");
  ok(d.includes("지금 담당: 개발 (원래 방: 대본") && d.includes("일 번호 그대로") && d.includes("새 업무스킬 후보") && d.includes("wk-demo-1"), d);
});

(async () => {
  for (const [name, fn] of jobs) { try { await fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
