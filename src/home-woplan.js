  /* 📋 운동 루틴 먼저 정하기 — 홈 「운동」 칸 맨 위 (2026-12-21 동욱 「운동할때 운동 루틴 먼저정하고 하는것도 좋은 거같아」).
     계산은 src/workout-plan.js WOPLAN, 여기는 화면 · 저장. 운동 · 순서 · 목표 세트는 사람이 정한다(추천 · 처방 없음).
     · 오늘 계획 checks/<날짜>.woPlan — saveDay 로만 쓴다(날짜 문서를 서버에서 읽기 전엔 안 씀). 세트 기록(notes.workout) · 완료(items.workout)는 건드리지 않는다.
     · 저장한 루틴 marks/woplans — 서버에서 한 번 읽은 뒤에만 쓰고(S.wplReady), 못 쓰면 앞 목록으로 되돌린다. 실패한 값이 받침 사본으로 다시 와도 안 보인다(S.wplBad).
     · 시작은 시작 시각만 남기고 다음 운동을 아래 기록 칸에 골라 준다 — 세트는 지금처럼 「세트 추가」를 눌러야 생긴다.
     · 고치던 계획(S.wplEd)은 이 기기에만 잠깐 둔다(새로고침해도 이어 씀). 취소하면 버리고, 계획 바꾸기 · 지우기 · 시작 · 루틴 지우기는 「되돌리기」 한 번. */
  var WPL_KEY = "brainy-wpled";
  S.wplList = []; S.wplKeep = { rtFav: [] }; S.wplReady = false; S.wplErr = false; S.wplBusy = false; S.wplBad = null; S.wplEd = null; S.wplUndo = null; S.wplMsg = null; S.wplAsk = null; S.wplMore = false;
  (function () {
    try {
      var x = JSON.parse(localStorage.getItem(WPL_KEY) || "null");
      if (x && typeof x.day === "string" && /^(today|new|edit)$/.test(x.mode) && Array.isArray(x.items)) { S.wplEd = { day: x.day, mode: x.mode, id: String(x.id || ""), src: String(x.src || ""), name: String(x.name || ""), items: WOPLAN.items(x.items), adding: false }; }
    } catch (e) {}
  })();
  /* 이름 칸 글(S.fd)은 날짜를 바꾸면 지워지므로 고치던 칸(S.wplEd.name)에도 들고 있는다 */
  function wplEdKeep() { if (S.wplEd && S.fd["f-wpl-name"] != null) S.wplEd.name = String(S.fd["f-wpl-name"]); try { if (S.wplEd) localStorage.setItem(WPL_KEY, JSON.stringify(S.wplEd)); else localStorage.removeItem(WPL_KEY); } catch (e) {} }
  function wplSnap(s) {
    var live = !(s.metadata && s.metadata.fromCache), doc = s.exists ? s.data() : null, l = WOPLAN.list(doc, woName), sig = JSON.stringify(l);
    if (live) { S.wplReady = true; S.wplErr = false; }
    if (S.wplBusy) return;
    if (S.wplBad) { if (sig === S.wplBad) { softRender(); return; } if (live) S.wplBad = null; }
    S.wplList = l; S.wplKeep = WOPLAN.keep(doc); softRender();
  }
  function wplListOk() { return !!S.db && !S.readOnly && S.wplReady && !S.wplBusy; }
  /* 저장한 루틴 목록 쓰기 — 실패하면 앞 목록 · 고치던 칸(back)으로 되돌린다. keep = ★ 습관 루틴 목록을 바꿀 때만(없으면 읽은 그대로) */
  function wplListSave(next, okMsg, back, keep) {
    if (!wplListOk()) return false;
    var prev = S.wplList, prevK = S.wplKeep, body = WOPLAN.toDoc(next, "", keep || S.wplKeep);
    S.wplList = next; if (keep) S.wplKeep = keep; S.wplBusy = true; S.wplBad = null; render();
    /* 돌려주는 약속 — 저장되면 true, 못 하면 false(되돌린 뒤) */
    return S.db.doc("marks/woplans").set(body).then(function () { S.wplBusy = false; if (okMsg) S.wplMsg = { t: okMsg }; softRender(); return true; }, function () {
      S.wplBusy = false; S.wplBad = JSON.stringify(WOPLAN.list(body, woName)); S.wplList = prev; S.wplKeep = prevK; S.wplUndo = null;
      if (back) { S.wplEd = back; wplEdKeep(); }
      S.wplMsg = { t: "저장하지 못했어요 — 인터넷을 확인하고 다시 눌러 주세요. 저장한 루틴은 앞 상태 그대로예요", bad: true }; render(); return false;
    });
  }
  function wplPlan(dk) { return WOPLAN.plan(curDay(dk).woPlan, woName); }
  /* 오늘 계획 쓰기 — p 가 null 이면 계획만 지운다(세트 기록은 그대로) */
  function wplPut(p, dk) { saveDay(function (b) { if (p) b.woPlan = { items: p.items, name: p.name || "", src: p.src || "", startedAt: p.startedAt || "", at: new Date().toISOString() }; else delete b.woPlan; }, false, dk); }
  function wplSum(items) { return items.map(function (x) { return x.ex + " " + x.sets; }).join(" · "); }
  /* 아래 기록 칸에서 그 운동을 고른다 — 세트는 만들지 않는다 */
  function wplPick(ex) {
    var o = woDraft(); if (o.ex !== ex) woPick(o, ex); S.woEd = null; render();
    setTimeout(function () { var el = document.getElementById("wo-cur"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start", behavior: "smooth" }); }, 0);
  }
  function wplSaved(w, canUse) {
    var dis = w ? "" : " disabled", lok = wplListOk() ? "" : " disabled";
    if (!S.wplReady) return '<p class="small muted" role="status">' + (S.wplErr ? "저장한 루틴을 읽지 못했어요 — 인터넷을 확인하고 새로고침해 주세요. 오늘 계획은 그대로 정할 수 있어요." : "저장한 루틴을 서버에서 읽는 중이에요…") + "</p>";
    var h = S.wplList.length ? '<p class="wo-lbl">저장한 루틴 <span class="small muted">· ★ 한 루틴은 「바로 세기」 맨 앞</span></p><div class="wpl-saved">' + WOPLAN.favFirst(S.wplList).map(function (r) {
      return '<div class="wpl-sr">' + (canUse ? '<button class="wpl-use" data-act="wpluse" data-v="' + esc(r.id) + '"' + dis + ' aria-label="' + esc(r.name) + ' 루틴을 오늘 계획으로"><b>▶ ' + esc(r.name) + '</b><span class="small muted">' + esc(wplSum(r.items)) + "세트</span></button>" : '<span class="wpl-use"><b>' + esc(r.name) + '</b><span class="small muted">' + esc(wplSum(r.items)) + "세트</span></span>") +
        '<button class="btn quiet wpl-pen wpl-star' + (r.fav ? " on" : "") + '" data-act="wplfav" data-v="' + esc(r.id) + '" aria-pressed="' + !!r.fav + '"' + lok + ' aria-label="' + esc(r.name) + ' 루틴 즐겨찾기">' + (r.fav ? "★" : "☆") + "</button>" +
        '<button class="btn quiet wpl-pen" data-act="wpledit" data-v="' + esc(r.id) + '"' + lok + ' aria-label="' + esc(r.name) + ' 루틴 고치기 · 지우기">✏</button></div>';
    }).join("") + "</div>" : "";
    return h + '<div class="wpl-acts"><button class="btn" data-act="wplnew" data-v="new"' + lok + ">＋ 새 루틴 만들기</button></div>";
  }
  function wplNote() {
    var u = S.wplUndo, m = S.wplMsg;
    if (u && u.day === dayKey()) return '<div class="wpl-note" role="status"><span>' + esc(u.text) + '</span><button class="btn quiet" data-act="wplundo"' + (u.kind === "list" && !wplListOk() ? " disabled" : "") + ">되돌리기</button></div>";
    return m ? '<p class="small wpl-msg' + (m.bad ? " bad" : "") + '" role="' + (m.bad ? "alert" : "status") + '">' + esc(m.t) + "</p>" : "";
  }
  function wplEditor(ed, w, p) {
    var dis = w ? "" : " disabled", today = ed.mode === "today", lok = wplListOk() ? "" : " disabled", hist = woHist();
    var title = today ? (p ? "오늘 계획 고치기" : "오늘 할 운동 정하기") : ed.mode === "new" ? "새 루틴 만들기" : "루틴 고치기";
    var h = '<div class="wpl-h"><b>📋 ' + title + '</b><span class="small muted">운동을 눌러 넣고, 차례와 목표 세트를 정해요</span></div>';
    h += inp("f-wpl-name", today ? "루틴 이름 (루틴으로 저장할 때만)" : "루틴 이름 (예: 풀 데이)", ed.name || "", "text", w);
    h += !ed.items.length ? '<p class="small muted">아직 고른 운동이 없어요 — 아래에서 눌러 넣어요.</p>' : '<ol class="wpl-ed">' + ed.items.map(function (x, i) {
      return '<li class="wpl-er"><span class="wpl-en"><span class="num">' + (i + 1) + ".</span> " + esc(x.ex) + '</span><span class="wpl-st"><button class="wo-pm" data-act="wplsets" data-i="' + i + '" data-v="-1"' + dis + ' aria-label="' + esc(x.ex) + ' 세트 하나 빼기">−</button><output class="num">' + x.sets + '세트</output><button class="wo-pm" data-act="wplsets" data-i="' + i + '" data-v="1"' + dis + ' aria-label="' + esc(x.ex) + ' 세트 하나 더하기">＋</button></span>' +
        '<span class="wpl-mv"><button class="wo-pm" data-act="wplmove" data-i="' + i + '" data-v="-1"' + (w && i > 0 ? "" : " disabled") + ' aria-label="' + esc(x.ex) + ' 앞으로">↑</button><button class="wo-pm" data-act="wplmove" data-i="' + i + '" data-v="1"' + (w && i < ed.items.length - 1 ? "" : " disabled") + ' aria-label="' + esc(x.ex) + ' 뒤로">↓</button><button class="wo-pm" data-act="wpldrop" data-i="' + i + '"' + dis + ' aria-label="' + esc(x.ex) + ' 빼기">✕</button></span></li>';
    }).join("") + "</ol>";
    h += '<p class="wo-lbl">운동 넣기 · 빼기</p><div class="wo-grid" role="group" aria-label="계획에 넣을 운동">' + hist.order.map(function (x) {
      var on = ed.items.some(function (y) { return y.ex === x; });
      return '<button class="wo-b" data-act="wpltog" data-v="' + esc(x) + '" aria-pressed="' + on + '"' + dis + ">" + (on ? "✓ " : "") + esc(x) + "</button>";
    }).join("") + '<button class="wo-b add" data-act="wpladd"' + dis + ">＋ 다른 운동</button></div>";
    if (ed.adding) h += '<div class="two" style="grid-template-columns:1fr auto">' + inp("f-wpl-new", "운동 이름", "", "text", w) + '<button class="btn primary" data-act="wpladdok"' + dis + ">넣기</button></div>";
    var none = ed.items.length ? "" : " disabled";
    if (today) h += '<div class="wpl-acts end"><button class="btn" data-act="wplcancel">취소</button><button class="btn" data-act="wplsaveas"' + (lok || none) + ">루틴으로 저장</button><button class=\"btn primary\" data-act=\"wplok\"" + (dis || none) + ">오늘 계획으로 ✓</button></div>";
    else {
      var asking = ed.mode === "edit" && S.wplAsk === ed.id;
      h += '<div class="wpl-acts end"><button class="btn" data-act="wplcancel">취소</button>' + (ed.mode === "edit" ? '<button class="btn' + (asking ? " danger" : "") + '" data-act="wpldel"' + lok + ">" + (asking ? "정말 지우기" : "🗑 지우기") + "</button>" : "") + '<button class="btn primary" data-act="wplsave"' + (lok || none) + ">저장</button></div>";
      if (asking) h += '<p class="small muted" role="status">한 번 더 누르면 이 루틴을 지워요 (지난 기록 · 오늘 계획은 그대로).</p>';
    }
    return h;
  }
  function wplView(p, d, w) {
    var dis = w ? "" : " disabled", es = woEntries(d.notes.workout), pr = WOPLAN.progress(p, es), started = !!p.startedAt, today = dayKey() === TODAY, nx = pr.next >= 0 ? pr.rows[pr.next] : null;
    var h = '<div class="wpl-h"><b>📋 ' + (p.name ? esc(p.name) : (today ? "오늘" : "이날") + " 운동 계획") + '</b><span class="pill' + (started ? " accent" : "") + '">' + (started ? esc(WOPLAN.hm(p.startedAt)) + " 시작" : "시작 전") + "</span></div>";
    var pct = pr.totalSets ? Math.round(pr.doneSets / pr.totalSets * 100) : 0;
    h += '<div class="wpl-m"><div class="meter" role="progressbar" aria-label="계획한 세트 중 한 세트" aria-valuemin="0" aria-valuemax="' + pr.totalSets + '" aria-valuenow="' + pr.doneSets + '"><i style="width:' + pct + '%"></i></div><span class="small"><b class="num">' + pr.doneSets + "/" + pr.totalSets + "</b>세트 · 운동 " + pr.doneEx + "/" + pr.rows.length + "</span></div>";
    h += '<ol class="wpl-list">' + pr.rows.map(function (r, i) {
      var isNext = i === pr.next;
      return '<li><button class="wpl-row' + (isNext ? " next" : "") + (r.full ? " full" : "") + '" data-act="wplgo" data-v="' + esc(r.ex) + '"' + dis + ' aria-label="' + esc(r.ex) + " 계획 " + r.sets + "세트 중 " + r.done + "세트 했어요" + (isNext ? " · 다음 운동" : "") + ' — 아래 기록 칸에서 고르기">' +
        '<span class="wpl-i" aria-hidden="true">' + (r.full ? "✓" : isNext && started ? "▶" : i + 1) + '</span><span class="wpl-n">' + esc(r.ex) + (isNext && started ? " <small>다음</small>" : "") + '</span><span class="wpl-c num">' + r.done + "/" + r.sets + "세트</span></button></li>";
    }).join("") + "</ol>";
    if (pr.extra.length) h += '<p class="small muted">계획 밖에 한 운동: ' + pr.extra.map(function (x) { return esc(x.ex) + " " + x.n + "세트"; }).join(" · ") + "</p>";
    if (!nx) h += '<p class="wpl-fin" role="status">✓ 계획한 운동을 다 했어요 — 더 한 세트도 아래에서 그대로 기록돼요</p>';
    else if (!started && today) h += '<button class="wo-b go wpl-go" data-act="wplstart"' + dis + ">▶ 운동 시작 — " + esc(nx.ex) + "부터</button>";
    else if (started) h += '<button class="wo-b go wpl-go" data-act="wplgo" data-v="' + esc(nx.ex) + '"' + dis + ">다음: " + esc(nx.ex) + " 기록하기 (" + (nx.done + 1) + "/" + nx.sets + "세트째)</button>";
    h += '<p class="small muted">' + (started ? "세트는 아래에서 「세트 추가」를 눌러야 기록돼요. 줄을 누르면 그 운동을 골라 줘요." : "시작을 눌러도 세트는 생기지 않아요 — 첫 운동을 아래 기록 칸에 골라 줘요.") + "</p>";
    h += '<div class="wpl-acts"><button class="btn" data-act="wpledit" data-v=""' + dis + '>✏ 계획 고치기</button><button class="btn" data-act="wplclear"' + dis + '>계획 지우기</button><button class="btn quiet" data-act="wplmore" aria-expanded="' + !!S.wplMore + '">저장한 루틴 ' + (S.wplMore ? "▴" : "▾") + "</button></div>";
    if (S.wplMore) h += wplSaved(w, true);
    return h;
  }
  function wplCard(d, w) {
    var ed = S.wplEd && S.wplEd.day === dayKey() ? S.wplEd : null, p = WOPLAN.plan(d.woPlan, woName), h = '<section class="wpl" id="wo-plan" aria-label="운동 루틴">';
    if (ed) h += wplEditor(ed, w, p);
    else if (p) h += wplView(p, d, w);
    else h += '<div class="wpl-h"><b>📋 ' + (dayKey() === TODAY ? "오늘" : "이날") + ' 운동 루틴</b><span class="small muted">먼저 정해 두면 다음 운동과 진행을 짚어 줘요 · 안 정하고 아래에서 바로 기록해도 돼요</span></div>' +
      '<div class="wpl-acts"><button class="btn primary" data-act="wplnew" data-v="today"' + (w ? "" : " disabled") + ">＋ " + (dayKey() === TODAY ? "오늘" : "이날") + " 할 운동 정하기</button></div>" + wplSaved(w, true);
    return h + wplNote() + "</section>";
  }
  function wplEdOpen(mode, id, items, name, src) { S.wplEd = { day: dayKey(), mode: mode, id: id || "", src: src || "", name: name || "", items: items.map(function (x) { return { ex: x.ex, sets: x.sets }; }), adding: false }; delete S.fd["f-wpl-name"]; delete S.fd["f-wpl-new"]; S.wplAsk = null; }
  function wplName() { return WOPLAN.clean(fv("f-wpl-name", (S.wplEd && S.wplEd.name) || "")); }
  function wplAct(act, t) {
    var v = t.getAttribute("data-v") || "", i = +t.getAttribute("data-i"), ed = S.wplEd && S.wplEd.day === dayKey() ? S.wplEd : null, dk = dayKey(), p = wplPlan(dk);
    if (act !== "wplundo") S.wplUndo = null;
    S.wplMsg = null;
    if (act !== "wpldel") S.wplAsk = null;
    if (act === "wplnew") wplEdOpen(v === "new" ? "new" : "today", "", v === "today" && p ? p.items : [], v === "today" && p ? p.name : "", v === "today" && p ? p.src : "");
    else if (act === "wpledit") {
      if (!v) { if (p) wplEdOpen("today", "", p.items, p.name, p.src); }
      else { var r = S.wplList.filter(function (x) { return x.id === v; })[0]; if (r && wplListOk()) wplEdOpen("edit", r.id, r.items, r.name, ""); }
    }
    else if (act === "wplmore") S.wplMore = !S.wplMore;
    else if (act === "wplfav") {   /* ★ 루틴 즐겨찾기 — 그 줄의 fav 만 바꾼다(운동 · 이름 · 차례 그대로) */
      var rf = S.wplList.filter(function (x) { return x.id === v; })[0]; if (!rf) return;
      var on = !rf.fav;
      wplListSave(S.wplList.map(function (x) { if (x.id !== v) return x; var y = Object.assign({}, x); if (on) y.fav = true; else delete y.fav; return y; }), on ? "★ 「" + rf.name + "」 — 즐겨찾기 루틴이에요 (바로 세기 맨 앞)" : "「" + rf.name + "」 즐겨찾기를 뺐어요");
      return;
    }
    else if (act === "wpluse") {
      var ru = S.wplList.filter(function (x) { return x.id === v; })[0]; if (!ru) return;
      S.wplUndo = { kind: "plan", day: dk, plan: p, text: p ? "오늘 계획을 「" + ru.name + "」로 바꿨어요" : "「" + ru.name + "」을 오늘 계획으로 넣었어요" }; S.wplMore = false;
      wplPut({ items: ru.items, name: ru.name, src: ru.id, startedAt: p ? p.startedAt : "" }, dk); return;
    }
    else if (act === "wplgo") { wplPick(v); return; }
    else if (act === "wplstart") {
      if (!p || dk !== TODAY || p.startedAt) return;
      S.wplUndo = { kind: "plan", day: dk, plan: p, text: "운동을 시작했어요 (세트는 아직 없어요)" };
      wplPut(Object.assign({}, p, { startedAt: new Date().toISOString() }), dk);
      var nx = WOPLAN.progress(p, woEntries(curDay(dk).notes.workout)); if (nx.next >= 0) wplPick(nx.rows[nx.next].ex);
      return;
    }
    else if (act === "wplclear") { if (!p) return; S.wplUndo = { kind: "plan", day: dk, plan: p, text: "오늘 계획을 지웠어요 (기록한 세트는 그대로)" }; wplPut(null, dk); return; }
    else if (act === "wplundo") {
      var u = S.wplUndo; S.wplUndo = null; if (!u || u.day !== dk) { render(); return; }
      if (u.kind === "plan") { wplPut(u.plan, u.day); return; }
      if (u.kind === "list") { var lst = S.wplList.filter(function (x) { return x.id !== u.item.id; }); lst.splice(Math.min(u.idx, lst.length), 0, u.item); wplListSave(lst, "「" + u.item.name + "」 루틴을 되살렸어요"); return; }
    }
    else if (!ed) { render(); return; }
    else if (act === "wpltog") ed.items = WOPLAN.toggle(ed.items, woName(v), WOPLAN.DEF_SETS);
    else if (act === "wplsets") ed.items = WOPLAN.setSets(ed.items, i, +v);
    else if (act === "wplmove") ed.items = WOPLAN.move(ed.items, i, +v);
    else if (act === "wpldrop") ed.items = WOPLAN.drop(ed.items, i);
    else if (act === "wpladd") ed.adding = !ed.adding;
    else if (act === "wpladdok") {
      var nm = woName(WOPLAN.clean(S.fd["f-wpl-new"] || "")); if (!nm) return;
      delete S.fd["f-wpl-new"]; ed.adding = false;
      if (!ed.items.some(function (x) { return x.ex === nm; })) ed.items = WOPLAN.toggle(ed.items, nm, WOPLAN.DEF_SETS);
      if (woAll().indexOf(nm) < 0) woMarksSave(function (m) { m.ex.push(nm); });
    }
    else if (act === "wplcancel") { S.wplEd = null; delete S.fd["f-wpl-name"]; delete S.fd["f-wpl-new"]; S.wplMsg = { t: "취소했어요 — 저장된 계획 · 루틴은 그대로예요" }; }
    else if (act === "wplok") {
      if (!ed.items.length) return;
      var np = { items: ed.items, name: wplName(), src: ed.src || "", startedAt: p ? p.startedAt : "" };
      S.wplEd = null; delete S.fd["f-wpl-name"]; wplEdKeep();
      S.wplUndo = p && !(WOPLAN.same(p.items, np.items) && p.name === np.name) ? { kind: "plan", day: dk, plan: p, text: "오늘 계획을 바꿨어요" } : null;
      if (!p) S.wplMsg = { t: "오늘 계획을 정했어요 — 준비되면 「운동 시작」을 눌러요" };
      wplPut(np, dk); return;
    }
    else if (act === "wplsaveas" || act === "wplsave") {
      var name = wplName(), back = JSON.parse(JSON.stringify(ed)), exc = ed.mode === "edit" ? ed.id : "";
      if (!ed.items.length) return;
      if (!name) { S.wplMsg = { t: "루틴 이름을 먼저 써 주세요", bad: true }; render(); var ni = document.getElementById("f-wpl-name"); if (ni) ni.focus(); return; }
      if (WOPLAN.nameTaken(S.wplList, name, exc)) { S.wplMsg = { t: "「" + name + "」 이름의 루틴이 이미 있어요 — 다른 이름을 써 주세요", bad: true }; render(); return; }
      back.name = name;
      if (ed.mode === "edit") {
        var nx2 = S.wplList.map(function (x) { return x.id === ed.id ? Object.assign({ id: x.id, name: name, items: ed.items, at: new Date().toISOString() }, x.fav ? { fav: true } : {}) : x; });
        S.wplEd = null; delete S.fd["f-wpl-name"]; wplEdKeep(); wplListSave(nx2, "「" + name + "」 루틴을 고쳤어요", back); return;
      }
      var id = WOPLAN.newId(S.wplList), add = S.wplList.concat([{ id: id, name: name, items: ed.items, at: new Date().toISOString() }]);
      if (act === "wplsave") { S.wplEd = null; delete S.fd["f-wpl-name"]; } else ed.src = id;
      wplEdKeep(); wplListSave(add, "「" + name + "」 루틴으로 저장했어요" + (act === "wplsaveas" ? " — 오늘 계획으로 쓰려면 「오늘 계획으로」를 눌러요" : ""), back); return;
    }
    else if (act === "wpldel") {
      if (ed.mode !== "edit") return;
      if (S.wplAsk !== ed.id) { S.wplAsk = ed.id; render(); return; }
      var idx = -1, item = null; S.wplList.forEach(function (x, k) { if (x.id === ed.id) { idx = k; item = x; } }); if (!item) return;
      var back2 = JSON.parse(JSON.stringify(ed)); back2.name = wplName();
      S.wplAsk = null; S.wplEd = null; delete S.fd["f-wpl-name"]; wplEdKeep();
      if (wplListSave(S.wplList.filter(function (x) { return x.id !== item.id; }), "", back2)) S.wplUndo = { kind: "list", day: dk, item: item, idx: idx, text: "「" + item.name + "」 루틴을 지웠어요 (오늘 계획 · 기록은 그대로)" };
      render(); return;
    }
    wplEdKeep(); render();
  }
