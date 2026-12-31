  /* ---------- 같이 하기 · 진행·결과 — 프로젝트 작업실 (2026-12-09 동욱 「광고 실습앱처럼 내 프로젝트와 태스크들을 너와함께하는 앱」).
     광고 실습 ad-talk.js 와 같은 공통 부품(work-talk.js · work-media.js). pw.html 의 함수 안에 끼워져 tByKey·stateOf·critDone 을 같이 쓴다.
     · 태스크마다 결과 폴더 하나: 볼트 4_Outputs/프로젝트 작업실/결과/<태스크 이름>/ — Brainy 가 만든 초안·표·그림과 끝낼 때의 보고서.md.
       맥(practice_media.py)이 3초마다 미리보기를 pw.data/media 로 올린다(열쇠 = 폴더 이름 = WT.dirName(태스크 이름)).
     · 대화 칸은 태스크 작업실 본문에 하나(pw.talk/<key>). ▶ Brainy 진행(오늘 · 프로젝트 목록)은 그 태스크를 열고 그 칸에서 바로 보낸다. ---------- */
  var PWM = {};   // pw.data/media works — 폴더 이름 → 미리보기 목록
  function pwDir(t) { return WT.dirName(t.name); }
  function pwPath(t) { var a = pwAdTalk(t); return a ? TTR.adPath(a, t.name) : TTR.pwPath(t.name); }
  function pwMedia(t) { return PWM[pwDir(t)] || []; }
  WT.setup({ coll: "pw.talk", prepareReport: TALK_WAYS.prepare, toast: function (m) { toast(m); } });
  function sayRun(t) { return TTR.sayRun(t, function (k) { return critDone(t, k); }); }
  /* 일을 그 태스크로 — 작업실을 열고 그 칸에 말을 넣어 보낸다 */
  function pwGo(t, text) {
    askKey = t.key;
    var ct = view() === "t" ? curTask() : null;   // 같은 태스크인지는 key 로 — 자료가 새로 오면 객체가 바뀌어 === 가 틀린다 (2026-12-23)
    if (ct && ct.key === t.key) { WT.fill(pwTalkId(t), text, { send: true }); return; }
    location.hash = "#t/" + enc(t.name);   // 칸을 먼저 보이게 한 뒤 채운다 — 숨은 화면에서 보내면 칸으로 내려가지 못한다
    setTimeout(function () { WT.fill(pwTalkId(t), text, { send: true }); WT.mount(); }, 60);
  }
  /* 규칙 글은 task-talk-rules.js(TTR) 한 곳 — 홈 업무 카드 안 대화도 같은 글을 보낸다. 광고 실습 과와 이어진 태스크(홈 틀 안에서 이 방으로 연 것)는 광고 실습 과 규칙 · 그 과 결과 폴더 */
  function pwRules(t) {
    var H = window.BRAINY_HOOK || {}, a = pwAdTalk(t);
    var tn = pwNowTurns(t);   /* 이어 가기 — 바로 앞 답에 열린 질문 · 보기 · 승인이 있었나 (TTR.openLines) */
    var L = a ? TTR.ad({ id: a, name: t.name, crit: t.crit, where: "Brainy 홈 프로젝트 탭의 태스크 「" + t.name + "」 방(광고 실습 " + a + " 과와 같은 대화) 대화 칸", rule: window.ER ? ER.RULE : "", turns: tn, wait: pwWait }) : TTR.pw(t, { turns: tn, wait: pwWait });
    return L.concat([pwHomeRules(t), window.PW_EMBED ? "" : pwHubCtx(t), H.work ? H.work() : "", H.ctx ? H.ctx() : ""]).filter(Boolean).join("\n");   /* 홈 틀 안이면 분류 맥락은 홈이 ctx 로 같이 준다 */
  }
  /* 💬 업무 대화 맥락 (2026-12-29 — 태스크 대화창을 프로젝트 › 전문방 › 태스크 구조로) — 방 머리 띠와 보낼 규칙.
     홈 틀 안: 홈이 아는 것(업무 판 내 확인 · 앱 자리 · 같은 분류)을 PW_EMBED.hub 로. 혼자 연 작업실: 같은 분류표(talk-hub.js)로 전문방 · 검수 자리 이름만 */
  function pwHubOwn(t) { return window.TALKHUB ? { title: t.name, next: t.next || "", proj: t.project || "", group: t.project || "", kind: TTR.adId(t.ad) ? "practice" : "", st: stateOf(t) === "완료" ? "done" : stateOf(t) === "보류" ? "hold" : stateOf(t) === "진행" ? "doing" : "todo" } : null; }
  function pwHubCtx(t) { var o = pwHubOwn(t); if (!o) return ""; var k = TALKHUB.kindOf(o), inf = TALKHUB.kindInfo(k.id); return TALKHUB.ctxLines(Object.assign(o, { kindId: k.id, review: inf.review ? { label: inf.review.label } : null })).join("\n"); }
  function pwHub(t) {
    var E = window.PW_EMBED, h = E && E.hub ? E.hub(t.name) : null, o;
    if (!h && (o = pwHubOwn(t))) { var k = TALKHUB.kindOf(o), inf = TALKHUB.kindInfo(k.id); h = { kind: inf, kindId: k.id, mine: 0, review: inf.review && inf.review.app !== "pw" ? { label: inf.review.label } : null, hubHref: "../home/#work/talk/" + enc(t.project || "단독 태스크") + "/" + k.id }; }
    if (!h) return "";
    return '<span class="pw-hub"><a class="pw-hub-k" href="' + esc(h.hubHref) + '" title="업무 대화 — 같은 프로젝트 · 같은 전문방의 다른 일">' + esc(h.kind.icon + " " + h.kind.label) + "</a>" +
      (h.mine ? '<a class="pw-hub-mine" href="' + esc(h.ops) + '">✋ 내 확인 ' + h.mine + " · 결재 한 장 →</a>" : "") +
      (h.review && h.review.href ? '<a class="pw-hub-rv" href="' + esc(h.review.href) + '" title="보기만 — 승인은 그 앱의 승인 칸이나 업무 결재에서">👀 ' + esc(h.review.label) + " 보기</a>" : h.review ? '<span class="pw-hub-rvn">검수 자리 · ' + esc(h.review.label) + "</span>" : "") + "</span>";
  }
  /* 이 태스크 대화 칸 id — 보통은 key(pw.talk/<key>). 광고 실습 과와 이어진 태스크는 홈 틀 안에서만 이 방에서 열고, 대화는 그 과 대화(ad.talk/<과>)를 그대로 쓴다
     (2026-12-27 동욱 「이런 태스크를 직접 진행하는 거는 브레인이홈 프로젝에서」 — 광고 실습 · 홈 카드 · 이 방이 한 대화). 혼자 연 작업실은 예전처럼 광고 실습으로 넘긴다 */
  function pwAdTalk(t) { return window.PW_EMBED && t ? TTR.adId(t.ad) : ""; }
  function pwTalkId(t) { var a = pwAdTalk(t); return a ? "ad.talk/" + a : t.key; }
  /* 홈과 한 방 (2026-12-27 동욱 「브레이니홈에서 바로진행하게 통합 제대로해」) — 예전에 홈 대화창에서 이 일로 나눈 말을 방 맨 위에 보이고(지우거나 옮기지 않음),
     보낼 때 그 끝부분과 홈 업무 판의 막힌 이유 · 정할 것을 같이 준다. 혼자 연 작업실(?solo=1)에는 없다 */
  function pwHomePast(t) { return window.PW_EMBED && PW_EMBED.past ? PW_EMBED.past(t.name) : []; }
  function pwHomeRules(t) { var E = window.PW_EMBED; return TTR.homeLines(E && E.ctx ? E.ctx(t.name) : "", pwHomePast(t)); }
  function pwBefore(t) {
    var L = pwHomePast(t); if (!L.length) return "";
    return '<details class="pw-home"' + (pwNowTurns(t).length ? "" : " open") + "><summary>앞서 홈에서 나눈 대화 · " + L.length + "마디</summary>" + pwRaw({ turns: L }) + "</details>";
  }
  /* 📤 정한 답 업무로 넘기기 — 홈 업무 판에 이 일이 있고(확정 전) Brainy 답이 있을 때. 홈의 수정 지시 칸에 채우기만 하고 보내지 않는다 */
  function pwLastSay(t) {
    var L = pwNowTurns(t).filter(function (x) { return x.role === "assistant" && x.content && !x.wait && !x.err; }); if (!L.length) L = pwHomePast(t).filter(function (x) { return x.role === "assistant"; });
    var x = L[L.length - 1]; if (!x) return "";
    var r = WT.report(x.content); return String(r.say || (r.r && r.r.say) || "").trim();   /* 보고 블록 안에만 말이 있는 답도 */
  }
  function pwHand(t) {
    if (!window.PW_EMBED || !PW_EMBED.canHand || (WT.cur() === pwTalkId(t) && WT.busy()) || !PW_EMBED.canHand(t.name) || !pwLastSay(t)) return "";
    return '<div class="pw-hand"><button type="button" class="btn" data-pw-hand="' + esc(t.key) + '">📤 정한 답 업무로 넘기기</button><span class="small muted">마지막 답을 업무 「수정 지시」 칸에 넣어요 — 보내기는 거기서 직접</span></div>';
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-pw-hand]"); if (!b) return;
    var t = tByKey(b.getAttribute("data-pw-hand")); if (t && window.PW_EMBED && PW_EMBED.hand) PW_EMBED.hand(t.name, pwLastSay(t));
  });
  /* 대화 칸 설정 — 태스크는 늘 key 로 최신 자료를 읽는다 (2026-12-23 동욱 폰 문의: 옛 자료 뒤 같은 태스크의 새 소속 · 상태가 들어와도
     설정이 처음 받은 옛 객체를 붙들고 있어 옛 소속 · 진행으로 보였다 — 머리 · 칩 · 진행 · 노트 · 보낼 규칙 모두 지금 자료로) */
  function pwCfg(t0) {
    var key = t0.key, T = function () { return tByKey(key) || t0; };
    return { cls: "panel", title: t0.name, who: function () { return "Brainy"; }, rules: function () { var t = T(); askKey = t.key; return pwRules(t); },
      head: function () {
        var t = T(), c = crit(t), st = stateOf(t), dc = pwDueShort(t);
        return (t.project ? '<a class="wt-k" href="#p/' + enc(t.project) + '">' + esc(t.project) + "</a>" : '<span class="wt-k">프로젝트 없음</span>') + '<b class="wt-t">' + esc(t.name) + '</b><span class="pill' + (st === "완료" ? " done" : "") + '">' + esc(st) + (statePending(t) ? " · 넣는 중" : "") + "</span>" +
          (c.N ? '<span class="wt-n">완료 기준 ' + c.n + "/" + c.N + "</span>" : "") + (dc ? '<span class="wt-due">' + esc(dc) + "</span>" : "") + pxBtn(t) + pwHub(t);   // 💡 쉽게 보기 — 왜 이 일? · 쉽게 설명 · 그림으로 보기 (pw-explain.js)
      },
      deco: pwDeco, wait: pwWait, expect: function () { return pwExpect(T()); },
      history: TTR.history,   // 앞 답을 다시 줄 때 다음 · 물은 것 · 보기 · 승인 기다림도 같이 — 기본 history 는 본문만 줘서 앞에서 물은 것을 잊고 되풀이했다
      prog: function () { return pwTodo(T()); },
      book: function () { return pwNote(T()); }, bookName: "노트", sideName: "진행",
      get folder() { return pwPath(T()) + "/"; }, reportHint: "태스크를 끝내면 여기 생겨요 — 「보고서 써 줘」",
      chips: function () {
        var t = T(), done = stateOf(t) === "완료";
        return (done ? [] : [["▶ 진행", sayRun(t), "", true], ["다음 단계", "다음 단계 해 줘.", "", true]]).concat([
          ["지금 어디까지?", "이 태스크 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", true],
          ["30분 한 걸음", "이 태스크에서 오늘 30분 안에 끝낼 한 걸음을 하나만 골라 줘 — 왜 그것인지 한 줄.", "", true],
          ["막힌 곳 같이 보기", "이 태스크가 왜 멈춰 있는지 노트·로그를 보고 막힌 지점을 짚어 줘. 고칠 길 2개를 골라 볼 수 있게.", "", true],
          ["보고서 써 줘", "지금까지 한 것으로 「" + t.name + "」 보고서를 결과 폴더에 써 줘.", "", !!done]]);
      },
      made: function () { return pwMedia(T()); },
      before: function () { return pwBefore(T()); },
      extra: function () { return pwPrev(T()) + pwHand(T()) + TTR.endNote(WT.turns()); },   // 마지막 답이 하는 중 말로 끝났으면 「답 끝남 · 결과 미확인」 + 확인 요청을 입력칸 끝에 덧붙이는 단추(보내지 않음)   // 지금 대화가 비고 지난 대화만 있으면 빈 안내 대신 「지난 대화 이어 보기」 (2026-12-23)
      hello: "<p><b>이 태스크를 Brainy와 같이 해요.</b></p><p>▶ 진행 — 완료 기준을 이어서 끝까지 하고(승인 · 로그인 · 내가 정할 것에서만 멈춰요), 만든 것은 답 아래와 「진행」에 떠요. 체크 · 상태 · 기록은 「진행」, 배경은 「노트」. 밖으로 나가는 일은 승인한 것만 해요.</p><p>맥락이 헷갈리면 위 <b>💡 쉽게 보기</b> — 왜 이 일인지 · 쉬운 설명 · 그림으로 보여 줘요(설명만 · 아무것도 바꾸지 않아요).</p>",
      foot: "체크·상태·로그는 「진행」, 배경은 「노트」. 앱이 이상하면 위 ✦ Brainy 창(고치기 전용)에 말해요." };
  }
  function pwDueShort(t) {
    if (!t.due || !isOpen(t)) return "";
    var n = days(t.due, today());
    return n < 0 ? "기한 " + (-n) + "일 지남" : n === 0 ? "오늘까지" : n <= 3 ? "D-" + n : String(t.due).slice(5).replace("-", "/") + "까지";
  }

  /* ---------- 지난 대화만 남았을 때 (2026-12-23 동욱 「챗도 없고 해왔던 테스트의 맥락도 없고 이상해」) ----------
     「새 대화」 · /new 로 지난 대화에 넣으면 지금 칸은 비고, 빈 안내만 보였다. 지금 대화가 비었고 지난 대화가 있으면 그 자리에
     그 대화의 때 · 내 말 · Brainy 답 · 남은 결정 · 최근 결과를 보이고 「원문 보기」 · 「이어서 하기」(입력칸에 채우기만 — 보내기는 내가).
     지난 대화 문서는 읽기만 한다(지우거나 옮기지 않음). 승인 카드가 있던 대화여도 여기서는 누를 단추를 만들지 않는다. */
  var PREV_OPEN = {};
  function pwPastOf(t) { var v = TALKS[t.key]; return v && Array.isArray(v.past) ? v.past.filter(function (p) { return p && Array.isArray(p.turns) && p.turns.length; }) : []; }
  function pwNowTurns(t) { return WT.cur() === pwTalkId(t) ? WT.turns() : ((TALKS[t.key] || {}).turns || []); }
  function pwPrevSum(p) {
    var L = p.turns, me = L.filter(function (x) { return x.role === "user"; }), ais = L.filter(function (x) { return x.role === "assistant"; }), ai = ais[ais.length - 1];
    var s = WT.state({ turns: L }, pwWait), rep = ai && ai.content ? WT.report(ai.content) : null;
    // 보관 시점에 대기 표시가 남아도 저장된 답과 보고서는 읽는다. 완료·승인 상태는 바꾸지 않는다.
    if (rep && rep.r && (ai.wait || ai.err)) {
      s.r = rep.r;
      s.dec = Array.isArray(s.r.decide) ? s.r.decide.filter(function (d) { return d && d.q; }) : [];
      s.ap = pwWait(ai.content);
    }
    var say = rep ? (rep.r && rep.r.say) || rep.say.replace(TTR.APV, "").trim() : "";
    return { from: (L[0] || {}).at || p.at, to: (L[L.length - 1] || {}).at || p.at, kept: p.at, me: me[me.length - 1], ai: ai, say: say,
      dec: s.dec || [], ap: !!s.ap, next: (s.r && s.r.next) || "", stop: s.k === "stop" ? s.why || "멈춤" : "", n: L.length };
  }
  function pwRaw(p) {
    return p.turns.map(function (x) {
      var tx = x.role === "user" ? String(x.content || "") : WT.report(x.content).say || (x.wait ? "(답을 받기 전에 멈춤)" : "");
      return '<div class="pp-t"><b>' + (x.role === "user" ? "나" : "✦ Brainy") + "</b> <span class=\"muted\">" + esc(WM.at(x.at)) + (x.wait || x.err ? " · 중단 시점까지 저장된 내용" : "") + '</span><div class="tx">' + esc(String(tx || "")) + "</div></div>";
    }).join("");
  }
  // 대화가 이미 진행 중일 때도 아래 「지난 대화」에서 글을 끝까지 읽을 수 있다.
  document.addEventListener("toggle", function (e) {
    var d = e.target;
    if (!d.open || !d.matches("#wt-past .in > details")) return;
    var t = curTask(), v = t && TALKS[t.key];
    var p = v && v.past && v.past[Array.prototype.indexOf.call(d.parentNode.children, d)];
    if (!p || !Array.isArray(p.turns) || WT.cur() !== t.key) return;
    d.querySelectorAll("p.small").forEach(function (el) { el.remove(); });
    if (!d.querySelector(".pp-t")) d.insertAdjacentHTML("beforeend", pwRaw(p));
  }, true);
  function pwPrev(t) {
    if (pwNowTurns(t).length) return "";
    var P = pwPastOf(t); if (!P.length) return "";
    var p = P[0], s = pwPrevSum(p), key = t.key;
    var files = pwMedia(t).filter(function (m) { return !WM.isLog(m); }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    var st = WM.steps(pwMedia(t)), lt = st[st.length - 1];
    var row = function (k, v, cls) { return v ? '<p class="pp-r' + (cls ? " " + cls : "") + '"><span class="pp-k">' + k + "</span><span>" + v + "</span></p>" : ""; };
    var cont = "지난 대화(" + WM.at(s.from) + (s.me ? " 「" + clip(s.me.content, 40) + "」" : "") + ")에서 이어서 해 줘." + (s.say ? " 그때 답: 「" + clip(s.say, 120) + "」" : "") +
      (s.dec.length ? " 남은 결정: " + s.dec.map(function (d) { return d.q; }).join(" / ") : "") + (s.ap ? " 승인을 기다리던 일은 다시 표로 보여 주고 내 승인을 받아." : "");
    return '<section class="pw-prev" aria-label="지난 대화 이어 보기">' +
      '<p class="pp-h"><b>지난 대화</b> <span class="muted">· ' + esc(WM.at(s.from)) + (s.to && WM.at(s.to) !== WM.at(s.from) ? " ~ " + esc(WM.at(s.to)) : "") + " · " + s.n + "마디 · " + esc(WM.at(s.kept)) + " 보관</span></p>" +
      row("내 말", s.me ? "「" + esc(clip(s.me.content, 90)) + "」" : "") +
      row(s.stop ? "저장된 답" : "Brainy 답", s.say ? esc(clip(s.say, 160)) : s.stop ? "■ " + esc(s.stop) : "") +
      row("✋ 남은 결정", s.ap ? "승인을 기다리던 일이 있어요 — 여기서는 승인하지 않아요" + (s.dec.length ? " · " : "") + esc(s.dec.map(function (d) { return d.q; }).join(" · ")) : esc(s.dec.map(function (d) { return d.q; }).join(" · ")), "pp-dec") +
      row("다음", esc(clip(s.next, 120))) +
      row("최근 결과", lt ? esc(clip([lt.time, lt.step].filter(Boolean).join(" · "), 90)) + (lt.next ? ' <span class="muted">· 다음 ' + esc(clip(lt.next, 60)) + "</span>" : "") : "") +
      (files.length ? '<div class="pp-f">' + WM.cards(files, "pwprev|" + key, 2, files) + (files.length > 2 ? '<p class="small muted">+' + (files.length - 2) + "개 — 「진행」 탭</p>" : "") + "</div>" : "") +
      '<div class="pp-b"><button type="button" class="btn primary" data-wt-fill="' + esc(cont) + '">이어서 하기</button></div>' +
      '<p class="pp-s">요약을 입력칸에 넣어요. 확인하고 보내세요.' + (P.length > 1 ? " 더 앞 대화 " + (P.length - 1) + "개는 아래 「지난 대화」." : "") + "</p>" +
      '<details class="pp-raw" data-pwraw="' + esc(key) + '"' + (PREV_OPEN[key] ? " open" : "") + "><summary>원문 보기 · " + s.n + "마디</summary>" + pwRaw(p) + "</details></section>";
  }
  // 초안이 있으면 덮어쓰지 않고 앞에 이어 보기 요약만 한 번 붙인다.
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".pw-prev [data-wt-fill]"), a = $("wt-in");
    if (!b || !a || !a.value.trim()) return;
    e.stopPropagation();
    var intro = b.dataset.wtFill;
    if (!a.value.startsWith(intro)) WT.fill(WT.cur(), intro + "\n" + a.value);
    else a.focus();
  }, true);
  document.addEventListener("toggle", function (e) { var d = e.target; if (d && d.matches && d.matches("details.pp-raw")) { var k = d.getAttribute("data-pwraw"); if (d.open) PREV_OPEN[k] = 1; else delete PREV_OPEN[k]; } }, true);

  /* 「진행」 탭의 기록 한 줄 — 칸이 다시 그려져도(동기화) 쓰던 글 · 초점을 되살린다 */
  var NOTE = {}, NOTE_F = "";
  document.addEventListener("input", function (e) { var k = e.target.getAttribute && e.target.getAttribute("data-note"); if (k) NOTE[k] = e.target.value; });
  document.addEventListener("focusin", function (e) { var k = e.target.getAttribute && e.target.getAttribute("data-note"); NOTE_F = k || ""; });
  document.addEventListener("focusout", function (e) { var el = e.target; if (!(el.getAttribute && el.getAttribute("data-note"))) return; setTimeout(function () { if (el.isConnected) NOTE_F = ""; }, 0); });   // 내가 떠난 것만 — 다시 그려져 떨어진 것은 되살린다
  if (window.MutationObserver) new MutationObserver(function () {
    var n = document.querySelector("#tbox .note[data-note]"); if (!n || n._pw) return;
    n._pw = 1; var k = n.getAttribute("data-note");
    if (NOTE[k] && !n.value) n.value = NOTE[k];
    if (NOTE_F === k && document.activeElement !== n && (!document.activeElement || document.activeElement === document.body)) { try { n.focus({ preventScroll: true }); } catch (x) {} }
  }).observe(document.getElementById("tbox") || document.body, { childList: true, subtree: true });
  /* 오른쪽 「진행」 — 완료 기준(✓ 끝 · 굵게 = 다음 · 누르면 볼트 노트에 체크) + 상태 + 기록 한 줄 */
  function stateSeg(t) {
    var st = pwBase(t), off = canWrite(t) ? "" : " disabled";
    return '<div class="seg stateseg" data-task="' + esc(t.key) + '" role="group" aria-label="상태 — 누르면 볼트 노트에">' + STATES.map(function (v) { return '<button type="button" data-v="' + v + '" aria-pressed="' + (st === v) + '"' + off + ">" + v + "</button>"; }).join("") + "</div>";
  }
  function pwTodo(t) {
    var c = crit(t), off = canWrite(t) ? "" : " disabled", nx = firstOpenCrit(t), anyPend = statePending(t) || (t.crit || []).some(function (k) { return critPending(t, k); }) || pendLogs(t).length > 0;
    var rows = (t.crit || []).map(function (k) {
      var d = critDone(t, k);
      return '<button type="button" data-crit="' + esc(t.key) + '" data-box="' + k.box + '" aria-pressed="' + d + '" class="' + (critPending(t, k) ? "pend" : "") + (k === nx ? " now" : "") + (k.sub ? " sub" : "") + '"' + off + '><span class="box" aria-hidden="true">' + (d ? "✓" : "") + '</span><span class="ct">' + mdt(k.t) + "</span></button>";
    }).join("");
    var logs = (t.log || []).map(function (l) { return "<span>" + md(l) + "</span>"; }).join("") + pendLogs(t).map(function (l) { return '<span class="p">넣는 중 · ' + esc(l.text) + "</span>"; }).join("");
    return '<div class="pw-todo">' + (pwReason(t) ? '<p class="wait-note">기다림 · ' + esc(pwReason(t)) + '</p>' : '') + '<h3>완료 기준 ' + c.n + "/" + (c.N || 0) + (anyPend ? ' <span class="pill pend">볼트에 넣는 중</span>' : "") + "</h3>" + meterHtml(c) +
      (rows ? '<div class="crit" role="group" aria-label="완료 기준 — 누르면 볼트 노트에 체크">' + rows + "</div>" : '<p class="small muted">노트에 「## 완료 기준」 체크 칸이 없어요. 대화 칸에서 「완료 기준 만들어 줘」라고 해요.</p>') +
      '<div class="lstate"><span class="small muted">노트 상태</span>' + stateSeg(t) + "</div>" +
      '<div class="addlog"><input class="note" data-note="' + esc(t.key) + '" placeholder="기록 한 줄 → 노트 로그에" maxlength="300" autocomplete="off" aria-label="기록 한 줄"' + off + '><button type="button" data-addlog="' + esc(t.key) + '"' + off + ">남기기</button></div>" +
      (logs ? '<div class="logs"><b>최근 로그</b>' + logs + "</div>" : "") + "</div>";
  }
  /* 오른쪽 「노트」 — 왜 이 태스크인가 · 다음 한 걸음 · 프로젝트 목표 · 노트 위치 */
  function pwNote(t) {
    var p = proj(t.project);
    return '<div class="pw-note" data-learnpick data-pxscope="' + esc("pw:" + (t.key || t.name)) + '" data-learntitle="' + esc(t.name) + '" data-learnsrc="' + esc("태스크 · " + t.name) + '">' + (t.why ? '<section class="panel nb"><h3>왜 이게 다음 한 걸음인가</h3><p>' + md(t.why) + "</p></section>" : "") +
      (t.next ? '<section class="panel nb"><h3>다음 한 걸음 (노트)</h3><p>' + md(t.next) + "</p></section>" : "") +
      (p ? '<section class="panel nb"><h3>프로젝트 「' + esc(p.name) + '」</h3>' + (p.deliverable ? "<p><b>끝났다고 말할 결과</b> " + esc(p.deliverable) + "</p>" : "") + (p.about ? '<p class="muted">' + esc(p.about) + "</p>" : "") + '<p><a href="#p/' + enc(p.name) + '">이 프로젝트 태스크 모두 →</a></p></section>' : "") +
      '<section class="panel nb"><h3>정보</h3><ul>' + (t.estimate ? "<li>예상 " + esc(t.estimate) + "</li>" : "") + (t.due ? "<li>기한 " + esc(t.due) + "</li>" : "") + (t.owner ? "<li>담당 " + esc(t.owner) + "</li>" : "") + (t.created ? "<li>만든 날 " + esc(t.created) + "</li>" : "") +
      "<li>정본 볼트 <code>3_Action/" + (t.archived ? "39_보관" : "32_태스크") + "/T-" + esc(t.name) + ".md</code></li></ul></section></div>";
  }
  /* 승인 카드 — Brainy 답 끝의 ```approve 블록(task-talk-rules.js 한 곳). 광고 실습 과 대화면 그 앱과 같은 단추 말 */
  function pwWait(text) { return TTR.wait(text); }
  function pwDeco(text, last) { return TTR.approve(text, last, curTalkAd() ? TTR.BTN.ad : TTR.BTN.pw); }
  function curTalkAd() { var id = String(WT.cur() || ""); return id.indexOf("ad.talk/") === 0; }

  /* ---------- 오늘 첫 화면 — ✋ 내 차례 · ● 지금 하는 것 · 📋 맡긴 것 (광고 실습 adBoard 와 같은 셈).
     모든 태스크의 대화(pw.talk/<key>)를 읽어 WT.state 로 상태를 낸다. 「봤어요」는 pw.talk/_seen 한 문서(key → 본 시각). ---------- */
  var TALKS = {}, SEENS = {};
  function pwTalk(t) { return WT.cur() === pwTalkId(t) && WT.turns().length ? { turns: WT.turns() } : (t.ad && pwAdChats[TaskWait.doc(t)]) || TALKS[t.key] || null; }
  function clip(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function pwExpect(t) {
    var k = firstOpenCrit(t), v = pwTalk(t), me = ((v && v.turns) || []).filter(function (y) { return y.role === "user"; }).pop();
    if (me && !/진행|다음 단계|해 ?줘|만들|보고서|이어서|승인/.test(me.content || "") || me && /읽기만|만들지 말|설명|\?$/.test(String(me.content || "").trim()))
      return "질문이라 답만 와요 — 결과 폴더에 새 파일은 안 생겨요";
    return k ? "완료 기준 「" + clip(String(k.t).replace(/\*\*|`/g, ""), 48) + "」을 채울 초안·표가 결과 폴더에 생기고, 답 끝에 바로 갈 길 · 볼 것 · 정할 것 카드가 와요"
      : "완료 기준을 다 채웠어요 — 결과 폴더에 「보고서」가 생겨요";
  }
  function pwSt(t) { return WT.state(pwTalk(t), pwWait); }
  function pwLive(t) { return (WT.live() || {})[t.key] || null; }
  function pwTag(t) { var s = pwSt(t); return pwLive(t) || s.k === "run" ? '<span class="st run">● 하는 중</span>' : s.k === "mine" ? '<span class="st mine">✋ 내 차례</span>' : ""; }
  function pwOpenTalk(t) { location.hash = "#t/" + enc(t.name); setTimeout(function () { WT.fill(pwTalkId(t), "", { view: true }); WT.mount(); }, 60); }
  function pwFill(t, text) { location.hash = "#t/" + enc(t.name); setTimeout(function () { WT.fill(pwTalkId(t), text, { send: false }); WT.mount(); }, 60); }
  function pwSeen(key) { if (!DB) return; SEENS[key] = new Date().toISOString(); DB.doc("pw.talk/_seen").set(JSON.parse(JSON.stringify(SEENS))).catch(function () { toast("「봤어요」를 저장하지 못했어요 — 인터넷을 봐 주세요."); }); pwBoard(); }
  function pwFind(t, f) { var n = String(f || "").split("/").pop(); return pwMedia(t).filter(function (m) { return String(m.p).split("/").pop() === n; })[0] || null; }
  var PILL = { run: ["● 하는 중", "run"], mine: ["✋ 내 결정 기다림", "mine"], done: ["✓ 끝남", "done"], stop: ["■ 멈춤", "stop"] };
  function pill(k, extra) { var p = PILL[k] || ["", ""]; return '<span class="st ' + p[1] + '">' + p[0] + (extra ? " · " + esc(extra) : "") + "</span>"; }
  function pwMine() {
    var out = [];
    TASKS.forEach(function (t) {
      if (pwReason(t)) return;
      var s = pwSt(t), seen = SEENS[t.key] || "", head = '<span class="tn">' + esc(t.name) + '</span> <span class="small muted">· ' + esc(t.project || "") + "</span>";
      if (s.k === "mine" && s.ap) {
        var m = TTR.APV.exec(s.ai.content || ""), tm = m && /^\s*제목\s*[:：]\s*(.+)$/m.exec(m[1]);
        out.push({ at: s.ai.at, h: '<div class="mi ap"><p class="mh">⚠ 승인 — ' + esc(tm ? tm[1] : "밖으로 나가는 일") + '</p><p class="ms">' + head + '</p><div class="ma"><button type="button" class="btn primary" data-pwopen="' + esc(t.key) + '">승인 카드 보기</button></div></div>' });
      }
      s.dec.forEach(function (d) {
        out.push({ at: s.ai.at, h: '<div class="mi"><p class="mh">✋ ' + (d.do ? "할 것" : "정할 것") + ' — ' + esc(d.q) + '</p><p class="ms">' + head + ((d.pick || []).length ? " · 하나를 누르면 그 태스크 대화 칸에 채워져요(보내기는 내가)." : " · 고를 것은 작업실 대화의 답 아래에 있어요.") + "</p>" +
          '<div class="ma">' + (d.pick || []).map(function (o) { return '<button type="button" class="chip" data-pwpick="' + esc(t.key) + "|" + esc(d.q + " — " + o + (d.do ? "" : "(으)로 할게.")) + '">' + esc(o) + "</button>"; }).join("") + '<button type="button" class="btn' + ((d.pick || []).length ? "" : " primary") + '" data-pwopen="' + esc(t.key) + '">' + ((d.pick || []).length ? "대화에서 보기" : d.do ? "대화에서 보기" : "작업실에서 고르기 →") + "</button></div></div>" });
      });
      var rv = (s.k === "mine" || s.k === "done") && s.ai && String(s.ai.at) > seen ? s.rv : [];
      var rep = WM.report(pwMedia(t)), newRep = rep && WM.toDate(rep.at) && (!seen || WM.toDate(rep.at) > WM.toDate(seen)) && !rv.some(function (v) { return /보고서/.test(v.file); });
      if (rv.length || newRep) {
        var F = rv.map(function (v) { return { m: pwFind(t, v.file), v: v }; }); if (newRep) F.push({ m: rep, v: { file: "보고서.md", look: "태스크를 끝낸 보고서 — 완료 기준 대조를 봐요" } });
        var M = F.map(function (x) { return x.m; }).filter(Boolean);
        out.push({ at: (s.ai && s.ai.at) || rep.at, h: '<div class="mi"><p class="mh">👀 볼 것 ' + F.length + '개</p><p class="ms">' + head + "</p>" + F.map(function (x) {
          return '<div class="mv">' + (x.m ? WM.cards([x.m], "pwmine|" + t.key, 1, M) : '<span class="small muted">「' + esc(String(x.v.file).split("/").pop()) + "」 — 미리보기는 몇 초 뒤 떠요</span>") + (x.v.look ? '<p class="small">' + esc(x.v.look) + "</p>" : "") + "</div>"; }).join("") +
          '<div class="ma"><button type="button" class="btn" data-pwseen="' + esc(t.key) + '">봤어요 ✓</button><button type="button" class="btn" data-pwopen="' + esc(t.key) + '">작업실에서 보기</button></div></div>' });
      }
      if (s.k === "stop" && s.ai && String(s.ai.at) > seen && Date.now() - (+WM.toDate(s.ai.at) || 0) < 3 * 864e5)
        out.push({ at: s.ai.at, h: '<div class="mi"><p class="mh">■ 멈췄어요 — ' + esc(s.why || "") + '</p><p class="ms">' + head + " · 맡긴 말: 「" + esc(clip(s.me.content, 40)) + "」</p>" +
          '<div class="ma"><button type="button" class="btn primary" data-pwresume="' + esc(t.key) + '">이어서 해 줘</button><button type="button" class="btn" data-pwseen="' + esc(t.key) + '">그만둘게요</button></div></div>' });
    });
    out.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    // 기한 지난 태스크 — Brainy 일 뒤에 한 칸으로 (UI·UX 설계 1차). 「새 기한 정하기」는 그 태스크 대화 칸에 말을 채운다(보내기는 내가)
    var od = TASKS.filter(function (t) { return isOpen(t) && t.due && days(t.due, today()) < 0; }).sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); });
    var od1 = od.filter(function (t) { return !t.ad; })[0];   // 광고 실습 과는 그 앱이 말을 받지 않는다 — 이 앱 태스크에만 말 채우기 (app-verifier 2026-12-09 1번)
    if (od.length) out.push({ at: "", h: '<div class="mi"><p class="mh">⏰ 기한 지난 태스크 ' + od.length + '</p><p class="ms">' + od.slice(0, 4).map(function (t) { return '<a href="' + tHref(t) + '">' + esc(t.name) + "</a> " + esc(String(t.due).slice(5).replace("-", "/")); }).join(" · ") + (od.length > 4 ? " 외 " + (od.length - 4) + "개" : "") + "</p>" +
      '<div class="ma">' + (od1 ? '<button type="button" class="btn" data-pwpick="' + esc(od1.key) + "|" + esc("기한(" + od1.due + ")이 지났어. 노트와 로그를 보고 지금 어디까지 왔는지, 새 기한을 언제로 할지 제안해 줘.") + '">새 기한 정하기 — ' + esc(clip(od1.name, 16)) + "</button>" : "") +
        od.filter(function (t) { return t.ad; }).slice(0, 2).map(function (t) { return '<a class="btn" href="' + tHref(t) + '">광고 실습에서 열기 — ' + esc(clip(t.name, 14)) + "</a>"; }).join("") + "</div></div>" });
    return out;
  }
  function pwDoing() {
    var L = [];
    TASKS.forEach(function (t) {
      var s = pwSt(t), lv = pwLive(t), here = !!lv;
      if (!here && s.k !== "run") return;
      var st = here ? lv.st : (s.ai.steps || []), t0 = here ? lv.t0 : +WM.toDate(s.ai.at), last = st[st.length - 1];
      var nowTx = last ? WT.act(last, true) : here && lv.doing ? lv.doing : "맥이 받아 준비하는 중";
      L.push('<div class="dg"><p class="dh"><span class="dot" aria-hidden="true"></span><b>' + esc(t.name) + '</b><span class="clk" data-t0="' + t0 + '"></span></p>' +
        '<p class="dn">지금: <b>' + esc(nowTx) + "</b>" + (st.length ? ' <span class="muted">· 동작 ' + ((here && lv.n) || s.ai.nsteps || st.length) + "개째</span>" : "") + "</p>" +
        (st.length > 1 ? '<ol class="ds">' + st.slice(0, -1).slice(-3).map(function (x) { return "<li>✓ " + esc(WT.act(x, false)) + "</li>"; }).join("") + "</ol>" : "") +
        '<p class="small">맡긴 말: 「' + esc(clip((s.me || {}).content || "", 50)) + '」</p><p class="dx"><b>끝나면</b> ' + esc(pwExpect(t)) + '</p><a class="btn" href="' + tHref(t) + '">작업실에서 보기 →</a></div>');
    });
    return L;
  }
  function pwAsks() {
    var L = [];
    TASKS.forEach(function (t) {
      var v = pwTalk(t), T2 = (v && v.turns) || [], last = pwSt(t);
      T2.forEach(function (x, i) {
        if (x.role !== "user") return;
        var nx = -1; for (var j = i + 1; j < T2.length; j++) { if (T2[j].role === "user") { nx = j; break; } }
        var ai = T2.slice(i + 1, nx < 0 ? T2.length : nx).filter(function (y) { return y.role === "assistant"; })[0], k, why = "";
        if (pwLive(t) && nx < 0) k = "run";
        else if (!ai) { k = "stop"; why = "답 없음"; }
        else if (ai.wait) { if (Date.now() - (+WM.toDate(ai.at) || 0) < WT.RUN_MAX) k = "run"; else { k = "stop"; why = "화면이 닫힘"; } }
        else if (ai.err) { k = "stop"; why = /멈췄어요/.test(ai.content || "") ? "내가 멈춤" : "오류"; }
        else { k = nx < 0 && last.k === "mine" ? "mine" : "done"; if (k === "done" && TTR.dangling(ai.content)) why = "결과 미확인 — 「하는 중」 말로 끝남"; }
        var from = WM.toDate(x.at), to = nx < 0 ? null : WM.toDate(T2[nx].at);
        var made = pwMedia(t).filter(function (m) { var d = WM.toDate(m.at); return !WM.isLog(m) && d && from && d >= from - 5000 && (!to || d < to); });
        var say = ai && !ai.wait ? (WT.report(ai.content).r || {}).say || "" : "";
        L.push({ at: x.at, h: '<li><span class="when">' + esc(WM.at(x.at)) + '</span><div class="ab"><p><span class="tn">' + esc(clip(t.name, 28)) + "</span> 「" + esc(clip(x.content, 60)) + "」</p>" +
          '<p class="small">' + pill(k, why) + (say ? ' <span class="muted">' + esc(clip(say, 60)) + "</span>" : "") + (made.length ? ' <span class="muted">· 만든 것 ' + made.length + "</span>" : "") + (ai && ai.secs ? ' <span class="muted">· ' + esc(WT.mmss(ai.secs)) + " 걸림</span>" : "") + "</p></div>" +
          '<button type="button" class="btn sm" data-pwopen="' + esc(t.key) + '">' + (k === "mine" ? "답하러 가기" : k === "run" ? "보러 가기" : "작업실에서 보기") + "</button></li>" });
      });
    });
    return L.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }
  function pwBoard() {
    if (!D) return;
    var top = $("pw-top"), asks = $("pw-asks"), dg = $("pw-doing"); if (!top || !asks || !dg) return;
    var M = pwMine(), Dg = pwDoing(), A = pwAsks(), lastDone = A[0];
    var h = '<section class="panel admine' + (M.length ? " on" : "") + '" aria-label="내 차례"><h2>✋ 내 차례' + (M.length ? " · " + M.length : "") + "</h2>" +
      (M.length ? M.map(function (x) { return x.h; }).join("") : '<p class="small muted">지금 Brainy가 나를 기다리는 일이 없어요. 승인 · 정할 것 · 볼 것이 생기면 여기 맨 위에 떠요.</p>') + "</section>";
    if (top._h !== h) { top.innerHTML = h; top._h = h; }
    var g = Dg.length ? '<section class="panel addoing" aria-label="지금 하는 것"><h2>● 지금 하는 것 · ' + Dg.length + "</h2>" + Dg.join("") + "</section>"
      : '<section class="panel addoing idle" aria-label="지금 하는 것"><h2>● 지금 하는 것</h2><p class="small muted">없음' + (lastDone ? " · 마지막으로 맡긴 일 " + esc(WM.at(lastDone.at)) : " — ▶ 를 누르면 Brainy가 맥에서 하는 일이 여기 떠요.") + "</p></section>";
    if (dg._h !== g) { dg.innerHTML = g; dg._h = g; }
    dg.querySelectorAll(".clk[data-t0]").forEach(function (e) { var c = WT.clock(Math.round((Date.now() - +e.getAttribute("data-t0")) / 1000)); if (e.textContent !== c) e.textContent = c; });   /* 시계 글만 매초 — 칸은 바뀐 때만 다시 그린다(2026-12-28 · 앱 규칙 「만들 때」 38) */
    var n = 5, a = '<section class="panel adasks" aria-label="맡긴 것"><h2>📋 맡긴 것' + (A.length ? " · " + A.length : "") + "</h2>" +
      (A.length ? '<ol class="asks">' + A.slice(0, n).map(function (x) { return x.h; }).join("") + "</ol>" + (A.length > n ? '<details><summary class="small">앞에 맡긴 것 ' + (A.length - n) + '개 더</summary><ol class="asks">' + A.slice(n).map(function (x) { return x.h; }).join("") + "</ol></details>" : "")
        : '<p class="small muted">아직 맡긴 일이 없어요. 「오늘 할 태스크」에서 ▶ 를 누르면 여기 시각 · 내 말 · 상태 · 결과가 쌓여요.</p>') + "</section>";
    if (asks._h !== a) { var dd = asks.querySelector(".adasks details"), op = !!(dd && dd.open); asks.innerHTML = a; asks._h = a; if (op && asks.querySelector(".adasks details")) asks.querySelector(".adasks details").open = true; }
  }
  function pwBoardTick() { if (!document.hidden && D && view() === "today" && (WT.busy() || TASKS.some(function (t) { return pwSt(t).k === "run"; }))) pwBoard(); }
  setInterval(pwBoardTick, 1000); document.addEventListener("visibilitychange", pwBoardTick);   /* 안 보이는 창은 쉬고 돌아오면 바로 (2026-12-28) */
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-pwopen]"); if (o) { var t = tByKey(o.getAttribute("data-pwopen")); if (t) pwOpenTalk(t); return; }
    var p = e.target.closest("[data-pwpick]"); if (p) { var v = p.getAttribute("data-pwpick"), k = v.indexOf("|"), pt = tByKey(v.slice(0, k)); if (pt) pwFill(pt, v.slice(k + 1)); return; }
    var s = e.target.closest("[data-pwseen]"); if (s) { pwSeen(s.getAttribute("data-pwseen")); return; }
    var r = e.target.closest("[data-pwresume]"); if (r) { var rt = tByKey(r.getAttribute("data-pwresume")); if (rt) pwGo(rt, "멈춘 곳부터 이어서 해 줘."); return; }
  });
