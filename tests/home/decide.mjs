#!/usr/bin/env node
/* 🖊 그 자리에서 정하기 · 세 칸 · 제안에 말 적기(2026-12-28) 화면 시험 — 꾸민 자료만, 서버는 가짜. 돌리기: python3 build.py && node tests/home/decide.mjs [번호]
   1 대본: 읽기 · 말 → 고치기 명령 · 확정 두 번 누르기 · 되돌리기  2 업무: 말 → revise · 확정 → accept  3 쓰던 글 지키기 · 대본이 바뀌면 확정 안 함
   4 대화는 묻기만 · 답 옮기기  5 태스크 · 미션 세 칸  6 폰 390 넘침 · 44px  7 다른 앱은 새 탭  8 출처 · 결과
   9 채널 후보 고르기  10 못 읽은 대본  11 후보 말고 다른 것으로 — 확인 · 되돌리기 · 대화 칩 · 새 후보면 다시
   12 후보 말고 다른 것으로 — 다른 창이 먼저 정함 · 충돌 뒤 다시 검사 · 설정 못 읽음 · 늦은 옛 응답 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED, TODAY } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }   /* 저장소 지우기용 빈 쪽 */
  const CPR = join(ROOT, "..", "content-plan"), cp = p.startsWith("/content-plan/");
  const f = cp ? join(CPR, p.slice("/content-plan".length)) : join(ROOT, p);
  if (!f.startsWith((cp ? CPR : ROOT) + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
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
const sc = (key, o) => Object.assign({ key, title: key + " 제목", state: "컨펌 대기", week: TODAY, conf: "", work: "", concept: "가상 콘셉트" }, o);
SEED["cw.data/main"] = { brands: [
  { id: "ga", name: "가상 채널 가", works: [], plan: { scripts: [sc("하나"), sc("둘"), sc("초안", { state: "초안" })] } },
  { id: "na", name: "가상 채널 나", works: [], plan: { scripts: [sc("셋")] } },
  { id: "da", name: "쉬는 채널", works: [], plan: { inactive: true, scripts: [sc("넷")] } } ] };
SEED["ct.set/ga"] = { confirm: {}, pick: { K1: 1 }, scriptRec: { key: "하나", why: "가상 추천 까닭" } }; SEED["ct.set/na"] = {};
SEED["ct.data/ga.script"] = { items: [{ rec: "하나", updatedAt: "2026-12-28T00:00:00Z", script: "| 시간 | 화면 |\n|---|---|\n| 0:00 | 가상 첫 장면 |", todo: "- [ ] 가상 날짜", summary: "- **한 줄:** 가상 한 줄 소개\n- **흐름**\n  1. 처음\n  2. 끝" }, { rec: "둘", updatedAt: "2026-12-28T00:00:00Z", script: "가상 둘째 대본", summary: "- **한 줄:** 가상 둘째 소개" }] };
SEED["snapshot/main"].l3 = { period: "2026 가상", list: [{ key: "가상 목표", goal: "가상 결과" }], hubs: { "가 프로젝트 큰 방향": { l3: "가상 목표" } } };
const T1 = "강의 실습 마치기 Part 3"; SEED["proj/p1"].body = "# 허브\n\n## 미션\n### 가상 미션\n- [[T-강의 실습 마치기 Part 3]]\n- [[T-광고 세트 만들기]]\n";
const card = { v: 1, kind: "decide", ok: true, code: "", why: "", look: "가상 자료", body: ["가상 내용 하나"], q: "가상 방식으로 할까요?", rec: "가상 추천", then: "가상 다음", n: 1, of: 3, prev: null, made: null };
SEED["ops.board/main"] = { version: 1, updatedAt: Date.now(), paused: false, caps: ["delegate", "itemPause", "context", "refresh", "missionPause", "ask"], items: [{ id: "t-dir", rev: "a.1", kind: "task", title: T1, project: "가 프로젝트 큰 방향", state: "review", step: "가상 단계", text: "가상 자료 전체 글", updatedAt: Date.now(), ask: card, context: { why: "가상 까닭", before: [], done: [], log: [], accepted: [] }, flow: { kind: "direction", why: "가상 까닭", next: "가상 다음 일", needs: [] } }] };
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; }; window.__AI_REPLY = function () { return JSON.stringify({ text: '가상 답: 첫 장면을 짧게' }); };` });
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
await size(1280, 900);

const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function go(path, { fresh = false } = {}) {
  if (fresh) {
    await P.send("Page.navigate", { url: BASE + "/home/index.html#today" }); await sleep(250);
    /* 앱이 없는 같은 주소의 빈 쪽에서 지운다 — 앱 화면에서 지우면 떠날 때(pagehide) 앱이 펼침 · 연 줄을 다시 써서 앞 시험의 상태가 남는다 */
    await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
    await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  }
  await P.send("Page.navigate", { url: BASE + path }); await sleep(200);
}
const homeReady = `document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`;
async function home(hash, fresh = true) { await go("/home/index.html" + hash, { fresh }); await waitFor(homeReady, 12000, "홈 화면"); await sleep(300); }
const click = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
/* 2026-12-23 오늘 실행 안쪽 탭 — 고른 칸 하나만 그린다. 루틴 · 기록 칸(QnA · 운동 · 식단)은 #today/routine, A·B 태스크 · 지금 한 걸음은 #today/pick 으로 들어간다 */
const doc = (p) => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const text = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
async function shot(name) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64"));
}
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };



const N = () => ev(`Number(document.querySelector('#hf-n')?.textContent)`);
const docs = (re) => ev(`Object.entries(window.__fakeDocs()).filter(([k]) => ${re}.test(k)).map(([k, v]) => Object.assign({ _k: k }, v.data || v))`);
const type = (sel, t) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.focus(); e.value = ${JSON.stringify(t)}; e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const dis = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).disabled`);
const SC = '[data-id="s:ga|하나"]', P1 = '#hf-now .dc-p';
const openSc = async (fresh = true) => { await home("#today", fresh); await waitFor(`document.querySelector('#hf-n')`, 6000, "수"); await sleep(300); await click('[data-act="hfpick"][data-id="c:ga"]'); await waitFor(`/가상 한 줄 소개/.test(document.querySelector('#hf-now').textContent)`, 4000, "줄거리"); if (!(await ev(`!!document.querySelector('${P1}')`))) await click('#hf-now [data-act="dcopen"]' + SC); await waitFor(`document.querySelector('${P1} .dc-doc')`, 4000, "대본 전체"); };
await test(1, "대본 — 읽고 말 적어 고치기 · 확정 · 되돌리기", async () => {
  await openSc(); ok(/가상 첫 장면/.test(await text(P1 + " .dc-doc")) && /내가 확정/.test(await text(P1 + " .dc-tr")), "대본 전체와 어디쯤");
  ok(await dis('[data-act="dcedit"]') === true && await dis('[data-act="dcask"]') === false, "말 없으면 확정만");
  await type(P1 + " .dc-n", "첫 장면을 질문으로"); ok(await dis('[data-act="dcedit"]') === false && await dis('[data-act="dcask"]') === true, "말 있으면 고치기만");
  await click('[data-act="dcedit"]'); await waitFor(`/맥이 고치는 중/.test(document.querySelector('${P1}').textContent)`, 5000, "보냄");
  const c = (await docs("/^cmd\\//")).filter(d => d.kind === "scriptedit"); ok(c.length === 1 && c[0].brand === "ga" && c[0].params.rec === "하나" && c[0].params.prompt === "첫 장면을 질문으로" && c[0].status === "보내는 중" && c[0].from === "content", "고치기 명령: " + JSON.stringify(c));
  ok(!(await doc("ct.set/ga")).confirm["하나"] && await dis('[data-act="dcask"]') === true, "고치는 중엔 확정 안 됨");
  await openSc(); const n = await N(); await click('[data-act="dcask"]'); await waitFor(`document.querySelector('.dc-ask')`, 2000); ok(/촬영할 목록/.test(await text(".dc-ask")) && /비용은 정해지지/.test(await text(".dc-ask")) && !(await doc("ct.set/ga")).confirm["하나"], "확인 칸만 — 아직 저장 안 함");
  await click('[data-act="dcyes"]'); await waitFor(`document.querySelector('.dc-done')`, 5000, "확정함"); const cf = (await doc("ct.set/ga")).confirm["하나"]; ok(cf && cf.title === "하나 제목" && cf.at && await N() === n - 1, "컨펌 칸 · 수: " + JSON.stringify(cf));
  await click('[data-act="dcundo"]'); await waitFor(`!document.querySelector('.dc-done')`, 5000, "되돌림"); ok(!(await doc("ct.set/ga")).confirm["하나"] && await N() === n, "되돌리면 그대로");
});
const openOp = async () => { await home("#today/ops"); await waitFor(`document.querySelector('#ops-decide [data-id="o:t-dir"]')`, 6000, "업무 정할 것"); await sleep(300); await click('#ops-decide [data-act="dcopen"][data-id="o:t-dir"]'); await waitFor(`document.querySelector('#ops-decide .dc-p')`, 3000); };
await test(2, "업무 — 말은 다시 하기 · 확정은 한 번 더 눌러야", async () => {
  await openOp(); ok(/AI가 한 일/.test(await text("#ops-decide .dc-p")) && /가상 까닭/.test(await text("#ops-decide .dc-p")), "방향 칸");
  await type('#ops-decide .dc-p textarea', "더 짧게"); ok(await dis('#ops-decide [data-act="dcask"]') === true, "말이 있으면 확정 꺼짐"); await click('#ops-decide .dc-p [data-a="revise"]'); await sleep(600);
  let c = await docs("/^ops\\.cmd\\//"); ok(c.length === 1 && c[0].action === "revise" && c[0].note === "더 짧게" && c[0].rev === "a.1", "고치기: " + JSON.stringify(c));
  await openOp(); await click('#ops-decide [data-act="dcask"]'); await waitFor(`document.querySelector('#ops-decide .dc-ask')`, 2000); ok((await docs("/^ops\\.cmd\\//")).length === 0 && /결제/.test(await text(".dc-ask")), "확인 칸만"); await click('[data-act="dcyes"]'); await sleep(600);
  c = await docs("/^ops\\.cmd\\//"); ok(c.length === 1 && c[0].action === "accept" && c[0].itemId === "t-dir", "확정: " + JSON.stringify(c));
});
await test(3, "쓰던 글 지키기 · 바뀐 대본은 확정 안 함", async () => {
  await openSc(); await type(P1 + " .dc-n", "남아야 할 말"); await ev(`document.activeElement.blur(), location.hash = "#today/run", true`); await sleep(400); await ev(`location.hash = "#today", true`); await waitFor(`document.querySelector('${P1} .dc-n')`, 4000);
  ok(await ev(`document.querySelector('${P1} .dc-n').value`) === "남아야 할 말", "탭 이동"); await P.send("Page.reload"); await waitFor(homeReady, 8000); await openSc(false); ok(await ev(`document.querySelector('${P1} .dc-n').value`) === "남아야 할 말", "새로고침");
  await type(P1 + " .dc-n", ""); await ev(`document.activeElement.blur(), window.BRAINY.read("ct.data/ga.script").then(r => { const d = JSON.parse(JSON.stringify(r.data)); d.items[0].script = "바뀐 글"; d.items[0].updatedAt = "2026-12-28T05:00:00Z"; return window.BRAINY.put("ct.data/ga.script", d, r.at); }).then(() => true)`); await sleep(300);
  await click('[data-act="dcask"]'); await waitFor(`document.querySelector('.dc-ask')`, 2000); await click('[data-act="dcyes"]'); await waitFor(`/그사이 대본이 바뀌어서/.test(document.querySelector('#hf-now').textContent)`, 5000, "바뀜 알림"); ok(!(await doc("ct.set/ga")).confirm["하나"], "확정 안 함");
});
await test(4, "대화는 묻기만 · 답을 말 칸으로", async () => {
  await openSc(); await click(P1 + ' [data-act="ttsheet"]'); await waitFor(`document.querySelector('${P1} .tt-sh #sheet:not([hidden])') && !document.documentElement.classList.contains("chat-dock") && /하나 제목/.test(document.querySelector('#sheet').textContent)`, 3000, "대화창");
  await type("#chat-input", "어디를 줄일까?"); await click("#chat-send"); await waitFor(`/첫 장면을 짧게/.test(document.querySelector('#msgs').textContent)`, 9000, "답"); await sleep(300);
  ok((await docs("/^cmd\\/|^ops\\.cmd\\//")).length === 0 && !(await doc("ct.set/ga")).confirm["하나"], "묻기만으로 아무것도 안 바뀜");
  const rq = await docs("/^ai\\//"); ok(/가상 첫 장면/.test(JSON.stringify(rq)), "대본이 같이 감");
  await click('[data-act="dcfill"][data-w="assistant"]'); await waitFor(`/첫 장면을 짧게/.test(document.querySelector('${P1} .dc-n')?.value || "")`, 3000, "답 옮김"); ok((await docs("/^cmd\\//")).length === 0, "옮기기만 — 안 보냄");
});
const openTask = async () => { await home("#work/p/" + encodeURIComponent("가 프로젝트 큰 방향")); await waitFor(`document.querySelector('.tkm')`, 8000, "미션"); await sleep(400); };
await test(5, "미션 · 태스크 목표와 이유를 먼저, 출처와 결정·진척 순서", async () => {
  await openTask(); ok(/정할 것 1/.test(await text(".tkm .fhead")) && /내 차례/.test(await text(".tkm .fhead")), "머리: " + await text(".tkm .fhead"));
  ok(await ev(`[...document.querySelectorAll('.dc-mt > .tb-r')].slice(0, 3).map(e => e.className.split(" ").pop()).join() === "tb-ai,tb-next,tb-dec"`), "미션 세 칸"); ok(/자료를 만들어 뒀어요/.test(await text(".dc-mt .tb-ai")), "AI가 한 일: " + await text(".dc-mt .tb-ai"));
  await ev(`(() => { const r = [...document.querySelectorAll('.tkm .tklist [aria-expanded="false"]')].find(e => /강의 실습/.test(e.textContent)); r && r.click(); return !!r; })()`); await waitFor(`document.querySelector('.tklist .tk-brief')`, 3000, "태스크 펼침");
  const o = await ev(`[...document.querySelector('.tklist .tk-brief').querySelectorAll('.tb-r')].map(e => e.className.split(" ").pop()).join()`); ok(o.startsWith("tb-goal,tb-why,tb-res,tb-from,pr-step,tb-dec,tb-next,tb-ai,tb-prog"), "차례: " + o);
  const tp = await text('.tklist .tk-brief'); ok(/어디서 왔나/.test(tp) && /프로젝트 가 프로젝트 큰 방향/.test(tp) && /미션 가상 미션/.test(tp) && /누가 만들었는지 확인 안 됨/.test(tp), "출처 · 모르면 확인 안 됨: " + tp.slice(0, 300));
  await click('.tklist [data-act="dcopen"]'); await waitFor(`document.querySelector('.tklist .dc-p textarea')`, 3000, "그 자리 확정 칸");
  ok(await ev(`(() => { const a = [...document.querySelectorAll('[id]')].map(e => e.id); return a.length === new Set(a).size; })()`), "겹친 이름표 없음");
});
await test(6, "폰 390 · 320 넘침 · 44px", async () => {
  for (const w of [390, 320]) { await size(w, 844, true);
    await openSc(); await click('[data-act="dcask"]'); await sleep(200); ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 대본 넘침"); await shot("dc-script-" + w);
    const small = await ev(`[...document.querySelectorAll('.dc-p button, .dc-p a.btn')].filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 43.5; }).map(e => e.textContent).join("|")`); ok(!small, w + " 작은 단추: " + small);
    await openOp(); ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 업무 넘침"); await openTask(); ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 미션 넘침"); await shot("dc-mis-" + w); }
  await size(1280, 900);
});
await test(7, "다른 앱은 새 탭 · 홈 안은 같은 화면 · 설치한 창은 예전대로", async () => {
  /* 누른 순간 링크가 새 탭(_blank)으로 바뀌는지 본다 — 실제 이동은 막는다(시험 브라우저마다 탭 목록을 읽는 법이 달라 창을 세지 않는다, 2027-01-02) */
  const put = (href, go) => ev(`(() => { document.querySelectorAll("#tt").forEach(e => e.remove()); const a = document.createElement("a"); a.id = "tt"; a.href = ${JSON.stringify(href)}; a.textContent = "가상 링크"; a.style.cssText = "position:fixed;left:40px;top:200px;z-index:99999;background:#fff;padding:20px"; document.body.appendChild(a); window.__tt = null; window.addEventListener("click", e => { if (e.target !== a) return; window.__tt = { target: a.target, rel: a.rel, stopped: e.defaultPrevented }; if (${!go}) e.preventDefault(); }, { once: true }); return true; })()`);
  const press = async () => { for (const type of ["mousePressed", "mouseReleased"]) await P.send("Input.dispatchMouseEvent", { type, x: 60, y: 215, button: "left", clickCount: 1 }); await sleep(900); return ev("window.__tt"); };
  await home("#today"); await put("../__blank"); let t = await press();
  ok(t && t.target === "_blank" && !t.stopped, "새 탭: " + JSON.stringify(t)); ok(await ev(`location.pathname.includes("/home/")`), "홈 그대로");
  await put("#today/ops", true); t = await press(); ok(t && !t.target && !t.stopped && await ev(`location.hash`) === "#today/ops", "홈 안은 같은 화면: " + JSON.stringify(t));
  await ev(`(() => { const m = window.matchMedia.bind(window); window.matchMedia = q => /standalone/.test(q) ? { matches: true } : m(q); return true; })()`); await put("../__blank"); t = await press(); ok(t && !t.target, "설치한 창은 안 바꿈: " + JSON.stringify(t));
});

