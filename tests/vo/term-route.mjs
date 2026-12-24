#!/usr/bin/env node
/* 단어 주소로 바로 열기 회귀 확인 (2026-12-25) — ../vocab/#list?term=<encodeURIComponent(말)> · #list?area=learn
   조립한 vocab/index.html 을 머리 없는 Chrome 으로 연다. 서버(Supabase)만 가짜(tests/px/fake-supabase.js) · 꾸민 단어만 · 바깥 연결 없음.
   돌리기: python3 build.py && node tests/vo/term-route.mjs        (한 가지만: node tests/vo/term-route.mjs 3)
   검수 1 직전에 스킬 단어장을 골라 둔 기기 — 학습 단어장 전체에서 그 말 · 펼친 뜻 · 고른 단어장 기억은 그대로
        2 다른 단어장(스킬)에만 있는 말 · 「A · B」 조각 · 여러 단어장에 있으면 학습 단어장
        3 같은 문서에서 분야 칩 · 검색어가 걸린 채 다른 단어 주소로 · 뒤로 가기 · area=learn · 일반 #list
        4 첫 자료가 늦게 옴 — 기다렸다 펼침 · 그새 검색어를 바꾸면 건드리지 않음
        5 검색어 바꾸기 · 지우기 뒤 자료가 다시 와도 주소 단어로 되돌리지 않음
        6 악성 · 깨진 주소 — 글로만 보이고 예외 없음
        7 일반 #list 와 옛 ?word= 주소
        8 펼친 뒤 서버 자료가 늦게 옴 — 마지막 자료까지는 더 맞는 줄로 옮김 · 접기 · 단어장 바꾸기 뒤엔 그대로
        9 기기에만 저장(local) 두 길(window.claude 없음 · db 없음) — 이 기기에만 올린 말도 펼침
   단어는 모두 꾸민 예시다 — 실제 단어장 단어를 넣지 않는다 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const DOMKEY = "chewha-vocab-domain";
const W = { hook: "꾸민 훅 말", skill: "꾸민 스킬 말", both: "꾸민 겹친 말", tokB: "꾸민 뒷말", other: "꾸민 다른 말" };
const SEED = {
  "vo.data/main": { terms: [
    { id: "ex-hook", cat: "편집·구성", term: W.hook, def: "꾸민 뜻 — 주소로 바로 열려야 하는 말", ep: "" },
    { id: "ex-other", cat: "촬영", term: W.other, def: "꾸민 뜻 — 두 번째로 여는 말", ep: "" },
    { id: "ex-near", cat: "촬영", term: W.hook + " 응용", def: "꾸민 뜻 — 이름이 비슷한 말", ep: "" },
    { id: "ex-tok", cat: "촬영", term: "꾸민 앞말 · " + W.tokB, def: "꾸민 뜻 — 두 조각 이름", ep: "" },
    { id: "ex-both-l", cat: "편집·구성", term: W.both, def: "꾸민 뜻 — 학습 단어장 쪽", ep: "" },
    { id: "sk-1", cat: "스킬", dom: "스킬", term: W.skill, def: "꾸민 뜻 — 스킬 단어장에만", ep: "" },
    { id: "sk-2", cat: "스킬", dom: "스킬", term: W.both, def: "꾸민 뜻 — 스킬 쪽", ep: "" },
    { id: "sk-3", cat: "스킬", dom: "스킬", term: "꾸민 스킬 둘", def: "꾸민 뜻", ep: "" },
    ...Array.from({ length: 24 }, (_, i) => ({ id: `fill-${i}`, cat: i % 2 ? "촬영" : "편집·구성", term: `꾸민 채움 ${i + 1}`, def: `목록이 길어지도록 넣은 꾸민 뜻 ${i + 1}`, ep: "" }))
  ], pairs: [], foreign: [{ id: "fr-1", cat: "영어 단어", dom: "외국어 단어장", term: "sample word", def: "꾸민 외국어 뜻" }] }
};

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
const P = await openPage(chrome.port);
const logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` });
/* 기기에만 저장 흉내 — localStorage "__local" = "none"(window.claude 없음) · "nodb"(db 를 못 받음).
   단어장 init() 이 읽을 때만 바꿔 보인다 — 받침 · AI 고르기 같은 공통 부품은 진짜 window.claude 를 그대로 쓴다 */
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { let k = ""; try { k = localStorage.getItem("__local") || ""; } catch (e) {}
  if (!k) return; let real;
  Object.defineProperty(window, "claude", { configurable: true, set: v => { real = v; }, get: () => {
    if (!/\\binit\\b/.test(new Error().stack || "")) return real;
    return k === "nodb" ? { use: n => n === "db" ? Promise.resolve(null) : real ? real.use(n) : Promise.resolve(null) } : undefined;
  } }); })();` });
await P.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

const ev = (x) => P.evaluate(x);
const J = JSON.stringify;
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what + " · " + J(await state().catch(() => ({}))));
}
const T = w => "#list?term=" + encodeURIComponent(w);
/* 새 기기처럼 지우고, 고른 단어장(dom) · 늦추기(lat ms)를 넣은 뒤 연다. path 는 "index.html?…#…" 꼴 */
async function open(path, { dom = "", lat = 0, wait = true, local = "", add = null } = {}) {
  await P.send("Page.navigate", { url: BASE + "/vocab/version.txt" }); await sleep(200);
  await ev(`localStorage.clear(), sessionStorage.clear(), ${dom ? `localStorage.setItem(${J(DOMKEY)}, ${J(dom)}),` : ""} ${lat ? `localStorage.setItem("__lat", "${lat}"),` : ""}
    ${local ? `localStorage.setItem("__local", ${J(local)}),` : ""} ${add ? `localStorage.setItem("chewha-vocab-add-v1", ${J(J(add))}),` : ""} true`);
  await P.send("Page.navigate", { url: BASE + "/vocab/" + path }); await sleep(300);
  if (wait) await waitFor(`typeof mode !== "undefined" && mode === "db" && ALL.length > 5`, 12000, "단어장 연결");
}
const state = () => ev(`({ dom: S.domain, cat: S.listCat, q: S.listQ, detail: S.detail, saved: localStorage.getItem(${J(DOMKEY)}), hash: location.hash,
  h3: document.querySelector("#detail h3")?.textContent || "", det: document.querySelector("#detail")?.innerText || "",
  first: document.querySelector("#listOut .pick .t b")?.textContent || "", input: document.getElementById("listQ")?.value,
  tab: document.querySelector("#dom button.on")?.textContent || "", rows: document.querySelectorAll("#listOut .pick").length,
  chip: document.querySelector('.chips [data-listcat].on')?.dataset.listcat || "" })`);
const results = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); ok(!logs.length, "콘솔 오류: " + logs.slice(0, 3).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };
const opened = async (term, dom) => {
  await waitFor(`document.querySelector("#detail h3")?.textContent === ${J(term)}`, 6000, "펼친 " + term);
  const s = await state();
  ok(s.dom === dom && s.cat === "all" && s.q === term && s.input === term, "단어장 · 칩 · 검색어: " + J(s));
  ok(s.first === term, "찾은 말이 맨 위가 아님: " + s.first);
  ok(s.tab.startsWith(dom) || dom === "외국어 단어장", "단어장 칸 표시: " + s.tab);
  return s;
};

await test(1, "직전에 스킬 단어장을 고른 기기에서 #list?term= — 학습 단어장 전체에서 그 말과 뜻, 고른 단어장 기억은 그대로", async () => {
  await open("index.html" + T(W.hook), { dom: "스킬" });
  const s = await opened(W.hook, "학습 단어장");
  ok(/주소로 바로 열려야 하는 말/.test(s.det), "펼친 칸에 뜻이 없음: " + s.det.slice(0, 120));
  ok(s.rows === 2, "검색된 줄 수(그 말 + 이름이 비슷한 말): " + s.rows);
  ok(s.saved === "스킬", "고른 단어장 기억을 덮음: " + s.saved);
  ok(s.hash === T(W.hook), "주소가 바뀜: " + s.hash);
  const top = await ev(`document.getElementById("detail").getBoundingClientRect().top`);
  ok(top > 0 && top < 900, "펼친 칸이 화면 밖: " + top);
  /* 새로고침해도 같은 화면 */
  await P.send("Page.reload"); await sleep(300);
  await waitFor(`typeof mode !== "undefined" && mode === "db" && ALL.length > 5`, 12000, "다시 연결");
  await opened(W.hook, "학습 단어장");
  ok(await ev(`localStorage.getItem(${J(DOMKEY)})`) === "스킬", "새로고침 뒤 고른 단어장 기억을 덮음");
});

await test(2, "스킬에만 있는 말 · 「A · B」 조각 · 두 단어장에 다 있는 말", async () => {
  await open("index.html" + T(W.skill), { dom: "외국어 단어장" });
  await opened(W.skill, "스킬");
  ok(await ev(`localStorage.getItem(${J(DOMKEY)})`) === "외국어 단어장", "고른 단어장 기억을 덮음");
  ok(await ev(`document.getElementById("dom").hidden === false`), "외국어에서 넘어온 뒤 단어장 칸이 숨어 있음");
  await ev(`location.hash = ${J(T(W.tokB))}, true`);
  await waitFor(`S.detail === "ex-tok" && document.querySelector("#detail h3")?.textContent.includes(${J(W.tokB)})`, 4000, "조각으로 찾은 말");
  ok((await state()).dom === "학습 단어장", "조각 말 단어장");
  await ev(`location.hash = ${J(T(W.both))}, true`);
  await waitFor(`S.detail === "ex-both-l"`, 4000, "두 단어장에 있으면 학습 단어장 쪽");
});

await test(3, "같은 문서에서 칩 · 검색어가 걸린 채 다른 단어 주소로 · 뒤로 가기 · area=learn · 일반 #list", async () => {
  await open("index.html#list", { dom: "스킬" });
  /* 스킬 단어장 · 분야 칩 · 검색어 */
  await ev(`document.querySelector('[data-dom="학습 단어장"]').click(), true`); await sleep(100);
  await ev(`document.querySelector('[data-listcat="촬영"]').click(), true`); await sleep(100);
  await ev(`(() => { const i = document.getElementById("listQ"); i.value = "없는 말"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await ev(`document.querySelector('[data-dom="스킬"]').click(), true`); await sleep(100);
  await ev(`S.listCat = "스킬"; S.listQ = "없는 말"; render(); true`);
  ok(await ev(`localStorage.getItem(${J(DOMKEY)})`) === "스킬", "직접 누른 단어장은 기억해야 함");
  await ev(`location.hash = ${J(T(W.hook))}, true`);
  await opened(W.hook, "학습 단어장");
  /* 검색 칸에 커서가 있어도 단어장 칸까지 바뀐다 */
  await ev(`document.getElementById("listQ").focus(), true`);
  await ev(`location.hash = ${J(T(W.skill))}, true`);
  await opened(W.skill, "스킬");
  await ev(`location.hash = ${J(T(W.other))}, true`);
  await opened(W.other, "학습 단어장");
  await ev(`history.back(), true`);
  await opened(W.skill, "스킬");
  await ev(`history.back(), true`);
  await opened(W.hook, "학습 단어장");
  await ev(`history.forward(), true`);
  await opened(W.skill, "스킬");
  await ev(`location.hash = "#list?area=learn", true`);
  await waitFor(`S.domain === "학습 단어장" && !document.querySelector("#detail")`, 4000, "area=learn");
  let s = await state();
  ok(s.cat === "all" && s.q === "" && s.input === "" && s.chip === "all" && s.rows === await ev(`TERMS.length`), "area=learn 이 필터 없는 전체가 아님: " + J(s));
  ok(s.saved === "스킬", "area=learn 이 고른 단어장 기억을 덮음: " + s.saved);
  /* 일반 #list — 예전처럼 지금 화면을 그대로 둔다 */
  await ev(`location.hash = ${J(T(W.other))}, true`);
  await opened(W.other, "학습 단어장");
  await ev(`location.hash = "#list", true`); await sleep(250);
  s = await state();
  ok(s.dom === "학습 단어장" && s.q === W.other && s.detail === "ex-other", "일반 #list 에서 화면이 바뀜: " + J(s));
  /* 다른 보기로 갔다 돌아와도 */
  await ev(`location.hash = "#home", true`); await sleep(150);
  await ev(`location.hash = ${J(T(W.skill))}, true`);
  await opened(W.skill, "스킬");
});

