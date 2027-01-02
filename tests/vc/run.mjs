#!/usr/bin/env node
/* 보컬 코치 회귀 확인 — ① 재기 · 곡 모양(node, analyze.mjs) ② 실제로 조립한 앱(vocal/index.html)을 머리 없는 Chrome 으로 연다.
   서버(Supabase) · 맥 AI 만 가짜(tests/px/fake-supabase.js). 마이크도 가짜 — 앱의 AudioContext 안에 MediaStreamDestination 을 만들어
   getUserMedia 대신 주고, 앱이 내는 「vc:schedule」(부를 음의 시계 시각)에 맞춰 꾸민 목소리(배음 있는 소리)를 부른다. 「vc:calib」엔 손뼉.
   곡은 꾸민 「연습곡 1」(src/vc-sample.js)뿐 — 실제 노래 자료는 쓰지 않는다. 바깥 연결 없음(pitchy · pdf.js 는 처음 한 번 받아 임시 폴더에 두고 거기서 준다).
   돌리기: python3 build.py && node tests/vc/run.mjs        (화면 시험 하나만: node tests/vc/run.mjs 3 · 재기만: node tests/vc/analyze.mjs)
   1 예시 곡 넣기 · 서버 저장 · 마디 지도   2 지연 맞추기(손뼉) → vc.pref   3 소절 부르기: 앞 여유의 틀린 음은 판정 밖 · +85¢ 음정 벗어남 · Claude 피드백(근거 · 바꿀 한 가지 · 한계)
   4 다시 부르기(맞게) → 바꿀 곳 없음 → 맥 안 부름(규칙 29) · 기록 비교   5 소리 없음 → 점수 안 만듦   6 악보 사진 → 초안 → 헷갈린 음 확인 · MR 올리기 · 1마디 자리 자동 짐작
   7 피드백 실패 → 다시 보내기 · 한도   8 화면 390 · 1280 · 밝게 · 어둡게 — 가로 넘침 · 누를 곳 44px · 잘림
   10 내 피드백 기준: 처음 카드 → 설정(끊겨 들림 · 꼭/보통 · 직접 적기) → 끊어 부르기 → 「내 기준」 ✕ · 포인트 · Claude 요청 · 바꿀 한 가지 · 마디 창 · 오늘 연습
   11 소절 덮어쓰기(「일부러 끊어 불러요」) → 그 소절은 안 걸림 · 맥 안 부름 · 곡 전체 끄기
   저장 확인은 모두 가짜 서버에 실제로 들어간 뒤를 기다린다(잠깐 쉬고 읽지 않음 — 쉬는 시간보다 저장이 늦으면 가끔 실패했음).
   12 폰 화면 다듬기: 부르기 = 노래방 가사 한 줄(32px↑ · 음절 색) · 음정 길 300 안팎 · 「바꿀 한 가지」가 시작 단추 위 · 알림은 포인트가 올 때만 ·
      일하는 화면 머리말 130px 안(뒤로 하나) · 판정 아래 「바꿔 듣기」 한 줄 80px 안 · 원곡 칸(없음 → 안내 → 넣기) · 곡 넣기 원곡 칸 열림 · 320 폭
   16 녹음 기록 · 내 음정 그래프: 판정 직후 선 · 틀린 음 표시 · 누르면 설명 · 그 음 다시 듣기 · 앞뒤 구간 · 재생 따라가기 · ★(다시 열어도) · 거르기 · 채점 단계 · 가짜 선 없음 · 320
   15 메트로놈: 기본 꺼짐 · 켜기 기억 · 악보 음 미리듣기 박(첫 박 강조) · 0.5배 · 중간 탐색 · 정지 뒤 잔여 없음 · 녹음 박(카운트인 · 앞 여유 안 겹침) · 녹음 중 끄기/켜기 · 320 넘침
   VC_HABIT_SHOTS=폴더 → 10 이 내 기준 화면(처음 카드 · 설정 · 판정 · 마디 창 · 오늘 연습)을 390 밝게 찍는다. VC_FIX_SHOTS=폴더 → 12 가 부르기 · 판정 · 악보 확인 · 곡 넣기를 찍는다. */
import http from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { run as runAnalyze } from "./analyze.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const ONLY = process.argv[2] || "";
const SHOTS = process.env.VC_SHOTS || "", HSHOTS = process.env.VC_HABIT_SHOTS || "", FSHOTS = process.env.VC_FIX_SHOTS || "";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain", ".wav": "audio/wav" };

/* ① 재기 */
if (!ONLY || ONLY === "a") {
  const r = await runAnalyze();
  r.fails.forEach(f => console.log("✗ 재기 " + f));
  console.log(`${r.fail ? "✗" : "✓"} 재기 · 곡 모양: ${r.pass} 통과 · ${r.fail} 실패`);
  if (ONLY === "a") process.exit(r.fail ? 1 : 0);
  if (r.fail) process.exitCode = 1;
}

/* 바깥 파일(jsDelivr 고정판) — 처음 한 번 받아 둔다 */
const CDN_DIR = process.env.VC_CDN_DIR || join(tmpdir(), "vc-cdn-cache");
const CDN = { "https://cdn.jsdelivr.net/npm/pitchy@4.1.0/+esm": "pitchy.mjs", "https://cdn.jsdelivr.net/npm/fft.js@4.0.4/+esm": "fft.mjs",
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs": "pdf.min.mjs", "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs": "pdf.worker.min.mjs" };
mkdirSync(CDN_DIR, { recursive: true });
for (const [u, f] of Object.entries(CDN)) if (!existsSync(join(CDN_DIR, f))) { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); writeFileSync(join(CDN_DIR, f), Buffer.from(await r.arrayBuffer())); }

/* 시험용 MR — 1초 조용히 뒤 ♩=90 딸깍 + 낮은 소리(꾸민 것). 1마디 자리 자동 짐작이 1.0초 가까이 나와야 한다 */
function mrWav(sec = 12){
  const sr = 16000, n = sr * sec, x = new Int16Array(n);
  for (let b = 0; b < 16; b++) { const t0 = 1 + b * 60 / 90; for (let k = 0; k < sr * 0.08; k++) { const i = Math.floor(t0 * sr) + k; if (i < n) x[i] += Math.round(9000 * Math.sin(2 * Math.PI * (b % 4 ? 220 : 330) * k / sr) * (1 - k / (sr * 0.08))); } }
  const buf = Buffer.alloc(44 + n * 2); buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8); buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) buf.writeInt16LE(x[i], 44 + i * 2);
  const f = join(CDN_DIR, "vc-test-mr.wav"); writeFileSync(f, buf); return f;
}

