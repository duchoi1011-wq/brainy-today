#!/usr/bin/env node
/* 내 노트함 확인 — 조립한 앱(notes/index.html)을 머리 없는 Chrome 으로 연다. 서버(Supabase)만 가짜(tests/px/fake-supabase.js).
   글은 모두 꾸민 문장(볼트 내용 아님). 돌리기: python3 build.py && node tests/nb/run.mjs  (화면 저장: NB_SHOT=폴더)
   1 받은 글: 오늘 다시(기한 된 것만 · 7장) · 새로 들어옴 맨 위 「채팅에서」 · 자동 실행 · 다른 AI 접힘
   2 ★ 목록 줄에서 누르면 mark 요청 · #fav 는 ★ 글만 · 칩 「★ n」 「채팅에서 n」
   3 읽기: 본문(BRAINY.fetch) · 내 말 · report 카드 · 자동 전달 접힘 · 없으면 body 요청
   4 다시 읽기: 넣기 → 내일 · 다 읽음 → 3일 뒤 · 그만 보기 한 줄 안내
   5 보내기: 한 창(LN.sheet) 보낼 곳 탭 · 내 노트는 「내 말로 한 줄」 꼭 · 러닝 노트는 태스크 꼭 · 요청 모양
   6 인제스트 키: 요청 하나 · 누른 뒤 막힘(중복 없음) · 「이 글이 간 곳」에 넣는 중 · 맥 결과(끝)가 오면 페이지 목록 */
import http from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const SHOT = process.env.NB_SHOT || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const pad = n => String(n).padStart(2, "0"), dk = (o = 0) => { const t = new Date(); t.setDate(t.getDate() + o); return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()); };
const it = (id, k, t, o = {}) => Object.assign({ id, k, tool: { claude: "Claude", brainy: "Brainy", wiki: "위키 · 기업", raw: "원자료 · 강의", auto: "Claude", other: "ChatGPT", chatin: "Claude 대화" }[k], t, g: "시험용 요약 한 줄 — " + t, d: dk(0), tm: "10:00", n: 4 }, o);
const ITEMS = [it("c1", "chatin", "채팅에서 넣은 시험 메모"), it("a1", "claude", "시험 대화 하나 — 광고 문구 고르기"), it("a2", "claude", "시험 대화 둘", { d: dk(-2) }),
  it("b1", "brainy", "시험 앱 · Brainy 대화"), it("w1", "wiki", "시험 위키 페이지", { n: 0 }), it("r1", "raw", "시험 원자료", { n: 0 }),
  it("x1", "auto", "예약 작업 시험"), it("o1", "other", "다른 AI 시험 대화"), ...Array.from({ length: 9 }, (_, i) => it("d" + i, "claude", "다시 읽을 시험 글 " + i, { d: dk(-10) }))];
