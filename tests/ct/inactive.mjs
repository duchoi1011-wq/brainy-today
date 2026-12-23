#!/usr/bin/env node
/* 브랜드 비활성(ct.set/<브랜드>.inactive) — 콘텐츠 기획 + 콘텐츠 관제를 조립본 그대로 머리 없는 Chrome 으로 (2026-12-23 동욱 「애영할매는 비활성화 버튼만들어서 비활성화 해도되」).
   서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만(실제 브랜드 이름 · 설정 아님).   돌리기: python3 build.py && node tests/ct/inactive.mjs
   기획 1 브랜드 칸 「활성/비활성」 목록 → 비활성화 = 서버 inactive true · confirm · pin · 다른 칸 그대로 · 칩 「비활성」 · 되돌리기
        2 새로고침 · ?b=<비활성>#refpage / #script 그대로 열림 · 대본 자료 보임 · 월요일 초안 경고 대신 비활성 안내
        3 🚀 자동 진행 · 공감 댓글 🚀 막힘(서버 autoReq 없음 · 알림) · 단추 막힘 표시
        4 ?b= 없이 열면(기억한 브랜드가 비활성이어도) 활성 브랜드가 기본
        5 그 사이 다른 기기가 바꾼 칸도 지키며 다시 활성화(inactive false) · 저장 실패면 그대로
   관제 6 비활성 채널은 칩 숫자 · 「다른 채널에서 나를 기다림」 · 내 차례 수에서 빠지고 「비활성」 표시
        7 #b/<비활성> · #now/<비활성> — 자료 · 컨펌 단추 그대로 + 비활성 안내 · 월요일 초안 경고 없음
        8 ct.set 을 못 읽으면 b.plan.inactive 로 · ct.set 이 있으면 ct.set 이 먼저 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();

const brand = (id, name, order) => ({ id, name, handle: "@" + id, order, one: "꾸민 한 줄", target: "꾸민 타깃",
  identity: { axes: ["축가"], pillars: [], needs: ["꾸민 욕구"] }, products: [{ name: "상품1", what: "꾸민 상품", share: 5 }],
  roles: [{ name: "풀링", what: "모으기" }], stages: [{ name: "궁금", what: "왜?" }], concepts: [{ id: "c1", title: "관찰 다큐", dir: "방향", shoot: "촬영", refs: [], on: true }], profileAt: iso(-86400000) });
const KW = { updatedAt: iso(-3600000), seeds: [{ word: "가단어", at: iso(-3600000) }], items: [{ kw: "가단어 연관", kind: "정체성", total: 500, seed: ["가단어"], comp: "낮음" }] };
const SCR = { updatedAt: iso(-3600000), weekly: { week: "2026-11-30", n: 3, at: "2026-11-30T08:00:00+09:00" },
  items: [{ id: "x1", rec: "x1", title: "꾸민 비활성 대본", status: "컨펌 대기", summary: "꾸민 요약", script: "꾸민 대본 줄" }] };
const SET1 = { seeds: [{ kind: "정체성", word: "가단어" }], pin: { "가단어 연관": 1 }, updatedAt: iso(-3600000) };
const SET2 = { seeds: [{ kind: "정체성", word: "가단어" }], pin: { "가단어 연관": 1 }, confirm: { x1: { at: "2026-12-01T00:00:00Z", title: "꾸민 비활성 대본" } }, autoOpt: { upto: "script", n: 2 }, updatedAt: iso(-3600000) };
const CT = { "ct.data/t1": brand("t1", "시험 활성", 2), "ct.data/t1.kw": KW, "ct.set/t1": SET1,
  "ct.data/t2": brand("t2", "시험 쉼", 1), "ct.data/t2.kw": KW, "ct.data/t2.script": SCR, "ct.set/t2": SET2 };

/* 관제 — t1 활성(대본 1편 대기 + 팀 관문 내 확인) · t2(비활성 대상: 관문 내 확인 · 대본 대기 · 월요일 초안 못 만듦) */
const work = (key, title) => ({ key, title, new: true, gates: [{ n: 1, s: "me" }], at: iso(-3600000), log: [], files: [] });
const cwB = (id, name, extra) => Object.assign({ id, name, team: { id, name, state: "도는 중" }, works: [work("w-" + id, "꾸민 편 " + id)], channels: [],
  plan: { at: iso(-60000), scripts: [{ id: "s" + id, key: "s" + id, title: "꾸민 대본 " + id, status: "컨펌 대기", state: "컨펌 대기", conf: "", at: iso(-3600000) }], weekly: { week: "2026-12-21", n: 0, at: iso(-3600000), skipped: "꾸민 이유" } } }, extra || {});