const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch({ width: 390, height: 844, args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--mute-audio"] });
const P = await openPage(chrome.port);
let logs = [];
P.on("Runtime.consoleAPICalled", e => { if (e.type === "error") logs.push(e.args.map(a => a.value || a.description || "").join(" ")); });
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Page.javascriptDialogOpening", () => P.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url, hit = CDN[u];
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (hit) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }, { name: "access-control-allow-origin", value: "*" }], body: readFileSync(join(CDN_DIR, hit)).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable"); await P.send("DOM.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
/* 가짜 마이크 · 가짜 맥 AI */
const SAMPLE_DRAFT = { title: "연습곡 1", bpm: 90, ts: [4, 4], key: 0, measures: [{ n: 1, sing: false, box: [1, 0.05, 0.1, 0.3, 0.2], notes: [] }, { n: 2, box: [1, 0.3, 0.1, 0.55, 0.2], notes: [{ midi: 60, beat: 0, dur: 1, lyric: "하", conf: 0.4 }, { midi: 62, beat: 1, dur: 1, lyric: "늘" }, { midi: 64, beat: 2, dur: 2, lyric: "에" }] }, { n: 3, box: [1, 0.55, 0.1, 0.8, 0.2], notes: [{ midi: 65, beat: 0, dur: 1, lyric: "톡", marks: ["stacc"] }, { midi: 67, beat: 1, dur: 3, lyric: "별" }] }], unsure: [{ n: 3, i: 1, why: "흐림" }] };
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = JSON.parse(localStorage.getItem("__seed") || "{}");
  window.confirm = function () { return true; };
  window.__REQS = [];
  window.__AI_REPLY = function (req) { window.__REQS.push(req); var inp = String(req.input || ""); var o = localStorage.getItem("__ai_out"); if (o != null) return o;
    if (/악보 읽기/.test(inp)) return ${JSON.stringify(JSON.stringify(SAMPLE_DRAFT))};
    var m = (inp.match(/- 자리 (\\d+) \\([^)]*\\) \\d+점 (warn|bad)/) || [])[1] || 0;
    var hb = inp.match(/^- \\[(\\w+)\\] 「([^」]+)」 꼭 [^\\n]*(✕ 안 됨|! 거의)[^\\n]*/m);
    if (hb) { var hp = +((hb[0].match(/자리 (\\d+)/) || [])[1] || m || 0);
      return JSON.stringify({ headline: "내 기준 「" + hb[2] + "」이 안 됐어요", evidence: [{ m: hp, what: "음 사이", val: "끊김", goal: "이어서" }], works: "", change: { m: hp, text: "시험 피드백 — 음 사이를 이어 불러요", habit: hb[1] }, hope: "다음엔 끊김 0번", limit: "숫자만 봄" }); }
    return JSON.stringify({ headline: "한 마디가 높게 떴어요", evidence: [{ m: +m, what: "‘크’ 음정", val: "+85¢", goal: "±30¢ 안" }], works: "", change: { m: +m, text: "시험 피드백 — 높은 음 앞에서 턱을 내리기" }, hope: "다음엔 ±30¢ 안", limit: "숫자만 봄" }); };
  (function () {
    var md = navigator.mediaDevices || (navigator.mediaDevices = {});
    md.getUserMedia = function () { var c = window.VA.ctx(); if (!window.__MIC || !window.__MIC.stream.active) window.__MIC = c.createMediaStreamDestination(); return Promise.resolve(window.__MIC.stream); };
    function voice(at, dur, midi, cents, gain) { var c = window.VA.ctx(), f = 440 * Math.pow(2, (midi - 69 + cents / 100) / 12), g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.22 * gain, at + 0.02); g.gain.setValueAtTime(0.22 * gain, at + Math.max(0.03, dur - 0.03)); g.gain.linearRampToValueAtTime(0, at + dur); g.connect(window.__MIC);
      [1, 0.5, 0.25, 0.12].forEach(function (a, h) { var o = c.createOscillator(), k = c.createGain(); o.frequency.value = f * (h + 1); k.gain.value = a; o.connect(k); k.connect(g); o.start(at); o.stop(at + dur + 0.05); }); }
    window.addEventListener("vc:schedule", function (e) { var plan = JSON.parse(localStorage.getItem("__sing") || "{}"), d = e.detail;
      d.notes.forEach(function (n) { if (plan.silent) return; var pre = (n.at - d.T) * 1000 < -1, isSt = (n.marks || []).indexOf("stacc") >= 0;
        var cents = pre ? (plan.pre || 0) : ((plan.cents || {})[n.pos] || 0); var keep = isSt ? (plan.longStacc ? 0.9 : 0.4) : (plan.keep || 0.85);
        voice(n.at + ((plan.late || {})[n.pos] || 0) / 1000, n.dur * keep, n.midi, cents, pre ? 1 : (plan.gain || {})[n.pos] || 1); }); });
    window.addEventListener("vc:calib", function (e) { e.detail.clicks.forEach(function (at) { var c = window.VA.ctx(), b = c.createBuffer(1, 800, c.sampleRate), x = b.getChannelData(0); for (var i = 0; i < 800; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / 150); var s = c.createBufferSource(); s.buffer = b; s.connect(window.__MIC || (window.__MIC = c.createMediaStreamDestination())); s.start(at); }); });
  })();` });

const ev = x => Promise.race([P.evaluate(x), sleep(30000).then(() => { throw new Error("페이지가 30초 넘게 멈춤"); })]);
async function waitFor(expr, ms = 8000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(150); }
  throw new Error("기다려도 안 됨: " + what);
}
async function fresh({ seed = {}, local = {}, hash = "#today" } = {}) {
  await P.send("Page.navigate", { url: BASE + "/vocal/version.txt" }); await sleep(150);
  await ev(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase("brainy-cache"); indexedDB.deleteDatabase("vocal-coach"); localStorage.setItem("__seed", ${JSON.stringify(JSON.stringify(seed))});
    Object.entries(${JSON.stringify(local)}).forEach(([k, v]) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v))); true`);
  logs = [];
  await P.send("Page.navigate", { url: BASE + "/vocal/index.html" + hash });
  await waitFor(`typeof LIVE !== "undefined" && LIVE.song && LIVE.take && LIVE.pref`, 10000, "앱 · 서버 기록 읽힘");
}
const nav = async h => { await ev(`location.hash = ${JSON.stringify(h)}; true`); await sleep(250); };
const server_ = p => ev(`(window.__fakeDocs()[${JSON.stringify(p)}] || {}).data || null`);
const click = sel => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const text = sel => ev(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ""`);
const noErrors = () => { const bad = logs.filter(l => !/favicon|fonts|BlockedByClient|net::ERR|manifest/.test(l)); ok(!bad.length, "콘솔 오류: " + bad.slice(0, 3).join(" / ")); };
const shot = async name => { if (!SHOTS) return; const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); writeFileSync(join(SHOTS, name + ".png"), Buffer.from(r.data, "base64")); };
const results = [];
const ok = (c, m) => { if (!c) throw new Error(m); };
async function test(no, name, fn) {
  if (ONLY && !ONLY.split(",").includes(String(no))) return;
  try { await fn(); results.push([no, name, "통과"]); console.log(`✓ ${no} ${name}`); }
  catch (e) { results.push([no, name, "실패: " + e.message]); console.log(`✗ ${no} ${name}\n    ${e.message}` + (logs.length ? "\n    콘솔: " + logs.slice(0, 3).join(" / ").slice(0, 600) : "")); }
}
const sid_ = () => ev(`(songList()[0] || {}).id || ""`);
/* 가짜 서버에 들어갈 때까지 — 잠깐 쉬고 읽으면 저장이 늦은 날 실패했다(시험 1 · 2) */
const serverHas = (path, expr, what) => waitFor(`(d => !!d && (${expr}))((window.__fakeDocs()[${JSON.stringify(path)}] || {}).data)`, 8000, what || path);
/* 예시 곡 + 지연 0 으로 시작(지연 맞추기는 시험 2가 따로 본다) */
async function withSample(local, pref) {
  await fresh({ seed: { "vc.pref/main": Object.assign({ latencyMs: 0, preBars: "auto", reps: 1 }, pref || {}) }, local });
  await click('[data-act="add-sample"]'); await waitFor(`songList().length === 1 && location.hash.indexOf("#song/") === 0`, 5000, "예시 곡 생김");
  const sid = await sid_(); await serverHas("vc.song/" + sid, "d.title", "서버에 예시 곡"); return sid;
}
/* 화면 네 가지(390 · 1280 × 밝게 · 어둡게) — fn(이름표) */
async function modes(fn) {
  for (const [w, h] of [[390, 844]]) for (const dark of [false]) {   /* 390 밝게만 찍는다 — 1280 · 어둡게 넘침 · 잘림은 시험 8이 잰다 */
    await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
    await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 500, maxTouchPoints: 5 });
    await P.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "pointer", value: w < 500 ? "coarse" : "fine" }] });
    await fn(`${w}${dark ? "-dark" : ""}`, w);
  }
  await P.send("Emulation.clearDeviceMetricsOverride"); await P.send("Emulation.setEmulatedMedia", { features: [] }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: false });
}
const hshot = async name => { if (!HSHOTS) return; mkdirSync(HSHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); writeFileSync(join(HSHOTS, name + ".png"), Buffer.from(r.data, "base64")); };
const fshot = async name => { if (!FSHOTS) return; mkdirSync(FSHOTS, { recursive: true }); const r = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); writeFileSync(join(FSHOTS, name + ".png"), Buffer.from(r.data, "base64")); };
/* 화면 크기 · 밝기 흉내 — 500 아래는 터치 폰 */
async function emu(w, h, dark) {
  await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 500, maxTouchPoints: 5 });
  await P.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "pointer", value: w < 500 ? "coarse" : "fine" }] });
}
const emuOff = async () => { await P.send("Emulation.clearDeviceMetricsOverride"); await P.send("Emulation.setEmulatedMedia", { features: [] }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: false }); };
const HB_ON = { setAt: "2026-12-19T00:00:00Z", on: { choppy: { w: "must", lv: "normal" } }, free: [] };
async function sing(sid, scope, plan, { reps = 1, mode = "guide" } = {}) {
  await ev(`localStorage.setItem("__sing", ${JSON.stringify(JSON.stringify(plan || {}))}); true`);
  await nav(`#song/${sid}/sing/${scope}`);
  await ev(`SING.reps = ${reps}; SING.mode = ${JSON.stringify(mode)}; render(); true`);
  const before = await ev(`Object.keys(TAKES).length`);
  await click('[data-act="sg-start"]');
  await waitFor(`Object.keys(TAKES).length >= ${before + reps} && location.hash.indexOf("/take/") > 0`, 60000, "판정 화면");
  const id = await ev(`location.hash.split("/take/")[1].split("/")[0]`);
  await waitFor(`(window.__fakeDocs()["vc.take/${id}"] || {}).data`, 5000, "서버에 녹음 판정");
  return id;
}

await test(1, "예시 곡 넣기 → 서버 저장 · 펼친 마디 지도(′ 표시 · 포인트 · 안 부름)", async () => {
  await fresh();
  ok(/곡을 하나 넣어요/.test(await text("#view")), "첫 화면 안내 없음");
  const sid = await withSample();
  await serverHas("vc.song/" + sid, `d.title === "연습곡 1" && d.measures.length === 8`, "서버에 곡");
  const labels = await ev(`[...document.querySelectorAll(".mgrid .mt .n")].map(e => e.firstChild.textContent.trim()).join(" ")`);
  ok(labels === "1 2 3 4 5 2′ 3′ 4′ 6 7 8", "펼친 지도 " + labels);
  ok(/안 부름/.test(await text(".mgrid .mt.rest")), "전주 안 부름 표시");
  ok((await text(".mgrid")).includes("스타카토"), "포인트 표시");
  /* 마디 고르기 → 소절 저장 */
  await click('.mgrid .mt[data-pos="6"]'); await click('.mgrid .mt[data-pos="8"]');
  ok(/6~4′|2′~4′/.test(await text("#view .card b")), "구간 고름 " + await text("#view .card b"));
  await click('[data-act="ph-add"]');
  await serverHas("vc.song/" + sid, "(d.phrases || []).length === 4", "소절 저장");
  noErrors();
  await shot("390-song");
});

await test(2, "지연 맞추기 — 딸깍 8번에 손뼉 → 값 저장", async () => {
  await fresh({ seed: { "vc.pref/main": { preBars: "auto", reps: 1 } } });
  await nav("#settings"); await click('[data-act="cal-go"]');
  await waitFor(`prefOf().latencyMs != null`, 15000, "지연 값");
  await serverHas("vc.pref/main", "d.latencyMs != null", "서버에 지연 값");
  const p = await server_("vc.pref/main"), ms = p && p.latencyMs;
  ok(ms != null && ms >= 0 && ms < 120 && p.latencyHits >= 6, "지연 값 이상 " + JSON.stringify(p));
  console.log(`    지연(가짜 마이크 되돌림) ${ms}ms · ${p.latencyHits}/8`);
  noErrors();
});

let SID = "", T1 = "";
await test(3, "소절 부르기 — 앞 여유 틀린 음은 판정 밖 · +85¢ 음정 벗어남 · Claude 피드백(근거 · 바꿀 한 가지 · 소리 안 들음)", async () => {
  SID = await withSample();
  /* 끝 소절 = 자리 10~11. 앞 여유(자리 8 · 9)는 +80¢ 로 틀리게, 자리 10 은 +85¢ */
  T1 = await sing(SID, "p3", { pre: 80, cents: { 10: 85 } });
  ok(await ev(`!!document.querySelector('[data-act="cmp"][data-k="rec:${T1}"]')`), "판정 직후 내 녹음 다시 듣기");
  ok(await ev(`!window.__MIC.stream.active`), "녹음이 끝나면 마이크 해제");
  const t = await server_("vc.take/" + T1);
  ok(t && t.res && !t.res.silent, "판정 없음 " + JSON.stringify(t).slice(0, 600));
  ok(t.res.measures.map(m => m.pos).join(",") === "10,11", "판정 마디 " + t.res.measures.map(m => m.pos));
  const m10 = t.res.measures.find(m => m.pos === 10), m11 = t.res.measures.find(m => m.pos === 11);
  ok(m10.st !== "ok" && m11.st === "ok", `마디 판정 10:${m10.st}(${m10.score}) 11:${m11.st}(${m11.score})`);
  const hi = t.res.notes.filter(n => n.pos === 10); ok(hi.every(n => n.cents > 70 && n.cents < 100), "+85¢ 잼 " + hi.map(n => n.cents));
  ok(t.res.notes.every(n => n.pos >= 10), "앞 여유 음이 판정에 들어감");
  console.log(`    소절 3: 전체 ${t.res.total} · 10마디 ${m10.score} · 11마디 ${m11.score} · 음정 ${hi.map(n => n.cents).join("/")}¢ · 박자 ${t.res.notes.map(n => n.onsetMs).join("/")}ms`);
  await waitFor(`(TAKES[${JSON.stringify(T1)}].fb || {}).state === "done"`, 8000, "피드백 옴");
  const req = await ev(`window.__REQS.find(r => /보컬 코치 피드백/.test(r.input))`);
  ok(req && req.engine === "claude" && req.model === "sonnet", "Claude sonnet 고정 아님 " + JSON.stringify(req && { e: req.engine, m: req.model }));
  ok(/자리 10 \(7마디\)/.test(req.input) && /소리를 들은 척하지 않는다/.test(req.input), "피드백 요청에 근거 · 규칙 없음");
  await sleep(300);
  const v = await text("#view");
  ok(/바꿀 한 가지/.test(v) && /시험 피드백/.test(v) && /AI는 소리를 직접 듣지 않았어요/.test(v), "피드백 카드");
  ok(await ev(`!!document.querySelector("[data-learnpick]")`), "학습 노트 고르기 칸 없음");
  await shot("390-take");
  /* 마디 창 */
  await nav(`#song/${SID}/take/${T1}/m/10`);
  await waitFor(`document.querySelector(".sheet .ev")`, 3000, "마디 창");
  const sh = await text(".sheet");
  ok(/음정/.test(sh) && /¢/.test(sh) && /박자/.test(sh) && /고음/.test(sh) && /추정/.test(sh), "마디 창 근거 " + sh.slice(0, 200));
  ok(await ev(`!document.querySelector('.sheet [data-act="cmp"][data-k="orig"]')`), "원곡이 없는데 원곡 단추가 보임");
  ok(await ev(`!!document.querySelector('.sheet [data-act="cmp"][data-k^="rec:"]')`), "내 녹음 단추 없음");
  ok(await ev(`(() => { const b = document.querySelector('.sheet [data-act="cmp-miss"][data-k="orig"]'), h = document.querySelector(".sheet .cmp-hint"); return !!b && /넣기/.test(b.textContent) && !!h && h.hidden; })()`), "원곡이 없는데 원곡 칸이 「＋ 넣기」가 아님");
  await click('.sheet [data-act="cmp-miss"][data-k="orig"]');
  ok(await ev(`(() => { const h = document.querySelector(".sheet .cmp-hint"); return !h.hidden && /원곡이 아직 없어요/.test(h.textContent) && !!h.querySelector('a[href$="/check/orig"]'); })()`), "원곡 칸을 눌러도 안내 · 원곡 칸 링크가 안 뜸");
  /* 같은 자리 바꿔 듣기 — 듣는 중에 악보 음으로 바꾸면 처음이 아니라 지금 시각에서 이어 든다 */
  await click('.sheet [data-act="cmp"][data-k^="rec:"]'); await sleep(500);
  const on1 = await ev(`CMP.on && CMP.k.startsWith("rec:")`);
  await click('.sheet [data-act="cmp"][data-k="score"]'); await sleep(150);
  ok(on1 && await ev(`CMP.on && CMP.k === "score" && CMP.ms0 > +document.querySelector(".sheet .cmp").dataset.from + 200`), "바꿔 듣기 — 같은 시각에서 이어 듣지 않음");
  await click('.sheet [data-act="cmp-go"]'); ok(await ev(`!CMP.on`), "멈춤 안 됨");
  await shot("390-take-sheet");
  noErrors();
});

