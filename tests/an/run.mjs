#!/usr/bin/env node
/* 공통 뒤로 · 앞으로 · 홈(src/app-nav.js) 확인 — 조립한 모든 앱(+ 옆 저장소 content-plan)을 머리 없는 Chrome 으로 연다.
   서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/an/run.mjs   (한 가지만: node tests/an/run.mjs 3)
   (2026-12-22 동욱 「내모든앱에 뒤로가기 버튼등이 이상하고 없거나해 수정해」)
   1 폭 320 · 390(터치) · 1280 — 앱마다 이동 묶음 하나 · 뒤 · 앞 · ⌂(강의 실습은 머리줄의 ⌂) 가 화면 안에서 보이고 가운데가 눌림 · 터치 44px · 가로 넘침 없음
   2 위 안전 영역 54/34(노치 · 상태 표시줄) — 390 · 320 에서 단추가 안전 영역 아래에서 보이고 눌림(전엔 7개 앱이 위 14px 덮개 밑에 깔림)
   3 기록 없이 바로 연 화면 — 「뒤로」가 흐리지 않고: 하위 칸(#칸/…) → #칸 · 맨 위 칸 → Brainy 홈 · 홈 #today 에서만 흐림 + 알림
   4 맥 단축키 — 탭이 주소(#탭)에 남아 「뒤로」 · 「앞으로」가 탭 사이를 오가고 앱을 떠나지 않음 · #all 로 바로 열기 · / 찾기 칸에 바로 글쇠
   5 콘텐츠 기획 ⚙ 설정 창 — 뒤로(휴대폰 · 공통)가 창만 닫고 칸 · 앱은 그대로 · ✕ 로 닫으면 그 기록을 거둬 「뒤로」가 다시 창을 열지 않음 · 앞으로 → 다시 열림
   6 620px 내림(320 · 390 터치 · 1280) — 원래 단추가 화면 밖 · 위 띠 뒤면 보조 묶음(#anav-mini) 뒤 · 앞 · ⌂ 가 보이고 눌림(터치 44px) · 붙은 칸(탭 · 바닥 줄 · 고정 묶음)과 안 겹침
     · 원래 단추가 보이면 안 뜸(홈 · 강의 실습 이중 노출 없음) · 맨 위로 오면 사라지고 원래 단추가 처음 자리에서 눌림 (2026-12-22 검수 · UI·UX 기준 §3)
   7 보조 묶음 — 「뒤로」가 실제로 앞 칸으로 · 글 입력(화상 키보드) · ⚙ 설정 창이 열린 동안 숨고 닫으면 다시 뜸
   (3 에 더함) 바로 연 앱 맨 위 「뒤로」 → 홈은 바꿔 적기 — 홈에서 「뒤로」가 그 앱으로 돌아가지 않음(navigation.canGoBack false) */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "../home/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");   // brainy-today 옆 content-plan 도 같은 주소 틀로
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const BRAND = { id: "t1", name: "시험 브랜드", handle: "@test", order: 1, one: "꾸민 한 줄 소개", target: "꾸민 타깃",
  identity: { axes: ["축가", "축나"], pillars: [{ id: "A", name: "축가" }, { id: "B", name: "축나" }], needs: ["믿고 고르는 것"] },
  products: [{ name: "상품1", what: "꾸민 상품", share: 5 }], roles: [{ name: "풀링", what: "모으기" }], stages: [{ name: "궁금", what: "왜?" }],
  concepts: [{ id: "c1", title: "관찰 다큐", dir: "방향 하나", shoot: "", refs: [], on: true }], shootOnly: true,
  topicBank: [{ n: "1", topic: "꾸민 주제", pillar: "A", product: "상품1" }], sheet: "https://example.invalid/sheet",
  channels: [{ group: "참고", name: "꾸민 채널", url: "https://example.invalid/c" }], profileAt: iso(-86400000) };
