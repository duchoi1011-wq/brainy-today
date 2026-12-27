#!/usr/bin/env node
/* 다음 말 미리 보기(src/ghost-suggest.js) 회귀 — 꾸민 자료만, 서버(Supabase)는 가짜 · 바깥 연결 막음 · AI 를 부르지 않는다 (2026-12-24).
   돌리기: python3 build.py && node tests/gs/run.mjs     (한 가지만: node tests/gs/run.mjs 3 · 0 은 브라우저 없이)
   0 고르는 규칙(순수) — 빈 대화는 화면 말 › 첫 질문(first) · 답하는 중 · 승인 기다림 · 승인 블록 · 확인 문제(quiz 표시 포함) · 내 말에 답 없음은 비움 · 예상 답안 › 정할 것 › 다음 › 물음은 비움 › 긴 답 요약 › 기본
     · 문을 여는 말(적용 · 승인 · 진행해 · 발송 · 삭제 …) · /명령 · ○○ 틀 · 긴 글은 절대 안 냄
   1 같이 하기(프로젝트 작업실 — 강의 · 광고 실습과 같은 칸) 390 터치 — 마지막 답의 첫 예상 답안이 빈 칸에 흐리게 · 「채우기」 44px · 보내기 단추와 안 겹침 · 가로 넘침 없음
     · 누르면 칸에 들어가고 커서 · 아무것도 안 보냄(맥 요청 · 대화 문서 그대로) · 지우면 다시 뜸
   2 1280 키보드 — Tab · → 로 채움 · 쓴 글이 있으면 Tab 은 원래대로 · 빈 칸 Enter 는 안 보냄 · 한글 조합 중(Tab isComposing · compositionstart)엔 안 채우고 숨김
   3 초안 — 쓰던 글이 있으면 안 보이고 채우기가 덮지 않음
   4 승인 · 확인 문제 · 문을 여는 예상 답안 — 승인 블록 답 · 확인 문제엔 비움(본문에 그 말이 없는 report.quiz · decide kind quiz 도), 「적용해 줘」 · 「승인」 예상 답안은 건너뛰고 「다음」으로
   5 화면 바뀜 — 고른 뒤 화면 · 대화가 바뀌면 옛 제안을 넣지 않고 새로 고름 · 주소 바뀜(hashchange)에 다시 고름 · 다른 태스크로 가면 그 대화의 제안
   6 옆 대화창(내 노트함 ✦) — 빈 대화엔 이 앱 예시 말(○○ 틀 빼고) · Tab 으로 채움 · 안 보냄 · 지난 대화 보는 중엔 비움
   7 Brainy 홈 대화 — 새 대화엔 「오늘 뭐부터 해야 돼?」 · 「채우기」로 넣기만 · 안 보냄
   8 강의 실습 · 광고 실습 — 열려도 콘솔 예외 없음 · 부품이 실리고 옆 대화창 입력칸에 붙음
   9 높이 재기 — 좁은 칸에서 긴 제안이면 칸이 늘지만 입력칸 글(value)은 한 번도 안 바뀜 · input 안 남 · 조합 중 안 건드림 · 채운 뒤 되돌리기(undo)로 빠짐
   10 빈 같이 하기 — 빠른 말이 ○○ 틀 · 문을 여는 말뿐이면 칸 이름 첫 질문
   11 강의 실습 · 광고 실습 실제 같이 하기 칸 — 예상 답안 · 빈 대화 빠른 말 · 확인 문제(report.quiz · decide kind quiz, 본문에 그 말 없음)엔 비움 · 아무것도 안 보냄 */
import http from "node:http";
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const ONLY = process.argv[2] || "";
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [];
let logs = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs = [];
  try { await fn(); const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); if (bad.length) throw new Error("콘솔 예외: " + bad.slice(0, 3).join(" / ").slice(0, 400)); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
function summary() {
  const f = results.filter(r => r[1] !== "통과");
  console.log(`\n${results.length - f.length}/${results.length} 통과` + (f.length ? " — 실패: " + f.map(r => r[0]).join(", ") : ""));
  process.exitCode = f.length ? 1 : 0;
}

