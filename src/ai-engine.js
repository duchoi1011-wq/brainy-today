/* AI 선택: 전체 기본값과 앱별 선택을 같은 서버 문서로 공유한다. */
(function () {
  "use strict";
  if (window.BRAINY_ENGINE) return;
  var app = window.BRAINY_APP || {}, key = app.key || "app", state = null, pending = false;
  var GLOBAL = "config/engine-default", OWN = "config/engine-" + key;
  function valid(v) { return v === "claude" || v === "gpt"; }
  function localURL() { var h = window.BRAINY_HOOK || {}; return h.local === true ? "/api/chat" : h.local; }
  function post(body) {
    return fetch(localURL(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("AI 설정을 받지 못했어요 (" + r.status + ")"); return r.json(); });
  }
  function normalize(g, a) { return { global: valid(g && g.engine) ? g.engine : "claude", app: valid(a && a.engine) ? a.engine : "inherit" }; }
  function name(v) { return v === "gpt" ? "GPT" : "Claude"; }
  function effective(s) { return s.app === "inherit" ? s.global : s.app; }
  function changed() { window.dispatchEvent(new CustomEvent("brainy-engine-change", { detail: state })); }
  function read() {
    var work = localURL() ? post({ engineSettings: "get", appKey: key }) :
      window.claude.use("db").then(function (db) {
        if (!db || !window.BRAINY) throw new Error("로그인한 뒤 AI를 선택해 주세요");
        return Promise.all([window.BRAINY.fetch(GLOBAL), window.BRAINY.fetch(OWN)]).then(function (x) { return normalize(x[0], x[1]); });
      });
    return work.then(function (s) { state = normalize({ engine: s.global }, { engine: s.app }); changed(); return state; });
  }
  function save(scope, value) {
    if (scope !== "global" && scope !== "app") return Promise.reject(new Error("설정 범위가 올바르지 않아요"));
    if (!valid(value) && !(scope === "app" && value === "inherit")) return Promise.reject(new Error("AI 선택이 올바르지 않아요"));
    var work = localURL() ? post({ engineSettings: "put", appKey: key, scope: scope, engine: value }) :
      window.claude.use("db").then(function (db) {
        if (!db) throw new Error("로그인한 뒤 저장해 주세요");
        return db.doc(scope === "global" ? GLOBAL : OWN).set({ engine: value }).then(read);
      });
    return work.then(function (s) { state = normalize({ engine: s.global }, { engine: s.app }); changed(); return state; });
  }
  function resolve() { return read().then(effective); }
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
      button.textContent = scope ? title + (value ? " · " + value : "") : label();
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
      '<p>바꾸면 자동 저장되고 다음 요청부터 적용돼요. 전체 기본값은 따로 지정하지 않은 앱에 적용돼요. 진행 중인 답변과 지난 대화는 그대로예요.</p>' +
      '<label>전체 기본값<select data-engine-scope="global"><option value="claude">Claude</option><option value="gpt">GPT</option></select></label>' +
      '<label>이 앱<select data-engine-scope="app"><option value="inherit">전체 기본값 따르기</option><option value="claude">Claude</option><option value="gpt">GPT</option></select></label>' +
      '<p class="be-status" role="status">설정을 읽는 중…</p><button type="button" data-engine-retry hidden>다시 읽기</button>';
    if (scope) {
      dialog.querySelectorAll("select").forEach(function (control) {
        if (control.dataset.engineScope !== scope) control.closest("label").hidden = true;
      });
    }
    document.body.appendChild(dialog); dialog.addEventListener("close", function () { dialog.remove(); }); dialog.showModal();
    dialog.addEventListener("keydown", function(e) { if (e.key === "Escape") e.stopPropagation(); });
    dialog.addEventListener("cancel", function(e) { if (pending) e.preventDefault(); });
    var controls = dialog.querySelectorAll("select"), status = dialog.querySelector(".be-status");
    function lock(on) { controls.forEach(function (el) { el.disabled = on; }); dialog.querySelector("form button").disabled = pending; }
    function paint(s) { controls[0].value = s.global; controls[1].value = s.app; status.textContent = scope === "global" ? "전체 기본값은 " + name(s.global) + "예요" : "이 앱은 " + name(effective(s)) + "가 답해요"; }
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
  style.textContent = '.be-open{min-height:44px;min-width:54px;border:1px solid var(--bc-line,#d3d5d8);border-radius:10px;background:transparent;color:inherit;padding:4px 8px;font:inherit;font-size:12px;cursor:pointer}.be-top{white-space:nowrap;background:var(--g-bg,var(--bc-bg,Canvas));color:var(--g-fg,var(--bc-fg,CanvasText));border-radius:999px;font-weight:700}#brainy-engine-dialog label[hidden]{display:none}#brainy-engine-dialog{width:min(380px,calc(100vw - 32px));box-sizing:border-box;padding:20px;border:1px solid #d3d5d8;border-radius:18px;background:var(--g-card,#fff);color:var(--g-fg,#202124);font:15px/1.5 system-ui;z-index:100000}#brainy-engine-dialog::backdrop{background:#0005}#brainy-engine-dialog header{display:flex;align-items:center;justify-content:space-between;gap:12px}#brainy-engine-dialog button,#brainy-engine-dialog select{min-height:44px;font:inherit;font-size:16px;border:1px solid #bbb;border-radius:8px;padding:7px;background:inherit;color:inherit}#brainy-engine-dialog label{display:grid;gap:6px;margin:16px 0}#brainy-engine-dialog p{font-size:13px;overflow-wrap:anywhere}';
  document.head.appendChild(style);
  window.BRAINY_ENGINE = { read: read, save: save, resolve: resolve, label: label, mount: mount, open: open };
})();
