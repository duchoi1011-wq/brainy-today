#!/usr/bin/env node
/* 대본 카드 머리(제목 · 날짜 · 회차 · 컨펌 상태 · 🔖) — 긴 제목이 폰(320~430)에서 1~2글자씩 세로로 찌그러지지 않고 가로로 읽히는지 (2026-12-25 동욱 「이오류고쳐」).
   조립본(../content-plan) 그대로 머리 없는 Chrome 으로 · 서버는 가짜 · 바깥 연결 막음 · 자료는 꾸민 글만(실제 원고 · 브랜드 아님).
   돌리기: python3 build.py && node tests/ct/scripthead.mjs
   1 폭 320 · 360 · 390 · 430 · 1280 — 제목이 한 줄 이상 폭을 받고(줄 수 ≤ 글자수/6 + 2) · 가로 넘침 없음 · 머리 안 단추/정보가 카드 밖으로 안 나감
   2 같은 폭에서 🔖 · ✅ 컨펌 · 컨펌 취소 · 대본 복사 단추 높이 44 이상
   (2026-12-25 동욱 「대본 3개를 한번에 보지않고 나눠서 · 스크롤 하지말고 정해서」) 3 한 편씩: 카드는 늘 한 편 · 첫 화면(스크롤 0)에 컨펌 탭 · 이전/현재·전체/다음 · 대본 고르기가 보이고 기준 키워드는 접힘
   4 이전 · 다음 · 고르기 — 복사 칸 sc-<원래 자리> 유지 · 끝에서 막힘 · 다시 그려도 · 컨펌 전/후 탭을 왕복해도 그 편 · 컨펌하면 이웃 편 · 0/1편 5 긴 글을 읽던 중에도 고르기 줄이 머리말 밑에 붙고(아래 다음 단계 줄과 안 겹침) 바꾸면 맨 위까지 안 올라감
   7 🪟 고르기 창(native dialog): 누르면 세 제목이 큼직한 번호 단추로 한눈에(큰 화면 3열 · 폰 3행) · 한 번 눌러 닫히며 그 편으로 · ESC/닫기/바깥 취소 · 초점 · 4편 이상 세 편씩 쪽 넘김
   6 ?b=&sc=#script 직접 열기 · scGo 왕복 · 4초 맞추기 중 다른 편을 손으로 골라도 끌려가지 않음 */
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

const LONG = "꾸민 긴 제목 — 아침마다 꼭 챙겨 먹는 습관을 처음부터 끝까지 바꿔 주는 가장 쉬운 방법 세 가지와 실제로 해 본 결과";
const SCR2 = { updatedAt: iso(-3600000), items: [{ id: "x1", rec: "P12", title: LONG, status: "컨펌 대기", summary: "꾸민 요약", script: "꾸민 대본 줄" },
  { id: "x2", rec: "W20261221-1", title: "짧은 제목", status: "컨펌 대기", summary: "꾸민 요약", script: "꾸민 대본 줄" }] };
