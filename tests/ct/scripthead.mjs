#!/usr/bin/env node
/* 대본 카드 머리(제목 · 날짜 · 회차 · 컨펌 상태 · 🔖) — 긴 제목이 폰(320~430)에서 1~2글자씩 세로로 찌그러지지 않고 가로로 읽히는지 (2026-12-25 동욱 「이오류고쳐」).
   조립본(../content-plan) 그대로 머리 없는 Chrome 으로 · 서버는 가짜 · 바깥 연결 막음 · 자료는 꾸민 글만(실제 원고 · 브랜드 아님).
   돌리기: python3 build.py && node tests/ct/scripthead.mjs
   1 폭 320 · 360 · 390 · 430 · 1280 — 제목이 한 줄 이상 폭을 받고(줄 수 ≤ 글자수/6 + 2) · 가로 넘침 없음 · 머리 안 단추/정보가 카드 밖으로 안 나감
   2 같은 폭에서 🔖 · ✅ 컨펌 · 컨펌 취소 · 대본 복사 단추 높이 44 이상
   (2026-12-25 동욱 「대본 3개를 한번에 보지않고 나눠서 · 스크롤 하지말고 정해서」) 3 한 편씩: 카드는 늘 한 편 · 첫 화면(스크롤 0)에 컨펌 탭 · 이전/현재·전체/다음 · 대본 고르기가 보이고 기준 키워드는 접힘
   4 이전 · 다음 · 고르기 — 복사 칸 sc-<원래 자리> 유지 · 끝에서 막힘 · 다시 그려도 · 컨펌 전/후 탭을 왕복해도 그 편 · 컨펌하면 이웃 편 · 0/1편 5 긴 글을 읽던 중에도 고르기 줄이 머리말 밑에 붙고(아래 다음 단계 줄과 안 겹침) 바꾸면 맨 위까지 안 올라감
   7 (2026-12-26) 고르기 = 기기 기본 목록(select) · 카드 맨 위 ✅ 컨펌 · 📦 보관 · 🗑 지우기 · 보관 탭 · 빠른 두 번 누르기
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
const PART = (process.env.CT_PART || "1/1").split("/").map(Number); let nth = 0;   /* CT_PART=1/3 — 나눠서 동시에 돌리기 (기본은 전부) */
const ONLY = process.env.CT_ONLY || "";   /* CT_ONLY=끝낸 — 이름에 그 말이 든 시험만 */
async function test(name, fn) { if (ONLY && !name.includes(ONLY)) return; if (nth++ % PART[1] !== PART[0] - 1) return;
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
const pickVal = id => ev(`(() => { const e = document.getElementById('sc-pick'); e.focus(); e.value = ${JSON.stringify(id)}; e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);   /* 기기 기본 고르기 목록에서 그 편을 고름 */

for (const w of [320, 360, 390, 430, 1280]) {
  await test(`${w} 한 편씩 — 첫 화면에 컨펌 탭 · 이전/현재·전체/다음 · 고르기 · 카드 한 편 · 기준 키워드 접힘 · 단추 44 · 넘침 없음`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w, seed: CT3 });
    await waitFor(ready3, 10000, "대본 카드"); await sleep(400);
    ok((await cards()).join() === "P12", "카드가 한 편이 아님: " + (await cards()).join());
    const r = await ev(`(() => { const q = s => document.querySelector(s), r = e => e.getBoundingClientRect(), vh = innerHeight, nav = q('.sc-nav'), tabs = q('.sc-tabs'), pk = q('#sc-pick'), card = q('.sc-card'),
      bb = q('.base-fold'), btns = [...nav.querySelectorAll('.sc-step')].map(b => ({ w: r(b).width, h: r(b).height }));
      return { y: scrollY, navB: r(nav).bottom, tabsB: r(tabs).bottom, tabsT: r(tabs).top, navT: r(nav).top, pkH: r(pk).height, pkT: pk.selectedOptions[0].textContent, grp: pk.querySelector('optgroup').label, nOpt: pk.options.length, cardT: r(card).top, vh, cnt: q('.sc-cnt').textContent, btns,
        folded: !!bb && !bb.querySelector('details').open, baseN: document.querySelectorAll('.base-bar').length, sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth, pickR: r(pk).right, navR: r(nav).right, navL: r(nav).left, pkL: r(pk).left,
        sels: pk.getAttribute('aria-label') }; })()`);
    ok(r.y === 0, "스크롤 0이 아님 " + r.y);
    ok(r.tabsB <= r.navT + 1 && r.navB < r.vh, `고르기 줄이 첫 화면 밖: ${r.navB} / ${r.vh}`);
    ok(r.cardT < r.vh - 40, `첫 카드 머리가 첫 화면 밖: ${r.cardT} / ${r.vh}`);
    ok(r.cnt === "1/3" && r.pkT.includes(LONG) && r.grp === "⏳ 컨펌 전 3" && r.nOpt === 3, "목록에 순번 · 지금 제목 · 묶음 이름 · 세 편: " + r.cnt + r.pkT + r.grp);
    ok(r.btns.length === 2 && r.btns.every(b => b.w >= 44 && b.h >= 44) && r.pkH >= 44, "단추 크기 " + JSON.stringify(r.btns) + " 고르기 " + r.pkH);
    ok(r.folded && r.baseN === 1, "기준 키워드가 접히지 않음");
    ok(r.sw <= r.W && r.pickR <= r.navR + 1 && r.pkL >= r.navL, `가로 넘침 ${r.sw}>${r.W}`);
    ok(r.sels.includes("대본 고르기"), "읽어 주는 이름이 없음: " + r.sels.slice(0, 60));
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

/* ───── 위 단추 · 📦 보관 · 고르기 목록 (2026-12-26 동욱 「대본고르기도 이렇게 해줘 그리고 아카이브 또는 삭제 컨펌버튼 위에서 바로하게」) ───── */
const viewport = (w, h) => P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
const doClick = act => ev(`document.querySelector('.sc-do [data-act="${act}"]').click()`);
const tabsTxt = () => ev(`[...document.querySelectorAll('.sc-tabs button')].map(b => b.textContent).join(" | ")`);
for (const [w, h] of [[320, 568], [390, 844], [1280, 900]]) {
  await test(`${w}x${h} 위 단추 — 제목보다 위 · 첫 화면 안 · 한 줄 · 44 이상 · 안 가림 · 고르기 목록이 눌림`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w, seed: CT3 });
    await viewport(w, h); await waitFor(ready3, 10000, "대본 카드"); await sleep(400);
    const g = await ev(`(() => { const r = e => e.getBoundingClientRect(), hit = b => { const q = r(b), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return q.top >= 0 && q.bottom <= innerHeight && !!t && (b === t || b.contains(t)) };
      const bs = [...document.querySelectorAll('.sc-do .btn')], h3 = document.querySelector('.sc-card h3');
      return { t: bs.map(b => b.textContent), hs: bs.map(b => r(b).height), tops: new Set(bs.map(b => Math.round(r(b).top))).size, hit: bs.map(hit), above: bs.every(b => r(b).bottom <= r(h3).top), clip: bs.some(b => b.scrollWidth > b.clientWidth + 1),
        pick: hit(document.getElementById('sc-pick')), dlg: !!document.getElementById('sc-dlg'), sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth }; })()`);
    ok(g.t.join() === "✅ 컨펌,📦 보관,🗑 지우기", "단추 " + g.t); ok(g.tops === 1 && g.above && !g.clip, "한 줄 · 제목 위 · 글 잘림 " + JSON.stringify(g));
    ok(g.hs.every(x => x >= 44), "높이 " + g.hs); ok(g.hit.every(Boolean) && g.pick, "가려진 단추 " + JSON.stringify(g)); ok(g.sw <= g.W && !g.dlg, "가로 넘침 · 옛 창");
    noErrors();
  });
}
await test("📦 보관 — 서버에 한 칸만 · 다음 편 · 되돌리기 · 보관 탭에서 읽고 꺼내기 · 새로고침 뒤에도 · 레퍼런스 보기에서 빠짐", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  ok((await tabsTxt()) === "⏳ 컨펌 전 · 3 | ✅ 컨펌 후 · 1", "처음 탭 " + (await tabsTxt()));
  await doClick("scarch"); await waitFor(`document.querySelector('.undo-toast')`, 4000, "보관 알림");
  let d = await srv("ct.set/t1"); ok(d.scArch && d.scArch.P12 && d.confirm.P99 && d.pin["가단어 연관"] && !(d.gone || {})["script:P12"], "서버 값 " + JSON.stringify(d));
  ok((await cards()).join() === "W20261221-1" && (await cnt()) === "1/2" && (await tabsTxt()).endsWith("📦 보관 · 1"), "다음 편 · 탭: " + (await cards()) + (await tabsTxt()));
  ok((await ev(`wtScripts().map(scKey).join()`)) === "W20261221-1,P99,K3", "레퍼런스 보기에 보관한 편이 남음");
  ok(await ev(`[...document.querySelectorAll('.sc-do .btn')].every(b => { const q = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)) })`), "되돌리기 알림이 다음 편 단추를 가림");
  ok(/보관했어요/.test(await ev(`document.querySelector('.undo-toast').textContent`)), "알림 글");
  await ev(`document.querySelector('.undo-toast [data-act=undo]').click()`); await waitFor(`!isArch("P12")`, 4000, "되돌리기");
  d = await srv("ct.set/t1"); ok(!d.scArch.P12 && (await tabsTxt()) === "⏳ 컨펌 전 · 3 | ✅ 컨펌 후 · 1", "되돌린 뒤 " + (await tabsTxt()));
  await sleep(500); await pickVal("P12"); await sleep(100); await doClick("scarch"); await waitFor(`isArch("P12")`, 4000, "다시 보관");
  await clickAct("sctab", "arch"); await sleep(150);
  ok((await cards()).join() === "P12" && /꾸민 대본 70번째/.test(await ev(`document.querySelector('.sc-card').textContent`)), "보관 탭에서 본문이 안 읽힘");
  ok(!(await ev(`!!document.querySelector('.sc-card [data-act=confirm]')`)), "보관한 편에 컨펌 단추");
  await sleep(500); await doClick("scunarch"); await waitFor(`!isArch("P12")`, 4000, "꺼내기"); await sleep(200);
  ok((await tabsTxt()) === "⏳ 컨펌 전 · 3 | ✅ 컨펌 후 · 1" && (await ev(`ui.scT`)) === "pre" && (await cards()).length === 1, "꺼낸 뒤 빈 보관 탭에 남음");
  noErrors();
});
await test("📦 컨펌한 편 보관 — 컨펌은 그대로 · 주소로 열면 보관 탭 · 꺼내면 컨펌 후로", async () => {
  await open("/content-plan/index.html?b=t1&sc=P99#script", { w: 390, seed: Object.assign({}, CT3, { "ct.set/t1": Object.assign({}, SET_C, { scArch: { P99: "2026-12-02T00:00:00Z" } }) }) });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(600);
  ok((await cards()).join() === "P99" && (await ev(`ui.scT`)) === "arch", "보관한 편 주소: " + (await cards()) + (await ev(`ui.scT`)));
  await doClick("scunarch"); await waitFor(`!isArch("P99")`, 4000, "꺼내기"); await clickAct("sctab", "post"); await sleep(150);
  ok((await cards()).join() === "P99" && (await srv("ct.set/t1")).confirm.P99, "컨펌이 사라짐");
  ok((await ev(`[...document.querySelectorAll('.sc-do .btn')].map(b => b.textContent).join()`)) === "컨펌 취소,📦 보관,🗑 지우기", "컨펌 후 단추");
  noErrors();
});
await test("위 단추 — 빠르게 두 번 눌러도 한 편만 · 지우기와 되돌리기", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  await doClick("gone"); await doClick("gone"); await sleep(400);
  ok((await cnt()) === "1/2" && (await cards()).join() === "W20261221-1", "두 번 눌러 두 편이 지워짐 " + (await cnt()));
  await ev(`document.querySelector('.undo-toast [data-act=undo]').click()`); await sleep(400);
  ok((await cnt()) === "2/3" || (await cnt()) === "1/3", "되돌리기 " + (await cnt()));
  await sleep(700); await doClick("confirm"); await doClick("confirm"); await sleep(400);
  ok(Object.keys((await srv("ct.set/t1")).confirm).length === 2, "두 번 눌러 두 편이 컨펌됨");
  noErrors();
});
const IDLE = `(window.__q !== SET_Q.t1 && (window.__q = SET_Q.t1, window.__qd = false, Promise.resolve(SET_Q.t1).then(() => { window.__qd = true }, () => { window.__qd = true })), window.__qd) && !SET_FL.t1 && !(PEND.t1 || []).length`;   /* 저장 줄이 비었나 */
const remote = js => ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ct.set/t1"].data)); ${js}; d.updatedAt = new Date().toISOString(); window.__fakeRemoteSet("ct.set/t1", d); return true; })()`);
const start = async (local = {}) => { await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3, local }); await waitFor(ready3, 10000, "대본 카드"); await sleep(300); };
const LS = (k, v) => ev(`localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)})`);
await test("저장 — 컨펌 · 보관 · 지우기 · 다른 설정을 느린 서버에서 연달아 눌러도 모두 남음 · 서버에만 있던 값도 그대로", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  await LS("__latp", JSON.stringify({ "ct.set/": 500 }));
  await ev(`scConfirm("t1", "P12", true, "가"); scArchSet("t1", "K3", true, "나"); setS({ topic: "꾸민 주제" }); dfGoneSafe("t1", "W20261221-1", true, "다"); true`);
  await waitFor(IDLE, 12000, "저장 끝"); await sleep(200);
  const d = await srv("ct.set/t1");
  ok(d.confirm.P12 && d.confirm.P99 && d.scArch.K3 && d.topic === "꾸민 주제" && d.gone["script:W20261221-1"], "사라진 값: " + JSON.stringify(d));
  await ev(`setS({ topic: "둘째" }); scArchSet("t1", "P12", true, "가"); true`);
  await waitFor(IDLE, 12000, "저장 끝 2"); await sleep(200);
  const e = await srv("ct.set/t1"); ok(e.topic === "둘째" && e.scArch.P12 && e.scArch.K3 && e.confirm.P12, "통째 저장 뒤 보관: " + JSON.stringify(e));
  noErrors();
});
await test("저장 줄 — 설정을 연달아 바꾸고 컨펌해도 둘 다 남음(🔖 끄기 포함) · 후보(cand)도 같이", async () => {
  await start(); await LS("__latp", JSON.stringify({ "ct.set/": 400 }));
  await ev(`setS({ topic: "하나" }); setS({ pin: { "둘째 키워드": 1 }, tplApply: { P12: { layers: {}, prompt: "꾸민", title: "가" } } }); scConfirm("t1", "P12", true, "가"); true`);
  await waitFor(IDLE, 12000, "저장 끝"); let d = await srv("ct.set/t1");
  ok(d.topic === "하나" && d.pin["둘째 키워드"] && !d.pin["가단어 연관"] && d.tplApply.P12 && d.confirm.P12 && d.confirm.P99, "연달아 바꾼 값 " + JSON.stringify(d));
  /* 후보가 정말 달라지게 — 유일한 키워드를 빼면 후보가 0개, 다시 넣으면 1개 */
  ok(d.cand.map(x => x.kw).join() === "가단어 연관", "처음 후보 " + JSON.stringify(d.cand));
  await ev(`scConfirm("t1", "K3", true, "나"); setS({ ex: { "가단어 연관": 1 } }); true`); await waitFor(IDLE, 12000, "저장 끝 2"); d = await srv("ct.set/t1");
  ok(d.confirm.K3 && d.ex["가단어 연관"] && d.cand.length === 0, "뺀 뒤 후보 " + JSON.stringify(d.cand));
  noErrors();
});
await test("저장 줄 — 기다리는 사이 다른 기기가 한 컨펌 · 지우기 · 🔖 를 덮지 않음 · 실패한 설정은 다시 보냄", async () => {
  await start(); await LS("__latp", JSON.stringify({ "ct.set/": 500 }));
  await ev(`scArchSet("t1", "K3", true, "나"); setS({ topic: "내 주제", pin: { "가단어 연관": 1, "내 키워드": 1 } }); true`); await sleep(150);
  await remote(`d.confirm.P12 = { at: "2026-12-26T00:00:00Z", title: "가" }; d.gone = { "script:W20261221-1": "2026-12-26T00:00:00Z" }; d.pin["다른 기기"] = 1`);
  await waitFor(IDLE, 15000, "저장 끝"); let d = await srv("ct.set/t1");
  ok(d.confirm.P12 && d.gone["script:W20261221-1"] && d.pin["다른 기기"] && d.pin["내 키워드"] && d.scArch.K3 && d.topic === "내 주제", "덮인 값 " + JSON.stringify(d));
  await LS("__fail", JSON.stringify({ update: "ct.set/", upsert: "ct.set/" })); await ev(`setS({ topic: "끊긴 사이" }); true`); await sleep(1300);
  ok((await ev(`SETS.t1.topic`)) === "끊긴 사이" && (await srv("ct.set/t1")).topic === "내 주제", "실패한 동안 화면 값");
  await LS("__fail", "{}"); await waitFor(IDLE, 12000, "다시 보내기"); ok((await srv("ct.set/t1")).topic === "끊긴 사이", "다시 안 보냄");
  noErrors();
});
await test("저장 줄 — 컨펌이 거절돼도 같이 바꾼 주제는 남음 · 지난 기록에서 누른 것은 돌아와도 실행 안 됨", async () => {
  await start(); await LS("__latp", JSON.stringify({ "ct.set/": 500 }));
  await ev(`scConfirm("t1", "P12", true, "가"); setS({ topic: "남을 주제" }); true`); await sleep(100);
  await remote(`d.gone = { "script:P12": "2026-12-26T00:00:00Z" }`); await waitFor(IDLE, 15000, "저장 끝");
  let d = await srv("ct.set/t1"); ok(!d.confirm.P12 && d.gone["script:P12"] && d.topic === "남을 주제" && (await ev(`SETS.t1.topic`)) === "남을 주제", "거절 뒤 " + JSON.stringify(d));
  await ev(`setS({ topic: "앞 저장" }); PAST = { brand: "t1" }; scConfirm("t1", "K3", true, "나"); dfGoneSafe("t1", "W20261221-1", true, "다"); PAST = null; true`);
  await waitFor(IDLE, 15000, "저장 끝 2"); await sleep(300); d = await srv("ct.set/t1");
  ok(!d.confirm.K3 && !d.gone["script:W20261221-1"] && d.topic === "앞 저장", "지난 기록에서 누른 것이 실행됨 " + JSON.stringify(d));
  noErrors();
});
await test("저장 줄 — 브랜드를 바꾼 뒤 앞 브랜드 알림이 안 뜸 · 답이 없는 저장이 다음 저장을 막지 않음", async () => {
  await start(); await LS("__latp", JSON.stringify({ "ct.set/": 500 }));
  await ev(`scConfirm("t1", "P12", true, "가"); scArchSet("t1", "K3", true, "나"); window.__c = cur; cur = "다른브랜드"; true`);
  await waitFor(IDLE, 12000, "저장 끝"); await sleep(200);
  ok(!(await ev(`!!document.querySelector('#toast.on') || !!ui.undo`)), "다른 브랜드 화면에 알림"); await ev(`cur = window.__c; render(); true`);
  let d = await srv("ct.set/t1"); ok(d.confirm.P12 && d.scArch.K3, "앞 브랜드 저장");
  await ev(`SET_WAIT = 600; window.__r = BRAINY.read; BRAINY.read = function(){ BRAINY.read = window.__r; return new Promise(function(){}) }; scConfirm("t1", "P12", false, "가"); setS({ topic: "막히지 않음" }); true`);
  await waitFor(`/저장 확인이 늦어요/.test((document.getElementById('toast') || {}).textContent)`, 5000, "늦음 알림"); await ev(`SET_WAIT = 20000; true`);
  await waitFor(IDLE, 12000, "다음 저장"); d = await srv("ct.set/t1"); ok(d.topic === "막히지 않음" && d.confirm.P12, "막힘 " + JSON.stringify(d));
  noErrors();
});
await test("다시 보내기 — 그사이 다른 기기가 같은 칸을 바꿨으면 그 값을 둠(실패 · 답만 못 받음 · 충돌) · 알림 · 안 겹치는 값은 보냄", async () => {
  await start(); await LS("__fail", JSON.stringify({ update: "ct.set/" }));
  await ev(`setS({ topic: "A", kwCountry: "US" }); true`); await sleep(700); await remote(`d.topic = "B"`); await LS("__fail", "{}");
  await waitFor(IDLE, 12000, "다시 보내기"); let d = await srv("ct.set/t1");
  ok(d.topic === "B" && d.kwCountry === "US" && (await ev(`SETS.t1.topic`)) === "B", "실패 뒤 " + d.topic + d.kwCountry); ok(/다른 기기에서 바꾼 값/.test(await ev(`document.getElementById('toast').textContent`)), "알림 없음");
  await ev(`window.__p = BRAINY.put; BRAINY.put = function(){ BRAINY.put = window.__p; return window.__p.apply(BRAINY, arguments).then(function(){ throw { code: "unavailable" } }) }; setS({ topic: "A2" }); true`);
  await sleep(500); ok((await srv("ct.set/t1")).topic === "A2", "첫 저장은 닿음"); await remote(`d.topic = "B2"`); await waitFor(IDLE, 12000, "답 못 받음"); ok((await srv("ct.set/t1")).topic === "B2", "답만 못 받은 저장이 되돌림");
  await LS("__latp", JSON.stringify({ "ct.set/": 500 })); await ev(`setS({ topic: "A3" }); true`); await sleep(700); await remote(`d.topic = "B3"`); await waitFor(IDLE, 15000, "충돌"); ok((await srv("ct.set/t1")).topic === "B3", "충돌 뒤 되돌림");
  await LS("__latp", "{}"); await ev(`setS({ topic: "A4" }); true`); await waitFor(IDLE, 12000, "새로 바꿈"); ok((await srv("ct.set/t1")).topic === "A4", "새로 바꾼 값은 저장돼야 함");
  noErrors();
});
await test("느린 연결 — 한 대본에 앞 저장이 끝나기 전 다른 단추는 막힘 · 다른 기기가 지운 편은 보관 안 됨 · 보관한 편은 컨펌 안 됨", async () => {
  for (const [a, b, bad] of [["gone", "scarch", "scArch"], ["scarch", "confirm", "confirm"], ["confirm", "gone", "gone"]]) {
    await start(); await pickVal("P12"); await sleep(100); await LS("__latp", JSON.stringify({ "ct.set/": 550 }));
    await doClick(a); await sleep(600); await doClick(b); ok(/저장하는 중/.test(await ev(`document.getElementById('toast').textContent`)), a + " 중 " + b + " 안 막힘");
    await waitFor(IDLE, 12000, a); await sleep(200); const d = await srv("ct.set/t1"), x = d[bad] || {}; ok(!x.P12 && !x["script:P12"], a + " → " + b + " 둘 다 됨 " + JSON.stringify(d));
  }
  await start(); await LS("__latp", JSON.stringify({ "ct.set/": 400 })); await ev(`scArchSet("t1", "P12", true, "가"); scConfirm("t1", "K3", true, "나"); true`); await sleep(50);
  await remote(`d.gone = { "script:P12": "2026-12-26T00:00:00Z" }; d.scArch = { K3: "2026-12-26T00:00:00Z" }`); await waitFor(IDLE, 15000, "거절");
  const d = await srv("ct.set/t1"); ok(!d.scArch.P12 && !d.confirm.K3 && d.gone["script:P12"], "지운 편 보관 · 보관한 편 컨펌 " + JSON.stringify(d));
  noErrors();
});
await test("★ 다시 보내기 — 그사이 다른 기기가 같은 키워드를 빼기로 했으면 빼기가 남음 · 빼기에서 ★ 로 바꾼 것은 저장", async () => {
  await start(); await LS("__fail", JSON.stringify({ update: "ct.set/" })); await ev(`setS({ pin: Object.assign({}, S().pin, { "새말": 1 }) }); true`); await sleep(700);
  await remote(`d.ex = { "새말": 1 }`); await LS("__fail", "{}"); await waitFor(IDLE, 12000, "다시"); let d = await srv("ct.set/t1");
  ok(d.ex["새말"] && !d.pin["새말"], "빼기가 지워짐 " + JSON.stringify([d.pin, d.ex])); ok(/다른 기기에서 바꾼 값/.test(await ev(`document.getElementById('toast').textContent`)), "알림 없음");
  await LS("__fail", JSON.stringify({ update: "ct.set/" })); await ev(`setS({ pin: Object.assign({}, S().pin, { "새말": 1 }), ex: {} }); true`); await sleep(700); await LS("__fail", "{}");
  await waitFor(IDLE, 12000, "바꿈"); d = await srv("ct.set/t1"); ok(d.pin["새말"] && !d.ex["새말"], "★ 로 바꾼 것이 안 됨 " + JSON.stringify([d.pin, d.ex]));
  noErrors();
});
await test("기준단어 — 설정 도착 전에 넣어도 서버 단어가 남음 · 브랜드 정보 시각이 앞서도 고친 이름이 보임", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3, local: { __setDelay: 1200 } }); await waitFor(`typeof RAW !== "undefined" && RAW.t1 && !SETS_LIVE`, 10000, "도착 전");
  await ev(`setS({ seeds: seedsOf().concat([{ kind: "정체성", word: "새 단어" }]) }); true`); await waitFor(`SETS_LIVE`, 8000, "도착"); await waitFor(IDLE, 8000, "저장");
  ok((await srv("ct.set/t1")).seeds.map(x => x.word).join() === "가단어,새 단어", "단어 " + JSON.stringify((await srv("ct.set/t1")).seeds));
  await ev(`(() => { RAW.t1.profileAt = new Date(Date.now() + 60000).toISOString(); const p = JSON.parse(JSON.stringify(profNow())); p.one = "고친 한 줄"; profSave(p); return true; })()`); await waitFor(IDLE, 8000, "정보");
  ok((await ev(`B().one`)) === "고친 한 줄", "고친 정보가 안 보임 " + (await ev(`B().one`)));
  noErrors();
});
await test("기준단어 — 설정에 칸이 없을 때(브랜드 기본값) 축 이름을 바꿔도 순서 그대로 · 도착 전 같은 단어를 넣어도 한 줄", async () => {
  const sd = ["첫", "둘", "셋"].map((w, i) => ({ kind: "정체성", word: w, axis: i ? "그밖" : "축가" })), S0 = Object.assign({}, SET_C); delete S0.seeds;
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: Object.assign({}, CT3, { "ct.data/t1": Object.assign({}, CT3["ct.data/t1"], { seeds: sd }), "ct.set/t1": S0 }) }); await waitFor(ready3, 10000, "카드"); await sleep(200);
  await ev(`(() => { const p = profNow(); p.identity.axes[0] = "새 축"; profSave(p, {}, { "축가": "새 축" }); return true; })()`); await waitFor(IDLE, 8000, "축");
  let l = (await srv("ct.set/t1")).seeds; ok(l.map(x => x.word).join() === "첫,둘,셋" && l[0].axis === "새 축", "순서 " + JSON.stringify(l));
  await ev(`setS({ seeds: seedsOf().filter(x => x.word !== "둘") }); true`); await waitFor(IDLE, 8000, "빼기"); ok((await srv("ct.set/t1")).seeds.map(x => x.word).join() === "첫,셋", "빼기");
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3, local: { __setDelay: 1200 } }); await waitFor(`typeof RAW !== "undefined" && RAW.t1 && !SETS_LIVE`, 10000, "도착 전");
  await ev(`setS({ seeds: seedsOf().concat([{ kind: "상품", word: "가단어", product: "상품1" }]) }); true`); await waitFor(`SETS_LIVE`, 8000, "도착"); await waitFor(IDLE, 8000, "저장");
  l = (await srv("ct.set/t1")).seeds; ok(l.length === 1 && l[0].kind === "상품", "같은 단어 두 줄 " + JSON.stringify(l));
  await ev(`(() => { const z = new Date(Math.floor(Date.now() / 1000) * 1000).toISOString().replace(".000Z", "Z"); RAW.t1.profileAt = z; SETS.t1.profile = Object.assign(profNow(), { _at: z }); SNAP.t1 = JSON.stringify(SETS.t1); window.__z = z; const p = profNow(); p.one = "초 단위"; profSave(p); return true; })()`); await waitFor(IDLE, 8000, "초");
  ok((await ev(`B().one`)) === "초 단위" && (await srv("ct.set/t1")).profile._at > (await ev(`window.__z`)), "초 단위 시각에서 옛 글로 돌아감");
  ok(await ev(`(() => { const k = SETS.t1.profile._at; RAW.t1.profileAt = new Date(Date.parse(k) - 60000 + 9 * 3600000).toISOString().replace("Z", "+09:00"); return B().one === "초 단위"; })()`), "+09:00 시각을 글자로 견줌");
  noErrors();
});
await test("고르기를 연 사이 다른 기기가 보던 편을 컨펌 — 고른 편과 카드 · 지우는 편이 같음 · 옛 카드로는 컨펌한 편을 못 지움", async () => {
  await start(); await pickVal("P12"); await sleep(100);
  await ev(`(() => { const s = document.getElementById("sc-pick"); s.focus(); SC_OPEN = Date.now(); })()`);
  await remote(`d.confirm.P12 = { at: "2026-12-26T00:00:00Z", title: "가" }`); await sleep(200);
  await doClick("gone"); await sleep(500); ok(!((await srv("ct.set/t1")).gone || {})["script:P12"], "다른 기기가 컨펌한 편이 옛 카드에서 지워짐");
  await start(); await pickVal("P12"); await sleep(100); await ev(`(() => { const s = document.getElementById("sc-pick"); s.focus(); SC_OPEN = Date.now(); })()`);
  await remote(`d.confirm.P12 = { at: "2026-12-26T00:00:00Z", title: "가" }`); await sleep(200); await pickVal("W20261221-1"); await sleep(100);
  ok((await cards()).join() === "W20261221-1", "카드 " + (await cards())); await sleep(500); await doClick("gone"); await sleep(500);
  const d = await srv("ct.set/t1"); ok(d.gone["script:W20261221-1"] && !d.gone["script:P12"], "지운 편 " + JSON.stringify(d.gone));
  noErrors();
});
await test("다른 기기 시계가 1분 빠르거나 느려도 — 컨펌이 화면에 보이고, 다른 기기 값도 받음", async () => {
  const rem = (js, ms) => ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ct.set/t1"].data)); ${js}; d.updatedAt = new Date(Date.now() + ${ms}).toISOString(); window.__fakeRemoteSet("ct.set/t1", d); return true; })()`);
  await start(); await rem(`d.topic = "빠른 기기"`, 60000); await sleep(200); await doClick("confirm"); await waitFor(IDLE, 8000, "컨펌"); await sleep(200);
  ok((await srv("ct.set/t1")).confirm.P12 && (await ev(`!!SETS.t1.confirm.P12`)) && (await cards()).join() !== "P12", "서버만 컨펌됨");
  await rem(`d.topic = "느린 기기"`, -60000); await sleep(200); ok((await ev(`SETS.t1.topic`)) === "느린 기기", "느린 기기 값을 안 받음");
  await sleep(500); await doClick("scarch"); await waitFor(IDLE, 8000, "보관"); ok(await ev(`Object.keys(SETS.t1.scArch || {}).length === 1`), "보관이 화면에 없음");
  noErrors();
});
await test("합치기 — ★ 와 빼기는 하나만 · 설정 도착 전 주제만 바꿔도 뺀 키워드가 후보에 없음 · 🔖 중요 · 씨앗은 줄마다", async () => {
  await start(); await LS("__latp", JSON.stringify({ "ct.set/": 400 }));
  await ev(`setS({ pin: { "가단어 연관": 1, "새말": 1 }, imp: [{ kind: "script", key: "가", label: "가" }], seeds: seedsOf().concat([{ kind: "정체성", word: "나단어" }]) }); true`); await sleep(100);
  await remote(`d.ex = { "새말": 1 }; d.imp = [{ kind: "script", key: "다른 기기", label: "나", memo: "메모" }]; d.seeds.push({ kind: "정체성", word: "다단어" })`); await waitFor(IDLE, 12000, "저장");
  let d = await srv("ct.set/t1"); ok(d.pin["새말"] && !(d.ex || {})["새말"], "둘 다 남음 " + JSON.stringify([d.pin, d.ex]));
  ok(d.imp.map(x => x.key).sort().join() === "가,다른 기기" && d.imp.some(x => x.memo) && d.seeds.map(x => x.word).join() === "가단어,다단어,나단어", "목록 " + JSON.stringify([d.imp, d.seeds]));
  const cc = Object.assign({}, CT3, { "ct.set/t1": Object.assign({}, SET_C, { pin: {}, ex: { "가단어 연관": 1 } }) });
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: cc, local: { __setDelay: 1200 } }); await waitFor(`typeof RAW !== "undefined" && RAW.t1 && RAW["t1.kw"] && !SETS_LIVE`, 10000, "도착 전");
  await ev(`setS({ topic: "먼저 바꿈" }); true`); await waitFor(`SETS_LIVE`, 8000, "도착"); await waitFor(IDLE, 8000, "저장"); d = await srv("ct.set/t1");
  ok(d.topic === "먼저 바꿈" && d.ex["가단어 연관"] && Array.isArray(d.cand) && d.cand.length === 0, "후보 " + JSON.stringify(d.cand));
  noErrors();
});
for (const [w, h] of [[320, 568], [390, 844]]) await test(`${w}x${h} 컨펌 뒤 바로 보관 · 보관 뒤 바로 컨펌 — 알림 둘이 안 겹침`, async () => {
  await start(); await viewport(w, h); await sleep(200);
  const apart = `(() => { const a = document.querySelector('#toast.on'), b = document.querySelector('.undo-toast'); if (!b) return false; if (!a) return true; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.bottom <= q.top || q.bottom <= p.top; })()`;
  await doClick("confirm"); await sleep(650); await doClick("scarch"); await sleep(500); ok(await ev(apart), "컨펌 → 보관 겹침");
  await sleep(200); await doClick("confirm"); await sleep(600); ok(await ev(apart + ` && !!document.querySelector('#toast.on')`), "보관 → 컨펌 겹침");
  noErrors();
});
await test("저장 실패 · 설정 도착 전 · 지난 기록 — 컨펌 · 지우기를 됐다고 하지 않고 서버도 그대로", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  const before = JSON.stringify(await srv("ct.set/t1"));
  await LS("__fail", JSON.stringify({ update: "ct.set/", upsert: "ct.set/" }));
  for (const a of ["confirm", "gone"]) { await doClick(a); await waitFor(`/못했어요/.test((document.getElementById('toast') || {}).textContent)`, 5000, a + " 실패 알림"); ok((await cards()).join() === "P12", a + " 실패인데 화면에서 빠짐"); await ev(`document.getElementById('toast').textContent = ""`); await sleep(500); }
  ok(JSON.stringify(await srv("ct.set/t1")) === before, "실패인데 서버가 바뀜");
  await LS("__fail", "{}"); await ev(`PAST = { brand: "t1" }; scConfirm("t1", "P12", true, "가"); true`); await sleep(400);
  ok(JSON.stringify(await srv("ct.set/t1")) === before, "지난 기록을 보며 컨펌됨"); await ev(`PAST = null; true`);
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3, local: { __setDelay: 1500 } });
  await waitFor(`typeof RAW !== "undefined" && RAW.t1 && !SETS_LIVE && document.querySelector('.sc-do')`, 10000, "설정 도착 전"); await doClick("confirm");
  await waitFor(`SETS_LIVE`, 8000, "설정 도착"); await sleep(500);
  ok((await srv("ct.set/t1")).confirm.P99, "설정 도착 전 컨펌이 앞 컨펌을 지움");
  noErrors();
});
await test("지우기 되돌리기 — 다른 기기가 나중에 다시 지운 기록은 안 건드림 · 컨펌한 편도 지우고 되돌림 · 보관한 편에 영상 단추 없음", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  await doClick("gone"); await waitFor(`document.querySelector('.undo-toast')`, 4000, "지우기 알림");
  await ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ct.set/t1"].data)); d.gone["script:P12"] = "2099-01-01T00:00:00Z"; window.__fakeRemoteSet("ct.set/t1", d); })()`); await sleep(200);
  await ev(`document.querySelector('.undo-toast [data-act=undo]').click()`); await sleep(500);
  ok((await srv("ct.set/t1")).gone["script:P12"] === "2099-01-01T00:00:00Z", "나중 지우기 기록이 사라짐");
  await clickAct("sctab", "post"); await sleep(500); await doClick("gone"); await sleep(400);
  ok((await srv("ct.set/t1")).gone["script:P99"], "컨펌한 편이 안 지워짐");
  await clickAct("sctab", "pre"); await sleep(500); await doClick("scarch"); await sleep(400); await clickAct("sctab", "arch"); await sleep(200);
  ok(!(await ev(`!!document.querySelector('.sc-card [data-act=watchgo]')`)), "보관한 편에 레퍼런스 단추");
  noErrors();
});
for (const h of [568, 844]) await test(`폰 높이 ${h} — 한 편일 때도 위 단추 전체가 첫 화면 · 컨펌 알림이 다음 단추를 안 가림 · 알림 단추 44`, async () => {
  const w = h === 568 ? 320 : 390, whole = `[...document.querySelectorAll('.sc-do .btn')].every(b => b.getBoundingClientRect().bottom <= innerHeight && b.getBoundingClientRect().top >= 0)`;
  await open("/content-plan/index.html?b=t1#script", { w, seed: CT1 }); await viewport(w, h); await waitFor(ready3, 10000, "카드"); await sleep(400);
  ok(await ev(whole), "한 편: 단추가 잘림 " + (await ev(`document.querySelector('.sc-do .btn').getBoundingClientRect().bottom`)));
  await open("/content-plan/index.html?b=t1#script", { w, seed: CT3 }); await viewport(w, h); await waitFor(ready3, 10000, "카드"); await sleep(400);
  await doClick("confirm"); await waitFor(`document.querySelector('#toast.on')`, 4000, "컨펌 알림"); await sleep(400);
  ok(await ev(whole + ` && document.querySelector('.sc-do').getBoundingClientRect().bottom - 13 <= document.getElementById('toast').getBoundingClientRect().top`), "컨펌 알림이 단추를 가림");
  await doClick("scarch"); await waitFor(`document.querySelector('.undo-toast')`, 4000, "보관 알림");
  ok(await ev(`[...document.querySelectorAll('.undo-toast button')].every(b => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().width >= 44)`), "알림 단추 44 미만");
  noErrors();
});
await test("고르기 목록이 열린 동안 맥 자료가 와도 다시 그리지 않음 · 고르면 바로 풀림", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390, seed: CT3 });
  await waitFor(ready3, 10000, "대본 카드"); await sleep(300);
  await ev(`(() => { const e = document.getElementById('sc-pick'); e.dataset.same = "1"; e.focus(); e.dispatchEvent(new Event('pointerdown', { bubbles: true })); renderSoft(); })()`); await sleep(300);
  ok(await ev(`document.getElementById('sc-pick').dataset.same === "1"`), "열린 목록이 다시 그려져 닫힘");
  await pickVal("K3"); await sleep(150);
  ok((await cards()).join() === "K3" && !(await ev(`scPicking()`)), "고른 뒤에도 묶임");
  noErrors();
});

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

