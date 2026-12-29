#!/usr/bin/env node
/* 🗂 조직도 채널 · 사업별 (2026-12-29) — 꾸민 자료 · 가짜 서버만(실제 Slack · 관제 · 계정 없음). 돌리기: python3 build.py && node tests/home/orgflow.mjs [번호]
   1 맥 1280 — 처음 열어도 채널 · 사업 바로 찾기 칩 · 콘텐츠 채널 › 관문 네 단계 › 일 · 편, 광고 사업은 상태 줄 · 같은 키 관제 채널과 섞지 않음 · 합계 = 일 수 · 관련은 바로가기만
   2 바로 찾기 · 찾기 · 채널 줄에서 대화로 이동 → 다시 열면 지금 채널 · 단계 표시, 쓰던 글 그대로 · 쓰기 없음
   3 폰 390 · 320 — 가로 넘침 없음 · 누를 곳 44 · 채널 머리가 보임
   4 허브 채널 기록만 있는 프로젝트 · 대본 확인 대기(하나는 바로 · 여럿은 접어서) · 예전 프로젝트 대화 · 보관 기록 · 게시 차례 · 비활성 채널 · 건 단위
   5 관제 자료 못 읽음 → 0 · 없음 대신 안내와 다시 읽기 · 허브 기록이 창을 연 뒤에 와도 그 자리에서 다시 그림(찾기 글 그대로) */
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
const PJ = "다 프로젝트 따로", PG = "가 프로젝트 큰 방향";
const K1 = "2026-01-04 꾸민 첫 편", K2 = "2026-01-05 꾸민 둘째 편 영상", K3 = "2026-01-06 꾸민 모 편";
const BODY = ["# 허브", "", "## 채널 점검표", "", "| 채널 | 지금 | 이어진 태스크 | 카드 |", "|---|---|---|---|",
  "| 꾸민 모 채널 극복기 (모채) | 설명 [[다른|별칭]] | [[T-꾸민 채널 첫 편 정하기]] 보류 | — |", "| 꾸민 이벤트 | — | 열린 태스크 없음 | — |", "| 꾸민 키 생활 | — | — | — |",
  "", "## 태스크", "", "- 끝난 것:", "  - 모채 — [[T-꾸민 끝난 편 올리기]] 완료", "", "## 로그"].join("\n");