const CT2 = { "ct.data/t1": brand("t1", "시험 활성", 1), "ct.data/t1.kw": KW, "ct.data/t1.script": SCR2, "ct.set/t1": SET1 };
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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };
  (function () { var d = +localStorage.getItem("__setDelay") || 0; if (!d) return; var c0; /* ct.set 만 늦게 오게 — 실제처럼 ct.data 가 먼저 와서 한 번 그린 뒤 컨펌 정보가 도착 */
    Object.defineProperty(window, "claude", { configurable: true, get: function () { return c0; }, set: function (v) {
      if (v && typeof v.use === "function" && !v.__w) { var u = v.use; v.use = function () { return u.apply(this, arguments).then(function (db) {
        if (db && db.collection && !db.__w) { var cc = db.collection; db.collection = function (n) { var q = cc.apply(db, arguments);
          if (n === "ct.set") { var os = q.onSnapshot; q.onSnapshot = function (cb, er) { return os.call(q, function (sn) { setTimeout(function () { cb(sn); }, d); }, er); }; } return q; }; db.__w = 1; } return db; }); }; v.__w = 1; }
      c0 = v; } }); })();` });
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

const ctReady2 = `typeof RAW !== "undefined" && RAW.t1 && SETS_LIVE && DB && document.querySelector('#view .sc-card')`;
for (const w of [320, 360, 390, 430, 1280]) {
  await test(`${w} 대본 카드 머리 — 긴 제목이 가로로 읽힘 · 넘침 없음 · 단추 44`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w, seed: CT2 });
    await waitFor(ctReady2, 10000, "대본 카드");
    const r = await ev(`(() => { const c = document.querySelector('#view .sc-card'), h = c.querySelector('.card-h h3'), n = c.querySelector('.card-h .n'), cr = c.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(h).lineHeight), hr = h.getBoundingClientRect(), nr = n.getBoundingClientRect();
      const btns = [...c.querySelectorAll('.card-h .mk, .acts .btn')].map(b => ({ t: b.textContent.trim().slice(0, 8), h: b.getBoundingClientRect().height }));
      const out = [...c.querySelectorAll('.card-h *, .acts *')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > cr.right + 1 || q.left < cr.left - 1) }).length;
      return { lines: Math.round(hr.height / lh), len: h.textContent.length, hw: hr.width, nw: nr.width, cw: cr.width, btns, out, sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth }; })()`);
    ok(r.hw >= Math.min(r.cw - 44, 200), "제목 폭이 좁음 " + r.hw + " / 카드 " + r.cw);
    ok(r.lines <= Math.ceil(r.len / 8) + 1, "제목 줄 수 " + r.lines + " (글자 " + r.len + ") — 세로로 찌그러짐");
    ok(r.out === 0, "카드 밖으로 나간 것 " + r.out);
    ok(r.sw <= r.W, "가로 넘침 " + r.sw + ">" + r.W);
    ok(r.btns.length >= 3 && r.btns.every(b => b.h >= 44), "단추 높이 44 미만: " + JSON.stringify(r.btns));
    noErrors();
  });
}

/* ───── 3~6 대본 한 편씩 (2026-12-25) ───── */
const BODY = Array.from({ length: 70 }, (_, i) => `꾸민 대본 ${i + 1}번째 줄 — 길게 읽는 중에도 맨 위까지 안 올라가야 해요`).join("\n");
const mk = (id, rec, title, extra = {}) => Object.assign({ id, rec, title, status: "컨펌 대기", summary: "꾸민 요약", script: BODY }, extra);
const SCR3 = { updatedAt: iso(-3600000), items: [mk("a", "P12", LONG), mk("b", "W20261221-1", "짧은 제목"), mk("c", "P99", "컨펌한 편"), mk("d", "K3", "세 번째 컨펌 전 편")] };
const SET_C = Object.assign({}, SET1, { confirm: { P99: { at: "2026-12-01T00:00:00Z", title: "컨펌한 편" } } });
const CT3 = { "ct.data/t1": brand("t1", "시험 활성", 1), "ct.data/t1.kw": KW, "ct.data/t1.script": SCR3, "ct.set/t1": SET_C };
const SCR1 = { updatedAt: iso(-3600000), items: [mk("a", "P12", "혼자 있는 편")] };
const CT1 = { "ct.data/t1": brand("t1", "시험 활성", 1), "ct.data/t1.kw": KW, "ct.data/t1.script": SCR1, "ct.set/t1": SET1 };
const cards = () => ev(`[...document.querySelectorAll('#view .sc-card')].map(c => c.dataset.sk)`);
const cnt = () => ev(`(document.querySelector('.sc-cnt') || {}).textContent || ""`);
const ready3 = `typeof RAW !== "undefined" && RAW.t1 && SETS_LIVE && DB && document.querySelector('#view .sc-card')`;
const clickAct = (act, v) => ev(`document.querySelector('[data-act="${act}"]${v ? `[data-v="${v}"]` : ""}').click()`);
const pickVal = id => ev(`(() => { const sel = '[data-scid=' + JSON.stringify(${JSON.stringify(id)}) + ']'; document.getElementById('sc-pick').click(); const d = document.getElementById('sc-dlg');
  for (const dir of ['prev', 'next']) for (let k = 0; k < 8 && !d.querySelector(sel); k++) { const n = d.querySelector('[data-scpg=' + dir + ']'); if (!n || n.getAttribute('aria-disabled') === 'true') break; n.click(); } d.querySelector(sel).click(); return !d.open; })()`);   /* 고르기 창을 열어(필요하면 쪽을 넘겨) 그 편 단추를 한 번 누름 */

for (const w of [320, 360, 390, 430, 1280]) {
  await test(`${w} 한 편씩 — 첫 화면에 컨펌 탭 · 이전/현재·전체/다음 · 고르기 · 카드 한 편 · 기준 키워드 접힘 · 단추 44 · 넘침 없음`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w, seed: CT3 });
    await waitFor(ready3, 10000, "대본 카드"); await sleep(400);
    ok((await cards()).join() === "P12", "카드가 한 편이 아님: " + (await cards()).join());
    const r = await ev(`(() => { const q = s => document.querySelector(s), r = e => e.getBoundingClientRect(), vh = innerHeight, nav = q('.sc-nav'), tabs = q('.sc-tabs'), pk = q('#sc-pick'), card = q('.sc-card'),
      bb = q('.base-fold'), btns = [...nav.querySelectorAll('.sc-step')].map(b => ({ w: r(b).width, h: r(b).height }));
      return { y: scrollY, navB: r(nav).bottom, tabsB: r(tabs).bottom, tabsT: r(tabs).top, navT: r(nav).top, pkH: r(pk).height, pkT: pk.textContent, cardT: r(card).top, vh, cnt: q('.sc-cnt').textContent, btns,
        folded: !!bb && !bb.querySelector('details').open, baseN: document.querySelectorAll('.base-bar').length, sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth, pickR: r(pk).right, navR: r(nav).right, navL: r(nav).left, pkL: r(pk).left,
        sels: pk.getAttribute('aria-label') }; })()`);
    ok(r.y === 0, "스크롤 0이 아님 " + r.y);
    ok(r.tabsB <= r.navT + 1 && r.navB < r.vh, `고르기 줄이 첫 화면 밖: ${r.navB} / ${r.vh}`);
    ok(r.cardT < r.vh - 40, `첫 카드 머리가 첫 화면 밖: ${r.cardT} / ${r.vh}`);
    ok(r.cnt === "1/3" && /대본 고르기/.test(r.pkT) && /1\/3/.test(r.pkT), "접힌 단추에 현재 순번 · 「대본 고르기」: " + r.pkT);
    ok(r.btns.length === 2 && r.btns.every(b => b.w >= 44 && b.h >= 44) && r.pkH >= 44, "단추 크기 " + JSON.stringify(r.btns) + " 고르기 " + r.pkH);
    ok(r.folded && r.baseN === 1, "기준 키워드가 접히지 않음");
    ok(r.sw <= r.W && r.pickR <= r.navR + 1 && r.pkL >= r.navL, `가로 넘침 ${r.sw}>${r.W}`);
    ok(r.sels.includes("꾸민 긴 제목") && r.sels.includes("3편 중 1번째"), "읽어 주는 이름에 현재 제목 · 순번이 없음: " + r.sels.slice(0, 60));
    noErrors();
  });
}

await test("한 편씩 — 이전 · 다음 · 고르기 · 끝에서 막힘 · 복사 칸 원래 자리 유지 · 다시 그려도 · 탭 왕복", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  ok((await ev(`document.querySelector('[data-act=scnav][data-v=prev]').getAttribute('aria-disabled')`)) === "true", "첫 편에서 이전이 안 막힘");
  await clickAct("scnav", "next"); await sleep(150);
  ok((await cards()).join() === "W20261221-1" && (await cnt()) === "2/3", "다음 → 둘째: " + (await cards()) + (await cnt()));
  await ev(`render()`); await sleep(100);
  ok((await cards()).join() === "W20261221-1", "다시 그렸더니 선택이 풀림");
  await pickVal("K3"); await sleep(150);
  ok((await cards()).join() === "K3" && (await cnt()) === "3/3", "고르기 → 셋째: " + (await cards()) + (await cnt()));
  ok((await ev(`!!document.getElementById('sc-3') && !!document.querySelector('[data-copy="sc-3"]')`)), "복사 칸이 원래 자리(sc-3)가 아님");
  ok((await ev(`document.querySelector('[data-act=scnav][data-v=next]').getAttribute('aria-disabled')`)) === "true", "끝에서 다음이 안 막힘");
  await clickAct("scnav", "next"); await sleep(100);
  ok((await cards()).join() === "K3", "끝에서 다음을 눌렀더니 움직임");
  await clickAct("sctab", "post"); await sleep(150);
  ok((await cards()).join() === "P99" && !(await ev(`!!document.querySelector('.sc-nav')`)), "컨펌 후 탭 1편: 카드 한 편 · 고르기 줄 없음");
  await clickAct("sctab", "pre"); await sleep(150);
  ok((await cards()).join() === "K3" && (await cnt()) === "3/3", "컨펌 전 탭으로 돌아오니 선택이 풀림: " + (await cards()));
  await ev(`document.querySelector('[data-act=scnav][data-v=prev]').focus()`); await clickAct("scnav", "prev"); await sleep(150);
  ok((await ev(`document.activeElement && document.activeElement.dataset.v`)) === "prev", "누른 단추에 초점이 안 돌아옴");
  noErrors();
});

await test("한 편씩 — 컨펌하면 이웃 편 · 모두 컨펌하면 0편 · 1편이면 고르기 줄 없음", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  await pickVal("W20261221-1"); await sleep(150);
  await ev(`document.querySelector('.sc-card [data-act=confirm]').click()`); await sleep(500);
  const a = (await cards()).join();
  ok(a === "K3", "가운데 편을 컨펌했더니 이웃 편(K3)이 아님: " + a);
  ok((await cnt()) === "2/2", "남은 컨펌 전 2편의 현재/전체가 아님: " + (await cnt()));
  await ev(`document.querySelector('.sc-card [data-act=confirm]').click()`); await sleep(500);
  ok((await cards()).length === 1 && (await cards())[0] === "P12" && !(await ev(`!!document.querySelector('.sc-nav')`)), "남은 한 편(P12)만 · 고르기 줄 없음: " + (await cards()));
  await ev(`document.querySelector('.sc-card [data-act=confirm]').click()`); await sleep(500);
  ok((await cards()).length === 0 && (await ev(`/컨펌 전 대본이 없어요/.test(document.getElementById('view').textContent) && !document.querySelector('.sc-nav')`)), "0편: 카드 · 고르기 줄이 남음");
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT1 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  ok((await cards()).join() === "P12" && !(await ev(`!!document.querySelector('.sc-nav')`)), "1편: 카드 한 편 · 고르기 줄 없음");
  noErrors();
});

await test("한 편씩 — 지운 편을 고르고 있다가 지우면 이웃 편(유효한 선택)", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  await pickVal("K3"); await sleep(150);
  await ev(`goneSet("script:K3", true, "세 번째 컨펌 전 편")`).catch(() => {}); await sleep(500);
  const a = (await cards()).join(), n = await cnt();
  ok(a && a !== "K3" && n === "2/2", "지운 뒤 선택이 유효하지 않음: " + a + " " + n);
  noErrors();
});

for (const w of [390, 1280]) {
  await test(`${w} 긴 글을 읽던 중 — 고르기 줄이 머리말 밑에 붙고 · 다음 단계 줄과 안 겹치고 · 바꿔도 맨 위까지 안 올라감`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w, seed: CT3 });
    await waitFor(ready3, 10000, "대본 카드"); await sleep(400);
    await ev(`window.scrollTo(0, 1500)`); await sleep(400);
    const r = await ev(`(() => { const q = s => document.querySelector(s), r = e => e.getBoundingClientRect(), hd = q('header'), nav = q('.sc-nav'), nb = q('.nbar');
      return { y: scrollY, hdB: r(hd).bottom, navT: r(nav).top, navB: r(nav).bottom, nbT: nb ? r(nb).top : 9999, nbB: nb ? r(nb).bottom : 9999, vh: innerHeight }; })()`);
    ok(r.y > 600, "길게 안 내려감 " + r.y);
    ok(Math.abs(r.navT - Math.max(0, r.hdB)) <= 2, `고르기 줄이 머리말 바로 밑이 아님: 줄 ${r.navT} · 머리말 끝 ${r.hdB}`);
    ok(r.navB <= r.nbT || r.nbB <= r.navT, `다음 단계 줄과 겹침: 고르기 ${r.navT}-${r.navB} · 다음 ${r.nbT}-${r.nbB}`);
    await clickAct("scnav", "next"); await sleep(300);
    const r2 = await ev(`(() => { const q = s => document.querySelector(s), r = e => e.getBoundingClientRect(); return { y: scrollY, cardT: r(q('.sc-card')).top, navB: r(q('.sc-nav')).bottom, sk: q('.sc-card').dataset.sk }; })()`);
    ok(r2.sk === "W20261221-1", "다음으로 안 바뀜 " + r2.sk);
    ok(r2.y > 200, "바꿨더니 맨 위까지 올라감 " + r2.y);
    ok(r2.cardT >= r2.navB - 2 && r2.cardT < r2.navB + 60, `새 카드 머리가 고르기 줄 바로 밑이 아님: 카드 ${r2.cardT} · 줄 끝 ${r2.navB}`);
    noErrors();
  });
}

await test("주소 ?b=&sc=#script 직접 열기 · scGo 왕복 · 4초 맞추기 중 다른 편을 골라도 끌려가지 않음", async () => {
  await open("/content-plan/index.html?b=t1&sc=K3#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(500);
  ok((await cards()).join() === "K3" && (await cnt()) === "3/3", "sc=K3 로 열었는데 그 편이 아님: " + (await cards()));
  await pickVal("P12"); await sleep(1500);   // 맞추기(SC_HOLD) 4초 안에 손으로 다른 편
  ok((await cards()).join() === "P12", "손으로 고른 편이 맞추기에 끌려 되돌아감: " + (await cards()));
  ok(!(await ev(`/[?&]sc=/.test(location.search)`)), "손으로 고른 뒤에도 주소에 sc 가 남음");
  await ev(`scGo("K3", "refpage")`); await sleep(300);
  ok((await ev(`tab`)) === "refpage", "참고 페이지로 안 감");
  await ev(`scGo("W20261221-1", "script")`); await sleep(600);
  ok((await cards()).join() === "W20261221-1" && (await cnt()) === "2/3", "scGo 로 돌아왔는데 그 편이 아님: " + (await cards()));
  await ev(`scGo("P99", "script")`); await sleep(600);
  ok((await cards()).join() === "P99" && (await ev(`ui.scT`)) === "post", "컨펌한 편으로 scGo 하면 컨펌 후 탭 · 그 편");
  await ev(`scGo("없는열쇠", "script")`); await sleep(400);
  ok((await cards()).length === 1, "없는 열쇠: 유효한 한 편이 보여야 함");
  noErrors();
});

/* ───── 🪟 대본 고르기 창 — 세 편 제목이 한눈에 (2026-12-25 동욱 「쇼핑몰 옵션처럼 · 스크롤해서 고르는 식 말고」) ───── */
const SCR7 = { updatedAt: iso(-3600000), items: Array.from({ length: 7 }, (_, n) => mk("m" + (n + 1), "M" + (n + 1), n === 0 ? LONG : n === 4 ? LONG + " 그리고 다섯 번째 편만의 아주 긴 꼬리말까지 붙여서 줄바꿈이 몇 번이나 되는지 봅니다" : "일곱 편 중 " + (n + 1) + "번째 제목")) };
const CT7 = { "ct.data/t1": brand("t1", "시험 활성", 1), "ct.data/t1.kw": KW, "ct.data/t1.script": SCR7, "ct.set/t1": SET1 };
const dlgOpen = () => ev(`!!(document.getElementById('sc-dlg') && document.getElementById('sc-dlg').open)`);
const viewport = (w, h) => P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
const key = k => P.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: k === "Escape" ? 27 : 0 }).then(() => P.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: k === "Escape" ? 27 : 0 }));
const geo = () => ev(`(() => { const d = document.getElementById('sc-dlg'), r = e => e.getBoundingClientRect(), dr = r(d), os = [...d.querySelectorAll('.sc-opt')], hd = document.querySelector('header'), nb = document.querySelector('.nbar');
  const cover = e => { if (!e) return true; const q = r(e), t = document.elementFromPoint(q.left + q.width / 2, Math.min(innerHeight - 2, q.top + q.height / 2)); return !!t && !e.contains(t) };
  return { dl: dr.left, dr: dr.right, dt: dr.top, db: dr.bottom, W: innerWidth, H: innerHeight, scroll: d.scrollHeight - d.clientHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    ls: os.map(o => Math.round(r(o).left)), ts: os.map(o => Math.round(r(o).top)), ws: os.map(o => Math.round(r(o).width)), titles: os.map(o => o.querySelector('.sc-ot').firstChild.textContent), clip: os.some(o => { const t = o.querySelector('.sc-ot'); return t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1 }),
    on: os.filter(o => o.classList.contains('on')).length, cur: os.filter(o => o.getAttribute('aria-current') === 'true').length, ck: os.filter(o => o.classList.contains('on')).map(o => getComputedStyle(o.querySelector('.sc-ck')).display).join(),
    bgOn: (os.find(o => o.classList.contains('on')) ? getComputedStyle(os.find(o => o.classList.contains('on'))).backgroundColor : ''), bgOff: (os.find(o => !o.classList.contains('on')) ? getComputedStyle(os.find(o => !o.classList.contains('on'))).backgroundColor : ''),
    hdCovered: cover(hd), nbCovered: cover(nb), focusOn: document.activeElement && document.activeElement.classList.contains('on'), focusIn: d.contains(document.activeElement), nos: os.map(o => o.querySelector('.sc-no').textContent) }; })()`);

for (const [w, h] of [[320, 568], [320, 650], [360, 650], [390, 844], [430, 932], [650, 800], [1280, 900]]) {
  await test(`${w}x${h} 고르기 창 — 세 제목 전체가 한눈에 · ${w >= 700 ? "3열" : "가로폭 다 쓰는 3행"} · 스크롤 없이 · 머리말 · 다음 단계 줄에 안 가림 · 지금 편 색 + ✓`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w, seed: CT3 });
    await viewport(w, h); await sleep(200);
    await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
    ok(await ev(`[...document.querySelectorAll('.sc-nav button')].every(b => {const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})`), "첫 화면에서 대본 선택 단추가 가려짐");
    ok(await ev(`(() => { const b = document.getElementById('sc-pick'); return !!b && !document.getElementById('sc-pick').matches('select') && !document.querySelector('.sc-nav select') && /대본 고르기/.test(b.textContent) && b.textContent.includes('1/3') })()`), "접힌 줄: 순번 + 「대본 고르기」 단추가 아님(select 가 남음)");
    await ev(`document.getElementById('sc-pick').click()`); await sleep(150);
    ok(await dlgOpen(), "단추를 눌러도 창이 안 열림");
    ok((await ev(`document.getElementById('sc-pick').getAttribute('aria-expanded')`)) === "true", "열렸는데 aria-expanded 가 true 아님");
    const g = await geo();
    ok(g.titles.length === 3 && g.titles[0] === LONG && g.titles[1] === "짧은 제목" && g.titles[2] === "세 번째 컨펌 전 편", "세 제목 전체가 안 보임: " + JSON.stringify(g.titles));
    ok(g.nos.join() === "1,2,3", "번호 " + g.nos);
    ok(!g.clip, "제목이 잘림(줄바꿈 안 됨)");
    ok(g.dl >= 0 && g.dr <= g.W + 0.5 && g.dt >= 0 && g.db <= g.H + 0.5, `창이 화면 밖: ${JSON.stringify([g.dl, g.dr, g.dt, g.db, g.W, g.H])}`);
    ok(g.scroll <= 1, "창 안을 스크롤해야 보임: " + g.scroll);
    ok(g.sw <= g.cw, "가로 넘침");
    if (w >= 700) ok(new Set(g.ls).size === 3 && new Set(g.ts).size === 1, "큰 화면은 가로 3열: " + g.ls + " / " + g.ts);
    else ok(new Set(g.ls).size === 1 && new Set(g.ts).size === 3 && g.ws[0] >= g.dr - g.dl - 44, "좁은 폰은 가로폭 다 쓰는 3행: " + g.ls + " / " + g.ts + " / " + g.ws);
    ok(g.on === 1 && g.cur === 1 && g.ck !== "none" && g.ck !== "" && g.bgOn !== g.bgOff, `지금 편 표시(색 · ✓ · aria-current): ${JSON.stringify([g.on, g.cur, g.ck, g.bgOn, g.bgOff])}`);
    ok(g.hdCovered && g.nbCovered, `머리말/다음 단계 줄이 창을 가림 · 창이 그 밑에 깔림: ${g.hdCovered} ${g.nbCovered}`);
    ok(g.focusOn && g.focusIn, "열릴 때 초점이 지금 고른 편에 없음");
    ok(!(await ev(`!!document.querySelector('#sc-dlg .sc-pg')`)), "3편이면 쪽 넘기기가 없어야 함");
    noErrors();
  });
}

await test("고르기 창 — 한 번 눌러 닫히며 그 한 편으로 · 취소(ESC · 닫기 · 바깥) · 초점 돌아옴 · 이전/다음 · 다시 그려도 유지", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  await ev(`document.getElementById('sc-pick').click()`); await sleep(100);
  await ev(`render()`); await sleep(150);
  ok(await dlgOpen() && (await ev(`document.querySelectorAll('#sc-dlg .sc-opt').length`)) === 3, "열린 채 다시 그렸더니 닫히거나 깨짐");
  await key("Escape");
  await waitFor(`!document.getElementById("sc-dlg").open && document.activeElement.id === "sc-pick"`, 2000, "ESC 닫힘과 초점 복귀");
  ok(!(await dlgOpen()) && (await cards()).join() === "P12", "ESC 로 안 닫히거나 선택이 바뀜");
  ok((await ev(`document.activeElement && document.activeElement.id`)) === "sc-pick", "ESC 뒤 초점이 고르기 단추로 안 돌아옴");
  await ev(`document.getElementById('sc-pick').click()`); await sleep(100);
  await ev(`document.querySelector('#sc-dlg [data-scclose]').click()`); await sleep(100);
  ok(!(await dlgOpen()) && (await cards()).join() === "P12", "닫기 단추가 안 닫음");
  await ev(`document.getElementById('sc-pick').click()`); await sleep(100);
  await ev(`document.getElementById('sc-dlg').click()`); await sleep(100);
  ok(!(await dlgOpen()) && (await cards()).join() === "P12", "바깥을 눌러도 안 닫힘");
  await ev(`document.getElementById('sc-pick').click()`); await sleep(100);
  await ev(`document.querySelector('#sc-dlg .sc-opt:nth-child(3)').click()`); await sleep(300);
  ok(!(await dlgOpen()) && (await cards()).join() === "K3" && (await cnt()) === "3/3", "세 번째를 한 번 눌렀는데 그 편으로 안 감: " + (await cards()) + (await cnt()));
  ok((await ev(`document.activeElement && document.activeElement.id`)) === "sc-pick", "고른 뒤 초점이 고르기 단추로 안 돌아옴");
  await ev(`document.getElementById('sc-pick').click()`); await sleep(100);
  ok((await ev(`document.querySelector('#sc-dlg .sc-opt.on .sc-no').textContent`)) === "3", "다시 열었더니 지금 편(3)이 표시 안 됨");
  await key("Escape"); await sleep(100);
  await clickAct("scnav", "prev"); await sleep(150);
  ok((await cards()).join() === "W20261221-1" && (await cnt()) === "2/3", "이전이 그대로 안 됨");
  await clickAct("sctab", "post"); await sleep(150);
  ok(!(await ev(`!!document.getElementById('sc-pick')`)), "1편인 탭에 고르기 단추가 있음");
  noErrors();
});

for (const w of [390, 1280]) {
  await test(`${w} 고르기 창 — 7편 · 세 편씩 쪽 넘기기(지금 편이 있는 쪽부터 · 스크롤 목록 아님) · 긴 제목 줄바꿈`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w, seed: CT7 });
    await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
    await ev(`document.getElementById('sc-pick').click()`); await sleep(120);
    let g = await geo();
    ok(g.nos.join() === "1,2,3" && g.on === 1, "첫 쪽 1~3: " + g.nos);
    ok(await ev(`document.querySelector('#sc-dlg .sc-pg').textContent.includes('1 / 3 쪽') && document.querySelector('#sc-dlg [data-scpg=prev]').getAttribute('aria-disabled') === 'true'`), "쪽 표시 · 첫 쪽에서 앞이 안 막힘");
    ok(!g.clip && g.scroll <= 1, `긴 제목: 잘림 ${g.clip} · 스크롤 ${g.scroll}`);
    await ev(`document.querySelector('#sc-dlg [data-scpg=next]').click()`); await sleep(100);
    g = await geo();
    ok(g.nos.join() === "4,5,6" && g.on === 0 && !g.clip && g.scroll <= 1 && g.db <= g.H + 0.5, `둘째 쪽 4~6 (긴 5번 제목 포함): ${g.nos} 잘림 ${g.clip} 스크롤 ${g.scroll}`);
    ok((await ev(`document.activeElement && document.activeElement.dataset.scpg`)) === "next", "쪽을 넘긴 뒤 초점이 그 단추에서 벗어남");
    await ev(`document.querySelector('#sc-dlg [data-scpg=next]').click()`); await sleep(100);
    g = await geo(); ok(g.nos.join() === "7" && (await ev(`document.querySelector('#sc-dlg [data-scpg=next]').getAttribute('aria-disabled')`)) === "true", "마지막 쪽 7 · 뒤가 안 막힘: " + g.nos);
    await ev(`document.querySelector('#sc-dlg .sc-opt').click()`); await sleep(300);
    ok(!(await dlgOpen()) && (await cards()).join() === "M7" && (await cnt()) === "7/7", "다른 쪽의 7번을 눌렀는데 그 편이 아님: " + (await cards()) + (await cnt()));
    await ev(`document.getElementById('sc-pick').click()`); await sleep(120);
    ok((await geo()).nos.join() === "7" && (await ev(`document.querySelector('#sc-dlg .sc-pg').textContent.includes('3 / 3 쪽')`)), "다시 열면 지금 편(7)이 있는 쪽(3쪽)부터");
    await key("Escape"); await sleep(100);
    await pickVal("M5"); await sleep(250);
    ok((await cards()).join() === "M5" && (await cnt()) === "5/7", "5번 고르기: " + (await cards()));
    await ev(`document.getElementById('sc-pick').click()`); await sleep(120);
    ok((await geo()).nos.join() === "4,5,6", "5번이면 둘째 쪽(4~6)부터 열려야 함: " + (await geo()).nos);
    await key("Escape"); await sleep(100);
    noErrors();
  });
}

/* ───── 직접 열기 — ct.data 먼저 · ct.set 나중 (2026-12-25 Codex 검수: 컨펌 전 W1~3 · 후 W4·5 에서 ?sc=W20261221-5 가 컨펌 전 3/3 W3 으로 열림) ───── */
const W = n => "W20261221-" + n;
const SCRW = { updatedAt: iso(-3600000), items: [1, 2, 3, 4, 5].map(n => mk("w" + n, W(n), "시험 대본 " + n + "번", { status: "대기" })) };
const SCRP = { updatedAt: iso(-3600000), items: [mk("p1", "Q1", "다른 브랜드 컨펌 전 하나"), mk("p2", "Q2", "다른 브랜드 컨펌 전 둘")] };
const SET_W = Object.assign({}, SET1, { confirm: { [W(4)]: { at: "2026-12-01T00:00:00Z", title: "시험 대본 4번" }, [W(5)]: { at: "2026-12-01T00:00:00Z", title: "시험 대본 5번" } } });
const CTW = { "ct.data/t1": brand("t1", "시험 활성", 1), "ct.data/t1.kw": KW, "ct.data/t1.script": SCRW, "ct.set/t1": SET_W,
  "ct.data/t2": brand("t2", "시험 둘째", 2), "ct.data/t2.kw": KW, "ct.data/t2.script": SCRP, "ct.set/t2": SET1 };
const preLive = `typeof RAW !== "undefined" && RAW.t1 && !SETS_LIVE && document.querySelector('#view .sc-card')`;
const openLate = (path, ms = 1500) => open(path, { w: 390, seed: CTW, local: { __setDelay: ms } });
const live = `SETS_LIVE && (ui.scT === "post" || ui.scT === "pre")`;
const tabNow = () => ev(`ui.scT`);

await test("직접 열기 — ct.data 먼저 · ct.set 늦게: 컨펌 후 W5 가 컨펌 후 탭 2/2 로 열리고 주소 sc 는 뒤에 빠짐", async () => {
  await openLate(`/content-plan/index.html?b=t1&sc=${W(5)}#script`);
  await waitFor(preLive, 10000, "ct.set 오기 전 첫 그리기");
  ok(/[?&]sc=/.test(await ev(`location.search`)), "컨펌 정보 오기 전에 주소 sc 를 벌써 뺐음(SC_JUMP 소모)");
  ok((await cards()).join() === W(5), "ct.set 오기 전 첫 그리기에서 고른 편이 W5 가 아님: " + (await cards()));
  await waitFor(`SETS_LIVE`, 10000, "ct.set 도착"); await sleep(700);
  ok((await cards()).join() === W(5) && (await tabNow()) === "post" && (await cnt()) === "2/2", `컨펌 정보 뒤에 W5 · 컨펌 후 · 2/2 가 아님: ${await cards()} ${await tabNow()} ${await cnt()}`);
  ok(!(await ev(`/[?&]sc=/.test(location.search)`)), "다 맞춘 뒤에도 주소에 sc 가 남음");
  noErrors();
});