const REVIEW = Object.fromEntries(Array.from({ length: 9 }, (_, i) => ["d" + i, { lv: 1, due: dk(-1), n: 1, last: dk(-4) }]));
REVIEW.c1 = { lv: 0, due: dk(1), n: 0, last: dk(0) };
const DATA = { items: ITEMS, tasks: [{ n: "T-시험 태스크 하기", p: "시험 프로젝트", st: "할일" }], projects: ["시험 프로젝트"], areas: ["신앙", "기업", "신체", "자기경영", "관계"], updatedAt: new Date().toISOString(), okAt: new Date().toISOString() };
const STATE = { star: { a2: 1 }, review: REVIEW, stop: {}, out: {}, sent: [{ rid: "s0", id: "a1", to: "brain", at: new Date().toISOString(), title: "시험 대화 하나", file: "1_MyBrain/지식영역/기업/시험 씨앗.md", link: "obsidian://open?vault=x&file=y", ok: true, msg: "내 노트 씨앗 「시험 씨앗」 (기업)" }], ingest: {}, okAt: new Date().toISOString(), fail: 0 };
const BODY_A1 = { id: "a1", p: "0_Calendar/AI대화/시험/시험.md", at: "t1", trunc: false, reports: [{ at: "10:01", say: "시험으로 한 일을 말해요", done: [{ part: "앱", what: "시험 단추를 고침" }], next: "" }],
  turns: [{ who: "auto", at: "10:00", text: "자동으로 전달된 시험 글" }, { who: "me", at: "10:00", text: "시험 질문이에요 — **굵게** 한 번" }, { who: "ai", at: "10:01", text: "시험 답이에요.\n\n- 첫째 줄\n- 둘째 줄" }] };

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
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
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
async function waitFor(expr, ms = 8000, what = expr) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); } throw new Error("기다려도 안 됨: " + what); }
async function fresh(hash = "#today", seed = {}) {
  await P.send("Page.navigate", { url: BASE + "/notes/version.txt" }); await sleep(150);
  const all = Object.assign({ "nb.data/main": DATA, "nb.state/main": STATE, "nb.body/a1": BODY_A1 }, seed);
  await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(all))}); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + "/notes/index.html" + hash });
  await waitFor(`typeof LIVE !== "undefined" && LIVE && DATA && ST`, 10000, "앱 · 서버 읽힘");
}
const reqs = async () => { await sleep(250); return ev0(); };
const ev0 = () => ev(`Object.entries(window.__fakeDocs()).filter(([p]) => p.startsWith("nb.req/")).map(([p, v]) => Object.assign({ rid: p.slice(7) }, v.data))`);
const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const txt = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
let fail = 0, n = 0;
async function t(name, fn) { n++; try { await fn(); if (logs.length) throw new Error("콘솔 오류: " + logs.join(" | ")); console.log("✓", name); } catch (e) { fail++; console.log("✗", name, "—", e.message); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
async function shot(name, w, h) { if (!SHOT) return; mkdirSync(SHOT, { recursive: true }); await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); await sleep(400); const r = await P.send("Page.captureScreenshot", { format: "png" }); (await import("node:fs")).writeFileSync(join(SHOT, name), Buffer.from(r.data, "base64")); }

await t("1 받은 글 — 오늘 다시 7장 · 더 읽기 · 새로 들어옴 채팅에서 맨 위", async () => {
  await fresh("#today");
  const c = await ev(`document.querySelectorAll("#list .it").length`); ok(c === 7, "오늘 다시 " + c + "장");
  ok((await txt("#list")).includes("더 읽기 (2)"), "더 읽기 없음");
  ok(!(await txt("#list")).includes("채팅에서 넣은 시험 메모"), "내일 기한 글이 오늘에 나옴");
  await ev(`location.hash = "#in"`); await sleep(200);
  const first = await ev(`document.querySelector("#list .grp").textContent`); ok(first.startsWith("채팅에서"), "맨 위 묶음: " + first);
  const L = await txt("#list"); ok(L.includes("자동 실행 대화") && L.includes("다른 AI 대화"), "접힌 묶음 없음");
  ok(await ev(`!document.querySelector("details.fold[open]")`), "접힘이 열려 있음");
});
await t("2 ★ 즐겨찾기 — 줄에서 토글 · #fav · 칩 수", async () => {
  await fresh("#in");
  ok(await click('#list [data-star="a1"]'), "★ 단추 없음");
  const r = (await reqs()).find(x => x.kind === "mark" && x.id === "a1"); ok(r && r.star === true && r.status === "올림", "mark 요청 " + JSON.stringify(r));
  await ev(`location.hash = "#fav"`); await sleep(200);
  const ids = await ev(`[...document.querySelectorAll("#list .it .lk")].map(a => a.getAttribute("href"))`); ok(ids.length === 2 && ids.includes("#n/a1") && ids.includes("#n/a2"), "★ 목록 " + ids);
  const chips = await txt("#list .chips"); ok(/★ 2/.test(chips) && /채팅에서 1/.test(chips), "칩 " + chips);
});
await t("3 읽기 — 본문 · report 카드 · 자동 전달 접힘 · 없으면 body 요청", async () => {
  await fresh("#n/a1");
  await waitFor(`document.querySelector("#read .body .turn.me")`, 5000, "본문");
  const B = await txt("#read .body"); ok(B.includes("이번에 한 일") && B.includes("시험 단추를 고침"), "report 카드 없음");
  ok(await ev(`!!document.querySelector("#read details.turn.auto:not([open])")`), "자동 전달 안 접힘");
  ok(await ev(`!!document.querySelector('#read .body[data-learnpick][data-pxscope="n:a1"]')`), "고르기 칸 표시 없음");
  ok((await txt("#read")).includes("시험 씨앗"), "이 글이 간 곳 없음");
  await ev(`location.hash = "#n/b1"`); await sleep(600);
  ok((await reqs()).some(x => x.kind === "body" && x.id === "b1"), "body 요청 없음");
  ok((await txt("#read")).includes("맥에서 본문을 가져오는 중"), "가져오는 중 안내 없음");
});
await t("4 다시 읽기 — 넣기 → 내일 · 다 읽음 → 3일 뒤 · 그만 보기 안내", async () => {
  await fresh("#n/a1");
  await waitFor(`document.querySelector('#rbar [data-rv="add"]')`, 4000, "넣기 단추");
  await click('#rbar [data-rv="add"]');
  let r = (await reqs()).find(x => x.kind === "mark" && x.id === "a1"); ok(r && r.review && r.review.due === dk(1) && r.review.lv === 0, "넣기 " + JSON.stringify(r));
  await ev(`location.hash = "#n/d0"`); await sleep(300);
  ok((await txt("#rail, #read")).includes("그만 보기는 다시 읽기에서만 빠지고"), "그만 보기 안내 없음");
  await click('#rbar [data-rv="done"]');
  r = (await reqs()).find(x => x.kind === "mark" && x.id === "d0"); ok(r && r.review.lv === 2 && r.review.due === dk(7), "다 읽음 " + JSON.stringify(r));
});
await t("5 보내기 — 한 창 · 탭 · 내 말 꼭 · 태스크 꼭 · 요청 모양", async () => {
  await fresh("#n/a1");
  await waitFor(`document.querySelector("#read .body .turn")`, 5000, "본문");
  await click('#read [data-send="brain"]');
  ok(await ev(`document.querySelectorAll(".ln-sheet").length === 1 && document.querySelectorAll(".ln-dest").length === 4`), "창 · 탭 4개 아님");
  await click(".ln-sheet [data-lnshok]"); ok(!(await reqs()).some(x => x.kind === "send"), "내 말 없이 보내짐");
  await ev(`document.querySelector("[data-nbmine]").value = "시험으로 적은 내 한 줄"; true`);
  await click('[data-nbarea="기업"]'); await click(".ln-sheet [data-lnshok]");
  let r = (await reqs()).find(x => x.kind === "send"); ok(r && r.to === "brain" && r.mine === "시험으로 적은 내 한 줄" && r.area === "기업" && r.text, "brain 요청 " + JSON.stringify(r));
  ok(await ev(`!document.querySelector(".ln-sheet")`), "창이 안 닫힘");
  await click('#read [data-send="proj"]'); await click('.ln-dest[data-lndest="learn"]');
  ok(await ev(`!!document.querySelector("[data-nbtask]") && document.querySelectorAll(".ln-sheet").length === 1`), "탭 바꾸기 — 같은 창 아님");
  await click(".ln-sheet [data-lnshok]"); ok((await reqs()).filter(x => x.kind === "send").length === 1, "태스크 없이 러닝 노트로 보내짐");
  await ev(`document.querySelector("[data-nbtask]").value = "T-시험 태스크 하기"; true`); await click(".ln-sheet [data-lnshok]");
  r = (await reqs()).find(x => x.kind === "send" && x.to === "learn"); ok(r && r.task === "T-시험 태스크 하기" && r.flow.length >= 2 && r.flow.length <= 6, "learn 요청 " + JSON.stringify(r));
});
await t("6 인제스트 키 — 요청 하나 · 막힘 · 결과 표시", async () => {
  await fresh("#n/a1");
  await waitFor(`document.querySelector("#read [data-ingest]")`, 4000, "인제스트 키");
  await click("#read [data-ingest]"); await sleep(200); await click("#read [data-ingest]"); await click("#rail [data-ingest]");
  const rs = (await reqs()).filter(x => x.kind === "ingest"); ok(rs.length === 1 && rs[0].id === "a1", "인제스트 요청 " + rs.length);
  ok(await ev(`document.querySelector("#read [data-ingest]").disabled`), "누른 뒤 안 막힘");
  ok((await txt("#read")).includes("인제스트"), "간 곳에 없음");
  const rid = rs[0].rid;
  await ev(`(async () => { const d = await claude.use("db"); await d.doc("nb.req/${rid}").set(Object.assign(${JSON.stringify(rs[0])}, { status: "끝", doneAt: new Date().toISOString(), result: { ok: true, msg: "페이지 2개 만들고 고침", file: "2_LLMWiki/wiki/기업/시험 위키.md", link: "obsidian://x", pages: ["2_LLMWiki/wiki/기업/시험 위키.md", "2_LLMWiki/raw/대화·회의/시험 원문.md"] } })); return true; })()`);
  await sleep(300);
  const R = await txt("#read"); ok(R.includes("페이지 2개 만들고 고침") && R.includes("시험 원문"), "결과 표시 없음");
  ok(!(await ev(`!!document.querySelector("#read [data-ingest]:not([disabled])")`)), "끝난 뒤 다시 누를 수 있음");
});
await t("8 주소로 바로 열기 — 본문 없는 글은 body 요청 · 목록에 없는 글은 안내 · 폰에서 그만 보기 · 첫 화면", async () => {
  await fresh("#n/b1");
  await waitFor(`Object.keys(window.__fakeDocs()).some(k => k.startsWith("nb.req/"))`, 5000, "body 요청");
  ok((await reqs()).some(x => x.kind === "body" && x.id === "b1"), "body 요청 없음");
  ok((await txt("#read")).includes("맥에서 본문을 가져오는 중"), "가져오는 중 안내 없음");
  await fresh("#n/zzzz"); await sleep(500);
  ok((await txt("#read")).includes("이 글이 목록에 없어요") && !(await reqs()).length, "없는 글 안내 · 요청 " + (await reqs()).length);
  await fresh("#n/d0"); await waitFor(`document.querySelector("#read .body .turn, #read .body .loading")`, 4000, "읽기");
  ok(await ev(`(() => { const b = [...document.querySelectorAll('#read [data-rv="stop"]')].find(x => x.offsetParent); return !!b; })()`), "390 에서 그만 보기 안 보임");
  await fresh("", { "nb.state/main": Object.assign({}, STATE, { review: {} }) });
  ok((await ev(`document.querySelector("#list .seg .on").textContent`)).startsWith("새로 들어옴"), "오늘 다시 0 인데 첫 화면이 새로 들어옴 아님");
});
await t("7 폭 넘침 없음 (320 · 390 · 1280)", async () => {
  await fresh("#n/a1"); await waitFor(`document.querySelector("#read .body .turn")`, 5000, "본문");
  for (const w of [320, 390, 1280]) { await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: 800, deviceScaleFactor: 1, mobile: w < 700 }); await sleep(200);
    const o = await ev(`document.documentElement.scrollWidth`); ok(o <= w, w + "px 에서 가로 넘침 " + o); }
});
await t("9 대화로 이어가기 — T3 원래 대화(번호 있을 때만) · 새 대화 초안(본문 없음) · 옆 창 채우기(보내지 않음)", async () => {
  const ENV = "00000000-aaaa-4bbb-8ccc-000000000001", TH = "00000000-aaaa-4bbb-8ccc-000000000002";
  const items = ITEMS.map(x => x.id === "a1" ? Object.assign({}, x, { t3: TH }) : x.id === "a2" ? Object.assign({}, x, { t3: "../나쁜 번호!" }) : x);
  await fresh("#n/a1", { "nb.data/main": Object.assign({}, DATA, { items, t3env: ENV }) });
  await waitFor(`document.querySelector('#rail [data-t3new]')`, 5000, "새 대화 단추");
  await waitFor(`document.querySelector("#read .body .turn.me")`, 5000, "본문");
  let h = await ev(`document.querySelector("#rail [data-t3open]") && document.querySelector("#rail [data-t3open]").getAttribute("href")`);
  ok(h === "t3code://threads/" + ENV + "/" + TH, "원래 대화 주소 " + h);
  ok((await txt("#rail [data-t3open]")).includes("원래 대화"), "이름에 원래 대화 없음");
  const nh = await ev(`document.querySelector("#rail [data-t3new]").getAttribute("href")`), q = new URL(nh.replace("t3code://new", "http://x/new")).searchParams;
  ok(nh.startsWith("t3code://new?repo=duchoi1011-wq%2Fbrainy-handoff&prompt="), "새 대화 주소 모양 " + nh.slice(0, 80));
  const pr = q.get("prompt");
  ok(pr.includes("시험 대화 하나") && pr.includes("0_Calendar/AI대화/시험/시험.md") && pr.includes("새 대화"), "초안에 제목 · 위치 · 새 대화 안내 없음");
  ok(!pr.includes("시험 질문이에요") && !pr.includes("시험 답이에요") && pr.length <= 7500, "초안에 본문이 실림 · 길이 " + pr.length);
  ok((await txt("#rail [data-t3new]")).includes("새 T3 대화") && !(await txt("#rail [data-t3new]")).includes("원래 대화 이어"), "새 대화 이름이 원래 대화와 안 구별됨");
  ok(await ev(`!document.querySelector("#rail [data-t3new]").hasAttribute("target")`), "새 탭으로 열림");
  ok(!(await reqs()).length, "단추를 안 눌렀는데 요청이 생김");
  // 옆 창 채우기 — 입력칸만, 보내지 않음
  ok(await click('#rail [data-sidefill="a1"]'), "옆 창 채우기 단추 없음");
  const v = await ev(`(document.querySelector("#bc textarea") || {}).value || ""`);
  ok(v.includes("시험 대화 하나") && !v.includes("시험 질문이에요"), "옆 창 입력칸 " + v.slice(0, 60));
  ok(!(await ev(`Object.keys(window.__fakeDocs()).some(p => p.startsWith("bchat/") && JSON.stringify(window.__fakeDocs()[p]).includes("시험 대화 하나"))`)), "옆 창에 글이 바로 보내져 저장됨");
  // 제목 바로 아래(.tools)에도 옆 창 단추 — 쓰던 초안은 지우지 않고 덧붙임
  ok(await ev(`!!document.querySelector("#read .tools [data-sidefill]")`), "제목 아래 옆 창 단추 없음");
  await ev(`(function(){var ta=document.getElementById("bc-text"); ta.value="쓰던 초안 하나"; ta.dispatchEvent(new Event("input"));})()`);
  ok(await click('#read .tools [data-sidefill="a1"]'), "제목 아래 옆 창 단추를 못 누름");
  const v2 = await ev(`document.getElementById("bc-text").value`);
  ok(v2.startsWith("쓰던 초안 하나") && v2.includes("시험 대화 하나"), "쓰던 초안이 사라짐 " + v2.slice(0, 60));
  await click('#read .tools [data-sidefill="a1"]');
  const v3 = await ev(`document.getElementById("bc-text").value`);
  ok(v3 === v2, "같은 글을 또 덧붙임");
  for (const w of [320, 390, 1280]) { await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: 800, deviceScaleFactor: 1, mobile: w < 700 }); await sleep(200);
    const o = await ev(`document.documentElement.scrollWidth`); ok(o <= w, "읽기 화면 " + w + "px 에서 가로 넘침 " + o); }
  await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  // 번호가 나쁘거나 없으면 원래 대화 단추 없음 — 새 대화만
  await ev(`location.hash = "#n/a2"`); await sleep(400);
  ok(await ev(`!document.querySelector("#rail [data-t3open]") && !!document.querySelector("#rail [data-t3new]")`), "나쁜 번호인데 원래 대화 단추가 보임");
  ok((await txt("#rail .chatgo")).includes("이어 열 T3 대화가 없어요"), "없을 때 이유 안내 없음");
  await ev(`location.hash = "#n/b1"`); await sleep(400);
  ok(await ev(`!document.querySelector("#rail [data-t3open]")`), "Brainy 앱 대화에 원래 T3 단추");
  ok((await txt("#rail .chatgo")).includes("옆 창 대화"), "Brainy 앱 대화 안내 없음");
  await ev(`location.hash = "#n/w1"`); await sleep(300);
  ok(await ev(`!document.querySelector("#rail .chatgo")`), "위키 글에 대화 칸이 보임");
  // 환경 번호가 없으면(맥이 못 맞춤) 번호가 있어도 원래 대화 단추 없음
  await fresh("#n/a1", { "nb.data/main": Object.assign({}, DATA, { items }) });
  await waitFor(`document.querySelector('#rail [data-t3new]')`, 5000, "새 대화 단추");
  ok(await ev(`!document.querySelector("#rail [data-t3open]")`), "환경 번호 없는데 원래 대화 단추");
});

if (SHOT) {
  await fresh("#today"); await shot("nb-390-today.png", 390, 844);
  await ev(`location.hash = "#in"`); await shot("nb-390-in.png", 390, 844);
  await ev(`location.hash = "#n/a1"`); await sleep(500); await shot("nb-390-read.png", 390, 844);
  await ev(`location.hash = "#n/a1"`); await shot("nb-1280-read.png", 1280, 800);
  await ev(`location.hash = "#sent"`); await shot("nb-1280-sent.png", 1280, 800);
  await ev(`location.hash = "#n/a1"`); await sleep(300); await click('#rail [data-send="brain"]'); await shot("nb-1280-send.png", 1280, 800);
}
console.log((fail ? "✗ " + fail + "개 실패" : "✓ 모두 통과") + " (" + n + "개)");
P.close(); chrome.close(); server.close(); process.exit(fail ? 1 : 0);
