#!/usr/bin/env node
/* 프로젝트 작업실 — 📘 교과서 한 장 시험 (2026-12-24 동욱 「프로젝트 작업실도 필요한 내용들을 교과서로 만들수 있는 방향 만들도록 하자」)
   조립한 pw/ 를 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만. 맥 쪽은 tb.req → tb.page 를 손으로 흉내.
   돌리기: python3 build.py && node tests/pw/book.mjs   (한 가지만: node tests/pw/book.mjs 3)
   1 대화 답 · 노트에서 고르기 → 「📘 교과서 재료로」 → 그 태스크 바구니(어디서 붙음) · 쓰던 글 · 대화 스크롤 그대로 · 서버 대화 · 태스크 기록 안 바뀜
   2 붙여 넣기 · 빼기 · 다른 태스크로 가면 그 태스크 바구니(섞이지 않음) · 돌아오면 그대로
   3 만들기 → tb.req 에 고른 글만(지난 대화 · 고르지 않은 답 없음) · 프로젝트 · 태스크 맞음 · 보낸 뒤 비움 / 못 보내면 그대로
   4 맥이 올린 한 장 → 태스크 칸 목록 → #b 읽기(핵심 · 왜 중요한가 · 실제 예 · 다음에 해 볼 일 · 확인 문제 · 고른 글 원문) → 「작업으로」 돌아가면 쓰던 글 그대로
   5 프로젝트 화면 「📘 교과서」는 그 프로젝트 것만(다른 프로젝트 · 강의 실습 참고서 안 섞임) · 만드는 중 · 못 만듦(같은 재료로 다시 맡기기)
   6 390 · 320 · 1280 — 칸 접힘 높이 · 펼침 · 읽기 화면 가로 넘침 없음 · 폰 대화 목록 높이 유지
   7 응답 전 연타 → 요청 하나 · 보내는 동안 새로 담은 재료는 남고 보낸 것만 빠짐
   8 이 기기 저장(localStorage)에 못 쓰면 담았다고 하지 않고 붙여 넣은 글을 지우지 않음
   9 읽기 화면 문구 — 작업실 한 장은 「교과서 한 장 · 고른 글 · 1~5분」(교안 · 5~15분 · 챕터 아님) */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const ymd = ms => { const d = new Date(Date.now() + ms), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const DAY = 864e5;

/* ---------- 꾸민 자료 ---------- */
const N1 = "가상 태스크 하나", N2 = "가상 태스크 둘", N3 = "가상 태스크 셋", PA = "가상 프로젝트 가", PB = "가상 프로젝트 나";
const PROJ = [{ name: PA, tier: "핵심", about: "꾸민 소개 가" }, { name: PB, tier: "보조", about: "꾸민 소개 나" }];
const T1 = { key: "k1", name: N1, project: PA, status: "진행", due: ymd(2 * DAY), crit: [{ box: 1, t: "꾸민 첫 기준", done: false }], log: [], why: "꾸민 이유 — 노트에서 고를 글", next: "꾸민 다음" };
const T2 = { key: "k2", name: N2, project: PA, status: "할일", crit: [], log: [], why: "둘째 태스크 이유" };
const T3 = { key: "k3", name: N3, project: PB, status: "할일", crit: [], log: [], why: "" };
const MAIN = { updatedAt: iso(), projects: PROJ, tasks: [T1, T2, T3], today: { date: ymd(0), plan: [] } };
const ANS1 = "첫 답 — 고르지 않을 글이에요. 비밀 아닌 꾸민 내용.";
const ANS2 = "고를 답 — 전환율은 방문 100명 중 2명이 사면 2%예요.";
const PAST = { at: iso(-3600e3), title: "지난 대화", turns: [{ role: "user", content: "지난 질문", at: iso(-2 * DAY) }, { role: "assistant", content: "지난 답 — 섞이면 안 되는 글", at: iso(-2 * DAY + 6e4) }] };
const TALK1 = { at: iso(-600e3), title: "", past: [PAST], turns: [
  { role: "user", content: "꾸민 질문 하나", at: iso(-500e3) }, { role: "assistant", content: ANS1, at: iso(-480e3), done: iso(-470e3) },
  { role: "user", content: "꾸민 질문 둘", at: iso(-400e3) }, { role: "assistant", content: ANS2, at: iso(-380e3), done: iso(-370e3) }] };
const MEDIA = { works: { [N1]: [{ p: `4_Outputs/프로젝트 작업실/결과/${N1}/보고서.md`, n: "보고서", k: "md", at: iso(-300e3), t: "꾸민 보고서", x: "꾸민 보고서 — 결과 글에서 고를 문장이에요." }] } };
const PAGE_MD = `# 꾸민 전환율 한 장

> [!핵심] 꾸민 핵심 한 문장이에요.

꾸민 첫 문단이에요. 고른 글로 만든 한 장이에요.

### 핵심
꾸민 핵심 설명 ==꾸민 형광펜== 이에요.

### 왜 중요한가
꾸민 이유예요.

### 실제 예
꾸민 예 — 100명 중 2명.

### 다음에 해 볼 일
1. 꾸민 첫 단계
2. 꾸민 둘째 단계

## 확인 문제

### 문제 1
꾸민 문제예요?

> [!정답] 꾸민 정답
> 꾸민 해설이에요.
`;
const SEED = (extra = {}) => Object.assign({ "pw.data/main": MAIN, "pw.data/media": MEDIA, "pw.talk/k1": TALK1,
  "tb.page/course-x-p1": { app: "course", key: "course-x-p1", unit: "강의 참고서 — 섞이면 안 됨", md: "# 강의 참고서\n\n## 파트 요약 해설\n강의 글.", at: iso(-DAY) } }, extra);

/* ---------- 서버 · Chrome ---------- */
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
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what + " / " + logs.slice(0, 3).join(" / ").slice(0, 600));
}
async function size(w, h = w < 700 ? 844 : 900) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
const hashOf = n => "#t/" + encodeURIComponent(n);
async function open(w, seed = SEED(), name = N1, keepLocal = null) {
  await size(w);
  await P.send("Page.navigate", { url: BASE + "/brainy-today/pw/version.txt" }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))}); ${keepLocal ? `Object.entries(${JSON.stringify(keepLocal)}).forEach(([k, v]) => localStorage.setItem(k, v));` : ""} true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + "/brainy-today/pw/index.html?solo=1" + hashOf(name) });
  await waitFor(`document.readyState === "complete" && document.querySelector("#wt #wt-msgs") && document.querySelector("#t-bk .pwb")`, 12000, "작업실 · 교과서 칸 열림");
  await waitFor(`!/불러오는 중/.test(document.getElementById("wt-msgs").textContent)`, 8000, "대화 불러옴");
  await sleep(600);
}
const db = path => ev(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")[${JSON.stringify(path)}] || {}).data || null`);
const dbKeys = pre => ev(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(k => k.indexOf(${JSON.stringify(pre)}) === 0)`);
const remoteSet = (path, data) => ev(`window.__fakeRemoteSet(${JSON.stringify(path)}, ${JSON.stringify(data)}), 1`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const noErrors = what => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, what + " 콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const type = text => ev(`(() => { const ta = document.getElementById("wt-in"); ta.focus(); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
/* 글 고르기 — sel 안에서 needle 글자를 덮는 범위를 고르고 고른 글 줄을 기다린다 */
async function pick(sel, needle) {
  const r = await ev(`(() => {
    const roots = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => e.getClientRects().length);
    for (const root of roots) {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { const i = n.data.indexOf(${JSON.stringify(needle)}); if (i >= 0) {
        const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + ${needle.length});
        const s = getSelection(); s.removeAllRanges(); s.addRange(rg); return "ok"; } }
    }
    return "없음 " + roots.length;
  })()`);
  ok(r === "ok", `고를 글을 못 찾음 (${sel} · ${needle}) — ${r}`);
  await waitFor(`(() => { const b = document.querySelector(".ln-pickbar"); return b && !b.hidden && b.querySelector('[data-lnext="pw-book"]'); })()`, 3000, "고른 글 줄 · 📘 교과서 재료로");
}
const clickExt = async () => { await ev(`document.querySelector('.ln-pickbar [data-lnext="pw-book"]').click(), 1`); await sleep(300); };
const basket = k => ev(`JSON.parse(localStorage.getItem("pw.bk.${k}") || "[]")`);
const msgsTop = () => ev(`document.getElementById("wt-msgs").scrollTop`);
const draft = () => ev(`document.getElementById("wt-in").value`);
const bk = () => ev(`(() => { const d = document.querySelector("#t-bk .pwb"); return d ? { open: d.open, sum: d.querySelector("summary").textContent, items: [...d.querySelectorAll(".pwb-items li")].map(li => li.querySelector(".pwb-from").textContent + " | " + li.querySelector("p").textContent), go: !!d.querySelector("[data-pwbgo]:not([disabled])"), list: [...d.querySelectorAll(".pwb-list a.pwb-t")].map(a => a.textContent) } : null; })()`);

await test(1, "대화 답 · 노트 · 결과 글에서 고르기 → 그 태스크 재료 · 쓰던 글 · 스크롤 · 서버 대화 그대로", async () => {
  await open(1280);
  const talkBefore = JSON.stringify(await db("pw.talk/k1"));
  await type("쓰던 글 — 지우면 안 됨");
  await ev(`document.activeElement.blur(), 1`);
  const top0 = await msgsTop();
  await pick("#wt .tm.ai", "고를 답 — 전환율은");
  await clickExt();
  let L = await basket("k1");
  ok(L.length === 1 && /^대화 답/.test(L[0].from) && L[0].text.indexOf("고를 답") === 0 && L[0].taskKey === "k1", "대화 답 재료 " + JSON.stringify(L));
  ok(!/첫 답|지난 답/.test(L[0].text), "고르지 않은 답이 섞임 " + L[0].text);
  const b1 = await bk();
  ok(b1 && b1.open && /재료 1개/.test(b1.sum) && b1.items.length === 1 && b1.go, "칸이 펼쳐지고 재료 1개 · 만들기 단추 " + JSON.stringify(b1));
  ok(await draft() === "쓰던 글 — 지우면 안 됨", "쓰던 글이 바뀜 " + await draft());
  ok(Math.abs((await msgsTop()) - top0) <= 2, `대화 스크롤이 움직임 ${top0} → ${await msgsTop()}`);
  // 노트 탭
  await ev(`document.querySelector('#wt [data-wt-tab="book"]').click(), 1`); await sleep(250);
  await pick("#wt .pw-note", "꾸민 이유 — 노트에서 고를 글");
  await clickExt();
  L = await basket("k1");
  ok(L.length === 2 && /^노트/.test(L[1].from), "노트 재료 " + JSON.stringify(L));
  // 결과 글 크게 보기(보고서)
  await ev(`document.querySelector('#wt [data-wt-tab="chat"]').click(), 1`); await sleep(200);
  const opened = await ev(`(() => { const b = [...document.querySelectorAll("#wt [data-lb]")].filter(x => x.getClientRects().length)[0]; if (!b) return false; b.click(); return true; })()`);
  if (opened) {
    await sleep(200);
    await pick("#lb .md", "결과 글에서 고를 문장");
    await clickExt();
    L = await basket("k1");
    ok(L.length === 3 && /^결과/.test(L[2].from), "결과 글 재료 " + JSON.stringify(L.map(x => x.from)));
    await ev(`WM.close(), 1`); await sleep(150);
  } else console.log("    (결과 카드가 이 화면에 안 보여 크게 보기 고르기는 건너뜀)");
  ok(await draft() === "쓰던 글 — 지우면 안 됨", "쓰던 글이 바뀜(노트 · 결과 뒤)");
  ok(JSON.stringify(await db("pw.talk/k1")) === talkBefore, "서버 대화가 바뀜 — 고르기는 읽기만이어야");
  ok(!(await db("taskwork/pw-k1")), "태스크 기록(taskwork)이 생김 — 고르기만으로는 안 됨");
  noErrors("고르기");
});

await test(2, "붙여 넣기 · 빼기 · 다른 태스크 바구니는 따로 · 돌아오면 그대로", async () => {
  await open(1280);
  await ev(`document.querySelector("#t-bk .pwb").open = true, 1`); await sleep(150);
  await ev(`(() => { const t = document.querySelector("[data-pwbpaste]"); t.focus(); t.value = "붙여 넣은 꾸민 메모 — 보고서 일부"; t.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector("[data-pwbadd]").click(); return 1; })()`);
  await sleep(250);
  await ev(`(() => { const t = document.querySelector("[data-pwbpaste]"); t.focus(); t.value = "두 번째 붙여 넣기"; t.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector("[data-pwbadd]").click(); return 1; })()`);
  await sleep(250);
  let L = await basket("k1");
  ok(L.length === 2 && L[0].from === "붙여 넣음", "붙여 넣기 2개 " + JSON.stringify(L));
  ok(await ev(`document.querySelector("[data-pwbpaste]").value`) === "", "넣은 뒤 붙여 넣기 칸이 비지 않음");
  await ev(`document.querySelector('[data-pwbdel="k1|0"]').click(), 1`); await sleep(200);
  L = await basket("k1");
  ok(L.length === 1 && L[0].text === "두 번째 붙여 넣기", "빼기 " + JSON.stringify(L));
  await type("k1 에서 쓰던 글");
  await ev(`location.hash = ${JSON.stringify(hashOf(N2))}, 1`);
  await waitFor(`document.querySelector("#wt .wt-head .wt-t") && document.querySelector("#wt .wt-head .wt-t").textContent === ${JSON.stringify(N2)}`, 5000, "둘째 태스크");
  await sleep(300);
  const b2 = await bk();
  ok(b2 && /재료 없음/.test(b2.sum) && !b2.items.length && !b2.go, "둘째 태스크 칸에 첫 태스크 재료가 보임 " + JSON.stringify(b2));
  ok((await basket("k2")).length === 0, "둘째 태스크 바구니가 비어 있지 않음");
  await ev(`location.hash = ${JSON.stringify(hashOf(N1))}, 1`);
  await waitFor(`document.querySelector("#wt .wt-head .wt-t").textContent === ${JSON.stringify(N1)}`, 5000, "첫 태스크로");
  await sleep(300);
  ok((await basket("k1")).length === 1 && /재료 1개/.test((await bk()).sum), "돌아오니 재료가 바뀜");
  ok(await draft() === "k1 에서 쓰던 글", "돌아오니 쓰던 글이 바뀜 " + await draft());
  noErrors("붙여 넣기");
});

await test(3, "만들기 — tb.req 에 고른 글만 · 프로젝트 · 태스크 · 보낸 뒤 비움 / 못 보내면 그대로", async () => {
  const pre = { "pw.bk.k1": JSON.stringify([{ from: "대화 답 · 꾸민", text: ANS2, at: iso(), taskKey: "k1" }, { from: "노트 · 꾸민", text: "꾸민 노트 글", at: iso(), taskKey: "k1" },
    { from: "섞인 것", text: "다른 태스크 글 — 걸러져야", at: iso(), taskKey: "k2" }]) };
  await open(1280, SEED(), N1, pre);
  const talkBefore = JSON.stringify(await db("pw.talk/k1"));
  await ev(`document.querySelector("#t-bk .pwb").open = true, 1`); await sleep(150);
  const b0 = await bk();
  ok(b0.items.length === 2, "다른 태스크 열쇠의 재료가 칸에 보임 " + JSON.stringify(b0.items));
  // 못 보내는 경우 — 재료 그대로
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "tb.req/" })), 1`);
  await ev(`(() => { const i = document.querySelector("[data-pwbtitle]"); i.focus(); i.value = "꾸민 전환율 한 장"; i.dispatchEvent(new Event("input", { bubbles: true })); i.blur(); document.querySelector("[data-pwbgo]").click(); return 1; })()`);
  await sleep(600);
  ok((await basket("k1")).filter(x => x.taskKey === "k1").length === 2, "못 보냈는데 재료가 비워짐");
  ok(!(await dbKeys("tb.req/")).length, "못 보냈는데 요청이 남음");
  const pend = await ev(`JSON.parse(localStorage.getItem("pw.bk.pend.k1") || "null")`);
  ok(pend && /^pw-/.test(pend.id), "확인 못 한 요청이 이 기기에 남아야(같은 id 로 다시 보내기) " + JSON.stringify(pend));
  ok(!(await ev(`window.__FAKELOG.filter(x => x[0] === "delete" && String(x[1]).indexOf("tb.req/") >= 0).length`)), "못 받았다고 서버 요청을 지움 — 실제로 들어갔을 수 있다");
  const f1 = await ev(`(() => { const d = document.querySelector("#t-bk .pwb"); return { warn: (d.querySelector(".pwb-pend") || {}).textContent || "", re: !!d.querySelector("[data-pwbresend]"), go: !!d.querySelector("[data-pwbgo]:not([disabled])"), list: [...d.querySelectorAll(".pwb-list li")].map(li => li.textContent) }; })()`);
  ok(/확인하지 못했어요/.test(f1.warn) && f1.re && !f1.go, "실패 표시 · 다시 보내기 · 새 만들기 막힘 " + JSON.stringify(f1));
  ok(f1.list.some(x => /보내기 확인 안 됨/.test(x)), "목록에 「보내기 확인 안 됨」 " + JSON.stringify(f1.list));
  await ev(`document.querySelector("[data-pwbresend]").click(), 1`); await sleep(600);   // 아직 끊김 — 또 실패해도 그대로
  ok((await basket("k1")).filter(x => x.taskKey === "k1").length === 2 && !(await dbKeys("tb.req/")).length, "두 번째 실패에도 재료 그대로");
  await ev(`localStorage.removeItem("__fail"), 1`);
  await ev(`document.querySelector("[data-pwbresend]").click(), 1`);
  await waitFor(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(k => k.indexOf("tb.req/pw-") === 0)`, 4000, "tb.req 저장");
  await sleep(300);
  const keys = await dbKeys("tb.req/pw-");
  ok(keys.length === 1 && keys[0] === "tb.req/" + pend.id, "요청 수 · 같은 id " + keys + " / " + pend.id);
  ok(!(await ev(`localStorage.getItem("pw.bk.pend.k1")`)), "보낸 뒤 확인 못 한 요청 기록이 남음");
  const r = await db(keys[0]);
  ok(r.app === "pw" && r.status === "대기" && r.unit === "꾸민 전환율 한 장" && r.project === PA && r.task === N1 && r.taskKey === "k1" && r.key === keys[0].slice(7), "요청 값 " + JSON.stringify(r).slice(0, 300));
  ok(r.src.length === 2 && r.src[0].text === ANS2 && r.src[1].text === "꾸민 노트 글", "고른 글만 실려야 " + JSON.stringify(r.src));
  const all = JSON.stringify(r);
  ok(!/지난 답|첫 답|다른 태스크 글|꾸민 질문/.test(all), "고르지 않은 글 · 다른 태스크 글이 섞임");
  ok((await basket("k1")).length === 0, "보낸 뒤 바구니가 안 비워짐");
  ok(JSON.stringify(await db("pw.talk/k1")) === talkBefore, "서버 대화가 바뀜");
  await sleep(200);
  const b1 = await bk();
  ok(b1.list.some(x => /꾸민 전환율 한 장/.test(x)) && /만드는 중 1/.test(b1.sum), "칸 목록에 만드는 중으로 보여야 " + JSON.stringify(b1));
  noErrors("만들기");
});

