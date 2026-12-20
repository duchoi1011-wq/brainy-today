#!/usr/bin/env node
/* Brainy 홈 학습 탭 「빠른 복습」 카드 — 단어 기록 · 고치기 · 삭제 · 시험 없이 단계 올리기 (2026-12-20 동욱 「여기서도 기록하고 고치고 삭제하고 단계 올리게」).
   조립한 home/index.html 을 머리 없는 Chrome 으로 연다. 서버(Supabase)만 가짜(tests/px/fake-supabase.js) · 꾸민 단어만 · 바깥 연결 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/home/vocab.mjs        (한 가지만: node tests/home/vocab.mjs 2)
   1 내가 올린 단어도 카드에 · 단계 읽음 · 도구 줄  2 ▲ 올리기 — progress 그 단어만 · 이력 · 복습 간격 보존 · 걸러짐 · 다음 단어 · 두 번 누름 · 다른 곳에서 바뀜 · 저장 실패 되돌림
   3 ＋ 기록 — 서버 문서를 읽고 그 줄만 더함(홈이 못 본 줄 보존) · 지금 카드 · 겹침 막기 · 되돌리기
   4 ✏ 고치기 — 내가 올린 단어(바로) · 강의 표 단어(pl.edit 요청 · 기다림) · 위키 단어(고칠 점 표시 · 되돌리기)
   5 🗑 삭제 — 한 번 더 묻기 · 취소 · 내가 올린 단어 지우기(학습 기록 남김) · 되돌리기 제자리 · 볼트 단어는 삭제 요청
   6 320 · 390 · 1280 — 넘침 0 · 터치 44px · 단어장 전체 보기에도 같은 도구 (화면 사진: SHOT=폴더) */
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
    W("wk-001", "예시 개념 말", "꾸민 위키 뜻", "관계", "위키 개념", 1)
  ] },
  "vo.marks/add": { items: [{ id: "u-mine1", term: "내가 올린 예시", def: "꾸민 내 뜻", cat: "촬영", dom: "학습 단어장", at: "2026-12-19", mine: true }], move: { "audio-01": "학습 단어장" }, cat: {}, at: "2026-12-19T00:00:00Z" },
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

await test(1, "내가 올린 단어도 카드에 · 단계는 학습 기록에서 · 도구 줄(올리기 · 고치기 · 삭제 · 기록)", async () => {
  await home("#wiki");
  ok(/6개/.test(await ev(`document.querySelector('#home-vquick').closest('section').querySelector('.progress-row .small').textContent`)), "단어 수에 내가 올린 단어가 안 셈");
  await cat("촬영");
  await show("내가 올린 예시");
  await waitFor(`/2 만남/.test(${q(".pill")}.textContent)`, 4000, "내가 올린 단어 단계(progress) 읽음");
  const tools = await ev(`[...document.querySelectorAll('#home-vquick .vq-tools .btn')].map(b => b.textContent.trim())`);
  ok(JSON.stringify(tools) === JSON.stringify(["▲ 3 소화 올리기", "✏ 고치기", "🗑 삭제", "＋ 단어 기록"]), "도구 줄: " + JSON.stringify(tools));
});

