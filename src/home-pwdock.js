  /* ---------- 🛠 작업실 — 프로젝트 탭 안에서 프로젝트 작업실(pw/)로 바로 일한다 (2026-12-24 동욱 「프로젝트 작업실과 브레이홈을 그냥 합쳐도 되겠는데 그냥 브레이니홈의 탭에서 일할수 있게 합쳐」).
     작업실 구현은 pw/ 한 벌 그대로(같이 하기 대화 · 진행 · 결과 · 교과서 · 오늘에 담기 링크 · 광고 실습 과 예외). 홈은 주소 #work/pw/<작업실 주소>(인코딩 그대로)를 받아
     #app 바로 뒤의 늘 붙어 있는 틀(#pw-dock)에 ../pw/?embed=1#<작업실 주소> 로 띄운다. 작업실 쪽 머리 글은 src/pw-embed.js.
     · 틀은 한 번 만들면 지우지 않는다 — #app 은 그릴 때마다 통째로 바뀌므로 그 안에 두면 다시 불러와 쓰던 글 · 스크롤 · 작업실 기록이 날아간다.
       다른 탭 · 단계별 보기에 다녀오면 숨겼던 틀을 그대로 다시 보인다.
     · 주소 맞추기(뒤로/앞으로 한 번 = 한 걸음 · 기록은 홈 한 곳): 홈 주소가 바뀌면(링크 · 탭 · 뒤로/앞으로) 틀 주소를 바꿔 적고(replace — 기록 안 늘림),
       작업실 안에서 움직이면 틀은 바꿔 적고(pw-embed.js) 홈 주소를 한 칸 쌓는다(pushState). 그래서 홈 위 ← → (app-nav.js 의 navigation.canGoBack/Forward)와
       브라우저 뒤로가 같은 기록 하나를 본다(2026-12-25 검수 — 틀이 따로 기록을 쌓던 때는 뒤로 뒤 「앞으로」가 흐려지고, #work/pw 로 바로 와 움직인 뒤 「뒤로」가 #work 로 갔다).
       Navigation API 가 없어 틀이 기록을 쌓은 경우(쌓아 달라는 표시 없음)만 예전처럼 홈 주소를 바꿔 적는다. 바뀐 쪽이 늘 맞고 다른 쪽이 따라간다.
     · 높이: 틀 윗선부터 아래 탭 줄 바로 위까지 — 작업실의 대화 칸 맞춤(fit)이 그 높이 안에서 돈다.
       태스크 · 교과서 한 장을 여는 동안(작업 모드 · body.pwwork)은 혼자 쓰던 작업실 · 강의 · 광고 실습의 작업 모드처럼 아래 탭 줄을 숨기고(폰은 보기 줄도) 화면 끝까지 —
       대화 칸 높이를 지킨다(2026-12-23 「대화창이 너무 좁아」 기준 · tests/home/pwdock.mjs 7). 돌아가기는 위 ← · 작업실 안 「←」.
     · 옛 주소 ../pw/#t/<이름> · #p/… · #b/… 는 작업실이 혼자 열릴 때 같은 자리의 #work/pw/… 로 넘긴다. ---------- */
  /* want — 홈이 틀에 「여기로 가」 하고 아직 틀이 그 자리라고 알려 오지 않은 작업실 주소(null = 기다리는 것 없음).
     그 사이에 온 다른 주소 알림은 홈이 바꾸기 전 틀이 보낸 늦은 알림이라 무시한다(뒤로를 빨리 눌러도 홈 주소가 되돌아가지 않게). */
  var PWD = { el: null, fr: null, ready: false, want: null, wantAt: 0 };
  function pwWant(sub) { PWD.want = sub; PWD.wantAt = Date.now(); }
  /* 홈 주소 → 작업실 주소(# 뒤, 인코딩 그대로). 작업실 탭이 아니면 null, 작업실 첫 화면(오늘)은 "" */
  function pwSub(h) { var m = /^#work\/pw(?:\/(.*))?$/.exec(h == null ? String(location.hash || "") : h); return m ? (m[1] || "") : null; }
  function pwSubOf(fh) { var x = String(fh || "").replace(/^#/, ""); return x === "today" ? "" : x; }   /* 작업실 주소 → 홈 쪽 꼬리 */
  function pwHome(sub) { return "#work/pw" + (sub ? "/" + sub : ""); }
  function pwFrameHash(sub) { return "#" + (sub || "today"); }
  function pwFrameNow() { try { var w = PWD.fr.contentWindow; return w && /\/pw\//.test(w.location.pathname) ? pwSubOf(w.location.hash) : null; } catch (e) { return null; } }
  function pwDockShow(sub) {
    if (!PWD.el) {
      PWD.el = document.createElement("div"); PWD.el.id = "pw-dock"; PWD.el.className = "pw-dock";
      app.parentNode.insertBefore(PWD.el, app.nextSibling);
    }
    if (!PWD.fr) {
      var f = PWD.fr = document.createElement("iframe");
      f.title = "프로젝트 작업실"; f.setAttribute("allow", "clipboard-read; clipboard-write; microphone");
      f.addEventListener("load", function () { PWD.ready = true; pwDockSync(); });
      pwWant(sub); f.src = "../pw/?embed=1" + pwFrameHash(sub);
      PWD.el.appendChild(f);
    } else if (PWD.ready) {
      var now = pwFrameNow();
      if (now !== sub) { pwWant(sub); try { var w = PWD.fr.contentWindow; w.location.replace(w.location.href.split("#")[0] + pwFrameHash(sub)); } catch (e) { PWD.fr.src = "../pw/?embed=1" + pwFrameHash(sub); } }
    }
    PWD.el.hidden = false; document.body.classList.add("pwdock");
    pwMode(sub);
  }
  function pwDockHide() { if (PWD.el) PWD.el.hidden = true; document.body.classList.remove("pwdock", "pwwork"); }
  /* 작업 모드(태스크 · 교과서 한 장) — 아래 탭 줄을 숨기고 높이를 다시 잰다 */
  function pwMode(sub) { document.body.classList.toggle("pwwork", /^[tb]\//.test(sub || "")); pwDockFit(); }
  /* 다 그린 뒤 — 홈 주소가 작업실이면 틀을 그 자리로, 아니면 숨김(틀은 그대로 둔다) */
  function pwDockSync() { var sub = S.tab === "work" ? pwSub() : null; if (sub == null) pwDockHide(); else pwDockShow(sub); }
  function pwDockFit() {
    var d = PWD.el; if (!d || d.hidden) return;
    var tabs = document.querySelector("nav.tabs"), r = tabs && tabs.getClientRects().length ? tabs.getBoundingClientRect() : null;
    var bottom = r && r.top > 0 ? r.top : innerHeight, top = d.getBoundingClientRect().top + (window.scrollY || 0);
    var h = Math.max(360, Math.round(bottom - top - (r ? 6 : 0))) + "px";
    if (d.style.height !== h) d.style.height = h;
  }
  window.addEventListener("resize", function () { requestAnimationFrame(pwDockFit); });
  /* 작업실 안에서 움직임 → 홈 주소를 바꿔 적기. 홈이 작업실 탭을 보고 있을 때만(다른 탭에 있는데 늦게 온 알림은 무시) */
  window.addEventListener("message", function (e) {
    if (!PWD.fr || e.source !== PWD.fr.contentWindow || e.origin !== location.origin) return;
    var m = e.data || {}; if (m.type !== "pw-embed") return;
    if (location.hash !== lastHash) return;   /* 홈 주소가 막 바뀌고 아직 안 그림 — 곧 홈이 틀을 그 자리로 보낸다 */
    var cur = pwSub(); if (cur == null || S.tab !== "work") return;
    var sub = pwSubOf(m.hash);
    if (sub !== pwFrameNow()) return;   /* 틀이 지금 있는 자리와 다른 알림 = 늦게 온 옛 알림 */
    if (m.push) PWD.want = null;   /* 작업실 안에서 새로 누른 이동 — 홈이 보낸 자리보다 나중 일이라 그대로 따른다 */
    else if (PWD.want != null) {
      if (sub === PWD.want) PWD.want = null;
      else if (Date.now() - PWD.wantAt < 3000) return;   /* 늦은 알림 — 홈이 보낸 자리로 가는 중 */
      else PWD.want = null;
    }
    if (sub === cur) return;
    try {
      var u = location.pathname + location.search + pwHome(sub);
      if (m.push) { if (window.ANAV) window.ANAV.save(); history.pushState(null, "", u); } else history.replaceState(null, "", u);
      lastHash = location.hash; lastRenderSig = renderSig();
    } catch (x) {}
    pwMode(sub);
  });
  /* 프로젝트 탭 머리 — 업무 윗줄 하나(1단 진행 · 프로젝트 · 제안, 2단 단계별 보기 · 모든 태스크 · 🛠 작업실 — 2026-12-30 옛 보기 고르기 줄을 2단에 합침). 태스크를 여는 동안(pwwork)은 윗줄을 숨겨 대화 높이를 지킨다(home-pwdock.css). 작업실 자체 전환(오늘 · 프로젝트 · ←)은 틀 안에 있다 */
  function pwDockHead() { return '<div class="pw-head">' + secBar(secCur()) + "</div>"; }

  /* ---------- 💬 톡방 — 홈 어디서든(오늘 · 업무 · 프로젝트) 태스크를 누르면 그 일의 방 하나([대화 | 진행 | 노트] = 작업실 그 태스크)에서 바로 진행
     (2026-12-27 동욱 「그냥 브레이니홈에서 바로진행하게 통합 제대로해 . 프로젝트 앱처럼 이렇게 자체 톡방에서 진행되고 이런 직관적 ui로 볼수 있도록」).
     전엔 같은 일의 대화가 홈 대화창(#sheet)과 작업실 두 곳으로 갈렸다. 이제 방이 있는 일은 방으로만, 방이 없는 것(작업실 목록에 없는 옛 일 · 강의 · 결정)만 홈 대화창으로.
     홈 대화창에서 이미 나눈 말과 업무 판의 지금 상태는 BR_ROOM 으로 방에 넘긴다(같은 출처 틀이라 서버에서 다시 받지 않음 · 읽기만). ---------- */
  /* 그 태스크의 방 주소 — 작업실 자료에서 그 일을 찾았을 때만, 아니면 "". 자료를 읽기 전 · 못 읽었을 때는 없는 방으로 보내지 않고 예전 대화 단추를 둔다(읽으면 다시 그려진다).
     광고 실습 과와 이어진 일도 방이 있다 — 홈 틀 안 작업실이 그 과 대화(ad.talk/<과>)로 연다(2026-12-27 동욱 「이런 태스크를 직접 진행하는 거는 브레인이홈 프로젝에서」 · pw-talk.js pwTalkId).
     광고 실습 앱 단추(goBtn)는 옆에 그대로 남는다(교과서 · 진행 결과를 볼 때) */
  function roomOf(t) {
    if (!t) return "";
    if (!S.pw) { pwLoad(); return ""; }
    return !pwOf(t) ? "" : pwHref(t);
  }
  /* 앱 단추(goBtn)가 같은 방으로 가는가 — 같은 곳 단추 둘을 나란히 두지 않게 */
  function roomDup(ta, t) { var r = roomOf(t); return !!r && !appWait(t) && !!ta && appHref(ta.app, t) === r; }
  /* 진행할 곳이 다른 앱(관제 · 촬영실 …)인 일 — 앱 단추 옆에 방도 */
  function roomSide(ta, t) { var r = roomOf(t); return r && !appWait(t) && !roomDup(ta, t) ? '<a class="btn" href="' + esc(r) + '">💬 톡방</a>' : ""; }
  /* 앱 단추가 갈 곳이 작업실 태스크인데 작업실 목록에 그 일이 없는가(자료를 읽은 뒤에만 안다) */
  function pwListed() { return !!(S.pw && Object.keys(S.pw.by).length); }   /* 목록이 통째로 비었으면 「없는 일」이 아니라 「모름」 */
  function roomGone(ta, t) { return !!(t && pwListed() && !pwOf(t) && ta && !appWait(t) && appHref(ta.app, t) === pwHref(t)); }
  /* 프로젝트가 같은가 — 줄임 이름 · 띄어쓰기만 다른 것은 같은 것(projOf) */
  function sameProj(a, b) {
    a = String(a || "").trim(); b = String(b || "").trim(); if (a === b) return true; if (!a || !b) return false;
    var p = projOf(a), q = projOf(b); return !!p && !!q && p.name === q.name;
  }
  /* 업무 판 항목(home-ops-view.js)이 가리키는 태스크 이름 — 짝 태스크(이름 + 프로젝트)가 먼저, 없으면 맥이 준 작업실 태스크 주소.
     주소가 있어도 업무에 적힌 프로젝트가 그 방의 프로젝트와 다르면 "" — 제목만 같은 남의 일을 잇지 않는다(작업실 자료를 읽어야 안다) */
  function roomNameOfOps(x) {
    if (!x || x.kind !== "task") return "";
    var t = opsTaskOf(x); if (t) return t.title;
    var ad = /\/ad\/(?:\?[^#]*)?#book\/([A-Za-z]{1,3}\d{1,3})$/.exec(String(x.href || ""));   /* 광고 실습 과로 가는 업무(맥이 ../ad/#book/<과>) — 작업실에서 그 과를 이어 둔 태스크(2026-12-27 · 실제 판의 광고 업무가 이 꼴) */
    if (ad) { var q = S.pw ? Object.keys(S.pw.by).map(function (k) { return S.pw.by[k]; }).filter(function (y) { return y && String(y.ad || "") === ad[1] && (!String(x.project || "").trim() || sameProj(x.project, y.project)); }) : [];
      return q.length === 1 ? q[0].name : ""; }   /* 둘 이상이면 고르지 않는다 */
    var m = /\/pw\/(?:\?[^#]*)?#t\/([^\/?#]+)$/.exec(String(x.href || "")); if (!m) return "";
    var p = null; try { p = pwByName(decodeURIComponent(m[1])); } catch (e) { return ""; }
    return p && (!String(x.project || "").trim() || sameProj(x.project, p.project)) ? p.name : "";
  }
  function roomOfOps(x) { var n = roomNameOfOps(x); return n ? roomOf({ key: tkey(n), title: n }) : ""; }
  /* 이 방의 업무 판 항목들 */
  function roomItems(name) {
    var k = nfKey(name);
    return (S.ops && S.ops.ok ? S.ops.items || [] : []).filter(function (x) { var n = roomNameOfOps(x); return !!n && nfKey(n) === k; });
  }
  /* 넘길 업무 — 확정 전인 것이 딱 하나일 때만. 둘 이상이면 아무거나 고르지 않는다(업무 자세히에서 직접) */
  function roomHand(name) { var L = roomItems(name).filter(function (x) { return x.state !== "accepted"; }); return L.length === 1 ? L[0] : null; }
  /* 길어져 앞 쪽 문서(chatold/<쪽 id> · 한 번 쓰고 안 바뀜 — brainy-home.html chatShelve)로 옮긴 말 — 방을 열 때 한 번씩만 받고, 오면 방을 다시 그린다 */
  var oldPg = {};
  function roomOldTurns(r) {
    var out = [];
    (Array.isArray(r.old) ? r.old : []).forEach(function (p) {
      if (oldPg[p]) { out = out.concat(oldPg[p]); return; }
      if (!window.BRAINY || !window.BRAINY.fetch) return;
      oldPg[p] = [];
      window.BRAINY.fetch("chatold/" + p).then(function (d) { oldPg[p] = (d && Array.isArray(d.turns)) ? d.turns : []; roomPing(); }, function () { delete oldPg[p]; });
    });
    return out;
  }
  window.BR_ROOM = {
    /* 홈 대화창에서 이 일로 나눈 말 — 오래된 것부터 [{ role, content, at }]. 판에 있는 업무의 대화는 그 업무가 이 방 것일 때만 */
    past: function (name) {
      var k = nfKey(name), ids = roomItems(name).map(function (x) { return x.id; }), out = [];
      (S.threads || []).filter(function (r) {
        if (!(r.turns || []).length) return false;
        if (r.ops && S.ops && S.ops.ok && OPS.itemOf(S.ops, r.ops)) return ids.indexOf(r.ops) >= 0;
        if (!r.task || nfKey(r.task) !== k) return false;
        if (!r.ops || !r.project) return true;   /* 태스크로 바로 연 대화는 이름이 곧 그 일 */
        var p = pwByName(name), t = taskByKey(name); return sameProj(r.project, p && p.project) || sameProj(r.project, t && t.proj);   /* 판에서 빠진 업무의 대화 — 적힌 프로젝트가 이 방과 같을 때만 */
      }).slice().sort(function (a, b) { return String(a.updatedAt || "") < String(b.updatedAt || "") ? -1 : 1; })
        .forEach(function (r) { roomOldTurns(r).concat(r.turns).forEach(function (u) { if (u && u.content) out.push({ role: u.role, content: String(u.content), at: u.at || r.updatedAt || "" }); }); });
      return out;
    },
    /* 업무 판의 지금 값(막힌 이유 · 정할 것 · 다음 걸음) — 홈 대화창 맥락에서 머리말과 「넘기기」 안내만 뺀 것 */
    ctx: function (name) {
      var L = roomItems(name), hub = typeof thCtx === "function" ? thCtx(name) : "";   /* 💬 업무 대화 분류 — 전문방 · 스킬 · 팀 지침 · 검수 자리 · 같은 일 번호(home-talkhub.js) */
      var ops = L.length ? ["[홈 업무 판의 지금 값 — 참고 자료. 태스크 노트와 다르면 노트가 맞다]"].concat(L.map(function (x) { return opsChatCtx(x.id).split("\n").slice(1).filter(function (l) { return l.indexOf("- 지킬 것:") !== 0; }).join("\n"); })).join("\n") : "";
      return [ops, hub].filter(Boolean).join("\n");
    },
    /* 방 머리 맥락 띠 — 전문방 · 내 확인(결재 한 장으로) · 검수 · 시각자료 자리(보기만). 틀 안 주소라 홈 주소는 ../home/#… 로 */
    hub: function (name) {
      var r = typeof thRowOf === "function" ? thRowOf(name) : null; if (!r) return null;
      var inf = TALKHUB.kindInfo(r.kindId), home = function (h) { return h && h.charAt(0) === "#" ? "../home/" + h : h; }, mine = (r.ops || []).filter(function (o) { return o.lane === "decide"; });
      var t = taskByKey(r.key), rv = r.review && t && r.review.href !== pwHref(t) ? { label: r.review.label, href: home(r.review.href) } : null;
      return { kind: { label: inf.label, icon: inf.icon }, kindId: inf.id, state: r.state.label, mine: r.state.mine, ops: mine.length ? home(opsHref(mine[0].id)) : "", review: rv, hubHref: home(thHref(r.group, inf.id)) };
    },
    /* 📤 정한 답 업무로 넘기기 — 방의 답을 그 업무 「✎ 수정 지시」 칸에 채우고 그 칸으로 간다. 보내기는 사람이 누른다(홈 대화창 넘기기와 같은 칸 · 같은 확인) */
    canHand: function (name) { return !!roomHand(name); },
    hand: function (name, say) {
      var x = roomHand(name); say = String(say || "").trim(); if (!x || !say) return false;
      opsDraftAdd(x, "Brainy와 정한 것: " + say, OPS_CH_NOREV);
      location.hash = opsHref(x.id);
      var n = 0, go = function () {
        var ta = document.getElementById("ops-n-" + x.id);
        if (!ta || !ta.getClientRects().length) { if (++n < 30) setTimeout(go, 100); return; }
        ta.scrollIntoView({ block: "center" }); if (!ta.disabled) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
      };
      setTimeout(go, 100); return true;
    }
  };
  /* 방을 연 뒤에 홈 대화 · 업무 판 · 태스크 목록이 늦게 오거나 바뀌면 방의 「앞서 홈에서 나눈 대화」도 새로 */
  var pingT = 0;
  function roomPing() {
    if (pingT) return;
    pingT = setTimeout(function () { pingT = 0; var f = document.querySelector("#pw-dock iframe"); try { if (f) f.contentWindow.PW_EMBED.refresh(); } catch (e) {} }, 150);
  }
