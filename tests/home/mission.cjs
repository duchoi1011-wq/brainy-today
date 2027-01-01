#!/usr/bin/env node
/* 프로젝트 미션(src/home-mission.js MISSION) · 오늘에 담기 연결 회귀 — 꾸민 자료만(실제 볼트 · 기록 없음), 브라우저 · 바깥 연결 없음.
   1 「## 미션」 절만 읽음(앞뒤 절 · 다른 ## 절의 목록은 무시) · ### 미션 차례 · - [[T-…]] 차례 · 체크칸 · 별칭 · 머리 링크 · 같은 미션 안 중복 한 번
   2 group — 처음 나온 미션 하나에만(중복 없음) · 미지정 · 빠짐 없음 · 목록에 없는 열쇠는 missing
   3 tkey 를 그대로 씀(띄어쓰기 · T- 맞춤)
   4 조립한 홈에 미션 · 고르기 · 단건 담기 · 단독 주소가 들어 있고, 링크 안 단추 · 자동 저장 없음(정적 확인)
   돌리기: python3 build.py && node tests/home/mission.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const MISSION = require(path.join(ROOT, "src", "home-mission.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const tkey = s => String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim();

const BODY = [
  "# 가상 허브", "## 개요", "- [[T-개요에 적힌 일]]",
  "## 미션",
  "### 첫 결과 — 가상 산출물 만들기",
  "- [[T-가 일 하나]]",
  "- [ ] [[T-가 일 둘|보이는 이름]]",
  "- [x] [[T-가  일   셋#소제목]]",
  "- [[T-가 일 하나]]",
  "그냥 글 [[T-글 속 링크]]",
  "### 둘째 결과 ###",
  "* [[T-나 일 하나]]",
  "- [[T-가 일 둘]]",
  "- [[T-없는 일]]",
  "### ",
  "- [[T-이름 없는 미션 아래]]",
  "### 빈 미션",
  "## 로그",
  "### 로그 속 제목",
  "- [[T-로그에 적힌 일]]"
].join("\n");

t("0 보관한 미션 절(parseArch) — 「## 보관한 미션」만 · 제목 끝 「— 날짜 보관」 뺌 · 미션 절과 안 섞임", () => {
  const b = ["## 미션", "### 진짜 미션", "- [[T-가]]", "## 보관한 미션", "> 메모", "### 옛 미션 — 2026-12-20 보관", "- [[T-나]] — 보류", "- [[T-다 일]]", "### 이름만 남은 보관 — 보관", "## 미팅", "- [[T-라]]"].join("\n");
  eq(MISSION.parse(b, tkey), [{ name: "진짜 미션", keys: ["가"] }], "미션 절에 보관 미션 안 섞임");
  eq(MISSION.parseArch(b, tkey), [{ name: "옛 미션", keys: ["나", "다 일"] }, { name: "이름만 남은 보관", keys: [] }], "보관한 미션");
  eq(MISSION.parseArch("## 미션\n### 가\n- [[T-가]]", tkey), [], "보관 절이 없으면 빈 목록");
});
t("1 미션 절만 · 차례 · 체크칸 · 별칭 · 머리 링크 · 같은 미션 중복 한 번", () => {
  const m = MISSION.parse(BODY, tkey);
  eq(m.map(x => x.name), ["첫 결과 — 가상 산출물 만들기", "둘째 결과", "빈 미션"], "미션 이름 · 차례");
  eq(m[0].keys, ["가 일 하나", "가 일 둘", "가 일 셋"], "첫 미션 태스크");
  eq(m[1].keys, ["나 일 하나", "가 일 둘", "없는 일"], "둘째 미션 태스크");
  eq(m[2].keys, [], "빈 미션");
  ok(!JSON.stringify(m).includes("개요에 적힌") && !JSON.stringify(m).includes("로그에 적힌") && !JSON.stringify(m).includes("글 속 링크") && !JSON.stringify(m).includes("이름 없는"), "미션 절 밖 · 목록 아닌 줄을 읽음");
  eq(MISSION.parse("", tkey), [], "빈 본문");
  eq(MISSION.parse("## 개요\n### 가\n- [[T-x]]", tkey), [], "미션 절 없음");
  eq(MISSION.parse("## 미션 (결과형)\n### 가\n- [[T-x]]", tkey).map(x => x.keys), [["x"]], "「## 미션 (…)」 머리도 미션 절");
  eq(MISSION.parse("## 미션들\n### 가\n- [[T-x]]", tkey), [], "「미션들」은 다른 절");
  eq(MISSION.parse("## 미션\r\n### 가\r\n- [[T-x]]\r\n", tkey).map(x => x.keys), [["x"]], "CRLF");
});

t("2 group — 처음 미션 하나에만 · 미지정 · 빠짐 없음 · missing", () => {
  const m = MISSION.parse(BODY, tkey);
  const tasks = ["가 일 셋", "나 일 하나", "가 일 하나", "가 일 둘", "미션 밖 일", "또 다른 일"].map(k => ({ key: k }));
  const G = MISSION.group(m, tasks);
  eq(G.groups.map(g => g.tasks.map(x => x.key)), [["가 일 하나", "가 일 둘", "가 일 셋"], ["나 일 하나"], []], "미션별 태스크(두 번 적힌 가 일 둘은 첫 미션에만)");
  eq(G.none.map(x => x.key), ["미션 밖 일", "또 다른 일"], "미지정");
  eq(G.groups[1].missing, ["없는 일"], "목록에 없는 열쇠");
  const all = G.groups.flatMap(g => g.tasks).concat(G.none).map(x => x.key).sort();
  eq(all, tasks.map(x => x.key).sort(), "빠짐 · 중복 없음");
  const G2 = MISSION.group(m, tasks.slice(0, 1));   /* 거르기로 줄어든 목록 */
  eq(G2.groups.map(g => g.tasks.length), [1, 0, 0], "거른 목록 — 보이는 것만");
  eq(MISSION.group([], tasks).none.length, tasks.length, "미션 없으면 모두 미지정");
});

