#!/usr/bin/env node
/* 남은 완료 기준 카드 — 모자란 것 · 할 것 · 채팅에서 진행 (2026-12-29). 틀은 tests/ad/review.mjs 와 같다. 꾸민 자료 · 가짜 서버만.
   돌리기: python3 build.py && node tests/ad/lack.mjs [번호,…] · 캡처 SHOTS=<폴더> */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = (process.argv[2] || "").split(",").filter(Boolean), SHOTS = process.env.SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8" }); s.end("<!doctype html><title>blank</title>"); return; }
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

/* ---------- 꾸민 자료 — 실명 · 브랜드 · 원문 없음 ---------- */
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const rpt = o => "```report\n" + JSON.stringify(Object.assign({ say: "", done: [], review: [], next: "", decide: [] }, o)) + "\n```";
const u = (c, ms) => ({ role: "user", content: c, at: iso(ms), rid: "r" + ms });
const a = (c, ms) => ({ role: "assistant", content: c, at: iso(ms) });
const LONG = Array.from({ length: 14 }, (_, i) => `꾸민 설명 ${i + 1}번 줄 — 대화 칸이 스크롤되게 길게 쓴 글이에요.`).join("\n");
const task = (id, title, o) => Object.assign({ id, title: "T-" + title, week: 1, track: "base", products: ["p1"], status: "진행", exists: true, estimate: "1시간",
  crit: [{ box: 0, t: "꾸민 기준 하나 확인", done: false }], book: { glance: "꾸민 한눈에", memo: [], more: "", quiz: [] } }, o);
const PLAN = { title: "광고 실습", subtitle: "시험", channels: { n: { short: "매체가", name: "매체가 검색" } }, order: { channels: ["n"], products: ["p1", "p2"] },
  products: { p1: { name: "상품 A", full: "상품 A", goal: "월 문의 10건", metric: "문의당 비용" }, p2: { name: "상품 B", full: "상품 B", goal: "월 주문 5건", metric: "주문당 비용" } },
  weeks: [{ week: 1, label: "첫 주" }], tracks: [{ id: "base", name: "공통 기반" }, { id: "n", name: "매체가" }], principles: [], budgetShare: { note: "", p1: {}, p2: {} },
  glossary: [], metrics: {}, metricSlots: [], learningLinks: [], boards: [], tools: [] };
const TASKS = [
  task("C1", "전환 태그 설치와 측정 확인"), task("C2", "문의 기록표 칸 정하기"), task("C3", "캠페인 구조 만들기", { track: "n", products: ["p1", "p2"] }),
  task("C4", "주간 성과 점검", { status: "보류", recurring: true }), task("C5", "기초 개념 읽기"), task("C6", "준비 체크 끝내기", { status: "완료" }), task("C7", "아무 단서 없는 과"), task("M2", "꾸민 광고 준비")
];
const TALK = {
  C1: [u("C1 진행해 줘", -3600e3), a(LONG + "\n이렇게 바꿀게요.\n" + rpt({ say: "태그 설치 준비", decide: [] }) + "\n```approve\n제목: 전환 태그 켜기\n태그 · 꺼짐 · 켜짐 · 측정 시작\n```", -3500e3)],
  C2: [u("C2 해 줘", -7200e3), a(LONG + "\n" + rpt({ say: "칸 초안", decide: [{ q: "문의 기록 칸을 몇 개로 할까요", pick: ["5칸", "8칸"] }] }), -7100e3)],
  C3: [u("C3 해 줘", -9000e3), a("## 반복할 업무 방식\n1. 새 캠페인 전에 매번 꾸민 점검표 확인\n" + rpt({ say: "구조 표", review: [{ file: "1 캠페인 구조 표.md", look: "광고 그룹 나눈 기준이 맞는지" }] }), -8900e3)],
  C4: [u("C4 해 줘", -600e3), a(rpt({ say: "보류 과", decide: [{ q: "보류 과 질문", pick: ["예"] }] }), -590e3)],
  C5: [u("C5 해 줘", -300e3), Object.assign(a("⚠ 멈췄어요", -290e3), { err: true })],
  C6: [u("C6 해 줘", -50000e3), a(rpt({ say: "끝", decide: [{ q: "끝난 질문", pick: ["예"] }] }), -49000e3), u("예", -48000e3), a(rpt({ say: "알겠어요" }), -47000e3)]
};
const SEED = {
  "ad.data/main": { plan: PLAN, tasks: TASKS, updatedAt: iso() },
  "ad.data/media": { works: { C3: [{ p: "4_Outputs/광고 실습 앱/결과/C3 캠페인 구조 만들기/1 캠페인 구조 표.md", k: "md", at: iso(-8950e3), txt: "꾸민 표" }] } },
  "ad.talk/wk-C2-lead": { at: iso(-1000e3), title: "업무", turns: [u("[업무 대화 · 단계 세부 · 문의 기록 · 담당 영업팀] 출처: C2 과 · 개선할 업무 방식: 「문의 접수 누락 대조」 · 반복 개선 · 다음 검수 기준: 「빠진 문의 0건」 · 범위: 사업 「상품 A」 한정 · 매체: 공통 — 이 방에서 이어서 정리해 줘.", -1100e3),
    a(rpt({ say: "대조표 초안", decide: [{ q: "누락 기준을 하루로 할까요", pick: ["하루", "이틀"] }] }), -1000e3)], past: [] },
  "vo.in/keep-me": { note: "사용자 자료 — 그대로여야 함" }
};
Object.keys(TALK).forEach(id => { SEED["ad.talk/" + id] = { at: TALK[id][TALK[id].length - 1].at, title: "대화", turns: TALK[id], past: [] }; });

