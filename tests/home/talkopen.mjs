#!/usr/bin/env node
/* 🏢 맡을 부서 · 팀 · 🚪 이어갈 곳 · 부서 · 팀 대화 (2026-12-29) — 꾸민 자료 · 가짜 서버만(바깥 주소 · 돈 드는 호출 없음). 돌리기: python3 build.py && node tests/home/talkopen.mjs [번호]
   1 태스크 방 — 접힌 한 줄(이어갈 곳 · 맡을 부서)이 원래 대화 위 · 펼치면 두 칸 · 추천은 조직도 규칙 · 이어갈 곳 고르기는 보내지 않음 · 쓰던 글 그대로
   2 사례 ① 앱 고치는 말 → 개발 부서 추천 → 정하기 → 같은 방 · 같은 일 번호 · T3 초안에 부서 · 스킬
   3 사례 ② 열린 일 0 인 콘텐츠 팀 방 — 팀 절차 스킬 먼저 · Brainy 팀 대화 첫 요청에 팀 · 스킬 · 쓰기 도구 없음 · T3 초안 범위
   4 조직도 — 부서 · 팀 대화 입구 → 그 방
   5 폰 390 · 320 — 넘침 · 44px
   6 (보강) 대화가 쌓인 팀 대화 — 아래 줄에서 스킬 · 방식 바꾸기(쓰던 글 그대로) · 개선안 요청은 입력 칸에만 · /log 마무리는 명령 칸 초안(보내지 않음) · 팀 듀엣 방 · 같은 허브 Slack
   7 (보강) 끝난 일 「업무 중 고른 대로」 — 이번 수정만이면 태스크에만 */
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
const txt = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).innerText || ""`);
const docs = () => ev("__fakeDocs()");
/* 보낸 것 — 맥 명령 · 저장된 대화 · 대화 요청(배열 입력). 홈이 스스로 만드는 하루 결산 요청(글 하나 입력)은 뺀다 */
const sentDocs = async () => Object.entries(await docs()).filter(([p, r]) => /^(cmd|chat)\//.test(p) || (/^ai\//.test(p) && Array.isArray(r.data && r.data.input))).map(([p]) => p).sort();
const asks = async () => Object.entries(await docs()).filter(([p, r]) => /^ai\//.test(p) && Array.isArray(r.data && r.data.input)).map(([p, r]) => r.data);
const rowOf = n => `[...document.querySelectorAll("#th-list .th-row")].find(r => !r.classList.contains("th-also") && r.querySelector(".th-t").textContent.trim() === ${JSON.stringify(n)})`;
async function toList() { if (await ev(`document.querySelector(".th-app").getAttribute("data-pane") === "room" && !!document.querySelector(".th-tolist") && !!document.querySelector(".th-tolist").getClientRects().length`)) { await click(".th-tolist"); await sleep(150); } }
async function pick(n) {
  await toList();
  ok(await ev(`(() => { const r = ${rowOf(n)}; if (!r) return false; r.scrollIntoView({ block: "center" }); r.click(); return true; })()`), "줄 없음: " + n);
  await waitFor(`document.querySelector("#th-room .th-tt") && document.querySelector("#th-room .th-tt").textContent.trim() === ${JSON.stringify(n)}`, 6000, "고른 일 방: " + n);
  await sleep(300);
}

/* 꾸민 조직도 — 실제 부서 · 브랜드 이름 아님. 콘텐츠 팀 skills 는 맥 조직도 설정에 skills 가 실렸다고 가정(남은 일 — 맥 org_app.py) */
const TODAY = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const PJ = "다 프로젝트 따로";
const ORG = { depts: [
  { id: "dev", icon: "💻", name: "꾸민 개발 부서", units: [{ id: "home", name: "꾸민 홈 앱", app: "https://x.example/home/" }, { id: "tools", name: "꾸민 도구" }], skills: ["app-check", "app-new"] },
  { id: "plain", name: "가상 별빛", units: [], skills: ["glow", "long".repeat(14)] },
  { id: "content", skills: ["sky"], icon: "🎬", name: "꾸민 콘텐츠 제작", units: [{ id: "lab", name: "꾸민랩", space: "lab", skills: ["content-team", "script", "script-review"] }, { id: "empty", name: "꾸민 빈팀", skills: ["content-team", "script"] }] },
  { id: "learn", icon: "📚", name: "꾸민 학습", units: [{ id: "adcourse", name: "꾸민 광고 실습" }] }],
  rules: [{ hubs: ["다따로", PJ], to: "content/lab" }, { hubs: ["가방향", "가 프로젝트 큰 방향"], any: ["광고"], to: "learn/adcourse" }], loose: [], at: "x",
  done: [{ title: "따로 끝난 대본", project: PJ, done: TODAY }] };
function patch(org = ORG) {
  const snap = JSON.parse(JSON.stringify(HOME_SEED["snapshot/main"])); if (org) snap.org = org;
  return { "snapshot/main": snap, "config/main": { cmdTrigger: "trig-fake" } };
}
const T1 = "따로 콘텐츠 대본 쓰기";
async function openWays() { if (!(await ev(`document.getElementById("th-open").open`))) { await click("#th-open > summary"); await sleep(150); } ok(await ev(`!!document.getElementById("th-way") && document.getElementById("th-open").open`), "펼침"); }

await test(1, "태스크 방 — 두 칸이 대화 위 · 조직도 추천 · 이어갈 곳 고르기는 보내지 않음 · 쓰던 글 그대로", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await pick(T1);
  await waitFor(`document.getElementById("th-open")`, 6000, "한 줄");
  const sum = await txt("#th-open > summary");
  ok(/🚪 ✦ Brainy/.test(sum) && /🏢 꾸민랩 추천/.test(sum) && !(await ev(`document.getElementById("th-open").open`)), "접힌 한 줄 " + sum);
  await openWays();
  const pos = await ev(`(() => { const a = document.getElementById("th-team").getBoundingClientRect().top, b = document.getElementById("th-way").getBoundingClientRect().top, c = document.querySelector("#th-room .th-conv").getBoundingClientRect().top; return [a < b, b < c]; })()`);
  ok(pos[0] && pos[1], "순서 부서 › 이어갈 곳 › 대화 " + pos);
  const tm = await txt("#th-team");
  ok(/추천/.test(tm) && /꾸민 콘텐츠 제작 › 꾸민랩/.test(tm) && /조직도 규칙/.test(tm) && /content-team/.test(tm), "추천 " + tm);
  ok(!/꾸민 광고 실습/.test(tm), "같은 이름 다른 팀과 안 섞임");
  await shot("team-desktop");
  const W = await ev(`[...document.querySelectorAll("#th-way [data-act=thway]")].map(b => b.dataset.v + ":" + b.getAttribute("aria-checked") + ":" + b.querySelector(".th-wys").textContent)`);
  ok(W.length === 4 && W[0] === "brainy:true:기존 대화", "길 " + W);
  ok(W[1].startsWith("slack:") && W[2].startsWith("t3:") && W[3].startsWith("duet:"), "네 길 " + W);
  const before = await sentDocs();
  await ev(`(() => { const t = document.querySelector("#th-room #wt-in"); t.value = "쓰던 글 하나"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await click('#th-way [data-act=thway][data-v="t3"]'); await sleep(200);
  ok(await ev(`document.querySelector('#th-way [data-v="t3"]').getAttribute("aria-checked") === "true" && /초안/.test(document.querySelector("#th-way .th-wayd").innerText)`), "T3 고름 · 설명");
  ok(await ev(`document.querySelector("#th-room #wt-in").value === "쓰던 글 하나"`), "쓰던 글 유지");
  ok(await ev(`JSON.parse(localStorage.getItem("brainy-way"))[${JSON.stringify(await ev(`location.hash.split("/").pop()`))}] === "t3"`), "이 기기에 고름 저장");
  await click('#th-way [data-act=thway][data-v="duet"]'); await sleep(150);
  ok(/못 열어요|대체|기존 대화/.test(await txt("#th-way .th-ways")), "듀엣 상태 글");
  ok(JSON.stringify(await sentDocs()) === JSON.stringify(before), "고르기만으로 보낸 것 없음");
  ok(await ev(`/^#work\\/talk\\/id\\/wk-[0-9a-f]{8}$/.test(location.hash)`), "같은 방 주소");
  ok(await ev(`document.getElementById("th-open").open`) && /🚪 🎙 듀엣/.test(await txt("#th-open > summary")), "다시 그려도 펼친 채 · 한 줄에 고른 곳");
  ok(await ev(`document.getElementById("th-open").open`) && /🚪 🎙 듀엣/.test(await txt("#th-open > summary")), "다시 그려도 펼친 채 · 한 줄에 고른 곳");
});

