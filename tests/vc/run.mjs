#!/usr/bin/env node
/* 보컬 코치 회귀 확인 — ① 재기 · 곡 모양(node, analyze.mjs) ② 실제로 조립한 앱(vocal/index.html)을 머리 없는 Chrome 으로 연다.
   서버(Supabase) · 맥 AI 만 가짜(tests/px/fake-supabase.js). 마이크도 가짜 — 앱의 AudioContext 안에 MediaStreamDestination 을 만들어
   getUserMedia 대신 주고, 앱이 내는 「vc:schedule」(부를 음의 시계 시각)에 맞춰 꾸민 목소리(배음 있는 소리)를 부른다. 「vc:calib」엔 손뼉.
   곡은 꾸민 「연습곡 1」(src/vc-sample.js)뿐 — 실제 노래 자료는 쓰지 않는다. 바깥 연결 없음(pitchy · pdf.js 는 처음 한 번 받아 임시 폴더에 두고 거기서 준다).
   돌리기: python3 build.py && node tests/vc/run.mjs        (화면 시험 하나만: node tests/vc/run.mjs 3 · 재기만: node tests/vc/analyze.mjs)
   1 예시 곡 넣기 · 서버 저장 · 마디 지도   2 지연 맞추기(손뼉) → vc.pref   3 소절 부르기: 앞 여유의 틀린 음은 판정 밖 · +50¢ 마디 ✕ · Claude 피드백(근거 · 바꿀 한 가지 · 한계)
   4 다시 부르기(맞게) → 바꿀 곳 없음 → 맥 안 부름(규칙 29) · 기록 비교   5 소리 없음 → 점수 안 만듦   6 악보 사진 → 초안 → 헷갈린 음 확인 · MR 올리기 · 1마디 자리 자동 짐작
   7 피드백 실패 → 다시 보내기 · 한도   8 화면 390 · 1280 · 밝게 · 어둡게 — 가로 넘침 · 누를 곳 44px · 잘림 */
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
const SHOTS = process.env.VC_SHOTS || "";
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
function mrWav(){
  const sr = 16000, sec = 12, n = sr * sec, x = new Int16Array(n);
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
const chrome = await launch({ width: 390, height: 844, args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream"] });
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
    return JSON.stringify({ headline: "한 마디가 높게 떴어요", evidence: [{ m: +m, what: "‘크’ 음정", val: "+50¢", goal: "±15¢ 안" }], works: "", change: { m: +m, text: "시험 피드백 — 높은 음 앞에서 턱을 내리기" }, hope: "다음엔 ±15¢ 안", limit: "숫자만 봄" }); };
  (function () {
    var md = navigator.mediaDevices || (navigator.mediaDevices = {});
    md.getUserMedia = function () { var c = window.VA.ctx(); if (!window.__MIC) window.__MIC = c.createMediaStreamDestination(); return Promise.resolve(window.__MIC.stream); };
    function voice(at, dur, midi, cents, gain) { var c = window.VA.ctx(), f = 440 * Math.pow(2, (midi - 69 + cents / 100) / 12), g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.22 * gain, at + 0.02); g.gain.setValueAtTime(0.22 * gain, at + Math.max(0.03, dur - 0.03)); g.gain.linearRampToValueAtTime(0, at + dur); g.connect(window.__MIC);
      [1, 0.5, 0.25, 0.12].forEach(function (a, h) { var o = c.createOscillator(), k = c.createGain(); o.frequency.value = f * (h + 1); k.gain.value = a; o.connect(k); k.connect(g); o.start(at); o.stop(at + dur + 0.05); }); }
    window.addEventListener("vc:schedule", function (e) { var plan = JSON.parse(localStorage.getItem("__sing") || "{}"), d = e.detail;
      d.notes.forEach(function (n) { if (plan.silent) return; var pre = (n.at - d.T) * 1000 < -1, isSt = (n.marks || []).indexOf("stacc") >= 0;
        var cents = pre ? (plan.pre || 0) : ((plan.cents || {})[n.pos] || 0); var keep = isSt ? (plan.longStacc ? 0.9 : 0.4) : 0.85;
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
/* 예시 곡 + 지연 0 으로 시작(지연 맞추기는 시험 2가 따로 본다) */
async function withSample(local) {
  await fresh({ seed: { "vc.pref/main": { latencyMs: 0, preBars: "auto", reps: 1 } }, local });
  await click('[data-act="add-sample"]'); await waitFor(`songList().length === 1 && location.hash.indexOf("#song/") === 0`, 5000, "예시 곡 생김");
  return sid_();
}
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
  const s = await server_("vc.song/" + sid); ok(s && s.title === "연습곡 1" && s.measures.length === 8, "서버에 곡 없음");
  const labels = await ev(`[...document.querySelectorAll(".mgrid .mt .n")].map(e => e.firstChild.textContent.trim()).join(" ")`);
  ok(labels === "1 2 3 4 5 2′ 3′ 4′ 6 7 8", "펼친 지도 " + labels);
  ok(/안 부름/.test(await text(".mgrid .mt.rest")), "전주 안 부름 표시");
  ok((await text(".mgrid")).includes("스타카토"), "포인트 표시");
  /* 마디 고르기 → 소절 저장 */
  await click('.mgrid .mt[data-pos="6"]'); await click('.mgrid .mt[data-pos="8"]');
  ok(/6~4′|2′~4′/.test(await text("#view .card b")), "구간 고름 " + await text("#view .card b"));
  await click('[data-act="ph-add"]'); await sleep(200);
  ok((await server_("vc.song/" + sid)).phrases.length === 4, "소절 저장 안 됨");
  noErrors();
  await shot("390-song");
});

await test(2, "지연 맞추기 — 딸깍 8번에 손뼉 → 값 저장", async () => {
  await fresh({ seed: { "vc.pref/main": { preBars: "auto", reps: 1 } } });
  await nav("#settings"); await click('[data-act="cal-go"]');
  await waitFor(`prefOf().latencyMs != null`, 15000, "지연 값");
  const p = await server_("vc.pref/main"), ms = p && p.latencyMs;
  ok(ms != null && ms >= 0 && ms < 120 && p.latencyHits >= 6, "지연 값 이상 " + JSON.stringify(p));
  console.log(`    지연(가짜 마이크 되돌림) ${ms}ms · ${p.latencyHits}/8`);
  noErrors();
});

let SID = "", T1 = "";
await test(3, "소절 부르기 — 앞 여유 틀린 음은 판정 밖 · +50¢ 마디 ✕ · Claude 피드백(근거 · 바꿀 한 가지 · 소리 안 들음)", async () => {
  SID = await withSample();
  /* 끝 소절 = 자리 10~11. 앞 여유(자리 8 · 9)는 +80¢ 로 틀리게, 자리 10 은 +50¢ */
  T1 = await sing(SID, "p3", { pre: 80, cents: { 10: 50 } });
  const t = await server_("vc.take/" + T1);
  ok(t && t.res && !t.res.silent, "판정 없음 " + JSON.stringify(t).slice(0, 600));
  ok(t.res.measures.map(m => m.pos).join(",") === "10,11", "판정 마디 " + t.res.measures.map(m => m.pos));
  const m10 = t.res.measures.find(m => m.pos === 10), m11 = t.res.measures.find(m => m.pos === 11);
  ok(m10.st !== "ok" && m11.st === "ok", `마디 판정 10:${m10.st}(${m10.score}) 11:${m11.st}(${m11.score})`);
  const hi = t.res.notes.filter(n => n.pos === 10); ok(hi.every(n => n.cents > 35 && n.cents < 65), "+50¢ 잼 " + hi.map(n => n.cents));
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
  ok(await ev(`!!document.querySelector('.sheet a.cmp-add[href$="/check/orig"]')`), "원곡이 없는데 「원곡 넣기」 줄 없음");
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
  const T2 = await sing(SID, "p3", { gain: { 10: 2.2 } });   /* 7마디 f(세게)까지 맞게 */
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

await test(5, "소리 없음 → 「소리가 거의 안 들렸어요」 · 점수 안 만듦 · 맥 안 부름", async () => {
  if (!SID) throw new Error("3 먼저");
  const n0 = await ev(`window.__REQS.length`);
  const T3 = await sing(SID, "m11-11", { silent: true });
  const t = await server_("vc.take/" + T3);
  ok(t.res.silent === true && t.res.total == null, "소리 없음인데 점수 " + JSON.stringify(t.res).slice(0, 120));
  ok(/소리가 거의 안 들렸어요/.test(await text("#view")), "안내 없음");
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
  await click('[data-act="score-done"]'); await sleep(200);
  ok((await server_("vc.song/" + s.id)).score.status === "checked", "확인 끝 저장 안 됨");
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
  await click('[data-act="fb-retry"]'); await waitFor(`TAKES[${JSON.stringify(T)}].fb.tries === 2 && TAKES[${JSON.stringify(T)}].fb.state === "err"`, 8000, "두 번째 실패");
  await click('[data-act="fb-retry"]'); await waitFor(`TAKES[${JSON.stringify(T)}].fb.tries === 3`, 8000, "세 번째 실패");
  ok(/세 번 실패해서 멈췄어요/.test(await text("#view")) && await ev(`!document.querySelector('[data-act="fb-retry"]')`), "멈춤 안내");
  ok((await ev(`window.__REQS.filter(r => /보컬 코치 피드백/.test(r.input)).length`)) === 3, "보낸 횟수가 3이 아님");
});

await test(8, "화면 — 390 · 1280 · 밝게 · 어둡게: 가로 넘침 없음 · 누를 곳 44px · 판정 글 안 잘림", async () => {
  const sid = await withSample();
  const T = await sing(sid, "p3", { cents: { 10: 50 } });
  await waitFor(`(TAKES[${JSON.stringify(T)}].fb || {}).state === "done"`, 8000, "피드백");
  const pages = ["#today", "#songs", `#song/${sid}`, `#song/${sid}/sing/p3`, `#song/${sid}/take/${T}`, `#song/${sid}/take/${T}/m/10`, `#log/${sid}`, "#settings", "#add", `#song/${sid}/check`, `#song/${sid}/check/7`];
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
        document.querySelectorAll("#view .btn, #view .chip, #view .mt, #view a.songrow, .sheet .btn, .foot .btn, #view .hrow, #view [data-act]").forEach(e => { const b = e.getBoundingClientRect(); if (!b.width || getComputedStyle(e).visibility === "hidden") return; if (${w < 500} && b.height < 43.5 && !e.closest("details:not([open])")) out.push("작음 " + Math.round(b.height) + " " + (e.textContent || "").trim().slice(0, 14)); if (b.right > W + 1) out.push("밖 " + (e.textContent || "").trim().slice(0, 14)); });
        document.querySelectorAll(".ev .v, .st, .mark p").forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).whiteSpace !== "nowrap") out.push("잘림 " + e.textContent.slice(0, 14)); });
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
  await click('[data-act="key-fix"]'); await sleep(200);
  ok((await ev(`songList()[0].measures[0].notes.map(n => n.midi).join(",")`)) === "70,77,78,71,71,73,75,71", "고친 음");
  ok(!(await server_("vc.song/sk")).score.keyFix && !/조표를 빠뜨린/.test(await text("#view")), "카드가 남음");
  await nav("#song/sk/check/1"); ok(/시♭\(B♭4\)/.test(await text("#view")) && /도♭\(C♭5\)/.test(await text("#view")), "♭ 이름 아님");
  noErrors();
});

chrome.close(); server.close();
const fails = results.filter(r => r[2] !== "통과");
console.log(`\n보컬 코치 화면: ${results.length - fails.length} 통과 · ${fails.length} 실패`);
process.exit(fails.length || process.exitCode ? 1 : 0);
