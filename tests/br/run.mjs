#!/usr/bin/env node
/* 큰바위 훈련기 회귀 확인 — 실제로 조립한 앱(bigrock/index.html)을 머리 없는 Chrome 으로 연다.
   서버(Supabase)와 맥 AI 만 가짜(tests/px/fake-supabase.js)로 바꾸고, 앱 · 받침 shim.js 는 그대로 돈다
   (shim 의 write → notify → onSnapshot 이 같은 호출 안에서 바로 도는 것까지 실제 그대로).
   바깥 연결 없음 · 돈 드는 호출 없음 · 훈련 내용은 꾸민 글(볼트 내용 아님).
   돌리기: python3 build.py && node tests/br/run.mjs        (한 가지만: node tests/br/run.mjs 3)
   1 기기 줄(br.queue) 재진입 · 2 같은 경로 직렬화 · 최신 값 · 3 쓰기 실패 → 재연결 · 4 보내는 중 화면 닫기
   5 피드백 형식 틀림({}) · 6 다시 답 형식 틀림 · 7 다시 붙기 형식 틀림 · 8 다시 붙기 멈춤 → 글 복원 · 9 요청 번호 없이 기다림
   10 지우기 실패 · 11 안 올라간 기록 있으면 지우기 막음 · 12 주소로 연습 시작 — 하나만 생김(실제 받침 동기 알림 되풀이, 2026-12-14 라이브에서 543개) */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const NOW = Date.now(), iso = (ms = 0) => new Date(NOW + ms).toISOString();

const DATA = { version: "t1", updatedAt: iso(), coach: { version: "c1", rules: ["시험용 규칙"], recheck: ["시험용 확인"] },
  skills: [{ key: "k1", name: "시험 기술", short: "짧은 설명", why: "이유", minutes: 5, criteria: ["기준 하나"],
    learn: [{ id: "l1", situ: "시험 상황 하나", principle: "원리", hint: "힌트", example: { situ: "예 상황", say: "예 말", why: "예 이유" } }],
    check: [{ id: "c1", situ: "확인 상황" }], real: ["행동 가", "행동 나"] }] };
const sess = (id, o = {}) => Object.assign({ id, skill: "k1", mode: "learn", item: "l1", situ: "시험 상황 하나", step: "attempt", help: [], startedAt: iso(-60000), updatedAt: iso(-60000), ver: "t1", crit: "c1" }, o);
const GOOD_FB = JSON.stringify({ quote: "q", observe: "관찰 글", works: "", change: "바꿀 것", alts: ["대안 하나"], retry: "다시 해 봐요", limit: "한계", basis: "기준 하나" });
const GOOD_RC = JSON.stringify({ changed: "바뀐 점", more: "", next: "다음" });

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
/* 맥 AI 흉내: 피드백 · 다시 답 확인 각각 localStorage __br_fb · __br_rc 글을 답한다(없으면 맞는 JSON) */
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}");
  window.confirm = function () { return true; };
  window.__AI_REPLY = function (req) { var k = /다시 쓴 답 확인/.test(req.input) ? "rc" : "fb", v = localStorage.getItem("__br_" + k); return v != null ? v : (k === "rc" ? ${JSON.stringify(GOOD_RC)} : ${JSON.stringify(GOOD_FB)}); };` });

const ev = x => Promise.race([P.evaluate(x), sleep(15000).then(() => { throw new Error("페이지가 15초 넘게 멈춤(무한 반복?)"); })]);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
/* 새로 시작: 이 탭 저장소를 비우고 서버(가짜) 처음 값 · 이 기기 값 · 시험 설정을 넣은 뒤 연다 */
async function fresh({ seed = {}, local = {}, hash = "#today" } = {}) {
  await P.send("Page.navigate", { url: BASE + "/bigrock/version.txt" }); await sleep(150);
  const all = Object.assign({ "br.data/main": DATA }, seed);
  await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(all))});
    Object.entries(${JSON.stringify(local)}).forEach(([k, v]) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v))); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + "/bigrock/index.html" + hash });
  await waitFor(`typeof LIVE !== "undefined" && LIVE.sess && LIVE.real && D`, 10000, "앱 · 서버 기록 읽힘");
}
const server_ = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const queue_ = () => ev(`JSON.parse(localStorage.getItem("br.queue") || "{}")`);
const upserts = p => ev(`window.__FAKELOG.filter(x => x[0] === "upsert" && x[1] === ${JSON.stringify(p)}).length`);
const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const toastText = () => ev(`document.getElementById("toast").textContent`);
const noErrors = () => { const bad = logs.filter(l => !/favicon|fonts|BlockedByClient|net::ERR/.test(l)); ok(!bad.length, "콘솔 오류: " + bad.slice(0, 3).join(" / ")); };
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && !ONLY.split(",").includes(String(no))) return;
  try { await fn(); results.push([no, name, "통과"]); console.log(`✓ ${no} ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message]); console.log(`✗ ${no} ${name}\n    ${e.message}`); }
}

