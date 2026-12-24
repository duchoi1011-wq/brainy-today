#!/usr/bin/env node
/* 📝 컨펌 전 대본(src/content-drafts.js · 레퍼런스 보기 #watch/d, 2026-12-24) — 조립본 그대로 머리 없는 Chrome. 서버는 가짜 · 바깥 연결 막음 · 자료는 꾸민 글만.
   돌리기: python3 build.py && node tests/ct/drafts.mjs
     맥 쪽까지: CT_MAC=<볼트>/.claude/scripts node tests/ct/drafts.mjs — 맥 content_app.script_edit_apply 를 임시 폴더 사본 자료로 그대로 돌린다(볼트 파일은 안 씀).
     없으면 같은 약속을 흉내 내는 작은 대역을 쓴다.
   1 목록 — 컨펌 전 탭(컨펌 열쇠 · 확정 status 는 컨펌 후 탭) · 상태 묶음 · 브랜드 이름 · 탭 개수 · 390 넘침 · 44px
   2 전문 — #watch/d/<열쇠> · 요약 · 촬영 · 대본 뼈대(표 줄 전부) · 정할 것 · 뒤로
   3 고치기 → 저장 — 다시 그려도 쓰던 글 · 서버 scEdit 한 칸만(confirm · 다른 설정 그대로) · 적는 중 → 맥 → 적었어요 · scEdit 정리
   4 맥 거절(그사이 바뀜) → 이유 · 쓰던 글 남음
   5 컨펌 보호 — 컨펌한 대본 주소는 컨펌 후 탭 · 읽기만(고치기 · 지우기 없음) · 고치는 중 다른 곳에서 컨펌하면 칸이 닫히고 안 씀 · 대본별 「전문 · 고치기」도 컨펌 전만
   6 지우기 — 제목 확인 · 취소 · 확인 → gone · 되돌리기 알림 · 「지운 것」에서 되돌리기 · 대본 칸에서도 같은 상태
   7 브랜드 바꾸기 — #watch 유지 · 같은 W 번호 다른 브랜드 대본으로 안 섞임 · 고치던 글은 그 브랜드에만 · 레퍼런스 없는 브랜드도 목록 · 고치기
   8 기존 — 채널 추천 · 대본별 추천 · 📝 대본 보기 링크 그대로
   (2026-12-24 Codex 검수 보완)
   4 거절 뒤 다시 저장 — 기준을 몰래 새 원본으로 안 바꿈 · 비교 · 「내 글을 새 원본 위에 저장」을 골라야 보냄
   9 고치는 사이 원본이 바뀜 — 저장 멈춤(scEdit 안 씀) · 칸별 비교 · 쓰던 글 그대로 · 「새 원본으로 다시 쓰기」 · 새 원본 칸은 맥이 덮지 않음
   10 지우기 · 되돌리기 — 이 기기 사본이 옛것이어도 서버 최신 설정에 gone 한 칸만(다른 기기 컨펌 · 설정 그대로) · 그사이 컨펌이면 안 지움 · 실패 · 설정 못 읽음 · 옛 기록 보는 중
   11 되돌리기 알림은 지운 브랜드에서만 — 다른 브랜드의 같은 W 번호를 되살리지 않음
   12 맥이 거절한 글 · 다른 대본을 열며 밀려난 글 보존 — 다른 칸을 고치는 중이면 덮지 않고 남겨 「✏️ 고치기」에서 이어 씀 */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
const T0 = "2026-12-21T09:00:00+09:00";
const XSS = "<img src=x onerror=window.__x=1>";
const CH = [{ group: "화면 · 꾸민", name: "꾸민 채널 가", url: "https://www.youtube.com/@fake-a", kind: "꾸민", from: "plan", take: "꾸민 것 · 관찰 0:10 꾸민 장면", example: "꾸민 촬영. 꾸민 질문인가요?", direction: "https://youtu.be/AAAAAAAAAA1" }];
const B1 = { id: "t1", name: "시험 하나", order: 1, channels: CH, concepts: [{ id: "c", title: "꾸민 콘셉트", on: true, refs: [{ name: "꾸민 채널 가", what: "꾸민 이유" }] }], identity: { axes: [] }, products: [], roles: [], stages: [], profileAt: iso(-86400000) };
const B2 = { id: "t2", name: "시험 둘(레퍼런스 없음)", order: 2, channels: [], concepts: [], identity: { axes: [] }, products: [], roles: [], stages: [], profileAt: iso(-86400000) };
const it = (rec, title, status, more = {}) => Object.assign({ id: rec, rec, title, status, updatedAt: T0, summary: "- **한 줄:** " + title + " 요약", shoot: "- [ ] " + title + " 촬영 줄",
  script: "| 덩어리 | 화면 |\n|---|---|\n| 도입 | " + title + " 도입 장면 |\n| 끝 | 끝 장면 |", todo: "- [ ] " + title + " 정할 것" }, more);
const S1 = [it("W-1", "하나 첫 초안 " + XSS, "컨펌 대기", { concept: "꾸민 콘셉트" }), it("W-2", "하나 컨펌한 초안", "컨펌 대기"), it("K-1", "하나 재컨펌", "다시 컨펌 필요"),
  it("P-1", "하나 초안", "초안"), it("X-1", "하나 확정 원고", "확정")];
const S2 = [it("W-1", "둘의 첫 초안", "초안")];
const SET1 = { confirm: { "W-2": { at: T0, title: "하나 컨펌한 초안" } }, pin: { "꾸민": 1 }, updatedAt: iso(-60000) };
const seed = () => ({ "ct.data/t1": B1, "ct.data/t2": B2, "ct.set/t1": SET1, "ct.set/t2": { updatedAt: iso(-60000) },
  "ct.data/t1.script": { updatedAt: T0, items: S1 }, "ct.data/t2.script": { updatedAt: T0, items: S2 } });

