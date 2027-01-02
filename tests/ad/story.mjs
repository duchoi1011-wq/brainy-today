#!/usr/bin/env node
/* 한 일 이야기 — 첫 화면 큰 그림 · 재생 · 날짜 막대 · 장면 · 카드 (2026-12-30). 틀은 tests/ad/lack.mjs 와 같다. 꾸민 자료 · 가짜 서버만.
   돌리기: python3 build.py && node tests/ad/story.mjs [번호,…] · 캡처 SHOTS=<폴더> */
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

/* ---------- 꾸민 자료 — 실명 · 브랜드 · 원문 없음 ---------- */
const kst = (ms = 0) => new Date(Date.now() + 9 * 3600e3 + ms).toISOString().slice(0, 16).replace("T", " ");
const crit = ["① 꾸민 기준 가", "② 꾸민 기준 나", "③ 꾸민 기준 다"];
const task = (id, title, o) => Object.assign({ id, title: "T-" + title, week: 1, track: "base", products: ["p1"], status: "진행", exists: true, estimate: "1시간", crit: crit.map((t, box) => ({ box, t, done: box === 0 })), book: { glance: "꾸민 한눈에", memo: [], more: "", quiz: [] } }, o);
const PLAN = { title: "광고 실습", subtitle: "시험", channels: { n: { short: "매체가", name: "매체가 검색" } }, order: { channels: ["n"], products: ["p1"] }, products: { p1: { name: "상품 A", full: "상품 A", goal: "목표", metric: "비용" } },
  weeks: [{ week: 1, label: "첫 주" }], tracks: [{ id: "base", name: "공통 기반" }, { id: "n", name: "매체가" }], principles: [], budgetShare: { note: "", p1: {} }, glossary: [], metrics: {}, metricSlots: [], learningLinks: [], boards: [], tools: [] };
const TASKS = [task("C1", "꾸민 과 하나"), task("C2", "꾸민 과 둘"), task("G2", "상태만 끝난 과", { status: "완료", crit: crit.map((t, box) => ({ box, t, done: false })) })];
const FUTURE = kst(3 * 3600e3), op = (box, o) => Object.assign({ box, criterion: crit[box], lack: "꾸민 막힌 것 " + box, todo: "꾸민 할 것 " + box, who: "동욱", at: "2026-01-04 10:00" }, o);
const trace = (id, open) => ({ p: "과정.md", k: "md", at: new Date().toISOString(), x: "```json\n" + JSON.stringify({ version: 1, lesson: id, steps: [], checks: [], open }) + "\n```" });
const v = o => Object.assign({ at: "2026-01-04 10:00", l: "꾸민 막힌 것 1", d: "꾸민 할 것 1", who: "동욱", y: "꾸민 까닭", src: "C1 과정 기록", by: "", u: "" }, o);
const tile = (c, b, s, k, at) => ({ c, b, t: crit[b], s, k, at: at || "" });
const scene = (n, c, s, at, o) => Object.assign({ c, b: 0, s, at, t: "꾸민 장면 " + n, w: "왜 " + n, d: "한 일 " + n, l: "알게 " + n, n: "지금 " + n, e: [{ c, at, t: "꾸민 단계 " + n, r: "꾸민 결과 <b>" + n }], x: false, auto: false }, o);
const STORY = { asof: "2026-01-05 09:00", stations: [["ad", "자리 하나"], ["page", "자리 둘"], ["buy", "자리 셋"], ["num", "자리 넷"], ["plan", "자리 다섯"]].map(x => ({ id: x[0], n: x[1], d: "꾸민 풀이" })),
  courses: { C1: { n: "꾸민 과 하나", done: false }, C2: { n: "꾸민 과 둘", done: false }, G2: { n: "상태만 끝난 과", done: true } },
  tiles: [tile("C1", 0, "ad", "참", "2026-01-01 09:00"), tile("C1", 1, "page", "빔"), tile("C1", 2, "buy", "반", "2026-01-03 09:00"), tile("C2", 0, "num", "참", "2026-01-02 09:00"), tile("C2", 1, "plan", "빔"), tile("C2", 2, "ad", "빔"), ...[0, 1, 2].map(b => tile("G2", b, "plan", "빔"))],
  scenes: [scene(1, "C1", "ad", "2026-01-01 09:00"), scene(2, "C2", "num", "2026-01-02 09:00", { x: true }), scene(3, "C1", "buy", "2026-01-03 09:00", { auto: true })],
  cards: [{ c: "C1", b: 1, t: crit[1], done: "", old: { c: "C2", at: "2026-01-05 08:00", t: "새 단계", n: 2 }, v: [v({ at: "2026-01-02 08:00", l: "옛 막힌 것", d: "옛 할 것", who: "Brainy" }), v()] },
    { c: "C2", b: 1, t: crit[1], done: "", old: null, v: [v({ who: "기다림", u: FUTURE, l: "기다리는 것", d: "기다렸다 볼 것", src: "C2 과정 기록" })] },
    { c: "C2", b: 0, t: crit[0], done: "2026-01-02 09:00", old: null, v: [v({ at: "2026-01-01 08:00", l: "풀린 것", d: "" })] }], updatedAt: "x" };
