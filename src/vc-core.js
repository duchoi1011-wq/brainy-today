/* ── 보컬 코치: 상태 · 저장 줄 · 기기 저장소 · 주소 ──
   서버 문서: vc.song/<id> 곡(악보 · 소절 · 포인트 · 반주 맞춤 · 내 기준 덮어쓰기 habitOv · habitOff) · vc.take/<id> 녹음 한 번의 판정 숫자 · 내 기준 판정(habits)과 피드백
     · vc.pref/main 지연 · 여유 · 내 피드백 기준(habits) · vc.talk 같이 하기.
   녹음과 직접 고른 파일은 이 기기에, 맥 등록 곡은 비공개 저장소에서 받아 IndexedDB에 둔다. */
let db = null, sampleApi = null;
const LIVE = { song: false, take: false, pref: false };
let SONGS = {}, TAKES = {}, PREF = null;
const pad = n => String(n).padStart(2, "0");
const nowIso = () => new Date().toISOString();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hm = iso => { const t = new Date(iso); return isNaN(t) ? "" : pad(t.getHours()) + ":" + pad(t.getMinutes()); };
const md = iso => { const t = new Date(iso); return isNaN(t) ? "" : pad(t.getMonth() + 1) + "-" + pad(t.getDate()); };
const ago = iso => { if (!iso) return "—"; const t = new Date(iso); if (isNaN(t)) return "—"; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 1440 ? Math.round(m / 60) + "시간 전" : Math.round(m / 1440) + "일 전"; };
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ":" + pad(s % 60); };
const DEV = (() => { let d = lsGet("vc.dev", ""); if (!d) { d = "d" + uid(); lsPut("vc.dev", d); } return d; })();
const ST_WORD = { ok: "✓ 됐어요", warn: "괜찮음", bad: "다시 연습", none: "판정 제외" };
const ST_ICON = { ok: "✓", warn: "!", bad: "✕", none: "—" };
/* 아이콘 한 벌 — 선 2px · 둥근 끝(공통 app-nav 단추와 같은 결). 판정 표시 ✓ ! ✕ 는 글이라 그대로 둔다 */
const IC = (() => { const s = (d, fill) => `<svg class="ic" viewBox="0 0 24 24" fill="${fill ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const star = '<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>';
  return { play: s('<path d="M7.5 5.2v13.6L19 12z"/>', 1), stop: s('<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>', 1), again: s('<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 4v4.6h4.6"/>'),
    vs: s('<path d="M4 8h14l-3.5-3.5"/><path d="M20 16H6l3.5 3.5"/>'), plus: s('<path d="M12 5v14M5 12h14"/>'), x: s('<path d="M6 6l12 12M18 6 6 18"/>'), chev: s('<path d="M9.5 6l6 6-6 6"/>'),
    star: s(star, 1), starO: s(star), gear: s('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
    score: s('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M11 17.5V12l4-1"/><circle cx="9.3" cy="17.5" r="1.7"/>'),
    mr: s('<path d="M4 17v-5a8 8 0 0 1 16 0v5"/><path d="M20 18a2 2 0 0 1-2 2h-1v-6h3zM4 18a2 2 0 0 0 2 2h1v-6H4z"/>'), orig: s('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/>'),
    log: s('<path d="M4 17l5-5 4 4 7-7"/><path d="M15 9h5v5"/>'), lyric: s('<path d="M5 7h14M5 12h10M5 17h7"/>'),
    vol: s('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>'),
    metro: s('<path d="M9.5 3h5l4 18h-13z"/><path d="M12 15l5-8"/><path d="M7.5 15h9"/>') }; })();
const icx = (n, c) => IC[n].replace('class="ic"', 'class="ic ' + c + '"');
/* 가사 잇기 — 한글은 붙여(「크게 불러」), 영어는 띄워 */
const lyJoin = L => { const a = L.filter(Boolean); return a.join(/[가-힣]/.test(a.join("")) ? "" : " ").replace(/- +/g, "").replace(/-$/, ""); };
/* 녹음 반주(MR) 음량은 마이크가 켜질 때 기기 출력이 줄어드는 점을 고려해 기본 150%(1.5), 0~300%(0~3.0)까지 조절한다.
   예전 판에서 음량 UI 없이 자동 저장된 mrVol(0.9) · guideVol(0.35)은 volSet 표시가 없으므로 새 기본값을 쓴다. */
const VOL_DEF = { mrVol: 1.5, guideVol: 1 };
const clampVol = (v, max, def) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.max(0, Math.min(max, n)) * 100) / 100 : def; };
function volOf(){
  const src = PREF && PREF.volSet ? PREF : lsGet("vc.vol", null);
  if (!src || !src.volSet) return Object.assign({}, VOL_DEF);
  return { mrVol: clampVol(src.mrVol, 3, VOL_DEF.mrVol), guideVol: clampVol(src.guideVol, 2, VOL_DEF.guideVol) };
}
const prefOf = () => Object.assign({ latencyMs: null, preBars: "auto", reps: 3, level: "mid" }, PREF || {}, volOf());
function setVol(patch, persist){
  const cur = volOf();
  const next = {
    mrVol: "mrVol" in patch ? clampVol(patch.mrVol, 3, cur.mrVol) : cur.mrVol,
    guideVol: "guideVol" in patch ? clampVol(patch.guideVol, 2, cur.guideVol) : cur.guideVol,
    volSet: true
  };
  lsPut("vc.vol", next);
  PREF = Object.assign(prefOf(), next);
  if (window.VA && VA.setMix) VA.setMix(next);
  if (persist && LIVE.pref) return savePref(next);
  return Promise.resolve(true);
}

function toast(m){ const t = document.getElementById("toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3800); }

/* ── 저장 — 먼저 이 기기 줄(vc.queue)에 쓰고 서버가 받은 뒤에만 뺀다(큰바위와 같은 방식 · 앱 규칙 19).
   서버 목록을 한 번도 못 읽었으면(LIVE) 줄에만 두고, 읽히면 저절로 올린다. 한 경로는 한 번에 하나만(INFLIGHT). */
const Q_KEY = "vc.queue";
const Q_FAIL = "기록에 못 올렸어요 · 이 기기에는 있어요 · 연결되면 저절로 올려요", Q_WAIT = "아직 서버 기록을 못 읽어서 이 기기에만 저장했어요 — 읽히면 저절로 올려요";
let QERR = "", FLUSHING = false;
const INFLIGHT = {};
const queue = () => lsGet(Q_KEY, {});
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const LIVE_OF = { "vc.song": "song", "vc.take": "take", "vc.pref": "pref" };
const isLive = path => { const k = LIVE_OF[path.slice(0, path.indexOf("/"))]; return k ? LIVE[k] : true; };
function qSet(path, data){ const q = queue(); q[path] = data; lsPut(Q_KEY, q); }
function qDropIf(path, sent){ const q = queue(); if (path in q && sameJson(q[path], sent)) { delete q[path]; lsPut(Q_KEY, q); } }
const pendingCount = () => Object.keys(queue()).length;
function sendOne(path){
  if (!db || INFLIGHT[path] || !isLive(path)) return Promise.resolve(false);
  const q = queue(); if (!(path in q)) return Promise.resolve(true);
  const data = q[path]; INFLIGHT[path] = true;
  let p; try { p = data === null ? db.doc(path).delete() : db.doc(path).set(data); } catch (e) { p = Promise.reject(e); }
  return Promise.resolve(p).then(() => {
      delete INFLIGHT[path]; qDropIf(path, data);
      if (path in queue()) return sendOne(path);
      if (!pendingCount() && QERR) { QERR = ""; paintSaved(); }
      return true; },
    () => { delete INFLIGHT[path]; QERR = Q_FAIL; paintSaved(); return false; });
}
function put(path, data){
  qSet(path, data);
  if (!db) { QERR = Q_FAIL; paintSaved(); return Promise.resolve(false); }
  if (!isLive(path)) { QERR = Q_WAIT; paintSaved(); return Promise.resolve(false); }
  return sendOne(path);
}
function flush(){
  if (!db || FLUSHING) return;
  FLUSHING = true;
  try { Object.keys(queue()).forEach(p => { if (!INFLIGHT[p] && isLive(p)) sendOne(p); }); } finally { FLUSHING = false; }
}
function paintSaved(){ const qb = document.getElementById("qbar"); if (qb) { qb.hidden = !QERR; qb.textContent = QERR ? "! " + QERR : ""; } }
const saveSong = s => { s.updatedAt = nowIso(); SONGS[s.id] = s; TLC.delete(s.id); return put("vc.song/" + s.id, s); };
const saveTake = t => { t.updatedAt = nowIso(); TAKES[t.id] = t; return put("vc.take/" + t.id, t); };
const savePref = p => { if (!LIVE.pref) { toast("설정을 아직 못 읽었어요 — 잠깐 뒤 다시 해 주세요"); return Promise.resolve(false); } PREF = Object.assign(prefOf(), p, { updatedAt: nowIso() }); return put("vc.pref/main", PREF); };
setInterval(flush, 20000);

/* ── 이 기기 저장소(IndexedDB) — 소리 · 사진. 열쇠: mr:<곡> · orig:<곡> · page:<곡>:<쪽> · rec:<녹음> · trk:<녹음>(작은 음 높이 줄) ── */
const VDB = (() => {
  let P = null;
  const open = () => P || (P = new Promise((res, rej) => { const r = indexedDB.open("vocal-coach", 1); r.onupgradeneeded = () => r.result.createObjectStore("blob"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = (mode, f) => open().then(d => new Promise((res, rej) => { const t = d.transaction("blob", mode), s = t.objectStore("blob"); let out; const q = f(s); if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }));
  return {
    put: (k, v) => tx("readwrite", s => s.put(v, k)),
    get: k => tx("readonly", s => s.get(k)),
    del: k => tx("readwrite", s => s.delete(k)),
    keys: () => tx("readonly", s => s.getAllKeys())
  };
})();
let HAVE = new Set();   /* 이 기기에 있는 소리 · 사진 열쇠 — 화면이 「있음 · 없음」을 바로 그리게 */
const refreshHave = () => VDB.keys().then(k => { HAVE = new Set(k); safeRender(); }, () => {});
const have = k => HAVE.has(k);

/* ── 곡 ── */
// Keep historical takes on their original measure grid.
const primarySong = id => Object.values(SONGS).find(s => s && !s.gone && s.previousSongId === id) || songOf(id);
const previousTakes = s => s.previousSongId && songOf(s.previousSongId) ? takeList(s.previousSongId).filter(t => t.res && !t.res.silent) : [];
const songList = () => Object.values(SONGS).filter(s => s && s.id && !s.gone && primarySong(s.id) === s).sort((a, b) => (!!b.star - !!a.star) || String(b.lastAt || b.updatedAt || "").localeCompare(String(a.lastAt || a.updatedAt || "")));
const songOf = id => SONGS[id] && !SONGS[id].gone ? SONGS[id] : null;
const takeList = sid => Object.values(TAKES).filter(t => t && t.id && t.song === sid && !t.gone).sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
const TLC = new Map();
function tlOf(s){ const k = s.id + "|" + (s.updatedAt || ""); const c = TLC.get(s.id); if (c && c.k === k) return c.tl; const tl = VCSONG.timeline(s); TLC.set(s.id, { k, tl }); return tl; }
const hasNotes = s => (s.measures || []).some(m => (m.notes || []).length);
/* 연습 범위 주소 — all · p<소절 번호> · m<자리>-<자리> */
function scopeOf(s, key){
  const tl = tlOf(s), N = tl.occ.length, sung = tl.occ.filter(o => o.sing);
  if (!key || key === "all") return { key: "all", kind: "all", from: 1, to: N, label: "전체 한 번", first: sung.length ? sung[0].pos : 1 };
  let m = /^p(\d+)(?:-(\d+))?$/.exec(key);
  if (m) {
    const idx=+m[1], ph=s.phrases?.[idx-1];
    if (!ph) return null;
    if (m[2]) {
      const lastIdx=+m[2], last=s.phrases[lastIdx-1];
      if (!last || lastIdx<=idx || last.to> N || last.from<=ph.to) return null;
      return {key,kind:"phrase",from:ph.from,to:last.to,idx,lastIdx,label:idx+"–"+lastIdx+"소절"};
    }
    return {key,kind:"phrase",from:ph.from,to:ph.to,idx,label:ph.name || "소절 "+idx};
  }
  m = /^m(\d+)-(\d+)$/.exec(key);
  if (m) { const a = Math.max(1, Math.min(+m[1], +m[2])), b = Math.min(N, Math.max(+m[1], +m[2])); return { key, kind: "range", from: a, to: b, label: a===b ? posLabel(s,a)+"마디" : `${posLabel(s, a)}~${posLabel(s, b)}마디` }; }
  return null;
}
const posLabel = (s, pos) => { const o = tlOf(s).occ.find(x => x.pos === pos); return o ? o.label : String(pos); };
const pointsOf = s => s.points || {};
const KIND = VCSONG.POINT_KINDS;

/* ── 주소 — 자리마다 #… (앱 규칙 9) ── */
function route(){
  const a = decodeURIComponent((location.hash || "").slice(1)).split("/");
  const v = a[0] || "today";
  if (v === "song" && a[1]) {
    if (a[2] === "sing") return { v: "sing", sid: a[1], scope: a[3] || "all" };
    if (a[2] === "take") return { v: "take", sid: a[1], tid: a[3] || "", m: a[4] === "m" ? +a[5] || 0 : 0 };
    if (a[2] === "check") return { v: "check", sid: a[1], sub: a[3] || "" };
    if (a[2] === "talk") return { v: "talk", sid: a[1] };
    return { v: "song", sid: a[1], sel: a[2] === "m" ? a[3] || "" : "" };
  }
  if (v === "log") { const vs = a[2] === "vs" && /^(\w+)-(\w+)$/.exec(a[3] || ""); return { v: "log", sid: a[1] || "", vs: vs ? [vs[1], vs[2]] : null, tid: a[2] === "t" ? a[3] || "" : "" }; }
  if (v === "settings" && a[1] === "habits") return { v: "habits" };
  if (["today", "songs", "add", "settings"].includes(v)) return { v };
  return { v: "today" };
}
const go = h => { if (location.hash === h) render(); else location.hash = h; };
const WORK = ["sing", "check"];

/* 머리말 — 뒤로 + 제목 + 한 줄(.hd-row 한 줄). 공통 이동 단추 줄(.anav-row)은 app-nav 가 그 앞에 끼운다.
   일하는 화면(부르기 · 악보 확인)의 폰 머리말은 「← 곡 이름」 하나 + 제목 + 한 줄 — 모양은 vc.css `body.work header`, 붙는 줄은 render() 의 [data-pf-keep] */
function head(o){
  const hd = document.getElementById("hd");
  let b = hd.querySelector(".back"); if (o.back) { if (!b) { b = document.createElement("a"); b.className = "back"; hd.querySelector(".brand").before(b); } b.href = o.back[0]; b.innerHTML = `<span>← ${esc(o.back[1])}</span>`; b.setAttribute("aria-label", o.back[1] + " — 돌아가기"); } else if (b) b.remove();
  hd.querySelector("h1").textContent = o.title || "보컬 코치";
  document.getElementById("sub").textContent = o.sub || "";
  document.title = (o.title && o.title !== "보컬 코치" ? o.title + " · " : "") + "보컬 코치";
}

/* 서버 알림이 손을 떼기 직전의 단추를 교체해 탭이 사라지지 않게 한다. */
let renderT = 0, holdUI = 0;
document.addEventListener("pointerdown",e=>{
  if (e.target.closest?.("#sg-foot,.cmp,.practice-actions,.retry-bar,.practice-choice,#sg-opts,#sg-study,#judge-basis,.pitch-guide,#pg,#lg-list")) holdUI=Date.now()+5000;
},true);
for (const evt of ["pointerup","pointercancel"]) document.addEventListener(evt,()=>{
  if (holdUI) holdUI=Date.now()+180;
},true);
const safeRender = () => {
  if (SING.starting || CMP.pending || Date.now()<holdUI) {
    clearTimeout(renderT); renderT=setTimeout(safeRender,250); return;
  }
  if (document.querySelector(".range-pick[open],#sg-study[open]")) return;
  const a = document.activeElement; if (a && (a.tagName === "TEXTAREA" || a.tagName === "INPUT" || a.tagName === "SELECT") && document.getElementById("view").contains(a)) { clearTimeout(renderT); renderT = setTimeout(safeRender, 1500); return; } if (window.VA && VA.busy()) return; render(); };
function render(){
  const r = route(), V = document.getElementById("view");
  if ((r.v === "song" && !r.sel) || (r.v === "sing" && /^(all|p[0-9-]+)$/.test(r.scope))) {
    const main = primarySong(r.sid);
    if (main && main.id !== r.sid) {
      location.replace("#song/" + encodeURIComponent(main.id) + (r.v === "sing" ? "/sing/" + r.scope : ""));
      return;
    }
  }
  const cursors = V.dataset.route === location.hash ? document.querySelectorAll(".cmp[data-ms], #sg-foot[data-ms]") : [];
  V.dataset.route = location.hash;
  const work = WORK.includes(r.v), hrow = document.querySelector("#hd .hd-row");
  document.body.classList.toggle("work", work);
  /* 일하는 화면은 탭 줄이 없으니 나가는 길(「← 곡 이름」 줄)을 폰에서 내려도 붙여 둔다 — 공통 phone-fit 의 [data-pf-keep]. 다른 화면은 머리말이 통째로 올라간다 */
  if (hrow && hrow.hasAttribute("data-pf-keep") !== work) { hrow.toggleAttribute("data-pf-keep", work); if (window.PFIT) requestAnimationFrame(() => PFIT.fit()); }
  document.querySelectorAll("#tabbar a").forEach(a => { const on = a.dataset.v === ({ song: "songs", add: "songs", take: "songs", talk: "songs", settings: "today", habits: "today" }[r.v] || r.v); a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  const f = VIEWS[r.v] || VIEWS.today;
  let html = "";
  try { html = f(r); } catch (e) { console.error(e); html = `<div class="errbox"><b>이 화면을 그리다 멈췄어요</b><span>${esc(e.message || e)}</span><a class="btn" href="#today">오늘로</a></div>`; }
  const mediaSong = r.sid ? songOf(r.sid) : r.v === "today" ? songList()[0] : null;
  V.innerHTML = mediaBanner(mediaSong) + html;
  if (mediaPending(mediaSong)) loadMedia(mediaSong);
  const paper = document.getElementById("vc-paper");
  if (paper && mediaSong && have("pdf:" + mediaSong.id)) showPaper(mediaSong, paper);
  document.getElementById("sheetwrap").innerHTML = SHEET[r.v] ? SHEET[r.v](r) : "";
  if (AFTER[r.v]) try { AFTER[r.v](r); } catch (e) { console.error(e); }
  if (cursors.length) restoreCursors(cursors);
  if (r.v === "take" || r.v === "sing") {
    const keys = ["orig:"+r.sid, r.v==="take" ? "rec:"+r.tid : "mr:"+r.sid];
    keys.filter(have).forEach(k=>VA.warm(k).catch(()=>{}));
  }
  WT.mount();
  if (window.LN && LN.scan) try { LN.scan(); } catch (e) {}
}
const VIEWS = {}, SHEET = {}, AFTER = {};
window.addEventListener("hashchange", () => { const T = document.getElementById("toast"); if (T) T.hidden = true; if (window.VA) VA.stopAll("주소가 바뀌어 멈췄어요"); window.scrollTo(0, 0); render(); });

/* 누르기 — data-act="이름" (+ data-*) 를 ACT 에서 찾는다. 열 곳 없는 단추는 만들지 않는다(앱 규칙 27) */
const ACT = {};
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-act]"); if (!b || b.closest("#wt")) return;
  const f = ACT[b.dataset.act]; if (!f) return;
  e.preventDefault();
  Promise.resolve().then(() => f(b, e)).catch(err => { console.error(err); toast("멈췄어요 — " + (err && err.message || err)); });
});
document.addEventListener("change", e => { const b = e.target.closest && e.target.closest("[data-change]"); if (b && ACT[b.dataset.change]) Promise.resolve().then(() => ACT[b.dataset.change](b, e)).catch(err => toast("멈췄어요 — " + (err && err.message || err))); });

/* ── 시작 ── */
WT.setup({ coll: "vc.talk", toast: m => toast(m) });
async function init(){
  render(); await refreshHave();
  const cl = window.claude; if (!cl || !cl.use) return;
  db = await cl.use("db").catch(() => null); if (!db) { render(); return; }
  WT.connect(db, null);
  cl.use("sample").then(s => { sampleApi = s; WT.connect(db, s); if (window.VC_RESUME) VC_RESUME(); }, () => {});
  const coll = (name, set, live, after) => db.collection(name).onSnapshot(snap => { const m = {}; snap.docs.forEach(d => { if (d.exists) m[d.id] = d.data(); });
    const q = queue(), pre = name + "/"; Object.keys(q).forEach(p => { if (p.indexOf(pre) === 0) { if (q[p] === null) delete m[p.slice(pre.length)]; else m[p.slice(pre.length)] = q[p]; } });
    set(m); if (!snap.metadata.fromCache) { LIVE[live] = true; flush(); } safeRender(); if (after) after(); }, () => {});
  coll("vc.song", m => { SONGS = m; TLC.clear(); }, "song");
  coll("vc.take", m => { TAKES = m; }, "take", () => { if (window.VC_RESUME) VC_RESUME(); });
  db.doc("vc.pref/main").onSnapshot(s => { const q = queue()["vc.pref/main"]; PREF = q || (s.exists ? s.data() : null) || null; if (!s.metadata || !s.metadata.fromCache) { LIVE.pref = true; flush(); } safeRender(); }, () => {});
}