/* 남은 기준 셋 — 내가 할 것 · 기다림(지남 · 아직) · Brainy, 기록만 있는 것, 원문이 달라진 것 */
const CR = ["① **가** — 끝난 기준", "② **나** — 내가 할 기준", "③ **다** — 기다리는 기준", "④ **라** — 시간이 지난 기준", "⑤ **마** — 정리 안 된 기준", "⑥ **바** — 원문이 바뀐 기준"];
const op = (box, o) => Object.assign({ box, criterion: CR[box], lack: "꾸민 모자란 것 " + box, todo: "꾸민 할 것 " + box, who: "Brainy", at: "2026-01-02 10:00" }, o);
const TRACE = { version: 1, lesson: "C7", steps: [{ box: 4, title: "꾸민 단계", status: "기록", time: "2026-01-01 09:00", result: "꾸민 마지막 기록" }, { box: 1, title: "뒤 기록", time: "2026-01-03 09:00", result: "꾸민 새 기록" }], checks: [],
  open: [op(0), op(1, { who: "동욱" }), op(2, { who: "기다림", until: "2099-12-30 09:30" }), op(3, { who: "기다림", until: "2026-01-01 09:30" }), op(5, { criterion: "옛 원문" })] };
Object.assign(TASKS.find(x => x.id === "C7"), { crit: CR.map((t, box) => ({ box, t, done: box === 0 })) });
SEED["ad.data/media"].works.C7 = [{ p: "과정.md", k: "md", at: iso(), x: "```json\n" + JSON.stringify(TRACE) + "\n```" }];
SEED["ad.talk/C1"].turns = TALK.C1;
const m2 = {version:1,lesson:"M2",steps:[{box:0,title:"지난 기록",result:"꾸민 근거",time:"2026-01-01 09:00"}],
  checks:[],open:[op(0,{criterion:"꾸민 기준 하나 확인"})]};
SEED["ad.data/media"].works.M2 = [{p:"과정.md", k:"md", at:iso(), x:"```json\n"+JSON.stringify(m2)+"\n```"}];

