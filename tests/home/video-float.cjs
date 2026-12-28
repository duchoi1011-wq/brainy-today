#!/usr/bin/env node
/* 앱 안 YouTube 작은 창 도우미(src/video-float.js) 회귀 — 가짜 화면 · 가짜 iframe 만, 브라우저 · 바깥 연결 없음.
   1 신뢰 주소만 연결(youtube · youtube-nocookie embed 11자) 2 작은 창 ▶/Ⅱ · 미지원 = YT ↗ 같은 시점 · 누르면 앱 쪽 멈춤
   3 받는 말은 그 출처 + 그 iframe 창만 4 시점 · 진행 막대 · 원래 링크 따라가기 5 막힌 영상(150) = 재생 단추 숨김 · YouTube 보기로
   6 지원(Document PiP) = 같은 시점 다른 창 · 앱 쪽 멈춤 · 닫으면 그 시점부터 이어 재생 7 거절되면 YT ↗ 로 바뀌고 다시 묻지 않음
   8 닫기(clear)는 다른 창도 닫고 더는 듣지 않음 9 세 앱 조립본에 한 번씩 · 숨김 규칙이 앱 단추 규칙보다 셈 · 홈 자동 작은 창
   돌리기: python3 build.py && node tests/home/video-float.cjs */
"use strict";
const path = require("path"), fs = require("fs"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log("✗ " + m); } };

class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parentElement = null; this.attrs = {}; this.style = {}; this.L = {}; this.className = ""; this.hidden = false; this.textContent = ""; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(t, f) { (this.L[t] ||= []).push(f); }
  removeEventListener(t, f) { this.L[t] = (this.L[t] || []).filter(x => x !== f); }
  fire(t) { for (const f of [...(this.L[t] || [])]) f({ target: this }); }
  click() { this.fire("click"); }
  append(...k) { for (const c of k) { c.remove(); c.parentElement = this; this.children.push(c); } }
  before(c) { const p = this.parentElement; c.remove(); c.parentElement = p; p.children.splice(p.children.indexOf(this), 0, c); }
  remove() { const p = this.parentElement; if (p) { p.children = p.children.filter(x => x !== this); this.parentElement = null; } }
  replaceWith(c) { const p = this.parentElement; c.remove(); c.parentElement = p; p.children[p.children.indexOf(this)] = c; this.parentElement = null; }
  get isConnected() { let p = this; while (p.parentElement) p = p.parentElement; return p === body; }
  all() { return this.children.flatMap(c => [c, ...c.all()]); }
  querySelectorAll(sel) { const cls = sel.split(",").map(s => s.trim().replace(/^\./, "")); return this.all().filter(e => e.className.split(" ").some(c => cls.includes(c))); }
  getBoundingClientRect() { return { width: 320, height: 180 }; }
  hasAttribute(k) { return k in this.attrs; }
  focus() { focused = this; }
}
const body = new El("body");
let focused = null;
const winL = {};
const sent = [];
const ctx = {
  document: { createElement: t => new El(t) },
  location: { origin: "https://brainy.example", href: "https://brainy.example/brainy-today/home/" },
  addEventListener: (t, f) => (winL[t] ||= []).push(f),
  removeEventListener: (t, f) => { winL[t] = (winL[t] || []).filter(x => x !== f); },
  setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
  URL, JSON, Number, Math, Set, String, Promise,
};
ctx.globalThis = ctx;
vm.createContext(ctx);
const SRC = fs.readFileSync(path.join(ROOT, "src", "video-float.js"), "utf8") + "\n;globalThis.VideoFloat = VideoFloat;";
let VF;
function fresh() {   // 모듈을 새로(거절 기억 없이) — 이전 모듈이 걸어 둔 듣기는 비움
  winL.message = [];
  vm.runInContext(SRC, ctx);
  VF = ctx.VideoFloat;
  return VF;
}
fresh();
const post = (origin, source, data) => { for (const f of [...(winL.message || [])]) f({ origin, source, data: JSON.stringify(data) }); };
function player(src) {   // 재생기 하나: 줄(bar: [before]) + 영상 칸(box: [iframe])
  body.children = [];
  const bar = new El("div"), before = new El("button"), box = new El("div"), fr = new El("iframe");
  bar.append(before); body.append(bar, box);
  fr.src = src; fr.title = "시범 영상"; fr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; fr.referrerPolicy = "strict-origin-when-cross-origin";
  fr.contentWindow = { postMessage: (m, o) => sent.push([JSON.parse(m), o]) };
  VF.connect(fr); box.append(fr);
  return { bar, before, box, fr };
}
const cmds = () => sent.filter(x => x[0].event === "command").map(x => x[0].func);

