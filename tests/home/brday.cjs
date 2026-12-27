#!/usr/bin/env node
/* 🗣 큰바위 직접 훈련 하루 10개(src/br-daily.js BRDAY) 회귀 — 꾸민 자료만(실제 기록 · 볼트 없음), 브라우저 · 바깥 연결 없음.
   1 센다: 직접 답 한 턴 = 1 · 여러 턴 상황극은 턴마다 · 그날 것만(이 기기 시간대)
   2 안 센다: 두 답 비교 · 따라 하기 · 💡 예문 보고 낸 답(peeked) · 답 없는 턴(예문만 열어 봄) · 빈 답
   3 중복: 다시 해 보기(같은 턴 두 번째 답) · 채점 다시 보내기(새 답 없음) · 새로고침으로 같은 상황에 같은 답이 또 생김 → 한 번
   4 날짜 전환 · 지운 기록 · 홈 view(다른 날 요약 = 0 · 요약 없음 · 이상한 값)
   5 ★ 상황 · 요약 비교(same) · 연결 자리(정적)
   6 오늘 목표 개수(br.d10/main) — 그날만 그 수 · 날짜 바뀌면 10 · 1~50 · 진행 중 바꿔도 센 수 그대로 · 끝 표시 따라감 · 요약 goal · 답한 상황 sits
   돌리기: TZ=Asia/Seoul node tests/home/brday.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const B = require(path.join(ROOT, "src", "br-daily.js"));
const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
/* 이 기기 시간 기준 그날 h시 */
const at = (day, h, mi) => { const [y, mo, d] = day.split("-").map(Number); return new Date(y, mo - 1, d, h, mi || 0).toISOString(); };
const D = "2026-12-27", Y = "2026-12-26";
let seq = 0;
const play = (o) => Object.assign({ id: "p" + (++seq), startedAt: o.startedAt || at(D, 9, seq % 60), mode: "write", sit: "s" + seq, turns: [] }, o);
const turn = (...tries) => ({ them: { say: "상대" }, tries });
const tr = (say, when, body) => Object.assign({ say, at: when }, body ? { body } : {});

t("1 센다 — 직접 답 한 턴 = 1 · 상황극은 턴마다 · 반복 세트 · 모의고사 · 그날 것만", () => {
  const P = [
    play({ sit: "a", turns: [turn(tr("안녕하세요", at(D, 9)))] }),
    play({ sit: "b", mode: "play", turns: [turn(tr("첫 턴", at(D, 10))), turn(tr("둘째 턴", at(D, 10, 5))), turn()] }),
    play({ sit: "c", mode: "rep", turns: [turn(tr("한 번", at(D, 11)))] }),
    play({ sit: "c", mode: "rep", turns: [turn(tr("두 번", at(D, 11, 2)))] }),
    play({ sit: "d", mode: "write", mock: "m1", turns: [turn(tr("", at(D, 12), "고개를 끄덕임"))] }),   /* 대면 — 말 없이 행동만 */
    play({ sit: "e", turns: [turn(tr("어제 답", at(Y, 23, 50)))] }),
  ];
  const c = B.count(P, D);
  eq([c.n, c.goal, c.peeked], [6, 10, 0], "n · goal · peeked");
  eq(c.sits, ["a", "b", "b", "c", "c", "d"], "센 상황 차례");
  ok(c.last === at(D, 12), "마지막 시각");
  eq(B.count(P, Y).n, 1, "어제 날짜로 세면 어제 것만");
  eq(B.count({ x: P[0], y: P[1] }, D).n, 3, "객체 모양(PLAYS)도 받음");
});

t("2 안 센다 — 비교 · 따라 하기 · 예문 보고 낸 답 · 답 없는 턴 · 빈 답 · 깨진 줄", () => {
  const P = [
    play({ mode: "judge", turns: [turn(tr("고른 말", at(D, 9)))] }),
    play({ mode: "learn", help: ["예시"], turns: [turn(tr("따라 씀", at(D, 9)))] }),
    play({ help: [B.PEEK], turns: [turn(tr("예문 보고", at(D, 9)))] }),
    play({ turns: [Object.assign(turn(tr("턴에서 펼쳐 봄", at(D, 9))), { sawAnswer: true })] }),
    play({ turns: [turn()] }),   /* 💡 만 열고 답 안 함 — 시도 없음 */
    play({ turns: [turn(tr("   ", at(D, 9)))] }),
    play({ turns: [turn(tr("시각 없음", ""))] }),
    null, "글", { id: "" }, play({ turns: null }), play({ turns: [null, { tries: "x" }] }),
  ];
  const c = B.count(P, D);
  eq([c.n, c.peeked], [0, 2], "센 것 0 · 예문 보고 낸 답 2");
  /* 힌트(예문 아님) 도움은 센다 */
  eq(B.count([play({ help: ["힌트"], turns: [turn(tr("힌트 보고", at(D, 9)))] })], D).n, 1, "힌트 도움은 셈");
});