const ID = "pw-test1";
const REQ = { app: "pw", key: ID, status: "끝", at: iso(-60e3), unit: "꾸민 전환율 한 장", project: PA, task: N1, taskKey: "k1", src: [{ from: "대화 답 · 꾸민", text: ANS2 }, { from: "노트 · 꾸민", text: "꾸민 노트 글" }], msg: "확인 문제 1" };
const PAGE = { app: "pw", key: ID, unit: "꾸민 전환율 한 장", md: PAGE_MD, at: iso(-30e3), path: `4_Outputs/프로젝트 작업실/교과서/${PA}/꾸민 전환율 한 장.md`, chars: PAGE_MD.length, project: PA, task: N1 };

await test(4, "맥이 올린 한 장 → 태스크 칸 목록 → 읽기(틀 다섯 칸 · 원문) → 작업으로 돌아가면 쓰던 글 그대로", async () => {
  await open(1280, SEED({ "tb.req/pw-test1": Object.assign({}, REQ, { status: "만드는 중", step: "읽기 · 재료" }) }));
  ok(/만드는 중 1/.test((await bk()).sum), "만드는 중 표시 " + (await bk()).sum);
  await type("읽으러 가기 전 쓰던 글");
  await remoteSet("tb.page/" + ID, PAGE); await remoteSet("tb.req/" + ID, REQ); await sleep(800);
  let b = await bk();
  ok(/· 1장/.test(b.sum) && b.list.some(x => /꾸민 전환율 한 장/.test(x)), "맥이 올린 뒤 목록 " + JSON.stringify(b));
  ok(await draft() === "읽으러 가기 전 쓰던 글", "새 자료가 와서 쓰던 글이 바뀜");
  await ev(`document.querySelector("#t-bk .pwb").open = true, 1`); await sleep(100);
  await ev(`document.querySelector('#t-bk a.pwb-t[href="#b/${ID}"]').click(), 1`);
  await waitFor(`location.hash === "#b/${ID}" && document.querySelector("#bbox .tb-doc")`, 5000, "읽기 화면");
  await sleep(300);
  const v = await ev(`(() => { const d = document.querySelector("#bbox .tb-doc"), tx = d.textContent; return { title: (d.querySelector(".tb-title") || {}).textContent, heads: [...d.querySelectorAll(".tb-h3")].map(h => h.textContent), key: !!d.querySelector(".tb-co-key"), quiz: !!d.querySelector('[data-tbsec] summary') && /확인 문제/.test(tx), ans: !!d.querySelector(".tb-ans"), back: (document.querySelector("#bbox .pwb-nav a.btn.primary") || {}).getAttribute ? document.querySelector("#bbox .pwb-nav a.btn.primary").getAttribute("href") : "", src: document.querySelectorAll("#bbox .pwb-src .pwb-s").length, chat: !!d.querySelector("[data-tbchat]"), course: /강의 참고서/.test(document.body.textContent), sw: document.documentElement.scrollWidth, W: innerWidth }; })()`);
  ok(v.title === "꾸민 전환율 한 장", "제목 " + v.title);
  ok(["핵심", "왜 중요한가", "실제 예", "다음에 해 볼 일"].every(h => v.heads.indexOf(h) >= 0), "본문 네 칸이 펼쳐 보여야 " + JSON.stringify(v.heads));
  ok(v.key && v.quiz && v.ans && v.chat, "핵심 상자 · 확인 문제 · 정답 접힘 · 챗으로 고치기 " + JSON.stringify(v));
  ok(v.back === hashOf(N1), "「작업으로」 주소 " + v.back);
  ok(v.src === 2, "고른 글 원문 2개 " + v.src);
  ok(!v.course, "강의 실습 참고서가 섞여 보임");
  ok(v.sw <= v.W + 1, `가로 넘침 ${v.sw}`);
  await ev(`document.querySelector("#bbox .pwb-nav a.btn.primary").click(), 1`);
  await waitFor(`location.hash === ${JSON.stringify(hashOf(N1))} && document.querySelector("#wt-in")`, 5000, "작업으로 돌아옴");
  await sleep(300);
  ok(await draft() === "읽으러 가기 전 쓰던 글", "돌아오니 쓰던 글이 바뀜 " + await draft());
  noErrors("읽기");
});