/* ───── 「맥이 끝낸 일」 줄이 있어도 카드 맨 위 단추가 아래 「다음」 줄에 안 덮임 (2026-12-27 동욱 「둘다해」) ───── */
const CT_DONE = Object.assign({}, CT3, { "cmd/d1": { from: "content", brand: "t1", kind: "script", status: "끝", result: "꾸민 결과", createdAt: iso(-7200000), doneAt: iso(-3600000) } });
for (const [w, h] of [[320, 568], [375, 667], [360, 700], [390, 740], [360, 780], [393, 821], [390, 844], [402, 874], [430, 932], [1280, 720], [1280, 900]]) await test(`${w}x${h} 끝낸 일 줄이 있을 때 — 첫 화면의 컨펌 · 보관 · 지우기가 아래 줄에 안 덮임`, async () => {
  await open("/content-plan/index.html?b=t1#script", { w, seed: CT_DONE });
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await waitFor(ready3 + ` && document.querySelector('#view .runs')`, 10000, "대본 카드 · 끝낸 일 줄"); await sleep(500);
  const r = await ev(`(() => { const b = [...document.querySelectorAll('.sc-do .btn')], nb = document.querySelector('.nbar'), q = b.map(x => x.getBoundingClientRect());
    return { y: scrollY, n: b.length, top: Math.round(q[0].top), bot: Math.round(Math.max(...q.map(x => x.bottom))), bar: Math.round(nb.getBoundingClientRect().top), pos: getComputedStyle(nb).position, H: innerHeight,
      hit: b.every((x, i) => [q[i].top + 3, q[i].bottom - 3].every(y => { const e = document.elementFromPoint(q[i].left + q[i].width / 2, y); return e && x.contains(e) })), sw: document.documentElement.scrollWidth - innerWidth }; })()`);
  if (process.env.CT_SHOW) console.log("   ", JSON.stringify(r));
  ok(r.y === 0 && r.n === 3 && (h < 600 ? r.pos === "static" : r.hit && r.bot <= r.H), "단추가 덮이거나 화면 밖: "   /* 600 미만은 조금 내려야 다 보임 — 덮는 줄만 없으면 됨 */ + JSON.stringify(r)); ok(r.sw <= 0, "가로 넘침");
  noErrors();
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
server.close(); chrome.close && chrome.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