const CT_SEED = { "ct.data/t1": BRAND, "ct.data/t2": Object.assign({}, BRAND, { id: "t2", name: "둘째 브랜드", order: 2 }) };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch({ width: 390, height: 844 });
const P = await openPage(chrome.port);
let logs = [];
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
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w, safe) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: w < 700 ? 844 : 900, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
  await P.send("Emulation.setSafeAreaInsetsOverride", { insets: safe ? { top: 54, bottom: 34, left: 0, right: 0 } : { top: 0, bottom: 0, left: 0, right: 0 } });
}
const url = (app, h = "") => (app === "content-plan" ? "/content-plan/index.html?b=t1" : `/brainy-today/${app}/index.html` + (app === "pw" ? "?solo=1" : "")) + h;   /* 작업실은 이제 홈 「🛠 작업실」 탭 안에서 연다 — 혼자 여는 화면 점검은 ?solo=1 (src/pw-embed.js) */
const seedOf = app => app === "home" ? HOME_SEED : app === "content-plan" ? CT_SEED : {};
/* fresh: 기록을 지워 「바로 연 화면」(홈 화면 아이콘 · 새 창)처럼 */
async function open(app, w, { safe = false, hash = "", fresh = false } = {}) {
  await size(w, safe);
  await P.send("Page.navigate", { url: BASE + (app === "content-plan" ? "/content-plan/version.txt" : `/brainy-today/${app}/version.txt`) }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seedOf(app)))}); localStorage.setItem("ct.tab", '"brand"'); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + url(app, hash) });
  await waitFor(`document.readyState === "complete" && document.querySelector(".anav [data-anav-go]")`, 12000, app + " 열림");
  if (safe) await P.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 54, bottom: 34, left: 0, right: 0 } });   /* ego lite 는 새 화면으로 가면 이 값을 잊는다 */
  await sleep(900);
  if (fresh) { await P.send("Page.resetNavigationHistory"); await ev(`window.ANAV && window.ANAV.mount(), 1`); await sleep(150); }
}
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const noErrors = what => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, what + " 콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const APPS = ["home", "shortcuts", "vocab", "palace", "course", "ad", "pw", "ads", "hub", "cw", "pose", "vocal", "bigrock", "notes", "content-plan"];
/* 이동 단추 셋(강의 실습은 머리줄 ⌂)의 자리 · 눌림 */
const NAV = `(() => {
  const W = innerWidth, out = { n: document.querySelectorAll(".anav").length, sw: document.documentElement.scrollWidth, W, b: {} };
  const one = (k, el) => { if (!el) return; const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
    out.b[k] = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), hit: !!(hit && el.contains(hit)), by: hit && !el.contains(hit) ? hit.tagName + "#" + hit.id + "." + String(hit.className).slice(0, 30) : "" }; };
  one("back", document.querySelector('.anav [data-anav-go="back"]')); one("fwd", document.querySelector('.anav [data-anav-go="fwd"]'));
  one("home", document.querySelector('.anav [data-anav-go="home"]') || document.querySelector('header .hd a[href="../home/"]'));
  return out;
})()`;
function checkNav(m, app, w, minTop = 0) {
  ok(m.n === 1, `${app}@${w} 이동 묶음 ${m.n}개(하나여야)`);
  ok(m.sw <= m.W + 1, `${app}@${w} 가로 넘침 ${m.sw} > ${m.W}`);
  for (const k of ["back", "fwd", "home"]) {
    const b = m.b[k]; ok(b, `${app}@${w} ${k} 단추 없음`);
    ok(b.x >= 0 && b.right <= m.W && b.y >= minTop, `${app}@${w} ${k} 단추가 화면 밖 · 안전 영역 안 ${JSON.stringify(b)} (위 ${minTop} 아래여야)`);
    ok(b.hit, `${app}@${w} ${k} 단추 가운데를 다른 것이 덮음: ${b.by} ${JSON.stringify(b)}`);
    if (w < 700 && k !== "home") ok(b.h >= 44, `${app}@${w} 터치 ${k} ${b.h}px`);
  }
}

await test(1, "폭 320 · 390 터치 · 1280 — 모든 앱 이동 묶음 하나 · 뒤 · 앞 · ⌂ 보이고 눌림 · 가로 넘침 없음", async () => {
  const bad = [];
  for (const w of [320, 390, 1280]) for (const app of APPS) {
    try { await open(app, w); await ev(`window.scrollTo(0, 0), 1`); await sleep(200); checkNav(await ev(NAV), app, w); noErrors(app); } catch (e) { bad.push(e.message); }
  }
  ok(!bad.length, bad.join("\n    "));
});

await test(2, "위 안전 영역 54/34 — 390 · 320 에서 모든 앱 이동 단추가 안전 영역 아래에서 보이고 눌림", async () => {
  const bad = [];
  for (const w of [390, 320]) for (const app of APPS) {
    try { await open(app, w, { safe: true }); await ev(`window.scrollTo(0, 0), 1`); await sleep(300); checkNav(await ev(NAV), app, w + " 안전 영역", 54); } catch (e) { bad.push(e.message); }
  }
  ok(!bad.length, bad.join("\n    "));
});

