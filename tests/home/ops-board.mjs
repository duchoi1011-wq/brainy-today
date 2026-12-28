#!/usr/bin/env node
/* 🛰 업무 판 네 칸 · ⏱ 화면 체류 — 화면 시험 (2026-12-25 동욱 승인 업무판 개편)
   조립한 home/index.html 을 머리 없는 Chrome 으로, 서버는 가짜(tests/px/fake-supabase.js). 꾸민 자료만(맥 실행기 판과 같은 글 꼴 · 실제 업무 이름 없음) · 바깥 연결 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/home/ops-board.mjs        (한 가지만: node tests/home/ops-board.mjs 2)
   1 네 칸 — 결정 → 직접 → AI → 참고 차례 · 작은 묶음 · 결정 줄 글 · 딱지(자료 필요 · 준비만 함 · 뒤에 정할 것) · 누락 막는 한 줄 · 실습 · 빈 표 · 대기는 내 결정 아님
   2 기존 연결 — 줄 누르면 자세히(결재서 칸) · 주소 · 접힌 칸 항목을 주소로 열면 그 칸 펼침 · 칸 거르기에 숨은 항목을 주소로 열면 거르기 풂 · 🧭 업무별 목표 · 전체 · 새로고침 뒤 고른 칸 그대로
   3 폰 390 · 320(터치) · 컴퓨터 1280 — 가로 넘침 없음 · 누를 곳 44px · 네 칸 2×2 / 4칸 · 폰 첫 화면에 네 칸과 첫 결정 줄
   4 ⏱ 화면 체류 — 보이는 동안만 쌓임 · 다른 탭이면 안 쌓임 · 연 항목 칸별 · 서버로 안 보냄 · 복사 글에 항목 이름 없음 · 지우기
   5 ▶ 자동 진행 칸 · 6 위 머리 짧게(2026-12-27) — 지금 상태 한 칸 · ⚙ 설정 · 기록 · 안내 접기(폰은 목록 아래) · 📒 단추 · 넘침 · 44px */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as BASE_SEED } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const NOW = Date.now();
