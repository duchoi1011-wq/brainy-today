  /* ---------- 🛰 업무 (#today/ops) — 2026-12-25: 동욱이 실습 · 프로젝트를 함께 진행하고, 검토 · 수정 지시 · 자료 확정만 여기서 한 번에
     · 오늘 첫 화면(#today)에는 한 줄(opsStrip) — 내 결정 · 막힘 · 진행 수와 가장 먼저 볼 일. 위 탭 「🛰 업무」 배지 = 내 결정 + 막힘 · 오류.
     · #today/ops 한 화면: 판 신선도 · 연결 · 전체 일시정지/전체 다시 진행 → 상태 칩(지금 거른 기준 개수) · 프로젝트 · 찾기 → 상태별 한 줄 목록 → 누르면 자세히(폰은 그 줄 아래 · 컴퓨터는 오른쪽 칸).
       자세히(쉬운 결재서 — opsDetail 위 설명): 결정할 것 · ↗ 그 앱 → 안건 · 준비된 자료 · 확인할 점 · 목적 · 확정하면 / 확정 전에도 → ✓ 확정 · ✎ 고칠 점 적기 · ↻ 다시 시도
       → 자세히 더 보기(진행 · 배정 근거 · 고치는 법 · 원문 조각) → 자료 원문 → ✎ 수정 지시 · 보낸 명령의 지금(보냄 → 맥 접수 → 반영 · 거절).
     · 주소: #today/ops · #today/ops/<항목 id>. 재료: 맥 실행기가 올리는 ops.board/main(읽기만) · 단추는 ops.cmd/<새 id> 새 문서만(home-ops.js 계약).
     · 확정은 결과 자료를 정하는 것뿐 — 발송 · 집행 · 태스크 완료가 아니다. 단추 하나에 한 번 더 묻지 않는다(되돌리기 어려운 일이 아니라서).
     · 쓰던 수정 지시 · 거르기는 이 기기에(lsPut), 판이 바뀌면 「새 결과 보기」를 누르기 전엔 확정 · 지시를 막는다(옛 판에 대한 결정 방지). 계산은 home-ops.js OPS.
     · 2026-12-25 후속 (동욱 「큰 맥락을 보고 일하고, 학습은 내 노트함과 체화 단어장으로」):
       위에 접는 「🧭 업무별 목표」 개관 — 프로젝트 · 강의 · 독립 일 묶음마다 목표 · 결정 · 지금 단계 · 최근 결과(실제 나온 것만). 누르면 그 일로 거른다.
       자세히에 「📒 이 일 학습」(ops.learn — 내 노트함 · 체화 단어장), 판 · 근거 경로는 접어 둔다.
       후속(동욱 「단어와 학습장에 넣을 자료들도 미션 태스크에서 자세히 보기랑 보이게 … 이번주 오늘 등」): 학습 칸 · 목록 줄 「📒 N」 · 머리 아래 모아보기 한 줄은 home-ops-learn-view.js.
       보낸 명령: 전송 확인 중(서버 미확인) → 보냄 → 반영(확정은 곧바로 다음 단계) · 거절 · 그 뒤 판이 바뀜. 맥은 5분마다 확인 · 판이 같으면 안 올림 — 늦음 · 맥 소식 없음을 일찍 말하지 않는다.
       다시 보내기는 사람이 누를 때만(자동 재전송 없음).
     · 2026-12-25 후속 2 (Codex 검수 · 동욱 「다방면 일을 단계적으로 다 진행하고 내가 파악」): review = 「준비된 자료」(볼 때 확정 · 고칠 점 — 강요 안 함),
       blocked = 「밖에서 할 일 남음」(그 일 하나만). 처리 중 · 대기 수를 따로, 자료가 나와도 다른 업무는 계속 진행됨을 첫 화면 · 탭 · 개관 · 목록 · 자세히에 적는다.
       첫 화면 · 탭 배지는 준비된 자료를 「내 결정 N건」으로 부풀리지 않는다(배지 경고는 오류만 · OPS.tabInfo). 첫 화면 「최근 자료」는 가장 최근 것.
     · 2026-12-25 후속 3 (동욱 승인 · 실무 자율 처리 강화 웹-맥 통합): 첫 줄 · 위 탭 배지 · 네 칸이 같은 셈(OPSL) — 「내 결정」 먼저(조용한 숫자), 경고는 오류만, AI 준비는 결정과 따로, 최근 자료 링크는 늘 남김.
       자세히에 「내가 정할 것 · AI가 맡은 것(승인 아님) · 실습 · 답할 질문」 · 「미리 만든 다음 초안」(맥 prepared — 경로는 norm 에서 버림) · 「자동 준비 · 승인」 한 줄. 확정 · 고칠 점 · 원문은 그대로.
     · 2026-12-25 후속 4 (동욱 「프로젝트 미션별로 확인」 · 「미션과 태스크를 지정해서 끄고 킬수 있게 … 직관적 단어로」): 🎯 미션 거르기 · 미션 칸(home-ops-mis.js),
       옛 「일 다 맡기기」 → 「▶ 자동 진행 시작 · ■ 자동 진행 종료」(계약 delegate · undelegate 그대로), 전체 멈춤 → 「⏸ 전체 일시정지 · ▶ 전체 다시 진행」(따로),
       이 일 스위치(pauseOne · resumeOne) · 미션 스위치(pauseMission · resumeMission — caps.missionPause 일 때만). 미션 끔이 먼저, 다시 켜도 개별 끔은 남음.
     · 2026-12-27: 위 머리는 머리 단추 → ⚠ 경고만 → 「지금 상태」 한 칸(opsNowHtml) → 처리 중 명령 → 「⚙ 설정 · 기록 · 안내」 한 줄 접기(opsMoreHtml).
       자동 진행으로 한 일 · 끝난 명령 · 되풀이 안내 · ⚙ 자동 진행 설정 · 📒 학습 줄은 접기 안, 📒 단추는 찾기 줄에 늘. 그 아래가 바로 🎯 미션 · 네 칸 · 목록. */
  S.opsLearn = null; S.opsOut = {};   /* 보내기 상자 — home-ops.js OPS.outMerge 설명 */
  S.ops = null; S.opsRead = false; S.opsErr = ""; S.opsCmds = []; S.opsCmdRead = false; S.opsOpen = ""; S.opsJumped = ""; S.opsBusy = {}; S.opsMsg = {}; S.opsShown = {}; S.opsFull = {}; S.opsTextTop = {}; S.opsRefreshing = false;
  S.opsF = (function () { var f = lsGet("brainy-ops-f", null) || {}; return { st: OPS.GROUPS.some(function (g) { return g.id === f.st; }) ? f.st : "all", proj: typeof f.proj === "string" ? f.proj : "*", q: "" }; })();
  S.opsDraft = (function () { var d = lsGet("brainy-ops-draft", null); return d && typeof d === "object" ? d : {}; })();
  function opsBase() { return location.href; }
  function opsSetBoard(raw) { S.opsRaw = OPS.norm(raw, opsBase()); opsSync(); if (typeof roomPing === "function") roomPing(); }
  /* 볼트에서 이미 끝낸 일은 업무 판에서 뺀다 (2026-12-27 동욱 「브레이니홈과 광고실습에 나온 내용들이 다른지 … 다 통일성과 동기화」 — G2 를 광고 실습에서 완료했는데
     홈은 12/25 「보류 · 준비만 함 · 직접 할 일」). 맥 판은 다음 확인(1~2분 · ops_runner task_closed)에 빼지만, 그 사이나 맥이 멈춘 동안에도 「다시 하라」는 안내가 남지 않게.
     상태 셈은 홈 태스크 목록과 같은 stLive(다른 앱 반영 대기 › 작업실 문서 › 목록). 목록 어디에도 없으면 열린 일 목록(snapshot)이 판보다 새로 올라왔을 때만 끝난 것으로 본다.
     S.ops 를 쓰는 모든 곳(첫 화면 줄 · 탭 배지 · 목록 · 미션 · 대화)이 같은 판을 보게 render 앞에서 한 번(입력이 같으면 같은 판 그대로) */
  var opsCloseMemo = { k: null, v: null };
  function opsClosedOf(x, B, by) {
    if (x.kind !== "task") return null;
    var key = tkey(x.title), t = by[key] || null, s = t ? stLive(t) : "";
    if (!t) { var w = twLive({ key: key }); if (w && w.st) s = stNorm(w.st); }
    if (s === "done" || s === "hold") return { id: x.id, title: x.title, st: s === "done" ? "완료" : "보류", href: x.href, t: t };
    var M = S.main, at = M ? Date.parse(M.tasksUpdatedAt || "") || 0 : 0;
    if (!t && !s && x.title.length < 115 && M && Array.isArray(M.tasks) && M.tasks.length && at > B.updatedAt) return { id: x.id, title: x.title, st: "끝남", href: x.href, t: null };
    return null;
  }
  function opsSync() {
    var raw = S.opsRaw;
    if (!raw || !raw.ok) { S.ops = raw || null; return; }
    var all = tasksAll(), k = [raw, all, S.tw, S.twV || 0, S.pw, S.main];
    if (opsCloseMemo.k && k.every(function (v, i) { return v === opsCloseMemo.k[i]; })) { S.ops = opsCloseMemo.v; return; }
    var by = {}, closed = [];
    all.forEach(function (t) { by[t.key] = t; });
    var items = raw.items.filter(function (x) { var c = opsClosedOf(x, raw, by); if (c) closed.push(c); return !c; });
    var v = closed.length ? Object.assign({}, raw, { items: items, closed: closed }) : raw;
    opsCloseMemo = { k: k, v: v }; S.ops = v;
  }
  /* 뺀 일 안내 — 주소로 그 일을 열었으면 「닫힌 일」 카드(다시 할 일이 아님 · 상태와 완료 기준 · 집행 기록은 따로), 아니면 한 줄 */
  function opsClosedNote(B) {
    var C = (B && B.closed) || [], id = opsHashId(), c = id ? C.filter(function (x) { return x.id === id; })[0] : null;
    /* 맥 판이 이미 뺀 일의 옛 주소(보고 · 알림 링크) — 빈 목록만 두지 않고 왜 없는지 한 줄(앱 규칙 27) */
    if (id && !c && !OPS.itemOf(B, id)) return '<section class="card ops-closed" role="status"><p><b>이 주소의 일은 지금 업무 판에 없어요.</b></p><p class="small">볼트에서 끝냈거나(완료 · 보류) 이름이 바뀌어 맥 판에서 빠졌어요 — 다시 할 일이 아니에요. 진행 기록은 그 일의 앱 · 프로젝트 탭에서 봐요.</p><p><a class="btn quiet" href="#today/ops">업무 목록으로</a></p></section>';
    if (!C.length) return "";
    if (c) {
      var t = c.t, crit = t && t.total ? " 완료 기준은 " + (t.done || 0) + "/" + t.total + " 체크예요." : "";
      var why = c.st === "끝남" ? "열린 일 목록에서 빠진 일이에요(완료 · 보관 · 취소)." : "볼트 태스크 상태가 「" + c.st + "」예요.";
      return '<section class="card ops-closed" role="status"><p><b>「' + esc(c.title) + '」는 이미 닫힌 일이에요.</b></p><p class="small">' + esc(why) + " 다시 할 일이 아니어서 업무 목록에서 뺐어요." +
        (c.st === "완료" ? " 완료는 동욱이 정한 상태이고," + esc(crit || "") + " 실제 집행 · 체크 기록은 그 앱에서 따로 봐요." : esc(crit)) + "</p>" +
        (c.href ? '<p><a class="btn" href="' + esc(c.href) + '">↗ 그 앱에서 기록 보기</a> <a class="btn quiet" href="#today/ops">업무 목록으로</a></p>' : '<p><a class="btn quiet" href="#today/ops">업무 목록으로</a></p>') + "</section>";
    }
    return '<p class="small muted ops-closed" role="status">볼트에서 끝낸 일 ' + C.length + "개(" + esc(C.slice(0, 2).map(function (x) { return x.title; }).join(" · ") + (C.length > 2 ? " …" : "")) + ")는 목록에서 뺐어요 — 맥 판도 다음 확인 때 정리해요.</p>";
  }
  function opsIsActive() { return S.tab === "today" && tdCur() === "ops"; }
  function opsStore() { return window.BRAINY && window.BRAINY.put && window.BRAINY.read ? window.BRAINY : null; }   /* 서버 먼저 읽기 · 새 문서 넣기(shim.js) */
  function opsCanWrite() { return !!S.db && !S.readOnly && !!opsStore() && S.opsRead && S.opsCmdRead && !!(S.ops && S.ops.ok); }
  /* 서버 목록 + 아직 목록에 안 온 내 명령. 목록에 온 것은 상자에서 빼고, 그게 지시면 보낸 글 그대로일 때만 칸을 비운다 */
  function opsCmdsAll() {
    if (Object.keys(S.opsOut).length) {
      var r = OPS.outSync(S.opsOut, S.opsCmds); S.opsOut = r.out;
      r.landed.forEach(function (e) { opsSaved(e); });
    }
    return OPS.outMerge(S.opsCmds, S.opsOut);
  }
  function opsBoard(items) { return typeof hfBoard === "function" ? hfBoard(items) : OPSL.board(items); }
  function opsGlance() {
    var g = OPS.glance(S.ops, opsCmdsAll(), Date.now(), S.ops && S.ops.ok && window.OPSL ? opsBoard(S.ops.items) : null), n = typeof hfTotal === "function" ? hfTotal() : null;
    if (g && g.L && n != null) g.L = Object.assign({}, g.L, { decide: n });   /* 「내 결정」 수는 첫 화면 「지금 정할 것」과 같은 셈(home-first.js) */
    return g;
  }
  /* 학습 판(ops.learn/main) — 못 읽어도 업무는 그대로(일반 학습 노트 · 단어장으로) */
  function opsSetLearn(raw) { try { S.opsLearn = OPS.learnNorm(raw); } catch (e) { S.opsLearn = null; } }
  function opsCan(action, it, note) { return OPS.can(action, it, S.ops, opsCmdsAll(), Date.now(), note, S.opsOut); }
  function opsCmdSt(c, now) { return OPS.cmdState(c, S.ops, now, S.opsOut); }
  /* 거르기 한 곳 — 프로젝트 · 찾기 + 🎯 미션(home-ops-mis.js · 홈 미션 자료를 받은 뒤에만 건다). 미션 파일이 없으면 예전 그대로 */
  function opsFilt(all, F, noQ) {
    var I = typeof opsMisIdx === "function" ? opsMisIdx() : null, on = !!(I && I.ready && F.mis && I.byKey[F.mis]);
    return OPS.filter(all, { proj: F.proj, q: noQ ? "" : F.q, mis: on ? F.mis : "", misOf: I ? function (x) { return OPSM.keyOf(I, x); } : null, more: I ? function (x) { return OPSM.textOf(I, x); } : null });
  }
  function opsFOn() { var F = S.opsF, I = typeof opsMisOn === "function" ? opsMisOn() : null; return F.st !== "all" || F.proj !== "*" || !!F.q || !!I; }
  function opsHref(id) { return "#today/ops" + (id ? "/" + encodeURIComponent(id) : ""); }
  function opsHashId() { var m = /^#today\/ops\/(?!m\/|skills(?:\/|$)|learn(?:\/|$))(.+)$/.exec(location.hash || ""); if (!m) return ""; try { return decodeURIComponent(m[1]); } catch (e) { return ""; } }
  function opsWide() { return !!(window.matchMedia && matchMedia("(min-width: 1000px)").matches); }
  function opsTime(t) { if (!t) return ""; var d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function opsConn() {   /* 인터넷 · 실시간 연결(받침의 점) */
    if (typeof navigator !== "undefined" && navigator.onLine === false) return { off: true, t: "인터넷이 끊겼어요 — 보이는 것은 마지막으로 받은 판이에요. 단추는 다시 이어지면 켜져요." };
    var dot = document.getElementById("rtdot");
    if (dot && dot.className === "off") return { off: true, t: "실시간 연결이 끊겨 다시 잇는 중이에요 — 「지금 다시 받기」로 최신 판을 받을 수 있어요." };
    return { off: false, t: "" };
  }
  function opsPill(st) { var s = OPS.STATES[st]; return '<span class="ops-pill ops-' + st + (s.tone ? " t-" + s.tone : "") + '">' + esc(s.short) + "</span>"; }

  /* ---------- 오늘 첫 화면 한 줄 ----------
     2026-12-25 후속(동욱 승인 · 실무 자율 처리 강화): 업무 화면 네 칸(OPSL)과 같은 셈 — 「내 결정」 먼저, 경고색은 오류만, AI 준비 자료는 결정과 따로.
     둘째 줄 = 오류 → 먼저 정할 결정 → 최근 자료. 결정 · 오류가 맨 앞이어도 「최근 자료」 링크는 줄 아래에 그대로 남긴다. */
  function opsStrip() {
    var g = opsGlance(); if (!g.show) return "";
    var c = g.c, L = g.L || { decide: 0, do: 0, prep: 0 }, bits = [], now = Date.now();
    if (g.paused) bits.push('<span class="ops-pill t-warn">⏸ 전체 일시정지</span>');
    if (g.delegating) bits.push('<span class="ops-pill t-run">▶ 자동 진행 중</span>');
    if (L.decide) bits.push('<span class="ops-pill t-accent">내 결정 ' + L.decide + (typeof hfTotal === "function" && hfTotal() == null ? " 이상" : "") + "</span>");
    if (c.error) bits.push('<span class="ops-pill t-warn">오류 ' + c.error + "</span>");
    if (g.stale) bits.push('<span class="ops-pill t-warn">⚠ 맥 소식 없음</span>');
    if (L.do) bits.push('<span class="ops-pill">직접 ' + L.do + "</span>");
    if (L.prep) bits.push('<span class="ops-pill t-good">AI 준비 ' + L.prep + "</span>");
    if (c.running) bits.push('<span class="ops-pill t-run">처리 중 ' + c.running + "</span>");
    if (c.wait) bits.push('<span class="ops-pill">대기 ' + c.wait + "</span>");
    if (c.blocked) bits.push('<span class="ops-pill">보류 ' + c.blocked + "</span>");
    var f = g.first, fk = f ? (f.state === "error" ? "오류" : g.decide && f.id === g.decide.id ? "먼저 정할 것" : "최근 자료") : "";
    var first = f ? '<span class="ops-s-first"><span class="muted">' + fk + " ·</span> " + esc(f.title) + (f.updatedAt ? ' <span class="muted">· ' + esc(OPS.ago(now - f.updatedAt)) + "</span>" : "") + "</span>"
      : '<span class="ops-s-first muted">' + (c.running + c.wait ? "아직 나온 자료 없음 · 처리 중 " + c.running + " · 대기 " + c.wait : "나온 자료 없음 · " + esc(OPS.ago(g.age) || "") + " 기준") + "</span>";
    var ti = OPS.tabInfo(g), lt = g.latest && f && g.latest.id !== f.id ? g.latest : null;
    return '<a class="card ops-strip" id="ops-strip" href="' + opsHref(f ? f.id : "") + '" aria-label="' + esc("업무 현황 — " + ti.aria + (f ? " · " + fk + " " + f.title : "") + " · 업무 화면 열기") + '">' +
      '<span class="ops-s-h">🛰 업무</span><span class="ops-s-n">' + bits.join("") + "</span>" + first + '<span class="ops-s-go" aria-hidden="true"><span class="ops-s-gt">열기 </span>→</span></a>' +
      (lt ? '<a class="ops-s-latest small" id="ops-s-latest" href="' + opsHref(lt.id) + '"><span class="muted">최근 자료 ·</span> <span class="ops-s-lt">' + esc(lt.title) + '</span>' + (lt.updatedAt ? ' <span class="muted">· ' + esc(OPS.ago(now - lt.updatedAt)) + "</span>" : "") + ' <span aria-hidden="true">→</span></a>' : "");
  }

  /* ---------- 업무 화면 ---------- */
  function viewOpsBoard() {
    if (typeof abilOn === "function" && abilOn()) return viewAbil();   /* 🧩 #today/ops/skills — 스킬·에이전트 목록 · 추천 · 후보 관리(home-abil-view.js) */
    if (typeof learnOn === "function" && learnOn()) return viewOpsLearn();   /* 📒 #today/ops/learn/<today|week|all> — 업무 학습 모아보기(home-ops-learn-view.js) */
    var h = '<div class="td-panel ops" id="today-ops" role="tabpanel" aria-label="업무">';
    var B = S.ops, moreDown = !opsWide() && !!(B && B.ok && B.items.length);   /* 폰 — 「⚙ 설정 · 기록 · 안내」는 목록 아래(첫 화면에 첫 결정 줄 · 390×844 기준) */
    h += opsTop(moreDown);
    if (!B || !B.ok) return h + opsEmpty() + "</div>";
    h += opsClosedNote(B);
    if (typeof hfOpsDecide === "function") h += hfOpsDecide();   /* 🖊 내가 정할 것 — 상태 · 단추 바로 아래 맨 위(home-first-view.js) */
    var now = Date.now(), all = OPS.sort(B.items), F = S.opsF;
    if (!all.length) return h + '<section class="card ops-empty"><p><b>지금 업무 판에 올라온 일이 없어요.</b></p><p class="small muted">맥 실행기가 일을 받으면 여기 자동으로 떠요. 마지막 판 ' + esc(OPS.ago(now - B.updatedAt) || "-") + ".</p></section></div>";
    /* 네 칸(내 결정 · 직접 할 일 · AI가 처리한 일 · 참고자료 — home-ops-lane.js OPSL) — 칸 개수는 지금 고른 프로젝트 · 찾는 말 기준(앱 규칙 25) */
    var projs = OPS.projects(all);
    if (F.proj !== "*" && !projs.some(function (p) { return p.name === F.proj; })) F.proj = "*";
    if (typeof opsMisCheck === "function") opsMisCheck();   /* 고른 미션이 판에 없으면 풀고 알림(홈 미션 자료를 받은 뒤에만) */
    var LB = opsLowLast(opsBoard(opsFilt(all, F))), list = opsLaneList(LB, F.st);
    /* 🎯 미션 칸 — 골랐으면 요약(네 칸 위 · 같은 범위), 안 골랐으면 「미션별로 보기」 단추 줄 */
    var misP = typeof opsMisPanel === "function" ? opsMisPanel(all) : "";
    h += misP;
    h += opsLaneGrid(LB, F.st);
    var wide = opsWide(), open = S.opsOpen ? OPS.itemOf(B, S.opsOpen) : null;
    /* 폰은 첫 화면에 네 칸 다음 바로 내 결정 줄이 오게 — 업무별 목표는 목록 아래로(넓은 화면은 위 그대로) */
    if (wide) h += opsOverview(all, now);
    h += '<div class="ops-bar">';
    h += '<div class="ops-find"><label class="sr" for="ops-q">찾기</label><input id="ops-q" type="search" data-opsq="1" placeholder="찾기 — 제목 · 프로젝트 · 단계" value="' + esc(F.q) + '" autocomplete="off">';
    var misSel = typeof opsMisSelect === "function" ? opsMisSelect(all) : "";
    if (projs.length > 1 || (projs[0] && projs[0].name)) h += '<label class="sr" for="ops-p">프로젝트</label><select id="ops-p" data-opsp="1"><option value="*"' + (F.proj === "*" ? " selected" : "") + ">모든 프로젝트 (" + all.length + ")</option>" + projs.map(function (p) {
      return '<option value="' + esc(p.name) + '"' + (F.proj === p.name ? " selected" : "") + ">" + esc(p.name || "프로젝트 없음") + " (" + p.n + ")</option>";
    }).join("") + "</select>";
    if (typeof abilGoHtml === "function") h += abilGoHtml(false);
    if (typeof learnGoBtn === "function") h += learnGoBtn();   /* 📒 업무 학습 모아보기 단추 — 폭과 상관없이 늘 여기(머리 아래 줄은 「⚙ 설정 · 기록 · 안내」 접기 안) */
    h += "</div>" + (misSel ? '<div class="ops-misbar">' + misSel + "</div>" : "") + "</div>";
    h += '<p class="small muted ops-n" id="ops-n" role="status">' + opsCountLine(list.length, all.length) + "</p>";
    var listH = '<div class="ops-list" id="ops-list">' + opsListHtml(LB, wide) + "</div>";
    if (wide) h += '<div class="ops-split">' + listH + '<aside class="card ops-side" id="ops-side" aria-label="자세히">' + (open ? opsDetail(open, now) : opsSideEmpty(LB)) + "</aside></div>";
    else h += listH + (moreDown && opsMoreLater ? opsMoreHtml.apply(null, opsMoreLater) : "") + opsOverview(all, now);
    return h + opsDwellHtml() + "</div>";
  }
  /* 🧭 업무별 목표 — 접는 개관. 접혀 있어도 요약 한 줄(묶음 수 · 결정 · 고른 일). 묶음을 누르면 그 일로 거르고 다시 누르면 풀린다 */
  function opsOverview(all, now) {
    var G = OPS.overview(all, typeof projOf === "function" ? function (n) { try { return !!projOf(n); } catch (e) { return false; } } : null); if (!G.length) return "";
    var F = S.opsF, n = { project: 0, course: 0, solo: 0 }, rdy = 0;
    G.forEach(function (g) { n[g.cat]++; if (g.c.decide) rdy++; });
    var sel = F.proj !== "*" ? G.filter(function (g) { return g.proj === F.proj; })[0] : null;
    /* 접힌 머리는 폰 한 줄 — 묶음 수 · 자료 나온 일(종류별 수는 펼친 목록의 아이콘으로) */
    var kinds = ["project", "course", "solo"].filter(function (k) { return n[k]; }).map(function (k) { return OPS.CATS[k].icon + n[k]; }).join(" ");
    var head = "🧭 업무별 목표 <span class=\"small muted\">" + esc(sel ? "「" + sel.name + "」만 보는 중" : kinds + (rdy ? " · 자료 나온 일 " + rdy + "/" + G.length : "")) + "</span>";
    var body = '<ul class="ops-ov" aria-label="업무별 목표 — 누르면 그 일만 보기">' + G.map(function (g) { return opsOvRow(g, F, now); }).join("") + "</ul>";
    return '<section class="ops-ovw">' + foldHtml("opsOv", head, body, { open: false, cls: "ops-ovf" }) + "</section>";
  }
  function opsOvRow(g, F, now) {
    var on = F.proj !== "*" && F.proj === g.proj, c = g.c, pills = [];
    if (c.error) pills.push('<span class="ops-pill t-warn">오류 ' + c.error + "</span>");
    if (c.running) pills.push('<span class="ops-pill t-run">처리 중 ' + c.running + "</span>");
    if (c.wait) pills.push('<span class="ops-pill">대기 ' + c.wait + "</span>");
    if (c.decide) pills.push('<span class="ops-pill t-accent">자료 ' + c.decide + "</span>");
    if (c.blocked) pills.push('<span class="ops-pill">보류 ' + c.blocked + "</span>");
    if (c.done) pills.push('<span class="ops-pill t-good">확정 ' + c.done + "</span>");
    var goal = g.goal && !g.goal.missing ? '<span class="ops-ov-g"><b>' + esc(g.goal.kind) + "</b> " + esc(OPS_EASY.purposeT(g.goal.t) || g.goal.t) + "</span>" : '<span class="ops-ov-g muted">목표가 노트에 아직 없어요</span>';
    var rdy = '<span class="ops-ov-l"><b>준비</b> 자료 나온 일 ' + (c.decide + c.done) + " / " + g.n + '개 <span class="muted">· 처리 중 ' + c.running + " · 대기 " + c.wait + "</span></span>";
    var d = g.decideItem, now1 = d && d.state === "error" ? '<span class="ops-ov-l"><b>결정할 것</b> ' + esc(d.title) + " — " + esc(OPS.decideText(d)) + "</span>"
      : c.decide ? '<span class="ops-ov-l"><b>결정할 것</b> <span class="muted">자료 ' + c.decide + "개 — " + esc(OPS.decideText({ state: "review" })) + "</span></span>"
      : d && d.state === "blocked" ? '<span class="ops-ov-l"><b>밖에서 할 일 남음</b> ' + esc(d.title) + (d.reason ? ' <span class="muted">— ' + esc(d.reason.length > 80 ? d.reason.slice(0, 80) + "…" : d.reason) + "</span>" : "") + "</span>"
      : g.first && g.first.step ? '<span class="ops-ov-l"><b>지금 단계</b> ' + esc(g.first.step) + "</span>" : "";
    /* 최근 나온 자료 — 묶음 거르기 단추 밖의 링크(누르면 바로 그 자료 자세히) */
    var L = g.latest, res = L ? '<a class="ops-ov-r" href="' + opsHref(L.id) + '" data-act="opsopen" data-id="' + esc(L.id) + '"><b>최근 자료</b> ' + esc(L.summary || L.title) + ' <span class="muted">· ' + esc(OPS.STATES[L.state].short + (L.updatedAt ? " · " + OPS.ago(now - L.updatedAt) : "")) + "</span> <span aria-hidden=\"true\">→</span></a>"
      : '<span class="ops-ov-r muted">아직 나온 자료 없음' + (c.wait ? " — 대기 " + c.wait + "개는 실행 전이에요" : "") + "</span>";
    return '<li><button type="button" class="ops-ov-b' + (on ? " on" : "") + '" data-act="opsgrp" data-v="' + esc(g.proj) + '" aria-pressed="' + on + '" aria-label="' + esc(OPS.CATS[g.cat].label + " " + g.name + " — " + (on ? "거르기 풀기" : "이 일만 보기")) + '">' +
      '<span class="ops-ov-h"><span class="ops-ov-n">' + OPS.CATS[g.cat].icon + " " + esc(g.name) + ' <span class="small muted">' + g.n + "개</span></span>" + '<span class="ops-ov-p">' + pills.join("") + "</span></span>" +
      goal + rdy + now1 + "</button>" + res + "</li>";
  }
  function opsCountLine(n, all) {
    var on = opsFOn();
    if (!on) return "모두 " + all + "개 · 내 결정부터";   /* 「다른 업무는 계속」은 네 칸 아래 한 줄에 한 번만 */
    return "거른 결과 " + n + "개 / 모두 " + all + "개" + ' <button type="button" class="btn quiet ops-clear" data-act="opsclear">거르기 풀기</button>';
  }
  /* 위 머리(2026-12-27): 첫 화면엔 ① 머리(판 시각 · 다시 받기 · 전체 일시정지 · 자동 진행) ② 지금 바로 알아야 할 경고만
     ③ 「지금 상태」 한 칸(일시정지 · 자동 진행 · 셈 · 보는 범위 · 넘긴 일 접기) ④ 처리 중 · 못 보낸 판 전체 명령만 — 나머지(⚙ 설정 · 자동 진행으로 한 일 · 끝난 명령 · 되풀이 안내 · 📒 학습 줄)는
     「⚙ 설정 · 기록 · 안내」 한 줄 접기(opsMoreHtml). 그 아래가 곧 🎯 미션 · 네 칸 · 목록(실제 할 일). 글 · 단추 · 계약은 그대로 옮기기만 */
  var opsMoreLater = null;   /* 폰에서 목록 아래에 그릴 「⚙ 설정 · 기록 · 안내」 재료(opsTop 이 셈) */
  function opsTop(moreDown) {
    var B = S.ops, now = Date.now(), conn = opsConn(), fr = OPS.fresh(B, now, opsCmdsAll()), can = opsCanWrite(), ok = !!(B && B.ok);
    /* 서버가 지금 답하지 않으면(끊김 · 읽기 실패 · 아직 서버 판 전) 보이는 것은 「이전 자료」 — 맥 판과 구분한다 */
    var prev = ok && (conn.off || !!S.opsErr || !S.opsRead);
    var age = ok && B.updatedAt ? (prev ? "이전 자료 · 마지막으로 받은 판 " : "맥 판 ") + opsTime(B.updatedAt) + " 바뀜 · " + OPS.ago(fr.age) : S.opsRead ? "맥 판 없음" : "판 받는 중…";
    var h = '<section class="ops-top"><div class="ops-th"><h2 class="ops-h">업무 현황 <span class="small muted ops-age" id="ops-age">' + esc(age) + "</span></h2>";
    h += '<span class="ops-th-acts"><button type="button" class="btn ops-btn" data-act="opsrefresh" aria-label="업무 판 지금 다시 받기"' + (S.opsRefreshing || !S.db ? " disabled" : "") + ">" + (S.opsRefreshing ? "받는 중…" : "🔄 다시 받기") + "</button>";
    if (ok) {
      h += opsPauseBtn(B, can) + opsDelegateBtn(B, can);
    }
    h += "</span></div>";
    if (typeof abilGoHtml === "function" && !(ok && B.items.length)) h += abilGoHtml(true);   /* 🧩 스킬·에이전트로 — 판이 없을 땐 여기 한 줄, 판이 있으면 찾기 줄 오른쪽(폰 첫 화면에 내 결정 줄이 남게) */
    /* 지금 바로 알아야 할 것만(⚠ · 서버 확인 전 · 단추가 꺼진 까닭) — 되풀이 안내는 접기로 */
    var warns = [], info = [];
    if (conn.off) warns.push("⚠ " + conn.t);
    if (fr.stale && fr.why === "run") warns.push("⚠ 만드는 중인 일이 있는데 맥 소식이 " + OPS.ago(fr.age) + "부터 없어요 — 맥이 꺼졌거나 실행기가 멈췄을 수 있어요.");
    else if (fr.stale) warns.push("⚠ 보낸 명령을 맥이 " + Math.round(fr.cmdAge / 60000) + "분째 받지 않았어요 — 맥이 꺼졌거나 실행기가 멈췄을 수 있어요.");
    else if (ok && fr.age != null && fr.age > 30 * 60000 && !prev) info.push("맥은 바뀐 게 있을 때만 판을 올려요 — 시간이 지나도 그대로면 바뀐 게 없는 거예요(명령은 5분마다 확인).");
    if (S.opsErr) warns.push("⚠ 서버가 판을 주지 않았어요 (" + S.opsErr + ") — 보이는 것은 이전 자료예요.");
    else if (ok && !S.opsRead) warns.push("서버 확인 전 — 보이는 것은 이 기기에 남은 이전 자료예요.");
    if (ok && B.dropped) info.push("판에서 모양이 틀린 줄 " + B.dropped + "개는 뺐어요.");
    if (S.opsRead && !S.opsCmdRead) warns.push("보낸 명령 기록을 받는 중 — 받기 전엔 단추를 잠시 꺼 둬요(두 번 보내기 방지).");
    if (S.readOnly) warns.push("이 계정은 보기만 할 수 있어요.");
    if (warns.length) h += '<ul class="ops-warns" role="status">' + warns.map(function (w) { return "<li" + (/^⚠/.test(w) ? ' class="warn"' : "") + ">" + esc(w) + "</li>"; }).join("") + "</ul>";
    if (ok) h += opsNowHtml(B, now);
    /* 판 전체 명령 — 보내는 중 · 맥 대기 · 못 받음 · 거절처럼 지금 볼 것만 여기, 끝난 것은 기록으로 */
    /* 실패 · 거절(경고)은 시간이 지나도 숨기지 않는다 — 24시간 안 경고와 가장 최근 경고 하나는 늘 위, 그보다 오래된 경고는 접기 안에 기한 없이 */
    var gc = OPS.cmdsFor(opsCmdsAll(), "").slice().sort(function (a, b) { return b.at - a.at; }), live = [], done = [], lastWarn = null;
    gc.forEach(function (c) { var st = opsCmdSt(c, now), warn = st.tone === "warn"; if (warn && !lastWarn) lastWarn = c; (st.open || (warn && (c === lastWarn || now - c.at < 24 * 3600 * 1000)) ? live : done).push(c); });
    h += opsMsgHtml("*") + opsCmdLines(live, 2, now, true);
    opsMoreLater = ok && moreDown ? [B, now, can, info, done] : null;
    if (ok && !moreDown) h += opsMoreHtml(B, now, can, info, done);
    else if (!ok && typeof learnGoHtml === "function") h += learnGoHtml();   /* 📒 판이 없을 때도 학습 모아보기로 가는 길(찾기 줄이 없음) */
    return h + "</section>";
  }

  /* 「지금 상태」 한 칸(2026-12-27 — 글 100자 안팎): ⏸ 전체 일시정지 한 줄 · 자동 진행 한 줄(켜짐이면 시작 · 다음 시각, 실패만 경고로) ·
     고른 범위 한 줄(위 단추는 판 전체) · 넘긴 일 접기. 끝난 자동 진행의 수 · 시각 · 상태 글과 셈 한 줄은 「⚙ 설정 · 기록 · 안내」(opsMoreHtml) 안. 셋 다 없으면 안 그림
     고른 범위(프로젝트 · 미션 · 찾기) — 넘긴 일은 그 범위 것만 「이 범위 a / 전체 b」 */
  function opsNowHtml(B, now) {
    var V = OPS.delegateView(B, now), all = OPS.sort(B.items), sc = typeof opsScope === "function" ? opsScope(all) : null;
    if (!V && !B.paused && !sc) return "";
    var inSc = function (x) { return !sc || !!sc.ids[x.id]; }, handed = V ? V.handed.filter(inSc) : [], part = function (a, b) { return sc ? "이 범위 " + a + " / 전체 " + b : String(b); };
    var h = '<section class="ops-dg ops-now' + (V && V.on ? " on" : "") + (B.paused ? " paused" : "") + '" aria-label="' + (V ? "자동 진행 현황" : "지금 상태") + '">';
    if (B.paused) h += '<p class="ops-dg-h ops-now-p"><b>⏸ 전체 일시정지</b> <span class="small muted">새 일 시작 안 함</span></p>';
    if (V) h += '<p class="ops-dg-h"><b>' + (V.on ? "▶ 자동 진행 중" : "■ 자동 진행 끝") + "</b>" + (V.on && (V.since || V.wait) ? ' <span class="small muted">' + esc([V.since, V.wait].filter(Boolean).join(" · ")) + "</span>" : "") +
      (V.d.failed ? ' <span class="ops-tag t-warn">실패 ' + V.d.failed + "</span>" : "") + "</p>";
    /* 미션을 골랐으면 이름은 바로 아래 미션 요약에 있으니 다시 적지 않는다 */
    if (sc) h += '<p class="small ops-dg-sc">🔎 ' + (typeof opsMisOn === "function" && opsMisOn() ? "고른 미션" : "<b>" + esc(sc.name) + "</b>") + " " + sc.n + '개만 보는 중 <span class="muted">· 위 단추는 판 전체</span></p>';
    if (handed.length) {
      var hb = {}; handed.forEach(function (x) { hb[x.deleg.kind] = (hb[x.deleg.kind] || 0) + 1; });
      var head = "넘긴 일 " + part(handed.length, V.handed.length) + ' <span class="small muted">' + esc(Object.keys(OPS.HAND).filter(function (k) { return hb[k]; }).map(function (k) { return (k === "decide" ? "그때 정하라고 넘긴 것" : OPS.HAND[k].label) + " " + hb[k]; }).join(" · ")) + "</span>";   /* 「내가 정할 것」은 지금 셈(hfTotal)에만 쓴다 — 같은 이름 다른 수 방지 */
      h += foldHtml("opsDgHand", head, '<ul class="ops-dg-l">' + handed.map(function (x) {
        return '<li><a class="ops-dg-a" href="' + opsHref(x.id) + '" data-act="opsopen" data-id="' + esc(x.id) + '"><span class="ops-tag t-' + (x.deleg.kind === "error" ? "warn" : x.deleg.kind === "decide" ? "accent" : "none") + '">' + esc(OPS.HAND[x.deleg.kind].label) + "</span> <b>" + esc(x.title) + "</b></a>" +
          (x.deleg.handoff ? '<span class="small muted ops-dg-r">' + esc(x.deleg.handoff) + "</span>" : "") + "</li>";
      }).join("") + "</ul>", { open: false, flat: true });
    }
    return h + "</section>";
  }
  /* ⚙ 설정 · 기록 · 안내 — 한 줄 접기. 자동 진행 설정(미션 · 이 일 스위치) · 자동 진행으로 한 일 · 끝난 판 전체 명령 · 되풀이 안내 · 📒 학습 줄.
     접힌 머리에도 수(켠 일 · 한 일 · 명령 · 안내)를 남겨 열지 않아도 무엇이 있는지 안다 */
  function opsMoreHtml(B, now, can, info, done) {
    var V = OPS.delegateView(B, now), all = OPS.sort(B.items), sc = typeof opsScope === "function" ? opsScope(all) : null, inSc = function (x) { return !sc || !!sc.ids[x.id]; };
    var did = V ? V.did.filter(inSc) : [], ac = OPS.autoCount(all), part = function (a, b) { return sc ? "이 범위 " + a + " / 전체 " + b : String(b); };
    var doneL = done.filter(function (c) { return now - c.at < 3 * 24 * 3600 * 1000 || opsCmdSt(c, now).tone === "warn"; });   /* 실패 · 거절은 3일이 지나도 남김 */
    var notes = info.slice();
    if (V && !V.on && V.status) notes.unshift(V.status);
    var b = "";
    /* 자동 진행 기록 — 위 「지금 상태」에서 뺀 것: 끝난 까닭 · 시작 시각 · 셈(판 전체) · 지금 하는 일 */
    if (V) b += '<p class="small ops-dg-rec"><b>' + (V.on ? "▶ " : "■ ") + esc(V.head) + "</b>" + (V.since && !V.on ? ' <span class="muted">' + esc(V.since) + "</span>" : "") + ' <span class="ops-dg-n">' +
      (sc ? '<span class="ops-tag t-none">판 전체</span> ' : "") + esc(V.tally) + (V.on && V.status ? ' <span class="muted">· ' + esc(V.status) + "</span>" : "") + "</span></p>";
    if (sc && V) b += '<p class="small ops-dg-sc">🔎 ' + esc(sc.name) + ": 넘긴 일 " + V.handed.filter(inSc).length + " / 전체 " + V.handed.length + " · 자동 진행으로 한 일 " + did.length + " / 전체 " + V.did.length + "</p>";
    if (typeof opsAutoSet === "function") b += opsAutoSet(B, now, can);   /* ⚙ 자동 진행 설정 — 미션 · 이 일 스위치(home-ops-mis.js) */
    if (did.length) b += foldHtml("opsDgDid", "자동 진행으로 한 일 " + part(did.length, V.did.length), '<ul class="ops-dg-l">' + did.map(function (x) {
      return '<li><a class="ops-dg-a" href="' + opsHref(x.id) + '" data-act="opsopen" data-id="' + esc(x.id) + '"><b>' + esc(x.title) + "</b></a>" + '<span class="small muted ops-dg-r">' + esc(x.deleg.did) + "</span></li>";
    }).join("") + "</ul>", { open: false, flat: true });
    if (doneL.length) b += '<p class="small ops-more-h"><b>최근 보낸 판 전체 명령</b></p>' + opsCmdLines(doneL, 3, now, true);
    if (typeof opsScopeNote === "function") b += opsScopeNote(B.items);
    if (notes.length) b += '<ul class="ops-warns ops-more-n">' + notes.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>";
    if (typeof learnGoHtml === "function") b += learnGoHtml();   /* 📒 업무 학습 오늘 · 이번 주 · 전체 — 찾기 줄 📒 단추로도 바로 */
    var bits = ["켠 일 " + ac.on + " / " + ac.all];
    if (did.length) bits.push("한 일 " + did.length);
    if (doneL.length) bits.push("명령 " + Math.min(doneL.length, 3));
    if (notes.length) bits.push("안내 " + notes.length);
    var head = "⚙ 설정 · 기록 · 안내 <span class=\"small muted\">" + esc(bits.join(" · ")) + "</span>";
    return '<div class="ops-more">' + foldHtml("opsMore", head, b, { open: false, flat: true }) + "</div>";
  }
  /* ▶ 자동 진행 (2026-12-25 동욱 「일다맡기기 버튼으로 태스크 다 알아서 진행」 → 같은 날 「세련되고 직관적 단어로」 — 화면 이름 「자동 진행」, 계약 delegate 그대로)
     한 번 누르면 맥이 할 수 있는 일을 끝까지 돌린다 — 초안 · 미리 준비 · 원본이 바뀐 낡은 초안 새 판 · 독립 다음 단계. 꺼 둔 미션 · 일은 건너뛴다.
     내가 정할 것 · 직접 할 일 · 바깥 일 · 확인 필요는 「넘긴 일」로 모으고 다른 일은 계속한다. 확정 · 완료 · 발송 · 유료 호출은 하지 않는다.
     옛 실행기(판에 caps 없음)면 단추를 끄고 까닭을 적는다. */
  /* ⏸ 전체 일시정지 · ▶ 전체 다시 진행 — 위 머리 · 업무진행(home-worktabs.js)이 같이 쓴다 */
  function opsPauseBtn(B, can) {
    var act = B.paused ? "resume" : "pause", ck = opsCan(act, null), busy = S.opsBusy["*"];
    return '<button type="button" class="btn ops-btn' + (B.paused ? " primary" : "") + '" data-act="opscmd" data-a="' + act + '" data-id=""' + (can && ck.ok && !busy ? "" : " disabled") + (ck.ok ? "" : ' title="' + esc(ck.why) + '"') + ">" + (busy && busy !== "delegate" && busy !== "undelegate" ? "보내는 중…" : B.paused ? "▶ 전체 다시 진행" : "⏸ 전체 일시정지") + "</button>";
  }
  function opsDelegateBtn(B, can) {
    var on = !!(B.delegate && B.delegate.on), act = on ? "undelegate" : "delegate", ck = opsCan(act, null), busy = S.opsBusy["*"];
    return '<button type="button" class="btn ops-btn ops-dg-btn' + (on ? "" : " primary") + '" data-act="opscmd" data-a="' + act + '" data-id=""' + (can && ck.ok && !busy ? "" : " disabled") +
      (ck.ok ? ' title="' + (on ? "자동 진행을 끝내요 — 도는 초안만 마저 끝내고, 만든 자료는 그대로예요" : "켜 둔 미션 · 일을 맥이 끝까지 진행하고, 내가 정할 것 · 직접 할 일만 모아 넘겨요. 확정 · 완료 · 발송 · 유료 호출은 하지 않아요") + '"' : ' title="' + esc(ck.why) + '"') + ">" +
      (busy === act ? "보내는 중…" : (on ? "■ 자동 진행 종료" : "▶ 자동 진행 시작") + (opsFOn() ? " (판 전체)" : "")) + "</button>";
  }
  function opsEmpty() {
    var B = S.ops;
    if (B && B.why === "version") return '<section class="card ops-empty"><p><b>맥이 새 형식(' + esc(String(B.version)) + ')의 업무 판을 올렸어요.</b></p><p class="small muted">홈을 새로고침해 최신 판으로 열어 주세요. 그래도 같으면 홈 업데이트가 필요해요.</p></section>';
    if (!S.opsRead && !S.opsErr) return '<section class="card ops-empty"><p class="muted">업무 판을 불러오는 중이에요…</p></section>';
    return '<section class="card ops-empty"><p><b>아직 맥에서 업무 판이 올라오지 않았어요.</b></p><p class="small muted">맥 실행기가 켜지면 실습 · 프로젝트 진행이 여기 자동으로 떠요. 오늘 할 일은 「🎯 오늘 실행」에 그대로 있어요.</p></section>';
  }
  function opsSideEmpty(LB) {
    return '<p class="muted">왼쪽에서 항목을 고르면 결재서(안건 · 확인할 점 · 목적 · 확정 범위)가 여기 떠요.</p>' + (LB.n.decide ? '<p class="small"><b>내 결정 ' + LB.n.decide + "개</b>가 맨 위예요.</p>" : "");
  }
  /* 목록 — 네 칸(내 결정 → 직접 할 일 → AI가 처리한 일 → 참고자료)별, 칸 안은 작은 묶음(오류 · 밖에서 할 일 · 자료 필요 · 실습 …) 차례.
     전체 보기: 내 결정 · 직접 할 일은 펼침, AI 처리 · 참고는 접음(연 항목이 있으면 펼침). 칸을 고르면 그 칸만 다 펼침. LB = OPSL.board(거른 항목) */
  function opsListHtml(LB, wide) {
    var F = S.opsF, ids = opsLaneIds(F.st);
    if (!ids.some(function (k) { return LB.n[k]; })) return '<p class="ops-none">조건에 맞는 항목이 없어요. <button type="button" class="btn quiet" data-act="opsclear">거르기 풀기</button></p>';
    var now = Date.now(), h = "";
    ids.forEach(function (k) {
      var L = LB.by[k]; if (!L.length) return;
      var lane = OPSL.LANE[k], has = L.some(function (x) { return x.id === S.opsOpen; }), subs = OPSL.subsOf(LB, k);
      var body = subs.map(function (sb) {
        var rows = L.filter(function (x) { return x.lane.sub === sb.id; });
        var C = opsFlowCommon(rows);   /* 묶음 카드 전부에 같은 흐름 줄만 머리에 한 번 · 카드에서 뺌 */
        return (subs.length > 1 ? '<h4 class="ops-sh">' + esc(sb.label) + ' <span class="num">' + sb.n + "</span></h4>" : "") + opsFlowShared(rows, C) + '<ul class="ops-rows">' + rows.map(function (x) { return opsRow(x, wide, now, C); }).join("") + "</ul>";
      }).join("");
      var head = lane.icon + " " + esc(lane.label) + ' <span class="num">' + L.length + '</span> <span class="small muted">' + esc(subs.map(function (sb) { return sb.label + " " + sb.n; }).join(" · ")) + "</span>";
      var folded = F.st === "all" && (k === "ai" || k === "ref") && !has;
      h += '<section class="ops-grp ops-lane l-' + k + '" id="ops-lane-' + k + '">' + (folded ? foldHtml("opsLane:" + k, head, '<p class="small muted ops-gn">' + esc(lane.help) + "</p>" + body, { open: false })
        : '<h3 class="ops-gh">' + head + '</h3><p class="small muted ops-gn">' + esc(lane.help) + "</p>" + body) + "</section>";
    });
    return h;
  }
  /* 접힌 카드 소속 — 태스크 이름(굵게) 아래에 「프로젝트 · 미션」을 한글 표지로, 이름 전체를 줄바꿈해서(자르지 않음). 계산은 OPSM.pathOf */
  /* 허브 이름 → 실제 상위 프로젝트(L3) 이름. 지금 L3 목록에 있는 것만(옛 앵커 · 자료 없음은 ""), 홈 l3Name + L3.info */
  function opsUpOf(name) {
    try { if (typeof l3Name !== "function" || typeof L3 === "undefined" || !L3.info || !L3.data) return ""; var k = l3Name(name); return k && L3.info(L3.data(S.main), k) ? String(k) : ""; } catch (e) { return ""; }
  }
  function opsTitle(x) { return typeof OPSM !== "undefined" && OPSM.courseName ? OPSM.courseName(x) : x.title; }   /* 강의는 옛 제목 「강의 · 」 앞머리를 뗀 강의 이름 — 「강의」 표지와 두 번 적지 않게 */
  function opsPathHtml(x, ago) {
    var s = typeof opsMisSlot === "function" ? opsMisSlot(x) : null, P = typeof OPSM !== "undefined" && OPSM.pathOf ? OPSM.pathOf(x, s, opsUpOf) : null;
    var ag = ago ? ' <span class="small muted ops-ago">· ' + esc(ago) + "</span>" : "";
    if (!P) return "<b>" + esc(opsTitle(x)) + "</b>" + ag;
    /* 2026-12-27 — 소속은 표지 칸(다단) 대신 이름 아래 한 줄: 「상위 › 허브 · 🎯 미션」. 표지 글은 화면 읽기용으로만 두고,
       값이 「없음 · 확인 중 · 해당 없음」처럼 표지 없이는 뜻이 안 서는 줄만 표지를 보인다(data-pl). 덧말은 접힌 줄에선 숨기고 title 로 */
    var notes = P.rows.filter(function (r) { return r.note; }).map(function (r) { return r.lb + " " + r.text + " — " + r.note; });
    return '<span class="ops-tk' + (P.unit === "태스크" ? " u-t" : "") + '"><span class="ops-ul">' + esc(P.unit) + "</span><b>" + esc(opsTitle(x)) + "</b>" + ag + "</span>" +
      (P.rows.length ? '<span class="ops-pth" role="group" aria-label="소속"' + (notes.length ? ' title="' + esc(notes.join("\n")) + '"' : "") + ">" + P.rows.map(function (r) {
        return "<span" + (/^(?:없음|확인 중|해당 없음)$/.test(r.text) ? ' data-pl="1"' : "") + ' class="ops-pr' + (r.tone ? " t-" + r.tone : "") + '"><span class="ops-pl">' + esc(r.lb) + '</span><span class="ops-pv">' + esc(r.text) + (r.note ? '<span class="ops-pn"> · ' + esc(r.note) + "</span>" : "") + "</span></span>";
      }).join("") + "</span>" : "");
  }
  /* 접힌 카드 = 간결한 목록 한 줄 묶음(2026-12-27): 이름(전체 폭) · 소속 한 줄 · 구체적 다음 행동 한 줄 · 딱지는 글로.
     칸 알약(밖에서 할 일 · 앞 일 기다림 …)은 바로 위 묶음 제목과 같은 말이라 목록에선 숨긴다(CSS — 글은 남음). 맥 흐름(flow) 중 한 묶음 카드 전부에 똑같이 붙은 안내는
     카드마다 되풀이하지 않고 묶음 제목 아래 한 번만(opsListHtml · opsFlowCommon — 그 묶음 카드 전부가 같을 때만) — 직접 할 일 칸은 그 대신 이 일의 단계 이름(「영상 1개 집행」)을 다음 행동으로 */
  function opsRow(x, wide, now, C) {
    var open = S.opsOpen === x.id, oc = OPS.openCmd(opsCmdsAll(), S.ops, x.id, now, S.opsOut), newer = open && S.opsShown[x.id] != null && S.opsShown[x.id] !== x.rev;
    var ago = x.updatedAt ? OPS.ago(now - x.updatedAt) : "";   /* 소속(프로젝트 · 미션)은 이름 아래 한 줄 — opsPathHtml */
    var L = x.lane || OPSL.lane(x), line2 = L.line, flow = opsFlowHtml(L, C);   /* 칸 · 작은 묶음 · 한 줄(결정할 것 · 직접 할 것 · 요약) · 딱지는 home-ops-lane.js · flow(사유 · 재개 조건 · 선행)는 home-ops-board.js */
    var sh = L.flowLane && L.lane === "do" && L.sub !== "error" ? String(x.step || "").split(" — ")[0].replace(/\s+/g, " ").trim() : "";   /* 직접 할 일 — 구체적 다음 행동(단계 이름) */
    var act = sh ? '<span class="small ops-nx">' + esc(sh) + "</span>" : line2 && !(L.flowLane && flow) ? '<span class="small ops-l2">' + esc(line2) + "</span>" : "";
    var room = open || typeof opsRoom !== "function" ? "" : opsRoom(x);   /* 접힌 카드에서도 한 번에 방으로 — 펼치면 자세히 맨 위 단추가 대신한다 */
    return '<li class="ops-row' + (open ? " open" : "") + (room ? " has-room" : "") + " g-" + OPS.groupOf(x) + " s-" + x.state + " l-" + L.lane + " ls-" + L.sub + '" id="ops-i-' + esc(x.id) + '">' +
      '<a class="ops-head" href="' + opsHref(x.id) + '" data-act="opsopen" data-id="' + esc(x.id) + '" aria-expanded="' + open + '"' + (open ? ' aria-current="true"' : "") + ">" +
      opsLanePill(L) + '<span class="ops-tt">' + opsPathHtml(x, ago) + act + flow + opsLaneTags(L) + "</span>" +
      '<span class="ops-rt">' + (x.paused || x.missionPaused ? '<span class="ops-pill t-warn" title="' + esc(OPS.autoOf(x, null).why.join(" · ")) + '">⏸ 자동 끔</span>' : "") + (oc ? '<span class="ops-pill t-' + oc.st.tone + '">' + esc(oc.st.phase === "sending" ? "전송 확인 중" : "보냄") + "</span>" : "") + (newer ? '<span class="ops-pill t-accent">새 판</span>' : "") + (typeof opsLearnRowPill === "function" ? opsLearnRowPill(x) : "") + '<span class="ops-fx" aria-hidden="true">' + (wide ? "›" : open ? "▴" : "▾") + "</span></span></a>" + (room ? '<a class="ops-rgo" href="' + esc(room) + '" aria-label="' + esc(opsTitle(x)) + ' — 톡방에서 바로 진행"><span aria-hidden="true">💬</span> 진행</a>' : "") +
      (open && !wide ? '<div class="ops-inline">' + opsDetail(x, now) + "</div>" : "") + "</li>";
  }
  /* 자세히 = 쉬운 결재서 (2026-12-25 동욱 「결제서류 형식으로 쉽고 자세하면서도 명확하게」 · 「결재의 맥락과 이유 목적 등이 쉽게 자세히 … 바로 해당 앱으로 넘어갈 수도」)
     후속(Codex 통합검수): 폰에서 먼저 보이는 것 = 결정할 것 · 그 앱 열기 → 안건 · 준비된 자료(요약) · 확인할 점(본문 「확인·결정할 것」 · 「남은 결정·실행」의 첫 1~2개)
       · 목적(출처만 떼고 기한은 남김) · 확정하면 / 확정 전에도(확정 범위) → ✓ 확정 · ✎ 고칠 점 적기(수정 칸으로 바로) · ↻ 다시 시도.
     「자세히 더 보기」 한 접기: 나머지 확인할 점 · 진행 상황 · 미리 준비한 단계 · 배정 근거(판단 이유) · 다음 행동 · 고치는 법 · 목적 전문 · 다음 단계 · 안내 원문.
     그 아래 자료 원문(전체) · ✎ 수정 지시 · 보낸 명령 · 📒 이 일 학습 · 근거 · 판 정보.
     글은 맥이 올린 값만 다듬는다(꾸밈 문법 · 출처 묶음 · 기록 날짜 · 판 번호 · 배정 건수 같은 기술 조각을 떼고, 여러 카드에 똑같이 붙는 안내는 첫 마디만) — 원문은 접기에 그대로, 없는 칸은 비우고 지어내지 않는다. */
  var OPS_DOC = {   /* 상태별 결재서 글 — 결정할 것(짧게) · 준비 칸 이름 · 딱지 · 원문 제목 · 확정 / 고치기 뜻 */
    review: { dec: "이 자료를 확정할지 · 고칠지", prep: "준비된 자료", tag: "맥이 만든 자료", tagTone: "good", body: "자료 원문",
      ok: "이 자료가 맞다고 정해요", okTail: " — 발송 · 집행 · 태스크 완료는 따로예요.", fixBtn: "✎ 고칠 점 적기",
      fix: "「✎ 수정 지시」에 고칠 점을 적어 보내면, 맥이 고쳐 새 자료를 올려요. 그때 다시 결재해요." },
    blocked: { dec: "바깥 단계를 직접 한 뒤 다시 시도할지", prep: "준비한 절차", tag: "준비만 함 · 실행 안 함", tagTone: "", body: "준비한 절차 원문", fixBtn: "✎ 다른 방법 알리기",
      fix: "바깥 단계를 직접 끝낸 뒤 「↻ 다시 시도」 · 다른 방법이면 「✎ 수정 지시」로 알려 주세요." },
    error: { dec: "다시 시도할지 · 지시를 보낼지", prep: "마지막 자료", tag: "오류로 멈춤", tagTone: "warn", body: "마지막 자료 원문", now: "실행 중 오류로 멈췄어요.", fixBtn: "✎ 푸는 법 알리기",
      fix: "「↻ 다시 시도」를 누르거나, 「✎ 수정 지시」로 어떻게 풀지 알려 주세요." },
    running: { prep: "준비한 체크자료", tag: "실행 전", tagTone: "", body: "체크자료 원문 (실행 전)", fixBtn: "✎ 미리 고칠 점", fix: "고칠 게 보이면 「✎ 수정 지시」로 미리 알려 주세요." },
    ready: { prep: "준비한 체크자료", tag: "실행 전", tagTone: "", body: "체크자료 원문 (실행 전)", fixBtn: "✎ 미리 고칠 점", fix: "고칠 게 보이면 「✎ 수정 지시」로 미리 알려 주세요." },
    waiting: { prep: "준비한 체크자료", tag: "실행 전", tagTone: "", body: "체크자료 원문 (실행 전)", fixBtn: "✎ 미리 고칠 점", fix: "고칠 게 보이면 「✎ 수정 지시」로 미리 알려 주세요." },
    accepted: { prep: "확정한 결과", tag: "확정함", tagTone: "good", body: "확정한 결과 원문",
      ok: "결과 자료만 정했어요", okTail: " — 발송 · 집행 · 태스크 완료는 아직이에요. 필요하면 원래 앱에서 이어 가요." }
  };
  /* 쉬운 말로 다듬기 — 순수 함수(시험: tests/home/ops.cjs). 값을 지어내지 않고 떼거나 나누기만 한다. 사람 이름 · 사례는 넣지 않는다(꼴만 본다) */
  var EASY_SRC = /^(?:[^「」:：]{0,24}「[^」]{1,120}」(?:\s*\([^)]{0,40}\))?|https?:\/\/\S+)$/;   /* 출처 묶음 한 조각 — 「이름」 꼴이나 주소만 */
  var EASY_BY = /\s*\(\d{4}-\d{2}-\d{2}\s+(?![^)]*(?:까지|마감|기한|부터|이전|전에|목표))[^)\d]{1,16}\)/g;   /* (2026-11-25 누구 결정) 기록 꼬리 — 기한 말이 든 괄호 · 날짜만 있는 괄호는 둔다 */
  var EASY_DUE = /까지|마감|기한|\d{1,2}월\s*\d{1,2}일|\d{4}-\d{2}-\d{2}/;
  var EASY_CHECK = /확인·결정할 것|확인할 것|결정할 것|남은 결정·실행/;   /* 본문에서 결재자 몫을 적는 절 제목 */
  var OPS_EASY = {
    /* 꾸밈 문법 떼기 — [이름](주소) · [[노트|이름]] → 이름, `코드` · **굵게** → 글만 */
    plain: function (s) {
      return String(s || "").replace(/!?\[([^\]\n]{1,200})\]\([^)\s]{0,2000}\)/g, "$1").replace(/\[\[([^\]|\n]{1,200})(?:\|([^\]\n]{1,200}))?\]\]/g, function (m, a, b) { return b || a; })
        .replace(/`([^`\n]{1,300})`/g, "$1").replace(/(\*\*|__)(?=\S)([^\n]*?\S)\1/g, "$2").replace(/<br\s*\/?>/gi, " ").replace(/\s+/g, " ").trim();
    },
    /* 목적 — goalText 본문에서 출처 묶음(「강의」 · 「노트」 · 주소 …:)과 (날짜 누구) 기록 꼬리만 떼고 앞 두 문장 + 뒤에 있는 기한 문장 하나 */
    purpose: function (goal) { return OPS_EASY.purposeT(OPS.goalText(goal).t); },
    purposeT: function (body) {   /* 머리(「… 목적 —」)를 뗀 본문으로 — 개관 묶음 목표도 같은 다듬기 */
      var b = OPS_EASY.plain(body); if (!b) return "";
      var c = b.search(/[:：]\s/);
      if (c > 0 && c < 240 && b.slice(0, c).split(/\s+·\s+/).every(function (seg) { return EASY_SRC.test(seg.trim()); })) b = b.slice(c + 1).trim();
      b = b.replace(EASY_BY, "").trim();
      var cut = b.search(/\s+·\s+결과물[:：]/), main = cut > 0 ? b.slice(0, cut) : b;
      var ss = (main.match(/[^.!?。]+(?:[.!?。]+|$)/g) || [main]).map(function (s) { return s.trim(); }).filter(Boolean);
      var out = ss.slice(0, 2), due = ss.slice(2).filter(function (s) { return EASY_DUE.test(s); })[0];
      if (due) out.push(due);
      var t = out.join(" ");
      return t.length > 240 ? t.slice(0, 238) + "…" : t;
    },
    /* 지금 단계 — 「이름 — ⏳ 진행 · 📎 준비 · 🔑 직접」 꼴이면 나눈다(표시가 없으면 통째로 안건) */
    step: function (step) {
      var o = { head: "", now: [], ready: [], me: [] }; step = OPS_EASY.plain(step); if (!step) return o;
      var i = step.indexOf(" — "), head = i > 0 ? step.slice(0, i) : step, tail = i > 0 ? step.slice(i + 3) : "", rest = [];
      if (tail && /⏳|📎|🔑/.test(tail)) tail.split(/\s+·\s+/).forEach(function (seg) {
        var t = seg.replace(/^(?:⏳|📎|🔑)\uFE0F?\s*/, "").trim(); if (!t) return;
        if (/^⏳/.test(seg)) o.now.push(t); else if (/^📎/.test(seg)) o.ready.push(t); else if (/^🔑/.test(seg)) o.me.push(t); else rest.push(seg.trim());
      });
      else if (tail) rest.push(tail);
      o.head = [head].concat(rest).join(" — ");
      return o;
    },
    /* 확인할 점 — 본문의 「… 확인·결정할 것」 · 「남은 결정·실행 (…)」 절 항목을 차례대로. 「결정: …」 「실행(바깥 일): …」 머리는 딱지로 */
    checks: function (text) {
      var out = [], on = false;
      String(text || "").split("\n").forEach(function (ln) {
        var h = /^\s{0,3}#{1,6}\s+(.*)$/.exec(ln);
        if (h) { on = EASY_CHECK.test(h[1]); return; }
        if (!on || out.length >= 12) return;
        var m = /^\s*(?:[-*+•]|\d{1,2}[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/.exec(ln); if (!m) return;
        var t = OPS_EASY.plain(m[1]), k = "", p = /^(결정|확인|실행|직접)(?:\s*\(([^)]{1,20})\))?\s*[:：]\s*(.+)$/.exec(t);
        if (p) { k = p[1] + (p[2] ? " · " + p[2] : ""); t = p[3]; }
        if (t) out.push({ k: k, t: t.length > 300 ? t.slice(0, 298) + "…" : t });
      });
      return out;
    },
    /* 상태 안내(reason) — 「후속 N단계까지 미리 준비」 · 「바로 써도 돼요」 · 「결정이 걸린 단계」는 뜻으로, 배정 건수 · 컨펌/의견 상투어는 뗀다(못 알아본 꼴이면 원문 그대로) */
    reason: function (reason) {
      var raw = String(reason || "").trim(), o = { ahead: 0, useNow: false, decide: false, text: raw }, rest = [], hit = false;
      raw.split(/\s+(?:·|—)\s+/).forEach(function (seg) {
        var t = seg.trim(), m; if (!t) return;
        if ((m = /^후속\s*(\d{1,2})\s*단계까지 미리 준비/.exec(t))) { o.ahead = +m[1]; hit = true; return; }
        if (/바로 써도 돼요|따로 확정할 필요 없/.test(t)) { o.useNow = hit = true; return; }
        if (/결정이 걸린 단계/.test(t)) { o.decide = hit = true; return; }
        if (/「[^」]{1,20}」\s*\d+\s*건|몫은\s|^컨펌|고칠 점은 의견으로|보고 정해 주세요$/.test(t)) { hit = true; return; }
        rest.push(t);
      });
      if (hit) o.text = rest.join(" · ");
      return o;
    },
    /* 판단 이유(배정 근거) — 「 · 」 조각 중 기술 조각(업무 판정 배정 · 기준판 … · 담당 …)과 목표를 되풀이하는 「왜: …」를 뺀다 */
    why: function (why, goal) {
      var g = OPS.goalText(goal).t;
      return String(why || "").split(/\s+·\s+/).map(function (t) { return t.trim(); }).filter(function (t) {
        if (!t || /^(?:업무 판정|기준판(?:\s|$)|담당\s)/.test(t)) return false;
        var w = /^왜:\s*(.+)$/.exec(t); return !(w && g && g.indexOf(w[1].trim().slice(0, 40)) >= 0);
      }).join(" · ");
    },
    /* 다음(next) — 「… 컨펌 뒤 다음 단계: X」 · 「… 컨펌 → 다음 단계: X」 · 「… 컨펌 뒤 이 일의 남은 단계 없음 — …」 · 「누구 결정: Y →」 · 「누구가 직접(…): Z · 준비자료 컨펌 …」 · 「고칠 점은 의견으로(단계당 N번)」 */
    next: function (next) {
      var raw = String(next || "").trim(), s = raw, o = { after: "", end: "", decide: "", direct: "", limit: "", useNow: false, raw: raw };
      var L = /\s*·\s*고칠 점은 의견으로(?:\(([^)]{1,20})\))?\s*$/.exec(s); if (L) { o.limit = L[1] || ""; s = s.slice(0, L.index); }
      o.useNow = /바로 써도 돼요/.test(s);
      var a = /(?:컨펌|확정)(?:\s*뒤)?\s*(?:→\s*)?다음 단계:\s*(.+)$/.exec(s), e;
      if (a) o.after = OPS_EASY.step(a[1]).head;
      else if ((e = /(?:컨펌|확정)(?:\s*뒤)?\s*(?:→\s*)?(이 일의 남은 단계 없음.*)$/.exec(s))) o.end = e[1].trim();
      var d = /^[^\s:：·→]{1,12}\s*결정:\s*(.+?)\s*→/.exec(s); if (d) o.decide = OPS_EASY.plain(d[1]);
      var r = /^[^:：·→]{0,12}직접(?:\([^)]{0,30}\))?[:：]\s*(.+?)\s*·\s*(?:준비자료\s*)?(?:컨펌|확정)/.exec(s); if (r) o.direct = OPS_EASY.plain(r[1]);
      return o;
    },
    /* 같은 안내가 판의 여러 카드(3개 넘게)에 똑같이 붙으면 그 카드만의 사정이 아니다 — 첫 마디만 보이고 나머지는 더 보기에 */
    common: function (text, items, key) {
      if (!text) return false; var n = 0;
      (items || []).forEach(function (y) { if (y[key] === text) n++; });
      return n >= 3;
    },
    first: function (text) { text = String(text || ""); var i = text.indexOf(" — "); return i > 0 ? text.slice(0, i) : text; },
    /* 원래 앱 이름 — x.href(이미 안전 검사를 거친 주소)의 첫 폴더를 앱 표(BRAINY_APP.apps)와 맞춰 「강의 실습 열기」처럼 */
    appLabel: function (x, apps, homePath) {
      if (!x.href) return "";
      if (x.hrefWhere === "home") return "홈에서 열기";
      var root = String(homePath || "/").replace(/[^/]*\/[^/]*$/, ""), h = x.href.split(/[?#]/)[0];
      var seg = h.indexOf(root) === 0 ? h.slice(root.length).split("/")[0] : "";
      var a = seg && (apps || []).filter(function (y) { return y.key === seg || String(y.url || "").replace(/^\.\.\//, "").split("/")[0] === seg; })[0];
      return a && a.name ? a.name + " 열기" : "원래 앱에서 열기";
    }
  };
  /* 교과서처럼 핵심 구절만 밑줄 — 글에서 첫 짧은 절(표지 · 머리말 · 괄호 앞까지, 5~30자)만 고른다. 순수 함수(시험: tests/home/ops.cjs 22) · 사례 전용 말 없음 */
  var OPS_MARK = {
    MIN: 5, MAX: 30,
    pick: function (text) {
      var t = String(text || ""), n = t.length, i = 0, tries = 0, M = OPS_MARK;
      while (tries++ < 4 && i < n) {
        while (i < n && /[\s\-*•·→>#:：—–.,;，。!?"'`)\]」』]/.test(t.charAt(i))) i++;
        if (i >= n) return null;
        var j = i, depth = 0, stop = "";
        while (j < n && j - i < M.MAX) {
          var c = t.charAt(j);
          if (c === "「" || c === "『" || c === "[") depth++;
          else if ((c === "」" || c === "』" || c === "]") && depth) depth--;
          else if (!depth) {
            if (/[—–:：·;，。!?→…(]/.test(c) || (c === "," ) || (c === "." && (j + 1 >= n || /\s/.test(t.charAt(j + 1)))) || (c === "-" && /\s/.test(t.charAt(j - 1) || "") && /\s/.test(t.charAt(j + 1) || ""))) { stop = c; break; }
          }
          j++;
        }
        var e = j;
        if (!stop && j < n) { var sp = t.lastIndexOf(" ", j); if (sp > i + M.MIN) e = sp; }   /* 잘릴 때는 낱말 끝에서 */
        while (e > i && /[\s\-*·,.，。!?…:：;]/.test(t.charAt(e - 1))) e--;
        var label = (stop === ":" || stop === "：") && n - j - 1 >= M.MIN;   /* 「머리말: 내용」 — 머리말이 아니라 내용을 */
        if (e - i >= M.MIN && !label) return [i, e];
        i = stop ? j + 1 : e + 1;
      }
      return null;
    }
  };
  /* 원래 앱 바로가기 — 안전 검사를 거친 앱 주소(x.hrefWhere 가 app)만. 홈 안 주소 · 홈 자기 자신 · 위험한 주소는 앱으로 오인하지 않으려 null */
  OPS_EASY.appTarget = function (x, apps, homePath) {
    if (!x || !x.href || x.hrefWhere !== "app") return null;
    var home = String(homePath || "/"), path = x.href.split(/[?#]/)[0];
    if (path === home || path === home.replace(/[^/]*$/, "")) return null;
    var root = home.replace(/[^/]*\/[^/]*$/, ""), seg = path.indexOf(root) === 0 ? path.slice(root.length).split("/")[0] : "";
    var a = seg && (apps || []).filter(function (y) { return y.key === seg || String(y.url || "").replace(/^\.\.\//, "").split("/")[0] === seg; })[0];
    if (a && a.key === "home") return null;
    var name = a && a.name ? String(a.name) : "";
    return { href: x.href, name: name, label: (name || "원래 앱") + "에서 이어 하기" };
  };
  /* 대본 직접 주소(전역 opsWorkTarget — home-ops-target.js)가 있으면 그쪽이 먼저 · 없거나 꼴이 이상하면 이전 동작(원래 앱 주소). 원래 작업실 단추 opsAppLink 는 따로 그대로 */
  function opsAppTarget(x) {
    var W = null;
    try { W = typeof opsWorkTarget === "function" ? opsWorkTarget(x) : null; } catch (e) { W = null; }
    if (W && typeof W.href === "string" && typeof W.label === "string" && W.label && /^\/[^\/\\\s"'<>`]/.test(W.href)) return { href: W.href, name: "", label: W.label };
    return OPS_EASY.appTarget(x, window.BRAINY_APP && window.BRAINY_APP.apps, location.pathname);
  }
  /* 방향 결정의 진짜 핵심 — 첫 구절을 무조건 긋지 않고 글이 말하는 곳만 고른다. 순수 함수 [시작, 끝] | null (사례 전용 말 없음)
     choice: 「…할지, …할지」 두 선택지(앞쪽은 조사 앞 낱말까지) · rec: 「…(A안)을 권하며」 추천(괄호 포함) · why: 「…(어·아·해)야 …할 수 있다」 이유 절 */
  var OPS_KEY = {
    MAX: 44,
    JI: /(?:을지|를지|할지|갈지|볼지|쓸지|줄지|낼지|둘지|될지|살지|들지|ㄹ지|는지|은지|인지|ㄴ지)$/,
    PART: /(?:와|과|을|를|은|는|이|가|의|에|에서|로|으로|도|만|까지|부터|보다|처럼|랑|하고|하며|하면|해서|한 뒤)$/,
    words: function (t) { var out = [], re = /\S+/g, m; while ((m = re.exec(t))) out.push({ w: m[0], s: m.index, e: m.index + m[0].length }); return out; },
    choice: function (t) {
      var W = OPS_KEY.words(t), i, j, a, core = function (w) { return w.replace(/[,，.。;·]+$/, ""); }, isJi = function (w) { var c = core(w); return c.length >= 3 && OPS_KEY.JI.test(c); };
      for (i = 0; i < W.length; i++) {
        if (!isJi(W[i].w)) continue;
        for (j = i + 1; j < W.length && j <= i + 4; j++) {
          if (/[.。·]$/.test(W[j - 1].w)) break;   /* 문장 · 항목이 끝났으면 다음 선택지가 아님 */
          if (!isJi(W[j].w)) continue;   /* 그 앞 낱말들은 두 번째 선택지의 일부(「혼자 찍을지」) */
          a = i; while (a > 0 && i - a < 2 && !/[,，.。;·—:：)]$/.test(W[a - 1].w) && !OPS_KEY.PART.test(W[a - 1].w) && /^[가-힣A-Za-z0-9(]/.test(W[a - 1].w)) a--;
          var en = W[j].s + core(W[j].w).length;
          if (en - W[a].s <= OPS_KEY.MAX) return [W[a].s, en];
          break;
        }
      }
      return null;
    },
    rec: function (t) {
      var m = /(?:을|를|으로|로)?\s*(?:먼저\s+)?(?:권하(?:며|고|는|지|니|겠)|권해|권합|권한|권장|추천(?:해|합|드|한))[가-힣]*/.exec(t); if (!m) return null;
      var st = 0, i, c, depth = 0;
      for (i = m.index - 1; i >= 0; i--) { c = t.charAt(i); if (c === ")") depth++; else if (c === "(") depth = Math.max(0, depth - 1); else if (!depth && /[.。!?·—;:：,，]/.test(c)) { st = i + 1; break; } }
      while (st < m.index && /\s/.test(t.charAt(st))) st++;
      var en = m.index + m[0].length; if (en - st > OPS_KEY.MAX) { var sp = t.indexOf(" ", en - OPS_KEY.MAX); st = sp > 0 && sp < m.index ? sp + 1 : st; }
      return en - st >= 4 ? [st, en] : null;
    },
    why: function (t) {
      var a = /[가-힣](?:어야|아야|해야|여야)\s/.exec(t); if (!a) return null; a.index++;   /* 「들어야 · 알아야 · 해야」 — 어미 앞 글자 다음부터 */
      var b = /수\s*있[가-힣]*/.exec(t.slice(a.index)); if (!b || b.index > 90) return null;
      var en = a.index + b.index + b[0].length, st = 0, i, c;
      for (i = a.index - 1; i >= 0; i--) { c = t.charAt(i); if (/[.。!?·—;:：]/.test(c)) { st = i + 1; break; } }
      while (st < a.index && /\s/.test(t.charAt(st))) st++;
      if (en - st > 64) { var cm = t.lastIndexOf(",", a.index); st = cm > st ? cm + 1 : st; while (st < a.index && /\s/.test(t.charAt(st))) st++; if (en - st > 64) { var sp = t.indexOf(" ", en - 64); st = sp > 0 && sp < a.index ? sp + 1 : st; } }
      return en - st >= 8 ? [st, en] : null;
    },
    pick: function (t, order) { var r = null; (order || ["choice", "rec"]).some(function (k) { r = OPS_KEY[k](t); return !!r; }); return r; }
  };
  /* 글 하나의 핵심 구절에 밑줄 — 앱 주소가 있으면 그 밑줄 자체가 그 앱으로 가는 링크(링크 안에 링크 없음 · 글은 모두 esc)
     o.order = 먼저 볼 핵심(기본 선택지 · 추천) · o.fall === false 면 핵심이 없을 때 밑줄 없음(첫 구절을 억지로 긋지 않음) · o.link === false 면 링크 없이 형광펜만(접힌 카드 머리는 이미 링크라 중첩 금지) */
  function opsMk(text, x, o) {
    o = o || {};
    var t = String(text || ""), p = OPS_KEY.pick(t, o.order) || (o.fall === false ? null : OPS_MARK.pick(t)); if (!p) return esc(t);
    var T = o.link === false ? null : opsAppTarget(x), mid = t.slice(p[0], p[1]);
    return esc(t.slice(0, p[0])) + (T ? '<a class="ops-mk ops-mk-a" href="' + esc(T.href) + '" title="' + esc(T.label) + '" aria-label="' + esc(mid + " — " + T.label) + '">' + esc(mid) + "</a>" : '<span class="ops-mk' + (o.link === false ? " ops-hl" : "") + '">' + esc(mid) + "</span>") + esc(t.slice(p[1]));
  }
  /* 방향 결정 글(맥 flow 사유 · 다음 걸음) — 선택지 · 추천 · 이유만 강조하고 없으면 그대로(상투적 머리말 안 긋음). 앞부분을 자를 때도 핵심이 잘리지 않게 */
  function opsMkDec(text, x, n, o) {
    var t = String(text || "").replace(/\s+/g, " ").trim(), ord = ["choice", "rec", "why"], p = OPS_KEY.pick(t, ord), lim = n || 110;
    if (p && p[1] > lim) lim = Math.min(t.length, p[1] + 8);
    var c = opsCut(t, lim);
    return opsMk(c, x, { order: ord, fall: false, link: o && o.link });
  }
  /* 긴 맥락 위의 짧은 바로가기 — 앱 이름이 있는 한 줄(앱 주소가 있을 때만) */
  function opsCtxGo(x) {
    var T = opsAppTarget(x);
    return T ? '<a class="ops-ctx-go" href="' + esc(T.href) + '"><span aria-hidden="true">↗</span> ' + esc(T.label) + "</a>" : "";
  }
  function opsChkHtml(L, x) {
    return '<ol class="ops-chk">' + L.map(function (c, i) { return "<li>" + (c.k ? '<span class="ops-tag t-none">' + esc(c.k) + "</span> " : "") + (x && i < 4 ? opsMk(c.t, x) : esc(c.t)) + "</li>"; }).join("") + "</ol>";
  }
  function opsDlHtml(rows, cls) {
    return '<dl class="ops-dl' + (cls ? " " + cls : "") + '">' + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd" + (r[2] ? ' class="ops-' + r[2] + '"' : "") + ">" + r[1] + "</dd>"; }).join("") + "</dl>";
  }
  /* 이 일의 맥락 — 결재 요청(결정할 것)보다 먼저 읽는 짧은 세 줄: 왜 시작했나 · 그동안 한 일 · 지금 필요한 것.
     맥이 올린 기록(context.why · done · accepted · log · delegate.did · summary · step)만 쓴다 — 없는 줄은 「기록 없음」으로 말하고 지어내지 않는다(비었다고 「손대지 않았다」고 단정도 안 함).
     그동안 한 일 = 만든 자료의 실제 요약(없을 때만 단계 · 실행 보류는 「준비만」) → 진행 기록(자동 진행 · 기록 · 확정 · 끝냄, 최근 것 먼저). 요약은 아래 표에 다시 쓰지 않는다(o.used).
     지금 필요한 것은 OPSL.lane 그대로 — 실습 · 현장 · 실측 · 자료 필요 · 마무리는 그 행동 · 질문을, 결정 칸은 결정을. 「준비」는 실행이 아니다.
     context.before 는 같은 프로젝트에서 최근 끝낸 별개 태스크(과목 칸이면 연결 태스크)라 여기 넣지 않고 「자세히 더 보기」에 둔다. 위에서 보인 줄은 아래 「자세히」에 다시 쓰지 않는다(left). 시험: tests/home/ops.cjs 17 · 21 */
  function opsCut(t, n) { t = String(t || ""); return t.length > n ? t.slice(0, n - 1) + "…" : t; }
  var OPS_FLOW = { ready: { t: "내부 진행", tone: "", d: "맥이 안에서 이어 가요." }, wait: { t: "대기", tone: "warn", d: "앞일이 끝나길 기다려요." }, security: { t: "보안 판단", tone: "warn", d: "보안을 먼저 살펴 정해야 해요." },
    direction: { t: "방향 판단", tone: "warn", d: "어느 쪽으로 갈지 정해야 해요." }, human: { t: "직접 할 일", tone: "warn", d: "직접 해야 하는 일이에요." }, done: { t: "끝남", tone: "good", d: "이 일은 끝났어요." } };
  /* 흐름이 보일 때(오류가 아닐 때만)의 결재 칸 — wait · ready · human · done 은 지금 결재할 것이 없고(자료 확정은 선택 · 부차), security · direction 만 실제 보안 · 방향 결정을 청한다. 자료 확정은 어느 쪽이든 자료만 정하는 일(보안 허가 · 실행 아님) */
  function opsFlowK(x) { return x.flow && OPS_FLOW[x.flow.kind] && x.state !== "error" ? x.flow.kind : ""; }
  var OPS_FLOWDOC = { wait: ["지금 상태", "앞일이 끝나길 기다리는 중이에요 — 지금 결재할 것은 없어요"], ready: ["지금 상태", "맥이 안에서 이어 가요 — 따로 결재할 것은 없어요"], human: ["지금 상태", "직접 해야 하는 일이 있어요 — 자료 확정과는 별개예요"], done: ["지금 상태", "이 일은 끝났어요 — 다시 결재할 것은 없어요"],
    security: ["결정할 것", "보안을 먼저 살펴 정하기 — 자료 확정과는 별개예요"], direction: ["결정할 것", "어느 쪽으로 갈지 정하기 — 자료 확정과는 별개예요"] };
  var OPS_SUBL = { learn: "실습", field: "현장 확인", check: "실측 · 대조", data: "자료 필요", hand: "직접 할 일", finish: "마무리" };
  function opsStory(x, o) {
    var CX = x.context, DG = x.deleg, st = x.state, LN = o.LN, left = { done: [], accepted: [], log: [], sum: "" }, L = [], rows = [], used = { sum: false, step: false }, hot = false;
    var tg = function (t, tone) { return '<span class="ops-tag t-' + (tone || "none") + '">' + esc(t) + "</span> "; };
    var more = function (arr) { return arr.length > 1 ? '<span class="small muted"> 외 ' + (arr.length - 1) + "개</span>" : ""; };
    /* 1) 왜 시작했나 — 맥이 올린 시작 이유 · 없으면 이 일의 목표(그렇다고 밝힘) · 그것도 없으면 기록 없음 */
    var why = CX && CX.why && !/^https?:\/\/\S+$/i.test(CX.why) ? CX.why : "";   /* 주소만 있는 칸은 이유가 아니다 */
    var WO = { order: ["why", "choice", "rec"] };   /* 시작 이유는 「…해야 …할 수 있다」 이유 절이 있으면 첫 문장보다 그것을 */
    rows.push(["왜 시작했나", why ? opsMk(why, x, WO) : o.pur ? tg("목표") + opsMk(o.pur, x, WO) + '<span class="small muted ops-note"> — 시작 이유가 따로 적혀 있지 않아 이 일의 목표를 보여 드려요</span>' : '<span class="muted">맥이 시작 이유를 올리지 않았어요(기록 없음).</span>', "goal"]);
    /* 2) 그동안 한 일 — 맨 앞: 실제 요약(없을 때만 단계) · 이어서 진행 기록(최근 먼저) */
    var KIND = { review: "만든 자료", accepted: "확정한 자료", blocked: "준비만 함", error: "마지막 자료" }, lbl = KIND[st] || "준비", note = st === "blocked" ? '<span class="small muted"> — 실행은 안 했어요</span>' : st === "ready" || st === "waiting" || st === "running" ? '<span class="small muted"> — 실행 전 준비</span>' : "";
    if (x.summary) { L.push(tg(lbl, st === "review" ? "good" : "") + opsMk(opsCut(x.summary, 140), x) + note); used.sum = true; if (x.summary.length > 140) left.sum = x.summary.slice(139); }   /* 140자를 넘은 뒷부분은 「자세히 더 보기」에 */
    else if (o.sp.head) { L.push(tg(st === "blocked" ? lbl : "지금 단계") + esc(opsCut(o.sp.head, 80)) + (st === "blocked" ? note : "")); used.step = true; }
    var same = function (t) { return !!x.summary && String(t) === x.summary; };
    if (DG && DG.did && !same(DG.did)) L.push(tg("자동 진행") + esc(DG.did));
    /* 맥의 기록 · 확정 · 끝냄은 과거 → 최근 순서 — 맨 뒤(가장 최근)를 대표로 올리고 앞의 것은 그대로 더 보기에 남긴다 */
    var lastOf = function (a) { return a[a.length - 1]; };
    if (CX && CX.log.length) { if (!same(lastOf(CX.log))) L.push(tg("기록") + esc(lastOf(CX.log))); left.log = CX.log.slice(0, -1); }
    if (CX && CX.accepted.length) { L.push(tg("확정", "good") + esc(lastOf(CX.accepted)) + '<span class="small muted"> — 자료만 정한 것</span>'); left.accepted = CX.accepted.slice(0, -1); }
    if (CX && CX.done.length) { L.push(tg("끝냄") + esc(lastOf(CX.done))); left.done = CX.done.slice(0, -1); }
    rows.push(["그동안 한 일", L.length ? '<ul class="ops-story-l"><li>' + L.join("</li><li>") + "</li></ul>" : '<span class="muted">' + (st === "ready" || st === "waiting" ? "아직 시작 전이에요 — 올라온 진행 기록이 없어요(이력 없음)." : "맥이 올린 진행 기록이 없어요(이력 없음).") + "</span>"]);
    /* 3) 지금 필요한 것 — 원본 주의(⚠) · 노트가 바뀜 · 칸(OPSL.lane)별 해야 할 일 · 실행 보류 · 오류 · 확정 끝 · 진행 중을 서로 다른 딱지로 */
    var N = [], pk = LN.picks, ndec = o.chk.filter(function (c) { return /^결정/.test(c.k); });
    var FF = x.flow && OPS_FLOW[x.flow.kind] && st !== "error" ? x.flow : null;
    if (/^⚠/.test(x.reason || "")) {
      var rz = String(x.reason).replace(/^⚠\uFE0F?\s*/, "");
      if (FF) rz = rz.replace(/이 판 뒤에 원본이 바뀌었어요(?:\s*[—-]\s*컨펌하면 확정하지 않고 새 판을 만들어요)?/, "원본이 바뀌어 이전 자료는 참고용이에요.");   /* 흐름이 있으면 컨펌 안내 없이 짧게 */
      if (FF && FF.kind === "wait" && FF.why) rz = rz.replace(/\s*·\s*⏸\s*선행 결과가 아직 없어요.*$/, "");   /* 막힌 이유(flow.why)와 같은 말이라 되풀이하지 않음 */
      N.push(tg("원본 주의", "warn") + esc(opsCut(rz, 90))); hot = true;
    }
    if (o.stale) hot = true;
    if (o.stale) N.push(tg("노트가 바뀜", "warn") + "보던 사이 맥이 판을 새로 올렸어요 — 위 「" + (o.mine ? "지금 단계 보기" : "새 결과 보기") + "」를 먼저 눌러야 확정 · 수정 지시가 켜져요.");
    /* 맥이 올린 흐름(x.flow — 있을 때만): 지금 무엇을 기다리나 · 누가 할 차례인가를 칸 추정보다 먼저 쓴다(목록과 같은 말). 기다리는 일이 결재를 요구하는 것처럼 보이지 않게 */
    var F = x.flow && OPS_FLOW[x.flow.kind] ? x.flow : null;
    if (F && st !== "error") {
      var dk = F.kind === "direction" || F.kind === "security", dm = function (t) { return dk ? opsMkDec(t, x, 110) : esc(opsCut(t, 110)); };   /* 결정을 청하는 흐름만 선택지 · 추천 · 이유를 강조(앱 주소가 있으면 그 밑줄이 링크) */
      var fw = F.why ? dm(F.why) : "", fn = F.next ? dm(F.next) : "", fd = F.needs && F.needs.length ? F.needs.filter(function (n) { return F.kind !== "wait" || !F.why || F.why.indexOf(n) < 0; }) : [];
      fd = fd.length ? esc(opsCut(fd.join(" · "), 100)) : "";   /* 막힌 이유에 이미 이름이 있는 선행은 되풀이하지 않음 */
      var fl = F.kind === "done" && st === "review" ? { t: "준비 마침", tone: "", d: "자료 준비만 끝났어요 — 태스크 완료는 아니에요." } : OPS_FLOW[F.kind];
      var ft = F.kind === "wait" ? [fw && "막힌 이유: " + fw, fd && "먼저 필요한 것: " + fd, fn && "다시 시작: " + fn] : [fw, fn && "다음: " + fn, fd && "관련: " + fd];
      N.push(tg(fl.t, fl.tone) + (ft.filter(Boolean).join(" · ") || fl.d) + (F.kind === "wait" ? '<span class="small muted"> — 지금 결재할 것은 아니에요</span>' : "")); if (dk) hot = true;
    } else if (st === "review") {
      if (LN.lane === "decide") {
        if (pk.length) N.push(tg("결정 " + pk.length + "개", "warn") + opsMk(opsCut(pk[0], 110), x) + more(pk));
        else if (ndec.length) N.push(tg("결정 " + ndec.length + "개", "warn") + opsMk(opsCut(ndec[0].t, 110), x) + more(ndec));
        else N.push(tg("결정", "warn") + (/^AI 추천안/.test(LN.why) ? "AI가 추천안을 냈어요 — 맞으면 확정, 아니면 고칠 점을 적어요." : "맥이 결정 단계로 표시했어요" + (used.step ? " — 위 단계" : o.sp.head ? " — " + esc(opsCut(o.sp.head, 90)) : "") + "."));
      } else if (LN.lane === "do" && LN.sub === "learn") {
        var lp = pk.length ? pk : LN.learnPicks;
        if (lp.length) N.push(tg(pk.length ? "실습에서 정할 것 " + pk.length + "개" : "실습") + opsMk(opsCut(lp[0], 110), x) + more(lp));
        else N.push(tg("실습") + "직접 해 볼 단계: " + (used.step ? "위 단계" : esc(opsCut(o.sp.head || LN.line, 100))) + '<span class="small muted"> — 해 본 뒤 자료를 확정하거나 고칠 점을 적어요</span>');
      } else if (LN.lane === "do") {
        N.push(tg(OPS_SUBL[LN.sub] || "직접 할 일", "warn") + esc(opsCut(LN.line || o.sp.head, 120)));
      } else if (ndec.length) N.push(tg("결정 " + ndec.length + "개", "warn") + opsMk(opsCut(ndec[0].t, 110), x) + more(ndec));
      else if (LN.aiPicks.length) N.push(tg("결정 없음") + "내가 정할 것은 없고, AI가 정해 둔 항목(" + LN.aiPicks.length + "개)만 있어요 — 맞는지 보고 확정하거나 고칠 점을 적어요.");
      else N.push(tg("결정 없음") + "따로 정할 것은 없어요 — 자료를 보고 맞으면 확정, 고칠 점이 있으면 적어요.");
    } else if (st === "blocked") N.push(tg("실행 보류", "warn") + "바깥 단계는 맥이 실행하지 않았어요(준비만 함)." + (o.me.length ? " 직접 할 일: " + esc(opsCut(o.me.join(" · "), 110)) : "") + " 끝낸 뒤 「다시 시도」예요.");
    else if (st === "error") { N.push(tg("오류", "warn") + esc(opsCut(o.reasonText || x.reason || "실행 중 오류로 멈췄어요.", 130))); hot = true; }
    else if (st === "accepted") N.push(tg("확정함", "good") + "결과 자료만 정했어요 — 발송 · 집행 · 태스크 완료는 아직이에요.");
    else if (st === "running") N.push(tg("결정 없음") + "맥이 진행 중이에요 — 정할 것이 생기면 여기로 올라와요.");
    else if (LN.lane === "do") N.push(tg(OPS_SUBL[LN.sub] || "직접 할 일", "warn") + esc(opsCut(LN.line, 120)));   /* 차례 대기 중 마무리 같은 직접 몫 */
    else N.push(tg("결정 없음") + "맥이 차례를 기다리는 중이에요 — 지금 정할 것은 없어요.");
    if (DG && DG.kind && DG.handoff && !(F && st !== "error" && (F.next || F.why))) { N.push(tg(OPS.HAND[DG.kind].label, DG.kind === "error" ? "warn" : "") + esc(opsCut(DG.handoff, 160))); if (DG.kind === "error") hot = true; }
    /* 2026-12-27 — 맥락은 결재서 맨 위가 아니라 「지금 할 일」 · 결정 · 단추 아래 접기(이유 · 경과 · 메모).
       경고(원본 주의 · 노트가 바뀜 · 오류) · 보안/방향 결정이 든 「지금 필요한 것」만 결재 칸에 그대로 보인다(hot) */
    return { rows: rows, need: ["지금 필요한 것", N.length > 1 ? '<ul class="ops-story-l"><li>' + N.join("</li><li>") + "</li></ul>" : N[0], st === "error" ? "warn" : ""], hot: hot, left: left, used: used };
  }
  function opsDetail(x, now) {
    var st = OPS.STATES[x.state], D = OPS_DOC[x.state] || OPS_DOC.ready, can = opsCanWrite(), shown = S.opsShown[x.id], stale = shown != null && shown !== x.rev, busy = S.opsBusy[x.id];
    var items = (S.ops && S.ops.items) || [], E = OPS_EASY, sp = E.step(x.step), nx = E.next(x.next), rs = E.reason(x.reason), pur = E.purpose(x.goal), why = E.why(x.why, x.goal), chk = E.checks(x.text), gt = OPS.goalText(x.goal);
    var rCommon = E.common(x.reason, items, "reason"), reason = rs.text ? (rCommon ? E.first(rs.text) : rs.text) : "";
    /* 네 칸 계산과 같은 읽기 — 동욱만 정할 것 · AI가 맡은 것 · 실습 · 뒤에 정할 것으로 나눴으면 「확인할 점」의 결정 줄은 빼고 나눈 칸으로 보인다(같은 말 두 번 · AI 안을 결정으로 보이지 않게) */
    var LN = OPSL.lane(x), split = LN.picks.length + LN.aiPicks.length + LN.learnPicks.length + LN.later.length;
    if (split) chk = chk.filter(function (c) { return !/^결정/.test(c.k); });
    var headIsMe = !!nx.direct && nx.direct === sp.head;   /* 보류 — 지금 단계가 곧 직접 할 일이면 한 칸(「직접 할 일」)으로 */
    var me = sp.me.concat(nx.direct && !headIsMe && sp.me.indexOf(nx.direct) < 0 ? [nx.direct] : []), meMain = !!me.length && (!chk.length || x.state === "blocked");
    var AM = typeof OPSA !== "undefined" ? OPSA.mode(x, opsFlowK(x)) : "";   /* 결재 한 장(home-ops-ask.js) — script · ask · not · ""(예전 칸) */
    var FK = opsFlowK(x), FQ = AM !== "not" && (FK === "security" || FK === "direction"), FP = AM === "not" || (!!FK && !FQ);   /* FQ 만 실제 결정을 청한다 · FP 는 결재 아님 */
    if (FP) D = Object.assign({}, D, { fix: "고칠 점이 보이면 「✎ 수정 지시」에 적어 보내 주세요 — 결재가 아니라 의견이에요." });
    if (FQ) D = Object.assign({}, D, { fix: "정한 보안 · 방향이나 고칠 점은 「✎ 수정 지시」에 적어 보내면 맥이 반영해요." });
    var h = '<div class="ops-d" id="ops-d-' + esc(x.id) + '">';
    h += '<div class="ops-dh">' + opsPill(x.state) + (x.missionPaused ? '<span class="ops-pill t-warn">⏸ 미션 꺼짐</span>' : "") + (x.paused ? '<span class="ops-pill t-warn">⏸ 이 일 꺼 둠</span>' : "") + '<h3 class="ops-dt">' + esc(opsTitle(x)) + '</h3><p class="small muted">' + esc([OPS.KIND_ICON[x.kind] + " " + OPS.KINDS[x.kind], x.project, x.updatedAt ? opsTime(x.updatedAt) : ""].filter(Boolean).join(" · ")) + "</p>" + (typeof opsMisDetail === "function" ? opsMisDetail(x) : "") + "</div>";
    if (stale) h += opsNewBanner(x, shown, now);
    /* ① 결재 칸 — 폰에서 먼저 보이는 것만 */
    var main = [], more = [], tag = function () { return '<span class="ops-tag t-' + (D.tagTone || "none") + '">' + esc(D.tag) + "</span> "; };
    var mineCmd = stale ? OPS.cmdsFor(opsCmdsAll(), x.id).filter(function (c) { return c.rev === shown && opsCmdSt(c, now).phase === "done"; })[0] : null;
    /* ① 맨 위 = 지금 할 일(2026-12-27) — 직접 할 일 · 밖에서 할 일 · 사람 몫 흐름이면 이 일의 단계 이름(구체적 행동)을,
       그 밖은 예전 그대로 결정할 것 · 지금 상태. 아래 한 줄은 준비만 함 · 실행 안 함 · 자료 확정과 별개 같은 뜻(안전장치)만 짧게, 다음 줄은 바로가기 */
    /* 검수 보완 — 맥 흐름이 있으면 사람이 바로 할 몫(human)일 때만 「지금 할 일」. 앞 일 기다림(wait) · 보안/방향 결정 · 맥 내부 진행(ready) · 끝남은 보류(blocked)여도 행동을 시키지 않는다 */
    var doAct = x.state !== "error" && x.state !== "accepted" && x.state !== "running" && (FK ? FK === "human" : x.state === "blocked" || (LN.lane === "do" && LN.sub !== "error" && LN.sub !== "learn"));
    var nowT = doAct ? sp.head || me.join(" · ") || LN.line || "" : "";
    var story = opsStory(x, { LN: LN, chk: chk, sp: sp, pur: pur, me: me, stale: stale, mine: !!mineCmd, reasonText: reason });
    h += '<section class="ops-doc t-' + (st.tone || "none") + '" aria-label="결재서">';
    var FD = FK ? (FK === "done" && x.state === "review" ? ["지금 상태", "자료 준비를 마쳤어요. 실제 실행과 태스크 완료는 따로 확인해요."] : OPS_FLOWDOC[FK]) : null;   /* done + review 는 일이 끝난 게 아니라 자료 준비만 끝난 것 */
    var headH = nowT ? '<span class="ops-doc-k">지금 할 일</span><b class="ops-now">' + esc(nowT) + "</b>" : FD ? '<span class="ops-doc-k">' + FD[0] + "</span><b" + (FQ ? ' class="ops-dec"' : "") + ">" + esc(FD[1]) + "</b>" : D.dec ? '<span class="ops-doc-k">결정할 것</span><b class="ops-dec">' + esc(D.dec) + "</b>" : '<span class="ops-doc-k">지금 상태</span><b>' + esc(st.help) + "</b>";
    var stH = nowT ? (x.state === "blocked" ? '<span class="ops-tag t-none">준비만 함 · 실행 안 함</span> ' : "") + esc(FD ? FD[1] : x.state === "blocked" ? "직접 끝낸 뒤 「↻ 다시 시도」를 눌러요." : "") : "";
    var goH = opsGoLinks(x);
    if (AM) h += opsAskCard(x, AM);
    else h += (x.state === "review" && typeof opsAskWhere === "function" ? opsAskWhere(x, "") + (x.ask && (x.ask.prev || x.ask.made) ? opsAskWhy(x) : "") : "") + '<div class="ops-doc-top"><p class="ops-doc-h">' + headH + "</p>" + (stH ? '<p class="small ops-doc-st">' + stH + "</p>" : "") + (goH ? '<div class="ops-go">' + goH + "</div>" : "") + "</div>";
    /* 💬 이 일 대화 — 태스크 세부 · 정할 것 카드와 같은 칸(home-talk.js · 2026-12-28 동욱 「대화창은 그 태스크 세부 사항안에서 실습앱처럼」). 대화 문서는 작업실 방 하나 그대로 */
    if (typeof ttBox === "function") h += ttBox(roomNameOfOps(x), "o");
    if (story.hot) main.push(story.need);   /* 경고 · 보안/방향 결정은 접지 않는다 */
    if (sp.head && sp.head !== nowT && (headIsMe || !story.used.step)) main.push(headIsMe ? ["직접 할 일", esc(sp.head), "me"] : [FP ? "단계" : "안건", esc(sp.head)]);   /* 요약 · 단계는 위 「그동안 한 일」 · 「지금 할 일」에 있으면 다시 쓰지 않는다 */
    if (x.summary) { if (!story.used.sum) main.push([esc(D.prep), tag() + esc(x.summary), "prep"]); }
    else if (x.text) main.push([esc(D.prep), tag() + '<span class="muted">요약이 없어요 — 아래 「' + esc(D.body) + "」을 펼쳐 보세요.</span>", "prep"]);
    else if (x.state === "review") main.push([esc(D.prep), '<span class="muted">맥이 결과 본문을 함께 올리지 않았어요 — 원래 앱에서 확인해 주세요.</span>', "prep"]);
    /* 내 결정 우선 — 동욱만 정할 것 → AI가 맡은 것 → 실습 → 답할 질문 → 확인할 점 */
    var later = [];   /* 흐름이 결재 아님이면 정할 것 · 질문 · 결정 점검은 지금 요구가 아니라 더 보기로 */
    if (FP) { if (LN.picks.length) later.push(["정할 것 (지금은 아님)", opsChkHtml(LN.picks.map(function (p) { return { t: p }; })), "chk"]); if (LN.qs.length) later.push(["나중에 답할 질문", opsChkHtml(LN.qs.slice(0, 3).map(function (q) { return { t: q }; })), "chk"]); var dc = chk.filter(function (c) { return /^결정/.test(c.k); }); if (dc.length) { later.push(["결정 점검 (지금은 아님)", opsChkHtml(dc), "chk"]); chk = chk.filter(function (c) { return !/^결정/.test(c.k); }); } }
    if (LN.picks.length && !FP) main.push([LN.lane === "decide" ? "내가 정할 것" : "실습에서 정할 것", opsChkHtml(LN.picks.map(function (p) { return { t: p }; }), x), "chk"]);
    if (LN.aiPicks.length) main.push(["AI가 맡은 것", '<span class="ops-tag t-none">AI 준비 · 승인 아님</span> ' + esc(LN.aiPicks.join(" · ")) + '<span class="small muted ops-note"> — 내부 시험과 검증을 위한 준비 항목입니다. 변경하려면 고칠 점을 남겨 주세요.</span>']);
    if (LN.learnPicks.length) main.push(["실습", esc(LN.learnPicks.join(" · ")), "me"]);
    if (LN.qs.length && !FP) main.push(["답할 질문", opsChkHtml(LN.qs.slice(0, 3).map(function (q) { return { t: q }; })), "chk"]);
    if (LN.blankCand) main.push(["후보", '<span class="muted">초안에 후보 이름이 없어(빈 표) 지금 고를 것은 없어요.</span>']);
    if (chk.length) main.push(["확인할 점", opsChkHtml(chk.slice(0, 2), x) + (chk.length > 2 ? '<span class="small muted ops-chk-n">그 밖에 ' + (chk.length - 2) + "개 — 아래 「자세히 더 보기」</span>" : ""), "chk"]);
    if (meMain && me.join(" · ") !== nowT) main.push(["직접 할 일", esc(me.join(" · ")), "me"]);
    if (x.prepared && x.prepared.length) main.push(["미리 만든 다음 초안", opsPrepHtml(x.prepared), "prep"]);
    if (x.state === "review" || x.state === "blocked" || (x.prepared && x.prepared.length)) main.push(["자동 준비 · 승인", esc(opsAutoState(x)), "auto"]);
    var CX = x.context, DG = x.deleg;   /* 맥락(왜 · 한 일 · 지금 필요한 것)은 결재서 맨 위 opsStory — 여기선 자세히 쪽에 남은 줄만 */
    if (x.state === "review" && FP) {
      main.push(["자료 확정", esc((FK === "wait" ? "지금은 필요 없어요 — 준비된 자료는 바로 볼 수 있고, 원래 앱에서도 열려요." : "선택이에요 — 안 해도 돼요.") + " 자료 확정은 자료만 정하는 일이에요 — 보안 허가 · 발송 · 집행 · 태스크 완료는 따로예요.")]);
      if (reason && !rCommon) more.push(["왜 지금", esc(reason)]);
    } else if (x.state === "review" && FQ) {
      main.push(["확정하면", esc("이 자료만 맞다고 정해요 — " + (FK === "security" ? "보안 허가" : "방향 결정") + " · 발송 · 집행 · 태스크 완료는 아니에요.")]);
      if (reason && !rCommon) more.push(["왜 지금", esc(reason)]);
    } else if (x.state === "review") {
      main.push(["확정하면", esc(D.ok + (nx.after ? " → 다음 단계 「" + nx.after + "」 시작" : nx.end ? " → " + nx.end : "") + D.okTail), "ok"]);
      main.push(["확정 전에도", esc(rs.decide ? "자료는 지금 볼 수 있고 다른 업무는 계속 진행돼요 — 이 일의 다음 단계만 결정을 기다려요." : "자료는 지금 바로 써도 되고, 다른 업무는 계속 진행돼요 — 확정은 자료만 정하는 일이에요.")]);
      if (reason && !rCommon) more.push(["왜 지금", esc(reason)]);
    } else if (x.state === "accepted") main.push(["확정의 뜻", esc(D.ok + D.okTail), "ok"]);
    else if (reason) main.push([x.state === "blocked" ? "보류 이유" : x.state === "error" ? "멈춘 이유" : x.state === "waiting" ? "기다리는 것" : "왜 지금", esc(reason), x.state === "error" ? "warn" : ""]);
    else if (D.now) main.push(["왜 지금", esc(D.now)]);
    if (AM) {   /* 결재 한 장이 있으면 예전 칸은 아래 「자세히 더 보기」로 — 경고만 단추 위에 남긴다. 대본부터(script)면 뒤 단계 말은 아예 싣지 않는다 */
      if (AM === "ask" && story.hot && !FQ) h += opsDlHtml([story.need], "ops-doc-t");
      more = AM === "script" ? [] : main.filter(function (r) { return r !== story.need; }).concat(more); main = [];
    }
    h += main.length ? opsDlHtml(main, "ops-doc-t") : "";
    h += opsActs(x, now, can, stale, busy, D);
    /* 이유 · 경과 · 메모 — 필요할 때 펼침(왜 시작했나 · 그동안 한 일 · 경고 아닌 지금 필요한 것) */
    var cx = story.rows.concat(story.hot || AM ? [] : [story.need]);
    if (AM !== "script") h += '<div class="ops-ctx" aria-label="이 일의 맥락">' + foldHtml("opsCtx:" + x.id, '📖 이유 · 경과 <span class="small muted">' + esc(cx.map(function (r) { return r[0]; }).join(" · ")) + "</span>", opsDlHtml(cx, "ops-ctx-dl"), { open: false, flat: true }) + "</div>";
    h += "</section>";
    /* ② 자세히 더 보기 — 진행 상황 · 배정 근거 · 고치는 법 · 원문 조각 */
    if (chk.length > 2) more.push(["확인할 점 (나머지)", opsChkHtml(chk.slice(2)), "chk"]);
    if (LN.later.length) more.push(["뒤에 정할 것", '<span class="small muted">앞일 결과를 본 뒤 — 지금은 안 정해도 돼요</span>' + opsChkHtml(LN.later.map(function (p) { return { t: p }; })), "chk"]);
    if (LN.notes.length) more.push(["덧말", esc(LN.notes.join(" · "))]);
    if (sp.now.length) more.push(["진행 상황", '<span class="ops-tag t-none">아직 남음</span> ' + esc(sp.now.join(" · "))]);
    if (sp.ready.length) more.push(["준비된 것", esc(sp.ready.join(" · "))]);
    if (me.length && !meMain) more.push(["직접 할 일", esc(me.join(" · ")), "me"]);
    if (rs.ahead) more.push(["미리 준비", esc("다음 " + rs.ahead + "단계까지 자료를 미리 만들어 뒀어요 — 본문 아래쪽에 있어요.")]);
    if (nx.decide && nx.decide !== sp.head && nx.decide !== x.step) more.push(["결정 안건", esc(nx.decide)]);
    if (why) more.push(["판단 이유", esc(why)]);
    if (story.left.accepted.length) more.push(["확정한 앞 단계 (나머지)", esc(story.left.accepted.join(" · "))]);
    if (story.left.done.length) more.push(["이미 끝낸 것 (나머지)", esc(story.left.done.join(" · "))]);
    if (story.left.log.length) more.push(["최근 기록 (나머지)", esc(story.left.log.join(" · "))]);
    if (CX && CX.why && pur && pur !== CX.why) more.push(["큰 목표", esc(pur), "goal"]);
    if (CX && CX.before.length) more.push([x.kind === "course" ? "연결 태스크" : "최근 끝낸 다른 태스크", (x.kind === "course" ? "" : '<span class="small muted">같은 프로젝트에서 최근 끝낸 별개 태스크예요 — 이 일의 앞 단계라는 뜻은 아니에요</span>') + opsChkHtml(CX.before.map(function (t) { return { t: t }; })), "chk"]);
    if (nx.raw && !nx.after && !nx.end && !nx.direct && E.first(nx.raw) !== E.first(x.reason)) more.push(["다음 행동", esc(nx.raw)]);
    else if (x.state !== "review" && (nx.after || nx.end)) more.push(["그다음", esc(nx.after ? "준비자료 확정 뒤 다음 단계 「" + nx.after + "」" : nx.end)]);
    if (D.fix) more.push(["고치려면", esc(D.fix + (nx.limit ? " (고치기는 " + nx.limit + "까지)" : ""))]);
    if (gt.t && gt.t !== pur) more.push([esc(gt.kind) + " 전문", esc(gt.t), "goal"]);
    if (nx.after || nx.end || nx.decide || nx.direct) more.push(["다음 단계 원문", esc(x.next)]);
    if (x.reason && x.reason !== reason) more.push([x.state === "blocked" ? "보류 이유 원문" : x.state === "error" ? "멈춘 이유 원문" : "안내 원문", esc(x.reason)]);
    if (story.left.sum) more.push(["요약 (나머지)", esc(story.left.sum)]);
    later.forEach(function (r) { more.push(r); });
    if (more.length && AM !== "script") h += '<div class="ops-bg">' + foldHtml("opsBg:" + x.id, "자세히 더 보기 <span class=\"small muted\">" + esc(more.map(function (r) { return r[0].replace(/<[^>]*>/g, "").replace(/ 원문$| \(나머지\)$/, ""); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 5).join(" · ")) + "</span>",
      opsDlHtml(more), { open: false, flat: true }) + "</div>";
    /* ③ 자료 원문(전체) */
    if (x.text && AM !== "script") {
      var full = !!S.opsFull[x.id], long = x.text.length > 900 || (x.text.match(/\n/g) || []).length > 14, lines = (x.text.match(/\n/g) || []).length + 1;
      var body = (long ? '<div class="ops-bh"><span class="small muted">길어서 일부만 보여요</span><button type="button" class="btn quiet ops-btn" data-act="opsfull" data-id="' + esc(x.id) + '" aria-expanded="' + full + '">' + (full ? "줄여 보기" : "전체 펼치기") + "</button></div>" : "") +
        '<div class="ops-text' + (full || !long ? " full" : "") + '" data-opst="' + esc(x.id) + '" tabindex="0" aria-label="' + esc(D.body) + '">' + esc(x.text) + "</div>" + (x.textCut ? '<p class="small muted">본문이 길어 앞 ' + OPS.LIM.text.toLocaleString() + "자만 보여요 — 나머지는 원래 앱에서.</p>" : "");
      h += '<div class="ops-body">' + foldHtml("opsText:" + x.id, esc(D.body) + ' <span class="small muted">' + lines + "줄 · 전체 자료</span>", body, { open: AM ? AM === "ask" : !x.summary && !chk.length && x.state === "review", flat: true }) + "</div>";   /* 정할 때는 실제 내용을 단추 바로 아래 펼쳐 둔다 */
    }
    if (x.state !== "accepted") h += opsReviseBox(x, can, stale, busy, now);
    h += opsMsgHtml(x.id) + opsCmdLines(OPS.cmdsFor(opsCmdsAll(), x.id, false), 3, now);
    h += typeof opsLearnHtml === "function" ? opsLearnHtml(x) : "";   /* 📒 이 일 학습(home-ops-learn-view.js) */
    h += opsMetaFold(x);
    return h + "</div>";
  }
  /* 미리 만든 다음 단계 초안(맥 prepared) — 단계 · 요약 · 자동 검수만. 맥 · 서버 쪽 경로는 norm 에서 이미 버렸다 */
  function opsPrepHtml(P) {
    var ok = P.filter(function (p) { return p.verified; }).length;
    return '<p class="small ops-prep-h"><span class="ops-tag t-none">아직 자료 확정 · 완료 아님</span> 지금 단계를 확정하면 다시 만들지 않고 이어서 보여요 · 자동 검수 통과 ' + ok + "/" + P.length + "</p>" +
      '<ol class="ops-chk ops-prep">' + P.map(function (p) {
        return "<li>" + '<span class="ops-tag t-' + (p.verified ? "good" : "none") + '">' + (p.verified ? "자동 검수 통과" : "자동 검수 전") + "</span> " + (p.step ? "<b>" + esc(p.step) + "</b>" : "") + (p.summary ? '<span class="small muted"> — ' + esc(p.summary) + "</span>" : "") + "</li>";
      }).join("") + "</ol>";
  }
  /* 자동 준비 · 승인 상태 한 줄 — 무엇을 AI가 해 뒀고, 사람 승인 · 업무 완료는 아직인지 */
  function opsAutoState(x) {
    var FK = opsFlowK(x);
    var P = x.prepared || [], ok = P.filter(function (p) { return p.verified; }).length;
    var made = x.state === "blocked" ? "준비 체크자료만 만듦(바깥 단계는 실행 안 함)" : x.summary || x.text ? "이 단계 초안 준비됨" : "준비 중";
    if (P.length) made += " · 다음 " + P.length + "단계 초안도 미리 만듦(자동 검수 통과 " + ok + ")";
    var appr = x.state === "accepted" ? "자료 확정함 — 발송 · 집행 · 태스크 완료는 아님" : FK === "wait" ? "앞일을 기다리는 중 — 자료 확정 · 업무 완료 아님" : FK === "security" || FK === "direction" ? "자료 확정은 보안 허가 · 방향 결정과 별개 — 업무 완료 아님" : FK ? "자료 확정은 선택 — 업무 완료 아님" : "승인 · 자료 확정 아직 — 업무 완료 아님";
    return made + " · " + appr;
  }
  /* 그 앱 열기 — 결재 칸 맨 위. 주소는 norm 의 안전 검사를 거친 x.href 그대로(세부 주소 유지) */
  /* 강의 — 강의 실습 앱의 그 강의 지도(칸 상태 · 실습 결과 · 확인 문제)로. 강의 이름으로 여는 주소 #course/<이름>(course.html courseFromHash) */
  function opsCourseLink(x) {
    if (x.kind !== "course") return "";
    var a = ((window.BRAINY_APP && window.BRAINY_APP.apps) || []).filter(function (y) { return y.key === "course"; })[0], n = opsTitle(x);
    if (!a || !a.url || !n) return "";
    return '<a class="btn quiet ops-btn ops-crs" href="' + esc(a.url + "#course/" + encodeURIComponent(n)) + '">📘 강의 지도 · 실습 결과</a>';
  }
  /* 결재 칸 맨 위 바로가기 — 맥락 바로가기(opsCtxGo) · 원래 앱(opsAppLink) · 강의 지도(opsCourseLink)가 실제 같은 주소면 단추 하나만(2026-12-27 검수 「광고 실습 같은 링크 반복」).
     맥락 바로가기와 원래 앱이 같으면 맥락 모양 한 링크에 두 클래스(ops-ctx-go ops-app) — 서로 다른 곳(대본 주소 · 강의 지도)은 그대로 따로 */
  function opsHrefKey(h) { var a = String(h || ""); try { return new URL(a, location.href).href; } catch (e) { return a; } }
  function opsRoom(x) { return typeof roomOfOps === "function" ? roomOfOps(x) : ""; }   /* 이 일의 톡방 주소 — home-pwdock.js(화면 없이 이 파일만 돌리는 시험에서는 없음) */
  function opsGoLinks(x) {
    var T = opsAppTarget(x), seen = {}, out = "", add = function (href, html) { var k = opsHrefKey(href); if (seen[k]) return; seen[k] = 1; out += html; };
    /* 💬 이 일의 톡방 — 맨 앞. 맥이 준 작업실 주소(…/pw/#…)는 같은 방이라 뺀다(그 주소는 홈을 통째로 다시 불러왔다) */
    var room = opsRoom(x), isPw = function (h) { return /\/pw\/(?:\?[^#]*)?(?:#|$)|#work\/pw(?:\/|$)/.test(String(h || "")); };
    if (room) {
      out += '<a class="btn primary ops-btn ops-room" href="' + esc(room) + '"' + (typeof ttAttr === "function" ? ttAttr() : "") + ">작업실 전체 화면 새 탭에서 열기 ↗</a>";
      if (typeof thTalkLink === "function" && typeof roomNameOfOps === "function") out += thTalkLink(thWkOfName(roomNameOfOps(x)), opsHref(x.id), "💬 업무 대화에서 이어 가기", "ops-btn");   /* 같은 원래 대화 — 업무 탭 안에서(돌아오기 단추가 붙음) */
      if (T && !isPw(T.href)) add(T.href, opsCtxGo(x));
      if (x.href && !isPw(x.href)) add(x.href, opsAppLink(x));
      return out;
    }
    /* 작업실 자료를 읽었는데 이 일의 방이 없으면(목록에 없음 · 제목만 같은 다른 프로젝트 일) 작업실 태스크 주소는 못 찾거나 남의 방이라 뺀다 */
    var isPwT = function (h) { return /\/pw\/(?:\?[^#]*)?#t\/|#work\/pw\/t\//.test(String(h || "")); }, noRoom = x.kind === "task" && typeof roomOfOps === "function" && pwListed();
    if (noRoom && T && isPwT(T.href)) T = null;
    if (noRoom && isPwT(x.href)) { if (T) add(T.href, opsCtxGo(x)); }
    else if (T && x.href && opsHrefKey(T.href) === opsHrefKey(x.href)) add(T.href, '<a class="ops-ctx-go ops-app" href="' + esc(T.href) + '"><span aria-hidden="true">↗</span> ' + esc(T.label) + "</a>");
    else { if (T) add(T.href, opsCtxGo(x)); if (x.href) add(x.href, opsAppLink(x)); else out += opsAppLink(x); }
    var c = opsCourseLink(x), m = c && /href="([^"]*)"/.exec(c);
    if (c) add(m ? m[1].replace(/&amp;/g, "&") : c, c);
    return out;
  }
  function opsAppLink(x) {
    if (x.href) return '<a class="btn ops-btn ops-app" href="' + esc(x.href) + '">↗ ' + esc(OPS_EASY.appLabel(x, window.BRAINY_APP && window.BRAINY_APP.apps, location.pathname)) + "</a>";
    return x.hrefBad ? '<span class="small muted">원래 앱 주소가 안전하지 않아 링크를 뺐어요</span>' : "";
  }
  /* 판이 바뀜 — 내가 보낸 명령이 반영돼 바뀐 것과, 맥이 따로 새로 올린 것을 구분해 말한다 */
  function opsNewBanner(x, shown, now) {
    var mine = OPS.cmdsFor(opsCmdsAll(), x.id).filter(function (c) { return c.rev === shown && opsCmdSt(c, now).phase === "done"; })[0];
    var head = mine ? "보낸 「" + OPS.actLabel(mine) + "」이 반영돼 판이 바뀌었어요" : "맥이 결과를 새로 올렸어요";
    return '<div class="ops-new" role="alert"><p><b>' + esc(head) + '</b> <span class="small muted">판 ' + esc(shown || "-") + " → " + esc(x.rev || "-") + "</span></p>" +
      '<p class="small">' + (mine ? "지금 단계(「" + esc(OPS.STATES[x.state].label) + "」)를 보고 이어 가요 — 그 전엔 확정 · 수정 지시를 잠시 꺼 둬요(쓰던 지시는 그대로 있어요)." : "새 결과를 보고 결정해 주세요 — 그 전엔 확정 · 수정 지시를 잠시 꺼 둬요(쓰던 지시는 그대로 있어요).") + "</p>" +
      '<button type="button" class="btn primary ops-btn" data-act="opsseen" data-id="' + esc(x.id) + '">' + (mine ? "지금 단계 보기" : "새 결과 보기") + "</button></div>";
  }
  /* 판 · 근거 경로 — 결정에 꼭 필요하진 않아 접어 둔다(접혀도 요약 한 줄) */
  function opsMetaFold(x) {
    var bits = [];
    if (x.why) bits.push('<p class="small"><b>판정 원문</b> ' + esc(x.why) + "</p>");
    if (x.sources.length) bits.push('<ul class="ops-src">' + x.sources.map(function (s) { return '<li><span class="ops-src-l">' + esc(s.label) + '</span> <code class="ops-src-p">' + esc(s.path) + "</code></li>"; }).join("") + "</ul>");
    bits.push('<p class="small muted">판 ' + esc(x.rev || "-") + (x.updatedAt ? " · " + esc(opsTime(x.updatedAt)) + " 바뀜" : "") + " · 항목 " + esc(x.id) + "</p>");
    var head = "근거 · 판 정보 <span class=\"small muted\">" + esc(["근거 " + x.sources.length + "개", x.rev ? "판 " + x.rev : ""].filter(Boolean).join(" · ")) + "</span>";
    return '<div class="ops-meta">' + foldHtml("opsMeta", head, bits.join(""), { open: false, flat: true }) + "</div>";
  }
  /* 단추 — 확정 · 다시 시도 · ✎ 고칠 점 적기(수정 칸으로 바로 · 원래 앱 열기는 결재 칸 맨 위 opsAppLink). 결재 칸 안(긴 본문보다 위) — 폰에서도 결정 단추를 찾으러 내려가지 않게 */
  function opsActs(x, now, can, stale, busy, D) {
    var acts = "", h = "", FK = opsFlowK(x), FW = FK === "wait";   /* 흐름이 wait 면 확정 · 다시 시도를 권하지 않는다 · 나머지 흐름은 확정을 선택(눌러도 자료만 정함)으로 낮춘다 */
    var no = OPS.askBlock(S.ops, x), SG = OPS.scriptGate(x), AM = typeof OPSA !== "undefined" ? OPSA.mode(x, FK) : "", two = "";
    if (x.state === "review" && !FW && AM === "ask") {   /* 결재 한 장 — 단추 둘(이 단계만 승인 · 고칠 점 말하기) */
      var cq = opsCan("accept", x);
      two = '<button type="button" class="btn primary ops-btn" data-act="opscmd" data-a="accept" data-id="' + esc(x.id) + '"' + (can && cq.ok && !stale && !busy ? "" : " disabled") + ">" + (busy === "accept" ? "보내는 중…" : "✓ 이 단계만 승인") + "</button>" +
        '<button type="button" class="btn ops-btn ops-fixgo" data-act="opsfix" data-id="' + esc(x.id) + '" aria-controls="ops-n-' + esc(x.id) + '">✎ 고칠 점 말하기</button>';
      h += '<div class="ops-acts ops-ask-2">' + two + '</div><p class="small muted ops-doc-st">승인은 이 단계의 자료만 정해요 — 발송 · 집행 · 태스크 완료는 아니에요. 다음 단계는 준비되면 따로 물어봐요.</p>';
    } else if (x.state === "review" && !FW && !no) {   /* 맥락이 확인된 것만 승인 단추를 둔다 — 아니면 까닭 한 줄(opsWhy) */
      var ca = opsCan("accept", x), on = can && ca.ok && !stale && !busy;
      acts += '<button type="button" class="btn' + (FK ? " quiet" : " primary") + ' ops-btn" data-act="opscmd" data-a="accept" data-id="' + esc(x.id) + '"' + (on ? "" : " disabled") + ">" + (busy === "accept" ? "보내는 중…" : FK === "security" || FK === "direction" ? "✓ 이 자료만 확정" : FK ? "✓ 이 자료 확정(선택)" : "✓ 이 자료 확정") + "</button>";
    }
    if ((x.state === "blocked" || x.state === "error") && !FW) {
      var cr = opsCan("retry", x);
      acts += '<button type="button" class="btn primary ops-btn" data-act="opscmd" data-a="retry" data-id="' + esc(x.id) + '"' + (can && cr.ok && !busy ? "" : " disabled") + ">" + (busy === "retry" ? "보내는 중…" : "↻ 다시 시도") + "</button>";
    }
    if (D && D.fixBtn && x.state !== "accepted" && !two && !SG) acts += '<button type="button" class="btn ops-btn ops-fixgo" data-act="opsfix" data-id="' + esc(x.id) + '" aria-controls="ops-n-' + esc(x.id) + '">' + esc(D.fixBtn) + "</button>";
    /* 💬 이 업무 묻기 · 정하기 — 대화창을 이 업무로 열기만(보내지 않음 · home-ops-chat.js). 막힘 · 결정이 있는 일은 눈에 띄게 */
    if (!opsRoom(x)) acts += '<button type="button" class="btn ops-btn ops-chatgo' + (x.state === "blocked" || x.state === "error" || FK === "security" || FK === "direction" ? " ops-chatgo-hot" : "") + '" data-act="opschat" data-id="' + esc(x.id) + '" aria-haspopup="dialog" aria-label="' + esc("「" + opsTitle(x) + "」 — 이 업무 대화에서 묻고 정하기") + '">💬 ' + (S.chat && S.chat.ops === x.id ? "이 업무 대화 이어서" : "이 업무 묻기 · 정하기") + "</button>";
    /* 이 일 자동 진행 끔 · 켬 — 새 실행기(caps.itemPause)에서만. 자동 진행도 끈 일은 건너뛴다. 미션이 꺼져 있어도 바꿀 수 있고(미션을 켤 때 그대로) 까닭은 아래 한 줄 */
    if (S.ops && S.ops.caps && S.ops.caps.itemPause && x.state !== "accepted") {
      acts += opsItemSw(x, can, busy);
    }
    if (acts) h += '<div class="ops-acts">' + acts + "</div>";
    /* 자동 진행에서 빠지는 까닭 — 미션 끔이 먼저(이 일 스위치를 켜 둬도 빠짐) · 전체 일시정지 */
    var au = OPS.autoOf(x, S.ops);
    if (!au.on && x.state !== "accepted") h += '<p class="small ops-auto-why">⏸ 자동 진행에서 빠짐 — ' + esc(au.why.join(" · ")) + (au.mis && !au.own ? " — 이 일 스위치는 켜 둔 채라 미션을 켜면 다시 들어가요" : "") + "</p>";
    var why = opsWhy(x, now, stale);
    if (why) h += '<p class="small muted ops-why">' + esc(why) + "</p>";
    return h;
  }
  /* 이 일 자동 진행 스위치(pauseOne · resumeOne) — 자세히 · 미션 칸 · ⚙ 자동 진행 설정이 같이 쓴다 */
  function opsItemSw(x, can, busy) {
    var pa = x.paused ? "resumeOne" : "pauseOne", cp = opsCan(pa, x);
    return '<button type="button" class="btn quiet ops-btn ops-sw' + (x.paused ? "" : " on") + '" role="switch" aria-checked="' + !x.paused + '" data-act="opscmd" data-a="' + pa + '" data-id="' + esc(x.id) + '"' + (can && cp.ok && !busy ? "" : " disabled") + (cp.ok ? "" : ' title="' + esc(cp.why) + '"') +
      ' aria-label="' + esc("「" + x.title + "」 자동 진행 — 지금 " + (x.paused ? "꺼짐 · 누르면 켜요" : "켜짐 · 누르면 꺼요")) + '">' + (busy === pa ? "보내는 중…" : '<span class="ops-sw-k" aria-hidden="true"></span>이 일 자동 진행 <b>' + (x.paused ? "끔" : "켬") + "</b>") + "</button>";
  }
  /* 꺼진 단추의 이유 한 줄 — 단추마다 따로 쓰지 않고 지금 막는 것 하나만 */
  function opsWhy(x, now, stale) {
    if (stale) return "";
    if (!S.db || !opsStore()) return "저장소에 아직 연결되지 않았어요.";
    if (S.readOnly) return "보기만 할 수 있는 계정이에요.";
    if (!S.opsRead || !S.opsCmdRead) return "서버에서 판 · 보낸 명령을 다 받기 전이라 단추를 잠시 꺼 뒀어요.";
    var o = OPS.openCmd(opsCmdsAll(), S.ops, x.id, now, S.opsOut);
    if (o) return o.st.phase === "sending" ? "앞서 누른 「" + OPS.actLabel(o.cmd) + "」의 전송을 확인하는 동안은 새 명령을 막아요(두 번 보내기 방지)." : o.st.phase === "unknown" ? "앞서 누른 「" + OPS.actLabel(o.cmd) + "」이 저장됐는지 모르는 동안은 새 명령을 막아요 — 「저장 확인」을 눌러 주세요." : "앞서 보낸 「" + OPS.actLabel(o.cmd) + "」을 맥이 처리하는 동안은 새 명령을 막아요(두 번 보내기 방지).";
    if (OPS.usedRev(opsCmdsAll(), S.ops, x, now)) return "이 판에는 이미 명령을 보냈어요 — 맥이 새 결과를 올리면 다시 켜져요.";
    var no = x.state === "review" && opsFlowK(x) !== "wait" && !(typeof OPSA !== "undefined" && OPSA.mode(x, opsFlowK(x)) === "not") ? OPS.askBlock(S.ops, x) : "";   /* 카드가 이미 까닭을 말하면 되풀이하지 않는다 */
    return no ? "승인 단추를 두지 않았어요 — " + no : "";
  }
  /* o — 다른 자리에서 같은 쓰던 글 · 같은 보내기를 쓸 때(업무 대화창 아래 넘기기 칸 · home-ops-chat.js): fid 칸 id 앞머리 · label · hint · btn 글 */
  function opsReviseBox(x, can, stale, busy, now, o) {
    o = o || {};
    if (OPS.scriptGate(x)) return o.fid ? '<p class="small muted ops-old">' + esc(OPS.SCRIPT_WHY) + " — 고칠 점은 대본 화면에 남겨 주세요." + (S.opsDraft[x.id] && S.opsDraft[x.id].t ? " 여기 쓰던 글은 이 기기에 그대로 있어요." : "") + "</p>" : "";   /* 대본 컨펌 전 — 뒤 단계 지시를 보내지 않는다 */
    var d = S.opsDraft[x.id], t = d && typeof d.t === "string" ? d.t : "", old = OPS.draftOld(d, x);
    var ck = opsCan("revise", x, t), on = can && ck.ok && !stale && !busy && !old, fid = (o.fid || "ops-n-") + x.id;
    return '<div class="ops-rev"><label for="' + esc(fid) + '"><b>' + esc(o.label || "✎ 수정 지시") + '</b> <span class="small muted">' + esc(o.hint || (x.state === "blocked" || x.state === "error" ? "막힌 곳을 어떻게 풀지 · 필요한 자료를 적어 주세요" : "무엇을 어떻게 고칠지 적어 주세요")) + "</span></label>" +
      '<textarea id="' + esc(fid) + '" class="grow" rows="3" data-opsn="' + esc(x.id) + '" maxlength="' + OPS.LIM.note + '" placeholder="예: 둘째 문단을 더 짧게, 숫자는 원문 그대로"' + (S.db && !S.readOnly ? "" : " disabled") + ">" + esc(t) + "</textarea>" +
      (old ? '<p class="small muted ops-old">이 지시는 이전 판(' + esc(d.rev) + ')을 보며 썼어요 — 지금 판(' + esc(x.rev || "-") + ')에도 맞는지 보고 「지금 판에 쓰기」를 눌러야 보낼 수 있어요. <button type="button" class="btn quiet ops-btn" data-act="opsrebase" data-id="' + esc(x.id) + '">지금 판에 쓰기</button></p>' : "") +
      '<div class="row end ops-rev-acts"><span class="small muted ops-saved">' + (t ? "쓰던 지시는 이 기기에 남아요" : "") + '</span><button type="button" class="btn ops-btn" data-act="opscmd" data-a="revise" data-id="' + esc(x.id) + '"' + (on ? "" : " disabled") + ">" + (busy === "revise" ? "보내는 중…" : esc(o.btn || "수정 지시 보내기")) + "</button></div></div>";
  }
  function opsMsgHtml(key) { var m = S.opsMsg[key]; return m ? '<p class="small ops-msg' + (m.err ? " err" : "") + '" role="status">' + esc(m.t) + "</p>" : ""; }
  function opsCmdLines(L, n, now, keepWarn) {   /* keepWarn — 실패 · 거절은 3일이 지나도 보임(판 전체 명령) */
    L = L.filter(function (c) { return now - c.at < 3 * 24 * 3600 * 1000 || (keepWarn && opsCmdSt(c, now).tone === "warn"); }).slice(0, n);
    if (!L.length) return "";
    return '<ul class="ops-cmds" aria-label="보낸 명령">' + L.map(function (c) {
      var s = opsCmdSt(c, now), again = s.phase === "rejected" && c.action === "revise" && c.note, chk = s.phase === "unknown";
      return '<li class="ops-cmd t-' + s.tone + '"><span class="small muted">' + esc(opsTime(c.at)) + " · " + esc(OPS.actLabel(c)) + "</span> " + esc(s.t) +
        (c.note ? '<span class="small ops-cn">지시: ' + esc(c.note.length > 140 ? c.note.slice(0, 140) + "…" : c.note) + "</span>" : "") +
        (again ? ' <button type="button" class="btn quiet ops-btn" data-act="opsredo" data-c="' + esc(c.id) + '">지시 다시 쓰기</button>' : "") +
        (chk ? ' <button type="button" class="btn quiet ops-btn" data-act="opscheck" data-c="' + esc(c.id) + '">저장 확인</button>' : "") + "</li>";
    }).join("") + "</ul>";
  }

  /* ---------- 보내기 ---------- */
  function opsDraftPut(id, t, rev) {
    if (t) S.opsDraft[id] = { t: t, rev: (S.opsDraft[id] && S.opsDraft[id].t ? S.opsDraft[id].rev : rev) || rev || "", at: Date.now() };
    else delete S.opsDraft[id];
    lsPut("brainy-ops-draft", S.opsDraft);
  }
  /* 보내기 — 명령 하나에 서버 넣기 한 번(BRAINY.put, 새 문서만). 응답이 끊기면 같은 id 만 서버에서 읽어 확인한다.
     · 저장 확인 = 보냄(목록에 올 때까지 두 번 보내기 막음) · 서버에 없음 확인 = 「못 보냈어요」, 사람이 다시 누를 수 있음(같은 내용이면 같은 id)
     · 읽기도 실패 = 「저장됐는지 모름」 — 쓴 글 그대로 · 새 명령 막음 · 자동 재전송 없음 · 서버 문서를 지우지 않음
     · 지시 칸은 서버 저장을 확인한 뒤, 보낸 글 그대로일 때만 비운다(보내는 사이 고친 글은 남김) */
  function opsSend(action, id) {
    var now = Date.now(), B = S.ops, mis = OPS.isMis(action), key = mis ? "M:" + id : id || "*", R = opsStore();
    if (!opsCanWrite() || S.opsBusy[key]) return;
    /* 미션 스위치 — 항목이 아니라 서버가 준 미션(id · rev) 하나 */
    var it = id ? (mis ? OPS.missionOf(B, id) : OPS.itemOf(B, id)) : null, dr = action === "revise" ? S.opsDraft[id] : null, note = dr ? dr.t : "";
    if (it && (action === "accept" || action === "revise") && S.opsShown[id] != null && S.opsShown[id] !== it.rev) { S.opsMsg[key] = { t: "결과가 새로 바뀌었어요 — 「새 결과 보기」 뒤 다시 눌러 주세요.", err: true }; render(); return; }
    if (action === "revise" && OPS.draftOld(dr, it)) { S.opsMsg[key] = { t: "이 지시는 이전 판(" + dr.rev + ")을 보며 썼어요 — 지금 판에 맞는지 보고 「지금 판에 쓰기」를 먼저 눌러 주세요.", err: true }; render(); return; }
    var ck = opsCan(action, it, note);
    if (!ck.ok) { S.opsMsg[key] = { t: ck.why, err: true }; render(); return; }
    var doc = OPS.newCmd(action, it, note, now); if (!doc) return;
    /* 서버에 없음을 확인한 같은 명령을 다시 누름 → 같은 id · 같은 문서(앞의 것이 늦게 들어갔어도 두 번 저장되지 않게) */
    var prev = OPS.outFor(S.opsOut, key);
    if (prev && prev.st === "failed" && OPS.sameCmd(prev.doc, doc)) doc = prev.doc;
    else prev = null;
    Object.keys(S.opsOut).forEach(function (k) { if (S.opsOut[k].key === key && S.opsOut[k].st === "failed") delete S.opsOut[k]; });
    var cid = prev ? prev.cid : OPS.cmdId(now), path = "ops.cmd/" + cid;
    var e = S.opsOut[cid] = { cid: cid, key: key, doc: doc, at: now, st: "sending", item: mis ? "" : id || "" };
    S.opsBusy[key] = action; S.opsMsg[key] = null; render();
    /* 응답이 늦으면 같은 id 를 한 번 읽어 본다(다시 보내지 않음) — 있으면 보냄으로, 없으면 계속 기다림 */
    var slowT = setTimeout(function () {
      if (S.opsOut[cid] !== e || e.st !== "sending") return;
      R.read(path).then(function (got) { if (S.opsOut[cid] === e && e.st === "sending" && OPS.afterRead(null, got) === "saved") { opsSaved(e); render(); } else softRender(); }, function () { softRender(); });
    }, OPS.SEND_SLOW + 500);
    R.put(path, doc, null).then(function () { clearTimeout(slowT); opsSaved(e); render(); }, function (err) {
      clearTimeout(slowT);
      if (S.opsOut[cid] !== e || e.st === "saved") return;   /* 그새 실시간 목록에 와서 저장이 확인됐으면 끝 */
      e.err = (err && err.code) || "연결 확인";
      opsCheck(e);
    });
  }
  /* 같은 id 만 서버에서 읽어 저장됐는지 본다 — 보내기는 하지 않는다 */
  function opsCheck(e) {
    var R = opsStore(); if (!R || S.opsOut[e.cid] !== e) return;
    e.st = "checking"; S.opsBusy[e.key] = e.doc.action; render();
    R.read("ops.cmd/" + e.cid).then(function (got) { opsDone(e, OPS.afterRead(null, got)); }, function () { opsDone(e, OPS.afterRead(true)); });
  }
  /* 서버 저장 확인 — put 성공 · 같은 id 읽기 · 실시간 목록 도착 중 먼저 온 것 하나만 반영(여러 번 불려도 같음) */
  function opsSaved(e) {
    if (e.fin) return;
    e.fin = true; e.st = "saved"; S.opsBusy[e.key] = false;
    S.opsMsg[e.key] = e.doc.action === "revise" && !opsLanded(e) ? { t: "보냈어요 — 보내는 사이 고친 지시는 칸에 그대로 남겨 뒀어요.", err: false } : null;
  }
  function opsDone(e, st) {
    if (S.opsOut[e.cid] !== e || e.fin) return;
    if (st === "saved") { opsSaved(e); render(); return; }
    e.st = st; S.opsBusy[e.key] = false;
    var rv = e.doc.action === "revise";
    if (st === "failed") S.opsMsg[e.key] = { t: "못 보냈어요 (" + (e.err || "연결 확인") + ") — 서버에 저장되지 않은 것을 확인했어요." + (rv ? " 쓴 지시는 그대로 있어요." : "") + " 연결을 확인하고 다시 눌러 주세요.", err: true };
    else S.opsMsg[e.key] = { t: "응답이 끊겨 저장됐는지 확인하지 못했어요" + (rv ? " — 쓴 지시는 그대로 있어요" : "") + ". 두 번 보내지 않게 새 명령은 막아 뒀어요 — 연결이 돌아오면 「저장 확인」을 눌러 주세요.", err: true };
    render();
  }
  /* 저장이 확인된 지시 — 칸의 글이 보낸 글 그대로면 비우고 true, 고친 글이면 남기고 false */
  function opsLanded(e) {
    if (!e || !e.doc || e.doc.action !== "revise" || e.cleared) return true;
    e.cleared = true;
    var id = e.doc.itemId, d = S.opsDraft[id];
    if (!d || !d.t) return true;
    if (OPS.draftSent(d, e.doc)) { opsDraftPut(id, "", ""); return true; }
    return false;
  }
  function opsRefresh() {
    if (S.opsRefreshing || !window.BRAINY || !window.BRAINY.fetch) return;
    S.opsRefreshing = true; render();
    window.BRAINY.fetch("ops.board/main").then(function (d) {
      S.opsRefreshing = false; S.opsErr = ""; S.opsRead = true; opsSetBoard(d); render();
    }, function (e) { S.opsRefreshing = false; S.opsErr = (e && (e.code || e.message)) || "연결 확인"; render(); });
  }

  /* ---------- 주소 · 그린 뒤 ---------- */
  function opsSetOpen(id) {
    if (id && S.opsOpen !== id) S.opsTopGo = id;   /* 다른 업무로 바꾸면 그 자세히를 맨 위부터(opsAfterRender) */
    S.opsOpen = S.opsOpen === id && !opsWide() ? "" : id;
    var it = S.opsOpen && S.ops ? OPS.itemOf(S.ops, S.opsOpen) : null;
    if (it && S.opsShown[it.id] == null) S.opsShown[it.id] = it.rev;
    var nh = opsHref(S.opsOpen);
    if (location.hash !== nh) { try { history.replaceState(null, "", location.pathname + location.search + nh); lastHash = location.hash; S.opsJumped = location.hash; } catch (e) {} }
    render();
  }
  /* 그리기 전 — 주소의 항목을 연다(주소가 바뀐 처음 한 번). 거르기에 걸려 안 보이면 거르기를 푼다 */
  function opsFromHash() {
    if (!opsIsActive()) return;
    var id = opsHashId(); if (S.opsJumped === location.hash) return;
    var mk = typeof opsMisHashKey === "function" ? opsMisHashKey() : "";
    if (mk) { opsMisFromHash(mk); return; }   /* 🎯 미션 바로가기 #today/ops/m/<열쇠> — 그 미션으로 거르기(보기만 · 명령 없음) */
    if (!id) { if (location.hash === "#today/ops") S.opsOpen = S.opsOpen && opsWide() ? S.opsOpen : ""; return; }
    S.opsOpen = id;
    var it = S.ops && S.ops.ok ? OPS.itemOf(S.ops, id) : null;
    if (it) { if (S.opsShown[id] == null) S.opsShown[id] = it.rev; if (!opsVisible(it)) { S.opsF = { st: "all", proj: "*", q: "", mis: "" }; opsFSv(); } }
  }
  function opsAfterRender() {
    if (typeof opsChatBar === "function") opsChatBar();   /* 대화창 아래 넘기기 칸도 같은 판 · 같은 보낸 명령으로(home-ops-chat.js) */
    document.querySelectorAll(".ops-text[data-opst]").forEach(function (el) { var t = S.opsTextTop[el.getAttribute("data-opst")]; if (t) el.scrollTop = t; });
    if (!opsIsActive()) { S.opsJumped = ""; S.opsTopGo = ""; return; }
    if (S.opsTopGo) {   /* 다른 업무로 바꿈 — 컴퓨터는 오른쪽 자세히 칸을 맨 위로, 폰은 그 줄 머리가 화면 위쪽에 오게(위 줄이 접히며 밀려 올라간 것까지) */
      var tg = S.opsTopGo; S.opsTopGo = "";
      var side = document.getElementById("ops-side");
      if (opsWide()) { if (side) { side.scrollTop = 0; if (side.getBoundingClientRect().top < 0) side.scrollIntoView({ block: "start" }); } }
      else { var row = document.getElementById("ops-i-" + tg); if (row) { var rt = row.getBoundingClientRect().top; if (rt < 56 || rt > innerHeight * 0.45) row.scrollIntoView({ block: "start" }); } }
    }
    var hs = location.hash; if (S.opsJumped === hs) return;
    if (!S.ops || !S.ops.ok) return;   /* 판이 오면 그때 그 줄로 */
    S.opsJumped = hs;
    var id = opsHashId(); if (!id) return;
    var go = function () { var el = document.getElementById("ops-i-" + id); if (el) el.scrollIntoView({ block: opsWide() ? "nearest" : "start" }); };
    setTimeout(go, 0); setTimeout(go, 120);
  }
  /* 찾기 — 화면 전체를 다시 그리지 않고 목록 · 개수만(쓰는 중 커서 · 한글 조합 그대로) */
  function opsListOnly() {
    var B = S.ops; if (!B || !B.ok) return;
    var all = OPS.sort(B.items), LB = opsLowLast(opsBoard(opsFilt(all, S.opsF))), list = opsLaneList(LB, S.opsF.st);
    var box = document.getElementById("ops-list"); if (box) box.innerHTML = opsListHtml(LB, opsWide());
    var n = document.getElementById("ops-n"); if (n) n.innerHTML = opsCountLine(list.length, all.length);
    var g = document.getElementById("ops-lanes"); if (g) g.outerHTML = opsLaneGrid(LB, S.opsF.st);
  }
  function opsInput(el) {
    if (el.getAttribute("data-opsq")) { S.opsF.q = el.value; opsListOnly(); return true; }
    var id = el.getAttribute("data-opsn"); if (!id) return false;
    var it = S.ops ? OPS.itemOf(S.ops, id) : null;
    opsDraftPut(id, el.value, it ? it.rev : "");
    opsDraftSync(id, el);
    return true;
  }
  /* 같은 업무의 지시 칸이 여럿(업무 자세히 「✎ 수정 지시」 · 대화창 넘기기 칸)이어도 쓰던 글은 하나 — 쓰는 칸 말고 나머지 칸 글과 보내기 단추를 맞춘다 */
  function opsDraftSync(id, src) {
    var it = S.ops ? OPS.itemOf(S.ops, id) : null, d = S.opsDraft[id], t = d && typeof d.t === "string" ? d.t : "";
    document.querySelectorAll("textarea[data-opsn]").forEach(function (el) {
      if (el.getAttribute("data-opsn") !== id) return;
      if (el !== src && el.value !== t) el.value = t;
      if (el.classList.contains("grow")) grow(el);
      var w = el.closest(".ops-rev"); if (!w) return;
      var b = w.querySelector('[data-act="opscmd"]'), sv = w.querySelector(".ops-saved");
      if (sv) sv.textContent = t ? "쓰던 지시는 이 기기에 남아요" : "";
      if (b && it) { var ck = opsCan("revise", it, t); b.disabled = !(opsCanWrite() && ck.ok && !(S.opsShown[id] != null && S.opsShown[id] !== it.rev) && !S.opsBusy[id] && !OPS.draftOld(d, it)); }
    });
  }
  function opsChange(el) {
    if (el.getAttribute && el.getAttribute("data-opsm") && typeof opsMisChange === "function") return opsMisChange(el);   /* 🎯 미션 고르기 — 거르기만(명령 없음) */
    if (!el.getAttribute || !el.getAttribute("data-opsp")) return false;
    S.opsF.proj = el.value; if (typeof opsMisProjChanged === "function") opsMisProjChanged(); opsFSv(); render(); return true;
  }
  /* 거르기 저장 — 미션 파일이 있으면 미션까지(opsFSave) */
  function opsFSv() { if (typeof opsFSave === "function") opsFSave(); else lsPut("brainy-ops-f", { st: S.opsF.st, proj: S.opsF.proj }); }
  function opsAct(act, t, ev) {
    if (!/^ops/.test(act || "")) return false;
    if (typeof opsChatBlur === "function") opsChatBlur(t);   /* 넘기기 칸 안 단추(보내기 · 지금 판에 쓰기 …)면 쓰는 중 표시를 풀어 결과가 바로 그려지게 */
    if (opsBoardAct(act, t, ev)) return true;   /* 칸 판 · 화면 체류(home-ops-board.js) */
    if (typeof opsChatAct === "function" && opsChatAct(act, t)) return true;   /* 💬 이 업무 묻기 · 정하기 · 넘기기 칸(home-ops-chat.js) */
    if (typeof opsMisAct === "function" && opsMisAct(act, t)) return true;   /* 🎯 미션 고르기 · 풀기(home-ops-mis.js) */
    var id = t.getAttribute("data-id") || "";
    if (act === "opsopen") {
      if (ev) ev.preventDefault();
      if (t.classList && (t.classList.contains("ops-ov-r") || t.classList.contains("ops-dg-a"))) {   /* 개관의 「최근 자료」 · 맡기기 칸의 넘긴 일 — 늘 열고(닫지 않음), 거르기에 걸리면 풀고, 그 줄로 */
        var io = S.ops && OPS.itemOf(S.ops, id);
        if (io && !opsVisible(io)) { S.opsF = { st: "all", proj: "*", q: "", mis: "" }; opsFSv(); if (typeof opsMisHashOff === "function") opsMisHashOff(); }
        if (S.opsOpen === id) render(); else opsSetOpen(id);
        var el = document.getElementById("ops-i-" + id); if (el && el.scrollIntoView) el.scrollIntoView({ block: opsWide() ? "nearest" : "start" });
        return true;
      }
      opsSetOpen(id); return true;
    }
    if (act === "opsst") { S.opsF.st = t.getAttribute("data-v") || "all"; opsFSv(); render(); return true; }
    if (act === "opsgrp") {   /* 개관의 일 묶음 — 그 일로 거르기(상태는 전체로), 다시 누르면 풀기 */
      var v = t.getAttribute("data-v") || "";
      S.opsF.proj = S.opsF.proj === v ? "*" : v; S.opsF.st = "all";
      if (typeof opsMisProjChanged === "function") opsMisProjChanged();
      opsFSv(); render();
      var L = document.getElementById("ops-n"); if (L && L.scrollIntoView && !opsWide()) L.scrollIntoView({ block: "start" });
      return true;
    }
    if (act === "opsclear") { S.opsF = { st: "all", proj: "*", q: "", mis: "" }; S.opsMisMsg = ""; opsFSv(); if (typeof opsMisHashOff === "function") opsMisHashOff(); render(); return true; }   /* 거르기 풀기 — 미션까지 */
    if (act === "opscmd") { opsSend(t.getAttribute("data-a"), id); return true; }
    if (act === "opsseen") { var it = S.ops && OPS.itemOf(S.ops, id); if (it) { S.opsShown[id] = it.rev; S.opsTextTop[id] = 0; } S.opsMsg[id] = null; render(); return true; }
    if (act === "opsfix") {   /* ✎ 고칠 점 적기 — 아래 수정 지시 칸으로 바로(쓰던 글 그대로) */
      var ta0 = document.getElementById("ops-n-" + id);
      if (ta0) { if (ta0.scrollIntoView) ta0.scrollIntoView({ block: "center" }); if (!ta0.disabled) ta0.focus({ preventScroll: true }); }
      return true;
    }
    if (act === "opsfull") { S.opsFull[id] = !S.opsFull[id]; render(); return true; }
    if (act === "opsrefresh") { opsRefresh(); return true; }
    if (act === "opsrebase") {   /* 이전 판에서 쓴 지시 — 사람이 지금 판에도 맞다고 고른 때만 지금 판으로 */
      var d0 = S.opsDraft[id], it3 = S.ops && OPS.itemOf(S.ops, id);
      if (d0 && d0.t && it3) { S.opsDraft[id] = { t: d0.t, rev: it3.rev, at: Date.now() }; lsPut("brainy-ops-draft", S.opsDraft); S.opsMsg[id] = null; }
      render(); return true;
    }
    if (act === "opscheck") {    /* 저장됐는지 모르는 명령 — 같은 id 를 읽기만(다시 보내지 않음) */
      var e0 = S.opsOut[t.getAttribute("data-c")]; if (e0 && e0.st === "unknown") opsCheck(e0);
      return true;
    }
    if (act === "opsredo") {
      var c = opsCmdsAll().filter(function (z) { return z.id === t.getAttribute("data-c"); })[0]; if (!c) return true;
      /* 쓰던 다른 글은 덮지 않는다 · 그 지시가 쓰인 판을 그대로 달아 새 판이면 「지금 판에 쓰기」를 거치게 */
      var cur = S.opsDraft[c.itemId];
      if (cur && cur.t) { if (String(cur.t).trim() !== c.note) S.opsMsg[c.itemId] = { t: "칸에 쓰던 지시가 있어 덮지 않았어요 — 지우고 다시 눌러 주세요.", err: true }; }
      else opsDraftPut(c.itemId, c.note, c.rev);
      render();
      var ta = document.getElementById("ops-n-" + c.itemId); if (ta) ta.focus({ preventScroll: false });
      return true;
    }
    return true;
  }
  document.addEventListener("scroll", function (ev) { var el = ev.target; if (el && el.getAttribute && el.getAttribute("data-opst")) S.opsTextTop[el.getAttribute("data-opst")] = el.scrollTop; }, true);
  ["online", "offline"].forEach(function (k) { window.addEventListener(k, function () { if (S.tab === "today") softRender(); }); });
  if (window.matchMedia) { var opsMq = matchMedia("(min-width: 1000px)"); var opsMqF = function () { if (opsIsActive()) softRender(); }; if (opsMq.addEventListener) opsMq.addEventListener("change", opsMqF); else if (opsMq.addListener) opsMq.addListener(opsMqF); }
  /* 몇 분 전 · 맥 소식 끊김 · 「아직 안 받음」은 시간이 가며 바뀐다 — 업무 화면이나 오늘 한 줄이 보일 때만 30초마다 */
  setInterval(function () { if (S.tab === "today" && S.ops && S.ops.ok && (opsIsActive() || tdCur() === "today") && document.visibilityState !== "hidden") softRender(); }, 30000);
