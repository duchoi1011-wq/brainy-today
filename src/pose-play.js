/* ── ▶ 앱 안 영상 재생 (2026-12-24 동욱 「운동자세에서 영상을 그 웹에서 바로틀수 있게 만들어줘」).
   pose.html 본 스크립트 안에 끼운다(@include 자리) — esc · exOf · toast 같은 기존 것을 그대로 쓴다.
   · 어디서: 교과서 시범 사진 위 ▶ (자세 시점 · 장면마다 그 장면 시점) · 자세 카드 · 장면 설명 줄 · 영상 정리 카드 · 영상 자세히 ·
     운동 정보 글의 원본(x.src) · 위키 본문의 유튜브 링크([글](https://youtu.be/…?t=90) · youtube.com/watch?v=… · /shorts/ · /embed/).
   · 무엇을: 맥 동기화가 넣은 유튜브 id 그대로 — 장면 vid → 장면 출처(src)의 영상 → 자세 vid → 자세 출처의 영상 → (출처가 아예 없을 때만) 운동 페이지 첫 영상 e.yt.
     출처가 적혀 있는데 그 영상 id 를 모르면 다른 영상으로 메우지 않는다(엉뚱한 영상의 그 시점이 뜨지 않게) — 그땐 재생 단추 없이 시점 글만.
     시점이 없으면(자세 · 장면) 영상 id 만 맞으면 처음부터. 제목 · 코치 · 가로세로(쇼츠 = 세로)는 장면마다 그 영상으로.
     링크는 유튜브 주소(youtube.com · www · m · youtu.be · youtube-nocookie)이고 id 가 11자일 때만 — 그 밖의 링크는 그대로 새 탭.
   · 어떻게: 유튜브 공식 iframe(youtube-nocookie · content-watch.js 재생 창과 같은 주소 모양) — 누르기 전엔 iframe 이 없다(받지 않음).
     재생기는 #view 밖 body 에 <dialog> 하나 — 다시 그려도(render) 안 꺼지고, 다른 영상을 누르면 같은 재생기에서 바뀐다.
     닫기 = ✕ · Esc · 바깥 누르기 · 폰/브라우저 뒤로(열 때 기록 한 칸) · 다른 화면으로 가기(hashchange). 닫으면 iframe 을 지워 소리까지 멈춘다.
     안 뜨거나(삽입 막힌 영상 · 오프라인) 막히면 늘 보이는 「유튜브에서 열기 ↗」(같은 시점) 링크로.
   · 영상 · 시청 기록은 어디에도 저장하지 않는다(재생은 읽기만). ── */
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
const ytEmbed = (id, s) => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?start=${s | 0}&autoplay=1&playsinline=1&rel=0`;
const ytWatch = (id, s) => `https://youtu.be/${encodeURIComponent(id)}${s ? "?t=" + (s | 0) : ""}`;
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
/* 영상 한 편의 이름표 — 코치 · 제목 · 세로(쇼츠). 출처 표에서 id 로 먼저, 없으면 그 영상을 뽑은 출처로 */
function vidMeta(e, R){
  const s0 = ((e && e.srcs) || []).find(s => s.vid === R.id) || srcOf(e, R.raw);
  return { sub: s0 ? [s0.ch, vtitle(s0)].filter(Boolean).join(" — ") : "", short: !!(s0 && shortOf(s0)) };
}
/* 재생할 것 하나 {id, t, title, sub, short, marks:[같은 모양]} — k = 장면 번호(없으면 자세 시점). t = null 이면 처음부터 */
function playOfForm(e, f, k){
  if (!e || !f) return null;
  const S = scenesOf(f), n = f["이름"];
  const one = (R, t, lab) => R && Object.assign({ id: R.id, t, lab: lab || n, title: `${e.name} · ${n}${lab && lab !== n ? " · " + lab : ""}` }, vidMeta(e, R));
  const marks = S.map(x => one(sceneRes(e, f, x), ytSec(x.t), x.lab)).filter(Boolean);
  const p = k != null && S[k] ? one(sceneRes(e, f, S[k]), ytSec(S[k].t), S[k].lab) : one(formRes(e, f), ytSec(f["시점"]), "");
  if (!p) return null;
  p.marks = marks.length > 1 || (marks.length === 1 && (marks[0].id !== p.id || marks[0].t !== p.t)) ? marks : [];
  return p;
}
function playOfSrc(e, raw){
  const s = srcOf(e, raw); if (!s || !ytOk(s.vid)) return null;
  return { id: s.vid, t: null, title: vtitle(s), sub: [s.ch, mmss(s.sec)].filter(Boolean).join(" · "), short: shortOf(s), marks: [] };
}
function playOfUrl(u, title, sub){
  const y = ytParse(u); if (!y) return null;
  return { id: y.id, t: y.t, title: title || "유튜브 영상", sub: sub || "", short: y.short, marks: [] };
}
/* 단추 — 누르면 재생기. 데이터는 단추에 담지 않고 운동 · 자세 · 장면 번호만(누를 때 지금 자료에서 다시 찾는다) */
function playBtn(cls, label, aria, o){
  const a = Object.entries(o).map(([k, v]) => ` data-${k}="${esc(v)}"`).join("");
  return `<button type="button" class="${cls}" data-psplay${a} aria-label="${esc(aria)}" aria-haspopup="dialog">${label}</button>`;
}
const fromWord = t => t != null ? ytClock(t) + "부터" : "처음부터";
/* 자세(k 없음) · 장면(k) 재생 단추 — 영상 id 를 모르면 "". 시점이 없으면 처음부터 */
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

