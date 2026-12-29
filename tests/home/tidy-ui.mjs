#!/usr/bin/env node
/* 🗑 태스크 정리 — 조립한 홈 · 작업실을 머리 없는 Chrome 으로(가짜 서버 · 맥 답은 __fakeRemoteSet 흉내 · 바깥 연결 없음)
   돌리기: python3 build.py && node tests/home/tidy-ui.mjs [번호]
   1 홈 태스크: 단추 → 묻는 칸 → 취소 · 지우기 → 문서 하나 → 됨 → 목록에서 빠짐 · 되돌리기  2 합치기 고르기 · 멈춤 까닭  3 작업실 단추 · 폰 390 · 44px  4 대화 카드 — 누를 때만 보냄 · 모르는 이름은 단추 없음 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const TSET = createRequire(import.meta.url)(join(ROOT, "src", "task-settle.js"));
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
const FULL = "따로 콘텐츠 대본 쓰기", PART = "하위 일 하나", HOLD = "하위 일 멈춤", LAGT = "어디에도 없는 일", REV = "이름 틀린 프로젝트 일";
const SEED = JSON.parse(JSON.stringify(BASE));
const pw = SEED["pw.data/main"];
const byName = n => pw.tasks.find(x => x.name === n);
byName(FULL).crit = [{ t: "대본 초안 쓰기", done: true, box: 0, sub: false }, { t: "검토본 저장", done: true, box: 1, sub: false }];
byName(PART).crit = [{ t: "자료 모으기", done: true, box: 0, sub: false }, { t: "정리하기", done: false, box: 1, sub: false }, { t: "보고하기", done: false, box: 2, sub: false }];
pw.tasks.push({ key: "k11", name: HOLD, project: "나하위", status: "보류", next: "", log: [], crit: [{ t: "기다림", done: true, box: 0, sub: false }] });
pw.tasks.push({ key: "k12", name: REV, project: "없는프로젝트", status: "할일", next: "", log: [], crit: [{ t: "자료 확정", done: true, box: 0, sub: false }] });
/* 결재 대기 — 업무 판에 같은 태스크가 「준비된 자료(review)」 */
SEED["ops.board/main"] = { version: 1, updatedAt: Date.now(), paused: false, items: [{ id: "t-rev", title: REV, project: "없는프로젝트", kind: "task", state: "review", step: "자료 검토", reason: "", href: "#today/ops", rev: "1", summary: "초안", text: "초안", updatedAt: Date.now() }], acks: {} };
/* 다른 앱(작업실)이 25분 전에 쓴 반영 대기 — 맥이 「노트 없음」 까닭을 적어 둠 */
const OLD = new Date(Date.now() - 25 * 60000).toISOString();
SEED["taskwork/pw-k9"] = { task: LAGT, from: "작업실", status: "진행", steps: {}, log: [], synced: false, updatedAt: OLD, res: { at: OLD, ok: false, wait: true, why: "「T-어디에도 없는 일」 노트를 32_태스크 · 39_보관에서 못 찾았어요" } };
SEED["sync/alerts"] = { ...SEED["sync/alerts"], updatedAt: new Date(Date.now() - 2 * 60000).toISOString() };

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
const card = `document.querySelector('#app .st-card')`;
const rowOf = n => `[...document.querySelectorAll('#app .st-card .st-row')].find(r => r.querySelector('a b') && r.querySelector('a b').textContent === ${JSON.stringify(n)})`;
const docs = () => ev(`window.__fakeDocs()`);
const settleDocs = async () => Object.entries(await docs()).filter(([p, r]) => /^taskwork\/st/.test(p)).map(([p, r]) => ({ path: p, ...r.data }));

