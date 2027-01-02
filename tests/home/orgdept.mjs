#!/usr/bin/env node
/* 🗂 조직도 부서별 · 끝난 일 → 스킬 최적화 (2026-12-29) — 꾸민 자료 · 가짜 서버만. 돌리기: python3 build.py && node tests/home/orgdept.mjs [번호]
   1 부서 칸 — 필요한 일 셋 · 나머지 접힘 · 부서 미정 · 자세히는 접힘 · 찾기 · 일 누르면 그 대화
   2 스킬 고르기 → 확인 → 한 번만 보냄 · 표시 · 맥 결과 · 두 번 누름
   3 남기지 않기 · 되돌리기 · 업무 대화에서 답한 일은 안 물음
   4 저장 실패 · 다른 기기에서 먼저 답함 · 적던 글이 다시 그려도 남음
   5 폰 390 · 320 — 넘침 · 44px
   6 부서 자료가 늦게 옴 */
import {departmentBoard, checkOverview} from "./dept-fixture.mjs";
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const HOME = Object.assign({}, HOME_SEED, {
  "ops.board/main": { version: 1, updatedAt: Date.now() - 30000, paused: false, acks: {}, caps: [], items: [
    { id: "d1", title: "어디에도 없는 일", project: "", kind: "task", state: "review", step: "꾸민 단계", reason: "", href: "", rev: "rd1", summary: "", text: "", updatedAt: Date.now() - 60000, flow: { t: "어디에도 없는 일", kind: "security", why: "꾸민 보안 판단", next: "" } }] }
});

const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});   /* Slack · 바깥 주소는 하나도 안 나감 */
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(HOME)}; window.confirm = function () { return true; };
  try { const pt = JSON.parse(sessionStorage.getItem("__seedPatch") || "null"); if (pt) Object.keys(pt).forEach(k => { window.__SEED[k] = pt[k]; }); } catch (e) {}` });
const DESK_UA = (await P.send("Browser.getVersion")).userAgent;
const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const IPAD_DESK_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15";
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
/* 기기 — desk(맥 · 웹) | iphone | ipad(맥 사용자 표시 + 터치 5) */
async function device(kind, w) {
  const ua = kind === "iphone" ? IPHONE_UA : kind === "ipad" ? IPAD_DESK_UA : DESK_UA, touch = kind !== "desk";
  await P.send("Emulation.setUserAgentOverride", { userAgent: ua, platform: kind === "iphone" ? "iPhone" : "MacIntel" });
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: w < 700 ? 844 : 900, deviceScaleFactor: 1, mobile: kind === "iphone" });
  await P.send("Emulation.setTouchEmulationEnabled", touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
}
let PATCH = null, LSX = null;
async function fresh() { await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150); await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), ${PATCH ? `sessionStorage.setItem("__seedPatch", ${JSON.stringify(JSON.stringify(PATCH))}),` : ""} ${LSX ? Object.keys(LSX).map(k => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(LSX[k])}),`).join(" ") : ""} true`); await sleep(100); }
async function hub(hash = "#work/talk") {
  await fresh(); await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await sleep(200);
  await waitFor(`document.querySelector(".th-app") && document.getElementById("th-list") && /어디에도 없는 일/.test(document.getElementById("th-list").textContent) && document.getElementById("th-room") && !/찾는 중/.test(document.getElementById("th-room").textContent)`, 12000, "업무 대화 화면");
  await sleep(250);
}
const click = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
const ok = (c, m) => { if (!c) throw new Error(m); };
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs = [];
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
  finally { PATCH = null; LSX = null; }
}
const rowOf = n => `[...document.querySelectorAll("#th-list .th-row")].find(r => !r.classList.contains("th-also") && r.querySelector(".th-t").textContent.trim() === ${JSON.stringify(n)})`;
const wkOf = n => ev(`${rowOf(n)}.getAttribute("data-wk")`);
async function toList() { if (await ev(`document.querySelector(".th-app").getAttribute("data-pane") === "room" && !!document.querySelector(".th-tolist") && !!document.querySelector(".th-tolist").getClientRects().length`)) { await click(".th-tolist"); await sleep(200); } }
async function pick(n) {
  await toList();
  const ok1 = await ev(`(() => { const r = ${rowOf(n)}; if (!r) return false; r.scrollIntoView({ block: "center" }); r.click(); return true; })()`); ok(ok1, "줄 없음: " + n);
  await waitFor(`document.querySelector("#th-room .th-tt") && document.querySelector("#th-room .th-tt").textContent.trim() === ${JSON.stringify(n)} && /^#work[/]talk[/]id[/]wk-[0-9a-f]{8}$/.test(location.hash)`, 6000, "고른 일 방: " + n);
  await sleep(250);
}
/* 누름 — 끝(window 거품)에서 그때의 href · target · 앱이 막았는지만 적고 기본 동작은 막는다(실제로 Slack 을 열지 않음). window.open · 타이머 수도 센다 */
const probe = sel => ev(`(() => {
  const a = document.querySelector(${JSON.stringify(sel)}); if (!a) return null;
  let rec = null, opened = 0, timers = 0; const wo = window.open, st = window.setTimeout;
  window.open = function () { opened++; return null; }; window.setTimeout = function () { timers++; return st.apply(window, arguments); };
  const end = e => { rec = { href: a.getAttribute("href"), target: a.getAttribute("target"), appPrevented: e.defaultPrevented }; e.preventDefault(); };
  window.addEventListener("click", end, { once: true });
  a.scrollIntoView({ block: "center" }); a.click();
  window.open = wo; window.setTimeout = st;
  return Object.assign(rec || {}, { opened, timers });
})()`);