/* ---------- 0 순수 규칙 ---------- */
const G = createRequire(import.meta.url)(join(ROOT, "src", "ghost-suggest.js"));
const U = c => ({ role: "user", content: c }), A = (c, o) => Object.assign({ role: "assistant", content: c }, o || {});
const GATE = /적용|승인|진행\s*해|그렇게\s*해|ㄱㄱ|발송|삭제|결제|로그인|올려|배포/;
await test(0, "고르는 규칙 — 비울 때 · 고르는 순서 · 문을 여는 말 · /명령 · 길이", async () => {
  const s = G.suggest;
  ok(s({ turns: [], screen: ["이 앱에서 ○○ 고쳐 줘", "/compact", "적용해 줘", "오늘 뭐부터 해야 돼?"] }) === "오늘 뭐부터 해야 돼?", "빈 대화 — ○○ 틀 · /명령 · 적용을 건너뛰고 화면 말");
  ok(s({ turns: [], screen: [] }) === "", "빈 대화 · 화면 말 없음");
  ok(s({ turns: [], screen: ["이 앱에서 ○○ 고쳐 줘", "적용해 줘"], first: ["「꾸민 칸」 뭐부터 하면 돼?", "이 칸에서 뭐부터 하면 돼?"] }) === "「꾸민 칸」 뭐부터 하면 돼?", "빈 대화 — 화면 말이 다 걸러지면 첫 질문");
  ok(s({ turns: [], screen: [], first: ["결제 칸 뭐부터 하면 돼?", "이 칸에서 뭐부터 하면 돼?"] }) === "이 칸에서 뭐부터 하면 돼?", "첫 질문도 문을 여는 말은 건너뜀");
  ok(s({ turns: [], screen: ["오늘 뭐부터 해야 돼?"], first: "이 칸에서 뭐부터 하면 돼?" }) === "오늘 뭐부터 해야 돼?", "화면 말이 있으면 화면 말이 먼저");
  ok(s({ turns: [U("가"), A("정리했어요.")], quiz: true, choices: ["가 보기"], next: "꾸민 다음" }) === "", "quiz 표시 — 본문에 확인 문제 말이 없어도 보기 · 다음 모두 비움");
  ok(s({ turns: [U("가"), A("기록했어요.")], quiz: true }) === "", "quiz 표시 — 기본 말도 비움");
  ok(s({ turns: [U("가"), A("답이에요")], busy: true }) === "", "답하는 중");
  ok(s({ turns: [U("가"), A("답이에요")], wait: true }) === "", "승인 기다림");
  ok(s({ turns: [U("가")] }) === "" && s({ turns: [U("가"), A("", { pending: true })] }) === "" && s({ turns: [U("가"), A("반쯤", { pending: true })] }) === "", "내 말에 아직 답 없음");
  ok(s({ turns: [U("가"), A("바꿀게요\n```approve\n제목: 꾸민 변경\n가 · 1 · 2 · 이유\n```")], choices: ["좋아"] }) === "", "승인 블록 답");
  ok(s({ turns: [U("가"), A("⚠ 답을 받지 못했어요", { err: 1 })] }) === "어디서 멈췄는지 알려 줘", "오류 답");
  ok(s({ turns: [U("가"), A("확인 문제예요. 어느 것이 맞을까요?")], choices: ["가 보기", "나 보기"] }) === "", "확인 문제 — 답을 미리 채움");
  ok(s({ turns: [U("가"), A("어느 쪽으로 할까요?")], choices: ["적용해 줘", "승인", "/new", "나 안으로 할게요"] }) === "나 안으로 할게요", "예상 답안 — 문을 여는 말 · /명령 건너뜀");
  ok(s({ turns: [U("가"), A("정리했어요.")], next: "꾸민 다음 걸음 하나" }) === "「꾸민 다음 걸음 하나」 어떻게 하면 돼?", "보고 블록 다음");
  ok(s({ turns: [U("가"), A("정리했어요.")], next: "아주아주 긴 다음 걸음 설명이 계속 이어지는 글입니다 정말로 길어요" }).length <= 48, "다음 — 길면 줄임");
  ok(s({ turns: [U("가"), A("정리했어요.")], next: "결과를 고객에게 발송" }) === "다음엔 뭘 하면 돼?", "다음에 문을 여는 말이 있으면 기본으로");
  ok(s({ turns: [U("가"), A("어느 시간이 좋아요?")] }) === "", "나에게 묻는 답 — 비워 둠");
  ok(s({ turns: [U("가"), A("긴 설명 ".repeat(150))] }) === "핵심만 세 줄로 정리해 줘", "긴 답");
  ok(s({ turns: [U("가"), A("기록했어요.")] }) === "다음엔 뭘 하면 돼?", "기본");
  ok(s({ turns: [U("가"), A("정리했어요.\n```report\n{\"say\":\"x\"}\n```")] }) === "다음엔 뭘 하면 돼?", "보고 블록 글은 길이 · 물음 판정에 안 셈");
  for (const w of ["적용해 줘", "승인 — 위 표대로 해 줘", "진행해", "그렇게 해", "ㄱㄱ", "보고서 발송해 줘", "이 파일 삭제해 줘", "결제해 줘", "로그인해 줘", "앱에 올려 줘", "/compact", "x".repeat(49)]) ok(G.safe(w) === "", "문을 여는 말 · 긴 글이 통과: " + w);
  ok(G.safe("  다음엔  뭘 하면 돼? ") === "다음엔 뭘 하면 돼?", "빈칸 정리");
  /* 어떤 입력이든 문을 여는 말 · /명령은 안 나옴 */
  const bad = ["적용해", "승인", "진행해 줘", "/clear", "발송해", "삭제", "그렇게 해 줘"];
  for (const b of bad) for (const f of [{ turns: [], screen: [b] }, { turns: [U("q"), A("고를까요?")], choices: [b] }, { turns: [U("q"), A("끝")], next: b }]) {
    const out = s(f); ok(!GATE.test(out) && out.charAt(0) !== "/", "나오면 안 되는 말: " + out);
  }
});
if (ONLY === "0") { summary(); process.exit(); }