const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(name, fn) {
  try { await fn(); results.push([name, "통과"]); console.log(`✓ ${name}`); }
  catch (e) { results.push([name, "실패: " + e.message]); console.log(`✗ ${name}\n    ${e.message}`); }
}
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
async function open(path, { w = 390 } = {}) {
  await size(w);
  await P.send("Page.navigate", { url: BASE + "/content-plan/version.txt" }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed()))}); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + path });
  await sleep(300);
}
const ready = b => `typeof RAW !== "undefined" && RAW.${b} && RAW["${b}.script"] && SETS_LIVE && DB && document.querySelector("#view .card")`;
const noErrors = () => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, "콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
const txt = () => ev(`document.getElementById("view").textContent.replace(/\\s+/g, " ")`);
const click = sel => ev(`(() => { const el = ${sel}; if (!el) return false; el.click(); return true; })()`);
const q = (act, key) => `document.querySelector('#view [data-act="${act}"]${key != null ? `[data-key="${key}"]` : ""}')`;
const srv = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const type = (id, v) => ev(`(() => { const el = document.getElementById(${JSON.stringify(id)}); el.focus(); el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
const layout = `(() => { const W = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
  const small = [...document.querySelectorAll("#view .df-it button, #view .df-full button, #view .df-ed input, #view .df-ed textarea, #view .wt-seg button, #view .df-del button, #view .btn.df-go")].filter(b => b.offsetParent && b.getBoundingClientRect().height < 43.5).map(b => b.className + ":" + Math.round(b.getBoundingClientRect().height) + ":" + b.textContent.slice(0, 20));
  return { sw, W, small }; })()`;
/* 다른 기기가 서버 설정을 바꿨는데 이 기기 화면 사본은 아직 옛것인 상태 (실시간 알림이 늦은 것 흉내) */
async function remoteOnly(b, patch) {
  await ev(`(() => { window.__old = JSON.parse(JSON.stringify(SETS[${JSON.stringify(b)}] || {})); const d = window.__fakeDocs()["ct.set/${b}"].data;
    window.__fakeRemoteSet("ct.set/${b}", Object.assign({}, d, (${patch})(d))); return true; })()`);
  await sleep(400);
  await ev(`SETS[${JSON.stringify(b)}] = window.__old; render(); true`);
}
const toastTxt = () => ev(`(document.getElementById("toast") || {}).textContent || ""`);
/* 맥 — 서버 ct.set scEdit + 대본 자료로 script_edit_apply 를 돌려 결과 대본 자료를 ct.data 에 (실제 맥 동기화 흐름 흉내) */
async function mac(b, { bump = false } = {}) {
  const set = await srv(`ct.set/${b}`), sc = JSON.parse(JSON.stringify(await srv(`ct.data/${b}.script`))); delete sc.syncedAt;
  if (bump) sc.items.forEach(x => { if (set.scEdit && set.scEdit[x.rec]) x.updatedAt = "2026-12-24T08:00:00+09:00"; });   /* 그사이 다른 곳이 원본을 바꿈 */
  let out;
  if (process.env.CT_MAC) {
    const tmp = mkdtempSync(join(tmpdir(), "ct-drafts-")), d = join(tmp, "4_Outputs", "콘텐츠 기획 앱", b);
    mkdirSync(d, { recursive: true });
    writeFileSync(join(d, "대본.json"), JSON.stringify(sc)); writeFileSync(join(d, "설정.json"), JSON.stringify(set)); writeFileSync(join(d, "브랜드.json"), "{}");
    execFileSync("python3", ["-I", "-B", "-c", "import sys, json; from pathlib import Path; sys.path.insert(0, sys.argv[1]); import content_app as C; C.script_edit_apply(Path(sys.argv[2]), sys.argv[3], json.load(open(sys.argv[4])), lambda m: None)",
      process.env.CT_MAC, tmp, b, join(d, "설정.json")]);
    out = JSON.parse(readFileSync(join(d, "대본.json"), "utf8")); rmSync(tmp, { recursive: true, force: true });
  } else {
    out = sc; out.editRes = out.editRes || {};
    Object.entries(set.scEdit || {}).forEach(([k, e]) => {
      if ((out.editRes[k] || {}).at === e.at) return;
      const x = out.items.filter(y => (y.rec || y.title) === k)[0];
      if (!x || (set.confirm || {})[k]) { out.editRes[k] = { at: e.at, ok: false, why: "컨펌한 대본이에요" }; return; }
      if ((e.base || "") !== (x.updatedAt || "")) { out.editRes[k] = { at: e.at, ok: false, why: "고치는 사이 원본이 바뀌었어요" }; return; }
      ["title", "summary", "shoot", "script", "todo"].forEach(f => { if (typeof e[f] === "string") x[f] = e[f]; });
      x.updatedAt = new Date().toISOString(); x.edits = (x.edits || []).concat([{ at: e.at, by: "앱에서 직접" }]); out.editRes[k] = { at: e.at, ok: true };
    });
  }
  await ev(`window.__fakeRemoteSet(${JSON.stringify(`ct.data/${b}.script`)}, ${JSON.stringify(Object.assign(out, { syncedAt: new Date().toISOString() }))}); true`);
  return out;
}

for (const w of [390, 1280]) {
  await test(`${w} 1 목록 — 컨펌 전만 · 상태 묶음 · 브랜드 · 탭 개수 · 넘침 · 44px · 이스케이프`, async () => {
    await open("/content-plan/index.html?b=t1#watch/d", { w });
    await waitFor(ready("t1") + ` && document.querySelector("#view .df-it")`, 10000, "목록");
    const t = await txt(), keys = await ev(`[...document.querySelectorAll("#view .df-it")].map(x => x.dataset.sk)`);
    ok(keys.join() === "K-1,W-1,P-1", "컨펌 전 순서 " + keys.join());
    ok(/📝 대본 · 전 3 · 후 2/.test(t) && /⏳ 컨펌 전 · 3/.test(t) && /시험 하나 · 컨펌 전 대본 3편 · 컨펌한 2편은 「✅ 컨펌 후」 탭에서/.test(t), "머리 " + t.slice(0, 300));
    ok(/🔁 다시 컨펌 필요 1/.test(t) && /⏳ 컨펌 대기 1/.test(t) && /✏️ 초안 1/.test(t), "상태 묶음");
    ok(!/하나 컨펌한 초안/.test(t) && !/하나 확정 원고/.test(t), "컨펌 · 확정 빠짐");
    ok(/하나 첫 초안 <img src=x/.test(t) && !(await ev(`window.__x || 0`)), "이스케이프");
    ok(await ev(`location.hash === "#watch/d"`), "주소 " + await ev(`location.hash`));
    const L = await ev(layout); ok(L.sw <= L.W, `가로 넘침 ${L.sw}>${L.W}`); if (w < 700) ok(!L.small.length, "44px 미만: " + L.small.slice(0, 4).join(" | "));
    noErrors();
  });
}

await test("390 2 전문 — 주소 · 네 칸 · 표 · 뒤로", async () => {
  await open("/content-plan/index.html?b=t1#watch/d", { w: 390 });
  await waitFor(ready("t1") + ` && document.querySelector("#view .df-t")`, 10000, "목록");
  await click(`document.querySelector('#view .df-it[data-sk="P-1"] .df-t')`);
  await waitFor(`location.hash === "#watch/d/P-1" && document.querySelector("#view .df-full")`, 4000, "전문");
  const t = await txt();
  ok(/스크립트 요약/.test(t) && /촬영 요약/.test(t) && /대본 뼈대/.test(t) && /아직 정해야 할 것/.test(t) && /하나 초안 도입 장면/.test(t), "네 칸: " + t.slice(0, 500));
  ok(/\| 도입 \| 하나 초안 도입 장면 \|/.test(t) && /\| 끝 \| 끝 장면 \|/.test(t), "대본 표 줄이 전부 보임(대본 칸과 같은 모양)");
  ok(await ev(`!!${q("dfedit", "P-1")} && !!${q("dfdel", "P-1")} && !!${q("scgo", "P-1")}`), "고치기 · 지우기 · 대본 칸 단추");
  await ev(`history.back(); true`);
  await waitFor(`location.hash === "#watch/d" && document.querySelector("#view .df-it")`, 4000, "뒤로 → 목록");
  await open("/content-plan/index.html?b=t1#watch/d/K-1", { w: 390 });
  await waitFor(ready("t1") + ` && document.querySelector("#view .df-full")`, 10000, "주소로 바로 전문");
  ok(/하나 재컨펌/.test(await txt()), "K-1 전문");
  const L = await ev(layout); ok(L.sw <= L.W && !L.small.length, "넘침 · 44px " + JSON.stringify(L));
  noErrors();
});

await test("1280 3 고치기 → 저장 → 맥이 원본에 → 적었어요", async () => {
  await open("/content-plan/index.html?b=t1#watch/d/W-1", { w: 1280 });
  await waitFor(ready("t1") + ` && ${q("dfedit", "W-1")}`, 10000, "전문");
  await click(q("dfedit", "W-1"));
  await waitFor(`document.getElementById("df-ed-summary")`, 3000, "고치는 칸");
  ok(await ev(`document.getElementById("df-ed-script").value.indexOf("| 도입 |") >= 0`), "원래 글이 칸에");
  await type("df-ed-summary", "- 고친 요약 한 줄");
  await type("df-ed-todo", "- [ ] 고친 정할 것");
  await ev(`render(); true`);
  ok(await ev(`document.getElementById("df-ed-summary").value === "- 고친 요약 한 줄" && document.activeElement && document.activeElement.id === "df-ed-todo"`), "다시 그려도 쓰던 글 · 초점");
  ok(/고침/.test(await ev(`document.querySelector("#view .df-ed").textContent`)), "고친 칸 표시");
  await click(q("dfsave", "W-1"));
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.scEdit || {})["W-1"]`, 5000, "서버 scEdit");
  const s = await srv("ct.set/t1"), e = s.scEdit["W-1"];
  ok(e.summary === "- 고친 요약 한 줄" && e.todo === "- [ ] 고친 정할 것" && !("script" in e) && !("title" in e) && e.base === T0 && e.at, "고친 칸만 " + JSON.stringify(e).slice(0, 300));
  ok(s.confirm["W-2"] && s.pin["꾸민"] === 1, "컨펌 · 다른 설정 그대로");
  ok(!(await srv("ct.set/t2")).scEdit, "다른 브랜드엔 안 씀");
  await waitFor(`/원본에 적는 중/.test(document.getElementById("view").textContent) && /고친 요약 한 줄/.test(document.getElementById("view").textContent)`, 3000, "적는 중 · 고친 글 보임");
  ok(!(await ev(`!!document.querySelector("#view .df-ed")`)), "저장 뒤 칸 닫힘");
  await click(q("dfedit", "W-1")); await sleep(200);
  ok(!(await ev(`!!document.querySelector("#view .df-ed")`)), "적는 중엔 다시 못 고침");
  const out = await mac("t1");
  ok(out.editRes["W-1"].ok === true, "맥 결과 " + JSON.stringify(out.editRes));
  await waitFor(`!((window.__fakeDocs()["ct.set/t1"] || {}).data.scEdit || {})["W-1"]`, 6000, "scEdit 정리");
  await waitFor(`/볼트 원본에 적었어요/.test((document.getElementById("toast") || {}).textContent || "")`, 3000, "알림");
  const t = await txt();
  ok(/고친 요약 한 줄/.test(t) && /고친 정할 것/.test(t) && !/원본에 적는 중/.test(t), "적힌 글 · 적는 중 없어짐");
  ok((await srv("ct.set/t1")).confirm["W-2"], "정리 뒤에도 컨펌 그대로");
  noErrors();
});

