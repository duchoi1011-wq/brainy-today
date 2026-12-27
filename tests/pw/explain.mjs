#!/usr/bin/env node
/* 프로젝트 작업실 — 💡 쉽게 보기(pw-explain.js) 시험 (2026-12-27 동욱 「어떤 맥락인지 이해가 안가 쉽게 설명하기와 그림그리기등 실습앱에 있듯이 … 추가하는기능 넣어」)
   조립한 pw/ 를 머리 없는 Chrome 으로 연다. 서버(Supabase) · 맥 AI 는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.
   돌리기: python3 build.py && node tests/pw/explain.mjs   (한 가지만: node tests/pw/explain.mjs 2)
   1 390×844 — 방 머리 「💡 쉽게 보기」가 첫 화면 안 · 누르는 자리 44px · 대화 칸 높이 그대로 · 열면 아래 창 · 세 단추 · 「이 방 한눈에」 흐름 그림(사실만) · 넘침 없음 · 맥 요청 저절로 안 나감
   2 「🖼 그림으로 보기」 — 도구 0개 · 설명만 규칙 · 이 방 자료(목적 · 앞 대화 · 직전 답 · 지금 위치 · 다음 한 걸음) · 답의 흐름 그림이 실제로 그려짐 · 승인 카드 안 그림 ·
     대화(pw.talk/k1) · 체크(taskwork) 그대로 · 문답은 pw.talk/_ex-k1 · Esc 로 닫으면 단추로 초점 · 쓰던 초안 그대로
   3 자료가 빈 태스크 — 「노트에 없음」 · 보낼 자료에 「없음」(지어내지 않게) · 직접 묻기(엔터) · 맥이 꺼졌을 때 오류와 다시 묻기
   4 1280 — 오른쪽 창 · 넘침 없음 · 다른 기기 문답이 보임 · _ex 문서가 대화 목록(오늘 「맡긴 것」)에 섞이지 않음 · 다른 태스크로 가면 닫힘 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const ymd = ms => { const d = new Date(Date.now() + ms), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const DAY = 864e5;

/* ---------- 꾸민 자료 ---------- */
const N1 = "가상 태스크 하나", N2 = "가상 태스크 둘";
const PROJ = [{ name: "가상 프로젝트 가", tier: "핵심", about: "꾸민 소개 가" }, { name: "가상 프로젝트 나", tier: "보조", about: "꾸민 소개 나" }];
const task1 = (o = {}) => Object.assign({ key: "k1", name: N1, project: "가상 프로젝트 가", status: "진행", due: ymd(2 * DAY), estimate: "1시간",
  crit: [{ box: 1, t: "꾸민 첫 기준", done: true }, { box: 2, t: "꾸민 둘째 기준", done: false }], log: ["12/19 · 꾸민 로그 한 줄"], why: "꾸민 이유", next: "꾸민 다음" }, o);
const task2 = { key: "k2", name: N2, project: "가상 프로젝트 가", status: "할일", crit: [{ box: 1, t: "꾸민 하나", done: false }], log: [], why: "" };
const main = (t1 = task1()) => ({ updatedAt: iso(), projects: PROJ, tasks: [t1, task2], today: { date: ymd(0), plan: [] } });
const PAST_Q = "꾸민 질문 — 채널 기준을 정리해 줘";
const PAST_A = "정리했어요. " + "검토 내용 ".repeat(350) + "마지막 문장입니다.\n```report\n" + JSON.stringify({ say: "꾸민 기준 3개를 정리했어요", done: [{ part: "정리", what: "꾸민 기준", files: ["1 꾸민 초안.md"] }], review: [], next: "꾸민 다음 걸음", decide: [{ q: "꾸민 결정 하나", pick: ["가", "나"] }] }) + "\n```";
const PAST = { at: iso(-1 * 3600e3), title: PAST_Q.slice(0, 40), turns: [{ role: "user", content: PAST_Q, at: iso(-4 * DAY) }, { role: "assistant", wait: true, content: PAST_A, at: iso(-4 * DAY + 60e3), done: iso(-4 * DAY + 90e3), secs: 30 }] };
const MEDIA = { works: { [N1]: [
  { p: `4_Outputs/프로젝트 작업실/결과/${N1}/1 꾸민 초안.md`, n: "1 꾸민 초안", k: "md", at: iso(-4 * DAY + 80e3), t: "꾸민 글 몇 줄" },
  { p: `4_Outputs/프로젝트 작업실/결과/${N1}/진행.md`, n: "진행", k: "md", at: iso(-4 * DAY + 85e3), x: "- 12/19 18:30 · 꾸민 단계 · 1 꾸민 초안.md · 꾸민 다음 단계" }] } };