await test(2, "▲ 올리기 — 그 단어 progress 만 · 이력 · 복습 간격 보존 · 걸러져 빠짐 · 다음 단어 · 두 번 누름 · 다른 곳에서 바뀜 · 저장 실패 되돌림", async () => {
  await home("#wiki");
  await cat("촬영");
  await show("예시 강의 말 나");
  const n0 = +(await ev(`${q(".progress-row .num")}.textContent.split("/")[1]`));
  await ev(`(() => { const b = ${q('[data-act="vqup"]')}; b.click(); b.click(); const c = ${q('[data-act="vqup"]')}; if (c) c.click(); return true; })()`);   /* 세 번 빠르게 */
  await waitFor(`(window.__fakeDocs()["progress/shoot-02"] || {}).data?.level === 3`, 4000, "③ 저장");
  await sleep(300);
  const p = await doc("progress/shoot-02");
  ok(p.history.length === 2 && /바로 올림 \(시험 없이\) · Brainy 홈/.test(p.history[1].how) && p.srs.box === 2 && p.srs.n === 4 && p.srs.log.length === 1 && p.seen === 4 && p.fuzzy === false, "기록: " + JSON.stringify(p));
  const others = await ev(`Object.entries(window.__fakeDocs()).filter(([k, v]) => k.startsWith("progress/") && k !== "progress/shoot-02" && (v.data.level || 1) > ({ "progress/u-mine1": 2 }[k] || 1)).map(([k]) => k)`);
  ok(!others.length, "두 번 눌러 다른 단어까지 올라감: " + JSON.stringify(others));
  ok(await term() !== "예시 강의 말 나", "다음 단어로 안 감");
  const n1 = +(await ev(`${q(".progress-row .num")}.textContent.split("/")[1]`));
  ok(n1 === n0 - 1, `③ 이 된 단어가 낯섦·만남 묶음에서 안 빠짐 ${n0} → ${n1}`);
  ok(/3 소화/.test(await msg()), "알림: " + await msg());
  /* 다른 곳(단어장 앱)에서 이미 올린 단어 — 쓰지 않고 알려 줌 */
  await ev(`(() => { const db = JSON.parse(localStorage.__fakedb); db["progress/shoot-01"] = { data: { level: 2, history: [{ at: "x", level: 2, how: "단어장" }] }, updated_at: new Date().toISOString() }; localStorage.__fakedb = JSON.stringify(db); return true; })()`);
  await show("예시 강의 말 가"); await sleep(650);
  await click('[data-act="vqup"]');
  await waitFor(`/이미 2 만남/.test(${q(".vq-msg")}?.textContent || "")`, 4000, "다른 곳에서 바뀜 알림");
  const p1 = await doc("progress/shoot-01");
  ok(p1.level === 2 && p1.history.length === 1, "다른 곳에서 바뀐 단어를 또 올림: " + JSON.stringify(p1));
  /* 저장 실패 — 단계 그대로 · 화면도 되돌림 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "progress/" })), true`);
  await show("내가 올린 예시"); await sleep(650);
  await click('[data-act="vqup"]');
  await waitFor(`/못 올렸어요/.test(${q(".vq-msg")}?.textContent || "")`, 4000, "실패 알림");
  ok((await doc("progress/u-mine1")).level === 2, "실패했는데 저장 단계가 바뀜");
  await show("내가 올린 예시");
  ok(/2 만남/.test(await ev(`${q(".pill")}.textContent`)), "실패했는데 화면 단계가 그대로 올라가 있음");
  await ev(`localStorage.removeItem("__fail"), true`);
});

await test(3, "＋ 기록 — 서버 문서를 읽고 그 줄만 더함 · 지금 카드 · 겹침 막기 · 되돌리기", async () => {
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
  await type("vq-term", "새로 적은 예시 말"); await type("vq-def", "꾸민 새 뜻");
  await ev(`document.getElementById("vq-term").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })), true`);
  await waitFor(`(window.__fakeDocs()["vo.marks/add"].data.items || []).some(x => x.term === "새로 적은 예시 말")`, 4000, "저장");
  const a = await doc("vo.marks/add");
  const nw = a.items.find(x => x.term === "새로 적은 예시 말");
  ok(a.items.length === 3 && a.items.some(x => x.id === "u-other") && a.items.some(x => x.id === "u-mine1") && a.move["audio-01"] === "학습 단어장", "다른 줄 · 옮김 보존: " + JSON.stringify(a));
  ok(nw.dom === "학습 단어장" && nw.cat === "촬영" && nw.def === "꾸민 새 뜻" && /^u-/.test(nw.id) && nw.mine === true, "줄 모양(단어장 붙여 넣기와 같게): " + JSON.stringify(nw));
  await waitFor(`${q(".vq-term")}?.textContent === "새로 적은 예시 말"`, 3000, "지금 카드가 새 단어");
  ok(!(await ev(`document.getElementById("vq-term")`)), "입력 칸이 안 닫힘");
  await click('[data-act="vqundo"]');
  await waitFor(`!(window.__fakeDocs()["vo.marks/add"].data.items || []).some(x => x.term === "새로 적은 예시 말")`, 4000, "되돌리기");
  ok((await doc("vo.marks/add")).items.length === 2, "되돌리기가 다른 줄까지 지움");
});

await test(4, "✏ 고치기 — 내가 올린 단어는 바로 · 강의 표 단어는 볼트 요청 · 위키 단어는 고칠 점 표시(되돌리기)", async () => {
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
  /* 강의 표 단어 */
  await show("예시 강의 말 가");
  await click('[data-act="vqedit"]');
  await waitFor(`document.getElementById("vq-def")`, 3000, "편집 칸");
  ok(/볼트 표/.test(await ev(`${q(".vq-form")}.textContent`)), "볼트 반영 안내");
  await type("vq-def", "고친 강의 뜻");
  await click('[data-act="vqsave"]');
  await waitFor(`(window.__fakeDocs()["pl.edit/vo-shoot-01"] || {}).data?.status === "올림"`, 4000, "pl.edit 요청");
  const r = await doc("pl.edit/vo-shoot-01");
  ok(r.kind === "vocab-table" && r.term === "예시 강의 말 가" && r.def === "꾸민 뜻 가" && r.ep === "01-01-01" && r.rows.length === 1 && r.rows[0].term === "예시 강의 말 가" && r.rows[0].def === "고친 강의 뜻", "요청 모양: " + JSON.stringify(r));
  await click('[data-act="vqedit"]'); await type("vq-def", "또 고침"); await click('[data-act="vqsave"]');
  await waitFor(`/기다리는 중/.test(${q(".vq-form")}?.textContent || "")`, 3000, "보낸 요청 기다림");
  await click('[data-act="vqcancel"]');
  /* 위키 개념 단어 — 고칠 점 표시 */
  await ev(`(() => { const b = [...document.querySelectorAll('#home-vquick [data-act="vdom"]')].find(x => x.dataset.v === "위키 개념"); b.click(); return true; })()`); await sleep(150);
  ok(await term() === "예시 개념 말", "위키 개념 카드");
  await click('[data-act="vqedit"]');
  await waitFor(`document.activeElement?.id === "vq-note"`, 3000, "고칠 점 칸");
  await type("vq-note", "예시를 쉬운 말로");
  await click('[data-act="vqsave"]');
  await waitFor(`(window.__fakeDocs()["progress/wk-001"] || {}).data?.fix === true`, 4000, "고칠 단어 표시");
  const f = await doc("progress/wk-001");
  ok(f.req === "예시를 쉬운 말로" && f.level === 1 && f.term === "예시 개념 말", "표시 모양: " + JSON.stringify(f));
  await click('[data-act="vqundo"]');
  await waitFor(`!(window.__fakeDocs()["progress/wk-001"] || {}).data?.fix`, 4000, "표시 되돌리기");
});

