#!/usr/bin/env node
/* 🎬 레퍼런스 보기(src/content-watch.js, 2026-12-24) — 조립본 그대로 머리 없는 Chrome 으로. 서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만.
   돌리기: python3 build.py && node tests/ct/watch.mjs      (SHOT=폴더 면 화면 사진)
   0 글 풀기(브라우저 없이) — 관찰 시각 · 두 편 시각 나누기 · 질문 · 촬영법 · 기억할 점 · 따옴표 안 물음표 · 장면 나누기(표 · ## 제목)
   1 #watch 채널 기본 — 콘셉트 묶음 · 썸네일 · 시각 칩 · 두 편 · 「관찰 시각 없음」 · 이스케이프 · 넘침 없음 · 44px
   2 시각 칩 → 재생 창(youtube-nocookie start=) · 원본 ↗(t=) · 다시 그려도 iframe 그대로 · 다른 칩은 start 바뀜 · ✕ 닫기
   3 대본 카드 「🎬 레퍼런스 영상 보기」 → #watch/s/<열쇠> — 콘셉트 레퍼런스 · 추천 이유 · 적용할 장면 · 근거 영상
   4 맞는 것 없는 대본 → 「부족해요」 · 「근거 약함」
   5 📋 자료 한눈에 — 장면마다 촬영할 것 · 확인할 것 · 출처, 채널 자료는 주제마다 · 판매 자료
   6 뒤로 · 앞으로 — #watch/s/.. ↔ #watch, 주소로 바로 열기(#watch/s/<열쇠>/m)
   7 쓰기 없음 — ct.set · cmd 에 아무것도 안 씀 */
