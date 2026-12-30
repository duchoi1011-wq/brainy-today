#!/usr/bin/env node
/* 🎯 담당 · 개선 목표 전환 화면 시험 (2026-12-29) — 꾸민 자료만, 서버 · AI 는 가짜(tests/px/fake-supabase.js). 돌리기: python3 build.py && node tests/home/department.mjs [번호]
   1 기본 분류 · 한 줄 접힘 · 입력 안 가림 · 다른 길(태스크 세부)  2 제안 — 입력칸 말로 한 곳 · 다시 그리지 않음 · 모든 부서는 펼칠 때만
   3 같은 일 전환 → 실제 요청 규칙 · 같은 대화 · 쓰던 글 · 원래 담당 복귀  4 개선 목표 — 세부 → 상위 재검증 · 이번/반복 · 스킬(맥 확인 설치 표시) · 검수 기준
   5 기존 방 먼저 · 후보 · 출발 일로 · 일 하나 범위 · 새로고침 유지  6 막힘 — 보류 · 동명이인 · 진짜 승인 카드만 막음(업무판 결정 · 일반 정할 것은 안 막음) · 응답 중 · 연결 부족
   7 폭 1280 · 390 · 320 — 넘침 없음 · 44 · 입력 보임  8 광고 실습 과 — 실습 · 승인 규칙 그대로, 바뀐 것은 담당 줄뿐
   9 맡긴 업무 상세(#today/ops/<id>)의 같은 칸 — 같은 한 줄 · 고른 담당이 그대로 · 결재 · 업무판 값은 안 바뀜 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "./fixtures.mjs";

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

/* ---------- 꾸민 자료 — 다 프로젝트 따로 안에 대본(출발) · 자막 하나(또렷) · 문의 둘(후보) · 두 프로젝트에 같은 이름 ---------- */
const clone = x => JSON.parse(JSON.stringify(x));
const SNAP = clone(HOME_SEED["snapshot/main"]);
SNAP.tasks.push(
  { title: "T-따로 자막 달기", project: "다따로", status: "할일", due: "", done: 0, total: 0, next: "" },
  { title: "T-따로 문의 답장 보내기", project: "다따로", status: "할일", due: "", done: 0, total: 0, next: "" },
  { title: "T-따로 고객 문의 기록", project: "다따로", status: "진행", due: "", done: 0, total: 0, next: "" },
  { title: "T-겹치는 이름 일", project: "가방향", status: "할일", due: "", done: 0, total: 0, next: "" },
  { title: "T-겹치는 이름 일", project: "다따로", status: "할일", due: "", done: 0, total: 0, next: "" },
  { title: "T-라 승인 남은 일", project: "라시험", status: "진행", due: "", done: 0, total: 0, next: "" },
  { title: "T-라 정할 것 남은 일", project: "라시험", status: "진행", due: "", done: 0, total: 0, next: "" });
SNAP.org = { skillSt: { v: 1, common: ["content-check"], store: ["mixer"], teams: {} } };   /* 맥 org-6 스킬 출처만(부서 칸 없음 — 조직도 기능은 그대로 꺼짐) */
const PW = clone(HOME_SEED["pw.data/main"]);
PW.tasks.push(
  { key: "k12", name: "하위 일 멈춤", project: "나하위", status: "보류", next: "", log: [] },
  { key: "k20", name: "따로 자막 달기", project: "다따로", status: "할일", next: "", log: [] },
  { key: "k21", name: "따로 문의 답장 보내기", project: "다따로", status: "할일", next: "", log: [] },
  { key: "k22", name: "따로 고객 문의 기록", project: "다따로", status: "진행", next: "", log: [] },
  { key: "k23", name: "겹치는 이름 일", project: "가 프로젝트 큰 방향", status: "할일", next: "", log: [] },
  { key: "k30", name: "라 승인 남은 일", project: "라시험", status: "진행", next: "", log: [] },
  { key: "k31", name: "라 정할 것 남은 일", project: "라시험", status: "진행", next: "", log: [] });
const op = (id, title, flow, o) => Object.assign({ id, title, project: "", kind: "task", state: "review", step: "꾸민 단계", reason: "", href: "", rev: "r" + id, summary: "", text: "", updatedAt: Date.now() - 60000, flow }, o);
const iso0 = ms => new Date(Date.now() + ms).toISOString();
const HOME = Object.assign({}, HOME_SEED, { "snapshot/main": SNAP, "pw.data/main": PW,
  /* 진짜 승인 카드(approve 블록)가 남은 대화 · 일반 정할 것(report decide + choices)만 남은 대화 */
  "pw.talk/k30": { at: iso0(-60e3), title: "", past: [], turns: [{ role: "user", content: "꾸민 자막 확정해 줘", at: iso0(-120e3) }, { role: "assistant", content: "꾸민 표를 바꿀게요\n```approve\n할 일: 꾸민 자막 줄 바꾸기\n```", at: iso0(-60e3) }] },
  "pw.talk/k31": { at: iso0(-60e3), title: "", past: [], turns: [{ role: "user", content: "꾸민 답장 방향 보자", at: iso0(-120e3) }, { role: "assistant", content: "두 방향이 있어요\n```report\n" + JSON.stringify({ say: "꾸민 보고", decide: [{ kind: "work", q: "꾸민 어느 쪽으로 쓸까요?", pick: ["가", "나"] }] }) + "\n```\n```choices\n가\n나\n```", at: iso0(-60e3) }] },
  "ops.board/main": { version: 1, updatedAt: Date.now() - 30000, paused: false, acks: {}, caps: [], items: [op("d1", "어디에도 없는 일", { t: "어디에도 없는 일", kind: "security", why: "꾸민 보안 판단", next: "" }),
    op("w5", "따로 자막 달기", { t: "따로 자막 달기", kind: "work", why: "", next: "" }, { project: "다 프로젝트 따로", state: "running", href: "../pw/#t/" + encodeURIComponent("따로 자막 달기") })] } });