await test("직접 열기 늦은 ct.set — 오기 전에 손으로 다른 편 · 다른 탭을 고르면 뒤늦게 끌려가지 않음", async () => {
  await openLate(`/content-plan/index.html?b=t1&sc=${W(5)}#script`);
  await waitFor(preLive, 10000, "첫 그리기");
  await pickVal(W(2)); await sleep(150);
  await waitFor(`SETS_LIVE`, 10000, "ct.set 도착"); await sleep(1200);
  ok((await cards()).join() === W(2) && (await tabNow()) === "pre", `손으로 고른 W2 가 W5 로 끌려감: ${await cards()} ${await tabNow()}`);
  ok(!(await ev(`/[?&]sc=/.test(location.search)`)), "주소에 sc 가 남음");
  await openLate(`/content-plan/index.html?b=t1&sc=${W(5)}#script`);
  await waitFor(preLive, 10000, "첫 그리기");
  await clickAct("sctab", "post"); await sleep(150);
  await waitFor(`SETS_LIVE`, 10000, "ct.set 도착"); await sleep(1200);
  ok((await tabNow()) === "post" && (await cards()).join() === W(4), `전/후 탭을 손으로 고른 뒤 W5 로 끌려감: ${await tabNow()} ${await cards()}`);
  await openLate(`/content-plan/index.html?b=t1&sc=${W(5)}#script`);
  await waitFor(preLive, 10000, "첫 그리기");
  await clickAct("sctab", "pre"); await sleep(150);
  await waitFor(`SETS_LIVE`, 10000, "ct.set 도착"); await sleep(1200);
  ok((await tabNow()) === "pre" && (await cards()).length === 1 && (await cards())[0] !== W(5), `컨펌 전 탭을 손으로 고른 뒤 끌려감: ${await tabNow()} ${await cards()}`);
  noErrors();
});

