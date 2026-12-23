#!/usr/bin/env node
/* 🧭 조사 과정 기록 스위치(ct.set/<브랜드>.trace · ct.data/<브랜드>.trace) — 콘텐츠 기획 조립본 그대로 머리 없는 Chrome 으로
   (2026-12-24 동욱 「브랜드 스위치가 있어서 기록 남기게도 하고 안 남기게도 하는 방식」).
   서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/ct/trace.mjs
   1 브랜드 칸 컨셉 바로 아래 스위치 「켜짐」 · 기록 n편 · 44px · 가로 넘침 없음 → 끄기 = 서버 trace false · confirm · pin · 다른 칸 · 다른 브랜드 그대로 · 되돌리기
   2 키워드 · 콘텐츠 · 댓글 · 추천 칸 맨 위 기록 카드 — 단계별 근거 · 검색량은 숫자 있을 때만(없으면 「모름」) · 「📝 대본 보기」 → 대본 카드
   3 끈 브랜드는 지난 기록 그대로 + 「기록 꺼짐」 · 대본이 없는 기록은 「대본 없음」
   4 스위치 · 기록 없는 브랜드는 네 칸 예전 그대로(기록 카드 없음) · 스위치 「꺼짐」
   5 대본 카드 「🧭 조사 기록」 → 그 칸 · 그 대본 줄 펼침 */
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
  roles: [{ name: "풀링", what: "모으기" }], stages: [{ name: "궁금", what: "왜?" }], concepts: [{ id: "c1", title: "근거 콘셉트", dir: "방향", shoot: "촬영", refs: [], on: true }], profileAt: iso(-86400000) });
const KW = { updatedAt: iso(-3600000), seeds: [{ word: "가단어", at: iso(-3600000) }], items: [{ kw: "가단어 연관", kind: "정체성", total: 500, seed: ["가단어"], comp: "낮음" }] };
const SCR = { updatedAt: iso(-3600000), weekly: { week: "2026-12-21", n: 2, at: "2026-12-22T08:00:00+09:00" },
  items: [{ id: "W20261221-1", rec: "W20261221-1", from: "주간 자동 초안", concept: "근거 콘셉트", title: "꾸민 대본 하나", status: "컨펌 대기", summary: "꾸민 요약", script: "꾸민 대본 줄" },
          { id: "W20261221-2", rec: "W20261221-2", from: "주간 자동 초안", concept: "근거 콘셉트", title: "꾸민 대본 둘", status: "컨펌 대기", summary: "꾸민 요약 둘", script: "꾸민 줄 둘" }] };
const VA = "https://www.youtube.com/watch?v=aaaaaaaaaaa", VB = "https://www.youtube.com/watch?v=bbbbbbbbbbb";
const rec = (key, title, kw, vol) => ({ key, title, from: "주간 자동 초안", concept: "근거 콘셉트", made: "2026-12-22T08:00:00+09:00", at: "2026-12-24T01:00:00+09:00", how: "소급",
  kw: { axis: "꾸민 축", seeds: [kw, "옆 후보"], keyword: kw, reason: "꾸민 이유 — 같은 질문 영상 반응이 큼", vol },
  content: [{ title: "꾸민 영상 A", url: VA, ch: "꾸민 채널", n: "조회 3만 (12/23 잰 값)", use: "pick", why: "질문이 같음" }, { title: "꾸민 영상 B", url: VB, use: "skip", why: "주제가 다름" }],
  cmts: [{ url: VA, text: "꾸민 댓글 하나", signal: "좋아요 34" }, { url: VA, text: "꾸민 댓글 둘", signal: "비슷한 말 3개 반복" }],
  rec: { material: "꾸민 반응 소재", concept: "근거 콘셉트" } });
const TRACE = { updatedAt: iso(-60000), items: [rec("W20261221-1", "꾸민 대본 하나", "꾸민 키워드", null), rec("W20261221-2", "꾸민 대본 둘", "숫자 키워드", { n: 1234, at: "2026-12-20", src: "키워드.json (naver)" }),
  rec("W20261214-9", "지운 대본", "옛 키워드", null)] };