/* ---------- 1~8 조립한 앱 (머리 없는 Chrome + 가짜 Supabase) ---------- */
const { launch, openPage, sleep } = await import("../px/cdp.mjs");
const { SEED: HOME_SEED } = await import("../home/fixtures.mjs");
const { SEED: PX_SEED } = await import("../px/fixtures.mjs");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const N1 = "가상 태스크 하나", N2 = "가상 태스크 둘";
const PROJ = [{ name: "가상 프로젝트 가", tier: "핵심", about: "꾸민 소개" }];
const MAIN = { updatedAt: iso(), projects: PROJ, tasks: [
  { key: "k1", name: N1, project: "가상 프로젝트 가", status: "진행", crit: [{ box: 1, t: "꾸민 기준", done: false }], log: [], why: "꾸민 이유", next: "꾸민 다음" },
  { key: "k2", name: N2, project: "가상 프로젝트 가", status: "할일", crit: [{ box: 1, t: "꾸민 하나", done: false }], log: [], why: "" }], today: { date: iso().slice(0, 10), plan: [] } };
const CHO = (q, L) => q + "\n```choices\n" + JSON.stringify(L) + "\n```";
const talk = last => ({ at: iso(-60e3), title: "꾸민 질문", turns: [{ role: "user", content: "꾸민 질문", at: iso(-120e3) }, Object.assign({ role: "assistant", at: iso(-110e3) }, last)], past: [] });
const PW_SEED = (t1, t2) => Object.assign({ "pw.data/main": MAIN, "pw.data/media": { works: {} } }, t1 ? { "pw.talk/k1": t1 } : {}, t2 ? { "pw.talk/k2": t2 } : {});

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch({ width: 390, height: 844 });
const P = await openPage(chrome.port);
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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; }; window.__AI_REPLY = function () { return "꾸민 답"; };
  if (window.__SEED.__gsBadChips) { let W; Object.defineProperty(window, "WT", { configurable: true, get() { return W; }, set(v) { W = v; const o = v.slot;
    v.slot = function (id, c) { return o.call(this, id, Object.assign({}, c, { chips: () => [["이 앱에서 ○○ 고쳐 줘", "이 앱에서 ○○ 고쳐 줘", "", false], ["적용", "적용해 줘", "", true], ["/new", "/new", "", true]] })); }; window.__gsWrapped = true; } }); }` });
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
async function go(path, seed, w = 390) {
  await size(w);
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed || {}))}); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
}
async function pw(seed, w = 390, name = N1) {
  await go("/pw/index.html?solo=1#t/" + encodeURIComponent(name), seed, w);
  await waitFor(`document.readyState === "complete" && document.querySelector("#wt #wt-msgs") && document.getElementById("wt-in").__bg`, 12000, "작업실 · 미리 보기 붙음");
  await waitFor(`!/불러오는 중/.test(document.getElementById("wt-msgs").textContent)`, 8000, "대화 불러옴");
  await sleep(500);
}
const sent = () => ev(`Object.keys(window.__fakeDocs()).filter(p => /^ai\\//.test(p)).length`);
const talkLen = k => ev(`((window.__fakeDocs()["pw.talk/${k}"] || {}).data || { turns: [] }).turns.length`);
const GS = id => `(() => { const ta = document.getElementById(${JSON.stringify(id)}), b = ta && ta.parentNode.querySelector(".bg-take"), r = b && b.getBoundingClientRect();
  return { ph: ta.placeholder, val: ta.value, on: ta.classList.contains("bg-on"), btn: !!(b && b.classList.contains("on") && b.getClientRects().length), focus: document.activeElement === ta,
    b: r ? { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), bt: Math.round(r.bottom), h: Math.round(r.height) } : null }; })()`;
const key = (id, k, o = {}) => ev(`(() => { const ta = document.getElementById(${JSON.stringify(id)}); const e = new KeyboardEvent("keydown", Object.assign({ key: ${JSON.stringify(k)}, bubbles: true, cancelable: true }, ${JSON.stringify(o)})); ta.dispatchEvent(e); return e.defaultPrevented; })()`);
const setVal = (id, v) => ev(`(() => { const ta = document.getElementById(${JSON.stringify(id)}); ta.focus(); ta.value = ${JSON.stringify(v)}; ta.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
const tap = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; const r0 = b.getBoundingClientRect(); if (r0.top < 0 || r0.bottom > innerHeight) b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y); if (hit !== b && !b.contains(hit)) return "가림: " + (hit && (hit.id || hit.className)); b.click(); return true; })()`);

const ASK = talk({ content: CHO("두 안 중 어느 쪽으로 할까요?", ["가 안으로 할게요", "나 안으로 할게요"]) });

await test(1, "같이 하기 390 터치 — 첫 예상 답안이 흐리게 · 채우기 44px · 안 겹침 · 누르면 채우기만", async () => {
  await pw(PW_SEED(ASK));
  const g = await ev(GS("wt-in"));
  ok(g.ph === "가 안으로 할게요" && g.on && g.btn && !g.val, "빈 칸 제안 " + JSON.stringify(g));
  ok(g.b.h >= 44, "채우기 단추 높이 " + g.b.h);
  /* 좁은 칸은 글 칸이 윗줄 · 📷 · ↑ 가 아랫줄(2026-12-27 사진 자료) — 가로만 비교하지 않고 실제로 겹치는지 본다 */
  const go2 = await ev(`(() => { const r = document.getElementById("wt-go").getBoundingClientRect(), t = document.getElementById("wt-in").getBoundingClientRect(); return { gl: Math.round(r.left), gr: Math.round(r.right), gt: Math.round(r.top), gb: Math.round(r.bottom), tl: Math.round(t.left), tr: Math.round(t.right) }; })()`);
  const hit = !(g.b.r <= go2.gl || g.b.l >= go2.gr || g.b.bt <= go2.gt || g.b.t >= go2.gb);
  ok(!hit && g.b.l >= go2.tl && g.b.r <= go2.tr + 1, "채우기가 보내기와 겹치거나 칸 밖 " + JSON.stringify({ b: g.b, go2 }));
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), "가로 넘침");
  const s0 = await sent(), n0 = await talkLen("k1");
  ok((await tap("#wt .bg-take")) === true, "채우기를 못 누름");
  await sleep(300);
  const g2 = await ev(GS("wt-in"));
  ok(g2.val === "가 안으로 할게요" && g2.focus && !g2.btn && !g2.on, "채운 뒤 " + JSON.stringify(g2));
  ok(await ev(`(() => { const ta = document.getElementById("wt-in"); return ta.selectionStart === ta.value.length; })()`), "커서가 끝에 없음");
  await sleep(600);
  ok((await sent()) === s0 && (await talkLen("k1")) === n0, "채우기만 했는데 보내짐");
  await setVal("wt-in", ""); await sleep(100);
  ok((await ev(GS("wt-in"))).ph === "가 안으로 할게요", "지우면 다시 떠야");
});