await test(4, "다시(맞게) → 바꿀 곳 없음 → 맥 안 부름 · 기록 비교 ▲", async () => {
  if (!SID) throw new Error("3 먼저");
  const n0 = await ev(`window.__REQS.length`);
  const T2 = await sing(SID, "p3", { gain: { 10: 2.2 }, keep: 0.8 });   /* 7마디 f(세게) · 8마디 앞 숨(150ms 넘게)까지 맞게 */
  const t = await server_("vc.take/" + T2);
  ok(t.res.total > (await server_("vc.take/" + T1)).res.total, "점수가 안 오름");
  await waitFor(`(TAKES[${JSON.stringify(T2)}].fb || {}).state === "skip"`, 3000, "건너뜀");
  ok(await ev(`window.__REQS.length`) === n0, "바꿀 곳이 없는데 맥을 부름");
  ok(/바꿀 곳이 없어요/.test(await text("#view")), "안내 없음");
  await nav(`#log/${SID}`); await sleep(300);
  ok(await ev(`document.querySelectorAll(".heat .hrow").length`) === 2, "기록 줄 2개 아님");
  await click('a[href*="/vs/"]'); await sleep(400);
  const v = await text("#view"); ok(/좋아짐/.test(v), "비교에 좋아짐 없음");
  await shot("390-log-vs");
  await nav(`#log/${SID}`); await sleep(300); await shot("390-log");
  noErrors();
});

await test(5, "소리 없음 → 「판정할 목소리가 부족해요」 · 점수 안 만듦 · 맥 안 부름", async () => {
  if (!SID) throw new Error("3 먼저");
  const n0 = await ev(`window.__REQS.length`);
  const T3 = await sing(SID, "m11-11", { silent: true });
  const t = await server_("vc.take/" + T3);
  ok(t.res.silent === true && t.res.total == null, "소리 없음인데 점수 " + JSON.stringify(t.res).slice(0, 120));
  ok(/판정할 목소리가 부족해요/.test(await text("#view")), "안내 없음");
  ok(await ev(`window.__REQS.length`) === n0, "맥을 부름");
  noErrors();
});

await test(6, "곡 넣기 — 악보 사진 → 맥 초안 → 헷갈린 음 확인 · MR 올리기 → 1마디 자리 자동 짐작", async () => {
  await fresh({ seed: { "vc.pref/main": { latencyMs: 0, preBars: "auto", reps: 1 } }, hash: "#add" });
  await ev(`document.getElementById("ad-t").value = "시험 곡"; true`);
  const doc = await P.send("DOM.getDocument", { depth: -1 });
  const pick = async (sel, file) => { const n = await P.send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: sel }); await P.send("DOM.setFileInputFiles", { nodeId: n.nodeId, files: [file] }); };
  await pick("#ad-s", join(ROOT, "vocal", "vc-icon-512.png")); await pick("#ad-m", mrWav());
  await click('[data-act="add-go"]');
  await waitFor(`location.hash.endsWith("/check")`, 8000, "악보 확인 화면");
  await waitFor(`(songList()[0].score || {}).status === "draft"`, 10000, "초안");
  const s = await ev(`songList()[0]`);
  ok(s.measures.length === 3 && s.score.unsure.length === 2, "초안 모양 " + JSON.stringify(s.score));
  const req = await ev(`window.__REQS.find(r => /악보 읽기/.test(r.input))`);
  ok(req && req.images && req.images.length === 1 && req.engine === "claude", "사진이 안 붙음");
  ok(Math.abs(s.mr.offsetMs - 1000) <= 60, "MR 1마디 자리 짐작 " + s.mr.offsetMs);
  console.log(`    MR 1마디 자리 자동 짐작 ${s.mr.offsetMs}ms (꾸민 MR 은 1000ms)`);
  ok(await ev(`document.querySelectorAll('[data-act="u-ok"]').length`) === 2, "헷갈린 음 카드 2개 아님");
  await shot("390-check");
  await click('[data-act="u-shift"][data-d="1"]'); await sleep(200);
  { const got = await ev(`[songList()[0].measures[1].notes[0].midi, JSON.stringify(songList()[0].score.unsure), document.querySelector('[data-act="u-shift"]').outerHTML]`); ok(got[0] === 61, "반음 위 안 됨 " + JSON.stringify(got)); }
  await click('[data-act="u-ok"]'); await sleep(150); await click('[data-act="u-ok"]'); await sleep(150);
  await click('[data-act="score-done"]');
  await serverHas("vc.song/" + s.id, `d.score.status === "checked"`, "확인 끝 저장");
  /* MR 맞추기 화면 · 링크 칸 없음(2단계) */
  await nav(`#song/${s.id}/check/mr`); await sleep(200);
  const v = await text("#view"); ok(/1마디 자리/.test(v) && /1.00초/.test(v), "맞추기 화면 " + v.slice(0, 80));
  ok(await ev(`!document.querySelector('input[type="url"], input[placeholder*="youtube" i], input[placeholder*="유튜브"]')`), "1단계에 링크 칸이 있음");
  await shot("390-align");
  noErrors();
});

await test(7, "피드백 실패 → 다시 보내기 · 세 번에서 멈춤", async () => {
  const sid = await withSample({ "__ai_out": "엉망" });
  const T = await sing(sid, "m10-10", { cents: { 10: 60 } });
  await waitFor(`(TAKES[${JSON.stringify(T)}].fb || {}).state === "err"`, 8000, "실패 표시");
  ok(/다시 보내기 \(1\/3\)/.test(await text("#view")), "다시 보내기 단추");
  ok(await ev(`!!document.querySelector("[data-local-tip] a")`), "AI 응답이 없을 때 측정값 안내와 마디 다시 부르기");
  await click('[data-act="fb-retry"]'); await waitFor(`TAKES[${JSON.stringify(T)}].fb.tries === 2 && TAKES[${JSON.stringify(T)}].fb.state === "err"`, 8000, "두 번째 실패");
  await click('[data-act="fb-retry"]'); await waitFor(`TAKES[${JSON.stringify(T)}].fb.tries === 3`, 8000, "세 번째 실패");
  ok(/세 번 실패해서 멈췄어요/.test(await text("#view")) && await ev(`!document.querySelector('[data-act="fb-retry"]')`), "멈춤 안내");
  ok((await ev(`window.__REQS.filter(r => /보컬 코치 피드백/.test(r.input)).length`)) === 3, "보낸 횟수가 3이 아님");
});

