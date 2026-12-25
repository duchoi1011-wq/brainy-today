#!/usr/bin/env node
/* 참고 페이지 두 레퍼런스(🎬 내 촬영방식 · 📌 주제별)와 「🔎 이 대본이 나온 길」의 🧭 흐름 · 🎬 합친 적용 (2026-12-23).
   서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/ct/refmix.mjs
   1 #refpage 내 촬영방식 — 브랜드 콘셉트 refs 먼저 · 대본 base 는 같은 것 한 번(짧은 주소도 같게) · 이름 같은 것은 합침 · 임시안 묶음 · 기존 칸 그대로
   2 #refpage 주제별 — 원본 링크(http(s)만) · 대본/연출/촬영 · 합친 장면 접힘 · 「이 대본 보기」 → 그 카드 · 없는 대본 목록
   3 대본 카드 — pages 있는 것만 「📌 참고 페이지에서 보기」 → 참고 페이지의 그 대본
   4 🔎 칸 — 🧭 흐름 6단계 · 댓글은 안쪽 접힘 · fx:flow 중복 줄 빠짐 · 합친 적용 · 다시 그려도 펼친 채 · 관제와 같은 글 · v 없는 흐름만 있는 why
   5 콘셉트 · 페이지 없는 브랜드 — 빈 안내 · 기존 칸 그대로        모든 칸: 이스케이프 · 가로 넘침 없음 · 390 터치 44px */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const XSS = "<img src=x onerror=window.__xss=1>";
const BASE_A = { title: "꾸민 관찰 채널", url: "https://www.youtube.com/watch?v=aaaaaaaaaaa", source: "유튜브", writing: "질문으로 열기", direction: "고정 카메라 관찰", shoot: "삼각대 하나 · 자연광" };
const BASE_A2 = Object.assign({}, BASE_A, { url: "https://youtu.be/aaaaaaaaaaa" });   // 같은 영상 짧은 주소
const BASE_NOURL = { title: "꾸민 다큐 프로그램", source: "방송", direction: "내레이션 최소", shoot: "롱테이크" };   // base.url 은 없을 수 있다
const BASE_SAME = { title: "꾸민 닮은 채널", url: "https://example.com/like", source: "웹", shoot: "손 카메라" };   // 브랜드 콘셉트 refs 이름과 같음
const TOPIC1 = [{ title: XSS + "꾸민 주제 영상 1", url: "https://www.youtube.com/watch?v=ttttttttttt", source: "유튜브 · 꾸민 채널", writing: "숫자로 첫 줄", direction: "전후 비교 컷", shoot: "위에서 내려 찍기" },
  { title: "나쁜 링크 글", url: "javascript:window.__xss=2", source: "블로그", writing: "목록형 정리", direction: "", shoot: "" }];
const MIX1 = [{ scene: "0:00 도입", writing: "숫자 질문", direction: "고정 관찰 + 전후 비교", shoot: "삼각대 · 위에서" }, { scene: "0:20 본론", writing: "목록 3개", direction: "컷 빠르게", shoot: "손 카메라" }];
const FLOW1 = { axis: "꾸민 축단어", seeds: ["씨앗 가", "씨앗 나", "씨앗 다"], keyword: "씨앗 나", reason: "검색 1,200 · 댓글에 질문이 많음",
  comments: [{ url: "https://www.youtube.com/watch?v=ccccccccccc&lc=1", text: XSS + "이거 진짜 되나요?", signal: "질문" }, { url: "javascript:alert(1)", text: "저도 해 봤어요", signal: "공감" }],
  material: "꾸민 소재 — 3일 관찰 기록", concept: "관찰 다큐" };
