#!/usr/bin/env node
/* 같이 하기 칸(공통 work-talk.js) 📷 사진 자료 회귀 시험 (2026-12-27 동욱 「왜 사진 자료 업로드 칸이 없지 이건 기준으로 바꿔」 — 앱 규칙 「만들 때」 39).
   조립한 home/ · ad/ · course/ 를 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 꾸민 자료와 그린 사진만 ·
   맥 AI 대신 가짜 답(돈 드는 호출 없음). 사진은 캔버스로 그린 작은 그림 — 실제 사진 · 기록을 쓰지 않는다.
   돌리기: python3 build.py && node tests/wt/photo.mjs   (한 가지만: node tests/wt/photo.mjs 3)
   0 WT 를 쓰는 앱 조립본(홈 · 작업실 · 광고 · 강의 · 큰바위 · 운동 자세 · 보컬)에 📷 칸이 다 들어감
   1 홈 업무 카드 — 📷 단추(누를 곳 44 · 🎙 받아쓰기 · ↑ 안 가림) · 고르기 · 붙여 넣기(글 같이면 글 그대로) · 빼기 · 고르기만으론 안 보냄 · 보내면 사진이 맥 요청에 · 대화 문서엔 장수만
   2 사진만 보내기 · 접었다 펴도 · 다시 그려도 그대로 · 다른 방(광고 실습 과)과 섞이지 않음
   3 실패 — 못 여는 사진은 보내지 않음(빼기 · 다시) · 보내기 실패면 사진 · 쓴 말을 칸에 되돌려 ↑ 한 번으로 다시 · 앱 단추 · 빠른 답은 사진을 싣지 않음 · 6장째는 안 들어감
   4 광고 실습 · 강의 실습 앱 작업실에서도 같은 칸 · 같은 길(맥 요청 images · 문서엔 장수만)
   5 작은 폰 320 · 390 — 사진 5장 줄 · 넘침 없음 · 📷 · ↑ · (광고) AI 고르기 단추가 한 줄에 · 빼기 누를 곳 44 */