await test(8, "화면 — 390 · 1280 · 밝게 · 어둡게: 가로 넘침 없음 · 누를 곳 44px · 판정 글 안 잘림", async () => {
  const sid = await withSample({}, { habits: { setAt: HB_ON.setAt, on: { choppy: { w: "must", lv: "normal" }, high: { w: "normal", lv: "strict" } }, free: [{ id: "f1", text: "발음이 뭉개져요 — 특히 받침이 있는 긴 음에서 끝까지 또렷하게", map: null }] } });
  const T = await sing(sid, "p3", { cents: { 10: 85 } });
  await waitFor(`(TAKES[${JSON.stringify(T)}].fb || {}).state === "done"`, 8000, "피드백");
  await ev(`SEL.sid = ${JSON.stringify(sid)}; SEL.a = 2; SEL.b = 5; true`);   /* 곡 화면에 고른 소절 칸(내 기준 덮어쓰기)까지 */
  const pages = ["#today", "#songs", `#song/${sid}`, `#song/${sid}/sing/p3`, `#song/${sid}/take/${T}`, `#song/${sid}/take/${T}/m/10`, `#log/${sid}`, "#settings", "#settings/habits", "#add", `#song/${sid}/check`, `#song/${sid}/check/7`];
  const bad = [];
  for (const [w, h] of [[390, 844], [1280, 900]]) for (const dark of [false, true]) {
    await P.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
    await P.send("Emulation.setTouchEmulationEnabled", { enabled: w < 500, maxTouchPoints: 5 });
    await P.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "pointer", value: w < 500 ? "coarse" : "fine" }] });
    for (const pg of pages) {
      await nav(pg); await sleep(250);
      const r = await ev(`(() => { const out = []; const W = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > W + 1) out.push("가로 넘침 " + document.documentElement.scrollWidth);
        { const h1 = document.querySelector("header h1"), sb = document.getElementById("sub"), hd = document.getElementById("hd"); if (h1.getBoundingClientRect().width < 60) out.push("머리말 제목 눌림 " + Math.round(h1.getBoundingClientRect().width)); if (sb.textContent && sb.getBoundingClientRect().height > 40) out.push("부제 세로로 깨짐 " + Math.round(sb.getBoundingClientRect().height)); if (hd.getBoundingClientRect().height > 160) out.push("머리말 높이 " + Math.round(hd.getBoundingClientRect().height)); }
        document.querySelectorAll("#view .btn, #view .chip, #view .mt, #view a.songrow, .sheet .btn, .foot .btn, #view .hrow, #view [data-act], #view a.hbr, #view .seg button").forEach(e => { const b = e.getBoundingClientRect(); if (!b.width || getComputedStyle(e).visibility === "hidden") return; if (${w < 500} && b.height < 43.5 && !e.closest("details:not([open])")) out.push("작음 " + Math.round(b.height) + " " + (e.textContent || "").trim().slice(0, 14)); if (b.right > W + 1) out.push("밖 " + (e.textContent || "").trim().slice(0, 14)); });
        document.querySelectorAll(".ev .v, .st, .mark p, .mark b, .hbr .t, .hb-sw .t, details.fold .sum").forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).whiteSpace !== "nowrap") out.push("잘림 " + e.textContent.slice(0, 14)); });
        return out; })()`);
      r.forEach(x => bad.push(`${w}${dark ? " 어둡게" : ""} ${pg}: ${x}`));
      const nm = { "#today": "today", "#songs": "songs" }[pg] || pg.replace(/^#song\/[^/]+/, "song").replace(/\/t[a-z0-9]{8,}/, "/take").replace(/[#/]/g, "-").replace(/^-/, "");
      if ((w === 1280 || dark) && ["song", "song-sing-p3", "song-take-take", "song-take-take-m-10", "log-" + sid.replace(/[#/]/g, "")].some(k => nm.startsWith(k))) await shot(`${w}${dark ? "-dark" : ""}-${nm}`);
    }
  }
  await P.send("Emulation.clearDeviceMetricsOverride"); await P.send("Emulation.setEmulatedMedia", { features: [] }); await P.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  ok(!bad.length, bad.slice(0, 12).join("\n    "));
  noErrors();
});

await test(9, "조표 빠뜨림 — 「조표대로 고치기」 한 번에 C → C♭ · 음 이름 ♭ 으로", async () => {
  const notes = [70, 77, 78, 72, 72, 73, 75, 72].map((m, i) => ({ midi: m, beat: i * 0.5, dur: 0.5 }));
  await fresh({ seed: { "vc.pref/main": { latencyMs: 0, preBars: "auto", reps: 1 }, "vc.song/sk": { id: "sk", title: "조표 시험", bpm: 60, ts: [4, 4], key: -6, at: "2026-12-19T00:00:00Z",
    measures: [{ n: 1, notes }], score: { status: "draft", unsure: [], done: [], errors: ["조표와 안 맞는 음이 많아요 — C 3개"], keyFix: [{ from: 0, to: 11, n: 3 }] } } }, hash: "#song/sk/check" });
  const v = await text("#view"); ok(/조표를 빠뜨린 것 같아요/.test(v) && /C → C♭/.test(v) && /조표대로 고치기 \(3개\)/.test(v), "고치기 카드 " + v.slice(0, 120));
  await click('[data-act="key-fix"]');
  await serverHas("vc.song/sk", "!d.score.keyFix", "조표 고침 저장");
  ok((await ev(`songList()[0].measures[0].notes.map(n => n.midi).join(",")`)) === "70,77,78,71,71,73,75,71", "고친 음");
  ok(!/조표를 빠뜨린/.test(await text("#view")), "카드가 남음");
  await nav("#song/sk/check/1"); ok(/시♭\(B♭4\)/.test(await text("#view")) && /도♭\(C♭5\)/.test(await text("#view")), "♭ 이름 아님");
  noErrors();
});

await test(10, "내 피드백 기준 — 처음 카드 → 설정(끊겨 들림 꼭) → 끊어 부르기 → 「내 기준」 ✕ · 포인트 · Claude 요청 · 바꿀 한 가지 · 오늘 연습", async () => {
  const sid = await withSample();
  await nav("#today");
  ok(/내 피드백 기준 정하기/.test(await text("#hb-setup")), "처음 카드 없음");
  await modes(async tag => { await nav("#today"); await sleep(150); await hshot(`${tag}-1-today-setup`); });
  await click("#hb-setup a"); await waitFor(`location.hash === "#settings/habits"`, 3000, "설정 화면");
  ok(/강약이 너무 세서 끊겨 들림/.test(await text("#view")), "기준 목록 없음");
  await click('[data-act="hb-tog"][data-id="choppy"]');
  await waitFor(`(prefOf().habits || {}).on && prefOf().habits.on.choppy`, 3000, "켬");
  await click('[data-act="hb-w"][data-id="choppy"][data-v="normal"]');
  ok(/^보통 · 보통 기준/.test(await text('details[data-hbopen="choppy"] .sum')), "접힌 줄 요약(보통) " + await text('details[data-hbopen="choppy"] .sum'));
  await click('[data-act="hb-w"][data-id="choppy"][data-v="must"]');
  ok(/^꼭 · 보통 기준 · 끊김 80ms 안 · 첫머리 \+6dB 안/.test(await text('details[data-hbopen="choppy"] .sum')), "접힌 줄 요약(꼭) " + await text('details[data-hbopen="choppy"] .sum'));
  ok(/80ms/.test(await text('details[data-hbopen="choppy"] .hb-ex')), "기준 숫자 풀이 없음");
  await serverHas("vc.pref/main", `d.habits && d.habits.on.choppy && d.habits.on.choppy.w === "must" && d.habits.on.choppy.lv === "normal" && d.habits.setAt`, "서버에 내 기준");
  /* 직접 적기 — 못 재는 말 · 재는 기준과 비슷한 말 */
  await ev(`document.getElementById("hb-free").value = "발음이 뭉개져요"; true`); await click('[data-act="hb-free-add"]');
  await ev(`document.getElementById("hb-free").value = "강약이 세서 툭툭 끊겨요"; true`); await click('[data-act="hb-free-add"]');
  await serverHas("vc.pref/main", "d.habits.free.length === 2", "직접 적기 저장");
  const fv = await text("#view");
  ok(/Claude 피드백에서만 봐요 — 숫자로는 못 재요/.test(fv) && /「강약이 너무 세서 끊겨 들림」 기준으로 잴 수 있어요/.test(fv), "직접 적기 안내 " + fv.slice(-300));
  await modes(async tag => { await nav("#settings/habits"); await sleep(150); await hshot(`${tag}-2-settings`); });
  await click('[data-act="hb-done"]'); await waitFor(`location.hash === "#today"`, 3000, "오늘로");
  ok(!(await ev(`!!document.getElementById("hb-setup")`)), "정한 뒤에도 처음 카드");
  /* 끊어 부르기(음 길이 70% — 이음마다 200ms 쉼) 두 번 */
  const T = await sing(sid, "p1", { keep: 0.7 }, { reps: 2 });
  const t = await server_("vc.take/" + T), h = ((t.habits || {}).res || []).find(x => x.id === "choppy");
  ok(h && h.st === "bad" && h.kinds.gap >= 4 && !h.items.some(x => x.pos === 3), "서버 판정 내 기준 " + JSON.stringify(h && { st: h.st, kinds: h.kinds, pos: h.pos }));
  ok(t.habits.free.join("|") === "발음이 뭉개져요|강약이 세서 툭툭 끊겨요", "직접 적은 것이 녹음에 안 남음");
  const blk = await text(".hbk");
  ok(/내 기준/.test(blk) && /✕/.test(blk) && /끊김 \d+번/.test(blk) && /마디/.test(blk) && /꼭/.test(blk), "「내 기준」 묶음 " + blk);
  ok(await ev(`(() => { const a = document.querySelector(".hbk"), b = document.querySelector(".score"); return !!a && !!b && (b.compareDocumentPosition(a) & 4) > 0; })()`), "점수 다음에 「내 기준」이 없음");
  ok((await text(".score .three")).includes(`${t.res.pointsOk}/${t.res.pointsN + 1}`), "포인트에 「꼭」 기준이 안 들어감 " + await text(".score .three"));
  ok(await ev(`!!document.querySelector(".mt .p i.hbm.bad")`), "마디 칸 내 기준 표시 없음");
  await waitFor(`(TAKES[${JSON.stringify(T)}].fb || {}).state === "done"`, 8000, "피드백");
  const req = await ev(`window.__REQS.filter(r => /보컬 코치 피드백/.test(r.input)).pop()`);
  ok(req && /## 내 기준/.test(req.input) && /\[choppy\] 「강약이 너무 세서 끊겨 들림」 꼭 · 보통 기준 · ✕ 안 됨 · 끊김 \d+번/.test(req.input) && /사이 \d+ms 끊김/.test(req.input)
    && /발음이 뭉개져요/.test(req.input) && req.input.indexOf("## 내 기준") < req.input.indexOf("## 마디") && /change\.habit/.test(req.input), "피드백 요청에 내 기준 " + (req && req.input.slice(0, 900)));
  await sleep(200);
  const mk = await text("#view .mark b");
  ok(/바꿀 한 가지/.test(mk) && /내 기준 「강약이 너무 세서 끊겨 들림」/.test(mk), "바꿀 한 가지가 내 기준을 안 가리킴 " + mk);
  await modes(async (tag, w) => { await nav(`#song/${sid}/take/${T}`); await sleep(250); await hshot(`${tag}-3-take`); });
  /* 마디 창 — 내 기준 근거 먼저 */
  const pos = h.pos[0];
  await nav(`#song/${sid}/take/${T}/m/${pos}`); await waitFor(`document.querySelector(".sheet .hb-ev")`, 3000, "마디 창 내 기준");
  const sh = await text(".sheet");
  ok(/내 기준 먼저/.test(sh) && /끊겨 들림 · 끊김/.test(sh) && /ms 끊김/.test(sh) && /목표 끊김 80ms 안/.test(sh), "마디 창 근거 " + sh.slice(0, 300));
  await modes(async tag => { await nav(`#song/${sid}/take/${T}/m/${pos}`); await sleep(250); await hshot(`${tag}-4-sheet`); });
  /* 오늘 — 「꼭」 기준이 소절에서 두 번 안 됨 → 그 소절이 오늘 한 가지 */
  await nav("#today");
  const fc = await text("#hb-focus");
  ok(/강약이 너무 세서 끊겨 들림/.test(fc) && /첫 소절/.test(fc) && /2번 중 2번 감지/.test(fc) && await ev(`!!document.querySelector('#hb-focus a[href$="/sing/p1"]')`), "오늘 연습 " + fc);
  await hshot("390-5-today-focus");
  noErrors();
});

await test(11, "소절 덮어쓰기 — 「일부러 끊어 불러요」 → 그 소절은 안 걸림 · 맥 안 부름 · 곡 전체 끄기", async () => {
  const sid = await withSample({}, { habits: HB_ON });
  await click('.mgrid .mt[data-pos="2"]'); await click('.mgrid .mt[data-pos="5"]');
  ok(/내 기준 · 이 소절/.test(await text("#view .card")), "고른 소절에 내 기준 칸 없음");
  const chip = '[data-act="hb-off"][data-id="choppy"]';
  ok(await ev(`document.querySelector('${chip}').getAttribute("aria-pressed") === "true"`), "처음엔 켜져 있어야");
  await click(chip);
  await serverHas("vc.song/" + sid, `JSON.stringify(d.habitOff) === '[{"from":2,"to":5,"ids":["choppy"]}]'`, "소절 끔 저장");
  ok(await ev(`document.querySelector('${chip}').getAttribute("aria-pressed") === "false"`) && /끊겨 들림 · 끔/.test(await text(chip)), "끈 표시");
  const n0 = await ev(`window.__REQS.length`);
  const T = await sing(sid, "p1", { keep: 0.7 });
  const t = await server_("vc.take/" + T), h = t.habits.res.find(x => x.id === "choppy");
  ok(h.st === "none" && h.n === 0 && h.offN > 0, "끈 소절이 걸림 " + JSON.stringify(h));
  ok(/이 구간은 꺼 뒀어요/.test(await text(".hbk")), "끈 안내");
  await waitFor(`(TAKES[${JSON.stringify(T)}].fb || {}).state === "skip"`, 3000, "건너뜀");
  ok(await ev(`window.__REQS.length`) === n0, "잴 게 없는데 맥을 부름");
  /* 다시 켜기 · 곡 전체로 끄기 */
  await nav(`#song/${sid}`); await ev(`SEL.a = 2; SEL.b = 5; render(); true`); await click(chip);
  await serverHas("vc.song/" + sid, "!d.habitOff", "소절 다시 켬");
  await click('[data-act="hb-song"][data-id="choppy"]');
  await serverHas("vc.song/" + sid, `d.habitOv && d.habitOv.choppy === "off"`, "곡 전체 끔");
  ok(await ev(`habitRules(songOf(${JSON.stringify(sid)})).length === 0`) && !(await ev(`!!document.querySelector('${chip}')`)), "곡 전체로 껐는데 남음");
  noErrors();
});

await test(12, "폰 화면 다듬기 — 노래방 가사 한 줄 · 머리말 130px 안 · 「바꿔 듣기」 한 줄 80px 안 · 원곡 칸 · 320 폭", async () => {
  const sid = await withSample();
  const T = await sing(sid, "p3", { cents: { 10: 85 } });
  await waitFor(`(TAKES[${JSON.stringify(T)}].fb || {}).state === "done"`, 8000, "피드백");
  const box = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width) }; })()`);
  const noSide = async what => ok(await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`), what + " — 가로 넘침");
  /* 누를 곳이 가려지지 않았나 — 가운데를 찍어 자기(또는 자기 안)가 나오는지 */
  const hit = sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && (x === e || e.contains(x)); })()`);
  const N = {};
  await emu(390, 844, false);

  /* ── 판정 · 원곡 없음: 아래 줄에 탐색 막대와 재생 단추, 원곡 칸이 「＋ 넣기」 ── */
  await nav(`#song/${sid}/take/${T}`); await sleep(300);
  let d = await box(".cmp.dock"); N.dock = d.h;
  ok(await ev(`!!document.querySelector(".cmp.dock .cmp-range") && !!document.querySelector(".cmp-volume")`), "탐색 막대와 내 음량");
  ok(d.h <= 115, "바꿔 듣기 줄 높이 " + d.h);
  ok(await ev(`!document.querySelector(".cmp.dock .cmp-h") && document.querySelectorAll(".cmp.dock .seg button").length === 3 && !!document.querySelector('.cmp.dock [data-act="cmp-go"]')`), "아래 줄이 고르기 3칸 + ▶ 한 줄이 아님");
  ok(await ev(`[...document.querySelectorAll(".cmp.dock .seg button, .cmp.dock .iconbtn")].every(b => b.getBoundingClientRect().height >= 43.5)`), "아래 줄 누를 곳 44px 안 됨");
  await fshot("390-take-no-original");
  await click('.cmp.dock [data-act="cmp-miss"][data-k="orig"]');
  ok(await ev(`(() => { const h = document.querySelector(".cmp.dock .cmp-hint"), a = h && h.querySelector('a[href$="/check/orig"]'); return !!a && !h.hidden && /원곡이 아직 없어요/.test(h.textContent) && a.getBoundingClientRect().height >= 43.5; })()`), "원곡 칸을 눌러도 안내 · 「원곡 넣기」가 안 뜸");
  await fshot("390-take-no-original-hint");
  await click('.cmp.dock [data-act="cmp-miss"][data-k="orig"]');
  ok(await ev(`document.querySelector(".cmp.dock .cmp-hint").hidden`), "안내가 다시 눌러도 안 닫힘");

  /* ── 곡 화면: 「원곡 없음」 + 그 줄에서 바로 넣기 ── */
  await nav(`#song/${sid}`); await sleep(200);
  ok(/원곡 없음/.test(await text("#orig-row")) && /원곡 넣기/.test(await text("#orig-row label")), "곡 화면 원곡 줄 " + await text("#orig-row"));
  ok((await box("#orig-row label")).h >= 43.5, "원곡 넣기 단추 44px 안 됨");
  { const doc = await P.send("DOM.getDocument", { depth: -1 }), n = await P.send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: "#orig-row input[type=file]" });
    await P.send("DOM.setFileInputFiles", { nodeId: n.nodeId, files: [mrWav(45)] }); }
  await serverHas("vc.song/" + sid, "d.original && d.original.durMs > 0", "원곡 저장");
  await waitFor(`have("orig:${sid}") && !document.getElementById("orig-row")`, 5000, "원곡 줄 바뀜");
  ok(/원곡/.test(await text(`a.songrow[href$="/check/orig"]`)) && /확인/.test(await text(`a.songrow[href$="/check/orig"]`)), "넣은 뒤 원곡 줄");

  /* ── 판정 · 원곡 있음: 세 칸 다 듣기 · 듣는 동안 시각 · 끝까지 내려도 단추가 안 가림 (390 · 320) ── */
  for (const [w, h] of [[390, 844], [320, 568]]) {
    await emu(w, h, false);
    await nav(`#song/${sid}/take/${T}`); await sleep(300);
    d = await box(".cmp.dock");
    ok(d.h <= 115 && await ev(`document.querySelectorAll('.cmp.dock [data-act="cmp"]').length === 3 && !document.querySelector(".cmp.dock .miss")`), `${w} 아래 줄 ${d.h}px · 세 칸`);
    await noSide(w + " 판정");
    const tab = await box("#tabbar"); ok(Math.abs(d.b - tab.t) <= 1, `${w} 아래 줄이 탭 줄 바로 위가 아님 ${d.b}/${tab.t}`);
    if (w === 390) await fshot("390-take-dock-idle");
    /* 맨 끝 — 마지막 단추 · 코치 글이 아래 줄 위에 보이고 눌린다 */
    await ev(`window.scrollTo(0, document.documentElement.scrollHeight); true`); await sleep(200);
    const last = await box(".takegrid aside .btns .btn:last-child"), dk = await box(".cmp.dock"), hdB = await ev(`Math.max(0, Math.round(document.getElementById("hd").getBoundingClientRect().bottom))`);
    ok(last && last.b <= dk.t && await hit(".takegrid aside .btns .btn:last-child") && await hit(".takegrid aside .btns .btn:first-child"), `${w} 끝까지 내려도 마지막 단추가 가려짐 ${last && last.b}/${dk.t}`);
    N["body" + w] = dk.t - hdB;
    ok(dk.t - hdB >= (w === 390 ? 560 : 330), `${w} 본문 높이 ${dk.t - hdB}`);
    if (w === 390) await fshot("390-take-end");
    await ev(`window.scrollTo(0, 0); true`);
  }
  await emu(390, 844, false); await nav(`#song/${sid}/take/${T}`); await sleep(300);
  /* 코치 칸(바꿀 한 가지)이 첫 화면에서 아래 줄에 안 가린다 */
  { const mk = await box(".takegrid aside .mark"), dk = await box(".cmp.dock"); N.takeMark = mk ? mk.b : null; }
  await click('.cmp.dock [data-act="cmp"][data-k="orig"]');
  await waitFor(`CMP.on && CMP.k === "orig" && /\\d:\\d\\d \\/ \\d:\\d\\d/.test(document.querySelector('.cmp.dock [data-k="orig"] .cmp-t').textContent)`, 4000, "원곡 듣는 중 시각");
  ok((await box(".cmp.dock")).h <= 115, "듣는 동안 아래 줄 높이 " + (await box(".cmp.dock")).h);
  await waitFor(`!!document.querySelector("#view .mgrid .mt.now")`, 3000, "듣는 마디 테두리");   /* 구간 0.3초 앞에서 시작하니 첫 마디에 들어선 뒤 */
  await fshot("390-take-playing");
  await click('.cmp.dock [data-act="cmp-go"]'); ok(await ev(`!CMP.on && document.querySelector('.cmp.dock [data-k="orig"] .cmp-t').textContent === ""`), "멈춘 뒤에도 시각이 남음");

  /* ── 부르기 · 시작 전 (390×844): 머리말 · 가사 · 음정 길 · 노란 칸 ── */
  await nav(`#song/${sid}/sing/all`); await sleep(400);
  let hd = await box("#hd"); N.singHd = hd.h;
  ok(hd.h <= 130, "부르기 머리말 " + hd.h);
  ok(await ev(`[...document.querySelectorAll('#hd [data-anav-go], #hd .back')].filter(e => e.getClientRects().length).length === 1 && !!document.querySelector("#hd .back").getClientRects().length`), "부르기 머리말에 뒤로가 하나가 아님");
  ok(await ev(`(() => { const h1 = document.querySelector("#hd h1"), sb = document.getElementById("sub"); return h1.scrollWidth <= h1.clientWidth + 1 && sb.getBoundingClientRect().height <= 20; })()`), "머리말 제목이 잘리거나 아래 한 줄이 여러 줄");
  const nowPx = await ev(`parseFloat(getComputedStyle(document.querySelector("#sg-kara .now")).fontSize)`), nextPx = await ev(`parseFloat(getComputedStyle(document.querySelector("#sg-kara .next")).fontSize)`);
  N.now = nowPx; N.next = nextPx;
  ok(nowPx >= 32 && nowPx <= 36 && nextPx >= 20 && nextPx <= 24, `가사 크기 ${nowPx}/${nextPx}`);
  const line = await text("#sg-kara .now"), nxt = await text("#sg-kara .next");
  ok(line === "전주" && nxt === "하늘에 톡톡별이 떠요 조용", `가사 줄 「${line}」 / 「${nxt}」`);   /* 전주 표시와 첫 소절 예고 */
  ok(await ev(`(() => { const e = document.querySelector("#sg-kara .now"); return getComputedStyle(e).whiteSpace !== "nowrap" && e.scrollWidth <= e.clientWidth + 1; })()`), "가사 줄이 한 줄 묶음이거나 넘침");
  const lane = await box("#sg-lane"), foot = await box("#sg-foot"); N.lane = lane.h;
  ok(lane.h >= 250 && lane.h <= 320 /* 구간 단추를 44px 로 키운 만큼 */, "폰 음정 길 높이 " + lane.h);
  ok(await ev(`document.getElementById("sg-cue").hidden === (document.getElementById("sg-cue").textContent === "") && !/1마디 앞에서 알려/.test(document.querySelector(".sing-main").textContent)`), "빈 알림 칸이 자리를 차지함");
  await noSide("390 부르기");
  await nav(`#song/${sid}/sing/p3`); await sleep(400);
  const mk = await box("#sg-mark"), ft = await box("#sg-foot"); N.mark = mk && mk.b; N.foot = ft.t;
  ok(mk && mk.b <= 844 && mk.b <= ft.t, `「바꿀 한 가지」가 첫 화면 밖 ${mk && mk.b} / 시작 줄 ${ft.t}`);
  ok((await box("#hd")).h <= 130 && (await box("#sg-lane")).h >= 160 /* 「바꿀 한 가지」가 있으면 그만큼 줄인다 */, "끝 소절 머리말 · 음정 길");
  await fshot("390-sing-ready");
  await emu(390, 844, true); await nav(`#song/${sid}/sing/p3`); await sleep(400); await fshot("390-dark-sing-ready"); await emu(390, 844, false);
  /* 포인트가 안 올 때는 알림이 없다 — 앞 여유 없이 5마디(자리 5 · 6 에 포인트 없음) */
  await ev(`savePref({ preBars: 0 }).then(() => render()); true`); await nav(`#song/${sid}/sing/m5-5`); await sleep(400);
  ok(await ev(`document.getElementById("sg-cue").hidden && !document.getElementById("sg-cue").getClientRects().length`), "포인트가 안 오는데 알림이 보임");
  await ev(`savePref({ preBars: "auto" }).then(() => render()); true`);

  /* ── 부르는 중: 줄은 그대로 · 부른 음절부터 색 · 다음 포인트 알림 · 아래 칸이 안 밀림 ── */
  await ev(`localStorage.setItem("__sing", "{}"); true`);
  await nav(`#song/${sid}/sing/p1`); await sleep(400);
  const karaH0 = (await box("#sg-kara")).h, before = await ev(`Object.keys(TAKES).length`);
  await click('[data-act="sg-start"]');
  await waitFor(`SING.st === "run" && document.querySelectorAll("#sg-kara .now .done").length >= 2 && !!document.querySelector("#sg-kara .now .cur")`, 20000, "부른 음절 색");
  ok((await text("#sg-kara .now")) === nxt, "부르는 중 가사 줄이 바뀜 " + await text("#sg-kara .now"));
  ok((await box("#sg-kara")).h === karaH0, `가사 칸 높이가 부르는 중에 바뀜 ${karaH0} → ${(await box("#sg-kara")).h}`);
  await waitFor(`!document.getElementById("sg-cue").hidden && /스타카토/.test(document.getElementById("sg-cue").textContent)`, 8000, "포인트 알림");
  ok(await ev(`document.querySelectorAll("#sg-strip i.past").length >= 1 || document.querySelectorAll("#sg-strip i.cur").length === 1`), "마디 진행 줄");
  await fshot("390-sing-running");
  await waitFor(`Object.keys(TAKES).length > ${before} && location.hash.indexOf("/take/") > 0`, 40000, "판정 화면");

  /* ── 악보 확인 (390 · 320): 머리말 ── */
  await nav(`#song/${sid}/check`); await sleep(300);
  hd = await box("#hd"); N.checkHd = hd.h;
  ok(hd.h <= 130 && await ev(`[...document.querySelectorAll('#hd [data-anav-go], #hd .back')].filter(e => e.getClientRects().length).length === 1`), "악보 확인 머리말 " + hd.h);
  await noSide("390 악보 확인"); await fshot("390-check");
  /* 내려도 「← 곡 이름」 줄은 남는다(일하는 화면엔 탭 줄이 없다) */
  await ev(`window.scrollTo(0, 600); true`); await sleep(300);
  ok(await hit("#hd .back") && (await box("#hd .back")).t >= 0 && (await box("#hd .back")).b <= 130, "내린 뒤 「← 곡 이름」이 안 보이거나 안 눌림 " + JSON.stringify(await box("#hd .back")));
  await ev(`window.scrollTo(0, 0); true`);

  /* ── 곡 넣기: 원곡 칸이 처음부터 열려 있다 ── */
  await nav("#add"); await sleep(200);
  ok(await ev(`(() => { const e = document.getElementById("ad-o"); return !!e && e.getClientRects().length > 0 && !e.closest("details"); })()`), "곡 넣기 원곡 칸이 접혀 있음");
  await ev(`document.getElementById("ad-o").scrollIntoView({ block: "center" }); true`); await sleep(150); await fshot("390-add-original-open");

  /* ── 320 폭: 부르기 · 악보 확인 — 가로 넘침 · 머리말 · 누를 곳 ── */
  await emu(320, 568, false);
  for (const pg of [`#song/${sid}/sing/p1`, `#song/${sid}/check`, `#song/${sid}`, "#add"]) { await nav(pg); await sleep(300); await noSide("320 " + pg);
    if (/sing|check/.test(pg)) ok((await box("#hd")).h <= 130, `320 ${pg} 머리말 ${(await box("#hd")).h}`);
    ok(await ev(`[...document.querySelectorAll("#view .btn, #view .chip, .foot .btn, #view label.btn, #hd .back")].every(b => !b.getClientRects().length || b.closest("details:not([open])") || b.getBoundingClientRect().height >= 43.5)`), "320 " + pg + " 누를 곳 44px 안 됨"); }
  await nav(`#song/${sid}/sing/p1`); await sleep(300);
  ok(await ev(`(() => { const e = document.querySelector("#sg-kara .now"); return e.scrollWidth <= e.clientWidth + 1 && parseFloat(getComputedStyle(e).fontSize) >= 26; })()`), "320 가사 줄 넘침");   /* 키 740 이하 폰은 26px — 바닥 단추에 안 가리게 */

  /* ── 1280: 가사 44 안팎 · 시작 전 「지난번 마디 판정」 → 부르는 동안 「지금까지 마디」 · 알림이 자리를 안 잡음 ── */
  await emu(1280, 900, false);
  await nav(`#song/${sid}/sing/p3`); await sleep(500);
  const now2 = await ev(`parseFloat(getComputedStyle(document.querySelector("#sg-kara .now")).fontSize)`); N.now1280 = now2;
  ok(now2 >= 40 && now2 <= 48, "1280 가사 크기 " + now2);
  ok((await text("#sg-last-t")) === "지난번 마디 판정" && await ev(`!document.querySelector(".sing-side .cue") && !/1마디 앞에서 알려 줘요$/.test((document.querySelector(".sing-side").firstElementChild || {}).textContent || "")`), "1280 시작 전 오른쪽 칸 " + await text("#sg-last-t"));
  ok((await box("#sg-lane")).h >= 320, "1280 음정 길 " + (await box("#sg-lane")).h);
  await noSide("1280 부르기"); await fshot("1280-sing-ready");
  const b2 = await ev(`Object.keys(TAKES).length`);
  await click('[data-act="sg-start"]');
  await waitFor(`SING.st === "run" && document.getElementById("sg-last-t").textContent === "지금까지 마디" && !!document.querySelector("#sg-grid .mt.sel")`, 20000, "지금까지 마디");
  await waitFor(`!!document.querySelector("#sg-kara .now .done")`, 20000, "1280 부른 음절");
  await fshot("1280-sing-running");
  await waitFor(`Object.keys(TAKES).length > ${b2} && location.hash.indexOf("/take/") > 0`, 40000, "1280 판정 화면");
  await sleep(300); await fshot("1280-take");
  await nav(`#song/${sid}/check`); await sleep(300); await fshot("1280-check");
  await nav("#add"); await sleep(200); await fshot("1280-add-original-open");
  await emuOff();
  console.log(`    머리말 부르기 ${N.singHd}px · 악보 확인 ${N.checkHd}px · 바꿔 듣기 줄 ${N.dock}px · 가사 ${N.now}/${N.next}px(1280: ${N.now1280}px) · 음정 길 ${N.lane}px · 「바꿀 한 가지」 아래 끝 ${N.mark} / 시작 줄 위 ${N.foot} · 판정 본문 높이 390: ${N.body390}px · 320: ${N.body320}px`);
  noErrors();
});

