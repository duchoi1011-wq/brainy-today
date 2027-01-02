#!/usr/bin/env node
/* 복습 시험(체화 단어장) 회귀 확인 — 조립한 vocab/index.html 을 머리 없는 Chrome 으로 연다 (2026-12-18).
   서버(Supabase)와 맥 AI 만 가짜(tests/px/fake-supabase.js) · 꾸민 단어만 · 바깥 연결 없음 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/vo/run.mjs        (한 가지만: node tests/vo/run.mjs 3)
   검수 1 시험·검증용 가짜 단어 숨김 + 그 학습 기록 보존 · 2 「체화할 단어로 바꾸기」 없음 · 3 카드마다 다른 설명·자세히(쌓임)
        4 장면 다시 만들기(앞 장면 보존) · 5 복습 시험 뒷면에도 AI 줄 · 6 폰 390×844 화면(머리말·밑 탭·본문 폭·펼친 줄 위 빈칸)
        7 넓은 화면 · 8 강의 용어(단어장과 이어진 것) — 한 문서만, 강의 뜻 그대로 · 9 독립 강의 카드 — 장면·설명 쌓이고 새로고침 뒤에도
        10 붙여 넣기·직접 고치기·강의로 가짜 단어 안 들어옴 · 11 장면이 있는 카드의 다시 만들기 실패 · 저장 실패가 보임
        12 맥이 미리 만든 예전 v2 장면(by=batch, 비영상)도 보이고 「다시 만들기」 권함 → 다시 만들면 v3 · 앞 장면 · 설명 보존
        22~24 시험 없이 한 단계 올리기 — 빠른 복습 · 복습/단계 시험 카드(앞 · 뒷면) · 명령 시험, 두 번 누름 · ④ 상한 · 이력 · 복습 간격 그대로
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
const REPLY = `window.__AI_N = 0; window.__AI_REPLY = function (req) { window.__AI_N++; var arr = Array.isArray(req.input) ? req.input : null; var last = arr ? String((arr[arr.length - 1] || {}).content || "") : String(req.input || ""); var i = arr ? JSON.stringify(req.input) : last;
  if (i.indexOf("[이 자리에서 단어 고치기") >= 0) {
    if (last.indexOf("이대로 고쳐 줘") >= 0) return "볼트 정본 뜻을 고치고 표시를 풀었어요. 몇 초 안에 단어장에도 반영돼요.";
    return "볼트 정본에서 현재 뜻을 확인했어요.\\n수정 제안: ‘예시 용어 A’ → 더 쉽고 정확한 한 줄 뜻으로 정리할까요?\\n\`\`\`choices\\n[\\"이대로 고쳐 줘\\", \\"다른 방향으로 고칠게\\"]\\n\`\`\`";
  }
  if (i.indexOf('"sim"') >= 0) return JSON.stringify({ pass: true, sim: "요청하신 대로 예시 용어 A 를 적용해 1차 시안을 정리했어요. 결과 확인 후 바로 반영할 수 있어요.", good: "용어를 맥락에 맞게 구체적으로 요청했어요.", fix: "", example: "예시 용어 A 를 써서 이번 영상 도입부 10초를 정리해 줘" });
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
  const labels = await ev(`[...document.querySelectorAll("#detail .ai-btns button:not(.bp-entry)")].map(b => b.textContent.trim() + (b.disabled ? "(꺼짐)" : ""))`);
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
  await waitFor(`Math.abs(document.querySelector("#detail").previousElementSibling.getBoundingClientRect().top - document.getElementById("nav").getBoundingClientRect().bottom - 10) < 4`, 3500, "펼친 단어까지 스크롤");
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
  const labels = await ev(`[...document.querySelectorAll(".ai-btns button:not(.bp-entry)")].map(b => b.textContent.trim())`);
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

await test(15, "복습 첫 화면 — 1탭 오늘의 복습 · 4단계 바로 복습 · 접힌 설정 · 홈에서 바로 시작", async () => {
  await open("#review");
  ok(await ev(`!!document.querySelector('[data-rv="quick"]')`), "오늘의 복습 바로 시작 버튼 없음");
  ok(await ev(`document.querySelectorAll('[data-rv="stagego"]').length === 4`), "4단계 바로 복습 카드 없음");
  ok(await ev(`!document.querySelector('.rv-settings')?.open`), "세부 설정이 기본으로 접혀 있지 않음");
  ok(/자동 맞춤/.test(await ev(`document.querySelector('.rv-settings summary').innerText`)), "접힌 설정 요약 한 줄 없음");
  // 1탭으로 오늘의 복습 바로 시작
  await ev(`document.querySelector('[data-rv="quick"]').click(), true`);
  await waitFor(`document.getElementById("rv-progress")`, 4000, "1탭 복습 진입");
  ok(/카드 1 \/ 3장/.test(await ev(`document.getElementById("rv-progress").innerText`)), "기본 자동 추천 3장 시작 확인");
  // 복습 목록으로 돌아와 단계 1 바로 시작
  await ev(`document.querySelector('[data-rv="end"]').click(), true`);
  await waitFor(`document.querySelector('[data-rv="stagego"][data-stage="1"]')`, 4000, "목록 복귀");
  await ev(`document.querySelector('[data-rv="stagego"][data-stage="1"]').click(), true`);
  await waitFor(`document.getElementById("rv-progress")`, 4000, "1단계 바로 시작");
  ok(/단계 1\/3/.test(await ev(`document.querySelector(".flash").innerText`)), "1단계 시험 카드가 아님");
  // 홈에서 오늘의 복습 바로 시작 링크(#review?go=today)로 1탭 진입
  await ev(`location.hash = "home", true`); await sleep(150);
  await ev(`document.querySelector('a[href="#review?go=today"]').click(), true`);
  await waitFor(`document.getElementById("rv-progress")`, 4000, "홈에서 바로 복습 시작");
  ok(await ev(`location.hash === "#review"`), "go=today 진입 뒤 주소 정리 안 됨: " + await ev(`location.hash`));
});

await test(16, "최근 학습량 기반 자동 복습 양 추천 + 설정 조율(vo.marks/rvset 저장·복원) + 전체 선택", async () => {
  await open("#review");
  const basePace = await ev(`rvPace()`);
  ok(basePace.activeDays === 0 && basePace.dueCap === 8 && basePace.freshCap === 3 && basePace.stageCap === 6 && basePace.execCap === 3, "기본 자동량: " + JSON.stringify(basePace));
  // 최근 5일간 하루 14장씩 복습한 기록을 넣으면 자동 추천량이 올라간다
  await ev(`(() => { const D = JSON.parse(localStorage.getItem("__fakedb"));
    for (let d = 0; d < 5; d++) {
      const iso = new Date(Date.now() - d * 864e5).toISOString();
      const day = new Date(Date.now() + 9 * 3600e3 - d * 864e5).toISOString().slice(0, 10);
      for (let j = 0; j < 14; j++) {
        const id = "fmk-" + String(j + 2).padStart(3, "0");
        const cur = (D["progress/" + id]?.data) || { level: 2, srs: { box: 1, due: day, first: day, log: [] } };
        cur.srs = { ...(cur.srs || {}), box: 1, due: kday(), first: cur.srs?.first || day, log: [...(cur.srs?.log || []), { at: iso, r: "ok" }] };
        cur.lastSeen = iso;
        D["progress/" + id] = { data: cur, updated_at: iso };
      }
    }
    localStorage.setItem("__fakedb", JSON.stringify(D)); return true; })()`);
  await P.send("Page.reload", {}); await sleep(300);
  await waitFor(`typeof mode !== "undefined" && mode === "db" && rvPrefReady && rvPace().activeDays >= 5`, 12000, "학습량 반영");
  const pace2 = await ev(`rvPace()`);
  ok(pace2.avgRev === 14 && pace2.dueCap === 15 && pace2.stageCap === 10 && pace2.execCap === 5, "학습량 맞춤 자동량: " + JSON.stringify(pace2));
  // 설정 펼쳐서 직접 조율 -> vo.marks/rvset 저장 -> 새로고침 유지 -> 자동 복원
  await ev(`document.querySelector(".rv-settings").open = true, true`);
  await ev(`(() => { const el = document.getElementById("rv-execcap"); el.value = "4"; el.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`window.__fakeDocs()["vo.marks/rvset"]?.data?.execCap === 4`, 4000, "설정 서버 저장");
  const saved = await doc("vo.marks/rvset");
  ok(saved.auto === false && saved.execCap === 4, "저장된 설정: " + JSON.stringify(saved));
  await open("#review", false);
  ok(await ev(`rvCaps().auto === false && rvCaps().execCap === 4`), "새로고침 뒤 설정 유지 안 됨");
  await ev(`document.querySelector(".rv-settings").open = true, document.querySelector('[data-rv="prefauto"]').click(), true`);
  await waitFor(`window.__fakeDocs()["vo.marks/rvset"]?.data?.auto === true`, 4000, "자동 맞춤 복원");
  // 설정에서 전체 선택으로 상한 초과 시작 가능
  await ev(`document.querySelector(".rv-settings").open = true, document.querySelector('[data-rv="all"][data-count="fresh"]').click(), true`);
  await ev(`document.querySelector('#rv-plan button[type="submit"]').click(), true`);
  await waitFor(`document.getElementById("rv-progress")`, 4000, "전체 선택 시작");
  ok(await ev(`RV.queue.length >= 20`), "상한 초과 분량 시작 확인: " + await ev(`RV.queue.length`));
});

await test(17, "실행 영역 (③ 소화 → ④ 실행 & ④ 실행 복습) — 가상 실행 · T3 링크 · 클로드 코드 · 직접 실행 통과", async () => {
  await open("#review");
  // 3단계 카드(shoot-01) 바로 시작
  await ev(`document.querySelector('[data-rv="stagego"][data-stage="3"]').click(), true`);
  await waitFor(`document.getElementById("rvTxt")`, 4000, "3단계 실행 카드");
  ok(/프롬프트 실행 → ④ 실행/.test(await ev(`document.querySelector(".flash").innerText`)), "3단계 안내 문구");
  // 빈 칸에서 T3 누르면 막히고 안내 표시
  await ev(`document.querySelector('[data-rv="t3"]').click(), true`);
  await waitFor(`/프롬프트를 한 문장 적어 주세요/.test(document.querySelector(".flash").innerText)`, 3000, "빈 프롬프트 안내");
  // 프롬프트 입력 -> T3 링크 href 즉시 반영
  await ev(`(() => { const el = document.getElementById("rvTxt"); el.value = "예시 용어 A 를 적용해서 부스 영상 첫 10초 컷 정리해 줘"; el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  const t3Href = await ev(`document.getElementById("rv-t3-app").getAttribute("href")`);
  ok(/^t3code:\/\/new\?repo=duchoi1011-wq%2Fbrainy-handoff&prompt=/.test(t3Href) && decodeURIComponent(t3Href).includes("예시 용어 A"), "T3 링크: " + t3Href);
  // 가상 실행
  await ev(`document.querySelector('[data-rv="check"]').click(), true`);
  await waitFor(`document.querySelector(".rv-sim") && document.querySelector(".result.pass")`, 6000, "가상 실행 결과 + 통과");
  ok(/가상 실행 결과/.test(await ev(`document.querySelector(".rv-sim").innerText`)), "가상 실행 결과 박스 없음");
  // 통과 -> ④ 실행 승급
  await ev(`document.querySelector('[data-rv="ok"]').click(), true`);
  await waitFor(`window.__fakeDocs()["progress/shoot-01"]?.data?.level === 4`, 4000, "4단계 승급 저장");
  const p4 = await doc("progress/shoot-01");
  ok(p4.cmd && p4.cmd.by === "가상 실행", "실행 기록: " + JSON.stringify(p4.cmd));
  // 이제 ④ 실행 단계 카드 바로 시작 -> 실전 프롬프트 복습 모드!
  await waitFor(`document.querySelector('[data-rv="stagego"][data-stage="4"]:not(:disabled)')`, 4000, "4단계 카드 활성화");
  await ev(`document.querySelector('[data-rv="stagego"][data-stage="4"]').click(), true`);
  await waitFor(`document.getElementById("rvTxt")`, 4000, "4단계 실행 복습 카드");
  ok(/④ 실행 · 실전 프롬프트 복습/.test(await ev(`document.querySelector(".flash").innerText`)), "4단계 실행 복습 헤더");
  // 빠른 카드로 보기 ↔ 프롬프트 실행 연습 전환 확인
  await ev(`document.querySelector('[data-rv="toflip"]').click(), true`);
  await waitFor(`document.querySelector('[data-rv="toexec"]')`, 3000, "빠른 카드 전환");
  await ev(`document.querySelector('[data-rv="toexec"]').click(), true`);
  await waitFor(`document.getElementById("rvTxt")`, 3000, "실행 연습 복귀");
  // 클로드 코드(Brainy)로 던지기 -> 실제 실행 완료(통과)
  await ev(`(() => { const el = document.getElementById("rvTxt"); el.value = "예시 용어 A 기준으로 오늘 편집본 점검해 줘"; el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
  await ev(`document.querySelector('[data-rv="cc"]').click(), true`);
  await waitFor(`document.querySelector('[data-rv="execdone"]') && /실제 실행 완료/.test(document.querySelector('[data-rv="execdone"]').innerText)`, 4000, "실제 실행 완료 버튼");
  await ev(`document.querySelector('[data-rv="execdone"]').click(), true`);
  await waitFor(`/오늘 편집본 점검해 줘/.test(window.__fakeDocs()["progress/shoot-01"]?.data?.cmd?.text || "")`, 4000, "4단계 실행 복습 저장");
});

await test(18, "복습 화면 반응형 치수(320 · 390 · 1280) — 가로 넘침 0 · 44px 터치 영역 · 화면 캡처", async () => {
  const sizes = [[320, 568, true], [390, 844, true], [1280, 900, false]];
  for (const [w, h, mob] of sizes) {
    await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: mob ? 2 : 1, mobile: mob });
    await open("#review");
    const m = await ev(`(() => {
      const q = document.querySelector('[data-rv="quick"]').getBoundingClientRect();
      const stages = [...document.querySelectorAll('[data-rv="stagego"]')].map(b => b.getBoundingClientRect());
      const sum = document.querySelector('.rv-settings summary').getBoundingClientRect();
      return { vw: innerWidth, sw: document.documentElement.scrollWidth, qH: q.height, qTop: q.top, stMinH: Math.min(...stages.map(r => r.height)), sumH: sum.height };
    })()`);
    ok(m.sw <= m.vw, `${w}px 첫 화면 가로 넘침: ${m.sw} > ${m.vw}`);
    ok(m.qH >= 44 && m.stMinH >= 44 && m.sumH >= 44, `${w}px 터치 높이 부족: ` + JSON.stringify(m));
    if (process.env.SHOT && (w === 390 || w === 1280)) {
      mkdirSync(process.env.SHOT, { recursive: true });
      writeFileSync(join(process.env.SHOT, `review-home-${w}.png`), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
      await ev(`const el = document.querySelector('.rv-settings'); el.open = true; el.scrollIntoView({ block: 'start' }); true`); await sleep(150);
      writeFileSync(join(process.env.SHOT, `review-settings-${w}.png`), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
      await ev(`window.scrollTo(0, 0); document.querySelector('[data-rv="stagego"][data-stage="3"]').click(); true`);
      await waitFor(`document.getElementById("rvTxt")`, 4000, "실행 카드 캡처");
      const em = await ev(`({ vw: innerWidth, sw: document.documentElement.scrollWidth })`);
      ok(em.sw <= em.vw, `${w}px 실행 카드 가로 넘침: ${em.sw} > ${em.vw}`);
      writeFileSync(join(process.env.SHOT, `review-exec-${w}.png`), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    }
  }
  await desk();
});

await test(19, "복습 집중 모드 — 스크롤 없이 뒤집기 · 몰랐음/헷갈림/알았음 · 실행 버튼이 첫 화면에 바로 보이고 덜 쓰는 칸은 접힘", async () => {
  const sizes = [[390, 844, true], [1280, 900, false]];
  for (const [w, h, mob] of sizes) {
    await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: mob ? 2 : 1, mobile: mob });
    await open("#review");
    ok(await ev(`!document.body.classList.contains("rv-focus")`), `${w}px 목록에서 집중 모드 꺼짐`);
    ok(await ev(`!document.querySelector(".rv-extra-fold")?.open`), `${w}px 덜 쓰는 더 보기 칸 기본 접힘`);
    // 1탭 시작 -> 앞면 뒤집기 버튼이 스크롤 없이 바로 보임
    await ev(`document.querySelector('[data-rv="quick"]').click(), true`);
    await waitFor(`document.querySelector('.rv-dock [data-rv="flip"]')`, 4000, `${w}px 앞면 뒤집기`);
    const front = await ev(`(() => {
      const hdr = getComputedStyle(document.querySelector("header")).display;
      const flip = document.querySelector('.rv-dock [data-rv="flip"]').getBoundingClientRect();
      const tab = document.getElementById("tabbar").getBoundingClientRect();
      const mgmt = document.querySelector(".rv-mgmt-fold")?.open;
      return { hdr, flipTop: flip.top, flipBottom: flip.bottom, flipH: flip.height, tabTop: tab.top, scrollY: window.scrollY, mgmt, sw: document.documentElement.scrollWidth, vw: innerWidth };
    })()`);
    ok(front.hdr === "none", `${w}px 복습 중 머리말이 숨겨지지 않음`);
    ok(front.scrollY === 0 && front.flipTop >= 0 && front.flipBottom <= front.tabTop + 1, `${w}px 뒤집기가 스크롤 없이 안 보임: ` + JSON.stringify(front));
    ok(front.flipH >= 44 && front.mgmt === false && front.sw <= front.vw, `${w}px 앞면 조건: ` + JSON.stringify(front));
    if (process.env.SHOT) {
      mkdirSync(process.env.SHOT, { recursive: true });
      writeFileSync(join(process.env.SHOT, `focus-front-${w}.png`), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    }
    // 뒤집기 -> 몰랐음/헷갈림/알았음 버튼이 스크롤 없이 바로 보이고 AI·더보기는 기본 접힘
    await ev(`document.querySelector('.rv-dock [data-rv="flip"]').click(), true`);
    await waitFor(`document.querySelector('.rv-dock [data-rv="ok"]')`, 4000, `${w}px 뒷면 채점 버튼`);
    const back = await ev(`(() => {
      const okB = document.querySelector('.rv-dock [data-rv="ok"]').getBoundingClientRect();
      const badB = document.querySelector('.rv-dock [data-rv="bad"]').getBoundingClientRect();
      const tab = document.getElementById("tabbar").getBoundingClientRect();
      const aiOpen = document.querySelector(".rv-ai-fold")?.open;
      return { okTop: okB.top, okBottom: okB.bottom, okH: okB.height, badBottom: badB.bottom, tabTop: tab.top, scrollY: window.scrollY, aiOpen, sw: document.documentElement.scrollWidth, vw: innerWidth };
    })()`);
    ok(back.scrollY === 0 && back.okTop >= 0 && back.okBottom <= back.tabTop + 1 && back.badBottom <= back.tabTop + 1, `${w}px 알았음/몰랐음이 스크롤 없이 안 보임: ` + JSON.stringify(back));
    ok(back.okH >= 44 && back.aiOpen === false && back.sw <= back.vw, `${w}px 뒷면 조건: ` + JSON.stringify(back));
    if (process.env.SHOT) {
      writeFileSync(join(process.env.SHOT, `focus-back-${w}.png`), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    }
    // AI 더보기를 펼쳐 카드가 길어져도 sticky dock 으로 알았음 버튼이 여전히 화면 안에 보임
    await ev(`document.querySelector(".rv-ai-fold").open = true, true`); await sleep(100);
    const backLong = await ev(`(() => {
      const okB = document.querySelector('.rv-dock [data-rv="ok"]').getBoundingClientRect();
      const tab = document.getElementById("tabbar").getBoundingClientRect();
      return { okBottom: okB.bottom, tabTop: tab.top };
    })()`);
    ok(backLong.okBottom <= backLong.tabTop + 1, `${w}px AI 펼친 뒤에도 알았음이 화면 안에 있어야 함: ` + JSON.stringify(backLong));
    // ← 목록으로 복귀 -> 머리말 복원
    await ev(`document.querySelector('[data-rv="end"]').click(), true`);
    await waitFor(`!document.body.classList.contains("rv-focus") && getComputedStyle(document.querySelector("header")).display !== "none"`, 4000, `${w}px 머리말 복원`);
    // 3단계 실행 카드도 입력칸 + T3/클로드 코드 + 가상 실행 버튼이 스크롤 없이 바로 보임
    await ev(`document.querySelector('[data-rv="stagego"][data-stage="3"]').click(), true`);
    await waitFor(`document.querySelector('.rv-dock [data-rv="check"]')`, 4000, `${w}px 실행 카드`);
    const ex = await ev(`(() => {
      const tx = document.getElementById("rvTxt").getBoundingClientRect();
      const chk = document.querySelector('.rv-dock [data-rv="check"]').getBoundingClientRect();
      const t3 = document.getElementById("rv-t3-app").getBoundingClientRect();
      const tab = document.getElementById("tabbar").getBoundingClientRect();
      return { txBottom: tx.bottom, t3Bottom: t3.bottom, chkTop: chk.top, chkBottom: chk.bottom, tabTop: tab.top, sw: document.documentElement.scrollWidth, vw: innerWidth };
    })()`);
    ok(ex.txBottom <= ex.tabTop + 1 && ex.chkBottom <= ex.tabTop + 1 && ex.sw <= ex.vw, `${w}px 실행 카드 첫 화면 확인: ` + JSON.stringify(ex));
    if (process.env.SHOT) {
      writeFileSync(join(process.env.SHOT, `focus-exec-${w}.png`), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    }
  }
  await desk();
});

await test(20, "단어 고치기 인라인 대화 — 옆 Brainy 창을 열지 않고 그 자리에서 제안·컨펌·반영 및 대화 저장", async () => {
  await phone();
  await open("#list");
  await openDetail("shoot-01");
  // 「💬 이 자리에서 단어 고치기」 클릭 -> 카드 안에 .vf-box 열림, 옆 Brainy 창(#bc-box)은 닫힘 유지
  await ev(`document.querySelector('#detail [data-act="rqedit"]').click(), true`);
  await waitFor(`document.querySelector('#detail .vf-box')`, 4000, "인라인 고치기 창");
  ok(await ev(`!document.getElementById("bc-box") || document.getElementById("bc-box").hidden === true`), "옆 Brainy 창이 열려 버림");
  // 빠른 칩으로 수정 요청 -> AI 제안 + 1탭 컨펌 버튼 표시 (choices 코드블록은 숨김)
  await ev(`document.querySelector('#detail [data-vf-chip]').click(), true`);
  await waitFor(`document.querySelector('#detail .vf-choices [data-vf-pick="이대로 고쳐 줘"]')`, 6000, "1탭 컨펌 버튼");
  ok(await ev(`!/choices/.test(document.querySelector('#detail .vf-msgs').innerText)`), "원문 choices 블록이 노출됨");
  ok(await ev(`!document.getElementById("bc-box") || document.getElementById("bc-box").hidden === true`), "요청 후 옆 Brainy 창이 열림");
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), "390px 인라인 고치기 가로 넘침");
  if (process.env.SHOT) {
    mkdirSync(process.env.SHOT, { recursive: true });
    await ev(`document.querySelector('#detail .vf-box').scrollIntoView({ block: 'center' }); true`); await sleep(150);
    writeFileSync(join(process.env.SHOT, "inline-fix-390.png"), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  }
  // 컨펌 버튼 1탭 -> 같은 자리에서 이어서 반영 + vo.marks/fixchat 저장
  await ev(`document.querySelector('#detail [data-vf-pick="이대로 고쳐 줘"]').click(), true`);
  await waitFor(`/볼트 정본 뜻을 고치고/.test(document.querySelector('#detail .vf-msgs')?.innerText || "")`, 6000, "컨펌 반영 답");
  const fc = await doc("vo.marks/fixchat");
  ok(fc && fc.threads?.["shoot-01"]?.turns?.length === 4, "고치기 대화 서버 저장 확인: " + JSON.stringify(fc));
  // 메모만 저장 -> 목록 「오류·삭제 요청」에서 「💬 고칠 단어 1건 이 자리에서 처리」도 옆 창 없이 인라인 실행
  await ev(`(() => { const ta = document.querySelector('#detail [data-vf-in="shoot-01"]'); ta.value = "뜻 보완 필요"; ta.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector('#detail [data-vf-memo="shoot-01"]').click(); return true; })()`);
  await waitFor(`window.__fakeDocs()["progress/shoot-01"]?.data?.fix === true`, 4000, "메모 저장");
  await ev(`document.querySelector('[data-listcat="fix"]').click(), true`);
  await waitFor(`document.querySelector('[data-act="fixask"]')`, 4000, "일괄 처리 버튼");
  await ev(`document.querySelector('[data-act="fixask"]').click(), true`);
  await waitFor(`document.querySelector('[data-vf-box="__batch__"] .vf-msgs')`, 6000, "일괄 인라인 대화");
  ok(await ev(`!document.getElementById("bc-box") || document.getElementById("bc-box").hidden === true`), "일괄 처리 시 옆 Brainy 창이 열림");
  await desk();
  if (process.env.SHOT) {
    await ev(`document.querySelector('[data-vf-box="__batch__"]')?.scrollIntoView({ block: 'start' }); true`); await sleep(150);
    writeFileSync(join(process.env.SHOT, "inline-fix-1280.png"), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  }
});

await test(21, "홈 빠른 복습 — 분류 칩으로 바로 전환 · 뒤집기 · 이전/다음 · 320/390/1280px 넘침 0 · 44px", async () => {
  await phone();
  await open("#home");
  await waitFor(`document.getElementById("vo-quick") && document.querySelector('#vo-quick [data-qcat="촬영"]')`, 4000, "홈 빠른 복습 카드 및 분류 칩");
  // 처음엔 전체 기준
  const initMeta = await ev(`document.querySelector('#vo-quick .meta').textContent`);
  ok(/빠른 복습 1\/\d+/.test(initMeta), "초기 빠른 복습 카운트: " + initMeta);
  // 분류 칩 「촬영」 누르면 바로 촬영 단어로 전환(1/1)
  await ev(`document.querySelector('#vo-quick [data-qcat="촬영"]').click(), true`);
  await waitFor(`document.querySelector('#vo-quick .vq-term')?.textContent === "예시 용어 A" && /1\\/1/.test(document.querySelector('#vo-quick .meta').textContent)`, 4000, "촬영 분류 즉시 전환");
  // 카드 눌러서 뒤집기 -> 뜻 노출
  await ev(`document.querySelector('#vo-quick [data-act="qflip"]').click(), true`);
  await waitFor(`/꾸민 뜻 — 단어장 쪽 뜻/.test(document.querySelector('#vo-quick .vq-card').textContent)`, 4000, "뒤집기 뜻 표시");
  // 분류 칩 「마케팅」 누르면 바로 마케팅 첫 카드로 전환(앞면으로 리셋) + 다음/이전 동작
  await ev(`document.querySelector('#vo-quick [data-qcat="마케팅"]').click(), true`);
  await waitFor(`document.querySelector('#vo-quick [data-qcat="마케팅"]').classList.contains("on") && /눌러서 뜻 보기/.test(document.querySelector('#vo-quick .vq-card').textContent)`, 4000, "마케팅 분류 즉시 전환 및 앞면 리셋");
  const firstTerm = await ev(`document.querySelector('#vo-quick .vq-term').textContent`);
  await ev(`document.querySelector('#vo-quick [data-act="qnext"]').click(), true`);
  await waitFor(`document.querySelector('#vo-quick .vq-term').textContent !== ${JSON.stringify(firstTerm)} && /2\\//.test(document.querySelector('#vo-quick .meta').textContent)`, 4000, "다음 단어 진행");
  await ev(`document.querySelector('#vo-quick [data-act="qprev"]').click(), true`);
  await waitFor(`document.querySelector('#vo-quick .vq-term').textContent === ${JSON.stringify(firstTerm)} && /1\\//.test(document.querySelector('#vo-quick .meta').textContent)`, 4000, "이전 단어 복귀");
  // 390px · 320px · 1280px 넘침 및 터치 44px 확인
  for (const w of [390, 320, 1280]) {
    await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: 844, deviceScaleFactor: 2, mobile: w < 700 });
    await P.send("Emulation.setEmitTouchEventsForMouse", { enabled: w < 700 });
    await sleep(120);
    const chk = await ev(`(() => {
      const small = [...document.querySelectorAll('#vo-quick .btn, #vo-quick .chip')].filter(b => b.getBoundingClientRect().height < (innerWidth < 700 ? 44 : 36)).map(b => b.textContent.trim() + ":" + Math.round(b.getBoundingClientRect().height));
      return { over: document.documentElement.scrollWidth - innerWidth, small };
    })()`);
    ok(chk.over <= 0 && !chk.small.length, `${w}px 홈 빠른 복습 레이아웃: ` + JSON.stringify(chk));
    if (process.env.SHOT && (w === 390 || w === 1280)) {
      mkdirSync(process.env.SHOT, { recursive: true });
      await ev(`window.scrollTo(0, 0); true`); await sleep(120);
      writeFileSync(join(process.env.SHOT, `vocab-home-quick-${w}.png`), Buffer.from((await P.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    }
  }
  await desk();
});

/* 22~24 시험 없이 한 단계 올리기 (2026-12-20 동욱 「복습에서도 굳이 시험 … 시험이나 복습에서도 단어의 단계 그냥 올리게」) */
const lvOf = (id) => ev(`(window.__fakeDocs()["progress/${id}"] || {}).data?.level || 1`);
await test(22, "빠른 복습 ▲ 올리기 — 시험 없이 한 단계 · 이력 · 다음 단어로 · 걸러져 빠져도 이어 감 · 두 번 눌러도 한 단어만 · ④ 는 단추 없음 · 390 44px", async () => {
  await phone();
  await open("#home");
  await ev(`document.querySelector('#vo-quick [data-qcat="마케팅"]').click(), true`);
  await waitFor(`document.querySelector('#vo-quick [data-act="qup"]')`, 4000, "올리기 단추");
  const a = await ev(`document.querySelector('#vo-quick [data-act="qup"]').dataset.id`);
  const n0 = await ev(`document.querySelector('#vo-quick .meta').textContent.match(/1\\/(\\d+)/)[1]`);
  ok(/▲ 2 만남 올리기/.test(await ev(`document.querySelector('#vo-quick [data-act="qup"]').textContent`)), "단추 글");
  /* 두 번 빠르게 — 한 단어만 */
  await ev(`(() => { const b = document.querySelector('#vo-quick [data-act="qup"]'); b.click(); document.querySelector('#vo-quick [data-act="qup"]').click(); return true; })()`);
  await waitFor(`(window.__fakeDocs()["progress/${a}"] || {}).data?.level === 2`, 4000, "저장 level 2");
  const p = await doc(`progress/${a}`);
  ok(p.history?.length === 1 && /바로 올림 \(시험 없이\) · 빠른 복습/.test(p.history[0].how) && p.history[0].level === 2 && !p.srs, "이력 · 복습 간격 그대로: " + JSON.stringify(p));
  const ups = await ev(`Object.entries(window.__fakeDocs()).filter(([k, v]) => k.startsWith("progress/fmk-") && v.data.level === 2).map(([k]) => k)`);
  ok(ups.length === 1, "두 번 눌러 두 단어가 올라감: " + JSON.stringify(ups));
  const b = await ev(`document.querySelector('#vo-quick [data-act="qup"]').dataset.id`);
  ok(b !== a, "다음 단어로 안 넘어감");
  ok(/2 만남/.test(await ev(`document.querySelector("#toast").textContent`)), "알림");
  /* ② 단어를 한 번 더 → ③ 소화(낯섦·만남만 도는 빠른 복습에서 빠짐) — 남은 단어로 이어 가고 수가 줄어든다 */
  await ev(`S.qIdx = voQuickState().pool.findIndex(t => t.id === ${JSON.stringify(a)}); render(); true`);
  await waitFor(`document.querySelector('#vo-quick [data-act="qup"]')?.dataset.id === ${JSON.stringify(a)} && /▲ 3 소화/.test(document.querySelector('#vo-quick [data-act="qup"]').textContent)`, 3000, "② 단어로 돌아옴");
  await sleep(650);
  await ev(`document.querySelector('#vo-quick [data-act="qup"]').click(), true`);
  await waitFor(`(window.__fakeDocs()["progress/${a}"] || {}).data?.level === 3`, 4000, "level 3");
  const n1 = await ev(`document.querySelector('#vo-quick .meta').textContent.match(/\\/(\\d+)/)[1]`);
  ok(+n1 === +n0 - 1 && await ev(`document.querySelector('#vo-quick [data-act="qup"]').dataset.id`) !== a, `걸러진 수 ${n0} → ${n1}`);
  ok((await doc(`progress/${a}`)).history.length === 2, "이력 두 줄");
  /* ④ 는 단추 없음 · 더 못 올림 */
  await ev(`save("fmk-005", { level: 4 }, "시험"); S.qCat = "all"; render(); true`);
  ok(await ev(`voUp("fmk-005", 4).then(n => n === 0 && lv("fmk-005") === 4)`), "④ 위로 올라감");
  /* 390 · 44px · 넘침 */
  const chk = await ev(`(() => { const b = document.querySelector('#vo-quick [data-act="qup"]').getBoundingClientRect(); return { h: b.height, over: document.documentElement.scrollWidth - innerWidth }; })()`);
  ok(chk.h >= 44 && chk.over <= 0, "390 치수: " + JSON.stringify(chk));
  await desk();
});

