#!/usr/bin/env node
/* 🎛 템플릿 워크플로우 (content-tplflow.js · 2026-12-28 동욱 「드리미처럼 워크플로우로 … 소재와 탬플릿 프롬프트 등을 넣는 방식」) — 조립한 앱(../content-plan/index.html) 그대로 머리 없는 Chrome.
   서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/ct/tplflow.mjs
   1 입구 줄 → 창(폰 두 칸 · 넓은 화면 나란히) · 💡 추천 먼저 · 칸에 맞는 것만 · 찾기 · 넘침 · 44px · Esc
   2 전체 📝·🎬 · 쓸 층 · 추천 구간 · 구간 📝/🎬 따로 · 대본 · 연출 지시 · 구간 소재 · 내 소재(직접 · 기존 자료) · 추가 지침 → 미리보기 → 적용 (서버 tplApply.R1 · R2 · 컨펌 그대로)
   3 다시 열기 · 🎬 만 빼기(손대지 않은 칸 그대로) · 예전 구간 창 저장에도 대본 지시 · 소재 남음
   4 다른 곳에서 바뀐 칸 → 덮어쓰지 않고 다시 불러오기(겹친 글은 남겨 둠)   5 자세히 보기 위 「칸에 사용」 · ✍️ 첨삭 칸 채우기 · ?tf=1 바로 열기
   6 1366×900 · 390 — 적용 단추가 화면 안 · 눌림 · 세부 칸을 눌러도 보던 자리 그대로   7 층만 있던 대본: 다른 칸 바꿔도 세부 그대로 · 🎬 빼기 실제로 빠짐 · 방향만 써도 저장
   8 구간 📝 칸엔 대본 몫만 · 대본만 템플릿은 연출 없음 · 옛 구간(자막 id) 🎬 칸 · 💡 추천 + 다른 후보 · 그림 없는 카드 한 줄 · 결합 결과 복사(원고 대조)
   9 브랜드가 바뀌면 적용 막음 · 첨삭 칸 쓰던 글 안 자름 (2026-12-28 검수 보완) */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { writeFileSync } from "node:fs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();

const brand = (id, name, order) => ({ id, name, handle: "@" + id, order, one: "꾸민 한 줄", target: "꾸민 타깃",
  identity: { axes: ["축가"], pillars: [], needs: ["꾸민 욕구"] }, products: [{ name: "상품1", what: "꾸민 상품", share: 5 }],
  roles: [{ name: "풀링", what: "모으기" }], stages: [{ name: "궁금", what: "왜?" }], concepts: [], profileAt: iso(-86400000) });
const KW = { updatedAt: iso(-3600000), seeds: [{ word: "가단어", at: iso(-3600000) }], items: [{ kw: "가단어 연관", kind: "정체성", total: 500, seed: ["가단어"], comp: "낮음" }] };
const SCR = { updatedAt: iso(-3600000), items: [{ id: "R1", rec: "R1", title: "꾸민 대본 하나", status: "컨펌 대기", summary: "꾸민 요약", script: "꾸민 대본 줄" }] };
const LAYERS = [{ id: "script", name: "📝 대본", short: "대본" }, { id: "scene", name: "🎥 장면 연출", short: "장면", subs: [{ id: "angle", name: "구도·각도" }, { id: "camera", name: "카메라 움직임" }] },
  { id: "caption", name: "💬 자막과 효과", short: "자막" }, { id: "look", name: "🎨 룩", short: "룩" }];
