#!/usr/bin/env node
/* ✋ 내 검수 · 🧭 다음 대화(업무 대화) — 광고 실습 화면 시험 (2026-12-29). 꾸민 자료만 · 서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 없음.
   돌리기: python3 build.py && node tests/ad/review.mjs [번호,…]   · 캡처: SHOTS=<폴더> node tests/ad/review.mjs
   1 첫 화면 — 내 검수 맨 위 · 한 대화 한 건 · 승인 › 질문 › 결과 · 보류 · 멈춤 · 이미 답한 질문 · 일반 완료는 안 올림 · 대표 행동 하나 · 보기만으로 쓰기 없음
   2 #review 고정 주소 · 승인 검수 → 그 과 대화의 승인 카드 자리 · 보내기 · 체크 · 봤어요 없음 · 다음 · 목록 · 뒤로
   3 미확인 결과 — 띠에 파일 · 볼 것 · 「봤어요」는 누를 때만 · 누르면 목록에서 빠짐
   4 없는 과 · 없는 방 · 0건 조용히
   5 🧭 다음 대화 — 접힘 한 줄 · 추천 방 · 담당 보조 · 후보 스킬 단정 안 함 · 애매하면 후보만 · 기존 스킬 보완은 입력칸에만
   6 새 업무 대화 — 열기만으로 문서 없음 · 쓰던 글 뒤 한 줄 · 과/방 초안 따로 보존 · 대화 전환 · 다시 열기 · 첫 직접 전송 때만 문서 · 규칙에 목표
   7 업무 대화의 판단 → 내 검수 · 방의 승인 블록은 단추 없이 원래 과로 · 세부 → 상위 재검증(보내지 않음)
   8 폰 320×640 · 390×844 · 1280 — 첫 행동 · 고른 검수 자리 보임 · 가로 넘침 없음 · 누를 곳 44
   10 🎯 업무스킬 — 이번 결과 검수 · 기존 스킬 보완은 원래 과에서 바로 · 같은 과 업무방이 있으면 바로가기가 맨 앞 · 다른 업무방은 접힌 칸(별도 산출물 · 독립 검수 기준)
      · 업무방 안 보완 제안은 그 방 초안 뒤에만(같은 일 키) · 열기 · 붙이기만으로 문서 없음 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = (process.argv[2] || "").split(",").filter(Boolean), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

/* ---------- 꾸민 자료 — 실명 · 브랜드 · 원문 없음 ---------- */
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const rpt = o => "```report\n" + JSON.stringify(Object.assign({ say: "", done: [], review: [], next: "", decide: [] }, o)) + "\n```";
const u = (c, ms) => ({ role: "user", content: c, at: iso(ms), rid: "r" + ms });
const a = (c, ms) => ({ role: "assistant", content: c, at: iso(ms) });
const LONG = Array.from({ length: 14 }, (_, i) => `꾸민 설명 ${i + 1}번 줄 — 대화 칸이 스크롤되게 길게 쓴 글이에요.`).join("\n");
const task = (id, title, o) => Object.assign({ id, title: "T-" + title, week: 1, track: "base", products: ["p1"], status: "진행", exists: true, estimate: "1시간",
  crit: [{ box: 0, t: "꾸민 기준 하나 확인", done: false }], book: { glance: "꾸민 한눈에", memo: [], more: "", quiz: [] } }, o);
const PLAN = { title: "광고 실습", subtitle: "시험", channels: { n: { short: "매체가", name: "매체가 검색" } }, order: { channels: ["n"], products: ["p1", "p2"] },
  products: { p1: { name: "상품 A", full: "상품 A", goal: "월 문의 10건", metric: "문의당 비용" }, p2: { name: "상품 B", full: "상품 B", goal: "월 주문 5건", metric: "주문당 비용" } },
  weeks: [{ week: 1, label: "첫 주" }], tracks: [{ id: "base", name: "공통 기반" }, { id: "n", name: "매체가" }], principles: [], budgetShare: { note: "", p1: {}, p2: {} },
  glossary: [], metrics: {}, metricSlots: [], learningLinks: [], boards: [], tools: [] };
