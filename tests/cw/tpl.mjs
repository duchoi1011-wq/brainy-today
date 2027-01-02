#!/usr/bin/env node
/* 🧩 관제 템플릿 창고 — 편에서 온 「▶ 바로 쓰기」 고르기 · 찾은 뒤 유형 칩 수 · 그림 못 받을 때 (2026-12-25 동욱 「구간별 탬플릿은 대본 연출 모두 대본만 , 연출템플릿추가 … 추천 … 모든앱에 적용해」 · 검수).
   서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/cw/tpl.mjs
   1 찾으면 목록 수 = 🎬 유형 칩 「전체」 수 = 왼쪽 「전체」 수  2 영상 템플릿 바로 쓰기 — 💡 추천 · 왜 · 구간 · 📝 대본만 · 🎬 연출 템플릿 추가 → 문안만 채움(안 보냄)
   3 대본 층 없는 템플릿 — 대본을 약속하지 않음  4 썸네일 · 글 채널은 예전처럼 바로 채움  5 그림을 못 받으면 원본 유튜브로 한 번 더 · 그래도 못 받으면 한두 줄  6 390 폭 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { writeFileSync } from "node:fs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();

const LAYERS = [{ id: "script", name: "📝 대본", short: "대본" }, { id: "scene", name: "🎥 장면 연출", short: "장면" }, { id: "caption", name: "💬 자막", short: "자막" }];
const VTS = [{ id: "promotion", name: "광고·홍보", icon: "📣" }, { id: "docu", name: "다큐·기록", icon: "🎥" }, { id: "review", name: "후기·비교", icon: "🔍" }];
const C = (id, name, layers, extra) => Object.assign({ id, name, intro: "꾸민 소개 " + name, layers, media: ["가로 영상", "쇼츠·릴스"], frames: [], keep: ["첫 3초 안에 질문"], follow: ["천천히 보여 주기"], byName: "꾸민 참고 채널" }, extra || {});
const TREE = [{ id: "script", name: "대본", icon: "📝", use: "말의 순서", kids: [{ id: "script/videoType/review", name: "후기·비교", icon: "🔍", group: "영상 종류별", ids: ["a1", "a2", "b1"] }] },
  { id: "part", name: "효과 부품", icon: "🧩", use: "장면 하나에 얹는 효과", kids: [{ id: "part/item/자막 효과", name: "자막 효과", icon: "💬", group: "", ids: ["pt"] }, { id: "part/item/화면 틀", name: "화면 틀", icon: "🪟", group: "그 외", ids: [] }] }];
const TPLG = () => ({ ...TPL, tree: TREE, cards: [C("pt", "찢은 종이 자막 부품", { caption: { say: "찢은 종이" } }, { part: "자막 효과", videoType: "review", by: "t1" }), ...TPL.cards] });   // 🗂 조직도 · 🧩 부품 시험에서만
const TPL = { at: iso(-60000), layers: LAYERS, videoTypes: VTS, cards: [
  C("a1", "노란 자막 리뷰 (대본+연출)", { script: { say: "질문으로 열기" }, scene: { say: "손 클로즈업" }, caption: { say: "노란 자막" } }, { videoType: "review", borrow: [{ part: "훅", what: "손으로 먼저 보여 주기" }] }),
  C("a2", "담백한 대본 흐름", { script: { say: "훅 → 정리" } }, { videoType: "review" }),
  C("a3", "비교 연출 (연출만)", { scene: { say: "나란히 비교" }, caption: { say: "노란 자막 숫자" } }, { videoType: "review" }),
  C("a4", "다큐 현장 연출", { scene: { say: "현장 기록" } }, { videoType: "docu", frames: ["/nope-404.jpg"], url: "https://www.youtube.com/watch?v=AbCdEfGhIjK" }),
  C("a5", "광고 썸네일", {}, { media: ["썸네일"], thumb: true, videoType: "promotion" }),
  C("a6", "노란 글 쓰레드 대본", { script: { say: "한 줄 질문" } }, { media: ["블로그"], videoType: "promotion" }),
  /* media 가 비어 온 실데이터 모양 (2026-12-25 검수 — 관제 영상 카드 28개 누락): b1 유튜브 세트(장면·소리 층) · b2 썸네일(영상 아님) · b3 가로 영상으로 적힌 대본 · b4 media 비고 근거 없음(블로그 글) */
  C("b1", "유튜브 · 현장 기록 세트", { script: { say: "현장으로 열기" }, scene: { say: "와이드로 시작" }, sound: { say: "현장음" } }, { media: [], item: "유튜브", tag: "", videoType: "review" }),
  C("b2", "유튜브 썸네일 모양", {}, { media: [], item: "유튜브", tag: "썸네일", videoType: "promotion", thumb: true }),
  C("b3", "가로 긴 영상 대본", { script: { say: "문제 → 해결" } }, { media: [], item: "유튜브", tag: "유튜브 · 가로 긴 영상", videoType: "promotion" }),
  C("b4", "근거 없는 글 카드", {}, { media: [], item: "블로그", tag: "", videoType: "docu", etc: true })] };
