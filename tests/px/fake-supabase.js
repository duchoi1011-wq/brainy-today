/* 테스트용 가짜 Supabase — 실제 조립한 앱(course/ · ad/)의 받침 shim.js 를 그대로 돌리면서 서버만 바꾼다.
   · docs 표는 이 탭의 localStorage "__fakedb" 에 둔다(새로고침해도 남음). 처음 값은 window.__SEED (테스트가 넣음).
   · 실패 넣기: localStorage "__fail" = {"upsert":"px.edit/","delete":"px.edit/"} — 그 글로 시작하는 path 쓰기가 실패.
   · 늦추기: localStorage "__lat"(모든 요청 ms) · "__latp" = {"meal.pic/": 1500}(그 글로 시작하는 path 만).
   · 맥 AI 흉내: ai/<id> 요청이 오면 __AI_DELAY ms 뒤 ai_out/<id> {status:"끝", text} 를 쓰고 실시간 알림. 답은 window.__AI_REPLY(req) 또는 기본 JSON.
   · 다른 기기 흉내: window.__fakeRemoteDelete(path) · window.__fakeRemoteSet(path, data). 돈 드는 호출 · 바깥 연결 없음.
   · 실서버처럼 거른다(2026-12-20): 받침 scoped() 의 filter(coll in) · not(coll in) · or(coll.in · and(coll.eq, data->>k.eq)) · gt(updated_at) 와
     실시간 filter "coll=in.(…)"(넣기 · 고치기만 — 지우기는 다 옴). 전엔 걸러지지 않아 앱 colls 에 빠진 컬렉션을 읽는 코드가 시험만 통과했다.
     updated_at 은 늘 커지는 값 · update().eq("updated_at", v) 는 맞을 때만(버전 맞춰 쓰기) · insert 는 있으면 23505. */