const OPT = (id, name, has, layers, extra) => Object.assign({ id, name, has, layers, frames: [], origin: { kind: "made" }, use: { fits: "꾸민 쓰임 — 생활 정보 영상" } }, extra || {});
const TPL = { updatedAt: iso(-60000), brands: ["t1"],
  options: [OPT("o1", "채널가 · 질문으로 여는 대본 (훅 + 정리)", "대본", { script: { say: "말 흐름" } }, { script: { flow: "질문 → 답", tone: "~해요" } }),
    OPT("o2", "채널나 · 자막 많은 연출", "연출", { scene: { say: "장면", subs: ["angle", "camera"] }, caption: { say: "자막" }, look: { say: "룩" } }),
    OPT("o3", "채널다 · 다른 대본 흐름", "대본", { script: { say: "흐름 둘" } }),
    OPT("o4", "채널마 · 비교로 보여 주는 연출", "연출", { scene: { say: "장면" } }, { videoType: "review", story: { id: "s4", name: "비교 연출", typeName: "비교", beats: [
      { role: "hook", roleName: "훅", purpose: "질문 던지기", sec: 5, frame: "", cols: { mode: "현장 기록" } },
      { role: "body", roleName: "본론", purpose: "보여 주기", sec: 10, frame: "", cols: { mode: "현장 기록" } },
      { role: "body", roleName: "본론", purpose: "숫자로 못 박기", sec: 8, frame: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", cols: { graphic: "숫자 움직임" } }],
      directions: [{ key: "d0000000001", name: "현장 기록 · 미디엄", cat: "scene", use: "현장 분위기 보여 주기", n: 2, rep: 0, at: [0, 5], how: "방식 현장 기록 · 샷 크기 미디엄" },
        { key: "d0000000002", name: "숫자 움직임", cat: "data", use: "숫자·비교로 설득하기", n: 1, rep: 2, at: [15], how: "인포그래픽 큰 숫자 · 모션그래픽 숫자 움직임" }] } }),
    OPT("o5", "채널바 · 옛 자료 연출", "연출", { scene: { say: "장면" } }, { story: { id: "s5", name: "옛 연출", beats: [   /* 맥이 directions 를 아직 안 올린 자료 */
      { roleName: "훅", purpose: "말로 열기", sec: 4, cols: { mode: "얼굴 보며 말하기", caption: "「첫 질문」" } },
      { roleName: "본론", purpose: "말로 잇기", sec: 6, cols: { mode: "얼굴 보며 말하기", caption: "「둘째 말 12개」" } },
      { roleName: "정리", purpose: "그림으로 정리", sec: 5, cols: { graphic: "하나씩 나타남" } }] } })],
  borrows: [{ tid: "b9", name: "채널라 · 라벨 테이프 자막", kind: "자막", part: "자막", what: "라벨 테이프 자막", how: "핵심 단어만", frame: "", src: "https://youtu.be/xyz", role: [], stage: [] }],
  recs: { "t1/R1": { picks: [{ id: "o1", why: ["길이 비슷"] }], parts: [{ part: "훅", id: "o1", what: "질문으로 여는 시작", how: "손실을 묻는다" }, { part: "자막", id: "b9", what: "라벨 테이프 자막", how: "핵심 단어만" }],
    combos: [{ script: "o1", story: "o2", why: "대본 + 연출" }] } },
  words: { planTitle: "🎯 이 대본에 맞는 템플릿", planHelp: "꾸민 도움말", detail: "자세히 보기", close: "닫기", combo: "🧩 이렇게 조합해 보세요", comboScript: "대본", comboStory: "연출", parts: "✂️ 구간마다 이 부분은 이 템플릿",
    origin: { made: "✍️ 직접 만든 틀", none: "원본 기록이 없어요", video: "▶ 원본 영상" }, layers: LAYERS, dScenes: "장면 {n}개",
    dirCats: [{ id: "data", name: "📊 숫자·도표", use: "" }, { id: "scene", name: "🎥 현장·장면", use: "" }, { id: "etc", name: "그 밖", use: "" }],
    apply: { title: "📌 이 대본에 적용할 템플릿", none: "아직 없음", open: "이 대본에 적용…", edit: "✏️ 고치기", clear: "적용 전부 풀기", clearAsk: "풀까요?", cleared: "풀었어요", layerOff: "이 층 빼기", layerOffDone: "「{layer}」 뺌",
      pickOther: "＋ 다른 템플릿 직접 고르기", pickTitle: "템플릿 직접 고르기", pickSearch: "찾기", pickCount: "{m} / {n}개", pickNone: "없음", pickUse: "이걸로",
      modes: [{ id: "all", name: "🧩 전체" }, { id: "script", name: "📝 대본만" }, { id: "story", name: "🎬 연출 전체" }, { id: "detail", name: "🔧 세부" }, { id: "mix", name: "✍️ 섞기" }],
      targetText: "「{title}」 {conf}", confYes: "컨펌함", confNo: "컨펌 전", change: "바뀔 내용", changeNew: "새로", changeSwap: "「{old}」 대신", keep: "그대로", keepList: ["대본 글"], order: "쓰는 순서", save: "저장", cancel: "취소", saved: "저장 {title}" } } };
const SCR2 = { updatedAt: iso(-3600000), items: [SCR.items[0], { id: "R2", rec: "R2", title: "꾸민 대본 둘", status: "컨펌 대기", summary: "둘", script: "둘째 줄" }] };
SCR2.items[0] = Object.assign({}, SCR.items[0], { why: { v: 1, flow: { material: "댓글에서 나온 반응 소재 한 줄" } } });
const SRC = { updatedAt: iso(-3600000), items: [{ rec: "R1", date: "2026-12-27", items: [{ kind: "숫자", claim: "꾸민 소재 사실 하나", cite: "꾸민 출처", url: "https://example.com/a", group: "정체성", check: "✅", useIn: "본론" }] }] };
const R2KEEP = { layers: { script: { id: "o3", name: "채널다 · 다른 대본 흐름" } }, prompt: "R2 섞는 말", at: iso(-7200000), title: "꾸민 대본 둘" };
const CT = { "ct.data/t1": brand("t1", "시험 브랜드", 1), "ct.data/t1.kw": KW, "ct.data/t1.script": SCR2, "ct.data/t1.source": SRC, "ct.data/tpl": TPL,
  "ct.set/t1": { updatedAt: iso(-3600000), confirm: { R2: { at: "2026-12-27 10:00", title: "꾸민 대본 둘" } }, tplApply: { R2: R2KEEP } } };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = process.env.CT_LIVE ? "https://duchoi1011-wq.github.io" : `http://127.0.0.1:${server.address().port}`;   /* CT_LIVE=1 — 배포된 판을 가짜 서버로 (실제 자료 안 건드림) */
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
async function open(path, { w = 390, seed = CT, local = {}, reset = true } = {}) {
  await size(w);
  if (reset) {
    await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
    await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))});
      Object.entries(${JSON.stringify(local)}).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); true`);
  }
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(300);
}
const ctReady = `typeof RAW !== "undefined" && RAW.t1 && RAW.t2 && SETS_LIVE && DB && document.querySelector("#view .card")`;
const srv = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };


const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const flow = () => ev(`(() => { const d = document.querySelector("#tpm .tfw"); return d ? { pane: d.dataset.pane, text: d.textContent.replace(/\\s+/g, " ") } : null; })()`);
const R = async k => (((await srv("ct.set/t1")) || {}).tplApply || {})[k] || null;
const type = (id, v) => ev(`(() => { const t = document.getElementById(${JSON.stringify(id)}); if (!t) return false; t.focus(); t.value = ${JSON.stringify(v)}; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const vis = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return !!(e && e.offsetParent && e.getBoundingClientRect().width > 0); })()`);
const tiny = () => ev(`[...document.querySelectorAll("#tpm .tfw button, #tpm .tfw input, #tpm .tfw textarea")].filter(b => b.offsetParent && b.getBoundingClientRect().height < 43.5).map(b => (b.textContent || b.id).trim().slice(0, 24))`);
const over = () => ev(`(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll("#tpm .tfw *")].filter(e => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width && r.right > W + 1 && !e.closest(".tf-srow") }).length + (document.documentElement.scrollWidth > W ? 1000 : 0); })()`);
const ready = `typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && document.querySelector('#view .tf-bar[data-key="R1"]')`;

for (const w of [390, 1280]) {
  await test(`${w} 1 입구 줄 → 창: 내 조합 · 큰 그림 갤러리 · 💡 추천 먼저 · 칸 바꾸기 · 넘침 없음 · 44px`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w });
    await waitFor(ready, 12000, "🎛 입구 줄");
    ok(/템플릿 워크플로우/.test(await ev(`document.querySelector('#view .tf-bar').textContent`)), "입구 줄 글");
    ok(await click('#view .tf-bar[data-key="R1"]'), "입구 줄 누르기");
    await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
    let f = await flow(); ok(/꾸민 대본 하나/.test(f.text) && /① 전체 템플릿/.test(f.text) && /③ 📚 내 소재/.test(f.text), "창 글: " + f.text.slice(0, 160));
    if (w < 700) { ok(await vis("#tpm .tf-panel") && !(await vis("#tpm .tf-gal")), "폰: 처음엔 내 조합만"); await click('#tpm [data-act="tf-slot"][data-s="all-script"]'); await sleep(100); ok(await vis("#tpm .tf-gal") && !(await vis("#tpm .tf-panel")), "폰: 칸 누르면 갤러리"); }
    else { ok(await vis("#tpm .tf-panel") && await vis("#tpm .tf-gal"), "넓은 화면: 두 칸 나란히"); await click('#tpm [data-act="tf-slot"][data-s="all-script"]'); await sleep(100); }
    const g = await ev(`({ tab: (document.querySelector('#tpm .tr-tabs .chip.on') || {}).textContent || "", cards: [...document.querySelectorAll('#tpm .tf-card')].map(c => c.querySelector('[data-act="tf-use"]').dataset.id), pic: !!document.querySelector('#tpm .tf-card .tr-thumb') })`);
    ok(/추천/.test(g.tab) && g.cards[0] === "o1" && g.pic, "💡 추천 탭 · 첫 카드 o1: " + JSON.stringify(g));
    await click('#tpm [data-act="tr-tab"][data-t="all"]'); await sleep(100);
    const all = await ev(`[...document.querySelectorAll('#tpm .tf-card:not([hidden])')].map(c => c.querySelector('[data-act="tf-use"]').dataset.id)`);
    ok(all.includes("o3") && !all.includes("o2") && !all.includes("b9"), "전체 📝 칸 = 대본 층 있는 것만: " + all);
    await type("tf-q", "다른 대본"); await sleep(80);
    ok((await ev(`[...document.querySelectorAll('#tpm .tf-card:not([hidden])')].length`)) === 1, "찾기로 좁히기");
    await type("tf-q", "");
    ok(!(await over()), "가로 넘침"); const t = await tiny(); ok(!t.length, "44px 아래: " + t.join(" / "));
    if (w < 700) { await click('#tpm [data-act="tf-pane"][data-v="panel"]'); await sleep(80); ok(!(await over()), "내 조합 가로 넘침"); const t2 = await tiny(); ok(!t2.length, "내 조합 44px 아래: " + t2.join(" / ")); }
    await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(120);
    ok(!(await flow()), "Esc 로 닫힘");
    noErrors();
  });
}

await test("390 2 전체 📝 · 🎬 + 추천 구간 + 구간 📝/🎬 따로 + 대본·연출 지시 + 구간 소재 + 내 소재(직접 · 기존 자료) + 추가 지침 → 미리보기 → 적용 (다른 대본 · 컨펌 그대로)", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390 });
  await waitFor(ready, 12000, "🎛 입구 줄");
  await click('#view .tf-bar[data-key="R1"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
  await click('#tpm [data-act="tf-slot"][data-s="all-script"]'); await click('#tpm [data-act="tr-tab"][data-t="all"]');
  ok(await click('#tpm .tf-card [data-act="tf-use"][data-id="o3"]'), "o3 사용"); await sleep(80);
  ok((await flow()).pane === "panel", "사용 뒤 내 조합으로");
  await click('#tpm [data-act="tf-slot"][data-s="all-story"]'); await click('#tpm [data-act="tr-tab"][data-t="all"]');
  ok(await click('#tpm .tf-card [data-act="tf-use"][data-id="o2"]'), "o2 사용"); await sleep(80);
  ok((await ev(`[...document.querySelectorAll('#tpm .tf-layers .chip.on')].length`)) === 4, "쓸 층 4개 켜짐");
  await click('#tpm [data-act="tf-layer"][data-l="look"]'); await sleep(50);
  ok(await click('#tpm [data-act="tf-precs"]'), "추천 구간 불러오기"); await sleep(80);
  ok((await ev(`document.querySelectorAll('#tpm .tf-part').length`)) === 2, "추천 구간 2곳");
  await click('#tpm .tf-part[data-i="0"] [data-act="tf-pexp"]'); await sleep(50);
  await click('#tpm [data-act="tf-slot"][data-s="p0-story"]'); await click('#tpm [data-act="tr-tab"][data-t="all"]');
  ok(await click('#tpm .tf-card [data-act="tf-use"][data-id="o4"]'), "훅 🎬 o4"); await sleep(80);
  await type("tf-p0-say", "첫 문장은 질문으로"); await type("tf-p0-how", "현장 화면으로 시작"); await type("tf-p0-mat", "지난주 실제 숫자 12");
  await click('#tpm [data-act="tf-pmat"][data-i="0"][data-n="0"]');
  await type("tf-mat", "내가 직접 써 본 결과"); ok(await click('#tpm [data-act="tf-matpick"][data-n="1"]'), "기존 자료(반응 소재) 고르기");
  await type("tf-prompt", "훅은 빠르게");
  const pv = await ev(`document.getElementById("tf-prev").textContent`);
  ok(/다른 대본 흐름/.test(pv) && /자막 많은 연출/.test(pv) && /대본 지시: 첫 문장은 질문으로/.test(pv) && /연출 지시: 현장 화면으로 시작/.test(pv) && /지난주 실제 숫자 12/.test(pv) && /내가 직접 써 본 결과/.test(pv) && /훅은 빠르게/.test(pv) && /그대로 두는 것/.test(pv), "미리보기: " + pv.slice(0, 300));
  ok(/「훅」 새로/.test(pv) && /✅ 컨펌하면/.test(pv), "바뀌는 것 · 그다음: " + pv.slice(-200));
  ok((await R("R1")) === null, "적용 전엔 저장 안 함");
  await click('#tpm [data-act="tf-save"]');
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1`, 6000, "서버 저장");
  const r = await R("R1"), s = await srv("ct.set/t1");
  ok(r.combo && r.combo.script === "o3" && r.combo.story === "o2" && r.combo.layers.join() === "script,scene,caption", "조합: " + JSON.stringify(r.combo));
  ok(r.layers.script.id === "o3" && r.layers.scene.id === "o2" && r.layers.caption.id === "o2" && !r.layers.look, "층: " + JSON.stringify(r.layers));
  const h = r.parts.find(p => p.part === "훅"), z = r.parts.find(p => p.part === "자막");
  ok(h && h.id === "o1" && h.story && h.story.id === "o4" && h.sayHow === "첫 문장은 질문으로" && h.how === "현장 화면으로 시작" && /지난주 실제 숫자 12/.test(h.mat) && /꾸민 소재 사실 하나/.test(h.mat), "훅 구간: " + JSON.stringify(h));
  ok(z && z.id === "b9" && z.what === "라벨 테이프 자막", "자막 구간(추천 그대로): " + JSON.stringify(z));
  ok(r.material && r.material.text === "내가 직접 써 본 결과" && r.material.picks.length === 1 && /반응 소재/.test(r.material.picks[0].t), "소재: " + JSON.stringify(r.material));
  ok(r.prompt === "훅은 빠르게", "추가 지침");
  ok(JSON.stringify(s.tplApply.R2) === JSON.stringify(R2KEEP) && s.confirm.R2 && !s.confirm.R1, "다른 대본 · 컨펌 그대로: " + JSON.stringify(s.tplApply.R2).slice(0, 120));
  ok(!(await flow()), "적용 뒤 창 닫힘");
  ok(/템플릿 5개/.test(await ev(`document.querySelector('#view .tf-bar[data-key="R1"]').textContent`)) && /📚 소재/.test(await ev(`document.querySelector('#view .tf-bar[data-key="R1"]').textContent`)), "입구 줄 요약: " + await ev(`document.querySelector('#view .tf-bar[data-key="R1"]').textContent`));
  noErrors();
});