await test(4, "첫 자료가 늦게 와도 그 말을 펼치고, 그새 검색어를 바꾸면 건드리지 않는다", async () => {
  await open("index.html" + T(W.skill), { dom: "외국어 단어장", lat: 1500, wait: false });
  await waitFor(`typeof LIST_GO !== "undefined" && document.getElementById("listQ")`, 4000, "앱 뜸");
  let s = await state();
  ok(s.q === W.skill && s.input === W.skill && !s.detail, "자료 오기 전 화면: " + J(s));
  ok(await ev(`!!LIST_GO && ALL.length === 0`), "자료가 벌써 옴 — 늦추기가 안 걸림");
  await waitFor(`S.detail === "sk-1"`, 12000, "늦게 온 자료에서 펼침");
  await opened(W.skill, "스킬");
  ok(await ev(`localStorage.getItem(${J(DOMKEY)})`) === "외국어 단어장", "고른 단어장 기억을 덮음");
  /* 기다리는 동안 검색어를 바꿈 */
  await open("index.html" + T(W.hook), { lat: 1500, wait: false });
  await waitFor(`typeof LIST_GO !== "undefined" && LIST_GO && document.getElementById("listQ")`, 4000, "기다림");
  await ev(`(() => { const i = document.getElementById("listQ"); i.focus(); i.value = "직접 찾는 말"; i.dispatchEvent(new Event("input", { bubbles: true })); i.blur(); return true; })()`);
  await waitFor(`ALL.length > 5 && mode === "db"`, 12000, "자료 옴");
  await sleep(400);
  s = await state();
  ok(s.q === "직접 찾는 말" && s.input === "직접 찾는 말" && !s.detail && !(await ev(`LIST_GO`)), "바꾼 검색어를 덮음: " + J(s));
});