const SEED = { "ad.data/main": { plan: PLAN, tasks: TASKS, updatedAt: new Date().toISOString() }, "ad.data/story": STORY,
  "ad.data/media": { works: { C1: [trace("C1", [op(1)])], C2: [trace("C2", [op(1, { who: "기다림", until: FUTURE, lack: "기다리는 것", todo: "기다렸다 볼 것" })])] } } };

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
  try { const pt = JSON.parse(sessionStorage.getItem("__seedPatch") || "null"); if (pt) Object.keys(pt).forEach(k => { if (pt[k] === null) delete window.__SEED[k]; else window.__SEED[k] = pt[k]; }); } catch (e) {}` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); } throw new Error("기다려도 안 됨: " + what); }
async function size(w, h) { h = h || (w < 700 ? 844 : 900); await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700 }); }
let PATCH = null;
async function open(hash, ready, saved) {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(120);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), ${PATCH ? `sessionStorage.setItem("__seedPatch", ${JSON.stringify(JSON.stringify(PATCH))}),` : ""} true`);
  if (saved) await ev(`localStorage.setItem("px.pos.ad", JSON.stringify(JSON.stringify(${JSON.stringify(saved)})))`);
  await P.send("Page.navigate", { url: BASE + "/ad/index.html" + hash }); await sleep(200);
  await waitFor(ready || `document.getElementById("ad-review") && !/불러오는 중/.test(document.getElementById("ad-review").textContent)`, 12000, "광고 실습 첫 화면 내 검수");
  await sleep(200);
}
const text = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const docs = () => ev(`Object.keys(window.__fakeDocs())`);
const docOf = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const ok = (c, m) => { if (!c) throw new Error(m); };
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
async function test(no, name, fn) {
  if (ONLY.length && !ONLY.includes(String(no))) return;
  logs = []; const t0 = Date.now();
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const overflow = () => ev(`document.documentElement.scrollWidth - innerWidth`);
const small = sel => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.textContent.trim().slice(0, 20) + " " + Math.round(e.getBoundingClientRect().height))`);

const S = "#ad-story", T = q => ev(`(document.querySelector(${JSON.stringify(S + " " + q)}) || {}).innerText || ""`), click = q => ev(`document.querySelector(${JSON.stringify(S + " " + q)}).click()`);
const home = p => { PATCH = p || null; return open("#story", p && "ad.data/story" in p ? `document.querySelector("#path a")` : `document.querySelector("#ad-story:not([hidden]) .sv-scene h3")`); };
const cardOf = k => ev(`(document.querySelector('#ad-story [data-svcard="${k}"]') || {}).textContent || ""`);

await test(1, "첫 화면 — 색은 확인한 기준만 · 반만 된 칸 · 상태만 완료는 빈칸 △ · 보기만으로 아무것도 안 씀", async () => {
  await size(1280); await home(); await sleep(700);
  ok(await T('[data-sv="sum"]') === "2 / 9", "셈 " + await T('[data-sv="sum"]'));
  ok(await ev(`document.querySelectorAll("#ad-story .sv-tile.full").length`) === 2 && await ev(`document.querySelectorAll("#ad-story .sv-tile.half").length`) === 1, "칸 색");
  ok(/G2 상태만 끝난 과.*0\/3/.test(await T('[data-sv="flags"]')), "△ " + await T('[data-sv="flags"]'));
  ok(await T(".sv-scene h3") === "꾸민 장면 3" && /저절로 만든/.test(await T(".sv-scene")), "마지막 장면");
  const w = (await docs()).filter(k => !(k in SEED) && /^(ai\/|taskwork|ad\.|cmd|vault)/.test(k)); ok(!w.length, "씀 " + w); await shot("story-top-1280");
});
await test(2, "날짜 막대 · 앞뒤 · 재생과 멈춤 — 색 · 장면 · 카드가 그때로", async () => {
  await size(1280); await home(); await click('[data-sv="prev"]'); ok(await T(".sv-scene h3") === "꾸민 장면 2" && /다시 봐야/.test(await T(".sv-scene")), "앞 장면");
  ok(/옛 막힌 것/.test(await cardOf("C1-1")) && !/꾸민 막힌 것 1/.test(await cardOf("C1-1")), "그때 카드: " + await cardOf("C1-1"));
  await ev(`(() => { const r = document.querySelector('#ad-story [data-sv="range"]'); r.value = 0; r.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  ok(await T('[data-sv="sum"]') === "1 / 9" && await ev(`document.querySelector('#ad-story [data-sv="prev"]').disabled`), "처음 " + await T('[data-sv="sum"]'));
  await click('[data-sv="play"]'); ok(await T('[data-sv="play"]') === "멈춤", "재생 글"); await waitFor(`document.querySelector("#ad-story .sv-scene h3").textContent === "꾸민 장면 2"`, 9000, "저절로 다음 장면");
  await click('[data-sv="play"]'); ok(await T('[data-sv="play"]') === "재생", "멈춤 글");
});
await test(3, "근거 펼치기 · 과로 가는 단추 · 자리 창 — 글은 글로만 그림", async () => {
  await size(1280); await home(); await click('[data-sv="ev"]'); ok(/꾸민 결과 <b>3/.test(await T(".sv-ev")), "근거 " + await T(".sv-ev"));
  await click(".sv-stop"); ok(await ev(`document.querySelector("#ad-story dialog").open`) && /자리 하나/.test(await T("dialog")) && /확인/.test(await T("dialog")), "창"); await click('dialog [data-sv="close"]'); ok(!await ev(`document.querySelector("#ad-story dialog").open`), "닫기");
  await click(".sv-scene a.sv-btn"); await waitFor(`location.hash === "#book/C1" && !document.getElementById("view-book").hidden`, 4000, "C1 과"); ok(await ev(`!document.querySelector("#ad-story").offsetParent`), "과 화면에 겹침");
});
await test(4, "카드 — 지금 글은 「남은 기준 카드」와 같음 · 새로 고쳐지면 지난 글로 · 다시 볼 때 · 풀린 것", async () => {
  await size(1280); await home(); let c = await cardOf("C1-1"); ok(/꾸민 막힌 것 1/.test(c) && /지난 글 1개/.test(c) && /다시 볼 때/.test(c) && /C2에 새 기록 2개/.test(c), c); ok(/풀렸어요/.test(await cardOf("C2-0")), "풀린 것");
  await home({ "ad.data/media": { works: { C1: [trace("C1", [op(1, { at: "2026-01-06 10:00", lack: "새 막힌 것", todo: "새 할 것", why: { text: "꾸민 새 까닭", by: "말" } })])], C2: SEED["ad.data/media"].works.C2 } } });
  c = await cardOf("C1-1"); ok(/지금 막힌 것새 막힌 것/.test(c) && /지난 글 2개/.test(c) && /꾸민 새 까닭/.test(c) && /새로 말해서/.test(c) && !/다시 볼 때/.test(c), "먼저 온 새 글: " + c);
});
await test(5, "기다리던 시각 — 미리 보기 단추 · 지나면 「대조할 차례」 · 결과는 지어내지 않음", async () => {
  await size(1280); await home(); await ev(`document.querySelectorAll("#ad-story .sv-side details").forEach(d => d.open = true)`); let c = await cardOf("C2-1"); ok(/기다리는 중/.test(c) && !/대조할 차례/.test(c), c);
  await click("[data-svdue]"); c = await cardOf("C2-1"); ok(/대조할 차례/.test(c) && /아직 확인하지 않았어요/.test(c), "됐을 때 " + c);
  const M = JSON.parse(JSON.stringify(SEED["ad.data/media"])); M.works.C2 = [trace("C2", [op(1, { who: "기다림", until: "2026-01-04 12:00", lack: "기다리는 것", todo: "기다렸다 볼 것" })])];
  await home({ "ad.data/media": M }); c = await cardOf("C2-1"); ok(/대조할 차례/.test(c), "지난 시각 " + c);
});
await test(6, "기록이 없거나 깨져도 상태와 기본 그림을 보여 줌", async () => {
  for (const d of [null, { scenes: [] }, { scenes: "x" }]) { await size(1280); await home({ "ad.data/story": d }); await sleep(300); ok(await ev(`document.getElementById("ad-story").hidden && document.querySelector("#ad-story-status").offsetHeight > 0 && document.querySelectorAll("#ad-glance svg").length === 5 && !!document.querySelector("#path a")`), "숨김 " + JSON.stringify(d)); }
});
await test(7, "폰 320 · 390 · 컴퓨터 1280 — 가로 넘침 없음 · 누를 곳 44 · 어두운 화면 · 움직임 줄이기", async () => {
  for (const w of [320, 390, 1280]) { await size(w); await home(); ok(await overflow() <= 0, w + " 넘침 " + await overflow()); await ev(`document.querySelectorAll("#ad-story details").forEach(d => d.open = true)`); await sleep(100); ok(await overflow() <= 0, w + " 펼친 뒤 넘침");
    const s = await small("#ad-story button, #ad-story a, #ad-story summary, #ad-story input"); ok(!s.length, w + " 작은 단추 " + s); await ev(`document.querySelector("#ad-story").scrollIntoView()`); await shot("story-" + w); }
  await P.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }, { name: "prefers-reduced-motion", value: "reduce" }] }); await size(390); await home(); await ev(`document.querySelector("#ad-story").scrollIntoView()`); await sleep(200);
  ok(await ev(`getComputedStyle(document.querySelector("#ad-story .sv-body")).animationName`) === "none", "움직임 줄이기"); await shot("story-dark-390"); await P.send("Emulation.setEmulatedMedia", { features: [] });
});