await test(13, "녹음 반주 · 악보 음량 조절 — 기본 150%/100%(옛 자동저장 0.9 보정) · 0~300% 조절 · 녹음 중 실시간 변경 · 설정/오늘 동기화 · 320/390 넘침 없음", async () => {
  const sid = await withSample({}, { mrVol: 0.9, guideVol: 0.35 });
  /* 옛 판에서 음량 UI 없이 자동 저장된 0.9/0.35(volSet 없음)는 새 기본값 150%/100%로 시작한다 */
  ok(await ev(`prefOf().mrVol === 1.5 && prefOf().guideVol === 1`), "기본 음량 150%/100% 아님: " + await ev(`JSON.stringify(volOf())`));
  await nav("#today"); await sleep(150);
  ok(/반주 150%/.test(await text("#view")), "오늘 설정 줄에 반주 150% 없음");
  await nav(`#song/${sid}/sing/p1`); await sleep(300);
  ok(await ev(`document.getElementById("sg-vol-panel").hidden`), "처음엔 아래 음량 칸이 접혀 있어야");
  await click('[data-act="sg-vol"]');
  ok(await ev(`!document.getElementById("sg-vol-panel").hidden`), "음량 단추로 안 열림");
  /* 390 · 320에서 음량 칸을 연 상태에서도 넘침 없음 · 44px */
  for (const w of [390, 320]) {
    await emu(w, 844, false); await sleep(150);
    const bad = await ev(`(() => { const W = document.documentElement.clientWidth, o = [];
      if (document.documentElement.scrollWidth > W + 1) o.push("넘침 " + document.documentElement.scrollWidth);
      document.querySelectorAll("#sg-foot .btn, #sg-foot .iconbtn, #sg-vol-panel .chip").forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.height < 43.5) o.push("작음 " + Math.round(r.height) + " " + e.textContent); if (r.right > W + 1) o.push("밖 " + e.textContent); });
      return o; })()`);
    ok(!bad.length, w + "px 음량 칸: " + bad.join(", "));
  }
  await emuOff();
  /* 빠른 선택 250% → 서버 저장 + 모든 슬라이더 동기화 */
  await click('#sg-vol-panel [data-act="vol-preset"][data-v="250"]');
  await serverHas("vc.pref/main", "d.volSet === true && d.mrVol === 2.5", "서버에 반주 250% 저장");
  ok(await ev(`document.querySelector('#sg-opts input[data-vol="mrVol"]').value === "250" && document.querySelector('#sg-opts output[data-vol-out="mrVol"]').textContent === "250%"`), "옵션 슬라이더 동기화");
  /* 녹음 중 실시간 조절 (300% / 140%) */
  await ev(`localStorage.setItem("__sing", "{}"); true`);
  const before = await ev(`Object.keys(TAKES).length`);
  await click('[data-act="sg-start"]');
  await waitFor(`SING.st === "run" && !!document.querySelector('#sg-btns [data-act="sg-vol"]')`, 15000, "녹음 중 음량 단추");
  await ev(`(() => {
    const r1 = document.querySelector('#sg-vol-panel input[data-vol="mrVol"]'); r1.value = "300"; r1.dispatchEvent(new Event("input", { bubbles: true })); r1.dispatchEvent(new Event("change", { bubbles: true }));
    const r2 = document.querySelector('#sg-vol-panel input[data-vol="guideVol"]'); r2.value = "140"; r2.dispatchEvent(new Event("input", { bubbles: true })); r2.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()`);
  await serverHas("vc.pref/main", "d.mrVol === 3 && d.guideVol === 1.4", "녹음 중 변경 저장");
  await waitFor(`Object.keys(TAKES).length > ${before} && location.hash.indexOf("/take/") > 0`, 40000, "녹음 끝");
  /* 설정 화면에서도 같은 값 유지 */
  await nav("#settings"); await sleep(200);
  ok(await ev(`document.querySelector('#view input[data-vol="mrVol"]').value === "300" && document.querySelector('#view input[data-vol="guideVol"]').value === "140"`), "설정 화면 동기화");
  noErrors();
});

