#!/usr/bin/env node
/* 복습 시험(체화 단어장) 회귀 확인 — 조립한 vocab/index.html 을 머리 없는 Chrome 으로 연다 (2026-12-18).
   서버(Supabase)와 맥 AI 만 가짜(tests/px/fake-supabase.js) · 꾸민 단어만 · 바깥 연결 없음 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/vo/run.mjs        (한 가지만: node tests/vo/run.mjs 3)
   검수 1 시험·검증용 가짜 단어 숨김 + 그 학습 기록 보존 · 2 「체화할 단어로 바꾸기」 없음 · 3 카드마다 다른 설명·자세히(쌓임)
        4 장면 다시 만들기(앞 장면 보존) · 5 복습 시험 뒷면에도 AI 줄 · 6 폰 390×844 화면(머리말·밑 탭·본문 폭·펼친 줄 위 빈칸)
        7 넓은 화면 · 8 강의 용어(단어장과 이어진 것) — 한 문서만, 강의 뜻 그대로 · 9 독립 강의 카드 — 장면·설명 쌓이고 새로고침 뒤에도
        10 붙여 넣기·직접 고치기·강의로 가짜 단어 안 들어옴 · 11 장면이 있는 카드의 다시 만들기 실패 · 저장 실패가 보임
        12 맥이 미리 만든 예전 v2 장면(by=batch, 비영상)도 보이고 「다시 만들기」 권함 → 다시 만들면 v3 · 앞 장면 · 설명 보존
   단어·장면은 모두 꾸민 예시다 — 실제 단어장 단어나 대화 내용을 넣지 않는다 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { writeFileSync, mkdirSync } from "node:fs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const today = new Date().toISOString().slice(0, 10);
const SEED = {
  "vo.data/main": { terms: [
    { id: "shoot-01", cat: "촬영", term: "예시 용어 A", def: "꾸민 뜻 — 단어장 쪽 뜻", ep: "01-01-01" },
    { id: "shoot-09", cat: "촬영", term: "검증용 예시 단어", def: "꾸민 뜻 — 시험용", ep: "앱 저장 검증" },
    { id: "shoot-10", cat: "촬영", term: "예시 노트", def: "꾸민 시험 단어 — 회차 칸만 검증", ep: "앱 저장 검증" },
    { id: "fmk-001", cat: "마케팅", dom: "학습 단어장", term: "예시 용어 B", def: "꾸민 뜻 — 두 줄이 넘도록 길게 적은 시험용 설명이에요. 한 줄씩 읽고 설명 전체가 보이는지 확인해요", ep: "연습", at: today, soon: true },
    ...Array.from({ length: 30 }, (_, i) => ({ id: `fmk-${String(i + 2).padStart(3, "0")}`, cat: "마케팅", dom: "학습 단어장", term: `꾸민 단어 ${i + 1}`, def: `스크롤 확인용 꾸민 뜻 ${i + 1} — 목록이 길어지도록 넣은 설명이에요`, ep: "" }))
  ], pairs: [], foreign: [] },
  "vo.data/lec": { courses: [{ id: "ex-course", name: "예시 강의", tag: "", chapters: [{ id: "ex-ch1", title: "예시 1강", part: "1부", terms: [
    { t: "예시 용어 A", d: "강의 뜻 — 강의에서 준 예시 뜻", ref: "shoot-01" },
    { t: "예시 강의 카드", d: "강의 뜻 — 단어장에 없는 독립 카드", ex: "꾸민 강의 속 쓰임" },
    { t: "검증용 강의 용어", d: "꾸민 뜻 — 들어오면 안 됨" }] }] }] },
  "progress/shoot-09": { level: 2, history: [{ at: "2026-12-13T00:00:00Z", level: 2, how: "시험" }] },
  "progress/shoot-01": { level: 3 },
  "ctx/fmk-002": { v: 2, by: "batch", scene: "맥이 만든 옛 장면 — 꾸민 장면", easy: "옛 맥 쉬움", why: "", ask: "", at: "2026-12-10T00:00:00Z", more: [{ k: "deep", how: "자세히", text: "옛 맥 설명", at: "2026-12-11T00:00:00Z" }] },
  "ctx/fmk-003": { v: 2, scene: "출처 모를 옛 v2 장면", easy: "", why: "", ask: "", at: "2026-12-01T00:00:00Z" },
  "ctx/shoot-01": { v: 2, scene: "옛 장면 — 꾸민 장면", easy: "옛 쉬움", why: "", ask: "", at: "2026-12-01T00:00:00Z", more: [{ k: "alt", how: "일상 비유", text: "옛 설명", at: "2026-12-02T00:00:00Z" }] }
};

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
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
/* 가짜 맥 AI — 설명 요청(how)엔 몇 번째 설명인지, 장면 요청엔 새 장면 */
const REPLY = `window.__AI_N = 0; window.__AI_REPLY = function (req) { window.__AI_N++; var i = String(req.input || "");
  if (i.indexOf('"how"') >= 0) return JSON.stringify(i.indexOf("자세히:") >= 0 ? { how: "자세히", text: "① 무엇\\n② 왜\\n③ 어떻게\\n④ 차이" } : { how: "구체적인 예", text: "새 다른 설명 " + window.__AI_N });
  return JSON.stringify({ scene: "새 장면 " + window.__AI_N + (i.indexOf("이미 만든 장면") >= 0 ? " (앞 장면과 다르게)" : ""), easy: "새 쉬움", why: "새 왜", ask: "새 요청" }); };`;
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; }; ${REPLY}` });
const desk = () => P.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const phone = () => P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await desk();

const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function open(hash, fresh = true) {
  /* 같은 주소에 # 만 바꾸면 새로 안 열린다 — 앱이 없는 같은 출처 파일에서 지우고, 열고 나서 다시 불러온다 */
  await P.send("Page.navigate", { url: BASE + "/vocab/version.txt" }); await sleep(200);
  if (fresh) await ev("localStorage.clear(), sessionStorage.clear(), localStorage.setItem('__ai_delay','200'), true");
  await P.send("Page.navigate", { url: BASE + "/vocab/index.html" + hash }); await sleep(300);
  await waitFor(`typeof mode !== "undefined" && mode === "db" && ctxReady && sample && ALL.length > 5`, 12000, "단어장 연결 · AI 연결");
}
const doc = (p) => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const openDetail = async (id) => {
  await ev(`location.hash = "list", true`); await sleep(150);
  await ev(`(document.querySelector('[data-listcat="all"]') || {click(){}}).click(), true`); await sleep(100);
  await ev(`document.querySelector('[data-detail="${id}"]').click(), true`);
  await waitFor(`document.querySelector("#detail") && document.querySelector("#detail h3").textContent.length`, 4000, "펼친 카드 " + id);
};
const results = [];
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };

await test(1, "시험·검증용 가짜 단어는 어느 화면에도 없고, 그 학습 기록은 남는다", async () => {
  await open("#list");
  await waitFor(`document.querySelector("#listOut .pick")`, 5000, "목록");
  for (const h of ["list", "new", "field", "home", "stage", "review"]) {
    await ev(`location.hash = "${h}", true`); await sleep(200);
    const body = await ev(`document.body.innerText`);
    ok(!/검증용/.test(body), `#${h} 에 검증용 단어가 보임`);
  }
  ok(await ev(`!BYID["shoot-09"] && !BYID["shoot-10"] && !!BYID["shoot-01"] && !!BYID["fmk-001"]`), "거르기 범위가 틀림(정상 단어까지 빠졌거나 가짜가 남음)");
  const p = await doc("progress/shoot-09"); ok(p && p.level === 2, "가짜 단어의 학습 기록이 사라짐: " + JSON.stringify(p));
  const n = await ev(`document.getElementById("sub").textContent`); ok(/학습 단어장 32개/.test(n), "단어 수 표시: " + n);
});