await test("390 4 맥 거절(그사이 바뀜) → 이유 · 쓰던 글 남음", async () => {
  await open("/content-plan/index.html?b=t1#watch/d/P-1", { w: 390 });
  await waitFor(ready("t1") + ` && ${q("dfedit", "P-1")}`, 10000, "전문");
  await click(q("dfedit", "P-1")); await waitFor(`document.getElementById("df-ed-shoot")`, 3000, "칸");
  await type("df-ed-shoot", "- [ ] 내가 쓴 촬영 줄");
  await click(q("dfsave", "P-1"));
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.scEdit || {})["P-1"]`, 5000, "서버 scEdit");
  await mac("t1", { bump: true });
  await waitFor(`document.querySelector("#view .df-err") && document.getElementById("df-ed-shoot")`, 6000, "거절 이유 · 칸 다시");
  ok(/원본에 못 적었어요/.test(await ev(`document.querySelector("#view .df-err").textContent`)) && await ev(`document.getElementById("df-ed-shoot").value === "- [ ] 내가 쓴 촬영 줄"`), "이유 · 쓰던 글");
  await waitFor(`!((window.__fakeDocs()["ct.set/t1"] || {}).data.scEdit || {})["P-1"]`, 6000, "scEdit 정리");
  ok(!/내가 쓴 촬영 줄/.test(await ev(`document.querySelector("#view .df-full").textContent.replace(document.querySelector("#view .df-ed").textContent, "")`)), "원본 글은 안 바뀜");
  /* 다시 저장 — 기준을 몰래 새 원본으로 바꾸지 않는다: 비교를 보이고 멈춤 */
  await click(q("dfsave", "P-1")); await sleep(500);
  ok(!((await srv("ct.set/t1")).scEdit || {})["P-1"], "비교 전엔 안 보냄");
  ok(await ev(`!!document.querySelector("#view .df-stale")`) && /고치는 사이 원본이 바뀌었어요/.test(await ev(`document.querySelector("#view .df-stale").textContent`)), "비교 칸");
  ok(/내가 고친 칸: 촬영 요약/.test(await ev(`document.querySelector("#view .df-stale").textContent`)), "내가 고친 칸 이름");
  ok(await ev(`document.getElementById("df-ed-shoot").value === "- [ ] 내가 쓴 촬영 줄"`), "쓰던 글 그대로");
  await click(q("dfstalemine", "P-1"));
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.scEdit || {})["P-1"]`, 5000, "고른 뒤 저장");
  ok((await srv("ct.set/t1")).scEdit["P-1"].base === "2026-12-24T08:00:00+09:00" && (await srv("ct.set/t1")).scEdit["P-1"].shoot === "- [ ] 내가 쓴 촬영 줄", "고른 뒤에만 새 원본 기준으로 보냄");
  const out = await mac("t1");
  ok(out.editRes["P-1"].ok === true && out.items.filter(x => x.rec === "P-1")[0].shoot === "- [ ] 내가 쓴 촬영 줄", "맥 적음 " + JSON.stringify(out.editRes["P-1"]));
  noErrors();
});

