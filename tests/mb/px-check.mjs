#!/usr/bin/env node
/* 모든 웹앱에서 예시 본문을 쉬운 말로 바꾼 뒤 일부만 다시 쓰기. 시험 DB와 가짜 AI만 사용.
   옆에 content-plan을 두고 python3 build.py 후 node tests/mb/px-check.mjs [home,vocab,...]
   390px에서 선택·다시 쓰기·민감한 칸 제외, 1280px에서 새로고침·되돌리기·원문 복원. */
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
import { SEED as PX_SEED } from "../px/fixtures.mjs";
import { SEED as PL_SEED } from "../pl/fixtures.mjs";
const click = s=>ev('document.querySelector('+JSON.stringify(s)+').click(),true');
const untilSel = (s,wait=2800)=> waitFor('document.querySelector('+JSON.stringify(s)+')',wait,s);
async function pick(s, end){
  const selected=await ev(`(()=>{const el=document.querySelector(${JSON.stringify(s)});if(!el) return false;
    const range=document.createRange();range.selectNodeContents(el);el.scrollIntoView({block:"center"});getSelection().removeAllRanges();getSelection().addRange(range);return getSelection().toString()})()`);
  ok(selected, "고를 수 없음 "+s);
  if(end===false){await sleep(320);ok(await ev('!document.querySelector(".ln-pickbar:not([hidden])")'),"입력/조작 칸에도 뜸 "+s);return}
  await untilSel(".ln-pickbar:not([hidden]) [data-lnext=px-easy]");
  ok(await ev('document.querySelectorAll(".ln-pickbar [data-lnext=px-easy]").length===1'),"메뉴 중복");
  await click('[data-lnext=px-easy]'); await untilSel(end);
  const text=await ev('document.querySelector("dialog .px-q").textContent');
  ok(text===selected,"미리보기 다름 "+text);
  ok(await ev('document.querySelector("dialog").getBoundingClientRect().right<=innerWidth+1'),"창 넘침");
}
const readyDoc = `(()=>{let root=document.createElement('article');root.id='px-fixture';root.dataset.learnpick='';root.innerHTML='<div><p id="first-p">검수용으로 만든 첫 번째 문장입니다.</p><div data-private>SECRET-CANARY</div><p id="other-p">고르지 않은 맨 아래 문장입니다.</p></div><div data-learnskip>건너뛰는 글입니다</div><button>메뉴 선택 금지</button>';document.body.prepend(root);return true})()`;
const first="**첫 문단**은 유지합니다.\\n\\n**같은 구절** 두 번째 문단입니다.\\n\\n- 마지막 목록을 유지합니다.";
for(const app of APPS) await test(app,async()=>{
 const key=app==="content-plan"?"content":app;
 await open(app,390,app==="home"?HOME_SEED:app==="content-plan"?CT_SEED:app==="palace"?PL_SEED:PX_SEED);
 const check=await ev(`[window.BRAINY_APP.key,typeof window.LN,typeof window.PX,window.BRAINY_APP.colls.filter(c=>c==='px.edit').length,window.BRAINY_APP.only?.['px.edit']?.app]`);
 ok(check[0]===key && check[1]==="object"&&check[2]==="object"&&check[3]===1&&check[4]===key, "공통 기능·저장 범위 "+JSON.stringify(check));
 await ev(readyDoc);
 await ev(`window.__AI_REPLY=()=>JSON.stringify({text:"${first}"}),localStorage.setItem('__ai_delay','90'),true`);
 await pick('#px-fixture [data-learnskip]',false);
 await pick('#px-fixture button',false);
 await pick('#px-fixture [data-private]',false);
 await ev(`(()=>{let r=document.createRange();r.setStartBefore(document.querySelector("#first-p"));r.setEndAfter(document.querySelector("#other-p"));getSelection().removeAllRanges();getSelection().addRange(r);return true})()`);
 await sleep(300);ok(await ev('!document.querySelector(".ln-pickbar:not([hidden])")'),"비공개 영역 가로지르기");
 await pick('#first-p' ,'[data-pxgo]');await click('[data-pxgo]');
 await untilSel('#px-fixture .px-body [data-pxl="2"]',5500);
 await ev('window.__AI_REPLY=()=>JSON.stringify({text:"쉬워진 두 번째 문장."}),true');
 await pick('#px-fixture .px-body [data-pxl="2"]','[data-pxsubgo]');
 if(app==="palace"||app==="vocab")await shot("px-"+app);
 await click('[data-pxsubgo]');await untilSel('#px-fixture [data-pxundo]',5500);await sleep(180);
 const docs=await ev('Object.entries(window.__fakeDocs()).filter(([p])=>p.startsWith("px.edit/")).map(([p,v])=>v.data)');
 ok(!JSON.stringify(docs).includes('SECRET-CANARY'),'비공개 문구가 포함됨');
 ok(docs.length===1&&docs[0].app===key&&docs[0].out.text==="**첫 문단**은 유지합니다.\n\n쉬워진 두 번째 문장.\n\n- 마지막 목록을 유지합니다."&&docs[0].status==="저장", "저장 확인 "+JSON.stringify(docs).slice(-200));
 if(app==="home"){
   await ev('document.querySelector("#px-fixture").remove(),true');await sleep(350);
   await ev(readyDoc.replace("root.dataset.learnpick", "root.dataset.pxscope='another';root.dataset.learnpick"));await sleep(500);
   ok(await ev('!document.querySelector("#px-fixture .px-new")'),"자료가 바뀌어도 붙음");
 }
 await size(1280);await P.send("Page.reload",{ignoreCache:true});await sleep(800);
 await ev(readyDoc);await untilSel('#px-fixture [data-pxundo]',4500);
 ok(await ev('document.querySelector("#px-fixture .px-body").innerText.includes("쉬워진 두 번째 문장.")'),"새로고침 후 사라짐");
 await click('#px-fixture [data-pxundo]');await sleep(250);ok(await ev('document.querySelector("#px-fixture .px-body").innerText.includes("같은 구절")'),"되돌리기 실패");
 await click('#px-fixture [data-pxdel]');await sleep(300);
 ok(await ev('!document.querySelector("#px-fixture .px-new") && document.querySelector("#first-p").innerText==="검수용으로 만든 첫 번째 문장입니다."&&document.querySelector("#other-p").innerText==="고르지 않은 맨 아래 문장입니다."'),"원문 복원 실패");
 noErrors();
});
P.close();chrome.close();server.close();console.log(results.filter(x=>x[1]==="통과").length+"/"+results.length+" 통과");process.exit(results.some(x=>x[1]!=="통과")?1:0);