t("3 tkey 그대로 — 앞 T- · 띄어쓰기만 맞춤", () => {
  const m = MISSION.parse("## 미션\n### 가\n- [[T-  띄어  쓰기 ]]\n- [[T-T-두번]]", tkey);
  eq(m[0].keys, ["띄어 쓰기", "T-두번"], "열쇠");
  const d = MISSION.parse("## 미션\n### 가\n- [[T-기본 열쇠]]");
  eq(d[0].keys, ["기본 열쇠"], "기본 tkey");
});

t("4 조립한 홈 — 미션 · 고르기 · 단건 담기 · 단독 주소 (정적)", () => {
  const H = fs.readFileSync(path.join(ROOT, "_dev", "plain", "home", "index.html"), "utf8");
  ["var MISSION = (function", "function misSecs(", "function tkReveal(", "function dayPkHtml(", "function dayAddTask(", "function dayOneCard(", 'data-act="daypkopen"', 'data-act="daytk"', "#work/tasks/<"].forEach(s => ok(H.includes(s), "조립본에 없음: " + s));
  const map = fs.readFileSync(path.join(ROOT, "src", "home-map.js"), "utf8"), day = fs.readFileSync(path.join(ROOT, "src", "home-day.js"), "utf8");
  /* 단계별 보기(2026-12-20): 칸 머리는 접기 단추 — 오늘에 추가 · 내 앱 단추는 머리 밖 칸 속 맨 위(단추 안 단추 없음) */
  const pw = map.slice(map.indexOf("function olActs("), map.indexOf("function olAt("));
  ok(!map.includes("function projCard(") && !map.includes("function viewMap("), "옛 지도 카드가 남음");
  ok(/var body = olActs\(sc/.test(pw) && /var nb = olActs\(sc/.test(pw) && /var body = olActs\(sc, \{ label: lbl/.test(pw), "L3 · 프로젝트 · 미션 칸의 할 일 단추가 칸 속 맨 위가 아님");
  ok((pw.match(/var head = [^;]*;/g) || []).length >= 3 && (pw.match(/var head = [^;]*;/g) || []).every(x => !/<button|<a /.test(x)), "칸 머리(접기 단추) 안에 단추 · 링크가 들어감");
  /* 단독 주소는 그리기만 — 저장(dayWrite)은 단추(daytk)에서만 */
  const one = day.slice(day.indexOf("function dayOneCard("), day.indexOf("function dayOneJump("));
  ok(!/dayWrite|dayAddTask\(/.test(one), "단독 카드가 저장을 부름");
  const focus = map.slice(map.indexOf("function viewAllTasks("), map.indexOf("var list = tasksAll(), f = S.tkFilter"));
  ok(!/dayWrite|dayAddTask\(/.test(focus), "단독 주소 들어오기가 저장을 부름");
  /* 오늘에 담기 — 보류 · 끝 제외, 같은 태스크 한 번, 날짜 확인, 서버 읽기 전 저장 안 함(dayWrite) */
  const add = day.slice(day.indexOf("function dayAddTask("), day.indexOf("function dayOneCard("));
  ok(/st === "done" \|\| st === "hold"/.test(add) && /ymd\(new Date\(\)\) !== TODAY/.test(add) && /x\.task === k && !Ha\[x\.id\]/.test(add) && /dayWrite\(/.test(add), "단건 담기 막음 · 중복 · 날짜 확인");
  const go = day.slice(day.indexOf("function dayPkGo("), day.indexOf("function dayReadyOk("));
  ok(/K\.busy/.test(go) && /!dayPkIs\(sc, t\)/.test(go) && /ymd\(new Date\(\)\) !== TODAY/.test(go) && /x\.task === t\.key && !Ha\[x\.id\]/.test(go) && /fail:/.test(go), "여러 개 담기 — 두 번 누름 · 프로젝트 · 날짜 · 중복 · 실패");
  const ph = day.slice(day.indexOf("function dayPkHtml("), day.indexOf("function dayPkSection("));
  ok(/if \(!K\.busy\) Object\.keys\(K\.sel\)/.test(ph) && /K\.sel = sel0/.test(go), "저장 실패 때 고른 것이 사라짐(담는 중 미리 그린 값으로 지움 · 실패 복원 없음)");
  ok(!/adBlock/.test(day.slice(day.indexOf("function dayPkWhy("), day.indexOf("function dayPkBulk("))), "안 열린 광고 과를 고르기에서 막음(계획 담기는 허용)");
  ok(/adBlock/.test(day.slice(day.indexOf("function dayPkBulk("), day.indexOf("function dayPkMis("))), "일괄선택은 앞 과 먼저(adBlock)인 것을 자동 선택에서 제외");
  ok(/!\/\^tk\[gsm\]:\//.test(map) || /\/\^tk\[gsm\]:\//.test(map), "전체 접기 · 거르기가 미션 칸(tkm:)을 모름");
});

console.log(`\n${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