await test(8, "내가 할 것은 접지 않음 · 글이 없던 때의 안내 · 미리 보는 모습 표시 · 재생 중 폰에서 장면이 한 화면에 · 끝에서 초점", async () => {
  const one = { ...STORY, cards: [{ c: "C1", b: 1, t: crit[1], done: "", old: null, v: [v()] }, STORY.cards[1]] };
  await size(390); await home({ "ad.data/story": one }); ok(await ev(`!!document.querySelector('#ad-story [data-svcard="C1-1"]').offsetParent`) && await T('[data-sv="mine"]') === "내가 할 것 1개", "내가 할 것 접힘 " + await T('[data-sv="mine"]'));
  await ev(`document.querySelectorAll("#ad-story .sv-side details").forEach(d => d.open = true)`); await click("[data-svdue]"); ok(/미리 보는 모습/.test(await cardOf("C2-1")) && !/기다리던/.test(await cardOf("C2-1")), await cardOf("C2-1"));
  await ev(`(() => { const r = document.querySelector('#ad-story [data-sv="range"]'); r.value = 0; r.dispatchEvent(new Event("input", { bubbles: true })); })()`); ok(/첫 글은 1\/4 10:00/.test(await T('[data-sv="cards"]')) && !await T('[data-sv="flags"]'), "빈 때 " + await T('[data-sv="cards"]'));
  await click('[data-sv="play"]'); await sleep(900); const y = await ev(`document.querySelector("#ad-story .sv-scene dl").getBoundingClientRect().bottom`); ok(y < 844 - 60, "재생 중 장면 아래 끝 " + y); ok(await overflow() <= 0, "재생 중 넘침"); await shot("story-play-390"); const top = () => ev(`document.querySelector("#ad-story .sv-scene").getBoundingClientRect().top`), y0 = await top(); await click('[data-sv="play"]'); await sleep(500); ok(Math.abs(await top() - y0) < 3, "멈출 때 글이 튐 " + y0 + " → " + await top());
  await click('[data-sv="next"]'); await click('[data-sv="play"]'); await waitFor(`document.querySelector("#ad-story .sv-scene h3").textContent === "꾸민 장면 3"`, 9000, "마지막 장면"); ok(await T('[data-sv="play"]') === "멈춤", "마지막 장면에서 바로 멈춤"); await waitFor(`document.querySelector('#ad-story [data-sv="play"]').textContent === "처음부터"`, 9000, "끝"); ok(await ev(`document.querySelector("#ad-story .sv-scene dl").getBoundingClientRect().bottom`) < 844 - 60, "끝난 뒤 글이 가림");
  await click('[data-sv="prev"]');
  await ev(`document.querySelector('#ad-story [data-sv="next"]').focus()`); while (!await ev(`document.querySelector('#ad-story [data-sv="next"]').disabled`)) await click('[data-sv="next"]'); ok(await ev(`document.activeElement.getAttribute("data-sv")`) === "play", "초점");
});