const TASKS = [
  task("C1", "전환 태그 설치와 측정 확인"), task("C2", "문의 기록표 칸 정하기"), task("C3", "캠페인 구조 만들기", { track: "n", products: ["p1", "p2"] }),
  task("C4", "주간 성과 점검", { status: "보류", recurring: true }), task("C5", "기초 개념 읽기"), task("C6", "준비 체크 끝내기", { status: "완료" }), task("C7", "아무 단서 없는 과")
];
const TALK = {
  C1: [u("C1 진행해 줘", -3600e3), a(LONG + "\n이렇게 바꿀게요.\n" + rpt({ say: "태그 설치 준비", decide: [] }) + "\n```approve\n제목: 전환 태그 켜기\n태그 · 꺼짐 · 켜짐 · 측정 시작\n```", -3500e3)],
  C2: [u("C2 해 줘", -7200e3), a(LONG + "\n" + rpt({ say: "칸 초안", decide: [{ q: "문의 기록 칸을 몇 개로 할까요", pick: ["5칸", "8칸"] }] }), -7100e3)],
  C3: [u("C3 해 줘", -9000e3), a("## 반복할 업무 방식\n1. 새 캠페인 전에 매번 꾸민 점검표 확인\n" + rpt({ say: "구조 표", review: [{ file: "1 캠페인 구조 표.md", look: "광고 그룹 나눈 기준이 맞는지" }] }), -8900e3)],
  C4: [u("C4 해 줘", -600e3), a(rpt({ say: "보류 과", decide: [{ q: "보류 과 질문", pick: ["예"] }] }), -590e3)],
  C5: [u("C5 해 줘", -300e3), Object.assign(a("⚠ 멈췄어요", -290e3), { err: true })],
  C6: [u("C6 해 줘", -50000e3), a(rpt({ say: "끝", decide: [{ q: "끝난 질문", pick: ["예"] }] }), -49000e3), u("예", -48000e3), a(rpt({ say: "알겠어요" }), -47000e3)]
};
const SEED = {
  "ad.data/main": { plan: PLAN, tasks: TASKS, updatedAt: iso() },
  "ad.data/media": { works: { C3: [{ p: "4_Outputs/광고 실습 앱/결과/C3 캠페인 구조 만들기/1 캠페인 구조 표.md", k: "md", at: iso(-8950e3), txt: "꾸민 표" }] } },
  "ad.talk/wk-C2-lead": { at: iso(-1000e3), title: "업무", turns: [u("[업무 대화 · 단계 세부 · 문의 기록 · 담당 영업팀] 출처: C2 과 · 개선할 업무 방식: 「문의 접수 누락 대조」 · 반복 개선 · 다음 검수 기준: 「빠진 문의 0건」 · 범위: 사업 「상품 A」 한정 · 매체: 공통 — 이 방에서 이어서 정리해 줘.", -1100e3),
    a(rpt({ say: "대조표 초안", decide: [{ q: "누락 기준을 하루로 할까요", pick: ["하루", "이틀"] }] }), -1000e3)], past: [] },
  "vo.in/keep-me": { note: "사용자 자료 — 그대로여야 함" }
};
Object.keys(TALK).forEach(id => { SEED["ad.talk/" + id] = { at: TALK[id][TALK[id].length - 1].at, title: "대화", turns: TALK[id], past: [] }; });

const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)};
  try { const pt = JSON.parse(sessionStorage.getItem("__seedPatch") || "null"); if (pt) Object.keys(pt).forEach(k => { if (pt[k] === null) delete window.__SEED[k]; else window.__SEED[k] = pt[k]; }); } catch (e) {}` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); } throw new Error("기다려도 안 됨: " + what); }
async function size(w, h) { h = h || (w < 700 ? 844 : 900); await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700 }); }
let PATCH = null;
async function open(hash, ready) {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(120);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), ${PATCH ? `sessionStorage.setItem("__seedPatch", ${JSON.stringify(JSON.stringify(PATCH))}),` : ""} true`);
  await P.send("Page.navigate", { url: BASE + "/ad/index.html" + hash }); await sleep(200);
  await waitFor(ready || `document.getElementById("ad-review") && !/불러오는 중/.test(document.getElementById("ad-review").textContent)`, 12000, "광고 실습 첫 화면 내 검수");
  await sleep(200);
}
const go = async h => { await ev(`location.hash = ${JSON.stringify(h)}`); await sleep(350); };
const text = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const docs = () => ev(`Object.keys(window.__fakeDocs())`);
const docOf = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const ok = (c, m) => { if (!c) throw new Error(m); };
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
async function test(no, name, fn) {
  if (ONLY.length && !ONLY.includes(String(no))) return;
  logs = []; const t0 = Date.now();
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const items = () => ev(`[...document.querySelectorAll("#ad-review .rvi")].map(li => ({ key: li.dataset.rvkey, kind: li.querySelector(".rvk").textContent, why: li.querySelector(".rvw").textContent, btns: li.querySelectorAll("a,button").length, href: li.querySelector("a").getAttribute("href") }))`);
const bad = made => made.filter(k => /^(ai\/|taskwork|ad\.data|vault|cmd|ops|pw\.|vo\.in)/.test(k) || k === "ad.talk/_seen");
const inMsgs = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}), m = document.getElementById("wt-msgs"); if (!e || !m) return "없음"; const r = e.getBoundingClientRect(), b = m.getBoundingClientRect();
  return r.top >= b.top - 2 && r.top < b.bottom - 20 && r.top >= 0 && r.top < innerHeight - 20 ? "보임" : "안 보임 " + Math.round(r.top) + " / 칸 " + Math.round(b.top) + "-" + Math.round(b.bottom) + " / 창 " + innerHeight; })()`);
const overflow = () => ev(`document.documentElement.scrollWidth - innerWidth`);
const small = sel => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.textContent.trim().slice(0, 20) + " " + Math.round(e.getBoundingClientRect().height))`);

await test(1, "첫 화면 — 내 검수 맨 위 · 한 대화 한 건 · 승인 › 질문 › 결과 · 부풀리지 않음 · 대표 행동 하나 · 보기만으로 쓰기 없음", async () => {
  await size(1280); await open("#run"); const before = await docs();
  ok(await ev(`document.getElementById("ad-top").firstElementChild.id === "ad-review"`), "내 검수가 맨 위가 아님");
  const L = await items(), keys = L.map(x => x.key);
  ok(JSON.stringify(keys.slice(0, 1)) === '["C1"]' && L[0].kind === "실제 승인", "첫 칸이 승인이 아님: " + JSON.stringify(keys));
  ok(keys.includes("C2") && keys.includes("wk-C2-lead") && L.filter(x => x.kind === "질문").length === 2, "질문 둘(과 · 업무 대화): " + JSON.stringify(L));
  ok(keys[keys.length - 1] === "C3" && L[L.length - 1].kind === "미확인 결과", "결과는 맨 뒤: " + JSON.stringify(keys));
  ok(!keys.some(k => /^C[4567]$/.test(k)), "보류 · 멈춤 · 이미 답함 · 단서 없는 과가 올라옴: " + keys);
  ok(new Set(keys).size === keys.length, "같은 대화 두 번");
  ok(L.every(x => x.btns === 1), "대표 행동이 하나가 아님");
  ok(/바꿀 줄 1개/.test(L[0].why) && /몇 개로 할까요/.test(L.find(x => x.key === "C2").why) && /광고 그룹 나눈 기준/.test(L.find(x => x.key === "C3").why), "판단 이유");
  ok(/세부 · 문의 기록 · 영업팀/.test(await text('#ad-review [data-rvkey="wk-C2-lead"]')), "업무 대화의 업무 · 담당");
  ok(/멈춘 대화 1개 — 검수 아님/.test(await text("#ad-review .adrv-stop summary")), "멈춘 대화는 접힘에");
  const made = (await docs()).filter(k => !before.includes(k)); ok(!made.length, "보기만으로 문서가 생김: " + made);
  await shot("1280-review-list");
});

