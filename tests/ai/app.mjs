#!/usr/bin/env node
/* AI 실습 — 오늘 과 고르기 · 등록 전 잠금 · 체크 저장 꼴 · 채우기만(전송 없음) · 주소 셋 · 화면 폭 (2027-01-02). 꾸민 자료 · 가짜 서버만.
   돌리기: python3 build.py && node tests/ai/app.mjs [번호,…] · 캡처 SHOTS=<폴더> */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = (process.argv[2] || "").split(",").filter(Boolean), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

/* ---------- 꾸민 자료 ---------- */
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const ago = new Date(Date.now() - 3600e3).toISOString();
const crit = (...done) => ["준비하기 — 꾸민 자료를 고른다", "해 보기 — demo-skill 로 꾸민 글을 고친다", "쓸 것 정하기 — 다음에 쓸 말을 적는다"].map((t, box) => ({ t: "CH01-01 " + t, box, done: !!done[box] }));
const weekly = (id, week, n, o) => ({ id, track: "weekly", week, title: "T-꾸민 노트 " + id, displayTitle: n, exists: true, archived: false, status: "할일", estimate: "1h", crit: crit(), book: { glance: "", memo: [], more: "", quiz: [] }, note: { why: "꾸민 까닭", material: [], ask: ["꾸민 부탁 말 " + id], record: "", kept: [] },
  chapter: { parts: [{ h: "챕터 요약", md: "꾸민 요약 " + id }, { h: "해설", md: "꾸민 해설과 회귀 검사" }], quiz: [{ q: "꾸민 문제", a: "꾸민 답" }], terms: [] }, folder: "꾸민/결과/" + id, prompts: ["꾸민 부탁 말 " + id], ...o });
const skill = (id, week, n, o) => ({ id, track: "skill", week, title: "T-꾸민 초안 " + id, displayTitle: n, skills: ["demo-skill"], exists: false, draft: true, archived: false, status: "할일", estimate: "1h", crit: crit(), book: { glance: "꾸민 한눈에", memo: ["꾸민 외울 것"], more: "꾸민 더보기", quiz: [{ q: "꾸민 물음", a: "꾸민 답" }] }, folder: "꾸민/결과/" + id, prompts: ["꾸민 스킬 부탁 말"], ...o });
const plan = first => ({ title: "AI 실습", tracks: [{ id: "weekly", name: "주간 AI 실습" }, { id: "skill", name: "스킬 활용" }], steps: ["배우기", "해 보기", "비교하기", "내 일에 쓰기"].map((name, i) => ({ id: "s" + i, name })),
  weeks: [0, 1, 2, 3, 4, 5].map(i => ({ week: i + 1, start: day(first + i * 7), label: "꾸민 주제 " + (i + 1) })), glossary: [{ term: "회귀 검사", desc: "꾸민 뜻" }] });
const TASKS = [weekly("A1", 1, "끝낸 과", { status: "완료", archived: true, crit: crit(1, 1, 1) }), weekly("A2", 1, "첫 주 과"), weekly("A3", 2, "둘째 주 과"), skill("S1", 1, "등록 전 스킬 과"), skill("S2", 2, "등록된 스킬 과", { exists: true, draft: false }), weekly("A4", 3, "셋째 주 과")];
const main = (first, patch = {}) => ({ "ai.data/main": { plan: plan(first), tasks: TASKS.map(t => ({ ...t, ...(patch[t.id] || {}) })), updatedAt: ago } });
const talk = (id, content) => ({ ["ai.talk/" + id]: { at: ago, title: "꾸민", turns: [{ role: "user", content: "꾸민 말", at: ago }, { role: "assistant", content, at: ago }], past: [] } });

