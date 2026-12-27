#!/usr/bin/env node
/* 🗣 Brainy 홈 오늘 루틴 「큰바위 직접 훈련 하루 10개」 기본 줄(src/home-brday.js · 2026-12-27) — 조립한 home/index.html 을 머리 없는 Chrome 으로.
   서버만 가짜(tests/px/fake-supabase.js), 앱 · 받침 shim.js 는 그대로. 꾸민 자료만 · 바깥 연결 없음.
   돌리기: python3 build.py && node tests/home/brday.mjs        (화면 사진: SHOTS=폴더 node tests/home/brday.mjs)
   1 기존 사용자(루틴 목록 이미 있음)에게도 기본으로 보임 · 요약 없을 때 안내 · 고리 수에 한 개
   2 큰바위 요약대로 n/10 · 이어하기 · ★ 칩 주소 · 예문 본 답 안내 · 다른 기기에서 바뀌면 바로 · 다 하면 끝 표시
   3 날짜 전환 — 다른 날 요약은 0/10 · 시작
   4 빼기(한 번 더 묻고 · 되돌리기) · 새로고침해도 빠진 채(삭제 존중) · 루틴 관리에서 다시 넣기 · 저장 실패면 되돌림
   5 폰 390 · 320 — 넘침 없음 · 누르는 곳 44px
   6 오늘 목표 개수(br.d10/main · 2026-12-27 12:38 동욱 「세트 숫자도 수정 … 모솔앱도 마찬가지」) — − 숫자 ＋ · 진행 중 바꿔도 센 수 그대로 · 끝 표시 · 고리 · 새로고침 · 날짜 바뀌면 10 · 실패면 되돌림
   7 🗂 상황 고르기 — 큰바위를 안 열어도(요약 없음) 홈에서 상황 목록 · 분류 · 찾기 · ☆ 넣기/빼기(br.fav/main 한 칸만 · 다른 ★ 보존) · 줄의 ★ 칩 · 답한 상황 ✓ · 큰 자료는 열 때만
   8 폰 390 · 320 — 목표 칸 · 상황 고르기 펼침 넘침 없음 · 44px */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED, TODAY } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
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
/* 기존 사용자 — 루틴 목록이 이미 있고 기본 줄을 처음 만든 뒤(recSeeded) */
const SEED2 = Object.assign({}, SEED, { "marks/routines": { list: [{ id: "r1", title: "물 마시기", days: [], paused: false }], recSeeded: true } });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed2") || "null") || ${JSON.stringify(SEED2)}; window.confirm = function () { return true; };` });
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
await size(1280, 900);
const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
const homeReady = `document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`;
async function home(hash, { fresh = true, seed = null } = {}) {
  if (fresh) {
    await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
    await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
    if (seed) await ev(`localStorage.setItem("__seed2", ${JSON.stringify(JSON.stringify(Object.assign({}, SEED2, seed)))}), true`);
  }
  await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await sleep(200);
  await waitFor(homeReady, 12000, "홈 화면"); await sleep(300);
}
const click = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.disabled) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
const doc = (p) => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const text = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };
const YD = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
const FAV = { ids: { "sit:h1/": "2026-12-27T02:00:00Z", "sit:m 1/so-a": "2026-12-27T01:00:00Z", "dir:x": "2026-12-26T00:00:00Z" } };
const SUM = (o = {}) => Object.assign({ day: TODAY, n: 3, goal: 10, peeked: 1, last: new Date().toISOString(), favs: [{ s: "h1", w: "", t: "카톡 꾸민 상황", c: "카톡", done: true }, { s: "m 1", w: "so-a", t: "대면 꾸민 상황", c: "대면", done: false }], at: new Date().toISOString() }, o);
const row = () => ev(`(() => { const r = document.getElementById("rt-brd"); if (!r) return null; const a = r.querySelector("a.rt-ck");
  return { t: r.textContent.replace(/\\s+/g, " "), href: a && a.getAttribute("href"), done: r.classList.contains("rt-done"), chips: [...r.querySelectorAll(".brd-fav a")].map(c => [c.textContent, c.getAttribute("href")]), ring: (document.querySelector("#today-checks .ring") || {}).textContent }; })()`);

