#!/usr/bin/env node
/* 폰 화면 맞춤(src/phone-fit.js · phone-fit.css) 확인 — 조립한 모든 앱(+ 옆 저장소 content-plan)을 머리 없는 Chrome 으로 390×844 터치 · 1280 에서 연다.
   서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/mb/run.mjs   (한 앱만: node tests/mb/run.mjs vocab)
   (2026-12-18 동욱 「앱으로 볼 때 내용이 너무 좁게 보여서 안 보여 · 모든 앱」 — 폰에서 머리말이 150~360px 를 붙들고, 콘텐츠 기획 「다음 n/8」 줄이 아래 270px 를 덮던 것)
   폰 390 — 앱마다: 1 내리면 위에 붙는 칸 ≤ 120px(UI·UX 기준 §2 「56px 한 줄 + 고르기 줄 하나」) 2 남긴 고르기 줄이 오른쪽 위 묶음에 안 가림 3 가로 넘침 없음
     4 조금 내리면 위 띠가 바로 깔림(밑으로 간 단추는 안 눌림) · 맨 위로 오면 머리말 전체가 그대로 · 공통 이동(뒤 · 앞 · ⌂) 단추가 가리지 않고 눌림 5 양옆 여백 12px(홈 제외)
   콘텐츠 기획(자료 넣음) — 6 「다음 n/8」 줄 ≤ 80px(12-19 91 → 80 이하) · ⓘ 로 설명 펼침/접힘 · 다시 그려도 그대로 7 붙은 탭을 누르면 그 탭으로 8 1280 은 그대로(접힘 · 여백 · ⓘ 없음)
   9 폰 → 1280 으로 넓히면 손댄 것이 모두 풀림 10 안전 영역 54/34 · 붙은 채 안전 영역 · 폭 · 늦게 뜬 묶음 단추 → 탭이 묶음 바로 밑 11 320 한눈에 흐름 2열 · 다음 단계 단추 글 안 잘림
   12 가만히 있을 때 <html> class 를 다시 쓰지 않음(390 · 1280) — 감시끼리 서로 불러 헛도는 것(2026-12-27)
   mk(옛 마케팅 현황)는 콘텐츠 관제(cw)로 넘김만 본다 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED as HOME_SEED } from "../home/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");   // brainy-today 옆 content-plan 도 같은 주소 틀(/brainy-today/… · /content-plan/)로
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "", SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const BRAND = { id: "t1", name: "시험 브랜드", handle: "@test", order: 1, one: "꾸민 한 줄 소개", target: "꾸민 타깃",
  identity: { axes: ["축가", "축나"], pillars: [{ id: "A", name: "축가" }, { id: "B", name: "축나" }], needs: ["믿고 고르는 것"] },
  products: [{ name: "상품1", what: "꾸민 상품", share: 5 }], roles: [{ name: "풀링", what: "모으기" }], stages: [{ name: "궁금", what: "왜?" }],
  concepts: [{ id: "c1", title: "관찰 다큐", dir: "방향 하나", shoot: "", refs: [], on: true }], shootOnly: true,
  topicBank: [{ n: "1", topic: "꾸민 주제", pillar: "A", product: "상품1" }], sheet: "https://example.invalid/sheet",
  channels: [{ group: "참고", name: "꾸민 채널", url: "https://example.invalid/c" }], profileAt: iso(-86400000) };
const BRAND2 = Object.assign({}, BRAND, { id: "t2", name: "둘째 브랜드 이름이 조금 긴 것", order: 2 });
const KW = { updatedAt: iso(-3600000), seeds: [{ word: "가단어", at: iso(-3600000) }, { word: "판단어", at: iso(-3600000) }],
  items: Array.from({ length: 30 }, (_, i) => ({ kw: "연관 검색어 " + (i + 1), kind: i % 2 ? "상품" : "정체성", product: "상품1", total: 900 - i * 10, seed: [i % 2 ? "판단어" : "가단어"], comp: "중간" })) };
const SET = { seeds: [{ kind: "정체성", word: "가단어", axis: "축가" }, { kind: "상품", word: "판단어", product: "상품1" }], pin: { "연관 검색어 1": 1, "연관 검색어 2": 1, "연관 검색어 3": 1 }, updatedAt: iso(-3600000) };
const CT_SEED = { "ct.data/t1": BRAND, "ct.data/t2": BRAND2, "ct.data/t1.kw": KW, "ct.set/t1": SET };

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
async function size(w) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: w < 700 ? 844 : 900, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
const url = app => app === "content-plan" ? "/content-plan/index.html?b=t1" : `/brainy-today/${app}/index.html` + (app === "pw" ? "?solo=1" : "");   /* 작업실은 이제 홈 「🛠 작업실」 탭 안에서 연다 — 혼자 여는 화면 점검은 ?solo=1 (src/pw-embed.js) */
async function open(app, w, seed) {
  await size(w);
  await P.send("Page.navigate", { url: BASE + (app === "content-plan" ? "/content-plan/version.txt" : `/brainy-today/${app}/version.txt`) }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed || {}))}); localStorage.setItem("ct.tab", '"brand"'); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + url(app) });
  await waitFor(`window.PFIT && document.readyState === "complete" && document.querySelector("#bc-top, #hm-top, #bc-fab, .anav")`, 12000, app + " 열림");
  if (app === "content-plan") await waitFor(`document.querySelector("#view .card") && document.querySelector("#view .nbar")`, 10000, "콘텐츠 기획 자료 · 다음 단계 줄");
  await sleep(700);
  /* 내릴 거리 — 자료가 적은 앱도 붙는 자리를 볼 수 있게 맨 아래에 빈 칸 */
  await ev(`(() => { const d = document.createElement("div"); d.id = "__pad"; d.style.height = "2400px"; (document.querySelector("main") || document.querySelector(".wrap") || document.body).appendChild(d); return 1; })()`);
}
/* 위 · 아래에 붙는 칸(fixed · sticky)의 실제 자리 */
const PINS = `(() => {
  const H = innerHeight, out = [];
  document.querySelectorAll("body *").forEach(e => {
    const cs = getComputedStyle(e); if (cs.position !== "fixed" && cs.position !== "sticky") return;
    if (!e.getClientRects().length || cs.visibility === "hidden" || +cs.opacity === 0 || e.id === "anav-tip" || e.id === "bsync-tip" || e.id === "toast") return;
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const p = getComputedStyle(a).position; if (p === "fixed" || p === "sticky") return; }
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= H) return;
    out.push({ s: e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\\s+/)[0] : ""), t: r.top, b: r.bottom });
  });
  const top = Math.max(0, ...out.filter(o => o.t < H * .45).map(o => o.b));
  const bot = H - Math.min(H, ...out.filter(o => o.b > H * .55 && o.t > H * .3).map(o => o.t));
  return { top: Math.round(top), bot: Math.round(bot), sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth, els: out.map(o => o.s + " " + Math.round(o.t) + "→" + Math.round(o.b)) };
})()`;
/* 가만히 있을 때 <html> class 를 몇 번 다시 쓰나 — phone-fit 과 app-nav 의 감시가 서로를 부르면 화면마다(초당 45~60번) 돈다 (2026-12-27 맥 CPU).
   <html> 에 class 가 하나라도 있어야 드러나므로 시험용 이름을 하나 붙이고, 0.6초 가라앉힌 뒤 1초 센다 */