import http from "node:http";
import { writeFileSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "../home/fixtures.mjs";
import { SEED as PX_SEED } from "../px/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

/* ---------- 꾸민 자료 — 홈은 홈 fixtures 위에 작업실 방 둘(보통 방 k3 · 광고 실습 C1 과), 광고 · 강의는 px fixtures ---------- */
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const N = "어디에도 없는 일", AD = "광고 세트 만들기", PJ = "가 프로젝트 큰 방향";
const HOME = Object.assign({}, HOME_SEED, {
  "pw.data/main": { updatedAt: iso(), projects: [{ name: PJ, tier: "핵심", about: "꾸민 소개" }], today: { date: "", plan: [] }, tasks: [
    { key: "k1", name: AD, project: PJ, status: "할일", ad: "C1", crit: [], log: [] },
    { key: "k3", name: N, project: "", status: "할일", crit: [{ box: 1, t: "꾸민 기준 하나", done: false }], log: [], why: "꾸민 이유", next: "꾸민 다음" } ] },
  "pw.data/media": { works: {} },
  "ops.board/main": { version: 1, updatedAt: Date.now() - 30000, paused: false, acks: {}, caps: [], items: [
    { id: "r-task", title: N, project: "", kind: "task", state: "blocked", step: "꾸민 단계", reason: "꾸민 막힘 이유", href: "../pw/#t/" + encodeURIComponent(N), rev: "r1", summary: "", text: "", updatedAt: Date.now() - 60000 },
    { id: "r-ad", title: AD, project: "", kind: "task", state: "blocked", step: "꾸민 광고 단계", reason: "꾸민 광고 막힘", href: "../ad/#book/C1", rev: "r1", summary: "", text: "", updatedAt: Date.now() - 60000 } ] },
  "pw.talk/k3": { at: iso(-3600e3), title: "", turns: [{ role: "user", content: "방에서 먼저 한 꾸민 말", at: iso(-3600e3) }, { role: "assistant", content: "방에서 먼저 받은 꾸민 답", at: iso(-3590e3) }], past: [] },
  "ad.talk/C1": { at: iso(-3600e3), title: "", turns: [{ role: "user", content: "광고 실습에서 한 꾸민 말", at: iso(-3600e3) }, { role: "assistant", content: "광고 실습에서 받은 꾸민 답", at: iso(-3590e3) }], past: [] }
});
/* 그린 사진 · 고르기(파일 칸) · 붙여 넣기 — 페이지 안 도우미 */
const HELP = `
window.__png = (name, color) => new Promise(r => { const c = document.createElement("canvas"); c.width = 48; c.height = 32; const g = c.getContext("2d"); g.fillStyle = color || "#2a7"; g.fillRect(0, 0, 48, 32); g.fillStyle = "#fff"; g.fillRect(6, 6, 12, 12); c.toBlob(b => r(new File([b], name, { type: "image/png" })), "image/png"); });
window.__broken = name => new File(["이건 그림이 아님"], name || "broken.png", { type: "image/png" });
window.__pick = files => { const dt = new DataTransfer(); files.forEach(f => dt.items.add(f)); const i = document.getElementById("wt-file"); i.files = dt.files; const n = i.files.length; i.dispatchEvent(new Event("change", { bubbles: true })); return n; };
window.__paste = (files, text) => { const dt = new DataTransfer(); files.forEach(f => dt.items.add(f)); if (text) dt.setData("text/plain", text); const e = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }); document.getElementById("wt-in").dispatchEvent(e); return e.defaultPrevented; };`;

/* ---------- 서버 · Chrome ---------- */
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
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
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = location.pathname.indexOf("/home/") === 0 || location.pathname.indexOf("/pw/") === 0 ? ${JSON.stringify(HOME)} : ${JSON.stringify(PX_SEED)}; window.confirm = function () { return true; };${HELP}` });

const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w, h = w < 700 ? 844 : 900) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
async function fresh() {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
}
const homeReady = `document.querySelector('#app .anav-line') && document.body.getAttribute("data-tab")`;
async function home(hash, w = 1280) { await size(w); await fresh(); logs = []; await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await waitFor(homeReady, 12000, "홈 화면"); await sleep(300); }
const card = id => `#ops-d-${id}`;
async function openCard(id, w = 1280) { await home("#today/ops/" + id, w); await waitFor(`document.querySelector('${card(id)} [data-act="opstalk"]')`, 10000, "「💬 이 일 대화」 단추"); }
async function unfold(id) {
  await ev(`document.querySelector('${card(id)} [data-act="opstalk"]').click(), 1`);
  await waitFor(`document.querySelector('${card(id)} .ops-talk.on #wt #wt-msgs') && !/불러오는 중/.test(document.getElementById("wt-msgs").textContent)`, 8000, "카드 안 대화 칸");
}
async function snap(n) { if (!process.env.SHOTS) return; const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(process.env.SHOTS, n + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const noErrors = what => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, what + " 콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };

const reqs = `Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input)).sort((a, b) => String(a[1].data.createdAt).localeCompare(String(b[1].data.createdAt))).map(([p, r]) => r.data)`;
const docOf = p => `(JSON.parse(localStorage.getItem("__fakedb") || "{}")[${JSON.stringify(p)}] || {}).data`;
const tray = `document.querySelectorAll("#wt-att .wt-ph:not(.load):not(.bad)").length`;
const pick = (n, tag = "p") => ev(`(async () => { const L = []; for (let i = 0; i < ${n}; i++) L.push(await __png("${tag}" + i + ".png")); return __pick(L); })()`);
async function say(text) {
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.focus(); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("wt-go").click(); return 1; })()`);
}
const homeToast = `((document.getElementById("ops-talk-toast") || {}).textContent || "")`;
/* 대화 문서에 사진 자체(data: · blob:)가 남았나 — 장수(imgs)만 있어야 한다 */
const noPixels = p => `!/data:image|blob:/.test(JSON.stringify(${docOf(p)} || {}))`;

await test(0, "WT 를 쓰는 앱 조립본에 📷 칸이 다 들어감", async () => {
  for (const a of ["home", "pw", "ad", "course", "bigrock", "pose", "vocal"]) {
    const h = readFileSync(join(ROOT, a, "index.html"), "utf8");
    ok(h.includes('id="wt-photo"') && h.includes('id="wt-file" accept="image/*" multiple') && h.includes("#wt .wt-photo{"), a + ": 📷 칸 · 스타일이 조립본에 없음");
  }
  ok(/bad_image/.test(readFileSync(join(ROOT, "shim.js"), "utf8")), "받침이 못 연 사진을 몰래 빼고 보냄");
});

await test(1, "홈 업무 카드 — 📷 · 고르기 · 붙여 넣기 · 빼기 · 안 보냄 · 보내면 맥 요청에 사진 · 문서엔 장수만", async () => {
  await openCard("r-task"); await unfold("r-task");
  const m = await ev(`(() => { const r = e => e && e.getBoundingClientRect(), f = document.getElementById("wt-form"), b = r(document.getElementById("wt-photo")), t = r(document.getElementById("wt-in")), g = r(document.getElementById("wt-go")), mic = document.querySelector("#wt .wt-mic");
    return { first: f.firstElementChild.id, bw: b.width, bh: b.height, label: document.getElementById("wt-photo").textContent, accept: document.getElementById("wt-file").accept, multi: document.getElementById("wt-file").multiple, cap: document.getElementById("wt-file").hasAttribute("capture"),
      tl: t.left, tb: t.bottom, bt: b.top, br: b.right, gh: g.height, mic: mic ? { vis: !!mic.getClientRects().length, l: r(mic).left, t: r(mic).top, tr: t.right, br: b.right } : null }; })()`);
  const wrap = m.tb <= m.bt + 1;   /* 홈 카드는 좁은 칸 — 글 칸 윗줄 · 단추 아랫줄 */
  ok(m.first === "wt-photo" && m.bw >= 44 && m.bh >= 44 && (wrap || m.br <= m.tl), "📷 단추 자리 · 크기: " + JSON.stringify(m));
  ok(/사진/.test(m.label), "「📷 사진」 글이 없음: " + m.label);
  if (m.mic) m.mic.ok = m.mic.vis && (wrap ? m.mic.l >= m.mic.br - 1 : m.mic.l >= m.mic.tr - 1);
  ok(m.accept === "image/*" && m.multi && !m.cap, "사진 보관함 · 촬영 둘 다 열리게(accept image/* · multiple · capture 없음): " + JSON.stringify(m));
  ok(!m.mic || m.mic.ok, "🎙 받아쓰기가 가려짐: " + JSON.stringify(m.mic));
  /* 고르기 2장 → 미리보기 · 1장 빼기 · 고르기만으론 안 보냄 */
  ok(await pick(2) === 2, "파일 칸에 넣지 못함");
  await waitFor(`${tray} === 2`, 5000, "미리보기 2장");
  ok(await ev(`/사진 2장/.test(document.getElementById("wt-att").textContent)`), "장수 안내 없음");
  await ev(`document.querySelector("#wt-att [data-wt-unpic]").click(), 1`);
  await waitFor(`${tray} === 1`, 3000, "빼기");
  /* 붙여 넣기 — 사진만이면 사진이 들어가고, 글과 같이면 글 붙여 넣기를 막지 않는다 */
  ok(await ev(`(async () => __paste([await __png("clip.png", "#a33")]))()`) === true, "사진만 붙여 넣었는데 글 칸 붙여 넣기를 안 막음");
  await waitFor(`${tray} === 2`, 3000, "붙여 넣은 사진");
  ok(await ev(`(async () => __paste([await __png("clip2.png", "#33a")], "같이 붙인 글"))()`) === false, "글과 같이 붙여 넣었는데 글을 막음");
  await waitFor(`${tray} === 3`, 3000, "글과 같이 붙인 사진");
  await sleep(500);
  ok((await ev(reqs)).length === 0, "고르기 · 붙여 넣기만 했는데 보냄");
  await snap("photo-home-tray-1280");
  /* 보내기 — 사진 3장이 맥 요청(images)에 JPEG 로 · 대화 문서엔 imgs:3 만 · 칸은 비움 · 보낸 말에 미리보기 */
  await say("이 화면 사진 보고 답해 줘");
  await waitFor(`${reqs}.length === 1`, 8000, "요청 하나");
  const q = (await ev(reqs))[0];
  ok(Array.isArray(q.images) && q.images.length === 3 && q.images.every(u => /^data:image\/jpeg;base64,/.test(u)), "맥 요청에 사진 3장(JPEG)이 없음: " + JSON.stringify((q.images || []).map(u => String(u).slice(0, 30))));
  ok(/이 화면 사진 보고 답해 줘/.test(JSON.stringify(q.input.slice(-1))), "보낸 말이 요청에 없음");
  await waitFor(`(() => { const d = ${docOf("pw.talk/k3")}; return d && d.turns.some(x => x.role === "user" && x.imgs === 3 && /이 화면 사진/.test(x.content)); })()`, 8000, "대화 문서에 장수");
  ok(await ev(noPixels("pw.talk/k3")), "대화 문서에 사진 자체가 저장됨");
  ok(await ev(`JSON.stringify(${docOf("pw.talk/k3")}.turns).indexOf("방에서 먼저 한 꾸민 말") >= 0`), "앞말을 덮음");
  ok(await ev(`${tray} === 0 && document.getElementById("wt-att").hidden`), "보낸 뒤에도 사진이 칸에 남음");
  await waitFor(`document.querySelectorAll("#wt .tm.me .wt-shots img").length === 3 && /📷 사진 3장/.test(document.querySelector("#wt .tm.me:last-of-type .wt-shotn, #wt .wt-shotn").textContent)`, 5000, "보낸 말에 사진 미리보기");
  await waitFor(`!WT.busy() && /쉬운 말 답/.test(document.getElementById("wt-msgs").textContent)`, 8000, "가짜 답");
  /* 다음 말엔 사진을 다시 싣지 않고, 앞 사진은 「(사진 3장을 같이 보냄)」 글로만 잇는다 */
  await say("이어서 물어볼게");
  await waitFor(`${reqs}.length === 2`, 8000, "두 번째 요청");
  const q2 = (await ev(reqs))[1];
  ok(!(q2.images || []).length, "다음 말에 앞 사진이 또 실림 " + (q2.images || []).length);
  ok(/\(사진 3장을 같이 보냄\)/.test(JSON.stringify(q2.input)), "앞 사진을 대화에 잇지 않음");
  noErrors("홈 카드 사진");
});

await test(2, "사진만 보내기 · 접었다 펴도 · 다시 그려도 그대로 · 다른 방과 섞이지 않음", async () => {
  await openCard("r-task"); await unfold("r-task");
  await pick(1, "keep"); await waitFor(`${tray} === 1`, 4000, "고른 사진");
  await ev(`window.dispatchEvent(new HashChangeEvent("hashchange")), 1`); await sleep(400);   /* 홈이 화면을 다시 그림 */
  ok(await ev(`${tray} === 1`), "다시 그리니 고른 사진이 사라짐");
  await ev(`document.querySelector('${card("r-task")} [data-act="opstalk"]').click(), 1`);
  await waitFor(`!document.querySelector('.ops-talk.on')`, 4000, "접기");
  await unfold("r-task");
  ok(await ev(`${tray} === 1`), "접었다 펴니 고른 사진이 사라짐");
  /* 다른 방(광고 실습 C1 과) — 이 방 사진이 보이지 않고, 거기서 고른 사진도 이 방으로 오지 않는다 */
  await ev(`location.hash = "#today/ops/r-ad", 1`);
  await waitFor(`document.querySelector('${card("r-ad")} [data-act="opstalk"]')`, 6000, "광고 카드");
  await unfold("r-ad");
  ok(await ev(`WT.cur() === "ad.talk/C1" && ${tray} === 0`), "다른 방에 앞 방 사진이 보임");
  await pick(2, "adroom"); await waitFor(`${tray} === 2`, 4000, "광고 방 사진");
  await ev(`location.hash = "#today/ops/r-task", 1`);
  await waitFor(`document.querySelector('${card("r-task")} [data-act="opstalk"]')`, 6000, "보통 카드");
  if (!(await ev(`!!document.querySelector('${card("r-task")} .ops-talk.on')`))) await unfold("r-task");
  await waitFor(`WT.cur() === "pw.talk/k3"`, 6000, "보통 방");
  ok(await ev(`${tray} === 1`), "방을 오가니 사진이 섞이거나 사라짐: " + (await ev(tray)));
  ok((await ev(reqs)).length === 0, "오가기만 했는데 보냄");
  /* 사진만 — 글 없이 ↑ */
  await say("");
  await waitFor(`${reqs}.length === 1`, 8000, "사진만 보낸 요청");
  const q = (await ev(reqs))[0];
  ok((q.images || []).length === 1, "사진만 보냈는데 사진이 없음");
  ok(/이 사진 봐 주세요/.test(JSON.stringify(q.input.slice(-1))), "사진만 보낼 때 말: " + JSON.stringify(q.input.slice(-1)).slice(0, 200));
  await waitFor(`(() => { const d = ${docOf("pw.talk/k3")}; return d && d.turns.some(x => x.imgs === 1); })()`, 8000, "문서에 장수");
  ok(await ev(noPixels("pw.talk/k3")) && !(await ev(`${docOf("ad.talk/C1")} && JSON.stringify(${docOf("ad.talk/C1")}.turns).indexOf("이 사진 봐 주세요") >= 0`)), "다른 방 문서에 섞임 · 사진 자체가 저장됨");
  noErrors("사진만 · 보존 · 방 분리");
});

await test(3, "실패 — 못 여는 사진 · 보내기 실패 되돌림 · 다시 보내기 · 앱 단추는 사진 안 실음 · 6장째", async () => {
  await openCard("r-task"); await unfold("r-task");
  /* 못 여는 사진 — 「열 수 없는 사진」 · 보내지 않음 · 다시 · 빼기 */
  await ev(`__pick([__broken()]), 1`);
  await waitFor(`document.querySelector("#wt-att .wt-ph.bad [data-wt-repic]")`, 4000, "열 수 없는 사진 표시");
  await say("못 여는 사진과 같이");
  await sleep(500);
  ok((await ev(reqs)).length === 0, "못 여는 사진이 있는데 보냄");
  ok(await ev(`/열 수 없는 사진이 있어요/.test(${homeToast})`), "못 여는 사진 알림 없음: " + (await ev(homeToast)));
  ok(await ev(`document.getElementById("wt-in").value === "못 여는 사진과 같이"`), "쓴 말이 사라짐");
  await ev(`document.querySelector("#wt-att [data-wt-repic]").click(), 1`); await sleep(300);
  ok(await ev(`!!document.querySelector("#wt-att .wt-ph.bad")`), "다시 눌러도 못 여는 사진이 멀쩡하다고 나옴");
  await ev(`document.querySelector("#wt-att .wt-ph.bad [data-wt-unpic]").click(), 1`);
  await waitFor(`document.getElementById("wt-att").hidden`, 3000, "못 여는 사진 빼기");
  /* 보내기 실패(서버에 못 넣음) — 사진 · 쓴 말을 칸에 되돌림 → ↑ 한 번으로 다시 */
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.value = ""; ta.dispatchEvent(new Event("input", { bubbles: true })); localStorage.setItem("__fail", JSON.stringify({ upsert: "ai/" })); return 1; })()`);
  await pick(2, "fail"); await waitFor(`${tray} === 2`, 4000, "고른 사진");
  await say("실패 시험 말");
  await waitFor(`!WT.busy() && ${tray} === 2`, 8000, "실패 뒤 사진이 칸에 돌아옴");
  ok(await ev(`document.getElementById("wt-in").value === "실패 시험 말"`), "실패 뒤 쓴 말이 칸에 안 돌아옴: " + (await ev(`document.getElementById("wt-in").value`)));
  ok(await ev(`/사진 2장과 쓴 말을 칸에 다시 넣었어요/.test(${homeToast})`), "되돌림 알림: " + (await ev(homeToast)));
  ok(await ev(`/보내지 못했어요/.test(document.getElementById("wt-msgs").textContent)`), "실패가 대화에 안 보임");
  ok(await ev(noPixels("pw.talk/k3")), "실패한 사진이 대화 문서에 저장됨");
  await ev(`localStorage.removeItem("__fail"), 1`);
  await ev(`document.getElementById("wt-go").click(), 1`);
  await waitFor(`${reqs}.some(r => (r.images || []).length === 2 && /실패 시험 말/.test(JSON.stringify(r.input.slice(-1))))`, 8000, "다시 보낸 요청에 사진 2장");
  await waitFor(`!WT.busy() && ${tray} === 0`, 8000, "다시 보낸 뒤 칸 비움");
  /* 앱 단추 · 빠른 답(WT.fill send)은 고른 사진을 싣지 않는다 — 사진은 칸에 그대로 */
  await pick(1, "stay"); await waitFor(`${tray} === 1`, 4000, "고른 사진");
  const n0 = (await ev(reqs)).length;
  await ev(`WT.fill(WT.cur(), "앱 단추가 보낸 말", { send: true }), 1`);
  await waitFor(`${reqs}.length === ${n0 + 1}`, 8000, "앱 단추 요청");
  ok(!((await ev(reqs))[n0].images || []).length, "앱 단추가 고른 사진을 몰래 실음");
  ok(await ev(`${tray} === 1`), "앱 단추로 보낸 뒤 고른 사진이 사라짐");
  await waitFor(`!WT.busy()`, 8000, "답 끝");
  /* 한 번에 5장 — 6장째는 넣지 않고 알림 · 📷 단추 잠김 */
  await pick(5, "many"); await sleep(400);
  ok(await ev(`${tray} === 5 && document.getElementById("wt-photo").disabled`), "5장 넘게 들어감 · 단추 안 잠김: " + (await ev(tray)));
  ok(await ev(`/5장까지/.test(${homeToast})`), "넘친 사진 알림 없음");
  noErrors("실패 · 다시");
});

