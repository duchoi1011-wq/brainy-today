#!/usr/bin/env node
/* 📘 고른 글로 교과서 한 장 — 모든 앱 공통(src/tb-pick.js · TBP) 시험 (2026-12-27 동욱 「교과서를 만들고 … 수정해야 될 부분들을 … 쉬운 말로 그림, 그래프로 … 내 모든 앱들에서」)
   조립한 앱을 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만. 맥(textbook_gen pk 갈래)은 tb.req → tb.page 를 손으로 흉내.
   돌리기: python3 build.py && node tests/tbp/run.mjs   (한 가지만: node tests/tbp/run.mjs 3)
   1 모든 앱 — 강의 · 광고 · 작업실 밖 앱은 「📘 교과서로」가 붙고 예외 없이 켜짐 · 세 앱은 안 붙음(자기 교과서 그대로)
   2 고르기 → 이 앱 재료 바구니 · 「📘 재료 1」 · 고른 글 원문 그대로(원래 화면 글 안 바뀜)
   3 교과서 창(?tbp=list) → 제목 · 바라는 것(칩) → 만들기 = tb.req/pk-<앱>-… {app pk · host · 고른 글만 · say} · 보낸 뒤 바구니 비움
   4 맥이 올린 한 장 → 알림 · 「📘 새 교과서」 → ?tbp=<id> 읽기(TB.view · 고른 글 원문) · 새로고침해도 다시 열림 · 닫기 = 앱 주소 그대로
   5 ✏ 챗으로 고치기 → tb.edit/<id> {app pk · host · say} — 맥이 고친 새 판이 오면 자동으로 바뀜
   6 다른 앱 · 강의 참고서 교과서는 안 보임(서버 only + 앱 거름)
   7 읽기 안에서 📈 그래프로 — 숫자 없는 글은 거절 · 원문에 없는 숫자는 넣지 않음 · 원문 숫자는 그림(svg)+표+근거 · 저장 후 다시 열림
   8 못 보내면 재료 그대로 · 「다시 보내기」로 같은 id 하나만
   9 390 · 320 · 1280 — 「📘」 단추 · 창 가로 넘침 없음 · 누를 곳 44px · 이동 단추와 안 겹침 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const APP = "shortcuts";
const ALL = ["home", "shortcuts", "vocab", "palace", "ads", "hub", "l3", "cw", "pose", "vocal", "bigrock", "notes"], SKIP = ["course", "ad", "pw"];

/* ---------- 꾸민 자료 ---------- */
const FX = "꾸민 설명 — 방문 120명 중 6명이 샀고, 다음 달엔 150명 중 9명이 샀어요.";
const FX2 = "숫자 없는 꾸민 문장이에요 — 흐름만 설명해요.";
const PAGE_MD = `# 꾸민 전환 한 장

> [!핵심] 꾸민 핵심 한 문장이에요.

꾸민 첫 문단이에요.

### 핵심
꾸민 핵심 설명이에요.

### 왜 중요한가
꾸민 이유예요.

### 실제 예
꾸민 예 — 방문 120명 중 6명, 다음 달 150명 중 9명.

### 다음에 해 볼 일
1. 꾸민 첫 단계

## 확인 문제

### 문제 1
꾸민 문제예요?

> [!정답] 꾸민 정답
> 꾸민 해설이에요.
`;
const SEED = (extra = {}) => Object.assign({
  "tb.page/course-x-p1": { app: "course", key: "course-x-p1", unit: "강의 참고서 — 섞이면 안 됨", md: "# 강의\n\n## 파트 요약 해설\n강의 글.", at: iso(-864e5) },
  "tb.page/pk-notes-zzzz9": { app: "pk", host: "notes", key: "pk-notes-zzzz9", unit: "다른 앱 교과서 — 섞이면 안 됨", md: PAGE_MD, at: iso(-864e5) },
  "tb.req/pk-notes-zzzz9": { app: "pk", host: "notes", key: "pk-notes-zzzz9", unit: "다른 앱 교과서 — 섞이면 안 됨", status: "끝", at: iso(-864e5), src: [{ from: "x", text: "다른 앱 글" }] },
}, extra);

