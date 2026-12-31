  /* ---------- 🎓 실습에서 지금 할 단계 (#today 첫 화면) — 고르기 · 규칙 글은 home-practice.js(HPR). 2026-12-28 동욱 「바로 진행 버튼 누르면 다 진행이 되고 거기서 컨펌하거나 내가 입력」
     · 「▶ 진행」은 실습 앱의 그 칸 · 그 과와 같은 대화에 같은 말을 보낸다(새 실행 길을 만들지 않는다). 답할 것 · 승인은 그 대화 카드에서.
     · 앞 대화가 내 답을 기다리면 「진행」이 아니라 「답하기」 — 기다리는 승인을 건너뛰지 않는다. ---------- */
  S.pr = { cr: null, ad: null, talk: {}, at: 0, busy: false, err: "" };
  function hprLoad(force) {
    var P = S.pr; if (P.busy || !S.db || !(window.BRAINY && window.BRAINY.fetch) || (!force && P.at && Date.now() - P.at < 600000)) return;
    P.busy = true; P.err = "";
    var get = function (k, path, nm) { return window.BRAINY.fetch(path).then(function (d) { P[k] = d || {}; }, function () { P.err += (P.err ? " · " : "") + nm; }); };
    Promise.all([get("cr", "cr.data/main", "강의 실습"), get("ad", "ad.data/main", "광고 실습")]).then(function () { P.busy = false; P.at = Date.now(); hprTalks(true); softRender(); });
  }
  /* 앞 대화 — 지금 단계의 것만 하나씩 읽는다(하는 중 · 내 차례 · 지난 답 한 줄) */
  function hprTalks(all) {   /* all: true 전부 · "run" 하는 중인 것만 */
    var L = hprItems().list.filter(function (it) { return all === "run" ? hprSt(it).k === "run" : all || S.pr.talk[it.doc] === undefined; }); if (!L.length) return Promise.resolve();
    L.forEach(function (it) { if (S.pr.talk[it.doc] === undefined) S.pr.talk[it.doc] = null; });
    return Promise.all(L.map(function (it) { return window.BRAINY.fetch(it.doc).then(hprLate).then(function (d) { S.pr.talk[it.doc] = d; }, function () { S.pr.talk[it.doc] = "err"; }); })).then(function () { softRender(); });
  }
  /* 보낸 화면이 닫힌 사이 맥이 끝낸 답 — 대화 문서엔 아직 「하는 중」이라, 맥이 둔 답(ai_out/<요청 번호>)을 읽어 상태만 바로 보인다. 대화에 넣는 일은 칸을 열 때 WT 가 한다(여기서 쓰지 않음) */
  function hprLate(d) {
    d = d || { turns: [] }; var L = d.turns || [], a = L[L.length - 1];
    if (!a || a.role !== "assistant" || !a.wait || !a.rid) return d;
    return window.BRAINY.fetch("ai_out/" + a.rid).then(function (o) {
      if (o && o.status === "차례 기다림") return Object.assign({}, d, { queued: true });
      if (!o || !/^(끝|오류)$/.test(o.status || "")) return d;
      var b = Object.assign({}, a, { content: o.text || "" }); delete b.wait; if (o.status === "오류") b.err = 1;
      return Object.assign({}, d, { turns: L.slice(0, -1).concat([b]) });
    }, function () { return d; });
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && S.pr.at && Date.now() - S.pr.at > 60000 && S.tab === "today" && tdPane() === "first") hprLoad(true); });
  setInterval(function () {   /* 다른 화면 · 다른 기기에서 하는 중인 것이 있을 때만 */
    if (document.visibilityState === "visible" && S.tab === "today" && tdPane() === "first" && !(typeof WT !== "undefined" && WT.busy()) && hprItems().list.some(function (it) { return hprSt(it).k === "run"; })) hprTalks("run");
  }, 30000);
  function hprAfter() { setTimeout(function () { S.pr.at = 0; S.pwAt = 0; softRender(); }, 4000); }   /* 답이 끝나면 맥이 고친 노트가 올라올 틈을 두고 다시 읽는다 */
  function hprWait(tx) { return TTR.wait(tx) || !!HPR.ask(tx); }
  function hprOpt() {
    var pd = NX.planDoneKeys(S.morning, TODAY);
    return { st: function (n, v) { var t = taskByKey(n); return t ? stLive(t) : v; }, prio: function (n) { return NX.prioOf(S.prio, n); }, planDone: function (n) { return !!pd[tkey(n)]; },
      crit: function (n, b, v) { var t = taskByKey(n), k = t && critLive(t).filter(function (y) { return y.box === b; })[0]; return k ? k.done : v; } };
  }
  /* 맥 업무 판이 태스크 노트에서 읽은 까닭(먼저 끝나야 할 태스크 · 날짜 · 내가 직접 하는 일) — 판에 없으면 null */
  function hprGate(n) { var B = S.ops && S.ops.ok ? S.ops : null; if (!B || !n) return null; var x = B.items.filter(function (y) { return y.kind === "task" && HPR.nm(y.title) === HPR.nm(n); })[0]; return (x && x.flow) || null; }
  function hprItems() {
    var o = hprOpt(), A = HPR.adItems(S.pr.ad, o), C = HPR.courseItems(S.pr.cr, o), L = A.items.concat(C), skip = {}, B = (S.ops && S.ops.ok && S.ops.items) || [], G = {}, K = {}, P = {};
    A.items.forEach(function (it) { var g = hprGate(it.task); if (g && (g.needs || []).indexOf("동욱 실행") >= 0) it.tag = "준비 뒤 승인"; });
    L.forEach(function (it) { if (it.task) skip[HPR.nm(it.task)] = 1; });
    ((S.pr.ad || {}).tasks || []).forEach(function (t) { skip[HPR.nm(t.title)] = 1; });
    C.forEach(function (it) { (it.c.tasks || []).forEach(function (t) { if ((t.crit || []).some(function (k) { return k.cell; })) K[HPR.nm(t.name)] = it; }); });
    if (S.pw && S.pr.at) { hfFlat(true).forEach(function (x) { var y = x.op && OPS.itemOf(S.ops, x.op); if (y) P[HPR.nm(y.title)] = 1; });
      L = L.concat(HPR.taskItems(Object.keys(S.pw.by).map(function (k) { return S.pw.by[k]; }), Object.assign(o, { today: TODAY, gate: hprGate, pick: function (n) { return !!P[n]; }, course: function (n) { return K[n] || null; } }), skip)); }
    /* 펼쳐 둔 단계는 끝나서 목록에서 빠져도 접을 때까지 남긴다 — 답을 읽는 중에 사라지지 않게 */
    if (S.prKeep && S.ttKey === hprKey(S.prKeep) && !L.some(function (it) { return it.id === S.prKeep.id; })) L.unshift(Object.assign({}, S.prKeep, { gone: true, ord: -1 }));
    return { list: HPR.order(L, function (it) { return it.gone ? "mine" : hprSt(it).k; }), locked: A.locked, base: A.base, wait: A.wait, adDone: A.done };
  }
  function hprFind(doc) { return hprItems().list.filter(function (it) { return it.doc === doc; })[0] || (S.prKeep && S.prKeep.doc === doc ? S.prKeep : null); }
  function hprKey(it) { return "pr|" + (it.kind === "course" ? it.doc : tkey(it.task)); }
  function hprTalk(it) {
    var v = S.pr.talk[it.doc], T = typeof WT !== "undefined" && WT.cur() === it.doc ? WT.turns() : [], a = T[T.length - 1], b = v && v.turns && v.turns[v.turns.length - 1];
    if (!T.length || (a.wait && a.rid && b && b.rid === a.rid && !b.wait)) return v;   /* 칸을 막 열어 WT 가 끝난 답을 붙이는 중 — 이미 읽은 끝난 답이 맞다 */
    return { turns: T };
  }
  function hprSt(it) { var v = hprTalk(it); return v && v !== "err" && typeof WT !== "undefined" ? WT.state(v, hprWait) : { k: v === "err" ? "err" : v ? "none" : "load", dec: [] }; }
  /* 내가 답할 것 한 줄 — 답에 적힌 것만 */
  function hprAskLine(s) {
    var tx = (s.ai && s.ai.content) || "", m = TTR.APV.exec(tx), t = m && /^\s*제목\s*[:：]\s*(.+)$/m.exec(m[1]), a = HPR.ask(tx);
    return m ? "승인할지 정하기 — " + (t ? t[1] : "바꿀 것 확인") : a && a.rows.length ? a.rows[0].t : s.dec.length ? s.dec[0].q : "";
  }
  function hprSay(s) { if (!s.ai || s.ai.err || s.ai.wait) return ""; var r = WT.report(s.ai.content), x = String((r.r && r.r.say) || r.say || "").replace(/```[\s\S]*?(```|$)/g, "").split("\n").map(function (l) { return l.replace(/[*#`]/g, "").trim(); }).filter(function (l) { return l && !/^\|/.test(l); })[0] || ""; return x.length > 90 ? x.slice(0, 89) + "…" : x; }
  function hprHref(it) {
    if (it.kind === "task") return "#work/tasks/" + encodeURIComponent(it.task);
    var a = appByKey(it.kind === "ad" ? "ad" : "course"), u = (a && a.url) || (it.kind === "ad" ? "../ad/" : "../course/");
    return it.kind === "ad" ? u + "#book/" + encodeURIComponent(it.lesson) : u + (it.task ? "#task/" + encodeURIComponent(it.task) : "#course/" + encodeURIComponent(it.c.name));
  }
  function hprRow(it, pick, slim) {
    var s = hprSt(it), k = s.k, open = S.ttKey === hprKey(it), short = (pick || slim) && !open, off = (S.prOff || {})[it.id], v = hprTalk(it), q = k === "run" && v && v.queued, ad = it.kind !== "course", self = it.grp === "self", room = !ad || !!pwByName(it.task), t = it.task ? taskByKey(it.task) : null;
    var pill = { mine: ["✋ 내가 답할 차례", "t-warn"], run: q ? ["차례 기다리는 중", "t-run"] : ["AI가 하는 중", "t-run"], stop: ["■ 멈춤", "t-warn"] }[k] || (it.st === "doing" ? ["진행 중", ""] : ["시작 전", ""]); if (it.tag && k !== "mine" && k !== "run") pill = [pill[0] + " · " + it.tag, pill[1]];
    var label = it.gone ? "" : k === "mine" ? "✋ 답하기" : k === "run" ? "하는 중 · 보기" : self ? (it.next ? "준비만 ▶ 시키기" : "마무리 ▶ 시키기") : it.st === "doing" || k === "done" || k === "stop" ? "▶ 이어서 진행" : "▶ 진행";
    var ask = k === "mine" ? hprAskLine(s) : "", last = k === "done" ? hprSay(s) : "";
    var h = '<li class="hf-it pr-it' + (short ? " pr-s" : "") + '" data-pr="' + esc(it.id) + '">' + (pick ? '<label class="pr-ck"><input type="checkbox" data-act="prpick" data-id="' + esc(it.id) + '"' + (off ? "" : " checked") + (S.prRun ? " disabled" : "") + ' aria-label="' + esc(it.title) + ' 같이 진행"></label>' : "") + '<p class="small hf-from">' + esc(it.place) + ' <span class="ops-pill ' + (it.gone ? "" : pill[1]) + '">' + (it.gone ? "✓ 이 단계는 끝났어요" : pill[0]) + '</span></p><h3 class="hf-iq">' + esc(it.title) + '</h3><dl class="hf-dl">' +
      (it.kind === "task" ? "" : hfRow("이어진 태스크", it.task ? (t ? '<a href="#work/tasks/' + encodeURIComponent(t.title) + '">' + esc(noT(it.task)) + "</a>" : esc(it.task)) : '<span class="muted">이어진 태스크 없음</span>')) +
      (it.N && !short ? hfRow("어디까지", it.unit + " " + it.N + "개 중 " + it.n + "개 끝") : "") + (it.next && !it.gone ? hfRow(self ? "내가 할 것" : "이번에 할 것", '<span class="pr-nx">' + esc(it.next) + "</span>") : "") + (self && it.why ? hfRow("까닭", esc(it.why)) : "") +
      (short ? "" : ask ? hfRow("내가 답할 것", "<b>" + esc(ask) + "</b>") : last ? hfRow("지난 답", esc(last)) : k === "stop" ? hfRow("멈춘 까닭", esc(s.why || "")) : "") + "</dl>";
    if (short) return h + '<div class="hf-acts"><button type="button" class="btn quiet" data-act="prgo" data-id="' + esc(it.id) + '"' + (room && k !== "load" && !S.prRun ? "" : " disabled") + ' aria-label="' + esc(it.title) + (self ? ' 준비 시키기">' : slim ? ' 하는 중 보기">' : ' 하나만 진행">') + (k === "load" || !room ? "불러오는 중…" : (self && k !== "run" ? label : slim ? "보기 ▾" : "이것만 " + label)) + "</button>" + (slim ? "" : '<button type="button" class="btn quiet" data-act="propen" data-id="' + esc(it.id) + '">자세히 ▾</button>') + "</div></li>";
    var picks = k === "mine" && !open && s.dec.length && !TTR.APV.test((s.ai && s.ai.content) || "") && Array.isArray(s.dec[0].pick) ? s.dec[0].pick.slice(0, 4) : [];
    if (picks.length) h += '<div class="pr-pk" role="group" aria-label="답 고르기">' + picks.map(function (o) { return '<button type="button" class="btn" data-act="prans" data-id="' + esc(it.id) + '" data-v="' + esc(s.dec[0].q + " — " + o) + '">' + esc(o) + "</button>"; }).join("") + '<span class="small muted">누르면 대화 칸에 적혀요. 보내기는 거기서 눌러요.</span></div>';
    h += '<div class="hf-acts">' + (label ? '<button type="button" class="btn primary" data-act="prgo" data-id="' + esc(it.id) + '"' + (room && k !== "load" ? "" : " disabled") + ">" + (!room && S.pwAt ? "대화 자리가 없어요" : !room || k === "load" ? "불러오는 중…" : label) + "</button>" : "") + (it.kind === "task" ? ttApps(ttTask(it.task), "quiet") : ttOpen(hprHref(it), ad ? "광고 실습 " + it.lesson : "강의 실습", "quiet")) + "</div>";
    return h + (ad ? ttBox(it.task, "pr") : hprBox(it)) + "</li>";
  }
  function hprBox(it) { var k = hprKey(it); return '<section class="tt" data-tt="' + esc(k) + '" data-ttd="' + esc(it.doc) + '" aria-label="이 단계 대화"><button type="button" class="tt-h" data-act="ttopen" data-k="' + esc(k) + '" aria-expanded="false"><b>💬 여기서 대화하며 진행</b><span class="small muted">강의 실습 그 칸과 같은 대화</span><span class="fx">펼치기 ▾</span></button><div class="tt-b"></div></section>'; }
  /* 내가 답할 것 한 줄 — 지금 정할 것(결재) + 진행하다 AI가 물어본 것. 두 칸은 바로 위아래로 붙어 있다 */
  function hprOne() {
    var a = hfTotal(), b = S.pr.at ? hprItems().list.filter(function (it) { return it.gone || hprSt(it).k === "mine"; }).length : 0; if (a == null || !b) return "";
    return '<p class="pr-one" role="status"><b>✋ 내가 답할 것 모두 <span class="num">' + (a + b) + "</span></b> <span class=\"small\">지금 정할 것 " + a + ' · 진행하다 물어본 것 ' + b + ' <button type="button" class="btn quiet" data-act="prjump">물어본 것 보기 ↓</button></span></p>';
  }
  function hprCard() {
    hprLoad(); pwLoad();
    var P = S.pr, top = '<section class="card hf-od hpr" id="pr-card" aria-labelledby="pr-h"><h2 id="pr-h">▶ 지금 할 단계';
    var bad = P.err ? '<p class="small hf-warn" role="status">' + esc(P.err) + ' 자료를 못 읽었어요. <button type="button" class="btn quiet" data-act="prretry">다시 읽기</button></p>' : "";
    if (!P.cr && !P.ad) return top + "</h2>" + (bad || '<p class="small muted" role="status">할 일을 읽는 중이에요…</p>') + "</section>";
    var I = hprItems(), all = I.list, C = ((P.cr || {}).courses || []).filter(function (c) { return all.some(function (it) { return it.c && it.c.id === c.id; }); }), v = S.prView || "", c1 = C.filter(function (c) { return c.id === v; })[0]; var PJ = []; all.forEach(function (it) { if (it.kind === "task" && it.proj && PJ.indexOf(it.proj) < 0) PJ.push(it.proj); }); if (v !== "ad" && !c1 && PJ.indexOf(v.slice(2)) < 0) v = "";
    var L = all.filter(function (it) { return hprIn(it, v); }), wt = function (it) { return it.grp === "wait" && ["mine", "run"].indexOf(hprSt(it).k) < 0; }, nNow = all.filter(function (it) { return !wt(it); }).length;
    var chip = function (id, lab, n) { return '<button type="button" class="chip" data-act="prview" data-v="' + esc(id) + '" aria-pressed="' + (v === id) + '">' + esc(lab) + (n != null ? ' <span class="num">' + n + "</span>" : "") + "</button>"; };
    var h = top + (bad ? "" : ' <span class="hf-n num">' + nNow + "</span>") + "</h2>" + '<p class="small muted">서로 기다릴 필요가 없는 단계는 한 번에 같이 시작해요. 돈 · 보내기 · 지우기 · 공개는 그때 따로 물어봐요.</p>' + bad +
      '<div class="pr-v" role="group" aria-label="볼 과정">' + chip("", "전체", nNow) + C.map(function (c) { return chip(c.id, c.name); }).join("") + (P.ad ? chip("ad", "광고 실습") : "") + PJ.map(function (p) { return chip("p:" + p, p); }).join("") + "</div>";
    var G = { mine: [], run: [], go: [], self: [], wait: [] }; L.forEach(function (it) { var k = hprSt(it).k; G[it.gone || k === "mine" ? "mine" : k === "run" ? "run" : it.grp || "go"].push(it); });
    var sec = function (k, t, note, body) { return '<section class="pr-g pr-' + k + '" aria-label="' + esc(t) + '"><h3>' + t + "</h3>" + (note ? '<p class="small muted">' + note + "</p>" : "") + body + "</section>"; }, ul = function (X, p, m) { return '<ul class="hf-its">' + X.map(function (it) { return hprRow(it, p, m); }).join("") + "</ul>"; };
    var R = S.prRun, goAll = G.go.length <= 10 || foldOpen("prGo", false), on = G.go.filter(hprCan);
    if (R || S.prMsg) h += '<p class="pr-now" role="status">' + (R ? "같이 시작하는 중… " + R.i + "/" + R.L.length + " · 이 화면을 잠깐 열어 두세요" : esc(S.prMsg)) + "</p>";
    if (G.mine.length) h += sec("mine", "✋ 내가 답할 것 " + G.mine.length, "", ul(G.mine));
    if (G.run.length) h += sec("run", "⏳ 하는 중 " + G.run.length, "맥은 한 번에 " + HPR.AT_ONCE + "개까지 해요. 나머지는 차례가 오면 저절로 시작해요.", ul(G.run, false, true));
    if (G.go.length) h += sec("go", "▶ 지금 시작할 수 있는 것 " + G.go.length, G.go.length > 1 ? "빼고 싶은 것은 체크를 풀어요." : "", '<button type="button" class="btn primary pr-all" data-act="prall"' + (on.length && !R ? "" : " disabled") + ">▶ " + (on.length > 1 ? on.length + "개 같이 진행" : on.length ? "1개 진행" : G.go.some(function (it) { return hprSt(it).k === "load"; }) ? "불러오는 중…" : "고른 것이 없어요") + "</button>" + ul(goAll ? G.go : G.go.slice(0, 8), true) + (G.go.length > 10 ? '<button type="button" class="btn hf-morb" data-act="prgomore" aria-expanded="' + goAll + '">' + (goAll ? "접기 ▴" : "나머지 " + (G.go.length - 8) + "개도 보기 ▾") + "</button>" + (goAll ? "" : '<p class="small muted">접힌 것도 체크돼 있으면 같이 시작해요.</p>') : ""));
    if (G.self.length) h += sec("self", "🙋 내가 직접 할 것 " + G.self.length, "AI가 대신 끝낼 수 없는 일이에요. 필요하면 준비만 시켜요.", ul(G.self, false, true));
    if (!L.length) h += '<p class="muted">지금 바로 진행할 단계가 없어요</p>';
    /* 앞 단계가 끝나야 — 강의는 같은 강의의 남은 칸, 광고는 잠긴 과 */
    var W = []; L.forEach(function (it) { if (it.kind !== "course") return; var p = HPR.path(it.c, it); if (p.later.length) W.push({ g: it.c.name, n: p.later.length, why: "「" + it.title + "」이 끝나면 교안 순서대로 하나씩", L: p.later.map(function (x) { return x.title; }), done: p.done }); });
    var WP = {}; G.wait.forEach(function (it) { if (it.inCourse && !v) return; /* 강의 줄에 이미 그 칸이 있다 — 두 번 세지 않음 */ (WP[it.place] = WP[it.place] || []).push(it); });
    Object.keys(WP).forEach(function (p) { var X = WP[p]; W.push({ g: p, n: X.length, own: X, done: null }); });
    if ((!v || v === "ad") && I.wait.length) W.push({ g: "광고 실습", n: I.wait.length, why: I.wait[0].why, L: I.wait.map(function (x) { return x.title + (x.why === I.wait[0].why ? "" : " (" + x.why + ")"); }), done: I.adDone });
    if (W.length) { var wn = W.reduce(function (a, x) { return a + x.n; }, 0), wo = !!v || foldOpen("prWait", false);
      h += sec("wait", "🔒 앞 단계가 끝나야 하는 것 " + wn, "", (v ? "" : '<button type="button" class="btn hf-morb" data-act="prmore" aria-expanded="' + wo + '">' + (wo ? "접기 ▴" : "과정별로 보기 ▾") + "</button>") + (wo ? '<ul class="pr-w">' + W.map(function (x) { return "<li><b>" + esc(x.g) + "</b> <span class=\"small muted\">" + (x.done == null ? "" : "끝 " + x.done + " · ") + "남음 " + x.n + "</span>" + (x.own ? "<ul>" + x.own.map(function (y) { return '<li><a href="' + esc(hprHref(y)) + '">' + esc(y.title) + '</a> <span class="small muted">' + esc(y.why) + "</span></li>"; }).join("") + "</ul>" : '<p class="small">' + esc(x.why) + "</p>") + (x.own ? "" : v ? "<ol>" + x.L.map(function (y) { return "<li>" + esc(y) + "</li>"; }).join("") + "</ol>" : '<p class="small muted">' + esc(x.L.slice(0, 3).join(" → ")) + (x.L.length > 3 ? " … 외 " + (x.L.length - 3) + "개" : "") + "</p>") + "</li>"; }).join("") + "</ul>" : "")); }
    return h + "</section>";
  }
  /* 같이 진행 — 고른 단계를 하나씩 그 대화에 보내고(대화 칸은 화면에 하나라 차례로), 맥이 요청 번호를 받으면 다음 것을 보낸다. 보낸 답은 칸을 옮겨도 각자 이어진다(work-talk.js run).
     답할 것이 있거나 이미 하는 중인 것은 보내지 않는다 — ttFlush 가 대화를 읽은 뒤 한 번 더 본다 */
  function hprCan(it) { var k = hprSt(it).k; return !it.gone && (it.grp || "go") === "go" && !(S.prOff || {})[it.id] && k !== "load" && k !== "err" && k !== "mine" && k !== "run" && (it.kind === "course" || !!pwByName(it.task)); }
  function hprIn(it, v) { return !v || (v === "ad" ? it.kind === "ad" : v.slice(0, 2) === "p:" ? it.kind === "task" && it.proj === v.slice(2) : !!it.c && it.c.id === v); }
  function hprSayOf(it) { return it.kind !== "course" ? TTR.sayRun(pwByName(it.task)) + (it.grp === "self" && it.next ? ". 이 단계는 내가 직접 하는 일이라, 내가 바로 할 수 있게 준비 자료까지만 만들어 줘" : "") : HPR.sayCourse(it.c, it.x); }
  function hprAll() {
    if (S.prRun) return; var v = S.prView || "", L = hprItems().list.filter(function (it) { return hprCan(it) && hprIn(it, v); }); if (!L.length) return;
    var R = S.prRun = { L: L, i: 0, ok: 0, bad: [] }; S.prMsg = "";
    var next = function () {
      var it = R.L[R.i];
      if (!it || S.tab !== "today" || tdPane() !== "first") {
        R.L.slice(R.i).forEach(function (y) { R.bad.push(y.title); });
        S.prRun = null; S.prKeep = null; S.ttKey = ""; S.prMsg = R.ok + "개를 같이 시작했어요." + (R.bad.length ? " 못 보낸 것: " + R.bad.join(", ") + " — 다시 눌러 주세요." : "") + " 답할 것이 생기면 맨 위에 모여요."; render(); hprTalks(true); return;
      }
      R.i++; S.ttKey = hprKey(it); render(); ttSend(it.doc, hprSayOf(it));
      var t0 = Date.now(), tm = setInterval(function () {
        var T = WT.cur() === it.doc ? WT.turns() : [], a = T[T.length - 1], sent = a && a.role === "assistant" && a.wait && a.rid, k = !TT.q && T.length ? WT.state({ turns: T }, hprWait).k : "";
        if (!sent && k !== "mine" && Date.now() - t0 < 15000) return;
        clearInterval(tm); if (sent) { R.ok++; S.pr.talk[it.doc] = { turns: T.slice() }; } else { TT.q = null; R.bad.push(it.title); } next();
      }, 150);
    };
    next();
  }
  /* 강의 칸 대화 — 강의 실습 crCellCfg 와 같은 말 · 같은 결과 폴더 */
  function hprCfg(it) {
    var c = it.c, x = it.x, dir = WT.dirName, say = HPR.sayCourse(c, x), made = function () { return (S.ttWork["cr.data/media"] || {})[dir(c.name) + "/" + dir(x.title)] || []; };
    return Object.assign({}, practiceTalk, {
      done: hprAfter, cls: "tt-wt", title: x.title, who: function () { return "Brainy"; }, sideName: "진행 · 결과", steps: false, folder: HPR.coursePath(c, x, dir) + "/", reportHint: "칸을 끝내면 여기 생겨요",
      rules: function () { return [HPR.courseRules(it, dir, ER.RULE, ER.mediaNote(made())), HPR.STOP].concat(TTR.FLOW, TTR.openLines(WT.cur() === it.doc ? WT.turns() : [], hprWait)).join("\n"); },   /* 강의 실습 crRules 와 같은 [이어 가기] · [끝맺음] · 바로 앞 답에 열린 것(지금 이 칸 대화) */
      deco: function (tx, last) { return hprDeco(tx, last, TTR.BTN.pw, made()); }, wait: hprWait, made: made,
      head: function () { return '<b class="wt-t">Brainy와 같이 하기</b>'; },
      prog: function () {
        var t = it.task && taskByKey(it.task), C = t ? critLive(t) : [], R = HPR.reqs(x), Q = HPR.chks(x), li = function (r) { return "<li" + (r.ok ? ' class="done"' : "") + ">" + (r.ok ? "✓ " : "○ ") + esc(String(r.t).replace(/\*\*|`/g, "")) + "</li>"; };
        return (R.length ? "<h3>교안에서 하라는 것 " + R.filter(function (r) { return r.ok; }).length + "/" + R.length + '</h3><ul class="pr-rq">' + R.map(li).join("") + "</ul>" : "") + (Q.length ? '<h3>확인 질문</h3><ul class="pr-rq">' + Q.map(li).join("") + "</ul>" : "") +
          '<p class="small muted">이 체크는 AI가 결과를 대조해 적어요. 직접 체크하려면 강의 실습에서 해요.</p>' + (C.length ? "<h3>이어진 태스크 완료 기준</h3>" + critUl(t, C, C) : "");
      },
      chips: function () { return [["▶ 진행", say, "", true], ["다음 단계", "다음 단계 해 줘.", "", true], ["지금 어디까지?", "이 칸 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", true], ["복습 문제 풀기", "「" + x.title + "」 복습 문제 하나 내 줘.", "", true], [TT_KEEP.chip, TT_KEEP.say, "", true]]; },
      extra: function () { return ttSkillDraft(it.task, hprWait) + keepBtns(x.title, "강의 실습 " + c.name); },
      hello: "<p><b>이 칸을 여기서 같이 해요.</b></p><p>「▶ 진행」을 누르면 AI가 교안 단계를 이어서 하고, 내가 답할 것만 여기서 물어요.</p>",
      foot: "돈 · 보내기 · 지우기 · 공개는 승인을 눌러야 해요."
    });
  }
  /* 실습 답 그리기 — 승인 카드 · 내 차례 카드 · 실습 앱과 같은 표와 그림 */
  function hprDeco(tx, last, btn, media) {
    var a = HPR.ask(tx), rich = function (s) { return ER.block(s, { media: media }); }, body = a ? a.rest : tx, h = TTR.approve(body, last, { ok: btn.ok, no: btn.no, rich: rich });
    if (h == null) h = body ? rich(body) : a ? "" : null;
    if (!a) return h;
    return h + '<div class="pr-ask" role="group" aria-label="내가 답할 것"><p class="h">✋ 내가 답할 것</p>' + a.rows.map(function (r) { return "<p><b>" + esc(r.k) + "</b> " + esc(r.t) + "</p>" + (last && r.pick.length ? '<div class="b">' + r.pick.map(function (o) { return '<button type="button" class="btn" data-wt-fill="' + esc(r.t + " — " + o) + '">' + esc(o) + "</button>"; }).join("") + "</div>" : ""); }).join("") +
      (last ? '<div class="b"><button type="button" class="btn" data-wt-write>답 쓰기</button></div>' : "") + "</div>";
  }
  /* 태스크 세부 — 홈과 같은 단계 틀: 끝난 단계 · 지금 단계 · 그다음 단계, 무엇을 기다리나, 진행 단추(2026-12-28) */
  function hprOf(name) { return hprItems().list.filter(function (it) { return it.task && HPR.nm(it.task) === HPR.nm(name); })[0] || null; }
  function hprSteps(t) {
    if (!S.pw) return ""; hprLoad();
    var C = critLive(t), it = hprOf(t.key), left = C.filter(function (c) { return !c.done; }), n = C.length - left.length, ad = hprAdWait(t), k = it ? hprSt(it).k : "";
    var why = ad || (it && it.grp === "wait" ? it.why : ""), one = left[0], ol = C.length ? '<ol class="pr-st">' + (n ? '<li class="ok">✓ 끝난 단계 ' + n + "개</li>" : "") + (one ? '<li class="' + (why ? "later" : "now") + '">' + (why ? "⏳ 기다리는 단계 " : "▶ 지금 단계 ") + (n + 1) + "/" + C.length + (!why && it && it.grp === "self" ? ' <span class="ops-pill">내가 직접</span>' : "") + "</li>" : "") + (left.length > 1 ? '<li class="later">🔒 그다음 단계 ' + (left.length - 1) + "개</li>" : "") + "</ol>" : '<span class="muted">단계가 아직 안 적혔어요. 태스크 노트 「완료 기준」이 단계가 돼요.</span>';
    var act = !it ? "" : k === "mine" ? "✋ 답하기" : k === "run" ? "하는 중 · 보기" : why ? "" : it.grp === "self" ? (it.next ? "준비만 ▶ 시키기" : "마무리 ▶ 시키기") : "▶ 진행";
    /* 같은 강의 칸이 아래 대화 줄에도 있으면 단계에는 칸 이름만 남긴다. */
    var course = it && it.kind === "course" && hprHref(it), ta = course && taskApp(t);
    var extra = course && !(taskAppButton(t, ta) && appHref(ta.app, t) === course) ? " " + specialistLink(course, "강의 실습") : "";
    return tbRow("🧭 단계", ol + (why ? '<span class="tb-rest">기다리는 것: ' + esc(why) + "</span>" : "") + (it && it.kind === "course" ? '<span class="tb-rest">강의 칸 「' + esc(it.title) + "」에서 진행해요" + extra + "</span>" : act ? '<span class="tb-rest"><button type="button" class="btn primary" data-act="prstep" data-k="' + esc(t.key) + '">' + act + "</button></span>" : ""), "pr-step");
  }
  function hprAdWait(t) { return (hprItems().wait.filter(function (x) { return x.title.replace(/^\S+ /, "") === HPR.nm(t.key); })[0] || {}).why || ""; }
  function hprAct(act, t) {
    if (act === "prretry") { hprLoad(true); render(); return true; }
    if (act === "prmore") { S.thOpen.prWait = !S.thOpen.prWait; render(); return true; }
    if (act === "prjump") { var pj = document.querySelector("#pr-card .pr-mine"); if (pj) pj.scrollIntoView({ block: "start", behavior: "smooth" }); return true; }
    if (act === "prgomore") { S.thOpen.prGo = !S.thOpen.prGo; render(); return true; }
    if (act === "prstep") {   /* 태스크 세부의 「▶ 진행」 — 바로 아래 대화 칸에서 */
      var nm = t.getAttribute("data-k"), J = hprOf(nm), e = [].slice.call(app.querySelectorAll(".tt")).filter(function (y) { return y.getAttribute("data-ttn") && tkey(y.getAttribute("data-ttn")) === tkey(nm); })[0]; if (!J || !e) return true;
      S.ttKey = e.getAttribute("data-tt"); ttMount(); var jk = hprSt(J).k; if (jk === "mine" || jk === "run") WT.fill(J.doc, "", { view: true }); else ttSend(J.doc, hprSayOf(J)); return true;
    }
    if (act === "prview") { S.prView = t.getAttribute("data-v") || ""; render(); return true; }
    if (act === "prall") { hprAll(); return true; }
    if (act === "prpick") { S.prOff = S.prOff || {}; S.prOff[t.getAttribute("data-id")] = !t.checked; render(); return true; }
    if (!/^pr(go|open|ans)$/.test(act)) return false;
    var it = hprItems().list.filter(function (y) { return y.id === t.getAttribute("data-id"); })[0]; if (!it) return true;
    var k = hprSt(it).k; S.prKeep = it; S.ttKey = hprKey(it); S.prMsg = ""; render();
    if (act === "propen") return true;
    if (act === "prans") { WT.fill(it.doc, t.getAttribute("data-v")); return true; }   /* 채우기만 — 보내기는 사람이 */
    if (k === "mine" || k === "run") WT.fill(it.doc, "", { view: true });
    else ttSend(it.doc, hprSayOf(it));
    return true;
  }
