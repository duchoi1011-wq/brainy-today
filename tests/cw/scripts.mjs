#!/usr/bin/env node
/* 콘텐츠 관제 📝 대본 컨펌 + 기획 앱 「대본 읽기」 바로 가기 — 조립한 cw/ 와 옆 저장소 content-plan 을 머리 없는 Chrome 으로 (2026-12-22 Codex 검수 ②③).
   서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/cw/scripts.mjs
   1 #b/<브랜드> — 컨펌한 대본은 「기다리는 대본」 수 · 줄에서 빠지고 「✅ 컨펌한 대본」 칸에서 취소  2 #now — 「내가 확인할 것 0」과 대본 컨펌 n편을 따로 말함
   3 연달아 세 번 ✅ 컨펌 → ct.set 에 셋 다 · 다른 설정 그대로  4 저장 실패 → 그 대본만 되돌림 · 다시 누르면 저장  5 「대본 읽기」 주소 → 기획 앱 그 카드로 내려감(위 칸이 늦게 와 밀려도 다시 맞춤) · 옛 주소(sc 없음)는 맨 위 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const W = "W20261221-";
const S = (n, extra) => Object.assign({ id: W + n, key: W + n, title: "꾸민 월요일 초안 " + n, status: "컨펌 대기", state: "컨펌 대기", concept: "관찰 다큐", week: "2026-12-21", conf: "", at: iso(-3600000) }, extra);
const OLD = { id: "o1", key: "옛 자기소개", title: "옛 자기소개", status: "컨펌 대기", state: "컨펌 대기", concept: "", week: "", conf: "2026-12-03T00:00:00Z", at: iso(-86400000 * 19) };
const BR = { id: "t1", name: "시험 채널", team: { id: "t1", name: "시험", state: "쉼" }, works: [], channels: [], plan: { at: iso(-60000), scripts: [S(1), S(2), S(3), OLD], weekly: { week: "2026-12-21", n: 3, at: iso(-3600000) } } };
const CW = { at: iso(-5000), brands: [BR], checks: [] };
const CTB = { id: "t1", name: "시험 채널", order: 1, one: "꾸민 한 줄", target: "꾸민 타깃", concepts: [{ id: "c1", title: "관찰 다큐", on: true }] };
const long = "꾸민 대본 줄입니다. ".repeat(60);
const SCR = { updatedAt: iso(-3600000), weekly: { week: "2026-12-21", n: 3, at: iso(-3600000) },
  items: [1, 2, 3].map(n => ({ id: W + n, rec: W + n, week: "2026-12-21", concept: "관찰 다큐", title: "꾸민 월요일 초안 " + n, status: "컨펌 대기", meta: "형식: 꾸밈", summary: "- **한 줄:** " + long, shoot: "- [ ] 꾸민 장면", script: "| 시간 | 화면 | 말 |\n|---|---|---|\n| 0:00 | 꾸민 | " + long + " |", todo: "- [ ] 꾸민 할 일" }))
    .concat([{ id: "o1", title: "옛 자기소개", status: "컨펌 대기", summary: long, script: long }]) };
const SET = { confirm: { "옛 자기소개": { at: "2026-12-03T00:00:00Z", title: "옛 자기소개" } }, pin: { "꾸민 단어": 1 }, seeds: [{ word: "꾸민 씨앗" }], updatedAt: iso(-3600000) };
const SEED = { "cw.data/main": CW, "cw.data/alive": { at: iso(-5000) }, "ct.data/t1": CTB, "ct.data/t1.script": SCR, "ct.set/t1": SET };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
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
async function open(path, w, reset = true) {
  await size(w);
  if (reset) {
    await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
    await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(SEED))}); true`);
  }
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(400);
}
const set = () => ev(`(window.__fakeDocs()["ct.set/t1"] || {}).data`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const card = `[...document.querySelectorAll("section.card")].find(s => /기다리는 대본/.test(s.querySelector("h2")?.textContent || ""))`;

for (const w of [1280, 390]) {
  await test(`${w} 1 #b — 컨펌한 대본은 기다리는 수에서 빠지고 따로 취소`, async () => {
    await open("/brainy-today/cw/index.html#b/t1", w);
    await waitFor(card, 10000, "기다리는 대본 칸");
    const r = await ev(`(() => { const c = ${card}, h = c.querySelector("h2").textContent, rows = [...c.querySelectorAll(":scope > .orow")].map(x => x.querySelector("b").textContent), d = c.querySelector("details.more");
      return { h, rows, dsum: d && d.querySelector("summary").textContent, dbtn: d && [...d.querySelectorAll("[data-scf]")].map(b => b.textContent + "|" + b.dataset.scf), line: document.querySelector(".bh small")?.textContent, sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth }; })()`);
    ok(/기다리는 대본 · 3/.test(r.h), "머리 수: " + r.h);
    ok(r.rows.length === 3 && !r.rows.includes("옛 자기소개"), "기다리는 줄: " + r.rows.join(" / "));
    ok(/컨펌한 대본 · 1/.test(r.dsum || ""), "컨펌한 칸: " + r.dsum);
    ok((r.dbtn || []).length === 1 && /컨펌 취소\|t1\|0\|옛 자기소개/.test(r.dbtn[0]), "취소 단추: " + r.dbtn);
    ok(/기다리는 대본 3개 · 컨펌한 대본 1개/.test(r.line || ""), "채널 한 줄: " + r.line);
    ok(r.sw <= r.W, `가로 넘침 ${r.sw}>${r.W}`);
    noErrors();
  });
  await test(`${w} 2 #now — 내가 확인할 것 0 과 대본 3편을 따로`, async () => {
    await open("/brainy-today/cw/index.html#now/t1", w);
    await waitFor(`[...document.querySelectorAll("section.card h2")].some(h => /컨펌 기다리는 대본 · 3/.test(h.textContent))`, 10000, "📝 컨펌 기다리는 대본 · 3");
    const r = await ev(`(() => { const bh = [...document.querySelectorAll(".bh")].find(x => /내가 확인할 것/.test(x.textContent)); const c = [...document.querySelectorAll("section.card")].find(s => /컨펌 기다리는 대본/.test(s.querySelector("h2")?.textContent || ""));
      return { bh: bh && bh.textContent.replace(/\\s+/g, " "), note: c.querySelector("p.small")?.textContent, rows: c.querySelectorAll(".orow").length, read: c.querySelector("a.btn")?.getAttribute("href") }; })()`);
    ok(/내가 확인할 것 · 0/.test(r.bh) && /대본 컨펌 3편은 아래 📝 따로/.test(r.bh), "머리: " + r.bh);
    ok(/「내가 확인할 것」과 따로/.test(r.note || ""), "대본 칸 설명: " + r.note);
    ok(r.rows === 3, "줄 수 " + r.rows);
    ok(/\/content-plan\/\?b=t1&sc=W20261221-1#script$/.test(r.read || ""), "대본 읽기 주소: " + r.read);
    noErrors();
  });
}

await test("3 연달아 세 번 ✅ 컨펌 → 셋 다 저장 · 다른 설정 그대로", async () => {
  await open("/brainy-today/cw/index.html#now/t1", 1280);
  await waitFor(`document.querySelectorAll("[data-scf^='t1|1|']").length === 3`, 10000, "✅ 컨펌 단추 3개");
  await ev(`localStorage.setItem("__lat", "120"); true`);   // 서버를 늦춰 겹치게
  await ev(`(() => { const ks = [...document.querySelectorAll("[data-scf^='t1|1|']")].map(b => b.dataset.scf); ks.forEach(k => document.querySelector('[data-scf="' + k + '"]').click()); return ks.length; })()`);
  await waitFor(`Object.keys(((window.__fakeDocs()["ct.set/t1"] || {}).data || {}).confirm || {}).length === 4`, 8000, "ct.set confirm 4개");
  await sleep(800);
  const s = await set();
  ok(["옛 자기소개", W + "1", W + "2", W + "3"].every(k => s.confirm[k]), "confirm: " + Object.keys(s.confirm).join(","));
  ok(s.pin["꾸민 단어"] === 1 && s.seeds[0].word === "꾸민 씨앗", "다른 설정이 바뀜");
  const left = await ev(`[...document.querySelectorAll("section.card h2")].some(h => /컨펌 기다리는 대본/.test(h.textContent))`);
  ok(!left, "내 차례 대본 칸이 아직 보임");
  await ev(`localStorage.removeItem("__lat"); true`);
  noErrors();
});

await test("4 저장 실패 → 그 대본만 되돌림 · 다시 누르면 저장", async () => {
  await open("/brainy-today/cw/index.html#b/t1", 1280);
  await waitFor(`document.querySelectorAll("[data-scf^='t1|1|']").length === 3`, 10000, "✅ 컨펌 단추 3개");
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "ct.set/" })); document.querySelector('[data-scf="t1|1|${W}2"]').click(); true`);
  await waitFor(`document.querySelector('[data-scf="t1|1|${W}2"]') && /저장하지 못했어요/.test(document.getElementById("toast")?.textContent || "")`, 6000, "실패 알림 · ✅ 컨펌 단추로 돌아옴");
  ok(!(((await set()).confirm || {})[W + "2"]), "실패했는데 저장됨");
  await ev(`localStorage.removeItem("__fail"); document.querySelector('[data-scf="t1|1|${W}2"]').click(); true`);
  await waitFor(`(((window.__fakeDocs()["ct.set/t1"] || {}).data || {}).confirm || {})["${W}2"]`, 6000, "다시 누르면 저장");
  const s = await set();
  ok(s.confirm["옛 자기소개"] && s.pin["꾸민 단어"] === 1, "다시 저장하며 다른 값이 바뀜");
  // 컨펌 취소는 「컨펌한 대본」 칸에서
  await waitFor(`[...document.querySelectorAll("details [data-scf]")].some(b => b.dataset.scf === "t1|0|${W}2")`, 4000, "컨펌한 칸에 W2 취소 단추");
  await ev(`(() => { const d = [...document.querySelectorAll("details")].find(x => /컨펌한 대본/.test(x.textContent)); d.open = true; document.querySelector('[data-scf="t1|0|${W}2"]').click(); return 1; })()`);
  await waitFor(`!(((window.__fakeDocs()["ct.set/t1"] || {}).data || {}).confirm || {})["${W}2"]`, 6000, "취소 저장");
  ok((await set()).confirm["옛 자기소개"], "취소하며 옛 컨펌이 사라짐");
  noErrors();
});

for (const w of [1280, 390]) {
  await test(`${w} 5 대본 읽기 → 기획 앱 그 카드로 · 옛 주소는 맨 위`, async () => {
    await open(`/content-plan/index.html?b=t1&sc=${encodeURIComponent(W + "3")}#script`, w);
    await waitFor(`document.querySelector('#view [data-sk="${W}3"]')`, 10000, "대본 카드 W3");
    await sleep(300);
    await ev(`(() => { const d = document.createElement("div"); d.style.height = "320px"; d.id = "__late"; document.getElementById("view").before(d); return 1; })()`);   // 위 칸이 늦게 와 밀리는 것 흉내
    await sleep(900);
    const r = await ev(`(() => { const el = document.querySelector('#view [data-sk="${W}3"]'), hd = document.querySelector("header"), nv = document.querySelector("#view .sc-nav"), t = el.getBoundingClientRect().top;
      return { y: scrollY, t: Math.round(t), hb: Math.round(Math.max(hd.getBoundingClientRect().bottom, nv ? nv.getBoundingClientRect().bottom + 8 : 0)), H: innerHeight, url: location.search + location.hash, hl: el.classList.contains("scjump"), n: document.querySelectorAll("#view .sc-card").length }; })()`);   // 2026-12-25 한 편씩 — 고르기 줄이 있으면 그 밑 · 카드는 한 편
    ok(r.n === 1, "카드가 한 편이 아님 " + r.n);
    ok(r.y > 200, "내려가지 않음 y=" + r.y);
    ok(r.t - r.hb >= -8 && r.t - r.hb <= 20, `카드 머리가 머리말 바로 아래가 아님 top=${r.t} header=${r.hb}`);
    ok(r.url === "?b=t1#script", "주소에서 sc 가 안 빠짐: " + r.url);
    await sleep(2500);
    const again = await ev(`(render(), scrollY)`);
    ok(Math.abs(again - r.y) < 4, `다시 그리면 자리가 바뀜 ${r.y}→${again}`);
    await open(`/content-plan/index.html?b=t1#script`, w);   // 옛 주소(새 창) — 맨 위 그대로
    await waitFor(`document.querySelector('#view [data-sk="${W}1"]')`, 10000, "옛 주소 대본 칸");
    await sleep(600);
    ok((await ev(`scrollY`)) < 5, "옛 주소가 맨 위가 아님");
    noErrors();
  });
}
await test("6 없는 대본 열쇠 → 알림 · 맨 위", async () => {
  await open(`/content-plan/index.html?b=t1&sc=W20991231-1#script`, 1280);
  await waitFor(`/못 찾았어요/.test(document.getElementById("toast")?.textContent || "")`, 10000, "못 찾음 알림");
  ok((await ev(`scrollY`)) < 5, "맨 위가 아님");
  noErrors();
});

server.close(); chrome.close && chrome.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
