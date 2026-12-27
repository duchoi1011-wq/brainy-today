  /* 🔢 바로 세기 — 홈 「운동」 칸 맨 위 (2026-12-27 동욱 「기록에서 운동 쓰기나 몸칸에서 운동 쓰기 진행을 할 때 그 운동 자세에서 가져와가지고 진행 … 기존에 하고 있던 루틴들을 바로 가져와서
     루틴 즐겨찾기도 만들고 … 오늘 할 루틴을 바꾸고 또는 그 바꾼 루틴도 즐겨찾기로 … 브레인 홈에서도 진행을 할 수 있게」).
     기록 탭 「운동 쓰기」 · 몸 탭 「운동 쓰기 →」 · 오늘 루틴의 운동 줄이 모두 이 칸(DETAIL.workout)으로 온다 — 앱을 옮기지 않고 센다.
     · 세션 = 운동 자세 「카운팅」과 같은 칸(이 기기 ps.go · 계산 src/wo-go.js WOGO) — 여기서 세던 것을 운동 자세 앱 카메라로 이어 세고, 반대도 된다.
     · 불러오기(목록을 바꿈): ★ 즐겨찾기 루틴 · 📋 오늘 계획 · ☀︎ 오늘 한 운동 · 🕘 최근 한 날 · 🗂 저장한 루틴. 더 넣기: 🏋 운동 자세 ★ 자세 · 운동 자세 목록 검색 · 홈 운동 이름.
       불러온 원본(저장한 루틴 · 오늘 계획)은 고치지 않는다 — 목록은 오늘 세는 사본이다. 원본을 바꾸는 곳은 「📋 오늘 계획으로」(그날 계획만) · 「★ 새 즐겨찾기로 저장」(새 이름 새 루틴만)뿐.
     · 기록 = 「세트 완료」 한 번에 한 세트 — 날짜 문서에 WOGO.applySet(번호표 sid · 운동 자세와 같은 길: notes.workout · items.workout · 연결 습관 카운트 psRt · psGo).
       담기 · 고르기 · 숫자 누르기는 기록 0. 저장 중 끊겨 다시 눌러도 같은 번호표라 한 번만.
     · 🔁 카운팅 습관 루틴(목표 수가 있는 내 루틴 — 예: 하루 10개 직접 훈련)도 여기서 크게 센다(☆ 즐겨찾기 = marks/woplans.rtFav). 누른 수는 모아서 rtCount 로 그날 routineCount 에.
     · 운동 자세 목록 · ★ 자세는 「🏋 운동 자세에서」를 열 때만 읽는다(ps.pref/main 은 그때마다, ps.data/main 은 이름만 뽑아 이 기기 home.psnames 에 하루 한 번) — 앱 규칙 30. */
  var WC_PS = "home.psnames";
  S.wcPose = { st: "", fav: [], list: [] }; S.wcSrc = ""; S.wcOpen = ""; S.wcBusy = false; S.wcMsg = null; S.wcAsk = ""; S.wcHabit = ""; S.wcHQ = 0; S.wcQ = "";
  var WC = WOGO.norm(lsGet(WOGO.KEY, null), TODAY);
  function wcSave() { lsPut(WOGO.KEY, WC); }
  /* 같은 기기 다른 창(운동 자세 앱)에서 세션을 바꾸면 따라간다 */
  window.addEventListener("storage", function (ev) { if (ev.key !== WOGO.KEY) return; WC = WOGO.norm(lsGet(WOGO.KEY, null), TODAY); softRender(); });
  function wcKey(ex, form) { var k = WOPLAN.clean(ex + (form ? " · " + form : "")); return woName(k); }   /* 운동 자세 rowKey 와 같은 이름 — 자세를 고르면 「운동 · 자세」 */
  function wcMake(key, o) { return WOGO.item(uid(), woName(WOPLAN.clean(key)), o); }
  function wcSum(it) { return it.sets + "세트 × " + (it.reps ? it.reps + "회" : "자유") + (it.kg ? " · " + kgStr(it.kg) + "kg" : ""); }
  function wcSetTxt(kg, rep) { return (kg ? kgStr(kg) + "kg × " : "맨몸 × ") + rep + "회"; }
  function wcCanWrite() { return !!S.db && !S.readOnly && S.checksLive && rtLive(); }
  function wcWhy() { return !S.db ? "로그인해야 기록돼요 — 세기는 이 기기에 남아요" : S.readOnly ? "이 계정으로는 저장할 수 없어요" : !rtLive() ? "날짜가 바뀌었어요 — 새로고침한 뒤 세 주세요" : "오늘 기록을 아직 못 읽었어요 — 잠시 뒤 다시 눌러 주세요"; }
  /* 연결된 습관 루틴 — 운동 자세와 같은 짝(운동 이름 = 루틴의 「운동 앱 연결」) */
  function wcHabitOf(it) { var n = it.ex || it.key; return RTN.matchPose(S.rt, n)[0] || RTN.matchPose(S.rt, it.key)[0] || null; }
  function wcRtFav() { return (S.wplKeep && S.wplKeep.rtFav) || []; }
  function wcHabits() { return S.rtReady ? S.rt.filter(function (r) { return !r.rec && !r.paused && r.goal > 0 && RTN.isDue(r, TODAY); }) : []; }

  /* ── 불러올 묶음 ── */
  function wcSources() {
    var out = [], p = WOPLAN.plan(curDay(TODAY).woPlan, woName), es = woEntries(curDay(TODAY).notes.workout), hist = woHist();
    var fromSets = function (L) {   /* 그날 세트 → 운동마다 한 줄(세트 수 · 마지막 무게 · 횟수) */
      var by = {}, order = [];
      L.forEach(function (e) { if (e.raw != null || !e.ex) return; if (!by[e.ex]) { by[e.ex] = []; order.push(e.ex); } by[e.ex].push(e); });
      return order.map(function (k) { var z = by[k][by[k].length - 1], lr = WOLOG.runOf(z) ? z.run[z.run.length - 1] : z; return { key: k, sets: by[k].length, reps: +lr.rep || 0, kg: +lr.kg || 0 }; });
    };
    WOPLAN.favFirst(S.wplList).forEach(function (r) {
      out.push({ k: "r:" + r.id, fav: !!r.fav, lab: (r.fav ? "★ " : "🗂 ") + r.name, n: r.items.length, name: r.name, src: r.id, saved: !r.fav,
        items: function () { return r.items.map(function (x) { return wcMake(x.ex, { sets: x.sets, reps: x.reps || 0, kg: x.kg != null ? x.kg : woKgOf(x.ex) }); }); } });
    });
    if (p) out.push({ k: "plan", lab: "📋 오늘 계획" + (p.name ? " · " + p.name : ""), n: p.items.length, name: p.name || "오늘 계획", src: p.src || "",
      items: function () { return p.items.map(function (x) { return wcMake(x.ex, { sets: x.sets, reps: x.reps || hist.rep[x.ex] || 0, kg: x.kg != null ? x.kg : woKgOf(x.ex) }); }); } });
    var td = fromSets(es);
    if (td.length) out.push({ k: "today", lab: "☀︎ 오늘 한 운동", n: td.length, name: "오늘 한 운동", items: function () { return td.map(function (x) { return wcMake(x.key, x); }); } });
    Object.keys(S.checks).filter(function (d) { return d < TODAY; }).sort().reverse().some(function (d) {
      var L = fromSets(WOLOG.entries((S.checks[d].notes || {}).workout)); if (!L.length) return false;
      out.push({ k: "d:" + d, lab: "🕘 " + md(d) + " 한 운동", n: L.length, name: md(d) + " 한 운동", recent: true, title: L.map(function (x) { return x.key; }).join(" · "), items: function () { return L.map(function (x) { return wcMake(x.key, x); }); } });
      return out.filter(function (x) { return x.recent; }).length >= 3;
    });
    return out;
  }
  function wcUse(k) {
    var s = wcSources().filter(function (x) { return x.k === k; })[0]; if (!s) return;
    if (WC.run && WC.run.phase !== "end" && WC.run.hist.length && S.wcAsk !== "use:" + k) { S.wcAsk = "use:" + k; S.wcMsg = { t: "세는 중이에요 — 한 번 더 누르면 「" + s.name + "」로 바꿔요 (끝낸 세트 기록은 그대로)" }; render(); return; }
    var back = JSON.stringify(WC), it = s.items().slice(0, WOPLAN.MAX_ITEMS);
    WC.items = it; WC.name = s.name; WC.src = s.src || ""; WC.run = null; WC.view = ""; WC.date = TODAY; S.wcSrc = ""; S.wcOpen = ""; S.wcAsk = ""; wcSave();
    S.wcMsg = { t: "「" + s.name + "」 " + it.length + "개를 오늘 세기 목록에 담았어요 — 원본은 그대로예요. 기록은 「세트 완료」 때만", undo: back }; render();
  }
  function wcAdd(L) {
    var n = 0, dup = 0;
    L.forEach(function (x) { if (WC.items.length >= WOPLAN.MAX_ITEMS) return; if (WC.items.some(function (y) { return y.key === x.key; })) { dup++; return; } WC.items.push(x); n++; });
    if (!WC.run) WC.date = TODAY;
    wcSave();
    S.wcMsg = { t: n ? n + "개 넣었어요" + (dup ? " · 이미 있는 " + dup + "개는 뺐어요" : "") + " — 오늘 목록만 바뀌어요" : dup ? "이미 목록에 있어요" : "목록은 " + WOPLAN.MAX_ITEMS + "개까지예요", bad: !n }; render();
  }

  /* ── 운동 자세 ★ 자세 · 목록 ──
     ★ 자세(ps.pref/main · 1~2KB)는 바로 세기 칸이 처음 그려질 때 한 번 읽는다 — 앱을 옮기지 않고 첫 화면에서 바로 고르게(2026-12-27 동욱 「운동자세와 연동되서 바로가져오기」).
     운동 목록(ps.data/main — 크다)은 찾기 칸에 글을 쓸 때만 읽고, 이름만 뽑아 이 기기 home.psnames 에 하루 한 번(앱 규칙 30). */
  function wcPoseShape(pref, list) {
    var hid = Array.isArray(pref.hidden) ? pref.hidden : [], shown = list ? list.filter(function (e) { return hid.indexOf("e:" + e.n) < 0; }).map(function (e) { return { n: e.n, p: e.p, f: e.f.filter(function (f) { return hid.indexOf("f:" + e.n + "|" + f) < 0; }) }; }) : null;
    var has = null; if (shown) { has = {}; shown.forEach(function (e) { e.f.forEach(function (f) { has[e.n + "|" + f] = 1; }); }); }
    var fav = (Array.isArray(pref.ffav) ? pref.ffav : []).slice().reverse().filter(function (k) { return typeof k === "string" && k.indexOf("📚|") !== 0 && k.indexOf("|") > 0 && hid.indexOf("f:" + k) < 0 && (!has || has[k]); })
      .map(function (k) { var i = k.indexOf("|"); return { ex: k.slice(0, i), form: k.slice(i + 1) }; });
    return { fav: fav, list: shown };
  }
  function wcPoseLoad(force, needList) {
    var P = S.wcPose; if (P.st === "load" || (needList && P.lst === "load")) { if (needList) P.qWait = 1; return; }   /* ★ 자세를 읽는 중에 찾기를 시작하면 끝난 뒤 목록도 */
    if (!window.BRAINY || !window.BRAINY.fetch) { S.wcPose = { st: "err", fav: [], list: [], lst: "err", pref: null }; render(); return; }
    var c = lsGet(WC_PS, null), fresh = !force && c && c.d === TODAY && Array.isArray(c.list), wantList = needList || P.lst === "ok";
    P.st = "load"; if (wantList) P.lst = fresh ? "ok" : "load"; softRender();
    Promise.all([window.BRAINY.fetch("ps.pref/main"), wantList && !fresh ? window.BRAINY.fetch("ps.data/main") : null]).then(function (a) {
      var pref = a[0] || {}, list = !wantList ? null : fresh ? c.list : ((a[1] && Array.isArray(a[1].ex)) ? a[1].ex : []).map(function (e) {
        return { n: String(e.name || ""), p: String(e.part || ""), f: (Array.isArray(e.forms) ? e.forms : []).map(function (f) { return String((f && f["이름"]) || ""); }).filter(Boolean) };
      }).filter(function (e) { return e.n; });
      if (wantList && !fresh) lsPut(WC_PS, { d: TODAY, list: list });
      var sh = wcPoseShape(pref, list);
      var again = P.qWait && !wantList;
      S.wcPose = { st: "ok", fav: sh.fav, list: sh.list || (P.lst === "ok" ? P.list : []), lst: wantList ? "ok" : P.lst === "ok" ? "ok" : "", pref: pref, at: Date.now() }; softRender();   /* 세트 수 칸에 쓰는 중이면 끝난 뒤에 */
      if (again) wcPoseLoad(false, true);
    }, function () { S.wcPose = { st: "err", fav: S.wcPose.fav || [], list: S.wcPose.list || [], lst: wantList ? "err" : S.wcPose.lst, pref: S.wcPose.pref || null }; softRender(); });
  }
  function wcPoseItem(ex, form) { var k = wcKey(ex, form); return wcMake(k, { ex: ex, form: form, sets: WOPLAN.DEF_SETS, reps: 0, kg: woKgOf(k) }); }

  /* ── 세기 ── */
  function wcDone() {
    var r = WC.run, it = r && WOGO.itemOf(WC, r.cur); if (!it || r.phase !== "count" || S.wcBusy) return;
    var P = r.pend && r.pend.id === it.id ? r.pend : { sid: "g" + uid(), id: it.id, key: it.key, rep: Math.round(r.count), kg: it.kg, form: it.form, cam: [], at: new Date().toISOString() };
    if (!(P.rep >= 1 && P.rep <= 999)) { S.wcMsg = { t: "1회 이상 세고 눌러 주세요", bad: true }; render(); return; }
    if (!wcCanWrite()) { S.wcMsg = { t: wcWhy(), bad: true }; render(); return; }
    var rt = wcHabitOf(it), res = null;
    r.pend = P; wcSave(); S.wcBusy = true; S.wcMsg = null;
    var p = saveDay(function (b) { res = WOGO.applySet(b, { ex: P.key, kg: P.kg, rep: P.rep, sid: P.sid }, rt, new Date().toISOString()); }, true, TODAY);
    if (!p) { S.wcBusy = false; S.wcMsg = { t: wcWhy(), bad: true }; render(); return; }
    render();
    p.then(function () {
      S.wcBusy = false;
      if (WC.run && WC.run.pend && WC.run.pend.sid === P.sid) WOGO.markDone(WC, P, TODAY, Date.now());
      wcSave();
      if (woKgOf(P.key) !== P.kg) woMarksSave(function (m) { m.kg[P.key] = P.kg; if (m.ex.indexOf(P.key) < 0 && woAll().indexOf(P.key) < 0) m.ex.push(P.key); });
      var h = res && res.rt;
      S.wcMsg = { t: P.key + " " + WOGO.doneOf(WC, P.id).length + "세트 — " + wcSetTxt(P.kg, P.rep) + (res && res.dup ? " · 이미 들어가 있던 세트예요" : " · 오늘 운동 기록에 넣었어요") + (h ? " · 습관 「" + h.rtTitle + "」 " + h.count + (h.goal ? "/" + h.goal : "") + h.unit : "") };
      render();
    }, function () { S.wcBusy = false; wcSave(); S.wcMsg = { t: "세트를 저장하지 못했어요 — 「다시 저장」을 눌러도 한 번만 들어가요", bad: true }; render(); });
  }
  /* 저장이 끝났는지 모르는 세트 버리기 — 그 번호표 세트만 오늘 기록에서 내리고(있으면) 다시 세는 화면으로 */
  function wcDropPend() {
    var r = WC.run, P = r && r.pend; if (!P) return;
    if (S.wcAsk !== "pend") { S.wcAsk = "pend"; S.wcMsg = { t: "한 번 더 누르면 저장 못 한 " + P.key + " " + P.rep + "회 세트를 버려요" }; render(); return; }
    S.wcAsk = "";
    if (WOGO.drop(curDay(TODAY), "", P.key, { sid: P.sid }, S.rt) && wcCanWrite()) saveDay(function (b) { WOGO.drop(b, new Date().toISOString(), P.key, { sid: P.sid }, S.rt); }, true, TODAY);
    r.count = P.rep; r.pend = null; wcSave(); S.wcMsg = { t: "버렸어요 — 기록에 안 들어가요" }; render();
  }
  /* 방금 세트 취소 — 그 번호표 세트 · 그 세트로 올린 습관 카운트 · 번호표를 내린다. 번호표로 못 찾으면 아무것도 안 뺀다 */
  function wcUndo() {
    var r = WC.run, h = r && r.hist[r.hist.length - 1]; if (!h || S.wcBusy) return;
    if (h.day && h.day !== TODAY) { S.wcMsg = { t: "이 세트는 " + h.day + " 기록에 들어가 있어요 — 오늘 기록에서는 빼지 않았어요", bad: true }; render(); return; }
    if (!wcCanWrite()) { S.wcMsg = { t: wcWhy(), bad: true }; render(); return; }
    if (S.wcAsk !== "undo") { S.wcAsk = "undo"; S.wcMsg = { t: "한 번 더 누르면 방금 세트(" + h.key + " " + wcSetTxt(h.kg, h.rep) + ")를 오늘 기록과 연결 습관 카운트에서 빼요" }; render(); return; }
    S.wcAsk = "";
    if (!WOGO.drop(curDay(TODAY), "", h.key, { sid: h.sid }, S.rt)) { S.wcMsg = { t: "오늘 기록에서 그 세트를 찾지 못했어요 — 이미 빠졌어요. 다른 세트는 빼지 않았어요", bad: true }; render(); return; }
    var msg = "";
    S.wcBusy = true;
    var p = saveDay(function (b) { var x = WOGO.drop(b, new Date().toISOString(), h.key, { sid: h.sid }, S.rt); msg = x ? x.rtMsg : ""; }, true, TODAY);
    if (!p) { S.wcBusy = false; render(); return; }
    p.then(function () { S.wcBusy = false; WOGO.unmark(WC, h); wcSave(); S.wcMsg = { t: "방금 세트를 뺐어요" + msg + " — " + h.rep + "회로 다시 셀 수 있어요" }; render(); },
      function () { S.wcBusy = false; S.wcMsg = { t: "세트를 빼지 못했어요 — 연결을 확인해 주세요", bad: true }; render(); });
  }
  function wcPaint() {   /* 숫자만 바로 — 빨리 눌러도 칸 전체를 다시 그리지 않는다 */
    var r = WC.run, it = r && WOGO.itemOf(WC, r.cur), big = document.getElementById("wc-n"); if (!it || !big) { render(); return; }
    big.textContent = r.count;
    var bb = big.closest(".wc-big"); if (bb) bb.setAttribute("aria-label", "지금 " + r.count + "회 — 눌러서 1 더하기");
    var done = document.getElementById("wc-done"); if (done) { done.disabled = !r.count || S.wcBusy; done.textContent = "✓ 세트 완료 · " + r.count + "회"; }
    var dec = document.querySelector('[data-act="wcdec"]'); if (dec) dec.disabled = !r.count;
    var hint = document.getElementById("wc-hint"); if (hint) hint.innerHTML = wcHint(it, r.count);
    document.querySelectorAll('[data-act="wccnt"]').forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-v") === r.count)); });
  }
  function wcHint(it, n) { return it.reps ? (n >= it.reps ? '<b class="ok-t">목표 ' + it.reps + "회 닿았어요</b> — 더 해도 돼요. 끝나면 「세트 완료」" : "목표까지 " + (it.reps - n) + "회 · 숫자를 누르면 +1") : "자유 카운트 — 숫자를 누르면 +1"; }
  function wcTime(s) { var a = Math.abs(s); return (s < 0 ? "+" : "") + Math.floor(a / 60) + ":" + (a % 60 < 10 ? "0" : "") + (a % 60); }
  setInterval(function () {
    var r = WC.run, el = document.getElementById("wc-left"); if (!r || r.phase !== "rest" || !el) return;
    var s = Math.ceil((r.restEnd - Date.now()) / 1000); el.textContent = wcTime(s);
    if (s <= 0) { var w = el.closest(".wc-rest"); if (w) w.classList.add("over"); if (!r.rang) { r.rang = 1; wcSave(); try { if (navigator.vibrate) navigator.vibrate(300); } catch (e) {} } }
  }, 500);
  /* 습관 카운팅 — 누른 수를 모았다가 그 루틴 저장이 비면 한 번에 더한다(빨리 눌러도 빠지지 않게) */
  function wcHabitFlush() {
    var id = S.wcHabit, n = S.wcHQ; if (!id || !n) return;
    if (S.rtPend[id]) { setTimeout(wcHabitFlush, 300); return; }
    S.wcHQ = 0;
    if (!w0()) { S.wcMsg = { t: "누른 " + n + "번은 저장하지 못했어요 — " + wcWhy(), bad: true }; render(); return; }   /* 조용히 버리지 않게 */
    rtCount(id, n);
  }

  /* ── 화면 ── */
  /* 세트 수 칸 — − 숫자(직접 입력) ＋ · 누르면 바로 바뀐다(연필 없이). 시작 뒤에도 같은 칸 — 끝낸 세트보다 적게는 못 줄임 */
  function wcSetsHtml(it, lab) {
    var id = esc(it.id), K = esc(it.key), lo = Math.max(1, WOGO.doneOf(WC, it.id).length);
    return '<span class="wc-sets" role="group" aria-label="' + K + ' 목표 세트">' + (lab ? '<span class="small muted">' + lab + "</span>" : "") +
      '<button class="wo-pm" data-act="wced" data-v="sets" data-n="-1" data-id="' + id + '"' + (it.sets > lo ? "" : " disabled") + ' aria-label="' + K + ' 세트 하나 빼기">−</button>' +
      '<input class="wc-sn num" type="number" inputmode="numeric" min="' + lo + '" max="' + WOGO.MAX_SETS + '" value="' + it.sets + '" data-wcsets="' + id + '" aria-label="' + K + ' 목표 세트 수 — 숫자로 바로 쓰기">' +
      '<span class="small muted">세트</span>' +
      '<button class="wo-pm" data-act="wced" data-v="sets" data-n="1" data-id="' + id + '"' + (it.sets < WOGO.MAX_SETS ? "" : " disabled") + ' aria-label="' + K + ' 세트 하나 더하기">＋</button></span>';
  }
  function wcRowSub(it) { var d = WOGO.doneOf(WC, it.id).length; return wcSum(it) + (WC.run ? " · " + d + "/" + it.sets + "세트 끝냄" + (d >= it.sets ? " ✓" : "") : ""); }
  function wcRowHtml(it, i, n) {
    var open = S.wcOpen === it.id, id = esc(it.id), K = esc(it.key), cur = WC.run && WC.run.phase !== "end" && WC.run.cur === it.id;
    var h = '<li class="wpl-er wc-row' + (cur ? " cur" : "") + '"><span class="wpl-en"><span class="num">' + (i + 1) + ".</span> " + K + ' <small class="muted" data-wcsub="' + id + '">' + esc(wcRowSub(it)) + "</small></span>" +
      wcSetsHtml(it, "") +
      '<span class="wpl-mv"><button class="wo-pm" data-act="wced" data-v="up" data-id="' + id + '"' + (i ? "" : " disabled") + ' aria-label="' + K + ' 앞으로">↑</button><button class="wo-pm" data-act="wced" data-v="down" data-id="' + id + '"' + (i < n - 1 ? "" : " disabled") + ' aria-label="' + K + ' 뒤로">↓</button>' +
      '<button class="wo-pm wc-ped' + (open ? " on" : "") + '" data-act="wcopen" data-id="' + id + '" aria-expanded="' + open + '" aria-label="' + K + ' 목표 횟수 · 중량 고치기">회·kg</button><button class="wo-pm" data-act="wced" data-v="del" data-id="' + id + '" aria-label="' + K + ' 오늘 목록에서 빼기">✕</button></span>';
    if (open) {
      var chip = function (op, v, on, lab) { return '<button class="chip" data-act="wced" data-v="' + op + '" data-n="' + v + '" data-id="' + id + '" aria-pressed="' + on + '">' + lab + "</button>"; };
      h += '<div class="wc-ed">' +
        '<div class="wc-q" role="group" aria-label="' + K + ' 목표 횟수">' + chip("repsSet", 0, !it.reps, "자유") + WOLOG.repsFor(it.reps || undefined, woDaily().indexOf(it.key) >= 0).map(function (v) { return chip("repsSet", v, it.reps === v, v + "회"); }).join("") + "</div>" +
        '<span class="wpl-st"><span class="small muted">중량</span><button class="wo-pm" data-act="wced" data-v="kg" data-n="-1" data-id="' + id + '"' + (it.kg ? "" : " disabled") + ' aria-label="' + K + ' 1kg 빼기">−</button><output class="num">' + (it.kg ? kgStr(it.kg) + "kg" : "맨몸") + '</output><button class="wo-pm" data-act="wced" data-v="kg" data-n="1" data-id="' + id + '" aria-label="' + K + ' 1kg 더하기">＋</button></span></div>';
    }
    return h + "</li>";
  }
  function wcPoseBtn(ex, form, lab) { var k = wcKey(ex, form), on = WC.items.some(function (x) { return x.key === k; }); return '<button class="wo-b wc-pb" data-act="wcposeadd" data-ex="' + esc(ex) + '" data-form="' + esc(form) + '" aria-pressed="' + on + '">' + (on ? "✓ " : "＋ ") + esc(lab) + "</button>"; }
  /* 🏋 운동 자세에서 바로 가져오기 — 첫 화면에 늘 보인다(접지 않음): ★ 내 자세 · 목록 찾기 · (접은) 홈 운동 이름 · 직접 쓰기 */
  function wcPoseHtml() {
    var P = S.wcPose, h = '<div class="wc-pose" id="wc-pose" role="group" aria-label="운동 자세에서 바로 가져오기"><p class="wo-lbl">🏋 운동 자세에서 바로 가져오기 <span class="small muted">· 앱을 옮기지 않아요 — 누르면 오늘 목록에 더해요</span></p>';
    if (P.st === "err") h += '<p class="small muted" role="alert">운동 자세 ★ 자세 · 목록을 읽지 못했어요. <button class="btn" data-act="wcposeload" data-v="1">다시 읽기</button></p>';
    else if (P.st !== "ok") h += '<p class="small muted" role="status">운동 자세 앱의 ★ 자세를 읽는 중이에요…</p>';
    else h += P.fav.length ? '<div class="wo-grid" aria-label="★ 내 자세">' + P.fav.map(function (x) { return wcPoseBtn(x.ex, x.form, "★ " + x.form + " · " + x.ex); }).join("") + "</div>" : '<p class="small muted">★ 한 자세가 없어요 — 아래에서 찾아 넣거나, 운동 자세 앱 자세 카드의 ☆ 로 모아요.</p>';
    var q = String(S.wcQ || "").trim().toLowerCase().replace(/\s+/g, "");
    h += '<input id="wc-q" data-wcq="1" type="search" aria-label="운동 자세 목록에서 찾기" placeholder="🔎 운동 자세 목록에서 찾기 (예: 런지 · 풀업 · 이두)" value="' + esc(S.wcQ || "") + '" autocomplete="off">';
    if (q) {
      if (P.lst === "load" || P.st === "load" || !P.lst) h += '<p class="small muted" role="status" id="wc-hits">운동 자세 목록을 읽는 중이에요…</p>';
      else if (P.lst === "err") h += '<p class="small muted" role="alert" id="wc-hits">목록을 읽지 못했어요. <button class="btn" data-act="wcposeload" data-v="1">다시 읽기</button></p>';
      else if (P.lst === "ok") {
        var hits = [], more = 0;
        P.list.forEach(function (e) {
          var en = e.n.toLowerCase().replace(/\s+/g, ""), ep = (e.p || "").toLowerCase();
          (e.f.length ? e.f : [""]).forEach(function (f) { var fn = f.toLowerCase().replace(/\s+/g, ""); if (en.indexOf(q) >= 0 || fn.indexOf(q) >= 0 || ep.indexOf(q) >= 0) { if (hits.length < 30) hits.push([e.n, f]); else more++; } });
        });
        h += hits.length ? '<div class="wo-grid" id="wc-hits">' + hits.map(function (x) { return wcPoseBtn(x[0], x[1], x[1] ? x[1] + " · " + x[0] : x[0]); }).join("") + "</div>" + (more ? '<p class="small muted">' + more + "개 더 있어요 — 더 좁혀 찾아 주세요</p>" : "") : '<p class="small muted" id="wc-hits">「' + esc(S.wcQ) + "」에 맞는 운동이 없어요 (" + P.list.length + "개 중) — 다른 말로 찾거나 아래 「직접 쓰기」로 넣어요.</p>";
      }
    }
    h += '<button class="chip" data-act="wcsrc" data-v="add" aria-expanded="' + (S.wcSrc === "add") + '">＋ 홈 운동 이름 · 직접 쓰기 ' + (S.wcSrc === "add" ? "▴" : "▾") + "</button>";
    if (S.wcSrc === "add") h += wcAddHtml();
    return h + "</div>";
  }
  /* 찾기 칸 — 처음 글을 쓸 때 운동 목록을 읽는다(하루 한 번 이 기기에) */
  function wcQInput(el) { S.wcQ = el.value; if (String(S.wcQ).trim() && S.wcPose.lst !== "ok" && S.wcPose.lst !== "load") wcPoseLoad(false, true); else render(); }
  function wcAddHtml() {
    var hist = woHist(), inL = function (k) { return WC.items.some(function (x) { return x.key === k; }); };
    return '<div class="wc-panel"><p class="wo-lbl">홈 운동 이름</p><div class="wo-grid">' + hist.order.map(function (x) { var on = inL(x); return '<button class="wo-b" data-act="wcaddex" data-v="' + esc(x) + '" aria-pressed="' + on + '">' + (on ? "✓ " : "＋ ") + esc(x) + "</button>"; }).join("") + "</div>" +
      '<div class="two" style="grid-template-columns:1fr auto">' + inp("f-wc-new", "목록에 없는 운동 이름", "", "text", true) + '<button class="btn" data-act="wcaddnew">넣기</button></div></div>';
  }
  function wcSrcHtml() {
    var S0 = wcSources(), H = wcHabits(), rf = wcRtFav(), favR = S0.filter(function (x) { return x.fav; }), other = S0.filter(function (x) { return !x.fav && !x.saved; }), saved = S0.filter(function (x) { return x.saved; });
    var chip = function (s) { return '<button class="chip wc-src' + (s.fav ? " fav" : "") + '" data-act="wcuse" data-v="' + esc(s.k) + '"' + (s.title ? ' title="' + esc(s.title) + '"' : "") + ">" + esc(s.lab) + ' <span class="num muted">' + s.n + "</span></button>"; };
    var hchip = function (r) { var c = RTN.countOf(curDay(TODAY).routineCount || {}, r.id); return '<button class="chip wc-src' + (rf.indexOf(r.id) >= 0 ? " fav" : "") + '" data-act="wchabit" data-v="' + esc(r.id) + '">' + (rf.indexOf(r.id) >= 0 ? "★ " : "🔁 ") + esc(r.title) + ' <span class="num muted">' + c + "/" + r.goal + "</span></button>"; };
    var Hf = H.filter(function (r) { return rf.indexOf(r.id) >= 0; }), Ho = H.filter(function (r) { return rf.indexOf(r.id) < 0; });
    /* 저장한 루틴은 접지 않고 바로(많으면 앞 6개 + 「더 보기」) — 2026-12-27 동욱 「바로가져오기」 */
    var SAV = 6, sv = S.wcSrc === "saved" ? saved : saved.slice(0, SAV);
    var h = '<p class="wo-lbl">📥 내 루틴 불러오기 <span class="small muted">· 원본은 그대로, 오늘 세는 목록만 바뀌어요</span></p>';
    if (favR.length || Hf.length) h += '<div class="wc-chips" role="group" aria-label="즐겨찾기">' + favR.map(chip).join("") + Hf.map(hchip).join("") + "</div>";
    h += '<div class="wc-chips" role="group" aria-label="불러올 목록">' + sv.map(chip).join("") + other.map(chip).join("") + Ho.map(hchip).join("") +
      (saved.length > SAV ? '<button class="chip" data-act="wcsrc" data-v="saved" aria-expanded="' + (S.wcSrc === "saved") + '">' + (S.wcSrc === "saved" ? "저장한 루틴 접기 ▴" : "🗂 저장한 루틴 " + (saved.length - SAV) + "개 더 ▾") + "</button>" : "") + "</div>";
    if (!S.wplReady) h += '<p class="small muted" role="status">' + (S.wplErr ? "저장한 루틴을 읽지 못했어요 — 새로고침해 주세요." : "저장한 루틴을 읽는 중이에요…") + "</p>";
    else if (!favR.length && !Hf.length) h += '<p class="small muted">저장한 루틴의 ☆ 를 누르면 여기 맨 앞에 떠요.</p>';
    return h + wcPoseHtml();
  }
  /* 합계 · 남은 세트 · 시작/이어 세기 단추 — 세트 수를 바꾸면 바로 다시 쓴다(wcPaintSets) */
  function wcTotTxt() {
    var L = WC.items, tot = L.reduce(function (a, x) { return a + x.sets; }, 0), src = S.wplList.filter(function (r) { return r.id === WC.src; })[0], same = src && WOPLAN.same(src.items, L.map(function (x) { return { ex: x.key, sets: x.sets }; }));
    return L.length + "개 운동 · " + tot + "세트" + (WC.run ? " · 남은 " + WOGO.left(WC) + "세트" : "") + (src ? (same ? " · 「" + src.name + "」 그대로" : " · 「" + src.name + "」에서 오늘만 바꿈") : "");
  }
  function wcGoTxt() {
    var L = WC.items, tot = L.reduce(function (a, x) { return a + x.sets; }, 0), lf = WOGO.left(WC);
    if (!WC.run) return "▶ 시작 · " + L.length + "개 운동 " + tot + "세트";
    if (WC.run.phase === "end") return lf ? "▶ 남은 " + lf + "세트 이어 세기" : "결과 보기";
    return "▶ 이어서 세기 · 남은 " + lf + "세트";
  }
  function wcGoBtn() { var a = !WC.run ? "wcstart" : WC.run.phase === "end" && WOGO.left(WC) ? "wcresume" : "wcback"; return '<button class="wo-b go wc-start" id="wc-go" data-act="' + a + '">' + esc(wcGoTxt()) + "</button>"; }
  /* 세트 수 칸에 숫자를 쓰는 동안 — 칸 전체를 다시 그리지 않고(초점 · 커서 유지) 합계 · 줄 요약 · 단추 글만 */
  function wcPaintSets(it) {
    var t = document.getElementById("wc-tot"); if (t) t.textContent = wcTotTxt();
    var g = document.getElementById("wc-go"); if (g) g.textContent = wcGoTxt();
    document.querySelectorAll("[data-wcsub]").forEach(function (el) { var x = WOGO.itemOf(WC, el.getAttribute("data-wcsub")); if (x) el.textContent = wcRowSub(x); });
    var rl = document.getElementById("wc-rleft"); if (rl) rl.textContent = WOGO.left(WC);
    if (it) document.querySelectorAll('[data-act="wced"][data-v="sets"]').forEach(function (b) { if (b.getAttribute("data-id") !== it.id) return; var up = +b.getAttribute("data-n") > 0; b.disabled = up ? it.sets >= WOGO.MAX_SETS : it.sets <= Math.max(1, WOGO.doneOf(WC, it.id).length); });
  }
  function wcSetsInput(el, commit) {
    var id = el.getAttribute("data-wcsets"), it = WOGO.itemOf(WC, id); if (!it) return;
    var raw = String(el.value || "").trim(), v = Math.round(+raw);
    if (!raw || !(v >= 1)) { if (commit) { el.value = it.sets; render(); } return; }   /* 지우는 중엔 그대로 두고, 다 쓰면(칸을 떠나면) 원래 수로 */
    var got = WOGO.setSets(WC, id, v); wcSave();
    if (commit) { if (got !== v) S.wcMsg = { t: got > v ? "끝낸 세트(" + WOGO.doneOf(WC, id).length + ")보다 적게는 못 줄여요 — " + got + "세트로 했어요" : "세트는 " + WOGO.MAX_SETS + "까지예요", bad: true }; render(); }
    else wcPaintSets(it);
  }
  document.addEventListener("input", function (ev) { var el = ev.target; if (el && el.getAttribute && el.getAttribute("data-wcsets") != null) wcSetsInput(el, false); });
  document.addEventListener("change", function (ev) { var el = ev.target; if (el && el.getAttribute && el.getAttribute("data-wcsets") != null) wcSetsInput(el, true); });
  document.addEventListener("keydown", function (ev) { var el = ev.target; if (ev.key === "Enter" && el && el.getAttribute && el.getAttribute("data-wcsets") != null) { ev.preventDefault(); el.blur(); } });
  function wcListHtml() {
    var L = WC.items; if (!L.length) return "";
    var src = S.wplList.filter(function (r) { return r.id === WC.src; })[0];
    var h = '<div class="wc-list"><div class="wpl-h"><b>오늘 세기 목록' + (WC.name ? " · " + esc(WC.name) : "") + '</b><span class="small muted" id="wc-tot">' + esc(wcTotTxt()) + "</span></div>";
    h += '<ol class="wpl-ed">' + L.map(function (x, i) { return wcRowHtml(x, i, L.length); }).join("") + "</ol>";
    h += wcGoBtn();
    var lok = wplListOk() ? "" : " disabled";
    h += '<button class="btn quiet wc-more" data-act="wcsaveopen" aria-expanded="' + !!S.wcSaveOpen + '">📋 오늘 계획으로 · ★ 즐겨찾기로 저장 · 비우기 ' + (S.wcSaveOpen ? "▴" : "▾") + "</button>";
    if (S.wcSaveOpen) h += '<div class="wc-panel">' +
      '<div class="wpl-acts"><button class="btn" data-act="wcplan"' + (wcCanWrite() ? "" : " disabled") + '>📋 오늘 계획으로 (오늘만)</button><button class="btn" data-act="wcclear">목록 비우기</button></div>' +
      '<p class="small muted">「오늘 계획으로」는 오늘 운동 계획만 이 구성으로 바꿔요. 저장한 루틴은 그대로예요.</p>' +
      '<div class="two" style="grid-template-columns:1fr auto">' + inp("f-wc-name", "새 즐겨찾기 이름 (예: 하체 B)", "", "text", true) + '<button class="btn primary" data-act="wcsavefav"' + lok + ">★ 새 즐겨찾기로 저장</button></div>" +
      '<p class="small muted">' + (src ? "「" + esc(src.name) + "」 원본은 바뀌지 않아요 — 새 이름으로 하나 더 생겨요." : "새 루틴으로 저장하고 ★ 를 붙여요.") + "</p></div>";
    return h + "</div>";
  }
  function wcRunHtml() {
    var r = WC.run, it = WOGO.itemOf(WC, r.cur) || (r.next && WOGO.itemOf(WC, r.next)), k = it ? WC.items.indexOf(it) : -1, dis = S.wcBusy ? " disabled" : "";
    var top = '<div class="wpl-h"><span class="small muted">' + (r.phase === "end" ? "세션 끝" : "운동 " + (k + 1) + "/" + WC.items.length) + ' · 남은 <span class="num" id="wc-rleft">' + WOGO.left(WC) + "</span>세트" + (WC.name ? " · " + esc(WC.name) : "") + '</span><button class="btn quiet" data-act="wclist">☰ 목록</button></div>';
    var stale = WC.date !== TODAY ? '<p class="small" role="alert">' + esc(WC.date) + "에 시작한 세션이에요 — 지금 완료하는 세트는 오늘(" + esc(TODAY) + ") 기록에 들어가요.</p>" : "";
    var undo = r.hist.length ? '<button class="btn' + (S.wcAsk === "undo" ? " danger" : "") + '" data-act="wcundo"' + dis + ">" + (S.wcAsk === "undo" ? "정말 취소" : "↶ 방금 세트 취소") + "</button>" : "";
    var pose = '<a class="btn" href="../pose/#go">◉ 운동 자세 앱 카메라로 이어 세기</a>';
    if (r.phase === "end") {
      var tot = WC.items.map(function (x) { return [x, WOGO.doneOf(WC, x.id)]; }).filter(function (z) { return z[1].length; });
      return top + '<h3 class="wc-name">수고했어요</h3><p class="small muted">이번 세션 ' + r.hist.length + "세트 · " + r.hist.reduce(function (a, x) { return a + x.rep; }, 0) + "회 — 오늘 운동 기록에 들어갔어요.</p>" +
        (tot.length ? '<ul class="wc-sum">' + tot.map(function (z) { return "<li><b>" + esc(z[0].key) + '</b> <span class="num">' + z[1].map(function (y) { return (y.kg ? kgStr(y.kg) + "kg×" : "") + y.rep; }).join(" · ") + "</span></li>"; }).join("") + "</ul>" : "") +
        (WOGO.left(WC) ? '<button class="wo-b go wc-start" data-act="wcresume">▶ 남은 ' + WOGO.left(WC) + "세트 이어 세기</button>" : "") +
        '<div class="wpl-acts"><button class="btn primary" data-act="wcclose">목록으로</button>' + undo + "</div>";
    }
    if (r.phase === "rest") {
      var last = r.hist[r.hist.length - 1], nx = r.next && WOGO.itemOf(WC, r.next), left = Math.ceil((r.restEnd - Date.now()) / 1000);
      var li = last && WOGO.itemOf(WC, last.id);
      return top + stale + (last ? '<p class="wc-ok">✓ ' + esc(last.key) + " " + WOGO.doneOf(WC, last.id).length + "세트 — " + esc(wcSetTxt(last.kg, last.rep)) + " · 기록했어요</p>" : "") +
        (li ? '<div class="wc-tg">' + wcSetsHtml(li, "이 운동 목표") + "</div>" : "") +
        '<div class="wc-rest' + (left <= 0 ? " over" : "") + '" role="timer" aria-live="off"><small>쉬는 시간</small><b class="num" id="wc-left">' + wcTime(left) + "</b></div>" +
        '<div class="wpl-acts wc-c"><button class="btn" data-act="wcrest" data-v="-15">−15초</button><span class="small muted num">' + WC.rest + '초</span><button class="btn" data-act="wcrest" data-v="15">＋15초</button></div>' +
        '<p class="small">' + (nx ? "다음: <b>" + esc(nx.key) + "</b> " + (WOGO.doneOf(WC, nx.id).length + 1) + "/" + nx.sets + "세트 · " + (nx.reps ? "목표 " + nx.reps + "회" : "자유 카운트") : "모든 세트를 끝냈어요 🎉") + "</p>" +
        (nx ? '<button class="wo-b go wc-start" data-act="wcnextset">다음 세트 ▶</button>' : '<div class="wpl-acts"><button class="btn primary" data-act="wcend">■ 끝내기</button>' + (last && WOGO.itemOf(WC, last.id) ? '<button class="btn" data-act="wcmore" data-v="' + esc(last.id) + '">＋ 한 세트 더</button>' : "") + "</div>") +
        '<div class="wpl-acts wc-c">' + undo + (nx ? '<button class="btn" data-act="wcend">■ 끝내기</button>' : "") + "</div>";
    }
    if (!it) return top + '<p class="small muted">셀 운동이 없어요.</p>';
    var d = WOGO.doneOf(WC, it.id).length, pend = r.pend && r.pend.id === it.id ? r.pend : null, hb = wcHabitOf(it);
    var h = top + stale + '<h3 class="wc-name">' + esc(it.key) + "</h3>" + '<p class="small"><b>' + (d + 1 > it.sets ? "목표 세트 끝 · " + (d + 1) + "세트째" : "세트 " + (d + 1) + "/" + it.sets) + "</b> · " + (it.reps ? "목표 " + it.reps + "회" : "자유 카운트") + (hb ? " · 🔁 " + esc(hb.title) : "") + "</p>" + '<div class="wc-tg">' + wcSetsHtml(it, "목표") + "</div>";
    if (pend) return h + '<div class="wc-pend" role="alert"><p class="small"><b>저장이 끝났는지 모르는 세트</b> — ' + esc(wcSetTxt(pend.kg, pend.rep)) + '. 다시 저장해도 한 번만 들어가요.</p><div class="wpl-acts"><button class="btn primary" data-act="wcdone"' + dis + '>↻ 다시 저장</button><button class="btn' + (S.wcAsk === "pend" ? " danger" : "") + '" data-act="wcdroppend"' + dis + ">" + (S.wcAsk === "pend" ? "정말 버리기" : "버리기") + "</button></div></div>";
    h += '<button type="button" class="wc-big" data-act="wcinc" aria-label="지금 ' + r.count + '회 — 눌러서 1 더하기"><b class="num" id="wc-n">' + r.count + "</b><small>" + (it.reps ? "/ " + it.reps + "회" : "회") + "</small></button>" +
      '<p class="small muted" id="wc-hint">' + wcHint(it, r.count) + "</p>" +
      '<div class="wc-pm"><button class="wo-b" data-act="wcdec"' + (r.count ? "" : " disabled") + ' aria-label="1 빼기">−1</button>' +
      '<span class="wo-step"><button class="wo-pm" data-act="wckg" data-v="-1"' + (it.kg ? "" : " disabled") + ' aria-label="중량 1kg 빼기">−</button><output class="wo-val">' + (it.kg ? kgStr(it.kg) + "kg" : "맨몸") + '</output><button class="wo-pm" data-act="wckg" data-v="1" aria-label="중량 1kg 더하기">＋</button></span>' +
      '<button class="wo-b" data-act="wcinc1" aria-label="1 더하기">＋1</button></div>' +
      '<button class="wo-b go wc-start" id="wc-done" data-act="wcdone"' + (!r.count || S.wcBusy ? " disabled" : "") + ">✓ 세트 완료 · " + r.count + "회</button>" +
      '<div class="wc-q" role="group" aria-label="횟수 바로 고르기 (지금 세는 숫자)">' + WOLOG.repsFor(it.reps || woHist().rep[it.key], woDaily().indexOf(it.key) >= 0).map(function (v) { return '<button class="chip" data-act="wccnt" data-v="' + v + '" aria-pressed="' + (r.count === v) + '">' + v + "</button>"; }).join("") + "</div>" +
      '<div class="wpl-acts wc-c"><button class="btn" data-act="wcskip">다음 운동 ›</button>' + undo + '<button class="btn" data-act="wcend">■ 끝내기</button></div>' +
      '<p class="small">' + pose + "</p>";
    if (!wcCanWrite()) h += '<p class="small muted" role="status">' + esc(wcWhy()) + "</p>";
    return h;
  }
  function wcHabitHtml() {
    var r = rtFind(S.wcHabit); if (!r || !(r.goal > 0)) { S.wcHabit = ""; return wcSrcHtml(); }
    var c = RTN.countOf(curDay(TODAY).routineCount || {}, r.id) + S.wcHQ, fav = wcRtFav().indexOf(r.id) >= 0, ok = w0() ? "" : " disabled";
    return '<div class="wpl-h"><b>🔁 ' + esc(r.title) + '</b><button class="btn quiet wpl-pen wpl-star' + (fav ? " on" : "") + '" data-act="wchfav" aria-pressed="' + fav + '"' + (wplListOk() ? "" : " disabled") + ' aria-label="' + esc(r.title) + ' 즐겨찾기">' + (fav ? "★" : "☆") + "</button></div>" +
      (r.what ? '<p class="small muted">' + esc(r.what) + "</p>" : "") +
      '<button type="button" class="wc-big" data-act="wchinc"' + ok + ' aria-label="지금 ' + c + (r.unit || "회") + ' — 눌러서 1 더하기"><b class="num" id="wc-hn">' + c + "</b><small>/ " + r.goal + esc(r.unit || "회") + "</small></button>" +
      '<p class="small muted">누를 때마다 오늘 「' + esc(r.title) + '」 카운트에 더해요 — 오늘 루틴 칸과 같은 숫자예요.</p>' +
      '<div class="wpl-acts"><button class="btn" data-act="wchdec"' + (ok || (c > 0 ? "" : " disabled")) + ">−1</button><button class=\"btn\" data-act=\"wchadd\" data-v=\"5\"" + ok + ">＋5</button><button class=\"btn primary\" data-act=\"wchclose\">닫기</button></div>" +
      (ok ? '<p class="small muted" role="status">' + esc(wcWhy()) + "</p>" : "");
  }
  function w0() { return wcCanWrite() && S.rtReady; }
  function wcNote() {
    var m = S.wcMsg; if (!m) return "";
    return '<div class="wpl-note wc-note' + (m.bad ? " bad" : "") + '" role="' + (m.bad ? "alert" : "status") + '"><span>' + esc(m.t) + "</span>" + (m.undo ? '<button class="btn quiet" data-act="wcundolist">되돌리기</button>' : "") + "</div>";
  }
  /* ★ 자세(작은 문서)는 칸이 실제로 보일 때 읽고, 5분 지나 다시 보이면 새로 — 운동 자세 앱에서 막 ★ 한 것도 뜨게 */
  function wcPoseAuto() {
    wcCard.chk = 0;
    var el = document.getElementById("wc-pose"), P = S.wcPose; if (!el || !el.getClientRects().length || P.st === "load") return;
    if (!P.st || (P.st === "ok" && Date.now() - (P.at || 0) > 300000)) wcPoseLoad(false, false);
  }
  function wcCard(d, w) {
    if (dayKey() !== TODAY) return '<section class="wpl wc" id="wo-count"><div class="wpl-h"><b>🔢 바로 세기</b><span class="small muted">오늘 기록에서만 세요 — 지난 날은 아래에서 고쳐요</span></div></section>';
    var running = WC.run && WC.view !== "list";
    if (!S.wcHabit && !running && !wcCard.chk) { wcCard.chk = 1; setTimeout(wcPoseAuto, 0); }
    var body = S.wcHabit ? wcHabitHtml() : running ? wcRunHtml() : wcSrcHtml() + wcListHtml();
    var head = S.wcHabit || running ? "" : '<div class="wpl-h"><b>🔢 바로 세기</b><span class="small muted">운동 자세 · 내 루틴을 불러와 여기서 세요 — 「세트 완료」 때만 기록돼요</span></div>';
    return '<section class="wpl wc" id="wo-count" aria-label="바로 세기">' + head + body + wcNote() + "</section>";
  }
  function wcAct(act, t) {
    var v = t.getAttribute("data-v") || "", id = t.getAttribute("data-id") || "", r = WC.run;
    if (act !== "wcundo" && act !== "wcdroppend" && act !== "wcuse") S.wcAsk = "";
    if (act !== "wcundolist" && !/^wc(inc|inc1|dec|cnt)$/.test(act)) S.wcMsg = null;
    if (act === "wcinc" || act === "wcinc1" || act === "wcdec") { if (!r || r.phase !== "count" || r.pend) return; r.count = Math.max(0, Math.min(999, r.count + (act === "wcdec" ? -1 : 1))); wcSave(); wcPaint(); return; }
    if (act === "wccnt") { if (!r || r.phase !== "count" || r.pend) return; r.count = Math.min(999, Math.max(0, +v)); wcSave(); wcPaint(); return; }
    if (act === "wckg") { var ik = r && WOGO.itemOf(WC, r.cur); if (ik) { ik.kg = WOGO.clampKg(ik.kg + +v); wcSave(); } }
    else if (act === "wcdone") { wcDone(); return; }
    else if (act === "wcdroppend") { wcDropPend(); return; }
    else if (act === "wcundo") { wcUndo(); return; }
    else if (act === "wcstart") { if (!WOGO.start(WC, TODAY, new Date().toISOString())) return; wcSave(); setTimeout(function () { var el = document.getElementById("wo-count"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" }); }, 0); }
    else if (act === "wcresume") { var rn = r && WOGO.next(WC, null); if (rn) { WOGO.move(r, rn); WC.view = ""; wcSave(); } }
    else if (act === "wcnextset") { if (r && r.next) WOGO.move(r, r.next); wcSave(); }
    else if (act === "wcmore") { if (r && WOGO.itemOf(WC, v)) { WOGO.move(r, v); wcSave(); } }
    else if (act === "wcskip") {
      if (!r || r.pend) return;
      var I = WC.items, k = I.indexOf(WOGO.itemOf(WC, r.cur)), nx = null;
      for (var j = 1; j < I.length; j++) { var x = I[(k + j) % I.length]; if (WOGO.doneOf(WC, x.id).length < x.sets) { nx = x.id; break; } }
      if (!nx && I.length > 1) nx = I[(k + 1) % I.length].id;
      if (!nx) { S.wcMsg = { t: "다음 운동이 없어요" }; render(); return; }
      var dropped = r.count; WOGO.move(r, nx); wcSave(); if (dropped) S.wcMsg = { t: "센 " + dropped + "회는 저장하지 않고 넘어갔어요" };
    }
    else if (act === "wcend") { if (r) { r.phase = "end"; r.count = 0; r.cam = []; wcSave(); } }
    else if (act === "wcclose") { WC.run = null; WC.view = ""; wcSave(); }
    else if (act === "wclist") { WC.view = "list"; wcSave(); }
    else if (act === "wcback") { WC.view = ""; wcSave(); }
    else if (act === "wcrest") { WC.rest = Math.min(WOGO.REST[1], Math.max(WOGO.REST[0], WC.rest + +v)); if (r && r.phase === "rest") { r.restEnd += +v * 1000; r.rang = 0; } wcSave(); }
    else if (act === "wcuse") { wcUse(v); return; }
    else if (act === "wcsrc") { S.wcSrc = S.wcSrc === v ? "" : v; }
    else if (act === "wcposeload") { wcPoseLoad(v === "1", !!String(S.wcQ || "").trim()); return; }
    else if (act === "wcposeadd") {
      var pe = t.getAttribute("data-ex") || "", pf = t.getAttribute("data-form") || "", pk = wcKey(pe, pf), had = WC.items.filter(function (y) { return y.key === pk; })[0];
      if (had && !WOGO.doneOf(WC, had.id).length && !(r && r.cur === had.id)) { WC.items = WC.items.filter(function (y) { return y !== had; }); wcSave(); S.wcMsg = { t: "「" + pk + "」를 오늘 목록에서 뺐어요" }; render(); return; }
      wcAdd([wcPoseItem(pe, pf)]); return;
    }
    else if (act === "wcaddex") { var hk = woName(v), hx = WC.items.filter(function (y) { return y.key === hk; })[0]; if (hx && !WOGO.doneOf(WC, hx.id).length && !(r && r.cur === hx.id)) { WC.items = WC.items.filter(function (y) { return y !== hx; }); wcSave(); } else if (!hx) { wcAdd([wcMake(hk, { sets: WOPLAN.DEF_SETS, reps: woHist().rep[hk] || 0, kg: woKgOf(hk) })]); return; } }
    else if (act === "wcaddnew") { var nn = woName(WOPLAN.clean(S.fd["f-wc-new"] || "")); if (!nn) return; delete S.fd["f-wc-new"]; wcAdd([wcMake(nn, { sets: WOPLAN.DEF_SETS, reps: 0, kg: woKgOf(nn) })]); return; }
    else if (act === "wcopen") { S.wcOpen = S.wcOpen === id ? "" : id; }
    else if (act === "wced") {
      var i = -1; WC.items.forEach(function (x, q) { if (x.id === id) i = q; }); if (i < 0) return;
      var it = WC.items[i], n = +t.getAttribute("data-n");
      if (v === "up" || v === "down") { var jj = i + (v === "up" ? -1 : 1); if (jj >= 0 && jj < WC.items.length) { WC.items[i] = WC.items[jj]; WC.items[jj] = it; } }
      else if (v === "del") {
        var back = JSON.stringify(WC); WC.items.splice(i, 1);
        if (r && r.cur === id) { var nx2 = WOGO.next(WC, null); if (nx2) WOGO.move(r, nx2); else WC.run = null; }
        wcSave(); S.wcMsg = { t: "「" + it.key + "」를 오늘 목록에서 뺐어요 (원본 루틴 · 기록은 그대로)", undo: back }; render(); return;
      }
      else if (v === "sets") WOGO.setSets(WC, id, it.sets + n);
      else if (v === "repsSet") it.reps = WOGO.clampReps(n);
      else if (v === "kg") it.kg = WOGO.clampKg(it.kg + n);
      wcSave();
    }
    else if (act === "wcundolist") { var m = S.wcMsg; S.wcMsg = null; if (m && m.undo) { WC = WOGO.norm(JSON.parse(m.undo), TODAY); wcSave(); } }
    else if (act === "wcclear") { var back2 = JSON.stringify(WC); WC = WOGO.blank(TODAY); wcSave(); S.wcMsg = { t: "오늘 세기 목록을 비웠어요 (기록은 그대로)", undo: back2 }; }
    else if (act === "wcsaveopen") { S.wcSaveOpen = !S.wcSaveOpen; }
    else if (act === "wcplan") {   /* 오늘 계획만 이 구성으로 — 저장한 루틴은 그대로 */
      if (!wcCanWrite() || !WC.items.length) return;
      var p0 = wplPlan(TODAY), its = WOPLAN.items(WC.items.map(function (x) { return { ex: x.key, sets: x.sets, reps: x.reps, kg: x.kg }; }));
      S.wplUndo = { kind: "plan", day: TODAY, plan: p0, text: p0 ? "오늘 계획을 이 구성으로 바꿨어요 (저장한 루틴은 그대로)" : "오늘 계획으로 넣었어요" };
      wplPut({ items: its, name: WC.name || "", src: WC.src || "", startedAt: p0 ? p0.startedAt : "" }, TODAY);
      S.wcMsg = { t: "오늘 계획을 이 " + its.length + "개 구성으로 정했어요 — 저장한 루틴은 그대로예요 (아래 📋 칸에서 되돌리기)" }; render(); return;
    }
    else if (act === "wcsavefav") {   /* ★ 새 즐겨찾기로 저장 — 늘 새 루틴(원본 이름 덮지 않음) */
      var name = WOPLAN.clean(fv("f-wc-name", "")), its2 = WOPLAN.items(WC.items.map(function (x) { return { ex: x.key, sets: x.sets, reps: x.reps, kg: x.kg }; }));
      if (!its2.length) return;
      if (!name) { S.wcMsg = { t: "즐겨찾기 이름을 써 주세요", bad: true }; render(); var ni = document.getElementById("f-wc-name"); if (ni) ni.focus(); return; }
      if (WOPLAN.nameTaken(S.wplList, name, "")) { S.wcMsg = { t: "「" + name + "」 이름의 루틴이 이미 있어요 — 원본을 지키려고 새 이름으로만 저장해요", bad: true }; render(); return; }
      if (S.wplList.length >= 50) { S.wcMsg = { t: "저장한 루틴은 50개까지예요 — 안 쓰는 루틴을 지워 주세요", bad: true }; render(); return; }
      var nid = WOPLAN.newId(S.wplList), pr = wplListSave(S.wplList.concat([{ id: nid, name: name, items: its2, at: new Date().toISOString(), fav: true }]), "");
      if (!pr) { S.wcMsg = { t: "저장한 루틴을 아직 못 읽었어요 — 잠시 뒤 다시 눌러 주세요", bad: true }; render(); return; }
      delete S.fd["f-wc-name"];
      pr.then(function (ok) { if (!ok) return; WC.src = nid; WC.name = name; wcSave(); S.wcMsg = { t: "★ 「" + name + "」 즐겨찾기 루틴으로 저장했어요 — 원본은 그대로예요" }; render(); });
      return;
    }
    else if (act === "wchabit") { S.wcHabit = v; S.wcHQ = 0; setTimeout(function () { var el = document.getElementById("wo-count"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" }); }, 0); }
    else if (act === "wchclose") { wcHabitFlush(); S.wcHabit = ""; }
    else if (act === "wchinc" || act === "wchadd" || act === "wchdec") {
      if (!w0()) return;
      var hid = S.wcHabit, hr = rtFind(hid); if (!hr) return;
      var cur = RTN.countOf(curDay(TODAY).routineCount || {}, hid) + S.wcHQ, dd = act === "wchdec" ? -1 : act === "wchadd" ? +v : 1;
      if (cur + dd < 0) return;
      S.wcHQ += dd;
      var hn = document.getElementById("wc-hn"); if (hn) hn.textContent = cur + dd; else render();
      clearTimeout(wcAct.ht); wcAct.ht = setTimeout(function () { wcHabitFlush(); }, 600);
      return;
    }
    else if (act === "wchfav") {
      var rf = wcRtFav().slice(), hi = rf.indexOf(S.wcHabit), ht = (rtFind(S.wcHabit) || {}).title || "";
      if (hi >= 0) rf.splice(hi, 1); else rf.push(S.wcHabit);
      var pf2 = wplListSave(S.wplList, "", null, { rtFav: rf });
      if (pf2) pf2.then(function (ok) { if (ok) { S.wcMsg = { t: hi >= 0 ? "「" + ht + "」 즐겨찾기를 뺐어요" : "★ 「" + ht + "」 — 바로 세기 맨 앞에 떠요" }; render(); } });
      return;
    }
    render();
  }
