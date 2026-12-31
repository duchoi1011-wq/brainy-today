#!/usr/bin/env node
/* 🔁 오늘 루틴(src/home-routine.js RTN) 회귀 — 꾸민 자료만(실제 기록 · 볼트 없음), 브라우저 · 바깥 연결 없음.
   1 서버 문서 읽기(norm) — 틀린 줄 · 같은 id · 요일 정리 · 쉬는 날짜
   2 요일 반복(isDue · dueList · daysLabel) — 매일 · 평일 · 주말 · 고른 요일 · 쉬는 루틴 빠짐
   3 더하기 — 빈 이름 · 같은 이름(띄어쓰기 · 대소문자) · 기본 기록 칸 이름 · 쉬는 루틴 이름 · 원래 목록 그대로 · 수 제한 없음(55개 · 다시 켜기)
   4 쉬기 · 다시 켜기 · 요일 바꾸기 — 없는 id
   5 그날 체크 칸(toggle) · 진행 수(progress) · 자정 넘김(sameDay)
   7 기록 루틴 기본 다섯(경건생활 · QnA · 운동 · 지출 · 스킨케어) — 처음만 · 지우면 다시 안 생김 · 같은 기록 칸 하나
   8 시간 · 프로젝트 · 고치기 · 지우기 · 되살리기 · 시간 순 · 기록 루틴 진행 수
   6 원본에 이어 붙인 자리(정적 확인) — 첫 카드 #today-checks · 건너뛰기 · #today/routine · 일반 진입 점프 막음 · 서버 읽은 뒤 쓰기 · 실패 되돌림
   돌리기: node tests/home/routine.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const RTN = require(path.join(ROOT, "src", "home-routine.js"));
const src = (f) => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const NOW = new Date(2026, 11, 19, 9, 0, 0);   /* 토요일 */
const BASE = ["예배", "QnA", "저널 · 기도일기", "운동", "식단", "피부", "지출"];   /* 가상 기본 기록 칸 이름 */

t("1 norm — 틀린 줄 버림 · 같은 id 처음 것 · 요일 정리 · 일곱 요일 = 매일 · 쉬는 날짜", () => {
  const L = RTN.norm({ recSeeded: true, list: [
    { id: "a", title: "  물   마시기 ", days: [3, 1, 1, 9, -1, 2.5, "5"] },
    { id: "a", title: "같은 id 둘째" },
    { id: "", title: "id 없음" },
    { id: "b", title: "   " },
    null, "글",
    { id: "c", title: "산책", days: [0, 1, 2, 3, 4, 5, 6], paused: "2026-12-10" },
    { id: "d", title: "스트레칭", paused: true }
  ] });
  eq(L.map((r) => r.id), ["a", "c", "d"], "남은 줄");
  eq(L[0].title, "물 마시기", "이름 띄어쓰기 정리");
  eq(L[0].days, [1, 3, 5], "요일 정리(중복 · 범위 밖 · 소수 버림, 숫자 글자는 받음)");
  eq(L[1].days, [], "일곱 요일 = 매일(빈 배열)");
  eq(L[1].paused, "2026-12-10", "쉬는 날짜");
  eq(L[2].paused, false, "날짜 아닌 쉬기 값은 켜진 것으로");
  eq(RTN.norm({ recSeeded: true }), [], "문서는 있는데 목록 없음");
  eq(RTN.norm({ recSeeded: true, list: "x" }), [], "목록 모양 틀림");
});