const G = (a, b, c, d) => [a, b, c, d].map((s, i) => ({ n: i + 1, s }));
function patchOf(wk) {
  const snap = JSON.parse(JSON.stringify(HOME_SEED["snapshot/main"]));
  snap.tasks.push({ title: "T-꾸민 슬랙 지정 일", project: "다따로", status: "진행", due: "", done: 0, total: 0, next: "꾸민 다음 할 일" },
    { title: "T-근거 없는 콘텐츠 일", project: "다따로", status: "할일", due: "", done: 0, total: 0, next: "" },
    { title: "T-꾸민 둘째 편 영상 광고하기", project: "가방향", status: "할일", due: "", done: 0, total: 0, next: "" });
  return { "snapshot/main": snap,
    "proj/p3": { id: "p3", name: PJ, body: BODY, exportedAt: "1/1 06:00", cards: [], meetings: [],
      tasks: [{ title: "T-따로 콘텐츠 대본 쓰기", status: "할일", body: "편 [링크](https://x.example/?b=ev#watch/s/" + encodeURIComponent(K2) + ")" },
        { title: "T-꾸민 채널 첫 편 정하기", status: "보류", body: "참고 " + K3 }],
      done: [{ title: "T-꾸민 끝난 편 올리기", done: "2026-01-01" }] },
    "cw.data/main": { brands: [
      { id: "ev", name: "꾸민 이벤트", alias: "", works: [{ key: K1, title: "꾸민 첫 편", new: true, finished: false, gates: G("done", "me", "todo", "todo") }, { key: K2, title: "꾸민 둘째 편 영상", new: true, finished: false, gates: G("done", "done", "fix", "todo") }] },
      { id: "mo", name: "꾸민 모 채널 극복기", alias: "", works: [{ key: K3, title: "꾸민 모 편", new: true, paused: true, finished: false, gates: G("done", "review", "todo", "todo") }] },
      { id: "ki", name: "꾸민 키 생활", alias: "", works: null }] },
    "marks/talkSlack": { team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com", rooms: { script: "CFAKE00002" },
      projects: { [PJ]: { channel: "CFAKE00010", rooms: { script: "CFAKE00015", subtitle: "CFAKE00016" }, spaces: { mo: { label: "꾸민 모 방", channel: "CFAKE00011" }, ev: { label: "꾸민 이벤트", channel: "CFAKE00012" }, ki: { label: "꾸민 키 생활", channel: "CFAKE00013" } } },
        [PG]: { channel: "CFAKE00020", rooms: { ads: "CFAKE00023", practice: "CFAKE00024" }, spaces: { ev: { label: "꾸민 이벤트", channel: "CFAKE00021" }, ki: { label: "꾸민 키 광고", channel: "CFAKE00022" } } } },
      routes: { [wk.slack]: { project: PJ, title: "T-꾸민 슬랙 지정 일", space: "ki", related: [] },
        [wk.ad]: { project: PG, title: "T-광고 세트 만들기", space: "", related: [{ project: PG, space: "ev" }, { project: PG, space: "ki" }, { project: PJ, space: "ev" }] } } } };
}
let WKS = null;
async function seed() {
  if (WKS) return WKS;
  await device("desk", 1280); await hub();
  const k = (proj, title) => ev(`TALKHUB.handKey({ proj: ${JSON.stringify(proj)}, title: ${JSON.stringify(title)} })`);
  const wk = { slack: await k(PJ, "꾸민 슬랙 지정 일"), ad: await k(PG, "광고 세트 만들기"), script: await k(PJ, "따로 콘텐츠 대본 쓰기"), hold: await k(PJ, "꾸민 채널 첫 편 정하기"),
    done: await k(PJ, "꾸민 끝난 편 올리기"), none: await k(PJ, "근거 없는 콘텐츠 일"), adcw: await k(PG, "꾸민 둘째 편 영상 광고하기") };
  return (WKS = { wk, patch: patchOf(wk) });
}
const sp = (proj, key) => `[...document.querySelectorAll(".tho-dlg details.tho-sp")].find(d => d.dataset.oid === ${JSON.stringify(proj + "\u0001" + key)}.replace(/^/, "sp:"))`;
async function openOrg(sel = "[data-act=thorg]") {
  await ev(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(sel)})].find(x => x.getClientRects().length); b.scrollIntoView({ block: "center" }); b.click(); })()`);
  await waitFor(`document.querySelector(".tho-dlg[open] .tho-jump .tho-chip")`, 8000, "채널 · 사업 칩");
  await waitFor(`document.querySelector(".tho-dlg[open] .tho-ep")`, 8000, "관제 편 줄");
  await sleep(250);
}

await test(1, "맥 1280 — 채널 · 사업 칩 · 콘텐츠는 관문 네 단계 · 광고는 상태 줄 · 같은 키 관제 채널과 섞지 않음 · 합계 · 관련은 바로가기", async () => {
  const { wk, patch } = await seed(); PATCH = patch; await device("desk", 1280); await hub();
  await openOrg();
  const chips = await ev(`[...document.querySelectorAll(".tho-jg")].map(g => g.querySelector(".tho-jh").textContent + "=" + [...g.querySelectorAll(".tho-chip")].map(c => c.innerText.replace(/\\s+/g, "")).join(","))`);
  ok(JSON.stringify(chips) === JSON.stringify(["📺 " + PJ + "=꾸민모방2,꾸민이벤트1✋1🛠1,꾸민키생활1", "🏷 " + PG + "=꾸민이벤트0,꾸민키광고0"]), "칩 " + JSON.stringify(chips));
  const P1 = await ev(`(() => { const d = ${sp(PJ, "ev")}; const lane = id => [...d.querySelectorAll(".tho-lane-" + id + " li")].map(li => li.querySelector("[data-wk]") ? li.querySelector("[data-wk]").dataset.wk : "편:" + li.querySelector(".tho-t").textContent);
    return { g2: lane("g2"), g3: lane("g3"), lanes: [...d.querySelectorAll("[class*=tho-lane-g] .tho-ln")].map(h => h.firstChild.textContent.trim()), ep: d.querySelector(".tho-ep").getAttribute("href"), flow: d.querySelectorAll(".tho-flow").length,
      chip: d.querySelector(".tho-lane-g3 .tho-g").textContent, slack: d.querySelector("a[data-tho=ext]").getAttribute("href") }; })()`);
  ok(JSON.stringify(P1.g2) === JSON.stringify(["편:🎬 편 「꾸민 첫 편」"]) && JSON.stringify(P1.g3) === JSON.stringify([wk.script]), "단계 줄 " + JSON.stringify(P1));
  ok(P1.lanes.join("|") === "① 조회|② 촬영 전|③ 완성|④ 발행 직전|게시 · 끝" && P1.flow === 2 && /③ 완성 · 🛠 고칠 곳/.test(P1.chip), "관문 " + JSON.stringify(P1));
  ok(P1.ep === "../cw/#w/ev/" + encodeURIComponent(K1) + "/2" && /CFAKE00012/.test(P1.slack), "링크 " + JSON.stringify(P1));
  const mo = await ev(`(() => { const d = ${sp(PJ, "mo")}; return { closed: [...d.querySelectorAll(".tho-closed [data-wk]")].map(b => b.dataset.wk).sort(), g: d.querySelector(".tho-closed .tho-g") && d.querySelector(".tho-closed .tho-g").textContent, eps: d.querySelectorAll(".tho-ep").length }; })()`);
  ok(JSON.stringify(mo.closed) === JSON.stringify([wk.hold, wk.done].sort()) && /② 촬영 전 · 🔍 에이전트 검수 중 · ⏸ 멈춤/.test(mo.g) && mo.eps === 0, "보류 · 끝 보존 · 이어진 편은 한 번만 " + JSON.stringify(mo));
  const cm = await ev(`[...document.querySelectorAll(".tho-dlg .tho-common")].map(d => d.dataset.oid.split("\\u0001")[0] + ":" + [...d.querySelectorAll("[data-wk]")].map(b => b.dataset.wk).join(","))`);
  ok(cm.includes("cm:" + PJ + ":" + wk.none) && cm.includes("cm:" + PG + ":" + wk.ad) && cm.some(x => x.startsWith("cm:" + PG + ":") && x.includes(wk.adcw)), "공통 · 미분류 " + JSON.stringify(cm));
  const ad = await ev(`(() => { const d = ${sp(PG, "ev")}; return { g: d.querySelectorAll(".tho-g,.tho-ep,.tho-flow").length, rel: [...d.querySelectorAll(".tho-rel [data-wk]")].map(b => b.dataset.wk), cw: !!d.querySelector('a[href*="/cw/"]') }; })()`);
  ok(ad.g === 0 && !ad.cw && JSON.stringify(ad.rel) === JSON.stringify([wk.ad]), "광고 사업은 관제 단계 없음 · 관련만 " + JSON.stringify(ad));
  ok(await ev(`!${sp(PJ, "ev")}.querySelector('[data-wk="${wk.adcw}"]')`), "광고 일이 같은 이름 콘텐츠 채널에 들어감");
  ok(await ev(`[...${sp(PJ, "ev")}.querySelectorAll(".tho-rel [data-wk]")].map(b => b.dataset.wk).join() === "${wk.ad}"`), "다른 프로젝트 관련 지정은 콘텐츠 채널에도 바로가기");
  const nums = await ev(`[...document.querySelectorAll(".tho-dlg details.tho-p")].filter(d => d.classList.contains("tho-has-sp")).map(d => d.querySelector(":scope > summary .num").textContent)`);
  ok(JSON.stringify(nums) === JSON.stringify(["5", "5"]), "프로젝트 합계 = 일 수(관련 · 편 빼고) " + JSON.stringify(nums));
  ok(await ev(`[...document.querySelectorAll(".tho-dlg details.tho-sp > summary")].every(s => s.getClientRects().length)`), "채널 머리가 처음부터 보임");
  await shot("orgflow-1280");
  const find = text => ev(`(() => { const q = document.getElementById("tho-q"); q.value = ${JSON.stringify(text)}; q.dispatchEvent(new Event("input", { bubbles: true })); return document.getElementById("tho-list").textContent; })()`);
  ok((await find("극복기")).includes("꾸민 모 방"), "관제 이름으로 채널 찾기");
  ok((await find("키 광고")).includes("꾸민 키 광고"), "자체 태스크가 없는 사업 찾기");
});

await test(2, "바로 찾기 · 찾기 · 채널 줄에서 대화로 → 다시 열면 지금 채널, 쓰던 글 그대로 · 쓰기 없음", async () => {
  const { wk, patch } = await seed(); PATCH = patch; await device("desk", 1280); await hub("#work/talk/id/" + wk.script);
  await waitFor('document.querySelector("#th-room #wt-in")', 6000, "대화 칸");
  const before = await ev('JSON.stringify(Object.keys(__fakeDocs()).sort())');
  await ev(`(() => { const a = document.getElementById("wt-in"); a.value = "쓰던 초안"; a.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await openOrg("#th-room [data-act=thorg]");
  const here = await ev(`document.querySelector(".tho-here").innerText`);
  ok(/채널\s*📺 꾸민 이벤트 · 관제 편과 이어짐/.test(here) && /③ 완성 · 🛠 고칠 곳/.test(here) && /꾸민 둘째 편 영상/.test(here), "지금 채널 · 단계 " + here);
  const opn = await ev(`[...document.querySelectorAll(".tho-dlg details.tho-sp")].filter(d => d.open).map(d => d.dataset.oid)`);
  ok(JSON.stringify(opn) === JSON.stringify(["sp:" + PJ + "\u0001ev"]), "지금 채널만 펼침 " + JSON.stringify(opn));
  await ev(`[...document.querySelectorAll(".tho-chip")].find(c => /꾸민키생활/.test(c.innerText.replace(/\\s+/g, ""))).click()`);
  await sleep(600);
  ok(await ev(`(() => { const d = ${sp(PJ, "ki")}, r = d.getBoundingClientRect(), s = document.querySelector(".tho-scroll").getBoundingClientRect(); return d.open && r.top >= s.top - 2 && r.top < s.bottom; })()`), "바로 찾기로 그 채널");
  await ev(`(() => { const q = document.getElementById("tho-q"); q.value = "슬랙"; q.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await sleep(150);
  const f = await ev(`[...document.querySelectorAll("#tho-list [data-tho=go]")].map(b => b.dataset.wk)`);
  ok(f.length >= 1 && f.every(x => x === wk.slack), "찾기 " + JSON.stringify(f));
  await ev(`document.querySelector('#tho-list [data-tho=go][data-wk="${wk.slack}"]').click()`);
  await waitFor(`!document.querySelector(".tho-dlg[open]") && location.hash === "#work/talk/id/${wk.slack}"`, 5000, "그 일 대화로");
  await sleep(300);
  await ev(`location.hash = "#work/talk/id/${wk.script}"`);
  await waitFor(`location.hash === "#work/talk/id/${wk.script}" && document.querySelector("#th-room #wt-in") && WT.cur() && document.querySelector("#th-room .th-tt") && document.querySelector("#th-room .th-tt").textContent.trim() === "따로 콘텐츠 대본 쓰기"`, 6000, "원래 대화로 돌아옴");
  await sleep(300);
  ok(await ev('document.getElementById("wt-in") && document.getElementById("wt-in").value') === "쓰던 초안", "쓰던 글 그대로");
  const after = await ev('JSON.stringify(Object.keys(__fakeDocs()).sort())');
  ok(before === after, "문서가 새로 생김: " + after);
});

await test(3, "폰 390 · 320 — 가로 넘침 없음 · 누를 곳 44 · 채널 머리 보임", async () => {
  const { patch } = await seed();
  for (const w of [390, 320]) {
    PATCH = patch; await device("iphone", w); await hub();
    await openOrg();
    const g = await ev(`(() => { const d = document.querySelector(".tho-dlg"), s = d.querySelector(".tho-scroll");
      d.querySelectorAll("details").forEach(x => x.open = true);
      const small = [...d.querySelectorAll(".tho-chip,.tho-act,.tho-lk,.tho-row,details.tho-sp > summary,.tho-closed > summary")].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).map(e => e.className + ":" + e.textContent.slice(0, 20));
      const over = [...d.querySelectorAll(".tho-sp *")].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > d.getBoundingClientRect().right + 1).map(e => e.className).slice(0, 5);
      return { sw: s.scrollWidth, cw: s.clientWidth, small, over, doc: document.documentElement.scrollWidth <= innerWidth + 1 }; })()`);
    ok(g.sw <= g.cw + 1 && !g.over.length && g.doc, "가로 넘침 " + w + JSON.stringify(g));
    ok(!g.small.length, "44px 미만 " + w + JSON.stringify(g.small.slice(0, 6)));
    await shot("orgflow-" + w);
    await ev(`document.querySelector(".tho-x").click()`); await sleep(150);
  }
});

/* 4 · 5 재료 — 허브 채널 기록(맥 l3.hubs[허브].orgChannels) · 기획 앱 대본(컨펌 대기) · 게시 막힘 · 비활성 채널. 꾸민 이름만 */
const PH = "꾸민 채널 운영";
const scr = (key, o) => Object.assign({ key, title: key, state: "컨펌 대기", week: "2026-W01", conf: "", work: "" }, o || {});
function l3Of() {
  return { period: "가상 기간", list: [{ key: "가상 목표", goal: "가상 결과" }], hubs: { [PH]: { l3: "가상 목표", st: "진행", orgChannels: [
    { label: "꾸민 모", tasks: [{ title: "T-꾸민 슬랙 지정 일", status: "진행", archived: false }, { title: "T-꾸민 보관 일 하나", status: "완료", archived: true }, { title: "T-꾸민 보류 기록", status: "보류", archived: true }] },
    { label: "꾸민 이벤트", tasks: [{ title: "T-꾸민 이벤트 끝 일", status: "완료", archived: true }] },
    { label: "꾸민 새 채널", tasks: [] }] } } };
}
function patch2(wk, withL3 = true) {
  const p = JSON.parse(JSON.stringify(patchOf(wk)));
  if (withL3) p["snapshot/main"].l3 = l3Of();
  const B = p["cw.data/main"].brands, by = Object.fromEntries(B.map(b => [b.id, b]));
  by.ev.plan = { scripts: [scr("꾸민 대본 가"), scr("꾸민 대본 나", { week: "2026-W02" }), scr("꾸민 컨펌된 대본", { conf: "x" }), scr("꾸민 초안 대본", { state: "초안" })] };
  by.ev.works.push({ key: "2026-01-07 꾸민 막힌 편", title: "꾸민 막힌 편", new: true, finished: true, gates: G("done", "done", "done", "done"), matrix: [{ ch: "가상 게시처", url: "", result: "막힘 — 로그인" }] });
  by.mo.plan = { scripts: [scr("꾸민 모 대본")] };
  by.ki.plan = { inactive: true, scripts: [scr("꾸민 쉬는 대본")] };
  B.push({ id: "nw", name: "꾸민 새 채널", alias: "", works: [], plan: { scripts: [scr("꾸민 새 대본")] } });
  Object.assign(p, { "ct.set/ev": { confirm: { "꾸민 컨펌된 대본": { at: "가상" } } }, "ct.set/mo": { confirm: {} }, "ct.set/ki": { inactive: true, confirm: {} }, "ct.set/nw": { confirm: {} } });
  return p;
}
const chipsOf = () => ev(`[...document.querySelectorAll(".tho-jg")].map(g => g.querySelector(".tho-jh").textContent + "=" + [...g.querySelectorAll(".tho-chip")].map(c => c.innerText.replace(/\\s+/g, "")).join(","))`);

await test(4, "허브 채널 기록만 있는 프로젝트 · 대본 확인 대기 · 예전 프로젝트 대화 · 보관 기록 · 게시 차례 · 비활성 · 건", async () => {
  const { wk } = await seed(); PATCH = patch2(wk); await device("desk", 1280); await hub();
  await openOrg();
  await waitFor(`/꾸민 채널 운영/.test(document.querySelector(".tho-jump").textContent) && !/📝…/.test(document.querySelector(".tho-jump").innerText)`, 8000, "허브 프로젝트 칩 · 대본 수");
  const chips = await chipsOf();
  ok(chips.includes("📺 " + PH + "=꾸민모채널극복기3📝1,꾸민이벤트1✋1🛠1📮1📝2,꾸민새채널0📝1"), "허브 프로젝트 칩 " + JSON.stringify(chips));
  ok(chips.includes("📺 " + PJ + "=꾸민모방2📝1,꾸민이벤트1✋1🛠1📮1📝2,꾸민키생활1⏸"), "Slack 프로젝트 칩(비활성 채널은 수 없이 ⏸) " + JSON.stringify(chips));
  const H = await ev(`(() => { const d = ${sp(PH, "mo")}; d.open = true; d.querySelectorAll("details").forEach(x => x.open = true);
    const first = [...d.children].filter(x => x.tagName !== "SUMMARY" && !x.classList.contains("tho-acts")).map(x => x.className).slice(0, 3);
    return { sum: d.querySelector(":scope > summary").innerText.replace(/\\s+/g, " "), first, hub: d.querySelector(".tho-hubsum").textContent,
      old: [...d.querySelectorAll("[data-tho=go]")].map(b => b.dataset.wk + "|" + b.closest("li").querySelector(".tho-meta").textContent),
      arch: [...d.querySelectorAll(".tho-arch .tho-rec")].map(li => li.innerText.replace(/\\s+/g, " ")), archLinks: d.querySelectorAll(".tho-arch a, .tho-arch button").length,
      scr: [...d.querySelectorAll(".tho-scr a")].map(a => a.getAttribute("href")), scrFold: d.querySelectorAll(".tho-scrl").length }; })()`);
  ok(/3건/.test(H.sum) && !/일</.test(H.sum) && /📝 대본 확인 대기 1/.test(H.sum), "채널 머리 " + JSON.stringify(H.sum));
  ok(H.first[0] === "small tho-hubsum" && H.first[1] === "tho-scr", "펼친 첫 자리 = 허브 기록 · 대본 확인 대기 " + JSON.stringify(H.first));
  ok(/허브 채널 기록 3건 · 완료 1 · 보류 1/.test(H.hub), "허브 기록 수 " + H.hub);
  ok(H.old.length === 1 && H.old[0].startsWith(wk.slack + "|") && /예전 프로젝트 「다 프로젝트 따로」/.test(H.old[0]) && /허브 상태 진행/.test(H.old[0]), "예전 프로젝트 대화 바로가기 " + JSON.stringify(H.old));
  ok(JSON.stringify(H.arch) === JSON.stringify(["꾸민 보관 일 하나 완료 · 보관함", "꾸민 보류 기록 보류 · 보관함"]) && H.archLinks === 0, "보관 기록은 제목 · 상태만 " + JSON.stringify(H));
  ok(H.scr.length === 1 && H.scr[0] === "/content-plan/?b=mo&sc=" + encodeURIComponent("꾸민 모 대본") + "#script" && H.scrFold === 0, "대본 하나는 바로 " + JSON.stringify(H.scr));
  const E = await ev(`(() => { const d = ${sp(PJ, "ev")}; d.open = true; const f = d.querySelector(".tho-scrl");
    return { fold: !!f, open: f && f.open, sum: f && f.querySelector("summary").innerText, links: [...d.querySelectorAll(".tho-scrl a")].map(a => a.textContent), turn: d.querySelector(":scope > summary").innerText.replace(/\\s+/g, " ") }; })()`);
  ok(E.fold && !E.open && /대본 2편 보기/.test(E.sum) && E.links.length === 2 && /꾸민 대본 나/.test(E.links[0]), "여럿은 접어서(새 주 먼저) " + JSON.stringify(E));
  ok(/✋ 확인 대기 1/.test(E.turn) && /📮 게시 차례 1/.test(E.turn), "확인 대기와 게시 차례 따로 " + E.turn);
  ok(await ev(`/게시 막힘 1곳/.test(${sp(PJ, "ev")}.querySelector(".tho-lane-g5 a.tho-ep").textContent)`), "게시가 막힌 완료 편도 열림");
  const N = await ev(`(() => { const d = ${sp(PH, "nw")}; d.open = true; return d.querySelector(".tho-lane-g2 .tho-empty").textContent; })()`);
  ok(/편은 아직 없음 · 위 📝 대본 확인 대기 1편이 이 단계로/.test(N), "편 없는 채널의 ② 촬영 전 " + N);
  const K = await ev(`(() => { const d = ${sp(PJ, "ki")}; d.open = true; return { note: (d.querySelector(".tho-note2") || {}).textContent || "", scr: d.querySelectorAll(".tho-scr").length }; })()`);
  ok(/비활성 채널/.test(K.note) && K.scr === 0, "비활성 채널 " + JSON.stringify(K));
  const tot = await ev(`[...document.querySelectorAll(".tho-dlg details.tho-p")].find(d => d.dataset.oid === ${JSON.stringify("p:" + PH + "\u0001")}).querySelector(":scope > summary .num").textContent`);
  ok(tot === "4", "허브 프로젝트 합계 = 허브 기록 건수 " + tot);
  await ev(`${sp(PH, "mo")}.scrollIntoView({ block: "start" })`); await sleep(100); await shot("orgflow-hub-1280");
  await ev(`(() => { const q = document.getElementById("tho-q"); q.value = "보류 기록"; q.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(150);
  ok(await ev(`/꾸민 보류 기록/.test(document.getElementById("tho-list").textContent) && /1개 찾음/.test(document.getElementById("tho-list").textContent)`), "보관 기록도 찾기");
  await ev(`document.querySelector(".tho-x").click()`); await sleep(150);
  for (const w of [390, 320]) {
    PATCH = patch2(wk); await device("iphone", w); await hub(); await openOrg();
    await waitFor(`/꾸민 채널 운영/.test(document.querySelector(".tho-jump").textContent) && !/📝…/.test(document.querySelector(".tho-jump").innerText)`, 8000, "폰 허브 칩 · 대본 수");
    const g = await ev(`(() => { const d = document.querySelector(".tho-dlg"), s = d.querySelector(".tho-scroll"); d.querySelectorAll("details").forEach(x => x.open = true);
      const small = [...d.querySelectorAll(".tho-chip,.tho-act,.tho-row,.tho-scrl > summary,.tho-closed > summary,details.tho-sp > summary")].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).map(e => e.className);
      return { sw: s.scrollWidth, cw: s.clientWidth, small, doc: document.documentElement.scrollWidth <= innerWidth + 1 }; })()`);
    ok(g.sw <= g.cw + 1 && g.doc && !g.small.length, "폰 " + w + " " + JSON.stringify(g));
    await ev(`${sp(PH, "mo")}.scrollIntoView({ block: "start" })`); await sleep(100); await shot("orgflow-hub-" + w);
    await ev(`document.querySelector(".tho-x").click()`); await sleep(150);
  }
});

await test(5, "관제 자료 못 읽음 → 안내와 다시 읽기 · 허브 기록이 늦게 와도 그 자리에서 다시 그림", async () => {
  const { wk } = await seed(); PATCH = patch2(wk, false); LSX = { __fail: JSON.stringify({ get: "cw.data/" }) };
  await device("desk", 1280); await hub();
  await ev(`(() => { const b = [...document.querySelectorAll("[data-act=thorg]")].find(x => x.getClientRects().length); b.click(); })()`);
  await waitFor(`document.querySelector(".tho-dlg[open] .tho-jump .tho-chip")`, 8000, "칩");
  await waitFor(`/못 읽음/.test(document.querySelector(".tho-jump").innerText)`, 8000, "대본 못 읽음 표시");
  const A = await ev(`(() => { const d = ${sp(PJ, "ev")}; d.open = true; return { warn: d.querySelector(".tho-warn").textContent, lane: d.querySelector(".tho-lane-g2 .tho-empty").textContent, n: d.querySelector(".tho-lane-g2 .tho-ln .num").textContent, retry: d.querySelectorAll("[data-tho=retry]").length, none: [...d.querySelectorAll(".tho-empty")].some(p => p.textContent.trim() === "없음") }; })()`);
  ok(/관제 편 · 대본 자료를 못 읽었어요 — 편 · 대본이 없는 게 아니에요/.test(A.warn) && /못 읽음/.test(A.lane) && A.n === "…" && A.retry === 1 && !A.none, "실패 안내(채널마다 한 번 · 없음 · 0 아님) " + JSON.stringify(A));
  ok(!(await ev(`/꾸민 채널 운영/.test(document.querySelector(".tho-dlg").textContent)`)), "허브 기록이 아직 없음");
  await ev(`(() => { const q = document.getElementById("tho-q"); q.value = "꾸민"; q.dispatchEvent(new Event("input", { bubbles: true })); })()`); await sleep(100);
  await ev(`localStorage.removeItem("__fail")`);
  await ev(`document.querySelector("[data-tho=retry]").click()`);
  await waitFor(`/📝2/.test(document.querySelector(".tho-jump").innerText.replace(/\\s+/g, ""))`, 8000, "다시 읽기 뒤 대본 수");
  ok(await ev(`!/못 읽/.test(document.querySelector(".tho-dlg").textContent)`), "다시 읽은 뒤 실패 글이 남음");
  const snap = JSON.parse(JSON.stringify(PATCH ? PATCH["snapshot/main"] : patch2(wk, false)["snapshot/main"])); snap.l3 = l3Of();
  await ev(`window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(snap)})`);
  await waitFor(`document.querySelector(".tho-dlg[open]") && /꾸민 채널 운영/.test(document.querySelector(".tho-jump").textContent)`, 10000, "늦게 온 허브 기록으로 다시 그림");
  ok(await ev(`document.getElementById("tho-q").value === "꾸민" && /꾸민 보관 일 하나/.test(document.getElementById("tho-list").textContent)`), "찾기 글 그대로 · 허브 기록 보임");
});

await device("desk", 1280);
P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