import http from "node:http";
import vm from "node:vm";
import { readFileSync, existsSync, statSync, writeFileSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const XSS = "<img src=x onerror=window.__x=1>";
const V = { a1: "AAAAAAAAAA1", a2: "AAAAAAAAAA2", b1: "BBBBBBBBBB1", c1: "CCCCCCCCCC1", k1: "KKKKKKKKKK1", r1: "RRRRRRRRRR1", s1: "SSSSSSSSSS1" };
const CH = [
  { group: "화면 · 동물 관찰", name: "꾸민 농장 가", url: "https://www.youtube.com/@fake-a", kind: "동물 관찰", from: "plan",
    take: "문을 먼저 보여 주기 · 관찰 첫 편 0:02 축사 안 무리, 0:10 출구, 1:18 풀밭. 2025년 편 0:13 빈 문, 0:25 문을 나서는 염소",
    example: "이동로 옆에 카메라를 고정한다. 빈 문부터 마지막 한 마리까지 둔다. 평소 문을 열면 제일 먼저 나오는 녀석이 있나요? 방목이 없으면 급수대로 바꾼다.",
    direction: `https://youtu.be/${V.a1}  · https://youtu.be/${V.a2}` },
  { group: "화면 · 동물 관찰", name: "꾸민 부르기 " + XSS, url: "https://www.youtube.com/@fake-b", kind: "동물 관찰", from: "plan",
    take: "부르면 누가 오는지 · 관찰 0:02·0:10 농장주 얼굴, 1:24 마당 전경. 설명란에서 귀가 신호를 소개한다",
    example: "평소 돌봄 신호를 주기 전 ‘오늘은 몇 마리나 돌아볼까요?’라고 묻는다. 사람과 무리가 함께 잡히는 거리에서 반응이 끝날 때까지 둔다. 평소에 부르는 말에 어떤 반응이 있나요? 반응이 없으면 그 침묵을 남긴다.",
    direction: `https://youtu.be/${V.b1}` },
  { group: "화면 · 계절과 부엌", name: "꾸민 부엌 다", url: "https://www.youtube.com/@fake-c", kind: "계절과 부엌", from: "plan",
    take: "도마 소리로 계절 잇기 · 관찰 0:56 반죽하는 손, 2:12 찜기",
    example: "밭의 시금치 초록을 가까이 찍는다. 오늘 식탁까지 따라갈 색은 무엇인가요? 같은 재료라고 단정하지 않는다.", direction: `https://youtu.be/${V.c1}` },
  { group: "소재 발굴 · 정체성", name: "꾸민 후보 라", url: `https://www.youtube.com/watch?v=${V.k1}`, grade: "후보", from: "plan", take: "염소 한 마리 이야기", example: "아침에 눈에 들어온 한 마리를 계속 따라간다." },
  { group: "소재 발굴 · 정체성", name: "꾸민 채널만 마", url: "https://www.youtube.com/@fake-m", from: "plan", take: "링크 없는 채널", example: "채널만 있다." },
  { group: "판매 · 선물 전에 확인할 것", name: "꾸민 상품 바", url: "https://example.com/p/1", from: "sales", product: "꾸민 상품", take: "구성과 보관법", example: "한 포 100mL, 냉장 보관." },
];
const BRAND = { id: "t1", name: "시험 레퍼런스", handle: "@t1", order: 1, one: "꾸민 한 줄", target: "꾸민 타깃", channels: CH,
  identity: { axes: ["축가"], pillars: [], needs: [] }, products: [{ name: "상품1", what: "꾸민", share: 5 }], roles: [], stages: [],
  concepts: [
    { id: "c0", title: "꾸민 관찰 콘셉트", on: true, dir: "염소 한 마리의 버릇을 따라간다. 부르면 오는지 예상과 실제를 본다.", shoot: "염소 눈높이로 낮추고 길게 찍는다.",
      refs: [{ name: "꾸민 농장 가", what: "무리가 문을 나설 때 누가 먼저인지 넓게 보여 준다.", url: `https://youtu.be/${V.a1}` }, { name: "꾸민 부르기 " + XSS, what: "평소처럼 불러 보고 반응을 담는다." }] },
    { id: "c1", title: "꾸민 부엌 콘셉트", on: true, dir: "제철 재료와 부엌 소리로 계절을 잇는다.", shoot: "도마 소리, 손끝.", refs: [{ name: "꾸민 부엌 다", what: "밭의 초록이 접시까지 간다." }] }],
  profileAt: iso(-86400000) };
const KW = { updatedAt: iso(-3600000), seeds: [{ word: "가단어", at: iso(-3600000) }], items: [{ kw: "가단어 연관", kind: "정체성", total: 500, seed: ["가단어"], comp: "낮음" }] };
const S1 = { id: "W-1", rec: "W-1", concept: "꾸민 관찰 콘셉트", title: "이름을 부르면 오는 염소가 있을까", status: "컨펌 대기",
  summary: "- **한 줄:** 부르면 염소가 올까 — 평소처럼 부르고 누가 오는지 본다.", shoot: "- [ ] 부르는 자리 고정 카메라 — 염소 눈높이 ⭐\n- [ ] 다가오는 녀석 발 클로즈업",
  todo: "- [ ] 평소에 부르는 이름 정리\n- [ ] 영어 제목",
  script: "**① 이야기 줄기**\n| 덩어리 | 무엇을 보여 주나 | 뼈대 |\n|---|---|---|\n| 도입 | 축사 앞 풀 뜯는 염소들 | 이 댓글 보고 궁금해졌어요 |\n| 부르기 | 고정 카메라 · 부르기 전 3초 → 부른 뒤 10초 | 평소 부르는 말 |\n| 실제 | 온 녀석 · 안 온 녀석 | 예상과 다른 부분만 |\n| 끝 | 다 같이 풀 뜯는 소리 | 배운 것 한 줄 |",
  why: { v: 1, refs: [{ title: "꾸민 근거 영상", url: `https://www.youtube.com/watch?v=${V.r1}`, ch: "꾸민 방송", use: "pick", why: "1:53 장면 댓글에 반응이 몰림", k: "made" },
    { title: "꾸민 뺀 영상", url: `https://youtu.be/${V.s1}`, use: "skip", why: "동요" }] } };
const S2 = { id: "P-9", rec: "P-9", title: "꾸민 값 이야기 — 수입량 그래프와 보도자료", status: "제작안", summary: "- 숫자로 본 시장",
  script: "| 시간 | 화면 | 🔊 |\n|---|---|---|\n| 0:00–0:20 | 그래프 | 꾸민 숫자 |\n| 0:20–1:00 | 보도자료 화면 | 꾸민 대책 |", shoot: "", todo: "" };
const S3 = { id: "K-1", rec: "K-1", title: "꾸민 도시락 — 시금치 무쳐 나눈 점심", status: "제작안", summary: "- 1. 밭: 시금치 초록을 가까이\n- 2. 부엌: 무치기",
  script: "## 1. 밭에서 · 약 20초\n[밭의 시금치 초록]\n## 2. 부엌에서 · 약 40초\n[도마 소리 · 찜기]", shoot: "- [ ] 밭의 시금치 초록 클로즈업", todo: "" };
const seed = () => ({ "ct.data/t1": BRAND, "ct.data/t1.kw": KW, "ct.set/t1": { updatedAt: iso(-60000) }, "ct.data/t1.script": { updatedAt: iso(-60000), items: [S1, S2, S3] } });

const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}