await test(2, "사례 ① 앱 고치는 말 → 개발 부서 추천 → 정하기 — 같은 방 · 같은 번호 · T3 초안에 부서 · 스킬", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await pick(T1);
  const wk = await ev(`location.hash.split("/").pop()`); await openWays();
  await ev(`(() => { const t = document.querySelector("#th-room #wt-in"); t.value = "조회값을 고쳐야 돼"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await click('#th-way [data-act=thway][data-v="slack"]'); await sleep(200);   /* 다시 그리기 — 추천이 지금 쓰는 말을 읽는다 */
  const tm = await txt("#th-team");
  ok(/꾸민 개발 부서/.test(tm) && /앱 · 도구를 고치는 일은 개발 부서에서/.test(tm), "개발 추천 " + tm);
  const before = await sentDocs();
  await click("#th-team [data-act=thteamset]"); await sleep(250);
  const s = await ev(`JSON.parse(localStorage.getItem("brainy-dept:" + ${JSON.stringify(wk)}))`);
  ok(s && s.team === "dev" && s.to === "dev" && s.skill === "app-check", "저장 " + JSON.stringify(s));
  const tm2 = await txt("#th-team");
  ok(/꾸민 개발 부서/.test(tm2) && /원래 소속 꾸민 콘텐츠 제작 › 꾸민랩/.test(tm2) && /app-check/.test(tm2) && !/추천/.test(tm2.split("\n")[0]), "지금 부서 " + tm2);
  ok(await ev(`location.hash.endsWith(${JSON.stringify(wk)}) && document.querySelector("#th-room .th-tt").textContent.trim() === ${JSON.stringify(T1)} && document.querySelector("#th-room #wt-in").value === "조회값을 고쳐야 돼"`), "같은 방 · 쓰던 글");
  ok(JSON.stringify(await sentDocs()) === JSON.stringify(before), "정하기는 보내지 않음");
  /* T3 초안 — 확인 칸 글에 부서 · 스킬 줄 */
  await ev(`(() => { const b = [...document.querySelectorAll("#th-room [data-act=t3open]")].find(x => x.getClientRects().length); if (!b) { document.querySelector("details.th-more").open = true; } (b || document.querySelector("#th-room [data-act=t3open]")).click(); })()`);
  await waitFor(`document.querySelector("#th-room .t3conf a[href^='t3code:']")`, 5000, "T3 확인 칸");
  const t3 = await ev(`decodeURIComponent(document.querySelector("#th-room .t3conf a[href^='t3code:']").getAttribute("href"))`);
  ok(/맡을 부서 · 팀: 꾸민 개발 부서 \(원래 소속 꾸민 콘텐츠 제작 › 꾸민랩\)/.test(t3) && /app-check/.test(t3), "T3 초안 " + t3.slice(0, 600));
  ok(JSON.stringify(await sentDocs()) === JSON.stringify(before), "확인 칸만 — 보낸 것 없음");
  /* 원래대로 */
  await click("#th-team [data-act=thteamreset]"); await sleep(200);
  const s2 = await ev(`localStorage.getItem("brainy-dept:" + ${JSON.stringify(wk)})`);
  ok(!s2 || !JSON.parse(s2).team, "원래대로 " + s2);
  ok(/추천/.test(await txt("#th-team")), "다시 추천만");
});

await test(3, "사례 ② 열린 일 0 인 팀 방 — 팀 절차 먼저 · Brainy 팀 대화 첫 요청에 팀 · 스킬 · 도구 없음 · T3 범위", async () => {
  PATCH = patch(); await device("desk", 1280); await hub("#work/talk/team/" + encodeURIComponent("content/empty"));
  await waitFor(`document.querySelector(".th-teamh h2") && /꾸민 빈팀/.test(document.querySelector(".th-teamh h2").textContent)`, 6000, "팀 방");
  const h = await txt(".th-teamh");
  ok(/열린 일 · 0/.test(h) && /지금 열린 일이 없어요/.test(h) && /끝 1/.test(h) === false, "0건 안내 " + h.slice(0, 300));
  const sk = await ev(`[...document.querySelectorAll(".th-teamh [data-act=thteamsk]")].map(b => b.dataset.sk)`);
  ok(sk[0] === "content-team" && sk[1] === "script", "팀 절차 먼저 " + sk);
  ok(/추천 · 「팀 전체 흐름 · content-team」/.test(h), "content-team 추천");
  await shot("team-desktop");
  const W = await ev(`[...document.querySelectorAll("#th-way [data-act=thway]")].map(b => b.dataset.v + ":" + b.getAttribute("aria-checked"))`);
  ok(W.join() === "brainy:true,slack:false,t3:false,duet:false", "길 " + W);
  await click('.th-teamh [data-act=thteamsk][data-sk="content-team"]'); await sleep(150);
  ok(await ev(`JSON.parse(localStorage.getItem("brainy-team:content/empty")).skill === "content-team"`), "스킬 저장");
  const before = await sentDocs();
  await click("#th-way [data-act=thteamchat]");
  await waitFor(`!document.getElementById("sheet").hidden && /부서 · 팀: 꾸민 콘텐츠 제작 › 꾸민 빈팀/.test(document.getElementById("chat-ctx").textContent)`, 5000, "팀 대화 열림");
  ok(/content-team/.test(await txt("#msgs")) && /넣어/.test(await txt("#msgs")), "범위 안내");
  ok(JSON.stringify(await sentDocs()) === JSON.stringify(before), "열기만 — 보낸 것 없음");
  await ev(`(() => { const t = document.getElementById("chat-input"); t.value = "대본 검수 순서를 줄이고 싶어"; t.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("chat-send").click(); })()`);
  let A = []; for (let i = 0; i < 60 && !A.length; i++) { await sleep(100); A = await asks(); }
  ok(A.length === 1, "대화 요청 하나 " + A.length);
  const req = A[0];
  const rules = req.input[0].content;
  ok(/부서 · 팀: 꾸민 콘텐츠 제작 › 꾸민 빈팀/.test(rules) && /이번에 다듬을 스킬: content-team/.test(rules) && /열린 일 0건/.test(rules), "첫 요청 범위 " + rules.slice(rules.indexOf("## 부서"), rules.indexOf("## 부서") + 500));
  ok(/상위 절차, 다른 부서 스킬, 새 자동화/.test(rules) && (req.tools || []).length === 0, "쓰기 도구 없음");
  ok(!/=== 데이터 ===/.test(rules) && !/라이프 코치/.test(rules) && rules.length < 8000, "팀 맥락만 — 개인 기록 · 전체 데이터 · 도구 안내 없음 (" + rules.length + "자)");
  ok(/\.claude\/skills 부터 대조/.test(rules), "스킬 원본 대조 줄");
  ok(req.input[req.input.length - 1].content === "대본 검수 순서를 줄이고 싶어", "말 그대로");
  await click("[data-act=chatclose]"); await sleep(200);
  /* T3 초안 — 범위 줄 · 확인 뒤 열기 */
  await click('#th-way [data-act=thway][data-v="t3"]'); await sleep(120);
  await click("#th-way [data-act=thteamt3]"); await sleep(150);
  const t3 = await ev(`document.querySelector(".th-tmt3 textarea").value`);
  ok(/부서 · 팀: 꾸민 콘텐츠 제작 › 꾸민 빈팀/.test(t3) && /content-team/.test(t3) && /없음 — 일 없이 방식만/.test(t3) && /「넣어」 한 것만/.test(t3), "T3 초안 " + t3);
  ok(await ev(`/^t3code:\\/\\/new\\?/.test(document.querySelector(".th-tmt3 a.btn").getAttribute("href"))`), "확인 단추가 T3 새 초안");
  /* 듀엣 — 목록 + 인계 글 복사(보내지 않음) */
  await click('#th-way [data-act=thway][data-v="duet"]'); await sleep(120);
  ok(/목록에서 방을 골라요/.test(await txt("#th-way")) && /듀엣 방 키 없음/.test(await txt("#th-way")), "듀엣 미연결 안내(조직도 키 없음)");
  ok((await sentDocs()).filter(p => /^cmd\//.test(p)).length === 0, "맥 명령 없음");
});

await test(4, "조직도 — 부서 · 팀 대화 입구 → 그 방(일 0 부서에도)", async () => {
  PATCH = patch(); await device("desk", 1280); await hub();
  await ev(`(() => { const b = [...document.querySelectorAll("[data-act=thorg]")].find(x => x.getClientRects().length); b.click(); })()`);
  await waitFor(`document.querySelector(".tho-dlg[open]")`, 6000, "조직도 창");
  await sleep(600);
  const L = await ev(`[...document.querySelectorAll(".tho-dlg .tho-team")].map(a => a.getAttribute("href") + "|" + a.textContent)`);
  ok(L.some(x => x.startsWith("#work/talk/team/plain|")) && await ev(`!document.querySelector('.tho-dlg [data-dept="plain"] [data-oid="du:plain"]')`), "하위 조직 없이 부서 대화만 표시");
  ok(L.some(x => x.startsWith("#work/talk/team/dev|") && /부서 대화/.test(x)), "개발 부서 입구 " + L);
  ok(L.some(x => x.startsWith("#work/talk/team/content%2Flab|") && /팀 대화/.test(x)), "콘텐츠 팀 입구 " + L);
  await ev(`(() => { const a = [...document.querySelectorAll(".tho-dlg .tho-team")].find(a => a.getAttribute("href") === "#work/talk/team/dev"); a.scrollIntoView({ block: "center" }); a.click(); })()`);
  await waitFor(`location.hash === "#work/talk" && !document.querySelector(".tho-dlg[open]") && document.querySelector("#sheet:not([hidden]) [data-act=thteammore][data-v=dev]")`, 6000, "그 자리에서 개발 부서 대화");
  await click("#sheet [data-act=thteammore]");
  await waitFor(`location.hash === "#work/talk/team/dev" && document.querySelector("#sheet").hidden && document.querySelector(".th-teamh h2")`, 6000, "다른 대화 방법");
  const sk = await ev(`[...document.querySelectorAll(".th-teamh [data-act=thteamsk]")].map(b => b.dataset.sk)`);
  ok(sk[0] === "app-check" && sk.includes("app-new"), "개발 스킬 " + sk);
  ok(await ev(`document.querySelectorAll(".th-tmsub a.chip").length === 2`), "부서 안 팀 바로가기");
});

await test(5, "폰 390 · 320 — 태스크 방 · 팀 방 넘침 없음 · 누를 곳 44px", async () => {
  for (const w of [390, 320]) {
    PATCH = patch(); await device("iphone", w); await hub("#work/talk/team/" + encodeURIComponent("content/lab"));
    await waitFor(`document.querySelector(".th-teamh h2")`, 6000, "팀 방");
    const o1 = await ev(`document.documentElement.scrollWidth <= innerWidth + 1`);
    const small = await ev(`[...document.querySelectorAll(".th-teamh button, .th-teamh a.btn, .th-teamh .chip")].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.slice(0, 20))`);
    ok(o1 && !small.length, w + " 팀 방 " + o1 + " " + small);
    await shot("talkopen-team-" + w);
    const more = ".th-teamh details[data-tw-more]";
    ok(await ev(`!document.querySelector('${more}').open && !!document.querySelector('.th-teamh [data-sk="sky"]').getClientRects().length`), "상위는 바로, 다른 부서는 접힘");
    await click(more + " summary"); await sleep(100);
    await click(more + ' [data-sk="glow"]'); await sleep(150);
    ok(await ev(`document.querySelector('${more}').open && document.querySelector('${more} [data-sk="glow"]').ariaPressed === "true" && document.documentElement.scrollWidth <= innerWidth + 1`), "다른 부서 선택과 펼침 유지 " + w);
    await shot("expanded-" + w);
    PATCH = patch(); await hub(); await pick(T1);
    const top = await ev(`(() => { const a = document.getElementById("th-open").getBoundingClientRect(), i = document.querySelector("#th-room #wt-in").getBoundingClientRect(), tb = document.querySelector(".tabs").getBoundingClientRect(); return [a.height, i.bottom, tb.top]; })()`);
    ok(top[0] < 60 && top[1] <= top[2] + 1, w + " 접힌 한 줄 · 쓰는 칸이 첫 화면 " + top);
    await openWays();
    const o2 = await ev(`document.documentElement.scrollWidth <= innerWidth + 1`);
    const small2 = await ev(`[...document.querySelectorAll("#th-team button, #th-team a.btn, #th-way button, #th-way a.btn")].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.slice(0, 20))`);
    ok(o2 && !small2.length, w + " 태스크 방 " + o2 + " " + small2);
    await shot("talkopen-room-" + w);
  }
});


await test(6, "대화가 쌓인 팀 대화 — 스킬 바꾸기 · 개선안 요청 · /log 마무리 초안 · 팀 듀엣 방 · 같은 허브 Slack", async () => {
  const org = JSON.parse(JSON.stringify(ORG));
  org.depts[0].duetRoom = "app"; org.depts.find(d => d.id === "content").units[0].slackProject = "꾸민 콘텐츠 허브"; org.depts.find(d => d.id === "content").units[0].duetRoom = "script-e";
  PATCH = Object.assign(patch(org), { "marks/talkSlack": { team: "TFAKE00001", channel: "CFAKE00001", domain: "fake-co.slack.com",
    projects: { "꾸민 광고 허브": { channel: "CFAKEAD001", spaces: { lab: { label: "꾸민랩 광고", channel: "CFAKEAD002" } } }, "꾸민 콘텐츠 허브": { channel: "CFAKECT001", spaces: { lab: { label: "꾸민랩", channel: "CFAKECT002" } } } },
    duet: { rooms: { app: "https://claude.ai/duet/chan_FAKEAPP0001", "script-e": "https://claude.ai/duet/chan_FAKESCR0001" } } } });
  await device("desk", 1280); await hub("#work/talk/team/" + encodeURIComponent("content/lab"));
  await waitFor(`document.querySelector(".th-teamh h2") && /꾸민랩/.test(document.querySelector(".th-teamh h2").textContent)`, 6000, "팀 방");
  await click('#th-way [data-act=thway][data-v="slack"]'); await sleep(150);
  const sh = await ev(`[...document.querySelectorAll("#th-way a")].map(a => a.getAttribute("href")).join(" ")`);
  ok(/CFAKECT002/.test(sh) && !/CFAKEAD002/.test(sh), "같은 허브(콘텐츠) 방만 " + sh);
  await click('#th-way [data-act=thway][data-v="duet"]'); await sleep(150);
  ok(/등록된 듀엣 방/.test(await txt("#th-way")) && await ev(`!!document.querySelector('#th-way a[href="https://claude.ai/duet/chan_FAKESCR0001"]')`), "팀 듀엣 방 바로 " + await txt("#th-way .th-wayd"));
  await click('.th-teamh [data-act=thteamsk][data-sk="content-team"]'); await sleep(120);
  await click('.th-teamh [data-act=thteammode][data-md="repeat"]'); await sleep(120);
  await click('#th-way [data-act=thway][data-v="brainy"]'); await sleep(120);
  await click("#th-way [data-act=thteamchat]");
  await waitFor(`!document.getElementById("sheet").hidden && document.querySelector("#chat-ops .tc-bar")`, 5000, "팀 대화 + 아래 줄");
  await ev(`(() => { const t = document.getElementById("chat-input"); t.value = "검수 단계를 줄이고 싶어"; t.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("chat-send").click(); })()`);
  await waitFor(`document.querySelectorAll("#msgs .bub.ai:not(.wait)").length >= 1`, 8000, "답");
  await sleep(200);
  ok(await ev(`!document.querySelector("#msgs .tkc-ctx")`) && await ev(`!!document.querySelector("#chat-ops .tc-bar")`), "대화가 쌓여도 아래 줄은 보임");
  ok(/content-team/.test(await txt("#chat-ops")) && /반복 개선/.test(await txt("#chat-ops")), "지금 스킬 · 방식 " + await txt("#chat-ops"));
  await ev(`(() => { const t = document.getElementById("chat-input"); t.value = "쓰던 초안"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  const n0 = await ev(`document.querySelectorAll("#msgs .bub").length`), before = await sentDocs();
  await click('#chat-ops [data-act=thteamcb]'); await sleep(120);
  await click('#chat-ops [data-act=thteamsk][data-sk="script"]'); await sleep(120);
  await click('#chat-ops [data-act=thteammode][data-md="once"]'); await sleep(120);
  const sel = await ev(`JSON.parse(localStorage.getItem("brainy-team:content/lab"))`);
  ok(sel.skill === "script" && sel.mode === "once", "바꾼 스킬 · 방식 저장 " + JSON.stringify(sel));
  ok(await ev(`document.getElementById("chat-input").value === "쓰던 초안" && document.querySelectorAll("#msgs .bub").length === ${n0}`), "쓰던 글 · 대화 그대로");
  ok(/script/.test(await txt("#chat-ops .tc-now")) && /이번 수정/.test(await txt("#chat-ops .tc-now")), "줄에 새 선택");
  await click('#chat-ops [data-act=thteamask]'); await sleep(120);
  ok(await ev(`/^쓰던 초안\\n「script」 — 이번 수정만/.test(document.getElementById("chat-input").value)`), "개선안 요청은 쓰던 글 뒤에 잇기만 " + await ev(`document.getElementById("chat-input").value`));
  ok(JSON.stringify(await sentDocs()) === JSON.stringify(before), "바꾸기 · 요청 넣기는 보내지 않음");
  await click('#chat-ops [data-act=thteamfin]');
  await waitFor(`location.hash === "#notes/led" && document.getElementById("cmd-input") && document.getElementById("sheet").hidden`, 6000, "명령 칸으로");
  const cmd = await ev(`document.getElementById("cmd-input").value`);
  ok(/^\/log 부서 · 팀 대화 마무리 — 꾸민 콘텐츠 제작 › 꾸민랩/.test(cmd) && /이번 수정만/.test(cmd) && /\.claude\/skills 부터 대조/.test(cmd) && /「넣어」 한 것만/.test(cmd), "마무리 초안 " + cmd.slice(0, 400));
  ok(JSON.stringify(await sentDocs()) === JSON.stringify(before), "마무리 초안만 — 맥 명령 · 대화 요청 안 보냄");
  ok(await ev(`document.getElementById("chat-input").value.startsWith("쓰던 초안")`), "대화 쓰던 글 보존");
  /* 개발 부서 — 듀엣 방 바로 */
  await P.send("Page.navigate", { url: BASE + "/home/index.html#work/talk/team/dev" });
  await waitFor(`document.querySelector(".th-teamh h2") && /꾸민 개발 부서/.test(document.querySelector(".th-teamh h2").textContent)`, 8000, "개발 부서 방");
  await click('#th-way [data-act=thway][data-v="duet"]'); await sleep(150);
  ok(await ev(`!!document.querySelector('#th-way a[href="https://claude.ai/duet/chan_FAKEAPP0001"]')`) && (await txt("#th-way .th-wgo")).match(/듀엣 방.*?열기/g)?.length === 1 && await ev(`document.querySelectorAll("#th-way .th-wgo a").length === 1 && document.querySelector("#th-way .th-wgo button").textContent === "인계 글 복사"`), "개발 부서 듀엣 방 " + await txt("#th-way .th-wgo"));
});

