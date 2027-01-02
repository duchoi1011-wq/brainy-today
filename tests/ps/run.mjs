#!/usr/bin/env node
/* 운동 자세 교과서(첫 화면) 회귀 확인 — 임시 폴더에 조립한 pose/ 를 머리 없는 Chrome 으로 연다(tests/ps/build.mjs · 저장소 조립본은 안 건드림).
   서버(Supabase)만 가짜(tests/px/fake-supabase.js), 바깥 연결 막음, 카메라는 열지 않는다 — getUserMedia 를 부르면 실패로 센다.
   돌리기: node tests/ps/run.mjs        (한 가지만: node tests/ps/run.mjs 3)
   1 첫 화면 = 교과서(폰 390) · 2 앞뒤 쪽 · 읽던 쪽 이어 읽기 · 3 이 자세로 운동 → 카메라 화면(카메라 안 켬) · 4 ＋오늘 · ★ 저장
   5 기존 탭(오늘 · 운동 · 정보 정리 · 기록 · 운동 화면) 그대로 · 6 맥 1280 두 칸 · 7 없는 쪽 · 사진 없는 쪽 · 9 머리말 × 공통 이동(뒤 · 앞 · ⌂) × 받침 묶음 — 320~1280 · 터치 · 홈 하나 · 맥 목차
   10 습관 루틴 · 11 오늘 운동 루틴(홈 woPlan · 세트 체크) · 12 같은 운동 두 자세 따로(루틴 · 세트 · 다시 열기 · 카메라 · 홈 단독 줄 · 세트 빼기 습관 카운트)
   13 🔢 카운팅 탭(#go — 가운데 탭 · 목록 고르기 · 원본 그대로 · 목록만으론 기록 0 · 이름 저장 · 큰 숫자 0부터(목표 횟수 없음) · 다시 열기 · 세트 완료 한 번 · 쉬는 시간 · 취소 · 번호표 중복 막기 · 카메라 이어 세기) · 8 콘솔 오류 0
   14 🔢 카운팅 무게 · 횟수 빠른 고르기(홈 「운동」 칸처럼 — 지난 기록 같은 줄만 · 칩 · ±1kg 소수 · ±5 · 직접 · 같은 무게 불러오기(횟수는 0부터) · 줄 중량 먼저 · 고르기만으론 기록 0)
   20 🔢 카운팅 첫 화면(2026-12-27 13:13 — 찾기 한글 조합 DOM 그대로 · 조합 중 서버 변경 · 부위별 ☆/★ · 숨김 그대로 · 부위 · 모두 담기 · 중량 직접 · 루틴 이름 Enter · 루틴 ★ · 덮어쓰기 · 사본 · 0부터 · 320)
   15 🧊 3D 동작 보기(#3d — 교과서에서 열기 · 그림 · 앞/옆/뒤 · 끌어 돌리기 · 슬라이더 · 느리게 재생/정지 · 비교 예시 · 발 고정 · 키 · 나가기 · 다시 열기 · 자료 없이 · 320/1280)
   16 ▶ 앱 안 영상 재생(교과서 사진 위 ▶ · 장면마다 그 시점 · 출처 정확히(장면 출처 · 모르는 출처는 안 메움 · 출처 없으면 운동 첫 영상) · 누르기 전 iframe/요청 0 · youtube-nocookie playsinline · 재생기 하나 · 다시 그려도 유지 · 닫기 · Esc · 뒤로 · 화면 바꾸면 작은 창(✕ 로만 멈춤) · 초점 돌려줌 · 원본 링크 · 자세 카드 · 영상 정리 · 320/1280)
   18 사진 자리 재생 · 세 크기 · 작은 창(사진 본체 · ▶ = 그 자리 · ⤢ 중간 · ⛶ 전체 · ↩ 사진 자리 · 🔍 정지 사진 — 같은 iframe 그대로 · 다시 그리기 · 화면 밖 스크롤 · 다른 화면 = 작은 창 · 끌기 · 화살표 · 하단 탭 · 아래 고정 단추 안 가림 ·
      줄(운동 목록 · 오늘 ★) ▶ = 줄 아래 · 장면 칸 200px · 카메라 시범 사진 · 끝 3초 전부터(같은 영상 길이만) · 👤 YouTube 내 계정(켜기 · 끄기 · 다시 틀기 · 공식 로그인 · 계정 전환 · 원본 · 로그아웃 방법) · 320)
   17 같은 동작 · 타깃 비교(타깃 칩 · 방법 차이 · 출처 따로 — 채널 · 영상 id 먼저 · 「(글)」은 보이는 이름만 · 키 그대로 · 기준 먼저) · 영상 안 목차(같은 영상 id 를 모든 운동에서 시간 순서로 · 숨김 빼고)
   19 전완 운동 자세 고르기 목록(세부 부위 전완 + 위키 전완근 운동일 때만 — 설정 없이 첫 화면 목록 · 한 줄 · 이름 = 그 자세 하나만 · 앞뒤 · 목록 복귀 · 다른 칸은 그 화면에서만 · 다른 운동 그대로 · 320/1280)
   21 교과서 = 자세 + 정보 글 · 찾기 하나(#find) · 22 루틴·★ 관리(#today) · 23 세부 부위 보이기 · 24 💪 내 몸(#body — 계산만은 tests/ps/body.cjs) (2026-12-28)
   SHOT=폴더 를 주면 13 · 14 · 15 · 19 의 폰 화면을 그 폴더에 png 로 남긴다(눈으로 보기용) */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED, ORDER } from "./fixtures.mjs";