await test("390 5 컨펌 보호 — 컨펌 대본 주소 · 고치는 중 컨펌 · 대본별 단추", async () => {
  await open("/content-plan/index.html?b=t1#watch/d/W-2", { w: 390 });
  await waitFor(ready("t1") + ` && location.hash === "#watch/ok/W-2" && /컨펌한 대본이라 읽기만 해요/.test(document.getElementById("view").textContent)`, 10000, "컨펌 대본 주소 → 컨펌 후 탭 · 읽기만");
  ok(!(await ev(`!!${q("dfedit", "W-2")} || !!${q("dfdel", "W-2")}`)) && /하나 컨펌한 초안/.test(await txt()), "컨펌 대본은 못 고침 · 전문은 보임");
  ok(await ev(`document.querySelector('#view .df-tabs [data-dt="post"]').classList.contains("on")`), "컨펌 후 탭 켜짐");
  await open("/content-plan/index.html?b=t1#watch/d/X-1", { w: 390 });
  await waitFor(ready("t1") + ` && /컨펌한 대본이라 읽기만 해요/.test(document.getElementById("view").textContent)`, 10000, "확정 status 도 보호");
  await click(`document.querySelector('#view .df-tabs [data-dt="post"]')`);
  await waitFor(`location.hash === "#watch/ok" && /컨펌한 대본 2편/.test(document.getElementById("view").textContent)`, 3000, "컨펌 후 목록");
  ok(!(await ev(`[...document.querySelectorAll("#view .df-meta")].some(m => /컨펌 대기/.test(m.textContent) && /컨펌/.test(m.querySelector(".tag.ok")?.textContent || ""))`)) && await ev(`!!document.querySelector("#view .df-meta .tag.ok")`), "컨펌 후 목록 — 컨펌 대기 표시와 ✅ 컨펌 날짜가 같이 안 뜸");
  ok(/하나 컨펌한 초안/.test(await txt()) && /하나 확정 원고/.test(await txt()) && !(await ev(`!!document.querySelector('#view [data-act="dfedit"], #view [data-act="dfdel"]')`)), "컨펌 후 목록 — 읽기만");
  await open("/content-plan/index.html?b=t1#watch/d/K-1", { w: 390 });
  await waitFor(ready("t1") + ` && ${q("dfedit", "K-1")}`, 10000, "전문");
  await click(q("dfedit", "K-1")); await waitFor(`document.getElementById("df-ed-summary")`, 3000, "칸");
  await type("df-ed-summary", "컨펌되기 전 쓰던 글");
  await ev(`window.__fakeRemoteSet("ct.set/t1", Object.assign({}, window.__fakeDocs()["ct.set/t1"].data, { confirm: Object.assign({}, window.__fakeDocs()["ct.set/t1"].data.confirm, { "K-1": { at: "${iso()}", title: "관제에서" } }) })); true`);
  await waitFor(`/컨펌한 대본이라/.test(document.getElementById("view").textContent) && !document.getElementById("df-ed-summary")`, 6000, "다른 곳 컨펌 → 칸 닫힘");
  ok(/고치던 글은 저장하지 않았어요/.test(await txt()), "안 저장 안내");
  ok(!((await srv("ct.set/t1")).scEdit || {})["K-1"], "scEdit 안 씀");
  await ev(`dfAct("dfsave", { dataset: { key: "K-1" } }); true`); await sleep(400);
  ok(!((await srv("ct.set/t1")).scEdit || {})["K-1"], "강제로 눌러도 안 씀");
  await open("/content-plan/index.html?b=t1#watch/s/W-2", { w: 390 });
  await waitFor(ready("t1") + ` && document.querySelector("#view .wt-for")`, 10000, "대본별");
  ok(!(await ev(`!!document.querySelector('#view .wt-for [data-act="watchgo"][data-mode="d"]')`)), "컨펌 대본엔 전문 · 고치기 없음");
  await open("/content-plan/index.html?b=t1#watch/s/P-1", { w: 390 });
  await waitFor(ready("t1") + ` && document.querySelector('#view .wt-for [data-act="watchgo"][data-mode="d"]')`, 10000, "컨펌 전엔 있음");
  await click(`document.querySelector('#view .wt-for [data-act="watchgo"][data-mode="d"]')`);
  await waitFor(`location.hash === "#watch/d/P-1" && document.querySelector("#view .df-full")`, 4000, "→ 전문");
  noErrors();
});