await test(5, "🗑 삭제 — 한 번 더 묻기 · 취소 · 내가 올린 단어 지우기(학습 기록 남김) · 되돌리기 제자리 · 볼트 단어는 삭제 요청", async () => {
  await home("#wiki");
  await cat("촬영");
  await show("내가 올린 예시");
  await click('[data-act="vqdel"]');
  await waitFor(`${q(".vq-confirm")} && document.activeElement?.dataset.act === "vqdelno"`, 3000, "묻기 · 취소에 초점");
  await click('[data-act="vqdelno"]');
  ok(!(await ev(q(".vq-confirm"))) && (await doc("vo.marks/add")).items.length === 1, "취소했는데 지움");
  await click('[data-act="vqdel"]'); await click('[data-act="vqdelok"]');
  await waitFor(`!(window.__fakeDocs()["vo.marks/add"].data.items || []).length`, 4000, "지움");
  ok((await doc("progress/u-mine1")).level === 2, "학습 기록까지 지움");
  ok(await term() !== "내가 올린 예시", "지운 단어가 카드에 남음");
  await click('[data-act="vqundo"]');
  await waitFor(`(window.__fakeDocs()["vo.marks/add"].data.items || [])[0]?.id === "u-mine1"`, 4000, "되돌리기 제자리");
  /* 볼트 단어 — 삭제 요청 */
  await show("예시 강의 말 가");
  await click('[data-act="vqdel"]');
  ok(/삭제 요청/.test(await ev(`${q(".vq-confirm")}.textContent`)), "볼트 단어 안내");
  await click('[data-act="vqdelok"]');
  await waitFor(`/^삭제 요청/.test((window.__fakeDocs()["progress/shoot-01"] || {}).data?.req || "")`, 4000, "삭제 요청 표시");
  ok((await doc("progress/shoot-01")).fix === true && /삭제 요청을 남겼어요/.test(await msg()), "삭제 요청 알림");
  ok(await term() === "예시 강의 말 가", "볼트 단어가 카드에서 사라짐(요청만 남겨야 함)");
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

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