const chrome = await launch({ width: 1280, height: 900 });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(x => x.value || x.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const url = e.request.url;
  if (/supabase(\.min)?\.js/.test(url)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (url.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable"); await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)};
  try { const pt = JSON.parse(sessionStorage.getItem("__seedPatch") || "null"); if (pt) Object.keys(pt).forEach(k => { if (pt[k] === null) delete window.__SEED[k]; else window.__SEED[k] = pt[k]; }); } catch (e) {}` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(80); } throw new Error("기다려도 안 됨: " + what); }
async function size(w, h) { h = h || (w < 700 ? 844 : 900); await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700 }); }
let PATCH = null;
async function open(hash, ready) {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(120);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), ${PATCH ? `sessionStorage.setItem("__seedPatch", ${JSON.stringify(JSON.stringify(PATCH))}),` : ""} true`);
  await P.send("Page.navigate", { url: BASE + "/ad/index.html" + hash }); await sleep(200);
  await waitFor(ready || `document.getElementById("ad-review") && !/불러오는 중/.test(document.getElementById("ad-review").textContent)`, 12000, "광고 실습 첫 화면 내 검수");
  await sleep(200);
}
const go = async h => { await ev(`location.hash = ${JSON.stringify(h)}`); await sleep(350); };
const text = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const docs = () => ev(`Object.keys(window.__fakeDocs())`);
const docOf = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const ok = (c, m) => { if (!c) throw new Error(m); };
async function shot(name) { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); }
const results = [];
async function test(no, name, fn) {
  if (ONLY.length && !ONLY.includes(String(no))) return;
  logs = []; const t0 = Date.now();
  try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.slice(0, 4).join(" / ")); results.push([no, name, "통과", Date.now() - t0]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message, Date.now() - t0]); console.log(`✗ ${no}. ${name}\n   ${e.message}${logs.length ? "\n   콘솔: " + logs.slice(0, 5).join(" / ") : ""}`); }
}
const items = () => ev(`[...document.querySelectorAll("#ad-review .rvi")].map(li => ({ key: li.dataset.rvkey, kind: li.querySelector(".rvk").textContent, why: li.querySelector(".rvw").textContent, btns: li.querySelectorAll("a,button").length, href: li.querySelector("a").getAttribute("href") }))`);
const bad = made => made.filter(k => /^(ai\/|taskwork|ad\.data|vault|cmd|ops|pw\.|vo\.in)/.test(k) || k === "ad.talk/_seen");
const inMsgs = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}), m = document.getElementById("wt-msgs"); if (!e || !m) return "없음"; const r = e.getBoundingClientRect(), b = m.getBoundingClientRect();
  return r.top >= b.top - 2 && r.top < b.bottom - 20 && r.top >= 0 && r.top < innerHeight - 20 ? "보임" : "안 보임 " + Math.round(r.top) + " / 칸 " + Math.round(b.top) + "-" + Math.round(b.bottom) + " / 창 " + innerHeight; })()`);
const overflow = () => ev(`document.documentElement.scrollWidth - innerWidth`);
const small = sel => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.textContent.trim().slice(0, 20) + " " + Math.round(e.getBoundingClientRect().height))`);

const card = b => ev(`(() => { const c = document.querySelector('[data-lackbox="${b}"]'); return c ? c.closest(".ad-lack").innerText : ""; })()`);
const turns = async id => ((await docOf("ad.talk/" + id)) || { turns: [] }).turns;
const said = async id => (await turns(id)).filter(x => x.role === "user").map(x => x.content);
const press = (b, did) => ev(`document.querySelector('[data-lackbox="${b}"]${did ? '[data-did]' : ':not([data-did])'}').click()`);
async function openCriteria(id) {
  await open("#book/"+id, `document.querySelector(".ad-lack")`);
  ok(await ev('!document.querySelector(".ad-step[open], .ad-step .ad-lack")'), "남은 일은 기록을 열지 않아도 보여야 함");
}
const C7 = () => openCriteria("C7");