await test(2, "펼친 카드에 「체화할 단어로 바꾸기」가 없다", async () => {
  await open("#list");
  await openDetail("fmk-001");
  const t = await ev(`document.querySelector("#detail").innerText`);
  ok(!/체화할 단어로 바꾸기|소통용으로 바꾸기/.test(t), "바꾸기 버튼이 남아 있음");
  ok(!(await ev(`document.querySelector('#detail [data-act="core"]')`)), "core 버튼 남음");
});

await test(3, "장면이 없는 카드에도 다른 설명 · 자세히 · 장면 만들기가 있고, 받은 설명은 쌓인다", async () => {
  await open("#list");
  await openDetail("fmk-001");
  const labels = await ev(`[...document.querySelectorAll("#detail .ai-btns button")].map(b => b.textContent.trim() + (b.disabled ? "(꺼짐)" : ""))`);
  ok(JSON.stringify(labels) === JSON.stringify(["다른 방식 새로 받기", "자세히 새로 받기", "장면·맥락 만들기"]), "버튼: " + JSON.stringify(labels));
  await ev(`document.querySelector('#detail [data-ai="alt"]').click(), true`);
  await waitFor(`document.querySelector("#detail .ai-fold")`, 6000, "다른 설명");
  ok(await ev(`document.querySelector("#detail .ai-fold").open`) === true, "새로 받은 답이 자동으로 펼쳐지지 않음");
  let c = await doc("ctx/fmk-001"); ok(c && c.more && c.more.length === 1 && c.more[0].k === "alt" && /새 다른 설명/.test(c.more[0].text), "저장: " + JSON.stringify(c));
  await ev(`document.querySelector('#detail [data-ai="deep"]').click(), true`);
  await waitFor(`(window.__fakeDocs()["ctx/fmk-001"]?.data?.more || []).length === 2`, 6000, "자세히 저장");
  await waitFor(`document.querySelector("#detail .ai-fold .ai-k")?.textContent === "자세히 설명"`, 3000, "새 설명이 맨 위");
  ok(await ev(`document.querySelectorAll("#detail .ai-fold").length`) === 2, "받은 설명이 각각 접힘 줄이 아님");
  ok(await ev(`[...document.querySelectorAll("#detail .ai-fold")].map(d => d.open).join()`) === "true,true", "먼저 받은 설명의 펼침이 새 답 때문에 바뀜");
  ok(/①[\s\S]*④/.test(await ev(`document.querySelector("#detail .ai-fold .ai-body").innerText`)), "자세히 네 줄이 아님");
  // 접기 → 다시 그려도 접힘 유지, 다시 펼치기는 AI를 부르지 않음
  const n0 = (await doc("ctx/fmk-001")).more.length, calls = await ev("window.__AI_N");
  await ev(`document.querySelectorAll("#detail .ai-fold")[1].open = false, render(), true`);
  ok(await ev(`[...document.querySelectorAll("#detail .ai-fold")].map(d => d.open).join()`) === "true,false", "접은 상태가 안 남음");
  await ev(`document.querySelectorAll("#detail .ai-fold")[1].open = true, true`);
  await sleep(100);
  ok(await ev("window.__AI_N") === calls && (await doc("ctx/fmk-001")).more.length === n0, "다시 펼쳤더니 AI를 불러 새 설명이 생김");
  await ev(`document.querySelector('#detail [data-act="regen"]').click(), true`);
  await waitFor(`window.__fakeDocs()["ctx/fmk-001"]?.data?.scene`, 6000, "장면 만들기");
  c = await doc("ctx/fmk-001"); ok(c.more.length === 2 && !c.prev, "장면 만들기가 설명을 지움: " + JSON.stringify(c));
  await waitFor(`/장면·맥락 다시 만들기/.test(document.querySelector("#detail .ai-btns").innerText)`, 3000, "다시 만들기 글자");
  // 새로고침 뒤에도 그대로
  await open("#list", false); await openDetail("fmk-001");
  ok(/자세히 설명/.test(await ev(`document.querySelector("#detail .ai-help").innerText`)), "새로고침 뒤 설명 사라짐");
  ok(await ev(`[...document.querySelectorAll("#detail .ai-fold")].every(d => !d.open)`), "새로고침 뒤에는 기본 접힘이어야 함");
});