const chrome = await launch({ width: 1280, height: 900 }), P = await openPage(chrome.port);
let logs = [], SEED = {};
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(x => x.value || x.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const url = e.request.url;
  if (/supabase(\.min)?\.js/.test(url)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (url.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable"); await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(sessionStorage.getItem("__seed") || "{}");` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, what = expr, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(60); } throw new Error("기다려도 안 됨: " + what); }
async function size(w, h = w < 700 ? 844 : 900) { await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700 }); }
async function open(hash, seed) {
  SEED = seed;
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await waitFor(`location.pathname === "/__blank" && document.readyState === "complete"`);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), sessionStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))}), true`);
  await P.send("Page.navigate", { url: BASE + "/ai/index.html" + hash });
  await waitFor(`document.querySelector("#path a, #lesson h2, #wt .wt-t")`, "AI 실습 첫 화면"); await sleep(250);
}
const text = s => ev(`(document.querySelector(${JSON.stringify(s)}) || {}).innerText || ""`), click = s => ev(`document.querySelector(${JSON.stringify(s)}).click()`);
const docs = () => ev(`window.__fakeDocs()`), ok = (c, m) => { if (!c) throw new Error(m); };
const wrote = async () => Object.keys(await docs()).filter(k => !(k in SEED) && /^(ai\/|ai\.talk|taskwork|cmd)/.test(k));
const shot = async n => { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, n + ".png"), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64")); };
let bad = 0, count = 0;
async function test(no, name, fn) {
  if (ONLY.length && !ONLY.includes(String(no))) return;
  logs = []; count++;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); console.log(`✓ ${no}. ${name}`); }
  catch (e) { bad++; console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 4).join(" / ") : ""}`); }
}
const todayIs = async (n, why) => ok((await text("#today h2")) === n, why + " → " + await text("#today"));
await size(1280);

