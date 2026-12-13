#!/usr/bin/env node
/* ✨ 고른 글 바꿔 보기(src/pick-rewrite.js) 회귀 확인 — 실제로 조립한 앱(course/index.html · ad/index.html)을 머리 없는 Chrome 으로 연다.
   서버(Supabase)와 맥 AI 만 가짜(tests/px/fake-supabase.js)로 바꾸고, 앱 · 받침 shim.js · 고른 글 줄(learn-note.js)은 그대로 돈다.
   바깥 연결 없음(글꼴 · CDN 은 막음) · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/px/run.mjs        (한 가지만: node tests/px/run.mjs 1)
   검수 1 자리 열쇠(강의 · 장) · 2 읽던 위치(창 · 안쪽 칸 · 탭 · 바로 새로고침) · 3 같은 문장 · 같은 낱말 · 겹침 · 4 저장/지우기 실패 되돌림 · 늦은 답 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "./cdp.mjs";
import { SEED, REPEAT, WORD } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return !localStorage.getItem("__noconfirm"); };` });
await P.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function go(path, { fresh = false } = {}) {
  if (fresh) { await P.send("Page.navigate", { url: BASE + "/course/index.html" }); await sleep(300); await ev("localStorage.clear(), sessionStorage.clear(), true"); }
  await P.send("Page.navigate", { url: BASE + path }); await sleep(200);
}
async function reload() { await P.send("Page.reload", { ignoreCache: false }); await sleep(200); }
/* 진짜 고르기 — n 번째로 나오는 글(text)을 Range 로 고르고 selectionchange 를 기다린 뒤 고른 글 줄의 단추를 누른다 */
async function pick(text, nth = 0, scope = ".tb-doc") {
  return ev(`(() => {
    const root = document.querySelector(${JSON.stringify(scope)}); if (!root) return "no-root";
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, k = 0;
    while ((n = tw.nextNode())) { let i = -1, from = 0; while ((i = n.nodeValue.indexOf(${JSON.stringify(text)}, from)) >= 0) {
      if (n.parentElement.closest(".px-new")) { from = i + 1; continue; }
      if (k++ === ${nth}) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + ${JSON.stringify(text)}.length); n.parentElement.scrollIntoView({ block: "center" }); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return "ok"; }
      from = i + 1; } }
    return "not-found";
  })()`);
}
async function pickAndAsk(text, nth, kind = "easy", scope) {
  const r = await pick(text, nth, scope); if (r !== "ok") throw new Error("고르기 실패 " + r);
  await waitFor(`document.querySelector('.ln-pickbar') && !document.querySelector('.ln-pickbar').hidden && document.querySelector('[data-lnext="px-${kind}"]')`, 3000, "고른 글 줄");
  await ev(`document.querySelector('[data-lnext="px-${kind}"]').click(), true`);
}
const toastText = () => ev(`[...document.querySelectorAll('.ln-toast,#toast,[role=status]')].map(x => x.textContent).join(" | ")`);
const pxDocs = () => ev(`Object.entries(window.__fakeDocs()).filter(([p]) => p.startsWith("px.edit/")).map(([p, v]) => ({ p, ...v.data }))`);
async function createEasy(text, nth, scope) {
  await pickAndAsk(text, nth, "easy", scope);
  await waitFor(`document.querySelector('dialog.px-dlg [data-pxgo]')`, 3000, "만들기 창");
  await ev(`document.querySelector('dialog.px-dlg [data-pxgo]').click(), true`);
}
const results = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };
const key = () => ev("window.PX && PX.page ? PX.page() : null");   // 옛 판(51ab4d4)에는 없다 — 그때는 동작만 본다
const okKey = async (want, m) => { const k = await key(); if (k !== null) ok(want instanceof RegExp ? want.test(k) : k === want, m + ": " + k); };
const openCourseBook = async (hash = "#book/0", fresh = true, cid = "cA") => {
  await go("/course/index.html", { fresh });
  await ev(`localStorage.setItem("cr.cid", ${JSON.stringify(cid)}), localStorage.setItem("__ai_delay", "300"), true`);
  await go("/course/index.html" + hash);
  await waitFor(`document.querySelector('.tb-doc') && window.PX && PX.apply && (!PX.page || PX.page())`, 10000, "참고서 화면");
};