const work = (key, title) => ({ key, title, new: true, gates: [{ n: 1, s: "me" }], at: iso(-3600000), log: [], files: [] });
const BR = { id: "t1", name: "시험 채널", team: { id: "t1", name: "시험", state: "쉼" }, works: [work("w1", "꾸민 편 하나")], channels: ["유튜브", "쓰레드"], plan: { at: iso(-60000), scripts: [] } };
const SEED = { "cw.data/main": { at: iso(-5000), brands: [BR], checks: [], gates: [{ n: 1, name: "기획" }] }, "cw.data/alive": { at: iso(-5000) }, "cw.data/tpl": TPL };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch({ width: 1280, height: 900 });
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
async function open(path, w, reset = true) {
  await size(w);
  if (reset) {
    await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
    await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(SEED))}); true`);
  }
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(400);
}
const set = () => ev(`(window.__fakeDocs()["ct.set/t1"] || {}).data`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };

const W = ch => "/brainy-today/cw/index.html#tpl/w/t1/w1/" + encodeURIComponent(ch);
const talkIn = () => ev(`(document.getElementById("talk-in") || {}).value || ""`);
const wide = () => ev(`(() => { const small = [...document.querySelectorAll(".tpl-box button, .tpl-box select, .tpl-box a.btn")].filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim().slice(0, 20));
  return { sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth, box: document.querySelector(".tpl-box").scrollWidth - document.querySelector(".tpl-box").clientWidth, small }; })()`);
const sent = () => ev(`Object.keys(window.__fakeDocs()).filter(k => k.indexOf("cw.talk/") === 0 && (((window.__fakeDocs()[k] || {}).data || {}).turns || []).length).length`);

await test("1280 1 찾은 뒤 — 목록 수 · 🎬 유형 칩 수 · 왼쪽 수가 같이 바뀜", async () => {
  await open("/brainy-today/cw/index.html#tpl", 1280);
  await waitFor(`document.querySelector(".tpl-vt")`, 10000, "유형 칩 줄");
  const read = () => ev(`({ n: document.querySelector(".tpl-n").textContent, all: document.querySelector('.tpl-vt [data-tgv=""] small').textContent, rev: (document.querySelector('.tpl-vt [data-tgv="review"] small') || {}).textContent || "0",
    side: document.querySelector(".tpl-side .tn small").textContent, cards: document.querySelectorAll(".tpl-list .tcard").length })`);
  let r = await read(); ok(r.n === "최근 넣은 순 · 10개" && r.all === "10" && r.rev === "4" && r.side === "10", "처음: " + JSON.stringify(r));
  await ev(`(() => { const q = document.querySelector("[data-tgq]"); q.focus(); q.value = "노란 자막"; q.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  r = await read(); ok(r.cards === 2 && r.n === "최근 넣은 순 · 2개" && r.all === "2" && r.side === "2" && r.rev === "2", "찾은 뒤: " + JSON.stringify(r));
  ok(await ev(`document.activeElement === document.querySelector("[data-tgq]")`), "찾기 칸 초점 잃음");
  noErrors();
});

