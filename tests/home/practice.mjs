#!/usr/bin/env node
/* 🎓 실습에서 지금 할 단계(2026-12-28) 화면 시험 — 꾸민 자료만, 서버는 가짜. 돌리기: python3 build.py && node tests/home/practice.mjs [번호]
   1 목록 · 이어진 태스크 없음 · 잠긴 과  2 강의 ▶ 진행 → 같은 대화 문서 · 멈춤 규칙  3 승인을 기다리면 진행이 아니라 답하기 · 승인 뒤에만 보냄
   4 화면이 닫힌 사이 끝난 답  5 광고 ▶ 진행 · 두 번 눌러도 한 번  6 대화를 못 읽으면 안 보냄  7 폰 390 넘침 · 44px */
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
const _sc = (key, o) => Object.assign({ key, title: key + " 제목", state: "컨펌 대기", week: TODAY, conf: "", work: "", concept: "가상 콘셉트" }, o);
const AP = "준비했어요\n```approve\n제목: 가상 예산 바꾸기\n하루 예산 · 1원 · 2원 · 가상 이유\n```", old = new Date(Date.now() - 36e5).toISOString();
const cell = (key, title, st) => ({ key, title, st, line: 1, req: [{ id: "r1", t: "가상 첫 요구" }], chk: [], out: [] });
const crs = (id, cells, tasks) => ({ id, name: id + " 가상 강의", map: "가상 지도.md", parts: [{ name: "P1", cells }], listen: [], tasks });
SEED["cr.data/main"] = { courses: [ crs("aa", [cell("s1", "이은 칸", "todo")], [{ name: "T-강의 실습 마치기 Part 3", status: "진행", path: "x.md", crit: [{ box: 0, cell: "s1", done: false, text: "가상 기준" }] }]), crs("bb", [cell("s2", "안 이은 칸", "todo")], []), crs("cc", [cell("s3", "승인 칸", "todo")], []), crs("dd", [cell("s4", "늦은 칸", "todo")], []) ] };
SEED["ad.data/main"] = { plan: { order: { channels: ["naver"] }, tracks: [{ id: "common", name: "가상 기반" }, { id: "naver", name: "네이버" }] }, tasks: [ { id: "C9", title: "T-가상 광고 실습 과", track: "common", status: "할일", exists: true, crit: [{ box: 0, t: "가상 광고 기준", done: false }] }, { id: "N9", title: "T-잠긴 가상 과", track: "naver", status: "할일", exists: true, crit: [] } ] };
SEED["pw.data/main"] = { updatedAt: "2026-12-28", projects: [], tasks: [{ key: "k9", name: "가상 광고 실습 과", ad: "C9", status: "할일", project: "", log: [], crit: [{ box: 0, t: "가상 광고 기준", done: false }] }] };
const hid = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }, D = (c, k) => `cr.talk/${c}-c${hid(k)}`;
SEED[D("cc", "s3")] = { at: old, turns: [{ role: "user", content: "진행", at: old }, { role: "assistant", content: AP, at: old }], past: [] };
SEED[D("dd", "s4")] = { at: old, turns: [{ role: "user", content: "진행", at: old }, { role: "assistant", content: "", at: old, wait: true, rid: "late1" }], past: [] };
SEED["ai_out/late1"] = { status: "끝", text: "다 했어요\n```report\n" + JSON.stringify({ say: "가상 끝", decide: [{ kind: "work", q: "가상으로 넣을까요?", pick: ["넣어", "아니"] }] }) + "\n```" };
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
const row = t => `[...document.querySelectorAll('.pr-it')].find(e => e.textContent.includes(${JSON.stringify(t)}))`, go1 = t => ev(`${row(t)}.querySelector('[data-act="prgo"]').click()`), rowT = t => ev(`${row(t)}.innerText`);
const reqs = () => ev(`Object.entries(window.__fakeDocs()).filter(([k]) => k.startsWith("ai/")).map(([k, v]) => JSON.stringify(v.data)).filter(x => x.includes("같이 하기 칸"))`);
let GO_N = 5; const open = async (fresh = true) => { await home("#today", fresh); await waitFor(`document.querySelectorAll(".pr-it").length >= 3`); await ev(`0`); await waitFor(`document.querySelectorAll('.pr-it [data-act="prgo"]:not([disabled])').length === ${GO_N}`, 8000, "단계 다섯"); };
await test(1, "목록 — 이어진 태스크, 없으면 없다고, 잠긴 과는 세지 않음", async () => {
  await open(); ok((await rowT("이은 칸")).includes("강의 실습 마치기 Part 3"), "이어진 태스크"); ok((await rowT("안 이은 칸")).includes("이어진 태스크 없음"), "없음 표시");
  const c = await text("#pr-card"); ok(!c.includes("잠긴 가상 과") && /앞 단계가 끝나야 하는 것 1/.test(c), "잠긴 과"); await click('[data-act="prmore"]'); ok(/N9 잠긴 가상 과/.test(await text(".pr-wait")) && /가상 기반」이 끝나면/.test(await text(".pr-wait")), "까닭"); ok(/단계 5/.test(c), "수");
  ok((await ev(`document.querySelectorAll('.pr-it')[0].textContent + document.querySelectorAll('.pr-it')[1].textContent`)).match(/내가 답할 차례/g).length === 2, "내 차례가 맨 앞"); await shot("pr-list");
});
await test(2, "강의 ▶ 진행 — 강의 실습과 같은 대화로 한 번 보냄", async () => {
  await open(); await go1("안 이은 칸"); await waitFor(`(window.__fakeDocs()["${D("bb", "s2")}"] || {}).data`, 8000, "대화 문서"); await sleep(1200);
  const d = await doc(D("bb", "s2")); ok(d.turns[0].content === "/course-practice bb 가상 강의 — 안 이은 칸 진행하자", d.turns[0].content); const q = await reqs(); ok(q.length === 1, "한 번만 " + q.length);
  ok(q[0].includes("「진행」이라는 말로 허락된 것이 아니다") && q[0].includes("이어진 태스크 없음(있다고 하지 말 것)"), "멈춤 규칙"); ok(await ev(`!!${row("안 이은 칸")}.querySelector("#wt")`), "그 자리 대화");
});
await test(3, "승인을 기다리면 진행이 아니라 답하기 — 승인을 눌러야 보냄", async () => {
  await open(); const t = await rowT("승인 칸"); ok(t.includes("승인할지 정하기 — 가상 예산 바꾸기") && t.includes("✋ 답하기"), t);
  await go1("승인 칸"); await waitFor(`document.querySelector("#wt .ad-ok button")`); await sleep(800); ok((await reqs()).length === 0, "저절로 안 보냄"); await shot("pr-approve");
  await ev(`document.querySelector('#wt .ad-ok .primary').click()`); await sleep(900); const q = await reqs(); ok(q.length === 1 && q[0].includes("승인 — 위 표대로"), "승인 뒤 한 번");
});
await test(4, "화면이 닫힌 사이 끝난 답 — 하는 중이 아니라 내 차례", async () => {
  await open(); const t = await rowT("늦은 칸"); ok(t.includes("가상으로 넣을까요?") && !t.includes("하는 중"), t); ok((await doc(D("dd", "s4"))).turns[1].wait === true, "보기만 할 때 대화를 고치지 않음");
  await go1("늦은 칸"); await waitFor(`/가상으로 넣을까요/.test(document.querySelector("#wt-msgs")?.textContent || "")`); ok((await reqs()).length === 0, "안 보냄");
});
await test(5, "광고 ▶ 진행 — 그 과의 대화로, 두 번 눌러도 한 번", async () => {
  await open(); await ev(`(() => { const b = ${row("C9")}.querySelector('[data-act="prgo"]'); b.click(); ${row("C9")}.querySelector('[data-act="prgo"]').click(); })()`); await waitFor(`(window.__fakeDocs()["ad.talk/C9"] || {}).data`); await sleep(1200);
  const q = await reqs(); ok(q.length === 1, "한 번 " + q.length); ok(q[0].includes("[「진행」이 허락하지 않는 것") && q[0].includes("[광고 실습 — 같이 하기 칸]"), "규칙");
});
await test(6, "대화를 못 읽으면 — 앞 답을 모르는 채로 보내지 않음", async () => {
  await home("#today"); await ev(`localStorage.setItem("__fail", JSON.stringify({ get: "cr.talk/" }))`);
  try { await open(false); await go1("안 이은 칸"); await sleep(3000); const n = (await reqs()).length; ok(n === 0, "안 보냄 " + n); ok(!(await doc(D("bb", "s2"))), "대화 문서 안 만듦"); } finally { await ev(`localStorage.removeItem("__fail")`); }
});
await test(8, "노트 · 단어장 후보 — AI 는 뽑기만, 창에서 누르기 전엔 아무것도 안 들어감", async () => {
  await open(); await go1("승인 칸"); await waitFor(`document.querySelector("#wt .ad-ok button")`);
  await ev(`window.__AI_REPLY = () => "[학습 노트 후보]\\n- 가상 배움 하나\\n- 가상 배움 둘\\n[단어장 후보]\\n- 가상말: 쉬운 꾸민 뜻"`);
  await ev(`[...document.querySelectorAll("#wt button")].find(b => b.textContent.includes("노트·단어장 후보")).click()`); await waitFor(`document.querySelector("#wt .tt-hand .ln-vbtn")`, 9000, "넣기 단추");
  ok(/학습 노트에 · 2개/.test(await text("#wt .tt-hand:has(.ln-vbtn)")) && /단어장에 · 1개/.test(await text("#wt .tt-hand:has(.ln-vbtn)")), await text("#wt .tt-hand:has(.ln-vbtn)"));
  const wrote = () => ev(`Object.keys(window.__fakeDocs()).filter(k => /^(vo\\.in|pl\\.edit)\\//.test(k)).length`); ok(await wrote() === 0, "저절로 들어감");
  await click("#wt .tt-hand .ln-vbtn"); await waitFor(`/가상말/.test(document.querySelector(".ln-vsheet")?.innerHTML || "")`, 4000, "고르기 창"); ok(await wrote() === 0, "창만 열었는데 들어감");
});
const many = n => `Object.keys(window.__fakeDocs()).filter(k => /^(cr|ad)\\.talk\\//.test(k)).filter(k => { const a = window.__fakeDocs()[k].data.turns.slice(-1)[0]; return a.wait && a.rid && a.rid !== "late1"; }).length === ${n}`;
await test(9, "같이 진행 — 한 번에 셋이 겹쳐 돌고, 답을 기다리는 것은 안 보냄 · 끝나면 각자 대화에 답", async () => {
  await open(); await ev(`localStorage.setItem("__ai_delay", "9000")`); ok(/3개 같이 진행/.test(await text(".pr-all")), await text(".pr-all")); await click(".pr-all"); await waitFor(many(3), 15000, "셋이 함께 도는 중");
  await waitFor(`/3개를 같이 시작했어요/.test(document.querySelector(".pr-now")?.textContent || "")`, 5000); ok(/하는 중 3/.test(await text(".pr-run")) && /내가 답할 것 2/.test(await text(".pr-mine")), await text("#pr-card")); await shot("pr-many");
  const q = await reqs(); ok(q.length === 3 && new Set(q).size === 3 && q.every(x => x.includes("다른 과정이나 태스크가 동시에") && x.includes("허락된 것이 아니다")), "요청 " + q.length);
  await waitFor(many(0), 20000, "셋 다 답 받음"); for (const k of [D("aa", "s1"), D("bb", "s2"), "ad.talk/C9"]) { const T = (await doc(k)).turns; ok(T.length === 2 && T[1].content && !T[1].err, k + JSON.stringify(T[1])); }
});
await test(10, "빼고 진행 · 과정 하나만 보기 · 차례 기다림 표시", async () => {
  await open(); await ev(`${row("C9")}.querySelector('[data-act="prpick"]').click()`); await sleep(200); ok(/2개 같이 진행/.test(await text(".pr-all")), "뺀 수"); await click('[data-act="prview"][data-v="bb"]'); ok(await ev(`document.querySelectorAll(".pr-it").length`) === 1 && /1개 진행/.test(await text(".pr-all")), "과정 하나");
  await click('[data-act="prview"][data-v=""]'); await ev(`window.__fakeRemoteSet("ai_out/late1", { status: "차례 기다림", text: "" })`); await ev(`localStorage.setItem("__ai_delay", "300")`);
  await click(".pr-all"); await waitFor(`/차례 기다리는 중/.test(document.querySelector(".pr-run")?.textContent || "")`, 15000, "차례 기다림"); ok((await reqs()).length === 2 && !(await doc("ad.talk/C9")), "뺀 것은 안 보냄");
});
await test(11, "답 고르기 — 한곳에서 누르면 대화 칸에 적히기만", async () => {
  await open(); await ev(`${row("늦은 칸")}.querySelector('[data-act="prans"]').click()`); await waitFor(`/가상으로 넣을까요\\? — 넣어/.test(document.querySelector("#wt-in")?.value || "")`, 6000, "칸에 적힘"); await sleep(500); ok((await reqs()).length === 0, "안 보냄");
});
await test(7, "폰 390 — 넘침 없음 · 단추 44px", async () => {
  await size(390, 844, true); try { await open(); await go1("승인 칸"); await sleep(900); ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), "넘침"); const s = await ev(`[...document.querySelectorAll('#pr-card button, #pr-card .hf-acts a')].filter(b => !b.closest('#wt') && b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim() + b.getBoundingClientRect().height)`); ok(!s.length, "작은 단추 " + s); await shot("pr-phone"); } finally { await size(1280, 900); }
});
await test(14, "강의 칸 안내와 대화에 같은 앱 링크는 한 개만", async () => {
  const name = "강의 실습 마치기 Part 3";
  await home("#work/tasks/" + encodeURIComponent(name));
  await waitFor(`document.querySelector(".tk-c.open .pr-step")?.textContent.includes("이은 칸") && document.querySelector(".tk-c.open .tk-chat .specialist")`, 8000, "강의 칸과 대화");
  const links = await ev(`[...document.querySelectorAll('.tk-c.open a[href*="course/#task/"]')].map(a=>[decodeURIComponent(a.hash),a.target])`);
  ok(links.length === 1 && links[0][0] === "#task/" + name && links[0][1] === "_blank", JSON.stringify(links));
});
/* 실습이 아닌 태스크도 같은 틀 — 자료를 더해 다시 연다(맨 끝에 돌린다) */
const pw = (key, name, crit, o) => Object.assign({ key, name, status: "할일", project: "가상 일", log: [], crit: crit.map((d, i) => ({ box: i, t: name + " 단계 " + (i + 1), done: !!d })) }, o), op = (n, flow) => ({ id: "t-" + n, title: flow.t, project: "가상 일", kind: "task", state: "review", step: "s", reason: "", href: "", rev: "r" + n, summary: "", text: "", updatedAt: 1, flow });
const MORE = { "pw.data/main": { ...SEED["pw.data/main"], tasks: [...SEED["pw.data/main"].tasks, pw("m1", "가상 앞 일", [1, 0, 0]), pw("m2", "가상 뒷일", [0]), pw("m3", "가상 만나는 일", [0])] },
  "ops.board/main": { version: 1, updatedAt: 1, paused: false, acks: {}, caps: [], items: [op(2, { t: "가상 뒷일", kind: "wait", why: "선행", next: "", needs: ["가상 앞 일"] }), op(3, { t: "가상 만나는 일", kind: "human", why: "만나는 단계", next: "", needs: ["동욱 직접"] })] },
  "snapshot/main": { ...SEED["snapshot/main"], tasks: [...((SEED["snapshot/main"] || {}).tasks || []), ...["가상 앞 일", "가상 뒷일", "가상 만나는 일"].map(title => ({ title, status: "할일", project: "가상 일", due: "", next: "", done: 0, total: 1 }))] } };
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `Object.assign(window.__SEED, ${JSON.stringify(MORE)});` });
await test(12, "모든 태스크 같은 틀 — 시작 · 기다림 · 내가 직접을 나누고, 같이 진행은 시작할 것만 · 답은 작업실 방에", async () => {
  GO_N = 7; await open(); await waitFor(`/가상 앞 일/.test(document.querySelector(".pr-go")?.textContent || "")`, 6000, "태스크 줄"); const go = await text(".pr-go"); ok(!/가상 뒷일|가상 만나는/.test(go) && /4개 같이 진행/.test(go), go);
  ok(/가상 만나는 일/.test(await text(".pr-self")) && /준비만 ▶ 시키기/.test(await text(".pr-self")), "내가 직접"); await click('[data-act="prmore"]'); await sleep(200); ok(/가상 뒷일.*「가상 앞 일」이 끝나면/.test(await text(".pr-wait")), await text(".pr-wait"));
  await click(".pr-all"); await waitFor(`/4개를 같이 시작했어요/.test(document.querySelector(".pr-now")?.textContent || "")`, 15000, "넷"); ok((await doc("pw.talk/m1")).turns[0].content.includes("가상 앞 일 단계 2"), "안 끝난 첫 단계부터"); ok(!(await doc("pw.talk/m2")) && !(await doc("pw.talk/m3")), "기다리는 것 · 내가 직접은 안 보냄");
});
const stepOf = n => `[...document.querySelectorAll(".pr-step")].filter(e => e.textContent.includes(${JSON.stringify(n)}))[0]`;
await test(13, "태스크 세부 — 끝난 · 지금 · 다음 단계와 기다리는 것", async () => {
  await home("#work/tasks/" + encodeURIComponent("가상 앞 일")); await waitFor(stepOf("지금 단계 2/3"), 8000, "단계"); const t = await ev(stepOf("지금 단계 2/3") + ".textContent"); ok(/끝난 단계 1개/.test(t) && /▶ 지금 단계 2\/3/.test(t) && /🔒 그다음 단계 1개/.test(t), t); ok(!(await doc("pw.talk/m1")), "보기만"); await click('[data-act="prstep"][data-k="가상 앞 일"]'); await waitFor(`((window.__fakeDocs()["pw.talk/m1"] || {}).data || {}).turns`, 8000, "보냄");
  await home("#work/tasks/" + encodeURIComponent("가상 뒷일")); await waitFor(`/기다리는 것: 「가상 앞 일」/.test((${stepOf("「가상 앞 일」")} || {}).textContent || "")`, 8000, "기다림"); ok(!(await ev(`!!document.querySelector('[data-act="prstep"][data-k="가상 뒷일"]')`)), "기다리면 단추 없음");
});
P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