await test("390 6 지우기 — 제목 확인 · 취소 · 확인 · 되돌리기", async () => {
  await open("/content-plan/index.html?b=t1#watch/d", { w: 390 });
  await waitFor(ready("t1") + ` && ${q("dfdel", "K-1")}`, 10000, "목록");
  await click(q("dfdel", "K-1"));
  await waitFor(`document.querySelector("#view .df-del")`, 3000, "확인 칸");
  ok(/시험 하나 브랜드의 이 대본을 지울까요\?\s*「하나 재컨펌」/.test(await ev(`document.querySelector("#view .df-del").textContent`)), "제목 · 브랜드 확인");
  ok(await ev(`document.activeElement && document.activeElement.dataset.act === "dfdelok"`), "확인 단추에 초점");
  await click(q("dfdelno")); await sleep(200);
  ok(!(await ev(`!!document.querySelector("#view .df-del")`)) && !((await srv("ct.set/t1")).gone || {})["script:K-1"], "취소 — 안 지움");
  await click(q("dfdel", "K-1")); await waitFor(`document.querySelector("#view .df-del")`, 3000, "확인 칸");
  await click(q("dfdelok", "K-1"));
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.gone || {})["script:K-1"]`, 5000, "gone");
  const t = await txt();
  ok(/컨펌 전 대본 2편/.test(t) && !(await ev(`!!document.querySelector('#view .df-it[data-sk="K-1"]')`)), "목록에서 빠짐");
  ok(/「하나 재컨펌」 지웠어요/.test(t) && /지운 것 1개/.test(t), "되돌리기 알림 · 지운 것");
  ok((await srv("ct.set/t1")).confirm["W-2"], "컨펌 그대로");
  await click(`document.querySelector('#view [data-act="dfungone"][data-key="script:K-1"]')`);
  await waitFor(`!((window.__fakeDocs()["ct.set/t1"] || {}).data.gone || {})["script:K-1"] && document.querySelector('#view .df-it[data-sk="K-1"]')`, 5000, "되돌리기");
  await click(q("dfdel", "P-1")); await waitFor(`document.querySelector("#view .df-del")`, 3000, "확인 칸");
  await click(q("dfdelok", "P-1")); await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.gone || {})["script:P-1"]`, 5000, "P-1 gone");
  await ev(`document.querySelector('#view [data-tab="script"]') ? document.querySelector('#view [data-tab="script"]').click() : (tab = "script", render()); true`);
  await waitFor(`location.hash === "#script" && document.querySelector('#view [data-sk="W-1"]')`, 4000, "대본 칸");
  ok(!(await ev(`!!document.querySelector('#view [data-sk="P-1"]')`)) && /지운 것 1개/.test(await txt()), "대본 칸에서도 지운 상태");
  noErrors();
});

await test("390 7 브랜드 바꾸기 — #watch 유지 · 같은 W 번호 안 섞임 · 레퍼런스 없는 브랜드", async () => {
  await open("/content-plan/index.html?b=t1#watch/d/W-1", { w: 390 });
  await waitFor(ready("t1") + ` && ${q("dfedit", "W-1")}`, 10000, "t1 전문");
  await click(q("dfedit", "W-1")); await waitFor(`document.getElementById("df-ed-summary")`, 3000, "칸");
  await type("df-ed-summary", "t1 에 쓰던 글");
  await click(`document.querySelector('#brands [data-brand="t2"]')`);
  await waitFor(`cur === "t2" && location.search.indexOf("b=t2") >= 0 && RAW["t2.script"] && document.querySelector("#view .df-it")`, 6000, "t2 목록");
  ok(await ev(`location.hash === "#watch/d"`), "주소 " + await ev(`location.hash`));
  const t = await txt();
  ok(/시험 둘\(레퍼런스 없음\) · 컨펌 전 대본 1편/.test(t) && /둘의 첫 초안/.test(t) && !/하나 첫 초안/.test(t) && !(await ev(`!!document.getElementById("df-ed-summary")`)), "t2 대본만 · 고치던 칸 없음");
  await click(q("dfedit", "W-1")); await waitFor(`document.getElementById("df-ed-summary")`, 3000, "t2 칸");
  ok(await ev(`document.getElementById("df-ed-title").value === "둘의 첫 초안" && document.getElementById("df-ed-summary").value.indexOf("t1 에 쓰던") < 0`), "t2 칸은 t2 원본");
  await type("df-ed-title", "둘의 첫 초안 고침");
  await click(q("dfsave", "W-1"));
  await waitFor(`((window.__fakeDocs()["ct.set/t2"] || {}).data.scEdit || {})["W-1"]`, 5000, "t2 scEdit");
  ok((await srv("ct.set/t2")).scEdit["W-1"].title === "둘의 첫 초안 고침" && !((await srv("ct.set/t1")).scEdit || {})["W-1"], "t2 에만 씀");
  await mac("t2");
  await waitFor(`/둘의 첫 초안 고침/.test(document.getElementById("view").textContent) && !((window.__fakeDocs()["ct.set/t2"] || {}).data.scEdit || {})["W-1"]`, 6000, "t2 적힘");
  ok(/하나 첫 초안/.test(JSON.stringify(await srv("ct.data/t1.script"))) && !/둘의 첫 초안 고침/.test(JSON.stringify(await srv("ct.data/t1.script"))), "t1 원본 그대로");
  await click(`document.querySelector('#view [data-act="watchmode"][data-v="c"]')`);
  await waitFor(`location.hash === "#watch" && /아직 볼 영상이 없어요/.test(document.getElementById("view").textContent) && document.querySelector('#view [data-act="watchmode"][data-v="d"]')`, 4000, "레퍼런스 없는 브랜드 안내 · 📝 대본 탭");
  const L = await ev(layout); ok(L.sw <= L.W && !L.small.length, "넘침 · 44px " + JSON.stringify(L));
  await click(`document.querySelector('#brands [data-brand="t1"]')`);
  await waitFor(`cur === "t1" && location.hash === "#watch" && document.querySelector("#view .wt-pk")`, 6000, "t1 채널 추천으로");
  await ev(`history.back(); true`);
  await waitFor(`cur === "t2" && location.hash === "#watch"`, 4000, "뒤로 → t2");
  noErrors();
});

