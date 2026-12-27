#!/usr/bin/env node
/* 📋 운동 루틴 먼저 정하기(src/workout-plan.js WOPLAN) 회귀 — 꾸민 자료만(실제 기록 · 볼트 없음), 브라우저 · 바깥 연결 없음.
   1 계획 · 목록 읽기(plan · list) — 틀린 줄 · 같은 운동 · 같은 id · 세트 1~20 · 빈 계획
   2 고치기(toggle · move · drop · setSets) — 늘 새 배열 · 끝에서 안 넘침 · 이름 겹침(nameTaken)
   3 진행(progress) — 계획 차례 · 구간 세트도 한 세트 · 읽지 못한 줄 안 셈 · 계획 밖 운동 · 다 함
   4 운동 자세 앱 · 기존 기록과 같이 — WOLOG.append(카메라 세트)가 woPlan 을 안 건드리고 진행에 잡힘 · 계획은 notes.workout 밖
   5 원본에 이어 붙인 자리(정적) — 1kg 단추 · 구간 더하기 ±2 그대로 · 서버 읽기 전 쓰기 막음 · 시작이 세트를 안 만듦
   돌리기: node tests/home/woplan.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const WOPLAN = require(path.join(ROOT, "src", "workout-plan.js"));
const WOLOG = new Function(fs.readFileSync(path.join(ROOT, "src", "workout-log.js"), "utf8") + "\nreturn WOLOG;")();
const src = (f) => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));

t("1 plan · list — 틀린 줄 버림 · 같은 운동 처음 것 · 세트 범위 · 빈 계획은 null · 별칭", () => {
  eq(WOPLAN.plan(null), null, "없는 계획");
  eq(WOPLAN.plan({ items: [] }), null, "운동 없는 계획");
  const p = WOPLAN.plan({ items: [{ ex: "  풀업 ", sets: 4 }, { ex: "풀업", sets: 9 }, null, { ex: "", sets: 3 }, { ex: "딥스", sets: 0 }, { ex: "스쿼트", sets: 99 }, { ex: "맨몸 풀업", sets: 2.6 }], name: " 풀  데이 ", startedAt: 5 }, (x) => WOLOG.name(x));
  eq(p.items, [{ ex: "풀업", sets: 4 }, { ex: "딥스", sets: 3 }, { ex: "스쿼트", sets: 20 }], "운동 줄(맨몸 풀업 = 풀업 이라 겹쳐서 빠짐)");
  eq([p.name, p.startedAt, p.src], ["풀 데이", "", ""], "이름 · 시작 · 출처");
  const L = WOPLAN.list({ list: [{ id: "a", name: "", items: [{ ex: "풀업" }] }, { id: "a", name: "둘", items: [{ ex: "딥스" }] }, { id: "b", name: "빈", items: [] }, { id: "", items: [{ ex: "x" }] }, "글", { id: "c", name: "하체", items: [{ ex: "스쿼트", sets: 5 }] }] });
  eq(L.map(r => [r.id, r.name, r.items.length]), [["a", "루틴 1", 1], ["c", "하체", 1]], "목록");
  eq(WOPLAN.list(null), [], "문서 없음");
  const d = WOPLAN.toDoc(L, "2026-12-21T00:00:00Z"); eq(WOPLAN.list(d), L, "문서로 썼다가 다시 읽음");
});

t("2 고치기 — 넣기 · 빼기(같은 이름 누르면 빠짐) · 옮기기 끝 안 넘침 · 세트 1~20 · 원래 배열 그대로 · 이름 겹침", () => {
  const a = [];
  let it = WOPLAN.toggle(a, "풀업"); it = WOPLAN.toggle(it, " 딥스 ", 5); it = WOPLAN.toggle(it, "사레레");
  eq(a, [], "원래 배열이 바뀜");
  eq(it, [{ ex: "풀업", sets: 3 }, { ex: "딥스", sets: 5 }, { ex: "사레레", sets: 3 }], "넣기");
  eq(WOPLAN.toggle(it, "딥스").map(x => x.ex), ["풀업", "사레레"], "다시 누르면 빠짐");
  eq(WOPLAN.move(it, 1, -1).map(x => x.ex), ["딥스", "풀업", "사레레"], "앞으로");
  eq(WOPLAN.move(it, 0, -1), it, "맨 앞에서 앞으로");
  eq(WOPLAN.move(it, 2, 1), it, "맨 뒤에서 뒤로");
  eq(WOPLAN.drop(it, 0).map(x => x.ex), ["딥스", "사레레"], "빼기");
  eq(WOPLAN.setSets(it, 0, -5)[0].sets, 1, "세트 1 아래로 안 감");
  eq(WOPLAN.setSets([{ ex: "x", sets: 20 }], 0, 1)[0].sets, 20, "세트 20 위로 안 감");
  let many = []; for (let i = 0; i < 25; i++) many = WOPLAN.toggle(many, "운동" + i);
  eq(many.length, WOPLAN.MAX_ITEMS, "운동 수 한도");
  const L = [{ id: "a", name: "풀 데이", items: it }];
  ok(WOPLAN.nameTaken(L, " 풀데이 ") && WOPLAN.nameTaken(L, "풀  데이"), "띄어쓰기만 다른 이름");
  ok(!WOPLAN.nameTaken(L, "풀 데이", "a"), "고치는 루틴 자신");
  ok(!WOPLAN.nameTaken(L, ""), "빈 이름");
  ok(WOPLAN.newId(L) !== "a", "새 id");
});

t("3 진행 — 계획 차례 · 구간 세트 한 세트 · 읽지 못한 줄 안 셈 · 계획 밖 · 다 함 · 시작 시각", () => {
  const p = WOPLAN.plan({ items: [{ ex: "딥스", sets: 2 }, { ex: "풀업", sets: 3 }, { ex: "사레레", sets: 1 }] });
  let r = WOPLAN.progress(p, []);
  eq([r.next, r.doneSets, r.totalSets, r.doneEx], [0, 0, 6, 0], "처음");
  const es = [{ ex: "풀업", kg: 17, rep: 5, at: "" }, { ex: "딥스", kg: 3, rep: 10 }, { raw: "알 수 없는 줄" }, { ex: "카프 레이즈", kg: 0, rep: 20 }, { ex: "딥스", kg: 3, rep: 9 }, WOLOG.runEntry("사레레", [{ kg: 3, rep: 10 }, { kg: 5, rep: 8 }], "")];
  r = WOPLAN.progress(p, es);
  eq(r.rows.map(x => x.done + "/" + x.sets), ["2/2", "1/3", "1/1"], "운동마다");
  eq([r.next, r.doneSets, r.doneEx], [1, 4, 2], "다음은 풀업");
  eq(r.extra, [{ ex: "카프 레이즈", n: 1 }], "계획 밖");
  r = WOPLAN.progress(p, es.concat([{ ex: "풀업", rep: 5 }, { ex: "풀업", rep: 5 }, { ex: "풀업", rep: 5 }]));
  eq([r.next, r.doneSets, r.totalSets], [-1, 6, 6], "다 함(목표보다 더 해도 6/6)");
  eq(WOPLAN.progress(null, es).rows, [], "계획 없음");
  ok(/^\d\d:\d\d$/.test(WOPLAN.hm("2026-12-21T12:05:00.000Z")) && WOPLAN.hm("") === "" && WOPLAN.hm("x") === "", "시작 시각 모양");
});

t("4 운동 자세 앱 · 기존 기록과 같이 — 카메라 세트(WOLOG.append)는 woPlan 을 안 건드리고 진행에 잡힘", () => {
  /* pose-cam.js toBrainy 와 같은 순서: 날짜 문서를 통째로 읽고 → notes.workout 에 한 세트 붙이고 → 통째로 씀 */
  const b = { date: "2026-12-21", items: {}, notes: { workout: { type: "풀", sets: "딥스 3kg 10", log: [{ ex: "딥스", kg: 3, rep: 10, at: "07:00" }] } }, woPlan: { items: [{ ex: "딥스", sets: 2 }, { ex: "스쿼트", sets: 3 }], name: "", src: "", startedAt: "2026-12-21T07:00:00.000Z", at: "" } };
  const before = JSON.stringify(b.woPlan);
  b.notes.workout = WOLOG.append(b.notes.workout, { ex: WOLOG.name("스쿼트"), kg: 15, rep: 12, at: "07:10" }); b.items.workout = true;
  eq(JSON.stringify(b.woPlan), before, "계획이 바뀜");
  ok(!("woPlan" in b.notes.workout) && !("plan" in b.notes.workout), "계획이 운동 기록 안으로 들어감");
  ok(/스쿼트 15kg 12/.test(b.notes.workout.sets), "홀수 무게 글: " + b.notes.workout.sets);
  const r = WOPLAN.progress(WOPLAN.plan(b.woPlan), WOLOG.entries(b.notes.workout));
  eq(r.rows.map(x => x.done), [1, 1], "카메라 세트가 진행에 잡힘");
  /* 1 · 3 · 15 · 17kg 과 소수 무게가 글 ↔ 기록 사이에서 그대로 */
  const es = [17, 15, 3, 1, 2.5].map((kg, i) => ({ ex: "풀업", kg, rep: 5 + i, at: "" }));
  const back = WOLOG.entries({ sets: WOLOG.text(es), log: WOLOG.log(es) });
  eq(back.map(e => e.kg), [17, 15, 3, 1, 2.5], "무게가 바뀜");
});

