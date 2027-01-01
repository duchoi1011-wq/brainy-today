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
  /* 이월과 오늘 화면만 투영한다. 원래 체크와 원래 대화, 서버에 저장한 줄은 보존한다. */
  function dayStageRows(d) {
    var items = (d && d.items) || [];
    if (!S.pw || !S.main || typeof wtStage !== "function") return items;
    return items.map(function (x) {
      if (!x.task || !dayPend(x)) return x;
      var t = dayTask(x), f = wtStage(t);
      var carried = x.src === "어제";
      if (!carried && !/^(제안|고름|아침|추천)$/.test(x.src)) return x;
      if (f && f.decision) return Object.assign({}, x, { decisionPending: true });
      var done = t && stLive(t) === "done";
      if (!t && S.pw.by) {
        var old = Object.values(S.pw.by).filter(function (r) { return (r.oldNames || []).indexOf(x.task) >= 0; });
        done = old.length === 1 && old[0].status === "완료";
      }
      if (!done && !(f && (f.start >= d.date || (carried && !f.ready)))) return x;
      return Object.assign({}, x, { state: "done", stageDone: true });
    });
  }
  function dayItems() { return dayStageRows(dayOf()); }
  function dayHeldTask(x) { var t = x.task && dayTask(x); return !!t && stLive(t) === "hold"; }
  function dayPend(x) { return x.state !== "done" && x.state !== "later" && !dayHeldTask(x); }
  function dayY() { var y = ymd(new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - 1)), d = S.dayYd; return d && d.date === y ? Object.assign({}, d, { items: dayStageRows(d) }) : null; }
  function dayApps() { return appsAll().map(function (a) { return { key: a.key, name: a.name }; }); }
  function dayTask(it) { return it && it.task ? taskByName(it.task) : null; }
  /* 예전 말 입력 줄(정리 전) — 다시 정리를 확인할 때까지 지금 · 실행 목록에서 숨김. 「원래 목록 보기」를 누르면 보임 */
  function dayHeldMap() { var m = {}; if (!S.dayShowOrig) dayRedoList().forEach(function (x) { m[x.id] = 1; }); return m; }
  /* ▶ 오늘 할 일 차례 (2026-12-27 동욱 「업무진행은 오늘제안에서 컨펌한 일들 우선순위로 하고 볼수 있게 … 추가할수도 있게」) —
     기본 「중요도 순」: 이은 태스크의 A~D(직접 정한 값 › 자동 · home-map.js prioOf) › 바로 추가할 때 고른 중요도(x.pr) › 담은 차례(아침 제안은 제안 순서대로 담김).
     「담은 순서」로 바꾸면 저장한 차례 그대로 ↑↓ 로 직접 옮긴다. 고른 방식은 이 기기에만(brainy-daysort) — 저장한 목록 차례는 바꾸지 않는다 */
  var DAY_PR = { A: 0, B: 1, C: 2, D: 3 };
  function daySortMode() { try { return localStorage.getItem("brainy-daysort") === "mine" ? "mine" : "prio"; } catch (e) { return "prio"; } }
  function dayPrio(x) { var t = dayTask(x), p = ""; try { p = t ? prioOf(t) : ""; } catch (e) { p = ""; } return DAY_PR[p] != null ? p : DAY_PR[x.pr] != null ? x.pr : ""; }
  /* 중요도 순 = ☀️ 아침 제안에서 확정한 일(src 「아침」 — 고른 담기 · 전체 승인 담기 둘 다) 먼저, 그 묶음 안에서 A → D → 안 정함, 같으면 담은 차례.
     하는 중 · 내가 고른 지금 할 일(cur)은 dayCur · 목록 맨 위 자리가 따로 지킨다 (2026-12-27 Codex 검수 ① — 직접 추가 A 가 확정 제안보다 앞서던 것) */
  function dayMoGrp(x) { return x && x.src === "아침" ? 0 : 1; }
  function dayOrdered(L) {
    if (daySortMode() !== "prio") return L;
    return L.map(function (x, i) { var p = dayPrio(x); return { x: x, i: i, g: dayMoGrp(x), r: p ? DAY_PR[p] : 4 }; }).sort(function (a, b) { return a.g - b.g || a.r - b.r || a.i - b.i; }).map(function (o) { return o.x; });
  }
  function dayPrPill(x) {
    var p = dayPrio(x), t = dayTask(x), own = !!(t && typeof prioManual === "function" && prioManual(t));
    return (p ? '<span class="pill dq-pr pr-' + p + '" title="중요도 ' + p + (t ? (own ? " · 직접 정함" : " · 자동") : " · 추가할 때 정함") + '">' + p + "</span>" : "") + (x.src === "아침" ? '<span class="pill dq-src" title="아침 제안에서 확정해 담은 일">☀️ 제안</span>' : "");
  }
  function dayCur() {
    var H = dayHeldMap(), L = dayOrdered(dayItems().filter(function (x) { return dayPend(x) && !H[x.id]; })), d = dayOf(), c = d && d.cur ? L.filter(function (x) { return x.id === d.cur; })[0] : null;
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
      if (o.draft != null) { if (o.prj) S.dpaF = Object.assign({}, S.dpaF || {}, { proj: o.prj, text: o.draft }); else if (o.add) S.dayAddDraft = o.draft; else S.dayDraft = o.draft; }   /* 말한 · 적은 글은 남겨 다시 누르면 되게 */
      S.dayMsg = { t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결") + ") — 잠시 뒤 다시 눌러 주세요", err: true };
      if (o.fail) o.fail(e);
      render();
    });
    return true;
  }

  /* 열린 태스크 — 끝이 아닌 것 전부(프로젝트 밖 · 미분류 포함) */
  function dayOpenTasks() { return S.main ? tasksAll().filter(function (t) { return stLive(t) !== "done"; }) : []; }
  /* 고른 열쇠 그대로 — 이름 비슷한 것으로 바꾸지 않는다(tkey 는 앞 T- · 띄어쓰기만 맞춤) */
  function dayTaskOpen(k) { var t = k ? taskByName(k) : null; return t && stLive(t) !== "done" && stLive(t) !== "hold" && stLive(t) !== "wait" && !adBlock(t) ? t : null; }
  function dayStep(t) { try { var n = nextOf(t); return n && n.tx && !n.all ? noT(n.tx) : ""; } catch (e) { return ""; } }
  /* 실행 앱 — 고른 태스크의 앱(taskApp)이 먼저, 못 정하면 말한 앱 */
  function dayTaskAppOf(t) { try { var ta = t && taskApp(t); return (ta && ta.app) || null; } catch (e) { return null; } }
  function dayTaskAppKey(t) { var a = dayTaskAppOf(t); return (a && a.key) || ""; }
  function dayRowApp(r) { var pk = r && r.op === "add" && r.pick && r.pick !== "__new" ? dayTaskOpen(r.pick) : null; return (pk && dayTaskAppKey(pk)) || (r && r.app) || ""; }

  /* ---------- 내 태스크 검색 · 추천 재료 (DAYFIND, src/day-find.js) — 모든 태스크(보류 · 끝 · 오늘에 있음은 결과에서 주의로 보임).
     제목 · 미션(missionOf) · 프로젝트 · 실행 앱 이름(taskApp(t).app.name) · 다음 걸음. 다시 그릴 때마다 만들지 않게 잠깐 기억 ---------- */
  var dayFindMemo = null;
  function dayFinder() { return typeof DAYFIND !== "undefined" ? DAYFIND : window.DAYFIND || null; }
  /* 실제 연결된 광고 과 코드 — 실행 앱이 광고 실습일 때만(수동으로 다른 앱이면 ""), 작업실이 이어 둔 코드 그대로 */
  function dayAdCode(t) { try { var a = dayTaskAppOf(t); return a && a.key === "ad" ? pwAd(t) || "" : ""; } catch (e) { return ""; } }
  function dayFindDocs() {
    var sig = dayCtxSig() + "|" + (S.pw ? S.pw.at || 1 : 0) + "|" + ((S.day && S.day.updatedAt) || "") + "|" + dayItems().length + "|" + !!S.dayShowOrig + "|" + JSON.stringify((S.prio && S.prio.app) || {}) + "|" + (S.cw ? S.cw.at || 1 : 0);
    if (dayFindMemo && dayFindMemo.sig === sig && Date.now() - dayFindMemo.at < 10000) return dayFindMemo.docs;
    var inM = dayPkIn(), by = {}, docs = S.main ? tasksAll().map(function (t) {
      var st = stLive(t), a = dayTaskAppOf(t), x = inM[t.key], m = "";
      try { m = missionOf(t) || ""; } catch (e) {}
      var d = { key: t.key, title: noT(t.title), mission: noT(m), project: tgWhere(t), app: a && a.name ? a.name + (dayAdCode(t) ? " " + dayAdCode(t) : "") : "", next: st !== "done" ? dayStep(t) : "", st: st, today: x ? x.state || "todo" : "", lock: false };
      try { d.lock = st !== "done" && st !== "hold" && !!adBlock(t); } catch (e) {}
      by[t.key] = d; return d;
    }) : [];
    dayFindMemo = { sig: sig, at: Date.now(), docs: docs, by: by };
    return docs;
  }
  function dayFindDoc(k) { dayFindDocs(); return (dayFindMemo && dayFindMemo.by[k]) || null; }
  /* 고를 때 주의 — 오늘에 이미 있음(고를 수는 있음) · 보류 · 끝 · 앞 과 먼저(고를 수 없음) */
  function dayFindWarn(d) {
    if (!d) return null;
    if (d.st === "done") return { t: "끝난 일 — 고를 수 없어요", off: true };
    if (d.st === "hold") return { t: "보류 중 — 고를 수 없어요", off: true };
    if (d.lock) return { t: "앞 과 먼저 — 고를 수 없어요", off: true };
    if (d.today) return { t: "📅 " + (DPK_IN[d.today] || "오늘에 있음"), off: false };
    return null;
  }

  /* 넣을 자리 — 「먼저」는 남은 일 맨 앞, 「마지막」은 끝, 시간이 있으면 시간 있는 남은 일 사이에서 그 시간 순, 아니면 끝 */
  function dayInsertAt(items, it) {
    var pend = function (x) { return dayPend(x); };
    if (it.pos === "first") { for (var i = 0; i < items.length; i++) if (pend(items[i])) return i; return items.length; }
    if (it.pos === "last") return items.length;
    var m = DAYP.sortMin(it); if (m == null) return items.length;
    for (var j = 0; j < items.length; j++) { var mj = DAYP.sortMin(items[j]); if (pend(items[j]) && mj != null && mj > m) return j; }
    return items.length;
  }
  /* 활성 프로젝트 · L3 · 미션 목록 — 새 일을 프로젝트·미션에 연결할 때 AI · 규칙 · 선택 칸이 함께 쓴다 (보관 허브 제외) */
  function dayProjects() {
    var d = typeof l3D === "function" ? l3D() : null;
    var list = typeof projMain === "function" ? projMain() : [];
    return list.filter(function (p) {
      if (!p || !p.name) return false;
      var h = d && typeof L3 !== "undefined" ? L3.hub(d, p.name, list) : null;   /* 띄어쓰기 · 줄임 이름만 다른 보관 허브도 빼기(홈 archOf 와 한 규칙) */
      return !(h && h.arch);
    }).map(function (p) {
      var ms = [], l3 = "";
      try { ms = missionsOf(p.name).map(function (m) { return m.name; }).filter(Boolean); } catch (e) {}
      try { l3 = typeof l3Name === "function" ? l3Name(p.name) : ""; } catch (e) {}
      return { name: p.name, l3: l3, goal: p.deliverable || "", missions: ms };
    });
  }
  function dayProjByName(name) {
    if (!name) return null;
    var ps = dayProjects();
    for (var i = 0; i < ps.length; i++) if (ps[i].name === name) return ps[i];
    return null;
  }
  function dayNew(c, task, src) {
    var tk = task || null;
    var it = { id: "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: c.text || (tk ? noT(tk.title) : ""), raw: c.raw || "", time: c.time || "", slot: c.slot || "", dur: +c.dur || 0,
      how: c.how || "", app: c.app || "", t3: !!c.t3, task: tk ? tk.key : "", src: src || "말", state: "todo", at: dayIso() };
    /* 직접 고른 제안에만 표시. 오늘 목록을 다른 날로 옮겨도 다시 시작하지 않는다. */
    if (tk && (src === "제안" || src === "아침" || src === "추천" || (src === "고름" && c.pick))
        && typeof TALKHUB === "object" && !adBlock(tk)) {
      it.pickWk = TALKHUB.handKey({ proj: tk.proj || "", title: tk.key });
      it.pickDay = TODAY;
    }
    if (!tk && c.proj) { it.proj = String(c.proj).trim(); if (c.mission) it.mission = String(c.mission).trim(); it.kind = "project"; }
    else it.kind = tk ? "task" : "daily";
    return it;
  }
  /* 🧵 골라서 T3로 한번에 (2027-01-01 동욱 「담은일 t3대화창들로 넘겨서 한번에 일하기 버튼」 · 「선택클릭해서 한번에 넘겨 진행되게」)
     단추를 누르면 오늘 목록이 고르는 목록으로 바뀌고, 고른 일마다 맥이 T3 대화를 하나씩 연다(pick_t3.py — 하루 한 번 · 동시에 최대 3개).
     새로 보내는 길을 만들지 않고 제안 담기와 같은 표시(pickWk · pickDay)를 붙인다. pickAll 은 여기서 직접 넘긴 줄 — 직접 적은 일 · 어제에서 넘어온 일도 맥이 받게. */
  var DAY_T3 = { run: "실행 중", wait: "답변 대기", queue: "시작 대기", end: "결과 도착", stop: "중단됨", unk: "T3에서 확인 필요", idle: "T3에서 확인 필요" };
  /* 줄 하나 — { ok, wk } 고를 수 있음 · { st, href } 이미 넘김 · { why } 못 넘기는 이유 */
  function dayT3Of(x) {
    if (!x.task) return { why: "연결된 태스크가 없어요" };
    var t = dayTaskOpen(x.task), p = t && pwOf(t), link = p && p.t3;
    if (!t) return { why: "대기 중이거나 앞의 일이 먼저예요" };
    var wk = TALKHUB.handKey({ proj: t.proj || "", title: t.key }), mine = link && link.wk === wk ? link : null;
    if (mine && mine.block) return { why: "지난 T3 대화의 끝을 맥이 확인하지 못했어요 — T3에서 이어 주세요" };
    if (mine && (mine.pick === TODAY || mine.st === "run")) {
      var v = T3R.view(mine, { wk: wk, touch: t3Touch() });
      return { st: mine.st === "unconfirmed" || !v ? "unk" : v.st === "run" && mine.waiting ? "wait" : v.st, chat: T3CHAT.link(mine, v), href: v ? v.href : "" };
    }
    if (x.decisionPending) return { why: "내가 정할 것이 남았어요" };
    if (dayItems().filter(function (y) { return y.task === x.task; }).length > 1) return { why: "같은 일이 두 줄이에요" };
    if (x.pickDay === TODAY && x.pickWk === wk) return { st: "queue", href: "" };
    return { ok: true, wk: wk };
  }
  function dayT3Rows() { var H = dayHeldMap(); return dayOrdered(dayItems().filter(function (x) { return !H[x.id] && dayPend(x); })).map(function (x) { return { x: x, s: dayT3Of(x) }; }); }
  function dayT3Box(w) {
    if (!S.main) return "";
    if (!S.pw) return '<div class="dq-t3"><p class="small muted" role="status">T3에 넘긴 일을 확인하는 중…</p></div>';
    var M = S.dayMsg && S.dayMsg.t3 ? S.dayMsg : null;   /* 누른 결과는 누른 자리에 */
    var msg = M ? '<p class="small dq-msg' + (M.err ? " err" : "") + '" role="status" tabindex="-1">' + esc(M.t) + (M.undo && S.dayUndo ? ' <button type="button" class="more" data-act="dayundo">되돌리기</button>' : "") + "</p>" : "";
    if (S.dayT3Busy) return '<div class="dq-t3">' + msg + "</div>";
    var R = dayT3Rows(), can = R.filter(function (r) { return r.s.ok; }), cnt = {}, on = S.dayT3Sel;
    R.forEach(function (r) { if (r.s.st) cnt[DAY_T3[r.s.st]] = (cnt[DAY_T3[r.s.st]] || 0) + 1; });
    var sent = Object.keys(cnt).map(function (k) { return k + " " + cnt[k]; }).join(" · "), off = w && S.dayReady ? "" : " disabled";
    var pause = S.ops && S.ops.paused ? " · 지금은 전체 일시정지라 풀면 시작해요" : "";
    if (!on) return '<div class="dq-t3">' + msg + '<button type="button" class="btn primary" data-act="dayt3open"' + off + ">🧵 골라서 T3로 한번에</button>" +
      (sent ? '<a class="btn" href="#work/now">T3 진행 보기 →</a><p class="small muted">T3 — ' + esc(sent) + (cnt[DAY_T3.queue] ? " · 맥이 켜져 있어야 시작해요" : "") + pause + "</p>" : "") + "</div>";
    var nSel = can.filter(function (r) { return on[r.x.id]; }).length, all = can.length && nSel === can.length;
    return '<section class="dq-t3 on" aria-labelledby="dqt-h"><h3 id="dqt-h" tabindex="-1">T3로 넘길 일 고르기</h3>' +
      '<p class="small muted">' + (can.length ? "고른 일마다 T3 대화가 따로 열려요 · 맥에서 차례로 시작하고 동시에 최대 3개" + pause : "새로 넘길 일이 없어요 — 이미 T3에 넘겼거나 지금 시작할 수 없는 일이에요") + "</p>" +
      (can.length > 1 ? '<button type="button" class="btn quiet" data-act="dayt3every" aria-pressed="' + !!all + '">' + (all ? "모두 풀기" : "모두 고르기 " + can.length) + "</button>" : "") +
      '<ul class="dq-t3-l">' + R.map(function (r) {
        var x = r.x, s = r.s, sel = !!on[x.id], nm = "<b>" + esc(noT(x.text)) + "</b>";
        if (s.ok) return '<li><button type="button" class="dq-t3-i" data-act="dayt3pick" data-id="' + esc(x.id) + '" aria-pressed="' + sel + '"><span class="dq-t3-c" aria-hidden="true">' + (sel ? "✓" : "") + "</span><span>" + dayPrPill(x) + nm + "</span></button></li>";
        if (s.chat) return '<li class="dq-t3-i no tc-day"><a class="tc-open" data-tc href="' + s.chat + '"><span>' + nm + '<span class="small muted">T3 · ' + esc(DAY_T3[s.st]) + '</span></span><strong>대화 이어가기</strong></a>' + T3CHAT.mac(s) + '</li>';
        return '<li class="dq-t3-i no"><span>' + nm + ' <span class="small muted">' + esc(s.st ? "T3 · " + DAY_T3[s.st] : s.why) + "</span></span>" + (s.href ? '<a class="btn" data-t3resume href="' + esc(s.href) + '" aria-label="' + esc(noT(x.text)) + ' T3 대화 열기">열기 ↗</a>' : "") + "</li>";
      }).join("") + "</ul>" +
      '<div class="dq-t3-f">' + msg + '<button type="button" class="btn quiet" data-act="dayt3no">' + (can.length ? "취소" : "닫기") + "</button>" +
      (can.length ? '<button type="button" class="btn primary" data-act="dayt3go"' + (nSel ? off : " disabled") + ">" + (nSel ? "고른 " + nSel + "개 T3로 한번에 진행" : "일을 골라 주세요") + "</button>" : "") + "</div></section>";
  }
  function dayT3Focus(sel) { setTimeout(function () { var e = document.querySelector(sel); if (e) e.focus({ preventScroll: true }); }, 0); }
  function dayT3Act(act, t) {
    var id = t.getAttribute("data-id"), on = S.dayT3Sel;
    if (act === "dayt3open") { S.dayT3Sel = {}; S.dayMsg = null; render(); dayT3Focus("#dqt-h"); return; }
    if (act === "dayt3no") { S.dayT3Sel = null; render(); dayT3Focus('[data-act="dayt3open"]'); return; }
    if (!on) return;
    var can = dayT3Rows().filter(function (r) { return r.s.ok; });
    if (act === "dayt3pick") { if (on[id]) delete on[id]; else on[id] = 1; render(); dayT3Focus('[data-act="dayt3pick"][data-id="' + id + '"]'); return; }
    if (act === "dayt3every") { var all = can.every(function (r) { return on[r.x.id]; }); S.dayT3Sel = {}; if (!all) can.forEach(function (r) { S.dayT3Sel[r.x.id] = 1; }); render(); dayT3Focus('[data-act="dayt3every"]'); return; }
    /* dayt3go — 누른 순간 다시 가린다. 그 사이 끝났거나 이미 넘어간 일은 빠진다 */
    if (ymd(new Date()) !== TODAY) { S.dayMsg = { t: "날짜가 바뀌어 넘기지 않았어요 — 새로고침해 주세요", err: true, t3: true }; render(); return; }
    var go = can.filter(function (r) { return on[r.x.id]; });
    if (!go.length) { S.dayMsg = { t: "고른 일의 상태가 바뀌어 넘기지 않았어요 — 다시 골라 주세요", err: true, t3: true }; render(); return; }
    S.dayT3Busy = true;   /* 저장이 확인되기 전에는 「시작 대기」라고 하지 않는다 */
    var end = function (m) { S.dayT3Busy = false; S.dayMsg = Object.assign(m, { t3: true }); setTimeout(function () { var b = document.querySelector(".dq-t3 .dq-msg"); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "center" }); } }, 0); };
    if (!dayWrite(function (next) {
      go.forEach(function (r) { var y = dayById(next, r.x.id); if (y) { y.kind = "task"; y.pickWk = r.s.wk; y.pickDay = TODAY; y.pickAll = true; } });
    }, { undo: true, msg: { t: "T3로 넘기는 중…", t3: true },
      ok: function () { S.dayT3Sel = null; end({ t: go.length + "개를 T3로 넘겼어요 — 맥에서 차례로 시작해요. 되돌리면 아직 시작 전인 일만 멈춰요", undo: true }); },
      fail: function () { end({ t: "저장하지 못해 넘기지 않았어요 — 다시 눌러 주세요", err: true }); } })) { end(S.dayMsg || { t: "넘기지 못했어요", err: true }); render(); }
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
      var o = { key: t.key, title: noT(t.title), l3: "", project: tgWhere(t), next: dayStep(t), why: "", criteria: [], status: stLive(t), app: "", blocked: false };
      try { o.l3 = typeof l3Name === "function" ? l3Name(t.proj) || "" : ""; } catch (e) {}
      try { var w = whatOf(t); if (w && w.tx) o.why = clip(noT(w.tx), 300); } catch (e) {}
      try { o.criteria = critLive(t).filter(function (c) { return !c.done; }).map(function (c) { return c.t; }).slice(0, 12); } catch (e) {}
      try { var ta = taskApp(t); o.app = (ta && ta.app && ta.app.key) || ""; } catch (e) {}
      try { o.mission = noT(missionOf(t) || ""); } catch (e) {}
      try { o.blocked = o.status === "hold" || !!adBlock(t); } catch (e) {}
      return o;
    });
    var items = dayItems().filter(function (x) { return !excl[x.id]; }).map(function (x) { return { id: x.id, text: x.text, task: x.task || "", proj: x.proj || "", mission: x.mission || "", how: x.how || "", state: x.state || "todo" }; });
    return { tasks: tasks, projects: dayProjects(), items: items, apps: dayApps(), today: TODAY };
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
      /* AI · 규칙이 놓쳐도 줄의 제목 · 원문 · 방법으로 내 태스크를 찾아 추천에 보탠다. 말에 없는 검증 · 참고 같은 곁가지 일은 거른다 */
      var F = op === "add" ? dayFinder() : null;
      if (F) {
        var probe = { text: c.text, raw: c.raw, how: c.how };
        cands = cands.filter(function (k) { var d = dayFindDoc(k.key); return !(d && F.meta(probe, d)); });
        /* 줄이 정확히 말한 과(C2 · 광고 실습 M1 …)는 AI · 규칙 후보가 다른 과로 자리를 채웠어도 맨 앞에 — 말한 것과 다른 과 후보는 뺀다 */
        var nm = F.named ? F.named(probe, dayFindDocs(), { n: 5 }) : null;
        if (nm && nm.length) {
          var want = {}; nm.forEach(function (x) { want[x.key] = 1; });
          cands = cands.filter(function (k) { var d = dayFindDoc(k.key); return want[k.key] || !(d && F.lessonOf(d.app)); });
          seen = {}; cands.forEach(function (k) { seen[k.key] = 1; });
          var head = [];
          nm.forEach(function (x) {
            var t = dayTaskOpen(x.key); if (!t) return;
            var old = cands.filter(function (k) { return k.key === t.key; })[0];
            head.push(old || { key: t.key, why: String(x.why || "").slice(0, 160), step: String(x.step || dayStep(t)).slice(0, 200), find: true });
          });
          cands = head.concat(cands.filter(function (k) { return !want[k.key]; })).slice(0, 5); seen = {}; cands.forEach(function (k) { seen[k.key] = 1; });
        }
        if (cands.length < 3) F.suggest(probe, dayFindDocs(), { n: 3 - cands.length, skip: seen }).forEach(function (s) {
          var t = dayTaskOpen(s.key); if (!t || seen[t.key]) return;
          seen[t.key] = 1; cands.push({ key: t.key, why: String(s.why || "").slice(0, 160), step: String(s.step || dayStep(t)).slice(0, 200), find: true });
        });
      }
      var po = op === "add" && c.project ? dayProjByName(c.project) : null;
      var pmis = po && c.mission && po.missions.indexOf(c.mission) >= 0 ? c.mission : "";
      var r = { i: out.length, op: op, text: String(c.text || "").trim().slice(0, 120), raw: String(c.raw || "").trim().slice(0, 300), how: String(c.how || "").trim().slice(0, 120), part: "", question: q,
        time: /^\d\d:\d\d$/.test(c.time || "") ? c.time : "", slot: String(c.slot || "").slice(0, 6), dur: Math.max(0, Math.min(1440, Math.round(+c.dur || 0))), app: c.app && appByKey(c.app) ? c.app : "", t3: !!c.t3,
        find: String(c.find || "").trim().slice(0, 120), pos: c.pos === "first" || c.pos === "last" ? c.pos : "", cands: cands,
        proj: po ? po.name : "", mission: pmis, projWhy: po ? String(c.projWhy || "").trim().slice(0, 140) : "",
        pick: "", target: "", ok: false, skip: false, q: "" };
      if (!r.text && !r.find) return;
      if (op === "add" && !cands.length && !q) r.pick = r.proj ? "__proj" : "__new";   /* 후보 · 물음 없으면 프로젝트 새 태스크 또는 일상 새 일 — 그래도 확인 뒤 반영 */
      out.push(r);
    });
    return out;
  }
  /* 아직 못 고른 것 — 있으면 확인 · 반영 안 됨 */
  function dayNeed(r) {
    if (r.op === "add") {
      if (!r.text) return "제목을 써 주세요";
      if (!r.pick) return r.cands.length ? "이을 태스크를 고르거나 「프로젝트·미션 새 태스크」 · 「일상 새 일」을 눌러 주세요" : "제목이 맞는지 보고 분류(기존 태스크 · 프로젝트 · 일상)를 골라 주세요";
      if (r.pick === "__proj") return r.proj ? "" : "연결할 프로젝트를 골라 주세요";
      if (r.pick !== "__new" && !dayTaskOpen(r.pick)) return "고른 태스크가 목록에서 사라졌어요 — 다시 골라 주세요";
      return "";
    }
    if (!r.target) return "어느 줄을 " + DAY_OPK[r.op] + " 할지 골라 주세요";
    if (/^t:/.test(r.target) ? !dayTaskOpen(r.target.slice(2)) : !dayItems().some(function (x) { return x.id === r.target; })) return "고른 줄이 사라졌어요 — 다시 골라 주세요";
    return "";
  }
  function dayPlanRowBy(i) { var P = S.dayPlan; return P ? P.rows.filter(function (r) { return String(r.i) === String(i); })[0] || null : null; }
  function dayPlanStop() {
    dayPlanSeq++;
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
  function dayPlanTouched(P) { return !!(P && (P.touched || P.rows.some(function (r) { return r.ok || r.target || (r.pick && r.pick !== "__new"); }))); }
  function dayPlanStart(text, mode, targets) {
    var P0 = S.dayPlan;
    if (P0 && P0.status === "applying") { S.dayMsg = { t: "반영하는 중이에요 — 끝나면 다시 눌러 주세요", err: true }; render(); return; }
    /* 예전 말 정리 검토는 버리지 않고 접어 둔다(새 계획을 닫으면 요약으로 다시 보임) */
    if (P0 && P0 === S.dayRev && mode === "new") { dayPlanStop(); if (P0.status === "wait") P0.status = P0.rows.length ? "ready" : "wait"; P0.shut = true; }
    else if (dayPlanTouched(P0) && !window.confirm("검토 중인 계획을 버리고 새로 정리할까요?")) return;
    dayPlanStop();
    if (document.activeElement && document.activeElement.id === "day-input") document.activeElement.blur();
    S.dayPlan = dayPlanNew(text, mode, targets);
    if (mode === "redo") S.dayRev = S.dayPlan;
    S.dayMsg = null;
    dayPropose(mode === "redo");   /* 다시 정리는 기기에서 바로 — AI 는 「AI로 다시 정리」를 눌렀을 때만 */
    dayPlanScroll();
  }
  function dayPlanNew(text, mode, targets) {
    return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), mode: mode, text: text, targets: targets || [], rows: [], status: "wait", ai: false, note: "", why: "", err: "", original: JSON.stringify(dayRedoList()), ctxSig: dayCtxSig() };
  }
  /* 태스크 · 작업실 값이 새로 읽혔는지 — 바뀌면 손대지 않은 기기 정리를 다시 맞춘다(AI 는 다시 안 부름) */
  function dayCtxSig() { return (S.main ? S.main.generatedAt || "m" : "") + "|" + (S.pw ? S.pw.at || "p" : "") + "|" + dayOpenTasks().length; }
  function dayPropose(local, why, quiet) {
    var P = S.dayPlan; if (!P) return;
    dayPlanStop();
    var seq = ++dayPlanSeq, ctl = typeof AbortController === "function" ? new AbortController() : null, DI = dayIntent(), excl = {};
    dayPlanCtl = ctl || { abort: function () {} }; P.seq = seq; P.status = "wait"; P.local = !!local; P.err = ""; P.why = why || ""; P.ctxSig = dayCtxSig();
    P.targets.forEach(function (id) { excl[id] = 1; });
    function live() { return S.dayPlan === P && P.seq === seq && dayPlanSeq === seq; }
    if (!local) dayPlanTimer = setTimeout(function () { if (live()) dayPropose(true, "AI 정리가 늦어 간단히 정리했어요"); }, DAY_AI_MS);
    if (!quiet) render();
    var go;
    try { go = DI && typeof DI.propose === "function" ? Promise.resolve(DI.propose(P.text, dayCtx(excl), { sample: S.sample, signal: ctl ? ctl.signal : undefined, local: !!local })) : dayLocal(P.text); }
    catch (e) { go = Promise.reject(e); }
    go.then(function (res) {
      if (!live()) return;   /* 늦게 온 옛 답 · 취소한 뒤 온 답은 버림 */
      if (dayPlanTimer) { clearTimeout(dayPlanTimer); dayPlanTimer = 0; }
      dayPlanCtl = null;
      var rows = dayRowsOf(res);
      if (!rows.length) { P.status = "err"; P.err = "할 일을 못 읽었어요 — 글을 고쳐 다시 정리해 주세요"; render(); return; }
      P.rows = rows; P.nextI = rows.length; P.touched = false; P.ai = !!(res && res.ai); P.note = String((res && res.note) || "").slice(0, 300); P.status = "ready";
      render(); if (!quiet) dayPlanScroll();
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
  function dayRedoText(L) {
    var seen = {}, parts = [];
    L.forEach(function (x) { var s = String(x.raw || x.text || "").trim(); if (s && !seen[s]) { seen[s] = 1; parts.push(s); } });
    return parts.join("\n");
  }
  function dayRedo() {
    var L = dayRedoList();
    if (!L.length) { S.dayMsg = { t: "다시 정리할 말 입력 줄이 없어요" }; render(); return; }
    if (S.dayRev && S.dayRev.original === JSON.stringify(L)) { dayRevOpen(); return; }
    var seen = {}, parts = [];
    L.forEach(function (x) { var s = String(x.raw || x.text || "").trim(); if (s && !seen[s]) { seen[s] = 1; parts.push(s); } });
    dayPlanStart(parts.join("\n"), "redo", L.map(function (x) { return x.id; }));
  }
  /* 예전 말 입력 줄 자동 검토 — 오늘에 들어오면 누르지 않아도 맨 위에(저장 · 연결 없음). 기기 정리 먼저, AI 는 누를 때만.
     닫으면 요약 · 다시 열기, 탭을 떠났다 오거나 새로 열면 다시 펼침. 다른 기기에서 원래 줄이 바뀌면 손대지 않았을 땐 다시 정리, 고쳤으면 알림 */
  function dayAuto() {
    var L = dayRedoList(), R = S.dayRev, P = S.dayPlan;
    if (!L.length) {
      if (R && R.status !== "applying") { if (P === R) { dayPlanStop(); S.dayPlan = null; } S.dayRev = null; }
      if (!S.dayRev) S.dayShowOrig = false;
      return;
    }
    var sig = JSON.stringify(L), keepShut = false;
    if (R && R.status !== "applying") {
      if (R.original === sig) R.stale = false;
      else if (dayPlanTouched(R)) R.stale = true;
      else { keepShut = !!R.shut; if (P === R) { dayPlanStop(); S.dayPlan = P = null; } R = S.dayRev = null; }
    }
    var fresh = !S.dayRevSeen; S.dayRevSeen = true;
    if (!R) {
      R = S.dayRev = dayPlanNew(dayRedoText(L), "redo", L.map(function (x) { return x.id; }));
      R.shut = S.dayRevQuiet || (!fresh && keepShut);
      if (S.dayRevQuiet) { S.dayShowOrig = true; S.dayRevQuiet = false; }
    }
    if (!P) { S.dayPlan = P = R; }
    if (P === R && fresh) { R.shut = false; S.dayShowOrig = false; dayRevJump(); }
    if (P === R && (R.status === "wait" ? R.seq == null || !dayPlanCtl : R.status === "ready" && R.local && !dayPlanTouched(R) && R.ctxSig !== dayCtxSig())) dayPropose(true, "", true);
  }
  /* 처음 들어올 때 — 지난 스크롤 위치 복원보다 이 칸이 먼저. 그냥 들어올 때(#today = ▶ 진행 칸)는 진행 칸에 「말 입력 정리 대기」 한 줄로 알리고,
     ✍ 기록 칸(#today/day)일 때만 탭 줄이 보이게 맞춘다 (2026-12-23 오늘 실행 안쪽 탭) */
  function dayRevJump() {
    var go = function () { if (S.tab !== "today" || !S.dayRev || S.dayRev.shut || location.hash !== "#today/day") return; dayStopRestore(); tdPaneTop(); };
    setTimeout(go, 0); setTimeout(go, 150);
  }
  function dayRevOpen() {
    var R = S.dayRev; if (!R) { dayRedo(); return; }
    var P = S.dayPlan;
    if (P && P !== R) {
      if (P.status === "wait" || P.status === "applying") { S.dayMsg = { t: "새 계획을 정리 · 반영하는 중이에요 — 끝나면 다시 열어 주세요", err: true }; render(); return; }
      if (dayPlanTouched(P) && !window.confirm("검토 중인 새 계획을 닫고 예전 말 정리를 열까요?")) return;
      dayPlanStop();
    }
    S.dayPlan = R; R.shut = false;
    if (R.status === "wait") dayPropose(true, "", true);
    render(); dayPlanScroll("#day-plan");
  }
  /* 반영 — 확인한 줄만. 같은 계획을 다시 눌러도 같은 줄 id 라 두 번 안 들어감 */
  function dayPlanApply() {
    var P = S.dayPlan; if (!P || P.status !== "ready") return;
    var go = P.rows.filter(function (r) { return r.ok && !r.skip && !dayNeed(r); });
    var allOut = P.mode === "redo" && P.targets.length && !P.rows.some(function (r) { return !r.skip; });   /* 제안을 모두 삭제 — 원래 줄만 뺀다 */
    if (!go.length && !allOut) { P.err = "확인한 줄이 없어요 — 줄마다 고르거나 「✓ 확인」을 눌러 주세요"; render(); return; }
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
      ran = true; R = { add: [], link: [], projLink: [], chg: [], dup: [], miss: [], rep: 0 }; handled = {};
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
          var isProj = r.pick === "__proj";
          var tk = r.pick !== "__new" && !isProj ? dayTaskOpen(r.pick) : null;
          if (r.pick !== "__new" && !isProj && !tk) { R.miss.push(r.text + "(태스크가 사라짐)"); return; }
          /* 같은 태스크라도 오늘 할 부분이 다르면 따로 넣는다(같은 부분일 때만 「이미 있어요」) */
          var dup = tk ? L.filter(function (x) { return x.task === tk.key && x.state !== "done" && DAYP.norm(x.part || "") === DAYP.norm(r.part || ""); })[0]
            : L.filter(function (x) { return dayPend(x) && DAYP.norm(x.text) === DAYP.norm(r.text) && (x.proj || "") === (isProj ? r.proj || "" : ""); })[0];
          handled[r.i] = 1;
          if (dup) { if (dup.state === "later") { dup.state = "todo"; R.chg.push(noT(dup.text) + " 다시 올림"); } else R.dup.push(noT(dup.text)); return; }
          var it = dayNew({ text: r.text, raw: r.raw, time: r.time, slot: r.slot, dur: r.dur, how: r.how, app: (tk && dayTaskAppKey(tk)) || r.app, t3: r.t3, proj: isProj ? r.proj : "", mission: isProj ? r.mission : "" }, tk, "확인");   /* 실행 앱은 고른 태스크의 앱이 먼저 */
          it.id = id; if (r.part) it.part = r.part;
          if (at >= 0) { L.splice(Math.min(at, L.length), 0, it); at++; } else { it.pos = r.pos; L.splice(dayInsertAt(L, it), 0, it); delete it.pos; }
          R.add.push(it.text);
          if (tk) R.link.push(it.text + " → " + noT(tk.title));
          else if (isProj && r.proj) R.projLink.push(it.text + " → " + r.proj + (r.mission ? " › " + r.mission : ""));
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
      if (R.rep) bits.push(go.length ? "말 입력 " + R.rep + "줄을 정리한 줄로 바꿈" : "말 입력 " + R.rep + "줄을 오늘에서 뺌");
      if (R.add.length) bits.push(R.add.length + "개 넣음");
      if (R.link.length) bits.push("고른 태스크와 이음: " + R.link.join(", "));
      if (R.projLink.length) bits.push("프로젝트·미션 지정: " + R.projLink.join(", "));
      if (R.chg.length) bits.push(R.chg.join(", "));
      if (R.dup.length) bits.push("이미 있어요: " + R.dup.join(", "));
      if (R.miss.length) bits.push("못 함: " + R.miss.join(", "));
      o.msg = { t: bits.join(" · ") || "바뀐 것이 없어요", undo: !!(R.add.length || R.chg.length || R.rep), err: !R.add.length && !R.chg.length && !R.rep && !R.dup.length };
      if (!R.add.length && !R.chg.length && !R.rep) return false;
    }
    o.ok = function () {
      if (S.dayRev === P) { S.dayRev = null; S.dayShowOrig = false; }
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
        if (!P.rows.length) { S.dayPlan = null; if (S.dayRev === P) S.dayRev = null; if (String(S.dayDraft || "").trim() === P.text) S.dayDraft = ""; }
      }
      render();
    }
  }
  function dayPlanAct(act, el) {
    if (act === "dayp-open") { dayRevOpen(); return; }
    if (act === "dayp-orig") { S.dayShowOrig = !S.dayShowOrig; render(); if (S.dayShowOrig) dayPlanScroll(".dq-list"); return; }
    var P = S.dayPlan; if (!P) return;
    if (act === "dayp-cancel") {
      if (P.status === "applying") return;
      if (P === S.dayRev) {   /* 예전 말 정리는 닫아도 버리지 않는다 — 제안 요약 · 다시 열기 · 원래 목록 보기 */
        if (P.status === "wait") { dayPlanStop(); if (P.rows.length) { P.status = "ready"; P.why = "AI 정리를 멈췄어요 — 기기에서 정리한 제안 그대로예요"; } else { dayPropose(true, "", true); } }
        P.shut = true; render(); dayPlanScroll("#day-rev"); return;
      }
      dayPlanStop(); S.dayPlan = null; render(); return;
    }
    if (act === "dayp-local") { if (P.status === "wait" || P.status === "err") dayPropose(true, "기기에서 정리했어요. 제목과 연결할 일을 확인해 주세요."); return; }
    if (act === "dayp-retry") {
      if (P.status !== "err" && P.status !== "ready") return;
      if (P.status === "ready" && dayPlanTouched(P) && !window.confirm("고친 내용이 AI 정리로 바뀌어요. AI로 다시 정리할까요?")) return;
      dayPropose(false); return;
    }
    if (act === "dayp-rebuild") {   /* 원래 목록이 다른 기기에서 바뀜 — 지금 목록으로 기기에서 다시 */
      if (P.status === "applying" || (dayPlanTouched(P) && !window.confirm("고친 제안을 버리고 지금 목록으로 다시 정리할까요?"))) return;
      dayPlanStop(); var L0 = dayRedoList();
      if (!L0.length) { S.dayPlan = null; if (S.dayRev === P) S.dayRev = null; S.dayMsg = { t: "다시 정리할 말 입력 줄이 없어요 — 다른 기기에서 이미 정리됐어요" }; render(); return; }
      S.dayPlan = S.dayRev = dayPlanNew(dayRedoText(L0), "redo", L0.map(function (x) { return x.id; }));
      dayPropose(true, "지금 목록으로 다시 정리했어요"); return;
    }
    if (P.status !== "ready") return;
    if (act === "dayp-apply") { dayPlanApply(); return; }
    if (act === "dayp-all") { P.touched = true; P.rows.forEach(function (r) { if (!r.skip && !dayNeed(r)) r.ok = true; }); render(); return; }
    if (act === "dayp-allgo") { P.touched = true; P.rows.forEach(function (r) { if (!r.skip && !dayNeed(r)) r.ok = true; }); dayPlanApply(); return; }
    if (act === "dayp-addrow") {   /* 빠진 일 더하기 — 빈 줄을 펼쳐 두고 제목부터 */
      P.touched = true; P.err = "";
      var ni = P.nextI = Math.max(P.nextI || 0, P.rows.reduce(function (m, z) { return Math.max(m, +z.i + 1); }, 0)) + 1;
      P.rows.push({ i: ni - 1, op: "add", text: "", raw: "", how: "", part: "", question: "", time: "", slot: "", dur: 0, app: "", t3: false, find: "", pos: "", cands: [], proj: "", mission: "", projWhy: "", pick: "", target: "", ok: false, skip: false, q: "", open: true, user: true });
      render();
      setTimeout(function () { var t0 = document.getElementById("dqp-t-" + (ni - 1)); if (t0) { t0.focus({ preventScroll: true }); t0.scrollIntoView({ block: "nearest" }); } }, 30);
      return;
    }
    var r = dayPlanRowBy(el.getAttribute("data-row")); if (!r) return;
    P.err = "";
    if (act === "dayp-row") { r.open = !r.open; render(); if (r.open) dayPlanScroll('.dqp-r[data-row="' + r.i + '"]'); return; }
    P.touched = true;
    if (act === "dayp-skip") { r.skip = !r.skip; r.ok = false; if (r.skip) r.open = false; }
    else if (act === "dayp-ok") { if (!dayNeed(r)) r.ok = !r.ok; }
    else if (act === "dayp-pick") {
      /* 같은 것을 다시 누르면 선택 취소(「일상 · 오늘만 새 일」 · 「프로젝트·미션 새 태스크」도) · 다른 것을 누르면 교체. 직접 쓴 「오늘 할 부분」 · 방법은 그대로 둔다 */
      var k = el.getAttribute("data-k"), found = el.getAttribute("data-src") === "find";
      if (r.pick === k) { r.pick = ""; if (!r.partUser) r.part = ""; r.ok = false; }
      else if (k === "__new") { r.pick = "__new"; if (!r.partUser) r.part = ""; r.ok = true; }
      else if (k === "__proj") {
        r.pick = "__proj"; if (!r.partUser) r.part = "";
        if (!r.proj) { var ps0 = dayProjects(); if (ps0.length === 1) r.proj = ps0[0].name; }
        r.ok = !!r.proj;
      }
      else { var t = dayTaskOpen(k); if (!t) P.err = "그 태스크는 지금 고를 수 없어요(끝 · 보류 · 앞 과 먼저 · 목록에서 사라짐) — 다른 것을 골라 주세요"; else { var c = r.cands.filter(function (z) { return z.key === t.key; })[0]; r.pick = t.key; if (!r.partUser || !r.part) r.part = (c && c.step) || dayStep(t); r.ok = true; if (found) r.q = ""; } }
    }
    else if (act === "dayp-target") { var id = el.getAttribute("data-id"); if (r.target === id) { r.target = ""; r.ok = false; } else { r.target = id; r.ok = true; } }
    render();
  }
  /* 검토 칸 글 — 다시 그리지 않고 상태만(한글 조합 · 초점 유지), 찾기는 결과 칸만 바꿈 */
  document.addEventListener("input", function (ev) {
    var el = ev.target, f = el && el.getAttribute && el.getAttribute("data-dp"); if (!f) return;
    var r = dayPlanRowBy(el.getAttribute("data-row")); if (!r) return;
    if (S.dayPlan && f !== "q") S.dayPlan.touched = true;
    if (f === "q") { r.q = String(el.value || "").slice(0, 60); var box = document.getElementById("dqp-res-" + r.i); if (box) box.innerHTML = dayPlanRes(r, dayPlanDis()); return; }
    if (f === "part" || f === "how") grow(el);
    var v = String(el.value || "").slice(0, f === "text" ? 120 : 200);
    if (f === "text") {
      var empty = !r.text;
      r.text = v.trim();
      if (!r.text) r.ok = false;
      if (empty !== !r.text && !ev.isComposing) render();
    }
    else if (f === "part") { r.part = v.trim(); r.partUser = true; }
    else if (f === "how") r.how = v.trim();
  });

  /* ✏ 고치기 칸 글 — 다시 그려도 남게 칸마다 */
  document.addEventListener("input", function (ev) {
    var el = ev.target;
    if (el && el.getAttribute && el.getAttribute("data-dayadd")) { S.dayAddDraft = el.value; return; }   /* ＋ 바로 추가 한 줄 */
    if (el && el.getAttribute && el.getAttribute("data-dayprj")) { var nm = S.projOpen || ""; S.dpaF = (S.dpaF && S.dpaF.proj === nm) ? S.dpaF : { proj: nm, text: "", pr: "", mis: "" }; S.dpaF.text = el.value; return; }   /* 📁 프로젝트 할 일 한 줄 */
    var f = el && el.getAttribute && el.getAttribute("data-def"); if (!f) return;
    S.dayEdF = S.dayEdF || {}; S.dayEdF[f] = el.value; if (el.tagName === "TEXTAREA") grow(el);
  });
  /* 검토 칸 선택 — 프로젝트 · 미션 드롭다운 */
  document.addEventListener("change", function (ev) {
    var el = ev.target, f = el && el.getAttribute && el.getAttribute("data-dp");
    if (el && el.getAttribute && el.getAttribute("data-dayprjm")) { var nm = S.projOpen || ""; S.dpaF = (S.dpaF && S.dpaF.proj === nm) ? S.dpaF : { proj: nm, text: "", pr: "", mis: "" }; S.dpaF.mis = el.value; return; }   /* 📁 프로젝트 할 일 — 미션 */
    if (f === "proj" || f === "mission") {
      var r = dayPlanRowBy(el.getAttribute("data-row")); if (!r) return;
      if (S.dayPlan) S.dayPlan.touched = true;
      if (f === "proj") {
        r.proj = String(el.value || "").trim();
        var po = dayProjByName(r.proj);
        if (!po || po.missions.indexOf(r.mission) < 0) r.mission = "";
        r.pick = "__proj";
        r.ok = !!r.proj && !!r.text;
        render();
      } else {
        r.mission = String(el.value || "").trim();
        render();
      }
      return;
    }
    if (el && /^day-e3-/.test(el.id || "")) { S.dayEdF = S.dayEdF || {}; S.dayEdF.t = !!el.checked; }
    if (el && /^day-epr-/.test(el.id || "")) {
      S.dayEdF = S.dayEdF || {}; S.dayEdF.pr = String(el.value || "").trim();
      var po2 = dayProjByName(S.dayEdF.pr);
      if (!po2 || po2.missions.indexOf(S.dayEdF.mi) < 0) S.dayEdF.mi = "";
      render();
    }
    if (el && /^day-emi-/.test(el.id || "")) { S.dayEdF = S.dayEdF || {}; S.dayEdF.mi = String(el.value || "").trim(); }
    if (el && /^day-epri-/.test(el.id || "")) { S.dayEdF = S.dayEdF || {}; S.dayEdF.pri = String(el.value || ""); }
  });

  /* ---------- 🧾 결산 근거 — 최근 하루 · 주간 · 월간 결산의 「다음」 · 「남은 문제」를 열린 태스크에(day-settle.js DAYSET, 2026-12-25) ----------
     task 열쇠가 똑같을 때만 잇는다(제목 비슷함 · 단순 언급으로 안 이음) · 출처 없는 항목 · 끝 · 보류는 버림 · 태스크 자체 · 중요도 · 아침 승인 · 시간은 안 바꾼다.
     행동은 결산 · 아침 제안에 적힌 글 그대로 — 🚶 현장 · 🙋 직접 · 🤖 AI 준비(AI 담당이 적힌 것만) · ▶ 다음 행동(담당 모름)으로 가려 보이기만.
     결산 · 아침 근거가 없어도 열린 태스크의 지금 다음 걸음이 확실한 사람 행동(🚶 · 🙋)이면 그 글을 직접 행동으로 보이고 담는다(2026-12-25 검수 — 실제 결산엔 context 가 없고 아침 줄도 옛 모양) */
  var daySetMemo = null;
  function daySetApi() { return typeof DAYSET !== "undefined" ? DAYSET : window.DAYSET || null; }
  function daySetOpen(t) {
    var st = stLive(t); if (st === "done" || st === "hold" || st === "wait") return false;
    var lv = liveOf(), x = lv && lv.tasks && lv.tasks[t.key];
    return !(x && (x.status === "완료" || x.status === "보류"));
  }
  function daySettle() {
    var D = daySetApi(), E = { byTask: {}, free: [], used: [] };
    if (!D || !S.main) return E;
    var M = daySetMemo;
    if (M && M.rep === S.reports && M.main === S.main && M.pw === S.pw && M.mo === S.morning && M.tw === S.tw && Date.now() - M.at < 10000) return M.v;
    var v = E;
    try { v = D.build(S.reports || [], { today: TODAY, taskOf: taskByName, isOpen: daySetOpen, projOf: dayProjByName, whereOf: daySetWhere }); } catch (e) { v = E; }
    daySetMemo = { rep: S.reports, main: S.main, pw: S.pw, mo: S.morning, tw: S.tw, at: Date.now(), v: v };
    return v;
  }
  function daySetWhere(t) { var m = ""; try { m = missionOf(t) || ""; } catch (e) {} return { project: t.proj || "", group: t.group || "", mission: m }; }   /* 태스크의 지금 자리 — 결산 항목과 대조 */
  function daySetOf(t) { return t && t.key ? daySettle().byTask[t.key] || null : null; }
  function daySetBasis(L) { return L ? L.basis + (L.also && L.also.length ? " · " + L.also.join(" · ") + "에도" : "") : ""; }
  /* 추천 줄엔 이유(why)에 이미 「🧭 하루 결산 m/d 다음」이 있으니 근거 칩은 그 밖의 것(남은 문제 · 다른 결산에도)만 — 같은 근거를 한 줄에 두 번 안 씀 */
  function daySetExtra(L) { return L ? [L.action ? "" : L.left ? "남은 문제: " + L.left : "", L.also && L.also.length ? L.also.join(" · ") + "에도" : ""].filter(Boolean).join(" · ") : ""; }
  /* 결산 · 아침 근거가 없을 때 — 열린 태스크(끝 · 보류 · 오늘 완료 · 보류 아님)의 지금 다음 걸음이 확실한 사람 행동이면 그 글 그대로 */
  function dayNextDirect(t) {
    var D = daySetApi(); if (!D || !D.direct || !t || !daySetOpen(t)) return "";
    var nx = dayStep(t); return nx && D.direct(nx) ? nx : "";
  }
  /* 아침 제안 줄의 새 칸(project · mission · action · offline · basis — 옛 줄은 빈 값). 태스크가 이어지면 프로젝트 · 미션은 그 태스크 것(줄에 적힌 이름은 안 씀 — 같은 이름 미션 섞임 막기),
     태스크가 없으면 활성 프로젝트 · 그 프로젝트의 미션일 때만 */
  function dayMoEx(r, t) {
    var D = daySetApi(), ex = D ? D.moExtra(r) : { project: "", mission: "", action: "", offline: "", basis: "" };
    if (t) { ex.project = ""; ex.mission = ""; }
    else {
      var p = ex.project ? dayProjByName(ex.project) : null;
      if (!p) { ex.project = ""; ex.mission = ""; } else if (ex.mission && p.missions.indexOf(ex.mission) < 0) ex.mission = "";
    }
    return ex;
  }
  /* 아침 줄 값이 먼저, 비면 그 태스크의 결산 근거, 그래도 행동이 비면 그 태스크 다음 걸음의 확실한 사람 행동(t 를 줄 때만) */
  function dayActOf(ex, sl, t) {
    ex = ex || {};
    var o = { action: ex.action || "", offline: ex.offline || "", basis: ex.basis || "" };
    if (sl && !o.action && !o.offline) { o.action = sl.action; o.offline = sl.offline; }
    if (sl && !o.basis) o.basis = daySetBasis(sl);
    if (!o.action && !o.offline && t) o.offline = dayNextDirect(t);
    return o.action || o.offline || o.basis ? o : null;
  }
  function dayTaskAct(t) { return t ? dayActOf(null, daySetOf(t), t) : null; }
  /* 행동 · 근거 칩 — 🚶 현장 · 🙋 직접 · 🤖 AI 준비 · ▶ 다음 행동 · 🧾 근거 (o.noBasis = 근거 줄 빼기 · o.basis = 근거 글 바꿔 보이기) */
  var DAY_ACT_TIP = { site: "사람이 그곳에 직접 가서 할 일", self: "사람이 직접 할 일 — AI가 대신하지 않음", ai: "AI가 맡아 준비할 일", next: "다음 행동 — 누가 할지는 글에 없음" };
  function dayActHtml(x, o) {
    var D = daySetApi(); if (!D || !x) return "";
    var a = D.acts(x), h = "", L = D.LABEL || {}, bs = o && o.basis != null ? o.basis : x.basis;
    if (a.off) h += '<span class="dq-act off ' + a.offKind + '" title="' + DAY_ACT_TIP[a.offKind] + '">' + (L[a.offKind] || "🙋 직접") + " · " + esc(clip(a.off, 90)) + "</span>";
    if (a.prep) h += '<span class="dq-act prep ' + a.prepKind + '" title="' + DAY_ACT_TIP[a.prepKind] + '">' + (L[a.prepKind] || "▶ 다음 행동") + " · " + esc(clip(a.prep, 90)) + "</span>";
    if (bs && !(o && o.noBasis)) h += '<span class="small muted dq-basis">🧾 ' + esc(clip(bs, 120)) + "</span>";
    return h;
  }
  /* 오늘 줄에 남기기(담을 때 한 번) — 준비 행동은 비어 있는 「오늘 할 부분」으로, 직접 행동 · 근거는 따로 칸(옛 줄은 없음) */
  function dayActStamp(x, src) {
    var D = daySetApi(); if (!D || !x || !src) return x;
    var a = D.acts(src);
    if (a.prep && !x.part && DAYP.norm(a.prep) !== DAYP.norm(x.text)) x.part = clip(a.prep, 200);
    if (a.off) x.off = clip(a.off, 200);
    if (src.basis) x.basis = clip(src.basis, 160);
    return x;
  }

  /* 아침 계획 표(brainy-home.html moRowsHtml) 한 칸 — 새 일의 프로젝트 › 미션 · 🚶 현장 · 🙋 직접 · 🤖 AI 준비 · ▶ 다음 행동 · 🧾 근거(옛 줄 · 근거 없으면 빈 글) */
  function dayMoActCell(r) {
    r = r || {};
    var t = taskByName(String(r.task || "").trim() || noT(String(r.what || "").trim())), ex = dayMoEx(r, t), a = dayActOf(ex, t ? daySetOf(t) : null, t), h = "";
    if (!t && ex.project) h += '<span class="pill">📁 ' + esc(ex.project) + (ex.mission ? " › 🎯 " + esc(ex.mission) : "") + "</span>";
    if (a) h += dayActHtml(a);
    return h ? '<span class="dq-set">' + h + "</span>" : "";
  }
  /* 오늘 아침 제안 — { mo(문서 · 오늘 것만), rows(올렸으면 final · 아니면 rows), up(올림) } */
  function dayMoRows() {
    var mo = S.morning && S.morning.date === TODAY ? S.morning : null, up = !!(mo && mo.status === "올림");
    return { mo: mo, up: up, rows: mo ? ((up && mo.final && mo.final.length ? mo.final : mo.rows) || []).filter(Boolean) : [] };
  }
  /* 오늘 추천에서 미룰 일 — 최신 업무판(S.ops)에서 같은 프로젝트 · 태스크로 분명히 확인되는 「조건 대기(flow.kind=wait)」 (2026-12-25 동욱 「보안·방향만 내 결정, 나머지는 자동」 · 「앞 과 먼저」와 같은 칸에 사유와 함께).
     분명히 = ① 판을 읽었고(ok) DAY_WAIT_FRESH(12시간) 안에 바뀐 판 — 오래된 판 · 못 읽은 판은 옛 동작 ② 판 항목이 태스크(kind=task)이고 열쇠(tkey(제목))가 같음 ③ 프로젝트도 같음(판의 원래 이름 = 태스크 원자료 이름 · 또는 홈 프로젝트 이름, 둘 다 프로젝트 없음도 같음)
       ④ 열쇠가 같은 판 항목이 프로젝트만 달라도 있으면 어느 쪽인지 모르므로 미루지 않음 ⑤ 같은 태스크로 읽히는 항목이 모두 대기 flow(상태 오류 · 처리 중 · 확정됨은 대기가 아님)일 때만.
     돌려줌: 제외 사유 글(없으면 ""). 보류 해제 · 직접 지정 · 오늘 목록은 건드리지 않고 읽기만 한다 — 대기를 다시 시작하거나 승인을 보내지도 않는다. 시험: tests/home/day-wait.cjs */
  var DAY_WAIT_FRESH = 12 * 60 * 60 * 1000, DAY_WAIT_STATE = { review: 1, ready: 1, waiting: 1, blocked: 1 };
  function dayWaitOf(t, board, now, projName) {
    var stage = typeof wtStage === "function" && wtStage(t);
    if (stage) return stage.decision ? "업무진행에서 결정" : stage.ready ? "" : "다시 제안 · " + stage.why;
    if (!t || !t.key || !board || !board.ok || !Array.isArray(board.items) || !(board.updatedAt > 0) || now - board.updatedAt > DAY_WAIT_FRESH) return "";
    var hit = [], same = function (x) {
      var pr = String(x.project || "").trim();
      if (!pr) return !t.raw && !t.proj;
      return pr === t.raw || pr === t.proj || (!!t.proj && projName(pr) === t.proj);
    };
    for (var i = 0; i < board.items.length; i++) {
      var x = board.items[i];
      if (!x || x.kind !== "task" || tkey(x.title) !== t.key) continue;
      if (!same(x)) return "";   /* 같은 이름이 다른 프로젝트에도 있음 — 분명하지 않다 */
      hit.push(x);
    }
    if (!hit.length || !hit.every(function (x) { return x.flow && x.flow.kind === "wait" && DAY_WAIT_STATE[x.state]; })) return "";
    var F = hit.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); })[0].flow, needs = (F.needs || []).slice(0, 2).join(" · ");
    var why = String(F.why || F.next || "").replace(/\s+/g, " ").trim();
    why = why.length > 60 ? why.slice(0, 59) + "…" : why;
    return "앞 일 기다림" + (why ? " · " + why : "") + (needs ? " (먼저 " + needs + ")" : "");
  }
  /* 추천 — 아침 추천 + 아직 오늘에 안 넣은 열린 태스크 + 데일리 노트 오늘 계획 줄, 이유와 점수 */
  function dayRecs() {
    var Hr = dayHeldMap(), items = dayItems().filter(function (x) { return !Hr[x.id]; }), inT = {}, inX = {};   /* 숨긴 정리 전 줄은 추천을 가리지 않는다 */
    items.forEach(function (x) { if (x.task) inT[x.task] = 1; inX[DAYP.norm(x.text)] = 1; });
    var out = [], back = 0, skipped = [], pd = planDoneMap(), nx = nxHome(), nxk = nx && nx.it && nx.it.t ? nx.it.t.key : "", lv = liveOf();
    var planOf = {}; ((lv && lv.plan) || []).forEach(function (p, i) { if (p.task) planOf[tkey(p.task)] = { i: i, done: !!p.done }; });
    /* ☀️ 아침 추천(morning-plan 이 올린 오늘 제안 — 올렸으면 final, 아니면 rows)을 실제 추천 순서에 쓴다 (2026-12-20 동욱 「아침에 테스크 너가 우선순위로 넣어준 칸」).
       태스크와 이어진 줄은 그 태스크 점수를 맨 위로(제안 순서대로), 태스크 없는 줄은 「아침 추천」 줄로. 끝 · 보류 · C·D 는 다른 추천처럼 뺀다 */
    /* 완료한 태스크는 열린 목록에서 빠져도 제안 설명만 따로 새 일로 추천하지 않는다. */
    var liveTasks = (lv && lv.tasks) || {};
    function closedToday(k) {
      var st = liveTasks[k] && liveTasks[k].status;
      return st === "완료" || st === "보류";
    }
    var mo = dayMoRows(), moOf = {}, moFree = [], SET = daySettle(), moTx = {};
    mo.rows.forEach(function (r, i) {
      if (!r || closedToday(tkey(r.task || r.what))) return;
      var t0 = taskByName(r.task || r.what), why0 = String((r && (r.why || r.reason)) || "").trim(), ex0 = dayMoEx(r, t0);
      [r.what, ex0.action, ex0.offline].forEach(function (v) { var k = DAYP.norm(noT(v || "")); if (k) moTx[k] = 1; });   /* 아침 줄이 이미 담은 결산 행동은 따로 또 권하지 않게 */
      if (t0) { if (!moOf[t0.key]) moOf[t0.key] = { i: i, time: r.time || "", why: why0, ex: ex0 }; }
      else if (r && String(r.what || "").trim()) moFree.push({ i: i, r: r, why: why0, ex: ex0 });
    });
    dayOpenTasks().forEach(function (t) {
      if (closedToday(t.key) || inT[t.key] || inX[DAYP.norm(t.title)]) return;
      var wt = dayWaitOf(t, S.ops, Date.now(), function (raw) { var p = projOf(raw); return p ? p.name : ""; });   /* 판에서 조건 대기로 분명한 일 — 아래 「추천에서 뺀 일」에 사유와 함께 */
      if (nxSkip(t, pd) || wt) {
        back++;
        var sw = [], sp = prioOf(t);
        if (stLive(t) === "hold") sw.push("보류");
        if (sp === "C" || sp === "D") sw.push(sp);
        if (pd[t.key]) sw.push("오늘 체크");
        if (stLive(t) !== "hold" && sp !== "C" && sp !== "D" && adBlock(t)) sw.push("앞 과 먼저");
        if (wt) sw.push(wt);
        skipped.push({ key: t.key, text: noT(t.title), why: sw.length ? sw.join(" · ") : "추천 제외" });
        return;
      }
      var st = stLive(t), p = prioOf(t), why = [], sc = 0, pl = planOf[t.key], mr = moOf[t.key], sl = SET.byTask[t.key] || null;
      if (mr) { why.push("☀️ 아침 추천 " + (mr.i + 1) + "순위" + (mr.time ? " · " + mr.time : "")); sc += 100 - mr.i; }
      if (sl) { why.push(sl.icon + " " + sl.label + (sl.action ? " 다음" : " 남은 일")); sc += sl.w; }   /* 가산은 A·B 차이보다 작게 — 내가 놓은 중요도 순서는 그대로 */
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
      var ra = dayActOf(mr && mr.ex, sl, t) || {};
      out.push(Object.assign({ kind: "task", key: "t:" + t.key, t: t, text: noT(t.title), why: why, next: n && n.tx && !n.all ? noT(n.tx) : "", sc: sc, mo: !!mr, moI: mr ? mr.i : 0, note: mr ? mr.why : "", time: mr && /^\d{1,2}:\d\d$/.test(mr.time) ? mr.time : "",
        basisShow: sl && ra.basis === daySetBasis(sl) ? daySetExtra(sl) : null }, ra));
    });
    var planDoneTx = {}; ((lv && lv.plan) || []).forEach(function (p) { if (p.done) planDoneTx[DAYP.norm(p.text)] = 1; });
    moFree.forEach(function (x) {   /* 태스크 없는 아침 추천 줄 — 오늘 목록 · 끝낸 계획 줄과 같은 글이면 안 넣음 */
      var tx = noT(String(x.r.what).trim()), nk = DAYP.norm(tx); if (inX[nk] || planDoneTx[nk]) return; inX[nk] = 1;
      out.push(Object.assign({ kind: "mo", key: "m:" + x.i, text: tx, why: ["☀️ 아침 추천 " + (x.i + 1) + "순위" + (x.r.time ? " · " + x.r.time : "")], next: "", sc: 99 - x.i, mo: true, moI: x.i, note: x.why, time: /^\d{1,2}:\d\d$/.test(x.r.time || "") ? x.r.time : "",
        proj: x.ex.project, mission: x.ex.mission }, dayActOf(x.ex, null) || {}));
    });
    /* 태스크 없는 결산 다음 행동(가장 최근 하루 결산 · 활성 프로젝트만 · 최대 3) — 오늘 목록 · 아침 줄 · 끝낸 계획 줄과 같은 글이면 안 넣음 */
    var inP = {}; items.forEach(function (x) { var k = DAYP.norm(x.part || ""); if (k) inP[k] = 1; });
    (SET.free || []).forEach(function (L) {
      var nk = DAYP.norm(L.action); if (!nk || inX[nk] || inP[nk] || moTx[nk] || planDoneTx[nk] || taskByName(L.action)) return; inX[nk] = 1;
      out.push({ kind: "settle", key: "s:" + nk.slice(0, 60), text: L.action, why: [L.icon + " " + L.label + " 다음 행동"], next: "", sc: 40, proj: L.project, mission: L.mission,
        offline: L.offline, action: "", basis: daySetBasis(L), basisShow: daySetExtra(L) });
    });
    ((lv && lv.plan) || []).forEach(function (p) {   /* 태스크 없는 오늘 계획 줄(직접 쓴 일) */
      if (p.done || p.task || inX[DAYP.norm(p.text)]) return;
      out.push({ kind: "plan", key: "p:" + p.key, text: noT(p.text), why: ["데일리 노트 오늘 계획"], next: "", sc: 45 });
    });
    out.sort(function (a, b) { return (a.mo ? 0 : 1) - (b.mo ? 0 : 1) || (a.mo ? a.moI - b.moI : 0) || b.sc - a.sc || (a.t && b.t ? tSort(a.t, b.t) : 0); });   /* 아침 추천은 제안 순서 그대로 맨 위 */
    return { list: out, back: back, skipped: skipped };
  }

  /* ---------- 그리기 ---------- */
  function dayMeta(x) {
    var a = x.app && appByKey(x.app), b = [], tA = x.task && dayTask(x);
    if (a && tA) { var aT = dayTaskAppOf(tA); if (aT && aT.key !== a.key) a = aT; }   /* 이은 태스크가 있으면 실행 앱은 그 태스크의 앱(진행 단추와 같게) */
    if (x.time) b.push('<span class="dq-tm num">' + esc(x.time) + "</span>"); else if (x.slot) b.push('<span class="dq-tm">' + esc(x.slot) + "</span>");
    if (x.dur) b.push('<span class="small muted">' + esc(DAYP.fmtDur(x.dur)) + "</span>");
    if (x.t3) b.push('<span class="pill">🧵 T3</span>');
    if (a) b.push('<span class="pill">' + esc(a.name) + "</span>");
    if (x.how) b.push('<span class="small muted">' + esc(x.how) + "</span>");
    var t = dayTask(x); if (t) {
      var same = noT(t.title) === noT(x.text), where = dayWhere(t);
      if (!same || where) b.push('<span class="small muted">' + esc(same ? where : "태스크 · " + noT(t.title) + (where ? " · " + where : "")) + "</span>");
      if (x.state !== "done" && stLive(t) === "done") b.push('<span class="pill good">태스크 끝 · 이 줄 처리함 대기</span>');   /* 🔄 이은 태스크는 끝났는데 오늘 줄이 남음 — ✓ 로 끝내요 */
    }
    else if (x.task) b.push('<span class="small muted">태스크 · 목록에 없음</span>');
    else if (x.proj) {
      var l3p = ""; try { l3p = typeof l3Name === "function" ? l3Name(x.proj) || "" : ""; } catch (e) {}
      if (l3p) b.push('<span class="pill">🧭 ' + esc(l3p) + "</span>");
      b.push('<span class="pill">📁 ' + esc(x.proj) + (x.mission ? " › 🎯 " + esc(x.mission) : "") + "</span>");
    }
    if (x.part) b.push('<span class="small dq-part">▶ ' + esc(clip(x.part, 80)) + "</span>");
    if (x.off) { var Dk = daySetApi(), offK = Dk && Dk.kindOf && Dk.kindOf(x.off) === "site" ? "site" : "self";   /* 담은 사람 행동 — 현장 말이 있을 때만 🚶 현장, 아니면 🙋 직접 */
      b.push('<span class="dq-act off ' + offK + '" title="' + DAY_ACT_TIP[offK] + '">' + (offK === "site" ? "🚶 현장" : "🙋 직접") + (DAYP.norm(x.off) !== DAYP.norm(noT(x.text)) ? " · " + esc(clip(x.off, 80)) : "") + "</span>"); }   /* 결산 · 아침 제안 · 다음 걸음에서 담은 사람 행동(옛 줄엔 없음) */
    if (x.basis) b.push('<span class="small muted dq-basis">🧾 ' + esc(clip(x.basis, 100)) + "</span>");
    return b.join(" ");
  }
  /* 이 줄을 어디서 하나 — 태스크면 그 앱의 그 자리(작업실 · 강의 · 광고 · 관제), 앱을 말했으면 그 앱, 프로젝트 새 태스크면 프로젝트 상세 */
  function dayGo(x) {
    var t = dayTask(x);
    if (t) { if (appWait(t)) return null; var ta = taskApp(t); if (roomGone(ta, t)) return null; return { href: appHref(ta.app, t), label: roomDup(ta, t) ? "💬 톡방" : appLabel(ta.app, t) }; }   /* 이은 태스크가 있으면 그 태스크의 앱 · 그 자리가 먼저(말한 앱보다) */
    var a2 = x.app && appByKey(x.app); if (a2) return { href: a2.url, label: a2.name };
    if (x.proj && dayProjByName(x.proj)) return { href: "#work/p/" + encodeURIComponent(x.proj), label: x.proj };
    return null;
  }
  /* 오늘 고르기 조건과 독립적으로, 전날 맡겼던 일도 같은 태스크의 확인된 실행으로 잇는다. */
  function dayContinue(t) {
    var p = t && S.pw && pwOf(t), l = p && p.t3;
    if (!l || l.block || p.archived) return "";
    var wk = TALKHUB.handKey({ proj: t.proj || "", title: t.key });
    var url = T3CHAT.link(l, T3R.view(l, { wk: wk, touch: t3Touch() }));
    return url ? '<a class="btn dq-continue" data-tc href="' + esc(url) + '">T3 대화 이어가기</a>' : "";
  }
  function dayNow(cur, w) {
    if (!cur) return "";
    var g = dayGo(cur), t = dayTask(cur), n = t && !cur.part && nextOf(t);
    var h = '<div class="dq-now dq-tx" aria-label="지금 할 일"><p class="small muted">' + (cur.state === "doing" ? "▶ 지금 하는 중" + (cur.startedAt ? " · " + esc(whenKo(cur.startedAt)) + " 시작" : "") : "☀️ 지금 할 일") + "</p>";
    h += '<p class="dq-now-t">' + dayPrPill(cur) + '<b class="stept">' + esc(noT(cur.text)) + "</b></p>";   /* 중요도 표시는 제목 밖 — 제목 글은 일 이름만 */
    if (cur.decisionPending) h += '<a href="#work/now" class="btn">내가 정할 것 보기</a>';
    /* 시작 · 완료 단추를 제목 바로 아래 — 설명(어디 · 오늘 할 부분 · 다음)이 길어도 첫 화면에서 바로 누른다 (2026-12-23 진행 칸 맨 위) */
    var m = dayMeta(Object.assign({}, cur, { part: "" })), desc = '<p class="dq-meta">' + m + "</p>";
    if (cur.part) desc += '<p class="small stepd"><b>▶ 오늘 할 부분</b> ' + esc(cur.part) + "</p>";
    else if (n && n.tx && !n.all) desc += '<p class="small stepd"><b>▶ 다음</b> ' + esc(noT(n.tx)) + "</p>";
    /* 🔄 처리함 — 이은 태스크가 끝났으면 이 줄을 끝내고, 아직 노트와 다르면(기준 다 체크 · 진행 중인데 할일) 태스크 쪽 처리함(home-map.js stBox) */
    if (t && cur.state !== "done" && stLive(t) === "done") h += '<p class="small dq-st">✓ 이은 태스크가 끝으로 바뀌었어요 — 이 줄도 끝낼까요? <button type="button" class="btn small primary" data-act="daydone" data-id="' + esc(cur.id) + '"' + (w ? "" : " disabled") + ">✓ 처리함 — 이 줄 끝</button></p>";
    else if (t) { var sb = stBox(t); if (sb) h += '<p class="small dq-st">' + sb + "</p>"; }
    h += '<div class="row dq-acts">';
    /* ▶ 시작 · ✓ 완료를 먼저 나란히 — 앱 링크 이름이 길어도 두 단추는 첫 줄 (2026-12-23 320×640 검수) */
    if (cur.state !== "doing") h += '<button type="button" class="btn primary" data-act="daystart" data-id="' + esc(cur.id) + '"' + (w ? "" : " disabled") + ">▶ 시작</button>";
    h += '<button type="button" class="btn" data-act="daydone" data-id="' + esc(cur.id) + '"' + (w ? "" : " disabled") + ">✓ 완료</button>";
    h += dayContinue(t);
    if (t && typeof thTalkLink === "function") h += thTalkLink(thWkOfKey(t.key), "#today/run", "💬 업무 대화방");   /* 같은 일의 원래 대화 — 업무 탭 대화 칸(home-talkhub.js) · 돌아오기 단추가 붙음 */
    if (t && !g) h += goBtn(taskApp(t), t, "", "에서 진행 →");
    if (g) h += '<a class="btn' + (cur.state === "doing" ? " primary" : "") + '" href="' + esc(g.href) + '">' + esc(g.label) + "에서 진행 →</a>" + (t ? roomSide(taskApp(t), t) : "");
    h += '<button type="button" class="btn quiet" data-act="daylater" data-id="' + esc(cur.id) + '"' + (w ? "" : " disabled") + ">⏭ 미루기</button>";
    h += '<button type="button" class="btn quiet" data-act="daynext" data-id="' + esc(cur.id) + '"' + (w ? "" : " disabled") + ">다음 →</button>";
    h += '<button type="button" class="btn quiet" data-act="daymore" data-id="' + esc(cur.id) + '" aria-expanded="' + !!(S.dayMore && S.dayMore[cur.id]) + '" aria-label="' + esc(cur.text) + ' 더 보기">⋯</button>';
    return h + "</div>" + desc + "</div>";
  }
  function dayRow(x, i, w, curId) {
    var on = !!(S.dayMore && S.dayMore[x.id]), ed = S.dayEdit === x.id, g = dayGo(x), t = dayTask(x), st = x.state || "todo";
    var h = '<li class="dq-r st-' + st + (x.id === curId ? " cur" : "") + '" data-id="' + esc(x.id) + '">';
    if (x.id === curId) {
      h += dayNow(x, w);
    } else {
      if (x.stageDone) h += '<span class="dq-ck" aria-label="이번 단계 완료">✓</span>';
      else h += '<button type="button" class="dq-ck" data-act="daydone" data-id="' + esc(x.id) + '" aria-pressed="' + (st === "done") + '" aria-label="' + esc(x.text) + (st === "done" ? " 완료 취소" : " 완료") + '"' + (w ? "" : " disabled") + ">" + (st === "done" ? "✓" : '<span class="num">' + (i + 1) + "</span>") + "</button>";
      var old = S.dayRev && S.dayRev.targets.indexOf(x.id) >= 0;
      h += '<div class="dq-tx"><span class="dq-tl">' + dayPrPill(x) + "<b>" + esc(noT(x.text)) + "</b>" + (x.decisionPending ? '<a href="#work/now" class="pill">내가 정할 것</a>' : "") + (st === "doing" ? '<span class="pill accent">하는 중</span>' : "") + (old ? '<span class="pill">말 입력 · 정리 전</span>' : "") + '</span><span class="dq-meta">' + dayMeta(x) + "</span>" + dayContinue(t) + "</div>";
      h += '<div class="dq-rb">' + (t && typeof thTalkLink === "function" ? thTalkLink(thWkOfKey(t.key), "#today/run") : "") + (st === "todo" ? '<button type="button" class="btn quiet" data-act="daystart" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(x.text) + ' 시작">▶</button>' : "") +
        '<button type="button" class="btn quiet" data-act="daymore" data-id="' + esc(x.id) + '" aria-expanded="' + on + '" aria-label="' + esc(x.text) + ' 더 보기">⋯</button></div>';
    }
    if (on) {
      h += '<div class="dq-more">';
      if (ed) {   /* 칸마다 따로 — 제목 · 오늘 할 부분 · 방법을 한 줄 말로 다시 읽어 쪼개지 않는다 */
        var F = S.dayEdF || {}, xi = esc(x.id), fv = function (f, v0) { return esc(F[f] != null ? F[f] : v0 || ""); };
        var when0 = [x.time || x.slot || "", x.dur ? DAYP.fmtDur(x.dur) : ""].filter(Boolean).join(" ");
        h += '<div class="dq-edf"><p class="small muted">고치기 — 칸마다 그대로 저장돼요 · 이은 태스크와 태스크 자체는 그대로</p>' +
          '<label class="small muted" for="day-ed-' + xi + '">제목</label><input id="day-ed-' + xi + '" class="dq-ed" data-dayed="' + xi + '" data-def="d" value="' + fv("d", noT(x.text)) + '" maxlength="120" autocomplete="off">' +
          '<label class="small muted" for="day-ep-' + xi + '">오늘 할 부분</label><textarea id="day-ep-' + xi + '" class="dq-ed grow" rows="1" maxlength="200" data-dayed="' + xi + '" data-def="p" autocomplete="off">' + fv("p", x.part) + "</textarea>" +
          '<label class="small muted" for="day-eh-' + xi + '">방법</label><textarea id="day-eh-' + xi + '" class="dq-ed grow" rows="1" maxlength="200" data-dayed="' + xi + '" data-def="h" placeholder="어떻게 할까요? (선택)" autocomplete="off">' + fv("h", x.how) + "</textarea>" +
          '<label class="small muted" for="day-ew-' + xi + '">시간 · 길이 (예: 4시 30분 · 1시간 · 저녁)</label><input id="day-ew-' + xi + '" class="dq-ed" data-dayed="' + xi + '" data-def="w" value="' + fv("w", when0) + '" autocomplete="off">' +
          (!x.task ? (function () {
            var ps = dayProjects(), curP = F.pr != null ? F.pr : (x.proj || ""), curM = F.mi != null ? F.mi : (x.mission || ""), po = dayProjByName(curP);
            var outP = '<label class="small muted" for="day-epr-' + xi + '">프로젝트 (선택)</label><select id="day-epr-' + xi + '" class="dq-ed" data-dayed="' + xi + '"><option value="">일상 · 프로젝트 없음</option>' +
              ps.map(function (p) { return '<option value="' + esc(p.name) + '"' + (p.name === curP ? " selected" : "") + ">" + (p.l3 ? "[" + esc(p.l3) + "] " : "") + esc(p.name) + "</option>"; }).join("") + "</select>";
            if (po && po.missions.length) outP += '<label class="small muted" for="day-emi-' + xi + '">미션 (선택)</label><select id="day-emi-' + xi + '" class="dq-ed" data-dayed="' + xi + '"><option value="">미션 없음</option>' +
              po.missions.map(function (m) { return '<option value="' + esc(m) + '"' + (m === curM ? " selected" : "") + ">🎯 " + esc(m) + "</option>"; }).join("") + "</select>";
            return outP;
          })() : "") +
          (!x.task ? '<label class="small muted" for="day-epri-' + xi + '">중요도 (선택)</label><select id="day-epri-' + xi + '" class="dq-ed" data-dayed="' + xi + '">' + ["", "A", "B", "C", "D"].map(function (g) { var cv = F.pri != null ? F.pri : (x.pr || ""); return '<option value="' + g + '"' + (g === cv ? " selected" : "") + ">" + (g || "안 정함") + "</option>"; }).join("") + "</select>" : "") +
          '<label class="small dq-e3"><input type="checkbox" id="day-e3-' + xi + '"' + ((F.t != null ? F.t : x.t3) ? " checked" : "") + "> 🧵 T3와 함께</label></div>" +
          '<div class="row dq-acts"><button type="button" class="btn primary" data-act="dayedsave" data-id="' + xi + '">저장</button><button type="button" class="btn quiet" data-act="dayedno">그만</button></div>';
      } else {
        var room = t && roomOf(t), now = x.id === curId;   /* 같은 방 단추는 한 줄에 하나 — 지금 할 일이면 바로 위 단추가 이미 그 방 · 그 앱 */
        if (t) h += taskBrief(t, taskApp(t)) + (now && (room && g || roomGone(taskApp(t), t)) ? "" : taskChatBtn(t, "d"));
        if (x.raw && x.raw !== x.text) h += '<p class="small muted">말한 것: 「' + esc(x.raw) + "」</p>";
        h += '<div class="row dq-acts">' + (g && !now && g.href !== room && !(t && taskAppButton(t, taskApp(t))) ? '<a class="btn" href="' + esc(g.href) + '">' + esc(g.label) + "에서 진행 →</a>" : "") +
          (t ? '<button type="button" class="btn quiet" data-act="daydetail" data-k="' + esc(t.key) + '">자세히 · T3 →</button>' : "") +
          (st === "later" ? '<button type="button" class="btn" data-act="dayback" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ">오늘로 다시</button>" : st !== "done" ? '<button type="button" class="btn quiet" data-act="daylater" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ">⏭ 미루기</button>" : "") +
          (dayPend(x) && daySortMode() === "mine" ? '<button type="button" class="btn quiet" data-act="dayup" data-id="' + esc(x.id) + '" aria-label="위로"' + (w ? "" : " disabled") + '>↑</button><button type="button" class="btn quiet" data-act="daydown" data-id="' + esc(x.id) + '" aria-label="아래로"' + (w ? "" : " disabled") + ">↓</button>" : "") +
          '<button type="button" class="btn quiet" data-act="dayed" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ">✏ 고치기</button>" +
          '<button type="button" class="btn quiet" data-act="daydel" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ">오늘에서 빼기</button></div>";
        if (t && st === "done") h += '<p class="small muted">오늘 목록에서만 끝으로 — 태스크 자체를 닫으려면 「' + esc(g ? g.label : "작업실") + "에서 진행」에서 끝내 주세요</p>";
      }
      h += "</div>";
    }
    return h + "</li>";
  }
  function dayRecRow(r, w) {
    var on = !!(S.dayMore && S.dayMore[r.key]), t = r.t, ta = t && taskApp(t);
    var h = '<li class="dq-r dq-rec' + (r.mo ? " dq-mo" : "") + '" data-k="' + esc(r.key) + '"><button type="button" class="dq-ck dq-rk" data-act="dayadd" data-k="' + esc(r.key) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(r.text) + ' 오늘에 담기" title="오늘에 담기">＋</button><div class="dq-tx"><b>' + esc(r.text) + '</b><span class="dq-meta">' +
      (r.why.length ? '<span class="dq-why">' + esc(r.why.join(" · ")) + "</span>" + (t ? ' <span class="small muted">' + esc(dayWhere(t)) + "</span>" : "") : '<span class="small muted">' + esc(t ? dayWhere(t) : "") + "</span>") + (!t && r.proj ? ' <span class="pill">📁 ' + esc(r.proj) + (r.mission ? " › 🎯 " + esc(r.mission) : "") + "</span>" : "") +
      (r.next && !r.action && !r.offline ? ' <span class="small muted">▶ ' + esc(clip(r.next, 60)) + "</span>" : "") + (r.note ? ' <span class="small muted dq-note">💬 ' + esc(clip(r.note, 90)) + "</span>" : "") + dayActHtml(r, r.basisShow != null ? { basis: r.basisShow } : null) + "</span></div>";
    h += '<div class="dq-rb"><button type="button" class="btn quiet" data-act="dayadd" data-k="' + esc(r.key) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(r.text) + ' 오늘에 담기">오늘에 담기</button>' +
      '<button type="button" class="btn quiet" data-act="daypick" data-k="' + esc(r.key) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(r.text) + ' 바로 시작">▶</button>' +
      (t ? '<button type="button" class="btn quiet" data-act="daymore" data-id="' + esc(r.key) + '" aria-expanded="' + on + '" aria-label="' + esc(r.text) + ' 더 보기">⋯</button>' : "") + "</div>";
    h += '<div class="dq-say">' + sayBox(sayKey(t ? t.key : r.text), r.text, "✍ 하고 싶은 말 — 담으면 「오늘 할 부분」에 들어가요") + "</div>";
    if (on && t) h += '<div class="dq-more">' + taskBrief(t, ta, { chat: true }) + '<div class="row dq-acts">' + (taskAppButton(t, ta) || roomDup(ta, t) || roomGone(ta, t) ? "" : goBtn(ta, t, "", "에서 진행 →")) + '<button type="button" class="btn quiet" data-act="daydetail" data-k="' + esc(t.key) + '">자세히 · T3 →</button></div></div>';
    return h + "</li>";
  }
  /* 🎙 GPT 받아쓰기(공통 dictation.js · OpenAI 받아쓰기 → Claude 다듬기, 매번 비용 승인)가 기본 — 받아쓴 글은 아래 칸에 넣기만, 정리는 「계획 정리」로 직접(자동 정리 없음).
     서버 키가 확인돼(ready) 켜졌을 때만 기본 · 기기 받아쓰기(🎤)는 「기기 받아쓰기」로 따로 골라 쓴다. 키가 없으면 예전처럼 기기 받아쓰기가 기본이고,
     GPT 단추는 흐리게 두어 눌러도 준비 상태만 알린다(녹음 · 전송 없음). 기기 받아쓰기가 듣는 중엔 GPT 단추를 숨긴다 — 마이크를 둘이 다투지 않게 (2026-12-25) */
  function dayGptOn() { return !!(window.BRAINY_DICT && BRAINY_DICT.avail().st === "ready"); }
  function dayGdict(on) {
    if (!window.BRAINY_DICT || S.dayListen) return "";
    var rec = BRAINY_DICT.pressed("day-input");
    return '<button type="button" class="btn ' + (on ? "primary" : "quiet") + ' dq-gdict" data-gdict="day-input" aria-pressed="' + rec + '"' + (on ? "" : ' aria-disabled="true"') +
      ' aria-label="' + (rec ? "녹음 끝 — 보내기 전에 비용을 물어봐요" : on ? "GPT로 받아쓰기 — 보내기 전에 비용을 먼저 물어봐요" : "GPT 받아쓰기 — 아직 준비 전(눌러서 상태 보기)") + '">' +
      (rec ? "■ 녹음 끝" : on ? "🎙 말하기 (GPT)" : "🎙 GPT 받아쓰기 · 준비 전") + "</button>";
  }
  function dayMic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, on = dayGptOn();
    if (!SR) return dayGdict(on) + '<button type="button" class="btn quiet dq-mic" data-act="daymic" aria-pressed="false" aria-label="음성 받아쓰기 안내">🎤 ' + (on ? "키보드 받아쓰기 안내" : "음성 안내") + "</button>";
    return dayGdict(on) + '<button type="button" class="btn ' + (S.dayListen ? "primary listening" : on ? "quiet" : "primary") + ' dq-mic" data-act="daymic" aria-pressed="' + !!S.dayListen + '" aria-label="' + (S.dayListen ? "말 끝내고 바로 정리하기" : on ? "기기 받아쓰기로 말하기(말이 끝나면 바로 정리)" : "음성으로 오늘 할 일 말하기") + '">' + (S.dayListen ? "✓ 말 끝 · 정리하기" : on ? "🎤 기기 받아쓰기" : "🎤 음성으로 말하기") + "</button>" +
      (S.dayListen ? '<button type="button" class="btn quiet" data-act="daymic-cancel">취소</button>' : "");
  }

  /* 검토 칸 그리기 */
  function dayPlanDis() { var P = S.dayPlan; return S.db && !S.readOnly && P && P.status === "ready" ? "" : " disabled"; }
  /* 태스크 카드 단추 — 제목 · 프로젝트 › 미션 · 실행 앱 · 근거 · 오늘 할 부분(또는 다음 걸음) · 주의. o = { why, step, stepLabel, rec, find, cls } */
  function dayPickBtn(r, t, o, dis) {
    o = o || {};
    var d = dayFindDoc(t.key) || { project: tgWhere(t), mission: "", app: "", st: stLive(t) }, wn = dayFindWarn(d), on = r.pick === t.key;
    var where = [d.project, d.mission].filter(Boolean).join(" › "), ta = dayTaskAct(t);
    if (ta && ta.offline && o.step && DAYP.norm(ta.offline) === DAYP.norm(o.step)) o = Object.assign({}, o, { step: "" });   /* 같은 글을 「오늘 할 부분」과 직접 행동 칩으로 두 번 안 씀 */
    return '<button type="button" class="btn dqp-c' + (o.cls || "") + '" data-act="dayp-pick" data-row="' + r.i + '" data-k="' + esc(t.key) + '"' + (o.find ? ' data-src="find"' : "") + ' aria-pressed="' + on + '"' + (wn && wn.off && !on ? " disabled" : dis) + ">" +
      '<span class="dqp-ct"><b>' + esc(noT(t.title)) + "</b>" + (on ? '<span class="pill good">고름</span>' : o.rec ? '<span class="pill">추천</span>' : "") + (wn ? '<span class="pill warn">' + esc(wn.t) + "</span>" : "") + "</span>" +
      (where || d.app ? '<span class="small muted">' + esc(where || "프로젝트 밖") + (d.app ? " · 실행 앱 " + esc(d.app) : "") + "</span>" : "") +
      (o.why ? '<span class="small dq-why">' + esc(o.why) + "</span>" : "") +
      (o.step ? '<span class="small">▶ ' + esc(o.stepLabel || "오늘 할 부분") + ": " + esc(clip(o.step, 120)) + "</span>" : "") + daySetLine(t) + "</button>";
  }
  /* 직접 지정 카드 · 고르기 줄에 붙는 행동 · 근거 한 줄 — 그 태스크 열쇠로 이어진 결산, 없으면 다음 걸음의 확실한 사람 행동(끝 · 보류는 없음) */
  function daySetLine(t) {
    var a = dayTaskAct(t); if (!a) return "";
    return '<span class="dq-set small">' + dayActHtml(a) + "</span>";
  }
  /* 내 태스크 검색 결과 — 순위대로, 추천에 있던 것도 「추천」 표시로 함께. 끝 · 보류 · 앞 과 먼저는 보이되 못 고름, 오늘에 있는 일은 주의만 */
  function dayPlanRes(r, dis) {
    var q = String(r.q || "").trim(); if (!q) return "";
    var F = dayFinder(), inC = {}; r.cands.forEach(function (c) { inC[c.key] = 1; });
    var hits = F ? F.rank(q, dayFindDocs(), { n: 8 }) : [];
    if (!hits.length) return '<p class="small muted">「' + esc(clip(q, 30)) + "」에 맞는 태스크가 없어요 — 낱말을 줄이거나 「오늘만 새 일」을 골라 주세요</p>";
    return (hits[0].partial ? '<p class="small muted">모든 낱말이 맞는 태스크가 없어 일부만 맞는 것을 보여요</p>' : "") + hits.map(function (x) {
      var t = taskByName(x.key); if (!t) return "";
      return dayPickBtn(r, t, { rec: !!inC[t.key], find: true, step: x.doc.next, stepLabel: "다음 걸음", why: x.fuzzy ? "비슷한 말로 찾음" : "" }, dis);
    }).join("");
  }
  function dayFindBox(r, dis) {
    return '<div class="dqp-find"><label class="small muted" for="dqp-s-' + r.i + '">🔍 내 태스크 검색</label><input id="dqp-s-' + r.i + '" class="dq-ed dqp-s" type="search" enterkeyhint="search" data-dp="q" data-row="' + r.i + '" placeholder="제목 · 미션 · 프로젝트 · 앱 · 다음 걸음" value="' + esc(r.q || "") + '" autocomplete="off" autocapitalize="off" spellcheck="false"' + dis + ">" +
      '<div class="dqp-res" id="dqp-res-' + r.i + '" aria-live="polite">' + dayPlanRes(r, dis) + "</div></div>";
  }
  function dayProjBox(r, dis, cls) {
    var ps = dayProjects(); if (!ps.length) return "";
    var on = r.pick === "__proj", po = dayProjByName(r.proj);
    var label = on && r.proj ? "📁 프로젝트 · 미션 새 태스크 ✓ (" + esc(r.proj) + (r.mission ? " › " + esc(r.mission) : "") + ")"
      : r.proj ? "📁 프로젝트 · 미션 추천: " + esc(r.proj) + (r.mission ? " › " + esc(r.mission) : "")
      : "📁 프로젝트 · 미션 새 태스크로 지정";
    var h = '<button type="button" class="btn dqp-new dqp-projbtn' + (cls || "") + '" data-act="dayp-pick" data-row="' + r.i + '" data-k="__proj" aria-pressed="' + on + '"' + dis + ">" + label +
      (r.projWhy ? '<span class="small dq-why">' + esc(r.projWhy) + "</span>" : "") + "</button>";
    if (on) {
      h += '<div class="dqp-pm" role="group" aria-label="프로젝트와 미션 고르기">' +
        '<label class="small muted" for="dqp-pr-' + r.i + '">프로젝트</label><select id="dqp-pr-' + r.i + '" class="dq-ed" data-dp="proj" data-row="' + r.i + '"' + dis + '><option value="">프로젝트를 골라 주세요</option>' +
        ps.map(function (p) { return '<option value="' + esc(p.name) + '"' + (p.name === r.proj ? " selected" : "") + ">" + (p.l3 ? "[" + esc(p.l3) + "] " : "") + esc(p.name) + "</option>"; }).join("") + "</select>";
      if (po && po.missions.length) {
        h += '<label class="small muted" for="dqp-mi-' + r.i + '">미션 (선택)</label><select id="dqp-mi-' + r.i + '" class="dq-ed" data-dp="mission" data-row="' + r.i + '"' + dis + '><option value="">미션 없음 (프로젝트 직속)</option>' +
          po.missions.map(function (m) { return '<option value="' + esc(m) + '"' + (m === r.mission ? " selected" : "") + ">🎯 " + esc(m) + "</option>"; }).join("") + "</select>";
      }
      h += "</div>";
    }
    return h;
  }
  function dayNewBtn(r, dis, cls) {
    var on = r.pick === "__new";
    return '<button type="button" class="btn dqp-new' + (cls || "") + '" data-act="dayp-pick" data-row="' + r.i + '" data-k="__new" aria-pressed="' + on + '"' + dis + ">" + (on ? "📝 일상 · 오늘만 새 일 ✓ <span class=\"small muted\">다시 누르면 취소</span>" : "📝 일상 · 오늘만 새 일") + "</button>";
  }
  /* 고른 태스크가 오늘에 이미 있으면 미리 알림(반영 때 같은 「오늘 할 부분」이면 다시 안 넣음) */
  function dayPickWarn(r) {
    var d = r.pick && r.pick !== "__new" && r.pick !== "__proj" ? dayFindDoc(r.pick) : null; if (!d || !d.today) return "";
    return '<p class="small dqp-warn">⚠ 「' + esc(d.title) + "」은 오늘에 이미 있어요(" + esc((DPK_IN[d.today] || "오늘에 있음").replace(/^오늘\s*/, "")) + ") — 같은 「오늘 할 부분」이면 반영할 때 다시 넣지 않아요</p>";
  }
  /* 추천 + 고른 것(추천 밖) — 둘 다 같은 카드 */
  function dayCandsHtml(r, dis, cls) {
    var h = "", shown = {};
    r.cands.forEach(function (c) { var t = dayTaskOpen(c.key); if (!t) return; shown[t.key] = 1; h += dayPickBtn(r, t, { why: c.why, step: (r.pick === t.key && r.part) || c.step || dayStep(t), cls: cls }, dis); });
    var pk = r.pick && r.pick !== "__new" && r.pick !== "__proj" && !shown[r.pick] ? dayTaskOpen(r.pick) : null;
    if (pk) h += dayPickBtn(r, pk, { why: "검색해서 고름", step: r.part || dayStep(pk), cls: cls }, dis);
    return h;
  }
  /* 추천이 없을 때 안내 — 이을 일이 없어 보이는 줄(식사 등 · 이미 새 일)엔 부드럽게 */
  function dayNoCand(r) {
    if (r.pick === "__proj" && r.proj) return '<p class="small muted">기존 태스크엔 없어 <b>' + esc(r.proj) + (r.mission ? " › " + esc(r.mission) : "") + "</b> 새 태스크로 잡았어요 — 기존 태스크에 이으려면 아래에서 검색하세요</p>";
    return '<p class="small muted">' + (r.pick === "__new" ? "일상 · 새 일로 둘게요 — 프로젝트에 붙이거나 기존 태스크를 찾아 이을 수도 있어요" : "맞는 태스크를 못 찾았어요 — 검색해서 고르거나 프로젝트 · 일상 새 일로 정해 주세요") + "</p>";
  }
  function dayPlanLink(r, dis) {
    var cb = dayCandsHtml(r, dis, "");
    var h = '<div class="dqp-link" role="group" aria-label="이을 일 고르기">' + (cb ? '<p class="small muted">🔗 기존 태스크 추천 — 이어갈 일을 골라 주세요</p>' + cb : dayNoCand(r));
    h += dayProjBox(r, dis, "") + dayNewBtn(r, dis, "") + dayFindBox(r, dis) + dayPickWarn(r);
    if (r.pick) h += '<div class="dqp-part"><label class="small muted" for="dqp-p-' + r.i + '">오늘 할 부분' + (r.pick === "__new" || r.pick === "__proj" ? " (선택)" : "") + '</label><textarea rows="1" maxlength="200" id="dqp-p-' + r.i + '" class="dq-ed grow" data-dp="part" data-row="' + r.i + '" autocomplete="off"' + dis + ">" + esc(r.part || "") + "</textarea></div>";
    h += '<div class="dqp-part"><label class="small muted" for="dqp-h-' + r.i + '">방법</label><textarea rows="1" maxlength="200" id="dqp-h-' + r.i + '" class="dq-ed grow" data-dp="how" data-row="' + r.i + '" placeholder="어떻게 할까요? (선택)" autocomplete="off"' + dis + ">" + esc(r.how || "") + "</textarea></div>";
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
    if (!L.length && !(r.op === "now" || r.op === "done" || r.op === "later") ) h += '<p class="small muted">오늘 목록에 고를 줄이 없어요 — 「삭제」를 눌러 주세요</p>';
    return h + "</div>";
  }
  function dayPlanBadge(r) {
    if (r.skip) return "삭제";
    if (r.op !== "add") return DAY_OPK[r.op];
    if (r.pick === "__proj") return r.proj ? "📁 " + r.proj : "📁 프로젝트 선택";
    if (r.pick === "__new") return "📝 일상 · 새 일";
    if (r.pick) return "🔗 기존 태스크";
    return r.cands.length ? "🔗 기존 후보 " + r.cands.length : "분류 선택";
  }
  function dayPlanRow(P, r, w) {
    var need = r.skip ? "" : dayNeed(r), dis = w && P.status === "ready" ? "" : " disabled", ri = ' data-row="' + r.i + '"', okd = r.ok && !need;
    var h = '<li class="dqp-r' + (r.skip ? " skip" : okd ? " ok" : need ? " need" : "") + '" data-row="' + r.i + '">';
    h += '<div class="dqp-top"><span class="pill dqp-op' + (r.op === "add" ? "" : " accent") + '">' + (r.op === "add" ? r.i + 1 : DAY_OPK[r.op]) + "</span>" +
      '<label class="sr" for="dqp-t-' + r.i + '">' + (r.i + 1) + '번 줄 제목</label><input id="dqp-t-' + r.i + '" class="dq-ed dqp-title" data-dp="text" data-row="' + r.i + '" value="' + esc(r.text) + '" autocomplete="off"' + (r.skip || r.op !== "add" ? " readonly" : "") + dis + ">" +
      '<span class="pill dqp-tag' + (okd ? " good" : "") + '">' + esc(dayPlanBadge(r)) + "</span></div>";
    if (r.raw && r.raw !== r.text) h += '<details class="small muted"><summary>말한 내용</summary>' + esc(r.raw) + "</details>";
    var meta = r.op === "add" ? dayMeta({ time: r.time, slot: r.slot, dur: r.dur, t3: r.t3, app: dayRowApp(r), how: "" }) : "";
    if (meta) h += '<p class="dq-meta">' + meta + "</p>";
    if (r.question && !r.skip && !r.ok) h += '<p class="small dqp-q">❓ ' + esc(r.question) + "</p>";
    if (!r.skip) h += r.op === "add" ? dayPlanLink(r, dis) : dayPlanTarget(r, dis);
    if (need && (r.op !== "add" || !r.text || r.pick)) h += '<p class="small dqp-need">' + esc(need) + "</p>";
    h += '<div class="row dq-acts">' + (r.skip ? "" : '<button type="button" class="btn' + (okd ? " primary" : "") + '" data-act="dayp-ok"' + ri + ' aria-pressed="' + okd + '"' + (need ? " disabled" : dis) + ">" + (okd ? "✓ 확인함" : "✓ 확인") + "</button>") +
      '<button type="button" class="btn quiet" data-act="dayp-skip"' + ri + ' aria-pressed="' + r.skip + '"' + dis + ">" + (r.skip ? "↩ 되살리기" : "🗑 삭제") + "</button>" +
      (P === S.dayRev ? '<button type="button" class="btn quiet" data-act="dayp-row"' + ri + ' aria-expanded="true">▲ 접기</button>' : "") + "</div>";
    return h + "</li>";
  }
  /* 한눈에 한 줄(예전 말 정리) — 제목 · 후보 태스크 제목과 다음 행동 · 기존/프로젝트/일상 · 확인 · 다듬기 · 삭제 */
  function dayPlanMini(P, r, w) {
    var need = r.skip ? "" : dayNeed(r), dis = w && P.status === "ready" ? "" : " disabled", ri = ' data-row="' + r.i + '"', okd = r.ok && !need;
    var pk = r.op === "add" && r.pick && r.pick !== "__new" && r.pick !== "__proj" ? dayTaskOpen(r.pick) : null;
    var tag = r.skip ? "삭제" : okd ? "✓ 확인함" : r.op !== "add" ? DAY_OPK[r.op] : pk ? "🔗 기존 태스크" : r.pick === "__proj" ? "📁 " + (r.proj || "프로젝트") : r.pick === "__new" ? "📝 일상·새 일" : r.cands.length ? "선택 필요" : "확인 필요";
    var h = '<li class="dqp-r dqp-mini' + (r.skip ? " skip" : okd ? " ok" : need ? " need" : "") + '" data-row="' + r.i + '">';
    h += '<div class="dqp-mt"><span class="pill dqp-op' + (r.op === "add" ? "" : " accent") + '">' + (P.rows.indexOf(r) + 1) + '</span><b class="dqp-mtt">' + esc(r.text || r.find || "(제목 없음)") + '</b><span class="pill dqp-tag' + (okd ? " good" : "") + '">' + esc(tag) + "</span></div>";
    if (r.question && !r.skip && !r.ok) h += '<p class="small dqp-q">❓ ' + esc(r.question) + "</p>";
    if (!r.skip && r.op === "add") {
      /* 추천(근거 · 프로젝트 › 미션 · 실행 앱 · 오늘 할 부분)과 프로젝트·일상 지정 · 내 태스크 검색을 바로 */
      var cb = dayCandsHtml(r, dis, " dqp-cs");
      h += '<div class="dqp-cl" role="group" aria-label="이을 일">' + (cb ? '<p class="small muted">🔗 기존 태스크 추천 — 이어갈 일을 골라 주세요</p>' + cb : dayNoCand(r)) +
        dayProjBox(r, dis, " dqp-cs") + dayNewBtn(r, dis, " dqp-cs") + dayFindBox(r, dis) + dayPickWarn(r) + "</div>";
      if (r.part && (r.pick === "__new" || r.pick === "__proj")) h += '<p class="small dq-part">▶ 오늘 할 부분: ' + esc(clip(r.part, 120)) + "</p>";
      if (r.how) h += '<p class="small muted">방법: ' + esc(clip(r.how, 100)) + "</p>";
      var meta = dayMeta({ time: r.time, slot: r.slot, dur: r.dur, t3: r.t3, app: dayRowApp(r), how: "" }); if (meta) h += '<p class="dq-meta">' + meta + "</p>";
    } else if (!r.skip) {
      var tx = r.target ? (/^t:/.test(r.target) ? (dayTaskOpen(r.target.slice(2)) || {}).title : (dayItems().filter(function (x) { return x.id === r.target; })[0] || {}).text) : "";
      h += '<p class="small">' + (tx ? "대상: 「" + esc(noT(tx)) + "」" : '<span class="muted">대상 줄을 「✏ 다듬기」에서 골라 주세요</span>') + "</p>";
    }
    if (need && (r.op !== "add" || !r.text || r.pick)) h += '<p class="small dqp-need">' + esc(need) + "</p>";
    h += '<div class="row dq-acts">' + (r.skip ? "" : ('<button type="button" class="btn' + (okd ? " primary" : "") + '" data-act="dayp-ok"' + ri + ' aria-pressed="' + okd + '"' + (need ? " disabled" : dis) + ">" + (okd ? "✓ 확인함" : "✓ 확인") + "</button>") +
      '<button type="button" class="btn quiet" data-act="dayp-row"' + ri + ' aria-expanded="false"' + dis + ">✏ 다듬기</button>") +
      '<button type="button" class="btn quiet" data-act="dayp-skip"' + ri + ' aria-pressed="' + r.skip + '"' + dis + ">" + (r.skip ? "↩ 되살리기" : "🗑 삭제") + "</button></div>";
    return h + "</li>";
  }
  /* 예전 말 정리 — 닫았거나 새 계획 뒤로 접어 둔 동안 요약 · 다시 열기 · 원래 목록 보기 */
  function dayRevSum(w) {
    var P = S.dayRev; if (!P) return "";
    var n = P.targets.length, live = P.rows.filter(function (r) { return !r.skip; }), ok = live.filter(function (r) { return r.ok && !dayNeed(r); }).length;
    var h = '<div class="dq-plan dqp-shut" id="day-rev" role="region" aria-label="예전 말 입력 정리 제안"><div class="dqp-head"><b>📝 예전 말 ' + n + "줄 → 정리 제안 " + live.length + '개</b> <span class="pill">아직 저장 안 됨</span>' + (ok ? ' <span class="small muted">확인 ' + ok + "/" + live.length + "</span>" : "") + "</div>";
    if (P.status === "wait" && !P.rows.length) h += '<p class="small muted">정리하는 중…</p>';
    else if (live.length) h += '<ol class="dqp-sum">' + live.map(function (r) {
      var t = r.op === "add" && r.pick && r.pick !== "__new" ? dayTaskOpen(r.pick) : null;
      var how = r.op !== "add" ? DAY_OPK[r.op] : t ? "🔗 " + noT(t.title) + (r.part ? " · ▶ " + clip(r.part, 60) : "") : r.pick === "__new" ? "🆕 새 일" : r.cands.length ? "후보 " + r.cands.map(function (c) { var tc = dayTaskOpen(c.key); return tc ? noT(tc.title) : ""; }).filter(Boolean).join(" · ") : r.cands.length ? "선택 필요" : "확인 필요";
      return "<li><b>" + esc(r.text || r.find || "(제목 없음)") + '</b> <span class="small muted">— ' + esc(how) + "</span></li>";
    }).join("") + "</ol>";
    else h += '<p class="small muted">제안을 모두 삭제했어요 — 열어서 「원래 줄 빼기」로 확정하거나 되살릴 수 있어요</p>';
    h += '<p class="small muted">' + (S.dayShowOrig ? "원래 말 " + n + "줄이 지금 아래 실행 목록에 보여요(정리 전 그대로)." : "원래 말 " + n + "줄은 확인할 때까지 실행 목록에서 숨겨 뒀어요 — 아무것도 바뀌지 않았어요.") + (P !== S.dayPlan && S.dayPlan ? " 새 계획을 닫으면 이 제안이 다시 보여요." : "") + "</p>";
    h += '<div class="row dq-acts"><button type="button" class="btn primary" data-act="dayp-open">다시 열어 확인</button><button type="button" class="btn quiet" data-act="dayp-orig" aria-pressed="' + !!S.dayShowOrig + '">' + (S.dayShowOrig ? "원래 목록 숨기기" : "원래 목록 보기") + "</button></div>";
    return h + "</div>";
  }
  function dayPlanHtml(w) {
    var P = S.dayPlan; if (!P) return "";
    var busy = P.status === "applying", wait = P.status === "wait";
    var rev = P === S.dayRev && P.mode === "redo", nT = P.targets.length;
    var h = '<div class="dq-plan' + (rev ? " dqp-rev" : "") + '" id="day-plan" role="region" aria-label="' + (rev ? "예전 말 입력 다시 정리" : "계획 검토") + '" aria-busy="' + (wait || busy) + '" data-st="' + esc(P.status) + '">';
    h += '<div class="dqp-head"><b>' + (rev ? "오늘 할 일 제안" : "📝 계획 검토") + '</b> <span class="pill">저장 전</span>' + (!rev && (P.status === "ready" || busy) ? ' <span class="small muted">' + (P.ai ? "AI 정리" : P.mode === "redo" ? "기기에서 정리" : "간단히 정리") + "</span>" : "") + "</div>";
    var extra = "";
    if (rev) {
      var byId = {}; dayItems().forEach(function (x) { byId[x.id] = x; });
      var nLive = P.rows.filter(function (r) { return !r.skip; }).length;
      h += '<p class="small dqp-lead">말씀하신 ' + nT + '줄을 <b>' + nLive + '개</b>로 정리했어요. 반영 전까지 원래 목록은 그대로예요.</p>';
      extra += '<details class="dqp-redo"><summary class="small"><b>원래 말 ' + nT + "줄 펼쳐 보기</b></summary><ul class=\"dqp-old\">" +
        P.targets.map(function (id) { var x = byId[id]; return x ? "<li>" + esc(noT(x.text)) + (x.raw && x.raw !== x.text ? ' <span class="small">「' + esc(clip(x.raw, 80)) + "」</span>" : "") + (x.state !== "todo" || x.startedAt ? ' <span class="small">(그 사이 바뀌어 그대로 둠)</span>' : "") + "</li>" : '<li class="gone">(이미 빠진 줄)</li>'; }).join("") + "</ul></details>";
      if (P.stale) h += '<p class="small dq-msg err" role="alert">다른 기기에서 원래 목록이 바뀌었어요 — 지금 목록으로 다시 정리해야 바꿀 수 있어요 <button type="button" class="btn quiet" data-act="dayp-rebuild">지금 목록으로 다시 정리</button></p>';
      if (P.status === "ready") extra += '<div class="row dq-acts">' + (P.ai ? "" : '<button type="button" class="btn quiet" data-act="dayp-retry">AI로 다시 정리</button>') + '<button type="button" class="btn quiet" data-act="dayp-orig" aria-pressed="' + !!S.dayShowOrig + '">' + (S.dayShowOrig ? "원래 목록 숨기기" : "원래 목록 보기") + "</button></div>";
    }
    if (P.why) h += '<p class="small muted dqp-why">' + esc(P.why) + "</p>";
    if (P.note) h += '<p class="small dqp-note">' + esc(P.note) + "</p>";
    if (wait) {
      h += '<p class="small dqp-wait" role="status">' + (P.local ? "간단히 정리하는 중…" : "🤖 AI가 음성을 정리하고 기존 태스크 · 프로젝트 · 미션과 맞추는 중… 기다리기 싫으면 「간단히 정리」") + "</p>" +
        '<div class="row dq-acts">' + (P.local ? "" : '<button type="button" class="btn" data-act="dayp-local">간단히 정리</button>') + '<button type="button" class="btn quiet" data-act="dayp-cancel">취소</button></div>';
      return h + "</div>";
    }
    if (P.status === "err") {
      h += '<p class="small dq-msg err" role="alert">' + esc(P.err || "정리하지 못했어요") + "</p>" +
        '<div class="row dq-acts"><button type="button" class="btn" data-act="dayp-retry">다시 정리</button><button type="button" class="btn" data-act="dayp-local">간단히 정리</button><button type="button" class="btn quiet" data-act="dayp-cancel">취소</button></div>';
      return h + "</div>";
    }
    h += '<ol class="dqp">' + P.rows.map(function (r) { return rev && !r.open ? dayPlanMini(P, r, w) : dayPlanRow(P, r, w); }).join("") + "</ol>";
    if (!busy) h += '<button type="button" class="btn quiet dqp-add" data-act="dayp-addrow"' + (P.status === "ready" ? "" : " disabled") + ">＋ 빠진 일 더하기</button>";
    var live = P.rows.filter(function (r) { return !r.skip; }), n = live.filter(function (r) { return r.ok && !dayNeed(r); }).length,
      pend = live.filter(function (r) { return dayNeed(r); }).length, readyNot = live.filter(function (r) { return !r.ok && !dayNeed(r); }).length;
    if (P.err) h += '<p class="small dq-msg err" role="alert">' + esc(P.err) + "</p>";
    if (!w) h += '<p class="small muted">저장소에 연결되지 않아 반영할 수 없어요</p>';
    if (readyNot && !busy) {
      if (!pend && P.mode !== "redo" && w && !P.stale) h += '<button type="button" class="btn primary dqp-allgo" data-act="dayp-allgo">✓ ' + live.length + "개 전부 컨펌 · 오늘 할 일에 올리기</button>";
      else h += '<button type="button" class="btn" data-act="dayp-all">선택 끝난 일 모두 확인 (' + readyNot + ")</button>";
    }
    h += extra;
    var allOut = P.mode === "redo" && nT && !live.length, canGo = w && P.status === "ready" && !P.stale && (allOut || (n && (P.mode !== "redo" || n === live.length)));
    h += '<div class="dqp-foot"><p class="small dqp-cnt" role="status">확인 ' + n + " / " + live.length + (pend ? " · 고를 것 " + pend : "") + (P.rows.length - live.length ? " · 삭제 " + (P.rows.length - live.length) : "") + "</p>" +
      '<div class="row dq-acts"><button type="button" class="btn primary" data-act="dayp-apply"' + (canGo ? "" : " disabled") + ">" + (busy ? "반영하는 중…" : allOut ? "원래 " + nT + "줄 오늘에서 빼기" : P.mode === "redo" ? (n === live.length ? n + "개로 바꾸기" : "모두 확인 후 반영") : "확인한 " + n + "개 반영") + "</button>" +
      '<button type="button" class="btn quiet" data-act="dayp-cancel"' + (busy ? " disabled" : "") + ">" + (rev ? "접기" : "닫기") + "</button></div></div>";
    return h + "</div>";
  }
  /* 🗓 오늘 하루(#today-day) — 세 칸 (2026-12-20 동욱 「내가 바로 기록하는 칸 · 아침에 우선순위로 넣어준 칸 · 진행하는 칸 분류별로」)
     2026-12-23 동욱 「탭을 누르면 바로 전환 · 스크롤해서 확인하는 UX/UI 지양」 — 세 칸을 한 화면에 쌓지 않고 오늘 실행 안쪽 탭이 고른 칸 하나만 그린다(home-today.js tdPane).
     pane = "run"(▶ 진행 #today-run: 지금 할 일 · 오늘 담은 일 · 어제 못 한 일) · "day"(✍ 바로 기록 #today-write: 할 일 말하기 · 적기 → 검토 → 확인한 것만 · 기록 칸 바로 쓰기)
     · "pick"(☀️ 아침 추천 #today-pick: 아침 제안 + 우선순위 추천, 이유와 「오늘에 담기」). 담기 전 추천은 추천 칸에만 */
  /* ＋ 바로 추가 한 줄 — 이름 그대로 오늘에 담는다(AI · 말 정리 없이). 열린 태스크 이름과 똑같으면 그 태스크로 잇고 중요도는 태스크 값, 아니면 고른 중요도(x.pr). 여러 개 · 말은 「🎤 말로 추가」 */
  function dayAddBox(w) {
    var pr = S.dayAddPr || "";
    return '<div class="dq-add" role="group" aria-label="할 일 바로 추가"><label class="sr" for="day-add">할 일 바로 추가</label>' +
      '<input id="day-add" data-dayadd="1" data-ime="1" maxlength="120" autocomplete="off" enterkeyhint="done" placeholder="＋ 할 일 하나 바로 추가 — 예: 거래처 전화" value="' + esc(S.dayAddDraft || "") + '"' + (w ? "" : " disabled") + ">" +
      '<div class="row dq-add-b"><span class="chips dq-add-pr" role="group" aria-label="중요도 (선택)">' + ["A", "B", "C", "D"].map(function (g) { return '<button type="button" class="chip" data-act="dayaddpr" data-v="' + g + '" aria-pressed="' + (pr === g) + '" aria-label="중요도 ' + g + '">' + g + "</button>"; }).join("") + "</span>" +
      '<button type="button" class="btn primary" data-act="dayaddone"' + (w ? "" : " disabled") + ">담기</button>" + dayPaneLink("day", "🎤 말로 여러 개") + "</div></div>";
  }
  function dayAddOne() {
    var el = document.getElementById("day-add"), text = String(el ? el.value : S.dayAddDraft || "").replace(/\s+/g, " ").trim().slice(0, 120), pr = S.dayAddPr || "";
    if (!text) { S.dayMsg = { t: "추가할 일을 적어 주세요", err: true }; render(); var e0 = document.getElementById("day-add"); if (e0) e0.focus(); return; }
    var nk = DAYP.norm(text), tk = dayOpenTasks().filter(function (t) { return DAYP.norm(noT(t.title)) === nk; })[0] || null, dup = false, tx = text;
    var ok = dayWrite(function (next) {
      var Ha = dayHeldMap();
      if (next.items.some(function (x) { return !Ha[x.id] && dayPend(x) && (tk ? x.task === tk.key : DAYP.norm(x.text) === nk); })) { dup = true; return false; }
      var x = dayNew({ text: text }, tk, "직접");
      if (pr && !tk) x.pr = pr;
      next.items.splice(dayInsertAt(next.items, x), 0, x);
    }, { undo: true, draft: text, add: true, msg: { t: "담았어요: " + tx + (tk ? " · 태스크와 이음" + (pr ? " (중요도는 태스크 값)" : "") : pr ? " · 중요도 " + pr : ""), undo: true } });
    if (dup) { S.dayMsg = { t: "이미 오늘 할 일에 있어요: " + tx }; render(); return; }
    if (ok) { S.dayAddDraft = ""; S.dayAddPr = ""; render(); var e1 = document.getElementById("day-add"); if (e1 && !(window.matchMedia && matchMedia("(pointer: coarse)").matches)) e1.focus({ preventScroll: true }); }
  }
  /* 📁 프로젝트에서 할 일 추가 (2026-12-27 동욱 「할일을 프로젝트에서도 추가 할수 있도록」) — 프로젝트(허브) 자세히 #work/p/<허브> 맨 위.
     담는 곳은 오늘 할 일(day/<오늘>)과 같은 목록 — 이 프로젝트(· 미션)를 지정한 줄(kind project · 「📁 프로젝트 · 미션 새 태스크」와 같은 모양)이라 ▶ 업무진행에도 중요도 순으로 뜬다.
     아래 목록은 오늘 담은 이 프로젝트 할 일 — 끝냄 · 빼기(되돌리기 있음), 이름 · 중요도 고치기는 ▶ 업무진행의 ✏. 시험: tests/home/run.mjs 44 */
  function dayPrjAddBox(name) {
    var w = S.db && !S.readOnly, F = (S.dpaF && S.dpaF.proj === name) ? S.dpaF : { proj: name, text: "", pr: "", mis: "" };
    var ms = []; try { ms = missionsOf(name).map(function (m) { return m.name; }).filter(Boolean); } catch (e) {}
    var H = dayHeldMap(), mine = dayItems().filter(function (x) { return !H[x.id] && x.proj === name && !x.task; });
    var h = '<section class="card dq-pa" id="proj-add" aria-labelledby="dpa-h"><div class="progress-row"><h2 id="dpa-h">＋ 이 프로젝트 할 일</h2><a class="small" href="#today/run">▶ 업무진행에서 보기 →</a></div>' +
      '<p class="small muted">적고 담으면 오늘 할 일에 이 프로젝트' + (ms.length ? " · 미션" : "") + "을 붙여 저장해요 — 업무진행에 중요도 순으로 떠요</p>" +
      '<div class="dq-add" role="group" aria-label="이 프로젝트 할 일 추가"><label class="sr" for="day-prj">이 프로젝트 할 일</label>' +
      '<input id="day-prj" data-dayprj="1" data-ime="1" maxlength="120" autocomplete="off" enterkeyhint="done" placeholder="＋ 예: 상세페이지 초안 검토" value="' + esc(F.text || "") + '"' + (w ? "" : " disabled") + ">" +
      '<div class="row dq-add-b">' + (ms.length ? '<label class="sr" for="day-prj-mis">미션</label><select id="day-prj-mis" data-dayprjm="1"' + (w ? "" : " disabled") + '><option value="">미션 없이</option>' + ms.map(function (m) { return '<option value="' + esc(m) + '"' + (F.mis === m ? " selected" : "") + ">🎯 " + esc(m) + "</option>"; }).join("") + "</select>" : "") +
      '<span class="chips dq-add-pr" role="group" aria-label="중요도 (선택)">' + ["A", "B", "C", "D"].map(function (g) { return '<button type="button" class="chip" data-act="dayprjpr" data-v="' + g + '" aria-pressed="' + (F.pr === g) + '">' + g + "</button>"; }).join("") + "</span>" +
      '<button type="button" class="btn primary" data-act="dayprjadd" data-name="' + esc(name) + '"' + (w ? "" : " disabled") + ">담기</button></div></div>" + dayMsgHtml("proj");
    if (mine.length) h += '<ul class="dq-pa-l" aria-label="오늘 담은 이 프로젝트 할 일">' + dayOrdered(mine).map(function (x) {
      var dn = x.state === "done", lt = x.state === "later";
      return '<li class="dq-pa-r' + (dn ? " done" : "") + '" data-id="' + esc(x.id) + '"><span class="dq-pa-t">' + dayPrPill(x) + "<span>" + esc(noT(x.text)) + "</span>" + (x.mission ? '<span class="small muted">🎯 ' + esc(x.mission) + "</span>" : "") + (dn ? '<span class="pill good">끝</span>' : lt ? '<span class="pill">미룸</span>' : "") + "</span>" +
        '<span class="row dq-pa-b"><button type="button" class="btn quiet" data-act="daydone" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ">" + (dn ? "↩ 다시" : "✓ 끝") + '</button><button type="button" class="btn quiet" data-act="daydel" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ' aria-label="빼기: ' + esc(noT(x.text)) + '">빼기</button></span></li>';
    }).join("") + "</ul>";
    else h += '<p class="small muted">오늘 이 프로젝트로 담은 할 일은 아직 없어요.</p>';
    return h + "</section>";
  }
  function dayProjAdd(name) {
    var el = document.getElementById("day-prj"), F = (S.dpaF && S.dpaF.proj === name) ? S.dpaF : { proj: name, text: "", pr: "", mis: "" };
    var text = String(el ? el.value : F.text || "").replace(/\s+/g, " ").trim().slice(0, 120), ms = document.getElementById("day-prj-mis"), mis = ms ? ms.value : F.mis || "";
    S.dpaF = Object.assign({}, F, { text: text, mis: mis });
    if (!text) { S.dayMsg = { t: "추가할 일을 적어 주세요", err: true, pane: "proj" }; render(); var e0 = document.getElementById("day-prj"); if (e0) e0.focus(); return; }
    var nk = DAYP.norm(text), dup = false, pr = F.pr || "";
    var ok = dayWrite(function (next) {
      var Ha = dayHeldMap();
      if (next.items.some(function (x) { return !Ha[x.id] && dayPend(x) && DAYP.norm(x.text) === nk; })) { dup = true; return false; }
      var x = dayNew({ text: text, proj: name, mission: mis }, null, "직접");
      if (pr) x.pr = pr;
      next.items.splice(dayInsertAt(next.items, x), 0, x);
    }, { undo: true, draft: text, prj: name, msg: { t: "담았어요: " + text + " · 📁 " + name + (mis ? " › " + mis : "") + (pr ? " · 중요도 " + pr : ""), undo: true, pane: "proj" } });
    if (dup) { S.dayMsg = { t: "이미 오늘 할 일에 있어요: " + text, pane: "proj" }; render(); return; }
    if (ok) { S.dpaF = { proj: name, text: "", pr: "", mis: mis }; render(); var e1 = document.getElementById("day-prj"); if (e1 && !(window.matchMedia && matchMedia("(pointer: coarse)").matches)) e1.focus({ preventScroll: true }); }
    else S.dpaF.text = text;   /* 저장 실패 — 쓴 글 그대로 */
  }
  function dayPaneLink(p, label) { return '<a href="' + (p === "run" ? "#today/run" : "#today/" + p) + '" data-act="tdpane" data-p="' + p + '">' + label + "</a>"; }
  function dayMsgHtml(pane) {
    if (!S.dayMsg || !S.dayMsg.t || S.dayMsg.t3) return "";   /* t3 = 고르는 칸(dayT3Box)이 직접 보인다 */
    if (!S.dayMsg.pane) S.dayMsg.pane = pane;   /* 알림은 처음 보인 칸에만 — 기록 칸의 받아쓰기 알림이 ▶ 진행 맨 위를 밀어내지 않게 */
    if (S.dayMsg.pane !== pane) return "";
    return '<p class="small dq-msg' + (S.dayMsg.err ? " err" : "") + '" role="status">' + esc(S.dayMsg.t) + (S.dayMsg.undo && S.dayUndo ? ' <button type="button" class="more" data-act="dayundo">되돌리기</button>' : "") +
      (pane === "pick" && !S.dayMsg.err ? " · " + dayPaneLink("run", "▶ 오늘 할 일 보기 →") : "") + "</p>";
  }
  function daySection(pane) {
    pane = pane || "run";
    if (typeof pwLoad === "function") pwLoad();
    var H = dayHeldMap(), RV = S.dayRev;
    var w = S.db && !S.readOnly, items = dayItems().filter(function (x) { return !H[x.id]; }), pend = items.filter(dayPend), done = items.filter(function (x) { return x.state === "done"; }), later = items.filter(function (x) { return x.state === "later"; });
    var cur = dayCur(), yd = dayY(), d = dayOf(), P = S.dayPlan;
    var h = '<section class="dayp dayz" id="today-day" data-pane="' + pane + '" aria-label="' + (pane === "day" ? "말로 추가" : pane === "pick" ? "제안 담기 — 아침 추천 · 우선순위" : "오늘 할 일 — 확정한 일") + '">';
    if (pane === "day") {
      /* 🎤 말로 추가 (업무진행 · 옛 「✍ 바로 기록」) — 기록 칸(QnA · 저널 …) 바로 쓰기는 🔁 루틴·기록 칸으로 옮김 */
      h += '<div class="card dz dz-write" id="today-write" role="region" aria-labelledby="dzw-h"><div class="dz-h"><h2 id="dzw-h"><span aria-hidden="true">🎤</span> 말로 추가</h2>' +
        '<p class="small muted">' + (RV ? "전에 말로 넣은 줄을 정리한 제안이에요 — 확인한 것만 오늘에 남아요" : "할 일을 말하거나 적으면 계획으로 정리해 보여 줘요 — 확인한 것만 저장돼요") + "</p></div>";
      /* 예전 말 입력 정리는 이 칸 맨 위 — 열려 있으면 검토, 닫았으면 제안 요약 */
      if (RV) h += P === RV && !RV.shut ? dayPlanHtml(w) : dayRevSum(w);
      h += '<div class="dq-in"><label class="sr" for="day-input">오늘 할 일 말하기</label>' +
        (S.dayListen ? '<p class="small dq-live" role="status">🎤 듣고 있어요 — 다 말씀하시면 <b>「✓ 말 끝 · 정리하기」</b>를 누르세요</p>' : "") +
        '<textarea id="day-input" class="grow" data-day="1" rows="2" enterkeyhint="done" placeholder="' + (items.length ? "✍ 음성이나 글로 더 넣거나 고치기 — 예: 5시에 장보기, 광고 메타 소재 만들기, 운동은 빼" : "✍ 음성으로 말하거나 적기 — 예: 오늘은 광고 3채널 소재 만들고, AI 실습 하나 끝내고, 저녁에 장보기") + '">' + esc(S.dayDraft || "") + "</textarea>" +
        '<div class="row dq-inb">' + dayMic() + '<button type="button" class="btn' + (S.dayListen ? " quiet" : " primary") + '" data-act="daysay"' + (P && (P.status === "wait" || P.status === "applying") && !(P === RV && RV.shut) ? " disabled" : "") + ">" + (P && P !== RV ? "새로 정리" : "계획 정리") + "</button></div></div>";
      h += dayMsgHtml(pane);
      if (P && P !== RV) h += dayPlanHtml(w);
      var rl = P || RV ? [] : dayRedoList();
      if (rl.length) h += '<p class="small dq-redo">말로 넣은 줄 ' + rl.length + "개(아직 시작 전) — 잘못 나뉘었으면 원문으로 다시 검토할 수 있어요 <button type=\"button\" class=\"btn quiet\" data-act=\"dayredo\">🔁 다시 정리</button></p>";
      return h + "</div></section>";
    }
    if (pane === "pick") {
      /* ☀️ 아침 추천 · 우선순위 */
      var R = S.main ? dayRecs() : { list: [], back: 0, skipped: [] };
      var recs = R.list, nTop = pend.length ? 3 : DAY_REC_N, top = recs.slice(0, nTop), rest = recs.slice(nTop), MO = dayMoRows(), moN = recs.filter(function (r) { return r.mo; }).length;
      h += '<div class="card dz dz-pick" id="today-pick" role="region" aria-labelledby="dzp-h"><div class="dz-h"><div class="progress-row"><h2 id="dzp-h"><span aria-hidden="true">☀️</span> 아침 추천 · 우선순위</h2>' + (recs.length ? '<span class="pill accent dz-n">' + recs.length + "</span>" : "") + "</div>" +
        '<p class="small muted dz-src">' + (MO.mo ? "아침 제안 " + esc(MO.up ? "올림 ✓" : "내 답 기다림") + (moN ? " · 아직 안 담은 " + moN + "개 맨 위" : " · 더 담을 제안 없음") + " · " : "아침 제안 아직 없음 · ") + "연결된 태스크를 담으면 맥에서 T3 대화가 각각 시작돼요. " + '<a href="#today/morning">아침 제안 전체에 말 적기 →</a></p>' +
        (MO.mo && MO.mo.coach ? '<p class="small dz-coach">' + esc(MO.mo.coach) + "</p>" : "") + '<div class="row dq-topacts">' + dayTopMic() + "</div></div>";
      h += dayMsgHtml(pane);
      if (recs.length) {
        h += '<ol class="dq dq-recs">' + top.map(function (r) { return dayRecRow(r, w); }).join("") + "</ol>";
        if (rest.length) h += foldHtml("dayRest", "추천 더 보기 <span class=\"pill\">" + rest.length + "</span>", '<ol class="dq dq-recs">' + rest.map(function (r) { return dayRecRow(r, w); }).join("") + "</ol>", { flat: true });
      } else if (S.main) h += '<p class="small muted dz-empty">' + (R.back ? "지금 추천할 일이 없어요 — 추천에서 뺀 일 " + R.back + "개는 아래에서 열 수 있어요." : pend.length ? "추천할 일을 다 담았어요 — " + dayPaneLink("run", "▶ 오늘 할 일") + "에서 이어 가세요." : "열린 태스크가 없어요 — " + dayPaneLink("day", "🎤 말로 추가") + "에 오늘 할 일을 말해 주세요.") + "</p>";
      else h += '<p class="small muted dz-empty" role="status">태스크를 불러오는 중이에요…</p>';
      if (!dayItems().length && !moN && S.main) {
        var step = stepCard(S.main);
        if (step) h += recs.length ? foldHtml("dayStep", "추천 근거와 앱 바로가기", step, { flat: true }) : step;
      }
      if (R.back) h += '<div class="small muted dq-back">' + foldHtml("daySkip", "추천에서 뺀 일 " + R.back + "개", '<ul class="dq dq-skip">' + (R.skipped || []).map(function (r) {
        var tk = taskByName(r.key);
        return '<li class="dq-sk"><button type="button" class="btn quiet" data-act="daydetail" data-k="' + esc(r.key) + '"><b>' + esc(r.text) + '</b> <span class="small muted">· ' + esc(r.why) + "</span></button>" + (tk ? dayTkBtn(tk) : "") + "</li>";
      }).join("") + "</ul>", { flat: true }) + ' <a href="#work/tasks">모든 태스크 →</a></div>';
      return h + "</div></section>";
    }
    /* ▶ 오늘 할 일 — 맨 위가 지금 할 일 카드(시작 · 완료 · 앱에서 진행), 그 아래 오늘 확정한 일(기본 중요도 순 · dayOrdered), 바로 추가 한 줄, 어제 못 한 일은 목록 뒤 */
    var allN = pend.length + done.length, heldN = items.length - later.length - allN, sm = daySortMode();
    h += '<div class="card dz dz-run" id="today-run" role="region" aria-labelledby="dzr-h"><div class="dz-h' + (pend.length ? " dz-has" : "") + '"><div class="progress-row"><h2 id="dzr-h"><span aria-hidden="true">▶</span> 오늘 할 일</h2>' +
      (items.length ? '<span class="pill' + (done.length === allN && done.length ? " good" : " accent") + '">✓ ' + done.length + "/" + allN + "</span>" : "") + "</div>" +
      (pend.length ? "" : '<p class="small muted">아침 제안에서 확정한 일 · 직접 담은 일 — ▶ 시작 · ✓ 완료 · ⏭ 미루기</p>') + "</div>";
    if (pend.length > 1) h += '<div class="chips dq-sort" role="group" aria-label="차례"><span class="small muted">차례</span>' + [["prio", "중요도 순"], ["mine", "담은 순서"]].map(function (o) { return '<button type="button" class="chip" data-act="daysort" data-v="' + o[0] + '" aria-pressed="' + (sm === o[0]) + '">' + o[1] + "</button>"; }).join("") +
      '<span class="small muted dq-sort-h">' + (sm === "prio" ? "☀️ 아침 확정 먼저 · 그 안에서 A → D · 같으면 담은 차례" : "⋯ 를 눌러 ↑↓ 로 옮겨요") + "</span></div>";
    if (RV && !RV.shut && RV.targets && RV.targets.length) h += '<p class="small dq-held" role="status">🎤 말로 넣은 줄 ' + RV.targets.length + "개가 확인을 기다려요 — 확인 전엔 진행에 안 넣어요 · " + dayPaneLink("day", "🎤 말로 추가에서 확인 →") + "</p>";
    /* 지금 할 일(하는 중 › 고른 것 › 첫 줄)을 저장 순서와 상관없이 맨 위 — 번호 · ↑↓ · 「다음 →」은 저장 순서 그대로 */
    var pendO = dayOrdered(pend), curRow = cur ? pendO.filter(function (x) { return x.id === cur.id; })[0] : null, pendV = curRow ? [curRow].concat(pendO.filter(function (x) { return x !== curRow; })) : pendO;
    h += dayFinBox(w);
    var t3Sel = pend.length && S.pw && S.dayT3Sel;   /* 고르는 동안은 오늘 목록 자리를 고르는 목록이 대신한다 */
    if (pend.length) h += dayT3Box(w);
    if (t3Sel) return h + "</div></section>";
    if (heldN) h += '<p class="small muted">보류 ' + heldN + "개는 제외했어요. 재개하면 다시 보여요. 남은 일 " + pend.length + "개</p>";
    if (pend.length) h += '<ol class="dq dq-list">' + pendV.map(function (x) { return dayRow(x, pendO.indexOf(x), w, cur && cur.id); }).join("") + "</ol>";
    else if (!heldN) {
      var nR = S.main ? dayRecs().list.length : 0;
      h += '<p class="small muted dz-empty">' + (done.length ? "오늘 담은 일을 다 끝냈어요 — 더 할 일은 아래에서 바로 추가하거나 " + dayPaneLink("pick", "☀️ 제안 담기" + (nR ? " " + nR + "개" : "")) + "에서 골라요." : "아직 오늘 확정한 일이 없어요 — " + dayPaneLink("pick", "☀️ 제안 담기" + (nR ? " " + nR + "개" : "")) + "에서 고르거나 아래에서 바로 추가하면 여기서 시작해요.") + "</p>";
    }
    h += dayAddBox(w);
    h += dayMsgHtml(pane);   /* 알림(완료 · 미루기 · 되돌리기)은 목록 바로 아래 — 지금 할 일 카드를 밀어내지 않게 */
    if (yd && !(d && d.carried)) {
      var left = (yd.items || []).filter(function (x) { return x.state !== "done" && !x.decisionPending; }).filter(function (x) { return !DAYP.best(x.text, items, function (y) { return y.text; }, 0.82); });
      if (left.length) h += '<p class="small dq-carry">어제 못 한 일 ' + left.length + "개 — " + esc(left.slice(0, 3).map(function (x) { return noT(x.text); }).join(", ")) + (left.length > 3 ? " 외" : "") + ' <button type="button" class="btn quiet" data-act="daycarry"' + (w ? "" : " disabled") + ">오늘로 가져오기</button></p>";
    }
    if (done.length || later.length) h += foldHtml("dayDone", (done.length ? "끝낸 것 " + done.length : "") + (done.length && later.length ? " · " : "") + (later.length ? "미룬 것 " + later.length : ""), '<ol class="dq">' + later.concat(done).map(function (x, i) { return dayRow(x, i, w, ""); }).join("") + "</ol>", { flat: true });
    if (S.db && !S.dayReady && S.dbState === "ok") h += '<p class="small muted">오늘 하루를 서버에서 읽는 중 — 읽기 전엔 저장하지 않아요</p>';
    return h + "</div></section>";
  }
  /* ✍ 바로 기록 칸 아래 — 쓰는 기록 칸(QnA · 저널 · 식단 …)으로 바로 가기. 칸은 오늘 루틴 카드 안 그 자리(writerow — 「그 밖의 기록」 접기면 펼침) */
  function dayWriteRows() {
    if (!S.main || typeof todayList !== "function") return "";
    var day = curDay(TODAY), items = day.items || {}, list = todayList().filter(function (x) { return DETAIL[x.key]; });
    if (!list.length) return "";
    return '<div class="dz-wr" role="group" aria-label="기록 칸 바로 쓰기"><span class="small muted">📝 기록 칸 바로 쓰기</span>' + list.map(function (x) {
      var on = !!items[x.key];
      return '<button type="button" class="chip dz-wrb' + (on ? " on" : "") + '" data-act="writerow" data-key="' + esc(x.key) + '" aria-label="' + esc(x.label) + (on ? " — 오늘 씀" : "") + ' 쓰기">' + (on ? "✓ " : "") + esc(x.label) + "</button>";
    }).join("") + "</div>";
  }

  /* ---------- 누르기 ---------- */
  function dayById(next, id) { return (next.items || []).filter(function (x) { return x.id === id; })[0] || null; }
  function dayRecByKey(k) { return dayRecs().list.filter(function (r) { return r.key === k; })[0] || null; }
  function dayAddRec(k, start) {
    var r = dayRecByKey(k); if (!r) return false;
    return dayWrite(function (next) {
      var Ha = dayHeldMap();
      if (r.t && next.items.some(function (x) { return x.task === r.t.key && x.state !== "done" && !Ha[x.id]; })) { S.dayMsg = { t: "이미 오늘에 있어요: " + r.text }; return false; }   /* 다른 기기에서 먼저 넣음 */
      var c = { text: r.text, time: r.time || "" };
      if (!r.t && r.proj && dayProjByName(r.proj)) { c.proj = r.proj; c.mission = r.mission || ""; }   /* 아침 · 결산 줄이 준 프로젝트 › 미션(활성일 때만) */
      var x = sayPart(dayActStamp(dayNew(c, r.t || null, "추천"), r), sayKey(r.t ? r.t.key : r.text));
      var pend = next.items.filter(dayPend);
      next.items.splice(start ? (pend.length ? next.items.indexOf(pend[0]) : next.items.length) : next.items.length, 0, x);
      if (start) dayStartIn(next, x);
    }, { undo: true, msg: { t: (start ? "시작: " : "넣음: ") + r.text, undo: true } }) || (render(), false);
  }
  var dayRec0 = null;
  function dayMicGo() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, ta = document.getElementById("day-input");
    if (!SR || !ta) {
      S.dayMsg = { t: "이 화면은 직접 녹음을 지원하지 않아요 — 아래 칸에서 키보드 🎤 받아쓰기로 말한 뒤 「계획 정리」를 눌러 주세요" };
      render();
      var el0 = document.getElementById("day-input");
      if (el0) { try { el0.scrollIntoView({ block: "center" }); el0.focus({ preventScroll: true }); } catch (e) {} }
      return;
    }
    /* 듣는 중에 「✓ 말 끝 · 정리하기」를 누르면 받아쓴 말로 바로 정리로 넘어간다 (취소는 dayMicCancel) */
    if (dayRec0) {
      var r0 = dayRec0;
      r0.__finish = true;
      try { r0.stop(); } catch (e) {}
      setTimeout(function () {
        if (dayRec0 === r0) {
          dayRec0 = null; S.dayListen = false;
          var tx0 = String(S.dayDraft || "").trim();
          if (tx0 && !r0.__sent) { r0.__sent = true; dayMicSay(tx0); }
          else render();
        }
      }, 350);
      return;
    }
    var r = new SR(), base = String(ta.value || "").trim(), heard = "";
    r.lang = "ko-KR"; r.interimResults = true;
    try { r.continuous = true; } catch (e) {}
    r.onresult = function (e) {
      var t = Array.prototype.map.call(e.results, function (x) { return x[0].transcript; }).join(" ");
      heard = String(t || "").trim();
      var el = document.getElementById("day-input"); S.dayDraft = (base ? base + " " : "") + t; if (el) { el.value = S.dayDraft; grow(el); }
    };
    /* 말이 끝나 멈추거나 「✓ 말 끝 · 정리하기」를 누르면 바로 검토로 — 명시적 취소 · 오류 · 빈말이면 하지 않음 */
    r.onend = function () {
      var mine = dayRec0 === r;
      if (mine) { dayRec0 = null; S.dayListen = false; }
      var full = String(S.dayDraft || "").trim();
      if (mine && !r.__stop && !r.__err && !r.__sent && (heard || (r.__finish && full))) {
        r.__sent = true;
        dayMicSay(full);
      } else render();
    };
    r.onerror = function (e) {
      if (e && e.error === "aborted" && (r.__stop || r.__finish)) return;
      r.__err = true; if (dayRec0 !== r) return;
      dayRec0 = null; S.dayListen = false;
      S.dayMsg = { t: "받아쓰기가 멈췄어요" + (e && e.error === "not-allowed" ? " — 마이크 권한을 허락해 주세요" : e && e.error === "no-speech" ? " — 목소리가 들리지 않았어요. 다시 눌러 말해 주세요" : "") + " · 키보드 🎤 받아쓰기도 돼요", err: true };
      render();
    };
    try { window.dispatchEvent(new CustomEvent("brainy-device-dict-start")); } catch (e) {}   /* GPT 녹음이 켜져 있으면 끈다(녹음은 승인 기다림으로 · 보내지 않음) — 동시에 켜지지 않게 */
    dayRec0 = r; S.dayListen = true; S.dayMsg = null; render();
    try { r.start(); } catch (e) { dayRec0 = null; S.dayListen = false; S.dayMsg = { t: "마이크를 시작하지 못했어요 — 다시 누르거나 키보드 🎤 받아쓰기를 써 주세요", err: true }; render(); }
  }
  function dayMicCancel() {
    if (!dayRec0) return;
    dayRec0.__stop = true;
    try { dayRec0.stop(); } catch (e) {}
    dayRec0 = null; S.dayListen = false;
    S.dayMsg = { t: "음성 입력을 취소했어요 — 글은 입력 칸에 남아 있어요" };
    render();
  }
  if (typeof window.addEventListener === "function") {
    window.addEventListener("brainy-dict-start", function () { if (dayRec0) dayMicCancel(); });   /* 🎙 GPT 받아쓰기를 누르면 듣던 기기 받아쓰기는 끈다(글은 칸에 남음) */
    /* 준비 상태가 오면(키 확인) · 이 칸 녹음이 시작/끝나면 단추 글자(🎙 말하기 ↔ ■ 녹음 끝)를 다시 그린다 */
    window.addEventListener("brainy-dict-status", function () { if (S.tab === "today") render(); });
    window.addEventListener("brainy-dict-state", function (e) { if (e && e.detail && e.detail.target === "day-input" && S.tab === "today") render(); });
  }
  /* 위 「🎤 오늘 할 일 말하기」 — 어느 칸에서든 ✍ 기록 칸으로 바꾼 뒤 바로 듣기. GPT 받아쓰기가 켜져 있으면 그것(녹음 → 비용 승인 → 칸에 넣기만 · 자동 정리 없음),
     녹음 중에 다시 누르면 녹음 끝만. 기기 받아쓰기가 듣는 중이거나 GPT 가 준비 전이면 예전처럼 기기 받아쓰기(듣는 중이면 그 자리에서 끝내기) */
  function dayQuickMic() {
    if (!(S.tab === "today" && tdCur() === "today" && tdPane() === "day")) tdPaneGo("day", null, { noFocus: true });   /* pushState — 주소 바뀜 알림(hashchange)이 없어 바로 녹음해도 취소되지 않는다 */
    if (!dayRec0 && dayGptOn()) { BRAINY_DICT.begin("day-input"); return; }
    dayMicGo();
  }
  function dayMicSay(txt) {
    var P = S.dayPlan;
    if (!txt) { render(); return; }
    if (P && (P.status === "wait" || P.status === "applying" || (P !== S.dayRev && dayPlanTouched(P)))) {   /* 고치던 검토는 그대로 — 받아쓴 글은 입력 칸에 */
      S.dayMsg = { t: "검토 중인 계획이 있어 자동으로 정리하지 않았어요 — 받아쓴 글은 입력 칸에 있어요. 「새로 정리」를 누르면 정리해요" }; render(); return;
    }
    daySay(txt);
  }
  function dayAct(act, t) {
    if (!/^day/.test(act || "")) return false;
    var id = t.getAttribute("data-id"), k = t.getAttribute("data-k");
    if (/^dayp-/.test(act)) { dayPlanAct(act, t); return true; }
    if (/^daypk/.test(act)) { dayPkAct(act, t); return true; }
    if (/^daymo-/.test(act)) { moPkAct(act, t); return true; }
    if (act === "dayfin-add" || act === "dayfin-start") { dayFinAdd([t.getAttribute("data-k")], act === "dayfin-start"); return true; }
    if (act === "dayfin-all") { dayFinAdd(dayFinal().map(function (it) { return it.key; }), false); return true; }
    if (act === "dayfin-out") { dayFinOut(t.getAttribute("data-k")); return true; }
    if (act === "daytk") { dayAddTask(k, t.hasAttribute("data-pick")); return true; }
    if (/^dayt3/.test(act)) { dayT3Act(act, t); return true; }
    if (act === "dayredo") { dayRedo(); return true; }
    if (act === "daysay") { var el = document.getElementById("day-input"); daySay(el ? el.value : S.dayDraft); return true; }
    if (act === "dayinput") { var input = document.getElementById("day-input"); if (!input) { tdPaneGo("day", null); return true; } if (input) { input.focus({ preventScroll: true }); input.scrollIntoView({block:"center"}); } return true; }
    if (act === "daymic") { dayMicGo(); return true; }
    if (act === "daymic-cancel") { dayMicCancel(); return true; }
    if (act === "dayquickmic") { dayQuickMic(); return true; }
    if (act === "daysort") { try { localStorage.setItem("brainy-daysort", t.getAttribute("data-v") === "mine" ? "mine" : "prio"); } catch (e) {} render(); return true; }
    if (act === "dayaddpr") { var g0 = t.getAttribute("data-v"); S.dayAddPr = S.dayAddPr === g0 ? "" : g0; var ai = document.getElementById("day-add"); if (ai) S.dayAddDraft = ai.value; render(); return true; }
    if (act === "dayaddone") { dayAddOne(); return true; }
    if (act === "dayprjpr") { var nm0 = S.projOpen || ""; S.dpaF = (S.dpaF && S.dpaF.proj === nm0) ? S.dpaF : { proj: nm0, text: "", pr: "", mis: "" }; var g1 = t.getAttribute("data-v"); S.dpaF.pr = S.dpaF.pr === g1 ? "" : g1; var pi = document.getElementById("day-prj"); if (pi) S.dpaF.text = pi.value; render(); return true; }
    if (act === "dayprjadd") { dayProjAdd(t.getAttribute("data-name") || S.projOpen || ""); return true; }
    if (act === "dayundo") { var u = S.dayUndo; if (!u) return true;
      if (!S.dayRev && (u.items || []).some(function (x) { return x.src === "말" && x.state === "todo" && !x.startedAt; })) S.dayRevQuiet = true;   /* 바꾼 걸 되돌리면 원래 목록을 보이고 제안은 요약으로 */
      dayWrite(function (next) { next.items = JSON.parse(JSON.stringify(u.items || [])); next.cur = u.cur || ""; next.carried = !!u.carried; }, { msg: { t: "되돌렸어요" } }); S.dayUndo = null; return true; }
    if (act === "daymore") { S.dayMore = S.dayMore || {}; S.dayMore[id] = !S.dayMore[id]; if (!S.dayMore[id] && S.dayEdit === id) S.dayEdit = null; render(); return true; }
    if (act === "dayed") { S.dayEdit = id; S.dayEdDraft = null; S.dayEdF = null; render(); var ei = document.getElementById("day-ed-" + id); if (ei) { ei.focus(); ei.select(); } return true; }
    if (act === "dayedno") { S.dayEdit = null; S.dayEdDraft = null; S.dayEdF = null; render(); return true; }
    if (act === "dayedsave") { dayEdSave(id); return true; }
    if (act === "dayadd") { dayAddRec(k, false); return true; }
    if (act === "daypick") { if (dayAddRec(k, true) && S.tab === "today" && tdPane() === "pick") tdPaneGo("run"); return true; }   /* ▶ 바로 시작 — 시작한 일이 맨 위인 ▶ 진행 칸으로 */
    if (act === "daydetail") {
      var tk = taskByName(k);
      if (!tk) { S.dayMsg = { t: "이 일이 목록에서 바뀌었어요. 모든 태스크에서 다시 찾아 주세요.", err: true }; render(); return true; }
      /* 접힌 프로젝트와 상태 칸까지 열어야 미소속·다음 일도 실제로 보인다. */
      S.tkFilter = { st: stLive(tk) === "done" ? "all" : "open", pr: "all" };
      tkReveal(tk);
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
      dayWrite(function (next) { var n = 0; (yd.items || []).forEach(function (x) { if (x.state === "done" || x.decisionPending || DAYP.best(x.text, next.items, function (y) { return y.text; }, 0.82)) return; var c = JSON.parse(JSON.stringify(x)); c.id = "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); c.state = "todo"; c.src = "어제"; c.at = dayIso(); delete c.startedAt; delete c.doneAt; next.items.push(c); n++; }); next.carried = true; S.dayMsg = { t: "어제 남은 " + n + "개를 오늘 끝에 넣었어요", undo: true }; }, { undo: true });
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
      else if (act === "daydel") { L.splice(i, 1); if (next.cur === x.id) next.cur = ""; if (x.src === "아침") dayOutPut(next, x.task ? "t:" + x.task : "f:" + DAYP.norm(x.text)); }   /* 아침 확정 줄을 빼면 「아침에 확정한 일」에 다시 권하지 않는다(되돌리기로 함께 풀림) */
      else if (act === "daynext") {
        var Hn = dayHeldMap(), P = dayOrdered(L.filter(function (y) { return dayPend(y) && !Hn[y.id]; })), j = P.indexOf(x), nx = P[j + 1] || P.filter(function (y) { return y !== x; })[0];   /* 보이는 차례(중요도 순이면 그 차례) 그대로 다음 */
        if (!nx) { S.dayMsg = { t: "다음 할 일이 없어요 — 추천에서 넣거나 말로 더해 주세요" }; return false; }
        if (x.state === "doing") x.state = "todo"; next.cur = nx.id;
      }
      else if (act === "dayup" || act === "daydown") {
        var Hu = dayHeldMap(), P2 = L.filter(function (y) { return dayPend(y) && !Hu[y.id]; }), j2 = P2.indexOf(x), y = P2[j2 + (act === "dayup" ? -1 : 1)]; if (!y) return false;
        var iy = L.indexOf(y); L[i] = y; L[iy] = x;
      }
    }, { undo: act === "daydel" || act === "daydone" || act === "daylater", msg: label ? { t: label + ": " + tx0, undo: act === "daydel" || act === "daydone" || act === "daylater" } : null });
    if (act === "daydel" && S.dayMore) delete S.dayMore[id];
    return true;
  }
  /* ✏ 고치기 — 시간 · 길이 · 방법 · 이름만. 이은 태스크(task)는 그대로 두고 이름으로 다시 잇지 않는다 */
  function dayEdSave(id) {
    var F = S.dayEdF || {}, g = function (f, n) { var el = document.getElementById("day-e" + f + "-" + id); return String(el ? el.value : F[f] != null ? F[f] : "").replace(/\s+/g, " ").trim().slice(0, n); };
    var text = g("d", 120), part = g("p", 200), how = g("h", 200), when = g("w", 60), e3 = document.getElementById("day-e3-" + id);
    var epr = document.getElementById("day-epr-" + id), emi = document.getElementById("day-emi-" + id), epri = document.getElementById("day-epri-" + id);
    if (!text) { S.dayMsg = { t: "제목은 비울 수 없어요 — 오늘에서 빼려면 「오늘에서 빼기」를 눌러 주세요", err: true }; render(); return; }
    var T = DAYP.pickTime(" " + when + " ", {}), sl = (T.s.match(new RegExp(DAYP.SLOTS.join("|"))) || [])[0] || "";
    if (when && !T.time && !T.dur && !sl) { S.dayMsg = { t: "시간을 못 읽었어요 — 예: 4시 30분 · 1시간 · 저녁 (비우면 시간 없음)", err: true }; render(); return; }
    var ok = dayWrite(function (next) {
      var x = dayById(next, id); if (!x) return false;
      var moved = (x.time || "") !== T.time || (x.slot || "") !== (T.time ? "" : sl);
      x.text = text; x.how = how; if (part) x.part = part; else delete x.part;
      x.time = T.time; x.slot = T.time ? "" : sl; x.dur = +T.dur || 0; if (e3) x.t3 = !!e3.checked;
      if (!x.task && epr) {
        var np = String(epr.value || "").trim(), nm = emi ? String(emi.value || "").trim() : "";
        if (np) { x.proj = np; if (nm) x.mission = nm; else delete x.mission; x.kind = "project"; }
        else { delete x.proj; delete x.mission; x.kind = "daily"; }
      }
      if (!x.task && epri) { if (DAY_PR[epri.value] != null) x.pr = epri.value; else delete x.pr; }
      if (moved) { var L = next.items; L.splice(L.indexOf(x), 1); L.splice(dayInsertAt(L, x), 0, x); }
    }, { undo: true, msg: { t: "고쳤어요: " + text, undo: true } });
    if (ok) { S.dayEdit = null; S.dayEdDraft = null; S.dayEdF = null; render(); }
  }
  /* 주소 #today/day — 이 칸으로 내려가 입력에 초점 (들어올 때 한 번 · 공통 위치 복원(ANAV)은 이번만 멈춤 — 탭 바꿈의 맨 위 올리기보다 뒤에) */
  function dayStopRestore() {
    if (!window.ANAV) return;
    /* 주소에서 직접 요청한 위치가 지난번 스크롤 위치보다 먼저다. */
    var old = window.BRAINY_OWN_RESTORE;
    window.BRAINY_OWN_RESTORE = true;
    try { window.ANAV.restore(); } finally { window.BRAINY_OWN_RESTORE = old; }
  }
  function dayHashJump() {   /* 주소 #today/day 로 들어올 때 칸 맞춤 · 초점은 tdHashJump(home-today.js)가 맡는다 — 여기선 다시 들어올 때 예전 말 정리를 다시 펼칠 표시만 */
    if (S.tab !== "today") S.dayRevSeen = false;
  }

  /* ---------- 📅 프로젝트에서 오늘로 고르기 (#work/p/<이름>, 2026-12-18 동욱 「태스크를 여기서도 선별해서 오늘거로 넣을 수 있도록」) ----------
     프로젝트 상세 태스크 칸 맨 위 「오늘 할 일 고르기」 → 진행 · 다음 태스크를 하나 · 여럿 골라(다시 누르면 풀림) 개수를 보고 「n개 오늘에 담기」 한 번.
     저장은 dayWrite 한 곳(day/<오늘>), 줄은 dayNew — 고른 task key 그대로(src "프로젝트"), 이름으로 다시 맞추지 않는다. 태스크 · 계획 검토 · 오늘에 이미 있는 줄은 손대지 않는다.
     보류 · 끝 · 이미 오늘에 있는 일은 고를 수 없다(안 열린 광고 과는 담을 수 있다 — 계획만, 「앞 과 먼저」 안내). 담기 직전에 다시 확인(다른 기기에서 넣음 · 상태 바뀜 · 다른 프로젝트 · 날짜 바뀜).
     S.dpk = { proj, sel{key}, busy, err } · S.dpkMsg = { proj, t, err, undo } — 이 창에만(저장 안 함) */
  function dayPkIn() {   /* 오늘에 이미 있는 태스크 → 그 줄(정리 전 말 줄은 빼고 — 추천 · 넣기와 같은 셈) */
    var H = dayHeldMap(), m = {};
    dayItems().forEach(function (x) { if (x.task && !H[x.id] && (!m[x.task] || m[x.task].state === "done")) m[x.task] = x; });
    return m;
  }
  var DPK_IN = { doing: "오늘 하는 중", todo: "오늘에 있음", later: "오늘 미룸", done: "오늘 끝냄" };
  function dayPkWhy(t, inM) {   /* 고를 수 없는 이유 — 없으면 "" */
    var st = stLive(t), x = inM[t.key];
    if (x) return DPK_IN[x.state] || "오늘에 있음";
    if (st === "done") return "끝";
    if (st === "wait") return "기다림";
    if (st === "hold") return "보류";
    return "";   /* 안 열린 광고 과도 직접 고르면 계획으로는 담는다(잠금 해제 · 과 실행 아님) — 줄에 「앞 과 먼저」 안내만 */
  }
  function dayPkBulk(arr, inM) {   /* 미션 일괄선택 대상 — 고를 수 있고(보류 · 끝 · 이미 오늘 아님) 앞 과 먼저도 아닌 것만. 그 밖은 수동 개별 선택 그대로 */
    return arr.filter(function (t) { var s = stLive(t); return (s === "doing" || s === "todo") && !dayPkWhy(t, inM) && !adBlock(t); });
  }
  /* 단계별 보기에서 연 고르기(K.ol)는 그 화면 옆 거르기(olOk — 중요도 · 상태 · 분류 · L3)에 맞는 일만 보이고 고른다(2026-12-20 검수: A 로 거른 채 「모두」가 C 까지 고름).
     「거르기 밖도 보기」(K.all)로 넓힐 수 있다. 프로젝트 상세(#work/p)에서 연 고르기는 거르기가 없어 그대로 */
  function dayPkFOn(K) { return !!(K && K.ol && !K.all); }
  function dayPkShown(K, list) { return dayPkFOn(K) ? list.filter(function (t) { return olOk(t, olF()); }) : list; }
  function dayPkMis(id) {   /* 지금 화면 기준 그 묶음(미션 · L3 의 프로젝트 › 미션)의 줄들 — 누르는 순간 다시 계산(그사이 바뀐 것 반영) */
    var K = S.dpk, out = [];
    dayPkGroups(K, dayPkCand(dayPkShown(K, dayPkList(dayPkScope(K))))).forEach(function (g) { if (g.id === id) out = g.tasks; });
    return out;
  }
  /* 고르는 범위(2026-12-20 단계별 보기) — 프로젝트(옛 그대로 · 열쇠 = 이름) · 미션 · L3. 열쇠는 S.dpk.proj 에 — 한 번에 한 칸만 열린다 */
  function dpkKey(sc) { return sc.kind === "m" ? "\u241Fm\u241F" + sc.p + "\u241F" + sc.m : sc.kind === "l3" ? "\u241Fl3\u241F" + sc.l3 : sc.p; }
  function dayPkScope(K) { return (K && K.sc) || { kind: "p", p: K ? K.proj : "" }; }
  function dayPkIs(sc, t) {   /* 이 태스크가 그 범위 안인가 — 보관 프로젝트는 L3 범위에서 뺀다(단계별 보기와 같은 셈) */
    if (sc.kind === "m") return t.group === sc.p && misSlot(t) === sc.m;   /* 보관 미션 칸은 ARCH_M + 이름 · 「미션 없이」(빈 값)는 보관 미션 태스크를 빼고 */
    if (sc.kind === "l3") return !archOf(t.group) && l3SlotG(t.group) === sc.l3;
    return t.group === sc.p;
  }
  function dayPkList(sc) { if (typeof sc === "string") sc = { kind: "p", p: sc }; return tasksAll().filter(function (t) { return dayPkIs(sc, t); }); }
  function dayPkCand(list) { return list.filter(function (t) { var s = stLive(t); return s === "doing" || s === "todo"; }); }
  /* 고르기 칸의 묶음 [{ id, head, tasks }] — 프로젝트: 미션별 · 미션: 한 묶음 · L3: 프로젝트(› 미션)별, 단계별 보기 차례 그대로. 미션 없는 프로젝트는 묶음 하나 */
  function dayPkGroups(K, cand) {
    var sc = dayPkScope(K);
    var byMis = function (p, ts, pre) {
      var ms = missionsOf(p), out = [];
      if (!ms.length) return ts.length ? [{ id: p + "\u241F", head: pre ? pre : "", tasks: misOrder(ts) }] : [];
      var G = MISSION.group(ms, ts), A = archSplit(p, G.none);
      G.groups.concat(A.groups.map(function (g) { return { name: ARCH_M + g.name, am: g.name, tasks: g.tasks }; }), A.none.length ? [{ name: "", tasks: A.none, none: true }] : []).forEach(function (g) {
        if (!g.tasks.length) return;
        out.push({ id: p + "\u241F" + g.name, head: (pre ? pre + " › " : "") + (g.none ? "📎 " + NO_MIS : g.am ? "🗄 보관한 미션 · " + g.am : "🎯 " + g.name), tasks: misOrder(g.tasks) });
      });
      return out;
    };
    if (sc.kind === "m") return cand.length ? [{ id: sc.p + "\u241F" + sc.m, head: "", tasks: misOrder(cand) }] : [];
    if (sc.kind === "p") return byMis(sc.p, cand, "");
    var by = {}, order = [];
    cand.forEach(function (t) { if (!by[t.group]) { by[t.group] = []; } by[t.group].push(t); });
    projTree().forEach(function (x) { if (by[x.p.name]) order.push(x.p.name); });
    Object.keys(by).forEach(function (n) { if (order.indexOf(n) < 0) order.push(n); });
    var gs = [];
    order.forEach(function (n) { gs = gs.concat(byMis(n, by[n], (isSoloG(n) ? "📌 " : isRealProj(n) ? "📁 " : "🗂 ") + grpLabel(n))); });
    return gs;
  }
  function dayPkBar(name, list) {   /* 접혀 있어도 보이는 입구 — 고르기 단추 + 오늘에 담긴 수 · 오늘 보기 */
    var inM = dayPkIn(), n = list.filter(function (t) { return inM[t.key]; }).length, w = S.db && !S.readOnly;
    var M = S.dpkMsg && S.dpkMsg.proj === name ? S.dpkMsg : null, h = "";
    h += '<div class="dpk-bar"><button type="button" class="btn primary dpk-go" data-act="daypkopen" data-key="' + esc(name) + '" data-v="' + esc(name) + '" aria-expanded="false"' + (w ? "" : " disabled") + ">📅 오늘 할 일 고르기</button>" +
      '<a class="btn quiet dpk-see" href="#today/run">' + (n ? "오늘에 담긴 것 " + n + " · " : "") + "오늘 보기 →</a></div>";
    if (M) h += '<p class="dq-msg dpk-msg' + (M.err ? " err" : "") + '" role="status">' + esc(M.t) + (M.undo && S.dayUndo === M.undo ? ' <button type="button" class="btn quiet" data-act="daypkundo">되돌리기</button>' : "") + (!M.err ? ' <a href="#today/run">오늘 보기 →</a>' : "") + "</p>";
    return h;
  }
  function dayPkHtml(K) {
    var sc = dayPkScope(K), list0 = dayPkList(sc), list = dayPkShown(K, list0), inM = dayPkIn(), w = S.db && !S.readOnly;
    var fOn = dayPkFOn(K), outN = K.ol ? dayPkCand(list0).filter(function (t) { return !olOk(t, olF()); }).length : 0, fd = K.ol ? olFDesc(olF(), l3Cur()).join(" · ") : "";
    if (fOn) list = list0.filter(function (t) { return olOk(t, olF(), "st"); });   /* 보류 · 끝 수도 같은 거르기로(상태 칸만 빼고) — 고를 후보는 아래 cand 에서 다시 거름 */
    var cand = dayPkCand(list).filter(function (t) { return !fOn || olOk(t, olF()); }).sort(function (a, b) { return (stLive(a) === "doing" ? 0 : 1) - (stLive(b) === "doing" ? 0 : 1) || tSort(a, b); });
    var free = cand.filter(function (t) { return !dayPkWhy(t, inM); });
    if (!K.busy) Object.keys(K.sel).forEach(function (k) { if (!free.some(function (t) { return t.key === k; })) delete K.sel[k]; });   /* 그사이 담겼거나 보류 · 끝이 된 것은 고른 것에서 뺀다 — 담는 중(저장 전 미리 그린 값)엔 건드리지 않음 */
    var nSel = Object.keys(K.sel).length, held = list.filter(function (t) { return stLive(t) === "hold"; }).length, done = list.filter(function (t) { return stLive(t) === "done"; }).length;
    var where = sc.kind === "p" ? "" : K.lbl || (sc.kind === "m" ? sc.m || NO_MIS : sc.l3);
    var h = '<div class="dpk" id="dpk" role="group" aria-label="' + esc((where ? where + " — " : "") + "오늘에 담을 태스크 고르기") + '"><div class="dpk-h"><b>📅 오늘 할 일 고르기' + (where ? " · " + esc(where) : "") + '</b><span class="small muted">진행 · 다음 중에서 누르면 골라지고, 다시 누르면 풀려요</span></div>';
    var wideBtn = function (on, tx) { return ' <button type="button" class="linkish" data-act="daypkwide" data-v="' + (on ? "on" : "off") + '"' + (K.busy ? " disabled" : "") + ">" + tx + "</button>"; };
    if (fOn && outN) h += '<p class="small muted dpk-flt" role="status">' + (cand.length ? "거르기(" + esc(fd) + ")에 맞는 일만 보여요 · 밖의 진행 · 다음 " + outN + "개는 숨김" : "지금 거르기(" + esc(fd) + ")에 맞는 진행 · 다음 태스크가 없어요 · 밖에 " + outN + "개") + wideBtn(true, "거르기 밖도 보기") + "</p>";
    else if (K.ol && K.all && outN) h += '<p class="small muted dpk-flt" role="status">거르기(' + esc(fd) + ") 밖의 일 " + outN + "개도 보여요" + wideBtn(false, "거르기에 맞는 것만") + "</p>";
    if (!cand.length) h += fOn && outN ? "" : '<p class="small muted dpk-empty">고를 수 있는 진행 · 다음 태스크가 없어요.</p>';
    else {
      h += '<div class="row dpk-all"><button type="button" class="btn quiet" data-act="daypkall" data-v="on"' + (free.length && nSel < free.length && !K.busy ? "" : " disabled") + ">고를 수 있는 것 모두 (" + free.length + ")</button><button type=\"button\" class=\"btn quiet\" data-act=\"daypkall\" data-v=\"off\"" + (nSel && !K.busy ? "" : " disabled") + ">고른 것 풀기</button></div>";
      var one = function (t) {
        var why = dayPkWhy(t, inM), on = !!K.sel[t.key], st = stLive(t), p = prioOf(t), nx = dayStep(t);
        return '<li><button type="button" class="dpk-i' + (why ? " dpk-no" : "") + '" data-act="daypksel" data-k="' + esc(t.key) + '" aria-pressed="' + on + '"' + (why || K.busy ? " disabled" : "") + ">" +
          '<span class="dpk-ck" aria-hidden="true">' + (why ? "✓" : on ? "✓" : "") + "</span>" +
          '<span class="dpk-tx"><b>' + esc(noT(t.title)) + '</b><span class="dpk-m small">' + '<span class="pill' + (st === "doing" ? " accent" : "") + '">' + (st === "doing" ? "진행" : "다음") + "</span>" + (p ? '<span class="pq-k pq-' + p + (prioManual(t) ? "" : " auto") + '">' + p + "</span>" : "") + dueChip(t) +
          (dayAdCode(t) ? '<span class="pill">광고 ' + esc(dayAdCode(t)) + "</span>" : "") + (why ? '<span class="pill good dpk-in">' + esc(why) + "</span>" : "") + (!why && adBlock(t) ? '<span class="pill warn">앞 과 먼저</span>' : "") + (why ? "" : dayTaskAct(t) ? "" : nx ? '<span class="muted">▶ ' + esc(clip(nx, 60)) + "</span>" : "") + "</span>" + (why ? "" : daySetLine(t)) + "</span></button></li>";
      };
      var gs = dayPkGroups(K, cand);
      if (gs.length === 1 && !gs[0].head) h += '<ul class="dpk-list">' + gs[0].tasks.map(one).join("") + "</ul>";
      else gs.forEach(function (g) {
        var gw = sc.kind === "l3" ? "이 묶음" : "이 미션";   /* 묶음별 — 단계별 보기 차례 그대로, 고를 것이 있는 묶음만. 미션 없는 일은 그 프로젝트 맨 뒤 */
        var arr = g.tasks, nf = arr.filter(function (t) { return !dayPkWhy(t, inM); }).length, ns = arr.filter(function (t) { return K.sel[t.key]; }).length;
        var bk = dayPkBulk(arr, inM), allOn = bk.length && bk.every(function (t) { return K.sel[t.key]; }), mn = g.head.replace(/^\S+ /, "");
        h += '<div class="dpk-m-h"><b>' + esc(g.head) + '</b><span class="small muted">' + (ns ? ns + "개 고름 · " : "") + (nf > bk.length ? "지금 가능 " + bk.length + "개 · 앞 과 먼저 " + (nf - bk.length) + "개" : "지금 가능 " + nf + "개") + "</span>" +
          (bk.length > 1 ? '<button type="button" class="btn quiet dpk-mis" data-act="daypkmis" data-v="' + esc(g.id) + '" aria-label="' + esc(mn) + (allOn ? " 고른 것 풀기" : " 고를 수 있는 " + bk.length + "개 고르기") + '"' + (K.busy ? " disabled" : "") + ">" + (allOn ? gw + " 풀기" : gw + " 고르기 (" + bk.length + ")") + "</button>" : "") + "</div>" +
          '<ul class="dpk-list">' + arr.map(one).join("") + "</ul>";
      });
    }
    if (held || done) h += '<p class="small muted dpk-skip">' + [held ? "보류 " + held : "", done ? "끝 " + done : ""].filter(Boolean).join(" · ") + "개는 고를 수 없어요 — 보류는 작업실에서 다시 열어요</p>";
    if (K.err) h += '<p class="dq-msg err" role="alert">' + esc(K.err) + "</p>";
    else if (S.db && !S.dayReady) h += '<p class="small muted">오늘 하루를 서버에서 읽는 중 — 읽은 뒤에 담을 수 있어요</p>';
    h += '<div class="dpk-foot"><span class="dpk-n" role="status" aria-live="polite">' + (nSel ? "<b>" + nSel + "개</b> · 연결된 일은 담으면 T3 시작" : "아직 안 골랐어요") + "</span>" +
      '<button type="button" class="btn quiet" data-act="daypkno"' + (K.busy ? " disabled" : "") + ">취소</button>" +
      '<button type="button" class="btn primary" data-act="daypkgo"' + (nSel && w && S.dayReady && !K.busy ? "" : " disabled") + ">" + (K.busy ? "담는 중…" : nSel ? nSel + "개 오늘에 담기" : "오늘에 담기") + "</button></div></div>";
    return h;
  }
  function dayPkSection(name, list) {
    if (S.dpk && S.dpk.proj !== name) S.dpk = null;   /* 다른 프로젝트로 오면 고르던 것은 버림 */
    return S.dpk ? dayPkHtml(S.dpk) : dayPkBar(name, list);
  }
  function dayPkGo() {
    var K = S.dpk; if (!K || K.busy) return;
    if (ymd(new Date()) !== TODAY) { K.err = "날짜가 바뀌었어요 — 새로 고침한 뒤 다시 골라 주세요 (어제 날짜로 담지 않았어요)"; render(); return; }
    var name = K.proj, sc = dayPkScope(K), inM = dayPkIn(), bad = 0, picks = [];
    Object.keys(K.sel).forEach(function (k) {
      var t = tasksAll().filter(function (x) { return x.key === k; })[0], s = t && stLive(t);
      if (!t || !dayPkIs(sc, t) || (s !== "doing" && s !== "todo") || dayPkWhy(t, inM) || (dayPkFOn(K) && !olOk(t, olF()))) { bad++; return; }
      picks.push(t);
    });
    if (!picks.length) { K.sel = {}; K.err = "고른 일이 그사이 바뀌어 담을 게 없어요 — 다시 골라 주세요"; render(); return; }
    var sel0 = JSON.parse(JSON.stringify(K.sel));   /* 실패하면 고른 것을 그대로 되살린다 */
    K.busy = true; K.err = "";
    var added = 0, dup = 0;
    var ok = dayWrite(function (next) {
      var Ha = dayHeldMap(); added = 0; dup = 0;
      picks.forEach(function (t) {
        if (next.items.some(function (x) { return x.task === t.key && !Ha[x.id]; })) { dup++; return; }   /* 다른 기기 · 두 번 누름 — 한 번만 */
        next.items.push(dayActStamp(dayNew({ text: noT(t.title) }, t, sc.kind === "p" ? "프로젝트" : sc.kind === "m" ? "미션" : "L3"), dayTaskAct(t))); added++;
      });
      if (!added) return false;
    }, { undo: true, ok: function () {
      var skip = bad + dup;
      S.dpk = null;
      S.dpkMsg = { proj: name, t: "오늘에 " + added + "개 담았어요" + (skip ? " · " + skip + "개는 이미 오늘에 있거나 바뀌어 뺐어요" : ""), undo: S.dayUndo };
    }, fail: function () { if (S.dpk === K) { K.busy = false; K.sel = sel0; K.err = "저장하지 못해 아무것도 담지 않았어요 — 고른 것은 그대로예요. 다시 눌러 주세요"; } } });
    if (!ok) {
      K.busy = false; K.sel = sel0;
      if (!added && dayReadyOk()) { S.dpk = null; S.dpkMsg = { proj: name, t: "고른 일은 이미 모두 오늘에 있어요" }; }
      else K.err = (S.dayMsg && S.dayMsg.t) || "담지 못했어요";
      render();
    }
  }
  function dayPkFocusOpen(key) {   /* 닫은 뒤 초점은 그 칸을 연 단추로 */
    var g = null; document.querySelectorAll('[data-act="daypkopen"]').forEach(function (b) { if (!g && b.getAttribute("data-key") === key) g = b; });
    g = g || document.querySelector('[data-act="daypkopen"]'); if (g) try { g.focus({ preventScroll: true }); } catch (e) {}
  }
  function dayReadyOk() { return !!(S.db && !S.readOnly && S.dayReady); }
  function dayPkAct(act, t) {
    if (act === "daypkopen") {
      var sk = t.getAttribute("data-sc"), pv = t.getAttribute("data-v") || "", nsc = !sk || sk === "p" ? { kind: "p", p: pv } : sk === "m" ? { kind: "m", p: pv, m: t.getAttribute("data-m") || "" } : { kind: "l3", l3: t.getAttribute("data-l3") || "" };
      var nk = dpkKey(nsc);
      if (sk && S.dpk && S.dpk.proj === nk) { if (!S.dpk.busy) S.dpk = null; render(); dayPkFocusOpen(nk); return true; }   /* 단계별 보기 — 같은 단추를 다시 누르면 닫기 */
      S.dpk = { proj: nk, sc: nsc.kind === "p" ? null : nsc, lbl: t.getAttribute("data-lbl") || "", sel: {}, busy: false, err: "", ol: !!sk }; S.dpkMsg = null;   /* ol — 단계별 보기에서 엶(옆 거르기를 따름) */
      render(); var f = document.querySelector("#dpk .dpk-i:not([disabled])") || document.querySelector('#dpk [data-act="daypkno"]'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {} var b = document.getElementById("dpk"); if (b) b.scrollIntoView({ block: "nearest" }); return true; }
    var K = S.dpk;
    if (act === "daypkundo") { S.dpkMsg = null; S.tkDayMsg = null; if (S.dayUndo) dayAct("dayundo", t); else render(); return true; }
    if (!K) { render(); return true; }
    if (act === "daypksel") { if (K.busy || t.disabled) return true; var k = t.getAttribute("data-k"); if (K.sel[k]) delete K.sel[k]; else K.sel[k] = true; K.err = ""; render(); var b2 = document.querySelector('#dpk [data-act="daypksel"][data-k="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"]'); if (b2) try { b2.focus({ preventScroll: true }); } catch (e) {} return true; }
    if (act === "daypkmis") {   /* 한 미션만 — 다른 미션 선택은 그대로. 고르기 ↔ 풀기 한 단추(눌러도 자리 · 포커스 그대로) */
      if (K.busy) return true;
      var mv = t.getAttribute("data-v"), arr = dayPkMis(mv), bk = dayPkBulk(arr, dayPkIn()), allOn = bk.length && bk.every(function (x) { return K.sel[x.key]; });
      if (allOn) arr.forEach(function (x) { delete K.sel[x.key]; }); else bk.forEach(function (x) { K.sel[x.key] = true; });
      K.err = ""; render();
      var b3 = document.querySelector('#dpk [data-act="daypkmis"][data-v="' + (window.CSS && CSS.escape ? CSS.escape(mv) : mv.replace(/"/g, '\\"')) + '"]'); if (b3) try { b3.focus({ preventScroll: true }); } catch (e) {} return true;
    }
    if (act === "daypkwide") { if (K.busy) return true; K.all = t.getAttribute("data-v") === "on"; K.err = ""; render(); var bw = document.querySelector('#dpk [data-act="daypkwide"]') || document.querySelector("#dpk .dpk-i:not([disabled])"); if (bw) try { bw.focus({ preventScroll: true }); } catch (e) {} return true; }
    if (act === "daypkall") { if (K.busy) return true; var inM = dayPkIn(); K.sel = {}; if (t.getAttribute("data-v") === "on") dayPkShown(K, dayPkList(dayPkScope(K))).forEach(function (x) { var s = stLive(x); if ((s === "doing" || s === "todo") && !dayPkWhy(x, inM)) K.sel[x.key] = true; }); K.err = ""; render(); return true; }
    if (act === "daypkno") { if (K.busy) return true; var ok0 = K.proj; S.dpk = null; render(); dayPkFocusOpen(ok0); return true; }
    if (act === "daypkgo") { dayPkGo(); return true; }
    return false;
  }

  /* ---------- 📅 어디서든 한 개 「오늘에 담기」 — 프로젝트 · 모든 태스크 · 오늘 A·B · 추천에서 뺀 일 · 단독 주소(#work/tasks/<이름>) 같은 단추 하나 ----------
     진행 · 다음만(보류 · 끝은 단추 없음 · 안 열린 광고 과는 담을 수 있음 — 계획만). 이미 오늘에 있으면 「📅 오늘」 → 오늘 보기. 저장은 dayWrite(day/<오늘>), 줄은 dayNew(task key 그대로, src "고름").
     태스크 자체는 바꾸지 않는다. 같은 태스크는 한 번만(다른 기기 · 두 번 누름은 저장 직전 다시 확인). S.tkDayMsg = { k, t, err, undo } — 그 줄 아래 한 줄 */
  function dayWhere(t) { if (!t) return ""; var m = missionOf(t); return (tgWhere(t)) + (m ? " › " + m : ""); }
  function dayTkBtn(t, o) {
    o = o || {}; if (!t) return "";
    var st = stLive(t), x = dayPkIn()[t.key], nm = noT(t.title);
    if (x) return o.big ? '<p class="small tkday-in"><span class="pill good">📅 ' + esc(DPK_IN[x.state] || "오늘에 있음") + '</span> <a href="#today/run">오늘 보기 →</a></p>'
      : '<a class="tkday on" href="#today/run" aria-label="' + esc(nm) + " " + esc(DPK_IN[x.state] || "오늘에 있음") + ' · 오늘 보기">📅 오늘</a>';
    if (st === "done" || st === "hold" || st === "wait") return "";   /* 안 열린 광고 과는 담을 수 있음 — 계획만, 「앞 과 먼저」 안내 */
    var w = S.db && !S.readOnly, busy = !!(S.dayAdding && S.dayAdding[t.key]), lk = adBlock(t);
    return (o.big && lk ? '<p class="small muted tkday-lk"><span class="pill warn">앞 과 먼저</span> 담으면 오늘 계획에만 올라가요 — 과는 앞 과를 끝내야 열려요</p>' : "") + '<button type="button" class="' + (o.big ? "btn tkday-big" : "tkday") + '" data-act="daytk" ' + (o.pick && !lk ? 'data-pick ' : '') + 'data-k="' + esc(t.key) + '" aria-label="' + esc(nm) + (o.pick && !lk ? ' 담고 T3 시작' : ' 오늘에 담기') + '"' + (w && !busy ? "" : " disabled") + ">" + (busy ? "담는 중…" : o.pick && !lk ? "담고 T3 시작" : o.big ? "📅 오늘에 담기" : "담기") + "</button>";
  }
  function dayTkMsg(t) {
    var M = S.tkDayMsg; if (!M || !t || M.k !== t.key) return "";
    return '<p class="dq-msg tkday-msg' + (M.err ? " err" : "") + '" role="status">' + esc(M.t) + (M.undo && S.dayUndo === M.undo ? ' <button type="button" class="btn quiet" data-act="daypkundo">되돌리기</button>' : "") + (!M.err ? ' <a href="#today/run">오늘 보기 →</a>' : "") + "</p>";
  }
  function dayAddTask(k, pick) {
    var t = k ? tasksAll().filter(function (x) { return x.key === k; })[0] : null;   /* 열쇠 그대로 — 이름 비슷한 것으로 바꾸지 않는다 */
    S.dayAdding = S.dayAdding || {};
    if (!t) { S.tkDayMsg = { k: k, t: "이 태스크가 목록에서 바뀌었어요 — 다시 찾아 주세요", err: true }; render(); return; }
    if (S.dayAdding[k]) return;
    var st = stLive(t), nm = noT(t.title);
    if (st === "wait") { S.tkDayMsg = { k: k, t: "재개 조건을 기다리고 있어요" }; render(); return; }
    if (st === "done" || st === "hold") { S.tkDayMsg = { k: k, t: (st === "done" ? "끝난 일" : "보류 중인 일") + "이라 오늘에 담지 않았어요", err: true }; render(); return; }
    if (ymd(new Date()) !== TODAY) { S.tkDayMsg = { k: k, t: "날짜가 바뀌었어요 — 새로 고침한 뒤 다시 눌러 주세요 (어제 날짜로 담지 않았어요)", err: true }; render(); return; }
    if (dayPkIn()[k]) { S.tkDayMsg = { k: k, t: "이미 오늘에 있어요" }; render(); return; }
    var dup = false; S.dayAdding[k] = true;
    var ok = dayWrite(function (next) {
      var Ha = dayHeldMap();
      if (next.items.some(function (x) { return x.task === k && !Ha[x.id]; })) { dup = true; return false; }
      next.items.push(dayActStamp(dayNew({ text: nm, pick: pick }, t, "고름"), dayTaskAct(t)));
    }, { undo: true, msg: { t: "넣음: " + nm, undo: true },
      ok: function () { delete S.dayAdding[k]; S.tkDayMsg = { k: k, t: (pick ? "담았어요 · 맥에서 T3 시작 대기 · " : "오늘에 담았어요: ") + nm + (adBlock(t) ? " (앞 과 먼저 — 계획만)" : ""), undo: S.dayUndo }; },
      fail: function () { delete S.dayAdding[k]; S.tkDayMsg = { k: k, t: "저장하지 못해 담지 않았어요 — 다시 눌러 주세요", err: true }; } });
    if (!ok) { delete S.dayAdding[k]; S.tkDayMsg = dup ? { k: k, t: "이미 오늘에 있어요" } : { k: k, t: (S.dayMsg && S.dayMsg.t) || "담지 못했어요", err: true }; render(); }
  }
  /* #work/tasks/<이름> — 작업실 등에서 그 태스크 하나를 바로. 들어오기만으로는 저장하지 않는다(단추를 눌러야 담김) */
  function dayOneCard(name, t) {
    var h = '<section class="card tkone" id="tk-one" aria-label="고른 태스크">';
    if (!t) return h + '<p class="small muted">' + (S.projLoaded && S.main ? "이 이름의 태스크를 못 찾았어요: 「" + esc(noT(name)) + "」 — 아래 모든 태스크에서 찾아 주세요." : "태스크를 불러오는 중이에요…") + "</p></section>";
    var st = stLive(t), nx = st !== "done" ? dayStep(t) : "";
    h += '<p class="small muted">' + esc(dayWhere(t) || "프로젝트 밖") + '</p><p class="stept">' + esc(noT(t.title)) + '</p><p class="tk-bits"><span class="tk-st st-' + st + '">' + ST_KO[st] + "</span>" + dueChip(t) + (nx ? '<span class="small muted">▶ ' + esc(clip(nx, 80)) + "</span>" : "") + "</p>";
    h += taskGoals(t);   /* 직접 주소로 연 첫 카드에도 목적을 표시한다. */
    var b = dayTkBtn(t, { big: true });
    if (!b) b = '<p class="small muted">' + (st === "done" ? "끝난 일이라 오늘에 담지 않아요." : "보류 중이라 오늘에 담지 않아요 — 작업실에서 다시 열어요.") + "</p>";
    h += '<div class="row tkone-acts">' + b + (t.proj ? '<a class="btn quiet" href="#work/p/' + esc(encodeURIComponent(t.group)) + '">프로젝트에서 보기</a>' : "") + "</div>" + dayTkMsg(t);
    return h + "</section>";
  }
  function dayOneJump() {
    setTimeout(function () {
      if (!/^#work\/tasks\/./.test(location.hash)) return;
      dayStopRestore();
      var c = document.getElementById("tk-one"); if (!c) return; c.scrollIntoView({ block: "start" });
      var b = c.querySelector('[data-act="daytk"], a, button'); if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
    }, 60);
  }

  /* ---------- ☀️ 아침 제안에서 바로 오늘로 (#today/morning 아침 제안 카드, 2026-12-20 동욱 「여기서 바로 태스크 바로선택하게도해」) ----------
     제안 줄마다 고르기 칸(누르면 ✓ · 다시 누르면 풀림) → 하나 · 여럿 골라 「선택 n개 오늘에 담기」 한 번 → 오늘 실행 ▶ 진행(day/<오늘>)에 들어감 · 「진행 보기 →」.
     「오늘 안 들어간 것」 접기 안에서도 태스크와 이어진 줄은 같이 고른다(이어진 태스크가 없는 줄은 글만).
     · 「응 — 이대로 진행」(아침 제안 전체 승인 · 맥에 보냄)과 따로다 — 고르기만으로는 아무것도 저장하지 않고, 담기는 맥 · 볼트 · 데일리 노트에 아무것도 안 보낸다.
     · 줄 → 태스크는 오늘 추천(dayRecs)과 같은 셈: taskByName(task || what) — 열쇠가 똑같을 때만. 비슷한 이름으로 잇지 않는다.
       task 가 적혔는데 목록에 없으면 못 고름(글로만 담으면 관계가 끊김). task 가 없는 제안 줄은 글 그대로 새 일.
     · 못 고름: 이미 오늘에 있음(📅 · 진행 보기) · 끝(볼트 · 아침 live 완료) · 보류 · 태스크 목록에 없음. 안 열린 광고 과는 담되 「앞 과 먼저」(다른 오늘에 담기와 같게).
     · 저장은 dayWrite 한 곳 · 줄은 dayNew(task key 그대로, src 「아침」) — 제안의 시간(HH:MM · HH:MM~HH:MM 꼴만) · 길이를 그대로, 넣을 자리는 dayInsertAt(시간 순 · 없으면 끝),
       제안 글이 태스크 이름과 다르면 「오늘 할 부분」으로. 이미 있는 오늘 줄 · 순서 · 시간 · 태스크 자체는 손대지 않는다.
       담기 직전 다시 확인(날짜 · 다른 기기에서 먼저 넣음 · 상태 바뀜 · 두 번 누름), 실패면 아무것도 안 담고 고른 것 남김, 되돌리기 한 번.
     S.moPk = { sel{key}, busy, err } · S.moPkMsg = { t, err, undo, h } — 이 창에만(저장 안 함) */
  /* ---------- ☀️ 아침 전체 승인(응 — 이대로 진행 · moyes)으로 확정한 일 → 업무진행 (2026-12-27 Codex 검수 ②)
     맥 경로(볼트 morning-plan 2-1): 승인하면 데일리 노트 「오늘의 계획」 + morning/main {status 「올림」, final:[{what, task, time, …}]} 만 쓴다 — day/<날짜> 는 안 쓴다.
     그래서 홈이 final 중 아직 오늘 할 일에 없는 줄을 업무진행 목록 위에 보이고, 누를 때만 담는다(읽기 · 그리기만으로는 아무것도 안 바꾼다).
     보이는 조건: 오늘 날짜 아침 문서 · 「올림」(미확정 · 다른 날짜는 안 보임) · 오늘 하루를 서버에서 읽은 뒤(중복 판단이 맞게).
     빼는 줄: 이미 오늘에 있음(하는 중 · 미룸 · 끝 포함) · 끝 · 보류 · 태스크 목록에 없음(moPkOne 과 같은 셈) · 오늘 직접 뺀 줄(day.out — 오늘에서 빼기 · 「안 함」).
     담기는 moPkGo 와 같은 줄 모양(dayNew src 「아침」 · 시간 · 길이 · 오늘 할 부분 · 행동) · 담기 직전 다시 확인 · 되돌리기 한 번 */
  function dayOutPut(next, k) { if (!k || k === "f:") return; next.out = (next.out || []).filter(function (y) { return y !== k; }); next.out.push(k); if (next.out.length > 200) next.out = next.out.slice(-200); }
  function dayFinal() {
    var M = dayMoRows(), d = dayOf();
    if (!M.mo || !M.up || !Array.isArray(M.mo.final) || !M.mo.final.length || !S.dayReady || !d) return [];
    var inM = dayPkIn(), inT = moPkInText(), out = {}, seen = {}, L = [];
    (d.out || []).forEach(function (k) { out[k] = 1; });
    M.mo.final.forEach(function (r) { var it = moPkOne(r, "row", inM, inT); if (!it.key || it.why || out[it.key] || seen[it.key]) return; seen[it.key] = 1; L.push(it); });
    return L;
  }
  function dayFinBox(w) {
    var L = dayFinal(); if (!L.length) return "";
    var h = '<section class="dq-fin" id="day-final" aria-labelledby="dqf-h"><div class="progress-row"><h3 id="dqf-h">☀️ 아침에 확정한 일 · 연결된 일은 담으면 T3 시작 <span class="pill accent">' + L.length + '</span></h3>' +
      (L.length > 1 ? '<button type="button" class="btn primary" data-act="dayfin-all"' + (w ? "" : " disabled") + ">모두 담기</button>" : "") + "</div>" +
      '<p class="small muted">「응 — 이대로 진행」으로 확정했지만 아직 오늘 할 일에 없는 것 — 누를 때만 담겨요</p><ul class="dq-fin-l">';
    h += L.map(function (it) {
      var t = it.t, meta = (it.tm ? '<span class="dq-tm num">' + esc(it.tm) + "</span>" : "") + (t ? '<span class="muted">' + esc(dayWhere(t) || "프로젝트 밖") + "</span>" + (adBlock(t) ? '<span class="pill warn">앞 과 먼저</span>' : "") : it.proj ? '<span class="pill">📁 ' + esc(it.proj) + (it.mission ? " › 🎯 " + esc(it.mission) : "") + "</span>" : '<span class="muted">새 일</span>');
      return '<li class="dq-fin-r" data-k="' + esc(it.key) + '"><span class="dq-fin-t"><b>' + esc(it.text) + '</b><span class="small dq-fin-m">' + meta + "</span></span>" +
        '<span class="row dq-fin-b"><button type="button" class="btn" data-act="dayfin-add" data-k="' + esc(it.key) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(it.text) + ' 오늘에 담기">＋ 담기</button>' +
        '<button type="button" class="btn" data-act="dayfin-start" data-k="' + esc(it.key) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(it.text) + ' 담고 바로 시작">▶ 시작</button>' +
        '<button type="button" class="btn quiet" data-act="dayfin-out" data-k="' + esc(it.key) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(it.text) + ' 오늘은 안 함">안 함</button></span></li>';
    }).join("");
    return h + "</ul></section>";
  }
  function dayFinAdd(keys, start) {
    if (ymd(new Date()) !== TODAY) { S.dayMsg = { t: "날짜가 바뀌었어요 — 새로 고침한 뒤 다시 눌러 주세요 (어제 날짜로 담지 않았어요)", err: true }; render(); return; }
    var by = {}; dayFinal().forEach(function (it) { by[it.key] = it; });
    var picks = keys.map(function (k) { return by[k]; }).filter(Boolean), added = 0, first = null, nm = "";
    if (!picks.length) { S.dayMsg = { t: "그사이 바뀌어 담을 게 없어요 — 이미 오늘에 있거나 끝났어요" }; render(); return; }
    dayWrite(function (next) {
      var Ha = dayHeldMap(), out = next.out || []; added = 0; first = null;
      picks.forEach(function (it) {
        var nk = DAYP.norm(it.text);
        if (out.indexOf(it.key) >= 0 || next.items.some(function (x) { return !Ha[x.id] && (it.t ? x.task === it.t.key : !x.task && DAYP.norm(x.text) === nk); })) return;   /* 다른 기기에서 먼저 · 두 번 누름 — 한 번만 */
        var c = { text: it.t ? noT(it.t.title) : it.text, time: it.time, dur: it.dur };
        if (!it.t && it.proj) { c.proj = it.proj; c.mission = it.mission || ""; }
        var x = dayNew(c, it.t || null, "아침");
        if (it.t && DAYP.norm(it.text) !== DAYP.norm(it.t.title)) x.part = clip(it.text, 200);
        dayActStamp(x, it.act);
        next.items.splice(dayInsertAt(next.items, x), 0, x); added++; if (!first) first = x;
      });
      if (!added) return false;
      if (start && first) dayStartIn(next, first);
      nm = noT(first.text);
    }, { undo: true, msg: { t: (start ? "시작: " + nm : added > 1 ? "아침 확정 " + added + "개 담았어요" : "담았어요: " + nm), undo: true } }) || (render(), false);
  }
  function dayFinOut(k) {
    dayWrite(function (next) { if ((next.out || []).indexOf(k) >= 0) return false; dayOutPut(next, k); }, { undo: true, msg: { t: "오늘은 안 함 — 아침 확정 목록에서 뺐어요 (데일리 노트는 그대로)", undo: true } });
  }
  function moPkTime(s) {   /* 「09:00」 · 「9:30~11:00」만 시간으로 — 「3시」 같은 말은 오후로 바꿔 읽을 수 있어 시간 칸에 넣지 않는다 */
    var m = String(s || "").match(/^\s*(\d{1,2}):(\d{2})(?:\s*[~～–-]\s*(\d{1,2}):(\d{2}))?/);
    if (!m || +m[1] > 23 || +m[2] > 59) return { time: "", dur: 0 };
    var a = +m[1] * 60 + +m[2], b = m[3] != null && +m[3] < 24 && +m[4] < 60 ? +m[3] * 60 + +m[4] : 0;
    return { time: pad(+m[1]) + ":" + m[2], dur: b > a ? b - a : 0 };
  }
  /* 열린 목록에서 빠진 일도 아침의 완료·보류 표시를 유지한다. */
  function moPkLiveState(name) {
    var lv = liveOf(), x = lv && lv.tasks && lv.tasks[tkey(name)];
    return x && x.status === "완료" ? "끝" : x && x.status === "보류" ? "보류" : "";
  }
  function moPkInText() {   /* 오늘 줄 중 태스크 없는 것 — 글(norm) → 그 줄. 정리 전 말 줄은 빼고(다른 담기와 같은 셈) */
    var H = dayHeldMap(), m = {};
    dayItems().forEach(function (x) { if (!x.task && !H[x.id]) { var k = DAYP.norm(x.text); if (k && (!m[k] || m[k].state === "done")) m[k] = x; } });
    return m;
  }
  function moPkOne(r, src, inM, inT) {
    r = r || {};
    var tx = noT(String(r.what || "").trim()), tn = String(r.task || "").trim(), t = taskByName(tn || tx), tm = moPkTime(r.time);
    var it = { key: "", src: src, text: tx || (t ? noT(t.title) : ""), t: t, time: tm.time, dur: tm.dur, tm: String(r.time || "").trim(), why: "", inX: null, sk: sayKey(r.task || r.what) };
    var ex = dayMoEx(r, t);   /* 새 칸(선택) — 프로젝트 › 미션 · 행동 · 근거. 비면 그 태스크의 결산 근거 */
    it.proj = ex.project; it.mission = ex.mission; it.act = dayActOf(ex, t ? daySetOf(t) : null, t);
    var liveState = moPkLiveState(tn || tx);
    if (t) {
      it.key = "t:" + t.key;
      var x = inM[t.key], st = stLive(t);
      if (x) { it.why = DPK_IN[x.state] || "오늘에 있음"; it.inX = x; }
      else if (st === "done" || liveState === "끝") it.why = "끝";
      else if (st === "wait") it.why = "기다림";
      else if (st === "hold" || liveState === "보류") it.why = "보류";
    } else if (liveState) it.why = liveState;
    else if (tn) { it.why = "태스크 목록에 없음"; }
    else if (src === "row" && DAYP.norm(tx)) {
      it.key = "f:" + DAYP.norm(tx);
      var y = inT[DAYP.norm(tx)]; if (y) { it.why = DPK_IN[y.state] || "오늘에 있음"; it.inX = y; }
    }
    return it;
  }
  /* 오늘 아침 제안의 모든 줄(올린 최종 · 처음 제안 · 안 들어간 것) → 열쇠 → 줄. 담을 때는 누르는 순간 다시 계산(그사이 바뀐 것 반영) */
  function moPkPool() {
    var M = dayMoRows(), mo = M.mo, by = {}, order = [], inM = dayPkIn(), inT = moPkInText();
    if (!mo) return { by: by, order: order };
    var put = function (r, src) { var it = moPkOne(r, src, inM, inT); if (it.key && !by[it.key]) { it.ord = order.length; by[it.key] = it; order.push(it); } };
    (M.rows || []).forEach(function (r) { put(r, "row"); });
    (mo.rows || []).forEach(function (r) { put(r, "row"); });
    (mo.skipped || []).forEach(function (r) { put(r, "skip"); });
    return { by: by, order: order };
  }
  function moPkSt() {
    var K = S.moPk = S.moPk || { sel: {}, busy: false, err: "" };
    if (!K.busy) { var P = moPkPool().by; Object.keys(K.sel).forEach(function (k) { if (!P[k] || P[k].why) delete K.sel[k]; }); }   /* 그사이 담겼거나 끝 · 보류가 된 것은 뺀다 — 담는 중엔 그대로 */
    return K;
  }
  function moPkCan() { return !!(S.db && !S.readOnly); }
  /* 한 줄 — 고를 수 있으면 누르는 칸(44px+), 못 고르면 흐린 줄 + 이유(이미 오늘이면 「진행 보기 →」) */
  function moPkItem(it, K) {
    var on = !!(it.key && K.sel[it.key]), t = it.t, w = moPkCan();
    var meta = (it.was ? '<span class="muted mopk-was">' + esc(it.was) + "</span>" : "") + (it.tm ? '<span class="dq-tm num">' + esc(it.tm) + "</span>" : "") +
      (t ? (!it.why && typeof taskMark === "function" ? taskMark(t.key) : "") + '<span class="muted">' + esc(dayWhere(t) || "프로젝트 밖") + "</span>" + (noT(t.title) !== it.text ? '<span class="muted">태스크 · ' + esc(noT(t.title)) + "</span>" : "") + (!it.why && adBlock(t) ? '<span class="pill warn">앞 과 먼저</span>' : "")
        : it.src === "row" && !it.why ? (it.proj ? '<span class="pill">📁 ' + esc(it.proj) + (it.mission ? " › 🎯 " + esc(it.mission) : "") + '</span><span class="muted">새 일</span>' : '<span class="muted">새 일 · 태스크 연결 없음</span>') : "");
    if (it.act) meta += dayActHtml(it.act);
    if (it.why) meta += '<span class="pill' + (it.inX ? " good" : "") + ' mopk-why">' + (it.inX ? "📅 " : "") + esc(it.why === "끝" ? "완료" : it.why) + "</span>";
    var body = '<span class="dpk-tx"><b>' + esc(it.text) + '</b><span class="dpk-m small">' + meta + "</span></span>";
    if (!it.key || it.why) {   /* 고를 수 없는 줄 — 눌리는 모양이 아님(앱 규칙 27) */
      return '<li class="mopk-r"><div class="dpk-i dpk-no mopk-i" data-mopk-no="' + esc(it.why || "글만") + '"><span class="dpk-ck" aria-hidden="true">' + (it.inX || it.why === "끝" ? "✓" : "–") + "</span>" + body + "</div>" +
        (it.inX ? '<a class="btn quiet mopk-see" href="#today/run">진행 보기 →</a>' : "") + taskCtxFold("mopk:" + it.src + ":" + (it.sk || ""), it.t) + moPkSay(it) + "</li>";
    }
    return '<li class="mopk-r"><button type="button" class="dpk-i mopk-i" data-act="daymo-sel" data-k="' + esc(it.key) + '" aria-pressed="' + on + '"' + (w && !K.busy ? "" : " disabled") + ' aria-label="' + esc(it.text) + (on ? " 고름 · 다시 누르면 풀림" : " 고르기") + '">' +
      '<span class="dpk-ck" aria-hidden="true">' + (on ? "✓" : "") + "</span>" + body + "</button>" + taskCtxFold("mopk:" + it.src + ":" + (it.sk || ""), it.t) + moPkSay(it) + "</li>";
  }
  function moPkSay(it) { return it.sk ? sayBox(it.sk, it.text) : ""; }   /* 줄마다 하고 싶은 말 (home-say.js) */
  /* 아침 제안 줄 목록(brainy-home.html morningProposal 이 부름) — 예전 표(moRowsHtml) 자리 */
  function moPkList(rows) {
    var K = moPkSt(), inM = dayPkIn(), inT = moPkInText();
    return '<ul class="dpk-list mopk-list" aria-label="아침 제안 — 골라서 오늘 진행에 담기">' + (rows || []).filter(Boolean).map(function (r) { return moPkItem(moPkOne(r, "row", inM, inT), K); }).join("") + "</ul>";
  }
  /* 「오늘 안 들어간 것」 — 태스크와 이어진 줄만 고르기, 나머지는 글 · 이유 · 미룬 날 그대로 */
  function moPkSkip(list) {
    var K = moPkSt(), inM = dayPkIn(), inT = moPkInText();
    return '<ul class="dpk-list mopk-list mopk-skip" aria-label="오늘 안 들어간 것 — 이어진 태스크는 골라서 담기">' + (list || []).filter(Boolean).map(function (x) {
      var it = moPkOne(x, "skip", inM, inT);
      it.was = noT([x.why ? String(x.why) : "", x.when ? "미룬 날 " + x.when : ""].filter(Boolean).join(" · "));   /* 안 들어간 이유 · 미룬 날 그대로 */
      return moPkItem(it, K);
    }).join("") + "</ul>";
  }
  /* 담기 막대 — 고른 게 있으면 화면 아래에 붙어 보임(아래 탭 줄 위). 아침 제안 전체 승인(응 — 이대로 진행)과 따로라는 것을 한 줄로 */
  function moPkFoot() {
    var K = moPkSt(), P = moPkPool(), nOk = P.order.filter(function (x) { return !x.why; }).length, nSel = Object.keys(K.sel).length, w = moPkCan();
    var M = S.moPkMsg && S.moPkMsg.h === location.hash ? S.moPkMsg : null;
    if (!nOk && !M && !K.err) return "";
    var h = "";   /* 감싸지 않는다 — 막대가 카드 안에서 붙어 다니려면(sticky) 카드의 바로 아래 칸이어야 한다 */
    if (!M && (nOk || nSel)) h += '<div class="dpk-foot mopk-foot' + (nSel ? " on" : "") + '" role="group" aria-label="고른 아침 제안 오늘에 담기"><span class="dpk-n mopk-n" role="status" aria-live="polite">' +
      (nSel ? "<b>" + nSel + "개</b> · 연결된 일은 담으면 T3 시작" : '<span class="small muted">할 일을 고른 뒤 오늘에 담으세요. 전체 승인은 따로 할 수 있어요.</span>') + "</span>" +
      (nSel ? '<button type="button" class="btn quiet" data-act="daymo-clear"' + (K.busy ? " disabled" : "") + ">풀기</button>" : "") +
      '<button type="button" class="btn primary mopk-go" data-act="daymo-go"' + (nSel && w && S.dayReady && !K.busy ? "" : " disabled") + ">" + (K.busy ? "담는 중…" : "선택 " + nSel + "개 오늘에 담기") + "</button></div>";
    if (K.err) h += '<p class="dq-msg err mopk-msg" role="alert">' + esc(K.err) + "</p>";
    else if (nSel && S.db && !S.dayReady) h += '<p class="small muted mopk-msg">오늘 하루를 서버에서 읽는 중 — 읽은 뒤에 담을 수 있어요</p>';
    if (M) h += '<p class="dq-msg mopk-msg mopk-result' + (M.err ? " err" : "") + '" role="status"><span>' + esc(M.t) + "</span>" + (M.undo && S.dayUndo === M.undo ? ' <button type="button" class="btn quiet" data-act="daymo-undo">되돌리기</button>' : "") + (!M.err ? ' <a class="btn quiet" href="#today/run">진행 보기 →</a>' : "") + "</p>";
    return h;
  }
  function moPkGo() {
    var K = moPkSt(); if (K.busy) return;
    if (ymd(new Date()) !== TODAY) { K.err = "날짜가 바뀌었어요 — 새로 고침한 뒤 다시 골라 주세요 (어제 날짜로 담지 않았어요)"; render(); return; }
    var P = moPkPool(), picks = [], bad = 0;
    Object.keys(K.sel).forEach(function (k) { var it = P.by[k]; if (!it || it.why) { bad++; return; } picks.push(it); });
    picks.sort(function (a, b) { return a.ord - b.ord; });   /* 제안 순서대로 */
    if (!picks.length) { K.sel = {}; K.err = "고른 일이 그사이 바뀌어 담을 게 없어요 — 다시 골라 주세요"; render(); return; }
    var sel0 = JSON.parse(JSON.stringify(K.sel)), added = 0, dup = 0, said = 0, h0 = location.hash, inserted = {};
    K.busy = true; K.err = ""; S.moPkMsg = null;
    var ok = dayWrite(function (next) {
      var Ha = dayHeldMap(); added = 0; dup = 0; said = 0;
      picks.forEach(function (it) {
        var nk = DAYP.norm(it.text);
        if (next.items.some(function (x) { return !Ha[x.id] && (it.t ? x.task === it.t.key : !x.task && DAYP.norm(x.text) === nk); })) { dup++; return; }   /* 다른 기기에서 먼저 · 두 번 누름 — 한 번만 */
        var c = { text: it.t ? noT(it.t.title) : it.text, time: it.time, dur: it.dur };
        if (!it.t && it.proj) { c.proj = it.proj; c.mission = it.mission || ""; }   /* 제안이 준 프로젝트 › 미션(활성 · 그 프로젝트의 미션일 때만 — dayMoEx) */
        var x = dayNew(c, it.t || null, "아침");
        if (it.t && DAYP.norm(it.text) !== DAYP.norm(it.t.title)) x.part = clip(it.text, 200);   /* 제안 글은 「오늘 할 부분」으로 — 태스크 이름 · 관계는 그대로 */
        dayActStamp(x, it.act);   /* 준비 행동은 비어 있을 때만 「오늘 할 부분」 · 직접 행동 · 근거는 따로 칸 */
        if (sayOf(it.sk)) { sayPart(x, it.sk); said++; }
        inserted[x.id] = JSON.parse(JSON.stringify(x));
        next.items.splice(dayInsertAt(next.items, x), 0, x); added++;
      });
      if (!added) return false;
    }, { undo: true, ok: function () {
      var skip = bad + dup;
      S.moPk = { sel: {}, busy: false, err: "" };
      S.moPkMsg = { h: h0, inserted: inserted, t: "오늘 진행에 " + added + "개 담았어요" + (skip ? " · " + skip + "개는 이미 오늘에 있거나 바뀌어 뺐어요" : "") + (said ? " · 적은 말은 「오늘 할 부분」에 넣었어요. 계획 글까지 고치려면 아래에서 보내 주세요" : ""), undo: S.dayUndo };
    }, fail: function () { if (S.moPk === K) { K.busy = false; K.sel = sel0; K.err = "저장하지 못해 아무것도 담지 않았어요 — 고른 것은 그대로예요. 다시 눌러 주세요"; } } });
    if (!ok) {
      K.busy = false; K.sel = sel0;
      if (!added && dayReadyOk() && dup) { S.moPk = { sel: {}, busy: false, err: "" }; S.moPkMsg = { h: h0, t: "고른 일은 이미 모두 오늘에 있어요" }; }
      else K.err = (S.dayMsg && S.dayMsg.t) || "담지 못했어요";
      render();
    }
  }
  function moPkAct(act, t) {
    var K = moPkSt();
    if (act === "daymo-sel") {
      if (K.busy || t.disabled) return true;
      var k = t.getAttribute("data-k"); if (K.sel[k]) delete K.sel[k]; else K.sel[k] = true; K.err = ""; S.moPkMsg = null; render();
      var b = document.querySelector('[data-act="daymo-sel"][data-k="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"]'); if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
      return true;
    }
    if (act === "daymo-clear") { if (!K.busy) { K.sel = {}; K.err = ""; render(); } return true; }
    if (act === "daymo-go") { moPkGo(); return true; }
    if (act === "daymo-undo") {   /* 담기 직전으로 한 번 — 이 칸에 결과를 보이려고 dayundo 와 같은 되돌리기를 여기서(성공 · 실패를 이 칸 알림으로) */
      var u = S.dayUndo, M = S.moPkMsg, h1 = location.hash; if (!u || !M || M.undo !== u) { S.moPkMsg = null; render(); return true; }
      if (ymd(new Date()) !== TODAY) { K.err = "날짜가 바뀌었어요. 새로 고침해 주세요."; render(); return true; }
      S.moPkMsg = null; S.dayUndo = null;
      /* 다른 기기에서 더한 일·수정한 일과 시작한 일은 되돌리지 않는다. */
      var removed = 0;
      var ok = dayWrite(function (next) {
        next.items = next.items.filter(function (x) {
          var saved = M.inserted[x.id];
          if (!saved || next.cur === x.id || Object.keys(Object.assign({}, saved, x)).some(function (k) { return saved[k] !== x[k]; })) return true;
          removed++; return false;
        });
        return removed > 0;
      }, { ok: function () { S.moPkMsg = { h: h1, t: "되돌렸어요 — 담은 일 " + removed + "개를 뺐어요" + (removed < Object.keys(M.inserted).length ? " · 달라진 일은 그대로 뒀어요" : "") }; }, fail: function () { S.moPkMsg = { h: h1, t: "되돌리지 못했어요 — 잠시 뒤 오늘 진행에서 직접 빼 주세요", err: true }; } });
      if (!ok) { S.moPkMsg = { h: h1, t: dayReadyOk() ? "담은 일이 이미 바뀌어 그대로 뒀어요." : (S.dayMsg && S.dayMsg.t) || "되돌리지 못했어요", err: true }; render(); }
      return true;
    }
    return false;
  }
