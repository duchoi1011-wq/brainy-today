#!/usr/bin/env node
/* 첫 연결이 늦거나 끊길 때 — 받침 shim.js 회귀 (2026-12-27 아이폰 T3 「데이터에 아직 연결되지 않았어요 · 0/0 · 기본 기록 칸을 불러오는 중」,
   로그인 화면도 ↻ 단추도 없이 멈춤). 원인: supabase-js 2.45 의 첫 로그인 알림이 인증 잠금 · 토큰 새로 받기 요청이 끝나야 와서, 둘 중 하나가 걸리면 start() 가 영영 안 불렸다.
   2판(같은 날 Codex 검수): 로그인 기록만 보고 사본을 보이던 것(peek) 없앰 — 개인 사본 · 쓰기는 라이브러리 세션으로 계정이 확인된 뒤에만, 사본엔 계정 표시.
   회복은 getSession 으로 실제로(첫 알림 늦음 · 자동 · online · 단추) · getSession 이 멈춰도 단추가 다시 켜짐 · 늦은 옛 읽기는 로그아웃 · 계정 바뀜 · 다른 시도 성공 뒤 안 씀.
   조립한 home/index.html 을 머리 없는 Chrome 으로 열고 서버만 가짜(tests/px/fake-supabase.js — "__auth" · "__getses" · "__latq" · "__owners" · "__authUser"). 바깥 연결 · 돈 드는 호출 없음.
   돌리기: python3 build.py && node tests/home/conn.mjs        (한 가지만: node tests/home/conn.mjs 3)
   1 첫 알림 유실 + 기록 + 사본 → 계정 확인 전엔 사본 안 보임 · 쓰기 막힘 → 3초 getSession 으로 회복 → 최신 · 구독 하나
   2 첫 알림 · getSession 둘 다 멈춤 + 기록 + 사본 → 사본 안 보임 · 「확인 중」 가림막에 운동 · 큰바위 바로 가기(가려지지 않음) → 「다시 연결」 · 「쪽 새로 열기」
     → 눌러도 getSession 이 멈추면 단추가 다시 켜짐 → getSession 돌아오면 단추로 열림
   3 첫 알림 멈춤 + 기록 없음 → 로그인 칸 · 늦은 「세션 없음」 알림 · getSession 응답 없음(13초)이 쓰던 칸을 지우지 않음
   4 세션 없이 첫 알림(망 오류 · 기록 남음) → 로그아웃 아님: 사본은 안 보이고 지우지도 않음 · 「다시 연결」 → online → getSession 으로 최신 · 구독 하나
   5 진짜 로그아웃(기록 없음) → 로그인 칸 · ↻ 숨김 / 쓰던 중 로그아웃 → 로그인 칸 · 사본 지움 · 늦게 온 통째 읽기 안 씀 · 쓰기 막힘
   6 주인 확인 실패(망) — 사본 없으면 「다시 연결」 단추 → 눌러 이어짐 · 구독 하나 / 사본 있으면 지난 화면(쓰기 막힘) → 자동으로 다시 이어짐
   7 홈 — 오늘 자료(snapshot/main) 없는 사본 + 통째 읽기 25초: 고리 「…」(0/0 아님) · 운동 · 큰바위 바로 가기 · 10초 「다시 연결」 단추 → 눌러도 다시 켜짐
   8 인증 잠금 · 요청 끝 시간(shim 의 authLock · authFetch 그대로) — 멈춘 잠금은 빼앗아 한 번만 실행 · 0 은 바로 실패(isAcquireTimeout) · /auth/v1/ 만 끊고 데이터 요청은 안 끊음 · createClient 에 넘김
   9 느린 망(통째 읽기 18초 · 늦은 응답은 보낼 때 값) — 16초에 다시 시도해도 앞 응답이 버려지지 않고 이어짐 · 이어진 뒤 온 옛 응답이 새 값을 덮지 않음 · 구독 한 번
  10 계정 바뀜 — 쪽을 새로 열고 앞 계정 사본은 안 보임 → 새 계정으로 최신 · 사본도 새 계정 표시 / 주인 아닌 계정 → 주인 칸 · 사본 안 보임
  11 첫 알림 유실 + getSession 첫 시도 망 오류 → online 에 바로 getSession 으로 회복(Codex 재현: online 뒤 13초까지 구독 0) */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED } from "./fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const SHIM = readFileSync(join(ROOT, "shim.js"), "utf8");
