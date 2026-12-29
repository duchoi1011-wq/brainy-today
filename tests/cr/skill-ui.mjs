#!/usr/bin/env node
/* 업무스킬 대화 화면 시험 — 조립한 강의 실습(course/index.html)을 머리 없는 Chrome 으로. 서버 · 맥 AI 는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 꾸민 글만.
   돌리기: python3 build.py && node tests/cr/skill-ui.mjs
   본다: 칸 화면에서 업무스킬 대화가 같은 자리에 다른 키로 열림 · 맥락 상자 · 체크 없음 · 열기만으로 문서 없음 · 원래 글 유지 · 실제 요청에 같은 맥락 · 390 폭 넘침 없음 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const hid = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
const CELL = { key: "s1", title: "1-1 가상 칸", code: "1-1", part: 1, desc: "가상 칸 설명", st: "todo", line: 1, out: ["가상 결과물"],
  req: [{ id: "r1", t: "가상 요구 하나" }], chk: [{ id: "q1", t: "가상 확인", q: "가상 확인 질문?" }] };
const HOME = "cA-c" + hid("s1");
const SEED = {
  "cr.data/main": { courses: [{ id: "cA", name: "가상강의", full: "", map: "가상/지도.md", study: [], parts: [{ name: "Part 1", no: 1, note: "", cells: [CELL] }], listen: [], tasks: [] }], at: "2026-12-29T00:00:00Z" },
  ["cr.talk/" + HOME]: { at: "2026-12-29T00:00:00Z", title: "가상", past: [], turns: [
    { role: "user", content: "매번 표로 정리해 줘", at: "2026-12-29T00:00:00Z" }, { role: "assistant", content: "네", at: "2026-12-29T00:00:01Z" },
    { role: "user", content: "앞으로도 표 기본으로", at: "2026-12-29T00:00:02Z" }, { role: "user", content: "이번만 짧게", at: "2026-12-29T00:00:03Z" }] }
};
const chrome = await launch();
const P = await openPage(chrome.port);
const logs = [];
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.__REQS = []; window.__AI_REPLY = r => { window.__REQS.push(JSON.stringify(r)); return "가상 답이에요."; };` });
await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 860, deviceScaleFactor: 2, mobile: true });
const ev = x => P.evaluate(x);
async function waitFor(expr, ms = 12000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
const type = t => ev(`(() => { const ta = document.querySelector('#wt-in'); ta.focus(); ta.value = ${JSON.stringify(t)}; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.blur(); return true; })()`);
const click = s => ev(`(() => { const b = document.querySelector(${JSON.stringify(s)}); if (!b) return false; b.click(); return true; })()`);
const R = []; const chk = (name, cond, more = "") => { R.push([name, !!cond]); console.log(`${cond ? "✓" : "✗"} ${name}${more ? " — " + more : ""}`); };

await P.send("Page.navigate", { url: BASE + "/course/index.html#cell/cA/s1" }); await sleep(300);
await waitFor(`window.WT && WT.cur() === ${JSON.stringify(HOME)} && document.querySelector('[data-crsk="open"]')`, 15000, "칸 화면 · 업무스킬 단추");
await waitFor(`WT.turns().length >= 4`, 8000, "원래 칸 대화 불러오기");
await type("원래 칸에 쓰던 글");
chk("원래 칸 — 업무스킬 단추 · 할 일 체크 있음", await ev(`!!document.querySelector('[data-crsk="open"]') && !!document.querySelector('[data-tog]')`));

await click('[data-crsk="open"]');
await waitFor(`document.querySelector('#wt .crsk')`, 8000, "업무스킬 대화 열림");
const wk = await ev(`WT.cur()`);
chk("다른 키로 열림", wk && wk !== HOME && /^ca-h[0-9a-z]+-wk-s1-skill$/.test(wk), wk);
const box = await ev(`document.querySelector('#wt .crsk').textContent`);
for (const s of ["프로젝트 「강의 실습 · 가상강의」", "과 「Part 1」", "칸 「1-1 가상 칸」", "현재 담당 「업무스킬」", "이번 결과만 검수", "검수 기준", "가상 요구 하나", "반복 2 · 이번만 1"]) chk("맥락 상자: " + s, box.includes(s));
chk("업무 대화엔 체크 · 결정 없음", await ev(`!document.querySelector('#wt [data-tog], #wt [data-togcell], #wt .cr-todo')`));
chk("입력칸 비어 있음(원래 글 안 섞임)", (await ev(`document.querySelector('#wt-in').value`)) === "");
chk("열기만으로 문서 · 요청 없음", await ev(`!Object.keys(__fakeDocs()).some(k => k.includes('-wk-') || k.startsWith('ai/'))`));

await type("업무 대화 초안");
await click('[data-crsk="back"]');
await waitFor(`WT.cur() === ${JSON.stringify(HOME)}`, 5000, "원래 실습으로");
chk("복귀 후 원래 글 유지", (await ev(`document.querySelector('#wt-in').value`)) === "원래 칸에 쓰던 글");
await click('[data-crsk="open"]');
await waitFor(`WT.cur() === ${JSON.stringify(wk)}`, 5000, "다시 열기");
chk("다시 열면 업무 초안 유지", (await ev(`document.querySelector('#wt-in').value`)) === "업무 대화 초안");

const over = await ev(`(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('.cellbar, .cellbar *, .crsk, .crsk *').forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) bad.push(e.className || e.tagName); }); return bad; })()`);
chk("390 폭 넘침 없음", !over.length, over.slice(0, 4).join(" "));

/* 목표를 적고 보낸다 — 실제 요청에 같은 맥락 */
await ev(`(() => { const i = document.querySelector('[data-crsk="goal"]'); i.value = "가상 목표"; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
await click("#wt-go");
await waitFor(`__REQS.length`, 8000, "요청 보냄");
const req = await ev(`__REQS[0]`);
for (const s of ["업무스킬 대화", "프로젝트 「강의 실습 · 가상강의」", "현재 담당 「업무스킬」", "목표: 가상 목표", "왜 추천: 이번 결과만 검수", "가상 요구 하나", "업무 대화 초안"]) chk("요청 맥락: " + s, req.includes(s));
await waitFor(`Object.keys(__fakeDocs()).includes('cr.talk/' + ${JSON.stringify(wk)})`, 8000, "보낸 뒤 업무 대화 저장");
chk("원래 칸 대화는 그대로(업무 말 안 섞임)", await ev(`!JSON.stringify(__fakeDocs()['cr.talk/' + ${JSON.stringify(HOME)}]).includes('업무 대화 초안')`));

/* 다른 칸 · 다시 들어오기 — 기존 업무 대화를 다시 연다 */
await click('[data-crsk="back"]');
await waitFor(`WT.cur() === ${JSON.stringify(HOME)}`, 5000, "원래 실습으로 2");
await click('[data-crsk="open"]');
await waitFor(`WT.cur() === ${JSON.stringify(wk)} && WT.turns().length >= 1`, 8000, "기존 업무 대화 다시 열기");
chk("기존 업무 대화 다시 열기", true);

if (logs.length) console.log("콘솔 예외:\n  " + logs.slice(0, 6).join("\n  "));
const fail = R.filter(r => !r[1]).length + logs.length;
console.log(fail ? `\n✗ ${fail}개 문제` : `\n✓ ${R.length}개 통과`);
chrome.close(); server.close();
process.exit(fail ? 1 : 0);