await test(1, "기존 사용자에게도 기본으로 보임 · 요약 없을 때 안내 · 고리 수에 한 개", async () => {
  await home("#today/routine");
  await waitFor(`document.getElementById("rt-brd")`, 6000, "큰바위 줄");
  const r = await row();
  ok(/큰바위 직접 훈련/.test(r.t) && /0\/10/.test(r.t) && /▶ 시작/.test(r.t) && r.href === "../bigrock/#a/d10", "처음 줄: " + JSON.stringify(r));
  ok(/아직 오늘 답한 문제가 없어요/.test(r.t) && !r.chips.length, "요약 없을 때 안내: " + r.t);
  ok(await ev(`!localStorage.getItem("home.brsits")`), "★ 상황이 없는데 큰 상황 목록을 읽음");
  ok(/물 마시기/.test(await text("#today-checks")), "기존 루틴이 사라짐");
  const ring = r.ring; ok(/\/\d+/.test(ring), "고리: " + ring);
  /* 고리 분모 = 기존 오늘 루틴 + 1 */
  const due = await ev(`document.querySelectorAll('#today-checks .rt-due .rt-item').length`);
  ok(ring.endsWith("/" + (due + 1)), `고리 분모에 큰바위 줄이 안 들어감: ${ring} · 기존 ${due}`);
  ok(await doc("marks/brdaily") === null && await doc("marks/routines") && !JSON.stringify(await doc("marks/routines")).includes("큰바위"), "보기만 했는데 무엇을 저장함");
  await shot("brd-first-1280");
});

await test(2, "큰바위 요약대로 n/10 · 이어하기 · ★ 칩 · 예문 본 답 안내 · 다른 기기에서 바뀌면 바로 · 다 하면 끝", async () => {
  await home("#today/routine", { seed: { "br.day/main": SUM(), "br.fav/main": FAV } });
  await waitFor(`document.querySelector("#rt-brd .brd-fav a")`, 6000, "큰바위 줄 ★");
  let r = await row();
  ok(/3\/10/.test(r.t) && /▶ 이어하기/.test(r.t) && !r.done, "진행: " + r.t);
  ok(/예문 보고 낸 답 1개는 뺐어요/.test(r.t) && /마지막 \d\d:\d\d/.test(r.t), "안내: " + r.t);
  ok(JSON.stringify(r.chips) === JSON.stringify([["✓ 카톡 꾸민 상황", "../bigrock/#a/d10/h1"], ["대면 꾸민 상황", "../bigrock/#a/d10/m%201/so-a"]]), "★ 칩: " + JSON.stringify(r.chips));
  await ev(`window.__fakeRemoteSet("br.day/main", ${JSON.stringify(SUM({ n: 7 }))}), true`);
  await waitFor(`/7\\/10/.test(document.getElementById("rt-brd").textContent)`, 4000, "다른 기기에서 7");
  const ring0 = (await row()).ring;
  await ev(`window.__fakeRemoteSet("br.day/main", ${JSON.stringify(SUM({ n: 10 }))}), true`);
  await waitFor(`document.getElementById("rt-brd").classList.contains("rt-done")`, 4000, "10/10 끝");
  r = await row();
  ok(/10\/10/.test(r.t) && /▶ 하나 더/.test(r.t), "끝 표시: " + r.t);
  const [a0, b0] = ring0.split("/").map(Number), [a1, b1] = r.ring.split("/").map(Number);
  ok(b0 === b1 && a1 === a0 + 1, "다 하면 고리 하나 올라감: " + ring0 + " → " + r.ring);
});

await test(3, "날짜 전환 — 어제 요약은 0/10 · 시작 · ★ 는 남고 답함 표시 없음", async () => {
  await home("#today/routine", { seed: { "br.day/main": SUM({ day: YD, n: 9 }), "br.fav/main": FAV } });
  await waitFor(`document.querySelector("#rt-brd .brd-fav a")`, 6000, "큰바위 줄 ★");
  const r = await row();
  ok(/0\/10/.test(r.t) && /▶ 시작/.test(r.t) && !/예문 보고/.test(r.t), "어제 값이 남음: " + r.t);
  ok(r.chips.length === 2 && r.chips.every(c => !/^✓/.test(c[0])), "★ 칩: " + JSON.stringify(r.chips));
});