const backState = `(() => { const b = document.querySelector('.anav [data-anav-go="back"]'); return { dis: b && b.getAttribute("aria-disabled"), can: window.navigation ? navigation.canGoBack : null, hash: location.hash, path: location.pathname }; })()`;
const clickBack = `(() => { const b = document.querySelector('.anav [data-anav-go="back"]'); b.click(); return 1; })()`;
await test(3, "바로 연 화면 — 뒤로가 흐리지 않고 하위 칸 → 윗 칸 · 맨 위 → Brainy 홈 · 홈 #today 에서만 흐림 + 알림", async () => {
  /* 홈 하위 칸 #today/confirm → #today (기록 늘리지 않음) */
  await open("home", 390, { hash: "#today/confirm", fresh: true });
  let s = await ev(backState); ok(s.can === false, "시험 준비: 기록이 지워지지 않음 " + JSON.stringify(s)); ok(s.dis === "false", "홈 #today/confirm 바로 열었는데 뒤로가 흐림 " + JSON.stringify(s));
  await ev(clickBack); await sleep(600);
  s = await ev(backState); ok(s.hash === "#today", "홈 하위 칸에서 뒤로 → #today 여야 — " + s.hash); ok(s.dis === "true", "홈 #today(기록 없음)에선 뒤로가 흐려야 " + JSON.stringify(s));
  await ev(clickBack); await sleep(300);
  ok(/홈 첫 화면/.test(await ev(`(document.getElementById("anav-tip") || {}).textContent || ""`)), "홈 첫 화면에서 뒤로 — 알림이 없음");
  ok(await ev(`location.pathname`) === "/brainy-today/home/index.html", "홈 첫 화면에서 뒤로가 다른 곳으로 감");
  /* 앱 맨 위 → Brainy 홈 */
  for (const [app, hash] of [["shortcuts", ""], ["notes", ""], ["content-plan", "#kw"]]) {
    await open(app, 390, { hash, fresh: true });
    s = await ev(backState); ok(s.dis === "false", `${app} 바로 열었는데 뒤로가 흐림 ` + JSON.stringify(s));
    await ev(clickBack);
    await waitFor(`location.pathname.indexOf("/brainy-today/home/") === 0 && document.readyState === "complete"`, 8000, `${app} 맨 위에서 뒤로 → Brainy 홈`);
    await sleep(300);
    const left = await ev(`window.navigation ? navigation.entries().map(e => e.url).filter(u => u.indexOf("/brainy-today/home/") < 0) : []`);
    ok(!left.length, `${app} → 홈은 바꿔 적기여야(location.replace) — 홈 기록에 앱이 남아 뒤로가 다시 돎: ${left.join(" · ")}`);
  }
  /* 앱 하위 칸 → 그 앱 윗 칸 (앱 안에 머묾) */
  await open("course", 390, { hash: "#log/notes", fresh: true });
  await ev(clickBack); await sleep(600);
  s = await ev(backState); ok(s.path === "/brainy-today/course/index.html" && s.hash === "#log", "강의 실습 #log/notes 에서 뒤로 → #log 여야 — " + JSON.stringify(s));
  /* 기록이 있으면 그대로 history.back */
  await open("palace", 390);
  await ev(`location.hash = "learn", 1`); await sleep(400); await ev(`location.hash = "proj", 1`); await sleep(400);
  await ev(clickBack); await sleep(600);
  ok(await ev(`location.hash`) === "#learn", "기록이 있을 땐 앞 화면으로 — " + await ev(`location.hash`));
  noErrors("바로 연 화면");
});