const PSPLAY = (() => {
  let dlg = null, cur = null, opener = null, pushed = false;
  function el(){
    if (dlg) return dlg;
    dlg = document.createElement("dialog"); dlg.id = "psplay"; dlg.className = "pp"; dlg.setAttribute("aria-labelledby", "psplay-h");
    dlg.innerHTML = `<div class="pp-head"><div class="pp-t"><h2 id="psplay-h"></h2><p class="pp-sub small"></p></div><button type="button" class="btn sm pp-x" data-ppclose aria-label="영상 닫기">✕ 닫기</button></div>
      <div class="pp-frame"></div><div class="pp-marks" role="group" aria-label="장면으로 건너뛰기"></div><p class="pp-foot small"></p>`;
    dlg.addEventListener("cancel", ev => { ev.preventDefault(); close(); });   // Esc
    dlg.addEventListener("click", ev => {
      if (ev.target === dlg) { close(); return; }   // 바깥(배경) 누르기
      if (ev.target.closest("[data-ppclose]")) { close(); return; }
      const m = ev.target.closest("[data-ppat]");
      if (m && cur) { const i = +m.dataset.ppat, x = cur.marks[i]; if (!x) return;
        cur = Object.assign({}, x, { marks: cur.marks }); paint(true);   // 장면의 영상 · 시점 · 제목 · 코치 · 가로세로 모두 그 장면으로
        const b = dlg.querySelector(`[data-ppat="${i}"]`); if (b) b.focus(); }   // 칩을 다시 그려도 초점은 그 칩에
    });
    document.body.appendChild(dlg);
    return dlg;
  }
  function paint(frame){
    const d = el(), p = cur, at = p.t != null ? ytClock(p.t) : "";
    d.querySelector("#psplay-h").textContent = "▶ " + p.title;
    d.querySelector(".pp-sub").textContent = [p.sub, fromWord(p.t)].filter(Boolean).join(" · ");
    const F = d.querySelector(".pp-frame"); F.classList.toggle("tall", !!p.short);
    const src = ytEmbed(p.id, p.t || 0);
    if (frame || F.dataset.src !== src) {   // 새 iframe 으로 바꾼다 — 있던 iframe 의 src 만 바꾸면 브라우저 뒤로 기록이 늘어난다
      F.dataset.src = src;
      const f = document.createElement("iframe");
      f.src = src; f.title = p.title + " — 유튜브 영상"; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin"; f.setAttribute("allowfullscreen", "");
      F.replaceChildren(f);
    }
    d.querySelector(".pp-marks").innerHTML = (p.marks || []).map((m, i) => { const on = m.id === p.id && m.t === p.t;
      return `<button type="button" class="btn sm${on ? " on" : ""}" data-ppat="${i}" aria-pressed="${on}" aria-label="${esc(m.lab)} ${fromWord(m.t)}">${esc(m.lab)} <span class="num">${m.t != null ? ytClock(m.t) : "처음"}</span></button>`; }).join("");
    d.querySelector(".pp-foot").innerHTML = `${navigator.onLine === false ? "인터넷이 끊겨 있어요 — " : "안 나오거나 막힌 영상이면 "}<a href="${esc(ytWatch(p.id, p.t))}" target="_blank" rel="noopener">유튜브에서 ${at ? at + "부터 " : ""}열기 ↗</a>`;
  }
  function open(p, from){
    if (!p || !ytOk(p.id)) { toast("이 영상은 주소를 몰라서 앱에서 못 틀어요"); return false; }
    const d = el(), was = d.open;
    cur = Object.assign({ marks: [] }, p); paint(true);
    if (!was) {
      opener = from || document.activeElement;
      if (d.showModal) d.showModal(); else d.setAttribute("open", "");
      try { history.pushState(Object.assign({}, history.state, { psplay: 1 }), ""); pushed = true; } catch (e) { pushed = false; }
    }
    const x = d.querySelector("[data-ppclose]"); if (x) x.focus();
    return true;
  }
  const same = (a, b) => ["ex", "form", "sc", "raw", "url"].every(k => a.dataset[k] === b.dataset[k]) && a.hasAttribute("data-psplay") === b.hasAttribute("data-psplay");
  /* why: "back" = 뒤로로 이미 기록이 빠짐 · "nav" = 다른 화면으로 감(기록 그대로) · 없음 = 사용자가 닫음(넣은 기록 한 칸 되돌림) */
  function close(why){
    if (!dlg || !cur) return;
    cur = null;
    const F = dlg.querySelector(".pp-frame"); F.replaceChildren(); delete F.dataset.src;   // iframe 을 지워야 소리까지 멈춘다
    if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
    const was = pushed; pushed = false;
    if (!why && was && history.state && history.state.psplay) history.back();
    const o = opener; opener = null;
    if (why !== "nav") {   // 연 단추로 초점을 돌려준다 — 그사이 다시 그려졌으면 같은 단추를 찾아서
      let t = o && o.isConnected ? o : null;
      if (!t && o && o.dataset) t = [...document.querySelectorAll("[data-psplay],a[data-ytu]")].find(b => same(b, o) && (!o.href || b.href === o.href)) || null;
      if (t) t.focus({ preventScroll: true });
    }
  }
  window.addEventListener("popstate", () => { if (cur) close("back"); });
  window.addEventListener("hashchange", () => { if (cur) close("nav"); });
  window.addEventListener("pagehide", () => { if (cur) close("nav"); });
  /* 단추 누르기 → 지금 자료에서 다시 찾아 연다 */
  function click(b){
    if (b.dataset.url != null) { open(playOfUrl(b.dataset.url, b.dataset.title, b.dataset.sub), b); return; }
    const e = exOf(b.dataset.ex); if (!e) { toast("그 운동을 못 찾았어요"); return; }
    const p = b.dataset.raw != null ? playOfSrc(e, b.dataset.raw) : playOfForm(e, (e.forms || []).find(f => f["이름"] === b.dataset.form), b.dataset.sc != null && b.dataset.sc !== "" ? +b.dataset.sc : null);
    open(p, b);
  }
  /* 위키 본문의 유튜브 링크(a[data-ytu]) — 그냥 누르면 앱 안 재생 · ⌘/Ctrl/Shift/가운데 누르기는 원래대로 새 탭 */
  function link(a, ev, title, sub){
    if (ev && (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button)) return false;
    const p = playOfUrl(a.href, title || a.textContent.trim(), sub); if (!p) return false;
    if (ev) ev.preventDefault();
    return open(p, a);
  }
  return { open, close, click, link, isOpen: () => !!cur, cur: () => cur && Object.assign({}, cur) };
})();
