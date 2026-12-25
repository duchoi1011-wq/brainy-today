#!/usr/bin/env node
/* 🔎 이 대본이 나온 길(why) — 관제 #b · #now 와 기획 앱 대본 카드가 같은 부품(script-why.js)으로 같은 글을 접어서 보이는지 (2026-12-23).
   서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/cw/why.mjs
   1 접힘 · 펼치면 ①~⑤ · 이스케이프 · http(s) 링크만 새 창  2 내 차례에도  3 못 읽으면 「못 불러왔어요」  4 기획 앱 카드 글 = 관제 글 · 다시 그려도 펼친 채 */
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
const BR = { id: "t1", name: "시험 채널", team: { id: "t1", name: "시험", state: "쉼" }, works: [], channels: [], plan: { at: iso(-60000), scripts: [S(1), S(2), S(3), OLD, S(4, { work: "linked" })], weekly: { week: "2026-12-21", n: 3, at: iso(-3600000) } } };
const CW = { at: iso(-5000), brands: [BR], checks: [] };
const CTB = { id: "t1", name: "시험 채널", order: 1, one: "꾸민 한 줄", target: "꾸민 타깃", concepts: [{ id: "c1", title: "관찰 다큐", on: true }] };
const long = "꾸민 대본 줄입니다. ".repeat(60);
const WHY = { v: 1, mode: "live", at: "2026-12-23T08:00:00+09:00", by: "월요일 자동 초안 (시험)", sum: "꾸민 한 줄 — 키워드 「꾸민말」과 영상 3편을 비교해 골랐어요",
  brand: [{ t: "촬영 콘셉트 「관찰 다큐」", k: "made", src: "브랜드.json" }],
  keyword: [{ t: "꾸민말 월간 1,000", k: "prior", src: "키워드.json" }],
  refs: [{ title: "<img src=x onerror=window.__xss=1>꾸민 영상 A", url: "https://www.youtube.com/watch?v=aaaaaaaaaaa", ch: "꾸민 채널", n: "조회 1,234 (12/23 잰 값)", k: "made", use: "pick", why: "구성이 가장 가까움" },
    { title: "나쁜 링크 영상", url: "javascript:window.__xss=2", k: "made", use: "alt", why: "대안" },
    { title: "꾸민 영상 C", url: "https://www.youtube.com/watch?v=ccccccccccc", k: "made", use: "skip", why: "주제가 다름" }],
  pick: [{ t: "A를 골랐어요 — 콘셉트와 같은 관찰 구성", k: "made" }],
  borrow: [{ from: "꾸민 영상 A", what: "첫 장면 질문", to: "0:00 도입 「누가 먼저 올까?」", k: "made" }],
  ideas: [{ t: "다음 편 아이디어", k: "made" }], open: [{ t: "아직 모름 — 자료 없음", k: "none" }] };