await test(5, "도착한 뒤 검색어를 지우거나 바꿔도, 자료가 다시 와도 주소 단어로 되돌리지 않는다", async () => {
  await open("index.html" + T(W.hook));
  await opened(W.hook, "학습 단어장");
  const typeQ = v => ev(`(() => { const i = document.getElementById("listQ"); i.focus(); i.value = ${J(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await typeQ("");
  let s = await state();
  ok(s.rows === await ev(`Math.min(300, TERMS.length)`), "지운 뒤 전체가 안 보임: " + s.rows);
  await typeQ(W.other);
  await ev(`document.getElementById("listQ").blur(), true`);
  s = await state(); ok(s.first === W.other && s.rows === 1, "바꾼 검색어: " + J(s));
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb"))["vo.data/main"].data; d.terms = d.terms.concat([{ id: "late-1", cat: "촬영", term: "꾸민 늦은 말", def: "꾸민 뜻" }]); window.__fakeRemoteSet("vo.data/main", d); return true; })()`);
  await waitFor(`!!BYID["late-1"]`, 6000, "새 자료");
  await sleep(200);
  s = await state(); ok(s.q === W.other && s.input === W.other, "자료가 다시 오며 검색어를 되돌림: " + J(s));
});

await test(6, "악성 · 깨진 주소는 글로만 보이고 예외가 없다", async () => {
  await open("index.html#list", { dom: "스킬" });
  const bad = [
    "#list?term=" + encodeURIComponent('<img src=x onerror="window.__x=1">'),
    "#list?term=%E0%A4%A",
    "#list?term=%",
    "#list?term=" + encodeURIComponent("\u0000\u200b  \u0007"),
    "#list?term=" + encodeURIComponent("\" onfocus=\"window.__x=2"),
    "#list?term=" + "가".repeat(4000),
    "#list?area=" + encodeURIComponent("../../constructor"),
    "#list?area=__proto__",
    "#list?term=&area=",
    "#list?&&==&term",
  ];
  for (const h of bad) {
    await ev(`location.hash = ${J(h)}, true`); await sleep(150);
    ok(await ev(`!window.__x && !document.querySelector("#view img[src='x']") && !!document.getElementById("listOut")`), "주소가 화면을 깨거나 코드를 돌림: " + h.slice(0, 60));
  }
  ok(await ev(`S.listQ.length <= 120`), "긴 검색어를 자르지 않음");
  await ev(`location.hash = ${J(bad[0])}, true`); await sleep(150);
  ok(await ev(`document.getElementById("listQ").value === '<img src=x onerror="window.__x=1">'`), "악성 글이 글자 그대로 검색 칸에 안 보임");
  ok(await ev(`localStorage.getItem(${J(DOMKEY)}) === "스킬"`), "깨진 주소가 고른 단어장 기억을 덮음");
  /* 빈 주소 · 모르는 area 는 일반 #list 처럼 */
  await ev(`location.hash = "#list", true`); await sleep(100);
  await ev(`document.querySelector('[data-dom="스킬"]').click(), true`); await sleep(100);
  await ev(`location.hash = "#list?area=nope", true`); await sleep(150);
  ok(await ev(`S.domain === "스킬"`), "모르는 area 가 단어장을 바꿈");
});