await test(7, "끝난 일 「업무 중 고른 대로」 — 이번 수정만이면 스킬 수정이 아니라 태스크에만", async () => {
  const wk = await (async () => { PATCH = patch(); await device("desk", 1280); await hub(); return ev(`TALKHUB.handKey({ proj: ${JSON.stringify(PJ)}, title: "따로 끝난 대본" })`); })();
  LSX = { ["brainy-dept:" + wk]: JSON.stringify({ v: 1, wk, proj: PJ, title: "따로 끝난 대본", from: "script", to: "script", team: "content/lab", skill: "content-team", mode: "once", at: "x" }) };
  PATCH = patch(); await hub();
  await ev(`(() => { const b = [...document.querySelectorAll("[data-act=thorg]")].find(x => x.getClientRects().length); b.click(); })()`);
  await waitFor(`document.querySelector(".tho-dlg[open] .tho-sel")`, 8000, "업무 중 고른 것 칸");
  const t = await ev(`document.querySelector(".tho-dlg .tho-sel").textContent`);   /* 접힌 칸 안이라 textContent */
  ok(/이번 수정/.test(t) && /📌 보낼 것 · 이 태스크에만/.test(t) && !/🧰 보낼 것/.test(t), "보낼 것 표시 " + t);
  await waitFor(`(() => { const b = document.querySelector('.tho-dlg [data-tho="keepsel"]'); return b && !b.disabled; })()`, 8000, "마무리 단추 켜짐(가짜 서버)");
  await ev(`(() => { const d = document.querySelector('.tho-dlg details[data-oid="kp:all"]'); if (d) d.open = true; const b = document.querySelector('.tho-dlg [data-tho="keepsel"]'); b.scrollIntoView({ block: "center" }); b.click(); })()`);
  let C = []; for (let i = 0; i < 60 && !C.length; i++) { await sleep(100); C = Object.entries(await docs()).filter(([k]) => /^cmd\//.test(k)).map(([, r]) => (r.data || r).text || ""); }
  ok(C.length === 1 && /^🗂 마무리된 일 남기기 — 이 태스크에만/.test(C[0]) && !/고른 스킬/.test(C[0]) && /업무 중 고른 부서 · 팀: «꾸민 콘텐츠 제작 › 꾸민랩»/.test(C[0]), "가짜 맥 명령 — 태스크에만 " + JSON.stringify(C));
});


await test(8, "회귀 — 담당 dev · 스킬 · 반복 개선이 있던 일: 다른 팀의 스킬은 빼고 「원래대로」가 되돌림", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await pick(T1);
  const wk = await ev(`location.hash.split("/").pop()`), key = "brainy-dept:" + wk;
  const proj = PJ, title = T1;
  LSX = { [key]: JSON.stringify({ v: 1, wk, proj, title, from: "script", to: "dev", skill: "content-check", mode: "repeat", at: "x" }) };
  PATCH = patch(); await hub(); await pick(T1); await openWays();
  ok(!/content-check/.test(await txt("#th-team")) && /content-team/.test(await txt("#th-team")), "새 팀 범위로 추천 " + await txt("#th-team"));
  await click("#th-team [data-act=thteamset]"); await sleep(250);
  const s1 = await ev(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}))`);
  ok(s1 && s1.team === "content/lab" && s1.to === "dev" && s1.skill === "content-team" && s1.mode === "repeat", "정하기 — 새 팀 추천 스킬과 기존 방식 " + JSON.stringify(s1));
  await click("#th-team [data-act=thteamreset]"); await sleep(250);
  const s2 = await ev(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}))`);
  ok(s2 && !s2.team && s2.to === "dev" && s2.skill === "content-check" && s2.mode === "repeat", "원래대로 — 고르기 전 그대로 " + JSON.stringify(s2));
});