/* ── 1. 자리 열쇠: 강의를 바꾸면 #book/0 이 같아도 다른 강의 문장은 그대로 · #book 과 #book/0 은 같은 곳 ── */
await test(1, "강의·장 식별자 — 다른 강의 같은 주소엔 안 바뀌고, 기본 주소와 명시 주소는 같다", async () => {
  await openCourseBook("#book/0");
  await okKey(/^course:cA\|book:p1$/, "열쇠가 강의·장이 아님");
  await createEasy("1번째 문단입니다", 0);
  await waitFor(`document.querySelector('.px-new [data-pxsave]')`, 6000, "초안");
  await ev(`document.querySelector('.px-new [data-pxsave]').click(), true`);
  await waitFor(`!document.querySelector('.px-new [data-pxsave]')`, 3000, "저장");
  await sleep(400);
  const d = await pxDocs(); ok(d.length === 1 && d[0].status === "저장", "저장 문서: " + JSON.stringify(d.map(x => [x.pk, x.status])));
  // 강의나 로 바꾸기 — 같은 #book/0, 같은 글
  await ev(`document.querySelector('[data-course="cB"]').click(), true`); await sleep(600);
  await okKey("course:cB|book:p1", "강의를 바꿨는데 열쇠가 그대로");
  await waitFor(`document.querySelector('.tb-doc')`, 5000, "강의나 참고서 — " + (await ev(`location.hash + " " + (document.querySelector('main') || document.body).innerText.slice(0, 300)`)));
  await sleep(500);
  ok(!(await ev(`document.querySelector('.px-new')`)), "다른 강의(같은 #book/0)에서 바뀐 글이 보임");
  // 다른 장(#book/1)도 안 보임
  await ev(`document.querySelector('[data-course="cA"]').click(), true`); await sleep(300); await go("/course/index.html#book/1"); await waitFor(`document.querySelector(".tb-doc")`, 8000, "가 2장"); await sleep(500);
  await okKey("course:cA|book:p2", "장 열쇠가 다름");
  ok(!(await ev(`document.querySelector('.px-new')`)), "다른 장에 보임");
  // 기본 주소 #book = 지금 장(0) → 보여야 함
  await go("/course/index.html#book"); await waitFor(`document.querySelector('.tb-doc') && document.querySelector('.px-new')`, 8000, "#book 에서 바뀐 글");
  await okKey("course:cA|book:p1", "#book 과 #book/0 열쇠가 다름");
});

/* ── 3. 같은 문장 · 같은 낱말 · 겹침 ── */
await test(3, "같은 문장 두 번째를 골라도 두 번째에 · 같은 낱말 다른 자리는 허용 · 실제로 겹칠 때만 막음", async () => {
  await openCourseBook("#book/0");
  await createEasy(REPEAT, 1);   // 두 번째 반복 문장
  await waitFor(`document.querySelector('.px-orig')`, 4000, "끼움");
  const which = () => ev(`(() => { const o = document.querySelector('.px-orig'); const all = [...document.querySelectorAll('.tb-doc p')].filter(p => p.textContent.includes(${JSON.stringify(REPEAT)})); return all.findIndex(p => p.contains(o)); })()`);
  ok((await which()) === 1, "두 번째가 아니라 " + (await which()) + " 번째에 끼움");
  await waitFor(`document.querySelector('.px-new [data-pxsave]')`, 6000, "초안");
  await reload(); await waitFor(`document.querySelector('.px-orig')`, 8000, "새로고침 뒤 끼움");
  ok((await which()) === 1, "새로고침 뒤 첫 번째로 옮겨감");
  // 같은 낱말 — 첫 자리 바꾸고 두 번째 자리도 고를 수 있어야
  await createEasy(WORD, 0);
  await waitFor(`document.querySelectorAll('.px-new').length === 2`, 4000, "낱말 첫 자리");
  await pickAndAsk(WORD, 1);   // 두 번째 자리 (첫 자리는 이미 바꾼 원문 — 만드는 중이라 밑줄로 보인다)
  const opened = await ev(`!!document.querySelector('dialog.px-dlg [data-pxgo]')`);
  ok(opened, "다른 자리의 같은 낱말을 막음 — " + (await toastText()));
  await ev(`document.querySelector('dialog.px-dlg [data-pxgo]').click(), true`);
  await waitFor(`document.querySelectorAll('.px-new').length === 3`, 4000, "낱말 두 번째 자리");
  const wordSpots = await ev(`[...document.querySelectorAll('.px-orig')].map(o => o.textContent).filter(t => t.includes(${JSON.stringify(WORD)})).length`);
  ok(wordSpots === 2, "같은 낱말 두 자리 모두 바꿔야 하는데 " + wordSpots);
  // 실제 겹침 — 원문 보기로 펼친 뒤, 바꾼 원문을 걸쳐 고르면 막는다
  await waitFor(`!document.querySelector('.px-busy')`, 6000, "다 만들기");
  const id = await ev(`document.querySelector('.px-orig').dataset.px`);
  await ev(`document.querySelector('.px-new[data-px="${id}"] [data-pxview]').click(), true`); await sleep(300);
  await ev(`(() => { const o = document.querySelector('.px-orig[data-px="${id}"]'); const p = o.closest('p'); const r = document.createRange(); r.setStart(p.firstChild.nodeType === 3 ? p.firstChild : o.firstChild, 0); r.setEnd(p.lastChild, p.lastChild.nodeValue ? p.lastChild.nodeValue.length : p.lastChild.childNodes.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return true; })()`);
  await waitFor(`document.querySelector('[data-lnext="px-easy"]') && !document.querySelector('.ln-pickbar').hidden`, 3000, "고른 글 줄");
  await ev(`document.querySelector('[data-lnext="px-easy"]').click(), true`); await sleep(200);
  ok(!(await ev(`!!document.querySelector('dialog.px-dlg')`)), "겹치는 고르기를 막지 않음");
  ok(/겹쳐요/.test(await toastText()), "겹침 안내가 없음");
});