await test("1280 3 다시 열기 = 저장 값 · 전체 🎬 빼기만 → 적용(구간 · 소재 그대로) · 예전 구간 창으로 고쳐도 대본 지시 · 소재 남음", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 1280, reset: false });
  await waitFor(ready + ` && ((SETS.t1 || {}).tplApply || {}).R1`, 12000, "저장 값");
  const before = await R("R1");
  await click('#view .tf-bar[data-key="R1"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
  ok((await ev(`document.getElementById("tf-mat").value`)) === "내가 직접 써 본 결과" && (await ev(`document.getElementById("tf-prompt").value`)) === "훅은 빠르게", "저장 값으로 열림");
  ok(/자막 많은 연출/.test(await ev(`document.querySelector('#tpm .tf-tile:nth-child(2)').textContent`)), "🎬 칸에 o2");
  ok(await click('#tpm [data-act="tf-clear"][data-s="all-story"]'), "🎬 빼기"); await sleep(60);
  ok(/빠짐/.test(await ev(`document.getElementById("tf-prev").textContent`)), "미리보기에 빠짐");
  await click('#tpm [data-act="tf-save"]');
  await waitFor(`!((((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).layers || {}).scene`, 6000, "🎬 빠짐 저장");
  const r = await R("R1");
  ok(r.combo.story === "" && r.combo.script === "o3" && r.layers.script.id === "o3" && !r.layers.caption, "🎬 몫만 빠짐: " + JSON.stringify(r.layers));
  ok(JSON.stringify(r.parts) === JSON.stringify(before.parts) && JSON.stringify(r.material) === JSON.stringify(before.material) && r.prompt === before.prompt, "손대지 않은 구간 · 소재 · 지침 그대로");
  /* 예전 구간 창(목록) — 대본 지시 · 소재 칸이 없어도 저장하면 남아야 */
  ok(await click('#view .tr-part.saved [data-act="tr-partedit"][data-i="0"]'), "예전 ✏️ 고치기");
  await type("tpp-how", "현장 화면으로 시작 · 고침"); await click('#tpm [data-act="tr-partsave"]');
  await waitFor(`/고침/.test(JSON.stringify((((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).parts))`, 6000, "예전 창 저장");
  const h = (await R("R1")).parts[0];
  ok(h.sayHow === "첫 문장은 질문으로" && /지난주 실제 숫자 12/.test(h.mat) && /고침/.test(h.how), "대본 지시 · 소재 남음: " + JSON.stringify(h));
  noErrors();
});

