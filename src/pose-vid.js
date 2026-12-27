/* ▶ 운동 자세 영상 규칙 한 곳(PSV) — 운동 자세 앱(pose-play.js 재생기 · 교과서 · 카드)과 Brainy 홈 「🎬 자세·영상」(home-wopose.js)이 같이 쓴다
   (2026-12-27 동욱 「운동 자세자료와 영상을 브레이닝에서 그 운동기록에서 볼수 있게 최적화로 ui세팅해」 — 홈이 같은 장면 · 같은 영상 · 같은 시점을 보이도록 계산을 여기로 옮김).
   계산만 — 화면 · 재생기는 각 앱. 자료는 ps.data/main 그대로(맥 동기화 pose_app.py) · 운동 · 자세 · 영상 이름을 코드에 넣지 않는다. node 에서도 돈다(tests/home/wopose.cjs).
   규칙(자세한 뜻은 pose-play.js 머리말): 장면 vid → 장면 출처(src)의 영상 → 자세 vid → 자세 출처의 영상 → (출처가 아예 없을 때만) 운동 첫 영상 e.yt.
   출처가 적혀 있는데 그 영상 id 를 모르면 다른 영상으로 메우지 않는다 · 시점이 영상 길이 이상이면 끝 3초 전부터(ytStart) · 유튜브 주소 · 11자 id 만. */