t("3 중복 — 다시 해 보기 · 다시 보내기 · 새로고침으로 같은 답이 또 생김", () => {
  const P = [
    play({ sit: "a", turns: [turn(tr("처음", at(D, 9)), tr("다시 해 봄", at(D, 9, 3)), tr("또", at(D, 9, 6)))] }),   /* 같은 턴 = 1 */
    play({ sit: "b", pend: { kind: "score", n: 3, err: "" }, turns: [turn(tr("채점 다시 보냄", at(D, 10)))] }),   /* 다시 보내기는 새 답을 안 만든다 */
    play({ sit: "c", turns: [turn(tr("같은  답", at(D, 11)))] }),
    play({ sit: "c", turns: [turn(tr("같은 답 ", at(D, 11, 1)))] }),   /* 새로고침 뒤 같은 상황 · 같은 답 */
    play({ sit: "c", turns: [turn(tr("다른 답", at(D, 11, 2)))] }),   /* 같은 상황 다른 답 = 새로 */
  ];
  const c = B.count(P, D);
  eq(c.n, 4, "a 1 · b 1 · c 2");
  /* 같은 문서가 두 번 들어와도(캐시 + 서버) 한 번 */
  eq(B.count(P.concat([JSON.parse(JSON.stringify(P[0]))]), D).n, 4, "같은 id 두 번");
  /* 어제 첫 답 · 오늘 다시 해 봄 → 오늘 1 */
  eq(B.count([play({ turns: [turn(tr("어제", at(Y, 22)), tr("오늘 다시", at(D, 8)))] })], D).n, 1, "날짜 넘어 다시 해 봄");
});

t("4 날짜 전환 · 지운 기록 · 홈 view", () => {
  const P = [play({ sit: "a", turns: [turn(tr("자정 전", at(Y, 23, 59)))] }), play({ sit: "b", turns: [turn(tr("자정 뒤", at(D, 0, 1)))] })];
  eq([B.count(P, Y).n, B.count(P, D).n], [1, 1], "자정 앞뒤 따로");
  eq(B.count(P.slice(1), D).n, 1, "기록을 지우면 다음 계산에서 빠짐");
  eq(B.count([], D).n, 0, "빈 기록");
  const doc = B.summary(B.count(P, D), [{ s: "b", w: "", t: "회의", c: "대면", done: true }]);
  eq(Object.keys(doc).sort(), ["day", "favs", "goal", "last", "n", "peeked", "sits"], "요약 칸");
  let v = B.view(doc, D); eq([v.has, v.today, v.n, v.goal, v.done, v.favs.length, v.favs[0].done], [true, true, 1, 10, false, 1, true], "오늘 요약");
  v = B.view(doc, "2026-12-28"); eq([v.has, v.today, v.n, v.peeked, v.last, v.done, v.favs[0].done], [true, false, 0, 0, "", false, false], "다음 날 = 0 · ★ 는 남고 답함 표시는 지움");
  v = B.view(null, D); eq([v.has, v.n, v.goal, v.favs.length], [false, 0, 10, 0], "요약 없음(큰바위를 아직 안 엶)");
  v = B.view({ day: D, n: "12", goal: "x", favs: [null, { s: "" }, { s: "z" }] }, D); eq([v.n, v.goal, v.done, v.favs.length, v.favs[0].t], [12, 10, true, 1, "상황"], "이상한 값");
  v = B.view({ day: D, n: -3 }, D); eq(v.n, 0, "음수");
  eq(B.dayOf(new Date(2026, 11, 27, 23, 59)), "2026-12-27", "dayOf — 이 기기 시간대");
  eq(B.dayOf("x"), "", "dayOf 틀린 값");
});