await test(7, "일반 #list 는 고른 단어장 그대로 · 옛 ?word= 주소도 같은 길(기억은 그대로)", async () => {
  await open("index.html#list", { dom: "스킬" });
  let s = await state();
  ok(s.dom === "스킬" && s.q === "" && !s.detail && s.cat === "all", "일반 #list: " + J(s));
  await open("index.html?word=" + encodeURIComponent(W.hook) + "#list", { dom: "스킬" });
  await opened(W.hook, "학습 단어장");
  ok(await ev(`localStorage.getItem(${J(DOMKEY)})`) === "스킬", "?word= 가 고른 단어장 기억을 덮음");
  await open("index.html?word=" + encodeURIComponent(W.skill) + "#list", { dom: "외국어 단어장" });
  await opened(W.skill, "스킬");
});

/* 서버 자료가 아직 다 안 온 때를 흉내 — 받은 표시만 되돌린다(자료는 그대로) */
const notYet = () => ev(`LIST_MAIN = false, addReady = false, true`);
/* 같은 주소로 다시 오려면 hashchange 가 나야 하므로 일반 #list 를 거친다 */
const goTerm = async w => { await ev(`location.hash = "#list", true`); await sleep(150); await ev(`location.hash = ${J(T(w))}, true`); };
const putAdd = items => ev(`window.__fakeRemoteSet("vo.marks/add", ${J({ items, move: {}, cat: {} })}), true`);
let reN = 0;
const reMain = () => ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb"))["vo.data/main"].data; d.terms = d.terms.concat([{ id: "re-${++reN}", cat: "촬영", term: "꾸민 다시 온 말 ${reN}", def: "꾸민 뜻" }]); window.__fakeRemoteSet("vo.data/main", d); return true; })()`);

