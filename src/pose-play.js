/* ── ▶ 앱 안 영상 재생 (2026-12-24 동욱 「운동자세에서 영상을 그 웹에서 바로틀수 있게 만들어줘」
   → 같은 날 「앱에서 모든 자세틀 영상도 바로 틀수 있게 … 섬네일 내에서도 틀수있고 확대해서 틀수 있게 둘다 … 그게 기본값으로」).
   pose.html 본 스크립트 안에 끼운다(@include 자리) — esc · exOf · toast 같은 기존 것을 그대로 쓴다.
   · 어디서 — 사진 자리(기본): 자세 사진이 있는 곳 모두 = 교과서 쪽 사진 · 장면마다 · 자세 카드(운동 화면 · ★ 내 자세 · 영상 자세히 안 카드) · 카메라 화면 시범 사진.
       사진 본체나 ▶ = 그 사진 자리에서 바로 재생 · ⤢ = 처음부터 큰 화면 · 🔍 = 정지 사진 크게 보기(예전 그대로 따로).
       사진이 없는 장면 · 자세도 영상을 알면 그 칸(사진 없음 칸 · 검은 칸)에서 같은 단추로.
     작은 줄(운동 목록 · 오늘 ★ 내 자세): 이름은 그대로 그 화면으로 가고, 썸네일 사진 자체 · 줄 옆 ▶ = 그 줄 아래 넉넉한 칸에서 재생 · ⤢ = 크게.
     글 사이 단추(장면 설명 줄 시점 · 카드 출처 줄 · 영상 정리 · 영상 자세히 · 영상 안 목차 · 더 보기 · 운동 정보 글 원본 · 위키 본문 유튜브 링크) = 크게.
   · 무엇을: 맥 동기화가 넣은 유튜브 id 그대로 — 장면 vid → 장면 출처(src)의 영상 → 자세 vid → 자세 출처의 영상 → (출처가 아예 없을 때만) 운동 페이지 첫 영상 e.yt.
     출처가 적혀 있는데 그 영상 id 를 모르면 다른 영상으로 메우지 않는다(엉뚱한 영상의 그 시점이 뜨지 않게) — 그땐 재생 단추 없이 시점 글만.
     시점이 없으면(자세 · 장면) 영상 id 만 맞으면 처음부터. 제목 · 코치 · 가로세로(쇼츠 = 세로)는 장면마다 그 영상으로.
     시점이 영상 길이 이상이면(같은 영상 id 출처의 길이 s.sec 를 알 때만) 끝 3초 전부터 — 보이는 시점 글은 원래대로 (ytStart).
     링크는 유튜브 주소(youtube.com · www · m · youtu.be · youtube-nocookie)이고 id 가 11자일 때만 — 그 밖의 링크는 그대로 새 탭.
   · 어떻게: 유튜브 공식 iframe(youtube-nocookie · content-watch.js 재생 창과 같은 주소 모양) — 누르기 전엔 iframe 이 없다(받지 않음).
     재생기는 #view 밖 body 에 하나(#psplay) — 다시 그려도(render) 안 꺼진다. 사진 자리 재생은 그 재생기를 사진 칸(.pp-slot) 위에 겹쳐 따라가게 하고,
     크게 ↔ 작게는 같은 재생기의 모양(CSS)만 바꾼다 — iframe 을 옮기거나 새로 만들지 않아 재생 시각이 처음으로 돌아가지 않는다.
     네 모양 = 사진 자리 · 중간(화면 가운데 창 · 뒤는 inert · 뒤로 기록 한 칸) · 전체 · 작은 고정창. 다른 영상을 누르면 같은 재생기에서 바뀐다.
     Esc · 바깥 누르기 · 같은 주소에서 뒤로 = 키우기 전 모양으로(처음부터 크게 연 것은 닫기). 다른 화면으로 가기 · 사진 칸이 화면 밖 · 사라짐 = 끄지 않고 작은 창으로.
     멈춤은 ✕ (와 앱을 떠날 때)만 — iframe 을 지워 소리까지 멈춘다. 안 뜨거나 막히면 큰 화면 아래 늘 보이는 「유튜브에서 열기 ↗」.
   · 영상 · 시청 기록은 어디에도 저장하지 않는다(재생은 읽기만) — 세트 기록 · 카메라는 건드리지 않는다. ── */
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
/* 단추 — 누르면 재생기. 데이터는 단추에 담지 않고 운동 · 자세 · 장면 번호만(누를 때 지금 자료에서 다시 찾는다).
   data-mode = inline(사진 자리) | big(크게 · 없으면 크게) · data-ppk = 사진 칸 열쇠(그 칸에서 / 그 칸으로 줄일 수 있게) */
function playBtn(cls, label, aria, o){
  const a = Object.entries(o).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
  return `<button type="button" class="${cls}" data-psplay${a} aria-label="${esc(aria)}"${o.mode === "inline" ? "" : ' aria-haspopup="dialog"'}>${label}</button>`;
}
const fromWord = t => t != null ? ytClock(t) + "부터" : "처음부터";
/* 자세(k 없음) · 장면(k) 재생 단추(크게) — 영상 id 를 모르면 "". 시점이 없으면 처음부터 */
function formPlayBtn(e, f, k, cls, label){
  const p = playOfForm(e, f, k); if (!p) return "";
  return playBtn(cls || "pp-btn", (label || "▶ 시범 영상") + ` <span class="num">${p.t != null ? ytClock(p.t) : "처음"}</span>`, `${p.title} 시범 영상 ${fromWord(p.t)} 이 앱에서 재생`,
    Object.assign({ ex: e.name, form: f["이름"] }, k != null ? { sc: k } : {}));
}
function srcPlayBtn(e, s, cls, label){
  return s && ytOk(s.vid) ? playBtn(cls || "pp-btn", label || "▶ 재생", `${vtitle(s)} 영상을 이 앱에서 재생`, { ex: e.name, raw: s.raw }) : "";
}
/* 글 사이 시점 — 그 영상을 알면 「▶ 1:05 영상」 단추(밖으로 나가는 링크 대신), 모르면 시점 글만 */
function timeBit(e, f, k, t, word){
  const p = playOfForm(e, f, k);
  if (!p) return esc(t) + (word ? " " + word : "");
  return playBtn("pp-link", `▶ <span class="num">${esc(t)}</span>${word ? " " + word : ""}`, `${p.title} 시범 영상 ${fromWord(p.t)} 이 앱에서 재생`, Object.assign({ ex: e.name, form: f["이름"] }, k != null ? { sc: k } : {}));
}
/* ── 사진 자리 재생 칸 ──
   열쇠 = [어디(book · card · cam · fav · exrow), 운동, 자세(위키 이름), 장면 번호] — 한 화면에 같은 자세가 두 번 나와도 어디로 갈라진다 */