/* ---------- 서버 · Chrome ---------- */
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/^\/brainy-today\//, "/"); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/brainy-today`;
const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE.replace(/\/brainy-today$/, ""))) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };
  window.__AI_REPLY = function (req) { var r = localStorage.getItem("__ai_reply"); return r || JSON.stringify({ text: "쉬운 말 답" }); };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what + " / " + logs.slice(0, 3).join(" / ").slice(0, 600));
}
async function size(w, h = w < 700 ? 844 : 900) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
/* 앱 열기 — 저장소 · 서버를 비우고(keep 이면 그대로) 꾸민 읽는 칸(data-learnpick)을 하나 붙인다(앱마다 읽는 칸이 달라 공통 부품만 본다) */
async function open(app = APP, { w = 1280, seed = SEED(), keep = false, q = "", fx = true } = {}) {
  await size(w);
  if (!keep) {
    await P.send("Page.navigate", { url: `${BASE}/${app}/version.txt` }); await sleep(120);
    await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))}); localStorage.setItem("__ai_delay", "200"); true`);
  }
  logs = [];
  await P.send("Page.navigate", { url: `${BASE}/${app}/index.html${q}` });
  await waitFor(`document.readyState === "complete" && window.LN && window.PX`, 12000, app + " 열림");
  await sleep(500);
  if (fx) await ev(`(() => { if (document.getElementById("fx")) return 1; const d = document.createElement("section"); d.id = "fx"; d.setAttribute("data-learnpick", ""); d.style.cssText = "padding:16px;max-width:600px";
    d.innerHTML = "<h3>꾸민 읽는 칸</h3><p id='fx1'>${FX}</p><p id='fx2'>${FX2}</p>"; document.body.prepend(d); return 1; })()`);
}
const db = path => ev(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")[${JSON.stringify(path)}] || {}).data || null`);
const dbKeys = pre => ev(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(k => k.indexOf(${JSON.stringify(pre)}) === 0)`);
const remoteSet = (path, data) => ev(`window.__fakeRemoteSet(${JSON.stringify(path)}, ${JSON.stringify(data)}), 1`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const myErrors = () => logs.filter(l => /tb-pick|TBP|textbook|TB\.|tbp|explain-rich|ER\./.test(l));
async function pick(sel, needle, ext = "tbp") {
  const r = await ev(`(() => {
    const roots = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => e.getClientRects().length);
    for (const root of roots) {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { if (n.parentElement.closest(".px-new")) continue; const i = n.data.indexOf(${JSON.stringify(needle)}); if (i >= 0) {
        n.parentElement.scrollIntoView({ block: "center" });
        const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + ${needle.length});
        const s = getSelection(); s.removeAllRanges(); s.addRange(rg); return "ok"; } }
    }
    return "없음 " + roots.length;
  })()`);
  ok(r === "ok", `고를 글을 못 찾음 (${sel} · ${needle}) — ${r}`);
  await waitFor(`(() => { const b = document.querySelector(".ln-pickbar"); return b && !b.hidden && b.querySelector('[data-lnext="${ext}"]'); })()`, 3000, "고른 글 줄 · " + ext);
}
const clickExt = async (ext = "tbp") => { await ev(`document.querySelector('.ln-pickbar [data-lnext="${ext}"]').click(), 1`); await sleep(300); };
const basket = (app = APP) => ev(`JSON.parse(localStorage.getItem("tbp.bk.${app}") || "[]")`);
const pill = () => ev(`(() => { const p = document.querySelector(".tbp-pill"); if (!p) return null; const r = p.getBoundingClientRect(); return { shown: !p.hidden && r.width > 0, t: p.textContent, r: { l: r.left, t: r.top, b: r.bottom, rt: r.right, h: r.height } }; })()`);
const ov = () => ev(`(() => { const o = document.querySelector(".tbp-ov"); return o && !o.hidden ? { text: o.innerText, url: location.search + location.hash } : null; })()`);
const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const setField = (k, v) => ev(`(() => { const f = document.querySelector('.tbp-ov [data-tbpf="${k}"]'); f.focus(); f.value = ${JSON.stringify(v)}; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return 1; })()`);

/* 맥 흉내 — 받은 요청을 「만드는 중」 → 한 장 · 「끝」 */
async function macBuild(id, md = PAGE_MD) {
  const r = await db("tb.req/" + id); ok(r, "요청이 없음 " + id);
  await remoteSet("tb.req/" + id, Object.assign({}, r, { status: "만드는 중", step: "고른 글 읽는 중", started: iso() }));
  await sleep(300);
  await remoteSet("tb.page/" + id, { app: "pk", host: r.host, key: id, unit: r.unit, md, at: iso(), path: `4_Outputs/고른 글 교과서/맥 단축키/${r.unit}.md`, chars: md.length });
  await remoteSet("tb.req/" + id, Object.assign({}, r, { status: "끝", end: iso() }));
  await sleep(400);
}
async function makeOne() {
  await open();
  await pick("#fx", FX); await clickExt();
  await click(".tbp-pill"); await waitFor(`document.querySelector('.tbp-ov:not([hidden]) [data-tbp="go"]')`, 3000, "교과서 창");
  await setField("title", "꾸민 전환 한 장");
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`!localStorage.getItem("tbp.pend.${APP}")`, 4000, "보냄");
  const ids = (await dbKeys("tb.req/pk-" + APP + "-")).map(k => k.slice(7));
  ok(ids.length === 1, "요청 수 " + ids.length);
  return ids[0];
}

/* ---------- 시험 ---------- */
await test(1, "모든 앱에 「📘 교과서로」 · 강의 · 광고 · 작업실은 안 붙음 · 켤 때 예외 없음", async () => {
  const bad = [];
  for (const a of ALL) {
    await open(a, { fx: true });
    const s = await ev(`({ tbp: !!(window.TBP && TBP.open), only: JSON.stringify((window.BRAINY_APP || {}).only || {}), key: (window.BRAINY_APP || {}).key })`);
    if (!s.tbp) bad.push(a + " TBP 없음");
    if (s.only.indexOf(`"tb.page":{"app":"pk","host":"${s.key}"}`) < 0) bad.push(a + " tb.page only 없음 " + s.only.slice(0, 200));
    await pick("#fx", FX2).catch(e => bad.push(a + " 고르기: " + e.message));
    if (myErrors().length) bad.push(a + " 예외: " + myErrors().slice(0, 2).join(" / ").slice(0, 300));
  }
  for (const a of SKIP) {
    await open(a, { fx: true, q: a === "pw" ? "?solo=1" : "" });   // 작업실은 혼자 열면 홈 「🛠 작업실」로 넘어간다
    const s = await ev(`({ tbp: !!(window.TBP && TBP.open), tb: !!window.TB })`);
    if (s.tbp) bad.push(a + " 자기 교과서 앱에 TBP 가 붙음");
    if (!s.tb) bad.push(a + " 자기 교과서(TB)가 없어짐");
    await pick("#fx", FX2, "px-easy").catch(e => bad.push(a + " 고르기: " + e.message));
    if (await ev(`!!document.querySelector('.ln-pickbar [data-lnext="tbp"]')`)) bad.push(a + " 고른 글 줄에 📘 교과서로가 뜸");
  }
  ok(!bad.length, bad.join("\n    "));
});

await test(2, "고르기 → 이 앱 재료 · 「📘 재료 1」 · 원래 글 그대로", async () => {
  await open();
  ok(!(await pill()).shown, "재료 · 교과서가 없는데 단추가 보임");
  const before = await ev(`document.getElementById("fx").innerHTML`);
  await pick("#fx", FX); await clickExt();
  const L = await basket();
  ok(L.length === 1 && L[0].text === FX && L[0].from, "재료 " + JSON.stringify(L));
  ok((await ev(`document.getElementById("fx").innerHTML`)) === before, "원래 글이 바뀜");
  await sleep(300);
  const p = await pill(); ok(p.shown && /재료 1/.test(p.t), "단추 " + JSON.stringify(p));
  await pick("#fx", FX); await clickExt();
  ok((await basket()).length === 1, "같은 글이 두 번 담김");
  ok(!(await ev(`localStorage.getItem("tbp.bk.notes")`)), "다른 앱 바구니에 들어감");
});

await test(3, "만들기 → tb.req 고른 글만 · app pk · host · 바라는 것 · 보낸 뒤 비움", async () => {
  await open();
  await pick("#fx", FX); await clickExt();
  await click(".tbp-pill");
  await waitFor(`document.querySelector('.tbp-ov:not([hidden])')`, 3000, "창");
  ok(/[?&]tbp=list/.test(await ev("location.search")), "주소에 ?tbp=list 없음");
  const o = await ov(); ok(/새 교과서 한 장/.test(o.text) && /재료 1개/.test(o.text), "창 글 " + o.text.slice(0, 300));
  await setField("title", "꾸민 전환 한 장");
  await click('.tbp-ov [data-tbp="chip"][data-c="쉬운 말로"]');
  await click('.tbp-ov [data-tbp="chip"][data-c="재료의 숫자는 그래프로"]');
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`!localStorage.getItem("tbp.pend.${APP}")`, 4000, "보냄");
  const keys = await dbKeys("tb.req/pk-" + APP + "-"); ok(keys.length === 1, "요청 " + keys);
  const r = await db(keys[0]);
  ok(r.app === "pk" && r.host === APP && r.status === "대기" && r.unit === "꾸민 전환 한 장" && r.key === keys[0].slice(7), "요청 머리 " + JSON.stringify(r).slice(0, 300));
  ok(r.src.length === 1 && r.src[0].text === FX, "고른 글만이 아님 " + JSON.stringify(r.src));
  ok(/쉬운 말로/.test(r.say) && /그래프/.test(r.say), "바라는 것 " + r.say);
  ok(!(await basket()).length, "보낸 재료가 남음");
  await waitFor(`/맥 기다리는 중|만드는 중/.test(document.querySelector(".tbp-ov").innerText)`, 3000, "목록에 기다리는 중");
});

await test(4, "맥이 올린 한 장 → 알림 · 새 교과서 · ?tbp=<id> 읽기 · 새로고침 · 닫기", async () => {
  const id = await makeOne();
  await click('.tbp-ov [data-tbp="close"]'); await sleep(300);
  ok(!(await ov()), "닫기 뒤에도 창");
  ok(!/tbp=/.test(await ev("location.search")), "닫은 뒤 주소에 tbp 남음");
  await macBuild(id);
  await waitFor(`/새 교과서 1/.test((document.querySelector(".tbp-pill") || {}).textContent || "")`, 4000, "새 교과서 단추");
  await click(".tbp-pill");
  await waitFor(`document.querySelector('.tbp-ov [data-pxscope="tb:${id}"] .tb-doc')`, 4000, "읽기 화면");
  ok((await ev("location.search")).includes("tbp=" + id), "주소에 id 없음");
  const t = (await ov()).text;
  ok(/교과서 한 장/.test(t) && /핵심/.test(t) && /확인 문제/.test(t) && /고른 글 원문 1개/.test(t), "읽기 글 " + t.slice(0, 400));
  ok(!/참고서/.test(await ev(`document.querySelector(".tbp-ov .tb-eye").textContent`)), "pk 한 장인데 참고서라 씀");
  // 새로고침해도 다시 열림
  await open(APP, { keep: true, q: "?tbp=" + id, fx: false });
  await waitFor(`document.querySelector('.tbp-ov [data-pxscope="tb:${id}"] .tb-doc')`, 6000, "새로고침 뒤 읽기");
  await click('.tbp-ov [data-tbp="list"]');
  await waitFor(`/tbp=list/.test(location.search)`, 3000, "목록으로");
  ok(/꾸민 전환 한 장/.test((await ov()).text), "목록에 교과서 없음");
  await click('.tbp-ov [data-tbp="close"]'); await sleep(300);
  ok(!(await ov()) && !/tbp=/.test(await ev("location.search")), "닫기 실패");
  ok(!myErrors().length, "예외 " + myErrors().join(" / "));
});

await test(5, "✏ 챗으로 고치기 → tb.edit {app pk · host · say} → 맥 새 판이 자동으로", async () => {
  const id = await makeOne(); await macBuild(id);
  await open(APP, { keep: true, q: "?tbp=" + id, fx: false });
  await waitFor(`document.querySelector('.tbp-ov [data-tbchat="${id}"]')`, 6000, "챗 칸");
  await ev(`(() => { const d = document.querySelector('.tbp-ov [data-tbchat="${id}"]'); d.open = true; const ta = d.querySelector("[data-tbsay]"); ta.focus(); ta.value = "실제 예 숫자를 그래프로"; ta.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await click(`.tbp-ov [data-tbchatgo="${id}"]`);
  await waitFor(`JSON.parse(localStorage.getItem("__fakedb") || "{}")["tb.edit/${id}"]`, 4000, "tb.edit");
  const e = await db("tb.edit/" + id);
  ok(e.app === "pk" && e.host === APP && e.say === "실제 예 숫자를 그래프로" && e.status === "대기", "고침 요청 " + JSON.stringify(e).slice(0, 300));
  await waitFor(`/맥이 받기를 기다려요|고치는 중/.test(document.querySelector(".tbp-ov").innerText)`, 3000, "기다리는 중 표시");
  // 맥이 고친 새 판 — 자동으로 바뀜
  const page = await db("tb.page/" + id);
  await remoteSet("tb.page/" + id, Object.assign({}, page, { md: PAGE_MD.replace("꾸민 핵심 설명이에요.", "고친 판 — 더 쉬운 말 설명이에요."), at: iso() }));
  await remoteSet("tb.edit/" + id, Object.assign({}, e, { status: "끝", turns: e.turns.concat([{ who: "brainy", t: "실제 예를 고쳤어요", at: iso() }]) }));
  await waitFor(`/고친 판 — 더 쉬운 말/.test(document.querySelector(".tbp-ov").innerText)`, 5000, "새 판 자동 반영");
});