await test(4, "장면이 이미 있는 카드도 다시 만들 수 있고, 앞 장면 · 받은 설명은 남는다", async () => {
  await open("#list");
  await openDetail("shoot-01");
  ok(/옛 장면/.test(await ev(`document.querySelector("#detail").innerText`)), "기존 장면이 안 보임");
  const b = await ev(`(() => { const b = document.querySelector('#detail [data-act="regen"]'); return b && !b.disabled ? b.textContent.trim() : null; })()`);
  ok(b === "장면·맥락 다시 만들기", "다시 만들기 버튼: " + b);
  await ev(`document.querySelector('#detail [data-act="regen"]').click(), true`);
  await waitFor(`/새 장면/.test(window.__fakeDocs()["ctx/shoot-01"]?.data?.scene || "")`, 6000, "새 장면 저장");
  const c = await doc("ctx/shoot-01");
  ok(/앞 장면과 다르게/.test(c.scene), "다시 만들 때 앞 장면을 알려 주지 않음");
  ok(c.prev && c.prev.length === 1 && c.prev[0].scene === SEED["ctx/shoot-01"].scene && c.prev[0].easy === "옛 쉬움", "앞 장면 보존: " + JSON.stringify(c.prev));
  ok(c.more && c.more[0].text === "옛 설명", "받은 설명이 사라짐");
  await waitFor(`/앞서 만든 장면 1개/.test(document.querySelector("#detail").innerText)`, 3000, "앞 장면 접기");
  const p = await doc("progress/shoot-01"); ok(p && p.level === 3, "학습 단계가 바뀜");
});