await test(8, "펼친 뒤 늦게 온 올린 단어 — 마지막 자료까지는 더 맞는 줄로 옮기고, 접거나 단어장을 바꿨으면 그대로", async () => {
  await open("index.html#list");
  /* 스킬에만 있던 말이 학습 단어장에도 올라옴 → 학습 단어장 쪽으로 */
  await notYet();
  await goTerm(W.skill);
  await opened(W.skill, "스킬");
  ok(await ev(`!!LIST_GO`), "자료가 다 오기 전인데 다시 대조를 멈춤");
  await putAdd([{ id: "add-sk", term: W.skill, def: "꾸민 뜻 — 학습 단어장에 올린 같은 말", cat: "촬영" }]);
  await waitFor(`S.detail === "add-sk"`, 6000, "늦게 온 학습 단어장 쪽으로 옮김");
  await opened(W.skill, "학습 단어장");
  ok(await ev(`!!LIST_GO`), "볼트 단어가 아직인데 다시 대조를 멈춤");
  await reMain();
  await waitFor(`LIST_MAIN && !LIST_GO`, 6000, "마지막 자료 뒤 멈춤");
  ok((await state()).detail === "add-sk", "마지막 자료 뒤 펼친 줄이 바뀜");
  /* 조각으로 찾은 말 → 똑같은 이름이 늦게 오면 그 줄로 */
  await putAdd([]); await waitFor(`!BYID["add-sk"]`, 6000, "올린 단어 비움");
  await notYet();
  await goTerm(W.tokB);
  await waitFor(`S.detail === "ex-tok"`, 4000, "조각으로 찾은 말");
  await putAdd([{ id: "add-tok", term: W.tokB, def: "꾸민 뜻 — 똑같은 이름", cat: "촬영" }]);
  await waitFor(`S.detail === "add-tok"`, 6000, "똑같은 이름으로 옮김");
  await opened(W.tokB, "학습 단어장");
  /* 펼침을 접었으면 늦게 온 자료가 다시 펼치지 않음 */
  await putAdd([]); await waitFor(`!BYID["add-tok"]`, 6000, "올린 단어 비움");
  await notYet();
  await goTerm(W.skill);
  await opened(W.skill, "스킬");
  await ev(`document.querySelector('#listOut .pick[data-detail="sk-1"], #listOut .pick [data-detail="sk-1"]').click(), true`);
  await waitFor(`!S.detail && !document.querySelector("#detail")`, 3000, "접힘");
  await putAdd([{ id: "add-sk", term: W.skill, def: "꾸민 뜻", cat: "촬영" }]);
  await waitFor(`!!BYID["add-sk"]`, 6000, "새 자료");
  await sleep(250);
  let s = await state();
  ok(s.dom === "스킬" && !s.detail && s.q === W.skill && !(await ev(`LIST_GO`)), "접은 뒤 다시 펼치거나 옮김: " + J(s));
  /* 단어장을 직접 바꿨으면 그대로 */
  await putAdd([]); await waitFor(`!BYID["add-sk"]`, 6000, "올린 단어 비움");
  await notYet();
  await goTerm(W.skill);
  await opened(W.skill, "스킬");
  await ev(`document.querySelector('[data-dom="MCP"]').click(), true`); await sleep(100);
  await putAdd([{ id: "add-sk", term: W.skill, def: "꾸민 뜻", cat: "촬영" }]);
  await waitFor(`!!BYID["add-sk"]`, 6000, "새 자료");
  await sleep(250);
  s = await state();
  ok(s.dom === "MCP" && !s.detail && !(await ev(`LIST_GO`)), "고른 단어장을 덮음: " + J(s));
  /* 검색어를 바꿨으면 그대로 */
  await putAdd([]); await waitFor(`!BYID["add-sk"]`, 6000, "올린 단어 비움");
  await notYet();
  await goTerm(W.skill);
  await opened(W.skill, "스킬");
  await ev(`(() => { const i = document.getElementById("listQ"); i.focus(); i.value = "직접"; i.dispatchEvent(new Event("input", { bubbles: true })); i.blur(); return true; })()`);
  await putAdd([{ id: "add-sk", term: W.skill, def: "꾸민 뜻", cat: "촬영" }]);
  await waitFor(`!!BYID["add-sk"]`, 6000, "새 자료");
  await sleep(250);
  s = await state();
  ok(s.dom === "스킬" && s.q === "직접" && s.input === "직접" && !(await ev(`LIST_GO`)), "바꾼 검색어를 덮음: " + J(s));
});

await test(9, "기기에만 저장 두 길 — 이 기기에만 올린 말도 펼친다", async () => {
  const add = { items: [{ id: "my-1", term: "꾸민 기기 말", def: "꾸민 뜻 — 이 기기에만 올린 말", cat: "촬영" }], move: {}, cat: {} };
  for (const local of ["none", "nodb"]) {
    await open("index.html" + T("꾸민 기기 말"), { local, add, dom: "스킬", wait: false });
    await waitFor(`typeof mode !== "undefined" && mode === "local"`, 8000, local + " 기기에만 저장으로 뜸");
    await waitFor(`S.detail === "my-1"`, 4000, local + " 기기 단어 펼침");
    const s = await opened("꾸민 기기 말", "학습 단어장");
    ok(/이 기기에만 올린 말/.test(s.det), local + " 펼친 칸에 뜻이 없음");
    ok(s.saved === "스킬" && !(await ev(`LIST_GO`)), local + " 기억 · 대기: " + J(s));
  }
});

console.log(`\n${results.filter(r => r[2] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[2] === "통과") ? 0 : 1);