const SEED = (talk1 = { at: iso(-3600e3), title: "", turns: [], past: [PAST] }) => ({ "pw.data/main": main(), "pw.data/media": MEDIA, "pw.talk/k1": talk1 });

/* ---------- 서버 · Chrome ---------- */
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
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
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});   // 머리 없는 Chrome 도 :focus 가 실제 화면처럼
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w, h = w < 700 ? 844 : 900) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
const hashOf = n => "#t/" + encodeURIComponent(n);
async function open(w, seed = SEED(), name = N1) {
  await size(w);
  await P.send("Page.navigate", { url: BASE + "/brainy-today/pw/version.txt" }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))}); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + "/brainy-today/pw/index.html?solo=1" + hashOf(name) });
  await waitFor(`document.readyState === "complete" && document.querySelector("#wt #wt-msgs") && document.querySelector("#wt .wt-head .wt-t")`, 12000, "작업실 열림");
  await waitFor(`!/불러오는 중/.test(document.getElementById("wt-msgs").textContent)`, 8000, "대화 불러옴");
  await sleep(700);
}
const db = path => ev(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")[${JSON.stringify(path)}] || {}).data || null`);
const remoteSet = (path, data) => ev(`window.__fakeRemoteSet(${JSON.stringify(path)}, ${JSON.stringify(data)}), 1`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const noErrors = what => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, what + " 콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
/* 글 쓰기 — 실제 손가락처럼 초점 → 값 → input 사건 */
const type = (text) => ev(`(() => { const ta = document.getElementById("wt-in"); ta.focus(); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event("input", { bubbles: true })); return document.activeElement === ta; })()`);

const aiKeys = () => ev(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(k => k.indexOf("ai/") === 0)`);
const aiReq = k => ev(`JSON.parse(localStorage.getItem("__fakedb") || "{}")[${JSON.stringify(k)}].data`);
const TALK = { at: iso(-3600e3), title: "", past: [], turns: [
  { role: "user", content: "꾸민 물음 — 채널 기준을 어디까지 정했어?", at: iso(-30 * 60e3) },
  { role: "assistant", content: "꾸민 답 — 기준 두 개 중 하나를 정했어요.\n```report\n" + JSON.stringify({ say: "꾸민 요점: 기준 하나를 정했어요", done: [], review: [], next: "꾸민 다음", decide: [] }) + "\n```", at: iso(-29 * 60e3) }] };
const REPLY = "지금은 둘째 기준을 채우는 단계예요.\n\n```흐름\n🎯 목적 :: 꾸민 소개 가\n✅ 첫 기준 끝\n! 📍 지금 :: 꾸민 둘째 기준\n!! 👣 다음 :: 꾸민 다음\n캡션: 꾸민 캡션\n```\n\n### 그림 풀이\n노란 상자가 지금 위치예요.\n```approve\n제목: 하면 안 되는 승인\n| 바꿀 것 | 지금 | 바꾼 뒤 |\n```";

await test(1, "390×844 — 머리 단추 첫 화면 · 44px · 대화 칸 그대로 · 아래 창 · 세 단추 · 이 방 한눈에 그림 · 넘침 없음 · 저절로 안 보냄", async () => {
  await open(390, SEED(TALK));
  const b = await ev(`(() => { const e = document.querySelector("#wt .wt-head [data-pwx-open]"); if (!e) return null; const r = e.getBoundingClientRect(), a = getComputedStyle(e, "::after"); return { top: r.top, bottom: r.bottom, right: r.right, h: r.height, hit: r.height + 2 * Math.abs(parseFloat(a.top) || 0), msgs: document.getElementById("wt-msgs").clientHeight, t: e.textContent }; })()`);
  ok(b, "방 머리에 「💡 쉽게 보기」 단추가 없음");
  ok(b.top >= 0 && b.bottom <= 844 && b.right <= 390, "단추가 첫 화면 밖 " + JSON.stringify(b));
  ok(b.hit >= 44, "누르는 자리가 44px 미만 " + JSON.stringify(b));
  ok(b.msgs >= 380, "대화 칸이 줄어듦 " + b.msgs);
  await ev(`document.querySelector("#wt .wt-head [data-pwx-open]").click(), 1`);
  await waitFor(`document.querySelector("#pwx") && !document.querySelector("#pwx").hidden`, 3000, "쉽게 보기 창");
  const m = await ev(`(() => { const box = document.querySelector("#pwx .pwx-in"), r = box.getBoundingClientRect(); const B = [...box.querySelectorAll("[data-pwx-mode]")].map(x => { const q = x.getBoundingClientRect(); return { t: x.textContent, b: q.bottom, h: q.height, r: q.right }; });
    return { top: r.top, bottom: r.bottom, w: r.width, B, sw: document.documentElement.scrollWidth, bw: box.scrollWidth, cw: box.clientWidth, role: box.getAttribute("role"), modal: box.getAttribute("aria-modal"), focus: document.activeElement && document.activeElement.getAttribute("data-pwx-mode"),
      map: (box.querySelector(".pwx-map") || {}).textContent || "", flow: !!box.querySelector(".pwx-map figure.er-flow"), hot: (box.querySelector(".pwx-map .er-box.hot") || {}).textContent || "", end: (box.querySelector(".pwx-map .er-box.end") || {}).textContent || "" }; })()`);
  ok(m.role === "dialog" && m.modal === "true", "창이 dialog 가 아님");
  ok(m.bottom <= 845 && m.top > 0 && m.w >= 389, "폰에서 아래에서 올라오는 창이 아님 " + JSON.stringify({ top: m.top, bottom: m.bottom, w: m.w }));
  ok(m.B.map(x => x.t).join("|") === "🎯 왜 이 일?|💡 쉽게 설명|🖼 그림으로 보기", "세 단추가 아님 " + JSON.stringify(m.B));
  ok(m.B.every(x => x.h >= 44 && x.b <= 844 && x.r <= 390), "단추가 44px 미만이거나 화면 밖 " + JSON.stringify(m.B));
  ok(m.focus === "easy", "열면 초점이 「쉽게 설명」에 있어야 " + m.focus);
  ok(m.flow, "「이 방 한눈에」에 흐름 그림(figure.er-flow)이 그려지지 않음");
  for (const want of ["가상 프로젝트 가", "꾸민 이유", "꾸민 물음", "꾸민 요점", "1/2", "꾸민 첫 기준", "노트 · 완료 기준 · 대화에 있는 것만"]) ok(m.map.includes(want), `한눈에 그림에 「${want}」 없음: ${m.map.slice(0, 400)}`);
  ok(/지금/.test(m.hot) && m.hot.includes("꾸민 둘째 기준"), "지금 위치(강조 상자)가 다음 남은 기준이 아님: " + m.hot);
  ok(/다음 한 걸음/.test(m.end) && m.end.includes("꾸민 다음"), "결론 상자가 노트의 다음 한 걸음이 아님: " + m.end);
  ok(m.sw <= 391 && m.bw <= m.cw + 1, "가로 넘침 " + JSON.stringify({ sw: m.sw, bw: m.bw, cw: m.cw }));
  ok(!(await aiKeys()).length, "창을 열기만 했는데 맥 요청(ai/)이 나감");
  noErrors("390 열기");
});

await test(2, "그림으로 보기 — 도구 0 · 설명만 · 이 방 자료 · 흐름 그림 그려짐 · 승인 카드 없음 · 대화 · 체크 그대로 · 저장 · Esc · 초안", async () => {
  await open(390, SEED(TALK));
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.value = "쓰던 초안 그대로"; ta.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await ev(`window.__AI_REPLY = () => ${JSON.stringify(REPLY)}; localStorage.setItem("__ai_delay", "400"); 1`);
  const before = JSON.stringify(await db("pw.talk/k1")), tw0 = JSON.stringify(await db("taskwork/pw-k1"));
  await ev(`document.querySelector("#wt .wt-head [data-pwx-open]").click(), 1`);
  await waitFor(`!document.querySelector("#pwx").hidden`, 3000, "창");
  await ev(`document.querySelector('#pwx [data-pwx-mode="draw"]').click(), 1`);
  await waitFor(`document.querySelector("#pwx .pwx-wait")`, 3000, "쓰는 중 표시");
  ok(await ev(`[...document.querySelectorAll("#pwx [data-pwx-mode]")].every(b => b.disabled)`), "묻는 중에 단추가 다시 눌림");
  await waitFor(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(k => k.indexOf("ai/") === 0)`, 6000, "맥 요청");
  const K = await aiKeys(); ok(K.length === 1, "맥 요청이 " + K.length + "개");
  const req = await aiReq(K[0]), all = JSON.stringify(req.input);
  ok(Array.isArray(req.tools) && req.tools.length === 0, "도구가 붙어 감 " + JSON.stringify(req.tools));
  ok(req.explainOnly === true && req.appKey === "pw", "설명만 표시(explainOnly) · 앱 키가 안 감 — 맥이 도구를 켬 " + JSON.stringify({ explainOnly: req.explainOnly, appKey: req.appKey }));
  ok(/설명만 한다/.test(all) && /도구를 쓰지 말고/.test(all) && /진행 · 실행하지 않으며/.test(all) && /approve/.test(all), "설명만 규칙이 없음");
  for (const want of ["가상 태스크 하나", "꾸민 소개 가", "꾸민 이유", "1/2 끝남", "꾸민 첫 기준", "꾸민 둘째 기준", "꾸민 로그 한 줄", "꾸민 단계", "꾸민 다음", "꾸민 물음", "꾸민 요점", "```흐름", "그림 풀이"]) ok(all.includes(want), `보낼 자료에 「${want}」 없음`);
  ok(!all.includes("\\\"decide\\\""), "직전 답의 보고 블록 원문이 그대로 감");
  await waitFor(`document.querySelector("#pwx .pwx-a")`, 8000, "답");
  const a = await ev(`(() => { const x = document.querySelector("#pwx .pwx-a"); return { t: x.textContent, flow: !!x.querySelector("figure.er-flow"), hot: (x.querySelector(".er-box.hot") || {}).textContent || "", h4: (x.querySelector("h4") || {}).textContent || "", ap: !!document.querySelector("#pwx .ad-ok, #pwx [data-wt-ap], #pwx .ap-card, #pwx table") }; })()`);
  ok(a.flow && a.hot.includes("꾸민 둘째 기준"), "답의 흐름 그림이 그려지지 않음 " + JSON.stringify(a));
  ok(/그림 풀이/.test(a.h4) && a.t.includes("노란 상자가 지금 위치예요"), "그림 풀이가 없음");
  ok(!a.ap && !a.t.includes("하면 안 되는 승인"), "승인 블록이 그려짐 — 설명만이어야");
  await sleep(500);
  ok(JSON.stringify(await db("pw.talk/k1")) === before, "같이 하기 대화(pw.talk/k1)가 바뀜");
  ok(JSON.stringify(await db("taskwork/pw-k1")) === tw0, "체크 · 상태(taskwork)가 바뀜");
  const ex = await db("pw.talk/_ex-k1");
  ok(ex && ex.items && ex.items.length === 1 && ex.items[0].mode === "draw" && /흐름/.test(ex.items[0].a) && !/approve/.test(ex.items[0].a) && !ex.items[0].wait, "문답이 pw.talk/_ex-k1 에 저장되지 않음 " + JSON.stringify(ex).slice(0, 300));
  await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })), 1`); await sleep(100);
  ok(await ev(`document.querySelector("#pwx").hidden`), "Esc 로 닫히지 않음");
  ok(await ev(`document.activeElement && document.activeElement.hasAttribute("data-pwx-open")`), "닫은 뒤 초점이 「💡 쉽게 보기」로 돌아가지 않음");
  ok((await ev(`document.getElementById("wt-in").value`)) === "쓰던 초안 그대로", "쓰던 초안이 바뀜");
  ok((await aiKeys()).length === 1, "맥 요청이 더 나감");
  noErrors("그림으로 보기");
});

await test(3, "빈 자료 태스크 — 노트에 없음 · 「없음」으로 보냄 · 직접 묻기 엔터 · 맥 꺼짐 오류와 다시 묻기", async () => {
  await open(390, SEED({ at: iso(), turns: [], past: [] }), N2);
  await ev(`document.querySelector("#wt .wt-head [data-pwx-open]").click(), 1`);
  await waitFor(`!document.querySelector("#pwx").hidden`, 3000, "창");
  const map = await ev(`document.querySelector("#pwx .pwx-map").textContent`);
  ok(/다음 한 걸음/.test(map) && map.includes("「꾸민 하나」 채우기"), "다음 한 걸음이 남은 기준에서 오지 않음: " + map);
  ok(!/앞 대화/.test(map), "대화가 없는데 앞 대화 상자가 있음: " + map);
  await ev(`localStorage.setItem("__ai_delay", "300"); window.__AI_REPLY = () => "꾸민 쉬운 답"; 1`);
  await ev(`(() => { const i = document.querySelector("#pwx [data-pwx-say]"); i.focus(); i.value = "직접 묻는 말"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); return 1; })()`);
  await waitFor(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(k => k.indexOf("ai/") === 0)`, 6000, "맥 요청");
  const all = JSON.stringify((await aiReq((await aiKeys())[0])).input);
  for (const want of ["왜 이 태스크인가(노트): 없음", "다음 한 걸음(노트): 없음", "최근 로그: 없음", "마지막 내 말: 없음", "직접 묻는 말"]) ok(all.includes(want), `보낼 자료에 「${want}」 없음: ` + all.slice(0, 600));
  await waitFor(`document.querySelector("#pwx .pwx-a") && document.querySelector("#pwx .pwx-a").textContent.includes("꾸민 쉬운 답")`, 8000, "답");
  ok((await ev(`document.querySelector("#pwx [data-pwx-say]").value`)) === "", "물은 뒤 입력칸이 비워지지 않음");
  /* 맥 꺼짐 — 오류 + 다시 묻기 */
  await ev(`window.__AI_REPLY = null; localStorage.setItem("__ai_delay", "999999"); 1`);
  await ev(`document.querySelector('#pwx [data-pwx-mode="why"]').click(), 1`);
  await waitFor(`/맥이 꺼져 있거나|답을 받지 못했어요/.test(document.querySelector("#pwx .pwx-list").textContent)`, 70000, "맥 꺼짐 오류");
  ok(await ev(`!!document.querySelector("#pwx [data-pwx-again]")`), "다시 묻기 단추가 없음");
  noErrors("빈 자료");
});