await test(4, "빼기(묻고 · 되돌리기) · 새로고침해도 빠진 채 · 루틴 관리에서 다시 넣기 · 저장 실패면 되돌림", async () => {
  await home("#today/routine", { seed: { "br.day/main": SUM() } });
  await waitFor(`document.querySelector("#rt-brd [data-act=brdask]:not([disabled])")`, 6000, "빼기 단추(서버 읽은 뒤)");
  const ring0 = (await row()).ring;
  ok(await click("#rt-brd [data-act=brdask]"), "빼기"); await sleep(100);
  ok(/뺄까요/.test(await text("#rt-brd")) && await doc("marks/brdaily") === null, "한 번 더 묻지 않고 지움");
  ok(await click("#rt-brd [data-act=brdno]"), "취소"); await sleep(100); ok(!/뺄까요/.test(await text("#rt-brd")), "취소 안 됨");
  await click("#rt-brd [data-act=brdask]"); await sleep(80); ok(await click("#rt-brd [data-act=brdoff]"), "빼기 확인");
  await waitFor(`(window.__fakeDocs()["marks/brdaily"] || {}).data && window.__fakeDocs()["marks/brdaily"].data.off === true`, 4000, "off 저장");
  ok(!(await ev(`!!document.querySelector("#rt-brd a.rt-ck")`)) && /뺐어요/.test(await text("#rt-brd")), "빼고도 줄이 남음 / 안내 없음");
  const ring1 = await text("#today-checks .ring"); ok(+ring1.split("/")[1] === +ring0.split("/")[1] - 1, "고리 분모가 안 줄어듦: " + ring0 + " → " + ring1);
  ok(await click("#rt-brd [data-act=brdon]"), "되돌리기");
  await waitFor(`window.__fakeDocs()["marks/brdaily"].data.off === false && document.querySelector("#rt-brd a.rt-ck")`, 4000, "되돌림");
  /* 다시 빼고 새로고침 → 빠진 채(기본 줄이 다시 안 생김) · 관리 칸에서 다시 넣기 */
  await click("#rt-brd [data-act=brdask]"); await sleep(80); await click("#rt-brd [data-act=brdoff]");
  await waitFor(`window.__fakeDocs()["marks/brdaily"].data.off === true`, 4000, "다시 off");
  await P.send("Page.reload", { ignoreCache: true }); await sleep(200); await waitFor(homeReady, 12000, "새로고침한 홈"); await waitFor(`document.getElementById("rt-mine")`, 6000, "루틴 칸"); await sleep(600);   /* 같은 주소로 이동은 다시 읽지 않는다 — 진짜 새로고침 */
  ok(!(await ev(`!!document.querySelector("#rt-brd")`)), "새로고침했더니 뺀 줄이 다시 생김");
  ok(await ev(`(() => { const d = [...document.querySelectorAll("#rt-mine details, #rt-mine .fold")][0]; const h = document.querySelector("#rt-mine .fhead, #rt-mine summary"); if (h && !document.querySelector(".brd-m [data-act=brdon]")?.offsetParent) h.click(); return true; })()`), "관리 펼침");
  await waitFor(`document.querySelector(".brd-m [data-act=brdon]:not([disabled])")`, 4000, "관리 칸의 다시 넣기");
  /* 저장 실패 → 되돌림 · 오류 안내 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "marks/brdaily" })), true`);
  await click(".brd-m [data-act=brdon]");
  await waitFor(`/저장하지 못해 되돌렸어요/.test(document.getElementById("today-checks").textContent)`, 4000, "실패 안내");
  ok(!(await ev(`!!document.querySelector("#rt-brd a.rt-ck")`)) && (await doc("marks/brdaily")).off === true, "실패했는데 화면이 바뀐 채");
  await ev(`localStorage.removeItem("__fail"), true`);
  await click(".brd-m [data-act=brdon]");
  await waitFor(`document.querySelector("#rt-brd a.rt-ck") && window.__fakeDocs()["marks/brdaily"].data.off === false`, 4000, "다시 넣기");
});

await test(5, "폰 390 · 320 — 넘침 없음 · 누르는 곳 44px", async () => {
  for (const w of [390, 320]) {
    await size(w, 844, true);
    await home("#today/routine", { seed: { "br.day/main": SUM({ favs: SUM().favs.concat([{ s: "long", w: "", t: "아주 긴 상황 이름이 들어가도 줄이 바뀌어야 하는 꾸민 상황 하나", c: "모임", done: false }]) }), "br.fav/main": { ids: Object.assign({ "sit:long/": "2026-12-27T03:00:00Z" }, FAV.ids) } } });
    await waitFor(`document.querySelectorAll("#rt-brd .brd-fav a").length === 3`, 6000, "큰바위 줄 ★ 3");
    const g = await ev(`(() => { const r = document.getElementById("rt-brd"), sw = document.documentElement.scrollWidth, cw = document.documentElement.clientWidth;
      const tap = [...r.querySelectorAll("a.rt-ck, .brd-fav a, [data-act=brdask], [data-act=brdgoal], input.brd-gi, [data-act=brdpick]")].map(e => Math.round(e.getBoundingClientRect().height));
      const over = [...r.querySelectorAll("*")].filter(e => e.getBoundingClientRect().right > cw + 1).map(e => e.className || e.tagName);
      return { sw, cw, tap, over }; })()`);
    ok(g.sw <= g.cw && !g.over.length, w + " 넘침: " + JSON.stringify(g));
    ok(g.tap.every(h => h >= 44), w + " 44px 아래: " + JSON.stringify(g.tap));
    await shot("brd-" + w);
  }
  await size(1280, 900);
});

await test(6, "오늘 목표 개수 — − 숫자 ＋ · 진행 중 바꿔도 센 수 그대로 · 끝 표시 · 고리 · 새로고침 · 날짜 바뀌면 10 · 실패면 되돌림", async () => {
  await home("#today/routine", { seed: { "br.day/main": SUM() } });
  await waitFor(`document.querySelector("#rt-brd [data-act=brdgoal][data-v='1']:not([disabled])")`, 6000, "목표 ＋(서버 읽은 뒤)");
  const ring0 = (await row()).ring;
  ok(await click("#rt-brd [data-act=brdgoal][data-v='1']"), "＋");
  await waitFor(`(window.__fakeDocs()["br.d10/main"] || {}).data && window.__fakeDocs()["br.d10/main"].data.goal === 11`, 4000, "목표 11 저장");
  let d = await doc("br.d10/main"); ok(d.day === TODAY && /^\d{4}-/.test(d.at), "목표 문서: " + JSON.stringify(d));
  let r = await row(); ok(/3\/11/.test(r.t) && /하루 11개/.test(r.t) && /남은 8개/.test(r.t), "3/11: " + r.t);
  /* 숫자 직접 쓰기 — 2 (이미 3개 했으니 끝) */
  await ev(`(() => { const i = document.querySelector("#rt-brd input.brd-gi"); i.value = "2"; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`document.getElementById("rt-brd").classList.contains("rt-done") && window.__fakeDocs()["br.d10/main"].data.goal === 2`, 4000, "목표 2 — 끝 · 저장");
  r = await row(); ok(/3\/2/.test(r.t) && /▶ 하나 더/.test(r.t) && (await doc("br.d10/main")).goal === 2 && (await doc("br.day/main")).n === 3, "센 수 그대로 · 끝: " + r.t);
  const [a0] = ring0.split("/").map(Number), [a1] = r.ring.split("/").map(Number); ok(a1 === a0 + 1, "끝나면 고리 올라감: " + ring0 + " → " + r.ring);
  ok(await ev(`!!document.querySelector("#rt-brd [data-act=brdgoal][data-v='1']")`), "끝난 뒤에도 목표 칸이 보여야 함(늘려서 이어 하기)");
  /* 이상한 값 — 빈 칸은 원래 수, 99 는 50 */
  await ev(`(() => { const i = document.querySelector("#rt-brd input.brd-gi"); i.value = ""; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`); await sleep(150);
  ok((await doc("br.d10/main")).goal === 2 && (await ev(`document.querySelector("#rt-brd input.brd-gi").value`)) === "2", "빈 칸이 저장됨");
  await ev(`(() => { const i = document.querySelector("#rt-brd input.brd-gi"); i.value = "99"; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`window.__fakeDocs()["br.d10/main"].data.goal === 50`, 4000, "50 까지");
  /* 다른 기기(큰바위 진행 띠)에서 바꾸면 바로 */
  await ev(`window.__fakeRemoteSet("br.d10/main", { day: "${TODAY}", goal: 5, at: new Date().toISOString() }), true`);
  await waitFor(`/3\\/5/.test(document.getElementById("rt-brd").textContent)`, 4000, "다른 기기에서 5");
  /* 새로고침 — 그대로 */
  await P.send("Page.reload", { ignoreCache: true }); await sleep(200); await waitFor(homeReady, 12000, "새로고침"); await waitFor(`document.getElementById("rt-brd")`, 6000, "줄");
  await waitFor(`/3\\/5/.test(document.getElementById("rt-brd").textContent)`, 4000, "새로고침 뒤 3/5");
  /* 날짜가 바뀌면 — 어제 정한 목표는 안 씀 · 10 */
  await ev(`window.__fakeRemoteSet("br.d10/main", { day: "${YD}", goal: 5, at: "x" }), true`);
  await waitFor(`/3\\/10/.test(document.getElementById("rt-brd").textContent)`, 4000, "어제 목표 → 10");
  /* 저장 실패 → 되돌림 · 안내 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "br.d10/" })), true`);
  await click("#rt-brd [data-act=brdgoal][data-v='-1']");
  await waitFor(`/목표를 저장하지 못해 되돌렸어요/.test(document.getElementById("rt-brd").textContent)`, 4000, "실패 안내");
  ok(/3\/10/.test((await row()).t) && (await doc("br.d10/main")).day === YD, "실패했는데 바뀐 채");
  await ev(`localStorage.removeItem("__fail"), true`);
});

const SITS = { items: [
  { id: "k1", category: "카톡", title: "꾸민 카톡 상황 하나", opening: "ㅎㅇ", skills: ["w-a"] },
  { id: "k2", category: "카톡", title: "꾸민 카톡 답장 늦음", opening: "ㅋㅋ", skills: ["w-b", "w-c"] },
  { id: "f1", category: "첫 만남", title: "꾸민 첫 만남 인사", opening: "안녕하세요", skills: ["w-a"] },
  { id: "x0", category: "카톡", title: "첫 말 없는 상황", opening: "", skills: ["w-a"] } ], updatedAt: "t" };
await test(7, "상황 고르기 — 큰바위를 안 열어도 · 분류 · 찾기 · ☆ 넣기/빼기(한 칸만) · 줄 ★ 칩 · 답한 상황 ✓ · 큰 자료는 열 때만", async () => {
  await home("#today/routine", { seed: { "br.data/sit": SITS, "br.fav/main": { ids: { "dir:x": "2026-12-26T00:00:00Z" } } } });
  await waitFor(`document.querySelector("#rt-brd [data-act=brdpick]")`, 6000, "상황 고르기 단추");
  await sleep(400);
  ok(await ev(`!localStorage.getItem("home.brsits")`), "열기 전에 큰 상황 목록을 읽음");
  ok(await click("#rt-brd [data-act=brdpick]"), "상황 고르기");
  await waitFor(`document.querySelector("#brd-pick [data-act=brdcat]")`, 4000, "분류 칩");
  const cats = await ev(`[...document.querySelectorAll("#brd-pick [data-act=brdcat]")].map(b => b.textContent)`);
  ok(JSON.stringify(cats) === JSON.stringify(["카톡", "첫 만남"]), "분류: " + JSON.stringify(cats));
  ok(/★ 한 상황이 없어요/.test(await text("#brd-pick")) && (await ev(`document.querySelector("#brd-pick .brd-next").getAttribute("href")`)) === "../bigrock/#a/d10", "★ 없음 · 추천 다음 문제");
  await click("#brd-pick [data-act=brdcat][data-v='카톡']");
  await waitFor(`document.querySelectorAll("#brd-res .brd-sit").length === 2`, 3000, "카톡 2개(첫 말 없는 상황은 뺌)");
  const hrefs = await ev(`[...document.querySelectorAll("#brd-res .brd-sgo")].map(a => a.getAttribute("href"))`);
  ok(JSON.stringify(hrefs) === JSON.stringify(["../bigrock/#a/d10/k1/w-a", "../bigrock/#a/d10/k2/w-b"]), "누르면 그 상황 바로 답하기: " + JSON.stringify(hrefs));
  await click("#brd-pick [data-act=brdcat][data-v='카톡']");
  ok(await ev(`(() => { const i = document.getElementById("brd-q"); i.focus(); i.value = "인사"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`), "찾기 칸");
  await waitFor(`document.querySelectorAll("#brd-res .brd-sit").length === 1 && /첫 만남 인사/.test(document.getElementById("brd-res").textContent)`, 3000, "찾기 결과");
  ok(await ev(`document.activeElement && document.activeElement.id === "brd-q"`), "찾다가 초점이 빠짐");
  /* ☆ 넣기 — br.fav/main 한 칸만 · dir:x 보존 · 줄에 ★ 칩 */
  await click("#brd-res [data-act=brdfav]");
  await waitFor(`(((window.__fakeDocs()["br.fav/main"] || {}).data || {}).ids || {})["sit:f1/w-a"]`, 4000, "☆ 저장");
  let ids = (await doc("br.fav/main")).ids; ok(ids["dir:x"] && Object.keys(ids).length === 2, "다른 ★ 가 지워짐: " + JSON.stringify(ids));
  await waitFor(`[...document.querySelectorAll("#rt-brd .brd-fav a")].some(a => a.getAttribute("href") === "../bigrock/#a/d10/f1/w-a")`, 3000, "줄의 ★ 칩");
  ok(/꾸민 첫 만남 인사/.test(await text("#rt-brd .brd-fav")), "★ 칩 이름");
  /* 다른 기기에서 ★ 가 바뀐 뒤에도(버전) 다시 누르면 빼기 */
  await click("#brd-res [data-act=brdfav]");
  await waitFor(`!(((window.__fakeDocs()["br.fav/main"] || {}).data || {}).ids || {})["sit:f1/w-a"]`, 4000, "★ 빼기");
  ok((await doc("br.fav/main")).ids["dir:x"], "빼다가 다른 ★ 가 지워짐");
  /* 큰바위 요약에 답한 상황 → ✓ */
  /* 입력 중에는 softRender가 갱신을 미룬다. 검색을 마친 뒤에도 검색어와 완료 표시가 함께 남아야 한다. */
  await ev(`document.getElementById("brd-q").blur(), true`);
  await ev(`window.__fakeRemoteSet("br.day/main", ${JSON.stringify(SUM({ n: 1, sits: ["f1"], favs: [] }))}), true`);
  await waitFor(`/✓ 꾸민 첫 만남 인사/.test(document.getElementById("brd-res").textContent) && /오늘 답함/.test(document.getElementById("brd-res").textContent)`, 4000, "답한 상황 ✓");
  ok(await ev(`document.getElementById("brd-q").value === "인사"`), "완료 표시 뒤 검색어 유지");
  ok(await ev(`!!localStorage.getItem("home.brsits")`), "상황 이름이 이 기기에 남지 않음(다음엔 다시 읽음)");
});

await test(8, "폰 390 · 320 — 목표 칸 · 상황 고르기 펼침 넘침 없음 · 44px", async () => {
  for (const w of [390, 320]) {
    await size(w, 844, true);
    await home("#today/routine", { seed: { "br.day/main": SUM(), "br.data/sit": SITS, "br.fav/main": { ids: { "sit:k2/w-b": "2026-12-27T00:00:00Z" } } } });
    await waitFor(`document.querySelector("#rt-brd [data-act=brdpick]")`, 6000, "상황 고르기");
    await click("#rt-brd [data-act=brdpick]");
    await waitFor(`document.querySelector("#brd-pick [data-act=brdcat]")`, 4000, "분류");
    await click("#brd-pick [data-act=brdcat][data-v='카톡']"); await sleep(150);
    const g = await ev(`(() => { const r = document.getElementById("rt-brd"), sw = document.documentElement.scrollWidth, cw = document.documentElement.clientWidth;
      const small = [...r.querySelectorAll("a:not(.rt-proj), button, input")].filter(e => e.getBoundingClientRect().height > 0).filter(e => e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5).map(e => (e.dataset.act || e.className) + ":" + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height));
      const over = [...r.querySelectorAll("*")].filter(e => e.getBoundingClientRect().right > cw + 1).map(e => e.className || e.tagName);
      return { sw, cw, small, over }; })()`);
    ok(g.sw <= g.cw && !g.over.length && !g.small.length, w + ": " + JSON.stringify(g));
    if (SHOTS) { await ev(`(document.getElementById("rt-brd").scrollIntoView({ block: "start" }), true)`); await sleep(250); await shot("brd-pick-" + w); }
  }
  await size(1280, 900);
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