t("5 ★ 상황 · same · 연결 자리(정적)", () => {
  const SIT = { a: { id: "a", title: "도서관", category: "대면", opening: "저기요" }, b: { id: "b", title: "첫 말 없음", category: "대면" }, c: { id: "c", title: "카톡", category: "카톡", opening: "ㅋㅋ" } };
  const F = B.favSits({ "sit:a/w1": "2026-12-20T00:00:00Z", "dir:x": "2026-12-25T00:00:00Z", "sit:b/": "2026-12-26T00:00:00Z", "sit:c/": "2026-12-27T00:00:00Z", "sit:zz/": "2026-12-27T01:00:00Z", "w9": "1" }, (id) => SIT[id], ["c"]);
  eq(F, [{ s: "c", w: "", t: "카톡", c: "카톡", done: true }, { s: "a", w: "w1", t: "도서관", c: "대면", done: false }], "최근 것 먼저 · 첫 말 없는 · 못 찾은 상황 뺌");
  const a = { day: D, n: 1, goal: 10, peeked: 0, last: "x", favs: [], at: "1" }, b = Object.assign({}, a, { at: "2" });
  ok(B.same(a, b), "at 만 다르면 같음"); ok(!B.same(a, Object.assign({}, a, { n: 2 })), "n 다르면 다름");
  const home = src("src/brainy-home.html"), today = src("src/home-today.js"), brd = src("src/home-brday.js"), br = src("src/bigrock.html"), d10 = src("src/br-d10.js"), build = src("build.py");
  ok(/@include br-daily\.js/.test(home) && /@include home-brday\.js/.test(home) && /brdListen\(db\)/.test(home) && /brdAct\(act,\s*t\)/.test(home), "홈에 끼움 · 듣기 · 누르기");
  ok(/brdRow\(\)/.test(today) && /brdTally\(\)/.test(today) && /brdManage\(\)/.test(today), "오늘 루틴 줄 · 고리 수 · 관리에서 다시 넣기");
  ok(/"br\.day"\]/.test(build.split("\n").find((l) => /app_js\("home"/.test(l)) || ""), "홈 colls 에 br.day");
  ok(!/br\.play/.test(build.split("\n").find((l) => /app_js\("home"/.test(l)) || ""), "홈은 br.play 전체를 받지 않음(전송량)");
  ok(/S\.brdReady/.test(brd) && /marks\/brdaily/.test(brd) && /S\.brdOff = prev/.test(brd), "빼기 — 서버 읽은 뒤만 · 실패하면 되돌림");
  ok(/@include br-daily\.js/.test(br) && /@include br-d10\.js/.test(br) && /d10Sync\(\);/.test(br), "큰바위에 끼움 · 요약 올리기");
  ok(/!LIVE\.play \|\| !LIVE\.fav \|\| !sitAll\(\)\.length/.test(d10) && /lsGet\(D10SENT/.test(d10), "요약 — 서버 기록 · 자료 읽은 뒤 · 바뀔 때만");
  ok(!/br-daily|home-brday|br-d10/.test(src("src/home-woplan.js") + src("src/workout-plan.js")), "운동 파일은 안 건드림");
});

t("6 오늘 목표 개수 · 날짜 전환 · 진행 중 바꾸기 · 요약 goal · sits", () => {
  eq([B.goalOf(null, D), B.goalOf({ day: D, goal: 15 }, D), B.goalOf({ day: Y, goal: 15 }, D), B.goalOf({ day: D, goal: 0 }, D), B.goalOf({ day: D, goal: 999 }, D), B.goalOf({ day: D, goal: "x" }, D)], [10, 15, 10, 10, 50, 10], "goalOf — 그날만 · 날짜 바뀌면 10 · 1~50");
  eq(B.goalDoc(D, 7, "t"), { day: D, goal: 7, at: "t" }, "goalDoc"); eq(B.goalDoc(D, -1, "t").goal, 10, "틀린 수는 10");
  const P = [{ id: "p1", sit: "s1", mode: "", startedAt: at(D, 9), turns: [{ tries: [{ say: "안녕", at: at(D, 9) }] }, { tries: [{ say: "반가워", at: at(D, 9, 5) }] }] }, { id: "p2", sit: "s2", startedAt: at(D, 10), turns: [{ tries: [{ say: "네", at: at(D, 10) }] }] }];
  const c3 = B.count(P, D, 3); eq([c3.n, c3.goal], [3, 3], "목표 3 — 센 수 3");
  const doc = B.summary(c3, []); eq([doc.goal, doc.sits], [3, ["s1", "s2"]], "요약 goal · 답한 상황 한 번씩");
  ok(!B.same(doc, B.summary(B.count(P, D, 5), [])), "목표가 바뀌면 요약이 다름(다시 올림)");
  /* 홈 — 진행 중 목표를 바꿔도 n 그대로, 끝 표시만 따라감 */
  let v = B.view(doc, D, { day: D, goal: 5 }); eq([v.n, v.goal, v.done, v.sits], [3, 5, false, ["s1", "s2"]], "목표 5 — 3/5");
  v = B.view(doc, D, { day: D, goal: 2 }); eq([v.n, v.goal, v.done], [3, 2, true], "목표 2로 줄이면 끝");
  v = B.view(doc, D, { day: Y, goal: 2 }); eq([v.goal, v.done], [10, false], "어제 정한 목표는 안 씀 — 10");
  v = B.view(doc, D, null); eq(v.goal, 10, "목표 문서 없음 — 10");
  v = B.view(doc, "2026-12-28", { day: "2026-12-28", goal: 4 }); eq([v.n, v.goal, v.sits], [0, 4, []], "다음 날 — 0/4 · 답한 상황 없음");
  v = B.view(doc, D); eq(v.goal, 3, "목표 문서를 안 주면 그날 요약 goal");
  const build = src("build.py"), hl = build.split("\n").find((l) => /app_js\("home"/.test(l)) || "", bl = build.split("\n").find((l) => /app_js\("bigrock"/.test(l)) || "";
  ok(/"br\.d10"/.test(hl) && /"br\.d10"/.test(bl), "홈 · 큰바위 colls 에 br.d10(목표 한 장)");
  ok(!/"br\.(data|fav|play)"/.test(hl), "홈은 큰바위 자료 · ★ · 기록 모음을 늘 받지 않음(열 때만 한 번)");
});

console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
