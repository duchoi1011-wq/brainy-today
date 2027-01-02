#!/usr/bin/env node
/* 앱 안 영상 작은 창 도우미(src/video-float.js) 회귀 — 가짜 화면 · 가짜 iframe · 가짜 video 만, 브라우저 · 바깥 연결 없음.
   1 신뢰 주소만 연결(youtube · youtube-nocookie embed 11자) 2 작은 창 = 영상만 + 누르면 뜨는 원형 단추(✕ · 원래 화면 · 10초 뒤로 · 재생/멈춤 · 10초 앞으로) · 답 전엔 ✕ · 원래 화면만
   3 받는 말은 그 출처 + 그 iframe 창만 4 시점 · 진행 막대 · 원래 링크 따라가기 · ±10초(처음 · 끝 경계) 5 막힌 영상(150) = ✕ · 원래 화면만 · 크게 보기 ▣ 자리는 YouTube 보기로
   6 지원(Document PiP, 크게 보기 ▣) = 같은 시점 다른 창 · 앱 쪽 멈춤 · 닫으면 그 시점부터 이어 재생 7 거절되면 YT ↗ 로 바뀌고 다시 묻지 않음
   8 닫기(clear)는 다른 창도 닫고 더는 듣지 않음 9 끌기 — 6px 넘게 움직여야 · 포인터 잡기 · 위아래 화면 안 · 좌우로 밀면 옆으로 숨김(탭) · 끈 뒤 누름 버림 · 작은 창 아닐 땐 안 끎 · 화살표 키
   9b 누름 — 한 번 = 단추 잠깐(0.32초 뒤부터 눌림 · 3초 뒤 사라짐) · 두 번 = 창 크기 · 단추 위 누름은 단추가
   10 받아 둔 파일(video) = currentTime ±10초 · 재생/멈춤 · 경계 · 오류면 ✕ · 원래 화면만 11 세 앱 조립본에 한 번씩 · 작은 창 CSS(메뉴 숨김 · 끌기 판 · 원형 단추 · 숨김 탭) · 홈 자동 작은 창
   돌리기: python3 build.py && node tests/home/video-float.cjs */
"use strict";
const path = require("path"), fs = require("fs"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log("✗ " + m); } };