await test(14, "측정 부족(silent) 녹음 화면의 「녹음 다시 분석」으로 기기 원음 재분석 복구", async () => {
  const sid = await withSample();
  /* 1회 정상 녹음으로 기기에 원음(rec:<id>)을 저장한 뒤, 서버 기록을 옛 silent 상태로 바꿔 재분석 흐름을 검증 */
  await nav(`#song/${sid}/sing/p1`); await sleep(300);
  await ev(`localStorage.setItem("__sing", "{}"); true`);
  const before = await ev(`Object.keys(TAKES).length`);
  await click('[data-act="sg-start"]');
  await waitFor(`Object.keys(TAKES).length > ${before} && location.hash.indexOf("/take/") > 0`, 40000, "원음 저장");
  const tid = await ev(`route().tid`);
  await ev(`(() => { const t = TAKES[${JSON.stringify(tid)}]; t.res = { silent: true, voicedMs: 1200, totalVoicedMs: 6500 }; reviewCache.delete(t.id); render(); return true; })()`);
  await sleep(150);
  ok(/판정할 목소리가 부족해요/.test(await text("#view")), "silent 안내 표시");
  ok(/목소리 자체는 6\.5초/.test(await text("#view")), "전체 목소리 vs 맞춘 구간 구분 안내");
  ok(await ev(`!!document.querySelector('[data-act="judge-again"]')`), "silent 화면에 녹음 다시 분석 버튼 있음");
  await click('[data-act="judge-again"]');
  await waitFor(`!!document.querySelector('.score .tot b')`, 15000, "재분석 후 점수 복구");
  ok(/이 기기에서 다시 분석했어요/.test(await text("#view")), "재분석 안내 표시");
  ok(await ev(`TAKES[${JSON.stringify(tid)}].res.silent === true`), "서버 원본 기록은 보존");
  noErrors();
});