await test(5, "프로젝트 화면 📘 교과서 — 그 프로젝트 것만 · 못 만듦 → 같은 재료로 다시 맡기기", async () => {
  const other = { app: "pw", key: "pw-other", unit: "나 프로젝트 한 장", md: PAGE_MD.replace("꾸민 전환율 한 장", "나 프로젝트 한 장"), at: iso(-10e3), project: PB, task: N3 };
  const bad = { app: "pw", key: "pw-bad", status: "오류", msg: "틀의 머리말이 빠졌어요 — ### 실제 예", at: iso(-5e3), unit: "꾸민 실패 한 장", project: PA, task: N2, taskKey: "k2", src: [{ from: "붙여 넣음", text: "꾸민 재료" }] };
  await open(1280, SEED({ "tb.page/pw-test1": PAGE, "tb.req/pw-test1": REQ, "tb.page/pw-other": other, "tb.req/pw-bad": bad }));
  await ev(`location.hash = "#p/" + encodeURIComponent(${JSON.stringify(PA)}), 1`);
  await waitFor(`document.querySelector("#pbox #books")`, 5000, "프로젝트 화면 교과서 칸");
  const p = await ev(`[...document.querySelectorAll("#pbox #books li")].map(li => li.textContent)`);
  ok(p.some(x => /꾸민 전환율 한 장/.test(x) && x.includes(N1)), "가 프로젝트 한 장이 없음 " + JSON.stringify(p));
  ok(p.some(x => /꾸민 실패 한 장/.test(x) && /못 만듦/.test(x)), "못 만든 것 표시 " + JSON.stringify(p));
  ok(!p.some(x => /나 프로젝트 한 장|강의 참고서/.test(x)), "다른 프로젝트 · 강의 참고서가 섞임 " + JSON.stringify(p));
  await ev(`location.hash = "#p/" + encodeURIComponent(${JSON.stringify(PB)}), 1`); await sleep(400);
  const q = await ev(`[...document.querySelectorAll("#pbox #books li")].map(li => li.textContent)`);
  ok(q.length === 1 && /나 프로젝트 한 장/.test(q[0]), "나 프로젝트 목록 " + JSON.stringify(q));
  await ev(`location.hash = "#b/pw-bad", 1`);
  await waitFor(`document.querySelector("#bbox [data-pwbre]")`, 5000, "못 만듦 화면");
  ok(/머리말이 빠졌어요/.test(await ev(`document.getElementById("bbox").textContent`)), "오류 이유가 안 보임");
  ok(await ev(`document.querySelector("#bbox .pwb-nav a.btn.primary").getAttribute("href")`) === hashOf(N2), "못 만듦 화면의 돌아갈 태스크");
  await ev(`document.querySelector("#bbox [data-pwbre]").click(), 1`); await sleep(500);
  const r = await db("tb.req/pw-bad");
  ok(r.status === "대기" && r.src.length === 1 && r.src[0].text === "꾸민 재료" && r.project === PA && !r.msg, "다시 맡기기 요청 " + JSON.stringify(r));
  ok(/기다려요/.test(await ev(`document.getElementById("bbox").textContent`)), "다시 맡긴 뒤 기다림 표시");
  noErrors("프로젝트 화면");
});