await test(1, "기기 줄에 여럿 있을 때 연결되면 재진입 없이 한 번씩 올라감", async () => {
  const q = { "br.sess/q1": sess("q1", { first: { text: "하나", at: iso() } }), "br.sess/q2": sess("q2"), "br.real/r1": { id: "r1", skill: "k1", text: "행동", status: "planned", at: iso() }, "br.log/ps-q9": { kind: "practice", at: iso(), status: "올림" } };
  await fresh({ local: { "br.queue": q } });
  await waitFor(`Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).length === 0`, 6000, "기기 줄 비워짐");
  for (const p of Object.keys(q)) { ok(await server_(p), p + " 서버에 없음"); const n = await upserts(p); ok(n <= 2, `${p} 를 ${n}번 보냄(재진입)`); }
  ok(!(await ev(`!document.getElementById("qbar").hidden`)), "경고 줄이 남음");
  noErrors();
});

await test(2, "같은 경로를 빨리 여러 번 저장 — 하나씩 차례로 · 서버엔 마지막 값", async () => {
  await fresh({ seed: { "br.sess/a1": sess("a1") } });
  await ev(`localStorage.setItem("__lat", "400"); true`);
  await ev(`(() => { for (let i = 1; i <= 5; i++) { const s = Object.assign({}, SESS.a1, { n: i }); saveSess(s); } return true; })()`);
  ok((await queue_())["br.sess/a1"]?.n === 5, "보내는 동안 기기 줄에 마지막 값이 없음");
  ok((await ev(`SESS.a1.n`)) === 5, "화면 값이 마지막이 아님");
  await waitFor(`!Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).length`, 8000, "다 올라감");
  ok((await server_("br.sess/a1")).n === 5, "서버 값이 마지막(5)이 아님: " + (await server_("br.sess/a1")).n);
  const n = await upserts("br.sess/a1"); ok(n <= 3, `5번 저장에 ${n}번 보냄 — 겹쳐 보냄`);
  await ev(`localStorage.removeItem("__lat"); true`);
  noErrors();
});