const ppKey = (where, e, f, k) => JSON.stringify([where, e.name, f["이름"], k == null ? "" : String(k)]);
/* 사진 칸 하나 — 영상을 알면 .pp-slot(사진 본체 · ▶ = 그 자리 · ⤢ = 크게 · 🔍 = 정지 사진 크게), 모르면 예전처럼 사진만(누르면 사진 크게).
   o = { tag, cls, img(주소), imgCls, imgStyle, alt, lazy, none(사진 없을 때 칸 · 없으면 아무것도), cap(사진 위 이름표), lab(▶ 글), onCls, bigLab } */
function ppThumb(where, e, f, k, o){
  const p = playOfForm(e, f, k), T = o.tag || "div";
  const img = o.img ? `<img${o.imgCls ? ` class="${o.imgCls}"` : ""} src="${esc(o.img)}" alt="${esc(o.alt || "")}"${o.imgStyle ? ` style="${esc(o.imgStyle)}"` : ""}${p ? " data-ppbody" : " data-zoom"}${o.lazy === false ? "" : ' loading="lazy"'}>` : o.none || "";
  if (!p) return `<${T}${o.cls ? ` class="${o.cls}"` : ""}>${img}${o.cap || ""}</${T}>`;
  const key = ppKey(where, e, f, k), d = Object.assign({ ex: e.name, form: f["이름"] }, k != null ? { sc: k } : {}, { ppk: key }), fw = fromWord(p.t);
  return `<${T} class="${o.cls ? o.cls + " " : ""}pp-slot" data-ppk="${esc(key)}">${img}${o.cap || ""}`
    + playBtn("pp-on" + (o.onCls ? " " + o.onCls : ""), (o.lab || "▶") + ` <span class="num">${p.t != null ? ytClock(p.t) : "처음"}</span>`, `${p.title} 시범 영상 ${fw} 사진 자리에서 재생`, Object.assign({ mode: "inline" }, d))
    + playBtn("pp-big", `<span aria-hidden="true">⤢</span>${o.bigLab ? " " + o.bigLab : ""}`, `${p.title} 시범 영상 ${fw} 크게 재생`, Object.assign({ mode: "big" }, d))
    + (o.img ? `<button type="button" class="pp-zp" data-zoom data-zsrc="${esc(o.img)}" data-zalt="${esc(o.alt || "")}" aria-label="${esc((o.alt || p.title) + " — 정지 사진 크게 보기")}"><span aria-hidden="true">🔍</span></button>` : "")
    + `</${T}>`;
}
/* 작은 줄(운동 목록 · 오늘 ★ 내 자세) — 이름은 그대로 그 화면으로 가고, 썸네일 사진 자체 · ▶ = 그 줄 바로 아래 칸에서 재생 · ⤢ = 크게.
   줄 요소에 data-pprow="열쇠" 를 단다. thumb(사진 주소) = 썸네일 단추(사진 없으면 빈 칸) — 영상을 모르면 thumb 는 null(예전처럼 링크 안 사진).
   영상을 모르면 {key:"", btns:"", slot:"", thumb:null} (2026-12-24 「작은 목록도 사진 자체를 탭하면 줄 아래 재생 · 이름은 기존 이동」) */
function ppRow(where, e, f){
  const p = f && playOfForm(e, f); if (!p) return { key: "", btns: "", slot: "", attr: "", thumb: null };
  const key = ppKey(where, e, f, null), d = { ex: e.name, form: f["이름"], ppk: key }, fw = fromWord(p.t);
  return { key, attr: ` data-pprow="${esc(key)}"`, slot: PSPLAY.rowSlot(key),
    thumb: im => playBtn("pp-rthumb", (im ? `<img src="${esc(im)}" alt="" loading="lazy">` : `<span class="noimg"></span>`) + `<span class="pp-rplay" aria-hidden="true">▶</span>`,
      `${p.title} 시범 영상 ${fw} 이 줄 아래에서 재생 (사진)`, Object.assign({ mode: "inline" }, d)),
    btns: playBtn("btn sm pp-rbtn", `▶ <span class="num">${p.t != null ? ytClock(p.t) : "처음"}</span>`, `${p.title} 시범 영상 ${fw} 이 줄 아래에서 재생`, Object.assign({ mode: "inline" }, d))
      + playBtn("btn sm pp-rbtn", `<span aria-hidden="true">⤢</span>`, `${p.title} 시범 영상 ${fw} 크게 재생`, Object.assign({ mode: "big" }, d)) };
}

/* ── 재생기 하나(#psplay) · 네 모양 (2026-12-24 동욱 「섬네일 바로 보기 - 중간 크기 - 전면화면으로 유튜브처럼 … 다른 거 진행하더라도 그 영상은 안 꺼지게」 · 앱 기본값 §2 영상 보기)
   inline = 사진 자리(사진 칸 위에 겹쳐 따라감) · big = 중간(화면 가운데 창 · 뒤는 inert · 뒤로 기록 한 칸) · full = 전체 화면(앱 화면 꽉 · 되면 기기 전체 화면) ·
   mini = 작은 고정창(다른 화면 · 칸 바꾸기 · 다시 그리기에도 계속 — 끌어 옮기기 · 화살표 키 · 하단 탭 · 아래 고정 단추 · 카메라 화면은 비켜 선다).
   모양만 바꾼다(CSS) — iframe 은 처음 한 번 만들고 옮기지 않아 재생 시각이 그대로다. 닫기(✕)만 멈춘다(그리고 앱을 떠날 때 pagehide).
   앱 밖(다른 앱 · 홈 화면)은 유튜브 · 브라우저가 주는 화면 속 화면(PiP)만 안내한다 — 권한 · 유튜브 제한을 돌아가지 않는다 ── */