await test(2, "1280 키보드 — Tab · → 채움 · 글이 있으면 Tab 원래대로 · 빈 Enter 안 보냄 · 한글 조합 중 안 채움", async () => {
  await pw(PW_SEED(ASK), 1280);
  const g = await ev(GS("wt-in"));
  ok(g.ph === "가 안으로 할게요" && g.btn, "제안 " + JSON.stringify(g));
  ok(/Tab/.test(await ev(`document.querySelector("#wt .bg-take").textContent`)), "컴퓨터 단추에 Tab 안내 없음");
  const s0 = await sent();
  ok(!(await key("wt-in", "Enter")) || (await ev(`document.getElementById("wt-in").value`)) === "", "빈 Enter");
  await sleep(500); ok((await sent()) === s0, "빈 칸 Enter 로 제안이 보내짐");
  ok(!(await key("wt-in", "Tab", { isComposing: true })) && (await ev(`document.getElementById("wt-in").value`)) === "", "조합 중 Tab 이 채움");
  await ev(`document.getElementById("wt-in").dispatchEvent(new CompositionEvent("compositionstart")), 1`);
  const gc = await ev(GS("wt-in"));
  ok(!gc.btn && gc.ph !== "가 안으로 할게요", "조합 중에도 제안이 보임 " + JSON.stringify(gc));
  ok(!(await key("wt-in", "Tab")) && (await ev(`document.getElementById("wt-in").value`)) === "", "조합 중(compositionstart 뒤) Tab 이 채움");
  await ev(`document.getElementById("wt-in").dispatchEvent(new CompositionEvent("compositionend")), 1`); await sleep(50);
  ok((await ev(GS("wt-in"))).btn, "조합 끝난 뒤 다시 안 뜸");
  ok(await key("wt-in", "Tab"), "Tab 이 기본 동작을 안 막음");
  ok((await ev(`document.getElementById("wt-in").value`)) === "가 안으로 할게요", "Tab 으로 안 채워짐");
  ok(!(await key("wt-in", "Tab")), "글이 있는데 Tab 을 가로챔");
  ok(!(await key("wt-in", "Tab", { shiftKey: true })), "Shift+Tab 을 가로챔");
  await setVal("wt-in", ""); await sleep(50);
  ok(await key("wt-in", "ArrowRight") && (await ev(`document.getElementById("wt-in").value`)) === "가 안으로 할게요", "→ 로 안 채워짐");
  await sleep(400); ok((await sent()) === s0, "채우기만 했는데 보내짐");
});