await test(3, "쓰기 실패 → 기기에 남고 경고 → 연결되면 올라감", async () => {
  await fresh({ seed: { "br.sess/b1": sess("b1") } });
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "br.sess/" })); saveSess(Object.assign({}, SESS.b1, { mark: "x" })); true`);
  await waitFor(`!document.getElementById("qbar").hidden`, 4000, "경고 줄");
  ok((await queue_())["br.sess/b1"]?.mark === "x", "실패한 값이 기기 줄에 없음");
  await ev(`saveSess(Object.assign({}, SESS.b1, { mark: "y" })); true`);
  await sleep(300);
  await ev(`localStorage.removeItem("__fail"); window.dispatchEvent(new Event("online")); true`);
  await waitFor(`!Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).length`, 5000, "다시 올라감");
  ok((await server_("br.sess/b1")).mark === "y", "서버에 최신 값(y)이 아님");
  await waitFor(`document.getElementById("qbar").hidden`, 3000, "경고 줄 사라짐");
  noErrors();
});

await test(4, "보내는 중에 화면을 닫아도 내용이 남아 다음에 올라감", async () => {
  await fresh({ seed: { "br.sess/c1": sess("c1") } });
  await ev(`localStorage.setItem("__lat", "3000"); saveSess(Object.assign({}, SESS.c1, { first: { text: "닫기 전 답", at: new Date().toISOString() } })); true`);
  await sleep(200);
  await ev(`localStorage.removeItem("__lat"); true`);
  await P.send("Page.reload", {}); await sleep(300);
  await waitFor(`typeof LIVE !== "undefined" && LIVE.sess`, 8000);
  await waitFor(`!Object.keys(JSON.parse(localStorage.getItem("br.queue") || "{}")).length`, 6000, "다시 올라감");
  ok((await server_("br.sess/c1")).first?.text === "닫기 전 답", "닫기 전 답이 서버에 없음");
  noErrors();
});

await test(5, "피드백 답이 {} 여도 멈춰 있지 않고 오류 · 다시 보내기로 고침", async () => {
  await fresh({ seed: { "br.sess/d1": sess("d1") }, local: { "__br_fb": "{}", "__ai_delay": "100" }, hash: "#practice/k1/s/d1" });
  await waitFor(`document.getElementById("a-first")`);
  await ev(`document.getElementById("a-first").value = "내 첫 답"; true`);
  await click("[data-sendfb]");
  await waitFor(`document.querySelector(".err [data-sendfb]")`, 6000, "오류 · 다시 보내기");
  ok(!(await ev(`!!RUN.d1`)), "RUN 이 남음");
  ok((await ev(`SESS.d1.first.text`)) === "내 첫 답", "첫 답이 사라짐");
  await ev(`localStorage.removeItem("__br_fb"); true`);
  await click(".err [data-sendfb]");
  await waitFor(`SESS.d1.step === "feedback" && document.querySelector(".fb")`, 6000, "피드백 카드");
  ok(!(await ev(`!!RUN.d1`)), "RUN 이 남음(성공 뒤)");
});

await test(6, "다시 답 확인이 형식 틀려도 오류 · 다시 보내기", async () => {
  const fb = JSON.parse(GOOD_FB);
  await fresh({ seed: { "br.sess/e1": sess("e1", { step: "retry", first: { text: "첫", at: iso() }, fb }) }, local: { "__br_rc": "{\"x\":1}", "__ai_delay": "100" }, hash: "#practice/k1/s/e1" });
  await waitFor(`document.getElementById("a-retry")`);
  await ev(`document.getElementById("a-retry").value = "다시 쓴 답"; true`);
  await click("[data-sendrc]");
  await waitFor(`document.querySelector(".err [data-sendrc-again]")`, 6000, "오류 · 다시 보내기");
  ok(!(await ev(`!!RUN.e1`)), "RUN 이 남음");
  await ev(`localStorage.removeItem("__br_rc"); true`);
  await click(".err [data-sendrc-again]");
  await waitFor(`(SESS.e1.retries || []).slice(-1)[0]?.rc?.changed === "바뀐 점"`, 6000, "바뀐 점");
});

await test(7, "다시 붙기(BR_RESUME) 답이 {} 여도 오류로 끝남", async () => {
  await fresh({ seed: { "br.sess/f1": sess("f1", { step: "wait", first: { text: "첫", at: iso() }, fbAt: iso(-5000), fbRid: "ridf1" }), "ai/ridf1": { status: "끝" }, "ai_out/ridf1": { status: "끝", text: "{}" } }, hash: "#practice/k1/s/f1" });
  await waitFor(`document.querySelector(".err [data-sendfb]")`, 6000, "오류 · 다시 보내기");
  ok(!(await ev(`!!RUN.f1`)), "RUN 이 남음");
});

await test(8, "다시 붙은 확인을 멈추면 다시 쓴 답이 글칸으로 돌아옴", async () => {
  const fb = JSON.parse(GOOD_FB);
  await fresh({ seed: { "br.sess/g1": sess("g1", { step: "recheck", first: { text: "첫", at: iso() }, fb, retries: [{ text: "멈출 다시 답", at: iso(-3000), rcAt: iso(-3000) }], rcRid: "ridg1" }), "ai/ridg1": { status: "받음" } }, hash: "#practice/k1/s/g1" });
  await waitFor(`RUN.g1`, 6000, "다시 붙음");
  await click("[data-stoprc]");
  await waitFor(`SESS.g1.step === "retry" && document.getElementById("a-retry")`, 6000, "다시 쓰기 단계");
  ok((await ev(`document.getElementById("a-retry").value`)) === "멈출 다시 답", "글칸에 다시 답이 없음: " + await ev(`document.getElementById("a-retry").value`));
  ok(!(await ev(`!!RUN.g1`)), "RUN 이 남음");
});

await test(9, "요청 번호 없이 기다림으로 남은 연습 — 오래되면 바로, 갓 보낸 건 조금 뒤 다시 보내기", async () => {
  await fresh({ seed: { "br.sess/h1": sess("h1", { step: "wait", first: { text: "첫", at: iso() }, fbAt: iso(-120000) }), "br.sess/h2": sess("h2", { step: "wait", first: { text: "둘", at: iso() }, fbAt: new Date().toISOString() }) }, hash: "#practice/k1/s/h1" });
  await waitFor(`SESS.h1.fbErr && document.querySelector(".err [data-sendfb]")`, 5000, "오래된 것 오류");
  await waitFor(`SESS.h2.fbErr`, 40000, "갓 보낸 것도 조금 뒤 오류");
});

await test(10, "지우기 일부 실패 — 정확히 알리고 실패분은 남김", async () => {
  await fresh({ seed: { "br.sess/i1": sess("i1", { step: "done" }), "br.real/j1": { id: "j1", skill: "k1", text: "행동", status: "planned", at: iso() } }, hash: "#settings" });
  await ev(`localStorage.setItem("__fail", JSON.stringify({ delete: "br.real/" })); true`);
  await click("[data-wipe]");
  await waitFor(`/못 지웠/.test(document.getElementById("toast").textContent)`, 5000, "실패 안내");
  const t = await toastText(); ok(/1개/.test(t), "개수 안내가 틀림: " + t);
  ok(await server_("br.real/j1"), "실패한 것이 서버에서 사라짐");
  ok(!(await server_("br.sess/i1")), "지운 것이 남음");
  ok(await ev(`!!REAL.j1`), "실패한 것이 화면에서 사라짐");
  await ev(`localStorage.removeItem("__fail"); true`);
  await sleep(1500); await ev(`render(); true`);
  ok(await ev(`!!REAL.j1`), "다시 그려도 실패한 것이 있어야 함");
});

await test(11, "안 올라간 기록 · 작업 중이면 지우기를 막음", async () => {
  await fresh({ seed: { "br.sess/k1s": sess("k1s", { step: "done" }) }, hash: "#settings" });
  await ev(`localStorage.setItem("__fail", JSON.stringify({ upsert: "br.sess/" })); saveSess(Object.assign({}, SESS.k1s, { z: 1 })); true`);
  await sleep(300);
  await click("[data-wipe]"); await sleep(500);
  ok(/올라간 뒤|못 올린/.test(await toastText()), "막는 안내가 없음: " + await toastText());
  ok(await server_("br.sess/k1s"), "안 올라간 기록이 있는데 지워짐");
  ok((await queue_())["br.sess/k1s"], "기기 줄이 지워짐");
});

await test(12, "주소로 연습 시작 — 서버 저장이 바로 다시 그려도 연습은 하나만 생김", async () => {
  await fresh();
  await ev(`location.hash = "#practice/k1/learn"; true`);
  await waitFor(`/\\/s\\//.test(location.hash)`, 6000, "연습 주소로 바뀜");
  await sleep(800);
  const n = await ev(`Object.keys(window.__fakeDocs()).filter(k => k.indexOf("br.sess/") === 0).length`);
  ok(n === 1, `연습이 ${n}개 생김(하나여야 함)`);
  ok(await ev(`Object.keys(SESS).length === 1`), "화면의 연습 수가 하나가 아님");
  ok(await ev(`/내 차례/.test(document.getElementById("view").textContent)`), "연습 화면(예시 → 내 차례)이 안 보임");
  ok(!(await ev(`!document.getElementById("qbar").hidden`)), "경고 줄이 뜸");
  noErrors();
});

P.close(); chrome.close(); server.close();
const bad = results.filter(r => !r[2].startsWith("통과"));
console.log(`\n${results.length - bad.length}/${results.length} 통과`);
process.exit(bad.length ? 1 : 0);