await test(1, "남은 기준마다 모자란 것 · 할 것 · 누가 — 끝난 기준엔 없음 · 없는 정리는 지어내지 않음 · 보기만으로 안 보냄", async () => {
  await size(1280); await C7();
  ok(await ev(`document.querySelectorAll(".ad-lack").length`) === 5 && !(await card(0)), "남은 기준 다섯에만");
  ok(await ev(`document.querySelector("[data-ad-action]").previousElementSibling.dataset.adCriterion==="6" &&
    [...document.querySelectorAll(".al-me dt")].some(dt=>dt.innerText==="내가 할 일" && dt.nextElementSibling.innerText==="꾸민 할 것 1")`), "전체 기준 다음에 실제 내 할 일 표시");
  const c = []; for (let i = 0; i < 6; i++) c.push(await card(i));
  ok(/꾸민 모자란 것 1/.test(c[1]) && /막힌 일/.test(c[1]) && /내가 할 일/.test(c[1]) && /꾸민 할 것 1/.test(c[1]) && /꾸민 새 기록/.test(c[1]), "내 것: " + c[1]);
  ok(/12\/30 09:30부터/.test(c[2]), "기다림: " + c[2]); ok(/이제 확인할 수 있어요/.test(c[3]), "지난 기다림: " + c[3]);
  ok(/꾸민 마지막 기록/.test(c[4]) && /아직 정리하지 않았어요/.test(c[4]), "정리 없음: " + c[4]);
  ok(!/꾸민 모자란 것/.test(c[5]), "원문이 다른 정리가 붙음: " + c[5]);
  ok(!(await said("C7")).length, "보기만으로 보냄"); await shot("lack-1280");
});
await test(2, "▶ 채팅에서 진행 — 그 기준만 집어 한 번 보냄 · 체크는 안 바뀜 · 도는 중엔 또 안 보냄", async () => {
  await size(1280); await C7(); await ev(`localStorage.setItem("__ai_delay", "20000")`); await sleep(600); await press(3); await sleep(900);
  let L = await said("C7"); ok(L.length === 1 && /^C7 ④ 「라」 진행/.test(L[0]) && /꾸민 모자란 것 3/.test(L[0]) && /꾸민 할 것 3/.test(L[0]), "보낸 말: " + JSON.stringify(L));
  await press(1); await sleep(600); ok((await said("C7")).length === 1, "도는 중에 또 보냄");
  ok(!(await docOf("taskwork/ad-C7")), "체크가 바뀜");
});
await test(3, "내가 할 것 「했어요」 — 보내지 않고 입력칸에 채움 · 쓰던 글 보존 · 단추마다 기준 이름", async () => {
  await size(1280); await C7(); await sleep(600); await press(1, true); await sleep(900);
  const v = () => ev(`document.getElementById("wt-in").value`);
  ok(/^C7 ② 「나」에서 내 몫을 했어/.test(await v()) && /내가 정한 것 · 한 것: ?$/.test(await v()), "칸: " + await v()); ok(!(await said("C7")).length, "저절로 보냄");
  await C7(); await sleep(400); await ev(`(() => { const i = document.getElementById("wt-in"); i.value = "쓰던 글"; i.dispatchEvent(new Event("input")); })()`); await press(1, true); await sleep(500);
  ok(/^쓰던 글\n\nC7 ②/.test(await v()), "덮음: " + await v());
  const n = await ev(`[...document.querySelectorAll(".ad-lack button")].map(b => b.getAttribute("aria-label"))`); ok(n.every(Boolean) && new Set(n).size === n.length, "이름 겹침 " + n);
  await size(390); await C7(); await ev(`(document.querySelector('[data-wt-tab="side"]') || { click() {} }).click()`); await sleep(400); await press(1, true); await sleep(700);
  ok(await ev(`(() => { const r = document.getElementById("wt-in").getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; })()`), "폰에서 입력칸이 안 보임"); await shot("lack-did-390");
});
await test(4, "승인 · 고를 것이 열려 있으면 보내지 않고 그 자리만", async () => {
  await size(1280);
  for (const id of ["C1", "C2"]) { await openCriteria(id); await sleep(600); const n = (await turns(id)).length; await press(0); await sleep(700); ok((await turns(id)).length === n, id + " 에서 보냄"); }
});
await test(6, "쓰던 글이 있으면 덮지 않고 뒤에 붙이기만", async () => {
  await size(1280); await C7(); await sleep(600); await ev(`(() => { const i = document.getElementById("wt-in"); i.value = "쓰던 글"; i.dispatchEvent(new Event("input")); })()`); await press(3); await sleep(700);
  const v = await ev(`document.getElementById("wt-in").value`); ok(/^쓰던 글\n\nC7 ④/.test(v), "칸: " + v); ok(!(await said("C7")).length, "저절로 보냄");
});
await test(5, "폰 320 · 390 — 가로 넘침 없음 · 누를 곳 44", async () => {
  for (const w of [320, 390]) { await size(w); await C7(); await ev(`(document.querySelector('[data-wt-tab="side"]') || { click() {} }).click()`); await sleep(400);
    await ev(`document.querySelector(".ad-lack").scrollIntoView()`); await sleep(200);
    ok(await ev(`document.querySelector(".ad-lack").offsetParent !== null`), w + " 카드가 안 보임"); ok(await overflow() <= 0, w + " 넘침 " + await overflow());
    const s = await small(".ad-lack button"); ok(!s.length, w + " 작은 단추 " + s); await shot("lack-" + w); }
});

