#!/usr/bin/env node
/* 🔢 바로 세기(src/wo-go.js WOGO · src/home-wocount.js) · 루틴 즐겨찾기(WOPLAN fav · rtFav) 회귀 — 꾸민 자료만(실제 기록 · 볼트 없음), 브라우저 · 바깥 연결 없음.
   1 세션 — 빈 세션 · 줄 만들기 범위 · 시작 · 다음 줄 · 세트 완료(같은 번호표 두 번이면 한 번) · 방금 세트 취소
   2 applySet — 기록 한 세트 · items.workout · 번호표 psGo · 같은 번호표 다시 = dup(아무것도 안 바뀜) · 습관 루틴 카운트(psRt)
   3 drop — 번호표로 그 세트만(같은 중량 · 횟수 다른 세트 그대로) · 습관 카운트 · 번호표 같이 내림 · 못 찾으면 false
   4 WOPLAN 즐겨찾기 — fav 읽고 쓰기 · favFirst · keep(rtFav) 가 저장 때 안 빠짐 · 예전 문서(fav 없음) 그대로
   5 원본에 이어 붙인 자리(정적) — 두 앱이 같은 WOGO · 홈 운동 칸 맨 위 · 「🔢 크게 세기」 길 · 즐겨찾기 저장이 원본을 안 덮음
   6 세트 수 바꾸기(2026-12-27 12:38 동욱 「세트 숫자도 수정 진행되게해」) — setSets: 시작 전 · 세는 중(숫자 · 저장 대기 그대로) · 끝낸 세트보다 적게 안 됨 · 1~20 · 쉬는 중 다음 다시 고름 · left 남은 세트
   7 부위별 고르기 · ★ · 이름 붙인 루틴(2026-12-27 13:13) — pick · parts · ffavSet · saveNew · overwrite · setFav · ofSession · sameAsSession
   8 한글 입력 · 0부터 세기(정적) — 찾기 · 이름 · 중량 칸은 쓰는 동안 다시 그리지 않음 · 목표 횟수 안 가져옴
   돌리기: node tests/home/wocount.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const src = (f) => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
const WOLOG = new Function(src("workout-log.js") + "\nreturn WOLOG;")();
global.WOLOG = WOLOG;
global.RTN = require(path.join(ROOT, "src", "home-routine.js"));
const WOGO = require(path.join(ROOT, "src", "wo-go.js"));
const WOPLAN = require(path.join(ROOT, "src", "workout-plan.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const ISO = "2026-12-27T09:00:00.000Z", DAY = "2026-12-27";

t("1 세션 — 빈 세션 · 줄 범위 · 시작 · 다음 줄 · 세트 완료 한 번만 · 방금 세트 취소", () => {
  eq(WOGO.norm(null, DAY).items, [], "빈 세션");
  eq(WOGO.norm({ v: 2, items: [1] }, DAY).items, [], "모르는 판은 버림");
  const a = WOGO.item("a", "스쿼트", { sets: 99, reps: -3, kg: 600 }), b = WOGO.item("b", "풀업", { ex: "풀업", form: "와이드", sets: 1, reps: 8 });
  eq([a.sets, a.reps, a.kg, a.ex, a.form], [20, 0, 500, "", ""], "세트 1~20 · 목표 0(자유) · 중량 500 까지");
  eq([b.ex, b.form], ["풀업", "와이드"], "운동 자세 연결");
  const g = WOGO.norm({ v: 1, items: [a, b] }, DAY);
  ok(WOGO.start(g, DAY, ISO) && g.run.cur === "a" && g.run.phase === "count", "시작은 첫 줄");
  ok(!WOGO.start(WOGO.blank(DAY), DAY, ISO), "빈 목록은 시작 안 함");
  const P = { sid: "g1", id: "a", key: "스쿼트", rep: 10, kg: 0, at: "09:00" };
  WOGO.markDone(g, P, DAY, 1000); WOGO.markDone(g, P, DAY, 1000);
  eq([WOGO.doneOf(g, "a").length, g.run.hist.length, g.run.phase], [1, 1, "rest"], "같은 번호표는 한 번");
  eq(g.run.restEnd, 1000 + g.rest * 1000, "쉬는 시간 끝");
  WOGO.unmark(g, g.run.hist[0]);
  eq([WOGO.doneOf(g, "a").length, g.run.hist.length, g.run.cur, g.run.count, g.run.phase], [0, 0, "a", 10, "count"], "취소하면 그 줄 · 센 수로 돌아감");
  g.run.done.a = new Array(20).fill(0).map((_, i) => ({ sid: "x" + i })); eq(WOGO.next(g, "a"), "b", "다 한 줄 다음");
  g.run.done.b = [{ sid: "y" }]; eq(WOGO.next(g, "b"), null, "다 하면 null");
});

t("2 applySet — 기록 · 번호표 · 같은 번호표 다시 = dup · 습관 카운트", () => {
  const rt = { id: "r1", title: "스쿼트 100개", goal: 30, unit: "회", poseEx: "스쿼트" };
  const b = {};
  const r1 = WOGO.applySet(b, { ex: "스쿼트", kg: 0, rep: 12, sid: "g1", at: "09:00" }, rt, ISO);
  eq([r1.dup, r1.rt.count, r1.rt.goal, r1.rt.done], [false, 12, 30, false], "첫 세트");
  eq(WOLOG.entries(b.notes.workout).map(x => [x.ex, x.rep, x.sid]), [["스쿼트", 12, "g1"]], "기록 한 세트(번호표)");
  ok(b.items.workout === true, "운동 칸 체크");
  eq([b.psGo.length, b.psRt.length, b.routineCount.r1], [1, 1, 12], "번호표 · 카운트 표");
  const snap = JSON.stringify(b);
  eq(WOGO.applySet(b, { ex: "스쿼트", kg: 0, rep: 12, sid: "g1", at: "09:00" }, rt, ISO), { dup: true }, "같은 번호표 다시");
  eq(JSON.stringify(b), snap, "dup 은 아무것도 안 바꿈");
  const r2 = WOGO.applySet(b, { ex: "스쿼트", kg: 0, rep: 20, sid: "g2", at: "09:03" }, rt, ISO);
  eq([r2.rt.count, r2.rt.done, !!b.routine.r1], [32, true, true], "목표 넘으면 루틴 체크도");
  const r3 = WOGO.applySet(b, { ex: "딥스", kg: 0, rep: 5, sid: "g3" }, null, ISO);
  eq([r3.rt, WOLOG.entries(b.notes.workout).length, b.psRt.length], [null, 3, 2], "습관 없는 세트");
  const rec = { id: "rec1", title: "기록", rec: true };
  eq(WOGO.applySet({}, { ex: "풀업", rep: 5, sid: "g9" }, rec, ISO).rt, null, "기록 루틴(rec)은 카운트 안 함");
});

t("3 drop — 번호표 세트만 · 카운트 · 번호표 같이 내림 · 못 찾으면 false", () => {
  const rt = { id: "r1", title: "스쿼트", goal: 30, unit: "회", poseEx: "스쿼트" }, b = {};
  WOGO.applySet(b, { ex: "스쿼트", kg: 0, rep: 10, sid: "s1", at: "09:00" }, rt, ISO);
  WOGO.applySet(b, { ex: "스쿼트", kg: 0, rep: 10, sid: "s2", at: "09:00" }, rt, ISO);
  const res = WOGO.drop(b, ISO, "스쿼트", { sid: "s1" }, [rt]);
  ok(res && res.x.sid === "s1", "번호표 s1 을 뺌");
  eq(WOLOG.entries(b.notes.workout).map(x => x.sid), ["s2"], "같은 값 다른 세트(s2)는 그대로");
  eq([b.routineCount.r1, b.psRt.map(q => q.sid), b.psGo.map(q => q.sid)], [10, ["s2"], ["s2"]], "카운트 · 표 같이 내림");
  ok(/스쿼트/.test(res.rtMsg), "카운트 알림 글");
  eq(WOGO.drop(b, ISO, "스쿼트", { sid: "없음" }, [rt]), false, "없는 번호표");
  eq(WOGO.drop(b, ISO, "스쿼트", { kg: 0, rep: 10 }, [rt]), false, "번호표 없는 want 는 안 뺌");
  ok(WOGO.drop(b, ISO, "스쿼트", null, [rt]), "want 없으면 그 이름 마지막 세트");
  eq([WOLOG.entries(b.notes.workout).length, b.psRt, b.psGo, b.routineCount.r1], [0, undefined, undefined, undefined], "다 빠지면 표도 지움");
  const after = WOGO.applySet(b, { ex: "스쿼트", kg: 0, rep: 10, sid: "s1", at: "09:10" }, rt, ISO);
  eq(after.dup, false, "취소한 번호표는 다시 쓸 수 있음(psGo 에서 빠짐)");
});

t("4 WOPLAN 즐겨찾기 — fav · favFirst · rtFav 보존 · 예전 문서", () => {
  const doc = { list: [{ id: "a", name: "상체", items: [{ ex: "풀업", sets: 3 }] }, { id: "b", name: "하체", items: [{ ex: "스쿼트", sets: 4 }], fav: true }, { id: "c", name: "팔", items: [{ ex: "컬", sets: 3 }], fav: "yes" }], rtFav: ["r1", "", 3, "r2"] };
  const L = WOPLAN.list(doc);
  eq(L.map(r => [r.id, !!r.fav]), [["a", false], ["b", true], ["c", false]], "fav 는 true 만");
  eq(WOPLAN.favFirst(L).map(r => r.id), ["b", "a", "c"], "★ 먼저");
  const kp = WOPLAN.keep(doc); eq(kp, { rtFav: ["r1", "r2"] }, "rtFav 읽기");
  const d2 = WOPLAN.toDoc(L, "2026-12-27T00:00:00Z", kp);
  eq([d2.rtFav, d2.list[1].fav, "fav" in d2.list[0]], [["r1", "r2"], true, false], "저장에 rtFav · fav 그대로");
  eq(WOPLAN.list(d2), L, "다시 읽어도 같음");
  eq(WOPLAN.keep(null), { rtFav: [] }, "문서 없음");
  const old = WOPLAN.toDoc(WOPLAN.list({ list: [{ id: "a", name: "x", items: [{ ex: "풀업" }] }] }), "t");
  ok(!("fav" in old.list[0]), "예전 문서에 fav 를 안 붙임");
  eq(WOPLAN.keep({ rtFav: new Array(80).fill("r") }).rtFav.length, 50, "최대 50");
});

t("5 원본에 이어 붙인 자리 — 두 앱 같은 WOGO · 홈 운동 칸 · 크게 세기 길 · 원본 안 덮음", () => {
  const h = src("brainy-home.html"), p = src("pose.html"), go = src("pose-go.js"), cam = src("pose-cam.js"), wc = src("home-wocount.js"), td = src("home-today.js"), wp = src("home-woplan.js");
  ok(/\/\*@include wo-go\.js\*\//.test(h) && /\/\*@include wo-go\.js\*\//.test(p), "두 앱 모두 wo-go.js");
  ok(/\/\*@include home-wocount\.js\*\//.test(h) && /\/\*@include home-wocount\.css\*\//.test(h), "홈에 바로 세기");
  ok(/WOGO\.applySet\(/.test(cam) && /WOGO\.applySet\(/.test(wc), "세트 기록은 둘 다 applySet 한 곳");
  ok(/function woDrop\(b, at, ex, want\)\{ return WOGO\.drop\(/.test(p) && /WOGO\.drop\(/.test(wc), "세트 빼기도 WOGO.drop 한 곳");
  ok(/GO_KEY = WOGO\.KEY/.test(go) && /lsGet\("ps\.go"\)|WOGO\.KEY/.test(wc), "세션 칸(ps.go) 같이 씀");
  ok(/addEventListener\("storage"/.test(go) && /addEventListener\("storage"/.test(wc), "다른 탭에서 센 것 따라옴");
  ok(/GO_KEEP = WOPLAN\.keep\(d\);[^\n]*WOPLAN\.toDoc\(nx, "", GO_KEEP\)/.test(go) && !/WOPLAN\.toDoc\(nx\)/.test(go), "운동 자세 앱 루틴 저장이 rtFav 를 안 지움");
  ok(/WOPLAN\.toDoc\(next, "", keep \|\| S\.wplKeep\)/.test(wp), "홈 루틴 저장이 rtFav 를 안 지움");
  ok(/data-act="wcgo"/.test(td), "오늘 루틴 카운팅 줄에 🔢 크게 세기");
  const iGo = h.indexOf('if (act === "wcgo")'), iRe = h.indexOf("if (/^wc[a-z0-9]+$/.test(act))"), iWr = h.indexOf('if (act === "writerow" || act === "gowrite")');
  ok(iGo > 0 && iRe > iGo && iWr > iRe, "wcgo 가 wc 길보다 먼저 · writerow 로 이어짐");
  ok(/WOPLAN\.saveNew\(S\.wplList, name,/.test(wc) && /nameTaken\(l, name, ""\)[^}]+\}[\s\S]{0,150}newId\(l\)/.test(src("workout-plan.js")), "새 즐겨찾기는 새 id · 같은 이름이면 거절(원본 보존)");
  ok(/function wcDone[\s\S]{0,4000}saveDay\(/.test(wc) && /"g" \+ uid\(\)/.test(wc), "세트 완료 = 오늘 날짜 문서 · 번호표");
});

t("6 세트 수 바꾸기 — 시작 전 · 세는 중 · 끝낸 세트 보존 · 쉬는 중 다음 · 남은 세트", () => {
  const g = WOGO.blank(DAY); g.items = [WOGO.item("a", "스쿼트", { sets: 2 }), WOGO.item("b", "사레레", { sets: 1 })];
  eq([WOGO.setSets(g, "a", 5), g.items[0].sets, WOGO.left(g)], [5, 5, 6], "시작 전 5 · 남은 6");
  eq([WOGO.setSets(g, "a", 0), WOGO.setSets(g, "a", "x"), WOGO.setSets(g, "a", 99), WOGO.setSets(g, "zz", 3)], [5, 5, 20, 0], "0 · 글자는 그대로 · 20 까지 · 없는 줄 0");
  WOGO.setSets(g, "a", 2);
  WOGO.start(g, DAY, ISO); g.run.count = 7; g.run.pend = { sid: "g1", id: "a", key: "스쿼트", rep: 7, kg: 0 };
  WOGO.setSets(g, "a", 3); eq([g.run.count, g.run.cur, !!g.run.pend, g.items[0].sets], [7, "a", true, 3], "세는 중 — 숫자 · 지금 줄 · 저장 대기 그대로");
  WOGO.markDone(g, { sid: "g1", id: "a", key: "스쿼트", rep: 7, kg: 0, cam: [], at: ISO }, DAY, 0);
  eq([g.run.phase, g.run.next, WOGO.left(g)], ["rest", "a", 3], "쉬는 중 다음 = 스쿼트 · 남은 3");
  eq(WOGO.setSets(g, "a", 0), 3, "0 은 무시"); eq(WOGO.setSets(g, "a", 1), 1, "끝낸 1 까지는 줄임");
  eq([g.run.next, WOGO.left(g), WOGO.doneOf(g, "a").length], ["b", 1, 1], "줄이면 다음은 사레레 · 끝낸 세트 그대로");
  WOGO.setSets(g, "b", 1); WOGO.move(g.run, "b"); g.run.count = 0;
  WOGO.markDone(g, { sid: "g2", id: "b", key: "사레레", rep: 9, kg: 0, cam: [], at: ISO }, DAY, 0);
  eq([g.run.next, WOGO.left(g)], [null, 0], "모두 끝 — 다음 없음");
  WOGO.setSets(g, "a", 2); eq([g.run.next, WOGO.left(g)], ["a", 1], "쉬는 중 늘리면 다시 스쿼트");
  g.run.phase = "end"; WOGO.setSets(g, "b", 2); eq([WOGO.left(g), WOGO.next(g, null)], [2, "a"], "끝낸 뒤 늘리면 남은 세트 · 이어 셀 줄");
  eq(g.run.hist.length, 2, "세트 기록 그대로");
});

t("7 부위별 고르기 · ★ · 이름 붙인 루틴(2026-12-27 13:13) — pick · parts · ffavSet · saveNew · overwrite · setFav · ofSession · sameAsSession", () => {
  const L = [{ n: "풀업", p: "등", s: "광배", f: ["와이드 그립", "친업"] }, { n: "런지", p: "하체", f: ["리버스 런지"] }, { n: "벤치", p: "가슴", f: [] }, { n: "", p: "등", f: ["x"] }];
  const F = ["풀업|친업", "📚|k1", "런지|리버스 런지", "이상한값", 3];
  eq(WOGO.favKeys(F), ["풀업|친업", "런지|리버스 런지"], "★ 열쇠 — 📚 · 모양 틀린 것 빼기");
  eq(WOGO.pick(L, F, { fav: true }).rows.map(r => r.ex + "|" + r.form), ["런지|리버스 런지", "풀업|친업"], "★ 만 — 나중에 누른 것 먼저");
  eq(WOGO.pick(L, F, {}).rows.map(r => r.ex + "|" + r.form + (r.fav ? "★" : "")), ["런지|리버스 런지★", "풀업|친업★", "벤치|", "풀업|와이드 그립"], "전체 — ★ 먼저(나중에 누른 것 먼저), 그다음 부위 차례(가슴 → 등)");
  eq(WOGO.pick(L, F, { part: "등" }).rows.map(r => r.form), ["친업", "와이드 그립"], "부위 거르기");
  eq(WOGO.pick(L, F, { q: "풀 업" }).rows.length, 2, "찾기 — 띄어쓰기 무시");
  eq(WOGO.pick(L, F, { q: "광배" }).rows.length, 2, "찾기 — 세부 부위");
  eq(WOGO.pick(L, F, { q: "리버스", fav: false, part: "등" }).rows.map(r => r.form), [], "찾기 + 부위는 같이 거름(화면은 찾을 땐 부위를 안 넘김)");
  const m = WOGO.pick(L, [], { max: 2 }); eq([m.rows.length, m.more, m.total], [2, 2, 4], "많으면 자르고 남은 수");
  eq(WOGO.parts(L, F, false), [["하체", 1], ["가슴", 1], ["등", 2]], "부위 칩 — PORDER 차례(하체 → 가슴 → 등) · 수");
  eq(WOGO.parts(L, F, true), [["하체", 1], ["등", 1]], "★ 만 볼 때 부위 칩");
  const F2 = WOGO.ffavSet(["📚|k1", "a|b"], "c|d", true); eq(F2, ["📚|k1", "a|b", "c|d"], "★ 켜기 — 맨 뒤(가장 최근)");
  eq(WOGO.ffavSet(F2, "a|b", false), ["📚|k1", "c|d"], "★ 끄기 — 📚 그대로"); eq(WOGO.ffavSet(F2, "a|b", true), ["📚|k1", "c|d", "a|b"], "다시 켜면 맨 뒤로");
  eq(WOGO.ffavSet(null, "a|b", true), ["a|b"], "빈 값");
  /* 이름 붙인 루틴 */
  const R0 = [{ id: "r1", name: "하체 A", items: [{ ex: "스쿼트", sets: 3, reps: 10, kg: 40 }], at: "", fav: true }];
  const its = WOPLAN.ofSession([{ key: "스쿼트", sets: 3, kg: 40, reps: 12 }, { key: "풀업 · 친업", sets: 2, kg: 0 }]);
  eq(its, [{ ex: "스쿼트", sets: 3, kg: 40 }, { ex: "풀업 · 친업", sets: 2, kg: 0 }], "세션 → 루틴 줄(목표 횟수 없음 · 맨몸이면 0kg)");
  ok(WOPLAN.sameAsSession(R0[0].items, [{ key: "스쿼트", sets: 3, kg: 40, reps: 0 }]), "원본의 목표 횟수는 비교에서 뺌");
  ok(!WOPLAN.sameAsSession(R0[0].items, [{ key: "스쿼트", sets: 3, kg: 42.5 }]), "중량이 바뀌면 다름");
  eq(["", " ", "하체a", "하체 A "].map(n => WOPLAN.saveNew(R0, n, its, true).err || "ok"), ["name", "name", "taken", "taken"], "이름 없음 · 같은 이름(대소문자 · 띄어쓰기 무시)");
  eq(WOPLAN.saveNew(R0, "새것", [], true).err, "empty", "빈 목록");
  const s1 = WOPLAN.saveNew(R0, " 하체  B ", its, true, ISO);
  ok(!s1.err && s1.list.length === 2 && s1.list[0] === R0[0] && s1.list[1].id === s1.id && s1.id !== "r1" && s1.list[1].fav === true && s1.list[1].at === ISO, "새 줄 · 원본 그대로 " + JSON.stringify(s1));
  eq(WOPLAN.list(WOPLAN.toDoc(s1.list, ISO))[1].items[1].kg, 0, "다시 불러와도 맨몸 그대로");
  eq(s1.list[1].name, "하체 B", "이름 다듬기");
  ok(!("fav" in WOPLAN.saveNew(R0, "C", its, false).list[1]), "★ 아님이면 fav 없음");
  const big = new Array(WOPLAN.MAX_LIST).fill(0).map((_, i) => ({ id: "x" + i, name: "n" + i, items: its }));
  eq(WOPLAN.saveNew(big, "하나 더", its, false).err, "full", "가득 참");
  const o = WOPLAN.overwrite(s1.list, "r1", its, ISO);
  eq([o[0].id, o[0].name, o[0].fav, o[0].items, o[1]], ["r1", "하체 A", true, its, s1.list[1]], "덮어쓰기 — 이름 · ★ · id 그대로, 다른 줄 그대로");
  eq([WOPLAN.overwrite(s1.list, "없음", its), WOPLAN.overwrite(s1.list, "r1", [])], [null, null], "없는 줄 · 빈 목록이면 null");
  const f1 = WOPLAN.setFav(s1.list, "r1", false); ok(!("fav" in f1[0]) && f1[0].items === R0[0].items && f1[1] === s1.list[1] && R0[0].fav === true, "★ 끄기 — 그 줄만 · 원본 배열 안 바뀜");
  eq(WOPLAN.setFav(f1, "r1", true)[0].fav, true, "★ 켜기");
  eq(WOPLAN.toDoc(s1.list, ISO).list[0].items[0], { ex: "스쿼트", sets: 3, reps: 10, kg: 40 }, "저장할 때 원본 루틴의 예전 목표 횟수는 그대로 둠(지우지 않음)");
});

