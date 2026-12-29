#!/usr/bin/env node
/* 🧵 원래 T3 대화 이어 열기 화면 시험 (2026-12-29 · 검수용) — 꾸민 자료 · 꾸민 T3 번호만, 서버는 가짜. 돌리기: python3 build.py && node tests/home/t3resume.mjs [drafts|check]
   drafts  홈 「🧵 T3」 칸이 실제로 만든 초안 글을 DRAFTS(파일)에 적는다 → 맥 시험(test_pw_t3.py)이 이 글로 가짜 T3 대화를 만든다
   check   맥 pw_app.export 가 꾸민 T3 로 낸 pw.data/main(PWDOC 파일 — 맥 QA qa_pw_t3.py 가 만든 것)의 t3 를 홈 자료에 얹고 — 1 이어 열기 단추 · 상태 · 순서 2 다른 일 번호 · 낡은 기록 · 뒤 요청
           3 누르기만으로 아무 문서도 안 생김 4 폭 1280 · 390(터치) · 320 넘침 없음 · 누를 곳 44
           5 맥이 그 실행을 확인 못 함(st unknown · runVerified/run 없음 · run 이 rn-+16진수 20자리가 아님 · 맥 확인 시각 없음) → 미확인 · 이어 열기 그대로
   (2026-12-29 개편 — 줄 대신 고른 일의 오른쪽 방에서 확인) */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "./fixtures.mjs";
import { SEED as PX_SEED } from "../px/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const MODE = process.argv[2] || "check";
const ONLY = process.argv[3] || "", ONLYS = ONLY.split(","), SHOTS = process.env.SHOTS || "";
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