for (const w of [1280, 390]) await test(`${w} 🗂 조직도 — 가지 · 분류로 거르고, 부품은 편 전체 추천 · 기본값에 안 나옴`, async () => {
  SEED["cw.data/tpl"] = TPLG();
  try {
    await open("/brainy-today/cw/index.html#tpl", w);
    await waitFor(`document.querySelector(".tpl-list .tcard")`);
    const box = w > 700 ? ".tpl-side" : ".tpl-main .tpl-lyrow";
    await ev(`[...document.querySelectorAll("${box} a")].find(a => /효과 부품/.test(a.textContent)).click(); true`);
    await waitFor(`location.hash === "#tpl/g/part" && document.querySelectorAll(".tpl-list .tcard").length === 1`);
    await ev(`[...document.querySelectorAll("${box} a")].find(a => /자막 효과/.test(a.textContent)).click(); true`);
    await waitFor(`/part%2Fitem/.test(location.hash) && /찢은 종이/.test(document.querySelector(".tpl-list").innerText)`);
    ok(await ev(`/효과 부품 › 자막 효과/.test(document.querySelector(".tpl-what").textContent)`), "지금 자리 글");
    ok(await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`), "가로 넘침");
    await ev(`document.querySelector(".tpl-list .tcard").click(); true`);
    await waitFor(`document.querySelector(".tpl-box")`);
    ok(/part%2Fitem/.test(await ev(`document.querySelector(".td-x").getAttribute("href")`)), "닫으면 그 분류로");
    await open(W("유튜브") + "/s/a2", w);
    await waitFor(`document.querySelector("[data-tpluo]")`); await ev(`document.querySelector("[data-tpluo]").click(); true`); await waitFor(`document.getElementById("td-use")`);
    ok(!(await ev(`/찢은 종이/.test(document.getElementById("td-use").innerHTML)`)), "부품이 연출 추천에 섞임");
    await open(W("유튜브") + "/s/pt", w); await waitFor(`document.querySelector(".tpl-box")`);
    ok(!(await ev(`!!document.querySelector("[data-tpldef]")`)), "부품에 기본값 단추");
    ok(!(await ev(`!!document.querySelector("[data-tpluo],[data-tpluse]")`)), "부품을 편 전체에 바로 쓰는 단추");
    await open("/brainy-today/cw/index.html#tpl/g/none", w); await waitFor(`/분류를 찾지 못했어요/.test((document.querySelector(".tpl-what") || {}).textContent || "")`);
    noErrors();
  } finally { SEED["cw.data/tpl"] = TPL; }
});

await test("1280 2 영상 템플릿 바로 쓰기 — 💡 추천 · 구간 · 📝 대본만 · 🎬 연출 템플릿 추가 → 문안만 채움", async () => {
  await open(W("유튜브") + "/s/a2", 1280);
  await waitFor(`document.querySelector("[data-tpluo]")`, 10000, "바로 쓰기 (고르기)");
  ok(!(await ev(`!!document.getElementById("td-use")`)), "누르기 전엔 고르기 칸이 닫혀 있음");
  await ev(`document.querySelector("[data-tpluo]").click(); true`);
  await waitFor(`document.getElementById("td-use")`, 3000, "고르기 칸");
  let t = await ev(`document.getElementById("td-use").innerText`);
  ok(/💡 추천\s*📝 대본만 \+ 🎬 「노란 자막 리뷰 \(대본\+연출\)」/.test(t) && /왜: 이 템플릿은 대본 층만 있어요/.test(t) && /같은 영상 유형\(후기·비교\)/.test(t), "추천 · 왜: " + t.slice(0, 300));
  ok(/① 영상 구간/.test(t) && /영상 전체/.test(t), "구간 칩");
  await ev(`document.querySelector('[data-tu="part"][data-v="훅"]').click(); true`);
  await ev(`(() => { const s = document.querySelector("[data-tus]"); s.value = "a3"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  t = await ev(`document.getElementById("td-use").innerText`);
  ok(/채울 문안: 「훅」 구간에 「담백한 대본 흐름」 📝 대본만 \+ 🎬 「비교 연출 \(연출만\)」 연출/.test(t), "미리 보기: " + t);
  ok(/💡 추천대로/.test(t), "추천과 다르면 「추천대로」");
  await ev(`document.querySelector('#td-use [data-tpluse]').click(); true`);
  await waitFor(`location.hash.indexOf("#w/t1/w1") === 0 && /대상 구간/.test((document.getElementById("talk-in") || {}).value || "")`, 6000, "편 화면 같이 하기 칸");
  const v = await talkIn();
  ok(/대상 구간: 「훅」만/.test(v) && /📝 대본 흐름만 가져와/.test(v) && /「비교 연출 \(연출만\)」 템플릿\(🎥 장면 연출 · 💬 자막\)에서 더해/.test(v), "문안: " + v);
  ok((await sent()) === 0, "보내지 않음");
  noErrors();
});

await test("1280 3 대본 층 없는 템플릿 — 🎬 연출만 · 대본을 약속하지 않음", async () => {
  await open(W("유튜브") + "/s/a3", 1280);
  await waitFor(`document.querySelector("[data-tpluo]")`, 10000, "바로 쓰기");
  await ev(`document.querySelector("[data-tpluo]").click(); true`);
  await waitFor(`document.getElementById("td-use")`, 3000, "고르기 칸");
  const t = await ev(`document.getElementById("td-use").innerText`);
  ok(/대본 층이 없어요/.test(t) && !/대본\+연출 모두|📝 대본만/.test(t) && !/연출 템플릿 추가/.test(t), "고르기 칸: " + t);
  await ev(`document.querySelector('#td-use [data-tpluse]').click(); true`);
  await waitFor(`location.hash.indexOf("#w/t1/w1") === 0 && ((document.getElementById("talk-in") || {}).value || "").length > 20`, 6000, "편 화면");
  const v = await talkIn();
  ok(/연출\(🎥 장면 연출 · 💬 자막\)만 가져와 — 대본은 이 편 대본 그대로/.test(v) && !/대본 흐름|대본과 연출/.test(v), "문안: " + v);
  noErrors();
});

await test("1280 4 썸네일 · 글 채널 — 예전처럼 누르면 바로 채움", async () => {
  await open(W("유튜브") + "/s/a5", 1280);
  await waitFor(`document.querySelector("[data-tpluse]")`, 10000, "썸네일 바로 쓰기");
  ok(!(await ev(`!!document.querySelector("[data-tpluo]")`)), "썸네일인데 고르기 칸");
  await ev(`document.querySelector("[data-tpluse]").click(); true`);
  await waitFor(`location.hash.indexOf("#w/t1/w1") === 0 && /광고 썸네일/.test((document.getElementById("talk-in") || {}).value || "")`, 6000, "썸네일 문안");
  ok(!/대상 구간|대본 흐름만/.test(await talkIn()), "썸네일 문안은 예전 그대로");
  await open(W("쓰레드") + "/s/a6", 1280, false);
  await waitFor(`document.querySelector("[data-tpluse]")`, 10000, "쓰레드 바로 쓰기");
  ok(!(await ev(`!!document.querySelector("[data-tpluo]")`)), "글 채널인데 고르기 칸");
  await ev(`document.querySelector("[data-tpluse]").click(); true`);
  await waitFor(`location.hash.indexOf("#w/t1/w1") === 0 && /노란 글 쓰레드 대본/.test((document.getElementById("talk-in") || {}).value || "")`, 6000, "쓰레드 문안");
  ok(/이 템플릿에서 가져올 층: 📝 대본/.test(await talkIn()), "글 채널 문안 예전 그대로");
  ok((await sent()) === 0, "보내지 않음");
  noErrors();
});

await test("1280 5 그림을 못 받으면 원본 유튜브로 한 번 더 · 그래도 못 받으면 한두 줄 + 원본 보기", async () => {
  await open("/brainy-today/cw/index.html#tpl/s/a4", 1280);
  await waitFor(`document.querySelector('.tcard[href$="/s/a4"] .tc-pic.txt .tpl-nopic:not([hidden])')`, 8000, "격자 카드 그림 실패 줄");
  const c = await ev(`document.querySelector('.tcard[href$="/s/a4"] .tc-pic').innerText`);
  ok(/그림을 못 받았어요 · 원본은 자세히에서/.test(c) && /첫 3초 안에 질문/.test(c), "카드: " + c);
  await waitFor(`document.querySelector('.td-pics.txt .tpl-nopic:not([hidden])')`, 8000, "자세히 그림 실패 줄");
  const d = await ev(`(() => { const b = document.querySelector(".td-pics"); return { t: b.innerText, a: (b.querySelector("a.btn") || {}).href || "" }; })()`);
  ok(/그림을 못 받았어요/.test(d.t) && /천천히 보여 주기|첫 3초/.test(d.t) && /youtube\.com\/watch/.test(d.a), "자세히: " + JSON.stringify(d));
  noErrors();
});

await test("390 6 폰 — 바로 쓰기 고르기 칸 넘침 없음 · 단추 44px", async () => {
  await open(W("유튜브") + "/s/a1", 390);
  await waitFor(`document.querySelector("[data-tpluo]")`, 10000, "바로 쓰기");
  await ev(`document.querySelector("[data-tpluo]").click(); true`);
  await waitFor(`document.getElementById("td-use")`, 3000, "고르기 칸");
  const t = await ev(`document.getElementById("td-use").innerText`);
  ok(/💡 추천\s*🧩 대본\+연출 모두/.test(t) && /대본과 연출이 다 있어요/.test(t) && !/💡 추천대로/.test(t), "대본+연출 템플릿 추천: " + t.slice(0, 200));
  await ev(`document.querySelector('[data-tu="part"][data-v="훅"]').click(); true`);
  ok(/이 템플릿이 「훅」에 빌려 주는 것: 손으로 먼저 보여 주기/.test(await ev(`document.getElementById("td-use").innerText`)), "구간에 빌려 주는 것");
  const wd = await wide(); ok(wd.sw <= wd.W && wd.box <= 0, "가로 넘침 " + JSON.stringify(wd)); ok(!wd.small.length, "44px 아래: " + wd.small.join(" / "));
  if (process.env.SHOT) { await ev(`document.getElementById("td-use").scrollIntoView(); true`); writeFileSync(`${process.env.SHOT}/cw-use-390.png`, Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64")); }
  await ev(`document.querySelector('#td-use [data-tpluse]').click(); true`);
  await waitFor(`location.hash.indexOf("#w/t1/w1") === 0 && /대상 구간/.test((document.getElementById("talk-in") || {}).value || "")`, 6000, "편 화면");
  ok(/대본과 연출\(📝 대본 · 🎥 장면 연출 · 💬 자막\)을 모두 가져와/.test(await talkIn()), "문안");
  noErrors();
});

await test("1280 7 media 가 빈 영상 카드 — 카드 · 맞는 목록 · 매체 거르기 · 바로 쓰기 · 추천 (원본 값은 그대로)", async () => {
  await open(W("유튜브"), 1280);
  await waitFor(`document.querySelector(".tpl-list .tcard")`, 10000, "목록");
  const ids = () => ev(`[...document.querySelectorAll(".tpl-list .tcard")].map(a => a.getAttribute("href").split("/s/")[1]).sort().join(",")`);
  const got = await ids();
  ok(/b1/.test(got) && /b3/.test(got) && !/b2|b4/.test(got), "유튜브에 맞는 목록: " + got);
  ok(/🎬 영상/.test(await ev(`document.querySelector('.tcard[href$="/s/b1"] .tc-tag').textContent`)), "tag 없는 영상 카드 표시");
  ok(/유튜브 · 가로 긴 영상/.test(await ev(`document.querySelector('.tcard[href$="/s/b3"] .tc-tag').textContent`)), "원래 tag 는 그대로");
  await ev(`document.querySelector('[data-tgm="*"]').click(); true`);
  await waitFor(`document.querySelectorAll(".tpl-list .tcard").length === 10`, 4000, "전체 10장");
  await ev(`document.querySelector('[data-tgm="가로 영상"]').click(); true`);
  await waitFor(`!document.querySelector('.tcard[href$="/s/b4"]')`, 4000, "가로 영상 거르기");
  const g2 = await ids(); ok(/b1/.test(g2) && /b3/.test(g2) && !/b2|b4/.test(g2), "가로 영상 칩: " + g2);
  await open(W("유튜브") + "/s/b3", 1280, false);
  await waitFor(`document.querySelector("[data-tpluo]")`, 10000, "영상 바로 쓰기 고르기");
  await ev(`document.querySelector("[data-tpluo]").click(); true`);
  await waitFor(`document.getElementById("td-use")`, 3000, "고르기 칸");
  const t = await ev(`document.getElementById("td-use").innerText`);
  ok(/💡 추천\s*📝 대본만 \+ 🎬/.test(t) && /연출 템플릿 추가/.test(t), "대본만 템플릿 추천: " + t.slice(0, 260));
  ok(await ev(`[...document.querySelectorAll("[data-tus] option")].some(o => /현장 기록 세트/.test(o.textContent))`), "연출 추가 후보에 tag 없는 영상 세트(b1)");
  await open(W("유튜브") + "/s/b2", 1280, false);
  await waitFor(`document.querySelector("[data-tpluse]")`, 10000, "썸네일 바로 쓰기");
  ok(!(await ev(`!!document.querySelector("[data-tpluo]")`)), "썸네일(media 빔)은 영상 고르기가 아님");
  await open(W("유튜브") + "/s/b4", 1280, false);
  await waitFor(`document.querySelector("[data-tpluse]")`, 10000, "글 카드 바로 쓰기");
  ok(!(await ev(`!!document.querySelector("[data-tpluo]")`)), "근거 없는 카드는 영상 아님");
  ok(await ev(`(() => { const d = window.__fakeDocs()["cw.data/tpl"]; const c = ((d && d.data || d || {}).cards || []).find(x => x.id === "b1"); return !c || (c.media || []).length === 0; })()`), "원본 media 는 비어 있는 그대로");
  noErrors();
});

/* 🎛 템플릿 워크플로우 (2026-12-28 동욱 「힉스필드나 드리미처럼 워크플로우로 … 대본이든 연출이든 각 카테고리별 추천별 등등으로 내가 지정해서 넣으면 그 템플릿과 소재등이 결합해서 결과물이 되게」) */
const typeIn = (sel, v) => ev(`(() => { const x = document.querySelector(${JSON.stringify(sel)}); x.focus(); x.value = ${JSON.stringify(v)}; x.dispatchEvent(new Event("input", { bubbles: true })); x.blur(); return true; })()`);
const prev = () => ev(`(document.getElementById("tf-prev") || {}).textContent || ""`);
const click = sel => ev(`(() => { const x = document.querySelector(${JSON.stringify(sel)}); if (!x) throw new Error("없음: " + ${JSON.stringify(sel)}); x.click(); return true; })()`);

await test("1280 8 워크플로우 — 전체 📝 · 🎬 · 💡 추천 · 구간 📝 🎬 · 지시 · 소재 → 결과 미리보기 → 문안만 채움", async () => {
  await open(W("유튜브"), 1280);
  await waitFor(`document.querySelector(".tf [data-tfslot='all-script'][aria-pressed='true']")`, 10000, "내 조합 칸 (전체 📝 고르는 중)");
  ok(await ev(`!document.querySelector(".tpl-side")`), "워크플로우일 땐 왼쪽 분류 대신 내 조합");
  ok(!(await ev(`document.querySelector('.tcw:has(.tcard[href$="/s/a3"]) [data-tfput]').disabled === false`)), "대본 층 없는 a3 는 📝 칸에 못 넣음");
  await click('.tcw:has(.tcard[href$="/s/a2"]) [data-tfput]');
  await waitFor(`/담백한 대본 흐름/.test(document.querySelector("[data-tfslot='all-script']").textContent)`, 3000, "전체 📝 에 a2");
  ok(/✓ 전체 📝/.test(await ev(`document.querySelector('.tcw:has(.tcard[href$="/s/a2"]) .tc-used').textContent`)), "카드에 넣은 곳 표시");
  await click("[data-tfslot='all-story']");
  await waitFor(`document.querySelector(".tf-rec") && /전체 · 🎬 연출/.test(document.querySelector(".tf-rec").textContent)`, 3000, "🎬 칸 추천");
  const rec = await ev(`document.querySelector(".tf-rec").innerText`);
  ok(/같이 고른 템플릿과 같은 유형\(후기·비교\)/.test(rec), "추천 왜: " + rec);
  await click('.tf-rec [data-tfput="a3"]');
  await waitFor(`/비교 연출/.test(document.querySelector("[data-tfslot='all-story']").textContent)`, 3000, "전체 🎬 에 a3");
  await click('[data-tfadd="훅"]');
  await waitFor(`document.querySelector(".tf-part[open] [data-tfslot='p0-script'][aria-pressed='true']")`, 3000, "훅 구간 펼침 · 📝 칸");
  await click('.tcw:has(.tcard[href$="/s/a1"]) [data-tfput]');
  await waitFor(`/노란 자막 리뷰/.test(document.querySelector("[data-tfslot='p0-story']").textContent)`, 3000, "대본+연출 템플릿은 🎬 칸에도 같이");
  await typeIn('.tf-part [data-tfin="say"]', "질문 한 줄로 시작");
  await typeIn('.tf-part [data-tfin="dir"]', "손 클로즈업 3초");
  await typeIn('.tf > [data-tfin="mat"]', "꾸민 소재 숫자 37%");
  await typeIn('.tf > [data-tfin="prompt"]', "말투는 담백하게");
  const p = await prev();
  ok(/영상 전체: 📝 대본은 「담백한 대본 흐름」 템플릿의 대본 흐름\(훅 → 정리\) · 🎬 연출은 「비교 연출 \(연출만\)」 템플릿의 🎥 장면 연출 · 💬 자막/.test(p), "전체: " + p);
  ok(/「훅」: 📝 대본은 「노란 자막 리뷰 \(대본\+연출\)」.*🎬 연출은 「노란 자막 리뷰 \(대본\+연출\)」.*빌려 쓸 것: 손으로 먼저 보여 주기 · 대본 지시: 질문 한 줄로 시작 · 연출 지시: 손 클로즈업 3초/.test(p), "구간: " + p);
  ok(/📚 쓸 소재: 꾸민 소재 숫자 37%/.test(p) && /✍️ 추가 지시: 말투는 담백하게/.test(p), "소재 · 지시: " + p);
  await click('.tf-tabs [data-tfpane="flow"]');   // 넓은 화면엔 탭이 안 보여도 상태만 바뀜 — 다시 그려도 글이 그대로인지
  ok((await ev(`document.querySelector('.tf-part [data-tfin="say"]').value`)) === "질문 한 줄로 시작", "다시 그려도 쓴 지시 그대로");
  await click("[data-tffill]");
  await waitFor(`location.hash.indexOf("#w/t1/w1") === 0 && /템플릿 창고의 아래 조합/.test((document.getElementById("talk-in") || {}).value || "")`, 6000, "같이 하기 칸");
  const v = await talkIn();
  ok(v.trim() === p.trim(), "채운 문안 = 미리보기");
  ok((await sent()) === 0, "보내지 않음");
  noErrors();
});

await test("1280 9 같이 하기 칸에 쓰던 글 — 묻고 뒤에 이어 붙임 · 취소하면 채우지 않음 (바로 쓰기도)", async () => {
  await open("/brainy-today/cw/index.html#w/t1/w1", 1280);
  await waitFor(`document.getElementById("talk-in")`, 10000, "같이 하기 칸");
  await typeIn("#talk-in", "내가 직접 쓴 글 한 줄");
  await ev(`location.hash = "#tpl/w/t1/w1/" + encodeURIComponent("유튜브"); true`);
  await waitFor(`document.querySelector('.tcw:has(.tcard[href$="/s/a2"]) [data-tfput]')`, 6000, "창고");
  await click('.tcw:has(.tcard[href$="/s/a2"]) [data-tfput]');
  await ev(`window.__ask = 0; window.confirm = () => { window.__ask++; return false; }; true`);
  await click("[data-tffill]"); await sleep(300);
  ok((await ev(`location.hash`)).indexOf("#tpl") === 0 && (await ev(`window.__ask`)) === 1, "취소하면 창고에 그대로");
  await ev(`window.confirm = () => true; true`);
  await click("[data-tffill]");
  await waitFor(`location.hash.indexOf("#w/t1/w1") === 0 && /템플릿 창고의 아래 조합/.test((document.getElementById("talk-in") || {}).value || "")`, 6000, "이어 붙임");
  const v = await talkIn();
  ok(v.indexOf("내가 직접 쓴 글 한 줄") === 0 && /담백한 대본 흐름/.test(v), "쓰던 글 + 문안: " + v.slice(0, 120));
  await ev(`location.hash = "#tpl/w/t1/w1/" + encodeURIComponent("유튜브") + "/s/a5"; true`);
  await waitFor(`document.querySelector(".tpl-box [data-tpluse]")`, 6000, "썸네일 바로 쓰기");
  await click(".tpl-box [data-tpluse]");
  await waitFor(`location.hash.indexOf("#w/t1/w1") === 0 && /광고 썸네일/.test((document.getElementById("talk-in") || {}).value || "")`, 6000, "바로 쓰기도 이어 붙임");
  ok((await talkIn()).indexOf("내가 직접 쓴 글 한 줄") === 0, "바로 쓰기도 쓰던 글 보존");
  ok((await sent()) === 0, "보내지 않음");
  noErrors();
});

await test("1280 10 자세히 창 「＋ 넣기」 → 갤러리로 · 글 채널 · 창고만 열면 워크플로우 없음", async () => {
  await open(W("유튜브") + "/s/a1", 1280);
  await waitFor(`document.querySelector('.tpl-box [data-tfput="a1"]')`, 10000, "자세히 넣기");
  ok(await ev(`!!document.querySelector(".tpl-box [data-tpluo]")`), "기존 ▶ 바로 쓰기도 그대로");
  await click('.tpl-box [data-tfput="a1"]');
  await waitFor(`!document.querySelector(".tpl-box") && /노란 자막 리뷰/.test(document.querySelector("[data-tfslot='all-script']").textContent) && /노란 자막 리뷰/.test(document.querySelector("[data-tfslot='all-story']").textContent)`, 4000, "넣고 갤러리로");
  await open(W("쓰레드"), 1280, false);
  await waitFor(`document.querySelector(".tpl-list .tcard")`, 8000, "쓰레드 창고");
  ok(await ev(`!document.querySelector(".tf") && !!document.querySelector(".tpl-side")`), "글 채널은 워크플로우 없음");
  await open("/brainy-today/cw/index.html#tpl", 1280, false);
  await waitFor(`document.querySelector(".tpl-list .tcard")`, 8000, "창고");
  ok(await ev(`!document.querySelector(".tf") && !document.querySelector(".tcw")`), "편 없이 연 창고는 예전 그대로");
  noErrors();
});

await test("390 11 폰 — 「🧩 내 조합 / 🖼 템플릿 고르기」 두 칸 · 넘침 없음 · 단추 44px", async () => {
  await open(W("유튜브"), 390);
  await waitFor(`document.querySelector(".tf-tabs")`, 10000, "두 칸 단추");
  const vis = () => ev(`({ tf: !!(document.querySelector(".tf") || {}).offsetParent, gal: !!(document.querySelector(".tpl-main") || {}).offsetParent })`);
  let s = await vis(); ok(!s.tf && s.gal, "처음엔 템플릿 고르기: " + JSON.stringify(s));
  await click('.tcw:has(.tcard[href$="/s/a1"]) [data-tfput]');
  await waitFor(`/내 조합 \\(2\\)/.test(document.querySelector('[data-tfpane="flow"]').textContent)`, 3000, "넣은 칸 수");
  await click('[data-tfpane="flow"]');
  s = await vis(); ok(s.tf && !s.gal, "내 조합: " + JSON.stringify(s));
  const wd = await ev(`(() => { const small = [...document.querySelectorAll(".tf button, .tf a.btn, .tf textarea, .tf input, .tf-tabs button")].filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => (e.textContent || e.placeholder).trim().slice(0, 20));
    return { sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth, small }; })()`);
  ok(wd.sw <= wd.W, "가로 넘침 " + JSON.stringify(wd)); ok(!wd.small.length, "44px 아래: " + wd.small.join(" / "));
  if (process.env.SHOT) writeFileSync(`${process.env.SHOT}/cw-flow-390.png`, Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64"));
  await click("[data-tfslot='all-story']");
  s = await vis(); ok(!s.tf && s.gal, "칸을 고르면 템플릿 고르기로: " + JSON.stringify(s));
  ok(/고르는 칸 전체 · 🎬 연출/.test(await ev(`document.querySelector(".tf-now").textContent`)), "고르는 칸 표시");
  noErrors();
});

server.close(); chrome.close && chrome.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