var PSV = (() => {
const pad = n => String(n).padStart(2, "0");
/* 보이는 자세 이름 — 위키 이름 끝 「(글)」은 떼고(채널 이름이 아니다). ★ · 기록 · 카메라 · 주소 키는 위키 이름 그대로(f["이름"]) */
const fnm = f => String((f && typeof f === "object" ? f["이름"] : f) || "").replace(/\s*\(글\)\s*$/, "");
/* 한 자세 = 장면 여러 개 — 맥 동기화가 f.scenes [{lab, img, t, pt, a, vid, src, main}] 로 묶어 준다 */
const scenesOf = f => (f && f.scenes) || [];
const mmss = s => s ? Math.floor(s / 60) + ":" + pad(s % 60) : "";
const shortOf = s => s.sec && s.sec <= 75;
const vtitle = s => String(s.title || s.raw).replace(/#\S+/g, "").replace(/\s+/g, " ").trim();   // 유튜브 제목의 #태그는 뺀다
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const ytOk = v => YT_ID.test(String(v || ""));
/* 「1:05」 · 「0:01:05」 · 「65」 · 「65초」 · 「1:05~1:20」(앞 것) → 초. 못 읽으면 null(처음부터) */
function ytSec(t){
  const s = String(t == null ? "" : t).trim(); if (!s) return null;
  const m = s.match(/(\d+):(\d{1,2})(?::(\d{1,2}))?/);
  if (m) return m[3] != null ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : (+m[1]) * 60 + (+m[2]);
  const n = s.match(/^(\d+)\s*(초|s)?$/i); return n ? +n[1] : null;
}
/* 유튜브 주소의 t · start — 「90」 · 「90s」 · 「1m30s」 · 「1h2m3s」 */
function ytUrlT(v){
  const s = String(v || "").trim(); if (!s) return null;
  if (/^\d+s?$/.test(s)) return parseInt(s, 10);
  const m = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/); return m && (m[1] || m[2] || m[3]) ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : null;
}
const YT_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com"], YT_NC = ["youtube-nocookie.com", "www.youtube-nocookie.com"];
/* 유튜브 영상 주소면 {id, t, short} — 도메인 · id 를 엄격히(아니면 null) */
function ytParse(u){
  let x; try { x = new URL(String(u || "").replace(/&amp;/g, "&")); } catch (e) { return null; }
  if (x.protocol !== "https:" && x.protocol !== "http:") return null;
  const h = x.hostname.toLowerCase(); let id = "", m;
  if (h === "youtu.be") id = x.pathname.split("/")[1] || "";
  else if (YT_HOSTS.includes(h)) { if (x.pathname === "/watch") id = x.searchParams.get("v") || ""; else if ((m = x.pathname.match(/^\/(shorts|embed|live)\/([^/]+)\/?$/))) id = m[2]; }
  else if (YT_NC.includes(h) && (m = x.pathname.match(/^\/embed\/([^/]+)\/?$/))) id = m[1];
  if (!ytOk(id)) return null;
  const hm = x.hash.match(/[#&]t=([^&]+)/);
  return { id, t: ytUrlT(x.searchParams.get("t") || x.searchParams.get("start") || (hm && hm[1])), short: /^\/shorts\//.test(x.pathname) };
}
const ytClock = s => s == null ? "" : (s >= 3600 ? Math.floor(s / 3600) + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0") : Math.floor(s / 60)) + ":" + String(s % 60).padStart(2, "0");
/* 실제로 시작할 초 — 적힌 시점(p.t)이 그 영상 길이(p.dur = 같은 영상 id 출처의 s.sec) 이상이면 끝 3초 전부터 (2026-12-24 실자료: 달리기 01:57/117초 ·
   할로우바디 00:21/21초 영상이 끝 0.3초에서 시작해 바로 끝나 보이던 것). 길이를 모르면(다른 영상 · 주소 링크) 그대로 — 다른 영상 길이로 맞추지 않는다. 보이는 시점 글은 p.t 그대로 */
const ytStart = p => { const t = (p && p.t) || 0, d = p && +p.dur; return d > 0 && t >= d ? Math.max(0, Math.floor(d) - 3) : t; };
/* 「YouTube 로그인 사용」(2026-12-24 동욱 「내 유튜브 프리미엄 연결해서 광고 없이 볼수 있게」) — 이 기기에서 고른 사람만 · 켜면 www.youtube.com/embed
   (이 브라우저에 로그인한 유튜브 계정 · 프리미엄을 유튜브가 알아볼 수 있게 — 유튜브 고객센터 7437519). 기본은 youtube-nocookie · 끄면 원래대로.
   광고 없음은 보장하지 않는다(유튜브가 정함) · 브라우저 설정 · 계정은 건드리지 않는다.
   ＋ 내 계정 칸(2026-12-25 동욱 「내앱에서 유튜브 재생에 내 아이디로그린하게 해줘 로그아웃되고 할수 있게해줘」) — 재생기 바로 아래(크게 · 사진 자리 👤):
     · 켜기 = 이 기기만(ps.ytlogin) · 다음 재생부터 계정 재생. 지금 영상은 그대로 두고 「↻ 지금 영상 내 계정으로 다시 틀기」를 준다(다시 받으면 그 장면 시점부터).
     · 끄기 = 지금 계정 재생(www.youtube.com iframe)이면 바로 youtube-nocookie 로 바꿔 다시 튼다(같은 시점) — 계정이 붙은 재생이 남지 않게.
     · 로그인 · 계정 전환 = 공식 Google 로그인 화면(accounts.google.com · service=youtube)을 새 탭으로 — 사용자가 직접. 앱은 아이디 · 비밀번호 · 쿠키를 보지 않는다.
     · 로그아웃 = 방법만 안내하고 공식 YouTube 화면(프로필 → 로그아웃)으로 보낸다. 로그아웃 주소를 직접 부르지 않는다(다른 Google 서비스까지 한꺼번에 나가므로).
     · 로그인됐는지는 앱이 알 수 없다 — 「로그인됨」을 지어 표시하지 않는다. 쿠키가 막힌 브라우저 · 맥 앱 창 · 아이폰은 「YouTube 원본에서 보기」(같은 영상 · 같은 시점). */
const YT_EMB_ACCT = "www.youtube.com", YT_EMB_NC = "www.youtube-nocookie.com";
const ytLogin = () => { try { return localStorage.getItem("ps.ytlogin") === "1"; } catch (e) { return false; } };
const ytEmbed = (id, s) => `https://${ytLogin() ? YT_EMB_ACCT : YT_EMB_NC}/embed/${encodeURIComponent(id)}?start=${s | 0}&autoplay=1&playsinline=1&rel=0`;
const ytWatch = (id, s) => `https://youtu.be/${encodeURIComponent(id)}${s ? "?t=" + (s | 0) : ""}`;
/* 공식 원본 · 공식 로그인 주소 — id 는 11자 검사를 거친 것만 들어온다(ytOk). continue 는 youtube.com 의 로그인 받기 주소 → 그 영상 */
const ytOrig = (id, s) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}${s ? "&t=" + (s | 0) + "s" : ""}`;
const ytCont = (id, s) => encodeURIComponent("https://www.youtube.com/signin?action_handle_signin=true&next=" + encodeURIComponent(`/watch?v=${id}${s ? "&t=" + (s | 0) + "s" : ""}`));
const ytSignIn = (id, s) => `https://accounts.google.com/ServiceLogin?service=youtube&continue=${ytCont(id, s)}`;
const ytChooser = (id, s) => `https://accounts.google.com/AccountChooser?service=youtube&continue=${ytCont(id, s)}`;
/* 계정이 재생기에 안 붙기 쉬운 곳 — 쿠키 꺼짐 · 홈 화면/앱 창(standalone) · 아이폰 · 아이패드(사파리는 다른 사이트 쿠키를 막는다). 로그인 여부가 아니라 「붙기 어려운 환경」만 */
const ytHard = () => { try { return navigator.cookieEnabled === false || !!navigator.standalone || !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches) || /iP(hone|ad|od)/.test(navigator.userAgent || "") || (/Macintosh/.test(navigator.userAgent || "") && navigator.maxTouchPoints > 1); } catch (e) { return false; } };
const srcOf = (e, raw) => raw ? ((e && e.srcs) || []).find(s => s.raw === raw) || null : null;
const srcVid = (e, raw) => { const s = srcOf(e, raw); return s && ytOk(s.vid) ? s.vid : ""; };
/* 자세의 영상 {id, raw(그 영상의 출처)} — 자세 vid → 출처 영상 → 출처가 없을 때만 운동 첫 영상 */
function formRes(e, f){
  if (!f) return null;
  if (ytOk(f.vid)) return { id: f.vid, raw: f.src || "" };   // 맥이 자세 출처(f.src)에서 뽑은 id
  const v = srcVid(e, f.src); if (v) return { id: v, raw: f.src };
  return !f.src && ytOk(e && e.yt) ? { id: e.yt, raw: "" } : null;
}
/* 장면의 영상 — 장면 vid(짝 장면은 짝 vid) → 장면 출처 영상 → 장면 출처가 자세와 같거나 없으면 자세 영상 */
function sceneRes(e, f, x){
  if (!x) return formRes(e, f);
  if (ytOk(x.vid)) { const F = formRes(e, f); return { id: x.vid, raw: F && F.id === x.vid ? F.raw : srcVid(e, x.src) === x.vid ? x.src : "" }; }
  const v = srcVid(e, x.src); if (v) return { id: v, raw: x.src };
  return !x.src || x.src === (f && f.src) ? formRes(e, f) : null;
}
const formVid = (e, f) => (formRes(e, f) || {}).id || "";
const sceneVid = (e, f, x) => (sceneRes(e, f, x) || {}).id || "";
/* 영상 한 편의 이름표 — 코치 · 제목 · 세로(쇼츠) · 길이. 출처 표에서 id 로 먼저, 없으면 그 영상을 뽑은 출처로. 길이(dur)는 id 가 같은 출처에서만 */
function vidMeta(e, R){
  const byId = ((e && e.srcs) || []).find(s => s.vid === R.id), s0 = byId || srcOf(e, R.raw);
  return { sub: s0 ? [s0.ch, vtitle(s0)].filter(Boolean).join(" — ") : "", short: !!(s0 && shortOf(s0)), dur: byId && +byId.sec > 0 ? +byId.sec : 0 };
}
/* 재생할 것 하나 {id, t, title, sub, short, dur, marks:[같은 모양 + k(장면 번호)]} — k = 장면 번호(없으면 자세 시점). t = null 이면 처음부터 */
function playOfForm(e, f, k){
  if (!e || !f) return null;
  const S = scenesOf(f), n = fnm(f);
  const one = (R, t, lab) => R && Object.assign({ id: R.id, t, lab: lab || n, title: `${e.name} · ${n}${lab && lab !== n ? " · " + lab : ""}` }, vidMeta(e, R));
  const marks = S.map((x, i) => { const m = one(sceneRes(e, f, x), ytSec(x.t), x.lab); return m && Object.assign(m, { k: i }); }).filter(Boolean);
  const p = k != null && S[k] ? one(sceneRes(e, f, S[k]), ytSec(S[k].t), S[k].lab) : one(formRes(e, f), ytSec(f["시점"]), "");
  if (!p) return null;
  p.marks = marks.length > 1 || (marks.length === 1 && (marks[0].id !== p.id || marks[0].t !== p.t)) ? marks : [];
  return p;
}
function playOfSrc(e, raw){
  const s = srcOf(e, raw); if (!s || !ytOk(s.vid)) return null;
  return { id: s.vid, t: null, title: vtitle(s), sub: [s.ch, mmss(s.sec)].filter(Boolean).join(" · "), short: shortOf(s), dur: +s.sec > 0 ? +s.sec : 0, marks: [] };
}
function playOfUrl(u, title, sub){
  const y = ytParse(u); if (!y) return null;
  return { id: y.id, t: y.t, title: title || "유튜브 영상", sub: sub || "", short: y.short, dur: 0, marks: [] };
}
const fromWord = t => t != null ? ytClock(t) + "부터" : "처음부터";
/* 하면서 챙길 것 — 위키 설명(how)이 먼저, 그 자세 칸의 「기준」은 how 에 없으면 맨 앞에(how 가 비면 기준만) */
function howOf(f){
  const H = (f && f.how) || [], k = f && f["기준"] ? String(f["기준"]).trim() : "";
  return k && !H.join(" ").includes(k) ? k.split(/\s+·\s+/).filter(Boolean).concat(H) : H;
}
/* ── 기록 이름 → 운동(종목) · 자세 (2026-12-27 홈 「🎬 자세·영상」) — 정확히 같은 이름만 저절로 잇고, 나머지는 사람이 고른다(엉뚱한 동작을 붙이지 않게).
   d = ps.data/main · pref = ps.pref/main({ffav:["운동|자세"], hidden:["e:운동" | "f:운동|자세"]}) · name = 기록 · 세기 줄 이름 · hint = {ex, form}(세기 줄이 아는 운동 · 자세) · picks = 이 기기에서 고른 연결 {이름: "운동|자세"}.
   돌려줌 {kind:"form", e, f, why, choices} | {kind:"pick", why, cands:[{e,f,fav}], q}
     why — hint(세기 줄이 아는 운동 · 자세) · picked(이 기기에서 고른 연결) · pair(「운동 · 자세」 이름) · ex(운동 이름 = 종목 — 자세는 ★ 먼저, 바꿀 수 있음)
           form(자세 이름이 한 곳에만 있음) · many(같은 자세 이름이 여러 운동에) · none(같은 이름이 없음 — 찾기) */
const clean = s => String(s == null ? "" : s).trim().replace(/\s+/g, " ");
const exList = d => d && Array.isArray(d.ex) ? d.ex.filter(e => e && e.name) : [];
const exFind = (d, n) => exList(d).find(e => e.name === n || e.file === n) || null;
const formFind = (e, n) => { n = clean(n); return ((e && e.forms) || []).find(f => f && (f["이름"] === n || clean(f["이름"]) === n || fnm(f) === n)) || null; };
const favKeys = pref => Array.isArray(pref && pref.ffav) ? pref.ffav.filter(k => typeof k === "string" && k.indexOf("📚|") !== 0) : [];
const isFav = (pref, e, f) => favKeys(pref).indexOf(e.name + "|" + f["이름"]) >= 0;
const hidOf = pref => Array.isArray(pref && pref.hidden) ? pref.hidden : [];
/* 그 운동에서 고를 자세 — 숨긴 자세는 빼고(다 숨겼으면 전부), ★ 먼저 · 나머지는 위키 차례 */
function formsOf(e, pref){
  const H = hidOf(pref), all = ((e && e.forms) || []).filter(f => f && f["이름"]), vis = all.filter(f => H.indexOf("f:" + e.name + "|" + f["이름"]) < 0), L = vis.length ? vis : all;
  return L.map((f, i) => [f, i]).sort((a, b) => (isFav(pref, e, b[0]) - isFav(pref, e, a[0])) || a[1] - b[1]).map(x => x[0]);
}
const favFirst = (pref, L) => L.map((x, i) => [x, i]).sort((a, b) => (isFav(pref, b[0].e, b[0].f) - isFav(pref, a[0].e, a[0].f)) || a[1] - b[1]).map(x => Object.assign({ fav: isFav(pref, x[0].e, x[0].f) }, x[0]));
/* 찾기 — 띄어쓰기 · 대소문자 무시, 말마다 운동 이름 · 파일 이름 · 자세 이름 · 부위 · 세부 부위 · 타깃 중 하나에 들어 있으면. 숨긴 운동 · 자세는 빼고 ★ 먼저. q 가 비면 ★ 자세 */
function search(d, pref, q, max){
  const H = hidOf(pref), norm = s => String(s || "").toLowerCase().replace(/\s+/g, ""), W = clean(q).toLowerCase().split(" ").map(norm).filter(Boolean), out = [];
  exList(d).forEach(e => { if (H.indexOf("e:" + e.name) >= 0) return;
    ((e.forms) || []).forEach(f => { if (!f || !f["이름"] || H.indexOf("f:" + e.name + "|" + f["이름"]) >= 0) return;
      const hay = norm([e.name, e.file, f["이름"], e.part, e.sub, f["타깃"]].join(" "));
      if (W.length ? W.every(w => hay.indexOf(w) >= 0) : isFav(pref, e, f)) out.push({ e, f }); }); });
  const R = favFirst(pref, out);
  return max ? R.slice(0, max) : R;
}
function match(d, pref, name, hint, picks){
  const n = clean(name), ex = exList(d);
  if (hint && hint.ex) { const e = exFind(d, hint.ex), f = e && hint.form ? formFind(e, hint.form) : null; if (f) return { kind: "form", e, f, why: "hint", choices: formsOf(e, pref) }; }
  const pk = picks && n && picks[n];
  if (typeof pk === "string" && pk.indexOf("|") > 0) { const i = pk.indexOf("|"), e = exFind(d, pk.slice(0, i)), f = e && formFind(e, pk.slice(i + 1)); if (f) return { kind: "form", e, f, why: "picked", choices: formsOf(e, pref) }; }
  if (!n) return { kind: "pick", why: "none", cands: search(d, pref, "", 40), q: "" };
  for (const e of ex) if (n.indexOf(e.name + " · ") === 0) { const f = formFind(e, n.slice(e.name.length + 3)); if (f) return { kind: "form", e, f, why: "pair", choices: formsOf(e, pref) }; }
  const e0 = exFind(d, n) || (hint && hint.ex && !hint.form ? exFind(d, hint.ex) : null);
  if (e0) { const C = formsOf(e0, pref); if (C.length) return { kind: "form", e: e0, f: C[0], why: "ex", choices: C }; }
  const hits = []; ex.forEach(e => (e.forms || []).forEach(f => { if (f && f["이름"] && (f["이름"] === n || fnm(f) === n)) hits.push({ e, f }); }));
  if (hits.length === 1) return { kind: "form", e: hits[0].e, f: hits[0].f, why: "form", choices: formsOf(hits[0].e, pref) };
  if (hits.length > 1) return { kind: "pick", why: "many", cands: favFirst(pref, hits), q: n };
  return { kind: "pick", why: "none", cands: search(d, pref, n, 40), q: n };
}
return { YT_ID, ytOk, ytSec, ytUrlT, YT_HOSTS, YT_NC, ytParse, ytClock, ytStart, YT_EMB_ACCT, YT_EMB_NC, ytLogin, ytEmbed, ytWatch, ytOrig, ytCont, ytSignIn, ytChooser, ytHard, srcOf, srcVid, formRes, sceneRes, formVid, sceneVid, vidMeta, playOfForm, playOfSrc, playOfUrl, fromWord, fnm, scenesOf, mmss, shortOf, vtitle, howOf, clean, exFind, formFind, favKeys, isFav, formsOf, search, match };
})();
if (typeof module !== "undefined" && module.exports) module.exports = PSV;