await test(6, "390 · 320 · 1280 — 접힘 높이 · 펼침 · 읽기 화면 넘침 없음 · 폰 대화 높이 유지", async () => {
  for (const w of [390, 320, 1280]) {
    await open(w, SEED({ "tb.page/pw-test1": PAGE, "tb.req/pw-test1": REQ }), N1, { "pw.bk.k1": JSON.stringify([{ from: "대화 답 · 꾸민", text: "아주 긴 재료 ".repeat(60), at: iso(), taskKey: "k1" }]) });
    const m0 = await ev(`(() => { const d = document.querySelector("#t-bk .pwb"), s = d.querySelector("summary").getBoundingClientRect(); return { open: d.open, h: Math.round(d.getBoundingClientRect().height), sh: Math.round(s.height), sw: document.documentElement.scrollWidth, W: innerWidth, msgs: document.getElementById("wt-msgs").clientHeight }; })()`);
    ok(!m0.open && m0.h <= 72 && m0.sh >= 44, `${w} 접힌 칸 높이 ${JSON.stringify(m0)}`);
    if (w === 390) ok(m0.msgs >= 380, `390 대화 목록 ${m0.msgs}px — 칸을 더해도 380 이상`);
    await ev(`document.querySelector("#t-bk .pwb").open = true, 1`); await sleep(200);
    const m1 = await ev(`(() => { const d = document.querySelector("#t-bk .pwb"), r = [...d.querySelectorAll("button, input, textarea")].filter(e => e.getClientRects().length).map(e => { const b = e.getBoundingClientRect(); return { r: Math.round(b.right), h: Math.round(b.height), t: e.tagName }; }); return { sw: document.documentElement.scrollWidth, W: innerWidth, r }; })()`);
    ok(m1.sw <= m1.W + 1, `${w} 펼친 칸 가로 넘침 ${m1.sw}`);
    ok(m1.r.every(x => x.r <= m1.W), `${w} 칸 안 단추가 화면 밖 ${JSON.stringify(m1.r)}`);
    if (w < 700) ok(m1.r.filter(x => x.t === "BUTTON").every(x => x.h >= 44), `${w} 단추 높이 ${JSON.stringify(m1.r)}`);
    await ev(`location.hash = "#b/${ID}", 1`);
    await waitFor(`document.querySelector("#bbox .tb-doc")`, 5000, "읽기 화면 " + w);
    await sleep(300);
    const m2 = await ev(`({ sw: document.documentElement.scrollWidth, W: innerWidth, nav: document.querySelector("#bbox .pwb-nav").getBoundingClientRect().top })`);
    ok(m2.sw <= m2.W + 1, `${w} 읽기 화면 가로 넘침 ${m2.sw}`);
    ok(m2.nav < 400, `${w} 「작업으로」 단추가 첫 화면 위쪽이 아님 ${m2.nav}`);
  }
  noErrors("화면 크기");
});