/* 0 — 브라우저 없이 글 풀기 */
const SRC = readFileSync(join(HERE, "..", "..", "src", "content-watch.js"), "utf8");
const ctx = {}; vm.createContext(ctx); vm.runInContext(SRC.split("/* ── 화면 ── */")[0] + "\nthis.WATCH = WATCH;", ctx);
const W = ctx.WATCH;
await test("0 글 풀기 — 시각 · 두 편 · 질문 · 따옴표 물음표 · 장면", async () => {
  const cs = W.chans(BRAND);
  const a = cs[0]; ok(a.videos.length === 2 && a.videos[0].id === V.a1 && a.videos[1].id === V.a2, "두 영상 " + JSON.stringify(a.videos.map(v => v.id)));
  ok(a.videos[0].label === "첫 편" && a.videos[0].marks.map(m => m.t).join() === "2,10,78", "첫 편 시각 " + JSON.stringify(a.videos[0]));
  ok(a.videos[1].label === "2025년 편" && a.videos[1].marks.map(m => m.t).join() === "13,25", "2025년 편 시각 " + JSON.stringify(a.videos[1]));
  ok(a.ask.length === 1 && /제일 먼저 나오는 녀석이 있나요\?$/.test(a.ask[0]) && a.shoot.length === 2 && /급수대/.test(a.mind[0]), "질문 · 촬영 · 기억 " + JSON.stringify([a.shoot, a.ask, a.mind]));
  ok(a.concepts.length === 1 && a.concepts[0].title === "꾸민 관찰 콘셉트", "콘셉트 짝");
  const b = cs[1]; ok(b.videos[0].marks.map(m => m.t).join() === "2,10,84" && b.videos[0].marks[0].what === "농장주 얼굴", "같은 설명 두 시각 " + JSON.stringify(b.videos[0].marks));
  ok(b.notes.some(n => /귀가 신호/.test(n)), "시각 없는 메모");
  ok(b.shoot.length === 2 && /돌아볼까요\?’라고 묻는다\.$/.test(b.shoot[0]) && b.ask.length === 1 && /어떤 반응이 있나요\?$/.test(b.ask[0]), "따옴표 안 물음표에서 안 자름 " + JSON.stringify([b.shoot, b.ask]));
  ok(cs[3].videos[0].id === V.k1 && !cs[3].nObs, "링크 영상 · 시각 없음");
  ok(!cs[4].videos.length && cs[5].sales, "채널만 · 판매");
  ok(W.scenesOf(S1).map(s => s.name).join("/") === "도입/부르기/실제/끝", "표 장면 " + W.scenesOf(S1).map(s => s.name).join("/"));
  ok(W.scenesOf(S2)[0].name === "0:00–0:20 · 그래프", "시간 표 장면 " + W.scenesOf(S2)[0].name);
  ok(W.scenesOf(S3).map(s => s.name).join("/") === "밭에서/부엌에서", "## 장면 " + W.scenesOf(S3).map(s => s.name).join("/"));
  const M = W.model(BRAND, [S1, S2, S3]), R = W.recommend(M, S1);
  ok(R.concept === "꾸민 관찰 콘셉트" && !R.weak && R.list[0].c.name.startsWith("꾸민 부르기"), "대본 1 추천 " + R.list.map(r => r.c.name + ":" + r.score.toFixed(2)).join(", "));
  ok(R.list[0].scene && R.list[0].scene.name === "부르기", "적용 장면 " + JSON.stringify(R.list[0].scene));
  ok(R.own.length === 1 && R.own[0].id === V.r1 && R.own[0].marks[0].t === 113, "근거 영상(뺀 것 제외) · 1:53 " + JSON.stringify(R.own));
  const R2 = W.recommend(M, S2); ok(R2.weak && R2.list.every(r => r.level === "약함"), "맞는 것 없음 " + JSON.stringify(R2.list.map(r => [r.c.name, r.score])));
  const R3 = W.recommend(M, S3); ok(R3.guess && R3.concept === "꾸민 부엌 콘셉트" && R3.list[0].c.name === "꾸민 부엌 다", "콘셉트 짐작 " + R3.concept + " " + R3.list.map(r => r.c.name));
});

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
async function open(path, { w = 390, reset = true } = {}) {
  await size(w);
  if (reset) {
    await P.send("Page.navigate", { url: BASE + path.replace(/[?#].*$/, "").replace(/[^/]*$/, "version.txt") }); await sleep(120);
    await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed()))}); true`);
  }
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(300);
}
const ready = `typeof RAW !== "undefined" && RAW.t1 && RAW["t1.script"] && SETS_LIVE && DB && document.querySelector("#view .card")`;
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const txt = () => ev(`document.getElementById("view").textContent.replace(/\\s+/g, " ")`);
const click = sel => ev(`(() => { const el = ${sel}; if (!el) return false; el.click(); return true; })()`);
const byText = (sel, re) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(x => ${re}.test(x.textContent))`;
async function shot(name) { if (!process.env.SHOT) return; writeFileSync(join(process.env.SHOT, name + ".png"), Buffer.from((await P.send("Page.captureScreenshot", {})).data, "base64")); }
const layout = `(() => { const W = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
  const small = [...document.querySelectorAll("#view .wt-m, #view .wt-th, #view .wt-src, #view .wt-orig, #view [data-act^=watch], #view .wt-seg button, #wt-dock button, #wt-dock a")].filter(b => b.offsetParent && b.getBoundingClientRect().height < 43.5).map(b => b.className + ":" + Math.round(b.getBoundingClientRect().height) + ":" + b.textContent.slice(0, 20));
  return { sw, W, small }; })()`;

for (const w of [390, 1280]) {
  await test(`${w} 1 #watch 채널 기본 — 콘셉트 묶음 · 썸네일 · 시각 · 두 편 · 시각 없음 · 이스케이프`, async () => {
    await open("/content-plan/index.html?b=t1#watch", { w });
    await waitFor(ready + ` && document.querySelector("#view .wt-c")`, 10000, "레퍼런스 카드");
    const t = await txt();
    ok(/🎬 레퍼런스 보기/.test(t) && /채널 기본 추천/.test(t) && /대본별 추천 · 3/.test(t), "머리: " + t.slice(0, 200));
    ok(/🧭 꾸민 관찰 콘셉트/.test(t) && /🧭 꾸민 부엌 콘셉트/.test(t) && /그 밖의 레퍼런스/.test(t), "묶음");
    ok(/먼저 볼 2편/.test(t), "먼저 볼 것: " + (t.match(/먼저 볼 \d편/) || [""])[0]);
    const thumbs = await ev(`[...document.querySelectorAll("#view .wt-c .wt-th img")].map(i => i.getAttribute("src"))`);
    ok(thumbs.includes(`https://i.ytimg.com/vi/${V.a1}/mqdefault.jpg`) && thumbs.includes(`https://i.ytimg.com/vi/${V.a2}/mqdefault.jpg`), "썸네일 " + thumbs.join(" "));
    const a = await ev(`(() => { const c = document.querySelector("#wt-c0"); return { lb: [...c.querySelectorAll(".wt-lb")].map(x => x.textContent), m: [...c.querySelectorAll(".wt-m")].map(x => x.dataset.id + "@" + x.dataset.t) }; })()`);
    ok(a.lb.join() === "첫 편,2025년 편" && a.m.join() === [`${V.a1}@2`, `${V.a1}@10`, `${V.a1}@78`, `${V.a2}@13`, `${V.a2}@25`].join(), "두 편 시각 " + JSON.stringify(a));
    ok(/관찰 시각 없음 — 처음부터 보세요/.test(t) && /영상 링크가 없는 곳 1 — 꾸민 채널만 마 ↗/.test(t), "근거 부족 표시 " + t.slice(-400));
    ok(/📷 이렇게 찍기/.test(t) && /❓ 현장 질문/.test(t) && /⚠ 기억할 점/.test(t), "촬영법 칸");
    ok(/꾸민 부르기 <img src=x/.test(t) && !(await ev(`window.__x || 0`)) && !(await ev(`!!document.querySelector("#view img[src=x]")`)), "이스케이프");
    ok(!/꾸민 상품 바/.test(t), "판매 자료는 영상 보기에 안 나옴");
    const L = await ev(layout); ok(L.sw <= L.W, `가로 넘침 ${L.sw}>${L.W}`); if (w < 700) ok(!L.small.length, "44px 미만: " + L.small.slice(0, 4).join(" | "));
    ok(!(await ev(`!!document.querySelector("#view .nbar")`)), "다음 단계 줄이 보임");
    await shot("watch-ch-" + w);
    noErrors();
  });
}

await test("390 2 시각 칩 → 앱 안 재생 · 원본 ↗ · 다시 그려도 그대로 · 다른 시각 · 닫기", async () => {
  await open("/content-plan/index.html?b=t1#watch", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#wt-c0 .wt-m")`, 10000, "칩");
  await click(`document.querySelector('#wt-c0 .wt-m[data-t="78"]')`);
  await waitFor(`document.querySelector("#wt-dock iframe")`, 3000, "재생 창");
  const d = await ev(`(() => { const f = document.querySelector("#wt-dock iframe"), a = document.querySelector("#wt-dock .wt-orig"); return { src: f.getAttribute("src"), allow: f.getAttribute("allow"), href: a.getAttribute("href"), tgt: a.target, rel: a.rel, chips: document.querySelectorAll("#wt-dock .wt-m").length, on: !!document.querySelector('#wt-dock .wt-m.on[data-t="78"]'), r: (b => ({ top: b.top, bottom: b.bottom, height: b.height }))(document.querySelector("#wt-dock").getBoundingClientRect()), H: innerHeight, pad: getComputedStyle(document.getElementById("view")).paddingBottom }; })()`);
  ok(d.src.startsWith(`https://www.youtube-nocookie.com/embed/${V.a1}?start=78`) && /playsinline=1/.test(d.src), "iframe " + d.src);
  ok(d.href === `https://youtu.be/${V.a1}?t=78` && d.tgt === "_blank" && /noopener/.test(d.rel), "원본 링크 " + JSON.stringify(d));
  ok(d.chips === 3 && d.on, "재생 창 칩 " + d.chips);
  ok(Math.round(d.r.bottom) <= d.H && d.r.top > 0 && parseFloat(d.pad) >= d.r.height, "창 자리 · 본문 여백 " + JSON.stringify(d));
  await ev(`window.__frame = document.querySelector("#wt-dock iframe"); render(); true`);
  ok(await ev(`document.querySelector("#wt-dock iframe") === window.__frame`), "다시 그리면 iframe 이 새로 생김(영상 끊김)");
  await click(`document.querySelector('#wt-dock .wt-m[data-t="2"]')`);
  await waitFor(`/start=2&/.test(document.querySelector("#wt-dock iframe").getAttribute("src"))`, 3000, "다른 시각");
  await click(`document.querySelector('#wt-c0 .wt-th[data-id="${V.a2}"]')`);
  await waitFor(`document.querySelector("#wt-dock iframe").getAttribute("src").indexOf("${V.a2}?start=13") > 0`, 3000, "썸네일 → 첫 시각");
  const L = await ev(layout); ok(L.sw <= L.W && !L.small.length, "재생 창 단추 " + JSON.stringify(L));
  await shot("watch-dock-390");
  await click(`document.querySelector('#wt-dock [data-act="watchclose"]')`);
  await waitFor(`!document.getElementById("wt-dock")`, 3000, "닫기");
  ok(await ev(`!document.documentElement.classList.contains("wt-open")`), "여백 남음");
  noErrors();
});

for (const w of [390, 1280]) {
  await test(`${w} 3 대본 카드 🎬 → #watch/s/<열쇠> — 추천 이유 · 적용할 장면 · 근거 영상`, async () => {
    await open("/content-plan/index.html?b=t1#script", { w });
    await waitFor(ready + ` && document.querySelector('#view [data-act="watchgo"][data-key="W-1"]')`, 10000, "대본 카드 단추");
    await click(`document.querySelector('#view [data-act="watchgo"][data-key="W-1"]')`);
    await waitFor(`location.hash === "#watch/s/W-1" && document.querySelector("#view .wt-rec")`, 5000, "대본별 추천");
    const t = await txt();
    ok(/이름을 부르면 오는 염소가 있을까/.test(t) && /🧭 꾸민 관찰 콘셉트/.test(t), "대본 · 콘셉트");
    ok(/💡 추천 이유/.test(t) && /「꾸민 관찰 콘셉트」 촬영 콘셉트의 레퍼런스예요/.test(t) && /대본과 겹치는 말: /.test(t), "추천 이유: " + t.slice(0, 600));
    ok(/🎯 적용할 장면\s*부르기/.test(t), "적용할 장면: " + (t.match(/🎯 적용할 장면.{0,40}/) || [""])[0]);
    const first = await ev(`document.querySelector("#view .wt-c h3").textContent`); ok(/^꾸민 부르기/.test(first), "1순위 " + first);
    ok(/근거 충분/.test(t), "근거 단계");
    ok(/📎 이 대본이 출발한 영상/.test(t) && /꾸민 근거 영상/.test(t) && !/꾸민 뺀 영상/.test(t), "근거 영상(뺀 것 제외)");
    ok(await ev(`!!document.querySelector('#view .wt-m[data-id="${V.r1}"][data-t="113"]')`), "근거 글의 1:53 칩");
    ok(await ev(`document.getElementById("wt-sc").value === "W-1"`), "대본 고르기 칸");
    const L = await ev(layout); ok(L.sw <= L.W, `가로 넘침 ${L.sw}>${L.W}`); if (w < 700) ok(!L.small.length, "44px 미만: " + L.small.slice(0, 4).join(" | "));
    await shot("watch-sc-" + w);
    noErrors();
  });
}

await test("390 4 맞는 것 없는 대본 → 부족 · 근거 약함 / 고르기 칸으로 바꾸기", async () => {
  await open("/content-plan/index.html?b=t1#watch/s/W-1", { w: 390 });
  await waitFor(ready + ` && document.getElementById("wt-sc")`, 10000, "고르기 칸");
  await ev(`(() => { const s = document.getElementById("wt-sc"); s.value = "P-9"; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  await waitFor(`location.hash === "#watch/s/P-9" && /꾸민 값 이야기/.test(document.getElementById("view").textContent)`, 5000, "P-9");
  const t = await txt();
  ok(/이 대본에 꼭 맞는 레퍼런스가 부족해요/.test(t), "부족 안내: " + t.slice(0, 400));
  ok(!/근거 충분/.test(t) && (/근거 약함/.test(t) || !(await ev(`document.querySelectorAll("#view .wt-rec").length`))), "약함 표시");
  ok(/콘셉트가 안 적혀|맞는 촬영 콘셉트를 못 찾았어요/.test(t), "콘셉트 표시");
  noErrors();
});

await test("1280 5 📋 자료 한눈에 — 대본 장면별 · 채널 주제별 · 판매 자료 · 출처 → 재생", async () => {
  await open("/content-plan/index.html?b=t1#watch/s/W-1/m", { w: 1280 });
  await waitFor(ready + ` && document.querySelector("#view .wt-mat")`, 10000, "자료 묶음");
  let t = await txt();
  ok(/「이름을 부르면 오는 염소가 있을까」을 장면마다 묶었어요/.test(t), "머리");
  const boxes = await ev(`[...document.querySelectorAll("#view .wt-mat")].map(b => b.querySelector("h3").textContent + "|" + [...b.querySelectorAll("h4")].map(h => h.textContent).join(","))`);
  ok(boxes.some(b => /^부르기\|/.test(b) && /📷 촬영할 것/.test(b) && /🔗 출처/.test(b)), "부르기 장면 묶음 " + boxes.join(" / "));
  ok(/대본 부르는 자리 고정 카메라/.test(t) && /✅ 확인할 것/.test(t), "대본 체크 줄이 장면으로");
  await click(`document.querySelector("#view .wt-mat .wt-src[data-act=watchjumpv]")`);
  await waitFor(`document.querySelector("#wt-dock iframe")`, 3000, "출처 → 재생");
  await click(byText("#view [data-act=watchmode]", "/채널 기본/"));
  await waitFor(`location.hash === "#watch/m" && /주제별로/.test(document.getElementById("view").textContent)`, 5000, "채널 자료");
  t = await txt();
  ok(/꾸민 관찰 콘셉트/.test(t) && /선물 전에 확인할 것/.test(t) && /꾸민 상품 바/.test(t) && /한 포 100mL/.test(t), "주제 · 판매 자료: " + t.slice(0, 500));
  ok(!(await ev(`!!document.getElementById("wt-dock")`)), "모드 바꾸면 재생 창 닫힘");
  let L = await ev(layout); ok(L.sw <= L.W, "넘침");
  await shot("watch-mat-1280");
  await size(390); await sleep(200); L = await ev(layout); ok(L.sw <= L.W && !L.small.length, "390 자료: " + JSON.stringify(L));
  noErrors();
});

await test("390 6 뒤로 · 앞으로 · 주소로 바로 열기", async () => {
  await open("/content-plan/index.html?b=t1#watch", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#view .wt-c")`, 10000, "채널 기본");
  await click(byText("#view [data-act=watchmode]", "/대본별/"));
  await waitFor(`location.hash === "#watch/s/W-1"`, 3000, "대본별 주소");
  await click(byText("#view [data-act=watchview]", "/자료 한눈에/"));
  await waitFor(`location.hash === "#watch/s/W-1/m" && document.querySelector("#view .wt-mat")`, 3000, "자료 주소");
  await ev(`history.back(); true`);
  await waitFor(`location.hash === "#watch/s/W-1" && document.querySelector("#view .wt-rec") && !document.querySelector("#view .wt-mat")`, 3000, "뒤로 → 대본 영상");
  await ev(`history.back(); true`);
  await waitFor(`location.hash === "#watch" && /먼저 볼/.test(document.getElementById("view").textContent)`, 3000, "뒤로 → 채널 기본");
  await ev(`history.forward(); true`);
  await waitFor(`location.hash === "#watch/s/W-1" && document.querySelector("#view .wt-rec")`, 3000, "앞으로");
  await click(`document.querySelector('#view [data-act="scgo"][data-to="script"]')`);
  await waitFor(`location.hash === "#script" && document.querySelector('#view [data-sk="W-1"]')`, 3000, "📝 대본 보기");
  await open("/content-plan/index.html?b=t1#watch/s/K-1/m", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#view .wt-mat")`, 10000, "바로 열기");
  const t = await txt(); ok(/꾸민 도시락/.test(t) && /밭에서/.test(t), "K-1 자료 " + t.slice(0, 300));
  await open("/content-plan/index.html?b=t1#watch/s/없는열쇠", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#view .wt-top")`, 10000, "없는 열쇠");
  ok(/그 대본을 이 브랜드에서 못 찾았어요/.test(await txt()), "못 찾음 안내");
  noErrors();
});

await test("7 쓰기 없음 — 레퍼런스 보기에서 ct.set · cmd 에 쓰지 않음", async () => {
  await open("/content-plan/index.html?b=t1#watch", { w: 390 });
  await waitFor(ready + ` && document.querySelector("#wt-c0 .wt-m")`, 10000, "칩");
  const before = await ev(`JSON.stringify(window.__fakeDocs())`);
  await click(`document.querySelector('#wt-c0 .wt-m')`);
  await click(byText("#view [data-act=watchmode]", "/대본별/")); await sleep(300);
  await click(byText("#view [data-act=watchview]", "/자료 한눈에/")); await sleep(300);
  const after = await ev(`JSON.stringify(window.__fakeDocs())`);
  ok(before === after, "서버 문서가 바뀜");
  noErrors();
});

await test("1280 8 한눈에 · 참고 페이지에서 바로 열기", async () => {
  await open("/content-plan/index.html?b=t1#sum", { w: 1280 });
  await waitFor(ready + ` && document.querySelector('#view [data-act="watchgo"]')`, 10000, "한눈에 단추");
  await click(`document.querySelector('#view [data-act="watchgo"]')`);
  await waitFor(`location.hash === "#watch" && document.querySelector("#view .wt-c")`, 3000, "한눈에 → 레퍼런스 보기");
  await open("/content-plan/index.html?b=t1#refpage", { w: 1280 });
  await waitFor(ready + ` && document.querySelector('#view [data-act="watchgo"]')`, 10000, "참고 페이지 단추");
  noErrors();
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
server.close(); chrome.close && chrome.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