t("5 원본에 이어 붙인 자리 — 1kg 단추 · 구간 더하기 ±2 · 서버 읽기 전 막음 · 시작은 세트를 안 만듦 · 다 썼어요는 계획을 안 지움", () => {
  const h = src("brainy-home.html"), w = src("home-woplan.js");
  ok(!/data-act="(wokg|woekg)" data-v="-?2"/.test(h) && !/pre \+ 'kg" data-s="' \+ s \+ '" data-v="-?2"/.test(h), "중량 2kg 단추가 남음");
  ok(/data-act="wokg" data-v="-1"/.test(h) && /data-act="wokg" data-v="1"/.test(h) && /data-act="woekg" data-v="-1"/.test(h) && /data-act="woekg" data-v="1"/.test(h), "중량 1kg 단추");
  ok(/pre \+ 'add" data-v="2"/.test(h) && /pre \+ 'add" data-v="-2"/.test(h), "구간 더하기 ±2kg 가 사라짐");
  ok(/\/\*@include workout-plan\.js\*\//.test(h) && /\/\*@include home-woplan\.js\*\//.test(h), "include");
  ok(/return wcCard\(d, w\) \+ wplCard\(d, w\) \+ '<div class="wo-tabs"/.test(h), "운동 칸 맨 위 — 바로 세기 · 오늘 계획 순 (2026-12-27)");
  ok(/function woMarksSave\(mut\) \{\s*if \(!S\.db \|\| S\.readOnly \|\| !S\.woMarksLive\) return;/.test(h), "marks/workout 서버 읽기 전 막음");
  ok(/db\.doc\("marks\/woplans"\)\.onSnapshot\(wplSnap/.test(h), "루틴 목록 구독");
  ok(/function wplListOk\(\) \{ return !!S\.db && !S\.readOnly && S\.wplReady && !S\.wplBusy; \}/.test(w) && /if \(!wplListOk\(\)\) return false;/.test(w), "루틴 목록 서버 읽기 전 막음");
  ok(/function wplPut\(p, dk\) \{ saveDay\(/.test(w), "오늘 계획은 saveDay(날짜 문서 읽은 뒤에만)로");
  const start = w.slice(w.indexOf('act === "wplstart"'), w.indexOf('act === "wplclear"'));
  ok(start && !/notes\.workout\s*=|items\.workout|woPut|woset/.test(start), "시작이 세트 · 완료를 만듦");
  ok(!/notes\.workout\s*=|items\.workout\s*=|woPut\(/.test(w), "계획 칸이 운동 기록을 씀");
  ok(/b\.notes\.workout = wo; b\.items\.workout/.test(h) && !/b\.woPlan/.test(h), "다 썼어요(saveDetail)는 notes.workout 만 — 계획(woPlan)은 밖");
});

console.log(`\n${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