await test(2, "#review → 승인 검수 → 그 과의 승인 카드 자리 · 보내기 · 체크 · 봤어요 없음 · 다음 · 목록 · 뒤로", async () => {
  await size(1280); await open("#review"); const before = await docs();
  ok(await ev(`document.activeElement && document.activeElement.id === "ad-rv-h"`), "목록 머리에 초점");
  const t0 = (await docOf("ad.talk/C1")).turns.length;
  await ev(`document.querySelector('#ad-review [data-rvkey="C1"] a').click()`);
  await waitFor(`location.hash === "#book/C1/review" && document.querySelector(".ad-ok.rv-focus")`, 8000, "승인 카드에 초점");
  ok(/내 검수 1\/4/.test(await text("#ad-rvbar")) && /실제 승인/.test(await text("#ad-rvbar")), "띠: " + await text("#ad-rvbar"));
  ok(await inMsgs(".ad-ok.rv-focus") === "보임", "승인 카드가 안 보임: " + await inMsgs(".ad-ok.rv-focus"));
  ok(await ev(`document.getElementById("wt-in").value`) === "", "입력칸에 글이 들어감");
  await sleep(400); ok((await docOf("ad.talk/C1")).turns.length === t0, "열기만으로 말이 보내짐");
  const made = (await docs()).filter(k => !before.includes(k)); ok(!bad(made).length, "열기만으로 쓰기: " + made);
  await ev(`[...document.querySelectorAll("#ad-rvbar a")].find(x => /다음 검수/.test(x.textContent)).click()`);
  await waitFor(`/^#book\\/C2\\/review$|^#book\\/C2\\/wk\\/lead\\/review$/.test(location.hash) && document.querySelector(".rv-focus")`, 8000, "다음 검수");
  ok(/2\/4/.test(await text("#ad-rvbar")), "다음 띠: " + await text("#ad-rvbar"));
  await P.send("Runtime.evaluate", { expression: "history.back()" }); await waitFor(`location.hash === "#book/C1/review"`, 5000, "뒤로");
  await ev(`[...document.querySelectorAll("#ad-rvbar a")].find(x => x.textContent === "목록").click()`);
  await waitFor(`location.hash === "#review" && !document.getElementById("view-run").hidden`, 5000, "목록으로");
});

await test(3, "미확인 결과 — 띠에 파일 · 볼 것 · 봤어요는 누를 때만", async () => {
  await size(1280); await open("#book/C3/review", `document.querySelector("#ad-rvbar .rvbar-f") && document.querySelector(".rv-focus")`);
  ok(/1 캠페인 구조 표\.md/.test(await text("#ad-rvbar")) && /광고 그룹 나눈 기준이 맞는지/.test(await text("#ad-rvbar")), "파일 · 볼 것: " + await text("#ad-rvbar"));
  ok(/검토할 것/.test(await text(".rv-focus")), "대화의 검토할 것 자리에 초점");
  await ev('document.querySelector(".rvbar-f .fcard").click()');
  await waitFor('document.querySelector("#lb:not([hidden])")');
  await ev('document.querySelector("[data-lbx]").click()');
  await sleep(500); ok(!(await docs()).includes("ad.talk/_seen"), "보기만으로 봤어요가 저장됨");
  await ev(`document.querySelector("[data-rvseen]").click()`); await sleep(400);
  ok(((await docOf("ad.talk/_seen")) || {}).C3, "봤어요 저장 안 됨");
  ok(/지금 내 검수가 없어요/.test(await text("#ad-rvbar")), "띠: " + await text("#ad-rvbar"));
  await go("#review"); ok(!(await items()).some(x => x.key === "C3"), "봤는데 목록에 남음");
});

await test(4, "없는 과 · 없는 방 · 0건은 조용히", async () => {
  await size(1280); await open("#book/ZZ9/review", `document.getElementById("ad-rvbar") && !document.getElementById("ad-rvbar").hidden`);
  ok(/「ZZ9」 과를 찾지 못했어요/.test(await text("#ad-rvbar")), "없는 과 안내"); ok(!(await ev(`!!document.querySelector("#wt")?.isConnected`)), "다른 과 대화를 대신 엶");
  await go("#book/C1/wk/zzz"); await waitFor(`WT.cur() === "C1"`, 5000, "없는 방 → 과 대화"); ok(/없는 업무 대화 주소/.test(await text("#ad-rvbar")), "없는 방 안내");
  PATCH = {}; ["C1", "C2", "C3"].forEach(k => { PATCH["ad.talk/" + k] = null; }); PATCH["ad.talk/wk-C2-lead"] = null;
  await open("#review"); PATCH = null;
  ok(await ev(`document.getElementById("ad-review").classList.contains("adrv0")`) && /지금 내가 볼 대화가 없어요/.test(await text("#ad-review")), "0건 안내");
  ok(!(await ev(`!!document.querySelector("#ad-review .rvi")`)), "0건인데 줄");
});

