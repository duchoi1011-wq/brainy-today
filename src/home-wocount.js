  /* 🔢 바로 세기 — 홈 「운동」 칸 맨 위 (2026-12-27 동욱 「기록에서 운동 쓰기나 몸칸에서 운동 쓰기 진행을 할 때 그 운동 자세에서 가져와가지고 진행 … 기존에 하고 있던 루틴들을 바로 가져와서
     루틴 즐겨찾기도 만들고 … 오늘 할 루틴을 바꾸고 또는 그 바꾼 루틴도 즐겨찾기로 … 브레인 홈에서도 진행을 할 수 있게」).
     기록 탭 「운동 쓰기」 · 몸 탭 「운동 쓰기 →」 · 오늘 루틴의 운동 줄이 모두 이 칸(DETAIL.workout)으로 온다 — 앱을 옮기지 않고 센다.
     · 세션 = 운동 자세 「카운팅」과 같은 칸(이 기기 ps.go · 계산 src/wo-go.js WOGO) — 여기서 세던 것을 운동 자세 앱 카메라로 이어 세고, 반대도 된다.
     · 불러오기(목록을 바꿈): ★ 즐겨찾기 루틴 · 📋 오늘 계획 · ☀︎ 오늘 한 운동 · 🕘 최근 한 날 · 🗂 저장한 루틴. 더 넣기: 🏋 운동 자세 ★ 자세 · 운동 자세 목록 검색 · 홈 운동 이름.
       불러온 원본(저장한 루틴 · 오늘 계획)은 고치지 않는다 — 목록은 오늘 세는 사본이다. 원본을 바꾸는 곳은 「📋 오늘 계획으로」(그날 계획만) · 「★ 새 즐겨찾기로 저장」(새 이름 새 루틴만)뿐.
     · 기록 = 「세트 완료」 한 번에 한 세트 — 날짜 문서에 WOGO.applySet(번호표 sid · 운동 자세와 같은 길: notes.workout · items.workout · 연결 습관 카운트 psRt · psGo).
       담기 · 고르기 · 숫자 누르기는 기록 0. 저장 중 끊겨 다시 눌러도 같은 번호표라 한 번만.
     · 🔁 카운팅 습관 루틴(목표 수가 있는 내 루틴 — 예: 하루 10개 직접 훈련)도 여기서 크게 센다(☆ 즐겨찾기 = marks/woplans.rtFav). 누른 수는 모아서 rtCount 로 그날 routineCount 에.
     · 운동 자세 목록 · ★ 자세는 「🏋 부위별 운동」 칸을 열 때만 읽는다(ps.pref/main 은 그때마다, ps.data/main 은 이름 · 부위만 뽑아 이 기기 home.psnames 에 하루 한 번) — 앱 규칙 30.
     · 2026-12-27 13:13 동욱 「글 안써져 그리고 중량만 처음에 지정한거고 횟수는 나중에 카운팅하게 … 즐겨찾기를 부위별 분류에서 바로 지정한거 넣을수 있도록 … 루틴에 이름을」:
       ① 찾기 칸 · 루틴 이름 · 중량 칸(data-ime)은 글을 쓰는 동안 칸 자체를 다시 만들지 않는다 — 결과만 #wc-pickbody 에 다시 쓰고(wcPaintPick), 서버가 늦게 와도
          render() 가 그 칸에 초점이 있는 동안은 미룬다(brainy-home.html imeHold) — 한글 조합(ㅍㅜㄹ → 풀)이 끊기지 않게.
       ② 담기 칸은 탭 셋(📥 내 루틴 · 🏋 부위별 운동 · ✍ 직접). 부위별 = ★ 내 자세만/전체 · 부위 칩 · 줄마다 ☆/★(ps.pref/main.ffav 를 서버에서 읽고 그 칸만 — 숨김 · 정보 ★ 그대로) · ＋ 담기 · 보이는 것 모두 담기.
       ③ 줄은 중량 먼저(− kg ＋ · 비우면 맨몸) · 세트 수. 목표 횟수는 없다 — 루틴 · 지난 기록을 불러와도 횟수는 세트마다 0부터 세고 「세트 완료」 때만 기록.
       ④ 목록 아래 「루틴 이름」 칸이 늘 보인다 — 💾 새 루틴으로 저장(☆ 즐겨찾기로) · 불러온 루틴을 고쳤으면 「덮어쓰기」(두 번 눌러 · 되돌리기). 계산은 WOPLAN.saveNew · overwrite · setFav(운동 자세와 같은 규칙). */
  var WC_PS = "home.psnames";
  S.wcPose = { st: "", fav: [], list: [] }; S.wcSrc = ""; S.wcBusy = false; S.wcMsg = null; S.wcAsk = ""; S.wcHabit = ""; S.wcHQ = 0; S.wcQ = ""; S.wcPart = ""; S.wcFavOnly = null; S.wcSaveFav = true; S.wcTab = lsGet("home.wctab", "");
  var WC = WOGO.norm(lsGet(WOGO.KEY, null), TODAY);
  function wcSave() { lsPut(WOGO.KEY, WC); }
  /* 같은 기기 다른 창(운동 자세 앱)에서 세션을 바꾸면 따라간다 */
  window.addEventListener("storage", function (ev) { if (ev.key !== WOGO.KEY) return; WC = WOGO.norm(lsGet(WOGO.KEY, null), TODAY); softRender(); });
  function wcKey(ex, form) { var k = WOPLAN.clean(ex + (form ? " · " + form : "")); return woName(k); }   /* 운동 자세 rowKey 와 같은 이름 — 자세를 고르면 「운동 · 자세」 */
  function wcMake(key, o) { return WOGO.item(uid(), woName(WOPLAN.clean(key)), o); }
  function wcKgTxt(kg) { return kg ? kgStr(kg) + "kg" : "맨몸"; }
  function wcSum(it) { return it.sets + "세트 · " + wcKgTxt(it.kg); }   /* 목표 횟수는 없다 — 횟수는 세트마다 세면서 */
  function wcSetTxt(kg, rep) { return (kg ? kgStr(kg) + "kg × " : "맨몸 × ") + rep + "회"; }
  function wcCanWrite() { return !!S.db && !S.readOnly && S.checksLive && rtLive(); }
  function wcWhy() { return !S.db ? "로그인해야 기록돼요 — 세기는 이 기기에 남아요" : S.readOnly ? "이 계정으로는 저장할 수 없어요" : !rtLive() ? "날짜가 바뀌었어요 — 새로고침한 뒤 세 주세요" : "오늘 기록을 아직 못 읽었어요 — 잠시 뒤 다시 눌러 주세요"; }
  /* 연결된 습관 루틴 — 운동 자세와 같은 짝(운동 이름 = 루틴의 「운동 앱 연결」) */
  function wcHabitOf(it) { var n = it.ex || it.key; return RTN.matchPose(S.rt, n)[0] || RTN.matchPose(S.rt, it.key)[0] || (!it.ex && it.key.indexOf(" · ") > 0 && RTN.matchPose(S.rt, it.key.split(" · ")[0])[0]) || null; }
  function wcRtFav() { return (S.wplKeep && S.wplKeep.rtFav) || []; }
  function wcHabits() { return S.rtReady ? S.rt.filter(function (r) { return RTN.isHabit(r) && !r.paused && r.goal > 0 && RTN.isDue(r, TODAY); }) : []; }

  /* ── 불러올 묶음 ── */
  function wcSources() {
    var out = [], p = WOPLAN.plan(curDay(TODAY).woPlan, woName), es = woEntries(curDay(TODAY).notes.workout);
    var fromSets = function (L) {   /* 그날 세트 → 운동마다 한 줄(세트 수 · 마지막 무게) — 횟수는 다시 0부터 센다 */
      var by = {}, order = [];
      L.forEach(function (e) { if (e.raw != null || !e.ex) return; if (!by[e.ex]) { by[e.ex] = []; order.push(e.ex); } by[e.ex].push(e); });
      return order.map(function (k) { var z = by[k][by[k].length - 1], lr = WOLOG.runOf(z) ? z.run[z.run.length - 1] : z; return { key: k, sets: by[k].length, kg: +lr.kg || 0 }; });
    };
    WOPLAN.favFirst(S.wplList).forEach(function (r) {
      out.push({ k: "r:" + r.id, fav: !!r.fav, lab: (r.fav ? "★ " : "🗂 ") + r.name, n: r.items.length, name: r.name, src: r.id, saved: !r.fav,
        items: function () { return r.items.map(function (x) { return wcMake(x.ex, { sets: x.sets, kg: x.kg != null ? x.kg : woKgOf(x.ex) }); }); } });
    });
    if (p) out.push({ k: "plan", lab: "📋 오늘 계획" + (p.name ? " · " + p.name : ""), n: p.items.length, name: p.name || "오늘 계획", src: p.src || "",
      items: function () { return p.items.map(function (x) { return wcMake(x.ex, { sets: x.sets, kg: x.kg != null ? x.kg : woKgOf(x.ex) }); }); } });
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
    WC.items = it; WC.name = s.name; WC.src = s.src || ""; WC.run = null; WC.view = ""; WC.date = TODAY; S.wcSrc = ""; S.wcAsk = ""; wcSave();
    S.wcMsg = { t: "「" + s.name + "」 " + it.length + "개를 오늘 세기 목록에 담았어요 — 원본은 그대로예요. 횟수는 0부터 세고, 기록은 「세트 완료」 때만", undo: back }; render();
  }
  function wcAdd(L) {
    var n = 0, dup = 0;
    L.forEach(function (x) { if (WC.items.length >= WOPLAN.MAX_ITEMS) return; if (WC.items.some(function (y) { return y.key === x.key; })) { dup++; return; } WC.items.push(x); n++; });
    if (!WC.run) WC.date = TODAY;
    wcSave();
    S.wcMsg = { t: n ? n + "개 담았어요" + (dup ? " · 이미 있는 " + dup + "개는 뺐어요" : "") + " — 아래 오늘 목록에 있어요" : dup ? "이미 목록에 있어요" : "목록은 " + WOPLAN.MAX_ITEMS + "개까지예요", bad: !n }; wcPaintAll();
  }

  /* ── 운동 자세 ★ 자세 · 목록 ──
     ★ 자세(ps.pref/main · 1~2KB)와 운동 목록(ps.data/main — 크다, 이름 · 부위 · 자세 이름만 뽑아 이 기기 home.psnames 에 하루 한 번)은 「🏋 부위별 운동」 칸이 실제로 보일 때 읽는다(앱 규칙 30).
     ps.data/main 은 🎬 자세 카드(home-wopose.js WPV.psData)와 같은 한 벌 — 카드가 먼저 받았으면 다시 받지 않는다.
     다 읽으면 결과 칸만 다시 쓴다 — 찾기 칸에 쓰는 중이어도 글자 · 초점이 그대로(2026-12-27 13:13 「글 안써져」). */
  function wcPoseShape(pref, list) {
    var hid = Array.isArray(pref.hidden) ? pref.hidden : [], shown = list ? list.filter(function (e) { return hid.indexOf("e:" + e.n) < 0; }).map(function (e) { return { n: e.n, p: e.p, s: e.s || "", f: e.f.filter(function (f) { return hid.indexOf("f:" + e.n + "|" + f) < 0; }) }; }) : null;
    var has = null; if (shown) { has = {}; shown.forEach(function (e) { e.f.forEach(function (f) { has[e.n + "|" + f] = 1; }); }); }
    var fav = WOGO.favKeys(pref.ffav).slice().reverse().filter(function (k) { return hid.indexOf("f:" + k) < 0 && (!has || has[k]); })
      .map(function (k) { var i = k.indexOf("|"); return { ex: k.slice(0, i), form: k.slice(i + 1) }; });
    return { fav: fav, list: shown };
  }
  function wcPoseLoad(force, needList) {
    var P = S.wcPose; if (P.st === "load" || (needList && P.lst === "load")) { if (needList) P.qWait = 1; return; }   /* ★ 자세를 읽는 중에 찾기를 시작하면 끝난 뒤 목록도 */
    if (!window.BRAINY || !window.BRAINY.fetch) { S.wcPose = { st: "err", fav: [], list: [], lst: "err", pref: null }; wcPaintPick(); return; }
    var c = lsGet(WC_PS, null), fresh = !force && c && c.d === TODAY && c.v === 2 && Array.isArray(c.list), wantList = needList || P.lst === "ok";
    P.st = "load"; if (wantList) P.lst = fresh ? "ok" : "load"; wcPaintPick();
    Promise.all([window.BRAINY.fetch("ps.pref/main"), wantList && !fresh ? WPV.psData() : null]).then(function (a) {   /* ps.data/main 은 🎬 자세 카드와 한 벌(home-wopose.js psData — 받는 중이면 같이 기다리고 10분 안엔 다시 안 받음) */
      var pref = a[0] || {}, list = !wantList ? null : fresh ? c.list : ((a[1] && Array.isArray(a[1].ex)) ? a[1].ex : []).map(function (e) {
        return { n: String(e.name || ""), p: String(e.part || ""), s: String(e.sub || ""), f: (Array.isArray(e.forms) ? e.forms : []).map(function (f) { return String((f && f["이름"]) || ""); }).filter(Boolean) };
      }).filter(function (e) { return e.n; });
      if (wantList && !fresh) lsPut(WC_PS, { d: TODAY, v: 2, list: list });
      var sh = wcPoseShape(pref, list);
      var again = P.qWait && !wantList;
      S.wcPose = { st: "ok", fav: sh.fav, list: sh.list || (P.lst === "ok" ? P.list : []), lst: wantList ? "ok" : P.lst === "ok" ? "ok" : "", pref: pref, at: Date.now() };
      wcPaintPick(); softRender();   /* 결과 칸은 바로 · 나머지는 쓰는 중이 아닐 때 */
      if (again) wcPoseLoad(false, true);
    }, function () { S.wcPose = { st: "err", fav: S.wcPose.fav || [], list: S.wcPose.list || [], lst: wantList ? "err" : S.wcPose.lst, pref: S.wcPose.pref || null }; wcPaintPick(); softRender(); });
  }
  function wcPoseItem(ex, form) { var k = wcKey(ex, form); return wcMake(k, { ex: ex, form: form, sets: WOPLAN.DEF_SETS, kg: woKgOf(k) }); }
  /* ☆/★ 자세 — 운동 자세 앱 문서(ps.pref/main)는 서버에서 바로 읽고 ffav 한 칸만 바꿔, 그 판이 그대로일 때만 쓴다(앱 규칙 19 · 26).
     숨김(hidden) · 영상 순위 · 정보 ★(「📚|」)는 그대로. 다른 곳이 먼저 바꿨으면 한 번 더 읽고 다시. 서버에 들어간 뒤에만 화면을 바꾼다 */
  function wcFavToggle(ex, form) {
    var B = window.BRAINY, P = S.wcPose, k = WOGO.fkey(ex, form);
    if (!B || !B.read || !B.put || !S.db || S.readOnly) { S.wcMsg = { t: !S.db ? "로그인해야 ★ 를 바꿀 수 있어요" : "이 계정으로는 ★ 를 바꿀 수 없어요", bad: true }; wcPaintAll(); return; }
    if (P.favBusy) return;
    P.favBusy = k; wcPaintPick();
    var tries = 0, on = WOGO.favKeys((P.pref || {}).ffav).indexOf(k) < 0;   /* 화면에 보이던 것의 반대로 — 다시 시도해도 같은 쪽 */
    var go = function () {
      return B.read("ps.pref/main").then(function (r) {
        var d = Object.assign({}, r.data || {});
        d.ffav = WOGO.ffavSet(d.ffav, k, on); if (!Array.isArray(d.hidden)) d.hidden = []; d.updatedAt = new Date().toISOString();
        return B.put("ps.pref/main", d, r.at).then(function () { return d; });
      }).catch(function (e) { if (e && e.code === "conflict" && tries++ < 2) return go(); throw e; });
    };
    go().then(function (d) {
      var sh = wcPoseShape(d, P.lst === "ok" ? P.list : null);
      P.favBusy = ""; P.pref = d; P.fav = sh.fav; if (sh.list) P.list = sh.list; P.at = Date.now();   /* 그 사이 다른 기기가 숨긴 것도 바로 */
      S.wcMsg = { t: on ? "★ 「" + (form ? form + " · " : "") + ex + "」 — 운동 자세 앱 ★ 에도 같아요" : "「" + (form ? form + " · " : "") + ex + "」 ★ 를 뺐어요" }; wcPaintAll();
    }, function () { P.favBusy = ""; S.wcMsg = { t: "★ 를 바꾸지 못했어요 — 연결을 확인하고 다시 눌러 주세요", bad: true }; wcPaintAll(); });
  }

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
  function wcHint(it, n) { return n ? "한 번 할 때마다 숫자를 눌러요 — 다 하면 「세트 완료」" : "0부터 세요 — 한 번 할 때마다 숫자를 눌러요"; }   /* 목표 횟수 없음(2026-12-27 13:13) */
  function wcTime(s) { var a = Math.abs(s); return (s < 0 ? "+" : "") + Math.floor(a / 60) + ":" + (a % 60 < 10 ? "0" : "") + (a % 60); }
  setInterval(function () {
    var r = WC.run, el = document.getElementById("wc-left"); if (!r || r.phase !== "rest" || !el) return;
    var s = Math.ceil((r.restEnd - Date.now()) / 1000); el.textContent = wcTime(s);
    if (s <= 0) { var w = el.closest(".wc-rest"); if (w) w.classList.add("over"); if (!r.rang) { r.rang = 1; wcSave(); try { if (navigator.vibrate) navigator.vibrate(300); } catch (e) {} } }
  }, 500);
  /* 습관 카운팅 — 누른 수를 모았다가 그 루틴 저장이 비면 한 번에 더한다(빨리 눌러도 빠지지 않게) */
  function wcHabitFlush() {
    var id = S.wcHabit, n = S.wcHQ; if (!id || !n) return;
    if (!RTN.isHabit(rtFind(id))) { S.wcHQ = 0; return; }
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
  /* 중량 칸 — − 숫자(직접 · 비우면 맨몸) ＋ · 세트 수보다 앞(2026-12-27 13:13 「중량만 처음에 지정」) */
  function wcKgHtml(it) {
    var id = esc(it.id), K = esc(it.key);
    return '<span class="wc-sets wc-kgs" role="group" aria-label="' + K + ' 중량">' +
      '<button class="wo-pm" data-act="wced" data-v="kg" data-n="-1" data-id="' + id + '"' + (it.kg ? "" : " disabled") + ' aria-label="' + K + ' 1kg 빼기">−</button>' +
      '<input class="wc-sn wc-kn num" type="number" inputmode="decimal" step="any" min="0" max="500" value="' + (it.kg ? kgStr(it.kg) : "") + '" placeholder="맨몸" data-wckg="' + id + '" data-ime="1" aria-label="' + K + ' 중량 kg — 비우면 맨몸">' +
      '<span class="small muted">kg</span>' +
      '<button class="wo-pm" data-act="wced" data-v="kg" data-n="1" data-id="' + id + '" aria-label="' + K + ' 1kg 더하기">＋</button></span>';
  }
  function wcRowHtml(it, i, n) {
    var id = esc(it.id), K = esc(it.key), cur = WC.run && WC.run.phase !== "end" && WC.run.cur === it.id;
    return '<li class="wpl-er wc-row' + (cur ? " cur" : "") + '"><div class="wc-rh"><span class="wpl-en"><span class="num">' + (i + 1) + ".</span> " + K + ' <small class="muted" data-wcsub="' + id + '">' + esc(wcRowSub(it)) + "</small></span>" +
      '<span class="wpl-mv"><button class="wo-pm" data-act="wced" data-v="up" data-id="' + id + '"' + (i ? "" : " disabled") + ' aria-label="' + K + ' 앞으로">↑</button><button class="wo-pm" data-act="wced" data-v="down" data-id="' + id + '"' + (i < n - 1 ? "" : " disabled") + ' aria-label="' + K + ' 뒤로">↓</button>' +
      '<button class="wo-pm" data-act="wced" data-v="del" data-id="' + id + '" aria-label="' + K + ' 오늘 목록에서 빼기">✕</button></span></div>' +
      '<div class="wc-rc">' + wcKgHtml(it) + wcSetsHtml(it, "") + "</div>" + wcPoseCard(it, "list", { sm: true }) + "</li>";
  }
  /* 🎬 자세 카드(home-wopose.js) — 세기 줄이 아는 운동 · 자세(it.ex · it.form)를 그대로 넘겨 이름이 비슷한 다른 자세로 가지 않게. 썸네일 ▶ · ⧉ 작게 · 자세히 — 세는 숫자 · 쉬는 시간 · 쓰던 칸 그대로 */
  function wcPoseCard(it, spot, o) { return it ? wpvCard(it.key, Object.assign({ ex: it.ex, form: it.form, spot: spot }, o || {})) : ""; }
  function wcIn(k) { return WC.items.some(function (x) { return x.key === k; }); }
  /* ── 🏋 부위별 운동 — 찾기 칸은 한 번만 그리고, 글을 쓰면 아래 #wc-pickbody 만 다시 쓴다(입력 칸은 그대로) ── */
  function wcPickSrc() {   /* 거를 목록 — 운동 목록을 아직 못 읽었으면 ★ 자세만으로(부위 모름) */
    var P = S.wcPose; if (P.lst === "ok") return P.list || [];
    var m = {}, L = []; (P.fav || []).forEach(function (x) { if (!m[x.ex]) { m[x.ex] = { n: x.ex, p: "", f: [] }; L.push(m[x.ex]); } m[x.ex].f.push(x.form); }); return L;
  }
  function wcFavOnly() { var P = S.wcPose; return S.wcFavOnly != null ? S.wcFavOnly : !!(P.fav && P.fav.length) || P.st !== "ok"; }   /* 처음엔 ★ 가 있으면 ★ 만 */
  function wcPickBody() {
    var P = S.wcPose, q = String(S.wcQ || "").trim(), fo = wcFavOnly(), L = wcPickSrc(), ffav = (P.pref && P.pref.ffav) || [], h = "";
    if (P.st === "err") return '<p class="small muted" role="alert">운동 자세 ★ 자세 · 목록을 읽지 못했어요. <button class="btn" data-act="wcposeload" data-v="1">다시 읽기</button></p>';
    if (!P.st || P.st === "load" && !P.pref) return '<p class="small muted" role="status">운동 자세 앱의 ★ 자세 · 운동 목록을 읽는 중이에요…</p>';
    var listOk = P.lst === "ok", seg = function (on, v, lab) { return '<button class="chip" data-act="wcfavonly" data-v="' + v + '" aria-pressed="' + on + '">' + lab + "</button>"; };
    var nFav = (P.fav || []).length;
    if (!q) {
      h += '<div class="wc-seg" role="group" aria-label="보기">' + seg(fo, "1", "★ 내 자세 <span class=\"num\">" + nFav + "</span>") + seg(!fo, "0", "전체 운동") + "</div>";
      var PT = listOk ? WOGO.parts(L, ffav, fo) : [], part = PT.some(function (x) { return x[0] === S.wcPart; }) ? S.wcPart : "";
      if (PT.length > 1) h += '<div class="wc-parts" role="group" aria-label="부위">' + '<button class="chip" data-act="wcpart" data-v="" aria-pressed="' + !part + '">모든 부위</button>' +
        PT.map(function (x) { return '<button class="chip" data-act="wcpart" data-v="' + esc(x[0]) + '" aria-pressed="' + (part === x[0]) + '">' + esc(x[0]) + ' <span class="num muted">' + x[1] + "</span></button>"; }).join("") + "</div>";
    }
    if (q && !listOk) return h + '<p class="small muted" role="status" id="wc-hits">' + (P.lst === "err" ? '목록을 읽지 못했어요. <button class="btn" data-act="wcposeload" data-v="1">다시 읽기</button>' : "운동 자세 목록을 읽는 중이에요… 쓴 글은 그대로 있어요") + "</p>";
    var R = WOGO.pick(L, ffav, q ? { q: q, max: 40 } : { fav: fo, part: listOk ? part : "", max: 60 });
    if (!R.rows.length) {
      h += '<p class="small muted" id="wc-hits">' + (q ? "「" + esc(q) + "」에 맞는 운동이 없어요 (" + L.length + "개 운동 중) — 다른 말로 찾거나 「✍ 직접」 칸에서 이름을 써요."
        : fo ? "★ 한 자세가 없어요 — 「전체 운동」에서 ☆ 를 누르면 여기와 운동 자세 앱 ★ 에 같이 모여요." : listOk ? "보이는 운동이 없어요 — 운동 자세 앱에서 숨긴 운동은 빠져요." : "운동 목록을 읽는 중이에요…") + "</p>";
      return h;
    }
    var add = R.rows.filter(function (r) { return !wcIn(wcKey(r.ex, r.form)); }).length;
    h += '<div class="wc-ph"><span class="small muted">' + (q ? "「" + esc(q) + "」 찾은 운동 · 모든 부위" : (fo ? "★ 내 자세" : "전체") + (part ? " · " + esc(part) : "")) + " " + R.total + "개</span>" +
      (R.rows.length > 1 && add ? '<button class="btn" data-act="wcaddall">보이는 ' + Math.min(add, WOPLAN.MAX_ITEMS) + "개 모두 담기</button>" : "") + "</div>";
    h += '<ul class="wc-pl" id="wc-hits">' + R.rows.map(function (r) {
      var k = wcKey(r.ex, r.form), on = wcIn(k), fk = WOGO.fkey(r.ex, r.form), busy = P.favBusy === fk, lab = r.form ? r.form : r.ex;
      return '<li class="wc-pr wc-pk">' + (r.form ? '<button class="wo-pm wc-star' + (r.fav ? " on" : "") + '" data-act="wcff" data-ex="' + esc(r.ex) + '" data-form="' + esc(r.form) + '" aria-pressed="' + r.fav + '"' + (busy ? " disabled" : "") + ' aria-label="' + esc(lab + " · " + r.ex) + (r.fav ? " ★ 빼기" : " ★ 넣기") + '">' + (busy ? "…" : r.fav ? "★" : "☆") + "</button>" : '<span class="wc-star"></span>') +
        '<span class="wc-pn"><b>' + esc(lab) + "</b>" + (r.form ? ' <small class="muted">' + esc(r.ex) + (r.part && !part ? " · " + esc(r.part) : "") + "</small>" : r.part && !part ? ' <small class="muted">' + esc(r.part) + "</small>" : "") + "</span>" +
        '<button class="wo-b wc-pb' + (on ? " on" : "") + '" data-act="wcposeadd" data-ex="' + esc(r.ex) + '" data-form="' + esc(r.form) + '" aria-pressed="' + on + '">' + (on ? "✓ 담김" : "＋ 담기") + "</button>" + (r.form ? wpvCard(k, { ex: r.ex, form: r.form, spot: "pick", sm: true }) : "") + "</li>";
    }).join("") + "</ul>" + (R.more ? '<p class="small muted">' + R.more + "개 더 있어요 — 부위를 고르거나 찾기로 좁혀요</p>" : "");
    return h;
  }
  function wcPickHtml() {
    return '<div class="wc-pose" id="wc-pose" role="group" aria-label="운동 자세 부위별 운동">' +
      '<input id="wc-q" data-wcq="1" data-ime="1" type="search" enterkeyhint="search" aria-label="운동 자세 목록에서 찾기" placeholder="🔎 운동 · 자세 찾기 (예: 런지 · 풀업 · 이두)" value="' + esc(S.wcQ || "") + '" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<div id="wc-pickbody">' + wcPickBody() + "</div></div>";
  }
  function wcPaintPick() { var b = document.getElementById("wc-pickbody"); if (b) b.innerHTML = wcPickBody(); }
  /* 담기 · ★ · 부위 고르기처럼 찾기 칸 옆에서 누른 것 — 칸 전체를 다시 그리지 않고 결과 · 오늘 목록 · 알림만(찾기 칸 · 키보드 그대로) */
  function wcPaintAll() {
    if (!document.getElementById("wc-listbox")) { render(); return; }
    wcPaintPick();
    var lb = document.getElementById("wc-listbox"); lb.innerHTML = wcListHtml();
    var nb = document.getElementById("wc-notebox"); if (nb) nb.innerHTML = wcNote();
    var hc = document.getElementById("wc-hcnt"); if (hc) hc.textContent = wcHeadCnt();
  }
  /* 찾기 칸 — 글을 쓸 때마다 결과 칸만. 처음 글을 쓰면 운동 목록을 읽는다(하루 한 번 이 기기에). 입력 칸은 다시 만들지 않는다 */
  function wcQInput(el) { S.wcQ = el.value; if (String(S.wcQ).trim() && S.wcPose.lst !== "ok" && S.wcPose.lst !== "load") wcPoseLoad(false, true); else wcPaintPick(); }
  /* 이름으로만 저장된 운동 한 줄(내 루틴 · 홈에서 쓴 이름) — 자세 카드를 같이 보고 담는다(2026-12-28 동욱 「운동 자세에 있는 걸 가져온 게 아니라 그냥 글로 가져온 느낌」).
     같은 이름의 자세가 없으면 카드가 후보 사진을 보여 고르게 한다 — 비슷한 이름을 저절로 잇지 않고, 루틴 · 기록의 이름도 바꾸지 않는다(home-wopose.js) */
  function wcNameRow(name, act, at, sub, spot) {
    var on = wcIn(woName(name));
    return '<li class="wc-pr wc-pk"><span class="wc-pn"><b>' + esc(name) + "</b>" + (sub ? ' <small class="muted">' + esc(sub) + "</small>" : "") + '</span><button class="wo-b wc-pb' + (on ? " on" : "") + '" data-act="' + act + '"' + at + ' aria-pressed="' + on + '" aria-label="' + esc(name) + (on ? " 담김 — 다시 누르면 빼기" : " 담기") + '">' + (on ? "✓ 담김" : "＋ 담기") + "</button>" + wpvCard(name, { spot: spot, sm: true }) + "</li>";
  }
  function wcAddHtml() {
    var hist = woHist();   /* 쓰는 칸이 위 — 아래 카드에 사진이 와도 쓰던 자리가 밀리지 않게 */
    return '<div class="wc-panel"><label class="wo-lbl" for="f-wc-new">목록에 없는 운동 이름</label><div class="two" style="grid-template-columns:1fr auto"><input type="text" id="f-wc-new" data-fd="1" data-ime="1" placeholder="예: 벤치프레스" value="' + esc(fv("f-wc-new", "")) + '" autocomplete="off"><button class="btn" data-act="wcaddnew">넣기</button></div>' +
      '<p class="wo-lbl">홈에서 쓴 운동 이름</p><ul class="wc-pl">' + hist.order.map(function (x) { return wcNameRow(x, "wcaddex", ' data-v="' + esc(x) + '"', "", "hist"); }).join("") + "</ul></div>";
  }
  /* 📥 내 루틴 — 줄마다 ☆/★(바로 켜고 끄기) + 이름(누르면 오늘 목록으로). 그 밖에 오늘 계획 · 오늘 한 운동 · 최근 · 습관 */
  function wcRoutineHtml() {
    var S0 = wcSources(), H = wcHabits(), rf = wcRtFav(), saved = S0.filter(function (x) { return /^r:/.test(x.k); }), other = S0.filter(function (x) { return !/^r:/.test(x.k); }), lok = wplListOk() ? "" : " disabled";
    var chip = function (s) { return '<button class="chip wc-src" data-act="wcuse" data-v="' + esc(s.k) + '"' + (s.title ? ' title="' + esc(s.title) + '"' : "") + ">" + esc(s.lab) + ' <span class="num muted">' + s.n + "</span></button>"; };
    var hchip = function (r) { var c = RTN.countOf(curDay(TODAY).routineCount || {}, r.id), f = rf.indexOf(r.id) >= 0; return '<button class="chip wc-src' + (f ? " fav" : "") + '" data-act="wchabit" data-v="' + esc(r.id) + '">' + (f ? "★ " : "🔁 ") + esc(r.title) + ' <span class="num muted">' + c + "/" + r.goal + "</span></button>"; };
    var SAV = 6, sv = S.wcSrc === "saved" ? saved : saved.slice(0, SAV), h = "";
    if (!S.wplReady) h += '<p class="small muted" role="status">' + (S.wplErr ? "저장한 루틴을 읽지 못했어요 — 새로고침해 주세요." : "저장한 루틴을 읽는 중이에요…") + "</p>";
    else if (!saved.length) h += '<p class="small muted">저장한 루틴이 없어요 — 「🏋 부위별 운동」에서 담고 아래 「루틴 이름」으로 저장하면 여기 떠요.</p>';
    if (saved.length) h += '<ul class="wc-rl" aria-label="저장한 루틴">' + sv.map(function (s) {
      var r = S.wplList.filter(function (x) { return "r:" + x.id === s.k; })[0] || {};
      var op = S.wcRtp === r.id;   /* 접힌 채 시작 — 자료(큰 문서)는 펼칠 때만 받고, 사진이 와도 아래 쓰던 칸이 밀리지 않게 */
      return '<li class="wc-rr' + (op ? " on" : "") + '"><button class="wo-pm wc-star' + (r.fav ? " on" : "") + '" data-act="wcrfav" data-v="' + esc(r.id) + '" aria-pressed="' + !!r.fav + '"' + lok + ' aria-label="' + esc(r.name) + (r.fav ? " 루틴 ★ 빼기" : " 루틴 ★ 넣기") + '">' + (r.fav ? "★" : "☆") + "</button>" +
        '<button class="wc-ruse" data-act="wcuse" data-v="' + esc(s.k) + '"><b>' + esc(r.name) + '</b><small class="muted">' + esc(r.items.map(function (x) { return x.ex + " " + x.sets; }).join(" · ")) + '세트</small><span class="wc-rall">＋ 통째로 담기</span></button>' +
        '<button class="wc-rtp" data-act="wcrpose" data-v="' + esc(r.id) + '" aria-expanded="' + op + '">' + (op ? "자세 접기 ▴" : "자세 사진 보고 골라 담기 ▾") + "</button>" +
        (op ? '<ul class="wc-pl wc-rps" aria-label="' + esc(r.name) + ' 운동 자세">' + r.items.map(function (x, i) { return wcNameRow(x.ex, "wcrone", ' data-v="' + esc(r.id) + '" data-n="' + i + '"', x.sets + "세트" + (x.kg ? " · " + wcKgTxt(x.kg) : ""), "rt" + r.id); }).join("") + "</ul>" : "") + "</li>";
    }).join("") + "</ul>" + (saved.length > SAV ? '<button class="chip" data-act="wcsrc" data-v="saved" aria-expanded="' + (S.wcSrc === "saved") + '">' + (S.wcSrc === "saved" ? "루틴 접기 ▴" : "루틴 " + (saved.length - SAV) + "개 더 ▾") + "</button>" : "");
    if (other.length || H.length) h += '<p class="wo-lbl">다른 데서 불러오기</p><div class="wc-chips" role="group" aria-label="불러올 목록">' + other.map(chip).join("") + H.map(hchip).join("") + "</div>";
    return h;
  }
  function wcTabNow() { var t = S.wcTab; if (t === "r" || t === "p" || t === "d") return t; return S.wplReady && !S.wplList.length ? "p" : "r"; }
  function wcTabsHtml() {
    var t = wcTabNow(), b = function (k, lab) { return '<button class="wc-tab" role="tab" id="wc-tab-' + k + '" data-act="wctab" data-v="' + k + '" aria-selected="' + (t === k) + '" aria-controls="wc-tabp">' + lab + "</button>"; };
    return '<div class="wc-tabs" role="tablist" aria-label="담을 곳">' + b("r", "내 루틴") + b("p", "부위별 운동") + b("d", "직접 입력") + "</div>" +
      '<div class="wc-tabp" id="wc-tabp" role="tabpanel" aria-labelledby="wc-tab-' + t + '">' + (t === "r" ? wcRoutineHtml() : t === "p" ? wcPickHtml() : wcAddHtml()) + "</div>";
  }
  /* 합계 · 남은 세트 · 시작/이어 세기 단추 — 세트 수를 바꾸면 바로 다시 쓴다(wcPaintSets) */
  function wcSrcOf() { return S.wplList.filter(function (r) { return r.id === WC.src; })[0] || null; }
  function wcTotTxt() {
    var L = WC.items, tot = L.reduce(function (a, x) { return a + x.sets; }, 0), src = wcSrcOf(), same = src && WOPLAN.sameAsSession(src.items, L);
    return L.length + "개 운동 · " + tot + "세트" + (WC.run ? " · 남은 " + WOGO.left(WC) + "세트" : "") + (src ? (same ? " · 「" + src.name + "」 그대로" : " · 「" + src.name + "」에서 오늘만 바꿈") : "");
  }
  function wcHeadCnt() { return WC.items.length ? "오늘 목록 " + WC.items.length + "개 · " + WC.items.reduce(function (a, x) { return a + x.sets; }, 0) + "세트 ↓" : ""; }
  function wcGoTxt() {
    var L = WC.items, tot = L.reduce(function (a, x) { return a + x.sets; }, 0), lf = WOGO.left(WC);
    if (!WC.run) return "▶ 시작 · " + L.length + "개 운동 " + tot + "세트";
    if (WC.run.phase === "end") return lf ? "▶ 남은 " + lf + "세트 이어 세기" : "결과 보기";
    return "▶ 이어서 세기 · 남은 " + lf + "세트";
  }
  function wcGoBtn() { var a = !WC.run ? "wcstart" : WC.run.phase === "end" && WOGO.left(WC) ? "wcresume" : "wcback"; return '<button class="wo-b go wc-start" id="wc-go" data-act="' + a + '">' + esc(wcGoTxt()) + "</button>"; }
  /* 세트 수 · 중량 칸에 숫자를 쓰는 동안 — 칸 전체를 다시 그리지 않고(초점 · 커서 유지) 합계 · 줄 요약 · 단추 글만 */
  function wcPaintSets(it) {
    var t = document.getElementById("wc-tot"); if (t) t.textContent = wcTotTxt();
    var g = document.getElementById("wc-go"); if (g) g.textContent = wcGoTxt();
    var hc = document.getElementById("wc-hcnt"); if (hc) hc.textContent = wcHeadCnt();
    document.querySelectorAll("[data-wcsub]").forEach(function (el) { var x = WOGO.itemOf(WC, el.getAttribute("data-wcsub")); if (x) el.textContent = wcRowSub(x); });
    var rl = document.getElementById("wc-rleft"); if (rl) rl.textContent = WOGO.left(WC);
    var ov = document.getElementById("wc-over"); if (ov) ov.hidden = !wcOverOk();
    if (it) document.querySelectorAll('[data-act="wced"][data-v="sets"]').forEach(function (b) { if (b.getAttribute("data-id") !== it.id) return; var up = +b.getAttribute("data-n") > 0; b.disabled = up ? it.sets >= WOGO.MAX_SETS : it.sets <= Math.max(1, WOGO.doneOf(WC, it.id).length); });
    if (it) document.querySelectorAll('[data-act="wced"][data-v="kg"][data-n="-1"]').forEach(function (b) { if (b.getAttribute("data-id") === it.id) b.disabled = !it.kg; });
  }
  function wcSetsInput(el, commit) {
    var id = el.getAttribute("data-wcsets"), it = WOGO.itemOf(WC, id); if (!it) return;
    var raw = String(el.value || "").trim(), v = Math.round(+raw);
    if (!raw || !(v >= 1)) { if (commit) { el.value = it.sets; render(); } return; }   /* 지우는 중엔 그대로 두고, 다 쓰면(칸을 떠나면) 원래 수로 */
    var got = WOGO.setSets(WC, id, v); wcSave();
    if (commit) { if (got !== v) S.wcMsg = { t: got > v ? "끝낸 세트(" + WOGO.doneOf(WC, id).length + ")보다 적게는 못 줄여요 — " + got + "세트로 했어요" : "세트는 " + WOGO.MAX_SETS + "까지예요", bad: true }; render(); }
    else wcPaintSets(it);
  }
  /* 중량 칸 — 쓰는 동안 그 줄 값만 바꾸고(칸은 그대로), 떠나면 확정. 비우면 맨몸 · 0~500kg · 소수 그대로 */
  function wcKgInput(el, commit) {
    var id = el.getAttribute("data-wckg"), it = WOGO.itemOf(WC, id); if (!it) return;
    var raw = String(el.value || "").trim().replace(",", "."), v = +raw;
    if (raw && !(v >= 0)) { if (commit) { el.value = it.kg ? kgStr(it.kg) : ""; } return; }
    it.kg = raw ? WOGO.clampKg(v) : 0; wcSave();
    if (commit) { el.value = it.kg ? kgStr(it.kg) : ""; if (raw && +raw > 500) { S.wcMsg = { t: "중량은 500kg 까지예요", bad: true }; } }
    wcPaintSets(it);
    if (commit && S.wcMsg) { var nb = document.getElementById("wc-notebox"); if (nb) nb.innerHTML = wcNote(); }
  }
  document.addEventListener("input", function (ev) { var el = ev.target; if (!el || !el.getAttribute) return; if (el.getAttribute("data-wcsets") != null) wcSetsInput(el, false); else if (el.getAttribute("data-wckg") != null) wcKgInput(el, false); });
  document.addEventListener("change", function (ev) { var el = ev.target; if (!el || !el.getAttribute) return; if (el.getAttribute("data-wcsets") != null) wcSetsInput(el, true); else if (el.getAttribute("data-wckg") != null) wcKgInput(el, true); });
  document.addEventListener("keydown", function (ev) {
    var el = ev.target; if (ev.key !== "Enter" || ev.isComposing || ev.keyCode === 229 || !el || !el.getAttribute) return;
    if (el.getAttribute("data-wcsets") != null || el.getAttribute("data-wckg") != null) { ev.preventDefault(); el.blur(); }
    else if (el.id === "f-wc-name") { ev.preventDefault(); wcAct("wcsave", el); }
    else if (el.id === "f-wc-new") { ev.preventDefault(); wcAct("wcaddnew", el); }
    else if (el.id === "wc-q") { ev.preventDefault(); el.blur(); }   /* 폰 키보드 「검색」 = 키보드만 닫음 */
  });
  /* 불러온 저장 루틴을 고쳤으면 「덮어쓰기」 — 그 루틴이 아직 있고 오늘 목록이 다를 때만 */
  function wcOverOk() { var src = wcSrcOf(); return !!(src && WC.items.length && !WOPLAN.sameAsSession(src.items, WC.items)); }
  function wcListHtml() {
    var L = WC.items;
    if (!L.length) return '<p class="small muted wc-empty">오늘 세기 목록이 비었어요 — 위에서 루틴을 불러오거나 운동을 담아요.</p>';
    var src = wcSrcOf(), lok = wplListOk() ? "" : " disabled", sf = S.wcSaveFav !== false, over = S.wcAsk === "over";
    var h = '<div class="wc-list"><div class="wpl-h"><b>오늘 세기 목록' + (WC.name ? " · " + esc(WC.name) : "") + '</b><span class="small muted" id="wc-tot">' + esc(wcTotTxt()) + "</span></div>";
    h += '<p class="small muted wc-tip">중량을 먼저 정해요(비우면 맨몸) · 횟수는 세면서 0부터 · 기록은 「세트 완료」 때만</p>';
    h += '<ol class="wpl-ed">' + L.map(function (x, i) { return wcRowHtml(x, i, L.length); }).join("") + "</ol>";
    h += wcGoBtn();
    /* 루틴 이름 — 늘 보인다. 새 이름으로 저장(★ 즐겨찾기로) · 불러온 루틴을 고쳤으면 덮어쓰기 */
    h += '<div class="wc-panel wc-save"><label class="wo-lbl" for="f-wc-name">💾 이 목록을 루틴으로 — 루틴 이름</label>' +
      '<input type="text" id="f-wc-name" data-fd="1" data-ime="1" maxlength="40" enterkeyhint="done" placeholder="' + esc(src ? "새 이름 (예: " + src.name + " 2)" : "예: 하체 B") + '" value="' + esc(fv("f-wc-name", "")) + '" autocomplete="off">' +
      '<div class="wpl-acts"><button class="chip wc-sfav" data-act="wcsavefavtg" aria-pressed="' + sf + '">' + (sf ? "★ 즐겨찾기로" : "☆ 즐겨찾기 아님") + '</button><button class="btn primary" data-act="wcsave"' + lok + ">💾 새 루틴으로 저장</button></div>" +
      (src ? '<div class="wpl-acts" id="wc-over"' + (wcOverOk() ? "" : " hidden") + '><button class="btn' + (over ? " danger" : "") + '" data-act="wcover"' + lok + ">" + (over ? "정말 「" + esc(src.name) + "」 바꾸기" : "✎ 「" + esc(src.name) + "」 고친 대로 덮어쓰기") + "</button></div>" : "") +
      '<p class="small muted">' + (src ? "「" + esc(src.name) + "」에서 불러왔어요 — 새 이름으로 저장하면 원본은 그대로예요." : "Brainy 홈과 운동 자세 앱이 같은 루틴 목록을 써요.") + "</p></div>";
    h += '<div class="wpl-acts wc-c"><button class="btn" data-act="wcplan"' + (wcCanWrite() ? "" : " disabled") + '>📋 오늘 계획으로</button><button class="btn" data-act="wcclear">목록 비우기</button></div>';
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
        '<p class="small">' + (nx ? "다음: <b>" + esc(nx.key) + "</b> " + (WOGO.doneOf(WC, nx.id).length + 1) + "/" + nx.sets + "세트 · " + esc(wcKgTxt(nx.kg)) + " · 0부터 세요" : "모든 세트를 끝냈어요 🎉") + "</p>" +
        (nx || li ? '<div class="wc-pv">' + wcPoseCard(nx || li, "rest", { lab: nx ? "다음 운동" : "방금 운동" }) + "</div>" : "") +   /* 쉬는 동안 다음 운동 자세 미리 보기 */
        (nx ? '<button class="wo-b go wc-start" data-act="wcnextset">다음 세트 ▶</button>' : '<div class="wpl-acts"><button class="btn primary" data-act="wcend">■ 끝내기</button>' + (last && WOGO.itemOf(WC, last.id) ? '<button class="btn" data-act="wcmore" data-v="' + esc(last.id) + '">＋ 한 세트 더</button>' : "") + "</div>") +
        '<div class="wpl-acts wc-c">' + undo + (nx ? '<button class="btn" data-act="wcend">■ 끝내기</button>' : "") + "</div>";
    }
    if (!it) return top + '<p class="small muted">셀 운동이 없어요.</p>';
    var d = WOGO.doneOf(WC, it.id).length, pend = r.pend && r.pend.id === it.id ? r.pend : null, hb = wcHabitOf(it);
    var h = top + stale + '<h3 class="wc-name">' + esc(it.key) + "</h3>" + '<p class="small"><b>' + (d + 1 > it.sets ? "목표 세트 끝 · " + (d + 1) + "세트째" : "세트 " + (d + 1) + "/" + it.sets) + "</b> · " + esc(wcKgTxt(it.kg)) + (hb ? " · 🔁 " + esc(hb.title) : "") + "</p>" + wcPoseCard(it, "run", { sm: true }) + '<div class="wc-tg">' + wcSetsHtml(it, "목표") + "</div>";
    if (pend) return h + '<div class="wc-pend" role="alert"><p class="small"><b>저장이 끝났는지 모르는 세트</b> — ' + esc(wcSetTxt(pend.kg, pend.rep)) + '. 다시 저장해도 한 번만 들어가요.</p><div class="wpl-acts"><button class="btn primary" data-act="wcdone"' + dis + '>↻ 다시 저장</button><button class="btn' + (S.wcAsk === "pend" ? " danger" : "") + '" data-act="wcdroppend"' + dis + ">" + (S.wcAsk === "pend" ? "정말 버리기" : "버리기") + "</button></div></div>";
    h += '<button type="button" class="wc-big" data-act="wcinc" aria-label="지금 ' + r.count + '회 — 눌러서 1 더하기"><b class="num" id="wc-n">' + r.count + "</b><small>회</small></button>" +
      '<p class="small muted" id="wc-hint">' + wcHint(it, r.count) + "</p>" +
      '<div class="wc-pm"><button class="wo-b" data-act="wcdec"' + (r.count ? "" : " disabled") + ' aria-label="1 빼기">−1</button>' +
      '<span class="wo-step"><button class="wo-pm" data-act="wckg" data-v="-1"' + (it.kg ? "" : " disabled") + ' aria-label="중량 1kg 빼기">−</button><output class="wo-val">' + (it.kg ? kgStr(it.kg) + "kg" : "맨몸") + '</output><button class="wo-pm" data-act="wckg" data-v="1" aria-label="중량 1kg 더하기">＋</button></span>' +
      '<button class="wo-b" data-act="wcinc1" aria-label="1 더하기">＋1</button></div>' +
      '<button class="wo-b go wc-start" id="wc-done" data-act="wcdone"' + (!r.count || S.wcBusy ? " disabled" : "") + ">✓ 세트 완료 · " + r.count + "회</button>" +
      '<div class="wc-q" role="group" aria-label="횟수 바로 고르기 (지금 세는 숫자)">' + WOLOG.repsFor(woHist().rep[it.key], woDaily().indexOf(it.key) >= 0).map(function (v) { return '<button class="chip" data-act="wccnt" data-v="' + v + '" aria-pressed="' + (r.count === v) + '">' + v + "</button>"; }).join("") + "</div>" +
      '<div class="wpl-acts wc-c"><button class="btn" data-act="wcskip">다음 운동 ›</button>' + undo + '<button class="btn" data-act="wcend">■ 끝내기</button></div>' +
      '<p class="small">' + pose + "</p>";
    if (!wcCanWrite()) h += '<p class="small muted" role="status">' + esc(wcWhy()) + "</p>";
    return h;
  }
  function wcHabitHtml() {
    var r = rtFind(S.wcHabit); if (!RTN.isHabit(r) || !(r.goal > 0)) { S.wcHabit = ""; return wcIdleHtml(); }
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
    return '<div class="wpl-note wc-note' + (m.bad ? " bad" : "") + '" role="' + (m.bad ? "alert" : "status") + '"><span>' + esc(m.t) + "</span>" + (m.undo ? '<button class="btn quiet" data-act="wcundolist">되돌리기</button>' : m.rundo ? '<button class="btn quiet" data-act="wcrundo">되돌리기</button>' : "") + "</div>";
  }
  /* 🏋 부위별 칸이 실제로 보일 때 ★ 자세 · 운동 목록을 읽고, 5분 지나 다시 보이면 ★ 만 새로 — 운동 자세 앱에서 막 ★ 한 것도 뜨게 */
  function wcPoseAuto() {
    wcCard.chk = 0;
    var el = document.getElementById("wc-pose"), P = S.wcPose; if (!el || !el.getClientRects().length || P.st === "load" || P.lst === "load") return;
    if (!P.st || P.lst !== "ok" && P.lst !== "err" || (P.st === "ok" && Date.now() - (P.at || 0) > 300000)) wcPoseLoad(false, true);
  }
  /* 고르는 화면 — 담기 탭(위) · 오늘 세기 목록 + 시작 + 루틴 이름(아래). 담을 때 아래만 늘어나 누르던 줄이 밀리지 않는다 */
  function wcIdleHtml() {
    return '<p class="wo-lbl wc-step">① 담기 <span class="small muted" id="wc-hcnt">' + esc(wcHeadCnt()) + "</span></p>" + wcTabsHtml() +
      '<p class="wo-lbl wc-step">② 오늘 세기 목록 → ▶ 시작</p><div id="wc-listbox">' + wcListHtml() + "</div>";
  }
  function wcCard(d, w) {
    if (dayKey() !== TODAY) return '<section class="wpl wc" id="wo-count"><div class="wpl-h"><b>🔢 바로 세기</b><span class="small muted">오늘 기록에서만 세요 — 지난 날은 아래에서 고쳐요</span></div></section>';
    var running = WC.run && WC.view !== "list";
    if (!S.wcHabit && !running && !wcCard.chk) { wcCard.chk = 1; setTimeout(wcPoseAuto, 0); }
    var body = S.wcHabit ? wcHabitHtml() : running ? wcRunHtml() : wcIdleHtml();
    var head = S.wcHabit || running ? "" : '<div class="wpl-h"><b>🔢 바로 세기</b><span class="small muted">루틴 · 운동 자세를 담아 여기서 세요 — 「세트 완료」 때만 기록돼요</span></div>';
    return '<section class="wpl wc" id="wo-count" aria-label="바로 세기">' + head + body + '<div id="wc-notebox">' + wcNote() + "</div></section>";
  }
  function wcAct(act, t) {
    var v = t.getAttribute("data-v") || "", id = t.getAttribute("data-id") || "", r = WC.run;
    if (act !== "wcundo" && act !== "wcdroppend" && act !== "wcuse" && act !== "wcover") S.wcAsk = "";
    if (act !== "wcundolist" && act !== "wcrundo" && !/^wc(inc|inc1|dec|cnt)$/.test(act)) S.wcMsg = null;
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
    else if (act === "wcrpose") { S.wcRtp = S.wcRtp === v ? "" : v; }
    else if (act === "wcrone") {   /* 루틴에서 하나만 — 그 루틴의 세트 · 무게로 담고, 다시 누르면 뺀다(끝낸 세트가 없을 때만). 루틴 원본은 그대로 */
      var ro = S.wplList.filter(function (y) { return y.id === v; })[0], rx = ro && ro.items[+t.getAttribute("data-n")]; if (!rx) return;
      var rk = woName(rx.ex), rh = WC.items.filter(function (y) { return y.key === rk; })[0];
      if (!rh) wcAdd([wcMake(rx.ex, { sets: rx.sets, kg: rx.kg != null ? rx.kg : woKgOf(rx.ex) })]);
      else if (!WOGO.doneOf(WC, rh.id).length && !(r && r.cur === rh.id)) { WC.items = WC.items.filter(function (y) { return y !== rh; }); wcSave(); }
    }
    else if (act === "wcsrc") { S.wcSrc = S.wcSrc === v ? "" : v; }
    else if (act === "wcposeload") { wcPoseLoad(v === "1", true); return; }
    else if (act === "wctab") { S.wcTab = v; lsPut("home.wctab", v); if (v === "p") setTimeout(wcPoseAuto, 0); }
    else if (act === "wcfavonly") { S.wcFavOnly = v === "1"; S.wcPart = ""; wcPaintAll(); return; }   /* 찾기 칸 옆 — 결과 칸만 다시(입력 칸 그대로) */
    else if (act === "wcpart") { S.wcPart = v; wcPaintAll(); return; }
    else if (act === "wcff") { wcFavToggle(t.getAttribute("data-ex") || "", t.getAttribute("data-form") || ""); return; }
    else if (act === "wcposeadd") {   /* ＋ 담기 · ✓ 담김(다시 누르면 뺌 — 끝낸 세트가 없을 때만) */
      var pe = t.getAttribute("data-ex") || "", pf = t.getAttribute("data-form") || "", pk = wcKey(pe, pf), had = WC.items.filter(function (y) { return y.key === pk; })[0];
      if (had && !WOGO.doneOf(WC, had.id).length && !(r && r.cur === had.id)) { var bk = JSON.stringify(WC); WC.items = WC.items.filter(function (y) { return y !== had; }); wcSave(); S.wcMsg = { t: "「" + pk + "」를 오늘 목록에서 뺐어요", undo: bk }; wcPaintAll(); return; }
      if (had) { S.wcMsg = { t: "「" + pk + "」는 이미 세트를 끝내서 목록에 남겨 둬요" }; wcPaintAll(); return; }
      wcAdd([wcPoseItem(pe, pf)]); return;
    }
    else if (act === "wcaddall") {   /* 보이는 줄 모두 담기 — 이미 있는 것은 건너뜀(20개까지) */
      var Pq = String(S.wcQ || "").trim(), Pl = S.wcPose.lst === "ok", RR = WOGO.pick(wcPickSrc(), (S.wcPose.pref && S.wcPose.pref.ffav) || [], Pq ? { q: Pq, max: 40 } : { fav: wcFavOnly(), part: Pl ? S.wcPart : "", max: 60 }).rows;
      wcAdd(RR.filter(function (x) { return !wcIn(wcKey(x.ex, x.form)); }).map(function (x) { return wcPoseItem(x.ex, x.form); })); return;
    }
    else if (act === "wcaddex") { var hk = woName(v), hx = WC.items.filter(function (y) { return y.key === hk; })[0]; if (hx && !WOGO.doneOf(WC, hx.id).length && !(r && r.cur === hx.id)) { WC.items = WC.items.filter(function (y) { return y !== hx; }); wcSave(); wcPaintAll(); return; } else if (!hx) { wcAdd([wcMake(hk, { sets: WOPLAN.DEF_SETS, kg: woKgOf(hk) })]); render(); return; } }
    else if (act === "wcaddnew") { var nn = woName(WOPLAN.clean(fv("f-wc-new", ""))); if (!nn) { S.wcMsg = { t: "운동 이름을 써 주세요", bad: true }; wcPaintAll(); return; } delete S.fd["f-wc-new"]; var ni0 = document.getElementById("f-wc-new"); if (ni0) ni0.value = ""; wcAdd([wcMake(nn, { sets: WOPLAN.DEF_SETS, kg: woKgOf(nn) })]); return; }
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
      else if (v === "kg") it.kg = WOGO.clampKg(it.kg + n);
      wcSave();
    }
    else if (act === "wcundolist") { var m = S.wcMsg; S.wcMsg = null; if (m && m.undo) { WC = WOGO.norm(JSON.parse(m.undo), TODAY); wcSave(); } }
    else if (act === "wcclear") { var back2 = JSON.stringify(WC); WC = WOGO.blank(TODAY); wcSave(); S.wcMsg = { t: "오늘 세기 목록을 비웠어요 (기록은 그대로)", undo: back2 }; }
    else if (act === "wcsavefavtg") { S.wcSaveFav = S.wcSaveFav === false; }
    else if (act === "wcplan") {   /* 오늘 계획만 이 구성으로 — 저장한 루틴은 그대로 */
      if (!wcCanWrite() || !WC.items.length) return;
      var p0 = wplPlan(TODAY), its = WOPLAN.ofSession(WC.items);
      S.wplUndo = { kind: "plan", day: TODAY, plan: p0, text: p0 ? "오늘 계획을 이 구성으로 바꿨어요 (저장한 루틴은 그대로)" : "오늘 계획으로 넣었어요" };
      wplPut({ items: its, name: WC.name || "", src: WC.src || "", startedAt: p0 ? p0.startedAt : "" }, TODAY);
      S.wcMsg = { t: "오늘 계획을 이 " + its.length + "개 구성으로 정했어요 — 저장한 루틴은 그대로예요 (아래 📋 칸에서 되돌리기)" }; render(); return;
    }
    else if (act === "wcsave") {   /* 💾 새 루틴으로 저장 — 늘 새 id · 새 이름(같은 이름이면 거절 — 원본 보존), ★ 고른 대로 */
      var name = WOPLAN.clean(fv("f-wc-name", "")), its2 = WOPLAN.ofSession(WC.items);
      var res = WOPLAN.saveNew(S.wplList, name, its2, S.wcSaveFav !== false);
      if (res.err) {
        S.wcMsg = { t: res.err === "name" ? "루틴 이름을 써 주세요" : res.err === "taken" ? "「" + name + "」 이름의 루틴이 이미 있어요 — 다른 이름으로 저장해요" + (wcSrcOf() && WOPLAN.nameTaken([wcSrcOf()], name, "") ? " (고친 대로 바꾸려면 「덮어쓰기」)" : "") : res.err === "full" ? "저장한 루틴은 " + WOPLAN.MAX_LIST + "개까지예요 — 안 쓰는 루틴을 지워 주세요" : "담은 운동이 없어요", bad: true };
        render(); if (res.err === "name" || res.err === "taken") { var ni = document.getElementById("f-wc-name"); if (ni) ni.focus(); } return;
      }
      var pr = wplListSave(res.list, "");
      if (!pr) { S.wcMsg = { t: "저장한 루틴을 아직 못 읽었어요 — 잠시 뒤 다시 눌러 주세요", bad: true }; render(); return; }
      delete S.fd["f-wc-name"];
      pr.then(function (ok) { if (!ok) { S.wcMsg = { t: "루틴을 저장하지 못했어요 — 연결을 확인하고 다시 눌러 주세요", bad: true }; render(); return; } WC.src = res.id; WC.name = name; wcSave(); S.wcMsg = { t: (S.wcSaveFav !== false ? "★ " : "") + "「" + name + "」 루틴으로 저장했어요 — 운동 자세 앱 카운팅에도 떠요" }; render(); });
      return;
    }
    else if (act === "wcover") {   /* 불러온 루틴을 지금 목록으로 바꾸기 — 두 번 눌러 · 되돌리기 */
      var so = wcSrcOf(); if (!so || !wcOverOk()) return;
      if (S.wcAsk !== "over") { S.wcAsk = "over"; S.wcMsg = { t: "한 번 더 누르면 「" + so.name + "」 루틴을 지금 목록(" + WC.items.length + "개)으로 바꿔요 — 이름 · ★ 그대로, 되돌릴 수 있어요" }; render(); return; }
      S.wcAsk = "";
      var prevL = S.wplList, nx3 = WOPLAN.overwrite(S.wplList, so.id, WOPLAN.ofSession(WC.items)); if (!nx3) return;
      var po = wplListSave(nx3, ""); if (!po) { S.wcMsg = { t: "저장한 루틴을 아직 못 읽었어요 — 잠시 뒤 다시 눌러 주세요", bad: true }; render(); return; }
      po.then(function (ok) { S.wcMsg = ok ? { t: "「" + so.name + "」 루틴을 고친 대로 바꿨어요", rundo: JSON.stringify(prevL) } : { t: "루틴을 바꾸지 못했어요 — 원래 그대로예요", bad: true }; render(); });
      return;
    }
    else if (act === "wcrundo") { var mm = S.wcMsg; S.wcMsg = null; if (mm && mm.rundo) { var pu = wplListSave(JSON.parse(mm.rundo), ""); if (pu) pu.then(function (ok) { S.wcMsg = { t: ok ? "루틴을 되돌렸어요" : "되돌리지 못했어요 — 연결을 확인해 주세요", bad: !ok }; render(); }); } }
    else if (act === "wcrfav") {   /* 저장한 루틴 ★ 켜고 끄기 — 그 줄 fav 만(운동 · 이름 · 차례 그대로) */
      var rr = S.wplList.filter(function (x) { return x.id === v; })[0]; if (!rr) return;
      var pf3 = wplListSave(WOPLAN.setFav(S.wplList, v, !rr.fav), "");
      if (!pf3) { S.wcMsg = { t: "저장한 루틴을 아직 못 읽었어요 — 잠시 뒤 다시 눌러 주세요", bad: true }; render(); return; }
      pf3.then(function (ok) { S.wcMsg = ok ? { t: rr.fav ? "「" + rr.name + "」 ★ 를 뺐어요" : "★ 「" + rr.name + "」 — 맨 앞에 떠요 (운동 자세 앱에도)" } : { t: "★ 를 바꾸지 못했어요", bad: true }; render(); });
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