await test(7, "응답 전 연타 → 요청 하나 · 보내는 동안 새로 담은 재료는 남고 보낸 것만 빠짐", async () => {
  const pre = { "pw.bk.k1": JSON.stringify([{ from: "대화 답 · 꾸민", text: ANS2, at: iso(-1000), taskKey: "k1" }, { from: "노트 · 꾸민", text: "꾸민 노트 글", at: iso(-900), taskKey: "k1" }]) };
  await open(1280, SEED(), N1, pre);
  await ev(`localStorage.setItem("__latp", JSON.stringify({ "tb.req/": 1500 })), 1`);
  await ev(`document.querySelector("#t-bk .pwb").open = true, 1`); await sleep(150);
  await ev(`(() => { const b = () => document.querySelector("[data-pwbgo]"); b().click(); b().click(); b().click(); return 1; })()`);
  await sleep(150);
  const mid = await ev(`(() => { const d = document.querySelector("#t-bk .pwb"), g = d.querySelector("[data-pwbgo]"); return { dis: g.disabled, txt: g.textContent, pend: (d.querySelector(".pwb-pend") || {}).textContent || "" }; })()`);
  ok(mid.dis && /보내는 중/.test(mid.txt + mid.pend), "보내는 동안 단추 막힘 · 보내는 중 표시 " + JSON.stringify(mid));
  await ev(`(() => { const t = document.querySelector("[data-pwbpaste]"); t.focus(); t.value = "보내는 동안 새로 담은 글"; t.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector("[data-pwbadd]").click(); return 1; })()`);
  await sleep(150);
  await ev(`(() => { const b = document.querySelector("[data-pwbgo]"); if (b) b.click(); return 1; })()`);   // 또 눌러도
  await waitFor(`!localStorage.getItem("pw.bk.pend.k1")`, 6000, "보내기 끝");
  await sleep(300);
  const keys = await dbKeys("tb.req/pw-");
  ok(keys.length === 1, "연타했는데 요청이 " + keys.length + "개");
  const r = await db(keys[0]);
  ok(r.src.length === 2 && !JSON.stringify(r.src).includes("보내는 동안"), "보낸 요청은 누른 때의 재료 둘만 " + JSON.stringify(r.src));
  const L = await basket("k1");
  ok(L.length === 1 && L[0].text === "보내는 동안 새로 담은 글", "새로 담은 재료는 남고 보낸 것만 빠져야 " + JSON.stringify(L));
  ok((await bk()).go, "남은 재료로 다시 만들 수 있어야");
  await ev(`localStorage.removeItem("__latp"), 1`);
  noErrors("연타");
});