const IDLE = `new Promise(done => { const R = document.documentElement; R.classList.add("__idle"); setTimeout(() => { let n = 0; const mo = new MutationObserver(L => { n += L.length; }); mo.observe(R, { attributes: true, attributeFilter: ["class"] }); setTimeout(() => { mo.disconnect(); R.classList.remove("__idle"); done(n); }, 1000); }, 600); })`;
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const s = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(s.data, "base64")); }
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };

/* mk(마케팅 현황)는 콘텐츠 관제(cw)로 합쳐 옛 주소가 넘기기만 한다(2026-12-18) — 폰 맞춤은 cw 로 보고, mk 는 넘김만 따로 본다 */
const APPS = ["home", "shortcuts", "vocab", "palace", "course", "ad", "pw", "ads", "hub", "cw", "pose", "bigrock", "content-plan"].filter(a => !ONLY || ONLY.split(",").includes(a));
if (!ONLY || ONLY.split(",").includes("mk")) await test("mk 옛 주소 390 → 콘텐츠 관제(cw)로 넘김 · 해시 유지 · 폰 맞춤", async () => {
  await size(390);
  await P.send("Page.navigate", { url: BASE + "/brainy-today/mk/index.html#works" });
  await waitFor(`location.pathname.indexOf("/brainy-today/cw/") === 0 && window.PFIT && document.readyState === "complete"`, 12000, "mk → cw 넘김");
  ok(await ev(`location.hash === "#works"`), "옛 해시(#works)가 유지돼야 — " + await ev(`location.hash`));
});
for (const app of APPS) {
  await test(`${app} 390 — 붙는 칸 · 가림 · 여백 · 맨 위 복귀`, async () => {
    await open(app, 390, app === "home" ? HOME_SEED : app === "content-plan" ? CT_SEED : {});
    await ev(`window.scrollTo(0, 900), 1`); await sleep(450);
    const m = await ev(PINS);
    await shot(app + "-390-down");
    ok(m.top <= 120, `내리면 위에 붙는 칸 ${m.top}px (120 이하여야) — ${m.els.join(" · ")}`);
    ok(m.sw <= m.W + 1, `가로 넘침 ${m.sw} > ${m.W}`);
    const k = await ev(`(() => {   /* 남긴 고르기 줄이 오른쪽 위 묶음 아래에서 시작 · 붙은 동안 띠가 묶음 뒤를 가림 */
      const st = window.PFIT.state(), h = document.querySelector(".pf-hdr"); if (!st || !h) return { none: true };
      const band = [...document.querySelectorAll("#bc-top > *, #hm-top > *")].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().bottom);
      return { keepTop: h.getBoundingClientRect().top + st.keep, band: Math.max(0, ...band), stuck: document.documentElement.classList.contains("pf-stuck") };
    })()`);
    if (!k.none) { ok(k.stuck, "내렸는데 붙은 표시(pf-stuck)가 없음"); ok(k.keepTop >= k.band - 1, `남긴 줄 위 ${Math.round(k.keepTop)} 이 묶음 아래 ${Math.round(k.band)} 보다 위 — 가림`); }
    const gut = await ev(`[parseFloat(getComputedStyle(document.body).paddingLeft), document.documentElement.classList.contains("pf-gut")]`);
    if (app !== "home" && gut[1]) ok(gut[0] === 12, "몸 양옆 여백 " + gut[0]);
    if (app === "home") ok(!gut[1], "홈은 여백을 건드리지 않음");
    /* 조금만 내렸을 때(머리말이 올라가는 중) — 위 띠가 바로 깔려, 묶음 밑을 지나가는 이동 단추가 반쯤 보이며 눌리지 않음 */
    await ev(`window.scrollTo(0, 40), 1`); await sleep(250);
    const sl = await ev(`(() => { const st = window.PFIT.state(); if (!st || !st.cap) return { none: true }; const cap = document.documentElement.classList.contains("pf-cap"), b = document.querySelector('.anav [data-anav-go="back"]'); if (!b) return { cap }; const r = b.getBoundingClientRect(), y = r.top + r.height / 2, hit = document.elementFromPoint(r.left + r.width / 2, y); return { cap, y: Math.round(y), capB: st.cap, under: y < st.cap, mine: !!(hit && b.contains(hit)) }; })()`);
    if (!sl.none) { ok(sl.cap, "조금 내렸는데 위 띠(pf-cap)가 없음"); if (sl.under) ok(!sl.mine, "위 띠 밑으로 올라간 「뒤로」가 아직 눌림 " + JSON.stringify(sl)); else if (sl.y !== undefined) ok(sl.mine, "보이는 「뒤로」가 가려짐 " + JSON.stringify(sl)); }
    await ev(`window.scrollTo(0, 0), 1`); await sleep(450);
    await shot(app + "-390-top");
    const h0 = await ev(`(() => { const h = document.querySelector(".pf-hdr"); return h ? Math.round(h.getBoundingClientRect().top) : 0; })()`);
    ok(h0 >= 0, `맨 위로 돌아오면 머리말 전체가 보여야 — 머리말 위 ${h0}px`);
    ok(!(await ev(`document.documentElement.classList.contains("pf-stuck")`)), "맨 위인데 붙은 표시가 남음");
    const nav = await ev(`(() => { const b = document.querySelector('.anav [data-anav-go="back"]'); if (!b) return { none: true }; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y); return { y: Math.round(r.top), h: Math.round(r.height), mine: !!(hit && b.contains(hit)), by: hit ? hit.tagName + "#" + hit.id + "." + hit.className : "" }; })()`);
    if (!nav.none) { ok(nav.mine, `「뒤로」 단추 가운데를 다른 것이 덮음: ${nav.by}`); ok(nav.h >= 44, "터치 「뒤로」 " + nav.h + "px"); }
    const idle = await ev(IDLE); ok(idle <= 5, `가만히 있는데 1초에 ${idle}번 class 를 다시 씀 — 헛돌기`);
    noErrors();
  });
  await test(`${app} 1280 — 가만히 있을 때 헛돌지 않음`, async () => {
    await open(app, 1280, app === "home" ? HOME_SEED : app === "content-plan" ? CT_SEED : {});
    const idle = await ev(IDLE); ok(idle <= 5, `가만히 있는데 1초에 ${idle}번 class 를 다시 씀 — 헛돌기`);
    noErrors();
  });
}