await test("직접 열기 늦은 ct.set — 오기 전에 브랜드를 바꾸면 뒤늦게 끌려오지 않고 · 컨펌 후 탭에 있다가 컨펌 전만 있는 브랜드로 가면 컨펌 전 탭", async () => {
  await openLate(`/content-plan/index.html?b=t1&sc=${W(5)}#script`);
  await waitFor(preLive, 10000, "첫 그리기");
  await ev(`document.querySelector('[data-brand="t2"]').click()`); await sleep(200);
  await waitFor(`SETS_LIVE`, 10000, "ct.set 도착"); await sleep(1200);
  ok((await ev(`cur`)) === "t2" && (await tabNow()) === "pre" && (await cards()).length === 1 && /^Q/.test((await cards())[0]), `브랜드를 바꿨는데 끌려옴: ${await ev(`cur`)} ${await tabNow()} ${await cards()}`);
  /* 이미 컨펌 끝난 뒤: 컨펌 후 탭 → 컨펌 전만 있는 브랜드 */
  await open(`/content-plan/index.html?b=t1&sc=${W(5)}#script`, { w: 390, seed: CTW });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(600);
  ok((await tabNow()) === "post" && (await cards()).join() === W(5), "시작이 컨펌 후 W5 가 아님: " + (await tabNow()) + (await cards()));
  await ev(`document.querySelector('[data-brand="t2"]').click()`); await sleep(400);
  ok((await ev(`cur`)) === "t2" && (await tabNow()) === "pre" && (await cards()).length === 1 && !(await ev(`/아직 컨펌한 대본이 없어요/.test(document.getElementById('view').textContent)`)), `컨펌 전만 있는 브랜드가 빈 컨펌 후 탭으로 열림: ${await tabNow()} ${await cards()}`);
  await ev(`document.querySelector('[data-brand="t1"]').click()`); await sleep(400);
  ok((await ev(`cur`)) === "t1" && (await cards()).length === 1, "돌아온 브랜드에 카드가 없음");
  noErrors();
});

