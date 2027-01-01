#!/usr/bin/env node
/* 멈춘 프로젝트 판정(src/home-stall.js STALL) · 한눈에 나무 보기 연결 회귀 — 꾸민 자료만, 브라우저 · 바깥 연결 없음.
   1 진행 0 · 다음 대기 / 보류만 / 기한 지남 / 오래 끝낸 일 없음 / 태스크 없음 — 이유 글
   2 다 끝낸 · 잘 도는 프로젝트는 안 걸림 · 이유 많은 것 먼저
   3 조립한 홈에 #work/tree · 멈춘 프로젝트 칸이 들어 있음(정적 확인)
   돌리기: python3 build.py && node tests/home/stall.cjs */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const STALL = require(path.join(ROOT, "src", "home-stall.js"));
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
const TODAY = "2026-03-20";

const P = [
  { name: "잘 도는 일", tasks: [{ st: "doing" }, { st: "todo" }, { st: "done", doneAt: "2026-03-18" }] },
  { name: "다음만 대기", tasks: [{ st: "todo" }, { st: "todo" }, { st: "todo" }] },
  { name: "보류만", tasks: [{ st: "hold" }, { st: "hold" }, { st: "done", doneAt: "2026-03-19" }] },
  { name: "기한 지남", tasks: [{ st: "doing", due: "2026-03-10" }, { st: "todo", due: "2026-04-01" }, { st: "hold", due: "2026-01-01" }] },
  { name: "오래 조용", tasks: [{ st: "todo", due: "2026-03-01" }, { st: "done", doneAt: "2026-02-01" }, { st: "done", doneAt: "2026-01-05" }] },
  { name: "다 끝냄", tasks: [{ st: "done", doneAt: "2025-01-01" }] },
  { name: "빈 프로젝트", tasks: [] }
];
const R = STALL.judge(P, TODAY);
const by = Object.fromEntries(R.map(x => [x.name, x]));

t("1 진행 0 · 다음 n 대기", () => eq(by["다음만 대기"].reasons, ["진행 중인 일이 없어요 · 다음 3개 대기"], "다음만"));
t("1 보류만 남음", () => eq(by["보류만"].reasons, ["보류만 2개 남았어요"], "보류만"));
t("1 기한 지남 — 진행 · 다음만 셈(보류 · 미래 기한 제외)", () => eq(by["기한 지남"].reasons, ["기한 지난 일 1개"], "기한"));
t("1 오래 끝낸 일 없음 + 진행 0 + 기한", () => eq(by["오래 조용"].reasons, ["진행 중인 일이 없어요 · 다음 1개 대기", "기한 지난 일 1개", "14일 넘게 끝낸 일이 없어요 (마지막 02-01)"], "오래"));
t("1 태스크 없음", () => ok(/태스크가 아직 없어요/.test(by["빈 프로젝트"].line), by["빈 프로젝트"] && by["빈 프로젝트"].line));
t("2 잘 도는 · 다 끝낸 프로젝트는 안 걸림", () => ok(!by["잘 도는 일"] && !by["다 끝냄"], JSON.stringify(R.map(x => x.name))));
t("2 이유 많은 것 먼저, 같으면 받은 차례", () => eq(R.map(x => x.name), ["오래 조용", "다음만 대기", "보류만", "기한 지남", "빈 프로젝트"], "차례"));
t("2 days 바꾸기 · 오늘 없음도 안 깨짐", () => {
  ok(!STALL.judge([P[4]], TODAY, { days: 60 })[0].reasons.some(r => /끝낸 일이 없어요/.test(r)), "60일이면 안 걸려야");
  eq(STALL.judge(P, "").length, 4, "오늘 없으면 기한 · 오래 판정만 빠짐"); eq(STALL.judge(null, TODAY), [], "빈 입력");
});
t("3 조립한 홈에 멈춘 칸 · 옛 #work/tree 는 단계별 보기(멈춘 칸 펼침)", () => {
  const f = path.join(ROOT, "_dev", "plain", "home", "index.html");
  ok(fs.existsSync(f), "home/index.html 없음 — python3 build.py 먼저");
  const h = fs.readFileSync(f, "utf8");
  ok(h.includes("var STALL = (function") && h.includes('"#work/tree"') && h.includes("work-stall") && h.includes("function olView(") && h.includes("stallCard(!!r.tree)") && !h.includes("function viewTree"), "조립본에 STALL · #work/tree · work-stall · 단계별 보기가 없거나 옛 나무 보기가 남음");
});
console.log(`\n${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
