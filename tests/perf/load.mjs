#!/usr/bin/env node
/* 앱 여는 속도와 무게 시험 (2027-01-01 동욱 「계속 성능에 이상이 생기던데」 — 앱 규칙 「만들 때」 44)
   조립본을 머리 없는 Chrome 으로 열어 잰다. 서버는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 실제 자료 없음.
   돌리기: node tests/perf/load.mjs [앱 …]      전후 비교: PERF_ROOT=<옛 조립본 폴더> node tests/perf/load.mjs
   재는 것: 파일 크기(원본 · 압축) · CPU 4배 느리게(폰 흉내) 열었을 때 DOMContentLoaded 와 스크립트 시간(가운데값) · JS 메모리 · 켜면서 큰 칸을 통째로 다시 그린 횟수
   시간은 그때 맥 상태를 타므로 같은 때 번갈아 잰 전후만 견준다. 통과 · 실패는 크기 한도(budget.json, build.py 도 검사)· 다시 그린 횟수 · 콘솔 예외로만 정한다. */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, extname, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";
import { SEED } from "../home/fixtures.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(process.env.PERF_ROOT || join(HERE, "..", ".."));
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const BUDGET = existsSync(join(HERE, "budget.json")) ? JSON.parse(readFileSync(join(HERE, "budget.json"), "utf8")).apps : {};
const APPS = process.argv.slice(2).length ? process.argv.slice(2) : ["home", "ad", "course", "pw", "cw", "pose", "bigrock", "vocal", "vocab", "palace", "l3", "ads", "shortcuts", "hub", "notes"];
const RUNS = +(process.env.PERF_RUNS || 3), SLOW = 4, MAX_DRAW = 12;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT + "/") || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const mid = a => !a.length ? NaN : a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const chrome = await launch();
let bad = 0;
try {
  for (const app of APPS) {
    const file = join(ROOT, app, "index.html");
    if (!existsSync(file)) { console.log(`✗ ${app} 조립본 없음`); bad++; continue; }
    const buf = readFileSync(file), gz = gzipSync(buf).length, dcl = [], scr = [], heap = [], draw = [], errs = new Set();
    for (let i = 0; i < RUNS; i++) {
      const P = await openPage(chrome.port);
      P.on("Runtime.exceptionThrown", e => errs.add((e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text).split("\n")[0]));
      P.on("Fetch.requestPaused", e => {
        const u = e.request.url;
        if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
        else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
        else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
      });
      for (const d of ["Page", "Runtime", "Performance"]) await P.send(d + ".enable");
      await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
      await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)}; window.confirm = () => true;
        window.__draw = {}; { const d = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML"); Object.defineProperty(Element.prototype, "innerHTML", { configurable: true, get: d.get, set(v) { if (String(v).length > 2000) { const k = this.id || this.className || this.tagName; window.__draw[k] = (window.__draw[k] || 0) + 1; } return d.set.call(this, v); } }); }` });
      await P.send("Emulation.setCPUThrottlingRate", { rate: SLOW });
      await P.send("Page.navigate", { url: `${BASE}/${app}/index.html${app === "pw" ? "?solo=1" : ""}` });
      /* 정말 그 앱이 떴나 — 404 나 빈 화면을 「빠르다」로 세지 않는다 */
      let up = false; for (let k = 0; k < 150 && !up; k++) { await sleep(100); up = await P.evaluate(`!!(window.BRAINY_APP && document.readyState === "complete")`).catch(() => false); }
      if (!up) { errs.add("15초 안에 앱이 안 뜸"); P.close(); break; }
      await sleep(1000);
      const t = await P.evaluate(`(() => { const n = performance.getEntriesByType("navigation")[0]; return n.domContentLoadedEventEnd - n.responseEnd; })()`);
      const m = Object.fromEntries((await P.send("Performance.getMetrics")).metrics.map(x => [x.name, x.value]));
      draw.push(await P.evaluate(`Object.entries(window.__draw).sort((a, b) => b[1] - a[1])[0] || ["", 0]`));
      dcl.push(Math.round(t)); scr.push(Math.round(m.ScriptDuration * 1000)); heap.push(m.JSHeapUsedSize / 1048576);
      await P.send("Page.close").catch(() => {}); P.close();
    }
    const dn = draw.length ? draw.reduce((a, b) => b[1] > a[1] ? b : a) : ["", 0];   /* 켜면서 같은 큰 칸을 통째로 다시 그린 횟수 — 자료가 올 때마다 그리면 여기서 드러난다 */
    if (dn[1] > MAX_DRAW && !process.env.PERF_ROOT) errs.add(`켜면서 #${dn[0]} 을 ${dn[1]}번 통째로 그림(한도 ${MAX_DRAW})`);
    const over = !process.env.PERF_ROOT && BUDGET[app === "l3" ? "desk" : app] && gz > BUDGET[app === "l3" ? "desk" : app] * 1024;
    if (over || errs.size) bad++;
    console.log(`${over || errs.size ? "✗" : "✓"} ${app.padEnd(10)} 원본 ${(buf.length / 1024).toFixed(0)}KB · 압축 ${(gz / 1024).toFixed(0)}KB · 화면 준비 ${mid(dcl)}ms · 스크립트 ${mid(scr)}ms · 메모리 ${mid(heap).toFixed(1)}MB · 큰 칸 다시 그리기 ${dn[1]}번(${dn[0]})${over ? ` · 한도 ${BUDGET[app === "l3" ? "desk" : app]}KB 넘음` : ""}${errs.size ? " · 예외: " + [...errs].slice(0, 2).join(" / ") : ""}`);
  }
} finally { chrome.close(); server.close(); }
process.exit(bad ? 1 : 0);