await test(4, "1280 — 오른쪽 창 · 넘침 없음 · 다른 기기 문답 · 대화 목록에 안 섞임 · 다른 태스크로 가면 닫힘", async () => {
  const seed = SEED(TALK); seed["pw.talk/_ex-k1"] = { at: iso(), items: [{ q: "다른 기기에서 물은 것", mode: "easy", at: iso(-60e3), a: "다른 기기 답 ```흐름\nA\n!! B\n```" }] };
  await open(1280, seed);
  await ev(`document.querySelector("#wt .wt-head [data-pwx-open]").click(), 1`);
  await waitFor(`!document.querySelector("#pwx").hidden && document.querySelector("#pwx .pwx-list").textContent.includes("다른 기기에서 물은 것")`, 4000, "다른 기기 문답");
  const m = await ev(`(() => { const r = document.querySelector("#pwx .pwx-in").getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width, sw: document.documentElement.scrollWidth }; })()`);
  ok(m.r >= 1279 && m.w <= 481 && m.l > 700, "넓은 화면에서 오른쪽 창이 아님 " + JSON.stringify(m));
  ok(m.sw <= 1281, "가로 넘침");
  await remoteSet("pw.talk/_ex-k1", { at: iso(), items: [{ q: "다른 기기에서 물은 것", mode: "easy", at: iso(-60e3), a: "답" }, { q: "새로 온 물음", mode: "why", at: iso(), a: "새로 온 답" }] });
  await waitFor(`document.querySelector("#pwx .pwx-list").textContent.includes("새로 온 물음")`, 4000, "실시간으로 온 문답");
  await ev(`location.hash = "#t/" + encodeURIComponent(${JSON.stringify(N2)}), 1`); await sleep(400);
  ok(await ev(`document.querySelector("#pwx").hidden`), "다른 태스크로 갔는데 창이 열려 있음");
  await ev(`location.hash = "#today", 1`); await sleep(600);
  const asks = await ev(`(document.getElementById("pw-asks") || {}).textContent || ""`);
  ok(!/_ex-|다른 기기에서 물은 것|새로 온 물음/.test(asks), "쉽게 보기 문답이 「맡긴 것」에 섞임: " + asks.slice(0, 300));
  noErrors("1280");
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
