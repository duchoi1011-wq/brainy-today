/* AI 선택: 전체 기본값과 앱별 선택을 같은 서버 문서로 공유한다. */
(function () {
  "use strict";
  if (window.BRAINY_ENGINE) return;
  var app = window.BRAINY_APP || {}, key = app.key || "app", state = null, pending = false;
  var GLOBAL = "config/engine-default", OWN = "config/engine-" + key, MODEL = "config/engine-model-" + key;
  var PROFILES = ["auto", "quick", "default", "complex"];
  function profile(v) { return PROFILES.indexOf(v) >= 0 ? v : "auto"; }
  function valid(v) { return v === "claude" || v === "gpt"; }
  function localURL() { var h = window.BRAINY_HOOK || {}; return h.local === true ? "/api/chat" : h.local; }
  function post(body) {
    return fetch(localURL(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("AI 설정을 받지 못했어요 (" + r.status + ")"); return r.json(); });
  }
  function normalize(g, a, m) { return { global: valid(g && g.engine) ? g.engine : "claude", app: valid(a && a.engine) ? a.engine : "inherit", profile: profile(m && m.profile) }; }
  function name(v) { return v === "gpt" ? "GPT" : "Claude"; }
  function effective(s) { return s.app === "inherit" ? s.global : s.app; }
  function changed() { window.dispatchEvent(new CustomEvent("brainy-engine-change", { detail: state })); }
  function read() {
    var work = localURL() ? post({ engineSettings: "get", appKey: key }) :
      window.claude.use("db").then(function (db) {
        if (!db || !window.BRAINY) throw new Error("로그인한 뒤 AI를 선택해 주세요");
        return Promise.all([window.BRAINY.fetch(GLOBAL), window.BRAINY.fetch(OWN), window.BRAINY.fetch(MODEL)]).then(function (x) { return normalize(x[0], x[1], x[2]); });
      });
    return work.then(function (s) { state = normalize({ engine: s.global }, { engine: s.app }, s); changed(); return state; });
  }
  function save(scope, value) {
    if (scope !== "global" && scope !== "app" && scope !== "model") return Promise.reject(new Error("설정 범위가 올바르지 않아요"));
    if (scope === "model" ? !PROFILES.includes(value) : (!valid(value) && !(scope === "app" && value === "inherit"))) return Promise.reject(new Error("AI 선택이 올바르지 않아요"));
    var work = localURL() ? post({ engineSettings: "put", appKey: key, scope: scope, engine: value }) :
      window.claude.use("db").then(function (db) {
        if (!db) throw new Error("로그인한 뒤 저장해 주세요");
        return db.doc(scope === "model" ? MODEL : scope === "global" ? GLOBAL : OWN).set(scope === "model" ? { profile: value } : { engine: value }).then(read);
      });
    return work.then(function (s) { state = normalize({ engine: s.global }, { engine: s.app }, s); changed(); return state; });
  }
  function resolve() { return read().then(effective); }
  function request() { return read().then(function (s) { return { engine: effective(s), profile: s.profile }; }); }
  function label() { return state ? name(effective(state)) : "AI 선택"; }
  function mount(host, scope) {
    if (!host || host.querySelector("[data-engine-open]")) return;
    var button = document.createElement("button");
    button.type = "button"; button.dataset.engineOpen = scope || "chat";
    button.setAttribute("aria-haspopup", "dialog");
    button.className = "be-open" + (scope ? " be-top" : "");
    var title = scope === "global" ? "전체 AI" : scope === "app" ? "이 앱의 AI" : "답할 AI";
    function paint() {
      var value = state && (scope === "global" ? name(state.global) : label());
      if (scope) {   // 「이 앱의 」·「전체 」는 320 대에서 숨김(.be-pre) — 이름표엔 전부 (2026-12-19)
        var pre = document.createElement("span"); pre.className = "be-pre"; pre.textContent = title.replace(/AI$/, "");
        button.textContent = ""; button.appendChild(pre); button.appendChild(document.createTextNode("AI" + (value ? " · " + value : "")));
      } else button.textContent = label();
      button.setAttribute("aria-label", title + (value ? " · " + value : "") + ", 선택 변경");
    }
    button.onclick = function () { open(scope); };
    host.appendChild(button);
    paint();
    window.addEventListener("brainy-engine-change", paint);
    if (!state) read().catch(function () {});
  }
  function open(scope) {
    var existing = document.getElementById("brainy-engine-dialog"); if (existing) return;
    var dialog = document.createElement("dialog"); dialog.id = "brainy-engine-dialog"; dialog.setAttribute("aria-labelledby", "be-title");
    var title = scope === "global" ? "전체 기본 AI" : scope === "app" ? "이 앱의 AI" : "답할 AI";
    dialog.innerHTML = '<form method="dialog"><header><b id="be-title">' + title + '</b><button aria-label="닫기">닫기</button></header></form>' +
      '<p>바꾸면 자동 저장되고 다음 요청부터 적용돼요. 전체 기본값은 따로 지정하지 않은 앱에 적용돼요. 모델을 직접 고르면 이 앱의 자동 설정에 앞서 적용돼요.</p>' +
      '<label>전체 기본값<select data-engine-scope="global"><option value="claude">Claude</option><option value="gpt">GPT</option></select></label>' +
      '<label>이 앱<select data-engine-scope="app"><option value="inherit">전체 기본값 따르기</option><option value="claude">Claude</option><option value="gpt">GPT</option></select></label>' +
      '<label>이 앱의 모델<select data-engine-scope="model"><option value="auto">자동 · 작업에 맞게</option><option value="quick">가볍게</option><option value="default">표준</option><option value="complex">깊게</option></select></label>' +
      '<p class="be-status" role="status">설정을 읽는 중…</p><button type="button" data-engine-retry hidden>다시 읽기</button>';
    if (scope) {
      dialog.querySelectorAll("select").forEach(function (control) {
        if (control.dataset.engineScope !== scope && !(scope === "app" && control.dataset.engineScope === "model")) control.closest("label").hidden = true;
      });
    }
    document.body.appendChild(dialog); dialog.addEventListener("close", function () { dialog.remove(); }); dialog.showModal();
    dialog.addEventListener("keydown", function(e) { if (e.key === "Escape") e.stopPropagation(); });
    dialog.addEventListener("cancel", function(e) { if (pending) e.preventDefault(); });
    var controls = dialog.querySelectorAll("select"), status = dialog.querySelector(".be-status");
    function lock(on) { controls.forEach(function (el) { el.disabled = on; }); dialog.querySelector("form button").disabled = pending; }
    function paint(s) { controls[0].value = s.global; controls[1].value = s.app; controls[2].value = s.profile;
      var models = effective(s) === "gpt"
        ? ["GPT-6.3 Astra · 낮음 (low)", "GPT-6.3 Astra · 보통 (medium)", "GPT-6.3 Astra · 높음 (high)"]
        : ["가볍게 · Haiku", "표준 · Sonnet", "깊게 · Opus"];
      models.forEach(function (label, i) { controls[2].options[i+1].text = label; });
      status.textContent = scope === "global" ? "전체 기본값은 " + name(s.global) + "예요" : "이 앱은 " + name(effective(s)) + "가 답해요"; }
    var retry = dialog.querySelector("[data-engine-retry]");
    function refresh() { lock(true); retry.hidden = true; read().then(function (s) { paint(s); lock(false); }, function (e) { status.textContent = e.message; retry.hidden = false; }); }
    retry.onclick = refresh; refresh();
    dialog.addEventListener("change", function (e) {
      var scope = e.target.dataset.engineScope; if (!scope || pending) return;
      pending = true; lock(true); status.textContent = "저장 중…";
      save(scope, e.target.value).then(function (s) { paint(s); status.textContent += " · 저장됨"; }, function (e) {
        status.textContent = "저장 상태를 확인하지 못했어요 — " + e.message; retry.hidden = false;
      }).finally(function () { pending = false; lock(false); });
    });
  }
  var style = document.createElement("style");
  style.textContent = '.be-open{min-height:44px;min-width:54px;border:1px solid var(--bc-line,#d3d5d8);border-radius:10px;background:transparent;color:inherit;padding:4px 8px;font:inherit;font-size:12px;cursor:pointer}.be-top{white-space:nowrap;background:var(--g-bg,var(--bc-bg,Canvas));color:var(--g-fg,var(--bc-fg,CanvasText));border-radius:999px;font-weight:700}#brainy-engine-dialog label[hidden]{display:none}#brainy-engine-dialog{width:min(380px,calc(100vw - 32px));box-sizing:border-box;padding:20px;border:1px solid #d3d5d8;border-radius:18px;background:var(--g-card,#fff);color:var(--g-fg,#202124);font:15px/1.5 system-ui;z-index:100000}#brainy-engine-dialog::backdrop{background:#0005}#brainy-engine-dialog header{display:flex;align-items:center;justify-content:space-between;gap:12px}#brainy-engine-dialog button,#brainy-engine-dialog select{min-height:44px;font:inherit;font-size:16px;border:1px solid #bbb;border-radius:8px;padding:7px;background:inherit;color:inherit}#brainy-engine-dialog label{display:grid;gap:6px;margin:16px 0}#brainy-engine-dialog p{font-size:13px;overflow-wrap:anywhere}@media (max-width:360px){.be-top .be-pre{display:none}}';
  document.head.appendChild(style);
  // Saved with the turns, including in past conversations. Never expose the Mac's provider session id.
  function room(turns) {
    for (var i = turns.length - 1; i >= 0; i--) {
      var id = turns[i] && turns[i].chatRoom;
      if (typeof id === "string" && /^[0-9a-f]{32}$/.test(id)) return id;
    }
    return Array.from(window.crypto.getRandomValues(new Uint8Array(16)), function (n) { return n.toString(16).padStart(2, "0"); }).join("");
  }
  window.BRAINY_ENGINE = { room: room, read: read, save: save, resolve: resolve, request: request, label: label, mount: mount, open: open };
})();