// 1 신뢰 주소만
for (const bad of ["https://youtube.com.evil.example/embed/lunge000001", "https://www.youtube-nocookie.com/embed/lunge000001x", "javascript:alert(1)", "https://www.youtube.com/watch?v=lunge000001"]) {
  const P = player(bad);
  VF.tools(P.before, true);
  ok(P.bar.children.length === 1 && P.fr.src === bad, "연결 안 함 · 주소 그대로 " + bad);
}
// 2 작은 창 · 미지원
let P = player("https://www.youtube-nocookie.com/embed/lunge000001?start=130&autoplay=1&playsinline=1&rel=0");
const u = new URL(P.fr.src);
ok(u.searchParams.get("enablejsapi") === "1" && u.searchParams.get("origin") === "https://brainy.example" && u.searchParams.get("start") === "130", "시점 · 신호 켬 · 앱 출처 " + P.fr.src);
VF.tools(P.before, true);
let [tg, out] = P.bar.children;
ok(tg.className === "vf-toggle" && tg.hidden && out.tagName === "A" && out.textContent === "YT ↗", "작은 창: 재생 단추(답 오기 전 숨김) + YT ↗");
ok(out.href === "https://www.youtube.com/watch?v=lunge000001&t=130s" && out.target === "_blank" && /noopener/.test(out.rel), "YT ↗ = 같은 영상 같은 시점 새 창 " + out.href);
ok(/미지원/.test(out.getAttribute("aria-label")), "미지원을 말로 알림");
ok(P.bar.children[2] === P.before, "도구는 기준 단추 앞");
VF.tools(P.before, true);
ok(P.bar.children.length === 3, "다시 그려도 한 벌");
[tg, out] = P.bar.children;
// 3 듣기 · 받기
sent.length = 0; P.fr.fire("load");
ok(sent.length === 1 && sent[0][0].event === "listening" && sent[0][1] === "https://www.youtube-nocookie.com", "듣기 요청은 그 출처로만");
post("https://evil.example", P.fr.contentWindow, { event: "infoDelivery", info: { currentTime: 999, playerState: 1 } });
post("https://www.youtube-nocookie.com", {}, { event: "infoDelivery", info: { currentTime: 999, playerState: 1 } });
ok(tg.hidden && out.href.endsWith("t=130s"), "다른 출처 · 다른 창의 말은 무시");
// 4 시점 · 진행 막대 · 링크 따라가기
const orig = new El("a"); orig.href = "https://youtu.be/lunge000001?t=130"; body.append(orig);
VF.follow(orig);
ok(orig.href === "https://youtu.be/lunge000001?t=130", "시점 모르면 원래 링크 그대로");
post("https://www.youtube-nocookie.com", P.fr.contentWindow, { event: "infoDelivery", info: { currentTime: 200.7, playerState: 1, duration: 401.4 } });
ok(!tg.hidden && tg.textContent === "Ⅱ" && tg.getAttribute("aria-label") === "영상 일시정지", "재생 중 = Ⅱ");
ok(out.href.endsWith("t=200s") && orig.href === "https://www.youtube.com/watch?v=lunge000001&t=200s", "링크가 지금 시점 " + orig.href);
const prog = P.box.children.find(c => c.className === "vf-prog");
ok(prog && prog.getAttribute("aria-hidden") === "true" && prog.children[0].style.transform === "scaleX(0.5000)", "진행 막대 " + (prog && prog.children[0].style.transform));
ok(cmds().join() === "addEventListener,addEventListener", "처음 답에 상태 · 오류 알림 요청");
sent.length = 0; tg.click(); ok(cmds().join() === "pauseVideo", "Ⅱ → 정지");
post("https://www.youtube-nocookie.com", P.fr.contentWindow, { event: "onStateChange", info: 2 });
ok(tg.textContent === "▶", "정지 = ▶");
sent.length = 0; tg.click(); ok(cmds().join() === "playVideo", "▶ → 재생");
sent.length = 0; out.fire("click"); ok(cmds().join() === "pauseVideo", "YT ↗ 누르면 앱 쪽 멈춤(소리 겹침 없음)");
sent.length = 0; orig.click(); ok(cmds().join() === "pauseVideo", "원본 링크도 기존 소리를 멈춤");
// 5 막힌 영상
post("https://www.youtube-nocookie.com", P.fr.contentWindow, { event: "onError", info: 150 });
ok(tg.hidden && P.bar.children[1].tagName === "A", "퍼가기 막힘 = 재생 단추 숨김 · YouTube 보기");
// 크게(미지원) = 원래 링크만
P = player("https://www.youtube.com/embed/lunge000001?start=5");
VF.tools(P.before, false);
ok(P.bar.children.length === 1, "미지원 크게 보기엔 덧붙이지 않음(원래 「YouTube에서 열기」)");