await test(6, "다른 앱 · 강의 참고서 교과서는 안 보임", async () => {
  await open(APP, { q: "?tbp=list" });
  await waitFor(`document.querySelector('.tbp-ov:not([hidden])')`, 4000, "목록");
  await sleep(600);
  const t = (await ov()).text;
  ok(!/섞이면 안 됨/.test(t), "다른 앱 교과서가 보임 " + t.slice(0, 300));
  const L = await ev("TBP.list().map(x => x.id)"); ok(!L.length, "목록 " + L);
  // 남의 id 를 주소로 열어도 본문을 그리지 않음
  await open(APP, { q: "?tbp=pk-notes-zzzz9" });
  await sleep(800);
  const o = await ov(); ok(!o || !/섞이면 안 됨/.test(o.text), "다른 앱 교과서를 주소로 열림");
});

await test(7, "읽기 안 📈 그래프로 — 숫자 없으면 거절 · 지어낸 숫자 거절 · 원문 숫자만 그림 · 저장 후 다시 열림", async () => {
  const id = await makeOne(); await macBuild(id);
  await open(APP, { keep: true, q: "?tbp=" + id, fx: false });
  await waitFor(`document.querySelector('.tbp-ov .tb-doc')`, 6000, "읽기");
  await ev(`document.querySelectorAll('.tbp-ov .tb-doc details').forEach(d => d.open = true), 1`); await sleep(300);
  // ① 숫자 없는 글
  await pick(".tbp-ov .tb-doc", "꾸민 이유예요", "px-chart"); await clickExt("px-chart");
  await sleep(300);
  ok(!(await ev(`!!document.querySelector("dialog.px-dlg[open]")`)), "숫자 없는 글인데 만들기 창이 열림");
  ok(/숫자가 2개 이상/.test(await ev(`[...document.querySelectorAll('.ln-toast')].map(x => x.textContent).join(" | ")`)), "거절 안내 없음");
  // ② 지어낸 숫자
  const SRC = "꾸민 예 — 방문 120명 중 6명, 다음 달 150명 중 9명.";
  await ev(`localStorage.setItem("__ai_reply", ${JSON.stringify(JSON.stringify({ title: "구매", type: "bar", unit: "명", labels: ["이번 달", "다음 달"], series: [{ name: "구매", values: [6, 12] }], src: [SRC] }))}), 1`);
  await pick(".tbp-ov .tb-doc", SRC, "px-chart"); await clickExt("px-chart");
  await waitFor(`document.querySelector('dialog.px-dlg [data-pxgo]')`, 3000, "만들기 창");
  await click(`dialog.px-dlg [data-pxgo]`);
  await waitFor(`/원문에 없는 숫자/.test(document.querySelector(".tbp-ov").innerText + [...document.querySelectorAll('.ln-toast,.px-new')].map(x => x.textContent).join(" "))`, 6000, "지어낸 숫자 거절");
  ok(!(await ev(`!!document.querySelector('.tbp-ov .px-new svg')`)), "지어낸 숫자로 그림이 들어감");
  await ev(`document.querySelectorAll('.tbp-ov .px-new [data-pxdel], .tbp-ov .px-new [data-pxx]').forEach(b => b.click()), 1`); await sleep(400);
  // ③ 원문 숫자
  await ev(`localStorage.setItem("__ai_reply", ${JSON.stringify(JSON.stringify({ title: "구매", type: "bar", unit: "명", labels: ["이번 달", "다음 달"], series: [{ name: "구매", values: [6, 9] }, { name: "방문", values: [120, 150] }], src: [SRC] }))}), 1`);
  await pick(".tbp-ov .tb-doc", SRC, "px-chart"); await clickExt("px-chart");
  await waitFor(`document.querySelector('dialog.px-dlg [data-pxgo]')`, 3000, "만들기 창 2");
  await click(`dialog.px-dlg [data-pxgo]`);
  await waitFor(`document.querySelector('.tbp-ov .px-new svg')`, 6000, "그래프 svg");
  const g = await ev(`(() => { const n = document.querySelector('.tbp-ov .px-new'); return { rows: n.querySelectorAll("table tr").length, src: /원문에 그대로 적힌 숫자/.test(n.textContent), aria: (n.querySelector('[role=img]') || {}).getAttribute && n.querySelector('[role=img]').getAttribute("aria-label") }; })()`);
  ok(g.rows >= 3 && g.src && g.aria, "그래프 표 · 근거 · 설명 " + JSON.stringify(g));
  await waitFor(`document.querySelector('.tbp-ov .px-new [data-pxsave]')`, 3000, "저장 단추");
  await click(`.tbp-ov .px-new [data-pxsave]`);
  await sleep(600);
  const docs = await ev(`Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p]) => p.startsWith("px.edit/")).map(([p, v]) => v.data)`);
  ok(docs.length === 1 && docs[0].status === "저장" && docs[0].kind === "chart" && docs[0].app === APP && String(docs[0].pk).includes("tb:" + id), "저장 문서 " + JSON.stringify(docs.map(d => [d.kind, d.status, d.app, d.pk])));
  await open(APP, { keep: true, q: "?tbp=" + id, fx: false });
  await waitFor(`document.querySelector('.tbp-ov .px-new svg')`, 8000, "다시 열면 그래프");
});

