#!/usr/bin/env node
/* 설명 그리기(explain-rich.js) 화면 폭 확인 — 조립한 광고 실습 · 강의 실습을 머리 없는 Chrome 으로 열어 390 · 1280 폭에서 오른쪽 넘침을 잰다.
   서버 · 맥 AI 는 가짜(tests/px/fake-supabase.js) · 바깥 연결 막음 · 꾸민 글만.  돌리기: python3 build.py && node tests/er/layout.mjs
   (문서 전체 scrollWidth 만 보면 body overflow-x:clip 에 가려 놓친다 — 2026-12-17 G3 참고서 .tb-doc 690px. 그래서 칸마다 오른쪽 끝을 잰다) */
import http from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, openPage, sleep } from "../px/cdp.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const FAKE = readFileSync(join(HERE, "..", "px", "fake-supabase.js"), "utf8");
const SHOTS = process.env.SHOTS || "";   // 폴더를 주면 화면 사진을 남긴다
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(ROOT, p);
  if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { "content-type": TYPES[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); s.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const LONG = "리마케팅캠페인전환추적픽셀설치확인용아주긴낱말입니다";   // 줄바꿈 없는 긴 용어
const RICH = [
  "방문은 늘었는데 결제가 그대로면, 사람들이 **상세페이지까지는 오지만 장바구니에서 빠지는 것**이에요.",
  "", "### 어디서 빠지나", "광고는 사람을 데려오는 일까지고, 결제는 페이지가 맡아요. " + LONG + " 같은 말도 줄이 바뀌어야 해요.",
  "", "```흐름", "🔎 검색 :: 키워드 입력 | 📱 SNS :: 피드 광고 | 🔗 블로그 :: 후기 글", "클릭 :: 상세페이지 방문", "! 장바구니 :: 여기서 많이 빠진다", "!! 결제 :: 전환", "캡션: 세 길이 결제 한 곳으로 모인다", "```",
  "", "| 지표 | 뜻 |", "|---|---|", "| 클릭률 | 본 사람 중 누른 비율 |", "| 전환율 | 방문 중 결제 비율 |",
  "", "| 채널 | 광고비 | 클릭 | 주문 | 결과당 비용 |", "|---|---|---|---|---|", "| 네이버 | 120,000 | 340 | 6 | 20,000 |",
  "", "```목록", "🖥 검색 광고 :: 네이버 · 구글 :: 찾는 사람에게 보인다", "📱 SNS 광고 :: 메타 :: 아직 모르는 사람에게 보인다", "```",
  "", "```숫자", "전환율 :: 2% :: 방문 100명 중 2명", "결과당 비용 :: 20,000원 :: 12월 평균", "```",
  "", "```막대", "# 클릭당 비용", "네이버 검색 :: 800 :: 800원", "! 쇼핑 검색 :: 400 :: 400원", "메타 :: 250 :: 250원", "주: 꾸민 숫자", "```",
  "", "```사진", "1 방문 리포트.png :: 방문 리포트 :: 유입 경로별 숫자를 봐요", "2 장바구니.png :: 장바구니 화면 :: 빠지는 단계", "```",
  "", "![방문 리포트](1 방문 리포트.png)", "여기서 유입 경로를 봐요.",
  "", "검색 → 클릭 → 방문 → 장바구니 → 결제",
  "", "출처: 네이버 도움말(https://help.example.com/x) · 교과서 이 과",
  "", "**다음 행동:** 방문 리포트에서 장바구니 단계 숫자를 확인해요."
].join("\n");
const img = (p, n) => ({ p, n, k: "img", url: BASE + "/ad/ad-icon-192.png", at: "2026-12-17 10:00" });
const CODE = "```\ncurl -s 'https://api.example.com/v1/stats?from=2026-11-11&to=2026-12-10&fields=impressions,clicks,cost,conversions,conversionValue&groupBy=campaign,adgroup,keyword'\n```";   // C1 처럼 긴 코드 한 줄 (2026-12-18 390 폭 401px)
const TB = "# 광고 참고서\n\n## 파트 요약 해설\n\n첫 문단이에요.\n\n둘째 문단이에요.\n\n![방문 리포트 화면](1 방문 리포트.png)\n여기서 경로 단추를 봐요.\n\n" + RICH + "\n\n" + CODE + "\n\n## 1. 첫 소단원\n\n### 해설\n\n" + RICH + "\n";
const talk = { at: "2026-12-17T00:00:00Z", title: "대화", past: [], turns: [{ role: "user", content: "방문이 늘었는데 왜 결제는 그대로야?", at: "2026-12-17T00:00:00Z" },
  { role: "assistant", content: RICH + '\n\n```report\n{"say":"설명했어요","done":[],"review":[],"next":"","decide":[]}\n```', at: "2026-12-17T00:00:10Z" }] };
const adTask = id => ({ id, title: "T-과 " + id, week: 1, track: "base", products: ["p1"], status: "할일", crit: [{ box: 0, t: "기준 하나", done: false }], exists: true, estimate: "1시간",
  book: { glance: RICH, memo: ["외울 것 " + LONG], more: RICH, quiz: [{ q: "문제", a: "답" }] } });
const SEED = {
  "ad.data/main": { plan: { title: "광고 실습", subtitle: "테스트", channels: { base: { short: "기반", name: "기반" } }, products: { p1: { name: "상품1", full: "상품 하나", goal: "목표", metric: "지표" } },
    order: { products: ["p1"] }, weeks: [{ week: 1, label: "첫 주" }], tracks: [{ id: "base", name: "기반" }], principles: [], budgetShare: { note: "", p1: {} },
    glossary: [{ term: "전환율", desc: "방문 중 결제 비율" }], metrics: [], metricSlots: [], learningLinks: [], boards: [], tools: [] }, tasks: [adTask("G3")], at: "2026-12-17T00:00:00Z" },
  "ad.data/media": { works: { G3: [img("4_Outputs/광고 실습 앱/결과/G3 과 G3/1 방문 리포트.png", "방문 리포트"), img("4_Outputs/광고 실습 앱/결과/G3 과 G3/2 장바구니.png", "장바구니")] } },
  "tb.page/ad-G3": { app: "ad", key: "ad-G3", md: TB, at: "2026-12-17T00:00:00Z", chars: 3000 },
  "ad.talk/G3": talk,
  "ad.talk/_ex-G3": { at: "2026-12-17T00:00:00Z", items: [{ q: "전환율이 뭐야", at: "2026-12-17T00:00:00Z", a: RICH + "\n\n용어 풀이\n- 전환율 — 방문 중 결제 비율" }] },
  "cr.data/main": { courses: [{ id: "cA", name: "강의가", full: "", study: [{ part: 1, title: "강의가 Part1" }], parts: [{ name: "Part 1", cells: [] }], listen: [], tasks: [] }], at: "2026-12-17T00:00:00Z" },
  "cr.study/cA": { name: "강의가", pages: [{ title: "강의가 Part1", part: 1, tldr: "한눈에", secs: [{ h: "★ 핵심", body: RICH }] }] },
  "cr.data/media": { works: { "강의가/칸 하나": [img("4_Outputs/강의 실습 앱/결과/강의가/칸 하나/1 방문 리포트.png", "방문 리포트")] } },
  "tb.page/course-cA-p1": { app: "course", key: "course-cA-p1", md: TB, at: "2026-12-17T00:00:00Z", chars: 3000 },
  "cr.talk/cA-b0": talk
};

const chrome = await launch();
const P = await openPage(chrome.port);
const logs = [];
P.on("Runtime.exceptionThrown", e => logs.push("예외: " + (e.exceptionDetails.exception && e.exceptionDetails.exception.description || e.exceptionDetails.text)));
P.on("Fetch.requestPaused", e => {
  const u = e.request.url;
  if (/supabase(\.min)?\.js/.test(u)) P.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(FAKE).toString("base64") }).catch(() => {});
  else if (u.startsWith(BASE)) P.send("Fetch.continueRequest", { requestId: e.requestId }).catch(() => {});
  else P.send("Fetch.failRequest", { requestId: e.requestId, errorReason: "BlockedByClient" }).catch(() => {});
});
await P.send("Page.enable"); await P.send("Runtime.enable");
await P.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
await P.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__SEED = ${JSON.stringify(SEED)};` });
const ev = x => P.evaluate(x);
async function waitFor(expr, ms = 10000, what = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await ev(`!!(${expr})`)) return; } catch (e) {} await sleep(100); }
  throw new Error("기다려도 안 됨: " + what);
}
/* 보이는 칸마다 오른쪽 끝이 창 안인가 — 옆으로 미는 칸(표 · 사진 묶음 · 코드) 안쪽은 뺀다 */
const MEASURE = `(() => {
  const W = document.documentElement.clientWidth, SCROLL = ".er-tw,.er-gal ul,.tb-tw,.ad-table-scroll,pre,.wt-chips,.px-tw,.strip,.fcs,.ex-chips,.lnav,.wt-cho,.metrics";
  const bad = [], seen = new Set();
  document.querySelectorAll(".er, .er *, .tb-doc, .tb-doc *, .lesson, .book, #wt, #wt .adbk, #wt .wt-msgs, .adex, .adex *, .md, .md *").forEach(e => {
    if (seen.has(e)) return; seen.add(e);
    if (!e.getClientRects().length) return;
    const sc = e.parentElement && e.parentElement.closest(SCROLL); if (sc) return;
    const r = e.getBoundingClientRect(); if (!r.width) return;
    if (r.right > W + 1 || r.left < -1) bad.push((e.className && e.className.baseVal === undefined ? "." + String(e.className).trim().split(/\\s+/).join(".") : e.tagName) + " " + Math.round(r.left) + "→" + Math.round(r.right));
  });
  const w = s => { const e = document.querySelector(s); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().width) : null; };
  const pp = [...document.querySelectorAll(".er > p + p")].find(e => e.getClientRects().length), top = document.querySelector(".top");
  return { W, bad: bad.slice(0, 12), nBad: bad.length, er: document.querySelectorAll(".er").length, tbDoc: w(".tb-doc"), lesson: w(".lesson"), adbk: w("#wt .adbk"),
    pgap: pp ? parseFloat(getComputedStyle(pp).marginTop) : null, head: top && top.getClientRects().length ? Math.round(top.getBoundingClientRect().height) : null,
    msgs: w("#wt-msgs") === null ? null : Math.round(document.querySelector("#wt-msgs").getBoundingClientRect().height),
    tbPics: document.querySelectorAll(".tb-doc .er-ph img, .tb-lead .er-ph img").length, raw: ((document.querySelector(".tb-doc, .tb-cmp") || {}).textContent || "").indexOf("![") >= 0,
    blocks: ["er-flow", "er-steps", "er-cards", "er-stats", "er-bars", "er-plist", "er-side", "er-src", "er-t"].filter(c => document.querySelector("." + c)) };
})()`;
const out = [];
async function check(label, width, url, ready, prep) {
  await P.send("Emulation.setDeviceMetricsOverride", { width, height: 860, deviceScaleFactor: 2, mobile: width < 700 });
  await P.send("Page.navigate", { url: BASE + url }); await sleep(300);
  await waitFor(ready, 12000, label);
  if (prep) await ev(prep);
  await sleep(500);
  const m = await ev(MEASURE);
  out.push([label, width, m]);
  console.log(`${m.nBad ? "✗" : "✓"} ${label} @${width} — 넘침 ${m.nBad} · .er ${m.er} · 그림 [${m.blocks.join(" ")}] · tb-doc ${m.tbDoc} · lesson ${m.lesson} · adbk ${m.adbk} · 문단 간격 ${m.pgap} · 머리말 ${m.head} · 대화 ${m.msgs} · 참고서 사진 ${m.tbPics}${m.raw ? " · ✗ ![ ] 글 그대로" : ""}${m.nBad ? "\n   " + m.bad.join("\n   ") : ""}`);
  if (SHOTS) { const s = await P.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }); writeFileSync(join(SHOTS, `${label}-${width}.png`.replace(/\s+/g, "_")), Buffer.from(s.data, "base64")); }
  return m;
}
for (const w of [390, 1280]) {
  await check("광고 같이 하기", w, "/ad/index.html#book/G3", `document.querySelector('#wt .tm.ai .er-flow')`);
  await check("광고 교과서 칸", w, "/ad/index.html#book/G3", `document.querySelector('#wt .adbk .tb-doc, #wt .adbk .er')`, `(() => { document.querySelector('#wt').dataset.tab = "book"; WT.paint(); document.querySelectorAll('#wt .adbk details').forEach(d => d.open = true); return true; })()`);
  await check("광고 참고서 크게", w, "/ad/index.html#book/G3/text", `document.querySelector('.tb-doc .er-flow')`, `(() => { document.querySelectorAll('.tb-doc details').forEach(d => d.open = true); return true; })()`);
  await check("강의 교과서", w, "/course/index.html#book/0", `document.querySelector('.tb-doc .er-flow')`, `(() => { document.querySelectorAll('.tb-doc details, details').forEach(d => d.open = true); return true; })()`);
}
const fail = out.filter(([, , m]) => m.nBad || m.raw || (m.pgap !== null && m.pgap < 8)).length + logs.length;
if (logs.length) console.log("콘솔 예외:\n  " + logs.slice(0, 6).join("\n  "));
console.log(fail ? `\n✗ ${fail}개 문제` : `\n✓ ${out.length}개 화면 넘침 없음`);
chrome.close(); server.close();
process.exit(fail ? 1 : 0);
