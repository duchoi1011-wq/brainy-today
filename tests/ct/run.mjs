#!/usr/bin/env node
/* 콘텐츠 기획 회귀 확인 — 실제로 조립한 앱(옆 저장소 ../content-plan/index.html)을 머리 없는 Chrome 으로 연다.
   서버(Supabase)만 가짜(tests/px/fake-supabase.js), 앱 · 받침 shim.js 는 그대로. 맥(Claude)이 쓰는 결과는 시험이 가짜로 넣는다.
   바깥 연결 없음 · 돈 드는 호출 없음 · 브랜드 자료는 꾸민 글(볼트 내용 아님).
   돌리기: python3 build.py && node tests/ct/run.mjs        (한 가지만: node tests/ct/run.mjs 3)
   1 🧭 컨셉 칩 한 줄 · 2 여러 개 켜기(서버까지) · 3 ＋ 더하기 · 4 ✕ 하나만 지우기 · 5 🗺 단어 → 키워드 탭 그 기준단어
   6 옛 단어 추천은 「지난 추천」으로 접힘 · 7 추천받기 → cmd(scope · reqAt · 켜진 컨셉) · 8 맥 결과 → 지금 컨셉 기준 · 정체성/욕구/판매 넣기
   9 컨셉이 바뀌면 다시 「지난 추천」 · 10 필러는 접힘(자료 그대로) · 11 한눈에 뜻 · 다음 · 12 💡 설명 모드 켜기 · 기억 · 끄기 · 13 390 폭 가로 넘침 없음
   (2026-12-18 검수 보완) 14 이름 한 줄만 컨셉 — 저장 · cmd 에 실림 · 빈 칸 막음 · 15 이름 없는 옛 컨셉은 방향 첫 마디로 · 16 고치는 중 칩 켜고 꺼도 쓰던 글 남음
   17 추천 기준 대조(reqAt · conceptKey · 레퍼런스 · 맞추는 정도) · 18 모두 끄면 concepts: [] · 「브랜드 정보로」 단추 · 19 한눈에 ★ 쉬운 제목 · 제외 빼고 셈 · 받는 중 안내 = 다음 단계 · 성과 근거 기준
   20 설명 모드 — 같은 칩 줄은 「이 줄의 칩 n개 모두」 · 21 🗺 카드 맨 위 추천받기 · 결과 자리 · 「키워드 찾기」 · 22 기준단어와 씨앗단어 · 23 자동 선택과 해제
   (2026-12-19) 24 칸 주소 ?b=<브랜드>#<칸> — 바로 열림 · 누르면 # 따라감 · 뒤로 · 앞으로 · 브랜드 바꿔도 # 유지
   25 브랜드 둘 × 칸 둘 교차 이동 뒤 뒤로 · 앞으로 — 주소 · 브랜드 칩 · 저장 대상(cur)이 매번 같음 (Codex 검수) */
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
await test(5, "🗺 내 축 · 기준단어 — 축마다 단어가 보이고 누르면 키워드 탭의 그 기준단어", async () => {
  await fresh();
  const r = await ev(`(() => { const m = document.getElementById("wmap"); return { rows: [...m.querySelectorAll(".wm-row .wm-h")].map(x => x.textContent.trim()).slice(0, 5), chip: !!m.querySelector('[data-go="kw|seed=가단어"]'), need: m.textContent.indexOf("믿고 고르는 것") >= 0 }; })()`);
  ok(r.rows[0].indexOf("축가") >= 0 && r.rows[1].indexOf("축나") >= 0, "축 줄 " + r.rows);
  ok(r.chip && r.need, "단어 칩 · 구매자 욕구 " + JSON.stringify(r));
  await click('#wmap [data-go="kw|seed=가단어"]');
  await waitFor(`tab === "kw" && document.getElementById("seed-list")`, 4000, "키워드 탭");
  ok((await text("#seed-list h3")).indexOf("가단어") >= 0, "그 기준단어의 검색어 칸");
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
  ok(/맥이 기준단어 고르는 중/.test(await text('#wmap [data-act=wordrec]')), "단추가 기다림으로");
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
  await waitFor(`(window.__fakeDocs()["ct.set/t1"].data.seeds || []).some(x => x.word === "새정체" && x.axis === "축가" && x.kind === "정체성")`, 4000, "정체성 기준단어 들어감");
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
  ok(/켜진 컨셉.*바뀌었어요/.test(await text("#wmap .wr-old summary")), "이유 글");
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
  const r = await ev(`(() => { const n = [...document.querySelectorAll('#wmap .hx')].find(x => /정체성 기준단어/.test(x.textContent)), row = document.querySelector(".cxcs"); const squeezed = [...document.querySelectorAll('#view .hx')].filter(x => { const c = getComputedStyle(x.parentNode); return /grid/.test(c.display) || (/flex/.test(c.display) && !/column/.test(c.flexDirection)); }).map(x => x.parentNode.className); return { next: n && n.className, t: n && n.textContent, squeezed, cx: document.querySelectorAll(".card.concept .hx").length, inRow: row.querySelectorAll(".hx").length, after: row.nextElementSibling && row.nextElementSibling.className, bar: !!document.querySelector(".hxbar") }; })()`);
  ok(r.inRow === 0 && r.after === "hx", "칩 줄 사이엔 없고 줄 아래 하나 " + JSON.stringify(r));
  ok(/hx/.test(r.next) && /정체성 기준단어/.test(r.t), "추천받기 옆 설명 " + JSON.stringify(r));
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

const typeIn = (k, v) => ev(`(() => { const e = document.querySelector('[data-pfin="cx.${k}"]'); if (!e) return false; e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
await test(14, "이름 한 줄만 쓴 컨셉 — 저장되고 단어 추천 cmd 의 컨셉 · 합친 방향에 실림 · 아무것도 없으면 막음", async () => {
  await fresh();
  await click("[data-act=cxnew]");
  await waitFor(`document.querySelector('[data-pfin="cx.title"]')`, 3000, "새 칸");
  ok(/선택/.test(await text(".cx-edit")) && /이것만 써도/.test(await text(".cx-edit")), "상세는 선택이라는 표시");
  await click('[data-act=cxsave][data-id="new"]');
  ok((await ev(`(window.__ALERTS || []).join("|")`)).indexOf("이름 한 줄") >= 0, "빈 칸 저장 막음");
  ok((await ev(`document.querySelectorAll(".cxc").length`)) === 2, "빈 컨셉은 안 생김");
  await typeIn("title", "이름만 컨셉");
  await click('[data-act=cxsave][data-id="new"]');
  await waitFor(`document.querySelectorAll(".cxc").length === 3`, 4000, "칩 3개");
  await sleep(300);
  const pf = await profile(), n = (pf.concepts || []).filter(c => c.title === "이름만 컨셉")[0];
  ok(n && n.on === true && !n.dir && !n.shoot, "서버에 이름만 " + JSON.stringify(n));
  ok(/이름만 컨셉/.test(await text(".card.concept .lead")), "켜진 컨셉 요약에");
  await click('#wmap [data-act=wordrec]');
  await waitFor(`Object.keys(window.__fakeDocs()).some(p => p.indexOf("cmd/") === 0)`, 4000, "cmd 생김");
  const c = (await cmds())[0], cc = c.params.concepts.filter(x => x.title === "이름만 컨셉")[0];
  ok(cc && cc.nameOnly === true, "cmd 컨셉에 이름만 " + JSON.stringify(c.params.concepts));
  ok(/이름만 컨셉/.test(c.params.concept || ""), "합친 방향에도 " + c.params.concept);
  noErrors();
});
await test(15, "이름 없는 옛 컨셉 — 「제목 없음」이 아니라 방향 첫 마디로", async () => {
  const legacy = Object.assign({}, BRAND, { concepts: undefined, concept: "건강한 식탁을 고르는 사람에게, 농장주가 직접 알려 준다" });
  await fresh({ seed: { "ct.data/t1": legacy } });
  const chip = await text(".cxc-t"), lead = await text(".card.concept .lead");
  ok(/건강한 식탁을/.test(chip) && !/컨셉 1/.test(chip), "칩 이름 " + chip);
  ok(!/제목 없음/.test(lead) && /건강한 식탁을/.test(lead), "요약 " + lead);
  noErrors();
});
await test(16, "새 컨셉을 쓰는 중에 다른 칩을 켜고 꺼도 쓰던 글이 남음", async () => {
  await fresh();
  await click("[data-act=cxnew]");
  await waitFor(`document.querySelector('[data-pfin="cx.title"]')`, 3000, "새 칸");
  await typeIn("title", "쓰던 이름"); await typeIn("dir", "쓰던 방향");
  await click('.cxc-t[data-id="c2"]');
  await waitFor(`document.querySelector('.cxc-t[data-id="c2"]').getAttribute("aria-pressed") === "true"`, 4000, "c2 켜짐");
  await sleep(300);
  const v = await ev(`({ t: (document.querySelector('[data-pfin="cx.title"]') || {}).value, d: (document.querySelector('[data-pfin="cx.dir"]') || {}).value })`);
  ok(v.t === "쓰던 이름" && v.d === "쓰던 방향", "쓰던 글 " + JSON.stringify(v));
  await click('.cxc-t[data-id="c1"]');   /* 끄기도 */
  await waitFor(`document.querySelector('.cxc-t[data-id="c1"]').getAttribute("aria-pressed") === "false"`, 4000, "c1 꺼짐");
  ok((await ev(`(document.querySelector('[data-pfin="cx.title"]') || {}).value`)) === "쓰던 이름", "끈 뒤에도 남음");
  noErrors();
});
await test(17, "추천 기준 대조 — 시각만 새롭거나 지문이 다르면 「지난 추천」 · 맞추는 정도 · 레퍼런스가 바뀌어도", async () => {
  await fresh();
  await click('#wmap [data-act=wordrec]');
  await waitFor(`Object.keys(window.__fakeDocs()).some(p => p.indexOf("cmd/") === 0)`, 4000, "cmd 생김");
  const c = (await cmds())[0], items = [{ for: "정체성", axis: "축가", word: "대조단어", recommend: true }];
  await ev(`window.__fakeRemoteSet(${JSON.stringify(c.path)}, Object.assign({}, ${JSON.stringify(c)}, { status: "끝", doneAt: new Date().toISOString() })); true`);
  const put = d => ev(`window.__fakeRemoteSet("ct.data/t1.wordrec", ${JSON.stringify(Object.assign({ items }, d))}); true`);
  await put({ updatedAt: iso(120000) });   /* reqAt 없이 시각만 새로움 */
  await waitFor(`document.querySelector("#wmap .wr-old") && !document.querySelector('[data-act=wordrec][disabled]')`, 5000, "지난 추천(시각만)");
  ok(!(await ev(`!!document.querySelector("#wmap .wr-when")`)), "시각만으로 지금 추천 아님");
  await put({ updatedAt: iso(120000), reqAt: c.params.reqAt, conceptKey: "다른지문" });
  await waitFor(`/기준이 달라요/.test((document.querySelector("#wmap .wr-old summary") || {}).textContent || "")`, 5000, "지문 다름");
  await put({ updatedAt: iso(120000), reqAt: c.params.reqAt, conceptKey: c.params.conceptKey });
  await waitFor(`document.querySelector("#wmap .wr-when")`, 5000, "둘 다 맞으면 지금 추천");
  await click('[data-act=shootonly][data-v="0"]');
  await waitFor(`document.querySelector("#wmap .wr-old")`, 4000, "맞추는 정도 바꾸면 지난 추천");
  await click('[data-act=shootonly][data-v="1"]');
  await waitFor(`document.querySelector("#wmap .wr-when")`, 4000, "되돌리면 다시 지금");
  const refDiff = await ev(`conceptKey({ shootOnly: true, concepts: [{ title: "a", dir: "b", refs: [{ name: "x" }], on: true }] }) !== conceptKey({ shootOnly: true, concepts: [{ title: "a", dir: "b", refs: [{ name: "y" }], on: true }] })`);
  ok(refDiff, "레퍼런스가 바뀌면 지문도 바뀜");
  noErrors();
});
await test(18, "컨셉을 모두 끄면 — 단추는 「브랜드 정보로」, cmd 에 concepts: [] 를 분명히", async () => {
  await fresh();
  await click('.cxc-t[data-id="c1"]');
  await waitFor(`document.querySelector('.cxc-t[data-id="c1"]').getAttribute("aria-pressed") === "false"`, 4000, "c1 꺼짐");
  ok(/브랜드 정보로/.test(await text('#wmap [data-act=wordrec]')), "단추 글 " + await text('#wmap [data-act=wordrec]'));
  await click('#wmap [data-act=wordrec]');
  await waitFor(`Object.keys(window.__fakeDocs()).some(p => p.indexOf("cmd/") === 0)`, 4000, "cmd 생김");
  const c = (await cmds())[0];
  ok(Array.isArray(c.params.concepts) && c.params.concepts.length === 0 && c.params.conceptKey === "none", "concepts [] " + JSON.stringify(c.params.concepts) + " " + c.params.conceptKey);
  ok(/켜진 컨셉 없음/.test(c.text), "cmd 글 " + c.text);
  noErrors();
});
await test(19, "한눈에 ★ — 「씨앗단어」 · 제외한 것은 빼고 셈 · 성과 근거는 광고 제외 · 믹서 배수", async () => {
  const set = Object.assign({}, SET, { pin: { "가단어 연관": 1, "판단어 연관": 1 }, ex: { "판단어 연관": 1 } });
  await fresh({ tab: "sum", seed: { "ct.set/t1": set } });
  const r = await ev(`(() => { const v = document.getElementById("view").textContent, h = [...document.querySelectorAll("#view h4")].find(x => /★/.test(x.textContent)); return { h: h && h.textContent, ex: /제외한 후보 1개/.test(v), old: /검증한 키워드/.test(v), proof: /광고로 보이는 영상은 빼고/.test(v) && /기준\\(지금 [\\d.,]+배\\)/.test(v), star: /직접 ★을 누르거나 🤖 Claude가 자동으로/.test(v) && /보장은 아니에요/.test(v) }; })()`);
  ok(r.h && /씨앗단어/.test(r.h) && /1$/.test(r.h.trim()), "제목 · 수 " + r.h);
  ok(r.ex && !r.old && r.proof && r.star, "뜻 글 " + JSON.stringify(r));
  const set2 = Object.assign({}, SET, { seeds: SET.seeds.concat([{ kind: "정체성", word: "새기준어", axis: "축나" }]) });   /* 맥이 아직 안 받은 기준단어 → 받는 중 */
  await fresh({ tab: "sum", seed: { "ct.set/t1": set2 } });
  const w = await ev(`(() => { const n = nextStep(); const m = [...document.querySelectorAll(".mean")].find(x => /고른 씨앗단어로 유튜브/.test(x.textContent)); return { n: n.n, wait: !!n.wait, d: n.d, mean: m && m.textContent, auto: !!(m && m.querySelector("[data-act=autosearch]")) }; })()`);
  ok(w.n === 2 && w.wait && w.mean && w.mean.indexOf(w.d) >= 0 && !w.auto, "받는 중 안내 = 다음 단계 " + JSON.stringify(w));
  noErrors();
});
await test(20, "💡 설명 모드 — 같은 단어 칩 줄은 첫 단어 이름 대신 「이 줄의 칩 n개 모두」", async () => {
  const set = Object.assign({}, SET, { seeds: SET.seeds.concat([{ kind: "정체성", word: "나단어", axis: "축가" }]) });
  await fresh({ seed: { "ct.set/t1": set }, local: { "ct.help": true } });
  await waitFor(`document.querySelector("#wmap .hx")`, 3000, "설명 붙음");
  const r = await ev(`(() => { const hx = [...document.querySelectorAll("#wmap .wm-row .hx")].map(x => x.textContent); return { grp: hx.filter(t => /^이 줄의 칩 2개 모두 — /.test(t)).length, first: hx.filter(t => /^가단어/.test(t)).length, hx }; })()`);
  ok(r.grp >= 1 && r.first === 0, "칩 줄 설명 " + JSON.stringify(r.hx).slice(0, 300));
  noErrors();
});
await test(21, "🗺 카드 맨 위에 추천받기 · 결과가 뜨는 자리 안내 · 「키워드 찾기」 표기", async () => {
  await fresh();
  const r = await ev(`(() => { const m = document.getElementById("wmap"), b = m.querySelector(".wr-top [data-act=wordrec]"), row = m.querySelector(".wm-row"), res = document.getElementById("wrres"); return { b: !!b, before: !!(b && row && (b.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING)), where: /결과는 이 칸 맨 아래/.test(m.querySelector(".wr-top").textContent), res: !!res && m.contains(res), head: m.querySelector(".card-h .chip").textContent, tab: /키워드 탭/.test(m.textContent) }; })()`);
  ok(r.b && r.before && r.where && r.res, "단추 · 결과 자리 " + JSON.stringify(r));
  ok(/키워드 찾기/.test(r.head) && !r.tab, "표기 " + JSON.stringify(r));
  await click("#wmap [data-act=wrjump]");
  const pos = await ev(`(() => {
    const title = document.querySelector("#wrres h4"), rect = title.getBoundingClientRect();
    return { focused: document.activeElement === title, top: rect.top, bottom: rect.bottom,
      header: document.querySelector("header").getBoundingClientRect().bottom,
      footer: document.querySelector(".nbar")?.getBoundingClientRect().top ?? innerHeight };
  })()`);
  ok(pos.focused && pos.top >= pos.header && pos.bottom <= pos.footer, "고정 메뉴 사이에 결과 제목이 보임 " + JSON.stringify(pos));
  noErrors();
});

await test(22, "기준단어와 씨앗단어 — ★ 저장·해제, 콘텐츠 검색, ＋ 추가를 구분", async () => {
  const kw = { ...KW, items: KW.items.concat({ kw: "가단어 미확인", kind: "정체성", seed: ["가단어"], total: null }) };
  await fresh({ seed: { "ct.data/t1.kw": kw } });
  const map = await ev('document.querySelector("#wmap").innerText');
  ok(/기준\s*단어/.test(map), "브랜드 단어 지도에 기준단어 표시");
  await click('#wmap [data-go="kw|seed=가단어"]');
  await waitFor('document.querySelector("#seed-list [data-pin]")');
  const body = await ev('document.querySelector("#view").innerText');
  ok(/기준\s*단어/.test(body) && /씨앗\s*단어/.test(body) && /검색량/.test(body), "두 단계와 검색량 표시");
  ok(body.includes("가단어 미확인") && body.includes("500"), "월 검색량이 없는 후보와 있는 후보 모두 표시");
  const pin = '#seed-list [data-pin="가단어 연관"]';
  await click(pin);
  await waitFor('window.__fakeDocs()["ct.set/t1"].data.pin["가단어 연관"]');
  await P.send("Page.reload");
  await waitFor('typeof SETS_LIVE !== "undefined" && SETS_LIVE && document.querySelector("#search-box [data-act=stoggle]")');
  ok((await text("#search-box")).includes("가단어 연관"), "선택한 말이 새로고침 뒤 콘텐츠 검색에 남음");
  ok((await server_("ct.set/t1")).seeds.length === 2, "★는 기준단어에 영향 없음");
  await click(pin);
  await waitFor('!window.__fakeDocs()["ct.set/t1"].data.pin["가단어 연관"]');
  ok(!await ev('!!document.querySelector("#search-box [data-act=stoggle]")'), "해제하면 검색 대상에서도 빠짐");
  await click('#seed-list [data-act=kwseed][data-kw="가단어 연관"]');
  await click('#seed-list [data-act=seedto][data-key="정체성:축가"]');
  await waitFor('window.__fakeDocs()["ct.set/t1"].data.seeds.some(x => x.word === "가단어연관" && x.axis === "축가")');
  ok(!(await server_("ct.set/t1")).pin["가단어 연관"], "＋로 기준단어를 추가해도 ★는 그대로");
  ok(await ev('document.documentElement.scrollWidth <= innerWidth + 1'), "키워드 가로 넘침 없음");
  noErrors();
});

await test(23, "자동 선택한 씨앗단어 — 직접 해제한 뒤에는 다시 선택되지 않음", async () => {
  const auto = { at: iso(), best: ["가단어 연관"] };
  await fresh({ tab: "kw", seed: { "ct.data/t1.kwrec": { auto, items: [] } } });
  await waitFor('window.__fakeDocs()["ct.set/t1"].data.pin["가단어 연관"]');
  ok((await text("#search-box")).includes("가단어 연관"), "자동 선택한 말이 콘텐츠 검색에 표시됨");
  await click('#seed-list [data-pin="가단어 연관"]');
  await waitFor('!window.__fakeDocs()["ct.set/t1"].data.pin["가단어 연관"]');
  await P.send("Page.reload");
  await waitFor('typeof SETS_LIVE !== "undefined" && SETS_LIVE && document.querySelector("#seed-list [data-pin]")');
  ok(!await ev('!!S().pin["가단어 연관"]'), "같은 추천에서 다시 고르지 않음");
  noErrors();
});

await test(24, "칸 주소 — ?b=<브랜드>#<칸> 으로 바로 열림 · 누르면 # 가 따라감 · 뒤로 · 앞으로 · 브랜드를 바꿔도 # 그대로", async () => {
  const IDS = ["sum", "brand", "shoot", "newbrand", "kw", "kwall", "ref", "cmt", "rec", "build", "refpage", "script"];
  await fresh({ tab: "rec", seed: { "ct.data/t2": Object.assign({}, BRAND, { id: "t2", name: "둘째 브랜드", order: 2 }) } });
  await P.send("Page.resetNavigationHistory");   /* 앞 시험들이 한 탭에 쌓은 기록이 Chrome 상한 50 에 닿으면 뒤로가 건너뛴다 — 시험 환경 탓 */
  ok(await ev(`location.hash`) === "#rec", "# 없이 열면 저장한 칸이 주소에 붙음 " + await ev(`location.href`));
  for (const id of IDS) {
    await P.send("Page.navigate", { url: BASE + "/content-plan/version.txt" }); await sleep(100);
    await ev(`localStorage.setItem("ct.tab", ${JSON.stringify(JSON.stringify("sum"))}), 1`);
    await P.send("Page.navigate", { url: BASE + "/content-plan/index.html?b=t1#" + id });
    await waitFor(`typeof RAW !== "undefined" && RAW.t1 && document.querySelector("#view")`, 10000, id + " 열림");
    const r = await ev(`({ tab, on: (document.querySelector(".subnav button.on[data-tab]") || {}).dataset ? document.querySelector(".subnav button.on[data-tab]").dataset.tab : "", hash: location.hash, b: new URLSearchParams(location.search).get("b") })`);
    ok(r.tab === id && r.on === id && r.hash === "#" + id && r.b === "t1", id + " 주소로 그 칸이 열려야 " + JSON.stringify(r));
  }
  await click('#nav button:nth-child(2)'); await sleep(50);
  const g2 = await ev(`location.hash`);
  ok(["#kw", "#kwall"].includes(g2), "2 키워드 탭을 누르면 키워드 칸 # " + g2);
  if (g2 !== "#kw") { await click('.subnav [data-tab="kw"]'); await sleep(50); }
  await click('.subnav [data-tab="kwall"]'); await sleep(50);
  ok(await ev(`location.hash`) === "#kwall", "칸을 누르면 # 가 바뀜");
  await click('#nav button:nth-child(4)'); await sleep(50);
  const g4 = await ev(`location.hash`);
  ok(["#build", "#refpage", "#script"].includes(g4), "4 대본 탭을 누르면 대본 탭의 칸 # " + g4);
  await ev(`history.back(), 1`); await waitFor(`tab === "kwall"`, 3000, "뒤로 → kwall");
  ok(await ev(`location.hash === "#kwall" && document.querySelector('.subnav [data-tab="kwall"]').classList.contains("on")`), "뒤로 가면 전 칸이 그려짐");
  await ev(`history.back(), 1`); await waitFor(`tab === "kw"`, 3000, "한 번 더 뒤로 → kw");
  await ev(`history.forward(), 1`); await waitFor(`tab === "kwall"`, 3000, "앞으로 → kwall");
  await click('[data-brand="t2"]'); await sleep(50);
  const bb = await ev(`({ b: new URLSearchParams(location.search).get("b"), hash: location.hash, tab })`);
  ok(bb.b === "t2" && bb.hash === "#kwall" && bb.tab === "kwall", "브랜드를 바꿔도 칸 주소는 그대로 " + JSON.stringify(bb));
  noErrors();
});

await test(25, "브랜드 둘 × 칸 둘 교차 이동 뒤 뒤로 · 앞으로 — 주소 · 브랜드 칩 · 저장 대상(cur) · 칸이 매번 같음", async () => {
  await fresh({ tab: "script", seed: { "ct.data/t2": Object.assign({}, BRAND, { id: "t2", name: "둘째 브랜드", order: 2 }) } });
  await P.send("Page.resetNavigationHistory");   /* 24 와 같은 이유 */
  const ST = `(() => { const on = document.querySelector("#brands button.on"), sub = document.querySelector(".subnav button.on[data-tab]"); return { b: new URLSearchParams(location.search).get("b"), hash: location.hash, chip: on ? on.dataset.brand : "", cur, tab, sub: sub ? sub.dataset.tab : "" }; })()`;
  const same = async (b, t, what) => { await waitFor(`cur === ${JSON.stringify(b)} && tab === ${JSON.stringify(t)}`, 3000, what);
    const r = await ev(ST); ok(r.b === b && r.chip === b && r.cur === b && r.hash === "#" + t && r.tab === t && r.sub === t, what + " — 주소 · 칩 · cur · 칸이 달라짐 " + JSON.stringify(r)); };
  await same("t1", "script", "처음");
  await click('.subnav [data-tab="build"]'); await same("t1", "build", "구축 칸");
  await click('[data-brand="t2"]'); await same("t2", "build", "둘째 브랜드");
  await click('.subnav [data-tab="script"]'); await same("t2", "script", "둘째 대본");
  await click('[data-brand="t1"]'); await same("t1", "script", "첫 브랜드로");
  const back = [["t2", "script"], ["t2", "build"], ["t1", "build"], ["t1", "script"]];
  for (const [b, t] of back) { await ev(`history.back(), 1`); await same(b, t, "뒤로 → " + b + "#" + t); }
  for (const [b, t] of [["t1", "build"], ["t2", "build"], ["t2", "script"]]) { await ev(`history.forward(), 1`); await same(b, t, "앞으로 → " + b + "#" + t); }
  await ev(`history.back(), 1`); await same("t2", "build", "다시 뒤로");
  await ev(`history.back(), 1`); await same("t1", "build", "다시 뒤로 (브랜드 바뀜)");
  noErrors();
});

console.log(`\n${results.filter(r => r[2] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[2] === "통과") ? 0 : 1);