const tidyDocs = async () => Object.entries(await docs()).filter(([p]) => /^taskwork\/td/.test(p)).map(([p, r]) => ({ path: p, ...r.data }));
async function gotDoc(f) { const t0 = Date.now(); while (Date.now() - t0 < 6000) { const x = (await tidyDocs()).find(f); if (x) return x; await sleep(80); } throw new Error("문서가 안 옴 " + JSON.stringify(await tidyDocs())); }
const answer = (d, res) => { const { path, ...x } = d; return ev(`window.__fakeRemoteSet(${JSON.stringify(path)}, ${JSON.stringify({ ...x, synced: true, res: { at: d.updatedAt, op: d.op, doneAt: new Date().toISOString(), ...res } })}), true`); };
const B = (a, root = "document") => `[...${root}.querySelectorAll('[data-tidy="${a}"]')].find(e => e.offsetParent)`;
const press = async (a, root) => { await waitFor(B(a, root), 8000, "단추 " + a); await ev(`${B(a, root)}.click(), true`); };

await test(1, "홈 — 묻고 · 취소 · 지우기 · 목록에서 빠짐 · 되돌리기", async () => {
  await home("#work/tasks/" + encodeURIComponent(FULL));
  await press("__open"); await waitFor(`/을 지울까요/.test(document.querySelector('.td-on').textContent)`);
  ok(!(await tidyDocs()).length, "묻기만 했는데 보냄");
  await press("__close"); await waitFor(`!document.querySelector('.td-on')`);
  await press("__open"); await press("지우기");
  const d = await gotDoc(x => x.op === "지우기"); ok(d.task === FULL && d.expect.status === "할일" && d.synced === false, JSON.stringify(d));
  await waitFor(`/맥이 옮기는 중/.test(document.querySelector('#td-bar').textContent)`);
  await answer(d, { ok: true, now: "지움" });
  await waitFor(`/지웠어요/.test(document.querySelector('#td-bar').textContent)`);
  ok(await ev(`document.querySelector('#td-bar').getBoundingClientRect().bottom < innerHeight / 3`), "알림 막대가 아래(입력줄)를 가림");
  await ev(`location.hash = "#work", true`); await sleep(500);
  ok(!(await ev(`[...document.querySelectorAll('#app a, #app b')].some(e => e.offsetParent && e.textContent.trim() === ${JSON.stringify(FULL)})`)), "한눈에에 남음");
  await ev(`location.hash = "#work/tasks", true`);
  await waitFor(`document.querySelector('.td-trash')`, 8000, "지운 태스크 칸");
  ok(!(await ev(`[...document.querySelectorAll('#app .st-row a b')].some(e => e.textContent === ${JSON.stringify(FULL)})`)), "목록에 남음");
  await press("되돌리기", "document.querySelector('#td-bar')");
  const u = await gotDoc(x => x.op === "되돌리기"); await answer(u, { ok: true, now: "할일" });
  await waitFor(`!document.querySelector('.td-trash') && [...document.querySelectorAll('#app .st-row a b')].some(e => e.textContent === ${JSON.stringify(FULL)})`, 8000, "되돌아옴");
});
await test(2, "홈 — 합치기 고르기 · 멈춤 까닭 · 다시 단추", async () => {
  await home("#work/tasks/" + encodeURIComponent(PART));
  await press("__open");
  await ev(`(() => { const s = document.querySelector('[data-tidysel]'); s.value = ${JSON.stringify(FULL)}; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await press("합치기"); const d = await gotDoc(x => x.op === "합치기"); ok(d.task === PART && d.into === FULL, JSON.stringify(d));
  await answer(d, { ok: false, now: "진행", why: "노트 상태가 그새 바뀌었어요" });
  await waitFor(`[...document.querySelectorAll('.td-box')].some(e => /그새 바뀌었어요/.test(e.textContent)) && ${B("__open")}`, 6000, "멈춤 까닭");
});
await test(3, "작업실 — 단추 · 폰 390 · 44px · 보내기", async () => {
  await size(390, 800, true);
  const lp = JSON.parse(JSON.stringify(SEED["pw.data/main"])); lp.tasks.push({ key: "kL", name: "아주 긴 이름을 가진 태스크라서 화면 폭을 넘길 수 있는 후보 하나 더 길게 길게 적음", project: "나하위", status: "할일", next: "", log: [], crit: [] });
  await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED["pw.data/main"] = ${JSON.stringify(lp)};` });
  await P.send("Page.navigate", { url: BASEU + "/__blank" }); await sleep(150);
  await P.send("Page.navigate", { url: BASEU + "/pw/index.html?solo=1#t/" + encodeURIComponent(FULL) });
  await press("__open"); await waitFor(B("지우기"));
  ok(await ev(`document.documentElement.scrollWidth <= 391`), "가로 넘침");
  const wide = await ev(`Math.round(document.querySelector(".td-on").getBoundingClientRect().right)`); ok(wide <= 390, "칸이 화면 밖 " + wide);
  const low = await ev(`[...document.querySelectorAll('.td-on button, .td-on select')].filter(e => e.getBoundingClientRect().height < 44).length`); ok(low === 0, "44px 못 미침 " + low);
  if (process.env.SHOT) { await ev(`document.querySelector('.td-on').scrollIntoView({ block: "center" }), true`); const s = await P.send("Page.captureScreenshot"); (await import("node:fs")).writeFileSync(process.env.SHOT, Buffer.from(s.data, "base64")); }
  await press("지우기"); const d = await gotDoc(x => x.op === "지우기"); ok(d.from === "프로젝트 작업실" && d.expect.status === "할일", JSON.stringify(d));
  await answer(d, { ok: true, now: "지움" }); await waitFor(`/지웠어요/.test(document.querySelector('#tbox').textContent) && ${B("되돌리기", "document.querySelector('#tbox')")}`);
  await ev(`location.hash = "#p/" + encodeURIComponent(${JSON.stringify(byName(FULL).project)}), true`); await sleep(400);
  ok(!(await ev(`[...document.querySelectorAll('.wrap a')].some(a => a.offsetParent && a.textContent.includes(${JSON.stringify(FULL)}))`)), "작업실 목록에 남음");
  await size(1280, 900);
});
await test(4, "대화 카드 — 그리기만으로는 안 보냄 · 누르면 보냄 · 모르는 이름은 단추 없음", async () => {
  await home("#work/tasks");
  const html = await ev(`TTR.approve(${JSON.stringify("확인했어요.\n```tidy\n합치기 | " + PART + " | " + FULL + " | 같은 일\n지우기 | 없는 이름 | | 겹침\n```")}, true, TTR.BTN.pw)`);
  await ev(`(() => { const e = document.createElement("div"); e.id = "x-card"; e.innerHTML = ${JSON.stringify(html)}; document.body.prepend(e); return true; })()`);
  ok(/이름을 못 찾았어요/.test(html) && !/tidy\n/.test(html), "까닭 " + html); ok(!(await tidyDocs()).length, "그리기만 했는데 보냄");
  ok((await ev(`document.querySelectorAll('#x-card [data-tidy]').length`)) === 1, "단추 수");
  await press("합치기", "document.querySelector('#x-card')"); const d = await gotDoc(x => x.op === "합치기"); ok(d.into === FULL && d.why === "같은 일", JSON.stringify(d));
  const two = await ev(`TTR.approve(${JSON.stringify("```approve\n제목: 가\n나 · 다\n```\n```tidy\n지우기 | " + PART + " | |\n```")}, true, TTR.BTN.pw)`); ok(/ad-ok/.test(two) && /td-card/.test(two) && !/```/.test(two), "카드 둘 " + two);
  ok(/\[태스크 정리\]/.test(await ev(`TIDY.RULE.join("")`)), "규칙 글");
});


function summary() {
  const f = results.filter(r => r[1] !== "통과").length;
  console.log(`\n${results.length - f} 통과 · ${f} 실패`);
  try { chrome.kill(); } catch (e) {}
  server.close();
  process.exit(f ? 1 : 0);
}
summary();