/* 결재 한 장(ask) — 맥이 맥락을 확인해 올린 검토만 승인할 수 있다(계약 src/home-ops.js) */
const ASK_USE = { v: 1, kind: "use", ok: true, code: "", why: "", n: 1, of: 3, look: "가상 준비 자료", body: [], q: "이 자료를 그대로 쓰고 다음으로 넘어갈까요?", rec: "", then: "다음 단계를 준비해요", prev: null, made: null };
const it = (id, state, x) => Object.assign(state === "review" ? { ask: ASK_USE } : {}, { id, title: "가상 " + id, project: "가상 프로젝트", kind: "task", state, step: "다음 단계 " + id, reason: "", href: "", rev: "r1", summary: "", text: "", updatedAt: NOW - 60000 }, x || {});
/* 맥 실행기 글 꼴 그대로(review_reason · 초안 「## 남은 결정·실행 (동욱)」 · 옛 「## 동욱이 확인·결정할 것」 · local_material) */
const R_DEC = "후속 1단계까지 미리 준비 · 동욱 결정이 걸린 단계 — 초안의 「남은 결정·실행」 2건만 보고 정해 주세요 · 컨펌하면 다음 단계, 고칠 점은 의견으로";
const R_ASK = (n) => "후속 1단계까지 미리 준비 · 내부 준비자료라 자료 자체는 따로 확정할 필요 없어요 — 동욱 몫은 「남은 결정·실행」 " + n + "건 · 컨펌은 다음 단계로 넘길 때만";
const R_USE = "내부 준비자료라 따로 확정할 필요 없이 바로 써도 돼요 — 다음 단계로 넘길 때만 컨펌(태스크 완료 아님) · 고칠 점은 의견으로";
const R_EXT = "바깥 일(게시·발송·결제·로그인·신청 등) 단계 — 판·대상을 정한 동욱의 명시 지시와 기존 검수 뒤 동욱이 직접. 실행기는 준비 체크자료만 만들어요.";
const draft = (asks, more = "") => `요약: 가상 요약\n> 기준판 0000 · AI 초안\n\n## 초안\n### 1. 가상 표\n| 칸 | 값 |\n|---|---|\n| 가 | |\n${more}\n## 자체 검수\n- 가상\n\n## 남은 결정·실행 (동욱)\n${asks.map(a => "- " + a).join("\n")}\n\n## 근거로 쓴 자료\n- 가상 노트`;
const BOARD = { version: 1, updatedAt: NOW - 30000, paused: false, acks: {}, items: [
  it("d-pick", "review", { title: "가상 모집 문구 정하기", reason: R_ASK(2), summary: "날짜는 복수 선택으로 받는 안을 권하며 장소는 빈칸인 문구 초안입니다.", text: draft(["결정: 장소, 비용, 보낼 문구(A 또는 B)", "실행(바깥 일): 승인한 문구를 보내기"]), updatedAt: NOW - 1000 }),
  it("d-reco", "review", { title: "가상 공연 현황", kind: "project", project: "가상 공연", reason: R_USE, step: "현황 점검과 다음 태스크 후보 초안", summary: "기한까지 6일 남아 「날짜 확정」을 먼저 열기를 제안합니다.", text: "## 초안\n### 다음 태스크 후보\n**1. 가상 날짜 확정 (추천)**\n- 왜: 가상\n**2. 가상 곡 고르기**\n- 왜: 가상\n\n## 동욱이 확인·결정할 것\n- 날짜가 정해졌나요?" }),
  it("p-learn", "review", { title: "가상 01 실습 기준 쓰기", reason: R_DEC, step: "CH01-01 시험 기준 쓰기 — 초안만", summary: "시험 기준과 채점표를 초안으로 만들었습니다.", text: draft(["결정: 채점 기준을 이대로 쓸지 정해 주세요", "실행: 두 답을 받아 채점하기"]) }),
  it("c-later", "review", { title: "가상 키 처리 정하기", reason: R_ASK(2), step: "시험 대상에서 확인 경로가 정상인지 확인한다.", summary: "확인 순서표와 사용처 점검표를 만들었습니다.", text: draft(["결정: 사용처 점검 후 이전 키를 유지할지 정하기", "실행(바깥 일): 앱에서 시험 요청 보내고 점검표 채우기"]) }),
  it("l-lack", "review", { title: "가상 거래처 대조하기", reason: R_USE, step: "기존 주문 자료를 대조한다.", summary: "거래 자료가 붙어 있지 않아 모두 미확인이며 대조용 표를 준비했습니다.", text: "## 초안\n표\n\n## 동욱이 확인·결정할 것\n- 자료가 어디 있는지 알려 주세요." }),
  it("f-field", "review", { title: "가상 식당 상담하기", reason: R_USE, step: "식당 한 곳과 대화하고 주문량을 노트에 남긴다.", summary: "방문해 묻고 적는 현장용 초안입니다.", text: "## 초안\n가상" }),
  it("x-ext", "blocked", { title: "가상 광고 집행하기", reason: R_EXT, step: "소재 2개로 집행 시작", summary: "바깥 일 단계 — 준비 체크자료만 · 소재 2개로 집행 시작", text: "## 지금 단계\n가상" }),
  it("e-err", "error", { title: "가상 오류 난 일", reason: "AI 초안 실패: 가상 (시간 초과)" }),
  it("w-ai", "waiting", { title: "가상 차례 기다림", reason: "AI 초안 차례 대기 — 앞에 3개 (프로젝트·강의별로 돌아가며)", summary: "로컬 체크자료 — AI 초안 전" }),
  it("h-hold", "waiting", { title: "가상 판정 기다림", reason: "판정 대기 — 가상 다른 일과 겹침" }),
  it("r-point", "waiting", { title: "가상 강의 묶음", kind: "course", project: "가상 강의", reason: "남은 실습 칸은 모두 연결 태스크에서 진행 중 — 태스크 항목에서 봐요 (중복 방지)", step: "" }),
  it("n-fin", "waiting", { title: "가상 끝난 편집", reason: "완료 기준이 모두 체크됨 — 태스크 완료 처리는 동욱이 노트에서 직접", step: "" }),
  it("a-done", "accepted", { title: "가상 확정한 자료", summary: "가상 확정 요약" }),
  it("q-prep", "review", { title: "가상 문구 정리안", reason: R_USE, step: "문구 후보를 세 줄로 다듬는다.", summary: "세 줄 문구 후보를 다듬었습니다.", text: "## 초안\n가상" })
] };
const SEED = JSON.parse(JSON.stringify(BASE_SEED)); SEED["ops.board/main"] = BOARD;
// 가상 업무가 열린 뒤의 전체 태스크 목록으로 오인되지 않게 자료 순서를 고정한다.
SEED["snapshot/main"].tasksUpdatedAt = new Date(NOW - 86400000).toISOString();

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
await P.send("Page.enable"); await P.send("Runtime.enable"); await P.send("Network.enable");
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true });
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { window.__asked = (window.__asked || 0) + 1; return true; };` });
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
    await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
    await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(100);
  }
  await P.send("Page.navigate", { url: BASE + path }); await sleep(200);
}
const homeReady = `document.querySelector('#app .head') && !/불러오는 중/.test(document.querySelector('#app').textContent.slice(0, 600))`;
async function home(hash, fresh = true) { await go("/home/index.html" + hash, { fresh }); await waitFor(homeReady, 12000, "홈 화면"); await sleep(300); }
async function hop(hash) { await ev(`(location.hash = ${JSON.stringify(hash)}, true)`); await sleep(350); }
const ok = (c, m) => { if (!c) throw new Error(m); };
const results = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  logs.length = 0;
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const txt = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const click = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
const opsReady = `document.querySelector('#today-ops') && document.querySelector('#ops-lanes') && document.querySelector('[data-act="opscmd"][data-a="pause"]') && !document.querySelector('[data-act="opscmd"][data-a="pause"]').disabled`;
const laneOf = (sel) => ev(`[...document.querySelectorAll(${JSON.stringify(sel)} + ' .ops-row')].map(r => r.id.replace('ops-i-', ''))`);

await test(1, "네 칸 — 차례 · 작은 묶음 · 결정 줄 · 딱지 · 누락 막는 한 줄 · 실습 · 대기는 내 결정 아님", async () => {
  await home("#today/ops"); await waitFor(opsReady, 8000, "업무 화면");
  const cells = await ev(`[...document.querySelectorAll('.ops-lc')].map(b => b.getAttribute('aria-label'))`);
  ok(/^내 결정 2개 — 사업 방향 · 정책 · 지출 · 바깥 관문 · 영상 대본 수는 못 읽음$/.test(cells[0]) && /^직접 할 일 7개 — 오류 1 · 밖에서 할 일 1 · 자료 필요 1 · 실습 1 · 현장 1 · 실측 1 · 마무리 1$/.test(cells[1]) && /^AI가 처리한 일 4개 — AI 준비 1 · 확정 1 · 대기 2$/.test(cells[2]) && /^참고자료 1개 — 참고 1$/.test(cells[3]), "칸 " + JSON.stringify(cells));
  ok((await ev(`[...document.querySelectorAll('.ops-lane')].map(s => s.id).join("|")`)) === "ops-lane-decide|ops-lane-do|ops-lane-ai|ops-lane-ref", "칸 차례");
  ok(await ev(`[...document.querySelectorAll('#ops-lane-ai .ops-row, #ops-lane-ref .ops-row')].every(r => r.getBoundingClientRect().height === 0)`), "AI 처리 · 참고는 접힘");
  ok(JSON.stringify(await laneOf("#ops-lane-decide")) === JSON.stringify(["d-pick", "d-reco"]), "내 결정 = 조건 없는 결정 · AI 추천안");
  const doIds = await laneOf("#ops-lane-do");
  ok(JSON.stringify(doIds) === JSON.stringify(["e-err", "x-ext", "l-lack", "p-learn", "f-field", "c-later", "n-fin"]), "직접 할 일 — 오류 · 외부 · 자료 먼저, 실습 · 앞일에 달린 결정도 여기 " + JSON.stringify(doIds));
  const aiIds = await laneOf("#ops-lane-ai"), refIds = await laneOf("#ops-lane-ref");
  ok(JSON.stringify(aiIds.slice(0, 2)) === JSON.stringify(["q-prep", "a-done"]) && JSON.stringify(aiIds.slice(2).sort()) === JSON.stringify(["h-hold", "w-ai"]) && JSON.stringify(refIds) === JSON.stringify(["r-point"]), "AI 처리(AI 준비 · 확정 · 대기) · 참고 " + JSON.stringify([aiIds, refIds]));
  const d1 = await txt("#ops-i-d-pick .ops-l2");
  ok(/^결정: 장소 · 비용 · 보낼 문구\(A 또는 B\)$/.test(d1), "결정 줄 글 " + d1);
  ok(/뒤에 정할 것 1/.test(await txt("#ops-i-c-later .ops-tags")) && /자료 필요/.test(await txt("#ops-i-l-lack .ops-pill")) && /준비만 함 · 실행 안 함/.test(await txt("#ops-i-x-ext .ops-tags")), "딱지");
  const note = await txt(".ops-lnote");
  ok(/오류 1 · 밖에서 할 일 남음 1 · 자료 필요 1/.test(note) && /다른 업무는 계속 진행할 수 있어요/.test(note), "누락 막는 한 줄 " + note);
});

await test(2, "기존 연결 — 자세히 · 주소 · 접힌 칸 · 칸 거르기 풀기 · 업무별 목표 · 새로고침 뒤 칸", async () => {
  await size(390, 844, true);
  try {
    await home("#today/ops"); await waitFor(opsReady, 8000, "업무 화면");
    await click("#ops-i-d-pick .ops-head"); await waitFor(`document.querySelector('#ops-i-d-pick .ops-inline #ops-d-d-pick')`, 4000, "줄 아래 자세히");
    ok((await ev("location.hash")) === "#today/ops/d-pick", "주소");
    ok(await ev(`!!document.querySelector('#ops-d-d-pick [data-a="accept"]')`), "자세히의 확정 단추 그대로");
    await hop("#today/ops/a-done"); await waitFor(`document.querySelector('#ops-d-a-done')`, 4000, "접힌 AI 칸 항목");
    ok(await ev(`document.querySelector('#ops-i-a-done').getBoundingClientRect().height > 0`), "접힌 칸 항목을 주소로 열면 그 칸 펼침");
    await hop("#today/ops"); await click('.ops-lc.l-decide'); await sleep(250);
    ok((await ev(`document.querySelectorAll('.ops-row').length`)) === 2, "내 결정만");
    await hop("#today/ops/x-ext"); await waitFor(`document.querySelector('#ops-d-x-ext')`, 4000, "칸 밖 항목");
    ok(!/거른 결과/.test(await txt("#ops-n")), "칸 거르기에 숨은 항목을 주소로 열면 거르기 풂");
    ok(await ev(`!!document.querySelector('.ops-ovf')`), "🧭 업무별 목표 그대로");
    await hop("#today/ops"); await click('.ops-lc.l-do'); await sleep(200);
    await home("#today/ops", false); await waitFor(opsReady, 8000, "다시 연 업무 화면");
    ok((await ev(`document.querySelector('.ops-lc.l-do').getAttribute('aria-pressed')`)) === "true" && /거른 결과 7개/.test(await txt("#ops-n")), "새로고침 뒤 고른 칸 그대로");
    await click('[data-act="opsclear"]'); await sleep(150);
  } finally { await size(1280, 900); }
});

await test(3, "폰 390 · 320(터치) · 컴퓨터 1280 — 넘침 · 44px · 칸 배치 · 첫 화면", async () => {
  for (const [w, h, m] of [[390, 844, true], [320, 640, true], [1280, 900, false]]) {
    await size(w, h, m);
    await home("#today/ops"); await waitFor(opsReady, 8000, "업무 화면 " + w);
    const r = await ev(`(() => {
      const VIS = e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; };
      const cells = [...document.querySelectorAll('.ops-lc')].map(b => b.getBoundingClientRect());
      return { over: document.documentElement.scrollWidth - innerWidth,
        wide: [...document.querySelectorAll('#app .ops-lanes *, #app .ops-list *, #app .ops-dwf *')].filter(VIS).filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.ops-dw-w')).map(e => e.className).slice(0, 4),
        small: [...document.querySelectorAll('#app .ops-lanes button, #app .ops-list .ops-head, #app .ops-dwf button')].filter(VIS).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 16)),
        cols: new Set(cells.map(c => Math.round(c.top))).size, firstRow: document.querySelector('#ops-decide .hf-it').getBoundingClientRect().top, ih: innerHeight,
        above: [...document.querySelectorAll('#today-ops > *, #ops-lanes > *, .ops-lnote > *')].map(e => [e.id || e.className.split(' ')[0] || e.tagName, Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().height)]).filter(a => a[2] > 0) };
    })()`);
    ok(r.over <= 1 && !r.wide.length, `${w} 가로 넘침 ${r.over} ${JSON.stringify(r.wide)}`);
    if (m) ok(!r.small.length, `${w} 44px 안 되는 것 ${JSON.stringify(r.small)}`);   /* 누를 곳 44px 은 터치 화면 기준(앱 기준과 같음) */
    ok(w <= 600 ? r.cols === 2 : r.cols === 1, `${w} 네 칸 줄 수 ${r.cols}`);
    if (w === 390) ok(r.firstRow < r.ih - 60, `390 첫 결정 줄이 첫 화면 밖 ${Math.round(r.firstRow)} / ${r.ih} ${JSON.stringify(r.above)}`);
  }
  await size(1280, 900);
});

await test(4, "⏱ 화면 체류 — 보이는 동안만 · 다른 탭이면 안 쌓임 · 연 항목 · 서버 안 보냄 · 복사 글 이름 없음 · 지우기", async () => {
  await home("#today/ops"); await waitFor(opsReady, 8000, "업무 화면");
  const vis = () => ev(`(() => { const r = JSON.parse(localStorage.getItem("brainy-ops-dwell") || "null"); if (!r) return -1; const k = Object.keys(r.days).sort().pop(); return r.days[k].vis; })()`);
  await sleep(11500);
  await hop("#today/run"); await sleep(300);
  const v1 = await vis();
  ok(v1 >= 9000 && v1 <= 16000, "보이는 동안 쌓임 " + v1);
  await sleep(6000);
  const v2 = await vis();
  ok(v2 - v1 <= 200, "다른 탭에선 안 쌓임 " + v1 + " → " + v2);
  await hop("#today/ops"); await sleep(300);
  await click("#ops-i-d-pick .ops-head"); await sleep(300);
  await hop("#today/run"); await sleep(300);
  const open = await ev(`(() => { const r = JSON.parse(localStorage.getItem("brainy-ops-dwell")); const k = Object.keys(r.days).sort().pop(); return r.days[k].open.decide + "/" + r.days[k].ses; })()`);
  ok(/^1\/[12]$/.test(open), "연 항목(결정 칸) · 연 횟수 " + open);
  ok((await ev(`window.__FAKELOG.filter(x => /dwell|체류/.test(JSON.stringify(x))).length`)) === 0, "서버로 안 보냄");
  const t = await ev(`OPSL.dwText(JSON.parse(localStorage.getItem("brainy-ops-dwell")), Date.now())`);
  ok(/실제 업무 시간이 아님/.test(t) && !/가상/.test(t) && t.split("\n").length === 9, "복사 글 — 이름 없음 · 7일 + 합계: " + t.split("\n")[0]);
  await hop("#today/ops"); await sleep(200);
  if (!(await ev(`!!document.querySelector('.ops-dwf .fold.open')`))) await click('.ops-dwf .fhead');
  await sleep(150);
  ok(/실제 업무 시간이 아니에요/.test(await txt(".ops-dwf")) && (await ev(`document.querySelectorAll('.ops-dw tbody tr').length`)) === 7, "표 · 안내");
  await click('[data-act="opsdwclear"]'); await sleep(250);
  ok((await ev(`Object.keys(JSON.parse(localStorage.getItem("brainy-ops-dwell")).days).length`)) <= 1 && /지웠어요/.test(await txt(".ops-dwf")), "지우기");
});

await test(5, "▶ 자동 진행 — 위 단추 · 진행 칸 · 넘긴 일 열기 · 맥락 줄 · 폰 넘침 · 44px · 멈춤 명령 한 번", async () => {
  const B2 = JSON.parse(JSON.stringify(BOARD));
  B2.caps = ["delegate", "itemPause", "context", "refresh"];
  B2.delegate = { on: true, id: "c9", startedAt: NOW - 15 * 60000, resumeAt: 0, end: "", status: "한 바퀴 — 초안 2 · 미리 준비 1", made: 2, prepped: 1, refreshed: 1, failed: 0, rounds: 1, handedBy: { decide: 2, me: 1 } };
  const set = (id, x) => Object.assign(B2.items.find(y => y.id === id), x);
  set("d-pick", { context: { why: "가상 모임을 열려면 문구가 먼저 필요해요", before: ["가상 장소 알아보기 (12/20 끝) — 후보 3곳 정리"], done: [], log: ["가상 기록 한 줄"], accepted: [] }, delegate: { did: "원본이 바뀌어 초안 새 판", kind: "decide", handoff: "내가 정할 것 — 장소, 비용, 보낼 문구" } });
  set("p-learn", { delegate: { did: "", kind: "decide", handoff: "내가 정할 것 — 채점 기준" } });
  set("x-ext", { delegate: { did: "준비 체크자료 만듦", kind: "me", handoff: "바깥 일 — 직접 해요(집행은 하지 않았어요)" } });
  set("q-prep", { paused: true });
  await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = Object.assign({}, window.__SEED, { "ops.board/main": ${JSON.stringify(B2)} });` });
  for (const [w, h, m] of [[390, 844, true], [320, 640, true], [1280, 900, false]]) {
    await size(w, h, m);
    await home("#today/ops"); await waitFor(`document.querySelector('[data-act="opscmd"][data-a="undelegate"]') && !document.querySelector('[data-act="opscmd"][data-a="undelegate"]').disabled`, 8000, "자동 진행 종료 단추 " + w);
    const r = await ev(`(() => {
      const VIS = e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; };
      return { over: document.documentElement.scrollWidth - innerWidth, panel: (document.querySelector('.ops-dg') || {}).textContent || "", more: (document.querySelector('.ops-more') || {}).textContent || "",
        wide: [...document.querySelectorAll('#app .ops-top *')].filter(VIS).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 4),
        small: [...document.querySelectorAll('#app .ops-th-acts button, #app .ops-dg .fhead')].filter(VIS).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 16)),
        dg: Math.round(document.querySelector('.ops-dg').getBoundingClientRect().height) };
    })()`);
    ok(r.over <= 1 && !r.wide.length, `${w} 가로 넘침 ${r.over} ${JSON.stringify(r.wide)}`);
    if (m) ok(!r.small.length, `${w} 44px 안 되는 것 ${JSON.stringify(r.small)}`);
    ok(/자동 진행 중/.test(r.panel) && !/초안 2/.test(r.panel) && /초안 2 · 새 판 1 · 미리 준비 1 · 넘긴 일 3/.test(r.more), `${w} 진행 칸(짧게) · 셈은 ⚙ 접기 안 ${r.panel.slice(0, 120)}`);
    ok(r.dg < (w <= 400 ? 200 : 160), `${w} 진행 칸 높이 ${r.dg}`);
    ok(/자동 진행 중/.test(await txt("#ops-strip")) || !(await ev(`!!document.querySelector('#ops-strip')`)), "첫 화면 알약");
  }
  await size(390, 844, true); await home("#today/ops"); await waitFor(`document.querySelector('.ops-dg .fhead')`, 8000, "진행 칸");
  await click(".ops-dg .fhead"); await sleep(200);
  ok(/바깥 일 — 직접 해요/.test(await txt(".ops-dg")), "넘긴 일 — 까닭");
  await click('.ops-dg-a[data-id="d-pick"]'); await sleep(400);
  const d = await txt("#ops-d-d-pick");
  ok(/왜 시작했나/.test(d) && /가상 모임을 열려면/.test(d) && /최근 끝낸 다른 태스크/.test(d) && /가상 장소 알아보기/.test(d) && /자동 진행/.test(d) && /원본이 바뀌어 초안 새 판/.test(d), "넘긴 일 열기 → 자세히(왜 시작했나 · 최근 끝낸 다른 태스크 · 자동 진행) " + d.slice(0, 200));
  ok((await ev(`!!document.querySelector('#ops-d-d-pick [data-a="pauseOne"]')`)), "이 일 자동 진행 스위치");
  const before = await ev(`window.__FAKELOG.length`);
  await click('[data-act="opscmd"][data-a="undelegate"]'); await sleep(200); await click('[data-act="opscmd"][data-a="undelegate"]'); await sleep(700);
  const puts = await ev(`(() => { const d = window.__fakeDocs(); return window.__FAKELOG.slice(${before}).filter(x => x[0] === "insert" && String(x[1]).indexOf("ops.cmd/") === 0 && d[x[1]] && d[x[1]].data.action === "undelegate" && d[x[1]].data.itemId === "").length; })()`);
  ok(puts === 1, "멈춤 명령 한 번만 " + puts);
  ok(!logs.length, "콘솔 오류 " + JSON.stringify(logs.slice(0, 3)));
  await size(1280, 900);
});

