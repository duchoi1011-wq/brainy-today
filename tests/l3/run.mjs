#!/usr/bin/env node
/* L3 관제 화면 시험 — 조립한 l3/index.html 을 머리 없는 Chrome 으로 연다. 서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.
   폭 390(터치) · 320 · 1280 에서: 한눈에 L3 카드(기존 관제 링크 · 이 앱 자리) · 사업/학습/관계 자리(목표 · 다음 행동 · 근거/미확인 · 허브 미션) ·
   허브 주소로 바로 열기 · 자료 없음 안내 · 가로 넘침 없음 · 누를 곳 44px · 페이지 예외 0 · 이 앱이 서버에 아무것도 쓰지 않음.
   돌리기: python3 build.py && node tests/l3/run.mjs   (SHOTS=폴더 를 주면 화면을 찍어 둔다) */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const REPO = join(HERE, "..", ".."), NAME = REPO.split("/").pop();
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const MIS = (...xs) => "## 미션\n" + xs.join("\n");
const MAIN = {
  tasksUpdatedAt: iso(-600000),
  projects: [{ name: "가상 도매", short: "도매", metrics: [{ label: "가상 지표", now: null, goal: 10, unit: "곳", asOf: "" }, { label: "가상 추정 지표", now: "3곳(추정)", goal: 10, asOf: "2026-12-23" }] }],
  l3: { period: "가상 분기", at: iso(-120000),
    list: [{ key: "채널운영", goal: "가상 채널 목표" }, { key: "광고운영", goal: "가상 광고 목표" }, { key: "사업운영", goal: "가상 거래처 목표 — 꾸민 글", role: "③ 가상 역할" },
      { key: "학습", goal: "가상 모임 목표" }, { key: "여자친구 사귀기", goal: "가상 관계 목표 — 아주 긴 문장으로 줄바꿈이 잘 되는지 보려고 일부러 길게 적은 꾸민 목표 글" }],
    hubs: {
      "가상 도매": { l3: "사업운영", st: "진행", mis: MIS("### 방문 준비 마치기", "- [[T-가상 팜플렛 만들기]]", "- [[T-가상 끝난 일]]", "### 시험 주문까지", "- [[T-가상 식당 고르기]]"), mc: { "방문 준비 마치기": { d: 1 } } },
      "가상 관제 허브": { l3: "사업운영", st: "진행", mis: "" },
      "가상 배움": { l3: "학습", st: "진행", mis: MIS("### 첫 모임 열기", "- [[T-가상 모임 초대 문구]]") },
      "가상 관계 허브": { l3: "여자친구 사귀기", st: "진행", mis: MIS() },   // 실제 관계 허브처럼 「## 미션」 절은 있고 일부러 비어 있음
      "가상 공연": { l3: "여자친구 사귀기", st: "진행", due: "2026-12-31", mis: "" },
      "가상 채널": { l3: "채널운영", st: "진행" }
    } },
  tasks: [
    { title: "가상 팜플렛 만들기", project: "도매", status: "진행", due: "2026-12-28", done: 1, total: 3, next: "가상 다음 걸음 — 표지 문구 고르기" },
    { title: "가상 식당 고르기", project: "가상 도매", status: "할일", due: "", done: 0, total: 0, next: "" },
    { title: "가상 모임 초대 문구", project: "가상 배움", status: "할일", next: "가상 초대 대상 세 명 적기" },
    { title: "가상 공연 곡 고르기", project: "가상 공연", status: "진행", next: "가상 곡 두 개 들어 보기" }
  ]
};

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  p = p.replace(/^\/brainy-today\//, "/" + NAME + "/");
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch({ width: 390, height: 844 });
const P = await openPage(chrome.port);
let logs = [], pass = 0, fail = 0;
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: w < 700 ? 844 : 900, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
async function open(w, hash, seed) {
  await size(w);
  await P.send("Page.navigate", { url: BASE + "/brainy-today/l3/version.txt" }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))}); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + "/brainy-today/l3/index.html" + hash });
  await waitFor(`document.readyState === "complete" && document.querySelector("#view .card")`, 12000, "L3 관제 열림");
  await sleep(600);
}
async function shot(name) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  const m = await ev(`JSON.stringify([document.documentElement.scrollWidth, document.documentElement.scrollHeight])`), [w, h] = JSON.parse(m);
  const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(h, 4000), scale: 1 } });
  writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64"));
}
async function t(name, fn) { try { await fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const text = () => ev(`document.querySelector("#view").innerText`);
/* 가로 넘침 · 화면 밖 글 · 작은 누를 곳(터치) — 본문과 아래 탭 줄 */
const LAYOUT = `(() => {
  const W = document.documentElement.clientWidth, out = [], small = [];
  if (document.documentElement.scrollWidth > W + 1) out.push("문서 폭 " + document.documentElement.scrollWidth);
  document.querySelectorAll("#view *, #tabbar a").forEach(el => { const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) out.push((el.className || el.tagName) + " " + Math.round(r.left) + "~" + Math.round(r.right)); });
  if (matchMedia("(pointer:coarse)").matches) document.querySelectorAll("#view a, #view summary, #view button, #tabbar a").forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.height < 43.5) small.push((el.textContent || "").trim().slice(0, 20) + " " + Math.round(r.height)); });
  return JSON.stringify({ out: out.slice(0, 5), small: small.slice(0, 5) });
})()`;
async function layoutOk(label) { const r = JSON.parse(await ev(LAYOUT)); ok(!r.out.length, label + " 넘침: " + r.out.join(" | ")); ok(!r.small.length, label + " 44px 안 됨: " + r.small.join(" | ")); }
const SEED = { "snapshot/main": MAIN };

for (const w of [390, 320, 1280]) {
  await t(`${w} 한눈에 — L3 다섯 · 기존 관제는 그 앱으로 · 이 앱 자리는 #id`, async () => {
    await open(w, "", SEED);
    const s = await text();
    ["채널운영", "광고운영", "사업운영", "학습", "여자친구 사귀기"].forEach(k => ok(s.includes(k), k + " 카드 없음"));
    const hrefs = await ev(`JSON.stringify([...document.querySelectorAll("#view .l3c .btn")].map(a => a.getAttribute("href")))`);
    ok(hrefs === JSON.stringify(["../cw/", "../ads/", "#biz", "#learn", "#rel"]), "주소 " + hrefs);
    ok(/다음:\s*가상 팜플렛 만들기/.test(s), "사업 다음 행동");
    await layoutOk("한눈에"); ok(!logs.length, logs.join(" | ")); await shot(`now-${w}`);
  });
  await t(`${w} 사업 운영 — 목표 · 다음 행동 · 근거/미확인 · 미션`, async () => {
    await open(w, "#biz", SEED);
    const s = await text();
    ok(s.includes("가상 거래처 목표"), "목표 글");
    ok(/가상 팜플렛 만들기[\s\S]*다음: 가상 다음 걸음/.test(s), "다음 행동 + 다음 걸음");
    ok(s.includes("직접 사고파는 거래처 확정 수") && /\? 미확인/.test(s), "목표 수 미확인");
    ok(/「방문 준비 마치기」 끝낸 태스크 1개/.test(s) && s.includes("완료 기준 1/3"), "근거 두 가지");
    ok(s.includes("「가상 관제 허브」 미션") && s.includes("가상 지표"), "미션 없는 허브(참고) · 빈 지표(미확인)");
    ok(!/거래처[^\n]*\d+\s*곳/.test(s.replace("가상 지표", "")), "거래처 수를 지어내지 않음");
    ok(await ev(`[...document.querySelectorAll("#ev li")].filter(li => li.textContent.includes("가상 추정 지표")).every(li => li.querySelector(".mark.no")) && !document.querySelector("#ev").textContent.includes("3곳(추정)")`), "「3곳(추정)」 은 근거가 아니라 미확인");
    const pw = await ev(`document.querySelector('#next a[href^="../pw/#t/"]').getAttribute("href")`);
    ok(pw === "../pw/#t/" + encodeURIComponent("가상 팜플렛 만들기"), "작업실 주소 " + pw);
    ok(await ev(`document.querySelector('#tabbar a.on').dataset.v === "biz" && document.querySelector("#title").textContent === "사업 운영"`), "탭 · 제목");
    await layoutOk("사업"); ok(!logs.length, logs.join(" | ")); await shot(`biz-${w}`);
  });
}
await t("학습 · 관계 자리 — 각각 주소로 열림 · 미션 없는 허브는 참고(단정 안 함) · 이어지는 앱 링크", async () => {
  await open(390, "#learn", SEED);
  let s = await text();
  ok(s.includes("가상 모임 목표") && s.includes("이번 달 오프라인 워크숍을 연 횟수") && /가상 초대 대상 세 명 적기/.test(s), "학습");
  ok(await ev(`!!document.querySelector('.apps a[href="../course/"]')`), "강의 실습 링크");
  await shot("learn-390");
  await open(390, "#rel", SEED);
  s = await text();
  ok(s.includes("「가상 관계 허브」 미션") && s.includes("「가상 공연」 미션") && s.includes("가상 곡 두 개 들어 보기"), "관계");
  ok(/참고 2/.test(s) && /· 참고/.test(s) && !/정해지지 않았|절이 없/.test(s), "미션 없는 허브는 참고 — 단정하지 않음");
  ok((s.match(/현재 연결된 미션이 없어요\./g) || []).length === 2, "안내는 「현재 연결된 미션이 없어요.」");
  ok(await ev(`[...document.querySelectorAll("#ev .mark.info")].length === 2 && ![...document.querySelectorAll("#ev .mark.no")].some(e => /가상 관계 허브|가상 공연/.test(e.parentElement.textContent))`), "참고 표시는 미확인과 따로");
  ok(await ev(`!!document.querySelector('.apps a[href="../bigrock/"]')`), "큰바위 훈련기 링크");
  await layoutOk("관계"); ok(!logs.length, logs.join(" | ")); await shot("rel-390");
});
/* 관계 성장 · 운동 실제 수행 — 꾸민 운동 기록(오늘 · 2일 전 · 체크만인 날) · 홈 계획 · 운동 자세 오늘 · 루틴 · 턱걸이 지표 */
const pad2 = n => String(n).padStart(2, "0"), ymd = d => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
const dAgo = i => { const n = new Date(); return ymd(new Date(n.getFullYear(), n.getMonth(), n.getDate() - i)); };
const WL = (...xs) => ({ sets: xs.map(x => x[0] + (x[1] ? " " + x[1] + "kg" : "") + " " + x[2]).join("\n"), log: [] });
const WO_MAIN = Object.assign({}, MAIN, { projects: MAIN.projects.concat([{ name: "가상 공연", metrics: [{ label: "가상 턱걸이 최대 (1세트)", now: 6, goal: 12, unit: "회", asOf: "2026-12-20" }] }]) });
const WO_SEED = { "snapshot/main": WO_MAIN,
  ["checks/" + dAgo(0)]: { notes: { workout: WL(["풀업", 0, "7 6 5"], ["가상 아주 긴 이름의 하체 운동 변형 동작 이름", 32.5, "12·10·10·8"], ["가상 스쿼트", 60, "10"]) }, woPlan: { items: [{ ex: "풀업", sets: 4 }, { ex: "가상 런지", sets: 2 }], name: "가상 상체" }, routineCount: { r1: 18 } },
  ["checks/" + dAgo(2)]: { notes: { workout: WL(["뉴트럴 그립 풀업", 0, "9 8"]) } },
  ["checks/" + dAgo(3)]: { items: { workout: true } },
  ["ps.plan/" + dAgo(0)]: { date: dAgo(0), items: [{ id: "a", ex: "풀업", form: "가상 자세", sets: 3, reps: 8, done: [] }] },
  "marks/routines": { recSeeded: true, list: [{ id: "r1", title: "가상 턱걸이 하루", goal: 30, unit: "회", poseEx: "풀업" }] } };
for (const w of [390, 1280]) {
  await t(`${w} 관계 성장 — 운동 실제 수행: 오늘 계획/실행 · 루틴 카운트(따로) · 최근 7일 · 턱걸이 실적과 목표 근거 · 바로가기`, async () => {
    await open(w, "#rel", WO_SEED);
    await waitFor(`/운동한 날/.test((document.querySelector("#wo") || {}).innerText || "")`, 6000, "운동 칸");
    const s = await ev(`document.querySelector("#wo").innerText`);
    ok(/풀업[\s\S]*계획 4세트\(홈 운동 계획\) · 3세트 × 8회 · 가상 자세\(운동 자세 오늘\)[\s\S]*실행 3세트 · 18회 \(7 · 6 · 5\)/.test(s), "계획 한 줄 · 실행 한 번만\n" + s.slice(0, 600));
    ok(/가상 런지[\s\S]*아직 세트 기록 없음/.test(s) && /계획 밖 실행 2/.test(s) && s.includes("32.5kg"), "계획만 · 계획 밖 · 무게");
    ok(/가상 턱걸이 하루 · 18 \/ 30회/.test(s) && /세트 기록과 따로 셈/.test(s), "루틴 카운트 따로");
    ok(/운동한 날 2\/7일/.test(s), "운동한 날 2(체크만인 날은 안 셈)");
    ok(/9회 · 1세트 최대/.test(s) && /2일 · 5세트 · 합 35회/.test(s) && /풀업 3세트 18회 · 뉴트럴 그립 풀업 2세트 17회/.test(s), "턱걸이 실적");
    ok(/가상 턱걸이 최대 \(1세트\) 6 \/ 12 회/.test(s) && /✓ 목표 근거/.test(s), "목표 근거(지표)");
    ok(await ev(`!!document.querySelector('#wo a[href="../pose/#today"]') && !!document.querySelector('#wo a[href="../pose/#log"]')`), "운동 자세 바로가기");
    ok(await ev(`document.querySelectorAll(".wo-day.on").length === 2 && document.querySelectorAll(".wo-day.chk").length === 1`), "7일 칸 표시");
    const order = await ev(`(() => { const r = id => document.getElementById(id).getBoundingClientRect().top; return r("next") < r("wo") && r("wo") < r("hubs"); })()`);
    ok(order, "다음 행동 → 운동 → 미션 차례");
    await layoutOk("관계 운동"); ok(!logs.length, logs.join(" | ")); await shot(`rel-wo-${w}`);
  });
}
await t("운동 읽기 범위 · 읽기 전용 — 관계 자리에서만 문서 9개, 다른 자리는 안 읽음 · 아무것도 안 씀", async () => {
  await open(390, "#biz", WO_SEED);
  await sleep(500);
  const before = await ev(`JSON.stringify((window.__FAKELOG || []).filter(x => x[0] === "get").map(x => x[1]))`);
  ok(!/checks\/|ps\.plan|marks\//.test(before), "사업 자리에서 운동 기록을 읽음 " + before);
  ok(!(await ev(`!!document.querySelector("#wo")`)), "사업 자리에 운동 칸");
  await ev(`location.hash = "#rel"`);
  await waitFor(`/운동한 날/.test((document.querySelector("#wo") || {}).innerText || "")`, 6000, "운동 칸");
  const got = JSON.parse(await ev(`JSON.stringify([...new Set((window.__FAKELOG || []).filter(x => x[0] === "get").map(x => x[1]))])`));
  const want = [0, 1, 2, 3, 4, 5, 6].map(i => "checks/" + dAgo(i)).concat(["ps.plan/" + dAgo(0), "marks/routines"]);
  const mine = got.filter(p => /^(checks|ps\.plan|marks|day|proj)\//.test(p));   /* config · mac 은 공통 받침이 읽는 것 */
  ok(want.every(p => mine.includes(p)) && mine.length === want.length, "읽은 문서 " + mine.join(","));
  for (const h of ["#learn", "#rel", "#now", "#rel"]) { await ev(`location.hash = "${h}"`); await sleep(200); }
  const w = await ev(`(window.__FAKELOG || []).filter(x => /upsert|insert|update|delete/.test(x[0])).map(x => x.join(" ")).join(",")`);
  ok(!w, "쓰기 " + w);
  const n = await ev(`(window.__FAKELOG || []).filter(x => x[0] === "get" && x[1] === "marks/routines").length`);
  ok(n === 1, "1분 안 다시 열어도 다시 읽지 않음 " + n);
});
await t("운동 — 기록 없음과 미연결을 구분", async () => {
  await open(390, "#rel", SEED);
  await waitFor(`/운동한 날/.test((document.querySelector("#wo") || {}).innerText || "")`, 6000, "운동 칸");
  let s = await ev(`document.querySelector("#wo").innerText`);
  ok(/운동한 날 0\/7일/.test(s) && /오늘 세트 기록이 아직 없어요/.test(s) && /최근 7일 턱걸이 세트 기록이 없어요/.test(s) && /턱걸이 목표 수/.test(s) && !/미연결/.test(s), "기록 없음\n" + s);
  await ev(`BRAINY.fetch = () => Promise.reject(new Error("가상 연결 끊김")); document.getElementById("wo-re").click(); true`);
  await waitFor(`/미연결/.test(document.querySelector("#wo").innerText)`, 5000, "미연결");
  s = await ev(`document.querySelector("#wo").innerText`);
  ok(/기록이 있는지 모르는 상태/.test(s) && !/운동한 날 0/.test(s), "미연결은 0으로 안 그림");
  await layoutOk("운동 미연결"); ok(!logs.length, logs.join(" | "));
});
await t("허브 주소로 바로 열기 — #biz/<허브> 는 그 허브를 펼침", async () => {
  await open(390, "#biz/" + encodeURIComponent("가상 관제 허브"), SEED);
  ok(await ev(`document.querySelector('details.hub[data-hub="가상 관제 허브"]').open`), "펼침");
});
await t("자료 없음 — 지어내지 않고 안내", async () => {
  await open(390, "#biz", {});
  await waitFor(`/L3 자료가 아직 없어요/.test(document.querySelector("#view").innerText)`, 5000, "안내");
  ok(!logs.length, logs.join(" | "));
});
await t("읽기 전용 — 열고 탭을 옮겨도 서버에 쓰지 않음", async () => {
  await open(390, "", SEED);
  for (const h of ["#biz", "#learn", "#rel", "#now"]) { await ev(`location.hash = "${h}"`); await sleep(250); }
  const n = await ev(`(window.__FAKELOG || []).filter(x => /upsert|insert|update|delete/i.test(JSON.stringify(x)) && /snapshot|l3|desk/.test(JSON.stringify(x))).length`);
  ok(n === 0, "쓰기 " + n);
});
await t("공개 대비 — 조립 결과에 실명 · 실명 뒤 말 인용이 없음 · 지운 자리 밖은 그대로", async () => {
  // 이름은 build.py 와 같은 공통 출처(공통 대화창 인사 「<이름> 님, 무엇을 도와드릴까요?」)에서 읽는다 — 시험에도 따로 적지 않는다
  const chat = readFileSync(join(REPO, "src", "brainy-chat.js"), "utf8"), mm = /"([^"\s]+) 님, 무엇을 도와드릴까요/.exec(chat);
  ok(mm, "공통 대화창 인사에서 이름을 못 찾음 — build.py public_scrub 도 손질을 못 함");
  const html = readFileSync(join(REPO, "l3", "index.html"), "utf8"), NM = mm[1];
  ok(!html.includes(NM), "실명 " + (html.split(NM).length - 1) + "곳");
  ok(!/님, 무엇을 도와드릴까요/.test(html), "인사에 이름 자리");
  for (const f of ["l3.html", "l3-desk.js", "l3-workout.js", "l3-brainy.js"]) ok(!readFileSync(join(REPO, "src", f), "utf8").includes(NM), "원본 " + f);
  // 이름이 없는 원본은 조립 결과에 글자 하나 안 바뀌고 들어감 — 페이지 전체 공백 · 기호 치환이 없다는 것
  for (const f of ["l3-desk.js", "l3-workout.js", "l3-brainy.js"]) ok(html.includes(readFileSync(join(REPO, "src", f), "utf8").trim()), "원본 그대로 " + f);
});
P.close(); chrome.close(); server.close();
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