await test(8, "출처 · 결과 — 적힌 것만 가려냄", async () => {
  const src = readFileSync(join(ROOT, "src/home-from.js"), "utf8"), FR = new Function(src.slice(src.indexOf("var FR = {"), src.indexOf("var FR_NO")) + "return FR;")();
  ok(FR.who("할일 — Brainy 제안, /log에서 동욱 OK") === "ai" && FR.who("할일 — 첫 걸음 (Brainy 추천 · 동욱 「해」)") === "ai", "AI 제안");
  ok(FR.who("할일 — 묶음 (동욱 「지도에서 태스크 하나 만들자」)") === "me", "내가"); ok(FR.who("대화 정리 중 남은 일과 확인할 내용을 옮김") === "" && FR.who("전략판에서 · /log 동욱 OK") === "" && FR.who("") === "", "모르면 비움");
  const T = "**1. 가상 정리 (추천)**\n- 왜: 까닭\n- 완료 기준: 가상 표 한 장을 채운다. 나머지 문장.\n\n**2. 다른 일**\n- 완료 기준: 다른 결과를 만든다.";
  ok(FR.cand(T, "「가상 정리」를 다음 태스크로 잡을까요?").res === "가상 표 한 장을 채운다." && FR.cand(T, "「없는 일」을 할까요?").res === "" && FR.cand(T, "할까요?") === null, "후보의 완료 기준만");
});
await test(9, "채널 하나에서 다른 후보로 — 대화 · 접힌 후보 · 확정하면 채널이 빠짐", async () => {
  for (const [w, m] of [[390, true], [1280, false]]) {
    await size(w, 844, m); await home("#today"); await waitFor(`document.querySelector('#hf-n')`, 6000); await sleep(300); await click('[data-act="hfpick"][data-id="c:ga"]'); await waitFor(`/가상 한 줄 소개/.test(document.querySelector('#hf-now .ch-top')?.textContent || "")`, 5000, "후보를 읽음"); const n = await N();
    await click('#hf-now [data-act="ttsheet"][data-id="c:ga"]'); await waitFor(`document.querySelectorAll('#hf-now .tt-sh #sheet:not([hidden]) [data-act="chpick"]').length === 2`, 4000, "후보 단추");
    await type("#chat-input", "둘 중에 뭐가 쉬워?"); await click("#chat-send"); await waitFor(`/첫 장면을 짧게/.test(document.querySelector('#msgs').textContent)`, 9000, "답");
    const rq = JSON.stringify(await docs("/^ai\\//")); ok(/가상 한 줄 소개/.test(rq) && /둘 제목/.test(rq) && /가상 추천 까닭/.test(rq), "후보가 같이 감"); ok(Object.keys((await doc("ct.set/ga")).confirm).length === 0, "묻기만");
    await click('[data-act="chpick"][data-id="s:ga|둘"]'); await waitFor(`document.querySelector('#hf-now .ch-c .fold.open .dc-ask')`, 3000, "고른 후보가 펼쳐지고 확인 칸"); ok(/둘 제목/.test(await text(".dc-ask")) && Object.keys((await doc("ct.set/ga")).confirm).length === 0, "아직 저장 안 함");
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#hf-now .ch-ht')].filter(e => e.offsetParent).every(e => e.offsetWidth > 150)`), w + " 넘침 · 찌그러짐"); await shot("dc-chan-" + w);
    await click('[data-act="dcyes"]'); await waitFor(`Number(document.querySelector('#hf-n')?.textContent) === ${n - 1}`, 5000, "채널이 빠짐"); const s = await doc("ct.set/ga"); ok(Object.keys(s.confirm).join() === "둘" && s.scriptRec.key === "하나" && s.pick.K1 === 1, "고른 것만 확정: " + JSON.stringify(s)); await waitFor(`/둘 제목/.test(document.querySelector('.ch-ok')?.textContent || "")`, 3000, "아래에 정한 대본");
    await click('[data-act="dcundo"]'); await waitFor(`Number(document.querySelector('#hf-n')?.textContent) === ${n}`, 5000, "되돌리면 돌아옴");
  }
});
await test(10, "못 읽은 대본은 대화에서 골라도 확인 칸이 안 뜸", async () => {
  await home("#today"); await waitFor(`document.querySelector('#hf-n')`, 6000); await sleep(300); await click('[data-act="hfpick"][data-id="c:na"]'); await click('#hf-now [data-act="ttsheet"][data-id="c:na"]'); await waitFor(`document.querySelector('[data-act="chpick"]')`, 4000);
  await click('[data-act="chpick"][data-id="s:na|셋"]'); await waitFor(`/아직 못 읽어서/.test(document.querySelector('#hf-now').textContent)`, 3000, "까닭을 알림"); ok(await ev(`!document.querySelector('.dc-ask')`), "확인 칸 없음");
});
await test(11, "후보 말고 다른 것으로 — 그 묶음만 닫고 후보는 남김 · 되돌리기 · 새 후보면 다시", async () => {
  const out = async () => (await doc("ct.set/ga")).scriptOut, reload = async () => { await P.send("Page.reload"); await sleep(300); await waitFor(homeReady, 12000, "새로 엶"); await sleep(300); };
  await home("#today"); await waitFor(`document.querySelector('#hf-n')`, 6000); await sleep(300); await click('[data-act="hfpick"][data-id="c:ga"]'); await waitFor(`document.querySelector('#hf-now [data-act="chout"][data-id="c:ga"]')`, 5000, "단추"); const n = await N();
  await click('#hf-now [data-act="chout"][data-id="c:ga"]'); await waitFor(`document.querySelector('#hf-now .ch-out textarea')`, 3000, "확인 칸");
  ok(/후보 2개 말고/.test(await text("#hf-now .ch-out")) && /지우거나 보관하지 않고/.test(await text("#hf-now .ch-out")) && !(await out()), "확인 칸만 — 아직 저장 안 함");
  await type("#hf-now .ch-out textarea", "가상 기존 콘텐츠로 진행"); await click('[data-act="choutyes"]'); await waitFor(`Number(document.querySelector('#hf-n')?.textContent) === ${n - 1}`, 5000, "채널이 빠짐");
  let s = await doc("ct.set/ga"); ok(s.scriptOut && s.scriptOut.keys.slice().sort().join() === "둘,하나" && s.scriptOut.note === "가상 기존 콘텐츠로 진행" && s.scriptOut.by === "home" && Object.keys(s.confirm).length === 0 && s.scriptRec.key === "하나" && s.pick.K1 === 1, "그 칸만: " + JSON.stringify(s));
  await waitFor(`/가상 기존 콘텐츠로 진행/.test(document.querySelector('.ch-ok')?.textContent || "") && /다음 편 후보/.test(document.querySelector('.ch-ok').textContent)`, 3000, "정한 채널 · 후보는 남음");
  ok((await docs("/^cmd\\/|^ops\\.cmd\\//")).length === 0, "명령 · 업무는 안 바뀜");
  await click('.dc-done [data-act="dcundo"]'); await waitFor(`Number(document.querySelector('#hf-n')?.textContent) === ${n}`, 5000, "되돌리면 돌아옴"); ok(!(await out()), "칸 지움");
  /* 대화창 아래 칩 → 같은 확인 칸 · 대화만으로는 안 적힘 */
  await click('[data-act="hfpick"][data-id="c:ga"]'); await click('#hf-now [data-act="ttsheet"][data-id="c:ga"]'); await waitFor(`document.querySelector('#sheet:not([hidden]) [data-act="chout"]')`, 4000, "대화 칩");
  await type("#chat-input", "후보 말고 기존 콘텐츠로 할래"); await click("#chat-send"); await waitFor(`/첫 장면을 짧게/.test(document.querySelector('#msgs').textContent)`, 9000, "답"); ok(!(await out()), "대화만으로는 안 적힘");
  ok(/후보 말고 다른 것으로/.test(JSON.stringify(await docs("/^ai\\//"))), "AI 에게도 누르는 길을 알림");
  await click('#sheet [data-act="chout"]'); await waitFor(`document.querySelector('#hf-now .ch-out') && document.querySelector('#sheet').hidden`, 3000, "카드 확인 칸으로"); await click('[data-act="choutyes"]'); await waitFor(`Number(document.querySelector('#hf-n')?.textContent) === ${n - 1}`, 5000, "칩으로 정함");
  await reload(); await waitFor(`/안 적었어요/.test(document.querySelector('.ch-ok')?.textContent || "") && Number(document.querySelector('#hf-n')?.textContent) === ${n - 1}`, 6000, "새로 열어도 유지");
  /* 새 후보가 오면 다시 묻는다 */
  await ev(`window.BRAINY.read("cw.data/main").then(r => { const d = JSON.parse(JSON.stringify(r.data)); d.brands[0].plan.scripts.push({ key: "새후보", title: "새후보 제목", state: "컨펌 대기", week: "${TODAY}", conf: "", work: "" }); return window.BRAINY.put("cw.data/main", d, r.at); }).then(() => true)`);
  await reload(); await waitFor(`Number(document.querySelector('#hf-n')?.textContent) === ${n}`, 6000, "새 후보로 다시 뜸"); ok((await out()).keys.length === 2, "지난 결정은 그대로 둠");
  await ev(`window.BRAINY.read("cw.data/main").then(r => { const d = JSON.parse(JSON.stringify(r.data)); d.brands[0].plan.scripts = d.brands[0].plan.scripts.filter(x => x.key !== "새후보"); return window.BRAINY.put("cw.data/main", d, r.at); }).then(() => true)`);
  /* 정한 채널 칸의 되돌리기(나중에 다시 열어서) */
  await reload(); await waitFor(`document.querySelector('.ch-ok [data-act="choutoff"]')`, 6000, "되돌리기 단추"); await click('.ch-ok [data-act="choutoff"]'); await waitFor(`Number(document.querySelector('#hf-n')?.textContent) === ${n}`, 5000, "되돌림"); ok(!(await out()), "칸 지움");
  /* 업무 › 내가 정할 것(#today/ops)에서도 같은 단추 · 거기서 정하면 그 목록에서 빠짐 */
  await home("#today/ops"); await waitFor(`document.querySelector('#ops-decide [data-act="chout"][data-id="c:ga"]')`, 6000, "업무 쪽 단추"); await click('#ops-decide [data-act="chout"][data-id="c:ga"]'); await waitFor(`document.querySelector('#ops-decide .ch-out')`, 3000, "업무 쪽 확인 칸");
  await click('#ops-decide [data-act="choutyes"]'); await waitFor(`!document.querySelector('#ops-decide [data-act="chout"][data-id="c:ga"]') && document.querySelector('#ops-decide .dc-done')`, 5000, "업무 쪽에서 빠짐 · 되돌리기 줄"); ok((await out()).keys.length === 2, "저장");
  await click('#ops-decide [data-act="dcundo"]'); await waitFor(`document.querySelector('#ops-decide [data-act="chout"][data-id="c:ga"]')`, 5000, "업무 쪽 되돌림"); ok(!(await out()), "칸 지움");
  for (const [w, m] of [[390, true], [320, true]]) { await size(w, 844, m); await home("#today", false); await waitFor(`document.querySelector('#hf-n')`, 6000); await click('[data-act="hfpick"][data-id="c:ga"]'); await click('#hf-now [data-act="chout"][data-id="c:ga"]'); await waitFor(`document.querySelector('#hf-now .ch-out')`, 3000);
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 넘침"); const small = await ev(`[...document.querySelectorAll('#hf-now .ch-out button, #hf-now [data-act="chout"]')].filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 43.5; }).map(e => e.textContent).join("|")`); ok(!small, w + " 작은 단추: " + small); await shot("dc-out-" + w); await click('[data-act="dcno"]'); }
  await size(1280, 900);
});
await test(12, "후보 말고 다른 것으로 — 다른 창 결정을 덮지 않음 · 충돌 뒤 다시 검사 · 못 읽으면 카드 안 띄움 · 늦은 옛 응답 버림", async () => {
  const out = async () => (await doc("ct.set/ga")).scriptOut;
  const OTHER = { at: "2026-12-29T01:00:00.000Z", by: "home", note: "다른 창 결정", keys: ["둘", "하나"] };
  const putOther = (patch) => ev(`window.BRAINY.read("ct.set/ga").then(r => { const d = Object.assign({}, r.data, ${patch}); return window.BRAINY.put("ct.set/ga", d, r.at); }).then(() => true)`);
  const openOut = async (hash, root) => { await home(hash); if (hash === "#today") { await waitFor(`document.querySelector('[data-act="hfpick"][data-id="c:ga"]')`, 6000, "고르기"); await sleep(200); await click('[data-act="hfpick"][data-id="c:ga"]'); } await waitFor(`document.querySelector('${root} [data-act="chout"][data-id="c:ga"]:not([disabled])')`, 6000, "단추"); await sleep(200); await click(`${root} [data-act="chout"][data-id="c:ga"]`); await waitFor(`document.querySelector('${root} .ch-out textarea')`, 3000, "확인 칸"); };
  /* ① 확인 칸을 연 뒤 다른 창이 먼저 저장 → 덮지 않고 그 결정을 보여 줌 · 적던 말은 남김 */
  await openOut("#today/ops", "#ops-decide"); await type("#ops-decide .ch-out textarea", "이 창에서 적은 말");
  await putOther(`{ scriptOut: ${JSON.stringify(OTHER)} }`); await click('#ops-decide [data-act="choutyes"]');
  await waitFor(`/이미 정했어요/.test(document.querySelector('#ops-decide')?.textContent || "")`, 5000, "거절 알림");
  ok(JSON.stringify(await out()) === JSON.stringify(OTHER), "다른 창 결정 그대로: " + JSON.stringify(await out()));
  await waitFor(`/다른 창 결정/.test(document.querySelector('#ops-decide')?.textContent || "") && !document.querySelector('#ops-decide [data-act="chout"][data-id="c:ga"]')`, 3000, "저장된 결정을 바로 보여 줌 · 카드 안 뜸");
  await putOther(`{ scriptOut: null }`);
  /* ② 저장하려고 읽은 뒤 다른 창이 쓰면(충돌) 다시 읽고 같은 검사 — 결정이면 거절, 다른 칸만 바뀌었으면 그 칸을 지키며 저장 */
  const race = (patch) => ev(`(() => { const R = window.BRAINY.read; let once = true; window.__reads = 0; window.BRAINY.read = function (p) { const q = R.apply(this, arguments); if (p !== "ct.set/ga") return q; window.__reads++; return q.then(r => { if (!once) return r; once = false; const d = Object.assign({}, r.data, ${patch}); return window.BRAINY.put(p, d, r.at).then(() => r); }); }; return true; })()`);
  await openOut("#today", "#hf-now"); await race(`{ scriptOut: ${JSON.stringify(OTHER)} }`); await click('#hf-now [data-act="choutyes"]');
  await waitFor(`/이미 정했어요/.test(document.querySelector('#today-first')?.textContent || "")`, 5000, "충돌 뒤 거절");
  ok(await ev(`window.__reads`) >= 2 && JSON.stringify(await out()) === JSON.stringify(OTHER), "다시 읽고 덮지 않음: " + JSON.stringify(await out()));
  await putOther(`{ scriptOut: null }`);
  await openOut("#today", "#hf-now"); await race(`{ pick: { K1: 1, K2: 1 } }`); await click('#hf-now [data-act="choutyes"]');
  await waitFor(`document.querySelector('#today-first .dc-done')`, 5000, "충돌 뒤 저장"); let s = await doc("ct.set/ga");
  ok(await ev(`window.__reads`) >= 2 && s.scriptOut && s.scriptOut.by === "home" && s.pick.K2 === 1, "다른 칸 지킴: " + JSON.stringify(s));
  await putOther(`{ scriptOut: null, pick: { K1: 1 } }`);
  /* ③ 채널 설정을 아직 못 읽음 · 못 읽음 — 미결정으로 단정해 카드를 띄우지 않음. ④ 늦게 온 옛 응답은 이 화면의 저장을 덮지 않음 */
  await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `if (/[?&]hfhold=/.test(location.search)) { (function () { var id = new URLSearchParams(location.search).get("hfhold"), B; window.__hfQ = []; Object.defineProperty(window, "BRAINY", { configurable: true, get: function () { return B; }, set: function (v) { B = v; if (v && v.fetch && !v.fetch.__held) { var f = v.fetch, g = function (p) { if (p !== "ct.set/" + id) return f.apply(this, arguments); return new Promise(function (res, rej) { window.__hfQ.push({ res: res, rej: rej, real: function () { return f.call(v, p); } }); }); }; g.__held = 1; v.fetch = g; } } }); })(); }` });
  await go("/home/index.html?hfhold=ga#today", { fresh: true }); await waitFor(homeReady, 12000, "홈"); await waitFor(`window.__hfQ.length === 1 && document.querySelector('#hf-now')`, 6000, "읽는 중");
  ok(!(await ev(`!!document.querySelector('[data-act="chout"][data-id="c:ga"], [data-act="hfpick"][data-id="c:ga"]')`)) && !/가상 채널 가/.test(await text("#hf-now .hf-q, #hf-now .hf-from")), "읽는 중 — 가 채널 카드 없음");
  ok(/세는 중/.test(await text("#hf-now")), "세는 중 알림");
  await ev(`window.__hfQ[0].rej(new Error("가상 실패")), true`); await waitFor(`/못 읽어서/.test(document.querySelector('#hf-now').textContent)`, 4000, "못 읽음 알림");
  ok(!(await ev(`!!document.querySelector('[data-act="chout"][data-id="c:ga"], [data-act="hfpick"][data-id="c:ga"]')`)), "못 읽음 — 가 채널 카드 없음");
  await go("/home/index.html?hfhold=ga&r=2#today/ops"); await waitFor(homeReady, 12000); await waitFor(`window.__hfQ.length === 1 && document.querySelector('#ops-decide')`, 6000, "업무 읽는 중"); ok(!(await ev(`!!document.querySelector('[data-act="chout"][data-id="c:ga"]')`)), "업무 쪽 읽는 중 카드 없음");
  await ev(`window.__hfQ[0].rej(new Error("가상 실패")), true`); await waitFor(`/못 읽어서/.test(document.querySelector('#ops-decide').textContent)`, 4000, "업무 못 읽음 알림"); ok(!(await ev(`!!document.querySelector('[data-act="chout"][data-id="c:ga"]')`)), "업무 쪽도 카드 없음");
  /* 다른 창이 정해 둔 상태로 다시 읽기 → 정한 채널로 */
  await putOther(`{ scriptOut: ${JSON.stringify(OTHER)} }`); const old = await ev(`window.BRAINY.read("ct.set/ga").then(r => r.data)`);
  await go("/home/index.html?hfhold=ga&r=3#today"); await waitFor(homeReady, 12000); await waitFor(`window.__hfQ.length === 1`, 6000); await ev(`window.__hfQ[0].real().then(window.__hfQ[0].res), true`);
  await waitFor(`/다른 창 결정/.test(document.querySelector('.ch-ok')?.textContent || "")`, 5000, "읽은 결정"); ok(!(await ev(`!!document.querySelector('[data-act="chout"][data-id="c:ga"]')`)), "정한 채널은 카드 안 뜸");
  /* 돌아오면(보이기) 다시 읽기 — 그 읽기를 붙잡아 둔 채 되돌리기 저장 → 옛 응답(정한 판)을 늦게 돌려줘도 되돌린 화면 그대로 */
  await ev(`(() => { const n = Date.now; Date.now = () => n() + 600000; document.dispatchEvent(new Event("visibilitychange")); return true; })()`); await waitFor(`window.__hfQ.length === 2`, 4000, "보이면 다시 읽음");
  await click('.ch-ok [data-act="choutoff"]'); await waitFor(`document.querySelector('[data-act="hfpick"][data-id="c:ga"]')`, 5000, "되돌림"); ok(!(await out()), "칸 지움");
  await ev(`window.__hfQ[1].res(${JSON.stringify(old)}), true`);
  await sleep(500); ok(await ev(`!!document.querySelector('[data-act="hfpick"][data-id="c:ga"]') && !/다른 창 결정/.test(document.querySelector('.ch-ok')?.textContent || "")`), "늦은 옛 응답이 되돌린 화면을 덮지 않음");
  await go("/home/index.html#today"); await sleep(200);
});
P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
