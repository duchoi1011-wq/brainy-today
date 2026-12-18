  /* ---------- 🗓 오늘 하루 — 말 한 문장으로 오늘을 세팅하고, 모든 열린 일을 한 줄로 (2026-12-18 동욱 「오늘 뭐 뭐 뭐 할 거야 어떻게 할 거야 라고
     지정을 하면 그냥 거기서 오늘 하루 프로젝트가 바로 세팅되게 … 모든 테스크들의 일렬로 정리가 되고 추천받은 거 내에서 내가 진행」).
     · 저장: day/<YYYY-MM-DD> 한 문서 { date, items: [{ id, text, raw, time, slot, dur, how, part, app, t3, task, src, state, at, startedAt, doneAt }], cur, carried, updatedAt }.
       서버에서 한 번 읽기 전엔 쓰지 않는다(앱 규칙 19). 실패하면 전 값으로 되돌리고 검토 중인 계획 · 글은 남긴다.
       기기 사이는 다른 문서와 같은 받침(shim) 동기화. 볼트로는 보내지 않는다(태스크 상태 · 데일리 노트는 그대로 — 바꾸는 곳은 작업실 · 아침 계획).
     · 말 → 「계획 검토」(2026-12-18 정정 — 말한 그대로 여러 줄이 자동 저장 · 자동 연결되던 것을 막음). DAYINTENT.propose 가 뜻을 읽어 줄 · 이을 후보(기존 태스크 ·
       그 안의 다음 행동 · 근거)를 내면, 줄마다 제목 고치기 · 제외 · 후보 고르기 · 찾아서 잇기 · 「오늘만 새 일」을 사람이 고르고, 확인한 줄만 「반영」에서 저장한다.
       첫 번은 AI(맥 GPT, 구독), 늦거나 실패하면 「간단히 정리」(규칙). 고른 task key · 오늘 할 부분(part) · 방법(how)을 그대로 저장 — 이름으로 다시 맞추지 않는다.
       「…빼 · 끝냈어 · 지금 시작 · 4시로 옮겨」 같은 말은 대상 줄을 직접 고른 뒤 반영. 태스크 자체는 바꾸지 않는다.
     · 「다시 정리」 = 아직 시작 안 한 말 입력 줄(src 말)만 원문으로 다시 검토 — 반영 전엔 그대로, 반영하면 그 줄들을 확인한 줄로 바꾸고 되돌리기 한 번.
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

  /* 저장 — 문서 통째로(작은 문서), 한 번에 하나씩 차례로. o.ok / o.fail = 서버 저장이 끝난 뒤 */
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
    dayChain = dayChain.then(function () { return S.db.doc("day/" + TODAY).set(next); }).then(function () { S.daySaved = Date.now(); if (o.ok) { o.ok(); render(); } else softRender(); }, function (e) {
      S.day = before; S.dayUndo = null; S.dayBad = Date.now();
      if (o.draft != null) S.dayDraft = o.draft;   /* 말한 글은 남겨 다시 누르면 되게 */
      S.dayMsg = { t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결") + ") — 잠시 뒤 다시 눌러 주세요", err: true };
      if (o.fail) o.fail(e);
      render();
    });
    return true;
  }

  /* 열린 태스크 — 끝이 아닌 것 전부(프로젝트 밖 · 미분류 포함) */
  function dayOpenTasks() { return S.main ? tasksAll().filter(function (t) { return stLive(t) !== "done"; }) : []; }
  /* 고른 열쇠 그대로 — 이름 비슷한 것으로 바꾸지 않는다(tkey 는 앞 T- · 띄어쓰기만 맞춤) */
  function dayTaskOpen(k) { var t = k ? taskByName(k) : null; return t && stLive(t) !== "done" && stLive(t) !== "hold" && !adBlock(t) ? t : null; }
  function dayStep(t) { try { var n = nextOf(t); return n && n.tx && !n.all ? noT(n.tx) : ""; } catch (e) { return ""; } }

  /* 넣을 자리 — 「먼저」는 남은 일 맨 앞, 「마지막」은 끝, 시간이 있으면 시간 있는 남은 일 사이에서 그 시간 순, 아니면 끝 */
  function dayInsertAt(items, it) {
    var pend = function (x) { return dayPend(x); };
    if (it.pos === "first") { for (var i = 0; i < items.length; i++) if (pend(items[i])) return i; return items.length; }
    if (it.pos === "last") return items.length;
    var m = DAYP.sortMin(it); if (m == null) return items.length;
    for (var j = 0; j < items.length; j++) { var mj = DAYP.sortMin(items[j]); if (pend(items[j]) && mj != null && mj > m) return j; }
    return items.length;
  }
  function dayNew(c, task, src) {
    var tk = task || null;
    return { id: "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: c.text || (tk ? noT(tk.title) : ""), raw: c.raw || "", time: c.time || "", slot: c.slot || "", dur: +c.dur || 0,
      how: c.how || "", app: c.app || "", t3: !!c.t3, task: tk ? tk.key : "", src: src || "말", state: "todo", at: dayIso() };
  }
  function dayFields(x, c) {
    var ch = [];
    if (c.time && c.time !== x.time) { x.time = c.time; ch.push(c.time); }
    if (c.slot && !c.time && c.slot !== x.slot) { x.slot = c.slot; x.time = ""; ch.push(c.slot); }
    if (c.dur && c.dur !== x.dur) { x.dur = c.dur; ch.push(DAYP.fmtDur(c.dur)); }
    if (c.how && c.how !== x.how) { x.how = c.how; ch.push(c.how); }
    if (c.part && c.part !== x.part) { x.part = c.part; ch.push("▶ " + c.part); }
    if (c.app && c.app !== x.app) { x.app = c.app; ch.push((appByKey(c.app) || {}).name || c.app); }
    if (c.t3 && !x.t3) { x.t3 = true; ch.push("T3"); }
    return ch;
  }
  function dayStartIn(next, x) {
    next.items.forEach(function (y) { if (y !== x && y.state === "doing") y.state = "todo"; });   /* 지금 하는 일은 하나 */
    x.state = "doing"; x.startedAt = x.startedAt || dayIso(); next.cur = x.id;
  }

  /* ---------- 계획 검토 — 말 → 제안(저장 없음) → 줄마다 확인 → 확인한 줄만 반영 ----------
     S.dayPlan = { id, mode: new|redo, text, targets(다시 정리로 바꿀 줄 id), rows, status: wait|ready|err|applying, ai, note, why, err, seq }
     row = { i, op, text, raw, how, part, question, time, slot, dur, app, t3, find, cands[{key, why, step}], pick(태스크 열쇠 | "__new"), target(오늘 줄 id | "t:<열쇠>"), ok, skip, q } */
  var DAY_AI_MS = 65000, dayPlanSeq = 0, dayPlanCtl = null, dayPlanTimer = 0;
  var DAY_OPK = { add: "새 일", edit: "고치기", del: "빼기", done: "끝냄", later: "미루기", now: "지금 시작" };
  function dayIntent() { return window.DAYINTENT; }
  function dayCtx(excl) {
    excl = excl || {};
    var tasks = dayOpenTasks().map(function (t) {
      var o = { key: t.key, title: noT(t.title), project: t.proj || t.group || "", next: dayStep(t), why: "", criteria: [], status: stLive(t), app: "", blocked: false };
      try { var w = whatOf(t); if (w && w.tx) o.why = clip(noT(w.tx), 300); } catch (e) {}
      try { o.criteria = critLive(t).filter(function (c) { return !c.done; }).map(function (c) { return c.t; }).slice(0, 12); } catch (e) {}
      try { var ta = taskApp(t); o.app = (ta && ta.app && ta.app.key) || ""; } catch (e) {}
      try { o.blocked = o.status === "hold" || !!adBlock(t); } catch (e) {}
      return o;
    });
    var items = dayItems().filter(function (x) { return !excl[x.id]; }).map(function (x) { return { id: x.id, text: x.text, task: x.task || "", how: x.how || "", state: x.state || "todo" }; });
    return { tasks: tasks, items: items, apps: dayApps(), today: TODAY };
  }
  /* DAYINTENT 가 없을 때(조립 전 · 읽기 실패)만 — 규칙으로 나누기만, 후보 · 연결 없음 */
  function dayLocal(text) {
    return Promise.resolve({ rows: DAYP.parse(text, { apps: dayApps() }).map(function (c) {
      return { text: c.text || c.find || "", how: c.how || "", question: "", raw: c.raw || "", time: c.time || "", slot: c.slot || "", dur: +c.dur || 0, app: c.app || "", t3: !!c.t3, candidates: [], op: c.op || "add", find: c.find || "", pos: c.pos || "" };
    }), note: "", ai: false });
  }
  function dayRowsOf(res) {
    var src = (res && Array.isArray(res.rows) ? res.rows : []).slice(0, 30), out = [];
    src.forEach(function (c) {
      c = c || {};
      var op = DAY_OPK[c.op] ? c.op : "add", seen = {}, cands = [], q = String(c.question || "").trim().slice(0, 200);
      (Array.isArray(c.candidates) ? c.candidates : []).forEach(function (k) {
        var t = k && dayTaskOpen(k.key); if (!t || seen[t.key] || cands.length >= 5) return;
        seen[t.key] = 1; cands.push({ key: t.key, why: String(k.why || "").slice(0, 160), step: String(k.step || "").trim().slice(0, 200) });
      });
      var r = { i: out.length, op: op, text: String(c.text || "").trim().slice(0, 120), raw: String(c.raw || "").trim().slice(0, 300), how: String(c.how || "").trim().slice(0, 120), part: "", question: q,
        time: /^\d\d:\d\d$/.test(c.time || "") ? c.time : "", slot: String(c.slot || "").slice(0, 6), dur: Math.max(0, Math.min(1440, Math.round(+c.dur || 0))), app: c.app && appByKey(c.app) ? c.app : "", t3: !!c.t3,
        find: String(c.find || "").trim().slice(0, 120), pos: c.pos === "first" || c.pos === "last" ? c.pos : "", cands: cands, pick: "", target: "", ok: false, skip: false, q: "" };
      if (!r.text && !r.find) return;
      if (op === "add" && !cands.length && !q) r.pick = "__new";   /* 후보도 물음도 없으면 새 일 — 그래도 「✓ 확인」은 직접 */
      out.push(r);
    });
    return out;
  }
  /* 아직 못 고른 것 — 있으면 확인 · 반영 안 됨 */
  function dayNeed(r) {
    if (r.op === "add") {
      if (!r.text) return "제목을 써 주세요";
      if (!r.pick) return r.cands.length ? "이을 태스크를 고르거나 「오늘만 새 일」을 눌러 주세요" : "제목이 맞는지 보고 「오늘만 새 일」 또는 찾아서 이을 태스크를 골라 주세요";
      if (r.pick !== "__new" && !dayTaskOpen(r.pick)) return "고른 태스크가 목록에서 사라졌어요 — 다시 골라 주세요";
      return "";
    }
    if (!r.target) return "어느 줄을 " + DAY_OPK[r.op] + " 할지 골라 주세요";
    if (/^t:/.test(r.target) ? !dayTaskOpen(r.target.slice(2)) : !dayItems().some(function (x) { return x.id === r.target; })) return "고른 줄이 사라졌어요 — 다시 골라 주세요";
    return "";
  }
  function dayPlanRowBy(i) { var P = S.dayPlan; return P ? P.rows.filter(function (r) { return String(r.i) === String(i); })[0] || null : null; }
  function dayPlanStop() {
    if (dayPlanTimer) { clearTimeout(dayPlanTimer); dayPlanTimer = 0; }
    if (dayPlanCtl) { var c = dayPlanCtl; dayPlanCtl = null; try { c.abort(); } catch (e) {} }
  }
  function dayPlanScroll(sel) {
    setTimeout(function () {
      var el = document.querySelector(sel || "#day-plan"); if (!el) return;
      var r = el.getBoundingClientRect();
      if (r.top < 72 || r.top > innerHeight * 0.55) el.scrollIntoView({ block: "start" });   /* scroll-margin-top(css)으로 위 고정 단추 아래에 */
    }, 30);
  }
  /* 말하기 · 입력 → 검토 시작 (저장 · 연결 없음) */
  function daySay(text) {
    text = String(text || "").trim(); if (!text) return;
    dayPlanStart(text, "new", []);
  }
  function dayPlanStart(text, mode, targets) {
    var P0 = S.dayPlan;
    if (P0 && P0.status === "applying") { S.dayMsg = { t: "반영하는 중이에요 — 끝나면 다시 눌러 주세요", err: true }; render(); return; }
    if (P0 && P0.rows.some(function (r) { return r.ok || r.target || (r.pick && r.pick !== "__new"); }) && !window.confirm("검토 중인 계획을 버리고 새로 정리할까요?")) return;
    dayPlanStop();
    if (document.activeElement && document.activeElement.id === "day-input") document.activeElement.blur();
    S.dayPlan = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), mode: mode, text: text, targets: targets || [], rows: [], status: "wait", ai: false, note: "", why: "", err: "" };
    S.dayPlan.original = JSON.stringify(dayRedoList());
    S.dayMsg = null;
    dayPropose(false);
    dayPlanScroll();
  }
  function dayPropose(local, why) {
    var P = S.dayPlan; if (!P) return;
    dayPlanStop();
    var seq = ++dayPlanSeq, ctl = typeof AbortController === "function" ? new AbortController() : null, DI = dayIntent(), excl = {};
    dayPlanCtl = ctl; P.seq = seq; P.status = "wait"; P.local = !!local; P.err = ""; P.why = why || "";
    P.targets.forEach(function (id) { excl[id] = 1; });
    function live() { return S.dayPlan === P && P.seq === seq; }
    if (!local) dayPlanTimer = setTimeout(function () { if (live()) dayPropose(true, "AI 정리가 늦어 간단히 정리했어요"); }, DAY_AI_MS);
    render();
    var go;
    try { go = DI && typeof DI.propose === "function" ? Promise.resolve(DI.propose(P.text, dayCtx(excl), { sample: S.sample, signal: ctl ? ctl.signal : undefined, local: !!local })) : dayLocal(P.text); }
    catch (e) { go = Promise.reject(e); }
    go.then(function (res) {
      if (!live()) return;   /* 늦게 온 옛 답 · 취소한 뒤 온 답은 버림 */
      if (dayPlanTimer) { clearTimeout(dayPlanTimer); dayPlanTimer = 0; }
      dayPlanCtl = null;
      var rows = dayRowsOf(res);
      if (!rows.length) { P.status = "err"; P.err = "할 일을 못 읽었어요 — 글을 고쳐 다시 정리해 주세요"; render(); return; }
      P.rows = rows; P.ai = !!(res && res.ai); P.note = String((res && res.note) || "").slice(0, 300); P.status = "ready";
      render(); dayPlanScroll();
    }, function (e) {
      if (!live()) return;
      if (dayPlanTimer) { clearTimeout(dayPlanTimer); dayPlanTimer = 0; }
      dayPlanCtl = null;
      if (!local) { dayPropose(true, "AI 정리가 안 돼서 간단히 정리했어요"); return; }
      P.status = "err"; P.err = "정리하지 못했어요 (" + String((e && e.message) || "오류").slice(0, 60) + ") — 다시 눌러 주세요"; render();
    });
  }
  /* 다시 정리 — 아직 시작 안 한 말 입력 줄만(추천 · 어제 · 확인해 넣은 줄 · 진행 · 끝은 손대지 않음) */
  function dayRedoList() { return dayItems().filter(function (x) { return x.src === "말" && x.state === "todo" && !x.startedAt; }); }
  function dayRedo() {
    var L = dayRedoList();
    if (!L.length) { S.dayMsg = { t: "다시 정리할 말 입력 줄이 없어요" }; render(); return; }
    var seen = {}, parts = [];
    L.forEach(function (x) { var s = String(x.raw || x.text || "").trim(); if (s && !seen[s]) { seen[s] = 1; parts.push(s); } });
    dayPlanStart(parts.join("\n"), "redo", L.map(function (x) { return x.id; }));
  }
  /* 반영 — 확인한 줄만. 같은 계획을 다시 눌러도 같은 줄 id 라 두 번 안 들어감 */
  function dayPlanApply() {
    var P = S.dayPlan; if (!P || P.status !== "ready") return;
    var go = P.rows.filter(function (r) { return r.ok && !r.skip && !dayNeed(r); });
    if (!go.length) { P.err = "확인한 줄이 없어요 — 줄마다 고르거나 「✓ 확인」을 눌러 주세요"; render(); return; }
    if (P.mode === "redo") {
      if (P.rows.some(function (r) { return !r.skip && (!r.ok || dayNeed(r)); })) {
        P.err = "원래 목록을 바꾸려면 남은 일도 확인하거나 제외해 주세요."; render(); return;
      }
      if (JSON.stringify(dayRedoList()) !== P.original) {
        P.err = "검토 중에 원래 목록이 바뀌었어요. 창을 닫고 다시 정리해 주세요."; render(); return;
      }
    }
    var R = null, handled = {}, ran = false, o = { undo: true };
    function mut(next) {
      ran = true; R = { add: [], link: [], chg: [], dup: [], miss: [], rep: 0 }; handled = {};
      var L = next.items, at = -1;
      if (P.mode === "redo") P.targets.forEach(function (id) {
        var x = dayById(next, id); if (!x) return;   /* 다른 기기에서 이미 빠짐 */
        if (x.state !== "todo" || x.startedAt) { R.miss.push(noT(x.text) + "(그 사이 바뀌어 그대로 둠)"); return; }
        var j = L.indexOf(x); if (at < 0 || j < at) at = j;
        L.splice(j, 1); if (next.cur === x.id) next.cur = ""; R.rep++;
      });
      go.forEach(function (r) {
        var id = "d" + P.id + "-" + r.i;
        if (dayById(next, id)) { handled[r.i] = 1; return; }
        if (r.op === "add") {
          var tk = r.pick !== "__new" ? dayTaskOpen(r.pick) : null;
          if (r.pick !== "__new" && !tk) { R.miss.push(r.text + "(태스크가 사라짐)"); return; }
          var dup = tk ? L.filter(function (x) { return x.task === tk.key && x.state !== "done"; })[0] : L.filter(function (x) { return dayPend(x) && DAYP.norm(x.text) === DAYP.norm(r.text); })[0];
          handled[r.i] = 1;
          if (dup) { if (dup.state === "later") { dup.state = "todo"; R.chg.push(noT(dup.text) + " 다시 올림"); } else R.dup.push(noT(dup.text)); return; }
          var it = dayNew({ text: r.text, raw: r.raw, time: r.time, slot: r.slot, dur: r.dur, how: r.how, app: r.app, t3: r.t3 }, tk, "확인");
          it.id = id; if (tk && r.part) it.part = r.part;
          if (at >= 0) { L.splice(Math.min(at, L.length), 0, it); at++; } else { it.pos = r.pos; L.splice(dayInsertAt(L, it), 0, it); delete it.pos; }
          R.add.push(it.text); if (tk) R.link.push(it.text + " → " + noT(tk.title));
          return;
        }
        var x = null;
        if (/^t:/.test(r.target)) {   /* 오늘 목록에 없는 태스크를 지금 · 끝 · 미룸으로 */
          var t2 = dayTaskOpen(r.target.slice(2)); if (!t2) { R.miss.push((r.find || r.text) + "(태스크가 사라짐)"); return; }
          x = L.filter(function (y) { return y.task === t2.key; })[0];
          if (!x) { x = dayNew({ text: noT(t2.title), raw: r.raw, how: r.how }, t2, "확인"); x.id = id; L.push(x); R.add.push(x.text); R.link.push(x.text); }
        } else x = dayById(next, r.target);
        if (!x) { R.miss.push((r.find || r.text) + "(대상 줄이 사라짐)"); return; }
        handled[r.i] = 1;
        if (r.op === "del") { L.splice(L.indexOf(x), 1); R.chg.push(noT(x.text) + " 뺌"); if (next.cur === x.id) next.cur = ""; }
        else if (r.op === "later") { x.state = "later"; if (next.cur === x.id) next.cur = ""; R.chg.push(noT(x.text) + " 미룸"); }
        else if (r.op === "done") { x.state = "done"; x.doneAt = dayIso(); if (next.cur === x.id) next.cur = ""; R.chg.push(noT(x.text) + " 끝"); }
        else if (r.op === "now") { if (x.state === "later" || x.state === "done") { x.state = "todo"; delete x.doneAt; } dayStartIn(next, x); R.chg.push(noT(x.text) + " 시작"); }
        else if (r.op === "edit") {
          var ch = dayFields(x, { time: r.time, slot: r.slot, dur: r.dur, how: r.how, app: r.app, t3: r.t3, part: x.task ? r.part : "" });
          R.chg.push(noT(x.text) + (ch.length ? " → " + ch.join(" · ") : " (바뀐 것 없음)"));
          if (r.time || r.slot) { L.splice(L.indexOf(x), 1); L.splice(dayInsertAt(L, x), 0, x); }
        }
      });
      var bits = [];
      if (R.rep) bits.push("말 입력 " + R.rep + "줄을 정리한 줄로 바꿈");
      if (R.add.length) bits.push(R.add.length + "개 넣음");
      if (R.link.length) bits.push("고른 태스크와 이음: " + R.link.join(", "));
      if (R.chg.length) bits.push(R.chg.join(", "));
      if (R.dup.length) bits.push("이미 있어요: " + R.dup.join(", "));
      if (R.miss.length) bits.push("못 함: " + R.miss.join(", "));
      o.msg = { t: bits.join(" · ") || "바뀐 것이 없어요", undo: !!(R.add.length || R.chg.length || R.rep), err: !R.add.length && !R.chg.length && !R.rep && !R.dup.length };
      if (!R.add.length && !R.chg.length && !R.rep) return false;
    }
    o.ok = function () {
      if (S.dayPlan !== P) return;
      P.rows = P.rows.filter(function (r) { return !handled[r.i] && !r.skip; });
      P.mode = "new"; P.targets = []; P.status = "ready"; P.err = "";
      if (!P.rows.length) { S.dayPlan = null; if (String(S.dayDraft || "").trim() === P.text) S.dayDraft = ""; }
      else P.note = "남은 " + P.rows.length + "줄은 아직 저장 안 됐어요 — 확인하고 반영하거나 닫아 주세요";
      dayPlanScroll(S.dayPlan ? "#day-plan" : ".dq-msg");
    };
    o.fail = function () { if (S.dayPlan !== P) return; P.status = "ready"; P.err = "저장하지 못해 아무것도 바뀌지 않았어요 — 확인한 것은 그대로예요. 다시 「반영」을 눌러 주세요"; };
    P.status = "applying"; P.err = "";
    var wrote = dayWrite(mut, o);
    if (!wrote) {
      P.status = "ready";
      if (ran && R) {   /* 쓸 것이 없었음(전부 이미 있음 · 대상이 사라짐) — 이미 있는 줄은 검토에서 내림 */
        S.dayMsg = o.msg;
        P.rows = P.rows.filter(function (r) { return !handled[r.i]; });
        if (!P.rows.length) S.dayPlan = null;
      }
      render();
    }
  }
  function dayPlanAct(act, el) {
    var P = S.dayPlan; if (!P) return;
    if (act === "dayp-cancel") { if (P.status === "applying") return; dayPlanStop(); S.dayPlan = null; render(); return; }
    if (act === "dayp-local") { if (P.status === "wait" || P.status === "err") dayPropose(true, "기기에서 정리했어요. 제목과 연결할 일을 확인해 주세요."); return; }
    if (act === "dayp-retry") { if (P.status === "err" || P.status === "ready") dayPropose(false); return; }
    if (P.status !== "ready") return;
    if (act === "dayp-apply") { dayPlanApply(); return; }
    if (act === "dayp-all") { P.rows.forEach(function (r) { if (!r.skip && !dayNeed(r)) r.ok = true; }); render(); return; }
    var r = dayPlanRowBy(el.getAttribute("data-row")); if (!r) return;
    P.err = "";
    if (act === "dayp-skip") { r.skip = !r.skip; r.ok = false; }
    else if (act === "dayp-ok") { if (!dayNeed(r)) r.ok = !r.ok; }
    else if (act === "dayp-pick") {
      var k = el.getAttribute("data-k"); r.q = "";
      if (r.pick === k && (r.cands.length || r.question)) { r.pick = ""; r.part = ""; r.ok = false; }
      else if (k === "__new") { r.pick = "__new"; r.part = ""; r.ok = true; }
      else { var t = dayTaskOpen(k); if (!t) P.err = "그 태스크가 목록에서 사라졌어요 — 다른 것을 골라 주세요"; else { var c = r.cands.filter(function (z) { return z.key === t.key; })[0]; r.pick = t.key; r.part = (c && c.step) || dayStep(t); r.ok = true; } }
    }
    else if (act === "dayp-target") { var id = el.getAttribute("data-id"); if (r.target === id) { r.target = ""; r.ok = false; } else { r.target = id; r.ok = true; } }
    render();
  }
  /* 검토 칸 글 — 다시 그리지 않고 상태만(한글 조합 · 초점 유지), 찾기는 결과 칸만 바꿈 */
  document.addEventListener("input", function (ev) {
    var el = ev.target, f = el && el.getAttribute && el.getAttribute("data-dp"); if (!f) return;
    var r = dayPlanRowBy(el.getAttribute("data-row")); if (!r) return;
    if (f === "q") { r.q = String(el.value || "").slice(0, 60); var box = document.getElementById("dqp-res-" + r.i); if (box) box.innerHTML = dayPlanRes(r, dayPlanDis()); return; }
    if (f === "part" || f === "how") grow(el);
    var v = String(el.value || "").slice(0, f === "text" ? 120 : 200);
    if (f === "text") {
      var empty = !r.text;
      r.text = v.trim();
      if (!r.text) r.ok = false;
      if (empty !== !r.text && !ev.isComposing) render();
    }
    else if (f === "part") r.part = v.trim();
    else if (f === "how") r.how = v.trim();
  });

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
    var t = dayTask(x); if (t) b.push('<span class="small muted">태스크 · ' + esc(noT(t.title)) + (t.proj ? " · " + esc(t.proj) : "") + "</span>");
    else if (x.task) b.push('<span class="small muted">태스크 · 목록에 없음</span>');
    if (x.part) b.push('<span class="small dq-part">▶ ' + esc(clip(x.part, 80)) + "</span>");
    return b.join(" ");
  }
  /* 이 줄을 어디서 하나 — 태스크면 그 앱의 그 자리(작업실 · 강의 · 광고 · 관제), 앱을 말했으면 그 앱 */
  function dayGo(x) {
    var t = dayTask(x);
    if (t) { if (appWait(t)) return null; var ta = taskApp(t); var a = x.app && appByKey(x.app); if (x.src !== "확인" && a && a.key !== ta.app.key) return { href: a.url, label: a.name }; return { href: appHref(ta.app, t), label: appLabel(ta.app, t) }; }
    var a2 = x.app && appByKey(x.app); return a2 ? { href: a2.url, label: a2.name } : null;
  }
  function dayNow(cur, w) {
    if (!cur) return "";
    var g = dayGo(cur), t = dayTask(cur), n = t && !cur.part && nextOf(t);
    var h = '<div class="dq-now" aria-label="지금 할 일"><p class="small muted">' + (cur.state === "doing" ? "▶ 지금 하는 중" + (cur.startedAt ? " · " + esc(whenKo(cur.startedAt)) + " 시작" : "") : "☀️ 지금 할 일") + "</p>";
    h += '<p class="stept">' + esc(noT(cur.text)) + "</p>";
    var m = dayMeta(Object.assign({}, cur, { part: "" })); if (m) h += '<p class="dq-meta">' + m + "</p>";
    if (cur.part) h += '<p class="small stepd"><b>▶ 오늘 할 부분</b> ' + esc(cur.part) + "</p>";
    else if (n && n.tx && !n.all) h += '<p class="small stepd"><b>▶ 다음</b> ' + esc(noT(n.tx)) + "</p>";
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
        h += '<label class="small muted" for="day-ed-' + esc(x.id) + '">고치기 — 말하듯이 (예: 4시 30분 T3로) · 이은 태스크는 그대로</label><input id="day-ed-' + esc(x.id) + '" class="dq-ed" data-dayed="' + esc(x.id) + '" value="' + esc(S.dayEdDraft != null ? S.dayEdDraft : DAYP.toLine(x, dayApps())) + '" autocomplete="off">' +
          '<div class="row"><button type="button" class="btn primary" data-act="dayedsave" data-id="' + esc(x.id) + '">저장</button><button type="button" class="btn quiet" data-act="dayedno">그만</button></div>';
      } else {
        if (t) h += taskBrief(t, taskApp(t)) + taskChatBtn(t);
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
    if (on && t) h += '<div class="dq-more">' + taskBrief(t, ta, { chat: true }) + '<div class="row dq-acts">' + goBtn(ta, t, "", "에서 진행 →") + '<button type="button" class="btn quiet" data-act="daydetail" data-k="' + esc(t.key) + '">자세히 · T3 →</button></div></div>';
    return h + "</li>";
  }
  function dayMic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    return SR ? '<button type="button" class="btn quiet dq-mic" data-act="daymic" aria-pressed="' + !!S.dayListen + '" aria-label="말로 넣기">' + (S.dayListen ? "■ 듣는 중" : "🎤 말하기") + "</button>" : "";
  }

  /* 검토 칸 그리기 */
  function dayPlanDis() { var P = S.dayPlan; return S.db && !S.readOnly && P && P.status === "ready" ? "" : " disabled"; }
  function dayPickBtn(r, t, why, step, dis) {
    return '<button type="button" class="btn dqp-c" data-act="dayp-pick" data-row="' + r.i + '" data-k="' + esc(t.key) + '" aria-pressed="' + (r.pick === t.key) + '"' + dis + ">" +
      "<b>" + esc(noT(t.title)) + "</b>" + (t.proj ? '<span class="small muted">' + esc(t.proj) + "</span>" : "") +
      (why ? '<span class="small dq-why">' + esc(why) + "</span>" : "") + (step ? '<span class="small">▶ 오늘 할 부분: ' + esc(step) + "</span>" : "") + "</button>";
  }
  function dayPlanRes(r, dis) {
    var q = String(r.q || "").toLowerCase().replace(/\s+/g, ""); if (!q) return "";
    var inC = {}; r.cands.forEach(function (c) { inC[c.key] = 1; });
    var hit = dayOpenTasks().filter(function (t) { return stLive(t) !== "hold" && !adBlock(t) && !inC[t.key] && t.key !== r.pick && (noT(t.title) + " " + (t.proj || t.group || "")).toLowerCase().replace(/\s+/g, "").indexOf(q) >= 0; }).slice(0, 6);
    return hit.length ? hit.map(function (t) { return dayPickBtn(r, t, "", dayStep(t), dis); }).join("") : '<p class="small muted">맞는 열린 태스크가 없어요</p>';
  }
  function dayPlanLink(r, dis) {
    var h = '<div class="dqp-link" role="group" aria-label="이을 일 고르기">' + (r.cands.length && !r.question ? '<p class="small muted">어떤 태스크에서 이어갈까요?</p>' : "");
    var shown = {};
    r.cands.forEach(function (c) { var t = dayTaskOpen(c.key); if (!t) return; shown[t.key] = 1; h += dayPickBtn(r, t, c.why, c.step || dayStep(t), dis); });
    var pk = r.pick && r.pick !== "__new" && !shown[r.pick] ? dayTaskOpen(r.pick) : null;
    if (pk) h += dayPickBtn(r, pk, "찾아서 고름", "", dis);
    h += '<button type="button" class="btn dqp-new" data-act="dayp-pick" data-row="' + r.i + '" data-k="__new" aria-pressed="' + (r.pick === "__new") + '"' + dis + ">오늘만 새 일</button>";
    h += '<details class="dqp-search small"' + (r.q ? " open" : "") + '><summary>다른 태스크 찾기</summary><label class="sr" for="dqp-s-' + r.i + '">' + (r.i + 1) + '번 줄 이을 태스크 찾기</label><input id="dqp-s-' + r.i + '" class="dq-ed dqp-s" type="search" data-dp="q" data-row="' + r.i + '" placeholder="🔍 다른 태스크 찾아 잇기" value="' + esc(r.q || "") + '" autocomplete="off"' + dis + ">";
    h += '<div class="dqp-res" id="dqp-res-' + r.i + '">' + dayPlanRes(r, dis) + "</div></details>";
    if (r.pick && r.pick !== "__new") h += '<div class="dqp-part"><label class="small muted" for="dqp-p-' + r.i + '">오늘 할 부분</label><textarea rows="1" maxlength="200" id="dqp-p-' + r.i + '" class="dq-ed grow" data-dp="part" data-row="' + r.i + '" autocomplete="off"' + dis + ">" + esc(r.part || "") + "</textarea></div>";
    if (r.how || (r.pick && r.pick !== "__new") || r.ok) h += '<div class="dqp-part"><label class="small muted" for="dqp-h-' + r.i + '">방법</label><textarea rows="1" maxlength="200" id="dqp-h-' + r.i + '" class="dq-ed grow" data-dp="how" data-row="' + r.i + '" placeholder="어떻게 할까요? (선택)" autocomplete="off"' + dis + ">" + esc(r.how || "") + "</textarea></div>";
    return h + "</div>";
  }
  function dayPlanTarget(r, dis) {
    var f = r.find || r.text, sc = function (x) { try { return DAYP.sim(f, x.text) || 0; } catch (e) { return 0; } };
    var L = dayItems().filter(function (x) { return r.op === "del" || x.state !== "done"; }).map(function (x) { return { x: x, v: sc(x) }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 8);
    var h = '<div class="dqp-link" role="group" aria-label="대상 줄 고르기"><p class="small muted">어느 줄을 ' + DAY_OPK[r.op] + " 할까요?" + (f ? " (말한 이름: 「" + esc(f) + "」)" : "") + "</p>";
    if (r.op === "edit") { var ch = []; if (r.time) ch.push(r.time); else if (r.slot) ch.push(r.slot); if (r.dur) ch.push(DAYP.fmtDur(r.dur)); if (r.how) ch.push(r.how); if (r.t3) ch.push("T3"); if (r.app) ch.push((appByKey(r.app) || {}).name || r.app);
      h += '<p class="small">바꿀 것: ' + (ch.length ? esc(ch.join(" · ")) : '<span class="muted">못 읽었어요 — 제외하고 줄의 ✏ 고치기를 써 주세요</span>') + "</p>"; }
    L.forEach(function (o) { var x = o.x; h += '<button type="button" class="btn dqp-c" data-act="dayp-target" data-row="' + r.i + '" data-id="' + esc(x.id) + '" aria-pressed="' + (r.target === x.id) + '"' + dis + "><b>" + esc(noT(x.text)) + "</b>" + (x.time || x.slot ? '<span class="small muted">' + esc(x.time || x.slot) + "</span>" : "") + (x.state !== "todo" ? '<span class="small muted">' + esc({ doing: "하는 중", done: "끝", later: "미룸" }[x.state] || "") + "</span>" : "") + "</button>"; });
    if (r.op === "now" || r.op === "done" || r.op === "later") r.cands.forEach(function (c) { var t = dayTaskOpen(c.key); if (!t || dayItems().some(function (x) { return x.task === t.key; })) return; h += '<button type="button" class="btn dqp-c" data-act="dayp-target" data-row="' + r.i + '" data-id="t:' + esc(t.key) + '" aria-pressed="' + (r.target === "t:" + t.key) + '"' + dis + "><b>태스크: " + esc(noT(t.title)) + "</b>" + (c.why ? '<span class="small dq-why">' + esc(c.why) + "</span>" : "") + "</button>"; });
    if (!L.length && !(r.op === "now" || r.op === "done" || r.op === "later") ) h += '<p class="small muted">오늘 목록에 고를 줄이 없어요 — 「제외」를 눌러 주세요</p>';
    return h + "</div>";
  }
  function dayPlanRow(P, r, w) {
    var need = r.skip ? "" : dayNeed(r), dis = w && P.status === "ready" ? "" : " disabled", ri = ' data-row="' + r.i + '"', okd = r.ok && !need;
    var h = '<li class="dqp-r' + (r.skip ? " skip" : okd ? " ok" : need ? " need" : "") + '" data-row="' + r.i + '">';
    h += '<div class="dqp-top"><span class="pill dqp-op' + (r.op === "add" ? "" : " accent") + '">' + (r.op === "add" ? r.i + 1 : DAY_OPK[r.op]) + "</span>" +
      '<label class="sr" for="dqp-t-' + r.i + '">' + (r.i + 1) + '번 줄 제목</label><input id="dqp-t-' + r.i + '" class="dq-ed dqp-title" data-dp="text" data-row="' + r.i + '" value="' + esc(r.text) + '" autocomplete="off"' + (r.skip || r.op !== "add" ? " readonly" : "") + dis + "></div>";
    if (r.raw && r.raw !== r.text) h += '<details class="small muted"><summary>말한 내용</summary>' + esc(r.raw) + "</details>";
    var meta = r.op === "add" ? dayMeta({ time: r.time, slot: r.slot, dur: r.dur, t3: r.t3, app: r.app, how: "" }) : "";
    if (meta) h += '<p class="dq-meta">' + meta + "</p>";
    if (r.question && !r.skip && !r.ok) h += '<p class="small dqp-q">❓ ' + esc(r.question) + "</p>";
    if (!r.skip) h += r.op === "add" ? dayPlanLink(r, dis) : dayPlanTarget(r, dis);
    if (need && (r.op !== "add" || !r.text || r.pick)) h += '<p class="small dqp-need">' + esc(need) + "</p>";
    h += '<div class="row dq-acts">' + (r.skip ? "" : '<button type="button" class="btn' + (okd ? " primary" : "") + '" data-act="dayp-ok"' + ri + ' aria-pressed="' + okd + '"' + (need ? " disabled" : dis) + ">" + (okd ? "✓ 확인함" : "✓ 확인") + "</button>") +
      '<button type="button" class="btn quiet" data-act="dayp-skip"' + ri + ' aria-pressed="' + r.skip + '"' + dis + ">" + (r.skip ? "다시 넣기" : "제외") + "</button></div>";
    return h + "</li>";
  }
  function dayPlanHtml(w) {
    var P = S.dayPlan; if (!P) return "";
    var busy = P.status === "applying", wait = P.status === "wait";
    var h = '<div class="dq-plan" id="day-plan" role="region" aria-label="계획 검토" aria-busy="' + (wait || busy) + '" data-st="' + esc(P.status) + '">';
    h += '<div class="dqp-head"><b>📝 계획 검토</b> <span class="pill">아직 저장 안 됨</span>' + (P.status === "ready" || busy ? ' <span class="small muted">' + (P.ai ? "AI 정리" : "간단히 정리") + "</span>" : "") + "</div>";
    if (P.why) h += '<p class="small muted dqp-why">' + esc(P.why) + "</p>";
    if (P.note) h += '<p class="small dqp-note">' + esc(P.note) + "</p>";
    if (P.mode === "redo" && P.targets.length) {
      var byId = {}; dayItems().forEach(function (x) { byId[x.id] = x; });
      h += '<div class="dqp-redo"><details><summary class="small"><b>바꿀 줄 ' + P.targets.length + '개 보기</b></summary><ul class="dqp-old">' +
        P.targets.map(function (id) { var x = byId[id]; return x ? "<li>" + esc(noT(x.text)) + (x.state !== "todo" || x.startedAt ? ' <span class="small">(그 사이 바뀌어 그대로 둠)</span>' : "") + "</li>" : '<li class="gone">(이미 빠진 줄)</li>'; }).join("") + "</ul></details><p class='small'>각 일을 확인하거나 제외해 주세요. 반영을 누르면 원래 목록이 바뀝니다.</p></div>";
    }
    if (wait) {
      h += '<p class="small dqp-wait" role="status">' + (P.local ? "간단히 정리하는 중…" : "AI가 기존 태스크와 맞춰 정리하는 중… 기다리기 싫으면 「간단히 정리」") + "</p>" +
        '<div class="row dq-acts">' + (P.local ? "" : '<button type="button" class="btn" data-act="dayp-local">간단히 정리</button>') + '<button type="button" class="btn quiet" data-act="dayp-cancel">취소</button></div>';
      return h + "</div>";
    }
    if (P.status === "err") {
      h += '<p class="small dq-msg err" role="alert">' + esc(P.err || "정리하지 못했어요") + "</p>" +
        '<div class="row dq-acts"><button type="button" class="btn" data-act="dayp-retry">다시 정리</button><button type="button" class="btn" data-act="dayp-local">간단히 정리</button><button type="button" class="btn quiet" data-act="dayp-cancel">취소</button></div>';
      return h + "</div>";
    }
    h += '<ol class="dqp">' + P.rows.map(function (r) { return dayPlanRow(P, r, w); }).join("") + "</ol>";
    var live = P.rows.filter(function (r) { return !r.skip; }), n = live.filter(function (r) { return r.ok && !dayNeed(r); }).length,
      pend = live.filter(function (r) { return dayNeed(r); }).length, readyNot = live.filter(function (r) { return !r.ok && !dayNeed(r); }).length;
    if (P.err) h += '<p class="small dq-msg err" role="alert">' + esc(P.err) + "</p>";
    if (!w) h += '<p class="small muted">저장소에 연결되지 않아 반영할 수 없어요</p>';
    if (readyNot && !busy) h += '<button type="button" class="btn" data-act="dayp-all">선택 끝난 일 모두 확인</button>';
    h += '<div class="dqp-foot"><p class="small dqp-cnt" role="status">확인 ' + n + " / " + live.length + (pend ? " · 고를 것 " + pend : "") + (P.rows.length - live.length ? " · 제외 " + (P.rows.length - live.length) : "") + "</p>" +
      '<div class="row dq-acts"><button type="button" class="btn primary" data-act="dayp-apply"' + (n && w && (P.mode !== "redo" || n === live.length) && P.status === "ready" ? "" : " disabled") + ">" + (busy ? "반영하는 중…" : "확인한 " + n + "개 반영") + "</button>" +
      '<button type="button" class="btn quiet" data-act="dayp-cancel"' + (busy ? " disabled" : "") + ">닫기</button></div></div>";
    return h + "</div>";
  }
  function daySection() {
    var w = S.db && !S.readOnly, items = dayItems(), pend = items.filter(dayPend), done = items.filter(function (x) { return x.state === "done"; }), later = items.filter(function (x) { return x.state === "later"; });
    var cur = dayCur(), R = S.main ? dayRecs() : { list: [], back: 0, skipped: [] }, yd = dayY(), d = dayOf(), P = S.dayPlan;
    var h = '<section class="card brief dayp" id="today-day" aria-label="오늘 하루"><div class="progress-row"><div><h2>🗓 오늘 하루</h2>' +
      (items.length ? "" : '<p class="small muted">오늘 할 일을 말하면 계획으로 정리해 보여 줘요 — 확인한 것만 저장돼요</p>') + "</div>" +
      (items.length ? '<span class="pill' + (done.length === items.length - later.length && done.length ? " good" : " accent") + '">✓ ' + done.length + "/" + (items.length - later.length) + "</span>" : "") + "</div>";
    h += dayNow(cur, w);
    h += '<div class="dq-in"><label class="sr" for="day-input">오늘 할 일 말하기</label><textarea id="day-input" class="grow" data-day="1" rows="2" enterkeyhint="done" placeholder="' + (items.length ? "✍ 더 넣거나 고치기 — 예: 5시에 장보기 추가, 운동은 빼, 광고 점검 4시로 옮겨" : "✍ 예: 10시에 운동 30분 하고, 점심 먹고 콘텐츠 대본 T3로 쓰고, 3시에 광고 점검, 저녁엔 단어 복습") + '">' + esc(S.dayDraft || "") + "</textarea>" +
      '<div class="row dq-inb">' + dayMic() + '<button type="button" class="btn primary" data-act="daysay"' + (P && (P.status === "wait" || P.status === "applying") ? " disabled" : "") + ">" + (P ? "새로 정리" : "계획 정리") + "</button></div></div>";
    if (S.dayMsg && S.dayMsg.t) h += '<p class="small dq-msg' + (S.dayMsg.err ? " err" : "") + '" role="status">' + esc(S.dayMsg.t) + (S.dayMsg.undo && S.dayUndo ? ' <button type="button" class="more" data-act="dayundo">되돌리기</button>' : "") + "</p>";
    h += dayPlanHtml(w);
    if (yd && !(d && d.carried)) {
      var left = (yd.items || []).filter(function (x) { return x.state !== "done"; }).filter(function (x) { return !DAYP.best(x.text, items, function (y) { return y.text; }, 0.82); });
      if (left.length) h += '<p class="small dq-carry">어제 못 한 일 ' + left.length + "개 — " + esc(left.slice(0, 3).map(function (x) { return noT(x.text); }).join(", ")) + (left.length > 3 ? " 외" : "") + ' <button type="button" class="btn quiet" data-act="daycarry"' + (w ? "" : " disabled") + ">오늘로 가져오기</button></p>";
    }
    var rl = P ? [] : dayRedoList();
    if (rl.length) h += '<p class="small dq-redo">말로 넣은 줄 ' + rl.length + "개(아직 시작 전) — 잘못 나뉘었으면 원문으로 다시 검토할 수 있어요 <button type=\"button\" class=\"btn quiet\" data-act=\"dayredo\">🔁 다시 정리</button></p>";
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
      if (r.t && next.items.some(function (x) { return x.task === r.t.key && x.state !== "done"; })) { S.dayMsg = { t: "이미 오늘에 있어요: " + r.text }; return false; }   /* 다른 기기에서 먼저 넣음 */
      var x = dayNew({ text: r.text }, r.t || null, "추천");
      var pend = next.items.filter(dayPend);
      next.items.splice(start ? (pend.length ? next.items.indexOf(pend[0]) : next.items.length) : next.items.length, 0, x);
      if (start) dayStartIn(next, x);
    }, { undo: true, msg: { t: (start ? "시작: " : "넣음: ") + r.text, undo: true } }) || render();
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
    if (/^dayp-/.test(act)) { dayPlanAct(act, t); return true; }
    if (act === "dayredo") { dayRedo(); return true; }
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
  /* ✏ 고치기 — 시간 · 길이 · 방법 · 이름만. 이은 태스크(task)는 그대로 두고 이름으로 다시 잇지 않는다 */
  function dayEdSave(id) {
    var el = document.getElementById("day-ed-" + id), v = String(el ? el.value : S.dayEdDraft || "").trim(); if (!v) return;
    var c = DAYP.parse(v, { apps: dayApps() }).filter(function (x) { return x.op === "add" || x.op === "edit"; })[0];
    if (!c) { S.dayMsg = { t: "고친 글을 못 읽었어요", err: true }; render(); return; }
    dayWrite(function (next) {
      var x = dayById(next, id); if (!x) return false;
      if (c.text) x.text = c.text;
      x.time = c.time || ""; x.slot = c.slot || ""; x.dur = +c.dur || 0; x.how = c.how || ""; x.app = c.app || ""; x.t3 = !!c.t3; x.raw = v;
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
