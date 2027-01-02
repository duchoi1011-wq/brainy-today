#!/usr/bin/env node
/* 프로젝트 작업실 — 폰 태스크 작업실 회귀 시험 (2026-12-23 동욱 「대화창이 너무 좁아」 · 「할일프로젝트에서 이거 왜 챗도 없고 해왔던 테스트의 맥락도 없고 이상해」)
   조립한 pw/ 를 머리 없는 Chrome 으로 연다. 서버(Supabase)는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 자료는 꾸민 글만(실제 태스크 · 대화 없음).
   돌리기: python3 build.py && node tests/pw/phone.mjs   (한 가지만: node tests/pw/phone.mjs 3)
   1 390×844 터치 — 대화 목록(#wt-msgs) 380px 이상 · 입력칸이 첫 화면 안 · 빠른 말 한 줄 · 위 중복 머리 숨김 · 「오늘에 담기」는 대화 칸 아래 · 가로 넘침 없음 (320 · 1280 도 넘침 · 입력칸)
   2 지난 대화만 남은 태스크 — 빈 안내 대신 이어 보기 카드(때 · 내 말 · 답 · 남은 결정 · 최근 결과) · 「이어서 하기」는 입력칸에 채우기만(보내지 않음 · 서버 대화 그대로)
     · 「원문 보기」 펼침이 다른 자료가 와서 다시 그려져도 유지 · 내가 보내면 확인한 문장만 전송하고 지난 대화는 그대로 남음
   3 같은 태스크의 새 자료(소속 · 상태 · 완료 기준) — 쓰던 글 · 초점 · 칸 요소 그대로 두고 머리 · 「←」 · 위 정보가 새 값으로 (옛 자료 → 새 자료 순서 재현) · 고른 탭(노트) 유지
   4 쓰는 중 다른 태스크로 — 칸이 그 태스크로 바뀌고 보낸 말은 그 태스크 대화에만(앞 태스크로 잘못 가지 않음) · 앞 태스크로 돌아오면 쓰던 글 그대로
   5 화상 키보드 · 긴 글 — 쓰는 중 빠른 말 줄 접힘 · 키보드 위에 보내기 단추 표시 · 긴 글 20줄에도 보내기 단추가 칸 안
   6 아래 보조 이동 묶음(#anav-mini) — 맨 위에선 안 뜨고, 조금 · 많이 내려도 입력줄과 겹치지 않음 */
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
const N1 = "가상 태스크 하나", N2 = "가상 태스크 둘";
const PROJ = [{ name: "가상 프로젝트 가", tier: "핵심", about: "꾸민 소개 가" }, { name: "가상 프로젝트 나", tier: "보조", about: "꾸민 소개 나" }];
const task1 = (o = {}) => Object.assign({ key: "k1", name: N1, project: "가상 프로젝트 가", status: "진행", due: ymd(2 * DAY), estimate: "1시간",
  crit: [{ box: 1, t: "꾸민 첫 기준", done: true }, { box: 2, t: "꾸민 둘째 기준", done: false }], log: ["12/19 · 꾸민 로그 한 줄"], why: "꾸민 이유", next: "꾸민 다음" }, o);
const task2 = { key: "k2", name: N2, project: "가상 프로젝트 가", status: "할일", crit: [{ box: 1, t: "꾸민 하나", done: false }], log: [], why: "" };
const main = (t1 = task1()) => ({ updatedAt: iso(), projects: PROJ, tasks: [t1, task2], today: { date: ymd(0), plan: [] } });
const PAST_Q = "꾸민 질문 — 채널 기준을 정리해 줘";
const PAST_A = "정리했어요. " + "검토 내용 ".repeat(350) + "마지막 문장입니다.\n```report\n" + JSON.stringify({ say: "꾸민 기준 3개를 정리했어요", done: [{ part: "정리", what: "꾸민 기준", files: ["1 꾸민 초안.md"] }], review: [], next: "꾸민 다음 걸음", decide: [{ q: "꾸민 결정 하나", pick: ["가", "나"] }] }) + "\n```";
const PAST = { at: iso(-1 * 3600e3), title: PAST_Q.slice(0, 40), turns: [{ role: "user", content: PAST_Q, at: iso(-4 * DAY) }, { role: "assistant", wait: true, content: PAST_A, at: iso(-4 * DAY + 60e3), done: iso(-4 * DAY + 90e3), secs: 30 }] };
const MEDIA = { works: { [N1]: [
  { p: `4_Outputs/프로젝트 작업실/결과/${N1}/1 꾸민 초안.md`, n: "1 꾸민 초안", k: "md", at: iso(-4 * DAY + 80e3), t: "꾸민 글 몇 줄" },
  { p: `4_Outputs/프로젝트 작업실/결과/${N1}/진행.md`, n: "진행", k: "md", at: iso(-4 * DAY + 85e3), x: "- 12/19 18:30 · 꾸민 단계 · 1 꾸민 초안.md · 꾸민 다음 단계" }] } };