await test("1280 4 창을 연 뒤 다른 곳에서 같은 칸이 바뀜 → 덮어쓰지 않고 다시 불러오기", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 1280, reset: false });
  await waitFor(ready + ` && ((SETS.t1 || {}).tplApply || {}).R1`, 12000, "저장 값");
  await click('#view .tf-bar[data-key="R1"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
  await type("tf-prompt", "내가 새로 쓴 지침");
  await ev(`(() => { const a = Object.assign({}, SETS.t1.tplApply); a.R1 = Object.assign({}, a.R1, { prompt: "다른 기기에서 고친 지침" }); SETS.t1 = Object.assign({}, SETS.t1, { tplApply: a }); return true })()`);   /* 다른 기기 값이 들어온 것처럼 */
  await click('#tpm [data-act="tf-save"]'); await sleep(200);
  ok(await vis("#tpm .tf-cf") && /추가 지침/.test(await ev(`document.querySelector("#tpm .tf-cf").textContent`)), "충돌 알림");
  ok((await R("R1")).prompt === "훅은 빠르게", "서버 값 안 덮음");
  ok(await click('#tpm [data-act="tf-reload"]'), "다시 불러오기"); await sleep(100);
  ok((await ev(`document.getElementById("tf-prompt").value`)) === "다른 기기에서 고친 지침" && !(await vis("#tpm .tf-cf")), "최신 값으로 다시 열림");
  await click('#tpm [data-act="tr-close"]'); await sleep(80); ok(!(await flow()), "바뀐 것 없으면 바로 닫힘");
  noErrors();
});