class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.parentElement = null; this.attrs = {}; this.style = {}; this.L = {}; this.className = ""; this.hidden = false; this.textContent = ""; this.innerHTML = ""; this.rect = { left: 100, top: 100, width: 320, height: 180 };
    this.dataset = {};
    const me = this, has = c => me.className.split(" ").includes(c);
    this.classList = { add: (...cs) => { for (const c of cs) if (!has(c)) me.className = (me.className + " " + c).trim(); }, remove: (...cs) => { me.className = me.className.split(" ").filter(x => x && !cs.includes(x)).join(" "); }, contains: has,
      toggle: (c, on) => { on = on === undefined ? !has(c) : !!on; if (on) me.classList.add(c); else me.classList.remove(c); return on; } }; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(t, f) { (this.L[t] ||= []).push(f); }
  removeEventListener(t, f) { this.L[t] = (this.L[t] || []).filter(x => x !== f); }
  fire(t, ev) { const e = Object.assign({ target: this, type: t, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, stopImmediatePropagation() { this.stopped = true; } }, ev || {}); for (const f of [...(this.L[t] || [])]) { if (e.stopped) break; f(e); } return e; }
  click() { this.fire("click"); }
  append(...k) { for (const c of k) { c.remove(); c.parentElement = this; this.children.push(c); } }
  before(c) { const p = this.parentElement; c.remove(); c.parentElement = p; p.children.splice(p.children.indexOf(this), 0, c); }
  remove() { const p = this.parentElement; if (p) { p.children = p.children.filter(x => x !== this); this.parentElement = null; } }
  replaceWith(c) { const p = this.parentElement; c.remove(); c.parentElement = p; p.children[p.children.indexOf(this)] = c; this.parentElement = null; }
  get isConnected() { let p = this; while (p.parentElement) p = p.parentElement; return p === body; }
  all() { return this.children.flatMap(c => [c, ...c.all()]); }
  querySelectorAll(sel) { const cls = sel.split(",").map(s => s.trim().replace(/^\./, "")); return this.all().filter(e => e.className.split(" ").some(c => cls.includes(c))); }
  getBoundingClientRect() { const r = this.rect; return { ...r, right: r.left + r.width, bottom: r.top + r.height }; }
  get offsetWidth() { return this.rect.width; } get offsetHeight() { return this.rect.height; }
  closest(sel) { const cls = sel.split(",").map(x => x.trim().replace(/^\./, "")); for (let p = this; p; p = p.parentElement) if (p.className.split(" ").some(c => cls.includes(c))) return p; return null; }
  setPointerCapture(id) { this.cap = id; } releasePointerCapture() { this.cap = null; }
  hasAttribute(k) { return k in this.attrs; }
  focus() { focused = this; }
  contains(x) { for (let p = x; p; p = p.parentElement) if (p === this) return true; return false; }
}
const body = new El("body");
let focused = null;
const winL = {};
const sent = [];
let NOW = 1e6, T = [], tid = 0;   // 가짜 시계 · 미뤄 둔 일(flush 로 돌림)
const flush = (ms = Infinity) => { const due = T.filter(t => t.ms <= ms); T = T.filter(t => t.ms > ms); due.forEach(t => t.f()); };
const ctx = {
  document: { createElement: t => new El(t), documentElement: { clientWidth: 390 } }, innerWidth: 390, innerHeight: 844, Date: { now: () => NOW },
  location: { origin: "https://brainy.example", href: "https://brainy.example/brainy-today/home/" },
  addEventListener: (t, f) => (winL[t] ||= []).push(f),
  removeEventListener: (t, f) => { winL[t] = (winL[t] || []).filter(x => x !== f); },
  setInterval: () => 0, clearInterval() {}, setTimeout: (f, ms) => { T.push({ f, ms, id: ++tid }); return tid; }, clearTimeout: id => { T = T.filter(t => t.id !== id); },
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
const M = { on: true, back: 0, close: 0, moves: [] };   // 작은 창 상태 · 원래 화면 · 닫기 누른 횟수 · 놓은 자리
function player(src, tag) {   // 재생기 하나(win): 줄(bar: [before]) + 영상 칸(box: [iframe|video]) + 작은 창(끌기 판 · 단추 층 · 숨김 탭)
  body.children = [];
  const win = new El("div"), bar = new El("div"), before = new El("button"), box = new El("div"), fr = new El(tag || "iframe");
  bar.append(before); win.append(bar, box); body.append(win);
  fr.src = src; fr.title = "시범 영상"; fr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; fr.referrerPolicy = "strict-origin-when-cross-origin";
  fr.contentWindow = { postMessage: (m, o) => sent.push([JSON.parse(m), o]) };
  VF.connect(fr); box.append(fr);
  const mb = VF.mini(win, { on: () => M.on, back: () => M.back++, close: () => M.close++, moved: (x, y, end) => M.moves.push([x, y, end]) });
  const [x, home, mid] = mb.children, [rw, pp, ff] = mid.children, tab = win.children[4];
  return { win, bar, before, box, fr, mb, x, home, mid, rw, pp, ff, tab };
}
const cmds = () => sent.filter(x => x[0].event === "command").map(x => x[0].func);
const off = b => b.getAttribute("aria-disabled") === "true";
const ytSay = (P, info) => post("https://www.youtube-nocookie.com", P.fr.contentWindow, { event: "infoDelivery", info });

// 1 신뢰 주소만
for (const bad of ["https://youtube.com.evil.example/embed/lunge000001", "https://www.youtube-nocookie.com/embed/lunge000001x", "javascript:alert(1)", "https://www.youtube.com/watch?v=lunge000001"]) {
  const P = player(bad);
  VF.tools(P.before);
  ok(P.bar.children.length === 1 && P.fr.src === bad && off(P.pp) && off(P.rw) && !off(P.home) && !off(P.x), "연결 안 함 · 주소 그대로 · ✕ · 원래 화면만 " + bad);
}
// 2 작은 창 = 영상만 + 누르면 뜨는 원형 단추 · 미지원
let P = player("https://www.youtube-nocookie.com/embed/lunge000001?start=130&autoplay=1&playsinline=1&rel=0");
const u = new URL(P.fr.src);
ok(u.searchParams.get("enablejsapi") === "1" && u.searchParams.get("origin") === "https://brainy.example" && u.searchParams.get("start") === "130", "시점 · 신호 켬 · 앱 출처 " + P.fr.src);
ok(P.mb.className === "vf-mini" && P.mb.getAttribute("role") === "group" && P.win.children.length === 5 && P.win.children[2].className === "vf-drag" && P.win.children[3] === P.mb && P.tab.className === "vf-tab" && P.tab.hidden, "작은 창 = 끌기 판 + 단추 층 + (숨었을 때만) 탭 — 바깥 도구 줄 없음");
ok(P.mb.children.length === 3 && P.x.className === "vf-mb vf-x" && P.home.className === "vf-mb vf-home" && P.mid.className === "vf-mid" && ["vf-rw", "vf-pp", "vf-ff"].every((c, k) => P.mid.children[k].className === "vf-mb " + c && P.mid.children[k].type === "button"), "왼쪽 위 ✕ · 오른쪽 위 원래 화면 · 가운데 10초 뒤로 · 재생/멈춤 · 10초 앞으로");
ok([P.rw, P.ff, P.x, P.home].every(b => /<svg[^>]*aria-hidden="true"[^>]*fill="none" stroke="currentColor"/.test(b.innerHTML)) && /fill="currentColor"[^>]*><path d="M8 5v14l11-7z"/.test(P.pp.innerHTML) && />10</.test(P.rw.innerHTML) && />10</.test(P.ff.innerHTML) && /<rect x="3" y="5" width="18" height="14"/.test(P.home.innerHTML), "흰 SVG 아이콘(채운 ▶ · 10 · 겹친 화면)");
ok(P.rw.getAttribute("aria-label") === "10초 뒤로 — 영상이 준비되면 쓸 수 있어요" && off(P.rw) && off(P.pp) && off(P.ff), "답 오기 전 = 누를 수 없다고 표시(거짓 조작 없음) " + P.rw.getAttribute("aria-label"));
ok(!off(P.home) && !off(P.x) && /^원래 재생 화면으로/.test(P.home.getAttribute("aria-label")) && P.x.getAttribute("aria-label") === "영상 닫기", "✕ · 원래 화면은 늘 됨");
sent.length = 0; P.pp.click(); P.rw.click(); P.ff.click(); ok(!cmds().length, "준비 전 누름은 아무것도 안 보냄");
P.home.click(); ok(M.back === 1, "원래 화면 → 앱이 원래 재생 화면으로(같은 재생기)");
P.x.click(); ok(M.close === 1, "✕ → 앱이 닫음");
VF.tools(P.before);
ok(P.bar.children.length === 1, "미지원 크게 보기엔 덧붙이지 않음(원래 「YouTube에서 열기」)");
// 3 듣기 · 받기
sent.length = 0; P.fr.fire("load");
ok(sent.length === 1 && sent[0][0].event === "listening" && sent[0][1] === "https://www.youtube-nocookie.com", "듣기 요청은 그 출처로만");
post("https://evil.example", P.fr.contentWindow, { event: "infoDelivery", info: { currentTime: 999, playerState: 1 } });
post("https://www.youtube-nocookie.com", {}, { event: "infoDelivery", info: { currentTime: 999, playerState: 1 } });
ok(off(P.pp), "다른 출처 · 다른 창의 말은 무시");
// 4 시점 · 진행 막대 · 링크 따라가기 · ±10초
const orig = new El("a"); orig.href = "https://youtu.be/lunge000001?t=130"; body.append(orig);
VF.follow(orig);
ok(orig.href === "https://youtu.be/lunge000001?t=130", "시점 모르면 원래 링크 그대로");
ytSay(P, { currentTime: 200.7, playerState: 1, duration: 401.4 });
ok(!off(P.pp) && P.pp.getAttribute("aria-label") === "일시정지" && /M7 5h3.5v14H7z/.test(P.pp.innerHTML) && !off(P.rw) && !off(P.ff), "재생 중 = 일시정지 아이콘 · ±10 켜짐");
ok(orig.href === "https://www.youtube.com/watch?v=lunge000001&t=200s", "링크가 지금 시점 " + orig.href);
const prog = P.box.children.find(c => c.className === "vf-prog");
ok(prog && prog.getAttribute("aria-hidden") === "true" && prog.children[0].style.transform === "scaleX(0.5000)", "진행 막대 " + (prog && prog.children[0].style.transform));
ok(cmds().join() === "addEventListener,addEventListener", "처음 답에 상태 · 오류 알림 요청");
const seeks = () => sent.filter(x => x[0].func === "seekTo").map(x => x[0].args);
sent.length = 0; P.rw.click(); ok(JSON.stringify(seeks()) === "[[190.7,true]]", "10초 뒤로 = 재생기 시점 - 10 " + JSON.stringify(seeks()));
sent.length = 0; P.ff.click(); P.ff.click(); ok(JSON.stringify(seeks()) === "[[200.7,true],[210.7,true]]", "10초 앞으로(연달아 눌러도 쌓임) " + JSON.stringify(seeks()));
ytSay(P, { currentTime: 4, playerState: 1 });
sent.length = 0; P.rw.click(); ok(JSON.stringify(seeks()) === "[[0,true]]", "처음 근처 = 0초까지만");
ok(off(P.rw) && /처음이에요/.test(P.rw.getAttribute("aria-label")), "0초면 10초 뒤로는 못 누름");
sent.length = 0; P.rw.click(); ok(!seeks().length, "0초에서 또 뒤로 = 안 보냄");
ytSay(P, { currentTime: 395, playerState: 1 });
sent.length = 0; P.ff.click(); ok(JSON.stringify(seeks()) === "[[400.4,true]]", "끝 근처 = 끝 1초 앞까지만 " + JSON.stringify(seeks()));
ok(off(P.ff) && /끝이에요/.test(P.ff.getAttribute("aria-label")), "끝이면 10초 앞으로는 못 누름");
ytSay(P, { currentTime: 200.7, playerState: 1 });
sent.length = 0; P.pp.click(); ok(cmds().join() === "pauseVideo", "일시정지 → 정지");
post("https://www.youtube-nocookie.com", P.fr.contentWindow, { event: "onStateChange", info: 2 });
ok(P.pp.getAttribute("aria-label") === "재생" && /M8 5v14l11-7z/.test(P.pp.innerHTML), "정지 = 재생 아이콘");
sent.length = 0; P.pp.click(); ok(cmds().join() === "playVideo", "재생 → 재생");
sent.length = 0; orig.click(); ok(cmds().join() === "pauseVideo", "원본 링크는 기존 소리를 멈춤");
// 5 막힌 영상
post("https://www.youtube-nocookie.com", P.fr.contentWindow, { event: "onError", info: 150 });
ok(off(P.pp) && off(P.rw) && off(P.ff) && !off(P.home) && /못 트는 영상/.test(P.pp.getAttribute("aria-label")) && /원래 화면/.test(P.pp.getAttribute("aria-label")), "퍼가기 막힘 = ✕ · 원래 화면만(이유 표시)");
M.back = 0; P.home.click(); ok(M.back === 1, "막혀도 원래 화면은 됨");

// 6 지원 — Document PiP: 다른 창에 먼저 같은 출처 받침 페이지 → 그 안 YouTube iframe · 답은 이 앱 창으로
const wins = [];
const pipOk = { requestWindow: async (o) => {
  const wl = {}, w = { o, closed: false, close() { this.closed = true; }, addEventListener: (t, f) => (wl[t] ||= []).push(f), removeEventListener() {}, fire: t => (wl[t] || []).forEach(f => f({})),
    document: { title: "", body: new El("body"), createElement: t => new El(t) } };
  wins.push(w); return w;
} };
const tick = () => new Promise(r => setImmediate(r));
let out;
function setup() {   // 새 모듈 · ▣ 지원(크게 보기 도구 줄) · 61초 재생 중
  fresh(); VF.host("../video-host.html"); ctx.documentPictureInPicture = pipOk;
  P = player("https://www.youtube-nocookie.com/embed/lunge000001?start=130&autoplay=1");
  VF.tools(P.before);
  out = P.bar.children[0];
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
  ok(off(P.pp) && off(P.rw) && /다른 창/.test(P.pp.getAttribute("aria-label")) && !off(P.home) && out.getAttribute("aria-pressed") === "true", "다른 창일 때 작은 창 재생 · ±10 못 누름(원래 화면만) · ▣ 눌림");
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
  ok(w.closed && P.fr.style.visibility === "" && appCmds().join() === "playVideo" && P.bar.children[0].tagName === "A" && /못 틀어요/.test(P.bar.children[0].title), "그 창 오류 = 되살림 · YT ↗ " + appCmds().join());
  VF.tools(P.before);
  ok(P.bar.children.length === 1 && P.bar.children[0] === P.before, "한 번 안 되면 다시 묻지 않음(▣ 안 붙임 · 원래 링크가 맡음)");
  // 받침 페이지 실패 → 되살림 · YT ↗
  setup();
  ({ w, host } = await pipOpen());
  sent.length = 0; hostLoad(host, false);
  ok(w.closed && P.fr.style.visibility === "" && appCmds().join() === "playVideo" && P.bar.children[0].tagName === "A" && /받침 페이지/.test(P.bar.children[0].title), "받침이 안 뜨면 되살림 · YT ↗");
  // 7 거절
  setup();
  ctx.documentPictureInPicture = { requestWindow: async () => { throw new Error("NotAllowedError"); } };
  out.click(); await tick();
  const now = P.bar.children[0];
  ok(now.tagName === "A" && /열 수 없어요/.test(now.title) && focused === now && !P.fr.style.visibility, "거절 = YT ↗ 로 바뀜 · 초점");
  // 8 닫기
  ctx.documentPictureInPicture = undefined;
  VF.clear();
  ok(!(winL.message || []).length, "닫으면 더는 듣지 않음");
  // 9 끌기 — 어디를 잡아도(영상 위 끌기 판 · 단추 위) · 6px 넘게 움직여야 · 포인터 잡기 · 위아래는 화면 안 · 좌우는 밖으로 밀면 옆으로 숨기 · 끈 뒤 누름 버림
  P = player("https://www.youtube-nocookie.com/embed/lunge000001?start=5");
  const W = P.win, DR = W.children[2];
  const pe = (t, x, y, target = DR, id = 3) => ({ type: t, pointerId: id, clientX: x, clientY: y, button: 0, target, preventDefault() { this.prevented = true; } });
  const winFire = (t, e) => (winL[t] || []).slice().forEach(f => f(e));
  const has = c => W.classList.contains(c);
  M.on = true; M.moves = [];
  W.fire("pointerdown", pe("pointerdown", 150, 150, P.pp));
  winFire("pointermove", pe("pointermove", 153, 152));
  ok(!W.cap && !W.style.left && !M.moves.length, "6px 안 = 아직 끌기 아님(누름일 수 있음)");
  const m1 = pe("pointermove", 90, 400); winFire("pointermove", m1);
  ok(W.cap === 3 && m1.prevented && W.style.left === "40px" && W.style.top === "350px" && W.style.right === "auto" && W.style.bottom === "auto" && has("vf-dragging") && JSON.stringify(M.moves) === "[[40,350,false]]", "단추 위에서 잡아도 끌림 · 포인터를 잡고(iframe 경계 · 창 밖도) 잡은 곳 기준으로 따라옴 " + JSON.stringify(W.style));
  winFire("pointermove", pe("pointermove", -500, 5000));
  ok(W.style.left === (26 - 320) + "px" && W.style.top === (844 - 180 - 4) + "px" && M.moves.length === 1, "위아래는 화면 안 · 왼쪽은 탭 너비(26px)만 남기고 밖까지(그동안 자리 기억 안 함) " + JSON.stringify([W.style.left, W.style.top]));
  winFire("pointermove", pe("pointermove", 9000, -9000));
  ok(W.style.left === (390 - 26) + "px" && W.style.top === "4px", "오른쪽도 탭 너비만 남김 " + JSON.stringify([W.style.left, W.style.top]));
  W.rect = { left: 364, top: 4, width: 320, height: 180 };
  winFire("pointerup", pe("pointerup", 9000, -9000));
  ok(!W.cap && !has("vf-dragging") && has("vf-tucked") && W.dataset.vfTuck === "r" && !P.tab.hidden && /M14.5 6l-6 6 6 6/.test(P.tab.innerHTML) && W.style.left === "364px", "오른쪽 밖으로 밀고 놓으면 숨음 — 가장자리에 ‹ 탭만(영상 · 소리 그대로) " + W.className);
  ok(JSON.stringify(M.moves[M.moves.length - 1]) === "[66,4,true]" && M.moves.slice(0, -1).every(m => m[2] === false), "앱이 기억하는 자리 = 다시 나올 가장자리(화면 안) " + JSON.stringify(M.moves.slice(-2)));
  const ck = W.fire("click", { target: P.pp });
  ok(ck.stopped && ck.prevented, "끈 뒤 따라오는 누름은 버림(잡았던 단추가 눌리지 않음)");
  const ck2 = W.fire("click", { target: P.pp });
  ok(!ck2.stopped, "그다음 누름은 그대로");
  ok(!(winL.pointermove || []).length && !(winL.pointerup || []).length, "끈 뒤 창 전체 듣기를 치움");
  ok(JSON.stringify(VF.clamp(W, 10, 10)) === '{"x":364,"y":10}', "숨은 동안 앱이 자리를 다시 잡아도 숨은 자리 그대로(되돌아오지 않음)");
  W.rect = { left: 364, top: 4, width: 320, height: 180 };
  W.fire("pointerdown", pe("pointerdown", 375, 60, P.tab)); winFire("pointerup", pe("pointerup", 375, 60, P.tab));
  ok(has("vf-tucked") && !has("vf-show"), "탭 위 누름은 탭(click)이 맡음 — 단추를 띄우지 않음");
  M.moves = []; P.tab.click();
  ok(!has("vf-tucked") && P.tab.hidden && W.style.left === "66px" && JSON.stringify(M.moves) === "[[66,4,true]]" && focused === P.home, "탭 누르면 다시 나옴(그 가장자리 화면 안) · 초점은 원래 화면 단추 " + JSON.stringify(M.moves));
  // 왼쪽으로 숨기 → 작은 창이 아니게 되면 숨김은 풀림
  W.rect = { left: 66, top: 300, width: 320, height: 180 }; M.moves = [];
  W.fire("pointerdown", pe("pointerdown", 100, 350)); winFire("pointermove", pe("pointermove", -200, 350));
  W.rect = { left: -294, top: 300, width: 320, height: 180 }; winFire("pointerup", pe("pointerup", -200, 350));
  ok(has("vf-tucked") && W.dataset.vfTuck === "l" && W.style.left === "-294px" && /M9.5 6l6 6-6 6/.test(P.tab.innerHTML) && JSON.stringify(M.moves[M.moves.length - 1]) === "[4,300,true]", "왼쪽 밖 = 왼쪽에 › 탭 " + JSON.stringify(M.moves.slice(-1)));
  NOW += 1000;
  W.rect = { left: 66, top: 300, width: 320, height: 180 };
  W.fire("pointerdown", pe("pointerdown", 100, 350)); winFire("pointermove", pe("pointermove", 60, 350));
  W.rect = { left: 26, top: 300, width: 320, height: 180 }; M.moves = []; winFire("pointerup", pe("pointerup", 60, 350));
  ok(!has("vf-tucked") && W.style.left === "26px" && JSON.stringify(M.moves) === "[[26,300,true]]", "조금만 밖이면(30% 안) 숨지 않고 그 자리");
  W.rect = { left: -294, top: 300, width: 320, height: 180 };
  W.fire("pointerdown", pe("pointerdown", 10, 350)); winFire("pointermove", pe("pointermove", -300, 350)); winFire("pointerup", pe("pointerup", -300, 350));
  ok(has("vf-tucked"), "다시 숨김");
  M.on = false; VF.mini(W, { on: () => M.on, back: () => M.back++, close: () => M.close++, moved: (x, y, end) => M.moves.push([x, y, end]) });
  ok(!has("vf-tucked") && P.tab.hidden, "원래 화면 · 크게로 바뀌면 숨김 풀림");
  M.on = true; NOW += 1000;
  W.rect = { left: 100, top: 100, width: 320, height: 180 }; W.style.left = "100px";
  W.fire("pointerdown", pe("pointerdown", 150, 150)); winFire("pointerup", pe("pointerup", 151, 150));
  ok(!W.fire("click", { target: P.pp }).stopped, "끌지 않은 누름(6px 안)은 단추로 그대로");
  M.on = false; M.moves = []; W.style.left = "";
  W.fire("pointerdown", pe("pointerdown", 150, 150)); winFire("pointermove", pe("pointermove", 10, 10));
  ok(!W.style.left && !M.moves.length && !(winL.pointermove || []).length, "작은 창이 아닐 땐(크게 · 그 자리) 끌지 않음");
  M.on = true; M.moves = []; W.rect = { left: 100, top: 100, width: 320, height: 180 };
  const kd = W.fire("keydown", { key: "ArrowDown", shiftKey: true, target: P.home });
  ok(kd.prevented && W.style.top === "164px" && JSON.stringify(M.moves[0]) === "[66,164,true]" && has("vf-show"), "화살표 키로도 옮김(작은 창 단추에 초점) · 단추가 보임 " + JSON.stringify(M.moves));
  M.moves = []; W.fire("keydown", { key: "ArrowDown", target: P.fr }); ok(!M.moves.length, "단추 층 밖 화살표는 그대로");
  W.fire("keydown", { key: "+", target: P.home });
  ok(has("vf-big"), "키보드 + 로 창 확대");
  W.fire("keydown", { key: "-", ctrlKey: true, target: P.home });
  ok(has("vf-big"), "브라우저의 화면 배율 단축키는 그대로");
  W.fire("keydown", { key: "-", target: P.home });
  ok(!has("vf-big"), "키보드 - 로 원래 크기");
  // 9b 누름 — 한 번 = 단추 잠깐, 두 번 = 창 크기
  T = []; W.classList.remove("vf-show", "vf-live"); NOW += 1000; M.moves = [];
  const tap = (x, y, target = DR) => { W.fire("pointerdown", pe("pointerdown", x, y, target)); winFire("pointerup", pe("pointerup", x, y, target)); };
  W.fire("focusin", { target: P.home });
  ok(!has("vf-show"), "화면으로 돌아올 때 첫 터치 전 초점만으로 버튼을 켜지 않음");
  tap(200, 200);
  ok(has("vf-show") && !has("vf-live"), "한 번 누르면 단추가 바로 보이되 아직 안 눌림(두 번 누름의 두 번째가 단추를 누르지 않게)");
  flush(320); ok(has("vf-live"), "0.32초 뒤부터 단추가 눌림");
  flush(); ok(!has("vf-show") && !has("vf-live"), "3초 뒤 저절로 사라짐");
  NOW += 1000; tap(200, 200); W.fire("focusin", { target: P.home }); flush(320);
  ok(has("vf-show") && has("vf-live"), "떠 있는 동안 또 보이기(초점 등)가 와도 0.32초 뒤 눌림은 그대로 켜짐");
  T = []; W.classList.remove("vf-show", "vf-live"); M.moves = []; ok(!has("vf-big"), "초점은 크기를 바꾸지 않음");
  NOW += 1000; tap(200, 200); NOW += 100; tap(205, 202);
  ok(has("vf-big") && has("vf-show") && JSON.stringify(M.moves) === "[[66,100,true]]", "두 번 누르면 창 자체가 커짐(가운데 기준 · 화면 안) " + JSON.stringify(M.moves));
  NOW += 1000; tap(200, 200); NOW += 100; tap(200, 200);
  ok(!has("vf-big"), "또 두 번 = 다시 작게");
  NOW += 1000; tap(200, 200); NOW += 400; tap(200, 200);
  ok(!has("vf-big"), "간격이 길면 두 번 누름이 아님");
  T = []; W.classList.add("vf-show", "vf-live"); NOW += 1000;
  tap(200, 200); ok(has("vf-show") && T.some(t => t.ms === 320), "떠 있을 때 빈 곳 한 번 = 잠깐 뒤 감춤(두 번이면 크기)");
  flush(320); ok(!has("vf-show"), "감춤");
  T = []; W.classList.add("vf-show", "vf-live"); NOW += 1000;
  tap(200, 200, P.pp); ok(has("vf-show") && !T.length, "단추 위 누름은 단추(click)가 맡음 — 감추지 않음");
  ytSay(P, { currentTime: 50, playerState: 1, duration: 300 });
  sent.length = 0; T = []; P.ff.click(); ok(JSON.stringify(seeks()) === "[[60,true]]" && T.some(t => t.ms === 3000), "가운데 단추를 누르면 다시 3초 보임");
  T = []; W.classList.remove("vf-show", "vf-live"); M.close = 0; P.x.click(); ok(M.close === 1 && !has("vf-show"), "✕ 뒤엔 단추를 다시 띄우지 않음");
  // 10 받아 둔 파일(video) — currentTime ±10초 · 재생/멈춤 · 경계 · 오류
  const V = player("/media/ep3.mp4", "video"), v = V.fr;
  ok(v.src === "/media/ep3.mp4" && off(V.pp) && off(V.rw) && !off(V.home), "파일: 정보 받기 전 = ✕ · 원래 화면만 · 주소 그대로");
  Object.assign(v, { readyState: 1, duration: 60, currentTime: 55, paused: true, ended: false, error: null, play() { this.paused = false; this.fire("play"); return Promise.resolve(); }, pause() { this.paused = true; this.fire("pause"); } });
  v.fire("loadedmetadata");
  ok(!off(V.pp) && V.pp.getAttribute("aria-label") === "재생" && !off(V.rw) && !off(V.ff), "파일: 정보 받으면 넷 다");
  V.ff.click(); ok(v.currentTime === 59, "파일 10초 앞으로 = 끝 1초 앞까지만 " + v.currentTime);
  v.fire("seeked"); ok(off(V.ff), "파일 끝이면 앞으로 못 누름");
  v.currentTime = 25; v.fire("timeupdate"); V.rw.click(); ok(v.currentTime === 15, "파일 10초 뒤로 " + v.currentTime);
  v.currentTime = 3; v.fire("timeupdate"); V.rw.click(); ok(v.currentTime === 0, "파일 처음 근처 = 0초");
  V.pp.click(); ok(!v.paused && V.pp.getAttribute("aria-label") === "일시정지", "파일 재생");
  V.pp.click(); ok(v.paused && V.pp.getAttribute("aria-label") === "재생", "파일 멈춤");
  const fprog = V.box.children.find(c => c.className === "vf-prog"); ok(fprog, "파일도 진행 막대");
  v.error = { code: 4 }; v.fire("error");
  ok(off(V.pp) && off(V.rw) && off(V.ff) && !off(V.home) && /파일을 열지 못했어요/.test(V.pp.getAttribute("aria-label")), "파일 오류 = ✕ · 원래 화면만");
  VF.tools(V.before); ok(V.bar.children.length === 1, "파일엔 ▣(유튜브 화면 속 화면) 안 붙임");
  VF.clear(); ok(!v.L.timeupdate.length && off(V.pp), "닫으면 파일도 더는 안 들음");
  // 11 조립본 · CSS · 홈
  const css = fs.readFileSync(path.join(ROOT, "src", "video-float.css"), "utf8");
  ok(/\.vf-out\[hidden\]\{display:none!important\}/.test(css) && /\(#wpvp,#psplay,#wt-dock,#tpk-dock\)\[hidden\]\{display:none!important\}/.test(css), "숨김 규칙이 앱 · 작은 창 규칙보다 셈");
  ok(/#wpvp\[data-mode="mini"\] :is\(\.wpvp-bar,\.wpvp-foot\)/.test(css) && /#psplay\.mini :is\(\.pp-head,\.pp-mini,\.pp-marks,\.pp-foot\)/.test(css) && /#wt-dock\[data-mode="mini"\] :is\(\.wt-dh,\.wt-dc\)/.test(css) && /#tpk-dock\[data-mode="mini"\] :is\(\.tpk-bar,\.tpk-note,\.tpk-acct\)/.test(css), "네 앱 작은 창 = 위 메뉴 줄 · 아래 칸 숨김");
  ok(/\.vf-drag\{display:block;position:absolute;inset:0;z-index:1;cursor:grab;touch-action:none/.test(css) && /\.vf-back\{position:absolute;inset:0;z-index:2/.test(css) && /\.vf-mini\{\n display:block;position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0/.test(css) && /\.vf-tab\{\n display:grid;[^}]*z-index:4;width:26px;[^}]*background:#3a3c42/.test(css), "끌기 판(영상 위) < 여기서 이어 보기 < 단추 층(평소 안 보임 · 안 눌림) < 숨김 탭(진회색)");
  ok(/\.vf-show \.vf-mini\{opacity:1\}/.test(css) && /\.vf-live \.vf-mini \.vf-mb\{pointer-events:auto\}/.test(css) && /\.vf-mb\{\n[^}]*border-radius:50%;background:rgba\(255,255,255,\.2\)/.test(css), "누르면 반투명 원형 흰 단추 · 뜬 뒤에만 눌림");
  ok(/\.vf-mb\{\n[^}]*width:44px;height:44px;min-width:44px;min-height:44px/.test(css) && /\.vf-pp\{width:54px;height:54px/.test(css) && /\.vf-x\{left:6px\}/.test(css) && /\.vf-home\{right:6px\}/.test(css) && /touch-action:none;-webkit-user-select:none/.test(css), "단추 44px(재생 54) · ✕ 왼쪽 위 · 원래 화면 오른쪽 위 · 작은 창은 끌기 전용");
  ok(/\.vf-big\{width:min\(calc\(100vw - 20px\),560px\)\}/.test(css) && /width:clamp\(220px,62vw,300px\)/.test(css) && /\[data-vf-tuck="l"\] \.vf-tab\{right:0\}/.test(css) && /prefers-reduced-motion:reduce\)\{\.vf-glide\{transition:none\}/.test(css), "크게 = 화면 폭 - 20 · 평소 220~300 · 숨김 탭 쪽 · 움직임 줄이기");
  for (const f of ["home/index.html", "pose/index.html", "content-plan/index.html"]) {
    const p = path.join(ROOT, "_dev", "plain", f);   /* 올리는 조립본은 주석 · 빈칸을 뺀 것이라 글자 대조는 풀어 둔 조립본으로 */
    if (!fs.existsSync(p)) { ok(false, "조립본 없음 " + f); continue; }
    const t = fs.readFileSync(p, "utf8");
    ok(t.split("var VideoFloat = ").length === 2 && t.split(".vf-prog i{").length === 2 && t.includes("VideoFloat.mini(") && !/wpvp-grip|pp-grip|wt-grip|vf-toggle|vf-grow/.test(t), "조립본에 한 번 · 작은 창 연결 · 옛 손잡이 · 크게 아이콘 없음 " + f);
  }
  const home = fs.readFileSync(path.join(ROOT, "src", "home-wopose.js"), "utf8");
  ok(/place\(\); if \(!P \|\| P\.mode !== "slot"\) return;/.test(home) && /Date\.now\(\) - \(P\.slotAt \|\| 0\) > 800/.test(home), "홈: 굴려 벗어나면 작은 창 · 안쪽 전환을 덮어쓰지 않음");
  ok(/if \(mpos\) \{ var vw = [^}]*VideoFloat\.clamp\(pl,/.test(home) && /scroll", function \(\) \{ if \(!P \|\| P\.mode !== "mini" \|\| mpos\) return;/.test(home), "홈: 옮긴 자리는 화면 안이면 그대로 · 스크롤에도 안 옮김");
  const pose = fs.readFileSync(path.join(ROOT, "src", "pose-play.js"), "utf8");
  ok(/if \(miniAt\) p = VideoFloat\.clamp\(st, miniAt\.x, miniAt\.y\);/.test(pose) && /VideoFloat\.tools\(d\.querySelector\("\.pp-x"\)\)/.test(pose), "운동 자세: 옮긴 자리 그대로 · ▣ 는 크게 보기 도구 줄(닫기 앞)");
  console.log(bad ? `✗ ${bad}/${n} 실패` : `✓ 작은 창 도우미 ${n}개 모두 통과`);
  process.exit(bad ? 1 : 0);
})();