const SET2 = { seeds: [{ kind: "정체성", word: "가단어" }], pin: { "가단어 연관": 1 }, confirm: { "W20261221-1": { at: "2026-12-23T00:00:00Z", title: "꾸민 대본 하나" } }, trace: true, autoOpt: { upto: "script", n: 2 }, updatedAt: iso(-3600000) };
const SET1 = { seeds: [{ kind: "정체성", word: "가단어" }], pin: { "가단어 연관": 1 }, updatedAt: iso(-3600000) };
const CT = { "ct.data/t1": brand("t1", "시험 보통", 2), "ct.data/t1.kw": KW, "ct.data/t1.script": SCR, "ct.set/t1": SET1,
  "ct.data/t2": brand("t2", "시험 기록", 1), "ct.data/t2.kw": KW, "ct.data/t2.script": SCR, "ct.data/t2.trace": TRACE, "ct.set/t2": SET2 };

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
async function open(path, { w = 390, seed = CT } = {}) {
  await size(w);
  await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))}); true`);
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
const sw = `document.querySelector('#trace-sw [data-act="tracesw"]')`;
const card = `document.querySelector("#view section.trc")`;
const fit = `({ sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth })`;

for (const w of [390, 1280]) {
  await test(`${w} 1 브랜드 칸 컨셉 바로 아래 스위치 · 끄기 = 서버 trace false · 다른 칸 그대로 · 되돌리기`, async () => {
    await open("/content-plan/index.html?b=t2#brand", { w });
    await waitFor(ctReady + ` && ${sw}`, 10000, "스위치");
    const r = await ev(`(() => { const b = ${sw}, c = document.getElementById("trace-sw"), sections = [...document.querySelectorAll("#view section.card")];
      return { t: b.textContent, aria: b.getAttribute("aria-checked"), role: b.getAttribute("role"), h: b.getBoundingClientRect().height, txt: c.textContent, first: sections.indexOf(c), ...${fit} }; })()`);
    ok(r.t === "켜짐" && r.aria === "true" && r.role === "switch", "스위치: " + JSON.stringify(r).slice(0, 200));
    ok(/지금 기록 3편/.test(r.txt) && /키워드 · 콘텐츠 · 댓글 · 추천/.test(r.txt), "설명: " + r.txt.slice(0, 200));
    ok(r.first === 1 && /컨셉/.test(await ev(`document.querySelector("#view section.card").textContent`)), "컨셉 칸 바로 아래가 아님: " + r.first);
    if (w < 700) ok(r.h >= 44, "단추 높이 " + r.h);
    ok(r.sw <= r.W, `가로 넘침 ${r.sw}>${r.W}`);
    await ev(`${sw}.click(); true`);
    await waitFor(`(window.__fakeDocs()["ct.set/t2"] || {}).data.trace === false`, 6000, "서버 trace false");
    const s = await srv("ct.set/t2");
    ok(s.confirm["W20261221-1"] && s.pin["가단어 연관"] === 1 && s.autoOpt.n === 2 && s.seeds.length === 1 && !("inactive" in s), "다른 칸이 바뀜: " + JSON.stringify(s).slice(0, 200));
    ok(!("trace" in (await srv("ct.set/t1"))), "다른 브랜드에 씀");
    ok(JSON.stringify(await srv("ct.data/t2.trace")) === JSON.stringify(TRACE), "끄기가 지난 기록을 건드림");
    await waitFor(`${sw}.textContent === "꺼짐" && ${sw}.getAttribute("aria-checked") === "false"`, 4000, "꺼짐 표시");
    ok(/되돌리기/.test(await ev(`document.getElementById("toast").textContent`)) && /지난 기록은 그대로/.test(await ev(`document.getElementById("toast").textContent`)), "알림");
    await ev(`document.querySelector("#toast .toast-act").click(); true`);
    await waitFor(`(window.__fakeDocs()["ct.set/t2"] || {}).data.trace === true`, 6000, "되돌리기 → trace true");
    ok((await srv("ct.set/t2")).confirm["W20261221-1"], "되돌리며 컨펌이 사라짐");
    noErrors();
  });
}

for (const w of [390, 1280]) {
  await test(`${w} 2 네 칸 맨 위 기록 카드 — 단계별 근거 · 검색량 숫자/모름 · 대본 보기`, async () => {
    const want = {
      kw: [/「꾸민 키워드」 · 검색량 모름/, /「숫자 키워드」 · 검색량 1,234/],
      ref: [/찾아본 콘텐츠 2개 · 고름 1/],
      cmt: [/실제 댓글 반응 2개/],
      rec: [/소재 → 🧭 근거 콘셉트/] };
    for (const st of ["kw", "ref", "cmt", "rec"]) {
      await open(`/content-plan/index.html?b=t2#${st}`, { w });
      await waitFor(ctReady + ` && ${card}`, 10000, st + " 기록 카드");
      const r = await ev(`(() => { const c = ${card}, first = document.querySelector("#view section.card"); return { t: c.textContent, top: first === c, rows: c.querySelectorAll("[data-trk]").length, ...${fit} }; })()`);
      ok(r.top && r.rows === 3 && /3편 · 기록 켬/.test(r.t), st + " 카드: " + r.t.slice(0, 160));
      for (const re of want[st]) ok(re.test(r.t), st + " 요약 없음 " + re + " · " + r.t.slice(0, 300));
      ok(r.sw <= r.W, `${st} 가로 넘침 ${r.sw}>${r.W}`);
      await ev(`document.querySelector('[data-wbox="trc|W20261221-1"]>summary').click(); true`);
      await waitFor(`document.querySelector('[data-wbox="trc|W20261221-1"]').open`, 3000, st + " 펼침");
      const b = await ev(`document.querySelector('[data-wbox="trc|W20261221-1"] .wbody').textContent`);
      if (st === "kw") ok(/★ 꾸민 키워드/.test(b) && /꾸민 축/.test(b) && /꾸민 이유/.test(b) && /숫자가 없어요/.test(b), "키워드 근거: " + b);
      if (st === "ref") ok(/고름/.test(b) && /꾸민 영상 A/.test(b) && /조회 3만/.test(b) && /안 씀/.test(b) && await ev(`!!document.querySelector('[data-wbox="trc|W20261221-1"] a[href="${VA}"]')`), "콘텐츠 근거: " + b);
      if (st === "cmt") ok(/꾸민 댓글 하나/.test(b) && /좋아요 34/.test(b) && /반복/.test(b), "댓글 근거: " + b);
      if (st === "rec") ok(/꾸민 반응 소재/.test(b) && /주간 자동 초안/.test(b), "추천 근거: " + b);
      const gone = await ev(`document.querySelector('[data-trk="W20261214-9"]').textContent`);
      ok(/대본 없음/.test(gone) && !(await ev(`!!document.querySelector('[data-trk="W20261214-9"] [data-act="scgo"]')`)), st + " 대본 없는 기록: " + gone);
      if (w < 700) ok(await ev(`[...document.querySelectorAll("#view .trc [data-act=scgo], #view .trc summary")].every(x => x.getBoundingClientRect().height >= 44)`), st + " 누르는 곳 44px 미만");
    }
    await ev(`document.querySelector('[data-trk="W20261221-2"] [data-act="scgo"]').click(); true`);
    await waitFor(`tab === "script" && document.querySelector('#view [data-sk="W20261221-2"].scjump')`, 6000, "대본 카드로 이동 · 표시");
    ok((await ev(`cur`)) === "t2", "브랜드가 바뀜");
    noErrors();
  });
}