if (APPS.includes("content-plan")) {
  await test("content-plan 390 — 「다음 n/8」 줄 얇게 · ⓘ 설명 펼침 · 다시 그려도 그대로 · 붙은 탭 누르기", async () => {
    await open("content-plan", 390, CT_SEED);
    const nb = await ev(`(() => { const n = document.querySelector("#view .nbar"), d = n.querySelector(".nbar-d"), m = n.querySelector(".nbar-more"); return { h: Math.round(n.getBoundingClientRect().height), d: getComputedStyle(d).display, m: !!m && getComputedStyle(m).display !== "none", mh: m ? Math.round(m.getBoundingClientRect().height) : 0, n: (n.querySelector(".nbar-n") || {}).textContent || "" }; })()`);
    ok(/다음 \d\/\d|자동 진행/.test(nb.n), "다음 단계 줄 글 " + nb.n);
    ok(nb.h <= 80, `다음 단계 줄 높이 ${nb.h}px (80 이하)`);
    ok(nb.d === "none" && nb.m && nb.mh >= 44, "폰: 설명 접힘 · ⓘ 44px " + JSON.stringify(nb));
    await ev(`document.querySelector("#view .nbar-more").click(), 1`); await sleep(150);
    const o = await ev(`(() => { const n = document.querySelector("#view .nbar"); return { open: n.classList.contains("open"), d: getComputedStyle(n.querySelector(".nbar-d")).display, ex: n.querySelector(".nbar-more").getAttribute("aria-expanded"), nbh: getComputedStyle(document.documentElement).getPropertyValue("--nbh"), h: Math.round(n.offsetHeight) }; })()`);
    ok(o.open && o.d !== "none" && o.ex === "true", "ⓘ 누르면 설명이 펼쳐져야 " + JSON.stringify(o));
    ok(parseInt(o.nbh) === o.h + 12, "알림 자리(--nbh)도 펼친 높이를 따라감 " + JSON.stringify(o));
    await ev(`render(), 1`); await sleep(150);
    ok(await ev(`document.querySelector("#view .nbar").classList.contains("open") && document.querySelector("#view .nbar-more").getAttribute("aria-expanded") === "true"`), "다시 그려도 펼침이 남아야");
    await ev(`document.querySelector("#view .nbar-more").click(), 1`); await sleep(100);
    ok(await ev(`!document.querySelector("#view .nbar").classList.contains("open")`), "다시 누르면 접혀야");
    await ev(`window.scrollTo(0, 700), 1`); await sleep(400);
    await shot("content-plan-390-nbar");
    const before = await ev(`document.querySelector("#nav button.on").textContent`);
    const tb = await ev(`(() => { const b = document.querySelectorAll("#nav button")[1], r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { top: Math.round(r.top), mine: !!(hit && b.contains(hit)) }; })()`);
    ok(tb.top >= 52 && tb.top < 110 && tb.mine, "내린 뒤에도 탭이 묶음 아래에 보이고 눌림 " + JSON.stringify(tb));
    await ev(`document.querySelectorAll("#nav button")[1].click(), 1`); await sleep(400);
    const after = await ev(`document.querySelector("#nav button.on").textContent`);
    ok(before !== after && /키워드/.test(after), `탭 이동 ${before} → ${after}`);
    noErrors();
  });

  /* 부모 검수(2026-12-18) — 안전 영역 위 54 · 아래 34(아이폰 앱 창)에서 붙은 탭이 오른쪽 위 묶음(y62~106)과 완전히 겹치던 것.
     붙은 채로 안전 영역 · 폭이 바뀌거나 묶음에 단추가 늦게 붙어도 탭이 묶음 바로 밑으로 다시 붙어야 */
  await test("content-plan 390 안전 영역 54/34 — 붙은 탭이 묶음 밑 · 붙은 채 안전 영역 · 폭 · 늦게 뜬 단추 다시 잼", async () => {
    const SAFE = ins => P.send("Emulation.setSafeAreaInsetsOverride", { insets: ins });
    const TABS = `(() => { const band = [...document.querySelectorAll("#bc-top > *, #hm-top > *")].filter(e => e.getClientRects().length && !e.hidden).map(e => e.getBoundingClientRect().bottom), b = document.querySelectorAll("#nav button")[1], r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { top: Math.round(r.top), band: Math.round(Math.max(0, ...band)), mine: !!(hit && b.contains(hit)), stuck: document.documentElement.classList.contains("pf-stuck") }; })()`;
    const chk = async (what) => { const t = await ev(TABS); ok(t.stuck, what + ": 붙은 표시가 없음 " + JSON.stringify(t)); ok(t.top >= t.band && t.top <= t.band + 12 && t.mine, what + ": 탭이 묶음 바로 밑에 보이고 눌려야 " + JSON.stringify(t)); return t; };
    try {
      await SAFE({ top: 54, bottom: 34 });
      await open("content-plan", 390, CT_SEED);
      await ev(`window.scrollTo(0, 900), 1`); await sleep(450);
      const a = await chk("안전 영역 54");
      ok(a.band >= 100, "묶음이 안전 영역 밑(y≈106)에 있어야 " + JSON.stringify(a));
      await shot("content-plan-390-safe");
      await SAFE({ top: 20, bottom: 0 }); await sleep(450);
      const b = await chk("붙은 채 안전 영역 54 → 20");
      ok(b.band < a.band, "안전 영역이 줄면 묶음도 올라감 " + JSON.stringify([a, b]));
      await P.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 780, deviceScaleFactor: 1, mobile: true }); await sleep(450);
      await chk("붙은 채 폭 390 → 360");
      await ev(`(() => { const x = document.createElement("button"); x.id = "__late"; x.textContent = "늦게 뜬 단추"; x.style.cssText = "display:block;height:64px"; document.querySelector("#bc-top").appendChild(x); return 1; })()`); await sleep(450);
      const c = await chk("붙은 채 묶음에 늦게 뜬 단추");
      ok(c.band > b.band, "늦게 뜬 단추만큼 묶음 아래가 내려가야 " + JSON.stringify([b, c]));
      await ev(`document.getElementById("__late").remove(), 1`); await sleep(450);
      await chk("늦게 뜬 단추가 사라짐");
      noErrors();
    } finally { await SAFE({}); }
  });

  /* 부모 검수(2026-12-18) — 한눈에 흐름 칸이 3열(103px)이라 글이 쪼개지고, 「다음 단계」 단추 글이 …로 잘려 무슨 단추인지 몰랐던 것(특히 320) */
  await test("content-plan 320 — 한눈에 흐름 2열 · 다음 단계 단추 글 안 잘림(…없음) · 줄 ≤ 80px", async () => {
    await open("content-plan", 320, CT_SEED);
    const STEPS = [{ n: 3, t: "키워드 고르고 콘텐츠 찾기", d: "d", act: "autosearch", btn: "🤖 Claude가 골라서 찾기", alt: ["직접 ★ 고르기", 'data-go="kw"'] },
      { n: 5, t: "찾은 콘텐츠로 추천 받기", d: "d", act: "recommend", btn: "추천 받기", alt: ["찾은 콘텐츠 보기 · ☆", 'data-go="ref|refView=search"'] },
      { n: 6, t: "찍을 주제 고르기", d: "d", act: "recgo", btn: "추천 순서대로 2편 대본까지", alt: ["직접 ＋ 고르기", 'data-go="rec"'] },
      { n: 1, t: "검색어를 뽑을 단어 넣기", d: "d", go: "brand" }];
    await ev(`(() => { window.__ns = nextStep; return 1; })()`);
    for (const x of STEPS) {
      const r = await ev(`(() => { window.nextStep = () => (${JSON.stringify(x)}); render(); const n = document.querySelector("#view .nbar"), m = n.querySelector(".nbar-more").getBoundingClientRect(), bs = [...n.querySelectorAll(".nbar-a .btn")];
        return { h: Math.round(n.getBoundingClientRect().height), cut: bs.filter(b => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 || getComputedStyle(b).textOverflow === "ellipsis" && getComputedStyle(b).whiteSpace === "nowrap").map(b => b.textContent), small: bs.filter(b => b.getBoundingClientRect().height < 44).length, mTop: Math.round(m.top - n.getBoundingClientRect().top) }; })()`);
      ok(r.h <= 80 && !r.cut.length && !r.small, `다음 ${x.n}: 줄 ${r.h}px · 잘린 단추 ${JSON.stringify(r.cut)} · 44px 밑 ${r.small}`);
      if (!x.act && x.go === "brand") ok(r.mTop < 20, "단추 없는 단계는 ⓘ 가 제목 줄에 — 빈 줄 없이 " + JSON.stringify(r));
    }
    await ev(`window.nextStep = window.__ns; document.querySelector(".subnav [data-tab=sum]").click(), 1`); await sleep(300);
    const f = await ev(`(() => { const f = document.querySelector(".flow"), bs = [...f.children]; return { cols: getComputedStyle(f).gridTemplateColumns.split(" ").length, minW: Math.round(Math.min(...bs.map(b => b.getBoundingClientRect().width))), lastFull: Math.round(bs[bs.length - 1].getBoundingClientRect().width) >= Math.round(f.getBoundingClientRect().width) - 1 }; })()`);
    ok(f.cols === 2 && f.minW >= 120 && f.lastFull, "한눈에 흐름 칸 2열 · 칸 120px 이상 · 홀수 마지막 칸은 한 줄 전체 " + JSON.stringify(f));
    await shot("content-plan-320-flow");
    noErrors();
  });

  await test("content-plan 1280 — 그대로(접힘 · 여백 · ⓘ 없음) · 폰→넓힘이면 풀림", async () => {
    await open("content-plan", 1280, CT_SEED);
    const d = await ev(`(() => { const n = document.querySelector("#view .nbar"), h = document.querySelector("header"); return { cls: document.documentElement.className, top: h.style.top, pf: h.classList.contains("pf-hdr"), desc: getComputedStyle(n.querySelector(".nbar-d")).display, more: getComputedStyle(n.querySelector(".nbar-more")).display, pad: getComputedStyle(document.body).paddingLeft }; })()`);
    ok(!/pf-/.test(d.cls) && !d.top && !d.pf, "넓은 화면은 손대지 않음 " + JSON.stringify(d));
    ok(d.desc !== "none" && d.more === "none" && d.pad === "16px", "넓은 화면 다음 단계 줄 · 여백 그대로 " + JSON.stringify(d));
    await size(390); await sleep(500);
    ok(await ev(`document.documentElement.classList.contains("pf-on") && !!document.querySelector("header.pf-hdr")`), "폰 폭으로 줄이면 접힘이 켜져야");
    await size(1280); await sleep(500);
    const u = await ev(`({ cls: document.documentElement.className, top: document.querySelector("header").style.top, pad: getComputedStyle(document.body).paddingLeft })`);
    ok(!/pf-/.test(u.cls) && !u.top && u.pad === "16px", "다시 넓히면 모두 풀려야 " + JSON.stringify(u));
    noErrors();
  });
}

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