await test(23, "복습 · 단계 시험 카드 ▲ 바로 올리기 — 앞면 · 뒷면 어디서나, 채점 · 복습 간격 그대로, 다음 카드로 · 끝 요약에 「바로 올림」", async () => {
  await open("#review");
  await ev(`document.querySelector('[data-rv="quick"]').click(), true`);
  await waitFor(`document.querySelector('[data-rvup]')`, 4000, "카드의 바로 올리기");
  const a = await ev(`RV.queue[RV.i]`), L = await lvOf(a);
  await ev(`document.querySelector('[data-rvup]').click(), true`);   /* 앞면 */
  await waitFor(`(window.__fakeDocs()["progress/${a}"] || {}).data?.level === ${L + 1}`, 4000, "앞면에서 올림");
  ok(await ev(`RV.queue[RV.i] !== ${JSON.stringify(a)} && RV.stats.ok + RV.stats.mid + RV.stats.bad === 0 && RV.direct === 1`), "다음 카드 · 채점 수 그대로");
  ok(!(await doc(`progress/${a}`)).srs, "복습 간격을 건드림");
  await sleep(650);
  await ev(`(() => { while (RV.i < RV.queue.length && rvIsExec(RV.queue[RV.i])) RV.i++; render(); return true; })()`);   /* 실행 카드(③)는 뒤집기가 없다 — 뜻 카드로 */
  await ev(`document.querySelector('.rv-dock [data-rv="flip"]').click(), true`);   /* 뒷면 */
  await waitFor(`document.querySelector('.rv-dock [data-rv="ok"]') && document.querySelector('[data-rvup]')`, 4000, "뒷면의 바로 올리기");
  const b = await ev(`RV.queue[RV.i]`), Lb = await lvOf(b);
  await ev(`document.querySelector('[data-rvup]').click(), true`);
  await waitFor(`(window.__fakeDocs()["progress/${b}"] || {}).data?.level === ${Lb + 1}`, 4000, "뒷면에서 올림");
  ok(await ev(`!RV.flipped && RV.direct === 2`), "다음 카드 앞면으로");
  /* 단계 시험(① → ②) — 같은 단추, 끝 요약 */
  await ev(`location.hash = "stage", true`); await sleep(200);
  await ev(`S.stage = 1; render(); stageStart(stagePool(1).slice(0, 2).map(t => t.id), 1); true`);
  await waitFor(`RV.mode === "stage" && document.querySelector('[data-rvup]')`, 4000, "단계 시험 카드");
  const c = await ev(`RV.queue[0]`), d = await ev(`RV.queue[1]`);
  await sleep(650);   /* 앞 올리기의 두 번 누름 막기(0.6초)가 지난 뒤 */
  await ev(`document.querySelector('[data-rvup]').click(), true`); await sleep(650);
  await ev(`document.querySelector('[data-rvup]').click(), true`);
  await waitFor(`/시험 없이 바로 올림 2개/.test(document.body.innerText)`, 4000, "단계 시험 끝 요약");
  await waitFor(`[${JSON.stringify(c)}, ${JSON.stringify(d)}].every(id => (window.__fakeDocs()["progress/" + id] || {}).data?.level === 2)`, 4000, "단계 시험 바로 올림 저장");
  ok(/2개 중 2개가 다음 단계로/.test(await ev(`document.body.innerText`)), "승급 수");
});