const SCR = { updatedAt: iso(-3600000), weekly: { week: "2026-12-21", n: 3, at: iso(-3600000) },
  items: [1, 2, 3, 4].map(n => Object.assign({ id: W + n, rec: W + n, week: "2026-12-21", concept: "관찰 다큐", title: "꾸민 월요일 초안 " + n, status: "컨펌 대기", meta: "형식: 꾸밈", summary: "- **한 줄:** " + long, shoot: "- [ ] 꾸민 장면", script: "| 시간 | 화면 | 말 |\n|---|---|---|\n| 0:00 | 꾸민 | " + long + " |", todo: "- [ ] 꾸민 할 일" }, n === 1 || n === 4 ? { why: WHY } : {}))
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

const ROW = n => `(() => { const r = [...document.querySelectorAll(".orow")].find(x => x.querySelector("b")?.textContent === "꾸민 월요일 초안 ${n}"); return r && r.nextElementSibling && r.nextElementSibling.matches("details.swhy") ? r.nextElementSibling : null; })()`;
const READ = el => `(() => { const d = ${el}; if (!d) return null; const s = d.querySelector("summary"), a = [...d.querySelectorAll("a")];
  return { open: d.open, sum: s.textContent.replace(/\\s+/g, " ").trim(), sh: Math.round(s.getBoundingClientRect().height), body: d.querySelector(".swb").innerText.replace(/\\s+/g, " ").trim(),
    links: a.map(x => [x.getAttribute("href"), x.target, x.rel]), imgs: d.querySelectorAll("img").length, xss: window.__xss || 0, h5: [...d.querySelectorAll("h5")].map(h => h.textContent) }; })()`;
let cwBody = "";
for (const w of [1280, 390]) {
  await test(`${w} 1 관제 #b — 대본마다 접힌 🔎 칸 · 펼치면 ①~⑤ · 안전한 링크`, async () => {
    await open("/brainy-today/cw/index.html#b/t1", w);
    await waitFor(`${ROW(1)} && !/불러오는 중/.test(${ROW(1)}.textContent)`, 10000, "W1 🔎 칸 (불러온 뒤)");
    let r = await ev(READ(ROW(1)));
    ok(!r.open, "처음부터 펼쳐져 있음");
    ok(/이 대본이 나온 길/.test(r.sum) && /영상 3편을 비교해 골랐어요/.test(r.sum), "접힌 줄: " + r.sum);
    ok(r.sh >= 44, "누를 곳 높이 " + r.sh);
    await ev(`(${ROW(1)}).open = true; true`); await sleep(150);
    r = await ev(READ(ROW(1)));
    ok(r.h5.join("|") === "① 브랜드 · 촬영 콘셉트 · 보는 사람|② 키워드와 고른 이유|③ 찾아본 실제 콘텐츠 · 반응| 무엇을 왜 골랐나|④ 참고에서 가져온 것 → 우리 대본 어디|⑤ 다른 아이디어| 아직 확인 안 된 것", "칸 제목: " + r.h5.join("|"));
    ok(/만들 때 적은 기록/.test(r.body) && /0:00 도입 「누가 먼저 올까\?」/.test(r.body) && /조회 1,234/.test(r.body), "본문: " + r.body.slice(0, 200));
    ok(r.imgs === 0 && !r.xss && /<img src=x/.test(r.body), "이스케이프 안 됨");
    ok(r.links.length === 2 && r.links.every(l => /^https:\/\//.test(l[0]) && l[1] === "_blank" && /noopener/.test(l[2])), "링크: " + JSON.stringify(r.links));
    ok(/나쁜 링크 영상/.test(r.body), "나쁜 링크 제목이 사라짐");
    const linked = await ev(READ(ROW(4)));
    ok(linked && !linked.open && linked.sum === r.sum, "제작 편에 연결된 대본 근거가 없음");
    ok(!await ev(`document.querySelector('[data-scf$="|${W}4"]') !== null`), "제작 편에 컨펌 버튼이 다시 생김");
    if (w === 1280) cwBody = r.body;
    await ev(`window.dispatchEvent(new HashChangeEvent("hashchange")); true`); await sleep(300);   // 다시 그려도 펼친 채
    ok((await ev(READ(ROW(1)))).open, "다시 그리니 접힘");
    const r2 = await ev(READ(ROW(2)));
    ok(r2 && /아직 기록 없음/.test(r2.sum) && !r2.open, "why 없는 대본: " + (r2 && r2.sum));
    ok((await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`)), "가로 넘침");
    noErrors();
  });
  await test(`${w} 2 관제 #now — 내 차례에도 같은 칸`, async () => {
    await open("/brainy-today/cw/index.html#now/t1", w);
    await waitFor(`${ROW(1)} && !/불러오는 중/.test(${ROW(1)}.textContent)`, 10000, "내 차례 W1 🔎 칸");
    const r = await ev(READ(ROW(1)));
    ok(!r.open && /영상 3편을 비교해/.test(r.sum), "내 차례 칸: " + r.sum);
    noErrors();
  });
}
await test("3 관제 — 기획 앱 자료를 못 읽으면 「못 불러왔어요」 (컨펌 줄은 그대로)", async () => {
  await open("/brainy-today/cw/index.html#b/t1", 1280);
  await waitFor(`${ROW(1)} && !/불러오는 중/.test(${ROW(1)}.textContent)`, 10000, "W1 칸");
  await ev(`Object.keys(SWHY).forEach(k => delete SWHY[k]); BRAINY.fetch = () => Promise.reject(new Error("꾸민 실패")); safeRender(); true`);
  await waitFor(`/못 불러왔어요/.test((${ROW(1)} || {}).textContent || "")`, 5000, "못 불러왔어요");
  ok(await ev(`document.querySelectorAll("[data-scf^='t1|1|']").length === 3`), "컨펌 단추가 사라짐");
  noErrors();
});
for (const w of [1280, 390]) {
  await test(`${w} 4 기획 앱 대본 카드 — 같은 칸 · 같은 글`, async () => {
    await open(`/content-plan/index.html?b=t1#script`, w);
    const D = `document.querySelector('#view [data-sk="${W}1"] details.swhy')`;
    await waitFor(D, 10000, "기획 앱 W1 🔎 칸");
    let r = await ev(READ(D));
    ok(!r.open && /영상 3편을 비교해 골랐어요/.test(r.sum) && r.sh >= 44, "접힌 줄: " + r.sum + " h=" + r.sh);
    await ev(`(${D}).open = true; true`); await sleep(150);
    r = await ev(READ(D));
    ok(r.body === cwBody, "관제 앱과 글이 다름\n  기획: " + r.body.slice(0, 160) + "\n  관제: " + cwBody.slice(0, 160));
    ok(r.imgs === 0 && !r.xss && r.links.length === 2, "이스케이프 · 링크");
    await ev(`render(); true`); await sleep(200);
    ok((await ev(READ(D))).open, "다시 그리니 접힘");
    await ev(`scSelect(${JSON.stringify(W + "2")}); true`); await sleep(150);   // 2026-12-25 한 편씩 — 둘째 대본을 골라 본다
    const r2 = await ev(READ(`document.querySelector('#view [data-sk="${W}2"] details.swhy')`));
    ok(r2 && /아직 기록 없음/.test(r2.sum), "why 없는 카드");
    ok((await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`)), "가로 넘침");
    noErrors();
  });
}

server.close(); chrome.close && chrome.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