await test(5, "🧭 다음 대화 — 접힌 한 줄 · 추천 · 담당 보조 · 후보 스킬 · 애매하면 후보만 · 기존 스킬 보완은 입력칸에만", async () => {
  await size(1280); await open("#book/C2", `WT.cur() === "C2" && document.querySelector("#wt .adrm")`);
  ok(!(await ev(`document.querySelector("#wt .adrm").open`)), "처음부터 펼침");
  ok(/다음 대화/.test(await text("#wt .adrm summary")) && /문의 기록 · 영업팀/.test(await text("#wt .adrm summary")), "한 줄: " + await text("#wt .adrm summary"));
  await ev(`document.querySelector("#wt .adrm summary").click()`); await sleep(200);
  const box = await text("#wt .adrm-in");
  ok(/추천 스킬 · 실습 절차/.test(await text("#wt .adrm summary")) && /쓸 수 있는지 먼저 확인/.test(box), "후보 스킬 단정: " + box.slice(0, 200));
  ok(/기존 방에서 이어 쓰기/.test(box) && /이 과의 업무 대화/.test(box), "기존 방 먼저");
  ok(/^기존 업무방 바로가기/.test(await text("#wt .adrm summary b")), "요약이 바로가기 먼저: " + await text("#wt .adrm summary b"));
  ok(await ev(`(() => { const b = document.querySelector("#wt .adrm-here .btn"); return b && b.matches("a.primary[data-adrm-go]") && b.getAttribute("href") === "#book/C2/wk/lead"; })()`), "기존 업무방 바로가기가 맨 앞이 아님");
  ok(!(await ev(`document.querySelector("#wt .adrm-sep").open`)) && await ev(`!!document.querySelector("#wt .adrm-sep [data-adrm-open]") && !document.querySelector("#wt .adrm-here [data-adrm-open]")`), "다른 업무방 열기가 접힌 칸 밖");
  ok(/사업 「상품 A」 한정/.test(box), "범위");
  await go("#book/C7"); await waitFor(`WT.cur() === "C7" && document.querySelector("#wt .adrm")`, 6000, "C7");
  ok(/추천 보류 — 단서 부족/.test(await text("#wt .adrm summary")) && !(await ev(`!!document.querySelector("#wt [data-adrm-open]")`)), "단서 없는 과에 방을 단정");
  await go("#book/C3"); await waitFor(`WT.cur() === "C3" && document.querySelector("#wt .adrm")`, 6000, "C3");
  ok(/추천 스킬 · 캠페인 기획/.test(await text("#wt .adrm summary")), "캠페인 스킬 누락");
  ok(/매체별 캠페인/.test(await text("#wt .adrm summary")), "C3 추천: " + await text("#wt .adrm summary"));
  await ev(`(() => { const d = document.querySelector("#wt .adrm"); d.open = true; })()`); await sleep(150);
  ok(/여러 사업 공통/.test(await text("#wt .adrm-in")) && /반복 후보 · /.test(await text("#wt .adrm-in select")), "여러 사업 · 반복 후보 문장");
  ok(await ev(`document.querySelector('#wt [data-adrm-f="once"]').value`) === "0", "반복 후보면 반복 개선");
  const n0 = (await docOf("ad.talk/C3")).turns.length;
  await ev(`document.getElementById("wt-in").value = "쓰던 글"; document.getElementById("wt-in").dispatchEvent(new Event("input"))`);
  await ev(`document.querySelector("#wt [data-adrm-skill]").click()`); await sleep(300);
  const v = await ev(`document.getElementById("wt-in").value`);
  ok(/^쓰던 글\n\n\[기존 스킬 보완 제안 요청 — 실제 스킬 파일은 바꾸지 말고 제안만\]/.test(v) && /marketing-campaign\(캠페인 기획\) — 있는지 · 내용은 맥에서 먼저 확인/.test(v) && /새 자료로 다시 시험/.test(v) && /내가 검수한 뒤에만/.test(v), "제안 줄: " + v.slice(0, 260));
  ok(await ev(`(() => { const b = document.querySelector("#wt .adrm-here [data-adrm-check]"); return !!b && b.classList.contains("primary"); })()`), "업무방 없는 과는 이번 결과 검수가 대표");
  await ev(`document.querySelector("#wt [data-adrm-check]").click()`); await sleep(250); await ev(`document.querySelector("#wt [data-adrm-skill]").click()`); await sleep(250);
  const v2 = await ev(`document.getElementById("wt-in").value`);
  ok(v2.startsWith(v) && (v2.match(/\[기존 스킬 보완 제안 요청/g) || []).length === 1 && /\[이번 결과 검수 요청 — C3 과에서 바로/.test(v2.slice(v.length)), "검수 줄 · 같은 제안 한 번: " + v2.slice(v.length, v.length + 200));
  ok(await ev(`location.hash`) === "#book/C3" && await ev(`WT.cur()`) === "C3", "과에서 바로가 다른 방으로 감");
  await ev(`document.getElementById("wt-in").value="";document.getElementById("wt-in").dispatchEvent(new Event("input"));document.querySelector("#wt [data-adrm-check]").click()`);
  ok((await ev(`document.getElementById("wt-in").value`)).startsWith("[이번 결과 검수 요청"), "빈 입력칸에서 같은 검수를 다시 요청");
  await sleep(300); ok((await docOf("ad.talk/C3")).turns.length === n0, "제안이 보내짐");
});

await test(6, "새 업무 대화 — 열기만으로 문서 없음 · 초안 따로 · 전환 · 다시 열기 · 첫 전송 때만 문서 · 규칙에 목표", async () => {
  await size(1280); await open("#book/C1", `WT.cur() === "C1" && document.querySelector("#wt .adrm")`);
  await ev(`document.getElementById("wt-in").value = "과에 쓰던 글"; document.getElementById("wt-in").dispatchEvent(new Event("input"))`);
  ok(/세부 · 전환 측정 · 개발팀/.test(await text("#wt .adrm summary")), "C1 추천: " + await text("#wt .adrm summary"));
  await ev(`(() => { const d = document.querySelector("#wt .adrm"); d.open = true; })()`); await sleep(120);
  await ev(`(() => { const i = document.querySelector('#wt [data-adrm-f="crit"]'); i.value = "태그 발화 1회 확인"; i.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(200);
  ok(/^이 과에서 바로 · 세부 · 전환 측정/.test(await text("#wt .adrm summary b")), "업무방 없는 과 요약: " + await text("#wt .adrm summary b"));
  ok(!(await ev(`document.querySelector("#wt .adrm-sep").open`)), "다른 업무방 칸이 처음부터 펼침");
  await ev(`document.querySelector("#wt .adrm-sep summary").click()`); await sleep(200);
  ok(await ev(`document.querySelector("#wt .adrm-sep").open`), "다른 업무방 칸이 안 펼침");
  ok(/새 업무 대화 열기/.test(await text("#wt [data-adrm-open]")), "새 방 단추");
  await ev(`document.querySelector("#wt [data-adrm-open]").click()`);
  await waitFor(`location.hash === "#book/C1/wk/conv" && WT.cur() === "wk-C1-conv"`, 6000, "새 업무 대화");
  await sleep(300);
  const line = await ev(`document.getElementById("wt-in").value`);
  ok(/^\[업무 대화 · 단계 세부 · 전환 측정 · 담당 개발팀\] 출처: C1 과/.test(line) && /다음 검수 기준: 「태그 발화 1회 확인」/.test(line), "한 줄: " + line);
  ok(!(await docs()).includes("ad.talk/wk-C1-conv"), "열기만으로 방 문서가 생김");
  ok(/업무 대화 · 등록된 태스크 아님/.test(await text("#ad-rvbar")) && await ev(`document.querySelector("[data-adrm-switch]").value`) === "conv", "띠 · 전환 칸");
  ok(/등록된 태스크가 아니에요/.test(await text("#wt-msgs")), "방 첫 안내");
  await ev(`document.getElementById("wt-in").value += " 방에 더 쓴 글"; document.getElementById("wt-in").dispatchEvent(new Event("input"))`);
  await ev(`(() => { const s = document.querySelector("[data-adrm-switch]"); s.value = ""; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await waitFor(`location.hash === "#book/C1" && WT.cur() === "C1"`, 6000, "과로 전환");
  ok(await ev(`document.getElementById("wt-in").value`) === "과에 쓰던 글", "과 초안이 바뀜: " + await ev(`document.getElementById("wt-in").value`));
  ok(/세부 · 전환 측정 · 개발팀 \(저장 전\)/.test(await text("[data-adrm-switch]")), "저장 전 방이 전환 칸에");
  await ev(`(() => { const s = document.querySelector("[data-adrm-switch]"); s.value = "conv"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await waitFor(`WT.cur() === "wk-C1-conv"`, 6000, "방 다시 열기");
  ok(/방에 더 쓴 글$/.test(await ev(`document.getElementById("wt-in").value`)), "방 초안이 사라짐");
  ok(!(await docs()).includes("ad.talk/wk-C1-conv"), "전환만으로 문서가 생김");
  const c1 = (await docOf("ad.talk/C1")).turns.length;
  await ev(`document.getElementById("wt-go").click()`);
  await waitFor(`window.__fakeDocs()["ad.talk/wk-C1-conv"]`, 6000, "첫 전송에 방 문서");
  const d = await docOf("ad.talk/wk-C1-conv"); ok(d.turns[0].role === "user" && /전환 측정/.test(d.turns[0].content), "방 첫 말");
  ok((await docOf("ad.talk/C1")).turns.length === c1, "과 대화가 바뀜");
  await sleep(300);
  const req = await ev(`(() => { const D = window.__fakeDocs(); const k = Object.keys(D).filter(k => k.indexOf("ai/") === 0).pop(); return k ? JSON.stringify(D[k].data) : ""; })()`);
  ok(req.includes("위치: #book/C1/wk/conv") && req.includes("담당: 개발팀"), "같은 방 위치 · 담당");
  ok(/과에서 연 업무 대화/.test(req) && /개선할 업무 방식/.test(req) && /다음 검수 기준 「태그 발화 1회 확인」/.test(req) && /후보일 뿐/.test(req) && /이 방에서 쓰지 않는다/.test(req), "규칙에 목표 · 금지: " + req.slice(0, 300));
  ok(!/```approve\n제목/.test(req.replace(/\\n/g, "\n").split("과에서 연 업무 대화")[1] || ""), "방 규칙에 과 승인 표");
  await ev(`localStorage.removeItem("adrm:wk-C1-conv")`);
  await go("#book/C1"); await go("#book/C1/wk/conv"); await waitFor(`WT.cur() === "wk-C1-conv" && /세부 · 전환 측정/.test(document.querySelector("#wt-head")?.textContent || "")`, 6000, "첫 말에서 목표 다시 읽기");
});

await test(7, "업무 대화 판단 → 내 검수 · 방 승인 블록은 단추 없이 · 세부 → 상위 재검증", async () => {
  PATCH = { "ad.talk/wk-C1-conv": { at: iso(-50e3), title: "업무", turns: [u("[업무 대화 · 단계 세부 · 전환 측정 · 담당 개발팀] 출처: C1 과 · 개선할 업무 방식: 「태그 발화 대조」 · 이번 수정만 — 이어서", -60e3), a("바꿀게요\n```approve\n제목: 태그 켜기\n태그 · 꺼짐 · 켜짐 · 이유\n```", -50e3)], past: [] } };
  await size(1280); await open("#review"); PATCH = null;
  const L = await items(), x = L.find(i => i.key === "wk-C1-conv");
  ok(x && x.kind === "질문" && /원래 과 대화에서만/.test(x.why), "방 승인 요청은 질문으로: " + JSON.stringify(x));
  await ev(`document.querySelector('#ad-review [data-rvkey="wk-C1-conv"] a').click()`);
  await waitFor(`WT.cur() === "wk-C1-conv" && document.querySelector(".rm-no.rv-focus")`, 8000, "방 승인 안내에 초점");
  ok(!(await ev(`!!document.querySelector(".rm-no [data-wt-send]")`)), "방에 승인 단추");
  ok(/과 대화로/.test(await text(".rm-no")), "원래 과로 링크");
  await ev(`document.querySelector('#wt [data-wt-tab="side"]') && document.querySelector('#wt [data-wt-tab="side"]').click()`);
  await ev(`document.querySelector("[data-adrm-up]").click()`);
  await waitFor(`location.hash === "#book/C1" && WT.cur() === "C1"`, 6000, "상위(과 대화)로");
  await sleep(200);
  const v = await ev(`document.getElementById("wt-in").value`);
  ok(/^\[상위 절차 재검증\] 세부 「태그 발화 대조」\(전환 측정\)/.test(v), "재검증 줄: " + v);
});

await test(9, "보관한 과 제외 · 질문과 결과 한 건 · 방 사이 같은 파일 이름 분리", async () => {
  const file = "대조표.png";
  const now = iso(-500);
  const turns = [u("비교", -2000), a(rpt({ decide: [{ q: "기준 선택", pick: ["일", "주"] }], review: [{ file, look: "결과 대조" }] }), -500)];
  PATCH = { "ad.data/main": { plan: PLAN, tasks: TASKS.map(t => t.id === "C1" ? {...t, archived: true} : t) },
    "ad.talk/C3": { at: now, turns, past: [] }, "ad.talk/wk-C3-conv": { at: now, turns, past: [] },
    "ad.data/media": { works: { C3: ["", "업무 전환 측정/", "업무 문의 기록/"].map((d,i) => ({p:d+file, n:"별도 결과 " + i, at:now, k:"img"})).concat([{p:"업무 문의 기록 - 보고서.md",k:"md",at:now,x:"다른 방"}]) } } };
  await size(390); await open("#review");
  const rows = await items();
  ok(!rows.some(x => x.key === "C1") && rows.filter(x => x.key === "C3").length === 1, "보관 · 한 건");
  for (const [i, path] of ["C3", "C3/wk/conv"].entries()) {
    await open("#book/" + path + "/review", 'document.querySelector(".rvbar-files .fcard")');
    ok(await ev('document.querySelectorAll(".rvbar-files li").length') === 1, "다른 방의 보고서 제외");
    ok(await ev('document.querySelector(".rvbar-files .fn").textContent') === "별도 결과 " + i, "대화별 파일 구분");
    ok(!(await ev('!!document.querySelector("[data-rvseen]")')), "질문이 있는 결과는 확인 처리하지 않음");
  }
  PATCH = null;
});

await test(8, "폰 320×640 · 390×844 · 1280 — 첫 행동 · 고른 자리 보임 · 넘침 없음 · 44", async () => {
  for (const [w, h] of [[320, 640], [390, 844], [1280, 900]]) {
    await size(w, h); await open("#review");
    const first = await ev(`(() => { const b = document.querySelector("#ad-review .rvi a"); const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; })()`);
    ok(first, w + ": 첫 검수 단추가 첫 화면 밖"); ok(await overflow() <= 0, w + ": 가로 넘침 " + await overflow());
    if (w < 700) { const s = await small("#ad-review .btn, #ad-review summary"); ok(!s.length, w + ": 44 미만 " + s); }
    await shot(w + "-review");
    await ev(`document.querySelector('#ad-review [data-rvkey="C1"] a').click()`);
    await waitFor(`document.querySelector(".ad-ok.rv-focus")`, 8000, w + " 승인 카드");
    await sleep(500);
    ok(await inMsgs(".ad-ok.rv-focus") === "보임", w + ": 승인 카드 " + await inMsgs(".ad-ok.rv-focus"));
    ok(await overflow() <= 0, w + ": 대화 가로 넘침 " + await overflow());
    if (w < 700) { const s = await small("#ad-rvbar .btn, #ad-rvbar select, .ad-ok .btn"); ok(!s.length, w + ": 띠 44 미만 " + s); }
    await shot(w + "-C1-approve");
    await go("#book/C2/wk/lead/review"); await waitFor(`WT.cur() === "wk-C2-lead" && document.querySelector(".rv-focus")`, 8000, w + " 방 질문");
    await sleep(400); ok(await inMsgs(".rv-focus") === "보임", w + ": 방 질문 " + await inMsgs(".rv-focus")); ok(await overflow() <= 0, w + ": 방 넘침");
    await shot(w + "-room-question");
    await go("#book/C3"); await waitFor(`WT.cur() === "C3" && document.querySelector("#wt .adrm")`, 6000, "C3");
    await ev(`(() => { const d = document.querySelector("#wt .adrm"); d.open = true; d.scrollIntoView({ block: "nearest" }); })()`); await sleep(250);
    ok(await overflow() <= 0, w + ": 다음 대화 넘침"); if (w < 700) { const s = await small("#wt .adrm .btn, #wt .adrm select, #wt .adrm input, #wt .adrm summary"); ok(!s.length, w + ": 카드 44 미만 " + s); }
    { const g = await ev(`(() => { const i = document.getElementById("wt-in"), W = document.getElementById("wt"), r = i.getBoundingClientRect(), b = W.getBoundingClientRect(); return [Math.round(r.bottom), innerHeight, Math.round(b.bottom)]; })()`);
      /* 320×640 은 기존 판(bd2f50a)도 머리말(동기화 · ✦ · AI 단추 줄 168px) 때문에 입력칸이 첫 화면 아래 — 접힌 카드가 입력칸을 밀지 않는지만(칸 안) 본다 */
      if (w >= 390) ok(g[0] <= g[1] + 1, w + ": 입력칸이 가려짐 " + g); else ok(g[0] <= g[2] + 1, w + ": 입력칸이 작업 칸 밖 " + g); }
    await shot(w + "-next-room-card");
  }
});

await test(10, "🎯 업무스킬 — 결과 검수 · 스킬 보완은 원래 과에서 바로 · 기존 업무방 바로가기 우선 · 다른 업무방은 접힘 · 방 안 보완은 그 방 초안 뒤 · 같은 제안 한 번 · 320", async () => {
  await size(1280); await open("#book/C1", `WT.cur() === "C1" && document.querySelector("#wt [data-adrm-top]")`);
  const chips = await text("#wt-chips");
  ok(!chips.includes("▶ 진행") && chips.includes("다음 단계"), "과 대화 단추: " + chips);
  ok(await ev(`document.querySelector('#wt-head [data-ps-open="ad.talk/C1"]').textContent.includes("부서 · 팀") && !document.querySelector("#wt .adrm [data-ps-open]")`), "처음에는 부서와 팀만 선택");
  ok(await ev(`!document.querySelector("#wt .adrm-settings").open`), "세부 양식은 처음에 접힘");
  ok(!(await text("#wt")).includes("▶ 진행을 누르면"), "과 대화에 삭제한 단추 안내가 남음");
  const top = await text("#wt .adrm-top");
  ok(/업무스킬 대화 열기/.test(top) && /C1 · 사업 「상품 A」 한정 \/ 공통 · 담당 개발팀/.test(top), "머리 한 줄: " + top);
  ok(!(await ev(`document.querySelector("#wt .adrm").open`)), "처음부터 펼침");
  const n0 = (await docs()).length, t0 = (await docOf("ad.talk/C1")).turns.length;
  await ev(`document.querySelector("#wt [data-adrm-top]").click()`); await sleep(300);
  ok(await ev(`document.querySelector("#wt .adrm").open`), "눌러도 안 펼침");
  ok(/이번 건 추천/.test(await text("#wt .adrm-it")) && /직접 골라요/.test(await text("#wt .adrm-it")), "근거 없는데 단정: " + await text("#wt .adrm-it"));
  /* 업무방 없는 과 — 이 과에서 바로(검수가 대표) · 다른 업무방은 접힘 */
  ok(await ev(`document.activeElement && document.activeElement.matches(".adrm-here [data-adrm-check].primary")`), "초점이 이 과에서 바로 검수가 아님");
  ok(!(await ev(`!!document.querySelector("#wt .adrm-here [data-adrm-go]")`)) && !(await ev(`document.querySelector("#wt .adrm-sep").open`)), "업무방 없는데 바로가기 · 다른 방이 펼침");
  await ev(`document.getElementById("wt-in").value = "과 초안"; document.getElementById("wt-in").dispatchEvent(new Event("input"))`);
  await ev(`document.querySelector("#wt .adrm-here [data-adrm-check]").click()`); await sleep(200);
  await ev(`document.querySelector("#wt .adrm-here [data-adrm-check]").click()`); await sleep(200);
  const c1 = await ev(`document.getElementById("wt-in").value`);
  ok(/^과 초안\n\n\[이번 결과 검수 요청 — C1 과에서 바로/.test(c1) && (c1.match(/이번 결과 검수 요청/g) || []).length === 1 && await ev(`WT.cur()`) === "C1", "과에서 바로 검수 줄: " + c1.slice(0, 160));
  ok(await ev(`[...document.querySelectorAll('#wt .adrm-sep [data-adrm-f="room"] option')].some(o => o.value === "new")`), "새 업무 방식 설계 방이 없음");
  /* 별도 산출물일 때만 — 접힌 칸에서 방을 골라 연다 */
  await ev(`(() => { const s = document.querySelector('#wt [data-adrm-f="room"]'); s.value = "new"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(250);
  ok(await ev(`document.querySelector("#wt .adrm-sep").open`), "방을 고르면 다른 업무방 칸이 접힘");
  await ev(`document.querySelector("#wt .adrm-sep [data-adrm-open]").click()`);
  await waitFor(`location.hash === "#book/C1/wk/new" && WT.cur() === "wk-C1-new"`, 6000, "새 업무 방식 방");
  await sleep(300);
  ok(/새 업무 방식 설계/.test(await text("#wt .wt-t")) && /담당 실습 · 공통/.test(await text("#wt")) && /← C1 과/.test(await text("#wt .wt-k")), "방 머리 · 담당 · 원래 과: " + await text("#wt .wt-k"));
  ok(await ev(`!!document.querySelector('#wt [data-adrm-g="name"]')`), "직접 이름 칸 없음");
  await ev(`(() => { const i = document.querySelector('#wt [data-adrm-g="name"]'); i.value = "<b>점검/순서</b>"; i.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(250);
  ok(/점검순서/.test(await text("#wt .wt-t")) && !/[<\/]/.test(await text("#wt .wt-t")), "직접 이름: " + await text("#wt .wt-t"));
  const v1 = await ev(`document.getElementById("wt-in").value`);
  ok((v1.match(/\[업무 대화/g) || []).length === 1, "첫 줄 붙이기: " + v1.slice(0, 120));
  /* 업무방 안 보완 — 그 방 초안 뒤에만 · 같은 일 키 · 과 초안은 그대로 */
  await ev(`document.getElementById("wt-in").value += " 방 초안"; document.getElementById("wt-in").dispatchEvent(new Event("input"))`);
  const v2 = await ev(`document.getElementById("wt-in").value`);
  await ev(`document.querySelector('#wt [data-wt-tab="side"]') && document.querySelector('#wt [data-wt-tab="side"]').click()`); await sleep(150);
  ok(/같은 일 키 wk-C1-new/.test(await text("#wt .adrm-side")), "방 옆칸 안내");
  await ev(`document.querySelector('[data-adrm-skill="C1|new"]').click()`); await sleep(200);
  await ev(`document.querySelector('[data-adrm-skill="C1|new"]').click()`); await sleep(200);
  const v3 = await ev(`document.getElementById("wt-in").value`);
  ok(await ev(`WT.cur()`) === "wk-C1-new" && v3.startsWith(v2) && (v3.match(/\[기존 스킬 보완 제안 요청/g) || []).length === 1 && /같은 일 키 wk-C1-new/.test(v3.slice(v2.length)) && /점검순서 업무방 대화/.test(v3.slice(v2.length)), "방 초안 뒤 보완 줄: " + v3.slice(v2.length, v2.length + 240));
  /* 다시 과로 — 같은 과에 업무방이 있으니 바로가기가 맨 앞 · 과 초안 그대로 */
  await go("#book/C1"); await waitFor(`WT.cur() === "C1" && document.querySelector("#wt .adrm-here")`, 6000, "C1 다시");
  ok(await ev(`document.getElementById("wt-in").value`) === c1, "과 초안이 바뀜");
  ok(/업무스킬 대화 이어가기/.test(await text("#wt .adrm-top")) && /^기존 업무방 바로가기 · 세부 · 점검순서/.test(await text("#wt .adrm summary b")), "요약: " + await text("#wt .adrm summary b"));
  await ev(`(() => { const d = document.querySelector("#wt .adrm"); d.open = true; })()`); await sleep(150);
  ok(await ev(`(() => { const b = document.querySelector("#wt .adrm-here .btn"); return b.matches("a.primary[data-adrm-go]") && b.getAttribute("href") === "#book/C1/wk/new"; })()`), "기존 업무방 바로가기가 맨 앞이 아님");
  ok(await ev(`!document.querySelector("#wt .adrm-here [data-adrm-check]").classList.contains("primary")`), "바로가기와 검수가 둘 다 대표");
  await ev(`document.querySelector("#wt .adrm-here [data-adrm-go]").click()`); await waitFor(`WT.cur() === "wk-C1-new"`, 6000, "바로가기"); await sleep(300);
  ok(await ev(`document.getElementById("wt-in").value`) === v3, "바로가기가 방 초안을 바꿈");
  /* 같은 제안은 두 번 안 붙음 — 접힌 칸에서 다시 열어도 */
  await go("#book/C1"); await waitFor(`WT.cur() === "C1" && document.querySelector("#wt [data-adrm-open]")`, 6000, "C1 다시");
  await ev(`(() => { const d = document.querySelector("#wt .adrm"); d.open = true; const s = document.querySelector('#wt [data-adrm-f="room"]'); s.value = "new"; s.dispatchEvent(new Event("change", { bubbles: true })); })()`); await sleep(250);
  await ev(`document.querySelector("#wt [data-adrm-open]").click()`); await waitFor(`WT.cur() === "wk-C1-new"`, 6000, "다시 열기"); await sleep(300);
  ok(((await ev(`document.getElementById("wt-in").value`)).match(/\[업무 대화/g) || []).length === 1, "같은 제안이 두 번 붙음");
  ok((await docs()).length === n0 && (await docOf("ad.talk/C1")).turns.length === t0, "열기 · 붙이기만으로 문서 · 말이 생김");
  await size(320, 640); await go("#book/C1"); await waitFor(`WT.cur() === "C1" && document.querySelector("#wt [data-adrm-top]")`, 6000, "320");
  ok(await overflow() <= 0, "320 넘침"); const sm = await small("#wt [data-adrm-top]"); ok(!sm.length, "320 버튼 44 미만 " + sm);
  await ev(`(() => { const d = document.querySelector("#wt .adrm"); d.open = true; document.querySelector("#wt .adrm-sep").open = true; })()`); await sleep(250);
  ok(await overflow() <= 0, "320 카드 넘침"); const sm2 = await small("#wt .adrm-here .btn, #wt .adrm-sep > summary, #wt .adrm-sep .btn"); ok(!sm2.length, "320 카드 44 미만 " + sm2);
  await ev(`(() => { document.querySelector("#wt .adrm").open = false; })()`); await sleep(150);
  const g = await ev(`(() => { const i = document.getElementById("wt-in"), W = document.getElementById("wt"); return [Math.round(i.getBoundingClientRect().bottom), Math.round(W.getBoundingClientRect().bottom)]; })()`);
  ok(g[0] <= g[1] + 1, "320 입력칸이 작업 칸 밖 " + g);
  await shot("320-skill-top");
});

console.log("\n" + results.map(r => `${r[0]}. ${r[2] === "통과" ? "✓" : "✗"} ${r[1]} — ${r[2]} (${r[3]}ms)`).join("\n"));
chrome.close(); server.close();
process.exit(results.some(r => r[2] !== "통과") ? 1 : 0);