await test("직접 열기 — 컨펌 정보가 바로 오면 기존처럼 한 번에", async () => {
  await open(`/content-plan/index.html?b=t1&sc=${W(5)}#script`, { w: 390, seed: CTW });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(600);
  ok((await cards()).join() === W(5) && (await tabNow()) === "post" && (await cnt()) === "2/2", "바로 오는 경우 W5 · 컨펌 후 · 2/2: " + (await cards()) + (await cnt()));
  ok(!(await ev(`/[?&]sc=/.test(location.search)`)), "바로 온 경우 주소 sc 가 남음");
  noErrors();
});

await test("기준 키워드 · 영상 주제 — 대본 칸에서만 접힘(펴면 다시 그려도 그대로 · 기능 그대로) · 다른 칸은 그대로", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  await ev(`document.querySelector('.base-fold summary').click()`); await sleep(200);
  ok(await ev(`document.querySelector('.base-fold details').open && !!document.getElementById('base-kw-in') && !!document.getElementById('base-topic')`), "펼쳐도 입력칸이 없음");
  await ev(`render()`); await sleep(100);
  ok(await ev(`document.querySelector('.base-fold details').open`), "다시 그렸더니 접힘");
  await ev(`document.querySelector('[data-tab="build"]').click()`); await sleep(300);
  ok(await ev(`!!document.querySelector('.base-bar') && !document.querySelector('.base-fold')`), "구축 칸은 예전처럼 펼친 카드여야 함");
  noErrors();
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
server.close(); chrome.close && chrome.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