const PSPLAY = (() => {
  let st = null, bg = null, cur = null, opener = null, pushed = false, skipPop = false, raf = 0, slot = null, clipA = [], lostAt = 0, outAt = 0, inerted = [], tick = 0, fsOn = false;
  let miniAt = null, corner = 0, drag = null;   // 작은 창 자리 — 끌어 놓은 곳(화면 좌표) · 없으면 네 귀퉁이 중 가리는 것이 가장 적은 곳(corner = 사용자가 고른 귀퉁이부터)
  try { const v = JSON.parse(localStorage.getItem("ps.ppmini") || "null"); if (v && typeof v.c === "number") corner = v.c % 4; } catch (e) {}
  const $q = s => st.querySelector(s);
  const MODAL = m => m === "big" || m === "full";
  function el(){
    if (st) return st;
    st = document.createElement("div"); st.id = "psplay"; st.className = "pp"; st.hidden = true;
    st.innerHTML = `<span class="pp-trap" tabindex="0" data-pptrap="-1"></span>
      <div class="pp-head"><div class="pp-t"><h2 id="psplay-h"></h2><p class="pp-sub small"></p></div><div class="pp-tools">
        <button type="button" class="btn sm pp-full" data-ppto="full">⛶ 전체 화면</button><button type="button" class="btn sm pp-tomini" data-ppto="mini" aria-label="작은 창으로 — 다른 화면을 보면서 계속">⧉ 작은 창</button>
        <button type="button" class="btn sm pp-sz" data-ppto="inline" aria-label="사진 자리로 줄이기 — 영상은 이어서">↩ 사진 자리</button><button type="button" class="btn sm pp-x" data-ppclose aria-label="영상 닫기">✕ 닫기</button></div></div>
      <div class="pp-mini" role="group" aria-label="영상 조절"><button type="button" class="pp-mb pp-grip" data-ppgrip aria-label="작은 창 옮기기 — 끌거나 화살표 키 · 누르면 다른 귀퉁이로"><span aria-hidden="true">⠿</span></button><span class="pp-mt"></span>
        <button type="button" class="pp-mb pp-home" data-ppto="inline" aria-label="사진 자리로 — 영상은 이어서"><span aria-hidden="true">↩</span></button><button type="button" class="pp-mb pp-up" data-ppto="big"><span aria-hidden="true">⤢</span></button><button type="button" class="pp-mb pp-acb" data-ppacct aria-label="YouTube 내 계정 — 내 계정으로 재생 · 로그인 · 로그아웃 방법 (크게 열어 재생기 아래에서)"><span aria-hidden="true">👤</span></button><button type="button" class="pp-mb pp-mx" data-ppclose aria-label="영상 닫기"><span aria-hidden="true">✕</span></button></div>
      <div class="pp-frame"></div><div class="pp-marks" role="group" aria-label="장면으로 건너뛰기"></div><div class="pp-foot small"></div>
      <span class="pp-trap" tabindex="0" data-pptrap="1"></span>`;
    bg = document.createElement("div"); bg.id = "psplay-bg"; bg.className = "pp-bg"; bg.hidden = true;
    bg.addEventListener("click", () => back());
    st.addEventListener("click", ev => {
      if (ev.target.closest("[data-ppclose]")) { close(); return; }
      if (ev.target.closest("[data-ppyt]")) { const on = !ytLogin(); try { localStorage.setItem("ps.ytlogin", on ? "1" : "0"); } catch (e) {}
        if (ytLogin() !== on) { toast("이 기기에 저장을 못 했어요 — 브라우저가 저장을 막고 있어요"); return; }
        if (!on && acctNow()) { paint(true); toast("계정 재생을 끝내고 계정 없이(youtube-nocookie) 다시 틀어요" + (cur.t != null ? ` — ${ytClock(cur.t)}부터` : "")); }   // 끄면 지금 계정 재생도 바로 끝낸다
        else { $q(".pp-foot").innerHTML = foot(); toast(on ? "이 기기에서 내 계정 재생을 켰어요 — 다음 재생부터(지금 영상은 「↻ 다시 틀기」)" : "이 기기에서 내 계정 재생을 껐어요 — 계정 없이 틀어요"); }
        const b = $q("[data-ppyt]"); if (b) b.focus(); return; }   // 지금 영상은 그대로(다시 받으면 그 시점부터라) — 켤 때는 다음 재생부터
      if (ev.target.closest("[data-ppre]")) { paint(true); const b = $q("[data-ppyt]"); if (b) b.focus(); toast(ytLogin() ? "내 계정 재생으로 다시 틀어요 — 로그인이 붙는지는 YouTube가 정해요" : "다시 틀어요"); return; }
      if (ev.target.closest("[data-ppacct]")) { go("big", { focus: true }); const a = $q(".pp-acct"); if (a) { try { a.scrollIntoView({ block: "nearest" }); } catch (e) {} const b = $q("[data-ppyt]"); if (b) b.focus(); } return; }
      if (ev.target.closest("[data-ppgrip]")) { if (!ev.detail) { miniAt = null; corner = (corner + 1) % 4; placeMini(true); } return; }   // 키보드로 누르면 다음 귀퉁이(끌기는 pointer 쪽)
      const to = ev.target.closest("[data-ppto]");
      if (to) { const m = to.dataset.ppto; go(m === "full" && cur && cur.mode === "full" ? "big" : m, { focus: true }); return; }
      const m = ev.target.closest("[data-ppat]");
      if (m && cur) { const i = +m.dataset.ppat, x = cur.marks[i]; if (!x) return;
        const K = keyAt(x.k);
        cur = Object.assign({}, cur, x, { marks: cur.marks, key: K }); paint(true);   // 장면의 영상 · 시점 · 제목 · 코치 · 가로세로 모두 그 장면으로
        const b = st.querySelector(`[data-ppat="${i}"]`); if (b) b.focus(); }   // 칩을 다시 그려도 초점은 그 칩에
    });
    st.addEventListener("focusin", ev => { const t = ev.target.dataset && ev.target.dataset.pptrap; if (t) trap(+t); });
    st.addEventListener("keydown", ev => {
      if (!cur) return;
      if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); if (cur.mode === "full") go("big", { focus: true }); else if (cur.mode === "big") back(); else close(); return; }
      const g = ev.target.closest && ev.target.closest("[data-ppgrip]"), D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (g && D && cur.mode === "mini") { ev.preventDefault(); const r = st.getBoundingClientRect(), n = ev.shiftKey ? 64 : 16; miniAt = { x: r.left + D[0] * n, y: r.top + D[1] * n }; placeMini(true); }
    });
    /* 작은 창 끌어 옮기기 — 손잡이(⠿)나 제목 줄을 끌면. 4px 안 움직이고 놓으면(누르기) 다음 귀퉁이로 */
    st.addEventListener("pointerdown", ev => {
      if (!cur || cur.mode !== "mini" || ev.button) return;
      const h = ev.target.closest(".pp-grip,.pp-mt"); if (!h) return;
      const r = st.getBoundingClientRect(); drag = { id: ev.pointerId, dx: ev.clientX - r.left, dy: ev.clientY - r.top, x0: ev.clientX, y0: ev.clientY, moved: false, grip: !!ev.target.closest(".pp-grip") };
      try { st.setPointerCapture(ev.pointerId); } catch (e) {}
      st.classList.add("drag"); ev.preventDefault();
    });
    st.addEventListener("pointermove", ev => {
      if (!drag || ev.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 4) return;
      drag.moved = true; miniAt = { x: ev.clientX - drag.dx, y: ev.clientY - drag.dy }; placeMini(true);
    });
    const endDrag = ev => { if (!drag || (ev && ev.pointerId !== drag.id)) return; const d = drag; drag = null; st.classList.remove("drag");
      if (d.moved) { try { localStorage.setItem("ps.ppmini", JSON.stringify({ c: corner })); } catch (e) {} return; }
      if (d.grip) { miniAt = null; corner = (corner + 1) % 4; try { localStorage.setItem("ps.ppmini", JSON.stringify({ c: corner })); } catch (e) {} placeMini(true); } };
    st.addEventListener("pointerup", endDrag); st.addEventListener("pointercancel", endDrag);
    document.body.appendChild(bg); document.body.appendChild(st);
    return st;
  }
  /* 장면 칩으로 바꿀 때 — 사진 자리 열쇠도 그 장면 칸으로(그 칸이 화면에 있을 때만) */
  function keyAt(k){
    if (!cur || !cur.key || k == null) return cur ? cur.key : "";
    let a; try { a = JSON.parse(cur.key); } catch (e) { return cur.key; }
    if (a[3] === "") return cur.key;
    const K = JSON.stringify([a[0], a[1], a[2], String(k)]);
    return slotOf(K) ? K : cur.key;
  }
  const slotOf = K => K ? [...document.querySelectorAll(".pp-slot[data-ppk]")].find(x => x.dataset.ppk === K) || null : null;
  const rowOf = K => K ? [...document.querySelectorAll("[data-pprow]")].find(x => x.dataset.pprow === K) || null : null;
  const homeOk = () => !!(cur && cur.key && (slotOf(cur.key) || rowOf(cur.key)));
  function paint(frame){
    const d = el(), p = cur, s0 = ytStart(p);
    d.querySelector("#psplay-h").textContent = "▶ " + p.title;
    d.querySelector(".pp-sub").textContent = [p.sub, fromWord(p.t)].filter(Boolean).join(" · ");
    d.querySelector(".pp-mt").textContent = p.title;
    const F = d.querySelector(".pp-frame"); F.classList.toggle("tall", !!p.short);
    const src = ytEmbed(p.id, s0);   // 그때의 이 기기 선택(계정 · 계정 없이)으로 — 바꾼 선택은 다시 틀 때부터
    if (frame || F.dataset.src !== src) {   // 새 iframe 으로 바꾼다 — 있던 iframe 의 src 만 바꾸면 브라우저 뒤로 기록이 늘어난다
      F.dataset.src = src; F.dataset.host = new URL(src).host;
      const f = document.createElement("iframe");
      f.src = src; f.title = p.title + " — 유튜브 영상"; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin"; f.setAttribute("allowfullscreen", "");
      F.replaceChildren(f);
    }
    d.querySelector(".pp-marks").innerHTML = (p.marks || []).map((m, i) => { const on = m.id === p.id && m.t === p.t;
      return `<button type="button" class="btn sm${on ? " on" : ""}" data-ppat="${i}" aria-pressed="${on}" aria-label="${esc(m.lab)} ${fromWord(m.t)}">${esc(m.lab)} <span class="num">${m.t != null ? ytClock(m.t) : "처음"}</span></button>`; }).join("");
    d.querySelector(".pp-foot").innerHTML = foot();
    marks();
  }
  /* 지금 재생기의 iframe 이 계정 재생(www.youtube.com)인가 — 주소로만 판단(로그인 여부는 모른다) */
  const acctNow = () => { const F = st && st.querySelector(".pp-frame"); return !!(F && F.querySelector("iframe") && F.dataset.host === YT_EMB_ACCT); };
  /* 아래 줄 — 유튜브에서 열기(그 시점) · 앱 밖에서 보기 안내 · 내 계정 칸(켬/끔 · 로그인 · 계정 전환 · 다시 틀기 · 원본 · 로그아웃 방법) */
  function foot(){
    const p = cur, at = p.t != null ? ytClock(p.t) : "", pip = !!(document.pictureInPictureEnabled || "documentPictureInPicture" in window);
    return `<p class="pp-ln">${navigator.onLine === false ? "인터넷이 끊겨 있어요 — " : "안 나오거나 막힌 영상이면 "}<a href="${esc(ytWatch(p.id, ytStart(p)))}" target="_blank" rel="noopener">유튜브에서 ${at ? at + "부터 " : ""}열기 ↗</a>`
      + `<br><span class="pp-out">앱 안에서 다른 화면으로 가도 「⧉ 작은 창」으로 계속 나와요. 앱 밖(다른 앱 · 홈)에서는 ${pip ? "영상의 화면 속 화면(PiP) — 브라우저 · 유튜브가 주는 경우만" : "이 브라우저가 화면 속 화면을 안 줘서 「유튜브에서 열기」로 이어 봐요"}.</span></p>`
      + acct();
  }
  /* 👤 내 계정 칸 — 상태는 「이 기기 선택」과 「지금 영상이 어느 쪽으로 도는지」만 말한다(로그인됨 · 프리미엄 여부는 추측하지 않음) */
  function acct(){
    const p = cur, on = ytLogin(), now = acctNow(), s0 = ytStart(p), hard = ytHard(), A = (href, label, aria) => `<a class="btn sm" href="${esc(href)}" target="_blank" rel="noopener noreferrer"${aria ? ` aria-label="${esc(aria)}"` : ""}>${label}</a>`;
    return `<section class="pp-acct" aria-labelledby="pp-acct-h"><h3 id="pp-acct-h" class="pp-ah"><span aria-hidden="true">👤</span> YouTube 내 계정</h3>`
      + `<p class="pp-ast">이 기기: <b>${on ? "내 계정으로 재생 켬" : "계정 없이 재생(기본)"}</b> · 지금 영상: ${now ? "계정 재생(www.youtube.com)" : "계정 없이(youtube-nocookie)"}</p>`
      + `<div class="pp-abtn"><button type="button" class="btn sm${on ? "" : " primary"}" data-ppyt aria-pressed="${on}">${on ? "이 앱에서 로그인 사용 끄기" : "내 계정으로 재생 켜기"}</button>`
      + (on && !now ? `<button type="button" class="btn sm primary" data-ppre>↻ 지금 영상 내 계정으로 다시 틀기</button>` : "")
      + A(ytSignIn(p.id, s0), "YouTube 로그인 ↗", "YouTube 로그인 — 공식 Google 로그인 화면이 새 탭으로 열려요")
      + A(ytChooser(p.id, s0), "계정 전환 ↗", "YouTube 계정 전환 — 공식 Google 계정 고르기 화면이 새 탭으로 열려요")
      + A(ytOrig(p.id, s0), `이 영상 YouTube 원본에서 보기${s0 ? " (" + ytClock(s0) + "부터)" : ""} ↗`) + `</div>`
      + `<p class="pp-anote">${on ? "켜 두면 이 브라우저에 로그인된 YouTube 계정(프리미엄)이 재생기에 붙을 수 있어요 — 광고 · 로그인 표시는 YouTube가 정해요." : "켜면 다음 재생부터 이 브라우저의 YouTube 로그인을 재생기에 써요. 로그인은 「YouTube 로그인」(공식 화면)에서 직접 하고 돌아와 「↻ 다시 틀기」."}`
      + ` 로그인됐는지는 이 앱이 알 수 없어서 표시하지 않아요. ${hard ? "<b>이 화면(앱 창 · 아이폰 · 쿠키 막힘)은 로그인이 재생기에 안 붙기 쉬워요 — 「YouTube 원본에서 보기」로 같은 영상을 보세요.</b>" : "브라우저가 쿠키(다른 사이트 쿠키)를 막거나 맥 앱 창이면 로그인이 안 붙어요 — 그땐 「YouTube 원본에서 보기」로 같은 영상을 보세요."}</p>`
      + `<details class="pp-alo"><summary>YouTube에서 로그아웃 · 다른 계정으로 바꾸려면</summary><ol>`
      + `<li>${A("https://www.youtube.com/", "YouTube 열기 ↗", "YouTube 공식 화면 열기 — 새 탭")} (폰도 같은 화면)</li>`
      + `<li>오른쪽 위 <b>프로필 사진</b> → <b>로그아웃</b> (다른 계정은 → <b>계정 전환</b>)</li></ol>`
      + `<p>로그아웃하면 이 브라우저의 Gmail · 드라이브 같은 <b>다른 Google 서비스에서도 함께 로그아웃</b>될 수 있어요. 이 앱에서만 그만 쓰려면 「이 앱에서 로그인 사용 끄기」 — YouTube 로그인은 그대로 둬요. 이 앱은 로그아웃을 대신 누르지 않아요.</p></details></section>`;
  }
  /* 모양 표시 — 중간 · 전체: 대화 창(aria-modal) · 「사진 자리」 단추는 돌아갈 칸이 있을 때만 / 사진 자리 · 작은 창: 영역(region) */
  function marks(){
    const m = cur.mode, modal = MODAL(m), home = homeOk();
    st.dataset.mode = m; ["in", "big", "full", "mini"].forEach(c => st.classList.toggle(c, (c === "in" ? "inline" : c) === m));
    if (modal) { st.setAttribute("role", "dialog"); st.setAttribute("aria-modal", "true"); st.setAttribute("aria-labelledby", "psplay-h"); st.removeAttribute("aria-label"); }
    else { st.setAttribute("role", "region"); st.removeAttribute("aria-modal"); st.removeAttribute("aria-labelledby"); st.setAttribute("aria-label", `${cur.title} — ${m === "mini" ? "작은 창에서" : "사진 자리에서"} 재생 중`); }
    $q(".pp-sz").hidden = !home; $q(".pp-home").hidden = !(home && m === "mini");
    st.querySelectorAll(".pp-trap").forEach(x => { x.tabIndex = m === "mini" ? -1 : 0; });   // 작은 창은 Tab 이 그냥 지나가게(가두지 않음)
    const fb = $q(".pp-full"); fb.textContent = m === "full" ? "⤡ 중간 크기" : "⛶ 전체 화면"; fb.setAttribute("aria-label", m === "full" ? "중간 크기로 — 영상은 이어서" : "전체 화면으로 — 영상은 이어서");
    $q(".pp-up").setAttribute("aria-label", `${cur.title} 크게(중간 크기) — 영상은 이어서`);
    bg.hidden = !modal;
  }
  function clearPos(){ ["left", "top", "right", "bottom", "width", "height", "clipPath", "visibility"].forEach(k => { st.style[k] = ""; }); }
  /* 사진 자리 — 사진 칸 위에 겹쳐 따라간다(스크롤 · 다시 그리기 · 옆으로 밀기). 칸이 가로 스크롤 안이면 그 칸 밖은 잘라 보인다 */
  function findSlot(){
    if (slot && slot.isConnected && slot.dataset.ppk === cur.key) return slot;
    slot = slotOf(cur.key); clipA = [];
    if (slot) for (let a = slot.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX !== "visible" || cs.overflowY !== "visible") clipA.push(a); }
    return slot;
  }
  const px = v => Math.round(v * 100) / 100 + "px";
  function placeIn(){
    const s = findSlot();
    if (!s) {   // 칸이 사라짐(다른 칸 · 숨기기 · 다시 그린 화면에 없음) — 멈추지 않고 작은 창으로
      const now = performance.now(); if (!lostAt) lostAt = now; else if (now - lostAt > 300) { go("mini"); return; }
      st.style.visibility = "hidden"; return; }
    lostAt = 0;
    if (gone(s)) { const now = performance.now(); if (!outAt) outAt = now; else if (now - outAt > 250) { go("mini"); return; } } else outAt = 0;   // 화면 밖으로 스크롤 · 옆으로 밀려 거의 안 보이면 작은 창으로
    if (!s.classList.contains("pp-live")) { document.querySelectorAll(".pp-live").forEach(x => x.classList.remove("pp-live")); s.classList.add("pp-live"); }
    const r = s.getBoundingClientRect();
    let L = r.left, T = r.top, R = r.right, B = r.bottom;
    clipA.forEach(a => { const q = a.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); });
    const S = st.style;
    if (r.width < 1 || r.height < 1 || R - L < 1 || B - T < 1) S.visibility = "hidden";
    else {
      S.visibility = ""; S.left = px(r.left + scrollX); S.top = px(r.top + scrollY); S.width = px(r.width); S.height = px(r.height);
      const c = [T - r.top, r.right - R, r.bottom - B, L - r.left];
      S.clipPath = c.some(v => v > 0.5) ? `inset(${c.map(px).join(" ")})` : "";
    }
  }
  /* 사진 칸이 보이는 몫 — 화면(머리말 아래 ~ 하단 탭 위)과 칸을 품은 스크롤 칸(장면 줄)으로 자른 넓이가 칸의 1/4 아래면 「안 보임」 */
  function gone(s){
    const r = s.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return true;
    const hd = document.querySelector("header"), tb = document.getElementById("tabbar");
    let L = Math.max(r.left, 0), T = Math.max(r.top, hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0), R = Math.min(r.right, innerWidth), B = Math.min(r.bottom, tb && tb.getClientRects().length ? tb.getBoundingClientRect().top : innerHeight);
    clipA.forEach(a => { const q = a.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); });
    return Math.max(0, R - L) * Math.max(0, B - T) < r.width * r.height / 4;
  }
  /* 작은 창 자리 — 위는 머리말 아래, 아래는 하단 탭 위. 끌어 놓은 곳이 없으면 네 귀퉁이 중 아래 고정 단추(세트 완료 · 이 자세로 운동) · 카메라 칸 · 세트 체크를 가장 덜 가리는 곳 */
  const KEEP = "#tabbar,.bk-cta,.go-cta,.cam,#camctl,[data-wocheck],.wo-go,[data-gostep],.go-done";
  function placeMini(force){
    const S = st.style, r = st.getBoundingClientRect(), w = r.width || 240, h = r.height || 175, m = 8;
    const hd = document.querySelector("header"), tb = document.getElementById("tabbar");
    const top = Math.max(m, hd ? Math.min(hd.getBoundingClientRect().bottom, innerHeight / 3) + m : m), bot = (tb && tb.getClientRects().length ? Math.min(innerHeight, tb.getBoundingClientRect().top) : innerHeight) - m;
    const clamp = (x, y) => ({ x: Math.max(m, Math.min(innerWidth - w - m, x)), y: Math.max(top, Math.min(bot - h, y)) });
    let p;
    if (miniAt) p = clamp(miniAt.x, miniAt.y);
    else if (force || !(tick % 15)) {
      const K = [...document.querySelectorAll(KEEP)].filter(x => x.getClientRects().length && !st.contains(x)).map(x => x.getBoundingClientRect());
      const C = [0, 1, 2, 3].map(i => (corner + i) % 4).map(c => clamp(c % 2 ? m : innerWidth - w - m, c < 2 ? bot - h : top));   // 0 오른쪽 아래 · 1 왼쪽 아래 · 2 오른쪽 위 · 3 왼쪽 위
      const hit = q => K.reduce((a, k) => a + Math.max(0, Math.min(q.x + w, k.right) - Math.max(q.x, k.left)) * Math.max(0, Math.min(q.y + h, k.bottom) - Math.max(q.y, k.top)), 0);
      p = C.map(q => [q, hit(q)]).sort((a, b) => a[1] - b[1])[0][0];
    } else return;
    S.left = px(p.x); S.top = px(p.y);
  }
  function place(){
    raf = 0; if (!cur || (cur.mode !== "inline" && cur.mode !== "mini")) return;
    tick++;
    if (cur.mode === "inline") placeIn();
    else { placeMini(false); if (!(tick % 20)) { const h = homeOk(); if ($q(".pp-home").hidden === h) marks(); } }   // 돌아갈 사진 칸이 생기거나 없어지면 ↩ 단추
    if (cur && (cur.mode === "inline" || cur.mode === "mini")) loop();
  }
  const loop = () => { if (!raf) raf = requestAnimationFrame(place); };
  /* 중간 · 전체일 때 뒤(재생기 · 배경 말고 body 의 다른 것)는 inert — 화면 읽기 · Tab 이 창 안에만 */
  function lockBack(on){
    if (on) { if (inerted.length) return; [...document.body.children].forEach(x => { if (x !== st && x !== bg && !x.inert && x.tagName !== "SCRIPT") { x.inert = true; inerted.push(x); } }); }
    else { inerted.forEach(x => { x.inert = false; }); inerted = []; }
  }
  /* 모양 바꾸기 하나 — iframe 은 그대로. o.viaBack = 뒤로로 기록이 이미 빠짐 · o.focus = 그 모양의 첫 단추로 초점 */
  function go(m, o = {}){
    if (!cur) return;
    const was = cur.mode;
    if (m === "inline") {   // 사진 자리 — 칸이 없으면 줄 아래에 만들고, 그래도 없으면 작은 창. 돌아갈 땐 그 칸이 보이게 스크롤(장면 줄은 옆으로도)
      if (!slotOf(cur.key)) { const row = rowOf(cur.key); if (row) row.insertAdjacentHTML("afterend", rowSlot(cur.key, true)); }
      const s = slotOf(cur.key);
      if (!s) m = "mini";
      else { lockBack(false); slot = null; findSlot(); if (gone(s)) s.scrollIntoView({ block: "center", inline: "center", behavior: "auto" }); }   // 줄 아래 새 칸이 화면 밖이어도 보이게
    }
    if (MODAL(m) && !MODAL(was)) cur.ret = was === "inline" || was === "mini" ? was : "";   // 중간에서 뒤로 · Esc · 바깥 = 키우기 전 모양으로(처음부터 크게 연 것은 닫기)
    cur.mode = m;
    if (MODAL(m)) { if (!pushed) { try { history.pushState(Object.assign({}, history.state, { psplay: 1 }), ""); pushed = true; cur.h = location.hash; } catch (e) { pushed = false; } } }
    else if (pushed) { pushed = false; if (!o.viaBack && history.state && history.state.psplay) { skipPop = true; history.back(); } }
    lockBack(MODAL(m));
    if (m === "full") { if (!document.fullscreenElement && st.requestFullscreen) { try { const q = st.requestFullscreen(); fsOn = true; if (q && q.catch) q.catch(() => { fsOn = false; }); } catch (e) { fsOn = false; } } }
    else if (fsOn) { fsOn = false; if (document.fullscreenElement === st && document.exitFullscreen) document.exitFullscreen().catch(() => {}); }
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    clearPos(); slot = null; lostAt = 0; outAt = 0;
    if (m !== "inline") document.querySelectorAll(".pp-live").forEach(x => x.classList.remove("pp-live"));
    if (m !== "inline") dropRowSlots(m === "mini" ? "" : cur.key);
    st.hidden = false; marks();
    if (m === "inline" || m === "mini") { if (m === "mini") placeMini(true); place(); }
    if (o.focus) { const t = m === "inline" ? $q(".pp-up") : m === "mini" ? $q(".pp-up") : [...st.querySelectorAll(".pp-tools .btn")].find(b => !b.hidden); if (t) t.focus({ preventScroll: true }); }
  }
  /* Esc · 바깥 · 뒤로(중간 · 전체) — 사진 자리 · 작은 창에서 키운 것이면 그 모양으로, 처음부터 크게 연 것이면 닫기 */
  const back = viaBack => { if (!cur) return; if (cur.ret) go(cur.ret, { viaBack, focus: true }); else close(viaBack ? "back" : undefined); };
  /* Tab 이 재생기 끝을 넘을 때 — 중간 · 전체: 창 안에서 돈다 / 사진 자리: 그 사진 칸 앞 · 뒤로 이어진다(재생기는 body 끝에 있어도 읽는 순서는 사진 칸 자리) / 작은 창: 그냥 지나감 */
  function trap(dir){
    if (!cur) return;
    const vis = x => x.getClientRects().length && getComputedStyle(x).visibility !== "hidden";
    const own = [...st.querySelectorAll("button,a[href],iframe")].filter(x => !x.hidden && vis(x));
    if (MODAL(cur.mode)) { const t = dir > 0 ? own[0] : own[own.length - 1]; if (t) t.focus(); return; }
    const s = cur.mode === "inline" ? findSlot() : null;
    if (!s) { const t = dir > 0 ? null : own[own.length - 1]; if (t) t.focus(); else if (document.activeElement && st.contains(document.activeElement)) document.activeElement.blur(); return; }
    const A = [...document.querySelectorAll('a[href],button,input,select,textarea,summary,iframe,[tabindex]')].filter(x => !st.contains(x) && !s.contains(x) && !x.disabled && x.tabIndex >= 0 && !x.closest("[inert]") && vis(x));
    const pos = x => s.compareDocumentPosition(x);
    const t = dir > 0 ? A.find(x => pos(x) & Node.DOCUMENT_POSITION_FOLLOWING) : A.reverse().find(x => pos(x) & Node.DOCUMENT_POSITION_PRECEDING);
    if (t) t.focus(); else $q(".pp-up").focus();
  }
  function open(p, from, o = {}){
    if (!p || !ytOk(p.id)) { toast("이 영상은 주소를 몰라서 앱에서 못 틀어요"); return false; }
    el();
    const K = o.key || "", m = o.mode === "inline" && K ? "inline" : "big", keepMode = cur && cur.mode;
    if (!cur) opener = from || document.activeElement;
    else if (from && from !== opener && !st.contains(from)) opener = from;
    dropRowSlots(K);   // 다른 줄 · 다른 영상으로 옮기면 앞 줄의 빈 칸은 치운다
    cur = Object.assign({ marks: [] }, p, { key: K, mode: keepMode || m, ret: cur ? cur.ret : "" }); paint(true);
    if (m === "inline") row0(from, K);
    go(m, { focus: true });
    if (m === "big" && keepMode !== "big" && keepMode !== "full") cur.ret = "";   // 처음부터 크게(⤢ · 글 사이 단추) — 뒤로 · Esc 는 닫기
    return true;
  }
  /* 줄(운동 목록 · 오늘 ★)의 ▶ — 그 줄 바로 아래에 재생 칸 */
  function row0(from, K){ if (slotOf(K)) return true; const row = (from && from.closest && from.closest("[data-pprow]")) || rowOf(K); if (row) row.insertAdjacentHTML("afterend", rowSlot(K, true)); return !!slotOf(K); }
  /* 줄 아래 재생 칸 — 다시 그릴 때(render)도 그 줄 아래에 같은 칸이 나오게 */
  function rowSlot(K, force){
    if (!K || !(force || (cur && cur.key === K && cur.mode === "inline"))) return "";
    return `<div class="pp-slot pp-rowslot${cur && cur.short ? " tall" : ""}" data-ppk="${esc(K)}" role="presentation"></div>`;
  }
  function dropRowSlots(keep){ document.querySelectorAll(".pp-rowslot").forEach(x => { if (x.dataset.ppk !== keep) x.remove(); }); }
  const same = (a, b) => ["ex", "form", "sc", "raw", "url", "ppk", "mode"].every(k => a.dataset[k] === b.dataset[k]) && a.hasAttribute("data-psplay") === b.hasAttribute("data-psplay");
  /* 닫기 — ✕ 만(그리고 앱을 떠날 때). why: "back" = 뒤로로 이미 기록이 빠짐 · "leave" = 앱을 떠남 · 없음 = 사용자가 닫음(넣은 기록 한 칸 되돌림) */
  function close(why){
    if (!st || !cur) return;
    cur = null; if (raf) { cancelAnimationFrame(raf); raf = 0; } drag = null; st.classList.remove("drag");
    if (fsOn) { fsOn = false; if (document.fullscreenElement === st && document.exitFullscreen) document.exitFullscreen().catch(() => {}); }
    const F = st.querySelector(".pp-frame"); F.replaceChildren(); delete F.dataset.src;   // iframe 을 지워야 소리까지 멈춘다
    st.hidden = true; bg.hidden = true; st.dataset.mode = ""; st.classList.remove("big", "in", "full", "mini"); clearPos(); lockBack(false);
    document.querySelectorAll(".pp-live").forEach(x => x.classList.remove("pp-live")); dropRowSlots(""); slot = null; lostAt = 0; outAt = 0;
    const was = pushed; pushed = false;
    if (!why && was && history.state && history.state.psplay) history.back();
    const o = opener; opener = null;
    if (why !== "leave") {   // 연 단추로 초점을 돌려준다 — 그사이 다시 그려졌으면 같은 단추를 찾아서(다른 화면이면 없음)
      let t = o && o.isConnected ? o : null;
      if (!t && o && o.dataset) t = [...document.querySelectorAll("[data-psplay],a[data-ytu]")].find(b => same(b, o) && (!o.href || b.href === o.href)) || null;
      if (t) t.focus({ preventScroll: true });
    }
  }
  /* 뒤로(같은 주소) = 한 단계 작게 · 닫기. 크게 연 채 다른 화면으로 가면(#today 등) 브라우저가 hashchange 보다 popstate 를 먼저 보내므로
     — 연 때 주소(cur.h)와 다르면 뒤로가 아니라 화면 이동: 끄지 않고 작은 창으로 */
  window.addEventListener("popstate", () => { if (skipPop) { skipPop = false; return; } if (!cur || !MODAL(cur.mode)) return; pushed = false;
    if (cur.h != null && location.hash !== cur.h) { cur.ret = ""; go("mini"); } else back(true); });
  /* 다른 화면으로 가도 끄지 않는다 — 사진 자리 · 중간 · 전체는 작은 창으로(그 화면의 같은 사진 칸으로 돌아가면 ↩ 로 다시 사진 자리) */
  window.addEventListener("hashchange", () => { if (!cur) return; if (MODAL(cur.mode)) { pushed = false; cur.ret = ""; } if (cur.mode !== "mini") go("mini"); else marks(); });
  window.addEventListener("pagehide", () => { if (cur) close("leave"); });
  window.addEventListener("resize", () => { if (cur && cur.mode === "mini") placeMini(true); });
  document.addEventListener("fullscreenchange", () => { if (cur && cur.mode === "full" && fsOn && document.fullscreenElement !== st) { fsOn = false; go("big", { focus: true }); } });   // 기기 전체 화면을 Esc 로 나오면 중간 크기로
  /* 단추 누르기 → 지금 자료에서 다시 찾아 연다. data-mode="inline" = 그 사진 칸(data-ppk)에서 · 없으면 크게(중간) */
  function click(b){
    if (b.dataset.url != null) { open(playOfUrl(b.dataset.url, b.dataset.title, b.dataset.sub), b); return; }
    const e = exOf(b.dataset.ex); if (!e) { toast("그 운동을 못 찾았어요"); return; }
    const p = b.dataset.raw != null ? playOfSrc(e, b.dataset.raw) : playOfForm(e, (e.forms || []).find(f => f["이름"] === b.dataset.form), b.dataset.sc != null && b.dataset.sc !== "" ? +b.dataset.sc : null);
    open(p, b, { mode: b.dataset.mode, key: b.dataset.ppk || "" });
  }
  /* 위키 본문의 유튜브 링크(a[data-ytu]) — 그냥 누르면 앱 안 재생 · ⌘/Ctrl/Shift/가운데 누르기는 원래대로 새 탭 */
  function link(a, ev, title, sub){
    if (ev && (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button)) return false;
    const p = playOfUrl(a.href, title || a.textContent.trim(), sub); if (!p) return false;
    if (ev) ev.preventDefault();
    return open(p, a);
  }
  return { open, close, click, link, rowSlot, go: (m, o) => go(m, o || {}), isOpen: () => !!cur, mode: () => cur ? cur.mode : "", key: () => cur ? cur.key : "",
    cur: () => cur && Object.assign({}, cur, { start: ytStart(cur) }), resetMini: () => { miniAt = null; corner = 0; } };
})();
