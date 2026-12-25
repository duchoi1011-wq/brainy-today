#!/usr/bin/env node
/* 🎯 템플릿 — 구간 · 조합 고치기 · 자세히 보기 · 이름 · 분류 탭을 조립한 앱(../content-plan/index.html) 그대로 머리 없는 Chrome 으로 (2026-12-23 동욱 「구간마다 또는 탬플릿 조합은 좋은데 이거 수정이 안되는데? …」).
   서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.   돌리기: python3 build.py && node tests/ct/tplui.mjs
   1 구간 몫만 있는 템플릿 자세히 보기 열림 · ✕ · Esc  2 추천 구간 📌 저장 → ✏️ 대상 · 방향 고쳐 저장 → 해제 (서버 tplApply.R1.parts)
   3 조합 적용 → 층 끄기 · 방향 → 저장(서버 layers · combo) → 해제  4 고르기 창 ☆ · 🏷 새 분류 · 탭 · ＋ 바로 넣기 · ✏️ 이름(Enter) — 서버 ct.set/_tplLib
   5 적용 창 위 자세히 보기 → 닫으면 적용 창  6 390 폭 가로 넘침 없음 · 단추 44px  · 모든 칸 콘솔 예외 없음
   7 🎬 연출 유형 자세히 보기 — 유형 카드 · 대표 그림 · 분류 탭 · ⭐ · ✏️ 이름(서버 _tplLib 「템플릿~유형」) · 시간순은 접힌 근거 · directions 없는 자료는 장면으로 폴백
   8 ✂️ 구간 창에서 유형 고르기 → ③ 빌릴 것 · ④ 방향 첫 줄에 연출 방법(내가 쓴 줄 그대로) → 바꾸기 → 저장(parts[].dir) → 다시 열어 빼기
   9 구간 「🔄 템플릿 바꾸기」 → 자세히 보기 「＋ 이 구간에 이 연출」 → 구간 창에 채워짐 → 저장 (2026-12-23 동욱 「다르게 보이는 연출 방식을 나눠서 그걸 탬플릿화」) */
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
const CT = { "ct.data/t1": brand("t1", "시험 브랜드", 1), "ct.data/t1.kw": KW, "ct.data/t1.script": SCR, "ct.data/tpl": TPL, "ct.set/t1": { updatedAt: iso(-3600000), confirm: {} } };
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

const box = `document.querySelector('#view section.card[data-sk="R1"] .tr-box')`;
const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const dlg = () => ev(`(() => { const d = document.querySelector("#tpm .tpm"); return d ? { label: d.getAttribute("aria-label"), text: d.textContent.replace(/\\s+/g, " ") } : null; })()`);
const R1 = async () => ((await srv("ct.set/t1")) || {}).tplApply?.R1 || null;
const wide = async () => { const r = await ev(`({ sw: document.documentElement.scrollWidth, W: document.documentElement.clientWidth, small: [...document.querySelectorAll("#tpm .tpm button, #view .tr-box button")].filter(b => b.offsetParent && b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0, 20)) })`); return r; };

for (const w of [390, 1280]) {
  await test(`${w} 1 구간 몫 템플릿 자세히 보기 · ✕ · Esc`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w });
    await waitFor(`typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && ${box}`, 10000, "템플릿 칸");
    ok(await click('#view .tr-part [data-act="tr-open"][data-id="b9"]'), "b9 자세히 보기 단추 없음");
    let d = await dlg(); ok(d && /라벨 테이프 자막/.test(d.label) && /youtu\.be\/xyz/.test(await ev(`document.querySelector("#tpm .tpm").innerHTML`)) && /핵심 단어만/.test(d.text), "자세히 보기: " + JSON.stringify(d).slice(0, 200));
    ok(await click('#tpm .setm-x'), "✕"); ok(!(await dlg()), "✕ 로 안 닫힘");
    await click('#view .tr-combo [data-act="tr-open"][data-id="o2"]');
    ok(/자막 많은 연출/.test((await dlg() || {}).label || ""), "조합 반쪽 자세히 보기");
    await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await sleep(100); ok(!(await dlg()), "Esc 로 안 닫힘");
    noErrors();
  });
}