const TODAY = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const PJ = "다 프로젝트 따로";
const ORG = { depts: [
  { id: "a", icon: "💻", name: "꾸민 가 부서", units: [{ id: "x", name: "꾸민 앱팀", app: "https://x.example/app/", state: [{ name: "꾸민 앱", st: "진행" }] }, { id: "y", name: "꾸민 나머지", skills: ["content-production"], state: [{ name: "구상 앱", st: "구상" }] }] },
  { id: "b", icon: "🎬", name: "꾸민 빈 부서", units: [{ id: "z", name: "꾸민 채널팀" }] }],
  rules: [{ hubs: ["다따로", PJ], any: ["꾸민 부서 일"], to: "a/x" }, { hubs: ["다따로", PJ], to: "a/y" }], loose: [], at: "x",
  done: [{ title: "꾸민 대본 쓰기", project: PJ, done: TODAY }, { title: "꾸민 앱 고치기", project: PJ, done: TODAY }, { title: "zz 하나", project: "", done: TODAY }, { title: "답한 일", project: PJ, done: TODAY, kept: true }] };
function patch(org = ORG) {
  const snap = JSON.parse(JSON.stringify(HOME_SEED["snapshot/main"])); if (org) snap.org = org;
  for (let i = 1; i <= 5; i++) snap.tasks.push({ title: "T-꾸민 부서 일 " + i, project: "다따로", status: i === 4 ? "진행" : i === 5 ? "보류" : "할일", due: "", done: 0, total: 0, next: i === 4 ? "꾸민 다음 걸음" : "" });
  return { "snapshot/main": snap, "config/main": { cmdTrigger: "trig-fake" } };
}
const docs = () => ev("__fakeDocs()");
const cmds = async () => Object.entries(await docs()).filter(([p, r]) => /^cmd\//.test(p) && /마무리된 일 남기기/.test(r.data.text)).map(([p, r]) => Object.assign({ id: p.slice(4) }, r.data));
const marks = async () => { const d = (await docs())["marks/orgKeep"]; return Object.values((d && d.data.items) || {}); };
async function openOrg() {
  await ev(`(() => { const b = [...document.querySelectorAll("[data-act=thorg]")].find(x => x.getClientRects().length); b.click(); })()`);
  await waitFor(`document.querySelector(".tho-dlg[open] #tho-keepb")`, 6000, "조직도 창");
  await sleep(900);
}
const btn = (name, label) => `[...[...document.querySelectorAll("#tho-keepb li")].find(l => l.querySelector("b").textContent === ${JSON.stringify(name)}).querySelectorAll("button")].find(b => b.textContent.includes(${JSON.stringify(label)}))`;
const openKeep = () => ev(`document.querySelectorAll("#tho-keepb details").forEach(d => d.open = true)`);
const press = async (name, label) => { await openKeep(); await ev(`(() => { const o = ${btn(name, "고르기")}; if (o) o.click(); })()`); await sleep(60); ok(await ev(`(() => { const b = ${btn(name, label)}; if (!b || b.disabled) return false; b.click(); return true; })()`), name + " · 단추 없음/꺼짐: " + label); await sleep(120); };
const txt = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).innerText || ""`);

await test(1, "부서 칸 — 필요한 일 셋 · 나머지 접힘 · 미정 · 자세히 접힘 · 찾기 · 대화로", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await openOrg();
  const g = await ev(`[...document.querySelectorAll(".tho-dp")].map(d => ({ id: d.dataset.dept, top: [...d.querySelectorAll(":scope > ul .tho-t")].map(x => x.textContent), n: +d.querySelector(".tho-dh .num").textContent, all: d.querySelectorAll("[data-tho=go]").length, sum: [...d.querySelectorAll(":scope > details > summary")].map(s => s.textContent) }))`);
  ok(g.map(x => x.id).slice(0, 2).join() === "a,b" && g[0].top.length === 3 && g[0].n === g[0].all && g[0].n >= 4, "부서 " + JSON.stringify(g));
  ok(/소속 2곳 · 보류 \d/.test(g[0].sum.join()) && g[1].n === 0, "소속 · 보류 · 빈 부서 " + JSON.stringify(g));
  ok(g.some(x => x.id === "none" && x.n > 0), "규칙에 없는 일도 미정으로 보임");
  const total = await ev(`(() => { return [...document.querySelectorAll("#tho-deptb [data-tho=go]")].map(b => b.dataset.wk); })()`);
  ok(new Set(total).size === total.length, "한 일이 두 부서에 겹침");
  ok(await ev(`!document.getElementById("tho-flowall").open && !document.querySelector(".tho-herew[open]") && !document.querySelector("#tho-keepb details[open]")`), "자세히 · 지금 대화 · 끝난 일은 접힘");
  ok(await ev(`document.querySelectorAll(".tho-dn .tho-chip").length === 2 && document.querySelector(".tho-dn").getBoundingClientRect().bottom < innerHeight / 2 + 20`), "부서 요약이 첫 화면 위쪽");
  await ev(`(() => { document.getElementById("tho-flowall").open = true; for (const i of [1, 2]) setTimeout(() => window.__fakeRemoteSet("cmd/z" + i, { text: "딴 " + i, createdAt: new Date().toISOString(), status: "끝" }), i * 700); return true; })()`); await sleep(2700);
  ok(await ev(`document.getElementById("tho-flowall").open`), "사람이 펼친 자세히는 자료가 바뀌어도 그대로"); await ev(`document.getElementById("tho-flowall").open = false`);
  await shot("orgdept-1280");
  await ev(`(() => { const q = document.getElementById("tho-q"); q.value = "부서 일 5"; q.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  ok(await ev(`document.getElementById("tho-flowall").open && !document.getElementById("tho-deptb").innerHTML && /부서 일 5/.test(document.getElementById("tho-list").textContent)`), "찾기 결과");
  await ev(`(() => { const q = document.getElementById("tho-q"); q.value = ""; q.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  ok(await ev(`!document.getElementById("tho-flowall").open && !!document.querySelector(".tho-dp")`), "지우면 부서로");
  const wk = await ev(`(() => { const b = [...document.querySelectorAll("#tho-deptb [data-tho=go]")].find(b => /부서 일 4/.test(b.textContent)); b.click(); return b.dataset.wk; })()`);
  await waitFor(`!document.querySelector(".tho-dlg[open]") && location.hash === "#work/talk/id/${wk}"`, 5000, "그 대화로");
});

await test(2, "스킬 고르기 → 확인 → 한 번만 보냄 · 결과", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await openOrg();
  ok(/끝난 일 3건 — 어떤 스킬을 최적화할까요\?/.test(await txt("#tho-keepb summary")), "물음 · 수 " + await txt("#tho-keepb summary"));
  await press("꾸민 대본 쓰기", "대본 쓰기 · content-production");
  ok((await cmds()).length === 0 && (await marks()).length === 0, "고르기만으로 보내지 않음");
  await ev(`(() => { const t = document.getElementById("tho-kn"); t.value = "훅 먼저"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await ev(`(() => { const b = ${btn("꾸민 대본 쓰기", "네, 보내기")}; b.click(); b.click(); const c = ${btn("꾸민 대본 쓰기", "보내는 중")}; if (c) c.click(); })()`);
  await waitFor(`/맥에 보냈어요/.test(document.getElementById("tho-keepb").textContent)`, 6000, "보냄");
  const C = await cmds(), M = await marks();
  ok(C.length === 1 && /전체 스킬로/.test(C[0].text) && /고른 스킬: content-production/.test(C[0].text) && /«훅 먼저»/.test(C[0].text), "명령 " + JSON.stringify(C));
  ok(M.length === 1 && M[0].v === "skill" && M[0].cmd === C[0].id, "표시 " + JSON.stringify(M));
  await ev(`(() => { window.__fakeRemoteSet("cmd/${C[0].id}", Object.assign({}, __fakeDocs()["cmd/${C[0].id}"].data, { status: "끝", result: "꾸민 결과 — 스킬에 넣음" })); return true; })()`);
  await waitFor(`/꾸민 결과 — 스킬에 넣음/.test(document.getElementById("tho-keepb").textContent)`, 6000, "맥 결과");
  await P.send("Page.reload"); await sleep(400);
  await waitFor(`document.querySelector("#th-list .th-row")`, 12000, "다시 열림"); await openOrg();
  await openKeep(); ok(!(await ev(`!!(${btn("꾸민 대본 쓰기", "고르기")})`)), "다시 열어도 또 묻지 않음");
  await shot("orgdept-keep");
});

await test(3, "남기지 않기 · 되돌리기 · 이미 답한 일", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await openOrg();
  ok(await ev(`/업무 대화에서 이미 답함/.test([...document.querySelectorAll("#tho-keepb li")].find(l => l.querySelector("b").textContent === "답한 일").textContent)`), "대화에서 답한 일");
  await openKeep(); await ev(`${btn("zz 하나", "고르기")}.click()`);
  ok(await ev(`[...document.querySelectorAll("#tho-keepb li")].find(l => l.querySelector("b").textContent === "zz 하나").querySelectorAll("[data-tho=keep]").length`) === 3, "맞는 스킬이 없으면 지어내지 않음");
  await press("꾸민 앱 고치기", "남기지 않기");
  await waitFor(`/남기지 않기로 했어요/.test(document.getElementById("tho-keepb").textContent)`, 5000, "표시");
  ok((await cmds()).length === 0 && (await marks())[0].v === "none", "명령 없이 표시만");
  await press("꾸민 앱 고치기", "되돌리기");
  await waitFor(`/다시 골라 주세요/.test(document.getElementById("tho-keepb").textContent)`, 5000, "되돌림");
  ok((await marks()).length === 0 && await ev(`!!(${btn("꾸민 앱 고치기", "고르기")} || ${btn("꾸민 앱 고치기", "남기지 않기")})`), "다시 물음");
});

await test(4, "저장 실패 · 다른 기기 먼저 · 적던 글 보존", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await openOrg();
  await press("꾸민 대본 쓰기", "이 태스크에만");
  await ev(`(() => { const t = document.getElementById("tho-kn"); t.focus(); t.value = "적던 글"; t.dispatchEvent(new Event("input", { bubbles: true })); window.__fakeRemoteSet("cmd/other", { text: "딴 명령", createdAt: new Date().toISOString(), status: "끝" }); return true; })()`);
  await sleep(900);
  ok(await ev(`document.getElementById("tho-kn").value === "적던 글" && document.activeElement.id === "tho-kn"`), "다시 그려도 글 · 자리 그대로");
  await ev(`localStorage.setItem("__fail", JSON.stringify({ insert: "marks/orgKeep", update: "marks/orgKeep", get: "marks/orgKeep" }))`);
  await press("꾸민 대본 쓰기", "네, 보내기"); await sleep(700);
  ok((await cmds()).length === 0 && await ev(`document.getElementById("tho-kn").value === "적던 글" && !!document.querySelector("#tho-keepb .tho-warn")`), "실패하면 안 보내고 글 그대로");
  await ev(`localStorage.removeItem("__fail")`);
  const id = await ev(`document.getElementById("tho-kn").closest("li").dataset.kid`);
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); d["marks/orgKeep"] = { data: { items: { ${id}: { v: "none", at: "딴 기기" } } }, updated_at: new Date().toISOString() }; localStorage.setItem("__fakedb", JSON.stringify(d)); })()`);
  await press("꾸민 대본 쓰기", "네, 보내기"); await sleep(700);
  ok((await cmds()).length === 0 && (await marks())[0].at === "딴 기기" && /이미 답한 기록/.test(await txt("#tho-keepb")), "다른 기기 답을 덮지 않음");
  logs = logs.filter(l => !/fake network/.test(l));
});

await test(5, "폰 390 · 320 — 넘침 없음 · 44px", async () => {
  for (const w of [390, 320]) {
    PATCH = patch(); await device("iphone", w); await hub(); await openOrg();
    await shot("orgdept-" + w);
    await press("꾸민 대본 쓰기", "content-production");
    await shot("orgdept-ask-" + w);
    const g = await ev(`(() => { const d = document.querySelector(".tho-dlg"), s = d.querySelector(".tho-scroll"); d.querySelectorAll("details").forEach(x => x.open = true);
      const vis = e => e.getClientRects().length;
      return { sw: s.scrollWidth, cw: s.clientWidth, small: [...d.querySelectorAll("#tho-keepb button, #tho-deptb button, #tho-deptb a, .tho-more > summary")].filter(e => vis(e) && e.getBoundingClientRect().height < 43.5).map(e => e.textContent.slice(0, 20)),
        over: [...d.querySelectorAll("#tho-keepb *, #tho-deptb *")].filter(e => vis(e) && e.getBoundingClientRect().right > d.getBoundingClientRect().right + 1).length, doc: document.documentElement.scrollWidth <= innerWidth + 1 }; })()`);
    ok(g.sw <= g.cw + 1 && !g.over && g.doc && !g.small.length, w + " " + JSON.stringify(g));
  }
});

await test(6, "부서 자료가 늦게 옴 — 프로젝트별로 보이다가 부서로", async () => {
  PATCH = patch(null); await device("desk", 1280); await hub(); await openOrg();
  ok(await ev(`document.getElementById("tho-flowall").open && /아직 안 왔어요/.test(document.getElementById("tho-deptb").textContent) && !document.querySelector(".tho-keep")`), "없을 때 안내 · 옛 보기");
  await ev(`(() => { window.__fakeRemoteSet("snapshot/main", Object.assign({}, __fakeDocs()["snapshot/main"].data, { org: ${JSON.stringify(ORG)} })); return true; })()`);
  await waitFor(`document.querySelectorAll(".tho-dp").length >= 2 && !document.getElementById("tho-flowall").open && document.querySelector(".tho-keep")`, 6000, "부서로 바뀜");
});

const fire = code => ev(`(() => { window.BRAINY_FIRE = () => Promise.reject(Object.assign(new Error("꾸민 오류"), { code: "${code}" })); return true; })()`);
const kb = () => txt("#tho-keepb");
await test(7, "보냄 · 못 보냄 · 모름을 따로 말함 — 서버의 명령으로 판정", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await openOrg();
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "cmd/" }))`);
  await press("꾸민 대본 쓰기", "이 태스크에만"); await press("꾸민 대본 쓰기", "네, 보내기"); await sleep(900);
  ok(/못 보냈어요/.test(await kb()) && !/맥에 보냈어요/.test(await kb()) && (await cmds()).length === 0 && (await marks()).length === 0 && !(await ev(`(document.querySelector("#tho-keepb").textContent.match(/보내는 중/g) || []).length`)), "명령 저장 실패 " + await kb());
  await ev(`localStorage.removeItem("__fail")`); await fire("denied");
  await press("꾸민 대본 쓰기", "네, 보내기"); await sleep(900);
  ok(/못 보냈어요/.test(await kb()) && (await marks()).length === 0 && !/맥에 보냈어요/.test(await kb()), "맥이 거절 " + await kb());
  await fire("server_unavailable"); await press("꾸민 대본 쓰기", "네, 보내기"); await sleep(900);
  ok(/확실하지 않아요/.test(await kb()) && !/맥에 보냈어요/.test(await kb()) && (await marks()).length === 1, "모름 " + await kb());
  ok(await ev(`!!document.querySelector(".tho-kbad [data-tho=keepretry]").getClientRects().length`), "문제 있는 것은 접지 않고 보임");
  await ev(`document.querySelector("[data-tho=keepretry]").click()`); await sleep(1300);
  ok(await ev(`!document.querySelector("[data-tho=keepretry]").disabled && /다시 못 보냈어요|꾸민 오류/.test(document.querySelector(".tho-kbad").textContent)`), "다시 보내기 실패 이유 · 단추 되살아남 " + await kb());
  ok(!/확실하지 않아요/.test(await ev(`[...document.querySelectorAll('#tho-keepb p[role="status"]')].map(p => p.textContent).join(" ")`)), "다시 보낸 뒤 앞 안내는 지움");
  logs = logs.filter(l => !/fake network/.test(l));
});
await test(8, "보내다 끊긴 표시 — 되살릴 수 있음 · 키보드 자리", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await openOrg(); await openKeep();
  const id = await ev(`[...document.querySelectorAll("#tho-keepb li")].find(l => /꾸민 대본 쓰기/.test(l.textContent)).dataset.kid`);
  await ev(`window.__fakeRemoteSet("marks/orgKeep", { items: { ${id}: { v: "skill", sk: "content-production", at: new Date(Date.now() - 300000).toISOString() } } })`); await sleep(900);
  ok(/맥에 간 기록 없음/.test(await kb()), "끊긴 것 알림 " + await kb());
  await ev(`document.querySelectorAll("#tho-keepb details").forEach(d => { d.open = false; })`);
  await ev(`(() => { const b = document.querySelector(".tho-kbad [data-tho=keepundo]"); b.focus(); b.click(); })()`); await sleep(700);
  ok(await ev(`!!(${btn("꾸민 대본 쓰기", "남기지 않기")}).getClientRects().length && document.getElementById("tho-keepb").contains(document.activeElement)`), "접혀 있어도 다시 고를 자리가 펼쳐지고 누르던 자리가 남음");
  ok((await marks()).length === 0 && await ev(`!!(${btn("꾸민 대본 쓰기", "남기지 않기")})`), "다시 고르기");
  await ev(`${btn("꾸민 대본 쓰기", "이 태스크에만")}.focus()`); await press("꾸민 대본 쓰기", "이 태스크에만");
  await ev(`(() => { const b = ${btn("꾸민 대본 쓰기", "네, 보내기")}; b.focus(); b.click(); })()`); await sleep(900);
  ok((await cmds()).length === 1 && await ev(`document.getElementById("tho-keepb").contains(document.activeElement)`), "보낸 뒤 자리 " + await ev("document.activeElement.outerHTML.slice(0,80)"));
});
await test(9, "맥락 추천 — 내용 · 이유 보이고 한 번에 마무리 · 다르게 고르기 · 폰", async () => {
  const org = JSON.parse(JSON.stringify(ORG));
  org.done[0].rec = { v: "skill", sk: "content-production", add: "훅을 쓸 때 → <b>먼저</b> 결과를 보여 준다", why: "첫 편에서 두 번 고침" }; org.done[1].rec = { v: "none", sk: "", add: "", why: "한 번뿐인 설정" };
  for (const w of [1280, 320]) {
    PATCH = patch(org); await device(w < 700 ? "iphone" : "desk", w); await hub(); await openOrg(); await openKeep(); await sleep(100); await shot("orgdept-rec-" + w);
    const s = await kb(); ok(/추천 · 「대본 쓰기 · content-production」에 넣기/.test(s) && /<b>먼저<\/b>/.test(s) && /왜 · 첫 편에서/.test(s) && /남길 것 없음/.test(s), "추천 글 " + s);
    ok(await ev(`(() => { const s = document.querySelector(".tho-scroll"); return s.scrollWidth <= s.clientWidth + 1 && [...document.querySelectorAll("#tho-keepb button")].filter(b => b.getClientRects().length).every(b => b.getBoundingClientRect().height >= 43.5); })()`), "넘침 · 44");
  }
  await ev(`(() => { const b = ${btn("꾸민 대본 쓰기", "추천대로 마무리")}; b.click(); b.click(); })()`); await sleep(900);
  const C = await cmds(); ok(C.length === 1 && /고른 스킬: content-production/.test(C[0].text) && /추천 내용: «훅을/.test(C[0].text), "명령 " + JSON.stringify(C));
  await openKeep(); await ev(`${btn("꾸민 앱 고치기", "추천대로 마무리")}.click()`); await sleep(700);
  ok((await cmds()).length === 1 && (await marks()).length === 2, "남길 것 없음은 표시만");
});

await test(10, "업무파악 — 진행·결재·전문 앱·카드 이동·판 갱신", async () => {
  PATCH = {...patch(), "ops.board/main":departmentBoard(), "cw.data/main":{brands:[]}};
  await fresh();
  await P.send("Page.navigate",{url: BASE+"/home/index.html#work"});
  await checkOverview({ev,click,waitFor,ok,device,sleep});
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