await test(3, "초안 — 쓰던 글이 있으면 안 보이고 덮지 않음", async () => {
  await pw(PW_SEED(ASK));
  await setVal("wt-in", "쓰던 글 — 아직 안 보냄");
  const g = await ev(GS("wt-in"));
  ok(!g.btn && !g.on && g.ph !== "가 안으로 할게요", "초안 위에 제안 " + JSON.stringify(g));
  ok(!(await ev(`document.getElementById("wt-in").__bg.take()`)) && (await ev(`document.getElementById("wt-in").value`)) === "쓰던 글 — 아직 안 보냄", "채우기가 초안을 덮음");
  await setVal("wt-in", " "); ok(!(await ev(GS("wt-in"))).btn, "빈칸 하나도 쓴 글로 봐야");
});

await test(4, "승인 · 확인 문제 · 문을 여는 예상 답안 — 비우거나 건너뜀", async () => {
  await pw(PW_SEED(talk({ content: "이렇게 바꿀게요\n```approve\n제목: 꾸민 변경\n가 · 1 · 2 · 꾸민 이유\n```" })));
  let g = await ev(GS("wt-in"));
  ok(!g.btn && !g.on, "승인 블록 답에 제안 " + JSON.stringify(g));
  await pw(PW_SEED(talk({ content: CHO("확인 문제 — 어느 것이 맞을까요?", ["꾸민 보기 가", "꾸민 보기 나"]) })));
  g = await ev(GS("wt-in")); ok(!g.btn, "확인 문제에 답을 미리 채움 " + JSON.stringify(g));
  await pw(PW_SEED(talk({ content: "정리했어요.\n```report\n" + JSON.stringify({ say: "꾸민", next: "꾸민 다음 걸음" }) + "\n```\n" + "```choices\n[\"적용해 줘\",\"승인\"]\n```" })));
  g = await ev(GS("wt-in")); ok(g.ph === "「꾸민 다음 걸음」 어떻게 하면 돼?", "문을 여는 예상 답안을 건너뛰고 다음으로: " + g.ph);
  /* 확인 문제가 보고 블록에만 있고 본문엔 그 말이 없음 */
  await pw(PW_SEED(talk({ content: "가는 이렇게 해요.\n```report\n" + JSON.stringify({ say: "꾸민", next: "꾸민 다음 걸음", quiz: { q: "꾸민 물음", pick: ["꾸민 보기 가", "꾸민 보기 나"], answer: "꾸민 보기 가", why: "꾸민 근거" } }) + "\n```" })));
  g = await ev(GS("wt-in")); ok(!g.btn && !g.on, "report.quiz 에 제안 " + JSON.stringify(g));
  await pw(PW_SEED(talk({ content: "가는 이렇게 해요.\n```report\n" + JSON.stringify({ say: "꾸민", next: "꾸민 다음 걸음", decide: [{ kind: "quiz", q: "꾸민 물음", pick: ["꾸민 보기 가", "꾸민 보기 나"] }] }) + "\n```" })));
  g = await ev(GS("wt-in")); ok(!g.btn && !g.on, "decide kind quiz 에 제안 " + JSON.stringify(g));
  await pw(PW_SEED(talk({ content: "가는 이렇게 해요.\n```report\n" + JSON.stringify({ say: "꾸민", decide: [{ kind: "work", q: "꾸민 정할 것", pick: ["꾸민 고를 것 가", "꾸민 고를 것 나"] }] }) + "\n```" })));
  g = await ev(GS("wt-in")); ok(g.ph === "꾸민 고를 것 가", "일 결정(kind work)은 첫 후보: " + g.ph);
});