t("2 요일 반복 — 매일 · 평일 · 주말 · 고른 요일 · 쉬는 루틴 빠짐 · 이름표", () => {
  const L = RTN.norm({ recSeeded: true, list: [
    { id: "d", title: "매일", days: [] }, { id: "w", title: "평일", days: [1, 2, 3, 4, 5] },
    { id: "e", title: "주말", days: [0, 6] }, { id: "m", title: "월수금", days: [5, 1, 3] },
    { id: "p", title: "쉬는 것", days: [], paused: "2026-12-18" }
  ] });
  eq(RTN.dowOf("2026-12-19"), 6, "12/19 토요일");
  eq(RTN.dueList(L, "2026-12-19").map((r) => r.id), ["d", "e"], "토요일");
  eq(RTN.dueList(L, "2026-12-21").map((r) => r.id), ["d", "w", "m"], "월요일");
  eq(RTN.dueList(L, "2026-12-22").map((r) => r.id), ["d", "w"], "화요일");
  ok(!RTN.isDue(L[4], "2026-12-19"), "쉬는 루틴이 오늘에 나옴");
  eq([[], [1, 2, 3, 4, 5], [0, 6], [5, 1, 3], [0, 1]].map(RTN.daysLabel), ["매일", "평일", "주말", "월·수·금", "월·일"], "이름표(월요일부터)");
});

t("3 더하기 — 빈 이름 · 같은 이름 · 기본 기록 이름 · 쉬는 루틴 이름 · 원래 목록 그대로", () => {
  const L0 = RTN.norm({ recSeeded: true, list: [{ id: "a", title: "물 마시기" }, { id: "p", title: "Morning Walk", paused: "2026-12-01" }] }), snap = JSON.stringify(L0);
  ok(RTN.add(L0, "   ", [], NOW, BASE).err, "빈 이름이 들어감");
  ok(/이미 있어요/.test(RTN.add(L0, "물마시기", [], NOW, BASE).err), "띄어쓰기만 다른 같은 이름");
  ok(/쉬는 중/.test(RTN.add(L0, "morning  walk", [], NOW, BASE).err), "쉬는 루틴과 같은 이름(대소문자) — 다시 켜기 안내");
  ok(/기본 기록/.test(RTN.add(L0, " 예배 ", [], NOW, BASE).err), "기본 기록 칸과 같은 이름");
  ok(/기본 기록/.test(RTN.add(L0, "qna", [], NOW, BASE).err), "기본 기록 칸 이름 대소문자");
  ok(/기본 기록/.test(RTN.add(L0, "저널·기도일기", [], NOW, BASE).err), "기본 기록 칸 이름 띄어쓰기");
  const r = RTN.add(L0, "10분 산책", [1, 3, 5], NOW, BASE);
  ok(!r.err && r.list.length === 3 && r.item.title === "10분 산책", "더하기 실패: " + JSON.stringify(r));
  eq(r.item.days, [1, 3, 5], "요일");
  eq(r.item.paused, false, "새 루틴은 켜짐");
  ok(r.item.id && r.item.id !== "a" && r.item.createdAt === NOW.toISOString(), "id · 만든 시각");
  ok(JSON.stringify(L0) === snap, "원래 목록이 바뀜");
  eq(RTN.add(L0, "가".repeat(80), [], NOW, BASE).item.title.length, 60, "이름 60자까지");
});

t("3b 수 제한 없음 — 50개 넘게 더하기 · 쉬었다 다시 켜기 그대로", () => {
  let L = [];
  for (let i = 0; i < 55; i++) { const r = RTN.add(L, "가상 루틴 " + i, i % 2 ? [1, 3] : [], NOW, BASE); ok(!r.err, i + "번째에서 막힘: " + r.err); L = r.list; }
  eq(L.length, 55, "55개");
  eq(new Set(L.map((r) => r.id)).size, 55, "id 겹침(같은 시각에 여러 개)");
  const dup = RTN.add([{ id: "x", title: "가", days: [], paused: false, createdAt: "" }], "나", [], NOW, BASE).list;
  ok(dup[0].id !== dup[1].id, "id 겹침");
  const p = RTN.pause(L, L[3].id, "2026-12-19").list, r = RTN.resume(p, L[3].id);
  ok(!r.err && r.list[3].paused === false && r.list.length === 55, "많을 때 다시 켜기 막힘");
  eq(RTN.dueList(r.list, "2026-12-21").length, 55, "월요일엔 매일 · 월수 모두");
  eq(RTN.norm(RTN.toDoc(r.list, NOW)).length, 55, "저장 → 다시 읽기 그대로");
});