await test("1280 9 고치는 사이 원본이 바뀜 — 저장 멈춤 · 비교 · 쓰던 글 · 새 원본 칸 지킴", async () => {
  await open("/content-plan/index.html?b=t1#watch/d/P-1", { w: 1280 });
  await waitFor(ready("t1") + ` && ${q("dfedit", "P-1")}`, 10000, "전문");
  await click(q("dfedit", "P-1")); await waitFor(`document.getElementById("df-ed-summary")`, 3000, "칸");
  await type("df-ed-summary", "- 내가 고친 요약");
  /* 다른 곳(맥 · 다른 고치기)이 원본 촬영 요약을 바꿈 */
  const NEW = "2026-12-24T09:30:00+09:00";
  await ev(`(() => { const d = JSON.parse(JSON.stringify(window.__fakeDocs()["ct.data/t1.script"].data)); const x = d.items.filter(y => y.rec === "P-1")[0];
    x.shoot = "- [ ] 밖에서 바꾼 촬영 줄"; x.updatedAt = "${NEW}"; window.__fakeRemoteSet("ct.data/t1.script", d); return true; })()`);
  await waitFor(`document.querySelector("#view .df-stale")`, 6000, "새 원본 오면 바로 비교 칸");
  await click(q("dfsave", "P-1")); await sleep(600);
  ok(!((await srv("ct.set/t1")).scEdit || {})["P-1"], "옛 기준으로 몰래 보내지 않음(옛 본문 전송 없음)");
  const st = await ev(`document.querySelector("#view .df-stale").textContent`);
  ok(/새 원본에서 바뀐 칸: 촬영 요약/.test(st) && /내가 고친 칸: 스크립트 요약/.test(st), "칸별 비교 " + st.slice(0, 300));
  ok(await ev(`document.getElementById("df-ed-summary").value === "- 내가 고친 요약" && document.getElementById("df-ed-shoot").value === "- [ ] 밖에서 바꾼 촬영 줄"`), "쓰던 글 그대로 · 안 고친 칸은 새 원본");
  ok(await ev(`!!document.querySelector('#view .df-cmp')`), "내 글 · 새 원본 펼쳐 보기");
  /* 새 원본으로 다시 쓰기 → 내 글 버림 */
  await click(q("dfstalenew", "P-1"));
  await waitFor(`!document.querySelector("#view .df-stale") && document.getElementById("df-ed-summary") && document.getElementById("df-ed-summary").value.indexOf("내가 고친 요약") < 0`, 3000, "새 원본으로 다시");
  await type("df-ed-summary", "- 새 원본 보고 쓴 요약");
  await click(q("dfsave", "P-1"));
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.scEdit || {})["P-1"]`, 5000, "저장");
  const e = (await srv("ct.set/t1")).scEdit["P-1"];
  ok(e.base === NEW && e.summary === "- 새 원본 보고 쓴 요약" && !("shoot" in e), "새 기준 · 고친 칸만 " + JSON.stringify(e).slice(0, 200));
  const out = await mac("t1"), x = out.items.filter(y => y.rec === "P-1")[0];
  ok(out.editRes["P-1"].ok === true && x.shoot === "- [ ] 밖에서 바꾼 촬영 줄" && x.summary === "- 새 원본 보고 쓴 요약", "맥: 밖에서 바꾼 칸 그대로 · 내 칸만 " + JSON.stringify(out.editRes["P-1"]));
  noErrors();
});

await test("390 10 지우기 · 되돌리기 — 서버 최신 설정에 한 칸만 · 컨펌 · 실패 · 못 읽음 · 옛 기록", async () => {
  await open("/content-plan/index.html?b=t1#watch/d", { w: 390 });
  await waitFor(ready("t1") + ` && ${q("dfdel", "K-1")}`, 10000, "목록");
  /* a 확인 칸을 연 사이 다른 기기에서 컨펌 — 이 기기 사본은 아직 모름 */
  await click(q("dfdel", "K-1")); await waitFor(`document.querySelector("#view .df-del")`, 3000, "확인 칸");
  await remoteOnly("t1", `d => ({ confirm: Object.assign({}, d.confirm, { "K-1": { at: "${iso()}", title: "다른 기기" } }) })`);
  ok(await ev(`!(SETS.t1.confirm || {})["K-1"]`), "이 기기 사본은 옛것");
  await click(q("dfdelok", "K-1"));
  await waitFor(`/컨펌된 대본이라 지우지 않았어요/.test((document.getElementById("toast") || {}).textContent || "")`, 5000, "컨펌 보호 알림");
  let s = await srv("ct.set/t1");
  ok(!(s.gone || {})["script:K-1"] && s.confirm["K-1"] && s.confirm["W-2"], "안 지움 · 컨펌 둘 다 그대로");
  /* b 다른 기기의 새 설정(즐겨찾기)을 이 기기가 모르는 채로 지우기 — 옛 사본 통째로 덮지 않음 */
  await remoteOnly("t1", `d => ({ favc: { v1: { title: "다른 기기 즐겨찾기" } }, confirm: Object.assign({}, d.confirm, { "W-1": { at: "${iso()}", title: "다른 기기 막 컨펌" } }) })`);
  await click(q("dfdel", "P-1")); await waitFor(`document.querySelector("#view .df-del")`, 3000, "확인 칸");
  await click(q("dfdelok", "P-1"));
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.gone || {})["script:P-1"]`, 5000, "gone");
  s = await srv("ct.set/t1");
  ok(s.confirm["W-1"] && s.confirm["K-1"] && s.confirm["W-2"] && s.favc && s.favc.v1 && s.pin["꾸민"] === 1, "다른 기기 컨펌 · 설정 그대로 " + JSON.stringify(s).slice(0, 300));
  /* c 10초 되돌리기 — 역시 한 칸만 */
  await remoteOnly("t1", `d => ({ favc: Object.assign({}, d.favc, { v2: { title: "또 다른 기기" } }) })`);
  await waitFor(`document.querySelector('[data-act="undo"]')`, 3000, "되돌리기 알림");
  await click(`document.querySelector('[data-act="undo"]')`);
  await waitFor(`!((window.__fakeDocs()["ct.set/t1"] || {}).data.gone || {})["script:P-1"]`, 5000, "되돌림");
  s = await srv("ct.set/t1");
  ok(s.favc.v2 && s.confirm["W-1"] && s.confirm["K-1"], "되돌리기도 한 칸만");
  /* d 「지운 것」 되돌리기 */
  await click(q("dfdel", "P-1")); await waitFor(`document.querySelector("#view .df-del")`, 3000, "확인 칸");
  await click(q("dfdelok", "P-1")); await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.gone || {})["script:P-1"]`, 5000, "다시 gone");
  await remoteOnly("t1", `d => ({ favc: Object.assign({}, d.favc, { v3: { title: "셋째" } }) })`);
  await click(`document.querySelector('#view [data-act="dfungone"][data-key="script:P-1"]')`);
  await waitFor(`!((window.__fakeDocs()["ct.set/t1"] || {}).data.gone || {})["script:P-1"]`, 5000, "지운 것에서 되돌림");
  s = await srv("ct.set/t1"); ok(s.favc.v3 && s.confirm["W-1"], "지운 것 되돌리기도 한 칸만");
  /* e 저장 실패 — 바뀐 것 없음 · 목록 그대로 */
  await waitFor(`document.querySelector('#view .df-it[data-sk="P-1"]')`, 3000, "P-1 다시 목록");
  await ev(`localStorage.setItem("__fail", JSON.stringify({ update: "ct.set/t1", insert: "ct.set/t1" })); true`);
  await click(q("dfdel", "P-1")); await waitFor(`document.querySelector("#view .df-del")`, 3000, "확인 칸");
  await click(q("dfdelok", "P-1"));
  await waitFor(`/바뀐 것 없음/.test((document.getElementById("toast") || {}).textContent || "")`, 5000, "실패 알림");
  ok(!((await srv("ct.set/t1")).gone || {})["script:P-1"] && await ev(`!!document.querySelector('#view .df-it[data-sk="P-1"]') && !document.querySelector('[data-act="undo"]')`), "실패면 안 지움 · 되돌리기 알림 없음");
  await ev(`localStorage.removeItem("__fail"); true`);
  /* f 설정을 아직 못 읽음 · 옛 기록 보는 중 */
  await ev(`SETS_LIVE = false; true`);
  await click(q("dfdel", "P-1")); await waitFor(`document.querySelector("#view .df-del")`, 3000, "확인 칸");
  await click(q("dfdelok", "P-1"));
  await waitFor(`/서버 설정을 못 읽어서/.test((document.getElementById("toast") || {}).textContent || "")`, 5000, "못 읽음 알림");
  ok(!((await srv("ct.set/t1")).gone || {})["script:P-1"], "못 읽으면 안 지움");
  await ev(`SETS_LIVE = true; PAST = { brand: "t1", id: "x", part: "kw", label: "옛", at: "${T0}", data: {} }; true`);
  const n0 = JSON.stringify(await srv("ct.set/t1"));
  await ev(`dfGoneSafe("t1", "P-1", true, "옛 기록 중"); true`); await sleep(500);
  ok(JSON.stringify(await srv("ct.set/t1")) === n0 && /옛 기록을 보는 중/.test(await toastTxt()), "옛 기록 보는 중엔 안 씀");
  await ev(`PAST = null; true`);
  noErrors();
});

await test("390 11 되돌리기 알림은 지운 브랜드에서만 — 다른 브랜드 같은 번호 안 살림", async () => {
  await open("/content-plan/index.html?b=t1#watch/d", { w: 390 });
  await waitFor(ready("t1") + ` && ${q("dfdel", "W-1")}`, 10000, "목록");
  await ev(`window.__fakeRemoteSet("ct.set/t2", Object.assign({}, window.__fakeDocs()["ct.set/t2"].data, { gone: { "script:W-1": "${T0}" }, updatedAt: "${iso()}" })); true`);   /* t2 의 W-1 은 전에 지워 둠 */
  await waitFor(`(SETS.t2.gone || {})["script:W-1"]`, 4000, "t2 지움 상태");
  await click(q("dfdel", "W-1")); await waitFor(`document.querySelector("#view .df-del")`, 3000, "확인 칸");
  await click(q("dfdelok", "W-1"));
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.gone || {})["script:W-1"] && document.querySelector('[data-act="undo"]')`, 5000, "t1 지움 · 알림");
  await click(`document.querySelector('#brands [data-brand="t2"]')`);
  await waitFor(`cur === "t2" && RAW["t2.script"] && document.querySelector("#view .df-head")`, 6000, "t2");
  ok(!(await ev(`!!document.querySelector('[data-act="undo"]')`)), "t2 에선 되돌리기 알림 안 보임");
  await ev(`baseAct("undo", { dataset: {} }); true`); await sleep(500);
  ok(((await srv("ct.set/t2")).gone || {})["script:W-1"] && ((await srv("ct.set/t1")).gone || {})["script:W-1"], "억지로 눌러도 t2 W-1 안 살리고 t1 도 그대로");
  ok(/다른 브랜드에서 지운 것이라/.test(await toastTxt()), "알림");
  await click(`document.querySelector('#brands [data-brand="t1"]')`);
  await waitFor(`cur === "t1" && document.querySelector('[data-act="undo"]')`, 6000, "t1 로 돌아오면 알림");
  await click(`document.querySelector('[data-act="undo"]')`);
  await waitFor(`!((window.__fakeDocs()["ct.set/t1"] || {}).data.gone || {})["script:W-1"]`, 5000, "t1 W-1 되돌림");
  ok(((await srv("ct.set/t2")).gone || {})["script:W-1"], "t2 W-1 은 그대로 지움");
  noErrors();
});

