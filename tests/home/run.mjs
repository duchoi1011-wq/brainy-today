#!/usr/bin/env node
/* Brainy 홈 개편(2026-12-18) 회귀 확인 — 조립한 home/index.html(과 다른 앱 하나)을 머리 없는 Chrome 으로 연다.
   서버(Supabase)만 가짜(tests/px/fake-supabase.js — 이 탭 localStorage)로 바꾸고 앱 · 받침 shim.js 는 그대로. 바깥 연결 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/home/run.mjs        (한 가지만: node tests/home/run.mjs 3 · 화면 사진: SHOTS=폴더 node tests/home/run.mjs)
   1 단계별 보기(L3 → 프로젝트 → 미션 → 태스크 · 단독 태스크 · 미분류 · 흐름) 2 A~D 저장 · 새로고침 3 A~D 저장 실패 되돌림 4 오늘 A·B / C·D 접힘(상태 그대로) 5 태스크마다 앱 · 바꾸기
   6 QnA 합침(옛 3·7번 그대로 · 느낀 점·글 → sentence) 7 콘텐츠 · 오늘의 글 칸 빠짐 8 구간 세트 저장 · 다시 열어 고치기 · 지우기
   9 식단 사진 붙이기 · 다시 보기 · 실패 뒤 다시 올리기 10 공통 뒤로 · 앞으로 · 홈 + 스크롤 · 펼침 복원 11 다른 앱에도 단추 12 폰 · PC · 밝게 · 어둡게 넘침 없음
   13 T3 Code와 함께하기 — 추천 · 칸 열기 전 링크 없음 · 내용 요약 보고 한 번에 열기(맥 · 폰 모두 앱 직접 열기 먼저, 웹은 보조) · 안 열리면 다른 길 · 글 복사 · 폰·웹 글은 이름 없이 찾기 번호(셸 명령 없이 번호 · 주소 모양만 검증) · 초안 열기 요청 시각(한국) · 바뀌면 다시 확인 · 바꾼 주소 막기 · 여러 개 한꺼번에
      · 앱 · 웹 링크 모두 t3code://new?repo=…&prompt=… 순서의 단일 repo(일진행) — URLSearchParams 로 해석 · 프로젝트 고르기 요구 없음(「일진행에서 열어요」)
   14 QnA 자동 저장(빠른 다 썼어요 · 실패 · 앱 전환 보존 · AI 체크 막기) 15 학습 탭(러닝 노트 장소 · 위키 접음) · 작업실 기록 · C·D 추천 빠짐
   16 공통 이동 단추 가림 없음 — 15개 앱(옆 ../content-plan 포함) · 폰 390 터치 · PC 1280 · 절약 켬 · 스크롤 전후, 단추 한가운데를 elementFromPoint 로
   17 지금 한 걸음 = 지금 할 한 가지(next-one.js) — 진행 프로젝트의 다음 일 · A 가 먼저 · C·D 빼면 예전 순서(브리핑) · 오늘 계획이 먼저 · 다 끝내면 이어서
   18 검수 재현 ① — 오늘 계획에 남은 보류 A · B 할일 · D 진행 → B · A·B 칸에서 보류 내림 · 오늘 체크한 일 다시 안 뜸 · 새로 올라온 상태 · 계획 줄 실제 대상 링크
   19 모든 태스크 · 프로젝트 상세 — 프로젝트 묶음 · 상태 칸(진행 · 다음 · 보류 · 끝) 개수, 처음엔 진행만, 전체 펼치기 · 접기, 거르면 걸린 칸 펼침
   20 태스크 한 줄 — 눌러 자세히 · 조작 열고 닫기, 저장 · 다시 그리기 · 단계별 보기 갔다 뒤로 · 다른 앱 다녀와도 그대로, 오늘 탭 줄은 예전처럼 다 보임, 폰 44px
   22 자동 A~D(근거 · 직접 바꾸기 · 자동으로) · 보류 확인함(바로가기 · 사유 · 유지 확인 · 사유 바뀌면 다시 · 되돌리기)
   21 정본 프로젝트 순서 — 목록 순서를 바꾸고 손자 프로젝트를 더해도 단계별 보기 · 모든 태스크가 같은 순서, 칸 머리 「지금 · 다음」 = 상세 칸 첫 줄(중요도 › 기한 › 이름)
   24 기록 루틴(2026-12-19) — 기본 다섯이 루틴 · 나머지 기록은 접힘 · 시간 순 · 프로젝트 링크 · 고치기(이름 · 요일 · 시간 · 프로젝트) · 지우기(묻고 · 되살리기) · 새 루틴 · 기록 칸 더하기 · 폰 44px
   25 옛 #work/tree → 단계별 보기(멈춘 허브 칸 펼침 · 줄기 뒤로 이동) · 거르기(중요도 · 상태 · 분류 · 수 · 풀기 · 그대로 남음) · 태스크 줄 · 오늘 알림 · 320/390
   26 ✅ 확인 탭(2026-12-20) — 옛 주소 · 순서 · 배지 · 자세히 · ✓ 확인 · 모두 확인 27 세 묶음 · 한눈에 · 자세히 글 · 결산 → #notes/led(뒤로 → #confirm) · 줄 T3 칸(「✓ 확인」 뒤에만 t3code://, 웹 글엔 이름 없음) · 나쁜 go · 오래됨 · 0개 · 320/390
   31 보관 · 차례 미정 자동 순위 · 줄임 이름 보관 허브 · 같은 문서 수 갱신 · 보관 맨 뒤 접힘 · 거르기 · 폰
   32 재검수(2026-12-20) — 보관 허브 이름이 띄어쓰기 · 줄임 이름만 달라도 보관(순위 밖 · 맨 뒤) · 구체적으로 맞은 진행 허브가 보관 줄임 이름에 안 밀림 · 같은 개수 이름 바꿈 반영 · 「월/일 시:분」 프로젝트 문서 상태가 더 새것이면 이김
   30 확인 탭 단추 — 상태 다시 받기 · 돌리기(run 줄만 · 한 번 더 묻기 · 대기 중 막음) · 직접 묻기(앱 글에만 질문) · 전체 묻기
   33 단계별 보기 「📅 오늘에 추가」 — L3 · 미션 · 프로젝트에서 하위 태스크 골라 담기 · 중복 막기 · 되돌리기 · 다시 누르면 닫힘 · 초점
   34 ⭐ 내 바로가기 — 칸 · 태스크 줄 ☆ → marks/myapps · 앱 모음 맨 위 · 이름 고치기 · 빼기(확인 · 되돌리기) · 저장 실패 되돌림 · 그 자리로 다시 들어가기(#work/l3 · #work/m) · 못 찾음 안내 (허브 ☆ · 📅 는 허브 자세히 #work/p/<허브>)
   37 거르기로 숨은 바로가기(L3 · 미션) — 가리는 거르기만 풀고 안내 38 접은 뒤 오늘 탭 다녀오기 · 같은 주소 재클릭 · 뒤로/앞으로 · 태스크 주소도 매번 다시 펼침, 평소 다시 그리기는 접은 그대로
   39 단계별 보기 오늘에 추가 — 옆 거르기에 맞는 일만 · 모두 고르기 수 · 숨긴 수 · 거르기 밖도 보기 · 빈 상태 · 폰 390
   40 L1 → L2 역할 → L3 프로젝트 → 미션 → 태스크 한 열(2026-12-20 정정) — L1 카드 · L2 차례 · L2 미정 · 돕는 역할 · 허브 층 없음 · 열린 일 없는 허브 링크 · 태스크 없는 미션 줄 · 「미션 없이」는 미션 수 밖 · 폰 첫 화면에 L3 · 바로 가기가 위 고정 단추에 안 가림 · 거르기 · 멈춘 칸은 뒤 · PC 거르기 왼쪽
   42 운동 루틴 먼저 정하기(고르기 · 차례 · 목표 세트 · 저장 · 고치기 · 지우기 · 되돌리기 · 취소 · 시작 · 다음 운동 · 계획과 실적 따로) + 중량 1kg · 새로고침 · 저장 실패 · 서버 읽기 전 · 폰 390/320
   43 📌 바로 보기(2026-12-27) — 맨 위 중요도 칩 · 프로젝트(L3) 칸 한 벌 · 수 · 칸 고르면 그 L3 만 · 미션별 남은 일 → 그 미션 칸 · ✎ 중요도 바로 정하기(저장 · 거른 보기에서 빠지면 알림 · 되돌리기 · 끝난 일엔 없음) · 폰 390/320
   44 🔢 바로 세기(★ 루틴 불러오기 · 운동 자세 ★ 자세 · 검색 · 오늘만 바꿈 · 새 즐겨찾기 원본 보존 · 크게 세기 · 세트 완료 한 번 · 취소 · 습관 카운팅 · rtFav · 오늘 루틴 「🔢 크게 세기」 · 폰 390/320)
   45 🔢 바로 세기 세트 수(줄마다 − 숫자 ＋ · 직접 쓰기 · 합계 · 원본 그대로 · 진행 중 바꾸기 · 끝낸 세트보다 적게 안 됨 · 쉬는 중 다음 운동 · 새로고침 · 이어 세기 · 폰 390/320)
   41 라이브 검수(2026-12-20) — 목록에 없는 링크 미션: 맥 수(l3.hubs.mc)로 「완료 n개」 · 「보관 기록만 n개」, 확증 없으면 「미확인 n개」(「태스크 없음」은 링크가 아예 없는 미션만) · 보관한 미션(amis · 프로젝트 문서 본문)은 「미션 없이」와 따로 이름과 함께 · 미션 수 밖 · 오늘에 추가 범위 · 허브 자세히도 같은 묶음 · 폰 390 */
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
const KEY_C = "광고 세트 만들기", KEY_A = "강의 실습 마치기 Part 3";
const prioBtn = (k, v) => `.pq-b[data-k="${k}"][data-v="${v}"]`;
/* 줄 속(중요도 · 앱 · 기록 단추)은 펼칠 때 그린다(2027-01-02) — 사람처럼 먼저 연다. 이름을 안 주면 보이는 줄 전부 */
const rowOn = async (...ks) => { await ev(`(() => { const ks = ${JSON.stringify(ks)}; [...document.querySelectorAll('#app .tk-h[aria-expanded="false"]')].map(b => b.dataset.k).filter((k, i, a) => a.indexOf(k) === i && (!ks.length || ks.includes(k))).forEach(k => { const b = [...document.querySelectorAll('#app .tk-h[aria-expanded="false"]')].find(x => x.dataset.k === k); if (b) b.click(); }); return true; })()`); await sleep(150); };
/* 단계별 보기(#work, 2026-12-20) — 칸은 접기 열쇠(data-k) ol:l3:<L3> · ol:p:<프로젝트> · ol:m:<프로젝트>:<미션|__none> · ol:arch */
const olN = (k) => `[...document.querySelectorAll('.ol-n > .fhead')].find(b => b.dataset.k === ${JSON.stringify(k)})?.closest('.ol-n')`;
const olPs = (root = ".ol-tree") => ev(`[...document.querySelectorAll('${root} .ol-p > .fhead')].map(b => b.dataset.k.slice(5))`);
async function olOpen(k) { const r = await ev(`(() => { const n = ${olN(k)}; if (!n) return false; if (!n.classList.contains('open')) n.querySelector(':scope > .fhead').click(); return true; })()`); ok(r, "칸 없음: " + k); await sleep(200); }
/* L3 모드(2026-12-20 정정 — 허브는 칸이 아니라 미션 머리 꼬리표) — 그 칸 안 허브 차례: 미션 칸 열쇠 ol:m:<허브>:<미션> · 열린 일 없는 허브 링크(.ol-ilink) */
const olHubs = (root) => ev(`(() => { const r = ${root}; if (!r) return null; const out = []; r.querySelectorAll('.ol-m > .fhead, .ol-ilink').forEach(e => { const n = e.classList.contains('ol-ilink') ? decodeURIComponent(e.getAttribute('href').slice(8)) : e.dataset.k.slice(5, e.dataset.k.lastIndexOf(":")); if (!out.includes(n)) out.push(n); }); return out; })()`);
const olAct = (k, act) => ev(`(() => { const n = ${olN(k)}; const b = n && n.querySelector(':scope > .fbody > .fin > .ol-acts [data-act="${act}"]'); if (!b || b.disabled) return false; b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);

await test(1, "단계별 보기 — 지도 · 한눈에 없음 · L3 자료 없으면 프로젝트부터 · 하위 들여쓰기 · 단독 태스크 · 미분류 · 지금 줄 · 상태 흐름(모든 태스크)", async () => {
  await home("#work");
  await waitFor(`document.querySelector('.ol-tree .ol-p')`, 4000, "단계별 보기");
  const t = await ev(`({ old: document.querySelectorAll('.lanes, .lane, .pcard2, .l3cs, .l3c, .tree, .trt').length, seg: [...document.querySelectorAll('#sec-bar .sb-subs .sb-s')].map(b => b.textContent + ":" + b.getAttribute('aria-selected')).join("|"),
    ps: [...document.querySelectorAll('.ol-tree .ol-p > .fhead')].map(b => b.dataset.k.slice(5)), open: document.querySelectorAll('.ol-p.open').length, l3: document.querySelectorAll('.ol-l3').length, side: !!document.querySelector('.ol-quick [data-g="pr"][data-v="A"]') })`);
  ok(t.old === 0 && !/지도|한눈에/.test(t.seg) && /단계별 보기:true/.test(t.seg) && /모든 태스크:false/.test(t.seg), "옛 지도 · 한눈에가 남음: " + JSON.stringify(t));
  ok(t.ps.join("|") === ["가 프로젝트 큰 방향", "나 프로젝트 하위", "다 프로젝트 따로", "미분류 · 없는프로젝트", "미소속"].join("|"), "프로젝트 차례: " + t.ps.join("|"));
  ok(t.open === 0 && t.l3 === 0 && t.side, "처음 모양(L3 자료 없음 · 프로젝트 접힘 · 중요도 선택): " + JSON.stringify(t));
  const kid = await ev(`(() => { const n = ${olN("ol:p:나 프로젝트 하위")}; return { ml: n.style.marginLeft, up: (n.querySelector('.ol-up') || {}).textContent || "" }; })()`);
  ok(kid.ml === "14px" && /가 프로젝트 큰 방향 아래/.test(kid.up), "하위 들여쓰기: " + JSON.stringify(kid));
  const head = await ev(`${olN("ol:p:가 프로젝트 큰 방향")}.querySelector(':scope > .fhead').textContent`);
  ok(/▶ 지금/.test(head) && /강의 실습/.test(head) && /끝 2\/4/.test(head) && /진행 1/.test(head), "가 머리(지금 · 끝 수): " + head);
  /* 단독 태스크(project 비어 있음)는 정상 묶음 — 오류 안내 없이 따로, 미분류(이름 안 맞음)만 정정 안내 */
  await olOpen("ol:p:미소속"); await olOpen("ol:p:미분류 · 없는프로젝트");
  const so = await ev(`(() => { const s = ${olN("ol:p:미소속")}, m = ${olN("ol:p:미분류 · 없는프로젝트")}; return { sh: s.querySelector(':scope > .fhead').textContent, sn: (s.querySelector('.ol-note') || {}).textContent || "", sc: s.className, mh: m.querySelector(':scope > .fhead').textContent, mn: (m.querySelector('.ol-note') || {}).textContent || "", rows: s.querySelectorAll('.tk').length }; })()`);
  ok(/단독 태스크/.test(so.sh) && /따로 관리/.test(so.sn) && !/고치|오류|안 맞|정상|혼자|project|미소속/.test(so.sh + so.sn) && /ol-solo/.test(so.sc) && so.rows === 1, "단독 태스크 칸이 없거나 오류처럼 · 옛 이름으로 안내함: " + JSON.stringify(so));
  ok(/미분류/.test(so.mh) && /프로젝트 칸/.test(so.mn), "미분류 정정 안내 칸이 없음: " + JSON.stringify(so));
  await click('#sec-bar .sb-subs [data-h="#work/tasks"]'); await waitFor(`location.hash === "#work/tasks" && document.querySelector('.sflow .fnode')`, 4000, "모든 태스크 흐름");
  const flow = await ev(`[...document.querySelectorAll('.sflow .fnode')].map(b => b.textContent).join("|")`);
  ok(flow === "5다음|1진행|2끝|1보류", "상태 흐름 숫자: " + flow);
  await home("#work", false); await olOpen("ol:p:가 프로젝트 큰 방향");
  ok(await ev(`(() => { const a = ${olN("ol:p:가 프로젝트 큰 방향")}.querySelector('.ol-acts a'); if (!a || a.getAttribute('href') !== "#work/p/" + encodeURIComponent("가 프로젝트 큰 방향")) return false; a.click(); return true; })()`), "프로젝트 자세히 링크");
  await waitFor(`location.hash.startsWith("#work/p/") && document.querySelector('.msflow')`, 4000, "프로젝트 상세");
  const d = await ev(`({ h: document.querySelector('.head h1').textContent, cols: [...document.querySelectorAll('.fold .fhead, .fhead')].map(x => x.textContent).join(" | "), docs: !!document.querySelector('details.fold'), back: (document.querySelector('a.btn[href="#work"]') || {}).textContent || "" })`);
  ok(/가 프로젝트/.test(d.h), "상세 제목: " + d.h);
  ok(/진행/.test(d.cols) && /다음/.test(d.cols) && /끝/.test(d.cols), "상세 칸: " + d.cols);
  ok(d.docs, "허브 문서 칸 없음");
  ok(/단계별 보기/.test(d.back), "상세 뒤로 단추 글: " + d.back);
  await click('[data-act="tkfilter"][data-st="hold"]');
  ok(true);
});

await test(2, "A~D — 눌러서 바로 저장, 새로고침해도 그대로", async () => {
  await home("#work/tasks");
  await waitFor(`document.querySelector('${prioBtn(KEY_A, "A")}') && !document.querySelector('.notice') || true`);
  await waitFor(`!/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 4000, "중요도 읽기");
  await rowOn(KEY_A, KEY_C);
  ok(await ev(`document.querySelector('${prioBtn(KEY_C, "C")}').getAttribute("aria-pressed") === "true"`), "처음 C 표시 안 됨");
  await click(prioBtn(KEY_A, "A"));
  await waitFor(`(window.__fakeDocs()["marks/prio"].data.p || {})[${JSON.stringify(KEY_A)}] === "A"`, 4000, "A 저장");
  await waitFor(`/저장됨/.test(document.querySelector('${prioBtn(KEY_A, "A")}').closest('.pq').textContent)`, 3000, "저장됨 표시");
  await click(prioBtn(KEY_C, "B"));
  await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_C)}] === "B"`, 4000, "C→B 저장");
  await P.send("Page.reload", {}); await waitFor(homeReady, 10000); await sleep(400);
  ok(await ev(`document.querySelector('${prioBtn(KEY_A, "A")}').getAttribute("aria-pressed") === "true"`), "새로고침 뒤 A 아님");
  ok(await ev(`document.querySelector('${prioBtn(KEY_C, "B")}').getAttribute("aria-pressed") === "true"`), "새로고침 뒤 B 아님");
  await click(prioBtn(KEY_A, "A"));   /* 같은 것을 다시 누르면 지움 */
  await waitFor(`!(${JSON.stringify(KEY_A)} in window.__fakeDocs()["marks/prio"].data.p)`, 4000, "A 지우기");
  const snap = await doc("snapshot/main"); ok(snap.tasks.find(t => t.title === "T-" + KEY_C).status === "할일", "태스크 상태가 바뀜");
});

await test(3, "A~D 저장 실패 — 그 칸만 되돌리고 알림, 다음 저장이 되면 맞춰짐", async () => {
  await home("#work/tasks");
  await waitFor(`!/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 4000);
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "marks/prio" })), true`);
  await rowOn(KEY_A, KEY_C);
  await click(prioBtn(KEY_A, "B"));
  await waitFor(`/저장하지 못해 되돌렸어요/.test(document.getElementById("app").textContent)`, 4000, "실패 알림");
  ok(await ev(`document.querySelector('${prioBtn(KEY_A, "B")}').getAttribute("aria-pressed") === "false"`), "실패한 B 가 남음");
  ok(!(KEY_A in ((await doc("marks/prio")).p || {})), "서버에 실패 값이 있음");
  await ev(`localStorage.removeItem("__fail"), true`);
  await click(prioBtn(KEY_C, "D"));
  await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_C)}] === "D"`, 4000, "다음 저장");
  const p = (await doc("marks/prio")).p; ok(!(KEY_A in p), "되돌린 칸이 다음 저장에 섞여 들어감: " + JSON.stringify(p));
  ok(await ev(`document.querySelector('${prioBtn(KEY_A, "B")}').getAttribute("aria-pressed") === "false"`), "다음 저장 뒤 실패 값이 화면에 돌아옴");
});

await test(4, "오늘 탭 — A·B 위, C·D 는 접어서 따로(상태 그대로), 안 정한 일 접힘", async () => {
  await home("#work/tasks");
  await waitFor(`!/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 4000);
  await rowOn(KEY_A); await click(prioBtn(KEY_A, "A")); await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_A)}] === "A"`, 4000); await click(`.tk-h[data-k="${KEY_A}"]`);   /* 다시 접는다 */
  await click('#tab-run'); await waitFor(`location.hash === "#work/now"`, 4000, "업무 탭 = 업무진행 첫 화면(2026-12-30 세 탭)"); await ev(`location.hash = "#today/run", true`); await waitFor(`document.getElementById('today-pane')?.getAttribute('data-pane') === "run"`, 4000, "▶ 진행 칸");
  await ev(`location.hash = "#today/pick", true`); await waitFor(`location.hash === "#today/pick" && document.querySelector('#today-prio')`, 4000, "오늘 A·B 칸(☀️ 추천 탭 아래)");
  const t = await ev(`({ ab: [...document.querySelectorAll('#today-prio > .tklist .tk-t')].map(x => x.textContent), cd: document.querySelector('#today-prio [data-k="tdCD"]') ? document.querySelector('#today-prio [data-k="tdCD"]').closest('.fold').classList.contains('open') : null, cdTx: (document.querySelector('#today-prio [data-k="tdCD"]') || {}).textContent || "" })`);
  /* 직접 A 가 맨 앞, 나머지는 자동 — 상위 두 갈래(가 · 그 하위 나, 다)의 열린 일이 B. 프로젝트 밖(단독 태스크 · 미분류)은 D, 보류는 A·B · C·D 어디에도 없음 */
  ok(t.ab.join("|") === [KEY_A, "하위 일 하나", "따로 콘텐츠 대본 쓰기"].join("|"), "A·B 목록: " + t.ab);
  ok(t.cd === false, "C·D 가 펼쳐져 있거나 없음: " + t.cd);
  ok(/3/.test(t.cdTx) && !/보류/.test(t.cdTx), "C·D 수(직접 C 1 + 자동 D 2, 보류 빠짐): " + t.cdTx);
  ok(await ev(`!document.querySelector('#today-prio [data-k="tdNone"]')`), "자동으로 다 매겼는데 안 정한 일 칸이 남음");
  ok(await ev(`!!document.querySelector('#today-prio .tk-ab .tk-h') && !document.querySelector('#today-prio .tk-ab .tk.open')`), "A·B 줄이 한 줄(접힌 모양)이 아님");
  ok(await ev(`/직접 정함/.test(document.querySelector('#today-prio .tk-ab .tkpr-b > .pq-why').textContent) && /자동 · 상위 사업 1순위/.test(document.querySelectorAll('#today-prio .tk-ab .tkpr-b > .pq-why')[1].textContent) && !document.querySelector('#today-prio .tk-ab .tkpr > .pq-k')`), "A·B 근거 줄");
  ok(await ev(`(() => { const h = document.querySelector('#today-hold'); return !!h && !h.querySelector('.fold').classList.contains('open') && /하위 일 멈춤/.test(h.textContent) && !/하위 일 멈춤/.test(document.querySelector('[data-k="tdCD"]').closest('.fold').textContent); })()`), "보류 확인함이 C·D 와 따로 접혀 있지 않음");
  /* ☀️ 추천 탭 = 아침 추천(#today-day > #today-pick) → A·B(#today-prio), 루틴은 🔁 루틴 탭에만(2026-12-23 안쪽 탭) */
  const order = await ev(`(() => { const s = [...document.querySelectorAll('#today-pane > *')], ix = (q) => s.indexOf(document.querySelector(q)); return { d: ix('#today-day'), p: ix('#today-prio'), pick: !!document.querySelector('#today-day > #today-pick'), c: !!document.getElementById('today-checks') }; })()`);
  ok(order.d === 0 && order.p > order.d && order.pick && !order.c, "☀️ 추천 탭이 아침 추천 → A·B 순서가 아니거나 루틴이 섞임: " + JSON.stringify(order));
});

await test(5, "태스크마다 앱 — 자동 추측 · 직접 바꾸기 저장 · 작업실 주소", async () => {
  await home("#work/tasks");
  await waitFor(`!/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 4000);
  await rowOn();
  const hrefs = await ev(`Object.fromEntries([...document.querySelectorAll('.tk')].map(t => [t.querySelector('.tk-t').textContent, ((t.querySelector('a.specialist') || t.querySelector('a.tk-chatb') || {}).getAttribute || (() => "")).call(t.querySelector('a.specialist') || t.querySelector('a.tk-chatb'), 'href')]))`);
  ok(hrefs[KEY_A] === "../course/#task/" + encodeURIComponent(KEY_A), "강의 → course 그 태스크(#task/이름): " + hrefs[KEY_A]);
  ok(/^\.\.\/ad\//.test(hrefs[KEY_C]), "광고 → ad: " + hrefs[KEY_C]);
  /* 작업실(pw.data/main)이 이어 둔 과 → 광고 실습 그 과 */
  await waitFor(`[...document.querySelectorAll('.tk')].find(t => t.querySelector('.tk-t').textContent === ${JSON.stringify(KEY_C)}).querySelector('a.specialist').getAttribute('href') === "../ad/#book/C1"`, 4000, "광고 실습 C1 과 주소");
  ok(await ev(`/광고 실습 C1 새 탭에서 열기/.test([...document.querySelectorAll('.tk')].find(t => t.querySelector('.tk-t').textContent === ${JSON.stringify(KEY_C)}).textContent)`), "단추 이름에 과 없음");
  ok(hrefs["따로 콘텐츠 대본 쓰기"] === "../cw/", "콘텐츠 → cw: " + hrefs["따로 콘텐츠 대본 쓰기"]);
  ok(/^#work\/pw\/t\//.test(hrefs["어디에도 없는 일"]), "기본 → 작업실 태스크: " + hrefs["어디에도 없는 일"]);
  await click(`.tk-go [data-act="tkappopen"][data-k="어디에도 없는 일"]`);
  await waitFor(`document.querySelector('select[data-tkapp="어디에도 없는 일"]')`, 3000, "앱 고르기");
  await ev(`(() => { const s = document.querySelector('select[data-tkapp="어디에도 없는 일"]'); s.value = "bigrock"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`(window.__fakeDocs()["marks/prio"].data.app || {})["어디에도 없는 일"] === "bigrock"`, 4000, "앱 저장");
  await waitFor(`[...document.querySelectorAll('.tk')].find(t => t.querySelector('.tk-t').textContent === "어디에도 없는 일").querySelector('a.specialist').getAttribute('href') === "../bigrock/"`, 3000, "바뀐 주소");
  /* 직접 정한 앱이 작업실 과 연결보다 먼저 */
  await click(`.tk-go [data-act="tkappopen"][data-k="${KEY_C}"]`);
  await waitFor(`document.querySelector('select[data-tkapp="${KEY_C}"]')`, 3000, "광고 앱 고르기");
  await ev(`(() => { const s = document.querySelector('select[data-tkapp="${KEY_C}"]'); s.value = "cw"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`[...document.querySelectorAll('.tk')].find(t => t.querySelector('.tk-t').textContent === ${JSON.stringify(KEY_C)}).querySelector('a.specialist').getAttribute('href') === "../cw/"`, 4000, "직접 정한 앱이 먼저");
  await ev(`(() => { const s = document.querySelector('select[data-tkapp="${KEY_C}"]'); s.value = ""; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`!((window.__fakeDocs()["marks/prio"].data.app || {})[${JSON.stringify(KEY_C)}])`, 4000, "앱 되돌리기");
});

await test(6, "QnA — 2·3번 합침 · 7번 없음 · 옛 3·7번 답은 그대로 · 그 밖에 느낀 점·글 → 오늘의 글 자리", async () => {
  await home("#today/routine");
  await click('[data-act="openrow"][data-key="qna"], #row-qna .head2 [data-act="openrow"]');
  await waitFor(`document.querySelector('#f-qna-a2')`, 3000, "QnA 칸");
  const labels = await ev(`[...document.querySelectorAll('#row-qna .fields label')].map(l => l.textContent)`);
  ok(labels.some(l => /안 풀린 질문 · 내일 놓치기 싫은 것/.test(l)), "합친 2번: " + labels);
  ok(!labels.some(l => /^\d+\. 기도가 필요한/.test(l)), "7번이 새 칸으로 남음: " + labels);
  ok(labels.some(l => /앞서 쓴 글/.test(l) && /기도/.test(l)), "옛 7번 답 칸 없음: " + labels);
  ok(await ev(`document.querySelector('#f-qna-a3').value === "예전 3번 답" && document.querySelector('#f-qna-a7').value === "예전 7번 기도 답"`), "옛 답 값");
  ok(labels.some(l => /그 밖에 느낀 점 · 글/.test(l)), "느낀 점·글 칸 없음");
  await ev(`(() => { const t = document.querySelector('#f-sentence-text'); t.focus(); t.value = "오늘 느낀 점 첫 줄\\n둘째 줄"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await ev(`(() => { const t = document.querySelector('#f-qna-a2'); t.focus(); t.value = "합친 질문 답"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await waitFor(`(() => { const d = window.__fakeDocs()["checks/${TODAY}"].data; return d.notes.sentence && d.notes.sentence.text === "오늘 느낀 점 첫 줄\\n둘째 줄" && d.notes.qna.a2 === "합친 질문 답"; })()`, 6000, "자동 저장");
  const d = await doc("checks/" + TODAY);
  ok(d.items.sentence === true, "items.sentence 안 켜짐");
  ok(d.notes.qna.a1 === "깨달은 것 글" && d.notes.qna.a3 === "예전 3번 답" && d.notes.qna.a7 === "예전 7번 기도 답", "옛 답이 바뀜: " + JSON.stringify(d.notes.qna));
  await ev(`document.activeElement && document.activeElement.blur(), true`); await sleep(1500);
  const sum = await ev(`document.querySelector('#row-qna').textContent`); ok(/\/6 칸/.test(sum), "요약: " + sum.slice(0, 120));
});

await test(7, "오늘 체크 — 오늘의 글 · 콘텐츠 칸 빠짐(지난 기록은 그대로)", async () => {
  await home("#today/routine");
  const rows = await ev(`[...document.querySelectorAll('#today-checks .crow')].map(r => r.id)`);
  ok(!rows.includes("row-sentence"), "오늘의 글 칸 남음: " + rows);
  ok(!rows.includes("row-content"), "콘텐츠 칸 남음: " + rows);
  ok(rows.includes("row-qna") && rows.includes("row-workout"), "다른 칸 빠짐: " + rows);
  const y = await doc("checks/" + Object.keys(SEED).find(k => k.startsWith("checks/") && !k.endsWith(TODAY)).slice(7));
  ok(y.notes.sentence.text === "어제 쓴 오늘의 글", "지난 기록이 바뀜");
});

await test(8, "사레레 구간 세트 — 넣기 · 합계 · 다시 열어 고치기 · 지우기 · 일반 세트 그대로", async () => {
  await home("#today/routine");
  await click('#row-workout [data-act="openrow"]');
  await waitFor(`document.querySelector('#row-workout [data-act="woex"][data-v="사레레"]')`, 3000, "매일 운동 단추");
  await click('#row-workout [data-act="woex"][data-v="사레레"]');
  await click('#row-workout [data-act="woset"]');   /* 일반 세트 하나 */
  await waitFor(`/사레레/.test(((window.__fakeDocs()["checks/${TODAY}"].data.notes || {}).workout || {}).sets || "")`, 4000, "일반 세트 저장");
  await click('#row-workout [data-act="womode"][data-v="run"]');
  await waitFor(`document.querySelector('#row-workout .wo-run')`, 3000, "구간 칸");
  ok(await click('#row-workout [data-act="workg"][data-s="0"][data-v="-1"]'), "구간 1kg 빼기 단추");
  await ev(`(() => { const i = document.querySelector('#f-wo-rr1'); i.value = "9"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  const tot = await text("#f-wo-rrsum"); ok(+tot > 0, "합계 표시: " + tot);
  await click('#row-workout [data-act="woradd"][data-v="-2"]');
  await click('#row-workout [data-act="worunset"]');
  await waitFor(`/→/.test(window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.sets)`, 4000, "구간 세트 저장");
  let w = (await doc("checks/" + TODAY)).notes.workout;
  const runLog = w.log.find(e => e.run);
  ok(runLog && runLog.run.length === 4 && runLog.rep === runLog.run.reduce((a, x) => a + x.rep, 0), "구간 기록: " + JSON.stringify(runLog));
  ok(/사레레 \d+(→\d+){3}kg \d+(·\d+){3} \(총 \d+회\)/.test(w.sets), "글 모양: " + w.sets);
  ok(/사레레 \d+(kg )?\d*/.test(w.sets.split("\n")[0]), "일반 세트 줄: " + w.sets);
  await P.send("Page.reload", {}); await waitFor(homeReady, 10000); await sleep(300);
  await waitFor(`document.querySelector('#row-workout .wo-rs')`, 4000, "다시 열면 구간 세트 보임");
  await click('#row-workout .wo-rs');
  await waitFor(`document.querySelector('#row-workout [data-act="woerkg"]')`, 3000, "구간 고치기 칸");
  ok(await click('#row-workout [data-act="woerkg"][data-s="1"][data-v="1"]'), "구간 고치기 1kg 더하기 단추");
  await click('#row-workout [data-act="woerdel"][data-s="3"]');
  await waitFor(`(() => { const r = window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log.find(e => e.run); return r && r.run.length === 3; })()`, 4000, "고친 구간 저장");
  const r2 = (await doc("checks/" + TODAY)).notes.workout.log.find(e => e.run);
  ok(r2.run[1].kg === runLog.run[1].kg + 1 && r2.at === runLog.at, "고친 값(1kg) · 시각: " + JSON.stringify(r2));
  await click('#row-workout [data-act="woedel"]');
  await waitFor(`!window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log.some(e => e.run)`, 4000, "구간 세트 지우기");
  ok(/사레레/.test((await doc("checks/" + TODAY)).notes.workout.sets), "일반 세트가 같이 지워짐");
});

const PNG = `(() => { const c = document.createElement("canvas"); c.width = 3000; c.height = 2000; const g = c.getContext("2d"); for (let i = 0; i < 400; i++) { g.fillStyle = "hsl(" + (i * 37 % 360) + ",70%,50%)"; g.fillRect(Math.random() * 3000, Math.random() * 2000, 300, 200); } return new Promise(r => c.toBlob(b => r(new File([b], "meal.png", { type: "image/png" })), "image/png")); })()`;
const putFile = (sel) => ev(`(async () => { const f = await ${PNG}; const i = document.querySelector(${JSON.stringify(sel)}); const dt = new DataTransfer(); dt.items.add(f); i.files = dt.files; i.dispatchEvent(new Event("change", { bubbles: true })); return f.size; })()`);
await test(9, "식단 사진 — 붙이기(줄여서) · 끼니 저장 · 다시 보기 · 실패 뒤 다시 올리기", async () => {
  await home("#today/routine");
  await click('#row-meal [data-act="openrow"]');
  await waitFor(`document.querySelector('#f-m-pick')`, 3000, "사진 칸");
  const raw = await putFile("#f-m-pick");
  await waitFor(`document.querySelector('.mp-pre img')`, 8000, "미리보기");
  await ev(`(() => { const i = document.querySelector('#f-m-food'); i.value = "닭가슴살 샐러드"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await click('[data-act="mealadd"]');
  await waitFor(`(() => { const m = (window.__fakeDocs()["checks/${TODAY}"].data.meals || [])[0]; return m && m.pic && m.pic.up; })()`, 6000, "사진 올림");
  const m = (await doc("checks/" + TODAY)).meals[0];
  ok(m.food === "닭가슴살 샐러드", "끼니 글: " + m.food);
  const pic = await doc("meal.pic/" + m.pic.id);
  ok(pic && /^data:image\/jpeg/.test(pic.img) && pic.bytes <= 450 * 1024 && Math.max(pic.w, pic.h) <= 1280, `사진 원본 크기: ${pic && pic.w}×${pic && pic.h} ${pic && pic.bytes}B (원본 ${raw}B)`);
  ok(m.pic.thumb.length < 30000 && !m.pic.img, "끼니 줄에 큰 사진이 들어감");
  await click('.mp-th');
  await waitFor(`document.querySelector('.mp-dlg img.mp-big')`, 4000, "사진 크게");
  ok(await ev(`document.activeElement && document.activeElement.getAttribute("data-act") === "mealpicclose"`), "닫기에 초점 없음");
  await click('[data-act="mealpicclose"]');
  /* 실패 — 끼니 글은 남고, 다시 올리기 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "meal.pic/" })), true`);
  await putFile("#f-m-cam");
  await waitFor(`document.querySelector('.mp-pre img')`, 8000, "미리보기 2");
  await click('[data-act="mealadd"]');
  await waitFor(`document.querySelector('[data-act="mealpicretry"]')`, 6000, "다시 올리기 단추");
  await waitFor(`(window.__fakeDocs()["checks/${TODAY}"].data.meals || []).length === 2`, 4000, "끼니 글 저장");
  const ms = (await doc("checks/" + TODAY)).meals;
  ok(ms.length === 2 && ms[1].food === "📷 사진" && ms[1].pic && !ms[1].pic.up, "실패한 끼니: " + JSON.stringify(ms[1]).slice(0, 160));
  await ev(`localStorage.removeItem("__fail"), true`);
  await click('[data-act="mealpicretry"]');
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.meals[1].pic.up === true`, 6000, "다시 올림");
  /* 너무 큰 · 사진 아닌 파일 */
  await ev(`(() => { const i = document.querySelector('#f-m-pick'); const dt = new DataTransfer(); dt.items.add(new File(["x"], "a.txt", { type: "text/plain" })); i.files = dt.files; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`/사진 파일만/.test(document.getElementById("app").textContent)`, 3000, "사진 아님 알림");
  /* 끼니에서 사진 빼기 → 원본도 지움 */
  const id0 = ms[0].pic.id;
  await click('.mp-th'); await waitFor(`document.querySelector('[data-act="mealpicrm"]')`, 4000);
  await click('[data-act="mealpicrm"]');
  await waitFor(`!window.__fakeDocs()["meal.pic/${id0}"] && !window.__fakeDocs()["checks/${TODAY}"].data.meals[0].pic`, 4000, "사진 빼기");
  /* 끼니 지우기 — 체크 저장이 실패하면 되돌리고 원본은 그대로, 성공하면 원본도 지움 */
  const id1 = (await doc("checks/" + TODAY)).meals[1].pic.id;
  ok(await doc("meal.pic/" + id1), "둘째 사진 원본 없음");
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "checks/" })), true`);
  await click('#row-meal [data-act="mealdel"][data-id="' + ms[1].id + '"]');
  await waitFor(`/끼니를 지우지 못해 되돌렸어요/.test(document.getElementById("app").textContent)`, 4000, "지우기 실패 알림");
  ok(await ev(`!!document.querySelector('#row-meal [data-act="mealdel"][data-id="${ms[1].id}"]')`), "실패했는데 끼니가 화면에서 사라짐");
  await sleep(300);
  ok(await doc("meal.pic/" + id1), "체크 저장이 실패했는데 사진 원본을 지움");
  ok((await doc("checks/" + TODAY)).meals.length === 2, "서버 끼니 수가 바뀜");
  await ev(`localStorage.removeItem("__fail"), true`);
  await click('#row-meal [data-act="mealdel"][data-id="' + ms[1].id + '"]');
  await waitFor(`(window.__fakeDocs()["checks/${TODAY}"].data.meals || []).length === 1 && !window.__fakeDocs()["meal.pic/${id1}"]`, 4000, "끼니 · 원본 지우기");
  /* 올리는 중에 지우기 — 올리기가 끝난 뒤 원본도 지운다(고아 원본 없음) */
  await ev(`localStorage.setItem("__latp", JSON.stringify({ "meal.pic/": 1500 })), true`);
  await putFile("#f-m-pick"); await waitFor(`document.querySelector('.mp-pre img')`, 8000, "미리보기 3");
  await click('[data-act="mealadd"]');
  await waitFor(`(window.__fakeDocs()["checks/${TODAY}"].data.meals || []).length === 2`, 4000, "끼니 3 저장");
  const m3 = (await doc("checks/" + TODAY)).meals[1];
  ok(await ev(`/사진 올리는 중/.test(document.querySelector('#row-meal').textContent)`), "올리는 중 표시 없음");
  await click('#row-meal [data-act="mealdel"][data-id="' + m3.id + '"]');
  await waitFor(`(window.__fakeDocs()["checks/${TODAY}"].data.meals || []).length === 1`, 4000, "올리는 중 지우기 저장");
  await waitFor(`!window.__fakeDocs()["meal.pic/${m3.pic.id}"] && window.__FAKELOG.some(x => x[0] === "delete" && x[1] === "meal.pic/${m3.pic.id}")`, 6000, "올리는 중 지운 끼니의 사진 원본이 남음");
  await ev(`localStorage.removeItem("__latp"), true`);
  /* 붙여 둔 사진은 그 날짜에만 — 지난 날로 바꾸면 버린다 */
  await putFile("#f-m-pick"); await waitFor(`document.querySelector('.mp-pre img')`, 8000, "미리보기 4");
  await click('#tab-rec'); await waitFor(`location.hash === "#today/routine"`, 3000, "루틴·기록 탭(2026-12-27 — 옛 기록 탭의 지난 기록은 여기)");
  await click('#sb-cal'); await waitFor(`location.hash.startsWith("#notes/cal")`, 3000, "지난 기록 칸"); await sleep(300);
  ok(await ev(`!document.querySelector('.mp-pre')`), "지난 날 화면에 오늘 붙인 사진이 보임");
  await click('#sb-routine'); await waitFor(`location.hash === "#today/routine" && !!document.querySelector('#row-meal')`, 3000, "오늘 루틴으로");
  await click('#row-meal [data-act="openrow"]'); await sleep(300);
  ok(await ev(`!document.querySelector('.mp-pre')`), "날짜를 바꿨다 와도 붙여 둔 사진이 남음");
});

await test(10, "공통 뒤로 · 앞으로 · 홈 — 탭 사이 · 스크롤 · 펼친 칸 복원", async () => {
  await home("#work/p/" + encodeURIComponent("가 프로젝트 큰 방향"));
  ok(await ev(`document.querySelectorAll('.anav-line [data-anav-go]').length === 3`), "홈 단추 3개 아님");
  await click('.tksum [data-act="tkfoldall"][data-v="open"]'); await sleep(400);   /* 상태 칸을 다 펼쳐 스크롤할 만큼 길게(접힌 채면 높이가 500 언저리라 들쭉날쭉) */
  await ev(`[...document.querySelectorAll('details.fold')].forEach(d => d.open = true), window.scrollTo(0, 900), true`); await sleep(400);
  const y0 = await ev(`Math.round(scrollY)`); ok(y0 > 500, "스크롤 안 됨 " + y0);
  await click('#tab-wiki'); await waitFor(`location.hash === "#wiki"`, 3000);
  await sleep(300); ok(await ev(`scrollY < 50`), "새 탭이 맨 위가 아님");
  await ev(`document.querySelector('[data-anav-go="back"]').click(), true`);
  await waitFor(`location.hash.startsWith("#work/p/")`, 3000, "뒤로");
  await sleep(900);
  const y1 = await ev(`Math.round(scrollY)`), open = await ev(`[...document.querySelectorAll('details.fold')].every(d => d.open)`);
  ok(Math.abs(y1 - y0) < 40, `스크롤 복원 ${y0} → ${y1}`); ok(open, "펼친 칸 복원 안 됨");
  await ev(`document.querySelector('[data-anav-go="fwd"]').click(), true`);
  await waitFor(`location.hash === "#wiki"`, 3000, "앞으로");
  await ev(`document.querySelector('[data-anav-go="home"]').click(), true`);
  await waitFor(`location.hash === "#today"`, 3000, "홈 단추 → 오늘"); await ev(`location.hash = "#today/run", true`); await sleep(200);
  /* 하루 결산의 어젯밤 브리핑 — 다른 앱을 다녀와도 펼친 채로 */
  await ev(`window.__fakeRemoteSet("reports/test-10", { kind:"daily", date:"${TODAY}", createdAt:"${TODAY}T10:00:00Z", title:"가상 결산", status:"새로", lines:["가상"], items:[] }), true`);
  await waitFor(`document.querySelector('#tab-run-n:not([hidden])')`, 3000, "결산 배지(아래 탭 프로젝트·제안)");
  await click('#tab-run'); await waitFor(`!!document.querySelector('#sv-sug')`); await ev(`location.hash = "#today/daily", true`); await waitFor(`!!document.querySelector('#sb-daily')`, 3000, "제안 세부에서 결산"); await click('.sb-more summary');
  await click('#sb-daily');
  await waitFor(`location.hash === "#today/daily" && document.querySelector('[data-k="tdBrief"][aria-expanded="false"]')`, 3000, "하루 결산 안 닫힌 브리핑");
  await click('[data-k="tdBrief"]');
  await waitFor(`document.querySelector('[data-k="tdBrief"][aria-expanded="true"]')`, 3000, "브리핑 펼침");
  await go("/pw/index.html?solo=1"); await sleep(600);
  await ev(`history.back(), true`); await waitFor(homeReady, 10000); await sleep(600);
  ok(await ev(`document.querySelector('[data-k="tdBrief"]').closest('.fold').classList.contains('open')`), "다른 앱 다녀온 뒤 펼친 칸 닫힘");
});

await test(11, "다른 앱 — 머리줄에 뒤로 · 앞으로 · 홈, 처음 연 화면에서 뒤로는 알림", async () => {
  for (const a of ["pw", "course", "vocab", "pose", "hub", "cw"]) {
    await go(`/${a}/index.html` + (a === "pw" ? "?solo=1" : ""), { fresh: a === "pw" });   /* 작업실은 이제 홈 「🛠 작업실」 탭 안에서 연다 — 혼자 여는 화면 점검은 ?solo=1 (src/pw-embed.js) */ await sleep(700);
    const n = await ev(`document.querySelectorAll('.anav .anav-b').length`);
    ok(n >= 2, a + " 단추 " + n);
    const home = await ev(`(document.querySelector('.anav [data-anav-go="home"]') || document.querySelector('a[href="../home/"]') || {}).getAttribute ? "ok" : ""`);
    ok(home === "ok", a + " 홈 길 없음");
    const over = await ev(`(() => { const b = document.querySelector('.anav'); const r = b.getBoundingClientRect(); const s = document.getElementById("bsync"); if (!s) return false; const q = s.getBoundingClientRect(); return !(r.right <= q.left || q.right <= r.left || r.bottom <= q.top || q.bottom <= r.top); })()`);
    ok(!over, a + " 단추가 새로고침 알약과 겹침");
  }
});

await test(12, "폰 390 · PC 1280 · 밝게 · 어둡게 — 가로 넘침 없음, 누를 곳 44px", async () => {
  for (const [w, h, mob] of [[390, 844, true], [1280, 900, false]]) {
    await size(w, h, mob);
    for (const dark of [false, true]) {
      await P.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
      for (const tab of ["today", "notes", "work", "work/tasks", "body", "wiki"]) {
        await home("#" + tab, false); await sleep(250);
        const o = await ev(`document.documentElement.scrollWidth - innerWidth`);
        ok(o <= 1, `${w} ${dark ? "어둡게" : "밝게"} #${tab} 가로 넘침 ${o}px`);
        if (mob) { const small = await ev(`[...document.querySelectorAll('.pq-b, .anav-b, .fnode, .ol-n > .fhead, .ol-chips .chip, .ol-acts .btn, .my-op')].filter(b => b.offsetParent && (b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5)).map(b => b.className + ":" + Math.round(b.getBoundingClientRect().width) + "x" + Math.round(b.getBoundingClientRect().height))`); ok(small.length === 0, `#${tab} 44px 안 되는 단추 ${small.slice(0, 4)}`); }
        await shot(`${w}-${dark ? "dark" : "light"}-${tab.replace("/", "_")}`);
      }
    }
  }
  await P.send("Emulation.setEmulatedMedia", { features: [] }); await size(1280, 900);
});

await test(13, "T3 Code와 함께하기 — 고르기 · 내용 보고 한 번에 열기 · 기기별 길 · 안 열리면 · 기록 · 바뀌면 다시 확인 · 여러 개", async () => {
  const sha = (x) => createHash("sha1").update(x.normalize("NFC"), "utf8").digest("hex").slice(0, 10);
  /* 단일 T3 프로젝트 「일진행」 — 공식 repo=owner/repo. 앱과 웹에서 같은 일진행 저장소로 연결돼야 한다 */
  const REPO = "duchoi1011-wq/brainy-handoff";
  const PJ_NOTE = "T3의 「일진행」에서 열어요. 내용을 확인하고 보내세요.";
  const T3A = `a[href^="t3code://new?repo="]`, T3W = `a[href^="https://app.t3.codes/new?repo="]`;
  /* 링크 해석 — URLSearchParams 로만 읽는다(문자열 자르기 없음). 순서 repo → prompt · 그 두 칸뿐(자동 전송 같은 칸 없음) · repo 는 모든 링크에서 같음 ·
     prompt 는 encodeURIComponent 로 실림. 돌려주는 값은 풀린 글 */
  const linkText = (href, way, what = "") => {
    const u = new URL(href), keys = [...u.searchParams.keys()];
    if (way === "app") ok(u.protocol === "t3code:" && u.hostname === "new" && u.pathname === "", `${what} 앱 주소 모양: ` + href.slice(0, 60));
    else ok(u.protocol === "https:" && u.host === "app.t3.codes" && u.pathname === "/new", `${what} 웹 주소 모양: ` + href.slice(0, 60));
    ok(keys.join() === "repo,prompt", `${what} ${way} 칸 순서가 repo,prompt 아님(자동 전송 칸이 끼면 안 됨): ` + keys.join());
    ok(u.searchParams.get("repo") === REPO && href.includes("?repo=" + encodeURIComponent(REPO) + "&prompt="), `${what} ${way} repo 가 한 가지(${REPO})가 아님: ` + u.searchParams.get("repo"));
    const prompt = u.searchParams.get("prompt") || "";
    ok(prompt.length > 0 && href.endsWith("&prompt=" + encodeURIComponent(prompt)), `${what} ${way} 글이 encodeURIComponent 로 실리지 않음`);
    ok(!/프로젝트 없음|프로젝트를 고르/.test(prompt), `${what} ${way} 글에 프로젝트 고르기 요구가 남음`);
    return prompt;
  };
  /* 폰 · 웹 짧은 글 — 셸 명령 없이 찾기 번호와 찾는 방법만. 번호는 정적으로 맞추고, 링크 주소는 구조를 검증한다 */
  const webCheck = (href, key, kind) => {
    const short = linkText(href, "web", kind);
    ok(!/python3|execSync|hashlib|import /.test(short) && !/https?:\/\//.test(short), "웹 글에 명령 · 주소가 그대로 나옴");
    ok(short.includes("pw_app.py build") && short.includes(kind === "task" ? "tasks 중 key" : "projects 에는 key") && short.includes("「" + key + "」") && /여러 개면 멈추/.test(short), "찾는 방법 안내: " + short.slice(0, 200));
    return short;
  };
  for (const [w, h, mob] of [[1280, 900, false], [390, 844, true]]) {
    await size(w, h, mob);
    await home("#work/tasks");
    await waitFor(`!/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 4000);
    await ev(`document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('${T3A}, ${T3W}'); if (a) e.preventDefault(); }, true), true`);
    const K = "어디에도 없는 일", row = `[...document.querySelectorAll('.tk')].find(t => t.querySelector('.tk-t').textContent === ${JSON.stringify(K)})`;
    await rowOn(K, KEY_A);
    ok(await ev(`/추천: 🧵 T3 Code/.test(${row}.textContent)`), "작업실 일 → T3 추천 아님");
    ok(await ev(`/추천: 강의 실습/.test([...document.querySelectorAll('.tk')].find(t => t.querySelector('.tk-t').textContent === ${JSON.stringify(KEY_A)}).textContent)`), "강의 → 앱 추천 아님");
    ok(await ev(`!document.querySelector('${T3A}, ${T3W}')`), "칸을 열기 전에 T3 링크가 있음");
    await ev(`${row}.querySelector('[data-act="t3open"]').click(), true`);
    await waitFor(`document.querySelector('.t3conf .t3sum')`, 3000, "넘길 내용 칸");
    /* 사람이 읽는 요약 — 일 · 상태 (전체 글은 접힘) */
    const sum = await text(".t3conf .t3sum");
    ok(sum.includes(K) && /상태/.test(sum), "요약: " + sum);
    ok(await ev(`document.querySelector('.t3conf pre').hidden && !/SHA|sha1|NFC|열쇠/.test(document.querySelector('.t3conf').innerText)`), "전체 글이 펼쳐져 있거나 기술 설명이 보임");
    const pre = await text(".t3conf pre");
    ok(pre.includes("T-" + K) && !/내 확인을 받고/.test(pre) && /다시 묻지 말고/.test(pre) && /결제/.test(pre) && /로그/.test(pre), "넘길 글: " + pre.slice(0, 200));
    await click('.t3conf [data-act="t3full"]'); await waitFor(`!document.querySelector('.t3conf pre').hidden`, 2000, "전체 글 펼침");
    /* 내용 칸 안에서 바로 여는 단추 하나 — 링크 만들기 같은 중간 단계 없음. 기기에 맞는 길이 먼저 · 크게 */
    await waitFor(`document.querySelector('.t3conf ${T3W}') && document.querySelector('.t3conf ${T3A}')`, 4000, "두 길 링크");
    ok(await ev(`!document.querySelector('.t3conf [data-act="t3ok"]')`), "확인 · 링크 만들기 단계가 남아 있음");
    const L = await ev(`(() => { const m = document.querySelector('.t3links > a'); return { app: document.querySelector('.t3conf ${T3A}').getAttribute('href'), web: document.querySelector('.t3conf ${T3W}').getAttribute('href'), first: m.getAttribute('href').slice(0, 8), firstTxt: m.textContent, primary: m.classList.contains('primary'), alt: document.querySelector('.t3alt').textContent }; })()`);
    ok(L.first === "t3code:/",`${w} 터치 · 맥 모두 처음 링크는 앱: ${L.first}`);
    ok(L.primary && /확인/.test(L.firstTxt) && (mob ? /폰/.test(L.firstTxt) && !/맥/.test(L.firstTxt) : /맥/.test(L.firstTxt)), "기기별 레이블이 아님: " + L.firstTxt);
    ok(await ev(`(() => { const a = document.querySelector('.t3links > a'), w = document.querySelector('.t3alt ${T3W}'); return !a.target && !a.hasAttribute('target') && !!w && !!w.closest('.t3alt') && /번호/.test(w.textContent); })()`), "앱 링크에 새 탭이 있거나 웹이 보조 자리에 없음");
    ok(/안 열리면/.test(L.alt) && /글 복사/.test(L.alt), "안 열릴 때 길(다른 길 · 글 복사)이 없음: " + L.alt);
    if (SHOTS) { await ev(`(() => { const f = document.querySelector('.t3conf').closest('.fold:not(.open)'); if (f) f.querySelector('.fhead').click(); const r = document.querySelector('.t3conf').closest('.tk'), hb = r && r.querySelector('[data-act="tkrow"][aria-expanded="false"]'); if (hb) hb.click(); return true; })()`); await sleep(400); await ev(`document.querySelector('.t3conf').scrollIntoView({ block: "start" }), true`); await sleep(200); await shot(`t3-${w}-panel`); }
    const full = linkText(L.app, "app", "태스크"), short = linkText(L.web, "web", "태스크");
    { let i = 0; while (i < full.length && full[i] === pre[i]) i++; ok(full === pre, "맥 앱 링크 글이 보여 준 글과 다름 @" + i + " [" + full.slice(i - 20, i + 20) + "] vs [" + pre.slice(i - 20, i + 20) + "]"); }
    ok(full.length <= 8000 && short.length <= 8000, "T3 글 한도 8,000자 넘음");
    ok(!short.includes(K) && !/동욱/.test(short), "웹 링크 글에 이름이 있음: " + short.slice(0, 160));
    ok(!L.web.includes(encodeURIComponent(K)) && !L.web.includes(encodeURIComponent("동욱")), "웹 주소에 이름 유출");
    webCheck(L.web, sha(K), "task");
    ok(/찾기 번호/.test(await text(".t3conf .t3webnote")) && !/SHA|sha1|NFC|열쇠/.test(await text(".t3conf .t3webnote")), "전체 보기에 웹 길 안내(이름 대신 찾기 번호)가 없음");
    ok(await ev(`document.querySelector('.t3conf').textContent.includes(${JSON.stringify(PJ_NOTE)}) && !/프로젝트 없음|프로젝트를 고르/.test(document.querySelector('.t3conf').textContent)`), "「일진행에서 열어요」 안내가 없거나 프로젝트 고르기 요구가 남음");
    await ev(`document.querySelector('.t3links > a').click(), true`);
    await waitFor(`(((window.__fakeDocs()["marks/prio"] || {}).data || {}).sent || {})[${JSON.stringify(K)}]`, 4000, "넘긴 시각 저장");
    /* 안 열렸다고 단정하지 않는다 — 요청했다 · 안 열렸으면 할 일 */
    await waitFor(`/초안 열기를 요청했어요/.test(document.querySelector('.t3conf').textContent)`, 4000, "요청 알림");
    await sleep(2200);
    ok(await ev(`!/안 열린 것 같아요/.test(document.querySelector('.t3conf').textContent) && /안 열렸으면/.test(document.querySelector('.t3conf').textContent)`), "2초 뒤 문구");
    ok(await ev(`/초안 열기 요청 \\d+\\/\\d+ \\d\\d:\\d\\d/.test(${row}.textContent) && !/T3로 넘김/.test(${row}.textContent)`), "줄에 「초안 열기 요청 시각」 표시 없음");
    { const sent = (await doc("marks/prio")).sent[K], kst = new Date(Date.parse(sent) + 9 * 3600000), want = `${kst.getUTCMonth() + 1}/${kst.getUTCDate()} ${String(kst.getUTCHours()).padStart(2, "0")}:${String(kst.getUTCMinutes()).padStart(2, "0")}`;
      ok(await ev(`${row}.textContent.includes(${JSON.stringify("초안 열기 요청 " + want)})`), "한국 시각 아님: " + want); }
    if (mob) ok(await ev(`document.documentElement.scrollWidth <= innerWidth + 1`), "폰 390 가로 넘침");
    /* 보여 준 글과 다른 주소는 열지 않는다 — 링크 주소를 바꿔 누르면 막고 시각도 안 남김 */
    { const before = (await doc("marks/prio")).sent[K];
      await ev(`(() => { const a = document.querySelector('.t3conf ${T3A}'); a.setAttribute('href', 't3code://new?repo=' + encodeURIComponent(${JSON.stringify(REPO)}) + '&prompt=' + encodeURIComponent('다른 글')); a.click(); return true; })()`);
      await sleep(700);
      ok((await doc("marks/prio")).sent[K] === before, "바꾼 주소로 열기를 막지 않음"); }
    /* 닫았다 열면 처음부터(누른 표시 없이) */
    await ev(`document.querySelector('.t3conf [data-act="t3close"]').click(), true`);
    await ev(`${row}.querySelector('[data-act="t3open"]').click(), true`);
    await waitFor(`document.querySelector('.t3conf .t3sum')`, 3000, "다시 연 칸");
    ok(await ev(`!/초안 열기를 요청했어요/.test(document.querySelector('.t3conf').textContent) && document.querySelector('.t3conf pre').hidden`), "다시 열었는데 지난 누름 · 펼침이 남음");
    /* 보는 중에 글이 바뀌면(중요도) 열기 단추가 사라지고 「바뀐 내용 확인」 뒤에 새 글로 */
    await waitFor(`document.querySelector('.t3conf ${T3A}')`, 3000, "다시 연 링크");
    await ev(`${row}.querySelector('.pq-b[data-v="B"]').click(), true`);
    await waitFor(`(window.__fakeDocs()["marks/prio"].data.p || {})[${JSON.stringify(K)}] === "B"`, 4000, "중요도 바꿈");
    await waitFor(`!document.querySelector('.t3conf ${T3A}') && !document.querySelector('.t3conf ${T3W}') && /넘길 내용이 바뀌었어요/.test(document.querySelector('.t3conf').textContent)`, 3000, "글이 바뀌면 링크 사라짐");
    ok(/중요도 B/.test(await text(".t3conf .t3sum")), "바뀐 내용이 요약에 안 보임");
    await click('.t3conf [data-act="t3ok"]');
    await waitFor(`document.querySelector('.t3conf ${T3A}') && /중요도 B/.test(new URL(document.querySelector('.t3conf ${T3A}').getAttribute('href')).searchParams.get('prompt'))`, 3000, "바뀐 글로 다시 링크");
    { const L2 = await ev(`({ app: document.querySelector('.t3conf ${T3A}').getAttribute('href'), web: document.querySelector('.t3conf ${T3W}').getAttribute('href'), pre: document.querySelector('.t3conf pre').textContent })`);
      ok(linkText(L2.app, "app", "재확인") === L2.pre, "바뀐 내용 재확인 뒤 앱 링크 글이 보여 준 글과 다름"); webCheck(L2.web, sha(K), "task"); }
    await ev(`${row}.querySelector('.pq-b[data-v="B"]').click(), true`);
    await waitFor(`!((window.__fakeDocs()["marks/prio"].data.p || {})[${JSON.stringify(K)}])`, 4000, "중요도 되돌림");
    await ev(`document.querySelector('.t3conf [data-act="t3close"]').click(), true`);
    /* 진행 방법 직접 정하기 — 앱으로 */
    await ev(`${row}.querySelector('[data-act="tkappopen"]').click(), true`);
    await waitFor(`document.querySelector('select[data-tkhow]')`, 3000);
    await ev(`(() => { const s = document.querySelector('select[data-tkhow]'); s.value = "app"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
    await waitFor(`(window.__fakeDocs()["marks/prio"].data.how || {})[${JSON.stringify(K)}] === "app"`, 4000, "방법 저장");
    await waitFor(`/직접 정한 방법/.test(${row}.textContent) && ${row}.querySelector('.tk-go a, .tk-chatb')`, 3000, "앱이 먼저");
    ok(await ev(`!!${row}.querySelector('[data-act="t3open"]')`), "다른 쪽(T3) 단추가 사라짐");
    await ev(`(() => { const s = document.querySelector('select[data-tkhow]'); s.value = ""; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
    await waitFor(`!(${JSON.stringify(K)} in (window.__fakeDocs()["marks/prio"].data.how || {}))`, 4000, "방법 되돌리기");
  }
  await size(1280, 900);
  /* 프로젝트 상세 */
  await home("#work/p/" + encodeURIComponent("가 프로젝트 큰 방향"));
  await click('.pj-go [data-act="t3open"]'); await waitFor(`document.querySelector('.t3conf .t3sum')`, 3000, "프로젝트 내용 칸");
  ok(/일\(프로젝트\): 가 프로젝트 큰 방향/.test(await text(".t3conf pre")) && /열린 태스크/.test(await text(".t3conf .t3sum")), "프로젝트 글 · 요약");
  await waitFor(`document.querySelector('.t3conf ${T3W}')`, 4000);
  const pj = await ev(`({ app: document.querySelector('.t3conf ${T3A}').getAttribute('href'), web: document.querySelector('.t3conf ${T3W}').getAttribute('href'), pre: document.querySelector('.t3conf pre').textContent, txt: document.querySelector('.t3conf').textContent })`);
  const pw = webCheck(pj.web, sha("가 프로젝트 큰 방향"), "proj");
  ok(pw.includes(sha("가 프로젝트 큰 방향")) && !pw.includes("가 프로젝트"), "프로젝트 웹 글");
  ok(linkText(pj.app, "app", "프로젝트") === pj.pre, "프로젝트 앱 링크 글이 보여 준 글과 다름");
  ok(pj.txt.includes(PJ_NOTE) && !/프로젝트 없음|프로젝트를 고르/.test(pj.txt), "프로젝트 칸에 「일진행에서 열어요」 안내가 없거나 프로젝트 고르기 요구가 남음");
  /* 여러 개 한꺼번에 — 내용 보기 뒤 일마다 바로 여는 단추, 차례인 줄이 크게 */
  await home("#work");
  await ev(`document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('${T3A}, ${T3W}'); if (a) e.preventDefault(); }, true), true`);
  await ev(`(() => { const f = document.querySelector('[data-k="t3pick"]'); if (!f.closest('.fold').classList.contains('open')) f.click(); return true; })()`);
  ok(await ev(`!document.querySelector('.t3q ${T3A}')`), "여러 개 — 고르기 전에 링크");
  await ev(`document.querySelectorAll('[data-act="t3pick"]')[0].click(), true`); await sleep(100);
  await ev(`document.querySelectorAll('[data-act="t3pick"]')[1].click(), true`); await sleep(100);
  await click('[data-act="t3make"]');
  await waitFor(`document.querySelectorAll('.t3q .t3sum').length === 2 && document.querySelectorAll('.t3q ${T3A}').length === 2 && document.querySelectorAll('.t3q ${T3W}').length === 2`, 4000, "여러 개 — 내용과 여는 단추");
  ok(await ev(`!document.querySelector('[data-act="t3okall"]')`), "여러 개 — 한꺼번에 링크 만들기 단계가 남아 있음");
  /* 여러 개 — 줄마다 앱 · 웹 링크가 같은 repo · 보여 준 글 그대로 · 웹은 이름 없이 번호만 */
  { const rows = await ev(`[...document.querySelectorAll('.t3qi')].map(q => ({ app: q.querySelector('${T3A}').getAttribute('href'), web: q.querySelector('${T3W}').getAttribute('href'), pre: q.querySelector('pre').textContent, txt: q.textContent }))`);
    ok(rows.length === 2, "여러 개 — 줄 수: " + rows.length);
    rows.forEach((r, i) => {
      ok(linkText(r.app, "app", `여러 개 ${i + 1}`) === r.pre, `여러 개 ${i + 1}번 앱 링크 글이 보여 준 글과 다름`);
      const s = linkText(r.web, "web", `여러 개 ${i + 1}`);
      ok(/찾기 번호 [0-9a-f]{10}/.test(s) && !/동욱/.test(s), `여러 개 ${i + 1}번 웹 글에 이름이 있거나 찾기 번호가 없음`);
      ok(!/프로젝트 없음|프로젝트를 고르/.test(r.txt), `여러 개 ${i + 1}번 줄에 프로젝트 고르기 요구가 남음`);
    });
    ok(await ev(`document.querySelector('.t3q').parentElement.textContent.includes(${JSON.stringify(PJ_NOTE)})`), "여러 개 — 「일진행에서 열어요」 안내가 없음");
    ok(new Set(rows.flatMap(r => [r.app, r.web].map(h => new URL(h).searchParams.get("repo")))).size === 1, "여러 개 — 줄 · 길마다 repo 가 같지 않음"); }
  const leads = () => ev(`[...document.querySelectorAll('.t3qi')].map(q => !!q.querySelector('.t3links > a.primary'))`);
  ok(JSON.stringify(await leads()) === "[true,false]", "첫 줄만 크게: " + JSON.stringify(await leads()));
  await ev(`document.querySelector('.t3q').scrollIntoView({ block: "start" }), true`); await shot("t3-1280-multi");
  await ev(`document.querySelectorAll('.t3qi')[0].querySelector('.t3links > a').click(), true`);
  await waitFor(`/초안 열기를 요청했어요/.test(document.querySelectorAll('.t3qi')[0].textContent)`, 3000, "첫 줄 요청");
  await waitFor(`document.querySelectorAll('.t3qi')[1].querySelector('.t3links > a.primary')`, 3000, "다음 줄이 차례");
  await click('[data-act="t3back"]'); await click('[data-act="t3make"]');
  await waitFor(`document.querySelectorAll('.t3q .t3sum').length === 2`, 3000, "다시 고른 뒤");
  ok(await ev(`!/초안 열기를 요청했어요/.test(document.querySelector('.t3q').textContent)`), "다시 고르고 와도 앞 누름이 남음");
});

await test(14, "QnA 자동 저장 — 1.2초 안에 「다 썼어요」 · 실패면 「다시 저장」 · 다른 앱으로 가도 글 보존 · AI 가 안 쓰는 체크 못 켬", async () => {
  await home("#today/routine");
  await click('#row-qna [data-act="openrow"]');
  await waitFor(`document.querySelector('#f-sentence-text')`, 3000, "QnA 칸");
  await ev(`(() => { const t = document.querySelector('#f-sentence-text'); t.focus(); t.value = "빨리 쓴 느낀 점"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await click('#row-qna [data-act="donedetail"]');   /* 1.2초 전에 */
  await waitFor(`(() => { const d = window.__fakeDocs()["checks/${TODAY}"].data; return d.notes.sentence && d.notes.sentence.text === "빨리 쓴 느낀 점" && d.items.sentence === true && d.items.qna === true; })()`, 4000, "빨리 「다 썼어요」 — sentence 체크");
  /* 저장 실패 — 「자동 저장됨」을 띄우지 않고 「다시 저장」 */
  await click('#row-qna [data-act="openrow"]'); await waitFor(`document.querySelector('#f-qna-a1')`, 3000);
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "checks/" })), true`);
  await ev(`(() => { const t = document.querySelector('#f-qna-a1'); t.focus(); t.value = "실패할 글"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await waitFor(`/저장하지 못했어요/.test(document.querySelector('#auto-qna').textContent)`, 5000, "실패 표시");
  ok(await ev(`!/자동 저장됨/.test(document.querySelector('#auto-qna').textContent) && !document.querySelector('#auto-retry-qna').hidden`), "실패인데 저장됨 · 다시 저장 단추 없음");
  ok(await ev(`/실패할 글/.test(localStorage.getItem("brainy-home.draft.v1") || "")`), "이 기기에 글을 들고 있지 않음");
  ok((await doc("checks/" + TODAY)).notes.qna.a1 !== "실패할 글", "실패했는데 서버에 있음");
  await ev(`localStorage.removeItem("__fail"), true`);
  await click('#auto-retry-qna');
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.notes.qna.a1 === "실패할 글" && /자동 저장됨/.test(document.querySelector('#auto-qna').textContent)`, 4000, "다시 저장");
  ok(await ev(`!/실패할 글/.test(localStorage.getItem("brainy-home.draft.v1") || "")`), "저장했는데 임시 글이 남음");
  /* 쓰자마자 다른 앱으로 — 서버가 못 받아도 다음에 열면 되살려 저장 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "checks/" })), true`);
  await ev(`(() => { const t = document.querySelector('#f-qna-a1'); t.focus(); t.value = "다른 앱 가기 전 글"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await go("/pw/index.html?solo=1"); await sleep(500);
  await ev(`localStorage.removeItem("__fail"), true`);
  await ev(`history.back(), true`); await waitFor(homeReady, 10000);
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.notes.qna.a1 === "다른 앱 가기 전 글"`, 5000, "되살려 저장");
  await waitFor(`/되살려 다시 저장했어요/.test(document.getElementById("app").textContent)`, 3000, "되살림 알림");
  /* AI 도구: 안 쓰는 체크(sentence · content)는 켜지 않는다 */
  const src = readFileSync(join(ROOT, "_dev", "plain", "home", "index.html"), "utf8");
  ok(/CHECK_KEYS = ITEM_KEYS\.filter\(function \(k\) \{ return k !== "sentence" && k !== "content"/.test(src) && /enum: CHECK_KEYS/.test(src) && /CHECK_KEYS\.indexOf\(k\) < 0/.test(src), "check_item 이 sentence · content 를 막지 않음");
});

await test(15, "학습 탭 · 작업실 기록 · C·D 는 지금/다음 추천에서 빠짐", async () => {
  await home("#wiki");
  ok(await ev(`/학습/.test(document.querySelector('#tab-wiki').textContent) && /학습/.test(document.querySelector('.head h1').textContent)`), "탭 이름이 학습 아님");
  await waitFor(`document.querySelector('.pal-i')`, 4000, "러닝 노트 장소");
  const pal = await ev(`[...document.querySelectorAll('.pal-i')].map(a => [a.getAttribute('href'), a.textContent])`);
  ok(pal.length === 2 && pal[0][0] === "../palace/#place/" + encodeURIComponent("현장") && /장 2 · 면 3/.test(pal[0][1]) && /이름 붙인 면 1 · 놓은 것 1/.test(pal[0][1]) && /1장 현관/.test(pal[0][1]), "장소 요약: " + JSON.stringify(pal));
  const gets = await ev(`window.__FAKELOG.filter(x => x[0] === "get").map(x => x[1])`);
  ok(gets.includes("vo.data/palace") && !gets.includes("vo.data/main"), "읽은 문서: " + gets);
  const wp = await ev(`(() => { const f = document.querySelector('[data-k="wikiPages"]'); const all = [...document.querySelectorAll('#app section, #app .card')]; return { closed: f && !f.closest('.fold').classList.contains('open'), last: !!f && ["#flow", ".palc", ".lvflow", ".zflow", ".dmap"].every(q => { const e = document.querySelector(q); return !e || !!(e.compareDocumentPosition(document.querySelector('#wiki-pages')) & Node.DOCUMENT_POSITION_FOLLOWING); }) }; })()`);
  ok(wp.closed, "위키 페이지가 펼쳐져 있음"); ok(wp.last, "위키 페이지가 맨 뒤가 아님");
  /* 태스크 누르면 작업실 상태 · 다음 · 최근 로그 */
  await home("#work/tasks");
  await waitFor(`document.querySelector('.tk-h[data-k="${KEY_C}"]')`, 4000); await rowOn(KEY_C, KEY_A);
  await waitFor(`document.querySelector('[data-act="tkinfo"][data-k="${KEY_C}"]')`, 4000);
  await click(`[data-act="tkinfo"][data-k="${KEY_C}"]`);
  await waitFor(`/꾸민 결과 로그/.test((document.querySelector('.tk-info') || {}).textContent || "")`, 4000, "작업실 로그");
  const inf = await text(".tk-info"); ok(/작업실 상태/.test(inf) && /C1 과 실습 칸 열기/.test(inf) && /광고 실습 C1/.test(inf), "기록 칸: " + inf);
  ok(await ev(`window.__FAKELOG.filter(x => x[0] === "get" && x[1] === "pw.data/main").length >= 1`), "pw.data/main 을 안 읽음");
  /* C·D 로 내리면 단계별 보기 칸 머리 「지금 · 다음」에 안 나옴 */
  await waitFor(`!/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 4000);
  await click(prioBtn(KEY_A, "D")); await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_A)}] === "D"`, 4000);
  await home("#work", false);
  const fl = await ev(`${olN("ol:p:가 프로젝트 큰 방향")}.querySelector(':scope > .fhead').textContent`);
  ok(!/강의 실습/.test(fl) && !/광고 세트/.test(fl) && /C · D 로 뒤로 둔 일 2개/.test(fl), "C·D 가 지금/다음에 나옴: " + fl);
  await home("#today/pick", false);
  ok(await ev(`!document.querySelector('#today-prio [data-k="tdNone"]') && !document.querySelector('#today-prio [data-k="tdCD"]').closest('.fold').classList.contains('open')`), "안 정한 일 칸이 남거나 C·D 가 펼쳐짐");
  ok(await ev(`/C · D/.test(document.querySelector('#today-prio [data-k="tdCD"]').textContent) && /⏸ 보류 확인함/.test(document.querySelector('#today-hold').textContent)`), "C·D 칸 · 보류 확인함 없음");
  await home("#work/p/" + encodeURIComponent("나 프로젝트 하위"), false);
  ok(/보류/.test(await ev(`[...document.querySelectorAll('.fhead')].map(x => x.textContent).join("|")`)), "보류 칸이 안 보임");
});

/* 16 공통 이동 단추가 실제로 눌리는지 — 개수가 아니라 단추 한가운데를 document.elementFromPoint 가 그 단추로 받는지.
   폰 390 터치 · PC 1280, 맥 켜짐 + 데이터 절약 켬(동기화 알약이 가장 길 때) · 맨 위와 스크롤 뒤. 오른쪽 위 동기화 · Brainy · 엔진 단추도 서로 안 가리는지 */
const NAV_APPS = ["home", "shortcuts", "vocab", "course", "ad", "ads", "hub", "cw", "pose", "bigrock", "palace", "pw", "notes", "vocal"];
if (existsSync(join(ROOT, "..", "content-plan", "index.html"))) NAV_APPS.push("content-plan");
await test(16, `공통 이동 단추 가림 없음 — ${NAV_APPS.length}개 앱 · 폰 390 터치 · PC 1280 · 절약 켬 · 스크롤 전후 (elementFromPoint)`, async () => {
  await home("#today/run");
  const now = new Date().toISOString();
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); d["mac/main"] = { data: { seenAt: ${JSON.stringify(now)}, every: 60, saver: true }, updated_at: ${JSON.stringify(now)} }; d["mac/datasaver"] = { data: { on: true, at: ${JSON.stringify(now)}, from: "home" }, updated_at: ${JSON.stringify(now)} }; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  const bad = [];
  for (const [w, h, mob] of [[390, 844, true], [1280, 900, false]]) {
    await size(w, h, mob);
    for (const a of NAV_APPS) {
      await go(a === "content-plan" ? "/content-plan/index.html" : `/${a}/index.html` + (a === "pw" ? "?solo=1" : ""));   /* 작업실은 이제 홈 「🛠 작업실」 탭 안에서 연다 — 혼자 여는 화면 점검은 ?solo=1 (src/pw-embed.js) */
      await waitFor(`document.querySelector(".anav-b")?.offsetHeight && document.querySelector("#bsync .bs-tx")?.textContent.includes("절약")`, 5000, a + " 이동 · 절약 표시");
      if (a === "home") {
        await ev(`document.querySelector('[data-anav-go="fwd"]').click(), true`);
        await waitFor(`document.querySelector("#anav-tip:not([hidden])")`, 2000, "앞으로 갈 곳 없음");
      }
      for (const y of [0, 40, 140, 420]) {
        await ev(`window.scrollTo({ top: ${y}, behavior: "instant" }), true`); await sleep(100);
        const r = await ev(`(() => {
          const out = [], hit = (el) => { const b = el.getBoundingClientRect(); if (b.width < 1 || b.bottom <= 0 || b.top >= innerHeight) return null; const x = b.left + b.width / 2, y = b.top + b.height / 2; if (y < 0 || y >= innerHeight) return null; const t = document.elementFromPoint(x, y); return { ok: !!t && (t === el || el.contains(t)), at: Math.round(x) + "," + Math.round(y), by: t ? (t.id ? "#" + t.id : t.className ? "." + String(t.className).split(" ")[0] : t.tagName) : "없음" }; };
          const capB = document.documentElement.classList.contains("pf-cap") ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pf-cap")) || 0 : 0;   /* 폰 접힘 머리말(phone-fit.js) — 위 띠 밑으로 올라간 단추는 스크롤로 사라진 것 */
          document.querySelectorAll('.anav .anav-b').forEach(b => { if (!b.offsetParent && getComputedStyle(b).position !== "fixed") return; const bb = b.getBoundingClientRect(); if (capB && bb.top + bb.height / 2 < capB) return; const z = hit(b); if (z && !z.ok) out.push("이동 " + b.getAttribute("data-anav-go") + " @" + z.at + " ← " + z.by); });
          ["#bsync", "[data-saver-mounted]", "#bc-fab", "#bc-fab2", "#bc-top .eng-b, #bc-top button:not(#bsync):not(#bc-fab)"].forEach(q => document.querySelectorAll(q).forEach(b => { if (b.hidden) return; const z = hit(b); if (z && !z.ok) out.push("위 " + q + " @" + z.at + " ← " + z.by); }));
          document.querySelectorAll('#bc-top > *, #hm-top > *').forEach(k => { if (k.hidden || !k.getBoundingClientRect().width) return; const b = k.getBoundingClientRect(); if (b.left < -0.5 || b.right > innerWidth + 0.5) out.push("위 단추 잘림 " + (k.id || k.className || k.tagName) + " " + Math.round(b.left) + "~" + Math.round(b.right)); });
          if (${JSON.stringify(a)} !== "home" && document.querySelector('.anav [data-anav-go="home"]')) document.querySelectorAll('header a[href="../home/"], header a[href="/brainy-today/home/"]').forEach(x => { if (!x.closest('.anav') && x.offsetParent) out.push("⌂ 와 겹치는 홈 링크가 보임: " + x.textContent.trim()); });
          if (document.querySelectorAll('[data-saver-mounted][aria-pressed="true"]').length !== 1) out.push("절약 버튼 개수 또는 상태");
          const nav = document.querySelectorAll('.anav .anav-b').length, over = document.documentElement.scrollWidth - innerWidth;
          if (nav < 2) out.push("이동 단추 " + nav + "개"); if (over > 1) out.push("가로 넘침 " + over);
          return out; })()`);
        r.forEach(m => bad.push(`${w} ${a} y${y}: ${m}`));
      }
      await ev(`window.scrollTo(0, 0), true`);
    }
  }
  await size(1280, 900);
  ok(!bad.length, bad.length + "곳 가림\n   " + bad.join("\n   "));
});

await test(17, "지금 한 걸음 — 지금 할 한 가지: 진행 프로젝트 다음 일 · A 먼저 · C·D 빠지면 예전 순서 · 오늘 계획이 먼저 · 다 끝내면 이어서", async () => {
  const step = () => ev(`(() => { const s = document.querySelector('.stepnow'); if (!s) return null; const a = s.querySelector('a.btn'); return { t: s.textContent, href: a ? a.getAttribute('href') : "", top: !!(s.compareDocumentPosition(document.querySelector('#today-prio')) & Node.DOCUMENT_POSITION_FOLLOWING) }; })()`);
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);   /* 다른 기기(맥)가 쓴 것처럼 — 실시간으로 들어온다 */
  await home("#today/pick");
  await waitFor(`!/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 4000);
  /* 정하지 않았어도 상위 사업의 진행 중 · 기한 지난 일이 자동 A — 근거 · 다음 걸음 · 방향(프로젝트 · 산출물) · 그 앱의 그 태스크로 */
  await waitFor(`/A 중요 · 급함 · 자동/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "지금 할 한 가지 카드");
  let s = await step();
  ok(/상위 사업 1순위/.test(s.t), "자동 근거 없음: " + s.t);
  ok(/강의 실습 마치기 Part 3/.test(s.t) && /CH2 실습 칸 열기/.test(s.t) && /진행 중/.test(s.t) && /2일 지남/.test(s.t) && /🧭 가 프로젝트 큰 방향/.test(s.t) && /큰 방향 산출물/.test(s.t), "카드 글: " + s.t);
  ok(s.href === "../course/#task/" + encodeURIComponent(KEY_A) && /강의 실습에서 이어서/.test(s.t), "이어서 갈 곳: " + s.href);
  ok(!/어젯밤 브리핑/.test(s.t) && !/광고 세트/.test(s.t), "C 로 정한 일 · 브리핑이 먼저 뜸");
  /* 직접 A 로 정하면 자동 A(진행 중)보다 먼저 */
  await rowOn("하위 일 하나"); await click(prioBtn("하위 일 하나", "A")); await waitFor(`window.__fakeDocs()["marks/prio"].data.p["하위 일 하나"] === "A"`, 4000, "A 저장");
  await waitFor(`/하위 일 하나/.test((document.querySelector('.stepnow') || {}).textContent || "") && !/· 자동/.test(document.querySelector('.stepnow').textContent)`, 4000, "직접 A 가 먼저");
  s = await step(); ok(/하위 일 하나/.test(s.t) && /자료 모으기/.test(s.t) && /🧭 나 프로젝트 하위/.test(s.t) && /^#work\/pw\/t\//.test(s.href), "A 카드: " + s.t + " " + s.href);
  /* 둘을 C · D 로 내리면 다음 자동 B(상위 2순위 갈래) — 근거 「자동」 */
  await rowOn("하위 일 하나"); await click(prioBtn("하위 일 하나", "D")); await waitFor(`window.__fakeDocs()["marks/prio"].data.p["하위 일 하나"] === "D"`, 4000);
  await rowOn(KEY_A); await click(prioBtn(KEY_A, "C")); await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_A)}] === "C"`, 4000);
  await waitFor(`/따로 콘텐츠 대본 쓰기/.test((document.querySelector('.stepnow') || {}).textContent || "") && /B 중요 · 여유 · 자동/.test(document.querySelector('.stepnow').textContent)`, 4000, "자동 B");
  /* 근거 있는 일을 다 C · D 로 내리면 — 자동 D(프로젝트 밖)는 올리지 않고 예전 순서(어젯밤 브리핑) */
  await rowOn("따로 콘텐츠 대본 쓰기"); await click(prioBtn("따로 콘텐츠 대본 쓰기", "D")); await waitFor(`window.__fakeDocs()["marks/prio"].data.p["따로 콘텐츠 대본 쓰기"] === "D"`, 4000);
  await waitFor(`/어젯밤 브리핑/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "예전 순서로");
  s = await step(); ok(/다음 한 걸음/.test(s.t) && !/따로 콘텐츠|어디에도 없는|이름 틀린/.test(s.t), "근거 없는 일이 올라옴: " + s.t);
  /* 오늘 계획(직접 고른 것)이 먼저 · 다 끝내면 「이어서」 지금 할 한 가지 */
  await rowOn(KEY_A); await click(prioBtn(KEY_A, "C")); await waitFor(`!window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_A)}]`, 4000, "C 풀기");
  await putDoc("morning/main", { date: TODAY, live: { date: TODAY, plan: [{ text: "직접 고른 오늘 일 — 설명", done: false }] } });
  await waitFor(`/직접 고른 오늘 일/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "오늘 계획이 먼저");
  await putDoc("morning/main", { date: TODAY, live: { date: TODAY, plan: [{ text: "직접 고른 오늘 일 — 설명", done: true }] } });
  await waitFor(`/오늘 계획 끝 · 이어서/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "다 끝내면 이어서");
  s = await step(); ok(/강의 실습 마치기 Part 3/.test(s.t) && s.top, "이어서 카드: " + s.t);
  await size(390, 844, true); await home("#today/pick", false);
  await waitFor(`document.querySelector('#today-pick [data-k="dayStep"][aria-expanded="false"]') && !document.querySelector('#today-run .stepnow')`, 4000, "추천 칸 근거 접힘 · 진행에 중복 없음");
  await click('#today-pick [data-k="dayStep"]');
  await waitFor(`document.querySelector('#today-pick .stepnow a.btn')?.getBoundingClientRect().height >= 44`, 3000, "추천 근거에서 이어서 단추 보임");
  const ph = await ev(`({ w: document.documentElement.scrollWidth, b: [...document.querySelectorAll('.stepnow a.btn')].map(a => Math.round(a.getBoundingClientRect().height)), has: !!document.querySelector('.stepnow') })`);
  ok(ph.has && ph.w <= 390 && ph.b.length && ph.b.every(h => h >= 44), "폰 폭 넘침 · 단추 44px: " + JSON.stringify(ph));
  await shot("16-stepnow-phone"); await size(1280, 900);
});

await test(18, "검수 재현 ① — 오늘 계획에 남은 보류 A · B 할일 · D 진행 → B, A·B 칸에서 보류 내림, 오늘 체크한 일 다시 안 뜸, 새 상태 · 실제 대상 링크", async () => {
  const step = () => ev(`(() => { const s = document.querySelector('.stepnow'); if (!s) return { t: "", href: "" }; const a = s.querySelector('a.btn'); return { t: s.textContent, href: a ? a.getAttribute('href') : "" }; })()`);
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);
  const H = "하위 일 멈춤", B = "하위 일 하나";
  await home("#today/pick");
  await waitFor(`/강의 실습 마치기 Part 3/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "첫 카드");
  await putDoc("marks/prio", { p: { [H]: "A", [B]: "B", [KEY_A]: "D", "광고 세트 만들기": "C", "따로 콘텐츠 대본 쓰기": "D" }, app: {}, at: {} });
  await putDoc("morning/main", { date: TODAY, live: { date: TODAY, plan: [{ text: H + " — 계획에 남은 보류 일", task: "T-" + H, done: false }] } });
  await waitFor(`/B 중요 · 여유/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "B 가 먼저");
  let s = await step();
  ok(/하위 일 하나/.test(s.t) && !/멈춤|강의 실습 마치기/.test(s.t) && /오늘 계획 남은 줄은 뒤로 둔 일 · B 중요/.test(s.t), "지금 한 걸음: " + s.t);
  ok(s.href === "#work/pw/t/" + encodeURIComponent(B), "B 링크: " + s.href);   /* 작업실은 홈 프로젝트 탭 안 */
  /* 오늘 할 일 A · B 칸 — 보류 A 는 위 · C·D 에 없고 「보류 확인함」에(직접 정한 A 표시와 함께) */
  const ab = await ev(`({ top: [...document.querySelectorAll('#today-prio > .tklist .tk-t')].map(x => x.textContent), hold: (document.querySelector('#today-hold') || {}).textContent || "", cd: (document.querySelector('[data-k="tdCD"]') || {}).closest ? document.querySelector('[data-k="tdCD"]').closest('.fold').textContent : "" })`);
  ok(ab.top.join("|") === B, "A·B 칸: " + ab.top.join("|"));
  ok(ab.hold.includes(H) && /직접 정한 A/.test(ab.hold) && !ab.cd.includes(H), "보류 A 가 보류 확인함에 없음: " + ab.hold.slice(0, 160));
  /* 오늘 계획에서 B 를 체크하면 — 오늘은 다시 추천 안 함(남은 줄은 보류 A 뿐) */
  await putDoc("morning/main", { date: TODAY, live: { date: TODAY, plan: [{ text: H + " — 보류", task: "T-" + H, done: false }, { text: B + " — 오늘 했어요", task: "T-" + B, done: true }] } });
  await waitFor(`/뒤로 둔 일이에요/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "체크한 B 다시 안 뜸");
  s = await step(); ok(!/하위 일 하나|강의 실습 마치기/.test(s.t) && !s.href, "체크 뒤: " + s.t);
  /* 계획 줄이 태스크와 이어져 있으면 그 앱의 그 자리로(앱 첫 화면 아님) */
  await putDoc("morning/main", { date: TODAY, live: { date: TODAY, plan: [{ text: B + " — 자료 모으기", task: "T-" + B, done: false }] } });
  await waitFor(`/자료 모으기/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "계획 줄");
  s = await step(); ok(s.href === "#work/pw/t/" + encodeURIComponent(B) && /톡방에서 이어서|작업실에서 이어서/.test(s.t), "계획 줄 링크: " + s.href + " " + s.t);
  /* 새 상태 — 밤 점검 목록(06시)은 진행이지만 그 뒤 올라온 프로젝트 문서가 보류면 추천하지 않음 */
  await putDoc("morning/main", { date: "", live: null });
  await putDoc("marks/prio", { p: { "광고 세트 만들기": "C" }, app: {}, at: {} });
  await waitFor(`/강의 실습 마치기 Part 3/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "진행 일이 먼저(바꾸기 전 — 자동 A)");
  const p1 = await doc("proj/p1");
  await putDoc("proj/p1", { ...p1, exportedAt: TODAY + "T23:59:00+09:00", tasks: p1.tasks.map(t => t.title === "T-" + KEY_A ? { ...t, status: "보류" } : t) });
  await waitFor(`!/강의 실습 마치기 Part 3/.test((document.querySelector('.stepnow') || {}).textContent || "")`, 4000, "새 보류 상태 반영");
  s = await step(); ok(/하위 일 하나/.test(s.t), "새 상태 뒤: " + s.t);
  await putDoc("proj/p1", p1);
});

/* ---------- 19~21 프로젝트 탭 묶음 · 한 줄 · 순서 (2026-12-18 동욱 「#work 프로젝트를 누르면 태스크가 길게 일렬이라 불편」) ---------- */
const VIS = `(el => !!el && getComputedStyle(el).visibility === "visible" && el.getBoundingClientRect().height > 0)`;
const P_GA = "가 프로젝트 큰 방향", P_NA = "나 프로젝트 하위", P_DA = "다 프로젝트 따로";
const grpState = () => ev(`[...document.querySelectorAll('.tkgrp')].map(g => ({ n: g.querySelector('.fhead .pn').textContent, open: g.classList.contains('open'), head: g.querySelector('.fhead').textContent }))`);
const visRows = () => ev(`[...document.querySelectorAll('.tk-h')].filter(${VIS}).map(b => b.querySelector('.tk-t').textContent)`);
const secOpen = (k) => ev(`(() => { const b = document.querySelector('[data-act="fold"][data-k=' + JSON.stringify(${JSON.stringify(k)}) + ']'); return b ? b.closest('.fold').classList.contains('open') : null; })()`);

await test(19, "모든 태스크 · 프로젝트 상세 — 묶음 · 상태 칸 개수, 처음엔 진행만, 전체 펼치기 · 접기, 거르면 펼침", async () => {
  await home("#work/tasks");
  await waitFor(`document.querySelectorAll('.tkgrp').length >= 5`, 4000, "프로젝트 묶음");
  let g = await grpState();
  ok(g.map(x => x.n).join("|") === [P_GA, P_NA, P_DA, "미분류 · 없는프로젝트", "단독 태스크"].join("|"), "묶음 순서: " + g.map(x => x.n).join("|"));
  ok(g[0].open && g.slice(1).every(x => !x.open), "처음 펼침(진행 있는 묶음만): " + JSON.stringify(g.map(x => x.open)));
  ok(/진행 1/.test(g[0].head) && /다음 1/.test(g[0].head) && /▶ 강의 실습/.test(g[0].head), "가 묶음 머리: " + g[0].head);
  ok(/다음 1/.test(g[1].head) && !/보류/.test(g[1].head) && /가 프로젝트 큰 방향 아래/.test(g[1].head), "나 묶음 머리: " + g[1].head);
  ok(await secOpen("tks:" + P_GA + ":doing") === true && await secOpen("tks:" + P_GA + ":todo") === false, "가 안: 진행만 펼침");
  let v = await visRows(); ok(v.join("|") === KEY_A, "처음 보이는 줄: " + v.join("|"));
  ok(await ev(`document.querySelectorAll('.tk.tk-c.open').length === 0`), "처음부터 열린 줄");
  await click('[data-act="tkfoldall"][data-v="open"]'); await sleep(350);
  g = await grpState(); ok(g.every(x => x.open), "전체 펼치기 뒤 묶음: " + JSON.stringify(g.map(x => x.open)));
  v = await visRows(); ok(v.length === 6 /* 보류는 열린 것에서 뺀다 */ && await ev(`document.querySelectorAll('.tk.tk-c.open').length === 0`), "전체 펼치기 뒤 줄 " + v.length + " (줄은 한 줄 그대로)");
  await click('[data-act="tkfoldall"][data-v="close"]'); await sleep(350);
  g = await grpState(); ok(g.every(x => !x.open) && (await visRows()).length === 0, "전체 접기 뒤: " + JSON.stringify(g.map(x => x.open)));
  await click('[data-act="tkfoldall"][data-v="close"]');
  ok(/이미 모두 접혀 있어요/.test(await text(".tk-fall")), "다시 눌러도 말없이 끝남");
  /* 거르기 — 걸린 묶음 · 칸은 다 펼침, 개수는 거른 기준 */
  await click('.chip[data-act="tkfilter"][data-st="hold"]'); await sleep(350);
  g = await grpState(); ok(g.length === 1 && g[0].n === P_NA && g[0].open && /보류 1/.test(g[0].head), "보류만: " + JSON.stringify(g));
  ok((await visRows()).join("|") === "하위 일 멈춤", "보류 줄이 안 보임");
  await click('.chip[data-act="tkfilter"][data-st="open"]'); await click('.chip[data-act="tkfilter"][data-pr="C"]'); await sleep(350);
  g = await grpState(); ok(g.length === 1 && g[0].open && (await visRows()).join("|") === KEY_C, "C 만: " + JSON.stringify(g) + " " + (await visRows()));
  await click('.chip[data-act="tkfilter"][data-pr="all"]'); await sleep(300);
  g = await grpState(); ok(g[0].open && !g[1].open, "거르기를 풀면 처음 모양: " + JSON.stringify(g.map(x => x.open)));
  /* 프로젝트 상세 — 개수 네 칸(0 포함) · 진행만 펼침 · 끝은 최근 것부터 · 전체 펼치기 */
  await home("#work/p/" + encodeURIComponent(P_GA), false);
  const sum = await text(".tksum .stc"); ok(/진행 1/.test(sum) && /다음 1/.test(sum) && /보류 0/.test(sum) && /끝 2/.test(sum), "상세 개수: " + sum);
  ok(await secOpen("tks:" + P_GA + ":doing") === true && await secOpen("tks:" + P_GA + ":todo") === false && await secOpen("tks:" + P_GA + ":done") === false, "상세 처음 모양");
  await click('.tksum [data-act="tkfoldall"][data-v="open"]'); await sleep(350);
  v = await visRows(); ok(v.join("|") === [KEY_A, KEY_C, "끝난 일 하나", "끝난 일 둘"].join("|"), "상세 전체 펼치기 줄 순서: " + v.join("|"));
  await click('.tksum [data-act="tkfoldall"][data-v="close"]'); await sleep(350);
  ok((await visRows()).length === 0, "상세 전체 접기");
  /* 원문 문서는 「프로젝트 문서 n개」 한 줄로 접힘 — 그 줄에서 Tab 을 누르면 안쪽 문서 칸을 건너뛴다 */
  const docs = await ev(`(() => { const w = [...document.querySelectorAll('details.fold')].find(d => /프로젝트 문서/.test(d.querySelector('summary').textContent)); if (!w) return null; w.querySelector('summary').focus(); return { t: w.querySelector('summary').textContent, open: w.open }; })()`);
  ok(docs && /프로젝트 문서 2개/.test(docs.t) && !docs.open, "원문 문서 한 줄: " + JSON.stringify(docs));
  for (const type of ["keyDown", "keyUp"]) await P.send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  ok(await ev(`(() => { const w = [...document.querySelectorAll('details.fold')].find(d => /프로젝트 문서/.test(d.querySelector('summary').textContent)); const a = document.activeElement; return !(w.contains(a) && a !== w.querySelector('summary')); })()`), "접힌 원문 칸 안으로 Tab 초점이 들어감");
  /* 연 줄이 든 상태 칸 · 묶음을 접으면 — 그 줄의 조작 단추는 안 보이고 초점도 안 감 (검수: 특이도로 visible 이 남던 것) */
  await click('[data-act="fold"][data-k="tks:' + P_GA + ':doing"]'); await sleep(300);
  await click('.tk-h[data-k="' + KEY_A + '"]'); await sleep(350);
  ok(await ev(`document.querySelector('.tk.tk-c[data-k=${JSON.stringify(KEY_A)}]').classList.contains('open')`), "줄이 안 열림");
  await click('[data-act="fold"][data-k="tks:' + P_GA + ':doing"]'); await sleep(350);
  const hid = await ev(`(() => { const r = document.querySelector('.tk.tk-c[data-k=${JSON.stringify(KEY_A)}]'), b = r.querySelector('.pq-b'), h = r.querySelector('.tk-h'); b.focus(); const fb = document.activeElement === b; h.focus(); return { vis: ${VIS}(b), focusBtn: fb, focusHead: document.activeElement === h }; })()`);
  ok(!hid.vis && !hid.focusBtn && !hid.focusHead, "접힌 칸 안 연 줄: " + JSON.stringify(hid));
  await home("#work/tasks", false);
  await click('[data-act="fold"][data-k="tkg:' + P_GA + '"]'); await sleep(350);
  const hid2 = await ev(`(() => { const b = document.querySelector('.tk.tk-c[data-k=${JSON.stringify(KEY_A)}] .pq-b'); b.focus(); return { open: b.closest('.tk').classList.contains('open'), vis: ${VIS}(b), focus: document.activeElement === b }; })()`);
  ok(hid2.open && !hid2.vis && !hid2.focus, "접힌 묶음 안 연 줄: " + JSON.stringify(hid2));
  await shot("19-work-tasks");
});

await test(20, "태스크 한 줄 — 눌러 열고 닫기, 저장 · 다시 그리기 · 뒤로 · 다른 앱 다녀와도 그대로, 오늘 탭은 예전처럼", async () => {
  await home("#work/tasks");
  await waitFor(`!/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 4000);
  const row = `[...document.querySelectorAll('.tk.tk-c')].find(t => t.getAttribute('data-k') === ${JSON.stringify(KEY_A)})`;
  ok(await ev(`!${row}.classList.contains('open') && !${VIS}(${row}.querySelector('.pq-b'))`), "처음부터 조작 단추가 보임");
  ok(await ev(`/기한|지남|까지/.test(${row}.querySelector('.tk-h').textContent) && /기준 할 일 3 · 완료 1/.test(${row}.querySelector('.tk-h').textContent)`), "한 줄에 기한 · 기준 없음");
  await click(`.tk-h[data-k="${KEY_A}"]`); await sleep(400);
  ok(await ev(`${row}.classList.contains('open') && ${row}.querySelector('.tk-h').getAttribute('aria-expanded') === "true"`), "안 열림");
  let hit = ""; for (let i = 0; i < 12 && hit !== true; i++) { if (i) await sleep(150); hit = await ev(`(() => { const b = ${row}.querySelector('.pq-b[data-v="A"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === b ? true : (e ? e.className + " " + JSON.stringify(r) + " " + getComputedStyle(b).visibility : "없음"); })()`); }   /* 열리는 움직임 · 늦게 온 작업실 기록으로 다시 그려지는 것을 기다림 */
  ok(hit === true, "연 줄의 A 단추를 누를 수 없음: " + hit);
  ok(await ev(`/CH2 실습 칸 열기/.test(${row}.textContent) && !!${row}.querySelector('a.specialist')`), "자세히에 다음 걸음 · 앱 길 없음");
  await click(`${'.tk.tk-c.open .pq-b[data-v="A"]'}`);
  await waitFor(`(window.__fakeDocs()["marks/prio"].data.p || {})[${JSON.stringify(KEY_A)}] === "A"`, 4000, "A 저장");
  await sleep(300); ok(await ev(`${row}.classList.contains('open') && !!${row}.querySelector('.tk-h .pq-A')`), "저장 · 다시 그린 뒤 닫힘 · 한 줄에 A 없음");
  await click(`.tk.tk-c.open [data-act="tkinfo"]`); await waitFor(`document.querySelector('.tk.tk-c.open .tk-info')`, 4000, "기록 칸");
  ok(await ev(`${row}.classList.contains('open')`), "기록 연 뒤 닫힘");
  /* 단계별 보기로 갔다가 뒤로 · 다른 앱 다녀오기 · 새로고침 */
  await click('#sec-bar .sb-subs [data-h="#work"]'); await waitFor(`location.hash === "#work" && document.querySelector('.ol-tree')`, 3000, "단계별 보기");
  await ev(`history.back(), true`); await waitFor(`location.hash === "#work/tasks" && document.querySelector('.tk-h')`, 3000, "뒤로");
  ok(await ev(`${row}.classList.contains('open')`), "뒤로 온 뒤 닫힘");
  await go("/pw/index.html?solo=1"); await sleep(500); await ev(`history.back(), true`); await waitFor(homeReady, 10000); await sleep(500);
  ok(await ev(`!!${row} && ${row}.classList.contains('open')`), "다른 앱 다녀온 뒤 닫힘");
  await P.send("Page.reload", {}); await waitFor(homeReady, 10000); await sleep(400);
  ok(await ev(`${row}.classList.contains('open')`), "새로고침(같은 창) 뒤 닫힘");
  /* 같은 일은 프로젝트 상세에서도 열려 있음 · 다시 누르면 닫힘 */
  await home("#work/p/" + encodeURIComponent(P_GA), false);
  ok(await ev(`${row}.classList.contains('open')`), "상세에서 닫혀 있음");
  await click(`.tk-h[data-k="${KEY_A}"]`); await sleep(300);
  ok(await ev(`!${row}.classList.contains('open') && /열기/.test(${row}.querySelector('.tk-h .fx').textContent)`), "다시 눌러도 안 닫힘");
  /* 오늘 탭 A·B 줄도 같은 한 줄 모양(긴 카드 나열 없음) — 연 줄(S.tkOpen)은 여기서도 열린 채, 근거 줄은 늘 보임 */
  await home("#today/pick", false);
  ok(await ev(`!!document.querySelector('#today-prio > .tklist .tk-h') && [...document.querySelectorAll('#today-prio > .tklist .tkpr-b > .pq-why')].some(${VIS}) && document.querySelectorAll('#today-prio > .tklist .tkpr').length <= 5`), "오늘 탭 줄이 한 줄 모양이 아님");
  /* 폰 — 한 줄 단추 44px · 넘침 없음 */
  await size(390, 844, true); await home("#work/tasks", false);
  const ph = await ev(`({ w: document.documentElement.scrollWidth, small: [...document.querySelectorAll('.tk-h, [data-act="tkfoldall"]')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5).length })`);
  ok(ph.w <= 390 && ph.small === 0, "폰: " + JSON.stringify(ph));
  await shot("20-work-tasks-phone"); await size(1280, 900);
});

await test(21, "정본 프로젝트 순서 — 단계별 보기 · 모든 태스크 같은 순서(손자 포함), 칸 머리 「지금 · 다음」 = 상세 칸 첫 줄", async () => {
  await home("#work");
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);
  const base = SEED["snapshot/main"], ps = base.projects;
  const P_RA = "라 프로젝트 손자";
  const snap = { ...base, generatedAt: TODAY + "T07:00:00+09:00", projects: [ps[2], ps[1], ps[0], { name: P_RA, short: "라손자", parent: P_NA, deliverable: "손자 산출물", note: "", metrics: [], milestones: [] }],
    tasks: base.tasks.concat([{ title: "T-손자 일", project: "라손자", status: "할일", due: "", done: 0, total: 0, next: "" },
      { title: "T-다 일 기한", project: "다따로", status: "할일", due: TODAY, done: 0, total: 0, next: "" },
      { title: "T-다 일 B", project: "다따로", status: "할일", due: "", done: 0, total: 0, next: "" }]) };
  await putDoc("marks/prio", { p: { "다 일 B": "B", [KEY_C]: "C" }, app: {}, at: {} });
  await putDoc("snapshot/main", snap);
  await waitFor(`${olN("ol:p:" + P_RA)}`, 5000, "손자 프로젝트가 단계별 보기에");
  const order = await olPs();
  ok(order.join("|") === [P_DA, P_GA, P_NA, P_RA, "미분류 · 없는프로젝트", "미소속"].join("|"), "단계별 보기 차례(하위는 위 바로 뒤 · 단독 태스크 맨 뒤): " + order.join("|"));
  const m = await ev(`({ na: ${olN("ol:p:" + P_NA)}.style.marginLeft, ra: ${olN("ol:p:" + P_RA)}.style.marginLeft, da: ${olN("ol:p:" + P_DA)}.querySelector(':scope > .fhead').textContent })`);
  ok(m.na === "14px" && m.ra === "28px", "하위 · 손자 들여쓰기: " + JSON.stringify(m));
  ok(/다음 A\s*다 일 기한/.test(m.da), "다 칸 머리 「다음」(기한 오늘 → 자동 A): " + m.da);
  await click('#sec-bar .sb-subs [data-h="#work/tasks"]'); await waitFor(`document.querySelectorAll('.tkgrp').length >= 6`, 4000, "모든 태스크");
  const g = await grpState();
  ok(g.map(x => x.n).join("|") === [P_DA, P_GA, P_NA, P_RA, "미분류 · 없는프로젝트", "단독 태스크"].join("|"), "목록 묶음 순서: " + g.map(x => x.n).join("|"));
  ok(/다 일 기한/.test(g[0].head), "다 묶음 머리 첫 줄: " + g[0].head);
  await home("#work/p/" + encodeURIComponent(P_DA), false);
  await click('.tksum [data-act="tkfoldall"][data-v="open"]'); await sleep(350);
  const rows = await visRows();
  ok(rows.join("|") === ["다 일 기한", "다 일 B", "따로 콘텐츠 대본 쓰기"].join("|"), "상세 다음 칸 순서(자동 A 기한 오늘 › 직접 B › 자동 B): " + rows.join("|"));
  await putDoc("snapshot/main", base);
});

/* 22 자동 중요·급함 · 보류 확인함 (2026-12-18 동욱 「ABCD 판단은 더 자율적으로 … 보류인 것들은 내가 컨펌 할 수 있게 한구석에 따로 떼 놓고 직관적으로」) */
await test(22, "자동 A~D(점선 · 근거 · 직접 바꾸기 · 자동으로 되돌리기 · 다른 직접 값 보존) · 보류 확인함(바로가기 · 사유 · 유지 확인 저장 · 사유 바뀌면 다시 확인 · 되돌리기)", async () => {
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);
  const K = "따로 콘텐츠 대본 쓰기", H = "하위 일 멈춤";
  await home("#work/tasks");
  await waitFor(`!/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 4000);
  await click(`.tk-h[data-k="${K}"]`); await sleep(250);
  const auto = () => ev(`(() => { const b = document.querySelector('${prioBtn(K, "B")}'); const q = b.closest('.pq'); return { cls: b.className, pressed: b.getAttribute('aria-pressed'), why: q.querySelector('.pq-why').textContent, reset: !!q.querySelector('[data-act="tkprioauto"]') }; })()`);
  let a = await auto();
  ok(/pq-auto/.test(a.cls) && a.pressed === "false" && /자동 · 상위 사업 2순위/.test(a.why) && !a.reset, "자동 B 표시: " + JSON.stringify(a));
  await click(prioBtn(K, "C")); await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(K)}] === "C"`, 4000, "직접 C");
  a = await auto(); ok(!/pq-auto/.test(a.cls) && /직접 정함 · 자동이면 B/.test(a.why) && a.reset, "직접 정한 뒤: " + JSON.stringify(a));
  await click(`[data-act="tkprioauto"][data-k="${K}"]`);
  await waitFor(`!(${JSON.stringify(K)} in window.__fakeDocs()["marks/prio"].data.p)`, 4000, "자동으로 되돌리기");
  a = await auto(); ok(/pq-auto/.test(a.cls) && !a.reset, "되돌린 뒤 자동 아님: " + JSON.stringify(a));
  ok((await doc("marks/prio")).p[KEY_C] === "C", "다른 직접 값(광고 세트 C)이 지워짐");
  /* 오늘 탭 — 보류 바로가기는 주소를 안 바꾸고 확인함을 펼침 */
  await home("#today/pick", false);
  await waitFor(`document.querySelector('[data-act="tkholdgo"]')`, 4000, "보류 바로가기");
  ok(await ev(`!document.querySelector('#today-hold .fold').classList.contains('open')`), "보류 확인함이 처음부터 펼쳐짐");
  await click('[data-act="tkholdgo"]'); await sleep(300);
  await waitFor(`/유지 확인 필요 1/.test(document.querySelector('#today-hold').textContent)`, 4000, "확인 표시 읽기");
  const hb = await ev(`({ hash: location.hash, open: document.querySelector('#today-hold .fold').classList.contains('open'), tx: document.querySelector('#today-hold').textContent })`);
  ok(hb.hash === "#today/pick" && hb.open, "바로가기(주소는 ☀️ 추천 탭 그대로): " + JSON.stringify({ hash: hb.hash, open: hb.open }));
  ok(hb.tx.includes(H) && /유지 확인 필요 1/.test(hb.tx) && /적힌 사유가 없어요/.test(hb.tx) && /작업실에서 재개/.test(hb.tx), "확인함 글: " + hb.tx.slice(0, 200));
  ok(await ev(`document.querySelector('#today-hold a[href^="#work/pw/t/"]').getAttribute('href') === "#work/pw/t/" + encodeURIComponent(${JSON.stringify(H)})`), "재개가 작업실 그 태스크가 아님");
  /* 유지 확인 — 표시만 저장, 상태 그대로 */
  await click(`[data-act="tkholdkeep"][data-k="${H}"][data-v="keep"]`);
  await waitFor(`((window.__fakeDocs()["marks/prio"].data.hold || {})[${JSON.stringify(H)}] || {}).at`, 4000, "유지 확인 저장");
  await waitFor(`/모두 유지 확인함/.test(document.querySelector('#today-hold').textContent) && /✓ 유지 확인/.test(document.querySelector('#today-hold').textContent)`, 3000, "유지 확인 표시");
  ok((await doc("snapshot/main")).tasks.find(t => t.title === "T-" + H).status === "보류", "태스크 상태가 바뀜");
  /* 다른 앱에서 새 보류 사유가 오면 다시 확인 필요 */
  const at = new Date().toISOString();
  await putDoc("taskwork/pw-hold1", { task: H, from: "프로젝트 작업실", status: "보류", steps: {}, log: [{ at, text: "보류 — 바깥 답 기다림" }], synced: false, updatedAt: at });
  await waitFor(`/바깥 답 기다림/.test(document.querySelector('#today-hold').textContent) && /유지 확인 필요 1/.test(document.querySelector('#today-hold').textContent)`, 4000, "새 사유 → 다시 확인");
  /* 다시 확인 → 되돌리기 */
  await click(`[data-act="tkholdkeep"][data-k="${H}"][data-v="keep"]`);
  await waitFor(`/모두 유지 확인함/.test(document.querySelector('#today-hold').textContent)`, 4000, "다시 확인");
  await click(`[data-act="tkholdkeep"][data-k="${H}"][data-v="undo"]`);
  await waitFor(`!(${JSON.stringify(H)} in (window.__fakeDocs()["marks/prio"].data.hold || {}))`, 4000, "되돌리기 저장");
  ok(await ev(`/유지 확인 필요 1/.test(document.querySelector('#today-hold').textContent)`), "되돌린 뒤 표시");
  /* 보류는 지금 한 걸음 · A·B 에 안 뜸 */
  ok(await ev(`!/${H}/.test((document.querySelector('.stepnow') || {}).textContent || "") && ![...document.querySelectorAll('#today-prio > .tklist .tk-t')].some(x => x.textContent === ${JSON.stringify(H)})`), "보류가 추천 · A·B 에 뜸");
  await size(390, 844, true); await home("#today/pick", false); await click('[data-act="tkholdgo"]'); await sleep(300);
  const ph = await ev(`({ w: document.documentElement.scrollWidth, small: [...document.querySelectorAll('#today-hold .hold-act .btn')].filter(b => b.getBoundingClientRect().height < 43.5).length })`);
  ok(ph.w <= 390 && ph.small === 0, "폰: " + JSON.stringify(ph));
  await size(1280, 900);
});

await test(23, "단독 태스크 — project 가 빈 일은 오류가 아닌 정상 묶음(단계별 보기 · 모든 태스크 · 상세), 미분류만 정정 안내, 오늘 여러 개 고르기, 옛 미소속 주소 · 이름 충돌", async () => {
  await home("#work");
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);
  const base = SEED["snapshot/main"];
  await putDoc("snapshot/main", { ...base, generatedAt: TODAY + "T07:00:00+09:00", tasks: base.tasks.concat([{ title: "T-따로 하는 두 번째", project: "", status: "진행", due: "", done: 0, total: 0, next: "" }]) });
  await waitFor(`(${olN("ol:p:미소속")}) && ${olN("ol:p:미소속")}.querySelector('.fhead').textContent.includes("진행 1")`, 5000, "단독 태스크 칸");
  /* 단계별 보기 — 정상 칸 + 오늘에 추가(프로젝트와 같음) · 자세히는 옛 미소속 주소 그대로 */
  await olOpen("ol:p:미소속");
  ok(await ev(`!!${olN("ol:p:미소속")}.querySelector('.ol-acts [data-act="daypkopen"][data-sc="p"][data-v="미소속"]')`), "단독 태스크 칸에 오늘에 추가가 없음");
  ok(await ev(`${olN("ol:p:미소속")}.querySelector('.ol-acts a').getAttribute('href') === "#work/p/" + encodeURIComponent("미소속")`), "옛 미소속 주소가 바뀜");
  /* 모든 태스크 — 보이는 이름 · 정상 안내 · 미분류 안내는 따로 */
  await click('#sec-bar .sb-subs [data-h="#work/tasks"]'); await waitFor(`document.querySelectorAll('.tkgrp').length >= 5`, 4000, "모든 태스크");
  const t = await ev(`(() => { const by = {}; document.querySelectorAll('.tkgrp').forEach(g => { by[g.querySelector('.fhead .pn').textContent] = g; }); const s = by["단독 태스크"], m = by["미분류 · 없는프로젝트"];
    return { solo: !!s, soloTx: s ? s.textContent : "", soloCls: s ? s.className : "", misc: !!m, miscTx: m ? m.textContent : "", miscCls: m ? m.className : "", old: !!by["미소속"] }; })()`);
  ok(t.solo && !t.old, "모든 태스크에 단독 태스크 묶음이 없거나 옛 이름이 남음: " + JSON.stringify(t));
  ok(/tksolo/.test(t.soloCls) && !/tkx/.test(t.soloCls), "단독 태스크가 오류 모양(tkx)임: " + t.soloCls);
  ok(/프로젝트 없이 따로 관리하는 일/.test(t.soloTx) && !/고치면 제자리|정상이에요|고칠 필요|혼자|project|미소속/.test(t.soloTx), "단독 태스크 안내가 짧은 말이 아니거나 내부 값이 보임: " + t.soloTx);
  ok(/tkx/.test(t.miscCls) && /고치면 제자리/.test(t.miscTx), "미분류 정정 안내가 사라짐: " + t.miscCls + " " + t.miscTx);
  /* 옛 미소속 주소 — 단독 태스크 상세 + 오늘 여러 개 고르기 */
  await go("/home/index.html#work/p/" + encodeURIComponent("미소속"), { fresh: false });
  await waitFor(`/단독 태스크/.test(document.querySelector('#app .head').textContent) && document.querySelector('.dpk-bar')`, 6000, "단독 태스크 상세");
  ok(await ev(`!document.querySelector('[data-act="chatproj"]') && !/오류|꼭 고쳐/.test(document.querySelector('#app .head').textContent)`), "단독 태스크 상세가 프로젝트 전용 단추를 보이거나 오류 톤임");
  await click('[data-act="daypkopen"]'); await waitFor(`!!document.querySelector('#dpk .dpk-i')`, 4000, "오늘 고르기 칸");
  const items = await ev(`[...document.querySelectorAll('#dpk .dpk-i')].map(b => b.querySelector('.dpk-tx b').textContent)`);
  ok(items.length >= 2 && items.includes("어디에도 없는 일") && items.includes("따로 하는 두 번째"), "단독 태스크 둘이 고르기에 없음: " + items);
  await click('[data-act="daypkall"][data-v="on"]'); await click('[data-act="daypkgo"]:not([disabled])');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"] || { data: { items: [] } }).data.items.filter(x => /어디에도 없는 일|따로 하는 두 번째/.test(x.text)).length === 2`, 5000, "오늘에 둘 다 담김");
  /* 오늘 하루 줄 · 오늘 추가 검색 결과에도 내부 값(미소속) 대신 「단독 태스크」 */
  await home("#today/run", false);
  await waitFor(`/어디에도 없는 일/.test((document.getElementById('today-day') || {}).textContent || "") && /따로 하는 두 번째/.test(document.getElementById('today-day').textContent)`, 6000, "오늘 하루에 단독 태스크 둘");
  const day = await ev(`document.getElementById('today-day').textContent`);
  ok(/어디에도 없는 일/.test(day) && /따로 하는 두 번째/.test(day), "오늘 하루에 담은 단독 태스크가 없음");
  ok(!/미소속/.test(day), "오늘 하루에 내부 값 「미소속」이 그대로 보임");
  /* 이름 충돌 — 실제 프로젝트가 「단독 태스크」 이름이면 둘이 같은 이름으로 안 보이게 */
  await putDoc("snapshot/main", { ...base, generatedAt: TODAY + "T08:00:00+09:00", projects: base.projects.concat([{ name: "단독 태스크", short: "", parent: "", deliverable: "진짜 프로젝트", note: "", metrics: [], milestones: [] }]) });
  await home("#work", false);
  await waitFor(`[...document.querySelectorAll('.ol-p > .fhead .ol-name')].some(b => /단독 태스크 \\(프로젝트 밖\\)/.test(b.textContent))`, 6000, "이름 충돌 단계별 보기 갱신");
  const names = await ev(`[...document.querySelectorAll('.ol-p > .fhead .ol-name')].map(b => b.textContent.replace(/^(📌|🗂) /u, ""))`);
  ok(names.includes("단독 태스크") && names.includes("단독 태스크 (프로젝트 밖)"), "실제 프로젝트와 이름이 겹쳐 구분이 안 됨: " + names);
  /* 실제 프로젝트 이름이 「미소속」이면 단독 묶음은 별도 열쇠 — 둘이 한 묶음으로 합쳐지지 않음 */
  await putDoc("snapshot/main", { ...base, generatedAt: TODAY + "T09:00:00+09:00", projects: base.projects.concat([{ name: "미소속", short: "", parent: "", deliverable: "진짜 프로젝트", note: "", metrics: [], milestones: [] }]) });
  await home("#work/tasks", false); await waitFor(`document.querySelectorAll('.tkgrp').length >= 5`, 4000, "모든 태스크");
  const g2 = await ev(`[...document.querySelectorAll('.tkgrp')].map(g => g.querySelector('.fhead .pn').textContent)`);
  ok(g2.includes("단독 태스크") && !g2.includes("미소속"), "실제 「미소속」 프로젝트가 있어도 단독 묶음은 따로여야 함: " + g2);
  await go("/home/index.html#work/p/" + encodeURIComponent("미소속"), { fresh: false });
  await waitFor(`/미소속/.test(document.querySelector('#app .head').textContent)`, 5000, "실제 미소속 프로젝트 상세");
  ok(await ev(`!/어디에도 없는 일/.test(document.getElementById('app').textContent)`), "단독 태스크가 같은 이름의 실제 프로젝트에 섞여 들어감");
});

await test(24, "기록 루틴 — 경건생활 · QnA · 운동 · 지출 · 스킨케어가 루틴, 나머지 기록은 접어서 · 시간 · 프로젝트 · 고치기 · 지우기 · 되살리기 · 기록 칸 더하기", async () => {
  await size(1280, 900); await home("#today/routine");
  const R = () => ev(`(window.__fakeDocs()["marks/routines"] || {}).data || null`);
  const setv = (id, v) => ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); if (!e) return false; e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await waitFor(`document.querySelector('#today-checks .rt-due')`, 6000, "오늘 루틴 목록");
  const due = () => ev(`[...document.querySelectorAll('#today-checks .rt-due .rt-item')].map(i => { const c = i.querySelector('.crow'); return c ? c.id : "ck:" + i.querySelector('.rt-t').textContent; })`);
  const other = () => ev(`[...document.querySelectorAll('#today-checks .rt-other .crow')].map(r => r.id)`);
  /* 처음 — 기본 다섯 중 기록 칸이 있는 넷(자료에 스킨케어 칸 없음)이 루틴, 저널 · 식단은 그 밖의 기록 */
  ok(JSON.stringify(await due()) === JSON.stringify(["row-worship", "row-qna", "row-workout", "row-spend"]), "처음 오늘 루틴: " + await due());
  ok(JSON.stringify(await other()) === JSON.stringify(["row-journal", "row-meal"]), "그 밖의 기록: " + await other());
  ok(/1\/5/.test(await text('#today-checks .ring')), "진행 고리(자료에 경건생활 체크 하나 · 분모 = 기록 루틴 넷 + 🗣 큰바위 기본 줄 하나, 2026-12-27): " + await text('#today-checks .ring'));
  ok(await R() === null, "아무것도 안 했는데 루틴 목록을 저장함");
  /* 기록 루틴 체크 = 그 기록 칸(items) 그대로 */
  await click('#today-checks .rt-due #wchk-spend');
  await waitFor(`((window.__fakeDocs()["checks/${TODAY}"] || {}).data || { items: {} }).items.spend === true`, 4000, "지출 체크 저장(기록 칸 items 그대로)");
  await waitFor(`/2\\/5/.test(document.querySelector('#today-checks .ring').textContent)`, 3000, "고리 2/5(큰바위 기본 줄 포함)");
  /* 오늘 루틴 줄에서 바로 시간 · 요일 정하기(2026-12-19 동욱 「기존 루틴도 시간별 평일 등등 잘 지정할 수 있게」) — 관리 칸을 안 열어도 그 줄 아래에 고치기 칸 */
  ok(await ev(`[...document.querySelectorAll('#today-checks .rt-due .rt-item')].every(d => d.querySelector('.rt-meta [data-act="rtedgo"]'))`), "루틴 줄마다 시간 · 요일 단추가 없음");
  await click('#today-checks .rt-due [data-act="rtedgo"][data-id="rec-qna"]');
  await waitFor(`document.querySelector('#today-checks .rt-due .rt-item > .rt-edit #rt-ed-time')`, 3000, "줄 아래 고치기 칸");
  await setv("rt-ed-time", "21:40");
  await click('#today-checks .rt-due .rt-edit [data-act="rteday"][data-days=""]');
  await waitFor(`(() => { const e = document.getElementById('rt-ed-time'); return e && e.value === "21:40"; })()`, 3000, "요일 칩 누른 뒤에도 쓴 시간이 남음");
  await click('#today-checks .rt-due .rt-edit [data-act="rtedsave"]');
  await waitFor(`(() => { const r = ((window.__fakeDocs()["marks/routines"] || {}).data || { list: [] }).list.find(x => x.id === "rec-qna"); return r && r.time === "21:40"; })()`, 4000, "줄에서 고친 시간 저장");
  await waitFor(`!document.querySelector('#today-checks .rt-due .rt-edit')`, 3000, "저장 뒤 고치기 칸 닫힘");
  /* 관리 열기 → 지출 고치기: 이름 · 시간 · 프로젝트 */
  await click('[data-act="fold"][data-k="rtEdit"]');
  await waitFor(`document.querySelector('[data-act="rted"][data-id="rec-spend"]')`, 3000, "고치기 단추");
  const btns = await ev(`[...document.querySelectorAll('.rt-m')].map(li => [...li.querySelectorAll('.rt-mb .btn')].map(b => b.textContent).join("|"))`);
  ok(btns.every(b => /고치기/.test(b) && /지우기/.test(b) && /쉬기|다시 켜기/.test(b)), "줄마다 고치기 · 쉬기 · 지우기: " + btns);
  await click('[data-act="rted"][data-id="rec-spend"]');
  await waitFor(`document.getElementById('rt-ed-title')`, 3000, "고치기 칸");
  await setv("rt-ed-title", "지출 기록"); await setv("rt-ed-time", "06:30"); await setv("rt-ed-proj", "다 프로젝트 따로");
  await click('[data-act="rteday"][data-id="rec-spend"][data-days="1,2,3,4,5"]');   /* 다시 그려도 쓴 값 남는지 */
  ok(await ev(`document.getElementById('rt-ed-title').value === "지출 기록" && document.getElementById('rt-ed-time').value === "06:30"`), "요일 누르니 쓴 이름 · 시간이 사라짐");
  await click('[data-act="rteday"][data-id="rec-spend"][data-days=""]');
  await click('[data-act="rtedsave"][data-id="rec-spend"]');
  await waitFor(`(() => { const d = (window.__fakeDocs()["marks/routines"] || {}).data; const r = d && d.list.find(x => x.id === "rec-spend"); return r && r.time === "06:30" && r.proj === "다 프로젝트 따로" && r.title === "지출 기록" && !r.days.length && d.recSeeded; })()`, 4000, "고친 값 저장");
  ok((await R()).list.length === 5, "기본 다섯이 같이 저장 안 됨");
  ok((await due())[0] === "row-spend", "시간 정한 지출이 맨 앞이 아님: " + await due());
  const meta = await ev(`(() => { const i = document.querySelector('#today-checks .rt-due .rt-item'); const a = i.querySelector('.rt-meta a'); return { t: i.querySelector('.rt-meta').textContent, href: a && a.getAttribute('href'), lbl: i.querySelector('.lbl').textContent }; })()`);
  ok(/06:30/.test(meta.t) && meta.href === "#work/p/" + encodeURIComponent("다 프로젝트 따로") && meta.lbl === "지출 기록", "시간 · 프로젝트 줄 · 이름: " + JSON.stringify(meta));
  /* 지우기 — 한 번 더 묻고 · 기록 칸은 그 밖의 기록으로 · 되살리기 */
  await click('[data-act="rtdel"][data-id="rec-qna"]');
  await waitFor(`document.querySelector('.rt-del [data-act="rtdelyes"]')`, 3000, "지울까요");
  ok(!!(await R()).list.find(x => x.id === "rec-qna"), "묻기만 했는데 지움");
  await click('[data-act="rtdelno"]'); ok(await ev(`!document.querySelector('.rt-del')`), "취소가 안 닫힘");
  await click('[data-act="rtdel"][data-id="rec-qna"]'); await click('.rt-del [data-act="rtdelyes"]');
  await waitFor(`!(window.__fakeDocs()["marks/routines"].data.list.find(x => x.id === "rec-qna"))`, 4000, "지우기 저장");
  ok(!(await due()).includes("row-qna") && (await other()).includes("row-qna"), "지운 QnA 가 그 밖의 기록으로 안 감: " + await due() + " / " + await other());
  ok(await ev(`!!document.querySelector('[data-act="rtaddrec"][data-key="qna"]')`), "지운 기록 칸을 다시 루틴으로 더할 단추 없음");
  await click('[data-act="rtundo"]');
  await waitFor(`(window.__fakeDocs()["marks/routines"].data.list.findIndex(x => x.id === "rec-qna")) === 1`, 4000, "제자리로 되살리기");
  ok((await due()).includes("row-qna"), "되살린 QnA 가 오늘 루틴에 없음");
  /* 새 루틴 — 시간 · 프로젝트 같이 */
  await setv("rt-new", "물 2L 마시기"); await setv("rt-new-time", "08:00"); await setv("rt-new-proj", "가 프로젝트 큰 방향");
  await click('[data-act="rtadd"]');
  await waitFor(`(window.__fakeDocs()["marks/routines"].data.list.some(x => x.title === "물 2L 마시기" && x.time === "08:00" && x.proj === "가 프로젝트 큰 방향" && !x.rec))`, 4000, "새 루틴 저장");
  ok(JSON.stringify((await due()).slice(0, 2)) === JSON.stringify(["row-spend", "ck:물 2L 마시기"]), "시간 순(06:30 → 08:00): " + await due());
  ok(await ev(`document.getElementById('rt-new').value === "" && document.getElementById('rt-new-time').value === ""`), "더한 뒤 칸이 안 비워짐");
  /* 기록 칸을 루틴으로 — 저널 */
  await click('[data-act="rtaddrec"][data-key="journal"]');
  await waitFor(`(window.__fakeDocs()["marks/routines"].data.list.some(x => x.rec === "journal"))`, 4000, "저널 루틴 저장");
  ok((await due()).includes("row-journal") && !(await other()).includes("row-journal"), "저널이 루틴으로 안 옮겨짐");
  /* 쓰던 기록 칸 이름을 직접 써도 기록 루틴(같은 이름 거절 아님) */
  await setv("rt-new", "식단"); await click('[data-act="rtadd"]');
  await waitFor(`(window.__fakeDocs()["marks/routines"].data.list.some(x => x.rec === "meal"))`, 4000, "식단 이름으로 기록 루틴");
  ok((await other()).length === 0 && !(await ev(`document.querySelector('#today-checks .rt-other')`)), "다 루틴인데 그 밖의 기록 칸이 남음");
  await ev(`document.getElementById('today-checks').scrollIntoView(), true`); await shot("24-routine-pc");
  /* 다시 열어도 그대로(서버 값) */
  await home("#today/routine", false);
  await waitFor(`document.querySelector('#today-checks .rt-due')`, 6000, "다시 연 오늘 루틴");
  ok((await due())[0] === "row-spend" && (await due()).includes("ck:물 2L 마시기"), "다시 열면 순서가 다름: " + await due());
  /* 폰 390 — 넘침 없음 · 관리 단추 · 칸 44px */
  await size(390, 844, true); await home("#today/routine", false);
  if (await ev(`document.querySelector('[data-act="fold"][data-k="rtEdit"]').getAttribute('aria-expanded') !== "true"`)) await click('[data-act="fold"][data-k="rtEdit"]');
  await waitFor(`(() => { const b = document.querySelector('[data-act="rted"]'); return b && b.offsetParent; })()`, 3000, "폰 관리 펼침");
  await click('[data-act="rted"][data-id="rec-spend"]'); await waitFor(`document.getElementById('rt-ed-time')`, 3000, "폰 고치기 칸");
  const m = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, seen: [...document.querySelectorAll('#today-checks .rt-mb .btn, #today-checks .rt-when input, #today-checks .rt-when select, #rt-ed-title')].filter(b => b.offsetParent).length, small: [...document.querySelectorAll('#today-checks .rt-mb .btn, #today-checks .rt-when input, #today-checks .rt-when select, #rt-ed-title, #today-checks .rt-recs .chip')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.id || b.textContent) })`);
  ok(m.seen >= 10, "폰에서 관리 단추 · 칸이 안 보임(접힘?): " + m.seen);
  ok(m.over <= 0 && !m.small.length, "폰 넘침 · 작은 단추: " + JSON.stringify(m));
  await ev(`document.getElementById('rt-ed-title').scrollIntoView({ block: "center" }), true`); await shot("24-routine-phone-edit");
  await size(1280, 900);
});

await test(25, "옛 한눈에 주소(#work/tree) → 단계별 보기 · 멈춘 허브 칸(줄기 뒤 · 그 자리로) · 거르기(중요도 · 상태 · 분류 · 줄기 뒤) · 오늘 한 줄 알림 · 320/390", async () => {
  await home("#work/tree");
  await waitFor(`document.querySelector('.ol-tree .ol-p')`, 6000, "단계별 보기");
  const t = await ev(`({ seg: [...document.querySelectorAll('#sec-bar .sb-subs .sb-s')].map(b => b.textContent + ":" + b.getAttribute('aria-selected')),
    stall: [...document.querySelectorAll('#work-stall .stl-a')].map(a => a.textContent + "|" + a.getAttribute('href')), stallOpen: !!document.querySelector('#work-stall .fold.open'),
    old: document.querySelectorAll('.tree, .tr-p').length })`);
  ok(t.seg.some(x => /단계별 보기:true/.test(x)) && !t.seg.some(x => /한눈에/.test(x)), "옛 주소에서 단계별 보기가 안 눌림: " + t.seg);
  ok(t.stallOpen && !t.old, "옛 주소로 오면 멈춘 허브 칸이 펼쳐져야 함: " + JSON.stringify(t));
  ok(await ev(`(() => { const r = document.getElementById('work-stall').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && document.getElementById('work-stall').getBoundingClientRect().top > document.querySelector('.ol-tree').getBoundingClientRect().top; })()`), "옛 주소(오늘 알림)로 오면 줄기 뒤 멈춘 허브 칸으로 가야 함");
  ok(t.stall.some(x => /나 프로젝트 하위/.test(x) && /진행 중인 일이 없어요 · 다음 1개 대기/.test(x) && x.endsWith("|#work/p/" + encodeURIComponent("나 프로젝트 하위"))), "멈춘 칸 — 하위: " + t.stall);
  ok(t.stall.some(x => /가 프로젝트 큰 방향/.test(x) && /기한 지난 일 1개/.test(x)), "멈춘 칸 — 기한: " + t.stall);
  ok(await ev(`/⚠ 멈춤/.test(${olN("ol:p:나 프로젝트 하위")}.querySelector('.fhead').textContent)`), "멈춘 프로젝트 칸 머리에 ⚠ 멈춤 없음");
  await home("#work", false);
  ok(await ev(`!document.querySelector('#work-stall .fold.open')`), "#work 에서는 멈춘 칸이 접혀야 함");
  /* 칸 펴기 — 태스크 줄은 모든 태스크와 같은 줄(진행 먼저 · 처음엔 끝 빠짐) */
  await olOpen("ol:p:가 프로젝트 큰 방향");
  const rows = () => ev(`[...${olN("ol:p:가 프로젝트 큰 방향")}.querySelectorAll('.tk-h .tk-t')].map(b => b.textContent)`);
  let r = await rows();
  ok(r.join("|") === ["강의 실습 마치기 Part 3", "광고 세트 만들기"].join("|"), "가 칸 태스크(열린 것만 · 진행 먼저): " + r.join("|"));
  /* 옆 거르기 — 칩 수는 다른 거르기를 건 채 그 칩을 누르면 남을 수 */
  const chips = (g) => ev(`[...document.querySelectorAll('.ol-side [data-g="${g}"]')].map(b => b.textContent.replace(/\\s+/g, " ").trim() + (b.getAttribute('aria-pressed') === "true" ? "*" : ""))`);
  ok((await chips("st")).join("|") === "열린 것 6*|진행 1|다음 5|기다림 0|보류 1|끝 2|전부 9", "상태 칩: " + (await chips("st")).join("|"));
  ok((await chips("kd")).join("|") === "전부 6*|📎 미션 없음 4|📌 단독 1|🗂 미분류 1", "분류 칩(없는 분류는 숨김): " + (await chips("kd")).join("|"));
  ok(/6개 보임 · 전체 9개/.test(await text('.ol-cnt')), "보임 수: " + await text('.ol-cnt'));
  await click('.ol-side [data-g="st"][data-v="all"]'); await sleep(250);
  r = await rows();
  ok(r.length === 4 && r[0] === "강의 실습 마치기 Part 3" && r.includes("끝난 일 하나") && await ev(`${olN("ol:p:가 프로젝트 큰 방향")}.classList.contains('open') && ${olN("ol:p:다 프로젝트 따로")}.classList.contains('open')`), "상태 「전부」 — 걸린 칸 펼침 · 끝 포함: " + r.join("|"));
  await click('.ol-side [data-g="st"][data-v="all"]'); await sleep(250);
  ok(await ev(`document.querySelector('.ol-side [data-g="st"][data-v="open"]').getAttribute('aria-pressed') === "true"`), "같은 칩을 다시 누르면 처음 값(열린 것)으로");
  await click('.ol-side [data-g="kd"][data-v="solo"]'); await sleep(250);
  ok((await olPs()).join("|") === "미소속" && /1개 보임/.test(await text('.ol-cnt')), "분류 「단독」: " + (await olPs()).join("|"));
  await click('.ol-side [data-g="kd"][data-v="all"]'); await sleep(200);
  await click('.ol-quick [data-g="pr"][data-v="C"]'); await sleep(250);
  ok((await olPs()).join("|") === "가 프로젝트 큰 방향" && (await rows()).join("|") === "광고 세트 만들기", "중요도 C: " + (await olPs()).join("|") + " / " + (await rows()).join("|"));
  /* 거르기는 이 창에 남음 — 다른 탭 다녀와도 · 새로고침해도 */
  await home("#today/run", false); await home("#work", false);
  ok(await ev(`document.querySelector('.ol-quick [data-g="pr"][data-v="C"]').getAttribute('aria-pressed') === "true"`), "탭 다녀온 뒤 거르기가 풀림");
  await P.send("Page.reload", {}); await waitFor(homeReady, 10000); await sleep(400);
  ok(await ev(`document.querySelector('.ol-quick [data-g="pr"][data-v="C"]').getAttribute('aria-pressed') === "true"`), "새로고침 뒤 거르기가 풀림");
  await click('.ol-fnow [data-act="olfclear"]'); await sleep(250);
  ok(await ev(`!document.querySelector('.ol-fnow [data-act="olfclear"]') && document.querySelector('.ol-quick [data-g="pr"][data-v="all"]').getAttribute('aria-pressed') === "true"`), "거르기 풀기");
  ok(await ev(`document.activeElement === document.querySelector('.ol-quick [data-g="pr"][data-v="all"]')`), "풀고 나면 중요도 전체로 초점 이동");
  await shot("25-outline-pc");
  /* 오늘 탭 한 줄 알림 → #work/tree(옛 주소 그대로) */
  await home("#today/run");
  await waitFor(`document.querySelector('.stall-note a')`, 6000, "오늘 알림");
  ok(await ev(`/멈춘 허브 3개/.test(document.querySelector('.stall-note a').textContent) && document.querySelector('.stall-note a').getAttribute('href') === "#work/tree"`), "오늘 알림 글 · 링크");
  /* 폰 320 · 390 — 넘침 없음 · 누를 곳 44px · 거르기 칸은 줄기 뒤(2026-12-20 「항목별 확인보다 단계가 먼저」) · 멈춘 허브 칸은 그 뒤, 옛 주소면 그 자리로 */
  for (const w of [320, 390]) {
    await size(w, 800, true); await home("#work/tree", false);
    await waitFor(`document.querySelector('.ol-tree .ol-p')`, 6000, "폰 단계별 보기");
    await olOpen("ol:p:가 프로젝트 큰 방향");
    const m = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, sideBelow: document.querySelector('.ol-side').getBoundingClientRect().top > document.querySelector('.ol-tree').getBoundingClientRect().bottom - 1, stallBelow: document.getElementById('work-stall').getBoundingClientRect().top > document.querySelector('.ol-tree').getBoundingClientRect().bottom - 1,
      small: [...document.querySelectorAll('#sec-bar .sb-subs .sb-s, #work-stall .stl-a, .ol-n > .fhead, .ol-chips .chip, .ol-acts .btn, .tk-h')].filter(b => b.offsetParent && (b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5)).map(b => b.textContent.slice(0, 20)) })`);
    ok(m.over <= 0 && !m.small.length && m.sideBelow && m.stallBelow, w + "px 넘침 · 작은 단추 · 거르기 · 멈춘 칸 위치: " + JSON.stringify(m));
    if (w === 390) await shot("25-outline-phone");
  }
  await size(1280, 900);
});

const cfDet = (id) => `document.getElementById(${JSON.stringify("cf-d-" + id)})`;
const cfReqs = (action) => ev(`Object.entries(window.__fakeDocs()).filter(([k, v]) => k.startsWith("al.req/") && v.data && v.data.action === ${JSON.stringify(action)}).map(([k, v]) => Object.assign({ path: k }, v.data))`);
const cfOpen = async (id) => { await click(`[data-act="cfopen"][data-id="${id}"][aria-expanded="false"]`); await waitFor(cfDet(id), 3000, "자세히 " + id); };
const cfType = (id, v) => ev(`(() => { const e = document.querySelector('textarea[data-cfq="${id}"]'); if (!e) return false; e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const cfSmall = (root) => `[...document.querySelectorAll('${root} .btn, ${root} .cf-head, ${root} a, ${root} .chip, #tab-confirm')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent.slice(0, 20))`;

await test(26, "✅ 확인(오늘 상단 통합) — 옛 주소 → #today/confirm · 실패가 위 · 탭 배지 · 자세히 다섯 줄 · ✓ 확인은 marks/alerts 에 그 실행 시각 · 묶음 모두 확인 · 오늘 탭 한 줄 · 폰 44px", async () => {
  await size(1280, 900); await home("#today/alerts");
  await waitFor(`location.hash === "#today/confirm" && document.querySelector('#cf-sched .cf-row')`, 6000, "옛 주소 → 오늘 확인 탭");
  ok(await ev(`document.getElementById('tab-confirm').getAttribute('aria-selected') === 'true' && document.getElementById('tab-run').getAttribute('aria-selected') === 'true'`), "프로젝트·제안 · 확인 칸 켜짐");
  const rows = await ev(`[...document.querySelectorAll('#cf-sched .cf-row .cf-tt b')].map(b => b.textContent)`);
  ok(/다 정산/.test(rows[0]) && /나 아침/.test(rows[1]) && /가 백업/.test(rows[2]) && rows.length === 3, "순서: " + rows);
  ok(await ev(`!!(document.getElementById('cf-settle') && document.getElementById('cf-sched') && document.getElementById('cf-hook'))`), "세 묶음");
  ok((await text("#tab-confirm-n")) === "2" && (await text("#tab-run-n")) === "2", "탭 배지 2 아님: " + await text("#tab-confirm-n"));
  ok(await ev(`!document.querySelector('.cf-detail')`), "처음엔 자세히 닫힘");
  await click('[data-act="cfopen"][data-id="launchd:c"]');
  await waitFor(`${cfDet("launchd:c")} && location.hash === "#today/confirm/launchd%3Ac"`, 3000, "자세히 · 주소");
  const dts = await ev(`[...${cfDet("launchd:c")}.querySelectorAll('dt')].map(d => d.textContent)`);
  ok(JSON.stringify(dts) === JSON.stringify(["무엇을 하나", "언제 도나", "최근 결과", "근거", "오류가 나면"]), "자세히 줄: " + dts);
  ok(await ev(`!!${cfDet("launchd:c")}.querySelector('.cf-now') && !!${cfDet("launchd:c")}.querySelector('.cf-draft')`), "바로 하기 · 초안 칸 나눔");
  await waitFor(`!document.querySelector('[data-act="alsee"][disabled]')`, 4000, "서버 읽은 뒤 단추 켜짐");
  await click('[data-act="alsee"][data-id="launchd:c"]');
  await waitFor(`(((window.__fakeDocs()["marks/alerts"] || {}).data || {}).seen || {})["launchd:c"] === "${TODAY}T17:41:00+09:00"`, 4000, "확인 저장");
  await waitFor(`document.getElementById('tab-confirm-n').textContent === "1"`, 3000, "배지 1");
  await click('[data-act="alall"][data-g="sched"]');
  await waitFor(`Object.keys(((window.__fakeDocs()["marks/alerts"] || {}).data || {}).seen || {}).length === 2`, 4000, "모두 확인 저장");
  await waitFor(`document.getElementById('tab-confirm-n').hidden && (document.getElementById('tab-run-n').hidden || document.getElementById('tab-run-n').classList.contains('soft')) && !document.querySelector('[data-act="alall"]')`, 3000, "모두 확인 뒤 배지 없음");
  await home("#confirm", false); await waitFor(`location.hash === "#today/confirm"`, 4000, "옛 주소 #confirm → #today/confirm");
  await home("#today/run", false);
  ok(await ev(`!document.querySelector('#app a.cf-line[href="#today/confirm"]')`), "확인할 것 0인데 오늘 탭 줄");
  await size(390, 844, true); await home("#confirm/claude%3Ab", false);
  await waitFor(`${cfDet("claude:b")} && location.hash === "#today/confirm/claude%3Ab"`, 6000, "옛 주소 하위 → 바로 그 줄 자세히");
  const m = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: ${cfSmall("#app")} })`);
  ok(m.over <= 0 && !m.small.length, "폰 넘침 · 작은 단추: " + JSON.stringify(m));
  await shot("26-confirm-phone");
  await size(1280, 900);
});

await test(27, "✅ 확인 탭 — 결산 · 예약 · 후크 · 한눈에 · 자세히 글(sync/alerts-info) · 결산 → #notes/led(뒤로 → #confirm) · 줄 T3 칸(「✓ 확인」 뒤에만 t3code://, 웹 글엔 이름 없음) · 나쁜 go · 오래됨 · 0개 · 320/390", async () => {
  const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
  const AL = { updatedAt: ago(1), items: [
    { id: "launchd:c", kind: "launchd", title: "다 정산 되살리기", when: "매일 05:40", last: `${TODAY}T05:41:00+09:00`, ok: "실패", note: "종료 코드 1", run: true, go: { name: "Brainy 홈 결산", url: "#notes/led" } },
    { id: "claude:b", kind: "claude", title: "나 아침 제안", when: "매일 06:18", last: `${TODAY}T06:30:00+09:00`, ok: "기다림", note: "답 기다림", go: { name: "Brainy 홈 점검", url: "#notes/sug" } },
    { id: "claude:e", kind: "claude", title: "라 조사 시트", when: "매주 월·수·금 07:00", last: `${TODAY}T07:09:00+09:00`, ok: "성공", note: "가".repeat(220), go: { name: "콘텐츠 기획", url: "/content-plan/?b=xx#kw" } },
    { id: "t3:f", kind: "t3", title: "마 대화창 정리 아주아주아주아주아주아주아주아주아주아주긴이름", when: "매일 23:20", last: `${TODAY}T00:20:00+09:00`, ok: "성공", note: "", go: { name: "나쁜", url: "javascript:alert(1)" } },
    { id: "hook:edit", kind: "hook", title: "바 고친 파일 검사", when: "파일을 고칠 때마다", last: `${TODAY}T12:00:00+09:00`, ok: "실패", note: "오류 한 줄", go: { name: "다른 곳", url: "https://evil.example/" } },
    { id: "hook:cost", kind: "hook", title: "사 토큰 세기", when: "답을 끝낼 때마다", last: "", ok: "성공", note: "기록된 오류 없음" }
  ] };
  const INFO = { items: { "launchd:c": { what: "가상 설명 — 결산이 빠졌으면 다시 돌려요", reason: "가상 이유 — 빠진 날 기록이 비지 않게 해요", fix: "가상 대처 — 로그를 봐요", src: "가상 근거.log", does: "가상 하는 일" }, "claude:b": { what: "가상 아침 설명", reason: "가상 아침 이유 — 하루 시작을 돕기 위해", why: "가상 이유 — AI 를 불러 돈이 들어요" } }, settle: { what: "가상 결산 설명", reason: "가상 결산 이유 — 하루를 놓치지 않기 위해", when: "매일 밤 가상 시각", src: "가상 결산 원장", fix: "가상 결산 대처" } };
  const LG = { updatedAt: ago(40 * 60), items: [{ n: 1, text: "가상 결산 항목 하나" }, { n: 2, text: "가상 결산 항목 둘" }], sent: {} };
  const REP = { kind: "daily", title: "가상 하루 결산 점검", date: TODAY, status: "새로", createdAt: ago(30) };
  await size(1280, 900); await home("#confirm");
  await ev(`window.__fakeRemoteSet("sync/alerts", ${JSON.stringify(AL)}), window.__fakeRemoteSet("sync/alerts-info", ${JSON.stringify(INFO)}), window.__fakeRemoteSet("ledger/main", ${JSON.stringify(LG)}), window.__fakeRemoteSet("reports/r27", ${JSON.stringify(REP)}), true`);
  await waitFor(`document.querySelector('#cf-hook .cf-row') && /결산 대기 2 · 새 점검 1/.test(document.querySelector('.cf-top .al-glance').textContent)`, 6000, "세 묶음 · 한눈에");
  ok(/예약 확인할 것 2 · 후크 오류 1/.test(await text(".cf-top .al-glance")), "한눈에 수: " + await text(".cf-top .al-glance"));
  ok((await text("#tab-confirm-n")) === "5" && /확인할 것 5개/.test(await ev(`document.getElementById('tab-confirm').getAttribute('aria-label')`)), "배지 = 실패 · 기다림 3 + 결산 2");
  ok(/예약 4개 · 후크 2개/.test(await text(".cf-top")), "수");
  ok(await ev(`[...document.querySelectorAll('#cf-hook .cf-row b')].map(b => b.textContent).join("|").includes("바 고친 파일") && !document.querySelector('#cf-sched [data-id="hook:edit"]')`), "후크는 후크 묶음에");
  ok(/결산이 안 돌았을 수 있어요/.test(await text("#cf-settle")), "원장 30시간 경고");
  /* 오늘 탭 한 줄 → 오늘 확인 탭 */
  await home("#today/run", false);
  await waitFor(`document.querySelector('#app a.cf-line[href="#today/confirm"]')`, 4000, "오늘 탭 한 줄");
  ok(/결산 대기 2 · 새 점검 1 · 예약 2 · 후크 오류 1/.test(await text('#app a.cf-line')), "오늘 탭 줄 글: " + await text('#app a.cf-line'));
  await click('#app a.cf-line'); await waitFor(`location.hash === "#today/confirm" && document.getElementById('cf-sched')`, 3000, "줄 → 확인 탭");
  /* 자세히 글 — 맥이 올린 설명 · 근거 · 대처 */
  for (const id of ["launchd:c", "claude:b", "hook:edit", "t3:f", "claude:e"]) await cfOpen(id);
  ok(await ev(`!!${cfDet("claude:e")} && !${cfDet("launchd:c")}`), "한 번에 한 줄만 열림");
  await cfOpen("launchd:c");
  const dt = await ev(`${cfDet("launchd:c")}.textContent`);
  ok(dt.includes("가상 설명 — 결산이 빠졌으면") && dt.includes("왜 하나") && dt.includes("가상 이유 — 빠진 날 기록이 비지 않게 해요") && dt.includes("가상 근거.log") && dt.includes("가상 대처 — 로그를 봐요") && dt.includes("맥 예약 · 매일 05:40") && dt.includes("실패 — 종료 코드 1"), "자세히 글");
  /* 바로가기 — 좋은 것만 링크 */
  const goes = [];
  for (const id of ["launchd:c", "claude:b", "claude:e", "t3:f", "hook:edit"]) {
    await cfOpen(id);
    goes.push(...await ev(`[...${cfDet(id)}.querySelectorAll('a.cf-btn')].map(a => a.getAttribute('href'))`));
    ok(await ev(`!document.querySelector('#app a[href^="javascript"], #app a[href*="evil"]')`), "나쁜 go 가 링크로: " + id);
  }
  ok(JSON.stringify(goes) === JSON.stringify(["#notes/led", "#notes/sug", "https://duchoi1011-wq.github.io/content-plan/?b=xx#kw"]), "go 링크: " + JSON.stringify(goes));
  ok(await ev(`!document.querySelector('#app a[href^="t3code://"]')`), "T3 칸 열기 전 링크가 있음");
  /* 결산 → #notes/led → 뒤로 → #today/confirm */
  await click('#cf-settle a[href="#notes/led"]');
  /* 2026-12-27 — 결산 원장은 「프로젝트·제안」 탭 윗줄 ✅ 확인 칸에 묶임(옛 기록 탭 보기 칩 없음) */
  await waitFor(`location.hash === "#notes/led" && document.querySelector('#tab-confirm[aria-current="page"]') && /결산 답하기/.test(document.getElementById('app').textContent)`, 4000, "결산 보기");
  await ev(`history.back(), true`);
  await waitFor(`location.hash.indexOf("#today/confirm") === 0 && document.getElementById('cf-settle')`, 3000, "뒤로 → 확인 탭");
  /* 결산 자세히 — 맥 설명 · 묻기 칸 */
  await cfOpen("settle");
  const sd = await ev(`${cfDet("settle")}.textContent`);
  ok(sd.includes("가상 결산 설명") && sd.includes("왜 하나") && sd.includes("가상 결산 이유 — 하루를 놓치지 않기 위해") && sd.includes("매일 밤 가상 시각") && sd.includes("가상 결산 대처") && !!(await ev(`!!${cfDet("settle")}.querySelector('textarea[data-cfq="settle"]')`)), "결산 자세히 글");
  /* 결산 T3 — 웹 글엔 결산 글 없음 */
  await click('[data-act="t3open"][data-k="st:ledger"]');
  await waitFor(`document.querySelector('#cf-settle .al-t3 a[href^="https://app.t3.codes/"]')`, 4000, "결산 T3 칸");
  const sApp = await ev(`new URL(document.querySelector('#cf-settle .al-t3 a[href^="t3code://"]').href.replace("t3code://", "https://x/")).searchParams.get("prompt")`);
  const sWeb = await ev(`new URL(document.querySelector('#cf-settle .al-t3 a[href^="https://app.t3.codes/"]').href).searchParams.get("prompt")`);
  ok(sApp.includes("1번 가상 결산 항목 하나") && sApp.includes("가상 하루 결산 점검"), "결산 앱 글");
  ok(!/가상 결산|가상 하루/.test(sWeb), "결산 웹 글에 내용이 실림");
  /* 줄 T3 고치기 칸 — 열면 「✓ 확인 — 열기」 링크(앱 글엔 이름), 웹 글엔 이름 · id 없이 SHA-1 앞 10자 */
  await cfOpen("hook:edit");
  ok(await ev(`!document.querySelector('#app a[href^="t3code://"]')`), "줄 바꾸면 T3 칸이 닫혀야 함");
  await click('[data-act="t3open"][data-k="al:hook:edit"]');
  await waitFor(`document.querySelector('#cf-hook .al-t3 .t3conf a[href^="t3code://"]') && document.querySelector('#cf-hook .al-t3 a[href^="https://app.t3.codes/"]')`, 4000, "T3 칸 · 링크");
  ok(/✓ 확인/.test(await text('#cf-hook .al-t3 a[href^="t3code://"]')), "앱 링크 이름");
  const appP = await ev(`new URL(document.querySelector('#cf-hook .al-t3 a[href^="t3code://"]').href.replace("t3code://", "https://x/")).searchParams.get("prompt")`);
  const webP = await ev(`new URL(document.querySelector('#cf-hook .al-t3 a[href^="https://app.t3.codes/"]').href).searchParams.get("prompt")`);
  const key = createHash("sha1").update("hook:edit").digest("hex").slice(0, 10);
  ok(appP.includes("바 고친 파일 검사") && appP.includes("hook-errors.log"), "앱 글");
  ok(webP.includes(key) && !webP.includes("바 고친 파일") && !webP.includes("hook:edit") && !webP.includes("오류 한 줄"), "웹 글에 이름이 실림");
  await click('[data-act="t3open"][data-k="al:hook:edit"]');
  await waitFor(`!document.querySelector('#cf-hook .t3conf')`, 3000, "T3 칸 닫힘");
  /* 맥이 본 시각이 오래됨 */
  await ev(`window.__fakeRemoteSet("sync/alerts", ${JSON.stringify(Object.assign({}, AL, { updatedAt: ago(120) }))}), true`);
  await waitFor(`/맥에서 최신이 안 올라오고 있어요/.test(document.querySelector('.cf-top').textContent)`, 4000, "맥 오래됨 경고");
  /* 폰 320 · 390 — 넘침 없음 · 누를 곳 44px (긴 이름 · 긴 메모 · 자세히 · T3 칸 연 채로) */
  for (const w of [320, 390]) {
    await size(w, 800, true); await home("#confirm/claude%3Ae", false);
    await waitFor(cfDet("claude:e"), 6000, "폰 자세히");
    await click('[data-act="t3open"][data-k="al:claude:e"][aria-expanded="false"]');
    await waitFor(`document.querySelector('#cf-sched .al-t3 .t3conf')`, 3000, "폰 T3 칸");
    const m = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('#app *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className + ":" + e.textContent.slice(0, 15)).slice(0, 5), small: ${cfSmall("#app")} })`);
    ok(m.over <= 0 && !m.wide.length && !m.small.length, w + "px 넘침 · 작은 단추: " + JSON.stringify(m));
    if (w === 390) await shot("27-confirm-phone");
  }
  /* 다 확인 · 결산 0 · 새 점검 0 → 「지금 확인할 것이 없어요」 · 결산 단추 대신 「정할 것 없음」 · 오늘 탭 줄 없음 */
  await size(1280, 900); await home("#confirm", false);
  await ev(`window.__fakeRemoteSet("sync/alerts", ${JSON.stringify(AL)}), window.__fakeRemoteSet("ledger/main", ${JSON.stringify({ updatedAt: ago(10), items: [] })}), window.__fakeRemoteSet("reports/r27", ${JSON.stringify(Object.assign({}, REP, { status: "답함" }))}), true`);
  await waitFor(`!document.querySelector('[data-act="alall"][disabled]') && document.querySelector('[data-act="alall"]')`, 4000, "모두 확인 켜짐");
  for (let i = 0; i < 3 && await ev(`!!document.querySelector('[data-act="alall"]')`); i++) { await click('[data-act="alall"]'); await sleep(600); }
  await waitFor(`/지금 확인할 것이 없어요/.test(document.querySelector('.cf-top .al-glance').textContent)`, 4000, "0개 안내");
  ok(await ev(`!document.querySelector('#cf-settle a[href="#notes/led"], #cf-settle a[href="#notes/sug"]') && /정할 것 없음/.test(document.getElementById('cf-settle').textContent) && document.getElementById('tab-confirm-n').hidden`), "0개인데 단추 · 배지");
  await shot("27-confirm-pc");
});

await test(30, "✅ 확인 탭 단추 — 🔄 상태 다시 받기는 al.req 새 문서 · 맥 결과 그대로 · ▶ 돌리기는 run 줄만 한 번 더 묻고 · 대기 중 다시 못 누름 · 못 돌리는 줄은 이유 · 💬 묻기는 빈 칸이면 안 열리고 「✓ 확인」 뒤에만 앱 링크(질문은 앱 글에만) · #confirm/all", async () => {
  const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
  const AL = { updatedAt: ago(1), items: [
    { id: "launchd:c", kind: "launchd", title: "다 정산 되살리기", when: "매일 05:40", last: `${TODAY}T05:41:00+09:00`, ok: "실패", note: "종료 코드 1", run: true },
    { id: "claude:b", kind: "claude", title: "나 아침 제안", when: "매일 06:18", last: `${TODAY}T06:30:00+09:00`, ok: "기다림", note: "답 기다림" },
    { id: "hook:edit", kind: "hook", title: "바 고친 파일 검사", when: "파일을 고칠 때마다", last: `${TODAY}T12:00:00+09:00`, ok: "실패", note: "오류 한 줄" }
  ] };
  const INFO = { items: { "launchd:c": { what: "가상 설명", does: "가상 하는 일 한 줄" }, "claude:b": { what: "가상 아침", why: "가상 이유 — AI 를 불러요" } } };
  await size(1280, 900); await home("#confirm");
  await ev(`window.__fakeRemoteSet("sync/alerts", ${JSON.stringify(AL)}), window.__fakeRemoteSet("sync/alerts-info", ${JSON.stringify(INFO)}), true`);
  await waitFor(`document.querySelector('#cf-hook .cf-row') && !document.querySelector('[data-act="cfrefresh"][data-w="top"][disabled]')`, 6000, "확인 탭 · 새로 받기 단추 켜짐");
  ok((await cfReqs("refresh")).length === 0 && (await cfReqs("run")).length === 0, "처음부터 요청이 있음");
  /* 🔄 상태 다시 받기 */
  await click('[data-act="cfrefresh"][data-w="top"]');
  await waitFor(`Object.keys(window.__fakeDocs()).some(k => k.startsWith("al.req/"))`, 4000, "요청 문서");
  const r1 = (await cfReqs("refresh"))[0];
  ok(r1 && r1.item === "" && r1.status === "대기" && r1.from === "home" && /^al\.req\/r[0-9a-z]+$/.test(r1.path), "refresh 문서 모양: " + JSON.stringify(r1));
  await waitFor(`/맥에 보냈어요/.test(document.querySelector('.cf-top').textContent) && document.querySelector('[data-act="cfrefresh"][data-w="top"][disabled]')`, 3000, "보냄 · 1분 안 다시 못 누름");
  await ev(`window.__fakeRemoteSet(${JSON.stringify(r1.path)}, ${JSON.stringify(Object.assign({}, r1, { path: undefined, status: "끝", result: "가상 — 새로 받았어요 (예약 3 · 후크 1)", doneAt: ago(0), by: "mac" }))}), true`);
  await waitFor(`/가상 — 새로 받았어요/.test(document.querySelector('.cf-top').textContent)`, 4000, "맥 결과 보임");
  ok(await ev(`!!document.querySelector('[data-act="cfrefresh"][data-w="top"][disabled]') && /1분에 한 번/.test(document.querySelector('.cf-top').textContent)`), "맥이 끝낸 뒤에도 1분 안엔 다시 못 누름(연타 막기)");
  /* ▶ 돌리기 — 허락 안 된 줄은 단추 없이 이유 */
  await cfOpen("claude:b");
  ok(await ev(`!${cfDet("claude:b")}.querySelector('[data-act="cfrunask"]') && /바로 돌리기 없음 — 가상 이유/.test(${cfDet("claude:b")}.textContent)`), "run 아닌 줄");
  await cfOpen("launchd:c");
  ok(await ev(`/로그 바뀐 시각 /.test(document.querySelector('[id="cf-i-launchd:c"] .cf-tt').textContent) && /로그 바뀐 시각 .*실행 시각이 아니에요/.test(${cfDet("launchd:c")}.textContent) && !/마지막 실행 /.test(${cfDet("launchd:c")}.textContent)`), "맥 예약은 목록 · 자세히 모두 「로그 바뀐 시각」");
  ok(/마지막 실행 /.test(await text('[id="cf-i-claude:b"] .cf-tt')), "Claude 예약은 마지막 실행");
  await click('[data-act="cfrunask"][data-id="launchd:c"]');
  await waitFor(`document.querySelector('.cf-runask') && /가상 하는 일 한 줄/.test(document.querySelector('.cf-runask').textContent)`, 3000, "한 번 더 묻기");
  ok((await cfReqs("run")).length === 0, "묻기만 했는데 보냄");
  await click('[data-act="cfrunno"]'); await waitFor(`!document.querySelector('.cf-runask')`, 3000, "취소");
  ok((await cfReqs("run")).length === 0, "취소했는데 보냄");
  await click('[data-act="cfrunask"][data-id="launchd:c"]'); await waitFor(`document.querySelector('[data-act="cfrunyes"]:not([disabled])')`, 3000);
  await click('[data-act="cfrunyes"]');
  await waitFor(`Object.entries(window.__fakeDocs()).some(([k, v]) => k.startsWith("al.req/") && v.data && v.data.action === "run")`, 4000, "run 문서");
  const r2 = (await cfReqs("run"))[0];
  ok(r2.item === "launchd:c" && r2.status === "대기" && (await cfReqs("run")).length === 1, "run 문서 모양: " + JSON.stringify(r2));
  await waitFor(`document.querySelector('[data-act="cfrunask"][data-id="launchd:c"][disabled]') && /처리하는 중/.test(${cfDet("launchd:c")}.textContent)`, 3000, "대기 중 다시 못 누름");
  await ev(`window.__fakeRemoteSet(${JSON.stringify(r2.path)}, ${JSON.stringify(Object.assign({}, r2, { path: undefined, status: "시작함", result: "가상 — 맥에서 시작했어요", doneAt: ago(0), by: "mac" }))}), true`);
  await waitFor(`/시작했어요: 가상 — 맥에서 시작했어요/.test(${cfDet("launchd:c")}.textContent) && /10분 안에 이미 돌렸어요/.test(${cfDet("launchd:c")}.textContent)`, 4000, "맥 결과 · 10분 막음");
  /* 💬 묻기 — 빈 칸이면 못 엶 · 칩 · 앱 글에만 질문 */
  await cfOpen("hook:edit");
  ok(await ev(`!!document.querySelector('[data-cfask="hook:edit"][disabled]')`), "빈 질문인데 초안 단추 켜짐");
  await cfType("hook:edit", "가상 질문 — 왜 실패했는지 알려 줘");
  await waitFor(`document.querySelector('[data-cfask="hook:edit"]:not([disabled])')`, 2000, "쓰면 켜짐");
  ok(await ev(`!document.querySelector('#app a[href^="t3code://"]')`), "열기 전 링크");
  await click('[data-cfask="hook:edit"]');
  await waitFor(`document.querySelector('#cf-hook .cf-askbox .al-t3 a[href^="t3code://"]')`, 4000, "질문 초안 칸");
  const qApp = await ev(`new URL(document.querySelector('#cf-hook .cf-askbox .al-t3 a[href^="t3code://"]').href.replace("t3code://", "https://x/")).searchParams.get("prompt")`);
  const qWeb = await ev(`new URL(document.querySelector('#cf-hook .cf-askbox .al-t3 a[href^="https://app.t3.codes/"]').href).searchParams.get("prompt")`);
  ok(qApp.includes("가상 질문 — 왜 실패했는지") && qApp.includes("바 고친 파일 검사") && /질문에 답만 해요/.test(qApp), "질문 앱 글");
  ok(!qWeb.includes("가상 질문") && !qWeb.includes("바 고친 파일") && /고치기 · 다시 돌리기/.test(qWeb), "질문 웹 글");
  ok(await ev(`document.querySelector('textarea[data-cfq="hook:edit"]').value`) === "가상 질문 — 왜 실패했는지 알려 줘", "칸 글 그대로");
  ok(/마지막 오류/.test(qApp) && !/마지막 실행:/.test(qApp), "후크 질문 글은 「마지막 오류」");
  /* 초안이 열린 채로 질문을 바꾸면(2026-12-20 검수 탈락 후속) — 옛 링크 · 글 복사가 그 자리에서 사라지고 다시 확인 전엔 못 넘김. 쓰는 칸 포커스 · 커서 · 한글 조합은 그대로 */
  const PN = `document.querySelector('#cf-hook [data-cfpanel="aq:hook:edit"]')`;
  const st1 = await ev(`(() => {
    const ta = document.querySelector('textarea[data-cfq="hook:edit"]'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }));
    ta.value += " ㄷ"; ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true, data: "ㄷ", inputType: "insertCompositionText" }));
    const p = ${PN};
    return { same: document.activeElement === ta, caret: ta.selectionStart === ta.value.length, val: ta.value, link: !!p.querySelector('a[href^="t3code://"], a[href^="https://app.t3.codes/"]'), copy: !!p.querySelector('[data-act="t3copyone"]'), warn: /넘길 내용이 바뀌었어요/.test(p.textContent), again: !!p.querySelector('[data-act="t3ok"]') };
  })()`);
  ok(st1.same && st1.caret && st1.val.endsWith(" ㄷ") && !st1.link && !st1.copy && st1.warn && st1.again, "바꾸자마자 옛 링크 무효 · 포커스 그대로: " + JSON.stringify(st1));
  const st2 = await ev(`(() => {
    const ta = document.querySelector('textarea[data-cfq="hook:edit"]');
    ta.value = ta.value.replace(/ ㄷ$/, " 다"); ta.setSelectionRange(ta.value.length, ta.value.length); ta.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true, data: "다", inputType: "insertCompositionText" }));
    ta.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "다" }));
    return { same: document.activeElement === ta, val: ta.value, link: !!${PN}.querySelector('a[href^="t3code://"]') };
  })()`);
  ok(st2.same && st2.val.endsWith(" 다") && !st2.link, "한글 조합 끝까지 글 · 포커스 유지: " + JSON.stringify(st2));
  await cfType("hook:edit", "가상 질문 — 왜 실패했는지 알려 줘");
  ok(await ev(`!${PN}.querySelector('a[href^="t3code://"]') && !!${PN}.querySelector('[data-act="t3ok"]')`), "원래 글로 되돌려도 다시 확인 전엔 링크 없음");
  await cfType("hook:edit", "가상 질문 셋 — 새 글");
  await click('#cf-hook [data-cfpanel="aq:hook:edit"] [data-act="t3ok"]');
  await waitFor(`document.querySelector('#cf-hook [data-cfpanel="aq:hook:edit"] a[href^="t3code://"]')`, 3000, "다시 확인 뒤 링크");
  const q3 = await ev(`new URL(document.querySelector('#cf-hook [data-cfpanel="aq:hook:edit"] a[href^="t3code://"]').href.replace("t3code://", "https://x/")).searchParams.get("prompt")`);
  ok(q3.includes("가상 질문 셋 — 새 글") && !q3.includes("왜 실패했는지"), "새 글로만 링크");
  /* 칩으로 채우기 · 전체 묻기 */
  await click('[data-act="cfqfill"][data-id="hook:edit"]');
  ok(/왜 실패했어\?/.test(await ev(`document.querySelector('textarea[data-cfq="hook:edit"]').value`)), "칩 채움");
  ok(await ev(`!${PN}.querySelector('a[href^="t3code://"]') && !!${PN}.querySelector('[data-act="t3ok"]')`), "열린 초안에서 칩으로 바꿔도 옛 링크 없음");
  await click('.cf-top [data-act="cfopen"][data-id="all"]');
  await waitFor(`location.hash === "#today/confirm/all" && document.querySelector('#cf-d-all textarea[data-cfq="all"]')`, 3000, "전체 묻기");
  await cfType("all", "가상 전체 질문");
  await click('[data-cfask="all"]');
  await waitFor(`document.querySelector('#cf-d-all .al-t3 a[href^="t3code://"]')`, 4000, "전체 질문 초안");
  const aApp = await ev(`new URL(document.querySelector('#cf-d-all .al-t3 a[href^="t3code://"]').href.replace("t3code://", "https://x/")).searchParams.get("prompt")`);
  ok(aApp.includes("가상 전체 질문") && aApp.includes("다 정산 되살리기") && aApp.includes("바 고친 파일 검사"), "전체 질문 맥락");
  /* 누른 만큼만 보냄 — 묻기 · 칩 · 전체 묻기는 요청을 만들지 않음 */
  ok((await cfReqs("refresh")).length === 1 && (await cfReqs("run")).length === 1, "요청 수가 늘어남(자동 전송?)");
  await shot("30-confirm-buttons");
});

await test(28, "루틴 여러 시간대 · 여러 상황(식사 전/후 · 직접) · 정확히 할 일(what) + 슬롯별 체크 + 카운팅 + 운동 앱 링크", async () => {
  await size(1280, 900); await home("#today/routine");
  const setv = (id, v) => ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); if (!e) return false; e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await waitFor(`document.querySelector('#today-checks .rt-due')`, 6000, "오늘 루틴 목록");
  /* 기존 기록 루틴 줄에서 바로 상황 칩 여러 개("식사 전" + "식사 후") + 정확히 할 일 지정 */
  await click('#today-checks .rt-due [data-act="rtedgo"][data-id="rec-worship"]');
  await waitFor(`document.getElementById('rt-ed-what')`, 3000, "할 일 입력 칸");
  await setv("rt-ed-what", "말씀 3장 + 기도 15분");
  await click('#today-checks .rt-due .rt-edit [data-act="rtedwhen"][data-v="식사 전"]');
  await click('#today-checks .rt-due .rt-edit [data-act="rtedwhen"][data-v="취침 전"]');
  await click('#today-checks .rt-due .rt-edit [data-act="rtedsave"]');
  await waitFor(`(() => { const r = ((window.__fakeDocs()["marks/routines"] || {}).data || { list: [] }).list.find(x => x.id === "rec-worship"); return r && r.what === "말씀 3장 + 기도 15분" && JSON.stringify(r.whens) === '["식사 전","취침 전"]'; })()`, 4000, "복수 상황 + 할 일 저장");
  ok(await ev(`/📌 식사 전 · 취침 전/.test(document.querySelector('#today-checks .rt-due .rt-item').textContent) && /말씀 3장/.test(document.querySelector('#today-checks .rt-due .rt-item').textContent)`), "카드에 복수 상황 · 할 일 표시");
  /* 루틴 관리 열기 → 여러 시간대(08:00, 13:00, 21:00) + 할 일("오메가3 1알") 루틴 추가 후 슬롯별 개별 체크 */
  await click('[data-act="fold"][data-k="rtEdit"]');
  await waitFor(`document.getElementById('rt-new-what')`, 3000, "새 루틴 할 일 칸");
  await setv("rt-new", "영양제"); await setv("rt-new-what", "오메가3 1알 + 비타민D 1알");
  await setv("rt-new-time", "08:00"); await click('[data-act="rtnewtimeadd"]');
  await setv("rt-new-time", "13:00"); await click('[data-act="rtnewtimeadd"]');
  await setv("rt-new-time", "21:00");
  await click('[data-act="rtadd"]');
  await waitFor(`(() => { const r = ((window.__fakeDocs()["marks/routines"] || {}).data || { list: [] }).list.find(x => x.title === "영양제"); return r && JSON.stringify(r.times) === '["08:00","13:00","21:00"]' && r.what === "오메가3 1알 + 비타민D 1알"; })()`, 4000, "3개 시간대 + 할 일 루틴 저장");
  const vid = await ev(`((window.__fakeDocs()["marks/routines"] || {}).data || { list: [] }).list.find(x => x.title === "영양제").id`);
  /* 3개 슬롯 개별 체크 → 1/3 → 2/3 → 3/3 자동 완료 */
  await click(`[data-act="rtslot"][data-id="${vid}"][data-slot="t:08:00"]`);
  await waitFor(`(() => { const c = (window.__fakeDocs()["checks/${TODAY}"] || {}).data || {}; return c.routineSlots && c.routineSlots["${vid}"] && !!c.routineSlots["${vid}"]["t:08:00"] && !(c.routine && c.routine["${vid}"]); })()`, 4000, "1/3 슬롯 체크");
  await click(`[data-act="rtslot"][data-id="${vid}"][data-slot="t:13:00"]`);
  await waitFor(`(() => { const c = (window.__fakeDocs()["checks/${TODAY}"] || {}).data || {}; return c.routineSlots && c.routineSlots["${vid}"] && !!c.routineSlots["${vid}"]["t:13:00"]; })()`, 4000, "2/3 슬롯 체크");
  await click(`[data-act="rtslot"][data-id="${vid}"][data-slot="t:21:00"]`);
  await waitFor(`(() => { const c = (window.__fakeDocs()["checks/${TODAY}"] || {}).data || {}; return c.routine && !!c.routine["${vid}"]; })()`, 4000, "3/3 완료 시 자동 체크");
  /* 상황 직접 기록("점심 식사 후") + 목표 30회 + 운동 앱 연결("스쿼트") 새 루틴 */
  await setv("rt-new", "스쿼트 습관"); await setv("rt-new-what", "무릎 90도 천천히 15회씩"); await setv("rt-new-when", "점심 식사 후"); await setv("rt-new-goal", "30"); await setv("rt-new-unit", "회"); await setv("rt-new-pose", "스쿼트");
  await click('[data-act="rtadd"]');
  await waitFor(`(() => { const r = ((window.__fakeDocs()["marks/routines"] || {}).data || { list: [] }).list.find(x => x.title === "스쿼트 습관"); return r && r.when === "점심 식사 후" && r.what === "무릎 90도 천천히 15회씩" && r.goal === 30 && r.unit === "회" && r.poseEx === "스쿼트"; })()`, 4000, "카운팅 루틴 저장");
  const rid = await ev(`((window.__fakeDocs()["marks/routines"] || {}).data || { list: [] }).list.find(x => x.title === "스쿼트 습관").id`);
  ok(await ev(`!!document.querySelector('a[href="../pose/#cam/rt/${rid}"]')`), "운동 앱 카메라 링크");
  /* +5, +10, 직접 +15 → 30/30 자동 완료 체크 */
  await click(`[data-act="rtcnt"][data-id="${rid}"][data-d="5"]`);
  await waitFor(`((window.__fakeDocs()["checks/${TODAY}"] || {}).data || { routineCount: {} }).routineCount["${rid}"] === 5`, 4000, "+5 저장");
  await click(`[data-act="rtcnt"][data-id="${rid}"][data-d="10"]`);
  await waitFor(`((window.__fakeDocs()["checks/${TODAY}"] || {}).data || { routineCount: {} }).routineCount["${rid}"] === 15`, 4000, "+10 저장 (15)");
  await click(`[data-act="rtnum"][data-id="${rid}"]`);
  await waitFor(`document.getElementById('rt-num-val')`, 3000, "직접 숫자 입력 칸");
  await setv("rt-num-val", "15");
  await click(`[data-act="rtnumadd"][data-id="${rid}"]`);
  await waitFor(`(() => { const c = (window.__fakeDocs()["checks/${TODAY}"] || {}).data || {}; return c.routineCount && c.routineCount["${rid}"] === 30 && c.routine && !!c.routine["${rid}"]; })()`, 4000, "30/30 도달 시 자동 완료 체크");
  /* -1 누르면 29/30으로 미완료 전환 */
  await click(`[data-act="rtcnt"][data-id="${rid}"][data-d="-1"]`);
  await waitFor(`(() => { const c = (window.__fakeDocs()["checks/${TODAY}"] || {}).data || {}; return c.routineCount && c.routineCount["${rid}"] === 29 && !(c.routine && c.routine["${rid}"]); })()`, 4000, "-1 → 29/30 미완료");
  /* 폰 390 — 카운팅 · 슬롯 버튼 44px 이상 · 가로 넘침 0 */
  await size(390, 844, true); await home("#today/routine", false);
  await waitFor(`document.querySelector('[data-act="rtcnt"][data-id="${rid}"]') && document.querySelector('[data-act="rtslot"][data-id="${vid}"]')`, 5000, "폰 카운팅 · 슬롯 버튼");
  const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#today-checks .rt-cb, #today-checks .rt-sl')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent) })`);
  ok(pm.over <= 0 && !pm.small.length, "폰 넘침 · 작은 단추: " + JSON.stringify(pm));
  await size(1280, 900);
});

/* 29 L3 태그 · 거르기 · L3별 칸 (2026-12-20 동욱 「L3별 어디 포함되는지 태그처럼 … 프로젝트 칸은 내가 놓은 중요도 별로도 보면서 프로젝트 미션 태스크가 진행되도록」) — 꾸민 L3 이름만 */
await test(29, "L3 태그 · 거르기(차례 그대로 · 전체로 원래대로) · L3별 다음 태스크 · 목록 밖 허브(차례 미정 · 허브 미션) · 보관 허브 빠짐 · 단독 · 미분류는 L3 밖 · 오늘 줄 태그 · 폰 44px", async () => {
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);
  const base = SEED["snapshot/main"], NEW = "마 새 허브", OLD = "바 보관 허브";
  const hub = (l3, more) => ({ l3, st: "진행", arch: "", due: "", goal: "", mis: "", ...(more || {}) });
  const snap = { ...base, generatedAt: TODAY + "T10:00:00+09:00",
    l3: { period: "가상 분기", at: TODAY + "T10:00:00+09:00", list: [{ key: "갑목표", goal: "갑 목표 글", role: "" }, { key: "을목표", goal: "을 목표 글", role: "" }, { key: "병목표", goal: "", role: "" }],
      hubs: { [P_GA]: hub("갑목표"), [P_DA]: hub("을목표"), [NEW]: hub("을목표", { goal: "새 허브 결과", mis: "## 미션\n### 새 미션 하나\n- [[T-새 허브 일]]" }), [OLD]: hub("갑목표", { arch: "2026-01-01" }) } },
    tasks: base.tasks.concat([{ title: "T-새 허브 일", project: NEW, status: "할일", due: "", done: 0, total: 0, next: "" }]) };
  await home("#work/tasks");
  const before = (await grpState()).map(x => x.n);   /* L3 재료 전 — 예전 화면엔 L3 줄이 없다 */
  ok(!(await ev(`!!document.querySelector('.l3bar')`)), "L3 재료 없는데 L3 줄이 보임");
  await putDoc("snapshot/main", snap);
  await waitFor(`document.querySelector('.l3bar')`, 5000, "L3 줄");
  const all = (await grpState()).map(x => x.n);
  ok(all.join("|") === [P_GA, P_NA, P_DA, NEW, "미분류 · 없는프로젝트", "단독 태스크"].join("|"), "새 허브는 정본 차례 뒤 · 미분류 앞: " + all.join("|") + " / 전: " + before.join("|"));
  await home("#work", false);
  await waitFor(`document.querySelectorAll('.ol-l3').length >= 3`, 5000, "L3별 칸");
  const m = await ev(`({ chips: [...document.querySelectorAll('.ol-quick .ol-pc')].map(b => (b.dataset.v || "전체") + " " + b.querySelector(".ol-pcl b").textContent),
    l3s: [...document.querySelectorAll('.ol-l3 > .fhead')].map(b => b.dataset.k.slice(6)), open: [...document.querySelectorAll('.ol-l3')].every(n => n.classList.contains('open')),
    gap: ${olN("ol:l3:갑목표")}.querySelector(':scope > .fhead').textContent, emptyByung: /걸린 열린 일이 없어요/.test(${olN("ol:l3:병목표")}.textContent),
    newHead: ${olN("ol:m:" + NEW + ":새 미션 하나")}.querySelector(':scope > .fhead').textContent, hubLv: document.querySelectorAll('.ol-tree .ol-p').length,
    old: document.getElementById("app").textContent.includes(${JSON.stringify(OLD)}) })`);
  m.inGap = await olHubs(olN("ol:l3:갑목표")); m.inEul = await olHubs(olN("ol:l3:을목표")); m.inOut = await olHubs(olN("ol:l3:__none"));
  ok(m.chips.join("|") === "전체 7|갑목표 3|을목표 2|병목표 0|__none 2", "프로젝트 칸 · 열린 수: " + m.chips.join("|"));
  ok(m.l3s.join("|") === "갑목표|을목표|병목표|__none" && m.open, "L3 칸(Purpose 차례 · 처음 펼침): " + m.l3s.join("|"));
  ok(/▶ 지금/.test(m.gap) && /강의 실습 마치기 Part 3/.test(m.gap) && !/갑 목표 글/.test(m.gap) && /끝 2\/6/.test(m.gap), "갑목표 머리(진행률 · 지금 한 태스크): " + m.gap);
  ok(await ev(`(() => { const d = ${olN("ol:l3:갑목표")}.querySelector('.ol-goal'), p = d.querySelector('p');
    if (d.open || p.checkVisibility()) return false;
    d.querySelector('summary').click();
    const shown = d.open && /갑 목표 글/.test(p.textContent) && p.getBoundingClientRect().height > 0 && p.checkVisibility();
    d.querySelector('summary').click(); return shown && !d.open && !p.checkVisibility();
  })()`), "프로젝트 목표를 눌러서 펼치고 접기");
  ok(m.emptyByung, "빈 L3 칸 안내 없음");
  ok(m.inGap.join("|") === [P_GA, P_NA].join("|") && m.inEul.join("|") === [P_DA, NEW].join("|") && m.inOut.join("|") === ["미분류 · 없는프로젝트", "미소속"].join("|"), "L3 안 허브(미션 꼬리표 · 하위는 위를 따름 · 새 허브는 정본 뒤 · 단독 · 미분류는 L3 밖): " + JSON.stringify(m));
  ok(m.hubLv === 0, "L3 모드에 허브 칸(층)이 남음: " + m.hubLv);
  ok(/차례 미정/.test(m.newHead) && /📁 마 새 허브/.test(m.newHead) && /미션/.test(m.newHead), "새 허브 미션 머리(허브 꼬리표 · 차례 미정): " + m.newHead);
  ok(!m.old, "가리키는 태스크 없는 보관 허브가 보임");
  /* 정본 목록 안 보관 허브(태그 「보관」)는 맨 뒤 보관 칸 · 멈춘 프로젝트에 안 걸림 */
  await putDoc("snapshot/main", { ...snap, l3: { ...snap.l3, hubs: { ...snap.l3.hubs, [P_DA]: hub("을목표", { arch: "2026-01-02" }) } } });
  await waitFor(`${olN("ol:arch")}`, 5000, "보관 칸 자리"); await olOpen("ol:arch");
  await waitFor(`${olN("ol:arch")} && [...${olN("ol:arch")}.querySelectorAll('.ol-m > .fhead')].some(b => b.dataset.k.startsWith("ol:m:" + ${JSON.stringify(P_DA)} + ":")) && !(${olN("ol:l3:을목표")}.textContent.includes(${JSON.stringify(P_DA)}))`, 5000, "보관 칸");
  ok(!(await ev(`[...document.querySelectorAll('#work-stall .stl-a b')].some(b => b.textContent === ${JSON.stringify(P_DA)})`)), "보관 허브가 멈춘 허브에 걸림");
  await putDoc("snapshot/main", snap); await sleep(300);
  /* 을목표만 — 다른 갈래 · 단독 · 미분류는 빠지고 칸 하나 */
  await click('.ol-quick [data-act="l3f"][data-v="을목표"]'); await sleep(250);
  const f = await ev(`({ cards: document.querySelectorAll('.ol-l3').length, pressed: document.querySelector('.ol-quick [data-act="l3f"][data-v="을목표"]').getAttribute('aria-pressed'), fnow: (document.querySelector('.ol-fnow') || {}).textContent || "" })`);
  f.ps = await olHubs(`document.querySelector('.ol-tree')`);
  ok(/거르는 중/.test(f.fnow), "거르는 중 한 줄이 맨 위에 없음: " + f.fnow);
  ok(f.ps.join("|") === [P_DA, NEW].join("|") && f.cards === 1 && f.pressed === "true", "을목표 거르기: " + JSON.stringify(f));
  /* 모든 태스크에도 같은 거르기 — 차례는 전체의 부분 그대로, 다른 거르기 수와 같이 셈 */
  await click('#sec-bar .sb-subs [data-h="#work/tasks"]'); await waitFor(`document.querySelectorAll('.tkgrp').length >= 1 && location.hash === "#work/tasks"`, 4000, "모든 태스크");
  const fg = (await grpState()).map(x => x.n);
  ok(fg.join("|") === all.filter(n => n === P_DA || n === NEW).join("|"), "거른 묶음 차례: " + fg.join("|"));
  ok(await ev(`/L3 「을목표」만/.test(document.getElementById("app").textContent)`), "보임 줄에 L3 거르기 안내 없음");
  await click(`.tk-h[data-k="새 허브 일"]`); await sleep(200);
  await home("#work/p/" + encodeURIComponent(NEW), false);
  ok(await ev(`/🎯 새 미션 하나/.test(document.querySelector('.tksum').textContent) && /🧭 을목표/.test(document.querySelector('.l3line').textContent)`), "새 허브 상세 — 허브 미션 · L3 줄");
  /* L3 밖 — 단독 · 미분류만 */
  await home("#work/tasks", false);
  await click('.l3bar .chip[data-v="__none"]'); await sleep(250);
  const out = (await grpState()).map(x => x.n);
  ok(out.join("|") === ["미분류 · 없는프로젝트", "단독 태스크"].join("|"), "L3 밖: " + out.join("|"));
  /* 전체 — 원래 차례 그대로 */
  await click('.l3bar .chip[data-v=""]'); await sleep(250);
  ok((await grpState()).map(x => x.n).join("|") === all.join("|"), "전체로 돌린 뒤 차례가 다름");
  /* 오늘 탭 줄에도 L3 태그 */
  await home("#today/pick", false);
  ok(await ev(`[...document.querySelectorAll('#today-prio .tk-c')].some(r => /강의 실습 마치기/.test(r.textContent) && /갑목표/.test((r.querySelector('.l3t') || {}).textContent || ""))`), "오늘 줄에 L3 태그 없음");
  /* 폰 390 — 넘침 0 · L3 칩 · 칸 머리 · 오늘에 추가 · 내 앱 44px */
  await size(390, 844, true); await home("#work", false);
  const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('.ol-side .chip, .ol-n > .fhead, .ol-acts .btn')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.className + ":" + Math.round(b.getBoundingClientRect().height)) })`);
  ok(pm.over <= 0 && !pm.small.length, "폰: " + JSON.stringify(pm));
  await shot("29-l3-phone"); await size(1280, 900);
  await putDoc("snapshot/main", base);
});

await test(31, "보관 · 차례 미정 자동 순위(2026-12-20 검수) — 보관 갈래가 상위 두 칸을 차지하지 않음 · 직접 값 보존 · 차례 미정은 상위 승격 없음 · 줄임 이름으로 가리킨 보관 허브 · 같은 문서 수에서 바뀐 프로젝트 문서 · 보관은 맨 뒤 접힘(열린 일 그대로) · 거르기 · 폰", async () => {
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);
  const base = SEED["snapshot/main"], A1 = "보관 갑 사업", A2 = "보관 을 사업", NEWH = "마 진행 허브", AH = "바 보관 허브 이름", LATE = "사 늦은 보관 허브";
  const hub = (more) => ({ l3: "갑목표", st: "진행", arch: "", due: "", goal: "", mis: "", ...(more || {}) });
  const snap = { ...base, generatedAt: TODAY + "T11:00:00+09:00",
    projects: [{ name: A1, short: "보관갑", parent: "", deliverable: "", note: "", metrics: [], milestones: [] }, { name: A2, short: "보관을", parent: "", deliverable: "", note: "", metrics: [], milestones: [] }].concat(base.projects),
    l3: { period: "가상 분기", at: TODAY + "T11:00:00+09:00", list: [{ key: "갑목표", goal: "", role: "" }],
      hubs: { [A1]: hub({ arch: "2026-01-03", st: "보류" }), [A2]: hub({ arch: "보관" }), [P_GA]: hub(), [P_DA]: hub(), [NEWH]: hub(), [AH]: hub({ arch: "2026-01-04" }), [LATE]: hub({ arch: "2026-01-05" }), "아 구상 허브": hub({ st: "구상" }) } },
    tasks: base.tasks.concat([
      { title: "T-보관 갑 남은 일", project: "보관갑", status: "할일", due: "", done: 0, total: 0, next: "" },
      { title: "T-보관 을 진행 일", project: A2, status: "진행", due: "", done: 0, total: 0, next: "" },
      { title: "T-새 허브 진행 일", project: NEWH, status: "할일", due: "", done: 0, total: 0, next: "" },
      { title: "T-줄임 이름 보관 일", project: "바 보관", status: "할일", due: "", done: 0, total: 0, next: "" }]) };
  await home("#work/tasks");
  await putDoc("marks/prio", { p: { "광고 세트 만들기": "C", "보관 을 진행 일": "A" }, app: {}, at: {} });
  await putDoc("proj/p9", { id: "p9", name: LATE, body: "", tasks: [], done: [] });
  await putDoc("snapshot/main", snap);
  await waitFor(`document.querySelector('.l3bar') && /보관 갑 사업/.test(document.getElementById("app").textContent)`, 6000, "보관 자료");
  const why = async (k) => { await ev(`(() => { const h = document.querySelector('.tk-h[data-k=${JSON.stringify(k)}]'); if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); })()`); await sleep(200);
    return ev(`(() => { const b = document.querySelector('.pq-b[data-k=${JSON.stringify(k)}]'); if (!b) return null; const q = b.closest('.pq'); return { why: q.querySelector('.pq-why').textContent, on: [...q.querySelectorAll('.pq-b')].filter(x => x.getAttribute('aria-pressed') === 'true' || /pq-auto/.test(x.className)).map(x => x.getAttribute('data-v')).join("") }; })()`); };
  /* 자동 순위 — 보관 둘은 순위 밖, 정본의 보관 아닌 첫 두 갈래가 1 · 2순위 */
  let w = await why("하위 일 하나"); ok(w && /상위 사업 1순위 「가 프로젝트 큰 방향」/.test(w.why), "가 갈래 하위가 1순위가 아님: " + JSON.stringify(w));
  w = await why("따로 콘텐츠 대본 쓰기"); ok(w && /상위 사업 2순위 「다 프로젝트 따로」/.test(w.why) && w.on === "B", "다 갈래가 2순위 B 가 아님: " + JSON.stringify(w));
  w = await why("보관 갑 남은 일"); ok(w && /보관한 허브/.test(w.why) && w.on === "D" && !/순위/.test(w.why.replace("자동 순위", "")), "보관 할일이 D(보관 근거)가 아님: " + JSON.stringify(w));
  w = await why("보관 을 진행 일"); ok(w && /직접 정함/.test(w.why) && w.on === "A", "보관 프로젝트의 직접 A 가 안 지켜짐: " + JSON.stringify(w));
  w = await why("광고 세트 만들기"); ok(w && /직접 정함/.test(w.why) && w.on === "C", "직접 C 가 안 지켜짐: " + JSON.stringify(w));
  w = await why("새 허브 진행 일"); ok(w && !/상위 사업/.test(w.why) && /차례 미정/.test(w.why), "차례 미정 허브가 상위로 올라감: " + JSON.stringify(w));
  /* 모든 태스크 — 보관은 맨 뒤 · 접힘(진행이 있어도) · 열린 일 빠짐 없음 · 줄임 이름 보관 허브는 미분류가 아님 */
  let gs = await grpState();
  const order = gs.map(x => x.n);
  ok(order.join("|") === [P_GA, P_NA, P_DA, NEWH, "미분류 · 없는프로젝트", "단독 태스크", A1, A2, AH].join("|"), "묶음 차례: " + order.join("|"));
  ok(gs.filter(x => [A1, A2, AH].includes(x.n)).every(x => !x.open), "보관 묶음이 펼쳐짐");
  ok(await ev(`/🗄 보관한 허브 3개 · 열린 일 3/.test(document.querySelector('.tk-arch-h')?.textContent || "")`), "보관 안내 줄");
  ok(await ev(`["보관 갑 남은 일", "보관 을 진행 일", "줄임 이름 보관 일"].every(k => document.querySelector('.tk-h[data-k="' + k + '"]'))`), "보관 열린 일이 빠짐");
  /* 같은 문서 수 — 프로젝트 문서에 태스크가 생기면 보관 허브가 붙음(문서 수만 보던 기억이 놓치던 것) */
  await putDoc("proj/p9", { id: "p9", name: LATE, body: "", tasks: [{ title: "T-늦은 보관 일", status: "할일", due: "", body: "" }], done: [] });
  await waitFor(`[...document.querySelectorAll('.tkgrp .pn')].some(p => p.textContent === ${JSON.stringify(LATE)})`, 5000, "같은 수 문서 갱신");
  ok(!(await ev(`[...document.querySelectorAll('.tkgrp .pn')].some(p => /미분류 · 사 늦은/.test(p.textContent))`)), "늦게 생긴 보관 허브 일이 미분류로 감");
  ok((await grpState()).map(x => x.n).slice(-1)[0] === LATE, "늦은 보관 허브가 맨 뒤가 아님");
  /* 거르기 — 진행만 보면 보관 묶음도 펼쳐 보임, 전체로 돌리면 다시 접힘 */
  await click('[data-act="tkfilter"][data-st="doing"]'); await sleep(250);
  gs = await grpState(); ok(gs.some(x => x.n === A2 && x.open), "진행 거르기에서 보관 진행 일이 안 보임: " + JSON.stringify(gs.map(x => [x.n, x.open])));
  await click('[data-act="tkfilter"][data-st="open"]'); await sleep(250);
  ok((await grpState()).filter(x => [A1, A2].includes(x.n)).every(x => !x.open), "열린 것으로 돌린 뒤 보관이 펼쳐짐");
  await click('.l3bar .chip[data-v="갑목표"]'); await sleep(250);
  ok((await grpState()).map(x => x.n).slice(-4).join("|") === [A1, A2, AH, LATE].join("|"), "L3 거르기에서도 보관이 맨 뒤");
  await click('.l3bar .chip[data-v=""]'); await sleep(200);
  /* 단계별 보기 — L3 안은 보관 아닌 것만(정본 차례 › 진행 허브 › 구상 허브), 보관은 맨 뒤 접힌 칸 · 머리에 열린 수 */
  await home("#work", false);
  const m = await ev(`({ arch: (() => { const f = ${olN("ol:arch")}; return f && { open: f.classList.contains('open'), last: f === [...document.querySelectorAll('.ol-tree > .ol-n')].pop(), head: f.querySelector(':scope > .fhead').textContent }; })() })`);
  const allH = await olHubs(`document.querySelector('.ol-tree')`); if (m.arch) { await olOpen("ol:arch"); m.arch.ps = await olHubs(olN("ol:arch")); await ev(`(${olN("ol:arch")}.querySelector(':scope > .fhead').click(), true)`); await sleep(200); }
  m.ps = allH.filter(n => !(m.arch && m.arch.ps.includes(n)));
  ok(m.ps.join("|") === [P_GA, P_NA, P_DA, NEWH, "아 구상 허브", "미분류 · 없는프로젝트", "미소속"].join("|"), "L3 안 허브: " + m.ps.join("|"));
  ok(m.arch && !m.arch.open && m.arch.last && /보관한 허브\s*4/.test(m.arch.head) && /열린 일 4/.test(m.arch.head) && [A1, A2, AH, LATE].every(n => m.arch.ps.includes(n)), "보관 칸: " + JSON.stringify(m.arch));
  /* 분류 「보관」을 고르면 보관 칸이 펴지고 보관 일만 */
  await click('.ol-side [data-g="kd"][data-v="arch"]'); await sleep(250);
  ok(await ev(`${olN("ol:arch")}.classList.contains('open') && [...document.querySelectorAll('.ol-tree .ol-m > .fhead')].length > 0 && [...document.querySelectorAll('.ol-tree .ol-m > .fhead')].every(b => ${olN("ol:arch")}.contains(b))`), "분류 보관 거르기");
  await click('.ol-fnow [data-act="olfclear"]'); await sleep(200);
  /* 옛 나무 주소도 같은 화면 */
  await home("#work/tree", false);
  ok(await ev(`!!${olN("ol:arch")} && !${olN("ol:arch")}.classList.contains('open')`), "옛 주소에서 보관 칸");
  /* 폰 390 — 넘침 0 · 보관 칸 머리 44px */
  await size(390, 844, true); await home("#work", false);
  const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, h: Math.round(${olN("ol:arch")}.querySelector(':scope > .fhead').getBoundingClientRect().height) })`);
  ok(pm.over <= 0 && pm.h >= 44, "폰: " + JSON.stringify(pm));
  await shot("31-arch-phone"); await size(1280, 900);
  await putDoc("snapshot/main", base); await putDoc("marks/prio", SEED["marks/prio"]);
});

await test(32, "재검수 — 보관 허브 띄어쓰기 · 줄임 이름 · 구체적 진행 허브 · 같은 개수 이름 바꿈 · 연도 없는 exportedAt", async () => {
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);
  const base = SEED["snapshot/main"], A1 = "보관 갑 사업", A2 = "보관 을 사업", LIVE = "보관을 이어 새 판", REN = "다 프로젝트 새 이름";
  const hub = (more) => ({ l3: "갑목표", st: "진행", arch: "", due: "", goal: "", mis: "", ...(more || {}) });
  const pj = (name, short) => ({ name, short, parent: "", deliverable: "", note: "", metrics: [], milestones: [] });
  /* 허브 열쇠가 정본 이름과 다름 — A1 은 띄어쓰기만(「보관갑 사업」), A2 는 줄임 이름(「보관을」) */
  const mk = (daName) => ({ ...base, generatedAt: TODAY + "T11:00:00+09:00",
    projects: [pj(A1, "보관갑"), pj(A2, "보관을")].concat(base.projects.map(p => p.name === P_DA ? { ...p, name: daName } : p)),
    l3: { period: "가상 분기", at: TODAY + "T11:00:00+09:00", list: [{ key: "갑목표", goal: "", role: "" }],
      hubs: { "보관갑 사업": hub({ arch: "2026-01-03" }), "보관을": hub({ arch: "보관" }), [P_GA]: hub(), [daName]: hub(), [LIVE]: hub() } },
    tasks: base.tasks.concat([
      { title: "T-띄어쓰기 보관 일", project: "보관갑", status: "할일", due: "", done: 0, total: 0, next: "" },
      { title: "T-줄임 보관 일", project: "보관을", status: "할일", due: "", done: 0, total: 0, next: "" },
      { title: "T-새 판 준비 일", project: "보관을 이어 새 판 준비", status: "할일", due: "", done: 0, total: 0, next: "" }]) });
  await home("#work/tasks");
  await putDoc("snapshot/main", mk(P_DA));
  await waitFor(`/보관 갑 사업/.test(document.getElementById("app").textContent) && document.querySelector('.tk-h[data-k="새 판 준비 일"]')`, 6000, "재검수 자료");
  const why = async (k) => { await ev(`(() => { const h = document.querySelector('.tk-h[data-k=${JSON.stringify(k)}]'); if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); })()`); await sleep(200);
    return ev(`(() => { const b = document.querySelector('.pq-b[data-k=${JSON.stringify(k)}]'); if (!b) return null; const q = b.closest('.pq'); return { why: q.querySelector('.pq-why').textContent, on: [...q.querySelectorAll('.pq-b')].filter(x => x.getAttribute('aria-pressed') === 'true' || /pq-auto/.test(x.className)).map(x => x.getAttribute('data-v')).join("") }; })()`); };
  const grpOf = (k) => ev(`(() => { const h = document.querySelector('.tk-h[data-k=${JSON.stringify(k)}]'); const g = h && h.closest('.tkgrp'); return g ? g.querySelector('.fhead .pn').textContent : ""; })()`);
  /* 띄어쓰기 · 줄임 이름만 다른 보관 허브 — 순위 밖(D · 보관 근거) · 1순위는 정본의 보관 아닌 첫 갈래 */
  let w = await why("하위 일 하나"); ok(w && /상위 사업 1순위 「가 프로젝트 큰 방향」/.test(w.why), "보관(띄어쓰기) 갈래가 1순위를 차지: " + JSON.stringify(w));
  w = await why("띄어쓰기 보관 일"); ok(w && /보관한 허브/.test(w.why) && w.on === "D", "띄어쓰기만 다른 보관 허브가 보관으로 안 보임: " + JSON.stringify(w));
  w = await why("줄임 보관 일"); ok(w && /보관한 허브/.test(w.why) && w.on === "D", "줄임 이름 보관 허브가 보관으로 안 보임: " + JSON.stringify(w));
  /* 구체적으로 맞은 진행 허브 — 앞의 보관 프로젝트 줄임 이름(보관을)보다 「보관을 이어 새 판」 */
  ok(await grpOf("새 판 준비 일") === LIVE, "구체적 진행 허브가 보관 줄임 이름에 밀림: " + await grpOf("새 판 준비 일"));
  let gs = await grpState();
  ok(gs.map(x => x.n).join("|") === [P_GA, P_NA, P_DA, LIVE, "미분류 · 없는프로젝트", "단독 태스크", A1, A2].join("|"), "묶음 차례: " + gs.map(x => x.n).join("|"));
  ok(gs.filter(x => [A1, A2].includes(x.n)).every(x => !x.open), "보관 묶음이 펼쳐짐");
  /* 같은 개수 · 같은 시각에서 프로젝트 이름만 바뀜 — 태스크 묶음도 새 이름으로 */
  await putDoc("snapshot/main", mk(REN));
  await waitFor(`[...document.querySelectorAll('.tkgrp .pn')].some(p => p.textContent === ${JSON.stringify(REN)})`, 5000, "이름 바꿈");
  await sleep(200);
  ok(await grpOf("따로 콘텐츠 대본 쓰기") === REN, "같은 개수 이름 바꿈이 태스크에 안 따라감: " + await grpOf("따로 콘텐츠 대본 쓰기"));
  ok(!(await grpState()).some(x => x.n === P_DA), "옛 이름 묶음이 남음");
  /* 연도 없는 exportedAt(맥 dash_sync 꼴 「12/20 23:59」) — 아침 목록(할일)보다 새 프로젝트 문서의 보류가 이김 */
  const p1 = SEED["proj/p1"], [, mo, da] = TODAY.split("-").map(Number);
  await click('[data-act="tkfilter"][data-st="hold"]'); await sleep(250);
  ok(!(await ev(`!!document.querySelector('.tk-h[data-k="광고 세트 만들기"]')`)), "바꾸기 전부터 보류로 보임");
  await putDoc("proj/p1", { ...p1, exportedAt: mo + "/" + da + " 23:59", tasks: p1.tasks.map(t => t.title === "T-광고 세트 만들기" ? { ...t, status: "보류" } : t) });
  await waitFor(`!!document.querySelector('.tk-h[data-k="광고 세트 만들기"]')`, 5000, "「월/일 시:분」 문서의 새 보류 상태 반영");
  await click('[data-act="tkfilter"][data-st="open"]'); await sleep(200);
  await putDoc("proj/p1", p1); await putDoc("snapshot/main", base);
});

await test(33, "오늘 상단 목적별 탭(오늘 실행 · 업무 · 브리핑·결산 · 확인) — 오늘 실행 안쪽 탭(진행 기본 · 루틴 · 기록 · 추천 제자리 교체 · 스크롤 없음 · 뒤로 · 쓰던 글 · 말하기) · 아침 제안 담기 · 브리핑·결산 안 아침 · 하루 · 주간 · 월간 · 뒤로 · 12건 초과 리포트 · 390/320 폰 44px · 320×640 첫 화면 시작·완료 · 첫 루틴 체크", async () => {
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);
  const shift = (n) => { const d = new Date(Date.now() - n * 86400000); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  await home("#today/run");
  /* 아침 제안 + 16일치 일간/아침(30건 넘음) + 주간 + 마찰 + 월간 리포트 투입 — 예전 limit(12) 면 주간·월간이 잘렸음 */
  await putDoc("morning/main", { date: TODAY, status: "대기", coach: "가상 오늘 아침 코치 한 줄이에요.", rows: [{ time: "", what: "가상 아침 할 일 1", task: "" }, { what: "끝난 제안 설명과 시간", task: "T-이미 마친 작업" }], live: { date: TODAY, tasks: { "이미 마친 작업": { status: "완료" } }, plan: [] }, skipped: [{ what: "가상 미룬 일", why: "내일" }], calN: 0, updatedAt: TODAY + "T06:30:00+09:00" });
  for (let i = 1; i <= 15; i++) {
    const ds = shift(i);
    await putDoc("reports/" + ds + "-daily", { kind: "daily", date: ds, createdAt: ds + "T22:00:00Z", title: i === 1 ? "가상 최신 하루 결산" : "가상 지난 하루 결산 " + i, status: i === 1 ? "새로" : "답함", lines: ["하루 결산 요약 " + i], items: [] });
    await putDoc("reports/" + ds + "-morning", { kind: "morning", date: ds, createdAt: ds + "T06:30:00Z", title: "가상 지난 아침 제안 " + i, status: "답함", lines: ["아침 요약 " + i], items: [] });
  }
  await putDoc("reports/" + shift(7) + "-weekly", { kind: "weekly", date: shift(7), createdAt: shift(7) + "T11:00:00Z", title: "가상 주간 점검", status: "새로", lines: ["주간 핵심 요약입니다"], items: [] });
  await putDoc("reports/" + shift(6) + "-friction", { kind: "friction", date: shift(6), createdAt: shift(6) + "T17:00:00Z", title: "가상 주간 마찰 점검", status: "새로", lines: ["마찰 요약"], items: [] });
  await putDoc("reports/" + shift(20) + "-monthly", { kind: "monthly", date: shift(20), createdAt: shift(20) + "T01:00:00Z", title: "가상 월간 점검", status: "새로", lines: ["월간 핵심 요약입니다"], items: [] });

  /* 위 줄은 목적 4개(오늘 실행 · 업무 · 브리핑·결산 · 확인) — 아침 · 하루 · 주간 · 월간은 「브리핑·결산」 안 두 번째 줄 (2026-12-20 재정리 · 12-25 업무 더함) */
  await waitFor(`document.querySelectorAll('.tabs .tab').length === 4 && !document.querySelector('#tab-talk') && !!document.querySelector('#sb-ops') && !!document.querySelector('#sb-talk') && !document.getElementById('today-tabs')`, 5000, "아래 탭 넷(2026-12-29 업무 대화 + 업무진행 = 「업무」) · 업무 칸 줄(2026-12-27 개편 — 위 2단 탭 없음)");
  ok(await ev(`document.querySelectorAll('.tabs .tab').length === 4 && !document.getElementById('today-sub') && document.querySelector('#tab-run').getAttribute('aria-selected') === "true"`), "하단 탭 4개(업무 대화 + 업무진행 합침) · 오늘 실행에선 두 번째 줄 없음");
  /* 오늘 실행 = 안쪽 탭 넷(2026-12-23 동욱 「탭을 누르면 바로 전환 · 스크롤해서 확인하는 UX/UI 지양」) — ▶ 진행(기본 #today) · 🔁 루틴 · ✍ 기록 · ☀️ 추천.
     고른 칸 하나만 그린다(고르지 않은 긴 목록은 화면에 없음) · 누르면 주소 한 칸 · 스크롤 그대로 · 뒤로로 이전 칸 */
  const pane = () => ev(`document.getElementById('today-pane')?.getAttribute('data-pane') || ""`);
  const only = (id) => ev(`["today-run", "today-checks", "today-write", "today-pick"].filter(x => document.getElementById(x)).join() === ${JSON.stringify(id)}`);
  ok(await ev(`[...document.querySelectorAll('#sec-bar a.tj')].map(a=>a.id).join() === "sv-sug,sv-go,sv-proj"`),"업무의 세 보기(제안 | 업무진행 | 업무파악)");
  ok(await pane() === "run" && await only("today-run") && await ev(`document.querySelector('#sb-run').getAttribute('aria-selected') === "true" && document.querySelector('#sec-bar').getAttribute('role') === "tablist" && document.getElementById('today-pane').getAttribute('role') === "tabpanel"`), "#today 기본 = ▶ 진행 칸 하나만(루틴 · 기록 · 추천 목록 없음)");
  ok(await ev(`!document.querySelector('#today-run .stepnow, #today-run .dq-now') && !/가상 아침 할 일 1|가상 오늘 아침 코치/.test(document.querySelector('#today-run').textContent) && !!document.querySelector('#today-run .dz-empty a[data-p="pick"]')`), "빈 진행 칸 — 추천은 안 섞고 ☀️ 추천 탭 링크");
  const y0 = await ev(`Math.round(scrollY)`);
  await ev(`location.hash = "#today/pick", true`); await waitFor(`!!document.querySelector("#sb-pick")`, 3000, "세부 · 제안 담기");
  await waitFor(`location.hash === "#today/pick" && document.getElementById('today-pane')?.getAttribute('data-pane') === "pick"`, 3000, "추천 탭 → 제자리 교체");
  ok(await only("today-pick") && await ev(`document.querySelector('#sb-pick').getAttribute('aria-selected') === "true" && document.querySelector('#sv-go').getAttribute('aria-selected') === "false"`), "추천 탭에서 추천 칸 하나만");
  ok(Math.abs(await ev(`Math.round(scrollY)`) - y0) < 4 && await ev(`document.getElementById('today-pick').getBoundingClientRect().top < innerHeight - 100`), "탭을 눌렀는데 스크롤로 내려감 · 칸이 첫 화면 밖");
  await waitFor(`/가상 아침 할 일 1/.test((document.querySelector('#today-pick ol.dq-recs > li') || {}).textContent || "") && /아침 추천 1순위/.test(document.querySelector('#today-pick ol.dq-recs > li').textContent)`, 4000, "아침 제안 줄이 추천 맨 위 · 이유");
  ok(/가상 오늘 아침 코치 한 줄/.test(await text('#today-pick')) && /내 답 기다림/.test(await text('#today-pick .dz-src')), "추천 칸 아침 제안 상태 · 코치 한 줄");
  ok(await ev(`!document.querySelector("#today-pick").textContent.includes("끝난 제안 설명과 시간")`), "완료한 제안이 연결 없는 새 일로 다시 추천됨");
  await click('#today-pick ol.dq-recs > li.dq-mo [data-act="dayadd"].btn');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"]?.data?.items || []).some(x => /가상 아침 할 일 1/.test(x.text)) && !/가상 아침 할 일 1/.test(document.querySelector('#today-pick ol.dq-recs')?.textContent || "")`, 4000, "아침 추천 → 오늘에 담기");
  ok(await ev(`/넣음: 가상 아침 할 일 1/.test(document.querySelector('#today-pick .dq-msg').textContent) && !!document.querySelector('#today-pick .dq-msg [data-act="dayundo"]') && !!document.querySelector('#today-pick .dq-msg a[data-p="run"]')`), "담은 뒤 추천 칸에 알림 · 되돌리기 · 진행 보기");
  await click('#today-pick .dq-msg a[data-p="run"]');
  await waitFor(`location.hash === "#today/run" && /가상 아침 할 일 1/.test((document.querySelector('#today-run ol.dq-list') || {}).textContent || "")`, 3000, "진행 보기 → ▶ 진행 칸에 담은 줄");
  ok(await ev(`document.querySelectorAll('#today-run .dq-list .dq-now').length === 1 && document.querySelectorAll('#today-run .dq-tx').length === 1 && document.querySelector('#sb-run .sb-n').textContent.includes("0/1")`), "담은 일 한 건 · 탭 수 0/1");
  /* 뒤로 → 추천 칸, 앞으로 → 진행 */
  await ev(`history.back(), true`);
  await waitFor(`location.hash === "#today/pick" && document.getElementById('today-pane')?.getAttribute('data-pane') === "pick"`, 3000, "뒤로 → 추천 칸");
  await ev(`history.forward(), true`);
  await waitFor(`location.hash === "#today/run" && document.getElementById('today-pane')?.getAttribute('data-pane') === "run"`, 3000, "앞으로 → 진행 칸");
  /* ✍ 기록 — 쓰던 글은 탭을 오가도 남음 · 다시 그려도 칸 그대로 */
  await click('.sb-more summary'); await click('#sb-add');
  await waitFor(`location.hash === "#today/day" && !!document.getElementById('day-input')`, 3000, "기록 탭");
  ok(await only("today-write"), "기록 탭에서 기록 칸 하나만");
  await ev(`(() => { const t = document.getElementById('day-input'); t.value = "가상 쓰던 계획 글"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await click('#tab-rec');
  await waitFor(`location.hash === "#today/routine" && !!document.querySelector('#today-checks')`, 3000, "루틴 탭");
  ok(await only("today-checks"), "루틴 탭에서 루틴 칸 하나만");
  await ev(`(() => { const d = window.__fakeDocs()["morning/main"].data; window.__fakeRemoteSet("morning/main", Object.assign({}, d, { updatedAt: "${TODAY}T06:31:00+09:00" })); return true; })()`);   /* 다른 기기(맥)가 같은 문서를 다시 씀 → 다시 그리기 */
  await sleep(300);
  ok(await pane() === "routine", "다른 기기 변경으로 다시 그렸는데 칸이 바뀜");
  await click('#tab-run'); await waitFor(`document.querySelector('#sv-sug')`); await click('#sv-sug');
  await waitFor(`document.querySelector('.wt-sayb')`); await click('.wt-sayb');
  await waitFor(`document.getElementById('day-input')?.value === "가상 쓰던 계획 글"`, 3000, "쓰던 글이 탭을 오간 뒤에도 남음");
  await ev(`(() => { const t = document.getElementById('day-input'); t.value = ""; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  /* 🎤 제안 담기 카드 안 말하기 단추 → ✍ 기록 칸(머리는 제안 칸끼리 같아 말하기 단추 없음 · 2026-12-29) */
  await ev(`location.hash = "#today/pick", true`); await waitFor(`!!document.querySelector("#sb-pick")`, 3000, "세부 · 제안 담기"); await waitFor(`location.hash === "#today/pick"`, 3000, "추천 탭");
  /* 화면 전환만 시험한다. 테스트 브라우저에서 실제 마이크를 열지 않는다. */
  await ev(`(() => {
    window.SpeechRecognition = window.webkitSpeechRecognition = undefined;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("Test", "NotAllowedError"));
    return true;
  })()`);
  await click('#today-pick .dq-topmic');
  await waitFor(`location.hash === "#today/day" && !!document.getElementById('day-input')`, 3000, "말하기 → 기록 칸");
  { const L = await ev(`(() => { const r = document.getElementById('today-write').getBoundingClientRect(); return { app: Math.round(document.getElementById('app').getBoundingClientRect().width), w: Math.round(r.width) }; })()`);
    ok(L.app > 900 && L.w > L.app - 40, "1280 넓은 화면 — 고른 칸 하나를 넓게: " + JSON.stringify(L)); }
  await click('#sb-run');
  await sleep(300);
  await shot("33-today-run-1280");
  /* 진행 칸 비우기(다음 확인에 섞이지 않게) */
  await ev(`(window.__fakeRemoteSet("day/${TODAY}", { date: "${TODAY}", items: [] }), true)`); await sleep(300);

  /* 브리핑·결산 — 누르면 답을 기다리는 아침부터, 두 번째 줄 배지 */
  await click('#sv-sug'); await waitFor(`document.querySelector('.wt-briefs')`);
  const briefs = await text('.wt-briefs');
  ok(["가상 아침 할 일 1", "하루 결산 요약 1", "주간 핵심 요약입니다", "월간 핵심 요약입니다"].every(x => briefs.includes(x)), "제안 첫 화면에서 각 자료를 미리 보기: " + briefs);
  await click('.wt-briefs a[href="#today/morning"]');
  await waitFor(`location.hash === "#today/morning" && /가상 오늘 아침 코치 한 줄/.test(document.getElementById("today-settle").textContent)`, 4000, "프로젝트·제안 → 아침");
  const badges = await ev(`Object.fromEntries(["morning", "daily", "weekly", "monthly"].map(k => [k, document.getElementById("sb-" + k).textContent.trim()]))`);
  ok(Object.keys(badges).join() === "morning,daily,weekly,monthly" && /대기/.test(badges.morning) && /새로/.test(badges.daily) && /새로/.test(badges.weekly) && /새로/.test(badges.monthly), "두 번째 줄 · 배지: " + JSON.stringify(badges));
  ok(await ev(`document.querySelector('#tab-run').getAttribute('aria-selected') === "true" && document.querySelector('#sb-morning').getAttribute('aria-selected') === "true"`), "아침을 보는 동안 아래 탭 프로젝트·제안 · 아침 칸이 골라짐");
  ok(await ev(`/오늘 안 들어간 것 1/.test(document.getElementById("today-settle").textContent) && /지난 아침 제안 14/.test(document.getElementById("today-settle").textContent)`), "안 들어간 것 · 지난 아침 제안");
  await shot("33-today-morning");

  /* 확인 탭 */
  await click('#tab-confirm');
  await waitFor(`location.hash === "#today/confirm" && !!document.getElementById("today-confirm") && !!document.getElementById("cf-sched") && !document.getElementById('today-sub')`, 4000, "오늘 상단 확인 탭 본문");
  await shot("33-today-confirm");

  /* 하루 결산 탭 */
  await click('#sb-morning');
  await waitFor(`location.hash === "#today/morning"`, 3000, "다시 브리핑·결산");
  await click('.sb-more summary'); await click('#sb-daily');
  await waitFor(`location.hash === "#today/daily" && /하루 결산 요약 1/.test(document.getElementById("today-settle").textContent)`, 4000, "최신 하루 결산 펼침");
  ok(await ev(`/지난 하루 결산 14/.test(document.getElementById("today-settle").textContent) && /어젯밤 브리핑/.test(document.getElementById("today-settle").textContent)`), "지난 하루 결산 · 어젯밤 브리핑");

  /* 주간 결산 탭 — 12건 초과 리포트에서도 주간 + 마찰이 뜬다 */
  await click('.sb-more summary'); await click('#sb-weekly');
  await waitFor(`location.hash === "#today/weekly" && /주간 핵심 요약입니다/.test(document.getElementById("today-settle").textContent)`, 4000, "주간 결산 본문");
  ok(await ev(`/가상 주간 마찰 점검/.test(document.getElementById("today-settle").textContent)`), "주간 마찰 점검 함께 표시");

  await click('#sv-sug'); await waitFor(`location.hash === "#work/sug"`, 3000, "제안 탭 = 늘 제안 첫 화면(2026-12-30)");
  await click('.wt-briefs a[href="#today/weekly"]'); await waitFor(`!!document.querySelector('#sb-weekly[aria-selected="true"]')`, 3000, "제안에서 주간으로 다시");
  /* 월간 결산 탭 — 12건 초과 리포트에서도 월간이 뜬다 */
  await click('.sb-more summary'); await click('#sb-monthly');
  await waitFor(`location.hash === "#today/monthly" && /월간 핵심 요약입니다/.test(document.getElementById("today-settle").textContent)`, 4000, "월간 결산 본문");
  /* 뒤로 → 주간 (주소마다 한 칸) */
  await ev(`history.back(), true`);
  await waitFor(`location.hash === "#today/weekly" && document.querySelector('#sb-weekly').getAttribute('aria-selected') === "true"`, 4000, "뒤로 → 주간 결산");

  /* 오늘 실행으로 복귀 */
  await click('#sv-go'); await waitFor(`document.querySelector('#wt-now')`); await click('#sb-run');
  await waitFor(`location.hash === "#today/run" && document.getElementById('today-pane')?.getAttribute('data-pane') === "run" && !!document.getElementById("today-run") && !document.getElementById('today-sub')`, 4000, "오늘 본 화면(▶ 진행) 복귀");

  /* 모바일 390 & 320 — 가로 넘침 0 · 위 줄 · 두 번째 줄 · 바로가기 44px 이상 · 세 칸이 한 줄(기록 → 추천 → 진행) */
  for (const w of [390, 320]) {
    await size(w, 844, true);
    await home("#today/morning", false);
    await waitFor(`!!document.getElementById("today-settle")`, 4000, "폰 아침 해시 진입 " + w);
    await ev(`document.fonts.ready.then(() => true)`);
    const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#sec-bar .tj, .tabs .tab')].filter(b => b.getBoundingClientRect().height < 44).map(b => b.textContent.trim()), cut: [...document.querySelectorAll('#sec-bar .tj-l, .tabs .tb-lb')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent) })`);
    ok(pm.over <= 0 && !pm.small.length && !pm.cut.length, w + "px 폰 브리핑: " + JSON.stringify(pm));
    ok(await ev(`(() => { const a = Array.from(document.querySelectorAll('#sec-bar .tj')), tops = [...new Set(a.map(b => b.offsetTop))]; return a.length === 3 && tops.length === 1 && a.every(b => b.scrollWidth <= b.clientWidth + 1); })()`), w + "px 진행·프로젝트·제안 세 칸 한 줄 · 안 잘림");
    await shot("33-today-morning-" + w);
    await home("#today/run", false);
    await waitFor(`!!document.getElementById("today-run")`, 4000, "폰 오늘 실행 " + w);
    const pr = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('#app *')].filter(e => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).length, jump: [...document.querySelectorAll('#sec-bar a.tj')].filter(a => a.getBoundingClientRect().height < 44 || a.scrollWidth > a.clientWidth + 1).map(a => a.textContent), jumpTop: Math.round(document.getElementById('sec-bar').getBoundingClientRect().top) })`);   /* 2026-12-27 — 칸 줄은 #sec-bar */
    ok(pr.over <= 0 && !pr.wide && !pr.jump.length && pr.jumpTop < 400, w + "px 폰 오늘 실행: " + JSON.stringify(pr));
    if (w === 390) await shot("33-today-run-390");
  }
  /* 320×640 첫 화면(2026-12-23 실제 재현) — 오늘 4건 · 어제 못 한 일 · 앱 이은 지금 할 일의 긴 설명이 있어도 ▶ 시작 · ✓ 완료가 아래 고정 탭 위에 나란히,
     루틴 24개(기록 루틴 없음)여도 첫 체크가 아래 고정 탭 위 · 고리(n/m)가 화면 안 */
  {
    const yd = shift(1), longPart = "가상 설명이 길어도 시작과 완료 단추는 첫 화면에 보여야 하는 오늘 할 부분 예시 문장입니다";
    await putDoc("day/" + TODAY, { date: TODAY, updatedAt: new Date().toISOString(), items: [   /* updatedAt — 앱이 막 쓴 사본(캐시)보다 새것이어야 받음 */
      { id: "fs1", text: "가상 첫 화면 지금 할 일", task: KEY_A, part: longPart, src: "확인", state: "todo", kind: "task", at: TODAY + "T07:00:00Z" },
      { id: "fs2", text: "가상 오늘 둘째 일", src: "확인", state: "todo", kind: "daily", at: TODAY + "T07:00:00Z" },
      { id: "fs3", text: "가상 오늘 셋째 일", src: "확인", state: "todo", kind: "daily", at: TODAY + "T07:00:00Z" },
      { id: "fs4", text: "가상 오늘 넷째 일", src: "확인", state: "todo", kind: "daily", at: TODAY + "T07:00:00Z" }] });
    await putDoc("day/" + yd, { date: yd, items: [{ id: "y1", text: "가상 어제 못 한 일", state: "todo" }] });
    await putDoc("marks/routines", { list: Array.from({ length: 24 }, (_, i) => ({ id: "fr" + i, title: "생활 루틴 " + (i + 1), days: [], paused: false, time: i < 3 ? "0" + (6 + i) + ":00" : "" })), recSeeded: true });
    await size(320, 640, true);
    await home("#today/run", false);
    await waitFor(`/가상 첫 화면 지금 할 일/.test(document.querySelector('#today-run .dq-now')?.textContent || "")`, 5000, "320 지금 할 일 카드");
    await ev(`document.fonts.ready.then(() => true)`); await sleep(200);
    const F = await ev(`(() => { const bar = document.querySelector('.tabs').getBoundingClientRect().top, b = (q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom) }; };
      const li = [...document.querySelectorAll('#today-run ol.dq-list > li')], carry = document.querySelector('#today-run .dq-carry');
      return { bar: Math.round(bar), y: Math.round(scrollY), start: b('#today-run .dq-now [data-act="daystart"]'), done: b('#today-run .dq-now [data-act="daydone"]'), first: li[0] && li[0].classList.contains('cur'), n: li.length,
        carryAfter: !!carry && !!(li[li.length - 1].compareDocumentPosition(carry) & Node.DOCUMENT_POSITION_FOLLOWING), app: !!document.querySelector('#today-run .dq-now a.btn'), over: document.documentElement.scrollWidth - innerWidth }; })()`);
    await shot("33-today-run-320x640");
    ok(F.y === 0 && F.first && F.n === 4 && F.app && F.carryAfter, "320 진행 칸 — 지금 할 일 맨 위 · 4건 · 앱 링크 · 어제 못 한 일은 목록 뒤: " + JSON.stringify(F));
    ok(F.start && F.done && F.start.b <= F.bar && F.done.b <= F.bar && Math.abs(F.start.t - F.done.t) < 4, "320×640 첫 화면에 ▶ 시작 · ✓ 완료가 아래 고정 탭 위 나란히: " + JSON.stringify(F));
    /* 지금 할 일이 둘째 줄이어도 맨 위 · 번호 · 다음은 저장 순서 */
    await click('#today-run ol.dq-list > li[data-id="fs3"] [data-act="daystart"]');
    await waitFor(`document.querySelector('#today-run ol.dq-list > li')?.getAttribute('data-id') === "fs3" && document.querySelector('#today-run ol.dq-list > li').classList.contains('cur')`, 4000, "하는 중인 셋째 일이 맨 위 카드");
    ok(await ev(`[...document.querySelectorAll('#today-run ol.dq-list > li')].map(l => l.getAttribute('data-id')).join() === "fs3,fs1,fs2,fs4" && document.querySelector('#today-run li[data-id="fs4"] .dq-ck .num').textContent === "4"`), "맨 위로 올린 뒤 나머지는 저장 순서 · 번호 그대로");
    ok((await ev(`window.__fakeDocs()["day/${TODAY}"].data.items.map(x => x.id).join()`)) === "fs1,fs2,fs3,fs4", "화면 순서를 바꿔도 저장 순서는 그대로");
    await click('#tab-rec');
    await waitFor(`!!document.querySelector('#today-checks .rt-due .rt-ck')`, 4000, "320 루틴 칸");
    const R = await ev(`(() => { const bar = document.querySelector('.tabs').getBoundingClientRect().top, ck = document.querySelector('#today-checks .rt-due .rt-ck').getBoundingClientRect(), ring = document.querySelector('#today-checks .ring').getBoundingClientRect(), sec = document.getElementById('today-checks').getBoundingClientRect();
      return { bar: Math.round(bar), ck: [Math.round(ck.top), Math.round(ck.bottom), Math.round(ck.right)], ring: Math.round(ring.right), sec: Math.round(sec.right), w: innerWidth, y: Math.round(scrollY), ringTx: document.querySelector('#today-checks .ring').textContent,
        wide: [...document.querySelectorAll('#today-checks *')].filter(e => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map(e => e.tagName + "." + e.className + ":" + Math.round(e.getBoundingClientRect().right)) }; })()`);
    ok(R.y === 0 && R.ck[1] <= R.bar && R.ck[2] <= R.w && R.ring <= R.w && R.sec <= R.w && !R.wide.length && R.ringTx.includes("0/25"), "320×640 루틴(분모 = 루틴 24 + 🗣 큰바위 기본 줄 1, 2026-12-27) — 첫 체크가 아래 고정 탭 위 · 고리 · 체크가 화면 안: " + JSON.stringify(R));
    await click('#today-checks .rt-due .rt-ck');
    await waitFor(`document.querySelector('#today-checks .ring').textContent.includes("1/25")`, 4000, "탭 한 번에 첫 루틴 체크");
    await shot("33-today-routine-320x640");
    await putDoc("day/" + TODAY, { date: TODAY, items: [], updatedAt: new Date().toISOString() }); await ev(`(window.__fakeRemoteDelete("marks/routines"), window.__fakeRemoteDelete("day/${yd}"), true)`);
  }
  await size(1280, 900);
  await putDoc("morning/main", { date: "", live: null });
});

await test(34, "학습 탭 빠른 복습 — 분류 표대로 누르면 바로 진행 · 단어장 전체 연동 · 320/390/1280px 44px", async () => {
  const putDoc = (p, data) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(data)}), true)`);
  const sampleVocab = {
    copiedAt: "12/20 14:20",
    terms: [
      { id: "e1", t: "중간 파일", d: "작업 중간 단계의 파일", c: "편집·구성", dom: "학습 단어장", lv: 1, core: true },
      { id: "a1", t: "노멀라이즈", d: "오디오 음량을 기준에 맞추는 작업", c: "오디오", dom: "학습 단어장", lv: 1, core: false },
      { id: "a2", t: "크로스페이드", d: "소리를 부드럽게 겹쳐 잇는 기법", c: "오디오", dom: "학습 단어장", lv: 2, core: false },
      { id: "a3", t: "디에싱", d: "치찰음을 줄이는 처리", c: "오디오", dom: "학습 단어장", lv: 3, core: false },
      { id: "m1", t: "전환율", d: "방문자 중 행동으로 이어진 비율", c: "마케팅", dom: "학습 단어장", lv: 1, core: false },
      { id: "w1", t: "복리 효과", d: "작은 습관이 쌓여 크게 커지는 현상", c: "자기경영", dom: "위키 개념", lv: 1, core: false },
      { id: "s1", t: "app-check", d: "앱 검증을 수행하는 스킬", c: "스킬", dom: "스킬", lv: 1, core: false },
      { id: "f1", t: "deadline", d: "마감 기한", c: "영어 단어", dom: "외국어 단어장", lv: 1, core: false }
    ]
  };
  await home("#wiki");
  await putDoc("vocab/main", sampleVocab);
  await waitFor(`!!document.getElementById("home-vquick") && !!document.querySelector('#home-vquick [data-act="vcat"][data-v="오디오"]')`, 5000, "학습 탭 빠른 복습 분류 칩");
  /* 위키 개념 · 스킬 등 모든 단어장 도메인 표시 확인 */
  ok(await ev(`!!document.querySelector('#home-vquick [data-act="vdom"][data-v="위키 개념"]') && !!document.querySelector('#home-vquick [data-act="vdom"][data-v="스킬"]')`), "위키 개념 · 스킬 도메인 칩 표시");
  /* 오디오 분류 누르면 바로 오디오(낯섦·만남 2/3개)로 전환 */
  await click('#home-vquick [data-act="vcat"][data-v="오디오"]');
  await waitFor(`/빠른 복습 1\\/2/.test(document.getElementById("home-vquick").textContent) && /오디오/.test(document.querySelector('#home-vquick .pill').textContent)`, 4000, "오디오 분류 즉시 전환");
  const t1 = await ev(`document.querySelector('#home-vquick .vq-term').textContent`);
  ok(t1 === "노멀라이즈" || t1 === "크로스페이드", "오디오 단어만 나와야 함: " + t1);
  /* 뒤집기 -> 뜻 표시 -> 다음 단어 -> 2/2 앞면 리셋 */
  await click('#home-vquick [data-act="vflip"]');
  await waitFor(`!!document.querySelector('#home-vquick .vq-def')`, 3000, "뒤집기 뜻 표시");
  await click('#home-vquick [data-act="vnext"]');
  await waitFor(`/빠른 복습 2\\/2/.test(document.getElementById("home-vquick").textContent) && !document.querySelector('#home-vquick .vq-def')`, 3000, "다음 단어 2/2");
  /* 단어장 전체 보기로 이동해도 오디오 분류 유지 + 목록도 오디오 3개 */
  await click('#home-vquick [data-act="wview"][data-v="vocab"]');
  await waitFor(`document.querySelector('#home-vquick [data-act="vcat"][data-v="오디오"]')?.getAttribute("aria-pressed") === "true" && document.querySelectorAll('.entries .entry').length === 3`, 4000, "단어장 전체 보기 오디오 연동");
  /* 모바일 390 · 320 · 데스크톱 1280 넘침 0 · 44px 확인 및 캡처 */
  for (const w of [390, 320, 1280]) {
    await size(w, 844, w < 700);
    await sleep(120);
    const pm = await ev(`(() => {
      const small = [...document.querySelectorAll('#home-vquick .btn, #home-vquick .chip')].filter(b => b.getBoundingClientRect().height < (innerWidth < 700 ? 44 : 36)).map(b => b.textContent.trim() + ":" + Math.round(b.getBoundingClientRect().height));
      return { over: document.documentElement.scrollWidth - innerWidth, small };
    })()`);
    ok(pm.over <= 0 && !pm.small.length, w + "px 단어장 전체 빠른 복습: " + JSON.stringify(pm));
    if (w === 390) await shot("34-home-vocab-all-390");
    if (w === 1280) await shot("34-home-vocab-all-1280");
  }
  await size(390, 844, true);
  await click('[data-act="wview"][data-v="pages"]');
  await waitFor(`!!document.querySelector('.lvflow') && !!document.getElementById("home-vquick")`, 4000, "위키+단어장 복귀");
  await shot("34-home-wiki-card-390");
  await size(1280, 900);
});

/* 35 · 36 공통 — L3 두 칸(갑 · 을) + 가 프로젝트 미션 둘(첫 미션: 강의 실습 · 끝난 일 하나 / 둘째 미션: 광고 세트) */
const olSnap = () => { const base = SEED["snapshot/main"], hub = (l3) => ({ l3, st: "진행", arch: "", due: "", goal: "", mis: "" });
  return { ...base, generatedAt: TODAY + "T12:00:00+09:00", l3: { period: "가상 분기", at: TODAY + "T12:00:00+09:00", list: [{ key: "갑목표", goal: "갑 목표 글", role: "" }, { key: "을목표", goal: "을 목표 글", role: "" }], hubs: { [P_GA]: hub("갑목표"), [P_DA]: hub("을목표") } } }; };
const olP1 = () => ({ ...SEED["proj/p1"], body: "# 허브\n\n## 미션\n### 첫 미션\n- [[T-강의 실습 마치기 Part 3]]\n- [[T-끝난 일 하나]]\n### 둘째 미션\n- [[T-광고 세트 만들기]]\n" });
async function olSetup(hash = "#work") {
  await home(hash);
  await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(olSnap())}), window.__fakeRemoteSet("proj/p1", ${JSON.stringify(olP1())}), true)`);
  await waitFor(`${olN("ol:l3:갑목표")} && !/서버에서 읽는 중/.test(document.getElementById("app").textContent)`, 6000, "L3 · 미션 자료");
  await waitFor(`${olN("ol:m:" + P_GA + ":첫 미션")}`, 6000, "미션 칸");
}
const dayItems = async () => ((await doc("day/" + TODAY)) || { items: [] }).items || [];
const dpkItems = () => ev(`[...document.querySelectorAll('#dpk .dpk-i')].map(b => b.querySelector('.dpk-tx b').textContent + (b.disabled ? "×" : "") + (b.getAttribute('aria-pressed') === "true" ? "✓" : ""))`);

await test(35, "단계별 보기 「📅 오늘에 추가」 — L3 · 미션 · 프로젝트에서 하위 태스크 골라 오늘 계획에 · 중복 막기 · 되돌리기 · 다시 누르면 닫힘 · 초점", async () => {
  await olSetup();
  ok((await dayItems()).length === 0, "시작할 때 오늘 계획이 비어 있지 않음");
  /* L3 — 그 아래 프로젝트(› 미션)별로 묶어 진행 · 다음만, 보류 · 끝 · 다른 L3 일은 없음 */
  ok(await olAct("ol:l3:갑목표", "daypkopen"), "L3 칸에 오늘에 추가 없음");
  await waitFor(`document.querySelector('#dpk .dpk-i')`, 4000, "L3 고르기 칸");
  const h = await ev(`({ head: document.querySelector('#dpk .dpk-h b').textContent, grp: [...document.querySelectorAll('#dpk .dpk-m-h b')].map(b => b.textContent), inner: ${olN("ol:l3:갑목표")}.querySelectorAll('.ol-m').length, exp: ${olN("ol:l3:갑목표")}.querySelector('[data-act="daypkopen"]').getAttribute('aria-expanded') })`);
  ok(/갑목표/.test(h.head) && h.inner === 0 && h.exp === "true", "고르기 칸 머리 · 고르는 동안 아래 칸 숨김: " + JSON.stringify(h));
  ok(h.grp.join("|") === ["📁 " + P_GA + " › 🎯 첫 미션", "📁 " + P_GA + " › 🎯 둘째 미션", "📁 " + P_NA].join("|"), "묶음(프로젝트 › 미션 차례): " + h.grp.join("|"));
  ok((await dpkItems()).join("|") === ["강의 실습 마치기 Part 3", "광고 세트 만들기", "하위 일 하나"].join("|"), "고를 태스크: " + (await dpkItems()).join("|"));
  await click(`#dpk [data-act="daypksel"][data-k="${KEY_A}"]`); await click(`#dpk [data-act="daypksel"][data-k="하위 일 하나"]`);
  ok(/2개 오늘에 담기/.test(await text('#dpk [data-act="daypkgo"]')), "담기 단추 수");
  await click('#dpk [data-act="daypkgo"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"] || { data: { items: [] } }).data.items.length === 2`, 5000, "오늘에 둘");
  let it = await dayItems();
  ok(it.map(x => x.task).sort().join("|") === [KEY_A, "하위 일 하나"].sort().join("|") && it.every(x => x.src === "L3" && x.kind === "task"), "담긴 줄(task key · src L3): " + JSON.stringify(it.map(x => [x.task, x.src])));
  ok(await ev(`/오늘에 2개 담았어요/.test(${olN("ol:l3:갑목표")}.querySelector('.dpk-msg').textContent) && !document.getElementById('dpk')`), "담은 뒤 알림 · 칸 닫힘");
  /* 미션 — 이미 오늘에 있는 일은 못 고름(중복 막기) */
  ok(await ev(`!document.querySelector('.ol-tree .ol-p') && /📁 ${P_GA}/.test(${olN("ol:m:" + P_GA + ":첫 미션")}.querySelector(':scope > .fhead').textContent)`), "L3 모드 — 허브는 칸이 아니라 미션 머리 꼬리표");
  await olOpen("ol:m:" + P_GA + ":첫 미션");
  ok(await olAct("ol:m:" + P_GA + ":첫 미션", "daypkopen"), "미션 칸에 오늘에 추가 없음");
  await waitFor(`document.querySelector('#dpk .dpk-i')`, 4000, "미션 고르기 칸");
  ok((await dpkItems()).join("|") === "강의 실습 마치기 Part 3×" && /첫 미션/.test(await text('#dpk .dpk-h b')) && await ev(`/오늘 하는 중|오늘에 있음/.test(document.querySelector('#dpk .dpk-in').textContent) && document.querySelector('#dpk [data-act="daypkgo"]').disabled`), "미션 — 이미 담긴 일: " + (await dpkItems()).join("|"));
  /* 같은 단추를 다시 누르면 닫히고 초점은 그 단추로 */
  ok(await olAct("ol:m:" + P_GA + ":첫 미션", "daypkopen"), "다시 누를 단추 없음"); await sleep(150);
  ok(await ev(`!document.getElementById('dpk') && document.activeElement && document.activeElement.getAttribute('data-act') === "daypkopen" && document.activeElement.getAttribute('data-sc') === "m"`), "다시 누르면 닫힘 · 초점");
  /* 허브 — 단계별 보기엔 허브 칸이 없으니 허브 자세히의 「📅 오늘 고르기」(미션별 묶음), 고를 수 있는 것 모두 = 광고 세트 하나 */
  ok(await ev(`(() => { const a = ${olN("ol:m:" + P_GA + ":첫 미션")}.querySelector(':scope > .fbody > .fin > .ol-acts a'); return !!a && a.getAttribute('href') === "#work/p/" + encodeURIComponent(${JSON.stringify(P_GA)}) && /허브 자세히/.test(a.textContent); })()`), "미션 칸 「허브 자세히」 링크");
  await home("#work/p/" + encodeURIComponent(P_GA), false);
  await click('.dpk-bar [data-act="daypkopen"]'); await waitFor(`document.querySelector('#dpk .dpk-i')`, 4000, "허브 고르기 칸");
  ok(await ev(`[...document.querySelectorAll('#dpk .dpk-m-h b')].map(b => b.textContent).join("|") === "🎯 첫 미션|🎯 둘째 미션"`), "프로젝트 고르기 묶음");
  await click('#dpk [data-act="daypkall"][data-v="on"]');
  ok((await dpkItems()).join("|") === "강의 실습 마치기 Part 3×|광고 세트 만들기✓", "모두 고르기: " + (await dpkItems()).join("|"));
  await click('#dpk [data-act="daypkgo"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"] || { data: { items: [] } }).data.items.length === 3`, 5000, "오늘에 셋");
  ok((await dayItems()).filter(x => x.task === KEY_C).length === 1, "광고 세트가 한 번만");
  /* 되돌리기 — 방금 담은 하나만 빠짐 */
  await waitFor(`document.querySelector('.dpk-msg [data-act="daypkundo"]')`, 3000, "되돌리기 단추");
  await ev(`document.querySelector('.dpk-msg [data-act="daypkundo"]').click(), true`);
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"] || { data: { items: [] } }).data.items.length === 2`, 5000, "되돌리기");
  ok(!(await dayItems()).some(x => x.task === KEY_C), "되돌린 뒤 광고 세트가 남음");
  /* 허브 자세히의 고르기 모양 · 취소 */
  await home("#work/p/" + encodeURIComponent(P_GA), false);
  await click('.dpk-bar [data-act="daypkopen"]'); await waitFor(`document.querySelector('#dpk .dpk-i')`, 4000, "상세 고르기");
  ok(/🎯 첫 미션/.test(await text('#dpk')) && !/·\s*가 프로젝트/.test(await text('#dpk .dpk-h b')), "상세 고르기 모양이 바뀜");
  await click('#dpk [data-act="daypkno"]'); await sleep(150);
  ok(await ev(`!document.getElementById('dpk') && document.activeElement && document.activeElement.getAttribute('data-act') === "daypkopen"`), "상세 취소 뒤 초점");
  /* 폰 320 — 고르기 칸 넘침 없음 */
  await size(320, 800, true); await home("#work", false); await olAct("ol:l3:갑목표", "daypkopen"); await waitFor(`document.getElementById('dpk')`, 3000, "폰 고르기");
  const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#dpk button')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.slice(0, 16)) })`);
  ok(pm.over <= 0 && !pm.small.length, "폰 320 고르기: " + JSON.stringify(pm));
  await shot("35-l3-pick-320"); await size(1280, 900);
  await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(SEED["snapshot/main"])}), window.__fakeRemoteSet("proj/p1", ${JSON.stringify(SEED["proj/p1"])}), true)`);
});

await test(36, "⭐ 내 바로가기 — 칸 · 태스크 줄 ☆ → marks/myapps · 앱 모음 맨 위 · 이름 고치기 · 빼기(확인 · 되돌리기) · 저장 실패 되돌림 · 그 자리로 다시 들어가기 · 못 찾음 안내", async () => {
  await olSetup();
  const items = async () => (((await doc("marks/myapps")) || {}).items || []).map(x => x.kind + ":" + x.a + (x.b ? ":" + x.b : "") + (x.name ? "=" + x.name : ""));
  ok(await ev(`!document.querySelector('#my-apps .my-list') && /☆을 누르면 여기에 바로가기/.test(document.querySelector('#my-apps .my-apps').textContent)`), "처음 앱 모음 안내");
  /* 허브(허브 자세히) · L3 · 미션 칸 · 태스크 줄 하나 담기 — 단계별 보기엔 허브 칸이 없다(2026-12-20) */
  await home("#work/p/" + encodeURIComponent(P_GA), false);
  ok(await click('.pj-go [data-act="mytoggle"]'), "허브 자세히 ☆ 없음");
  await waitFor(`(window.__fakeDocs()["marks/myapps"] || { data: { items: [] } }).data.items.length === 1`, 4000, "허브 담김");
  ok(await ev(`(() => { const b = document.querySelector('.pj-go [data-act="mytoggle"]'); return b.getAttribute('aria-pressed') === "true" && /★ 내 앱에 있음/.test(b.textContent) && document.activeElement === b; })()`), "★ 표시 · 초점 그대로");
  ok(/내 앱에 담았어요/.test(await text('.pdet ~ .my-msg, .my-msg')), "담은 알림");
  await home("#work", false); await waitFor(`${olN("ol:m:" + P_GA + ":첫 미션")}`, 5000, "단계별 보기");
  await olOpen("ol:m:" + P_GA + ":첫 미션");
  await olAct("ol:l3:갑목표", "mytoggle"); await waitFor(`window.__fakeDocs()["marks/myapps"].data.items.length === 2`, 4000, "L3 담김");
  await olAct("ol:m:" + P_GA + ":첫 미션", "mytoggle"); await waitFor(`window.__fakeDocs()["marks/myapps"].data.items.length === 3`, 4000, "미션 담김");
  await ev(`(() => { const h = ${olN("ol:m:" + P_GA + ":첫 미션")}.querySelector('.tk-h[data-k=${JSON.stringify(KEY_A)}]'); if (h.getAttribute('aria-expanded') !== "true") h.click(); })()`); await sleep(250);
  await ev(`${olN("ol:m:" + P_GA + ":첫 미션")}.querySelector('.tk.open .tk-ibr [data-act="mytoggle"]').click(), true`);
  await waitFor(`window.__fakeDocs()["marks/myapps"].data.items.length === 4`, 4000, "태스크 담김");
  ok((await items()).join("|") === ["t:" + KEY_A, "m:" + P_GA + ":첫 미션", "l3:갑목표", "p:" + P_GA].join("|"), "저장 목록(새것 위): " + (await items()).join("|"));
  /* 앱 모음 맨 위 목록 · 내 앱 보기 */
  await ev(`document.querySelector('.tk.open .my-msg [data-act="mysee"]').click(), true`); await sleep(200);
  const L = await ev(`({ hrefs: [...document.querySelectorAll('#my-apps .my-a')].map(a => a.getAttribute('href')), first: document.querySelector('#my-apps .my-apps') === document.querySelector('#my-apps > h2 ~ div'), focus: document.activeElement && document.activeElement.classList.contains('my-a') })`);
  ok(L.hrefs.join("|") === ["#work/tasks/" + encodeURIComponent(KEY_A), "#work/m/" + encodeURIComponent(P_GA) + "/" + encodeURIComponent("첫 미션"), "#work/l3/" + encodeURIComponent("갑목표"), "#work/p/" + encodeURIComponent(P_GA)].join("|") && L.first && L.focus, "앱 모음 목록: " + JSON.stringify(L));
  /* 이름 고치기 — Enter 저장 */
  await click(`#my-apps [data-act="myed"][data-id="p:${P_GA}"]`); await waitFor(`document.getElementById('my-ed')`, 2000, "이름 칸");
  await ev(`(() => { const i = document.getElementById('my-ed'); i.value = "가 바로가기"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); return true; })()`);
  await waitFor(`window.__fakeDocs()["marks/myapps"].data.items.some(x => x.name === "가 바로가기")`, 4000, "이름 저장");
  ok(await ev(`[...document.querySelectorAll('#my-apps .my-a b')].some(b => b.textContent === "가 바로가기") && document.activeElement && document.activeElement.getAttribute('data-act') === "myed"`), "고친 이름 · 초점");
  /* 빼기 — 한 번 더 묻고 · 되돌리기 */
  await click(`#my-apps [data-act="mydel"][data-id="l3:갑목표"]`); await sleep(100);
  ok(await ev(`!!document.querySelector('#my-apps [data-act="mydelok"]') && document.activeElement.getAttribute('data-act') === "mydelno"`), "빼기 확인 · 초점(그대로 쪽)");
  await click('#my-apps [data-act="mydelok"]');
  await waitFor(`window.__fakeDocs()["marks/myapps"].data.items.length === 3`, 4000, "빼기");
  await click('#my-apps [data-act="myundo"]');
  await waitFor(`window.__fakeDocs()["marks/myapps"].data.items.length === 4`, 4000, "빼기 되돌리기");
  /* 저장 실패 — 되돌리고 알림, 서버 값 그대로 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "marks/myapps" })), true`);
  const DA_M = "ol:m:" + P_DA + ":__none";   /* 미션 절이 없는 허브 = 「미션 없이 하는 일」 칸 하나 */
  await olAct(DA_M, "mytoggle").then(async r => { if (!r) { await olOpen(DA_M); await olAct(DA_M, "mytoggle"); } });
  await waitFor(`/저장하지 못해 되돌렸어요/.test(${olN(DA_M)}.textContent)`, 4000, "실패 알림");
  ok((await items()).length === 4 && await ev(`${olN(DA_M)}.querySelector('.ol-acts [data-act="mytoggle"]').getAttribute('aria-pressed') === "false"`), "실패한 값이 남음");
  await ev(`localStorage.removeItem("__fail"), true`);
  /* 다시 들어가기 — 미션 바로가기: 다른 L3 만 보던 거르기 · 숨기는 거르기를 풀고 그 칸까지 펴서 초점 */
  await click('.ol-quick [data-act="l3f"][data-v="을목표"]'); await sleep(200);
  await click('.ol-quick [data-g="pr"][data-v="D"]'); await sleep(200);
  await click(`#my-apps a.my-a[href="#work/m/${encodeURIComponent(P_GA)}/${encodeURIComponent("첫 미션")}"]`);
  await waitFor(`location.hash.startsWith("#work/m/") && ${olN("ol:m:" + P_GA + ":첫 미션")}?.classList.contains('open')`, 4000, "미션 칸으로");
  await sleep(200);
  ok(await ev(`(() => { const n = ${olN("ol:m:" + P_GA + ":첫 미션")}; return n.classList.contains('ol-hit') && document.activeElement === n.querySelector(':scope > .fhead') && ${olN("ol:l3:갑목표")}.classList.contains('open') && document.querySelector('.ol-quick [data-act="l3f"][data-v=""]').getAttribute('aria-pressed') === "true"; })()`), "미션 칸 펼침 · 표시 · 초점 · 거르기 풀림");
  /* L3 바로가기 */
  await click(`#my-apps a.my-a[href="#work/l3/${encodeURIComponent("갑목표")}"]`);
  await waitFor(`location.hash === "#work/l3/" + encodeURIComponent("갑목표") && ${olN("ol:l3:갑목표")}?.classList.contains('ol-hit')`, 4000, "L3 칸으로");
  /* 태스크 바로가기 — 예전 태스크 주소 그대로 */
  await click(`#my-apps a.my-a[href^="#work/tasks/"]`);
  await waitFor(`location.hash.startsWith("#work/tasks/")`, 3000, "태스크 주소");
  /* 이름이 바뀌어 자리를 못 찾으면 — 목록에 표시 · 그 주소로 가면 한 줄 알림(지우지 않음) */
  await ev(`(window.__fakeRemoteSet("proj/p1", ${JSON.stringify(SEED["proj/p1"])}), true)`); await sleep(400);
  await home("#work/m/" + encodeURIComponent(P_GA) + "/" + encodeURIComponent("첫 미션"), false);
  await waitFor(`/못 찾았어요/.test(document.getElementById('app').textContent)`, 5000, "못 찾음 알림");
  ok(await ev(`[...document.querySelectorAll('#my-apps .my-i.gone')].length === 1 && /지금 목록에 없어요/.test(document.querySelector('#my-apps .my-i.gone').textContent)`), "목록의 못 찾음 표시");
  ok((await items()).length === 4, "못 찾았다고 지우면 안 됨");
  /* 폰 390 — 목록 넘침 없음 · 누를 곳 44px */
  await size(390, 844, true); await home("#work", false);
  const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#my-apps .my-a, #my-apps .my-op')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => b.className) })`);
  ok(pm.over <= 0 && !pm.small.length, "폰 390 내 바로가기: " + JSON.stringify(pm));
  await shot("36-myapps-390"); await size(1280, 900);
  await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(SEED["snapshot/main"])}), window.__fakeRemoteDelete("marks/myapps"), true)`);
});

/* 37 · 38 · 39 — 2026-12-20 독립 검수 실패 2건 + 오늘에 추가 범위. 내 바로가기는 가짜 서버 문서로만 넣는다(실제 저장 없음) */
const myLinks = (xs) => ({ items: xs.map((x, i) => ({ id: x.kind + ":" + x.a + (x.kind === "m" ? ":" + (x.b || "") : ""), kind: x.kind, a: x.a, b: x.b || "", name: "", label: x.a, sub: "", at: TODAY + "T0" + i + ":00:00+09:00" })), updatedAt: TODAY + "T09:00:00+09:00" });
const MYS = [{ kind: "l3", a: "을목표" }, { kind: "l3", a: "갑목표" }, { kind: "m", a: P_GA, b: "첫 미션" }, { kind: "t", a: KEY_A }];
const hrefM = "#work/m/" + encodeURIComponent(P_GA) + "/" + encodeURIComponent("첫 미션"), hrefL = (k) => "#work/l3/" + encodeURIComponent(k), hrefT = "#work/tasks/" + encodeURIComponent(KEY_A);
async function myClick(href) { const r = await ev(`(() => { const a = [...document.querySelectorAll('#my-apps a.my-a')].find(a => a.getAttribute('href') === ${JSON.stringify(href)}); if (!a) return false; a.scrollIntoView({ block: "center" }); a.click(); return true; })()`); ok(r, "바로가기 줄 없음: " + href); await sleep(350); }
const olSt = () => ev(`({ hash: location.hash, olF: JSON.stringify(Object.fromEntries([...document.querySelectorAll('.ol-grid [data-act="olf"][aria-pressed="true"]')].map(b => [b.dataset.g, b.dataset.v]))), nodes: [...document.querySelectorAll('.ol-tree .ol-n > .fhead')].map(b => b.dataset.k + (b.getAttribute('aria-expanded') === 'true' ? '+' : '-')).join(", "), focus: document.activeElement && (document.activeElement.dataset.k || document.activeElement.className) })`);
const olFNow = async () => JSON.parse((await olSt()).olF);
const olIsOpen = (k) => ev(`!!(${olN(k)} && ${olN(k)}.classList.contains('open'))`);
const olFold = async (k) => { await ev(`(() => { const n = ${olN(k)}; if (n && n.classList.contains('open')) n.querySelector(':scope > .fhead').click(); return true; })()`); await sleep(150); };
const hitFocus = (k) => ev(`(() => { const n = ${olN(k)}; return !!n && n.classList.contains('open') && n.classList.contains('ol-hit') && document.activeElement === n.querySelector(':scope > .fhead'); })()`);
async function mySetup() { await olSetup(); await ev(`(window.__fakeRemoteSet("marks/myapps", ${JSON.stringify(myLinks(MYS))}), true)`); await waitFor(`document.querySelectorAll('#my-apps a.my-a').length === ${MYS.length}`, 5000, "내 바로가기 목록"); }
async function myTeardown() { await size(1280, 900); await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(SEED["snapshot/main"])}), window.__fakeRemoteSet("proj/p1", ${JSON.stringify(SEED["proj/p1"])}), window.__fakeRemoteDelete("marks/myapps"), true)`); }

await test(37, "검수 ① 거르기로 숨은 바로가기 — L3 · 미션 칸이 가려도 그 칸만 풀어 펼침 · 표시 · 초점, 다른 거르기는 그대로 · 무엇을 풀었는지 안내", async () => {
  await mySetup();
  /* 중요도 C — 을목표 L3 에는 C 가 없어 칸이 안 그려진다(넓게 거르기) */
  await click(`.ol-quick [data-g="pr"][data-v="C"]`); await sleep(250);
  ok(!(await ev(`!!${olN("ol:l3:을목표")}`)), "C 로 거르면 을목표 칸이 숨어야 시험이 맞음");
  await myClick(hrefL("을목표"));
  await waitFor(`location.hash === ${JSON.stringify(hrefL("을목표"))} && ${olN("ol:l3:을목표")}?.classList.contains('ol-hit')`, 4000, "을목표 L3 칸으로");
  await sleep(150);
  ok(await hitFocus("ol:l3:을목표"), "을목표 펼침 · 표시 · 초점: " + JSON.stringify(await olSt()));
  const n1 = await ev(`(document.querySelector('.ol-atnote') || {}).textContent || ""`);
  ok(/을목표/.test(n1) && /중요도 C 풂/.test(n1), "무엇을 풀었는지 안내: " + n1);
  const np = await ev(`(() => { const e = document.querySelector('.ol-atnote'), r = e.getBoundingClientRect(); return { inNode: e.closest('.ol-n') === ${olN("ol:l3:을목표")}, role: e.getAttribute('role'), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, n: document.querySelectorAll('.ol-atnote').length }; })()`);
  ok(np.inNode && np.role === "status" && np.n === 1 && np.top >= 0 && np.bottom <= np.vh, "안내가 그 칸 안 · 화면 안에 하나: " + JSON.stringify(np));
  /* 미션 — 중요도 C + 분류 「미션 안」: 첫 미션엔 C 가 없으니 중요도만 풀고 분류는 그대로 */
  await click('.ol-quick [data-g="pr"][data-v="all"]'); await sleep(150);   /* 을목표엔 태스크가 없어 처음 값으로 풀림 — 칩을 눌러 거르기를 바꿈 */
  ok(!(await ev(`!!document.querySelector('.ol-atnote')`)), "거르기를 바꾸면 안내가 사라짐");
  await click(`.ol-quick [data-g="pr"][data-v="C"]`); await sleep(150); await click(`.ol-side [data-g="kd"][data-v="mis"]`); await sleep(200);
  ok(!(await ev(`!!${olN("ol:m:" + P_GA + ":첫 미션")}`)), "C · 미션 안 으로 거르면 첫 미션 칸이 숨어야 시험이 맞음");
  await myClick(hrefM);
  await waitFor(`location.hash === ${JSON.stringify(hrefM)} && ${olN("ol:m:" + P_GA + ":첫 미션")}?.classList.contains('ol-hit')`, 4000, "첫 미션 칸으로");
  await sleep(150);
  ok(await hitFocus("ol:m:" + P_GA + ":첫 미션") && await ev(`!document.querySelector('.ol-tree .ol-p')`) && await olIsOpen("ol:l3:갑목표"), "미션 · L3 펼침 · 초점(허브는 층이 아님 — 2026-12-20 정정)");
  const f2 = (await olFNow()), n2 = await ev(`document.querySelector('.ol-atnote').textContent`);
  ok(f2.pr === "all" && f2.kd === "mis" && f2.st === "open", "필요한 칸만 풂: " + JSON.stringify(f2));
  ok(/중요도 C 풂/.test(n2) && /그대로 둔 거르기: 분류 미션 안/.test(n2), "안내(푼 것 · 그대로 둔 것): " + n2);
  ok(await ev(`document.querySelector('.ol-side [data-g="kd"][data-v="mis"]').getAttribute('aria-pressed') === "true" && document.querySelector('.ol-quick [data-g="pr"][data-v="all"]').getAttribute('aria-pressed') === "true"`), "선택한 분류와 중요도 반영");
  /* 상태 「보류」로 거른 경우 — 첫 미션엔 보류가 없어 상태만 처음 값(열린 것)으로 */
  await click('.ol-fnow [data-act="olfclear"]'); await sleep(150); await click(`.ol-side [data-g="st"][data-v="hold"]`); await sleep(150);
  await ev(`location.hash = "#work", true`); await sleep(300);
  await myClick(hrefM); await sleep(150);
  const f3 = (await olFNow());
  ok(f3.st === "open" && await hitFocus("ol:m:" + P_GA + ":첫 미션"), "상태 보류 → 열린 것(처음 값): " + JSON.stringify(f3));
  const n3 = await ev(`(document.querySelector(".ol-atnote") || {}).textContent || ""`); ok(/상태 보류 풂/.test(n3), "상태 푼 안내: " + n3);
  /* 안내 「알겠어요」 — 닫고 초점은 나무 안 */
  await click('.ol-atnote [data-act="olatnoteok"]'); await sleep(150);
  ok(await ev(`!document.querySelector('.ol-atnote') && !!document.activeElement.closest('.ol-tree')`), "안내 닫기 · 초점");
  /* 가리지 않을 땐 거르기 그대로 · 안내 없음 */
  await click('.ol-fnow [data-act="olfclear"]'); await sleep(150); await click(`.ol-quick [data-g="pr"][data-v="C"]`); await sleep(150);
  await myClick(hrefL("갑목표"));
  ok((await olFNow()).pr === "C" && !(await ev(`!!document.querySelector('.ol-atnote')`)) && await hitFocus("ol:l3:갑목표"), "안 가리면 거르기 그대로");
  await myTeardown();
});

await test(38, "검수 ② 다시 들어가기 — 접은 뒤 오늘 탭 다녀와 같은 바로가기 · 같은 주소에서 다시 눌러도 매번 전 단계 펼쳐 이동, 평소 다시 그리기는 접은 그대로", async () => {
  await mySetup();
  await myClick(hrefM);
  await waitFor(`${olN("ol:m:" + P_GA + ":첫 미션")}?.classList.contains('ol-hit')`, 4000, "첫 진입");
  /* 사용자가 접음 → 평소 다시 그리기(다른 기기 저장)엔 접은 그대로 */
  await olFold("ol:m:" + P_GA + ":첫 미션"); await olFold("ol:l3:갑목표");
  await ev(`(window.__fakeRemoteSet("marks/myapps", ${JSON.stringify(myLinks(MYS.slice().reverse()))}), true)`); await sleep(500);
  ok(!(await olIsOpen("ol:l3:갑목표")), "평소 다시 그리기 뒤에도 L3 접힘 그대로: " + JSON.stringify(await olSt()));
  /* 오늘 탭으로 갔다가 같은 바로가기 */
  await click('#tab-rec'); await waitFor(`location.hash.startsWith("#today")`, 3000, "오늘 탭"); await sleep(250);
  await myClick(hrefM);
  await waitFor(`location.hash === ${JSON.stringify(hrefM)} && ${olN("ol:m:" + P_GA + ":첫 미션")}?.classList.contains('ol-hit')`, 4000, "오늘 탭 다녀온 뒤 다시");
  await sleep(150);
  ok(await hitFocus("ol:m:" + P_GA + ":첫 미션") && await ev(`!document.querySelector('.ol-tree .ol-p')`) && await olIsOpen("ol:l3:갑목표"), "전 단계 펼침 · 초점(오늘 탭 뒤)");
  const y1 = await ev(`Math.round(${olN("ol:m:" + P_GA + ":첫 미션")}.getBoundingClientRect().top)`);
  ok(y1 >= -2 && y1 < 400, "그 칸이 화면 위쪽에: " + y1);
  /* 같은 주소에서 다시 누름 — 접고 아래로 내린 뒤 */
  await olFold("ol:m:" + P_GA + ":첫 미션");
  await ev(`window.scrollTo(0, 0), true`); await sleep(150);
  await myClick(hrefM); await sleep(150);
  ok(await hitFocus("ol:m:" + P_GA + ":첫 미션") && await ev(`!document.querySelector('.ol-tree .ol-p')`), "같은 주소 재클릭 — 다시 펼침 · 초점");
  /* L3 도 같은 길 — 접고 같은 주소 재클릭 */
  await myClick(hrefL("갑목표")); await sleep(100);
  await olFold("ol:l3:갑목표");
  await myClick(hrefL("갑목표")); await sleep(150);
  ok(await hitFocus("ol:l3:갑목표"), "L3 같은 주소 재클릭");
  /* 뒤로 갔다 앞으로(다시 들어옴)도 펼침 */
  await olFold("ol:l3:갑목표");
  await ev(`history.back(), true`); await waitFor(`location.hash === ${JSON.stringify(hrefM)}`, 3000, "뒤로");
  await ev(`history.forward(), true`); await waitFor(`location.hash === ${JSON.stringify(hrefL("갑목표"))}`, 3000, "앞으로"); await sleep(300);
  ok(await olIsOpen("ol:l3:갑목표"), "앞으로 다시 들어오면 펼침");
  /* 태스크 바로가기 — 줄 닫고 오늘 탭 다녀오기 · 같은 주소 재클릭 */
  await myClick(hrefT);
  await waitFor(`document.querySelector('.tk.tk-c.open[data-k=${JSON.stringify(KEY_A)}]')`, 4000, "태스크 줄 열림");
  await ev(`(() => { const h = document.querySelector('.tk.tk-c.open[data-k=${JSON.stringify(KEY_A)}] .tk-h'); if (h) h.click(); return !!h; })()`); await sleep(150);
  ok(!(await ev(`!!document.querySelector('.tk.tk-c.open[data-k=${JSON.stringify(KEY_A)}]')`)), "줄 닫힘");
  await myClick(hrefT); await sleep(150);
  ok(await ev(`!!document.querySelector('.tk.tk-c.open[data-k=${JSON.stringify(KEY_A)}]')`), "태스크 같은 주소 재클릭 — 다시 열림");
  await ev(`(() => { const h = document.querySelector('.tk.tk-c.open[data-k=${JSON.stringify(KEY_A)}] .tk-h'); if (h) h.click(); return !!h; })()`); await sleep(150);
  await click('#tab-rec'); await waitFor(`location.hash.startsWith("#today")`, 3000, "오늘 탭"); await sleep(200);
  await myClick(hrefT); await sleep(200);
  ok(await ev(`!!document.querySelector('.tk.tk-c.open[data-k=${JSON.stringify(KEY_A)}]')`), "태스크 오늘 탭 다녀온 뒤 — 다시 열림");
  await myTeardown();
});

await test(39, "단계별 보기 「📅 오늘에 추가」 거르기 범위 — 중요도 C 로 거르면 C 만 · 모두 고르기 수 · 숨긴 수 · 거르기 밖도 보기 · 빈 상태 · 담기도 그 범위", async () => {
  await olSetup();
  ok((await dayItems()).length === 0, "시작할 때 오늘 계획이 비어 있지 않음");
  await click(`.ol-quick [data-g="pr"][data-v="C"]`); await sleep(250);
  ok(await olAct("ol:l3:갑목표", "daypkopen"), "C 로 거른 L3 칸에 오늘에 추가 없음");
  await waitFor(`document.querySelector('#dpk .dpk-i')`, 4000, "L3 고르기 칸");
  ok((await dpkItems()).join("|") === "광고 세트 만들기", "C 만 보임: " + (await dpkItems()).join("|"));
  const t1 = await ev(`({ all: document.querySelector('#dpk [data-act="daypkall"][data-v="on"]').textContent, flt: (document.querySelector('#dpk .dpk-flt') || {}).textContent || "", grp: [...document.querySelectorAll('#dpk .dpk-m-h')].map(b => b.textContent) })`);
  ok(/모두 \(1\)/.test(t1.all) && /중요도 C/.test(t1.flt) && /2개는 숨김/.test(t1.flt), "모두 고르기 수 · 숨긴 수: " + JSON.stringify(t1));
  await click('#dpk [data-act="daypkall"][data-v="on"]');
  ok((await dpkItems()).join("|") === "광고 세트 만들기✓" && /1개 오늘에 담기/.test(await text('#dpk [data-act="daypkgo"]')) && /1개/.test(await text('#dpk .dpk-n')), "모두 = C 하나: " + (await text('#dpk .dpk-n')));
  /* 거르기 밖도 보기 — 고른 것 그대로, 다시 좁히면 밖에서 고른 것은 빠짐 */
  await click('#dpk [data-act="daypkwide"][data-v="on"]');
  ok((await dpkItems()).join("|") === "강의 실습 마치기 Part 3|광고 세트 만들기✓|하위 일 하나" && /밖의 일 2개도 보여요/.test(await text('#dpk .dpk-flt')) && await ev(`document.activeElement.getAttribute('data-act') === "daypkwide"`), "넓혀 보기: " + (await dpkItems()).join("|"));
  await click(`#dpk [data-act="daypksel"][data-k="하위 일 하나"]`);
  ok(/2개 오늘에 담기/.test(await text('#dpk [data-act="daypkgo"]')), "밖에서도 고를 수 있음");
  await click('#dpk [data-act="daypkwide"][data-v="off"]');
  ok((await dpkItems()).join("|") === "광고 세트 만들기✓" && /1개 오늘에 담기/.test(await text('#dpk [data-act="daypkgo"]')), "다시 좁히면 밖에서 고른 것은 빠짐");
  await click('#dpk [data-act="daypkgo"]');
  await waitFor(`(window.__fakeDocs()["day/${TODAY}"] || { data: { items: [] } }).data.items.length === 1`, 5000, "오늘에 하나");
  ok((await dayItems())[0].task === KEY_C, "담긴 것이 C 하나: " + JSON.stringify((await dayItems()).map(x => x.task)));
  /* 빈 상태 — 상태 「끝」으로 거른 미션: 끝 일만 보여 고를 진행 · 다음이 없음 */
  await click('.ol-fnow [data-act="olfclear"]'); await sleep(150); await click(`.ol-side [data-g="st"][data-v="done"]`); await sleep(250);
  await olOpen("ol:m:" + P_GA + ":첫 미션");
  ok(await olAct("ol:m:" + P_GA + ":첫 미션", "daypkopen"), "끝으로 거른 미션 칸에 오늘에 추가 없음");
  await waitFor(`document.getElementById('dpk')`, 3000, "미션 고르기");
  const e1 = await ev(`({ items: document.querySelectorAll('#dpk .dpk-i').length, flt: (document.querySelector('#dpk .dpk-flt') || {}).textContent || "", all: !!document.querySelector('#dpk [data-act="daypkall"]'), go: document.querySelector('#dpk [data-act="daypkgo"]').disabled, skip: (document.querySelector('#dpk .dpk-skip') || {}).textContent || "" })`);
  ok(e1.items === 0 && /상태 끝/.test(e1.flt) && /맞는 진행 · 다음 태스크가 없어요/.test(e1.flt) && /밖에 1개/.test(e1.flt) && !e1.all && e1.go && /끝 1/.test(e1.skip), "빈 상태: " + JSON.stringify(e1));
  await click('#dpk [data-act="daypkwide"][data-v="on"]');
  ok((await dpkItems()).join("|") === "강의 실습 마치기 Part 3", "빈 상태에서 넓혀 보기: " + (await dpkItems()).join("|"));
  await click('#dpk [data-act="daypkno"]'); await sleep(150);
  /* 거르기 없이 열면 예전 그대로(숨김 줄 없음) */
  await click('.ol-fnow [data-act="olfclear"]'); await sleep(200);
  await olAct("ol:l3:갑목표", "daypkopen"); await waitFor(`document.querySelector('#dpk .dpk-i')`, 3000, "거르기 없음");
  ok(!(await ev(`!!document.querySelector('#dpk .dpk-flt')`)) && (await dpkItems()).length === 3, "거르기 없을 땐 숨김 없음: " + (await dpkItems()).join("|"));
  /* 폰 390 — 숨김 줄 · 단추 44px · 넘침 없음 */
  await click('#dpk [data-act="daypkno"]'); await sleep(100);
  await size(390, 844, true); await home("#work", false); await click(`.ol-quick [data-g="pr"][data-v="C"]`); await sleep(200);
  await olAct("ol:l3:갑목표", "daypkopen"); await waitFor(`document.querySelector('#dpk .dpk-flt')`, 3000, "폰 고르기");
  const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#dpk button')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.slice(0, 16)) })`);
  ok(pm.over <= 0 && !pm.small.length, "폰 390: " + JSON.stringify(pm));
  await shot("39-pick-filter-390");
  await click('#dpk [data-act="daypkno"]'); await click('.ol-fnow [data-act="olfclear"]');
  await myTeardown();
});

await test(40, "L1 → L2 역할 → L3 프로젝트 → 미션 → 태스크 한 열(2026-12-20 정정) — L1 카드 · L2 차례 · L3 없는 L2 · L2 미정 · 돕는 역할 · 허브 층 없음(미션 꼬리표) · 열린 일 없는 허브 링크 · 태스크 없는 미션 · 「미션 없이」는 미션 수 밖 · 폰 첫 화면에 L3 · 거르기 · 멈춘 칸은 뒤", async () => {
  const base = olSnap(), hub = (l3) => ({ l3, st: "진행", arch: "", due: "", goal: "", mis: "" });
  const snap = { ...base, l3: { ...base.l3, l1: "가상 인생 한 문장", list: [{ key: "갑목표", goal: "갑 목표 글", role: "② 역할 둘 (+ ③ 역할 셋)" }, { key: "을목표", goal: "을 목표 글", role: "③ 역할 셋" }, { key: "병목표", goal: "", role: "번호 없음" }],
    l2: [{ no: 1, name: "역할 하나", def: "정의 하나" }, { no: 2, name: "역할 둘", def: "정의 둘" }, { no: 3, name: "역할 셋", def: "정의 셋" }], hubs: { ...base.l3.hubs, "빈 허브": hub("을목표"), "미션만 허브": { ...hub("을목표"), mis: "## 미션\n### 빈 미션 하나\n### 빈 미션 둘" } } } };
  await home("#work");
  await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(snap)}), window.__fakeRemoteSet("proj/p1", ${JSON.stringify(olP1())}), true)`);
  await waitFor(`document.querySelector('.ol-l1') && ${olN("ol:m:" + P_GA + ":첫 미션")}`, 6000, "L1 · 미션 칸");
  const m = await ev(`(() => {
    const tree = document.querySelector('.ol-tree'), l2 = [...tree.querySelectorAll(':scope > .ol-l2')];
    return { first: tree.firstElementChild.className, l1: tree.querySelector('.ol-l1').textContent,
      l2: l2.map(x => x.querySelector('.ol-l2h b').textContent), l2l3: l2.map(x => [...x.querySelectorAll('.ol-l3 > .fhead')].map(b => b.dataset.k.slice(6)).join(",")),
      none1: /이번 분기 L3 프로젝트 없음/.test(l2[0].textContent), gapHead: ${olN("ol:l3:갑목표")}.querySelector(':scope > .fhead').textContent,
      hubLv: tree.querySelectorAll('.ol-p').length, mis: ${olN("ol:m:" + P_GA + ":첫 미션")}.querySelector(':scope > .fhead').textContent, misOpen: ${olN("ol:m:" + P_GA + ":첫 미션")}.classList.contains('open'),
      idle: [...${olN("ol:l3:을목표")}.querySelectorAll('.ol-ilink')].map(a => a.textContent + "|" + a.getAttribute('href')), sideAfter: !!tree.closest('.ol-main') && document.querySelector('.ol-main').nextElementSibling === document.querySelector('.ol-side') };
  })()`);
  ok(/ol-l1/.test(m.first) && /가상 인생 한 문장/.test(m.l1) && /가상 분기/.test(m.l1), "L1 카드가 맨 위: " + JSON.stringify([m.first, m.l1]));
  ok(m.l2.join("|") === "① 역할 하나|② 역할 둘|③ 역할 셋|L2 미정" && m.l2l3.join("|") === "|갑목표|을목표|병목표" && m.none1, "L2 차례 · L3 자리(첫 번호) · 번호 없으면 L2 미정: " + JSON.stringify([m.l2, m.l2l3]));
  ok(/L3 프로젝트/.test(m.gapHead) && /돕는 역할 L2 ③ 역할 셋/.test(m.gapHead) && !/갑 목표 글/.test(m.gapHead), "L3 머리(층 이름 · 돕는 역할): " + m.gapHead);
  ok(m.hubLv === 0 && /미션/.test(m.mis) && /🎯 첫 미션/.test(m.mis) && m.mis.includes("📁 " + P_GA) && m.misOpen, "허브는 층이 아니라 미션 꼬리표 · 열린 일 있는 미션은 펼침: " + JSON.stringify([m.hubLv, m.mis, m.misOpen]));
  ok(m.idle.length === 1 && /빈 허브/.test(m.idle[0]) && /태스크 없음/.test(m.idle[0]) && m.idle[0].endsWith("|#work/p/" + encodeURIComponent("빈 허브")), "열린 일 없는 허브 링크: " + m.idle);
  ok(m.sideAfter, "거르기 칸이 줄기 뒤가 아님");
  /* 태스크 없는 확정 미션 — 기본 계층에 제목 + 「태스크 없음」(허브 미션 차례) · 「미션 없이」 칸은 「미션」 이름표 · 미션 수에서 빠짐(2026-12-20 정정) */
  const e = await ev(`(() => {
    const L = ${olN("ol:l3:을목표")}, G = ${olN("ol:l3:갑목표")}, cnt = (n) => +((n.querySelector(':scope > .fhead .pill') || {}).textContent || "x").replace(/\\D/g, "");
    const named = (n) => [...n.querySelectorAll('.ol-m:not(.ol-amis) > .fhead')].filter(b => !b.dataset.k.endsWith(":__none")).length + n.querySelectorAll('.ol-mrow').length;
    const none = document.querySelector('.ol-tree .ol-mnone:not(.ol-solo):not(.ol-misc)');
    return { empty: [...L.querySelectorAll('.ol-mempty')].map(x => x.textContent + "|" + x.querySelector('a').getAttribute('href')), idle: [...L.querySelectorAll('.ol-ilink')].map(a => a.textContent),
      lCnt: cnt(L), lNamed: named(L), gCnt: cnt(G), gNamed: named(G), none: none ? none.querySelector(':scope > .fhead').textContent : null, noneLv: none ? !!none.querySelector(':scope > .fhead .ol-lv') : null };
  })()`);
  ok(e.empty.length === 2 && /🎯 빈 미션 하나/.test(e.empty[0]) && /🎯 빈 미션 둘/.test(e.empty[1]) && e.empty.every(x => /미션/.test(x) && /태스크 없음/.test(x) && /📁 미션만 허브/.test(x) && x.endsWith("|#work/p/" + encodeURIComponent("미션만 허브"))) && !e.idle.some(x => /미션만 허브/.test(x)),
    "태스크 없는 미션이 제목 + 태스크 없음으로 보여야 함: " + JSON.stringify(e));
  ok(e.lCnt === e.lNamed && e.lNamed >= 2 && e.gCnt === e.gNamed, "L3 머리 미션 수 = 이름 있는 미션(빈 미션 포함 · 미션 없이 칸 빼고): " + JSON.stringify(e));
  ok(e.none && /미션 없이/.test(e.none) && !e.noneLv, "「미션 없이」 칸에 「미션」 층 이름표가 없어야 함: " + JSON.stringify(e));
  await ev(`(document.querySelector('.ol-chips [data-g="st"][data-v="all"]').click(), true)`); await sleep(250);
  ok(await ev(`!document.querySelector('.ol-mrow')`), "거르기를 걸면 빈 미션 줄은 숨어야 함");
  await ev(`(document.querySelector('[data-act="olfclear"]').click(), true)`); await sleep(250);
  await home("#work/m/" + encodeURIComponent("미션만 허브") + "/" + encodeURIComponent("빈 미션 둘"), false);
  await sleep(300);
  ok(await ev(`(() => { const x = [...document.querySelectorAll('.ol-mempty')].find(n => /빈 미션 둘/.test(n.textContent)); if (!x) return false; const r = x.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight && !/못 찾았어요/.test(document.querySelector('.ol-main').textContent); })()`), "빈 미션 바로가기 주소로 그 줄에 가야 함");
  /* 허브 자세히 — 이 허브가 속한 L3 프로젝트 · 허브라는 말 */
  await home("#work/p/" + encodeURIComponent(P_GA), false);
  ok(await ev(`/이 허브가 속한 L3 프로젝트/.test(document.querySelector('.l3line').textContent) && /🧭 갑목표/.test(document.querySelector('.l3line').textContent) && /이 허브 묻기/.test(document.getElementById('app').textContent)`), "허브 자세히 맥락 줄");
  /* 폰 390 · 320 — 첫 화면에 L3 프로젝트가 보임(멈춘 칸 · 거르기가 앞을 막지 않음) · 넘침 0 · 44px.
     2026-12-27 동욱 「A, B, C, D와 프로젝트 … 누르면 그에 맞게 뜰 수 있는 칸」으로 맨 위 📌 바로 보기(프로젝트 칸 = L3)가 생겨, 첫 화면의 L3 는 그 프로젝트 칸이고 줄기의 L3 칸 머리는 한 화면 안쪽 아래(43번이 바로 보기를 잼) */
  for (const w of [390, 320]) {
    await size(w, 844, true); await home("#work", false); await waitFor(`document.querySelector('.ol-l1')`, 5000, "폰 단계별 보기");
    const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, l3Top: Math.round(document.querySelector('.ol-l3 > .fhead').getBoundingClientRect().top), vh: innerHeight, pcBottom: Math.round(document.querySelector('.ol-pc[data-v="갑목표"]').getBoundingClientRect().bottom),
      stallBelow: !document.getElementById('work-stall') || document.getElementById('work-stall').getBoundingClientRect().top > document.querySelector('.ol-tree').getBoundingClientRect().bottom - 1,
      small: [...document.querySelectorAll('.ol-n > .fhead, .ol-acts .btn, .ol-ilink, .ol-chips .chip')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.className + ":" + Math.round(b.getBoundingClientRect().height)) })`);
    ok(pm.over <= 0 && pm.pcBottom < pm.vh && pm.l3Top < pm.vh * 1.6 && pm.stallBelow && !pm.small.length, w + "px 첫 화면 · 넘침 · 44px: " + JSON.stringify(pm));
    /* 폰 바로 가기(미션 · 빈 미션 · 멈춘 칸) — 위 고정 이동 단추(.anav-line · #hm-top)가 간 칸 머리를 가리지 않음 */
    for (const [hash, sel] of [["#work/m/" + encodeURIComponent(P_GA) + "/" + encodeURIComponent("둘째 미션"), `${olN("ol:m:" + P_GA + ":둘째 미션")}`], ["#work/m/" + encodeURIComponent("미션만 허브") + "/" + encodeURIComponent("빈 미션 둘"), `[...document.querySelectorAll('.ol-mempty')].find(n => /빈 미션 둘/.test(n.textContent))`], ["#work/tree", `document.getElementById('work-stall')`]]) {
      await home(hash, false); await sleep(400);
      const c = await ev(`(() => { const t = ${sel}; if (!t) return null; const cov = [...document.querySelectorAll('.anav-line, #hm-top')].filter(e => getComputedStyle(e).position !== 'static').map(e => e.getBoundingClientRect().bottom); const r = t.getBoundingClientRect(); return { top: Math.round(r.top), cover: Math.round(Math.max(0, ...cov)) }; })()`);
      ok(c && c.top >= c.cover - 1 && c.top < 844 / 2, w + "px " + hash + " 바로 가기 칸 머리가 위 고정 단추에 가림: " + JSON.stringify(c));
    }
    if (w === 390) await shot("40-l1-l3-390");
  }
  await size(1280, 900); await home("#work", false);
  ok(await ev(`document.querySelector('.ol-side').getBoundingClientRect().left < document.querySelector('.ol-tree').getBoundingClientRect().left`), "PC 에선 거르기가 왼쪽 그대로");
  await shot("40-l1-l3-pc");
  await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(SEED["snapshot/main"])}), window.__fakeRemoteSet("proj/p1", ${JSON.stringify(SEED["proj/p1"])}), true)`);
});

await test(41, "라이브 검수 — 목록에 없는 링크 미션은 완료 · 보관 기록 · 미확인으로(빈 미션 아님) · 보관한 미션은 「미션 없이」와 따로 이름과 함께 · 미션 수 밖 · 오늘에 추가 범위 · 허브 자세히 · 폰", async () => {
  const H = "라 허브", base = olSnap();
  const mis = "## 미션\n### 닫힌 미션\n- [[T-닫힌 일]]\n### 보관 기록 미션\n- [[T-옛 일 하나]]\n- [[T-옛 일 둘]]\n### 모르는 미션\n- [[T-어디에도 없는 일]]\n### 빈 미션 넷\n### 열린 미션\n- [[T-열린 미션 일]]";
  const amis = "## 보관한 미션\n### 옛 도구 미션 — 2026-12-20 보관\n- [[T-보관미션 일]] — 보류\n- [[T-보관미션 할일]]";
  const hubR = (more) => ({ l3: "을목표", st: "진행", arch: "", due: "", goal: "", mis, amis, mc: { "닫힌 미션": { d: 1 }, "보관 기록 미션": { a: 2 } }, ...(more || {}) });
  const tk = (title, status) => ({ title: "T-" + title, project: H, status, due: "", done: 0, total: 0, next: "" });
  const snapOf = (hub) => ({ ...base, tasks: [...base.tasks, tk("열린 미션 일", "할일"), tk("보관미션 일", "보류"), tk("보관미션 할일", "할일"), tk("그냥 일", "할일")], l3: { ...base.l3, hubs: { ...base.l3.hubs, [H]: hub } } });
  const p1 = { ...olP1(), body: olP1().body + "## 보관한 미션\n### 가 옛 미션 — 2026-12-20 보관\n- [[T-끝난 일 둘]]\n" };
  await home("#work");
  await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(snapOf(hubR()))}), window.__fakeRemoteSet("proj/p1", ${JSON.stringify(p1)}), true)`);
  await waitFor(`${olN("ol:m:" + H + ":열린 미션")}`, 6000, "라 허브 미션 칸");
  const rows = () => ev(`[...${olN("ol:l3:을목표")}.querySelectorAll('.ol-mrow')].map(x => ({ cls: x.className.replace(/\\s+/g, " "), t: x.textContent }))`);
  const r = await rows(), by = (n) => r.find(x => x.t.includes("🎯 " + n));
  ok(r.length === 4, "링크만 있거나 빈 미션 줄 넷: " + JSON.stringify(r));
  ok(/ol-mshut/.test(by("닫힌 미션").cls) && /완료 1개/.test(by("닫힌 미션").t) && /열린 일 없음/.test(by("닫힌 미션").t) && !/태스크 없음/.test(by("닫힌 미션").t), "완료만 있는 미션은 빈 미션이 아님: " + JSON.stringify(by("닫힌 미션")));
  ok(/ol-mshut/.test(by("보관 기록 미션").cls) && /보관 기록만 2개/.test(by("보관 기록 미션").t) && !/태스크 없음/.test(by("보관 기록 미션").t), "보관 기록만: " + JSON.stringify(by("보관 기록 미션")));
  ok(/ol-munk/.test(by("모르는 미션").cls) && /미확인 1개/.test(by("모르는 미션").t) && !/태스크 없음/.test(by("모르는 미션").t), "확증 없는 링크는 미확인: " + JSON.stringify(by("모르는 미션")));
  ok(/ol-mempty/.test(by("빈 미션 넷").cls) && /태스크 없음/.test(by("빈 미션 넷").t), "링크가 아예 없는 미션만 태스크 없음: " + JSON.stringify(by("빈 미션 넷")));
  const g = await ev(`(() => {
    const L = ${olN("ol:l3:을목표")}, am = ${olN("ol:m:" + H + ":__arch:옛 도구 미션")}, none = ${olN("ol:m:" + H + ":__none")};
    const rowsOf = (n) => n ? [...n.querySelectorAll('.tk-t')].map(x => x.textContent) : null;
    const named = [...L.querySelectorAll('.ol-m:not(.ol-amis) > .fhead')].filter(b => !b.dataset.k.endsWith(":__none")).length + L.querySelectorAll('.ol-mrow').length;
    const order = [...L.querySelectorAll('.ol-m')].filter(n => n.querySelector('.ol-hub, .ol-tags') && n.textContent.includes("📁 ${H}")).map(n => (n.querySelector(':scope > .fhead .ol-name') || n.querySelector('.ol-name')).textContent);
    return { am: am ? { cls: am.className, head: am.querySelector(':scope > .fhead').textContent, rows: rowsOf(am), my: !!am.querySelector(':scope > .fbody .ol-acts .my-b'), note: (am.querySelector('.ol-note') || {}).textContent || "" } : null,
      none: none ? { head: none.querySelector(':scope > .fhead').textContent, rows: rowsOf(none) } : null, cnt: +(L.querySelector(':scope > .fhead .pill').textContent.replace(/\\D/g, "")), named, order };
  })()`);
  ok(g.am && /ol-amis/.test(g.am.cls) && /보관한 미션/.test(g.am.head) && /🗄 옛 도구 미션/.test(g.am.head) && !/2026-12-20 보관/.test(g.am.head) && g.am.rows.join("|") === "보관미션 할일" && !g.am.my && /미션 수에는 안 세요/.test(g.am.note), "보관한 미션 칸(이름 · 태스크 · 내 바로가기 없음): " + JSON.stringify(g.am));
  ok(g.none && /미션 없이/.test(g.none.head) && g.none.rows.join("|") === "그냥 일", "「미션 없이」엔 진짜 미지정만: " + JSON.stringify(g.none));
  ok(g.cnt === 5 && g.named === 5, "L3 머리 미션 수 = 다섯(보관한 미션 · 미션 없이 빼고 · 링크만 있는 미션 넣고): " + JSON.stringify([g.cnt, g.named]));
  ok(g.order.join("|") === "🎯 닫힌 미션|🎯 보관 기록 미션|🎯 모르는 미션|🎯 빈 미션 넷|🎯 열린 미션|🗄 옛 도구 미션|📎 미션 없이 하는 일", "차례 — 미션(허브 차례) › 보관한 미션 › 미션 없이: " + g.order.join("|"));
  /* 오늘에 추가 — 「미션 없이」 범위엔 보관 미션 일이 안 섞이고, 보관 미션 칸은 그 칸 일만 */
  ok(await olAct("ol:m:" + H + ":__none", "daypkopen"), "미션 없이 칸 오늘에 추가");
  await waitFor(`document.querySelector('#dpk .dpk-i')`, 3000, "고르기");
  ok((await dpkItems()).join("|") === "그냥 일", "미션 없이 고르기 범위: " + (await dpkItems()).join("|"));
  await click('#dpk [data-act="daypkno"]'); await sleep(150);
  ok(await olAct("ol:m:" + H + ":__arch:옛 도구 미션", "daypkopen"), "보관 미션 칸 오늘에 추가");
  await waitFor(`document.querySelector('#dpk .dpk-i')`, 3000, "보관 미션 고르기");
  ok((await dpkItems()).join("|") === "보관미션 할일", "보관 미션 고르기 범위(보류 빼고): " + (await dpkItems()).join("|"));
  await click('#dpk [data-act="daypkno"]'); await sleep(150);
  /* 허브 자세히(미션별 보기)도 같은 묶음 — 프로젝트 문서 본문의 보관한 미션도(가 허브: 끝난 일 둘) */
  await home("#work/p/" + encodeURIComponent(H), false);
  await waitFor(`document.querySelector('.tkm')`, 4000, "허브 자세히 미션 칸");
  const d = await ev(`[...document.querySelectorAll('.tkm')].map(f => f.querySelector('.fhead').dataset.k + "=" + [...f.querySelectorAll('.tk-t')].map(x => x.textContent).join(","))`);
  ok(d.includes("tkm:" + H + ":__arch:옛 도구 미션=보관미션 할일,보관미션 일") && d.includes("tkm:" + H + ":__none=그냥 일"), "허브 자세히 보관 미션 · 미션 없이: " + JSON.stringify(d));
  ok(await ev(`/🗄 보관한 미션 · 옛 도구 미션/.test(document.getElementById('app').textContent)`), "허브 자세히 보관 미션 이름");
  await home("#work/p/" + encodeURIComponent(P_GA), false);
  await waitFor(`document.querySelector('.tkm')`, 4000, "가 허브 미션 칸");
  ok(await ev(`!![...document.querySelectorAll('.tkm > .fhead')].find(b => b.dataset.k === ${JSON.stringify("tkm:" + P_GA + ":__arch:가 옛 미션")})`), "프로젝트 문서 본문의 「## 보관한 미션」도 따로 묶임");
  /* 맥 수(mc)가 아직 없으면(옛 동기화) — 링크가 있는 미션은 「태스크 없음」이 아니라 「미확인」 */
  await home("#work", false);
  await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(snapOf(hubR({ mc: undefined })))}), true)`);
  await waitFor(`!/완료 1개/.test(${olN("ol:l3:을목표")}.textContent)`, 5000, "mc 없는 자료");
  const r2 = await rows();
  ok(r2.filter(x => /ol-munk/.test(x.cls)).length === 3 && r2.filter(x => /태스크 없음/.test(x.t)).length === 1 && /미확인 2개/.test(r2.find(x => x.t.includes("보관 기록 미션")).t), "맥 수 없으면 미확인: " + JSON.stringify(r2));
  /* 폰 390 — 줄 넘침 · 가림 없음 */
  await size(390, 844, true); await home("#work", false); await waitFor(`${olN("ol:m:" + H + ":열린 미션")}`, 5000, "폰");
  const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('.ol-mrow')].filter(x => x.getBoundingClientRect().right > innerWidth + 0.5).length })`);
  ok(pm.over <= 0 && !pm.wide, "폰 390 넘침: " + JSON.stringify(pm));
  await shot("41-mission-rows-390");
  await size(1280, 900);
  await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(SEED["snapshot/main"])}), window.__fakeRemoteSet("proj/p1", ${JSON.stringify(SEED["proj/p1"])}), true)`);});

/* 42 운동 루틴 먼저 정하기 + 1kg (2026-12-21 동욱 「운동할때 운동 루틴 먼저정하고 하는것도 좋은 거같아 그리고 kg홀수는 안되는데 그것도 바꾸고」) — 꾸민 자료만(가짜 서버) */
const wo = (sel) => `#row-workout ${sel}`;
const woClick = async (sel, what) => ok(await click(wo(sel)), "단추 없음 · " + (what || sel));
const woDay = async () => (await doc("checks/" + TODAY)) || {};
const woLog = async () => (((await woDay()).notes || {}).workout || {}).log || [];
const woType = (id, v) => ev(`(() => { const i = document.getElementById(${JSON.stringify(id)}); if (!i) return false; i.focus(); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const woVis = `${VIS}(document.querySelector('#row-workout #wo-plan'))`;
async function woOpen(fresh = true) { await home("#today/routine", fresh); if (!(await ev(woVis))) await click('#row-workout [data-act="openrow"]'); await waitFor(woVis, 4000, "운동 칸 · 루틴 칸이 보임"); }
await test(42, "운동 루틴 먼저 정하기(고르기 · 차례 · 목표 세트 · 저장 · 고치기 · 지우기 · 되돌리기 · 취소 · 시작 · 다음 운동) + 중량 1kg(1 · 3 · 15 · 17 · 맨몸 · 소수 · 구간 ±2 그대로) · 새로고침 · 실패 · 서버 읽기 전 · 폰", async () => {
  await woOpen();
  /* 처음 — 계획 없음 · 루틴 칸이 기록 칸 위 · 바로 기록 길은 그대로 */
  const first = await ev(`({ order: !!(document.querySelector('#wo-plan').compareDocumentPosition(document.querySelector('#row-workout .wo-tabs')) & 4), txt: document.querySelector('#wo-plan').textContent, pick: !!document.querySelector('#row-workout [data-act="woex"][data-v="풀업"]') })`);
  ok(first.order && /오늘 할 운동 정하기/.test(first.txt) && /바로 기록/.test(first.txt) && first.pick, "처음 루틴 칸: " + JSON.stringify(first));
  /* 정하기 → 취소(아무것도 안 바뀜) */
  await woClick('[data-act="wplnew"][data-v="today"]');
  await woClick('[data-act="wpltog"][data-v="풀업"]');
  await woClick('[data-act="wplcancel"]');
  ok(!(await woDay()).woPlan && /취소했어요/.test(await text('#wo-plan')), "취소했는데 계획이 생김");
  /* 다시 정하기 — 풀업 · 딥스 · 사레레 넣고, 딥스를 앞으로, 풀업 4세트, 루틴으로 저장, 오늘 계획으로 */
  await woClick('[data-act="wplnew"][data-v="today"]');
  for (const x of ["풀업", "딥스", "사레레"]) await woClick(`[data-act="wpltog"][data-v="${x}"]`, x);
  await woClick('[data-act="wplmove"][data-i="1"][data-v="-1"]', "딥스 앞으로");
  await woClick('[data-act="wplsets"][data-i="1"][data-v="1"]', "풀업 세트 더하기");
  await woClick('[data-act="wplsaveas"]');
  ok(/이름을 먼저/.test(await text('#wo-plan')) && !(await doc("marks/woplans")), "이름 없이 저장됨");
  ok(await woType("f-wpl-name", "풀 데이"), "이름 칸");
  await woClick('[data-act="wplsaveas"]');
  await waitFor(`((window.__fakeDocs()["marks/woplans"] || {}).data || {}).list`, 4000, "루틴 저장");
  const saved = (await doc("marks/woplans")).list;
  ok(saved.length === 1 && saved[0].name === "풀 데이" && JSON.stringify(saved[0].items) === JSON.stringify([{ ex: "딥스", sets: 3 }, { ex: "풀업", sets: 4 }, { ex: "사레레", sets: 3 }]), "저장한 루틴: " + JSON.stringify(saved));
  await woClick('[data-act="wplok"]');
  await waitFor(`(window.__fakeDocs()["checks/${TODAY}"].data || {}).woPlan`, 4000, "오늘 계획 저장");
  let day = await woDay();
  ok(JSON.stringify(day.woPlan.items) === JSON.stringify(saved[0].items) && day.woPlan.name === "풀 데이" && day.woPlan.startedAt === "", "오늘 계획: " + JSON.stringify(day.woPlan));
  ok(!(day.items || {}).workout && !((day.notes || {}).workout || {}).log, "계획만 정했는데 세트 · 완료가 생김: " + JSON.stringify(day.notes));
  /* 시작 — 시작 시각만 · 세트 없음 · 첫 운동(딥스)이 기록 칸에 골라짐 → 되돌리기 → 다시 시작 */
  await woClick('[data-act="wplstart"]');
  await waitFor(`(window.__fakeDocs()["checks/${TODAY}"].data.woPlan || {}).startedAt`, 4000, "시작 시각");
  await waitFor(`/딥스/.test((document.getElementById('wo-cur') || {}).textContent || "")`, 3000, "시작하면 첫 운동 고름");
  day = await woDay();
  ok(!(day.items || {}).workout && !((day.notes || {}).workout || {}).log && /계획 0\/3세트/.test(await text('#wo-cur')), "시작만으로 세트 · 완료가 생김: " + JSON.stringify(day.notes));
  await woClick('[data-act="wplundo"]');
  await waitFor(`(window.__fakeDocs()["checks/${TODAY}"].data.woPlan || {}).startedAt === ""`, 4000, "시작 되돌리기");
  await woClick('[data-act="wplstart"]');
  await waitFor(`(window.__fakeDocs()["checks/${TODAY}"].data.woPlan || {}).startedAt`, 4000, "다시 시작");
  /* 1kg — 맨몸에서 +1 세 번 = 3kg, 딥스 세 세트(바로 기록 길) */
  await waitFor(`document.querySelector('#row-workout [data-act="wokg"][data-v="1"]')`, 3000, "1kg 단추");
  ok(!(await ev(`!!document.querySelector('#row-workout [data-act="wokg"][data-v="2"], #row-workout [data-act="wokg"][data-v="-2"]')`)), "2kg 단추가 남음");
  await woClick('[data-act="wokgset"][data-v="0"]');
  for (let k = 0; k < 3; k++) await woClick('[data-act="wokg"][data-v="1"]');
  ok(/^3kg$/.test((await text('#row-workout .wo-step .wo-val')).trim()), "3kg 표시: " + await text('#row-workout .wo-step .wo-val'));
  for (let k = 0; k < 3; k++) { await woClick('[data-act="woset"]'); await waitFor(`((window.__fakeDocs()["checks/${TODAY}"].data.notes || {}).workout || {}).log && window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log.length === ${k + 1}`, 4000, "딥스 " + (k + 1) + "세트"); }
  await waitFor(`/다음: 풀업/.test(document.querySelector('#wo-plan').textContent)`, 3000, "딥스 다 하면 다음은 풀업");
  ok(/3\/10/.test(await text('#wo-plan .wpl-m')), "진행 3/10: " + await text('#wo-plan .wpl-m'));
  /* 풀업 17 · 15 · 1kg */
  await woClick('[data-act="wplgo"][data-v="풀업"]');
  await waitFor(`/풀업/.test((document.getElementById('wo-cur') || {}).textContent || "")`, 3000, "풀업 고름");
  for (const [base, d] of [[16, 1], [16, -1], [0, 1]]) {
    await woClick(`[data-act="wokgset"][data-v="${base}"]`); await woClick(`[data-act="wokg"][data-v="${d}"]`);
    const n = (await woLog()).length; await woClick('[data-act="woset"]');
    await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log.length === ${n + 1}`, 4000, "풀업 세트 " + (base + d) + "kg");
  }
  let log = await woLog();
  ok(JSON.stringify(log.map(e => e.ex + ":" + e.kg)) === JSON.stringify(["딥스:3", "딥스:3", "딥스:3", "풀업:17", "풀업:15", "풀업:1"]), "기록한 무게: " + JSON.stringify(log));
  ok(/풀업 17kg 8/.test((await woDay()).notes.workout.sets) || /풀업 17kg/.test((await woDay()).notes.workout.sets), "글: " + (await woDay()).notes.workout.sets);
  /* 고치기 1kg — 17 → 18 → 17, 맨몸 1kg → 0 = 맨몸 */
  const pi = log.findIndex(e => e.kg === 17);
  await woClick(`[data-act="woedit"][data-i="${pi}"]`); await woClick('[data-act="woekg"][data-v="1"]');
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log[${pi}].kg === 18`, 4000, "고치기 +1kg");
  await woClick('[data-act="woekg"][data-v="-1"]');
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log[${pi}].kg === 17`, 4000, "고치기 −1kg");
  await woClick('[data-act="woeclose"]');
  /* 새로고침 — 계획 · 시작 · 실적 그대로, 날짜 다른 문서엔 계획 없음 */
  await P.send("Page.reload", {}); await waitFor(homeReady, 10000); await sleep(300);
  if (!(await ev(woVis))) await click('#row-workout [data-act="openrow"]');
  await waitFor(`${woVis} && document.querySelector('#row-workout #wo-plan .wpl-m')`, 4000, "새로고침 뒤 계획");
  const after = await ev(`({ m: document.querySelector('#wo-plan .wpl-m').textContent, pill: document.querySelector('#wo-plan .pill').textContent, next: document.querySelector('#wo-plan .wpl-row.next') && document.querySelector('#wo-plan .wpl-row.next').textContent })`);
  ok(/6\/10/.test(after.m) && /시작/.test(after.pill) && !/전/.test(after.pill) && /풀업/.test(after.next), "새로고침 뒤 진행: " + JSON.stringify(after));
  const yd = Object.keys(await ev(`window.__fakeDocs()`)).filter(k => k.startsWith("checks/") && k !== "checks/" + TODAY);
  for (const k of yd) ok(!(await doc(k)).woPlan, k + " 에 계획이 생김");
  /* 저장한 루틴 고치기 · 이름 겹침 · 지우기(한 번 더) · 되돌리기 */
  await woClick('[data-act="wplmore"]');
  const id = saved[0].id;
  await woClick(`[data-act="wpledit"][data-v="${id}"]`);
  await woClick('[data-act="wpldrop"][data-i="2"]', "사레레 빼기");
  await woClick('[data-act="wplsave"]');
  await waitFor(`(window.__fakeDocs()["marks/woplans"].data.list[0].items || []).length === 2`, 4000, "루틴 고치기 저장");
  ok((await woDay()).woPlan.items.length === 3, "루틴을 고쳤는데 오늘 계획이 바뀜");
  await woClick('[data-act="wplnew"][data-v="new"]'); await woClick('[data-act="wpltog"][data-v="스쿼트"]'); await woType("f-wpl-name", " 풀  데이 ");
  await woClick('[data-act="wplsave"]');
  ok(/이미 있어요/.test(await text('#wo-plan')) && (await doc("marks/woplans")).list.length === 1, "같은 이름 루틴이 저장됨");
  await woType("f-wpl-name", "하체 데이"); await woClick('[data-act="wplsave"]');
  await waitFor(`window.__fakeDocs()["marks/woplans"].data.list.length === 2`, 4000, "새 루틴");
  if (!(await ev(`!!document.querySelector('#row-workout [data-act="wpledit"][data-v="${id}"]')`))) await woClick('[data-act="wplmore"]');
  await woClick(`[data-act="wpledit"][data-v="${id}"]`);
  await woClick('[data-act="wpldel"]');
  ok((await doc("marks/woplans")).list.length === 2 && /한 번 더/.test(await text('#wo-plan')), "한 번 누르자 지워짐");
  await woClick('[data-act="wpldel"]');
  await waitFor(`window.__fakeDocs()["marks/woplans"].data.list.length === 1`, 4000, "루틴 지우기");
  ok((await woDay()).woPlan && (await woLog()).length === 6, "루틴을 지웠는데 오늘 계획 · 기록이 바뀜");
  await woClick('[data-act="wplundo"]');
  await waitFor(`window.__fakeDocs()["marks/woplans"].data.list.map(r => r.id)[0] === ${JSON.stringify(id)}`, 4000, "되돌리면 제자리");
  /* 저장 실패 — 목록 그대로 · 안내 · 고치던 칸 그대로 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "marks/woplans" })), true`);
  await woClick('[data-act="wplnew"][data-v="new"]'); await woClick('[data-act="wpltog"][data-v="풀업"]'); await woType("f-wpl-name", "실패할 루틴"); await woClick('[data-act="wplsave"]');
  await waitFor(`/저장하지 못했어요/.test(document.querySelector('#wo-plan').textContent)`, 4000, "실패 안내");
  ok((await doc("marks/woplans")).list.length === 2 && await ev(`document.getElementById('f-wpl-name').value === "실패할 루틴" && !/실패할 루틴/.test([...document.querySelectorAll('#wo-plan .wpl-use')].map(b => b.textContent).join())`), "실패 뒤 목록 · 고치던 칸");
  await ev(`localStorage.removeItem("__fail"), true`);
  await woClick('[data-act="wplcancel"]');
  /* 오늘 계획을 저장한 루틴으로 바꾸기 → 되돌리기 · 계획 지우기 → 되돌리기 (실적은 그대로) */
  const hid = (await doc("marks/woplans")).list.find(r => r.name === "하체 데이").id;
  if (!(await ev(`!!document.querySelector('#row-workout [data-act="wpluse"]')`))) await woClick('[data-act="wplmore"]');
  await woClick(`[data-act="wpluse"][data-v="${hid}"]`);
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.woPlan.name === "하체 데이"`, 4000, "루틴으로 바꾸기");
  ok(!!(await woDay()).woPlan.startedAt, "바꿨는데 시작 시각이 사라짐");
  await woClick('[data-act="wplundo"]');
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.woPlan.name === "풀 데이"`, 4000, "바꾸기 되돌리기");
  await woClick('[data-act="wplclear"]');
  await waitFor(`!window.__fakeDocs()["checks/${TODAY}"].data.woPlan`, 4000, "계획 지우기");
  ok((await woLog()).length === 6 && /바로 기록/.test(await text('#wo-plan')), "계획을 지웠는데 기록이 바뀜");
  await woClick('[data-act="wplundo"]');
  await waitFor(`(window.__fakeDocs()["checks/${TODAY}"].data.woPlan || {}).name === "풀 데이"`, 4000, "지우기 되돌리기");
  /* 구간 세트 — 구간 ±1kg, 구간 더하기는 ±2kg 그대로 · 소수 무게 고치기 */
  await woClick('[data-act="woex"][data-v="사레레"]'); await woClick('[data-act="womode"][data-v="run"]');
  await waitFor(`document.querySelector('#row-workout .wo-run')`, 3000, "구간 칸");
  ok(await ev(`!!document.querySelector('#row-workout [data-act="woradd"][data-v="2"]') && !!document.querySelector('#row-workout [data-act="woradd"][data-v="-2"]') && !document.querySelector('#row-workout [data-act="workg"][data-v="2"]')`), "구간 단추 모양");
  const k0 = await ev(`document.querySelector('#row-workout .wo-run .wo-val').textContent`);
  await woClick('[data-act="workg"][data-s="0"][data-v="1"]');
  const k1 = await ev(`document.querySelector('#row-workout .wo-run .wo-val').textContent`);
  ok(parseFloat(k1) === parseFloat(k0) + 1, "구간 +1kg: " + k0 + " → " + k1);
  await woClick('[data-act="womode"][data-v=""]');
  const dec = { ...(await woDay()) }; dec.notes.workout.log.push({ ex: "카프 레이즈", kg: 2.5, rep: 20, at: "07:00" }); dec.notes.workout.sets = await ev(`WOLOG.text(${JSON.stringify(dec.notes.workout.log)})`); dec.updatedAt = new Date().toISOString();
  await ev(`(window.__fakeRemoteSet(${JSON.stringify("checks/" + TODAY)}, ${JSON.stringify(dec)}), true)`); await sleep(400);
  const di = dec.notes.workout.log.length - 1;
  await woClick(`[data-act="woedit"][data-i="${di}"]`); await woClick('[data-act="woekg"][data-v="1"]');
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log[${di}].kg === 3.5`, 4000, "소수 2.5 → 3.5");
  await woClick('[data-act="woeclose"]');
  /* 폰 390 · 320 — 넘침 없음 · 누를 곳 44px */
  for (const w of [390, 320]) {
    await size(w, 844, true); await woOpen(false);
    await woClick('[data-act="wpledit"][data-v=""]');
    const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#wo-plan button, #wo-plan input')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => (b.dataset.act || b.id) + ":" + Math.round(b.getBoundingClientRect().width) + "x" + Math.round(b.getBoundingClientRect().height)), out: [...document.querySelectorAll('#wo-plan *')].filter(e => e.getBoundingClientRect().right > innerWidth + 0.5).length })`);
    ok(await ev(`[...document.querySelectorAll('#wo-plan button')].filter(${VIS}).length >= 10`), w + "px 고치기 칸 단추가 안 보임");
    ok(pm.over <= 0 && !pm.small.length && !pm.out, w + "px 고치기 칸: " + JSON.stringify(pm));
    if (w === 390 && SHOTS) { const toTop = `(scrollTo(0, scrollY + document.getElementById("wo-plan").getBoundingClientRect().top - 130), true)`; await ev(toTop); await sleep(400); await ev(toTop); await sleep(200); await shot("42-plan-edit-390"); }
    await woClick('[data-act="wplcancel"]');
    const pv = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#wo-plan button')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.dataset.act + ":" + Math.round(b.getBoundingClientRect().height)) })`);
    ok(pv.over <= 0 && !pv.small.length, w + "px 계획 칸: " + JSON.stringify(pv));
    if (w === 390 && SHOTS) { const toTop = `(scrollTo(0, scrollY + document.getElementById("wo-plan").getBoundingClientRect().top - 130), true)`; await ev(toTop); await sleep(400); await ev(toTop); await sleep(200); await shot("42-plan-view-390"); }
  }
  await size(1280, 900);
  /* 서버에서 읽기 전(받침 사본만) — 계획 · 루틴 쓰기 단추 꺼짐, 읽으면 켜짐 */
  await sleep(1800);   /* 받침 사본 저장(1.5초) */
  await ev(`localStorage.setItem("__lat", "2500"), true`);
  await P.send("Page.reload", {}); await waitFor(`document.querySelector('#app .head')`, 10000, "사본 화면");
  await waitFor(`document.querySelector('#row-workout [data-act="openrow"]')`, 4000, "운동 줄");
  if (!(await ev(woVis))) await click('#row-workout [data-act="openrow"]');
  await waitFor(woVis, 2000, "사본 루틴 칸");
  const cached = await ev(`({ on: [...document.querySelectorAll('#wo-plan [data-act="wplstart"], #wo-plan [data-act="wpledit"], #wo-plan [data-act="wplclear"], #wo-plan [data-act="wplgo"], #wo-plan [data-act="wplnew"]')].filter(b => !b.disabled).map(b => b.dataset.act), txt: document.querySelector('#wo-plan').textContent })`);
  ok(!cached.on.length, "서버에서 읽기 전에 쓰기 단추가 켜짐: " + JSON.stringify(cached));
  await ev(`localStorage.removeItem("__lat"), true`);
  await waitFor(`document.querySelector('#wo-plan [data-act="wpledit"]') && !document.querySelector('#wo-plan [data-act="wpledit"]').disabled`, 8000, "읽은 뒤 켜짐");
});

await test(43, "📌 바로 보기(2026-12-27) — 맨 위 중요도 칩 · 프로젝트 칸(각각 한 벌) · 그 L3 만 · 미션별 남은 일 · ✎ 중요도 바로 정하기 · 되돌리기 · 폰", async () => {
  await olSetup();
  const q = await ev(`({ order: document.getElementById('ol-quick').getBoundingClientRect().top < document.querySelector('.ol-tree').getBoundingClientRect().top,
    cards: [...document.querySelectorAll('.ol-quick .ol-pc')].map(b => b.dataset.v + (b.getAttribute('aria-pressed') === "true" ? "*" : "")),
    pr: ["all", "A", "B", "C", "D", "none"].map(v => [v, (document.querySelector('.ol-quick [data-g="pr"][data-v="' + v + '"] .num') || {}).textContent, document.querySelectorAll('.ol-grid [data-g="pr"][data-v="' + v + '"]').length]) })`);
  ok(q.order, "바로 보기가 줄기 위에 있지 않음");
  ok(q.cards.join("|") === ["*", "갑목표", "을목표", "__none"].join("|"), "프로젝트 칸(전체 · L3 차례 · L3 밖): " + q.cards.join("|"));
  ok(q.pr.every(x => x[1] && x[2] === 1), "중요도 선택은 한 벌만: " + JSON.stringify(q.pr));
  /* 중요도 C — 선택 표시 · 줄기는 C 만 · 칸 수는 「C 남은 일」 */
  await click('.ol-quick [data-g="pr"][data-v="C"]'); await sleep(250);
  const c = await ev(`({ side: document.querySelector('.ol-quick [data-g="pr"][data-v="C"]').getAttribute('aria-pressed'), rows: [...document.querySelectorAll('.ol-tree .tk-c')].map(r => r.dataset.k + ":" + ((r.querySelector('.tk-bits .pq-k') || {}).textContent || "")),
    lbl: document.querySelector('.ol-pc[data-v="갑목표"]').getAttribute('aria-label') })`);
  ok(c.side === "true" && c.rows.length && c.rows.every(x => /:C$/.test(x)) && c.rows.some(x => x.startsWith(KEY_C + ":")), "C 로 거른 줄기: " + JSON.stringify(c));
  ok(/C 남은 일 1개/.test(c.lbl), "프로젝트 칸 수 이름: " + c.lbl);
  /* 프로젝트 칸 갑목표 — 그 L3 만 · 미션별 남은 일 → 그 미션 칸 */
  await click('.ol-pc[data-v="갑목표"]'); await sleep(250);
  const g = await ev(`({ l3: [...document.querySelectorAll('.ol-l3 > .fhead')].map(b => b.dataset.k), count: document.querySelectorAll('.ol-grid [data-act="l3f"]').length, on: document.querySelector('.ol-pc[data-v="갑목표"]').getAttribute('aria-pressed'),
    ms: [...document.querySelectorAll('.ol-qms .ol-qm')].map(a => a.textContent.replace(/\\s+/g, " ").trim() + "@" + decodeURIComponent(a.getAttribute('href'))) })`);
  ok(g.l3.join("|") === "ol:l3:갑목표" && g.count === q.cards.length && g.on === "true", "갑목표만: " + JSON.stringify(g));
  ok(g.ms.length === 1 && /둘째 미션/.test(g.ms[0]) && /1 남음 · 끝 0\/1/.test(g.ms[0]) && g.ms[0].endsWith("@#work/m/" + P_GA + "/둘째 미션"), "미션별 남은 일: " + JSON.stringify(g.ms));
  await click('.ol-qms .ol-qm'); await sleep(450);
  ok(await ev(`location.hash === "#work/m/" + encodeURIComponent(${JSON.stringify(P_GA)}) + "/" + encodeURIComponent("둘째 미션") && ${olN("ol:m:" + P_GA + ":둘째 미션")}.classList.contains('open')`), "미션 줄을 누르면 그 미션 칸으로");
  await home("#work", false);
  await click('.ol-pc[data-v="갑목표"]'); await sleep(250);
  ok(await ev(`document.querySelector('.ol-pc[data-v=""]').getAttribute('aria-pressed') === "true" && !document.querySelector('.ol-qms')`), "같은 칸을 다시 누르면 전체로");
  /* ✎ 중요도 바로 정하기 — 열린 줄마다 A~D(끝난 줄엔 없음) · C 로 거른 채 B 로 바꾸면 그 줄이 빠지고 알림 · 되돌리기 */
  ok(!(await ev(`document.querySelector('.ol-tree .pq-mini')`)), "끈 채로 줄 단추가 보임");
  await click('.ol-quick [data-act="olpq"]'); await sleep(250);
  ok(await ev(`document.querySelector('.ol-quick [data-act="olpq"]').getAttribute('aria-pressed') === "true" && [...document.querySelectorAll('.ol-tree .tk-c')].every(r => !!r.querySelector('.pq-mini') === !r.classList.contains('st-done'))`), "켜면 열린 줄마다 A~D");
  await click(`.ol-tree .pq-mini [data-k="${KEY_C}"][data-v="B"]`);
  await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_C)}] === "B"`, 4000, "B 저장");
  await sleep(200);
  const m = await ev(`({ gone: ![...document.querySelectorAll('.ol-tree .tk-c')].some(r => r.dataset.k === ${JSON.stringify(KEY_C)}), msg: (document.querySelector('.ol-pqmsg') || {}).textContent || "" })`);
  ok(m.gone && /광고 세트 만들기/.test(m.msg) && /→ B/.test(m.msg) && /중요도 C/.test(m.msg) && /되돌리기/.test(m.msg), "거른 보기에서 빠짐 알림: " + JSON.stringify(m));
  await click('.ol-pqmsg [data-act="olpqundo"]');
  await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_C)}] === "C"`, 4000, "되돌리기 저장");
  await sleep(200);
  ok(await ev(`!document.querySelector('.ol-pqmsg') && [...document.querySelectorAll('.ol-tree .tk-c')].some(r => r.dataset.k === ${JSON.stringify(KEY_C)})`), "되돌리면 줄이 다시 보여야 함");
  /* 낡은 되돌리기 알림 — 저장이 실패해 되돌아가면 알림도 지움 · 다른 화면에서 같은 줄을 다시 바꾸면 알림이 남아 새 값을 덮지 않음 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "marks/prio" })), true`);
  await click(`.ol-tree .pq-mini [data-k="${KEY_C}"][data-v="B"]`);
  await waitFor(`/저장하지 못해 되돌렸어요/.test(document.getElementById("app").textContent)`, 4000, "실패 알림"); await sleep(150);
  await ev(`localStorage.removeItem("__fail"), true`);
  ok(await ev(`!document.querySelector('.ol-pqmsg') && [...document.querySelectorAll('.ol-tree .tk-c')].some(r => r.dataset.k === ${JSON.stringify(KEY_C)}) && window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_C)}] === "C"`), "저장 실패 뒤 낡은 알림이 남음");
  await click(`.ol-tree .pq-mini [data-k="${KEY_C}"][data-v="B"]`);
  await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_C)}] === "B" && !!document.querySelector('.ol-pqmsg [data-act="olpqundo"]')`, 4000, "B 저장 · 알림");
  await ev(`(location.hash = "#work/tasks", true)`); await waitFor(`document.querySelector('.tk-h[data-k="${KEY_C}"]')`, 4000, "태스크 보기"); await rowOn(KEY_C);
  await click(prioBtn(KEY_C, "D"));
  await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_C)}] === "D"`, 4000, "다른 화면에서 D"); await sleep(150);
  await ev(`(location.hash = "#work", true)`); await waitFor(`document.querySelector('.ol-quick')`, 4000, "단계별 보기로"); await sleep(150);
  ok(await ev(`!document.querySelector('.ol-pqmsg') && window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_C)}] === "D"`), "다른 화면에서 바꾼 뒤 낡은 되돌리기 알림이 남음");
  /* 거르기 없이 — 바꾸면 그 줄 표시만 바뀌고 알림 없음 · 같은 칸 다시 누르면 자동으로 */
  await click('.ol-quick [data-g="pr"][data-v="all"]'); await sleep(250);
  await click(`.ol-tree .pq-mini [data-k="${KEY_C}"][data-v="A"]`);
  await waitFor(`window.__fakeDocs()["marks/prio"].data.p[${JSON.stringify(KEY_C)}] === "A"`, 4000, "A 저장"); await sleep(200);
  ok(await ev(`!document.querySelector('.ol-pqmsg') && ([...document.querySelectorAll('.ol-tree .tk-c')].find(r => r.dataset.k === ${JSON.stringify(KEY_C)}).querySelector('.tk-bits .pq-k') || {}).textContent === "A"`), "거르기 없을 때 표시 · 알림");
  await click(`.ol-tree .pq-mini [data-k="${KEY_C}"][data-v="A"]`);
  await waitFor(`!(${JSON.stringify(KEY_C)} in window.__fakeDocs()["marks/prio"].data.p)`, 4000, "같은 칸 다시 → 자동");
  /* 폰 390 · 320 — 넘침 0 · 첫 화면에 프로젝트 칸 · 누르는 것 44px */
  for (const w of [390, 320]) {
    await size(w, 844, true); await home("#work", false); await waitFor(`document.querySelector('.ol-quick .ol-pc')`, 5000, "폰 바로 보기");
    await click('.ol-pc[data-v="갑목표"]'); await sleep(250); await ev(`scrollTo(0, 0), true`); await sleep(100);
    const pm = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, pc: Math.round(document.querySelector('.ol-pc[data-v="갑목표"]').getBoundingClientRect().bottom), vh: innerHeight,
      small: [...document.querySelectorAll('.ol-quick .chip, .ol-quick .ol-pc, .ol-quick .ol-qm, .ol-quick .ol-pqt, .ol-tree .pq-mini .pq-b')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => b.className + ":" + Math.round(b.getBoundingClientRect().width) + "x" + Math.round(b.getBoundingClientRect().height)),
      out: [...document.querySelectorAll('.ol-quick *')].filter(e => e.getBoundingClientRect().right > innerWidth + 0.5 && !e.closest('.ol-chips, .ol-pcs-row')).length })`);
    ok(pm.over <= 0 && pm.pc < pm.vh && !pm.small.length && !pm.out, w + "px 바로 보기: " + JSON.stringify(pm));
    if (w === 390) await shot("43-quick-390");
    await click('.ol-pc[data-v="갑목표"]'); await sleep(200);
    /* 끝 칸 — 줄을 옆으로 밀어 끝 칸(L3 밖)을 고르면 다시 그려도 그 칸 전체가 줄 안에 보임 · 화면 세로 · 주소 그대로 · 중요도를 바꿔 다시 그려도 그대로 */
    const endIn = `(() => { const row = document.querySelector('.ol-pcs-row'), e = document.querySelector('.ol-pc[data-v="__none"]'); if (!row || !e) return null; const a = row.getBoundingClientRect(), b = e.getBoundingClientRect();
      return { left: Math.round(row.scrollLeft), inRow: b.left >= a.left - 0.5 && b.right <= a.right + 0.5, on: e.getAttribute('aria-pressed'), y: Math.round(scrollY), hash: location.hash }; })()`;
    const y0 = await ev(`(() => { const row = document.querySelector('.ol-pcs-row'); row.scrollLeft = row.scrollWidth; return Math.round(scrollY); })()`);
    await ev(`(document.querySelector('.ol-pc[data-v="__none"]').click(), true)`); await sleep(250);
    const e1 = await ev(endIn);
    ok(e1 && e1.on === "true" && e1.inRow && e1.left > 0 && e1.y === y0 && e1.hash === "#work", w + "px 끝 칸 고른 뒤: " + JSON.stringify({ y0, e1 }));
    await click('.ol-quick [data-g="pr"][data-v="C"]'); await sleep(250);
    const y1 = await ev(`Math.round(scrollY)`), e2 = await ev(endIn);
    ok(e2 && e2.on === "true" && e2.inRow && e2.y === y1 && e2.hash === "#work", w + "px 중요도 바꾼 뒤 끝 칸: " + JSON.stringify(e2));
    await ev(`(document.querySelector('.ol-pcs-row').scrollLeft = 0, true)`); await click('.ol-quick [data-g="pr"][data-v="C"]'); await sleep(250);
    ok(await ev(`document.querySelector('.ol-pcs-row').scrollLeft === 0`), w + "px 고른 칸을 일부러 밀어 둔 자리를 다시 그려도 그대로");
    await ev(`(document.querySelector('.ol-pc[data-v="__none"]').click(), true)`); await sleep(200);
    ok(await ev(`document.querySelector('.ol-pc[data-v=""]').getAttribute('aria-pressed') === "true"`), w + "px 끝 칸 다시 누르면 전체로");
  }
  await size(1280, 900); await home("#work", false); await shot("43-quick-1280");
  await click('.ol-quick [data-act="olpq"]'); await sleep(150);
  await ev(`(window.__fakeRemoteSet("snapshot/main", ${JSON.stringify(SEED["snapshot/main"])}), window.__fakeRemoteSet("proj/p1", ${JSON.stringify(SEED["proj/p1"])}), window.__fakeRemoteSet("marks/prio", ${JSON.stringify(SEED["marks/prio"])}), true)`);
});
/* 44 🔢 바로 세기(2026-12-27 동욱 「운동 자세에서 가져와 … 루틴 즐겨찾기 … 오늘 할 루틴을 바꾸고 … 브레인 홈에서도 진행」 · 13:13 정정 「글 안써져 … 중량만 처음에 … 즐겨찾기를 부위별에서 바로 … 루틴에 이름」) — 꾸민 자료만(가짜 서버)
   ① 담기 탭(📥 내 루틴 · 🏋 부위별 운동 · ✍ 직접) · ★ 루틴 불러오기(원본 그대로 · 기록 0) · 부위별 칸 열 때만 큰 목록 · ★ 자세 담기 · 검색 · 오늘만 바꿈 · 루틴 이름으로 새 저장(같은 이름 거절 · 원본 보존) ·
   크게 세기(0부터 · 목표 횟수 없음) · 세트 완료 한 번(번호표) · 취소 두 번 누름 · 카운팅 습관 크게 세기 · ☆ 즐겨찾기(rtFav — 루틴 목록 그대로) · 오늘 루틴 줄 「🔢 크게 세기」 · 세션 칸 ps.go · 폰 390/320 */
await test(44, "바로 세기 — 담기 탭 · ★ 루틴 불러오기(원본 그대로 · 기록 0) · 부위별 ★ 자세 · 검색 · 오늘만 바꿈 · 루틴 이름 새 저장(원본 보존) · 0부터 세기 · 세트 완료 한 번 · 취소 · 습관 카운팅 · ☆ rtFav · 오늘 루틴에서 · 폰", async () => {
  await size(1280, 900); await home("#today/routine");
  const WPL = { list: [{ id: "fav1", name: "하체 A", items: [{ ex: "스쿼트", sets: 2, reps: 12, kg: 40 }, { ex: "사레레", sets: 1 }], at: "", fav: true }, { id: "r2", name: "상체", items: [{ ex: "풀업", sets: 3 }], at: "" }], updatedAt: new Date().toISOString() };
  const RTS = { list: [{ id: "h10", title: "직접 훈련 10개", days: [], paused: false, createdAt: "2026-12-01", time: "", times: [], when: "", whens: [], proj: "", rec: "", goal: 10, unit: "회", poseEx: "", what: "" }] };
  const PREF = { ffav: ["풀업|와이드 그립", "📚|x1"], hidden: [] };
  const DATA = { ex: [{ name: "풀업", part: "등", forms: [{ "이름": "와이드 그립" }, { "이름": "친업" }] }, { name: "런지", part: "하체", forms: [{ "이름": "리버스 런지" }] }] };
  await ev(`(window.__fakeRemoteSet("marks/woplans", ${JSON.stringify(WPL)}), window.__fakeRemoteSet("marks/routines", ${JSON.stringify(RTS)}), window.__fakeRemoteSet("ps.pref/main", ${JSON.stringify(PREF)}), window.__fakeRemoteSet("ps.data/main", ${JSON.stringify(DATA)}), true)`);
  await woOpen(false);
  await waitFor(`document.querySelector('#row-workout #wo-count [data-act="wcuse"][data-v="r:fav1"]')`, 5000, "★ 루틴 줄");
  /* 처음 모양 — 바로 세기가 맨 위 · 담기 탭 셋(📥 내 루틴이 열림) · 저장한 루틴 줄마다 ☆/★ · 습관(목표 10)은 🔁 칩 · 연필 편집 없음 */
  const top = await ev(`({ order: !!(document.querySelector('#wo-count').compareDocumentPosition(document.querySelector('#wo-plan')) & 4),
    tabs: [...document.querySelectorAll('#wo-count [role="tab"]')].map(b => b.textContent + ":" + b.getAttribute('aria-selected')).join("|"),
    rows: [...document.querySelectorAll('#wo-count [aria-label="저장한 루틴"] > li')].map(li => li.querySelector('[data-act="wcrfav"]').textContent + li.querySelector('.wc-ruse b').textContent).join("|"),
    hab: !!document.querySelector('#wo-count [data-act="wchabit"][data-v="h10"]'), pen: !!document.querySelector('#wo-count [data-act="wcopen"], #wo-count [data-act="wcsaveopen"]') })`);
  ok(top.order && top.tabs === "내 루틴:true|부위별 운동:false|직접 입력:false" && top.rows === "★하체 A|☆상체" && top.hab && !top.pen, "바로 세기 처음 모양: " + JSON.stringify(top));
  /* ★ 루틴 불러오기 — 목록만 바뀜(원본 · 오늘 기록 그대로) · 루틴의 목표 횟수(reps 12)는 안 가져옴 · 중량 40 은 가져옴 */
  await woClick('#wo-count [data-act="wcuse"][data-v="r:fav1"]');
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 2`, 3000, "목록 2줄");
  ok(JSON.stringify((await doc("marks/woplans")).list) === JSON.stringify(WPL.list) && !(await woLog()).length && !((await woDay()).items || {}).workout, "불러오기만 했는데 원본 · 기록이 바뀜");
  ok(/그대로/.test(await text('#wo-count .wc-list .wpl-h')), "원본 그대로 표시: " + await text('#wo-count .wc-list .wpl-h'));
  let go = await ev(`JSON.parse(localStorage.getItem("ps.go"))`);
  ok(go.items[0].kg === 40 && !go.items[0].reps && (await ev(`document.querySelector('#wo-count [data-wckg="${go.items[0].id}"]').value`)) === "40" && !/12회/.test(await text('#wo-count .wc-list')), "중량 먼저 · 목표 횟수 없음: " + JSON.stringify(go.items[0]));
  /* 운동 자세 큰 목록은 「🏋 부위별 운동」 칸을 열 때만 읽음(앱 규칙 30) */
  ok(!(await ev(`!!localStorage.getItem("home.psnames")`)), "부위별 칸을 열기 전에 운동 자세 목록(큰 문서)을 읽음");
  await woClick('#wo-count [data-act="wctab"][data-v="p"]');
  await waitFor(`document.querySelector('#wo-count #wc-hits [data-act="wcposeadd"][data-ex="풀업"][data-form="와이드 그립"]')`, 5000, "★ 자세 줄");
  await woClick('#wo-count #wc-hits [data-act="wcposeadd"][data-ex="풀업"][data-form="와이드 그립"]');
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 3`, 3000, "★ 자세 넣기");
  ok(/✓ 담김/.test(await text('#wo-count #wc-hits [data-act="wcposeadd"][data-ex="풀업"][data-form="와이드 그립"]')), "담은 줄 표시");
  ok(await woType("wc-q", "런지"), "검색 칸");
  await waitFor(`document.querySelector('#wo-count #wc-hits [data-act="wcposeadd"][data-ex="런지"][data-form="리버스 런지"]')`, 3000, "검색 결과");
  ok(await ev(`document.activeElement && document.activeElement.id === "wc-q" && document.activeElement.value === "런지"`), "검색하다 입력 칸 초점 · 글이 빠짐");
  await woClick('#wo-count #wc-hits [data-act="wcposeadd"][data-ex="런지"]');
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 4`, 3000, "검색으로 넣기");
  go = await ev(`JSON.parse(localStorage.getItem("ps.go"))`);
  ok(go.items.map(x => x.key).join("|") === "스쿼트|사레레|풀업 · 와이드 그립|런지 · 리버스 런지" && go.items[2].ex === "풀업" && go.items[2].form === "와이드 그립", "세션 칸(ps.go — 운동 자세 앱과 같이): " + JSON.stringify(go.items));
  ok(!(await woLog()).length, "넣기만 했는데 기록이 생김");
  /* 오늘만 바꿈 — 사레레 빼기 · 되돌리기 */
  const sid = go.items[1].id;
  await woClick(`#wo-count [data-act="wced"][data-v="del"][data-id="${sid}"]`);
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 3`, 3000, "빼기");
  ok(/오늘만 바꿈/.test(await text('#wo-count .wc-list .wpl-h')), "오늘만 바꿈 표시");
  await woClick('#wo-count [data-act="wcundolist"]');
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 4`, 3000, "빼기 되돌리기");
  await woClick(`#wo-count [data-act="wced"][data-v="del"][data-id="${sid}"]`);
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 3`, 3000, "다시 빼기");
  /* 루틴 이름 칸은 늘 보임 — 같은 이름 거절(원본 보존) · 새 이름은 새 루틴 ★ */
  ok(await woType("f-wc-name", "하체 A"), "이름 칸이 바로 보이지 않음"); await woClick('#wo-count [data-act="wcsave"]');
  ok(/이미 있어요/.test(await text('#wo-count')) && (await doc("marks/woplans")).list.length === 2, "같은 이름이 저장됨(원본 덮음)");
  ok(await woType("f-wc-name", "하체 A 풀업"), "이름 칸"); await woClick('#wo-count [data-act="wcsave"]');
  await waitFor(`((window.__fakeDocs()["marks/woplans"] || {}).data || { list: [] }).list.length === 3`, 4000, "새 루틴 저장");
  const wp = (await doc("marks/woplans")).list;
  ok(JSON.stringify(wp[0]) === JSON.stringify(WPL.list[0]) && wp[2].fav === true && wp[2].name === "하체 A 풀업" && wp[2].items.map(x => x.ex).join("|") === "스쿼트|풀업 · 와이드 그립|런지 · 리버스 런지" && wp[2].items[0].kg === 40 && !wp[2].items.some(x => "reps" in x), "새 즐겨찾기 · 원본: " + JSON.stringify(wp));
  ok(!(await woLog()).length, "저장했는데 기록이 생김");
  /* 크게 세기 — 0부터(목표 횟수 없음) · 숫자 12번 · 세트 완료 한 번 = 기록 한 세트(번호표) */
  await woClick('#wo-count [data-act="wcstart"]');
  await waitFor(`document.querySelector('#wo-count .wc-big[data-act="wcinc"]')`, 3000, "큰 숫자");
  ok((await text('#wc-n')) === "0" && await ev(`document.getElementById('wc-done').disabled`) && !/목표\s*\d+\s*회|\d+회 목표/.test(await text('#wo-count')), "0부터 시작 · 목표 횟수 없음: " + await text('#wo-count'));
  for (let k = 0; k < 12; k++) await click('#row-workout #wo-count .wc-big[data-act="wcinc"]');
  ok((await text('#wc-n')) === "12" && /12회/.test(await text('#wc-done')), "큰 숫자 12: " + await text('#wc-n'));
  ok(!(await woLog()).length, "세기만 했는데 기록이 생김");
  await woClick('#wo-count #wc-done');
  await waitFor(`(((window.__fakeDocs()["checks/${TODAY}"] || {}).data || {}).notes || {}).workout && window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log.length === 1`, 4000, "세트 기록");
  await waitFor(`document.getElementById('wc-left')`, 3000, "쉬는 시간");
  let day = await woDay(), log = await woLog();
  ok(log[0].ex === "스쿼트" && log[0].rep === 12 && log[0].kg === 40 && /^g/.test(log[0].sid) && day.items.workout === true && day.psGo.length === 1 && day.psGo[0].sid === log[0].sid, "기록 한 세트 · 번호표: " + JSON.stringify({ log, psGo: day.psGo }));
  go = await ev(`JSON.parse(localStorage.getItem("ps.go"))`);
  ok(go.run.hist.length === 1 && go.run.hist[0].sid === log[0].sid, "세션 기록: " + JSON.stringify(go.run.hist));
  /* 방금 세트 취소 — 한 번 누르면 묻기만, 두 번째에 기록 · 번호표에서 빠짐, 숫자는 12로 돌아옴 */
  await woClick('#wo-count [data-act="wcundo"]');
  ok((await woLog()).length === 1 && /한 번 더/.test(await text('#wo-count')), "한 번 누르자 취소됨");
  await woClick('#wo-count [data-act="wcundo"]');
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log.length === 0`, 4000, "취소");
  await waitFor(`(document.getElementById('wc-n') || {}).textContent === "12"`, 3000, "취소 뒤 12로");
  ok(!(await woDay()).psGo, "취소했는데 번호표가 남음");
  await woClick('#wo-count #wc-done');
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log.length === 1`, 4000, "다시 세트 완료");
  /* 새로고침 — 세션 그대로(쉬는 시간) · 다음 세트도 0부터 */
  await P.send("Page.reload", {}); await waitFor(homeReady, 10000); await sleep(300);
  if (!(await ev(woVis))) await click('#row-workout [data-act="openrow"]');
  await waitFor(`document.querySelector('#row-workout #wo-count #wc-left')`, 4000, "새로고침 뒤 쉬는 시간");
  await woClick('#wo-count [data-act="wcnextset"]');
  await waitFor(`document.querySelector('#wo-count .wc-big[data-act="wcinc"]') && /2\\/2/.test(document.querySelector('#wo-count').textContent)`, 3000, "다음 세트 2/2");
  ok((await text('#wc-n')) === "0", "다음 세트가 0부터가 아님: " + await text('#wc-n'));
  await woClick('#wo-count [data-act="wcend"]'); await woClick('#wo-count [data-act="wcclose"]');
  /* 카운팅 습관 — 크게 세기 · ☆ 즐겨찾기(rtFav, 루틴 목록 그대로) */
  await woClick('#wo-count [data-act="wctab"][data-v="r"]');
  await waitFor(`document.querySelector('#wo-count [data-act="wchabit"][data-v="h10"]')`, 3000, "습관 칩");
  await woClick('#wo-count [data-act="wchabit"][data-v="h10"]');
  await waitFor(`document.querySelector('#wo-count .wc-big[data-act="wchinc"]')`, 3000, "습관 큰 숫자");
  for (let k = 0; k < 3; k++) await click('#row-workout #wo-count .wc-big[data-act="wchinc"]');
  await waitFor(`((window.__fakeDocs()["checks/${TODAY}"].data.routineCount || {}).h10) === 3`, 4000, "습관 카운트 3");
  ok((await text('#wc-hn')) === "3", "습관 숫자: " + await text('#wc-hn'));
  await woClick('#wo-count [data-act="wchfav"]');
  await waitFor(`(((window.__fakeDocs()["marks/woplans"] || {}).data || {}).rtFav || []).indexOf("h10") >= 0`, 4000, "습관 ★");
  ok(JSON.stringify((await doc("marks/woplans")).list.map(r => [r.id, !!r.fav])) === JSON.stringify([["fav1", true], ["r2", false], [wp[2].id, true]]), "습관 ★ 하다 루틴 목록이 바뀜: " + JSON.stringify((await doc("marks/woplans")).list));
  await woClick('#wo-count [data-act="wchclose"]');
  await waitFor(`/★ 직접 훈련 10개/.test((document.querySelector('#wo-count [data-act="wchabit"][data-v="h10"]') || {}).textContent || "")`, 3000, "습관 칩에 ★");
  /* 홈 루틴 칸 저장(woplans 다른 줄 고치기)이 rtFav 를 안 지움 */
  if (!(await ev(`!!document.querySelector('#row-workout [data-act="wplfav"]')`))) await woClick('[data-act="wplmore"]');
  await woClick('[data-act="wplfav"][data-v="r2"]');
  await waitFor(`(window.__fakeDocs()["marks/woplans"].data.list.find(r => r.id === "r2") || {}).fav === true`, 4000, "상체 ★");
  ok(((await doc("marks/woplans")).rtFav || []).indexOf("h10") >= 0, "루틴 ★ 하다 습관 ★(rtFav)이 지워짐");
  /* 오늘 루틴 줄 「🔢 크게 세기」 → 운동 칸 습관 크게 세기 */
  await home("#today/routine", false);
  await waitFor(`document.querySelector('#today-checks .rt-due [data-act="wcgo"][data-v="h10"]')`, 5000, "오늘 루틴 크게 세기 단추");
  await click('#today-checks .rt-due [data-act="wcgo"][data-v="h10"]');
  await waitFor(`${VIS}(document.querySelector('#row-workout #wo-count .wc-big[data-act="wchinc"]'))`, 4000, "운동 칸 습관 크게 세기");
  ok(/직접 훈련 10개/.test(await text('#wo-count')) && (await text('#wc-hn')) === "3", "크게 세기 화면: " + await text('#wo-count .wpl-h'));
  await woClick('#wo-count [data-act="wchclose"]');
  /* 폰 390 · 320 — 넘침 없음 · 누를 곳 44px (탭 셋 · 목록 · 세기) */
  for (const w of [390, 320]) {
    await size(w, 844, true); await woOpen(false);
    const chk = async (what) => {
      const r = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#wo-count button, #wo-count input, #wo-count a')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => (b.dataset.act || b.id || b.textContent.trim()) + ":" + Math.round(b.getBoundingClientRect().width) + "x" + Math.round(b.getBoundingClientRect().height)), out: [...document.querySelectorAll('#wo-count *')].filter(${VIS}).filter(e => !e.closest('.wc-parts')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map(e => e.tagName + "." + e.className + ":" + (e.dataset.act || "") + ":" + Math.round(e.getBoundingClientRect().right) + ":" + e.textContent.trim().slice(0, 20)) })`);
      ok(r.over <= 0 && !r.small.length && !r.out.length, w + "px " + what + ": " + JSON.stringify(r));
    };
    if (!(await ev(`!!document.querySelector('#wo-count .wc-row')`))) await woClick('#wo-count [data-act="wcuse"][data-v="r:fav1"]');
    for (const t of ["r", "p", "d"]) {
      await woClick(`#wo-count [data-act="wctab"][data-v="${t}"]`);
      if (t === "p") { await waitFor(`document.querySelector('#wo-count #wc-q')`, 4000, "자세 칸"); await woType("wc-q", ""); await sleep(150); }
      await chk("담기 " + t + " · 목록");
      if (w === 390 && SHOTS) { await ev(`(document.getElementById("wo-count").scrollIntoView({ block: "start" }), true)`); await sleep(300); await shot("44-wc-" + t + "-390"); }
    }
    await woClick('#wo-count [data-act="wcstart"], #wo-count [data-act="wcback"]');
    if (await ev(`!!document.querySelector('#wo-count [data-act="wcclose"]')`)) { await woClick('#wo-count [data-act="wcclose"]'); await woClick('#wo-count [data-act="wcstart"]'); }
    await waitFor(`document.querySelector('#wo-count .wc-big')`, 3000, "세기 화면");
    const big = await ev(`document.querySelector('#wo-count .wc-big').getBoundingClientRect().height`);
    ok(big >= 120, w + "px 큰 숫자 높이: " + big);
    await chk("세기");
    if (w === 390 && SHOTS) { await ev(`(document.getElementById("wo-count").scrollIntoView({ block: "start" }), true)`); await sleep(300); await shot("44-wc-count-390"); }
    await woClick('#wo-count [data-act="wcend"]'); await woClick('#wo-count [data-act="wcclose"]');
  }
  await size(1280, 900);
});
/* 45 🔢 바로 세기 세트 수 바로 고치기(2026-12-27 12:38 동욱 「세트 숫자도 수정 진행되게해」 · 화면 「연필 뒤에 편집이 숨은 문제」) — 꾸민 자료만
   줄마다 − 숫자(직접 쓰기) ＋ · 합계 · 시작 단추 글 · 저장 루틴 원본 그대로 · 시작 뒤 목표 세트 바꾸기(지금 숫자 · 끝낸 세트 그대로) · 끝낸 세트보다 적게 안 됨 ·
   쉬는 중 줄이면 다음 운동으로 · 새로고침 · 끝낸 뒤 늘리면 남은 세트 이어 세기 · 폰 390/320 */
await test(45, "바로 세기 세트 수 — 줄마다 − 숫자 ＋ · 직접 쓰기 · 합계 · 원본 그대로 · 진행 중 바꾸기(숫자 · 끝낸 세트 보존) · 쉬는 중 · 새로고침 · 이어 세기 · 폰", async () => {
  await size(1280, 900); await home("#today/routine");
  const WPL = { list: [{ id: "fav1", name: "하체 A", items: [{ ex: "스쿼트", sets: 2 }, { ex: "사레레", sets: 1 }], at: "", fav: true }], updatedAt: new Date().toISOString() };
  await ev(`(window.__fakeRemoteSet("marks/woplans", ${JSON.stringify(WPL)}), window.__fakeRemoteSet("ps.pref/main", { ffav: [], hidden: [] }), true)`);
  await woOpen(false);
  await waitFor(`document.querySelector('#row-workout #wo-count [data-act="wcuse"][data-v="r:fav1"]')`, 5000, "★ 루틴 칩");
  await woClick('#wo-count [data-act="wcuse"][data-v="r:fav1"]');
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 2`, 3000, "목록 2줄");
  let go = await ev(`JSON.parse(localStorage.getItem("ps.go"))`);
  const sq = go.items[0].id, sl = go.items[1].id;
  /* 연필 없이 줄에서 바로 — ＋ 한 번 */
  ok(await ev(`!!document.querySelector('#wo-count .wc-row [data-wcsets="${sq}"]') && !document.querySelector('#wo-count .wc-ed')`), "줄에 세트 칸이 바로 보이지 않음");
  await woClick(`#wo-count [data-act="wced"][data-v="sets"][data-n="1"][data-id="${sq}"]`);
  await waitFor(`document.querySelector('#wo-count [data-wcsets="${sq}"]').value === "3"`, 3000, "＋ 뒤 3");
  ok(/2개 운동 · 4세트/.test(await text('#wc-tot')) && /4세트/.test(await text('#wc-go')) && /오늘만 바꿈/.test(await text('#wc-tot')), "합계 · 시작 단추: " + await text('#wc-tot') + " / " + await text('#wc-go'));
  /* 숫자 직접 쓰기 — 쓰는 동안 칸을 다시 그리지 않고(초점 유지) 합계만 · 떠나면 확정 */
  await ev(`(() => { const i = document.querySelector('#wo-count [data-wcsets="${sq}"]'); i.focus(); i.value = "6"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  ok(/7세트/.test(await text('#wc-tot')) && /7세트/.test(await text('#wc-go')) && await ev(`document.activeElement && document.activeElement.getAttribute("data-wcsets") === "${sq}"`), "쓰는 중 합계 · 초점: " + await text('#wc-tot'));
  await ev(`(() => { const i = document.querySelector('#wo-count [data-wcsets="${sq}"]'); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`document.querySelector('#wo-count [data-wcsets="${sq}"]').value === "6"`, 3000, "빈 칸이면 원래 수(6)로");
  await ev(`(() => { const i = document.querySelector('#wo-count [data-wcsets="${sq}"]'); i.value = "99"; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`document.querySelector('#wo-count [data-wcsets="${sq}"]').value === "20"`, 3000, "20 넘으면 20");
  await ev(`(() => { const i = document.querySelector('#wo-count [data-wcsets="${sq}"]'); i.value = "2"; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`document.querySelector('#wo-count [data-wcsets="${sq}"]').value === "2"`, 3000, "2로");
  ok(JSON.stringify((await doc("marks/woplans")).list) === JSON.stringify(WPL.list) && !(await woLog()).length, "세트를 바꿨는데 저장 루틴 원본 · 기록이 바뀜");
  /* 시작 → 7까지 세다가 목표 세트 ＋ — 숫자 7 그대로 */
  await woClick('#wo-count [data-act="wcstart"]');
  await waitFor(`document.querySelector('#wo-count .wc-big[data-act="wcinc"]')`, 3000, "큰 숫자");
  for (let k = 0; k < 7; k++) await click('#row-workout #wo-count .wc-big[data-act="wcinc"]');
  ok(/남은\s*3\s*세트/.test(await text('#wo-count .wpl-h')), "진행 머리 남은 세트: " + await text('#wo-count .wpl-h'));
  await woClick(`#wo-count .wc-tg [data-act="wced"][data-v="sets"][data-n="1"][data-id="${sq}"]`);
  await waitFor(`/세트 1\\/3/.test(document.querySelector('#wo-count').textContent)`, 3000, "목표 1/3");
  ok((await text('#wc-n')) === "7" && /남은\s*4\s*세트/.test(await text('#wo-count .wpl-h')), "목표를 바꿨더니 세던 숫자 · 남은 세트: " + await text('#wc-n') + " / " + await text('#wo-count .wpl-h'));
  await woClick('#wo-count #wc-done');
  await waitFor(`document.getElementById('wc-left')`, 4000, "쉬는 시간");
  ok((await woLog()).length === 1 && /다음: 스쿼트 2\/3/.test(await text('#wo-count')), "세트 완료 뒤 다음: " + await text('#wo-count'));
  /* 쉬는 중 줄이기 — 끝낸 1세트 밑으로는 안 됨, 1로 줄이면 다음은 사레레 */
  await woClick(`#wo-count .wc-tg [data-act="wced"][data-v="sets"][data-n="-1"][data-id="${sq}"]`);
  await woClick(`#wo-count .wc-tg [data-act="wced"][data-v="sets"][data-n="-1"][data-id="${sq}"]`);
  await waitFor(`/다음: 사레레 1\\/1/.test(document.querySelector('#wo-count').textContent)`, 3000, "줄이면 다음 운동");
  ok(await ev(`document.querySelector('#wo-count .wc-tg [data-act="wced"][data-v="sets"][data-n="-1"]').disabled`) && (await ev(`JSON.parse(localStorage.getItem("ps.go")).items[0].sets`)) === 1, "끝낸 세트보다 적게 줄여짐");
  await ev(`(() => { const i = document.querySelector('#wo-count .wc-tg [data-wcsets="${sq}"]'); i.value = "0"; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  ok((await ev(`JSON.parse(localStorage.getItem("ps.go")).items[0].sets`)) === 1 && (await woLog()).length === 1, "0 을 써서 끝낸 세트가 사라짐");
  /* 새로고침 — 바꾼 세트 · 끝낸 세트 그대로 */
  await P.send("Page.reload", {}); await waitFor(homeReady, 10000); await sleep(300);
  if (!(await ev(woVis))) await click('#row-workout [data-act="openrow"]');
  await waitFor(`document.querySelector('#row-workout #wo-count #wc-left')`, 4000, "새로고침 뒤 쉬는 시간");
  ok(/다음: 사레레 1\/1/.test(await text('#wo-count')) && /남은\s*1\s*세트/.test(await text('#wo-count .wpl-h')), "새로고침 뒤: " + await text('#wo-count'));
  await woClick('#wo-count [data-act="wcnextset"]');
  await waitFor(`document.querySelector('#wo-count .wc-big[data-act="wcinc"]')`, 3000, "사레레 세기");
  for (let k = 0; k < 5; k++) await click('#row-workout #wo-count .wc-big[data-act="wcinc"]');
  await woClick('#wo-count #wc-done');
  await waitFor(`window.__fakeDocs()["checks/${TODAY}"].data.notes.workout.log.length === 2`, 4000, "두 번째 세트");
  await waitFor(`/모든 세트를 끝냈어요/.test(document.querySelector('#wo-count').textContent)`, 3000, "모든 세트 끝");
  await woClick('#wo-count [data-act="wcend"]');
  await waitFor(`/수고했어요/.test(document.querySelector('#wo-count').textContent)`, 3000, "끝");
  ok(!(await ev(`!!document.querySelector('#wo-count [data-act="wcresume"]')`)), "남은 세트 없는데 이어 세기");
  /* 끝낸 뒤 목록에서 사레레 ＋ → 「남은 1세트 이어 세기」 → 사레레 2/2, 기록 2세트 그대로 */
  await woClick('#wo-count [data-act="wclist"]');
  await woClick(`#wo-count [data-act="wced"][data-v="sets"][data-n="1"][data-id="${sl}"]`);
  await waitFor(`/남은 1세트 이어 세기/.test((document.getElementById('wc-go') || {}).textContent || "")`, 3000, "이어 세기 단추");
  await woClick('#wo-count #wc-go');
  await waitFor(`document.querySelector('#wo-count .wc-big[data-act="wcinc"]') && /세트 2\\/2/.test(document.querySelector('#wo-count').textContent)`, 3000, "이어 세기 사레레 2/2");
  ok((await woLog()).length === 2, "이어 세기 하다 기록이 바뀜");
  /* 폰 390 · 320 — 목록(세트 칸) · 진행 화면(목표 칸) 넘침 · 44px */
  for (const w of [390, 320]) {
    await size(w, 844, true); await woOpen(false);
    const chk = async (what) => {
      const r = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#wo-count button, #wo-count input, #wo-count a')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => (b.dataset.act || b.id || b.textContent.trim()) + ":" + Math.round(b.getBoundingClientRect().width) + "x" + Math.round(b.getBoundingClientRect().height)), out: [...document.querySelectorAll('#wo-count *')].filter(${VIS}).filter(e => { const b = e.getBoundingClientRect(), c = document.getElementById("wo-count").getBoundingClientRect(); return b.right > c.right + 1 || b.left < c.left - 1; }).map(e => e.tagName + "." + e.className).slice(0, 5) })`);
      ok(r.over <= 0 && !r.small.length && !r.out.length, w + "px " + what + ": " + JSON.stringify(r));
    };
    if (await ev(`!!document.querySelector('#wo-count [data-act="wclist"]')`)) await woClick('#wo-count [data-act="wclist"]');
    await waitFor(`document.querySelector('#wo-count .wc-row [data-wcsets]')`, 3000, "목록 세트 칸");
    await chk("목록");
    if (SHOTS) { await ev(`(document.querySelector("#wo-count .wc-list").scrollIntoView({ block: "start" }), true)`); await sleep(300); await shot("45-wc-sets-" + w); }
    await woClick('#wo-count #wc-go');
    await waitFor(`document.querySelector('#wo-count .wc-tg [data-wcsets]')`, 3000, "진행 목표 칸");
    await chk("진행");
    if (SHOTS) { await ev(`(document.getElementById("wo-count").scrollIntoView({ block: "start" }), true)`); await sleep(300); await shot("45-wc-run-" + w); }
  }
  await size(1280, 900);
});

/* 46 🔢 바로 세기 한글 입력 · 부위별 ★ · 이름 붙인 루틴(2026-12-27 13:13 동욱 「글 안써져 그리고 중량만 처음에 지정한거고 횟수는 나중에 카운팅 … 즐겨찾기를 부위별 분류에서 바로 … 루틴 즐겨찾기 … 루틴에 이름」 ·
   화면 「ㅍㅜㄹㅇㅗ」 — 찾기 칸이 글자마다 다시 그려져 한글 조합이 끊김) — 꾸민 자료만
   찾기 칸 DOM 그대로(같은 요소) · 진짜 한글 조합(CDP imeSetComposition) 중 서버 늦은 응답 · 다른 기기 변경이 와도 글 · 초점 그대로 · 부위별 ★ 켜고 끄기(ps.pref/main 서버에서 읽어 ffav 만 — 숨김 · 📚 · 다른 칸 그대로) ·
   숨긴 운동 · 자세 안 보임 · 부위 칩 · 보이는 것 모두 담기 · 중량 직접 쓰기(쓰는 중 그대로 · 비우면 맨몸) · 루틴 이름 한글 조합 + Enter 저장 · 루틴 ★ 켜고 끄기 · 불러와 고쳐 덮어쓰기(두 번 · 되돌리기) · 다른 이름으로 사본 · 폰 390/320 */
await test(46, "바로 세기 한글 입력 · 부위별 ★ · 이름 붙인 루틴 — 찾기 칸 DOM 그대로 · 조합 중 늦은 응답 · ★ 서버 한 칸 · 숨김 그대로 · 부위 · 모두 담기 · 중량 직접 · 이름 저장 · ★ 루틴 · 덮어쓰기 · 사본 · 폰", async () => {
  await size(390, 844, true); await home("#today/routine");
  const WPL = { list: [{ id: "r1", name: "등 A", items: [{ ex: "풀업 · 와이드 그립", sets: 3 }], at: "" }], updatedAt: new Date().toISOString() };
  const PREF = { ffav: ["풀업|와이드 그립", "📚|x1"], hidden: ["f:풀업|친업 숨김", "e:숨긴운동"], rank: { a: 1 } };
  const DATA = { ex: [{ name: "풀업", part: "등", forms: [{ "이름": "와이드 그립" }, { "이름": "친업" }, { "이름": "친업 숨김" }] }, { name: "런지", part: "하체", forms: [{ "이름": "리버스 런지" }, { "이름": "워킹 런지" }] },
    { name: "스쿼트", part: "하체", forms: [{ "이름": "백 스쿼트" }] }, { name: "숨긴운동", part: "하체", forms: [{ "이름": "가" }] }] };
  await ev(`(window.__fakeRemoteSet("marks/woplans", ${JSON.stringify(WPL)}), window.__fakeRemoteSet("ps.pref/main", ${JSON.stringify(PREF)}), window.__fakeRemoteSet("ps.data/main", ${JSON.stringify(DATA)}), true)`);
  await woOpen(false);
  await waitFor(`document.querySelector('#wo-count [data-act="wcuse"][data-v="r:r1"]')`, 5000, "루틴 줄");
  /* 큰 목록(ps.data/main)은 1.5초 늦게 오게 — 그동안 한글을 쓴다 */
  ok(await ev(`(() => { const B = window.BRAINY; if (!B || !B.fetch) return false; const f = B.fetch.bind(B); B.fetch = function (p) { const r = f(p); return p === "ps.data/main" ? new Promise(res => setTimeout(() => res(r), 1500)) : r; }; return true; })()`), "BRAINY.fetch 없음");
  await woClick('#wo-count [data-act="wctab"][data-v="p"]');
  await waitFor(`document.getElementById('wc-q')`, 3000, "찾기 칸");
  /* 탭을 누른 직후부터 입력한다. */
  await ev(`(window.__q = document.getElementById('wc-q'), window.__q.focus(), window.__q.click(), true)`);
  const same = async (v, what) => { const r = await ev(`({ same: document.getElementById('wc-q') === window.__q, foc: document.activeElement === window.__q, v: window.__q.value })`); ok(r.same && r.foc && (v == null || r.v === v), what + ": " + JSON.stringify(r)); };
  const ime = (t) => P.send("Input.imeSetComposition", { text: t, selectionStart: t.length, selectionEnd: t.length });
  const commit = (t) => P.send("Input.insertText", { text: t });
  for (const t of ["ㅍ", "푸", "풀"]) { await ime(t); await sleep(120); }
  await ev(`(window.__q.dispatchEvent(new KeyboardEvent("keydown", { key:"Enter", keyCode:229, bubbles:true, cancelable:true })), true)`);
  await same(null, "「풀」 조합 중 칸이 바뀜");
  /* 조합 중 다른 기기 변경(onSnapshot → 전체 다시 그리기 시도) */
  await ev(`(window.__fakeRemoteSet("marks/routines", { list: [] }), true)`); await sleep(400);
  await same(null, "조합 중 다른 기기 변경으로 칸이 바뀜");
  await commit("풀"); await sleep(100);
  for (const t of ["ㅇ", "어", "업"]) { await ime(t); await sleep(150); }
  await sleep(1300);   /* 큰 목록 늦은 응답이 조합 중에 도착 */
  await same(null, "조합 중 늦은 응답으로 칸이 바뀜");
  await commit("업"); await sleep(150);
  await same("풀업", "조합 끝 글자");
  await waitFor(`document.querySelector('#wo-count #wc-hits [data-act="wcposeadd"][data-ex="풀업"][data-form="친업"]')`, 4000, "「풀업」 결과");
  await same("풀업", "결과가 뜬 뒤");
  const hits = await ev(`[...document.querySelectorAll('#wo-count #wc-hits .wc-pr')].map(li => (li.querySelector('[data-act="wcff"]') || {}).textContent + li.querySelector('[data-act="wcposeadd"]').dataset.form).join("|")`);
  ok(hits === "★와이드 그립|☆친업", "찾은 줄(★ 먼저 · 숨긴 자세 없음): " + hits);
  ok(!/ㅍㅜ|ㅇㅓ/.test(await text('#wo-count')), "자모가 흩어짐");
  /* ★ 켜기 — 그 사이 다른 기기가 숨김을 하나 더 넣었어도(서버에서 다시 읽음) 그대로 · 📚 · rank 그대로 */
  await ev(`(window.__fakeRemoteSet("ps.pref/main", ${JSON.stringify(Object.assign({}, PREF, { hidden: PREF.hidden.concat(["f:런지|워킹 런지"]) }))}), true)`); await sleep(300);
  await same("풀업", "다른 기기 ★ 변경 뒤");
  await woClick('#wo-count #wc-hits [data-act="wcff"][data-form="친업"]');
  await waitFor(`(((window.__fakeDocs()["ps.pref/main"] || {}).data || {}).ffav || []).indexOf("풀업|친업") >= 0`, 4000, "★ 친업 저장");
  let pref = await doc("ps.pref/main");
  ok(JSON.stringify(pref.ffav) === JSON.stringify(["풀업|와이드 그립", "📚|x1", "풀업|친업"]) && pref.hidden.length === 3 && pref.hidden[2] === "f:런지|워킹 런지" && pref.rank && pref.rank.a === 1, "★ 켜기가 다른 칸을 바꿈: " + JSON.stringify(pref));
  await waitFor(`/★/.test(document.querySelector('#wo-count #wc-hits [data-act="wcff"][data-form="친업"]').textContent)`, 3000, "★ 표시");
  ok(await ev(`document.getElementById('wc-q') === window.__q`), "★ 누른 뒤 찾기 칸이 새로 만들어짐");
  await woClick('#wo-count #wc-hits [data-act="wcff"][data-form="와이드 그립"]');
  await waitFor(`(window.__fakeDocs()["ps.pref/main"].data.ffav || []).indexOf("풀업|와이드 그립") < 0`, 4000, "★ 와이드 그립 빼기");
  pref = await doc("ps.pref/main");
  ok(JSON.stringify(pref.ffav) === JSON.stringify(["📚|x1", "풀업|친업"]) && pref.hidden.length === 3, "★ 끄기: " + JSON.stringify(pref));
  /* 부위별 — 찾기 비우면 ★ 내 자세(친업 하나) · 전체 → 하체 칩 · 숨긴 운동 · 자세 없음 · 보이는 것 모두 담기 */
  await ev(`(() => { const i = window.__q; i.focus(); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`); await sleep(200);
  const favs = await ev(`[...document.querySelectorAll('#wo-count #wc-hits [data-act="wcposeadd"]')].map(b => b.dataset.ex + "|" + b.dataset.form).join(",")`);
  ok(favs === "풀업|친업", "★ 내 자세 보기: " + favs);
  await woClick('#wo-count [data-act="wcfavonly"][data-v="0"]');
  await woClick('#wo-count [data-act="wcpart"][data-v="하체"]');
  const low = await ev(`[...document.querySelectorAll('#wo-count #wc-hits [data-act="wcposeadd"]')].map(b => b.dataset.form).join(",")`);
  ok(low === "리버스 런지,백 스쿼트", "하체 칩(숨긴 운동 · 자세 없음): " + low);
  ok(await ev(`document.getElementById('wc-q') === window.__q`), "칩 누른 뒤 찾기 칸이 새로 만들어짐");
  await woClick('#wo-count [data-act="wcaddall"]');
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 2`, 3000, "모두 담기 2줄");
  let go = await ev(`JSON.parse(localStorage.getItem("ps.go"))`);
  ok(go.items.map(x => x.key).join("|") === "런지 · 리버스 런지|스쿼트 · 백 스쿼트" && go.items.every(x => !x.reps), "모두 담기: " + JSON.stringify(go.items));
  ok(!(await woLog()).length && JSON.stringify((await doc("marks/woplans")).list) === JSON.stringify(WPL.list), "담기만 했는데 기록 · 루틴이 바뀜");
  /* 중량 직접 쓰기 — 쓰는 중 다른 기기 변경이 와도 칸 그대로 · 소수 · 비우면 맨몸 */
  const k0 = go.items[0].id;
  await sleep(700);
  await ev(`(window.__k = document.querySelector('#wo-count [data-wckg="${k0}"]'), window.__k.focus(), window.__k.value = "", true)`);
  await P.send("Input.insertText", { text: "62.5" });
  await ev(`(window.__fakeRemoteSet("marks/routines", { list: [{ id: "x", title: "x", days: [], goal: 0 }] }), true)`); await sleep(400);
  ok(await ev(`document.querySelector('#wo-count [data-wckg="${k0}"]') === window.__k && document.activeElement === window.__k && window.__k.value === "62.5"`), "중량 쓰는 중 칸이 바뀜");
  await ev(`(window.__k.blur(), true)`); await sleep(400);
  go = await ev(`JSON.parse(localStorage.getItem("ps.go"))`);
  ok(go.items[0].kg === 62.5 && /62\.5kg/.test(await text('#wc-tot') + await text('#wo-count .wc-list')), "중량 62.5: " + JSON.stringify(go.items[0]));
  await ev(`(() => { const i = document.querySelector('#wo-count [data-wckg="${go.items[1].id}"]'); i.value = "20"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await ev(`(() => { const i = document.querySelector('#wo-count [data-wckg="${go.items[1].id}"]'); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  go = await ev(`JSON.parse(localStorage.getItem("ps.go"))`);
  ok(go.items[1].kg === 0 && (await ev(`document.querySelector('#wo-count [data-wckg="${go.items[1].id}"]').placeholder`)) === "맨몸", "비우면 맨몸: " + JSON.stringify(go.items[1]));
  /* 루틴 이름 — 한글 조합으로 쓰고 Enter 로 저장(조합 중 Enter 는 저장 안 함) · ★ 즐겨찾기로(기본) */
  await sleep(700);
  await ev(`(window.__n = document.getElementById('f-wc-name'), window.__n.focus(), true)`);
  for (const t of ["ㅎ", "하"]) { await ime(t); await sleep(80); } await commit("하");
  for (const t of ["ㅊ", "체"]) { await ime(t); await sleep(80); }
  await ev(`(window.__fakeRemoteSet("marks/routines", { list: [] }), true)`); await sleep(300);
  ok(await ev(`document.getElementById('f-wc-name') === window.__n && document.activeElement === window.__n`), "이름 조합 중 칸이 바뀜");
  await commit("체"); await commit(" B");
  ok((await ev(`window.__n.value`)) === "하체 B", "이름 칸 글: " + await ev(`window.__n.value`));
  await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await P.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await waitFor(`((window.__fakeDocs()["marks/woplans"] || {}).data || { list: [] }).list.length === 2`, 4000, "Enter 로 저장");
  let wl = (await doc("marks/woplans")).list;
  const nr = wl[1];
  ok(JSON.stringify(wl[0]) === JSON.stringify(WPL.list[0]) && nr.name === "하체 B" && nr.fav === true && JSON.stringify(nr.items) === JSON.stringify([{ ex: "런지 · 리버스 런지", sets: 3, kg: 62.5 }, { ex: "스쿼트 · 백 스쿼트", sets: 3, kg: 0 }]), "이름 붙인 루틴: " + JSON.stringify(wl));
  await waitFor(`/하체 B/.test(document.querySelector('#wo-count .wc-list .wpl-h').textContent)`, 3000, "목록 머리에 루틴 이름");
  /* 📥 내 루틴 — ★ 끄고 켜기(그 줄 fav 만) */
  await woClick('#wo-count [data-act="wctab"][data-v="r"]');
  await waitFor(`document.querySelector('#wo-count [data-act="wcrfav"][data-v="${nr.id}"]')`, 3000, "새 루틴 줄");
  ok((await ev(`document.querySelector('#wo-count [aria-label="저장한 루틴"] li .wc-ruse b').textContent`)) === "하체 B", "★ 루틴이 맨 앞이 아님");
  await woClick(`#wo-count [data-act="wcrfav"][data-v="${nr.id}"]`);
  await waitFor(`window.__fakeDocs()["marks/woplans"].data.list[1].fav !== true`, 4000, "루틴 ★ 끄기");
  wl = (await doc("marks/woplans")).list;
  ok(JSON.stringify(wl[0]) === JSON.stringify(WPL.list[0]) && JSON.stringify(wl[1].items) === JSON.stringify(nr.items) && wl[1].name === "하체 B" && wl[1].id === nr.id, "★ 끄기가 다른 칸을 바꿈: " + JSON.stringify(wl));
  await woClick(`#wo-count [data-act="wcrfav"][data-v="r1"]`);
  await waitFor(`window.__fakeDocs()["marks/woplans"].data.list[0].fav === true`, 4000, "등 A ★");
  /* 불러와 고치기 — 등 A 불러옴(목록 바뀜 · 원본 그대로) → 세트 ＋ → 「덮어쓰기」 두 번 → 되돌리기 */
  await woClick('#wo-count [data-act="wcuse"][data-v="r:r1"]');
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 1`, 3000, "등 A 불러오기");
  ok(await ev(`document.getElementById('wc-over').hidden`), "고치기 전에 덮어쓰기가 보임");
  go = await ev(`JSON.parse(localStorage.getItem("ps.go"))`);
  await woClick(`#wo-count [data-act="wced"][data-v="sets"][data-n="1"][data-id="${go.items[0].id}"]`);
  await waitFor(`!document.getElementById('wc-over').hidden`, 3000, "고친 뒤 덮어쓰기");
  await woClick('#wo-count [data-act="wcover"]');
  ok(/한 번 더/.test(await text('#wo-count')) && (await doc("marks/woplans")).list[0].items[0].sets === 3, "한 번 누르자 덮어씀");
  await woClick('#wo-count [data-act="wcover"]');
  await waitFor(`window.__fakeDocs()["marks/woplans"].data.list[0].items[0].sets === 4`, 4000, "덮어쓰기");
  wl = (await doc("marks/woplans")).list;
  ok(wl[0].id === "r1" && wl[0].name === "등 A" && wl[0].fav === true && wl.length === 2, "덮어쓰기가 이름 · ★ · id 를 바꿈: " + JSON.stringify(wl));
  await woClick('#wo-count [data-act="wcrundo"]');
  await waitFor(`window.__fakeDocs()["marks/woplans"].data.list[0].items[0].sets === 3`, 4000, "덮어쓰기 되돌리기");
  /* 다른 이름으로 사본 — 같은 이름은 거절, 새 이름은 새 줄(원본 그대로) */
  ok(await woType("f-wc-name", "등 A"), "이름 칸"); await woClick('#wo-count [data-act="wcsave"]');
  ok(/이미 있어요/.test(await text('#wo-count')) && /덮어쓰기/.test(await text('#wo-count .wc-note')) && (await doc("marks/woplans")).list.length === 2, "같은 이름 거절 안내");
  ok(await woType("f-wc-name", "등 A 4세트"), "이름 칸"); await woClick('#wo-count [data-act="wcsave"]');
  await waitFor(`window.__fakeDocs()["marks/woplans"].data.list.length === 3`, 4000, "사본 저장");
  wl = (await doc("marks/woplans")).list;
  ok(wl[0].items[0].sets === 3 && wl[2].name === "등 A 4세트" && wl[2].items[0].sets === 4 && wl[2].id !== "r1", "사본 · 원본: " + JSON.stringify(wl));
  ok(!(await woLog()).length, "루틴만 다뤘는데 기록이 생김");
  /* 폰 320 — 부위별 칸(부위 칩은 옆으로 밀기) · 이름 칸 넘침 없음 */
  await size(320, 700, true); await sleep(300);
  await woClick('#wo-count [data-act="wctab"][data-v="p"]'); await sleep(300);
  const r = await ev(`({ over: document.documentElement.scrollWidth - innerWidth, parts: (() => { const p = document.querySelector('#wo-count .wc-parts'); return p ? getComputedStyle(p).overflowX : "none"; })(),
    out: [...document.querySelectorAll('#wo-count *')].filter(${VIS}).filter(e => !e.closest('.wc-parts')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.tagName + "." + e.className).slice(0, 4),
    small: [...document.querySelectorAll('#wo-count button, #wo-count input')].filter(${VIS}).filter(b => !b.closest('.wc-parts')).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => (b.dataset.act || b.id) + ":" + Math.round(b.getBoundingClientRect().width) + "x" + Math.round(b.getBoundingClientRect().height)) })`);
  ok(r.over <= 0 && !r.out.length && !r.small.length && /auto|scroll/.test(r.parts), "320px 부위별: " + JSON.stringify(r));
  if (SHOTS) { await ev(`(document.getElementById("wo-count").scrollIntoView({ block: "start" }), true)`); await sleep(300); await shot("46-wc-pick-320"); }
  await size(1280, 900);
});

/* 47 🎬 자세·영상 (2026-12-27 동욱 「참고 운동 자세자료와 영상을 브레이닝에서 그 운동기록에서 볼수 있게 최적화로 ui세팅해」) — 꾸민 자료만(가짜 서버 · 가짜 영상 id · 그림은 data: SVG)
   기록 묶음(오늘 · 지난 날) · 세기 목록 · 세는 중 · 쉬는 중 단추 / 누르기 전엔 자료 · iframe 없음 / 비었을 때 · 실패 · 느림 · 다시 읽기 / ★ 자세 먼저 · 바꾸기 / 모르는 이름은 찾아 고르기(이 기기에 기억) ·
   ▶ 를 눌러야 iframe 하나 · 그 시점 / ⤢ ⛶ ⧉ · 닫아도 작은 창 · ✕ 로 멈춤 / Esc · 뒤로 닫기 · 연 단추로 초점 / 세는 숫자 · 쉬는 시간 · 스크롤 그대로 / 실시간 갱신 / 서버에 안 씀 / 320 · 390 */
await test(47, "🎬 자세·영상 — 기록 · 세기 · 쉬는 중 단추 · 누를 때만 자료 · 비었을 때 · 실패 · 느림 · ★ 자세 · 찾아 고르기 · ▶ 뒤에만 iframe(시점) · 크게 · 전체 · 작은 창 · 닫기 · 뒤로 · 숫자 · 타이머 그대로 · 실시간 · 안 씀 · 320/390", async () => {
  const SVG = (c) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${c}"/></svg>`);
  const DATA = { ex: [
    { name: "풀업", file: "풀업", part: "등", forms: [
      { "이름": "와이드 그립", "시점": "1:00", vid: "pullwide001", "사진": "pw.png", tag: "넓게 잡기", how: ["어깨를 내리고 당겨요"], scenes: [{ lab: "시작", t: "0:50", img: "pw1.png", pt: "팔을 쭉" }, { lab: "끝", t: "1:10", img: "pw2.png", main: true }] },
      { "이름": "친업", "시점": "2:00", vid: "pullchin001", "사진": "pc.png", how: ["손바닥이 나를 보게"] }] },
    { name: "런지", file: "런지", part: "하체", srcs: [{ raw: "코치A", vid: "lungeA00001", sec: 300, ch: "코치A", title: "런지 기본" }, { raw: "코치B", vid: "", sec: 40 }],
      forms: [{ "이름": "백 런지", "시점": "1:05", src: "코치A", "사진": "lb.png" }, { "이름": "걷는 런지", "시점": "0:20", src: "코치B" }] }
  ], img: { "pw.png": SVG("#3a6"), "pw1.png": SVG("#36a"), "pw2.png": SVG("#a63"), "pc.png": SVG("#666"), "lb.png": SVG("#a36") } };
  const PREF = { ffav: ["풀업|친업"], hidden: [] };
  const WPL = { list: [{ id: "t47", name: "자세 시험", items: [{ ex: "풀업 · 와이드 그립", sets: 2 }, { ex: "나만의 운동", sets: 1 }], at: "", fav: true }], updatedAt: new Date().toISOString() };
  const YD = (() => { const x = new Date(TODAY + "T12:00:00"); x.setDate(x.getDate() - 1); return x.toISOString().slice(0, 10); })();
  const ylog = [{ ex: "풀업", kg: 0, rep: 8, at: "" }, { ex: "풀업", kg: 0, rep: 7, at: "" }, { ex: "런지 · 백 런지", kg: 10, rep: 12, at: "" }, { ex: "내맘대로 운동", kg: 0, rep: 5, at: "" }];
  const YDAY = { date: YD, items: { workout: true }, notes: { workout: { sets: "풀업 8 7\n런지 · 백 런지 10kg 12\n내맘대로 운동 5", log: ylog } }, meals: [], spend: [] };
  const put = (p, d) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(d)}), true)`);
  const SH = `(() => { const s = document.getElementById('wpv'); return !!s && !s.hidden; })()`;
  const yt = () => ev(`[...document.querySelectorAll('iframe')].filter(f => /youtube/.test(f.src)).map(f => f.src)`);
  const got = () => ev(`window.__FAKELOG.filter(x => x[0] === "get" && /^ps\\.data\\//.test(x[1])).length`);
  const H = () => text('#wpv-h');
  const esc = () => ev(`(document.activeElement || document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })), true`);
  const pm = () => ev(`(() => { const p = document.getElementById('wpvp'); return p && !p.hidden ? p.dataset.mode : ""; })()`);

  if (process.env.FILLHIST) for (let k = 0; k < 20; k++) await go("/home/index.html#today", { fresh: true });   /* 방문 기록 50칸 한도 — 전체 시험 순서 흉내 */
  await size(390, 844, true); await home("#today/routine");
  /* 방문 기록 비우기 — 앞 시험들로 50칸이 차 있으면, 시험 클릭(사람 손 아님)으로 넣은 기록 칸 아래 칸을 Chrome 이 먼저 지워(건너뛸 칸 정리) 「닫기 = 한 칸 뒤로」가 홈 밖으로 나간다. 사람 손으로 누르면 생기지 않는다 */
  await P.send("Page.resetNavigationHistory").catch(() => {});
  await put("marks/woplans", WPL); await put("ps.pref/main", PREF); await put(`checks/${YD}`, YDAY);
  await ev(`window.__fakeRemoteDelete("ps.data/main"), true`);
  await woOpen(false);
  await waitFor(`document.querySelector('#row-workout #wo-count [data-act="wcuse"][data-v="r:t47"]')`, 5000, "루틴 줄");
  await woClick('#wo-count [data-act="wcuse"][data-v="r:t47"]');
  await waitFor(`document.querySelectorAll('#wo-count .wc-row').length === 2`, 3000, "세기 목록 2줄");
  /* 세기 목록 — 줄마다 단추 · 아직 자료 안 받음 · iframe 없음 */
  const rows = await ev(`[...document.querySelectorAll('#wo-count .wc-row .wpv-b')].map(b => [b.dataset.wpv, b.dataset.wpvex || "", b.dataset.wpvf || "", b.getAttribute('aria-haspopup')].join("|"))`);
  ok(rows.length === 2 && rows[0].startsWith("풀업 · 와이드 그립|") && rows[1].startsWith("나만의 운동|") && rows.every(r => r.endsWith("|dialog")), "세기 줄 단추: " + JSON.stringify(rows));
  if (SHOTS) { await ev(`(document.querySelector('#wo-count .wc-row').scrollIntoView({ block: "center" }), true)`); await sleep(200); await shot("47-btn-rows-390"); }
  ok(!(await yt()).length && !(await ev(`!!document.getElementById('wpv')`)), "누르기 전에 iframe · 칸이 생김");   /* 자료는 카드가 보일 때 한 번(48) */

  /* ① 자료가 비었을 때 */
  await click('#wo-count .wc-row .wpv-b[data-wpv="나만의 운동"]');
  await waitFor(`${SH} && /비어 있어요/.test(document.getElementById('wpv-body').textContent)`, 5000, "빈 자료 안내");
  ok(await ev(`!!document.querySelector('#wpv [data-wpvre]') && !!document.querySelector('#wpv a[href="../pose/#ex"]') && document.documentElement.classList.contains('wpv-on') && document.getElementById('app').inert`), "빈 자료 — 다시 읽기 · 자세 앱 · 뒤 잠금");
  await click('#wpv [data-wpvx]');
  await waitFor(`!${SH}`, 2000, "✕ 닫기");
  ok(await ev(`document.activeElement && document.activeElement.dataset.wpv === "나만의 운동" && !document.getElementById('app').inert && !document.documentElement.classList.contains('wpv-on')`), "닫으면 연 단추로 초점 · 잠금 풀림");

  /* ② 읽기 실패 → ③ 느린 연결(5초 넘으면 안내) → 다시 읽기로 받기 */
  await put("ps.data/main", DATA);
  await ev(`localStorage.setItem("__fail", JSON.stringify({ get: "ps.data/" })), true`);
  await click('#wo-count .wc-row .wpv-b[data-wpv="풀업 · 와이드 그립"]');
  await waitFor(`${SH} && /받지 못했어요/.test(document.getElementById('wpv-body').textContent)`, 5000, "실패 안내");
  await ev(`localStorage.removeItem("__fail"), localStorage.setItem("__latp", JSON.stringify({ "ps.data/": 6500 })), true`);
  await click('#wpv [data-wpvre]');
  await waitFor(`/받는 중/.test(document.getElementById('wpv-body').textContent)`, 2000, "받는 중");
  ok(!/느려요/.test(await text('#wpv-body')), "처음부터 느리다고 함");
  await waitFor(`/연결이 느려요/.test(document.getElementById('wpv-body').textContent) && document.querySelector('#wpv-body a[href="../pose/#ex"]')`, 7000, "5초 뒤 느린 연결 안내 · 자세 앱 길");
  await waitFor(`document.querySelector('#wpv .wpv-slot')`, 6000, "자료 받은 뒤 자세");
  await ev(`localStorage.removeItem("__latp"), true`);
  /* 세기 줄이 아는 자세(와이드 그립)가 먼저 — ★(친업)이 아니라. 자세 칩은 ★ 먼저 */
  ok(/와이드 그립/.test(await H()), "세기 줄 자세가 아님: " + await H());
  const chips = await ev(`[...document.querySelectorAll('#wpv [data-wpvform]')].map(b => b.textContent + ":" + b.getAttribute('aria-pressed'))`);
  ok(JSON.stringify(chips) === JSON.stringify(["★ 친업:false", "와이드 그립:true"]), "자세 칩: " + JSON.stringify(chips));
  const body = await text('#wpv-body');
  ok(/1:00/.test(body) && /넓게 잡기/.test(body) && /어깨를 내리고/.test(body) && /운동 자세 앱에서 자세히/.test(body) && /유튜브에서 1:00부터 열기/.test(body), "자세 칸 내용: " + body.slice(0, 300));
  ok(await ev(`document.querySelector('#wpv a[href="../pose/#ex/%ED%92%80%EC%97%85/f/%EC%99%80%EC%9D%B4%EB%93%9C%20%EA%B7%B8%EB%A6%BD"]') && /youtu\\.be\\/pullwide001\\?t=60/.test([...document.querySelectorAll('#wpv a')].map(a => a.href).join(" "))`), "자세 앱 상세 · 원본 시점 링크");
  ok(!(await yt()).length, "▶ 누르기 전에 iframe");
  ok(await ev(`document.activeElement && document.activeElement.id === "wpv-h"`), "연 뒤 초점이 제목에");
  /* 장면 — 누르면 그 장면 사진 · 시점 */
  await click('#wpv [data-wpvsc="0"]');
  ok(/0:50/.test(await text('#wpv .wpv-slot')) && await ev(`document.querySelector('#wpv [data-wpvsc="0"]').getAttribute('aria-pressed') === "true"`), "장면 시점: " + await text('#wpv .wpv-slot'));
  /* 자세 바꾸기(★ 친업) → ▶ = iframe 하나 · 2:00 */
  await click('#wpv [data-wpvform="친업"]');
  ok(/친업/.test(await H()) && /2:00/.test(await text('#wpv .wpv-slot')), "자세 바꾸기: " + await H());
  await click('#wpv [data-wpvplay]');
  await waitFor(`document.querySelector('#wpvp iframe')`, 3000, "▶ 재생기");
  let srcs = await yt();
  ok(srcs.length === 1 && /\/embed\/pullchin001\?start=120&autoplay=1/.test(srcs[0]) && /youtube-nocookie/.test(srcs[0]), "iframe 하나 · 2:00: " + JSON.stringify(srcs));
  ok((await pm()) === "slot" && await ev(`(() => { const p = document.getElementById('wpvp').getBoundingClientRect(), s = document.querySelector('#wpv .wpv-slot').getBoundingClientRect(); return Math.abs(p.left - s.left) < 2 && Math.abs(p.width - s.width) < 2; })()`), "사진 자리에서 재생: " + await pm() + " " + await ev(`JSON.stringify([document.getElementById('wpvp').getBoundingClientRect(), document.querySelector('#wpv .wpv-slot').getBoundingClientRect(), document.getElementById('wpvp').style.cssText])`));
  await ev(`window.__ifr = document.querySelector('#wpvp iframe'), true`);
  /* 칸 안을 굴려도 영상이 사진 자리를 따라감(가려지는 곳은 잘라 냄) */
  const al = `(() => { const p = document.getElementById('wpvp').getBoundingClientRect(), s = document.querySelector('#wpv .wpv-slot').getBoundingClientRect(); return Math.abs(p.top - s.top) < 2 && Math.abs(p.left - s.left) < 2; })()`;
  await ev(`(document.getElementById('wpv-body').scrollTop += 90, true)`);
  await waitFor(al, 2000, "굴린 뒤 사진 자리 따라가기");
  await ev(`(document.getElementById('wpv-body').scrollTop = 0, true)`);
  await waitFor(al, 2000, "다시 굴린 뒤 따라가기");
  /* ⤢ 크게 → ⛶ 전체 → Esc 사진 자리로 · 영상은 같은 iframe(처음으로 안 돌아감) */
  await click('#wpvp [data-wpvto="big"]'); await sleep(150);
  ok((await pm()) === "big" && await ev(`document.getElementById('wpv').inert && history.state && history.state.wpvp === 1`), "크게 · 뒤 잠금 · 뒤로 칸");
  await click('#wpvp [data-wpvto="full"]'); await sleep(200);
  ok((await pm()) === "full", "전체: " + await pm());
  await click('#wpvp [data-wpvto="full"]'); await sleep(200);
  ok((await pm()) === "big", "전체 끄기 → 크게: " + await pm());
  await esc(); await sleep(300);
  ok((await pm()) === "slot" && !(await ev(`document.getElementById('wpv').inert`)) && await ev(`window.__ifr === document.querySelector('#wpvp iframe')`) && (await yt()).length === 1, "Esc → 사진 자리 · 같은 iframe");
  ok(await ev(`!!history.state && history.state.wpv === 1 && !history.state.wpvp`), "크게 기록이 빠지지 않음: " + JSON.stringify(await ev(`history.state`)));
  /* 자세 칸 닫기 — 영상은 작은 창으로 계속 · ↩ 자세 로 다시 칸 · ✕ 로 멈춤 */
  await click('#wpv [data-wpvx]'); await waitFor(`!${SH}`, 2000, "닫기");
  ok((await pm()) === "mini" && await ev(`window.__ifr === document.querySelector('#wpvp iframe') && location.hash === "#today/routine"`), "닫아도 작은 창 · 같은 영상 · 주소 그대로: " + JSON.stringify([await pm(), await ev(`[window.__ifr === document.querySelector('#wpvp iframe'), location.hash, history.length, JSON.stringify(history.state)]`)]));
  ok(await ev(`(() => { const r = document.getElementById('wpvp').getBoundingClientRect(); return r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 && r.width < innerWidth; })()`), "작은 창이 화면 안");
  await click('#wpvp [data-wpvto="slot"]');
  await waitFor(`${SH} && /친업/.test(document.getElementById('wpv-h').textContent)`, 3000, "↩ 자세 칸 다시");
  ok((await pm()) === "slot" && await ev(`window.__ifr === document.querySelector('#wpvp iframe')`), "다시 사진 자리 · 같은 iframe");
  await click('#wpvp [data-wpvpx]');
  ok(!(await yt()).length && (await pm()) === "", "✕ 멈춤 — iframe 지움");
  await esc(); await waitFor(`!${SH}`, 2000, "Esc 닫기");

  /* ④ 모르는 이름 — 저절로 안 잇고 찾기 · 한글 입력 그대로 · 고르면 이 기기에 기억 */
  await ev(`window.__fo = [], document.addEventListener("focusout", e => window.__fo.push([e.target.id || e.target.className || e.target.tagName, (e.relatedTarget || {}).id || "", performance.now() | 0]), true), true`);
  await click('#wo-count .wc-row .wpv-b[data-wpv="나만의 운동"]');
  await waitFor(`document.getElementById('wpv-q')`, 3000, "찾기 칸");
  ok(!(await ev(`document.querySelector('#wpv .wpv-slot')`)) && /나만의 운동/.test(await ev(`document.getElementById('wpv-q').value`)), "모르는 이름이 다른 자세로 이어짐");
  ok(await woType("wpv-q", "런지"), "찾기 칸");
  await waitFor(`document.querySelector('#wpv-hits [data-wpvpick="런지"][data-wpvpf="백 런지"]')`, 3000, "찾기 결과");
  ok(await ev(`document.activeElement && document.activeElement.id === "wpv-q" && document.activeElement.value === "런지"`), "찾다가 입력 칸 초점 · 글 빠짐: " + await ev(`JSON.stringify({ q: (document.getElementById('wpv-q') || {}).value, qi: !!document.getElementById('wpv-q') && document.getElementById('wpv-q').closest('[inert]') && 1, st: document.getElementById('wpv').inert, hid: document.getElementById('wpv').hidden, hs: history.state, fo: window.__fo })`));
  await click('#wpv-hits [data-wpvpick="런지"][data-wpvpf="백 런지"]');
  await waitFor(`/백 런지/.test(document.getElementById('wpv-h').textContent)`, 2000, "고른 자세");
  ok(JSON.parse(await ev(`localStorage.getItem("home.wpvpick")`))["나만의 운동"] === "런지|백 런지", "고른 연결을 기기에 기억");
  /* 출처 영상 id 를 모르는 자세 — ▶ 없음 · 다른 영상으로 안 메움 */
  await click('#wpv [data-wpvform="걷는 런지"]');
  ok(!(await ev(`document.querySelector('#wpv [data-wpvplay]')`)) && /주소를 몰라요/.test(await text('#wpv-body')), "출처 영상 모르는데 ▶: " + (await text('#wpv-body')).slice(0, 200));
  await click('#wpv [data-wpvform="백 런지"]');
  /* 실시간 갱신 — 열어 둔 채 다른 기기가 오늘 기록을 바꿔도 칸 그대로 */
  await put(`checks/${TODAY}`, Object.assign({}, (await woDay()), { updatedAt: new Date().toISOString(), items: Object.assign({}, (await woDay()).items, { spend: true }) }));
  await sleep(600);
  ok(await ev(SH) && /백 런지/.test(await H()), "실시간 갱신에 칸이 닫히거나 바뀜");
  /* 뒤로 — 칸만 닫힘(주소 그대로) · 같은 단추로 초점(다시 그려졌어도) */
  await ev(`history.back(), true`); await waitFor(`!${SH}`, 3000, "뒤로 닫기");
  ok(await ev(`location.hash === "#today/routine" && document.activeElement && document.activeElement.dataset.wpv === "나만의 운동"`), "뒤로 뒤 주소 · 초점: " + await ev(`location.hash + " " + (document.activeElement && document.activeElement.outerHTML.slice(0, 80))`));
  await click('#wo-count .wc-row .wpv-b[data-wpv="나만의 운동"]');
  await waitFor(`/백 런지/.test(document.getElementById('wpv-h').textContent)`, 3000, "기억한 연결로 바로");
  ok(/고른/.test(await text('#wpv-k')), "기억한 연결 표시: " + await text('#wpv-k'));
  await esc(); await waitFor(`!${SH}`, 2000);

  /* ⑤ 세는 중 · 쉬는 중 — 열고 닫아도 숫자 · 쉬는 시간 · 스크롤 그대로 */
  await woClick('#wo-count [data-act="wcstart"]');
  await waitFor(`document.querySelector('#wo-count .wc-big[data-act="wcinc"]')`, 3000, "큰 숫자");
  for (let k = 0; k < 3; k++) await click('#row-workout #wo-count .wc-big[data-act="wcinc"]');
  ok(await ev(`!!document.querySelector('#wo-count .wpv-c[data-wpvspot="run"] .wpv-b[data-wpv="풀업 · 와이드 그립"]')`), "세는 중 단추");
  await click('#wo-count .wpv-c[data-wpvspot="run"] .wpv-b'); await waitFor(SH, 2000, "세는 중 칸");
  const y0 = await ev(`scrollY`);   /* click() 이 단추를 가운데로 굴린 뒤 */
  ok(/와이드 그립/.test(await H()), "세는 중 칸 — 세는 자세: " + await H());
  await esc(); await waitFor(`!${SH}`, 2000);
  ok((await text('#wc-n')) === "3" && Math.abs((await ev(`scrollY`)) - y0) < 4, "세는 숫자 · 스크롤: " + await text('#wc-n') + " " + y0 + "→" + await ev(`scrollY`));
  await woClick('#wo-count #wc-done');
  await waitFor(`document.getElementById('wc-left')`, 4000, "쉬는 시간");
  ok(await ev(`!!document.querySelector('#wo-count .wc-pv .wpv-b')`), "쉬는 중 단추");
  const l0 = await text('#wc-left');
  await click('#wo-count .wc-pv .wpv-b'); await waitFor(SH, 2000, "쉬는 중 칸");
  await sleep(2200);
  await click('#wpv [data-wpvx]'); await waitFor(`!${SH}`, 2000);
  const l1 = await text('#wc-left');
  ok(l1 && l1 !== l0 && await ev(`!!document.getElementById('wc-left')`), "쉬는 시간이 멈추거나 사라짐: " + l0 + " → " + l1);
  ok((await woLog()).length === 1, "세트 기록 1 그대로: " + (await woLog()).length);

  /* ⑥ 폰 320 · 390 — 넘침 없음 · 누를 곳 44px */
  for (const wd of [320, 390]) {
    await size(wd, 700, true); await sleep(250);
    const gb = await ev(`(() => { const b = document.querySelector('#wo-count .wc-pv .wpv-b'); const r = b.getBoundingClientRect(); return [r.width, r.height, r.right <= innerWidth + 0.5]; })()`);
    ok(gb[1] >= 43.5 && gb[2], wd + " 단추 크기: " + JSON.stringify(gb));
    await click('#wo-count .wc-pv .wpv-b'); await waitFor(`${SH} && document.querySelector('#wpv .wpv-slot')`, 3000, wd + " 칸");
    await click('#wpv [data-wpvplay]'); await waitFor(`document.querySelector('#wpvp iframe')`, 3000, wd + " 재생");
    const r = await ev(`({ over: document.documentElement.scrollWidth - innerWidth,
      lap: (() => { const k = [...document.getElementById('wpv-body').children].filter(${VIS}).map(e => e.getBoundingClientRect()); return k.some((x, i) => i && x.top < k[i - 1].bottom - 0.5); })(),
      out: [...document.querySelectorAll('#wpv *, #wpvp *')].filter(${VIS}).filter(e => !e.closest('.wpv-forms') && !e.closest('.wpv-scs')).filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.tagName + "." + e.className).slice(0, 4),
      small: [...document.querySelectorAll('#wpv button, #wpv a, #wpvp button')].filter(${VIS}).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => (b.className || b.textContent).slice(0, 20) + ":" + Math.round(b.getBoundingClientRect().width) + "x" + Math.round(b.getBoundingClientRect().height)) })`);
    ok(r.over <= 0 && !r.lap && !r.out.length && !r.small.length, wd + "px(겹침 · 넘침 · 44px): " + JSON.stringify(r));
    if (SHOTS) await shot("47-wpv-" + wd);
    if (process.env.DBG47) console.log(wd, await ev(`JSON.stringify(["#wpvp", "#wpv .wpv-slot", "#wpv .wpv-sc", "#wpv-body"].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return q + ":" + [r.top, r.bottom, r.height].map(Math.round).join(","); }).concat([getComputedStyle(document.getElementById('wpv-body')).display, document.getElementById('wpv-body').scrollTop]))`));
    await click('#wpvp [data-wpvpx]'); await esc(); await waitFor(`!${SH}`, 2000);
  }
  await size(390, 844, true);
  const wl = await ev(`window.__FAKELOG.filter(x => x[0] !== "get" && /^(ps\\.|marks\\/)/.test(x[1])).map(x => x.join(" "))`);
  ok(!wl.length, "자세 칸이 서버에 씀: " + JSON.stringify(wl));

  /* ⑦ 지난 날 기록(기록 탭 → 그날) — 묶음마다 단추 · 운동 이름은 ★ 자세 먼저 · 「운동 · 자세」 그대로 · 모르는 이름 찾기 */
  await click('#tab-rec'); await sleep(300);
  await click('#sb-cal'); await sleep(300);   /* 지난 기록은 루틴·기록 탭 칸(2026-12-27) */
  await click(`[data-act="calday"][data-v="${YD}"]`); await sleep(300);
  if (!(await ev(`${VIS}(document.querySelector('#row-workout .wo-gh'))`))) await click('#row-workout [data-act="openrow"]');
  await waitFor(`[...document.querySelectorAll('#row-workout .wo-grp .wpv-c .wpv-b')].filter(${VIS}).length === 3`, 4000, "지난 날 묶음 단추 3 — 보임");
  const gh = await ev(`[...document.querySelectorAll('#row-workout .wo-grp .wpv-c .wpv-b')].map(b => b.dataset.wpv + ":" + b.disabled + ":" + ${VIS}(b))`);
  ok(JSON.stringify(gh) === JSON.stringify(["풀업:false:true", "런지 · 백 런지:false:true", "내맘대로 운동:false:true"]), "지난 날 단추: " + JSON.stringify(gh));
  if (SHOTS) { const g = await ev(`(() => { const r = document.querySelector('#row-workout .wo-gh').closest('.wo-grp').parentElement.getBoundingClientRect(); return { x: 0, y: r.top + scrollY - 40, width: innerWidth, height: Math.min(r.height + 80, 700), scale: 1 }; })()`);
    const im = await P.send("Page.captureScreenshot", { format: "png", clip: g, captureBeyondViewport: true }); writeFileSync(join(SHOTS, "47-btn-past-390.png"), Buffer.from(im.data, "base64")); }
  await click('#row-workout .wo-grp .wpv-b[data-wpv="풀업"]'); await waitFor(`${SH} && document.querySelector('#wpv .wpv-slot')`, 3000, "지난 날 풀업");
  ok(/친업/.test(await H()), "운동 이름 → ★ 자세: " + await H());
  await esc(); await waitFor(`!${SH}`, 2000);
  await click('#row-workout .wo-grp .wpv-b[data-wpv="런지 · 백 런지"]'); await waitFor(`${SH} && /백 런지/.test(document.getElementById('wpv-h').textContent)`, 3000, "운동 · 자세 기록");
  await esc(); await waitFor(`!${SH}`, 2000);
  await click('#row-workout .wo-grp .wpv-b[data-wpv="내맘대로 운동"]'); await waitFor(`document.getElementById('wpv-q')`, 3000, "모르는 기록 이름 → 찾기");
  await esc(); await waitFor(`!${SH}`, 2000);
  ok((await got()) === 3, "자세 자료를 받은 뒤 또 받음(빈 자료 · 실패 · 다시 읽기 = 3번, 받은 뒤 10분 안엔 다시 안 받음): " + await got());
  ok(JSON.stringify((await doc(`checks/${YD}`)).notes.workout.log) === JSON.stringify(ylog), "지난 날 기록이 바뀜");
  await click('#tab-run'); await sleep(200);
  await size(1280, 900);
});

/* 48 🎬 자세 카드(2026-12-27 동욱 「운동자세처럼 바로 직관적으로 훈련 설명과 섬넬이로 틀거나 바로 작게도 볼수 있게 해」) — 꾸민 자료만(가짜 서버 · 가짜 영상 id · 그림은 data: SVG).
   12/20 실자료 모양: 「풀업」 기록 = 턱걸이 자료의 여러 후보(저절로 안 이음) · 카프 레이즈 = 사진 6장 · 장면 5 · 54초 시범.
   접힌 칸 = 자료 안 받음 → 펼치면 한 번 / 받는 중 한글 조합 · 초점 · 자리 그대로 / 실제 썸네일(판정 장면) · 요점 · ▶ 그 장면 시점 / 후보 고르기 → 이 기기에 기억 /
   썸네일 ▶ = 카드 자리에서(탭 아래 층) · 굴려도 따라감 · ⧉ 작게 · ↩ 카드로 · 재생기 하나 / 세는 중 ⧉ — 세기 단추 · 탭을 안 가림 · 실제로 세기 / ⠿ 끌기 · 구석 바꾸기 /
   쉬는 중 카드 ▶ · 타이머 / 아래 칸 사진 누르기 · ⧉ 작게 / 실패 · ↻ · 인터넷 돌아옴 / 320 · 390 / 서버에 안 씀 */
await test(48, "🎬 자세 카드 — 펼친 뒤에만 자료 · 한글 조합 그대로 · 썸네일 ▶ 그 장면 · 후보 고르기 · 카드 자리 재생 · 작게 · 하나의 재생기 · 세면서 작은 창 · 끌기 · 쉬는 중 · 실패 · 320/390", async () => {
  const SVG = (c) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${c}"/></svg>`);
  const IMG = { "c0.png": SVG("#111"), "c1.png": SVG("#212"), "c2.png": SVG("#323"), "c3.png": SVG("#a34"), "c4.png": SVG("#545"), "c5.png": SVG("#656"), "pw.png": SVG("#3a6"), "pn.png": SVG("#36a"), "pc.png": SVG("#666") };
  const DATA = { ex: [
    { name: "카프 레이즈", file: "카프 레이즈", part: "하체", sub: "종아리", srcs: [{ raw: "코치C", vid: "calfraise01", sec: 54, ch: "코치C", title: "카프 레이즈 시범" }],
      forms: [{ "이름": "카프 레이즈", "시점": "0:05", src: "코치C", "사진": "c0.png", tag: "발끝으로 끝까지 올라가 1초 멈춰요", how: ["무릎은 살짝만 굽혀요"],
        scenes: [{ lab: "준비", t: "0:05", img: "c1.png" }, { lab: "올라가기", t: "0:12", img: "c2.png" }, { lab: "맨 위", t: "0:20", img: "c3.png", main: true, pt: "뒤꿈치 최대한 높이" }, { lab: "내려가기", t: "0:31", img: "c4.png" }, { lab: "맨 아래", t: "0:40", img: "c5.png" }] }] },
    { name: "턱걸이", file: "턱걸이", part: "등", forms: [
      { "이름": "와이드 풀업", "시점": "1:00", vid: "pullwide001", "사진": "pw.png", tag: "넓게 잡고 가슴을 바 쪽으로" },
      { "이름": "내로우 풀업", "시점": "2:00", vid: "pullnarr001", "사진": "pn.png" },
      { "이름": "친업", "시점": "3:00", vid: "pullchin001", "사진": "pc.png" }] }
  ], img: IMG };
  const WPL = { list: [{ id: "t48", name: "카드 시험", items: [{ ex: "카프 레이즈", sets: 2 }, { ex: "풀업", sets: 1 }], at: "", fav: true }], updatedAt: new Date().toISOString() };
  const LOG = [{ ex: "카프 레이즈", kg: 0, rep: 20, at: "07:10" }, { ex: "풀업", kg: 0, rep: 8, at: "07:20" }];
  const put = (p, d) => ev(`(window.__fakeRemoteSet(${JSON.stringify(p)}, ${JSON.stringify(d)}), true)`);
  const got = () => ev(`window.__FAKELOG.filter(x => x[0] === "get" && /^ps\\.data\\//.test(x[1])).length`);
  const yt = () => ev(`[...document.querySelectorAll('iframe')].filter(f => /youtube/.test(f.src)).map(f => f.src)`);
  const pm = () => ev(`(() => { const p = document.getElementById('wpvp'); return p && !p.hidden ? p.dataset.mode : ""; })()`);
  const SH = `(() => { const s = document.getElementById('wpv'); return !!s && !s.hidden; })()`;
  const CARD = (n, spot = "done") => `#row-workout .wpv-c[data-wpvn="${n}"][data-wpvspot="${spot}"]`;
  const hit = (a, b) => `(() => { const A = ${a}, B = ${b}; return !!A && !!B && A.left < B.right - 0.5 && B.left < A.right - 0.5 && A.top < B.bottom - 0.5 && B.top < A.bottom - 0.5; })()`;
  const R = (sel) => `(document.querySelector(${JSON.stringify(sel)}) || { getBoundingClientRect: () => null }).getBoundingClientRect()`;
  const al = (sel) => `(() => { const p = document.getElementById('wpvp').getBoundingClientRect(), s = document.querySelector(${JSON.stringify(sel)}); if (!s) return false; const r = s.getBoundingClientRect(); return Math.abs(p.top - r.top) < 2 && Math.abs(p.left - r.left) < 2 && Math.abs(p.width - r.width) < 2; })()`;

  await size(390, 844, true); await home("#today/routine");
  await P.send("Page.resetNavigationHistory").catch(() => {});
  await put("marks/woplans", WPL); await put("ps.pref/main", { ffav: [], hidden: [] }); await put("ps.data/main", DATA);
  const d0 = await woDay(); await put(`checks/${TODAY}`, Object.assign({}, d0, { updatedAt: new Date().toISOString(), notes: Object.assign({}, d0.notes || {}, { workout: Object.assign({}, (d0.notes || {}).workout || {}, { sets: "카프 레이즈 20\n풀업 8", log: LOG }) }) }));

  /* ① 운동 칸이 접혀 있으면 카드가 그려져 있어도(안 보임) 자료를 받지 않는다 */
  await waitFor(`document.querySelectorAll('#row-workout [data-wpvc]').length >= 2`, 5000, "접힌 칸 안 카드");
  ok(!(await ev(woVis)), "운동 칸이 처음부터 펼쳐짐");
  await sleep(1200);
  ok((await got()) === 0 && !(await yt()).length, "접힌 채로 자세 자료를 받음: " + await got());

  /* ② 펼치면 한 번 — 1.5초 늦게 오는 동안 한글 조합(직접 입력 칸) · 초점 · 자리 그대로 */
  ok(await ev(`(() => { const B = window.BRAINY; if (!B || !B.fetch) return false; const f = B.fetch.bind(B); B.fetch = function (p) { const r = f(p); return p === "ps.data/main" ? new Promise(res => setTimeout(() => res(r), 1500)) : r; }; return true; })()`), "BRAINY.fetch 없음");
  await click('#row-workout [data-act="openrow"]'); await waitFor(woVis, 4000, "운동 칸 펼침");
  await woClick('#wo-count [data-act="wctab"][data-v="d"]');
  await waitFor(`document.getElementById('f-wc-new')`, 3000, "직접 입력 칸");
  await ev(`(window.__q = document.getElementById('f-wc-new'), window.__q.focus(), window.__q.click(), window.__qy = window.__q.getBoundingClientRect().top, window.__sy = scrollY, true)`);
  ok(/받는 중/.test(await text(CARD("카프 레이즈"))), "받는 중 카드: " + await text(CARD("카프 레이즈")));
  const ime = (t) => P.send("Input.imeSetComposition", { text: t, selectionStart: t.length, selectionEnd: t.length });
  for (const t of ["ㅂ", "베", "벤", "벤ㅊ", "벤치"]) { await ime(t); await sleep(200); }
  await waitFor(`document.querySelector('${CARD("카프 레이즈")} .wpv-cth img')`, 4000, "조합 중에 카드 채워짐");
  const kept = await ev(`({ same: document.getElementById('f-wc-new') === window.__q, foc: document.activeElement === window.__q, dy: Math.abs(window.__q.getBoundingClientRect().top - window.__qy), sy: Math.abs(scrollY - window.__sy) })`);
  ok(kept.same && kept.foc && kept.dy < 2 && kept.sy < 2, "자료가 오는 동안 입력 칸 · 초점 · 자리: " + JSON.stringify(kept));
  await P.send("Input.insertText", { text: "벤치" }); await sleep(150);
  ok(await ev(`document.getElementById('f-wc-new') === window.__q && window.__q.value === "벤치" && document.activeElement === window.__q`), "조합 끝 글자: " + await ev(`window.__q.value`));
  ok((await got()) === 1, "펼친 뒤 한 번만 받음: " + await got());
  await ev(`(window.__q.value = "", window.__q.dispatchEvent(new Event("input", { bubbles: true })), window.__q.blur(), true)`);

  /* ③ 카프 레이즈 카드 — 실제 썸네일(판정 장면 3/5) · 요점 · ▶ 그 장면 시점 · iframe 아직 없음 */
  const cc = await ev(`(() => { const c = document.querySelector('${CARD("카프 레이즈")}'); return { img: c.querySelector('.wpv-cth img').getAttribute('src'), pl: c.querySelector('.wpv-cpl').textContent, t: c.textContent, mini: !!c.querySelector('[data-wpvcm]'), more: !!c.querySelector('.wpv-b[data-wpv="카프 레이즈"]') }; })()`);
  ok(cc.img === IMG["c3.png"] && /0:20/.test(cc.pl) && /장면 3\/5/.test(cc.t) && /발끝으로 끝까지/.test(cc.t) && cc.mini && cc.more, "카프 카드: " + JSON.stringify(cc).slice(0, 300));
  ok(!(await yt()).length, "누르기 전에 iframe");
  /* 풀업 — 턱걸이 자료의 후보 둘(와이드 · 내로우), 저절로 잇지 않음 */
  const pk = await ev(`[...document.querySelectorAll('${CARD("풀업")} [data-wpvcpick]')].map(b => b.dataset.wpvcpick + "|" + b.dataset.wpvcpf + "|" + !!b.querySelector('img'))`);
  ok(JSON.stringify(pk) === JSON.stringify(["턱걸이|와이드 풀업|true", "턱걸이|내로우 풀업|true"]) && !(await ev(`!!document.querySelector('${CARD("풀업")} [data-wpvslot]')`)), "풀업 후보: " + JSON.stringify(pk));
  if (SHOTS) { await ev(`(document.querySelector('${CARD("카프 레이즈")}').scrollIntoView({ block: "center" }), true)`); await sleep(300); await shot("48-cards-390"); }
  await click(`${CARD("풀업")} [data-wpvcpick="턱걸이"][data-wpvcpf="와이드 풀업"]`);
  await waitFor(`document.querySelector('${CARD("풀업")} [data-wpvcp]')`, 2000, "고른 뒤 카드");
  ok(JSON.parse(await ev(`localStorage.getItem("home.wpvpick")`))["풀업"] === "턱걸이|와이드 풀업" && /1:00/.test(await text(CARD("풀업"))) && /고른 연결/.test(await text(CARD("풀업"))), "고른 연결 · 시점: " + await text(CARD("풀업")));
  ok(await ev(`!!document.activeElement && !!document.activeElement.closest('${CARD("풀업")}')`), "고른 뒤 초점이 카드 밖");

  /* ④ 썸네일 ▶ — 카드 자리에서 그 장면(0:20)부터 · 탭 아래 층 · 아래 칸 안 열림 · 굴려도 따라감 */
  await click(`${CARD("카프 레이즈")} [data-wpvcp]`);
  await waitFor(`document.querySelector('#wpvp iframe')`, 3000, "▶ 재생기");
  let srcs = await yt();
  ok(srcs.length === 1 && /\/embed\/calfraise01\?start=20&autoplay=1/.test(srcs[0]), "카드 ▶ 시점: " + JSON.stringify(srcs));
  ok((await pm()) === "slot" && !(await ev(SH)) && await ev(`document.querySelector('${CARD("카프 레이즈")}').classList.contains('live') && document.getElementById('wpvp').dataset.where === "home" && +getComputedStyle(document.getElementById('wpvp')).zIndex < +getComputedStyle(document.querySelector('nav.tabs')).zIndex`), "카드 자리 재생: " + await pm());
  await waitFor(al(`${CARD("카프 레이즈")} .wpv-ct`), 2000, "카드 사진 자리에 겹침");
  await ev(`window.__ifr = document.querySelector('#wpvp iframe'), true`);
  await ev(`(scrollBy(0, 120), true)`); await waitFor(al(`${CARD("카프 레이즈")} .wpv-ct`), 2000, "굴린 뒤 따라감");
  /* 홈이 다시 그려져도(다른 기기 변경) 같은 iframe · 같은 자리 */
  await put(`checks/${TODAY}`, Object.assign({}, await woDay(), { updatedAt: new Date().toISOString() })); await sleep(600);
  ok(await ev(`window.__ifr === document.querySelector('#wpvp iframe')`) && (await pm()) === "slot", "다시 그린 뒤 재생기 바뀜");
  await waitFor(al(`${CARD("카프 레이즈")} .wpv-ct`), 2000, "다시 그린 뒤 자리");
  /* ⧉ 작은 창 → ↩ 자세(카드가 보이니 카드 자리로) — 같은 iframe */
  await click('#wpvp [data-wpvto="mini"]'); await sleep(150);
  ok((await pm()) === "mini" && await ev(`window.__ifr === document.querySelector('#wpvp iframe') && !document.querySelector('${CARD("카프 레이즈")}').classList.contains('live')`), "작은 창 · 같은 영상");
  ok(!(await ev(hit(R("#wpvp"), R("nav.tabs")))), "작은 창이 아래 탭을 가림");
  await click('#wpvp [data-wpvto="slot"]'); await sleep(200);
  ok((await pm()) === "slot" && !(await ev(SH)) && await ev(`window.__ifr === document.querySelector('#wpvp iframe')`), "↩ 자세 → 카드 자리: " + await pm());
  /* 풀업 카드 ⧉ 작게 — 바로 작은 창 · 재생기는 하나(다른 영상으로 바뀜) */
  await click(`${CARD("풀업")} [data-wpvcm]`); await sleep(200);
  srcs = await yt();
  ok((await pm()) === "mini" && srcs.length === 1 && /\/embed\/pullwide001\?start=60/.test(srcs[0]) && await ev(`document.querySelectorAll('#wpvp').length === 1`), "작게 바로 · 하나: " + JSON.stringify(srcs));

  /* ⑤ 세는 중 — 카드 ⧉ 작게 · 세기 단추 · 세트 완료 · 탭을 가리지 않음 · 실제로 셈 */
  await woClick('#wo-count [data-act="wctab"][data-v="r"]');
  await waitFor(`document.querySelector('#row-workout #wo-count [data-act="wcuse"][data-v="r:t48"]')`, 5000, "루틴 줄");
  await woClick('#wo-count [data-act="wcuse"][data-v="r:t48"]');
  await waitFor(`document.querySelectorAll('#wo-count .wc-row .wpv-c[data-wpvspot="list"] .wpv-cth').length === 2`, 3000, "세기 목록 카드 2");
  await woClick('#wo-count [data-act="wcstart"]');
  await waitFor(`document.querySelector('#wo-count .wc-big[data-act="wcinc"]')`, 3000, "큰 숫자");
  ok(await ev(`!!document.querySelector('#wo-count .wpv-c[data-wpvspot="run"] [data-wpvcm]')`), "세는 중 카드");
  for (const [w, h] of [[390, 844], [320, 640], [320, 568]]) {
    await size(w, h, true); await sleep(250);
    await ev(`(document.querySelector('#wo-count .wc-big').scrollIntoView({ block: "center" }), true)`); await sleep(150);
    await ev(`(document.querySelector('#wo-count .wpv-c[data-wpvspot="run"] [data-wpvcm]').click(), true)`); await sleep(250);
    ok((await pm()) === "mini" && /\/embed\/calfraise01\?start=20/.test((await yt())[0] || ""), w + " 세는 중 작게: " + await pm());
    const cov = await ev(`({ big: ${hit(R("#wpvp"), R("#wo-count .wc-big"))}, done: ${hit(R("#wpvp"), R("#wo-count #wc-done"))}, pm: ${hit(R("#wpvp"), R("#wo-count .wc-pm"))}, tabs: ${hit(R("#wpvp"), R("nav.tabs"))},
      inView: (() => { const r = document.getElementById('wpvp').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; })(),
      tools: [...document.querySelectorAll('#wpvp button')].filter(b => b.getClientRects().length).map(b => Math.round(b.getBoundingClientRect().height) + "/" + Math.round(b.getBoundingClientRect().right)) })`);
    if (w === 320) {
      const hiddenControls = await ev(`[...document.querySelectorAll("#wo-count .wc-tg button, #wo-count .wc-pm button, .anav-line [data-anav-go]")].filter(el=>{const r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;const hit=document.elementFromPoint(x,y);return r.width && y>0 && y<document.querySelector("nav.tabs").getBoundingClientRect().top && !el.contains(hit) && !(hit && hit.closest("nav.tabs, #anav-mini")) && !(el.closest(".anav-line") && document.querySelector("#anav-mini.on"))}).map(el=>el.getAttribute("aria-label"))`);
      ok(!hiddenControls.length, w+"×"+h+" 다른 단추가 가려짐 "+JSON.stringify(hiddenControls));   /* 2026-12-27 — 아래 탭 높이가 바뀌어 탭 경계에 반쯤 걸친 단추는 스크롤 위치 문제(작은 창 탓 아님) — 작은 창 · 다른 덮개만 센다. 작은 창이 윗줄 이동 단추를 덮으면 아래 이동 묶음(#anav-mini)이 대신 뜬다 — 그 밑에 걸친 −1 은 바로 아래에서 굴려 실제로 눌러 본다 */
    }
    ok(!cov.big && !cov.done && !cov.pm && !cov.tabs && cov.inView, w + " 작은 창이 세기 · 탭을 가림: " + JSON.stringify(cov));
    const n0 = +(await text('#wc-n'));
    const pt = await ev(`(() => { const r = document.querySelector('#wo-count .wc-big').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, e = document.elementFromPoint(x, y); return !!(e && e.closest('.wc-big')); })()`);
    ok(pt, w + " 세기 단추 가운데가 가려짐");
    await ev(`(document.querySelector('#wo-count .wc-big').click(), true)`); await sleep(100);
    ok(+(await text('#wc-n')) === n0 + 1 && (await pm()) === "mini", w + " 작은 창 띄운 채 세기: " + n0 + " → " + await text('#wc-n'));
    if (w === 320) {   /* 아래 탭에 반쯤 걸친 −1 · ＋1 — 굴려서 보이게 한 뒤 가운데를 실제로 눌러(터치) 숫자가 바뀌는지 (2026-12-27 Codex 검수 — 가림 예외만으로 끝내지 않기) */
      for (const [lab, d] of [["1 더하기", 1], ["1 빼기", -1]]) {
        await ev(`(document.querySelector('#wo-count .wc-pm [aria-label="${lab}"]').scrollIntoView({ block: "center" }), true)`); await sleep(500);
        const c = await ev(`(() => { const b = document.querySelector('#wo-count .wc-pm [aria-label="${lab}"]'), r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, e = document.elementFromPoint(x, y);
          return { x, y, mine: !!(e && b.contains(e)), by: e ? (e.closest('#wpvp') ? "작은 창" : e.closest('nav.tabs') ? "아래 탭" : e.className || e.tagName) : "없음", above: y < document.querySelector('nav.tabs').getBoundingClientRect().top }; })()`);
        ok(c.mine && c.above, w + "×" + h + " 굴린 뒤에도 " + lab + " 가 가려짐: " + JSON.stringify(c));
        const k0 = +(await text('#wc-n'));
        await P.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] });
        await P.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(250);
        ok(+(await text('#wc-n')) === k0 + d, w + "×" + h + " " + lab + " 실제 터치: " + k0 + " → " + await text('#wc-n'));
      }
      await ev(`(document.querySelector('#wo-count .wc-big').scrollIntoView({ block: "center" }), true)`); await sleep(300);
    }
    if (SHOTS) await shot("48-count-mini-" + w + "-" + h);
  }
  /* 작은 창 (2026-12-28 사진 두 장) — 영상만(바깥 도구 줄 없음) · 영상 위 어디를(단추 위도) 잡아도 끌기 · 놓은 자리는 이 기기에 · 끈 뒤 누름은 버림
     · 한 번 누르면 원형 단추 · 두 번 누르면 창 크기(화면 폭 - 20) · 옆으로 밀면 숨고 탭만 · 탭 누르면 다시 */
  await ev(`(window.__pd = (el, t, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: 7, bubbles: true, button: 0, isPrimary: true, clientX: x, clientY: y })), true)`);
  const box = `(() => { const p = document.getElementById('wpvp'), r = p.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 && r.bottom <= innerHeight + 0.5, vw: innerWidth, cls: p.className, ls: localStorage.getItem("home.wpvmini") }; })()`;
  const mn = await ev(`(() => { const p = document.getElementById('wpvp'), r = p.getBoundingClientRect(), f = p.querySelector('.wpvp-f').getBoundingClientRect(), cs = s => getComputedStyle(p.querySelector(s));
    return { h: Math.round(r.height), fh: Math.round(f.height), bar: cs('.wpvp-bar').display, foot: cs('.wpvp-foot').display, ov: cs('.vf-mini').opacity, pe: cs('.vf-pp').pointerEvents, drag: cs('.vf-drag').display, tab: cs('.vf-tab').display }; })()`);
  ok(mn.bar === "none" && mn.foot === "none" && Math.abs(mn.h - mn.fh) <= 1 && mn.ov === "0" && mn.pe === "none" && mn.drag === "block" && mn.tab === "none", "작은 창 = 영상만(단추는 평소 안 보이고 안 눌림): " + JSON.stringify(mn));
  const b0 = await ev(box);
  const dragged = await ev(`(() => { const p = document.getElementById('wpvp'), pp = p.querySelector('.vf-pp'), r = pp.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    __pd(pp, "pointerdown", x, y); __pd(p, "pointermove", x - 40, y - 60); __pd(p, "pointermove", p.offsetWidth / 2 + 12, 150); __pd(p, "pointerup", p.offsetWidth / 2 + 12, 150);
    const c = new MouseEvent("click", { bubbles: true, cancelable: true }); pp.dispatchEvent(c); return c.defaultPrevented; })()`);
  const dr = await ev(box);
  ok(dr.l <= 20 && dr.t < 200 && dr.in && dr.ls && dragged && (await pm()) === "mini", "재생 단추 위에서 잡아 끌어 옮김(끈 뒤 누름은 버림): " + JSON.stringify([b0, dr, dragged]));
  await sleep(500);
  const tap = `(() => { const d = document.querySelector('#wpvp .vf-drag'), r = d.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 3; __pd(d, "pointerdown", x, y); __pd(d, "pointerup", x, y); return true; })()`;
  await ev(tap); await sleep(400);
  const sh = await ev(`(() => { const p = document.getElementById('wpvp'), cs = s => getComputedStyle(p.querySelector(s)); return { show: p.classList.contains('vf-show'), live: p.classList.contains('vf-live'), ov: cs('.vf-mini').opacity, pe: cs('.vf-pp').pointerEvents, x: p.querySelector('.vf-x').getBoundingClientRect().left - p.getBoundingClientRect().left, h: p.querySelector('.vf-home').getBoundingClientRect().right - p.getBoundingClientRect().right }; })()`);
  ok(sh.show && sh.live && sh.ov === "1" && sh.pe === "auto" && sh.x < 12 && sh.h > -12, "한 번 누르면 원형 단추(✕ 왼쪽 위 · 원래 화면 오른쪽 위): " + JSON.stringify(sh));
  await sleep(400); await ev(tap); await sleep(80); await ev(tap); await sleep(350);
  const bg = await ev(box);
  ok(/vf-big/.test(bg.cls) && Math.abs(bg.w - Math.min(bg.vw - 20, 560)) <= 1 && bg.in && (await pm()) === "mini", "두 번 누르면 창이 화면 폭 - 20(최대 560)으로: " + JSON.stringify(bg));
  await sleep(400); await ev(tap); await sleep(80); await ev(tap); await sleep(350);
  const sm = await ev(box);
  ok(!/vf-big/.test(sm.cls) && sm.w < bg.w && sm.in, "또 두 번 = 다시 작게: " + JSON.stringify(sm));
  await sleep(500);
  await ev(`(() => { const p = document.getElementById('wpvp'), d = p.querySelector('.vf-drag'), r = p.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    window.__ifr2 = p.querySelector('iframe'); __pd(d, "pointerdown", x, y); __pd(p, "pointermove", x + 30, y); __pd(p, "pointermove", innerWidth + 400, y); __pd(p, "pointerup", innerWidth + 400, y); return true; })()`); await sleep(350);
  const tk = await ev(`(() => { const p = document.getElementById('wpvp'), r = p.getBoundingClientRect(), t = p.querySelector('.vf-tab'), tr = t.getBoundingClientRect(), e = document.elementFromPoint(innerWidth - 8, tr.top + tr.height / 2);
    return { cls: p.className, l: Math.round(r.left), vw: innerWidth, tab: getComputedStyle(t).display, tl: Math.round(tr.left), tw: Math.round(tr.width), hit: !!(e && t.contains(e)), same: !!window.__ifr2 && window.__ifr2 === p.querySelector('iframe') }; })()`);
  ok(/vf-tucked/.test(tk.cls) && tk.tab !== "none" && tk.tl === tk.vw - 26 && tk.tw === 26 && tk.hit && tk.same && (await pm()) === "mini", "오른쪽 밖으로 밀면 숨고 가장자리에 탭만(같은 영상 계속): " + JSON.stringify(tk));
  await sleep(500); await ev(`(document.querySelector('#wpvp .vf-tab').click(), true)`); await sleep(350);
  const ut = await ev(box);
  ok(!/vf-tucked/.test(ut.cls) && ut.in && Math.abs(ut.l + ut.w - ut.vw + 4) <= 1 && (await pm()) === "mini", "탭 누르면 다시 나옴(오른쪽 가장자리): " + JSON.stringify(ut));
  await ev(`localStorage.removeItem("home.wpvmini"), true`);

  /* ⑥ 쉬는 중 — 다음 운동 카드 ▶ 는 그 자리에서 · 쉬는 시간 계속 · 기록 1세트 */
  await size(390, 844, true); await sleep(200);
  const log0 = (await woLog()).length;
  await woClick('#wo-count #wc-done');
  await waitFor(`document.getElementById('wc-left')`, 4000, "쉬는 시간");
  ok(await ev(`!!document.querySelector('#wo-count .wc-pv .wpv-c[data-wpvspot="rest"] .wpv-cl')`) && /다음 운동/.test(await text('#wo-count .wc-pv')), "쉬는 중 카드: " + await text('#wo-count .wc-pv'));
  const l0 = await text('#wc-left');
  await click('#wo-count .wc-pv [data-wpvcp]'); await sleep(250);
  ok((await pm()) === "slot" && await ev(`document.querySelector('#wo-count .wc-pv .wpv-c').classList.contains('live')`), "쉬는 중 카드 자리 재생: " + await pm());
  await sleep(2100);
  ok((await text('#wc-left')) !== l0 && (await woLog()).length === log0 + 1, "쉬는 시간 · 기록: " + l0 + " → " + await text('#wc-left') + " · " + (await woLog()).length);
  await click('#wpvp [data-wpvpx]');
  ok(!(await yt()).length && (await pm()) === "", "✕ 멈춤");

  /* ⑦ 아래 칸 — 사진 아무 곳이나 누르면 ▶(그 자리) · ⧉ 작게 바로 */
  await click(`${CARD("카프 레이즈")} .wpv-b`); await waitFor(`${SH} && document.querySelector('#wpv .wpv-slot.can')`, 3000, "아래 칸");
  ok(await ev(`document.querySelector('#wpv [data-wpvsc="2"]').getAttribute('aria-pressed') === "true"`), "카드가 보이던 장면(3/5)으로 열림");
  await ev(`(document.querySelector('#wpv .wpv-slot img').click(), true)`); await sleep(200);
  ok((await pm()) === "slot" && /\/embed\/calfraise01\?start=20/.test((await yt())[0] || "") && await ev(`document.getElementById('wpvp').dataset.where === "sheet"`), "사진 누르기 → 칸 안 재생: " + await pm());
  await click('#wpvp [data-wpvpx]');
  await click('#wpv [data-wpvmini]'); await sleep(200);
  ok((await pm()) === "mini" && (await yt()).length === 1 && await ev(SH), "칸에서 ⧉ 작게: " + await pm());
  await click('#wpv [data-wpvx]'); await waitFor(`!${SH}`, 2000);
  ok((await pm()) === "mini", "칸 닫아도 작은 창");
  await click('#wpvp [data-wpvpx]');

  /* ⑧ 320 · 390 — 카드 넘침 · 겹침 · 누를 곳 44px (기록 묶음 · 세기 줄 · 세는 중 · 쉬는 중) */
  for (const w of [320, 390]) {
    await size(w, 740, true); await sleep(250);
    const r = await ev(`(() => { const C = [...document.querySelectorAll('#row-workout .wpv-c')].filter(c => c.getClientRects().length);
      return { n: C.length, over: document.documentElement.scrollWidth - innerWidth,
        out: C.filter(c => c.getBoundingClientRect().right > innerWidth + 0.5).length,
        lap: C.filter(c => { const t = c.querySelector('.wpv-ct'), b = c.querySelector('.wpv-cb'); if (!t || !b || c.classList.contains('live')) return false; const x = t.getBoundingClientRect(), y = b.getBoundingClientRect(); return x.right > y.left + 0.5 && x.bottom > y.top + 0.5; }).length,
        small: C.flatMap(c => [...c.querySelectorAll('button')]).filter(b => b.getClientRects().length).filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map(b => (b.className || "") + ":" + Math.round(b.getBoundingClientRect().width) + "x" + Math.round(b.getBoundingClientRect().height)),
        bOut: C.flatMap(c => [...c.querySelectorAll('button')]).filter(b => b.getClientRects().length && b.getBoundingClientRect().right > b.closest('.wpv-c').getBoundingClientRect().right + 0.5 && !b.closest('.wpv-cc')).length }; })()`);
    ok(r.n >= 3 && r.over <= 0 && !r.out && !r.lap && !r.small.length && !r.bOut, w + "px 카드: " + JSON.stringify(r));
    if (SHOTS) { await ev(`(document.querySelector('#wo-count .wc-pv .wpv-c').scrollIntoView({ block: "center" }), true)`); await sleep(200); await shot("48-rest-card-" + w); }
  }
  await size(390, 844, true);

  /* ⑨ 실패 · ↻ · 인터넷 돌아옴 — 새로 열고(자료 없음) 받기 실패 → 카드에 안내 · 다시 */
  await home("#today/routine");
  await put("marks/woplans", WPL); await put("ps.pref/main", { ffav: [], hidden: [] }); await put("ps.data/main", DATA);   /* 저장한 루틴이 있으면 바로 세기 첫 탭 = 내 루틴(부위별 목록을 따로 안 받음) */
  const d1 = await woDay(); await put(`checks/${TODAY}`, Object.assign({}, d1, { updatedAt: new Date().toISOString(), notes: Object.assign({}, d1.notes || {}, { workout: Object.assign({}, (d1.notes || {}).workout || {}, { sets: "카프 레이즈 20", log: LOG.slice(0, 1) }) }) }));
  await ev(`localStorage.setItem("__fail", JSON.stringify({ get: "ps.data/" })), true`);
  await click('#row-workout [data-act="openrow"]'); await waitFor(woVis, 4000, "운동 칸 펼침");
  await waitFor(`/못 받았어요/.test((document.querySelector('${CARD("카프 레이즈")}') || {}).textContent || "") && document.querySelector('${CARD("카프 레이즈")} [data-wpvcre]')`, 5000, "실패 카드 · ↻");
  await sleep(800);
  const g1 = await got();
  ok(g1 === 1, "실패 뒤 저절로 다시 받음: " + g1);
  await ev(`localStorage.removeItem("__fail"), window.dispatchEvent(new Event("online")), true`);
  await waitFor(`document.querySelector('${CARD("카프 레이즈")} .wpv-cth img')`, 4000, "인터넷 돌아오면 다시 받음");
  ok((await got()) === 2, "다시 받은 횟수: " + await got());
  await ev(`localStorage.setItem("__fail", JSON.stringify({ get: "ps.data/" })), true`);

  const wl = await ev(`window.__FAKELOG.filter(x => x[0] !== "get" && /^(ps\\.|marks\\/)/.test(x[1])).map(x => x.join(" "))`);
  ok(!wl.length, "자세 카드가 서버에 씀: " + JSON.stringify(wl));
  await ev(`localStorage.removeItem("__fail"), true`);
  await size(1280, 900);
});

await test(49, "지출 고치기(2027-01-01) — ✎ 로 그 줄 값 불러오기 · 금액 · 예산 항목 · 장부 고쳐 저장 · 같은 id · 줄 수 그대로 · 다른 줄 그대로 · 취소 · 지우기 그대로 · 폰 44px", async () => {
  const YM = TODAY.slice(0, 7), DK = `checks/${TODAY}`;
  const FIN = { month: YM, books: { 가계: { items: [{ cls: "의무", item: "식비", budget: 100000, spent: 0 }, { cls: "의무", item: "외식", budget: null, spent: 0 }], spent: 0, budget: 100000, q: 0 }, 기업: { items: [{ cls: "의무", item: "구독료", budget: null, spent: 0 }], spent: 0, budget: null, q: 0 } } };
  const SP = [{ id: "sp-a", item: "시험 점심", amount: 9000, book: "가계", pay: "카드", cat: "의무|식비" }, { id: "sp-b", item: "시험 커피", amount: 4500, book: "가계", pay: "카드" }];
  await size(390, 844, true); await home("#today/routine");
  await ev(`(window.__fakeRemoteSet("fin/${YM}", ${JSON.stringify(FIN)}), window.__fakeRemoteSet(${JSON.stringify(DK)}, ${JSON.stringify({ date: TODAY, items: { spend: true }, notes: {}, meals: [], spend: SP })}), true)`);
  await home("#today/routine", false);
  const spVis = `(() => { const b = document.querySelector('#row-spend [data-act="spendedit"]'); return !!(b && b.getBoundingClientRect().width); })()`;
  if (!(await ev(spVis))) await click('#row-spend [data-act="openrow"]');
  await waitFor(spVis, 4000, "지출 칸 펼침");
  await waitFor(`document.querySelectorAll('#row-spend [data-act="spendedit"]').length === 2 && document.getElementById('f-p-cat')`, 5000, "지출 줄 ✎ 두 개 · 예산 항목 칸");
  const sz = await ev(`[...document.querySelectorAll('#row-spend .spend-acts .x')].map(b => { const r = b.getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); })`);
  ok(sz.length === 4 && sz.every(v => v >= 44), "폰 단추 44px: " + sz);
  const setv = (id, v) => ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); if (!e) return false; e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  const vals = () => ev(`["f-p-item", "f-p-amt", "f-p-book", "f-p-pay", "f-p-cat"].map(i => (document.getElementById(i) || {}).value)`);
  /* 취소 — 칸이 비고 「지출 추가」로 돌아옴, 저장 없음 */
  await click('#row-spend [data-act="spendedit"][data-id="sp-b"]');
  await waitFor(`document.querySelector('#row-spend [data-act="spendsave"]')`, 3000, "고친 내용 저장 단추");
  ok(JSON.stringify(await vals()) === JSON.stringify(["시험 커피", "4500", "가계", "카드", ""]), "불러온 값: " + await vals());
  await click('#row-spend [data-act="spendcancel"]');
  await waitFor(`document.querySelector('#row-spend [data-act="spendadd"]') && !document.querySelector('#row-spend [data-act="spendsave"]')`, 3000, "취소 뒤 추가 단추");
  ok((await vals())[0] === "" && (await vals())[1] === "", "취소 뒤 칸이 비지 않음: " + await vals());
  ok(JSON.stringify((await doc(DK)).spend) === JSON.stringify(SP), "취소했는데 저장됨");
  /* 고치기 — 금액 · 예산 항목(식비 → 외식) */
  await click('#row-spend [data-act="spendedit"][data-id="sp-a"]');
  await waitFor(`document.getElementById('f-p-cat') && document.getElementById('f-p-cat').value === "의무|식비"`, 3000, "고를 예산 항목 불러옴");
  await setv("f-p-amt", "12000"); await setv("f-p-cat", "의무|외식");
  await click('#row-spend [data-act="spendsave"]');
  await waitFor(`(() => { const d = (window.__fakeDocs()[${JSON.stringify(DK)}] || {}).data; const a = d && d.spend.find(x => x.id === "sp-a"); return a && a.amount === 12000 && a.cat === "의무|외식"; })()`, 4000, "고친 금액 · 항목 저장");
  let d = await doc(DK);
  ok(d.spend.length === 2 && d.spend[0].id === "sp-a" && d.spend[0].item === "시험 점심" && JSON.stringify(d.spend[1]) === JSON.stringify(SP[1]), "줄 수 · id · 다른 줄: " + JSON.stringify(d.spend));
  ok(/시험 점심/.test(await text('#row-spend .entries')) && /12,000원/.test(await text('#row-spend .entries')) && /외식/.test(await text('#row-spend .entries')), "고친 줄이 화면에 안 보임");
  ok(await ev(`!!document.querySelector('#row-spend [data-act="spendadd"]')`) && (await vals())[1] === "", "저장 뒤 칸이 비고 추가 단추로");
  /* 고치는 중 Enter = 저장(새 줄 안 생김) */
  await click('#row-spend [data-act="spendedit"][data-id="sp-b"]');
  await waitFor(`document.querySelector('#row-spend [data-act="spendsave"]')`, 3000, "Enter 시험 고치기 열림");
  await setv("f-p-amt", "4800");
  await ev(`(document.getElementById("f-p-amt").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })), true)`);
  await waitFor(`(() => { const d = (window.__fakeDocs()[${JSON.stringify(DK)}] || {}).data; return d && d.spend.length === 2 && d.spend[1].id === "sp-b" && d.spend[1].amount === 4800; })()`, 4000, "Enter 로 같은 줄 저장 · 줄 수 2");
  await waitFor(`document.querySelector('#row-spend [data-act="spendadd"]')`, 3000, "Enter 저장 뒤 추가 단추");
  /* 다른 기기에서 고치던 줄을 지움 → 칸이 비고 추가 모드(지운 값으로 다시 생기지 않음) */
  await click('#row-spend [data-act="spendedit"][data-id="sp-b"]');
  await waitFor(`document.querySelector('#row-spend [data-act="spendsave"]')`, 3000, "원격 삭제 시험 고치기 열림");
  const keep = await doc(DK);
  await ev(`(window.__fakeRemoteSet(${JSON.stringify(DK)}, ${JSON.stringify({ date: TODAY, items: { spend: true }, notes: {}, meals: [], spend: [] })}), true)`);
  await sleep(500);   /* 쓰는 칸에 커서가 있으면 화면을 다시 안 그릴 수 있음 — 그때 저장을 눌러도 지운 줄이 새로 생기지 않아야 함 */
  if (await ev(`!!document.querySelector('#row-spend [data-act="spendsave"]')`)) await click('#row-spend [data-act="spendsave"]');
  await waitFor(`document.querySelector('#row-spend [data-act="spendadd"]') && !document.querySelector('#row-spend [data-act="spendsave"]')`, 4000, "원격 삭제 뒤 추가 모드");
  ok(((await doc(DK)) || { spend: [1] }).spend.length === 0, "원격에서 지운 줄이 다시 생김: " + JSON.stringify(await doc(DK)));
  ok(JSON.stringify((await vals()).slice(0, 2)) === JSON.stringify(["", ""]), "원격 삭제 뒤 칸에 값이 남음: " + await vals());
  await ev(`(window.__fakeRemoteSet(${JSON.stringify(DK)}, ${JSON.stringify(keep)}), true)`);
  await waitFor(`document.querySelectorAll('#row-spend [data-act="spendedit"]').length === 2`, 4000, "두 줄 되돌림");
  /* 장부 바꾸기 — 기업 · 항목 안 고르면 cat 없앰(맥이 분류) */
  await click('#row-spend [data-act="spendedit"][data-id="sp-a"]');
  await waitFor(`document.querySelector('#row-spend [data-act="spendsave"]')`, 3000, "다시 고치기");
  await setv("f-p-book", "기업"); await sleep(150);
  await waitFor(`document.getElementById('f-p-cat') && [...document.getElementById('f-p-cat').options].some(o => o.value === "의무|구독료")`, 3000, "기업 항목 목록");
  await setv("f-p-cat", "");
  await click('#row-spend [data-act="spendsave"]');
  await waitFor(`(() => { const a = ((window.__fakeDocs()[${JSON.stringify(DK)}] || {}).data || { spend: [] }).spend.find(x => x.id === "sp-a"); return a && a.book === "기업" && !("cat" in a); })()`, 4000, "장부 바꿔 저장 · 항목 비움");
  d = await doc(DK); ok(d.spend.length === 2 && d.spend[0].amount === 12000, "장부 바꾸기에서 금액 · 줄 수: " + JSON.stringify(d.spend));
  /* 고치는 줄을 지우면 고치기 칸도 닫힘 */
  await click('#row-spend [data-act="spendedit"][data-id="sp-b"]');
  await waitFor(`document.querySelector('#row-spend [data-act="spendsave"]')`, 3000, "고치기 열림");
  await ev(`(window.confirm = () => true, true)`);
  await click('#row-spend [data-act="spenddel"][data-id="sp-b"]');
  await waitFor(`((window.__fakeDocs()[${JSON.stringify(DK)}] || {}).data || { spend: [1, 2] }).spend.length === 1`, 4000, "지우기 그대로");
  await waitFor(`document.querySelector('#row-spend [data-act="spendadd"]') && !document.querySelector('#row-spend [data-act="spendsave"]')`, 3000, "지운 줄의 고치기 칸 닫힘");
  ok(JSON.stringify((await vals()).slice(0, 2)) === JSON.stringify(["", ""]), "지운 줄 값이 칸에 남음(다시 추가될 수 있음): " + await vals());
  await shot("49-spend-edit-390");
  await size(1280, 900);
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