const WHY1 = { v: 1, mode: "live", at: "2026-12-23T08:00:00+09:00", by: "시험", sum: "꾸민 요약 한 줄",
  keyword: [{ t: "씨앗 나 — 흐름에서 온 줄", k: "made", fx: "flow" }, { t: "꾸민 키워드 따로 적은 줄", k: "prior" }],
  pick: [{ t: "흐름 중복 고른 이유", k: "made", fx: "flow" }, { t: "따로 고른 이유", k: "made" }],
  refs: [], borrow: [{ from: "꾸민 주제 영상 1", what: "첫 줄", to: "0:00", k: "made" }],
  pages: { base: [BASE_A, BASE_NOURL, BASE_SAME], topic: TOPIC1, mix: MIX1 }, flow: FLOW1 };
const WHY2 = { v: 1, mode: "retro", at: "2026-12-22T08:00:00+09:00", sum: "두 번째", pages: { base: [BASE_A2, BASE_NOURL], topic: [{ title: "주제 2 글", url: "https://example.com/t2", source: "웹", direction: "인터뷰" }], mix: [] } };
const WHY3 = { flow: { keyword: "흐름만 있는 키워드", comments: [], concept: "" } };   // v 없음 · 흐름만
const WHY_TMP = { v: 1, mode: "live", pages: { base: [{ title: "임시 촬영 참고", url: "https://example.com/tmp", shoot: "폰 세로" }], topic: [], mix: [] } };
const SC = (n, x) => Object.assign({ id: "R" + n, rec: "R" + n, title: "꾸민 대본 " + n, status: "컨펌 대기", concept: "관찰 다큐", meta: "형식: 꾸밈", summary: "- 한 줄", script: "| 시간 | 말 |\n|---|---|\n| 0:00 | 꾸민 |" }, x);
const SCR = { updatedAt: iso(-3600000), items: [SC(1, { why: WHY1 }), SC(2, { why: WHY2 }), SC(3, { why: WHY3, concept: "" }), SC(4, { concept: "임시안 · 촬영 콘셉트 미정", why: WHY_TMP }), SC(5, { concept: "부엌 콘셉트" })] };
const CTB = { id: "t1", name: "시험 채널", order: 1, one: "꾸민 한 줄", target: "꾸민 타깃",
  concepts: [{ id: "c1", title: "관찰 다큐", on: true, shoot: "꾸민 촬영 방식 — 고정 카메라로 하루를 따라간다. " + XSS, refs: [{ name: "꾸민 닮은 채널", what: "관찰 구성" }] },
    { id: "c2", title: "부엌 콘셉트", on: false, shoot: "", refs: [] }] };
const CTB2 = { id: "t2", name: "빈 채널", order: 2, one: "꾸민", target: "꾸민" };
const SEED = { "ct.data/t1": CTB, "ct.data/t1.script": SCR, "ct.set/t1": { updatedAt: iso(-3600000), seeds: [{ word: "꾸민 씨앗" }], pin: { "꾸민 씨앗": 1 } },
  "ct.data/t1.auto": { status: "보류", reqAt: "x", upto: "script", startedAt: iso(-1800000), doneAt: iso(-60000), stages: [{ id: "search", name: "콘텐츠 찾기", status: "끝" }, { id: "script", name: "대본", status: "보류", note: "근거 부족 — 꾸민 키워드에 실제 댓글 반응이 없음" + XSS }] },
  "ct.data/t2": CTB2, "ct.data/t2.script": { updatedAt: iso(-3600000), items: [SC(9)] }, "ct.set/t2": { updatedAt: iso(-3600000) },
  "cw.data/main": { at: iso(-5000), checks: [], brands: [{ id: "t1", name: "시험 채널", team: { id: "t1", name: "시험", state: "쉼" }, works: [], channels: [], plan: { at: iso(-60000), weekly: { week: "2026-12-21", n: 1, at: iso(-3600000), skipped: "꾸민 사유 — 비교할 영상이 하나뿐" + XSS }, scripts: [{ id: "R1", key: "R1", title: "꾸민 대본 1", status: "컨펌 대기", state: "컨펌 대기", concept: "관찰 다큐", week: "", conf: "", at: iso(-3600000) }] } }] },
  "cw.data/alive": { at: iso(-5000) } };

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch({ width: 1280, height: 900 });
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
async function open(path, w) {
  await size(w);
  await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(SEED))}); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(400);
}
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const safeAll = async () => {
  const r = await ev(`({ xss: window.__xss || 0, imgs: document.querySelectorAll("#view img[src=x]").length, bad: [...document.querySelectorAll("#view a[href]")].filter(a => /^\\s*javascript:/i.test(a.getAttribute("href"))).length,
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth })`);
  ok(!r.xss && !r.imgs && !r.bad, "이스케이프 · 링크 " + JSON.stringify(r));
  ok(r.over <= 0, "가로 넘침 " + r.over + "px");
};
/* 390 터치: 새로 만든 누를 곳(요약 줄 · 단추)이 44px 이상 */
const small = sel => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x => x.offsetParent).map(x => [x.textContent.trim().slice(0, 24), Math.round(x.getBoundingClientRect().height)]).filter(a => a[1] < 44)`);
const text = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).innerText || ""`);