await test("390 2 구간 📌 저장 → ✏️ 대상 · 방향 고침 → 해제", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390 });
  await waitFor(`typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && ${box}`, 10000, "템플릿 칸");
  ok(await click('#view .tr-part [data-act="tr-partkeep"][data-j="0"]'), "📌 이대로 저장 없음");
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1`, 6000, "서버 저장");
  let r = await R1(); ok(r.parts.length === 1 && r.parts[0].part === "훅" && r.parts[0].id === "o1", "구간: " + JSON.stringify(r));
  ok(await click('#view .tr-part.saved [data-act="tr-partedit"]'), "✏️ 고치기 없음");
  ok(/구간 템플릿 정하기/.test((await dlg() || {}).label || ""), "구간 창");
  await click('#tpm [data-act="tr-partset"][data-v="정리"]');
  await ev(`(() => { const t = document.getElementById("tpp-how"); t.focus(); t.value = "한 문장으로 끝"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  ok(/「정리」 구간에/.test(await ev(`document.getElementById("tpp-prev").textContent`)), "미리보기");
  await click('#tpm [data-act="tr-partsave"]');
  await waitFor(`(((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).parts?.[0]?.part === "정리"`, 6000, "고친 구간 저장");
  r = await R1(); ok(r.parts[0].how === "한 문장으로 끝" && r.parts[0].id === "o1", "고친 값: " + JSON.stringify(r.parts));
  if (process.env.SHOT) { await ev(`${box}.querySelector(".tr-parts").scrollIntoView(); true`); writeFileSync(`${process.env.SHOT}/parts-390.png`, Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64")); }
  const v = await ev(`${box}.textContent`); ok(/📌 저장됨/.test(v) && /💡 추천/.test(v), "저장 · 추천 표시");
  const wd = await wide(); ok(wd.sw <= wd.W, `가로 넘침 ${wd.sw}>${wd.W}`); ok(!wd.small.length, "44px 아래 단추: " + wd.small.join(" / "));
  await click('#view .tr-part.saved [data-act="tr-partoff"]');
  await waitFor(`!((((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply) || {}).R1)`, 6000, "해제 → 비면 대본째 빠짐");
  noErrors();
});

await test("1280 3 조합 적용 → 층 끄기 · 방향 → 저장 → 해제", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 1280 });
  await waitFor(`typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && ${box}`, 10000, "템플릿 칸");
  ok(await click('#view .tr-combo [data-act="tr-comboedit"][data-c="0"]'), "조합 적용… 없음");
  await click('#tpm [data-act="tr-combolayer"][data-l="look"]');
  await ev(`(() => { const t = document.getElementById("tpc-dir"); t.value = "대본 그대로, 자막만"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await click('#tpm [data-act="tr-combosave"]');
  await waitFor(`(((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).combo`, 6000, "조합 저장");
  let r = await R1();
  ok(JSON.stringify(Object.keys(r.layers).sort()) === JSON.stringify(["caption", "scene", "script"]) && r.combo.dir === "대본 그대로, 자막만", "조합: " + JSON.stringify(r));
  ok(/📌 이 대본에 저장한 조합/.test(await ev(`${box}.textContent`)), "저장한 조합 표시");
  await click('#view .tr-combo.saved [data-act="tr-combooff"]');
  await waitFor(`!((((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply) || {}).R1)`, 6000, "조합 해제");
  noErrors();
});

for (const w of [390, 1280]) {
  await test(`${w} 4 고르기 창 ☆ · 🏷 분류 · 탭 · ＋ 바로 넣기 · ✏️ 이름`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w });
    await waitFor(`typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && ${box}`, 10000, "템플릿 칸");
    ok(await click('#view .tr-applied [data-act="tr-pick"]'), "직접 고르기 없음");
    ok(/data-t="all"/.test(await ev(`document.querySelector("#tpm .tr-tabs").innerHTML`)), "탭 줄");
    ok(/aria-pressed="true" data-act="tr-tab" data-t="rec"/.test(await ev(`document.querySelector("#tpm .tr-tabs").innerHTML`)), "💡 추천 탭이 먼저 (2026-12-25)");
    ok(/왜: 길이 비슷/.test(await ev(`document.querySelector("#tpm .tr-pk.rec").textContent`)), "추천 이유");
    await click('#tpm [data-act="tr-tab"][data-t="all"]');
    await click('#tpm [data-act="tr-fav"][data-id="o2"]');
    await waitFor(`((window.__fakeDocs()["ct.set/_tplLib"] || {}).data || {}).fav?.o2`, 6000, "즐겨찾기 서버");
    await click('#tpm [data-act="tr-catnew"]');
    await ev(`(() => { const t = document.getElementById("tpl-catname"); t.value = "훅 모음"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await click('#tpm [data-act="tr-catadd"]');
    await waitFor(`((window.__fakeDocs()["ct.set/_tplLib"] || {}).data || {}).cats?.length === 1`, 6000, "분류 서버");
    await click('#tpm [data-act="tr-tab"][data-t="all"]');
    await click('#tpm [data-act="tr-catfor"][data-id="o3"]');
    await click('#tpm .tr-catpick [data-act="tr-catset"]');
    await waitFor(`Object.keys(((window.__fakeDocs()["ct.set/_tplLib"] || {}).data || {}).catOf || {}).includes("o3")`, 6000, "분류 넣기 서버");
    await click('#tpm [data-act="tr-catclose"]');
    await click('#tpm [data-act="tr-rn"][data-id="o3"]');
    await ev(`(() => { const t = document.getElementById("tpl-rn"); t.focus(); t.value = "두 번째 흐름"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await waitFor(`((window.__fakeDocs()["ct.set/_tplLib"] || {}).data || {}).names?.o3 === "두 번째 흐름"`, 6000, "이름 Enter 저장");
    const cid = await ev(`window.__fakeDocs()["ct.set/_tplLib"].data.cats[0].id`);
    await click(`#tpm [data-act="tr-tab"][data-t="c:${cid}"]`);
    const rows = await ev(`[...document.querySelectorAll("#tpm .tr-pk")].map(li => li.querySelector("b").textContent)`);
    ok(rows.length === 1 && rows[0] === "두 번째 흐름", "분류 탭 줄: " + JSON.stringify(rows));
    if (process.env.SHOT) writeFileSync(`${process.env.SHOT}/pick-${w}.png`, Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64"));   /* SHOT=폴더 — 눈으로 보기 */
    const wd = await wide(); ok(wd.sw <= wd.W, `가로 넘침 ${wd.sw}>${wd.W}`); if (w < 700) ok(!wd.small.length, "44px 아래 단추: " + wd.small.join(" / "));
    await click('#tpm [data-act="tr-tab"][data-t="fav"]');
    await click('#tpm [data-act="tr-pickuse"][data-id="o2"]');
    await waitFor(`(((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).layers?.caption?.id === "o2"`, 6000, "바로 넣기 서버");
    ok(!(await dlg()), "넣으면 창 닫힘");
    ok(/두 번째 흐름|자막 많은 연출/.test(await ev(`${box}.textContent`)), "적용 칸에 용도 이름");
    noErrors();
  });
}

await test("1280 5 적용 창 위 자세히 보기 → 닫으면 적용 창 · 설정 「템플릿」 단추는 설정 몫", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 1280 });
  await waitFor(`typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && ${box}`, 10000, "템플릿 칸");
  await click('#view .tr-card [data-act="tr-apply"][data-id="o1"]');
  ok(/data-act="tr-save"/.test(await ev(`document.getElementById("tpm").innerHTML`)), "적용 창");
  await click('#tpm .tr-ahead [data-act="tr-open"]');
  ok(!/data-act="tr-save"/.test(await ev(`document.getElementById("tpm").innerHTML`)) && /질문으로 여는 대본/.test((await dlg() || {}).label || ""), "자세히 보기 위로");
  await click('#tpm .setm-x');
  ok(/data-act="tr-save"/.test(await ev(`document.getElementById("tpm").innerHTML`)), "닫으면 적용 창으로 돌아감");
  await click('#tpm .setm-x'); ok(!(await dlg()), "다 닫힘");
  ok(await ev(`tplAct("tplsave", { dataset: {} }) === false && tplAct("tplapply", { dataset: { v: "x" } }) === false`), "설정 템플릿 단추를 가로챔");
  noErrors();
});

const DET = `document.querySelector("#tpm .tpm")`;
await test("1280 7 🎬 연출 유형 자세히 보기 · 분류 탭 · ⭐ · ✏️ 이름 · 접힌 근거 · 폴백", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 1280 });
  await waitFor(`typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && ${box}`, 10000, "템플릿 칸");
  await ev(`tplAct("tr-open", { dataset: { id: "o4" } }); true`);
  let d = await dlg(); ok(d && /연출 유형 2가지/.test(d.text), "유형 제목: " + (d && d.text.slice(0, 300)));
  ok(await ev(`[...${DET}.querySelectorAll(".tr-dir b")].map(b => b.textContent).join("|") === "현장 기록 · 미디엄|숫자 움직임"`), "유형 카드 두 장");
  ok(await ev(`!!${DET}.querySelector('.tr-dir img[src^="data:image/gif"]')`), "대표 장면 그림(beats[rep].frame)");
  ok(/원본에서 2번 · 0:00 · 0:05/.test(d.text) && /쓰임: 현장 분위기/.test(d.text) && /어떻게: 방식 현장 기록/.test(d.text), "근거 시간 · 쓰임 · 어떻게");
  ok(await ev(`(() => { const e = ${DET}.querySelector("details.tr-evid"); return !!e && !e.open && /장면 3개/.test(e.querySelector("summary").textContent) && e.querySelectorAll(".tr-scene").length === 3; })()`), "시간순 장면은 접힌 근거");
  ok(await click('#tpm [data-act="tr-dirtab"][data-t="k:data"]'), "📊 분류 탭 없음");
  ok(await ev(`${DET}.querySelectorAll(".tr-dir").length === 1 && ${DET}.textContent.includes("1 / 2가지")`), "분류 탭 거르기 · 개수");
  await click('#tpm .tr-dir [data-act="tr-fav"][data-id="o4~d0000000002"]');
  await waitFor(`((window.__fakeDocs()["ct.set/_tplLib"] || {}).data || {}).fav?.["o4~d0000000002"]`, 6000, "유형 ⭐ 서버");
  await click('#tpm .tr-dir [data-act="tr-rn"][data-id="o4~d0000000002"]');
  await ev(`(() => { const t = document.getElementById("tpl-rn"); t.focus(); t.value = "숫자 쾅"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await waitFor(`((window.__fakeDocs()["ct.set/_tplLib"] || {}).data || {}).names?.["o4~d0000000002"] === "숫자 쾅"`, 6000, "유형 이름 서버");
  ok(await click('#tpm [data-act="tr-dirtab"][data-t="fav"]'), "⭐ 탭 없음");
  ok(await ev(`[...${DET}.querySelectorAll(".tr-dir b")].map(b => b.textContent).join("|") === "숫자 쾅" && /원래: 숫자 움직임/.test(${DET}.textContent)`), "⭐ 탭 · 내 이름 · 원래 이름");
  if (process.env.SHOT) writeFileSync(`${process.env.SHOT}/dirs-1280.png`, Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64"));
  await click('#tpm .setm-x');
  await ev(`tplAct("tr-open", { dataset: { id: "o5" } }); true`);
  await click('#tpm [data-act="tr-dirtab"][data-t="all"]');
  d = await dlg();
  ok(/연출 유형을 올리지 않아/.test(d.text) && await ev(`${DET}.querySelectorAll(".tr-dir").length === 2 && !${DET}.querySelector('.tr-dir [data-act="tr-fav"]')`), "폴백: 같은 방식 장면 묶음 2장 · ⭐ 없음 — " + d.text.slice(0, 200));
  ok(/원본에서 2번/.test(d.text) && /얼굴 보며 말하기/.test(d.text), "폴백 묶음 내용");
  await click('#tpm .setm-x'); ok(!(await dlg()), "닫힘");
  noErrors();
});

await test("390 8 ✂️ 구간 창 유형 고르기 → 빌릴 것 · 방향에 연출 방법 · 내 줄 그대로 → 저장 → 빼기", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390 });
  await waitFor(`typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && ${box}`, 10000, "템플릿 칸");
  ok(await click(`#view section.card[data-sk="R1"] .tr-box [data-act="tr-partedit"]:not([data-i]):not([data-j])`), "＋ 구간 추가 없음");
  await click('#tpm [data-act="tr-partset"][data-v="본론"]');
  ok(await click('#tpm [data-act="tr-partpick"]'), "템플릿 고르기");
  await click('#tpm [data-act="tr-tab"][data-t="all"]');
  ok(await click('#tpm [data-act="tr-pickuse"][data-id="o4"]'), "o4 넣기");
  ok(/구간 템플릿 정하기/.test((await dlg() || {}).label || "") && await ev(`${DET}.querySelectorAll('[data-act="tr-dirpick"]').length === 2`), "구간 창에 연출 유형 고르기");
  await ev(`(() => { const t = document.getElementById("tpp-how"); t.focus(); t.value = "내 말투로"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await click('#tpm [data-act="tr-dirpick"][data-k="d0000000002"]');
  let v = await ev(`({ what: document.getElementById("tpp-what").value, how: document.getElementById("tpp-how").value, prev: document.getElementById("tpp-prev").textContent })`);
  ok(v.what === "🎬 숫자 움직임 — 숫자·비교로 설득하기" && /^🎬 연출 방법 — 「숫자 움직임」 인포그래픽 큰 숫자/.test(v.how) && /\n내 말투로$/.test(v.how) && /🎞 숫자 움직임/.test(v.prev), "채움: " + JSON.stringify(v));
  await click('#tpm [data-act="tr-dirpick"][data-k="d0000000001"]');
  v = await ev(`({ what: document.getElementById("tpp-what").value, how: document.getElementById("tpp-how").value })`);
  ok(v.what === "🎬 현장 기록 · 미디엄 — 현장 분위기 보여 주기" && v.how.split("\n").length === 2 && /「현장 기록 · 미디엄」 방식 현장 기록/.test(v.how) && /내 말투로/.test(v.how), "바꾸기: " + JSON.stringify(v));
  const wd = await wide(); ok(wd.sw <= wd.W, `가로 넘침 ${wd.sw}>${wd.W}`); ok(!wd.small.length, "44px 아래 단추: " + wd.small.join(" / "));
  if (process.env.SHOT) writeFileSync(`${process.env.SHOT}/part-dir-390.png`, Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64"));
  await click('#tpm [data-act="tr-partsave"]');
  await waitFor(`(((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).parts?.[0]?.dir`, 6000, "구간 저장");
  let r = await R1(); ok(r.parts[0].part === "본론" && r.parts[0].id === "o4" && r.parts[0].dir.key === "d0000000001" && /🎬 연출 방법/.test(r.parts[0].how) && /내 말투로/.test(r.parts[0].how), "저장 값: " + JSON.stringify(r.parts));
  ok(/🎬 현장 기록 · 미디엄/.test(await ev(`${box}.querySelector(".tr-part.saved").textContent`)), "구간 줄에 고른 연출");
  await click('#view .tr-part.saved [data-act="tr-partedit"]');
  ok(await ev(`${DET}.querySelector('[data-act="tr-dirpick"][data-k="d0000000001"]').getAttribute("aria-pressed") === "true"`), "다시 열면 고른 유형 표시");
  await click('#tpm [data-act="tr-dirpick"][data-k="d0000000001"]');
  v = await ev(`({ what: document.getElementById("tpp-what").value, how: document.getElementById("tpp-how").value })`);
  ok(v.what === "" && v.how === "내 말투로", "빼기: 자동 글만 빠짐 " + JSON.stringify(v));
  await click('#tpm [data-act="tr-close"]');
  noErrors();
});

await test("1280 9 구간 🔄 → 자세히 보기 「＋ 이 구간에 이 연출」 → 구간 창 채움 → 저장", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 1280 });
  await waitFor(`typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && ${box}`, 10000, "템플릿 칸");
  ok(await click('#view .tr-part [data-act="tr-partswap"][data-j="0"]'), "🔄 템플릿 바꾸기 없음");
  await click('#tpm [data-act="tr-tab"][data-t="all"]');
  ok(await click('#tpm .tr-pk [data-act="tr-open"][data-id="o4"]'), "o4 자세히 보기");
  ok(await click('#tpm [data-act="tr-diruse"][data-k="d0000000002"]'), "＋ 이 구간에 이 연출 없음");
  const v = await ev(`({ label: ${DET}.getAttribute("aria-label"), what: document.getElementById("tpp-what").value, how: document.getElementById("tpp-how").value })`);
  ok(/구간 템플릿 정하기/.test(v.label) && v.what === "🎬 숫자 움직임 — 숫자·비교로 설득하기" && /^🎬 연출 방법 — 「숫자 움직임」/.test(v.how) && /손실을 묻는다/.test(v.how), "채운 구간 창: " + JSON.stringify(v));
  await click('#tpm [data-act="tr-partsave"]');
  await waitFor(`(((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).parts?.[0]?.dir`, 6000, "구간 저장");
  const r = await R1(); ok(r.parts[0].part === "훅" && r.parts[0].id === "o4" && r.parts[0].dir.key === "d0000000002", "저장: " + JSON.stringify(r.parts));
  noErrors();
});

/* 10 2026-12-25 동욱 「연출 … 광고 다큐 예능 … 구분 … 구간별 탬플릿은 대본 연출 모두 대본만 , 연출템플릿추가 … 추천 탬플릿으로」 — 폰 너비 끝까지 */
await test("390 10 💡 추천 먼저 · 🎬 영상 유형 칩 · 구간 📝 대본만 + 🎬 연출 템플릿 추가 → 저장 → 연출만 빼기", async () => {
  await open("/content-plan/index.html?b=t1#script", { w: 390 });
  await waitFor(`typeof RAW !== "undefined" && RAW.tpl && SETS_LIVE && ${box}`, 10000, "템플릿 칸");
  ok(await click('#view .tr-part [data-act="tr-partswap"][data-j="0"]'), "🔄 템플릿 바꾸기 없음");
  let h = await ev(`document.querySelector("#tpm .tpm").innerHTML`);
  ok(/aria-pressed="true" data-act="tr-tab" data-t="rec"/.test(h) && /「훅」 추천 — 질문으로 여는 시작/.test(h), "구간 추천 + 이유");
  /* 폰: 세부 종류 · 다른 유형은 더보기 뒤 — 첫 추천 카드와 넣기 단추가 첫 화면에 (2026-12-25 검수 — 칩 17개가 펼쳐져 첫 카드가 590px 아래) */
  let ph = await ev(`(() => { const vis = e => !!e && getComputedStyle(e).display !== "none"; const k = document.querySelector('#tpm [data-act="tr-tab"][data-t^="k:"]'), use = document.querySelector('#tpm .tr-pk [data-act="tr-pickuse"]');
    return { kind: vis(k), more: vis(document.querySelector('#tpm .tr-morebtn')), toAll: !!document.querySelector('#tpm .tr-vtall'), use: use ? Math.round(use.getBoundingClientRect().bottom) : 9999, H: innerHeight }; })()`);
  ok(!ph.kind && ph.more && ph.use <= ph.H, "폰 첫 화면: " + JSON.stringify(ph));
  ok(await click('#tpm .tr-morebtn[data-v="tabs"]'), "종류 더보기");
  ok(await ev(`getComputedStyle(document.querySelector('#tpm [data-act="tr-tab"][data-t^="k:"]')).display !== "none"`), "더보기 누르면 종류가 보임");
  await click('#tpm .tr-morebtn[data-v="tabs"]');
  /* 그림을 못 받으면 아이콘만이 아니라 한두 줄 */
  await ev(`(() => { const d = document.createElement("div"); d.id = "imgt"; d.style.cssText = "position:fixed;top:0;left:0;z-index:999"; d.innerHTML = tplImg("/nope-404.jpg", "", " sm", "🎬", ["연출", "원본은 자세히 보기"]); document.body.appendChild(d); return true; })()`);
  await waitFor(`document.querySelector("#imgt .tr-thumb.none")`, 5000, "그림 실패 자리");
  ok(await ev(`document.querySelector("#imgt").textContent === "🎬연출원본은 자세히 보기"`), "그림 실패 줄");
  await ev(`document.getElementById("imgt").remove(); true`);
  await click('#tpm [data-act="tr-tab"][data-t="all"]');
  h = await ev(`document.querySelector("#tpm .tr-vts") ? document.querySelector("#tpm .tr-vts").innerHTML : ""`);
  ok(/data-v="review"/.test(h), "영상 유형 칩 (맥이 정한 값): " + h.slice(0, 200));
  await click('#tpm [data-act="tr-vt"][data-v="review"]');
  ok(await ev(`[...document.querySelectorAll("#tpm .tr-pk")].map(e => e.querySelector("[data-act=tr-pickuse]").dataset.id).join() === "o4"`), "칩으로 좁힘");
  if (process.env.SHOT) writeFileSync(`${process.env.SHOT}/pick-390.png`, Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64"));
  await click('#tpm [data-act="tr-vt"][data-v=""]');
  ok(await click('#tpm [data-act="tr-pickuse"][data-id="o1"]'), "o1 바로 넣기");
  await waitFor(`(((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).parts?.length`, 6000, "구간 저장");
  ok(await click('#view .tr-part.saved [data-act="tr-partstoryadd"]'), "줄의 🎬 연출 템플릿 추가 없음");
  h = await ev(`document.querySelector("#tpm .tpm").textContent`);
  ok(/「훅」 구간에 더할 연출 템플릿/.test(h) && /＋ 연출로 더하기/.test(h), "연출 고르기 창");
  await click('#tpm [data-act="tr-tab"][data-t="all"]');
  ok(!(await ev(`!!document.querySelector('#tpm [data-act="tr-pickuse"][data-id="o3"]')`)), "대본만 있는 o3 는 연출 고르기에 안 나옴");
  ok(await click('#tpm [data-act="tr-pickuse"][data-id="o4"]'), "o4 연출로 더하기");
  ok(await click('#tpm [data-act="tr-partuse"][data-v="script"]'), "📝 대본만");
  ok(await click('#tpm [data-act="tr-dirpick"][data-k="d0000000002"]'), "더한 연출 템플릿의 유형 고르기");
  if (process.env.SHOT) { await ev(`document.querySelector("#tpm .tr-slot").scrollIntoView(); true`); writeFileSync(`${process.env.SHOT}/slots-390.png`, Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64")); }
  let wd = await wide(); ok(wd.sw <= wd.W, `가로 넘침 ${wd.sw}>${wd.W}`); ok(!wd.small.length, "44px 아래 단추: " + wd.small.join(" / "));
  await click('#tpm [data-act="tr-partsave"]');
  await waitFor(`(((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).parts?.[0]?.story`, 6000, "연출 템플릿 저장");
  let r = await R1(); const p0 = r.parts[0];
  ok(p0.id === "o1" && p0.use === "script" && p0.story.id === "o4" && p0.dir.key === "d0000000002" && /숫자 움직임/.test(p0.how), "저장 모양: " + JSON.stringify(p0));
  const row = await ev(`document.querySelector("#view .tr-part.saved").textContent`);
  ok(/📝 질문으로 여는 대본 \(대본만\) \+ 🎬 비교로 보여 주는 연출 \+ 🎞 숫자 움직임/.test(row), "줄 표시: " + row.slice(0, 160));
  if (process.env.SHOT) { await ev(`${box}.querySelector(".tr-parts").scrollIntoView(); true`); writeFileSync(`${process.env.SHOT}/parts2-390.png`, Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64")); }
  wd = await wide(); ok(!wd.small.length, "44px 아래 단추(줄): " + wd.small.join(" / "));
  ok(await click('#view .tr-part.saved [data-act="tr-partstoryoff"]'), "✕ 연출 템플릿만 빼기");
  await waitFor(`!(((window.__fakeDocs()["ct.set/t1"] || {}).data.tplApply || {}).R1 || {}).parts?.[0]?.story`, 6000, "연출만 뺌");
  r = await R1(); ok(r.parts[0].id === "o1" && r.parts[0].use === "script" && !r.parts[0].dir && !/숫자 움직임/.test(r.parts[0].how), "대본 쪽 그대로 · 연출 줄만 빠짐: " + JSON.stringify(r.parts[0]));
  noErrors();
});

server.close(); chrome.close && chrome.close();
const bad = results.filter(r => r[1] !== "통과");
console.log(bad.length ? `✗ ${bad.length}개 실패` : `✓ 템플릿 화면 ${results.length}개 통과`);
process.exit(bad.length ? 1 : 0);