await test(4, "광고 실습 · 강의 실습 작업실에서도 같은 칸 · 같은 길", async () => {
  for (const [path, doc, label] of [["/ad/index.html#book/1-1", "ad.talk/1-1", "광고 실습"], ["/course/index.html#book/0", "cr.talk/cA-b0", "강의 실습"]]) {
    await size(1280); await fresh(); logs = [];
    if (path.startsWith("/course")) { await P.send("Page.navigate", { url: BASE + "/course/index.html" }); await sleep(300); await ev(`localStorage.setItem("cr.cid", "cA"), 1`); }
    await P.send("Page.navigate", { url: BASE + path });
    await waitFor(`document.querySelector("#wt #wt-photo") && WT.cur() && !/불러오는 중/.test(document.getElementById("wt-msgs").textContent)`, 12000, label + " 작업실 칸");
    ok(await ev(`WT.cur() === ${JSON.stringify(doc.split("/")[1])} || WT.cur() === ${JSON.stringify(doc)}`), label + " 대화가 다름: " + (await ev(`WT.cur()`)));
    await pick(1, "app"); await waitFor(`${tray} === 1`, 4000, label + " 고른 사진");
    await say(label + " 사진 질문");
    await waitFor(`${reqs}.some(r => (r.images || []).length === 1)`, 8000, label + " 요청에 사진");
    await waitFor(`(() => { const d = ${docOf(doc)}; return d && d.turns.some(x => x.imgs === 1); })()`, 8000, label + " 문서에 장수");
    ok(await ev(noPixels(doc)), label + " 대화 문서에 사진 자체가 저장됨");
    noErrors(label);
  }
});