await test(8, "이 기기 저장에 못 쓰면 담았다고 하지 않고 붙여 넣은 글 · 고른 글을 지우지 않음", async () => {
  await open(1280);
  await ev(`(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).indexOf("pw.bk.") === 0) throw new Error("QuotaExceededError"); return o.call(this, k, v); }; window.__toasts = []; new MutationObserver(() => { const e = document.getElementById("pw-toast"); if (e && !e.hidden) window.__toasts.push(e.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); return 1; })()`);
  await ev(`document.querySelector("#t-bk .pwb").open = true, 1`); await sleep(150);
  await ev(`(() => { const t = document.querySelector("[data-pwbpaste]"); t.focus(); t.value = "저장 못 하는 붙여 넣기"; t.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector("[data-pwbadd]").click(); return 1; })()`);
  await sleep(250);
  const tw = await ev(`window.__toasts.slice()`);
  ok(!tw.some(m => /교과서 재료 \d+개/.test(m)) && tw.some(m => /저장하지 못했어요/.test(m)), "성공으로 말함 / 실패를 안 알림 " + JSON.stringify(tw));
  ok(await ev(`document.querySelector("[data-pwbpaste]").value`) === "저장 못 하는 붙여 넣기", "붙여 넣은 글이 지워짐");
  ok((await basket("k1")).length === 0, "바구니가 바뀜");
  await pick("#wt .tm.ai", "고를 답 — 전환율은");
  await clickExt();
  ok(await ev(`String(getSelection())`) === "고를 답 — 전환율은", "못 담았는데 고른 글(선택)이 풀림");
  noErrors("저장 실패");
});