await test(24, "명령 시험(③ → ④) — 줄마다 「시험 없이 바로 ④ 실행」, 채점 없이 올라가고 다시 안 올라감", async () => {
  await open("#stage");
  await ev(`S.stage = 3; render(); true`);
  await waitFor(`document.querySelector('[data-thentest]')`, 4000, "명령 시험 단추");
  await ev(`document.querySelector('[data-thentest]').click(), true`);
  await waitFor(`document.querySelector('[data-bup="shoot-01"]')`, 4000, "줄의 바로 올리기");
  await ev(`document.querySelector('[data-bup="shoot-01"]').click(), true`);
  await waitFor(`(window.__fakeDocs()["progress/shoot-01"] || {}).data?.level === 4`, 4000, "④ 저장");
  ok(/시험 없이 바로 올렸어요/.test(await ev(`document.body.innerText`)) && !(await ev(`document.querySelector('[data-bup="shoot-01"]')`)), "줄 표시 · 단추 사라짐");
  const p = await doc("progress/shoot-01");
  ok(/명령 시험/.test(p.history.at(-1).how) && !p.cmd, "이력 · 명령 칸 비움: " + JSON.stringify(p));
});

/* 25 저장 실패 · 다시 누름 · 다른 곳에서 바뀜 · 채점과 겹침 (2026-12-20 검수 — 실패에도 진도가 오르거나, 다시 누르면 두 단계 건너뛰거나, 채점이 옛 사본으로 덮던 일) */
await test(25, "▲ 저장 실패면 단계 · 카드 그대로 → 다시 누르면 한 단계만 · 다른 곳에서 먼저 바뀌면 안 올림 · 올리는 동안 같은 단어 채점 막음", async () => {
  await open("#home");
  await waitFor(`document.querySelector('#vo-quick [data-act="qup"]')`, 4000, "올리기 단추");
  const J = JSON.stringify, qup = `document.querySelector('#vo-quick [data-act="qup"]')`;
  const a = await ev(`${qup}.dataset.id`), L = await ev(`lv(${J(a)})`);
  const h0 = ((await doc(`progress/${a}`)) || {}).history?.length || 0;
  /* ① 서버 저장 실패 — 알림만, 단계 · 카드 · 서버 그대로, 단추는 다시 눌림 */
  await ev(`localStorage.setItem("__fail", JSON.stringify({ update: "progress/", insert: "progress/" })), true`);
  await ev(`${qup}.click(), true`);
  await waitFor(`/못 올렸어요/.test(document.querySelector("#toast")?.textContent || "")`, 4000, "실패 알림");
  ok(await ev(`lv(${J(a)}) === ${L} && ${qup}.dataset.id === ${J(a)} && !${qup}.disabled && voUpBusy.size === 0`), "실패했는데 단계 · 카드가 바뀌거나 단추가 잠김");
  ok((((await doc(`progress/${a}`)) || { level: 1 }).level || 1) === L, "실패했는데 서버 단계가 바뀜");
  /* 다시 — 연달아 두 번 눌러도 한 단계 · 이력 한 줄 */
  await ev(`localStorage.removeItem("__fail"), true`); await sleep(650);
  await ev(`(() => { ${qup}.click(); ${qup}.click(); return true; })()`);
  await waitFor(`(window.__fakeDocs()["progress/${a}"] || {}).data?.level === ${L + 1}`, 4000, "다시 눌러 저장");
  await sleep(800);
  const pa = await doc(`progress/${a}`);
  ok(pa.level === L + 1 && (pa.history || []).length === h0 + 1, "두 단계 건너뜀 · 이력 여러 줄: " + J(pa));
  /* ② 다른 곳(기기)에서 먼저 올림 — 이 화면은 아직 모름 → 서버 값 위에 또 올리지 않음 */
  const b = await ev(`${qup}.dataset.id`), Lb = await ev(`lv(${J(b)})`);
  ok(b !== a, "다음 카드로 안 넘어감");
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")), p = "progress/${b}"; d[p] = { data: { ...(d[p]?.data || {}), level: ${Lb + 1} }, updated_at: new Date().toISOString() }; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await sleep(650);
  await ev(`${qup}.click(), true`);
  await waitFor(`/다른 곳에서 이미/.test(document.querySelector("#toast")?.textContent || "")`, 4000, "다른 곳에서 바뀜 알림");
  ok((await doc(`progress/${b}`)).level === Lb + 1, "다른 곳에서 올린 단계 위에 또 올림");
  /* ③ 올리는 동안(서버 느림) 같은 단어 채점 — 막고 알림, 채점 수 · 복습 간격 안 바뀜 */
  await open("#review");
  await ev(`document.querySelector('[data-rv="quick"]').click(), true`);
  await waitFor(`document.querySelector('[data-rvup]')`, 4000, "복습 카드의 바로 올리기");
  const c = await ev(`RV.queue[RV.i]`), Lc = await ev(`lv(${J(c)})`);
  await ev(`localStorage.setItem("__latp", JSON.stringify({ "progress/": 1500 })), true`);
  await ev(`document.querySelector('[data-rvup]').click(), true`);
  await waitFor(`voUpBusy.has(${J(c)})`, 2000, "올리는 중");
  await ev(`RV.flipped = true; rvGrade("ok"); true`);
  ok(await ev(`RV.queue[RV.i] === ${J(c)} && RV.stats.ok === 0 && /올리는 중/.test(document.querySelector("#toast")?.textContent || "")`), "올리는 동안 채점이 넘어감");
  await waitFor(`(window.__fakeDocs()["progress/${c}"] || {}).data?.level === ${Lc + 1}`, 6000, "올림 저장");
  await ev(`localStorage.removeItem("__latp"), true`); await sleep(400);
  const pc = await doc(`progress/${c}`);
  ok(pc.level === Lc + 1 && !pc.srs, "채점이 옛 사본으로 덮거나 복습 간격을 씀: " + J(pc));
});

console.log(`\n${results.filter(r => r[2] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[2] === "통과") ? 0 : 1);
