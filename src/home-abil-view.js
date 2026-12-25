  /* 🧩 스킬·에이전트 화면 (2026-12-25 — 계산 · 계약은 home-abil.js ABIL)
     주소 #today/ops/skills(목록) · /reco(추천) · /cand(후보·조합) · /log(변경내역) — 업무 현황 머리의 「🧩 스킬·에이전트」 줄에서 들어온다.
     읽는 것: ops.abil/main(맥이 올린 이름표 목록 · 읽기만) · marks/abil(내 관리 기록).
     목록은 이 화면이 열려 있을 때만 받는다(abilLoad) — 홈이 늘 받는 묶음(build.py colls)에도 실시간 구독에도 없다. 그래서 다른 화면에서는 목록을 내려받지도 읽어 들이지도 거르지도 않는다.
       받는 때: 처음 열 때 · 받은 지 30분이 지나 다시 볼 때 · 실패 뒤(30초부터 간격을 벌려) · 「🔄 다시 받기」. 받는 중엔 겹쳐 받지 않고, 늦게 온 옛 답 · 로그인 화면이 뜬 뒤의 답은 버린다(판정 ABIL.loadWhy).
       맥이 새 목록을 올려도 저절로 오지 않는다(맥은 하루 한 번 올린다) — 「다시 받기」나 30분 뒤 다시 볼 때 온다.
     내 관리 기록은 홈이 원래 받는 marks 묶음에 실려 온다 — 받아만 두고, 읽어 들이기(ABIL.mgNorm)는 이 화면을 그릴 때 한다(abilMgUse).
     쓰는 것: marks/abil 하나뿐 — 서버에서 지금 값을 읽고(BRAINY.read) → 고치고(ABIL.apply) → 그 판이 그대로일 때만 쓴다(BRAINY.put). 서버에 들어간 뒤에만 화면을 바꾼다.
     하지 않는 것: 실행 · 설치 · AI 호출 · 맥으로 명령 보내기(ops.cmd 를 쓰지 않는다). 추천은 규칙으로만 고르고 어디에도 자동으로 넣지 않는다.
     상태(기존 선별 · 검토 필요 · 승인 · 검토 중 · 보류 · 차단)는 홈 추천에만 쓰는 기록이다 — 맥에서의 설치 · 실행 · 차단과 따로라는 것을 화면에 적어 둔다. */
  S.abCat = null; S.abCatRead = false; S.abCatErr = ""; S.abRefreshing = false; S.abCatAt = 0; S.abCatTry = 0; S.abCatFails = 0; S.abGuardOpen = false;
  var abilGen = 0, abilMgLast = null;   /* 받기 번호(늦게 온 옛 답을 가린다) · 아직 읽어 들이지 않은 관리 기록 */
  S.abMg = ABIL.mgNorm(null); S.abMgReady = false; S.abMgErr = ""; S.abMgNewer = false; S.abBusy = false; S.abMsg = null;
  S.abF = (function () { var f = ABIL.fNorm(lsGet("brainy-abil-f", null)); f.q = ""; return f; })();
  S.abShow = 40; S.abLogN = 30; S.abOpen = ""; S.abSit = ""; S.abSitQ = ""; S.abMemo = {}; S.abDel = "";
  S.abForm = abilFormNorm(lsGet("brainy-abil-form", null));
  var ABIL_RE = /^#today\/ops\/skills(?:\/(reco|cand|log))?\/?$/;
  function abilOn() { return opsIsActive() && /^#today\/ops\/skills(\/|$)/.test(location.hash || ""); }
  function abilTab() { var m = ABIL_RE.exec(location.hash || ""); return m && m[1] ? m[1] : "list"; }
  function abilHref(tab) { return "#today/ops/skills" + (tab && tab !== "list" ? "/" + tab : ""); }
  /* 업무 현황에서 들어오는 곳 — 판이 있으면 찾기 줄 오른쪽 단추(폰은 「🧩 스킬」 · 320 은 그림만), 판이 없으면 머리 아래 한 줄 */
  function abilGoHtml(row) {
    return '<a class="btn ops-btn abil-go' + (row ? " row" : "") + '" id="abil-go" href="#today/ops/skills" aria-label="스킬·에이전트 — 목록 · 추천 · 후보 관리 열기" title="스킬·에이전트 — 목록 · 추천 · 후보 관리">' +
      '<span aria-hidden="true">🧩</span><span class="abil-go-t">스킬<span class="abil-go-w">·에이전트</span></span>' + (row ? '<span class="small muted abil-go-s">목록 · 추천 · 후보 관리</span><span class="abil-go-x" aria-hidden="true">→</span>' : "") + "</a>";
  }
  function abilGo(tab) { var h = abilHref(tab); if (location.hash !== h) location.hash = h; else render(); }
  function abilMgSnap(s) { if (!(s.metadata && s.metadata.fromCache)) { S.abMgReady = true; S.abMgErr = ""; } if (S.abBusy) return; abilMgLast = s; if (abilOn()) { abilMgUse(); softRender(); } }
  function abilMgUse() { var s = abilMgLast; if (!s) return; abilMgLast = null; var d = s.exists ? s.data() : null; S.abMgNewer = ABIL.mgNewer(d); S.abMg = ABIL.mgNorm(d); }
  /* 목록 받기 — 이 화면이 열려 있을 때만(ABIL.loadWhy). 받기 시작했으면 true. 화면은 부른 쪽이 그린다 */
  function abilGate() { var g = document.getElementById("gate"); return !!g && !g.hidden; }   /* 로그인 화면이 떠 있음(로그아웃 · 주인 아님) */
  function abilForget() { abilGen++; S.abCat = null; S.abCatRead = false; S.abCatErr = ""; S.abRefreshing = false; S.abCatAt = 0; S.abCatTry = 0; S.abCatFails = 0; }   /* 받는 중이던 답도 버린다(번호를 올림) */
  function abilLoad(force) {
    if (!S.db || !window.BRAINY || !window.BRAINY.fetch) return false;
    if (abilGate()) { abilForget(); return false; }   /* 로그아웃 — 받아 둔 목록을 버리고 받지 않는다 */
    var t0 = Date.now();
    if (!ABIL.loadWhy({ on: abilOn(), busy: S.abRefreshing, visible: document.visibilityState !== "hidden", force: !!force, at: S.abCatAt, tryAt: S.abCatTry, fails: S.abCatFails }, t0)) return false;
    var gen = ++abilGen; S.abRefreshing = true; S.abCatTry = t0;
    function bad(why) { S.abRefreshing = false; S.abCatFails++; S.abCatErr = why; if (abilOn()) softRender(); }
    setTimeout(function () { if (gen === abilGen && S.abRefreshing) bad("시간 안에 받지 못함"); }, ABIL.CAT_WAIT);   /* 답이 안 와도 「받는 중」에 묶이지 않게 — 그 뒤에 온 답은 새로 받기 전이면 받아 쓴다 */
    window.BRAINY.fetch("ops.abil/main").then(function (d) {
      if (gen !== abilGen) return;   /* 늦게 온 옛 답 — 새로 받기 시작했거나 로그아웃으로 버린 것 */
      if (abilGate()) { abilForget(); return; }   /* 받는 사이 로그아웃 — 화면에 싣지 않는다 */
      S.abRefreshing = false; S.abCatFails = 0; S.abCatErr = ""; S.abCatRead = true; S.abCatAt = Date.now(); S.abCat = ABIL.catNorm(d);
      if (abilOn()) softRender();
    }, function (e) { if (gen !== abilGen || !S.abRefreshing) return; if (abilGate()) abilForget(); else bad((e && (e.code || e.message)) || "연결 확인"); });
    return true;
  }
  function abilWake() { if (document.visibilityState !== "hidden" && abilOn() && abilLoad()) softRender(); }   /* 다른 탭에 갔다 돌아왔을 때 — 화면이 열려 있고 받은 지 오래면 */
  document.addEventListener("visibilitychange", abilWake); window.addEventListener("focus", abilWake);
  function abilFormNorm(d) {
    if (!d || typeof d !== "object") return null;
    return { id: typeof d.id === "string" ? d.id : "", kind: ABIL.CKINDS[d.kind] ? d.kind : "skill", name: typeof d.name === "string" ? d.name.slice(0, ABIL.MAX_CNAME) : "", memo: typeof d.memo === "string" ? d.memo.slice(0, ABIL.MAX_MEMO) : "",
      parts: (Array.isArray(d.parts) ? d.parts : []).filter(function (k, i, a) { return typeof k === "string" && ABIL.KEY_RE.test(k) && a.indexOf(k) === i; }).slice(0, ABIL.MAX_PARTS) };
  }
  function abilFormSave() { lsPut("brainy-abil-form", S.abForm); }
  function abilFSave() { lsPut("brainy-abil-f", { kind: S.abF.kind, src: S.abF.src, tool: S.abF.tool, st: S.abF.st }); }
  function abilWhyNo() {
    if (!S.db) return "연결을 기다리는 중이에요";
    if (S.readOnly) return "이 계정은 보기만 할 수 있어요";
    if (!opsStore()) return "저장 받침이 없어요 — 새로 고쳐 주세요";
    if (!S.abMgReady) return "내 관리 기록을 서버에서 읽는 중이에요 — 읽은 뒤에 눌러 주세요";
    if (S.abMgNewer) return "관리 기록이 이 화면보다 새 판이에요 — 앱을 새로 고친 뒤 다시 해 주세요";
    if (S.abBusy) return "저장하는 중이에요";
    return "";
  }
  function abilCan() { return !abilWhyNo(); }
  /* 저장 — 서버 값 읽기 → 고치기 → 그 판일 때만 쓰기. 실패면 화면은 그대로(서버가 준 최신 기록만 반영) */
  function abilDo(a, at, okMsg, then) {
    var why = abilWhyNo();
    if (why) { S.abMsg = { at: at, t: why, err: true }; render(); return; }
    var st = opsStore(); S.abBusy = true; S.abMsg = null; render();
    st.read("marks/abil").then(function (r) {
      if (ABIL.mgNewer(r.data)) { S.abMgNewer = true; var en = new Error("관리 기록이 이 화면보다 새 판이에요 — 앱을 새로 고친 뒤 다시 해 주세요"); en.code = "nochange"; throw en; }
      var cur = ABIL.mgNorm(r.data), res = ABIL.apply(cur, a, Date.now(), S.abCat);
      if (!res.ok) { var e = new Error(res.why); e.code = "nochange"; e.cur = cur; throw e; }
      return st.put("marks/abil", res.mg, r.at).then(function () { return res.mg; });
    }).then(function (mg) {
      S.abBusy = false; S.abMg = mg; S.abMsg = { at: at, t: okMsg, undo: a.t !== "undo" && !!mg.undo };
      if (then) then(mg); render();
    }, function (e) {
      S.abBusy = false;
      var code = (e && e.code) || "연결 확인";
      if (code === "nochange") { if (e.cur) S.abMg = e.cur; S.abMsg = { at: at, t: e.message, err: true }; render(); return; }
      S.abMsg = { at: at, t: code === "conflict" ? "다른 곳에서 먼저 바뀌어 저장하지 않았어요 — 최신 기록을 다시 받았으니 한 번 더 눌러 주세요." : "저장하지 못했어요 (" + code + ") — 화면은 그대로예요. 잠시 뒤 다시 눌러 주세요.", err: true };
      render();
      if (code === "conflict") st.read("marks/abil").then(function (r) { if (!S.abBusy) { S.abMg = ABIL.mgNorm(r.data); render(); } }, function () {});
    });
  }
  function abilRefresh() { if (abilLoad(true)) render(); }
  function abilMsgAt(at) {
    var M = S.abMsg; if (!M || M.at !== at) return "";
    return '<p class="dq-msg abil-msg' + (M.err ? " err" : "") + '" role="status">' + esc(M.t) + (M.undo && S.abMg.undo ? ' <button type="button" class="btn quiet abil-btn" data-act="abilundo" data-at="' + esc(at) + '"' + (abilCan() ? "" : " disabled") + ">되돌리기</button>" : "") + "</p>";
  }
  function abilPill(st) { var s = ABIL.ST[st]; return '<span class="ops-pill' + (s.tone ? " t-" + s.tone : "") + '">' + esc(s.label) + "</span>"; }
  function abilSel(attr, id, name, cur, map, keys, label, off) {
    return '<label class="abil-sl"><span class="small muted">' + esc(label) + '</span><select ' + attr + '="' + esc(name) + '" data-k="' + esc(id) + '"' + (off ? " disabled" : "") + ">" + keys.map(function (k) {
      return '<option value="' + esc(k) + '"' + (k === cur ? " selected" : "") + ">" + esc(typeof map[k] === "string" ? map[k] : map[k].label) + "</option>";
    }).join("") + "</select></label>";
  }
  function abilName(key) { var it = ABIL.itemOf(S.abCat, key); return it ? it.name : key.slice(key.indexOf(":") + 1); }

  /* ---------- 화면 ---------- */
  function viewAbil() {
    abilMgUse(); abilLoad();
    var tab = abilTab(), C = S.abCat, mg = S.abMg, now = Date.now();
    var h = '<div class="td-panel ops abil" id="today-abil" role="tabpanel" aria-label="스킬·에이전트">';
    h += abilTop(C, now);
    var tabs = [["list", "목록", C && C.ok ? C.items.length : null], ["reco", "추천", null], ["cand", "후보·조합", mg.cands.length], ["log", "변경내역", null]];
    h += '<nav class="abil-tabs" aria-label="스킬·에이전트 보기">' + tabs.map(function (t) {
      return '<a class="chip abil-tab' + (tab === t[0] ? " on" : "") + '" href="' + abilHref(t[0]) + '"' + (tab === t[0] ? ' aria-current="page"' : "") + ">" + t[1] + (t[2] != null ? ' <span class="num">' + t[2] + "</span>" : "") + "</a>";
    }).join("") + "</nav>";
    h += abilMsgAt("*");
    if (tab === "cand") h += abilCandView(C, mg, now);
    else if (tab === "log") h += abilLogView(C, mg, now);
    else if (!C || !C.ok) h += abilEmpty(C);
    else h += tab === "reco" ? abilRecoView(C, mg) : abilListView(C, mg);
    return h + "</div>";
  }
  function abilTop(C, now) {
    var conn = opsConn(), age = C && C.ok && C.updatedAt ? "맥 목록 " + ABIL.day(C.updatedAt) + " 바뀜 · " + ABIL.ago(now - C.updatedAt) : S.abCatRead ? "맥 목록 없음" : S.abCatErr ? "목록을 받지 못했어요" : "목록 받는 중…";
    var h = '<section class="ops-top abil-top"><div class="ops-th"><h2 class="ops-h">🧩 스킬·에이전트 <span class="small muted ops-age" id="abil-age">' + esc(age) + "</span></h2>";
    h += '<span class="ops-th-acts"><a class="btn ops-btn" href="#today/ops">← 업무 현황</a><button type="button" class="btn ops-btn" data-act="abilrefresh" aria-label="스킬·에이전트 목록 지금 다시 받기"' + (S.abRefreshing || !S.db ? " disabled" : "") + ">" + (S.abRefreshing ? "받는 중…" : "🔄 다시 받기") + "</button></span></div>";
    h += '<p class="small muted abil-what">여기서는 <b>목록 보기 · 추천 · 관리 기록</b>만 해요. 실행 · 설치 · AI 호출은 하지 않아요 — 상태를 바꿔도 맥의 파일은 그대로예요. 여기 상태는 홈 추천에만 쓰는 기록이라, 맥에서 깔려 있는지 · 돌 수 있는지 · 막혀 있는지와는 따로예요.</p>';
    var warns = [];
    if (conn.off) warns.push("⚠ " + conn.t);
    if (S.abCatErr) warns.push("⚠ 서버가 목록을 주지 않았어요 (" + S.abCatErr + ") — " + (S.abCatAt ? "보이는 것은 " + ABIL.ago(now - S.abCatAt) + "에 받은 이전 자료예요." : "「🔄 다시 받기」를 눌러 주세요."));
    if (S.abMgErr) warns.push("⚠ 내 관리 기록을 읽지 못했어요 (" + S.abMgErr + ") — 읽기 전엔 저장 단추가 꺼져 있어요.");
    else if (!S.abMgReady && S.db) warns.push("내 관리 기록을 서버에서 읽는 중 — 읽기 전엔 저장 단추를 꺼 둬요(다른 기기 기록을 덮지 않게).");
    if (S.abMgNewer) warns.push("⚠ 내 관리 기록이 이 화면보다 새 판이에요 — 보기만 되고 저장은 꺼 둬요. 앱을 새로 고쳐 주세요.");
    if (C && C.ok && C.dropped) warns.push("목록에서 모양이 틀린 줄 " + C.dropped + "개는 뺐어요.");
    if (C && C.ok && C.missing.length) warns.push("⚠ 맥에서 찾지 못한 출처: " + C.missing.map(function (s) { return ABIL.SRC[s]; }).join(" · ") + " — 그 출처는 목록에 없어요.");
    if (C && C.ok && C.updatedAt && now - C.updatedAt > 14 * 86400000) warns.push("목록이 " + ABIL.ago(now - C.updatedAt) + "부터 그대로예요 — 맥은 바뀐 때만 올려요. 그동안 바뀐 게 없거나 올리기가 돌지 않았을 수 있어요.");
    if (S.readOnly) warns.push("이 계정은 보기만 할 수 있어요.");
    if (warns.length) h += '<ul class="ops-warns" role="status">' + warns.map(function (w) { return "<li" + (/^⚠/.test(w) ? ' class="warn"' : "") + ">" + esc(w) + "</li>"; }).join("") + "</ul>";
    return h + "</section>";
  }
  function abilEmpty(C) {
    if (!S.abCatRead && !S.abCatErr) return '<section class="card ops-empty"><p><b>목록을 받는 중이에요…</b></p></section>';
    if (!S.abCatRead) return '<section class="card ops-empty"><p><b>목록을 받지 못했어요.</b></p><p class="small muted">연결을 확인한 뒤 위의 「🔄 다시 받기」를 눌러 주세요. 잠시 뒤 이 화면을 다시 보면 한 번 더 받아 봐요. 후보 등록과 변경내역은 지금도 쓸 수 있어요.</p></section>';
    if (C && C.why === "shape") return '<section class="card ops-empty"><p><b>목록 모양이 달라 읽지 못했어요.</b></p><p class="small muted">맥이 올린 목록과 이 화면의 약속(판 번호)이 달라요 — 앱이나 맥 수집기 중 한쪽이 옛 판이에요.</p></section>';
    return '<section class="card ops-empty"><p><b>아직 맥이 목록을 올리지 않았어요.</b></p><p class="small muted">맥에서 스킬·에이전트 이름표 목록을 한 번 올리면 여기에 떠요(본문은 올리지 않고 이름 · 종류 · 출처 · 판만). 후보 등록과 변경내역은 지금도 쓸 수 있어요.</p></section>';
  }

  /* ---------- 목록 ---------- */
  function abilFilters(C, mg) {
    var F = S.abF, fk = ABIL.facet(C, F, mg, "kind"), fs = ABIL.facet(C, F, mg, "src"), ft = ABIL.facet(C, F, mg, "tool"), fst = ABIL.facet(C, F, mg, "st");
    var chip = function (v, label, n) { var on = F.kind === v; return '<button type="button" class="chip ops-chip abil-chip" data-act="abilkind" data-v="' + v + '" aria-pressed="' + on + '">' + esc(label) + ' <span class="num">' + (n || 0) + "</span></button>"; };
    var opt = function (v, label, n, cur) { return '<option value="' + v + '"' + (cur === v ? " selected" : "") + ">" + esc(label) + " (" + (n || 0) + ")</option>"; };
    var h = '<div class="chips ops-chips abil-kinds" role="group" aria-label="종류">' + chip("*", "전체", fk["*"]) + Object.keys(ABIL.KINDS).map(function (k) { return chip(k, ABIL.KINDS[k], fk[k]); }).join("") + "</div>";
    h += '<div class="abil-sels">';
    h += '<label class="sr" for="abil-fs">출처</label><select id="abil-fs" data-abf="src">' + opt("*", "모든 출처", fs["*"], F.src) + ABIL.SRC_ORDER.map(function (s) { return opt(s, ABIL.SRC[s], fs[s], F.src); }).join("") + "</select>";
    h += '<label class="sr" for="abil-ft">도구 연결</label><select id="abil-ft" data-abf="tool">' + opt("*", "도구 전체", ft["*"], F.tool) + opt("on", "도구에 연결됨", ft.on, F.tool) + opt("none", "연결 안 됨", ft.none, F.tool) + "</select>";
    h += '<label class="sr" for="abil-fst">상태</label><select id="abil-fst" data-abf="st">' + opt("*", "모든 상태", fst["*"], F.st) + ["base", "ok", "need", "review", "hold", "block", "list"].map(function (s) { return opt(s, ABIL.ST[s].label, fst[s], F.st); }).join("") + "</select>";
    return h + "</div>";
  }
  function abilCount(n, all) {
    return (ABIL.fOn(S.abF) ? "거른 결과 " + n + "개 / 모두 " + all + "개" + ' <button type="button" class="btn quiet ops-clear abil-btn" data-act="abilclear">거르기 풀기</button>' : "모두 " + all + "개") + ' <span class="muted">· 같은 이름은 한 줄로 합쳤어요</span>';
  }
  function abilRows(L, mg) {
    if (!L.length) return '<p class="ops-none">조건에 맞는 항목이 없어요. <button type="button" class="btn quiet abil-btn" data-act="abilclear">거르기 풀기</button></p>';
    var show = L.slice(0, S.abShow);
    if (S.abOpen && !show.some(function (x) { return x.key === S.abOpen; })) { var o = L.filter(function (x) { return x.key === S.abOpen; })[0]; if (o) show.unshift(o); }
    return '<ul class="abil-rows">' + show.map(function (it) { return abilRow(it, mg); }).join("") + "</ul>" +
      (L.length > show.length ? '<p class="abil-more"><button type="button" class="btn abil-btn" data-act="abilmore">더 보기 — ' + show.length + " / " + L.length + "</button></p>" : "");
  }
  /* ECC 공개판 주간 확인 — 출처 표 아래 작은 안내(수 · 확인한 때 · 미확인 · 설치 아님). 판정 · 글은 ABIL.weekNote, 여기서는 그리기만 한다 */
  function abilWeekHtml(C, now) {
    var W = ABIL.weekNote(C, now); if (!W) return "";
    var h = '<p class="small abil-week" id="abil-week"><b>ECC 공개판 견주기</b> ' + (W.tag ? '<span class="ops-tag t-warn">' + esc(W.tag) + "</span>" : "") + esc(W.head) + "</p>";
    if (W.rows.length) h += '<ul class="abil-srcl small" aria-label="ECC 공개판과 견준 수">' + W.rows.map(function (r) { return "<li><b>" + esc(r.label) + "</b> " + esc(r.text) + ' <span class="muted">(' + esc(r.sub) + ")</span></li>"; }).join("") + "</ul>";
    if (W.warn) h += '<p class="small warn-t" role="status">⚠ ' + esc(W.warn) + "</p>";
    return h + '<p class="small muted">' + esc(W.notes.concat(W.foot).join(" ")) + "</p>";
  }
  function abilListView(C, mg) {
    var L = ABIL.filter(C, S.abF, mg);
    var src = ABIL.srcLine(C).filter(function (s) { return s.n; }).map(function (s) { return "<li><b>" + esc(s.label) + "</b> " + s.n + ' <span class="muted">(' + esc(s.text) + ")</span></li>"; }).join("");
    var h = '<section class="abil-src" aria-label="출처별 수"><ul class="abil-srcl small">' + src + "</ul>" +
      '<p class="small muted">출처별 수는 합치기 전이에요' + (C.ecc && (C.ecc.ver || C.ecc.rev) ? " · ECC 판 " + esc([C.ecc.ver, C.ecc.rev].filter(Boolean).join(" · ")) : "") + ".</p>" + abilWeekHtml(C, Date.now()) + "</section>";
    h += '<div class="ops-bar abil-bar"><div class="ops-find"><label class="sr" for="abil-q">찾기</label><input id="abil-q" type="search" data-ab="q" placeholder="찾기 — 이름 · 갈래 · 출처" value="' + esc(S.abF.q) + '" autocomplete="off"></div>';
    h += '<div id="abil-fl">' + abilFilters(C, mg) + "</div></div>";
    h += '<p class="small muted ops-n" id="abil-n" role="status">' + abilCount(L.length, C.items.length) + "</p>";
    /* 방금 바꾼 항목이 지금 거르기에서 빠지면(예: 「보류」만 보다가 승인으로) 줄과 함께 안내가 사라진다 — 그때는 목록 위에 안내를 남긴다 */
    var M = S.abMsg, gone = M && ABIL.KEY_RE.test(M.at) && !L.some(function (x) { return x.key === M.at; });
    if (M && ABIL.KEY_RE.test(M.at) && (gone || S.abOpen !== M.at)) h += abilMsgAt(M.at) + (gone ? '<p class="small muted abil-gone">방금 바꾼 「' + esc(abilName(M.at)) + "」은(는) 지금 거르기에 맞지 않아 목록에서 빠졌어요.</p>" : "");
    return h + '<div class="abil-list" id="abil-list">' + abilRows(L, mg) + "</div>";
  }
  function abilListOnly() {
    var C = S.abCat; if (!C || !C.ok) return;
    var L = ABIL.filter(C, S.abF, S.abMg), a = document.getElementById("abil-list"), n = document.getElementById("abil-n"), f = document.getElementById("abil-fl");
    if (a) a.innerHTML = abilRows(L, S.abMg);
    if (n) n.innerHTML = abilCount(L.length, C.items.length);
    if (f) f.innerHTML = abilFilters(C, S.abMg);
  }
  function abilRow(it, mg) {
    var v = ABIL.view(it, mg), open = S.abOpen === it.key;
    var meta = [ABIL.KINDS[it.kind], ABIL.SRC[it.src] + (it.also.length ? " +" + it.also.length : ""), it.tool === "none" ? "연결 안 됨" : ABIL.TOOL[it.tool]];
    var flags = (v.stStale ? '<span class="ops-tag t-warn">판 바뀜</span>' : "") + (v.chk !== "none" ? '<span class="ops-tag t-' + (v.chk === "fail" ? "warn" : "good") + '">' + ABIL.CHK[v.chk] + (v.chkStale ? "(이전 판)" : "") + "</span>" : "") + (v.cost === "paid" ? '<span class="ops-tag t-warn">유료 호출</span>' : "") +
      (!v.reco ? '<span class="ops-tag">추천 끔</span>' : "") + (v.memo ? '<span class="ops-tag">메모</span>' : "");
    return '<li class="abil-i' + (open ? " open" : "") + '"><button type="button" class="abil-head" data-act="abilopen" data-k="' + esc(it.key) + '" aria-expanded="' + open + '">' +
      '<span class="abil-nm">' + esc(it.name) + '</span><span class="abil-st">' + abilPill(v.st) + '</span><span class="abil-meta small muted">' + esc(meta.join(" · ")) + (flags ? " " + flags : "") + "</span></button>" +
      (open ? abilDetail(it, v) : "") + "</li>";
  }
  function abilDetail(it, v) {
    var can = abilCan(), vault = it.src === "common" || it.src === "pick", why = ABIL.recoWhyNot(it, S.abMg), k = esc(it.key);
    var memo = S.abMemo[it.key] != null ? S.abMemo[it.key] : v.memo;
    var dl = [["출처", ABIL.SRC[it.src] + (it.also.length ? " (같은 이름: " + it.also.map(function (s) { return ABIL.SRC[s]; }).join(" · ") + ")" : "")],
      ["갈래", it.group || "-"], ["판", (it.rev || "읽지 않음") + (it.date ? " · " + it.date + " 바뀜" : "")],
      ["쓰는 법", it.tool === "none" ? "어느 도구에도 연결돼 있지 않아요 — 쓰려면 설치가 따로 필요해요(여기서는 설치하지 않아요)" : ABIL.TOOL[it.tool] + " " + ABIL.howTo(it)],
      ["추천", why ? "추천에 안 나와요 — " + why : "추천 대상이에요"]];
    var h = '<div class="abil-d"><dl class="abil-dl">' + dl.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>";
    h += '<div class="abil-set" role="group" aria-label="상태 — 기록만 바뀌어요">' + ABIL.MARK_ST.map(function (s) {
      return '<button type="button" class="btn abil-btn' + (v.st === s ? " primary" : "") + '" data-act="abilst" data-k="' + k + '" data-v="' + s + '" aria-pressed="' + (v.st === s) + '"' + (can ? "" : " disabled") + ">" + ABIL.ST[s].label + "</button>";
    }).join("") + (v.stMine ? '<button type="button" class="btn quiet abil-btn" data-act="abilst" data-k="' + k + '" data-v=""' + (can ? "" : " disabled") + ">기본(" + ABIL.ST[ABIL.defSt(it)].label + ")으로</button>" : "") + "</div>";
    h += '<p class="small abil-why">' + esc(ABIL.stNote(it, S.abMg)) + "</p>";
    h += '<p class="small muted">상태는 홈 추천에만 쓰는 기록이에요 — 「승인」해도 깔리지 않고 「차단」해도 맥에서 실행이 막히지 않아요.' + (vault ? "" : " 설치는 따로 해야 하고, 추천에는 볼트 선별본만 나와요.") + "</p>";
    h += '<div class="abil-sel">' + abilSel("data-abs", it.key, "chk", v.chk, ABIL.CHK, ["none", "pass", "fail"], "검사(내가 적음)", !can) + abilSel("data-abs", it.key, "cost", v.cost, ABIL.COST, ["unknown", "none", "sub", "paid"], "비용(내가 적음)", !can);
    if (vault && it.kind !== "command") h += '<button type="button" class="btn abil-btn abil-sw" role="switch" aria-checked="' + v.reco + '" data-act="abilreco" data-k="' + k + '"' + (can ? "" : " disabled") + ">" + (v.reco ? "추천에 나옴 — 끄기" : "추천 꺼짐 — 켜기") + "</button>";
    h += "</div>";
    h += '<div class="abil-memo"><label class="small muted" for="abil-memo">메모</label><textarea id="abil-memo" class="grow" rows="2" maxlength="' + ABIL.MAX_MEMO + '" data-ab="memo" data-k="' + k + '" placeholder="왜 보류했는지 · 어디에 쓰는지">' + esc(memo) + "</textarea>" +
      '<div class="row end"><button type="button" class="btn abil-btn" data-act="abilpart" data-k="' + k + '">＋ 조합 후보에 담기</button><button type="button" class="btn abil-btn" data-act="abilmemo" data-k="' + k + '"' + (can ? "" : " disabled") + ">메모 저장</button></div></div>";
    return h + abilMsgAt(it.key) + "</div>";
  }

  /* ---------- 추천 — 볼트의 기존 선별 · 지금 판에 승인한 것에서 규칙으로 최대 3개. AI 0 · 자동 삽입 없음 ---------- */
  function abilRecoList(C, mg) {
    var R = ABIL.recommend(C, mg, S.abSit, S.abSitQ);
    if (R.off) return '<p class="ops-none">추천을 꺼 뒀어요. 켜면 추천 대상 ' + R.pool + "개(기존 선별 · 내가 승인한 것) 가운데 골라요.</p>";
    if (R.need) return '<p class="ops-none">상황을 고르거나 찾는 말을 적으면, 추천 대상 ' + R.pool + "개(기존 선별 · 내가 승인한 것) 가운데 최대 " + ABIL.MAX_RECO + "개를 골라요.</p>";
    if (!R.list.length) return '<p class="ops-none">이 상황에 맞는 선별본을 찾지 못했어요 — 다른 상황이나 낱말로 해 보세요. (억지로 채우지 않아요)</p>';
    return '<ol class="abil-recos">' + R.list.map(function (r) {
      var it = r.item, k = esc(it.key);
      return '<li class="card abil-reco"><div class="abil-rh"><b class="abil-nm">' + esc(it.name) + '</b> <span class="ops-tag">' + ABIL.KINDS[it.kind] + '</span><span class="ops-tag">' + ABIL.SRC[it.src] + '</span><span class="ops-tag abil-rst">' + ABIL.ST[ABIL.view(it, mg).st].label + "</span></div>" +
        '<p class="small"><span class="muted">고른 까닭 ·</span> ' + esc(r.why.join(" · ")) + "</p>" +
        '<p class="small"><span class="muted">쓰려면 ·</span> ' + esc(it.tool === "none" ? "아직 어느 도구에도 연결돼 있지 않아요" : ABIL.TOOL[it.tool] + " " + ABIL.howTo(it)) + "</p>" +
        '<div class="row end"><button type="button" class="btn quiet abil-btn" data-act="abilsee" data-k="' + k + '">목록에서 보기</button><button type="button" class="btn abil-btn" data-act="abilreco" data-k="' + k + '"' + (abilCan() ? "" : " disabled") + ">이 항목 추천 끄기</button></div>" + abilMsgAt(it.key) + "</li>";
    }).join("") + "</ol>";
  }
  function abilRecoView(C, mg) {
    var can = abilCan(), off = mg.recoOff;
    var h = '<section class="abil-recobar"><button type="button" class="btn abil-btn abil-sw' + (off ? " primary" : "") + '" role="switch" aria-checked="' + !off + '" data-act="abilrecoall"' + (can ? "" : " disabled") + ">" + (off ? "추천 꺼짐 — 켜기" : "추천 켜짐 — 끄기") + "</button>" +
      '<p class="small muted">추천은 볼트 공통 · 선별의 스킬 · 에이전트 가운데 <b>기존 선별</b>(도구 연결이 확인된 것)과 <b>내가 지금 판에 승인한 것</b>에서만 골라요. 새로 생겼거나 연결 안 된 것 · 판이 바뀐 승인은 다시 살펴보기 전엔 안 나와요. 갈래와 이름 낱말 규칙으로 고르고 AI는 부르지 않아요. 어디에도 자동으로 넣지 않아요 — 쓰려면 대화에서 직접 불러요.</p></section>' + abilMsgAt("reco");
    if (!off) {
      h += '<div class="chips ops-chips abil-sits" role="group" aria-label="상황">' + ABIL.SITS.map(function (s) { var on = S.abSit === s.id; return '<button type="button" class="chip ops-chip abil-chip" data-act="abilsit" data-v="' + s.id + '" aria-pressed="' + on + '">' + esc(s.label) + "</button>"; }).join("") + "</div>";
      h += '<div class="ops-find"><label class="sr" for="abil-sq">찾는 말</label><input id="abil-sq" type="search" data-ab="sq" placeholder="찾는 말(선택) — 예: seo, review" value="' + esc(S.abSitQ) + '" autocomplete="off"></div>';
    }
    return h + '<div id="abil-reco">' + abilRecoList(C, mg) + "</div>";
  }

  /* ---------- 후보 · 조합 — 등록 · 고치기 · 상태 · 빼기(확인 + 되돌리기). 만들거나 설치하지 않는다 ---------- */
  function abilFormHtml(C) {
    var f = S.abForm, can = abilCan();
    var h = '<section class="card abil-form" id="abil-form"><h3 class="abil-h3">' + (f.id ? "후보 고치기" : "후보 등록") + "</h3>";
    h += '<div class="chips abil-fk" role="group" aria-label="종류">' + Object.keys(ABIL.CKINDS).map(function (k) { return '<button type="button" class="chip abil-chip" data-act="abilfkind" data-v="' + k + '" aria-pressed="' + (f.kind === k) + '">' + ABIL.CKINDS[k] + "</button>"; }).join("") + "</div>";
    h += '<label class="small muted" for="abil-fn">이름</label><input id="abil-fn" class="abil-in" type="text" maxlength="' + ABIL.MAX_CNAME + '" data-ab="name" value="' + esc(f.name) + '" placeholder="' + (f.kind === "combo" ? "예: 상세페이지 검수 묶음" : "예: 주간 보고 정리") + '" autocomplete="off">';
    if (f.kind === "combo") {
      h += '<div class="abil-parts"><p class="small muted">묶을 항목 ' + f.parts.length + " / " + ABIL.MAX_PARTS + " (둘 이상)</p>";
      h += f.parts.length ? '<ul class="abil-pl">' + f.parts.map(function (k) {
        var it = ABIL.itemOf(C, k);
        return "<li><span><b>" + esc(abilName(k)) + '</b> <span class="small muted">' + (it ? ABIL.KINDS[it.kind] + " · " + ABIL.SRC[it.src] : "지금 목록에 없어요 — 빼 주세요") + '</span></span><button type="button" class="btn quiet abil-btn abil-x" data-act="abilpartx" data-k="' + esc(k) + '" aria-label="' + esc(abilName(k)) + ' 빼기">✕</button></li>';
      }).join("") + "</ul>" : "";
      h += '<p class="small muted"><a href="' + abilHref("list") + '">목록</a>에서 항목을 열고 「＋ 조합 후보에 담기」를 누르면 여기 담겨요. 쓰던 것은 이 기기에 남아요.</p></div>';
    }
    h += '<label class="small muted" for="abil-fm">메모 — 왜 필요한지 · 어디에 쓸지</label><textarea id="abil-fm" class="grow" rows="2" maxlength="' + ABIL.MAX_MEMO + '" data-ab="cmemo">' + esc(f.memo) + "</textarea>";
    h += '<div class="row end"><button type="button" class="btn quiet abil-btn" data-act="abilfcancel">취소</button><button type="button" class="btn primary abil-btn" data-act="abilfsave"' + (can ? "" : " disabled") + ">" + (S.abBusy ? "저장하는 중…" : f.id ? "고친 내용 저장" : "후보로 등록") + "</button></div>";
    return h + abilMsgAt("form") + "</section>";
  }
  function abilCandRow(c, C) {
    var can = abilCan(), id = esc(c.id), del = S.abDel === c.id;
    var ops = del ? '<span class="small">빼요?</span><button type="button" class="btn danger abil-btn" data-act="abilcdelok" data-id="' + id + '"' + (can ? "" : " disabled") + ' aria-label="' + esc(c.name) + ' 후보 빼기 확인">빼기</button><button type="button" class="btn quiet abil-btn" data-act="abilcdelno">그대로</button>'
      : '<button type="button" class="btn quiet abil-btn abil-op" data-act="abilced" data-id="' + id + '" aria-label="' + esc(c.name) + ' 고치기">✏</button><button type="button" class="btn quiet abil-btn abil-op" data-act="abilcdel" data-id="' + id + '" aria-label="' + esc(c.name) + ' 후보 빼기"' + (can ? "" : " disabled") + ">🗑</button>";
    var h = '<li class="card abil-c"><div class="abil-ch"><span class="abil-ct"><b class="abil-nm">' + esc(c.name) + '</b> <span class="ops-tag">' + ABIL.CKINDS[c.kind] + "</span>" + abilPill(c.st) + '</span><span class="abil-ops">' + ops + "</span></div>";
    if (c.memo) h += '<p class="abil-cm">' + esc(c.memo) + "</p>";
    if (c.kind === "combo") h += '<p class="small"><span class="muted">묶음 ·</span> ' + c.parts.map(function (k) { return esc(abilName(k)) + (ABIL.itemOf(C, k) || !C || !C.ok ? "" : ' <span class="warn-t">(지금 목록에 없음)</span>'); }).join(" · ") + "</p>";
    h += '<div class="abil-sel">' + abilSel("data-abc", c.id, "st", c.st, ABIL.ST, ABIL.CAND_ST, "상태", !can) + abilSel("data-abc", c.id, "chk", c.chk, ABIL.CHK, ["none", "pass", "fail"], "검사(내가 적음)", !can) + abilSel("data-abc", c.id, "cost", c.cost, ABIL.COST, ["unknown", "none", "sub", "paid"], "비용(내가 적음)", !can) + "</div>";
    h += '<p class="small muted">등록 ' + esc(ABIL.day(c.madeAt) || "-") + (c.at && c.at !== c.madeAt ? " · 고침 " + esc(ABIL.day(c.at)) : "") + "</p>";
    return h + abilMsgAt("c:" + c.id) + "</li>";
  }
  /* 🛡 맥 격리 현황 — 맥이 스스로 적은 기록을 보기만 한다. 누르는 것은 「최근 n개 보기 · 접기」뿐이고 승인 · 실행 · 저장과 이어지지 않는다(글 · 판정은 ABIL.guardNote).
     사람이 적는 후보 카드(.abil-c)와 헷갈리지 않게 점선 테두리 · 「맥 자동 기록 · 보기만」 딱지 · 상태 고르기 없음 */
  function abilGuardHtml(C, now) {
    var wait = !S.abCatRead && !S.abCatErr, G = ABIL.guardNote(C, now), n = G.items.length, open = S.abGuardOpen && n > 0;
    var h = '<section class="abil-g" id="abil-guard" aria-label="맥 격리 현황 — 맥이 자동으로 적은 기록(보기만)"><div class="abil-gh"><h3 class="abil-h3">🛡 맥 격리 현황</h3><span class="ops-tag">맥 자동 기록 · 보기만</span>' +
      (wait ? "" : G.tag ? '<span class="ops-tag t-warn">' + esc(G.tag) + "</span>" : '<span class="ops-pill t-' + esc(G.tone) + '">' + esc(G.state) + "</span>") + "</div>";
    h += '<p class="small' + (!wait && G.tag ? " warn-t" : " muted") + '" id="abil-gt">' + esc(wait ? "맥 목록을 받는 중이에요…" : G.head) + "</p>";
    if (G.counts.length) h += '<ul class="abil-srcl small" aria-label="맥 격리 수">' + G.counts.map(function (r) { return "<li><b>" + esc(r.label) + "</b> " + r.n + "</li>"; }).join("") + "</ul>";
    if (!wait && !G.tag) h += n ? '<button type="button" class="btn quiet abil-btn abil-gb" data-act="abilguard" aria-expanded="' + open + '" aria-controls="abil-gl">' + (open ? "최근 " + n + "개 접기" : "최근 " + n + "개 보기 — 종류 · 이유") + "</button>" : '<p class="small muted">맥이 묶어 둔 최근 항목이 없어요.</p>';
    if (open) h += '<ul class="abil-gl" id="abil-gl">' + G.items.map(function (x) {
      return '<li><span class="abil-gk"><b>' + esc(x.kind) + "</b> · " + esc(x.mode) + '</span><span class="ops-pill' + (x.tone ? " t-" + esc(x.tone) : "") + '">' + esc(x.status) + '</span><span class="small abil-gw"><span class="muted">이유 ·</span> ' + esc(x.reason) + ' <span class="muted abil-gid">· 번호 ' + esc(x.id) + "</span></span></li>";
    }).join("") + "</ul>";
    return h + '<p class="small muted">' + esc(G.foot) + "</p></section>";
  }
  function abilHealthHtml(C, now) {
    if (!S.abCatRead && !S.abCatErr) return "";
    var health=ABIL.healthNote(C,now);
    return '<section id="abil-health" class="abil-g" aria-label="자동화 자체 점검"><h3 class="abil-h3">자동화 자체 점검</h3><p class="small ' +
      (health.warn ? 'warn-t' : 'muted') + '">' + esc(health.head) + '</p>' +
      health.lines.map(function(t){ return '<p class="small muted">'+esc(t)+'</p>'; }).join("") + '</section>';
  }
  function abilCandView(C, mg, now) {
    var n = ABIL.candCounts(mg);
    var h = '<p class="small muted abil-what">새로 만들 스킬 · 에이전트나 기존 것의 조합을 <b>후보로 적어 두고</b> 검토 · 보류 · 승인 · 차단을 기록해요. 「승인」으로 바꿔도 만들거나 설치하지 않아요 — 실제 만들기는 안전 시험을 거치는 다음 단계예요.</p>';
    if (S.abForm) h += abilFormHtml(C);
    else h += '<div class="row"><button type="button" class="btn primary abil-btn" data-act="abilfnew" data-v="skill">＋ 후보 등록</button><button type="button" class="btn abil-btn" data-act="abilfnew" data-v="combo">＋ 조합 후보</button></div>';
    h += abilMsgAt("cands") + abilHealthHtml(C, now) + abilGuardHtml(C, now) + '<h3 class="abil-h3 abil-mine">내가 적은 후보 <span class="num">' + n.all + "</span></h3>";
    if (!mg.cands.length) return h + '<p class="ops-none">' + (S.abMgReady ? "아직 등록한 후보가 없어요." : "내 관리 기록을 읽는 중이에요…") + "</p>";
    h += '<p class="small muted ops-n" role="status">후보 ' + n.all + "개 · " + ABIL.CAND_ST.filter(function (s) { return n[s]; }).map(function (s) { return ABIL.ST[s].label + " " + n[s]; }).join(" · ") + "</p>";
    return h + '<ul class="abil-cands">' + mg.cands.map(function (c) { return abilCandRow(c, C); }).join("") + "</ul>";
  }

  /* ---------- 변경내역 — 내가 고친 기록(최근 200) · 맥 목록이 바뀐 것(최근 40) ---------- */
  function abilLogView(C, mg) {
    var can = abilCan(), h = "";
    if (mg.undo) h += '<p class="dq-msg abil-undo"><span>직전 변경 · <b>' + esc(mg.undo.label) + "</b> " + esc(ABIL.day(mg.undo.at)) + '</span> <button type="button" class="btn abil-btn" data-act="abilundo" data-at="log"' + (can ? "" : " disabled") + ">되돌리기</button></p>";
    h += abilMsgAt("log");
    h += '<section class="abil-sec"><h3 class="abil-h3">내가 고친 기록 <span class="num">' + mg.log.length + "</span></h3>";
    if (!mg.log.length) h += '<p class="ops-none">' + (S.abMgReady ? "아직 고친 기록이 없어요 — 상태 · 추천 · 후보를 바꾸면 여기 남아요." : "내 관리 기록을 읽는 중이에요…") + "</p>";
    else h += '<ol class="abil-log">' + mg.log.slice(0, S.abLogN).map(function (e) { return '<li><span class="small muted abil-lt">' + esc(ABIL.day(e.at)) + "</span> " + esc(ABIL.logText(e)) + "</li>"; }).join("") + "</ol>" +
      (mg.log.length > S.abLogN ? '<p class="abil-more"><button type="button" class="btn abil-btn" data-act="abillogmore">더 보기 — ' + S.abLogN + " / " + mg.log.length + "</button></p>" : "") +
      '<p class="small muted">최근 ' + ABIL.MAX_LOG + "개까지 남아요. 되돌리기는 직전 한 번만 돼요.</p>";
    h += '</section><section class="abil-sec"><h3 class="abil-h3">맥 목록이 바뀐 것' + (C && C.ok ? ' <span class="num">' + (C.changes.length + C.changeMore) + "</span>" : "") + "</h3>";
    if (!C || !C.ok) h += '<p class="ops-none">맥 목록이 아직 없어요.</p>';
    else if (!C.changes.length) h += '<p class="ops-none">처음 올린 뒤로 바뀐 것이 없어요.</p>';
    else h += '<ol class="abil-log">' + C.changes.map(function (c) { return '<li><span class="small muted abil-lt">' + esc(ABIL.day(c.at)) + "</span> " + esc(ABIL.changeText(c)) + "</li>"; }).join("") + "</ol>" + (C.changeMore ? '<p class="small muted">이 밖에 ' + C.changeMore + "개 더 바뀌었어요(최근 것만 남겨요).</p>" : "");
    if (C && C.ok) { var k = C.skipped; h += '<p class="small muted">맥이 목록에서 뺀 것: 이름 · 모양이 안 맞음 ' + k.bad + " · 같은 출처 겹침 " + k.dup + " / 판을 읽지 않은 것: 너무 큼 " + k.big + " · 출처 폴더 밖 " + k.out + ".</p>"; }
    return h + "</section>";
  }

  /* ---------- 누르기 · 쓰기 ---------- */
  function abilInput(el) {
    var k = el.getAttribute && el.getAttribute("data-ab"); if (!k) return false;
    if (k === "q") { S.abF.q = el.value; S.abShow = 40; abilListOnly(); return true; }
    if (k === "sq") { S.abSitQ = el.value; var b = document.getElementById("abil-reco"); if (b && S.abCat && S.abCat.ok) b.innerHTML = abilRecoList(S.abCat, S.abMg); return true; }
    if (k === "memo") { S.abMemo[el.getAttribute("data-k")] = el.value; if (el.classList.contains("grow")) grow(el); return true; }
    if (S.abForm && (k === "name" || k === "cmemo")) { S.abForm[k === "name" ? "name" : "memo"] = el.value; abilFormSave(); if (el.classList.contains("grow")) grow(el); return true; }
    return true;
  }
  function abilChange(el) {
    if (!el.getAttribute) return false;
    var f = el.getAttribute("data-abf"), s = el.getAttribute("data-abs"), c = el.getAttribute("data-abc"), k = el.getAttribute("data-k"), p = {};
    if (f) { S.abF[f] = el.value; S.abF = ABIL.fNorm(S.abF); S.abShow = 40; abilFSave(); render(); return true; }
    if (s) { p[s] = el.value; abilDo({ t: "mark", key: k, patch: p }, k, (s === "chk" ? "검사" : "비용") + " 기록을 저장했어요."); return true; }
    if (c) { p[c] = el.value; abilDo({ t: "candSet", id: k, patch: p }, "c:" + k, "후보 기록을 저장했어요."); return true; }
    return false;
  }
  function abilAct(act, t, ev) {
    if (!/^abil/.test(act || "")) return false;
    var k = t.getAttribute("data-k") || "", v = t.getAttribute("data-v") || "", id = t.getAttribute("data-id") || "";
    if (act === "abilopen") { S.abOpen = S.abOpen === k ? "" : k; if (S.abMsg && S.abMsg.at !== "*") S.abMsg = null; render(); return true; }
    if (act === "abilkind") { S.abF.kind = S.abF.kind === v ? "*" : v; S.abF = ABIL.fNorm(S.abF); S.abShow = 40; abilFSave(); render(); return true; }
    if (act === "abilclear") { S.abF = ABIL.fNorm(null); S.abShow = 40; abilFSave(); render(); return true; }
    if (act === "abilmore") { S.abShow += 80; render(); return true; }
    if (act === "abillogmore") { S.abLogN += 60; render(); return true; }
    if (act === "abilrefresh") { abilRefresh(); return true; }
    if (act === "abilguard") { S.abGuardOpen = !S.abGuardOpen; render(); return true; }   /* 맥 격리 현황 펼치기 · 접기 — 보기 상태만 바꾼다(서버 · 맥에 아무것도 보내지 않는다) */
    if (act === "abilst") { abilDo({ t: "mark", key: k, patch: { st: v } }, k, "상태를 저장했어요 — 기록만 바뀌고 맥의 파일은 그대로예요."); return true; }
    if (act === "abilreco") { var it = ABIL.itemOf(S.abCat, k), on = it ? ABIL.view(it, S.abMg).reco : true; abilDo({ t: "mark", key: k, patch: { reco: !on } }, abilTab() === "reco" ? "reco" : k, on ? abilName(k) + " — 추천에서 뺐어요." : abilName(k) + " — 다시 추천에 나와요."); return true; }
    if (act === "abilmemo") { var m = S.abMemo[k]; if (m == null) { S.abMsg = { at: k, t: "바뀐 것이 없어요", err: true }; render(); return true; } abilDo({ t: "mark", key: k, patch: { memo: m } }, k, "메모를 저장했어요.", function () { delete S.abMemo[k]; }); return true; }
    if (act === "abilrecoall") { var off = !S.abMg.recoOff; abilDo({ t: "recoAll", off: off }, "reco", off ? "추천을 껐어요." : "추천을 켰어요."); return true; }
    if (act === "abilsit") { S.abSit = S.abSit === v ? "" : v; render(); return true; }
    if (act === "abilsee") { S.abF = ABIL.fNorm(null); S.abF.q = abilName(k); S.abOpen = k; S.abShow = 40; abilFSave(); abilGo("list"); return true; }
    if (act === "abilundo") { abilDo({ t: "undo" }, t.getAttribute("data-at") || "*", "되돌렸어요."); return true; }
    if (act === "abilpart") {
      if (!S.abForm) S.abForm = { id: "", kind: "combo", name: "", memo: "", parts: [] };
      var F = S.abForm, msg;
      if (F.kind !== "combo") msg = { t: "쓰던 후보(" + ABIL.CKINDS[F.kind] + ")가 있어요 — 후보·조합 탭에서 종류를 「조합」으로 바꾸거나 끝낸 뒤 담아 주세요.", err: true };
      else if (F.parts.indexOf(k) >= 0) msg = { t: "이미 담겨 있어요 (" + F.parts.length + "개).", err: true };
      else if (F.parts.length >= ABIL.MAX_PARTS) msg = { t: "조합은 " + ABIL.MAX_PARTS + "개까지예요.", err: true };
      else { F.parts.push(k); msg = { t: "조합 후보에 담았어요 (" + F.parts.length + "개) — 「후보·조합」 탭에서 이름을 붙여 등록해요. 아직 저장 전이에요." }; }
      abilFormSave(); msg.at = k; S.abMsg = msg; render(); return true;
    }
    if (act === "abilpartx") { if (S.abForm) { S.abForm.parts = S.abForm.parts.filter(function (x) { return x !== k; }); abilFormSave(); } render(); return true; }
    if (act === "abilfnew") { S.abForm = { id: "", kind: v === "combo" ? "combo" : "skill", name: "", memo: "", parts: [] }; S.abMsg = null; abilFormSave(); render(); var fn = document.getElementById("abil-fn"); if (fn) fn.focus(); return true; }
    if (act === "abilfkind") { if (S.abForm && ABIL.CKINDS[v]) { S.abForm.kind = v; abilFormSave(); } render(); return true; }
    if (act === "abilfcancel") { S.abForm = null; S.abMsg = null; abilFormSave(); render(); return true; }
    if (act === "abilfsave") {
      var f = S.abForm; if (!f) return true;
      var nid = f.id || ABIL.newId(), a = { t: f.id ? "candEdit" : "candAdd", id: nid, kind: f.kind, name: f.name, memo: f.memo, parts: f.parts };
      var pre = ABIL.apply(S.abMg, a, Date.now(), S.abCat);   /* 보내기 전에 같은 판정으로 먼저 본다 — 틀린 입력은 폼 아래에 바로 */
      if (!pre.ok) { S.abMsg = { at: "form", t: pre.why, err: true }; render(); return true; }
      abilDo(a, "form", "", function () { S.abForm = null; abilFormSave(); S.abMsg = { at: "c:" + nid, t: f.id ? "고친 내용을 저장했어요." : "후보로 등록했어요 — 만들거나 설치한 것은 아니에요.", undo: true }; });
      return true;
    }
    if (act === "abilced") {
      var c = S.abMg.cands.filter(function (x) { return x.id === id; })[0]; if (!c) return true;
      S.abForm = { id: c.id, kind: c.kind, name: c.name, memo: c.memo, parts: c.parts.slice() }; S.abDel = ""; S.abMsg = null; abilFormSave(); render();
      var el = document.getElementById("abil-form"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "start" });
      return true;
    }
    if (act === "abilcdel") { S.abDel = id; render(); return true; }
    if (act === "abilcdelno") { S.abDel = ""; render(); return true; }
    if (act === "abilcdelok") { S.abDel = ""; if (S.abForm && S.abForm.id === id) { S.abForm = null; abilFormSave(); } abilDo({ t: "candDel", id: id }, "cands", "후보를 뺐어요."); return true; }
    return true;
  }
