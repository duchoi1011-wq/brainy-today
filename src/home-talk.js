  /* ---------- 💬 태스크 세부 안에서 실습 앱처럼 대화 (2026-12-28 동욱 「대화창은 그 태스크 세부 사항안에서 실습앱처럼 대화하게 바꿔줘」
     · 「자세한 사항은 해당 앱화면을 새탭에서 열기가 됐으면 좋겠어. 전체적으로 파악하는거지」).
     · 실습 앱 · 작업실과 같은 칸(work-talk.js WT — 대화 + 진행 · 결과)을 태스크 세부, 정할 것 카드, 맡긴 업무 자세히 안에 놓는다.
     · 대화는 새로 만들지 않는다 — 작업실 그 태스크 방(pw.talk/<key>), 광고 실습 과와 이어진 일은 그 과(ad.talk/<과>)와 같은 문서. 어디서 이어도 한 대화(규칙 글 · 승인 카드는 TTR 한 곳).
       2026-12-27에 카드 안 대화를 뺀 까닭은 「들어가는 길마다 진행이 다르다」였다. 그래서 이번엔 어느 길이든 같은 칸 · 같은 단추 · 같은 진행 칸이다.
     · 칸 요소는 하나라 한 번에 한 곳만 펼친다. 쓰던 글은 다시 그려도 · 접었다 펴도 남는다.
     · 방이 없는 것(대본 · 강의 · 프로젝트 후보)은 예전 Brainy 대화창(#sheet)을 그 카드 안 자리로 옮겨 띄운다(같은 대화 · 같은 저장).
     · 대화만으로 확정되지 않는다 — 확정은 「지금 정할 것」의 확정 단추, 밖으로 나가는 일은 승인 카드. ---------- */
  S.ttKey = null; S.ttSheet = ""; S.ttWork = {};   /* ttKey: null 처음(연 태스크의 것을 펼침) · "" 접음 · "<자리>|<이름>" */
  var TT = { set: false, db: null, sm: undefined, un: null, path: "" };
  function ttAttr() { return tabsOk() ? ' target="_blank" rel="noopener"' : ""; }
  /* 앱 화면 새 탭에서 — 그 일을 하는 앱 전체 화면(광고 실습 · 관제 …)과 작업실(대화 · 진행 · 노트) */
  function ttOpen(href, label, cls) { return '<a class="btn ' + (cls || "") + '" href="' + esc(href) + '"' + ttAttr() + ">" + esc(label) + " " + (tabsOk() ? "새 탭에서 열기" : "열기") + " ↗</a>"; }
  function taskAppButton(t, ta) {
    return ta && ta.app && ta.app.key !== "pw" && !appWait(t) && !roomGone(ta, t) && !roomDup(ta, t)
      ? specialistLink(appHref(ta.app, t), appLabel(ta.app, t)) : "";
  }
  function ttApps(t, cls) {
    var room = roomOf(t), ta = taskApp(t), other = taskAppButton(t, ta);
    return other + (room ? ttOpen(room, "작업실 전체 화면", (other ? "quiet " : (cls || "") + " ") + "tk-chatb") : "");
  }
  function ttTask(name) { return taskByKey(name) || { key: tkey(name), title: name }; }
  /* 대화 칸 자리 — auto 면 처음부터 펼친다(태스크를 직접 연 자리) */
  function ttBox(name, pl, auto) {
    var p = name && window.TTR && typeof WT !== "undefined" ? pwByName(name) : null; if (!p || !p.key) return "";
    var a = TTR.adId(p.ad), k = pl + "|" + tkey(name);
    return '<section class="tt" data-tt="' + esc(k) + '" data-ttn="' + esc(name) + '"' + (auto ? " data-auto" : "") + ' aria-label="이 일 대화"><button type="button" class="tt-h" data-act="ttopen" data-k="' + esc(k) + '" aria-expanded="false">' + (pl === "wn" ? "<b>✦ Brainy 대화</b>" : "<b>💬 여기서 대화하며 진행</b>" + '<span class="small muted">' + esc(a ? "광고 실습 " + a + "과 같은 대화" : "작업실과 같은 대화") + "</span>") + '<span class="fx">펼치기 ▾</span></button>' + (pl !== "th" && pl !== "wn" ? ttDest(name, a) : "") + (pl !== "wn" && typeof dpBar === "function" ? dpBar(name) : "") + (pl !== "th" && pl !== "wn" && typeof thSlackHtml === "function" ? thSlackHtml(name) : "") + '<div class="tt-b"></div></section>';
    /* wn(업무진행 펼친 칸) — 대화 고르기(Brainy · Slack · T3 · 듀엣)는 위 한 곳(home-worktabs.js wtWay)에만. 이 칸은 Brainy 를 골랐을 때만 그 아래 놓이고,
       「→ 이 칸의 대화」 · Slack 링크 줄 · 머리 설명은 되풀이하지 않는다. 담당 · 목표 바꾸기(dpBar)는 고르기 위에 한 번 (2026-12-30 동욱 「하나만 있으면 되는데 여러개있네」) */   /* 다른 길(태스크 세부 · 결재 카드 …)에도 이 일의 Slack 링크 · 번호 복사(home-talkhub.js — 업무 대화 방은 자기 단추를 씀) */
  }
  /* 🧭 이 칸이 여는 대화 — 「프로젝트 › 전문방 › 실제 대화」 글 한 줄(home-talkhub.js thDestHtml). 업무 대화 줄로 정해지지 않으면 대화 이름만(짐작 없음) */
  function ttDest(name, a) {
    var r = typeof thDestOfName === "function" ? thDestOfName(name) : null;
    if (r && typeof thDestHtml === "function") return thDestHtml(r, { tag: "p", lb: "→ 이 칸의 대화", cls: "tt-dest" });
    return '<p class="th-dest tt-dest th-dest-' + (a ? "ad" : "pw") + '"><span class="th-dlb">→ 이 칸의 대화</span> <b class="th-dc">' + (a ? "🎓 광고 실습 " + esc(a) + " 대화" : "💬 작업실 개별 대화") + "</b></p>";
  }
  /* 📒 노트 · 🧠 단어장 후보 — AI 는 뽑기만 하고, 넣는 것은 공통 창(learn-note.js)에서 동욱이 고르고 누른 것만(2026-12-28 「저절로 넣지는 마」) */
  var TT_KEEP = { chip: "📒 노트·단어장 후보", say: "지금까지 나눈 말에서 내가 배워 둘 것만 골라 줘. 파일이나 노트에는 쓰지 말고 후보만, 아래 모양 그대로.\n[학습 노트 후보]\n- 한 줄에 하나씩, 3개까지\n[단어장 후보]\n- 말: 쉬운 뜻 (5개까지)\n남길 것이 없으면 「없음」이라고만 적어 줘." };
  function keepOf(tx) {
    var at = "", out = { flow: [], terms: [] };
    String(tx || "").replace(/```[\s\S]*?(```|$)/g, "").split("\n").forEach(function (l) {
      var x = l.replace(/[*`#]/g, "").trim(); if (!x) return;
      if (/^\[?학습 노트 후보\]?\s*:?$/.test(x)) { at = "n"; return; } if (/^\[?단어장 후보\]?\s*:?$/.test(x)) { at = "v"; return; }
      var m = /^(?:[-•]|\d+[.)])\s+(.+)$/.exec(x); if (!m) { at = ""; return; } if (!at || /^없음/.test(m[1])) return;
      if (at === "n") { out.flow.push(m[1]); return; }
      var k = /^(.{1,40}?)\s*[:：]\s*(.+)$/.exec(m[1]); if (k) out.terms.push({ t: k[1], d: k[2] });
    });
    return out;
  }
  function keepBtns(title, src) {
    if (typeof LN === "undefined" || WT.busy()) return "";
    var a = (WT.turns() || []).filter(function (y) { return y.role === "assistant" && y.content && !y.wait && !y.err; }).pop(), k = keepOf(a && a.content); if (!k.flow.length && !k.terms.length) return "";
    return '<div class="tt-hand">' + (k.flow.length ? LN.btn({ t: clip(title, 60), flow: k.flow, src: src }, "📒 골라서 학습 노트에 · " + k.flow.length + "개") : "") + (k.terms.length ? LN.vbtn({ t: clip(title, 60), terms: k.terms, src: src }, "🧠 골라서 단어장에 · " + k.terms.length + "개") : "") + '<span class="small muted">아직 안 넣었어요. 창에서 고르고 눌러야 들어가요.</span></div>';
  }
  function ttSkillDraft(name, wait) {
    var turns = WT.turns(), state = WT.state({ turns: turns }, wait);
    if ((state.k !== "done" && state.k !== "mine") || state.ap || (state.r && (state.r.quiz || (state.r.fix && !state.r.fix.solved) || (state.r.ways || []).length)) || TTR.dangling(state.ai.content)) return "";
    var sel = name && dpSel(dpCtx0(name));
    return HOME_SKILL.action(turns, WT.busy(), sel && sel.mode === "once", state.k === "mine" || WT.choices(state.ai.content).length);
  }
  function ttCfg(name) {
    var p0 = pwByName(name), a = TTR.adId(p0.ad), P = function () { return pwByName(name) || p0; };
    var past = function () { return window.BR_ROOM ? BR_ROOM.past(name) : []; };
    var end = function () { return stLive(ttTask(name)) === "done"; };
    var say = function () {
      var x = (WT.turns() || []).filter(function (y) { return y.role === "assistant" && y.content && !y.wait && !y.err; }).pop(); if (!x) return "";
      var r = WT.report(x.content); return String(r.say || (r.r && r.r.say) || "").trim();
    };
    return Object.assign({}, a ? practiceTalk : { history: TTR.history }, { done: hprAfter,   /* 광고 실습 과는 그 앱과 같은 질문 카드 · 복습 채점 · 작업실 일은 앞 답의 다음 · 물은 것 · 보기를 같이 다시 준다(TTR.history) */
      cls: "tt-wt", title: p0.name, who: function () { return "Brainy"; }, sideName: "진행 · 결과",
      folder: (a ? TTR.adPath(a, p0.name) : TTR.pwPath(p0.name)) + "/", reportHint: "태스크를 끝내면 여기 생겨요",
      rules: function () {
        var t = P(), where = "Brainy 홈의 태스크 「" + t.name + "」 세부 안 대화 칸(" + (a ? "광고 실습 " + a + " 과" : "프로젝트 작업실의 그 태스크 방") + "과 같은 대화)";
        var tn = WT.turns(), wf = a ? hprWait : TTR.wait;   /* 이어 가기 — 바로 앞 답에 열린 질문 · 승인이 있었나 (TTR.openLines) */
        return (a ? TTR.ad({ id: a, name: t.name, crit: t.crit, where: where, media: ER.mediaNote(this.made()), rule: ER.RULE, turns: tn, wait: wf }) : TTR.pw(t, { where: where, turns: tn, wait: wf })).concat([HPR.STOP, TTR.homeLines(typeof dpCtx === "function" ? dpCtx(name, window.BR_ROOM ? BR_ROOM.ctx(name) : "") : window.BR_ROOM ? BR_ROOM.ctx(name) : "", past()), typeof dpRules === "function" ? dpRules(name) : ""]).filter(Boolean).join("\n");   /* 🎯 담당 · 개선 목표 전환(home-department.js) — 고른 담당 맥락으로 바꿔 끼우고 전환 규칙을 붙인다 */
      },
      deco: function (tx, last) { return a ? hprDeco(tx, last, TTR.BTN.ad, this.made()) : TTR.approve(tx, last, TTR.BTN.pw); }, wait: a ? hprWait : TTR.wait,
      head: function () { return '<b class="wt-t">Brainy와 같이 하기</b><span class="small muted tt-hw"> · ' + esc(a ? "🎓 광고 실습 " + a + " 대화" : "💬 「" + clip(p0.name, 40) + "」 전용 대화") + "</span>"; },   /* 들어간 뒤에도 어느 대화인지 — 이 칸이 실제로 쓰는 문서 기준(TTR.doc) */
      prog: function () {
        var t = ttTask(name), C = t.id ? critLive(t) : [], cc = t.id ? critCount(t) : { n: 0, N: 0 };
        return "<h3>완료 기준 " + (cc.N ? cc.n + "/" + cc.N : "") + "</h3>" + (C.length ? critUl(t, C, C) : '<p class="small muted">아직 적힌 완료 기준이 없어요.</p>');
      },
      made: function () { var w = S.ttWork[a ? "ad.data/media" : "pw.data/media"] || {}; return w[a || WT.dirName(P().name)] || []; },
      before: function () {
        var L = past(); if (!L.length) return "";
        return '<details class="tt-past"' + (WT.turns().length ? "" : " open") + "><summary>앞서 홈 대화창에서 나눈 말 · " + L.length + "마디</summary>" + L.map(function (u) { return '<p class="small"><b>' + (u.role === "user" ? "나" : "✦") + "</b> " + esc(WT.report(u.content).say.slice(0, 600)) + "</p>"; }).join("") + "</details>";
      },
      extra: function () { return (a ? "" : TTR.endNote(WT.turns())) + ttSkillDraft(name, this.wait) + keepBtns(p0.name, "Brainy 홈 태스크 대화") + (!WT.busy() && window.BR_ROOM && BR_ROOM.canHand(name) && say() ? '<div class="tt-hand"><button type="button" class="btn" data-act="tthand" data-k="' + esc(name) + '">📤 이 답을 「하고 싶은 말」 칸에 넣기</button><span class="small muted">넣기만 해요. 보내기와 확정은 따로 눌러요.</span></div>' : ""); },
      chips: function () {
        var where = ["지금 어디까지?", "이 태스크 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", true]; var kp = [TT_KEEP.chip, TT_KEEP.say, "", true]; if (end()) return [where, kp];
        return [["▶ 진행", TTR.sayRun(P()), "", true], ["다음 단계", "다음 단계 해 줘.", "", true], where,
          ["30분 한 걸음", "이 태스크에서 오늘 30분 안에 끝낼 한 걸음을 하나만 골라 줘 — 왜 그것인지 한 줄.", "", true],
          ["막힌 곳 같이 보기", "이 태스크가 왜 멈춰 있는지 노트·로그를 보고 막힌 지점을 짚어 줘. 고칠 길 2개를 골라 볼 수 있게.", "", true], kp];
      },
      hello: "<p><b>이 일을 여기서 같이 해요.</b></p><p>「▶ 진행」을 누르거나 말로 맡기면 돼요. 만든 것은 답 아래와 「진행 · 결과」에 떠요.</p>",
      foot: "대화만으로 확정되지 않아요 · 밖으로 나가는 일은 승인을 눌러야 해요."
    });
  }
  /* 🗑 태스크 정리(task-tidy.js) — 홈이 주는 것: 쓰기 · 이름 찾기 · 합칠 후보(같은 프로젝트 먼저) · 다시 그리기.
     상태는 작업실 사본(노트에서 올린 값)을 보낸다 — 맥이 지금 노트와 다르면 멈추고 까닭을 보인다 */
  S.tidyGone = "";
  function tidySync() {   /* 지운 이름 묶음이 바뀔 때만 태스크 목록(tasksAll)을 다시 셈하게 */
    S.tidyGone = Object.keys(S.tw || {}).filter(function (k) { var d = S.tw[k]; return d && d.kind === "tidy" && TIDY.gone(d.task, "", false); }).map(function (k) { return k + S.tw[k].updatedAt; }).sort().join(",");
    pwTidy();
  }
  TIDY.setup({
    from: "Brainy 홈", can: function () { return !!(S.db && !S.readOnly); },
    write: function (id, doc) { return S.db.collection("taskwork").doc(id).set(doc); },
    find: function (n) { var x = pwByName(n); return x && !x.archived ? { name: x.name, status: x.status || "", ad: x.ad } : null; },
    names: function (n) {
      var me = pwByName(n), P = me && me.project;
      return Object.keys((S.pw && S.pw.by) || {}).map(function (k) { return S.pw.by[k]; }).filter(function (x) { return x !== me && !x.archived && x.status !== "완료"; })
        .sort(function (a, b) { return (b.project === P) - (a.project === P) || a.name.localeCompare(b.name, "ko"); }).map(function (x) { return x.name; });
    },
    paint: function () { render(); if (typeof WT !== "undefined" && WT.cur()) WT.paint(); },
    refresh: function () { setTimeout(function () { pwLoad(true); }, 1500); }
  });
  function ttToast(m) {
    var e = document.getElementById("tt-toast");
    if (!e) { e = document.createElement("div"); e.id = "tt-toast"; e.setAttribute("role", "status"); document.body.appendChild(e); }
    e.textContent = m; e.hidden = false; clearTimeout(ttToast.t); ttToast.t = setTimeout(function () { e.hidden = true; }, 5000);
  }
  /* 만든 것 미리보기 — 칸을 펼친 동안만 그 문서 하나를 따라 본다 */
  function ttMedia(path) {
    if (TT.path === path) return; if (TT.un) TT.un(); TT.un = null; TT.path = path;
    if (path && S.db && S.db.watch) TT.un = S.db.watch(path, function (s) { S.ttWork[path] = (s.exists && (s.data() || {}).works) || {}; WT.paint(); }, function () { TT.path = ""; });
  }
  /* 다 그린 뒤 — 펼칠 자리 하나를 골라 대화 칸을 옮긴다 */
  function ttMount() {
    ttSheetPlace();
    if (typeof WT === "undefined" || !S.db) return;
    var L = [].slice.call(app.querySelectorAll(".tt")).filter(function (e) { return !e.closest(".tk-c:not(.open)"); });
    var auto = L.filter(function (e) { return e.hasAttribute("data-auto"); });   /* 접힌 묶음 속보다 보이는 것 먼저 */
    var on = S.ttKey === "" ? null : L.filter(function (e) { return e.getAttribute("data-tt") === S.ttKey; })[0] || auto.filter(function (e) { return !e.closest(".fold:not(.open)"); })[0] || auto[0] || null;
    L.forEach(function (e) {
      var y = e === on; e.classList.toggle("on", y); e.querySelector(".tt-h").setAttribute("aria-expanded", y); e.querySelector(".fx").textContent = y ? "접기 ▴" : "펼치기 ▾";
      if (!y) e.querySelector(".tt-b").textContent = "";
    });
    if (!on) { TT.q = null; ttMedia(""); WT.mount(); return; }
    if (!TT.set) { WT.setup({ coll: "", toast: ttToast, prepareReport: function (r, o) { return /^(ad|cr)\.talk\//.test(WT.cur() || "") ? practicePrepareReport(r, o) : TALK_WAYS.prepare(r, o); } }); TT.set = true; }   /* 칸 id 가 곧 문서 주소 */
    var sm = S.sample || null, name = on.getAttribute("data-ttn"), p = pwByName(name), pd = on.getAttribute("data-ttd"), it = pd ? hprFind(pd) : null;
    if (TT.db !== S.db || TT.sm !== sm) { TT.db = S.db; TT.sm = sm; WT.connect(ttDb(S.db), sm); }
    if (it) { on.querySelector(".tt-b").innerHTML = WT.slot(pd, hprCfg(it)); WT.mount(); ttMedia("cr.data/media"); ttFlush(); return; }   /* 태스크가 없는 강의 칸도 — 강의 실습 그 칸과 같은 대화(home-practice-view.js) */
    on.querySelector(".tt-b").innerHTML = WT.slot(TTR.doc(p), ttCfg(name));
    WT.mount(); ttMedia(TTR.adId(p.ad) ? "ad.data/media" : "pw.data/media"); ttFlush();
  }
  /* 대화를 서버에서 다 읽었는지 안다 — 「▶ 진행」은 앞 대화를 읽은 뒤에만 보낸다(안 읽은 대화 위에 보내면 안 가거나, 답을 기다리는 승인 카드를 건너뛴다) */
  function ttDb(db) {
    if (!db.watch) return db;
    return Object.assign({}, db, { watch: function (path, cb, er) { TT.ready = ""; return db.watch(path, function (s) { cb(s); if (TT.ready !== path) { TT.ready = path; setTimeout(function () { ttFlush(); if (/^(ad|cr)\./.test(path)) softRender(); }, 0); } }, function (e) { if (er) er(e); if (TT.q && TT.q.doc === path) { TT.q = null; ttToast("앞 대화를 못 불러와서 보내지 않았어요. 인터넷을 보고 다시 눌러 주세요."); } }); } });
  }
  function ttSend(doc, text) { TT.q = { doc: doc, text: text, at: Date.now() }; ttFlush(); }
  function ttFlush() {
    var q = TT.q; if (!q || WT.cur() !== q.doc || TT.ready !== q.doc) return; TT.q = null;
    if (Date.now() - q.at > 30000) return;   /* 오래 걸렸으면 저절로 보내지 않는다 */
    var k = WT.state({ turns: WT.turns() }, hprWait).k;
    if (WT.busy() || k === "run") { WT.fill(q.doc, "", { view: true }); ttToast("이미 하는 중이에요. 끝나면 여기에 떠요."); return; }
    if (k === "mine") { WT.fill(q.doc, "", { view: true }); ttToast("먼저 답할 것이 있어요. 아래 카드에서 답하면 이어서 해요."); return; }
    WT.fill(q.doc, q.text, { send: true });
  }
  /* 방이 없는 것의 대화창 — 카드 안 자리가 있으면 거기, 자리가 사라지면(다른 화면) 닫고 제자리로 */
  function ttSheetHold() { if (app.contains(sheet)) { var m = document.getElementById("msgs"); TT.y = m.scrollTop; document.body.appendChild(sheet); } }
  function ttSheetPlace() {
    var s = S.ttSheet && !sheet.hidden ? [].slice.call(app.querySelectorAll(".tt-sh")).filter(function (e) { return e.getAttribute("data-tts") === S.ttSheet; })[0] : null;
    if (S.ttSheet && !s) { S.ttSheet = ""; sheet.hidden = true; }
    sheet.classList.toggle("inl", !!s); if (!s) return;
    document.documentElement.classList.remove("chat-dock"); s.appendChild(sheet); if (TT.y != null) document.getElementById("msgs").scrollTop = TT.y;
  }
  function ttAct(act, t) {
    if (!/^tt(open|hand|sheet)$/.test(act || "")) return false;
    var k = t.getAttribute("data-k") || "";
    if (act === "tthand") {
      var y = (WT.turns() || []).filter(function (z) { return z.role === "assistant" && z.content && !z.wait && !z.err; }).pop(), r = y && WT.report(y.content), s = r ? String(r.say || (r.r && r.r.say) || "").trim() : "";
      if (s && window.BR_ROOM) BR_ROOM.hand(k, s); return true;
    }
    if (act === "ttsheet") {
      if (S.ttSheet === k && !sheet.hidden) { closeChat(); return true; }
      S.ttSheet = k; TT.y = null; dcChat(t.getAttribute("data-id")); render();
      setTimeout(function () { sheet.scrollIntoView({ block: "nearest" }); try { chatInput.focus({ preventScroll: true }); } catch (e) {} }, 60); return true;
    }
    var on = t.getAttribute("aria-expanded") === "true"; S.ttKey = on ? "" : k; ttMount();
    if (!on) { var b = document.getElementById("wt"); if (b && b.getBoundingClientRect().bottom > innerHeight) b.closest(".tt").scrollIntoView({ block: "start", behavior: "smooth" }); }
    return true;
  }