t("8 한글 입력 · 0부터 세기(정적) — 찾기 · 이름 · 중량 칸은 쓰는 동안 다시 그리지 않음 · 두 앱 다 목표 횟수 안 가져옴", () => {
  const h = src("brainy-home.html"), p = src("pose.html"), go = src("pose-go.js"), wc = src("home-wocount.js");
  const qi = wc.slice(wc.indexOf("function wcQInput"), wc.indexOf("}", wc.indexOf("function wcQInput")) + 1);
  ok(qi && !/render\(\)/.test(qi) && /wcPaintPick\(\)/.test(qi), "홈 찾기 칸 입력 = 결과 칸만: " + qi);
  ok(/function imeHold\(\)/.test(h) && /if \(imeHold\(\)\) \{ S\.pendingRender = true; return; \}/.test(h) && /data-ime/.test(h), "홈 render() 가 쓰는 중(data-ime 칸)엔 미룸");
  ok((wc.match(/data-ime="1"/g) || []).length >= 4, "홈 찾기 · 이름 · 새 운동 · 중량 칸에 data-ime");
  ok(/if \(el\.id === "go-q"\) \{ GO_Q = el\.value; goPaintPick\(\); return; \}/.test(go), "운동 자세 찾기 칸 입력 = 결과 칸만");
  ok(/if \(route\(\)\.v === "go"\) goPaintPick\(\); safeRender\(\);/.test(p), "운동 목록 · ★ 가 바뀌면 결과 칸만 바로(나머지는 쓰는 중이 아닐 때)");
  ok(/ev\.isComposing/.test(go) && /ev\.isComposing/.test(wc), "조합 중 Enter 는 저장 안 함");
  ok(!/reps:/.test(go.slice(go.indexOf("function goSources"), go.indexOf("function goUse"))) && !/reps\s*:/.test(wc.slice(wc.indexOf("function wcSources"), wc.indexOf("function wcSources") + 3000).split("function wcUse")[0]), "불러오기에 목표 횟수 없음");
  ok(!/목표 \$\{it\.reps\}|it\.reps \? "목표/.test(go + wc), "세는 화면에 목표 횟수 없음");
  ok(/const PORDER = WOGO\.PORDER/.test(p), "부위 차례 한 곳(WOGO.PORDER)");
});

console.log("\n" + pass + "/" + (pass + fail) + " 통과");
process.exit(fail ? 1 : 0);