await test(4, "맥 단축키 — 탭이 주소에 남아 뒤로 · 앞으로가 탭 사이를 오감 · #all 바로 열기 · / 찾기", async () => {
  await open("shortcuts", 390);
  const tabOn = `(document.querySelector('#nav [data-tab].on') || {}).getAttribute ? document.querySelector('#nav [data-tab].on').getAttribute("data-tab") : ""`;
  ok(await ev(`location.hash`) === "#reco", "처음 열면 #reco 로 바꿔 적어야 — " + await ev(`location.hash`));
  const idx = `navigation.currentEntry.index`, i0 = await ev(idx);   /* history.length 는 50 에서 멈춰 쓰지 않는다 */
  for (const t of ["now", "field", "all"]) { await ev(`document.querySelector('#nav [data-tab="${t}"]').click(), 1`); await sleep(300); ok(await ev(`location.hash`) === "#" + t && await ev(tabOn) === t, `${t} 탭 → 주소 · 탭 ${await ev("location.hash")} ${await ev(tabOn)}`); }
  ok((await ev(idx)) === i0 + 3, "탭 셋을 눌렀으면 기록 셋이 쌓여야 — " + (await ev(idx) - i0));
  await ev(clickBack); await sleep(500); ok(await ev(`location.hash`) === "#field" && await ev(tabOn) === "field", "뒤로 → 분야 탭이어야 — " + await ev(tabOn));
  await ev(clickBack); await sleep(500); ok(await ev(`location.hash`) === "#now" && await ev(tabOn) === "now", "뒤로 → 지금 탭이어야 — " + await ev(tabOn));
  await ev(`document.querySelector('.anav [data-anav-go="fwd"]').click(), 1`); await sleep(500); ok(await ev(tabOn) === "field", "앞으로 → 분야 탭이어야 — " + await ev(tabOn));
  ok(await ev(`location.pathname`) === "/brainy-today/shortcuts/index.html", "탭 사이 뒤로 · 앞으로가 앱을 떠남");
  /* 바로 열기 + / 찾기 */
  await open("shortcuts", 390, { hash: "#all" });
  ok(await ev(tabOn) === "all", "#all 로 열면 전체 탭 — " + await ev(tabOn));
  await ev(`document.querySelector('#nav [data-tab="now"]').click(), 1`); await sleep(300);
  await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "/", code: "Slash", text: "/" }); await P.send("Input.dispatchKeyEvent", { type: "keyUp", key: "/", code: "Slash" }); await sleep(300);
  ok(await ev(tabOn) === "all" && await ev(`location.hash`) === "#all" && await ev(`document.activeElement && document.activeElement.id`) === "q", "/ → 전체 탭 + 찾기 칸에 글쇠 " + await ev(`document.activeElement && document.activeElement.id`));
  noErrors("맥 단축키");
});

await test(5, "콘텐츠 기획 ⚙ 설정 창 — 뒤로가 창만 닫고 칸 · 앱 그대로 · ✕ 뒤 뒤로가 창을 다시 열지 않음 · 앞으로 → 다시 열림", async () => {
  await open("content-plan", 390, { hash: "#kw" });
  await ev(`document.querySelector('.anav [data-anav-go]') && 1`);
  const setOpen = `document.documentElement.classList.contains("setm-open")`;
  const openSet = `(() => { const b = [...document.querySelectorAll("button")].find(b => /⚙\\s*설정/.test(b.textContent)); b.click(); return 1; })()`;
  await ev(openSet); await sleep(400); ok(await ev(setOpen), "⚙ 설정을 눌렀는데 창이 안 열림");
  await ev(`history.back(), 1`); await sleep(600);
  ok(!(await ev(setOpen)), "뒤로 했는데 설정 창이 그대로");
  ok(await ev(`location.pathname`) === "/content-plan/index.html" && await ev(`location.hash`) === "#kw", "뒤로가 칸 · 앱을 떠남 — " + await ev(`location.href`));
  await ev(`history.forward(), 1`); await sleep(600); ok(await ev(setOpen), "앞으로 했는데 설정 창이 다시 안 열림");
  /* ✕ 로 닫기 → 그 기록을 거둠 — 공통 「뒤로」가 창을 다시 열지 않고 앞 칸으로 */
  const x = await ev(`(() => { const b = document.querySelector('.setm-x'); if (!b) return ""; b.click(); return b.outerHTML.slice(0, 80); })()`);
  ok(x, "설정 창 ✕ 단추를 못 찾음");
  await sleep(600); ok(!(await ev(setOpen)), "✕ 로 안 닫힘");
  ok(await ev(`location.hash`) === "#kw", "✕ 뒤 칸이 바뀜 — " + await ev(`location.hash`));
  /* Esc 로 닫기도 같은 길 */
  await ev(openSet); await sleep(400); ok(await ev(setOpen), "다시 열기 실패");
  await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" }); await sleep(600);
  ok(!(await ev(setOpen)), "Esc 로 안 닫힘");
  ok(!(await ev(`history.state && history.state.ctSet`)), "닫은 뒤에도 설정 기록이 남음");
  noErrors("콘텐츠 기획 설정 창");
});

