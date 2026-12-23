#!/usr/bin/env node
/* 운동 자세 교과서(첫 화면) 회귀 확인 — 임시 폴더에 조립한 pose/ 를 머리 없는 Chrome 으로 연다(tests/ps/build.mjs · 저장소 조립본은 안 건드림).
   서버(Supabase)만 가짜(tests/px/fake-supabase.js), 바깥 연결 막음, 카메라는 열지 않는다 — getUserMedia 를 부르면 실패로 센다.
   돌리기: node tests/ps/run.mjs        (한 가지만: node tests/ps/run.mjs 3)
   1 첫 화면 = 교과서(폰 390) · 2 앞뒤 쪽 · 읽던 쪽 이어 읽기 · 3 이 자세로 운동 → 카메라 화면(카메라 안 켬) · 4 ＋오늘 · ★ 저장
   5 기존 탭(오늘 · 운동 · 정보 정리 · 기록 · 운동 화면) 그대로 · 6 맥 1280 두 칸 · 7 없는 쪽 · 사진 없는 쪽 · 9 머리말 × 공통 이동(뒤 · 앞 · ⌂) × 받침 묶음 — 320~1280 · 터치 · 홈 하나 · 맥 목차
   10 습관 루틴 · 11 오늘 운동 루틴(홈 woPlan · 세트 체크) · 12 같은 운동 두 자세 따로(루틴 · 세트 · 다시 열기 · 카메라 · 홈 단독 줄 · 세트 빼기 습관 카운트) · 8 콘솔 오류 0 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED, ORDER } from "./fixtures.mjs";
import { buildTemp } from "./build.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), REPO = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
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
const logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + ((e.exceptionDetails.exception || {}).description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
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
  if (ONLY && ONLY !== String(no)) return;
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
  ok(JSON.stringify(r.tabs.slice(0, 4)) === JSON.stringify(["book", "today", "ex", "info"]), "탭 " + r.tabs);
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
  ok(JSON.stringify(seen) === JSON.stringify(ORDER.map(x => x[1])), "차례 " + seen.join(" → "));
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
  for (const [h, sel, txt] of [["#today", "main", "오늘 ·"], ["#ex", "main", "전체 운동"], ["#ex/" + encodeURIComponent("런지"), ".seg", "자세"], ["#info", "main", "정보 정리"], ["#log", "main", "기록"], ["#ex/" + encodeURIComponent("런지") + "/f/" + encodeURIComponent("백 런지"), ".form.focus", "이 자세로 카메라"]]) {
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
    await waitFor(`document.querySelectorAll('header .anav-b').length === 3`, 4000, tag + " 공통 이동 단추 셋");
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
        inBrand: !!(nav && nav.closest('.brand')), row: !!document.querySelector('.anav-row'), btn: [...document.querySelectorAll('header .anav-b')].map(x => ({ go: x.dataset.anavGo, h: x.getBoundingClientRect().height })),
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