// 6 지원 — Document PiP: 다른 창에 먼저 같은 출처 받침 페이지 → 그 안 YouTube iframe · 답은 이 앱 창으로
const wins = [];
const pipOk = { requestWindow: async (o) => {
  const wl = {}, w = { o, closed: false, close() { this.closed = true; }, addEventListener: (t, f) => (wl[t] ||= []).push(f), removeEventListener() {}, fire: t => (wl[t] || []).forEach(f => f({})),
    document: { title: "", body: new El("body"), createElement: t => new El(t) } };
  wins.push(w); return w;
} };
const tick = () => new Promise(r => setImmediate(r));
function setup() {   // 새 모듈 · ▣ 지원 · 61초 재생 중인 작은 창
  fresh(); VF.host("../video-host.html"); ctx.documentPictureInPicture = pipOk;
  P = player("https://www.youtube-nocookie.com/embed/lunge000001?start=130&autoplay=1");
  VF.tools(P.before, true);
  [tg, out] = P.bar.children;
  post("https://www.youtube-nocookie.com", P.fr.contentWindow, { event: "infoDelivery", info: { currentTime: 61.2, playerState: 1, duration: 120 } });
}
async function pipOpen() {
  sent.length = 0; out.click(); await tick();
  const w = wins[wins.length - 1];
  return { w, host: w.document.body.children[0] };
}
function hostLoad(host, marked = true) {
  const hb = new El("body"); if (marked) hb.setAttribute("data-vf-host", "");
  host.contentDocument = { body: hb, createElement: t => new El(t) };
  host.fire("load");
  const yt = hb.children[0];
  if (yt) yt.contentWindow = { postMessage: (m, o) => sent.push([JSON.parse(m), o, "pip"]) };
  return yt;
}
const appCmds = () => sent.filter(x => !x[2] && x[0].event === "command").map(x => x[0].func);
(async () => {
  setup();
  ok(out.tagName === "BUTTON" && out.getAttribute("aria-pressed") === "false" && /화면 속 화면/.test(out.title), "지원 = ▣ 단추");
  let { w, host } = await pipOpen();
  ok(host && host.src === "https://brainy.example/brainy-today/video-host.html" && /picture-in-picture/.test(host.allow) && /position:fixed/.test(host.style.cssText) && w.o.width === 400, "다른 창엔 먼저 같은 출처 받침(about:blank 오류 153 피함) " + (host && host.src));
  ok(appCmds().includes("pauseVideo") && P.fr.style.visibility === "hidden" && P.box.children.some(c => c.className === "vf-back"), "앱 쪽 멈춤 · 여기서 이어 보기");
  ok(tg.hidden && out.getAttribute("aria-pressed") === "true", "다른 창일 때 재생 단추 숨김 · ▣ 눌림");
  const yt = hostLoad(host), pu = yt && new URL(yt.src);
  ok(yt && pu.searchParams.get("start") === "61" && pu.searchParams.get("autoplay") === "1" && pu.origin === "https://www.youtube-nocookie.com" && /autoplay/.test(yt.allow) && yt.referrerPolicy === "strict-origin-when-cross-origin", "받침 안 = 같은 영상 같은 시점 " + (yt && yt.src));
  sent.length = 0; yt.fire("load");
  ok(sent.length === 1 && sent[0][0].event === "listening" && sent[0][1] === "https://www.youtube-nocookie.com" && sent[0][2] === "pip", "그 창 영상에도 듣기 요청(그 출처로만)");
  sent.length = 0; post("https://www.youtube-nocookie.com", P.fr.contentWindow, { event: "onStateChange", info: 1 });
  ok(appCmds().join() === "pauseVideo", "앱 쪽이 다시 돌면 바로 멈춤(소리 하나)");
  post("https://evil.example", yt.contentWindow, { event: "infoDelivery", info: { currentTime: 999, playerState: 1 } });
  post("https://www.youtube-nocookie.com", yt.contentWindow, { event: "infoDelivery", info: { currentTime: 90.4, playerState: 1 } });
  sent.length = 0; w.fire("pagehide");
  ok(P.fr.style.visibility === "" && !P.box.children.some(c => c.className === "vf-back") && w.closed, "다른 창을 닫으면 앱 쪽으로 돌아옴");
  ok(JSON.stringify(sent.filter(x => !x[2]).map(x => [x[0].func, x[0].args])) === JSON.stringify([["seekTo", [90.4, true]], ["playVideo", []]]) && out.getAttribute("aria-pressed") === "false", "그 창 시점(90초 · 다른 출처 무시)부터 이어 재생 " + JSON.stringify(sent));
  // ▣ 다시 누르면 닫고 돌아옴
  ({ w, host } = await pipOpen()); hostLoad(host);
  sent.length = 0; out.click();
  ok(w.closed && P.fr.style.visibility === "" && appCmds().join() === "playVideo", "▣ 다시 = 닫고 여기서 이어 보기(답 전이면 처음 상태대로)");
  // 경합 — 받침이 뜨기 전에 닫힘 · 영상이 바뀜 → 늦게 뜬 받침은 무시
  ({ w, host } = await pipOpen()); w.fire("pagehide");
  ok(!hostLoad(host) && w.closed, "닫힌 뒤 늦게 뜬 받침엔 영상 안 넣음");
  ({ w, host } = await pipOpen());
  const old = P; P = player("https://www.youtube-nocookie.com/embed/curlvideo01?start=3");
  ok(w.closed && !hostLoad(host) && old.fr.style.visibility === "", "영상이 바뀌면 다른 창도 닫힘 · 늦은 받침 무시");
  // 그 창 영상 오류(예: 153) → 앱 재생기 되살림 · YT ↗ 유지
  setup();
  ({ w, host } = await pipOpen());
  const y2 = hostLoad(host);
  sent.length = 0;
  post("https://www.youtube-nocookie.com", y2.contentWindow, { event: "onError", info: 153 });
  ok(w.closed && P.fr.style.visibility === "" && appCmds().join() === "playVideo" && P.bar.children[1].tagName === "A" && /못 틀어요/.test(P.bar.children[1].title), "그 창 오류 = 되살림 · YT ↗ " + appCmds().join());
  VF.tools(P.before, true);
  ok(P.bar.children[1].tagName === "A", "한 번 안 되면 다시 묻지 않음");
  // 받침 페이지 실패 → 되살림 · YT ↗
  setup();
  ({ w, host } = await pipOpen());
  sent.length = 0; hostLoad(host, false);
  ok(w.closed && P.fr.style.visibility === "" && appCmds().join() === "playVideo" && P.bar.children[1].tagName === "A" && /받침 페이지/.test(P.bar.children[1].title), "받침이 안 뜨면 되살림 · YT ↗");
  // 7 거절
  setup();
  ctx.documentPictureInPicture = { requestWindow: async () => { throw new Error("NotAllowedError"); } };
  out.click(); await tick();
  const now = P.bar.children[1];
  ok(now.tagName === "A" && /열 수 없어요/.test(now.title) && focused === now && !P.fr.style.visibility, "거절 = YT ↗ 로 바뀜 · 초점");
  // 8 닫기
  ctx.documentPictureInPicture = undefined;
  VF.clear();
  ok(!(winL.message || []).length, "닫으면 더는 듣지 않음");
  // 9 조립본 · CSS · 홈
  const css = fs.readFileSync(path.join(ROOT, "src", "video-float.css"), "utf8");
  ok(/\(\.vf-out,\.vf-toggle\)\[hidden\]\{display:none!important\}/.test(css), "숨김은 앱 단추 규칙보다 셈");
  for (const f of ["home/index.html", "pose/index.html", "../content-plan/index.html"]) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) { ok(false, "조립본 없음 " + f); continue; }
    const t = fs.readFileSync(p, "utf8");
    ok(t.split("var VideoFloat = ").length === 2 && t.split(".vf-prog i{").length === 2, "조립본에 한 번 " + f);
  }
  const home = fs.readFileSync(path.join(ROOT, "src", "home-wopose.js"), "utf8");
  ok(/place\(\); if \(!P \|\| P\.mode !== "slot"\) return;/.test(home) && /Date\.now\(\) - \(P\.slotAt \|\| 0\) > 800/.test(home), "홈: 굴려 벗어나면 작은 창 · 안쪽 전환을 덮어쓰지 않음");
  console.log(bad ? `✗ ${bad}/${n} 실패` : `✓ 작은 창 도우미 ${n}개 모두 통과`);
  process.exit(bad ? 1 : 0);
})();