await test(7, "완료 기준 수정 실패 후 재시도 · 재접속 · 늦은 사본과 새 노트 구분", async () => {
  await size(1280); await C7();
  await ev(`getSelection().selectAllChildren(document.querySelector('#wt-side .ad-select[data-edit-box="1"]'))`);
  await waitFor('document.querySelector(".ad-select-edit")');
  await ev(`document.querySelector('.ad-select-edit').click();
    localStorage.setItem('__fail', JSON.stringify({insert:'ad.data/edit-C7'}));
    document.querySelector('.ad-editor textarea').value='정정한 기준';
    document.querySelector('.ad-editor form').requestSubmit()`);
  await waitFor(`document.querySelector('.ad-editor').innerText.includes("다시 시도")`);
  await ev(`localStorage.removeItem('__fail');document.querySelector('.ad-editor form').requestSubmit()`);
  const side = 'document.querySelector("#wt-side")';
  await waitFor(side + '.innerText.includes("정정한 기준")');
  const beforeReload = await ev("performance.timeOrigin");
  await P.send("Page.reload");
  await waitFor("performance.timeOrigin !== " + beforeReload);
  await waitFor(side + '.innerText.includes("정정한 기준")');
  const check = side + `.querySelector('[data-crit][data-box="1"]')`;
  // 3번은 기다림만 있고, 5번에는 접어 둘 과거 기록이 있다.
  const other = side + `.querySelector('[data-ad-criterion="5"] .ad-step')`;
  await waitFor(check + '.disabled === false && ' + other);
  // 새로고침 뒤 자리 복원은 실제 마우스나 키보드 입력에서 멈춘다.
  const point = await ev(`(() => {
    const s=${other}.querySelector("summary");
    s.scrollIntoView({block:"center"});
    const r=s.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  })()`);
  for (const type of ["mousePressed","mouseReleased"])
    await P.send("Input.dispatchMouseEvent",{type,...point,button:"left",clickCount:1});
  ok(await ev(other + '.open'), "체크 전 상세 열기 실패");
  await ev(check + '.click()');
  await waitFor('window.__fakeDocs()["taskwork/ad-C7"]?.data.steps[1] === true');
  await sleep(300);
  ok(await ev(other + '.open'), "체크 뒤 상세 펼침 유지 실패");
  await ev(`window.__fakeRemoteSet("taskwork/ad-C7", {...window.__fakeDocs()["taskwork/ad-C7"].data,synced:true,steps:{}})`);
  await sleep(250);
  ok(await ev(check + '.getAttribute("aria-pressed")==="true"'), "늦게 도착한 이전 값으로 덮임");
  await ev(`window.__fakeRemoteSet("ad.data/main", {...window.__fakeDocs()["ad.data/main"].data,updatedAt:new Date(Date.now()+2000).toISOString()})`);
  await waitFor(check + '.getAttribute("aria-pressed")==="false"');
});

await test(8, "M2에서 막힌 일과 담당별 할 일은 처음부터 표시하고 기록만 접기", async () => {
  for (const w of [320,390,1280]) {
    await size(w); await openCriteria("M2");
    if (w < 760) await ev('document.querySelector("[data-wt-tab=side]").click()');
    await sleep(250);
    for (const [step,expanded] of [false,true,false].entries()) {
      if (step) await ev('document.querySelector(".ad-step summary").click()');
      ok(await ev(`(() => {
        const d=document.querySelector(".ad-todo"), s=d.innerText;
        return d.querySelector(".ad-step").open===${expanded} && s.includes("지난 기록")===${expanded}
          && ["완료 기준 0/1","막힌 일","꾸민 모자란 것 0","Brainy가 할 일","꾸민 할 것 0","내가 할 일","예산"].every(x=>s.includes(x))
          && !s.includes("지금 맡은 일이 없어요") && d.scrollWidth<=d.clientWidth;
      })()`), w+" 표시와 접기 "+expanded);
      if (!step) await shot("m2-"+w);
    }
    ok(!(await said("M2")).length, "기록을 보면서 전송");
  }
});

console.log("\n" + results.map(r => `${r[0]}. ${r[2] === "통과" ? "✓" : "✗"} ${r[1]} — ${r[2]} (${r[3]}ms)`).join("\n"));
chrome.close(); server.close();
process.exit(results.some(r => r[2] !== "통과") ? 1 : 0);
