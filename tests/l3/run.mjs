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
/* 관계 성장 · 실전 만남 — 전용 문서 rel.meet/main 만 쓴다(누를 때만). 자료는 꾸민 글 */
const MP = "rel.meet/main";
const mon = i => { const n = new Date(); const d = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7) + 7 * i); return ymd(d); };   /* i=0 이번 주 월요일 · -1 지난주 */
const plusDays = (s, k) => { const p = s.split("-"); return ymd(new Date(+p[0], +p[1] - 1, +p[2] + k)); };
const writes = () => ev(`JSON.stringify((window.__FAKELOG || []).filter(x => /upsert|insert|update|delete/.test(x[0])).map(x => x[1]))`).then(JSON.parse);
const meetTx = () => ev(`(document.querySelector("#meet") || {}).innerText || ""`);
const typeIn = (id, v) => ev(`(() => { const el = document.getElementById(${JSON.stringify(id)}); el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const press = (sel) => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) throw new Error("없음 ${sel.replace(/"/g, "'")}"); b.click(); return true; })()`);
const meetDoc = () => ev(`JSON.stringify((window.__fakeDocs()[${JSON.stringify(MP)}] || {}).data || null)`).then(JSON.parse);
const rqPath="biz.m1/requests";
const rqSeed={...SEED,"ad.data/media":{works:{M1:[{p:"과정.md",k:"md",x:"```json\n"+JSON.stringify({lesson:"M1",version:1,steps:[{box:0,title:"가상",businessRole:"inquiryHandling",result:"가상 담당 순서 <b>안내</b>",status:"done"}]})+"\n```"}]}}};
for (const w of [390,320,1280]) await t(w+" M1 접수 → 보류 → 회신 · 전용 기록만 저장",async()=>{
  await open(w,"#biz/inquiry",rqSeed);
  await waitFor('document.querySelector("#m1-requests")?.innerText.includes("가상 담당 순서 <b>안내</b>")',3000);
  ok(await ev('document.querySelector("#m1-requests a").hash==="#book/M1/log/0"'),"M1 링크");
  ok(!(await writes()).length,"보기만 하면 안 씀");
  await layoutOk("접수"); await shot("m1-"+w);
  const op=async name=>{await press("[data-op="+name+"]");await waitFor('!document.querySelector("#m1-dialog").open',3000,name);};
  const row=()=>press(".m1-row");
  await press("[data-case]");
  await press("[data-op=new]");
  ok(await ev('document.querySelector("#m1-dialog").open') && !(await writes()).length,"수신 시각 필수");
  await ev('document.querySelector("#m1-when").value="2025-01-01T10:00";document.querySelector("#m1-kind").value="열람"');
  await op("new"); await row();
  ok(await ev('document.querySelector("#m1-dialog").scrollWidth<=document.querySelector("#m1-dialog").clientWidth+1'),"상세 넘침");
  await press("#m1-dialog summary"); await op("hold");
  ok((await text()).includes("보류 1"),"보류");
  await row(); await op("resume");
  for(let k=0;k<3;k++){await row();await op("next");}
  ok((await text()).includes("회신 대기"),"회신 전");
  await layoutOk("진행"); await shot("m1-active-"+w);
  await row(); await op("replied");
  ok((await text()).includes("회신 완료 1"),"회신");
  await press("#m1-closed summary"); await row(); await op("back");
  ok((await text()).includes("회신 대기"),"되돌리기");
  await row(); await op("exclude");
  ok((await text()).includes("오접수 1건") && (await text()).includes("진행 0"),"오접수 제외");
  await press("#m1-requests details summary"); await row(); await op("restore");
  ok((await text()).includes("회신 대기"),"오접수 해제");
  const saved=await writes();
  ok(saved.length===10 && saved.every(x=>x===rqPath),"쓰기 경로 "+saved);
  await layoutOk("마침"); ok(!logs.length,logs.join(" | "));
});
await t("M1 미확인 자료 보호와 읽기 실패",async()=>{
  await open(390,"#biz/inquiry",{...SEED,[rqPath]:{v:4,rows:[]}});
  ok((await text()).includes("접수 기록을 확인하지 못했어요") && !await ev('!!document.querySelector("[data-case]")'),"기존 자료 보호");
  ok(!(await writes()).length,"자동 저장");
});