import { buildTemp } from "./build.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), REPO = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = (process.argv[2] || "").split(",").filter(Boolean);   // 번호 하나나 여럿(「1,2,8」) — 셋으로 나눠 같이 돌릴 때는 콘솔 오류를 보는 8을 묶음마다 넣는다
const B = buildTemp(REPO), ROOT = B.dir;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
const P = await openPage(chrome.port);
const logs = [], ytReq = [];   // ytReq = 유튜브로 나간 요청(시험은 막지만 몇 번 나가려 했는지 센다 — 누르기 전엔 0이어야)
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + ((e.exceptionDetails.exception || {}).description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/youtube|youtu\.be|ytimg|googlevideo/.test(u)) ytReq.push(u);
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
/* 카메라는 절대 안 연다 — 부르면 기록만 하고 거절 */
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = () => true;
  window.__gum = 0; if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { window.__gum++; return Promise.reject(new Error("시험 — 카메라 안 엶")); };` });

const ev = x => P.evaluate(x);
async function size(width, height) { await P.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: width < 700 }); }
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function go(hash = "", { fresh = false } = {}) {
  if (fresh) { await P.send("Page.navigate", { url: BASE + "/pose/index.html" }); await sleep(300); await ev("localStorage.clear(), sessionStorage.clear(), true"); }
  await P.send("Page.navigate", { url: "about:blank" }); await sleep(50);
  await P.send("Page.navigate", { url: BASE + "/pose/index.html?r=" + Date.now() + hash }); await sleep(200);
  await waitFor(`window.PS_APP && PS_APP.data()`, 8000, "운동 자료");
  await sleep(150);
}
const title = () => ev(`((document.querySelector('.bk-title') || {}).firstChild || {}).textContent || ""`).then(t => t.trim());   // 형 알약 글은 빼고 자세 이름만
const fdb = () => ev(`JSON.parse(localStorage.getItem("__fakedb") || "{}")`);
const results = [];
async function test(no, name, fn) {
  if (ONLY.length && !ONLY.includes(String(no))) return;
  try { await fn(); results.push([no, name, "통과"]); } catch (e) { results.push([no, name, "실패 — " + e.message]); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };

await size(390, 844);
await test(1, "첫 화면 = 교과서 (폰 390)", async () => {
  await go("", { fresh: true });
  await waitFor(`document.querySelector('.bk-page')`, 6000, "교과서 쪽");
  const r = await ev(`(() => { const on = document.querySelector('#tabbar a.on'), cta = document.querySelector('.bk-cta'), tb = document.getElementById('tabbar'), img = document.querySelector('.bk-media img');
    const c = cta.getBoundingClientRect(), t = tb.getBoundingClientRect();
    return { tab: on && on.dataset.v, tabs: [...document.querySelectorAll('#tabbar a')].map(a => a.dataset.v), sw: document.documentElement.scrollWidth, iw: innerWidth,
      ctaIn: c.top >= 0 && c.bottom <= t.top + 1, ctaTxt: cta.textContent, imgTop: img ? img.getBoundingClientRect().top : 9999, ih: innerHeight,
      read: !!document.querySelector('.bk-read [data-learnpick], .bk-read[data-learnpick]'), coach: !!document.querySelector('.bk-read .coach'), cur: document.querySelector('.bk-cur').textContent }; })()`);
  ok(r.tab === "book", "켜진 탭 " + r.tab);
  ok(JSON.stringify(r.tabs) === JSON.stringify(["book", "today", "go", "ex", "body"]), "탭 " + r.tabs);
  ok(await title() === "풀 스쿼트", "첫 쪽(★ 자세) " + await title());
  ok(r.sw <= r.iw, `가로 넘침 ${r.sw}>${r.iw}`);
  ok(r.ctaIn, "아래 고정 단추가 탭 줄 위 첫 화면 안에 없음");
  ok(/이 자세로 운동하기/.test(r.ctaTxt), "단추 글 " + r.ctaTxt);
  ok(r.imgTop < r.ih * 0.75, "사진이 첫 화면 위쪽에 안 보임 " + r.imgTop);
  ok(r.read && r.coach, "읽기 칸 · 트레이너 설명");
});
await test(2, "앞뒤 쪽 · 읽던 쪽 이어 읽기", async () => {
  await go("#book/" + encodeURIComponent("런지"));
  ok(await title() === "맨 아래 자세", "운동 주소 → 첫 자세 " + await title());
  await ev(`document.querySelector('.bk-nav .nx').click(), true`); await sleep(250);
  ok(await title() === "백 런지", "다음 → " + await title());
  await ev(`document.querySelector('.bk-nav .pv').click(), true`); await sleep(250);
  ok(await title() === "맨 아래 자세", "이전 → " + await title());
  ok((await ev(`location.hash`)).startsWith("#book/"), "주소");
  const seen = []; await go("#book/" + encodeURIComponent(ORDER[0][0]) + "/f/" + encodeURIComponent(ORDER[0][1]));
  for (let k = 0; k < ORDER.length; k++) { seen.push(await title()); if (k < ORDER.length - 1) { await ev(`document.querySelector('.bk-nav .nx').click(), true`); await sleep(200); } }
  ok(JSON.stringify(seen) === JSON.stringify(ORDER.map(x => x[1].replace(/\s*\(글\)$/, ""))), "차례 " + seen.join(" → "));   // 보이는 이름은 「(글)」 없이
  ok(await ev(`!document.querySelector('.bk-nav .nx')`), "마지막 쪽에 다음 단추");
  await go("");   // 주소 없이 다시 열면 읽던 쪽
  ok(await title() === ORDER[ORDER.length - 1][1], "이어 읽기 " + await title());
  await ev(`document.querySelector('.bk-toc summary').click(), true`); await sleep(100);
  const toc = await ev(`[...document.querySelectorAll('.bk-toc .bk-tg')].map(x => x.textContent)`);
  ok(toc[0].startsWith("★ 내 자세") && toc.slice(1).join("|") === "1장 · 하체|2장 · 등|3장 · 팔", "목차 " + toc);
  await ev(`[...document.querySelectorAll('.bk-toc nav a')].find(a => a.textContent.includes("런지")).click(), true`); await sleep(250);
  ok(await title() === "맨 아래 자세", "목차 → 런지 " + await title());
});
await test(3, "이 자세로 운동하기 → 카메라 화면 (카메라는 안 켬)", async () => {
  await go("#book/" + encodeURIComponent("런지") + "/f/" + encodeURIComponent("백 런지"));
  await ev(`document.querySelector('.bk-go').click(), true`); await sleep(300);
  const r = await ev(`({ h: decodeURIComponent(location.hash), cgo: !!document.getElementById('cgo'), form: (document.getElementById('cform') || {}).value, gum: window.__gum })`);
  ok(r.h === "#cam/x/런지/백 런지", "주소 " + r.h);
  ok(r.cgo && r.form === "백 런지", "카메라 화면 · 기준 자세 " + r.form);
  ok(r.gum === 0, "카메라를 열려고 함 " + r.gum);
});
await test(4, "＋ 오늘 · ☆ 내 자세 저장", async () => {
  await go("#book/" + encodeURIComponent("런지") + "/f/" + encodeURIComponent("맨 아래 자세"));
  await ev(`document.querySelector('.bk-cta [data-today]').click(), true`);
  await waitFor(`document.querySelector('.bk-cta a[href="#today"]')`, 3000, "✓ 오늘로 바뀜");
  await sleep(200);
  const d = await fdb(), plan = Object.entries(d).find(([p]) => p.startsWith("ps.plan/"));
  ok(plan && plan[1].data.items.some(x => x.ex === "런지" && x.form === "맨 아래 자세"), "ps.plan 저장");
  await ev(`document.querySelector('.bk-head .star').click(), true`); await sleep(300);
  const p2 = (await fdb())["ps.pref/main"].data.ffav;
  ok(p2.includes("런지|맨 아래 자세"), "★ 저장 " + p2);
  ok(await ev(`document.querySelector('.bk-head .star').getAttribute('aria-pressed')`) === "true", "★ 표시");
});
await test(5, "기존 화면 그대로 (오늘 · 운동 · 자세 카드 · 정보 정리 · 기록)", async () => {
  for (const [h, sel, txt] of [["#today", "main", "오늘 ·"], ["#ex", "main", "전체 운동"], ["#ex/" + encodeURIComponent("런지"), ".seg", "자세"], ["#info", "main", "정리 글"], ["#log", "main", "기록"], ["#ex/" + encodeURIComponent("런지") + "/f/" + encodeURIComponent("백 런지"), ".form.focus", "이 자세로 카메라"]]) {
    await go(h);
    const t = await ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
    ok(t.includes(txt), `${h} 에 「${txt}」 없음`);
    ok(await ev(`!document.querySelector('.bk-page')`), h + " 에 교과서가 섞임");
  }
  await go("#today"); ok(await ev(`document.querySelector('#tabbar a.on').dataset.v`) === "today", "오늘 탭 켜짐");
});
await size(1280, 900);
await test(6, "맥 1280 — 목차 · 본문 두 칸", async () => {
  await go("#book/" + encodeURIComponent("덤벨 로우"));
  const r = await ev(`(() => { const t = document.querySelector('.bk-toc'), p = document.querySelector('.bk-page'), a = t.querySelector('[aria-current="page"]');
    const tr = t.getBoundingClientRect(), pr = p.getBoundingClientRect(), c = document.querySelector('.bk-cta').getBoundingClientRect(), tb = document.getElementById('tabbar').getBoundingClientRect();
    return { open: t.open, side: tr.right <= pr.left, top: Math.abs(tr.top - pr.top) < 4, cur: a && a.textContent, sw: document.documentElement.scrollWidth, iw: innerWidth, cta: c.bottom <= tb.top + 1, pw: pr.width }; })()`);
  ok(r.open && r.side && r.top, "두 칸 아님 " + JSON.stringify(r));
  ok(r.cur && r.cur.includes("원암 로우"), "목차 지금 쪽 " + r.cur);
  ok(r.sw <= r.iw && r.cta && r.pw >= 560, "넘침 · 단추 · 본문 폭 " + JSON.stringify(r));
});
await size(390, 844);
await test(7, "없는 쪽 · 사진 없는 쪽", async () => {
  await go("#book/" + encodeURIComponent("없는 운동"));
  ok((await ev(`document.querySelector('main').textContent`)).includes("못 찾았어요"), "없는 쪽 안내");
  await go("#book/" + encodeURIComponent("런지") + "/f/" + encodeURIComponent("걷는 런지"));
  ok((await ev(`document.querySelector('.bk-media').textContent`)).includes("사진이 없어요"), "사진 없음 안내");
  ok(!/못 잡|또렷/.test(await ev(`document.querySelector('.bk-media').textContent`)), "사진 없는 원인을 지어냄");
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), "가로 넘침");
});
await test(9, "머리말 × 공통 이동(뒤 · 앞 · ⌂, [data-anav]) × 오른쪽 위 받침 묶음 — 320 · 375 · 390 · 700 · 701 · 1024 · 1280 · 터치 320 · 390", async () => {
  const hit = (a, b) => a && b && a.width && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  /* 받침 묶음: 로그인 안 한 시험에선 없으니 공통(brainy-chat.js · ai-engine.js · build.py #bsync)과 같은 선택자 · 크기로 흉내(약 330×44) — 앱 CSS 가 덮을 수 있게 인라인 스타일은 안 씀 */
  const BC = `#bc-top{position:fixed;z-index:40;top:8px;right:10px;display:flex;align-items:center;gap:6px}#bc-top #bsync{position:static;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px 0 9px;border:1px solid;border-radius:999px;font-size:12px;font-weight:600;line-height:1}#bc-top #bsync .bs-tx{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bc-top #bc-fab{position:relative;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 12px 0 10px;border:1px solid;border-radius:999px;font-size:13px;font-weight:700;white-space:nowrap;flex:none}#bc-top .be-open{min-height:44px;min-width:54px;border:1px solid;padding:4px 8px;font-size:12px}#bc-top .be-top{white-space:nowrap;border-radius:999px;font-weight:700}`;
  const CASES = [[320, 0], [375, 0], [390, 0], [700, 0], [701, 0], [1024, 0], [1280, 0], [320, 1], [390, 1]];
  for (const [w, touch] of CASES) {
    const tag = w + (touch ? " 터치" : "");
    await size(w, 844); await P.send("Emulation.setTouchEmulationEnabled", { enabled: !!touch, maxTouchPoints: touch ? 5 : 1 });
    await go("#book/" + encodeURIComponent("런지"));
    await waitFor(`document.querySelectorAll('header [data-anav-go]').length === 3`, 4000, tag + " 공통 이동 단추 셋");
    const r = await ev(`(async () => {
      let b = document.getElementById('bc-top'), made = !b;
      if (made) { const st = document.createElement('style'); st.id = 't-bc'; st.textContent = ${JSON.stringify(BC)}; document.head.appendChild(st);
        b = document.createElement('div'); b.id = 'bc-top';
        b.innerHTML = '<button type="button" id="bsync"><span>↻</span><span class="bs-tx">맥 신호 없음</span></button><button type="button" id="bc-fab">✦ Brainy</button><span><button type="button" class="be-open be-top">이 앱의 AI · Claude</button></span>';
        document.body.appendChild(b); }
      await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
      if (document.querySelector('.bk-toc')) window.scrollTo(0, 700);   // 목차가 sticky 로 붙은 뒤에도 머리말에 안 가리는지
      await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
      const R = el => { if (!el) return null; const x = el.getBoundingClientRect(); return { left: x.left, right: x.right, top: x.top, bottom: x.bottom, width: x.width, height: x.height, vis: getComputedStyle(el).display !== 'none' && x.width > 0 }; };
      const h1 = document.querySelector('header h1'), nav = document.querySelector('header .anav'), out = document.querySelector('header .out');
      const homes = [...document.querySelectorAll('header a[href="../home/"]')].filter(a => a.getBoundingClientRect().width > 0);
      const res = { bc: R(b), h1: R(h1), h1cut: h1.scrollWidth > h1.clientWidth + 1, sub: R(document.getElementById('sub')), out: R(out), nav: R(nav),
        inBrand: !!(nav && nav.closest('.brand')), row: !!document.querySelector('.anav-row'), btn: [...document.querySelectorAll('header [data-anav-go]')].map(x => ({ go: x.dataset.anavGo, h: x.getBoundingClientRect().height })),
        homes: homes.map(a => a.dataset.anavGo || "글"), coarse: matchMedia('(pointer:coarse)').matches, hb: R(document.querySelector('header')),
        toc: R(document.querySelector('.bk-toc')), tocSticky: document.querySelector('.bk-toc') ? getComputedStyle(document.querySelector('.bk-toc')).position : "",
        sw: document.documentElement.scrollWidth, iw: innerWidth };
      window.scrollTo(0, 0); if (made) { b.remove(); document.getElementById('t-bc').remove(); }
      return res; })()`);
    ok(r.inBrand && !r.row, `${tag}: 공통 이동이 제목 줄 자리([data-anav])가 아니라 머리말 위 따로 줄에 ${JSON.stringify({ inBrand: r.inBrand, row: r.row })}`);
    ok(JSON.stringify(r.btn.map(x => x.go)) === '["back","fwd","home"]', `${tag}: 이동 단추 ${JSON.stringify(r.btn)}`);
    ok(r.homes.length === 1 && r.homes[0] === "home", `${tag}: 머리말 홈 길이 하나가 아님 ${JSON.stringify(r.homes)}`);
    ok(r.bc.left >= 0 && r.bc.right <= r.iw, `${tag}: 받침 묶음이 화면 밖 ${JSON.stringify(r.bc)}`);
    ok(!hit(r.h1, r.bc) && !hit(r.nav, r.bc) && !hit(r.out, r.bc), `${tag}: 제목 · 이동 · 로그아웃이 묶음에 가림 ${JSON.stringify([r.h1, r.nav, r.out, r.bc])}`);
    ok(!r.h1cut, `${tag}: 「운동 자세」 제목이 잘림`);
    ok(r.out.vis, `${tag}: 로그아웃 안 보임`);
    ok(!hit(r.nav, r.h1) && !hit(r.h1, r.out) && !hit(r.nav, r.out), `${tag}: 이동 · 제목 · 로그아웃이 서로 겹침`);
    ok(!r.sub.vis || (!hit(r.sub, r.bc) && !hit(r.sub, r.out) && !hit(r.sub, r.h1)), `${tag}: #sub 가 묶음 · 제목 · 로그아웃과 겹침 ${JSON.stringify([r.sub, r.bc])}`);
    ok(w > 700 ? r.sub.vis : !r.sub.vis, `${tag}: #sub ${r.sub.vis ? "보임" : "숨김"}`);
    const mid = x => (x.top + x.bottom) / 2;
    ok(Math.abs(mid(r.nav) - mid(r.h1)) < 12 && Math.abs(mid(r.h1) - mid(r.out)) < 12, `${tag}: 이동 · 제목 · 로그아웃이 한 줄이 아님 ${JSON.stringify([r.nav, r.h1, r.out])}`);
    if (w <= 700) ok(r.nav.top >= r.bc.bottom && r.h1.top >= r.bc.bottom, `${tag}: 머리말 줄이 묶음 아래가 아님`);
    ok(r.hb.bottom < (w <= 700 ? 120 : 80), `${tag}: 머리말이 너무 높음 ${r.hb.bottom}`);
    if (touch && r.coarse) ok(r.btn.every(x => x.h >= 44) && r.out.height >= 44, `${tag}: 터치 44px 아님 ${JSON.stringify([r.btn, r.out])}`);
    if (w >= 1024 && r.tocSticky === "sticky") ok(r.toc.top >= r.hb.bottom, `${tag}: 교과서 목차 위가 머리말에 가림 ${JSON.stringify([r.toc, r.hb])}`);
    ok(r.sw <= r.iw, `${tag}: 가로 넘침 ${r.sw}>${r.iw}`);
  }
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await size(390, 844); await go("#book/" + encodeURIComponent("런지"));   // 묶음 없음(로그인 전) — 원래 머리말
  // 가짜 로그인도 실제 공통 묶음을 만들 수 있어, 묶음 없는 상태만 따로 재현한다.
  ok(await ev(`(() => {
    const bar = document.getElementById("bc-top"), next = bar && bar.nextSibling;
    if (bar) bar.remove();
    try { return parseFloat(getComputedStyle(document.querySelector("header")).paddingTop) < 20; }
    finally { if (bar) document.body.insertBefore(bar, next); }
  })()`), "묶음 없는데 머리말 위를 비움");
});
await size(390, 844);
await test(10, "습관 루틴 지정 · 직접 카운팅 · 카메라 카운팅 → Brainy 홈 동기화", async () => {
  await go("#today", { fresh: true });
  await waitFor(`document.getElementById('pose-rt') && !document.querySelector('[data-rtform="new"][disabled]')`, 6000, "습관 루틴 카드 준비");
  /* 1. 운동 앱에서 새 운동 습관 루틴 만들기 (식사 후 스쿼트 10회 · 복수 시간/상황 · 정확히 할 일 · 연결 운동 스쿼트) */
  await ev(`document.querySelector('[data-rtform="new"]').click(), true`);
  await waitFor(`document.getElementById('rtf-title')`, 3000, "새 루틴 폼");
  await ev(`(() => {
    document.getElementById('rtf-title').value = "식사 후 스쿼트";
    document.getElementById('rtf-what').value = "식사 후 천천히 5회씩 2번";
    document.getElementById('rtf-pose').value = "스쿼트";
    document.getElementById('rtf-goal').value = "10";
    document.getElementById('rtf-unit').value = "회";
    document.getElementById('rtf-time').value = "13:00";
    document.querySelector('[data-rttimeadd="1"]').click();
    return true;
  })()`);
  await waitFor(`document.querySelector('[data-rttimedel="13:00"]')`, 2000, "13:00 시간 추가 칩");
  await ev(`(() => {
    document.getElementById('rtf-time').value = "20:00";
    document.querySelector('[data-rtcue="식사 후"]').click();
    return true;
  })()`);
  await waitFor(`document.querySelector('[data-rtwhendel="식사 후"]')`, 2000, "식사 후 칩");
  await ev(`document.querySelector('[data-rtsave="1"]').click(), true`);
  await waitFor(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}")["marks/routines"]; return d && d.data.list.some(x => x.title === "식사 후 스쿼트" && x.what === "식사 후 천천히 5회씩 2번" && JSON.stringify(x.times) === '["13:00","20:00"]' && x.poseEx === "스쿼트" && x.when === "식사 후" && x.goal === 10); })()`, 4000, "marks/routines 저장");
  const rid = await ev(`JSON.parse(localStorage.getItem("__fakedb") || "{}")["marks/routines"].data.list.find(x => x.title === "식사 후 스쿼트").id`);
  /* 2. 운동 앱에서 카메라 없이 직접 +5 카운팅 → checks/<오늘>.routineCount 반영 */
  await waitFor(`document.querySelector('[data-rtcnt="${rid}|5"]')`, 3000, "+5 단추");
  await ev(`document.querySelector('[data-rtcnt="${rid}|5"]').click(), true`);
  await waitFor(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"); const k = Object.keys(d).find(p => p.startsWith("checks/")); return k && d[k].data.routineCount && d[k].data.routineCount["${rid}"] === 5; })()`, 4000, "직접 +5 checks 반영");
  /* 3. 카메라 화면(#cam/rt/<id>)으로 진입 → 카메라 반복 5회(CAM._rep) → 세트 끝 저장 → checks/<오늘> 운동 기록 + 습관 루틴 10/10 완료 체크 */
  await go("#cam/rt/" + encodeURIComponent(rid));
  await waitFor(`document.getElementById('crt') && document.getElementById('crt').value === "${rid}"`, 5000, "카메라 화면 습관 루틴 자동 연결");
  await ev(`(() => { for (let i = 0; i < 5; i++) CAM._rep({ fk: 85, rk: 85, kn: 85, tr: 18, el: 170 }); return CAM._state().reps.length; })()`);
  await waitFor(`/10\\/10회/.test((document.getElementById('crt-stat') || {}).textContent || "")`, 3000, "저장 미리보기 10/10회");
  await ev(`document.getElementById('csave').click(), true`);
  await waitFor(`(() => {
    const d = JSON.parse(localStorage.getItem("__fakedb") || "{}");
    const k = Object.keys(d).find(p => p.startsWith("checks/"));
    if (!k) return false;
    const b = d[k].data;
    return b.items && b.items.workout === true && b.notes && b.notes.workout && /스쿼트 5/.test(b.notes.workout.sets)
      && b.routineCount && b.routineCount["${rid}"] === 10 && b.routine && !!b.routine["${rid}"];
  })()`, 5000, "카메라 세트 → 운동 기록 + 습관 루틴 10/10 완료 동기화");
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), "카메라 화면 가로 넘침");
});
await test(11, "오늘 운동 루틴 — ★ · 운동 넣기 → 홈 루틴(woPlan) · 중량/횟수 세트 체크 → 홈 운동 기록 · 빼기 · 되돌리기", async () => {
  await go("#today", { fresh: true });
  /* 홈에서 먼저 정한 루틴(벤치프레스 — 이 앱 위키에 없는 운동)과 다른 칸(저널)이 있는 날 — 덮지 않고 같이 보여야 한다 */
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"), k = "checks/" + PS_APP.dayKey();
    d[k] = { data: { date: PS_APP.dayKey(), items: {}, notes: { journal: { text: "홈에서 쓴 글" } }, woPlan: { items: [{ ex: "벤치프레스", sets: 2 }], name: "", src: "", startedAt: "", at: "" } }, updated_at: new Date().toISOString() };
    localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await go("#today");
  const SQ = "스쿼트 · 풀 스쿼트", CU = "덤벨 컬 · 스탠딩 컬";   /* 자세를 고른 줄은 「운동 · 자세」 이름 — 홈 루틴 · 세트 기록 · 건강 노트에 자세가 보인다 */
  const day = () => ev(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data || {}`);
  await waitFor(`document.querySelector('[data-todayall]') && !document.querySelector('[data-todayall][disabled]')`, 6000, "★ 모두 오늘 루틴으로 단추");
  ok(await ev(`/벤치프레스/.test(document.getElementById('wo-today').textContent)`), "홈 루틴(벤치프레스)이 오늘 칸에 안 보임");
  /* 1. ★ 모두 오늘 루틴으로 → 홈 woPlan 에 「스쿼트 · 풀 스쿼트」 3세트 (벤치프레스 그대로) · ps.plan 에 기준 자세 */
  await ev(`document.querySelector('[data-todayall]').click(), true`);
  await waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return b && b.woPlan && b.woPlan.items.some(x => x.ex === "${SQ}" && x.sets === 3); })()`, 4000, "★ → 홈 woPlan");
  let b = await day();
  ok(JSON.stringify(b.woPlan.items.map(x => x.ex)) === JSON.stringify(["벤치프레스", SQ]), "루틴 차례 " + JSON.stringify(b.woPlan.items));
  ok(b.notes.journal && b.notes.journal.text === "홈에서 쓴 글", "홈 다른 칸이 지워짐");
  await waitFor(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"), k = Object.keys(d).find(p => p.startsWith("ps.plan/")); return k && d[k].data.home === 1 && d[k].data.items.some(x => x.ex === "스쿼트" && x.form === "풀 스쿼트"); })()`, 3000, "ps.plan 기준 자세");
  /* 2. 운동 넣기 → 덤벨 컬 2세트 */
  await waitFor(`document.querySelector('#addf button[type=submit]') && !document.querySelector('#addf button[type=submit][disabled]')`, 3000, "운동 넣기 단추");
  await ev(`(() => { const s = document.getElementById('a-ex'); s.value = "덤벨 컬"; s.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('a-sets').value = "2"; document.getElementById('a-reps').value = "10"; document.querySelector('#addf button[type=submit]').click(); return true; })()`);
  await waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return b && b.woPlan.items.some(x => x.ex === "${CU}" && x.sets === 2); })()`, 4000, "운동 넣기 → 홈 woPlan");
  /* 3. 스쿼트 세트 체크 — 중량 ＋ 단추(1kg) 뒤 직접 20 · 횟수 12 → notes.workout */
  const Q = `[data-woin="kg|${SQ}"]`;
  await waitFor(`document.querySelector('${Q}') && !document.querySelector('[data-wocheck="${SQ}"][disabled]')`, 3000, "스쿼트 세트 칸");
  await ev(`document.querySelector('[data-wostep="kg|1|${SQ}"]').click(), true`);
  ok(await ev(`document.querySelector('${Q}').value`) === "1", "＋1kg");
  await ev(`(() => { const k = document.querySelector('${Q}'), r = document.querySelector('[data-woin="rep|${SQ}"]'); k.value = "20"; k.dispatchEvent(new Event('input', { bubbles: true })); r.value = "12"; r.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-wocheck="${SQ}"]').click(); return true; })()`);
  await waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return b && b.notes.workout && /^스쿼트 · 풀 스쿼트 20kg 12$/m.test(b.notes.workout.sets) && b.items.workout === true; })()`, 4000, "세트 체크 → 홈 운동 기록");
  await waitFor(`!document.querySelector('[data-wocheck="${SQ}"][disabled]')`, 3000, "두 번째 체크 준비");
  await ev(`document.querySelector('[data-wocheck="${SQ}"]').click(), true`);
  await waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return b && /^스쿼트 · 풀 스쿼트 20kg 12·12$/m.test(b.notes.workout.sets); })()`, 4000, "두 번째 세트 (같은 중량 · 횟수 기본값)");
  await waitFor(`document.getElementById('wo-today').textContent.includes('2/3 세트') && document.getElementById('wo-today').textContent.includes('20kg × 12회')`, 3000, "오늘 칸 2/3 세트 · 기록 칩");
  /* 4. 벤치프레스(홈 운동) 세트도 체크 — 카메라 주소 없이 */
  await ev(`(() => { const k = document.querySelector('[data-woin="kg|벤치프레스"]'); k.value = "40"; k.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-wocheck="벤치프레스"]').click(); return true; })()`);
  await waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return b && /벤치프레스 40kg 10/.test(b.notes.workout.sets); })()`, 4000, "홈 운동 세트 체크");
  /* 5. 마지막 세트 빼기 · 목표 ＋1세트 · 루틴에서 빼기(덤벨 컬) → 되돌리기 */
  await waitFor(`!document.querySelector('[data-woundo="${SQ}"][disabled]')`, 3000, "세트 빼기 단추");
  await ev(`document.querySelector('[data-woundo="${SQ}"]').click(), true`);
  await waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return b && /^스쿼트 · 풀 스쿼트 20kg 12$/m.test(b.notes.workout.sets) && !/12·12/.test(b.notes.workout.sets) && /벤치프레스 40kg 10/.test(b.notes.workout.sets); })()`, 4000, "마지막 세트 빼기");
  await waitFor(`!document.querySelector('[data-woset="1|${SQ}"][disabled]')`, 3000, "목표 세트 단추");
  await ev(`document.querySelector('[data-woset="1|${SQ}"]').click(), true`);
  await waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return b && b.woPlan.items.some(x => x.ex === "${SQ}" && x.sets === 4); })()`, 4000, "목표 ＋1세트");
  await waitFor(`!document.querySelector('[data-wodel="${CU}"][disabled]')`, 3000, "루틴에서 빼기 단추");
  await ev(`document.querySelector('[data-wodel="${CU}"]').click(), true`);
  await waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return b && !b.woPlan.items.some(x => x.ex === "${CU}"); })()`, 4000, "루틴에서 빼기");
  await waitFor(`document.querySelector('#toast:not([hidden]) button')`, 2000, "되돌리기 단추");
  await ev(`document.querySelector('#toast button').click(), true`);
  await waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return b && JSON.stringify(b.woPlan.items.map(x => x.ex)) === '${JSON.stringify(["벤치프레스", SQ, CU])}'; })()`, 4000, "빼기 되돌리기 (제자리)");
  b = await day();
  ok(b.notes.journal && b.notes.journal.text === "홈에서 쓴 글", "끝에 홈 다른 칸이 지워짐");
  /* 6. 폰 폭 가로 넘침 · 세트 단추 44px · 카메라 고르기에 오늘 루틴 */
  const m = await ev(`(() => { const c = document.querySelector('[data-wocheck="${SQ}"]').getBoundingClientRect(), s = document.querySelector('[data-wostep="kg|1|${SQ}"]').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, ch: c.height, sh: s.height, sw2: s.width }; })()`);
  ok(m.sw <= m.iw, `가로 넘침 ${m.sw}>${m.iw}`);
  ok(m.ch >= 44 && m.sh >= 44 && m.sw2 >= 44, "단추 크기 " + JSON.stringify(m));
  await go("#today");
  ok(await ev(`document.getElementById('wo-today').textContent.includes('1/4 세트')`), "다시 열어도 스쿼트 1/4 세트");
});
await test(12, "같은 운동 두 자세 — 따로 루틴 · 세트(다른 kg · 횟수) · 다시 열기 · 카메라 · 홈 단독 줄 호환 · 세트 빼기에 습관 카운트 내림", async () => {
  await size(390, 844);
  await go("#today", { fresh: true });
  const A = "런지 · 맨 아래 자세", B = "런지 · 백 런지";
  /* 홈에서 운동 이름만으로 정한 줄(런지 2세트 — 예전 · 홈 단독) · 런지 습관 루틴(목표 100회) · ★ 런지 두 자세 */
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"), k = "checks/" + PS_APP.dayKey(), now = new Date().toISOString();
    d[k] = { data: { date: PS_APP.dayKey(), items: {}, notes: {}, woPlan: { items: [{ ex: "런지", sets: 2 }], name: "", src: "", startedAt: "", at: "" } }, updated_at: now };
    d["marks/routines"] = { data: { list: [{ id: "r-lunge", title: "런지 습관", days: [], goal: 100, unit: "회", poseEx: "런지" }], recSeeded: true }, updated_at: now };
    d["ps.pref/main"] = { data: { ffav: ["런지|맨 아래 자세", "런지|백 런지", "스쿼트|풀 스쿼트"], hidden: [] }, updated_at: now };
    localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await go("#today");
  const day = () => ev(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data || {}`);
  const until = (cond, what) => waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return !!b && (${cond}); })()`, 4000, what);
  await waitFor(`document.querySelector('[data-todayall]') && !document.querySelector('[data-todayall][disabled]')`, 6000, "★ 모두 단추");
  ok(await ev(`/· 3개/.test(document.querySelector('[data-todayall]').textContent)`), "★ 세 자세가 따로 세지지 않음 " + await ev(`document.querySelector('[data-todayall]').textContent`));
  /* 1. ★ 모두 → 런지 두 자세가 각각 한 줄 (홈 단독 「런지」 줄은 그대로) */
  await ev(`document.querySelector('[data-todayall]').click(), true`);
  await until(`b.woPlan && b.woPlan.items.length === 4`, "★ 모두 → 홈 루틴 4줄");
  let b = await day();
  ok(JSON.stringify(b.woPlan.items.map(x => x.ex)) === JSON.stringify(["런지", "스쿼트 · 풀 스쿼트", B, A]), "루틴 줄(★ 나중에 누른 것 먼저) " + JSON.stringify(b.woPlan.items));
  await waitFor(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"), k = Object.keys(d).find(p => p.startsWith("ps.plan/")); const I = k ? d[k].data.items.filter(x => x.ex === "런지") : []; return I.length === 2 && I.some(x => x.form === "맨 아래 자세") && I.some(x => x.form === "백 런지"); })()`, 3000, "ps.plan 런지 두 자세");
  await waitFor(`!document.querySelector('[data-todayall]') && document.querySelectorAll('.frow [data-gowo]').length === 3`, 3000, "★ 세 자세 모두 ✓ 오늘");
  /* 2. 두 자세에 서로 다른 중량 · 횟수로 한 세트씩 → 홈 운동 기록에 자세 이름째 따로 · 습관 카운트 8 + 15 */
  const put = (ex, kg, rep) => ev(`(() => { const k = document.querySelector('[data-woin="kg|${ex}"]'), r = document.querySelector('[data-woin="rep|${ex}"]');
    k.value = "${kg}"; k.dispatchEvent(new Event('input', { bubbles: true })); r.value = "${rep}"; r.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-wocheck="${ex}"]').click(); return true; })()`);
  await waitFor(`document.querySelector('[data-wocheck="${A}"]') && !document.querySelector('[data-wocheck="${A}"][disabled]')`, 3000, "자세 A 세트 칸");
  await put(A, 12, 8);
  await until(`/^런지 · 맨 아래 자세 12kg 8$/m.test((b.notes.workout || {}).sets || "")`, "자세 A 세트");
  await waitFor(`!document.querySelector('[data-wocheck="${B}"][disabled]')`, 3000, "자세 B 세트 칸");
  await put(B, 6, 15);
  await until(`/^런지 · 백 런지 6kg 15$/m.test((b.notes.workout || {}).sets || "")`, "자세 B 세트");
  b = await day();
  ok(JSON.stringify(b.notes.workout.log.map(x => [x.ex, x.kg, x.rep])) === JSON.stringify([[A, 12, 8], [B, 6, 15]]), "세트 기록 " + JSON.stringify(b.notes.workout.log));
  ok(b.routineCount && b.routineCount["r-lunge"] === 23, "습관 카운트 8+15 " + JSON.stringify(b.routineCount));
  ok(Array.isArray(b.psRt) && b.psRt.length === 2, "카운트 표 " + JSON.stringify(b.psRt));
  /* 3. 다시 열기 — 자세마다 제 중량 · 횟수 · 기록 칩 · 진행, 홈 단독 줄은 0/2 */
  await go("#today");
  await waitFor(`document.querySelector('[data-woin="kg|${B}"]')`, 6000, "다시 연 오늘 칸");
  const v = await ev(`(() => { const val = s => (document.querySelector(s) || {}).value;
    return { ak: val('[data-woin="kg|${A}"]'), ar: val('[data-woin="rep|${A}"]'), bk: val('[data-woin="kg|${B}"]'), br: val('[data-woin="rep|${B}"]'),
      at: document.querySelector('[data-wocheck="${A}"]').closest('.wo-row').textContent, bt: document.querySelector('[data-wocheck="${B}"]').closest('.wo-row').textContent,
      lt: document.querySelector('[data-wocheck="런지"]').closest('.wo-row').textContent }; })()`);
  ok(v.ak === "12" && v.ar === "8" && v.bk === "6" && v.br === "15", "다시 연 뒤 자세별 중량 · 횟수 " + JSON.stringify(v));
  ok(/12kg × 8회/.test(v.at) && !/6kg/.test(v.at) && /1\/3 세트/.test(v.at), "자세 A 줄 " + v.at);
  ok(/6kg × 15회/.test(v.bt) && !/12kg/.test(v.bt) && /1\/3 세트/.test(v.bt), "자세 B 줄 " + v.bt);
  ok(/0\/2 세트/.test(v.lt), "홈 단독 런지 줄 " + v.lt);
  /* 4. 카메라 이름 — 루틴에 있는 자세는 그 줄, 루틴에 없는 자세는 홈 단독 「런지」 줄로(호환) */
  const nm = await ev(`[PS_APP.camRowName("런지", "백 런지"), PS_APP.camRowName("런지", "걷는 런지"), PS_APP.camRowName("런지", ""), PS_APP.camRowName("덤벨 컬", "스탠딩 컬"), PS_APP.camRowName("덤벨 컬", "")]`);
  ok(JSON.stringify(nm) === JSON.stringify([B, "런지", "런지", "덤벨 컬 · 스탠딩 컬", "덤벨 컬"]), "카메라 이름 " + JSON.stringify(nm));
  ok(await ev(`document.querySelector('[data-wocheck="${B}"]').closest('.wo-row').querySelector('a[href^="#cam/"]').getAttribute('href')`) !== await ev(`document.querySelector('[data-wocheck="${A}"]').closest('.wo-row').querySelector('a[href^="#cam/"]').getAttribute('href')`), "두 자세 카메라 주소가 같음");
  await go("#cam/x/" + encodeURIComponent("런지") + "/" + encodeURIComponent("백 런지"));
  await waitFor(`document.getElementById('csave') && document.getElementById('crt') && document.getElementById('crt').value === "r-lunge"`, 5000, "카메라 화면 · 습관 루틴 연결");
  ok(await ev(`document.getElementById('ckg').value`) === "6", "카메라 무게 = 자세 B 마지막 무게");
  ok(await ev(`document.getElementById('camhead').textContent.includes('2/3 세트')`), "카메라 머리 자세 B 2/3 세트 " + await ev(`document.getElementById('camhead').textContent`));
  await ev(`(() => { for (let i = 0; i < 3; i++) CAM._rep({ fk: 95, rk: 100, kn: 95, tr: 15, el: 170 }); return true; })()`);
  await ev(`document.getElementById('csave').click(), true`);
  await until(`/^런지 · 백 런지 6kg 15·3$/m.test((b.notes.workout || {}).sets || "") && b.routineCount["r-lunge"] === 26`, "카메라 세트 → 자세 B 줄 · 습관 26");
  /* 5. 홈 단독 줄도 체크 → 「런지」 이름 그대로 */
  await go("#today");
  await waitFor(`document.querySelector('[data-wocheck="런지"]') && !document.querySelector('[data-wocheck="런지"][disabled]')`, 6000, "런지 줄");
  await put("런지", 0, 10);
  await until(`/^런지 10$/m.test((b.notes.workout || {}).sets || "") && b.routineCount["r-lunge"] === 36`, "홈 단독 줄 세트 · 습관 36");
  /* 6. 세트 빼기 — 그 세트로 올린 습관 카운트도 내림 (카메라 세트 3 → 33, 단독 줄 10 → 23) · 다른 자세 기록은 그대로 */
  await waitFor(`!document.querySelector('[data-woundo="${B}"][disabled]')`, 3000, "자세 B 세트 빼기");
  await ev(`document.querySelector('[data-woundo="${B}"]').click(), true`);
  await until(`/^런지 · 백 런지 6kg 15$/m.test(b.notes.workout.sets) && b.routineCount["r-lunge"] === 33`, "자세 B 마지막 세트 빼기 → 습관 33");
  await waitFor(`!document.querySelector('[data-woundo="런지"][disabled]')`, 3000, "런지 세트 빼기");
  await ev(`document.querySelector('[data-woundo="런지"]').click(), true`);
  await until(`!/^런지 10$/m.test(b.notes.workout.sets) && b.routineCount["r-lunge"] === 23`, "단독 줄 세트 빼기 → 습관 23");
  b = await day();
  ok(/^런지 · 맨 아래 자세 12kg 8$/m.test(b.notes.workout.sets) && /^런지 · 백 런지 6kg 15$/m.test(b.notes.workout.sets), "남은 자세 기록 " + b.notes.workout.sets);
  ok(b.psRt.length === 2, "카운트 표 " + JSON.stringify(b.psRt));
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), "390 가로 넘침");
  /* 7. 홈이 넣은 세트(카운트 표 없음)를 빼도 습관 카운트는 그대로 */
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"), k = "checks/" + PS_APP.dayKey(), x = d[k].data, L = WOLOG.entries(x.notes.workout);
    L.push({ ex: "${A}", kg: 12, rep: 9, at: "23:59" }); const log = WOLOG.log(L); x.notes.workout = { sets: WOLOG.text(log), log }; d[k].updated_at = new Date().toISOString();
    localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await go("#today");
  await waitFor(`document.querySelector('[data-woundo="${A}"]') && !document.querySelector('[data-woundo="${A}"][disabled]')`, 6000, "자세 A 세트 빼기");
  await ev(`document.querySelector('[data-woundo="${A}"]').click(), true`);
  await until(`/^런지 · 맨 아래 자세 12kg 8$/m.test(b.notes.workout.sets) && b.routineCount["r-lunge"] === 23`, "홈 세트 빼기 → 습관 그대로 23");
});
await test(13, "🔢 카운팅 탭 — 가운데 탭 · 목록 고르기(원본 그대로 · 기록 0 · 목표 횟수 안 가져옴) · 부위별 담기 · 이름 저장(★) · 큰 숫자 0부터 · 다시 열기 · 세트 완료 한 번 · 쉬는 시간 · 취소 · 번호표 · 카메라 이어 세기", async () => {
  await size(390, 844);
  await go("#book", { fresh: true });
  const W1 = { id: "w1", name: "하체 A", items: [{ ex: "스쿼트 · 풀 스쿼트", sets: 2, reps: 5, kg: 20 }, { ex: "런지 · 백 런지", sets: 1 }], at: "" };
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"), k = "checks/" + PS_APP.dayKey(), now = new Date().toISOString();
    d[k] = { data: { date: PS_APP.dayKey(), items: {}, notes: { journal: { text: "홈에서 쓴 글" } }, woPlan: { items: [{ ex: "런지 · 맨 아래 자세", sets: 2 }, { ex: "벤치프레스", sets: 1 }], name: "", src: "", startedAt: "", at: "" } }, updated_at: now };
    d["marks/routines"] = { data: { list: [{ id: "r-lunge", title: "런지 습관", days: [], goal: 100, unit: "회", poseEx: "런지" }], recSeeded: true }, updated_at: now };
    d["marks/woplans"] = { data: { list: [${JSON.stringify(W1)}], updatedAt: "2026-12-20T00:00:00Z" }, updated_at: now };
    d["ps.pref/main"] = { data: { ffav: ["런지|맨 아래 자세", "스쿼트|풀 스쿼트", "덤벨 컬|스탠딩 컬"], hidden: [] }, updated_at: now };
    localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await go("#book");
  const day = () => ev(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data || {}`);
  const until = (cond, what) => waitFor(`(() => { const b = (JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data; return !!b && (${cond}); })()`, 5000, what);
  const shot = async n => { if (!process.env.SHOT) return; const r = await P.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(join(process.env.SHOT, n + ".png"), Buffer.from(r.data, "base64")); };
  const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) throw new Error("없음 ${sel.replace(/"/g, "")}"); b.click(); return true; })()`);
  const rows = () => ev(`[...document.querySelectorAll('.go-row .go-rt b')].map(b => b.textContent)`);
  const st = () => ev(`PS_APP.goState()`);
  /* 1. 가운데 탭 — 첫 화면(스크롤 없이) 아래 줄 가운데 */
  const t = await ev(`(() => { const a = document.querySelector('#tabbar a[data-v="go"]'), r = a.getBoundingClientRect(), L = [...document.querySelectorAll('#tabbar a')].map(x => x.dataset.v);
    return { L, mid: Math.abs((r.left + r.right) / 2 - innerWidth / 2), bottom: r.bottom, ih: innerHeight, h: r.height, txt: a.textContent }; })()`);
  ok(t.L[2] === "go" && t.L.length === 5, "탭 차례 " + t.L);
  ok(t.mid < 12 && t.bottom <= t.ih && t.h >= 44 && /카운팅/.test(t.txt), "가운데 카운팅 탭 " + JSON.stringify(t));
  await click('#tabbar a[data-v="go"]');
  await waitFor(`location.hash === "#go" && document.querySelector('[data-gouse="r:w1"]') && document.querySelector('[data-gouse="plan"]')`, 6000, "카운팅 첫 화면 · 목록 고르기 칩");
  const f = await ev(`(() => { const c = document.querySelector('[data-gouse="r:w1"]').getBoundingClientRect(), tb = document.getElementById('tabbar').getBoundingClientRect();
    return { in: c.bottom <= tb.top && c.top >= 0, on: document.querySelector('#tabbar a.on').dataset.v, sw: document.documentElement.scrollWidth, iw: innerWidth }; })()`);
  ok(f.in && f.on === "go" && f.sw <= f.iw, "목록 칩이 첫 화면에 · 켜진 탭 " + JSON.stringify(f));
  await shot("go-1-first");
  /* 2. 내 루틴 불러오기 → 목록(사본) · ✏ 세트 · 목표 고치기 — 원본 marks/woplans 는 그대로 */
  await click('[data-gouse="r:w1"]');
  await waitFor(`document.querySelectorAll('.go-row').length === 2`, 3000, "하체 A 두 줄");
  ok(JSON.stringify(await rows()) === JSON.stringify(["스쿼트 · 풀 스쿼트", "런지 · 백 런지"]), "불러온 목록 " + await rows());
  const id0 = (await st()).items[0].id;
  ok(await ev(`document.querySelector('[data-gokg="${id0}"]').value === "20" && document.querySelector('[data-gosets="${id0}"]').value === "2" && !/5회/.test(document.querySelector('.go-row').textContent) && !document.querySelector('[data-goopen]')`), "중량 · 세트는 줄에 바로 · 목표 횟수(5회)는 안 가져옴 " + await ev(`document.querySelector('.go-row').textContent`));
  await click(`[data-goed="sets|${id0}|1"]`);
  let g = await st();
  ok(g.items[0].sets === 3 && !g.items[0].reps && g.items[0].kg === 20, "세트 3 · 목표 횟수 없음 " + JSON.stringify(g.items[0]));
  ok(JSON.stringify((await fdb())["marks/woplans"].data.list[0]) === JSON.stringify(W1), "원본 루틴이 바뀜");
  /* 3. ★ 여러 개 담기 · 직접 추가(위키에 없는 이름, 목표 비움 = 자유) · 순서 · 빼기 */
  await click('[data-go="tab|p"]');
  await waitFor(`document.querySelectorAll('#go-hits [data-goadd]').length === 3`, 3000, "부위별 칸 ★ 내 자세 셋");
  await click('#go-hits [data-goadd][data-ex="런지"][data-form="맨 아래 자세"]');
  await click('#go-hits [data-goadd][data-ex="덤벨 컬"][data-form="스탠딩 컬"]');
  await waitFor(`document.querySelectorAll('.go-row').length === 4`, 3000, "★ 둘 담김");
  ok(await ev(`document.querySelectorAll('#go-hits [data-goadd][aria-pressed="true"]').length`) === 3, "담긴 줄 ✓ 표시(풀 스쿼트 · 맨 아래 · 스탠딩 컬)");
  await click('[data-go="tab|d"]');
  await ev(`(() => { const i = document.getElementById('go-free'); i.value = "플랭크"; document.querySelector('#go-addf button[type=submit]').click(); return true; })()`);
  await waitFor(`document.querySelectorAll('.go-row').length === 5`, 3000, "직접 추가");
  g = await st();
  const pl = g.items.find(x => x.key === "플랭크");
  ok(pl && !pl.reps && !pl.ex && pl.sets === 3, "직접 추가 = 목표 횟수 없음 " + JSON.stringify(pl));
  ok(g.items.find(x => x.key === "런지 · 맨 아래 자세").ex === "런지", "★ 자세 줄 = 운동 이어짐");
  const want = (await rows()).slice(); want.splice(3, 2, want[4], want[3]);
  await click(`[data-goed="up|${pl.id}|0"]`);
  ok(JSON.stringify(await rows()) === JSON.stringify(want), "↑ 한 칸 " + await rows());
  const cu = g.items.find(x => x.key === "덤벨 컬 · 스탠딩 컬");
  await click(`[data-goed="del|${cu.id}|0"]`);
  await waitFor(`document.querySelectorAll('.go-row').length === 4`, 3000, "빼기");
  const order = await rows(), want2 = want.filter(x => x !== "덤벨 컬 · 스탠딩 컬");
  ok(JSON.stringify(order) === JSON.stringify(want2) && order.includes("런지 · 맨 아래 자세") && order[3] !== undefined, "순서 · 빼기 " + order);
  /* 4. 목록만 담았을 땐 기록 0 */
  let b = await day();
  ok(!b.notes.workout && !b.psGo && !b.items.workout && b.notes.journal.text === "홈에서 쓴 글", "목록만으로 기록이 생김 " + JSON.stringify(b.notes));
  /* 5. 이름 붙여 내 루틴으로 저장 — 새 줄 하나(★ 즐겨찾기 기본) · 원래 줄 그대로 · 중량 · 세트만(목표 횟수 없음) */
  await ev(`(() => { const i = document.getElementById('go-name'); i.value = "하체 B"; return true; })()`);
  await click('[data-go="savelist"]');
  await waitFor(`(JSON.parse(localStorage.getItem("__fakedb"))["marks/woplans"].data.list || []).length === 2`, 4000, "내 루틴 저장");
  const wl = (await fdb())["marks/woplans"].data.list;
  ok(JSON.stringify(wl[0]) === JSON.stringify(W1), "기존 루틴이 바뀜 " + JSON.stringify(wl[0]));
  ok(wl[1].name === "하체 B" && wl[1].fav === true && JSON.stringify(wl[1].items) === JSON.stringify(order.map(k => k === "스쿼트 · 풀 스쿼트" ? { ex: k, sets: 3, kg: 20 } : k === "런지 · 백 런지" ? { ex: k, sets: 1, kg: 0 } : { ex: k, sets: 3, kg: 0 })), "새 루틴 " + JSON.stringify(wl[1]));
  await click('[data-go="tab|r"]');
  await waitFor(`document.querySelector('[data-gouse="r:${wl[1].id}"]') && document.querySelector('.go-rr [data-go="rfav|${wl[1].id}"][aria-pressed="true"]')`, 3000, "저장한 루틴 줄 ★");
  await shot("go-2-list");
  /* 6. 시작 → 큰 숫자 · ±1 · 세트 완료가 폰 첫 화면 안 */
  await click('[data-go="start"]');
  await waitFor(`document.getElementById('go-n')`, 3000, "세는 화면");
  const L1 = await ev(`(() => { const tb = document.getElementById('tabbar').getBoundingClientRect(), q = s => document.querySelector(s).getBoundingClientRect();
    return { big: q('.go-big').height, done: q('[data-go="done"]').bottom <= tb.top, inc: q('.go-pm [data-go="inc"]').height, dec: q('[data-go="dec"]').height, sw: document.documentElement.scrollWidth, iw: innerWidth, name: document.querySelector('.go-name').textContent, meta: document.querySelector('.go-meta').textContent }; })()`);
  ok(L1.done && L1.big >= 120 && L1.inc >= 44 && L1.dec >= 44 && L1.sw <= L1.iw, "세는 화면 배치 " + JSON.stringify(L1));
  ok(L1.name === "스쿼트 · 풀 스쿼트" && /세트 1\/3/.test(L1.meta) && /20kg/.test(L1.meta) && !/목표/.test(L1.meta) && await ev(`document.getElementById('go-n').textContent`) === "0", "지금 운동 · 세트 · 0부터 " + JSON.stringify(L1));
  /* 7. 큰 숫자 7번 — 목표 없이 세기만 · 저절로 안 끝남 · 기록 0 */
  ok(/0부터/.test(await ev(`document.getElementById('go-hint').textContent`)), "처음 안내 0부터");
  for (let i = 0; i < 7; i++) await click('.go-big');
  ok(await ev(`document.getElementById('go-n').textContent`) === "7" && !/목표/.test(await ev(`document.getElementById('go-hint').textContent`)), "7회 · 목표 안내 없음");
  ok((await st()).run.phase === "count" && !(await day()).notes.workout, "세기만 했는데 끝나거나 기록됨");
  await shot("go-3-count");
  /* 8. 다시 열기 · 다른 탭 다녀오기 — 7 그대로, 탭에 7 */
  await go("#go");
  await waitFor(`document.getElementById('go-n') && document.getElementById('go-n').textContent === "7"`, 4000, "다시 열어도 7");
  await click('#tabbar a[data-v="today"]'); await sleep(200);
  ok(await ev(`document.querySelector('#tabbar a[data-v="go"] .go-dot').textContent`) === "7", "다른 탭에서 카운팅 표시 7");
  await click('#tabbar a[data-v="go"]');
  await waitFor(`document.getElementById('go-n') && document.getElementById('go-n').textContent === "7"`, 3000, "탭 다녀와도 7");
  await click('[data-go="dec"]'); await click('.go-pm [data-go="inc"]');
  ok(await ev(`document.getElementById('go-n').textContent`) === "7", "−1 · ＋1");
  /* 9. 세트 완료 — 두 번 눌러도 기록 한 번 · 번호표 · 홈 다른 칸 그대로 */
  await waitFor(`!document.querySelector('[data-go="done"][disabled]')`, 4000, "세트 완료 단추");
  await ev(`(() => { const d = document.querySelector('[data-go="done"]'); d.click(); d.click(); return true; })()`);
  await until(`/^스쿼트 · 풀 스쿼트 20kg 7$/m.test(((b.notes || {}).workout || {}).sets || "")`, "세트 완료 → 홈 운동 기록");
  await waitFor(`document.getElementById('go-left')`, 3000, "쉬는 시간");
  await sleep(300);
  b = await day();
  ok(b.notes.workout.log.length === 1 && b.psGo.length === 1 && b.items.workout === true && b.notes.journal.text === "홈에서 쓴 글", "한 번만 · 다른 칸 그대로 " + JSON.stringify(b.notes.workout) + JSON.stringify(b.psGo));
  ok(!b.routineCount || !b.routineCount["r-lunge"], "스쿼트 세트가 런지 습관에 더해짐");
  ok(/다음: 스쿼트 · 풀 스쿼트 2\/3세트/.test(await ev(`document.querySelector('.go-run').textContent`)), "쉬는 시간 · 다음 세트 안내");
  await shot("go-4-rest");
  /* 10. 다음 세트 → 다음 운동(런지 · 백 런지) 5회 → 연결된 런지 습관 +5 한 번 */
  await click('[data-go="nextset"]');
  await waitFor(`document.getElementById('go-n') && /세트 2\\/3/.test(document.querySelector('.go-meta').textContent)`, 3000, "2세트째 0부터");
  ok(await ev(`document.getElementById('go-n').textContent`) === "0", "새 세트 0");
  await click('[data-go="skip"]');
  await waitFor(`document.querySelector('.go-name').textContent === "런지 · 백 런지"`, 3000, "다음 운동");
  for (let i = 0; i < 5; i++) await click('.go-pm [data-go="inc"]');
  await click('[data-go="done"]');
  await until(`/^런지 · 백 런지 5$/m.test(b.notes.workout.sets) && b.routineCount && b.routineCount["r-lunge"] === 5`, "런지 세트 · 습관 +5 한 번");
  await waitFor(`document.getElementById('go-left')`, 3000, "쉬는 시간 2");
  b = await day();
  ok(b.psRt.length === 1 && b.psGo.length === 2, "습관 표 · 번호표 " + JSON.stringify([b.psRt, b.psGo]));
  /* 11. 방금 세트 취소 → 기록 · 습관 · 번호표 내림, 5회로 다시 세는 화면 */
  await click('[data-go="undo"]');
  await until(`!/백 런지/.test(b.notes.workout.sets) && !(b.routineCount || {})["r-lunge"] && b.psGo.length === 1 && !(b.psRt || []).length`, "취소 → 기록 · 습관 · 번호표 내림");
  await waitFor(`document.getElementById('go-n') && document.getElementById('go-n').textContent === "5" && document.querySelector('.go-name').textContent === "런지 · 백 런지"`, 3000, "취소한 세트 다시 세기 5");
  /* 11-1. 동값 두 세트 · 중복 취소 — 번호표가 같은 세트만 빼고, 못 찾으면 아무것도 안 뺀다 (2026-12-24 검수) */
  const dv = await ev(`(() => { const E = "스쿼트 · 시험", mk = () => { const L = [{ ex: E, kg: 20, rep: 10, at: "09:00", sid: "gA" }, { ex: E, kg: 20, rep: 10, at: "09:05", sid: "gB" }, { ex: E, kg: 20, rep: 10, at: "09:09" }], log = WOLOG.log(L);
      return { notes: { workout: { sets: WOLOG.text(log), log } }, psGo: [{ sid: "gA", ex: E, kg: 20, rep: 10 }, { sid: "gB", ex: E, kg: 20, rep: 10 }], psRt: [{ ex: E, kg: 20, rep: 10, at: "09:00", rt: "x", d: 10, sid: "gA" }, { ex: E, kg: 20, rep: 10, at: "09:05", rt: "x", d: 10, sid: "gB" }] }; };
    const sids = b => b.notes.workout.log.map(x => x.sid || "-").join(","), at = new Date().toISOString(), b = mk();
    const r1 = !!woDrop(b, at, E, { kg: 20, rep: 10, sid: "gA" }), s1 = sids(b), go1 = b.psGo.map(x => x.sid).join(","), rt1 = b.psRt.map(x => x.sid).join(",");
    const before = JSON.stringify(b), r2 = woDrop(b, at, E, { kg: 20, rep: 10, sid: "gA" }), same2 = JSON.stringify(b) === before;
    const c = mk(), r3 = woDrop(c, at, E, { kg: 20, rep: 10, sid: "gZ" }), same3 = JSON.stringify(c) === JSON.stringify(mk()), r4 = woDrop(c, at, E, { kg: 20, rep: 10 }), same4 = JSON.stringify(c) === JSON.stringify(mk());
    const t = mk(); const kept = WOLOG.entries(t.notes.workout, E + " 20kg 10 10 10").map(x => x.sid || "-").join(",");
    const u = mk(), r5 = !!woDrop(u, at, E), u5 = sids(u); const u2 = mk(); u2.notes.workout.log.pop(); u2.notes.workout.sets = WOLOG.text(u2.notes.workout.log); woDrop(u2, at, E);
    return { r1, s1, go1, rt1, r2, same2, r3, same3, r4, same4, kept, r5, u5, go5: (u.psGo || []).length, go6: (u2.psGo || []).map(x => x.sid).join(","), rt6: (u2.psRt || []).map(x => x.sid).join(",") }; })()`);
  ok(dv.r1 && dv.s1 === "gB,-" && dv.go1 === "gB" && dv.rt1 === "gB", "동값 두 세트 중 번호표 gA 만 빠져야 " + JSON.stringify(dv));
  ok(dv.r2 === false && dv.same2, "같은 번호표 두 번 취소에 다른 세트가 빠짐 " + JSON.stringify(dv));
  ok(dv.r3 === false && dv.same3 && dv.r4 === false && dv.same4, "없는 번호표 · 번호표 없는 취소에 기록이 바뀜 " + JSON.stringify(dv));
  ok(dv.kept === "gA,gB,-", "글을 다시 읽어도 번호표 유지 " + JSON.stringify(dv));
  ok(dv.r5 && dv.u5 === "gA,gB" && dv.go5 === 2 && dv.go6 === "gA" && dv.rt6 === "gA", "오늘 「세트 빼기」 — 번호표 세트를 빼면 그 psGo · psRt 만 정리 " + JSON.stringify(dv));
  /* 12. 저장 중 꺼짐 흉내 — 서버엔 들어간 번호표가 남은 세트: 다시 열면 읽기만 해서 완료로 맞춤(새로 안 씀) · 같은 번호표 다시 보내도 dup */
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")), k = "checks/" + PS_APP.dayKey(), x = d[k].data, L = WOLOG.entries(x.notes.workout);
    L.push({ ex: "런지 · 백 런지", kg: 0, rep: 5, at: "10:00", sid: "gCRASH" }); const log = WOLOG.log(L); x.notes.workout = { sets: WOLOG.text(log), log }; x.psGo.push({ sid: "gCRASH", ex: "런지 · 백 런지", kg: 0, rep: 5, at: "10:00" });
    d[k].updated_at = new Date().toISOString(); localStorage.setItem("__fakedb", JSON.stringify(d));
    const G = JSON.parse(localStorage.getItem("ps.go")), it = G.items.find(i => i.key === "런지 · 백 런지");
    G.run.pend = { sid: "gCRASH", id: it.id, key: it.key, rep: 5, kg: 0, form: "백 런지", cam: [], at: new Date().toISOString() }; localStorage.setItem("ps.go", JSON.stringify(G)); return true; })()`);
  await go("#go");
  await waitFor(`document.getElementById('go-left') && PS_APP.goState().run.pend === null`, 6000, "다시 열면 번호표 확인 → 완료로");
  b = await day();
  ok((b.notes.workout.log.filter(x => x.ex === "런지 · 백 런지").length === 1) && b.psGo.length === 2, "번호표 있는 세트를 또 씀 " + JSON.stringify(b.notes.workout.log));
  const dup = await ev(`CAM.toBrainy(PS_APP.db(), "런지 · 백 런지", 0, 5, "r-lunge", "gCRASH")`);
  ok(dup.ok && dup.dup, "같은 번호표 다시 보냄 " + JSON.stringify(dup));
  b = await day();
  ok(b.notes.workout.log.length === 2 && !(b.routineCount || {})["r-lunge"], "dup 인데 기록 · 습관이 오름 " + JSON.stringify([b.notes.workout.log, b.routineCount]));
  /* 13. 카메라 이어 세기 — 손으로 2 → 카메라 3 = 5, 「세트 완료」는 세션 길로 한 번 (판정 기록 ps.log · 습관 +5) */
  await click('[data-go="nextset"]');
  await waitFor(`document.querySelector('.go-name')`, 3000, "다음 운동");
  for (let i = 0; i < 3 && await ev(`document.querySelector('.go-name').textContent`) !== "런지 · 맨 아래 자세"; i++) { await click('[data-go="skip"]'); await sleep(100); }
  ok(await ev(`document.querySelector('.go-name').textContent`) === "런지 · 맨 아래 자세", "다음 운동 런지 맨 아래");
  await click('.go-big'); await click('.go-big');
  await click('a[href="#go/cam"]');
  await waitFor(`document.getElementById('csave') && document.getElementById('hn')`, 5000, "카운팅 카메라 화면");
  const c0 = await ev(`({ save: document.getElementById('csave').textContent, hn: document.getElementById('hn').textContent, on: document.querySelector('#tabbar a.on').dataset.v, back: document.querySelector('#camhead a').getAttribute('href'), form: document.getElementById('cform').value, gum: window.__gum })`);
  ok(/세트 완료/.test(c0.save) && c0.hn === "2" && c0.on === "go" && c0.back === "#go" && c0.form === "맨 아래 자세" && c0.gum === 0, "카메라 = 세션 지금 세트 " + JSON.stringify(c0));
  await ev(`(() => { for (let i = 0; i < 3; i++) CAM._rep({ fk: 90, rk: 92, kn: 90, tr: 8, el: 170 }); return true; })()`);
  ok(await ev(`document.getElementById('hn').textContent`) === "5" && (await st()).run.count === 5, "카메라가 손으로 센 것에 이어 셈");
  await click('#csave');
  await until(`/^런지 · 맨 아래 자세 5$/m.test(b.notes.workout.sets) && b.routineCount["r-lunge"] === 5`, "카메라 세트 완료 → 기록 · 습관 한 번");
  await waitFor(`location.hash === "#go" && document.getElementById('go-left')`, 3000, "카메라 → 쉬는 시간");
  await sleep(300);
  const D2 = await fdb(), lg = Object.entries(D2).filter(([p, v]) => p.startsWith("ps.log/") && v.data.go);
  ok(lg.length === 1 && lg[0][1].data.n === 5 && lg[0][1].data.manual === 2 && lg[0][1].data.reps.length === 3 && lg[0][1].data.row === "런지 · 맨 아래 자세", "판정 기록 " + JSON.stringify(lg.map(x => x[1].data)));
  b = await day();
  ok(b.notes.workout.log.filter(x => x.ex === "런지 · 맨 아래 자세").length === 1 && b.psGo.length === 3, "카메라 세트 한 번 " + JSON.stringify(b.psGo));
  /* 13-1. 이미 빠진 세트 취소 · 다른 날짜 세트 취소 — 다른 기록 · 카메라 판정 기록을 안 건드린다 (2026-12-24 검수) */
  const hs = (await st()).run.hist.slice(-1)[0].sid;
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")), x = d["checks/" + PS_APP.dayKey()].data, L = WOLOG.entries(x.notes.workout).filter(e => e.sid !== "${hs}"), log = WOLOG.log(L);
    x.notes.workout = { sets: WOLOG.text(log), log }; x.psGo = x.psGo.filter(q => q.sid !== "${hs}"); localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  const pre = JSON.stringify((await day()).notes.workout.log);
  await click('[data-go="undo"]');
  await waitFor(`/찾지 못했어요/.test((document.getElementById('toast') || {}).textContent || "")`, 3000, "이미 빠진 세트 안내");
  b = await day();
  ok(JSON.stringify(b.notes.workout.log) === pre && (await fdb())["ps.log/" + hs] && (await st()).run.hist.slice(-1)[0].sid === hs, "이미 빠진 세트 취소가 다른 기록 · 카메라 기록을 건드림 " + JSON.stringify(b.notes.workout.log));
  await ev(`(() => { const G = JSON.parse(localStorage.getItem("ps.go")); G.run.hist[G.run.hist.length - 1].day = "2000-01-01"; G.run.hist[G.run.hist.length - 1].sid = "${hs}"; localStorage.setItem("ps.go", JSON.stringify(G)); return true; })()`);
  await go("#go");
  await waitFor(`document.querySelector('[data-go="undo"]')`, 4000, "다시 연 세션 취소 단추");
  await click('[data-go="undo"]');
  await waitFor(`/2000-01-01 기록/.test((document.getElementById('toast') || {}).textContent || "")`, 3000, "다른 날짜 안내");
  ok(JSON.stringify((await day()).notes.workout.log) === pre, "다른 날짜 세트 취소가 오늘 기록을 바꿈");
  /* 14. 끝내기 → 결과 → 목록으로(목록은 남음) · 320 폭 */
  await click('.go-c [data-go="end"]');
  await waitFor(`/수고했어요/.test(document.querySelector('.go-run').textContent)`, 3000, "끝 화면");
  ok(/3세트/.test(await ev(`document.querySelector('.go-run').textContent`)), "끝 화면 세트 수");
  await click('[data-go="close"]');
  await waitFor(`document.querySelectorAll('.go-row').length === 4 && document.querySelector('[data-go="start"]')`, 3000, "목록으로 돌아옴");
  await size(320, 700);
  await sleep(200);
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), "320 목록 가로 넘침");
  await click('[data-go="start"]');
  await waitFor(`document.getElementById('go-n')`, 3000, "320 세는 화면");
  const L3 = await ev(`(() => { const q = s => document.querySelector(s).getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, b: [...document.querySelectorAll('.go-run .btn')].filter(x => x.offsetParent).map(x => Math.round(x.getBoundingClientRect().height)) }; })()`);
  ok(L3.sw <= L3.iw && L3.b.every(h => h >= 44), "320 세는 화면 " + JSON.stringify(L3));
  await size(390, 844);
});
await test(14, "🔢 카운팅 무게 · 횟수 빠른 고르기 — 지난 기록(같은 줄만 · 다른 자세 안 섞음) · 맨몸/무게 칩 · ±1kg 소수 · 횟수 칩 · ±5 · 직접 · 같은 무게 불러오기(횟수는 0부터) · 줄 중량 먼저 · 고르기만으론 기록 0 · 세트 완료 한 번", async () => {
  await size(390, 844);
  await go("#book", { fresh: true });
  /* 가짜 지난 기록 — 어제: 풀 스쿼트 22.5kg 8·8 · 자세 없는 「스쿼트」 40kg 5(다른 줄 — 섞이면 안 됨) · 백 런지 맨몸 15 · 사레레 구간 세트, 사흘 전: 스탠딩 컬 2.5kg 12 */
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"), now = new Date().toISOString(), ago = n => { const t = new Date(); t.setDate(t.getDate() - n); return PS_APP.dayKey(t); };
    const put = (n, L) => { const log = WOLOG.log(L); d["checks/" + ago(n)] = { data: { date: ago(n), items: { workout: true }, notes: { workout: { sets: WOLOG.text(log), log } } }, updated_at: now }; };
    put(1, [{ ex: "스쿼트 · 풀 스쿼트", kg: 22.5, rep: 8, at: "07:00" }, { ex: "스쿼트", kg: 40, rep: 5, at: "07:05" }, { ex: "스쿼트 · 풀 스쿼트", kg: 22.5, rep: 8, at: "07:10" }, { ex: "런지 · 백 런지", kg: 0, rep: 15, at: "07:20" }, WOLOG.runEntry("사레레", [{ kg: 2, rep: 15 }, { kg: 6, rep: 12 }], "07:30")]);
    put(3, [{ ex: "덤벨 컬 · 스탠딩 컬", kg: 2.5, rep: 12, at: "08:00" }]);
    d["checks/" + PS_APP.dayKey()] = { data: { date: PS_APP.dayKey(), items: {}, notes: { journal: { text: "홈 글" } }, woPlan: { items: [{ ex: "스쿼트 · 풀 스쿼트", sets: 2 }, { ex: "런지 · 백 런지", sets: 1 }, { ex: "런지 · 맨 아래 자세", sets: 1 }], name: "", src: "", startedAt: "", at: "" } }, updated_at: now };
    d["marks/woplans"] = { data: { list: [], updatedAt: now }, updated_at: now };
    localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  const today = await ev("PS_APP.dayKey()"), past = D => JSON.stringify(Object.entries(D).filter(([p]) => p.startsWith("checks/") && p !== "checks/" + today));
  const pastBefore = past(await fdb());
  await go("#go");
  const day = () => ev(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")["checks/" + PS_APP.dayKey()] || {}).data || {}`);
  const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) throw new Error("없음 ${sel.replace(/"/g, "")}"); b.click(); return true; })()`);
  const st = () => ev(`PS_APP.goState()`);
  const shot = async (n, sel) => { if (!process.env.SHOT) return; await ev(`(() => { const t = document.getElementById('toast'); if (t) t.hidden = true; ${sel ? `const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollIntoView({ block: "center" });` : ""} return true; })()`); await sleep(100);
    const r = await P.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(join(process.env.SHOT, n + ".png"), Buffer.from(r.data, "base64")); };
  const setIn = (sel, v) => ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); if (!i) throw new Error("칸 없음"); i.focus(); i.value = ${JSON.stringify(String(v))}; i.dispatchEvent(new Event("change", { bubbles: true })); i.blur(); return true; })()`);
  /* 1. 카운팅을 열면 지난 28일 운동 세트만 이 기기에 — [이름, kg, 횟수] 만 · 지난 날짜 문서는 읽기만 */
  await waitFor(`(() => { const h = JSON.parse(localStorage.getItem("ps.wohist") || "null"); return h && Object.keys(h.days).length === 28; })()`, 8000, "지난 기록 읽음");
  const H = await ev(`JSON.parse(localStorage.getItem("ps.wohist"))`), y = Object.keys(H.days).sort().reverse()[0];
  ok(JSON.stringify(H.days[y].s) === JSON.stringify([["스쿼트 · 풀 스쿼트", 22.5, 8], ["스쿼트", 40, 5], ["스쿼트 · 풀 스쿼트", 22.5, 8], ["런지 · 백 런지", 0, 15]]), "어제 요약(구간 세트 빼고 이름 · kg · 횟수만) " + JSON.stringify(H.days[y]));
  /* 2. 홈 오늘 계획 담기 — 무게는 그 줄 지난 기록(22.5 · 자세 없는 「스쿼트」 40 아님), 목표 횟수는 비움(실적을 목표로 안 바꿈) */
  await waitFor(`document.querySelector('[data-gouse="plan"]')`, 5000, "홈 계획 칩");
  await click('[data-gouse="plan"]');
  await waitFor(`document.querySelectorAll('.go-row').length === 3`, 3000, "세 줄");
  let g = await st();
  const sq = g.items[0], bl = g.items[1], lu = g.items[2];
  ok(sq.key === "스쿼트 · 풀 스쿼트" && sq.kg === 22.5 && sq.reps === 0, "풀 스쿼트 = 22.5kg · 목표 자유 " + JSON.stringify(sq));
  ok(bl.kg === 0 && lu.kg === 0, "백 런지 맨몸 · 맨 아래(기록 없음) 0 " + JSON.stringify([bl, lu]));
  /* 3. 줄에서 바로 — 중량 먼저(직접 · ±1 소수 · 비우면 맨몸) · 세트 수. 목표 횟수 칸은 없다(2026-12-27 13:13 「중량만 처음에 … 횟수는 나중에 카운팅」) */
  ok(await ev(`document.querySelector('[data-gokg="${sq.id}"]').value === "22.5" && !document.querySelector('[data-goopen], [data-goin^="reps|"], [data-goed^="reps|"], [data-goed^="repsSet|"]')`), "줄에 중량 칸 · 목표 횟수 칸 없음");
  await setIn(`[data-gokg="${sq.id}"]`, ""); g = await st(); ok(g.items[0].kg === 0 && await ev(`document.querySelector('[data-gokg="${sq.id}"]').placeholder`) === "맨몸", "비우면 맨몸");
  await click(`[data-goed="kg|${sq.id}|1"]`); g = await st(); ok(g.items[0].kg === 1, "＋1kg " + g.items[0].kg);
  await setIn(`[data-gokg="${sq.id}"]`, "2.5"); g = await st(); ok(g.items[0].kg === 2.5, "직접 2.5 " + g.items[0].kg);
  await click(`[data-goed="kg|${sq.id}|1"]`); g = await st(); ok(g.items[0].kg === 3.5, "소수 보존 ＋1 → 3.5 " + g.items[0].kg);
  await setIn(`[data-gosets="${sq.id}"]`, "4"); g = await st(); ok(g.items[0].sets === 4 && /4개 운동|3개 운동 · 6세트/.test(await ev(`document.getElementById('go-tot').textContent`)), "세트 직접 4 · 합계 " + await ev(`document.getElementById('go-tot').textContent`));
  await setIn(`[data-gosets="${sq.id}"]`, "2"); await setIn(`[data-gokg="${sq.id}"]`, "22.5"); g = await st();
  ok(g.items[0].kg === 22.5 && g.items[0].sets === 2 && !g.items[0].reps, "중량 22.5 · 세트 2 " + JSON.stringify(g.items[0]));
  await shot("go-5-edit", ".go-row");
  let b = await day();
  ok(!b.notes.workout && !b.psGo, "줄 고치기만으로 기록이 생김 " + JSON.stringify(b.notes));
  /* 4. 시작 — 빠른 고르기가 있어도 큰 숫자 · ±1 · 세트 완료가 폰 첫 화면 안 */
  await click('[data-go="start"]');
  await waitFor(`document.getElementById('go-n') && document.querySelector('[data-go="repeat"]')`, 3000, "세는 화면 · 같은 세트 단추");
  const L1 = await ev(`(() => { const tb = document.getElementById('tabbar').getBoundingClientRect(), q = s => document.querySelector(s).getBoundingClientRect();
    return { big: q('.go-big').height, bigTop: q('.go-big').top, done: q('[data-go="done"]').bottom <= tb.top, sw: document.documentElement.scrollWidth, iw: innerWidth,
      chips: [...document.querySelectorAll('.go-q .chip')].filter(x => x.offsetParent).map(x => Math.round(x.getBoundingClientRect().height)), rep: document.querySelector('[data-go="repeat"]').textContent.trim(),
      cnt: [...document.querySelectorAll('[data-go^="cntset|"]')].map(x => x.textContent).join(","), kg: [...document.querySelectorAll('#go-qkg .chip')].map(x => x.textContent + (x.getAttribute("aria-pressed") === "true" ? "*" : "")).join(",") }; })()`);
  ok(L1.done && L1.big >= 120 && L1.sw <= L1.iw && L1.chips.every(h => h >= 44), "세는 화면 배치 " + JSON.stringify(L1));
  ok(/^↻ 지난 무게 \d+\/\d+ · 22\.5kg \(그때 8회\)$/.test(L1.rep) && L1.cnt === "3,5,8,10,12,15,20" && /22\.5kg\*/.test(L1.kg) && L1.kg.startsWith("맨몸") && await ev(`document.getElementById('go-n').textContent`) === "0", "빠른 고르기 · 0부터 " + JSON.stringify(L1));
  await shot("go-6-quick");
  /* 5. 고르기 — 횟수 칩 · ±5 · 직접 · 무게 칩 · ±1 은 지금 숫자 · 무게만, 기록 0 */
  await click('[data-go="cntset|12"]'); ok(await ev(`document.getElementById('go-n').textContent`) === "12" && await ev(`document.querySelector('[data-go="cntset|12"]').getAttribute('aria-pressed')`) === "true", "횟수 칩 12");
  await click('[data-go="cnt|5"]'); ok(await ev(`document.getElementById('go-n').textContent`) === "17", "+5 → 17");
  await click('[data-go="cnt|-5"]'); await click('.go-big'); ok(await ev(`document.getElementById('go-n').textContent`) === "13", "−5 · 큰 숫자 +1 → 13");
  await setIn('#go-cnt', "9"); ok(await ev(`document.getElementById('go-n').textContent`) === "9" && await ev(`document.getElementById('go-cnt').value`) === "", "직접 9");
  await click('[data-go="kgset|0"]'); g = await st(); ok(g.items[0].kg === 0 && await ev(`document.getElementById('go-kg').value`) === "", "맨몸 칩");
  await click('[data-go="kg|1"]'); await click('[data-go="kg|1"]'); g = await st(); ok(g.items[0].kg === 2 && await ev(`document.querySelector('[data-go="kgset|0"]').getAttribute('aria-pressed')`) === "false", "＋1kg 두 번 = 2");
  ok(!g.items[0].reps && g.run.count === 9, "목표 없음 · 센 횟수 9 " + JSON.stringify([g.items[0].reps, g.run.count]));
  b = await day(); ok(!b.notes.workout && !b.psGo, "고르기만으로 기록이 생김");
  /* 6. 지난 무게(어제 기록) 불러오기 — 무게 22.5kg 만, 센 숫자(9)는 그대로. 「세트 완료」 한 번에 한 세트 */
  await click('[data-go="repeat"]');
  g = await st(); ok(g.items[0].kg === 22.5 && g.run.count === 9 && await ev(`document.getElementById('go-n').textContent`) === "9", "무게만 불러오기 " + JSON.stringify([g.items[0].kg, g.run.count]));
  b = await day(); ok(!b.notes.workout, "불러오기만으로 기록");
  await waitFor(`!document.querySelector('[data-go="done"][disabled]')`, 3000, "완료 단추");
  await ev(`(() => { const d = document.querySelector('[data-go="done"]'); d.click(); d.click(); return true; })()`);
  await waitFor(`document.getElementById('go-left')`, 4000, "쉬는 시간");
  await sleep(300);
  b = await day();
  ok(b.notes.workout.log.length === 1 && /^스쿼트 · 풀 스쿼트 22\.5kg 9$/m.test(b.notes.workout.sets) && b.psGo.length === 1, "한 세트만 " + JSON.stringify(b.notes.workout));
  /* 7. 다음 세트 — 0부터 · 이번엔 오늘 방금 한 세트가 「같은 무게」(횟수는 안 가져옴) */
  await click('[data-go="nextset"]');
  await waitFor(`document.getElementById('go-n') && document.querySelector('[data-go="repeat"]')`, 3000, "2세트째");
  ok(/^↻ 같은 무게 · 22\.5kg \(그때 9회\)$/.test(await ev(`document.querySelector('[data-go="repeat"]').textContent.trim()`)) && await ev(`document.getElementById('go-n').textContent`) === "0", "오늘 세트가 같은 무게로 · 0부터");
  await click('[data-go="repeat"]'); ok(await ev(`document.getElementById('go-n').textContent`) === "0" && await ev(`document.querySelector('[data-go="done"]').disabled`), "같은 무게가 횟수를 채움");
  await click('[data-go="cntset|8"]'); await click('[data-go="done"]');
  await waitFor(`document.getElementById('go-left')`, 4000, "쉬는 시간 2");
  b = await day(); ok(b.notes.workout.log.filter(x => x.ex === "스쿼트 · 풀 스쿼트" && x.kg === 22.5).map(x => x.rep).join(",") === "9,8" && b.psGo.length === 2, "두 번째 세트 " + JSON.stringify(b.notes.workout.log));
  /* 8. 다음 운동 백 런지 — 같은 운동의 다른 자세(맨 아래) 기록이 안 섞이고 맨몸 15 */
  await click('[data-go="nextset"]');
  await waitFor(`document.querySelector('.go-name') && document.querySelector('.go-name').textContent === "런지 · 백 런지"`, 3000, "백 런지");
  ok(/^↻ 지난 무게 \d+\/\d+ · 맨몸 \(그때 15회\)$/.test(await ev(`document.querySelector('[data-go="repeat"]').textContent.trim()`)), "백 런지 지난 무게 " + await ev(`document.querySelector('[data-go="repeat"]').textContent`));
  ok(await ev(`[...document.querySelectorAll('[data-go^="cntset|"]')].map(x => x.textContent).join(",")`) === "10,15,20,25,30,40,50", "백 런지(최근 15회) = 높은 횟수 칩");
  await click('[data-go="skip"]');
  await waitFor(`document.querySelector('.go-name').textContent === "런지 · 맨 아래 자세"`, 3000, "맨 아래 자세");
  ok(await ev(`!document.querySelector('[data-go="repeat"]')`), "기록 없는 자세에 다른 자세 기록 불러오기가 뜸");
  /* 9. 지난 날짜 문서는 안 바뀜 · 다시 열면 지난 날은 다시 안 읽음 · 320 폭 */
  const pastAfter = past(await fdb());
  ok(pastAfter === pastBefore, "지난 날짜 문서가 바뀜");
  await go("#go");
  await waitFor(`document.getElementById('go-n')`, 4000, "다시 연 세는 화면");
  await sleep(500);
  const gets = await ev(`window.__FAKELOG.filter(x => x[0] === "get" && /^checks\\/\\d{4}-\\d\\d-\\d\\d$/.test(x[1]) && x[1] !== "checks/" + PS_APP.dayKey()).length`);
  ok(gets === 0, "다시 열 때 지난 날짜를 또 읽음 " + gets);
  await size(320, 700); await sleep(200);
  const L3 = await ev(`(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, b: [...document.querySelectorAll('.go-run .btn, .go-run .chip')].filter(x => x.offsetParent && x.getBoundingClientRect().width).map(x => Math.round(x.getBoundingClientRect().height)) }))()`);
  ok(L3.sw <= L3.iw && L3.b.every(h => h >= 44), "320 세는 화면 " + JSON.stringify(L3));
  await shot("go-7-320");
  /* 짧은 폰(375×667)에서도 세트 완료가 첫 화면 안 */
  await size(375, 667); await go("#go"); await waitFor(`document.getElementById('go-n')`, 4000, "375 세는 화면");
  const L4 = await ev(`(() => { const tb = document.getElementById('tabbar').getBoundingClientRect(), d = document.querySelector('[data-go="done"]').getBoundingClientRect(); return { done: d.bottom, tb: tb.top }; })()`);
  ok(L4.done <= L4.tb, "375×667 세트 완료가 첫 화면 밖 " + JSON.stringify(L4));
  await shot("go-8-375");
  await size(390, 844);
});
await size(390, 844);
await test(15, "🧊 3D 동작 보기(#3d) — 교과서에서 열기 · 그림 · 앞/옆/뒤 · 끌어 돌리기 · 동작 슬라이더 · 느리게 재생/정지 · 비교 예시 · 발 고정 · 키 · 나가기 · 다시 열기 · 자료 없이 · 폰/맥 배치", async () => {
  const shot = async n => { if (!process.env.SHOT) return; const r = await P.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(join(process.env.SHOT, n + ".png"), Buffer.from(r.data, "base64")); };
  const st = () => ev(`SQ3D.state()`);
  const near = (a, b, e = 0.02) => Math.abs(a - b) < e;
  await go("#book/" + encodeURIComponent("런지") + "/f/" + encodeURIComponent("맨 아래 자세"), { fresh: true });
  const L0 = await ev(`(() => { const a = document.querySelector('.bk-head .bk-3d'); if (!a) return null; const r = a.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, ih: innerHeight, h: r.height, sw: document.documentElement.scrollWidth, iw: innerWidth }; })()`);
  ok(L0 && L0.bottom < L0.ih * 0.5 && L0.h >= 36, "교과서 머리 칸 🧊 3D 단추 " + JSON.stringify(L0));
  ok(L0.sw <= L0.iw, "교과서 가로 넘침");
  ok(await title() === "맨 아래 자세", "교과서 쪽이 그대로 " + await title());
  /* 1. 교과서 → #3d */
  await ev(`document.querySelector('.bk-head .bk-3d').click(), true`);
  await waitFor(`window.SQ3D && SQ3D.state().active && document.querySelector('.s3 canvas')`, 4000, "3D 화면");
  await sleep(300);
  let s = await st();
  ok((await ev(`location.hash`)) === "#3d", "주소 #3d");
  ok(await ev(`document.querySelector('#tabbar a.on').dataset.v`) === "book", "켜진 탭은 교과서");
  ok(["webgl", "2d"].includes(s.mode), "그리기 방식 " + s.mode);
  const px = await ev(`SQ3D.sample()`);
  ok(px && px.lit > 40, "가운데에 모형이 안 그려짐 " + JSON.stringify(px));
  const L1 = await ev(`(() => { const tb = document.getElementById('tabbar').getBoundingClientRect(), stg = document.getElementById('s3-stage').getBoundingClientRect(), pl = document.getElementById('s3-play').getBoundingClientRect(), sl = document.getElementById('s3-t').getBoundingClientRect();
    const small = [...document.querySelectorAll('.s3 button, .s3 a.btn, .s3 input')].filter(x => x.offsetParent && x.getBoundingClientRect().height < 44).map(x => x.id || x.textContent.trim());
    return { sw: document.documentElement.scrollWidth, iw: innerWidth, stgH: stg.height, stgB: stg.bottom, plB: pl.bottom, slB: sl.bottom, tb: tb.top, small }; })()`);
  ok(L1.sw <= L1.iw, `가로 넘침 ${L1.sw}>${L1.iw}`);
  ok(L1.stgH >= 280 && L1.slB <= L1.tb && L1.plB <= L1.tb, "폰 첫 화면에 그림 · 슬라이더 · 재생 " + JSON.stringify(L1));
  ok(!L1.small.length, "44px 안 되는 단추 " + L1.small.join(","));
  await shot("3d-1-390");
  /* 2. 앞 · 옆 · 뒤 */
  await ev(`SQ3D.set({ play: false }), true`);
  await ev(`document.querySelector('[data-s3v="side"]').click(), true`);
  await waitFor(`SQ3D.state().yawTo === null`, 5000, "옆으로 돌기");
  s = await st(); ok(near(((s.yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), Math.PI / 2) && s.view === "side", "옆 yaw " + s.yaw);
  ok(await ev(`document.querySelector('[data-s3v="side"]').getAttribute('aria-pressed')`) === "true", "옆 단추 눌림 표시");
  await ev(`document.querySelector('[data-s3v="back"]').click(), true`);
  await waitFor(`SQ3D.state().yawTo === null`, 5000, "뒤로 돌기");
  s = await st(); ok(near(Math.abs(Math.cos(s.yaw) + 1), 0, 0.01) && s.view === "back", "뒤 yaw " + s.yaw);
  await ev(`document.querySelector('[data-s3v="front"]').click(), true`);
  await waitFor(`SQ3D.state().yawTo === null`, 5000, "앞으로 돌기");
  /* 3. 끌어 돌리기 (마우스) */
  const cv = await ev(`(() => { const r = document.querySelector('.s3 canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const y0 = (await st()).yaw;
  await P.send("Input.dispatchMouseEvent", { type: "mousePressed", x: cv.x, y: cv.y, button: "left", clickCount: 1 });
  for (let k = 1; k <= 6; k++) await P.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: cv.x + k * 20, y: cv.y, button: "left", buttons: 1 });
  await P.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: cv.x + 120, y: cv.y, button: "left", clickCount: 1 });
  await sleep(150);
  ok((await st()).yaw - y0 > 0.3, "끌어도 안 돌아감 " + ((await st()).yaw - y0));
  await waitFor(`!SQ3D.state().running`, 6000, "관성 끝나면 그리기 멈춤");
  /* 4. 동작 슬라이더 */
  await ev(`(() => { const r = document.getElementById('s3-t'); r.value = 100; r.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await sleep(150); s = await st();
  ok(s.t === 1 && !s.play, "슬라이더 끝 = 맨 아래 " + s.t);
  ok((await ev(`document.getElementById('s3-ph').textContent`)) === "맨 아래", "단계 글 " + await ev(`document.getElementById('s3-ph').textContent`));
  ok(/맨 아래/.test(await ev(`document.getElementById('s3-t').getAttribute('aria-valuetext')`)), "슬라이더 읽기 글");
  /* 5. 느리게 재생 · 정지 */
  await ev(`document.getElementById('s3-play').click(), true`); await sleep(700);
  s = await st(); ok(s.play && s.running && s.t < 1, "재생 중 동작이 안 바뀜 " + JSON.stringify(s));
  ok(/정지/.test(await ev(`document.getElementById('s3-play').textContent`)), "재생 단추 글");
  await ev(`document.getElementById('s3-play').click(), true`);
  const tA = (await st()).t; await sleep(400); s = await st();
  ok(!s.play && s.t === tA && !s.running, "정지 뒤에도 움직임 " + JSON.stringify(s));
  /* 6. 비교 예시 — 뒤꿈치(옆으로) · 무릎 방향(앞으로) */
  await ev(`SQ3D.set({ t: 0.9 }), document.querySelector('[data-s3c="heel"]').click(), true`);
  await waitFor(`SQ3D.state().yawTo === null`, 5000, "비교 — 옆으로");
  s = await st(); ok(s.cmp === "heel" && s.figs === 2 && s.view === "side", "뒤꿈치 비교 " + JSON.stringify(s));
  const lab = await ev(`[...document.querySelectorAll('.s3-lab')].filter(x => !x.hidden).map(x => ({ t: x.textContent, l: x.getBoundingClientRect().left }))`);
  ok(lab.length === 2 && /A · 뒤꿈치 붙임/.test(lab[0].t) && /B · 뒤꿈치 들림/.test(lab[1].t) && lab[0].l < lab[1].l, "이름표 " + JSON.stringify(lab));
  ok(/판정하지 않아요/.test(await ev(`document.querySelector('.s3-cmp').textContent`)) && /뒤꿈치/.test(await ev(`document.getElementById('s3-cap').textContent`)), "비교 설명 · 판정 아님 글");
  ok((await ev(`SQ3D.sample()`)).lit > 10, "비교 그림");
  await shot("3d-2-heel");
  await ev(`document.querySelector('[data-s3c="knee"]').click(), true`);
  await waitFor(`SQ3D.state().yawTo === null`, 5000, "비교 — 앞으로");
  s = await st(); ok(s.cmp === "knee" && s.view === "front", "무릎 비교 " + JSON.stringify(s));
  await shot("3d-3-knee");
  /* 7. 모형 — 발 고정 · 마디 길이 그대로 · 예시 차이 */
  const G = await ev(`(() => { const P = SQ3D.pose, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), out = { fix: 0, len: 0, heelUp: 0, toe: 0, knee: 0, ankY: 9 };
    for (const vr of ["", "heel", "knee"]) { const a = P(0, vr); for (const d of [0, .25, .5, .75, 1]) { const b = P(d, vr);
      for (const [h, k, an] of [[13, 14, 15], [18, 19, 20]]) out.len = Math.max(out.len, Math.abs(D(b[h], b[k]) - .43), Math.abs(D(b[k], b[an]) - .42));
      if (vr === "heel") for (const i of [17, 22]) out.toe = Math.max(out.toe, D(a[i], b[i]));   /* 뒤꿈치 들림: 발볼이 축 — 발끝은 2cm 안 */
      else for (const i of [15, 16, 17, 20, 21, 22]) out.fix = Math.max(out.fix, D(a[i], b[i]));
      for (const i of [16, 17, 21, 22]) out.ankY = Math.min(out.ankY, b[i][1]); } }
    out.heelUp = P(1, "heel")[16][1] - P(0, "heel")[16][1]; out.knee = P(1, "")[14][0] - P(1, "knee")[14][0]; return out; })()`);
  ok(G.fix < 1e-6 && G.toe < 0.02, "발이 미끄러짐 " + JSON.stringify(G));
  ok(G.len < 2e-3, "넙다리 · 정강이 길이가 변함 " + G.len);
  ok(G.heelUp > 0.05 && G.knee > 0.05 && G.ankY >= 0, "예시 차이(뒤꿈치 들림 · 무릎 안으로) " + JSON.stringify(G));
  /* 8. 키 — 2 옆 · Space 재생 · H 강조 · Esc 나가기 */
  await ev(`document.querySelector('[data-s3c=""]').click(), document.body.focus(), true`);
  const key = async (key, code, kc) => { await P.send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode: kc }); await P.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: kc }); await sleep(120); };
  await ev(`document.activeElement && document.activeElement.blur(), true`);
  await key("2", "Digit2", 50); await waitFor(`SQ3D.state().yawTo === null && SQ3D.state().view === "side"`, 5000, "키 2 = 옆");
  await key(" ", "Space", 32); ok((await st()).play, "Space 재생");
  await key(" ", "Space", 32); ok(!(await st()).play, "Space 정지");
  const hl0 = (await st()).hl; await key("h", "KeyH", 72); ok((await st()).hl === !hl0, "H 강조 바꿈");
  await key("h", "KeyH", 72);
  await ev(`SQ3D.set({ t: 0.37, cmp: "heel" }), true`); await waitFor(`SQ3D.state().yawTo === null`, 5000, "비교 고정");
  await ev(`SQ3D.set({ play: true }), true`); await sleep(200);
  await key("Escape", "Escape", 27); await sleep(300);
  ok((await ev(`location.hash`)) === "#book", "Esc → 교과서 " + await ev(`location.hash`));
  s = await st(); ok(!s.active && !s.running, "나가면 그리기 멈춤 " + JSON.stringify(s));
  await sleep(300); ok((await st()).frames === s.frames, "나간 뒤에도 그림");
  ok(await ev(`!!document.querySelector('.bk-page')`), "교과서 쪽으로 돌아옴");
  /* 9. 다시 열기 — 같은 탭에서 · 새로 열어도 비교 · 방향 · 재생 그대로 */
  await ev(`location.hash = "#3d", true`); await waitFor(`SQ3D.state().active`, 3000, "다시 열기");
  s = await st(); ok(s.cmp === "heel" && s.view === "side" && s.play && s.running, "다시 연 상태 " + JSON.stringify(s));
  ok(await ev(`document.querySelectorAll('.s3 canvas').length`) === 1, "캔버스 겹침");
  await ev(`SQ3D.set({ play: false, t: 0.5 }), true`); await sleep(400);
  await go("#3d"); await waitFor(`SQ3D.state().active`, 3000, "새로 열기");
  s = await st(); ok(s.cmp === "heel" && s.view === "side" && !s.play && near(s.t, 0.5, 1e-6), "새로 연 상태 " + JSON.stringify(s));
  ok(await ev(`/스쿼트/.test((document.querySelector('#s3-wl a') || {}).textContent || "")`), "교과서 스쿼트 쪽 링크");
  await ev(`document.querySelector('#s3-wl a').click(), true`); await sleep(250);
  ok(await title() === "풀 스쿼트" && !(await st()).active, "스쿼트 교과서 쪽으로 " + await title());
  /* 10. 320 · 맥 1280 */
  await size(320, 640); await go("#3d"); await waitFor(`SQ3D.state().active`, 3000, "320");
  const L3 = await ev(`({ sw: document.documentElement.scrollWidth, iw: innerWidth, lab: [...document.querySelectorAll('.s3-lab')].filter(x => !x.hidden).map(x => { const r = x.getBoundingClientRect(); return [r.left, r.right]; }) })`);
  ok(L3.sw <= L3.iw && L3.lab.every(([l, r]) => l >= 0 && r <= L3.iw), "320 넘침 " + JSON.stringify(L3));
  await shot("3d-4-320");
  await size(1280, 900); await sleep(300);
  const L4 = await ev(`(() => { const a = document.getElementById('s3-stage').getBoundingClientRect(), b = document.querySelector('.s3-side').getBoundingClientRect(); return { aR: a.right, bL: b.left, aH: a.height, bT: b.top, aT: a.top, sw: document.documentElement.scrollWidth, iw: innerWidth }; })()`);
  ok(L4.bL > L4.aR && L4.aH >= 420 && Math.abs(L4.bT - L4.aT) < 4 && L4.sw <= L4.iw, "맥 두 칸 " + JSON.stringify(L4));
  ok((await ev(`SQ3D.sample()`)).lit > 10, "맥 그림");
  await shot("3d-5-1280");
  await ev(`SQ3D.set({ cmp: "" }), true`);
  await size(390, 844);
  /* 11. 운동 자료 없이 — 교과서 빈 칸에도 3D 단추 · 3D 는 그대로 */
  const sid = (await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `Object.defineProperty(window, "__SEED", { value: {}, writable: false, configurable: false });` })).identifier;
  await P.send("Page.navigate", { url: "about:blank" }); await sleep(50);
  await P.send("Storage.clearDataForOrigin", { origin: BASE, storageTypes: "all" });   /* 기기 보관(데이터 절약 캐시)까지 비워 정말 자료 없는 첫 열기 */
  await P.send("Page.navigate", { url: BASE + "/pose/index.html?r=" + Date.now() + "#book" });
  await waitFor(`document.querySelector('main .bk-3d')`, 6000, "자료 없는 교과서의 3D 단추");
  await ev(`document.querySelector('main .bk-3d').click(), true`);
  await waitFor(`window.SQ3D && SQ3D.state().active`, 4000, "자료 없이 3D");
  await sleep(200);
  ok((await ev(`SQ3D.sample()`)).lit > 40, "자료 없이 그림");
  ok(await ev(`!PS_APP.data() && !document.querySelector('#s3-wl a')`), "자료 없을 땐 교과서 링크 없음");
  await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: sid });
  await go("", { fresh: true });
  /* 12. 3D 에서 바로 카메라 화면으로 — 재생 중이어도 그리기가 멈춘다 (카메라는 시작하지 않는다) */
  await go("#3d"); await waitFor(`SQ3D.state().active`, 3000, "카메라 전환 전 3D");
  await ev(`SQ3D.set({ play: true }), true`); await sleep(200);
  ok((await st()).running, "재생 중 그리기 돌아감");
  await ev(`location.hash = "#cam/x/" + encodeURIComponent("스쿼트") + "/" + encodeURIComponent("풀 스쿼트"), true`); await sleep(300);
  s = await st(); ok(!s.active && !s.running, "카메라로 바로 가면 3D 그리기 멈춤 " + JSON.stringify(s));
  await sleep(300); ok((await st()).frames === s.frames, "카메라 화면에서 숨은 3D 가 계속 그림");
  await ev(`SQ3D.set({ play: false }), true`);
  await go("", { fresh: true });
});
await test(16, "▶ 앱 안 영상 재생 — 교과서 사진 위 · 장면 시점 · 출처 정확히 · 누른 뒤에만 · 재생기 하나 · 닫기 · Esc · 뒤로 · 화면 바꾸면 작은 창 · 자세 카드 · 영상 정리 · 320/1280", async () => {
  await size(390, 844);
  const BK = (ex, f) => "#book/" + encodeURIComponent(ex) + "/f/" + encodeURIComponent(f);
  const pst = () => ev(`(() => { const d = document.getElementById('psplay'), F = [...document.querySelectorAll('iframe')].filter(f => /youtube/.test(f.src)), on = !!(d && !d.hidden);
    return { open: on, mode: on ? d.dataset.mode : "", modal: on && d.getAttribute('aria-modal') === 'true' && ['big', 'full'].includes(d.dataset.mode), n: document.querySelectorAll('#psplay').length, fr: F.length, src: F[0] ? F[0].src : "", title: F[0] ? F[0].title : "",
      allow: F[0] ? F[0].allow : "", tall: !!document.querySelector('.pp-frame.tall'), h: d ? d.querySelector('#psplay-h').textContent : "", sub: d ? d.querySelector('.pp-sub').textContent : "",
      orig: d && d.querySelector('.pp-foot a') ? [d.querySelector('.pp-foot a').href, d.querySelector('.pp-foot a').target, d.querySelector('.pp-foot a').rel] : null,
      marks: d ? [...d.querySelectorAll('.pp-marks [data-ppat]')].map(b => b.textContent.trim() + (b.getAttribute('aria-pressed') === 'true' ? "*" : "")) : [],
      inDlg: !!(d && d.contains(document.activeElement)), act: document.activeElement ? (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || "").trim() : "",
      st: !!(history.state && history.state.psplay), hash: decodeURIComponent(location.hash), hl: history.length }; })()`);
  const q = u => { const x = new URL(u); return { id: x.pathname.split("/").pop(), start: x.searchParams.get("start"), ps: x.searchParams.get("playsinline"), ap: x.searchParams.get("autoplay"), host: x.host }; };
  const key = async k => { for (const type of ["keyDown", "keyUp"]) await P.send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: k === "Escape" ? 27 : 0 }); };

  /* 1) 교과서 — 사진 한 장 자세: 사진 위 ▶ (첫 화면 · 아래 고정 단추 위) · 누르기 전엔 iframe · 요청 없음 */
  ytReq.length = 0;
  await go(BK("런지", "백 런지"), { fresh: true });
  let r = await ev(`(() => { const b = document.querySelector('.bk-mwrap .pp-on'), img = document.querySelector('.bk-mwrap img'), cta = document.querySelector('.bk-cta');
    if (!b) return null; const x = b.getBoundingClientRect(), i = img.getBoundingClientRect(), c = cta.getBoundingClientRect();
    return { txt: b.textContent.trim(), aria: b.getAttribute('aria-label'), onImg: x.left >= i.left && x.top >= i.top && x.right <= i.right && x.bottom <= i.bottom, vis: x.top >= 0 && x.bottom <= c.top, h: x.height, w: x.width,
      fr: [...document.querySelectorAll('iframe')].filter(f => /youtube/.test(f.src)).length, out: document.querySelectorAll('.bk-page a[href*="youtu"]').length, more: document.querySelector('.bk-more').textContent }; })()`);
  ok(r, "사진 위 ▶ 단추가 없음");
  ok(/2:10/.test(r.txt) && /백 런지/.test(r.aria) && /2:10부터/.test(r.aria), "▶ 글 · 이름 " + JSON.stringify(r));
  ok(r.onImg && r.vis, "▶ 가 사진 위 · 첫 화면(아래 고정 단추 위)에 안 보임 " + JSON.stringify(r));
  ok(r.h >= 44, "▶ 손가락 44 아님 " + r.h);
  ok(r.fr === 0 && ytReq.length === 0, `누르기 전에 iframe ${r.fr} · 유튜브 요청 ${ytReq.length}`);
  ok(r.out === 0, "교과서에 밖으로 나가는 유튜브 링크가 남음");
  ok(/시범 영상 2:10 — 이 앱에서 재생/.test(r.more), "더 보기의 시범 영상이 앱 안 재생 아님");
  const hl0 = (await pst()).hl;
  /* 사진 위 ⤢(크게) = 처음부터 중간 크기 창 — 사진 자리(▶ · 사진 본체)는 시험 18 */
  ok(await ev(`!!document.querySelector('.bk-mwrap .pp-big[data-mode="big"]') && document.querySelector('.bk-mwrap .pp-on').dataset.mode === "inline"`), "사진 위 ▶(사진 자리) · ⤢(크게) 두 단추");
  await ev(`document.querySelector('.bk-mwrap .pp-big').click(), true`); await sleep(250);
  let s = await pst(), u = q(s.src);
  ok(s.open && s.modal && s.n === 1 && s.fr === 1, "재생기 하나가 안 열림 " + JSON.stringify(s));
  ok(u.host === "www.youtube-nocookie.com" && u.id === "lunge000001" && u.start === "130" && u.ps === "1" && u.ap === "1", "주소 " + s.src);
  ok(/autoplay/.test(s.allow) && /fullscreen/.test(s.allow) && /유튜브 영상/.test(s.title), "iframe allow · title " + JSON.stringify([s.allow, s.title]));
  ok(/런지 · 백 런지/.test(s.h) && /코치A/.test(s.sub) && /2:10부터/.test(s.sub), "재생기 제목 · 출처 " + JSON.stringify([s.h, s.sub]));
  ok(s.orig && s.orig[0] === "https://youtu.be/lunge000001?t=130" && s.orig[1] === "_blank" && /noopener/.test(s.orig[2]), "원본 유튜브 링크 " + JSON.stringify(s.orig));
  ok(s.inDlg && s.st && s.hl === Math.min(50, hl0 + 1), "초점 · 뒤로 기록 한 칸 " + JSON.stringify([s.inDlg, s.st, s.hl, hl0]));   // 브라우저 방문 기록은 50 에서 멈춤
  ok(s.hash === decodeURIComponent(BK("런지", "백 런지")), "주소가 바뀜 " + s.hash);
  /* 다시 그려도(자료가 새로 와도) 재생기 · 영상 그대로 */
  await ev(`PS_APP.render(), true`); await sleep(100);
  s = await pst(); ok(s.open && s.fr === 1 && q(s.src).start === "130", "다시 그리면 재생기가 꺼짐");
  /* ✕ 닫기 → iframe 지움 · 기록 한 칸 되돌림 · 같은 자리 · 연 단추로 초점 */
  await ev(`document.querySelector('#psplay .pp-x').click(), true`); await sleep(300);
  s = await pst();
  ok(!s.open && s.fr === 0 && !s.st, "✕ 로 안 닫힘 · iframe 남음 " + JSON.stringify(s));
  ok(s.hash === decodeURIComponent(BK("런지", "백 런지")) && await title() === "백 런지", "닫았더니 다른 쪽 " + s.hash);
  ok(/백 런지 시범 영상/.test(s.act), "초점이 연 단추로 안 돌아옴 " + s.act);
  /* 뒤로 → 재생기만 닫힘(쪽은 그대로 · 처음부터 크게 연 것) */
  await ev(`document.querySelector('.bk-mwrap .pp-big').click(), true`); await sleep(200);
  ok((await pst()).open, "다시 안 열림");
  await ev(`history.back(), true`); await sleep(400);
  s = await pst(); ok(!s.open && s.fr === 0, "뒤로로 안 닫힘 " + JSON.stringify(s));
  ok(s.hash === decodeURIComponent(BK("런지", "백 런지")) && await title() === "백 런지", "뒤로가 쪽까지 넘어감 " + s.hash);
  /* Esc → 닫힘 */
  await ev(`document.querySelector('.bk-mwrap .pp-big').click(), true`); await sleep(200);
  await key("Escape"); await sleep(300);
  s = await pst(); ok(!s.open && s.fr === 0 && !s.st, "Esc 로 안 닫힘 " + JSON.stringify(s));
  /* 바깥(배경) 누르기 → 닫힘 */
  await ev(`document.querySelector('.bk-mwrap .pp-big').click(), true`); await sleep(200);
  await ev(`document.getElementById('psplay-bg').dispatchEvent(new MouseEvent('click', { bubbles: true })), true`); await sleep(300);
  ok(!(await pst()).open, "바깥 누르기로 안 닫힘");
  /* 다른 화면으로 가도 끄지 않는다 — 작은 창으로 이어서(같은 영상 · 같은 시점) · ✕ 로만 멈춤 (2026-12-24 앱 기본값 §2) */
  await ev(`document.querySelector('.bk-mwrap .pp-big').click(), true`); await sleep(200);
  await ev(`location.hash = "#today", true`); await sleep(400);
  s = await pst(); ok(s.open && s.mode === "mini" && s.fr === 1 && q(s.src).start === "130" && !s.modal, "화면을 바꾸면 작은 창으로 이어야 함 " + JSON.stringify(s));
  ok(await ev(`document.querySelector('#tabbar a.on').dataset.v`) === "today", "오늘 화면으로 안 감");
  ok(await ev(`!document.querySelector('[inert]')`), "작은 창인데 뒤가 inert");
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);
  s = await pst(); ok(!s.open && s.fr === 0, "작은 창 ✕ 로 안 멈춤 " + JSON.stringify(s));

  /* 2) 장면 여러 장 — 장면마다 그 시점 · 다른 출처 장면은 그 출처 영상 · 재생기 안 장면 칩으로 건너뛰기(iframe 하나 · 기록 안 늘어남) */
  await go(BK("런지", "맨 아래 자세"));
  r = await ev(`({ sc: [...document.querySelectorAll('.bk-media .scenes figure .pp-on')].map(b => b.textContent.trim()), txt: [...document.querySelectorAll('.bk-media .ends [data-psplay]')].map(b => b.textContent.trim()), fr: [...document.querySelectorAll('iframe')].filter(f => /youtube/.test(f.src)).length })`);
  ok(JSON.stringify(r.sc) === JSON.stringify(["▶ 0:40", "▶ 1:05", "▶ 0:12", "▶ 처음"]), "장면 ▶ (시점 없는 장면은 처음부터) " + JSON.stringify(r.sc));
  ok(r.txt.length === 3 && /0:12 영상/.test(r.txt[2]) && r.fr === 0, "장면 설명 줄 ▶ " + JSON.stringify(r));
  ok(await ev(`[...document.querySelectorAll('.bk-media .scenes figure')].every(f => f.classList.contains('pp-slot') && f.querySelector(':scope > .pp-big'))`), "장면마다 사진 자리 · ⤢");
  await ev(`document.querySelectorAll('.bk-media .scenes figure .pp-big')[2].click(), true`); await sleep(250);
  s = await pst(); u = q(s.src);
  ok(u.id === "lungeShort3" && u.start === "12" && s.tall && s.mode === "big", "잘못된 예 = 코치C 쇼츠 0:12 (자세 영상으로 바꾸면 안 됨) " + JSON.stringify([s.src, s.tall, s.mode]));
  ok(/잘못된 예/.test(s.h) && /코치C/.test(s.sub), "장면 제목 · 출처 " + JSON.stringify([s.h, s.sub]));
  ok(JSON.stringify(s.marks) === JSON.stringify(["시작 0:40", "맨 아래 1:05", "잘못된 예 0:12*", "옆에서 처음"]), "장면 칩 " + JSON.stringify(s.marks));
  const hl1 = s.hl;
  await ev(`document.querySelector('#psplay [data-ppat="1"]').focus(), document.querySelector('#psplay [data-ppat="1"]').click(), true`); await sleep(250);
  s = await pst(); u = q(s.src);
  ok(s.open && s.fr === 1 && s.n === 1 && u.id === "lunge000001" && u.start === "65", "칩으로 맨 아래 1:05 " + JSON.stringify(s));
  ok(!s.tall && /맨 아래$/.test(s.h) && !/잘못된 예/.test(s.h) && /코치A/.test(s.sub) && !/코치C/.test(s.sub) && /1:05부터/.test(s.sub), "칩으로 바꾼 장면의 제목 · 코치 · 가로세로 " + JSON.stringify([s.h, s.sub, s.tall]));
  ok(s.act === "맨 아래 1:05부터" && s.inDlg, "칩을 누른 뒤 초점이 그 칩에 없음 " + s.act);
  ok(s.hl === hl1, "칩 누를 때마다 뒤로 기록이 늘어남 " + [hl1, s.hl]);
  ok(s.marks[1].endsWith("*"), "고른 칩 표시 " + s.marks);
  await ev(`document.querySelector('#psplay [data-ppat="2"]').click(), true`); await sleep(250);
  s = await pst(); ok(q(s.src).id === "lungeShort3" && s.tall && /잘못된 예$/.test(s.h) && /코치C/.test(s.sub) && s.act === "잘못된 예 0:12부터", "코치A → 코치C 칩 " + JSON.stringify([s.h, s.sub, s.tall, s.act]));
  await ev(`document.querySelector('#psplay [data-ppat="3"]').click(), true`); await sleep(250);
  s = await pst(); ok(q(s.src).id === "lunge000001" && q(s.src).start === "0" && !s.tall && /처음부터/.test(s.sub) && s.act === "옆에서 처음부터", "시점 없는 장면 칩 = 처음부터 " + JSON.stringify([s.src, s.sub, s.act]));
  /* 열린 채 다른 장면 ▶(사진 자리) → 같은 재생기가 그 장면 칸으로 — 재생기는 늘 하나 · 크게 넣은 뒤로 기록은 빠짐 */
  await ev(`PSPLAY.click(document.querySelectorAll('.bk-media .scenes figure .pp-on')[0]), true`); await sleep(300);
  s = await pst(); ok(s.n === 1 && s.fr === 1 && q(s.src).start === "40" && s.hl === hl1 && s.mode === "inline" && !s.st, "재생기가 둘이 되거나 기록이 남음 " + JSON.stringify(s));
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);
  ok(!(await pst()).open, "닫힘");

  /* 3) 출처 정확히 — 출처(코치B)의 영상 주소를 모르면 운동 첫 영상으로 메우지 않는다 · 출처가 없으면 운동 첫 영상(yt) */
  await go(BK("런지", "걷는 런지"));
  r = await ev(`({ n: document.querySelectorAll('.bk-page [data-psplay]').length, m: document.querySelector('.bk-media').textContent, more: document.querySelector('.bk-more').textContent })`);
  ok(r.n === 0 && /아래 글로 읽어요/.test(r.m) && !/시범 영상/.test(r.more), "모르는 출처를 다른 영상으로 메움 " + JSON.stringify(r));
  await go(BK("덤벨 로우", "원암 로우"));
  await ev(`document.querySelector('.bk-mwrap .pp-on').click(), true`); await sleep(250);
  s = await pst(); u = q(s.src); ok(u.id === "rowvideo001" && u.start === "45" && s.mode === "inline", "출처 없는 자세 = 운동 첫 영상 0:45 (사진 자리) " + s.src);
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);

  /* 4) 자세 카드(운동 화면) — 시점 글이 앱 안 재생 단추 · 밖으로 나가는 링크 없음 */
  await go("#ex/" + encodeURIComponent("런지") + "/f/" + encodeURIComponent("백 런지"));
  r = await ev(`({ b: [...document.querySelectorAll('.form.focus [data-psplay]')].map(b => b.textContent.trim()), out: document.querySelectorAll('.forms a[href*="youtu"]').length })`);
  ok(r.b.includes("▶ 2:10 영상") && r.out === 0, "자세 카드 ▶ " + JSON.stringify(r));
  /* 시점 없는 자세 — 영상 id 만 맞으면 처음부터(교과서 사진 위 · 자세 카드) */
  await go(BK("덤벨 컬", "스탠딩 컬"));
  ok(await ev(`(document.querySelector('.bk-mwrap .pp-on') || {}).textContent`) === "▶ 시범 영상 처음", "시점 없는 자세 사진 위 ▶");
  await ev(`document.querySelector('.bk-mwrap .pp-on').click(), true`); await sleep(250);
  s = await pst(); ok(q(s.src).id === "curlvideo01" && q(s.src).start === "0" && /처음부터/.test(s.sub) && s.orig[0] === "https://youtu.be/curlvideo01", "시점 없는 자세 = 처음부터 " + JSON.stringify([s.src, s.sub, s.orig]));
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);
  await go("#ex/" + encodeURIComponent("덤벨 컬") + "/f/" + encodeURIComponent("스탠딩 컬"));
  ok(await ev(`[...document.querySelectorAll('.form.focus [data-psplay]')].map(b => b.textContent.trim()).includes("▶ 영상 처음")`), "시점 없는 자세 카드 ▶ 영상 처음");
  await go("#ex/" + encodeURIComponent("런지") + "/f/" + encodeURIComponent("백 런지"));
  await ev(`[...document.querySelectorAll('.form.focus .pp-link[data-psplay]')].find(b => /2:10/.test(b.textContent)).click(), true`); await sleep(250);
  s = await pst(); ok(s.open && s.mode === "big" && q(s.src).start === "130", "자세 카드 글 사이 ▶ = 크게 " + s.src);
  await ev(`document.querySelector('#psplay .pp-x').click(), true`); await sleep(300);

  /* 5) 영상 정리 — 카드 ▶ 재생(주소 모르는 코치B 는 단추 없음) · 영상 자세히 ▶ 이 앱에서 재생 + 유튜브 ↗ */
  await go("#ex/" + encodeURIComponent("런지"));
  await ev(`(document.querySelector('[data-extab="vid"]') || {}).click && document.querySelector('[data-extab="vid"]').click(), true`); await sleep(200);
  r = await ev(`[...document.querySelectorAll('.vcard')].map(c => [c.querySelector('.vch').textContent, !!c.querySelector('[data-psplay]'), c.querySelectorAll('a[href*="youtu"]').length])`);
  ok(r.length === 3 && r.every(x => /코치B/.test(x[0]) ? !x[1] : x[1]) && r.every(x => !x[2]), "영상 정리 ▶ " + JSON.stringify(r));
  await ev(`[...document.querySelectorAll('.vcard')].find(c => /코치C/.test(c.querySelector('.vch').textContent)).querySelector('[data-psplay]').click(), true`); await sleep(250);
  s = await pst(); u = q(s.src); ok(u.id === "lungeShort3" && u.start === "0" && s.tall && /처음부터/.test(s.sub), "영상 정리 재생 " + JSON.stringify([s.src, s.sub]));
  await ev(`document.querySelector('#psplay [data-ppclose]').click(), true`); await sleep(300);
  await go("#ex/" + encodeURIComponent("런지") + "/v/lunge000001");
  r = await ev(`({ p: !!document.querySelector('.btn.primary[data-psplay]'), y: (document.querySelector('a.btn[href^="https://youtu.be/lunge000001"]') || {}).target })`);
  ok(r.p && r.y === "_blank", "영상 자세히 단추 " + JSON.stringify(r));
  await ev(`document.querySelector('.btn.primary[data-psplay]').click(), true`); await sleep(250);
  s = await pst(); ok(q(s.src).id === "lunge000001" && q(s.src).start === "0", "영상 자세히 재생 " + s.src);
  await ev(`document.querySelector('#psplay [data-ppclose]').click(), true`); await sleep(300);

  /* 6) 운동 정보 글 — 원본(x.src 유튜브)은 ▶ 앱 안 재생 + 원본 보기 ↗ 그대로 · 본문 유튜브 링크(youtu.be ?t= · watch · shorts)만 같은 재생기 · 가짜 도메인 · 짧은 id · 일반 링크는 그대로 */
  await go("#info/" + encodeURIComponent("요약 - 코치A 런지"));
  await waitFor(`document.querySelectorAll('.md a').length >= 6`, 6000, "정보 글 본문");
  r = await ev(`({ src: !!document.querySelector('main [data-psplay][data-url]'), orig: (([...document.querySelectorAll('main a')].find(a => a.textContent === "원본 보기 ↗") || {}).href) || "",
    yt: [...document.querySelectorAll('.md a')].map(a => [a.textContent, a.hasAttribute('data-ytu'), a.target]) })`);
  ok(r.src && r.orig === "https://www.youtube.com/watch?v=lunge000001&t=75s", "정보 원본 ▶ · 원본 링크 " + JSON.stringify(r));
  ok(JSON.stringify(r.yt) === JSON.stringify([["시범 1:30", true, "_blank"], ["처음부터", true, "_blank"], ["쇼츠", true, "_blank"], ["가짜", false, "_blank"], ["짧은 id", false, "_blank"], ["일반 글", false, "_blank"]]), "본문 링크 고르기 " + JSON.stringify(r.yt));
  await ev(`document.querySelector('main [data-psplay][data-url]').click(), true`); await sleep(250);
  s = await pst(); u = q(s.src); ok(u.id === "lunge000001" && u.start === "75" && /요약 - 코치A 런지/.test(s.h), "정보 원본 재생 " + JSON.stringify([s.src, s.h]));
  await ev(`document.querySelector('#psplay [data-ppclose]').click(), true`); await sleep(300);
  ok(/원본 영상/.test((await pst()).act), "정보 원본 닫으면 초점 돌아옴");
  for (const [lab, id, st, tall] of [["시범 1:30", "lungeShort3", "90", false], ["처음부터", "lunge000001", "0", false], ["쇼츠", "lungeShort3", "0", true]]) {
    await ev(`[...document.querySelectorAll('.md a')].find(a => a.textContent === ${JSON.stringify(lab)}).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })), true`); await sleep(250);
    s = await pst(); u = q(s.src); ok(s.open && u.id === id && u.start === st && s.tall === tall && /요약 - 코치A 런지/.test(s.sub), `본문 「${lab}」 ` + JSON.stringify([s.src, s.sub, s.tall]));
    await ev(`document.querySelector('#psplay [data-ppclose]').click(), true`); await sleep(300);
  }
  /* 가짜 도메인 · 일반 링크 · ⌘클릭은 재생기 안 열고 원래대로(시험에선 새 창 막음) */
  r = await ev(`(() => { const o = window.open; let n = 0; window.open = () => { n++; return null; };
    const out = ["가짜", "일반 글"].map(lab => { const a = [...document.querySelectorAll('.md a')].find(a => a.textContent === lab), ev = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      a.addEventListener('click', e => e.preventDefault(), { once: true }); a.dispatchEvent(ev); return !(document.getElementById('psplay') || { hidden: true }).hidden; });
    const a = [...document.querySelectorAll('.md a')].find(a => a.textContent === "처음부터"), ev = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, metaKey: true });
    a.addEventListener('click', e => e.preventDefault(), { once: true }); a.dispatchEvent(ev); out.push(!(document.getElementById('psplay') || { hidden: true }).hidden);
    window.open = o; return out; })()`);
  ok(JSON.stringify(r) === "[false,false,false]", "유튜브 아닌 링크 · ⌘클릭이 재생기를 엶 " + JSON.stringify(r));
  ok(JSON.stringify(await ev(`["https://youtu.be/lungeShort3?t=1m30s", "https://www.youtube.com/watch?v=lunge000001#t=45", "https://www.youtube-nocookie.com/embed/lunge000001?start=12", "https://youtube.com.evil.example/watch?v=lunge000001", "https://youtu.be/lunge0000012", "javascript:alert(1)", "https://www.youtube.com/watch?v=lunge00000%22"].map(u => (p => p ? p.id + "@" + p.t : null)(PS_APP.ytParse(u)))`))
    === JSON.stringify(["lungeShort3@90", "lunge000001@45", "lunge000001@12", null, null, null, null]), "유튜브 주소 읽기(도메인 · id 엄격)");

  /* 7) 폰 320 · 맥 1280 — 재생기가 화면 안 · 16:9 · 닫기 44 · 가로 넘침 없음 */
  for (const [w, h] of [[320, 640], [1280, 900]]) {
    await size(w, h); await go(BK("런지", "백 런지"));
    await ev(`document.querySelector('.bk-mwrap .pp-big').click(), true`); await sleep(300);
    r = await ev(`(() => { const d = document.getElementById('psplay').getBoundingClientRect(), f = document.querySelector('.pp-frame iframe').getBoundingClientRect(), x = document.querySelector('#psplay [data-ppclose]').getBoundingClientRect(), a = document.querySelector('.pp-foot a').getBoundingClientRect();
      return { d: [d.left, d.right, d.top, d.bottom, d.width], ratio: f.width / f.height, x: x.height, xin: x.right <= innerWidth && x.top >= 0, ain: a.bottom <= innerHeight + 1, iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth }; })()`);
    ok(r.d[0] >= 0 && r.d[1] <= r.iw && r.d[2] >= 0 && r.d[3] <= r.ih + 1, `${w}: 재생기가 화면 밖 ${JSON.stringify(r)}`);
    ok(Math.abs(r.ratio - 16 / 9) < 0.05, `${w}: 16:9 아님 ${r.ratio}`);
    ok(r.x >= 44 && r.xin && r.ain, `${w}: 닫기 · 원본 링크 ${JSON.stringify(r)}`);
    ok(w < 1000 || r.d[4] <= 960, `${w}: 너무 넓음 ${r.d[4]}`);
    ok(r.sw <= r.iw, `${w}: 가로 넘침 ${r.sw}`);
    await ev(`document.querySelector('#psplay [data-ppclose]').click(), true`); await sleep(300);
    /* 세로(쇼츠) 영상도 화면 안 — 320 에서 넘치지 않게 */
    await go(BK("런지", "맨 아래 자세"));
    await ev(`document.querySelectorAll('.bk-media .scenes figure .pp-big')[2].click(), true`); await sleep(300);
    r = await ev(`(() => { const d = document.getElementById('psplay'), b = d.getBoundingClientRect(), f = d.querySelector('.pp-frame.tall').getBoundingClientRect();
      return { d: [b.left, b.right, b.top, b.bottom], f: [f.left, f.right, f.width, f.height], dw: d.clientWidth, sw: d.scrollWidth, iw: innerWidth, ih: innerHeight, dsw: document.documentElement.scrollWidth }; })()`);
    ok(r.f[0] >= r.d[0] - 0.5 && r.f[1] <= r.d[1] + 0.5 && r.sw <= r.dw + 1 && r.d[0] >= 0 && r.d[1] <= r.iw && r.dsw <= r.iw && Math.abs(r.f[2] / r.f[3] - 9 / 16) < 0.05, `${w}: 세로 영상 넘침 ${JSON.stringify(r)}`);
    await ev(`document.querySelector('#psplay [data-ppclose]').click(), true`); await sleep(300);
  }
  await size(390, 844);
  ok(await ev(`window.__gum`) === 0, "카메라를 열려고 함");
  ok(!Object.keys(await fdb()).some(k => /yt|play|video|영상/i.test(k)), "재생이 서버에 뭔가 저장함");
});
await test(17, "같은 동작 · 타깃 비교 — 타깃 칩 고르기 · 방법 차이 · 출처 따로(채널 · 영상 id 먼저) · 「(글)」은 보이는 이름에서만 빼고 키는 그대로 · 노리는 곳 오표기 없음 · 기준 먼저 · 영상 안 목차(다른 운동 · 숨김) · 320", async () => {
  await size(390, 844);
  const BK = (ex, f) => "#book/" + encodeURIComponent(ex) + "/f/" + encodeURIComponent(f);
  const page = () => ev(`(() => { const T = document.querySelector('.bk-tcmp .tcmp'), K = document.querySelector('.bk-head .bk-tpick');
    return { tc: !!T, list: T ? [...T.querySelectorAll('.tcmp-pick .chip')].map(a => a.textContent.trim() + (a.classList.contains('on') ? "*" : "")) : [], chips: K ? [...K.querySelectorAll('.chip')].map(a => a.textContent.trim() + (a.classList.contains('on') && a.getAttribute('aria-current') === 'true' ? "*" : "")) : [],
      rows: T ? [...T.querySelectorAll('.tcmp-list ul li')].map(l => l.textContent.replace(/\s+/g, " ").trim()) : [], me: T && T.querySelector('li.me a') ? T.querySelector('li.me a').textContent : "",
      note: !!(T && T.querySelector('.tcmp-note')), tag: (document.querySelector('.bk-tag') || {}).textContent || "", pt: (document.querySelector('.bk-pt') || {}).textContent || "",
      order: [...document.querySelectorAll('.bk-page > section')].map(s => s.className.replace(/card\s*/, "").trim()).join(","),
      title: ((document.querySelector('.bk-title') || {}).firstChild || {}).textContent.trim(), pill: (document.querySelector('.bk-title .pill') || {}).textContent || "",
      coach: (document.querySelector('.bk-read .coach') || {}).textContent || "", caps: [...document.querySelectorAll('.bk-media figcaption')].map(c => c.textContent.replace(/\s+/g, " ").trim()),
      body: document.querySelector('.bk-page').textContent, go: decodeURIComponent((document.querySelector('.bk-go') || {}).getAttribute('href') || ""),
      fav: (document.querySelector('.bk-head [data-ffav]') || {}).dataset.ffav, today: (document.querySelector('.bk-cta [data-today]') || {}).dataset ? (document.querySelector('.bk-cta [data-today]') || { dataset: {} }).dataset.today : "",
      toc: [...document.querySelectorAll('.bk-toc nav a')].map(a => a.textContent).join("|"), cur: document.querySelector('.bk-cur').textContent, sw: document.documentElement.scrollWidth, iw: innerWidth }; })()`);
  /* 1) 교과서 — 광배 쪽: 타깃 칩 둘(광배가 지금) · 줄마다 방법 차이 · 모르는 출처는 세지 않음(출처 둘 아님 → 단정 막는 줄 없음) */
  await go(BK("덤벨 로우", "원암 로우"));
  let r = await page();
  ok(r.tc && JSON.stringify(r.chips) === JSON.stringify(["광배*", "승모 상부"]), "타깃 칩 " + JSON.stringify(r.chips));
  ok(r.rows.length === 2 && /원암 로우 — 팔꿈치를 엉덩이 쪽으로/.test(r.rows[0]) && /승모 당기기 — 어깨를 고정한 채 위로 코치D채널/.test(r.rows[1]) && !r.rows.join("").includes("(글)"), "비교 줄 " + JSON.stringify(r.rows));
  ok(r.me === "원암 로우" && !r.note, "지금 자세 · 출처 한 줄 " + JSON.stringify([r.me, r.note]));
  ok(r.pill === "타깃 광배" && !r.tag && JSON.stringify(r.list) === JSON.stringify(["광배*", "승모 상부"]) && !/노리는 곳/.test(r.body), "타깃 표시 " + JSON.stringify([r.pill, r.tag, r.list]));
  ok(/^bk-head,bk-media,bk-tcmp,bk-read/.test(r.order), "비교 칸은 사진 아래(머리엔 칩 한 줄) " + r.order);
  /* 2) 승모 상부 칩 → 그 자세 쪽 (주소 · 키는 위키 이름 그대로, 보이는 이름은 「(글)」 없이) */
  await ev(`[...document.querySelectorAll('.bk-head .bk-tpick .chip')].find(a => a.textContent.trim() === "승모 상부").click(), true`); await sleep(300);
  r = await page();
  ok((await ev(`decodeURIComponent(location.hash)`)) === "#book/덤벨 로우/f/승모 당기기 (글)", "칩 → 주소 " + await ev(`decodeURIComponent(location.hash)`));
  ok(r.title === "승모 당기기" && r.pill === "타깃 승모 상부" && JSON.stringify(r.chips) === JSON.stringify(["광배", "승모 상부*"]) && r.me === "승모 당기기", "승모 쪽 " + JSON.stringify([r.title, r.pill, r.chips, r.me]));
  ok(!/\(글\)/.test(r.body) && !/\(글\)/.test(r.toc) && !/\(글\)/.test(r.cur), "보이는 「(글)」 " + r.toc);
  ok(r.go === "#cam/x/덤벨 로우/승모 당기기 (글)" && r.fav === "덤벨 로우|승모 당기기 (글)" && r.today === "덤벨 로우|승모 당기기 (글)", "카메라 · ★ · 오늘 키 " + JSON.stringify([r.go, r.fav, r.today]));
  /* 3) 「### 이름 — 어깨 고정 (코치)」는 타깃이 아니라 요점 — 출처(채널)는 따로 · 원문 이름의 옛 채널 이름(Old Name)은 안 보임 */
  ok(/^요점 어깨 고정\s*코치D채널$/.test(r.pt.replace(/\s+/g, " ").trim()) && !/\(코치D\)/.test(r.body) && !/Old Name/.test(r.body), "요점 · 출처 " + r.pt);
  ok(/타깃은 승모 상부/.test(r.coach) && /이 타깃으로 하는 법: 어깨를 고정한 채 위로/.test(r.coach) && /하면서 챙길 것\s*어깨 고정\s*오버그립/.test(r.coach) && !/옆구리로 당겨요/.test(r.coach), "트레이너 설명(기준 먼저 · 운동 첫 줄로 안 메움) " + r.coach);
  /* 4) 장면 출처 — 괄호 출처는 떼어 채널로 · 장면 출처가 코치D 로 적혀도 영상 id 가 코치E 면 코치E */
  ok(r.caps.length === 4 && /^1\/4 세팅 — 어깨 고정 코치D채널$/.test(r.caps[0]) && /^2\/4 당긴 끝 · 판정$/.test(r.caps[1]) && /^3\/4 끝 \(다른 영상\) 코치E$/.test(r.caps[2]) && /^4\/4 런지 영상 속 로우$/.test(r.caps[3]), "장면 이름표 " + JSON.stringify(r.caps));
  /* 5) ★ 는 위키 이름 키 그대로 저장 */
  await ev(`document.querySelector('.bk-head [data-ffav]').click(), true`); await sleep(400);
  const pf = ((await fdb())["ps.pref/main"] || {}).data || {};
  ok((pf.ffav || []).includes("덤벨 로우|승모 당기기 (글)"), "★ 키 " + JSON.stringify(pf.ffav));
  await ev(`document.querySelector('.bk-head [data-ffav]').click(), true`); await sleep(300);
  /* 6) 출처가 둘인 묶음(코치A · 코치B) — 한 규칙으로 단정하지 않게 한 줄 */
  await go(BK("런지", "걷는 런지"));
  r = await page();
  ok(r.tc && JSON.stringify(r.chips) === JSON.stringify(["엉덩이", "앞허벅지*"]) && r.note, "출처 둘 묶음 " + JSON.stringify([r.chips, r.note]));
  /* 7) 운동 화면 자세 칸 — 맨 위 비교 칸 하나 · 카드 알약 · 다른 타깃 링크 · 카드 출처 줄 = 채널 — 제목 */
  await go("#ex/" + encodeURIComponent("덤벨 로우") + "/f/" + encodeURIComponent("원암 로우"));
  r = await ev(`(() => { const C = [...document.querySelectorAll('.forms .form')];
    return { tc: document.querySelectorAll('.card .tcmp').length, names: C.map(c => c.querySelector('h3').firstChild.textContent.trim()), pills: C.map(c => (c.querySelector('h3 .pill') || {}).textContent),
      mini: C.map(c => (c.querySelector('.tcmp-mini') || {}).textContent || ""), src: C.map(c => [...c.querySelectorAll('p.small.muted')].map(p => p.textContent).join("|")), body: document.getElementById('view') ? document.getElementById('view').textContent : document.body.textContent }; })()`);
  ok(r.tc === 1 && JSON.stringify(r.names) === JSON.stringify(["원암 로우", "승모 당기기"]) && JSON.stringify(r.pills) === JSON.stringify(["타깃 광배", "타깃 승모 상부"]), "자세 칸 " + JSON.stringify(r));
  ok(/다른 타깃 승모 상부/.test(r.mini[0]) && /다른 타깃 광배/.test(r.mini[1]) && r.src[1].includes("코치D채널 — 코치D 원암 로우 두 가지") && !/노리는 곳|\(글\)/.test(r.body), "카드 링크 · 출처 " + JSON.stringify([r.mini, r.src[1]]));
  /* 8) 카메라 고르기 — 값은 위키 이름, 보이는 글은 「(글)」 없이 */
  await go("#cam/x/" + encodeURIComponent("덤벨 로우") + "/" + encodeURIComponent("승모 당기기 (글)"));
  await waitFor(`document.getElementById('cform')`, 4000, "카메라 자세 고르기");
  r = await ev(`(() => { const s = document.getElementById('cform'); return { v: s.value, t: s.options[s.selectedIndex].textContent, gum: window.__gum }; })()`);
  ok(r.v === "승모 당기기 (글)" && r.t === "승모 당기기" && r.gum === 0, "카메라 고르기 " + JSON.stringify(r));
  /* 9) 영상 자세히 — 영상 안 목차: 같은 영상 id 의 자세 · 장면을 모든 운동에서 시간 순서로(다른 영상 안 섞임) · ▶ 그 시점 · 숨기면 빠짐 */
  const toc = () => ev(`[...document.querySelectorAll('.vtoc li')].map(l => l.textContent.replace(/\s+/g, " ").trim())`);
  await go("#ex/" + encodeURIComponent("런지") + "/v/lungeShort3");
  let L = await toc();
  ok(L.length === 2 && /^▶ 0:12\s*맨 아래 자세 · 잘못된 예\s*런지$/.test(L[0]) && /^▶ 0:20\s*승모 당기기 · 런지 영상 속 로우\s*덤벨 로우 · 다른 운동$/.test(L[1]), "영상 안 목차 " + JSON.stringify(L));
  await ev(`[...document.querySelectorAll('.vtoc [data-psplay]')][1].click(), true`); await sleep(300);
  const fs = await ev(`(() => { const f = [...document.querySelectorAll('iframe')].find(f => /youtube/.test(f.src)); return f ? f.src : ""; })()`);
  ok(/\/embed\/lungeShort3\?start=20&/.test(fs), "목차 ▶ 그 시점 " + fs);
  await ev(`document.querySelector('#psplay [data-ppclose]').click(), true`); await sleep(250);
  ok((await ev(`decodeURIComponent(document.querySelectorAll('.vtoc a')[1].getAttribute('href'))`)) === "#book/덤벨 로우/f/승모 당기기 (글)", "목차 링크 = 그 자세 쪽");
  await go("#ex/" + encodeURIComponent("덤벨 로우") + "/v/rowcoachE02");
  L = await toc(); ok(L.length === 0 || L.every(x => /끝 \(다른 영상\)/.test(x)), "다른 영상 섞임 " + JSON.stringify(L));
  await go("#ex/" + encodeURIComponent("런지") + "/v/lungeShort3");
  await ev(`PS_APP.pref().hidden.push("f:덤벨 로우|승모 당기기 (글)"), dispatchEvent(new HashChangeEvent("hashchange")), true`); await sleep(300);
  L = await toc(); ok(L.length === 0 && !/승모 당기기/.test(await ev(`document.getElementById('view') ? document.getElementById('view').textContent : ""`)), "숨긴 자세가 목차에 " + JSON.stringify(L));
  /* 10) 좁은 폰 320 — 비교 칸이 가로로 넘치지 않음 */
  await size(320, 640); await go(BK("덤벨 로우", "승모 당기기 (글)"));
  r = await page(); ok(r.tc && r.sw <= r.iw, `320 넘침 ${r.sw}>${r.iw}`);
  await size(390, 844);
});
await test(18, "사진 자리 재생 · 세 크기 · 작은 창 — 사진 본체 · ▶ · ⤢ · ⛶ · ↩ · 🔍 · 같은 iframe 유지 · 다시 그리기 · 화면 밖 스크롤 · 다른 화면 · 끌기 · 화살표 · 하단 탭 · 줄 아래 · 장면 200px · 카메라 · 끝 3초 · 👤 내 계정 · 320", async () => {
  await size(390, 844);
  const BK = (ex, f) => "#book/" + encodeURIComponent(ex) + "/f/" + encodeURIComponent(f);
  /* 재생기 상태 · 같은 iframe 인지(window.__ppf 와 같은 요소) · 사진 칸과 겹침 · 하단 탭 · 아래 고정 단추 */
  const pst = () => ev(`(() => { const d = document.getElementById('psplay'), on = !!(d && !d.hidden), F = [...document.querySelectorAll('iframe')].filter(f => /youtube/.test(f.src)), f = F[0];
    const R = el => { if (!el) return null; const x = el.getBoundingClientRect(); return { l: x.left, t: x.top, r: x.right, b: x.bottom, w: x.width, h: x.height }; };
    const live = document.querySelector('.pp-live'), tb = document.getElementById('tabbar'), cta = document.querySelector('.bk-cta');
    const ov = (a, b) => a && b ? Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)) : 0;
    const me = on ? R(d) : null;
    return { open: on, mode: on ? d.dataset.mode : "", fr: F.length, src: f ? f.src : "", same: !!f && f === window.__ppf, me, live: R(live), liveK: live ? live.dataset.ppk : "",
      modal: on && d.getAttribute('aria-modal') === 'true', inert: !!document.querySelector('body > [inert]'), st: !!(history.state && history.state.psplay), hl: history.length,
      tb: R(tb), tbHit: ov(me, R(tb)), ctaHit: ov(me, R(cta)), home: on && !!d.querySelector('.vf-home'), bar: on ? getComputedStyle(d.querySelector('.pp-head')).display + '/' + getComputedStyle(d.querySelector('.pp-mini')).display : '', sz: on && !d.querySelector('.pp-sz').hidden,
      act: document.activeElement ? (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || "").trim() : "", inSt: !!(d && d.contains(document.activeElement)),
      iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, hash: decodeURIComponent(location.hash) }; })()`);
  const pin = () => ev(`(window.__ppf = [...document.querySelectorAll('iframe')].find(f => /youtube/.test(f.src)) || null, true)`);
  const near = (a, b, d = 2) => a && b && ["l", "t", "w", "h"].every(k => Math.abs(a[k] - b[k]) <= d);
  const key = async k => { for (const type of ["keyDown", "keyUp"]) await P.send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: k === "Escape" ? 27 : 0 }); };
  const q = u => { const x = new URL(u); return { id: x.pathname.split("/").pop(), start: x.searchParams.get("start"), host: x.host }; };

  /* 1) 교과서 사진 한 장 — 사진 칸: ▶(사진 자리) · ⤢(크게) · 🔍(정지 사진) · 사진 본체는 재생(정지 크게 보기는 🔍 로 따로) · 누르기 전엔 iframe · 요청 0 */
  ytReq.length = 0;
  await go(BK("런지", "백 런지"), { fresh: true });
  let r = await ev(`(() => { const s = document.querySelector('.bk-media .pp-slot'); if (!s) return null; const img = s.querySelector('img'), on = s.querySelector(':scope > .pp-on'), big = s.querySelector(':scope > .pp-big'), zp = s.querySelector(':scope > .pp-zp');
    const R = el => el.getBoundingClientRect(), a = R(on), b = R(big), z = R(zp), i = R(img);
    return { body: img.hasAttribute('data-ppbody') && !img.hasAttribute('data-zoom'), on: on.dataset.mode, big: big.dataset.mode, zp: !!zp && zp.hasAttribute('data-zoom'), bigAria: big.getAttribute('aria-label'), zAria: zp.getAttribute('aria-label'),
      apart: a.right <= b.left || a.bottom <= b.top, inImg: [a, b, z].every(x => x.left >= i.left - 1 && x.right <= i.right + 1 && x.top >= i.top - 1 && x.bottom <= i.bottom + 1), hs: [a.height, b.height, z.height], fr: document.querySelectorAll('iframe[src*="youtube"]').length }; })()`);
  ok(r && r.body && r.on === "inline" && r.big === "big" && r.zp, "사진 칸 단추 " + JSON.stringify(r));
  ok(/크게 재생/.test(r.bigAria) && /정지 사진 크게/.test(r.zAria) && r.apart && r.inImg && r.hs.every(h => h >= 44), "▶ · ⤢ · 🔍 자리 · 크기 " + JSON.stringify(r));
  ok(r.fr === 0 && ytReq.length === 0, `누르기 전 iframe ${r.fr} · 요청 ${ytReq.length}`);
  await ev(`document.querySelector('.bk-media .pp-zp').click(), true`); await sleep(150);
  r = await ev(`(() => { const z = document.getElementById('zoom'); const o = { z: !!z, src: z ? z.querySelector('img').getAttribute('src') : "", fr: document.querySelectorAll('iframe[src*="youtube"]').length }; if (z) z.click(); return o; })()`);
  ok(r.z && /^data:image\/svg/.test(r.src) && r.fr === 0 && ytReq.length === 0, "🔍 정지 사진 크게(영상 안 받음) " + JSON.stringify(r));
  const hl0 = (await pst()).hl;
  /* 사진 본체 누르기 = 그 사진 자리에서 재생(▶ 와 같음) — 기록 안 늘어남 · 초점은 재생기 ⤢ */
  await ev(`document.querySelector('.bk-media .pp-slot img').click(), true`); await sleep(300);
  let s = await pst();
  ok(s.open && s.mode === "inline" && s.fr === 1 && q(s.src).id === "lunge000001" && q(s.src).start === "130" && q(s.src).host === "www.youtube-nocookie.com", "사진 본체 → 사진 자리 재생 " + JSON.stringify(s));
  ok(near(s.me, s.live) && !s.modal && !s.inert && !s.st && s.hl === hl0, "사진 자리 = 사진 칸 위 · 기록 그대로 " + JSON.stringify([s.me, s.live, s.st, s.hl, hl0]));
  ok(s.inSt && /크게/.test(s.act), "초점이 재생기 ⤢ 에 없음 " + s.act);
  ok(await ev(`getComputedStyle(document.querySelector('.pp-live > .pp-on')).visibility === 'hidden'`), "재생 중인 칸의 ▶ 가 남아 보임");
  await pin();
  /* 다시 그려도(자료가 새로 와도) 같은 iframe · 새 사진 칸 위 */
  await ev(`PS_APP.render(), true`); await sleep(250);
  s = await pst(); ok(s.mode === "inline" && s.same && near(s.me, s.live), "다시 그리면 iframe 이 바뀌거나 칸을 놓침 " + JSON.stringify(s));
  /* ⤢ → 중간(같은 iframe · 뒤 inert · 기록 한 칸 · ↩ 사진 자리 보임) → ⛶ 전체(화면 꽉) → Esc 중간 → ↩ 사진 자리 */
  await ev(`document.querySelector('#psplay .pp-up').click(), true`); await sleep(250);
  s = await pst(); ok(s.mode === "big" && s.same && s.modal && s.inert && s.st && s.sz, "⤢ 중간 크기 " + JSON.stringify(s));
  await ev(`document.querySelector('#psplay .pp-full').click(), true`); await sleep(300);
  s = await pst(); ok(s.mode === "full" && s.same && s.me.l <= 0.5 && s.me.t <= 0.5 && s.me.w >= s.iw - 1 && s.me.h >= s.ih - 1, "⛶ 전체 화면 " + JSON.stringify(s));
  ok(/중간 크기/.test(await ev(`document.querySelector('#psplay .pp-full').textContent`)), "전체 화면에서 중간으로 단추");
  await ev(`document.querySelector('#psplay .pp-full').focus(), true`); await key("Escape"); await sleep(300);
  s = await pst(); ok(s.mode === "big" && s.same, "Esc → 중간 " + JSON.stringify(s));
  await ev(`document.querySelector('#psplay .pp-sz').click(), true`); await sleep(400);
  s = await pst(); ok(s.mode === "inline" && s.same && !s.st && !s.inert && near(s.me, s.live), "↩ 사진 자리 " + JSON.stringify(s));
  /* 중간에서 뒤로 = 사진 자리로(끄지 않음) */
  await ev(`document.querySelector('#psplay .pp-up').click(), true`); await sleep(250);
  await ev(`history.back(), true`); await sleep(400);
  s = await pst(); ok(s.mode === "inline" && s.same && s.hash === decodeURIComponent(BK("런지", "백 런지")), "중간에서 뒤로 → 사진 자리 " + JSON.stringify(s));
  /* 2) 화면 밖으로 스크롤 → 작은 창(같은 iframe · 하단 탭 · 아래 고정 단추 안 가림) → ↩ 사진 자리(사진이 보이게 스크롤) */
  await ev(`window.scrollTo(0, document.documentElement.scrollHeight), true`); await sleep(700);
  s = await pst(); ok(s.mode === "mini" && s.same && s.home && s.bar === "none/none", "화면 밖 스크롤 → 작은 창(영상만 · 위 메뉴 줄 · 아이콘 줄 없음) " + JSON.stringify(s));
  ok(s.tbHit === 0 && s.ctaHit === 0 && s.me.l >= 0 && s.me.r <= s.iw && s.me.t >= 0, "작은 창이 하단 탭 · 아래 고정 단추를 가림 " + JSON.stringify([s.me, s.tb, s.tbHit, s.ctaHit]));
  await ev(`document.querySelector('#psplay .vf-home').click(), true`); await sleep(400);
  s = await pst(); ok(s.mode === "inline" && s.same && near(s.me, s.live) && s.live.t >= 0 && s.live.b <= s.ih, "작은 창 원래 화면 단추 → 사진 자리(보이게 스크롤) " + JSON.stringify(s));
  /* 3) 다른 화면 → 작은 창으로 이어서(같은 iframe) · 영상 위 어디를 잡아도 끌어 옮기기 · 화면 안 · 화살표 · 한 번 누르면 원형 단추 · 두 번 누르면 창 크기 */
  await ev(`location.hash = "#today", true`); await sleep(500);
  s = await pst(); ok(s.mode === "mini" && s.same && s.tbHit === 0 && !s.inert, "다른 화면 → 작은 창 " + JSON.stringify(s));
  ok(await ev(`document.querySelector('#tabbar a.on').dataset.v`) === "today", "오늘 화면");
  r = await ev(`(() => { const d = document.getElementById('psplay'), g = d.querySelector('.vf-drag'), r0 = d.getBoundingClientRect(), x0 = r0.left + r0.width / 2, y0 = r0.top + r0.height / 2;
    const DX = innerWidth / 2 - x0, DY = innerHeight / 2 - y0, P = (t, x, y, el) => (el || d).dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, button: 0, clientX: x, clientY: y }));
    P('pointerdown', x0, y0, g); P('pointermove', x0 + DX / 2, y0 + DY / 2); P('pointermove', x0 + DX, y0 + DY); P('pointerup', x0 + DX, y0 + DY);
    const r1 = d.getBoundingClientRect();
    P('pointerdown', x0 + DX, y0 + DY, g); P('pointermove', x0 + DX, y0 + DY + 2000); P('pointerup', x0 + DX, y0 + DY + 2000);
    const r2 = d.getBoundingClientRect();
    return { c: [r1.left + r1.width / 2, r1.top + r1.height / 2], mid: [innerWidth / 2, innerHeight / 2], b2: r2.bottom, ih: innerHeight, r2: [r2.left, r2.right], mode: d.dataset.mode }; })()`);
  ok(Math.abs(r.c[0] - r.mid[0]) < 3 && Math.abs(r.c[1] - r.mid[1]) < 3 && r.mode === "mini", "영상 한가운데를 잡아 화면 가운데로 끌어 옮기기 " + JSON.stringify(r));
  ok(r.b2 <= r.ih - 4 + 0.5 && r.r2[0] >= 0 && r.r2[1] <= (await ev(`innerWidth`)), "아래로 끌어도 화면 밖으로 안 나감(4px 안) " + JSON.stringify(r));
  r = await ev(`(() => { const d = document.getElementById('psplay'), g = d.querySelector('.vf-home'), t0 = d.getBoundingClientRect().top; g.focus(); g.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    return { dy: d.getBoundingClientRect().top - t0 }; })()`);
  ok(Math.abs(r.dy + 16) < 1, "화살표 키로 옮기기(작은 창 단추에 초점) " + JSON.stringify(r));
  await ev(`document.activeElement.blur(), true`); await sleep(3300);   // 키보드 이동 때 보인 단추가 사라진 뒤 한 번 누르기
  const tapPs = `(() => { const d = document.getElementById('psplay'), g = d.querySelector('.vf-drag'), x = d.getBoundingClientRect(), P = t => g.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 8, button: 0, clientX: x.left + x.width / 2, clientY: x.top + x.height / 3 })); P('pointerdown'); P('pointerup'); return true; })()`;
  await ev(tapPs); await sleep(400);
  r = await ev(`(() => { const d = document.getElementById('psplay'); return { show: d.classList.contains('vf-show') && d.classList.contains('vf-live'), op: getComputedStyle(d.querySelector('.vf-mini')).opacity }; })()`);
  ok(r.show && r.op === "1", "한 번 누르면 원형 단추가 보임 " + JSON.stringify(r));
  await sleep(400); await ev(tapPs); await sleep(80); await ev(tapPs); await sleep(350);
  r = await ev(`(() => { const d = document.getElementById('psplay'), x = d.getBoundingClientRect(); return { big: d.classList.contains('vf-big'), w: Math.round(x.width), iw: innerWidth, in: x.left >= 0 && x.right <= innerWidth + 0.5 && x.top >= 0 && x.bottom <= innerHeight + 0.5 }; })()`);
  ok(r.big && Math.abs(r.w - Math.min(r.iw - 20, 560)) <= 1 && r.in, "두 번 누르면 창이 화면 폭 - 20 " + JSON.stringify(r));
  await sleep(400); await ev(tapPs); await sleep(80); await ev(tapPs); await sleep(350);
  r = await ev(`(() => { const d = document.getElementById('psplay'); return { big: d.classList.contains('vf-big'), mode: d.dataset.mode }; })()`);
  ok(!r.big && r.mode === "mini", "또 두 번 = 다시 작게 " + JSON.stringify(r));
  s = await pst(); ok(s.same && s.mode === "mini", "옮기는 동안 iframe 이 바뀜");
  /* 작은 창 원래 화면 → (이 화면엔 사진 칸이 없으니) 중간 → Esc = 작은 창으로(끄지 않음) → ✕ 만 멈춤 */
  await ev(`document.querySelector('#psplay .vf-home').click(), true`); await sleep(250);
  s = await pst(); ok(s.mode === "big" && s.same && s.modal && !s.sz, "작은 창 원래 화면 → 사진 칸이 없으면 중간(다른 메뉴는 거기) " + JSON.stringify(s));
  await key("Escape"); await sleep(350);
  s = await pst(); ok(s.mode === "mini" && s.same && !s.st && !s.inert, "중간 Esc → 작은 창 " + JSON.stringify(s));
  await ev(`document.querySelector('#psplay .vf-x').click(), true`); await sleep(300);
  s = await pst(); ok(!s.open && s.fr === 0 && !(await ev(`!!document.querySelector('.pp-rowslot')`)), "작은 창 ✕ 로 멈춤 " + JSON.stringify(s));
  await ev(`PSPLAY.resetMini(), localStorage.removeItem("ps.ppmini"), true`);

  /* 4) 작은 줄 — 오늘 ★ 내 자세 · 운동 목록: 썸네일 · 이름은 그대로 그 화면으로 · ▶ = 그 줄 바로 아래 넉넉한 칸 · 다시 그려도 그 칸 · ⤢ = 크게 */
  await ev(`PS_APP.pref().ffav.push("런지|백 런지"), PS_APP.render(), true`); await sleep(250);
  r = await ev(`(() => { const row = [...document.querySelectorAll('.frow[data-pprow]')].find(x => /백 런지/.test(x.textContent)); if (!row) return null;
    const th = row.querySelector(':scope > .pp-rthumb'), R = x => x.getBoundingClientRect(), sqr = [...document.querySelectorAll('.frow')].filter(x => /풀 스쿼트/.test(x.textContent));
    return { go: decodeURIComponent(row.querySelector('a.go').getAttribute('href')), b: [...row.querySelectorAll('.pp-rbtn')].map(b => b.dataset.mode + ":" + b.textContent.trim() + ":" + (R(b).height >= 44 && R(b).width >= 44)),
      th: !!th && th.dataset.mode === "inline" && !!th.querySelector('img') && R(th.querySelector('img')).width === 48 && /이 줄 아래에서 재생/.test(th.getAttribute('aria-label')) && th.dataset.ppk === row.dataset.pprow,
      goImg: !!row.querySelector('a.go img'), sq: sqr.map(x => [x.querySelectorAll('[data-psplay]').length, !!x.querySelector('a.go img, a.go .noimg')]) }; })()`);
  ok(r && r.go === "#ex/런지/f/백 런지" && JSON.stringify(r.b) === JSON.stringify(["inline:▶ 2:10:true", "big:⤢:true"]) && r.th && !r.goImg && JSON.stringify(r.sq) === "[[0,true]]", "★ 줄 썸네일 단추 · ▶ · ⤢(44px) · 영상 모르는 자세는 예전대로 " + JSON.stringify(r));
  /* 썸네일 사진 자체를 누르면 그 줄 아래 재생(이름 링크는 그대로 자세로) */
  await ev(`[...document.querySelectorAll('.frow[data-pprow]')].find(x => /백 런지/.test(x.textContent)).querySelector('.pp-rthumb').click(), true`); await sleep(350);
  ok((await pst()).hash === "#today", "썸네일 누르니 화면이 바뀜");
  r = await ev(`(() => { const row = [...document.querySelectorAll('.frow[data-pprow]')].find(x => /백 런지/.test(x.textContent)), n = row.nextElementSibling; return { slot: !!n && n.classList.contains('pp-rowslot') && n.dataset.ppk === row.dataset.pprow, w: n ? n.getBoundingClientRect().width : 0, h: n ? n.getBoundingClientRect().height : 0 }; })()`);
  s = await pst(); ok(r.slot && r.w >= 300 && Math.abs(r.w / r.h - 16 / 9) < 0.05 && s.mode === "inline" && near(s.me, s.live) && q(s.src).start === "130", "★ 줄 아래 재생 칸 " + JSON.stringify([r, s.me, s.live]));
  await pin(); await ev(`PS_APP.render(), true`); await sleep(250);
  s = await pst(); ok(s.mode === "inline" && s.same && !!(await ev(`!!document.querySelector('.pp-rowslot.pp-live')`)), "다시 그려도 줄 아래 칸 · 같은 iframe " + JSON.stringify(s));
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);
  ok(!(await ev(`!!document.querySelector('.pp-rowslot')`)) && !(await pst()).open, "닫으면 줄 아래 칸도 치움");
  await ev(`PS_APP.pref().ffav.splice(PS_APP.pref().ffav.indexOf("런지|백 런지"), 1), PS_APP.render(), true`);
  await go("#ex"); await ev(`(document.querySelector('[data-exview="all"]') || { click(){} }).click(), true`); await sleep(250);
  r = await ev(`(() => { const row = [...document.querySelectorAll('.exrow[data-pprow]')].find(x => /런지/.test(x.querySelector('h3').textContent)); if (!row) return null;
    const th = row.querySelector(':scope > .pp-rthumb'), im = th && th.querySelector('img');
    return { go: decodeURIComponent(row.querySelector('a.ex').getAttribute('href')), n: row.querySelectorAll('.side [data-psplay]').length, th: !!th && th.dataset.mode === "inline" && !!im && Math.round(im.getBoundingClientRect().width) === 56 && !row.querySelector('a.ex img'),
      sq: [...document.querySelectorAll('.exrow')].filter(x => /스쿼트/.test(x.querySelector('h3').textContent)).map(x => x.querySelectorAll('[data-psplay]').length) }; })()`);
  ok(r && r.go === "#ex/런지" && r.n === 2 && r.th && JSON.stringify(r.sq) === "[0]", "운동 목록 줄(썸네일 단추 56px · 이름 링크) " + JSON.stringify(r));
  await ev(`[...document.querySelectorAll('.exrow[data-pprow]')].find(x => /런지/.test(x.querySelector('h3').textContent)).querySelector('.pp-rthumb').click(), true`); await sleep(350);
  s = await pst(); ok(s.mode === "inline" && s.hash === "#ex" && !!(await ev(`!!document.querySelector('.exrow + .pp-rowslot.pp-live')`)), "운동 목록 썸네일 → 줄 아래 재생 " + JSON.stringify(s));
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);
  await ev(`[...document.querySelectorAll('.exrow[data-pprow]')].find(x => /런지/.test(x.querySelector('h3').textContent)).querySelector('[data-mode="big"]').click(), true`); await sleep(300);
  s = await pst(); ok(s.mode === "big" && s.modal && q(s.src).start === "65" && !(await ev(`!!document.querySelector('.pp-rowslot')`)), "운동 목록 ⤢ = 처음부터 중간(맨 아래 자세 1:05) " + JSON.stringify(s));
  await ev(`document.querySelector('#psplay .pp-sz').click(), true`); await sleep(400);
  s = await pst(); ok(s.mode === "inline" && !!(await ev(`!!document.querySelector('.exrow + .pp-rowslot.pp-live')`)), "중간 → ↩ = 줄 아래 칸 " + JSON.stringify(s));
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);

  /* 5) 자세 카드 장면 — 칸 200px 이상 · ▶ 와 ⤢ 안 겹침 · 장면 ▶ = 그 장면 칸(옆으로 밀린 칸은 잘려 보임) · 사진 없는 장면도 칸 (320) */
  await size(320, 640);
  await go("#ex/" + encodeURIComponent("런지") + "/f/" + encodeURIComponent("맨 아래 자세"));
  r = await ev(`[...document.querySelectorAll('.form.focus .scenes figure')].map(f => { const a = f.querySelector(':scope > .pp-on').getBoundingClientRect(), b = f.querySelector(':scope > .pp-big').getBoundingClientRect(); return [Math.round(f.getBoundingClientRect().width), a.right <= b.left || a.bottom <= b.top]; })`);
  ok(r.length === 4 && r.every(x => x[0] >= 200 && x[1]), "장면 칸 200px · 단추 안 겹침 " + JSON.stringify(r));
  await ev(`document.querySelectorAll('.form.focus .scenes figure .pp-on')[1].click(), true`); await sleep(350);
  s = await pst(); r = await ev(`(() => { const sc = document.querySelector('.form.focus .scenes').getBoundingClientRect(), d = document.getElementById('psplay'), cp = d.style.clipPath; return { cp, sc: [sc.left, sc.right] }; })()`);
  ok(s.mode === "inline" && q(s.src).start === "65" && s.liveK && JSON.parse(s.liveK)[3] === "1" && s.sw <= s.iw, "카드 장면 ▶ = 그 장면 칸 " + JSON.stringify([s, r]));
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);
  await go(BK("덤벨 로우", "승모 당기기 (글)"));
  r = await ev(`[...document.querySelectorAll('.bk-media .scenes figure')].map(f => [f.classList.contains('pp-slot'), !!f.querySelector('.noimg'), !!f.querySelector(':scope > .pp-on'), !f.querySelector('.pp-zp')])`);
  ok(r.length === 4 && r.every(x => x.every(Boolean)), "사진 없는 장면도 재생 칸(🔍 없음) " + JSON.stringify(r));
  await ev(`document.querySelectorAll('.bk-media .scenes figure .pp-on')[2].click(), true`); await sleep(350);
  s = await pst(); ok(s.mode === "inline" && q(s.src).id === "rowcoachE02" && q(s.src).start === "30", "사진 없는 다른 출처 장면 = 그 영상 " + s.src);
  /* 320 작은 창 — 하단 탭 안 가림 · 화면 안 */
  await ev(`location.hash = "#log", true`); await sleep(500);
  s = await pst(); ok(s.mode === "mini" && s.tbHit === 0 && s.me.l >= 0 && s.me.r <= s.iw && s.me.b <= s.tb.t + 0.5 && s.sw <= s.iw, "320 작은 창 " + JSON.stringify([s.me, s.tb]));
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);
  await size(390, 844);

  /* 6) 카메라 화면 시범 사진 — 같은 사진 칸(▶ · ⤢ · 🔍) · 카메라는 안 켬 */
  await go("#cam/x/" + encodeURIComponent("런지") + "/" + encodeURIComponent("백 런지"));
  await waitFor(`document.querySelector('#camdesc .pp-camimg.pp-slot')`, 4000, "카메라 시범 사진 칸");
  await ev(`document.querySelector('#camdesc .pp-camimg .pp-on').click(), true`); await sleep(350);
  s = await pst(); ok(s.mode === "inline" && near(s.me, s.live) && q(s.src).start === "130" && (await ev(`window.__gum`)) === 0, "카메라 화면 시범 사진 자리 재생 · 카메라 안 켬 " + JSON.stringify(s));
  await ev(`document.querySelector('#psplay .pp-mx').click(), true`); await sleep(300);

  /* 7) 끝 3초 전부터 — 시점이 그 영상(같은 id 출처) 길이 이상일 때만 · 보이는 시점 글은 그대로 · 다른 영상 길이로 안 맞춤 */
  r = await ev(`(() => { const e = { name: "달리기", srcs: [{ raw: "A", ch: "코치", title: "달리기", vid: "aaaaaaaaaaa", sec: 117 }, { raw: "B", ch: "코치B", title: "긴 영상", vid: "bbbbbbbbbbb", sec: 600 }] };
    const f = { "이름": "달리기 자세", "시점": "01:57", src: "A", scenes: [{ lab: "끝", t: "01:57" }, { lab: "다른 영상", t: "0:30", vid: "bbbbbbbbbbb", src: "A" }, { lab: "모름", t: "20:00", vid: "ccccccccccc", src: "A" }] };
    const S = PS_APP.ytStart, p = PS_APP.playOfForm(e, f), p1 = PS_APP.playOfForm(e, f, 1), p2 = PS_APP.playOfForm(e, f, 2);
    return [S({ t: 117, dur: 117 }), S({ t: 21, dur: 21 }), S({ t: 130, dur: 300 }), S({ t: 130, dur: 0 }), S(p), p.t, S(p1), S(p2)]; })()`);
  ok(JSON.stringify(r) === JSON.stringify([114, 18, 130, 130, 114, 117, 30, 1200]), "끝 3초 전부터 " + JSON.stringify(r));

  /* 8) 👤 YouTube 내 계정 (12-25) — 기본 youtube-nocookie · 재생기 바로 아래(크게) 계정 칸 · 켜기 = 이 기기(ps.ytlogin) · 지금 영상 그대로 + 「↻ 다시 틀기」 ·
        다음 재생부터 www.youtube.com · 끄기 = 지금 계정 재생을 바로 nocookie 로(같은 영상 · 같은 시점) · 공식 로그인 · 계정 전환 · 원본 · 로그아웃은 방법 + 공식 화면만 ·
        「로그인됨」 지어 표시 안 함 · 사진 자리 👤 → 크게 · 44px · 넘침 없음 · 서버 저장 없음 */
  await go(BK("런지", "백 런지"));
  await ev(`localStorage.removeItem("ps.ytlogin"), document.querySelector('.bk-mwrap .pp-big').click(), true`); await sleep(300);
  r = await ev(`(() => { const d = document.getElementById('psplay'), a = d.querySelector('.pp-acct'), f0 = d.querySelector('iframe'); window.__ppf0 = f0;
    const href = t => { const x = [...a.querySelectorAll('a')].find(e => e.textContent.trim().startsWith(t)); return x ? [x.href, x.target, x.rel] : null; };
    const ra = a.getBoundingClientRect(), rf = d.querySelector('.pp-frame').getBoundingClientRect(), u = new URL(f0.src);
    return { big: d.classList.contains('big'), near: a.parentElement === d.querySelector('.pp-foot') && ra.height > 0 && ra.top >= rf.bottom - 1, host: u.host, id: u.pathname.split('/').pop(), start: u.searchParams.get('start'),
      pressed: a.querySelector('[data-ppyt]').getAttribute('aria-pressed'), re: !!a.querySelector('[data-ppre]'), text: a.textContent,
      login: href('YouTube 로그인'), chooser: href('계정 전환'), orig: href('이 영상 YouTube 원본에서 보기'), home: href('YouTube 열기'),
      logout: [...d.querySelectorAll('a')].filter(e => /logout|signout|ClearSID/i.test(e.href)).length,
      small: (a.querySelector('details').open = true, [...a.querySelectorAll('button, a, summary')].filter(e => e.getBoundingClientRect().height < 43.5).map(e => e.textContent.trim())), sw: document.documentElement.scrollWidth - innerWidth, shut: (a.querySelector('details').open = false) }; })()`);
  ok(r.big && r.near && r.host === "www.youtube-nocookie.com" && r.pressed === "false" && !r.re, "계정 칸 = 크게 재생기 바로 아래 · 기본 nocookie · 꺼짐 " + JSON.stringify(r));
  ok(r.text.includes("YouTube 내 계정") && r.text.includes("이 기기: 계정 없이 재생(기본)") && r.text.includes("지금 영상: 계정 없이(youtube-nocookie)"), "상태 = 이 기기 선택 · 지금 영상 " + r.text);
  ok(r.text.includes("로그인됐는지는 이 앱이 알 수 없어서 표시하지 않아요") && !/로그인됨|로그인 확인됨/.test(r.text), "로그인 성공을 지어 표시하지 않음");
  ok((r.text.includes("맥 앱 창") || r.text.includes("앱 창 · 아이폰")) && r.text.includes("YouTube 원본에서 보기"), "맥 앱 · 쿠키 막힘 → 원본 안내");
  ok(r.text.includes("프로필 사진 → 로그아웃") && r.text.includes("다른 Google 서비스에서도 함께 로그아웃") && r.text.includes("로그아웃을 대신 누르지 않아요"), "로그아웃 방법 · 다른 Google 서비스 영향");
  ok(r.login && r.login[0].startsWith("https://accounts.google.com/ServiceLogin?service=youtube&continue=https%3A%2F%2Fwww.youtube.com%2Fsignin%3F") && decodeURIComponent(decodeURIComponent(r.login[0])).endsWith(`next=/watch?v=${r.id}&t=${r.start}s`) && r.login[1] === "_blank" && /noopener/.test(r.login[2]), "공식 로그인 — 새 탭 · 그 영상 그 시점으로 " + JSON.stringify(r.login));
  ok(r.chooser && r.chooser[0].startsWith("https://accounts.google.com/AccountChooser?service=youtube&continue=") && r.chooser[1] === "_blank", "공식 계정 전환 " + JSON.stringify(r.chooser));
  ok(r.orig && r.orig[0] === `https://www.youtube.com/watch?v=${r.id}&t=${r.start}s` && r.orig[1] === "_blank", "지금 영상 YouTube 원본(같은 시점) " + JSON.stringify(r.orig));
  ok(r.home && r.home[0] === "https://www.youtube.com/" && r.logout === 0, "로그아웃은 공식 YouTube 화면만 · 로그아웃 주소 직접 호출 없음");
  ok(!r.small.length && r.sw <= 0, "계정 칸 44px · 넘침 " + JSON.stringify([r.small, r.sw]));
  r = await ev(`(() => { const d = document.getElementById('psplay'); d.querySelector('[data-ppyt]').click(); const b = d.querySelector('[data-ppyt]'), f1 = d.querySelector('iframe');
    return [b.getAttribute('aria-pressed'), b.textContent, f1 === window.__ppf0, new URL(f1.src).host, localStorage.getItem("ps.ytlogin"), !!d.querySelector('[data-ppre]'), document.activeElement === b, d.querySelector('.pp-acct').textContent.includes("이 기기: 내 계정으로 재생 켬"), d.querySelector('.pp-acct').textContent.includes("지금 영상: 계정 없이")]; })()`);
  ok(JSON.stringify(r) === JSON.stringify(["true", "이 앱에서 로그인 사용 끄기", true, "www.youtube-nocookie.com", "1", true, true, true, true]), "켜기 — 이 기기 저장 · 지금 영상 그대로 · 다시 틀기 · 초점 " + JSON.stringify(r));
  r = await ev(`(() => { const d = document.getElementById('psplay'); d.querySelector('[data-ppre]').click(); const f = d.querySelector('iframe'), u = new URL(f.src);
    return [f === window.__ppf0, u.host, u.pathname.split('/').pop() + "@" + u.searchParams.get('start'), !!d.querySelector('[data-ppre]'), d.querySelector('.pp-acct').textContent.includes("지금 영상: 계정 재생(www.youtube.com)"), d.classList.contains('big')]; })()`);
  const id8 = (await ev(`new URL(window.__ppf0.src).pathname.split('/').pop() + "@" + new URL(window.__ppf0.src).searchParams.get('start')`));
  ok(JSON.stringify(r) === JSON.stringify([false, "www.youtube.com", id8, false, true, true]), "↻ 다시 틀기 → 같은 영상 · 같은 시점 계정 재생 " + JSON.stringify(r));
  r = await ev(`(() => { const d = document.getElementById('psplay'); d.querySelector('[data-ppyt]').click(); const f = d.querySelector('iframe'), u = new URL(f.src);
    return [u.host, u.pathname.split('/').pop() + "@" + u.searchParams.get('start'), localStorage.getItem("ps.ytlogin"), d.querySelector('[data-ppyt]').getAttribute('aria-pressed'), document.activeElement === d.querySelector('[data-ppyt]'), d.querySelector('.pp-acct').textContent.includes("지금 영상: 계정 없이")]; })()`);
  ok(JSON.stringify(r) === JSON.stringify(["www.youtube-nocookie.com", id8, "0", "false", true, true]), "끄기 → 지금 계정 재생을 바로 끝내고 nocookie(같은 시점) " + JSON.stringify(r));
  await ev(`document.querySelector('#psplay [data-ppyt]').click(), document.querySelector('#psplay .pp-x').click(), true`); await sleep(300);
  await ev(`document.querySelector('.bk-mwrap .pp-big').click(), true`); await sleep(300);
  s = await pst(); ok(q(s.src).host === "www.youtube.com" && q(s.src).start === "130", "켜 두면 다음 재생 = www.youtube.com/embed (이 기기 선택 유지) " + s.src);
  await ev(`document.querySelector('#psplay [data-ppyt]').click(), true`); await sleep(100);
  s = await pst(); ok(q(s.src).host === "www.youtube-nocookie.com" && q(s.src).start === "130" && (await ev(`localStorage.getItem("ps.ytlogin")`)) === "0", "끄면 바로 원래대로 " + s.src);
  await ev(`document.querySelector('#psplay .pp-x').click(), true`); await sleep(300);
  /* 사진 자리 재생 — 👤 단추(44px) → 크게 열고 계정 칸 켜기 단추에 초점 · 작은 창에는 없음(자리 좁음) */
  await ev(`document.querySelector('.bk-mwrap .pp-on').click(), true`); await sleep(300);
  r = await ev(`(() => { const d = document.getElementById('psplay'), b = d.querySelector('[data-ppacct]'), x = b.getBoundingClientRect(); return { in: d.classList.contains('in'), w: x.width, h: x.height, lab: b.getAttribute('aria-label') }; })()`);
  ok(r.in && r.w >= 43.5 && r.h >= 43.5 && /YouTube 내 계정/.test(r.lab), "사진 자리 👤 단추 " + JSON.stringify(r));
  r = await ev(`(() => { const d = document.getElementById('psplay'), f0 = d.querySelector('iframe'); d.querySelector('[data-ppacct]').click(); return [d.classList.contains('big'), d.querySelector('iframe') === f0, document.activeElement === d.querySelector('.pp-acct [data-ppyt]')]; })()`);
  ok(JSON.stringify(r) === JSON.stringify([true, true, true]), "👤 → 크게(같은 iframe) · 계정 칸 초점 " + JSON.stringify(r));
  await ev(`document.querySelector('#psplay [data-ppto="mini"]').click(), true`); await sleep(200);
  ok(await ev(`(() => { const b = document.querySelector('#psplay [data-ppacct]'); return document.getElementById('psplay').classList.contains('mini') && b.getBoundingClientRect().width === 0; })()`), "작은 창엔 👤 없음");
  await ev(`document.querySelector('#psplay .pp-x').click(), localStorage.removeItem("ps.ytlogin"), true`); await sleep(300);
  ok(!Object.keys(await fdb()).some(k => /yt|play|video|영상|ppmini/i.test(k)), "재생이 서버에 뭔가 저장함");
  ok(await ev(`window.__gum`) === 0, "카메라를 열려고 함");
});
await test(19, "전완 운동 자세 고르기 목록(위키 전완근 운동만 · 설정 없음) — 첫 화면 목록(사진 · 이름 · ▶ 시점 · ⤢ 한 줄 · ★ 상태만) · 내 기록은 목록 뒤 · 개요 접기 · 이름 = 그 자세 하나만 · 앞뒤 · 목록 복귀 · 다른 칸은 그 화면에서만 · 다른 운동 그대로 · 320/390/1280 넘침 0", async () => {
  await size(390, 844);
  const E = encodeURIComponent("런지"), FH = (ex, f) => "#ex/" + encodeURIComponent(ex) + "/f/" + encodeURIComponent(f);
  const shot = async n => { if (!process.env.SHOT) return; await ev(`(() => { const t = document.getElementById('toast'); if (t) t.hidden = true; return true; })()`); const r = await P.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(join(process.env.SHOT, n + ".png"), Buffer.from(r.data, "base64")); };
  const asFa = (sub, file, tl) => ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")), x = d["ps.data/main"].data.ex.find(e => e.name === "런지"); x.sub = ${JSON.stringify(sub)}; x.file = ${JSON.stringify(file)}; if (${JSON.stringify(tl || "")}) { x.tldr0 = x.tldr; x.tldr = ${JSON.stringify(tl || "")}; } else if (x.tldr0) { x.tldr = x.tldr0; delete x.tldr0; } localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await go("#ex/" + E, { fresh: true });
  /* 1) 전완(세부 부위) + 위키 「전완근 운동」 둘 다여야 목록 — 하나만 맞으면 예전 카드 */
  for (const [sub, file] of [["전완", "런지"], ["", "전완근 운동"]]) {
    await asFa(sub, file); await ev(`localStorage.setItem("ps.extab", '"form"'), true`); await go("#ex/" + E);
    ok(await ev(`document.querySelectorAll('.forms .form').length === 3 && !document.querySelector('.fprow')`), `조건 하나만(${sub || "-"} · ${file}) = 카드 그대로`);
  }
  await asFa("전완", "전완근 운동", "꾸민 긴 개요 — 손목과 아래팔을 쓰는 운동이에요. 손목을 굽히고 펴는 근육과 그립 힘을 함께 키워요. 처음엔 가벼운 무게로 시작해서 반동 없이 천천히 움직이는 걸 먼저 익혀요."); await ev(`localStorage.setItem("ps.extab", '"doc"'), true`);
  /* 2) 아무 설정 없이 열면 곧바로 목록(저장된 칸이 달라도) · 큰 카드 없음 · 켜기 단추 없음 · 서버에 아무것도 안 씀 */
  const before = JSON.stringify(await fdb());
  await go("#ex/" + E);
  let r = await ev(`(() => { const R = [...document.querySelectorAll('.fpick .fprow')]; const rec = document.querySelector('.fp-rec'), list = document.querySelector('.fpick');
    return { tab: (document.querySelector('[data-extab].on') || {}).dataset.extab, cards: document.querySelectorAll('.form').length, tg: document.querySelectorAll('[data-flist]').length, stars: document.querySelectorAll('.fprow [data-ffav]').length,
      rows: R.map(x => { const q = s => x.querySelector(s), t = q('.pp-rthumb, a.ex img, .noimg').getBoundingClientRect(), n = q('.ex h3').getBoundingClientRect(), b = [...x.querySelectorAll('.side [data-psplay]')].map(z => z.getBoundingClientRect()), rb = x.getBoundingClientRect();
        const mid = z => (z.top + z.bottom) / 2; return { f: x.dataset.fpf, href: q('a.ex').getAttribute('href'), h: rb.height, bottom: rb.bottom, line: mid(n) >= t.top && mid(n) <= t.bottom && b.every(z => mid(z) >= t.top - 1 && mid(z) <= t.bottom + 1) && t.right <= n.left + 1 && b.every(z => z.left >= n.right - 1),
          play: [...x.querySelectorAll('.side [data-psplay]')].map(z => z.dataset.mode + ":" + z.textContent.trim()), nw: n.width }; }),
      recAfter: !!rec && !!list && !!(list.compareDocumentPosition(rec) & Node.DOCUMENT_POSITION_FOLLOWING), ih: innerHeight, ls: localStorage.getItem("ps.extab") }; })()`);
  ok(r.tab === "form" && r.cards === 0 && r.rows.length === 3 && !r.tg, "첫 화면 = 목록 · 켜기 단추 없음 " + JSON.stringify(r).slice(0, 260));
  ok(r.rows.every(x => x.bottom <= r.ih), "폰 첫 화면에 종목 3개 다 보임 " + JSON.stringify(r.rows.map(x => x.bottom)) + "/" + r.ih);
  ok(r.rows.every(x => x.line && x.h <= 84 && x.nw >= 120) && !r.stars, "사진 · 이름 · ▶ ⤢ 한 줄(390) · 줄에 ☆ 단추 없음 " + JSON.stringify(r.rows));
  ok(r.recAfter && r.ls === '"doc"', "내 기록은 목록 뒤 · 전역 ps.extab 그대로 " + r.recAfter + r.ls);
  const r0 = r.rows.find(x => x.f === "맨 아래 자세"), rw = r.rows.find(x => x.f === "걷는 런지");
  ok(r0 && r0.href === FH("런지", "맨 아래 자세") && JSON.stringify(r0.play) === JSON.stringify(["inline:▶ 1:05", "big:⤢"]), "줄 = ▶ 시점 · ⤢ " + JSON.stringify(r0));
  ok(rw && rw.play.length === 0, "영상 주소를 모르는 자세는 ▶ 없음 " + JSON.stringify(rw));
  ok(JSON.stringify(await fdb()) === before, "열기만으론 서버 쓰기 0 · flist 없음");
  await shot("19-list-390");
  /* 3) 긴 개요는 접어 둠 → 더 보기 */
  r = await ev(`(() => { const p = document.getElementById('fp-tl'), b = document.querySelector('[data-unclamp]'); return { c: p && p.classList.contains('clamp'), x: b && b.getAttribute('aria-expanded') }; })()`);
  {
    ok(r.c === true && r.x === "false", "개요 접힘 " + JSON.stringify(r));
    await ev(`document.querySelector('[data-unclamp]').click(), true`);
    ok(await ev(`!document.getElementById('fp-tl').classList.contains('clamp') && document.querySelector('[data-unclamp]').getAttribute('aria-expanded') === "true"`), "더 보기 → 펼침");
  }
  /* 4) ▶ = 그 줄 아래 */
  await ev(`document.querySelector('.fprow[data-fpf="맨 아래 자세"] .side [data-mode="inline"]').click(), true`); await sleep(350);
  r = await ev(`(() => { const f = document.querySelector('#psplay iframe'); return { src: f && f.src, slot: !!document.querySelector('.fprow[data-fpf="맨 아래 자세"] + .pp-rowslot') }; })()`);
  ok(r.src && /lunge000001/.test(r.src) && /start=65/.test(r.src) && r.slot, "줄 ▶ = 그 줄 아래 그 시점 " + JSON.stringify(r));
  await ev(`document.querySelector('#psplay .pp-mx, #psplay .pp-x').click(), true`); await sleep(300);
  /* 5) 이름 → 그 자세 하나만 · 몇 번째 · 앞뒤 · ☆ 는 여기서 */
  await ev(`document.querySelector('.fprow[data-fpf="맨 아래 자세"] a.ex').click(), true`); await sleep(400);
  r = await ev(`(() => ({ hash: decodeURIComponent(location.hash), cards: [...document.querySelectorAll('.form')].map(x => x.id), scenes: document.querySelectorAll('.fp-one .scenes figure').length,
    cam: (document.querySelector('.fp-one a[href^="#cam/x/"]') || {}).getAttribute ? document.querySelector('.fp-one a[href^="#cam/x/"]').getAttribute('href') : "",
    hide: (document.querySelector('.fp-one [data-hide]') || {}).dataset ? document.querySelector('.fp-one [data-hide]').dataset.hide : "", star: document.querySelector('.fp-one [data-ffav]').dataset.ffav,
    back: (document.querySelector('a.btn[href="#ex/' + encodeURIComponent("런지") + '"]') || {}).textContent, pos: (document.querySelector('.card h3 .num') || {}).textContent,
    nav: [...document.querySelectorAll('.fp-nav a')].map(a => decodeURIComponent(a.getAttribute('href'))), y: scrollY, tabs: document.querySelectorAll('[data-extab]').length }))()`);
  ok(r.hash === "#ex/런지/f/맨 아래 자세" && r.cards.length === 1 && r.scenes === 4 && r.cam === "#cam/x/" + encodeURIComponent("런지") + "/" + encodeURIComponent("맨 아래 자세")
    && r.hide === "f:런지|맨 아래 자세" && r.star === "런지|맨 아래 자세" && /자세 목록 · 3/.test(r.back || "") && r.pos === "1/3" && r.tabs === 0 && r.y === 0, "자세 하나만 " + JSON.stringify(r));
  ok(JSON.stringify(r.nav) === JSON.stringify(["#ex/런지/f/백 런지"]), "다음 자세(첫 자세는 이전 없음) " + JSON.stringify(r.nav));
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), "자세 하나 가로 넘침 390");
  await shot("19-one-390");
  await ev(`document.querySelectorAll('.fp-nav a')[0].click(), true`); await sleep(300);
  ok(await ev(`document.querySelectorAll('.form').length === 1 && !!document.getElementById('f-' + WT.hid("런지|백 런지"))`), "다음 자세 · 앞뒤 표시");
  await ev(`document.querySelector('.fp-one [data-ffav]').click(), true`); await sleep(400);
  let pf = ((await fdb())["ps.pref/main"] || {}).data || {};
  ok((pf.ffav || []).includes("런지|백 런지") && !("flist" in pf), "☆ = 자세 하나 화면에서 ffav " + JSON.stringify(pf));
  /* 6) 목록으로 → 그 줄 보임 · ★ 는 이름 밑 상태만 · 맨 위 */
  await ev(`document.querySelector('.fp-nav + .btns a').click(), true`); await sleep(400);
  r = await ev(`(() => { const x = document.querySelector('.fprow[data-fpf="백 런지"]'), b = x.getBoundingClientRect(); return { rows: document.querySelectorAll('.fprow').length, vis: b.top >= 0 && b.bottom <= innerHeight, st: /★ 내 자세/.test(x.querySelector('.ex p').textContent), first: document.querySelector('.fprow').dataset.fpf, btn: document.querySelectorAll('.fprow [data-ffav]').length }; })()`);
  ok(r.rows === 3 && r.vis && r.st && r.first === "백 런지" && !r.btn, "목록 복귀 · 그 줄 보임 · ★ 상태만 " + JSON.stringify(r));
  /* 7) 다른 칸은 이 화면에서만 — 전역 ps.extab 그대로 · 자세 하나를 다녀오면 다시 목록부터 · 운동 사전에서 다시 들어와도 목록부터 */
  await ev(`document.querySelector('[data-extab="vid"]').click(), true`); await sleep(200);
  ok(await ev(`document.querySelector('[data-extab].on').dataset.extab === "vid" && !!document.querySelector('.vlist') && !document.querySelector('.fprow') && localStorage.getItem("ps.extab") === '"doc"'`), "영상 정리 칸(이 화면에서만 · ps.extab 그대로)");
  await ev(`document.querySelector('.fp-rec') && true`);
  await ev(`[...document.querySelectorAll('.vlinks a')].find(a => /백 런지/.test(a.textContent)).click(), true`); await sleep(300);
  ok(await ev(`document.querySelectorAll('.form').length === 1 && decodeURIComponent(location.hash) === "#ex/런지/f/백 런지"`), "영상 정리 → 자세 하나");
  await ev(`document.querySelector('.fp-nav + .btns a').click(), true`); await sleep(300);
  ok(await ev(`document.querySelector('[data-extab].on').dataset.extab === "form" && document.querySelectorAll('.fprow').length === 3`), "자세 하나 다녀오면 다시 목록부터");
  await ev(`document.querySelector('[data-extab="doc"]').click(), true`); await sleep(200);
  ok(await ev(`document.querySelector('[data-extab].on').dataset.extab === "doc" && !document.querySelector('.fprow')`), "정리 칸");
  await ev(`localStorage.setItem("ps.exview", '"all"'), true`); await go("#ex"); await ev(`[...document.querySelectorAll('a.ex')].find(a => /런지/.test(a.textContent)).click(), true`); await sleep(300);
  ok(await ev(`decodeURIComponent(location.hash) === "#ex/런지" && document.querySelector('[data-extab].on').dataset.extab === "form" && document.querySelectorAll('.fprow').length === 3`), "운동 사전에서 다시 들어와도 자세 목록부터");
  /* 8) 숨기기 · 다시 보이기 그대로 */
  await ev(`document.querySelector('.fprow[data-fpf="백 런지"] a.ex').click(), true`); await sleep(300);
  await ev(`document.querySelector('.fp-one [data-hide]').click(), true`); await sleep(400);
  pf = ((await fdb())["ps.pref/main"] || {}).data || {};
  ok((pf.hidden || []).includes("f:런지|백 런지") && await ev(`/숨겼어요/.test(document.querySelector('main').textContent) && !!document.querySelector('[data-unhide="f:런지|백 런지"]')`), "숨긴 자세 안내 " + JSON.stringify(pf.hidden));
  await ev(`document.querySelector('[data-unhide="f:런지|백 런지"]').click(), true`); await sleep(400);
  ok(await ev(`document.querySelectorAll('.form').length === 1`), "다시 보이기 → 그 자세");
  /* 9) 다른 운동은 그대로(카드 · 칸은 예전처럼 전역에 저장) */
  await ev(`localStorage.setItem("ps.extab", '"vid"'), true`); await go("#ex/" + encodeURIComponent("덤벨 로우"));
  await ev(`document.querySelector('[data-extab="form"]').click(), true`); await sleep(150);
  ok(await ev(`document.querySelectorAll('.forms .form').length === 2 && !document.querySelector('.fprow') && localStorage.getItem("ps.extab") === '"form"'`), "다른 운동은 카드 그대로 · 칸은 전역 저장 그대로");
  await go(FH("덤벨 로우", "원암 로우"));
  ok(await ev(`document.querySelectorAll('.form').length === 2 && !!document.querySelector('.form.focus')`), "다른 운동 /f/ 는 예전처럼 카드 전부 + 표시");
  /* 10) 넘침 — 320 · 1280 */
  for (const [w, h] of [[320, 640], [1280, 800]]) {
    await size(w, h); await go("#ex/" + E);
    r = await ev(`(() => { const o = [...document.querySelectorAll('.fprow *')].filter(x => { const b = x.getBoundingClientRect(); return b.width && (b.right > innerWidth + 0.5 || b.left < -0.5); }).length;
      const t = [...document.querySelectorAll('.fprow .side [data-psplay]')].map(b => b.getBoundingClientRect()).filter(b => b.width < 44 || b.height < 44).length;
      const n = [...document.querySelectorAll('.fprow .ex h3')].map(x => x.getBoundingClientRect().width);
      return { sw: document.documentElement.scrollWidth, iw: innerWidth, o, t, nmin: Math.min(...n) }; })()`);
    ok(r.sw <= r.iw && !r.o && !r.t && r.nmin >= 76, `목록 ${w} 넘침 · 단추 44 · 이름 폭 ` + JSON.stringify(r));
    await shot("19-list-" + w);
    await go(FH("런지", "맨 아래 자세"));
    ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `자세 하나 ${w} 넘침`);
  }
  await size(390, 844);
  await asFa("", "런지");   // 다른 시험을 위해 꾸민 자료 원래대로
  ok(await ev(`window.__gum`) === 0, "카메라를 열려고 함");
});
/* 20 🔢 카운팅 첫 화면(2026-12-27 13:13 동욱 「글 안써져 … 중량만 처음에 지정 … 횟수는 나중에 카운팅 … 즐겨찾기를 부위별 분류에서 바로 … 루틴 즐겨찾기 · 이름」)
   찾기 칸 진짜 한글 조합(CDP imeSetComposition) — 조합 중 서버 변경(ps.data · ps.pref)이 와도 같은 칸 · 글 · 초점 · 부위별 ☆/★(ps.pref/main ffav — 숨김 · 📚 · 영상 순위 그대로) · 숨긴 자세 안 보임 ·
   ★/전체 · 부위 칩 · 보이는 것 모두 담기 · 중량 직접(쓰는 중 그대로) · 루틴 이름 한글 조합 + Enter 저장(★ 기본) · 루틴 ★ 켜고 끄기 · 불러와 고쳐 덮어쓰기(두 번 · 되돌리기) · 다른 이름 사본 · 0부터 세기 · 320 */
