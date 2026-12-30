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
const CFG = { syncVersion: 1, rooms: { demoA: "https://claude.ai/duet/chan_DEMO0000", bad: "https://evil.example/duet/x" },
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
  eq(R.room(CFG, W), { url: "https://claude.ai/duet/chan_DEMO0000", matched: true, why: "", key: "demoA" }, "맞음(논리키 같이)");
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
  const r = await R.duet(W, CFG, io); eq(r.ok, true, "ok"); eq(io.opened, [], "복사만"); eq(r.url, "https://claude.ai/duet/chan_DEMO0000", "그 방 링크"); ok(io.copied[0].includes("demo-skill"), "스킬 포함");
  R._st("wk-demo-2").text = "이어서"; const io2 = fakeIO(); const r2 = await R.duet(W2, CFG, io2);
  eq(io2.opened, [], "목록도 자동으로 열지 않음"); eq(r2.url, R.DUET_LIST, "대조 실패면 목록"); ok(r2.msg.includes("목록"), "목록 안내");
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


/* ---------- 한 줄 요약 기록 절차 (2026-12-30) — 듀엣 · 정확히 맞은 방일 때만 ---------- */
t("duet: 맞은 방이면 인계문에 한 줄 기록 절차 — 논리키만 · 방 주소 · 실제 값 없음", async () => {
  R._reset(); const io = fakeIO(); R._st("wk-demo-1").text = "초안 검토 이어서";
  const r = await R.duet(W, CFG, io); eq(r.ok, true, "ok");
  const s = io.copied[0];
  ["[한 줄 기록 절차", "data.duet.syncVersion 이 1 인지", "맥 수신기 버전이 달라 기록 안 함", "public.docs", "INSERT", "taskwork/duet-sync-<새 소문자 UUID>", "coll = 'taskwork'", "id = 'duet-sync-<같은 UUID>'", '"kind":"duet-sync"', '"wk":"wk-demo-1"',
   '"project":"가상 프로젝트"', '"task":"가짜 일 하나"', '"room":"demoA"', "110자 이내", '"synced":false', "기존 문서 수정 · 삭제 · 덮어쓰기 금지", "res.ok", "기록 확인 못 함", "대화 원문"].forEach((x) => ok(s.includes(x), "빠짐: " + x + "\n" + s));
  ok(!s.includes("chan_DEMO0000") && !/https?:\/\//.test(s), "방 주소 · URL 없음");
  ok(!/on conflict[^)]*do update/i.test(s) && !/\bupdate\s+docs\b/i.test(s), "갱신 문장 없음");
  eq(R.check(s).filter((k) => k === "secret"), [], "절차 글이 비밀 검사에 안 걸림");
});
t("duet: 목록 · 닷 · 팀용 · 바꾼 담당 방 없음이면 절차를 안 붙인다", async () => {
  R._reset(); R._st("wk-demo-2").text = "이어서"; const io = fakeIO(); await R.duet(W2, CFG, io);
  ok(!io.copied[0].includes("한 줄 기록 절차"), "목록(대조 실패)");
  R._st("wk-demo-1").text = "이어서"; const io2 = fakeIO(); await R.duet(W, CFG, io2, true);
  ok(!io2.copied[0].includes("한 줄 기록 절차") && !io2.copied[0].includes("duet-sync"), "닷");
  const io3 = fakeIO(); await R.team(W, io3); ok(!io3.copied[0].includes("duet-sync"), "팀용");
  const C = { rooms: { a: "https://claude.ai/duet/chan_DEMO0000" }, byWork: { "wk-demo-1": { project: W.project, title: W.title, room: "a" } } };
  const io4 = fakeIO(); await R.duet(Object.assign({}, W, { kindFrom: "script", kindTo: "dev" }), C, io4);
  ok(!io4.copied[0].includes("한 줄 기록 절차"), "바꾼 담당 방 없음 → 목록");
  eq(R.syncLines(W, "bad key!"), [], "이상한 논리키");
  eq(R.syncLines({ project: "a", title: "b" }, "demoA"), [], "일 번호 없음");
});
t("duet: 설정의 syncVersion 이 1 이 아니면(없음 · 2 · 문자) 절차를 안 붙인다 — 방은 그대로 연다", async () => {
  for (const v of [undefined, 2, "1"]) {
    R._reset(); R._st("wk-demo-1").text = "이어서"; const io = fakeIO(); const C = Object.assign({}, CFG, { syncVersion: v });
    const r = await R.duet(W, C, io); eq(r.ok, true, "ok " + v); eq(io.opened, [], "복사만 " + v); eq(r.url, "https://claude.ai/duet/chan_DEMO0000", "방 " + v);
    ok(!io.copied[0].includes("한 줄 기록 절차") && !io.copied[0].includes("duet-sync"), "버전 " + v + " 인데 절차가 붙음");
  }
});
t("syncLines: 원래 제목의 T- 를 뺀다", () => ok(R.syncLines(Object.assign({}, W, { title: "T-가짜 일 하나" }), "demoA").join("\n").includes('"task":"가짜 일 하나"'), "T- 뺌"));
t("syncOf: 맥이 확인한 것만 성공 · 실패 — 그 밖엔 대기, 다른 일 · 모양 다른 문서 무시", () => {
  const U = (n) => "duet-sync-" + ("0000000" + n).slice(-8) + "-aaaa-4bbb-8ccc-0123456789ab";
  eq(R.syncOf({}, W), null, "없음");
  eq(R.syncOf({ [U(1)]: { kind: "duet-sync", wk: "wk-demo-2", text: "x", updatedAt: "2026-12-30T10:00:00+09:00" } }, W), null, "다른 일");
  eq(R.syncOf({ "du-abc": { kind: "duet-sync", wk: "wk-demo-1", updatedAt: "2026-12-30T10:00:00+09:00" } }, W), null, "id 모양 다름");
  eq(R.syncOf({ [U(2)]: { kind: "duet-sync", wk: "wk-demo-1", text: "초안 확정", updatedAt: "2026-12-30T10:00:00+09:00", synced: false } }, W).st, "wait", "맥 답 전 = 대기");
  eq(R.syncOf({ [U(3)]: { kind: "duet-sync", wk: "wk-demo-1", updatedAt: "2026-12-30T10:00:00+09:00", synced: true } }, W).st, "wait", "synced 만 있고 res 없음 = 성공 아님");
  eq(R.syncOf({ [U(4)]: { kind: "duet-sync", wk: "wk-demo-1", updatedAt: "2026-12-30T10:00:00+09:00", synced: true, res: { ok: true } } }, W).st, "ok", "확인된 성공");
  const f = R.syncOf({ [U(5)]: { kind: "duet-sync", wk: "wk-demo-1", updatedAt: "2026-12-30T10:00:00+09:00", synced: true, res: { ok: false, why: "같은 내용 이미 있음" } } }, W);
  eq([f.st, f.why], ["fail", "같은 내용 이미 있음"], "확인된 실패 · 까닭");
  const two = R.syncOf({ [U(6)]: { kind: "duet-sync", wk: "wk-demo-1", text: "옛", updatedAt: "2026-12-30T09:00:00+09:00", synced: true, res: { ok: true } },
    [U(7)]: { kind: "duet-sync", wk: "wk-demo-1", text: "새", updatedAt: "2026-12-30T11:00:00+09:00", synced: false } }, W);
  eq([two.st, two.text], ["wait", "새"], "가장 새 것 하나");
});
t("html: 기록 상태는 이스케이프해서 · 없으면 안 그림", () => {
  R._reset();
  ok(!R.html(W, {}).includes("relay-sync"), "없으면 줄 없음");
  const h = R.html(W, { sync: { st: "fail", at: "2026-12-30 10:00", text: "<img src=x>", why: "<b>x</b>" } });
  ok(h.includes('data-relay-sync="fail"') && !h.includes("<img") && !h.includes("<b>x</b>") && h.includes("&lt;img"), h);
  ok(R.html(W, { sync: { st: "wait", at: "", text: "" } }).includes("맥 반영 확인 전"), "대기 문구");
});

(async () => {
  for (const [name, fn] of jobs) { try { await fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
  console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
