#!/usr/bin/env node
/* 콘텐츠 기획 회귀 확인 — 실제로 조립한 앱(옆 저장소 ../content-plan/index.html)을 머리 없는 Chrome 으로 연다.
   서버(Supabase)만 가짜(tests/px/fake-supabase.js), 앱 · 받침 shim.js 는 그대로. 맥(Claude)이 쓰는 결과는 시험이 가짜로 넣는다.
   바깥 연결 없음 · 돈 드는 호출 없음 · 브랜드 자료는 꾸민 글(볼트 내용 아님).
   돌리기: python3 build.py && node tests/ct/run.mjs        (한 가지만: node tests/ct/run.mjs 3)
   1 🧭 컨셉 칩 한 줄 · 2 여러 개 켜기(서버까지) · 3 ＋ 더하기 · 4 ✕ 하나만 지우기 · 5 🗺 단어 → 키워드 탭 그 씨앗
   6 옛 단어 추천은 「지난 추천」으로 접힘 · 7 추천받기 → cmd(scope · reqAt · 켜진 컨셉) · 8 맥 결과 → 지금 컨셉 기준 · 정체성/욕구/판매 넣기
   9 컨셉이 바뀌면 다시 「지난 추천」 · 10 필러는 접힘(자료 그대로) · 11 한눈에 뜻 · 다음 · 12 💡 설명 모드 켜기 · 기억 · 끄기 · 13 390 폭 가로 넘침 없음 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");   // brainy-today 옆 content-plan 을 /content-plan/ 으로
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain", ".svg": "image/svg+xml" };
const NOW = Date.now(), iso = (ms = 0) => new Date(NOW + ms).toISOString();

const BRAND = { id: "t1", name: "시험 브랜드", handle: "@test", order: 1, one: "꾸민 한 줄 소개", target: "꾸민 타깃",
  identity: { axes: ["축가", "축나"], pillars: [{ id: "A", name: "축가" }, { id: "B", name: "축나" }], needs: ["믿고 고르는 것"] },
  products: [{ name: "상품1", what: "꾸민 상품", share: 5 }], roles: [{ name: "풀링", what: "모으기" }], stages: [{ name: "궁금", what: "왜?" }],
  concepts: [{ id: "c1", title: "관찰 다큐", dir: "방향 하나", shoot: "촬영 하나", refs: [], on: true }, { id: "c2", title: "장바구니", dir: "방향 둘", shoot: "", refs: [], on: false }],
  shootOnly: true, topicBank: [{ n: "1", topic: "꾸민 주제", pillar: "A", product: "상품1" }], sheet: "https://example.invalid/sheet",
  channels: [{ group: "참고", name: "꾸민 채널", url: "https://example.invalid/c" }], profileAt: iso(-86400000) };
const KW = { updatedAt: iso(-3600000), seeds: [{ word: "가단어", at: iso(-3600000) }, { word: "판단어", at: iso(-3600000) }],
  items: [{ kw: "가단어 연관", kind: "정체성", total: 500, seed: ["가단어"], comp: "낮음" }, { kw: "판단어 연관", kind: "상품", product: "상품1", total: 900, seed: ["판단어"], comp: "중간" }] };
const SET = { seeds: [{ kind: "정체성", word: "가단어", axis: "축가" }, { kind: "상품", word: "판단어", product: "상품1" }], pin: {}, updatedAt: iso(-3600000) };
const OLD_REC = { updatedAt: iso(-5 * 86400000), items: [{ product: "상품1", word: "옛판매", volume: 100, why: "옛 이유", recommend: true }] };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
let W = +(process.env.CT_W || 390);
const chrome = await launch({ width: W, height: 844 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Emulation.setDeviceMetricsOverride", { width: W, height: 844, deviceScaleFactor: 1, mobile: W < 600 });
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; }; window.alert = function (m) { (window.__ALERTS = window.__ALERTS || []).push(m); };` });

const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function fresh({ seed = {}, local = {}, tab = "brand" } = {}) {
  await P.send("Page.navigate", { url: BASE + "/content-plan/version.txt" }); await sleep(150);
  const all = Object.assign({ "ct.data/t1": BRAND, "ct.data/t1.kw": KW, "ct.set/t1": SET, "ct.data/t1.wordrec": OLD_REC }, seed);
  await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(all))});
    localStorage.setItem("ct.tab", ${JSON.stringify(JSON.stringify(tab))});
    Object.entries(${JSON.stringify(local)}).forEach(([k, v]) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v))); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + "/content-plan/index.html?b=t1" });
  await waitFor(`typeof RAW !== "undefined" && RAW.t1 && SETS_LIVE && DB && document.querySelector("#view .card")`, 10000, "앱 · 서버 자료 읽힘");
}
const server_ = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const cmds = () => ev(`Object.keys(window.__fakeDocs()).filter(p => p.indexOf("cmd/") === 0).map(p => Object.assign({ path: p }, window.__fakeDocs()[p].data))`);
const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const text = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const noErrors = () => { const bad = logs.filter(l => !/favicon|fonts|BlockedByClient|net::ERR|Failed to load resource/.test(l)); ok(!bad.length, "콘솔 오류: " + bad.slice(0, 3).join(" / ")); };
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && !ONLY.split(",").includes(String(no))) return;
  try { await fn(); results.push([no, name, "통과"]); console.log(`✓ ${no} ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message]); console.log(`✗ ${no} ${name}\n    ${e.message}` + (logs.length ? "\n    콘솔: " + logs.slice(0, 3).join(" / ").slice(0, 600) : "")); }
}
const profile = async () => ((await server_("ct.set/t1")) || {}).profile || {};

await test(1, "🧭 컨셉 칩 한 줄 — 켜짐/꺼짐 · ✕ · ＋ 가 한눈에", async () => {
  await fresh();
  const r = await ev(`(() => { const c = document.querySelector(".card.concept"); return { chips: c.querySelectorAll(".cxc").length, on: [...c.querySelectorAll(".cxc-t")].map(b => b.getAttribute("aria-pressed")), x: c.querySelectorAll(".cxc-x").length, add: !!c.querySelector("[data-act=cxnew]"), head: c.querySelector(".card-h .num").textContent, first: document.querySelector("#view .card") === c }; })()`);
  ok(r.chips === 2 && r.x === 2 && r.add, "칩 2 · ✕ 2 · ＋ " + JSON.stringify(r));
  ok(r.on.join() === "true,false", "켜짐 표시 " + r.on);
  ok(/켜짐 1 \/ 2/.test(r.head), "머리 숫자 " + r.head);
  ok(r.first, "컨셉 칸이 브랜드 탭 맨 위");
  noErrors();
});
await test(2, "칩을 눌러 여러 개 켜기 — 서버 profile 까지 · 초점은 누른 칩에", async () => {
  await fresh();
  await ev(`(() => { const b = document.querySelector('.cxc-t[data-id="c2"]'); b.focus(); b.click(); return true; })()`);   /* 키보드처럼 — 초점이 있는 칩을 누름 */
  await waitFor(`document.querySelector('.cxc-t[data-id="c2"]').getAttribute("aria-pressed") === "true"`, 4000, "c2 켜짐");
  await sleep(300);
  const pf = await profile();
  ok(pf.concepts && pf.concepts.filter(c => c.on !== false).length === 2, "서버 컨셉 둘 다 켜짐 " + JSON.stringify(pf.concepts));
  ok(pf._at, "고친 때 _at");
  const foc = await ev(`document.activeElement && document.activeElement.dataset.id`);
  ok(foc === "c2", "초점 " + foc);
  ok(/켜짐 2 \/ 2/.test(await text(".card.concept .card-h .num")), "머리 2/2");
  noErrors();
});
await test(3, "＋ 컨셉 — 새 칸 쓰고 저장하면 켜진 채로 더해짐", async () => {
  await fresh();
  await click("[data-act=cxnew]");
  await waitFor(`document.querySelector('[data-pfin="cx.title"]')`, 3000, "새 칸");
  await ev(`(() => { const s = (k, v) => { const e = document.querySelector('[data-pfin="cx.' + k + '"]'); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); }; s("title", "새 컨셉"); s("dir", "새 방향"); return true; })()`);
  await click('[data-act=cxsave][data-id="new"]');
  await waitFor(`document.querySelectorAll(".cxc").length === 3`, 4000, "칩 3개");
  await sleep(300);
  const pf = await profile(), n = (pf.concepts || []).filter(c => c.title === "새 컨셉")[0];
  ok(n && n.on === true && n.dir === "새 방향", "서버에 새 컨셉 " + JSON.stringify(pf.concepts));
  noErrors();
});
await test(4, "✕ — 그 컨셉 하나만 지움", async () => {
  await fresh();
  await click('.cxc-x[data-id="c1"]');
  await waitFor(`document.querySelectorAll(".cxc").length === 1`, 4000, "칩 1개");
  await sleep(300);
  const pf = await profile();
  ok(pf.concepts.length === 1 && pf.concepts[0].id === "c2" && pf.concepts[0].on === false, "남은 건 c2 그대로 " + JSON.stringify(pf.concepts));
  noErrors();
});
await test(5, "🗺 내 축 · 단어 — 축마다 단어가 보이고 누르면 키워드 탭의 그 씨앗", async () => {
  await fresh();
  const r = await ev(`(() => { const m = document.getElementById("wmap"); return { rows: [...m.querySelectorAll(".wm-row .wm-h")].map(x => x.textContent.trim()).slice(0, 5), chip: !!m.querySelector('[data-go="kw|seed=가단어"]'), need: m.textContent.indexOf("믿고 고르는 것") >= 0 }; })()`);
  ok(r.rows[0].indexOf("축가") >= 0 && r.rows[1].indexOf("축나") >= 0, "축 줄 " + r.rows);
  ok(r.chip && r.need, "단어 칩 · 구매자 욕구 " + JSON.stringify(r));
  await click('#wmap [data-go="kw|seed=가단어"]');
  await waitFor(`tab === "kw" && document.getElementById("seed-list")`, 4000, "키워드 탭");
  ok((await text("#seed-list h3")).indexOf("가단어") >= 0, "그 씨앗의 검색어 칸");
  noErrors();
});
await test(6, "옛 단어 추천(컨셉 기준 전)은 「지난 추천」으로 접히고 상품 칸엔 안 뜸", async () => {
  await fresh();
  const r = await ev(`(() => { const o = document.querySelector("#wmap .wr-old"); return { old: !!o, open: o && o.open, sum: o && o.querySelector("summary").textContent, prod: [...document.querySelectorAll('.pbox [data-act=wordadd]')].length }; })()`);
  ok(r.old && !r.open && /컨셉을 기준으로 받기 전/.test(r.sum), "지난 추천 " + JSON.stringify(r));
  ok(r.prod === 0, "상품 칸 추천 칩 " + r.prod);
  noErrors();
});
let REQ = null;
await test(7, "✨ 추천받기 → cmd wordrec(정체성 · 욕구 · 상품 · reqAt · 켜진 컨셉)", async () => {
  await fresh();
  await click('#wmap [data-act=wordrec]');
  await waitFor(`Object.keys(window.__fakeDocs()).some(p => p.indexOf("cmd/") === 0)`, 4000, "cmd 생김");
  const c = (await cmds())[0], st = await server_("ct.set/t1");
  ok(c.kind === "wordrec" && c.from === "content" && c.brand === "t1", "cmd " + c.kind);
  ok(JSON.stringify(c.params.scope) === JSON.stringify(["정체성", "욕구", "상품"]), "scope " + c.params.scope);
  ok(c.params.reqAt && st.wordRecAsk && st.wordRecAsk.at === c.params.reqAt && st.wordRecAsk.key === c.params.conceptKey, "reqAt · key " + JSON.stringify(st.wordRecAsk));
  ok(c.params.concepts && c.params.concepts.length === 1 && c.params.concepts[0].title === "관찰 다큐", "켜진 컨셉만 " + JSON.stringify(c.params.concepts));
  ok(c.params.axes.length === 2 && c.params.axes[0].words[0] === "가단어" && c.params.needs[0] === "믿고 고르는 것", "축 · 욕구 " + JSON.stringify(c.params.axes));
  ok(/맥이 단어 고르는 중/.test(await text('#wmap [data-act=wordrec]')), "단추가 기다림으로");
  REQ = { c, st };
  noErrors();
});
await test(8, "맥 결과가 오면 「지금 컨셉 기준」 — 정체성 · 욕구 · 판매 단어를 골라 넣기", async () => {
  if (!REQ) throw new Error("7 이 먼저");
  await ev(`window.__fakeRemoteSet(${JSON.stringify(REQ.c.path)}, Object.assign({}, ${JSON.stringify(REQ.c)}, { status: "끝", result: "단어 추천 올렸어요", doneAt: new Date().toISOString() })); true`);
  await ev(`window.__fakeRemoteSet("ct.data/t1.wordrec", ${JSON.stringify({ updatedAt: iso(60000), reqAt: REQ.c.params.reqAt, conceptKey: REQ.c.params.conceptKey, concepts: ["관찰 다큐"],
    items: [{ for: "정체성", axis: "축가", word: "새정체", volume: 300, why: "축가 이유", concept: "관찰 다큐", recommend: true },
      { for: "욕구", word: "새 욕구 한 줄", why: "욕구 이유", recommend: true }, { for: "상품", product: "상품1", word: "새판매", volume: 700, why: "판매 이유", recommend: true },
      { for: "정체성", axis: "축나", word: "남은정체", why: "축나 이유", recommend: false }] })}); true`);
  await waitFor(`document.querySelector("#wmap .wr-when")`, 5000, "지금 컨셉 기준 줄");
  ok(!(await ev(`!!document.querySelector("#wmap .wr-old")`)), "지난 추천 칸 없어짐");
  await click('#wmap [data-act=wrid][data-w="새정체"]');
  await waitFor(`(window.__fakeDocs()["ct.set/t1"].data.seeds || []).some(x => x.word === "새정체" && x.axis === "축가" && x.kind === "정체성")`, 4000, "정체성 씨앗 들어감");
  await click('#wmap [data-act=wrneed]');
  await waitFor(`((window.__fakeDocs()["ct.set/t1"].data.profile || {}).identity || {}).needs && window.__fakeDocs()["ct.set/t1"].data.profile.identity.needs.indexOf("새 욕구 한 줄") >= 0`, 4000, "욕구 들어감");
  const pfn = (await profile()).identity.needs;
  ok(pfn.indexOf("믿고 고르는 것") >= 0, "있던 욕구 보존 " + pfn);
  ok(await ev(`!!document.querySelector('.pbox [data-act=wordadd][data-w="새판매"]')`), "상품 칸에도 지금 추천");
  await click('#wmap [data-act=wordadd][data-w="새판매"]');
  await waitFor(`(window.__fakeDocs()["ct.set/t1"].data.seeds || []).some(x => x.word === "새판매" && x.product === "상품1")`, 4000, "판매 단어 들어감");
  ok(await ev(`!!document.querySelector('#wmap [data-go="kw|seed=새정체"]')`), "넣은 단어가 단어 지도에");
  ok(!(await ev(`!!document.querySelector('#wmap [data-act=wrid][data-w="새정체"]')`)), "넣은 건 추천에서 빠짐");
  noErrors();
});
await test(9, "그 뒤 컨셉을 바꾸면 그 추천은 다시 「지난 추천 — 컨셉이 바뀌었어요」", async () => {
  if (!REQ) throw new Error("7 이 먼저");
  await click('.cxc-t[data-id="c2"]');
  await waitFor(`document.querySelector("#wmap .wr-old")`, 4000, "지난 추천으로");
  ok(/켜진 컨셉이 바뀌었어요/.test(await text("#wmap .wr-old summary")), "이유 글");
  ok(await ev(`!!document.querySelector('#wmap .wr-old [data-act=wrid][data-w="남은정체"]')`), "안 넣은 추천은 지난 추천 안에");
  ok(!(await ev(`!!document.querySelector('.pbox [data-act=wordadd]')`)), "상품 칸에서 빠짐");
  noErrors();
});
await test(10, "필러는 접힌 칸으로 — 자료는 그대로, 열면 고칠 수 있음", async () => {
  await fresh();
  const r = await ev(`(() => { const d = document.querySelector('details[data-wbox="_pillar"]'); const outside = [...document.querySelectorAll('.pfield .pl')].filter(x => /필러/.test(x.textContent) && !x.closest('details[data-wbox="_pillar"]')).length; return { d: !!d, open: d && d.open, inside: d && d.querySelectorAll('[data-act=pdel][data-k^="identity.pillars"]').length, outside, bank: d && /꾸민 주제/.test(d.textContent) }; })()`);
  ok(r.d && !r.open && r.inside === 2 && r.outside === 0 && r.bank, "필러 접힘 " + JSON.stringify(r));
  noErrors();
});
await test(11, "한눈에 — 컨셉 한 줄 · 칸마다 뜻과 다음 행동", async () => {
  await fresh({ tab: "sum" });
  const r = await ev(`(() => ({ means: [...document.querySelectorAll(".mean")].map(m => m.textContent.slice(0, 12)), cx: (document.querySelector(".sum-cx") || {}).textContent || "", auto: !!document.querySelector('.mean [data-act=autosearch]'), sheet: !!document.querySelector('.mean a[href="https://example.invalid/sheet"]'), ref: !!document.querySelector('.mean [data-go=refpage]') }))()`);
  ok(r.means.length >= 5, "뜻 칸 " + r.means.length);
  ok(/관찰 다큐/.test(r.cx), "컨셉 한 줄 " + r.cx);
  ok(r.auto && r.sheet && r.ref, "다음 단추 " + JSON.stringify(r));
  noErrors();
});
await test(12, "💡 설명 모드 — 설정에서 켜면 버튼 옆 설명 · 새로 열어도 기억 · 끄기", async () => {
  await fresh();
  ok(!(await ev(`!!document.querySelector("#view .hx")`)), "처음엔 꺼짐");
  await click('header [data-go="design"]');
  await waitFor(`document.querySelector('[data-setgo="help"]')`, 3000, "설정 창 · 설명 모드 칸");
  await click('[data-setgo="help"]');
  await click('#setm [data-act=helpmode][data-v="1"]');
  await waitFor(`localStorage.getItem("ct.help") === "true"`, 3000, "기억");
  await click("[data-setclose]");
  await waitFor(`document.querySelector("#view .hx")`, 3000, "설명 붙음");
  const r = await ev(`(() => { const n = [...document.querySelectorAll('#wmap .hx')].find(x => /정체성 세부 단어/.test(x.textContent)), row = document.querySelector(".cxcs"); const squeezed = [...document.querySelectorAll('#view .hx')].filter(x => { const c = getComputedStyle(x.parentNode); return /grid/.test(c.display) || (/flex/.test(c.display) && !/column/.test(c.flexDirection)); }).map(x => x.parentNode.className); return { next: n && n.className, t: n && n.textContent, squeezed, cx: document.querySelectorAll(".card.concept .hx").length, inRow: row.querySelectorAll(".hx").length, after: row.nextElementSibling && row.nextElementSibling.className, bar: !!document.querySelector(".hxbar") }; })()`);
  ok(r.inRow === 0 && r.after === "hx", "칩 줄 사이엔 없고 줄 아래 하나 " + JSON.stringify(r));
  ok(/hx/.test(r.next) && /정체성 세부 단어/.test(r.t), "추천받기 옆 설명 " + JSON.stringify(r));
  ok(r.squeezed.length === 0, "가로 줄 안에 끼운 설명 없음(칸 찌그러짐 방지) " + JSON.stringify(r.squeezed));
  ok(r.cx >= 1 && r.cx <= 4 && r.bar, "칩 줄은 한 번씩만 · 위 한 줄 " + JSON.stringify(r));
  await P.send("Page.reload"); await waitFor(`typeof RAW !== "undefined" && RAW.t1 && SETS_LIVE && document.querySelector("#view .card")`, 10000, "다시 열림");
  await waitFor(`document.querySelector("#view .hx")`, 3000, "다시 열어도 켜짐");
  await click('.hxbar [data-act=helpmode][data-v="0"]');
  await waitFor(`!document.querySelector("#view .hx") && localStorage.getItem("ct.help") === "false"`, 3000, "끔");
  noErrors();
});
await test(13, "390 폭 — 브랜드 · 한눈에 · 설명 모드에서 가로 넘침 없음", async () => {
  for (const [tab, local] of [["brand", {}], ["sum", {}], ["brand", { "ct.help": true }]]) {
    await fresh({ tab, local });
    if (process.env.CT_SHOT) { await ev("window.scrollTo(0,0)"); await sleep(300); const sh = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true }); (await import("node:fs")).writeFileSync(join(process.env.CT_SHOT, `ct-${W}-${tab}${local["ct.help"] ? "-help" : ""}.png`), Buffer.from(sh.data, "base64")); }   /* 눈으로 보기용(CT_SHOT=폴더) */
    const w = await ev(`document.documentElement.scrollWidth`);
    ok(w <= W + 1, tab + (local["ct.help"] ? "(설명)" : "") + " 폭 " + w);
  }
  noErrors();
});

console.log(`\n${results.filter(r => r[2] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[2] === "통과") ? 0 : 1);