/* ---------- 꾸민 자료 ---------- */
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const op = (id, title, flow, o) => Object.assign({ id, title, project: "", kind: "task", state: "review", step: "꾸민 단계", reason: "", href: "", rev: "r" + id, summary: "", text: "", updatedAt: Date.now() - 60000, flow }, o);
const HOME = Object.assign({}, HOME_SEED, {
  "ops.board/main": { version: 1, updatedAt: Date.now() - 30000, paused: false, acks: {}, caps: [], items: [
    op("d1", "어디에도 없는 일", { t: "어디에도 없는 일", kind: "security", why: "꾸민 보안 판단", next: "" }),
    op("o9", "업무판에만 있는 꾸민 일", { t: "업무판에만 있는 꾸민 일", kind: "work", why: "", next: "" }) ] }
});
const AD_TURNS = [
  { role: "user", content: "할 일: 꾸민 문의 기록표 칸 정하기", at: iso(-3600e3) },
  { role: "assistant", at: iso(-3590e3), content: "## 오늘 배운 것\n- 꾸민 전환은 목표 행동을 먼저 정한다\n## 실제 할 일\n- 꾸민 전환 이벤트 이름 확인하기\n## 반복할 업무 방식\n1. 새 캠페인 전 꾸민 체크리스트 확인\n```approve\n할 일: 승인 카드 안 줄\n```" }
];
const AD = Object.assign({}, PX_SEED, {
  "ad.talk/1-1": { at: iso(-3590e3), title: "대화", turns: AD_TURNS, past: [] },
  "pw.data/main": { updatedAt: iso(), projects: [], tasks: [{ key: "z1", name: "꾸민 문의 기록 체계", project: "꾸민 고객 응대", status: "할일", log: [] }] }
});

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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = location.pathname.indexOf("/home/") === 0 ? ${JSON.stringify(HOME)} : ${JSON.stringify(AD)}; window.confirm = function () { return true; };` });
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
async function adRoom() {
  await fresh(); await P.send("Page.navigate", { url: BASE + "/ad/index.html#book/1-1" });
  await waitFor(`document.querySelector("#wt .pwk") && WT.cur() === "1-1"`, 12000, "광고 실습 진행 칸의 🧭");
  await sleep(200);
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

const rowQ = n => `[...document.querySelectorAll("#th-list .th-row")].find(r => !r.classList.contains("th-also") && r.querySelector(".th-t").textContent === ${JSON.stringify(n)})`;
/* 2026-12-29 개편 — 줄을 누르면 오른쪽 방(#th-room)에 그 일의 단추 · 상태 줄 · 대화 */
async function pick(n) {
  await ev(`(() => { const r = ${rowQ(n)}; r.scrollIntoView({ block: "center" }); r.click(); return 1; })()`);
  await waitFor(`document.querySelector("#th-room .th-tt") && document.querySelector("#th-room .th-tt").textContent.trim() === ${JSON.stringify(n)}`, 6000, "고른 일 방: " + n);
  await sleep(200);
}
const ROOM = `document.getElementById("th-room")`;
const openAll = async () => { for (let i = 0; i < 40; i++) { const k = await ev(`(() => { const b = document.querySelector("#th-list .fold:not(.open) > .fhead"); if (!b) return 0; b.click(); return 1; })()`); if (!k) return; await sleep(60); } };

if (MODE === "drafts") {
  await test(0, "초안 글 뽑기 — 홈 「🧵 T3」 칸의 실제 t3code://new 글", async () => {
    await size(1280); await hub(); await openAll();
    const out = {};
    for (const n of ["광고 세트 만들기", "어디에도 없는 일"]) {
      await pick(n); await ev(`${ROOM}.querySelector('[data-act="t3open"]').click()`);
      await waitFor(`${ROOM}.querySelector('a[href^="t3code://new"]')`, 5000, n + " 초안 링크");
      out[n] = await ev(`new URL(${ROOM}.querySelector('a[href^="t3code://new"]').href).searchParams.get("prompt")`);
      ok(/^Brainy 홈에서 넘긴 일이에요\.\n\n일\(태스크\): T-/.test(out[n]), "초안 첫 줄: " + out[n].slice(0, 60));
      ok(/- 같은 일 번호: wk-[0-9a-f]{8} — /.test(out[n]), "같은 일 번호 없음");
      out[n + "#wk"] = await ev(`TALKHUB.handKey({ title: ${JSON.stringify(n)}, proj: ${n === "광고 세트 만들기" ? JSON.stringify("가 프로젝트 큰 방향") : '""'} })`);
    }
    if (!process.env.DRAFTS) throw new Error("DRAFTS(초안 글을 적을 새 파일)를 주세요");
    writeFileSync(process.env.DRAFTS, JSON.stringify(out, null, 1));
  });
} else {
  if (!process.env.PWDOC) throw new Error("PWDOC(맥 결과 문서 파일)를 주세요");
  const MAC = JSON.parse(readFileSync(process.env.PWDOC, "utf8"));
  const byName = Object.fromEntries((MAC.tasks || []).filter(x => x.t3).map(x => [x.name.normalize("NFC"), x.t3]));   /* 맥 파일 이름은 NFD 일 수 있다 */
  ok(byName["광고 세트 만들기"] && byName["어디에도 없는 일"], "맥 결과에 이음 둘이 없음: " + Object.keys(byName));
  const seedWith = (extra = {}, prio) => {
    const pw = JSON.parse(JSON.stringify(HOME_SEED["pw.data/main"]));
    pw.tasks.forEach(x => { const t3 = extra[x.name] || byName[x.name.normalize("NFC")]; if (t3) x.t3 = t3; });
    const S = Object.assign({}, HOME, { "pw.data/main": pw });
    if (prio) S["marks/prio"] = Object.assign({}, HOME_SEED["marks/prio"], prio);
    return P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = location.pathname.indexOf("/home/") === 0 ? ${JSON.stringify(S)} : window.__SEED;` });
  };
  const nowIso = () => new Date().toISOString();
  const RUN = { runVerified: true, run: "rn-00000000000000000fa1" };   /* 꾸민 실행 확인(맥이 보낸 초안의 그 실행을 확인했을 때만 붙는 값) */
  const roomOf = async n => { await pick(n); return ev(`(() => { const r = ${ROOM}; const bs = [...r.querySelectorAll(".th-go a, .th-go button")]; return { href: (r.querySelector("a[data-t3resume]") || {}).getAttribute?.("href"), n: r.querySelectorAll("a[data-t3resume]").length, order: bs.map(b => b.getAttribute("data-act") || (b.hasAttribute("data-t3resume") ? "resume" : "a")), st: (r.querySelector(".th-t3r") || {}).textContent || "" }; })()`); };
  await test(1, "이어 열기 — 맥이 이은 두 일에 원래 대화 단추 · 새 초안보다 앞 · 보낸 초안 기준 상태와 맥 확인 시각", async () => {
    await size(1280);
    await seedWith({ "광고 세트 만들기": Object.assign({}, byName["광고 세트 만들기"], RUN, { st: "end" }),
      "어디에도 없는 일": Object.assign({}, byName["어디에도 없는 일"], RUN, { st: "run", at: nowIso() }),
      "강의 실습 마치기 Part 3": Object.assign({}, byName["광고 세트 만들기"], RUN, { th: "thread-other-proj" }) });
    await hub(); await openAll();
    const a = await roomOf("광고 세트 만들기");
    ok(a.href === "t3code://threads/" + byName["광고 세트 만들기"].env + "/" + byName["광고 세트 만들기"].th && a.n === 1, "주소: " + a.href + " · " + a.n);
    ok(a.order.indexOf("resume") >= 0 && a.order.indexOf("resume") < a.order.indexOf("t3open"), "순서: " + a.order);
    ok(/보낸 초안 기준 실행이 끝났어요 — 승인 · 태스크 완료가 아니에요/.test(a.st) && /맥 확인 /.test(a.st), "상태 줄: " + a.st);
    const b = await roomOf("어디에도 없는 일");
    ok(/보낸 초안 기준 실행 중으로 보였어요/.test(b.st) && b.n === 1, "실행 중: " + b.st);
    await shot("t3r-1280");
    const c = await roomOf("강의 실습 마치기 Part 3");
    ok(!c.n && !c.st, "다른 일 번호인데 이음이 보임");
  });
  await test(5, "맥이 실행을 확인 못 함(st unknown · 확인 표시 없음 · 번호 모양 틀림) — 「실행 상태 미확인」 · 원래 대화 이어 열기는 그대로", async () => {
    await size(1280);
    for (const extra of [{ st: "unknown", runVerified: true, run: RUN.run }, { runVerified: undefined, run: undefined, st: "end" }, { runVerified: true, run: "run-fake-0000-0001", st: "end" }, { runVerified: true, run: RUN.run, st: "end", at: "" }]) {
      await seedWith({ "광고 세트 만들기": Object.assign({}, byName["광고 세트 만들기"], extra) }); await hub(); await openAll();
      const a = await roomOf("광고 세트 만들기");
      ok(/실행 상태 미확인/.test(a.st) && !/보낸 초안 기준|끝났어요|실행 중|멈췄/.test(a.st), JSON.stringify(extra) + " 상태 줄: " + a.st);
      ok(a.n === 1, JSON.stringify(extra) + " 이어 열기 단추가 사라짐");
    }
  });
  await test(2, "낡은 기록 · 홈에서 뒤에 또 요청 · 다른 대화 더 있음 — 단정하지 않는 말", async () => {
    await size(1280);
    const k = (HOME_SEED["pw.data/main"].tasks.find(x => x.name === "광고 세트 만들기") || {}).key;
    await seedWith({ "광고 세트 만들기": Object.assign({}, byName["광고 세트 만들기"], { runVerified: true, run: "rn-00000000000000000fa1", st: "run", at: "2026-12-01T09:00:00+09:00", more: 1 }) },
      { sent: { [k || "광고 세트 만들기"]: new Date(Date.parse(byName["광고 세트 만들기"].sent) + 3600e3).toISOString(), "광고 세트 만들기": new Date(Date.parse(byName["광고 세트 만들기"].sent) + 3600e3).toISOString() } });
    await hub(); await openAll();
    const s = (await roomOf("광고 세트 만들기")).st;
    ok(!/보였어요/.test(s) && /지금 상태는 T3에서 확인/.test(s), "낡은 실행 중을 단정: " + s);
    ok(/오래된 기록/.test(s) && /다른 원래 대화 1개/.test(s), "알림: " + s);
    ok(/그 요청의 결과로 보지 마세요/.test(s), "뒤 요청 알림: " + s);
  });
  await test(3, "누르기 — 원래 대화 주소만 열고 문서 · 맥 요청 · 보냄 없음", async () => {
    await size(1280); await seedWith(); await hub(); await openAll(); await pick("광고 세트 만들기");
    const before = await docs();
    const href = await ev(`(() => { let got = ""; const a = ${ROOM}.querySelector("a[data-t3resume]"); document.addEventListener("click", e => { if (e.target.closest("a[data-t3resume]")) { got = e.target.closest("a").href; e.preventDefault(); } }, { capture: true, once: true }); a.click(); return got; })()`);
    ok(/^t3code:\/\/threads\//.test(href), "누른 주소: " + href);
    await sleep(400);
    const made = (await docs()).filter(k => !before.includes(k) && !/^(ui|seen|use\.)/.test(k));
    ok(!made.length, "누르기만으로 생긴 문서: " + made);
  });
  await test(4, "폭 1280 · 390(터치) · 320 — 넘침 없음 · 누를 곳 44 · 터치는 단추 대신 안내", async () => {
    try {
      for (const w of [1280, 390, 320]) {
        await size(w); await seedWith(); await hub(); await openAll(); await sleep(200);
        if (w < 900) { await ev(`document.querySelector('#th-room [data-act="thpane"][data-v="list"]').click()`); await sleep(150); await openAll(); }
        await pick("광고 세트 만들기");
        ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 넘침 " + await ev(`document.documentElement.scrollWidth`));
        const small = await ev(`[...document.querySelectorAll('.th-app a[data-t3resume]')].filter(b => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map(b => Math.round(b.getBoundingClientRect().height))`);
        ok(!small.length, w + " 작은 단추 " + small.join(", "));
        const n = await ev(`document.querySelectorAll('#th-room a[data-t3resume]').length`);
        if (w < 700) ok(n === 0 && /맥 T3 앱에서 이어 열 수 있어요/.test(await text("#th-room")), w + " 터치인데 단추 " + n);
        else ok(n === 1, w + " 단추 " + n);
        await shot("t3r-" + w);
      }
    } finally { await size(1280); }
  });
}

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과")); console.log(`\n${results.length - bad.length}/${results.length} 통과`); process.exit(bad.length ? 1 : 0);