const SEED = (talk1 = { at: iso(-3600e3), title: "", turns: [], past: [PAST] }) => ({ "pw.data/main": main(), "pw.data/media": MEDIA, "pw.talk/k1": talk1 });

/* ---------- 서버 · Chrome ---------- */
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
await P.send("Emulation.setFocusEmulationEnabled", { enabled: true }).catch(() => {});   // 머리 없는 Chrome 도 :focus 가 실제 화면처럼
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}"); window.confirm = function () { return true; };` });
const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
async function size(w, h = w < 700 ? 844 : 900) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 700, maxTouchPoints: w < 700 ? 5 : 1 });
}
const hashOf = n => "#t/" + encodeURIComponent(n);
async function open(w, seed = SEED(), name = N1) {
  await size(w);
  await P.send("Page.navigate", { url: BASE + "/brainy-today/pw/version.txt" }); await sleep(120);
  await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))}); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + "/brainy-today/pw/index.html?solo=1" + hashOf(name) });
  await waitFor(`document.readyState === "complete" && document.querySelector("#wt #wt-msgs") && document.querySelector("#wt .wt-head .wt-t")`, 12000, "작업실 열림");
  await waitFor(`!/불러오는 중/.test(document.getElementById("wt-msgs").textContent)`, 8000, "대화 불러옴");
  await sleep(700);
}
const db = path => ev(`(JSON.parse(localStorage.getItem("__fakedb") || "{}")[${JSON.stringify(path)}] || {}).data || null`);
const remoteSet = (path, data) => ev(`window.__fakeRemoteSet(${JSON.stringify(path)}, ${JSON.stringify(data)}), 1`);
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && ONLY !== String(no)) return;
  try { await fn(); results.push([no, "통과"]); console.log(`✓ ${no}. ${name}`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n    ${e.message}`); }
}
const noErrors = what => { const bad = logs.filter(l => !/favicon|BlockedByClient|net::ERR|Failed to load/.test(l)); ok(!bad.length, what + " 콘솔 예외: " + bad.slice(0, 2).join(" / ").slice(0, 400)); };
/* 글 쓰기 — 실제 손가락처럼 초점 → 값 → input 사건 */
const type = (text) => ev(`(() => { const ta = document.getElementById("wt-in"); ta.focus(); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event("input", { bubbles: true })); return document.activeElement === ta; })()`);
const LAYOUT = `(() => {
  const r = s => { const e = typeof s === "string" ? document.querySelector(s) : s; if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), h: Math.round(b.height), w: Math.round(b.width) }; };
  const chips = [...document.querySelectorAll("#wt-chips .chip")].filter(c => c.getClientRects().length).map(c => Math.round(c.getBoundingClientRect().top));
  return { W: innerWidth, H: innerHeight, sw: document.documentElement.scrollWidth, msgs: document.getElementById("wt-msgs").clientHeight,
    wt: r("#wt"), form: r("#wt-form"), go: r("#wt-go"), chat: r("#wt .wt-chat"), lhead: r("#tbox > .lhead"), tday: r("#tday-slot .tdaybox"), foot: r("#wt-foot"),
    chipRows: new Set(chips).size, nChips: chips.length, chipsBox: r("#wt-chips"), name: (document.querySelector("#wt .wt-head .wt-t") || {}).textContent };
})()`;

await test(1, "390×844 — 대화 목록 340px 이상 · 입력칸 첫 화면 안 · 빠른 말 한 줄 · 위 중복 숨김 · 오늘에 담기는 아래 · 넘침 없음", async () => {
  await open(390, SEED({ at: iso(), turns: [], past: [] }));
  await ev(`window.scrollTo(0, 0), 1`); await sleep(200);
  const m = await ev(LAYOUT);
  console.log(`    390×844 대화 목록 ${m.msgs}px · 입력칸 아래 ${m.form.bottom}/${m.H} · 빠른 말 ${m.nChips}개 ${m.chipRows}줄`);
  ok(m.msgs >= 340, `대화 목록 높이 ${m.msgs}px — 340 이상이어야 (머리말에 맥 신호 · 절약 · AI 줄이 생긴 뒤 기준, 전엔 약 100px) ${JSON.stringify(m)}`);
  ok(m.form && m.form.bottom <= m.H, `입력칸이 첫 화면 밖 ${JSON.stringify(m.form)} H=${m.H}`);
  ok(m.go && m.go.bottom <= m.H && m.go.h >= 44, `보내기 단추가 화면 밖이거나 44px 미만 ${JSON.stringify(m.go)}`);
  ok(m.nChips >= 6 && m.chipRows === 1, `빠른 말 ${m.nChips}개가 ${m.chipRows}줄 — 한 줄이어야`);
  ok(m.chipsBox && m.chipsBox.h <= 56, `빠른 말 줄 높이 ${m.chipsBox && m.chipsBox.h}px`);
  ok(!m.lhead, "폰에서 위 소속 줄(.lhead)이 대화 칸 머리와 겹쳐 보임");
  ok(!m.foot, "폰에서 아랫줄 안내(#wt-foot)가 보임 — 대화 자리를 먹음");
  ok(m.tday && m.tday.top >= m.wt.bottom, `「오늘에 담기」가 대화 칸 위에 있음 ${JSON.stringify({ tday: m.tday, wt: m.wt })}`);
  ok(m.sw <= m.W + 1, `가로 넘침 ${m.sw} > ${m.W}`);
  ok(await ev(`!!document.querySelector("#wt .wt-head .wt-due")`) && /D-2/.test(await ev(`document.querySelector("#wt .wt-head").textContent`)), "대화 칸 머리에 기한(D-2)이 없음 — 숨긴 위 줄의 기한을 옮겨야");
  noErrors("390");
  for (const w of [320, 1280]) {
    await open(w, SEED({ at: iso(), turns: [], past: [] }));
    const n = await ev(LAYOUT);
    ok(n.sw <= n.W + 1, `${w} 가로 넘침 ${n.sw} > ${n.W}`);
    ok(n.form && n.form.bottom <= n.H + 1, `${w} 입력칸이 첫 화면 밖 ${JSON.stringify(n.form)}`);
    if (w === 1280) ok(n.lhead && !(await ev(`getComputedStyle(document.querySelector("#wt .wt-head .wt-due")).display !== "none"`)), "1280 — 위 소속 줄은 그대로 · 대화 머리 기한은 숨김(중복 없음)");
    else ok(n.msgs >= 300, `320 대화 목록 ${n.msgs}px`);
    noErrors(String(w));
  }
});

await test(2, "지난 대화만 — 이어 보기 카드 · 이어서 하기는 채우기만 · 원문 보기 유지 · 보이는 요약만 전달", async () => {
  await open(390);
  await waitFor(`document.querySelector("#wt-msgs .pw-prev")`, 6000, "이어 보기 카드");
  const tx = await ev(`document.querySelector("#wt-msgs .pw-prev").textContent`);
  for (const want of ["지난 대화", "꾸민 질문", "꾸민 기준 3개를 정리했어요", "꾸민 결정 하나", "꾸민 다음 걸음", "꾸민 단계", "보관"]) ok(tx.includes(want), `카드에 「${want}」 없음: ${tx.slice(0, 300)}`);
  ok(!(await ev(`!!document.querySelector("#wt-msgs .hello")`)), "빈 첫 안내가 같이 보임");
  ok(await ev(`!!document.querySelector("#wt-msgs .pw-prev .fcard")`), "최근 결과 파일 카드 없음");
  /* 이어서 하기 — 채우기만 */
  const before = await db("pw.talk/k1");
  await ev(`document.querySelector('#wt-msgs .pw-prev [data-wt-fill]').click(), 1`); await sleep(500);
  const v = await ev(`document.getElementById("wt-in").value`);
  ok(/이어서 해 줘/.test(v) && v.includes("꾸민 결정 하나"), "입력칸에 이어 말이 안 채워짐: " + v);
  const after = await db("pw.talk/k1");
  ok((after.turns || []).length === 0 && JSON.stringify(after.past) === JSON.stringify(before.past), "「이어서 하기」가 보내거나 지난 대화를 바꿈 " + JSON.stringify(after).slice(0, 300));
  ok(!(await ev(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(k => k.indexOf("ai/") === 0)`)), "맥 요청(ai/)이 저절로 나감");
  await type(v + " 기존 초안");
  await ev(`document.querySelector('#wt-msgs .pw-prev [data-wt-fill]').click(), 1`);
  ok((await ev(`document.getElementById("wt-in").value`)) === v + " 기존 초안", "이어서 하기가 초안을 덮어쓰거나 중복됨");
  /* 원문 보기 — 다른 자료가 와서 다시 그려도 펼친 채 */
  await ev(`(() => { const d = document.querySelector("#wt-msgs .pw-prev details.pp-raw"); d.open = true; d.dispatchEvent(new Event("toggle")); return 1; })()`); await sleep(100);
  ok((await ev(`document.querySelector("#wt-msgs .pw-prev details.pp-raw").textContent`)).includes(PAST_Q), "원문에 내 말 전체가 없음");
  ok(await ev(`document.querySelector(".pp-raw").textContent.includes("마지막 문장입니다.")`), "긴 원문이 잘림");
  const media2 = JSON.parse(JSON.stringify(MEDIA)); media2.works[N1].push({ p: `4_Outputs/프로젝트 작업실/결과/${N1}/2 꾸민 표.md`, n: "2 꾸민 표", k: "md", at: iso(), t: "표" });
  await remoteSet("pw.data/media", media2); await sleep(700);
  ok(await ev(`!!document.querySelector("#wt-msgs .pw-prev details.pp-raw[open]")`), "새 자료가 와서 다시 그린 뒤 원문 보기가 접힘");
  /* 내가 보내면 — 입력칸의 요약만 가고, 지난 대화는 그대로 */
  await ev(`document.getElementById("wt-form").requestSubmit(), 1`);
  await waitFor(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(k => k.indexOf("ai/") === 0)`, 6000, "보낸 요청");
  const req = await ev(`(() => { const D = JSON.parse(localStorage.getItem("__fakedb") || "{}"); const k = Object.keys(D).filter(k => k.indexOf("ai/") === 0)[0]; return JSON.stringify(D[k].data); })()`);
  ok(!req.includes("검토 내용") && !req.includes("지난 대화 — 참고만") && req.includes("꾸민 질문") && req.includes("꾸민 결정 하나"), "확인한 요약과 요청이 다름: " + req.slice(0, 300));
  await sleep(600);
  const t1 = await db("pw.talk/k1");
  ok((t1.past || []).length === 1 && t1.past[0].turns.length === 2, "보낸 뒤 지난 대화가 바뀌거나 지워짐");
  ok((t1.turns || []).some(x => x.role === "user" && /이어서 해 줘/.test(x.content)), "보낸 말이 이 태스크 대화에 없음");
  ok(!(await ev(`!!document.querySelector("#wt-msgs .pw-prev")`)), "새 대화가 생겼는데 이어 보기 카드가 남음");
  await ev(`document.querySelector("#wt-past").open = true, document.querySelector("#wt-past .in > details").open = true, 1`);
  await waitFor(`document.querySelector("#wt-past .in").textContent.includes("마지막 문장입니다.")`, 3000, "새 대화를 시작한 뒤에도 지난 답 전체 표시");
  noErrors("지난 대화");
});

await test(3, "같은 태스크 새 자료 — 쓰던 글 · 초점 · 칸 그대로, 머리 · ← · 위 정보 새 값 · 고른 탭 유지", async () => {
  await open(390, SEED({ at: iso(), turns: [], past: [] }));
  await ev(`document.getElementById("wt").__mark = 7, 1`);
  ok(await type("쓰던 글 — 아직 안 보냄"), "입력칸 초점 못 줌");
  await ev(`window.scrollTo(0, 40), 1`); await sleep(150);
  const y0 = await ev(`Math.round(scrollY)`);
  /* 옛 자료 다음에 새 소속 · 상태 · 기준 (메모리 12/23 11:04 재현) */
  await remoteSet("pw.data/main", main(task1({ project: "가상 프로젝트 나", status: "할일", crit: [{ box: 1, t: "꾸민 첫 기준", done: true }, { box: 2, t: "꾸민 둘째 기준", done: true }], due: "" })));
  await sleep(800);
  const s = await ev(`(() => ({ mark: document.getElementById("wt").__mark, focus: document.activeElement && document.activeElement.id, val: document.getElementById("wt-in").value,
    head: document.querySelector("#wt .wt-head").textContent, back: document.getElementById("back").textContent, meta: (document.getElementById("t-meta") || {}).textContent || "", y: Math.round(scrollY) }))()`);
  ok(s.mark === 7, "새 자료에 대화 칸을 통째로 다시 만듦(쓰던 것 · 스크롤을 잃음)");
  ok(s.focus === "wt-in" && s.val === "쓰던 글 — 아직 안 보냄", `쓰던 글 · 초점을 잃음 ${JSON.stringify(s)}`);
  ok(/가상 프로젝트 나/.test(s.head) && !/가상 프로젝트 가/.test(s.head), "대화 칸 머리 소속이 옛 값: " + s.head);
  ok(/할일/.test(s.head) && /완료 기준 2\/2/.test(s.head), "대화 칸 머리 상태 · 완료 기준이 옛 값: " + s.head);
  ok(/가상 프로젝트 나/.test(s.back), "위 「←」가 옛 프로젝트: " + s.back);
  ok(/가상 프로젝트 나/.test(s.meta), "위 정보 줄이 옛 프로젝트: " + s.meta);
  ok(Math.abs(s.y - y0) <= 2, `스크롤이 움직임 ${y0} → ${s.y}`);
  /* 진행 탭의 완료 기준도 새 값 */
  ok(/완료 기준 2\/2/.test(await ev(`document.getElementById("wt-side").textContent`)), "「진행」 탭 완료 기준이 옛 값");
  /* 고른 탭(노트) 유지 */
  await ev(`document.activeElement.blur(), document.querySelector('#wt [data-wt-tab="book"]').click(), 1`); await sleep(150);
  await remoteSet("pw.data/main", main(task1({ project: "가상 프로젝트 가", status: "진행" }))); await sleep(800);
  ok(await ev(`document.getElementById("wt").dataset.tab`) === "book", "새 자료 뒤 고른 「노트」 탭이 풀림");
  ok(/가상 프로젝트 가/.test(await ev(`document.querySelector("#wt .wt-head").textContent`)), "두 번째 자료가 머리에 안 들어감");
  noErrors("새 자료");
});

await test(4, "쓰는 중 다른 태스크로 — 칸이 바뀌고 그 태스크에만 보냄 · 돌아오면 쓰던 글 그대로", async () => {
  await open(390, SEED({ at: iso(), turns: [], past: [] }));
  ok(await type("하나에 쓰던 글"), "입력칸 초점 못 줌");
  await ev(`location.hash = ${JSON.stringify(hashOf(N2))}, 1`);   // 입력 중(초점 그대로)에 주소만 바뀜 — 아래 이동 · 뒤로 단추 · 다른 앱 링크
  await sleep(700);
  const s = await ev(`({ cur: WT.cur(), name: document.querySelector("#wt .wt-head .wt-t").textContent, val: document.getElementById("wt-in").value })`);
  ok(s.cur === "k2" && s.name === N2, `주소는 「${N2}」인데 칸은 앞 태스크 ${JSON.stringify(s)}`);
  ok(s.val === "", "다른 태스크 칸에 앞 태스크의 쓰던 글이 따라옴: " + s.val);
  await type("둘에게 보내는 말");
  await ev(`document.getElementById("wt-form").requestSubmit(), 1`); await sleep(900);
  const k1 = await db("pw.talk/k1"), k2 = await db("pw.talk/k2");
  ok(((k2 || {}).turns || []).some(x => x.role === "user" && x.content === "둘에게 보내는 말"), "보낸 말이 둘째 태스크 대화에 없음 " + JSON.stringify(k2).slice(0, 200));
  ok(!((k1 || {}).turns || []).some(x => /둘에게/.test(x.content || "")), "보낸 말이 앞 태스크(하나)로 잘못 감");
  await ev(`location.hash = ${JSON.stringify(hashOf(N1))}, 1`); await sleep(700);
  ok(await ev(`WT.cur()`) === "k1" && await ev(`document.getElementById("wt-in").value`) === "하나에 쓰던 글", "앞 태스크로 돌아왔는데 쓰던 글이 없음");
  noErrors("태스크 바꿈");
});

await test(5, "화상 키보드 · 긴 글 — 쓰는 중 빠른 말 접힘 · 키보드 위에 전송 표시 · 20줄에도 보내기 단추가 칸 안", async () => {
  await open(390, SEED({ at: iso(), turns: [], past: [] }));
  const fit0 = await ev(`getComputedStyle(document.documentElement).getPropertyValue("--wt-fit").trim()`);
  ok(fit0, "--wt-fit 이 안 정해짐");
  await type("짧은 글");
  ok(await ev(`getComputedStyle(document.getElementById("wt-chips")).display === "none"`), "쓰는 중에도 빠른 말 줄이 대화 자리를 먹음");
  await size(390, 500); await ev(`window.dispatchEvent(new Event("resize")), 1`); await sleep(300);   // 화상 키보드가 창을 줄이는 폰 흉내
  const fit1 = await ev(`getComputedStyle(document.documentElement).getPropertyValue("--wt-fit").trim()`);
  const reduced = await ev(LAYOUT);
  ok(reduced.go.bottom <= 500 && reduced.msgs >= 100, `키보드에 가림: ${fit0} → ${fit1} / ${JSON.stringify(reduced)}`);
  await size(390); await sleep(200);
  await type(Array.from({ length: 20 }, (_, i) => "긴 글 " + (i + 1) + "줄").join("\n"));
  await sleep(200);
  const m = await ev(LAYOUT), ta = await ev(`Math.round(document.getElementById("wt-in").getBoundingClientRect().height)`);
  ok(ta <= 122, `긴 글 입력칸이 ${ta}px — 120 안에서 안쪽 스크롤이어야`);
  ok(m.go.bottom <= m.chat.bottom && m.form.top >= m.chat.top, `긴 글에 보내기 단추 · 입력줄이 대화 칸 밖 ${JSON.stringify({ go: m.go, form: m.form, chat: m.chat })}`);
  ok(m.msgs >= 200, `긴 글일 때 대화 목록 ${m.msgs}px`);
  await ev(`document.activeElement.blur(), 1`); await sleep(150);
  ok(await ev(`getComputedStyle(document.getElementById("wt-chips")).display !== "none"`), "쓰기를 멈췄는데 빠른 말 줄이 안 돌아옴");
  noErrors("키보드");
});

await test(6, "아래 보조 이동 묶음 — 맨 위에선 안 뜨고, 내려도 입력줄과 안 겹침", async () => {
  await open(390, SEED({ at: iso(), turns: [], past: [] }));
  const over = `(() => { const m = document.getElementById("anav-mini"), f = document.getElementById("wt-form"); if (!m || !m.classList.contains("on")) return { on: false };
    const a = m.getBoundingClientRect(), b = f.getBoundingClientRect(); return { on: true, hit: a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top, a: [Math.round(a.top), Math.round(a.bottom)], b: [Math.round(b.top), Math.round(b.bottom)], y: Math.round(scrollY) }; })()`;
  await ev(`window.scrollTo(0, 0), 1`); await sleep(500);
  ok(!(await ev(over)).on, "맨 위인데 보조 이동 묶음이 뜸(원래 단추와 두 번)");
  const maxY = await ev(`document.documentElement.scrollHeight - innerHeight`);
  for (const y of [30, 45, 60, 120, 400].filter(y => y <= maxY + 1).concat([maxY])) {
    await ev(`window.scrollTo(0, ${y}), 1`); await sleep(450);
    const r = await ev(over);
    ok(!r.on || !r.hit, `${y}px 내렸을 때 보조 이동 묶음이 입력줄을 덮음 ${JSON.stringify(r)}`);
  }
  noErrors("이동 묶음");
});

/* 7 진행 갱신 중 읽는 자리 (2026-12-23 동욱 「프로젝트 작업실에서 계속 진행될때마다 스크롤이 바뀐다」) —
   Brainy 가 도는 동안 동작 · 대화 문서 저장(5초) · 결과 자료 · 태스크 자료가 계속 들어와도
   위를 읽는 대화 목록 · 펼친 칸 · 화면 스크롤 · 「진행」 탭 스크롤이 그대로, 맨 아래를 보던 때만 새 진행을 따라감 */
const LONG = i => "꾸민 긴 답 " + i + " — " + "읽을 내용 ".repeat(60) + "\n```report\n" + JSON.stringify({ say: "꾸민 답 " + i, done: [], review: [], next: "", decide: [] }) + "\n```";
const HIST = () => { const L = []; for (let i = 1; i <= 6; i++) { L.push({ role: "user", content: "꾸민 질문 " + i, at: iso(-3 * 3600e3 + i * 60e3) }); L.push({ role: "assistant", content: LONG(i), at: iso(-3 * 3600e3 + i * 60e3 + 30e3), done: iso(-3 * 3600e3 + i * 60e3 + 40e3), secs: 10, steps: [{ k: "읽기", w: "꾸민 노트.md", at: iso(-3 * 3600e3) }, { k: "쓰기", w: "꾸민 초안.md", at: iso(-3 * 3600e3) }], nsteps: 2 }); } return L; };
const POS = `(() => { const m = document.getElementById("wt-msgs"), s = document.getElementById("wt-side"); return { m: Math.round(m.scrollTop), mmax: m.scrollHeight - m.clientHeight, s: Math.round(s.scrollTop), y: Math.round(scrollY),
  open: [...m.querySelectorAll("details[open]")].length, down: !document.getElementById("wt-down").hidden, live: !!document.getElementById("wt-live") }; })()`;
await test(7, "진행 갱신 중 — 위를 읽는 대화 · 펼친 칸 · 화면 · 「진행」 탭 스크롤 그대로, 맨 아래면 따라감", async () => {
  await open(390, SEED({ at: iso(-3600e3), turns: HIST(), past: [] }));
  await ev(`localStorage.setItem("__ai_delay", "600000"), 1`);
  await ev(`(() => { const st = document.createElement("style"); st.textContent = "*{overflow-anchor:none!important}"; document.head.appendChild(st); return 1; })()`);   /* 아이폰 Safari 처럼 — 크롬의 스크롤 고정 없이 */
  await type("꾸민 일 진행해 줘");
  await ev(`document.getElementById("wt-form").requestSubmit(), 1`);
  await waitFor(`document.getElementById("wt-live")`, 5000, "작업 중 칸");
  await waitFor(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).some(k => k.indexOf("ai/") === 0)`, 6000, "보낸 요청");
  const rid = await ev(`Object.keys(JSON.parse(localStorage.getItem("__fakedb") || "{}")).filter(k => k.indexOf("ai/") === 0)[0].slice(3)`);
  let n = 0;
  const step = () => { n++; return { k: n % 2 ? "읽기" : "쓰기", w: "꾸민 파일 " + n + ".md", at: iso() }; };
  const steps = [];
  const tick = async () => {   /* 맥이 보내는 진행 · 대화 문서 저장 · 결과 자료 · 태스크 자료 — 실제로 도는 동안 들어오는 것 */
    steps.push(step());
    await remoteSet("ai_out/" + rid, { status: "쓰는 중", steps: steps.slice(), nsteps: steps.length, text: "", updatedAt: iso() });
    const cur = await db("pw.talk/k1"); await remoteSet("pw.talk/k1", Object.assign({}, cur, { at: iso() }));
    const m2 = JSON.parse(JSON.stringify(MEDIA)); m2.works[N1].push({ p: `4_Outputs/프로젝트 작업실/결과/${N1}/진행 ${n}.md`, n: "꾸민 결과 " + n, k: "md", at: iso(), t: "꾸민 " + n });
    await remoteSet("pw.data/media", m2);
    await remoteSet("pw.data/main", main(task1({ log: Array.from({ length: n }, (_, i) => "12/23 · 꾸민 진행 로그 " + (i + 1)) })));   /* 「진행」 탭 위쪽(최근 로그)이 늘어난다 */
    await sleep(1300);   /* 1초 시계도 한 번 돈다 */
  };
  for (let i = 0; i < 3; i++) await tick();   /* 진행 동작이 몇 개 쌓인 뒤 */
  /* ① 위를 읽는 중 — 앞 답의 「전체 글」을 펼치고 가운데쯤 */
  await ev(`(() => { const d = document.querySelectorAll("#wt-msgs details.wr-full")[2]; d.open = true; const m = document.getElementById("wt-msgs"); m.scrollTop = d.offsetTop - m.offsetTop - 20; return 1; })()`);
  await ev(`window.scrollTo(0, 30), 1`); await sleep(400);
  const a = await ev(POS);
  ok(a.open === 1 && a.m > 0 && a.m < a.mmax - 200, "준비 실패 " + JSON.stringify(a));
  for (let i = 0; i < 4; i++) await tick();
  const b = await ev(POS);
  console.log(`    위를 읽는 중: 대화 ${a.m} → ${b.m} · 화면 ${a.y} → ${b.y} · 펼친 칸 ${a.open} → ${b.open}`);
  ok(b.live, "작업 중 칸이 사라짐");
  ok(Math.abs(b.m - a.m) <= 2, `진행이 올 때마다 읽던 대화 자리가 움직임 ${a.m} → ${b.m}`);
  ok(b.open === 1, "진행이 오자 펼친 「전체 글」이 접힘");
  ok(Math.abs(b.y - a.y) <= 2, `화면 스크롤이 움직임 ${a.y} → ${b.y}`);
  ok(b.down, "위를 읽는 중 새 진행이 왔는데 「↓ 새 답」이 안 뜸");
  /* ② 맨 아래를 보던 중이면 새 진행을 따라감 */
  await ev(`(() => { const m = document.getElementById("wt-msgs"); m.scrollTop = m.scrollHeight; return 1; })()`); await sleep(200);
  for (let i = 0; i < 2; i++) await tick();
  const c = await ev(POS);
  ok(c.mmax - c.m <= 4, `맨 아래를 보던 중인데 새 진행을 안 따라감 ${JSON.stringify(c)}`);
  /* ③ 「진행」 탭 — 폰은 탭 글이 화면째 스크롤된다. 읽던 칸(보고서)의 화면 위치 그대로 */
  await ev(`document.querySelector('#wt [data-wt-tab="side"]').click(), 1`); await sleep(200);
  const READ = `(() => { const h = [...document.querySelectorAll("#wt-side h3")].find(x => x.textContent.indexOf("보고서") >= 0); return { top: Math.round(h.getBoundingClientRect().top), y: Math.round(scrollY) }; })()`;
  await ev(`(() => { const h = [...document.querySelectorAll("#wt-side h3")].find(x => x.textContent.indexOf("보고서") >= 0); window.scrollTo(0, scrollY + h.getBoundingClientRect().top - 200); return 1; })()`); await sleep(300);
  const d = await ev(READ);
  ok(d.y > 50, "「진행」 탭을 내릴 만큼 길지 않음 " + JSON.stringify(d));
  for (let i = 0; i < 3; i++) await tick();
  const e = await ev(READ);
  console.log(`    「진행」 탭 읽던 칸 화면 위치: ${d.top} → ${e.top} (화면 ${d.y} → ${e.y})`);
  ok(Math.abs(e.top - d.top) <= 2, `진행이 올 때마다 「진행」 탭에서 읽던 칸이 밀림 ${d.top} → ${e.top}`);
  await ev(`localStorage.removeItem("__ai_delay"), 1`);
  noErrors("진행 갱신");
});