await test(15, "메트로놈 — 기본 꺼짐 · 켜기 기억 · 미리듣기 박(첫 박 · 배속 · 탐색 · 정지) · 녹음 박(카운트인 안 겹침) · 녹음 중 끄기/켜기 · 320/390 탐색줄 100px", async () => {
  const sid = await withSample({});
  await ev(`window.__MET = []; window.__SCH = null;
    window.addEventListener("vc:metro", e => window.__MET.push(Object.assign({ now: VA.ctx().currentTime }, e.detail)));
    window.addEventListener("vc:schedule", e => { window.__SCH = e.detail; }); true`);
  await nav(`#song/${sid}/sing/p1`); await sleep(300);
  const btn = `#sg-btns [data-act="sg-metro"]`;
  ok(await ev(`document.querySelector('${btn}')?.getAttribute("aria-pressed") === "false"`), "처음엔 꺼짐이어야");
  await shot("15-metro-off");
  /* 꺼진 채 악보 음 듣기 → 박 없음 */
  await click('[data-act="preview-score"]'); await sleep(900);
  ok(await ev(`CMP.on && __MET.length === 0`), "꺼짐인데 박 소리: " + await ev(`__MET.length`));
  await click('[data-act="preview-score"]'); await sleep(100);
  /* 켜기 → 표시 · 이 기기에 기억 */
  await click(`[data-act="sg-metro"]`);
  ok(await ev(`localStorage.getItem("vc.metro") === "true" && document.querySelector('${btn}').getAttribute("aria-pressed") === "true"`), "켜짐 표시 · 기억");
  await shot("15-metro-on");
  /* 악보 음 1배 — 박 간격 = ♩(90 → 667ms) · 첫 박은 마디 시작에서만 · 들리는 시각 = 악보 음 예약 시계 */
  const check = `(rate => { const tl = tlOf(songOf(${JSON.stringify(sid)})), E = __MET.filter(e => !e.run), bad = [];
    E.forEach((e, i) => { const o = tl.occ.find(o => e.ms >= o.startMs - 1 && e.ms < o.startMs + o.lenMs - 1); if (!o || e.down !== Math.abs(e.ms - o.startMs) < 1) bad.push("첫박 " + e.ms);
      if (i && Math.abs((e.ms - E[i - 1].ms) - 666.67) > 1) bad.push("간격 " + (e.ms - E[i - 1].ms));
      if (i && Math.abs((e.at - E[i - 1].at) - 0.66667 / rate) > 0.03) bad.push("시각 " + (e.at - E[i - 1].at).toFixed(3)); });
    if (!E.length) bad.push("박 없음"); return bad; })`;
  await ev(`__MET.length = 0; true`);
  await click('[data-act="preview-score"]');
  await waitFor(`__MET.length >= 5`, 8000, "1배 박 5개");
  let bad = await ev(`${check}(1)`);
  ok(!bad.length, "1배 박: " + bad.join(", "));
  ok(await ev(`__MET.some(e => e.down) && __MET.every(e => Math.abs(e.at - (CMP.t0 + (e.ms - CMP.ms0) / 1000 / CMP.playRate)) < 0.01 || e.at >= e.now - 0.001)`), "박 시각이 악보 음 시계와 다름");
  /* 0.5배 — 같은 위치에서 다시 예약, 간격 두 배 */
  await ev(`__MET.length = 0; (r => { r.value = "0.5"; r.dispatchEvent(new Event("change", { bubbles: true })); })(document.querySelector("#sg-foot .cmp-rate")); true`);
  await waitFor(`__MET.length >= 3`, 8000, "0.5배 박 3개");
  bad = await ev(`${check}(0.5)`);
  ok(!bad.length, "0.5배 박: " + bad.join(", "));
  await ev(`(r => { r.value = "1"; r.dispatchEvent(new Event("change", { bubbles: true })); })(document.querySelector("#sg-foot .cmp-rate")); true`);
  /* 정지 → 더 안 남, 예약도 비움 */
  await click('[data-act="preview-score"]'); await sleep(80);
  const n0 = await ev(`__MET.length`);
  await sleep(1200);
  ok(await ev(`!CMP.on && __MET.length === ${n0} && VA.metroInfo() === null`), "정지 뒤 박이 남음: " + await ev(`JSON.stringify(VA.metroInfo())`));
  /* 중간 탐색 — 4자리 첫 박으로 옮겨 듣기 → 그 박부터, 첫 박 강조 */
  const seek = await ev(`(() => { const el = document.getElementById("sg-foot"), o = tlOf(songOf(${JSON.stringify(sid)})).occ.find(o => o.pos === 4), r = el.querySelector(".cmp-range");
    r.value = String(Math.round(o.startMs - +el.dataset.from)); r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); return +el.dataset.from + +r.value; })()`);
  await ev(`__MET.length = 0; true`);
  await click('[data-act="preview-score"]');
  await waitFor(`__MET.length >= 2`, 8000, "탐색 뒤 박");
  ok(await ev(`__MET[0].ms >= ${seek} - 1 && __MET[0].ms < ${seek} + 700 && __MET.some(e => e.down)`), "탐색 위치부터 아님: " + await ev(`JSON.stringify(__MET.slice(0, 2))`));
  await click('[data-act="preview-score"]'); await sleep(100);
  /* 녹음(반주 없음 · 악보 음) — 박은 첫 음 자리부터 끝 전까지, 카운트인 · 앞 여유 딸깍과 안 겹침, 같은 시계 */
  await ev(`__MET.length = 0; localStorage.setItem("__sing", "{}"); true`);
  const before = await ev(`Object.keys(TAKES).length`);
  await click('[data-act="sg-start"]');
  await waitFor(`SING.st === "run" && __SCH && __MET.some(e => e.run)`, 15000, "녹음 박 예약");
  ok(await ev(`!!document.querySelector('#sg-btns [data-act="sg-metro"][aria-pressed="true"]')`), "녹음 중에도 켜짐 단추");
  await shot("15-metro-rec");
  bad = await ev(`(() => { const d = __SCH, sp = SING.span, tl = tlOf(songOf(${JSON.stringify(sid)})), E = __MET.filter(e => e.run), bad = [];
    const want = VCSONG.beatGrid(songOf(${JSON.stringify(sid)}), tl, Math.max(sp.startMs, sp.anchorMs - 1), sp.endMs);
    if (E.length !== want.length) bad.push("개수 " + E.length + "/" + want.length);
    E.forEach(e => { if (e.ms < sp.anchorMs - 1) bad.push("앞 여유 겹침 " + e.ms); if (e.ms >= d.END) bad.push("끝 뒤 " + e.ms);
      if (Math.abs(e.at - (d.T + (e.ms - d.S0) / 1000)) > 0.002) bad.push("시계 " + e.ms); });
    if (!E.some(e => e.down)) bad.push("첫 박 없음"); return bad; })()`);
  ok(!bad.length, "녹음 박: " + bad.join(", "));
  await waitFor(`Object.keys(TAKES).length > ${before} && location.hash.indexOf("/take/") > 0`, 40000, "녹음 끝");
  ok(await ev(`VA.metroInfo() === null`), "녹음 끝난 뒤 박이 남음");
  ok(await ev(`(t => t && t.res && !t.res.silent && t.res.pitch >= 80)(Object.values(TAKES).sort((a, b) => a.at < b.at ? 1 : -1)[0])`), "메트로놈 켠 녹음의 채점이 깨짐: " + await ev(`JSON.stringify((Object.values(TAKES).sort((a, b) => a.at < b.at ? 1 : -1)[0] || {}).res?.pitch)`));
  /* 녹음 중 끄기 → 남은 박 지움 · 다시 켜기 → 지금부터 다시 예약 */
  await nav(`#song/${sid}/sing/p1`); await sleep(300);
  await click('[data-act="sg-start"]');
  await waitFor(`SING.st === "run" && VA.metroInfo() && VA.metroInfo().pending > 3`, 15000, "녹음 박 예약 2");
  await click(`#sg-btns [data-act="sg-metro"]`);
  ok(await ev(`VA.metroInfo() === null && localStorage.getItem("vc.metro") === "false" && document.querySelector('#sg-btns [data-act="sg-metro"]').getAttribute("aria-pressed") === "false"`), "녹음 중 끄기: " + await ev(`JSON.stringify(VA.metroInfo())`));
  await click(`#sg-btns [data-act="sg-metro"]`);
  ok(await ev(`(i => i && i.run && i.pending > 0)(VA.metroInfo()) && __MET.filter(e => e.run).slice(-1)[0].at > VA.ctx().currentTime - 0.07`), "녹음 중 다시 켜기");
  /* 320 — 녹음 중 단추 줄 넘침 없음 · 44px */
  await emu(320, 700, false); await sleep(150);
  bad = await ev(`(() => { const W = document.documentElement.clientWidth, o = []; if (document.documentElement.scrollWidth > W + 1) o.push("넘침");
    document.querySelectorAll("#sg-btns > *").forEach(e => { const r = e.getBoundingClientRect(); if (r.right > W + 1) o.push("밖 " + e.textContent.trim()); if (e.matches(".btn,.iconbtn") && r.height < 43.5) o.push("작음 " + e.textContent.trim()); }); return o; })()`);
  ok(!bad.length, "320 녹음 중: " + bad.join(", "));
  await click('[data-act="sg-stop"]');
  await waitFor(`SING.st === "ready" && !VA.busy()`, 40000, "멈춤");   /* 시작 직후 멈추면 판정 없이 준비로 돌아온다 */
  ok(await ev(`VA.metroInfo() === null`), "멈춘 뒤 박이 남음");
  await nav(`#song/${sid}/sing/p1`); await sleep(300);
  bad = await ev(`(() => { const W = document.documentElement.clientWidth, o = []; if (document.documentElement.scrollWidth > W + 1) o.push("넘침");
    document.querySelectorAll("#sg-btns > *").forEach(e => { const r = e.getBoundingClientRect(); if (r.right > W + 1) o.push("밖 " + e.className); if (e.matches(".btn,.iconbtn") && r.height < 43.5) o.push("작음 " + e.className); }); return o; })()`);
  ok(!bad.length, "320 녹음 전: " + bad.join(", "));
  /* 좁은 화면 — 탐색줄(범위 막대)이 줄어 사라지지 않음(실측 390 에서 13px · 320 에서 0px 이던 것) · 메트로놈 이름이 보임 · 가사 칸 화면 안 */
  const narrow = `(() => { const o = [], r = document.querySelector("#sg-btns .cmp-range"), m = document.querySelector('#sg-btns [data-act="sg-metro"]'), k = document.getElementById("sg-kara");
    const w = r ? r.getBoundingClientRect().width : 0; if (w < 100) o.push("범위 막대 " + Math.round(w) + "px");
    if (!m || !/메트로놈/.test(m.innerText) || m.getBoundingClientRect().height < 43.5) o.push("메트로놈 단추 " + (m && m.innerText));
    if (k && k.getBoundingClientRect().height > 0 && k.getBoundingClientRect().top >= document.getElementById("sg-foot").getBoundingClientRect().top) o.push("가사가 바닥 단추에 가림");
    return o; })()`;
  bad = await ev(narrow);
  ok(!bad.length, "320 탐색줄: " + bad.join(", "));
  await emu(390, 844, false); await nav(`#song/${sid}/sing/p1`); await sleep(300);
  bad = await ev(narrow);
  ok(!bad.length, "390 탐색줄: " + bad.join(", "));
  await emuOff();
  /* 이탈 — 듣는 중 다른 화면으로 가면 박도 끝 */
  await click('[data-act="preview-score"]'); await waitFor(`VA.metroInfo() !== null`, 5000, "듣기 박");
  await nav(`#song/${sid}`); await sleep(400);
  ok(await ev(`VA.metroInfo() === null`), "화면 이탈 뒤 박이 남음");
  /* 원곡(파일 재생) 미리듣기 — 실제 재생 위치를 따라감 · 재생 중 0.75배로 바꾸면 남은 박 다시 예약 · 일시정지 → 잔여 없음 */
  await nav(`#song/${sid}`); await sleep(300);
  { const doc = await P.send("DOM.getDocument", { depth: -1 }), n = await P.send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: "#orig-row input[type=file]" });
    await P.send("DOM.setFileInputFiles", { nodeId: n.nodeId, files: [mrWav()] }); }
  await waitFor(`have("orig:${sid}")`, 8000, "원곡 들어감");
  await nav(`#song/${sid}/sing/p1`); await sleep(400);
  await ev(`__MET.length = 0; true`);
  await click('[data-act="orig-first"]');
  await waitFor(`CMP.on && CMP.k === "orig" && __MET.length >= 4`, 10000, "원곡 박 4개");
  const fileCheck = rate => ev(`(() => { const E = __MET.filter(e => !e.run), tl = tlOf(songOf(${JSON.stringify(sid)})), bad = [];
    E.forEach((e, i) => { const o = tl.occ.find(o => e.ms >= o.startMs - 1 && e.ms < o.startMs + o.lenMs - 1); if (!o || e.down !== Math.abs(e.ms - o.startMs) < 1) bad.push("첫박 " + e.ms);
      if (i && Math.abs((e.ms - E[i - 1].ms) - 666.67) > 1) bad.push("간격 " + Math.round(e.ms - E[i - 1].ms));
      if (i && Math.abs((e.at - E[i - 1].at) - 0.66667 / ${rate}) > 0.06) bad.push("시각 " + (e.at - E[i - 1].at).toFixed(3)); });
    const p = CMP.player, now = CMP.clock.songMs(p.currentTime * 1000), next = E.filter(e => e.at > VA.ctx().currentTime);
    return { bad, n: E.length, lag: next.length ? Math.round(((next[0].at - VA.outputTime(VA.ctx())) * ${rate} * 1000) - (next[0].ms - now)) : null }; })()`);
  let fc = await fileCheck(1);
  ok(!fc.bad.length, "원곡 1배 박: " + fc.bad.join(", "));
  await ev(`__MET.length = 0; (r => { r.value = "0.75"; r.dispatchEvent(new Event("change", { bubbles: true })); })(document.querySelector("#sg-foot .cmp-rate")); true`);
  await waitFor(`CMP.on && CMP.player.playbackRate === 0.75 && __MET.length >= 3`, 10000, "원곡 0.75배 박");
  fc = await fileCheck(0.75);
  ok(!fc.bad.length, "원곡 0.75배 박: " + fc.bad.join(", "));
  await ev(`(r => { r.value = "1"; r.dispatchEvent(new Event("change", { bubbles: true })); })(document.querySelector("#sg-foot .cmp-rate")); true`);
  await click('[data-act="orig-first"]'); await sleep(100);
  ok(await ev(`!CMP.on && VA.metroInfo() === null`), "원곡 일시정지 뒤 박이 남음");
  noErrors();
});