for (const w of [390, 320, 1280]) {
  await t(`${w} 실전 만남 — 처음: 주 1회 제안 · 누르기 전엔 쓰지 않음 · 폰 첫 화면 · 근거 줄 「아직 안 정함」`, async () => {
    await open(w, "#rel", WO_SEED);
    await waitFor(`/주 1회로 시작/.test((document.querySelector("#meet") || {}).innerText || "")`, 6000, "실전 만남 칸");
    const s = await meetTx();
    ok(/주 1회, 실제로 사람을 만나는 것부터/.test(s) && /누르기 전에는 아무것도 저장하지 않아요/.test(s), s);
    ok(!(await writes()).length, "누르기 전 쓰기");
    const geo = JSON.parse(await ev(`JSON.stringify((() => { const m = document.getElementById("meet").getBoundingClientRect(), n = document.getElementById("next").getBoundingClientRect(), b = document.querySelector('#meet [data-mt="start"]').getBoundingClientRect(), tb = document.getElementById("tabbar").getBoundingClientRect(); return { mt: m.top, nt: n.top, bb: b.bottom, tb: tb.top, ih: innerHeight }; })())`));
    ok(geo.mt < geo.nt, "실전 만남이 다음 행동보다 위 " + JSON.stringify(geo));
    if (w < 700) ok(geo.mt < geo.ih * 0.75, "폰 첫 화면에 칸 머리가 보임 " + JSON.stringify(geo));
    if (w === 390) ok(geo.bb <= geo.tb, "390 첫 화면에 시작 단추 " + JSON.stringify(geo));
    ok(await ev(`[...document.querySelectorAll("#ev li.goal")].some(li => li.querySelector(".mark.no") && /이번 주 실제 만남 횟수/.test(li.innerText) && /아직 정하지 않았어요/.test(li.innerText))`), "근거 칸 목표 줄");
    ok(!(await ev(`/읽는 곳이 아직 없어요/.test(document.body.innerText)`)), "옛 「만남 기록을 읽는 곳이 없음」 문구가 남음");
    await layoutOk("실전 만남 처음"); ok(!logs.length, logs.join(" | ")); await shot(`meet-start-${w}`);
  });
}
await t("390 실전 만남 — 시작 → 걸음 정하기 · 했어요(횟수 아님) → 실제 만남 기록 → 미래 날짜 거절 → 실수 취소 · 되돌리기 → 고치기 · 다른 문서 그대로", async () => {
  await open(390, "#rel", WO_SEED);
  await waitFor(`document.querySelector('#meet [data-mt="start"]')`, 6000, "시작 단추");
  await press('#meet [data-mt="gplus"]'); ok(/주 2회로 시작/.test(await meetTx()), "＋");
  await press('#meet [data-mt="gminus"]'); ok(/주 1회로 시작/.test(await meetTx()), "−");
  ok(!(await writes()).length, "＋ − 는 저장 안 함");
  await press('#meet [data-mt="start"]');
  await waitFor(`/0\\s*\\/ 1회/.test(document.querySelector("#meet").innerText)`, 5000, "시작됨");
  let d = await meetDoc(); ok(d && d.v === 1 && d.goals.length === 1 && d.goals[0].n === 1 && d.goals[0].from === mon(0), JSON.stringify(d));
  ok(/남은 1회/.test(await meetTx()), "남은 횟수");
  /* 걸음 — 모임 찾기 · 만나서 대화 */
  await press('#meet [data-mt="add"][data-k="find"]'); await typeIn("mt-draft", "가상 토요일 모임 하나 찾기");
  ok(await ev(`document.activeElement && document.activeElement.id === "mt-draft"`), "입력칸에 바로 커서");
  await press('#meet [data-mt="addok"]');
  await waitFor(`/다음 한 걸음[\\s\\S]*가상 토요일 모임 하나 찾기/.test(document.querySelector("#meet").innerText)`, 5000, "걸음 넣음");
  await press('#meet [data-mt="add"][data-k="meet"]'); await typeIn("mt-draft", "가상 모임에서 5분 대화");
  await ev(`document.getElementById("mt-draft").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); true`);
  await waitFor(`/이번 주 걸음 2/.test(document.querySelector("#meet").innerText)`, 5000, "Enter 로 넣기");
  const meetStep = await ev(`[...document.querySelectorAll('#meet .mt-row [data-mt="sdone"]')].find(b => /5분 대화/.test(b.parentElement.innerText)).dataset.id`);
  await press(`#meet .mt-row [data-mt="sdone"][data-id="${meetStep}"]`);
  await waitFor(`/걸음 체크는 만남 횟수로 세지 않아요/.test(document.querySelector("#meet").innerText)`, 5000, "만나서 대화 걸음 했어요");
  ok(/0\s*\/ 1회/.test(await meetTx()), "걸음 체크가 횟수로 들어감");
  ok(await ev(`!!document.querySelector('#meet .mt-msg [data-mt="mopen"]')`), "실제로 만났다면 기록하기 제안");
  /* 실제 만남 기록 — 제안 단추 → 오늘 날짜 · 걸음 글 미리 채움 → 미래 날짜 거절 → 저장 */
  await press('#meet .mt-msg [data-mt="mopen"]');
  ok(await ev(`document.getElementById("mt-fdate").value === ${JSON.stringify(dAgo(0))} && document.getElementById("mt-fnote").value === "가상 모임에서 5분 대화"`), "미리 채움");
  await layoutOk("만남 기록 칸");
  await typeIn("mt-fdate", plusDays(dAgo(0), 1)); await press('#meet [data-mt="fsave"]');
  await waitFor(`/아직 오지 않은 날은 기록할 수 없어요/.test(document.querySelector("#meet").innerText)`, 5000, "미래 거절");
  ok(/0\s*\/ 1회/.test(await meetTx()) && await ev(`!!document.getElementById("mt-fdate")`), "거절 뒤 칸 그대로");
  await typeIn("mt-fdate", dAgo(0)); await press('#meet [data-mt="fkind"][data-k="group"]');
  await typeIn("mt-fnote", "가상 메모 02-000-0000"); await press('#meet [data-mt="fsave"]');
  await waitFor(`/1\\s*\\/ 1회/.test(document.querySelector("#meet").innerText)`, 5000, "기록됨");
  let s = await meetTx();
  ok(/✓ 이번 주 달성/.test(s) && /실제 만남을 기록했어요 — 이번 주 1 \/ 1회 · 달성/.test(s) && /이번 주 실제 만남 1/.test(s) && /모임/.test(s), s);
  ok(!/02-000-0000/.test(s) && /전화 지움/.test(s), "연락처 꼴 지움");
  ok(await ev(`!!document.querySelector('#meet .mt-msg a[href="../bigrock/#a/real"]') && !!document.querySelector('#meet .mt-links a[href="../bigrock/#a/real"]')`), "큰바위 주간 실전 복기 연결");
  ok(await ev(`[...document.querySelectorAll("#ev li.goal")].some(li => li.querySelector(".mark:not(.no)") && /이번 주 실제 만남 1 \\/ 1회 — 달성/.test(li.innerText))`), "근거 칸 ✓ 근거");
  /* 실수 취소 — 한 번 더 묻고 · 되돌리기 */
  await press('#meet [data-mt="mdel"]');
  ok(/이 만남 기록을 지울까요\?[\s\S]*이번 주 횟수에서 빠져요/.test(await meetTx()), "한 번 더 묻기");
  await press('#meet [data-mt="delno"]'); ok(/1\s*\/ 1회/.test(await meetTx()) && !/지울까요/.test(await meetTx()), "그대로 두기");
  await press('#meet [data-mt="mdel"]'); await press('#meet [data-mt="delok"]');
  await waitFor(`/0\\s*\\/ 1회/.test(document.querySelector("#meet").innerText) && document.querySelector('#meet [data-mt="undo"]')`, 5000, "지움");
  ok(/만남 기록을 지웠어요/.test(await meetTx()), "지운 안내");
  await press('#meet [data-mt="undo"]');
  await waitFor(`/1\\s*\\/ 1회/.test(document.querySelector("#meet").innerText) && /되돌렸어요/.test(document.querySelector("#meet").innerText)`, 5000, "되돌림");
  /* 고치기 — 걸음 글 · 만남 날짜 */
  const st1 = await ev(`[...document.querySelectorAll('#meet .mt-row [data-mt="sedit"]')].find(b => /토요일 모임/.test(b.parentElement.innerText)).dataset.id`);
  await press(`#meet [data-mt="sedit"][data-id="${st1}"]`); await typeIn("mt-etext", "가상 일요일 모임으로 고침"); await press('#meet [data-mt="seditok"]');
  await waitFor(`/가상 일요일 모임으로 고침/.test(document.querySelector("#meet").innerText)`, 5000, "걸음 고침");
  await press('#meet [data-mt="medit"]'); await typeIn("mt-fdate", dAgo(1) >= mon(0) ? dAgo(1) : dAgo(0)); await press('#meet [data-mt="fsave"]');
  await waitFor(`/만남 기록을 고쳤어요/.test(document.querySelector("#meet").innerText)`, 5000, "만남 고침");
  d = await meetDoc();
  ok(d.meets.length === 1 && d.steps.length === 2 && d.goals.length === 1, JSON.stringify(d));
  /* 쓴 곳은 rel.meet/main 하나 · 다른 앱 문서는 그대로 */
  const W = await writes(); ok(W.length && W.every(p => p === MP), "다른 곳에 씀 " + W.join(","));
  const all = JSON.parse(await ev(`JSON.stringify(window.__fakeDocs())`));
  Object.keys(WO_SEED).forEach(p => ok(JSON.stringify(all[p].data) === JSON.stringify(WO_SEED[p]), "바뀜 " + p));
  await layoutOk("실전 만남 진행"); ok(!logs.length, logs.join(" | ")); await shot("meet-flow-390");
});
await t("실전 만남 — 쓰기 실패는 그대로 두고 까닭 · 다른 기기 값 지킴 · 겹치면 다시 읽고 한 번 더", async () => {
  const seed = Object.assign({}, SEED, { [MP]: { v: 1, goals: [{ n: 1, from: mon(-1) }], steps: [], meets: [] } });
  await open(390, "#rel", seed);
  await waitFor(`/0\\s*\\/ 1회/.test((document.querySelector("#meet") || {}).innerText || "")`, 6000, "시작된 칸");
  ok(!(await writes()).length, "열기만 하면 안 씀");
  await ev(`localStorage.setItem("__fail", JSON.stringify({ update: "rel.meet/" })); true`);
  await press('#meet [data-mt="add"][data-k="book"]'); await typeIn("mt-draft", "가상 약속 제안"); await press('#meet [data-mt="addok"]');
  await waitFor(`/연결이 안 돼 저장하지 않았어요/.test(document.querySelector("#meet").innerText)`, 5000, "실패 안내");
  ok(await ev(`document.getElementById("mt-draft").value === "가상 약속 제안"`), "쓰던 글 남음");
  ok(!(await meetDoc()).steps.length, "서버 그대로");
  await ev(`localStorage.removeItem("__fail"); true`);
  /* 다른 기기가 그사이 만남을 넣음 → 이 기기의 걸음 저장이 그 값을 지우지 않음 */
  await ev(`window.__fakeRemoteSet(${JSON.stringify(MP)}, { v: 1, goals: [{ n: 1, from: ${JSON.stringify(mon(-1))} }], steps: [], meets: [{ id: "remote", date: ${JSON.stringify(dAgo(0))}, kind: "", note: "가상 다른 기기", at: "x" }] }); true`);
  await ev(`(() => { let n = 0; const p = BRAINY.put; BRAINY.put = (...a) => n++ ? p(...a) : Promise.reject(Object.assign(new Error("가상 겹침"), { code: "conflict" })); return true; })()`);
  const reads0 = await ev(`(window.__FAKELOG || []).filter(x => x[0] === "get" && x[1] === ${JSON.stringify(MP)}).length`);
  await press('#meet [data-mt="addok"]');
  await waitFor(`/이번 주 걸음에 넣었어요/.test(document.querySelector("#meet").innerText)`, 5000, "다시 시도해 저장");
  const reads1 = await ev(`(window.__FAKELOG || []).filter(x => x[0] === "get" && x[1] === ${JSON.stringify(MP)}).length`);
  ok(reads1 - reads0 === 2, "겹침 뒤 한 번 더 읽음 " + (reads1 - reads0));
  const d = await meetDoc(); ok(d.meets.length === 1 && d.meets[0].id === "remote" && d.steps.length === 1, JSON.stringify(d));
  ok(/1\s*\/ 1회/.test(await meetTx()) && /가상 다른 기기/.test(await meetTx()), "다른 기기 기록도 보임");
  ok(!logs.length, logs.join(" | "));
});
await t("실전 만남 — 못 읽음 · 로그인 없음은 0과 따로, 시작 단추 없음 · 다시 읽기 실패는 지난 값 그대로", async () => {
  await open(390, "#rel", SEED);
  await waitFor(`/주 1회로 시작/.test((document.querySelector("#meet") || {}).innerText || "")`, 6000, "칸");
  await ev(`window.__realRead = BRAINY.read; BRAINY.read = () => Promise.reject(Object.assign(new Error("가상 끊김"), { code: "unavailable" })); MEET.st = ""; MEET.at = 0; loadMeet(true); true`);
  await waitFor(`/0과 달라요/.test(document.querySelector("#meet").innerText)`, 5000, "못 읽음");
  ok(!(await ev(`!!document.querySelector('#meet [data-mt="start"]')`)) && await ev(`!!document.querySelector('#meet [data-mt="reload"]')`), "시작 대신 다시 읽기");
  ok(await ev(`[...document.querySelectorAll("#ev li.goal")].some(li => li.querySelector(".mark.no") && /0과 달라요/.test(li.innerText))`), "근거 칸도 미확인");
  await ev(`HAVE_DB = false; MEET.st = ""; MEET.at = 0; loadMeet(true); true`);
  await waitFor(`/로그인하지 않아/.test(document.querySelector("#meet").innerText)`, 5000, "로그인 없음");
  await ev(`HAVE_DB = true; BRAINY.read = window.__realRead; MEET.st = ""; MEET.at = 0; loadMeet(true); true`);
  await waitFor(`document.querySelector('#meet [data-mt="start"]')`, 5000, "다시 읽음");
  await press('#meet [data-mt="start"]'); await waitFor(`/0\\s*\\/ 1회/.test(document.querySelector("#meet").innerText)`, 5000, "시작");
  await ev(`BRAINY.read = () => Promise.reject(new Error("가상 끊김")); true`);
  await press('#meet [data-mt="add"][data-k="find"]'); await press('#meet [data-mt="addok"]');
  await waitFor(`/연결이 안 돼 저장하지 않았어요/.test(document.querySelector("#meet").innerText)`, 5000, "못 읽으면 안 씀");
  await ev(`MEET.at = 0; loadMeet(true); true`);
  await waitFor(`/마지막으로 읽은 기록을 보여요/.test(document.querySelector("#meet").innerText)`, 5000, "지난 값");
  ok(/0\s*\/ 1회/.test(await meetTx()), "지난 값 유지");
  ok((await writes()).length === 1, "쓰기는 시작 한 번 " + (await writes()).join(","));
  await layoutOk("실전 만남 못 읽음"); ok(!logs.length, logs.join(" | "));
});
await t("실전 만남 — 주 바뀜: 이번 주 0부터 · 지난주 한 줄 · 못 한 걸음은 누를 때만 옮김", async () => {
  const lw = mon(-1), seed = Object.assign({}, SEED, { [MP]: { v: 1, goals: [{ n: 1, from: mon(-2) }],
    steps: [{ id: "o1", week: lw, kind: "find", text: "가상 지난주 못 한 걸음", done: false, doneAt: "", at: "x" }, { id: "o2", week: lw, kind: "book", text: "가상 지난주 한 걸음", done: true, doneAt: "x", at: "x" }],
    meets: [{ id: "l1", date: plusDays(lw, 2), kind: "date", note: "", at: "x" }] } });
  await open(390, "#rel", seed);
  await waitFor(`/지난주/.test((document.querySelector("#meet") || {}).innerText || "")`, 6000, "지난주 줄");
  const s = await meetTx();
  ok(/0\s*\/ 1회/.test(s) && /이번 주에 할 걸음을 하나 정해요/.test(s), "이번 주 0부터\n" + s);
  ok(/실제 만남 1 \/ 1회 — 달성/.test(s) && /못 한 걸음 1 — 모임 찾기 가상 지난주 못 한 걸음/.test(s), "지난주 줄\n" + s);
  ok(!(await writes()).length, "주가 바뀌어도 저절로 안 씀");
  await press('#meet [data-mt="carry"]');
  await waitFor(`/못 한 걸음 1개를 이번 주로 옮겼어요/.test(document.querySelector("#meet").innerText)`, 5000, "옮김");
  ok(/다음 한 걸음[\s\S]*가상 지난주 못 한 걸음/.test(await meetTx()) && /지난주에서 옮김/.test(await meetTx()), "이번 주 걸음으로");
  await layoutOk("주 바뀜"); ok(!logs.length, logs.join(" | ")); await shot("meet-week-390");
});
await t("실전 만남 — 한눈에 관계 카드에 이번 주 횟수 · #rel/meet 로 그 칸 · 한눈에 미확인 수가 자리와 같음", async () => {
  const seed = Object.assign({}, SEED, { [MP]: { v: 1, goals: [{ n: 2, from: mon(0) }], steps: [{ id: "s", week: mon(0), kind: "book", text: "가상", done: false, doneAt: "", at: "x" }], meets: [{ id: "a", date: dAgo(0), kind: "", note: "", at: "x" }] } });
  await open(390, "", seed);
  await waitFor(`/실전 만남:\\s*이번 주 1 \\/ 2회/.test(document.querySelector("#view").innerText)`, 6000, "한눈에 줄");
  ok(/남은 1회 · 다음 걸음 약속 잡기/.test(await text()), "남은 · 다음 걸음");
  const un = await ev(`(/미확인 (\\d+)/.exec([...document.querySelectorAll(".l3c")].find(c => /여자친구 사귀기/.test(c.innerText)).innerText) || [])[1] || "0"`);
  await layoutOk("한눈에 실전 만남");
  await press('.l3c a[href="#rel/meet"]');
  await waitFor(`document.querySelector("#meet .mt-big")`, 5000, "그 칸");
  await sleep(300);
  ok(await ev(`Math.abs(document.getElementById("meet").getBoundingClientRect().top) < 120`), "그 칸으로 스크롤");
  const un2 = await ev(`(/미확인 (\\d+)/.exec(document.querySelector("#ev").innerText) || [])[1]`);
  ok(un === un2, "미확인 수 " + un + " vs " + un2);
  ok(!(await writes()).length, "보기만 하면 안 씀");
});
await t("1280 실전 만남 — 왼쪽 칸 머리 아래 · 오른쪽 근거 칸과 숫자가 같음", async () => {
  const seed = Object.assign({}, WO_SEED, { [MP]: { v: 1, goals: [{ n: 1, from: mon(0) }], steps: [], meets: [] } });
  await open(1280, "#rel", seed);
  await waitFor(`document.querySelector("#meet .mt-big")`, 6000, "칸");
  ok(await ev(`(() => { const h = document.querySelector(".head").getBoundingClientRect(), m = document.getElementById("meet").getBoundingClientRect(), e = document.getElementById("ev").getBoundingClientRect(); return m.top > h.top && Math.abs(m.left - h.left) < 2 && e.left > m.right; })()`), "배치");
  ok(await ev(`/이번 주 실제 만남 0 \\/ 1회 — 남은 1회/.test(document.querySelector("#ev").innerText)`), "근거 칸 숫자");
  await layoutOk("1280 실전 만남"); ok(!logs.length, logs.join(" | ")); await shot("meet-1280");
  await open(1280, "#rel/meet", seed);
  await waitFor('document.querySelector("#meet .mt-big")', 6000, "바로가기");
  ok(await ev(`(() => {
    const r = document.querySelector("#meet .mt-big").getBoundingClientRect();
    const h = document.querySelector("#meet h2").getBoundingClientRect();
    return h.top >= document.querySelector("header").getBoundingClientRect().bottom && r.bottom <= innerHeight &&
      document.elementFromPoint(r.left + 10, r.top + r.height / 2)?.closest(".mt-big");
  })() ? true : false`), "컴퓨터 바로가기에서 상단 메뉴가 만남 목표를 가림");
});
for (const w of [390, 320]) await t(`${w} 실전 만남 — 이번 주 밖 기록은 숨지 않음: 접힌 「이전 만남」에서 고치기 · 지우기 · 되돌리기 · 이번 주만 셈 · 문구가 맞음`, async () => {
  const seed = Object.assign({}, SEED, { [MP]: { v: 1, goals: [{ n: 1, from: mon(-1) }], steps: [], meets: [] } });
  await open(w, "#rel", seed);
  await waitFor(`/0\\s*\\/ 1회/.test((document.querySelector("#meet") || {}).innerText || "")`, 6000, "시작된 칸");
  ok(!(await ev(`!!document.querySelector("#meet details.mt-old")`)), "기록 없을 땐 이전 만남 칸 없음");
  /* 지난 날짜로 늦게 적기 — 이번 주 횟수엔 안 듦, 접힌 목록이 펼쳐져 바로 보임 */
  const sun = plusDays(mon(0), -1), sat = plusDays(mon(0), -2);
  await press('#meet [data-mt="mopen"]'); await typeIn("mt-fdate", sun); await typeIn("mt-fnote", "가상 늦게 적은 만남"); await press('#meet [data-mt="fsave"]');
  await waitFor(`/이번 주 밖이라 이번 주 횟수엔 안 들어가요/.test(document.querySelector("#meet").innerText)`, 5000, "지난 날짜 저장 안내");
  let s = await meetTx();
  ok(/0\s*\/ 1회/.test(s) && /\(이번 주 0 \/ 1회\)/.test(s) && /이번 주 실제 만남 0/.test(s), "이번 주는 0\n" + s);
  ok(await ev(`(() => { const d = document.querySelector("#meet details.mt-old"); return !!d && d.open && /이전 만남 기록 1/.test(d.innerText) && /가상 늦게 적은 만남/.test(d.innerText); })()`), "이전 만남에 보임(펼침)");
  await layoutOk(`${w} 이전 만남 펼침`);
  /* 이전 만남 → 이번 주로 고치기 */
  await press('#meet details.mt-old [data-mt="medit"]');
  ok(await ev(`document.getElementById("mt-fdate").value === ${JSON.stringify(sun)}`), "고칠 칸에 그 날짜");
  await typeIn("mt-fdate", dAgo(0)); await press('#meet [data-mt="fsave"]');
  await waitFor(`/이번 주로 옮겨 이번 주 횟수에 들어갔어요/.test(document.querySelector("#meet").innerText)`, 5000, "이번 주로 옮김");
  ok(/1\s*\/ 1회/.test(await meetTx()) && !(await ev(`!!document.querySelector("#meet details.mt-old")`)), "이번 주로 셈 · 이전 칸 사라짐");
  /* 이번 주 → 지난 토요일로 고치기 — 숨지 않고 이전 만남으로 */
  await press('#meet [data-mt="medit"]'); await typeIn("mt-fdate", sat); await press('#meet [data-mt="fsave"]');
  await waitFor(`/옮겨 이번 주 횟수에서 빠졌어요/.test(document.querySelector("#meet").innerText)`, 5000, "밖으로 옮김");
  ok(/0\s*\/ 1회/.test(await meetTx()) && await ev(`document.querySelector("#meet details.mt-old").open`), "0 · 이전 칸 펼침");
  /* 이전 만남 지우기 — 묻는 말 · 지운 말 · 되돌린 말이 이번 주 횟수와 맞음 */
  await press('#meet details.mt-old [data-mt="mdel"]');
  ok(/이 만남 기록을 지울까요\?[\s\S]*이번 주 밖 기록이라 이번 주 횟수는 그대로예요/.test(await meetTx()) && !/이번 주 횟수에서 빠져요/.test(await meetTx()), "묻는 말\n" + await meetTx());
  await layoutOk(`${w} 이전 만남 지울까요`);
  await press('#meet [data-mt="delok"]');
  await waitFor(`/이전 만남 기록을 지웠어요 — 이번 주 횟수는 그대로예요/.test(document.querySelector("#meet").innerText)`, 5000, "지운 말");
  ok(!(await meetDoc()).meets.length && !(await ev(`!!document.querySelector("#meet details.mt-old")`)), "지움");
  await press('#meet [data-mt="undo"]');
  await waitFor(`/되돌렸어요 — 이전 만남에 다시 있어요/.test(document.querySelector("#meet").innerText)`, 5000, "되돌림");
  const d = await meetDoc();
  ok(d.meets.length === 1 && d.meets[0].date === sat && d.meets[0].note === "가상 늦게 적은 만남" && /0\s*\/ 1회/.test(await meetTx()), JSON.stringify(d));
  /* 이번 주 기록 지우기 말은 그대로 「빠졌어요」 */
  await press('#meet [data-mt="mopen"]'); await press('#meet [data-mt="fsave"]');
  await waitFor(`/실제 만남을 기록했어요 — 이번 주 1 \\/ 1회 · 달성/.test(document.querySelector("#meet").innerText)`, 5000, "이번 주 기록");
  await press('#meet .mt-sec [data-mt="mdel"]'); ok(/이번 주 횟수에서 빠져요/.test(await meetTx()), "이번 주 묻는 말");
  await press('#meet [data-mt="delok"]');
  await waitFor(`/만남 기록을 지웠어요 — 이번 주 횟수에서 빠졌어요\\(이번 주 0 \\/ 1회\\)/.test(document.querySelector("#meet").innerText)`, 5000, "이번 주 지운 말");
  await layoutOk(`${w} 이전 만남 끝`); ok(!logs.length, logs.join(" | ")); await shot(`meet-older-${w}`);
});
await t("실전 만남 — 켜 둔 채 날짜 전환 · 창으로 돌아오면 다른 기기 값 · 쓰던 글 그대로 · 읽기 겹치지 않음", async () => {
  const seed = Object.assign({}, SEED, { [MP]: { v: 1, goals: [{ n: 1, from: mon(-1) }], steps: [], meets: [{ id: "a", date: dAgo(0), kind: "", note: "", at: "x" }] } });
  await open(390, "#rel", seed);
  await waitFor(`/1\\s*\\/ 1회/.test((document.querySelector("#meet") || {}).innerText || "")`, 6000, "칸");
  const reads = () => ev(`(window.__FAKELOG || []).filter(x => x[0] === "get" && x[1] === ${JSON.stringify(MP)}).length`);
  const remote = n => ev(`window.__fakeRemoteSet(${JSON.stringify(MP)}, { v: 1, goals: [{ n: 1, from: ${JSON.stringify(mon(-1))} }], steps: [], meets: Array.from({ length: ${n} }, (_, i) => ({ id: "r" + i, date: ${JSON.stringify(dAgo(0))}, kind: "", note: "가상 다른 기기 " + i, at: "x" })) }); true`);
  const back = () => ev(`MEET.at -= 16000; window.dispatchEvent(new Event("focus")); document.dispatchEvent(new Event("visibilitychange")); true`);
  /* 다른 기기에서 저장하고 창으로 돌아옴 — 포커스 · 화면 보임이 같이 와도 읽기는 한 번 */
  await remote(2); let r0 = await reads();
  await back();
  await waitFor(`/2\\s*\\/ 1회/.test(document.querySelector("#meet").innerText)`, 5000, "돌아오면 새 값");
  ok(await reads() === r0 + 1, "읽기 " + (await reads() - r0) + "번");
  r0 = await reads(); await ev(`window.dispatchEvent(new Event("focus")); true`); await sleep(300);
  ok(await reads() === r0, "15초 안 다시 읽음");
  /* 걸음을 쓰는 중에 돌아옴 — 숫자는 바로 새로, 쓰던 글 · 초점 · 커서 그대로 */
  await press('#meet [data-mt="add"][data-k="find"]'); await typeIn("mt-draft", "가상 쓰던 걸음");
  const caret = `(() => { const el = document.getElementById("mt-draft"); return !!el && el === document.activeElement && el.value === "가상 쓰던 걸음" && el.selectionStart === 2; })()`;
  await ev(`document.getElementById("mt-draft").focus(); document.getElementById("mt-draft").setSelectionRange(2, 2); true`);
  await remote(3); r0 = await reads(); await back();
  await waitFor(`/3\\s*\\/ 1회/.test(document.querySelector("#meet").innerText)`, 5000, "쓰는 중에도 새 숫자");
  ok(await reads() === r0 + 1, "읽음");
  ok(await ev(caret), "쓰던 글 · 초점 · 커서 그대로");
  /* 한글 조합 중이면 조합이 끝날 때까지 미룸 — 조합이 끊기지 않게 */
  await ev(`document.getElementById("mt-draft").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); true`);
  await remote(4); r0 = await reads(); await back();
  await waitFor(`MEET.pend === true`, 5000, "조합 중엔 미룸");
  ok(/3\s*\/ 1회/.test(await meetTx()) && await ev(caret), "조합 중 그대로");
  await ev(`document.getElementById("mt-draft").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); true`);
  await waitFor(`/4\\s*\\/ 1회/.test(document.querySelector("#meet").innerText)`, 5000, "조합 끝나면 새 숫자");
  ok(await ev(caret), "그린 뒤에도 쓰던 글 · 커서");
  /* 켜 둔 채 다음 주 월요일 — 이번 주 0부터 · 지난주 한 줄 · 한 번 새로 읽음 · 쓰던 글 그대로 */
  r0 = await reads();
  await ev(`window.__realToday = MEETDESK.today; MEETDESK.today = () => ${JSON.stringify(plusDays(mon(0), 7))}; meetTick(); true`);
  await waitFor(`/0\\s*\\/ 1회/.test(document.querySelector("#meet").innerText) && /지난주/.test(document.querySelector("#meet").innerText)`, 5000, "월요일 넘김");
  const s = await meetTx();
  ok(/실제 만남 4 \/ 1회 — 달성/.test(s) && /이전 만남 기록 4/.test(s) && /7일 남음/.test(s), "지난주 줄 · 이전 기록\n" + s);
  await waitFor(`!MEET.reading`, 5000, "읽기 끝"); await sleep(200);
  ok(await reads() === r0 + 1, "날짜가 바뀌면 한 번 읽음 " + (await reads() - r0));
  ok(await ev(`document.getElementById("mt-draft").value === "가상 쓰던 걸음"`), "날짜가 바뀌어도 쓰던 글");
  r0 = await reads(); await ev(`meetTick(); meetTick(); true`); await sleep(300);
  ok(await reads() === r0, "같은 날 다시 읽지 않음");
  ok(!(await writes()).length, "보기 · 새로 읽기만으로는 안 씀");
  await ev(`MEETDESK.today = window.__realToday; true`);
  await layoutOk("날짜 전환"); ok(!logs.length, logs.join(" | "));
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
  const html = readFileSync(join(REPO, "l3", "index.html"), "utf8"), plain = readFileSync(join(REPO, "_dev", "plain", "l3", "index.html"), "utf8"), NM = mm[1];
  ok(!html.includes(NM), "실명 " + (html.split(NM).length - 1) + "곳");
  ok(!/님, 무엇을 도와드릴까요/.test(html), "인사에 이름 자리");
  for (const f of ["l3.html", "l3-desk.js", "l3-workout.js", "l3-meet.js", "l3-brainy.js"]) ok(!readFileSync(join(REPO, "src", f), "utf8").includes(NM), "원본 " + f);
  // 이름이 없는 원본은 조립 결과에 글자 하나 안 바뀌고 들어감 — 페이지 전체 공백 · 기호 치환이 없다는 것
  for (const f of ["l3-desk.js", "l3-workout.js", "l3-meet.js", "l3-brainy.js"]) ok(plain.includes(readFileSync(join(REPO, "src", f), "utf8").trim()), "원본 그대로 " + f);
});
P.close(); chrome.close(); server.close();
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
