  function viewToday() {
    var m = S.main, d = NOW;
    var title = (d.getMonth() + 1) + "월 " + d.getDate() + "일 <span class='muted' style='font-weight:500'>" + DOW[d.getDay()] + "</span>";
    var wk = "W" + isoWeek(d);
    var sub = wk + (m ? " · 브리핑 " + md(m.date) + " " + m.generatedAt.slice(11, 16) + " 기준" : "");
    // 「기록하러 가기」는 뺌 (2026-12-05 설계 1차 — 오늘 체크가 바로 아래로 올라와 같은 자리로 가는 단추가 됨)
    var listen = (m && canSpeak) ? '<div class="row"><button class="btn" data-act="brief">' + (S.speaking === "brief" ? "멈추기" : "▶ 브리핑 듣기") + "</button></div>" : "";
    var h = headView(title, sub, listen) + statusNotice();
    /* 순서 (2026-12-05 UI·UX 설계 1차 — 프로젝트/Brainy 홈/UI·UX 설계.md §5·§7): (2026-12-19부터 🔁 오늘 루틴(기본 기록 + 내 루틴) → 🗓 오늘 하루 →) 지금 한 걸음 → 오늘 계획 → 점검·브리핑·오늘 기록(접힘) → 앱 모음(맨 아래 공통) */
    var canCmd = S.db && !S.readOnly && S.mcp && cmdTriggerId();
    var fresh = (S.reports || []).filter(function (r) { return r.status !== "답함" && r.kind !== "morning" && r.date >= ymd(new Date(NOW.getTime() - 3 * 86400000)); });
    var repCmd = function (r) { return lastCmd(function (t) { return t.indexOf("reports/" + r.id + ")") >= 0; }); };
    fresh = fresh.filter(function (r) { var c = repCmd(r); return !(c && c.status === "끝"); });
    var repHtml = fresh.slice(0, 1).map(function (r) {
      var c = repCmd(r);
      if (c && /처리 중|보내는 중/.test(c.status || "")) return '<div class="card brief"><p class="line">' + (REPORT_ICON[r.kind] || "📋") + " " + esc(r.title || "") + ' — 답을 보냈어요</p><p class="small muted">Brainy가 처리하는 중 · 끝나면 이 줄은 사라지고 결과는 기록 탭에 남아요</p></div>';
      return reportCard(r, false);
    }).join("");
    /* 🗓 오늘 하루(home-day.js)가 맨 위 — 오늘 목록을 만든 뒤에는 그 칸의 「지금 할 일」이 지금 한 걸음을 대신한다(같은 자리 두 장 안 띄움).
       완료·미룬 일을 다시 추천하지 않고, 처음 비었을 때만 예전 「지금 한 걸음」 그대로 */
    /* 🔁 오늘 루틴이 맨 위 첫 카드(2026-12-19 동욱 「삶에서 반복적으로 진행해야 될 게 루틴이고 브레이닝홈에서 첫 체크 돼야 되는 일」) — 기존 기록 칸 + 내 루틴, 그다음 🗓 오늘 하루 */
    h += routineSection(m);
    h += daySection();
    h += alertsSection();
    if (!dayItems().length) h += stepCard(m);
    if (!m) return h + morningCard(canCmd, true) + repHtml + emptyMain();
    h += stallLine();   /* 멈춘 프로젝트 한 줄 알림 → #work/tree (2026-12-19) */
    h += todayPrioSection();   /* A · B 태스크 — 지금 한 걸음 바로 아래 (2026-12-18) */

    h += morningCard(canCmd, true);
    var b = m.brainy;
    var rest = repHtml + '<section class="card fcard">' + foldHtml("tdBrief", "🌙 어젯밤 브리핑 · 잘한 것 · 직면할 것", '<div class="md"><p>' + esc(b.line) + '</p><dl class="kv"><dt>오늘 한 걸음</dt><dd>' + esc(b.next) + "</dd><dt>잘한 것</dt><dd>" + esc(b.good) + "</dd><dt>직면할 것</dt><dd>" + esc(b.confront) + "</dd></dl></div>", { flat: true, extra: '<span class="small muted">' + esc(md(m.date)) + "</span>" }) + "</section>";
    h += rest + dayNoteFold();
    return h;
  }

  /* ---------- 지금 한 걸음 (오늘 탭 맨 위 한 장) — 오늘 계획에서 아직 안 끝낸 첫 줄 · 없으면 어젯밤 브리핑의 「오늘 한 걸음」.
     글에 앱 이름(build.py 앱 표)이 있으면 그 앱으로 가는 단추 하나. 「끝냈어요」는 동욱이 정할 것(설계 §8-5)이라 아직 두지 않는다 ---------- */
  /* 2026-12-18 지금 할 한 가지 — 직접 정한 우선순위와 진행 프로젝트가 먼저: 오늘 직접 고른 것(오늘 계획 · 올린 아침 계획)이 먼저,
     그다음 지금 할 한 가지(home-map.js nxHome — A · B › 진행 프로젝트의 다음 일), 근거가 없으면 예전 순서(아직 안 올린 아침 제안 › 어젯밤 브리핑).
     오늘 계획을 다 끝냈으면 「이어서」로 지금 할 한 가지를 보인다 */
  /* 2026-12-18 검수 ①: 오늘 계획 · 아침 제안 줄이 이어진 태스크(줄의 task)가 끝 · 보류 · C · D · 안 열린 광고 과 · 오늘 이미 체크한 일이면 그 줄은 건너뛴다
     (보류 A 가 계획에 남아 할 수 있는 B 보다 먼저 뜨던 것). 상태는 새로 올라온 쪽(stLive). 이어진 태스크가 없는 줄(직접 쓴 일)은 그대로 — 계획 목록 자체는 안 바꾼다 */
  function stepNow(m) {
    var lv = liveOf(), mo = S.morning && S.morning.date === TODAY ? S.morning : null, nx, pd = planDoneMap();
    var live = function (x) { var t = x && x.task ? taskByName(x.task) : null; return !t || !nxSkip(t, pd); };
    if (lv && (lv.plan || []).length) {
      var left = lv.plan.filter(function (x) { return !x.done; }), px = left.filter(live)[0];
      if (px) return { text: px.text, task: px.task, from: "오늘 계획" };
      nx = nxHome();
      if (nx) return { nx: nx, text: nx.it.t.title, from: (left.length ? "오늘 계획 남은 줄은 뒤로 둔 일 · " : "오늘 계획 끝 · 이어서 ") + nx.label };
      return left.length ? { text: "오늘 계획에 남은 일은 지금 뒤로 둔 일이에요 — 보류 · C · D 이거나 아직 안 열린 과", all: true, from: "오늘 계획" } : { text: "오늘 계획을 다 끝냈어요", all: true, from: "오늘 계획" };
    }
    var fin = mo && mo.status === "올림" && mo.final && mo.final.length ? mo.final.filter(live)[0] : null;
    if (fin) return { text: fin.what || "", task: fin.task, from: "아침 제안" };
    nx = nxHome(); if (nx) return { nx: nx, text: nx.it.t.title, from: nx.label };
    var r0 = mo ? (mo.rows || []).filter(live)[0] : null;
    if (r0) return { text: r0.what || "", task: r0.task, from: "아침 제안" };
    return m && m.brainy && m.brainy.next ? { text: m.brainy.next, from: "어젯밤 브리핑" } : null;
  }
  function stepCard(m) {
    var s = stepNow(m); if (!s || !s.text) return "";
    if (s.nx) return nxCard(s);
    var mo = S.morning && S.morning.date === TODAY ? S.morning : null;
    var cut = s.text.indexOf(" — "), title = cut > 0 ? s.text.slice(0, cut) : s.text, more = cut > 0 ? s.text.slice(cut + 3) : "";
    var why = more ? "" : mo && mo.coach ? mo.coach : (m && m.brainy ? m.brainy.line : "");   // 아침 제안의 코치 한 줄은 「오늘 계획」 카드 맨 위에
    var apps = (window.BRAINY_APP && window.BRAINY_APP.apps) || [], app = apps.filter(function (a) { return a.name && s.text.indexOf(a.name) >= 0; })[0];
    /* 줄이 태스크와 이어져 있으면 그 앱의 그 자리(작업실 #t · 강의 실습 #task · 광고 실습 그 과) — 앱 첫 화면이 아니라 (2026-12-18 검수 ① 실제 대상 링크) */
    var tk = s.task && !s.all ? taskByName(s.task) : null, ta = tk && taskApp(tk);
    var h = '<section class="card brief stepnow" aria-label="지금 한 걸음"><p class="small muted">☀️ 지금 한 걸음' + (s.from ? " · " + s.from : "") + '</p><p class="stept">' + esc(noT(title)) + "</p>";
    if (more) h += '<p class="small stepd">' + esc(more) + "</p>";
    if (why && !s.all) h += '<p class="small muted">' + esc(why) + "</p>";
    if (tk) h += '<div class="row">' + goBtn(ta, tk, " primary", "에서 이어서 →") + "</div>";
    else if (app) h += '<div class="row"><a class="btn primary" href="' + esc(app.url) + '">' + esc(app.name) + " 열기 →</a></div>";
    return h + "</section>";
  }

  /* ---------- 오늘 기록 — 볼트 오늘 데일리 노트(0_Calendar/Notes)의 칸(## 제목)을 접기 하나로. 읽기만 한다 — 쓰기는 오늘 체크 칸에서 ---------- */
  function dayNoteFold() {
    var c = S.cal[TODAY], n = c && (c.notes || []).filter(function (x) { return x.kind === "daily"; })[0];
    if (!n || !n.body) return "";
    var parts = [], cur = null;
    String(n.body).split("\n").forEach(function (l) {
      var mh = l.match(/^## (.+)$/);
      if (mh) { cur = { t: mh[1].trim(), b: [] }; parts.push(cur); } else if (cur) cur.b.push(l);
    });
    if (!parts.length) return "";
    var filled = function (p) { return p.b.join("\n").replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*[-*>]\s*$/gm, "").trim().length > 0; };
    var nf = parts.filter(filled).length;
    var body = parts.map(function (p) { return '<div class="dn"><h3>' + esc(p.t) + (filled(p) ? "" : ' <span class="pill">비어 있음</span>') + "</h3>" + (filled(p) ? '<div class="md">' + mdHtml(p.b.join("\n")) + "</div>" : "") + "</div>"; }).join("");
    return '<section class="card fcard">' + foldHtml("tdNote", "📓 오늘 기록 <span class=\"pill\">" + parts.length + "칸 중 " + nf + "칸 씀</span>", '<div class="dnote">' + body + '<p class="small muted">볼트 데일리 노트 그대로 · ' + esc(c.exportedAt ? whenKo(c.exportedAt) + " 기준" : "") + "</p></div>", { flat: true }) + "</section>";
  }

  /* ---------- 🔁 오늘 루틴 (#today-checks · 주소 #today/routine, 2026-12-19 동욱 「삶에서 반복적으로 진행해야 될 게 루틴 · 브레이닝홈에서 첫 체크」) — 오늘 탭 첫 카드.
     위: 기본 기록 칸(checkRows 그대로 — 같은 키 · 같은 쓰기 칸 · 지난 기록은 기록 탭) · 아래: 내 루틴(계산은 src/home-routine.js RTN).
     내 루틴 목록 marks/routines · 그날 체크 checks/<오늘>.routine — 서버에서 한 번 읽은 뒤에만 쓴다(S.rtReady · S.checksLive).
     저장이 실패하면 화면을 되돌리고 알린다. 화면을 연 채 자정을 넘기면 어제 날짜로는 체크하지 않는다(RTN.sameDay). 볼트는 안 바꾼다. ---------- */
  function rtLive() { return RTN.sameDay(TODAY, new Date()); }
  /* 기록 칸 키 → 그 칸(todayList 한 줄) */
  function rtRows(list) { var o = {}; list.forEach(function (x) { o[x.key] = x; }); return o; }
  function routineSection(m) {
    var list = m ? todayList() : [], day = curDay(TODAY), items = day.items || {}, live = rtLive(), w = !!(S.db && !S.readOnly && S.checksLive) && live;   /* 기록 문서를 서버에서 읽기 전엔 기본 기록 · 내 루틴 체크 모두 꺼 둠(덮어쓰기 방지) */
    var rows = rtRows(list), due = S.rtReady && m ? RTN.dueList(S.rt, TODAY).filter(function (r) { return !r.rec || rows[r.rec]; }) : [];   /* 기록 루틴인데 그 기록 칸이 아직 없으면(브리핑 전) 안 보임 */
    var all, dn;
    if (S.rtReady && m) { all = due.length; dn = due.filter(function (r) { return RTN.isDone(r, day.routine, items, day.routineCount, day.routineSlots); }).length; }
    else { all = list.length; dn = list.filter(function (x) { return items[x.key]; }).length; }
    var p = all ? Math.round(dn / all * 100) : 0;
    var h = '<section class="section rt" id="today-checks" aria-labelledby="rt-h"><div class="progress-row"><div><h2 id="rt-h">🔁 오늘 루틴</h2><p class="small muted">오늘 반복할 일 · 체크하면 바로 저장돼요 · 줄 위 글자를 누르면 요일 · 시간 · 상황 · 목표를 고쳐요 · <a class="rt-skip" href="#today/day" data-act="rtskip">오늘 하루로 건너뛰기 ↓</a></p></div><div class="ring" style="--p:' + p + '" role="img" aria-label="오늘 루틴 ' + all + "개 중 " + dn + '개 끝냄"><span>' + dn + "/" + all + "</span></div></div>";
    if (!live) h += '<p class="notice warn" role="alert">날짜가 바뀌었어요 — 이 화면은 ' + esc(md(TODAY)) + ' 기준이라 체크를 막았어요. <button type="button" class="btn" data-act="rtreload">오늘로 새로고침</button></p>';
    if (live && S.db && !S.readOnly && !S.checksLive) h += '<p class="small muted" role="status">오늘 체크 기록을 서버에서 읽는 중이에요 — 읽은 뒤에 체크가 켜져요.</p>';
    if (!m) return h + '<p class="small muted" role="status">기본 기록 칸을 불러오는 중이에요…</p></section>';
    /* 루틴 목록을 못 읽었으면 기록 칸을 예전처럼 다 보여 준다(체크 · 쓰기는 그대로 되게) */
    if (!S.rtReady) return h + '<p class="small muted" role="status">' + (S.rtErr ? "루틴 목록을 읽지 못했어요 — 인터넷을 확인하고 새로고침해 주세요. 그동안 기록 칸은 아래에서 그대로 써요." : "루틴 목록을 서버에서 읽는 중이에요… 그동안 기록 칸은 아래에서 그대로 써요.") + "</p><div class='checks'>" + checkRows(list, day, w, true) + "</div></section>";
    h += rtDueHtml(due, rows, day, w);
    /* 오늘 루틴에 없는 기록 칸(루틴이 아닌 저널 · 식단 같은 것, 오늘 요일이 아닌 · 쉬는 기록 루틴) — 접어서 같은 카드에 */
    var inDue = {}; due.forEach(function (r) { if (r.rec) inDue[r.rec] = 1; });
    var other = list.filter(function (x) { return !inDue[x.key]; });
    if (other.length) h += '<div class="rt-other">' + foldHtml("rtOther", "📝 그 밖의 기록 <span class=\"pill\">" + other.map(function (x) { return esc(x.label); }).join(" · ") + "</span>", "<div class='checks'>" + checkRows(other, day, w, true) + "</div>", { flat: true }) + "</div>";
    return h + rtMine(list, w) + "</section>";
  }
  /* 루틴 한 줄 위 작은 줄 — 시간(들) · 상황(들) · 요일 · 프로젝트 · 운동 앱 연결 */
  function rtMeta(r, w) {
    var known = !r.proj || projMain().some(function (p) { return p.name === r.proj; });
    var ok = w && S.rtReady && !S.rtBusy && !!S.main, on = !!(S.rtEd && S.rtEd.id === r.id && S.rtEd.inline);
    var ts = Array.isArray(r.times) && r.times.length ? r.times : (r.time ? [r.time] : []);
    var ws = Array.isArray(r.whens) && r.whens.length ? r.whens : (r.when ? [r.when] : []);
    var hasSet = !!(ts.length || ws.length || r.what || r.goal || r.poseEx);
    /* 줄 위 한 줄 전체가 단추 — 지금 값(시간 · 상황 · 요일)을 보이고 누르면 그 자리에서 고침. 프로젝트 · 운동 링크는 옆에 따로 */
    return '<div class="rt-meta"><button type="button" class="rt-set" data-act="rtedgo" data-id="' + esc(r.id) + '" aria-expanded="' + on + '" aria-label="' + esc(r.title) + " · " + esc(RTN.daysLabel(r.days)) + (RTN.whenLabel(r) ? " " + esc(RTN.whenLabel(r)) : "") + ' · 시간 · 상황 · 요일 · 할 일 고치기"' + (ok ? "" : " disabled") + ">" +
      (ts.length ? '<span class="rt-time num">⏰ ' + esc(ts.join(" · ")) + "</span>" : "") + (ws.length ? '<span class="rt-cue">📌 ' + esc(ws.join(" · ")) + "</span>" : "") + '<span class="rt-days-l">' + esc(RTN.daysLabel(r.days)) + '</span><span class="rt-set-go">' + (on ? "닫기" : hasSet ? "✏ 고치기" : "⏰ 시간 · 상황 정하기") + "</span></button>" +
      (r.proj ? (known ? '<a class="rt-proj" href="#work/p/' + esc(encodeURIComponent(r.proj)) + '">📁 ' + esc(r.proj) + " →</a>" : '<span class="rt-proj muted" title="프로젝트 목록에 없어요 — 다시 골라 주세요">📁 ' + esc(r.proj) + " (없는 프로젝트)</span>") : "") +
      (r.poseEx ? '<a class="rt-pose" href="../pose/#cam/rt/' + esc(encodeURIComponent(r.id)) + '">🏋️ ' + esc(r.poseEx) + " →</a>" : "") + "</div>";
  }
  /* 고치기 칸 한 벌 — 오늘 루틴 줄 바로 아래(inline) · 루틴 관리 줄 둘 다 같은 칸(한 번에 하나만 열림 → id 겹침 없음) */
  function rtEditPanel(r, ok) {
    var e = S.rtEd, dis = ok ? "" : " disabled", id = esc(r.id);
    return '<div class="rt-edit"><label class="small" for="rt-ed-title">이름</label><input id="rt-ed-title" data-rt="1" type="text" maxlength="60" autocomplete="off" value="' + esc(e.title) + '"' + dis + ">" +
      '<label class="small" for="rt-ed-what">정확히 뭘 할지 (선택)</label><textarea id="rt-ed-what" class="rt-what-in" data-rt="1" rows="2" maxlength="300" placeholder="예: 오메가3 1알 + 비타민D 1알 / 스쿼트 15회씩 천천히"' + dis + ">" + esc(e.what || "") + "</textarea>" +
      rtDayChips(e.days, "rteday", r.id, ok) + rtWhenFields("rt-ed", e.time, e.when, e.proj, ok, { rec: r.rec, goal: e.goal, unit: e.unit, poseEx: e.poseEx, id: r.id, times: e.times || [], whens: e.whens || [] }) + '<div class="row rt-mb"><button type="button" class="btn primary" data-act="rtedsave" data-id="' + id + '"' + dis + '>저장</button><button type="button" class="btn" data-act="rted" data-id="' + id + '">취소</button></div></div>';
  }
  function rtDueHtml(due, rows, day, w) {
    if (!due.length) return '<p class="small muted">' + (S.rt.length ? "오늘 요일에 할 루틴은 없어요." : "아직 루틴이 없어요 — 아래 「루틴 관리」에서 반복할 일을 더해 보세요.") + "</p>";
    var map = day.routine || {}, counts = day.routineCount || {}, slotsMap = day.routineSlots || {};
    return "<div class='checks rt-due'>" + due.map(function (r) {
      var edIn = S.rtEd && S.rtEd.id === r.id && S.rtEd.inline ? rtEditPanel(r, w && S.rtReady && !S.rtBusy && !!S.main) : "";
      var whatHtml = r.what ? '<p class="rt-what">' + esc(r.what) + "</p>" : "";
      if (r.rec) return '<div class="rt-item">' + rtMeta(r, w) + edIn + whatHtml + checkRows([Object.assign({}, rows[r.rec], { label: r.title })], day, w, true) + "</div>";   /* 기록 루틴 = 그 기록 칸 그대로(체크 · 쓰기 칸 · 볼트 반영) */
      var cnt = RTN.countOf(counts, r.id), slots = RTN.slotsOf(r), multiSlot = !(r.goal > 0) && slots.length >= 2, st = multiSlot ? RTN.slotState(r, slotsMap) : null;
      var on = RTN.isDone(r, map, day.items, counts, slotsMap), pend = !!S.rtPend[r.id], dis = w && !pend ? "" : " disabled", id = esc(r.id);
      var badge = pend ? '<span class="pill">저장 중…</span>' : r.goal > 0 ? '<span class="pill num rt-cbadge">' + cnt + "/" + r.goal + esc(r.unit || "회") + "</span>" : multiSlot ? '<span class="pill num rt-cbadge">' + st.doneN + "/" + st.total + "</span>" : cnt > 0 ? '<span class="pill num rt-cbadge">' + cnt + esc(r.unit || "회") + "</span>" : "";
      var bar = r.goal > 0 ? '<div class="rt-bar" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(cnt / r.goal * 100)) + '%"></i></div>'
        : multiSlot ? '<div class="rt-bar" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(st.doneN / st.total * 100)) + '%"></i></div>' : "";
      var slotCtl = multiSlot ? '<div class="rt-slots" role="group" aria-label="' + esc(r.title) + ' 시간대별 체크">' + slots.map(function (s) {
        var sd = !!st.map[s.k];
        return '<button type="button" class="chip rt-sl' + (sd ? " on" : "") + '" data-act="rtslot" data-id="' + id + '" data-slot="' + esc(s.k) + '" aria-pressed="' + sd + '"' + dis + ">" + (sd ? "✓ " : "") + esc(s.label) + "</button>";
      }).join("") + "</div>" : "";
      var cntCtl = "";
      if (r.goal > 0) {
        var isSet = r.unit === "세트", numOpen = S.rtNumId === r.id;
        cntCtl = '<div class="rt-cnt" role="group" aria-label="' + esc(r.title) + ' 카운팅">' +
          '<button type="button" class="btn rt-cb" data-act="rtcnt" data-id="' + id + '" data-d="-1"' + (w && !pend && cnt > 0 ? "" : " disabled") + ' aria-label="1 빼기">−1</button>' +
          '<button type="button" class="btn rt-cb primary" data-act="rtcnt" data-id="' + id + '" data-d="1"' + dis + '>＋1' + (isSet ? "세트" : "") + "</button>" +
          (!isSet && r.goal >= 10 ? '<button type="button" class="btn rt-cb" data-act="rtcnt" data-id="' + id + '" data-d="5"' + dis + '>＋5</button>' : "") +
          (!isSet && r.goal >= 20 ? '<button type="button" class="btn rt-cb" data-act="rtcnt" data-id="' + id + '" data-d="10"' + dis + '>＋10</button>' : "") +
          '<button type="button" class="btn rt-cb" data-act="rtnum" data-id="' + id + '" aria-expanded="' + numOpen + '"' + dis + '>✎ 직접</button>' +
          (r.poseEx ? '<a class="btn rt-cb" href="../pose/#cam/rt/' + esc(encodeURIComponent(r.id)) + '">◉ 카메라</a>' : "") + "</div>" +
          (numOpen ? '<div class="rt-numbox"><input id="rt-num-val" data-rt="1" type="number" inputmode="numeric" min="0" max="9999" placeholder="횟수" value="' + esc(S.rtNumVal) + '"' + dis + '><button type="button" class="btn primary rt-cb" data-act="rtnumadd" data-id="' + id + '"' + dis + '>＋ 더하기</button><button type="button" class="btn rt-cb" data-act="rtnumset" data-id="' + id + '"' + dis + '>이 값으로</button></div>' : "");
      }
      return '<div class="rt-item">' + rtMeta(r, w) + edIn + '<button type="button" class="rt-ck' + (on ? " on" : "") + '" data-act="rtcheck" data-id="' + id + '" aria-pressed="' + on + '"' + dis + '><span class="box">' + CHECK_SVG + '</span><span class="rt-t">' + esc(r.title) + "</span>" + badge + "</button>" + whatHtml + bar + slotCtl + cntCtl + "</div>";
    }).join("") + "</div>";
  }
  function rtMine(list, w) {
    var h = '<div class="rt-mine" id="rt-mine">', off = S.rt.filter(function (r) { return r.paused; });
    if (S.rtMsg) h += '<p class="dq-msg' + (S.rtMsg.err ? " err" : "") + '" role="' + (S.rtMsg.err ? "alert" : "status") + '">' + esc(S.rtMsg.t) + (S.rtMsg.undo && S.rtUndo ? ' <button type="button" class="btn" data-act="rtundo">되돌리기</button>' : "") + "</p>";
    return h + foldHtml("rtEdit", "⚙ 루틴 관리 · 더하기 · 고치기 · 지우기" + (off.length ? ' <span class="pill">쉬는 중 ' + off.length + "</span>" : ""), rtManage(list, w), { flat: true, open: !S.rt.length }) + "</div>";   /* 처음(루틴 0개)엔 더하기 칸을 펼쳐 둠 */
  }
  /* 요일 고르기 — 매일 · 평일 · 주말 한 번에, 요일 칩은 켜고 끄기(빈 배열 = 매일, 하루는 꼭 남김) */
  function rtDayChips(cur, act, id, ok) {
    var d = RTN.cleanDays(cur), s = d.join(","), dis = ok ? "" : " disabled", aid = esc(id || "");
    var pre = [["매일", ""], ["평일", "1,2,3,4,5"], ["주말", "0,6"]].map(function (x) { var on = s === x[1]; return '<button type="button" class="chip' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-act="' + act + '" data-id="' + aid + '" data-days="' + x[1] + '"' + dis + ">" + x[0] + "</button>"; }).join("");
    var dw = [1, 2, 3, 4, 5, 6, 0].map(function (i) { var on = !d.length || d.indexOf(i) >= 0; return '<button type="button" class="chip rt-dw' + (on ? " on" : "") + '" aria-pressed="' + on + '" aria-label="' + RTN.DOW[i] + '요일" data-act="' + act + '" data-id="' + aid + '" data-dw="' + i + '"' + dis + ">" + RTN.DOW[i] + "</button>"; }).join("");
    return '<div class="rt-days" role="group" aria-label="반복 요일">' + pre + '<span class="rt-sep" aria-hidden="true"></span>' + dw + "</div>";
  }
  function rtChipDays(t, cur) {
    var p = t.getAttribute("data-days"); if (p != null) return p ? p.split(",").map(Number) : [];
    var base = RTN.cleanDays(cur), i = +t.getAttribute("data-dw"); if (!base.length) base = [0, 1, 2, 3, 4, 5, 6];
    var k = base.indexOf(i); if (k >= 0) base.splice(k, 1); else base.push(i);
    return base.length ? RTN.cleanDays(base) : null;
  }
  /* 상황(들) · 시간(들) · 프로젝트 · 목표(카운팅) 칸 — 새 루틴(pre "rt-new") · 고치기(pre "rt-ed")가 같은 부품을 쓴다 */
  function rtWhenFields(pre, time, when, proj, ok, opt) {
    var dis = ok ? "" : " disabled", ps = projMain().map(function (p) { return p.name; }), o = opt || {}, isNew = pre === "rt-new", aid = esc(o.id || "");
    var ts = RTN.cleanTimes(o.times || []), ws = RTN.cleanWhens(o.whens || []);
    if (proj && ps.indexOf(proj) < 0) ps.push(proj);   /* 지금 목록에 없는 프로젝트도 고른 값은 남김 */
    var chips = '<div class="rt-cues" role="group" aria-label="언제 할지 빠른 선택 (여러 개 가능)">' + RTN.WHEN_PRESETS.map(function (p) { var on = ws.indexOf(p) >= 0; return '<button type="button" class="chip' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-act="' + (isNew ? "rtnewwhen" : "rtedwhen") + '" data-id="' + aid + '" data-v="' + esc(p) + '"' + dis + ">" + esc(p) + "</button>"; }).join("") + "</div>";
    var picked = (ts.length || ws.length) ? '<div class="rt-picked" aria-label="지정한 시간 · 상황">' +
      ts.map(function (t0) { return '<button type="button" class="chip on" data-act="' + (isNew ? "rtnewtimedel" : "rtedtimedel") + '" data-id="' + aid + '" data-v="' + esc(t0) + '"' + dis + ' aria-label="' + esc(t0) + ' 빼기">⏰ ' + esc(t0) + " ✕</button>"; }).join("") +
      ws.map(function (w0) { return '<button type="button" class="chip on" data-act="' + (isNew ? "rtnewwhendel" : "rtedwhendel") + '" data-id="' + aid + '" data-v="' + esc(w0) + '"' + dis + ' aria-label="' + esc(w0) + ' 빼기">📌 ' + esc(w0) + " ✕</button>"; }).join("") + "</div>" : "";
    var extra = o.rec ? "" : '<label class="small">목표 수 (카운팅)<input type="number" inputmode="numeric" min="0" max="9999" id="' + pre + '-goal" data-rt="1" placeholder="비우면 단순 체크" value="' + (o.goal > 0 ? esc(o.goal) : "") + '"' + dis + '></label><label class="small">단위<input type="text" id="' + pre + '-unit" data-rt="1" maxlength="10" autocomplete="off" placeholder="회 · 세트 · 잔" value="' + esc(o.unit || "") + '"' + dis + '></label><label class="small">운동 앱 연결 (선택)<input type="text" id="' + pre + '-pose" data-rt="1" maxlength="60" autocomplete="off" placeholder="예: 스쿼트, 턱걸이" value="' + esc(o.poseEx || "") + '"' + dis + "></label>";
    return chips + picked + '<div class="rt-when">' +
      '<label class="small rt-slotin">언제 · 상황 직접 추가 (여러 개 가능)<div class="rt-inrow"><input type="text" id="' + pre + '-when" data-rt="1" maxlength="40" autocomplete="off" placeholder="예: 아침 식사 후, 저녁 식사 후" value="' + esc(when || "") + '"' + dis + '><button type="button" class="btn rt-addbtn" data-act="' + (isNew ? "rtnewwhenadd" : "rtedwhenadd") + '" data-id="' + aid + '"' + dis + '>＋ 추가</button></div></label>' +
      '<label class="small rt-slotin">할 시간 추가 (여러 개 가능)<div class="rt-inrow"><input type="time" id="' + pre + '-time" data-rt="1" value="' + esc(time || "") + '"' + dis + '><button type="button" class="btn rt-addbtn" data-act="' + (isNew ? "rtnewtimeadd" : "rtedtimeadd") + '" data-id="' + aid + '"' + dis + '>＋ 추가</button></div></label>' +
      '<label class="small">프로젝트<select id="' + pre + '-proj" data-rt="1"' + dis + '><option value="">프로젝트 없음</option>' + ps.map(function (n) { return '<option value="' + esc(n) + '"' + (n === proj ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("") + "</select></label>" + extra + "</div>";
  }
  function rtManage(list, w) {
    var ok = w && S.rtReady && !S.rtBusy && !!S.main, h = "";
    h += '<div class="rt-add"><label class="small" for="rt-new">새 루틴 · 할 일 · 요일 · 시간 · 상황</label><div class="rt-addrow"><input id="rt-new" data-rt="1" type="text" maxlength="60" autocomplete="off" placeholder="예: 식사 후 영양제 · 스쿼트" value="' + esc(S.rtDraft) + '"' + (ok ? "" : " disabled") + '><button type="button" class="btn primary" data-act="rtadd"' + (ok ? "" : " disabled") + '>＋ 더하기</button></div>' +
      '<textarea id="rt-new-what" class="rt-what-in" data-rt="1" rows="2" maxlength="300" placeholder="정확히 뭘 할지 (선택) — 예: 오메가3 1알 + 비타민D 1알 / 스쿼트 15회씩 천천히"' + (ok ? "" : " disabled") + ">" + esc(S.rtNewWhat) + "</textarea>" +
      rtDayChips(S.rtNewDays, "rtnewday", "", ok) + rtWhenFields("rt-new", S.rtNewTime, S.rtNewWhen, S.rtNewProj, ok, { goal: S.rtNewGoal, unit: S.rtNewUnit, poseEx: S.rtNewPose, times: S.rtNewTimes, whens: S.rtNewWhens }) + "</div>";
    if (!S.main) h += '<p class="small muted">기본 기록 칸을 읽은 뒤에 더할 수 있어요 — 같은 이름을 막으려고요.</p>';
    /* 아직 루틴이 아닌 기록 칸 — 눌러서 루틴으로(지운 기본 기록 루틴도 여기서 다시) */
    var has = {}; S.rt.forEach(function (r) { if (r.rec) has[r.rec] = 1; });
    var free = list.filter(function (x) { return !has[x.key]; });
    if (free.length) h += '<div class="rt-recs"><span class="small muted">기록 칸을 루틴으로</span>' + free.map(function (x) { return '<button type="button" class="chip" data-act="rtaddrec" data-key="' + esc(x.key) + '"' + (ok ? "" : " disabled") + ">＋ " + esc(x.label) + "</button>"; }).join("") + "</div>";
    var on = S.rt.filter(function (r) { return !r.paused; }), off = S.rt.filter(function (r) { return r.paused; });
    if (on.length) h += '<h4 class="rt-h4">켜진 루틴 ' + on.length + "</h4><ul class=\"rt-mng\">" + on.map(function (r) { return rtMngRow(r, ok); }).join("") + "</ul>";
    if (off.length) h += '<h4 class="rt-h4">쉬는 루틴 ' + off.length + "</h4><ul class=\"rt-mng\">" + off.map(function (r) { return rtMngRow(r, ok); }).join("") + "</ul>";
    if (S.rtBusy) h += '<p class="small muted" role="status">저장 중…</p>';
    return h;
  }
  /* 관리 한 줄 — ✏ 고치기(이름 · 할 일 · 요일 · 시간 · 상황 · 프로젝트 · 목표) · 쉬기/다시 켜기 · 🗑 지우기(한 번 더 묻고, 지운 뒤 되돌리기 한 번) */
  function rtMngRow(r, ok) {
    var ed = !!(S.rtEd && S.rtEd.id === r.id && !S.rtEd.inline), del = S.rtDel === r.id, dis = ok ? "" : " disabled", id = esc(r.id);
    var ts = Array.isArray(r.times) && r.times.length ? r.times : (r.time ? [r.time] : []);
    var ws = Array.isArray(r.whens) && r.whens.length ? r.whens : (r.when ? [r.when] : []);
    var h = '<li class="rt-m' + (r.paused ? " off" : "") + '"><div class="rt-mh"><span class="rt-t">' + esc(r.title) + '</span><span class="pill">' + esc(r.paused ? "쉬는 중 · " + md(r.paused) + "부터" : RTN.daysLabel(r.days)) + "</span>" + (ts.length ? '<span class="pill num">⏰ ' + esc(ts.join(" · ")) + "</span>" : "") + (ws.length ? '<span class="pill">📌 ' + esc(ws.join(" · ")) + "</span>" : "") + (r.goal > 0 ? '<span class="pill num">🎯 ' + r.goal + esc(r.unit || "회") + "</span>" : "") + (r.poseEx ? '<span class="pill">🏋️ ' + esc(r.poseEx) + "</span>" : "") + (r.proj ? '<span class="pill">📁 ' + esc(r.proj) + "</span>" : "") + (r.rec ? '<span class="pill">기록 칸</span>' : "") + "</div>" + (r.what && !ed ? '<p class="rt-what-m small muted">' + esc(r.what) + "</p>" : "");
    if (ed) {
      h += rtEditPanel(r, ok);
    } else if (del) {
      h += '<div class="rt-del" role="alert"><p class="small">「' + esc(r.title) + "」 루틴을 지울까요? " + (r.rec ? "기록 칸과 지난 기록은 그대로 남아요(「그 밖의 기록」)." : "지난 체크 기록은 남아요.") + '</p><div class="row rt-mb"><button type="button" class="btn danger" data-act="rtdelyes" data-id="' + id + '"' + dis + '>지우기</button><button type="button" class="btn" data-act="rtdelno" data-id="' + id + '">취소</button></div></div>';
    } else {
      h += '<div class="row rt-mb"><button type="button" class="btn" data-act="rted" data-id="' + id + '" aria-expanded="false"' + dis + ">✏ 고치기</button>" + (r.paused ? '<button type="button" class="btn" data-act="rtresume" data-id="' + id + '"' + dis + ">다시 켜기</button>" : '<button type="button" class="btn" data-act="rtpause" data-id="' + id + '"' + dis + ">쉬기</button>") + '<button type="button" class="btn" data-act="rtdel" data-id="' + id + '"' + dis + ">🗑 지우기</button></div>";
    }
    return h + "</li>";
  }
  /* 목록 저장 — 서버에 닿은 뒤에만 「저장했어요」, 실패면 원래 목록으로 되돌림.
     실패한 값이 받침(shim) 사본으로 다시 와도 보이지 않게 S.rtBad 로 거른다(다음 성공 · 다른 서버 값이 오면 풀림) */
  function rtSave(res, msg, undo) {
    if (res.err) { S.rtMsg = { t: res.err, err: true }; render(); return Promise.resolve(false); }
    if (!rtLive()) { S.rtMsg = { t: "날짜가 바뀌었어요 — 새로고침한 뒤 바꿔 주세요", err: true }; render(); return Promise.resolve(false); }
    if (!S.db || S.readOnly || !S.rtReady || S.rtBusy) return Promise.resolve(false);
    var prev = S.rt, next = res.list;
    S.rt = next; S.rtBusy = true; S.rtMsg = null; render();
    return S.db.doc("marks/routines").set(RTN.toDoc(next)).then(function () {
      S.rtBusy = false; S.rtBad = null; S.rtUndo = undo || null; S.rtMsg = { t: msg, undo: !!undo }; render(); return true;
    }, function (e) {
      S.rtBusy = false; S.rtBad = JSON.stringify(next); S.rt = prev;
      S.rtMsg = { t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결 확인") + ") — 잠시 뒤 다시 해 주세요", err: true }; render(); return false;
    });
  }
  function rtFind(id) { return S.rt.filter(function (r) { return r.id === id; })[0]; }
  /* 그날 체크 — 오늘 문서(checks/<오늘>)의 routine / routineCount 칸만. 실패하면 원래대로(updatedAt 을 올려 늦게 온 실패 사본에 덮이지 않게) */
  function rtCheck(id) {
    var r = rtFind(id);
    if (!rtLive()) { S.rtMsg = { t: "날짜가 바뀌었어요 — 새로고침한 뒤 오늘 루틴을 체크해 주세요", err: true }; render(); return; }
    if (!r || !RTN.isDue(r, TODAY) || !S.rtReady || !S.checksLive || S.rtPend[id]) return;
    if (r.goal > 0) { var cur = RTN.countOf((curDay(TODAY).routineCount || {}), id); rtCount(id, cur >= r.goal ? 0 : r.goal, true); return; }
    if (!r.rec && RTN.slotsOf(r).length >= 2) { rtSlot(id, null); return; }
    var had = (curDay(TODAY).routine || {})[id] || null, at = new Date().toISOString();
    S.rtPend[id] = true; S.rtMsg = null;
    var p = saveDay(function (b) { b.routine = RTN.toggle(b.routine, id, at); }, false, TODAY);
    if (!p) { delete S.rtPend[id]; render(); return; }
    p.then(function () { delete S.rtPend[id]; softRender(); }, function () {
      delete S.rtPend[id];
      var c = S.checks[TODAY];
      if (c) { c.routine = Object.assign({}, c.routine || {}); if (had) c.routine[id] = had; else delete c.routine[id]; c.updatedAt = new Date().toISOString(); }
      S.rtMsg = { t: "「" + r.title + "」 체크를 저장하지 못해 되돌렸어요 — 잠시 뒤 다시 눌러 주세요", err: true }; render();
    });
  }
  /* 여러 시간대/상황 슬롯 개별 체크 또는 전체 토글 (slotKey == null 이면 전체) */
  function rtSlot(id, slotKey) {
    var r = rtFind(id);
    if (!rtLive()) { S.rtMsg = { t: "날짜가 바뀌었어요 — 새로고침한 뒤 오늘 루틴을 체크해 주세요", err: true }; render(); return; }
    if (!r || r.rec || !RTN.isDue(r, TODAY) || !S.rtReady || !S.checksLive || S.rtPend[id]) return;
    var d0 = curDay(TODAY), had = (d0.routine || {})[id] || null, hadS = (d0.routineSlots || {})[id] ? JSON.parse(JSON.stringify(d0.routineSlots[id])) : null, at = new Date().toISOString();
    S.rtPend[id] = true; S.rtMsg = null;
    var p = saveDay(function (b) {
      var res = slotKey ? RTN.toggleSlot(b, r, slotKey, at) : RTN.toggleAllSlots(b, r, at);
      b.routine = res.routine; b.routineSlots = res.routineSlots;
    }, false, TODAY);
    if (!p) { delete S.rtPend[id]; render(); return; }
    p.then(function () { delete S.rtPend[id]; softRender(); }, function () {
      delete S.rtPend[id];
      var c = S.checks[TODAY];
      if (c) {
        c.routine = Object.assign({}, c.routine || {}); if (had) c.routine[id] = had; else delete c.routine[id];
        c.routineSlots = Object.assign({}, c.routineSlots || {}); if (hadS) c.routineSlots[id] = hadS; else delete c.routineSlots[id];
        c.updatedAt = new Date().toISOString();
      }
      S.rtMsg = { t: "「" + r.title + "」 체크를 저장하지 못해 되돌렸어요 — 잠시 뒤 다시 눌러 주세요", err: true }; render();
    });
  }
  function rtCount(id, val, exact) {
    var r = rtFind(id);
    if (!rtLive()) { S.rtMsg = { t: "날짜가 바뀌었어요 — 새로고침한 뒤 오늘 루틴을 기록해 주세요", err: true }; render(); return; }
    if (!r || r.rec || !RTN.isDue(r, TODAY) || !S.rtReady || !S.checksLive || S.rtPend[id]) return;
    var d0 = curDay(TODAY), had = (d0.routine || {})[id] || null, hadC = (d0.routineCount || {})[id], at = new Date().toISOString();
    S.rtPend[id] = true; S.rtMsg = null;
    var p = saveDay(function (b) {
      var res = exact ? RTN.setCount(b, r, val, at) : RTN.addCount(b, r, val, at);
      b.routine = res.routine; b.routineCount = res.routineCount;
    }, false, TODAY);
    if (!p) { delete S.rtPend[id]; render(); return; }
    p.then(function () { delete S.rtPend[id]; softRender(); }, function () {
      delete S.rtPend[id];
      var c = S.checks[TODAY];
      if (c) {
        c.routine = Object.assign({}, c.routine || {}); if (had) c.routine[id] = had; else delete c.routine[id];
        c.routineCount = Object.assign({}, c.routineCount || {}); if (hadC != null) c.routineCount[id] = hadC; else delete c.routineCount[id];
        c.updatedAt = new Date().toISOString();
      }
      S.rtMsg = { t: "「" + r.title + "」 카운트를 저장하지 못해 되돌렸어요 — 잠시 뒤 다시 눌러 주세요", err: true }; render();
    });
  }
  function rtNumApply(id, exact) {
    var el = document.getElementById("rt-num-val"), raw = el ? el.value : S.rtNumVal, n = parseInt(raw, 10);
    if (isNaN(n) || n < 0 || (!exact && n === 0)) { S.rtMsg = { t: "0보다 큰 숫자를 써 주세요", err: true }; render(); return; }
    S.rtNumId = ""; S.rtNumVal = ""; rtCount(id, n, exact);
  }
  /* 쓰는 칸 값 → 상태(다시 그려도 남게). 새 루틴 칸 · 고치기 칸 */
  function rtInput(el) {
    var v = el.value;
    if (el.id === "rt-new") S.rtDraft = v; else if (el.id === "rt-new-what") S.rtNewWhat = v; else if (el.id === "rt-new-time") S.rtNewTime = v; else if (el.id === "rt-new-when") S.rtNewWhen = v; else if (el.id === "rt-new-proj") S.rtNewProj = v;
    else if (el.id === "rt-new-goal") S.rtNewGoal = v; else if (el.id === "rt-new-unit") S.rtNewUnit = v; else if (el.id === "rt-new-pose") S.rtNewPose = v;
    else if (el.id === "rt-num-val") S.rtNumVal = v;
    else if (S.rtEd) {
      if (el.id === "rt-ed-title") S.rtEd.title = v; else if (el.id === "rt-ed-what") S.rtEd.what = v; else if (el.id === "rt-ed-time") S.rtEd.time = v; else if (el.id === "rt-ed-when") S.rtEd.when = v; else if (el.id === "rt-ed-proj") S.rtEd.proj = v;
      else if (el.id === "rt-ed-goal") S.rtEd.goal = v; else if (el.id === "rt-ed-unit") S.rtEd.unit = v; else if (el.id === "rt-ed-pose") S.rtEd.poseEx = v;
    }
  }
  function rtSyncInputs() { ["rt-new", "rt-new-what", "rt-new-time", "rt-new-when", "rt-new-proj", "rt-new-goal", "rt-new-unit", "rt-new-pose", "rt-ed-title", "rt-ed-what", "rt-ed-time", "rt-ed-when", "rt-ed-proj", "rt-ed-goal", "rt-ed-unit", "rt-ed-pose"].forEach(function (k) { var el = document.getElementById(k); if (el) rtInput(el); }); }
  function rtLabels() { return todayList().map(function (x) { return x.label; }); }
  function rtWhenMsg(r) { return [RTN.daysLabel(r.days), RTN.whenLabel(r), r.goal > 0 ? r.goal + (r.unit || "회") : "", r.poseEx ? "🏋️ " + r.poseEx : "", r.proj].filter(Boolean).join(" · "); }
  function rtAdd() {
    if (!S.main) return;
    rtSyncInputs();
    /* 기록 칸 이름을 쓰면(아직 루틴이 아닌 칸) 그 기록 칸을 루틴으로 */
    var k = S.rtDraft.replace(/\s/g, "").toLowerCase(), row = todayList().filter(function (x) { return x.label.replace(/\s/g, "").toLowerCase() === k; })[0];
    var rec = row && !S.rt.some(function (r) { return r.rec === row.key; }) ? row.key : "";
    var res = RTN.add(S.rt, S.rtDraft, S.rtNewDays, new Date(), rtLabels(), { what: S.rtNewWhat, time: S.rtNewTime, times: S.rtNewTimes, when: S.rtNewWhen, whens: S.rtNewWhens, proj: S.rtNewProj, rec: rec, goal: S.rtNewGoal, unit: S.rtNewUnit, poseEx: S.rtNewPose });
    rtSave(res, res.item ? "「" + res.item.title + "」 루틴을 더했어요 · " + rtWhenMsg(res.item) : "").then(function (ok) { if (ok) { S.rtDraft = ""; S.rtNewWhat = ""; S.rtNewDays = []; S.rtNewTime = ""; S.rtNewTimes = []; S.rtNewWhen = ""; S.rtNewWhens = []; S.rtNewProj = ""; S.rtNewGoal = ""; S.rtNewUnit = ""; S.rtNewPose = ""; render(); } });
  }
  function rtAddRec(key) {
    var row = todayList().filter(function (x) { return x.key === key; })[0]; if (!row) return;
    rtSyncInputs();
    var res = RTN.add(S.rt, row.label, S.rtNewDays, new Date(), [], { what: S.rtNewWhat, time: S.rtNewTime, times: S.rtNewTimes, when: S.rtNewWhen, whens: S.rtNewWhens, proj: S.rtNewProj, rec: key });
    rtSave(res, res.item ? "「" + res.item.title + "」 기록 칸을 루틴으로 · " + rtWhenMsg(res.item) : "").then(function (ok) { if (ok) { S.rtNewWhat = ""; S.rtNewDays = []; S.rtNewTime = ""; S.rtNewTimes = []; S.rtNewWhen = ""; S.rtNewWhens = []; S.rtNewProj = ""; render(); } });
  }
  function rtEdSave(id) {
    if (!S.rtEd || S.rtEd.id !== id) return;
    rtSyncInputs();
    var r = rtFind(id), e = S.rtEd, own = r && r.rec ? (todayList().filter(function (x) { return x.key === r.rec; })[0] || {}).label : null;
    var res = RTN.update(S.rt, id, { title: e.title, what: e.what, days: e.days, time: e.time, times: e.times, when: e.when, whens: e.whens, proj: e.proj, goal: e.goal, unit: e.unit, poseEx: e.poseEx }, rtLabels().filter(function (l) { return l !== own; }));   /* 기록 루틴은 제 기록 칸 이름으로 돌아가도 됨 */
    rtSave(res, res.item ? "「" + res.item.title + "」 고쳤어요 · " + rtWhenMsg(res.item) : "").then(function (ok) { if (ok) { S.rtEd = null; render(); } });
  }
  /* 주소 #today/routine — 이 카드로(들어올 때 한 번). 「오늘 하루로 건너뛰기」는 #today/day 로 주소를 바꾸고 그 칸으로 */
  /* ---------- ✅ 확인 · 컨펌 (#today-alerts · 주소 #today/alerts = #today/confirm, 2026-12-19 동욱 「예약 같은 후크와 그걸 컨펌하는 역할을 이 브레이닝 홈에서」
       → 「브레이니 홈에서 결산과 예약 후크등을 전반적으로 확인하고 컴펌하는 칸을 만들도록 해 . 앱이나 t3로 바로가게 하고」).
     한 칸에 셋: 🗳 결산(읽기 + 바로가기 — 여기서 저장 안 함, 정하는 곳은 기록 탭 #notes/led) · ⏰ 예약 작업 · 🪝 후크(✓ 확인 = marks/alerts).
     줄마다 「↗ 앱」(go — ALERTS.safeGo 를 지난 것만) · 「🧵 T3로」(home-t3.js 의 같은 확인 칸 — 열쇠 al:<id> · 결산은 st:ledger).
     재료 sync/alerts(맥 alerts_app.py) · 확인 marks/alerts — 서버에서 한 번 읽은 뒤에만 쓰고(S.alReady) 실패하면 되돌림. 계산은 home-alerts.js ALERTS */
  function alWhen(iso) { return iso ? iso.slice(5, 10).replace("-", "/") + " " + iso.slice(11, 16) : "기록 없음"; }
  function alRow(x, fresh) {
    var ico = x.ok === "실패" ? "⛔" : x.ok === "기다림" ? "✋" : x.ok === "성공" ? "✓" : x.ok === "도는 중" ? "⏳" : "?";
    var ok = S.alReady && !S.alBusy && !!S.db && !S.readOnly, k = "al:" + x.id, open = S.t3Open === k, g = x.go;
    var acts = (g ? '<a class="btn al-btn al-go" href="' + esc(g.href) + '"' + (g.where === "mac" ? ' target="_blank" rel="noopener noreferrer"' : "") + ' aria-label="' + esc(x.title) + " — " + esc(g.name) + ' 열기">↗ ' + esc(g.name) + (g.where === "mac" ? " (맥에서만)" : "") + "</a>" : "") +
      '<button type="button" class="btn al-btn" data-act="t3open" data-k="' + esc(k) + '" aria-expanded="' + open + '" aria-label="' + esc(x.title) + ' T3로 넘기기">🧵 T3로</button>' +
      (fresh && x.last ? '<button type="button" class="btn al-btn" data-act="alsee" data-id="' + esc(x.id) + '"' + (ok ? "" : " disabled") + ' aria-label="' + esc(x.title) + ' 결과 확인">✓ 확인</button>' : "");
    var it = open ? t3ItemByKey(k) : null;
    return '<li class="al-row' + (ALERTS.needs(x) ? " al-bad" : "") + '"><div class="al-main"><b>' + ico + " " + esc(x.title) + '</b><span class="small muted">' + esc(ALERTS.kindLabel(x.kind)) + (x.when ? " · " + esc(x.when) : "") + " · 마지막 " + esc(alWhen(x.last)) + '</span><span class="small">' + esc(x.ok) + (x.note ? " — " + esc(x.note) : "") + "</span>" + t3Sent(k) + "</div>" +
      '<div class="al-acts">' + acts + "</div>" + (it ? '<div class="al-t3">' + t3Panel(it) + "</div>" : "") + "</li>";
  }
  /* 예약 · 후크 한 묶음 — 새 결과 위 · 「모두 확인」 · 「확인함 n개」 접기 */
  function alGroup(id, title, gp, emptyTx) {
    var h = '<div class="al-grp" id="' + id + '"><h3>' + title + (gp.fresh.length ? ' <span class="pill' + (gp.nBad ? " warn" : "") + '">새 결과 ' + gp.fresh.length + "</span>" : "") + "</h3>";
    if (!gp.fresh.length && !gp.done.length && !gp.quiet.length) return h + '<p class="small muted">' + emptyTx + "</p></div>";
    if (gp.fresh.length) h += '<ul class="al-list">' + gp.fresh.map(function (x) { return alRow(x, true); }).join("") + "</ul>" + (gp.fresh.some(function (x) { return x.last; }) ? '<button type="button" class="btn al-btn al-all" data-act="alall" data-g="' + (id === "al-hook" ? "hook" : "sched") + '"' + (S.alReady && !S.alBusy && S.db && !S.readOnly ? "" : " disabled") + ">모두 확인 (" + gp.fresh.length + ")</button>" : "");
    else h += '<p class="small muted">새 결과가 없어요 — 다 확인했어요.</p>';
    if (gp.quiet.length) h += foldHtml(id + "-quiet", "실행 목록 " + gp.quiet.length + "개", '<ul class="al-list">' + gp.quiet.map(function (x) { return alRow(x, false); }).join("") + "</ul>", { cls: "al-done al-quiet" });
    if (gp.done.length) h += foldHtml(id + "-done", "확인함 " + gp.done.length + "개", '<ul class="al-list">' + gp.done.map(function (x) { return alRow(x, false); }).join("") + "</ul>", { cls: "al-done" });
    return h + "</div>";
  }
  /* 🗳 결산 묶음 — 읽기 + 바로가기. 대상이 0개인 줄은 단추 대신 「정할 것 없음」(지금 칸으로 가는 헛단추 안 만듦) */
  function alSettle(nl, nr) {
    var lg = S.ledger, y = new Date(NOW); y.setDate(y.getDate() - 1);
    var yd = ymd(y), de = S.dayend[yd], k = "st:ledger", open = S.t3Open === k;
    var h = '<div class="al-grp" id="al-settle"><h3>🗳 결산</h3><ul class="al-list">';
    h += '<li class="al-line"><span>' + (nl ? "결산 대기 <b>" + nl + "</b>개 — 내가 정할 것" : "결산 대기 0개") + "</span>" + (nl ? '<a class="btn al-btn" href="#notes/led" aria-label="결산 대기 ' + nl + '개 정하러 기록 탭으로">정하러 가기</a>' : '<span class="small muted">정할 것 없음</span>') + "</li>";
    h += '<li class="al-line"><span>' + (nr ? "새 점검 결과 <b>" + nr + "</b>개" : "새 점검 결과 0개") + "</span>" + (nr ? '<a class="btn al-btn" href="#notes/sug" aria-label="새 점검 결과 ' + nr + '개 보러 기록 탭으로">보러 가기</a>' : '<span class="small muted">새 점검 없음</span>') + "</li></ul>";
    var lgTx = !S.lgRead && !lg ? "읽는 중…" : lg && lg.updatedAt ? whenKo(lg.updatedAt) : "아직 없음",
      deTx = !S.deLive && !de ? "읽는 중…" : de && de.doneAt ? whenKo(de.doneAt) : de ? "정리하는 중" : "아직 안 함";
    h += '<p class="small muted">마지막 결산 — 결산 원장 ' + esc(lgTx) + " · 어제 클라우드 결산 " + esc(deTx) + "</p>";
    if (lg && ALERTS.staleLedger(lg.updatedAt, Date.now())) h += '<p class="notice warn small" role="status">결산이 안 돌았을 수 있어요 — 결산 원장이 30시간 넘게 안 바뀌었어요(마지막 ' + esc(whenKo(lg.updatedAt)) + "). 아래 예약 작업에서 하루 결산 결과를 확인해 주세요.</p>";
    if (nl || nr) {
      h += '<div class="row al-t3row"><button type="button" class="btn al-btn" data-act="t3open" data-k="' + k + '" aria-expanded="' + open + '">🧵 T3에서 결산 같이 정리</button>' + t3Sent(k) + "</div>";
      var it = open ? t3ItemByKey(k) : null; if (it) h += '<div class="al-t3">' + t3Panel(it) + "</div>";
    }
    return h + "</div>";
  }
  function alertsSection() {
    var src = S.alDoc, nl = ledgerOpen().length, nr = repFresh().length, gl = ALERTS.glance(src, S.alMarks, nl, nr), G = ALERTS.groups(src, S.alMarks);
    var h = '<section class="section al" id="today-alerts" aria-labelledby="al-h"><div class="progress-row"><div><h2 id="al-h">✅ 확인 · 컨펌' +
      (gl.badge ? ' <span class="al-badge" aria-label="확인할 것 ' + gl.badge + "개 — 확인 안 한 예약 · 후크 실패와 기다림 " + gl.nBad + "개 + 결산 대기 " + nl + '개">' + gl.badge + "</span>" : "") + '</h2><p class="small muted">결산 · 예약 작업 · 후크(자동으로 도는 검사)를 한 칸에서 보고 확인해요 · 줄마다 그 앱이나 T3로 바로</p></div></div>';
    h += '<p class="al-glance" role="status">' + (gl.zero && src && S.lgRead ? "지금 확인할 것이 없어요" : "결산 대기 " + gl.ledger + " · 새 점검 " + gl.reports + " · 예약 확인할 것 " + gl.sched + " · 후크 오류 " + gl.hookErr) + "</p>";
    if (src && src.updatedAt && ALERTS.staleMac(src.updatedAt, Date.now())) h += '<p class="notice warn small" role="status">맥에서 최신이 안 올라오고 있어요 · 마지막 ' + esc(alWhen(src.updatedAt)) + " — 맥이 꺼져 있거나 동기화가 멈췄을 수 있어요.</p>";
    if (S.alMsg) h += '<p class="small' + (S.alMsg.err ? " err" : "") + '" role="status">' + esc(S.alMsg.t) + "</p>";
    h += alSettle(nl, nr);
    if (!src || !(src.items || []).length) return h + '<p class="small muted" role="status">' + (S.alRead ? "예약 작업 · 후크는 맥에서 아직 안 올라왔어요 — 맥이 켜져 있으면 몇 분 안에 떠요." : "예약 작업 · 후크를 서버에서 읽는 중이에요…") + "</p></section>";
    if (!S.alReady) h += '<p class="small muted" role="status">확인 기록을 서버에서 읽는 중이에요…</p>';
    h += '<p class="small muted">맥이 본 시각 ' + esc(alWhen(src.updatedAt || "")) + "</p>";
    h += alGroup("al-sched", "⏰ 예약 작업", G.sched, "예약 작업이 없어요.");
    h += alGroup("al-hook", "🪝 후크 <span class=\"small muted\">자동으로 도는 검사</span>", G.hook, "맥에서 후크 목록이 아직 안 올라왔어요.");
    return h + "</section>";
  }
  function alSave(res, msg) {
    if (!res.changed || !S.db || S.readOnly || !S.alReady || S.alBusy) return;
    var prev = S.alMarks; S.alMarks = res.doc; S.alBusy = true; S.alMsg = null; render();
    S.db.doc("marks/alerts").set(res.doc).then(function () { S.alBusy = false; S.alMsg = { t: msg }; render(); },
      function (e) { S.alBusy = false; S.alMarks = prev; S.alMsg = { t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결 확인") + ") — 잠시 뒤 다시 해 주세요", err: true }; render(); });
  }
  function alAct(act, t) {
    if (act === "alsee") { alSave(ALERTS.see(S.alMarks, S.alDoc, [t.getAttribute("data-id")]), "확인했어요"); return true; }
    if (act === "alall") { alSave(ALERTS.seeAll(S.alMarks, S.alDoc, t.getAttribute("data-g") || ""), "모두 확인했어요"); return true; }
    return false;
  }
  var AL_HASH = ["#today/alerts", "#today/confirm"];
  function alHashJump() {
    if (AL_HASH.indexOf(location.hash) < 0 || S.tab !== "today") { S.alJumped = ""; return; }
    if (S.alJumped === location.hash) return; S.alJumped = location.hash;
    var go = function () { if (AL_HASH.indexOf(location.hash) < 0) return; dayStopRestore(); var el = document.getElementById("today-alerts"); if (el) el.scrollIntoView({ block: "start" }); };
    setTimeout(go, 0); setTimeout(go, 120);
  }
  function rtHashJump() {
    if (location.hash !== "#today/routine" || S.tab !== "today") { S.rtJumped = ""; return; }
    if (S.rtJumped) return; S.rtJumped = "1";
    var go = function () { if (location.hash !== "#today/routine") return; dayStopRestore(); var el = document.getElementById("today-checks"); if (el) el.scrollIntoView({ block: "start" }); };
    setTimeout(go, 0); setTimeout(go, 120);
  }
  function rtSkip() {
    if (location.hash !== "#today/day") { try { if (window.ANAV) window.ANAV.save(); history.pushState(null, "", location.pathname + location.search + "#today/day"); lastHash = location.hash; } catch (e) {} }
    S.dayJumped = location.hash + "|" + S.dayReady;   /* 다음 그리기에서 한 번 더 내려가지 않게 */
    dayStopRestore();
    var sec = document.getElementById("today-day"); if (sec) sec.scrollIntoView({ block: "start" });
    var inp = document.getElementById("day-input"); if (inp && !(window.matchMedia && matchMedia("(pointer: coarse)").matches)) inp.focus({ preventScroll: true });
  }
  function rtAct(act, t, ev) {
    if (!/^rt/.test(act || "")) return false;
    var id = t.getAttribute("data-id");
    if (act === "rtskip") { if (ev) ev.preventDefault(); rtSkip(); return true; }
    if (act === "rtreload") { location.reload(); return true; }
    if (act === "rtcheck") { rtCheck(id); return true; }
    if (act === "rtslot") { rtSlot(id, t.getAttribute("data-slot") || ""); return true; }
    if (act === "rtcnt") { rtCount(id, +t.getAttribute("data-d") || 0, false); return true; }
    if (act === "rtnum") { S.rtNumId = S.rtNumId === id ? "" : id; S.rtNumVal = ""; render(); if (S.rtNumId) setTimeout(function () { var el = document.getElementById("rt-num-val"); if (el) el.focus(); }, 0); return true; }
    if (act === "rtnumadd") { rtNumApply(id, false); return true; }
    if (act === "rtnumset") { rtNumApply(id, true); return true; }
    if (act === "rtadd") { rtAdd(); return true; }
    if (act === "rtaddrec") { rtAddRec(t.getAttribute("data-key")); return true; }
    if (act === "rtnewday") { rtSyncInputs(); var nd = rtChipDays(t, S.rtNewDays); if (nd) { S.rtNewDays = nd; render(); } return true; }
    if (act === "rtnewwhen") { rtSyncInputs(); var wv = t.getAttribute("data-v") || "", wi = S.rtNewWhens.indexOf(wv); if (wi >= 0) S.rtNewWhens.splice(wi, 1); else S.rtNewWhens = RTN.cleanWhens(S.rtNewWhens, wv); render(); return true; }
    if (act === "rtnewwhenadd") { rtSyncInputs(); if (S.rtNewWhen.trim()) { S.rtNewWhens = RTN.cleanWhens(S.rtNewWhens, S.rtNewWhen); S.rtNewWhen = ""; render(); } return true; }
    if (act === "rtnewwhendel") { rtSyncInputs(); var wd = t.getAttribute("data-v") || ""; S.rtNewWhens = S.rtNewWhens.filter(function (x) { return x !== wd; }); render(); return true; }
    if (act === "rtnewtimeadd") { rtSyncInputs(); if (RTN.cleanTime(S.rtNewTime)) { S.rtNewTimes = RTN.cleanTimes(S.rtNewTimes, S.rtNewTime); S.rtNewTime = ""; render(); } return true; }
    if (act === "rtnewtimedel") { rtSyncInputs(); var td = t.getAttribute("data-v") || ""; S.rtNewTimes = S.rtNewTimes.filter(function (x) { return x !== td; }); render(); return true; }
    if (act === "rtedgo") {   /* 오늘 루틴 줄에서 바로 — 그 줄 아래에 고치기 칸(할 일 · 요일 · 시간 · 상황 · 프로젝트 · 목표) */
      var rg = rtFind(id), was = S.rtEd && S.rtEd.id === id && S.rtEd.inline; S.rtDel = null;
      S.rtEd = was || !rg ? null : { id: id, title: rg.title, what: rg.what || "", days: rg.days.slice(), time: "", times: (rg.times || (rg.time ? [rg.time] : [])).slice(), when: "", whens: (rg.whens || (rg.when ? [rg.when] : [])).slice(), proj: rg.proj || "", goal: rg.goal || "", unit: rg.unit || "", poseEx: rg.poseEx || "", inline: true };
      render(); if (S.rtEd) setTimeout(function () { var el = document.getElementById("rt-ed-what") || document.getElementById("rt-ed-when"); if (el) { try { el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); } catch (e) {} } }, 0);
      return true;
    }
    if (act === "rted") { var r0 = rtFind(id); S.rtDel = null; S.rtEd = S.rtEd && S.rtEd.id === id ? null : (r0 ? { id: id, title: r0.title, what: r0.what || "", days: r0.days.slice(), time: "", times: (r0.times || (r0.time ? [r0.time] : [])).slice(), when: "", whens: (r0.whens || (r0.when ? [r0.when] : [])).slice(), proj: r0.proj || "", goal: r0.goal || "", unit: r0.unit || "", poseEx: r0.poseEx || "" } : null); render(); return true; }
    if (act === "rteday") { if (S.rtEd && S.rtEd.id === id) { rtSyncInputs(); var ed = rtChipDays(t, S.rtEd.days); if (ed) { S.rtEd.days = ed; render(); } } return true; }
    if (act === "rtedwhen") { if (S.rtEd && S.rtEd.id === id) { rtSyncInputs(); var ev2 = t.getAttribute("data-v") || "", ei2 = S.rtEd.whens.indexOf(ev2); if (ei2 >= 0) S.rtEd.whens.splice(ei2, 1); else S.rtEd.whens = RTN.cleanWhens(S.rtEd.whens, ev2); render(); } return true; }
    if (act === "rtedwhenadd") { if (S.rtEd) { rtSyncInputs(); if (S.rtEd.when.trim()) { S.rtEd.whens = RTN.cleanWhens(S.rtEd.whens, S.rtEd.when); S.rtEd.when = ""; render(); } } return true; }
    if (act === "rtedwhendel") { if (S.rtEd) { rtSyncInputs(); var wd2 = t.getAttribute("data-v") || ""; S.rtEd.whens = S.rtEd.whens.filter(function (x) { return x !== wd2; }); render(); } return true; }
    if (act === "rtedtimeadd") { if (S.rtEd) { rtSyncInputs(); if (RTN.cleanTime(S.rtEd.time)) { S.rtEd.times = RTN.cleanTimes(S.rtEd.times, S.rtEd.time); S.rtEd.time = ""; render(); } } return true; }
    if (act === "rtedtimedel") { if (S.rtEd) { rtSyncInputs(); var td2 = t.getAttribute("data-v") || ""; S.rtEd.times = S.rtEd.times.filter(function (x) { return x !== td2; }); render(); } return true; }
    if (act === "rtedsave") { rtEdSave(id); return true; }
    if (act === "rtdel") { S.rtEd = null; S.rtDel = id; render(); return true; }
    if (act === "rtdelno") { S.rtDel = null; render(); return true; }
    if (act === "rtdelyes") { var rm = RTN.remove(S.rt, id); S.rtDel = null; rtSave(rm, rm.item ? "「" + rm.item.title + "」 루틴을 지웠어요" + (rm.item.rec ? " — 기록 칸은 「그 밖의 기록」에 그대로 있어요" : "") : "", rm.item ? { item: rm.item, index: rm.index } : null); return true; }
    if (act === "rtundo") { var u = S.rtUndo; if (!u) return true; rtSave(RTN.restore(S.rt, u.item, u.index), "「" + u.item.title + "」 루틴을 되살렸어요"); return true; }
    if (act === "rtpause") { var r2 = rtFind(id); rtSave(RTN.pause(S.rt, id, TODAY), "「" + (r2 ? r2.title : "") + "」 쉬는 중 — 「쉬는 루틴」에서 다시 켤 수 있어요"); if (S.rtEd && S.rtEd.id === id) S.rtEd = null; return true; }
    if (act === "rtresume") { var r3 = rtFind(id); rtSave(RTN.resume(S.rt, id), "「" + (r3 ? r3.title : "") + "」 다시 켰어요"); return true; }
    return true;
  }

  /* ---------- 오늘 체크 줄 — 오늘 탭은 보기, 기록 탭은 쓰기 ---------- */