await test(20, "🔢 카운팅 첫 화면 — 찾기 한글 조합(DOM 그대로 · 조합 중 서버 변경) · 부위별 ☆/★ · 숨김 그대로 · 부위 · 모두 담기 · 중량 직접 · 루틴 이름 Enter · 루틴 ★ · 덮어쓰기 · 사본 · 0부터 · 320", async () => {
  await size(390, 844);
  await go("#book", { fresh: true });
  const W1 = { id: "w1", name: "하체 A", items: [{ ex: "스쿼트 · 풀 스쿼트", sets: 2, reps: 10, kg: 20 }], at: "" };
  const PREF = { ffav: ["스쿼트|풀 스쿼트", "📚|k2"], hidden: ["f:런지|걷는 런지"], vorder: { "런지": ["x"] } };
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"), now = new Date().toISOString();
    d["checks/" + PS_APP.dayKey()] = { data: { date: PS_APP.dayKey(), items: {}, notes: {} }, updated_at: now };
    d["marks/woplans"] = { data: { list: [${JSON.stringify(W1)}], updatedAt: now }, updated_at: now };
    d["ps.pref/main"] = { data: ${JSON.stringify(PREF)}, updated_at: now };
    localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await go("#go");
  const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) throw new Error("없음 ${sel.replace(/"/g, "")}"); b.click(); return true; })()`);
  const st = () => ev(`PS_APP.goState()`), wl = async () => (await fdb())["marks/woplans"].data.list;
  await waitFor(`document.querySelector('[data-gouse="r:w1"]')`, 6000, "내 루틴 줄");
  const tabs = await ev(`[...document.querySelectorAll('.go-tab')].map(b => b.textContent + ":" + b.getAttribute('aria-selected')).join("|")`);
  ok(tabs === "내 루틴:true|부위별 운동:false|직접 입력:false" && await ev(`document.querySelector('.go-rr [data-go="rfav|w1"]').textContent`) === "☆", "첫 화면 탭 · 루틴 ☆ " + tabs);
  /* 1. 찾기 칸 — 진짜 한글 조합 중 다른 기기 변경(운동 목록 · ★)이 와도 같은 칸 · 글 · 초점 */
  await click('[data-go="tab|p"]');
  await waitFor(`document.getElementById('go-q')`, 3000, "찾기 칸");
  await ev(`(window.__q = document.getElementById('go-q'), window.__q.focus(), true)`);
  const same = async (v, what) => { const r = await ev(`({ same: document.getElementById('go-q') === window.__q, foc: document.activeElement === window.__q, v: window.__q.value })`); ok(r.same && r.foc && (v == null || r.v === v), what + " " + JSON.stringify(r)); };
  const ime = t => P.send("Input.imeSetComposition", { text: t, selectionStart: t.length, selectionEnd: t.length }), commit = t => P.send("Input.insertText", { text: t });
  for (const t of ["ㄹ", "러", "런"]) { await ime(t); await sleep(100); }
  await ev(`(() => { const s = window.__SEED["ps.data/main"], d = JSON.parse(JSON.stringify(s)); d.updatedAt = new Date().toISOString(); window.__fakeRemoteSet("ps.data/main", d); return true; })()`); await sleep(400);
  await same(null, "조합 중 운동 목록 변경으로 칸이 바뀜");
  await commit("런");
  for (const t of ["ㅈ", "지"]) { await ime(t); await sleep(100); }
  await ev(`(window.__fakeRemoteSet("ps.pref/main", ${JSON.stringify(PREF)}), true)`); await sleep(400);
  await same(null, "조합 중 ★ 변경으로 칸이 바뀜");
  await commit("지"); await sleep(150);
  await same("런지", "조합 끝 글");
  const hits = await ev(`[...document.querySelectorAll('#go-hits [data-goadd]')].map(b => b.dataset.form).join(",")`);
  ok(hits === "맨 아래 자세,백 런지", "「런지」 찾기(숨긴 걷는 런지 없음) " + hits);
  /* 2. ☆ → ★ — ps.pref/main ffav 에 한 줄 · 숨김 · 📚 · 영상 순위 그대로 */
  await click('#go-hits [data-goff][data-form="백 런지"]');
  await waitFor(`(JSON.parse(localStorage.getItem("__fakedb"))["ps.pref/main"].data.ffav || []).includes("런지|백 런지")`, 4000, "★ 저장");
  let pref = (await fdb())["ps.pref/main"].data;
  ok(JSON.stringify(pref.ffav) === JSON.stringify(["스쿼트|풀 스쿼트", "📚|k2", "런지|백 런지"]) && JSON.stringify(pref.hidden) === JSON.stringify(PREF.hidden) && pref.vorder && pref.vorder["런지"][0] === "x", "★ 가 다른 칸을 바꿈 " + JSON.stringify(pref));
  await waitFor(`document.querySelector('#go-hits [data-goff][data-form="백 런지"]').textContent === "★" && document.getElementById('go-q').value === "런지"`, 3000, "★ 표시 · 찾기 글 그대로");
  await click('#go-hits [data-goff][data-form="백 런지"]');
  await waitFor(`!(JSON.parse(localStorage.getItem("__fakedb"))["ps.pref/main"].data.ffav || []).includes("런지|백 런지")`, 4000, "★ 빼기");
  /* 3. 찾기 비우면 ★ 내 자세 · 전체 → 하체 칩 · 보이는 것 모두 담기 — 목록만, 기록 0 · 원본 그대로 */
  await ev(`(() => { const i = document.getElementById('go-q'); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  ok(await ev(`[...document.querySelectorAll('#go-hits [data-goadd]')].map(b => b.dataset.form).join(",")`) === "풀 스쿼트", "★ 내 자세 보기");
  await click('[data-go="fo|0"]'); await click('[data-go="part|하체"]');
  const low = await ev(`[...document.querySelectorAll('#go-hits [data-goadd]')].map(b => b.dataset.form).join(",")`);
  ok(low === "풀 스쿼트,맨 아래 자세,백 런지", "하체 칩(★ 먼저 · 숨긴 자세 없음) " + low);
  await click('[data-go="addall"]');
  await waitFor(`document.querySelectorAll('.go-row').length === 3`, 3000, "모두 담기 3줄");
  let g = await st();
  ok(g.items.map(x => x.key).join("|") === "스쿼트 · 풀 스쿼트|런지 · 맨 아래 자세|런지 · 백 런지" && g.items.every(x => !x.reps), "담은 줄 " + JSON.stringify(g.items));
  ok(JSON.stringify((await wl())[0]) === JSON.stringify(W1) && !((await fdb())["checks/" + await ev("PS_APP.dayKey()")].data.notes.workout), "담기만 했는데 원본 · 기록이 바뀜");
  /* 4. 중량 직접 — 쓰는 중 서버 변경이 와도 같은 칸 · 떠나면 저장 */
  const k0 = g.items[1].id;
  await ev(`(window.__k = document.querySelector('[data-gokg="${k0}"]'), window.__k.focus(), window.__k.value = "", true)`);
  await P.send("Input.insertText", { text: "12.5" });
  await ev(`(window.__fakeRemoteSet("ps.pref/main", ${JSON.stringify(PREF)}), true)`); await sleep(400);
  ok(await ev(`document.querySelector('[data-gokg="${k0}"]') === window.__k && document.activeElement === window.__k && window.__k.value === "12.5"`), "중량 쓰는 중 칸이 바뀜");
  await ev(`(window.__k.blur(), true)`); await sleep(200);
  g = await st(); ok(g.items[1].kg === 12.5, "중량 12.5 " + JSON.stringify(g.items[1]));
  /* 5. 루틴 이름 — 한글 조합 + Enter(조합 중 Enter 는 안 함) · ★ 즐겨찾기 기본 · 원본 그대로 */
  await ev(`(window.__n = document.getElementById('go-name'), window.__n.focus(), true)`);
  for (const t of ["ㅎ", "하"]) { await ime(t); await sleep(60); } await commit("하");
  for (const t of ["ㅊ", "체"]) { await ime(t); await sleep(60); }
  await ev(`(window.__fakeRemoteSet("ps.pref/main", ${JSON.stringify(PREF)}), true)`); await sleep(300);
  ok(await ev(`document.getElementById('go-name') === window.__n && document.activeElement === window.__n`), "이름 조합 중 칸이 바뀜");
  await commit("체"); await commit(" C");
  ok(await ev(`window.__n.value`) === "하체 C", "이름 글 " + await ev(`window.__n.value`));
  await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await P.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await waitFor(`JSON.parse(localStorage.getItem("__fakedb"))["marks/woplans"].data.list.length === 2`, 4000, "Enter 로 저장");
  let L = await wl();
  ok(JSON.stringify(L[0]) === JSON.stringify(W1) && L[1].name === "하체 C" && L[1].fav === true && JSON.stringify(L[1].items) === JSON.stringify([{ ex: "스쿼트 · 풀 스쿼트", sets: 3, kg: g.items[0].kg }, { ex: "런지 · 맨 아래 자세", sets: 3, kg: 12.5 }, { ex: "런지 · 백 런지", sets: 3, kg: 0 }].map(x => JSON.parse(JSON.stringify(x)))), "이름 붙인 루틴 " + JSON.stringify(L));
  const nid = L[1].id;
  /* 6. 📥 내 루틴 — ★ 루틴이 맨 앞 · ☆/★ 켜고 끄기(그 줄 fav 만) */
  await click('[data-go="tab|r"]');
  await waitFor(`document.querySelector('.go-rr [data-go="rfav|${nid}"]')`, 3000, "새 루틴 줄");
  ok(await ev(`document.querySelector('.go-rl .go-ruse b').textContent`) === "하체 C", "★ 루틴이 맨 앞이 아님");
  await click(`[data-go="rfav|${nid}"]`);
  await waitFor(`!JSON.parse(localStorage.getItem("__fakedb"))["marks/woplans"].data.list[1].fav`, 4000, "루틴 ★ 끄기");
  await waitFor(`document.querySelector('[data-go="rfav|w1"]') && !document.querySelector('[data-go="rfav|w1"][disabled]')`, 3000, "단추");
  await click(`[data-go="rfav|w1"]`);
  await waitFor(`JSON.parse(localStorage.getItem("__fakedb"))["marks/woplans"].data.list[0].fav === true`, 4000, "하체 A ★");
  L = await wl(); ok(JSON.stringify(L[0].items) === JSON.stringify(W1.items) && L[0].name === "하체 A" && L[1].items.length === 3, "★ 가 다른 칸을 바꿈 " + JSON.stringify(L));
  /* 7. 불러와 고치기 — 하체 A(목표 10회는 안 가져옴) → 세트 ＋ → 덮어쓰기 두 번 → 되돌리기 */
  await click('[data-gouse="r:w1"]');
  await waitFor(`document.querySelectorAll('.go-row').length === 1`, 3000, "하체 A 불러오기");
  g = await st(); ok(g.items[0].kg === 20 && g.items[0].sets === 2 && !g.items[0].reps, "불러온 줄(중량 · 세트만) " + JSON.stringify(g.items[0]));
  ok(await ev(`document.getElementById('go-over').hidden`), "고치기 전에 덮어쓰기가 보임");
  await click(`[data-goed="sets|${g.items[0].id}|1"]`);
  await waitFor(`!document.getElementById('go-over').hidden`, 3000, "고친 뒤 덮어쓰기");
  await click('[data-go="over"]');
  ok(/한 번 더/.test(await ev(`document.getElementById('toast').textContent`)) && (await wl())[0].items[0].sets === 2, "한 번 누르자 덮어씀");
  await click('[data-go="over"]');
  await waitFor(`JSON.parse(localStorage.getItem("__fakedb"))["marks/woplans"].data.list[0].items[0].sets === 3`, 4000, "덮어쓰기");
  L = await wl(); ok(L[0].id === "w1" && L[0].name === "하체 A" && L[0].fav === true && L.length === 2, "덮어쓰기가 이름 · ★ · id 를 바꿈 " + JSON.stringify(L));
  await click('#toast button');
  await waitFor(`JSON.parse(localStorage.getItem("__fakedb"))["marks/woplans"].data.list[0].items[0].sets === 2`, 4000, "되돌리기");
  /* 8. 다른 이름 사본 — 같은 이름 거절, 새 이름은 새 줄(원본 그대로) */
  await ev(`(() => { const i = document.getElementById('go-name'); i.value = "하체 A"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await click('[data-go="savelist"]');
  await waitFor(`/이미 있어요/.test(document.getElementById('toast').textContent)`, 3000, "같은 이름 거절");
  ok((await wl()).length === 2 && /덮어쓰기/.test(await ev(`document.getElementById('toast').textContent`)), "같은 이름 거절 안내");
  await ev(`(() => { const i = document.getElementById('go-name'); i.value = "하체 A 3세트"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await click('[data-go="savelist"]');
  await waitFor(`JSON.parse(localStorage.getItem("__fakedb"))["marks/woplans"].data.list.length === 3`, 4000, "사본 저장");
  L = await wl(); ok(L[0].items[0].sets === 2 && L[2].name === "하체 A 3세트" && L[2].items[0].sets === 3 && L[2].id !== "w1", "사본 · 원본 " + JSON.stringify(L));
  /* 9. 시작 — 0부터 · 목표 횟수 없음 · 중량 보임 */
  await click('[data-go="start"]');
  await waitFor(`document.getElementById('go-n')`, 3000, "세는 화면");
  const run = await ev(`({ n: document.getElementById('go-n').textContent, meta: document.querySelector('.go-meta').textContent, big: document.querySelector('.go-big small').textContent })`);
  ok(run.n === "0" && /20kg/.test(run.meta) && !/목표|자유/.test(run.meta) && run.big === "회", "세는 화면 " + JSON.stringify(run));
  await click('[data-go="list"]');
  /* 10. 320 — 부위별 칸 · 목록 넘침 없음 · 누를 곳 44px(부위 칩 줄은 옆으로 밀기) */
  await size(320, 700); await click('[data-go="tab|p"]'); await sleep(250);
  const r = await ev(`({ sw: document.documentElement.scrollWidth, iw: innerWidth, parts: getComputedStyle(document.querySelector('.go-parts') || document.body).overflowX,
    small: [...document.querySelectorAll('.go-src button, .go-src input, .go-list button, .go-list input')].filter(x => x.offsetParent && !x.closest('.go-parts')).filter(x => x.getBoundingClientRect().height < 43.5 || x.getBoundingClientRect().width < 43.5).map(x => (x.dataset.go || x.dataset.goed || x.id || x.textContent.trim()) + ":" + Math.round(x.getBoundingClientRect().width) + "x" + Math.round(x.getBoundingClientRect().height)),
    out: [...document.querySelectorAll('.go-src *, .go-list *')].filter(x => x.offsetParent && !x.closest('.go-parts') && x.getBoundingClientRect().right > innerWidth + 1).map(x => x.tagName + "." + x.className).slice(0, 4) })`);
  ok(r.sw <= r.iw && !r.small.length && !r.out.length && /auto|scroll/.test(r.parts), "320 첫 화면 " + JSON.stringify(r));
  if (process.env.SHOT) { const s = await P.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(join(process.env.SHOT, "go-9-pick-320.png"), Buffer.from(s.data, "base64")); }
  await size(390, 844);
  ok(await ev(`window.__gum`) === 0, "카메라를 열려고 함");
});
/* ── 2026-12-28 — 교과서 + 정보 글 하나로 · 루틴·★ 관리 · 세부 부위 · 내 몸 ── */
const shot = async (name, full) => { if (!process.env.SHOT) return; if (full) { const h = await ev(`document.documentElement.scrollHeight`), w = await ev(`innerWidth`); await size(w, Math.min(h, 6000)); await sleep(150); } const s = await P.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(join(process.env.SHOT, name + ".png"), Buffer.from(s.data, "base64")); };
const seedDb = async docs => { await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb") || "{}"), now = new Date().toISOString(), A = ${JSON.stringify(docs)}; Object.keys(A).forEach(k => { d[k] = { data: A[k], updated_at: now }; }); localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`); };
const dAgo = n => { const t = new Date(); t.setDate(t.getDate() - n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
const wob = (n, sets) => ({ ["checks/" + dAgo(n)]: { date: dAgo(n), items: {}, notes: { workout: { sets } } } });
const tapq = async (q, w = 300) => { ok(await ev(`(() => { const b = document.querySelector(${JSON.stringify(q)}); if (!b) return false; b.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); return true; })()`), "없음 " + q); await sleep(w); };
const fit = sel => ev(`(() => { const out = [...document.querySelectorAll('main *')].filter(x => x.offsetParent && !x.closest('.go-parts,.scenes') && x.getBoundingClientRect().right > innerWidth + 1).map(x => x.tagName + "." + x.className).slice(0, 4);
  const small = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(x => x.offsetParent && x.getBoundingClientRect().height < 43.5).map(x => (x.textContent || x.id).trim().slice(0, 14) + " " + Math.round(x.getBoundingClientRect().height)).slice(0, 6); return { sw: document.documentElement.scrollWidth, iw: innerWidth, out, small }; })()`);
const fitOk = (r, w) => ok(r.sw <= r.iw && !r.out.length && !r.small.length, w + " " + JSON.stringify(r));
const typeQ = async v => { await ev(`document.getElementById('iq').focus(), document.getElementById('iq').value = "", true`); await P.send("Input.insertText", { text: v }); await sleep(200); };

await test(21, "교과서 하나로 — 자세 | 정보 글 · 찾기 하나(자세 + 글) · 뒤로 · 장마다 정보 글 · 옛 주소 #info 그대로 · 320", async () => {
  await size(390, 844); await go("", { fresh: true }); await waitFor(`document.querySelector('.bk-page')`, 6000, "교과서");
  await shot("n1-book");
  const tabs = await ev(`[...document.querySelectorAll('#tabbar a')].map(a => a.textContent)`); ok(!tabs.some(x => /정보 정리/.test(x)) && tabs.some(x => /내 몸/.test(x)) && tabs.some(x => /루틴/.test(x)), "탭 이름 " + tabs);
  await tapq('[data-bkm="info"]'); ok(await ev(`location.hash`) === "#info" && await ev(`document.querySelector('#tabbar a.on').dataset.v`) === "book" && /하체 원리/.test(await ev(`document.getElementById('ires').textContent`)), "정보 글 칸");
  await shot("n1-info");
  await tapq('[data-bkm="pose"]'); await ev(`document.querySelector('.bk-toc summary').click(), true`); await sleep(100);
  await tapq('.bk-toc a.bk-inf[href^="#info/g/"]', 500); ok(decodeURIComponent(await ev(`location.hash`)) === "#info/g/하체" && await ev(`!!document.querySelector('[id^="ig-"]')`), "장 → 정보 글");
  await go("#book/" + encodeURIComponent("런지")); await ev(`window.__iq = document.getElementById('iq'), true`);
  await typeQ("엉덩이");
  let r = await ev(`({ h: location.hash, same: window.__iq === document.getElementById('iq') && document.activeElement === window.__iq, t: document.getElementById('ires').textContent })`);
  ok(r.h === "#find" && r.same && /백 런지/.test(r.t) && /하체 원리/.test(r.t), "찾기 — 자세 + 글 " + JSON.stringify(r)); await shot("n1-find");
  await typeQ("없는말임"); ok(/찾는 글이 없어요/.test(await ev(`document.getElementById('ires').textContent`)), "0건 이유");
  await typeQ("하체 원리"); await tapq('#ires a.item[href^="#info/"]'); ok(await ev(`document.querySelector('main a[href="#find"]') && /찾기 「하체 원리」/.test(document.querySelector('main a[href="#find"]').textContent)`), "글 열림 · 찾던 자리로 가는 줄");
  await ev(`history.back(), true`); await sleep(350); ok(await ev(`location.hash === "#find" && document.getElementById('iq').value === "하체 원리" && !!document.querySelector('#ires a.item')`), "뒤로 = 찾던 결과 그대로");
  await ev(`history.back(), true`); await sleep(350); ok(await title() === "맨 아래 자세", "한 번 더 뒤로 = 읽던 쪽 " + await title());
  await go("#info/" + encodeURIComponent("하체 원리")); ok(/하체는 엉덩이부터/.test(await ev(`document.querySelector('main').textContent`)), "옛 주소");
  await size(320, 700); for (const h of ["#book", "#info", "#find"]) { await go(h); fitOk(await fit(".bktop button,.bktop input"), h + " 320"); } await size(390, 844);
});
await test(22, "루틴·★ — 오늘 루틴 저장 · 이름 바꾸기 · ★ · 오늘에 넣기 · 지우기(두 번 · 되돌리기) · ★ 자세 부위별 · 빼기 되돌리기 · 같은 이름 거절 · 320", async () => {
  await size(390, 844); await go("", { fresh: true });
  await seedDb({ "marks/woplans": { list: [{ id: "w1", name: "당기는 날", items: [{ ex: "덤벨 로우 · 원암 로우", sets: 4 }, { ex: "덤벨 컬", sets: 2 }], at: "" }], rtFav: ["r9"], updatedAt: "" }, "ps.pref/main": { ffav: ["스쿼트|풀 스쿼트", "덤벨 컬|스탠딩 컬", "📚|하체 원리"], hidden: [] } });
  await go("#today"); await waitFor(`document.querySelector('#my-rt .rt-r')`, 4000, "내 루틴"); await waitFor(`document.querySelector('[data-mr="today|w1"]:not([disabled])')`, 4000, "준비");
  const wl = async () => (await fdb())["marks/woplans"].data, today = async () => (((await fdb())["checks/" + dAgo(0)] || {}).data || {}).woPlan;
  ok(/등 · 광배/.test(await ev(`document.querySelector('#my-rt .rt-r').textContent`)) && /팔 · 이두/.test(await ev(`document.querySelector('#my-rt .rt-r').textContent`)), "루틴 세부 부위");
  ok(JSON.stringify(await ev(`[...document.querySelectorAll('.fgrp')].map(x => x.textContent)`)) === JSON.stringify(["하체 · 1", "팔 · 이두 · 1"]), "★ 묶음 " + await ev(`[...document.querySelectorAll('.fgrp')].map(x => x.textContent)`));
  await tapq('[data-mr="today|w1"]', 500); let p = await today(); ok(p && p.items.length === 2 && p.items[0].sets === 4, "오늘에 넣기 " + JSON.stringify(p));
  await shot("n2-today", true); await size(390, 844);
  await tapq('[data-mr="fav|w1"]', 400); ok((await wl()).list[0].fav === true && (await wl()).rtFav[0] === "r9", "루틴 ★ · 다른 칸 그대로");
  await tapq('[data-mr="save|"]'); await P.send("Input.insertText", { text: "당기는날" }); await ev(`document.getElementById('mr-save').requestSubmit(), true`); await sleep(400); ok((await wl()).list.length === 1, "같은 이름 거절");
  ok(await ev(`!!document.getElementById('mr-sname')`), "이름 칸이 남음");
  await ev(`document.getElementById('mr-sname').value = "", document.getElementById('mr-sname').focus(), true`); await P.send("Input.insertText", { text: "하체 B" }); await ev(`document.getElementById('mr-save').requestSubmit(), true`); await sleep(400); ok((await wl()).list.map(x => x.name).join() === "당기는 날,하체 B", "저장 " + JSON.stringify((await wl()).list));
  await tapq('[data-mr="ren|w1"]'); await ev(`document.getElementById('mr-name').value = "", true`); await P.send("Input.insertText", { text: "등 A" }); await ev(`document.getElementById('mr-ren').requestSubmit(), true`); await sleep(400); ok((await wl()).list[0].name === "등 A" && (await wl()).list[0].items.length === 2, "이름");
  await tapq('[data-mr="del|w1"]'); ok((await wl()).list.length === 2, "한 번 누름 = 안 지움"); await tapq('[data-mr="del|w1"]', 400); ok((await wl()).list.length === 1, "지움");
  await tapq('#toast button', 500); ok((await wl()).list.map(x => x.name).join() === "등 A,하체 B" && (await wl()).list[0].fav, "되돌리기 — 자리 · ★ 그대로");
  await tapq('.frow [data-funfav]', 400); ok((await fdb())["ps.pref/main"].data.ffav.length === 2, "★ 빼기"); await tapq('#toast button', 400); ok((await fdb())["ps.pref/main"].data.ffav.length === 3, "★ 되돌리기");
  await tapq('[data-mr="go|w1"]', 500); ok(await ev(`location.hash`) === "#go" && /등 A/.test(await ev(`document.querySelector('.go-list').textContent`)), "세기로");
  await size(320, 700); await go("#today"); await waitFor(`document.querySelector('#my-rt .rt-r')`, 4000, "내 루틴"); fitOk(await fit("#my-rt .btn,#my-rt .star,#my-fav .star"), "320"); await size(390, 844);
});
await test(23, "세부 부위 — 운동 목록 · 카운팅 줄 · 팔 → 이두 칩 · 오늘 줄", async () => {
  await size(390, 844); await go("", { fresh: true }); await go("#ex"); await tapq('[data-exview="all"]');
  const t = await ev(`[...document.querySelectorAll('.exrow')].map(x => x.textContent.replace(/\\s+/g, " ")).join("|")`); ok(/덤벨 컬[^|]*팔 · 이두/.test(t) && /덤벨 로우[^|]*등 · 광배/.test(t), "운동 목록 " + t);
  await go("#go"); await tapq('[data-go="tab|p"]'); await tapq('[data-go="fo|0"]'); await tapq('[data-go="part|팔"]'); ok(/팔 · 이두/.test(await ev(`document.querySelector('.go-pn').textContent`)), "카운팅 줄");
  await ev(`PS_APP.data().ex.push({ name: "전완근 운동", file: "전완근 운동", part: "팔", sub: "전완", forms: [{ "이름": "리스트 컬", "타깃": "전완 앞쪽" }] }), PS_APP.render(), true`);
  await tapq('[data-go="sub|전완"]'); const r = await ev(`[...document.querySelectorAll('.go-pn')].map(x => x.textContent)`); ok(r.length === 1 && /팔 · 전완 · 전완 앞쪽/.test(r[0]), "전완만 " + r); await shot("n3-go-sub");
});
await test(24, "💪 내 몸 — 회복 · 추천 · 러닝 · 빠진 기록 · 부위 자세히 · ＋ 오늘 · 읽기 실패 · 빈 자료 · 쓰기 0 · 320/1280", async () => {
  await size(390, 844); await go("", { fresh: true }); await go("#body"); await waitFor(`document.querySelector('#bd-map') && !/확인하는 중|불러오는 중/.test(document.querySelector('main').textContent)`, 6000, "빈 자료");
  ok(/28일 기록 없음/.test(await ev(`document.querySelector('#bd-map').textContent`)) && /가민 기록이 아직 없어요/.test(await ev(`document.querySelector('#bd-run').textContent`)), "빈 자료 글");
  const runs = [1, 3, 8, 9, 16, 30, 40].map((n, i) => ({ date: dAgo(n), time: "20:00", type: "러닝", km: 3 + i, min: 20 + i * 6, hr: 130 + i }));
  await seedDb(Object.assign({ "garmin/main": { activities: runs.concat([{ date: dAgo(2), time: "19:00", type: "근력 훈련", min: 80 }]), days: [{ d: dAgo(9), sleep: 70, sleepMin: 400, hrvW: 45, rhr: 55 }], now: { readiness: { score: 60, at: dAgo(50) + " 10:00" } } },
    "snapshot/main": { health: { weight: { now: 70, goal: 68, asOf: dAgo(40) }, pullup: { now: 9, goal: 15, asOf: dAgo(3) } } } }, wob(1, "덤벨 컬 8kg 10·10·10·10"), wob(2, "덤벨 로우 · 원암 로우 20kg 10·10·10\n뭔지 모를 것"), wob(10, "스쿼트 40kg 10·10·10·10·10")));
  await ev(`window.__w0 = Object.keys(JSON.parse(localStorage.getItem("__fakedb"))).length, true`); const before = JSON.stringify((await fdb())["checks/" + dAgo(1)]);
  await go("#body"); await waitFor(`document.querySelector('[data-bdload]')`, 6000, "새로 읽기 단추"); await tapq('[data-bdload]', 600);   // 오늘 이미 읽어 둔 8일 넘은 날도 「새로 읽기」면 다시
  await waitFor(`document.querySelector('#bd-gap')`, 6000, "빠진 기록 알림"); await waitFor(`!/확인하는 중/.test(document.querySelector('main').textContent)`, 6000, "다 읽음");
  const T = await ev(`Object.fromEntries(["bd-gap", "bd-map", "bd-rec", "bd-run", "bd-lift", "bd-garmin"].map(k => [k, document.getElementById(k).textContent.replace(/\\s+/g, " ")]))`), all = await ev(`document.querySelector('main').textContent`);
  ok(/80분, 적힌 세트 3개/.test(T["bd-gap"]), "빠진 기록 " + T["bd-gap"]); ok(/이두쉬는 중|이두거의 회복/.test(T["bd-map"]) && /허벅지 앞운동 가능 · 10일 전/.test(T["bd-map"]), "부위 상태 " + T["bd-map"].slice(0, 500));
  ok(/뭔지 모를 것/.test(T["bd-lift"]), "모르는 기록"); ok(!/이두/.test(T["bd-rec"].split("지금 쉬는 부위")[0]), "추천 머리"); ok(await ev(`![...document.querySelectorAll('.bd-rec h3 a')].some(x => x.textContent === "이두")`), "쉬는 이두는 추천 안 함");
  ok(/3km20분6:40130/.test(T["bd-run"].replace(/\s/g, "")), "러닝 표 " + T["bd-run"]); ok(/일 전 자료/.test(T["bd-garmin"]) && /40일 전 자료/.test(all), "오래된 자료 표시"); ok(await ev(`document.querySelectorAll('#bd-map path.rest').length + document.querySelectorAll('#bd-map path.near').length`) > 0, "그림 색");
  await shot("n4-body", true); await size(390, 844);
  /* 몸 그림(2026-12-28 다시 그림 — 「색이 안 칠해진 몸에 반칸 … 삼두근 이두근처럼 해부학적으로」): 앞뒤 같은 키 · 다각형 없음 · 누르기 전에도 팔 이름표 · 이름표 누르면 그림 · 목록 · 자세히가 같은 부위 · 세지 않는 곳 따로 */
  let r = await ev(`(() => { const S = [...document.querySelectorAll('#bd-map svg')], hb = s => { const b = [...s.querySelectorAll('path.b')].map(p => p.getBoundingClientRect()); return Math.round(Math.max(...b.map(x => x.bottom)) - Math.min(...b.map(x => x.top))); };
    const pointers = S.flatMap(s => [...s.querySelectorAll('.lb')].map(l => {
      const c = l.querySelector('circle'), point = new DOMPoint(c.cx.baseVal.value, c.cy.baseVal.value);
      return [...s.querySelectorAll('g:not(.lb) path:not(.hat)')].some(path => path.parentNode.dataset.bdr === l.dataset.bdr && path.isPointInFill(point));
    }));
    return { pointers, patterns: new Set(S.map(s => s.querySelector('pattern').id)).size, n: S.length, poly: document.querySelectorAll('#bd-map polygon').length, h: S.map(hb), lab: S.map(s => [...s.querySelectorAll('.lb text')].map(t => t.textContent)), lg: document.querySelector('.bd-lg').textContent,
      fill: getComputedStyle(document.querySelector('#bd-map path.b')).fill, none: (document.querySelector('#bd-map path.none') && getComputedStyle(document.querySelector('#bd-map path.none')).fill) || "",
      font: Math.min(...[...document.querySelectorAll('#bd-map .lb text')].map(t => t.getBoundingClientRect().height)) }; })()`);
  ok(r.n === 2 && !r.poly && Math.abs(r.h[0] - r.h[1]) <= 1, "앞뒤 키 같음 · 다각형 없음 " + JSON.stringify(r.h));
  ok(r.pointers.length === 10 && r.pointers.every(Boolean) && r.patterns === 2, "이름표 점이 근육 안에 있고 앞뒤 빗금 구분");
  ok(JSON.stringify(r.lab) === JSON.stringify([["어깨전면", "이두", "전완", "허벅지앞", "종아리"], ["어깨후면", "삼두", "전완", "허벅지뒤", "종아리"]]), "이름표 " + JSON.stringify(r.lab));
  ok(/세지 않는 곳/.test(r.lg) && /28일 기록 없음/.test(r.lg) && r.none && r.fill !== r.none, "기록 없음 ≠ 세지 않는 곳 " + JSON.stringify([r.fill, r.none])); ok(r.font >= 11, "이름표 글 크기 390 " + r.font);
  await tapq('#bd-map .lb[data-bdr="tri"]', 400);
  r = await ev(`({ h: decodeURIComponent(location.hash), det: document.querySelector('#bd-det h3').textContent, cur: (document.querySelector('a.bd-r[aria-current]') || {}).textContent || "", sel: [...document.querySelectorAll('#bd-map .sel')].map(g => g.dataset.bdr + (g.classList.contains('lb') ? ":lb" : "")) })`);
  ok(r.h === "#body/삼두" && r.det === "삼두" && /^삼두/.test(r.cur) && JSON.stringify(r.sel) === JSON.stringify(["tri", "tri:lb"]), "이름표 → 삼두 그림 · 목록 · 자세히 " + JSON.stringify(r));
  await tapq('#bd-map .lb[data-bdr="bi"]', 400); ok(decodeURIComponent(await ev(`location.hash`)) === "#body/이두" && await ev(`[...document.querySelectorAll('#bd-map .sel')].map(g => g.dataset.bdr).every(k => k === "bi")`), "이름표 → 이두"); await go("#body"); await waitFor(`document.querySelector('#bd-map')`, 4000, "다시");
  await tapq('#bd-map g[data-bdr="bi"]', 400); ok(decodeURIComponent(await ev(`location.hash`)) === "#body/이두" && /덤벨 컬 4세트/.test(await ev(`document.getElementById('bd-det').textContent`)), "부위 자세히"); const inv = await ev(`(() => { const b = document.getElementById('bd-det').getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0; })()`); ok(inv, "자세히가 화면에 보임"); await shot("n4-detail");
  await tapq('[data-bdmode="vol"]'); ok(/7일 5\.5세트/.test(await ev(`document.querySelector('a.bd-r[href="${"#body/" + encodeURIComponent("이두")}"]').textContent`)), "7일 양"); await tapq('[data-bdmode="rec"]');
  ok(JSON.stringify((await fdb())["checks/" + dAgo(1)]) === before && await ev(`Object.keys(JSON.parse(localStorage.getItem("__fakedb"))).length`) === await ev(`window.__w0 || ${Object.keys(await fdb()).length}`), "읽기만");
  await go("#body"); await waitFor(`document.querySelector('.bd-rec [data-today]:not([disabled])')`, 5000, "추천"); await sleep(500); await tapq('.bd-rec [data-today]', 600); ok((((await fdb())["checks/" + dAgo(0)] || {}).data || {}).woPlan.items.length === 1 && await ev(`!!document.querySelector('#bd-rec a[href="#today"]')`), "추천 → 오늘");
  await go("#body/" + encodeURIComponent("전완")); await waitFor(`document.getElementById('bd-det')`, 4000, "부위 주소로 바로");
  await ev(`localStorage.setItem("__fail", JSON.stringify({ get: "garmin/" })), true`); await go("#body"); await waitFor(`/가민 기록을 못 읽었어요/.test(document.querySelector('main').textContent)`, 8000, "읽기 실패 알림"); ok(await ev(`/다시 읽기/.test(document.querySelector('[data-bdload]').textContent) && !!document.querySelector('#bd-map')`), "다시 읽기 · 나머지는 보임");
  await ev(`localStorage.removeItem("__fail"), true`); await tapq('[data-bdload]', 900); ok(await ev(`!/못 읽었어요/.test(document.querySelector('main').textContent) && !!document.querySelector('.bd-bars')`), "다시 읽기 됨");
  await size(320, 700); await go("#body/" + encodeURIComponent("광배")); await waitFor(`document.querySelector('.bd-bars')`, 5000, "320"); await sleep(400); fitOk(await fit(".bd-r,.bd-x .btn,.bd-det .btn,#bd-map .seg button"), "320"); ok(await ev(`Math.min(...[...document.querySelectorAll('#bd-map .lb text')].map(t => t.getBoundingClientRect().height))`) >= 10, "이름표 글 크기 320"); await shot("n4-320", true);
  await size(1280, 900); await go("#body"); await waitFor(`document.querySelector('.bd-bars')`, 5000, "1280"); fitOk(await fit(".bd-r"), "1280"); await shot("n4-1280", true); await size(390, 844);
});
await test(25, "다른 기기와 같이 쓰기 — 오늘 루틴 · 루틴 ★ 연속 · ★ 자세 · 되돌리기 · 20개 · 무게 — 남의 바꿈이 안 지워짐 · 못 쓰면 화면도 되돌림", async () => {
  await size(390, 844); await go("", { fresh: true });
  const D0 = "checks/" + dAgo(0), W = (id, name, items) => ({ id, name, items, at: "" }), C = (ex, sets, x) => Object.assign({ ex, sets }, x);
  const lists = [W("w1", "당기는 날", [C("덤벨 로우 · 원암 로우", 4, { kg: 24, reps: 9 })]), W("w2", "둘", [C("스쿼트", 2)])];
  await seedDb({ [D0]: { date: dAgo(0), items: {}, notes: {}, woPlan: { items: [C("덤벨 컬", 3)], name: "", src: "", startedAt: "", at: "" } }, "marks/woplans": { list: lists, updatedAt: "" }, "ps.pref/main": { ffav: ["스쿼트|풀 스쿼트", "덤벨 컬|스탠딩 컬"], hidden: [] } });
  await go("#today"); await waitFor(`document.querySelector('[data-mr="today|w1"]:not([disabled])') && document.querySelectorAll('.frow [data-funfav]').length === 2`, 5000, "준비");
  const doc = async k => ((await fdb())[k] || {}).data || {}, race = async (path, sel, data) => {   // 앱이 읽은 뒤 · 쓰기 전에 다른 기기가 먼저 씀
    await ev(`localStorage.setItem("__latp", JSON.stringify({ [${JSON.stringify(path)}]: 250 })), localStorage.setItem("__snapStart", "1"), document.querySelector(${JSON.stringify(sel)}).click(), true`); await sleep(90);
    await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); d[${JSON.stringify(path)}] = { data: ${JSON.stringify(data)}, updated_at: new Date().toISOString() + "x" }; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`); await sleep(1300);
    await ev(`localStorage.removeItem("__latp"), localStorage.removeItem("__snapStart"), true`); await sleep(100); };
  await race(D0, '[data-mr="today|w1"]', { date: dAgo(0), items: {}, notes: { workout: { sets: "덤벨 컬 8kg 10" } }, woPlan: { items: [C("덤벨 컬", 4)], name: "", src: "", startedAt: "", at: "" } });
  let d = await doc(D0); ok(d.woPlan.items[0].sets === 4 && d.notes.workout.sets === "덤벨 컬 8kg 10", "다른 기기 4세트 · 기록 그대로 " + JSON.stringify(d)); ok(JSON.stringify(d.woPlan.items[1]) === JSON.stringify(C("덤벨 로우 · 원암 로우", 4, { reps: 9, kg: 24 })) || (d.woPlan.items[1].kg === 24 && d.woPlan.items[1].reps === 9 && d.woPlan.items[1].sets === 4), "무게 · 횟수도 같이 " + JSON.stringify(d.woPlan.items));
  ok(await ev(`document.querySelector('[data-woin="kg|덤벨 로우 · 원암 로우"]').value`) === "24", "칸 기본 무게");
  await ev(`document.querySelector('[data-mr="fav|w1"]').click(), goRFav("w2"), true`); await sleep(500); ok((await doc("marks/woplans")).list.every(x => x.fav), "★ 연속 둘 다");
  await tapq('[data-mr="ren|w1"]'); await ev(`document.getElementById('mr-name').value = "내 이름", document.getElementById('mr-ren').requestSubmit(), true`); await sleep(400);
  let L = await doc("marks/woplans"); L.list[0].name = "다른 기기 이름"; await seedDb({ "marks/woplans": L }); await tapq('#toast button', 400); ok((await doc("marks/woplans")).list[0].name === "다른 기기 이름" && /되돌리지 않았어요/.test(await ev(`document.getElementById('toast').textContent`)), "되돌리기가 남의 이름을 안 덮음");
  await seedDb({ "ps.pref/main": { ffav: ["스쿼트|풀 스쿼트", "덤벨 컬|스탠딩 컬", "런지|백 런지"], hidden: ["f:런지|x"], vorder: { "런지": ["a"] } } });   // 아직 이 화면에 안 온 바꿈
  await tapq('.frow [data-funfav]', 400); let p = await doc("ps.pref/main"); ok(p.ffav.length === 2 && p.ffav.includes("런지|백 런지") && p.hidden[0] === "f:런지|x" && p.vorder["런지"][0] === "a", "★ 빼기가 남의 ★ · 숨김을 안 지움 " + JSON.stringify(p));
  await tapq('#toast button', 400); ok((await doc("ps.pref/main")).ffav.length === 3, "★ 되돌리기");
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "ps.pref/" })), true`); const n0 = await ev(`document.querySelectorAll('.frow [data-funfav]').length`); await tapq('.frow [data-funfav]', 500); ok(await ev(`document.querySelectorAll('.frow [data-funfav]').length`) === n0 && /못 저장해서 원래대로/.test(await ev(`document.getElementById('toast').textContent`)), "못 쓰면 ★ 가 돌아옴"); await ev(`localStorage.removeItem("__fail"), true`);
  const many = n => ({ date: dAgo(0), items: {}, notes: {}, woPlan: { items: Array.from({ length: n }, (_, i) => C("운동" + i, 3)), name: "", src: "", startedAt: "", at: "" } });
  await seedDb({ [D0]: many(19) }); await ev(`addToday([{ ex: "스쿼트", form: "풀 스쿼트", sets: 3, reps: 12 }, { ex: "덤벨 컬", form: "스탠딩 컬", sets: 3, reps: 12 }]), true`); await sleep(500); ok((await doc(D0)).woPlan.items.length === 20 && /1개는 못 넣었어요/.test(await ev(`document.getElementById('toast').textContent`)), "19개 + 2 = 하나만 · 그렇게 말함");
  const pk = "ps.plan/" + dAgo(0), p0 = JSON.stringify(await doc(pk)); await seedDb({ [D0]: many(20) }); await ev(`RT_DAY = ${JSON.stringify(many(1))}, addToday([{ ex: "런지", form: "백 런지", sets: 3, reps: 12 }]), true`); await sleep(500); ok(JSON.stringify(await doc(pk)) === p0 && /못 넣었어요/.test(await ev(`document.getElementById('toast').textContent`)), "가득 차면 ps.plan 도 그대로");
  await ev(`G.items = [goMake("런지", { sets: 3, kg: 5 })], G.src = "", G.name = "", G.run = null, goSave(), true`); await go("#today"); await waitFor(`document.querySelector('[data-mr="go|w1"]')`, 4000, "루틴"); await tapq('[data-mr="go|w1"]', 500); ok(await ev(`location.hash === "#go" && !document.getElementById('toast').hidden && G.items[0].key`) === "덤벨 로우 · 원암 로우", "세기로"); await tapq('#toast button', 300); ok(await ev(`G.items[0].key`) === "런지", "담던 목록 되돌리기");
});
await test(26, "내 몸 — 옛 자료가 있어도 쓰기 0 · 못 읽은 날은 알리고 추천 쉼 · 기록 없음은 따로 · 자정 · 펼침 유지 · 정보 글 부위 칸", async () => {
  await size(390, 844); await go("", { fresh: true });
  await seedDb(Object.assign({ "ps.pref/main": { fav: ["스쿼트"], hidden: [] }, ["ps.plan/" + dAgo(0)]: { date: dAgo(0), items: [{ id: "a", ex: "런지", form: "백 런지", sets: 3, reps: 10 }] }, ["checks/" + dAgo(0)]: { date: dAgo(0), items: {}, notes: {} } }, wob(1, "덤벨 컬 8kg 10·10·10"), wob(9, "스쿼트 40kg 10·10·10")));
  await go("#body", { fresh: false }); await ev(`location.reload(), true`); await sleep(600); await waitFor(`document.querySelector('#bd-rec .bd-rec')`, 6000, "추천"); await sleep(500);
  const wr = await ev(`window.__FAKELOG.filter(x => ["upsert", "update", "insert", "delete"].includes(x[0]))`); ok(!wr.length, "쓰기 0 " + JSON.stringify(wr));
  let r = await ev(`({ top: [...document.querySelectorAll('#bd-rec > .bd-rec h3 a')].map(x => x.textContent), none: [...document.querySelectorAll('#bd-rec [data-bdo="none"] h3 a')].map(x => x.textContent), t: document.getElementById('bd-rec').textContent })`);
  ok(r.top.length && r.top.every(x => ["허벅지 앞", "엉덩이", "허리"].includes(x)) && !r.none.includes("이두") && !/덤벨 로우/.test(r.t), "다 쉰 부위만 위 · 이두 쓰는 로우 뺌 " + JSON.stringify(r));
  await ev(`document.querySelector('[data-bdo="how"] summary').click(), true`); await sleep(100); await tapq('[data-bdmode="vol"]'); ok(await ev(`document.querySelector('[data-bdo="how"]').open`), "펼친 설명 그대로"); await tapq('[data-bdmode="rec"]');
  await seedDb(wob(1, "스쿼트 40kg 10·10·10")); await ev(`localStorage.setItem("__fail", JSON.stringify({ get: "checks/" + ${JSON.stringify(dAgo(1))} })), true`); await tapq('[data-bdload]', 900);
  r = await ev(`document.querySelector('main').textContent`); ok(/운동 기록 1일을 못 읽었어요/.test(r) && /추천을 쉬어요/.test(r) && await ev(`!document.querySelector('#bd-rec [data-today]')`), "읽기 실패 — 알림 · 추천 쉼");
  await ev(`localStorage.removeItem("__fail"), true`); await tapq('[data-bdload]', 900); ok(await ev(`!!document.querySelector('#bd-rec')`) && !/못 읽었어요/.test(await ev(`document.querySelector('main').textContent`)), "다시 읽기");
  const mid = await ev(`(() => { BD.day = "2000-01-01"; RT_DAY_KEY = "2000-01-01"; render(); return !document.querySelector('#bd-map') && bdText() === ""; })()`); ok(mid, "자정 — 다시 읽기 전엔 그림 · 추천 없음"); await waitFor(`document.querySelector('#bd-map') && RT_DAY_KEY === dayKey() && BD.day === dayKey()`, 6000, "새 날로 다시 읽음");
  ok(await ev(`[...document.querySelectorAll('.bd-ra')].filter(x => x.offsetParent).every(x => x.getBoundingClientRect().height >= 43.5)`), "추천 부위 줄 44px");
  await ev(`INFO.list.push({ id: "등 영상", key: "v1", name: "등 영상 요약", part: "등", page: "영상·글 요약", ex: [] }), localStorage.setItem("ps.infokind", '"doc"'), true`); const has = await ev(`infos().some(x => igroup(x) === "등" && isVidInfo(x)) && !infos().some(x => igroup(x) === "등" && !isVidInfo(x))`);
  if (has) { await ev(`location.hash = "#info/g/" + encodeURIComponent("등"), true`); await sleep(400); ok(/등 영상 요약/.test(await ev(`document.getElementById('ires').textContent`)), "부위 글이 있는 칸으로"); await tapq('[data-ikind="doc"]'); ok(await ev(`document.querySelector('[data-ikind="doc"]').classList.contains("on")`), "칸은 다시 바꿀 수 있음"); }
  ok(has, "정보 글 꾸민 자료 모양");
});
await test(27, "다른 기기가 먼저 바꿨을 때 — 세트 빼기 · 습관 카운트 · 이름 · 지우기 · 뺀 줄 되돌리기 · 늦은 읽기 · 예전 줄 · 쓰던 이름 · 다시 읽는 동안 추천", async () => {
  await size(390, 844); await go("", { fresh: true });
  const D0 = "checks/" + dAgo(0), C = (ex, sets, x) => Object.assign({ ex, sets }, x), W = (id, name, items) => ({ id, name, items, at: "" }), WL = (...list) => ({ list, updatedAt: "" });
  const day = (items, sets, x) => Object.assign({ date: dAgo(0), items: {}, notes: sets ? { workout: sets } : {}, woPlan: { items, name: "", src: "", startedAt: "", at: "" } }, x);
  const sq = (...reps) => ev(`(() => { const log = WOLOG.log(${JSON.stringify(reps)}.map((rep, i) => ({ ex: "스쿼트", kg: 40, rep, at: "09:0" + i }))); return { sets: WOLOG.text(log), log }; })()`), two = await sq(10, 10), three = await sq(10, 10, 7);
  const doc = async k => ((await fdb())[k] || {}).data || {}, toastT = () => ev(`document.getElementById('toast').textContent`), J = JSON.stringify;
  const other = (path, data) => ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); d[${J(path)}] = { data: ${J(data)}, updated_at: new Date().toISOString() + "x" }; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);   // 알림 없이 서버만 바뀜
  const slow = (path, ms) => ev(`localStorage.setItem("__latp", JSON.stringify({ [${J(path)}]: ${ms} })), localStorage.setItem("__snapStart", "1"), true`), fast = () => ev(`localStorage.removeItem("__latp"), localStorage.removeItem("__snapStart"), true`);
  await seedDb({ [D0]: day([C("스쿼트", 3, { kg: 40, reps: 8 }), C("덤벨 컬", 3)], two), "marks/woplans": WL(W("w1", "하나", [C("스쿼트", 2)]), W("w2", "둘", [C("런지", 2)])), "marks/routines": { list: [{ id: "r1", title: "물", goal: 5, unit: "잔" }] } });
  await go("#today"); await waitFor(`document.querySelector('[data-mr="fav|w1"]:not([disabled])') && RT_READY && woSetsOf("스쿼트").length === 2`, 6000, "준비"); await ev(`window.confirm = () => true, localStorage.setItem("__jsonb", "1"), true`);
  /* 1 확인한 뒤 다른 기기가 세트를 더함 → 남의 새 세트를 빼지 않는다 */
  await other(D0, day([C("스쿼트", 3, { kg: 40, reps: 8 }), C("덤벨 컬", 3)], three)); await ev(`undoSet("스쿼트"), true`); await sleep(500);
  ok((await doc(D0)).notes.workout.log.length === 3 && /빼지 않았어요/.test(await toastT()), "남의 새 세트 그대로 " + J((await doc(D0)).notes)); await ev(`undoSet("스쿼트"), true`); await sleep(500); ok((await doc(D0)).notes.workout.log.length === 2 && await ev(`woSetsOf("스쿼트").length`) === 2, "다시 누르면 보이는 마지막 세트");
  /* 2 습관 카운트가 다른 기기의 오늘 루틴을 안 덮음 */
  const hd = await doc(D0); await slow(D0, 200); await ev(`rtApplyCount("r1", 1), true`); await sleep(120); await other(D0, Object.assign({}, hd, { woPlan: Object.assign({}, hd.woPlan, { items: hd.woPlan.items.concat([C("런지", 5)]) }) })); await sleep(1500); await fast();
  let d = await doc(D0); ok(d.woPlan.items.some(x => x.ex === "런지" && x.sets === 5) && d.routineCount && J(d.routineCount).includes("1"), "카운트 + 남의 줄 둘 다 " + J(d));
  /* 3 뺀 줄 되돌리기 — 무게 · 횟수까지 · 그사이 차면 말한다 */
  await ev(`removeToday("스쿼트"), true`); await sleep(500); ok(!(await doc(D0)).woPlan.items.some(x => x.ex === "스쿼트"), "뺌"); await tapq('#toast button', 500); d = await doc(D0); ok(d.woPlan.items[0].ex === "스쿼트" && d.woPlan.items[0].kg === 40 && d.woPlan.items[0].reps === 8, "무게 · 횟수까지 되돌림 " + J(d.woPlan.items));
  await ev(`WO_IN["덤벨 컬"] = { kg: "99", rep: "1" }, removeToday("덤벨 컬"), true`); await sleep(500); ok(await ev(`!WO_IN["덤벨 컬"]`), "뺀 줄의 옛 칸 값도 비움"); await other(D0, day(Array.from({ length: 20 }, (_, i) => C("운동" + i, 3)))); await tapq('#toast button', 500); ok((await doc(D0)).woPlan.items.length === 20 && /차서 되돌리지 못했어요/.test(await toastT()), "20개로 차면 그렇게 말함");
  /* 4 이름 · 지우기 — 보던 것과 다르면 쓰지 않고, 저장 직후 바로 이어 고치는 것은 된다 */
  await other("marks/woplans", WL(W("w1", "남이 바꾼 이름", [C("스쿼트", 2)]), W("w2", "둘", [C("런지", 2), C("덤벨 컬", 4)]))); await ev(`mrRename("w1", "내 이름"), true`); await sleep(500); ok((await doc("marks/woplans")).list[0].name === "남이 바꾼 이름" && /저장하지 않았어요/.test(await toastT()), "남의 이름 그대로");
  await other("marks/woplans", WL(W("w1", "남이 바꾼 이름", [C("스쿼트", 2)]), W("w2", "둘", [C("런지", 9)]))); await ev(`mrDel("w2"), mrDel("w2"), true`); await sleep(500); ok((await doc("marks/woplans")).list.length === 2 && /저장하지 않았어요/.test(await toastT()), "남이 고친 루틴은 안 지움");
  await ev(`mrRename("w2", "새 둘"), true`); await sleep(400); await ev(`goRFav("w2"), true`); await sleep(400); await ev(`mrDel("w2"), mrDel("w2"), true`); await sleep(500); ok((await doc("marks/woplans")).list.length === 1, "내가 방금 고친 것은 바로 지워짐 " + await toastT());
  /* 5 저장 전에 떠난 읽기가 늦게 와도 화면이 뒤로 안 감 */
  await other(D0, day([C("스쿼트", 3)])); await ev(`loadRoutines(), true`); await sleep(500); await slow(D0, 300); await ev(`loadRoutines(), homeDay((b, at) => wpSet(b, at, it => it.concat([{ ex: "런지", sets: 2 }]))), true`); await sleep(1800); await fast(); ok(await ev(`woPlanNow().items.length`) === 2 && (await doc(D0)).woPlan.items.length === 2, "늦은 읽기 — 화면 · 서버 같음");
  await slow("marks/woplans", 300); await ev(`goLoadLists(), goRFav("w1"), true`); await sleep(1800); await fast(); ok(await ev(`GO_LISTS[0].fav === true`), "루틴 목록도");
  /* 6 아직 안 옮긴 예전 줄 + 추천에서 넣기 */
  await other(D0, day([])); await ev(`PLAN = { date: dayKey(), items: [{ id: "a", ex: "런지", form: "백 런지", sets: 3, reps: 10 }] }, RT_DAY = { date: dayKey(), items: {} }, addToday([{ ex: "덤벨 컬", form: "스탠딩 컬", sets: 3, reps: 12 }]), true`); await sleep(500); ok(J((await doc(D0)).woPlan.items.map(x => x.ex)) === J(["런지 · 백 런지", "덤벨 컬 · 스탠딩 컬"]), "예전 줄도 같이 " + J((await doc(D0)).woPlan));
  /* 7 저장하는 사이 쓰기 시작한 다음 이름 */
  await ev(`G.items = [goMake("런지", { sets: 3, kg: 5 })], G.src = "", G.run = null, goSave(), location.hash = "#go", true`); await waitFor(`document.getElementById('go-name')`, 4000, "이름 칸"); await sleep(400); await slow("marks/woplans", 300);
  await ev(`document.getElementById('go-name').focus(), document.getElementById('go-name').value = "첫째", document.getElementById('go-name').dispatchEvent(new Event("input", { bubbles: true })), goSaveList(), true`); await sleep(100); await ev(`(() => { const i = document.getElementById('go-name'); i.focus(); i.value = "둘째 쓰는 중"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`); await sleep(1600); await fast();
  ok((await doc("marks/woplans")).list.some(x => x.name === "첫째") && await ev(`document.getElementById('go-name').value`) === "둘째 쓰는 중" && await ev(`document.activeElement.id`) === "go-name", "쓰던 다음 이름 · 커서 그대로");
  await ev(`document.activeElement.blur(), true`);
  /* 8 다시 읽는 동안 추천 쉼 · 자리 높이 지킴  9 자세히 — 지금 · 다음에 */
  await seedDb(Object.assign({ [D0]: day([]) }, wob(1, "덤벨 컬 8kg 10·10·10·10"), wob(9, "덤벨 로우 · 원암 로우 20kg 10·10·10"))); await go("#body"); await waitFor(`document.querySelector('#bd-rec .bd-rec')`, 6000, "추천"); await sleep(500); const h0 = await ev(`document.getElementById('bd-rec').offsetHeight`);
  await slow("checks/", 500); await ev(`bodyLoad(true), true`); await sleep(150); let r = await ev(`({ n: document.querySelectorAll('#bd-rec [data-today]').length, h: document.getElementById('bd-rec').offsetHeight, t: document.getElementById('bd-rec').textContent })`); ok(!r.n && Math.abs(r.h - h0) <= 2 && /확인하는 중/.test(r.t), "읽는 동안 추천 쉼 · 높이 " + h0 + " " + J(r)); await fast(); await waitFor(`document.querySelector('#bd-rec .bd-rec')`, 6000, "다시 추천");
  await ev(`location.hash = "#body/" + encodeURIComponent("광배"), true`); await waitFor(`document.getElementById('bd-det')`, 4000, "광배"); await sleep(200); r = await ev(`document.getElementById('bd-det').textContent`); ok(/다음에 — 같이 쓰는 부위가 덜 쉬었어요/.test(r) && !/지금 하기 좋은 운동[^]*원암 로우[^]*다음에/.test(r), "이두 쓰는 로우는 다음에 " + r.slice(0, 400));
});
await test(28, "3차 검수 — 고치는 사이 목록이 새로 와도 남의 것 보존 · 멈춘 읽기가 저장을 안 잠금 · 읽는 동안 추천 못 누름 · 방금 체크한 세트 빼기 · 쓰던 이름", async () => {
  await size(390, 844); await go("", { fresh: true }); const J = JSON.stringify, D0 = "checks/" + dAgo(0), C = (ex, sets) => ({ ex, sets }), W = (id, name, items) => ({ id, name, items, at: "" }), WL = (...list) => ({ list, updatedAt: "" });
  const day = items => ({ date: dAgo(0), items: {}, notes: {}, woPlan: { items, name: "", src: "", startedAt: "", at: "" } });
  const doc = async k => ((await fdb())[k] || {}).data || {}, toastT = () => ev(`document.getElementById('toast').textContent`), lists = async () => (await doc("marks/woplans")).list;
  const other = (path, data) => ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); d[${J(path)}] = { data: ${J(data)}, updated_at: new Date().toISOString() + "x" }; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  const slow = (path, ms) => ev(`localStorage.setItem("__latp", JSON.stringify({ [${J(path)}]: ${ms} })), true`), fast = () => ev(`localStorage.removeItem("__latp"), true`), reload = async () => { await ev(`goLoadLists(), true`); await sleep(400); };
  await ev(`localStorage.setItem("__jsonb", "1"), true`); await seedDb({ [D0]: day([C("스쿼트", 3)]), "marks/woplans": WL(W("w1", "하나", [C("스쿼트", 2)]), W("w2", "둘", [C("런지", 2)])) });
  await go("#today"); await waitFor(`document.querySelector('[data-mr="ren|w1"]:not([disabled])') && RT_READY && !RT_INF`, 6000, "준비"); await ev(`window.confirm = () => true, true`);
  /* 이름 고치는 사이 다른 기기가 이름을 바꾸고, 앱에 돌아와 목록을 다시 읽음 */
  await tapq('[data-mr="ren|w1"]', 200); await ev(`document.getElementById('mr-name').value = "내 이름", document.getElementById('mr-name').dispatchEvent(new Event("input", { bubbles: true })), true`); await other("marks/woplans", WL(W("w1", "남의 이름", [C("스쿼트", 2)]), W("w2", "둘", [C("런지", 2)]))); await reload();
  await ev(`document.getElementById('mr-ren').requestSubmit(), true`); await sleep(500); ok((await lists())[0].name === "남의 이름" && /「남의 이름」로 바뀌어서/.test(await toastT()), "남의 이름 그대로 " + await toastT()); await ev(`document.getElementById('mr-ren').requestSubmit(), true`); await sleep(500); ok((await lists())[0].name === "내 이름", "알고 한 번 더 저장하면 바뀜"); await tapq('#toast button', 500); ok((await lists())[0].name === "남의 이름", "되돌리면 남의 이름으로");
  /* 지우기 · 덮어쓰기 첫 확인 뒤에 바뀌고 다시 읽음 */
  await tapq('[data-mr="del|w2"]', 200); await other("marks/woplans", WL(W("w1", "남의 이름", [C("스쿼트", 2)]), W("w2", "둘", [C("런지", 8)]))); await reload(); await tapq('[data-mr="del|w2"]', 500); ok((await lists()).length === 2 && /한 번 더 누르면/.test(await toastT()), "지우기 — 처음부터 다시 물음"); await tapq('[data-mr="del|w2"]', 500); ok((await lists()).length === 1, "보고 두 번 누르면 지워짐");
  await ev(`goUse("r:w1"), G.items[0].sets = 5, goSave(), goOver(), true`); await sleep(200); await other("marks/woplans", WL(W("w1", "남의 이름", [C("스쿼트", 8)]))); await reload(); await ev(`goOver(), true`); await sleep(500); ok((await lists())[0].items[0].sets === 8, "덮어쓰기도 다시 물음"); await ev(`goOver(), true`); await sleep(500); ok((await lists())[0].items[0].sets === 5, "두 번 누르면 덮어씀 " + await toastT());
  /* 서버가 칸 차례를 바꿔 돌려줘도 방금 체크한 세트를 바로 뺄 수 있다 */
  await ev(`WO_IN["스쿼트"] = { kg: "40", rep: "10" }, checkSet("스쿼트"), true`); await sleep(700); ok(await ev(`woSetsOf("스쿼트").length`) === 1, "체크 " + await toastT()); await ev(`undoSet("스쿼트"), true`); await sleep(600); ok(!(((await doc(D0)).notes.workout || {}).log || []).length, "첫 번째에 빠짐 " + await toastT());
  /* 응답이 멈춘 읽기 — 제한 시간 뒤 저장이 풀리고, 늦게 온 값은 버린다 */
  await ev(`READ_MS = 500, true`); await slow("checks/", 4000); await ev(`loadRoutines(), true`); await sleep(80); await fast(); await ev(`homeDay((b, at) => wpSet(b, at, it => it.concat([{ ex: "런지", sets: 2 }]))), true`); await sleep(1100); ok(await ev(`!WO_BUSY && !RT_INF && woPlanNow().items.length === 2`) && (await doc(D0)).woPlan.items.length === 2, "날짜 문서 저장 풀림");
  await slow("marks/woplans", 4000); await ev(`goLoadLists(), true`); await sleep(80); await fast(); await ev(`goRFav("w1"), true`); await sleep(1100); ok(await ev(`!GO_BUSY && GO_LISTS[0].fav === true`), "루틴 목록 저장 풀림"); await sleep(3200); ok(await ev(`woPlanNow().items.length === 2 && GO_LISTS[0].fav === true`), "늦게 온 옛 값은 버림"); await ev(`READ_MS = 10000, true`);
  /* 앞 읽기가 늦게 끝나도 뒤 읽기의 실패를 안 지움 */
  await slow("marks/workout", 700); await ev(`loadRoutines(), true`); await sleep(100); await fast(); await ev(`localStorage.setItem("__fail", JSON.stringify({ get: "checks/" })), loadRoutines(), true`); await sleep(1100); ok(await ev(`RT_ERR && !RT_INF`), "뒤 실패가 남음"); await ev(`localStorage.removeItem("__fail"), loadRoutines(), true`); await sleep(400); ok(await ev(`!RT_ERR`), "다시 읽으면 풀림");
  /* 저장하는 사이 쓰는 다음 이름 — 오늘 루틴 저장 칸 · 카운팅 단추 한 번에 */
  await tapq('[data-mr="save|"]', 200); await slow("marks/woplans", 500); await ev(`document.getElementById('mr-sname').value = "첫째", document.getElementById('mr-save').requestSubmit(), true`); await sleep(120); await ev(`(() => { const i = document.getElementById('mr-sname'); i.focus(); i.value = "둘째"; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`); await sleep(1400); await fast(); ok(await ev(`(document.getElementById('mr-sname') || {}).value`) === "둘째" && await ev(`!document.querySelector('#mr-save [type="submit"]').disabled`), "쓰던 다음 이름 · 저장 단추 풀림"); await ev(`document.getElementById('mr-save').requestSubmit(), true`); await sleep(600); ok((await lists()).filter(x => ["첫째", "둘째"].includes(x.name)).length === 2 && await ev(`!document.getElementById('mr-sname')`), "둘 다 저장 · 칸 닫힘");
  await tapq('[data-mr="ren|w1"]', 200); await slow("checks/", 700); await ev(`homeDay((b, at) => false), goRFav("w1"), document.getElementById('mr-name').focus(), document.querySelector('#mr-ren [type="submit"]').disabled = true, true`); await sleep(1500); await fast(); ok(await ev(`document.activeElement.id === "mr-name" && !document.querySelector('#mr-ren [type="submit"]').disabled`), "두 저장이 겹쳐도 늦은 쪽이 단추를 푼다"); await ev(`document.activeElement.blur(), true`); await sleep(100); await tapq('[data-mr="cancel|"]', 200);
  /* 추천을 본 뒤 앱에 돌아와 오늘 기록을 다시 읽는 동안 */
  await seedDb(Object.assign({ [D0]: day([]) }, wob(9, "스쿼트 40kg 10·10·10"))); await go("#body"); await waitFor(`document.querySelector('#bd-rec [data-today]')`, 6000, "추천"); await sleep(400); await slow(D0, 900); await ev(`window.__old = document.querySelector('#bd-rec [data-today]'), loadRoutines(), true`); await sleep(150);
  ok(await ev(`!document.querySelector('#bd-rec [data-today]')`), "읽는 동안 추천 단추 없음"); await ev(`document.getElementById('bd-rec').appendChild(window.__old), window.__old.click(), true`); await sleep(100); ok(/다시 확인하는 중/.test(await toastT()), "눌려도 안 넣음"); await sleep(1200); await fast(); ok(!((await doc(D0)).woPlan.items || []).length && await ev(`!!document.querySelector('#bd-rec [data-today]')`), "읽고 나면 다시 나옴"); await ev(`localStorage.removeItem("__jsonb"), true`);
});
await test(8, "콘솔 오류 · 카메라 호출 0", async () => {
  const gum = await ev("window.__gum");
  const L = logs.filter(x => !/Failed to load resource|net::ERR_BLOCKED|fonts\.g|BlockedByClient/.test(x));
  ok(!L.length, "콘솔 오류 " + L.slice(0, 3).join(" / "));
  ok(gum === 0, "카메라 호출 " + gum);
});

results.forEach(([n, t, r]) => console.log(`${r === "통과" ? "✓" : "✗"} ${n}. ${t} — ${r}`));
const bad = results.filter(r => r[2] !== "통과").length;
console.log(bad ? `✗ ${bad}개 실패` : `✓ 운동 자세 교과서 ${results.length}개 모두 통과`);
P.close(); chrome.close(); server.close(); B.cleanup();
process.exit(bad ? 1 : 0);