await test(5, "작은 폰 320 · 390 — 사진 5장 줄 · 넘침 없음 · 한 줄 · 누를 곳 44", async () => {
  const look = `(() => { const r = e => e.getBoundingClientRect(), f = r(document.getElementById("wt-form")), t = r(document.getElementById("wt-in")), p = r(document.getElementById("wt-photo")), g = r(document.getElementById("wt-go")), w = r(document.getElementById("wt"));
    const xs = [...document.querySelectorAll("#wt-att [data-wt-unpic]")].map(b => { const q = r(b); return [q.width, q.height]; }), eng = document.querySelector("#wt-form [data-engine-open], #wt-form .be-open"), mic = document.querySelector("#wt .wt-mic");
    const row = [p, t, g].concat(eng ? [r(eng)] : []).concat(mic && mic.getClientRects().length ? [r(mic)] : []);
    const btns = row.slice(2).concat([g]);   /* 좁은 칸은 글 칸이 윗줄 전체 · 단추는 아랫줄 한 줄 */
    const wrap = t.bottom <= p.top + 1;
    return { over: document.documentElement.scrollWidth - innerWidth, ta: t.width, fw: f.width, pw: p.width, ph: p.height, gh: g.height, gr: g.right, wl: w.left, wr: w.right, vw: innerWidth, wrap,
      oneRow: wrap ? [p].concat(btns).every(q => Math.abs(q.top - p.top) < 2 && q.right <= f.right + 1) : row.every(q => q.top >= f.top - 1 && q.bottom <= f.bottom + 1), xs, label: getComputedStyle(document.querySelector("#wt-photo .wt-pl")).display }; })()`;
  for (const w of [320, 390]) {
    await openCard("r-task", w); await unfold("r-task");
    await ev(`document.querySelector(".ops-talk.on").scrollIntoView({ block: "start" }), 1`);
    await pick(5, "ph" + w); await waitFor(`${tray} === 5`, 5000, w + " 사진 5장");
    await ev(`document.getElementById("wt-form").scrollIntoView({ block: "end" }), 1`); await sleep(300);
    const m = await ev(look);
    ok(m.over <= 1 && m.wl >= 0 && m.wr <= m.vw + 1, w + ": 가로 넘침 " + JSON.stringify(m));
    ok(m.pw >= 44 && m.ph >= 44 && m.gh >= 44 && m.gr <= m.vw + 1, w + ": 📷 · ↑ 크기 " + JSON.stringify(m));
    ok(m.wrap ? m.ta >= m.fw - 12 : m.ta >= 120, w + ": 글 칸이 너무 좁음 " + JSON.stringify(m));
    ok(m.oneRow, w + ": 입력줄 단추가 한 줄에 안 들어감 " + JSON.stringify(m));
    ok(m.wrap ? m.label !== "none" : m.label === "none", w + ": 「사진」 글 — 아랫줄에 자리가 있으면 보이고, 한 줄이면 📷 만 " + m.label);
    ok(m.xs.length === 5 && m.xs.every(([a, b]) => a >= 44 && b >= 44), w + ": 빼기 누를 곳 " + JSON.stringify(m.xs));
    await snap("photo-home-" + w);
  }
  /* 광고 실습 — 입력줄에 AI 고르기 단추까지 있는 앱 (320) */
  await size(320); await fresh(); logs = [];
  await P.send("Page.navigate", { url: BASE + "/ad/index.html#book/1-1" });
  await waitFor(`document.querySelector("#wt #wt-photo") && WT.cur()`, 12000, "광고 작업실");
  await pick(3, "ad320"); await waitFor(`${tray} === 3`, 5000, "광고 사진");
  await ev(`document.getElementById("wt-form").scrollIntoView({ block: "end" }), 1`); await sleep(300);
  const a = await ev(look);
  ok(a.over <= 1 && a.oneRow && (a.wrap ? a.ta >= a.fw - 12 : a.ta >= 120) && a.pw >= 44 && a.gh >= 44, "광고 320: " + JSON.stringify(a));
  await snap("photo-ad-320");
  noErrors("작은 폰");
});

const bad = results.filter(r => r[1] !== "통과");
console.log(bad.length ? `\n실패 ${bad.length} / ${results.length}` : `\n모두 통과 ${results.length}/${results.length}`);
chrome.close(); server.close();
process.exit(bad.length ? 1 : 0);