await test("1280 5 자세히 보기 위에서 「칸에 사용」 → 창으로 돌아옴 · ✍️ 첨삭 칸에 채우기 · ?tf=1 주소로 바로 열기", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 1280, reset: false });
  await waitFor(ready + ` && ((SETS.t1 || {}).tplApply || {}).R1`, 12000, "저장 값");
  await click('#view .tf-bar[data-key="R1"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
  await click('#tpm [data-act="tf-slot"][data-s="all-story"]'); await click('#tpm [data-act="tr-tab"][data-t="all"]');
  ok(await click('#tpm .tf-card [data-act="tr-open"][data-id="o4"]'), "그림 → 자세히 보기");
  ok(/비교로 보여 주는 연출/.test(await ev(`(document.querySelector("#tpm .tpm") || {}).ariaLabel || document.querySelector("#tpm .tpm").getAttribute("aria-label")`)), "자세히 보기 창");
  ok(await click('#tpm .tpm [data-act="tf-use"][data-id="o4"]'), "＋ 칸에 사용");
  await sleep(80); ok(await flow() && /비교로 보여 주는 연출/.test(await ev(`document.querySelector('#tpm .tf-tile:nth-child(2)').textContent`)), "창으로 돌아와 🎬 칸에 o4");
  await click('#tpm [data-act="tr-close"]'); await sleep(80); ok(!(await flow()), "확인 뒤 닫힘(바뀐 것 버림)");
  await click('#view .tf-bar[data-key="R1"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
  ok(await click('#tpm [data-act="tf-toedit"]'), "첨삭 칸에 채우기"); await sleep(120);
  const pr = await ev(`(ui.prDraft || {})["script:R1"] || ""`);
  ok(/다른 대본 흐름/.test(pr) && /첫 문장은 질문으로/.test(pr) && /내가 직접 써 본 결과/.test(pr) && /직접 쓴 문장/.test(pr), "첨삭 말: " + pr.slice(0, 200));
  ok(!(await flow()) && (await ev(`(document.getElementById(prId("script:R1")) || {}).value || ""`)).length > 10, "첨삭 칸에 들어감 · 창 닫힘");
  await open("/content-plan/index.html?b=t1&sc=R1&tf=1#script", { w: 1280, reset: false });
  await waitFor(`document.querySelector("#tpm .tfw")`, 12000, "?tf=1 로 창");
  ok(/꾸민 대본 하나/.test((await flow()).text) && !/tf=1/.test(await ev(`location.search`)), "주소에서 tf 뺌");
  noErrors();
});

