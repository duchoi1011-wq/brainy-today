#!/usr/bin/env node
/* 🧵 「골라서 T3로 한번에」(home-day.js dayT3Of · dayT3Box · dayT3Act) — 조립한 홈을 머리 없는 Chrome 으로 (서버는 가짜). 바깥 연결 · T3 실행 없음.
   돌리기: python3 build.py && node tests/home/t3all.mjs   (화면 사진: SHOT=폴더)
   1 고른 것만 표시 저장 · 되돌리기  2 모두 고르기 · 이미 넘긴 일은 상태와 열기만  3 · 4 폰 390 · 320  5 저장 실패 · 맥이 막은 일 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const ONLY = process.argv[2] || "";
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [], logs = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}

const { launch, openPage, sleep } = await import("../px/cdp.mjs");
const { SEED: BASE, TODAY } = await import("./fixtures.mjs");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const A = "따로 콘텐츠 대본 쓰기", B = "하위 일 하나", C = "강의 실습 마치기 Part 3", D = "어디에도 없는 일";
const SEED = JSON.parse(JSON.stringify(BASE));
const row = (id, task, o) => Object.assign({ id, text: task, raw: "", task, kind: "task", src: "직접", state: "todo", at: new Date().toISOString() }, o);
SEED["day/" + TODAY] = { date: TODAY, updatedAt: new Date().toISOString(), items: [
  row("d1", A), row("d2", B, { src: "어제", pickDay: "2026-01-01", pickWk: "wk-00000000" }), row("d3", C, { src: "고름" }),
  row("d4", "", { text: "장보기", kind: "daily" }), row("d5", D, { state: "done" })] };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASEU = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
const P = await openPage(chrome.port);
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASEU)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` });
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
await size(1280, 900);
const ev = x => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function home(hash) {
  await P.send("Page.navigate", { url: BASEU + "/home/index.html#today" }); await sleep(250);
  await P.send("Page.navigate", { url: BASEU + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  await P.send("Page.navigate", { url: BASEU + "/home/index.html" + hash }); await sleep(200);
  await waitFor(`document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`, 12000, "홈 화면");
  await sleep(300);
}
const docs = () => ev(`window.__fakeDocs()`);
const shot = async n => { if (!process.env.SHOT) return; const r = await P.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(process.env.SHOT + "/" + n + ".png", Buffer.from(r.data, "base64")); };
const items = () => ev(`window.__fakeDocs()["day/${TODAY}"].data.items`);
const Q = a => `document.querySelector('[data-act="${a}"]')`, BOX = `document.querySelector(".dq-t3")`, PICK = id => `document.querySelector('[data-act="dayt3pick"][data-id="${id}"]')`;
const open = async () => { await home("#today/run"); await waitFor(`${Q("dayt3open")} && !${Q("dayt3open")}.disabled`, 8000, "단추"); await ev(`${Q("dayt3open")}.click()`); await waitFor(`document.querySelector(".dq-t3-l")`, 4000, "고르는 목록"); };
const marked = n => waitFor(`window.__fakeDocs()["day/${TODAY}"].data.items.filter(x => x.pickAll).length === ${n}`, 4000, "저장 " + n);

await test(1, "고른 것만 넘김 · 되돌리기", async () => {
  await open();
  ok((await ev(`document.querySelectorAll('[data-act="dayt3pick"]').length`)) === 3, "고를 수 있는 수: " + await ev(`${BOX}.textContent`));
  ok(/장보기\s*연결된 태스크가 없어요/.test(await ev(`${BOX}.textContent`)), "못 넘기는 이유");
  ok(await ev(`${Q("dayt3go")}.disabled`), "안 골랐는데 눌림"); ok(!(await ev(`!!document.querySelector(".dq-list")`)), "목록이 두 벌");
  await ev(`${PICK("d1")}.click()`); await ev(`${PICK("d2")}.click()`); await ev(`${PICK("d3")}.click()`); await ev(`${PICK("d3")}.click()`);
  await waitFor(`document.activeElement === ${PICK("d3")}`, 2000, "고른 줄에 초점이 남음");
  ok(/고른 2개/.test(await ev(`${Q("dayt3go")}.textContent`)), "고른 수"); await shot("pc-pick");
  ok((await items()).every(x => !x.pickAll), "고르기만 했는데 저장");
  await ev(`${Q("dayt3go")}.click()`); await marked(2);
  const L = await items();
  for (const x of L.slice(0, 2)) ok(x.pickDay === TODAY && /^wk-[0-9a-f]{8}$/.test(x.pickWk) && x.pickWk !== "wk-00000000" && x.state === "todo", "표시 " + JSON.stringify(x));
  ok(!L[2].pickDay && !L[3].pickDay && !L[4].pickDay, "안 고른 일에 표시");
  await waitFor(`document.querySelector(".dq-list") && /시작 대기 2/.test(${BOX}.textContent)`, 4000, "대기 표시"); await shot("pc-after");
  await ev(`(() => { const b = document.querySelector('.dq-t3 [data-act="dayundo"]'), r = b.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) throw new Error("되돌리기가 화면 밖"); b.click(); })()`); await marked(0);
});
await test(2, "모두 고르기 · 이미 넘긴 일은 상태와 열기만", async () => {
  await open(); await ev(`${Q("dayt3every")}.click()`); ok(/고른 3개/.test(await ev(`${Q("dayt3go")}.textContent`)), "모두"); await ev(`${Q("dayt3go")}.click()`); await marked(3);
  const L = await items(), S2 = JSON.parse(JSON.stringify(SEED)), now = new Date().toISOString();
  S2["day/" + TODAY].items = L;
  const T = n => S2["pw.data/main"].tasks.find(t => t.name === n), link = (wk, o) => Object.assign({ env: "aaaaaaaa-bbbb-cccc", th: "thread-test1", wk, pick: TODAY, runVerified: true, run: "rn-" + "0".repeat(20), sent: now, at: now }, o);
  T(A).t3 = link(L[0].pickWk, { st: "run", waiting: true }); T(B).t3 = link(L[1].pickWk, { st: "end", run: "rn-" + "1".repeat(20), th: "mcp:aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" }); T(C).t3 = { wk: L[2].pickWk, pick: TODAY, st: "unconfirmed" };
  const id = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(S2)};` })).identifier;
  await open(); await waitFor(`/답변 대기/.test(${BOX}.textContent)`, 8000, "상태");
  const t = await ev(`${BOX}.textContent`); ok(/결과 도착/.test(t) && /확인 필요/.test(t) && /새로 넘길 일이 없어요/.test(t), t);
  ok(!(await ev(`!!${Q("dayt3pick")} || !!${Q("dayt3go")}`)), "다시 보낼 수 있음");
  ok((await ev(`document.querySelectorAll('.dq-t3-l a[href^="t3code://threads/"]').length`)) === 2, "대화 열기"); await shot("pc-sent");
  await ev(`${Q("dayt3no")}.click()`); await waitFor(`document.querySelector(".dq-list")`, 4000, "닫기");
  for (const w of [1280, 390, 320]) {
    await size(w, 800, w < 700); await sleep(100);
    const links = await ev(`[...document.querySelectorAll(".dq-list .dq-continue")].map(b=>[b.closest("li").dataset.id,b.hash,b.textContent,b.offsetHeight,b.scrollWidth<=b.clientWidth+1])`);
    ok(links.length === 2 && links.every(([k, h, label, height, fits]) =>
      (k === "d1" || k === "d2") && h === "#t3chat/rn-" + (k === "d1" ? "0" : "1").repeat(20) && label === "T3 대화 이어가기" && height >= 44 && fits), JSON.stringify(links));
    ok(await ev(`document.documentElement.scrollWidth<=innerWidth+1 && /업무 대화방/.test(document.querySelector(".dq-now").textContent)`), "오늘 카드 " + w);
  }
  await size(1280,900);
  await ev(`document.querySelector('.dq-list [data-id="d1"] .dq-continue').click()`);
  await waitFor(`!!document.querySelector('#tc-dialog')`, 4000, "카드에서 대화 열기");
  await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: id });
});
for (const [no, w] of [[3, 390], [4, 320]]) await test(no, "폰 " + w + " — 넘침 없음 · 44px", async () => {
  await size(w, 800, true); await open(); await ev(`${PICK("d1")}.click()`);
  ok(await ev(`document.documentElement.scrollWidth <= ${w + 1}`), "가로 넘침");
  ok(await ev(`[...${BOX}.querySelectorAll("button, a")].every(b => b.getBoundingClientRect().height >= 44 && b.scrollWidth <= b.clientWidth + 1)`), "단추 크기");
  await ev(`${BOX}.scrollIntoView({ block: "start" }); window.scrollBy(0, -150)`); await sleep(150);
  ok(await ev(`(() => { const r = ${Q("dayt3go")}.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e && !!e.closest('[data-act="dayt3go"]'); })()`), "보내는 단추가 가려짐");
  await shot("phone-" + w); await size(1280, 900);
});

await test(5, "저장 실패는 단추 옆에 · 고른 것 유지 · 맥이 막은 일은 못 고름", async () => {
  await size(390, 740, true);
  const S3 = JSON.parse(JSON.stringify(SEED));
  await open(); await ev(`${Q("dayt3every")}.click()`); await ev(`${Q("dayt3go")}.click()`); await marked(3);
  const L = await items(), T = n => S3["pw.data/main"].tasks.find(t => t.name === n);
  T(B).t3 = { wk: L[1].pickWk, pick: "2026-12-30", st: "unconfirmed", block: true };
  T(C).t3 = { env: "aaaaaaaa-bbbb-cccc", th: "thread-test1", wk: L[2].pickWk, st: "run", runVerified: true, run: "rn-" + "0".repeat(20), at: new Date().toISOString() };
  const id = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(S3)};` })).identifier;
  await open(); await waitFor(`/확인하지 못했어요/.test(${BOX}.textContent)`, 8000, "막힌 이유");
  ok((await ev(`document.querySelectorAll('[data-act="dayt3pick"]').length`)) === 1, "막힌 일 · 직접 돌리는 일을 고를 수 있음");
  await ev(`${PICK("d1")}.click()`);
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "day/" })), true`); await ev(`${Q("dayt3go")}.click()`);
  await waitFor(`${BOX}.querySelector(".dq-msg.err")`, 4000, "실패 문구"); await sleep(150);
  ok(await ev(`(() => { const r = ${BOX}.querySelector(".dq-msg.err").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()`), "실패 문구가 화면 밖");
  ok(/고른 1개/.test(await ev(`${Q("dayt3go")}.textContent`)), "고른 것 사라짐"); ok(!(await items()).some(x => x.pickAll), "실패했는데 저장됨"); await shot("phone-fail");
  await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: id }); await size(1280, 900);
});

await test(13, "공통 대화창 · 맥만 T3 주소 · 터치와 잘못된 주소는 숨김", async () => {
  await size(1280, 900);
  await P.send("Page.navigate", { url: BASEU + "/__blank" }); await sleep(200);
  await ev('localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__ai_delay","60000"); true');
  await P.send("Page.navigate", { url: BASEU + "/course/index.html" });
  await waitFor('window.BRAINY_CHAT && !document.querySelector("#bc-fab").hidden');
  await ev('Object.defineProperty(navigator,"platform",{value:"MacIntel",configurable:true});BRAINY_CHAT.ask("주소 시험"); true');
  const key = "Object.keys(__fakeDocs()).find(x=>x.startsWith('ai/'))";
  await waitFor(key);
  const id = (await ev(key)).slice(3), th = "mcp:aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
  await ev(`__fakeRemoteSet("ai_out/${id}",{status:"끝",text:"완료",t3:{env:"test-env-1",th:"${th}"}});true`);
  await waitFor('!BRAINY_CHAT.busy()', 14000);
  ok(await ev(`document.querySelector(".bc-thread")?.getAttribute("href")==="t3code://threads/test-env-1/${encodeURIComponent(th)}"`), "맥 주소");
  await size(390, 820, true); await ev("BRAINY_CHAT.open();true");
  ok(!await ev('!!document.querySelector(".bc-thread")'), "터치 주소");
  await size(1280,900);
  await ev('BRAINY_CHAT.ask("다음");true');
  const other = `Object.keys(__fakeDocs()).find(x=>x.startsWith("ai/")&&x!=="ai/${id}")`;
  await waitFor(other);
  const id2 = (await ev(other)).slice(3);
  await ev(`__fakeRemoteSet("ai_out/${id2}",{status:"끝",text:"완료",t3:{env:"test-env-1",th:"bad/other"}});true`);
  await waitFor('!BRAINY_CHAT.busy()', 14000);
  ok(!await ev('!!document.querySelector(".bc-thread")'), "잘못된 주소");
});
if (!ONLY || (+ONLY >= 6 && +ONLY <= 12)) {
  const { run } = await import("./t3chat.mjs");
  await run({test, size, open, home, ev, waitFor, ok, shot, P, sleep, SEED, TODAY, A});
}

function summary() {
  const f = results.filter(r => r[1] !== "통과").length;
  console.log(`\n${results.length - f} 통과 · ${f} 실패`);
  try { chrome.kill(); } catch (e) {}
  server.close();
  process.exit(f ? 1 : 0);
}
summary();