for (const w of [1280, 390]) {
  await test(`${w} 1 참고 페이지 — 🎬 내 촬영방식 (콘셉트별 한 벌 · 같은 것 한 번)`, async () => {
    await open("/content-plan/index.html?b=t1#refpage", w);
    await waitFor(`document.querySelector("#rmx-base") && document.querySelectorAll("#rmx-topic [data-sk]").length`, 10000, "참고 페이지 두 칸");
    const r = await ev(`(() => { const s = document.querySelector("#rmx-base"), cs = [...s.querySelectorAll(".rmx-c")];
      const hs = [...document.querySelectorAll("#view section.card h3")].map(h => h.textContent), i = hs.indexOf("🎬 내 촬영방식 레퍼런스");
      return { order: i < 0 ? hs : hs.slice(i, i + 3), names: cs.map(c => c.querySelector(".it-h b").textContent),
        first: cs[0] && cs[0].innerText, det: cs[0] && cs[0].querySelector("details") && cs[0].querySelector("details").open, imgs: s.querySelectorAll("img").length }; })()`);
    ok(r.order[0] === "🎬 내 촬영방식 레퍼런스" && r.order[1] === "📌 주제별 레퍼런스" && r.order[2] === "참고 페이지", "칸 순서: " + r.order.join(" | "));
    ok(r.names.join("|") === "🧭 관찰 다큐|🧭 부엌 콘셉트|🧭 임시안 · 촬영 콘셉트 미정", "콘셉트 묶음: " + r.names.join("|"));
    ok(/켜짐/.test(r.first) && /대본 2편/.test(r.first) && /꾸민 촬영 방식/.test(r.first) && /<img src=x/.test(r.first) && !r.imgs, "관찰 다큐 머리: " + r.first.slice(0, 160));
    ok(r.det === false, "레퍼런스 목록이 처음부터 펼쳐짐");
    await ev(`document.querySelector("#rmx-base .rmx-c details").open = true; true`); await sleep(120);
    const li = await ev(`[...document.querySelectorAll("#rmx-base .rmx-c")[0].querySelectorAll("li")].map(l => l.innerText.replace(/\\s+/g, " ").trim())`);
    ok(li.length === 3, "관찰 다큐 레퍼런스 줄 수 " + li.length + ": " + li.join(" / "));
    ok(/^꾸민 닮은 채널/.test(li[0]) && /브랜드 콘셉트/.test(li[0]) && /대본 1편에서 씀/.test(li[0]) && /관찰 구성/.test(li[0]) && /손 카메라/.test(li[0]), "이름 같은 것 합침: " + li[0]);
    ok(li.filter(l => /꾸민 관찰 채널/.test(l)).length === 1 && /대본 2편에서 씀/.test(li.find(l => /꾸민 관찰 채널/.test(l))), "짧은 주소도 같은 것으로 한 번: " + li.join(" / "));
    ok(/꾸민 다큐 프로그램/.test(li.join()) && /대본 2편에서 씀/.test(li.find(l => /꾸민 다큐 프로그램/.test(l))), "주소 없는 base");
    const links = await ev(`[...document.querySelectorAll("#rmx-base a")].map(a => [a.textContent, a.target, a.rel])`);
    ok(links.length === 3 && links.every(l => l[1] === "_blank" && /noopener/.test(l[2])), "링크: " + JSON.stringify(links));
    const off = await ev(`document.querySelectorAll("#rmx-base .rmx-c")[1].innerText`);
    ok(/꺼짐/.test(off) && /촬영 방식이 비어 있어요/.test(off), "꺼진 콘셉트: " + off);
    const tmp = await ev(`document.querySelectorAll("#rmx-base .rmx-c")[2].innerText`);
    ok(/임시안 · 콘셉트 미정/.test(tmp) && /대본 1편/.test(tmp), "임시안 묶음: " + tmp);
    await ev(`render(); true`); await sleep(150);
    ok(await ev(`document.querySelector("#rmx-base .rmx-c details").open`), "다시 그리니 접힘");
    ok(await ev(`/기준단어마다|정체성 소재/.test(document.getElementById("view").innerText) || !!document.querySelector("[data-act=chanfind]")`), "기존 참고 페이지 칸이 사라짐");
    await safeAll();
    if (w === 390) { const s = await small("#rmx-base details>summary, #rmx-topic details>summary, #rmx-topic .btn"); ok(!s.length, "44px 안 됨: " + JSON.stringify(s)); }
    noErrors();
  });
  await test(`${w} 2 참고 페이지 — 📌 주제별 · 「이 대본 보기」 → 그 카드`, async () => {
    await open("/content-plan/index.html?b=t1#refpage", w);
    await waitFor(`document.querySelectorAll("#rmx-topic [data-sk]").length`, 10000, "주제별 칸");
    const r = await ev(`(() => { const s = document.querySelector("#rmx-topic"), its = [...s.querySelectorAll("[data-sk]")];
      return { head: s.querySelector(".card-h .n").textContent, keys: its.map(x => x.dataset.sk), one: its[0].innerText.replace(/\\s+/g, " "), mixOpen: its[0].querySelector("details").open,
        links: [...its[0].querySelectorAll("ul a")].map(a => a.getAttribute("href")), none: (s.querySelector(":scope>details") || {}).innerText || "" }; })()`);
    ok(r.head === "대본 2 / 5", "머리 수: " + r.head);
    ok(r.keys.join() === "R1,R2", "주제 레퍼런스 대본: " + r.keys);
    ok(/🧭 관찰 다큐/.test(r.one) && /🔑 씨앗 나/.test(r.one) && /꾸민 소재 — 3일 관찰 기록/.test(r.one), "태그 · 소재: " + r.one.slice(0, 200));
    ok(/<img src=x onerror=window.__xss=1>꾸민 주제 영상 1/.test(r.one) && /대본 숫자로 첫 줄/.test(r.one) && /연출 전후 비교 컷/.test(r.one) && /촬영 위에서 내려 찍기/.test(r.one), "주제 원본 · 쓴 법: " + r.one.slice(0, 300));
    ok(/나쁜 링크 글/.test(r.one) && r.links.length === 1 && /^https:/.test(r.links[0]), "링크는 http(s)만: " + JSON.stringify(r.links));
    ok(r.mixOpen === false && /합친 장면 2 — 내 촬영방식 \+ 이 주제/.test(r.one) && /내 촬영방식 3곳과 합침/.test(r.one), "합친 장면 접힘");
    ok(/주제 레퍼런스가 아직 없는 대본 3편/.test(r.none), "없는 대본 목록: " + r.none);
    await ev(`document.querySelector('#rmx-topic [data-sk="R1"] details').open = true; true`); await sleep(120);
    const mix = await ev(`document.querySelector('#rmx-topic [data-sk="R1"] details').innerText.replace(/\\s+/g, " ")`);
    ok(/0:00 도입/.test(mix) && /고정 관찰 \+ 전후 비교/.test(mix) && /0:20 본론/.test(mix), "합친 장면: " + mix);
    await safeAll();
    await ev(`document.querySelector('#rmx-topic [data-sk="R2"] [data-act=scgo]').click(); true`);
    await waitFor(`location.hash === "#script" && document.querySelector('#view [data-sk="R2"]')`, 5000, "대본 칸으로");
    await sleep(700);
    const at = await ev(`(() => { const el = document.querySelector('#view [data-sk="R2"]'), hd = document.querySelector("header"), nv = document.querySelector("#view .sc-nav"), t = el.getBoundingClientRect().top,
        hb = Math.max(hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0, nv ? nv.getBoundingClientRect().bottom : 0);   /* 한 편씩 고르기 줄(2026-12-25)이 있으면 그 밑 */
      return { d: Math.round(t - hb), lit: el.classList.contains("scjump"), card: el.matches("section.card"), n: document.querySelectorAll("#view .sc-card").length }; })()`);
    ok(at.card && at.n === 1 && at.d >= 0 && at.d < 60, "대본 카드 자리: " + JSON.stringify(at));
    await ev(`history.back(); true`); await sleep(500);
    ok(await ev(`location.hash === "#refpage"`), "뒤로가 참고 페이지로 안 감: " + await ev(`location.hash`));
    noErrors();
  });
  await test(`${w} 3 대본 카드 — 「📌 참고 페이지에서 보기」 → 그 대본 주제 레퍼런스`, async () => {
    await open("/content-plan/index.html?b=t1#script", w);
    await waitFor(`document.querySelector('#view .sc-card') && (document.querySelector('.sc-nav .sc-cnt') || {}).textContent === '1/5'`, 10000, "대본 카드 · 고르기 5편");   /* 2026-12-25 한 편씩 — 카드는 고른 한 편만, 하나씩 골라 본다 */
    const has = [];
    for (const k of ["R1", "R2", "R3", "R4", "R5"]) { await ev(`scSelect("${k}"); true`); await sleep(80); has.push(await ev(`!!document.querySelector('#view .sc-card[data-sk="${k}"] [data-act=scgo][data-to=refpage]')`)); }
    ok(has.join() === "true,true,false,false,false", "단추 있는 카드: " + has);
    await ev(`scSelect("R2"); true`); await sleep(80);
    await ev(`document.querySelector('#view [data-sk="R2"] [data-act=scgo]').click(); true`);
    await waitFor(`location.hash === "#refpage" && document.querySelector('#rmx-topic [data-sk="R2"]')`, 5000, "참고 페이지로");
    await sleep(700);
    const at = await ev(`(() => { const el = document.querySelector('#rmx-topic [data-sk="R2"]'), hd = document.querySelector("header"), hb = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
      return Math.round(el.getBoundingClientRect().top - hb); })()`);
    ok(at >= 0 && at < 60, "주제 레퍼런스 자리 " + at);
    if (w === 390) { const s = await small("#view [data-act=scgo]"); ok(!s.length, "44px 안 됨: " + JSON.stringify(s)); }
    noErrors();
  });
}
let planBody = "";
for (const w of [1280, 390]) {
  await test(`${w} 4 🔎 칸 — 🧭 흐름 · 🎬 합친 적용 · 중복 줄 빠짐`, async () => {
    await open("/content-plan/index.html?b=t1#script", w);
    const D = `document.querySelector('#view [data-sk="R1"] details.swhy')`;
    await waitFor(D, 10000, "R1 🔎 칸");
    ok(/꾸민 요약 한 줄/.test(await ev(`${D}.querySelector("summary").textContent`)), "접힌 줄");
    await ev(`${D}.open = true; true`); await sleep(150);
    const r = await ev(`(() => { const d = ${D};
      return { h5: [...d.querySelectorAll("h5")].map(h => h.textContent), steps: [...d.querySelectorAll(".swflow>li .swst")].map(x => x.textContent), on: [...d.querySelectorAll(".swseed.on")].map(x => x.textContent),
        inner: [...d.querySelectorAll("details.swin")].map(x => [x.querySelector("summary").textContent, x.open]), body: d.querySelector(".swb").innerText.replace(/\\s+/g, " "), imgs: d.querySelectorAll("img").length }; })()`);
    ok(r.h5.slice(0, 2).join("|") === "🧭 키워드에서 대본까지|🎬 두 레퍼런스를 합친 대본 · 연출" && r.h5.includes("① 브랜드 · 촬영 콘셉트 · 보는 사람") === false, "칸 제목: " + r.h5.join("|"));
    ok(r.steps.join("|") === "축단어|씨앗 후보|고른 키워드|영상 · 실제 댓글|소재|촬영 콘셉트", "흐름 단계: " + r.steps.join("|"));
    ok(r.on.join() === "씨앗 나", "고른 키워드 표시: " + r.on);
    ok(JSON.stringify(r.inner) === JSON.stringify([["반응 근거 댓글 2개", false], ["🎬 내 촬영방식 레퍼런스 3", false], ["📌 이 주제 레퍼런스 2", false]]), "안쪽 접기: " + JSON.stringify(r.inner));
    ok(/내 촬영방식 3 \+ 이 주제 2 → 합친 장면 2/.test(r.body) && /0:00 도입/.test(r.body), "합친 적용: " + r.body.slice(0, 300));
    ok(!/흐름에서 온 줄|흐름 중복 고른 이유/.test(r.body) && /꾸민 키워드 따로 적은 줄/.test(r.body) && /따로 고른 이유/.test(r.body), "fx:flow 줄이 또 보이거나 다른 줄이 빠짐");
    ok(/검색 1,200 · 댓글에 질문이 많음/.test(r.body) && /꾸민 소재 — 3일 관찰 기록/.test(r.body) && /🧭 관찰 다큐/.test(r.body), "이유 · 소재 · 콘셉트");
    ok(!r.imgs, "이스케이프");
    if (w === 1280) planBody = await ev(`${D}.querySelector(".swb").innerText.replace(/\\s+/g, " ").trim()`);   // 안쪽은 접힌 채 (관제와 견줌)
    await ev(`${D}.querySelector("details.swin").open = true; true`); await sleep(120);
    const cm = await ev(`(() => { const x = ${D}.querySelector("details.swin"); return { t: x.innerText.replace(/\\s+/g, " "), a: [...x.querySelectorAll("a")].map(a => a.getAttribute("href")) }; })()`);
    ok(/질문/.test(cm.t) && /“<img src=x onerror=window.__xss=1>이거 진짜 되나요\?”/.test(cm.t) && /공감/.test(cm.t) && cm.a.length === 1 && /^https:/.test(cm.a[0]), "댓글: " + JSON.stringify(cm));
    await ev(`render(); true`); await sleep(200);
    ok(await ev(`${D}.open && ${D}.querySelector("details.swin").open`), "다시 그리니 접힘");
    await ev(`scSelect("R3"); true`); await sleep(120);   /* 한 편씩 — 고른 대본만 그려진다 */
    const D3 = `document.querySelector('#view [data-sk="R3"] details.swhy')`;
    const r3 = await ev(`(() => { const d = ${D3}; d.open = true; return { s: d.querySelector("summary").textContent, b: d.querySelector(".swb").innerText }; })()`);
    ok(/키워드 「흐름만 있는 키워드」/.test(r3.s) && !/아직 기록 없음/.test(r3.s) && !/만들 때 적은 기록|나중에 자료와 대조/.test(r3.b) && !/기록 없음/.test(r3.b), "v 없는 흐름만 있는 why: " + r3.s + " / " + r3.b);
    await ev(`scSelect("R5"); true`); await sleep(120);
    const r5 = await ev(`document.querySelector('#view [data-sk="R5"] details.swhy summary').textContent`);
    ok(/아직 기록 없음/.test(r5), "why 없는 대본: " + r5);
    await safeAll();
    if (w === 390) { const s = await small("#view details.swin>summary"); ok(!s.length, "44px 안 됨: " + JSON.stringify(s)); }
    noErrors();
  });
}
for (const w of [1280, 390]) await test(`${w} 4b 관제 #b — 같은 🔎 칸 · 같은 글`, async () => {
  await open("/brainy-today/cw/index.html#b/t1", w);
  const ROW = `(() => { const r = [...document.querySelectorAll(".orow")].find(x => x.querySelector("b")?.textContent === "꾸민 대본 1"); return r && r.nextElementSibling && r.nextElementSibling.matches("details.swhy") ? r.nextElementSibling : null; })()`;
  await waitFor(`${ROW} && !/불러오는 중/.test(${ROW}.textContent)`, 10000, "관제 R1 🔎 칸");
  await ev(`(${ROW}).open = true; true`); await sleep(150);
  const b = await ev(`(${ROW}).querySelector(".swb").innerText.replace(/\\s+/g, " ").trim()`);
  ok(b === planBody, "기획 앱과 글이 다름\n  관제: " + b.slice(0, 200) + "\n  기획: " + planBody.slice(0, 200));
  ok(!(await ev(`window.__xss || 0`)), "이스케이프");
  await ev(`[...(${ROW}).querySelectorAll("details.swin")].forEach(d => d.open = true); true`); await sleep(150);
  ok(await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`), "가로 넘침");
  noErrors();
});
for (const w of [1280, 390]) {
  await test(`${w} 5 콘셉트 · 페이지 없는 브랜드 — 빈 안내 · 기존 칸 그대로`, async () => {
    await open("/content-plan/index.html?b=t2#refpage", w);
    await waitFor(`document.querySelector("#rmx-base") && document.querySelector("#rmx-topic")`, 10000, "두 칸");
    const b = await text("#rmx-base"), t = await text("#rmx-topic");
    ok(/아직 촬영 콘셉트가 없어요/.test(b) && /컨셉 정하러 가기/.test(b) && /🧭 관찰 다큐 브랜드 콘셉트에 없음 대본 1편/.test(b.replace(/\s+/g, " ")) && /닮은 채널 · 영상이 아직 없어요/.test(b), "내 촬영방식 빈 안내: " + b);
    ok(/아직 주제 레퍼런스가 적힌 대본이 없어요/.test(t) && /대본 0 \/ 1/.test(t), "주제별 빈 안내: " + t);
    ok(await ev(`!!document.querySelector("[data-act=chanfind]")`), "기존 참고 페이지 찾기 단추가 사라짐");
    await safeAll();
    noErrors();
  });
}

for (const w of [1280, 390]) {
  await test(`${w} 6 멈춘 이유 — 🚀 자동 진행 보류 · 관제 월요일 초안 못 만든 이유`, async () => {
    await open("/content-plan/index.html?b=t1#sum", w);
    await waitFor(`document.querySelector(".auto-steps")`, 10000, "자동 진행 단계");
    const a = await ev(`(() => { const c = document.querySelector(".auto-steps").closest(".auto-card"); return { t: c.innerText.replace(/\\s+/g, " "), imgs: c.querySelectorAll("img").length }; })()`);
    ok(/⏸ 대본/.test(a.t) && /⏸ 보류 — 대본/.test(a.t) && /근거 부족 — 꾸민 키워드에 실제 댓글 반응이 없음/.test(a.t) && /다른 씨앗 · 키워드로 🚀 다시 시작/.test(a.t) && !a.imgs, "보류 이유: " + a.t.slice(0, 400));
    await safeAll(); noErrors();
    await open("/brainy-today/cw/index.html#b/t1", w);
    await waitFor(`/월요일 초안/.test(document.body.innerText)`, 10000, "관제 월요일 초안 이유");
    const t = await ev(`document.body.innerText.replace(/\\s+/g, " ")`);
    ok(/⚠ 12\/21 주 월요일 초안 3편 중 1편만 — 꾸민 사유 — 비교할 영상이 하나뿐<img/.test(t) && !(await ev(`window.__xss || 0`)), "관제 이유: " + (t.match(/.{0,20}월요일 초안.{0,80}/) || [""])[0]);
    noErrors();
  });
}

server.close(); chrome.close && chrome.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