const clone = x => JSON.parse(JSON.stringify(x));
for (const w of [1366, 390]) {
  await test(`${w} 6 적용 단추가 화면 안에서 눌림 · 세부 칸을 눌러도 보던 자리 그대로`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w });
    await waitFor(ready, 12000, "🎛 입구 줄");
    await click('#view .tf-bar[data-key="R1"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
    const L = await ev(`(() => { const b = document.querySelector('#tpm [data-act="tf-save"]').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, hit = document.elementFromPoint(x, y), f = document.querySelector('#tpm .tf-foot').getBoundingClientRect(), bd = document.querySelector('#tpm .tf-body').getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, H: innerHeight, hit: !!(hit && hit.closest('[data-act="tf-save"]')), foot: f.bottom, body: bd.bottom, footTop: f.top }; })()`);
    ok(L.bottom <= L.H && L.foot <= L.H + 0.5 && L.hit && L.body <= L.footTop + 0.5, "적용 단추 위치: " + JSON.stringify(L));
    for (const n of ["훅", "본론", "사례", "정리"]) await click(`#tpm [data-act="tf-padd"][data-v="${n}"]`);
    if (w < 700) await click('#tpm [data-act="tf-pane"][data-v="panel"]');
    await sleep(80);
    await ev(`document.getElementById("tf-pc").scrollTop = 420; true`); await sleep(50);
    const s0 = await ev(`document.getElementById("tf-pc").scrollTop`);
    await click('#tpm [data-act="tf-pexp"][data-i="0"]'); await sleep(80);
    await click('#tpm [data-act="tf-pname"][data-i="0"][data-v="본론"]'); await sleep(80);
    const s1 = await ev(`document.getElementById("tf-pc").scrollTop`);
    ok(s0 > 100 && Math.abs(s1 - s0) <= 2, `세부 칸을 눌러도 보던 자리: ${s0} → ${s1}`);
    const words = await ev(`document.querySelector("#tpm .tf-panel").textContent`);
    ok(!/오른쪽|왼쪽/.test(words), "화면 방향 말(오른쪽 · 왼쪽) 없음");
    noErrors();
  });
}

