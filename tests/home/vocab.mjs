#!/usr/bin/env node
/* Brainy 홈 학습 탭 「빠른 복습」 카드 — 단어 기록 · 고치기 · 삭제 · 시험 없이 단계 올리기 (2026-12-20 동욱 「여기서도 기록하고 고치고 삭제하고 단계 올리게」).
   조립한 home/index.html 을 머리 없는 Chrome 으로 연다. 서버(Supabase)만 가짜(tests/px/fake-supabase.js) · 꾸민 단어만 · 바깥 연결 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/home/vocab.mjs        (한 가지만: node tests/home/vocab.mjs 2)
   1 내가 올린 단어도 카드에 · 단계 읽음 · 도구 줄 · 옮긴 단어(move · cat)는 옮긴 단어장 · 분야에
   2 ▲ 올리기 — progress 그 단어만 · 이력 · 복습 간격 보존 · 걸러짐 · 다음 단어 · 두 번 누름 · 다른 곳에서 바뀜 · 읽은 뒤 바뀜(덮지 않음) · 저장 실패(화면 · 서버 그대로, 다시 누르면 한 단계만)
   3 ＋ 기록 — 서버 문서를 읽고 그 줄만 더함(홈이 못 본 줄 보존) · 지금 카드 · 겹침 막기 · 되돌리기 · 저장 실패 뒤 화면에 안 남고 다시 됨 · 이름 바꾼 내 단어의 옛 이름 다시 기록(id 겹침)
   4 ✏ 고치기 — 내가 올린 단어(바로) · 강의 표 단어(pl.edit 요청 · 이름 바꾸면 한 번 더 확인 · 기다림 · 맥 상태 대기/못 넣음) · 위키 단어(표시 안 남기고 단어장 대화 칸으로)
   5 🗑 삭제 — 한 번 더 묻기 · 취소 · 내가 올린 단어 지우기(학습 기록 남김) · 실패 뒤 그대로 · 되돌리기 제자리 · 볼트 단어는 표시 없이 단어장 삭제 검토로
   6 320 · 390 · 1280 — 넘침 0 · 터치 44px · 단어장 전체 보기에도 같은 도구 (화면 사진: SHOT=폴더)
   7 다시 열어도(받침이 colls 로 걸러 받기) 기록한 말 · 단계가 남고, 다른 기기에서 바꾼 단계 · 내 단어가 바로 보임
   8 넘겨받은 체화 단어장 — 그 단어를 펼치고 대화 칸에 글만 채움(보내기 · 볼트 반영 없음)
   10 61개 이상 — 4단계 개수 · aria-label · 다음에 체화할 것이 요약과 같은 목록 · 기록 · 승급 직후 · 다시 열어도
   9 다른 곳에서 바뀐 줄은 덮거나 지우지 않음(고치기 · 삭제 · 되돌리기) · 넘길 글을 못 받으면 단어장이 알림 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as BASE_SEED } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(",");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const W = (id, t, d, c, dom, lv, ep = "") => ({ id, t, d, c, dom, ep, lv, core: false });
const SEED = {
  ...BASE_SEED,
  "vocab/main": { copiedAt: "12/20 09:00", pairs: [], url: "vocab/", terms: [
    W("shoot-01", "예시 강의 말 가", "꾸민 뜻 가", "촬영", "학습 단어장", 1, "01-01-01"),
    W("shoot-02", "예시 강의 말 나", "꾸민 뜻 나", "촬영", "학습 단어장", 2, "01-01-02"),
    W("shoot-03", "예시 강의 말 다", "꾸민 뜻 다", "촬영", "학습 단어장", 3, "01-01-03"),
    W("audio-01", "예시 소리 말", "꾸민 소리 뜻", "오디오", "학습 단어장", 1, "01-02-01"),
    W("wk-001", "예시 개념 말", "꾸민 위키 뜻", "관계", "위키 개념", 1),
    W("wk-002", "옮긴 개념 말", "꾸민 옮긴 뜻", "관계", "위키 개념", 1)
  ] },
  /* 체화 단어장(넘겨받는 쪽)의 볼트 단어 — 같은 꾸민 단어 */
  "vo.data/main": { terms: [
    { id: "shoot-01", cat: "촬영", dom: "학습 단어장", term: "예시 강의 말 가", def: "꾸민 뜻 가", ep: "01-01-01" },
    { id: "shoot-02", cat: "촬영", dom: "학습 단어장", term: "예시 강의 말 나", def: "꾸민 뜻 나", ep: "01-01-02" },
    { id: "shoot-03", cat: "촬영", dom: "학습 단어장", term: "예시 강의 말 다", def: "꾸민 뜻 다", ep: "01-01-03" },
    { id: "audio-01", cat: "오디오", dom: "학습 단어장", term: "예시 소리 말", def: "꾸민 소리 뜻", ep: "01-02-01" },
    { id: "wk-001", cat: "관계", dom: "위키 개념", term: "예시 개념 말", def: "꾸민 위키 뜻", ep: "" },
    { id: "wk-002", cat: "관계", dom: "위키 개념", term: "옮긴 개념 말", def: "꾸민 옮긴 뜻", ep: "" }
  ], pairs: [] },
  "vo.marks/add": { items: [{ id: "u-mine1", term: "내가 올린 예시", def: "꾸민 내 뜻", cat: "촬영", dom: "학습 단어장", at: "2026-12-19", mine: true }], move: { "audio-01": "학습 단어장", "wk-002": "학습 단어장" }, cat: { "wk-002": "촬영" }, at: "2026-12-19T00:00:00Z" },
  "progress/u-mine1": { level: 2, term: "내가 올린 예시", cat: "촬영" },
  "progress/shoot-02": { level: 2, term: "예시 강의 말 나", cat: "촬영", history: [{ at: "2026-12-10T00:00:00Z", level: 2, how: "시험 통과: 뜻 보고 맞힘" }], srs: { box: 2, due: "2026-12-27", n: 4, lapses: 1, log: [{ at: "2026-12-10T00:00:00Z", r: "ok" }] }, seen: 4 }
};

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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` });
async function size(width, height, mobile = false) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: mobile }); }
await size(1280, 900);

const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function home(hash) {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  await P.send("Page.navigate", { url: BASE + "/home/index.html" + hash }); await sleep(200);
  await waitFor(`document.querySelector('#home-vquick [data-act="vqadd"]')`, 12000, "학습 탭 빠른 복습");
  await sleep(300);
}
const srv = (p, data) => ev(`(() => { window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}); return true; })()`);   /* 다른 기기에서 바꿈 + 실시간 알림 */
const failOn = (pre) => ev(`localStorage.setItem("__fail", JSON.stringify(${JSON.stringify(pre ? { upsert: pre } : {})})), true`);
const doc = (p) => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const q = (sel) => `document.querySelector('#home-vquick ${sel}')`;
const click = (sel) => ev(`(() => { const e = ${q(sel)}; if (!e || e.disabled) return false; e.click(); return true; })()`);
const term = () => ev(`(${q(".vq-term")} || {}).textContent || ""`);
const msg = () => ev(`(${q(".vq-msg")} || {}).textContent || ""`);
const type = (id, v) => ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); e.focus(); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
async function cat(name) { ok(await ev(`(() => { const b = [...document.querySelectorAll('#home-vquick [data-act="vcat"]')].find(x => x.dataset.v === ${JSON.stringify(name)}); if (!b) return false; b.click(); return true; })()`), "분야 칩 없음: " + name); await sleep(120); }
async function show(t) {   /* 그 단어가 나올 때까지 다음 단어 */
  for (let i = 0; i < 12; i++) { if (await term() === t) return; await click('[data-act="vnext"]'); await sleep(80); }
  throw new Error("카드에 안 나옴: " + t);
}
const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };

await test(1, "내가 올린 단어도 카드에 · 단계는 학습 기록에서 · 도구 줄 · 옮긴 단어는 옮긴 단어장 · 분야에", async () => {
  await home("#wiki");
  ok(/7개/.test(await ev(`document.querySelector('#home-vquick').closest('section').querySelector('.progress-row .small').textContent`)), "단어 수에 내가 올린 단어가 안 셈");
  await cat("촬영");
  await show("내가 올린 예시");
  await waitFor(`/2 만남/.test(${q(".pill")}.textContent)`, 4000, "내가 올린 단어 단계(progress) 읽음");
  const tools = await ev(`[...document.querySelectorAll('#home-vquick .vq-tools .btn')].map(b => b.textContent.trim())`);
  ok(JSON.stringify(tools) === JSON.stringify(["▲ 3 소화 올리기", "✏ 고치기", "🗑 삭제", "＋ 단어 기록"]), "도구 줄: " + JSON.stringify(tools));
  await show("옮긴 개념 말");   /* 위키 개념 → 학습 단어장 › 촬영 (단어장 「후보 넣기」 move · cat) */
  ok(/촬영/.test(await ev(`${q(".pill")}.textContent`)), "옮긴 분야가 안 보임");
  const wikiN = await ev(`(() => { const b = [...document.querySelectorAll('#home-vquick [data-act="vdom"]')].find(x => x.dataset.v === "위키 개념"); return b ? b.textContent : ""; })()`);
  ok(/위키 개념 1/.test(wikiN), "옮긴 단어가 원래 단어장에도 셈: " + wikiN);
});

await test(2, "▲ 올리기 — 그 단어 progress 만 · 이력 · 복습 간격 보존 · 걸러져 빠짐 · 다음 단어 · 두 번 누름 · 다른 곳에서 바뀜 · 읽은 뒤 바뀜 · 저장 실패", async () => {
  await home("#wiki");
  await cat("촬영");
  await show("예시 강의 말 나");
  const n0 = +(await ev(`${q(".progress-row .num")}.textContent.split("/")[1]`));
  await ev(`(() => { const b = ${q('[data-act="vqup"]')}; b.click(); b.click(); const c = ${q('[data-act="vqup"]')}; if (c) c.click(); return true; })()`);   /* 세 번 빠르게 */
  await waitFor(`(window.__fakeDocs()["progress/shoot-02"] || {}).data?.level === 3`, 4000, "③ 저장");
  await waitFor(`/올렸어요/.test(${q(".vq-msg")}?.textContent || "")`, 3000, "올렸어요 알림");
  await sleep(300);
  const p = await doc("progress/shoot-02");
  ok(p.history.length === 2 && /바로 올림 \(시험 없이\) · Brainy 홈/.test(p.history[1].how) && p.srs.box === 2 && p.srs.n === 4 && p.srs.log.length === 1 && p.seen === 4 && p.fuzzy === false, "기록: " + JSON.stringify(p));
  const others = await ev(`Object.entries(window.__fakeDocs()).filter(([k, v]) => k.startsWith("progress/") && k !== "progress/shoot-02" && (v.data.level || 1) > ({ "progress/u-mine1": 2 }[k] || 1)).map(([k]) => k)`);
  ok(!others.length, "두 번 눌러 다른 단어까지 올라감: " + JSON.stringify(others));
  ok(await term() !== "예시 강의 말 나", "다음 단어로 안 감");
  const n1 = +(await ev(`${q(".progress-row .num")}.textContent.split("/")[1]`));
  ok(n1 === n0 - 1, `③ 이 된 단어가 낯섦·만남 묶음에서 안 빠짐 ${n0} → ${n1}`);
  /* 다른 곳(단어장 앱)에서 이미 올린 단어 — 실시간 알림을 못 받은 채 눌러도 쓰지 않고 알려 줌 */
  await ev(`(() => { const db = JSON.parse(localStorage.__fakedb); db["progress/shoot-01"] = { data: { level: 2, history: [{ at: "x", level: 2, how: "단어장" }] }, updated_at: new Date().toISOString() }; localStorage.__fakedb = JSON.stringify(db); return true; })()`);
  await show("예시 강의 말 가"); await sleep(650);
  await click('[data-act="vqup"]');
  await waitFor(`/이미 2 만남/.test(${q(".vq-msg")}?.textContent || "")`, 4000, "다른 곳에서 바뀜 알림");
  const p1 = await doc("progress/shoot-01");
  ok(p1.level === 2 && p1.history.length === 1, "다른 곳에서 바뀐 단어를 또 올림: " + JSON.stringify(p1));
  /* 읽은 뒤 저장 전에 다른 기기가 바꿈(복습 간격) — 덮지 않고 알림 */
  await show("내가 올린 예시"); await sleep(650);
  await ev(`(() => { const r0 = window.BRAINY.read; window.BRAINY.read = function (p) { return r0(p).then(function (x) { window.BRAINY.read = r0; window.__fakeRemoteSet(p, Object.assign({}, x.data, { srs: { box: 3, by: "다른 기기" } })); return x; }); }; return true; })()`);
  await click('[data-act="vqup"]');
  await waitFor(`/방금 바뀌어 올리지 않았어요/.test(${q(".vq-msg")}?.textContent || "")`, 4000, "읽은 뒤 바뀜 알림");
  const pm = await doc("progress/u-mine1");
  ok(pm.level === 2 && pm.srs?.by === "다른 기기" && !pm.history, "다른 기기 값을 덮음: " + JSON.stringify(pm));
  ok(await term() === "내가 올린 예시", "실패했는데 다음 카드로 감");
  /* 저장 실패 — 서버 · 화면 단계 그대로, 다음 카드로 안 감, 다시 누르면 한 단계만 */
  await failOn("progress/"); await sleep(650);
  await click('[data-act="vqup"]');
  await waitFor(`/못 올렸어요/.test(${q(".vq-msg")}?.textContent || "")`, 4000, "실패 알림");
  ok((await doc("progress/u-mine1")).level === 2, "실패했는데 저장 단계가 바뀜");
  ok(await term() === "내가 올린 예시" && /2 만남/.test(await ev(`${q(".pill")}.textContent`)), "실패했는데 화면이 바뀜");
  await failOn(""); await sleep(650);
  await click('[data-act="vqup"]');
  await waitFor(`(window.__fakeDocs()["progress/u-mine1"] || {}).data?.level === 3`, 4000, "다시 눌러 ③");
  await sleep(400);
  ok((await doc("progress/u-mine1")).level === 3, "다시 눌렀더니 두 단계 건너뜀");
});

await test(3, "＋ 기록 — 서버 문서를 읽고 그 줄만 더함 · 지금 카드 · 겹침 막기 · 되돌리기 · 저장 실패 뒤 다시 · 이름 바꾼 내 단어의 옛 이름", async () => {
  await home("#wiki");
  await cat("촬영");
  /* 홈이 아직 못 본 줄(다른 기기에서 방금 올림) — 홈 저장이 덮으면 안 된다 */
  await ev(`(() => { const db = JSON.parse(localStorage.__fakedb); db["vo.marks/add"].data.items.push({ id: "u-other", term: "다른 기기 단어", def: "꾸민", cat: "스킬", dom: "스킬", mine: true }); localStorage.__fakedb = JSON.stringify(db); return true; })()`);
  await click('[data-act="vqadd"]');
  await waitFor(`document.getElementById("vq-term") && document.activeElement.id === "vq-term"`, 3000, "단어 칸 초점");
  ok(/학습 단어장 › 촬영/.test(await ev(`${q(".vq-form")}.textContent`)), "넣을 곳 안내");
  await type("vq-term", "예시 강의 말 가"); await type("vq-def", "겹침");
  await click('[data-act="vqsave"]');
  await waitFor(`/이미 있는 단어/.test(${q(".vq-form")}.textContent)`, 3000, "겹침 막기");
  /* 저장 실패 — 화면에 가짜로 안 남고, 고치지 않고 다시 누르면 된다 */
  await failOn("vo.marks/");
  await type("vq-term", "새로 적은 예시 말"); await type("vq-def", "꾸민 새 뜻");
  await click('[data-act="vqsave"]');
  await waitFor(`/저장을 못 했어요/.test(${q(".vq-form")}?.textContent || "")`, 4000, "실패 알림");
  ok(!(await ev(`(window.__fakeDocs()["vo.marks/add"].data.items || []).some(x => x.term === "새로 적은 예시 말")`)) && !(await ev(`/7개/.test(document.querySelector('#home-vquick').closest('section').querySelector('.progress-row .small').textContent) === false`)), "실패했는데 서버 · 화면에 남음");
  await failOn("");
  await ev(`document.getElementById("vq-term").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })), true`);
  await waitFor(`(window.__fakeDocs()["vo.marks/add"].data.items || []).some(x => x.term === "새로 적은 예시 말")`, 4000, "다시 눌러 저장");
  const a = await doc("vo.marks/add");
  const nw = a.items.find(x => x.term === "새로 적은 예시 말");
  ok(a.items.length === 3 && a.items.some(x => x.id === "u-other") && a.items.some(x => x.id === "u-mine1") && a.move["audio-01"] === "학습 단어장" && a.cat["wk-002"] === "촬영", "다른 줄 · 옮김 보존: " + JSON.stringify(a));
  ok(nw.dom === "학습 단어장" && nw.cat === "촬영" && nw.def === "꾸민 새 뜻" && /^u-/.test(nw.id) && nw.mine === true, "줄 모양(단어장 붙여 넣기와 같게): " + JSON.stringify(nw));
  await waitFor(`${q(".vq-term")}?.textContent === "새로 적은 예시 말"`, 3000, "지금 카드가 새 단어");
  ok(!(await ev(`document.getElementById("vq-term")`)), "입력 칸이 안 닫힘");
  /* 이름 바꾼 뒤 옛 이름으로 다시 기록 — 같은 id 가 되지 않게(바꾼 줄 · 그 학습 기록은 그대로) */
  const oldId = nw.id;
  await srv("progress/" + oldId, { level: 2, term: "새로 적은 예시 말" });
  await click('[data-act="vqedit"]'); await waitFor(`document.getElementById("vq-term")`, 3000, "고치기 칸");
  await type("vq-term", "이름 바꾼 예시 말"); await click('[data-act="vqsave"]');
  await waitFor(`(window.__fakeDocs()["vo.marks/add"].data.items || []).some(x => x.term === "이름 바꾼 예시 말")`, 4000, "이름 바꿈 저장");
  await click('[data-act="vqadd"]'); await waitFor(`document.getElementById("vq-term")`, 3000, "기록 칸");
  await type("vq-term", "새로 적은 예시 말"); await click('[data-act="vqsave"]');
  await waitFor(`(window.__fakeDocs()["vo.marks/add"].data.items || []).filter(x => /예시 말$/.test(x.term)).length === 2`, 4000, "옛 이름 다시 기록");
  const b = await doc("vo.marks/add"), ids = b.items.map(x => x.id);
  ok(new Set(ids).size === ids.length && b.items.find(x => x.term === "이름 바꾼 예시 말").id === oldId && b.items.find(x => x.term === "새로 적은 예시 말").id === oldId + "-2", "id 겹침: " + JSON.stringify(b.items));
  ok((await doc("progress/" + oldId)).level === 2, "바꾼 단어의 학습 기록이 바뀜");
  await click('[data-act="vqundo"]');
  await waitFor(`(window.__fakeDocs()["vo.marks/add"].data.items || []).filter(x => /예시 말$/.test(x.term)).length === 1`, 4000, "되돌리기");
  ok((await doc("vo.marks/add")).items.length === 3, "되돌리기가 다른 줄까지 지움");
});

await test(4, "✏ 고치기 — 내가 올린 단어는 바로 · 강의 표 단어는 볼트 요청(이름 바꿈 확인 · 맥 상태) · 위키 단어는 단어장 대화 칸으로", async () => {
  await home("#wiki");
  await cat("촬영");
  await show("내가 올린 예시");
  await click('[data-act="vqedit"]');
  await waitFor(`document.getElementById("vq-term")?.value === "내가 올린 예시" && document.getElementById("vq-def").value === "꾸민 내 뜻"`, 3000, "지금 값이 채워짐");
  await type("vq-def", "고친 내 뜻");
  await click('[data-act="vqsave"]');
  await waitFor(`(window.__fakeDocs()["vo.marks/add"].data.items || []).find(x => x.id === "u-mine1")?.def === "고친 내 뜻"`, 4000, "고침 저장");
  await waitFor(`/고쳤어요/.test(${q(".vq-msg")}?.textContent || "")`, 3000, "알림");
  await click('[data-act="vqundo"]');
  await waitFor(`(window.__fakeDocs()["vo.marks/add"].data.items || []).find(x => x.id === "u-mine1")?.def === "꾸민 내 뜻"`, 4000, "되돌리기");
  /* 강의 표 단어 — 이름을 바꾸면 ①부터라는 안내 · 한 번 더 눌러야 보냄 */
  await show("예시 강의 말 가");
  await click('[data-act="vqedit"]');
  await waitFor(`document.getElementById("vq-def")`, 3000, "편집 칸");
  ok(/볼트 표/.test(await ev(`${q(".vq-form")}.textContent`)) && /① 낯섦부터/.test(await ev(`${q(".vq-form")}.textContent`)), "볼트 반영 · 이름 바꿈 안내");
  await type("vq-term", "바꾼 강의 말"); await type("vq-def", "고친 강의 뜻");
  await click('[data-act="vqsave"]');
  await waitFor(`/한 번 더 눌러/.test(${q(".vq-form")}?.textContent || "") && /이름 바꿔 보내기/.test(${q('[data-act="vqsave"]')}.textContent)`, 3000, "이름 바꿈 확인");
  ok(!(await doc("pl.edit/vo-shoot-01")), "확인 전에 보냄");
  await click('[data-act="vqsave"]');
  await waitFor(`(window.__fakeDocs()["pl.edit/vo-shoot-01"] || {}).data?.status === "올림"`, 4000, "pl.edit 요청");
  const r = await doc("pl.edit/vo-shoot-01");
  ok(r.kind === "vocab-table" && r.term === "예시 강의 말 가" && r.def === "꾸민 뜻 가" && r.ep === "01-01-01" && r.rows.length === 1 && r.rows[0].term === "바꾼 강의 말" && r.rows[0].def === "고친 강의 뜻", "요청 모양: " + JSON.stringify(r));
  await waitFor(`/맥 반영 대기 중/.test(${q(".vq-feed")}?.textContent || "")`, 3000, "맥 상태 · 대기");
  await click('[data-act="vqedit"]');
  await waitFor(`${q('[data-act="vqsave"]')}?.disabled && /지난 요청 · 맥 반영 대기 중/.test(${q(".vq-form")}.textContent)`, 3000, "기다리는 동안 저장 잠김");
  await click('[data-act="vqcancel"]');
  await srv("pl.edit/vo-shoot-01", { ...r, status: "못 넣음", err: "꾸민 이유: 표 칸이 모자람" });
  await waitFor(`/못 넣었어요 — 꾸민 이유: 표 칸이 모자람/.test(${q(".vq-feed")}?.textContent || "")`, 3000, "맥 상태 · 못 넣음과 이유");
  /* 위키 개념 단어 — 표시를 남기지 않고 단어장 대화 칸으로 */
  await ev(`(() => { const b = [...document.querySelectorAll('#home-vquick [data-act="vdom"]')].find(x => x.dataset.v === "위키 개념"); b.click(); return true; })()`); await sleep(150);
  ok(await term() === "예시 개념 말", "위키 개념 카드");
  await click('[data-act="vqedit"]');
  await waitFor(`document.activeElement?.id === "vq-note"`, 3000, "고칠 점 칸");
  ok(/확인한 뒤에만/.test(await ev(`${q(".vq-form")}.textContent`)) && !(await ev(q('[data-act="vqsave"]'))), "넘김 안내 · 저장 단추 없음");
  await type("vq-note", "예시를 쉬운 말로");
  /* 새 탭으로(2026-12-28) — 홈은 그대로, 적은 글은 새 탭으로만 따라간다. 새 탭 자리는 빈 쪽으로 바꿔 본다 */
  await ev(`(() => { const ro = window.open; window.open = (u) => { window.__u = u; window.__w = ro.call(window, "/__blank", "_blank"); return window.__w; }; return true; })()`);
  await P.send("Runtime.evaluate", { expression: `document.querySelector('[data-act="vqgo"]').click()`, userGesture: true });   /* 사람이 누른 것으로 — 아니면 브라우저가 새 탭을 막는다 */ await sleep(600);
  ok(await ev(`location.pathname.startsWith("/home/") && /vocab/.test(window.__u || "") && !!window.__w`), "새 탭 · 홈 그대로");
  ok(await ev(`/쉬운 말로/.test(window.__w.sessionStorage.getItem("vo-fix-note") || "") && sessionStorage.getItem("vo-fix-note") === null`), "글이 새 탭으로");
  /* 새 탭이 막히면 예전처럼 이 화면에서 */
  await ev(`(() => { window.__w.close(); window.open = () => null; return true; })()`);
  await click('[data-act="vqgo"]');
  await waitFor(`location.pathname.startsWith("/vocab/")`, 6000, "체화 단어장으로");
  await waitFor(`document.querySelector('[data-vf-in="wk-001"]')`, 12000, "그 단어 대화 칸");
  ok(/예시를 쉬운 말로/.test(await ev(`document.querySelector('[data-vf-in="wk-001"]').value`)) && /컨펌/.test(await ev(`document.querySelector('[data-vf-in="wk-001"]').value`)), "대화 칸 글");
  ok(!/fix=/.test(await ev(`location.search`)), "주소에 넘김 값이 남음(새로고침 때 또 열림)");
  /* 적은 글은 주소(공개 호스팅 요청 기록)에 실리지 않고 같은 탭 sessionStorage 로 한 번만 — 읽은 뒤 지움 */
  const navUrl = await ev(`decodeURIComponent(performance.getEntriesByType("navigation")[0]?.name || location.href)`);
  ok(!/쉬운 말로|note=/.test(navUrl) && /[?&]n=1/.test(navUrl), "글이 주소에 실림: " + navUrl);
  ok(await ev(`sessionStorage.getItem("vo-fix-note") === null`), "넘긴 글이 sessionStorage 에 남음");
  const f = await doc("progress/wk-001");
  ok(!f || (!f.fix && !f.req), "표시가 남음: " + JSON.stringify(f));
  const ais = await ev(`Object.entries(window.__fakeDocs()).filter(([k, v]) => k.startsWith("ai/") && /예시 개념 말|wk-001|쉬운 말로/.test(JSON.stringify(v.data))).map(([k, v]) => k + ":" + JSON.stringify(v.data).slice(0, 300))`);
  ok(!ais.length, "보내기 전에 이 단어 AI 요청이 감: " + JSON.stringify(ais));
});

await test(5, "🗑 삭제 — 한 번 더 묻기 · 취소 · 내가 올린 단어 지우기(학습 기록 남김) · 실패 뒤 그대로 · 되돌리기 제자리 · 볼트 단어는 단어장 삭제 검토로", async () => {
  await home("#wiki");
  await cat("촬영");
  await show("내가 올린 예시");
  await click('[data-act="vqdel"]');
  await waitFor(`${q(".vq-confirm")} && document.activeElement?.dataset.act === "vqdelno"`, 3000, "묻기 · 취소에 초점");
  await click('[data-act="vqdelno"]');
  ok(!(await ev(q(".vq-confirm"))) && (await doc("vo.marks/add")).items.length === 1, "취소했는데 지움");
  /* 실패 — 카드 · 서버 그대로, 다시 하면 된다 */
  await failOn("vo.marks/");
  await click('[data-act="vqdel"]'); await click('[data-act="vqdelok"]');
  await waitFor(`/지우지 못 했어요/.test(${q(".vq-msg")}?.textContent || "")`, 4000, "실패 알림");
  ok(await term() === "내가 올린 예시" && (await doc("vo.marks/add")).items.length === 1, "실패했는데 카드 · 서버가 바뀜");
  await failOn("");
  await click('[data-act="vqdel"]'); await click('[data-act="vqdelok"]');
  await waitFor(`!(window.__fakeDocs()["vo.marks/add"].data.items || []).length`, 4000, "지움");
  ok((await doc("progress/u-mine1")).level === 2, "학습 기록까지 지움");
  ok(await term() !== "내가 올린 예시", "지운 단어가 카드에 남음");
  await click('[data-act="vqundo"]');
  await waitFor(`(window.__fakeDocs()["vo.marks/add"].data.items || [])[0]?.id === "u-mine1"`, 4000, "되돌리기 제자리");
  /* 볼트(강의) 단어 — 여기서 지우지도 표시하지도 않고 단어장 삭제 검토로 */
  await show("예시 강의 말 가");
  await click('[data-act="vqdel"]');
  ok(/확인을 누른 뒤에만 지워요/.test(await ev(`${q(".vq-confirm")}.textContent`)) && !(await ev(q('[data-act="vqdelok"]'))), "볼트 단어 안내");
  await ev(`(() => { window.open = () => null; return true; })()`);
  await click('[data-act="vqgo"]');
  await waitFor(`location.pathname.startsWith("/vocab/")`, 6000, "체화 단어장으로");
  await waitFor(`document.querySelector('[data-vf-in="shoot-01"]')`, 12000, "그 단어 대화 칸");
  ok(/삭제할지 검토해 줘/.test(await ev(`document.querySelector('[data-vf-in="shoot-01"]').value`)), "삭제 검토 글");
  const p = await doc("progress/shoot-01");
  ok(!p || (!p.fix && !p.req), "삭제 표시가 남음: " + JSON.stringify(p));
});

await test(6, "320 · 390 · 1280 — 넘침 0 · 터치 44px · 단어장 전체 보기에도 같은 도구", async () => {
  for (const [w, mob] of [[390, true], [320, true], [1280, false]]) {
    await size(w, 844, mob);
    await home("#wiki");
    await click('[data-act="vqadd"]'); await sleep(120);
    const r = await ev(`(() => {
      const small = [...document.querySelectorAll('#home-vquick .vq-tools .btn, #home-vquick .vq-form .btn, #home-vquick .vq-in')].filter(b => b.getBoundingClientRect().height < (${mob} ? 44 : 36)).map(b => (b.textContent || b.id).trim() + ":" + Math.round(b.getBoundingClientRect().height));
      const box = document.querySelector('#home-vquick').getBoundingClientRect();
      return { over: document.documentElement.scrollWidth - innerWidth, small, right: Math.round(box.right - innerWidth) };
    })()`);
    ok(r.over <= 0 && r.right <= 0 && !r.small.length, `${w}px: ` + JSON.stringify(r));
    if (process.env.SHOT) {
      mkdirSync(process.env.SHOT, { recursive: true });
      await ev(`document.getElementById("home-vquick").scrollIntoView({ block: "start" }), true`); await sleep(150);
      writeFileSync(join(process.env.SHOT, `home-vquick-${w}.png`), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    }
  }
  await size(1280, 900);
  await click('[data-act="vqcancel"]');
  await ev(`(() => { const b = [...document.querySelectorAll('[data-act="wview"]')].find(x => x.dataset.v === "vocab"); b.click(); return true; })()`);
  await waitFor(`document.querySelector('#home-vquick.vq-sec [data-act="vqup"]')`, 3000, "단어장 전체 보기의 도구");
});

await test(7, "다시 열어도 기록한 말 · 단계가 남고(받침이 colls 로 걸러 받음), 다른 기기에서 바꾼 단계 · 내 단어가 바로 보임", async () => {
  await home("#wiki");
  await cat("촬영");
  await click('[data-act="vqadd"]'); await waitFor(`document.getElementById("vq-term")`, 3000, "기록 칸");
  await type("vq-term", "다시 열어도 남는 말"); await click('[data-act="vqsave"]');
  await waitFor(`${q(".vq-term")}?.textContent === "다시 열어도 남는 말"`, 4000, "기록");
  /* 다시 열기 — 화면 사본(IndexedDB)을 지우고 서버에서만 받는다 */
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  await P.send("Page.navigate", { url: BASE + "/home/index.html#wiki" });
  await waitFor(`document.querySelector('#home-vquick [data-act="vqadd"]')`, 12000, "다시 연 학습 탭"); await sleep(300);
  await cat("촬영");
  await show("다시 열어도 남는 말");
  await show("내가 올린 예시");
  await waitFor(`/2 만남/.test(${q(".pill")}.textContent)`, 4000, "다시 열어도 단계");
  /* 다른 기기 — 단계 · 내 단어 */
  await srv("progress/u-mine1", { level: 3, term: "내가 올린 예시" });
  await waitFor(`${q(".vq-term")}?.textContent !== "내가 올린 예시" || /3 소화/.test(${q(".pill")}.textContent)`, 4000, "다른 기기 단계");
  const add = await doc("vo.marks/add");
  await srv("vo.marks/add", { ...add, items: add.items.concat([{ id: "u-far", term: "다른 기기에서 적은 말", def: "꾸민", cat: "촬영", dom: "학습 단어장", mine: true }]) });
  await show("다른 기기에서 적은 말");
  ok(await ev(`(window.BRAINY_APP.colls || []).includes("progress") && window.BRAINY_APP.colls.includes("vo.marks")`), "홈 colls");
});

await test(8, "단어장 ▲(빠른 복습) — 저장 실패면 올렸어요 · 다음 카드 없이 그대로, 다시 누르면 한 단계만", async () => {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  await P.send("Page.navigate", { url: BASE + "/vocab/index.html#home" });
  await waitFor(`typeof S !== "undefined" && document.querySelector('#vo-quick [data-act="qup"]') && mode === "db"`, 12000, "단어장 빠른 복습");
  await sleep(400);
  const a = await ev(`document.querySelector('#vo-quick [data-act="qup"]').dataset.id`), L = await ev(`lv(${JSON.stringify(a)})`);
  await failOn("progress/");
  await ev(`document.querySelector('#vo-quick [data-act="qup"]').click(), true`);
  await waitFor(`/못 올렸어요/.test(document.querySelector("#toast")?.textContent || "")`, 4000, "실패 알림");
  ok(await ev(`lv(${JSON.stringify(a)}) === ${L} && document.querySelector('#vo-quick [data-act="qup"]').dataset.id === ${JSON.stringify(a)}`), "실패했는데 단계 · 카드가 바뀜");
  ok(((await doc("progress/" + a)) || { level: 1 }).level === L, "실패했는데 서버가 바뀜");
  await failOn(""); await sleep(650);
  await ev(`document.querySelector('#vo-quick [data-act="qup"]').click(), true`);
  await waitFor(`(window.__fakeDocs()["progress/${a}"] || {}).data?.level === ${L + 1}`, 4000, "다시 눌러 저장");
  await sleep(300);
  ok((await doc("progress/" + a)).level === L + 1 && await ev(`lv(${JSON.stringify(a)}) === ${L + 1}`), "두 단계 건너뜀");
});

await test(9, "다른 곳에서 바뀐 줄은 덮거나 지우지 않음(고치기 · 삭제 · 되돌리기) · 넘길 글을 못 받으면 단어장이 알림", async () => {
  await home("#wiki");
  await cat("촬영");
  /* 고치기 — 편집 칸을 연 뒤 서버의 그 줄이 바뀜(이 화면은 아직 모름) → 저장하지 않고 알림 */
  const quiet = (fn) => ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); (${fn})(d); localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);   /* 실시간 알림 없이 서버만 바꿈 */
  await show("내가 올린 예시");
  await click('[data-act="vqedit"]'); await waitFor(`document.getElementById("vq-def")`, 3000, "편집 칸");
  await quiet(`d => { d["vo.marks/add"].data.items.find(x => x.id === "u-mine1").def = "다른 기기가 고친 뜻"; }`);
  await type("vq-def", "내가 고치려던 뜻"); await click('[data-act="vqsave"]');
  await waitFor(`/먼저 바꿨어요/.test(${q(".vq-form")}?.textContent || "")`, 4000, "바뀜 알림");
  ok((await doc("vo.marks/add")).items.find(x => x.id === "u-mine1").def === "다른 기기가 고친 뜻", "남이 고친 뜻을 덮음");
  await click('[data-act="vqcancel"]');
  /* 되돌리기 — 내가 고친 뒤 다른 곳에서 또 바꾸면 되돌리지 않음 */
  await srv("vo.marks/add", await doc("vo.marks/add"));   /* 화면을 서버와 맞춤 */
  await show("내가 올린 예시");
  await click('[data-act="vqedit"]'); await waitFor(`document.getElementById("vq-def")`, 3000, "편집 칸");
  await type("vq-def", "내가 고친 뜻"); await click('[data-act="vqsave"]');
  await waitFor(`/고쳤어요/.test(${q(".vq-msg")}?.textContent || "")`, 4000, "고침");
  await quiet(`d => { d["vo.marks/add"].data.items.find(x => x.id === "u-mine1").def = "그 뒤 다른 기기 뜻"; }`);
  await click('[data-act="vqundo"]');
  await waitFor(`/먼저 바꿨어요/.test(${q(".vq-msg")}?.textContent || "")`, 4000, "되돌리기 막음");
  ok((await doc("vo.marks/add")).items.find(x => x.id === "u-mine1").def === "그 뒤 다른 기기 뜻", "되돌리기가 남의 고침을 덮음");
  /* 삭제 — 묻는 사이 서버의 이름이 바뀜 → 지우지 않음 */
  await srv("vo.marks/add", await doc("vo.marks/add"));
  await show("내가 올린 예시");
  await click('[data-act="vqdel"]');
  await quiet(`d => { d["vo.marks/add"].data.items.find(x => x.id === "u-mine1").term = "다른 기기가 바꾼 이름"; }`);
  await click('[data-act="vqdelok"]');
  await waitFor(`/먼저 바꿨어요/.test(${q(".vq-msg")}?.textContent || "")`, 4000, "삭제 막음");
  ok((await doc("vo.marks/add")).items.some(x => x.id === "u-mine1" && x.term === "다른 기기가 바꾼 이름"), "남이 바꾼 줄을 지움");
  /* 넘길 글이 있다고 했는데(n=1) 못 받음 — 단어장이 직접 적으라고 알림 · 대화 칸은 빈 채로 */
  await P.send("Page.navigate", { url: BASE + "/vocab/index.html?fix=wk-001&do=edit&n=1#list" });
  await waitFor(`document.querySelector('[data-vf-in="wk-001"]')`, 12000, "그 단어 대화 칸");
  await waitFor(`/받지 못했어요/.test(document.body.innerText)`, 4000, "대화 칸의 못 받음 안내");
  ok(!(await ev(`document.querySelector('[data-vf-in="wk-001"]').value`)), "못 받았는데 대화 칸에 글");
});

await test(10, "61개 이상 — 4단계 개수 · aria-label · 다음에 체화할 것이 요약과 같은 목록(내가 올린 말 포함) · 기록 · 승급 직후 · 다시 열어도", async () => {
  await home("#wiki");
  /* 맥에서 온 단어는 ① 둘(체화할 단어) 뿐, 내가 올린 말 70개는 모두 ③ — 실제 재현 */
  await srv("vocab/main", { copiedAt: "12/21 09:00", pairs: [], url: "vocab/", terms: [
    { ...W("shoot-01", "예시 강의 말 가", "꾸민 뜻 가", "촬영", "학습 단어장", 1, "01-01-01"), core: true },
    { ...W("shoot-02", "예시 강의 말 나", "꾸민 뜻 나", "촬영", "학습 단어장", 1, "01-01-02"), core: true }] });
  const items = Array.from({ length: 70 }, (_, i) => ({ id: "u-bulk" + i, term: "직접 올린 말 " + i, def: "꾸민", cat: "촬영", dom: "학습 단어장", mine: true }));
  await srv("vo.marks/add", { items, move: {}, cat: {} });
  for (let i = 0; i < 70; i++) await srv("progress/u-bulk" + i, { level: 3, term: "직접 올린 말 " + i, cat: "촬영" });
  const flow = () => ev(`(() => { const f = document.querySelector('.lvflow'); return f ? { n: [...f.querySelectorAll('.lv .num')].map(e => +e.textContent), a: f.getAttribute("aria-label"), nx: (document.querySelector('.vnext') || {}).textContent || "", sum: f.closest('section').querySelector('.progress-row .small').textContent } : null; })()`);
  const same = (f, n, why) => {
    ok(f && JSON.stringify(f.n) === JSON.stringify(n), why + " 표시 " + JSON.stringify(f && f.n) + " ≠ " + JSON.stringify(n));
    ok(/^낯섦 \d+개, 만남 \d+개, 소화 \d+개, 실행 \d+개$/.test(f.a) && f.a.match(/\d+/g).join() === n.join(), why + " aria-label: " + f.a);
    const tot = n.reduce((a, b) => a + b, 0), hi = n[2] + n[3];
    ok(f.sum.includes(tot + "개") && f.sum.includes("소화 이상 " + hi + "개"), why + " 요약 글 " + f.sum);
  };
  await waitFor(`document.querySelector('.lvflow .num') && document.querySelector('.progress-row .small').textContent.includes("72개")`, 8000, "72개 요약");
  await waitFor(`[...document.querySelectorAll('.lvflow .lv .num')][2].textContent === "70"`, 8000, "70개 단계까지 다 읽음");   /* 모아 그리기(2027-01-01) — 말 수가 먼저, 단계가 뒤에 그려진다 */
  let f = await flow(); same(f, [1, 1, 70, 0], "처음");
  ok(f.nx.includes("예시 강의 말 가") && f.nx.includes("예시 강의 말 나"), "다음에 체화할 것: " + f.nx);
  /* ＋ 기록 — ① 하나 더 */
  await click('[data-act="vqadd"]'); await waitFor(`document.getElementById("vq-term")`, 3000, "기록 칸");
  await type("vq-term", "예순한 번째 이후 말"); await click('[data-act="vqsave"]');
  await waitFor(`document.querySelector('.progress-row .small').textContent.includes("73개")`, 4000, "기록 뒤 73개");
  same(await flow(), [2, 1, 70, 0], "기록 직후");
  /* ▲ 바로 올리기 — 예시 강의 말 가 ① → ② → ③ */
  await show("예시 강의 말 가");
  await click('[data-act="vqup"]');
  await waitFor(`document.querySelectorAll('.lvflow .num')[1].textContent === "2"`, 4000, "② 승급 반영");
  same(await flow(), [1, 2, 70, 0], "승급 직후");
  await sleep(700);
  await show("예시 강의 말 가");
  await click('[data-act="vqup"]');
  await waitFor(`document.querySelectorAll('.lvflow .num')[2].textContent === "71"`, 4000, "③ 승급 반영");
  f = await flow(); same(f, [1, 1, 71, 0], "③ 승급 직후");
  ok(!f.nx.includes("예시 강의 말 가") && f.nx.includes("예시 강의 말 나"), "③ 이 된 말이 다음에 체화할 것에 남음: " + f.nx);
  /* 다시 열어도(서버에서만 받음) 같은 개수 */
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  await P.send("Page.navigate", { url: BASE + "/home/index.html#wiki" });
  await waitFor(`document.querySelector('#home-vquick [data-act="vqadd"]') && document.querySelectorAll('.lvflow .num')[2]?.textContent === "71"`, 12000, "다시 연 학습 탭 개수");
  f = await flow(); same(f, [1, 1, 71, 0], "다시 열기");
  ok(f.nx.includes("예시 강의 말 나") && !f.nx.includes("예시 강의 말 가"), "다시 열기 뒤 다음에 체화할 것: " + f.nx);
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