await test(5, "복습 시험 뒷면에도 AI 줄이 붙는다", async () => {
  await open("#review");
  const h = await ev(`rvBack(BYID["fmk-001"], "recall", 1)`);
  ok(/data-ai="alt"/.test(h) && /data-ai="deep"/.test(h) && /data-act="regen"/.test(h), "뒷면에 버튼 없음");
});

await test(6, "폰 390×844 — 머리말은 같이 올라가고 위에는 탭 한 줄, 밑 탭은 낮고, 펼친 카드가 넓다", async () => {
  await phone();
  await open("#list");
  await openDetail("fmk-012");
  await waitFor(`Math.abs(document.querySelector("#detail").previousElementSibling.getBoundingClientRect().top - document.getElementById("nav").getBoundingClientRect().bottom - 8) < 2`, 3500, "펼친 단어까지 스크롤");
  const m = await ev(`(() => { const nav = document.getElementById("nav").getBoundingClientRect(), tab = document.getElementById("tabbar").getBoundingClientRect(), det = document.getElementById("detail").getBoundingClientRect();
    const title = document.querySelector("header h1").getBoundingClientRect();
    const row = document.getElementById("detail").previousElementSibling.getBoundingClientRect();
    return { rowTop: row.top, navBottom: nav.bottom, navTop: nav.top, tabH: tab.height, detW: det.width, detTop: det.top, titleBottom: title.bottom, scrollY: scrollY, docW: document.documentElement.scrollWidth, vw: innerWidth }; })()`);
  console.log("   폰 치수", JSON.stringify(m));
  ok(m.scrollY > 200, "펼친 카드로 내려가지 않음");
  ok(m.titleBottom < 0, "스크롤해도 제목 머리말이 위에 붙어 있음");
  ok(m.navTop >= -1 && m.navBottom <= 60, "위에 붙은 칸이 큼: " + m.navBottom);
  ok(m.tabH <= 60, "밑 탭이 높음: " + m.tabH);
  ok(m.detW >= 350, "펼친 카드 폭이 좁음: " + m.detW);
  ok(m.detTop >= m.navBottom - 1, "펼친 카드가 위 탭에 가림");
  ok(m.rowTop - m.navBottom <= 16, "펼친 줄 위에 빈칸이 남음: " + (m.rowTop - m.navBottom));
  ok(m.docW <= m.vw, "가로 스크롤 생김");
  const hit = await ev(`(() => { const f = document.getElementById("bc-fab2"); if (!f || f.hidden) return "twin-hidden"; const r = f.getBoundingClientRect();
    return [...document.querySelectorAll("#nav a")].filter(a => !a.hidden).some(a => { const q = a.getBoundingClientRect(); return q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom; }) ? "겹침" : "ok"; })()`);
  ok(hit !== "겹침", "떠 있는 Brainy 단추가 보기 탭을 가림");
  ok(await ev(`document.getElementById("nav").scrollWidth <= document.getElementById("nav").clientWidth + 1`), "보기 탭 줄이 넘침");
  const visible = 844 - m.navBottom - m.tabH; ok(visible >= 700, "본문이 보이는 높이 " + visible);
  if (process.env.SHOT) {   // SHOT=폴더 — 폰 화면 캡처를 남긴다(눈으로 볼 때)
    mkdirSync(process.env.SHOT, { recursive: true });
    const shot = async (name) => writeFileSync(join(process.env.SHOT, name), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    await shot("phone-detail-scrolled.png");
    await openDetail("fmk-001"); await sleep(600); await shot("phone-detail-ai.png");
    await ev(`window.scrollTo(0, 0), true`); await sleep(200); await shot("phone-top.png");
  }
  await desk();
});

await test(7, "넓은 화면(1280)은 예전처럼 머리말이 위에 붙고 알약은 오른쪽 위에 뜬다", async () => {
  await desk(); await open("#list");
  await sleep(1800);   // 공통 대화창이 1.5초마다 알약 자리를 맞춘다
  const r = await ev(`(() => { const h = document.querySelector("header"), cs = getComputedStyle(h), b = document.getElementById("bsync");
    return { pos: cs.position, disp: cs.display, slot: document.getElementById("bsync-slot").children.length, inTop: !!(b && b.closest("#bc-top")) }; })()`);
  ok(r.pos === "sticky" && r.disp !== "contents", "넓은 화면 머리말: " + JSON.stringify(r));
  ok(r.slot === 0, "넓은 화면인데 알약이 머리말 칸에 남음");
});

const openLec = async (term) => {
  await ev(`location.hash = "lec", true`); await sleep(200);
  const k = await ev(`lecKey({ t: ${JSON.stringify(term)} })`);
  await waitFor(`document.querySelector('[data-lterm="${k}"]')`, 5000, "강의 용어 " + term);
  await ev(`document.querySelector('[data-lterm="${k}"]').click(), true`);
  await waitFor(`document.querySelector(".ai-help")`, 4000, "강의 용어 맥락");
  return k;
};
const READY = `!document.querySelector('.ai-btns [data-act="regen"]').disabled`;
const LT = `Object.keys(window.__fakeDocs()).filter(k => k.startsWith("ctx/lt-"))`, ltDocs = () => ev(LT);

await test(8, "단어장과 이어진 강의 용어 — 단어장 장면 한 벌만 쓰고, 강의 뜻은 그대로", async () => {
  await open("#lec");
  await openLec("예시 용어 A");
  let t = await ev(`document.querySelector("main").innerText`);
  ok(/강의 뜻 — 강의에서 준 예시 뜻/.test(t) && /옛 장면/.test(t), "강의 뜻 또는 단어장 장면이 안 보임");
  const labels = await ev(`[...document.querySelectorAll(".ai-btns button")].map(b => b.textContent.trim())`);
  ok(JSON.stringify(labels) === JSON.stringify(["다른 방식 새로 받기", "자세히 새로 받기", "장면·맥락 다시 만들기"]), "버튼: " + JSON.stringify(labels));
  await ev(`document.querySelector('.ai-btns [data-ai="alt"]').click(), true`);
  await waitFor(`(window.__fakeDocs()["ctx/shoot-01"]?.data?.more || []).length === 2`, 6000, "설명 저장");
  await waitFor(READY, 3000, "단추가 다시 켜짐");
  await ev(`document.querySelector('.ai-btns [data-act="regen"]').click(), true`);
  await waitFor(`/새 장면/.test(window.__fakeDocs()["ctx/shoot-01"]?.data?.scene || "")`, 6000, "새 장면 저장");
  const c = await doc("ctx/shoot-01");
  ok(c.prev && c.prev.length === 1 && c.prev[0].scene === SEED["ctx/shoot-01"].scene, "앞 장면 보존: " + JSON.stringify(c.prev));
  ok(c.more.length === 2 && c.more[0].text === "옛 설명", "설명이 사라짐");
  ok(!(await ltDocs()).length, "강의용 장면이 따로 또 생김");
  const lec = await doc("vo.data/lec"); ok(lec.courses[0].chapters[0].terms[0].d === "강의 뜻 — 강의에서 준 예시 뜻", "강의 뜻이 바뀜");
  await open("#lec", false); await openLec("예시 용어 A");
  t = await ev(`document.querySelector("main").innerText`);
  ok(/새 장면/.test(t) && /앞서 만든 장면 1개/.test(t) && /다른 설명/.test(t) && (await ev(`document.querySelectorAll("main .ai-fold").length`)) === 2, "새로고침 뒤 장면·설명이 안 보임");
});

await test(9, "독립 강의 카드 — 장면을 만들고 다시 만들어도 앞 장면 · 설명이 쌓이고, 새로고침 뒤에도 남는다", async () => {
  await open("#lec");
  await openLec("예시 강의 카드");
  await waitFor(`${LT}.length === 1 && window.__fakeDocs()[${LT}[0]].data.scene`, 6000, "자동 장면 한 번");
  const [key] = await ltDocs();
  let c = await doc(key); ok(c.by === "lec" && c.term === "예시 강의 카드" && !c.prev, "자동 장면: " + JSON.stringify(c));
  await waitFor(`/장면·맥락 다시 만들기/.test(document.querySelector(".ai-btns").innerText)`, 3000, "다시 만들기 글자");
  await ev(`document.querySelector('.ai-btns [data-ai="deep"]').click(), true`);
  await waitFor(`(window.__fakeDocs()[${JSON.stringify(key)}]?.data?.more || []).length === 1`, 6000, "자세히 저장");
  await waitFor(READY, 3000, "단추가 다시 켜짐");
  await ev(`document.querySelector('.ai-btns [data-act="regen"]').click(), true`);
  await waitFor(`(window.__fakeDocs()[${JSON.stringify(key)}]?.data?.prev || []).length === 1`, 6000, "다시 만들기");
  c = await doc(key); ok(c.more.length === 1 && /앞 장면과 다르게/.test(c.scene), "다시 만들기: " + JSON.stringify(c));
  ok((await ltDocs()).length === 1, "장면 문서가 두 벌");
  await open("#lec", false); await openLec("예시 강의 카드");
  await sleep(500);
  const t = await ev(`document.querySelector("main").innerText`);
  ok(/앞서 만든 장면 1개/.test(t) && /자세히 설명/.test(t) && /①/.test(await ev(`document.querySelector("main .ai-fold .ai-body").textContent`)), "새로고침 뒤 사라짐");
  ok(JSON.stringify(await doc(key)) === JSON.stringify(c), "새로고침만 했는데 장면이 또 바뀜");
});

await test(10, "붙여 넣기 · 직접 고치기 · 강의로도 시험·검증용 단어는 들어오지 않는다", async () => {
  await open("#list");
  const got = await ev(String.raw`parsePaste("검증용 예시 단어 2 — 꾸민 뜻\ntest 1 예시 — 꾸민 뜻\n새 예시 단어 — 꾸민 뜻", "학습 단어장").map(x => x.term)`);
  ok(JSON.stringify(got) === JSON.stringify(["새 예시 단어"]), "붙여 넣기: " + JSON.stringify(got));
  ok(!(await ev(`allTerms().some(t => /검증용/.test(t.t))`)), "강의 용어에 가짜 단어가 남음");
  await ev(`location.hash = "lec", true`); await sleep(300);
  ok(!/검증용/.test(await ev(`document.body.innerText`)), "강의 탭에 가짜 단어가 보임");
});

await test(11, "장면이 있는 카드에서 다시 만들기가 실패하거나 저장이 안 되면 그 자리에 보인다", async () => {
  await open("#list");
  await openDetail("shoot-01");
  await ev(`window.__AI_KEEP = window.__AI_REPLY, window.__AI_REPLY = function () { return "{}"; }, true`);
  await ev(`document.querySelector('#detail [data-act="regen"]').click(), true`);
  await waitFor(`/장면을 만들지 못했어요/.test(document.querySelector("#detail .ai-help").innerText)`, 6000, "실패 알림");
  ok(/옛 장면/.test(await ev(`document.querySelector("#detail").innerText`)), "실패했는데 기존 장면이 사라짐");
  await ev(`window.__AI_REPLY = window.__AI_KEEP, localStorage.setItem("__fail", JSON.stringify({ upsert: "ctx/" })), true`);
  await ev(`document.querySelector('#detail [data-act="regen"]').click(), true`);
  await waitFor(`/저장하지 못했어요/.test(document.querySelector("#detail .ai-help").innerText)`, 6000, "저장 실패 알림");
  ok((await doc("ctx/shoot-01")).scene === SEED["ctx/shoot-01"].scene, "저장 실패인데 문서가 바뀜");
  await ev(`localStorage.removeItem("__fail"), true`);
});

await test(12, "맥이 미리 만든 예전 장면(v2 · by=batch · 비영상)이 보이고, 다시 만들면 v3 로 바뀌며 앞 장면 · 설명은 남는다", async () => {
  await open("#list");
  ok(await ev(`ctxOk("fmk-002") && ctxOld("fmk-002") && !ctxOk("fmk-003") && ctxOk("shoot-01") && !ctxOld("shoot-01")`), "보이는 기준이 틀림");
  ok(/맥이 만든 옛 장면/.test(await ev(`sceneHtml(BYID["fmk-002"])`)), "복습 앞면에 맥 장면이 안 보임");
  await openDetail("fmk-002");
  ok(/맥이 만든 옛 장면/.test(await ev(`document.querySelector("#detail").innerText`)), "펼친 카드에 맥 장면이 안 보임");
  ok(await ev(`!!document.querySelector("#detail [data-old-scene]")`), "다시 만들기 권하는 줄이 없음");
  const b = await ev(`(() => { const b = document.querySelector('#detail [data-act="regen"]'); return b && !b.disabled ? b.textContent.trim() : null; })()`);
  ok(b === "장면·맥락 다시 만들기", "다시 만들기 버튼: " + b);
  await ev(`document.querySelector('#detail [data-act="regen"]').click(), true`);
  await waitFor(`/새 장면/.test(window.__fakeDocs()["ctx/fmk-002"]?.data?.scene || "")`, 6000, "새 장면 저장");
  const c = await doc("ctx/fmk-002");
  ok(c.v === 3 && c.by === "app", "판·만든 곳: " + JSON.stringify({ v: c.v, by: c.by }));
  ok(c.prev && c.prev.length === 1 && c.prev[0].scene === SEED["ctx/fmk-002"].scene && c.prev[0].easy === "옛 맥 쉬움", "앞 장면 보존: " + JSON.stringify(c.prev));
  ok(c.more && c.more.length === 1 && c.more[0].text === "옛 맥 설명", "받은 설명이 사라짐");
  await waitFor(`!document.querySelector("#detail [data-old-scene]")`, 3000, "다시 만든 뒤 권하는 줄이 사라짐");
});

await test(13, "나라는 사람의 우선순위 — 같은 순위 · 같은 이유의 말은 홈에서 A 로 정한 일(tk)에 나오는 말이 먼저, 먼저 배울 말 · 복습 새 단어가 같은 순서", async () => {
  await open("#list");
  const add = (id, term, tk, hot) => ({ id, cat: "마케팅", dom: "학습 단어장", term, def: "꾸민 뜻 " + term, ep: "", pri: 1, pw: 1, why: "열린 일", hot, tk });
  await ev(`(() => { const D = JSON.parse(localStorage.getItem("__fakedb")); const M = D["vo.data/main"].data;
    M.terms = M.terms.concat(${JSON.stringify([add("fmk-901", "가 우선 말", ["T-가 일"], 9), add("fmk-902", "나 우선 말", ["T-나 일"], 1)])});
    D["vo.data/main"] = { data: M, updated_at: new Date().toISOString() }; localStorage.setItem("__fakedb", JSON.stringify(D)); return true; })()`);
  await P.send("Page.reload", {}); await sleep(300);
  await waitFor(`typeof mode !== "undefined" && mode === "db" && ALL.some(t => t.id === "fmk-902")`, 12000, "단어 들어옴");
  const head = () => ev(`firstList().slice(0, 2).map(t => t.term).join("|")`);
  ok((await head()) === "가 우선 말|나 우선 말", "A~D 없을 때는 hot 순서: " + await head());
  await ev(`(() => { const D = JSON.parse(localStorage.getItem("__fakedb")); D["marks/prio"] = { data: { p: { "나 일": "A" } }, updated_at: new Date().toISOString() }; localStorage.setItem("__fakedb", JSON.stringify(D)); return true; })()`);
  await P.send("Page.reload", {}); await sleep(300);
  await waitFor(`typeof mode !== "undefined" && mode === "db" && VPRIO && ALL.some(t => t.id === "fmk-902")`, 12000, "A~D 읽음");
  ok((await head()) === "나 우선 말|가 우선 말", "A 일에 나오는 말이 먼저: " + await head());
  ok(await ev(`[...TERMS].filter(t => t.pri === 1).sort(priFirst)[0].term === "나 우선 말"`), "복습 · 단계별이 쓰는 priFirst 도 같은 순서");
});

await test(14, "섞인 자료에서 실제 첫 대상 — 같은 순위 · 이유 · 빈도면 오래 밀린 복습이 오늘 A 일 말보다 먼저 · A 는 날짜까지 같을 때만 · tk 가 글자여도 안 깨짐", async () => {
  await open("#list");
  const add = (id, term, tk) => ({ id, cat: "마케팅", dom: "학습 단어장", term, def: "꾸민 뜻 " + term, ep: "", pri: 1, pw: 99, why: "물어봄", hot: 5, tk });
  await ev(`(() => { const D = JSON.parse(localStorage.getItem("__fakedb")); const M = D["vo.data/main"].data;
    M.terms = M.terms.concat(${JSON.stringify([add("fmk-911", "오늘 A 말", ["T-나 일"]), add("fmk-912", "오늘 연결 없는 말", "T-옛 글자 일"), add("fmk-913", "밀린 말", []), add("fmk-914", "오늘 A 말 둘", ["T-나 일"])])});
    D["vo.data/main"] = { data: M, updated_at: new Date().toISOString() };
    D["marks/prio"] = { data: { p: { "나 일": "A", "옛 글자 일": "D" } }, updated_at: new Date().toISOString() };
    localStorage.setItem("__fakedb", JSON.stringify(D)); return true; })()`);
  await P.send("Page.reload", {}); await sleep(300);
  await waitFor(`typeof mode !== "undefined" && mode === "db" && VPRIO && ALL.some(t => t.id === "fmk-914")`, 12000, "단어 · A~D 들어옴");
  const ids = await ev(`(() => { const today = kday(), old = new Date(Date.now() + 9 * 3600e3 - 5 * 864e5).toISOString().slice(0, 10);
    const set = (id, due) => { prog[id] = { ...(prog[id] || {}), srs: { box: 1, due, last: new Date(0).toISOString(), pending: [] } }; };
    set("fmk-911", today); set("fmk-912", today); set("fmk-913", old); set("fmk-914", today);
    location.hash = "#review"; rvStart(999, 0); return (RV.queue || []).filter(id => /^fmk-91/.test(id)); })()`);
  const q0 = await ev(`RV.queue[0]`);
  ok(q0 === "fmk-913", "실제 첫 복습은 5일 밀린 말: " + q0 + " / " + ids.join(","));
  ok(ids.join(",") === "fmk-913,fmk-911,fmk-914,fmk-912", "밀린 날짜 → 같은 날짜 안에서 홈 A: " + ids.join(","));
});

console.log(`\n${results.filter(r => r[2] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[2] === "통과") ? 0 : 1);