await test(5, "화면 바뀜 — 옛 제안을 넣지 않고 새로 · 주소 바뀜에 다시 · 다른 태스크는 그 대화의 제안", async () => {
  await pw(PW_SEED(ASK, talk({ content: "기록했어요." })));
  /* 부품만 — 고른 뒤 바탕(key)이 바뀌면 넣지 않는다 */
  const r = await ev(`(() => { const host = document.createElement("div"), ta = document.createElement("textarea"); host.appendChild(ta); document.body.appendChild(host);
    let K = "k1", X = "옛 제안"; const g = BRAINY_GHOST.attach(ta, { get: () => ({ key: K, text: X }) });
    const a = ta.placeholder; K = "k2"; X = "새 제안"; const took = g.take(); const b = ta.placeholder, v = ta.value;
    X = "주소 뒤 제안"; location.hash = location.hash + "x"; return new Promise(res => setTimeout(() => { const c = ta.placeholder; host.remove(); history.back(); res({ a, took, b, v, c }); }, 80)); })()`);
  ok(r.a === "옛 제안" && r.took === false && r.v === "" && r.b === "새 제안", "바뀐 화면에 옛 제안을 넣음 " + JSON.stringify(r));
  ok(r.c === "주소 뒤 제안", "주소가 바뀌어도 다시 안 고름 " + JSON.stringify(r));
  await sleep(300);
  await waitFor(`location.hash === "#t/" + encodeURIComponent(${JSON.stringify(N1)})`, 3000, "앞 태스크로");
  ok((await ev(GS("wt-in"))).ph === "가 안으로 할게요", "태스크 하나 제안");
  await ev(`location.hash = "#t/" + encodeURIComponent(${JSON.stringify(N2)}), 1`);
  await waitFor(`WT.cur() === "k2"`, 4000, "태스크 둘로");
  await sleep(500);
  const g2 = await ev(GS("wt-in"));
  ok(g2.ph === "다음엔 뭘 하면 돼?" && !g2.val, "다른 태스크에 앞 태스크 제안이 남음 " + JSON.stringify(g2));
});

await test(6, "옆 대화창(내 노트함 ✦) — 예시 말 · Tab 채움 · 안 보냄 · 지난 대화 보는 중 비움", async () => {
  await go("/notes/index.html", {}, 1280);
  await waitFor(`document.getElementById("bc-fab") && !document.getElementById("bc-fab").hidden && document.getElementById("bc-text").__bg`, 12000, "✦ 단추");
  await ev(`document.getElementById("bc-fab").click(), 1`); await waitFor(`!document.getElementById("bc").hidden`, 3000, "창 열림");
  let g = await ev(GS("bc-text"));
  ok(g.ph === "이 화면이 이상해요 — 봐 줘" && g.btn, "빈 대화 예시 말 " + JSON.stringify(g));
  const s0 = await sent();
  ok(await key("bc-text", "Tab") && (await ev(`document.getElementById("bc-text").value`)) === "이 화면이 이상해요 — 봐 줘", "Tab 으로 안 채워짐");
  await sleep(500); ok((await sent()) === s0, "채우기만 했는데 보내짐");
  await setVal("bc-text", ""); await ev(`document.querySelector('#bc [data-bc="hist"]').click(), 1`); await sleep(100);
  g = await ev(GS("bc-text")); ok(!g.btn && !g.on, "지난 대화 목록을 보는데 제안 " + JSON.stringify(g));
  await ev(`document.querySelector('#bc [data-bc="hist"]').click(), 1`); await sleep(100);
  ok((await ev(GS("bc-text"))).btn, "지금 대화로 돌아와도 안 뜸");
  for (const w of [390, 320]) { await size(w); await sleep(250); const m = await ev(GS("bc-text")); ok(!m.btn || m.b.h >= 44, w + " 채우기 높이 " + JSON.stringify(m.b)); ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), w + " 가로 넘침"); }
});

await test(7, "Brainy 홈 대화 — 새 대화 예시 말 · 채우기만 · 안 보냄", async () => {
  await go("/home/index.html#today", HOME_SEED, 390);
  await waitFor(`document.querySelector('#app .head') && document.getElementById("chat-input").__bg`, 12000, "홈");
  await ev(`document.getElementById("fab").click(), 1`); await waitFor(`!document.getElementById("sheet").hidden`, 3000, "대화창");
  await ev(`document.querySelector('#sheet [data-act="chatnew"]').click(), 1`); await sleep(200);
  const g = await ev(GS("chat-input"));
  ok(g.ph === "오늘 뭐부터 해야 돼?" && g.btn && g.b.h >= 44, "새 대화 제안 " + JSON.stringify(g));
  const s0 = await sent();
  ok((await tap("#sheet .bg-take")) === true, "채우기를 못 누름");
  await sleep(500);
  ok((await ev(`document.getElementById("chat-input").value`)) === "오늘 뭐부터 해야 돼?", "안 채워짐");
  ok((await sent()) === s0, "채우기만 했는데 보내짐");
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), "가로 넘침");
});