await test("1280 7 층만 있던 대본 — 다른 칸 바꿔도 세부(subs) 그대로 · 🎬 빼기 실제로 빠짐 · 방향만 써도 저장", async () => {
  const seed = clone(CT); seed["ct.set/t1"].tplApply.R2 = { layers: { script: { id: "o3", name: "o3" }, scene: { id: "o2", name: "o2", subs: ["angle"] }, caption: { id: "o2", name: "o2" } }, prompt: "", title: "꾸민 대본 둘" };
  await open("/content-plan/index.html?b=t1&sc=R2#script", { w: 1280, seed });
  await waitFor(ready.replace("R1", "R2") + ` && ((SETS.t1 || {}).tplApply || {}).R2`, 12000, "저장 값");
  await click('#view .tf-bar[data-key="R2"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
  ok(/자막 많은 연출/.test(await ev(`document.querySelector('#tpm .tf-tile:nth-child(2)').textContent`)), "층만 있던 🎬 o2 가 칸에");
  await click('#tpm [data-act="tf-slot"][data-s="all-script"]'); await click('#tpm [data-act="tr-tab"][data-t="all"]');
  ok(await click('#tpm .tf-card [data-act="tf-use"][data-id="o1"]'), "📝 만 o1 로"); await sleep(60);
  await click('#tpm [data-act="tf-save"]');
  await waitFor(`((((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R2 || {}).layers || {}).script.id === "o1"`, 6000, "저장");
  let r = await R("R2");
  ok(JSON.stringify(r.layers.scene) === JSON.stringify({ id: "o2", name: "o2", subs: ["angle"] }) && r.layers.caption.id === "o2", "건드리지 않은 🎬 층 · 세부 그대로: " + JSON.stringify(r.layers));
  await click('#view .tf-bar[data-key="R2"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
  await click('#tpm [data-act="tf-clear"][data-s="all-story"]'); await sleep(60);
  await click('#tpm [data-act="tf-save"]');
  await waitFor(`!((((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R2 || {}).layers || {}).scene`, 6000, "🎬 빠짐");
  r = await R("R2"); ok(r.layers.script.id === "o1" && !r.layers.caption, "🎬 몫 실제로 빠짐: " + JSON.stringify(r.layers));
  /* 방향만 — 조합이 없던 대본도 지금 칸 값으로 조합을 만들어 방향이 남는다 */
  const seed2 = clone(CT); seed2["ct.set/t1"].tplApply.R2 = { layers: { script: { id: "o3", name: "o3" } }, prompt: "", title: "꾸민 대본 둘" };
  await open("/content-plan/index.html?b=t1&sc=R2#script", { w: 1280, seed: seed2 });
  await waitFor(ready.replace("R1", "R2") + ` && ((SETS.t1 || {}).tplApply || {}).R2`, 12000, "저장 값");
  await click('#view .tf-bar[data-key="R2"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
  await ev(`(() => { const d = document.querySelector('#tpm details[data-det="dir"]'); if (d) d.open = true; return true })()`);
  await type("tf-dir", "대본 흐름은 그대로");
  await click('#tpm [data-act="tf-save"]');
  await waitFor(`(((((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R2 || {}).combo) || {}).dir`, 6000, "방향 저장");
  r = await R("R2"); ok(r.combo.dir === "대본 흐름은 그대로" && r.combo.script === "o3" && r.layers.script.id === "o3", "방향만 써도 저장: " + JSON.stringify(r.combo));
  noErrors();
});

for (const w of [390, 1280]) {
  await test(`${w} 8 구간 📝 은 대본 몫만 · 대본만 템플릿은 연출 없음 · 옛 자막 구간은 🎬 칸 · 추천 + 다른 후보 · 그림 없는 카드 한 줄 · 결합 결과 복사`, async () => {
    const seed = clone(CT); seed["ct.set/t1"].tplApply.R1 = { layers: {}, prompt: "", title: "꾸민 대본 하나", parts: [{ part: "자막", id: "b9", name: "채널라 · 라벨 테이프 자막", what: "라벨 테이프 자막", how: "핵심 단어만" }] };
    await open("/content-plan/index.html?b=t1#script", { w, seed });
    await waitFor(ready + ` && ((SETS.t1 || {}).tplApply || {}).R1`, 12000, "저장 값");
    await ev(`window.__copied = ""; try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: t => { window.__copied = t; return Promise.resolve() } } }) } catch (e) {} true`);
    await click('#view .tf-bar[data-key="R1"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
    await click('#tpm .tf-part[data-i="0"] [data-act="tf-pexp"]'); await sleep(60);
    const t0 = await ev(`[...document.querySelectorAll('#tpm .tf-part[data-i="0"] .tf-tile')].map(t => t.textContent)`);
    ok(!/라벨 테이프/.test(t0[0]) && /라벨 테이프 자막/.test(t0[1]), "옛 자막 구간 → 🎬 칸: " + JSON.stringify(t0));
    await click('#tpm [data-act="tf-padd"][data-v="훅"]'); await sleep(60);
    await click('#tpm [data-act="tf-slot"][data-s="p1-script"]'); await sleep(60);
    const g = await ev(`({ tab: (document.querySelector('#tpm .tr-tabs .chip.on') || {}).textContent || "", ids: [...document.querySelectorAll('#tpm .tf-card')].map(c => c.querySelector('[data-act="tf-use"]').dataset.id), secs: document.querySelectorAll('#tpm .tf-gsec').length })`);
    ok(g.ids.includes("o1") && g.ids.includes("o3") && !g.ids.some(x => /o2|o4|o5|b9/.test(x)), "구간 📝 = 대본 몫만: " + JSON.stringify(g));
    ok(/추천/.test(g.tab) && g.ids[0] === "o1" && g.secs === 2, "💡 추천 먼저 + 다른 후보 같이: " + JSON.stringify(g));
    ok(await click('#tpm .tf-card [data-act="tf-use"][data-id="o3"]'), "훅 📝 o3"); await sleep(60);
    const t1 = await ev(`document.querySelectorAll('#tpm .tf-part[data-i="1"] .tf-tile')[1].textContent`);
    ok(/연출 템플릿 없음/.test(t1), "대본만 템플릿 → 🎬 비어 있음: " + t1);
    let pv = await ev(`document.getElementById("tf-prev").textContent`);
    ok(!/같은 템플릿/.test(pv) && /다른 대본 흐름/.test(pv), "미리보기에 「같은 템플릿 연출」 없음: " + pv.slice(0, 300));
    await click('#tpm [data-act="tf-slot"][data-s="all-story"]'); await sleep(60);
    const gs = await ev(`({ ids: [...document.querySelectorAll('#tpm .tf-card')].map(c => c.querySelector('[data-act="tf-use"]').dataset.id), heads: [...document.querySelectorAll('#tpm .tf-gh')].map(h => h.textContent), o4: (document.querySelector('#tpm .tf-card [data-id="o4"]') || {}).closest ? document.querySelector('#tpm .tf-card [data-act="tf-use"][data-id="o4"]').closest(".tf-card").querySelector(".tr-thumb").textContent : "" })`);
    ok(gs.ids[0] === "o2" && gs.ids.includes("o4") && gs.heads.length === 2, "전체 🎬: 추천 o2 + 다른 후보: " + JSON.stringify(gs));
    ok(/질문 던지기/.test(gs.o4), "그림 없는 카드에 실제 연출 한 줄: " + gs.o4);
    await type("tf-q", "비교"); await sleep(60);
    ok((await ev(`[...document.querySelectorAll('#tpm .tf-card:not([hidden])')].map(c => c.querySelector('[data-act="tf-use"]').dataset.id).join()`)) === "o4" && (await ev(`[...document.querySelectorAll('#tpm .tf-gsec')].filter(s => !s.hidden).length`)) === 1, "찾기 · 빈 묶음 숨김");
    await click('#tpm [data-act="tf-slot"][data-s="p1-script"]'); await sleep(60);
    ok((await ev(`document.getElementById("tf-q").value`)) === "", "칸을 바꾸면 그 칸 찾기로 (비움)");
    await click('#tpm [data-act="tf-slot"][data-s="all-story"]'); await sleep(60);
    ok((await ev(`document.getElementById("tf-q").value`)) === "비교" && (await ev(`[...document.querySelectorAll('#tpm .tf-card:not([hidden])')].length`)) === 1, "돌아오면 그 칸 찾기 그대로");
    if (w < 700) await click('#tpm [data-act="tf-pane"][data-v="panel"]');
    await type("tf-p1-say", "첫 문장은 질문으로"); await type("tf-mat", "꾸민 대본 줄에 넣을 내 숫자");
    pv = await ev(`document.getElementById("tf-prev").textContent`);
    ok(/원고\(어림\): 「꾸민 대본 줄」/.test(pv) && /원고에 (있음|일부 있음)/.test(pv) && /📄 원고/.test(pv), "원고 대조: " + pv.slice(0, 500));
    ok(await click('#tpm [data-act="tf-copy"]'), "결합 결과 복사"); await sleep(120);
    const cp = await ev(`window.__copied`);
    ok(/■ ✂️ 훅/.test(cp) && /대본 지시: 첫 문장은 질문으로/.test(cp) && /라벨 테이프 자막/.test(cp) && /꾸민 대본 줄/.test(cp), "복사한 글: " + cp.slice(0, 300));
    ok((await R("R1")).parts.length === 1, "복사 · 미리보기는 저장 안 함");
    noErrors();
  });
}

await test("1280 9 브랜드가 바뀌면 적용 막음 · 첨삭 칸 쓰던 글 안 자름 · 손대지 않은 구간 그대로", async () => {
  const seed = clone(CT); seed["ct.set/t1"].tplApply.R1 = { layers: {}, prompt: "원래 지침", title: "꾸민 대본 하나", parts: [{ part: "자막", id: "b9", name: "채널라 · 라벨 테이프 자막", what: "라벨 테이프 자막", how: "", keepMe: 1 }] };
  await open("/content-plan/index.html?b=t1#script", { w: 1280, seed });
  await waitFor(ready + ` && ((SETS.t1 || {}).tplApply || {}).R1`, 12000, "저장 값");
  await click('#view .tf-bar[data-key="R1"]'); await waitFor(`document.querySelector("#tpm .tfw")`, 4000, "창");
  await type("tf-prompt", "새 지침");
  await ev(`ui.tplFlow.brand = "t9"; tplRender(); true`);
  await click('#tpm [data-act="tf-save"]'); await sleep(200);
  ok((await R("R1")).prompt === "원래 지침" && await flow(), "다른 브랜드 창은 적용 안 함");
  await ev(`ui.tplFlow.brand = cur; ui.prDraft = Object.assign({}, ui.prDraft, { "script:R1": "가".repeat(990) }); true`);
  await click('#tpm [data-act="tf-toedit"]'); await sleep(120);
  ok((await ev(`ui.prDraft["script:R1"]`)) === "가".repeat(990), "첨삭 칸 쓰던 글 그대로(자르지 않음)");
  await click('#tpm [data-act="tf-padd"][data-v="훅"]'); await type("tf-p1-say", "질문으로");
  await click('#tpm [data-act="tf-save"]');
  await waitFor(`(((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).prompt === "새 지침"`, 6000, "저장");
  const r = await R("R1");
  ok(r.parts[0].keepMe === 1 && r.parts[1].part === "훅" && r.parts[1].sayHow === "질문으로", "손대지 않은 구간 한 글자도 그대로: " + JSON.stringify(r.parts));
  noErrors();
});

server.close(); chrome.close && chrome.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(bad.length ? `✗ ${bad.length}개 실패` : `✓ 템플릿 워크플로우 ${results.length}개 통과`);
process.exit(bad.length ? 1 : 0);
