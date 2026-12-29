  /* ---------- 🏠 홈 첫 화면 (#today) — 2026-12-28 동욱이 고른 초안. 셈은 home-first.js(HFIRST) 한 곳.
     ① 지금 정할 것: 한 번에 하나만 크게 ② 내 프로젝트: L3 마다 한 줄 ③ 나머지: 접어 둠(예전 화면은 모두 그 주소 그대로).
     정하기는 여기서 저장하지 않는다 — 대본은 콘텐츠 기획의 그 대본 화면, 업무는 맡긴 업무의 그 일에서(결재 요청 규칙). ---------- */
  S.hfCur = null; S.hfSets = {}; S.hfSetAt = 0; S.hfSetSt = {}; S.hfSum = {}; S.hfSetSeq = {};   /* hfSetSt: 채널 설정을 읽은 상태 load · ok · err · hfSetSeq: 채널마다 마지막 읽기 · 저장 차례(늦은 옛 응답 버림) */
  /* 기획 앱 설정 — 관제 자료보다 먼저 바뀌는 컨펌 · 보관 · 비활성. 관제와 같은 자리를 읽기만. 못 읽으면 관제에 실린 값 그대로 */
  function hfLoad(force) {
    cwLoad(force);
    if (!S.cw || !(window.BRAINY && window.BRAINY.fetch) || !S.db || (!force && Date.now() - S.hfSetAt < 600000)) return;
    S.hfSetAt = Date.now();
    S.cw.forEach(function (b) {
      if (!b.scr.length) return;
      if (S.hfSetSt[b.id] !== "ok") S.hfSetSt[b.id] = "load";
      var q = S.hfSetSeq[b.id] = (S.hfSetSeq[b.id] || 0) + 1;
      window.BRAINY.fetch("ct.set/" + b.id).then(function (d) {
        /* 그사이 더 새 읽기를 시작했거나 이 화면에서 저장했으면(dcSetDone) 이 응답은 옛것 — 버린다 */
        if (S.hfSetSeq[b.id] !== q) return;
        /* 설정 문서가 없으면 관제에 실린 값 그대로(관제 offLoad 와 같게) */
        if (d && typeof d === "object") { if (!HFIRST.staler(d, S.hfSets[b.id])) S.hfSets[b.id] = HFIRST.setOf(d); } else delete S.hfSets[b.id];
        S.hfSetSt[b.id] = "ok"; S.hfV = (S.hfV || 0) + 1; softRender();
      }, function () { if (S.hfSetSeq[b.id] !== q) return; S.hfSetSt[b.id] = "err"; S.hfV = (S.hfV || 0) + 1; softRender(); });
    });
  }
  document.addEventListener("visibilitychange", function () {   /* 대본을 정하고 돌아오면 바로 수가 줄게 — 첫 화면(#today)과 업무(#today/ops) 둘 다. 다른 창에서 정한 것도 여기서 받는다 */
    if (document.visibilityState === "visible" && S.hfSetAt && Date.now() - S.hfSetAt > 5000 && S.tab === "today" && (tdPane() === "first" || /^#today\/ops(?:\/|$)/.test(location.hash))) hfLoad(true);
  });
  function hfOps() {
    if (!(S.ops && S.ops.ok && window.OPSL)) return [];
    return OPSL.board(S.ops.items).by.decide.map(function (x) {
      var A = x.ask || {}, F = x.flow || {}, m = OPSA.mode(x, F.kind), T = m === "script" ? opsAppTarget(x) : null;
      return { id: x.id, title: x.title, script: m === "script", ready: m !== "not", href: T ? T.href : "", q: A.q || "", then: A.then || F.next || "", rec: A.rec || "", why: A.why || F.why || "" };
    });
  }
  var hfMemo = { sig: null, list: [], chans: [] };
  function hfMerged() {
    var sig = [S.ops, S.cw, S.hfV || 0];
    if (!hfMemo.sig || hfMemo.sig.some(function (v, i) { return v !== sig[i]; })) hfMemo = Object.assign({ sig: sig }, HFIRST.merge(hfOps(), HFIRST.chans(S.cw, S.hfSets, S.hfSetSt), S.cw));
    return hfMemo;
  }
  function hfList() { return hfMerged().list; }
  function hfChans() { return hfMerged().chans; }
  /* 후보까지 펼친 목록 — live 면 지금 정할 것에 든 것만(이미 정한 채널의 다음 편 후보는 뺌) */
  function hfFlat(live) {
    var out = [], L = hfList(); L.forEach(function (x) { if (x.kind !== "chan") out.push(x); });
    (live ? L : hfChans()).forEach(function (c) { if (c.kind === "chan") out = out.concat(c.items); }); return out;
  }
  /* 셈을 믿을 수 있나 — ok · load(아직 읽는 중) · err(하나라도 못 읽음). ok 가 아니면 전체 수를 적지 않는다 */
  function hfState() {
    if (S.opsErr || S.cwErr || (S.cwAt && !S.cw)) return "err";
    if (!S.cw || !(S.opsRead || S.ops)) return "load";
    var st = S.cw.filter(function (b) { return b.scr.length; }).map(function (b) { return S.hfSetSt[b.id] || "load"; });
    return st.indexOf("err") >= 0 ? "err" : st.indexOf("load") >= 0 ? "load" : "ok";
  }
  /* 업무 판의 네 칸 — 「내 결정」에는 정말 지금 정할 것만. 준비가 덜 됐거나 이미 정한 대본을 묻는 일은 「앞 일 기다림」으로(없애지 않음) */
  function hfBoard(items) {
    var LB = OPSL.board(items); if (!LB.by.decide.length) return LB;
    var live = {}, move; hfFlat(true).forEach(function (x) { if (x.op) live[x.op] = 1; });
    move = LB.by.decide.filter(function (x) { return !live[x.id]; }); if (!move.length) return LB;
    LB.by.decide = LB.by.decide.filter(function (x) { return live[x.id]; });
    move.forEach(function (x) { LB.sub["decide:" + x.lane.sub]--; LB.sub["ref:wait"] = (LB.sub["ref:wait"] || 0) + 1; LB.n.decide--; LB.n.ref++; LB.by.ref.push(Object.assign({}, x, { lane: Object.assign({}, x.lane, { lane: "ref", sub: "wait" }) })); });
    return LB;
  }
  /* 다른 화면의 「내 결정」 수 — 같은 셈. 대본을 아직 못 읽었으면 판의 수 그대로(null) */
  function hfTotal() { return hfState() === "ok" ? hfList().length : null; }
  function hfScripts() { return hfList().filter(function (x) { return x.kind === "chan" && !x.items.some(function (y) { return y.op; }); }).length; }
  function hfHref(x) {
    if (x.kind === "op") return x.script && x.href ? x.href : opsHref(x.op);
    return "/content-plan/?b=" + encodeURIComponent(x.bid) + "&sc=" + encodeURIComponent(x.key) + "#script";
  }
  /* 줄거리 — 지금 보이는 대본의 채널 것만 한 번 읽는다 */
  function hfSum(x) {
    var c = S.hfSum[x.bid];
    if (!c && window.BRAINY && window.BRAINY.fetch) {
      c = S.hfSum[x.bid] = { st: "load", by: {}, raw: {} };
      window.BRAINY.fetch("ct.data/" + x.bid + ".script").then(function (d) {
        ((d && d.items) || []).forEach(function (i) { c.by[i.rec || i.title || ""] = HFIRST.brief(i.summary); c.raw[i.rec || i.title || ""] = i; }); c.st = "ok"; softRender();
      }, function () { c.st = "err"; softRender(); });
    }
    return { st: c ? c.st : "err", v: c && c.by[x.key] };
  }
  function hfRow(k, v) { return "<dt>" + k + "</dt><dd>" + v + "</dd>"; }
  /* 무슨 일 · 추천 이유 · 정하면 — 줄글은 접어 둔다(2026-12-28 동욱 「너무 줄글로 파악하기 힘들어」) */
  function hfMore(x, pl, dl) { return foldHtml("frmore:" + pl + ":" + x.id, "자세히 보기", dl, { flat: true, cls: "fr-more" }); }
  function hfDecide() {
    pwLoad();
    var L = hfList(), st = hfState(), known = st === "ok", wait = st === "load", bad = st === "err";
    var h = '<section class="card hf-now" id="hf-now" aria-labelledby="hf-now-h"><div class="hf-top"><h2 id="hf-now-h" tabindex="-1">지금 정할 것' + (known ? ' <span class="hf-n num" id="hf-n">' + L.length + "</span>" : "") + "</h2>";
    var note = bad ? '<p class="small hf-warn" role="status">정할 것 일부를 못 읽어서 전체 수는 아직 몰라요. <button type="button" class="btn quiet" data-act="hfretry">다시 읽기</button></p>' : wait ? '<p class="small muted" role="status">정할 것을 세는 중이에요…</p>' : "";
    h = dcUndoBar() + h;
    var ok = chDone();
    if (!L.length) return h + "</div>" + (note || '<p class="hf-q">지금 정할 것이 없어요</p><p class="small muted">새로 정할 일이 생기면 여기에 하나씩 떠요.</p>') + ok + "</section>";
    var i = HFIRST.at(L, S.hfCur), x = L[i];
    if (S.hfCur) S.hfCur = { id: x.id, i: i };
    h += (known && L.length > 1 ? '<span class="small muted">' + L.length + "개 중 " + (i + 1) + "번째</span>" : "") + "</div>";
    if (x.kind === "chan") {
      h += chCard(x, "");
    } else {
      h += '<p class="small hf-from">맡긴 업무</p><p class="hf-q">' + esc(frName(x)) + "</p>" + frDl(x);
      h += hfMore(x, "", '<dl class="hf-dl">' + (x.why ? hfRow("무슨 일", frRich(x.why)) : "") + (x.rec ? hfRow("추천", frRich(x.rec)) : "") + (x.then ? hfRow("정하면", frRich(x.then)) : "") + "</dl>");
      h += '<div class="hf-acts">' + dcBtn(x, "", "hf-go") + dcOpenApp(x, "") + "</div>" + dcPanel(x, "");
    }
    if (x.op && S.ops && S.ops.paused) h += '<p class="small hf-warn">AI 자동 진행은 멈춰 둔 상태라, 정한 뒤의 준비는 다시 켜야 시작돼요.</p>';
    if (L.length > 1) h += '<div class="hf-nav"><button type="button" class="btn quiet" id="hf-prev" data-act="hfstep" data-d="-1"' + (i ? "" : " disabled") + '>← 이전</button><button type="button" class="btn quiet" id="hf-next" data-act="hfstep" data-d="1"' + (i < L.length - 1 ? "" : " disabled") + ">다음 것 보기 →</button></div>";
    h += note;
    if (L.length > 1) h += foldHtml("hfAll", '정할 것 모두 보기 <span class="small muted num">' + (known ? L.length + "개" : "") + "</span>", '<div class="hf-all">' + HFIRST.groups(L).map(function (g) {
      return "<h3>" + esc(g.name) + ' <span class="num muted">' + g.items.length + "</span></h3><ul>" + g.items.map(function (y) { return '<li><button type="button" data-act="hfpick" data-id="' + esc(y.id) + '"' + (y.id === x.id ? ' aria-current="true"' : "") + ">" + esc(y.kind === "chan" ? y.bname + " · 후보 " + y.items.length + "개" : y.title) + "</button></li>"; }).join("") + "</ul>";
    }).join("") + "</div>", { flat: true });
    return h + ok + "</section>";
  }

  /* 자동 진행 상태 — 위 탭 배지 · 첫 화면 한 줄이 같이 쓴다. 멈춤(전체 일시정지)이 켜짐보다 먼저. n = 내가 정할 것(다 못 읽었으면 null) */
  function hfAuto() {
    var B = S.ops; if (!B || !B.ok) return null;
    var on = !B.paused && !!(B.delegate && B.delegate.on);
    return { on: on, warn: !!B.paused, short: B.paused ? "멈춤" : on ? "켜짐" : "꺼짐", label: B.paused ? "⏸ 자동 진행 멈춤" : on ? "▶ 자동 진행 켜짐" : "■ 자동 진행 꺼짐", n: hfTotal() };
  }
  /* 🛰 맡긴 업무 한 줄 — 정할 것 바로 아래 늘 보임 · 누르면 맡긴 업무 */
  function hfOpsLine() {
    var A = hfAuto(), st = function (k, n) { return '<span class="hf-os"><span class="small muted">' + k + '</span><b class="num">' + n + "</b></span>"; };
    if (!A) return '<a class="card hf-ops" id="hf-ops" href="#today/ops" data-act="hflane" data-v="all"><span class="hf-oh"><b>🛰 맡긴 업무</b><span aria-hidden="true">→</span></span><span class="small muted">' + (S.opsErr ? "지금 상태를 못 읽었어요 — 눌러서 확인해 주세요" : S.opsRead ? "맥에서 아직 올라온 일이 없어요" : "상태를 읽는 중이에요…") + "</span></a>";
    var LB = hfBoard(S.ops.items);
    return '<a class="card hf-ops" id="hf-ops" href="#today/ops" data-act="hflane" data-v="all"><span class="hf-oh"><b>🛰 맡긴 업무</b><span class="ops-pill' + (A.warn ? " t-warn" : A.on ? " t-run" : "") + '">' + A.label + '</span><span aria-hidden="true">→</span></span><span class="hf-ol">' +
      st("내가 정할 것", A.n == null ? "확인 중" : A.n) + st("AI가 처리한 일", LB.n.ai) + (LB.err ? st("오류", LB.err) : "") + "</span></a>";
  }

  /* 맡긴 업무 맨 위 「내가 정할 것」 — 첫 화면과 같은 목록 · 같은 단추(여는 것만). 건마다 물음 · 무엇인지 · 추천 · 정하면. 추천은 맥이 적은 것만(지어내지 않음).
     거르기 중에는 그 범위의 아래 목록이 대신한다 */
  function hfItem(x) {
    if (x.kind === "chan") return '<li class="hf-it">' + chCard(x, "o") + "</li>";
    var what = frRich(x.why);
    return '<li class="hf-it"><p class="small hf-from">맡긴 업무</p><h4 class="hf-iq">' + esc(frName(x)) + "</h4>" + frDl(x) + hfMore(x, "o", '<dl class="hf-dl">' +
      (what ? hfRow("무슨 일", what) : "") + hfRow("추천", x.rec ? frRich(x.rec) : '<span class="muted">AI가 적은 추천이 아직 없어요</span>') + (x.then ? hfRow("정하면", frRich(x.then)) : "") + "</dl>") +
      '<div class="hf-acts">' + dcBtn(x, "o") + dcOpenApp(x, "o") + "</div>" + dcPanel(x, "o") + "</li>";
  }
  function hfOpsDecide() {
    var F = S.opsF; if (F.proj !== "*" || F.q || F.mis || (F.st !== "all" && F.st !== "decide")) return "";
    pwLoad();   /* 완료 기준 · 만든 기록(5분 안엔 다시 안 읽음) */
    var L = hfList(), st = hfState(), N = 3, more = L.slice(N), mo = foldOpen("hfOpsMore", false);
    var h = '<section class="card hf-od" id="ops-decide" aria-labelledby="ops-decide-h"><h3 id="ops-decide-h">🖊 내가 정할 것' + (st === "ok" ? ' <span class="hf-n num">' + L.length + "</span>" : "") + "</h3>";
    if (st === "err") h += '<p class="small hf-warn" role="status">정할 것 일부를 못 읽어서 전체 수는 아직 몰라요. <button type="button" class="btn quiet" data-act="hfretry">다시 읽기</button></p>';
    else if (st === "load") h += '<p class="small muted" role="status">정할 것을 세는 중이에요…</p>';
    h += dcUndoBar();
    if (!L.length) return h + (st === "ok" ? '<p class="muted">지금 정할 것이 없어요</p>' : "") + "</section>";
    h += '<ul class="hf-its">' + L.slice(0, N).map(hfItem).join("") + "</ul>";
    /* 나머지는 펼쳤을 때만 그린다 — 줄거리를 채널마다 미리 받지 않게 */
    if (more.length) h += (mo ? '<ul class="hf-its hf-its2" id="hf-od-more">' + more.map(hfItem).join("") + "</ul>" : "") + '<button type="button" class="btn hf-morb" id="hf-od-b" data-act="hfmore" aria-expanded="' + mo + '">' + (mo ? "나머지 접기 ▴" : "나머지 " + (st === "ok" ? more.length + "개 " : "") + "보기 ▾") + "</button>";
    return h + "</section>";
  }

  /* 내 프로젝트 — 끝 · 전체는 프로젝트 탭 카드(olQuick)와 같은 셈. 지금 · 다음은 뒤로 둔 일(C · D) · 보류 · 앞 일을 기다리는 일을 뺀 첫 일 */
  function hfProjects() {
    var d = l3D(); if (!d) return "";
    pwLoad();
    var list = tasksAll();
    return '<section class="card hf-pj" id="hf-pj" aria-labelledby="hf-pj-h"><h2 id="hf-pj-h">내 프로젝트</h2><ul>' + L3.keys(d).map(function (k) {
      var mine = list.filter(function (t) { return l3SlotG(t.group) === k; }), fl = flowOf(mine), dn = fl.done.length;
      var ok = function (t) { return upFront(t) && !nxWait(t) && !adBlock(t); }, now = fl.doing.filter(ok)[0], nx = now || fl.todo.filter(ok)[0];
      var line = nx ? "<b>" + (now ? "지금:" : "다음:") + "</b> " + esc(noT(nx.title)) : !fl.all ? '<span class="muted">아직 등록한 일이 없어요</span>' : !fl.open ? '<span class="muted">등록한 일을 모두 끝냈어요</span>' : '<span class="muted">지금 바로 할 일은 없어요 · 미뤘거나 기다리는 일 ' + fl.open + "개</span>";
      return '<li><a href="#work/l3/' + encodeURIComponent(k) + '" data-l3="' + esc(k) + '"><span class="hf-ph"><b>' + esc(k) + '</b><span class="small muted hf-pc">' + (fl.all ? fl.all + "개 중 " + dn + "개 끝" : "0개") + '</span></span><span class="meter" aria-hidden="true"><i style="width:' + fl.pct + '%"></i></span><span class="hf-pn">' + line + "</span></a></li>";
    }).join("") + "</ul></section>";
  }

  function hfPrioLow(x) { var t = x.kind === "task" ? taskByName(x.title) : null; return !!t && !upFront(t); }
  /* 나머지 — 접어 두고, 누르면 예전 화면 그대로 */
  function hfRest() {
    var run = secInfo("run"), rec = secInfo("rec"), gl = cfGlance(), LB = S.ops && S.ops.ok ? hfBoard(S.ops.items) : null, rows = [];
    var row = function (ic, t, sub, n, href, lane) { return '<li><a href="' + href + '"' + (lane ? ' data-act="hflane" data-v="' + lane + '"' : "") + '><span aria-hidden="true">' + ic + '</span><span class="hf-rt"><b>' + t + '</b><span class="small muted">' + sub + '</span></span><span class="num hf-rn">' + esc(n) + '</span><span aria-hidden="true">→</span></a></li>'; };
    rows.push(row("▶", "오늘 할 일", "오늘 하기로 담은 일", run.run.n, "#today/run"));
    rows.push(row("🔁", "오늘 루틴 · 기록", "매일 하는 일 체크 · 기록 쓰기", rec.routine.n, "#today/routine"));
    rows.push(row("🎤", "할 일 말로 추가", "말하거나 적어서 담기", "", "#today/day"));
    rows.push(row("☀️", "제안에서 담기", "아침 제안 · 먼저 할 일에서 고르기", run.pick.n, "#today/pick"));
    if (LB) {
      var low = LB.by.do.filter(hfPrioLow).length;
      rows.push(row("✋", "직접 할 일", "내가 움직여야 하는 일" + (low ? " · 그중 " + low + "개는 나중에 해도 돼요" : ""), LB.n.do + "개", "#today/ops", "do"));
      rows.push(row("🤖", "AI가 준비하는 일", "AI가 만들었거나 맡고 있는 자료", LB.n.ai + "개", "#today/ops", "ai"));
      rows.push(row("📎", "참고자료", "볼 때만 보면 되는 것", LB.n.ref + "개", "#today/ops", "ref"));
    }
    var chk = [gl.ledger ? "답할 결산 " + gl.ledger : "", gl.reports ? "새 점검 " + gl.reports : "", gl.sched || gl.hookErr ? "예약 작업 문제 " + ((gl.sched || 0) + (gl.hookErr || 0)) : ""].filter(Boolean);
    rows.push(row("✅", "결산 · 점검 확인", chk.length ? esc(chk.join(" · ")) : "새로 볼 것 없음", gl.badge ? gl.badge + "개" : "", "#today/confirm"));
    rows.push(row("⚙", "설정 · 기록", "AI에게 맡긴 업무 전체 · 자동 진행 · 끝난 기록", "", "#today/ops", "all"));
    rows.push(row("⏰", "예약 작업", "정해진 시각에 저절로 도는 일", "", "#today/auto"));
    return '<div id="hf-rest">' + foldHtml("hfRest", "나머지 보기", '<ul class="hf-rest">' + rows.join("") + "</ul>" + appsHtml(), { cls: "hf-restf", extra: '<span class="small muted">할 일 · 자료 · 앱 · 설정</span>' }) + "</div>";
  }
  function viewFirst() { return '<div class="hf" id="today-first"><div class="hf-main">' + hprOne() + hfDecide() + hprCard() + hfOpsLine() + "</div>" + (S.main ? hfProjects() : emptyMain()) + hfRest() + "</div>"; }
  function hfFocus(key) {   /* key: 누른 단추가 사라졌으면 초점은 새 카드 제목으로 */
    var e = document.getElementById("hf-now"), t = document.getElementById("hf-now-h"); if (key && t) t.focus({ preventScroll: true }); if (e && e.getBoundingClientRect().top < 0) e.scrollIntoView({ block: "start" }); }
  function hfAct(act, t, ev) {
    if (act === "hfretry") { S.cwErr = ""; S.cwAt = 0; S.hfSetSt = {}; hfLoad(true); if (S.opsErr && typeof opsRefresh === "function") opsRefresh(); render(); return true; }
    if (act === "hfsum") { var k = t.getAttribute("data-k"); S.thOpen[k] = !S.thOpen[k]; render(); return true; }
    if (act === "hfmore") { S.thOpen.hfOpsMore = !S.thOpen.hfOpsMore; render(); if (!S.thOpen.hfOpsMore) { var od = document.getElementById("ops-decide"); if (od) od.scrollIntoView({ block: "start" }); } return true; }
    if (act === "hfstep") { var L = hfList(), i = HFIRST.at(L, S.hfCur) + Number(t.getAttribute("data-d")); if (L[i]) { S.hfCur = { id: L[i].id, i: i }; render(); var fb = document.activeElement; hfFocus(!fb || fb === document.body || fb.disabled); } return true; }
    if (act === "hfpick") { S.hfCur = { id: t.getAttribute("data-id"), i: 0 }; S.thOpen.hfAll = false; render(); hfFocus(true); return true; }
    if (act === "hflane") { S.opsF = { st: t.getAttribute("data-v"), proj: "*", q: "", mis: "" }; opsFSv(); if (ev) ev.preventDefault(); location.hash = "#today/ops"; return true; }
    return false;
  }