await test(8, "강의 실습 · 광고 실습 — 열려도 예외 없음 · 부품 실림 · 옆 대화창 입력칸에 붙음", async () => {
  for (const app of ["course", "ad"]) {
    await go(`/${app}/index.html`, {}, 1280);
    await waitFor(`document.readyState === "complete" && window.BRAINY_GHOST && window.WT`, 12000, app + " 열림");
    await waitFor(`document.getElementById("bc-text") && document.getElementById("bc-text").__bg`, 12000, app + " 옆 대화창에 붙음");
    await sleep(800);
    const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l));
    ok(!bad.length, app + " 콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 300));
  }
});

await test(9, "높이 재기 — 입력칸 글은 그대로 · input 안 남 · 조합 중 안 건드림 · 채운 뒤 되돌리기", async () => {
  await go("/pw/index.html?solo=1#t/" + encodeURIComponent(N1), PW_SEED(ASK), 390);
  await waitFor(`window.BRAINY_GHOST && document.readyState === "complete"`, 12000, "부품");
  const LONG = "꾸민 제안 글이 좁은 칸에서 여러 줄로 접히도록 길게 쓴 문장이에요";
  const r = await ev(`(() => { const host = document.createElement("div"); host.style.cssText = "width:140px;position:relative"; const ta = document.createElement("textarea"); ta.rows = 1; ta.style.cssText = "width:140px;font:14px/20px sans-serif;padding:6px;box-sizing:border-box;resize:none"; host.appendChild(ta); document.body.appendChild(host);
    const D = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value"); let sets = 0, inputs = 0;
    Object.defineProperty(ta, "value", { configurable: true, get() { return D.get.call(this); }, set(v) { sets++; D.set.call(this, v); } });
    ta.addEventListener("input", () => inputs++);
    let X = ${JSON.stringify(LONG)}; const h1 = ta.offsetHeight; const g = BRAINY_GHOST.attach(ta, { get: () => ({ key: "k", text: X }) });
    const grown = ta.offsetHeight, ph = ta.placeholder; g.refresh(); g.refresh();
    ta.dispatchEvent(new CompositionEvent("compositionstart")); const compPh = ta.placeholder, compH = ta.style.height; ta.dispatchEvent(new CompositionEvent("compositionend"));
    return new Promise(res => setTimeout(() => { const before = { sets, inputs, h1, grown, ph, compPh, compH, probes: host.querySelectorAll("textarea").length };
      ta.focus(); const took = g.take(); const after = { took, val: D.get.call(ta), sets2: sets, inputs2: inputs };
      document.execCommand("undo"); const undone = D.get.call(ta); host.remove(); res(Object.assign(before, after, { undone })); }, 30)); })()`);
  ok(r.ph === LONG, "제안이 안 보임 " + JSON.stringify(r));
  ok(r.sets === 0 && r.inputs === 0, "재는 동안 입력칸 글을 바꿈 · input 이 남 " + JSON.stringify(r));
  ok(r.grown > r.h1, "좁은 칸이 안 늘어남 " + JSON.stringify(r));
  ok(r.probes === 1, "재는 복제 칸이 남아 있음 " + JSON.stringify(r));
  ok(r.compPh !== LONG, "조합 중에도 제안이 보임 " + JSON.stringify(r));
  ok(r.took && r.val === LONG && r.inputs2 >= 1, "채우기 " + JSON.stringify(r));
  ok(r.undone === "", "되돌리기로 채운 글이 안 빠짐 " + JSON.stringify(r));
  /* 실제 칸(320 폭)에서도 — 재는 동안 value 를 쓰지 않는다 */
  await size(320); await pw(PW_SEED(talk({ content: CHO("어느 쪽?", [LONG]) })), 320);
  const r2 = await ev(`(() => { const ta = document.getElementById("wt-in"), D = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value"); let sets = 0;
    Object.defineProperty(ta, "value", { configurable: true, get() { return D.get.call(this); }, set(v) { sets++; D.set.call(this, v); } });
    ta.__bg.refresh(); window.dispatchEvent(new Event("resize")); const out = { sets, ph: ta.placeholder, h: ta.offsetHeight, val: D.get.call(ta), extra: ta.parentNode.querySelectorAll("textarea").length }; delete ta.value; return out; })()`);
  ok(r2.ph === LONG && r2.sets === 0 && r2.val === "" && r2.extra === 1, "실제 칸 " + JSON.stringify(r2));
});