(function () {
  var KEY = "__fakedb";
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
  var DB = load();
  if (!DB) { DB = {}; Object.keys(window.__SEED || {}).forEach(function (p) { DB[p] = { data: window.__SEED[p], updated_at: ts() }; }); save(DB); }
  function fail(op, path) { var f = {}; try { f = JSON.parse(localStorage.getItem("__fail") || "{}"); } catch (e) {} return f[op] && String(path || "").indexOf(f[op]) === 0; }
  var LOG = window.__FAKELOG = [];
  var subs = [];
  function emit(p) { subs.forEach(function (cb) { try { cb(p); } catch (e) { console.error(e); } }); }
  function lat(q) {   /* 늦추기: "__lat" = 모든 요청 ms, "__latp" = {"meal.pic/": 1500} 그 글로 시작하는 path 요청만 */
    var ms = +(localStorage.getItem("__lat") || 15), lp = {}; try { lp = JSON.parse(localStorage.getItem("__latp") || "{}"); } catch (e) {}
    var path = q ? (q.row && q.row.path) || ((q.f || []).filter(function (x) { return x[0] === "path"; })[0] || [])[1] || "" : "";
    Object.keys(lp).forEach(function (k) { if (path && String(path).indexOf(k) === 0) ms = +lp[k]; });
    return ms;
  }
  function coll(p) { return p.slice(0, p.lastIndexOf("/")); }
  function ts() { var n = Math.max(Date.now() * 1000, (ts.last || 0) + 1); ts.last = n; return new Date(Math.floor(n / 1000)).toISOString().replace("Z", String(n % 1000).padStart(3, "0") + "Z"); }   /* 마이크로초까지 — 같은 ms 의 두 쓰기도 다른 값 */
  function list(v) { return String(v).replace(/^\(|\)$/g, "").split(",").map(function (x) { return x.trim().replace(/^"(.*)"$/, "$1"); }); }
  function field(p, k) { var row = DB[p], m = /^data->>(.+)$/.exec(k); if (k === "path") return p; if (k === "coll") return coll(p); if (k === "updated_at") return row && row.updated_at; if (m) return row && row.data && row.data[m[1]] != null ? String(row.data[m[1]]) : null; return undefined; }
  function splitTop(str) { var out = [], d = 0, q = false, cur = ""; for (var i = 0; i < str.length; i++) { var c = str[i]; if (c === '"') q = !q; if (!q && c === "(") d++; if (!q && c === ")") d--; if (!q && !d && c === ",") { out.push(cur); cur = ""; } else cur += c; } if (cur) out.push(cur); return out; }
  function orTerm(p, t) {   /* coll.in.("a","b") · coll.eq."cmd" · data->>from.eq."vocab" · and(…) */
    var m = /^and\((.*)\)$/.exec(t); if (m) return splitTop(m[1]).every(function (x) { return orTerm(p, x); });
    m = /^(.+?)\.(in|eq)\.(.*)$/.exec(t); if (!m) return true;
    var v = field(p, m[1]); return m[2] === "in" ? list(m[3]).indexOf(v) >= 0 : v === list(m[3])[0];
  }
  function aiAnswer(id, req) {
    var delay = +(localStorage.getItem("__ai_delay") || 300);
    setTimeout(function () {
      DB = load();
      var q = DB["ai/" + id]; if (!q || (q.data && q.data.status === "취소")) return;
      var text = window.__AI_REPLY ? window.__AI_REPLY(req) : JSON.stringify({ text: "쉬운 말 답 " + id });
      var row = { status: "끝", text: text, updatedAt: new Date().toISOString() };
      if (req && req.pinModel) { row.used = req.pinModel + " · " + req.pinEffort; row.secs = 1; } else if (req && req.engine === "claude" && req.model) { row.used = "claude " + req.model; row.secs = 1; }
      DB["ai_out/" + id] = { data: row, updated_at: new Date().toISOString() }; save(DB);
      LOG.push(["ai_out", id]);
      emit({ eventType: "INSERT", new: { path: "ai_out/" + id, data: row, updated_at: new Date().toISOString() } });
    }, delay);
  }
  function Q(table) { this.t = table; this.f = []; this.op = "select"; }
  Q.prototype.select = function () { if (this.op === "update" || this.op === "upsert" || this.op === "insert") this.ret = true; return this; };
  ["order", "limit"].forEach(function (k) { Q.prototype[k] = function () { return this; }; });
  Q.prototype.filter = function (k, op, v) { this.w = (this.w || []).concat([function (p) { return op === "in" ? list(v).indexOf(field(p, k)) >= 0 : op === "eq" ? field(p, k) === String(v) : true; }]); return this; };
  Q.prototype.not = function (k, op, v) { this.w = (this.w || []).concat([function (p) { return op === "in" ? list(v).indexOf(field(p, k)) < 0 : true; }]); return this; };
  Q.prototype.in = function (k, arr) { this.w = (this.w || []).concat([function (p) { return arr.map(String).indexOf(field(p, k)) >= 0; }]); return this; };
  Q.prototype.neq = function (k, v) { this.w = (this.w || []).concat([function (p) { return field(p, k) !== String(v); }]); return this; };
  Q.prototype.gt = function (k, v) { this.w = (this.w || []).concat([function (p) { var x = field(p, k); return x != null && x > v; }]); return this; };
  Q.prototype.or = function (str) { var parts = splitTop(str); this.w = (this.w || []).concat([function (p) { return parts.some(function (t) { return orTerm(p, t); }); }]); return this; };
  Q.prototype.insert = function (row) { this.op = "insert"; this.row = row; return this; };
  Q.prototype.eq = function (k, v) { this.f.push([k, v]); return this; };
  Q.prototype.range = function (a, b) { this.rng = [a, b]; return this; };
  Q.prototype.maybeSingle = function () { this.single = true; return this; };
  Q.prototype.upsert = function (row) { this.op = "upsert"; this.row = row; return this; };
  Q.prototype.delete = function () { this.op = "delete"; return this; };
  Q.prototype.update = function (d) { this.op = "update"; this.patch = d; return this; };
  /* "__latq" = {"owners": ms, "all": ms} — 주인 확인 · 통째로 읽기(path 없는 docs 읽기)만 늦추기. "__snapStart" 가 있으면 보낼 때의 서버 값을 늦게 돌려준다(실서버처럼 — 늦은 응답은 옛 값) */
  function latq(q) { var o = {}; try { o = JSON.parse(localStorage.getItem("__latq") || "{}"); } catch (e) {} if (q.t === "owners") return o.owners; if (q.t === "docs" && q.op === "select" && q.rng && !q.f.length) return o.all; }
  Q.prototype.then = function (res, rej) {
    var me = this, ms = latq(me); if (ms == null) ms = lat(me);
    if (localStorage.getItem("__snapStart")) { var out; try { out = me.exec(); } catch (e) { out = Promise.reject(e); } return new Promise(function (r) { setTimeout(r, ms); }).then(function () { return out; }).then(res, rej); }
    return new Promise(function (r) { setTimeout(r, ms); }).then(function () { return me.exec(); }).then(res, rej);
  };
  /* "__jsonb" 가 있으면 읽은 문서의 칸 차례를 실서버(Postgres jsonb)처럼 바꾼다 — 짧은 이름 먼저, 같으면 글자 순 */
  function jsonb(v) { if (Array.isArray(v)) return v.map(jsonb); if (!v || typeof v !== "object") return v; var o = {}; Object.keys(v).sort(function (a, b) { return a.length - b.length || (a < b ? -1 : 1); }).forEach(function (k) { o[k] = jsonb(v[k]); }); return o; }
  Q.prototype.exec = function () {
    if (this.t === "owners") {   /* "__owners" = 주인 계정 id 목록(기본 ["u1"]) — 아니면 빈 결과(주인 아님) */
      if (localStorage.getItem("__ownersDown")) return { data: null, error: { message: "fake network down" } };
      var who = ((this.f.filter(function (x) { return x[0] === "user_id"; })[0]) || [])[1], ow = ["u1"]; try { ow = JSON.parse(localStorage.getItem("__owners") || '["u1"]'); } catch (e) {}
      return { data: ow.indexOf(who) >= 0 ? { user_id: who } : null, error: null };
    }
    DB = load();
    var f = this.f, w = this.w || [], match = function (p) { return f.every(function (x) { var v = field(p, x[0]); return v === undefined || v === String(x[1]); }) && w.every(function (fn) { return fn(p); }); };
    if (this.op === "select") {
      var pf = f.filter(function (x) { return x[0] === "path"; })[0]; if (pf) LOG.push(["get", pf[1]]);
      if (pf && fail("get", pf[1])) return { data: null, error: { message: "fake network down" } };   /* 문서 하나 읽기 실패 흉내 — __fail {"get": "pw.talk/"} */
      var rows = Object.keys(DB).sort().filter(match).map(function (p) { return { path: p, data: localStorage.getItem("__jsonb") ? jsonb(DB[p].data) : DB[p].data, updated_at: DB[p].updated_at, id: p.slice(p.lastIndexOf("/") + 1) }; });
      if (this.single) return { data: rows[0] || null, error: null };
      if (this.rng) rows = rows.slice(this.rng[0], this.rng[1] + 1);
      return { data: rows, error: null };
    }
    if (this.op === "upsert") {
      var r = this.row; LOG.push(["upsert", r.path]);
      if (fail("upsert", r.path)) return { data: null, error: { message: "fake network down" } };
      DB[r.path] = { data: r.data, updated_at: ts() }; save(DB);
      if (r.coll === "ai" && r.data && r.data.status === "요청") aiAnswer(r.id, r.data);
      return { data: null, error: null };
    }
    if (this.op === "insert") {
      var ir = this.row; LOG.push(["insert", ir.path]);
      if (fail("upsert", ir.path) || fail("insert", ir.path)) return { data: null, error: { message: "fake network down" } };
      if (DB[ir.path]) return { data: null, error: { code: "23505", message: "duplicate key value violates unique constraint" } };
      DB[ir.path] = { data: ir.data, updated_at: ts() }; save(DB);
      return { data: this.ret ? [{ path: ir.path, updated_at: DB[ir.path].updated_at }] : null, error: null };
    }
    if (this.op === "delete") {
      var ps = Object.keys(DB).filter(match); LOG.push(["delete", ps.join(",")]);
      if (ps.some(function (p) { return fail("delete", p); })) return { data: null, error: { message: "fake network down" } };
      ps.forEach(function (p) { delete DB[p]; }); save(DB); return { data: null, error: null };
    }
    if (this.op === "update") {
      var us = Object.keys(DB).filter(match), patch = this.patch; LOG.push(["update", us.join(",")]);
      if (us.some(function (p) { return fail("upsert", p) || fail("update", p); })) return { data: null, error: { message: "fake network down" } };
      us.forEach(function (p) { DB[p].data = patch.data; DB[p].updated_at = ts(); }); save(DB);
      return { data: us.map(function (p) { return { path: p, updated_at: DB[p].updated_at }; }), error: null };
    }
    return { data: null, error: null };
  };
  function channel() {
    var ch = { on: function (kind, spec, cb) {
      if (kind !== "postgres_changes") return ch;
      var m = spec && spec.filter && /^coll=in\.\((.*)\)$/.exec(spec.filter), allow = m ? m[1].split(",") : null, ev = spec && spec.event || "*";
      var mid = spec && spec.filter && /^id=eq\.(.*)$/.exec(spec.filter);   /* 문서 하나 따라 보기(shim follow) — 실서버처럼 id 가 같은 줄만 (경로 끝 이름이 같으면 다른 묶음도 온다 · shim 이 path 로 다시 거른다) */
      subs.push(function (p) {   /* 실서버처럼 — 이 구독의 event · filter 에 맞는 것만. 거르기는 넣기 · 고치기에만 걸린다 */
        if (ev !== "*" && ev !== p.eventType) return;
        /* ai_out 은 예외 — 실서버에선 맥 ai_runner 가 방송 통로 "ai-<id>"({poll:1})로 알리는데, 이 가짜는 방송을 흉내 내지 않고 이 알림으로 대신한다 */
        if (mid && p.eventType !== "DELETE") { var pp = p.new && p.new.path; if (!pp || pp.slice(pp.lastIndexOf("/") + 1) !== mid[1]) return; }
        if (allow && p.eventType !== "DELETE") { var path = p.new && p.new.path; if (!path || (allow.indexOf(coll(path)) < 0 && path.indexOf("ai_out/") !== 0)) return; }
        cb(p);
      });
      return ch; }, subscribe: function (cb) { if (cb) setTimeout(function () { cb("SUBSCRIBED"); }, 0); return ch; } };
    ch.__n = arguments[0]; if (ch.__n === "brainy-docs") CH.made++;
    return ch;
  }
  var CH = window.__fakeChan = { made: 0, removed: 0 };
  window.__fakeRemoteDelete = function (path) { DB = load(); delete DB[path]; save(DB); emit({ eventType: "DELETE", old: { path: path } }); };
  window.__fakeRemoteSet = function (path, data) { DB = load(); DB[path] = { data: data, updated_at: ts() }; save(DB); emit({ eventType: "UPDATE", new: { path: path, data: data, updated_at: DB[path].updated_at } }); };
  window.__fakeDocs = function () { return load(); };
  window.supabase = {
    createClient: function () {
      var ses = { user: { id: localStorage.getItem("__authUser") || "u1", email: "test@example.com" }, access_token: "t" };
      /* 로그인 받침 늦음 · 실패 흉내 (2026-12-27 — 아이폰 「연결 안 됨 · 0/0」) — localStorage "__auth" 로 고른다. 없으면 예전 그대로(바로 SIGNED_IN).
         hang = 첫 알림이 안 옴(잠금 · 새로 받기 요청이 걸림) — window.__fakeAuthFire("INITIAL_SESSION", true|false) 로 나중에 보냄
         null = 첫 알림이 세션 없이 옴(새로 받기가 망 오류로 실패 — 기록은 남음). "__net" 이 "down" 이 아니면 getSession 이 세션을 돌려주고 TOKEN_REFRESHED 를 보낸다
         out  = 로그인 안 됨(기록도 없음). 기록은 실제처럼 sb-…-auth-token 열쇠에 둔다(시험이 넣음 — 가짜 값) */
      var mode = localStorage.getItem("__auth") || "", cbs = [];
      function fire(ev, s) { cbs.forEach(function (cb) { cb(ev, s); }); }
      window.__fakeAuthFire = function (ev, withSes, who) { fire(ev, withSes ? (who ? { user: { id: who, email: "x@example.com" }, access_token: "t2" } : ses) : null); };
      window.__fakeGetSessionCalls = 0;
      window.__fakeSigninCalls = 0;
      return {
        auth: {
          onAuthStateChange: function (cb) {
            cbs.push(cb);
            if (mode === "hang") {}
            else if (mode === "null" || mode === "out") setTimeout(function () { cb("INITIAL_SESSION", null); }, 0);
            else setTimeout(function () { cb("SIGNED_IN", ses); }, 0);
            return { data: { subscription: { unsubscribe: function () {} } } };
          },
          /* "__getses" — 첫 알림과 따로 getSession 만 고른다: ok(세션 줌 · 알림 유실 흉내) · hang(영영 안 끝남) · down(망 오류) · slow:<ms>(늦게 세션) */
          getSession: function () {
            window.__fakeGetSessionCalls++;
            var gs = localStorage.getItem("__getses") || "";
            if (gs === "ok") return Promise.resolve({ data: { session: ses }, error: null });
            if (gs === "hang") return new Promise(function () {});
            if (gs === "down") return Promise.resolve({ data: { session: null }, error: { message: "fake network down", status: 0 } });
            if (/^slow:\d+$/.test(gs)) return new Promise(function (r) { setTimeout(function () { r({ data: { session: ses }, error: null }); }, +gs.slice(5)); });
            if (mode === "hang") return new Promise(function () {});
            if (mode === "null") { if (localStorage.getItem("__net") === "down") return Promise.resolve({ data: { session: null }, error: { message: "fake network down", status: 0 } }); setTimeout(function () { fire("TOKEN_REFRESHED", ses); }, 0); return Promise.resolve({ data: { session: ses }, error: null }); }
            if (mode === "out") return Promise.resolve({ data: { session: null }, error: null });
            return Promise.resolve({ data: { session: ses } });
          },
          getUser: function () { return Promise.resolve({ data: { user: ses.user } }); },
          signOut: function () { return Promise.resolve({}); }, signInWithPassword: function () { window.__fakeSigninCalls++; return Promise.resolve({ data: { session: ses } }); }
        },
        from: function (t) { return new Q(t); },
        channel: channel, removeChannel: function (c) { if (c && c.__n === "brainy-docs") CH.removed++; },
        storage: { from: function () { return { createSignedUrl: function () { return Promise.resolve({ data: null }); } }; } },
        functions: { invoke: function () { return Promise.reject(new Error("no functions in test")); } }
      };
    }
  };
})();