await test(9, "하위 조직 없는 부서 방에서 직접 지정한 스킬 선택", async () => {
  PATCH = patch(); await device("desk", 1280); await hub("#work/talk/team/plain");
  await waitFor(`document.querySelector(".th-teamh [data-sk=glow]")`, 6000, "부서 방");
  await click(".th-teamh [data-sk=glow]"); await sleep(150);
  ok(await ev(`!document.querySelector(".th-teamh .th-tmsub") && JSON.parse(localStorage.getItem("brainy-team:plain")).skill === "glow"`), "빈 탐색 줄 없이 저장");
});
await test(10, "이대로 정하기에서 상위·다른 부서의 기존 선택 유지", async () => {
  PATCH = patch(); await device("desk", 1280); await hub(); await pick(T1);
  const wk = await ev(`location.hash.split("/").pop()`), key = "brainy-dept:" + wk;
  for (const skill of ["sky","glow"]) {
    LSX = { [key]: JSON.stringify({ v:1, wk, proj:PJ, title:T1, from:"script", to:"script", skill, mode:"repeat", at:"x" }) };
    PATCH = patch(); await hub(); await pick(T1); await openWays();
    await click("#th-team [data-act=thteamset]"); await sleep(150);
    const saved = await ev(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}))`);
    ok(saved.team === "content/lab" && saved.skill === skill && saved.mode === "repeat", "기존 선택 " + skill);
  }
});
P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
