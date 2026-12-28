  /* ---------- 💬 업무 대화 — #work/talk(/<프로젝트>(/<전문방>)) (2026-12-29 — 태스크마다 단 대화창을 프로젝트 › 업무별 전문방 › 태스크 대화 구조로 찾게)
     프로젝트(브랜드) > 업무별 전문방 > 태스크 대화. 대화는 늘 그 태스크의 원래 방(roomOf — 작업실 그 태스크 · 광고 실습 과는 ad.talk) 하나 — 여기는 찾고 이어 가는 입구다.
     계산(분류 · 상태 · 찾기 · 맥락 줄 · /log 제안)은 talk-hub.js(TALKHUB) · 분류표는 work-kinds.json 한 곳(듀엣 분류와 같은 표).
     · 재료: tasksAll()(끝 · 보류 · 보관 허브 · 단독까지 전부) + 업무 판 항목 중 어느 태스크에도 안 이어진 것(「업무판에만」) — 숨은 일 없음. 위에 전체 수 = 태스크 + 업무판에만.
     · 업무 판 항목은 roomItems(이름) → roomNameOfOps 가 프로젝트까지 맞을 때만 그 태스크 줄에 붙는다(learnTaskIds · 작업실 주소의 프로젝트 대조). 이름만 같고 프로젝트가 다르면 「업무판에만」 줄로 따로.
     · 실습방: 작업실이 광고 실습 과와 이어 둔 일(pwAd) · 강의 실습 자료(cr.data/main 강의마다 tasks[].name)에 이름이 그대로 있는 일은 낱말보다 먼저 practice — 추정 없이 그 자료의 연결만.
     · 상태: 내 확인(업무 판 내 결정) › 직접 할 일(담당이 사람 · 업무 판 직접 칸) › 진행 › 다음 › 보류 › 끝. 내 확인은 「결재 한 장 열기」로 업무 상세에 간다 — 여기서 승인하지 않는다.
     · 단추: 💬 대화 이어가기(원래 방) · 👀 앱 자리(보기 — 승인 아님 · taskApp/appHref 그대로) · 🧵 T3(기존 확인 칸 그대로 · 같은 일 번호가 실림).
     · T3 기록: 작업실 로그에 이 일의 같은 일 번호(wk-…)가 적힌 줄만 T3 기록으로 보인다. 초안을 연 시각과 로그 날짜로 「요청 뒤 결과」를 짐작하지 않는다 — 번호가 없으면 「최근 기록」 · 「결과 미확인」.
     · 찾기 칸은 한글 조합 중 다시 그리지 않는다 — 목록 칸(#th-list)만 바꾼다(앱 규칙 「고칠 때」 한글 입력).
     · 새 일: 기존 일과 잇기(그 방 열기) 또는 /log 제안 글(복사) — 태스크를 만들거나 저장하지 않는다. ---------- */
  S.thF = S.thF || "all"; S.thQ = S.thQ || ""; S.thLog = S.thLog || null;
  function thRoute() {
    var p = String(location.hash || "").replace(/^#/, "").split("/"), dec = function (x) { try { return decodeURIComponent(x || ""); } catch (e) { return ""; } };
    return p[0] === "work" && p[1] === "talk" ? { proj: dec(p[2]), kind: dec(p[3]) } : null;
  }
  function thHref(proj, kind) { return "#work/talk" + (proj ? "/" + encodeURIComponent(proj) + (kind ? "/" + encodeURIComponent(kind) : "") : ""); }
  /* 담당이 사람인가 — 비었으면 모름(직접 아님), AI · 자동 담당이 아니면 사람 몫. 이름을 코드에 적지 않는다 */
  var TH_AI = /(^|[^A-Za-z])(AI|Claude|Codex|GPT|Gemini|Brainy)(?![A-Za-z])|에이전트|자동|클로드|코덱스|제미나이/i;
  function thDirect(w) { w = String(w || "").trim(); return !!w && !TH_AI.test(w); }
  var thMemo = { sig: null, rows: [] };
  function thOpsLane(x) { try { return OPSL.lane(x).lane; } catch (e) { return ""; } }
  /* 강의 실습 자료(cr.data/main)의 강의 ↔ 태스크 연결 — 실습 첫 화면(home-practice-view.js)과 같은 S.pr.cr. 없으면 이 화면에서 한 번만 읽는다(앱 colls 는 안 늘림) */
  var thCrAsk = 0;
  function thCourses() {
    var P = S.pr || (S.pr = {});
    if (P.cr) return P.cr;
    if (!thCrAsk && S.db && window.BRAINY && window.BRAINY.fetch) {
      thCrAsk = 1;
      window.BRAINY.fetch("cr.data/main").then(function (d) { if (!P.cr) P.cr = d || {}; thMemo.sig = null; softRender(); }, function () { thCrAsk = 2; });
    }
    return null;
  }
  /* 태스크 이름(NFC) → { cid, cname } — 그 강의 자료에 이름이 그대로 있을 때만. 두 강의에 같은 이름이면 고르지 않는다(null) */
  function thCourseMap(cr) {
    var m = {}, dup = {};
    ((cr && cr.courses) || []).forEach(function (c) { (c.tasks || []).forEach(function (o) { var k = nfKey(o && (o.name || o.title)); if (!k) return; if (m[k] && m[k].cid !== c.id) dup[k] = 1; else m[k] = { cid: c.id, cname: c.name || c.id }; }); });
    Object.keys(dup).forEach(function (k) { m[k] = null; });
    return m;
  }
  /* 태스크 줄 + 업무판에만 있는 줄 → TALKHUB.build 재료 */
  function thRows() {
    var all = tasksAll(), items = S.ops && S.ops.ok ? S.ops.items || [] : [], cr = thCourses(), sig = [all, items, S.ops, S.pw, S.tw, S.twV || 0, S.prio, cr];
    if (thMemo.sig && sig.every(function (v, i) { return v === thMemo.sig[i]; })) return thMemo.rows;
    var used = {}, cm = thCourseMap(cr);
    var rows = all.map(function (t) {
      var its = typeof roomItems === "function" ? roomItems(t.title) : [], co = cm[nfKey(t.title)] || null;
      its.forEach(function (x) { used[x.id] = true; });
      return { key: t.key, title: t.title, proj: t.proj || "", group: t.group, arch: !!(t.proj && archOf(t.proj)), st: stLive(t), next: t.next || "",
        direct: thDirect(t.worker), kind: pwAd(t) || co ? "practice" : "", course: co, src: "task",
        ops: its.map(function (x) { return { id: x.id, lane: thOpsLane(x), state: x.state, title: x.title }; }) };
    });
    items.filter(function (x) { return !used[x.id]; }).forEach(function (x) {
      var p = projOf(x.project || ""), ln = thOpsLane(x);
      rows.push({ key: "ops:" + x.id, title: x.title || x.id, proj: p ? p.name : "", group: p ? p.name : "업무판에만 있는 일", st: x.state === "accepted" ? "done" : "todo", next: x.next || x.step || "",
        direct: false, kind: x.kind === "course" ? "practice" : "", src: "ops", opsId: x.id, ops: [{ id: x.id, lane: ln, state: x.state, title: x.title }] });
    });
    /* 판에서 「끝남」으로 뺀 것(opsClosedOf — 태스크 목록 어디에도 없고 목록이 판보다 새것)도 끝 줄로 — 숨은 일 없음. 태스크가 있는 것은 위 태스크 줄이 맡는다 */
    ((S.ops && S.ops.ok && S.ops.closed) || []).filter(function (c) { return c && !c.t && !used[c.id]; }).forEach(function (c) {
      var x = (S.opsRaw && S.opsRaw.items || []).filter(function (y) { return y.id === c.id; })[0] || {}, p = projOf(x.project || "");
      rows.push({ key: "ops:" + c.id, title: c.title || c.id, proj: p ? p.name : "", group: p ? p.name : "업무판에만 있는 일", st: c.st === "보류" ? "hold" : "done", next: "", direct: false, kind: x.kind === "course" ? "practice" : "", src: "ops", opsId: c.id, ops: [] });
    });
    thMemo = { sig: sig, rows: rows };
    return rows;
  }
  function thBuild() {
    var ri = rootInfo();
    return TALKHUB.build(thRows(), { projOrder: function (P) { var x = P.proj && ri[P.proj]; return (P.arch ? 1e6 : 0) + (x ? x.ord : P.solo ? 5e5 : 4e5); } });
  }
  /* 한 태스크의 분류 줄(방 안 맥락 · T3 · BR_ROOM) — 없으면 null */
  function thRowOf(name) {
    var k = nfKey(name), r = thRows().filter(function (x) { return x.src === "task" && nfKey(x.title) === k; })[0];
    if (!r) return null;
    var t = taskByKey(r.key), kd = TALKHUB.kindOf(r), ta = t ? taskApp(t) : null;
    var review = r.course && t ? thCourseRv(r, t) : ta && !appWait(t) ? { label: appLabel(ta.app, t), href: appHref(ta.app, t) } : null;
    return Object.assign({}, r, { kindId: kd.id, also: kd.also, state: TALKHUB.stateOf(r), review: review });
  }
  /* 강의 실습과 이어진 일의 자리 — 강의 실습이 이름으로 그 강의 · 그 칸을 연다(#task/<이름> · appHref 와 같은 꼴) */
  function thCourseRv(r, t) { var a = appByKey("course"); return a ? { label: "강의 실습 · " + r.course.cname, href: a.url + "#task/" + encodeURIComponent(t.title) } : null; }
  /* 작업실 로그 중 이 일의 같은 일 번호가 적힌 마지막 줄 — 없으면 null. 날짜 · 제목으로 짐작하지 않는다 */
  function thRunOf(t, hk) { var x = pwOf(t), L = (x && x.log) || []; for (var i = L.length - 1; i >= 0; i--) if (String(L[i]).indexOf(hk) >= 0) return logParse(L[i]); return null; }
  function thCtx(name) { var r = thRowOf(name); return r ? TALKHUB.ctxLines(r).join("\n") : ""; }

  var TH_FILTERS = [["all", "전체"], ["mine", "내 확인"], ["direct", "직접 할 일"], ["doing", "진행"], ["todo", "다음"], ["hold", "보류"], ["done", "끝"]];
  function thChips(c) {
    return '<div class="th-chips" role="group" aria-label="상태로 거르기">' + TH_FILTERS.map(function (f) {
      return '<button type="button" class="chip th-f th-f-' + f[0] + '" data-act="thf" data-f="' + f[0] + '" aria-pressed="' + (S.thF === f[0]) + '">' + f[1] + ' <b class="num">' + (c[f[0]] || 0) + "</b></button>";
    }).join("") + "</div>";
  }
  function thPill(r) { return '<span class="th-st th-st-' + r.state.main + '">' + esc(r.state.label) + "</span>"; }
  /* 줄 하나 — 같은 일이 다른 방에서 왔으면(also) 그 방 이름만 다르고 단추는 같은 방으로 */
  function thRowHtml(r, alsoFrom) {
    var t = r.src === "task" ? taskByKey(r.key) : null, inf = TALKHUB.kindInfo(r.kindId), bits = [], go = [];
    if (alsoFrom) bits.push('<span class="pill">↪ 주 방 · ' + esc(TALKHUB.kindInfo(r.kindId).label) + " — 같은 대화</span>");
    else if (r.also && r.also.length) bits.push('<span class="pill">다른 방에도 · ' + esc(r.also.map(function (a) { return TALKHUB.kindInfo(a).label; }).join(" · ")) + "</span>");
    var mine = (r.ops || []).filter(function (o) { return o.lane === "decide"; });
    if (r.state.mine) bits.push('<a class="pill warn" href="' + esc(opsHref(mine[0].id)) + '">✋ 내 확인 ' + r.state.mine + " · 결재 한 장 열기 →</a>");
    if (r.state.direct && r.state.main !== "direct") bits.push('<span class="pill">🙋 직접 몫</span>');
    if (r.arch) bits.push('<span class="pill">🗄 보관한 허브</span>');
    if (t) {
      var sent = ((S.prio && S.prio.sent) || {})[t.key], last = pwLast(t), hk = TALKHUB.handKey(r), run = thRunOf(t, hk);
      if (sent) bits.push('<span class="pill accent" title="T3 초안 열기를 누른 시각 — 보낸 것 · 실행된 것이 아님">🧵 T3 초안 열기 요청 ' + esc(kstText(sent)) + (run ? "" : " · 결과 미확인") + "</span>");
      if (run) bits.push('<span class="small th-run" title="작업실 로그 중 이 일의 같은 일 번호가 적힌 줄"><b>🧵 T3 기록 · ' + esc(hk) + "</b> " + (run.d ? esc(md(run.d)) + " " : "") + esc(clip(noT(run.tx), 90)) + "</span>");
      else if (last && last.tx) bits.push('<span class="small muted th-last">최근 기록 ' + (last.d ? esc(md(last.d)) + " " : "") + esc(clip(noT(last.tx), 90)) + "</span>");
      var room = roomOf(t);
      go.push(room ? '<a class="btn primary" href="' + esc(room) + '">💬 대화 이어가기</a>' : '<button type="button" class="btn primary" data-act="taskchat" data-k="' + esc(t.key) + '" aria-haspopup="dialog">💬 이 일 대화</button>');
      var ta = taskApp(t), crv = r.course ? thCourseRv(r, t) : null;
      if (crv) go.push('<a class="btn" href="' + esc(crv.href) + '" title="보기만 — 강의 실습 그 강의 · 그 칸">👀 ' + esc(crv.label) + " 보기</a>");
      else if (!appWait(t)) { var ah = appHref(ta.app, t); if (ah && ah !== room) go.push('<a class="btn" href="' + esc(ah) + '" title="보기만 — 승인은 그 앱의 승인 칸이나 업무 결재에서">👀 ' + esc(appLabel(ta.app, t)) + " 보기</a>"); }
      if (typeof T3R === "object") T3R.put(go, bits, T3R.view((pwOf(t) || {}).t3, { wk: TALKHUB.handKey(r), sent: ((S.prio && S.prio.sent) || {})[t.key], touch: typeof t3Touch === "function" && t3Touch() }), esc, kstText);   /* 🧵 원래 T3 대화 이어 열기 — 새 초안보다 먼저 (t3-resume.js · 맥 pw_t3.py) */
      go.push('<button type="button" class="btn quiet" data-act="t3open" data-k="' + esc(t.key) + '" aria-expanded="' + (S.t3Open === t.key) + '">🧵 T3</button>');
    } else if (r.opsId) {
      go.push('<a class="btn" href="' + esc(opsHref(r.opsId)) + '">🛰 업무 자세히 →</a>');
      bits.push('<span class="small muted">작업실 태스크와 이어지지 않은 업무 — 대화는 업무 자세히의 「묻기 · 정하기」에서</span>');
    }
    var panel = t && S.t3Open === t.key && typeof t3Panel === "function" ? t3Panel(t3ItTask(t)) : "";
    return '<div class="th-row th-' + r.state.main + (alsoFrom ? " th-also" : "") + '" data-k="' + esc(r.key) + '">' +
      '<div class="th-top">' + thPill(r) + '<b class="th-t">' + esc(noT(r.title)) + "</b></div>" +
      (r.next && r.state.main !== "done" ? '<p class="small th-nx">▶ ' + esc(clip(noT(r.next), 120)) + "</p>" : "") +
      (bits.length ? '<div class="th-bits">' + bits.join("") + "</div>" : "") +
      (go.length ? '<div class="row th-go">' + go.join("") + "</div>" : "") + panel + "</div>";
  }
  function thKindHtml(P, K, open) {
    var head = '<span class="th-k">' + K.icon + " " + esc(K.label) + '</span> <span class="pill">' + K.rows.length + "</span>" + (K.also.length ? ' <span class="small muted">+ 다른 방과 같은 일 ' + K.also.length + "</span>" : "");
    var meta = '<p class="small muted th-km">' + (K.skills.length ? "스킬 " + esc(K.skills.join(" · ")) + " · " : "") + "팀 지침 " + esc(K.team.replace(/\.md$/, "")) + (K.gate ? " · " + esc(K.gate) : "") + ' <a href="' + esc(thHref(P.name, K.id)) + '">이 방 주소</a></p>';
    return '<div id="th-k-' + tid(P.name + "\u0001" + K.id) + '">' + foldHtml("th:k:" + P.name + ":" + K.id, head, meta + '<div class="th-rows">' + K.rows.map(function (r) { return thRowHtml(r); }).join("") + K.also.map(function (r) { return thRowHtml(r, true); }).join("") + "</div>",
      { flat: true, open: open, cls: "th-kind" }) + "</div>";
  }
  function thListHtml() {
    var B = thBuild(), q = S.thQ, f = S.thF, V = TALKHUB.view(B, f, q), R = thRoute() || {}, busy = !!(q || f !== "all");
    if (!V.projects.length) {
      var why = q ? "「" + esc(q) + "」가 들어간 일이 없어요" + (f !== "all" ? " (" + esc(TALKHUB.STATE[f] || f) + "만 보는 중)" : "") : "이 상태인 일이 없어요";
      return '<p class="notice" role="status">' + why + ' — <button type="button" class="btn quiet" data-act="thf" data-f="all" data-clear="1">거르기 · 찾기 풀기</button></p>';
    }
    return V.projects.map(function (P) {
      var hasNow = P.kinds.some(function (K) { return K.rows.some(function (r) { return /^(mine|direct|doing)$/.test(r.state.main); }); });
      var openP = busy || R.proj === P.name || (!R.proj && hasNow && !P.arch);
      var n = P.n, head = '<span class="th-p">' + (P.arch ? "🗄 " : P.solo ? "📎 " : "📁 ") + esc(P.name) + "</span>" +
        '<span class="stc">' + (n.mine ? '<span class="pill warn">내 확인 ' + n.mine + "</span>" : "") + (n.direct ? '<span class="pill">직접 ' + n.direct + "</span>" : "") + (n.doing ? '<span class="pill accent">진행 ' + n.doing + "</span>" : "") +
        '<span class="pill">' + (busy ? "보임 " + P.shown + " / " : "") + "일 " + n.all + "</span></span>";
      return '<div id="th-p-' + tid(P.name) + '">' + foldHtml("th:p:" + P.name, head, '<div class="th-kinds">' + P.kinds.map(function (K) { return thKindHtml(P, K, busy || (R.proj === P.name && (!R.kind || R.kind === K.id)) || (openP && K.rows.some(function (r) { return /^(mine|direct|doing)$/.test(r.state.main); }))); }).join("") + "</div>",
        { flat: true, open: openP, cls: "th-proj" }) + "</div>";
    }).join("");
  }
  function thNewHtml() {
    var q = String(S.thQ || "").trim(); if (!q) return "";
    var d = S.thLog && S.thLog.q === q ? S.thLog.text : TALKHUB.logDraft({ text: q, proj: (thRoute() || {}).proj || "", kindLabel: TALKHUB.kindInfo(TALKHUB.kindOf({ title: q }).id).label, from: "Brainy 홈 업무 대화 찾기" });
    return '<details class="th-new"' + (S.thLog && S.thLog.q === q ? " open" : "") + '><summary>새 일이에요? — 위 목록의 일이면 그 줄의 「💬 대화 이어가기」, 없으면 /log 제안</summary>' +
      '<p class="small muted">여기서는 태스크를 만들지 않아요. 글을 고친 뒤 복사해 Brainy 대화나 Claude에 붙여 넣으면 /log 관문이 묻고 넣어요.</p>' +
      '<textarea id="th-log" rows="6" aria-label="/log 제안 글">' + esc(d) + '</textarea><div class="row end"><button type="button" class="btn" data-act="thlogcopy">📋 /log 제안 복사</button></div><p class="small" id="th-log-msg" role="status"></p></details>';
  }
  function viewTalkHub() {
    var B = thBuild(), c = TALKHUB.counts(B, S.thQ), tasks = thRows().filter(function (r) { return r.src === "task"; }).length, opsOnly = B.total - tasks;
    var h = headView("업무 대화", "프로젝트 › 업무별 전문방 › 태스크 대화. 대화는 그 일의 원래 방 하나에서 이어 가요 — 여기서는 찾고 들어가요") + secBar({ sec: "work", sub: "proj" }) + workSeg("talk");
    h += '<section class="card th-card"><div class="th-search"><input id="th-q" type="search" placeholder="일 · 프로젝트 · 전문방 찾기 (예: 대본, 문의)" aria-label="업무 대화 찾기" autocomplete="off" value="' + esc(S.thQ) + '"></div>' +
      thChips(c) + '<p class="small muted th-sum">모두 ' + B.total + "개 — 태스크 " + tasks + (opsOnly ? " + 업무판에만 " + opsOnly : "") + " · 끝 · 보류 · 보관 허브까지 다 있어요. 👀 보기는 승인이 아니에요 — 승인은 ✋ 결재 한 장에서만.</p>" +
      (S.pwBusy && !S.pw ? '<p class="small muted" role="status">작업실 자료를 읽는 중 — 다 읽으면 「대화 이어가기」가 그 방으로 가요</p>' : "") +
      '<div id="th-new">' + thNewHtml() + '</div><div id="th-list">' + thListHtml() + "</div></section>";
    return h;
  }
  /* 다 그린 뒤 — 주소의 프로젝트 · 방으로 한 번 */
  var thJumped = "";
  function thAfter() {
    var R = thRoute(); if (!R || !R.proj) { thJumped = ""; return; }
    var hs = location.hash; if (thJumped === hs) return; thJumped = hs;
    setTimeout(function () { var el = document.getElementById(R.kind ? "th-k-" + tid(R.proj + "\u0001" + R.kind) : "th-p-" + tid(R.proj)); if (el) el.scrollIntoView({ block: "start" }); }, 60);
  }
  /* 찾기 — 조합 중엔 두고, 목록 칸만 바꾼다 */
  function thTyped(el) {
    S.thQ = el.value; S.thLog = null;
    var L = document.getElementById("th-list"), N = document.getElementById("th-new"), C = document.querySelector(".th-chips");
    if (L) L.innerHTML = thListHtml();
    if (N) N.innerHTML = thNewHtml();
    if (C) C.outerHTML = thChips(TALKHUB.counts(thBuild(), S.thQ));
  }
  document.addEventListener("input", function (e) { var el = e.target; if (el && el.id === "th-q" && !e.isComposing) thTyped(el); if (el && el.id === "th-log") S.thLog = { q: String(S.thQ || "").trim(), text: el.value }; });
  document.addEventListener("compositionend", function (e) { var el = e.target; if (el && el.id === "th-q") thTyped(el); });
  function thAct(act, t) {
    if (act === "thf") { S.thF = t.getAttribute("data-f") || "all"; if (t.hasAttribute("data-clear")) S.thQ = ""; render(); return true; }
    if (act === "thlogcopy") {
      var ta = document.getElementById("th-log"), msg = document.getElementById("th-log-msg"), tx = ta ? ta.value : "";
      var done = function (ok) { if (msg) msg.textContent = ok ? "복사했어요 — 붙여 넣으면 /log 가 확인을 물어요(아직 아무것도 만들지 않았어요)." : "복사하지 못했어요 — 글을 길게 눌러 직접 복사해 주세요."; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tx).then(function () { done(true); }, function () { if (ta) { ta.select(); } done(false); });
      else { if (ta) ta.select(); done(false); }
      return true;
    }
    return false;
  }