await test(16, "녹음 기록 · 내 음정 그래프 — 판정 직후 선 · 틀린 음 표시(↑↓ 늦/빠) · 누르면 설명 · 그 음 다시 듣기 · 앞뒤 구간 · 재생 따라가기 · ★ 다시 열어도 유지 · 거르기 · 채점 단계 다시 매김 · 가짜 선 없음 · 320", async () => {
  const sid = await withSample();
  await emu(390, 844, false);
  /* 전체 부르기 — 3자리 −90¢ · 10자리 +85¢ · 5자리 220ms 늦게 */
  const A = await sing(sid, "all", { cents: { 3: -90, 10: 85 }, late: { 5: 220 } });
  await waitFor(`document.getElementById("pg-lane") && PGD && PGD.tid === ${JSON.stringify(A)}`, 4000, "판정 화면 그래프");
  await waitFor(`PGD.line && PGD.line.src === "trk"`, 6000, "녹음 때 남긴 선(trk)");
  const iss = await ev(`PGD.issues.map(x => (x.p ? (x.n.cents > 0 ? "↑" : "↓") : "") + (x.q ? (x.n.onsetMs > 0 ? "늦" : "빠") : "") + x.n.pos)`);
  ok(iss.some(x => /↑.*10$/.test(x)) && iss.some(x => /↓.*3$/.test(x)) && iss.some(x => /늦5$/.test(x)), "틀린 음 표시 " + iss.join(","));
  ok(await ev(`PGD.hits.length >= 1 && PGD.meas.length >= 6`), "그래프 위 표시 · 마디 띠");
  ok(await ev(`!!document.querySelector('a[href="#log/${sid}/t/${A}"]')`), "판정 화면 → 녹음 기록 단추");
  /* 그래프 위 표시를 누르면 설명 칸 — 방향 · 수치 · 그 음 다시 듣기 */
  const tapped = await ev(`(() => { const cv = document.getElementById("pg-lane"), r = cv.getBoundingClientRect(), h = PGD.hits[0], o = { clientX: r.left + h.x, clientY: r.top + h.y, isPrimary: true, pointerId: 7, button: 0, bubbles: true };
    cv.dispatchEvent(new PointerEvent("pointerdown", o)); cv.dispatchEvent(new PointerEvent("pointerup", o)); return PG.sel === h.k; })()`);
  ok(tapped, "표시를 눌러도 고르지 않음");
  const det = await text("#pg-hit");
  ok(/(높아요|낮아요|늦어요|빨라요)/.test(det) && /(센트|반음|ms)/.test(det), "설명 칸 " + det.slice(0, 120));
  ok(await ev(`!!document.querySelector('#pg-hit [data-act="pg-play"][data-preview^="rec:"]') && !!document.querySelector('#pg-hit [data-act="pg-play"][data-preview="score"]')`), "그 음 다시 듣기 단추");
  await ev(`document.getElementById("pg").scrollIntoView(); true`); await shot("390-take-graph");
  await click('#pg-hit [data-act="pg-play"][data-preview="score"]');
  await waitFor(`CMP.on && CMP.el && CMP.el.id === "pg-hit"`, 4000, "그 음만 듣기");
  ok(await ev(`(() => { const el = document.getElementById("pg-hit"), n = pgNowMs(); return n >= +el.dataset.from - 1 && n <= +el.dataset.to + 1; })()`), "듣는 자리가 그래프 지금 줄과 안 맞음");
  await click('#pg-hit [data-act="pg-play"][data-preview="score"]'); ok(await ev(`!CMP.on`), "다시 누르면 멈춤");
  /* 칩 목록 · 다음 틀린 음 */
  ok(await ev(`document.querySelectorAll("#pg-issues .pg-chip").length >= 1`), "틀린 음 칩");
  /* 앞뒤 구간 — 멈춰 있으면 아래 바꿔 듣기 위치도 같이 */
  const i0 = await ev(`PG.i = 0, pgPaint(true), PG.i`);
  await click('#pg [data-act="pg-nav"][data-d="1"]');
  ok(await ev(`PG.i > ${i0} && Math.abs(+document.querySelector(".cmp.dock").dataset.ms - (PGD.win.from - 150)) < 2`), "뒤 구간 · 재생 위치");
  /* 듣는 중엔 지금 줄이 창을 넘으면 다음 구간으로 */
  await ev(`(() => { const m = document.querySelector(".cmp.dock"), last = PGD.meas[PGD.meas.length - 1]; cmpPlay(m, "score", last.startMs - 200); return true; })()`);
  await waitFor(`CMP.on && PGD.win.j === PGD.meas.length - 1`, 4000, "재생 따라 마지막 구간으로");
  await ev(`cmpOff(); true`);
  /* 곡 화면 · 부르기 화면 · 판정 화면에서 기록으로 */
  await nav(`#song/${sid}`); ok(await ev(`/녹음 기록 1/.test((document.querySelector('a[href="#log/${sid}"]') || {}).textContent || "")`), "곡 화면 「녹음 기록 N」");
  await nav(`#song/${sid}/sing/all`); ok(await ev(`!!document.querySelector('#sg-opts a[href="#log/${sid}/t/${A}"]')`), "부르기 화면 → 이 구간 마지막 녹음 그래프");
  await nav(`#song/${sid}/sing/p3`); ok(await ev(`!!document.querySelector('#sg-opts a[href="#log/${sid}"]')`), "부르기 화면(이 구간 녹음 없음) → 녹음 기록");
  const B = await sing(sid, "p3", {});
  /* 기록 — 목록 2줄 · 고른 줄 · ★ */
  await nav(`#log/${sid}/t/${A}`); await sleep(200);
  ok(await ev(`document.querySelectorAll(".heat .hrow").length === 2 && document.querySelector(".hrow.on .hsel").dataset.tid === ${JSON.stringify(A)} && PGD.tid === ${JSON.stringify(A)}`), "기록 목록 · 고른 녹음");
  await ev(`scrollTo(0, 400); true`);
  await click(`.hsel[data-tid="${B}"]`);
  ok(await ev(`location.hash.endsWith("/t/${B}") && PGD.tid === ${JSON.stringify(B)} && document.querySelector(".hrow.on .hsel").dataset.tid === ${JSON.stringify(B)}`), "줄 눌러 다른 녹음 그래프");
  await ev(`scrollTo(0, 0); true`); await shot("390-log-graph");
  await click(`.hrow [data-act="take-star"][data-tid="${A}"]`);
  await serverHas("vc.pref/main", `(d.takeStars || []).includes(${JSON.stringify(A)})`, "★ 서버 저장");
  ok(await ev(`!!TAKES[${JSON.stringify(A)}] && JSON.stringify(TAKES[${JSON.stringify(A)}]).indexOf("star") < 0`), "★ 이 녹음 문서를 건드림");
  await click('[data-act="log-f"][data-v="1"]');
  ok(await ev(`document.querySelectorAll(".heat .hrow").length === 1`), "★ 거르기");
  await P.send("Page.reload"); await waitFor(`typeof LIVE !== "undefined" && LIVE.song && LIVE.take && LIVE.pref`, 10000, "다시 열기");
  await nav(`#log/${sid}`); await sleep(300);
  ok(await ev(`document.querySelectorAll(".heat .hrow").length === 1 && document.querySelector('.hrow .hstar.on[data-tid="${A}"]') && PGD.tid === ${JSON.stringify(A)}`), "다시 열어도 ★ · 거르기 유지");
  await click('[data-act="log-f"][data-v=""]'); await click(`.hrow [data-act="take-star"][data-tid="${A}"]`);
  await serverHas("vc.pref/main", `!(d.takeStars || []).includes(${JSON.stringify(A)})`, "★ 빼기 서버 저장");
  /* 채점 단계 — 판정 화면에서 초보로 → 즉시 다시 매김 · 저장된 점수 그대로 */
  const saved = (await server_("vc.take/" + A)).res.total;
  await nav(`#song/${sid}/take/${A}`);
  const mid = await ev(`viewOf(TAKES[${JSON.stringify(A)}]).res.total`), midN = await ev(`PGD.issues.length`);
  await click('[data-act="level-set"][data-v="easy"]');
  await serverHas("vc.pref/main", `d.level === "easy"`, "단계 저장");
  ok(await ev(`viewOf(TAKES[${JSON.stringify(A)}]).level === "easy" && viewOf(TAKES[${JSON.stringify(A)}]).res.total >= ${mid} && PGD.issues.length <= ${midN} && /초보/.test(document.querySelector(".score-label").textContent)`), "초보로 다시 매김");
  ok((await server_("vc.take/" + A)).res.total === saved, "저장된 점수가 바뀜");
  /* 선이 없는 녹음 — 가짜 선 대신 점 + 안내 */
  await ev(`HAVE.delete("trk:${A}"); HAVE.delete("rec:${A}"); LINEV.clear(); render(); true`); await sleep(300);
  ok(await ev(`PGD.line === null && /점으로/.test(document.getElementById("pg-src").textContent)`), "상세 선 없을 때 안내");
  /* 320 — 그래프 칸 · 기록 목록 가로 넘침 · 누를 곳 44px */
  await emu(320, 640, false);
  for (const pg of [`#song/${sid}/take/${A}`, `#log/${sid}/t/${A}`]) {
    await nav(pg); await sleep(250);
    const bad = await ev(`(() => { const out = [], W = document.documentElement.clientWidth; if (document.documentElement.scrollWidth > W + 1) out.push("가로 넘침");
      document.querySelectorAll("#pg button, #pg a, #lg-list button, #lg-list a, #lg-list select").forEach(e => { const b = e.getBoundingClientRect(); if (!b.width) return; if (b.height < 43.5) out.push("작음 " + Math.round(b.height) + " " + e.textContent.trim().slice(0, 10)); if (b.right > W + 1) out.push("밖 " + e.textContent.trim().slice(0, 10)); }); return out; })()`);
    ok(!bad.length, pg + ": " + bad.slice(0, 6).join(" / "));
  }
  await emuOff();
  noErrors();
});

chrome.close(); server.close();
const fails = results.filter(r => r[2] !== "통과");
console.log(`\n보컬 코치 화면: ${results.length - fails.length} 통과 · ${fails.length} 실패`);
process.exit(fails.length || process.exitCode ? 1 : 0);