/* 보조 이동 묶음 · 원래 묶음의 자리 · 눌림 · 겹침 */
const PAD = `(() => { if (document.getElementById("__pad")) return 1; const d = document.createElement("div"); d.id = "__pad"; d.style.height = "2400px"; /* 내 노트함의 폰 목록에서는 main#read가 숨겨져 있다. */ const target = [...document.querySelectorAll("main, .wrap")].find(el => el.getClientRects().length); (target || document.body).appendChild(d); return 1; })()`;
const MINI = `(() => {
  const W = innerWidth, H = innerHeight, m = document.getElementById("anav-mini");
  const on = !!(m && m.classList.contains("on") && getComputedStyle(m).visibility === "visible");
  const use = el => { if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width || !r.height) return { ok: false, why: "크기 0" };
    const x = r.left + r.width / 2, y = r.top + r.height / 2, inV = x >= 0 && x <= W && y >= 0 && y <= H, hit = inV ? document.elementFromPoint(x, y) : null;
    return { ok: inV && !!(hit && el.contains(hit)) && r.left >= 0 && r.right <= W + 0.5 && r.top >= 0 && r.bottom <= H + 0.5, x: Math.round(r.left), y: Math.round(r.top), h: Math.round(r.height),
      by: hit && !el.contains(hit) ? hit.tagName + "#" + hit.id + "." + String(hit.className).slice(0, 30) : "" }; };
  const g = document.querySelector(".anav");
  const orig = { back: use(g && g.querySelector('[data-anav-go="back"]')), fwd: use(g && g.querySelector('[data-anav-go="fwd"]')), home: use(document.querySelector('.anav [data-anav-go="home"]') || document.querySelector('header .hd a[href="../home/"]')) };
  const mini = m ? { back: use(m.querySelector('[data-anav-go="back"]')), fwd: use(m.querySelector('[data-anav-go="fwd"]')), home: use(m.querySelector('[data-anav-go="home"]')) } : null;
  const over = [];
  if (on) { const mr = m.getBoundingClientRect();
    document.querySelectorAll("body *").forEach(e => { if (m.contains(e) || e.contains(m)) return; const cs = getComputedStyle(e);
      if (cs.position !== "fixed" && !(cs.position === "sticky" && (cs.bottom !== "auto" || e.getBoundingClientRect().height > H * .4))) return;
      if (!e.getClientRects().length || cs.visibility === "hidden" || +cs.opacity === 0 || cs.pointerEvents === "none" || /toast|tip/i.test(e.id + " " + String(e.className))) return;
      const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      if (r.left < mr.right && r.right > mr.left && r.top < mr.bottom && r.bottom > mr.top) over.push(e.tagName + "#" + e.id + "." + String(e.className).slice(0, 20) + " " + Math.round(r.top) + "→" + Math.round(r.bottom)); }); }
  return { on, orig, mini, over, y: Math.round(scrollY) };
})()`;
const allOk = o => !!o && ["back", "fwd", "home"].every(k => o[k] && o[k].ok);
const STUCK = ["home", "course"];   /* 이동 줄이 늘 붙어 있는 앱 — 보조 묶음이 뜨면 이중 노출 */
await test(6, "620px 내림 — 원래 단추가 사라지면 보조 묶음 뒤 · 앞 · ⌂ 보이고 눌림 · 안 겹침 · 원래가 보이면 안 뜸 · 맨 위로 오면 원래 자리", async () => {
  const bad = [];
  for (const w of [320, 390, 1280]) for (const app of APPS) {
    const at = `${app}@${w}`;
    try {
      await open(app, w); await ev(PAD); await ev(`window.scrollTo(0, 0), 1`); await sleep(300);
      const t0 = await ev(MINI);
      ok(!t0.on, `${at} 맨 위인데 보조 묶음이 떠 있음 ` + JSON.stringify(t0.orig));
      ok(allOk(t0.orig), `${at} 맨 위 원래 단추가 안 눌림 ` + JSON.stringify(t0.orig));
      await ev(`window.scrollTo(0, 620), 1`); await sleep(500);
      const d = await ev(MINI);
      ok(d.y >= 600, `${at} 620 까지 안 내려감(${d.y})`);
      if (allOk(d.orig)) ok(!d.on, `${at} 원래 단추가 보이고 눌리는데 보조 묶음도 뜸(이중 노출) ` + JSON.stringify(d.orig));
      else {
        ok(d.on, `${at} 원래 단추가 화면 밖 · 가려졌는데 보조 묶음이 없음 ` + JSON.stringify(d.orig));
        ok(allOk(d.mini), `${at} 보조 묶음 단추가 안 보이거나 가려짐 ` + JSON.stringify(d.mini));
        if (w < 700) for (const k of ["back", "fwd", "home"]) ok(d.mini[k].h >= 44, `${at} 보조 ${k} ${d.mini[k].h}px (터치 44 이상)`);
        ok(!d.over.length, `${at} 보조 묶음이 붙은 칸과 겹침: ${d.over.join(" · ")}`);
      }
      if (STUCK.includes(app)) ok(!d.on, `${at} 이동 줄이 붙어 있는 앱인데 보조 묶음이 뜸`);
      await ev(`window.scrollTo(0, 0), 1`); await sleep(500);
      const u = await ev(MINI);
      ok(!u.on, `${at} 맨 위로 돌아왔는데 보조 묶음이 남음`);
      ok(allOk(u.orig), `${at} 맨 위로 돌아온 원래 단추가 안 눌림 ` + JSON.stringify(u.orig));
      ok(Math.abs(u.orig.back.y - t0.orig.back.y) <= 2 && Math.abs(u.orig.back.x - t0.orig.back.x) <= 2, `${at} 원래 단추가 처음 자리가 아님 ${JSON.stringify([t0.orig.back, u.orig.back])}`);
      noErrors(at);
    } catch (e) { bad.push(e.message); }
  }
  ok(!bad.length, bad.join("\n    "));
});