await test(9, "오늘 첫 화면에서 문의 신호의 세 갈래와 실제 상담을 구분하고 과에서 단원 흐름도 열기", async () => {
  PATCH = null;
  for (const w of [320, 390, 1280]) {
    await size(w);
    await open("#run", 'document.querySelector("#ad-glance .ag-gauge")');
    ok(await ev(`(() => {
      const a = document.querySelector("#ad-system"), r = a.querySelector(".af-three").getBoundingClientRect();
      const why = a.querySelector(".af-nav").getBoundingClientRect();   // 2026-12-31 「왜 둘 다 모을까요」 설명이 먼저 — 첫 화면엔 고르기 줄과 설명, 그림은 바로 아래
      return r.top >= 0 && why.bottom <= innerHeight - 60 && a.querySelectorAll(".af-three button").length === 3 &&
        [...a.querySelectorAll(".af-node svg")].every(s => s.clientWidth > 16 && s.clientHeight > 16) &&
        a.textContent.includes("실제 메시지") && document.querySelector("#ad-glance").textContent.includes("2 / 9");
    })()`), w + " 문의 그림");
    ok(await overflow() <= 0, w + " 오늘 넘침");
    await ev('document.querySelector("#ad-glance").click()');
    await waitFor('location.hash === "#story" && document.querySelector("#ad-story .sv-scene h3")?.offsetHeight', 4000, "그림 이동");
  }
  await size(320);
  await open("#book/C1", 'document.querySelector(".wt-head [data-au=flow]")?.offsetHeight');
  for (const w of [320,390]) {
    await size(w); await sleep(200);
    ok(await overflow() <= 0 && await ev(`(() => {
      const r = document.querySelector(".wt-head [data-au=flow]").getBoundingClientRect();
      return r.height >= 44 && r.top >= 0 && r.bottom < innerHeight && r.right <= innerWidth;
    })()`), w + " 과 대화에서 정보 흐름도 단추가 가려짐");
  }
  await ev('document.querySelector(".wt-head [data-au=flow]").click()');
  await waitFor('location.hash === "#book/C1" && document.querySelector("#ad-unit .au-path")?.offsetHeight', 4000, "단원 흐름도");
  await ev('document.querySelector("[data-au-close]").click();location.hash="#run"');
  await waitFor('document.querySelector("#ad-glance").offsetHeight',4000,"오늘");
  await ev('document.querySelector("#ad-glance").click()');
  await waitFor('location.hash === "#story" && document.querySelector("#ad-story .sv-scene h3")?.offsetHeight', 4000, "기록 열기");
  await click('[data-sv="prev"]'); await click('[data-sv="play"]');
  await ev('location.hash = "#run"');
  await waitFor('document.querySelector("#ad-glance").offsetHeight && document.querySelector("#ad-story [data-sv=play]").textContent !== "멈춤"', 4000, "오늘로 돌아오면 재생 멈춤");
});
await test(10, "네 가지 정보 흐름 · 표시와 설명 · 검증 기록은 글자로만 표시", async () => {
  const notes = {asof:"시험일",read:{state:"hold",label:"조회 차단",at:"시험",fact:"<em>시험 근거</em>"},meta:{state:"ok",label:"수신 확인"},google:{state:"test",label:"요청 확인"}};
  PATCH = { "ad.data/main": {...SEED["ad.data/main"],plan:{...PLAN,systemNotes:notes}} };
  await size(320,640); await open("#flow/order", 'document.querySelector("#ad-system .hold")');
  ok((await text(".af-read")).includes("<em>시험 근거</em>") && !await ev('document.querySelector(".af-read em")'), "근거 표시");
  const before = await ev("JSON.stringify(window.__fakeDocs())");
  for(const w of [320,390,1280]){
    await size(w,w===320?640:undefined);
    for(const [key,title] of [["lead","문의 버튼"],["order","스마트스토어"],["cost","맥 예약 작업"],["app","Supabase"]]){
      await ev(`document.querySelector('a[href="#flow/${key}"][aria-current], .af-nav a[href="#flow/${key}"]').click()`);
      await waitFor(`document.querySelector(".af-chart").textContent.includes("${title}")`, 3000, title);
      await sleep(160);
      ok(await ev('document.querySelector(".af-nav").getBoundingClientRect().top >= 0'),w+" 흐름도 시작 위치 "+key);
      ok(await overflow() <= 0 && await ev('Array.from(document.querySelectorAll(".af-node")).every(b=>b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1)'), w+" 넘침 "+key);
      await ev('document.querySelector(".af-node").click()');
      ok(await ev('document.querySelector(".af-read b").textContent.includes(document.querySelector(".af-node b").textContent)'), "선택");
      await ev('document.querySelector("[data-af-next]").click()');
      ok(await ev('document.querySelectorAll(".af-node")[1].ariaPressed === "true"'),"다음");
    }
  }
  ok(before===await ev("JSON.stringify(window.__fakeDocs())"), "그림만 보면서 저장함");
  PATCH=null;
});
await test(11, "읽던 위치가 아래에 있어도 흐름도와 오늘은 위에서 시작 · 과별 위치 보존", async () => {
  PATCH = null;
  const saved = {"ad|run":{y:1540,k:"old",t:"예전 화면",dy:2}, "ad|book:C1":{y:500}};
  await size(390);
  for (const hash of ["#flow/lead","#run"]) {
    await open(hash, 'document.querySelector("#ad-glance .ag-gauge")', saved);
    await sleep(3300);
    ok(await ev('document.querySelector(".af-nav").getBoundingClientRect().top>=0 && document.querySelector(".af-nav").getBoundingClientRect().bottom<innerHeight-60'),hash+" 첫 그림 복원");
    ok(await ev('JSON.parse(JSON.parse(localStorage.getItem("px.pos.ad")))["ad|book:C1"].y===500'),"과별 위치 보존");
  }
});
await test(12, "단원 팝업 · 미완료 기준 · 머리에서만 열기 · 초안과 위치 유지 · 과 분리",async()=>{
  const labels = ["기준선","네이버 검색광고","꼬리표 링크","메타 광고","구글","첫 예산"];
  const cases = TASKS.map(t=>t.id==="C1"?{...t,title:"T-광고 3채널 결제 추적 확인하기",crit:labels.map((label,box)=>({box,t:label,done:box!==1}))}:t);
  const log = (id, title) => ({...trace(id,[]), x:trace(id,[]).x.replace('"steps":[]','"steps":[{"box":1,"title":"'+title+'","result":"시험한 결과","time":"2026-01-01 12:00","files":["같은파일.md"]}]')});
  PATCH={"ad.data/main":{...SEED["ad.data/main"],tasks:cases},"ad.data/media":{works:Object.fromEntries(["C1","C2"].map(id=>[id,[log(id,id+" 전용 근거"),{p:"같은파일.md",k:"md",x:id+" 자료"}]]))}};
  const tap=selector=>ev(`document.querySelector(${JSON.stringify(selector)}).click()`);
  for (const w of [320,390,1280]) {
    await size(w,w===320?640:undefined);await open("#book/C1",'document.querySelector(".wt-head [data-au=flow]")?.offsetHeight');
    const before=await ev('JSON.stringify(__fakeDocs())');
    await ev('document.querySelector("#wt-in").value="유지할 초안";window.beforeUnit=[scrollY,document.querySelector("#wt-msgs").scrollTop]');
    await tap(".wt-head [data-au=flow]");
    await sleep(150);
    const check=()=>ev(`(() => {const p=document.querySelector("#ad-unit"), r=p.getBoundingClientRect(), b=p.querySelector(".au-body");
      return (innerWidth<1150 || r.left>=document.querySelector("#wt .wt-chat").getBoundingClientRect().right) && !p.hidden && location.hash==="#book/C1" && r.bottom<=innerHeight+1 && r.left>=0 && r.right<=innerWidth+1 && b.scrollWidth<=b.clientWidth+1 &&
        document.querySelector("#wt-in").value==="유지할 초안" && p.querySelectorAll("[data-au-tab]").length===2 })()`);
    ok(await check() && /광고관리/.test(await text(".au-path")) && /네이버/.test(await text(".au-steps [aria-pressed=true]")),w+" C1 단원 내용");
    if (w<=760) ok(await ev('document.querySelector("#ad-unit").getBoundingClientRect().bottom <= document.querySelector("#wt-in").getBoundingClientRect().top'),"입력칸 덮임 "+w);
    await shot("unit-flow-"+w);
    await tap("[data-au-step='2']");ok(/꼬리표 링크/.test(await text(".au-path")),"선택한 단계");
    await tap("[data-au-tab=log]");
    ok(await check() && /꼬리표/.test(await text(".au-current")) && !/C1 전용 근거/.test(await text("#ad-unit")),w+" 다른 기준의 근거 제외");
    await tap("[data-au-step='1']"); ok(await check() && /C1 전용 근거/.test(await text("#ad-unit")) && !/C2 전용/.test(await text("#ad-unit")),w+" 과별 근거");
    await shot("unit-log-"+w);
    await tap("#ad-unit .ae-doc");ok(/C1 자료/.test(await text("#lb .in")),"현재 과 자료");await tap("#lb [data-lbx]");
    await tap("[data-au-fold]");ok(await ev('document.querySelector("#au-main").hidden'),"접기");
    await tap("[data-au-fold]");await tap("[data-au-close]");
    ok(await ev('document.querySelector("#ad-unit").hidden && document.querySelector("#wt-in").value==="유지할 초안" && window.beforeUnit[0]===scrollY && window.beforeUnit[1]===document.querySelector("#wt-msgs").scrollTop'),w+" 위치와 초안");
    if(w<760) await tap('[data-wt-tab=side]');
    await tap(".wt-head [data-au=log]");ok(await check() && /C1 전용 근거/.test(await text("#ad-unit")),w+" 단원 머리");
    ok(before===await ev("JSON.stringify(__fakeDocs())"),"조회 중 기록 변경");
    await ev('location.hash="#book/C2"');await waitFor('document.querySelector("#ad-unit").hidden && document.querySelector(".wt-head [data-unit=C2]")',4000,"단원 변경 시 닫기");
    await tap(".wt-head [data-au=flow]");ok(/설계표/.test(await text(".au-path")) && !/광고관리/.test(await text(".au-path")),"C2 설계 그림");
    await tap("[data-au-tab=log]");ok(/C2 전용 근거/.test(await text("#ad-unit")) && !/C1 전용/.test(await text("#ad-unit")),"C2 작업만");
  }
  PATCH=null;
});
await test(13,"18개 과 전환 · 각 단원 질문과 정보 경로 · 빈 근거 · 대화로 복귀",async()=>{
  const ids="C1 C2 C3 C4 C5 C6 N1 N2 N3 N4 M1 M2 M3 M4 G1 G2 G3 W1".split(" ");
  PATCH={"ad.data/main":{...SEED["ad.data/main"],tasks:ids.map(id=>task(id,"시험 "+id))},"ad.data/media":{works:{}}};
  await size(390);await open("#book/C1",'document.querySelector(".wt-head [data-unit=C1]")');
  const titles=new Set();
  for(const id of ids){
    await ev(`location.hash="#book/${id}"`);
    await waitFor(`document.querySelector(".wt-head [data-unit=${id}]")`,4000,id);
    await ev('document.querySelector(".wt-head [data-au=flow]").click()');
    ok((await text("#au-title")).startsWith(id+" · ") && await ev('document.querySelectorAll(".au-node svg").length===3'),id+" 흐름");
    titles.add(await text(".au-body h3"));
    await ev('document.querySelector("[data-au-tab=log]").click()');
    ok((await text("#ad-unit")).includes("아직 단계별 작업 기록이 없어요."),id+" 빈 기록");
    await ev('document.querySelector("[data-au-close]").click()');
    ok(await ev(`location.hash==="#book/${id}" && document.querySelector("#ad-unit").hidden`),id+" 복귀");
  }
  ok(titles.size===ids.length,"단원별 질문");
  PATCH=null;
});
await test(14,"새 답이 없어도 맨 아래로 이동 · 읽기 위치와 초안 유지 · 새 답 표시 · 옆 창",async()=>{
  const turns=Array.from({length:18},(_,i)=>({role:i%2?"assistant":"user",content:"시험 글 "+i+" 함께 확인할 대화입니다. ".repeat(8),at:new Date(Date.now()-60000+i*1000).toISOString()}));
  const talk={title:"시험 대화",at:turns.at(-1).at,turns,past:[]};
  PATCH={"ad.talk/C1":talk};
  for(const w of [320,390,1280]){
    await size(w,w===320?640:undefined);
    await open("#book/C1",'document.querySelector("#wt-msgs")?.scrollHeight > document.querySelector("#wt-msgs")?.clientHeight+100');
    await ev('document.querySelector("#wt-in").value="남길 초안"; document.querySelector("#wt-msgs").scrollTop=45');
    await waitFor('document.querySelector("#wt-down").offsetHeight>=44 && document.querySelector("#wt-down").textContent.includes("맨 아래로")',3000,"맨 아래로 "+w);
    await shot("down-"+w);
    await ev('document.querySelector("#wt-down").click()');
    const bottom='(() => {const m=document.querySelector("#wt-msgs");return m.scrollHeight-m.clientHeight-m.scrollTop<=4 && document.querySelector("#wt-down").hidden && document.querySelector("#wt-in").value==="남길 초안" })()';
    ok(await ev(bottom),w+" 맨 아래");
    const input=async value=>ev('(()=>{const ta=document.querySelector("#wt-in");ta.focus({preventScroll:true});ta.value='+JSON.stringify(value)+';ta.dispatchEvent(new Event("input",{bubbles:true}));return ta.offsetHeight})()');
    const h=await input("남길 초안"), long="남길 초안"+"\n한 줄 더".repeat(4);
    ok((await input(long))>h,w+" 여러 줄 실제 입력으로 높이 증가");
    await waitFor(bottom.replace('"남길 초안"',JSON.stringify(long)),1500,w+" 입력칸 커져도 끝 유지");
    await input("남길 초안");await waitFor(bottom,1500,w+" 한 줄로 복귀");
    await ev('document.querySelector("#wt-msgs").scrollTop=45');await sleep(200);
    await ev(`__fakeRemoteSet("ad.talk/C1",${JSON.stringify({...talk,at:new Date().toISOString(),turns:[...turns,{role:"assistant",content:"새로 온 시험 답입니다",at:new Date().toISOString()}]})})`);
    await waitFor('document.querySelector("#wt-down").textContent.includes("새 답") && !document.querySelector("#wt-down").hidden',4000,"새 답 "+w);
    ok(await ev('Math.abs(document.querySelector("#wt-msgs").scrollTop-45)<3'),"읽던 자리");
    await ev('document.querySelector("#wt-down").click()');ok(await ev(bottom),"새 답 이동");
    await ev('BRAINY_CHAT.open();const m=document.querySelector("#bc-msgs"); m.innerHTML="<p>대화 시험</p>".repeat(60);m.scrollTop=m.scrollHeight');await sleep(200);
    await ev('document.querySelector("#bc-msgs").scrollTop=10');
    await waitFor('document.querySelector("#bc-msgs-down")?.offsetHeight>=44',3000,"옆 대화");
    await ev('document.querySelector("#bc-msgs-down").click()');
    ok(await ev('(() => {const m=document.querySelector("#bc-msgs");return m.scrollHeight-m.clientHeight-m.scrollTop<=4 && document.querySelector("#bc-msgs-down").hidden})()'),"옆 대화 끝");
    await ev('BRAINY_CHAT.close()');
  }
  PATCH=null;
});
await test(15,"완료 기준 전체 표시와 개별 펼침 → 기준별 모니터 → 선택한 글을 같은 과에 인용 · 초안 유지와 미전송",async()=>{
  const t=task("M2","광고 시험",{crit:["소재","이동","광고"].map((t,box)=>({box,t,done:box===0}))});
  const doc=trace("M2",[]), rows=[{box:1,title:"버튼 확인",result:"선택할 설명입니다."},{box:2,title:"집행 기록",result:"다른 기준입니다."}];
  doc.x=doc.x.replace('"steps":[]','"steps":'+JSON.stringify(rows)+',"ads":[{"name":"연습 광고","state":"준비 중","result":"광고 초안만 만들었어요."}]');
  PATCH={"ad.data/main":{...SEED["ad.data/main"],tasks:[t,...TASKS]},"ad.data/media":{works:{M2:[doc]}}};
  const tap=sel=>ev('document.querySelector('+JSON.stringify(sel)+').click()');
  async function mouse(type,x,y) {
    await P.send("Input.dispatchMouseEvent",{type,x,y,button:"left",buttons:type==="mouseReleased"?0:1,clickCount:type==="mouseMoved"?0:1});
  }
  async function select(sel,drag=false){
    await ev('document.querySelector('+JSON.stringify(sel)+').scrollIntoView({block:"center"})');await sleep(250);
    if (drag) {
      const [left,right,y]=await ev('(()=>{const range=document.createRange();range.selectNodeContents(document.querySelector('+JSON.stringify(sel)+'));const r=range.getBoundingClientRect();return [r.left+1,r.right-1,r.top+r.height/2]})()');
      await mouse("mousePressed",left,y);
      for(let i=1;i<=8;i++)await mouse("mouseMoved",left+(right-left)*i/8,y);
      await mouse("mouseReleased",right,y);
    } else await ev('getSelection().selectAllChildren(document.querySelector('+JSON.stringify(sel)+'))');
    await waitFor('document.querySelector(".ad-quote")?.offsetHeight>=44',2500,"인용 단추 "+sel);
    ok(await ev('(()=>{const b=document.querySelector(".ad-quote"),r=b.getBoundingClientRect();return b===document.elementFromPoint(r.x+r.width/2,r.y+r.height/2) && r.x>=0 && r.right<=innerWidth})()'),"단추 누를 수 있음");
  }
  for (const w of [320,390,1280]){
    await size(w,w===320?640:undefined);await open("#book/M2",'document.querySelector("#wt-side .ad-todo .ad-step")');
    const before=await ev('JSON.stringify(__fakeDocs())');
    await ev('document.querySelector("#wt-in").value="쓰던 글"');
    if(w<760)await tap('[data-wt-tab=side]');
    await sleep(180);
    const summary="[data-ad-criterion='2'] .ad-step > summary";
    ok(await ev(`(() => {
      const d=document.querySelector(".ad-todo"), rows=[...d.querySelectorAll(".ad-check-row")];
      return !d.querySelector("details[open]") && d.innerText.includes("1/3") &&
        rows.length===3 && rows.every((row,i)=>row.querySelector(".ct").offsetHeight && row.querySelector("[data-crit]").offsetHeight>=44 &&
          row.querySelector(".ct").innerText.includes(["소재","이동","광고"][i])) &&
        [...d.querySelectorAll(".ad-step > summary")].every(s=>s.offsetHeight>=44) &&
        !d.innerText.includes("버튼 확인") && d.scrollWidth<=d.clientWidth &&
        !document.querySelector("#wt-side [data-au],#wt-side .practice-overview,.wt-head .wt-n") &&
        (document.querySelector("#wt-side").innerText.match(/완료 기준 *[0-9]+[/][0-9]+/g)||[]).length===1 &&
        !document.querySelector("#wt-side").innerText.includes("전체 흐름 보기") &&
        ["flow","log"].every(k=>document.querySelectorAll("#wt [data-au="+k+"]").length===1);
    })()`),w+" 한 곳에만 표시");
    await shot("preview-"+w);
    await tap(summary+" .ad-select");
    ok(await ev(`document.querySelectorAll(".ad-step[open]").length===1 &&
      document.querySelector(".ad-step[open]").innerText.includes("버튼 확인") &&
      !document.querySelector(".ad-todo").innerText.includes("집행 기록") &&
      document.querySelectorAll(".ad-todo [aria-pressed=true][data-crit]").length===1`),w+" 해당 기준만 펼침");
    await tap(summary);
    ok(await ev('!document.querySelector(".ad-step[open]") && document.querySelector("#wt-in").value==="쓰던 글"'),w+" 접기");
    await tap(".wt-head [data-au=flow]");
    ok(await ev('document.querySelectorAll(".au-steps i.done").length===1 && document.querySelectorAll("[data-au-step]").length===3'),w+" 단계");
    ok(await ev('document.querySelectorAll("[data-au-step]")[1].getAttribute("aria-pressed")==="true"'),"같은 기준");
    await tap('[data-au-tab=log]');
    ok(/버튼 확인/.test(await text("#ad-unit")) && !/집행 기록/.test(await text("#ad-unit")),"선택한 기준만");
    await tap('[data-au-step="2"]');
    ok(/집행 기록/.test(await text("#ad-unit")) && !/버튼 확인/.test(await text("#ad-unit")),"모니터 유지");
    await tap('[data-au-step="1"]');
    await select(".au-wide .ae-direct p",w===1280);await shot("select-"+w);
    if (w===1280) {
      const [x,y]=await ev('(()=>{const r=document.querySelector(".ad-quote").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');
      await mouse("mousePressed",x,y);await mouse("mouseReleased",x,y);
    } else await tap(".ad-quote");
    await sleep(350);
    const val=()=>ev('document.querySelector("#wt-in").value');
    const first=await val();
    ok(first.startsWith("쓰던 글") && first.includes("M2") && first.includes("작업 모니터 · 단원 공통") && first.includes("> 광고 초안만 만들었어요.") && !first.includes("집행 기록"),w+" 인용 "+first);
    ok(await ev('document.activeElement.id==="wt-in" && document.querySelector("#wt-in").offsetHeight>0'),"입력칸");
    if(w<760)ok(await ev('document.querySelector("#au-main").hidden'),"좁은 화면 인용 후 접기");
    ok(await ev('document.querySelector("#wt-go").getBoundingClientRect().bottom<=innerHeight+1'),"전송 단추 위치 "+w);
    await shot("quote-"+w);
    if(await ev('document.querySelector("#au-main").hidden'))await tap("[data-au-fold]");
    await tap("[data-au-tab=flow]");
    await select(".au-body h3");await tap(".ad-quote");await sleep(350);
    ok((await val()).includes("정보 흐름도 · 단원 공통") && (await val()).includes("광고 초안만"),"흐름도 인용");
    if(await ev('document.querySelector("#au-main").hidden'))await tap("[data-au-fold]");
    await select(".au-path .au-node strong");await tap(".ad-quote");await sleep(280);
    ok((await val()).includes("> "+await text(".au-path .au-node strong")),"그림의 사이트 이름 인용");
    if(await ev('document.querySelector("#au-main").hidden'))await tap("[data-au-fold]");
    for(const [kind,caption] of [["easy","쉽게 설명하기"],["visual","그림으로 보기"]]) {
      await select(".au-detail p");
      const pick='[data-ad-rewrite="px-'+kind+'"]';
      ok(await text(pick)===caption && await ev('!document.querySelector(".ln-pickbar:not([hidden])") && [...document.querySelectorAll(".ad-selection button")].every(b=>{const r=b.getBoundingClientRect();return r.height>=44 && r.left>=0 && r.right<=innerWidth && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b})'),w+" 선택 메뉴 "+kind);
      const chosen=await ev("getSelection().toString().trim()");
      await tap(pick);
      ok(await text(".px-dlg[open] .px-q")===chosen && await ev('document.querySelector(".px-dlg[open]")._seed.kind==="'+kind+'" && document.querySelector(".px-dlg[open]")._seed.pk.startsWith("ad|s:unit:M2:flow:")'),w+" 고른 구절과 단원 "+kind);
      await tap(".px-dlg[open] [data-pxx]");
    }
    await select(".au-path");
    await tap('[data-ad-rewrite="px-visual"]');
    ok(await ev('document.querySelector(".px-dlg[open]")._seed.pk==="ad|s:unit:M2:flow:shared" && document.querySelector(".px-dlg[open] .px-q").textContent.includes("↔")'),"여러 칸을 고른 단원 공통 그림");
    await tap(".px-dlg[open] [data-pxx]");
    await select(".au-current .ad-select");
    ok(await ev('!!document.querySelector(".ad-select-edit")'),"수정과 인용 함께");
    await ev('getSelection().removeAllRanges()');await sleep(100);
    ok(await ev('!document.querySelector(".ad-quote")'),"해제");
    await tap("[data-au-close]");
    if(w<760)await tap('[data-wt-tab=side]');
    const stepText="#wt-side [data-ad-criterion='2'] .ad-select";
    await select(stepText);await tap('[data-ad-rewrite="px-easy"]');
    ok(await text(".px-dlg[open] .px-q")==="이동" && await ev('!!document.querySelector(".px-dlg[open] [data-pxgo]")'),"진행 칸에서 설명");
    await tap(".px-dlg[open] [data-pxx]");
    await select(stepText);await tap(".ad-quote");await sleep(400);
    ok((await val()).includes("완료 기준 2]"),"진행 칸에서 기준 번호 인용");
    ok(before===await ev("JSON.stringify(__fakeDocs())"),"인용으로 저장 또는 전송");
  }
  PATCH=null;
});
console.log("\n" + results.map(r => `${r[0]}. ${r[2] === "통과" ? "✓" : "✗"} ${r[1]} — ${r[2]} (${r[3]}ms)`).join("\n"));
chrome.close(); server.close();
process.exit(results.some(r => r[2] !== "통과") ? 1 : 0);