await test(9, "읽기 화면 문구 — 작업실 한 장은 교과서 한 장 · 고른 글 · 1~5분 (교안 · 5~15분 · 챕터 아님)", async () => {
  await open(1280, SEED({ "tb.page/pw-test1": PAGE, "tb.req/pw-test1": Object.assign({}, REQ, { status: "만드는 중", step: "쓰는 중", started: iso(-20e3) }) }));
  await ev(`window.__confirms = []; window.confirm = function (m) { window.__confirms.push(m); return false; }, 1`);
  await ev(`location.hash = "#b/${ID}", 1`);
  await waitFor(`document.querySelector("#bbox .tb-doc .tb-busy")`, 5000, "다시 만드는 중 표시");
  const t1 = await ev(`(() => { const d = document.querySelector("#bbox .tb-doc"); return { busy: d.querySelector(".tb-busy").textContent, eye: d.querySelector(".tb-eye").textContent, meta: d.querySelector(".tb-meta").textContent, chat: (d.querySelector("[data-tbchat] summary") || {}).textContent || "", opt: (d.querySelector("[data-tbcs] option") || {}).textContent || "" }; })()`);
  ok(/고른 글/.test(t1.busy) && /1~5분/.test(t1.busy) && !/교안|5~15분|참고서/.test(t1.busy), "만드는 중 문구 " + t1.busy);
  ok(t1.eye.includes("교과서 한 장") && !/챕터/.test(t1.meta), "머리 문구 " + JSON.stringify(t1));
  ok(/이 장을/.test(t1.chat) && t1.opt === "이 장 전체", "챗 고치기 문구 " + JSON.stringify(t1));
  await remoteSet("tb.req/" + ID, REQ); await sleep(500);
  await ev(`document.querySelector("#bbox [data-tbgen]").click(), 1`); await sleep(200);
  const cf = await ev(`window.__confirms.slice()`);
  ok(cf.length === 1 && /1~5분/.test(cf[0]) && /고른 글/.test(cf[0]) && !/5~15분|참고서/.test(cf[0]), "다시 만들기 확인 문구 " + JSON.stringify(cf));
  ok((await db("tb.req/" + ID)).status === "끝", "확인에서 아니오를 눌렀는데 요청이 바뀜");
  noErrors("문구");
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