await test(7, "보조 묶음 — 뒤로가 앞 칸으로 · 글 입력 · ⚙ 설정 창 동안 숨고 닫으면 다시 뜸", async () => {
  const miniOn = `(() => { const m = document.getElementById("anav-mini"); return !!(m && m.classList.contains("on")); })()`;
  /* 뒤로 — 기록이 있으면 그대로 history.back */
  await open("palace", 390); await ev(PAD);
  await ev(`location.hash = "learn", 1`); await sleep(400); await ev(`location.hash = "proj", 1`); await sleep(400);
  await ev(PAD); await ev(`window.scrollTo(0, 620), 1`); await sleep(500);
  if (await ev(miniOn)) {
    await ev(`document.querySelector('#anav-mini [data-anav-go="back"]').click(), 1`); await sleep(600);
    ok(await ev(`location.hash`) === "#learn", "보조 묶음 「뒤로」 → 앞 칸(#learn)이어야 — " + await ev(`location.hash`));
  } else ok(await ev(`(() => { const b = document.querySelector('.anav [data-anav-go="back"]').getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; })()`), "궁전 620: 원래 단추도 안 보이는데 보조 묶음도 없음");
  /* 글 입력 · 설정 창 */
  await open("content-plan", 390, { hash: "#kw" }); await ev(PAD);
  await ev(`window.scrollTo(0, 620), 1`); await sleep(500);
  ok(await ev(miniOn), "콘텐츠 기획 620: 보조 묶음이 떠야 " + JSON.stringify((await ev(MINI)).orig));
  await ev(`(() => { const i = document.createElement("input"); i.id = "__in"; i.style.cssText = "position:fixed;top:300px;left:20px;width:200px;height:40px;z-index:5"; document.body.appendChild(i); i.focus(); return 1; })()`); await sleep(300);
  ok(!(await ev(miniOn)), "글 입력 중(폰 화상 키보드)인데 보조 묶음이 떠 있음");
  await ev(`document.getElementById("__in").blur(), document.getElementById("__in").remove(), 1`); await sleep(300);
  ok(await ev(miniOn), "입력을 마쳤는데 보조 묶음이 다시 안 뜸");
  await ev(`(() => { const b = [...document.querySelectorAll("button")].find(b => /⚙\\s*설정/.test(b.textContent)); b.click(); return 1; })()`); await sleep(500);
  ok(await ev(`document.documentElement.classList.contains("setm-open")`), "⚙ 설정 창이 안 열림");
  ok(!(await ev(miniOn)), "⚙ 설정 창이 열렸는데 보조 묶음이 떠 있음");
  await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" }); await sleep(600);
  ok(!(await ev(`document.documentElement.classList.contains("setm-open")`)), "Esc 로 설정 창이 안 닫힘");
  await ev(`window.scrollTo(0, 620), 1`); await sleep(500);
  ok(await ev(miniOn), "설정 창을 닫았는데 보조 묶음이 다시 안 뜸");
  noErrors("보조 묶음");
});

chrome.close(); server.close();
const fail = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - fail.length}/${results.length} 통과`);
process.exit(fail.length ? 1 : 0);