await test(6, "위 머리 짧게(2026-12-27) — 지금 상태 한 칸 · ⚙ 설정 · 기록 · 안내 접기(폰은 목록 아래) · 📒 단추 늘 · 넘침 · 44px · 390 첫 화면에 네 칸", async () => {
  const B3 = JSON.parse(JSON.stringify(BOARD));
  B3.paused = true; B3.caps = ["delegate", "itemPause", "missionPause", "context", "refresh"];
  B3.delegate = { on: false, id: "c8", startedAt: NOW - 26 * 3600000, resumeAt: 0, end: "user", status: "가상 — 자동 진행을 껐어요 · 만든 자료는 그대로", made: 0, prepped: 0, refreshed: 1, failed: 0, rounds: 3, handedBy: { decide: 1, me: 1 } };
  Object.assign(B3.items.find(y => y.id === "d-pick"), { delegate: { did: "가상 초안 새 판", kind: "decide", handoff: "내가 정할 것 — 가상" } });
  Object.assign(B3.items.find(y => y.id === "x-ext"), { delegate: { did: "", kind: "me", handoff: "바깥 일 — 가상" } });
  await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = Object.assign({}, window.__SEED, { "ops.board/main": ${JSON.stringify(B3)} });` });
  for (const [w, h, m] of [[390, 844, true], [320, 640, true], [1280, 900, false]]) {
    await size(w, h, m);
    await home("#today/ops"); await waitFor(`document.querySelector('#ops-lanes') && document.querySelector('[data-act="opscmd"][data-a="resume"]') && !document.querySelector('[data-act="opscmd"][data-a="resume"]').disabled`, 8000, "업무 화면 " + w);
    const r = await ev(`(() => {
      const VIS = e => { const r = e && e.getBoundingClientRect(); return !!r && r.height > 0 && r.width > 0; };
      const top = document.querySelector('.ops-top'), more = document.querySelector('.ops-more'), list = document.querySelector('#ops-list'), now = document.querySelector('.ops-now');
      return { over: document.documentElement.scrollWidth - innerWidth, topH: Math.round(top.getBoundingClientRect().height), nowT: (now || {}).textContent || "", inTop: !!(more && top.contains(more)),
        afterList: !!(more && list && (list.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING)), moreOpen: !!(more && more.querySelector('.fold.open')),
        topTxt: top.textContent, gob: VIS(document.querySelector('.lrn-gob')), lrnVis: VIS(document.querySelector('#lrn-go')),
        od: Math.round(document.querySelector('#ops-decide .hf-it').getBoundingClientRect().top), lanes: Math.round(document.querySelector('#ops-lanes').getBoundingClientRect().top), nowH: Math.round(now.getBoundingClientRect().height), ih: innerHeight,
        small: [...document.querySelectorAll('#app .ops-top button, #app .ops-more .fhead, #app .ops-now .fhead, #app .lrn-gob')].filter(VIS).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 16)),
        wide: [...document.querySelectorAll('#app .ops-top *, #app .ops-more *')].filter(VIS).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 4) };
    })()`);
    ok(r.over <= 1 && !r.wide.length, `${w} 가로 넘침 ${r.over} ${JSON.stringify(r.wide)}`);
    if (m) ok(!r.small.length, `${w} 44px 안 되는 것 ${JSON.stringify(r.small)}`);
    ok(/⏸ 전체 일시정지 새 일 시작 안 함/.test(r.nowT) && /■ /.test(r.nowT) && /넘긴 일 2/.test(r.nowT), `${w} 지금 상태 한 칸 ${r.nowT.slice(0, 120)}`);
    ok(!/가상 — 자동 진행을 껐어요/.test(r.topTxt) && !/자동 진행으로 한 일/.test(r.topTxt) && !/⚙ 자동 진행 설정/.test(r.topTxt.replace(/⚙ 설정 · 기록 · 안내[\s\S]*$/, "")) || r.inTop, `${w} 위 머리에 기록 · 설정 글 없음`);
    ok(!r.moreOpen && r.gob && !r.lrnVis, `${w} 접힘 · 📒 단추 보임 · 학습 줄은 접기 안`);
    if (w <= 600) { ok(!r.inTop && r.afterList, `${w} 폰 — 접기는 목록 아래`); ok((w !== 390 || r.od < r.ih - 120) && r.nowH <= (w < 360 ? 200 : 170), `${w} 내가 정할 것이 첫 화면 밖이거나 상태 칸이 큼 — ${r.od} / ${r.ih} · 상태 칸 ${r.nowH}`); }
    else { ok(r.inTop && r.topH < 260, `${w} 넓은 화면 — 접기는 위 머리 · 높이 ${r.topH}`); }
    await click('.ops-more .fhead'); await sleep(200);
    const o = await ev(`(() => { const VIS = e => { const r = e && e.getBoundingClientRect(); return !!r && r.height > 0; }; const m = document.querySelector('.ops-more'); return { auto: VIS(m.querySelector('.ops-auto')), lrn: VIS(m.querySelector('#lrn-go')), did: /자동 진행으로 한 일 1/.test(m.textContent), st: /가상 — 자동 진행을 껐어요/.test(m.textContent), exp: m.querySelector('.fhead').getAttribute('aria-expanded') }; })()`);
    ok(o.auto && o.lrn && o.did && o.st && o.exp === "true", `${w} 펼치면 설정 · 학습 줄 · 한 일 · 상태 글 ${JSON.stringify(o)}`);
    await click('.ops-more .fhead'); await sleep(100);
  }
  ok(!logs.length, "콘솔 오류 " + JSON.stringify(logs.slice(0, 3)));
  await size(1280, 900);
});

await test(7, "미션 고름(2026-12-27 2차) — 요약은 이름 · 프로젝트 · 풀기 + 경고만, 상세 접힘 · 390 · 320 첫 화면에 네 칸 · 넘침 · 44px", async () => {
  const B4 = JSON.parse(JSON.stringify(BOARD));
  B4.paused = true; B4.caps = ["delegate", "itemPause", "missionPause", "context", "refresh"];
  B4.delegate = { on: false, id: "c9", startedAt: NOW - 26 * 3600000, resumeAt: 0, end: "user", status: "가상 끝", made: 1, prepped: 0, refreshed: 0, failed: 0, rounds: 1, handedBy: { decide: 1 } };
  const pick = B4.items.filter(y => y.kind === "task" || !y.kind).slice(0, 3);
  pick.forEach((y, i) => Object.assign(y, { missionId: "m-1", missionRev: "mr1", mission: "가상 미션", missionPaused: true, project: pick[0].project }));
  Object.assign(pick[0], { delegate: { did: "", kind: "decide", handoff: "가상 결정" } });
  await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = Object.assign({}, window.__SEED, { "ops.board/main": ${JSON.stringify(B4)} });` });
  for (const [w, h] of [[390, 844], [320, 640]]) {
    await size(w, h, true);
    /* 사람처럼 — 업무 화면에서 「미션별로 보기」 단추를 눌러 고른다(폰은 요약으로 스크롤) */
    await home("#today/ops"); await waitFor(`document.querySelector('[data-act="opsmis"][data-v="mid/m-1"]')`, 8000, "미션 단추 " + w);
    await click('[data-act="opsmis"][data-v="mid/m-1"]'); await waitFor(`document.querySelector('#ops-mis.on') && document.querySelector('#ops-lanes')`, 8000, "미션 요약 " + w); await sleep(200);
    const r = await ev(`(() => {
      const VIS = e => { const r = e && e.getBoundingClientRect(); return !!r && r.height > 0 && r.width > 0; };
      const m = document.querySelector('#ops-mis'), lanes = document.querySelector('#ops-lanes .ops-lane, #ops-lanes'), now = document.querySelector('.ops-now');
      const fh = m.querySelector('.ops-mis-more .fhead');
      return { over: document.documentElement.scrollWidth - innerWidth, ih: innerHeight, lanes: Math.round(lanes.getBoundingClientRect().top), misH: Math.round(m.getBoundingClientRect().height),
        nowT: (now ? [...now.querySelectorAll('p, .fhead .ft')].filter(VIS).map(e => e.textContent).join(" ") : "").replace(/\s+/g, " ").trim(), exp: fh && fh.getAttribute('aria-expanded'), clear: VIS(m.querySelector('[data-act="opsmisclear"]')),
        al: (m.querySelector('.ops-mis-al') || {}).textContent || "", lay: [...document.querySelectorAll('#app .ops-top, #app .ops-th, #app .ops-warns, #app .ops-now, #app .ops-cmds, #app .ops-bar, #app .ops-misbar, #app #ops-mis, #app .ops-sum, #app #ops-lanes')].filter(VIS).map(e => (e.id || e.className).slice(0, 14) + ":" + Math.round(e.getBoundingClientRect().top) + "+" + Math.round(e.getBoundingClientRect().height)).join(" "), hubVis: VIS([...m.querySelectorAll('p')].find(p => /허브에 적힌|이 미션 업무 판에/.test(p.textContent))),
        small: [...m.querySelectorAll('button')].filter(VIS).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 16)),
        wide: [...document.querySelectorAll('#app .ops-top *, #app #ops-mis *')].filter(VIS).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className).slice(0, 4) };
    })()`);
    if (process.env.SHOTS) { const sh = await P.send("Page.captureScreenshot", { format: "png" }); (await import("fs")).writeFileSync(join(process.env.SHOTS, "ops-mis-" + w + ".png"), Buffer.from(sh.data, "base64")); }   /* 화면 사진: SHOTS=폴더 */
    ok(r.over <= 1 && !r.wide.length, `${w} 가로 넘침 ${r.over} ${JSON.stringify(r.wide)}`);
    ok(!r.small.length, `${w} 44px 안 되는 것 ${JSON.stringify(r.small)}`);
    ok(r.exp === "false" && r.clear && !r.hubVis && /⏸ 미션 자동 진행 꺼짐/.test(r.al), `${w} 요약 — 상세 접힘 · 풀기 · 경고 ${JSON.stringify(r)}`);
    ok(r.nowT.length <= 100, `${w} 지금 상태 글 100자 안 (${r.nowT.length}) ${r.nowT}`);
    ok(r.misH <= 180 && r.lanes < r.ih - (w === 390 ? 120 : 40), `${w} 네 칸이 첫 화면 안 — 네 칸 ${r.lanes} / ${r.ih} · 요약 ${r.misH} · ${r.lay}`);
  }
  ok(!logs.length, "콘솔 오류 " + JSON.stringify(logs.slice(0, 3)));
  await size(1280, 900);
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
