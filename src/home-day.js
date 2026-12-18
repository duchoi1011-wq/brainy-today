  /* ---------- 🗓 오늘 하루 — 말 한 문장으로 오늘을 세팅하고, 모든 열린 일을 한 줄로 (2026-12-18 동욱 「오늘 뭐 뭐 뭐 할 거야 어떻게 할 거야 라고
     지정을 하면 그냥 거기서 오늘 하루 프로젝트가 바로 세팅되게 … 모든 테스크들의 일렬로 정리가 되고 추천받은 거 내에서 내가 진행」).
     · 저장: day/<YYYY-MM-DD> 한 문서 { date, items: [{ id, text, raw, time, slot, dur, how, app, t3, task, src, state, at, startedAt, doneAt }], cur, carried, updatedAt }.
       서버에서 한 번 읽기 전엔 쓰지 않는다(앱 규칙 19) — 그 사이 누른 「세팅」은 글을 들고 있다가 읽히면 바로 넣는다. 실패하면 전 값으로 되돌리고 글은 남긴다.
       기기 사이는 다른 문서와 같은 받침(shim) 동기화. 볼트로는 보내지 않는다(태스크 상태 · 데일리 노트는 그대로 — 바꾸는 곳은 작업실 · 아침 계획).
     · 말 읽기는 day-parse.js(DAYP) — 돈 드는 AI 없음. 같은 일(이름이 거의 같거나 같은 태스크)은 다시 넣지 않고 「이미 있어요」, 미룬 것이면 다시 올린다.
       「…빼 · …내일로 · …끝냈어 · …지금 시작 · …4시로 옮겨」 는 있는 줄을 고친다. 열린 태스크와 이름이 맞으면 그 태스크와 잇는다(그 앱 · 작업실 · T3 길 그대로).
     · 한 줄 목록 = 오늘 넣은 일(말한 순서 · 시간 순) → 추천(아직 안 넣은 열린 태스크 · 오늘 계획 줄, 이유와 함께). 지금 = 시작한 일 › 고른 일 › 첫 줄.
       추천 근거는 볼트 데이터와 직접 정한 값뿐 — 오늘 계획 · 지금 할 한 가지(NX) · A/B · 진행 · 기한 · 다음 걸음. 끝 · 보류 · C · D · 오늘 체크한 일은 빼고 개수만.
     · 주소 #today/day 로 바로 이 칸(입력에 초점). ---------- */
  var DAY_REC_N = 5;
  var dayChain = Promise.resolve();
  function dayIso() { return new Date().toISOString(); }
  function dayOf() { var d = S.day; return d && d.date === TODAY ? d : null; }
  function dayItems() { var d = dayOf(); return (d && d.items) || []; }
  function dayPend(x) { return x.state !== "done" && x.state !== "later"; }
  function dayY() { var y = ymd(new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - 1)), d = S.dayYd; return d && d.date === y ? d : null; }
  function dayApps() { return appsAll().map(function (a) { return { key: a.key, name: a.name }; }); }
  function dayTask(it) { return it && it.task ? taskByName(it.task) : null; }
  function dayCur() {
    var L = dayItems().filter(dayPend), d = dayOf(), c = d && d.cur ? L.filter(function (x) { return x.id === d.cur; })[0] : null;
    return L.filter(function (x) { return x.state === "doing"; })[0] || c || L[0] || null;
  }

  /* 저장 — 문서 통째로(작은 문서), 한 번에 하나씩 차례로 */
  function dayWrite(mut, o) {
    o = o || {};
    if (!S.db || S.readOnly) { S.dayMsg = { t: "저장소에 연결되지 않아 바꾸지 못했어요", err: true }; render(); return false; }
    if (!S.dayReady) { S.dayMsg = { t: "아직 서버에서 오늘 하루를 못 읽어서 저장하지 않았어요 — 연결되면 다시 눌러 주세요", err: true }; render(); return false; }
    var before = dayOf() ? JSON.parse(JSON.stringify(dayOf())) : null;
    var next = before ? JSON.parse(JSON.stringify(before)) : { date: TODAY, items: [] };
    next.items = next.items || [];
    var r = mut(next); if (r === false) return false;
    next.updatedAt = dayIso(); next.date = TODAY;
    S.day = next; if (o.undo) S.dayUndo = before || { date: TODAY, items: [] };
    if (o.msg) S.dayMsg = o.msg;
    render();
    dayChain = dayChain.then(function () { return S.db.doc("day/" + TODAY).set(next); }).then(function () { S.daySaved = Date.now(); softRender(); }, function (e) {
      S.day = before; S.dayUndo = null; S.dayBad = Date.now();
      if (o.draft != null) S.dayDraft = o.draft;   /* 말한 글은 남겨 다시 누르면 되게 */
      S.dayMsg = { t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결") + ") — 잠시 뒤 다시 눌러 주세요", err: true };
      render();
    });
    return true;
  }

  /* 열린 태스크 — 끝이 아닌 것 전부(프로젝트 밖 · 미분류 포함) */
  function dayOpenTasks() { return S.main ? tasksAll().filter(function (t) { return stLive(t) !== "done"; }) : []; }

  /* 넣을 자리 — 「먼저」는 남은 일 맨 앞, 「마지막」은 끝, 시간이 있으면 시간 있는 남은 일 사이에서 그 시간 순, 아니면 끝 */
  function dayInsertAt(items, it) {
    var pend = function (x) { return dayPend(x); };
    if (it.pos === "first") { for (var i = 0; i < items.length; i++) if (pend(items[i])) return i; return items.length; }
    if (it.pos === "last") return items.length;
    var m = DAYP.sortMin(it); if (m == null) return items.length;
    for (var j = 0; j < items.length; j++) { var mj = DAYP.sortMin(items[j]); if (pend(items[j]) && mj != null && mj > m) return j; }
    return items.length;
  }
  function dayFind(items, text) { return DAYP.best(text, items, function (x) { return x.text + (x.task && x.task !== x.text ? " " + x.task : ""); }, 0.6); }
  function dayFindDup(items, c, task) {
    if (task) { var byT = items.filter(function (x) { return x.task === task.key; })[0]; if (byT) return byT; }
    return DAYP.best(c.text, items, function (x) { return x.text; }, 0.82);
  }
  function dayLinkTask(text) {
    var L = dayOpenTasks(); if (!L.length || String(text || "").replace(/\s/g, "").length < 2) return null;
    return DAYP.best(text, L, function (t) { return t.title; }, 0.72);
  }
  function dayNew(c, task, src) {
    var tk = task || null;
    return { id: "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: c.text || (tk ? tk.title : ""), raw: c.raw || "", time: c.time || "", slot: c.slot || "", dur: +c.dur || 0,
      how: c.how || "", app: c.app || "", t3: !!c.t3, task: tk ? tk.key : "", src: src || "말", state: "todo", at: dayIso() };
  }
  function dayFields(x, c) {
    var ch = [];
    if (c.time && c.time !== x.time) { x.time = c.time; ch.push(c.time); }
    if (c.slot && !c.time && c.slot !== x.slot) { x.slot = c.slot; x.time = ""; ch.push(c.slot); }
    if (c.dur && c.dur !== x.dur) { x.dur = c.dur; ch.push(DAYP.fmtDur(c.dur)); }
    if (c.how && c.how !== x.how) { x.how = c.how; ch.push(c.how); }
    if (c.app && c.app !== x.app) { x.app = c.app; ch.push((appByKey(c.app) || {}).name || c.app); }
    if (c.t3 && !x.t3) { x.t3 = true; ch.push("T3"); }
    return ch;
  }
  /* 말 한 덩이 적용 — 보고 { add, dup, link, chg, miss } 를 돌려준다 */
  function dayApply(next, cs) {
    var R = { add: [], dup: [], link: [], chg: [], miss: [] }, items = next.items;
    cs.forEach(function (c) {
      if (c.op === "add") {
        var tk = dayLinkTask(c.text), dup = dayFindDup(items, c, tk);
        if (dup) {
          var ch = dayFields(dup, c);
          if (dup.state === "later") { dup.state = "todo"; R.chg.push(dup.text + " 다시 올림"); }
          else if (ch.length) R.chg.push(dup.text + " → " + ch.join(" · "));
          else R.dup.push(dup.text);
          return;
        }
        var it = dayNew(c, tk, "말"); it.pos = c.pos;
        items.splice(dayInsertAt(items, it), 0, it); delete it.pos;
        R.add.push(it.text); if (tk) R.link.push(DAYP.norm(it.text) === DAYP.norm(tk.title) ? it.text : it.text + " → " + noT(tk.title));
        return;
      }
      var x = dayFind(items, c.find);
      if (!x && (c.op === "now" || c.op === "done" || c.op === "later")) {   /* 오늘 목록에 없으면 열린 태스크에서 찾아 넣고 그 상태로 */
        var t2 = dayLinkTask(c.find);
        if (t2) { x = dayNew({ text: noT(t2.title) }, t2, "말"); items.push(x); R.add.push(x.text); R.link.push(x.text); }
      }
      if (!x) { R.miss.push(c.raw); return; }
      if (c.op === "del") { items.splice(items.indexOf(x), 1); R.chg.push(x.text + " 뺌"); if (next.cur === x.id) next.cur = ""; }
      else if (c.op === "later") { x.state = "later"; R.chg.push(x.text + " 미룸"); }
      else if (c.op === "done") { x.state = "done"; x.doneAt = dayIso(); R.chg.push(x.text + " 끝"); }
      else if (c.op === "now") { dayStartIn(next, x); R.chg.push(x.text + " 시작"); }
      else if (c.op === "edit") { var ch2 = dayFields(x, c); R.chg.push(x.text + (ch2.length ? " → " + ch2.join(" · ") : " (바꿀 것을 못 읽었어요)")); if (c.time || c.slot) { items.splice(items.indexOf(x), 1); items.splice(dayInsertAt(items, x), 0, x); } }
    });
    return R;
  }
  function dayStartIn(next, x) {
    next.items.forEach(function (y) { if (y !== x && y.state === "doing") y.state = "todo"; });   /* 지금 하는 일은 하나 */
    x.state = "doing"; x.startedAt = x.startedAt || dayIso(); next.cur = x.id;
  }
  function daySay(text) {
    text = String(text || "").trim(); if (!text) return;
    if (S.db && !S.readOnly && !S.dayReady) { S.dayPendSay = text; S.dayMsg = { t: "서버에서 오늘 하루를 읽는 중 — 읽히면 바로 넣어요" }; render(); return; }
    var cs = DAYP.parse(text, { apps: dayApps() });
    if (!cs.length) { S.dayMsg = { t: "할 일을 못 읽었어요 — 「10시 운동 30분, 3시 광고 점검」처럼 써 주세요", err: true }; render(); return; }
    var R;
    var ok = dayWrite(function (next) { R = dayApply(next, cs); if (!R.add.length && !R.chg.length) return false; }, { undo: true, draft: text });   /* 이미 있는 것만이면 쓰지 않고 알림만 */
    if (!ok && !R) return;
    S.dayDraft = "";
    var bits = [];
    if (R.add.length) bits.push(R.add.length + "개 넣음");
    if (R.link.length) bits.push("열린 태스크와 이음: " + R.link.join(", "));
    if (R.chg.length) bits.push(R.chg.join(", "));
    if (R.dup.length) bits.push("이미 있어요: " + R.dup.join(", "));
    if (R.miss.length) bits.push("못 찾음: " + R.miss.join(", "));
    S.dayMsg = { t: bits.join(" · ") || "바뀐 것이 없어요", undo: !!(R.add.length || R.chg.length), err: !R.add.length && !R.chg.length && !R.dup.length };
    render();
    var el = document.getElementById("day-input"); if (el && window.matchMedia && !matchMedia("(pointer: coarse)").matches) el.focus();
  }

  /* 추천 — 아직 오늘에 안 넣은 열린 태스크 + 데일리 노트 오늘 계획 줄, 이유와 점수 */
  function dayRecs() {
    var items = dayItems(), inT = {}, inX = {};
    items.forEach(function (x) { if (x.task) inT[x.task] = 1; inX[DAYP.norm(x.text)] = 1; });
    var out = [], back = 0, skipped = [], pd = planDoneMap(), nx = nxHome(), nxk = nx && nx.it && nx.it.t ? nx.it.t.key : "", lv = liveOf();
    var planOf = {}; ((lv && lv.plan) || []).forEach(function (p, i) { if (p.task) planOf[tkey(p.task)] = { i: i, done: !!p.done }; });
    dayOpenTasks().forEach(function (t) {
      if (inT[t.key] || inX[DAYP.norm(t.title)]) return;
      if (nxSkip(t, pd)) {
        back++;
        var sw = [], sp = prioOf(t);
        if (stLive(t) === "hold") sw.push("보류");
        if (sp === "C" || sp === "D") sw.push(sp);
        if (pd[t.key]) sw.push("오늘 체크");
        if (stLive(t) !== "hold" && sp !== "C" && sp !== "D" && adBlock(t)) sw.push("앞 과 먼저");
        skipped.push({ key: t.key, text: noT(t.title), why: sw.length ? sw.join(" · ") : "추천 제외" });
        return;
      }
      var st = stLive(t), p = prioOf(t), why = [], sc = 0, pl = planOf[t.key];
      if (pl && !pl.done) { why.push("오늘 계획"); sc += 50; }
      if (t.key === nxk) { why.push("지금 할 한 가지"); sc += 40; }
      if (p === "A") { why.push("A 중요·급함"); sc += 30; } else if (p === "B") { why.push("B 중요·여유"); sc += 15; }
      if (st === "doing") { why.push("진행 중"); sc += 20; }
      if (/^\d{4}-\d\d-\d\d$/.test(t.due || "")) {
        var dd = daysBetween(TODAY, t.due);
        if (t.due < TODAY) { why.push("기한 " + daysBetween(t.due, TODAY) + "일 지남"); sc += 25; }
        else if (t.due === TODAY) { why.push("오늘 기한"); sc += 20; }
        else if (dd <= 3) { why.push("기한 " + md(t.due)); sc += 10; }
      }
      var n = nextOf(t); if (n && n.tx && !n.all) { sc += 3; }
      if (t.proj) sc += 1;
      out.push({ kind: "task", key: "t:" + t.key, t: t, text: noT(t.title), why: why, next: n && n.tx && !n.all ? noT(n.tx) : "", sc: sc });
    });
    ((lv && lv.plan) || []).forEach(function (p) {   /* 태스크 없는 오늘 계획 줄(직접 쓴 일) */
      if (p.done || p.task || inX[DAYP.norm(p.text)]) return;
      out.push({ kind: "plan", key: "p:" + p.key, text: noT(p.text), why: ["데일리 노트 오늘 계획"], next: "", sc: 45 });
    });
    out.sort(function (a, b) { return b.sc - a.sc || (a.t && b.t ? tSort(a.t, b.t) : 0); });
    return { list: out, back: back, skipped: skipped };
  }

  /* ---------- 그리기 ---------- */
  function dayMeta(x) {
    var a = x.app && appByKey(x.app), b = [];
    if (x.time) b.push('<span class="dq-tm num">' + esc(x.time) + "</span>"); else if (x.slot) b.push('<span class="dq-tm">' + esc(x.slot) + "</span>");
    if (x.dur) b.push('<span class="small muted">' + esc(DAYP.fmtDur(x.dur)) + "</span>");
    if (x.t3) b.push('<span class="pill">🧵 T3</span>');
    if (a) b.push('<span class="pill">' + esc(a.name) + "</span>");
    if (x.how) b.push('<span class="small muted">' + esc(x.how) + "</span>");
    var t = dayTask(x); if (t) b.push('<span class="small muted">태스크' + (t.proj ? " · " + esc(t.proj) : "") + "</span>");
    else if (x.task) b.push('<span class="small muted">태스크 · 목록에 없음</span>');
    return b.join(" ");
  }
  /* 이 줄을 어디서 하나 — 태스크면 그 앱의 그 자리(작업실 · 강의 · 광고 · 관제), 앱을 말했으면 그 앱 */
  function dayGo(x) {
    var t = dayTask(x);
    if (t) { if (appWait(t)) return null; var ta = taskApp(t); var a = x.app && appByKey(x.app); if (a && a.key !== ta.app.key) return { href: a.url, label: a.name }; return { href: appHref(ta.app, t), label: appLabel(ta.app, t) }; }
    var a2 = x.app && appByKey(x.app); return a2 ? { href: a2.url, label: a2.name } : null;
  }
  function dayNow(cur, w) {
    if (!cur) return "";
    var g = dayGo(cur), t = dayTask(cur), n = t && nextOf(t);
    var h = '<div class="dq-now" aria-label="지금 할 일"><p class="small muted">' + (cur.state === "doing" ? "▶ 지금 하는 중" + (cur.startedAt ? " · " + esc(whenKo(cur.startedAt)) + " 시작" : "") : "☀️ 지금 할 일") + "</p>";
    h += '<p class="stept">' + esc(noT(cur.text)) + "</p>";
    var m = dayMeta(cur); if (m) h += '<p class="dq-meta">' + m + "</p>";
    if (n && n.tx && !n.all) h += '<p class="small stepd"><b>▶ 다음</b> ' + esc(noT(n.tx)) + "</p>";
    h += '<div class="row dq-acts">';
    if (cur.state !== "doing") h += '<button type="button" class="btn primary" data-act="daystart" data-id="' + esc(cur.id) + '"' + (w ? "" : " disabled") + ">▶ 시작</button>";
    if (t && !g) h += goBtn(taskApp(t), t, "", "에서 진행 →");
    if (g) h += '<a class="btn' + (cur.state === "doing" ? " primary" : "") + '" href="' + esc(g.href) + '">' + esc(g.label) + "에서 진행 →</a>";
    h += '<button type="button" class="btn" data-act="daydone" data-id="' + esc(cur.id) + '"' + (w ? "" : " disabled") + ">✓ 완료</button>";
    h += '<button type="button" class="btn quiet" data-act="daylater" data-id="' + esc(cur.id) + '"' + (w ? "" : " disabled") + ">⏭ 미루기</button>";
    h += '<button type="button" class="btn quiet" data-act="daynext" data-id="' + esc(cur.id) + '"' + (w ? "" : " disabled") + ">다음 →</button>";
    return h + "</div></div>";
  }
  function dayRow(x, i, w, curId) {
    var on = !!(S.dayMore && S.dayMore[x.id]), ed = S.dayEdit === x.id, g = dayGo(x), t = dayTask(x), st = x.state || "todo";
    var h = '<li class="dq-r st-' + st + (x.id === curId ? " cur" : "") + '" data-id="' + esc(x.id) + '">';
    h += '<button type="button" class="dq-ck" data-act="daydone" data-id="' + esc(x.id) + '" aria-pressed="' + (st === "done") + '" aria-label="' + esc(x.text) + (st === "done" ? " 완료 취소" : " 완료") + '"' + (w ? "" : " disabled") + ">" + (st === "done" ? "✓" : '<span class="num">' + (i + 1) + "</span>") + "</button>";
    h += '<div class="dq-tx"><span class="dq-tl"><b>' + esc(noT(x.text)) + "</b>" + (st === "doing" ? '<span class="pill accent">하는 중</span>' : "") + '</span><span class="dq-meta">' + dayMeta(x) + "</span></div>";
    h += '<div class="dq-rb">' + (st === "todo" ? '<button type="button" class="btn quiet" data-act="daystart" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(x.text) + ' 시작">▶</button>' : "") +
      '<button type="button" class="btn quiet" data-act="daymore" data-id="' + esc(x.id) + '" aria-expanded="' + on + '" aria-label="' + esc(x.text) + ' 더 보기">⋯</button></div>';
    if (on) {
      h += '<div class="dq-more">';
      if (ed) {
        h += '<label class="small muted" for="day-ed-' + esc(x.id) + '">고치기 — 말하듯이 (예: 4시 30분 T3로)</label><input id="day-ed-' + esc(x.id) + '" class="dq-ed" data-dayed="' + esc(x.id) + '" value="' + esc(S.dayEdDraft != null ? S.dayEdDraft : DAYP.toLine(x, dayApps())) + '" autocomplete="off">' +
          '<div class="row"><button type="button" class="btn primary" data-act="dayedsave" data-id="' + esc(x.id) + '">저장</button><button type="button" class="btn quiet" data-act="dayedno">그만</button></div>';
      } else {
        if (t) h += taskBrief(t, taskApp(t));
        if (x.raw && x.raw !== x.text) h += '<p class="small muted">말한 것: 「' + esc(x.raw) + "」</p>";
        h += '<div class="row dq-acts">' + (g ? '<a class="btn" href="' + esc(g.href) + '">' + esc(g.label) + "에서 진행 →</a>" : "") +
          (t ? '<button type="button" class="btn quiet" data-act="daydetail" data-k="' + esc(t.key) + '">자세히 · T3 →</button>' : "") +
          (st === "later" ? '<button type="button" class="btn" data-act="dayback" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ">오늘로 다시</button>" : st !== "done" ? '<button type="button" class="btn quiet" data-act="daylater" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ">⏭ 미루기</button>" : "") +
          (dayPend(x) ? '<button type="button" class="btn quiet" data-act="dayup" data-id="' + esc(x.id) + '" aria-label="위로"' + (w ? "" : " disabled") + '>↑</button><button type="button" class="btn quiet" data-act="daydown" data-id="' + esc(x.id) + '" aria-label="아래로"' + (w ? "" : " disabled") + ">↓</button>" : "") +
          '<button type="button" class="btn quiet" data-act="dayed" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ">✏ 고치기</button>" +
          '<button type="button" class="btn quiet" data-act="daydel" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ">빼기</button></div>";
        if (t && st === "done") h += '<p class="small muted">오늘 목록에서만 끝으로 — 태스크 자체를 닫으려면 「' + esc(g ? g.label : "작업실") + "에서 진행」에서 끝내 주세요</p>";
      }
      h += "</div>";
    }
    return h + "</li>";
  }
  function dayRecRow(r, w) {
    var on = !!(S.dayMore && S.dayMore[r.key]), t = r.t, ta = t && taskApp(t);
    var h = '<li class="dq-r dq-rec" data-k="' + esc(r.key) + '"><span class="dq-ck dq-rk" aria-hidden="true">+</span><div class="dq-tx"><b>' + esc(r.text) + '</b><span class="dq-meta">' +
      (r.why.length ? '<span class="dq-why">' + esc(r.why.join(" · ")) + "</span>" : '<span class="small muted">' + esc(t ? t.group : "") + "</span>") + (r.next ? ' <span class="small muted">▶ ' + esc(clip(r.next, 60)) + "</span>" : "") + "</span></div>";
    h += '<div class="dq-rb"><button type="button" class="btn quiet" data-act="dayadd" data-k="' + esc(r.key) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(r.text) + ' 오늘에 넣기">넣기</button>' +
      '<button type="button" class="btn quiet" data-act="daypick" data-k="' + esc(r.key) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(r.text) + ' 바로 시작">▶</button>' +
      (t ? '<button type="button" class="btn quiet" data-act="daymore" data-id="' + esc(r.key) + '" aria-expanded="' + on + '" aria-label="' + esc(r.text) + ' 더 보기">⋯</button>' : "") + "</div>";
    if (on && t) h += '<div class="dq-more">' + taskBrief(t, ta) + '<div class="row dq-acts">' + goBtn(ta, t, "", "에서 진행 →") + '<button type="button" class="btn quiet" data-act="daydetail" data-k="' + esc(t.key) + '">자세히 · T3 →</button></div></div>';
    return h + "</li>";
  }
  function dayMic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    return SR ? '<button type="button" class="btn quiet dq-mic" data-act="daymic" aria-pressed="' + !!S.dayListen + '" aria-label="말로 넣기">' + (S.dayListen ? "■ 듣는 중" : "🎤 말하기") + "</button>" : "";
  }
  function daySection() {
    var w = S.db && !S.readOnly, items = dayItems(), pend = items.filter(dayPend), done = items.filter(function (x) { return x.state === "done"; }), later = items.filter(function (x) { return x.state === "later"; });
    var cur = dayCur(), R = S.main ? dayRecs() : { list: [], back: 0, skipped: [] }, yd = dayY(), d = dayOf();
    var h = '<section class="card brief dayp" id="today-day" aria-label="오늘 하루"><div class="progress-row"><div><h2>🗓 오늘 하루</h2>' +
      (items.length ? "" : '<p class="small muted">오늘 할 일을 한 문장으로 말하면 바로 순서대로 세팅돼요</p>') + "</div>" +
      (items.length ? '<span class="pill' + (done.length === items.length - later.length && done.length ? " good" : " accent") + '">✓ ' + done.length + "/" + (items.length - later.length) + "</span>" : "") + "</div>";
    h += dayNow(cur, w);
    h += '<div class="dq-in"><label class="sr" for="day-input">오늘 할 일 말하기</label><textarea id="day-input" class="grow" data-day="1" rows="2" enterkeyhint="done" placeholder="' + (items.length ? "✍ 더 넣거나 고치기 — 예: 5시에 장보기 추가, 운동은 빼, 광고 점검 4시로 옮겨" : "✍ 예: 10시에 운동 30분 하고, 점심 먹고 콘텐츠 대본 T3로 쓰고, 3시에 광고 점검, 저녁엔 단어 복습") + '">' + esc(S.dayDraft || "") + "</textarea>" +
      '<div class="row dq-inb">' + dayMic() + '<button type="button" class="btn primary" data-act="daysay"' + (w ? "" : " disabled") + ">" + (items.length ? "넣기 · 고치기" : "오늘 세팅") + "</button></div></div>";
    if (S.dayMsg && S.dayMsg.t) h += '<p class="small dq-msg' + (S.dayMsg.err ? " err" : "") + '" role="status">' + esc(S.dayMsg.t) + (S.dayMsg.undo && S.dayUndo ? ' <button type="button" class="more" data-act="dayundo">되돌리기</button>' : "") + "</p>";
    if (yd && !(d && d.carried)) {
      var left = (yd.items || []).filter(function (x) { return x.state !== "done"; }).filter(function (x) { return !DAYP.best(x.text, items, function (y) { return y.text; }, 0.82); });
      if (left.length) h += '<p class="small dq-carry">어제 못 한 일 ' + left.length + "개 — " + esc(left.slice(0, 3).map(function (x) { return noT(x.text); }).join(", ")) + (left.length > 3 ? " 외" : "") + ' <button type="button" class="btn quiet" data-act="daycarry"' + (w ? "" : " disabled") + ">오늘로 가져오기</button></p>";
    }
    if (pend.length) h += '<ol class="dq">' + pend.map(function (x, i) { return dayRow(x, i, w, cur && cur.id); }).join("") + "</ol>";
    var recs = R.list, top = recs.slice(0, DAY_REC_N), rest = recs.slice(DAY_REC_N);
    if (recs.length) {
      h += '<p class="small muted dq-rh">' + (pend.length ? "추천 · 아직 오늘에 안 넣은 열린 일" : "추천 · 지금 열린 일에서 고르기") + " — 넣기 또는 ▶ 바로 시작</p>";
      h += '<ol class="dq dq-recs">' + top.map(function (r) { return dayRecRow(r, w); }).join("") + "</ol>";
      if (rest.length) h += foldHtml("dayRest", "추천 더 보기 <span class=\"pill\">" + rest.length + "</span>", '<ol class="dq dq-recs">' + rest.map(function (r) { return dayRecRow(r, w); }).join("") + "</ol>", { flat: true });
    } else if (S.main && !pend.length) h += R.back ? '<p class="small muted">추천할 일이 없어요 — 추천에서 뺀 일 ' + R.back + '개는 아래에서 열 수 있어요. 위에 오늘 할 일을 말해도 돼요</p>' : '<p class="small muted">열린 태스크가 없어요 — 위에 오늘 할 일을 말해 주세요</p>';
    if (R.back) h += '<div class="small muted dq-back">' + foldHtml("daySkip", "추천에서 뺀 일 " + R.back + "개", '<ul class="dq dq-skip">' + (R.skipped || []).map(function (r) {
      return '<li class="dq-sk"><button type="button" class="btn quiet" data-act="daydetail" data-k="' + esc(r.key) + '"><b>' + esc(r.text) + '</b> <span class="small muted">· ' + esc(r.why) + "</span></button></li>";
    }).join("") + "</ul>", { flat: true }) + ' <a href="#work/tasks">모든 태스크 →</a></div>';
    if (done.length || later.length) h += foldHtml("dayDone", (done.length ? "끝낸 것 " + done.length : "") + (done.length && later.length ? " · " : "") + (later.length ? "미룬 것 " + later.length : ""), '<ol class="dq">' + later.concat(done).map(function (x, i) { return dayRow(x, i, w, ""); }).join("") + "</ol>", { flat: true });
    if (S.db && !S.dayReady && S.dbState === "ok") h += '<p class="small muted">오늘 하루를 서버에서 읽는 중 — 읽기 전엔 저장하지 않아요</p>';
    return h + "</section>";
  }

  /* ---------- 누르기 ---------- */
  function dayById(next, id) { return (next.items || []).filter(function (x) { return x.id === id; })[0] || null; }
  function dayRecByKey(k) { return dayRecs().list.filter(function (r) { return r.key === k; })[0] || null; }
  function dayAddRec(k, start) {
    var r = dayRecByKey(k); if (!r) return;
    dayWrite(function (next) {
      var x = dayNew({ text: r.text }, r.t || null, "추천");
      var pend = next.items.filter(dayPend);
      next.items.splice(start ? (pend.length ? next.items.indexOf(pend[0]) : next.items.length) : next.items.length, 0, x);
      if (start) dayStartIn(next, x);
    }, { undo: true, msg: { t: (start ? "시작: " : "넣음: ") + r.text, undo: true } });
  }
  var dayRec0 = null;
  function dayMicGo() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, ta = document.getElementById("day-input");
    if (!SR || !ta) { S.dayMsg = { t: "이 화면은 받아쓰기를 못 해요 — 키보드의 🎤 받아쓰기로 말해 주세요", err: true }; render(); return; }
    if (dayRec0) { try { dayRec0.stop(); } catch (e) {} dayRec0 = null; S.dayListen = false; render(); return; }
    var r = new SR(), base = ta.value; r.lang = "ko-KR"; r.interimResults = true; r.continuous = false;
    r.onresult = function (e) {
      var t = Array.prototype.map.call(e.results, function (x) { return x[0].transcript; }).join(" ");
      var el = document.getElementById("day-input"); S.dayDraft = (base ? base + " " : "") + t; if (el) { el.value = S.dayDraft; grow(el); }
    };
    r.onend = function () { dayRec0 = null; S.dayListen = false; render(); };
    r.onerror = function (e) { dayRec0 = null; S.dayListen = false; S.dayMsg = { t: "받아쓰기가 멈췄어요" + (e && e.error === "not-allowed" ? " — 마이크 권한을 허락해 주세요" : "") + " · 키보드 🎤 받아쓰기도 돼요", err: true }; render(); };
    dayRec0 = r; S.dayListen = true; render();
    try { r.start(); } catch (e) { dayRec0 = null; S.dayListen = false; render(); }
  }
  function dayAct(act, t) {
    if (!/^day/.test(act || "")) return false;
    var id = t.getAttribute("data-id"), k = t.getAttribute("data-k");
    if (act === "daysay") { var el = document.getElementById("day-input"); daySay(el ? el.value : S.dayDraft); return true; }
    if (act === "daymic") { dayMicGo(); return true; }
    if (act === "dayundo") { var u = S.dayUndo; if (!u) return true; dayWrite(function (next) { next.items = JSON.parse(JSON.stringify(u.items || [])); next.cur = u.cur || ""; next.carried = !!u.carried; }, { msg: { t: "되돌렸어요" } }); S.dayUndo = null; return true; }
    if (act === "daymore") { S.dayMore = S.dayMore || {}; S.dayMore[id] = !S.dayMore[id]; if (!S.dayMore[id] && S.dayEdit === id) S.dayEdit = null; render(); return true; }
    if (act === "dayed") { S.dayEdit = id; S.dayEdDraft = null; render(); var ei = document.getElementById("day-ed-" + id); if (ei) { ei.focus(); ei.select(); } return true; }
    if (act === "dayedno") { S.dayEdit = null; S.dayEdDraft = null; render(); return true; }
    if (act === "dayedsave") { dayEdSave(id); return true; }
    if (act === "dayadd" || act === "daypick") { dayAddRec(k, act === "daypick"); return true; }
    if (act === "daydetail") {
      var tk = taskByName(k);
      if (!tk) { S.dayMsg = { t: "이 일이 목록에서 바뀌었어요. 모든 태스크에서 다시 찾아 주세요.", err: true }; render(); return true; }
      /* 접힌 프로젝트와 상태 칸까지 열어야 미소속·다음 일도 실제로 보인다. */
      S.tkFilter = { st: stLive(tk) === "done" ? "all" : "open", pr: "all" };
      S.thOpen["tkg:" + tk.group] = true;
      S.thOpen["tks:" + tk.group + ":" + stLive(tk)] = true;
      S.tkOpen = S.tkOpen || {}; S.tkOpen[k] = true;
      keepState(); location.hash = "#work/tasks";
      setTimeout(function () {
        if (location.hash !== "#work/tasks") return;
        dayStopRestore();
        var row = document.getElementById(tk.id), head = row && row.querySelector(".tk-h");
        if (head) { head.focus({ preventScroll: true }); head.scrollIntoView({ block: "center" }); }
      }, 60);
      return true;
    }
    if (act === "daycarry") {
      var yd = dayY(); if (!yd) return true;
      dayWrite(function (next) { var n = 0; (yd.items || []).forEach(function (x) { if (x.state === "done" || DAYP.best(x.text, next.items, function (y) { return y.text; }, 0.82)) return; var c = JSON.parse(JSON.stringify(x)); c.id = "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); c.state = "todo"; c.src = "어제"; c.at = dayIso(); delete c.startedAt; delete c.doneAt; next.items.push(c); n++; }); next.carried = true; S.dayMsg = { t: "어제 남은 " + n + "개를 오늘 끝에 넣었어요", undo: true }; }, { undo: true });
      return true;
    }
    var x0 = dayById(dayOf() || { items: [] }, id), tx0 = x0 ? noT(x0.text) : "";
    var label = { daystart: "시작", daydone: "완료", daylater: "미룸", dayback: "다시 올림", daydel: "뺌", daynext: "다음", dayup: "", daydown: "" }[act];
    if (label == null) return true;
    dayWrite(function (next) {
      var x = dayById(next, id); if (!x) return false;
      var L = next.items, i = L.indexOf(x);
      if (act === "daystart") dayStartIn(next, x);
      else if (act === "daydone") { if (x.state === "done") { x.state = "todo"; delete x.doneAt; } else { x.state = "done"; x.doneAt = dayIso(); if (next.cur === x.id) next.cur = ""; } }
      else if (act === "daylater") { x.state = "later"; if (next.cur === x.id) next.cur = ""; }
      else if (act === "dayback") { x.state = "todo"; }
      else if (act === "daydel") { L.splice(i, 1); if (next.cur === x.id) next.cur = ""; }
      else if (act === "daynext") {
        var P = L.filter(dayPend), j = P.indexOf(x), nx = P[j + 1] || P.filter(function (y) { return y !== x; })[0];
        if (!nx) { S.dayMsg = { t: "다음 할 일이 없어요 — 추천에서 넣거나 말로 더해 주세요" }; return false; }
        if (x.state === "doing") x.state = "todo"; next.cur = nx.id;
      }
      else if (act === "dayup" || act === "daydown") {
        var P2 = L.filter(dayPend), j2 = P2.indexOf(x), y = P2[j2 + (act === "dayup" ? -1 : 1)]; if (!y) return false;
        var iy = L.indexOf(y); L[i] = y; L[iy] = x;
      }
    }, { undo: act === "daydel" || act === "daydone" || act === "daylater", msg: label ? { t: label + ": " + tx0, undo: act === "daydel" || act === "daydone" || act === "daylater" } : null });
    if (act === "daydel" && S.dayMore) delete S.dayMore[id];
    return true;
  }
  function dayEdSave(id) {
    var el = document.getElementById("day-ed-" + id), v = String(el ? el.value : S.dayEdDraft || "").trim(); if (!v) return;
    var c = DAYP.parse(v, { apps: dayApps() }).filter(function (x) { return x.op === "add" || x.op === "edit"; })[0];
    if (!c) { S.dayMsg = { t: "고친 글을 못 읽었어요", err: true }; render(); return; }
    dayWrite(function (next) {
      var x = dayById(next, id); if (!x) return false;
      if (c.text) x.text = c.text;
      x.time = c.time || ""; x.slot = c.time ? (c.slot || "") : (c.slot || ""); x.dur = +c.dur || 0; x.how = c.how || ""; x.app = c.app || ""; x.t3 = !!c.t3; x.raw = v;
      if (c.text) { var tk = dayLinkTask(c.text); x.task = tk ? tk.key : (x.task && DAYP.sim(c.text, x.task) >= 0.72 ? x.task : ""); }
      var L = next.items; L.splice(L.indexOf(x), 1); L.splice(dayInsertAt(L, x), 0, x);
    }, { undo: true, msg: { t: "고쳤어요", undo: true } });
    S.dayEdit = null; S.dayEdDraft = null;
  }
  /* 주소 #today/day — 이 칸으로 내려가 입력에 초점 (들어올 때 한 번 · 공통 위치 복원(ANAV)은 이번만 멈춤 — 탭 바꿈의 맨 위 올리기보다 뒤에) */
  function dayStopRestore() {
    if (!window.ANAV) return;
    /* 주소에서 직접 요청한 위치가 지난번 스크롤 위치보다 먼저다. */
    var old = window.BRAINY_OWN_RESTORE;
    window.BRAINY_OWN_RESTORE = true;
    try { window.ANAV.restore(); } finally { window.BRAINY_OWN_RESTORE = old; }
  }
  function dayHashJump() {
    if (location.hash !== "#today/day" || S.tab !== "today") { S.dayJumped = ""; return; }
    var key = location.hash + "|" + S.dayReady; if (S.dayJumped === key) return; S.dayJumped = key;
    var go = function () {
      if (location.hash !== "#today/day") return;
      dayStopRestore();
      var sec = document.getElementById("today-day"); if (!sec) return; sec.scrollIntoView({ block: "start" });
      var el = document.getElementById("day-input"); if (el && document.activeElement !== el && !(window.matchMedia && matchMedia("(pointer: coarse)").matches)) el.focus({ preventScroll: true });
    };
    setTimeout(go, 0); setTimeout(go, 120);
  }