await test("3 끈 브랜드 — 지난 기록 그대로 + 기록 꺼짐 안내", async () => {
  const seed = Object.assign({}, CT, { "ct.set/t2": Object.assign({}, SET2, { trace: false }) });
  await open("/content-plan/index.html?b=t2#cmt", { seed });
  await waitFor(ctReady + ` && ${card}`, 10000, "기록 카드");
  const t = await ev(`${card}.textContent`);
  ok(/3편 · 기록 꺼짐/.test(t) && /이후 새 대본은 여기 안 남아요/.test(t) && /꾸민 대본 하나/.test(t), "꺼진 카드: " + t.slice(0, 200));
  await P.send("Page.navigate", { url: BASE + "/content-plan/index.html?b=t2#brand" }); await sleep(300);
  await waitFor(ctReady + ` && ${sw}`, 10000, "스위치");
  ok((await ev(`${sw}.textContent`)) === "꺼짐" && /지금 기록 3편/.test(await ev(`document.getElementById("trace-sw").textContent`)), "꺼진 스위치 · 기록 수");
  noErrors();
});

await test("4 스위치 · 기록 없는 브랜드 — 네 칸 예전 그대로 · 스위치 꺼짐", async () => {
  for (const st of ["kw", "ref", "cmt", "rec"]) {
    await open(`/content-plan/index.html?b=t1#${st}`);
    await waitFor(`typeof RAW !== "undefined" && RAW.t1 && RAW.t2 && SETS_LIVE && DB && cur === "t1" && tab === "${st}" && document.querySelector("#view .subnav")`, 10000, "t1 " + st);
    await sleep(200);
    ok(!(await ev(`!!${card}`)), st + " 에 기록 카드가 보임");
  }
  await P.send("Page.navigate", { url: BASE + "/content-plan/index.html?b=t1#brand" }); await sleep(300);
  await waitFor(ctReady + ` && ${sw}`, 10000, "스위치");
  ok((await ev(`${sw}.textContent`)) === "꺼짐" && /지금 기록 0편/.test(await ev(`document.getElementById("trace-sw").textContent`)), "t1 스위치");
  await open("/content-plan/index.html?b=t1#script");
  await waitFor(ctReady + ` && document.querySelector('#view [data-sk="W20261221-1"]')`, 10000, "t1 대본");
  ok(!(await ev(`!!document.querySelector("#view .trc-back")`)), "기록 없는 브랜드 대본에 조사 기록 단추");
  noErrors();
});

