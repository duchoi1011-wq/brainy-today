  /* ---------- ✍ 제안에 하고 싶은 말 (2026-12-28 동욱 「네모 칸을 클릭한 것뿐만 아니라 전반적으로 내가 넣고 할 수 있게」) ----------
     새 보내기 길은 없다 — 맥이 이미 읽는 글 꼴에 담는다(볼트 routines/cmd.md):
     · 아침: 「아침 계획 고침: …」 · 올린 뒤 「오늘 계획 이어서 …」 — 줄마다 적은 말 + 「전체: …」
     · 하루 · 주간 · 월간: 「📋 점검 답」(ansSend) · 결산 대기: 「🗳 결산 대기 답」(lgSend)
     · 오늘에 담기: 그 줄에 적은 말은 오늘 할 일의 「오늘 할 부분」에 들어간다(앱 안 · 맥 안 부름)
     쓰던 글은 이 기기(localStorage home.say)에만 남겨 탭을 옮기거나 새로 고쳐도 그대로. 아침 글은 그날만, 보내면 지운다. */
  var SAY_LS = "home.say", sayLast = "";
  S.say = {};   /* 줄 열쇠(태스크 이름 · 없으면 글) → { t: 적은 말, w: 그 줄 글 } */
  function sayKey(v) { return tkey(v); }
  function sayOf(k) { return String((S.say[k] && S.say[k].t) || "").trim(); }
  function sayLoad() {
    var d = lsGet(SAY_LS, null); if (!d || typeof d !== "object") return;
    if (d.d === TODAY) { S.say = d.say || {}; S.moDraft = d.mo || ""; }
    var old = new Date(NOW); old.setDate(old.getDate() - 40); old = ymd(old);
    Object.keys(d.ans || {}).forEach(function (k) { var m = /(\d{4}-\d\d-\d\d)/.exec(k), a = d.ans[k]; if ((!m || m[1] >= old) && a && a.sel) S.ans[k] = { sel: a.sel, all: a.all || "" }; });
    S.lgQ = d.lgQ || {}; S.lgAll = d.lgAll || "";
  }
  function saySave() {
    var ans = {}, lgQ = {}, say = {};
    Object.keys(S.ans).forEach(function (k) { if (ansPicked(k).length || String(S.ans[k].all || "").trim()) ans[k] = S.ans[k]; });
    Object.keys(S.lgQ).forEach(function (k) { if (String(S.lgQ[k] || "").trim()) lgQ[k] = S.lgQ[k]; });
    Object.keys(S.say).forEach(function (k) { if (sayOf(k)) say[k] = S.say[k]; });
    var v = { d: TODAY, say: say, mo: S.moDraft || "", ans: ans, lgQ: lgQ, lgAll: S.lgAll || "" }, s = JSON.stringify(v);
    if (s !== sayLast) { sayLast = s; lsPut(SAY_LS, v); }
  }
  function sayId(k) { return "say-" + encodeURIComponent(k); }
  function sayBox(k, what, ph) {
    return '<textarea id="' + esc(sayId(k)) + '" class="grow say-n" data-say="' + esc(k) + '" data-w="' + esc(what) + '" rows="1" maxlength="1000" aria-label="' + esc(what) + ' — 하고 싶은 말" placeholder="' + esc(ph || "✍ 이 줄에 하고 싶은 말") + '">' + esc((S.say[k] && S.say[k].t) || "") + "</textarea>";
  }
  function sayHint(to, tx) { return '<div class="say-hint"><span class="small muted">' + esc(tx) + '</span><button type="button" class="btn quiet" data-act="saygo" data-to="' + esc(to) + '">✍ 전체에 적기 ↓</button></div>'; }
  /* 오늘에 담을 때 — 적은 말을 「오늘 할 부분」 맨 앞에. 원래 글은 뒤에 남긴다 */
  function sayPart(x, k) { var t = sayOf(k); if (t) x.part = clip("✍ " + t + (x.part ? " — " + x.part : ""), 200); return x; }

  /* 아침 — 제안 줄 차례대로. 그사이 제안에서 빠진 줄에 적은 말도 버리지 않는다(그 줄 글과 함께 보냄) */
  function moSayList() {
    var M = dayMoRows(), mo = M.mo, seen = {}, L = []; if (!mo) return L;
    var put = function (r, n) { var k = r && sayKey(r.task || r.what); if (!k || seen[k]) return; seen[k] = 1; if (sayOf(k)) L.push({ k: k, h: n + "「" + clip(noT(String(r.what || r.task)), 70) + "」", t: sayOf(k) }); };
    M.rows.forEach(function (r, i) { put(r, (i + 1) + "번 "); });
    (mo.rows || []).forEach(function (r) { put(r, "처음 제안 "); });
    (mo.skipped || []).forEach(function (r) { put(r, "오늘 안 들어간 것 "); });
    Object.keys(S.say).forEach(function (k) { if (!seen[k] && S.say[k].m && sayOf(k)) L.push({ k: k, h: "지금 목록에 없는 줄 「" + clip(S.say[k].w || k, 70) + "」", t: sayOf(k) }); });
    return L;
  }
  function moSayText() {
    var L = moSayList(), all = String(S.moDraft || "").trim();
    if (!L.length) return all;
    return "줄마다 적은 말\n" + L.map(function (x) { return x.h + " — " + x.t; }).join("\n") + (all ? "\n전체: " + all : "");
  }
  function moSayN() { return moSayList().length + (String(S.moDraft || "").trim() ? 1 : 0); }
  function moSayClear(L, all) {   /* 보낸 글만 지운다 — 보내는 사이 고쳐 쓴 글은 남긴다 */
    L.forEach(function (x) { if (sayOf(x.k) === x.t) delete S.say[x.k]; });
    if (S.moDraft === all) S.moDraft = "";
  }
  function moSayLab(act) {
    var n = moSayN(), mo = S.morning || {};
    if (act === "mofollow") return "적은 말 보내기" + (n ? " (" + n + ")" : "");
    if (act === "mosend") return "적은 말대로 고쳐 올리기" + (n ? " (" + n + ")" : "");
    return "제안 전체 승인 · " + (n ? "적은 말 " + n + "개도 함께" : "응 — 이대로 진행") + (mo.calN ? " (데일리 노트 · 캘린더 " + mo.calN + ")" : " (데일리 노트에)");
  }
  function ansLab(scope) { var n = ansPicked(scope).length + (String(ansState(scope).all || "").trim() ? 1 : 0); return "고른 것 · 적은 말 보내기" + (n ? " (" + n + ")" : ""); }

  /* 결산 대기 — 줄마다 적은 것이 있으면 그 줄들에, 없으면 열린 줄 모두에 전체 말을 붙인다. 돈 줄(재정 src)은 맥 규칙이 전체 말을 안 받으므로 직접 적은 때만 */
  function lgMoney(it) { return /재정 src/.test(String(it.text || "")); }
  function lgPlan() {
    var open = ledgerOpen(), own = open.filter(function (it) { return String(S.lgQ[it.n] || "").trim(); });
    return { own: own.length, list: own.length ? own : String(S.lgAll || "").trim() ? open.filter(function (it) { return !lgMoney(it); }) : [] };
  }
  function lgAllLab() { var P = lgPlan(), all = String(S.lgAll || "").trim(); return !P.list.length ? "적은 말 한 번에 보내기" : P.own ? "말을 적은 " + P.own + "줄" + (all ? " + 전체 말" : "") + " 보내기" : "열린 " + P.list.length + "줄 모두에 이 말 보내기"; }
  function lgAllBox() {
    var on = S.mcp && cmdTriggerId() && !S.lgBusy && lgPlan().list.length, money = ledgerOpen().filter(lgMoney).length;
    return '<div class="say-all" id="say-lg"><label for="lg-all"><b>✍ 전체에 하고 싶은 말</b></label><textarea id="lg-all" class="grow" data-lgall="1" rows="2" placeholder="예: 급한 것만 남기고 나머지는 다음 주로">' + esc(S.lgAll || "") + "</textarea>" +
      '<p class="small muted">줄에 말을 적었으면 적은 줄들에만, 하나도 안 적었으면 열린 줄 모두에 붙여 보내요.' + (money ? " 돈 줄 " + money + "개는 전체 말로 정해지지 않아요 — 그 줄에서 골라 주세요." : "") + '</p><div class="row end"><button type="button" class="btn primary" data-act="lgsend"' + (on ? "" : " disabled") + ">" + (S.lgBusy ? "보내는 중…" : esc(lgAllLab())) + "</button></div>" +
      (S.lgMsg ? '<p class="small" role="status"' + (S.lgErr ? ' style="color:var(--warn)"' : "") + ">" + esc(S.lgMsg) + "</p>" : "") + "</div>";
  }

  /* 쓰는 동안은 다시 그리지 않고 단추 글만 바꾼다 */
  function sayInput(el) {
    var k = el.getAttribute("data-say");
    if (k) { S.say[k] = { t: el.value, w: el.getAttribute("data-w") || "", m: !!el.closest("#today-settle, .mopk-list") || !!(S.say[k] && S.say[k].m) }; grow(el); }
    ["mosend", "moyes", "mofollow"].forEach(function (a) { document.querySelectorAll('[data-act="' + a + '"]').forEach(function (b) { if (!S.moBusy) b.textContent = moSayLab(a); }); });
    document.querySelectorAll('[data-act="lgsend"]').forEach(function (b) { if (!S.lgBusy) { b.textContent = lgAllLab(); b.disabled = !(S.mcp && cmdTriggerId() && lgPlan().list.length); } });
    saySave();
  }
  function sayGo(id) {
    var el = document.getElementById(id); if (!el) return;
    var f = el.closest(".fold:not(.open)"), b = f && f.querySelector(".fhead"); if (b) b.click();
    el.scrollIntoView({ block: "center" }); try { el.focus({ preventScroll: true }); } catch (e) {}
  }
  sayLoad();
