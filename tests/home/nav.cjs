/* 홈 5칸 구역 지도 시험 (2026-12-29 업무 대화 + 업무진행 = 「업무」 한 칸) (2026-12-27 개편 — src/home-nav.js) · node tests/home/nav.cjs */
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const N = require(path.join(ROOT, "src", "home-nav.js"));
let pass = 0, fail = 0;
function eq(a, b, m) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error((m || "") + " " + x + " ≠ " + y); }
function ok(c, m) { if (!c) throw new Error(m); }
function t(name, fn) { try { fn(); pass++; console.log("✓", name); } catch (e) { fail++; console.error("✗", name, "—", e.message); } }

t("1 다섯 구역 · 순서(「업무」 맨 앞 — 대화 · 한눈에 · 맡긴 업무 · 오늘 할 일 · 제안 담기 · 말로 추가 · 제안·점검은 프로젝트 탭 안)", () => {
  eq(N.SECS.map(s => s.id), ["run", "rec", "work", "body", "wiki"]);
  eq(N.HOME.run, "#work/talk"); eq(N.byId("run").label, "업무");
  eq(N.byId("run").subs.map(x => x.id), ["talk", "first", "ops", "run", "pick", "add"]);
  ok(!N.byId("talk"), "따로 있던 업무 대화 칸이 남음");
  eq(N.byId("work").subs.map(x => x.id), ["proj", "morning", "daily", "weekly", "monthly", "confirm", "auto"]);
  ok(N.SECS.every(s => N.HOME[s.id] && /^#/.test(N.HOME[s.id])), "구역마다 첫 주소");
});
t("2 옛 주소 전부가 구역으로 간다(링크 보존)", () => {
  const M = {
    "#today": ["run", "first"], "#today/run": ["run", "run"], "#today/day": ["run", "add"], "#today/pick": ["run", "pick"],
    "#today/ops": ["run", "ops"], "#today/ops/item-1": ["run", "ops"], "#today/ops/learn/week": ["run", "ops"],
    "#today/routine": ["rec", "routine"], "#notes/cal": ["rec", "cal"], "#notes/cal/2026-12-01": ["rec", "cal"],
    "#today/morning": ["work", "morning"], "#today/daily": ["work", "daily"], "#today/weekly": ["work", "weekly"], "#today/monthly": ["work", "monthly"],
    "#today/confirm": ["work", "confirm"], "#confirm": ["work", "confirm"], "#today/alerts": ["work", "confirm"], "#today/confirm/launchd%3Ax": ["work", "confirm"],
    "#today/auto": ["work", "auto"], "#today/auto/hook%3Ay": ["work", "auto"],
    "#notes/led": ["work", "confirm"], "#notes/sug": ["work", ""], "#notes": ["work", ""],
    "#work": ["work", "proj"], "#work/pw": ["work", "proj"],
    "#work/talk": ["run", "talk"], "#work/talk/id/wk-0000abcd": ["run", "talk"], "#work/talk/skill/subtitle": ["run", "talk"], "#work/talk/%EA%B0%80/ads": ["run", "talk"], "#work/talking": ["work", "proj"], "#work/p/x": ["work", "proj"], "#body": ["body", ""], "#wiki": ["wiki", ""], "#wiki/flow": ["wiki", ""]
  };
  Object.keys(M).forEach(h => { const r = N.secOf(h); ok(r, "구역 없음: " + h); eq([r.sec, r.sub], M[h], h); });
});
t("3 구역 칸 주소 ↔ 구역 되돌림", () => {
  N.SECS.forEach(s => (s.subs || []).forEach(x => { const r = N.secOf(x.hash); eq([r.sec, r.sub], [s.id, x.id], x.hash); }));
});
t("3b 모르는 주소는 null(첫 그리기는 화면 상태로)", () => { eq(N.secOf(""), null); eq(N.secOf("#zzz"), null); eq(N.secOfState("today", "today", "routine", ""), { sec: "rec", sub: "routine" }); eq(N.secOfState("notes", "", "", "led"), { sec: "work", sub: "confirm" }); eq(N.secOfState("today", "auto", "run", ""), { sec: "work", sub: "auto" }); eq(N.secOfState("work", "", "", ""), { sec: "work", sub: "proj" }); });
t("4 아래 탭 → 마지막 칸 또는 첫 주소", () => {
  eq(N.homeOf("run", ""), "#work/talk", "업무 탭 첫 자리 = 대화"); eq(N.homeOf("run", "#today/ops"), "#today/ops"); eq(N.homeOf("run", "#today"), "#today");
  eq(N.homeOf("work", "#today/weekly"), "#today/weekly");
  eq(N.homeOf("work", ""), "#work");
  eq(N.homeOf("work", "#today/routine"), "#work", "다른 구역 주소는 무시");
  eq(N.homeOf("rec", "#notes/cal"), "#notes/cal");
  eq(N.homeOf("run", "#work"), "#work/talk", "다른 구역 주소는 무시"); eq(N.subHash("run", "talk"), "#work/talk");
});
t("5 정적 — 아래 탭 4개 · 주소 없이 열면 업무 대화 · 옛 탭 처리 없음 · include", () => {
  const home = fs.readFileSync(path.join(ROOT, "src", "brainy-home.html"), "utf8");
  const tabs = home.match(/class="tab"[^>]*data-sec="([a-z]+)"/g) || [];
  eq(tabs.map(x => /data-sec="([a-z]+)"/.exec(x)[1]), ["run", "rec", "body", "wiki"]);
  ok(!/tab-org/.test(home) && !/id="tab-work"/.test(home) && /id="hm-org" type="button" data-act="thorg"/.test(home) && !/thorg/.test(fs.readFileSync(path.join(ROOT, "src", "home-today.js"), "utf8")), "조직도는 하단 · 업무 윗줄이 아니라 화면 맨 위 줄");
  eq(N.VIEWS.map(v=>v.id),["go","proj","sug"]);
  for(const [url,view] of [["#work","proj"],["#work/talk","go"],["#today/ops","go"],["#today/pick","sug"],["#today/auto","sug"]]){
    const sc=N.secOf(url); eq(N.tabOf(sc.sec),"run"); eq(N.viewOf(sc),view);
  }
  ok(!/id="tab-talk"/.test(home), "옛 업무 대화 아래 탭이 남음");
  ok(/repeat\(4, minmax\(0, 1fr\)\)/.test(home), "아래 탭 줄 4칸");
  ok(/\/\*@include talk-guide\.js\*\//.test(home), "talk-guide include");
  ok(/if \(!location\.hash \|\| location\.hash === "#"\) \{ try \{ history\.replaceState\(null, "", location\.pathname \+ location\.search \+ "#work\/talk"\)/.test(home), "주소 없이 열면 #work/talk");
  ok(/\/\*@include talk-slack\.js\*\//.test(home), "talk-slack include");
  ok(/\/\*@include home-nav\.js\*\//.test(home), "include");
  ok(!/act === "tab"\)/.test(home) && !/act === "tdtab"/.test(home), "옛 탭 처리 남음");
});
console.log(`\n${pass} 통과 · ${fail} 실패`); if (fail) process.exit(1);
