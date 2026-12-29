#!/usr/bin/env node
/* 업무스킬 대화 화면 시험 — 조립한 강의 실습(course/index.html)을 머리 없는 Chrome 으로. 서버 · 맥 AI 는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 꾸민 글만.
   돌리기: python3 build.py && node tests/cr/skill-ui.mjs
   본다: 칸 화면에서 업무스킬 대화가 같은 자리에 다른 키로 열림 · 맥락 상자 · 체크 없음 · 열기만으로 문서 없음 · 원래 글 유지 · 실제 요청에 같은 맥락 · 390 폭 넘침 없음
   · 목적(결과 검수 · 스킬 개선 · 설계)을 바꿔도 키 · 초안 · 목표 그대로 · 문서 안 생김 · 요청에 목적 · 승인/체크 불가
   · 예전 방(-skill|plan|check): 단 하나면 그걸 이어 열고, 여럿이면 기본 대화 + 「다른 업무 대화」로 따로 — 다른 칸 것은 안 섞임 */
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
const HOME = "cA-c" + hid("s1"), WKB = "ca-h" + hid("cA") + "-wk-";   // 업무 키 앞부분(course-skill.js part 와 같은 규칙)
const CELL2 = { ...CELL, key: "s2", title: "1-2 가상 칸", code: "1-2" }, CELL3 = { ...CELL, key: "s3", title: "1-3 가상 칸", code: "1-3" };
const OLD = t => ({ at: "2026-12-28T00:00:00Z", title: "가상 예전 방", past: [], turns: [{ role: "user", content: "가상 예전 말 " + t, at: "2026-12-28T00:00:00Z" }, { role: "assistant", content: "네", at: "2026-12-28T00:00:01Z" }] });
const SEED = {
  "cr.data/main": { courses: [{ id: "cA", name: "가상강의", full: "", map: "가상/지도.md", study: [], parts: [{ name: "Part 1", no: 1, note: "", cells: [CELL, CELL2, CELL3] }], listen: [], tasks: [] }], at: "2026-12-29T00:00:00Z" },
  ["cr.talk/" + HOME]: { at: "2026-12-29T00:00:00Z", title: "가상", past: [], turns: [
    { role: "user", content: "매번 표로 정리해 줘", at: "2026-12-29T00:00:00Z" }, { role: "assistant", content: "네", at: "2026-12-29T00:00:01Z" },
    { role: "user", content: "앞으로도 표 기본으로", at: "2026-12-29T00:00:02Z" }, { role: "user", content: "이번만 짧게", at: "2026-12-29T00:00:03Z" }] },
  /* 예전 방 — 칸 s2 는 둘(설계 · 검수), 칸 s3 은 하나(검수) */
  ["cr.talk/" + WKB + "s2-plan"]: OLD("s2 설계"), ["cr.talk/" + WKB + "s2-check"]: OLD("s2 검수"), ["cr.talk/" + WKB + "s3-check"]: OLD("s3 검수")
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
chk("다른 키로 열림(칸 하나에 업무 키 하나)", wk === WKB + "s1-job", wk);
chk("예전 방 없으면 「다른 업무 대화」 없음", await ev(`!document.querySelector('.crsk-old')`));
const box = await ev(`document.querySelector('#wt .crsk').textContent`);
for (const s of ["프로젝트 「강의 실습 · 가상강의」", "과 「Part 1」", "칸 「1-1 가상 칸」", "현재 담당 「강의 실습」", "목적 「결과 검수」", "이번 결과만 검수", "검수 기준", "가상 요구 하나", "반복 2 · 이번만 1"]) chk("맥락 상자: " + s, box.includes(s));
chk("업무 대화엔 체크 · 결정 없음", await ev(`!document.querySelector('#wt [data-tog], #wt [data-togcell], #wt .cr-todo')`));
chk("입력칸 비어 있음(원래 글 안 섞임)", (await ev(`document.querySelector('#wt-in').value`)) === "");
const docs0 = await ev(`JSON.stringify(Object.keys(__fakeDocs()).sort())`);
chk("열기만으로 문서 · 요청 없음", await ev(`!Object.keys(__fakeDocs()).some(k => k.includes(${JSON.stringify(WKB + "s1")}) || k.startsWith('ai/')) && !__REQS.length`));

await type("업무 대화 초안");
await click('[data-crsk="back"]');
await waitFor(`WT.cur() === ${JSON.stringify(HOME)}`, 5000, "원래 실습으로");
chk("복귀 후 원래 글 유지", (await ev(`document.querySelector('#wt-in').value`)) === "원래 칸에 쓰던 글");
await click('[data-crsk="open"]');
await waitFor(`WT.cur() === ${JSON.stringify(wk)}`, 5000, "다시 열기");
chk("다시 열면 업무 초안 유지", (await ev(`document.querySelector('#wt-in').value`)) === "업무 대화 초안");

/* 목적 바꾸기 — 같은 키 · 같은 초안 · 같은 목표, 목적만. 문서 · 요청 · 체크 · 승인 없음 */
await ev(`(() => { const i = document.querySelector('[data-crsk="goal"]'); i.value = "가상 목표"; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
for (const [a, nm] of [["improve", "스킬 개선"], ["plan", "설계"], ["improve", "스킬 개선"]]) {
  await click(`[data-crsk="aim"][data-aim="${a}"]`);
  await waitFor(`document.querySelector('[data-crsk="aim"][data-aim="${a}"][aria-pressed="true"]') && document.querySelector('#wt .crsk[data-aim="${a}"]')`, 5000, "목적 " + nm);
  chk(`목적 「${nm}」: 키 그대로`, (await ev(`WT.cur()`)) === wk);
  chk(`목적 「${nm}」: 초안 그대로`, (await ev(`document.querySelector('#wt-in').value`)) === "업무 대화 초안");
  chk(`목적 「${nm}」: 목표 그대로`, (await ev(`document.querySelector('[data-crsk="goal"]').value`)) === "가상 목표");
  chk(`목적 「${nm}」: 상자 · 머리에 목적`, await ev(`document.querySelector('#wt .crsk').textContent.includes('목적 「${nm}」') && document.querySelector('#wt').textContent.includes('업무스킬 대화 · ${nm}')`));
}
chk("목적 바꿔도 문서 · 요청 안 생김", (await ev(`JSON.stringify(Object.keys(__fakeDocs()).sort())`)) === docs0 && !(await ev(`__REQS.length`)));
chk("목적 바꿔도 체크 · 승인 단추 없음", await ev(`!document.querySelector('#wt [data-tog], #wt [data-togcell], #wt .cr-todo, .cellbar [data-tog]')`));

const over = await ev(`(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('.cellbar, .cellbar *, .crsk, .crsk *').forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) bad.push(e.className || e.tagName); }); return bad; })()`);
chk("390 폭 넘침 없음", !over.length, over.slice(0, 4).join(" "));

/* 보낸다 — 실제 요청에 같은 맥락 + 목적(스킬 개선) + 승인 · 체크 불가 */
await click("#wt-go");
await waitFor(`__REQS.length`, 8000, "요청 보냄");
const req = await ev(`__REQS[0]`);
for (const s of ["업무스킬 대화", "프로젝트 「강의 실습 · 가상강의」", "목적 「스킬 개선」", "목적: 스킬 개선 —", "승인 · 요구 체크 · 칸 끝 · 결정은 원래 칸 화면에서만", "목표: 가상 목표", "왜 추천: 이번 결과만 검수", "가상 요구 하나", "업무 대화 초안"]) chk("요청 맥락: " + s, req.includes(s));
await waitFor(`Object.keys(__fakeDocs()).includes('cr.talk/' + ${JSON.stringify(wk)})`, 8000, "보낸 뒤 업무 대화 저장");
chk("원래 칸 대화는 그대로(업무 말 안 섞임)", await ev(`!JSON.stringify(__fakeDocs()['cr.talk/' + ${JSON.stringify(HOME)}]).includes('업무 대화 초안')`));

/* 다른 칸 · 다시 들어오기 — 기존 업무 대화를 다시 연다 */
await click('[data-crsk="back"]');
await waitFor(`WT.cur() === ${JSON.stringify(HOME)}`, 5000, "원래 실습으로 2");
await click('[data-crsk="open"]');
await waitFor(`WT.cur() === ${JSON.stringify(wk)} && WT.turns().length >= 1`, 8000, "기존 업무 대화 다시 열기");
chk("기존 업무 대화 다시 열기", true);
chk("보낸 뒤에도 키 하나(예전 방 키 안 생김)", await ev(`!Object.keys(__fakeDocs()).some(k => /-wk-s1-(skill|plan|check)$/.test(k))`));

/* 예전 방 하나(칸 s3) — 그걸 기본으로 이어 연다 · 새 갈래 · 다른 칸 통로 없음 */
const cellGo = async k => { await P.send("Page.navigate", { url: BASE + "/course/index.html#cell/cA/" + k }); await sleep(300);
  await waitFor(`window.WT && WT.cur() === ${JSON.stringify("cA-c")} + ${JSON.stringify(hid(k))} && document.querySelector('[data-crsk="open"]') && Object.keys(TALKS).length >= 4`, 15000, "칸 " + k); };   // 예전 방까지 불러온 뒤
await cellGo("s3"); await click('[data-crsk="open"]');
await waitFor(`WT.cur() === ${JSON.stringify(WKB + "s3-check")} && WT.turns().length >= 1`, 8000, "s3 예전 방 이어 열기");
chk("예전 방 하나 → 그 방 이어가기 · 목적 결과 검수", await ev(`!document.querySelector('.crsk-old') && !!document.querySelector('[data-aim="review"][aria-pressed="true"]')`));

/* 예전 방 둘(칸 s2) — 기본 대화(새 키) + 접힌 「다른 업무 대화 2」 로 따로 계속 보기 */
await cellGo("s2"); await click('[data-crsk="open"]');
await waitFor(`WT.cur() === ${JSON.stringify(WKB + "s2-job")}`, 8000, "s2 기본 대화");
await ev(`(() => { const d = document.querySelector('.crsk-old'); if (d) d.open = true; return true; })()`);
const olds = await ev(`[...document.querySelectorAll('.crsk-old [data-crsk="old"]')].map(b => b.dataset.id)`);
chk("예전 방 여럿 → 기본 대화 + 다른 업무 대화 2", JSON.stringify(olds.slice().sort()) === JSON.stringify([WKB + "s2-check", WKB + "s2-plan"]), olds.join(" "));
const over2 = await ev(`(() => { const W = document.documentElement.clientWidth, bad = []; document.querySelectorAll('.cellbar, .cellbar *, .crsk, .crsk *').forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) bad.push(e.className || e.tagName); }); return bad; })()`);
chk("390 폭 넘침 없음(다른 업무 대화 펼침)", !over2.length, over2.slice(0, 4).join(" "));
await click(`[data-crsk="old"][data-id="${WKB}s2-plan"]`);
await waitFor(`WT.cur() === ${JSON.stringify(WKB + "s2-plan")} && WT.turns().length >= 1`, 8000, "s2 예전 설계 방");
chk("예전 설계 방 열기 · 목적 설계", await ev(`!!document.querySelector('[data-aim="plan"][aria-pressed="true"]') && WT.turns().some(t => /s2 설계/.test(t.content))`));
const olds2 = await ev(`[...document.querySelectorAll('.crsk-old [data-crsk="old"]')].map(b => b.dataset.id)`);
chk("예전 방에서 기본 대화로 돌아갈 통로 · 다른 칸 것 없음", olds2.includes(WKB + "s2-job") && olds2.every(i => i.startsWith(WKB + "s2-")), olds2.join(" "));

if (logs.length) console.log("콘솔 예외:\n  " + logs.slice(0, 6).join("\n  "));
const fail = R.filter(r => !r[1]).length + logs.length;
console.log(fail ? `\n✗ ${fail}개 문제` : `\n✓ ${R.length}개 통과`);
chrome.close(); server.close();
process.exit(fail ? 1 : 0);