const ONLY = process.argv[2] || "", ONLYS = ONLY.split(",");
const SB_STORE = "sb-fwmkpwisgkvontzpasym-auth-token";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  if (p === "/__blank") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); s.end("<!doctype html><title>blank</title>"); return; }
  if (/^\/(auth|rest)\/v1\/hang$/.test(p)) return;   /* 응답이 영영 안 오는 요청 (8번) — 끊기는지만 본다 */
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
const P = await openPage(chrome.port);
const logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = function () { return true; };` });
await P.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

const ev = (x) => P.evaluate(x);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return Date.now() - t0; } catch (e) {} await sleep(80); }
  throw new Error("기다려도 안 됨: " + what);
}
async function clean() {
  await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(150);
  await ev(`localStorage.clear(), sessionStorage.clear(), indexedDB.deleteDatabase("brainy-cache"), true`); await sleep(150);
}
let nav = 0;   /* 같은 주소면 # 만 바뀌어 다시 열리지 않는다 — 물음표 값으로 매번 새로 연다 */
const open = async (hash = "#today/routine") => { await P.send("Page.navigate", { url: BASE + "/home/index.html?n=" + (++nav) + hash }); await sleep(100); };
/* 로그인 기록 흉내 — 실제 열쇠 이름 · 꼴(가짜 값). 받침은 있다/없다 · 계정 id 만 본다 */
const setStored = () => ev(`localStorage.setItem(${JSON.stringify(SB_STORE)}, JSON.stringify({ access_token: "fake", refresh_token: "fake-r", expires_at: 1, user: { id: "u1" } })), true`);
const setLS = (k, v) => ev(`localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)}), true`);
const gateOn = `(() => { const g = document.getElementById("gate"); return !!(g && !g.hidden); })()`;
const gateText = () => ev(`(() => { const g = document.getElementById("gate"); return g && !g.hidden ? g.textContent : ""; })()`);
const bsText = () => ev(`(() => { const b = document.getElementById("bsync"); return b && !b.hidden ? b.getAttribute("aria-label") || "" : ""; })()`);
const live = `(() => { const b = document.getElementById("bsync"); const g = document.getElementById("gate"); return b && !b.hidden && !/지난 화면/.test(b.getAttribute("aria-label") || "") && !(g && !g.hidden) && document.querySelector('#today-checks .ring'); })()`;
const ring = () => ev(`(document.querySelector('#today-checks .ring span') || {}).textContent || ""`);
const chans = () => ev(`window.__fakeChan ? window.__fakeChan.made - window.__fakeChan.removed : -1`);
const dbSig = () => ev(`JSON.stringify(Object.keys(window.__fakeDocs()).sort().map(k => [k, window.__fakeDocs()[k].updated_at]))`);
/* 한 번 정상으로 열어 지난 화면 사본(IndexedDB)을 만든다 — 사본 저장은 1.5초 미룸 */
async function warm() { await clean(); await open(); await waitFor(live, 12000, "정상 첫 연결"); await sleep(2300); }

const results = [];
async function test(no, name, fn) {
  if (ONLY && !ONLYS.includes(String(no))) return;
  const t0 = Date.now(); logs.length = 0;
  try { await fn(); const bad = logs.filter(l => !/Failed to load resource|ERR_|BlockedByClient/.test(l)); if (bad.length) throw new Error("콘솔 오류: " + bad.slice(0, 4).join(" / ")); results.push([no, "통과"]); console.log(`✓ ${no}. ${name} (${((Date.now() - t0) / 1000).toFixed(1)}초)`); }
  catch (e) { results.push([no, "실패"]); console.log(`✗ ${no}. ${name}\n   ${e.message}`); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };

/* 이 기기 사본(IndexedDB) — 없으면 null, 있으면 { uid(계정 표시 · 옛 꼴은 "") , n(문서 수) } */
const cacheTag = () => ev(`new Promise(r => { const q = indexedDB.open("brainy-cache", 1); q.onupgradeneeded = () => {}; q.onsuccess = () => { try { const g = q.result.transaction("kv").objectStore("kv").get("brainy-docs-v1"); g.onsuccess = () => { const v = g.result; r(!v ? null : v.v === 2 ? { uid: v.uid, n: Object.keys(v.docs || {}).length } : { uid: "", n: Object.keys(v).length }); }; g.onerror = () => r(null); } catch (e) { r(null); } }; q.onerror = () => r(null); })`);
const conn = () => ev(`window.BRAINY ? BRAINY.conn() : {}`);
/* 앱 쓰기 길(db.doc().set) — 막히면 오류 code */
const tryWrite = (p) => ev(`window.claude.use("db").then(db => db.doc(${JSON.stringify(p)}).set({ a: 1 })).then(() => "ok", e => e && e.code || String(e))`);
/* 가림막 안 바로 가기가 실제로 눌리는 자리인가 — 그 가운데 점의 맨 위 요소가 링크 자신 */
const quickOk = () => ev(`(() => { const hs = ["../pose/#go", "../bigrock/#a/d10"]; return hs.every(h => { const a = document.querySelector('#gate a[href="' + h + '"]'); if (!a) return false; const r = a.getBoundingClientRect(); if (r.width < 40 || r.height < 40 || r.bottom > innerHeight) return false; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === a || a.contains(e); }); })()`);

await test(1, "첫 알림 유실 + 기록 + 사본 → 확인 전 사본 안 보임 · 쓰기 막힘 → 3초 getSession 으로 회복 → 최신 · 구독 하나", async () => {
  await warm();
  await setLS("__auth", "hang"); await setLS("__getses", "ok"); await setStored();
  const before = await dbSig();
  await open(); await sleep(1500);
  const c = await conn();
  ok(!c.cached && !c.authed && !c.live, "계정 확인 전인데 사본 · 확인 상태: " + JSON.stringify(c));
  ok((await ev(`BRAINY.put("zz.test/a", { a: 1 }, null).then(() => "ok", e => e.code)`)) === "unavailable", "계정 확인 전 쓰기가 막히지 않음");
  ok((await dbSig()) === before, "계정 확인 전에 서버 자료가 바뀜");
  const ms = await waitFor(live, 8000, "getSession 으로 회복");
  ok(ms < 6500, "회복이 늦음 " + ms);
  ok((await ev(`window.__fakeGetSessionCalls`)) >= 1, "getSession 을 안 부름");
  await sleep(600);
  ok((await chans()) === 1, "실시간 구독 수 " + await chans());
});

await test(2, "알림 · getSession 둘 다 멈춤 + 기록 + 사본 → 사본 안 보임 · 바로 가기 보임 → 다시 연결 단추가 다시 켜짐 → 돌아오면 열림", async () => {
  await warm();
  await setLS("__auth", "hang"); await setLS("__getses", "hang"); await setStored();
  await open();
  await waitFor(gateOn + ` && /확인/.test(document.getElementById("gate").textContent)`, 5000, "확인 중 가림막");
  ok(!(await conn()).cached, "계정 확인 전인데 사본이 보임");
  ok(await quickOk(), "가림막 위 운동 · 큰바위 바로 가기가 없거나 가려짐");
  await waitFor(`document.getElementById("g-retry") && document.getElementById("g-reload")`, 12000, "13초 「다시 연결」 · 「쪽 새로 열기」");
  ok(/연결이 늦어요|응답이 없어요|인터넷/.test(await gateText()), "가림막 글: " + await gateText());
  ok(await quickOk(), "다시 연결 화면에서 바로 가기가 없거나 가려짐");
  await ev(`document.getElementById("g-retry").click(), true`);
  ok(await ev(`(() => { const b = document.getElementById("g-retry"); return !b || b.disabled; })()`), "누른 단추가 바로 꺼지지 않음");
  await waitFor(`(() => { const b = document.getElementById("g-retry"); return b && !b.disabled; })()`, 16000, "getSession 이 멈춰도 단추가 다시 켜짐");
  ok(!(await conn()).cached, "여전히 확인 전인데 사본이 보임");
  await setLS("__getses", "ok");
  await ev(`document.getElementById("g-retry").click(), true`);
  await waitFor(live, 8000, "단추로 열림");
  await sleep(600);
  ok((await chans()) === 1, "구독 수 " + await chans());
});

await test(3, "첫 알림 멈춤 + 기록 없음 → 로그인 칸 · 늦은 알림 · getSession 응답 없음이 쓰던 칸 안 지움", async () => {
  await clean(); await setLS("__auth", "hang");
  await open();
  const ms = await waitFor(`document.getElementById("g-form")`, 5000, "로그인 칸");
  ok(ms < 4800, "로그인 칸이 늦음 " + ms);
  await ev(`document.getElementById("g-em").value = "me@example.com", true`);
  await ev(`window.__fakeAuthFire("INITIAL_SESSION", false), true`); await sleep(300);
  ok((await ev(`document.getElementById("g-em").value`)) === "me@example.com", "쓰던 이메일이 지워짐");
  ok(!(await bsText()), "로그인 전 ↻ 이 보임");
  await sleep(10500);   /* 3초에 부른 getSession 이 10초 응답 없음으로 끝난 뒤 */
  ok((await ev(`document.getElementById("g-em") && document.getElementById("g-em").value`)) === "me@example.com", "getSession 응답 없음 뒤 로그인 칸이 바뀜");
});

await test(4, "세션 없이 첫 알림(망 오류 · 기록 남음) → 로그아웃 아님 · 사본 안 보이고 안 지움 → online → 최신 · 구독 하나", async () => {
  await warm();
  await setLS("__auth", "null"); await setLS("__net", "down"); await setStored();
  await open();
  await waitFor(`${gateOn} && document.getElementById("g-retry")`, 5000, "다시 연결 가림막");
  ok(!(await ev(`!!document.getElementById("g-form")`)), "로그인 칸이 뜸(로그아웃 취급)");
  ok(!(await conn()).cached, "계정 확인 전인데 사본이 보임");
  ok(await quickOk(), "바로 가기 없음 · 가려짐");
  const t = await cacheTag();
  ok(t && t.uid === "u1" && t.n > 0, "지난 화면 사본이 지워짐 · 계정 표시 없음: " + JSON.stringify(t));
  await setLS("__net", "up");
  await ev(`window.dispatchEvent(new Event("online")), true`);
  await waitFor(live, 6000, "인터넷 돌아온 뒤 최신");
  await sleep(600);
  ok((await chans()) === 1, "구독 수 " + await chans());
});

await test(5, "로그아웃 — 기록 없음이면 로그인 칸 · 쓰던 중 로그아웃이면 사본 지움 · 늦은 통째 읽기 안 씀 · 쓰기 막힘", async () => {
  await warm();
  await setLS("__auth", "out"); await ev(`localStorage.removeItem(${JSON.stringify(SB_STORE)}), true`);
  await open();
  await waitFor(`document.getElementById("g-form") && ${gateOn}`, 4000, "로그인 칸");
  ok(!(await bsText()), "↻ 이 보임");
  /* 쓰던 중 로그아웃 — 통째 다시 읽기(3초 걸림)를 보낸 뒤 로그아웃 */
  await warm();
  await setLS("__latq", JSON.stringify({ all: 3000 }));
  await ev(`BRAINY.reload(), true`); await sleep(300);
  await ev(`localStorage.removeItem(${JSON.stringify(SB_STORE)}), window.__fakeAuthFire("SIGNED_OUT", false), true`);
  await waitFor(`document.getElementById("g-form") && ${gateOn}`, 3000, "로그아웃 뒤 로그인 칸");
  await sleep(3500);   /* 늦은 통째 읽기 도착 + 사본 저장 1.5초 */
  const c = await conn();
  ok(!c.live && !c.cached && !c.authed, "로그아웃 뒤 늦은 읽기가 들어옴: " + JSON.stringify(c));
  ok(await ev(`window.claude.use("db").then(db => db.doc("snapshot/main").get()).then(s => !s.exists)`), "로그아웃 뒤 화면 사본에 앞 계정 문서가 남음");
  ok((await cacheTag()) === null, "로그아웃 뒤 이 기기 사본이 남음: " + JSON.stringify(await cacheTag()));
  ok((await tryWrite("zz.test/a")) === "unavailable", "로그아웃 뒤 쓰기가 막히지 않음");
  ok(await ev(`!window.__fakeDocs()["zz.test/a"]`), "로그아웃 뒤 서버에 써짐");
});

await test(6, "주인 확인 실패(망) → 다시 연결 단추 → 이어짐 · 사본 있으면 지난 화면(쓰기 막힘) → 자동으로 다시", async () => {
  await clean(); await setLS("__ownersDown", "1");
  await open();
  await waitFor(`document.getElementById("g-retry")`, 18000, "「다시 연결」 단추");
  ok(!/새로고침해 주세요/.test(await gateText()), "새로고침하라고만 함: " + await gateText());
  await ev(`localStorage.removeItem("__ownersDown"), true`);
  await ev(`document.getElementById("g-retry").click(), true`);
  await waitFor(live, 8000, "다시 연결 뒤 열림");
  ok((await chans()) === 1, "구독 수 " + await chans());
  /* 사본이 있으면 — 계정 확인 뒤 지난 화면 · 연결 안 됨(보기만) → 5초 뒤 자동으로 다시 */
  await sleep(2300);
  await setLS("__ownersDown", "1");
  await open();
  await waitFor(`/연결 안 됨/.test((document.getElementById("bsync") || {}).getAttribute("aria-label") || "")`, 18000, "지난 화면 · 연결 안 됨");
  ok(!(await ev(gateOn)), "사본이 있는데 가림막");
  const before = await dbSig();
  ok((await tryWrite("zz.test/a")) === "unavailable", "지난 화면인데 쓰기가 막히지 않음");
  ok((await dbSig()) === before, "지난 화면에서 서버에 써짐");
  await ev(`localStorage.removeItem("__ownersDown"), true`);
  await waitFor(live, 12000, "자동으로 다시 이어짐");
  await sleep(600);
  ok((await chans()) === 1, "구독 수 " + await chans());
});

await test(7, "홈 — 오늘 자료 없는 사본 + 통째 읽기 25초: 고리 「…」 · 운동 · 큰바위 바로 가기 · 「다시 연결」 단추가 다시 켜짐", async () => {
  await clean();
  await open(); await waitFor(live, 12000, "첫 연결");
  /* 오늘 자료(snapshot/main)가 없는 서버 → 그 사본(계정 u1 표시)을 만든 뒤 → 통째 읽기가 25초 걸리는 채로 다시 열기 */
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); delete d["snapshot/main"]; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await open(); await waitFor(live, 12000, "main 없이 연결"); await sleep(2300);
  await setLS("__latq", JSON.stringify({ all: 25000 }));
  await open();
  await waitFor(`!${gateOn} && /지난 화면/.test((document.getElementById("bsync") && !document.getElementById("bsync").hidden && document.getElementById("bsync").getAttribute("aria-label")) || "") && document.querySelector('#today-checks .ring')`, 5000, "지난 화면 루틴 칸");
  ok((await ring()) === "…", "고리: " + await ring());
  ok(await ev(`!!document.querySelector('#today-checks a[href="../pose/#go"]') && !!document.querySelector('#today-checks a[href="../bigrock/#a/d10"]')`), "운동 · 큰바위 바로 가기 없음");
  ok(await ev(`!/비었음|없음/.test([...document.querySelectorAll('#today-panes .tj-n')].map(x => x.textContent).join(" "))`), "탭 줄이 「비었음 · 없음」");
  await waitFor(`document.querySelector('[data-act="dbretry"]')`, 12000, "10초 「다시 연결」 단추");
  ok(!/새로고침해 주세요/.test(await ev(`document.querySelector('[data-act="dbretry"]').parentNode.textContent`)), "새로고침하라고만 함");
  await ev(`document.querySelector('[data-act="dbretry"]').click(), true`);
  ok(await ev(`document.querySelector('[data-act="dbretry"]').disabled`), "누른 단추가 꺼지지 않음");
  await waitFor(`(() => { const b = document.querySelector('[data-act="dbretry"]'); return !b || !b.disabled; })()`, 17000, "단추가 다시 켜짐(또는 이어져 사라짐)");
});

await test(8, "인증 잠금 빼앗기 · 요청 끝 시간 — shim 의 authLock · authFetch 그대로", async () => {
  ok(/createClient\(SB_URL, SB_KEY, \{ auth: \{[^}]*storageKey: SB_STORE, lock: authLock \}, global: \{ fetch: authFetch \} \}\)/.test(SHIM), "createClient 에 lock · fetch 를 안 넘김");
  const a = SHIM.indexOf("  function authLock("), b = SHIM.indexOf("  var sb = window.supabase");
  ok(a > 0 && b > a, "authLock · authFetch 를 못 찾음");
  const src = SHIM.slice(a, b).replace(/AUTH_FETCH_MS\b/g, "400").replace(/\bLOCK_WAIT\b/g, "600");
  await clean(); await P.send("Page.navigate", { url: BASE + "/__blank" }); await sleep(100);
  const r = await ev(`(async () => {
    ${src}
    const out = {};
    let release; navigator.locks.request("L", () => new Promise(r => { release = r; })).catch(() => {});   /* 멈춘 탭처럼 영영 쥠 */
    await new Promise(r => setTimeout(r, 50));
    let runs = 0; const t0 = Date.now();
    out.v = await authLock("L", -1, async () => { runs++; return "ran"; });
    out.ms = Date.now() - t0; out.runs = runs;
    navigator.locks.request("M", () => new Promise(() => {})).catch(() => {});
    await new Promise(r => setTimeout(r, 50));
    try { await authLock("M", 0, async () => "no"); out.zero = "ran"; } catch (e) { out.zero = e.isAcquireTimeout === true ? "timeout" : String(e); }
    out.free = await authLock("N", -1, async () => "free");
    const t1 = Date.now();
    try { await authFetch(location.origin + "/auth/v1/hang", { method: "POST" }); out.auth = "answered"; } catch (e) { out.auth = e.name; out.authMs = Date.now() - t1; }
    let restDone = false; authFetch(location.origin + "/rest/v1/hang").then(() => { restDone = "ok"; }, (e) => { restDone = e.name; });
    await new Promise(r => setTimeout(r, 900));
    out.rest = restDone;
    return out;
  })()`);
  ok(r.v === "ran" && r.runs === 1, "멈춘 잠금에서 한 번 실행 안 됨: " + JSON.stringify(r));
  ok(r.ms >= 550 && r.ms < 2500, "빼앗기 시간 " + r.ms);
  ok(r.zero === "timeout", "0 은 바로 isAcquireTimeout 이어야: " + r.zero);
  ok(r.free === "free", "빈 잠금");
  ok(r.auth === "AbortError" && r.authMs < 1500, "인증 요청이 안 끊김: " + JSON.stringify(r));
  ok(r.rest === false, "데이터 요청을 끊음: " + r.rest);
});


await test(9, "느린 망 — 다시 시도가 앞 응답을 버리지 않음 · 이어진 뒤 옛 응답이 새 값을 안 덮음 · 구독 한 번", async () => {
  await clean();
  await open(); await waitFor(live, 12000, "첫 연결");
  await ev(`(() => { const d = JSON.parse(localStorage.getItem("__fakedb")); d["marks/zztest"] = { data: { v: "old" }, updated_at: "2026-01-01T00:00:00.000000Z" }; localStorage.setItem("__fakedb", JSON.stringify(d)); return true; })()`);
  await open(); await waitFor(live, 12000, "시험 문서 넣고 연결"); await sleep(2300);
  await setLS("__latq", JSON.stringify({ all: 18000 })); await setLS("__snapStart", "1");
  await open();
  await waitFor(`/지난 화면/.test((document.getElementById("bsync") || {}).getAttribute("aria-label") || "")`, 5000, "지난 화면");
  await sleep(16200);
  await ev(`BRAINY.reconnect(), true`);   /* 16초 — 앞 시도(18초 걸림)가 아직인데 하나 더 */
  const ms = await waitFor(live, 6000, "앞 응답(18초)으로 이어짐");
  ok(ms < 4000, "앞 응답이 버려져 늦게 이어짐 " + ms);
  await ev(`window.__fakeRemoteSet("marks/zztest", { v: "new" }), true`); await sleep(300);
  const val = () => ev(`window.claude.use("db").then(db => db.doc("marks/zztest").get()).then(s => s.exists ? s.data().v : null)`);
  ok((await val()) === "new", "실시간 새 값이 안 들어옴");
  await sleep(17000);   /* 16초에 보낸 두 번째 시도(옛 값 "old")가 도착한 뒤 */
  ok((await val()) === "new", "이어진 뒤 온 옛 응답이 새 값을 덮음: " + await val());
  ok((await ev(`window.__fakeChan.made`)) === 1, "구독을 다시 만듦 " + await ev(`window.__fakeChan.made`));
});

await test(10, "계정 바뀜 — 쪽 새로 엶 · 앞 계정 사본 안 보임 → 새 계정 최신 · 새 계정 사본 / 주인 아니면 주인 칸", async () => {
  await warm();
  await setLS("__authUser", "u2"); await setLS("__owners", JSON.stringify(["u1", "u2"])); await setLS("__latq", JSON.stringify({ all: 3000 }));
  await ev(`window.__mark = 1, window.__fakeAuthFire("SIGNED_IN", true, "u2"), true`);
  await waitFor(`!window.__mark && document.readyState !== "loading" && ${gateOn}`, 5000, "쪽을 새로 열고 가림막");
  await sleep(800);
  const c = await conn();
  ok(c.authed && !c.cached && !c.live, "새 계정에 앞 계정 사본이 보임: " + JSON.stringify(c));
  ok(await quickOk(), "가림막 바로 가기 없음");
  await waitFor(live, 8000, "새 계정으로 최신");
  await sleep(2300);
  const t = await cacheTag();
  ok(t && t.uid === "u2", "사본 계정 표시: " + JSON.stringify(t));
  /* 주인 아닌 계정 — u2 사본이 있어도 안 보이고 주인 칸 */
  await setLS("__authUser", "u3"); await setLS("__latq", "{}");
  await open();
  await waitFor(`${gateOn} && /주인으로 등록되지/.test(document.getElementById("gate").textContent)`, 6000, "주인 칸");
  ok(!(await conn()).cached && !(await conn()).live, "주인 아닌 계정에 사본이 보임");
  ok((await cacheTag()) === null, "주인 아닌 계정인데 사본이 남음");
});


await test(11, "첫 알림 유실 + getSession 이 처음엔 망 오류 → 사본 안 보임 · 다시 연결 → online 즉시 getSession 으로 회복 · 구독 하나", async () => {
  await warm();
  await setLS("__auth", "hang"); await setLS("__getses", "down"); await setStored();
  await open();
  await waitFor(`${gateOn} && document.getElementById("g-retry")`, 6000, "3초 확인 실패 → 다시 연결");
  ok(!(await conn()).cached, "계정 확인 전인데 사본이 보임");
  await setLS("__getses", "ok");
  const t0 = Date.now();
  await ev(`window.dispatchEvent(new Event("online")), true`);
  await waitFor(live, 5000, "online 뒤 회복");
  ok(Date.now() - t0 < 3000, "online 뒤 회복이 늦음 " + (Date.now() - t0));
  await sleep(600);
  ok((await chans()) === 1, "구독 수 " + await chans());
});

await test(12, "옛 사본 — 주인 계정이어도 소유 표시 없는 자료는 화면에 넣지 않고 서버 응답을 기다림", async () => {
  await clean();
  await setLS("brainy-docs-v1", JSON.stringify({ "snapshot/main": { label: "legacy" } }));
  await setLS("__authUser", "u2"); await setLS("__owners", JSON.stringify(["u1", "u2"]));
  await setLS("__latq", JSON.stringify({ owners: 300, all: 2500 }));
  await open(); await waitFor("window.BRAINY && BRAINY.conn().authed", 4000, "세션 확인"); await sleep(750);
  ok(!(await conn()).cached && await ev(gateOn), "소유 표시 없는 자료가 열림");
  await waitFor(live, 6500, "본인 자료 도착"); await sleep(2100);
  ok((await cacheTag())?.uid === "u2", "현재 계정 사본으로 교체 안 됨");
});

await test(13, "첫 자료 요청이 모두 멎어도 기한 뒤 새로 연결 · 구독 하나", async () => {
  await clean();
  await setLS("__latq", JSON.stringify({ all: 90000 }));
  // 15초 경고와 60초 제한만 짧게 해서 재현한다.
  const {identifier} = await P.send("Page.addScriptToEvaluateOnNewDocument", {source: `
    const nativeTimer = window.setTimeout.bind(window);
    window.setTimeout = (f, ms, ...a) => nativeTimer(f, ms === 60000 ? 1800 : ms === 15000 ? 500 : ms, ...a);
    const now = Date.now; let offset = 0;
    window.forward = () => { offset += 16000; dispatchEvent(new Event("online")); };
    Date.now = () => now() + offset;
  `});
  try {
    await open();
    await waitFor('document.getElementById("g-retry")', 4000, "연결 재시도");
    await ev("forward(), true"); await sleep(130);
    await ev("forward(), true"); await sleep(130);
    await setLS("__latq", "{}"); await sleep(2150);
    await ev("forward(), true");
    await waitFor(live, 3200, "첫 읽기가 모두 멎은 뒤 새 읽기");
    ok((await chans()) === 1, "구독 하나");
  } finally { await P.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }); }
});

const failN = results.filter(r => r[1] !== "통과").length;
console.log(`\n${results.length - failN}/${results.length} 통과`);
P.close(); chrome.close(); server.close();
process.exit(failN ? 1 : 0);
