/* Brainy 홈 — claude.ai 밖에서 돌리기 위한 받침.
   앱 코드는 window.claude.use("db"|"mcp"|"sample"|"downloads") 를 그대로 쓰고,
   여기서 db 를 Supabase `docs` 표(실시간)로 바꿔 준다. 로그인 = Supabase Auth, 데이터는 주인 계정만(RLS). */
(function () {
  "use strict";
  var SB_URL = "https://fwmkpwisgkvontzpasym.supabase.co";
  var SB_KEY = "sb_publishable_uuyp3LdaEeKr002cSVrfhw_hWy1Q8i3"; // 공개용 키
  // 같은 주소 아래 앱 셋(Brainy 홈 · 맥 단축키 · 체화 단어장)이 이 받침을 같이 쓴다. 앱마다 자기 컬렉션만 읽는다.
  var APP = window.BRAINY_APP || { key: "home", name: "Brainy 홈", icon: "icon.svg" };
  var OTHER = ["work_result", "ai", "ai_out", "sc.data", "sc.marks", "additions", "requests", "vo.data", "vo.ids", "progress", "ctx", "mac", "ct.data", "ct.set", "cr.data", "cr.memo", "cr.study", "cr.tog", "ad.data", "bchat", "vo.cap", "mk.data", "mk.req", "px.edit"]; // 홈이 안 읽는 것 (vo.cap = 단어장 암기 사진 원본 — 크다) (mac = 맥 동기화 신호, 새로고침 버튼이 따로 본다)
  function mine(coll) { return APP.colls ? APP.colls.indexOf(coll) >= 0 : OTHER.indexOf(coll) < 0; }
  // 여러 앱이 같이 쓰는 컬렉션(cmd 등)에서 이 앱 것만 받는다 — APP.only = { cmd: { from: "vocab" } } (2026-11-28 단어장이 다른 앱 cmd 113줄까지 받던 일)
  var ONLY = APP.only || {};
  function keep(coll, data) { var f = ONLY[coll]; return !f || (!!data && Object.keys(f).every(function (k) { return data[k] === f[k]; })); }
  function inList(a) { return "(" + a.map(function (x) { return '"' + x + '"'; }).join(",") + ")"; }
  var CACHE_KEY = "brainy-docs-v1" + (APP.key === "home" ? "" : ":" + APP.key);
  var OLD_APP = "https://claude.ai/artifact/KNwrPxJ79E83vgSTL3447n";
  /* 🔐 로그인 받침이 멈추지 않게 (2026-12-27 동욱 아이폰 「데이터에 아직 연결되지 않았어요 · 0/0」 — 로그인 화면도 새로고침 단추도 없이 멈춤).
     supabase-js 2.45 는 첫 로그인 알림(INITIAL_SESSION)을 ① 인증 잠금(navigator.locks — 같은 주소의 다른 탭 · 멈춘 아이폰 탭이 쥐고 있으면 끝없이 기다림)과
     ② 토큰 새로 받기 요청(끝 시간 없음 — LTE · 망 전환 때 응답이 안 오면 끝없이 기다림)이 끝난 뒤에야 보낸다. 둘 다 끝없이 기다리지 않게:
     잠금은 5초 기다린 뒤 빼앗아 진행(supabase-js 최신판과 같은 복구) · 0 은 「바로 안 되면 다음 차례로」 그대로, 인증 요청(/auth/v1/)만 12초에 끊는다
     (끊기면 라이브러리가 「다시 해 볼 수 있는 실패」로 보고 세션을 지우지 않는다). 데이터 · 함수 요청은 그대로. 저장 열쇠 이름은 라이브러리 기본값 그대로 적어 둔다 */
  var SB_STORE = "sb-fwmkpwisgkvontzpasym-auth-token", LOCK_WAIT = 5000, AUTH_FETCH_MS = 12000;
  function authLock(name, wait, fn) {
    var L = window.navigator && navigator.locks;
    if (!L || typeof L.request !== "function" || typeof AbortController === "undefined") return Promise.resolve().then(fn);
    var run = null;
    function go() { if (!run) run = Promise.resolve().then(fn); return run; }   // fn 은 한 번만 — 잡은 뒤 다른 탭이 빼앗아 가도 하던 일 결과를 그대로 돌려준다
    if (wait === 0) return L.request(name, { mode: "exclusive", ifAvailable: true }, function (lock) {
      if (!lock) { var e0 = new Error("인증 잠금이 바빠요"); e0.isAcquireTimeout = true; throw e0; }
      return go();
    }).catch(function (e) { if (run) return run; throw e; });
    var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, wait > 0 ? wait : LOCK_WAIT);
    return L.request(name, { mode: "exclusive", signal: ac.signal }, function () { clearTimeout(t); return go(); }).catch(function (e) {
      clearTimeout(t);
      if (run) return run;
      if (!(e && e.name === "AbortError" && ac.signal.aborted)) throw e;
      return L.request(name, { mode: "exclusive", steal: true }, go).catch(function (e2) { if (run) return run; throw e2; });   /* 멈춘 탭이 쥔 잠금 — 빼앗아 한 번만 진행 */
    });
  }
  function authFetch(url, opt) {
    if (String(url).indexOf("/auth/v1/") < 0 || (opt && opt.signal) || typeof AbortController === "undefined") return fetch(url, opt);
    var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, AUTH_FETCH_MS);
    return fetch(url, Object.assign({}, opt, { signal: ac.signal })).then(function (r) { return r; }, function (e) { clearTimeout(t); throw e; });
  }
  var sb = window.supabase && window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: SB_STORE, lock: authLock }, global: { fetch: authFetch } });
  /* 이 기기에 로그인 기록(새로 받기 열쇠)이 남아 있나 — 화면을 지울지(진짜 로그아웃) 다시 이을지(연결 실패)만 가른다. 열쇠 값은 읽어 쓰지 않는다.
     이것만으로는 「로그인됨」이 아니다 — 개인 사본을 보이거나 쓰기를 여는 건 라이브러리가 준 세션(start)뿐 (2026-12-27 Codex 검수: 기록만 보고 사본을 보이던 peek 를 없앰) */
  function storedUser() { try { var s = JSON.parse(localStorage.getItem(SB_STORE) || "null"); return s && s.refresh_token && s.user && s.user.id ? String(s.user.id) : null; } catch (e) { return null; } }

  /* ---------- 문서 저장소 ---------- */
  var docs = {};            // path -> data
  var subs = [];            // {kind, path|coll, cb, order, dir, lim}
  var state = { cached: false, live: false };
  var pending = {};         // path -> 진행 중인 쓰기 수
  var readyResolve, ready = new Promise(function (r) { readyResolve = r; });

  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function collOf(path) { return path.slice(0, path.lastIndexOf("/")); }
  function idOf(path) { return path.slice(path.lastIndexOf("/") + 1); }
  function docSnap(path, fromCache) {
    var d = docs[path];
    return { id: idOf(path), exists: d !== undefined, data: function () { return clone(d); }, metadata: { fromCache: !!fromCache } };
  }
  function collSnap(s, fromCache) {
    var pre = s.coll + "/", list = [];
    Object.keys(docs).forEach(function (p) { if (p.indexOf(pre) === 0 && p.indexOf("/", pre.length) < 0) list.push(p); });
    if (s.order) {
      var f = s.order, sign = s.dir === "desc" ? -1 : 1;
      list = list.filter(function (p) { return docs[p] && docs[p][f] != null; });
      list.sort(function (a, b) { var x = docs[a][f], y = docs[b][f]; return (x < y ? -1 : x > y ? 1 : 0) * sign; });
    } else list.sort();
    if (s.lim) list = list.slice(0, s.lim);
    return { docs: list.map(function (p) { return docSnap(p, fromCache); }), metadata: { fromCache: !!fromCache } };
  }
  function fire(s, fromCache) {
    if (s.srv && s.srv()) fromCache = false;   /* 따라 보는 문서(follow) — 서버에서 먼저 읽었으니 앱 자료가 사본이어도 이 문서는 최신이다 (2026-12-29) */
    try { s.cb(s.kind === "doc" ? docSnap(s.path, fromCache) : collSnap(s, fromCache)); } catch (e) { console.error(e); }
  }
  function notify(path) {
    var c = collOf(path);
    subs.forEach(function (s) { if ((s.kind === "doc" && s.path === path) || (s.kind === "coll" && s.coll === c)) fire(s, false); });
  }
  function notifyAll(fromCache) { subs.forEach(function (s) { fire(s, fromCache); }); }
  function listen(s) {
    subs.push(s);
    if (state.live) setTimeout(function () { fire(s, false); }, 0);
    else if (state.cached) setTimeout(function () { fire(s, true); }, 0);
    return function () { var i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
  }
  // 지난번 화면 사본은 IndexedDB 에 둔다 — localStorage 는 같은 주소의 모든 앱이 합쳐 5MB 라, 넘으면 저장이 실패해 사본이 지워지고
  // 켤 때마다 「불러오는 중」에서 전부 받을 때까지 기다렸다 (2026-12-04 홈 10.6MB). IndexedDB 가 안 되는 곳에서만 localStorage 로.
  var idbP = null;
  function idb() {
    if (!idbP) idbP = new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(new Error("no idb")); return; }
      var rq = indexedDB.open("brainy-cache", 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore("kv"); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return idbP;
  }
  function idbDo(mode, fn) {
    return idb().then(function (d) { return new Promise(function (res, rej) {
      var tx = d.transaction("kv", mode), r = fn(tx.objectStore("kv"));
      tx.oncomplete = function () { res(r && r.result); }; tx.onerror = tx.onabort = function () { rej(tx.error); };
    }); });
  }
  /* 사본은 { v: 2, uid, docs } — 어느 계정 몫인지 붙여 둔다. 계정 확인(start) 전엔 열지 않고, 다른 계정 몫이면 보이지 않는다.
     계정 표시가 없는 옛 사본은 누구 것인지 몰라 열지 않는다. 첫 연결 성공 뒤 새 사본으로 교체한다 */
  function cacheOf(c) {
    if (!c || typeof c !== "object") return null;
    if (c.v === 2) return c.docs && typeof c.docs === "object" && Object.keys(c.docs).length ? { uid: String(c.uid || ""), docs: c.docs } : null;
    return null;
  }
  function cacheGet() {
    return idbDo("readonly", function (st) { return st.get(CACHE_KEY); }).then(function (v) {
      if (v) return v;
      var c = null; try { c = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (e) {}   // 옛 사본(localStorage)이 남아 있으면 한 번 쓴다
      return c;
    }, function () { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (e) { return null; } });
  }
  function cachePut(v) {
    return idbDo("readwrite", function (st) { return st.put(v, CACHE_KEY); }).then(function () {
      try { localStorage.removeItem(CACHE_KEY); } catch (e) {}   // IndexedDB 로 옮겼으니 다른 앱 몫의 5MB 를 비운다
    }, function () {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(v)); } catch (e) { try { localStorage.removeItem(CACHE_KEY); } catch (e2) {} }
    });
  }
  function cacheDrop() {
    try { localStorage.removeItem(CACHE_KEY); } catch (e) {}
    idbDo("readwrite", function (st) { return st.delete(CACHE_KEY); }).catch(function () {});
  }
  var saveT;
  /* 사본 저장 — 그 계정으로 서버에서 다 받은 뒤(live)에만, 그 계정 표시를 붙여. 1.5초 사이 계정이 바뀌거나 로그아웃하면 쓰지 않는다 */
  function saveCache() {
    clearTimeout(saveT);
    var who = uid, ep = acct;
    if (!who) return;
    saveT = setTimeout(function () { if (ep !== acct || uid !== who || !state.live) return; cachePut({ v: 2, uid: who, docs: clone(docs) }); }, 1500);
  }
  function err(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
  /* 쓰기 막기 — 계정 확인 전(uid 없음)엔 아무것도, 지난 화면(서버에서 아직 다 못 받음)에선 따라 보는 문서(서버에서 먼저 읽음) 말고는 쓰지 않는다.
     「지난 화면」은 보기만이라 — 낡은 사본으로 만든 통째 값이 서버의 새 값을 덮지 않게. 막으면 화면 사본도 그대로 둔다 */
  function blocked(path) {
    if (!uid) return err("unavailable", "로그인을 확인하기 전이라 저장하지 않았어요 — 연결되면 다시 해 주세요");
    if (!state.live && !follows[path]) return err("unavailable", "지난 화면이라 저장하지 않았어요 — 연결되면 다시 해 주세요");
    return null;
  }
  function settle(path, ep) { if (ep === acct && pending[path] > 0) pending[path]--; }
  var talkWrites = new Map();
  function write(path, data) {
    var no = blocked(path); if (no) return Promise.reject(no);
    var ep = acct;
    pending[path] = (pending[path] || 0) + 1;
    docs[path] = clone(data); notify(path); saveCache();
    // A slower "waiting" save must never arrive after the final answer.
    var talk = /^[a-z]+\.talk\//.test(path), snapshot = talk ? clone(data) : data;
    function post() {
      if (ep !== acct) return Promise.reject(err("cancelled", "계정이 바뀌었어요."));
      return sb.from("docs").upsert({ path:path, coll:collOf(path), id:idOf(path), data:snapshot });
    }
    var before = talk && talkWrites.get(path);
    var sent = before ? before.then(post,post) : Promise.resolve(post());
    if (talk) {
      talkWrites.set(path, sent);
      function release() { if (talkWrites.get(path) === sent) talkWrites.delete(path); }
      sent.then(release,release);
    }
    return sent.then(function (r) {
      settle(path, ep);
      if (r.error) throw err(/row-level security|permission|JWT/i.test(r.error.message) ? "permission_denied" : "unavailable", r.error.message);
    }, function (e) { settle(path, ep); throw err("unavailable", e && e.message); });
  }
  function ref(path) {
    return {
      id: idOf(path), path: path,
      get: function () { return ready.then(function () { return docSnap(path, false); }); },
      set: function (data) { return write(path, data); },
      update: function (patch) { var cur = clone(docs[path]) || {}; Object.keys(patch).forEach(function (k) { cur[k] = patch[k]; }); return write(path, cur); },
      delete: function () {
        var no = blocked(path), ep = acct; if (no) return Promise.reject(no);
        pending[path] = (pending[path] || 0) + 1;
        delete docs[path]; notify(path); saveCache();
        return sb.from("docs").delete().eq("path", path).then(function (r) { settle(path, ep); if (r.error) throw err("unavailable", r.error.message); }, function (e) { settle(path, ep); throw err("unavailable", e && e.message); });
      },
      onSnapshot: function (cb) { return listen({ kind: "doc", path: path, cb: cb }); }
    };
  }
  function rid() { var a = "abcdefghijklmnopqrstuvwxyz0123456789", s = ""; for (var i = 0; i < 20; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
  function query(coll, order, dir, lim) {
    return {
      orderBy: function (f, d) { return query(coll, f, d || "asc", lim); },
      limit: function (n) { return query(coll, order, dir, n); },
      doc: function (id) { return ref(coll + "/" + (id || rid())); },
      onSnapshot: function (cb) { return listen({ kind: "coll", coll: coll, cb: cb, order: order, dir: dir, lim: lim }); }
    };
  }
  // send: 이 화면에 남기지 않고 보내기만 한다 — 사진처럼 큰 문서(암기 사진 vo.cap · 2026-11-28)가 이 기기 저장 공간을 채우지 않게
  function send(path, data) {
    if (!uid) return Promise.reject(err("unavailable", "로그인을 확인하기 전이라 보내지 않았어요"));
    return sb.from("docs").upsert({ path: path, coll: collOf(path), id: idOf(path), data: data }).then(function (r) {
      if (r.error) throw err(/row-level security|permission|JWT/i.test(r.error.message) ? "permission_denied" : "unavailable", r.error.message);
    }, function (e) { throw err("unavailable", e && e.message); });
  }
  var db = { doc: ref, collection: function (c) { return query(c); }, send: send, watch: function (p, cb, er) { return follow(p, cb, er); } };
  // 서버 먼저 · 버전 맞춰 쓰기 (2026-12-20 단어장 단계 올리기 · 홈 빠른 복습 — 저장 실패에 화면이 먼저 바뀌거나 다른 기기 값을 덮던 일).
  //   read(path) → {data, at} (at = 서버 updated_at · 없으면 null). put(path, data, at) 은 서버의 updated_at 이 그대로일 때만 쓰고(없던 문서면 새로 넣기),
  //   그 사이 다른 곳이 바꿨으면 code "conflict" 로 실패한다. 서버에 들어간 뒤에만 이 화면 사본을 바꾸고 알린다 — 실패하면 화면은 그대로.
  function readAt(path) {
    return sb.from("docs").select("data,updated_at").eq("path", path).maybeSingle().then(function (r) {
      if (r.error) throw err("unavailable", r.error.message);
      return r.data ? { data: r.data.data, at: r.data.updated_at } : { data: null, at: null };
    }, function (e) { throw err("unavailable", e && e.message); });
  }
  function putAt(path, data, at) {
    if (!uid) return Promise.reject(err("unavailable", "로그인을 확인하기 전이라 저장하지 않았어요"));
    var ep = acct, c = collOf(path), q = at ? sb.from("docs").update({ data: data }).eq("path", path).eq("updated_at", at)
      : sb.from("docs").insert({ path: path, coll: c, id: idOf(path), data: data });
    return q.select("updated_at").then(function (r) {
      if (r.error) throw err(r.error.code === "23505" ? "conflict" : /row-level security|permission|JWT/i.test(r.error.message) ? "permission_denied" : "unavailable", r.error.message);
      if (!r.data || !r.data.length) throw err("conflict", "다른 곳에서 먼저 바뀜");
      if (ep === acct && mine(c) && keep(c, data)) { docs[path] = clone(data); notify(path); saveCache(); }   /* 그사이 로그아웃 · 계정 바뀜이면 화면에 넣지 않는다 */
      return r.data[0].updated_at;
    }, function (e) { throw err("unavailable", e && e.message); });
  }

  /* 문서 하나 따라 보기 — db.watch(path, cb). 이 앱 묶음(colls) 안이면 예전 onSnapshot 과 같다.
     묶음 밖 문서(홈 업무 카드 안 대화가 여는 pw.talk/<key> · ad.talk/<과> — 2026-12-27)는 늘 받지 않고, 열어 둔 동안만:
     ① 서버에서 먼저 한 번 읽은 뒤에야 cb 를 부른다 — 못 읽은 문서를 빈 대화로 보고 그 위에 저장해 덮지 않게(앱 규칙 「만들 때」 19)
     ② 그 문서 하나만 실시간으로(id 로 거르고 path 를 다시 본다 — 다른 기기에서 쓴 말 · 맥이 남긴 진행) ③ 다시 붙을 때 · 화면에 돌아올 때 한 번 더 읽는다.
     읽기 실패는 er 로 알린다(cb 는 부르지 않음). 돌려주는 함수로 끊는다 */
  var follows = {};   // path -> 따라 보는 수
  function follow(path, cb, er) {
    if (mine(collOf(path))) return listen({ kind: "doc", path: path, cb: cb });
    var on = true, un = null, chan = null, ep = acct;   /* ep — 이 계정으로 연 따라 보기. 로그아웃 · 계정 바뀜 뒤 늦게 온 읽기는 버린다 */
    var later = null;   /* 내가 쓰는 중에 온 알림 — 메아리일 수도, 다른 기기 말일 수도 있다. 앱 묶음은 바뀐 것만 받기가 뒤에 맞추지만 여기는 없으니, 쓰기가 끝난 뒤 한 번 더 읽는다 */
    function take(data) { if (!on || ep !== acct) return; if (pending[path] > 0) { clearTimeout(later); later = setTimeout(function () { reread().catch(function () {}); }, 1500); return; } if (JSON.stringify(docs[path]) === JSON.stringify(data == null ? undefined : data)) return; if (data == null) delete docs[path]; else docs[path] = data; notify(path); }
    function reread() { return readAt(path).then(function (r) { take(r.data); }); }
    function vis() { if (document.visibilityState === "visible") reread().catch(function () {}); }
    follows[path] = (follows[path] || 0) + 1;
    readAt(path).then(function (r) {
      if (!on || ep !== acct) return;
      if (!(pending[path] > 0)) { if (r.data == null) delete docs[path]; else docs[path] = r.data; }
      un = listen({ kind: "doc", path: path, cb: cb, srv: function () { return ep === acct; } });
      if (!state.live && !state.cached) fire({ kind: "doc", path: path, cb: cb }, false);   /* 앱 자료가 아직 안 왔어도 이 문서는 서버에서 읽었다 */
      var first = true;
      chan = sb.channel("doc-" + rid()).on("postgres_changes", { event: "*", schema: "public", table: "docs", filter: "id=eq." + idOf(path) }, function (p) {
        var x = p.new && p.new.path ? p.new : null; if (!x || x.path !== path) return;
        if (x.data === undefined || (p.errors && p.errors.length)) { reread().catch(function () {}); return; }   /* 커서 알림에 본문이 빠짐 */
        take(x.data);
      }).subscribe(function (st) { if (st === "SUBSCRIBED") { if (!first) reread().catch(function () {}); first = false; } });
      document.addEventListener("visibilitychange", vis);
    }, function (e) { if (on && er) er(e); });
    return function () {
      if (!on) return; on = false; clearTimeout(later); if (un) un(); if (chan) { try { sb.removeChannel(chan); } catch (e) {} }
      document.removeEventListener("visibilitychange", vis);
      if (--follows[path] <= 0) delete follows[path];
    };
  }

  // 통째로 받기는 처음과 10분에 한 번(지워진 문서까지 맞추려고). 그 사이 다시 볼 때는 바뀐 것만 받는다.
  var lastAt = "", lastFull = 0, FULL_EVERY = 30 * 60 * 1000;   // 10분 → 30분 (2026-12-11 Supabase 전송량 초과 — 통째로 받기를 줄인다)
  // 어림: 통째로 받기 1회 = 그 앱 자료 전체(수백 KB~수 MB) × 탭 하나가 하루 종일 열려 있으면 48번(10분이면 144번). 무료 전송량 월 5GB ≈ 하루 170MB 안에 들게.
  function bump(at) { if (at && at > lastAt) lastAt = at; }
  function scoped(q) {
    if (!APP.colls) return q.not("coll", "in", inList(OTHER));
    var only = APP.colls.filter(function (c) { return ONLY[c]; });
    if (!only.length) return q.filter("coll", "in", inList(APP.colls));
    var parts = ["coll.in." + inList(APP.colls.filter(function (c) { return !ONLY[c]; }))].concat(only.map(function (c) {
      return "and(coll.eq." + JSON.stringify(c) + "," + Object.keys(ONLY[c]).map(function (k) { return "data->>" + k + ".eq." + JSON.stringify(String(ONLY[c][k])); }).join(",") + ")";
    }));
    return q.or(parts.join(","));
  }
  // 서버는 한 번에 1000줄까지만 준다 — 넘으면 뒤쪽 문서가 말없이 빠진다 (2026-11-28 단어장 1108줄 → 궁전이 안 뜸). path 순서로 1000줄씩 끝까지 받는다
  var PAGE = 1000;
  function pageAll(make, from, acc) {
    return make().order("path").range(from, from + PAGE - 1).then(function (r) {
      if (r.error) throw r.error;
      acc = acc.concat(r.data || []);
      return (r.data || []).length < PAGE ? { data: acc } : pageAll(make, from + PAGE, acc);
    });
  }
  /* ok — 부른 쪽의 「아직 이 결과를 써도 되나」(boot: 같은 계정 · 아직 안 이어짐). 받는 사이 로그아웃 · 계정 바뀜 · 다른 시도가 먼저 이어졌으면
     docs · live · 사본을 하나도 바꾸지 않고 false (2026-12-27 Codex 검수: 늦은 옛 읽기가 바꾼 뒤에야 mine() 을 봐서 소용없던 것) */
  function loadAll(ok, signal) {
    var ep = acct, who = uid;
    return pageAll(function () {
      var q = scoped(sb.from("docs").select("path,data,updated_at"));
      return signal && q.abortSignal ? q.abortSignal(signal) : q;
    }, 0, []).then(function (r) {
      if (!who || ep !== acct || uid !== who || (ok && !ok())) return false;
      var next = {};
      (r.data || []).forEach(function (x) { next[x.path] = x.data; bump(x.updated_at); });
      Object.keys(pending).forEach(function (p) { if (pending[p] > 0 && docs[p] !== undefined) next[p] = docs[p]; });
      Object.keys(follows).forEach(function (p) { if (docs[p] !== undefined) next[p] = docs[p]; });   /* 따라 보는 문서(watch)는 이 앱 묶음 밖이라 통째로 받기에 없다 — 빈 것으로 바꾸면 열린 대화가 지워져 보이고 다음 저장이 덮는다 */
      docs = next; state.live = true; state.cached = false; state.offline = false; lastFull = Date.now(); saveCache(); notifyAll(false);
      return true;
    });
  }
  function loadDelta() {
    if (!lastAt || Date.now() - lastFull > FULL_EVERY) return loadAll();
    var ep = acct;
    return pageAll(function () { return scoped(sb.from("docs").select("path,data,updated_at").gt("updated_at", lastAt)); }, 0, []).then(function (r) {
      if (ep !== acct || !state.live) return;
      var changed = [];
      (r.data || []).forEach(function (x) {
        bump(x.updated_at);
        if (pending[x.path] > 0 || JSON.stringify(docs[x.path]) === JSON.stringify(x.data)) return;
        docs[x.path] = x.data; changed.push(x.path);
      });
      if (changed.length) { saveCache(); changed.forEach(notify); }
    });
  }
  var chan = null;
  // Separate receipts never rewrite a conversation, learning progress or approvals.
  var workResults = (function () {
    var cache = new Map(), mounts = new Set(), pendingReads = new Set(), failed = new Set();
    function roomOf(turns) {
      for (var i = (turns || []).length - 1; i >= 0; i--) {
        var id = turns[i] && turns[i].chatRoom;
        if (/^[a-f0-9]{32}$/.test(id)) return id;
      }
      return "";
    }
    function accepts(r, el) {
      var doc = el.workDoc || "";
      if (r.room !== el.dataset.room || r.doc !== doc) return false;
      if (!/^(ad|pw)\.talk\//.test(doc)) return r.app === APP.key;
      var allowed = [doc.split(".")[0], "home"];
      return allowed.includes(APP.key) && allowed.includes(r.app);
    }
    function paint(el) {
      var room = el.dataset.room;
      var rows = Array.from((cache.get(room) || new Map()).values()).filter(function (r) { return accepts(r, el); })
        .sort(function (a,b) { return (b.started || b.at) - (a.started || a.at) || b.at - a.at; });
      var bad = failed.has(room), signature = JSON.stringify([bad, rows]);
      if (el.signature === signature) return;
      el.signature = signature;
      el.replaceChildren();
      el.style.display = rows.length || bad ? "block" : "none";
      if (!rows.length && !bad) return;
      el.style.cssText = "display:block;box-sizing:border-box;flex:none;max-height:25vh;overflow:auto;overflow-wrap:anywhere;text-align:left;font:inherit;font-size:14px;line-height:1.5;color:inherit;padding:8px 12px;background:color-mix(in srgb,currentColor 5%,transparent);border-inline-start:3px solid #198878";
      el.setAttribute("aria-live", "polite");
      function line(parent, tag, text) {
        var n = document.createElement(tag); n.textContent = text; parent.appendChild(n); return n;
      }
      if (bad) {
        var retry = line(el, "button", "최신 작업 결과를 읽지 못했어요 · 다시 확인");
        retry.type = "button"; retry.style.minHeight = "44px";
        retry.onclick = function () { read(room, true); };
      }
      var more;
      rows.forEach(function (r, i) {
        if (i === 1) {
          more = line(el, "details", "");
          line(more,"summary","이전 작업 " + (rows.length - 1) + "건").style.cssText = "cursor:pointer;line-height:44px";
        }
        var box = line(i ? more : el, "div", "");
        line(box, "strong", "앱 고치기 · " + r.status);
        line(box, "div", r.action);
        line(box, "small", r.id + (r.version ? " · 검사판 " + r.version : "") + " · " +
          new Date(r.at).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}) + " 기준");
      });
    }
    function draw(room) { mounts.forEach(function (el) { if (el.dataset.room === room) paint(el); }); }
    function add(row) {
      var r = row && row.data;
      if (!r || r.id !== row.id || !/^e[0-9a-f]{10}$/.test(r.id) || !Number.isFinite(r.at) ||
          !/^[a-f0-9]{32}$/.test(r.room) || !cache.has(r.room)) return;
      var rows = cache.get(r.room), old = rows.get(r.id);
      if (!old || (old.at <= r.at && old.doc === r.doc && old.app === r.app)) rows.set(r.id, r);
    }
    function read(room, force) {
      if (!uid || !room || !sb || pendingReads.has(room) || (!force && cache.has(room))) return;
      var epoch = acct;
      if (!cache.has(room)) cache.set(room,new Map());
      pendingReads.add(room);
      Promise.resolve().then(function () {
        return sb.from("docs").select("id,data").eq("coll","work_result").eq("data->>room",room)
          .order("updated_at",{ascending:false}).limit(30);
      }).then(function (r) {
        if (epoch !== acct) return;
        if (r.error || !Array.isArray(r.data)) throw Error();
        r.data.forEach(add); failed.delete(room);
      }).catch(function () { if (epoch === acct) failed.add(room); }).finally(function () {
        if (epoch === acct) { pendingReads.delete(room); draw(room); }
      });
    }
    function refresh() { mounts.forEach(function (el) { read(el.dataset.room,true); }); }
    function reset() {
      cache.clear(); pendingReads.clear(); failed.clear();
      mounts.forEach(function (el) { paint(el); });
    }
    if (window.customElements && !customElements.get("brainy-result")) {
      customElements.define("brainy-result",class extends HTMLElement {
        connectedCallback() { mounts.add(this); paint(this); read(this.dataset.room); }
        disconnectedCallback() { mounts.delete(this); }
      });
    }
    function mount(before, turns, doc) {
      if (!before || !before.parentNode) return;
      var room = roomOf(turns), old = before.previousElementSibling;
      if (old && old.localName === "brainy-result") {
        if (old.dataset.room === room && old.workDoc === (doc || "")) return;
        old.remove();
      }
      if (!room) return;
      var el = document.createElement("brainy-result");
      el.dataset.room = room; el.workDoc = doc || ""; before.before(el);
    }
    function tag(turns) {
      var id = roomOf(turns);
      return id ? '<brainy-result data-room="' + id + '"></brainy-result>' : "";
    }
    window.BRAINY_RESULTS = { mount: mount, tag: tag };
    window.addEventListener("online",refresh);
    document.addEventListener("visibilitychange",function () { if (!document.hidden) refresh(); });
    return { refresh:refresh, reset:reset, event:function (row) {
      if (!uid || !row || !row.data) return;
      add(row); draw(row.data.room);
    }};
  })();

  function subscribe() {
    var resultEpoch = acct;
    if (chan) sb.removeChannel(chan);
    var first = true;
    // 서버에서 이 앱 컬렉션(+ 맥 신호 mac · cmd)만 보내게 거른다 — 전엔 모든 앱 탭이 docs 표의 모든 바뀜(남의 앱 · 대화 답)을 받았다 (2026-12-11 전송량 초과)
    var want = APP.colls ? APP.colls.concat(["mac", "cmd", "work_result"]).filter(function (c, i, a) { return a.indexOf(c) === i; }) : null;
    var spec = { event: "*", schema: "public", table: "docs" };
    if (want) spec.filter = "coll=in.(" + want.join(",") + ")";   // 넣기·고치기만 걸러진다
    function onChange(p) {
      var path = (p.new && p.new.path) || (p.old && p.old.path); if (!path) return;
      if (path.indexOf("work_result/") === 0) { if (resultEpoch === acct) workResults.event(p.new && {id:path.slice(12),data:p.new.data}); return; }
      if (path === MAC_PATH || path === SAVER_PATH || path.indexOf("cmd/") === 0) bsEvent(path, p);
      if (path.indexOf("ai_out/") === 0) { if (p.new && p.new.data) aiOut(path.slice(7), p.new.data); else aiPoll(path.slice(7)); return; }
      if (!mine(collOf(path))) return;            // 다른 앱 것·내가 보낸 질문 — 이 화면 데이터가 아니다
      if (p.new && p.new.data && !keep(collOf(path), p.new.data)) return;   // 같이 쓰는 컬렉션의 다른 앱 문서
      if (pending[path] > 0) return;             // 내가 방금 쓴 것의 메아리 — 화면 값이 더 새롭다
      if (p.eventType === "DELETE") { if (docs[path] === undefined) return; delete docs[path]; }
      else if (p.new.data === undefined || (p.errors && p.errors.length)) {   // 문서가 커서 실시간 알림에 본문이 빠짐 — 따로 읽는다
        var ep = acct;
        sb.from("docs").select("data").eq("path", path).maybeSingle().then(function (r) { if (ep === acct && r.data && !(pending[path] > 0) && keep(collOf(path), r.data.data)) { docs[path] = r.data.data; saveCache(); notify(path); } });
        return;
      }
      else { bump(p.new.updated_at); if (JSON.stringify(docs[path]) === JSON.stringify(p.new.data)) return; docs[path] = p.new.data; }
      saveCache(); notify(path);
    }
    // 거르기는 지우기 알림엔 안 걸려서, 지우기만 따로 받는다 (지우기 알림은 문서 주소만 있어 작다)
    chan = sb.channel("brainy-docs").on("postgres_changes", spec, onChange);
    if (want) chan = chan.on("postgres_changes", { event: "DELETE", schema: "public", table: "docs" }, onChange);
    chan = chan.subscribe(function (st) {
      setDot(st === "SUBSCRIBED" ? "on" : (st === "CHANNEL_ERROR" || st === "TIMED_OUT" || st === "CLOSED") ? "off" : "");
      if (st === "SUBSCRIBED") { workResults.refresh(); if (!first) { loadDelta().catch(function () {}); bsRead(); } first = false; }
    });
  }

  /* ---------- Claude 쪽 (예약 명령·대화) — 이 화면에서는 큐에만 쌓는다 ---------- */
  var mcp = {
    watchTool: function (server, tool, input, handler) { setTimeout(function () { handler({ type: "data", result: { payload: { data: [] }, cache: { storedAt: Date.now() } } }); }, 0); return function () {}; },
    callTool: function (server, tool, input) {
      if (tool === "list_triggers") return Promise.resolve({ payload: { data: [] } });
      if (tool === "fire_trigger") {
        if (window.BRAINY_FIRE) return window.BRAINY_FIRE(input);
        return Promise.resolve({ payload: { queued: true } }); // cmd 문서에 "맥 대기"로 남는다
      }
      return Promise.reject(err("not_in_manifest", "이 화면에서는 쓸 수 없는 기능이에요"));
    }
  };
  /* ---------- Brainy 대화 (sample) — 질문을 Supabase 에 두면 맥의 Claude(구독)가 집어서 답을 흘려보낸다 ---------- */
  var aiWait = {};   // id -> {opts, json, text, at, resolve, reject, timers}
  var READ_TOOL = /^(get_|search_)/;  // 결과가 필요한 읽기 도구는 Brainy 가 볼트 파일을 직접 읽는다
  function toJpeg(blob) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1568 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }
  function aiFail(id, code, msg, text) {
    var w = aiWait[id]; if (!w) return;
    delete aiWait[id]; w.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); aiStop(w);
    var e = err(code, msg); e.text = text != null ? text : w.text; w.reject(e);
  }
  // 대화 답은 그 질문을 보낸 탭 하나만, 새로 붙은 글 조각만 받는다 (2026-12-11 Supabase 전송량 초과 — 동욱 「애초에 그렇게 해야지」)
  //   맥 ai_runner 가 방송 통로 "ai-<id>" 로 {at, add}(새 글) · newSteps · agents 를 0.3초마다 보내고, 15초마다 {full:1} 로 전체를 맞춘다.
  //   끝 · 오류 · 취소는 {poll:1} — 이때만 문서(ai_out/<id>)를 한 번 읽는다. 조각을 놓치면 다음 {full}(15초 안)까지 기다린다.
  function aiListen(id) {
    var w = aiWait[id]; if (!w || w.chan) return;
    w.chan = sb.channel("ai-" + id, { config: { private: true } }).on("broadcast", { event: "d" }, function (msg) { aiLive(id, msg && msg.payload); }).subscribe();
  }
  function aiLive(id, m) {
    var w = aiWait[id]; if (!w || !m) return;
    if (m.poll) { aiPoll(id); return; }
    var o = { status: m.status, t3: m.t3, doing: m.doing != null ? m.doing : (w.doingNow || ""), text: w.text, steps: w.steps || [], nsteps: w.nsteps || 0, agents: w.agents || [] };
    if (m.full) { o.text = m.text || ""; o.steps = m.steps || []; o.nsteps = m.nsteps || 0; o.agents = m.agents || []; }
    else {
      if (m.add != null) { if (m.at !== w.text.length && (m.unit === "utf16" || m.at !== Array.from(w.text).length)) return; o.text = w.text + m.add; }   // 조각이 빠졌으면 버리고 다음 전체 맞추기를 기다린다
      if (m.text != null) o.text = m.text;
      if (m.newSteps) { o.steps = o.steps.concat(m.newSteps).slice(-60); o.nsteps = m.nsteps; }
      if (m.agents) o.agents = m.agents;
    }
    aiOut(id, o);
  }
  function aiStop(w) { if (w && w.chan) { try { sb.removeChannel(w.chan); } catch (e) {} w.chan = null; } }
  function aiPoll(id) {
    sb.from("docs").select("data").eq("path", "ai_out/" + id).maybeSingle().then(function (r) { if (r.data) aiOut(id, r.data.data); });
  }
  function aiOut(id, o) {
    var w = aiWait[id]; if (!w || !o) return;
    if (o.updatedAt && w.at && o.updatedAt <= w.at && o.status === w.status) return;
    if (o.status === "쓰는 중" && typeof o.text === "string" && o.text.length < w.text.length && w.text.indexOf(o.text) === 0) return;   // 15초 전에 남긴 문서 — 화면이 이미 더 앞서 있다
    if (o.updatedAt) w.at = o.updatedAt; w.status = o.status; w.seen = true;
    if (o.steps) w.steps = o.steps; if (o.nsteps != null) w.nsteps = o.nsteps; if (o.agents) w.agents = o.agents; w.doingNow = o.doing || "";
    if (w.opts.onProgress) { try { w.opts.onProgress({ status: o.status, t3: o.t3, doing: o.doing || "", steps: o.steps || [], nsteps: o.nsteps || 0, agents: o.agents || [], text: typeof o.text === "string" ? o.text : "" }); } catch (e) {} }   // 지금 하는 일 — 맥 ai_runner 가 도구마다 한 줄씩 (같이 하기 칸 · 앱 규칙 「만들 때」 11)
    if (o.doing && !o.text && !w.text && o.doing !== w.doing && w.opts.onText && !w.json) {   // 글 쓰기 전 — 지금 하는 일을 잠깐 보여 준다
      w.doing = o.doing; try { w.opts.onText({ text: "⋯ " + o.doing, delta: "" }); } catch (e) {}
    }
    if ((o.status === "쓰는 중" || o.status === "끝") && typeof o.text === "string" && o.text !== w.text) {
      var prev = w.text; w.text = o.text;
      if (w.opts.onText && !w.json) { try { w.opts.onText({ text: o.text, delta: o.text.indexOf(prev) === 0 ? o.text.slice(prev.length) : o.text }); } catch (e) {} }
    }
    if (o.status === "오류") { aiFail(id, "unavailable", o.error || "맥에서 답하지 못했어요", (w.text ? w.text + "\n\n" : "") + "⚠ " + (o.error || "맥에서 답하지 못했어요")); return; }
    if (o.status === "취소") { aiFail(id, "cancelled", "멈췄어요"); return; }
    if (o.status !== "끝") return;
    if (w.opts.onMeta && (o.used || o.secs != null)) { try { w.opts.onMeta({ used: o.used || "", secs: o.secs }); } catch (e) {} }
    delete aiWait[id]; w.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); aiStop(w);
    // Reopen plain work replies by their run ID until the runner's 24-hour cleanup.
    // Never keep a replayable set of client actions.
    if (!w.opts.chatDoc || (o.actions || []).length) {
      sb.from("docs").delete().eq("path", "ai_out/" + id).then(function () {}, function () {});
    }
    // 앱 도구 실행 (체크·기록·식단·태스크 로그 …) — 페이지가 준 도구를 그대로 부른다
    var tools = {}; (w.opts.tools || []).forEach(function (t) { tools[t.name] = t; });
    var notes = [], chain = Promise.resolve();
    (Array.isArray(o.actions) ? o.actions : []).forEach(function (a) {
      chain = chain.then(function () {
        var t = a && tools[a.name];
        if (!t) { notes.push("모르는 도구: " + (a && a.name)); return; }
        return Promise.resolve().then(function () { return t.execute(a.input || {}); }).catch(function (e) { notes.push((a.name) + " 실패 — " + (e && e.message || e)); });
      });
    });
    if (o.actionError) notes.push(o.actionError);
    chain.then(function () {
      var text = o.text || "";
      if (notes.length) text += "\n\n⚠ " + notes.join("\n⚠ ");
      if (w.json) {
        var s = text.trim(), m = s.match(/[\[{][\s\S]*[\]}]/);
        try { w.resolve(JSON.parse(m ? m[0] : s)); } catch (e) { var x = err("invalid_json", "답을 읽지 못했어요"); x.text = text; w.reject(x); }
      } else w.resolve({ text: text, truncated: false });
    });
  }
  function ask(input, opts, json) {
    opts = opts || {};
    return ready.then(function () {
      if (!window.BRAINY_ENGINE) throw err("unavailable", "AI 선택 기능을 다시 불러와 주세요");
      return window.BRAINY_ENGINE.request();
    }).then(function (choice) {
      if (opts.signal && opts.signal.aborted) throw err("cancelled", "멈췄어요");
      var imgs = (opts.images || []).slice(0, 5);
      return Promise.all(imgs.map(toJpeg)).then(function (list) {
        /* 열지 못한 사진이 있으면 보내지 않는다 — 전엔 그 사진만 몰래 빠진 채 글만 갔다 (2026-12-27 같이 하기 칸 사진 자료 · 앱 규칙 「만들 때」 39) */
        var bad = list.filter(function (x) { return !x; }).length;
        if (bad) throw err("bad_image", "사진 " + bad + "장을 열지 못해 보내지 않았어요 — 그 사진을 빼거나 다른 사진으로 다시 보내 주세요.");
        var id = "a" + Date.now().toString(36) + rid().slice(0, 6);
        /* 모든 대화는 맥으로만 — 맥의 Claude Code(본계정 맥스 구독)가 볼트 폴더에서 직접 답한다(볼트 지침·스킬·자료를 읽음).
           클라우드(콘솔 API 키)로 넘기지 않는다. 45초 안에 맥이 안 집으면 요청을 거두고 알린다 (2026-12-08 동욱 「콘솔 사용량 말고 내 맥스 사용한도로 만들어」)
           opts.model = haiku · sonnet · opus (콘텐츠 기획 「Claude 모드」) — 맥이 그 모델로 답한다 */
        var TIER_OF = { haiku: "quick", sonnet: "default", opus: "complex" };
        var req = {
          status: "요청", input: input, json: !!json, tier: opts.modelTier || TIER_OF[opts.model] || "default", createdAt: new Date().toISOString(),
          tools: (opts.tools || []).filter(function (t) { return !READ_TOOL.test(t.name); }).map(function (t) { return { name: t.name, description: t.description || "", inputSchema: t.inputSchema || {} }; }),
          images: list.filter(Boolean)
        };
        if (!json && !opts.pin && opts.chatRoom) {
          req.chatRoom = opts.chatRoom;
          if (opts.askOnly) req.askOnly = true;
          if (opts.chatDoc) req.chatDoc = opts.chatDoc;
        }
        if (opts.explainOnly && (APP.key === "ad" || APP.key === "pw")) req.explainOnly = true;   // 설명만 칸(광고 실습 · 작업실 💡 쉽게 보기) — 맥이 도구 없이 답한다
        if (choice.profile !== "auto") req.tier = choice.profile;
        else if (opts.model) req.model = opts.model;
        req.modelProfile = choice.profile;
        if (json && ["quick", "default", "complex"].includes(opts.draftProfile)) {
          req.askOnly = true;
          req.tier = req.modelProfile = opts.draftProfile;
        }
        if (opts.agent) { req.agent = String(opts.agent); if (opts.agentName) req.agentName = String(opts.agentName); }   // 받는 사람 — 맥이 ~/agents/<폴더> 에서 답한다 (전체 현황 · 2026-11-28)
        req.engine = choice.engine; req.appKey = APP.key;   // 엔진 claude · gpt · gemini — 맥 ai_runner 가 고른다 (맥으로만 갈 때만 뜻이 있다)
        /* opts.pin = { engine, model, effort } — 이 요청 하나만 모델·강도를 직접 고른다(큰바위 훈련기 상황극 · 2026-12-14). 앱 · 전체 AI 설정은 그대로.
           맥(ai_provider.gpt_pin)이 허용 목록에 없는 값은 무시하고 평소 설정으로 답한다. 실제로 답한 모델은 opts.onMeta({ used, secs }) 로 돌려준다 */
        var pin = opts.pin;
        if (pin && pin.engine === "gpt" && pin.model) { req.engine = "gpt"; req.pinModel = String(pin.model); req.pinEffort = String(pin.effort || ""); }
        else if (pin && pin.engine === "claude" && pin.model) { req.engine = "claude"; req.model = String(pin.model); }
        if (opts.long) { req.long = true; opts.nolimit = true; }   // 긴 일(같이 하기 칸)도 한도 없음 — 2026-12-09 동욱 「대화하는데 시간 제한이나 뭐 이런 것들이 없고 데스크톱과 동일하게」 (전엔 90분)
        if (opts.nolimit) req.nolimit = true;   // 한도 없음 — 맥이 끝날 때까지 돌리고, 화면도 시간으로 끊지 않는다. 멈추기는 동욱이 ■ 로 (대화창 · 2026-12-08 동욱 「한도 없이 진행하기로 해」)
        if (opts.onId) { try { opts.onId(id); } catch (e) {} }   // 화면을 닫았다 열어도 sample.watch(id) 로 다시 붙게
        return new Promise(function (resolve, reject) {
          var w = aiWait[id] = { opts: opts, json: !!json, text: "", at: "", resolve: resolve, reject: reject, timers: [], seen: false };
          w.timers.push(setTimeout(function () {
            if (w.seen) return;
            var say = function () { aiFail(id, "unavailable", "맥이 꺼져 있거나 바빠서 답하지 못했어요. Brainy는 맥(본계정)으로만 답해요 — 맥이 켜져 있는지 보고 다시 보내 주세요."); };   // 대화창이 「⚠ + 이 글」로 한 번만 보인다
            // 아직 「요청」일 때만 거둔다 — 그사이 맥이 집었으면(받음) 덮지 않고 답을 기다린다 (11-28 검증 낮음 2: 취소가 받음에 덮여 아무도 안 보는 답을 만듦)
            sb.from("docs").update({ data: { status: "취소" } }).eq("path", "ai/" + id).eq("data->>status", "요청").select("path").then(function (r) {
              if (r.error || (r.data && r.data.length)) say();   // 0줄 = 맥이 이미 집음 → 그대로 기다린다 (시간 한도는 따로)
            }, say);
          }, 45000));
          if (!opts.nolimit) w.timers.push(setTimeout(function () { aiFail(id, "unavailable", "너무 오래 걸려요", (w.text ? w.text + "\n\n" : "") + "⚠ 답이 너무 오래 걸려 멈췄어요. 다시 보내 주세요."); }, (opts.long ? 95 : 9) * 60 * 1000));
          aiListen(id);
          // 어림: 1회 = ai_out 문서 1개(보통 1~10KB) × 답하는 동안 1분에 6번(1.5초일 땐 40번) — 묻는 탭 하나만
          w.timers.push(setInterval(function () { aiPoll(id); }, 10000));   // 실시간 알림을 놓쳐도 받도록 — 1.5초 → 10초 (2026-12-11 전송량, 평소엔 실시간이 받는다)
          if (opts.signal) opts.signal.addEventListener("abort", function () {
            sb.from("docs").upsert({ path: "ai/" + id, coll: "ai", id: id, data: { status: "취소" } }).then(function () {}, function () {});
            aiFail(id, "cancelled", "멈췄어요");
          });
          sb.from("docs").upsert({ path: "ai/" + id, coll: "ai", id: id, data: req }).then(function (r) {
            if (r.error) aiFail(id, "unavailable", r.error.message, "⚠ 질문을 보내지 못했어요 — 인터넷을 확인해 주세요.");
          }, function () { aiFail(id, "unavailable", "보내지 못했어요", "⚠ 질문을 보내지 못했어요 — 인터넷을 확인해 주세요."); });
        });
      });
    });
  }
  /* 이미 보낸 요청에 다시 붙는다 — 화면을 닫았다 열었거나 다른 기기에서 (같이 하기 칸 · 2026-12-05). 맥이 아직 하는 중이면 이어서 흘려 받고,
     끝났으면(답은 맥이 하루 둔다) 그 답을, 요청도 답도 없으면 code "gone" 으로 거절한다 */
  function watch(id, opts) {
    opts = opts || {};
    return ready.then(function () {
      return new Promise(function (resolve, reject) {
        if (opts.long) opts.nolimit = true;   // 같이 하기 칸 다시 붙기도 한도 없음 (2026-12-09)
        var w = aiWait[id] = { opts: opts, json: false, text: "", at: "", resolve: resolve, reject: reject, timers: [], seen: true };
        function check() {
          sb.from("docs").select("data").eq("path", "ai_out/" + id).maybeSingle().then(function (r) {
            if (r.error || aiWait[id] !== w) return;
            if (r.data) return aiOut(id, r.data.data);
            sb.from("docs").select("data").eq("path", "ai/" + id).maybeSingle().then(function (q) { if (!q.error && !q.data && aiWait[id] === w) {
              // The runner may have finished between the two reads.
              sb.from("docs").select("data").eq("path", "ai_out/" + id).maybeSingle().then(function (last) {
                if (last.error || aiWait[id] !== w) return;
                if (last.data) aiOut(id,last.data.data);
                else aiFail(id, "gone", "답을 찾을 수 없어요");
              });
            } });
          });
        }
        check(); aiListen(id);
        // 어림: 1회 = 문서 1~2개(보통 1~10KB) × 1분에 6번 — 다시 붙은 탭 하나만
        w.timers.push(setInterval(check, 10000));   // 1.5초 → 10초 (2026-12-11 전송량, 평소엔 실시간이 받는다)
        if (!opts.nolimit) w.timers.push(setTimeout(function () { aiFail(id, "unavailable", "너무 오래 걸려요"); }, (opts.long ? 95 : 9) * 60 * 1000));
        if (opts.signal) opts.signal.addEventListener("abort", function () {
          sb.from("docs").upsert({ path: "ai/" + id, coll: "ai", id: id, data: { status: "취소" } }).then(function () {}, function () {});
          aiFail(id, "cancelled", "멈췄어요");
        });
      });
    });
  }
  var sample = function (input, opts) { return ask(input, opts, false); };
  sample.watch = watch;
  sample.json = function (input, opts) { return ask(input, opts, true); };
  sample.limits = function () { return Promise.resolve({ tools: true, images: { maxCount: 5 } }); };

  var downloads = {
    save: function (o) {
      var data = o.data, blob = data instanceof Blob ? data : new Blob([data], { type: o.mimeType || (typeof data === "string" ? "text/plain;charset=utf-8" : "application/octet-stream") });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = o.filename || "download"; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      return Promise.resolve({ saved: true });
    }
  };

  /* ---------- 로그인 화면 ---------- */
  var gate, gateMode = "";
  /* 기다리는 동안 개인 자료 없이 바로 여는 길 — 홈은 운동 세기 · 큰바위 하루 10개 (2026-12-27: 가림막이 홈 안 바로 가기 단추를 덮던 것).
     앱마다 BRAINY_APP.quick = [{href, label}] 로 바꿀 수 있다. 주소 · 이름은 고정 글이라 이스케이프만 */
  var QUICK = APP.quick || (APP.key === "home" ? [{ href: "../pose/#go", label: "🏋️ 운동 세기" }, { href: "../bigrock/#a/d10", label: "🗣 큰바위 하루 10개" }] : []);
  function hq(x) { return String(x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function quickHtml() {
    if (!QUICK.length) return "";
    return '<div class="gquick" role="group" aria-label="기다리는 동안 바로 열기"><p class="gsub">기다리는 동안 개인 기록 없이 바로 열 수 있어요</p>' +
      QUICK.map(function (q) { return '<a class="gq" href="' + hq(q.href) + '">' + hq(q.label) + " →</a>"; }).join("") + "</div>";
  }
  /* retry = 참이면 「다시 연결」 단추(누르면 reconnect) — 새로고침하라는 말만 남기고 끝내지 않는다.
     누르면 끝날 때(이어짐 · 실패 · 응답 없음)까지만 꺼 두고 다시 켠다 — 영영 「다시 연결하는 중…」으로 멈추지 않게 */
  function showGate(mode, msg, retry) {
    if (!document.body) { document.addEventListener("DOMContentLoaded", function () { showGate(mode, msg, retry); }); return; }
    if (!gate) { gate = document.createElement("div"); gate.id = "gate"; document.body.appendChild(gate); }
    if (mode === "login" && gateMode === "login" && !gate.hidden && !msg) return;   // 이미 로그인 칸 — 다시 그리면 쓰던 이메일 · 비밀번호가 지워진다
    gate.hidden = false; gateMode = mode;
    var h = '<div class="gbox"><img src="' + APP.icon + '" alt="" width="56" height="56"><h1>' + APP.name + '</h1>';
    if (mode === "wait") h += '<p class="gsub" role="status">' + (msg || "불러오는 중…") + "</p>" + (retry ? '<button class="btn" id="g-retry" type="button">↻ 다시 연결</button>' : "") +
      (retry && conn.stuck ? '<button class="btn" id="g-reload" type="button">쪽 새로 열기</button>' : "") + quickHtml();
    else if (mode === "owner") h += '<p class="gsub">이 계정은 주인으로 등록되지 않았어요.</p><button class="btn" id="g-out">로그아웃</button>';
    // 진짜 <form> 으로 내야 브라우저·아이폰 키체인이 비밀번호를 저장하고 다음에 알아서 채워 준다
    else h += '<p class="gsub">' + (APP.sub || "볼트와 바로 이어지는 내 하루") + '</p><form id="g-form" method="post" action="#" autocomplete="on" style="display:grid;gap:10px">' +
      '<label for="g-em">이메일</label><input id="g-em" name="username" type="email" autocomplete="username" inputmode="email" autocapitalize="off" required>' +
      '<label for="g-pw">비밀번호</label><input id="g-pw" name="password" type="password" autocomplete="current-password" required>' +
      '<button class="btn primary" id="g-go" type="submit">로그인</button></form><p class="gerr" id="g-err">' + (msg || "") + '</p>' +
      '<p class="gsub" style="font-size:12px;margin:0">한 번 로그인하면 이 기기에서는 계속 로그인돼 있어요.</p>';
    gate.innerHTML = h + "</div>";
    var out = document.getElementById("g-out"); if (out) out.onclick = function () { sb.auth.signOut(); };
    var rb = document.getElementById("g-retry"); if (rb) rb.onclick = function () {
      rb.disabled = true; rb.textContent = "다시 연결하는 중…";
      reconnect(true).then(function () { if (rb.isConnected && !state.live) { rb.disabled = false; rb.textContent = "↻ 다시 연결"; } });
    };
    /* 로그인 확인 자체가 응답이 없을 때만 — 직접 눌러야 쪽을 다시 연다(녹음 · 받아쓰기 중엔 안 함) */
    var rl = document.getElementById("g-reload"); if (rl) rl.onclick = function () { if (!dictBusyNow()) location.reload(); };
    var form = document.getElementById("g-form"), go = document.getElementById("g-go");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var em = document.getElementById("g-em").value.trim(), pw = document.getElementById("g-pw").value, er = document.getElementById("g-err");
        if (!em || !pw) { er.textContent = "이메일과 비밀번호를 넣어 주세요."; return; }
        go.disabled = true; er.textContent = "";
        /* 응답이 안 오면 단추가 영영 꺼진 채로 남던 것 — 20초면 다시 누를 수 있게(보낸 요청은 그대로 · 늦게 성공하면 알아서 들어간다) */
        var slow = setTimeout(function () { go.disabled = false; er.textContent = "로그인 응답이 늦어요 — 인터넷을 확인하고 다시 눌러 주세요."; }, 20000);
        sb.auth.signInWithPassword({ email: em, password: pw }).then(function (r) {
          clearTimeout(slow); go.disabled = false;
          if (r.error) er.textContent = r.error.status === 400 ? "로그인 실패 — 이메일이나 비밀번호를 확인해 주세요." : "로그인하지 못했어요 — 인터넷을 확인하고 다시 눌러 주세요.";
        }, function () { clearTimeout(slow); go.disabled = false; er.textContent = "로그인하지 못했어요 — 인터넷을 확인하고 다시 눌러 주세요."; });
      });
    }
  }
  function hideGate() { if (gate) gate.hidden = true; gateMode = ""; }
  function setDot(s) { var d = document.getElementById("rtdot"); if (d) { d.className = s; d.title = s === "on" ? "실시간 연결됨" : s === "off" ? "연결이 끊겼어요 — 다시 잇는 중" : "연결 중"; } }


  /* ---------- 새로고침 버튼 (세 앱 공통 · 2026-11-11 동욱) ----------
     누르면 (a) Supabase 를 통째로 다시 읽어 화면을 최신으로 + (b) 「밀린 것 반영」 cmd 한 장 → 맥이 켜져 있으면 cmd_runner 가 집는다.
     「마지막 동기화」= 맥 동기화가 마지막으로 돈 시각 (mac/main.seenAt, 맥이 30초마다 적음). 90초 넘게 없으면 맥 꺼짐.
     scope 는 지금 "밀린 것" — 나중에 "전체"(중간 결산 전체)로 넓힐 자리. 맥에서만 되는 일이 안 되면 따로 표시하지 않는다. */
  var MAC_PATH = "mac/main", MAC_FRESH = 90 * 1000, BS_SCOPE = "밀린 것";
  // 모든 앱이 설정 하나를 공유한다. 저장된 상태와 맥이 반영한 상태는 다를 수 있다.
  function mountSaver(b) {
    if (!b || b.dataset.saverMounted) return;
    b.dataset.saverMounted = "1";
    var tx = b.querySelector(".sv-tx"), busy = false, since = 0;
    function notice(message) { bsSay(message, 4200); if (bs.tip) bs.tip.classList.add("saver-note"); }
    function paint(s) {
      var wait = s.read && s.mac && !s.applied;
      since = wait ? since || Date.now() : 0;
      var fail = !!s.err || (wait && Date.now() - since > 150000);
      var why = !s.read ? "설정 확인 중" : busy ? "저장 중" : !s.mac ? "맥이 연결되면 반영돼요"
        : fail ? "맥에 반영되지 않았어요" : wait ? "맥에 반영 중" : "맥에 반영됨";
      b.hidden = !uid;
      b.setAttribute("aria-pressed", String(s.on));
      b.setAttribute("aria-disabled", String(!s.read || busy));
      b.classList.toggle("wait", !!(busy || (wait && !fail)));
      b.classList.toggle("fail", fail);
      tx.textContent = fail ? "반영 안 됨" : s.on ? "절약 중" : "데이터 절약";
      b.title = "전체 앱 데이터 절약 " + (s.on ? "켬" : "끔") + " · " + why + ". 켜면 드라이브 동기화와 미리보기 업로드를 쉬어요.";
      b.setAttribute("aria-label", b.title);
    }
    b.addEventListener("click", function () {
      if (busy || !uid) return;
      if (!bs.saverRead) { notice("절약 설정을 확인하고 있어요."); bsRead(); return; }
      var next = !saverOn(), owner = uid;
      busy = true; paint(saverState());
      saverSet(next).then(function (s) {
        if (uid === owner) notice((next ? "전체 앱 데이터 절약 켬 · 드라이브 동기화와 미리보기 업로드를 쉬어요." : "전체 앱 데이터 절약 끔 · 쉬던 동기화를 재개해요.") +
          (s.applied ? "" : s.mac ? " 맥에 반영 중이에요." : " 맥이 연결되면 반영돼요."));
      }, function () {
        if (uid === owner) { notice("절약 설정을 저장하지 못했어요. 연결을 확인해 주세요."); bsRead(); }
      }).finally(function () { busy = false; paint(saverState()); });
    });
    saverFns.push(paint);
    paint(saverState());
  }
  var SAVER_PATH = "mac/datasaver", saverFns = [];
  var bs = { mac: null, cmd: null, saver: null, saverRead: false, busy: false, err: "", el: null, txt: null, tip: null, tipT: 0, read: false };
  function saverOn() { return !!(bs.saver && bs.saver.on); }
  function saverState() { return { on: saverOn(), read: !!bs.saverRead, mac: macOn(), applied: !!(bs.mac && macOn() && !!bs.mac.saver === saverOn()), err: bs.mac && macOn() && bs.mac.saverErr || "", at: bs.saver && bs.saver.at || "" }; }
  function saverTell() { var st = saverState(); saverFns.forEach(function (f) { try { f(st); } catch (e) { console.error("데이터 절약 표시 오류", e); } }); }
  function saverSet(on) {
    if (!sb || !uid) return Promise.reject(new Error("로그인 전이에요"));
    if (!bs.saverRead) return Promise.reject(new Error("아직 지금 값을 못 읽었어요 — 잠시 뒤 다시"));   // 앱 규칙 19 — 못 읽은 채로 덮지 않는다
    var owner = uid, data = { on: !!on, at: new Date().toISOString(), from: APP.key };
    return sb.from("docs").upsert({ path: SAVER_PATH, coll: "mac", id: "datasaver", data: data }).then(function (r) {
      if (r.error) throw r.error; if (uid !== owner) return saverState(); ++bsGeneration; bs.saver = data; bsPaint(); saverTell(); return saverState();
    });
  }
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function hm(iso) { var d = new Date(iso || ""); return isNaN(d) ? "" : p2(d.getHours()) + ":" + p2(d.getMinutes()); }
  function macOn() { return !!(bs.mac && Date.now() - Date.parse(bs.mac.seenAt || 0) < Math.max(MAC_FRESH, 3000 * (+bs.mac.every || 0))); }   // 데이터 절약 중엔 맥 신호가 약 1분마다 — every(초)의 3배까지 기다린다 (2026-12-14)
  function bsOpen(c) { return !!c && /보내는 중|처리 중|맥 대기/.test(c.status || ""); }
  function bsRecent(c, ms) { return !!c && !bsOpen(c) && Date.now() - Date.parse(c.doneAt || c.createdAt || 0) < ms; }
  function bsMount() {
    if (bs.el || !document.body) return;
    var b = document.createElement("button");
    b.id = "bsync"; b.type = "button"; b.hidden = true;
    var dot = document.getElementById("rtdot") || document.createElement("span");
    dot.id = "rtdot"; dot.setAttribute("aria-hidden", "true");
    var ic = document.createElement("span"); ic.className = "bs-ic"; ic.setAttribute("aria-hidden", "true"); ic.textContent = "↻";
    var tx = document.createElement("span"); tx.className = "bs-tx";
    b.appendChild(dot); b.appendChild(ic); b.appendChild(tx);
    var tip = document.createElement("div"); tip.id = "bsync-tip"; tip.hidden = true; tip.setAttribute("role", "status");
    b.addEventListener("click", bsPress);
    document.body.appendChild(b); document.body.appendChild(tip);
    bs.el = b; bs.txt = tx; bs.tip = tip;
  }
  function bsShow(on) { bsMount(); if (bs.el) bs.el.hidden = !on; if (!on && bs.tip) bs.tip.hidden = true; }
  function bsSay(msg, ms) {
    bsMount(); if (!bs.tip) return;
    clearTimeout(bs.tipT); bs.tip.classList.remove("saver-note"); bs.tip.textContent = msg; bs.tip.hidden = !msg;
    if (msg) bs.tipT = setTimeout(function () { bs.tip.hidden = true; }, ms || 7000);
  }
  function bsPaint() {
    bsMount(); if (!bs.el) return;
    var c = bs.cmd, on = macOn(), last = bs.mac && bs.mac.seenAt ? hm(bs.mac.seenAt) : "", t, s, busy = false, sv = saverOn();   // t 긴 말(컴퓨터 · 이름표) · s 폰 짧은 말 — 없으면 t 그대로 (2026-12-19)
    if (bs.busy) { t = "읽는 중…"; s = "읽는 중"; busy = true; }
    else if (state.cached && !state.live) { if (state.offline) { t = "지난 화면 · 연결 안 됨"; s = "연결 안 됨"; } else { t = "지난 화면 · 맞추는 중…"; s = "맞추는 중"; busy = true; } }   // 사본을 먼저 보여 준 동안 — 지금 보는 게 최신이 아님을 알린다 (2026-12-04)
    else if (bsOpen(c) && on) {
      var st = c.steps || {}; busy = true;
      t = st.total ? "반영 " + (st.n || 0) + "/" + st.total + (st.now ? " · " + st.now : "") : c.status === "보내는 중" ? "반영 대기" : "반영 중";
      if (st.total) s = "반영 " + (st.n || 0) + "/" + st.total;
    }
    else if (bsOpen(c)) { t = "맥 꺼짐 · 켜지면 반영"; s = "맥 켜면 반영"; }
    else if (bsRecent(c, 10 * 60 * 1000) && c.status === "끝") t = "반영 끝 " + hm(c.doneAt);
    else if (bsRecent(c, 10 * 60 * 1000) && c.status === "멈춤") t = "반영 멈춤";
    else if (bs.err) t = bs.err;
    else { t = last ? "동기화 " + last + (on ? "" : " · 맥 꺼짐") : bs.read ? "맥 신호 없음" : "동기화"; if (last && !on) s = "맥 꺼짐 " + last; }
    var L = document.createElement("span"), S = document.createElement("span");
    L.className = "bs-l"; L.textContent = (sv ? "📶 절약 · " : "") + t;
    S.className = "bs-s"; S.textContent = (sv && APP.key === "home" ? "📶 " : "") + (s || t);
    bs.txt.textContent = ""; bs.txt.appendChild(L); bs.txt.appendChild(S);
    bs.el.classList.toggle("busy", busy);
    bs.el.classList.toggle("macoff", !!bs.read && !on);
    var full = t + " — 누르면 새로고침(다시 읽고 밀린 것 반영) · 마지막 동기화 " + (last || "모름") + " · 맥 " + (on ? "켜짐" : "꺼짐") + (sv ? " · 데이터 절약 켬(맥이 천천히 맞춤)" : "");
    bs.el.setAttribute("aria-label", full); bs.el.title = full;
  }
  function bsCmd(row) { return row ? Object.assign({ id: row.id }, row.data) : null; }
  var bsGeneration = 0;
  function bsRead() {
    var owner = uid, gen = ++bsGeneration;
    if (!sb || !uid) return Promise.resolve();
    return Promise.all([
      sb.from("docs").select("data").eq("path", MAC_PATH).maybeSingle(),
      sb.from("docs").select("id,data").eq("coll", "cmd").eq("data->>from", "refresh").order("updated_at", { ascending: false }).limit(1),
      sb.from("docs").select("data").eq("path", SAVER_PATH).maybeSingle()
    ]).then(function (r) {
      if (uid !== owner) return;
      if (!r[0].error) bs.mac = r[0].data ? r[0].data.data : null;
      if (!r[1].error) bs.cmd = bsCmd(r[1].data && r[1].data[0]);
      if (bsGeneration === gen && !r[2].error) { bs.saver = r[2].data ? r[2].data.data : null; bs.saverRead = true; }
      bs.read = true; bsPaint(); saverTell();
    }, function () {});
  }
  function bsEvent(path, p) {
    var d = p.new && p.new.data;
    if (path === SAVER_PATH) { if (!d && p.eventType !== "DELETE") { bsRead(); return; } ++bsGeneration; bs.saverRead = true; bs.saver = d || null; bsPaint(); saverTell(); return; }
    if (path === MAC_PATH) { if (d) { bs.mac = d; bsPaint(); saverTell(); } else if (p.eventType !== "DELETE") bsRead(); return; }
    if (!d) { if (bs.cmd && path === "cmd/" + bs.cmd.id && p.eventType !== "DELETE") bsRead(); return; }
    if (d.from !== "refresh") return;
    var id = path.slice(4);
    if (bs.cmd && bs.cmd.id !== id && String(d.createdAt || "") < String(bs.cmd.createdAt || "")) return;
    var was = bs.cmd && bs.cmd.id === id ? bs.cmd.status : "";
    bs.cmd = Object.assign({ id: id }, d); bsPaint();
    if (was && was !== d.status && (d.status === "끝" || d.status === "멈춤")) bsSay((d.status === "끝" ? "반영 끝 — " : "반영 멈춤 — ") + String(d.result || "").split("\n")[0].slice(0, 90), 10000);
  }
  function bsPress() {
    if (bs.busy || !sb) return;
    if (!uid || !state.live) { bsSay("다시 연결하는 중이에요… 이어지면 바로 최신으로 바뀌어요", 6000); reconnect(true); return; }   // 지난 화면만 보이는 동안 — 반영 요청 대신 연결부터 (2026-12-27)
    bs.busy = true; bs.err = ""; bsPaint();
    var a = (state.live ? loadAll() : Promise.resolve()).then(function () { return true; }, function () { return false; });
    var b = bsRead().then(function () {
      if (bsOpen(bs.cmd)) return "이미 요청함";
      var id = "c" + Date.now().toString(36), at = new Date().toISOString();
      var data = { text: "밀린 것 반영 (새로고침 버튼)", scope: BS_SCOPE, from: "refresh", app: APP.key, createdAt: at, sentAt: at, status: "보내는 중", result: "" };
      bs.cmd = Object.assign({ id: id }, data);
      return sb.from("docs").upsert({ path: "cmd/" + id, coll: "cmd", id: id, data: data }).then(function (r) { if (r.error) throw r.error; return "보냄"; });
    });
    Promise.all([a, b]).then(function (r) {
      bs.busy = false; bsPaint();
      var on = macOn();
      bsSay((r[0] ? "다시 읽었어요" : "다시 읽기 실패 — 인터넷 확인") + " · " +
        (r[1] === "이미 요청함" ? (on ? "밀린 것 반영이 이미 도는 중이에요" : "반영 요청이 이미 기다리는 중 — 맥이 켜지면 해요")
          : on ? "밀린 것 반영을 맥에 보냈어요" : "맥이 꺼져 있어요 — 켜지면 밀린 것을 반영해요"));
    }, function () {
      bs.busy = false; bs.err = "못 보냄"; bsPaint(); bsSay("반영 요청을 못 보냈어요 — 인터넷을 확인하고 다시 눌러 주세요");
      setTimeout(function () { bs.err = ""; bsPaint(); }, 15000);
    });
  }
  // 맥 신호가 끊긴 걸 시간으로도 알아챈다 — 낡았으면 「맥 꺼짐」이라 하기 전에 한 번 더 직접 읽는다 (실시간 알림을 놓쳐도 틀리지 않게, 2026-11-12)
  setInterval(function () { if (bs.el && !bs.el.hidden) { if ((bs.read && !macOn()) || !bs.saverRead) bsRead(); else { bsPaint(); saverTell(); } } }, 30000);   // 절약 스위치를 못 읽었으면 30초마다 다시 (2026-12-14 Codex 검수 3)

  /* ---------- 시작 ---------- */
  var uid = null, acct = 0, seenUid = null;   // acct · seenUid — 아래 start 설명
  /* 🎙 녹음 받아쓰기 준비 상태 — 로그인한 주인만, 계정마다 한 번 action=status(외부 AI 호출 · 과금 없음)로 서버 키가 있는지만 본다.
     dictation.js 는 ready 일 때만 단추를 켠다. 키를 등록한 뒤엔 새로고침하면 다시 본다(자동 되풀이 없음). 계정이 바뀌면 알려서 하던 것을 버리게 */
  var dictSt = { st: "login" }, dictFor = null;
  function dictTell() { try { window.dispatchEvent(new CustomEvent("brainy-dict-status", { detail: { st: dictSt.st } })); } catch (e) {} }
  function dictInvoke(body, signal) {
    if (!sb || !uid) return Promise.reject(Object.assign(new Error("로그인 전이에요"), { code: "login" }));
    var o = { body: body }; if (signal) o.signal = signal;
    return sb.functions.invoke("brainy-dictation", o);
  }
  function dictCheck(id) {
    if (dictFor === id) return; dictFor = id;
    dictSt = { st: "checking", user: id }; dictTell();
    dictInvoke({ action: "status" }).then(function (r) {
      if (uid !== id || dictFor !== id) return;                    // 그새 계정이 바뀜
      var d = r && !r.error && r.data && typeof r.data === "object" ? r.data : null;
      dictSt = d ? { st: d.openai === true ? "ready" : "off", openai: d.openai === true, claude: d.claude === true, user: id } : { st: "error", user: id };
      dictTell();
    }, function () { if (uid === id && dictFor === id) { dictSt = { st: "error", user: id }; dictTell(); } });
  }
  /* 계정 확인 → 그 계정 몫 사본 → 주인 확인 · 통째로 읽기 · 실시간 구독 (2026-12-27 Codex 검수로 다시 짬).
     · 계정 확인은 라이브러리 세션(onAuthStateChange · getSession)만 — 로그인 기록(storedUser)은 「로그아웃인가 연결 실패인가」만 가른다
     · acct = 계정 차례. 로그인 · 로그아웃 · 계정 바뀜마다 하나씩 늘고, 그 전 차례로 시작한 읽기 · 쓰기 결과는 화면 · 사본에 넣지 않는다
     · seenUid = 이 쪽에서 확인한 계정. 다른 계정이 들어오면 앞 계정 화면 · 앱 안 상태가 남지 않게 쪽을 새로 연다 */
  function start(ses) {
    var id = ses && ses.user && ses.user.id ? String(ses.user.id) : null;
    if (!id) { signedOut(); return; }
    conn.authAt = conn.authAt || Date.now();
    if (id === uid) return;
    if (seenUid && seenUid !== id) { switchAccount(); return; }
    seenUid = id; acct++; uid = id; authGen++; workResults.refresh();
    bs.saver = null; bs.saverRead = false; saverTell();                // 다른 계정의 절약 값을 쓰지 않게
    dictFor = null; dictSt = { st: "checking", user: id }; dictTell();   // 다른 계정의 받아쓰기 상태 · 원문을 쓰지 않게
    state.live = false; state.cached = false; state.offline = false; pending = {};
    clearTimeout(conn.timer); conn.slow = false; conn.tries = 0; conn.stuck = false; conn.authMsg = "";
    if (chan) { sb.removeChannel(chan); chan = null; }               // 실시간 구독은 하나만
    // 이 계정 몫 사본이면 먼저 보여 주고(바로 뜸) 최신은 뒤에서 받아 바꾼다. 계정 표시가 없는 옛 사본은 건너뛴다
    var ep = acct;
    cacheGet().then(function (raw) {
      if (ep !== acct || state.live) return;                       // 그새 최신이 먼저 왔거나 로그아웃 · 계정 바뀜
      var c = cacheOf(raw);
      if (c && c.uid === id) showCached(c.docs);
      else if (!conn.slow) showGate("wait");
    });
    boot(id);
  }
  function showCached(d) {
    Object.keys(follows).forEach(function (p) { if (docs[p] !== undefined) d[p] = docs[p]; });   /* 이미 서버에서 읽은 따라 보기 문서를 사본으로 바꾸며 잃지 않게 */
    docs = d; state.cached = true; notifyAll(true); hideGate(); bsShow(true);
    if (conn.slow) paintSlow(); else bsPaint();
  }
  function resetConn() {
    clearTimeout(saveT); clearTimeout(conn.timer); clearTimeout(conn.slowT);
    conn.slow = false; conn.tries = 0; conn.bootAt = 0; conn.boots = 0; conn.bootP = null; conn.stuck = false; conn.authMsg = "";
    if (chan) { sb.removeChannel(chan); chan = null; }
  }
  /* 진짜 로그아웃(로그인 기록도 없음 · SIGNED_OUT) — 이 계정 화면 · 사본을 지우고 로그인 칸. 늦게 오는 앞 계정 결과는 acct 로 버린다 */
  function signedOut() {
    acct++; authGen++; uid = null; workResults.reset();
    resetConn();
    state.live = false; state.cached = false; state.offline = false; pending = {};
    bs.saver = null; bs.saverRead = false; saverTell();
    dictFor = null; dictSt = { st: "login", user: "" }; dictTell();
    docs = {}; cacheDrop();
    bsShow(false); showGate("login");
  }
  /* 이 쪽에서 확인한 계정과 다른 계정 — 앞 계정 자료를 비우고 가린 뒤 쪽을 새로 연다(앱마다 들고 있는 앞 계정 화면 · 입력이 새 계정에 쓰이지 않게).
     사본은 앞 계정 표시라 새 계정에는 안 보인다 */
  function switchAccount() {
    acct++; authGen++; uid = null; workResults.reset();
    resetConn();
    state.live = false; state.cached = false; pending = {}; docs = {};
    bsShow(false); showGate("wait", "다른 계정으로 바뀌어 다시 여는 중이에요…");
    setTimeout(function () { location.reload(); }, 30);
  }
  /* 로그인 기록은 있는데 라이브러리가 세션을 아직 못 줌(첫 알림이 늦거나 세션 없이 옴) = 연결 실패이지 로그아웃이 아니다.
     사본은 계정 확인 전이라 보이지 않고(지우지도 않음) 가림막 · 「다시 연결」 · 바로 가기 → getSession 으로 다시 확인한다 */
  function authWait() {
    if (uid || state.live) return;
    conn.slow = true; paintSlow(); schedule();
  }
  /* getSession 으로 실제 다시 확인 — 첫 알림이 늦을 때(3초) · 자동 되풀이 · online · 단추. getSession 이 안 끝나도 10초면 이 시도는 「응답 없음」으로 끝내고
     (단추가 다시 켜짐) 늦게라도 온 세션은 그대로 쓴다(그사이 로그아웃 · 계정 바뀜이면 버림). 결과 셋을 가른다:
     세션 있음 → start · 세션 없음 + 오류 없음 + 기록 없음 → 로그아웃(로그인 칸) · 오류 · 응답 없음 → 연결 실패(다시 잇기) */
  var authTry = null, authGen = 0, AUTH_TRY_MS = 10000;
  function authRecover() {
    if (!sb) return Promise.resolve("none");
    if (uid) return Promise.resolve("authed");
    if (authTry) return authTry;
    var g = authGen;
    function take(kind, ses) {
      if (g !== authGen || uid) return;                             // 늦은 결과 — 그사이 로그아웃 · 계정 확인됨
      if (kind === "ok") { start(ses); return; }
      if (!storedUser()) { if (kind === "out") signedOut(); else if (gateMode !== "login") showGate("login"); return; }   // 기록 없음 — 로그인 칸(쓰던 칸은 그대로)
      if (kind === "timeout") { conn.stuck = true; conn.authMsg = "로그인 확인 응답이 없어요"; }
      else conn.authMsg = "";
      authWait();
    }
    var p = authTry = new Promise(function (res) {
      var t = setTimeout(function () { if (authTry === p) authTry = null; take("timeout"); res("timeout"); }, AUTH_TRY_MS), q;
      try { q = Promise.resolve(sb.auth.getSession()); } catch (e) { q = Promise.reject(e); }
      q.then(function (r) {
        var ses = r && r.data && r.data.session;
        return ses && ses.user && ses.user.id ? ["ok", ses] : r && r.error ? ["fail"] : !storedUser() ? ["out"] : ["fail"];
      }, function () { return ["fail"]; }).then(function (k) {
        clearTimeout(t); if (authTry === p) authTry = null;
        take(k[0], k[1]); res(k[0]);
      });
    });
    return p;
  }
  /* 주인 확인 → 통째로 읽기 → 실시간 구독. 여러 번 겹쳐 불러도 같은 계정 · 아직 안 이어졌으면 먼저 도착한 것을 쓴다 —
     새 시도가 앞 시도를 버리지 않아서 15~30초 걸리는 망에서도 이미 온 응답이 쓰인다. 하나가 이어진 뒤 · 로그아웃 · 계정 바뀜 뒤 온 결과는 버린다.
     돌려주는 약속은 이 시도가 이어졌나(true/false) */
  var BOOT_MAX = 3;
  function boot(id) {
    var ep = acct, ok = function () { return ep === acct && uid === id && !state.live; };
    conn.bootAt = Date.now(); conn.boots++;
    clearTimeout(conn.slowT);
    conn.slowT = setTimeout(function () { if (ok()) { conn.slow = true; paintSlow(); schedule(); } }, 15000);   // 응답 없이 멈춘 읽기도 15초면 「다시 연결」을 보인다
    // 첫 읽기 세 개가 모두 멎어도 자리를 비워 다음 시도를 받는다. 평소 읽기와 저장에는 제한을 걸지 않는다.
    var ac = typeof AbortController !== "undefined" ? new AbortController() : null, expired = false, deadline;
    var valid = function () { return !expired && ok(); };
    var timeout = new Promise(function (_, reject) {
      deadline = setTimeout(function () {
        expired = true;
        if (ac) ac.abort();
        reject(new Error("초기 자료 응답 지연"));
      }, 60000);
    });
    var read = Promise.resolve().then(function () {
      var q = sb.from("owners").select("user_id").eq("user_id", id);
      return (ac && q.abortSignal ? q.abortSignal(ac.signal) : q).maybeSingle();
    }).then(function (o) {
      if (!valid()) return false;
      if (o.error) throw o.error;
      if (!o.data) {                                                // 주인이 아님 — 다시 잇지 않고 로그아웃 단추
        acct++; workResults.reset(); resetConn(); docs = {}; state.cached = false; cacheDrop(); showGate("owner"); bsShow(false);
        dictSt = { st: "owner", user: id }; dictTell(); return false;
      }
      if (uid === id) dictCheck(id);   // 주인만 — 상태 확인 한 번(계정마다 한 번)
      return loadAll(valid, ac && ac.signal).then(function (done) {
        if (!done) return false;
        conn.bootAt = 0; clearTimeout(conn.slowT); clearTimeout(conn.timer); conn.slow = false; conn.tries = 0; conn.stuck = false;
        hideGate(); subscribe(); readyResolve(); bsShow(true); bsPaint(); bsRead();
        return true;
      });
    });
    var p = Promise.race([read, timeout]).catch(function () {
      if (!ok()) return false;
      if (dictFor !== id) { dictSt = { st: "error", user: id }; dictTell(); }   // 주인 확인을 못 했으면 받아쓰기는 켜지 않는다
      conn.slow = true; paintSlow(); schedule();
      return false;
    }).then(function (v) { clearTimeout(deadline); if (ep === acct) { conn.boots = Math.max(0, conn.boots - 1); if (!conn.boots) conn.bootAt = 0; } return v; });
    conn.bootP = p;
    return p;
  }
  /* 🔌 연결이 늦거나 끊겼을 때 — 계정 확인된 사본이 있으면 그대로 두고 오른쪽 위 ↻ 에 「연결 안 됨」(보기만), 없으면 가림막에 「다시 연결」 단추 · 바로 가기.
     새로고침하라고만 하고 끝내지 않는다 */
  var conn = { slow: false, tries: 0, timer: 0, slowT: 0, authAt: 0, bootAt: 0, boots: 0, bootP: null, stuck: false, authMsg: "" };
  function paintSlow() {
    if (state.live) return;
    if (uid && state.cached) { state.offline = true; hideGate(); bsShow(true); bsPaint(); readyResolve(); return; }
    var online = navigator.onLine !== false;
    showGate("wait", !online ? "인터넷이 끊겨 있어요 — 계속 다시 이어 보고 있어요. 이어지면 바로 열려요."
      : !uid ? (conn.authMsg || "연결이 늦어요") + " — 로그인 확인을 계속 다시 해 보고 있어요. 확인되면 바로 열려요."
      : "연결이 늦어요 — 계속 다시 이어 보고 있어요. 이어지면 바로 열려요.", true);
  }
  /* 다시 잇기 — 자동(5 · 10 · 20 · 40 · 60초 간격, 인터넷이 돌아오거나 화면이 다시 보일 때 바로)과 단추(manual). 이미 이어졌거나 로그아웃이면 안 한다 */
  function schedule() {
    clearTimeout(conn.timer);
    if (state.live || (!uid && !storedUser())) return;
    conn.timer = setTimeout(function () { reconnect(false); }, Math.min(60000, 5000 * Math.pow(2, Math.min(conn.tries++, 4))));
  }
  /* 돌려주는 약속은 늦어도 15초 안에 끝난다(단추를 다시 켜는 데 씀) — 그 뒤에 온 결과도 위 규칙대로 쓰인다 */
  function reconnect(manual) {
    clearTimeout(conn.timer);
    var p;
    if (!sb || gateMode === "owner") return Promise.resolve("none");
    if (state.live) { if (manual) bsPaint(); return Promise.resolve("live"); }
    if (!uid) {
      if (!storedUser()) { if (!gateMode) showGate("login"); return Promise.resolve("out"); }   // 로그아웃 상태 — 로그인 칸
      p = authRecover();
    } else if (conn.boots && (conn.boots >= BOOT_MAX || Date.now() - conn.bootAt < 15000)) {
      p = conn.bootP; schedule();                               // 읽는 중이면 겹쳐 부르지 않고 그 결과를 기다린다(멈춘 지 15초 넘으면 하나 더)
    } else p = boot(uid);
    return Promise.race([p, new Promise(function (r) { setTimeout(function () { r("wait"); }, 15000); })]);
  }
  function dictBusyNow() { try { return !!(window.BRAINY_DICT && window.BRAINY_DICT.busy && window.BRAINY_DICT.busy()); } catch (e) { return false; } }
  /* 로그인 받침이 첫 알림을 늦게 주면(위 잠금 · 요청이 걸려 있음) — 3초에 getSession 으로 직접 확인한다. 그동안 기록이 있으면 「확인 중」 가림막(바로 가기 포함),
     없으면 로그인 칸. 사본은 계정이 확인돼야(start) 보인다 */
  function firstWait() {
    if (uid || state.live) return;
    if (!storedUser()) { if (!conn.authAt && !gateMode) showGate("login"); }
    else if (!conn.slow) showGate("wait", "로그인 정보를 확인하는 중이에요…");
    authRecover();
  }
  var dbReady = new Promise(function (resolve) {
    if (!sb) { resolve(null); return; }
    var done = false;
    listen({ kind: "coll", coll: "__boot__", cb: function () { if (!done) { done = true; resolve(db); } } });
  });
  if (sb) {
    /* TOKEN_REFRESHED 는 평소엔 같은 계정이라 start 가 바로 돌아간다 — 연결 실패로 세션 없이 기다리던 중(uid 없음)에 새로 받기가 성공하면 이걸로 이어진다 */
    /* 세션 없이 온 알림: SIGNED_OUT 이거나 로그인 기록이 없으면 로그아웃, 기록이 남았으면 연결 실패(authWait — 이미 확인된 계정이면 그대로 둠) */
    sb.auth.onAuthStateChange(function (ev, ses) {
      conn.authAt = conn.authAt || Date.now();
      var id = ses && ses.user && ses.user.id ? String(ses.user.id) : null;
      if (ev === "TOKEN_REFRESHED" && id && id === uid) return;
      setTimeout(function () {
        if (id) start(ses);
        else if (ev !== "SIGNED_OUT" && storedUser()) authWait();
        else signedOut();
      }, 0);
    });
    /* 첫 알림이 3초 안에 안 오면 getSession 으로 직접 확인(그동안 확인 중 · 로그인 칸), 12초 넘으면 「연결 늦음 · 다시 연결」 (2026-12-27 아이폰에서 끝없이 「연결 안 됨 · 0/0」) */
    setTimeout(function () { if (!uid && !conn.authAt) firstWait(); }, 3000);
    setTimeout(function () { if (!uid && !state.live && storedUser()) { conn.slow = true; paintSlow(); schedule(); } }, 12000);
    window.addEventListener("online", function () { if (!state.live) { conn.tries = 0; reconnect(false); } });
    // 볼 때마다 최신으로: 화면이 다시 보이면 앱이 새 버전인지, 날짜가 바뀌었는지 보고, 데이터는 Supabase 에서 통째로 다시 읽는다
    var loadedDay = new Date().toDateString(), lastFresh = 0;
    function fresh() {
      if (document.visibilityState !== "visible") return;
      if (new Date().toDateString() !== loadedDay && !dictBusy()) { location.reload(); return; }   // 날짜가 바뀌면 오늘로 — 🎙 녹음 · 승인 · 보내는 중엔 미룬다(녹음 · 받아쓴 글을 잃지 않게)
      checkVersion(true);
      if (uid && state.live && Date.now() - lastFresh > 3000) { lastFresh = Date.now(); loadDelta().catch(function () {}); bsRead(); }
      else if (!state.live && conn.slow) reconnect(false);            // 끊긴 채 다시 보면 바로 다시 잇기
    }
    var verAt = 0;
    function dictBusy() { try { return !!(window.BRAINY_DICT && window.BRAINY_DICT.busy && window.BRAINY_DICT.busy()); } catch (e) { return false; } }
    function checkVersion(force) {
      var mine = window.BRAINY_VERSION; if (!mine) return;
      if (!force && Date.now() - verAt < 30000) return;              // 탭만 바꿀 때는 30초에 한 번만
      verAt = Date.now();
      fetch("version.txt?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (v) {
        v = String(v || "").trim(); if (!v || v === mine) return;
        var tried = ""; try { tried = sessionStorage.getItem("brainy-ver") || ""; } catch (e) {}
        if (tried === v) return;                                  // 한 번만 (캐시 때문에 같은 판이 오면 되풀이하지 않는다)
        if (dictBusy()) { verAt = 0; return; }                    // 🎙 받아쓰기 도는 중엔 미룬다 — 다음 확인 때 다시
        try { sessionStorage.setItem("brainy-ver", v); } catch (e) {}
        var q = new URLSearchParams(location.search); q.set("v", v);   // 주소의 다른 값(?b= 브랜드 등)은 지킨다 (2026-11-18 검증: 새 판으로 다시 열 때 ?b= 가 사라져 다른 브랜드가 열림)
        location.replace(location.pathname + "?" + q.toString() + location.hash);
      }).catch(function () {});
    }
    document.addEventListener("visibilitychange", fresh);
    window.addEventListener("focus", fresh);
    window.addEventListener("pageshow", function (e) { if (e.persisted) fresh(); });
    window.addEventListener("hashchange", function () { checkVersion(); });   // 주소 # 만 바꿔 들어와도 새 판인지 본다 (2026-12-05 동욱 「넣어」)
    setTimeout(function () { checkVersion(true); }, 300);             // 열자마자 확인 — 4초 동안 옛 판 글이 보이던 것 (2026-12-05)
  } else document.addEventListener("DOMContentLoaded", function () { showGate("wait", "라이브러리를 못 불러왔어요 — 새로고침해 주세요."); });

  window.claude = {
    use: function (name) {
      if (name === "db") return dbReady;
      if (name === "mcp") return dbReady.then(function (d) { return d ? mcp : null; });
      if (name === "downloads") return Promise.resolve(downloads);
      if (name === "sample") return dbReady.then(function (d) { return d ? sample : null; });
      return Promise.resolve(null);
    }
  };
  window.BRAINY = { signOut: function () { return sb.auth.signOut(); },
    fetch: function (path) { return sb.from("docs").select("data").eq("path", path).maybeSingle().then(function (r) { if (r.error) throw r.error; return r.data ? r.data.data : null; }); },   // 앱이 늘 받지 않는 문서 하나만 (콘텐츠 기획 🕘 돌린 기록 본문)
    read: readAt, put: putAt,   // 서버 먼저 · 버전 맞춰 쓰기 (위 putAt)
    /* 🎙 녹음 받아쓰기(src/dictation.js) 전용 — 서버 함수 이름은 여기 고정 · 로그인한 세션으로만. 키는 서버에만 있고 앱은 만지지 않는다.
       body: FormData(action=transcribe) 또는 {action:"correct", …}. 돌려주는 것은 supabase {data, error} 그대로(오류 읽기는 dictation.js readResult) */
    dictation: dictInvoke,
    dictationStatus: function () { return Object.assign({}, dictSt); },   // {st: login · checking · ready · off · error, openai, claude, user}
    oldApp: OLD_APP, reload: loadAll, delta: loadDelta, refresh: bsPress,
    reconnect: function () { return reconnect(true); },                                     // 앱 안 「다시 연결」 단추 — 끝나면(늦어도 15초) 풀리는 약속
    conn: function () { return { live: !!state.live, cached: !!state.cached, slow: !!conn.slow, auth: !!conn.authAt, authed: !!uid, online: navigator.onLine !== false }; },
    saver: { mount: mountSaver, state: saverState, set: saverSet, onChange: function (f) { saverFns.push(f); f(saverState()); } } };
})();
