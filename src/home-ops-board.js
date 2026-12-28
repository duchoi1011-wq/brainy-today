  /* ---------- 🛰 업무 판 네 칸 · ⏱ 화면 체류 (2026-12-25 — 동욱 승인: 자율 처리 강화 · 업무판 개편) ----------
     · 맨 위 네 칸 = 거르기 단추: 🖊 내 결정 → ✋ 직접 할 일 → 🤖 AI가 처리한 일 → 📎 참고자료 (+ 전체). 칸 개수는 지금 고른 프로젝트 · 찾는 말 기준.
       계산은 home-ops-lane.js OPSL(맥 실행기 판 그대로 · 새 필드 없음). 목록 · 자세히(home-ops-view.js) · 🧭 업무별 목표는 그대로 이어 쓴다.
     · 누락 막기: 오류 · 밖에서 할 일 남음 · 자료 필요는 칸 아래 한 줄에 따로 센다(어느 칸에 있어도).
     · ⏱ 화면 체류(1주 시험): 업무 화면이 보이고 창에 초점이 있을 때만 이 기기(localStorage)에 잰다 — 서버로 안 보냄 · 항목 이름 안 적음.
       「보임」은 화면이 떠 있던 시간, 「조작」은 그중 마지막 손길 60초 안 — 둘 다 실제 업무 시간이 아니다. */
  (function () {   /* 저장된 거르기 — 옛 상태 묶음(stuck · run · done)은 전체로, 네 칸 id 는 그대로 */
    var f = lsGet("brainy-ops-f", null) || {};
    S.opsF.st = f.st === "all" || OPSL.LANE[f.st] ? f.st : "all";
  })();
  function opsLaneIds(st) { return OPSL.LANE[st] ? [st] : OPSL.LANES.map(function (l) { return l.id; }); }
  /* 직접 할 일 — 중요도 C · D(뒤로 둔 일)는 같은 묶음 맨 뒤로. 수는 그대로 */
  function opsLowLast(LB) { if (typeof hfPrioLow === "function") { var lo = LB.by.do.filter(hfPrioLow); if (lo.length) LB.by.do = LB.by.do.filter(function (x) { return lo.indexOf(x) < 0; }).concat(lo); } return LB; }
  function opsLaneList(LB, st) { var out = []; opsLaneIds(st).forEach(function (k) { out = out.concat(LB.by[k]); }); return out; }
  /* 지금 거르기(프로젝트 · 찾기 · 칸)에 이 항목이 보이는지 */
  function opsVisible(it) {
    var F = S.opsF; if (!opsFilt([it], F).length) return false;   /* 프로젝트 · 찾기 · 🎯 미션 */
    return !OPSL.LANE[F.st] || OPSL.lane(it).lane === F.st;
  }
  var OPS_SUB_TONE = { "decide:pick": "accent", "decide:security": "warn", "decide:direction": "accent", "ref:wait": "", "do:error": "warn", "do:ext": "warn", "do:data": "warn", "ai:done": "good", "ai:run": "run" };
  function opsLanePill(L) {
    var k = L.lane + ":" + L.sub, tone = OPS_SUB_TONE[k] || "";
    return '<span class="ops-pill ops-lp' + (tone ? " t-" + tone : "") + '" title="' + esc(OPSL.LANE[L.lane].label + " · " + L.why) + '">' + esc(OPSL.SUB_LABEL[k] || OPSL.LANE[L.lane].short) + "</span>";
  }
  function opsLaneTags(L) {
    if (!L.tags.length) return "";
    return '<span class="ops-tags">' + L.tags.map(function (t) { return '<span class="ops-tg' + (t.tone ? " t-" + t.tone : "") + '">' + esc(t.t) + "</span>"; }).join("") + "</span>";
  }
  /* 맥이 정한 다음 걸음(flow) — 접힌 카드에도 사유 · 재개 조건(또는 이어갈 행동) · 선행 태스크를 줄바꿈해서 다 보인다(자르지 않음).
     사유는 이 블록이 줄바꿈해서 보인다 — 칸이 flow 로 정해진 일(L.flowLane)은 한 줄 요약(.ops-l2, 말줄임)을 이 블록이 대신하고, 오류 · 처리 중처럼 상태가 먼저인 일은 칸 줄을 그대로 두고 아래에 붙인다. 글만 — 단추 · 명령 없음 */
  function opsFlowLb() { return typeof OPS !== "undefined" && OPS.STATES ? Object.keys(OPS.STATES).reduce(function (o, k) { o[k] = OPS.STATES[k].label; return o; }, {}) : null; }
  /* 한 묶음(작은 칸) 안 카드 전부에 똑같이 붙은 흐름 줄(같은 이름표 갈래 · 같은 글) — 카드가 둘 이상이고 모두 같은 줄을 가질 때만 공통. 2026-12-27
     → 검수 보완: 판 전체 수로 세면 묶음 안 일부 카드에만 붙은 안내까지 「이 묶음 공통」으로 올라가 그 밖의 카드 뜻이 틀려짐 — 묶음 전부가 같을 때만 올리고, 그 밖은 그 카드에 그대로 */
  function opsFlowCommon(rows) {
    var items = S.ops && S.ops.ok ? S.ops.items : [], lb = opsFlowLb(), n = null;
    if (!rows || rows.length < 2) return {};
    rows.every(function (x) {
      var F = x && x.lane && x.lane.flow, m = {}; if (!F) { n = {}; return false; }
      OPSL.flowRows(F, items, true, lb).forEach(function (r) { var k = r.kind + "\u0001" + r.t; if (!n || n[k]) m[k] = 1; });
      n = m; return Object.keys(n).length > 0;
    });
    return n || {};
  }
  /* 맥이 정한 다음 걸음(flow) — 접힌 카드에 사유 · 재개 조건(또는 이어갈 행동) · 선행 태스크를 줄바꿈해서 보인다(자르지 않음).
     사유는 이 블록이 줄바꿈해서 보인다 — 칸이 flow 로 정해진 일(L.flowLane)은 한 줄 요약(.ops-l2, 말줄임)을 이 블록이 대신하고, 오류 · 처리 중처럼 상태가 먼저인 일은 칸 줄을 그대로 두고 아래에 붙인다. 글만 — 단추 · 명령 없음.
     C = 그 묶음 공통 줄(opsFlowCommon) — 묶음 머리에 한 번(opsFlowShared) 쓴 줄만 카드에서 뺀다. 자세히에는 그대로 */
  function opsFlowHtml(L, C) {
    if (!L || !L.flow) return "";
    var items = S.ops && S.ops.ok ? S.ops.items : [], rows = OPSL.flowRows(L.flow, items, true, opsFlowLb()).filter(function (r) { return !(C && C[r.kind + "\u0001" + r.t]); });
    if (!rows.length) return "";
    var dec = L.flow.kind === "direction" || L.flow.kind === "security";   /* 결정을 청하는 흐름만 선택지 · 추천 · 이유를 형광펜으로(카드 머리가 이미 링크라 링크 없음) */
    return '<span class="ops-fl f-' + esc(L.flow.kind) + '" role="group" aria-label="진행 조건">' + rows.map(function (r) {
      return '<span class="ops-fr' + (r.tone ? " t-" + r.tone : "") + " fr-" + r.kind + '"><span class="ops-fk">' + esc(r.lb) + '</span><span class="ops-fv">' + (dec && (r.kind === "why" || r.kind === "next") && typeof opsMkDec === "function" ? opsMkDec(r.t, null, 240, { link: false }) : esc(r.t)) + "</span></span>";
    }).join("") + "</span>";
  }
  /* 묶음(작은 칸) 안 카드 전부가 같이 쓰는 흐름 안내 — 카드에서 뺀 줄을 묶음 머리 아래 한 번만(뜻은 남긴다) */
  function opsFlowShared(rows, C) {
    C = C || opsFlowCommon(rows);
    var F = rows && rows[0] && rows[0].lane && rows[0].lane.flow; if (!F) return "";
    var items = S.ops && S.ops.ok ? S.ops.items : [], out = OPSL.flowRows(F, items, true, opsFlowLb()).filter(function (r) { return C[r.kind + "\u0001" + r.t]; });
    if (!out.length) return "";
    return '<p class="small ops-gcom"><span class="ops-gcom-h">이 묶음 ' + rows.length + "개 공통</span> " + out.map(function (r) { return '<span class="ops-gcom-r"><b>' + esc(r.lb) + "</b> " + esc(r.t) + "</span>"; }).join("") + "</p>";
  }
  /* 네 칸 — 눌러 그 칸만 · 다시 누르거나 「전체」면 모두. 칸마다 큰 수 + 작은 묶음 */
  function opsLaneGrid(LB, st) {
    var cell = function (l) {
      var n = LB.n[l.id], on = st === l.id, subs = OPSL.subsOf(LB, l.id);
      var flowSub = l.id === "decide" && subs.some(function (s) { return s.id !== "pick"; });
      var sub = l.id === "decide" && !flowSub ? (n ? "사업 방향 · 정책 · 지출 · 바깥 관문" : "지금 정할 것 없음") : subs.length ? subs.map(function (s) { return s.label + " " + s.n; }).join(" · ") : "없음";
      var tot = l.id === "decide" && typeof hfTotal === "function" && !S.opsF.q && S.opsF.proj === "*" && !S.opsF.mis ? hfTotal() : null;   /* 거르지 않았으면 첫 화면과 같은 수 — 대본은 콘텐츠 기획에서 정한다 */
      if (l.id === "decide" && tot == null && typeof hfState === "function" && hfState() === "err") sub += " · 영상 대본 수는 못 읽음";
      if (tot != null && tot !== n) { sub = "이 목록 " + (tot - hfScripts()) + " · 대본 고를 채널 " + hfScripts() + " (한눈에서)"; n = tot; }
      return '<button type="button" class="ops-lc l-' + l.id + (n ? "" : " zero") + '" role="tab" data-act="opsst" data-v="' + (on ? "all" : l.id) + '" aria-selected="' + on + '" aria-pressed="' + on + '" aria-label="' + esc(l.label + " " + n + "개 — " + sub + (on ? " · 다시 누르면 전체" : "")) + '">' +
        '<span class="ops-lc-h"><span aria-hidden="true">' + l.icon + "</span> " + esc(l.label) + '</span><span class="ops-lc-n num">' + n + '</span><span class="ops-lc-s">' + esc(sub) + "</span></button>";
    };
    var note = [];
    if (LB.err) note.push('<b class="t-warn">오류 ' + LB.err + "</b>");
    if (LB.ext) note.push("밖에서 할 일 남음 " + LB.ext);
    if (LB.lack) note.push("자료 필요 " + LB.lack);
    if (LB.sub["ref:wait"]) note.push("앞 일 기다림 " + LB.sub["ref:wait"]);
    if (LB.prep) note.push('<span class="ops-lnx">AI가 자료를 만든 일 ' + LB.prep + (LB.prepMine ? "(그중 내 몫이 남은 일 " + LB.prepMine + ")" : "") + "</span>");
    var allOn = !OPSL.LANE[st];
    return '<section class="ops-lanes" id="ops-lanes" aria-label="업무 네 칸 — 눌러 그 칸만 보기"><div class="ops-lg" role="tablist">' + OPSL.LANES.map(cell).join("") + "</div>" +
      '<div class="ops-lnote"><button type="button" class="chip ops-chip" role="tab" data-act="opsst" data-v="all" aria-selected="' + allOn + '" aria-pressed="' + allOn + '" aria-label="' + esc("전체 " + LB.n.all + "개") + '">전체 <span class="num">' + LB.n.all + "</span></button>" +
      (note.length ? '<span class="small muted">' + note.join(" · ") + '<span class="ops-lnx"> — ' + esc(OPS.GO_ON) + "</span></span>" : "") + "</div></section>";
  }

  /* ---------- ⏱ 화면 체류 ---------- */
  var OPSDW = { rec: OPSL.dwNorm(lsGet(OPSL.DW.KEY, null)), on: false, last: 0, input: 0, offAt: 0, saveAt: 0, dirty: false, msg: "" };
  function opsDwSave() { lsPut(OPSL.DW.KEY, OPSDW.rec); OPSDW.saveAt = Date.now(); OPSDW.dirty = false; }
  function opsDwActive() { return opsIsActive() && document.visibilityState === "visible" && (typeof document.hasFocus !== "function" || document.hasFocus()); }
  function opsDwTick() {
    var now = Date.now(), on = opsDwActive();
    /* 지난 확인 때 보이고 있었으면 그 뒤 시간은 센다 — 떠나는 순간(탭 숨김 · 다른 화면 · 창 밖)의 마지막 토막도 놓치지 않게. 한 토막은 dwTick 이 최대 15초로 자른다 */
    if (OPSDW.on && OPSDW.last) { OPSL.dwTick(OPSDW.rec, now, now - OPSDW.last, OPSDW.input); OPSDW.dirty = true; }
    if (on && !OPSDW.on && (!OPSDW.offAt || now - OPSDW.offAt >= 60000)) { OPSL.dwCount(OPSDW.rec, now, "ses"); OPSDW.dirty = true; }   /* 1분 넘게 떠났다 돌아오면 새로 연 것 */
    if (!on && OPSDW.on) OPSDW.offAt = now;
    OPSDW.on = on; OPSDW.last = now;
    if (OPSDW.dirty && (!on || now - OPSDW.saveAt > 30000)) opsDwSave();
  }
  setInterval(opsDwTick, 5000);
  ["visibilitychange", "pagehide"].forEach(function (k) { document.addEventListener(k, opsDwTick); });
  ["focus", "blur", "hashchange", "load", "pageshow"].forEach(function (k) { window.addEventListener(k, function () { setTimeout(opsDwTick, 0); }); });
  ["pointerdown", "keydown", "wheel", "touchstart", "scroll"].forEach(function (k) { document.addEventListener(k, function () { if (opsIsActive()) OPSDW.input = Date.now(); }, { capture: true, passive: true }); });
  /* 연 항목(칸별) · 누른 명령 수 — 이름 · 글은 적지 않는다 */
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest && ev.target.closest('[data-act="opsopen"],[data-act="opscmd"]'); if (!t || !opsIsActive() || t.disabled) return;
    var now = Date.now();
    if (t.getAttribute("data-act") === "opsopen") { var it = S.ops && S.ops.ok ? OPS.itemOf(S.ops, t.getAttribute("data-id") || "") : null; if (it && S.opsOpen !== it.id) OPSL.dwCount(OPSDW.rec, now, "open", OPSL.lane(it).lane); }
    else OPSL.dwCount(OPSDW.rec, now, "cmd", t.getAttribute("data-a") || "other");
    OPSDW.dirty = true;
  }, true);
  function opsDwellHtml() {
    var now = Date.now(), W = OPSL.dwWeek(OPSDW.rec, now), today = W.rows[W.rows.length - 1], M = OPSL.mins;
    var head = "⏱ 이 화면 체류 — 1주 시험 <span class=\"small muted\">오늘 보임 " + esc(M(today.vis)) + " · 조작 " + esc(M(today.act)) + "</span>";
    var rows = W.rows.map(function (r) {
      return "<tr" + (r === today ? ' class="today"' : "") + "><th scope=\"row\">" + esc(r.day.slice(5).replace("-", "/")) + "</th><td>" + esc(M(r.vis)) + "</td><td>" + esc(M(r.act)) + "</td><td>" + r.ses + "</td><td>" + r.opens + (r.open && r.open.decide ? ' <span class="muted">(결정 ' + r.open.decide + ")</span>" : "") + "</td><td>" + r.cmds + "</td></tr>";
    }).join("");
    var body = '<p class="small">이 기기에만 저장해요(서버로 보내지 않음 · 항목 이름 안 적음). <b>보임</b>은 이 화면이 앞에 떠 있던 시간, <b>조작</b>은 그중 누르거나 쓰거나 넘긴 지 1분 안인 시간 — <b>실제 업무 시간이 아니에요.</b> 실제로 일한 시간과 견줄 때만 써요.</p>' +
      '<div class="ops-dw-w"><table class="ops-dw"><thead><tr><th scope="col">날짜</th><th scope="col">보임</th><th scope="col">조작</th><th scope="col">열기</th><th scope="col">연 항목</th><th scope="col">누른 명령</th></tr></thead><tbody>' + rows +
      '</tbody><tfoot><tr><th scope="row">7일</th><td>' + esc(M(W.tot.vis)) + "</td><td>" + esc(M(W.tot.act)) + "</td><td>" + W.tot.ses + "</td><td>" + W.tot.opens + "</td><td>" + W.tot.cmds + "</td></tr></tfoot></table></div>" +
      '<div class="row ops-dw-acts"><button type="button" class="btn ops-btn" data-act="opsdwcopy">📋 7일 기록 복사</button><button type="button" class="btn quiet ops-btn" data-act="opsdwclear">기록 지우기</button>' +
      (OPSDW.msg ? '<span class="small muted" role="status">' + esc(OPSDW.msg) + "</span>" : "") + "</div>";
    return '<section class="ops-dwf">' + foldHtml("opsDwell", head, body, { open: false, flat: true }) + "</section>";
  }
  function opsBoardAct(act, t, ev) {
    if (act === "opsdwcopy") {
      opsDwTick();
      var txt = OPSL.dwText(OPSDW.rec, Date.now()), done = function (ok) { OPSDW.msg = ok ? "복사했어요 — 날짜 · 시간 · 수만 들어 있어요" : "복사하지 못했어요 — 이 브라우저가 막았어요"; render(); };
      try { navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
      return true;
    }
    if (act === "opsdwclear") {
      if (!window.confirm("이 기기에 쌓인 업무 화면 체류 기록(최근 " + OPSL.DW.KEEP + "일)을 지울까요? 되돌릴 수 없어요.")) return true;
      OPSDW.rec = OPSL.dwNorm(null); OPSDW.on = false; OPSDW.last = 0; OPSDW.offAt = 0; opsDwSave(); OPSDW.msg = "지웠어요"; render();
      return true;
    }
    return false;
  }