await test("390 12 거절된 글 · 밀려난 글 보존 — 다른 칸 고치는 중 · 다른 브랜드", async () => {
  await open("/content-plan/index.html?b=t1#watch/d/P-1", { w: 390 });
  await waitFor(ready("t1") + ` && ${q("dfedit", "P-1")}`, 10000, "전문");
  await click(q("dfedit", "P-1")); await waitFor(`document.getElementById("df-ed-shoot")`, 3000, "칸");
  await type("df-ed-shoot", "- [ ] 거절될 촬영 줄");
  await click(q("dfsave", "P-1"));
  await waitFor(`((window.__fakeDocs()["ct.set/t1"] || {}).data.scEdit || {})["P-1"]`, 5000, "scEdit");
  await ev(`watchGo({ wMode: "d", wDKey: "K-1", wPlay: null }); true`);
  await waitFor(q("dfedit", "K-1"), 3000, "K-1");
  await click(q("dfedit", "K-1")); await waitFor(`document.getElementById("df-ed-summary")`, 3000, "K-1 칸");
  await type("df-ed-summary", "K-1 에 쓰던 글");
  await mac("t1", { bump: true });
  await waitFor(`!((window.__fakeDocs()["ct.set/t1"] || {}).data.scEdit || {})["P-1"]`, 6000, "거절 정리");
  ok(await ev(`document.getElementById("df-ed-summary") && document.getElementById("df-ed-summary").value === "K-1 에 쓰던 글"`), "고치던 K-1 글은 안 덮임");
  ok(await ev(`JSON.parse(localStorage.getItem("ct.dfkeep") || "{}")["t1|P-1"].vals.shoot === "- [ ] 거절될 촬영 줄"`), "거절된 P-1 글은 따로 남음");
  /* 다른 브랜드에서 고치기를 열면 K-1 글이 밀려나도 남음 */
  await click(`document.querySelector('#brands [data-brand="t2"]')`);
  await waitFor(`cur === "t2" && RAW["t2.script"] && ${q("dfedit", "W-1")}`, 6000, "t2");
  await click(q("dfedit", "W-1")); await waitFor(`document.getElementById("df-ed-title")`, 3000, "t2 칸");
  ok(await ev(`document.getElementById("df-ed-title").value === "둘의 첫 초안"`), "t2 는 t2 원본");
  await click(`document.querySelector('#brands [data-brand="t1"]')`);
  await waitFor(`cur === "t1" && RAW["t1.script"]`, 6000, "t1");
  await ev(`watchGo({ wMode: "d", wDKey: "P-1", wPlay: null }); true`);
  await waitFor(`document.querySelector("#view .df-kept")`, 3000, "남긴 글 안내");
  await click(q("dfedit", "P-1")); await waitFor(`document.getElementById("df-ed-shoot")`, 3000, "P-1 칸");
  ok(await ev(`document.getElementById("df-ed-shoot").value === "- [ ] 거절될 촬영 줄" && !!document.querySelector("#view .df-err")`), "거절된 글 · 이유 되살림");
  ok(await ev(`!!document.querySelector("#view .df-stale")`), "거절 뒤 다시 열어도 새 원본 비교부터");
  await ev(`watchGo({ wMode: "d", wDKey: "K-1", wPlay: null }); true`);
  await waitFor(q("dfedit", "K-1"), 3000, "K-1");
  await click(q("dfedit", "K-1")); await waitFor(`document.getElementById("df-ed-summary")`, 3000, "K-1 칸");
  ok(await ev(`document.getElementById("df-ed-summary").value === "K-1 에 쓰던 글"`), "밀려난 K-1 글 되살림");
  await click(q("dfcancel"));
  ok(await ev(`!JSON.parse(localStorage.getItem("ct.dfkeep") || "{}")["t1|K-1"]`), "취소하면 남긴 글도 버림");
  noErrors();
});

await test("1280 8 기존 — 채널 추천 · 대본별 · 대본 칸 링크 · 대본 칸 🎬", async () => {
  await open("/content-plan/index.html?b=t1#watch", { w: 1280 });
  await waitFor(ready("t1") + ` && document.querySelector("#view .wt-pk")`, 10000, "채널 추천");
  let t = await txt(); ok(/채널 기본 추천/.test(t) && /대본별 추천 · 5/.test(t) && /꾸민 채널 가/.test(t), "채널 추천 " + t.slice(0, 200));
  await click(`document.querySelector('#view [data-act="watchmode"][data-v="s"]')`);
  await waitFor(`/^#watch\\/s\\//.test(location.hash) && document.querySelector("#view .wt-for")`, 4000, "대본별");
  await click(`document.querySelector('#view .wt-for [data-act="scgo"]')`);
  await waitFor(`location.hash === "#script" && document.querySelector('#view [data-act="watchgo"][data-mode="s"]')`, 4000, "대본 칸 · 🎬 단추");
  noErrors();
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과` + (process.env.CT_MAC ? " (맥 script_edit_apply 실제 함수)" : " (맥 대역)"));
server.close(); chrome.close && chrome.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