t("4 쉬기 · 다시 켜기 · 요일 바꾸기 — 없는 id · 원래 목록 그대로", () => {
  const L = RTN.norm({ recSeeded: true, list: [{ id: "a", title: "물 마시기", days: [] }] }), snap = JSON.stringify(L);
  const p = RTN.pause(L, "a", "2026-12-19");
  eq(p.list[0].paused, "2026-12-19", "쉬기");
  ok(!RTN.isDue(p.list[0], "2026-12-19"), "쉬는데 오늘에 나옴");
  const r = RTN.resume(p.list, "a");
  eq(r.list[0].paused, false, "다시 켜기");
  ok(RTN.isDue(r.list[0], "2026-12-19"), "다시 켰는데 안 나옴");
  eq(RTN.update(L, "a", { days: [2, 4] }, BASE).list[0].days, [2, 4], "요일 바꾸기");
  eq(RTN.update(L, "a", { days: [0, 1, 2, 3, 4, 5, 6] }, BASE).list[0].days, [], "일곱 요일 = 매일");
  ok(RTN.pause(L, "없음", "2026-12-19").err && RTN.resume(L, "없음").err && RTN.update(L, "없음", { days: [] }, BASE).err, "없는 id 가 통과");
  ok(JSON.stringify(L) === snap, "원래 목록이 바뀜");
});

t("5 그날 체크 · 진행 수 · 자정 넘김", () => {
  const m0 = { a: "2026-12-19T00:10:00.000Z" };
  const m1 = RTN.toggle(m0, "b", "2026-12-19T01:00:00.000Z");
  eq(Object.keys(m1).sort(), ["a", "b"], "켜기");
  eq(Object.keys(m0), ["a"], "원래 칸이 바뀜");
  eq(Object.keys(RTN.toggle(m1, "a", "x")), ["b"], "끄기");
  eq(RTN.toggle(undefined, "a", "t"), { a: "t" }, "칸 없음");
  const L = RTN.norm({ recSeeded: true, list: [{ id: "a", title: "가" }, { id: "b", title: "나", days: [1] }, { id: "c", title: "다", paused: "2026-12-01" }] });
  eq(RTN.progress(L, "2026-12-19", { a: "t", c: "t", b: "t" }), { total: 1, done: 1 }, "토요일 — 오늘 아닌 · 쉬는 루틴 체크는 안 셈");
  eq(RTN.progress(L, "2026-12-21", {}), { total: 2, done: 0 }, "월요일");
  ok(RTN.sameDay("2026-12-19", new Date(2026, 11, 19, 23, 59, 59)), "같은 날 23:59");
  ok(!RTN.sameDay("2026-12-19", new Date(2026, 11, 20, 0, 0, 1)), "자정 넘긴 화면이 어제로 체크 가능");
  const doc = RTN.toDoc(L, NOW);
  eq(RTN.norm(doc), L, "저장 모양 → 다시 읽기 그대로");
  ok(doc.updatedAt === NOW.toISOString() && doc.list !== L, "updatedAt · 깊은 복사");
});