/* ── 4. 저장 · 지우기 실패 되돌림 · 늦은 답 ── */
await test(4, "저장 실패 → 초안으로 되돌림 · 지우기 실패 → 그대로 · 지운 뒤 늦은 답 · 다른 기기 지움이 살아나지 않음", async () => {
  await openCourseBook("#book/0");
  const before = await ev(`JSON.stringify(Object.fromEntries(Object.entries(window.__fakeDocs()).filter(([p]) => !p.startsWith("px.edit/") && !p.startsWith("ai")).map(([p, v]) => [p, v.data])))`);
  await createEasy("2번째 문단입니다", 0);
  await waitFor(`document.querySelector('.px-new [data-pxsave]')`, 6000, "초안");
  // 저장 실패
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "px.edit/" })), true`);
  await ev(`document.querySelector('.px-new [data-pxsave]').click(), true`); await sleep(500);
  ok(await ev(`!!document.querySelector('.px-new [data-pxsave]')`), "저장 실패인데 저장됨으로 보임");
  let d = await pxDocs(); ok(d.length === 1 && d[0].status === "초안", "서버 문서가 초안이 아님: " + JSON.stringify(d.map(x => x.status)));
  const local = await ev(`claude.use("db").then(db => db.doc("px.edit/${d[0].p.slice(8)}").get()).then(s => s.data().status)`);
  ok(local === "초안", "이 기기 사본이 되돌아가지 않음: " + local);
  // 지우기 실패
  await ev(`localStorage.setItem("__fail", JSON.stringify({ delete: "px.edit/" })), true`);
  await ev(`document.querySelector('.px-new [data-pxdel]').click(), true`); await sleep(500);
  ok(await ev(`!!document.querySelector('.px-new')`), "지우기 실패인데 사라짐");
  ok((await pxDocs()).length === 1, "서버 문서가 사라짐");
  await ev(`localStorage.removeItem("__fail"), true`);
  // 만드는 중에 지우기 → 늦은 답이 다시 살리지 않음
  await ev(`localStorage.setItem("__ai_delay", "1500"), true`);
  await createEasy("4번째 문단입니다", 0);
  await waitFor(`document.querySelector('.px-busy [data-pxdel]')`, 3000, "만드는 중");
  await sleep(300);
  await ev(`document.querySelector('.px-busy [data-pxdel]').click(), true`);
  await sleep(2500);
  d = await pxDocs(); ok(d.length === 1, "지운 뒤 늦은 답이 문서를 살림: " + d.length);
  ok((await ev(`document.querySelectorAll('.px-new').length`)) === 1, "지운 칸이 다시 보임");
  // 답(초안 저장)이 서버로 가는 중에 지우기 — 지우기가 마지막이어야
  await ev(`localStorage.setItem("__ai_delay", "200"), true`);
  await createEasy("6번째 문단입니다", 0);
  await waitFor(`document.querySelectorAll('.px-new').length === 2`, 3000);
  await ev(`localStorage.setItem("__lat", "900"), true`);
  await waitFor(`document.querySelector('.px-new.px-draft [data-pxdel]')`, 5000, "초안(서버로 가는 중)");
  await ev(`document.querySelector('.px-new.px-draft [data-pxdel]').click(), true`);
  await sleep(3000); await ev(`localStorage.setItem("__lat", "15"), true`);
  d = await pxDocs(); ok(d.length === 1, "늦게 닿은 저장이 지운 문서를 살림: " + d.length);
  await ev(`localStorage.setItem("__ai_delay", "1500"), true`);
  // 다른 기기에서 지움 — 만드는 중에 서버에서 사라지면, 답이 와도 살리지 않음
  await createEasy("5번째 문단입니다", 0);
  await waitFor(`document.querySelectorAll('.px-new').length === 2`, 3000);
  await sleep(200);
  const did = (await pxDocs()).find(x => x.status === "만드는 중");
  ok(did, "만드는 중 문서가 없음");
  await ev(`window.__fakeRemoteDelete(${JSON.stringify(did.p)}), true`);
  await sleep(2500);
  ok(!(await pxDocs()).some(x => x.p === did.p), "다른 기기에서 지운 문서가 늦은 답으로 살아남");
  ok((await ev(`document.querySelectorAll('.px-new').length`)) === 1, "다른 기기에서 지운 칸이 보임");
  const after = await ev(`JSON.stringify(Object.fromEntries(Object.entries(window.__fakeDocs()).filter(([p]) => !p.startsWith("px.edit/") && !p.startsWith("ai")).map(([p, v]) => [p, v.data])))`);
  ok(before === after, "바꿔 보기 말고 다른 문서(대화 · 사용자 자료)가 바뀜");
});

/* ── 2. 읽던 위치 — 창 · 안쪽 칸 따로, 곧바로 새로고침, 탭 ── */
await test(2, "강의 실습: 창 스크롤과 대화 칸(.wt-msgs) 스크롤을 따로 저장 · 곧바로 새로고침해도 돌아옴", async () => {
  await openCourseBook("#book/0");
  await waitFor(`document.querySelector('#wt .wt-msgs') && document.querySelector('#wt .wt-msgs').scrollHeight > document.querySelector('#wt .wt-msgs').clientHeight + 100`, 8000, "대화 칸 스크롤");
  await sleep(1500);
  await ev(`(() => { const p = [...document.querySelectorAll('.tb-doc p')].find(x => x.textContent.startsWith("20번째 문단")); window.scrollTo(0, p.getBoundingClientRect().top + scrollY - 200); return true; })()`);
  await ev(`(() => { const m = document.querySelector('#wt .wt-msgs'); m.scrollTop = Math.round(m.scrollHeight * 0.3); return true; })()`);
  await sleep(60);   // 0.4초 기다리지 않고 곧바로
  const want = await ev(`({ top: [...document.querySelectorAll('.tb-doc p')].find(x => x.textContent.startsWith("20번째 문단")).getBoundingClientRect().top, m: document.querySelector('#wt .wt-msgs').scrollTop })`);
  await reload();
  await waitFor(`document.querySelector('.tb-doc') && document.querySelector('#wt .wt-msgs') && document.querySelector('#wt .wt-msgs').scrollHeight > 600`, 8000);
  await sleep(3000);
  const got = await ev(`({ top: [...document.querySelectorAll('.tb-doc p')].find(x => x.textContent.startsWith("20번째 문단")).getBoundingClientRect().top, m: document.querySelector('#wt .wt-msgs').scrollTop })`);
  ok(Math.abs(got.top - want.top) < 12, `창 위치가 다름 ${want.top} → ${got.top}`);
  ok(Math.abs(got.m - want.m) < 40, `대화 칸 위치가 다름 ${want.m} → ${got.m}`);
});

await test(5, "광고 실습: 작업실 「교과서」 탭(.adbk) 열림 · 안쪽 스크롤 · 창 스크롤 복원, 과 번호 열쇠", async () => {
  await go("/ad/index.html", { fresh: true });
  await go("/ad/index.html#book/1-1");
  await waitFor(`window.PX && PX.apply && document.querySelector('#wt .adbk')`, 10000, "광고 작업실");
  await okKey("ad|book:1-1", "열쇠");
  await ev(`document.querySelector('#wt [data-wt-tab="book"]').click(), true`);
  await waitFor(`document.querySelector('#wt').dataset.tab === "book" && document.querySelector('#wt .adbk').scrollHeight > document.querySelector('#wt .adbk').clientHeight + 200`, 5000, "교과서 칸 스크롤");
  await ev(`(() => { const b = document.querySelector('#wt .adbk'); b.scrollTop = Math.round((b.scrollHeight - b.clientHeight) * 0.6); return true; })()`);
  await sleep(60);
  const want = await ev(`document.querySelector('#wt .adbk').scrollTop`);
  await reload();
  await waitFor(`document.querySelector('#wt .adbk')`, 10000);
  await sleep(3000);
  const got = await ev(`({ tab: document.querySelector('#wt').dataset.tab, y: document.querySelector('#wt .adbk').scrollTop })`);
  ok(got.tab === "book", "교과서 탭이 열리지 않음: " + got.tab);
  ok(Math.abs(got.y - want) < 40, `교과서 칸 위치 ${want} → ${got.y}`);
  // #book 만 열어도 지금 과(1-1, 저장된 과)와 같은 열쇠
  await go("/ad/index.html#book"); await sleep(800);
  await okKey("ad|book:1-1", "#book 열쇠가 다름");
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
