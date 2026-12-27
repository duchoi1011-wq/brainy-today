  /* ---------- 📒 업무 학습 — 자세히 · 목록 표시 · 모아보기 (2026-12-25 동욱 「자동으로 일진행할때 단어와 학습장에 넣을 자료들도 미션 태스크에서 자세히 보기랑 보이게 해주고
     이번주 오늘 등 진행해서 넣음 자료를 보기좋게 볼수 있게도 정리해줘」) ----------
     · 업무 목록 줄 · 🎯 미션 요약 · 프로젝트 탭 태스크 줄 · 미션 머리: 학습 자료가 있으면 「📒 N」 하나(노트 + 낱말 · 같은 자료는 한 번).
     · 업무 자세히 · 프로젝트 탭 태스크 자세히: 학습 노트(제목 · 요점 · 상태 · 날짜 → 내 노트함) · 낱말(뜻 · 상태 · 날짜 → 체화 단어장) · 같은 자료가 붙은 다른 일.
     · 모아보기 #today/ops/learn/today · /week · /all — 업무 화면 머리 아래 한 줄에서 바로. 넣은 자료를 날짜 · 종류(노트 · 낱말)별로, 기존 · 넣을 예정 · 미확인은 따로.
       기간 · 합치기 계산은 home-ops-learn.js OPLN, 판 읽기는 home-ops.js OPS.learnNorm(읽기만 — 여기서 아무것도 쓰거나 보내지 않는다).
     · 프로젝트 탭 태스크 ↔ 업무 항목: 판의 태스크(kind task) 중 이름 열쇠(tkey)와 프로젝트가 같은 것만(오늘 추천 dayWaitOf 와 같은 짝짓기). 시험: tests/home/learn.cjs
     · 2026-12-25 1차 검수 보완: 미션 수 · 「📒 학습 자료 자세히」(기본 접힘)는 업무 판의 미션 소속(OPSM.index — home-ops-mis.js opsMisIdx)이 먼저라
       강의만 있는 미션 · 강의가 섞인 미션도 센다(OPLN.misIds). #today/ops 고른 미션 요약 · #work 단계별(olMisL) · 허브(misSecs) · 미션 칸(olMissions).
       모아보기는 위 「전체 · 노트 · 낱말」 칩으로 종류만 골라 보고(#today/ops/learn/<기간>/note|word), 자료당 연결 업무가 3개를 넘으면 나머지를 펼쳐 본다.
       폰(600 이하)은 머리 아래 📒 줄 대신 찾기 줄의 작은 「📒」 단추(첫 화면에 첫 결정 줄이 남게 — ops-board.mjs 3). */
  S.opsLearnErr = "";
  var LRN_RE = /^#today\/ops\/learn(?:\/(today|week|all))?(?:\/(note|word))?\/?$/;
  function learnOn() { return opsIsActive() && /^#today\/ops\/learn(\/|$)/.test(location.hash || ""); }
  function learnKind() { var m = LRN_RE.exec(location.hash || ""); return m && m[1] ? m[1] : "today"; }
  function learnType() { var m = LRN_RE.exec(location.hash || ""); return m && m[2] ? m[2] : ""; }
  function learnHref(k, t) { return "#today/ops/learn/" + (k || "today") + (t ? "/" + t : ""); }
  var learnMemo = { L: null, B: null, C: null };
  function learnCol() {
    var L = S.opsLearn, B = S.ops && S.ops.ok ? S.ops : null;
    if (!learnMemo.C || learnMemo.L !== L || learnMemo.B !== B) learnMemo = { L: L, B: B, C: OPLN.collect(L, B ? B.items : []) };
    return learnMemo.C;
  }
  function learnSt(e) { var s = OPLN.ST[e.status] || OPLN.ST.unknown; return e.old ? "" : '<span class="ops-pill lrn-st' + (s.tone ? " t-" + s.tone : "") + '" title="' + esc(s.help) + '">' + esc(s.label) + "</span>"; }
  function learnDate(e, R) { return e.date ? '<span class="small muted lrn-d">' + esc(OPLN.dayLabel(e.date, R ? R.today : "")) + "</span>" : ""; }
  /* 이 자료가 붙은 일 — skip 은 지금 보고 있는 일(「다른 일」만). 판에서 빠진 일은 링크 없이 */
  /* 3개를 넘으면 나머지는 「연결 업무 n개 더」로 펼쳐 본다(「외 n」으로 숨기지 않음) */
  var LRN_LMAX = 3;
  function learnLinkA(l) { return l.on ? '<a href="' + esc(opsHref(l.id)) + '">' + esc((l.project ? l.project + " › " : "") + l.title) + "</a>" : '<span class="muted">판에서 빠진 일</span>'; }
  function learnLinks(e, skip, fk) {
    var ls = e.links.filter(function (l) { return !skip || !skip[l.id]; }); if (!ls.length) return "";
    var show = ls.slice(0, LRN_LMAX), rest = ls.slice(LRN_LMAX);
    return '<p class="small lrn-lk"><span class="muted">' + (skip ? "같은 자료가 붙은 다른 일" : "연결된 업무") + (rest.length ? " " + ls.length + "개" : "") + "</span> " + show.map(learnLinkA).join('<span class="muted"> · </span>') + "</p>" +
      (rest.length ? foldHtml("lrnL:" + (fk || "v") + ":" + e.key, '<span class="small">연결 업무 ' + rest.length + "개 더</span>", '<ul class="small lrn-lkl">' + rest.map(function (l) { return "<li>" + learnLinkA(l) + "</li>"; }).join("") + "</ul>", { open: false, flat: true, cls: "lrn-lkm" }) : "");
  }
  function learnNoteLi(e, o) {
    return '<li class="lrn-e lrn-n"><p class="lrn-eh"><span class="lrn-k" aria-hidden="true">📒</span><b class="lrn-t">' + esc(e.title || "제목 없는 학습 노트") + "</b>" + learnSt(e) + learnDate(e, o.R) + "</p>" +
      (e.summary ? '<p class="small lrn-sum">' + esc(e.summary) + "</p>" : "") +
      '<p class="lrn-ea">' + (e.href ? '<a class="btn ops-btn" href="' + esc(e.href) + '">내 노트함에서 열기</a>' : '<span class="small muted">노트 주소가 아직 없어요 — 내 노트함에서 제목으로 찾아요</span>') + "</p>" + learnLinks(e, o.skip, o.fk) + "</li>";
  }
  function learnWordLi(e, o) {
    return '<li class="lrn-e lrn-w"><p class="lrn-eh"><a class="lrn-term" href="' + esc(e.href) + '" aria-label="체화 단어장에서 「' + esc(e.title) + '」 보기"><b>' + esc(e.title) + "</b></a>" +
      '<span class="lrn-mean">' + (e.summary ? esc(e.summary) : '<span class="muted">뜻 아직 없음</span>') + "</span>" + learnSt(e) + learnDate(e, o.R) + "</p>" + learnLinks(e, o.skip, o.fk) + "</li>";
  }
  /* 노트 · 낱말 목록 — 낱말이 많으면 앞 WMAX 개만 펴고 나머지는 접기 */
  var LRN_WMAX = 6;
  function learnLists(notes, words, o) {
    var h = "";
    if (notes.length) h += '<h5 class="lrn-h5">📒 학습 노트 <span class="num">' + notes.length + '</span></h5><ul class="lrn-l">' + notes.map(function (e) { return learnNoteLi(e, o); }).join("") + "</ul>";
    if (words.length) {
      var w1 = o.all ? words : words.slice(0, LRN_WMAX), w2 = o.all ? [] : words.slice(LRN_WMAX);
      h += '<h5 class="lrn-h5">🔤 낱말 <span class="num">' + words.length + '</span> <span class="small muted">누르면 체화 단어장</span></h5><ul class="lrn-l">' + w1.map(function (e) { return learnWordLi(e, o); }).join("") + "</ul>";
      if (w2.length) h += foldHtml("lrnW:" + (o.fk || ""), "낱말 " + w2.length + "개 더", '<ul class="lrn-l">' + w2.map(function (e) { return learnWordLi(e, o); }).join("") + "</ul>", { open: false, flat: true });
    }
    return h;
  }
  function learnCountText(P) {
    return [P.notes.length ? "노트 " + P.notes.length : "", P.words.length ? "낱말 " + P.words.length : "", P.added ? "넣음 " + P.added : ""].filter(Boolean).join(" · ");
  }
  var LRN_APPS = '<a class="btn quiet ops-btn" href="../notes/#today">📒 내 노트함</a><a class="btn quiet ops-btn" href="../vocab/#list?area=learn">🧠 체화 단어장 (학습)</a>';
  /* 자세히 · 태스크 자세히의 「📒 이 일 학습」 — ids 는 이 일의 업무 항목 id 들 */
  function learnBlock(ids, fk) {
    var C = learnCol(), P = OPLN.forIds(C, ids), skip = {}, R = OPLN.range("today", Date.now());
    ids.forEach(function (id) { skip[id] = 1; });
    var old = P.notes.concat(P.words).some(function (e) { return e.old; });
    var h = '<div class="lrn-bh"><h4>📒 이 일 학습</h4>' + (P.n ? '<span class="small muted">' + esc(learnCountText(P)) + "</span>" : "") + '<a class="small lrn-all" href="' + learnHref("today") + '">오늘 · 이번 주 모아보기 →</a></div>';
    if (P.n) h += learnLists(P.notes, P.words, { skip: skip, R: R, fk: fk }) + (old ? '<p class="small muted">옛 학습 판이라 넣은 날짜 · 상태가 없어요.</p>' : "");
    else h += '<p class="small muted">' + (S.opsLearn === null && !S.opsLearnErr ? "학습 판을 받는 중이에요…" : "이 일에 묶인 학습 노트 · 낱말이 아직 없어요 — 일반 학습 노트 · 단어장으로 가요.") + "</p>";
    return h + '<div class="ops-learn-r">' + LRN_APPS + "</div>";
  }
  function opsLearnHtml(x) { return '<div class="ops-learn" id="ops-learn-' + esc(x.id) + '">' + learnBlock([x.id], x.id) + "</div>"; }
  function learnPillHtml(P, what) {
    if (!P.n) return "";
    var t = "학습 자료 " + what + " — " + learnCountText(P);
    return '<span class="ops-pill lrn-pill" title="' + esc(t) + '" aria-label="' + esc(t) + '">📒 <span class="num">' + P.n + "</span></span>";
  }
  /* 업무 목록 줄 · 미션 요약 */
  function opsLearnRowPill(x) { return learnPillHtml(OPLN.forIds(learnCol(), [x.id]), "이 일"); }
  function opsLearnMisPill(ids) { return learnPillHtml(OPLN.forIds(learnCol(), ids), "이 미션"); }
  function opsLearnMisN(ids) { return OPLN.forIds(learnCol(), ids).n; }

  /* ---------- 프로젝트 탭 태스크 ↔ 업무 항목 ---------- */
  var learnTkMemo = { B: null, by: null };
  function learnTaskIds(t) {
    var B = S.ops && S.ops.ok ? S.ops : null; if (!t || !t.key || !B || typeof tkey !== "function") return [];
    var K = typeof nfKey === "function" ? nfKey : tkey;   /* 글자 조합(NFC · NFD)만 다른 이름도 짝 */
    if (learnTkMemo.B !== B) { var by = {}; B.items.forEach(function (x) { if (x.kind !== "task") return; var k = K(x.title); if (k) (by[k] = by[k] || []).push(x); }); learnTkMemo = { B: B, by: by }; }
    return (learnTkMemo.by[K(t.key)] || []).filter(function (x) {
      var pr = String(x.project || "").trim();
      if (!pr) return !t.raw && !t.proj;
      if (pr === t.raw || pr === t.proj) return true;
      if (!t.proj || typeof projOf !== "function") return false;
      var p = projOf(pr); return !!p && p.name === t.proj;
    }).map(function (x) { return x.id; });
  }
  function learnTaskPill(t) { var ids = learnTaskIds(t); return ids.length ? learnPillHtml(OPLN.forIds(learnCol(), ids), "이 태스크") : ""; }
  /* 프로젝트 탭 미션 하나(허브 n · 미션 이름 · 보관 여부 · 그 미션 태스크 전체) → 업무 항목 id. 업무 판 미션 소속 먼저(강의 포함) — OPLN.misIds */
  function learnMisIds(n, name, am, tasks) {
    if (!S.ops || !S.ops.ok) return [];
    var I = typeof opsMisIdx === "function" ? opsMisIdx() : null, tids = [];
    (tasks || []).forEach(function (t) { tids = tids.concat(learnTaskIds(t)); });
    var nm = String(name || "").trim(), same = function (ms) { return (ms || []).filter(function (m) { return m && m.name === nm; }).length; };
    var dup = !!nm && (am ? same(typeof archMissionsOf === "function" ? archMissionsOf(n) : []) : same(typeof missionsOf === "function" ? missionsOf(n) : [])) > 1;
    return OPLN.misIds(I && I.ready ? I : null, { proj: n, name: nm, arch: !!am, dup: dup, taskIds: tids,
      projOf: function (raw) { var p = typeof projOf === "function" ? projOf(raw) : null; return p ? p.name : ""; },
      itemOf: function (id) { return OPS.itemOf(S.ops, id); } });
  }
  function learnMisPill(n, name, am, tasks) { var ids = learnMisIds(n, name, am, tasks); return ids.length ? learnPillHtml(OPLN.forIds(learnCol(), ids), "이 미션") : ""; }
  /* 「📒 학습 자료 자세히」 — 기본 접힘. 머리 수 = 속 노트 · 낱말 수(같은 자료는 한 번). 자료가 없으면 안 그림 */
  function learnMisFold(ids, fk) {
    var P = OPLN.forIds(learnCol(), ids); if (!P.n) return "";
    var head = '📒 학습 자료 자세히 <span class="small muted">' + esc(learnCountText(P)) + "</span>";
    var body = learnLists(P.notes, P.words, { skip: null, R: OPLN.range("today", Date.now()), fk: "m:" + fk }) +
      '<p class="small lrn-mf-a"><a href="' + learnHref("week") + '">이번 주 모아보기 →</a></p>';
    return '<div class="lrn-mf">' + foldHtml("lrnM:" + fk, head, body, { open: false, flat: true }) + "</div>";
  }
  function learnMisFoldFor(n, name, am, tasks) { return learnMisFold(learnMisIds(n, name, am, tasks), n + ":" + (name ? (am ? "a:" : "m:") + name : "__none")); }
  /* 태스크 자세히(한눈에) 한 칸 — 업무 판에 그 태스크가 있고 학습 자료가 붙었을 때만 */
  function learnTaskHtml(t) {
    var ids = learnTaskIds(t); if (!ids.length || !OPLN.forIds(learnCol(), ids).n) return "";
    return '<div class="ops-learn tb-learn">' + learnBlock(ids, "t:" + t.key) + "</div>";
  }

  /* ---------- 업무 화면 머리 아래 한 줄 — 모아보기로 바로 ---------- */
  function learnGoHtml() {
    var C = learnCol(), c = C.ok ? OPLN.counts(C, Date.now()) : null;
    var a = function (k, n) { return '<a class="chip lrn-go-c" href="' + learnHref(k) + '">' + OPLN.KIND_LABEL[k] + (n != null ? ' <span class="num">' + n + "</span>" : "") + "</a>"; };
    var ph = !!(S.ops && S.ops.ok && S.ops.items.length);   /* 판이 있으면 폰은 이 줄 대신 찾기 줄 단추(learnGoBtn) */
    return '<nav class="lrn-go' + (ph ? " lrn-go-ph" : "") + '" id="lrn-go" aria-label="업무 학습 모아보기"><span class="lrn-go-h">📒 업무 학습</span>' +
      (c ? a("today", c.today) + a("week", c.week) + a("all", c.all) : '<a class="chip lrn-go-c" href="' + learnHref("today") + '">모아보기 →</a>') + "</nav>";
  }

  /* 찾기 줄의 작은 단추 — 🧩 스킬 옆. 2026-12-27 부터 폭과 상관없이 보임(머리 아래 줄은 업무 위 「⚙ 설정 · 기록 · 안내」 접기 안) */
  function learnGoBtn() {
    var C = learnCol(), c = C.ok ? OPLN.counts(C, Date.now()) : null, lab = "업무 학습 모아보기" + (c ? " — 오늘 넣음 " + c.today + " · 이번 주 " + c.week + " · 전체 " + c.all : "");
    return '<a class="btn ops-btn lrn-gob" href="' + learnHref(c && !c.today && c.week ? "week" : "today") + '" aria-label="' + esc(lab) + '" title="' + esc(lab) + '"><span aria-hidden="true">📒</span><span class="lrn-gob-t">학습</span>' + (c ? ' <span class="num">' + (c.today || c.week) + "</span>" : "") + "</a>";
  }

  /* ---------- 📒 모아보기 화면 #today/ops/learn/<today|week|all> ---------- */
  function viewOpsLearn() {
    var k = learnKind(), ty = learnType(), now = Date.now(), L = S.opsLearn, C = learnCol(), c = C.ok ? OPLN.counts(C, now, ty) : null;
    var h = '<div class="td-panel ops lrn" id="today-learn" role="tabpanel" aria-label="업무 학습 모아보기">';
    h += '<section class="ops-top"><div class="ops-th"><h2 class="ops-h">📒 업무 학습 모아보기' + (L && L.ok && L.updatedAt ? ' <span class="small muted ops-age">학습 판 ' + esc(opsTime(L.updatedAt)) + " 바뀜</span>" : "") + '</h2><span class="ops-th-acts"><a class="btn ops-btn" href="#today/ops">← 업무</a></span></div>' +
      '<p class="small muted">자동 진행이 내 노트함 · 체화 단어장에 넣은 자료를 날짜 · 종류별로 모았어요. 여러 일에 붙은 같은 자료는 한 번만 — 붙은 일은 자료 아래 링크로 가요.</p></section>';
    h += '<nav class="abil-tabs lrn-tabs" aria-label="기간">' + OPLN.KINDS.map(function (x) {
      return '<a class="chip abil-tab' + (k === x ? " on" : "") + '" href="' + learnHref(x, ty) + '"' + (k === x ? ' aria-current="page"' : "") + ">" + OPLN.KIND_LABEL[x] + (c ? ' <span class="num">' + c[x] + "</span>" : "") + "</a>";
    }).join("") + "</nav>";
    if (!C.ok) {
      var why = S.opsLearnErr ? "학습 판을 받지 못했어요 (" + S.opsLearnErr + ") — 연결되면 다시 떠요." : L === null ? "학습 판을 받는 중이에요…" : "아직 맥에서 업무 학습 판이 오지 않았어요 — 자동 진행이 학습 노트 · 낱말을 넣으면 여기 날짜별로 모여요.";
      return h + '<section class="card ops-empty lrn-empty"><p>' + esc(why) + '</p><div class="ops-learn-r">' + LRN_APPS + "</div></section></div>";
    }
    var V = OPLN.view(C, k, now, ty), any = C.notes.length + C.words.length, tc = OPLN.typeCounts(C, k, now), tl = OPLN.TYPE_LABEL[ty];
    if (!any) return h + '<section class="card ops-empty lrn-empty"><p><b>아직 업무에 붙은 학습 자료가 없어요.</b></p><p class="small muted">자동 진행이 일을 하며 학습 노트 · 낱말을 넣으면 여기 모여요.</p><div class="ops-learn-r">' + LRN_APPS + "</div></section></div>";
    if (C.legacy) h += '<p class="notice small lrn-old" role="status">이 학습 판은 옛 형식이라 넣은 날짜 · 상태가 없어요 — 모두 「전체」의 「날짜 · 상태 미확인」에 모았어요. 맥이 새 형식으로 올리면 날짜별로 나뉘어요.</p>';
    var info = [V.n.added ? "넣음 " + V.n.added : "넣음 0", V.n.existing ? "기존 " + V.n.existing : "", k === "all" && V.n.pending ? "넣을 예정 " + V.n.pending : "", k === "all" && V.n.unknown ? "미확인 " + V.n.unknown : ""].filter(Boolean).join(" · ");
    h += '<nav class="lrn-types" aria-label="종류 — 노트 · 낱말만 골라 보기">' + ["", "note", "word"].map(function (t) {
      var on = ty === t;
      return '<a class="chip lrn-ty' + (on ? " on" : "") + '" href="' + learnHref(k, t) + '"' + (on ? ' aria-current="true"' : "") + ">" + (t === "note" ? "📒 " : t === "word" ? "🔤 " : "") + OPLN.TYPE_LABEL[t] + ' <span class="num">' + tc[t] + "</span></a>";
    }).join("") + "</nav>";
    h += '<p class="lrn-range" role="status"><b>' + esc(V.label) + (ty ? " · " + tl + "만" : "") + '</b> <span class="small muted">' + esc(info) + "</span>" + (ty ? ' <a class="small" href="' + learnHref(k) + '">전체로</a>' : "") + "</p>";
    var o = { R: V.r, all: true, fk: "v" };
    if (V.days.length) h += V.days.map(function (d) {
      var n = d.notes.length + d.words.length;
      return '<section class="card lrn-day" aria-label="' + esc(d.label + " 넣은 자료 " + n + "개") + '"><h3 class="lrn-dh">' + esc(d.label) + ' <span class="small muted">넣음 <span class="num">' + n + "</span></span></h3>" + learnLists(d.notes, d.words, o) + "</section>";
    }).join("");
    else {
      var what = (ty ? tl : "학습 자료") + (ty === "word" ? "이" : "가");
      h += '<section class="card lrn-none"><p>' + esc(k === "today" ? "오늘 넣은 " + what + " 아직 없어요." : k === "week" ? "이번 주에 넣은 " + what + " 아직 없어요." : "날짜가 확인된 넣은 " + what + " 아직 없어요.") + "</p>" +
        (k !== "all" && c ? '<p class="small">' + (k === "today" && c.week ? '<a href="' + learnHref("week", ty) + '">이번 주 ' + c.week + "개 보기 →</a> " : "") + '<a href="' + learnHref("all", ty) + '">전체 ' + c.all + "개 보기 →</a></p>" : "") + "</section>";
    }
    var part = function (key, head, es) {
      if (!es.length) return "";
      var ns = es.filter(function (e) { return e.kind === "note"; }), ws = es.filter(function (e) { return e.kind === "word"; });
      return '<section class="card fcard lrn-sec">' + foldHtml("lrn:" + key + (ty ? ":" + ty : ""), head + ' <span class="pill">' + es.length + "</span>", learnLists(ns, ws, o), { open: false, flat: true }) + "</section>";
    };
    h += part("ex:" + k, k === "all" ? "🗂 기존 자료 — 전부터 있던 것" : "🗂 이 기간에 등록된 기존 자료", V.existing);
    if (k === "all") {
      h += part("pend", "⏳ 넣을 예정", V.pending);
      h += part("unk", "❔ 날짜 · 상태 미확인", V.unknown);
    } else if (V.n.pending || V.n.unknown) h += '<p class="small muted lrn-rest">' + esc([V.n.pending ? "넣을 예정 " + V.n.pending + "개" : "", V.n.unknown ? "날짜 · 상태 미확인 " + V.n.unknown + "개" : ""].filter(Boolean).join(" · ")) + ' — <a href="' + learnHref("all", ty) + '">전체에서 보기 →</a></p>';
    return h + '<div class="ops-learn-r lrn-apps">' + LRN_APPS + "</div></div>";
  }