/* 8 다른 앱 · 바깥 주소는 새 창 (2026-12-23 동욱 「앱에서 앱으로 전환안되나? 왜 내가 만든 웹앱안에서만 움직이지? 새창에서 폰으로는 그 앱으로 움직여서 일하고 싶은데」) —
   답 · 노트 속 주소는 누르는 링크(새 창) · 홈 등 다른 앱 링크는 새 창 · 작업실 안(#) 이동과 위 공통 이동 단추는 같은 창 · 쓰던 글은 그대로 · 완료 기준 단추 안엔 링크를 넣지 않음 */
await test(8, "다른 앱 · 바깥 주소는 새 창 — 작업실 안 이동은 그대로 · 쓰던 글 유지", async () => {
  for (const w of [390, 1280]) {
    const U = "https://example.com/guide?a=1&b=2";
    const t1 = task1({ next: "꾸민 다음 — 안내 " + U + " 를 본다.", crit: [{ box: 1, t: "꾸민 기준 " + U, done: false }] });
    const seed = SEED({ at: iso(), turns: [{ role: "user", content: "주소 알려 줘", at: iso(-60e3) }, { role: "assistant", content: "여기예요 " + U + ". 그리고 http://example.org/x)", at: iso(-30e3), done: iso(-20e3) }], past: [] });
    seed["pw.data/main"] = Object.assign(main(t1), { tasks: [t1, task2, { key: "k3", name: "가상 광고 과", project: "가상 프로젝트 가", status: "할일", ad: "w1-1", crit: [] }] });
    await open(w, seed);
    const L = await ev(`[...document.querySelectorAll("#wt-msgs .tx a")].map(x => ({ href: x.getAttribute("href"), t: x.target, rel: x.rel }))`);
    ok(L.length === 2 && L[0].href === U && L[0].t === "_blank" && /noopener/.test(L[0].rel), `${w} 답 속 주소가 새 창 링크가 아님 ${JSON.stringify(L)}`);
    ok(L[1].href === "http://example.org/x", `${w} 주소 끝 괄호 · 문장부호가 링크에 붙음 ${L[1].href}`);
    ok(await ev(`!document.querySelector("#wt [data-crit] a")`), `${w} 완료 기준 단추 안에 링크가 들어감(누르면 체크도 같이 바뀜)`);
    ok(await ev(`(() => { const a = [...document.querySelectorAll("#wt-book .pw-note a")].find(x => x.getAttribute("href") === ${JSON.stringify(U)}); return !!a && a.target === "_blank"; })()`), `${w} 노트 「다음 한 걸음」 속 주소가 새 창 링크가 아님`);
    /* 누를 때 정해진 창 — 실제로 열지 않고 그 순간의 target 만 본다 */
    await ev(`(() => { window.__clicks = []; window.__confirms = 0; window.confirm = () => (window.__confirms++, true);
      document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href]"); if (a) { window.__clicks.push({ href: a.getAttribute("href"), t: a.target, nav: !!a.closest("[data-anav-go], .anav") }); e.preventDefault(); } }); return 1; })()`);
    await type("쓰던 글 — 홈 가기 전");
    await ev(`document.querySelector('#tday-slot a.hl').click(), 1`);
    await ev(`document.querySelector('#tday-slot a.tday').click(), 1`);
    await ev(`document.querySelector('#wt-msgs .tx a').click(), 1`);
    await ev(`document.querySelector('.links a[href="../home/"]').click(), 1`);
    const home = await ev(`(() => { const b = document.querySelector('[data-anav-go="home"]'); if (!b) return "없음"; b.click(); return "눌림"; })()`);
    await ev(`document.querySelector('#wt .wt-head a.wt-k').click(), 1`);   /* 작업실 안 — 프로젝트 화면(#p/…) */
    const C = await ev(`window.__clicks`);
    const by = h => C.filter(c => c.href === h && !c.nav)[0] || {};
    ok(by("../home/#today/run").t === "_blank", `${w} 「홈에서 오늘 하루 보기」가 같은 창 ${JSON.stringify(C)}`);
    ok((C.find(c => c.href.indexOf("../home/#work/tasks/") === 0) || {}).t === "_blank", `${w} 「오늘에 담기」가 같은 창`);
    ok(by(U).t === "_blank", `${w} 답 속 바깥 주소가 같은 창`);
    ok(by("../home/").t === "_blank", `${w} 위 「← Brainy 홈」이 같은 창`);
    ok(home === "눌림" && C.some(c => c.nav) && C.filter(c => c.nav).every(c => c.t !== "_blank"), `${w} 위 공통 이동 ⌂ 가 없거나 새 창이 됨 ${home} ${JSON.stringify(C)}`);
    const inner = C.find(c => c.href.indexOf("#p/") === 0);
    ok(inner && inner.t !== "_blank", `${w} 작업실 안 이동(#p/…)이 새 창이 됨 ${JSON.stringify(inner)}`);
    ok(await ev(`window.__confirms`) === 0, `${w} 새 창인데 「쓰던 글」 확인 창이 뜸`);
    ok(await ev(`document.getElementById("wt-in").value`) === "쓰던 글 — 홈 가기 전" && (await ev(`location.hash`)).indexOf("#t/") === 0, `${w} 다른 앱 링크를 누른 뒤 작업실 · 쓰던 글이 바뀜`);
    /* 광고 실습 과 — 프로젝트 목록의 「광고 실습 →」도 새 창 */
    if (w === 1280) {
      await ev(`location.hash = "#today", 1`); await sleep(500);
      await ev(`(() => { document.querySelectorAll("details.pgroup").forEach(d => d.open = true); return 1; })()`); await sleep(200);
      const got = await ev(`(() => { const a = [...document.querySelectorAll("a.run-btn")].find(x => x.getAttribute("href").indexOf("../ad/#book/w1-1") === 0); if (!a) return "없음"; a.click(); return window.__clicks[window.__clicks.length - 1]; })()`);
      ok(got && got.t === "_blank", "광고 실습 과 링크가 새 창이 아님 " + JSON.stringify(got));
      ok((await ev(`location.hash`)) === "#today", "광고 실습 과를 누른 뒤 작업실 주소가 바뀜");
    }
    noErrors("새 창 " + w);
  }
});

console.log(`\n${results.filter(r => r[1] === "통과").length}/${results.length} 통과`);
chrome.close(); server.close();
process.exit(results.every(r => r[1] === "통과") ? 0 : 1);