t("7 기록 루틴 기본 다섯 — 처음만 · 지우면 다시 안 생김 · 같은 기록 칸 하나 · 이미 있는 내 루틴 뒤", () => {
  const L0 = RTN.norm(null);
  eq(L0.map((r) => r.rec), ["worship", "qna", "workout", "spend", "skin"], "처음 기본 다섯");
  eq(L0.map((r) => r.title), ["경건생활", "QnA", "운동", "지출", "스킨케어"], "이름");
  ok(L0.every((r) => !r.days.length && !r.paused && r.time === "" && r.proj === ""), "매일 · 켜짐 · 시간 · 프로젝트 없음");
  const L1 = RTN.norm({ list: [{ id: "a", title: "물 마시기" }, { id: "x", title: "아침 경건", rec: "worship", time: "6:30" }] });
  eq(L1.map((r) => r.id), ["rec-qna", "rec-workout", "rec-spend", "rec-skin", "a", "x"], "옛 목록 + 빠진 기본만 앞에(같은 기록 칸은 안 겹침)");
  eq(L1[5].time, "06:30", "시간 정리");
  const doc = RTN.toDoc(RTN.remove(L0, "rec-skin").list, NOW);
  ok(doc.recSeeded === true, "저장하면 recSeeded");
  eq(RTN.norm(doc).map((r) => r.rec), ["worship", "qna", "workout", "spend"], "지운 기본 루틴이 다시 생김");
  eq(RTN.norm({ recSeeded: true, list: [{ id: "1", title: "가", rec: "qna" }, { id: "2", title: "나", rec: "qna" }, { id: "3", title: "다", rec: "Bad Key" }] }).map((r) => r.id + r.rec), ["1qna", "3"], "같은 기록 칸 두 번 · 틀린 키");
  ok(/이미 루틴에 있어요/.test(RTN.add(L0, "QnA 다시", [], NOW, BASE, { rec: "qna" }).err), "같은 기록 칸 루틴 둘");
  const j = RTN.add(L0, "저널 · 기도일기", [1], NOW, BASE, { rec: "journal", time: "21:00" });
  ok(!j.err && j.item.rec === "journal" && j.item.time === "21:00", "기록 칸 이름이어도 기록 루틴으로는 더해짐: " + j.err);
});

t("8 시간 · 프로젝트 · 고치기 · 지우기 · 되살리기 · 시간 순 · 진행 수", () => {
  const L0 = RTN.norm({ recSeeded: true, list: [{ id: "w", title: "경건생활", rec: "worship" }, { id: "a", title: "물 마시기" }, { id: "b", title: "산책", time: "18:00", proj: "가상 프로젝트" }] }), snap = JSON.stringify(L0);
  eq(["7:05", "07:05", "24:00", "12:60", "아침", "", null].map(RTN.cleanTime), ["07:05", "07:05", "", "", "", "", ""], "시간 정리");
  const r = RTN.add(L0, "스트레칭", [], NOW, BASE, { time: "06:00", proj: "  가상   프로젝트 " });
  eq([r.item.time, r.item.proj, r.item.rec], ["06:00", "가상 프로젝트", ""], "새 루틴 시간 · 프로젝트");
  eq(RTN.dueList(r.list, "2026-12-19").map((x) => x.id), [r.item.id, "b", "w", "a"], "시간 정한 것 먼저(시간 순) · 나머지는 목록 순");
  const u = RTN.update(L0, "a", { title: "물 2L", days: [1, 2], time: "10:00", proj: "가상" }, BASE);
  eq([u.item.title, u.item.days, u.item.time, u.item.proj], ["물 2L", [1, 2], "10:00", "가상"], "고치기 한 번에");
  eq(RTN.update(L0, "a", { time: "" }, BASE).item.time, "", "시간 빼기");
  eq(RTN.update(L0, "b", { days: [0] }, BASE).item.proj, "가상 프로젝트", "안 준 칸은 그대로");
  ok(/이미 있어요/.test(RTN.update(L0, "a", { title: "산 책" }, BASE).err), "다른 루틴 이름으로 바꿈");
  ok(/기본 기록/.test(RTN.update(L0, "a", { title: "식단" }, BASE).err), "기본 기록 칸 이름으로 바꿈");
  ok(!RTN.update(L0, "w", { title: "경건 생활" }, BASE).err, "자기 이름 띄어쓰기만 바꾸기");
  ok(RTN.update(L0, "a", { title: "  " }, BASE).err && RTN.update(L0, "없음", {}, BASE).err, "빈 이름 · 없는 id");
  const d = RTN.remove(L0, "a");
  eq([d.index, d.item.id, d.list.map((x) => x.id)], [1, "a", ["w", "b"]], "지우기");
  ok(RTN.remove(L0, "없음").err, "없는 id 지우기");
  eq(RTN.restore(d.list, d.item, d.index).list.map((x) => x.id), ["w", "a", "b"], "제자리로 되살리기");
  ok(RTN.restore(L0, d.item, 1).err, "이미 있는데 되살리기");
  ok(JSON.stringify(L0) === snap, "원래 목록이 바뀜");
  eq(RTN.progress(L0, "2026-12-19", { a: "t", w: "t" }, { worship: true }), { total: 3, done: 2 }, "기록 루틴은 items 로 셈(routine 칸의 같은 id 는 안 셈)");
  eq(RTN.progress(L0, "2026-12-19", {}, {}), { total: 3, done: 0 }, "아무것도 안 함");
  eq(RTN.norm(RTN.toDoc(u.list, NOW)), u.list, "저장 → 다시 읽기 그대로(시간 · 프로젝트 · 기록 칸)");
});

