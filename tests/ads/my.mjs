#!/usr/bin/env node
/* 광고 한눈에 「광고」 탭 · 광고 실습 「바로 진행」 화면 시험 (2026-12-29). 꾸민 자료만 · 서버는 가짜 · 바깥 연결 없음.
   돌리기: python3 build.py && node tests/ads/my.mjs   · 캡처: SHOTS=<폴더> node tests/ads/my.mjs */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = (process.argv[2] || "").split(",").filter(Boolean), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const Z = { imp: 0, clk: 0, cost: 0, conv: 0, rank: null };
const login = (site, id) => ({ site, id, how: "꾸민 로그인", account: "꾸민 계정", url: "https://example.com/" + site, seen: "2026-12-29" });
const brand = (id, name, plan, channels, o) => Object.assign({ id, name, product: name + " 상품", plan, goal: "구매", naverMatch: [name], channels, store: false }, o);
const HUB = { channels: { naver: { name: "네이버", full: "네이버 검색광고" }, meta: { name: "메타", full: "메타" }, google: { name: "구글", full: "구글" } }, order: ["naver", "meta", "google"], rules: { adjust: 30, stop: 50, lines: [] }, checks: { block: ["비즈머니 잔액", "노출 흐름"] }, limits: {}, changes: [],
  logins: { naver: login("네이버 광고", "fakenaver01"), meta: login("메타", "꾸민 이름"), google: login("구글 애즈", "very.long.fake.account.name@example.com"), store: login("스토어", "store.fake@example.com") },
  brands: [ brand("a", "가게", "p1", { naver: { login: "naver", plan: "검색 광고", tasks: ["N1"] }, meta: { login: "meta", state: "준비", now: "켠 광고 없음", plan: "사진 광고", tasks: ["M1"] }, google: { state: "안 함", now: "하지 않기로 정함", plan: "안 하는 이유" } }, { store: true }),
    brand("b", "대여", "p2", { naver: { login: "naver", site: "fake.example", plan: "검색", tasks: [] }, meta: { login: "meta", state: "준비", plan: "문의", tasks: ["M1"] }, google: { login: "google", state: "준비", now: "캠페인 0개", plan: "검색", tasks: [] } }), brand("c", "계획없음", "", {}) ] };
const camp = (id, name, on) => ({ id, name, type: "WEB_SITE", on, budget: 7000, start: "2026-11-01", from: "2026-11-01", tracking: true, detail: on, s7: Z, today: Z, all: on ? { ...Z, imp: 9000, clk: 40, cost: 9000 } : undefined, daily: [] });
const task = (id, title, track, status, o) => Object.assign({ id, title: "T-" + title, week: 1, track, products: ["p1", "p2"], status, exists: true, estimate: "1시간", crit: [{ box: 0, t: "꾸민 기준", done: false }, { box: 1, t: "둘", done: true }], book: { glance: "꾸민", memo: [], more: "", quiz: [] } }, o);
const PLAN = { title: "광고 실습", subtitle: "시험", channels: { naver: { short: "네이버", name: "네이버" }, meta: { short: "메타", name: "메타" } }, order: { channels: ["naver", "meta"], products: ["p1", "p2"] }, products: { p1: { name: "상품 A", full: "상품 A" }, p2: { name: "상품 B", full: "상품 B" } },
  weeks: [{ week: 1, label: "첫 주" }], tracks: [{ id: "common", name: "공통 기반" }, { id: "naver", name: "네이버" }, { id: "meta", name: "메타" }], principles: [], budgetShare: { note: "", p1: {}, p2: {} }, glossary: [], metrics: {}, metricSlots: [], learningLinks: [], boards: [], tools: [] };