const CW = { at: iso(-5000), home: "t2", brands: [cwB("t2", "시험 쉼"), cwB("t1", "시험 활성")], checks: [], gates: [{ n: 1, name: "기획" }] };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = process.env.CT_LIVE ? "https://duchoi1011-wq.github.io" : `http://127.0.0.1:${server.address().port}`;   /* CT_LIVE=1 — 배포된 판을 가짜 서버로 (실제 자료 안 건드림) */
const chrome = await launch({ width: 390, height: 844 });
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
async function open(path, { w = 390, seed = CT, local = {}, reset = true } = {}) {
  await size(w);
  if (reset) {
    await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
    await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))});
      Object.entries(${JSON.stringify(local)}).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); true`);
  }
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(300);
}
const ctReady = `typeof RAW !== "undefined" && RAW.t1 && RAW.t2 && SETS_LIVE && DB && document.querySelector("#view .card")`;
const srv = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const useBtn = id => `document.querySelector('#brand-use [data-act="brandoff"][data-id="${id}"]')`;
const offSeed = () => Object.assign({}, CT, { "ct.set/t2": Object.assign({}, SET2, { inactive: true }) });

for (const w of [390, 1280]) {
  await test(`${w} 기획 1 브랜드 칸에서 비활성화 → inactive true · 다른 칸 그대로 · 칩 표시 · 되돌리기`, async () => {
    await open("/content-plan/index.html?b=t2#brand", { w });
    await waitFor(ctReady + ` && ${useBtn("t2")}`, 10000, "활성/비활성 목록");
    const before = await ev(`(() => { const c = [...document.querySelectorAll("#view section.card")].find(s => /브랜드 고르기 · 활성\\/비활성/.test(s.textContent)); const b = ${useBtn("t2")}, r = b.getBoundingClientRect();
      return { has: !!c, txt: b.textContent, h: r.height, desc: c && c.querySelector("#brand-use .it-d").textContent, sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth }; })()`);
    ok(before.has && before.txt === "비활성화", "단추: " + before.txt);
    ok(/월요일 대본 초안/.test(before.desc) && /지우지 않아요/.test(before.desc), "설명: " + before.desc);
    if (w < 700) ok(before.h >= 44, "단추 높이 " + before.h);
    ok(before.sw <= before.W, `가로 넘침 ${before.sw}>${before.W}`);
    await ev(`${useBtn("t2")}.click(); true`);
    await waitFor(`(window.__fakeDocs()["ct.set/t2"] || {}).data.inactive === true`, 6000, "서버 inactive true");
    const s = await srv("ct.set/t2");
    ok(s.confirm.x1 && s.pin["가단어 연관"] === 1 && s.autoOpt.n === 2 && s.seeds.length === 1, "다른 칸이 바뀜: " + JSON.stringify(s).slice(0, 200));
    ok(!("inactive" in (await srv("ct.set/t1"))), "다른 브랜드에 씀");
    await waitFor(`/비활성/.test(document.querySelector('#brands [data-brand="t2"]').textContent) && /다시 활성화/.test(${useBtn("t2")}.textContent) && /비활성 브랜드/.test(document.getElementById("view").textContent)`, 4000, "칩 · 목록 · 맨 위 안내");
    ok(/되돌리기/.test(await ev(`document.getElementById("toast").textContent`)), "되돌리기 알림 없음");
    await ev(`document.querySelector("#toast .toast-act").click(); true`);
    await waitFor(`(window.__fakeDocs()["ct.set/t2"] || {}).data.inactive === false`, 6000, "되돌리기 → inactive false");
    ok((await srv("ct.set/t2")).confirm.x1, "되돌리며 컨펌이 사라짐");
    noErrors();
  });
}

await test("기획 2 새로고침 — ?b=<비활성>#refpage · #script 그대로 · 대본 보임 · 월요일 초안은 비활성 안내", async () => {
  await open("/content-plan/index.html?b=t2#refpage", { seed: offSeed() });
  await waitFor(ctReady, 10000, "앱");
  await P.send("Page.reload", {}); await sleep(300);
  await waitFor(ctReady, 10000, "새로고침 뒤 앱");
  let r = await ev(`({ cur, tab, href: location.search + location.hash, chip: document.querySelector('#brands button.on').textContent })`);
  ok(r.cur === "t2" && r.tab === "refpage" && r.href === "?b=t2#refpage", "새로고침 뒤: " + JSON.stringify(r));
  ok(/비활성/.test(r.chip), "칩: " + r.chip);
  await P.send("Page.navigate", { url: BASE + "/content-plan/index.html?b=t2#script" }); await sleep(300);
  await waitFor(ctReady + ` && /꾸민 비활성 대본/.test(document.getElementById("view").textContent)`, 10000, "대본 카드");
  r = await ev(`({ cur, tab, v: document.getElementById("view").textContent })`);
  ok(r.cur === "t2" && r.tab === "script", "대본 칸: " + r.cur + " " + r.tab);
  ok(/비활성 브랜드라 월요일 초안을 만들지 않아요/.test(r.v) && !/2주 넘게 안 돌았어요/.test(r.v), "월요일 안내: " + (r.v.match(/🗓[^]{0,160}/) || [""])[0]);
  noErrors();
});

await test("기획 3 비활성 브랜드는 🚀 자동 진행 · 공감 댓글 🚀 이 막힘", async () => {
  await open("/content-plan/index.html?b=t2#sum", { seed: offSeed() });
  await waitFor(ctReady, 10000, "앱");
  const btn = await ev(`(() => { const b = document.querySelector('[data-act="autostart"]'); return b ? { d: b.disabled, t: b.textContent } : null; })()`);
  ok(!btn || (btn.d && /막힘/.test(btn.t)), "🚀 단추: " + JSON.stringify(btn));
  await ev(`autoStart(); true`);
  await waitFor(`/비활성이라 🚀 자동 진행을 막았어요/.test(document.getElementById("toast").textContent)`, 3000, "막힘 알림");
  await ev(`act("lkauto", { dataset: { n: "1" } }); autoStart("search"); true`);
  await sleep(600);
  const s = await srv("ct.set/t2");
  ok(!s.autoReq, "autoReq 가 써짐");
  ok(!Object.keys(await ev(`window.__fakeDocs()`)).some(p => p.indexOf("cmd/") === 0), "맥 명령이 나감");
  noErrors();
});

await test("기획 4 ?b= 없이 열면 기억한 브랜드가 비활성이어도 활성 브랜드가 기본", async () => {
  await open("/content-plan/index.html#script", { seed: offSeed(), local: { "ct.brand": "t2" } });
  await waitFor(ctReady + ` && cur === "t1"`, 10000, "활성 t1 로");
  const r = await ev(`({ href: location.search + location.hash, tab })`);
  ok(r.href === "?b=t1#script" && r.tab === "script", "주소: " + JSON.stringify(r));
  await open("/content-plan/index.html", { seed: offSeed() });   /* 기억 없음 · 비활성 t2 가 order 1 */
  await waitFor(ctReady + ` && cur === "t1"`, 10000, "순서 첫째가 비활성이어도 t1");
  await ev(`document.querySelector('#brands [data-brand="t2"]').click(); true`);
  await waitFor(`cur === "t2" && location.search === "?b=t2"`, 3000, "칩으로는 비활성도 열림");
  noErrors();
});

await test("기획 5 다시 활성화 — 다른 기기가 바꾼 칸도 지킴 · 저장 실패면 그대로", async () => {
  await open("/content-plan/index.html?b=t2#brand", { seed: offSeed() });
  await waitFor(ctReady + ` && ${useBtn("t2")} && /다시 활성화/.test(${useBtn("t2")}.textContent)`, 10000, "다시 활성화 단추");
  await ev(`localStorage.setItem("__fail", JSON.stringify({ update: "ct.set/t2" })); ${useBtn("t2")}.click(); true`);
  await waitFor(`/저장하지 못했어요/.test(document.getElementById("toast").textContent)`, 6000, "실패 알림");
  ok((await srv("ct.set/t2")).inactive === true && await ev(`isOff("t2")`), "실패했는데 바뀜");
  await ev(`localStorage.removeItem("__fail"); window.__fakeRemoteSet("ct.set/t2", Object.assign({}, window.__fakeDocs()["ct.set/t2"].data, { other: "다른 기기" })); true`);
  await sleep(300);
  await ev(`document.querySelector('#view .acts [data-act="brandoff"][data-id="t2"]').click(); true`);   /* 맨 위 안내의 다시 활성화 */
  await waitFor(`(window.__fakeDocs()["ct.set/t2"] || {}).data.inactive === false`, 6000, "inactive false");
  const s = await srv("ct.set/t2");
  ok(s.other === "다른 기기" && s.confirm.x1 && s.pin["가단어 연관"] === 1, "칸이 사라짐: " + JSON.stringify(s).slice(0, 200));
  await waitFor(`!/비활성 브랜드/.test(document.getElementById("view").textContent.slice(0, 400)) && !/비활성/.test(document.querySelector('#brands [data-brand="t2"]').textContent)`, 3000, "안내 · 칩 표시가 걷힘");
  noErrors();
});

const cwSeed = (off, planOff) => { const cw = JSON.parse(JSON.stringify(CW)); if (planOff) cw.brands[0].plan.inactive = true;
  const s = { "cw.data/main": cw, "cw.data/alive": { at: iso(-5000) }, "ct.data/t1": CT["ct.data/t1"], "ct.data/t2": CT["ct.data/t2"], "ct.set/t1": SET1 };
  if (off !== null) s["ct.set/t2"] = Object.assign({}, SET2, { inactive: off }); return s; };
const chipT = `Object.fromEntries([...document.querySelectorAll("#bchips .bc:not(.all)")].map(a => [a.getAttribute("href"), a.textContent.replace(/\\s+/g, " ").trim()]))`;

for (const w of [1280, 390]) {
  await test(`${w} 관제 6 비활성 채널은 숫자 · 다른 채널 알림에서 빠지고 「비활성」 표시`, async () => {
    await open("/brainy-today/cw/index.html#now/t1", { w, seed: cwSeed(true) });
    await waitFor(`/비활성/.test((document.querySelector('#bchips a[href="#now/t2"]') || {}).textContent || "")`, 10000, "t2 칩 비활성");
    const r = await ev(`({ chips: ${chipT}, all: [...document.querySelectorAll("section.card")].find(s => /전체 채널 한눈에/.test(s.textContent))?.textContent.replace(/\\s+/g, " ") || "", sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth })`);
    ok(!/\d/.test(r.chips["#now/t2"].replace("시험 쉼", "")), "비활성 칩에 숫자: " + r.chips["#now/t2"]);
    ok(/1/.test(r.chips["#now/t1"]), "활성 칩 숫자 없음: " + r.chips["#now/t1"]);
    ok(!/시험 쉼/.test(r.all) && /다른 채널에서 나를 기다리는 것은 없어요/.test(r.all) && /1\s*내 차례/.test(r.all), "한눈에: " + r.all.slice(0, 300));
    ok(r.sw <= r.W, `가로 넘침 ${r.sw}>${r.W}`);
    await open("/brainy-today/cw/index.html#now", { w, seed: cwSeed(true) });   /* 기본 채널(home=t2)은 비활성이라 활성 t1 */
    await waitFor(`document.querySelector('#bchips a.on')`, 10000, "고른 칩");
    ok(/시험 활성/.test(await ev(`document.querySelector('#bchips a.on').textContent`)), "기본 채널이 비활성");
    noErrors();
  });
}

await test("관제 7 #b · #now 비활성 채널 — 자료 · 컨펌 그대로 + 안내 · 월요일 경고 없음", async () => {
  await open("/brainy-today/cw/index.html#b/t2", { w: 1280, seed: cwSeed(true) });
  await waitFor(`/비활성 채널/.test(document.getElementById("view")?.textContent || document.body.textContent)`, 10000, "비활성 안내");
  let t = await ev(`document.body.textContent.replace(/\\s+/g, " ")`);
  ok(/꾸민 대본 t2/.test(t) && /꾸민 편 t2/.test(t), "자료가 안 보임");
  ok(!/월요일 초안 못 만듦/.test(t), "월요일 경고가 보임");
  ok(await ev(`!!document.querySelector('[data-scf="t2|1|st2"]')`), "컨펌 단추 없음");
  ok(/content-plan\/\?b=t2#brand/.test(await ev(`[...document.querySelectorAll("a")].find(a => /다시 활성화/.test(a.textContent))?.href || ""`)), "다시 활성화 링크");
  await open("/brainy-today/cw/index.html#now/t2", { w: 1280, seed: cwSeed(true) });
  await waitFor(`/비활성 채널/.test(document.body.textContent) && /내가 확인할 것 · 1/.test(document.body.textContent)`, 10000, "그 채널 화면은 카드 그대로");
  t = await ev(`document.querySelector('#tabbar a[data-v="now"]').textContent`);
  ok(!/\d/.test(t), "내 차례 탭 숫자: " + t);
  noErrors();
});

await test("관제 8 ct.set 이 없으면 plan.inactive · ct.set 이 있으면 ct.set 먼저", async () => {
  await open("/brainy-today/cw/index.html#now/t1", { w: 1280, seed: cwSeed(null, true) });
  await waitFor(`/비활성/.test((document.querySelector('#bchips a[href="#now/t2"]') || {}).textContent || "")`, 10000, "plan.inactive 로 비활성");
  await open("/brainy-today/cw/index.html#now/t1", { w: 1280, seed: cwSeed(false, true) });
  await waitFor(`document.querySelector('#bchips a[href="#now/t2"]') && /1/.test(document.querySelector('#bchips a[href="#now/t2"]').textContent)`, 10000, "ct.set false 가 먼저 — 활성 · 숫자 보임");
  ok(!/비활성/.test(await ev(`document.querySelector('#bchips a[href="#now/t2"]').textContent`)), "ct.set false 인데 비활성");
  noErrors();
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
server.close(); chrome.close && chrome.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