t("6 원본에 이어 붙인 자리 (정적 확인)", () => {
  const home = src("brainy-home.html"), today = src("home-today.js"), day = src("home-day.js"), css = src("home-routine.css");
  ok(/\/\*@include home-routine\.js\*\//.test(home) && /\/\*@include home-routine\.css\*\//.test(home), "include 없음");
  ok(home.indexOf("/*@include home-routine.js*/") < home.indexOf("/*@include home-today.js*/"), "RTN 이 오늘 탭보다 늦게 읽힘");
  /* 2026-12-27 홈 6칸 — 루틴은 🔁 루틴·기록 구역(#today/routine) 하나에만, 기본(#today)은 🏠 한눈에(2026-12-28) · 오늘 할 일은 #today/run */
  ok(/if \(sc\.sec === "rec"\)/.test(today) && /data-pane="routine"[^\n]*routineSection\(m\)/.test(today) && /else h \+= opsStrip\(\) \+ daySection\("run"\)/.test(today) && /function tdPane\(\) \{ return TD_PANE_OF\[location\.hash\] \|\| "first"; \}/.test(today), "오늘 루틴이 🔁 루틴·기록 칸 · 기본 업무진행 칸이 아님");
  ok(/^  (?:\/\*[^\n]*\*\/\n  )?function \w+\(/.test(today) && /\n  function viewToday\(\) \{/.test(today) && /오늘 탭은 보기, 기록 탭은 쓰기 ---------- \*\/$/.test(today) && /\n\/\*@include home-today\.js\*\/\n/.test(home), "home-today.js 가 함수 묶음(맨 위 함수 · viewToday 같은 층)으로 시작 · 주석 끝까지 · include 줄 단독 — 2026-12-30 맨 앞 dayTopMic 반영");
  ok(/#today-checks\.rt h2 \{ font-size: 18px;[^}]*color: var\(--ink\)/.test(css) && !/\.rt-skip/.test(css + today), "루틴 제목 18px 본문색 · 옛 건너뛰기 링크 없음(탭으로 바꿈)");
  ok(/체크하면 바로 저장돼요 · 줄 위 ⏰ 글자로 시간 · 요일을 고쳐요/.test(today) && !/RTN\.MAX|activeN/.test(today + src("home-routine.js")), "안내 문구 · 수 제한 흔적");
  ok(/id="today-checks"/.test(today) && !/<h2>오늘 체크<\/h2>/.test(today), "첫 카드 id · 이름");
  ok(/checkRows\(list, day, w, true\)/.test(today), "기본 기록 칸(checkRows) 그대로가 아님");
  ok(/function rtSkip\(ev\) \{ return tdPaneGo\("day", ev\); \}/.test(today), "옛 rtskip 이 ✍ 기록 탭으로 안 바뀜");
  ok(/"#today\/routine": "routine"/.test(today) && /tdHashJump\(\);/.test(home) && !/rtHashJump/.test(home + today), "#today/routine 주소 → 루틴 탭");
  ok(/S\.dayRev\.shut \|\| location\.hash !== "#today\/day"\) return;/.test(day), "dayRevJump 가 일반 진입에서도 기록 칸을 맞춤");
  const tj = today.slice(today.indexOf("function tdHashJump()"), today.indexOf("function tdHashJump()") + 600), tf = today.slice(today.indexOf("function tdPaneFocus()"), today.indexOf("function tdPaneFocus()") + 400);
  ok(tj && /if \(hs === "#today\/day"\) tdPaneFocus\(\);/.test(tj) && /if \(S\.dayRev && !S\.dayRev\.shut\) return;/.test(tf), "#today/day 로 들어와도 입력 초점 · 열린 말 검토면 초점 안 줌");
  ok(/if \(!S\.db \|\| S\.readOnly \|\| !S\.checksLive\) return;/.test(home) && /w = !!\(S\.db && !S\.readOnly && S\.checksLive\) && live/.test(today), "기록 문서를 읽기 전에 기본 체크가 써짐(덮어쓰기)");
  ok(/db\.doc\("marks\/routines"\)\.onSnapshot/.test(home) && /if \(live\) \{ S\.rtReady = true;/.test(home), "marks/routines 읽기 · 서버 읽은 뒤 rtReady");
  ok(/S\.db\.doc\("marks\/routines"\)\.set\(RTN\.toDoc\(next\)\)/.test(today) && /S\.rt = prev;/.test(today), "목록 저장 · 실패 되돌림");
  ok(/!S\.rtReady \|\| !S\.checksLive/.test(today), "그날 체크가 서버 읽기 전에 써짐");
  ok(/saveDay\(function \(b\) \{ b\.routine = RTN\.toggle\(b\.routine, id, at\); \}, false, TODAY\)/.test(today), "그날 체크는 checks/<오늘>.routine 칸만");
  ok(/if \(had\) c\.routine\[id\] = had; else delete c\.routine\[id\];/.test(today), "그날 체크 실패 되돌림");
  ok(/if \(!rtLive\(\)\)/.test(today) && /if \(!S\.checksLive \|\| \(!EDIT_DAY && !rtLive\(\)\)\) \{ render\(\); return; \}/.test(home), "자정 넘긴 화면 체크 막음(내 루틴 · 기본 기록)");
  ok(/a\.getAttribute\("data-rt"\)/.test(home), "새 루틴 입력 중 다시 그리기(한글 조합 깨짐) 막음 없음");
  ok(/@media \(pointer: coarse\)/.test(css) && /min-height: 48px/.test(css), "누를 곳 크기");
  const build = fs.readFileSync(path.join(ROOT, "build.py"), "utf8"), colls = (build.match(/app_js\("home", 'colls: \[([^\]]*)\]/) || [])[1] || "";
  ok(/"marks"/.test(colls) && /"checks"/.test(colls), "홈이 받는 컬렉션에 marks · checks 없음(새 권한 필요)");
});

t("9 상황(when) · 카운팅(goal/unit) · 운동 앱 연결(poseEx) · addCount/setCount/poseDelta/matchPose", () => {
  ok(RTN.WHEN_PRESETS.includes("식사 전") && RTN.WHEN_PRESETS.includes("식사 후"), "식사 전/후 프리셋");
  const r1 = RTN.add([], "스쿼트", [], NOW, BASE, { when: "  식사   후 ", goal: 30, unit: "회", poseEx: "스쿼트" });
  ok(!r1.err, "추가: " + r1.err);
  eq([r1.item.when, r1.item.goal, r1.item.unit, r1.item.poseEx], ["식사 후", 30, "회", "스쿼트"], "상황 · 목표 · 단위 · 운동 연결");
  eq(RTN.whenLabel(r1.item), "식사 후", "whenLabel 상황만");
  const u1 = RTN.update(r1.list, r1.item.id, { time: "12:30", when: "점심 식사 후" }, BASE);
  eq(RTN.whenLabel(u1.item), "12:30 · 점심 식사 후", "whenLabel 시간 + 상황");
  /* 카운팅 진행 · 목표 도달 자동 체크 · 목표 미달 해제 */
  let day = { items: {}, routine: {}, routineCount: {} };
  const s1 = RTN.addCount(day, u1.item, 15, NOW.toISOString());
  eq([s1.count, s1.done, !!s1.routine[u1.item.id]], [15, false, false], "15/30 미완료");
  day.routine = s1.routine; day.routineCount = s1.routineCount;
  eq(RTN.progress(u1.list, "2026-12-19", day.routine, day.items, day.routineCount), { total: 1, done: 0 }, "진행 0/1");
  const s2 = RTN.addCount(day, u1.item, 15, NOW.toISOString());
  eq([s2.count, s2.done, !!s2.routine[u1.item.id]], [30, true, true], "30/30 자동 완료");
  day.routine = s2.routine; day.routineCount = s2.routineCount;
  eq(RTN.progress(u1.list, "2026-12-19", day.routine, day.items, day.routineCount), { total: 1, done: 1 }, "진행 1/1");
  const s3 = RTN.addCount(day, u1.item, -1, NOW.toISOString());
  eq([s3.count, s3.done, !!s3.routine[u1.item.id]], [29, false, false], "29/30 완료 해제");
  /* 단위별 운동 앱 증분 + 매칭 */
  const r2 = RTN.add(u1.list, "턱걸이", [], NOW, BASE, { when: "식사 전", goal: 3, unit: "세트", poseEx: "턱걸이" });
  eq(RTN.poseDelta(u1.item, 12), 12, "회 단위는 반복 수 그대로");
  eq(RTN.poseDelta(r2.item, 12), 1, "세트 단위는 1세트");
  eq(RTN.matchPose(r2.list, "스쿼트").map((x) => x.title), ["스쿼트"], "운동 매칭");
  eq(RTN.matchPose(r2.list, "턱 걸 이").map((x) => x.title), ["턱걸이"], "띄어쓰기 무시 매칭");
  eq(RTN.norm(RTN.toDoc(r2.list, NOW)), r2.list, "저장 → 다시 읽기 그대로");
});

t("10 여러 시간대(times) · 여러 상황(whens) · 정확히 할 일(what) · 슬롯별 개별 체크(toggleSlot/toggleAllSlots)", () => {
  const r = RTN.add([], "영양제", [], NOW, BASE, {
    what: "  오메가3 1알\n비타민D 1알  ",
    times: ["21:00", "08:00", "8:00", "13:00"],
    whens: ["식사 후", "취침 전", "식사 후"]
  });
  ok(!r.err, "추가: " + r.err);
  eq(r.item.times, ["08:00", "13:00", "21:00"], "시간대 정렬 · 중복 제거");
  eq(r.item.time, "08:00", "가장 이른 시간 time 호환");
  eq(r.item.whens, ["식사 후", "취침 전"], "상황 순서 유지 · 중복 제거");
  eq(r.item.when, "식사 후 · 취침 전", "when 문자열 호환");
  eq(r.item.what, "오메가3 1알\n비타민D 1알", "what 줄바꿈 보존");
  eq(RTN.whenLabel(r.item), "08:00 · 13:00 · 21:00 · 식사 후 · 취침 전", "whenLabel");
  eq(RTN.slotsOf(r.item).map((s) => s.k), ["t:08:00", "t:13:00", "t:21:00", "w:식사 후", "w:취침 전"], "슬롯 목록 5개");
  /* 2개 슬롯 루틴 개별 체크 → 모두 체크 시 완료, 하나 풀면 미완료, 전체 토글 */
  const r2 = RTN.add([], "스트레칭", [], NOW, BASE, { times: ["09:00", "22:00"], what: "목·어깨 5분" }).item;
  let day = { items: {}, routine: {}, routineSlots: {} };
  const s1 = RTN.toggleSlot(day, r2, "t:09:00", NOW.toISOString());
  eq([s1.doneN, s1.total, s1.done, !!s1.routine[r2.id]], [1, 2, false, false], "1/2 미완료");
  day.routine = s1.routine; day.routineSlots = s1.routineSlots;
  eq(RTN.progress([r2], "2026-12-19", day.routine, day.items, null, day.routineSlots), { total: 1, done: 0 }, "진행 0/1");
  const s2 = RTN.toggleSlot(day, r2, "t:22:00", NOW.toISOString());
  eq([s2.doneN, s2.total, s2.done, !!s2.routine[r2.id]], [2, 2, true, true], "2/2 자동 완료");
  day.routine = s2.routine; day.routineSlots = s2.routineSlots;
  eq(RTN.progress([r2], "2026-12-19", day.routine, day.items, null, day.routineSlots), { total: 1, done: 1 }, "진행 1/1");
  const s3 = RTN.toggleAllSlots(day, r2, NOW.toISOString());
  eq([s3.doneN, s3.done, !!s3.routine[r2.id]], [0, false, false], "전체 해제");
  const s4 = RTN.toggleAllSlots({ routine: s3.routine, routineSlots: s3.routineSlots }, r2, NOW.toISOString());
  eq([s4.doneN, s4.done, !!s4.routine[r2.id]], [2, true, true], "전체 완료");
  /* 쉼표 구분 상황 문자열도 여러 개로 분리 */
  const u = RTN.update([r2], r2.id, { when: "아침 식사 후, 저녁 식사 후", times: ["07:30", "19:30"], what: "폼롤러 10분" }, BASE);
  eq(u.item.whens, ["아침 식사 후", "저녁 식사 후"], "쉼표 구분 whens");
  eq(u.item.what, "폼롤러 10분", "what 수정");
  eq(RTN.norm(RTN.toDoc(u.list, NOW)), u.list, "저장 → 다시 읽기 그대로");
});

t("소속별로 같은 이름을 따로 체크하고 소속 수정과 운동 앱 저장을 거쳐도 유지", () => {
  const orig = RTN.norm({recSeeded:true, list:[{id:"old",title:"점검",proj:"연결 유지"}]});
  eq(orig[0].scope, "personal", "옛 목록");
  const a = RTN.add(orig, "점검", [], NOW, BASE, {scope:"business", owner:"가", goal:3});
  const b = RTN.add(a.list, "점검", [], NOW, BASE, {scope:"channel", owner:"가"});
  const c = RTN.add(b.list, "점검", [], NOW, BASE, {scope:"channel", owner:"나"});
  const wc = src("home-wocount.js").match(/function wcHabits\(\) [^\n]+/)[0];
  const habits = new Function("RTN","S","TODAY",wc+";return wcHabits();");
  const counted = c.list.map(r => ({...r,goal:5}));
  eq(habits(RTN,{rtReady:true,rt:counted},RTN.ymd(NOW)).map(r=>r.id),["old"],"운동 바로 세기는 개인만");
  eq(c.list.length, 4, "네 소속");
  const m = RTN.toggle({}, b.item.id, "now");
  eq(RTN.progress(c.list, RTN.ymd(NOW), m), {total:4, done:1}, "한 곳만 체크");
  ok(RTN.add(c.list, "점 검", [], NOW, BASE, {scope:"channel", owner:" 나 "}).err, "같은 소속 중복");
  ok(RTN.update(c.list, b.item.id, {owner:"나"}).err, "수정 때 중복");
  ok(RTN.update(c.list, b.item.id, {owner:"  "}).err, "빈 이름");
  const d = RTN.update(c.list, b.item.id, {owner:"다"});
  ok(RTN.isDone(d.item, m), "이동 뒤 체크");
  const e = RTN.update(RTN.norm(RTN.toDoc(d.list)), "old", {title:"다른 이름", poseEx:"운동"});
  eq(e.item.proj,"연결 유지","프로젝트");
  eq(e.list.slice(1),d.list.slice(1),"다른 앱 저장");
  const f = RTN.update(e.list, "old", {scope:"business",owner:"가"});
  eq(f.item.poseEx,"","운동 자동 합산 차단");
  const g = RTN.add(f.list, "지출", [], NOW, BASE, {scope:"business", owner:"나"});
  eq(g.item.rec, "", "기록 칸과 독립");
  ok(RTN.update(g.list, g.item.id, {scope:"personal"}, BASE).err, "개인 기록 칸과 충돌");
});

console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