for (const w of [390, 1280]) {
  await test(`${w} 5 대본 카드 「🧭 조사 기록」 → 그 칸 · 그 대본 줄 펼침`, async () => {
    await open("/content-plan/index.html?b=t2#script", { w });
    await waitFor(ctReady + ` && document.querySelector('#view [data-sk="W20261221-2"] .trc-back')`, 10000, "대본 카드 조사 기록 줄");
    const n = await ev(`document.querySelectorAll('#view [data-sk="W20261221-2"] .trc-back [data-act="trgo"]').length`);
    ok(n === 4, "네 칸 단추 " + n);
    if (w < 700) ok(await ev(`[...document.querySelectorAll('#view .trc-back .btn')].every(x => x.getBoundingClientRect().height >= 44)`), "단추 44px 미만");
    await ev(`document.querySelector('#view [data-sk="W20261221-2"] [data-act="trgo"][data-to="cmt"]').click(); true`);
    await waitFor(`tab === "cmt" && document.querySelector('[data-wbox="trc|W20261221-2"]').open && !document.querySelector('[data-wbox="trc|W20261221-1"]').open`, 4000, "댓글 칸 · 그 줄만 펼침");
    const r = await ev(`(() => { const el = document.querySelector('[data-trk="W20261221-2"]'), r = el.getBoundingClientRect(); return { top: r.top, H: innerHeight, hash: location.hash, cur }; })()`);
    ok(r.top >= 0 && r.top < r.H && r.hash === "#cmt" && r.cur === "t2", "화면 안에 그 줄: " + JSON.stringify(r));
    noErrors();
  });
}

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
server.close(); chrome.close && chrome.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
