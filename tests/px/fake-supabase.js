/* 테스트용 가짜 Supabase — 실제 조립한 앱(course/ · ad/)의 받침 shim.js 를 그대로 돌리면서 서버만 바꾼다.
   · docs 표는 이 탭의 localStorage "__fakedb" 에 둔다(새로고침해도 남음). 처음 값은 window.__SEED (테스트가 넣음).
   · 실패 넣기: localStorage "__fail" = {"upsert":"px.edit/","delete":"px.edit/"} — 그 글로 시작하는 path 쓰기가 실패.
   · 늦추기: localStorage "__lat"(모든 요청 ms) · "__latp" = {"meal.pic/": 1500}(그 글로 시작하는 path 만).
   · 맥 AI 흉내: ai/<id> 요청이 오면 __AI_DELAY ms 뒤 ai_out/<id> {status:"끝", text} 를 쓰고 실시간 알림. 답은 window.__AI_REPLY(req) 또는 기본 JSON.
   · 다른 기기 흉내: window.__fakeRemoteDelete(path) · window.__fakeRemoteSet(path, data). 돈 드는 호출 · 바깥 연결 없음. */
(function () {
  var KEY = "__fakedb";
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function save(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
  var DB = load();
  if (!DB) { DB = {}; Object.keys(window.__SEED || {}).forEach(function (p) { DB[p] = { data: window.__SEED[p], updated_at: new Date().toISOString() }; }); save(DB); }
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
  Q.prototype.select = function () { if (this.op === "update" || this.op === "upsert") this.ret = true; return this; };
  ["gt", "not", "filter", "or", "in", "order", "limit", "neq"].forEach(function (k) { Q.prototype[k] = function () { return this; }; });
  Q.prototype.eq = function (k, v) { this.f.push([k, v]); return this; };
  Q.prototype.range = function (a, b) { this.rng = [a, b]; return this; };
  Q.prototype.maybeSingle = function () { this.single = true; return this; };
  Q.prototype.upsert = function (row) { this.op = "upsert"; this.row = row; return this; };
  Q.prototype.delete = function () { this.op = "delete"; return this; };
  Q.prototype.update = function (d) { this.op = "update"; this.patch = d; return this; };
  Q.prototype.then = function (res, rej) { var me = this; return new Promise(function (r) { setTimeout(r, lat(me)); }).then(function () { return me.exec(); }).then(res, rej); };
  Q.prototype.exec = function () {
    if (this.t === "owners") return { data: { user_id: "u1" }, error: null };
    DB = load();
    var f = this.f, match = function (p) { return f.every(function (x) { var k = x[0], v = x[1], row = DB[p]; if (k === "path") return p === v; if (k === "coll") return coll(p) === v; var m = /^data->>(.+)$/.exec(k); if (m) return row && row.data && String(row.data[m[1]]) === String(v); return true; }); };
    if (this.op === "select") {
      var pf = f.filter(function (x) { return x[0] === "path"; })[0]; if (pf) LOG.push(["get", pf[1]]);
      var rows = Object.keys(DB).sort().filter(match).map(function (p) { return { path: p, data: DB[p].data, updated_at: DB[p].updated_at, id: p.slice(p.lastIndexOf("/") + 1) }; });
      if (this.single) return { data: rows[0] || null, error: null };
      if (this.rng) rows = rows.slice(this.rng[0], this.rng[1] + 1);
      return { data: rows, error: null };
    }
    if (this.op === "upsert") {
      var r = this.row; LOG.push(["upsert", r.path]);
      if (fail("upsert", r.path)) return { data: null, error: { message: "fake network down" } };
      DB[r.path] = { data: r.data, updated_at: new Date().toISOString() }; save(DB);
      if (r.coll === "ai" && r.data && r.data.status === "요청") aiAnswer(r.id, r.data);
      return { data: null, error: null };
    }
    if (this.op === "delete") {
      var ps = Object.keys(DB).filter(match); LOG.push(["delete", ps.join(",")]);
      if (ps.some(function (p) { return fail("delete", p); })) return { data: null, error: { message: "fake network down" } };
      ps.forEach(function (p) { delete DB[p]; }); save(DB); return { data: null, error: null };
    }
    if (this.op === "update") {
      var us = Object.keys(DB).filter(match), patch = this.patch;
      us.forEach(function (p) { DB[p].data = patch.data; DB[p].updated_at = new Date().toISOString(); }); save(DB);
      return { data: us.map(function (p) { return { path: p }; }), error: null };
    }
    return { data: null, error: null };
  };
  function channel() {
    var ch = { on: function (kind, spec, cb) { if (kind === "postgres_changes") subs.push(cb); return ch; }, subscribe: function (cb) { if (cb) setTimeout(function () { cb("SUBSCRIBED"); }, 0); return ch; } };
    return ch;
  }
  window.__fakeRemoteDelete = function (path) { DB = load(); delete DB[path]; save(DB); emit({ eventType: "DELETE", old: { path: path } }); };
  window.__fakeRemoteSet = function (path, data) { DB = load(); DB[path] = { data: data, updated_at: new Date().toISOString() }; save(DB); emit({ eventType: "UPDATE", new: { path: path, data: data, updated_at: DB[path].updated_at } }); };
  window.__fakeDocs = function () { return load(); };
  window.supabase = {
    createClient: function () {
      var ses = { user: { id: "u1", email: "test@example.com" }, access_token: "t" };
      return {
        auth: {
          onAuthStateChange: function (cb) { setTimeout(function () { cb("SIGNED_IN", ses); }, 0); return { data: { subscription: { unsubscribe: function () {} } } }; },
          getSession: function () { return Promise.resolve({ data: { session: ses } }); },
          getUser: function () { return Promise.resolve({ data: { user: ses.user } }); },
          signOut: function () { return Promise.resolve({}); }, signInWithPassword: function () { return Promise.resolve({ data: { session: ses } }); }
        },
        from: function (t) { return new Q(t); },
        channel: channel, removeChannel: function () {},
        storage: { from: function () { return { createSignedUrl: function () { return Promise.resolve({ data: null }); } }; } },
        functions: { invoke: function () { return Promise.reject(new Error("no functions in test")); } }
      };
    }
  };
})();