await test(10, "빈 같이 하기 — 빠른 말이 ○○ 틀 · 문을 여는 말뿐이면 칸 이름 첫 질문", async () => {
  await go("/pw/index.html?solo=1#t/" + encodeURIComponent(N1), Object.assign(PW_SEED(), { __gsBadChips: 1 }), 390);
  await waitFor(`document.readyState === "complete" && document.querySelector("#wt #wt-msgs") && document.getElementById("wt-in").__bg`, 12000, "작업실");
  await sleep(600);
  ok(await ev(`window.__gsWrapped === true`), "빠른 말 바꿔치기가 안 붙음");
  const g = await ev(GS("wt-in"));
  ok(g.ph === "「" + N1 + "」 뭐부터 하면 돼?" && g.btn, "칸 이름 첫 질문 " + JSON.stringify(g));
  const s0 = await sent(); ok((await tap("#wt .bg-take")) === true, "채우기를 못 누름"); await sleep(400);
  ok((await ev(`document.getElementById("wt-in").value`)) === "「" + N1 + "」 뭐부터 하면 돼?" && (await sent()) === s0, "채우기만 · 안 보냄");
});

await test(11, "강의 실습 · 광고 실습 실제 같이 하기 — 예상 답안 · 빠른 말 · 확인 문제엔 비움 · 안 보냄", async () => {
  const RQ = (o) => "가는 이렇게 해요.\n```report\n" + JSON.stringify(Object.assign({ say: "꾸민", next: "꾸민 다음 걸음" }, o)) + "\n```";
  const doc = c => ({ at: iso(), title: "꾸민", turns: [{ role: "user", content: "꾸민 질문", at: iso(-120e3) }, { role: "assistant", content: c, at: iso(-110e3) }], past: [] });
  const APPS = [
    { name: "광고", path: "/ad/index.html#book/1-1", k: "ad.talk/1-1" },
    { name: "강의", path: "/course/index.html#book/0", k: "cr.talk/cA-b0" }];
  for (const A of APPS) {
    const open = async (talkDoc, w = 390) => {
      const seed = Object.assign({}, PX_SEED); delete seed[A.k]; if (talkDoc) seed[A.k] = talkDoc;
      await go(A.path, seed, w);
      await waitFor(`document.readyState === "complete" && document.querySelector("#wt #wt-msgs") && document.getElementById("wt-in") && document.getElementById("wt-in").__bg`, 12000, A.name + " 같이 하기");
      await waitFor(`!/불러오는 중/.test(document.getElementById("wt-msgs").textContent)`, 8000, A.name + " 대화 불러옴");
      await sleep(600);
      return ev(GS("wt-in"));
    };
    let g = await open(null);
    ok(g.btn && g.ph && !GATE.test(g.ph) && g.ph.charAt(0) !== "/" && !/○○/.test(g.ph), A.name + " 빈 대화 빠른 말 " + JSON.stringify(g));
    g = await open(doc(CHO("두 안 중 어느 쪽?", ["꾸민 가 안", "꾸민 나 안"])));
    ok(g.ph === "꾸민 가 안" && g.btn, A.name + " 예상 답안 " + JSON.stringify(g));
    const s0 = await sent(); const tp = await tap("#wt .bg-take"); ok(tp === true, A.name + " 채우기를 못 누름 " + tp + " " + JSON.stringify(g)); await sleep(500);
    ok((await ev(`document.getElementById("wt-in").value`)) === "꾸민 가 안" && (await sent()) === s0, A.name + " 채우기만 · 안 보냄");
    g = await open(doc(RQ({ quiz: { q: "꾸민 물음", pick: ["꾸민 보기 가", "꾸민 보기 나"], answer: "꾸민 보기 가", why: "꾸민 근거" } })));
    ok(!g.btn && !g.on, A.name + " report.quiz 에 제안 " + JSON.stringify(g));
    g = await open(doc(RQ({ decide: [{ kind: "quiz", q: "꾸민 물음", pick: ["꾸민 보기 가", "꾸민 보기 나"] }] })));
    ok(!g.btn && !g.on, A.name + " decide kind quiz 에 제안 " + JSON.stringify(g));
    g = await open(doc(RQ({})), 1280);
    ok(g.ph === "「꾸민 다음 걸음」 어떻게 하면 돼?" && g.btn, A.name + " 1280 다음 " + JSON.stringify(g));
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), A.name + " 가로 넘침");
  }
});

summary();
chrome.close();
server.close();
process.exit();