const rpt = o => "```report\n" + JSON.stringify(Object.assign({ say: "", done: [], review: [], next: "", decide: [] }, o)) + "\n```";
const talk = (q, a, ms, o) => ({ at: iso(ms), title: "대화", past: [], turns: [{ role: "user", content: q, at: iso(ms) }, Object.assign({ role: "assistant", content: a, at: iso(ms) }, o)] });
const SEED = {
  "ah.data/main": { hub: HUB, plan: { products: PLAN.products, budgetShare: {} }, metrics: { slots: [], values: {} }, store: { ok: false, error: "x" }, updatedAt: iso(),
    naver: { ok: true, at: iso(), campaigns: [camp("c1", "가게 파워링크 아주 긴 캠페인 이름을 넣어 줄이 바뀌는지 본다", true), camp("c2", "가게 옛 광고", false)], groups: [], keywords: [], bizmoney: { amt: 109, lock: true, url: "https://example.com/pay" }, sites: [{ name: "s", url: "https://fake.example", pc: "UNDER_REVIEW", mobile: "UNDER_REVIEW" }] } },
  "ad.data/main": { plan: PLAN, updatedAt: iso(), tasks: [task("C1", "공통 계정 준비", "common", "진행"), task("C2", "결정 기다리는 과", "common", "할일"), task("N1", "보류된 입찰 과", "naver", "보류"), task("M1", "메타 과", "meta", "할일")] },
  "ad.talk/C1": talk("앞에 한 말", rpt({ say: "앞 답" }), -9e5), "ad.talk/C2": talk("해 줘", rpt({ say: "물음", decide: [{ q: "무엇으로 할까요", pick: ["가", "나"] }] }), -8e5)
};
const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(x => x.value || x.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const url = e.request.url;
  if (/supabase(\.min)?\.js/.test(url)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (url.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable"); await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)};
  window.__AI_DELAY = 60000;` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); } throw new Error("기다려도 안 됨: " + what); }
async function size(w, h) { h = h || (w < 700 ? 844 : 900); await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700 }); }
async function open(path, ready, before) {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(120);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), ${before || "1"}, true`);
  await P.send("Page.navigate", { url: BASE + path }); await sleep(200); await waitFor(ready, 12000);
}
const ADS = `document.querySelectorAll(".mybrand").length`, ok = (c, m) => { if (!c) throw new Error(m); };
const text = s => ev(`(document.querySelector(${JSON.stringify(s)}) || {}).textContent || ""`), click = s => ev(`document.querySelector(${JSON.stringify(s)}).click()`);
const turns = id => ev(`((window.__fakeDocs()["ad.talk/${id}"] || {}).data || { turns: [] }).turns.filter(t => t.role === "user").map(t => t.content)`);
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
let fail = 0;
async function test(no, name, fn) { if (ONLY.length && !ONLY.includes(String(no))) return; logs = []; try { await fn(); ok(!logs.length, "콘솔 오류: " + logs.slice(0, 3).join(" / ")); console.log(`✓ ${no}. ${name}`); } catch (e) { fail++; console.log(`✗ ${no}. ${name}\n   ${e.message} ${logs.slice(0, 3).join(" / ")}`); await shot("실패-" + no); } }

await test(1, "첫 화면 — 계획 있는 사업 둘 · 매체마다 아이디 · 막힌 광고는 멈춤", async () => {
  await size(390); await open("/ads/index.html", ADS);
  ok(await ev(ADS) === 2, "사업 카드 수"); const a = await text(".mybrand");
  ok(a.includes("fakenaver01") && a.includes("꾸민 이름") && a.includes("store.fake@example.com"), "아이디"); ok(a.includes("⛔ 멈춤") && !a.includes("집행 중"), "멈춤 표시");
  ok((await text("#my-b-naver")).includes("fake.example 심사 중"), "심사 상태"); await shot("광고-390");
});
await test(9, "기다리는 일 전부 — 막힌 광고 한 줄 · 진행 중 · 아직 안 한 실습은 접힘", async () => {
  for (const w of [320, 1280]) { await size(w); await open("/ads/index.html", ADS); const c = await text(".opencard");
    ok(/기다리는 일/.test(c) && (c.match(/광고 멈춤/g) || []).length === 1, "막힌 광고: " + c); ok(/아직 시작 안 한 실습 \d+개/.test(c), "남은 실습: " + c);
    await ev(`document.querySelector(".opencard details").open = true`); await sleep(80); await ev(`render()`); ok(await ev(`document.querySelector(".opencard details").open`), "다시 그리니 접힘");
    ok(await ev(`document.documentElement.scrollWidth - innerWidth`) <= 0, w + " 가로 넘침"); await shot("광고-기다림-" + w); }
});
await test(2, "누르면 바로 펼침 · 다시 누르면 접힘 · 주소로 바로 열림 · 넘침 없음 · 누를 곳 44", async () => {
  for (const w of [320, 390, 1280]) { await size(w); await open("/ads/index.html", ADS);
    for (const k of ["a/naver", "a/meta", "a/google", "b/google"]) { await click(`[data-op="${k}"]`); await sleep(80);
      ok(await ev(`document.querySelectorAll(".chbody").length`) === 1 && (await ev(`location.hash`)) === "#ads/" + k, "펼침 " + k); ok(await ev(`document.documentElement.scrollWidth - innerWidth`) <= 0, w + " 가로 넘침 " + k);
      ok(await ev(`document.querySelector('[data-op="${k}"]') === document.activeElement`), "키보드 자리");
      if (w < 700) { const s = await ev(`[...document.querySelectorAll("#view button,#view a.btn,#view summary")].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.textContent.slice(0, 20))`); ok(!s.length, "44px 아래: " + s); }
      await shot(`펼침-${w}-${k.replace("/", "-")}`); }
    await click('[data-op="b/google"]'); ok(await ev(`document.querySelectorAll(".chbody").length`) === 0, "접힘"); }
  await open("/ads/index.html#ads/b/google", `document.querySelector("#my-b-google.open")`); await open("/ads/index.html#now", `document.querySelector(".banner")`);
});
await test(3, "브랜드 고르기 · 계획 없는 브랜드 · 다른 탭", async () => {
  await size(390); await open("/ads/index.html", ADS); await click('#brands [data-brand="b"]'); await sleep(80); ok(await ev(ADS) === 1, "한 사업만");
  await click('#brands [data-brand="c"]'); await sleep(80); ok((await text("#view")).includes("광고 계획이 없어요"), "없는 까닭"); await click('#view [data-brand="all"]'); await sleep(80); ok(await ev(ADS) === 2, "모두");
  for (const v of ["now", "metrics", "control", "log"]) { await ev(`location.hash = "${v}"`); await sleep(120); ok((await ev(`document.getElementById("view").innerHTML.length`)) > 100, v); }
});
await test(4, "▶ 바로 진행 → 광고 실습 그 과가 열리고 한 번만 보내짐 · 앞 대화 유지", async () => {
  await size(390); await open("/ads/index.html", `document.querySelector(".nextdo [data-lesson]")`); await click(".nextdo [data-lesson]");
  await waitFor(`location.pathname.includes("/ad/") && window.__fakeDocs && ((window.__fakeDocs()["ad.talk/C1"] || {}).data || {turns:[]}).turns.length === 4`, 12000, "저절로 보냄"); await sleep(600);
  const L = await turns("C1"); ok(L.length === 2 && L[0] === "앞에 한 말" && /^C1 진행/.test(L[1]), JSON.stringify(L)); await shot("바로진행-390");
  await P.send("Page.reload"); await sleep(2500); ok((await turns("C1")).length === 2, "새로고침에 또 보냄");
});
await test(5, "주소만 · 오래된 표시로는 시작하지 않음", async () => {
  for (const b of ["1", `sessionStorage.setItem("ad.go", JSON.stringify({ id: "C1", at: Date.now() - 200000 }))`, `sessionStorage.setItem("ad.go", "깨진 글")`]) { await open("/ad/index.html#book/C1", `document.getElementById("wt-in")`, b); await sleep(1200); ok((await turns("C1")).length === 1, "보내짐 " + b); }
});
await test(6, "내 답을 기다리는 과 · 이미 도는 과는 또 보내지 않음", async () => {
  await open("/ad/index.html#book/C2", `document.getElementById("wt-in")`, `sessionStorage.setItem("ad.go", JSON.stringify({ id: "C2", at: Date.now() }))`); await sleep(1500); ok((await turns("C2")).length === 1, "질문 앞에 보냄");
});
await test(7, "대화를 늦게 읽어도 다 읽은 뒤 저절로 보냄", async () => {
  await open("/ad/index.html#book/C1", `document.getElementById("wt-in")`, `localStorage.setItem("__latp", JSON.stringify({ "ad.talk/": 1200 })), sessionStorage.setItem("ad.go", JSON.stringify({ id: "C1", at: Date.now() }))`);
  await waitFor(`((window.__fakeDocs()["ad.talk/C1"] || {}).data || {turns:[]}).turns.length === 4`, 9000, "늦은 전송"); ok((await turns("C1"))[0] === "앞에 한 말", "앞 대화 덮음");
});
await test(8, "광고 실습 오늘 카드 — 진행 중인 과도 한 번에 시작", async () => {
  await size(390); await open("/ad/index.html", `document.querySelector("#today .btn.primary")`); 
  ok(await ev(`!!document.querySelector("#today [data-adopen='C2']")`), "내 차례가 먼저"); 
  await ev(`document.body.insertAdjacentHTML("beforeend", '<button id="t8" data-run="C1">x</button>')`); await click("#t8"); await waitFor(`((window.__fakeDocs()["ad.talk/C1"] || {}).data || {turns:[]}).turns.length === 4`, 6000, "실습 앱 단추");
  await ev(`location.hash = "#run"`); await sleep(200); await click("#t8"); await sleep(700); ok((await turns("C1")).length === 2, "도는 중에 또 보냄");
});
for (const [no, kind] of [[10, "run"], [11, "done"]]) await test(no, "지난 화면 사본이 있어도 서버의 새 대화를 덮지 않음 — 다른 기기에서 " + (kind === "run" ? "도는 중" : "끝냄"), async () => {
  await size(390); await open("/ad/index.html#book/C1", `document.getElementById("wt-in")`); await sleep(2600);   // 사본 저장(1.5초)
  ok(await ev(`new Promise(r => { const q = indexedDB.open("brainy-cache", 1); q.onsuccess = () => { const g = q.result.transaction("kv").objectStore("kv").getAllKeys(); g.onsuccess = () => { r(g.result.length); q.result.close(); }; }; })`) > 0, "사본이 없어 시험이 안 됨");
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")), at = new Date().toISOString(), o = d["ad.talk/C1"].data;
    d["ad.talk/C1"] = { updated_at: at, data: { at, title: "x", past: [], turns: o.turns.concat([{ role: "user", content: "다른 기기 말", at }, { role: "assistant", content: ${kind === "run" ? `"", wait: true, rid: "r-other"` : `"다른 기기 답"`}, at }]) } };
    localStorage.setItem("__fakedb", JSON.stringify(d)); localStorage.setItem("__lat", "1500"); return true; })()`);
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150); await ev(`sessionStorage.setItem("ad.go", JSON.stringify({ id: "C1", at: Date.now() })), true`);
  await P.send("Page.navigate", { url: BASE + "/ad/index.html#book/C1" }); await sleep(7000);
  const L = await ev(`JSON.parse(localStorage.getItem("__fakedb"))["ad.talk/C1"].data.turns.filter(t => t.role === "user").map(t => t.content)`);
  ok(L[0] === "앞에 한 말" && L[1] === "다른 기기 말", "다른 기기 대화가 지워짐 " + JSON.stringify(L)); ok(L.length === (kind === "run" ? 2 : 3), "보낸 수 " + JSON.stringify(L));
});
await test(12, "내 답을 기다리는 실습은 기다리는 일 맨 위 · 답하기로 열고 시작하지 않음", async () => {
  await size(390); await open("/ads/index.html", `document.querySelector('.opencard a[href*="C2"]')`);
  ok(/✋ 내 답을 기다려요/.test(await ev(`document.querySelector('.opencard a[href*="C2"]').closest("li").innerText`)) && !await ev(`!!document.querySelector('.opencard details a[href*="C2"]')`), "접힌 곳에 숨음");
  await shot("광고-답할것-390"); await click('.opencard a[href*="C2"]'); await waitFor(`location.pathname.includes("/ad/") && document.getElementById("wt-in")`); await sleep(1000); ok((await turns("C2")).length === 1, "저절로 보냄");
});
await test(13, "업무방에서 물은 것은 그 방으로 바로 열림", async () => {
  await size(390); await open("/ads/index.html", ADS); await ev(`TALK["wk-M1-camp"] = TALK.C2, render(), true`);
  await click('.opencard a[href$="#book/M1/wk/camp"]'); await waitFor(`location.pathname.includes("/ad/") && /매체별 캠페인/.test(document.getElementById("wt").innerText)`, 8000, "업무방");
});
P.close(); chrome.close(); server.close(); process.exit(fail ? 1 : 0);
