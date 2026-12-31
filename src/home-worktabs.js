  /* ---------- 업무 세 탭 첫 화면 — ☀️ 제안 · ▶ 업무진행 (2026-12-30 동욱 「정말 단순한 공통 세 탭 '제안 | 업무진행 | 업무파악'」) ----------
     · 계산은 work-tabs.js(WTAB). 업무파악은 기존 단계별 보기 · 모든 태스크(home-map.js). 제안 위에 아침과 결산을 두고 나머지 보조 기능은 「세부」에 둔다.
     · 제안: 필요한 일 → 프로젝트 › 미션 → 근거 한 줄 → 조직·스킬 다듬기(켬일 때만 스킬 이름) → 담기. 담기 = 오늘 할 일(day/<오늘>) 한 줄에 태스크 열쇠를 그대로(task) — 선택한 제안은 pickWk와 pickDay를 붙여 맥에서 T3로 한 번만 시작한다.
       조직·스킬 다듬기 켬/끔은 기존 담당 전환 기록(brainy-dept:<wk> · home-department.js)의 스킬 칸 하나 — 업무진행 펼친 칸 맨 위 담당 줄과 같은 값이다.
     · 업무진행: 담은 일 + 진행 중 태스크를 프로젝트 › 미션으로 묶고 한 줄씩 접었다 편다(광고 실습처럼). 편 칸 = 기존 대화 칸(ttBox — 담당·스킬 줄 · 작업실과 같은 대화 · 실시간)
       → 맥락(끝나면 · 어디서) → 진행 · 결과(완료 기준 · 마지막 기록 · 내가 남긴 말 반영 여부) → 📒 학습 → 대화 방법(Brainy · Slack · T3 · 듀엣) → 자동 진행 상태.
       대화 방법 고르기는 기존 「이어갈 곳」 기록(brainy-way)에만 남고, Slack · T3 · 듀엣은 그 일 대화방(#work/talk/id/wk-…)의 기존 단추로 연다 — 여기서 보내거나 실행했다고 표시하지 않는다.
     · 제목은 맥이 준 본문 최신 제목(pw.data/main tasks[].displayTitle)이 있으면 그것만 보이고, 열쇠 · 저장 · 일 번호는 원래 이름(key) 그대로. ---------- */
  S.wtOpen = S.wtOpen || "";
  function wtDisp(t) {
    if (!t) return "";
    var o = t.key && typeof taskByKey === "function" ? taskByKey(t.key) || t : t, x = t.key ? pwByName(t.key) : null, d = String(o.disp || (x && x.displayTitle) || "").trim();
    return d || noT(t.title || "");
  }
  /* 실제 담당 부서 · 팀 — 이 일에 고른 부서 · 팀(brainy-dept:<wk>) › 조직도 규칙의 원래 담당. 못 찾으면 미정 */
  function wtTeam(key) {
    var r = typeof thRowOf === "function" ? thRowOf(key) : null, m = r && typeof twTeamState === "function" ? twTeamState(r) : null, T = m && (m.cur || m.own);
    return T ? (T.u ? T.uLabel : T.dLabel) || "미정" : "미정";
  }
  function wtProjMis(t) { var p = t && t.proj ? t.proj : "", m = ""; try { m = t ? missionOf(t) || "" : ""; } catch (e) { m = ""; } return { proj: p, mis: m }; }
  function wtWhere(proj, mis) { return proj ? "📁 " + esc(proj) + ' <span aria-hidden="true">›</span> ' + (mis ? "🎯 " + esc(mis) : '<span class="muted">미션 없음</span>') : "프로젝트 없음"; }   /* 업무파악 카드(tkCrumb)와 같은 말 — 미션이 없으면 「미션 없음」을 분명히 (2026-12-30) */
  /* 태스크 전체와 오늘 처리한 단계를 구분한다. 대화 문장에서 날짜나 승인을 추측하지 않는다. */
  function wtStage(t) {
    if (!t || !S.pw) return null;
    var p = pwOf(t);
    if (!p || p.archived || /^(done|hold)$/.test(stLive(t)) || nfKey(p.project) !== nfKey(t.raw || t.proj)) return null;
    var link = p.t3, f = p.followUp;
    if (link && link.pick && (!f || link.pick >= f.start)) {
      var v = T3R.picked(link, { wk: TALKHUB.handKey({ title: t.key, proj: t.proj || "" }) });
      if (!v) return null;
      if (v.questions.length) {
        // 새 요청의 응답이 오기 전에는 이전 질문 대신 새 실행 대기 줄을 남긴다.
        var picked = S.day && S.day.date === TODAY && (S.day.items || []).some(function (x) {
          return x.task === t.key && x.pickDay === TODAY;
        });
        if (picked && link.pick !== TODAY) return null;
        return { decision: true, start: link.pick };
      }
      f = link.followUp || (f && link.pick === f.start ? f : null);
    }
    if (!f || !f.action || !f.start || f.start > TODAY) return null;
    if (f.on) return { start: f.start, ready: TODAY >= f.on, why: f.on, action: f.action };
    if (Array.isArray(f.after) && f.after.length && typeof f.ready === "boolean")
      return { start: f.start, ready: f.ready, why: f.after.join(" · ") + " 완료 후", action: f.action };
    return null;
  }
  function wtFinished() {
    if (!S.pw) return "";
    var rows = [];
    tasksAll().forEach(function (t) {
      var f = wtStage(t);
      if (!f || f.decision || f.ready) return;
      rows.push('<li><a href="#work/tasks/' + esc(encodeURIComponent(t.key)) + '"><b>' + esc(wtDisp(t)) +
        '</b></a><p class="small">' + esc(f.why) + ' · ' + esc(f.action) + '</p></li>');
    });
    return rows.length ? '<details class="wt-decisions"><summary>이번 단계 완료 · 다시 제안할 일 ' + rows.length +
      '</summary><ul>' + rows.join("") + '</ul></details>' : "";
  }
  /* 업무진행 목록 — 담은 일(끝 · 미룸 아님) + 진행 중 태스크 */
  function wtNow() {
    if (!S.main) return [];
    var H = typeof dayHeldMap === "function" ? dayHeldMap() : {};
    var day = dayItems().filter(function (x) { return !H[x.id]; }).map(function (x) {
      var t = x.task ? taskByKey(x.task) : null, pm = wtProjMis(t), ts = t ? stLive(t) : "";
      return Object.assign({}, x, { state: ts === "done" || ts === "hold" ? ts : x.state, proj: t ? pm.proj : x.proj || "", mission: t ? pm.mis : x.mission || "", text: t ? wtDisp(t) : noT(x.text || "") });
    });
    var doing = tasksAll().filter(function (t) { return stLive(t) === "doing" && !wtStage(t); }).map(function (t) { var pm = wtProjMis(t); return { key: t.key, title: wtDisp(t), proj: pm.proj, mission: pm.mis }; });
    return WTAB.nowList(day, doing).filter(function (x) {
      var f = x.task && wtStage(taskByKey(x.task));
      return !f || !f.decision;
    });
  }
  function wtOutstanding() {
    return tasksAll().filter(function (t) {
      var f = wtStage(t);
      if (!f || !f.decision) return false;
      var x = dayItems().find(function (r) { return r.task === t.key; });
      return !x || !(x.state === "later" || (x.state === "done" && f.start !== TODAY));
    });
  }
  function wtNowCount() { try { return S.main ? wtNow().length + wtOutstanding().length : null; } catch (e) { return null; } }
  /* 제안 목록 — 근거(생성 줄)가 있는 열린 일 + 끝난 일 뒤 맥이 낸 다음 태스크 후보 */
  function wtSug() {
    if (!S.main) return { list: [], skipped: 0, wait: false };
    var inNow = {}; wtNow().forEach(function (x) { if (x.task) inNow[x.task] = 1; });
    dayItems().forEach(function (x) { if (x.task) inNow[x.task] = 1; });   /* 오늘 미룸 · 끝냄으로 둔 일도 다시 권하지 않는다 */
    var wait = !S.pw;
    var resume = [];
    var rows = tasksAll().map(function (t) {
      var x = pwByName(t.key), m = x ? FR.made(x.origin ? [x.origin] : x.log) : null, pm = wtProjMis(t), n = typeof nextOf === "function" ? nextOf(t) : null;
      var f = wtStage(t);
      if (f) {
        var sameDay = dayItems().some(function (x) { return x.task === t.key && x.stageDone; });
        if (f.ready && (!inNow[t.key] || sameDay)) resume.push({ reopen: sameDay, key: t.key, title: wtDisp(t), proj: pm.proj, mission: pm.mis, need: f.action, basis: "resume", ref: f.why });
        return null;
      }
      return { key: t.key, title: wtDisp(t), proj: pm.proj, mission: pm.mis, st: stLive(t), made: m ? m.text : "", next: n && n.tx && !n.all ? noT(n.tx) : "", prio: prioOf(t) };
    });
    var R = WTAB.sugList(rows, inNow, function (nm) { var r = taskByName(nm); return !!r && stLive(r) === "done"; });
    var cand = (S.ops && S.ops.ok ? S.ops.items || [] : []).filter(function (o) { return o.kind === "project" && o.state === "review" && !o.missionArchived && o.context && (o.context.done || []).length; }).map(function (o) {
      var p = projOf(o.project || ""), cd = FR.cand(o.text, o.ask && o.ask.q);
      return { key: "ops:" + o.id, opsId: o.id, title: (cd && cd.name) || o.title || o.id, proj: p ? p.name : o.project || "", mission: o.mission || "", need: cd && cd.res ? cd.res : String(o.next || "").trim(), basis: "next", ref: String((o.context.done || [])[0] || "") };
    });
    R.list = resume.concat(R.list);
    var shown = new Set(R.list.map(function (x) { return tkey(x.title); }));
    cand = cand.filter(function (x) {
      var key = tkey(x.title);
      if (!key || shown.has(key) || inNow[key] || taskByName(key)) return false;
      shown.add(key); return true;
    });
    return { list: R.list.concat(cand), skipped: R.skipped, wait: wait };
  }
  function wtSugCount() { try { return S.main && S.pw ? wtSug().list.length : null; } catch (e) { return null; } }

  /* 조직·스킬 다듬기 — 그 일의 담당 기록(스킬 칸)이 있으면 켬 */
  function wtRef(key) {
    if (typeof dpCtx0 !== "function" || typeof DEPT === "undefined") return null;
    var c = dpCtx0(key); if (!c.wk) return null;
    var s = dpSel(c), K = s.team ? dpScopedKind(s) : TALKHUB.kindInfo(s.to || c.from), lk = DEPT.lock(c.lk);
    return { c: c, s: s, on: !!s.skill, skill: s.skill || (K.skills || [])[0] || (s.team ? "" : K.label), hard: lk.hard || lk.soft };
  }
  function wtRefBtn(key) {
    var R = wtRef(key); if (!R) return "";
    return '<button type="button" class="wt-ref' + (R.on ? " on" : "") + '" data-act="wtref" data-k="' + esc(key) + '" aria-pressed="' + R.on + '"' + (R.hard ? ' aria-disabled="true" title="' + esc(R.hard) + '"' : "") + '>' +
      '<span class="wt-sw" aria-hidden="true"></span>조직·스킬 다듬기 ' + (R.on ? "<b>켬</b> · " + esc(R.skill) : "끔") + "</button>";
  }
  function wtAddButton(x) {
    return x.opsId ? '<a class="btn wt-add" href="' + esc(opsHref(x.opsId)) + '">후속 제안 검토 →</a>'
      : '<button type="button" class="btn primary wt-add" data-act="wtadd" data-k="' + esc(x.key) + '"' + (S.db && !S.readOnly && S.dayReady ? "" : " disabled") + ">담고 T3 시작</button>";
  }
  function wtSugCard(x) {
    var t = x.opsId ? null : taskByKey(x.key);
    var need = x.need ? esc(clip(x.need, 120)) : esc(x.title);
    var why = x.basis === "resume" ? "다시 제안 · " + esc(x.ref) : x.basis === "ask" ? WTAB.LABEL.ask : (x.basis === "next" ? WTAB.LABEL.next : WTAB.LABEL.follow) + (x.ref ? " · " + esc(clip(noT(x.ref), 40)) : "");
    var add = x.reopen ? '<a class="btn primary" href="#work/tasks/' + esc(encodeURIComponent(x.key)) + '">이어서 보기</a>' : t && adBlock(t) ? dayTkBtn(t) : wtAddButton(x);
    return '<li class="wt-sug" data-k="' + esc(x.key) + '"><p class="wt-need"><b>' + need + "</b></p>" + (x.need ? '<p class="small wt-tt">' + esc(x.title) + "</p>" : "") +
      '<p class="small muted wt-where">' + wtWhere(x.proj, x.mission) + ' · <span class="wt-why">' + why + "</span></p>" +
      '<div class="wt-row">' + (t ? '<span class="small wt-team">🏢 ' + esc(wtTeam(t.key)) + "</span>" + wtRefBtn(t.key) : "") + add + "</div></li>";
  }
  function wtMsg() { var m = S.wtMsg; return m ? '<p class="small wt-msg' + (m.err ? " err" : "") + '" role="status">' + esc(m.t) + (m.undo && S.dayUndo === m.undo && S.day && m.day === S.day.updatedAt ? ' <button type="button" class="more" data-act="wtundo">되돌리기</button>' : "") + "</p>" : '<p class="small wt-msg" role="status" hidden></p>'; }
  function wtBriefs() {
    return '<nav class="wt-briefs" aria-label="아침 제안과 결산">' + BRIEF.SUBS.map(function (tab) {
      var to = BRIEF.hashFor(tab.id), item = BRIEF.preview(tab.id, S.reports, S.morning, TODAY, S.dayend);
      var date = item && /^\d{4}-\d\d-\d\d$/.test(item.date) ? md(item.date) : "";
      var morning = tab.id === "morning", daily = tab.id === "daily";
      var failed = S.repError || (morning && S.moError) || (daily && S.deReadError);
      var ready = S.repRead && (!morning || S.moRead) && (!daily || S.deLive);
      var line = item ? noT(item.line).replace(/\*\*|\x60/g, "").replace(/^\s*[-•]\s+/, "").trim()
        : failed ? "읽기 실패 · 동기화해 주세요" : !ready ? "자료 확인 중…" : morning ? "오늘 제안이 아직 없어요" : "표시할 결산이 없어요";
      if (item && tab.id === "morning" && item.date !== TODAY) line = "지난 제안 · " + line;
      if (item && item.cloud) line = "클라우드 · " + line;
      return '<a href="' + to + '" data-act="secsub" data-h="' + to + '"><span><b>' + esc(tab.full) + '</b> <span class="small muted">' + date + '</span></span>' +
        '<span class="small wt-brief-line">' + esc(clip(line, 100)) + '</span></a>';
    }).join("") + "</nav>";
  }
  function wtMore(v) {
    var L = v === "sug" ? [["#today/pick", "☀️ 아침 추천 전체 · 제안 담기"], ["#today/confirm", "✅ 확인 · 결산 대기"], ["#today/auto", "⏰ 훅·예약"]]
      : [["#today/day", "＋ 새 일 말하기 · 적기"], ["#work/talk", "💬 모든 업무 대화"], ["#today/run", "오늘 할 일 순서"], ["#today/ops", "🛰 맡긴 업무 · 자동 진행"], ["#today", "🏠 한눈에"]];
    return '<details class="wt-more"><summary>세부 ▾</summary><nav class="wt-morel" aria-label="세부 칸">' + L.map(function (x) { return '<a href="' + x[0] + '" data-act="secsub" data-h="' + x[0] + '">' + esc(x[1]) + "</a>"; }).join("") + "</nav></details>";
  }
  /* ③ 업무파악 · 모든 태스크 맨 위 — 열린 일을 누구 차례(dcTurn · home-decide.js 한 곳)로 「🙋 내가 할 일」 · 「🤖 AI 할 일」로 나누고 중요도 순(tSort).
     줄마다 다음 걸음 · 내가 직접 할 손(로그인 · 결제 · 밖 · 누르기 — WTAB.act) · 한 번에 담기(dayTkBtn — 같은 day 줄 · 같은 열쇠). 기다림 · 보류는 아래 목록에만 */
  function wtWho(list) {
    if (typeof dcTurn !== "function") return "";
    if (!S.opsRead || S.opsErr) return '<p role="status" class="small muted">' + (S.opsErr ? '담당 정보를 받지 못했어요.' : '담당 확인 중…') + '</p>';
    var by = { me: [], ai: [] };
    list.forEach(function (t) { var f = wtStage(t); if (f && !f.ready) return; var k = dcTurn(t); if (by[k]) by[k].push(t); });
    if (!by.me.length && !by.ai.length) return "";
    var row = function (t) {
      var nx = nextOf(t), tx = nx && nx.tx ? String(nx.tx) : "", a = WTAB.act(tx), p = prioOf(t);
      return '<li class="wt-wr">' + (p ? '<span class="pill wt-p">' + esc(p) + "</span>" : "") + '<span class="wt-wt"><a href="' + esc("#work/tasks/" + encodeURIComponent(t.key)) + '"><b>' + esc(wtDisp(t)) + "</b></a>" +
        (tx ? '<span class="small muted">' + (a ? '<span class="pill warn wt-act">' + a.label + "</span> " : "") + esc(clip(noT(tx), 90)) + "</span>" : "") + "</span>" + dayTkBtn(t, { pick: true }) + "</li>" + (dayTkMsg(t) ? '<li>' + dayTkMsg(t) + "</li>" : "");
    };
    var grp = function (k, title, open) {
      var L = by[k].slice().sort(tSort); if (!L.length) return "";
      return '<details class="wt-who"' + (open ? " open" : "") + '><summary><b>' + title + '</b> <span class="num">' + L.length + '</span></summary><ul class="wt-wl">' + L.map(row).join("") + "</ul></details>";   /* 담당 안에서 모두 — 옛 목록을 찾게 하지 않는다 */
    };
    return '<section class="card wt-whoc" aria-label="누구 차례">' + grp("me", "🙋 내가 할 일", true) + grp("ai", "🤖 AI 할 일", false) + "</section>";
  }
  function viewWorkTab(v) {
    var h = secBar(secCur()) + headView(v === "sug" ? "제안" : "업무진행", "", "", true) + statusNotice();
    if (!S.main) return h + emptyMain();
    pwLoad();
    return h + '<section class="wt wt-' + v + '" id="wt-' + v + '" role="tabpanel" aria-labelledby="sv-' + (v === "sug" ? "sug" : "go") + '">' + wtMsg() + (v === "sug" ? wtBriefs() + wtSay() + wtSugBody() : wtDecisions() + wtAutoBar() + wtNowBody() + wtFinished()) + wtMore(v) + "</section>";
  }
  /* 내가 말로 일을 내기 — 기존 「＋ 새 일 말하기 · 적기」(#today/day · 말로 추가 → 확인 뒤 오늘 할 일)로. 입력칸은 그 칸에서만 연다 */
  function wtSay() { return '<div class="wt-say"><a class="btn wt-sayb" href="#today/day" data-act="secsub" data-h="#today/day">＋ 새 일 말하기 · 적기</a><span class="small muted">확인 후에만 담겨요</span></div>'; }
  function wtSugBody() {
    var R = wtSug(), replies = wtReplies(R);
    return '<p class="small muted">담은 일마다 맥에서 T3 대화가 시작돼요. 시작 후에는 T3에서 멈춰 주세요. <a href="#work/now">업무진행에서 결과 보기 →</a></p>' + replies + wtOtherSuggestions(R);
  }
  function wtOtherSuggestions(R) {
    var waitNote = !S.dayReady ? '<p class="small muted" role="status">오늘 목록을 받은 뒤 담을 수 있어요.</p>' : "";
    if (R.wait && !R.list.length) return '<p class="muted wt-empty">태스크 기록을 읽는 중…</p>';
    if (!R.list.length) return '<p class="wt-empty">지금 담을 다른 제안이 없어요.' + (R.skipped ? ' <span class="small muted">다른 업무 ' + R.skipped + '개 · <a href="#work/tasks" data-act="secsub" data-h="#work/tasks">업무파악에서 직접 담기 →</a></span>' : "") + "</p>";
    return waitNote + '<ul class="wt-list">' + R.list.map(wtSugCard).join("") + "</ul>" + (R.skipped ? '<p class="small muted wt-skip">다른 업무 ' + R.skipped + '개 · <a href="#work/tasks" data-act="secsub" data-h="#work/tasks">업무파악에서 직접 담기 →</a></p>' : "");
  }

  /* ---------- 업무진행 한 줄 ---------- */
  function wtMemo(t) {
    var docs = Object.keys(S.tw || {}).map(function (id) { return S.tw[id]; }).filter(function (d) { return d && d.kind !== "settle" && d.kind !== "tidy" && tkey(d.task) === t.key && (d.log || []).length; });
    if (!docs.length) return "";
    var wait = docs.filter(function (d) { return WTAB.memoState(d) === "wait"; }).length, unk = docs.filter(function (d) { return WTAB.memoState(d) === "unknown"; }).length;
    return '<p class="small wt-memo">내가 남긴 말 ' + docs.length + "건 · " + (wait ? '<b class="warn">' + WTAB.MEMO.wait + " " + wait + "</b>" : unk ? WTAB.MEMO.unknown : WTAB.MEMO.in) + "</p>";
  }
  function wtWay(t, box) {
    var r = typeof thRowOf === "function" ? thRowOf(t.key) : null; if (!r || typeof twTask !== "function") return "";
    var X = twTask(r), sel = S.thWay[r.wk] || X.P.id, W = X.L.filter(function (w) { return w.id === sel; })[0] || X.L[0];
    /* Brainy 대화 칸(box)은 늘 장착 — 다른 길을 골랐으면 hidden(화면 · 읽기 프로그램 모두 빠짐)으로 두어 대화 읽기 · 승인 잠금은 그대로. 담당 · 목표의 카드로 갈 때만 wtRevealChat 이 연다 */
    var show = W.id === "brainy" || S.wtChatShow === r.wk;
    var chat = box ? '<div class="wt-ttwrap" data-wk="' + esc(r.wk) + '"' + (show ? "" : " hidden") + ">" + box + "</div>" : "";
    var go = "";
    if (W.st === "off" || W.st === "wait") go = '<p class="small muted">' + esc(W.where) + '</p>';
    else if (W.id === "slack" && X.sl) {
      go = thSlackBtn(X.sl.href, thSlackLabel(X.sl, X.K) + " 열기", X.sl.note, "primary", X.sl.level, true);
    } else if (W.id === "t3" && X.res) {
      go = X.res.href ? '<a class="btn primary" data-t3resume href="' + esc(X.res.href) + '">원래 T3 대화 열기</a>' : '<p class="small">' + esc(W.where) + '</p>';
    } else if (W.id === "t3") {
      go = S.t3Open === t.key ? t3Panel(t3ItTask(t)) : '<button type="button" class="btn primary" data-act="t3open" data-k="' + esc(t.key) + '">T3 초안 확인</button>';
    } else if (W.id === "duet" && X.rm) {
      go = '<div class="row">' + twTaskDuetActions(r, X) + '</div><p id="th-way-msg" class="small muted" role="status">보내기는 듀엣에서 직접 하세요.</p>';
    } else if (W.id === "brainy" && !box) {
      go = '<a class="btn" href="' + esc(thIdHref(r.wk)) + '">이 일의 대화방 열기</a>';
    }
    return '<div class="wt-way"><div class="row"><p class="wt-h">대화 방법</p>' + specialistFor(r, t) + '</div><div class="wt-ways" role="radiogroup" aria-label="대화 방법 — 고르기만, 보내지 않아요">' + X.L.map(function (w) {
      var on = w.id === W.id, hint = w.st === "alt" ? ({ brainy: "새 대화", t3: "초안 확인", slack: "방 열기", duet: "방 선택" })[w.id]
        : w.st === "linked" ? ({ brainy: "이어서", t3: "이어서", slack: "원글", duet: "연결된 방" })[w.id] : w.stLabel;
      return '<button type="button" role="radio" class="wt-wy' + (on ? " on" : "") + '" aria-checked="' + on + '" data-act="wtway" data-wk="' + esc(r.wk) + '" data-v="' + w.id + '"' + (w.st === "off" ? ' aria-disabled="true"' : "") + ">" + esc(w.icon + " " + w.label) + '<span class="wt-wys">' + esc(hint) + "</span></button>";
    }).join("") + "</div>" + go + chat + "</div>";
  }
  /* 담당 · 목표 안 카드(data-dept=card)로 갈 때 — 숨겨 둔 Brainy 대화 칸을 보이게 하고 그 칸을 돌려준다(없으면 null). 고른 길(S.thWay)은 안 바꾸고,
     다른 길을 다시 고르면(wtway) 다시 숨는다. home-department.js 의 카드 이동이 이동 전에 부른다: if (typeof wtRevealChat === "function") wtRevealChat(태스크 이름) */
  function wtRevealChat(name) {
    var r = typeof thRowOf === "function" ? thRowOf(name) : null; if (!r || !r.wk) return null;
    S.wtChatShow = r.wk;
    var el = document.querySelector('.wt-ttwrap[data-wk="' + (window.CSS && CSS.escape ? CSS.escape(r.wk) : r.wk) + '"]'); if (el) el.hidden = false;
    return el;
  }
  window.wtRevealChat = wtRevealChat;
  /* 🛰 자동 진행 — 이 일에 걸린 맥 업무 판 항목마다 기존 스위치(opsItemSw · pauseOne/resumeOne — 같은 확인 opsCan · 같은 ops.cmd 저장). 판에 없는 일은 대상이 아니라고만 */
  function wtOpsMsg(k) { var m = S.opsMsg && S.opsMsg[k]; return m && m.t ? '<p class="small wt-msg' + (m.err ? " err" : "") + '" role="status">' + esc(m.t) + "</p>" : ""; }
  function wtAuto(t) {
    var h = '<div class="wt-auto"><p class="wt-h">🛰 자동 진행</p>';
    if (!S.ops || !S.ops.ok) return h + '<p class="small muted">' + esc((typeof dcOpsWait === "function" && dcOpsWait()) || "맥 업무 판이 아직 없어요") + "</p></div>";
    var L = typeof dcItemsOf === "function" ? dcItemsOf(t) : [];
    if (!L.length) return h + '<p class="small muted">이 일은 맥 업무 판에 맡긴 항목이 없어 자동 진행 대상이 아니에요.</p></div>';
    var can = opsCanWrite();
    return h + '<ul class="wt-al">' + L.map(function (x) {
      var st = (OPS.STATES && OPS.STATES[x.state]) || null, au = OPS.autoOf(x, S.ops);
      return '<li class="wt-ai"><span class="small"><b>' + esc(clip(x.title || "", 60)) + "</b> · " + esc(st ? st.label : x.state) + ' · <a href="' + esc(opsHref(x.id)) + '">자세히 →</a></span>' + opsItemSw(x, can, S.opsBusy[x.id]) +
        (!au.on && x.state !== "accepted" ? '<span class="small muted">⏸ 빠짐 — ' + esc(au.why.join(" · ")) + "</span>" : "") + wtOpsMsg(x.id) + "</li>";
    }).join("") + "</ul></div>";
  }
  /* 업무진행 맨 위 — 자동 진행 전체 켜기 · 끄기 · 일시정지(home-ops-view.js 단추 그대로 · 같은 안전 확인) */
  function wtAutoBar() {
    var A = typeof hfAuto === "function" ? hfAuto() : null;
    if (!A) return '<p class="small muted wt-ab">🛰 자동 진행 — ' + esc((typeof dcOpsWait === "function" && dcOpsWait()) || "맥 업무 판이 아직 없어요") + "</p>";
    var can = opsCanWrite();
    return '<div class="wt-ab" role="group" aria-label="자동 진행 전체"><p class="small"><b>' + esc(A.label) + '</b> · 자료 준비용 설정이에요. T3 대화는 별도로 시작하고 중지는 T3에서 해요.</p><div class="wt-abb">' +
      (S.ops.paused ? opsPauseBtn(S.ops, can) : opsDelegateBtn(S.ops, can) + opsPauseBtn(S.ops, can)) + "</div>" + wtOpsMsg("*") + "</div>";
  }
  function wtNowBody_(x) {
    var t = x.task ? taskByKey(x.task) : null;
    if (!t) return '<p class="small muted">태스크와 이어지지 않은 오늘 할 일이에요.' + (x.proj ? " (" + wtWhere(x.proj, x.mission) + ")" : "") + ' <a href="#today/run" data-act="secsub" data-h="#today/run">오늘 할 일에서 보기 →</a></p>';
    var pm = wtProjMis(t), f = frTask(t.key, pm.proj, pm.mis), cc = critCount(t), last = pwLast(t), ids = typeof learnTaskIds === "function" ? learnTaskIds(t) : [];
    var box = typeof ttBox === "function" ? ttBox(t.key, "wn", true) : "", dp = typeof dpBar === "function" ? dpBar(t.key) : "", way = wtWay(t, box);
    /* 위 한 곳 — 담당 · 목표(dpBar) › 대화 방법 하나(고른 길만 · Brainy 면 그 아래 대화 칸 · 결재 카드). 아래 되풀이 없음 */
    return dp + (way || box || '<p class="small muted">이 일의 대화 방을 아직 못 찾았어요 — <a href="' + esc(thIdHref((thRowOf(t.key) || {}).wk || "")) + '">대화방에서 보기</a></p>') +
      '<dl class="hf-dl fr-dl wt-ctx">' + hfRow("끝나면", f.res) + hfRow("어디서 왔나", f.from) + "</dl>" +
      '<div class="wt-prog"><p class="wt-h">진행 · 결과</p><p class="small">' + (cc.N ? "완료 기준 " + cc.n + "/" + cc.N + (cc.pend ? " · 반영 대기" : "") : "완료 기준 없음") + (last ? " · 마지막 기록 " + esc(md(last.d)) + " " + esc(clip(last.tx || "", 70)) : "") + "</p>" + wtMemo(t) + "</div>" +
      ('<details class="wt-learn"><summary class="wt-h">추천 단어 · 학습장</summary>' + learnBlock(ids, t.key) + "</details>") +
      (x.inDay ? wtAuto(t) : "");
  }
  function wtMaterials(t, v) {
    var links = v.files.map(function (f) {
      var label = typeof f.look === "string" && f.look.trim() ? f.look : f.file;
      return '<a class="btn" href="#work/pw/result/' + v.run + '/' + f.id + '">' + esc(clip(label, 52)) + ' 보기</a>';
    });
    var r = thRowOf(t.key), rev = r && r.wk === v.wk && r.review;
    if (rev && rev.href && (r.course || /#book\/[A-Za-z]{1,3}\d{1,3}\/review$/.test(rev.href) ||
        /#w\/[^/]+\/[^/]+$/.test(rev.href) || rev.href === shootOf(t))) {
      var go = specialistLink(rev.href, rev.label);
      if (go) links.push(go);
    }
    if (!links.length) links.push('<a class="btn" href="' + esc(pwHref(t)) + '">작업실에서 확인</a>');
    return '<div class="wt-materials">' + links.join("") + '</div>';
  }
  function wtDecisions() {
    if (!S.pw) return "";
    var rows = [], count = 0;
    wtOutstanding().forEach(function (t) {
      var p = pwOf(t), link = p && p.t3;
      if (!link || p.archived || !Array.isArray(link.decide) || !link.decide.length || /^(done|hold)$/.test(stLive(t))) return;
      var v = T3R.picked(link, { wk: TALKHUB.handKey({ title: t.key, proj: t.proj || "" }), touch: t3Touch() });
      if (!v || !v.questions.length) return;
      count += v.questions.length;
      var questions = v.questions.map(function (d) {
        return '<p><strong>' + esc(d.q) + '</strong>' + (typeof d.why === "string" && d.why ? '<span class="small muted">' + esc(d.why) + '</span>' : "") + '</p>';
      }).join("");
      rows.push('<li><div class="small muted">' + esc([t.proj, wtDisp(t)].filter(Boolean).join(" › ")) + '</div>' +
        questions + wtMaterials(t, v) + (v.href ? '<a class="btn primary" data-t3resume href="' + esc(v.href) + '">T3에서 답하기 ↗</a>' :
          '<span class="small muted">맥 T3에서 이 일의 대화를 열어 답해 주세요.</span>') + '</li>');
    });
    return rows.length ? '<section class="wt-decisions" aria-labelledby="wt-d-title"><h2 id="wt-d-title">내가 정할 것 <span class="num">' + count +
      '</span></h2><p class="small muted">담은 제안의 T3 대화에서 선택이 필요한 질문만 모았어요.</p><ul>' + rows.join("") + '</ul></section>' : "";
  }
  function wtPicked(x, t) {
    if (!t) return "";
    var row = x.inDay && dayItems().find(function (d) { return d.id === x.dayId; });
    var wanted = row && row.pickDay === TODAY && row.pickWk;
    var task = pwOf(t) || {}, link = task.t3;
    var wk = TALKHUB.handKey({ title: t.key, proj: t.proj || "" });
    var v = link && link.pick && T3R.view(link, { wk: wk, touch: t3Touch() });
    if (wanted && link && link.wk === wk && link.pick === TODAY && link.st === "unconfirmed")
      return '<div class="wt-pick small">T3 시작 미확인 · 중복 전송을 막기 위해 멈췄어요. 맥 T3에서 확인해 주세요.</div>';
    if (!v || (wanted && link.pick !== TODAY && v.st !== "run")) {
      if (!wanted) return "";
      var why = wanted !== wk ? "소속이 바뀌어 대기 중" : S.ops && S.ops.paused ? "전체 일시정지" : "맥에서 시작 대기";
      return '<div class="wt-pick small muted">T3 · ' + why + ' <a href="#today/run">오늘 목록 보기</a></div>';
    }
    var label = { run: Date.now() - Date.parse(v.at) > 1800000 ? "최근 상태 확인 필요" : link.waiting ? "답변 대기" : "실행 중", end: "결과 도착", stop: "중단됨" }[v.st] || "상태 미확인";
    var ready = T3R.picked(link, { wk: wk });
    var prefix = "홈에서 담은 제안 · " + wk + " → 답: ";
    var log = (task.log || []).slice().reverse().find(function (s) { return s.indexOf(prefix) >= 0 && s.indexOf("[" + link.pick + "]") === 0; });
    var summary = v.st === "end" && log ? log.slice(log.indexOf(prefix) + prefix.length) : "";
    return '<div class="wt-pick"><div class="wt-row"><span class="small"><b>T3 · ' + label + '</b> <span class="muted">맥 확인 ' + esc(kstText(v.at)) + '</span></span>' +
      (v.href ? '<a class="btn wt-add" data-t3resume href="' + esc(v.href) + '">T3 대화 열기 ↗</a>' : '<span class="small muted">맥 T3에서 열기</span>') + '</div>' +
      (summary ? '<p class="small">' + esc(summary) + '</p>' : "") +
      (ready && link.skillOffered === true ?
        '<p class="small"><strong>스킬 제안이 있어요.</strong> 원래 T3 대화에서 여러 번호를 고르거나 0으로 마감할 수 있어요.</p>' : "") +
      (ready ? wtMaterials(t, ready) : "") + '</div>';
  }
  function wtNowRow(x) {
    var t = x.task ? taskByKey(x.task) : null, on = S.wtOpen === x.k, nx = t && typeof nextOf === "function" ? nextOf(t) : null;
    var desc = x.part || (nx && nx.tx && !nx.all ? noT(nx.tx) : "") || "";
    var st = x.state === "doing" ? '<span class="pill wt-st doing">진행</span>' : '<span class="pill wt-st">담음</span>';
    return '<li class="wt-it' + (on ? " open" : "") + '"><button type="button" class="wt-ih" data-act="wtopen" data-k="' + esc(x.k) + '" aria-expanded="' + on + '"><span class="wt-it-t"><b>' + esc(x.title) + "</b>" + (desc ? '<span class="small muted wt-desc">' + esc(clip(desc, 90)) + "</span>" : "") + (t && typeof tkCount === "function" ? tkCount(stLive(t), critCount(t)) : "") + "</span>" + st + '<span class="fx" aria-hidden="true">' + (on ? "▴" : "▾") + "</span></button>" +
      wtPicked(x, t) +
      (x.inDay === false && t ? '<div class="wt-nd"><span class="small muted">담으면 별도 대화에서 시작해요</span>' + dayTkBtn(t, { pick: true }) + "</div>" + dayTkMsg(t) : "") +
      (on ? '<div class="wt-ib">' + wtNowBody_(x) + "</div>" : "") + "</li>";
  }
  function wtNowBody() {
    var L = wtNow();
    if (!L.length && wtOutstanding().length) return "";
    if (!L.length) return '<p class="wt-empty">담은 일도 진행 중인 일도 없어요 — <a href="#work/sug" data-act="secsub" data-h="#work/sug">제안에서 담기 →</a></p>';
    return WTAB.group(L).map(function (g) {
      return '<section class="wt-g"><h3 class="wt-gh">' + wtWhere(g.proj, g.mission) + ' <span class="small muted num">업무 ' + g.items.length + "</span></h3><ul class=\"wt-list\">" + g.items.map(wtNowRow).join("") + "</ul></section>";
    }).join("");
  }

  /* ---------- 누름 ---------- */
  function wtAct(act, t) {
    if (act === "wtundo") {
      var msg = S.wtMsg;
      S.wtMsg = null;
      if (msg && msg.undo && msg.undo === S.dayUndo && S.day && msg.day === S.day.updatedAt) dayAct("dayundo", t);
      else render();
      return true;
    }
    if (!/^wt(add|ref|open|way|room)$/.test(act || "")) return false;
    var k = t.getAttribute("data-k") || "";
    if (act === "wtopen") { S.wtOpen = S.wtOpen === k ? "" : k; S.ttKey = null; render(); return true; }
    if (act === "wtway") { if (t.getAttribute("aria-disabled") === "true") return true; var wk = t.getAttribute("data-wk"), v = t.getAttribute("data-v"); S.thWay[wk] = v; toWaySave(wk, v); S.wtChatShow = "";   /* 다시 고르면 카드 이동으로 연 대화 칸도 고른 길대로 */ render(); return true; }
    if (act === "wtref") {
      var R = wtRef(k); if (!R) return true;
      if (R.hard) { S.wtMsg = { t: R.hard, err: true }; render(); return true; }
      if (!R.skill) { S.wtMsg = { t: "이 조직에서 확인한 스킬이 없어요. 조직도에서 소속과 스킬을 확인하세요.", err: true }; render(); return true; }
      dpSave(R.c, R.on ? Object.assign({}, R.s, { skill: "", mode: "" }) : Object.assign({}, R.s, { skill: R.skill, mode: R.s.mode || "repeat" }), true);
      S.wtMsg = { t: R.on ? "조직·스킬 다듬기를 껐어요" : "조직·스킬 다듬기 켬 — " + R.skill + " (이 기기의 담당 기록 · 다음 대화 요청에 같이 가요)" }; render(); return true;
    }
    if (act === "wtadd") {
      var tk = taskByKey(k); if (!tk) { S.wtMsg = { t: "그 일을 목록에서 찾지 못했어요 — 새로 고친 뒤 다시 눌러 주세요", err: true }; render(); return true; }
      var stage = wtStage(tk);
      if ((stage && !stage.ready) || stLive(tk) === "done" || stLive(tk) === "hold" || ymd(new Date()) !== TODAY) {
        S.wtMsg = { t: "날짜나 업무 상태가 바뀌어 담지 않았어요. 새로고침해 주세요.", err: true }; render(); return true;
      }
      var nm = wtDisp(tk), saved, undo, saving = { t: "담는 중…" };
      S.wtMsg = saving;
      var queued = dayWrite(function (next) {
        if (next.items.some(function (x) { return x.task === tk.key; })) {
          S.wtMsg = { t: "이미 오늘 목록에 있는 일이에요." }; return false;
        }
        next.items.push(dayActStamp(dayNew({ text: nm }, tk, "제안"), dayTaskAct(tk)));
      }, { undo: true,
        ok: function () { if (S.wtMsg === saving) S.wtMsg = { t: "업무진행에 담았어요 · 맥에서 T3 시작 대기 · " + nm, undo: undo, day: saved }; },
        fail: function () { if (S.wtMsg === saving) S.wtMsg = S.dayMsg; }
      });
      if (queued) { saved = S.day.updatedAt; undo = S.dayUndo; }
      else if (S.wtMsg === saving) S.wtMsg = S.dayMsg;
      render(); return true;
    }
    return false;
  }