await test(1, "오늘 과 — 시작 전이면 1주차 · 날짜에 맞는 주 · 끝낸 과와 등록 전 과는 추천 안 함", async () => {
  await open("#run", main(5)); await todayIs("첫 주 과", "시작 전"); ok(/1주차에 할 과/.test(await text("#today")) && /완료 기준 0\/3/.test(await text("#today")), await text("#today"));
  ok(await ev(`document.querySelectorAll("#today .btn.primary").length`) === 1, "주 단추 하나");
  await open("#run", main(-8)); await todayIs("둘째 주 과", "2주차"); ok(/이번 주에 할 과/.test(await text("#today")), "이번 주");
  await open("#run", main(-60)); await todayIs("첫 주 과", "다 지난 뒤 — 남은 앞 과");
});
await test(2, "오늘 과 순서 — 내 차례 → 실행 중 → 이어서 → 이번 주", async () => {
  const doing = { A4: { status: "진행" } };
  await open("#run", main(0, doing)); await todayIs("셋째 주 과", "이어서");
  await open("#run", { ...main(0, doing), ...talk("A3", "꾸민 답\n```approve\n제목: 꾸민 일\n항목 · 지금 · 뒤 · 까닭\n```") }); await todayIs("둘째 주 과", "내 차례"); ok(/답하러 가기/.test(await text("#today")) && /내 차례/.test(await text('#path a[href="#book/A3"]')), "내 차례 글");
  const run = talk("A3", ""); run["ai.talk/A3"].turns[1] = { role: "assistant", content: "", wait: true, at: new Date().toISOString() };
  await open("#run", { ...main(0, doing), ...run }); await todayIs("둘째 주 과", "실행 중"); ok(/하는 중/.test(await text("#today")) && /실행 중/.test(await text('#path a[href="#book/A3"]')), "실행 중 글");
  ok(!(await wrote()).length, "보기만 했는데 씀 " + await wrote());
});
await test(3, "6주 길 — 여섯 주 · 갈래와 상태가 글로 · 등록 전 표시", async () => {
  await open("#run", main(0)); ok(await ev(`document.querySelectorAll("#path > li").length`) === 6, "주 수");
  const row = id => text(`#path a[href="#book/${id}"]`);
  ok(/주간[\s\S]*완료/.test(await row("A1")) && /스킬[\s\S]*등록 전/.test(await row("S1")) && /주간[\s\S]*할 일/.test(await row("A2")), await row("A1") + await row("S1"));
  ok(!await ev(`document.getElementById("weeks").open`), "주차별 목록은 접힘"); ok(!/\b[AS]\d\b|\.md|taskwork|CH01/.test(await ev(`document.querySelector(".wrap").innerText`)), "화면에 번호 · 파일 이름");
  await ev(`document.querySelectorAll("#weeks, #weeks details").forEach(d => d.open = true)`); ok(!/CH01/.test(await text("#weeks")) && /준비하기/.test(await text("#weeks")), "목록 기준");
});
await test(4, "등록 전 과 — 읽기는 되고 체크 · 부탁 말 · 대화는 잠김 · 까닭을 씀", async () => {
  await open("#book/S1", main(0)); ok(/등록 전이에요/.test(await text("#lesson")) && /꾸민 한눈에/.test(await text("#lockbook")), await text("#lesson"));
  ok(await ev(`[...document.querySelectorAll("#lockprog .crits button, #lockprog [data-aifill]")].every(b => b.disabled) && !document.querySelector("#wt-in") && !document.querySelector("#lesson [data-aistate]")`), "잠금");
  ok(/demo-skill/.test(await text("#lockprog")) && /꾸민 스킬 부탁 말/.test(await text("#lockprog")), "스킬 이름 · 예시");
  await ev(`document.querySelectorAll("#lockprog button").forEach(b => b.click())`); await sleep(300); ok(!(await wrote()).length, "씀 " + await wrote()); await shot("t-lock-1280");
});
await test(5, "체크 저장 — taskwork 한 문서 · 정해진 꼴 · 다 채우기 전 완료 안 됨 · 풀면 진행으로", async () => {
  await open("#book/A2", main(0)); await waitFor(`document.querySelector('[data-aicrit="A2|0"]:not([disabled])')`, "체크 칸 열림");
  await click('[data-aistate="A2|완료"]'); await sleep(200); ok(!(await wrote()).length && /3개 남았어요/.test(await text("#ai-toast")), "이른 완료 " + await text("#ai-toast"));
  await click('[data-aicrit="A2|0"]'); await waitFor(`window.__fakeDocs()["taskwork/ai-A2"]`, "저장");
  let d = (await docs())["taskwork/ai-A2"].data;
  ok(d.task === "꾸민 노트 A2" && d.from === "AI 실습" && d.synced === false && JSON.stringify(d.steps) === '{"0":true}' && Array.isArray(d.log) && d.updatedAt && d.writeId, JSON.stringify(d));
  ok(Object.keys(d).sort().join() === "from,log,status,steps,synced,task,updatedAt,writeId", "칸 " + Object.keys(d));
  await click('[data-aicrit="A2|1"]'); await click('[data-aicrit="A2|2"]'); await sleep(300); await click('[data-aistate="A2|완료"]'); await waitFor(`window.__fakeDocs()["taskwork/ai-A2"].data.status === "완료"`, "완료");
  await click('[data-aicrit="A2|2"]'); await waitFor(`window.__fakeDocs()["taskwork/ai-A2"].data.status === "진행"`, "풀면 진행"); ok((await wrote()).join() === "taskwork/ai-A2", "다른 문서 씀 " + await wrote());
  await ev(`location.hash = "#run"`); await sleep(200); await todayIs("첫 주 과", "이어서"); ok(/2\/3/.test(await text("#today")), await text("#today"));
});
await test(6, "다른 기기에서 먼저 바뀌면 덮지 않음 · 저장 실패는 남기고 다시 시도", async () => {
  await open("#book/A2", main(0)); await waitFor(`document.querySelector('[data-aicrit="A2|0"]:not([disabled])')`);
  await ev(`localStorage.setItem("__fail", '{"upsert":"taskwork/","insert":"taskwork/","update":"taskwork/"}')`); await click('[data-aicrit="A2|0"]'); await waitFor(`document.querySelector("[data-airetry]")`, "다시 저장 단추"); ok(await ev(`document.querySelector('[data-aicrit="A2|0"]').getAttribute("aria-pressed")`) === "true", "누른 값 유지");
  ok(/저장하지 못한 과 1개/.test(await text("#sync")) && /저장 안 됨/.test(await text('#toc a[href="#book/A2"]')) && !/볼트에 넣는 중/.test(await text("#wt-side")), "실패가 저장된 것처럼 보임 " + await text("#sync"));
  logs = []; await ev(`localStorage.removeItem("__fail")`); await click("[data-airetry]"); await waitFor(`!document.querySelector("[data-airetry]") && window.__fakeDocs()["taskwork/ai-A2"]`, "다시 저장");
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); d["taskwork/ai-A2"] = { data: { task: "꾸민 노트 A2", from: "AI 실습", steps: { 1: true }, status: "", log: [], synced: false, updatedAt: new Date(Date.now() + 5000).toISOString(), writeId: "other" }, updated_at: new Date(Date.now() + 5000).toISOString() }; localStorage.setItem("__fakedb", JSON.stringify(d)); })()`);
  await click('[data-aicrit="A2|2"]'); await sleep(600); const d = (await docs())["taskwork/ai-A2"].data; ok(d.writeId === "other" && !d.steps[2], "덮음 " + JSON.stringify(d));
});
await test(7, "부탁 말 — 입력칸에 채우기만 하고 보내지 않음 · 쓰던 글은 남김", async () => {
  await open("#book/S2", main(0)); await waitFor(`document.querySelector("#wt-side [data-aifill]")`, "부탁 말"); await ev(`(() => { const t = document.querySelector("#wt-in"); t.value = "쓰던 글"; t.dispatchEvent(new Event("input")); })()`);
  await click("#wt-side [data-aifill]"); await waitFor(`/꾸민 스킬 부탁 말/.test(document.querySelector("#wt-in").value)`, "채움"); ok(/^쓰던 글/.test(await ev(`document.querySelector("#wt-in").value`)), "쓰던 글");
  await ev(`document.querySelectorAll("#wt .wt-chips .chip").forEach(b => b.click())`); await sleep(500); ok(!(await wrote()).length, "보냄 " + await wrote());
  ok(await ev(`![...document.querySelectorAll("#wt [data-wt-send]")].length`), "저절로 보내는 단추");
});
await test(8, "주소 셋 — 오늘 · 작업실(교과서 탭) · 크게 읽기 · 없는 과", async () => {
  await open("#book/A2", main(0)); ok(await ev(`document.body.classList.contains("work") && document.querySelector("#wt").dataset.tab !== "book"`), "작업실"); ok(await ev(`document.querySelector("#wt-in").getBoundingClientRect().bottom <= innerHeight`), "입력칸이 첫 화면 밖");
  for (const w of [390, 320]) { await size(w); await open("#book/A2", main(0)); ok(await ev(`!document.getElementById("toc-box").open && document.querySelector("#wt-in").getBoundingClientRect().bottom <= innerHeight`), w + " 폰 입력칸이 첫 화면 밖"); }
  await size(1280); await open("#book/A2", main(0));
  await ev(`location.hash = "#book/A3/read"`); await waitFor(`document.querySelector("#wt").dataset.tab === "book" && /꾸민 요약 A3/.test(document.querySelector("#wt .wt-book").innerText)`, "교과서 탭");
  await ev(`location.hash = "#book/A3/text"`); await waitFor(`document.querySelector("#bigbook") && /꾸민 해설/.test(document.querySelector("#bigbook").innerText) && !document.querySelector("#wt-in")`, "크게 읽기"); ok(!await ev(`document.body.classList.contains("work")`), "작업 모드 풀림");
  await ev(`location.hash = "#run"`); await waitFor(`!document.getElementById("view-run").hidden && document.getElementById("view-book").hidden`, "오늘");
  await ev(`location.hash = "#book/ZZ"`); await waitFor(`/찾지 못했어요/.test(document.querySelector("#lesson").innerText)`, "없는 과"); ok(!(await wrote()).length, "읽기만 했는데 씀");
});
await test(9, "목차를 접으면 그 폭을 작업실이 씀", async () => {
  await open("#book/A2", main(0)); const w = () => ev(`document.querySelector("#wt").getBoundingClientRect().width`), a = await w(); await click("#toc-box summary"); await sleep(200); const b = await w(); ok(b - a > 150, a + " → " + b);
});
await test(10, "1280 · 390 · 320 — 가로 넘침 없음 · 누를 곳 44(컴퓨터의 공통 머리 단추 제외) · 어두운 화면", async () => {
  for (const dark of [false, true]) {
    await P.send("Emulation.setEmulatedMedia", { features: dark ? [{ name: "prefers-color-scheme", value: "dark" }] : [] });
    for (const w of dark ? [390] : [1280, 390, 320]) { await size(w); await open("#run", main(0)); for (const h of ["#run", "#book/A2", "#book/A2/read", "#book/S1", "#book/A2/text", "#book/S2"]) {
      await ev(`location.hash = "${h}"`); await sleep(250); if (h === "#run") await ev(`document.querySelectorAll("#weeks, #weeks details").forEach(d => d.open = true)`);
      const o = await ev(`document.documentElement.scrollWidth - innerWidth`); ok(o <= 0, w + h + " 넘침 " + o);
      const s = await ev(`[...document.querySelectorAll(".wrap button, .wrap a, .wrap summary, #tabbar a")].filter(e => e.offsetParent && !e.closest(".er, blockquote" + (${w} > 700 ? ", .top-end, .anav, [class^=anav]" : ""))).map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.width > 2 && r.height < 43.5).map(([e, r]) => (e.id || e.className || e.tagName) + "「" + e.textContent.trim().slice(0, 12) + "」" + Math.round(r.height))`); ok(!s.length, w + h + " 작은 단추 " + s.join(", "));
      if (h === "#book/A2") ok(!(await ev(`!!document.querySelector("#wt-msgs .hello") && !!document.querySelector("#wt-down").offsetParent`)), w + " 첫 안내 위에 「맨 아래로」가 겹침");
      await shot("t-" + w + (dark ? "-dark" : "") + h.replace(/[#/]/g, "-"));
    } }
  }
  await P.send("Emulation.setEmulatedMedia", { features: [] }); await size(1280);
});
await test(11, "읽을 글이 적은 과 — 챕터 · 한눈에가 없어도 참고서 만들기가 보임", async () => {
  await open("#book/A2/text", main(0, { A2: { chapter: null, note: { why: "", material: [], ask: [], record: "", kept: [] } } }));
  ok(await ev(`!!document.querySelector("#bigbook [data-tbgen], #bigbook [data-tbgo]")`) && !/읽을 글이 없어요/.test(await text("#bigbook")), await text("#bigbook"));
});
await test(12, "고치기 칸에 쓰는 동안은 다시 그리지 않음 · 끝나면 그림", async () => {
  await open("#book/A2/text", main(0));
  const again = () => ev(`document.getElementById("bigbook")._h = "", dispatchEvent(new Event("hashchange")), !!document.getElementById("t-edit")`);
  await ev(`(() => { const d = document.createElement("div"); d.dataset.tbchat = "x"; d.innerHTML = '<textarea id="t-edit"></textarea>'; document.getElementById("bigbook").append(d); document.getElementById("t-edit").focus(); })()`);
  ok(await again(), "쓰는 칸이 바뀜"); await ev(`document.activeElement.blur()`); ok(!await again(), "끝났는데 안 그림");
});
await test(13, "맥이 방금 넣은 체크 — 새 노트 값이 오기 전에 다음을 눌러도 앞 체크가 남음", async () => {
  await open("#book/A2", main(0)); await waitFor(`document.querySelector('[data-aicrit="A2|0"]:not([disabled])')`); await click('[data-aicrit="A2|0"]'); await waitFor(`window.__fakeDocs()["taskwork/ai-A2"]`, "저장"); await sleep(300);
  await ev(`window.claude.use("db").then(db => db.doc("taskwork/ai-A2").get().then(s => { const d = s.data(); return db.doc("taskwork/ai-A2").set({ ...d, synced: true, syncedAt: new Date().toISOString(), updatedAt: new Date(Date.parse(d.updatedAt) + 1).toISOString() }); }))`); await sleep(600);
  await click('[data-aicrit="A2|1"]'); await waitFor(`window.__fakeDocs()["taskwork/ai-A2"].data.synced === false`, "둘째 저장"); const d = (await docs())["taskwork/ai-A2"].data;
  ok(d.steps[0] === true && d.steps[1] === true && await ev(`document.querySelector('[data-aicrit="A2|0"]').getAttribute("aria-pressed")`) === "true", JSON.stringify(d.steps));
});
await test(14, "넘긴 기준은 한 것으로 세지 않음 · 참고서 만들기는 본문 아래 접힘", async () => {
  const c = crit(1); c[0].skip = true;
  await open("#book/S2", main(0, { S2: { crit: c } })); await waitFor(`document.querySelector('[data-aicrit="S2|1"]:not([disabled])')`);
  ok(/완료 기준 0\/2/.test(await text("#wt-side")) && /넘김/.test(await text("#wt-side .skip")) && !await ev(`!!document.querySelector('[data-aicrit="S2|0"]')`), await text("#wt-side"));
  await ev(`location.hash = "#book/S2/text"`); await waitFor(`document.querySelector("#bigbook .ref")`, "접힌 참고서 만들기");
  ok(await ev(`(() => { const r = document.querySelector("#bigbook .ref"); return !r.open && !!r.querySelector("[data-tbgen]") && r === r.parentNode.lastElementChild && !/교안/.test(document.querySelector("#bigbook").textContent); })()`), "자리 · 글");
});

console.log(bad ? `실패 ${bad}/${count}` : `모두 통과 ${count}/${count}`);
chrome.close(); server.close(); process.exit(bad ? 1 : 0);