const chrome = await launch({ width: 1280, height: 900 });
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
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(HOME)}; window.confirm = function () { return true; };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w, h = w < 700 ? 844 : 900) { await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700 }); }
async function fresh() { await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150); await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100); }
async function hub(hash = "#work/talk") {
  await fresh(); await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await sleep(200);
  await waitFor(`document.querySelector(".th-app") && document.getElementById("th-list") && /어디에도 없는 일/.test(document.getElementById("th-list").textContent) && document.getElementById("th-room") && !/찾는 중/.test(document.getElementById("th-room").textContent)`, 12000, "업무 대화 화면");
  await sleep(250);
}
const click = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: "center" }); e.click(); return true; })()`);
const text = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const docs = () => ev(`Object.keys(window.__fakeDocs())`);
const ok = (c, m) => { if (!c) throw new Error(m); };
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs = [];
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
/* 일 번호(wk) — 목록 줄에서(거르기 「모두」면 보류 · 끝도) */
const wkOf = async (n, i = 0) => { await click('.th-f[data-f="all"]'); await sleep(200); return ev(`[...document.querySelectorAll("#th-list .th-row")].filter(r => !r.classList.contains("th-also") && r.querySelector(".th-t").textContent.trim() === ${JSON.stringify(n)}).map(r => r.getAttribute("data-wk"))[${i}]`); };
async function go(wk, doc) {
  await ev(`location.hash = "#work/talk/id/${wk}"`);
  await waitFor(`document.querySelector('#th-room .dept[data-dept-wk="${wk}"]')${doc ? ` && WT.cur() === ${JSON.stringify(doc)}` : ""}`, 8000, "방 " + wk + " " + (doc || ""));
  await sleep(200);
}
const sum = () => text("#th-room .dept-s");
async function deptOpen() { if (!(await ev(`!!document.querySelector("#th-room .dept-d[open]")`))) { await click("#th-room .dept-s"); } await waitFor(`document.querySelector("#th-room .dept-b").getClientRects().length`, 4000, "펼친 담당 칸"); await sleep(100); }
async function allOpen() { await deptOpen(); if (!(await ev(`!!document.querySelector("#th-room .dept-all[open]")`))) await click("#th-room .dept-all > summary"); await waitFor(`document.querySelector("#th-room .dept-list .chip").getClientRects().length`, 4000, "모든 부서"); }
const chip = to => click(`#th-room .dept-list [data-dept="pick"][data-to="${to}"]`);
const aiReqs = `Object.entries(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(([p, r]) => /^ai\\//.test(p) && r.data && Array.isArray(r.data.input)).map(([p, r]) => [p, r.data])`;
/* 보내고 그 요청의 첫 줄(규칙 글)을 돌려준다 — 가짜 AI 답이 올 때까지 */
async function send(msg) {
  await waitFor(`!WT.busy()`, 8000, "앞 답 끝");
  const before = (await ev(aiReqs)).map(x => x[0]);
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.focus(); ta.value = ${JSON.stringify(msg)}; ta.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("wt-go").click(); return 1; })()`);
  await waitFor(`${aiReqs}.length > ${before.length}`, 8000, "요청");
  const r = (await ev(aiReqs)).filter(x => !before.includes(x[0]))[0][1];
  await waitFor(`!WT.busy()`, 8000, "답 끝"); await sleep(150);
  return { rules: String(r.input[0].content || ""), all: JSON.stringify(r.input) };
}
const deptKeys = () => ev(`Object.keys(localStorage).filter(k => k.indexOf("brainy-dept:") === 0)`);
const newDocs = (a, b) => b.filter(k => !a.includes(k) && !/^(marks|ui|seen|use\.|ai\/|ai_out\/)/.test(k));

await test(1, "기본 분류 · 한 줄 접힘 · 입력 안 가림 · 다른 길(태스크 세부)", async () => {
  await size(1280); await hub();
  const wk = await wkOf("따로 콘텐츠 대본 쓰기"); await go(wk, "pw.talk/k10");
  const s = await sum(); ok(/✍️ 대본 · 기획/.test(s) && /개선 목표 안 정함/.test(s) && /바꾸기 ▾/.test(s), "한 줄: " + s);
  ok(!(await ev(`!!document.querySelector("#th-room .dept-d[open]")`)) && !(await ev(`[...document.querySelectorAll(".dept-list, .dept-b")].some(e => e.getClientRects().length)`)), "처음엔 접힘 · 모든 부서 안 보임");
  ok(await ev(`document.querySelector("#th-room .dept-s").getBoundingClientRect().height`) <= 50, "한 줄 높이");
  await ev(`document.getElementById("wt-in").scrollIntoView({ block: "center" })`); await sleep(100);
  ok(await ev(`(() => { const e = document.getElementById("wt-in"), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h === e || e.contains(h); })()`), "입력칸이 가려짐");
  /* 광고 실습 과 — 강의 · 광고 연결이 이름보다 먼저(실습방) · 연결 없는 일은 대화 칸이 없어 막대도 없음 */
  await go(await wkOf("광고 세트 만들기")); ok(/📘 광고 · 강의 실습/.test(await sum()), "광고 과 = 실습: " + await sum());
  await ev(`location.hash = "#work/talk/id/" + ${JSON.stringify(await wkOf("이름 틀린 프로젝트 일"))}`); await sleep(600);
  ok(!(await ev(`!!document.querySelector("#th-room .dept")`)), "연결 없는 일에 담당 칸");
  /* 다른 길 — 태스크 세부의 같은 칸에도 같은 한 줄 */
  await ev(`location.hash = "#work/tasks"`);
  await waitFor(`[...document.querySelectorAll('.tk.tk-c')].some(t => /따로 콘텐츠 대본 쓰기/.test(t.textContent))`, 6000, "태스크 목록");
  await ev(`(() => { const t = [...document.querySelectorAll('.tk.tk-c')].find(t => /따로 콘텐츠 대본 쓰기/.test(t.textContent)); if (!t.classList.contains("open")) t.querySelector(".tk-h").click(); return 1; })()`); await sleep(400);
  await ev(`(() => { const b = document.querySelector('.tk.tk-c.open .tt-h'); if (b && b.getAttribute("aria-expanded") !== "true") b.click(); return 1; })()`);
  await waitFor(`document.querySelector('.tk.tk-c.open .tt.on .dept[data-dept-wk="${wk}"] .dept-s')`, 6000, "세부 칸의 담당 줄");
  ok(/✍️ 대본 · 기획/.test(await text(".tk.tk-c.open .tt.on .dept-s")), "세부도 같은 분류");
  await shot("1-1280-closed");
});

await test(2, "제안 — 입력칸 말로 한 곳 · 다시 그리지 않음 · 모든 부서는 펼칠 때만", async () => {
  await size(1280); await hub();
  await go(await wkOf("따로 콘텐츠 대본 쓰기"), "pw.talk/k10"); await deptOpen();
  ok(!(await ev(`!!document.querySelector("#th-room .dept-list").getClientRects().length`)), "펼치기 전 모든 부서 목록이 보임");
  await ev(`document.getElementById("wt-in").__mark = 1`);
  for (const [say, want] of [["대본→자막", "자막"], ["조회값을 고쳐야 돼", "앱 · 자동화 개발"], ["광고 실습 중 문의 응대", "고객 응대 · 영업"]]) {
    await ev(`(() => { const t = document.getElementById("wt-in"); t.focus(); t.value = ${JSON.stringify(say)}; t.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`); await sleep(600);
    const g = await text("#th-room .dept-sugb"); ok(g.includes(want) && (g.match(/제안/g) || []).length === 1, say + " → " + g);
    ok(await ev(`document.getElementById("wt-in").__mark === 1 && document.getElementById("wt-in").value === ${JSON.stringify(say)} && document.activeElement.id === "wt-in"`), "입력칸을 다시 그림 · 글이 바뀜");
  }
  await ev(`(() => { const t = document.getElementById("wt-in"); t.value = "대본 고쳐야 돼"; t.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`); await sleep(600);
  ok(/지금 담당/.test(await text("#th-room .dept-sug")) && !(await ev(`!!document.querySelector("#th-room .dept-sugb")`)), "지금 담당이 맞으면 제안 단추 없음");
  await allOpen(); ok(await ev(`document.querySelectorAll("#th-room .dept-list .chip").length`) === 15, "모든 부서 15");
  ok(/원래/.test(await text('#th-room .dept-list [data-to="script"]')), "원래 담당 표시");
  ok((await deptKeys()).length === 0, "보기만으로 저장");
});

await test(3, "같은 일 전환 → 실제 요청 규칙 · 같은 대화 · 쓰던 글 · 원래 담당 복귀", async () => {
  await size(1280); await hub(); const before = await docs();
  const wk = await wkOf("따로 콘텐츠 대본 쓰기"); await go(wk, "pw.talk/k10");
  const base = await send("먼저 한 번");
  ok(/이 일에 쓰는 스킬: content-source/.test(base.rules) && !/\[담당 · 개선 목표/.test(base.rules), "처음 규칙: " + base.rules.slice(0, 300));
  await ev(`(() => { const t = document.getElementById("wt-in"); t.value = "쓰던 초안 그대로"; t.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`); await sleep(200);
  await allOpen(); await chip("dev"); await sleep(300);
  ok(/🛠 앱 · 자동화 개발/.test(await sum()) && /원래 ✍️/.test(await sum()), "전환 한 줄: " + await sum());
  ok(await ev(`document.querySelector("#th-room .th-who").innerText.includes("앱 · 자동화 개발")`),"담당 줄 전환");
  await click("#hm-org");
  ok(await ev(`/대본 · 기획[\\s\\S]*현재 담당[\\s\\S]*앱 · 자동화 개발/.test(document.querySelector(".tho-here").innerText)`),"조직도에서 원래 방과 현재 담당");
  await click('[data-tho="close"]');
  ok(await ev(`WT.cur()`) === "pw.talk/k10" && await ev(`document.getElementById("wt-in").value`) === "쓰던 초안 그대로", "같은 대화 · 쓰던 글");
  ok(!/발송|승인했|실행했|맡았/.test(await sum()), "확정 표시");
  ok(/에이전트가 실제로 맡아 돈 것은 아니에요/.test(await text("#th-room .dept-note")), "에이전트 미실행 안내");
  const k = await deptKeys(); ok(k.length === 1 && k[0] === "brainy-dept:" + wk, "이 일에만 저장: " + k);
  const sw = await send("이어서 해 줘");
  for (const re of [/지금 담당: 🛠 앱 · 자동화 개발/, /원래 담당: ✍️ 대본 · 기획/, /이 일에 쓰는 스킬: app-check, app-new, superpowers/, /자리: [^\n]*> 대본 · 기획 > 따로 콘텐츠 대본 쓰기 \(대화가 사는 원래 방/, /대본 · 기획\(원래 담당 · 계속 지킴\): 대본 컨펌은 콘텐츠 기획에서/, /공개 배포는 독립 검수 뒤에만/, /발송 · 중지 · 승인 · 자동 실행이 아니다/, /지우거나 덮지 않는다/, new RegExp(wk)])
    ok(re.test(sw.rules), "규칙에 없음 " + re + "\n" + sw.rules.slice(-1500));
  ok(!/이 일에 쓰는 스킬: content-source/.test(sw.rules), "원래 스킬 줄이 남아 충돌");
  /* 나머지 규칙은 그대로 — 바뀐 줄은 담당 맥락 · 전환 묶음뿐 */
  const kept = base.rules.split("\n").filter(l => l.trim() && !/^- (이 일에 쓰는 스킬|전문방 흐름|팀 지침|지킬 선|자리):/.test(l));
  const miss = kept.filter(l => !sw.rules.includes(l)); ok(!miss.length, "빠진 규칙 줄: " + miss.slice(0, 3).join(" / "));
  await deptOpen(); await click('#th-room [data-dept="back"]'); await sleep(300);
  ok(/✍️ 대본 · 기획/.test(await sum()) && !/원래/.test(await sum()), "원래 담당: " + await sum());
  ok((await deptKeys()).length === 0, "돌아오면 저장 지움");
  const bk = await send("다시 원래대로");
  ok(/이 일에 쓰는 스킬: content-source/.test(bk.rules) && !/\[담당 · 개선 목표/.test(bk.rules), "복귀 규칙");
  const d = (await ev(`window.__fakeDocs()["pw.talk/k10"]`)).data; ok(d.turns.filter(t => t.role === "user").length === 3, "한 대화에 이어짐: " + d.turns.length);
  ok(!newDocs(before, await docs()).filter(x => x !== "pw.talk/k10").length, "새 문서: " + newDocs(before, await docs()));
});

await test(4, "개선 목표 — 세부 → 상위 재검증 · 이번/반복 · 스킬(맥 확인 설치 표시) · 검수 기준", async () => {
  await size(1280); await hub();
  await go(await wkOf("따로 콘텐츠 대본 쓰기"), "pw.talk/k10"); await deptOpen();
  await click('#th-room [data-dept="level"][data-v="detail"]'); await sleep(250);
  const setF = async (f, v) => { await ev(`(() => { const e = document.querySelector('#th-room [data-dept-f="${f}"]'); e.focus(); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("change", { bubbles: true })); return 1; })()`); await sleep(150); };
  await setF("what", "문의 접수 누락 대조"); await setF("why", "주간 보고에서 문의가 빠짐"); await setF("check", "콘텐츠 기획에서 누락 0건 확인"); await setF("skill", "content-check");
  ok(/공통 · 설치됨/.test(await text('#th-room [data-dept-f="skill"]')) && !/설치 확인 안 함/.test(await text("#th-room .dept")), "스킬 표시 — 맥이 확인한 것 · 옛 「설치 확인 안 함」 없음");
  await click('#th-room [data-dept="mode"][data-v="repeat"]'); await sleep(250);
  ok(/세부 「문의 접수 누락 대조」 · 반복 개선/.test(await sum()), "한 줄: " + await sum());
  const a = await send("누락 대조 보자");
  for (const re of [/개선 목표: 세부\(작업 하나의 입력 · 판정 · 출력\) — 「문의 접수 누락 대조」/, /보완할 스킬 · 절차: content-check \(계정 공통으로 설치된 스킬 · 맥이 폴더 확인\)/, /왜: 주간 보고에서 문의가 빠짐/, /다음 검수 기준: 콘텐츠 기획에서 누락 0건 확인/, /반복 개선: .*직접 고치거나 설치 · 등록하지 않는다/, /원래 담당 그대로/]) ok(re.test(a.rules), "세부 규칙 " + re);
  await deptOpen(); await click('#th-room [data-dept="level"][data-v="up"]'); await sleep(250);
  ok(/상위/.test(await sum()) && /↺ 상위 재검증/.test(await sum()), "상위로: " + await sum());
  const b = await send("전체 흐름 다시 보자");
  ok(/상위 재검증: 방금 세부 「문의 접수 누락 대조」를 다뤘다/.test(b.rules) && /개선 목표: 상위\(전체 절차/.test(b.rules), "재검증 규칙");
  await deptOpen(); await click('#th-room [data-dept="redone"]'); await sleep(250); ok(!/재검증/.test(await sum()), "재검증 줄 지움");
  await click('#th-room [data-dept="mode"][data-v="once"]'); await sleep(250);
  const c = await send("이번만 고쳐");
  ok(/이번 수정: 이 태스크의 이번 결과에만/.test(c.rules) && !/상위 재검증/.test(c.rules), "이번 수정");
  await click('#th-room [data-dept="reset"]'); await sleep(250); ok(/개선 목표 안 정함/.test(await sum()) && !(await deptKeys()).length, "처음대로");
});

await test(5, "기존 방 먼저 · 후보 · 출발 일로 · 일 하나 범위 · 새로고침 유지", async () => {
  await size(1280); await hub(); const before = await docs();
  const o = await wkOf("따로 콘텐츠 대본 쓰기"), sub = await wkOf("따로 자막 달기");
  await go(o, "pw.talk/k10"); await allOpen(); await chip("subtitle"); await sleep(300);
  const pk = await ev(`[...document.querySelectorAll("#th-room .dept-pick > *")].map(e => e.textContent.trim())`);
  ok(/같은 프로젝트의 기존 일 「따로 자막 달기」/.test(pk[0]) && pk.some(x => /같은 일 — 이 대화에서/.test(x)) && pk.findIndex(x => /같은 일/.test(x)) > 0, "기존 방이 먼저: " + pk);
  ok((await deptKeys()).length === 0, "고르기만으로 바뀜");
  await click('#th-room .dept-pick a[data-dept="go"]'); await go(sub, "pw.talk/k20");
  ok(/🔤 자막/.test(await sum()) && !/원래/.test(await sum()), "다른 일은 제 분류: " + await sum());
  ok(/출발 일 「따로 콘텐츠 대본 쓰기」/.test(await text("#th-room .dept-ret")), "돌아가는 길");
  ok(!(await ev(`window.__fakeDocs()["pw.talk/k20"]`)), "대화 내용이 옮겨짐");
  await click("#th-room .dept-ret"); await go(o, "pw.talk/k10");
  ok(!(await ev(`!!document.querySelector("#th-room .dept-ret")`)), "출발 일에 돌아가기 링크");
  /* 문의 일은 둘 — 또렷하지 않아 후보만 · 같은 일이면 여기서 */
  await allOpen(); await chip("sales"); await sleep(300);
  ok(/후보만/.test(await text("#th-room .dept-pick")) && await ev(`document.querySelectorAll("#th-room .dept-cands a").length`) === 2 && !/기존 일 「/.test(await text("#th-room .dept-pick")), "후보 둘");
  await click('#th-room [data-dept="set"]'); await sleep(300);
  ok(/🤝 고객 응대 · 영업/.test(await sum()), "같은 일 전환: " + await sum());
  const k = await deptKeys(); ok(k.length === 1 && k[0] === "brainy-dept:" + o, "출발 일에만: " + k);
  await go(sub, "pw.talk/k20"); ok(/🔤 자막/.test(await sum()), "다른 일에 안 섞임");
  /* 같은 이름 · 다른 프로젝트 — 일 번호가 달라 남의 저장값을 안 읽음 */
  await ev(`localStorage.setItem("brainy-dept:" + ${JSON.stringify(o)}, JSON.stringify(Object.assign(JSON.parse(localStorage.getItem("brainy-dept:" + ${JSON.stringify(o)})), { proj: "가 프로젝트 큰 방향" })))`);
  await go(o, "pw.talk/k10"); await ev(`location.hash = "#work/talk/id/${sub}"`); await go(sub); await go(o, "pw.talk/k10");
  ok(/✍️ 대본 · 기획/.test(await sum()), "프로젝트가 다른 저장값을 씀: " + await sum());
  await deptOpen(); await allOpen(); await chip("sales"); await sleep(300); await click('#th-room [data-dept="set"]'); await sleep(300);
  await P.send("Page.reload"); await waitFor(`document.querySelector("#th-room .dept-s")`, 12000, "새로고침"); await sleep(300);
  ok(/🤝 고객 응대 · 영업/.test(await sum()), "새로고침 뒤 유지: " + await sum());
  ok(!newDocs(before, await docs()).length, "새 문서: " + newDocs(before, await docs()));
});

await test(6, "막힘 — 보류 · 동명이인 · 승인 대기 · 응답 중 · 연결 부족", async () => {
  await size(1280); await hub();
  /* 보류 — 저장값이 있어도 원래 담당 · 요청에 전환 줄 없음 */
  const h = await wkOf("하위 일 멈춤");
  await ev(`localStorage.setItem("brainy-dept:${h}", JSON.stringify({ v: 1, wk: "${h}", proj: "나 프로젝트 하위", title: "하위 일 멈춤", from: "general", to: "dev", level: "detail", mode: "repeat", what: "꾸민 목표" }))`);
  await go(h, "pw.talk/k12");
  ok(/원래 담당으로 둠/.test(await sum()) && !/🛠/.test(await sum()), "보류 한 줄: " + await sum());
  await deptOpen(); ok(/보류한 일/.test(await text("#th-room .dept-lock")) && await ev(`document.querySelector("#th-room .dept-goal").disabled`) && !(await ev(`!!document.querySelector("#th-room .dept-all")`)), "보류 막힘");
  const r = await send("보류 일에 한마디"); ok(!/\[담당 · 개선 목표/.test(r.rules), "보류 일 요청에 전환 줄");
  /* 동명이인 */
  await go(await wkOf("겹치는 이름 일")); await deptOpen(); ok(/같은 이름의 일이 다른 프로젝트에도/.test(await text("#th-room .dept-lock")), "동명이인: " + await text("#th-room .dept") + " | " + JSON.stringify(await ev(`[...document.querySelectorAll("#th-list .th-row")].filter(r => /겹치는/.test(r.textContent)).map(r => r.getAttribute("data-wk") + r.closest(".fold")?.textContent.slice(0,30))`)));
  /* 업무판 결정 건(승인 아님) — 막지 않고 정할 것만 알림 · 다음 작업용 담당 · 목표는 고를 수 있음 (2026-12-30 회귀) */
  await go(await wkOf("어디에도 없는 일"), "pw.talk/k9"); await deptOpen();
  ok(!(await ev(`!!document.querySelector("#th-room .dept-lock")`)) && /정할 것이 있어요 — 업무판 1건/.test(await text("#th-room .dept-info")) && !(await ev(`document.querySelector("#th-room .dept-goal").disabled`)) && !/결재/.test(await text("#th-room .dept")), "업무판 결정은 안 막음: " + await text("#th-room .dept-b"));
  /* 대화의 일반 정할 것(report decide + choices) — 안 막음 · 답하러 가기 */
  await go(await wkOf("라 정할 것 남은 일"), "pw.talk/k31"); await waitFor(`WT.cur() === "pw.talk/k31" && WT.turns().length === 2`, 6000, "k31 대화"); await deptOpen();
  ok(!(await ev(`!!document.querySelector("#th-room .dept-lock")`)) && /이 대화 1건/.test(await text("#th-room .dept-info")) && await ev(`!!document.querySelector('#th-room .dept-info [data-dept="card"]')`) && !(await ev(`document.querySelector("#th-room .dept-goal").disabled`)), "일반 정할 것은 안 막음: " + await text("#th-room .dept-b"));
  /* 진짜 승인 카드 — 바꾸기만 막음 · 카드로 가는 단추 */
  await go(await wkOf("라 승인 남은 일"), "pw.talk/k30"); await waitFor(`WT.cur() === "pw.talk/k30" && WT.turns().length === 2`, 6000, "k30 대화"); await deptOpen();
  ok(/이 대화에 승인 카드가 기다리는 중/.test(await text("#th-room .dept-lock")) && !/결재/.test(await text("#th-room .dept-lock")) && await ev(`document.querySelector("#th-room .dept-goal").disabled`) && !(await ev(`!!document.querySelector('#th-room [data-dept="pick"]')`)), "진짜 승인 막힘");
  await click('#th-room .dept-lock [data-dept="card"]'); await sleep(250);
  ok(!(await deptKeys()).includes("brainy-dept:" + await wkOf("라 승인 남은 일")) && /승인/.test(await ev(`(document.querySelector("#wt .wt-msgs") || {}).textContent || ""`)), "카드로 가기 — 저장 · 승인 안 함");
  /* 응답 중 — 누르는 순간 다시 보고 막음 */
  const o = await wkOf("따로 콘텐츠 대본 쓰기"); await go(o, "pw.talk/k10"); await deptOpen(); await allOpen();
  await ev(`localStorage.setItem("__ai_delay", "4000")`);
  await ev(`(() => { const ta = document.getElementById("wt-in"); ta.value = "느린 답"; ta.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("wt-go").click(); return 1; })()`);
  await waitFor(`WT.busy()`, 4000, "답하는 중"); const dbg = await ev(`JSON.stringify({ busy: WT.busy(), cur: WT.cur(), vis: !!document.querySelector('#th-room .dept-list [data-to="dev"]').getClientRects().length })`); await chip("dev"); await sleep(300);
  ok(!(await deptKeys()).includes("brainy-dept:" + o) && /✍️/.test(await sum()), "답하는 중에 바뀜 " + dbg);
  ok(/답하는 중/.test(await ev(`(document.getElementById("tt-toast") || {}).textContent || ""`)), "안내");
  await ev(`localStorage.setItem("__ai_delay", "300")`); await waitFor(`!WT.busy()`, 8000, "답 끝");
});

await test(7, "폭 1280 · 390 · 320 — 넘침 없음 · 누를 곳 44 · 입력 보임", async () => {
  for (const w of [1280, 390, 320]) {
    await size(w); await hub(); const o = await wkOf("따로 콘텐츠 대본 쓰기");
    await go(o, "pw.talk/k10");
    if (await ev(`document.querySelector(".th-app").getAttribute("data-pane") === "list"`)) { await click(".th-toroom"); await sleep(200); }
    const chk = async (lab) => {
      ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " " + lab + " 가로 넘침 " + await ev(`document.documentElement.scrollWidth`));
      const small = await ev(`[...document.querySelectorAll("#th-room .dept summary, #th-room .dept button, #th-room .dept a, #th-room .dept input, #th-room .dept select")].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden").map(e => [e.textContent.trim().slice(0, 16) || e.getAttribute("data-dept-f"), Math.round(e.getBoundingClientRect().height)]).filter(x => x[1] < 44)`);
      ok(!small.length, w + " " + lab + " 44 미만: " + JSON.stringify(small));
      const out = await ev(`(() => { const r = document.querySelector("#th-room .dept").getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; })()`); ok(!out, w + " 칸이 화면 밖");
    };
    ok(await ev(`document.querySelector("#th-room .dept-s").getBoundingClientRect().height`) <= 50, w + " 접힌 줄이 한 줄 아님");
    await chk("접힘");
    await deptOpen(); await allOpen(); await chip("subtitle"); await sleep(300); await chk("펼침");
    await shot(`7-${w}-open`);
    await ev(`document.getElementById("wt-in").scrollIntoView({ block: "center" })`); await sleep(150);
    ok(await ev(`(() => { const e = document.getElementById("wt-in"), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h === e || e.contains(h); })()`), w + " 펼쳐도 입력칸이 가려짐");
  }
  await size(1280);
});

await test(8, "광고 실습 과 — 실습 · 승인 규칙 그대로, 바뀐 것은 담당 줄뿐", async () => {
  await size(1280); await hub();
  const a = await wkOf("광고 세트 만들기"); await go(a);
  await waitFor(`/^ad\\.talk\\//.test(WT.cur() || "")`, 8000, "광고 과 대화"); const doc = await ev(`WT.cur()`);
  const base = await send("실습 이어서");
  await allOpen(); await chip("sales"); await sleep(300);
  if (await ev(`!!document.querySelector('#th-room [data-dept="set"]')`)) { await click('#th-room [data-dept="set"]'); await sleep(300); }
  ok(/🤝 고객 응대 · 영업/.test(await sum()) && await ev(`WT.cur()`) === doc, "같은 과 대화에서 전환");
  const sw = await send("문의 응대로 이어서");
  ok(/광고 · 강의 실습\(원래 담당 · 계속 지킴\): 실습은 사용자가 직접 한다/.test(sw.rules), "실습 선 유지");
  const kept = base.rules.split("\n").filter(l => l.trim() && !/^- (이 일에 쓰는 스킬|전문방 흐름|팀 지침|지킬 선|자리):/.test(l));
  const miss = kept.filter(l => !sw.rules.includes(l)); ok(!miss.length, "광고 실습 규칙 줄이 빠짐: " + miss.slice(0, 3).join(" / "));
  ok(/approve|승인/.test(sw.rules), "승인 블록 규칙");
});

await test(9, "맡긴 업무 상세의 같은 칸 — 같은 한 줄 · 고른 담당 그대로 · 업무판은 안 바뀜", async () => {
  await size(1280); await hub(); const sub = await wkOf("따로 자막 달기");
  await go(sub, "pw.talk/k20"); await allOpen(); await chip("dev"); await sleep(300); ok(/🛠 앱 · 자동화 개발/.test(await sum()), "업무 대화에서 전환");
  const board = JSON.stringify((await ev(`window.__fakeDocs()["ops.board/main"]`)).data);
  await ev(`location.hash = "#today/ops/w5"`); await waitFor(`document.querySelector("#ops-d-w5 .tt .tt-h")`, 10000, "업무 상세 대화 칸");
  await ev(`(() => { const b = document.querySelector("#ops-d-w5 .tt .tt-h"); if (b.getAttribute("aria-expanded") !== "true") b.click(); return 1; })()`);
  await waitFor(`document.querySelector('#ops-d-w5 .tt.on .dept[data-dept-wk="${sub}"] .dept-s') && WT.cur() === "pw.talk/k20"`, 8000, "업무 상세의 담당 줄");
  const s9 = await text("#ops-d-w5 .tt.on .dept-s"); ok(/🛠 앱 · 자동화 개발/.test(s9) && /원래 🔤/.test(s9), "같은 담당: " + s9);
  ok(JSON.stringify((await ev(`window.__fakeDocs()["ops.board/main"]`)).data) === board, "업무판이 바뀜");
  await shot("9-ops-detail");
});

await test(10, "새 스킬 만들기 · 합치기 추천 — 미리보기 뒤 고른 길만 · 있는 이름은 막음 · 후보 저장은 서버에서 다시 읽어 확인 · 입력칸엔 넣기만(보내지 않음)", async () => {
  await size(1280); await hub();
  const wk = await wkOf("따로 콘텐츠 대본 쓰기"); await go(wk, "pw.talk/k10"); await deptOpen();
  const K = `[data-skm-k="${wk}"]`;
  const fill = async o => { for (const [f, v] of Object.entries(o)) await ev(`(() => { const e = document.querySelector('#th-room [data-skm-f="${f}"]${K}'); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`); };
  await click("#th-room .skm-s"); await waitFor(`document.querySelector('#th-room [data-skm-f="name"]${K}').getClientRects().length`, 3000, "새 스킬 칸");
  ok(!(await ev(`!!document.querySelector('#th-room [data-skm="save"]')`)), "미리보기 전엔 저장 단추 없음");
  /* 이미 있는 스킬 이름 → 새로 만들지 않고 합치기로 */
  await fill({ name: "content-check", when: "꾸민 보고 때마다 문의가 빠짐", how: "꾸민 시트와 대조", check: "빠진 건 0" });
  await click(`#th-room [data-skm="prev"]${K}`); await sleep(150);
  ok(/이미 있는 스킬/.test(await text("#th-room .skm-msg.err")) && !(await ev(`!!document.querySelector('#th-room [data-skm="save"]')`)), "있는 이름 막음");
  /* 새 이름 → 미리보기 → 저장 전엔 아무 데도 안 씀 */
  await fill({ name: "inquiry-digest" }); await click(`#th-room [data-skm="prev"]${K}`); await sleep(150);
  ok(/아직 안 만듦/.test(await text("#th-room .skm-pv")) && /「넣어」 하기 전에는/.test(await text("#th-room .skm-pv")), "미리보기 글");
  const abil0 = await ev(`JSON.stringify((window.__fakeDocs()["marks/abil"] || {}).data || null)`);
  ok(!/inquiry-digest/.test(abil0), "미리보기만으로 저장 안 됨");
  const turns0 = await ev(`WT.turns().length`), ai0 = (await ev(aiReqs)).length;
  /* 입력칸에 요청 넣기 — 보내지 않음 */
  await click(`#th-room [data-skm="ask"]${K}`); await sleep(200);
  ok(/\[새 스킬 만들기 요청 — 초안 · 아직 안 만듦\]/.test(await ev(`document.getElementById("wt-in").value`)) && await ev(`WT.turns().length`) === turns0 && (await ev(aiReqs)).length === ai0, "입력칸에만");
  await ev(`(() => { const t = document.getElementById("wt-in"); t.value = ""; t.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  /* 🧩 후보 저장 — 기존 길(marks/abil) · 다시 읽어 확인 */
  await click(`#th-room [data-skm="save"]${K}`);
  await waitFor(`/저장 확인/.test((document.querySelector("#th-room .skm-msg") || {}).textContent || "")`, 6000, "저장 확인 글");
  const ab = await ev(`(window.__fakeDocs()["marks/abil"] || {}).data`), c = ab && ab.cands && ab.cands.filter(x => x.name === "inquiry-digest")[0];
  ok(c && c.kind === "skill" && c.st === "cand" && /반복: 꾸민 보고 때마다 문의가 빠짐/.test(c.memo) && /따로 콘텐츠 대본 쓰기/.test(c.memo), "후보 저장: " + JSON.stringify(c));
  ok(/아직 스킬 파일이 생기거나 켜진 건 아니에요/.test(await text("#th-room .skm-msg")) && await ev(`!!document.querySelector('#th-room .skm-msg a[href="#today/ops/skills/cand"]')`), "안내 · 후보 목록 길");
  /* 합치기 추천 — 이 대화에서 고침 신호 */
  await send("또 훅이 빠졌어 다시 써 줘"); await waitFor(`!WT.busy()`, 8000, "답 끝");
  await ev(`location.hash = "#work/talk"`); await sleep(300); await go(wk, "pw.talk/k10"); await deptOpen();
  ok(/기존 스킬에 합치기 추천/.test(await text("#th-room .skm-merge")) && /content-check/.test(await text("#th-room .skm-merge")) && /공통 · 설치됨/.test(await text("#th-room .skm-merge")) && /훅이 빠졌어/.test(await text("#th-room .skm-merge")), "합치기 카드: " + await text("#th-room .skm-merge"));
  const n1 = (await ev(aiReqs)).length;
  await click(`#th-room [data-skm="mergeask"]${K}`); await sleep(200);
  ok(/\[기존 스킬에 합치기 제안 요청 — 초안 · 아직 안 고침\]/.test(await ev(`document.getElementById("wt-in").value`)) && (await ev(aiReqs)).length === n1, "합치기 요청은 입력칸에만");
  /* 묻는 말 · 이번만은 추천 안 함 */
  await ev(`(() => { const t = document.getElementById("wt-in"); t.value = ""; t.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
  await send("왜 또 틀렸어?"); await send("이번만 다시 해 줘"); await waitFor(`!WT.busy()`, 8000, "답 끝");
  await ev(`location.hash = "#work/talk"`); await sleep(300); await go(wk, "pw.talk/k10"); await deptOpen();
  ok(/훅이 빠졌어/.test(await text("#th-room .skm-merge")) && !/왜 또/.test(await text("#th-room .skm-merge")), "질문 · 이번만은 근거로 안 씀");
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