await test(8, "못 보내면 재료 그대로 · 다시 보내기로 같은 id 하나만", async () => {
  await open();
  await pick("#fx", FX); await clickExt();
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "tb.req/" })), 1`);
  await click(".tbp-pill"); await waitFor(`document.querySelector('.tbp-ov [data-tbp="go"]')`, 3000, "창");
  await click('.tbp-ov [data-tbp="go"]');
  await waitFor(`document.querySelector('.tbp-ov [data-tbp="resend"]')`, 4000, "다시 보내기");
  ok((await basket()).length === 1, "실패했는데 재료가 빠짐");
  await ev(`localStorage.removeItem("__fail"), 1`);
  await click('.tbp-ov [data-tbp="resend"]');
  await waitFor(`!localStorage.getItem("tbp.pend.${APP}")`, 4000, "다시 보냄");
  ok((await dbKeys("tb.req/pk-" + APP + "-")).length === 1, "요청이 둘");
  ok(!(await basket()).length, "보낸 뒤 재료 남음");
});

await test(9, "390 · 320 · 1280 — 단추 · 창 가로 넘침 · 44px · 이동 단추와 안 겹침", async () => {
  const bad = [];
  for (const w of [390, 320, 1280]) {
    const id = await makeOne(); await macBuild(id);
    await size(w); await click('.tbp-ov [data-tbp="close"]'); await sleep(500);
    const p = await pill();
    if (!p.shown || p.r.l < 0 || p.r.rt > w || p.r.h < 44) bad.push(`${w} 단추 ${JSON.stringify(p)}`);
    const hit = await ev(`(() => { const a = document.querySelector("#anav-mini"); const p = document.querySelector(".tbp-pill").getBoundingClientRect(); if (!a || !a.getClientRects().length) return false; const q = a.getBoundingClientRect(); return p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom; })()`);
    if (hit) bad.push(`${w} 이동 단추와 겹침`);
    for (const q of ["?tbp=list", "?tbp=" + id]) {
      await open(APP, { keep: true, w, q, fx: false });
      await waitFor(`document.querySelector('.tbp-ov:not([hidden]) .tbp-main > *')`, 5000, "창 " + q);
      await sleep(400);
      const m = await ev(`(() => { const o = document.querySelector(".tbp-ov"); const wide = [...o.querySelectorAll("*")].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest("pre, .tb-tbl, table, .er-scroll, [style*=overflow]")).slice(0, 3).map(e => e.className || e.tagName); const small = [...o.querySelectorAll(".tbp-bar .btn, .tbp-make .btn, .tbp-row, .tbp-ov .chip")].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim().slice(0, 12)); return { sw: o.scrollWidth, cw: o.clientWidth, wide, small }; })()`);
      if (m.sw > m.cw + 1 || m.wide.length) bad.push(`${w} ${q} 가로 넘침 ${JSON.stringify(m)}`);
      if (m.small.length) bad.push(`${w} ${q} 44px 미만 ${m.small}`);
    }
  }
  ok(!bad.length, bad.join("\n    "));
});

P.close(); chrome.close(); server.close();
const fail = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - fail.length}/${results.length} 통과`);
process.exit(fail.length ? 1 : 0);
