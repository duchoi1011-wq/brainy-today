#!/usr/bin/env node
/* 촬영실 작품 편집 링크 회귀 (src/home-map.js shootParse · shootOf · taskApp · appWait · appHref · appLabel · goBtn · goWhy) — 가짜 도메인 · 꾸민 자료만, 브라우저 · 바깥 연결 없음.
   1 형식 — 「## 실행 위치」 다음 줄의 「- [촬영실 편집](https://<기기>.<tailnet>.ts.net/shoot.html#p=<id>&s=send)」 하나만 통과
   2 거절 — http · 다른 도메인 · 포트 · query · user:pass · 키 · 로컬 주소 · 대문자 · 다른 경로/조각 · 링크 둘 · 절 둘 · 다른 절의 링크 · 글자만 다른 이름
   3 연결 — 수동 앱 최우선 · 노트가 늦게 와도 반영 · 없는 태스크 · 노트에 링크 없으면 기존 동작 · 읽는 중 기다리지 않음 · 앱 바꾸기 자동 표시
   돌리기: node tests/home/shoot-link.cjs */
"use strict";
const path = require("path"), fs = require("fs"), vm = require("vm");
const MAP = fs.readFileSync(path.join(__dirname, "..", "..", "src", "home-map.js"), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
function fnSrc(name) {
  const i = MAP.indexOf("function " + name + "(");
  if (i < 0) throw new Error("함수 없음: " + name);
  let d = 0, j = MAP.indexOf("{", i);
  for (; j < MAP.length; j++) { if (MAP[j] === "{") d++; else if (MAP[j] === "}" && --d === 0) break; }
  return MAP.slice(i, j + 1);
}
const U = "https://demo-pc.tail-demo.ts.net/shoot.html#p=abc123&s=send";
const note = (extra, link) => "# 가상 태스크\n## 개요\n글\n## 실행 위치\n" + (link === undefined ? "- [촬영실 편집](" + U + ")" : link) + "\n" + (extra || "") + "\n## 로그\n- 끝\n";

/* 환경 — S · findTask · 앱 표를 가짜로 꾸며 실제 함수 원문만 올린다 */
function env(proj, prio, dev) {
  const ctx = {
    S: { proj: proj || {}, prio: prio || {}, db: false }, encodeURIComponent, esc: s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"),
    window: { BRAINY_APP: { apps: [{ key: "pw", name: "프로젝트 작업실", url: "../pw/" }, { key: "cw", name: "콘텐츠 관제", url: "../cw/" }, { key: "ad", name: "광고 실습", url: "../ad/" }, { key: "course", name: "강의 실습", url: "../course/" }, { key: "vocab", name: "복습 시험", url: "../vocab/" }] } },
    pwAd: () => "", cwMatch: () => undefined, cwCand: () => false, cwWhere: () => "", clip: s => s, loadPending: () => false,
    findTask(title) { const k = String(title || "").replace(/^T-/, "").replace(/\s+/g, ""); let hit = null; Object.keys(ctx.S.proj).forEach(id => (ctx.S.proj[id].tasks || []).forEach(x => { if (!hit && x.title.replace(/^T-/, "").replace(/\s+/g, "") === k) hit = { task: x, proj: ctx.S.proj[id] }; })); return hit; },
    APP_RULES: [[/영상/, "cw"]],
  };
  if (dev) { ctx.navigator = dev.nav; if (dev.w !== undefined) ctx.window.innerWidth = dev.w; if (dev.mm) ctx.window.matchMedia = () => ({ matches: true }); }
  vm.createContext(ctx);
  ctx.pwOf = () => null;   /* 작업실 자료 없음 — 주소는 태스크 이름으로 */
  vm.runInContext([MAP.match(/var SHOOT_URL = .*;\n/)[0], MAP.match(/var SHOOT_LOCAL = .*;\n/)[0], "var APP_RULES = [[/영상/, 'cw']];"].concat(["shootParse", "shootLocal", "macDesktop", "shootOf", "appsAll", "appByKey", "appGuess", "taskApp", "pwHref", "appHref", "appLabel", "appWait", "goBtn", "goWhy"].map(fnSrc)).join("\n") + "\nthis.R = { shootParse, shootLocal, macDesktop, shootOf, taskApp, appHref, appLabel, appWait, goBtn, goWhy };", ctx);
  return { ctx, R: ctx.R };
}
const P = (body) => ({ p1: { name: "가상", tasks: [{ title: "T-촬영실 편집 하기", body }] } });
const T = { title: "촬영실 편집 하기", key: "촬영실 편집 하기" };

t("1 올바른 형식 하나만 — 주소 그대로", () => {
  const { R } = env();
  ok(R.shootParse(note()) === U, "기본");
  ok(R.shootParse(note("", "\n" + "- [촬영실 편집](" + U + ")")) === U, "다음 줄이 빈 줄이어도(첫 글 줄이 링크)");
  ok(R.shootParse(note("").replace(/\n/g, "\r\n")) === U, "CRLF");
  ok(R.shootParse(note("일반 글 한 줄 — 링크 아님")) === U, "링크 없는 글은 같이 있어도 됨");
});

t("2 거절 — 형식이 조금이라도 다르면 null", () => {
  const { R } = env();
  const bad = {
    http: U.replace("https", "http"), 다른도메인: "https://demo-pc.tail-demo.example.com/shoot.html#p=abc123&s=send", 포트: U.replace(".ts.net/", ".ts.net:8443/"),
    query: U.replace("/shoot.html#", "/shoot.html?x=1#"), 유저: U.replace("https://", "https://u:p@"), 키: U + "&key=abc", 경로: U.replace("shoot.html", "other.html"),
    조각다름: U.replace("&s=send", "&s=edit"), 순서: "https://demo-pc.tail-demo.ts.net/shoot.html#s=send&p=abc123", 대문자id: U.replace("abc123", "ABC123"), 대문자host: U.replace("demo-pc", "Demo-Pc"),
    로컬: "https://localhost/shoot.html#p=abc123&s=send", 아이피: "https://100.64.0.1/shoot.html#p=abc123&s=send", 단일라벨: "https://demo-pc.ts.net/shoot.html#p=abc123&s=send", 하위도메인: "https://a.b.c.ts.net/shoot.html#p=abc123&s=send",
    id빔: U.replace("abc123", ""), id특수: U.replace("abc123", "ab_c"), 하위경로: U.replace("/shoot.html", "/x/shoot.html"), 끝슬래시: U + "/",
  };
  Object.keys(bad).forEach(k => ok(R.shootParse(note("", "- [촬영실 편집](" + bad[k] + ")")) === null, "거절해야 함: " + k));
  ok(R.shootParse(note("", "- [다른 이름](" + U + ")")) === null, "링크 이름 다름");
  ok(R.shootParse(note("", "* [촬영실 편집](" + U + ")")) === null, "목록 기호 다름");
  ok(R.shootParse(note("", "- [촬영실 편집](" + U + ") 뒤 글")) === null, "뒤에 글");
  ok(R.shootParse(note("", "먼저 한 줄\n- [촬영실 편집](" + U + ")")) === null, "다음 줄이 링크가 아님");
  ok(R.shootParse(note("- [또](" + U + ")")) === null, "같은 절에 링크 둘(같은 주소도)");
  ok(R.shootParse(note("글 https://example.com/x")) === null, "같은 절의 다른 주소");
  ok(R.shootParse(note("글 www.example.com")) === null, "같은 절의 www");
  ok(R.shootParse(note("", "")) === null, "절이 비어 있음");
  ok(R.shootParse(note("") + "\n## 실행 위치\n- [촬영실 편집](" + U + ")\n") === null, "「실행 위치」 절이 둘");
  ok(R.shootParse("# 허브\n## 개요\n- [촬영실 편집](" + U + ")\n## 실행 위치\n글만\n") === null, "다른 절의 링크는 안 읽음");
  ok(R.shootParse("# 허브\n### 실행 위치\n- [촬영실 편집](" + U + ")\n") === null, "### 는 그 절이 아님");
  ok(R.shootParse("") === null && R.shootParse(null) === null, "빈 노트");
  /* 다음 절의 링크는 이 절을 해치지 않음 */
  ok(R.shootParse(note("") + "## 참고\n- [메모](https://example.com/x)\n") === U, "절이 끝난 뒤의 다른 링크");
});

t("3 연결 — 노트가 있으면 촬영실 · 주소 그대로 · 이름 · 근거 · 앱 바꾸기 자동 표시", () => {
  const { R, ctx } = env(P(note()));
  const ta = R.taskApp(T);
  ok(ta.app.key === "shoot" && ta.app.name === "촬영실" && ta.app.url === U && ta.auto === true && ta.shoot === true, "taskApp " + JSON.stringify(ta));
  ok(R.appHref(ta.app, T) === U, "appHref");
  ok(R.appLabel(ta.app, T) === "촬영실", "appLabel");
  ok(R.appWait(T) === false, "읽는 중 기다리지 않음");
  ok(R.goWhy(T, ta).indexOf("촬영실") === 0, "goWhy");
  ctx.roomGone = () => false; ctx.roomDup = () => false;   /* 톡방(home-pwdock.js) — 촬영실로 가는 일은 방과 다른 곳 */
  const b = R.goBtn(ta, T, " primary", "에서 이어서 →");
  ok(b.indexOf('href="' + ctx.esc(U) + '"') >= 0 && b.indexOf("촬영실에서 이어서 →") >= 0, "goBtn " + b);
  ok(U.indexOf("key") < 0 && !/[?]/.test(U), "주소에 키 · query 없음");
  ok(/ta\.shoot \? "촬영실"/.test(MAP), "앱 바꾸기 자동 표시가 촬영실");
});

t("4 수동 앱 지정이 최우선 — 정한 앱이 있으면 노트 링크는 안 씀", () => {
  const { R } = env(P(note()), { app: { [T.key]: "vocab" } });
  const ta = R.taskApp(T);
  ok(ta.app.key === "vocab" && ta.auto === false, "수동 " + JSON.stringify(ta));
  ok(R.appHref(ta.app, T) === "../vocab/", "수동 주소");
});

t("5 proj 가 늦게 와도 — 처음엔 기존 동작, 노트가 오면 바로 촬영실 주소", () => {
  const { R, ctx } = env({});
  let ta = R.taskApp(T);
  ok(ta.app.key === "pw" && R.appHref(ta.app, T) === "#work/pw/t/" + encodeURIComponent(T.title), "proj 없음 → 작업실 " + JSON.stringify(ta));
  ctx.S.proj = P(note());
  ta = R.taskApp(T);
  ok(ta.app.key === "shoot" && R.appHref(ta.app, T) === U, "proj 도착 뒤 촬영실");
  ctx.S.proj.p1.tasks[0].body = note("", "- [촬영실 편집](" + U.replace("abc123", "zzz9") + ")");
  ok(R.appHref(R.taskApp(T).app, T).indexOf("#p=zzz9&") > 0, "노트가 바뀌면 그 주소로");
  ctx.S.proj.p1.tasks[0].body = note("", "- [촬영실 편집](https://evil.example.com/shoot.html#p=abc123&s=send)");
  ok(R.taskApp(T).app.key === "pw", "나쁜 주소로 바뀌면 다시 기존 동작");
});

t("6 없는 태스크 · 링크 없는 노트 · findTask 없음 — 기존 동작", () => {
  let e = env(P(note()));
  const other = { title: "다른 태스크", key: "다른 태스크" };
  ok(e.R.taskApp(other).app.key === "pw" && e.R.shootOf(other) === null, "없는 태스크");
  e = env(P("# 노트\n## 실행 위치\n글만\n"));
  ok(e.R.taskApp(T).app.key === "pw", "링크 없는 노트");
  e = env(P(note())); e.ctx.findTask = undefined; vm.runInContext("findTask = undefined", e.ctx);
  ok(e.R.taskApp(T).app.key === "pw", "findTask 없음");
  e = env(P(note())); e.ctx.findTask = () => { throw new Error("x"); };
  ok(e.R.taskApp(T).app.key === "pw", "findTask 가 던져도 기존 동작");
  const ev = env({ p1: { name: "가상", tasks: [{ title: "T-영상 만들기", body: "" }] } });
  ok(ev.R.taskApp({ title: "영상 만들기", key: "영상 만들기" }).app.key === "cw", "낱말 규칙(관제)은 그대로");
});

/* ---- 이 맥 전용 로컬 주소 ---- */
const LU = "http://127.0.0.1:4610/shoot.html#p=abc123&s=send";
const MAC = { nav: { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", platform: "MacIntel", maxTouchPoints: 0 }, w: 1280 };
const withMat = (extra) => note("") .replace("## 로그", "## 재료\n" + extra + "\n## 로그");
const mat = (line) => withMat(line === undefined ? "- [맥에서 촬영실 열기](" + LU + ")" : line);

t("7 맥 데스크톱 + 재료 절 명시 줄 → 로컬 주소", () => {
  const { R } = env(P(mat()), {}, MAC);
  ok(R.macDesktop() === true, "맥");
  const ta = R.taskApp(T);
  ok(ta.app.url === LU && ta.shoot === true && ta.local === true && ta.auto === true, "taskApp " + JSON.stringify(ta));
  ok(R.appHref(ta.app, T) === LU && R.appWait(T) === false, "appHref");
  ok(R.goWhy(T, ta).indexOf("촬영실") === 0 && R.goWhy(T, ta).indexOf("로컬") > 0, "goWhy");
  ok(R.taskApp(T).app.url === LU, "다시 불러도 같음");
});

t("8 기기 제외 — 폰 주소 그대로", () => {
  const cases = {
    아이폰: { nav: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile", platform: "iPhone", maxTouchPoints: 5 }, w: 390 },
    아이패드_맥처럼: { nav: { userAgent: MAC.nav.userAgent, platform: "MacIntel", maxTouchPoints: 5 }, w: 1024 },
    아이패드: { nav: { userAgent: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)", platform: "iPad", maxTouchPoints: 5 }, w: 1024 },
    안드로이드: { nav: { userAgent: "Mozilla/5.0 (Linux; Android 14)", platform: "Linux armv8l", maxTouchPoints: 5 }, w: 400 },
    좁은맥창: { nav: MAC.nav, w: 700 },
    거친포인터: { nav: MAC.nav, w: 1280, mm: true },
    윈도우: { nav: { userAgent: "Mozilla/5.0 (Windows NT 10.0)", platform: "Win32", maxTouchPoints: 0 }, w: 1280 },
    navigator없음: { nav: undefined, w: 1280 },
  };
  Object.keys(cases).forEach(k => { const { R } = env(P(mat()), {}, cases[k]); ok(R.taskApp(T).app.url === U && R.taskApp(T).local === false, "폰 주소여야 함: " + k); });
  const e = env(P(mat())); ok(e.R.macDesktop() === false && e.R.taskApp(T).app.url === U, "navigator · window 없는 환경에서도 던지지 않고 폰 주소");
  const nw = env(P(mat()), {}, MAC); vm.runInContext("window = undefined", nw.ctx); ok(nw.R.macDesktop() === true, "window 없어도 던지지 않음");
});

t("9 로컬 줄 거절 — 맥이어도 폰 주소", () => {
  const bad = {
    줄없음: withMat("글만"), 다른호스트: mat("- [맥에서 촬영실 열기](http://localhost:4610/shoot.html#p=abc123&s=send)"),
    다른포트: mat("- [맥에서 촬영실 열기](" + LU.replace("4610", "4611") + ")"), https: mat("- [맥에서 촬영실 열기](" + LU.replace("http:", "https:") + ")"),
    다른id: mat("- [맥에서 촬영실 열기](" + LU.replace("abc123", "zzz9") + ")"), query: mat("- [맥에서 촬영실 열기](" + LU.replace("/shoot.html#", "/shoot.html?x=1#") + ")"),
    키: mat("- [맥에서 촬영실 열기](" + LU + "&key=a)"), 이름다름: mat("- [열기](" + LU + ")"), 목록기호: mat("* [맥에서 촬영실 열기](" + LU + ")"),
    뒤글: mat("- [맥에서 촬영실 열기](" + LU + ") 끝"), 외부주소: mat("- [맥에서 촬영실 열기](http://evil.example.com/shoot.html#p=abc123&s=send)"),
    줄둘: withMat("- [맥에서 촬영실 열기](" + LU + ")\n- [맥에서 촬영실 열기](" + LU + ")"),
    유저: mat("- [맥에서 촬영실 열기](http://u:p@127.0.0.1:4610/shoot.html#p=abc123&s=send)"),
    // 다른 절(실행 위치)에만 있는 로컬 링크는 불가
    다른절: note("").replace("## 로그", "## 참고\n- [맥에서 촬영실 열기](" + LU + ")\n## 로그"),
    재료절둘: withMat("글") .replace("## 로그", "## 재료\n- [맥에서 촬영실 열기](" + LU + ")\n## 로그"),
  };
  Object.keys(bad).forEach(k => { const { R } = env(P(bad[k]), {}, MAC); ok(R.taskApp(T).app.url === U, "폰 주소여야 함: " + k); });
});

t("10 수동 앱 · 불일치 · 노트에 폰 링크 없음", () => {
  let e = env(P(mat()), { app: { [T.key]: "vocab" } }, MAC);
  ok(e.R.taskApp(T).app.key === "vocab" && e.R.taskApp(T).auto === false, "수동 앱 우선");
  /* 실행 위치 링크가 틀리면 로컬 줄이 있어도 연결하지 않음 */
  e = env(P(mat().replace(U, "https://evil.example.com/shoot.html#p=abc123&s=send")), {}, MAC);
  ok(e.R.taskApp(T).app.key === "pw", "실행 위치 검증 실패면 로컬도 안 씀");
  e = env(P(note("")), {}, MAC); ok(e.R.taskApp(T).app.url === U, "재료 절 없음 → 폰 주소");
  /* 같은 제목 · 다른 프로젝트 이름이면 연결하지 않음 */
  e = env({ p1: { name: "프로젝트A", tasks: [{ title: "T-촬영실 편집 하기", body: mat() }] } }, {}, MAC);
  ok(e.R.taskApp({ title: T.title, key: T.key, proj: "프로젝트B" }).app.key === "pw", "프로젝트 불일치 → 기존 동작");
  ok(e.R.taskApp({ title: T.title, key: T.key, proj: "프로젝트A" }).app.url === LU, "프로젝트 일치 → 로컬");
  ok(e.R.taskApp({ title: "다른 일", key: "다른 일" }).app.key === "pw", "없는 태스크");
  ok(!/XMLHttpRequest|fetch\(|sendBeacon|new Image/.test(fnSrc("shootLocal") + fnSrc("macDesktop") + fnSrc("shootOf")), "접속 시험 · 네트워크 요청 코드 없음");
});

console.log("\n" + pass + " 통과 · " + fail + " 실패");
process.exit(fail ? 1 : 0);
