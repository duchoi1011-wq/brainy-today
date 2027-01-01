  /* 🎤 오늘 할 일 말하기 — 진행 칸은 머리 오른쪽(main), 제안 담기는 카드 안(머리는 제안 칸끼리 같아야 해서). 한 번 누르면 바로 듣기 */
  function dayTopMic(main) {
    var gRec = !S.dayListen && window.BRAINY_DICT && BRAINY_DICT.pressed("day-input"), gOn = !S.dayListen && dayGptOn();
    return '<button type="button" class="btn' + (main ? " primary" : "") + ' dq-topmic" data-act="dayquickmic"' + (gOn ? ' data-gdict-for="day-input"' : "") + ' aria-pressed="' + !!(S.dayListen || gRec) + '">' + (S.dayListen ? "✓ 말 끝 · 정리하기" : gRec ? "■ 녹음 끝" : "🎤 오늘 할 일 말하기") + "</button>";
  }
  function viewToday() {
    /* 오늘 탭 몸통 — 아래 탭 네 칸 중 🔁 루틴·기록 · ▶ 업무진행과 📁 프로젝트·제안의 점검 칸이 여기서 그려진다(2026-12-27 개편 · 칸 정하기는 home-nav.js HNAV).
       2026-12-27 추가 지시로 제안·점검은 「📁 프로젝트·제안」 탭 안 칸이 됐다(아래 탭 다섯). 칸마다 머리(이름 · 날짜) → 윗줄 하나(#sec-bar) → 고른 칸 내용. 예전 「오늘 실행 · 업무 · 브리핑·결산 · 확인」 위 줄과 「진행 · 루틴 · 기록 · 추천」 안쪽 줄 두 겹을 하나로 합쳤다.
       주소는 그대로: 루틴 #today/routine · 첫 화면 #today · 오늘 할 일 #today/run · 말로 추가 #today/day · 제안 담기 #today/pick · 맡긴 업무 #today/ops/… ·
       아침 #today/morning · 저녁 #today/daily · 주간 #today/weekly · 월간 #today/monthly · 확인 #today/confirm */
    var m = S.main, d = NOW, tv = tdCur(), sc = secCur();
    var date = (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + DOW[d.getDay()] + " · W" + isoWeek(d);
    var canCmd = S.db && !S.readOnly && S.mcp && cmdTriggerId();
    /* 「제안」 보기의 머리 — 제안 담기(안쪽 칸 run)와 아침 · 확인 · 점검 · 훅·예약(안쪽 칸 work)이 같이 쓴다. 칸을 바꿔도 제목 · 날짜 줄 · 단추가 그대로여야 한다(2026-12-29) */
    function sugHead() {
      var bAct = (m && canSpeak) ? '<div class="row dq-topacts"><button class="btn" data-act="brief">' + (S.speaking === "brief" ? "멈추기" : "▶ 브리핑 듣기") + "</button></div>" : "";
      return headView("제안", date + (m ? " · 브리핑 " + md(m.date) + " " + m.generatedAt.slice(11, 16) + " 기준" : ""), bAct) + statusNotice();
    }
    if (sc.sec === "work") {   /* 📁 프로젝트·제안 안의 점검 칸(아침 · 저녁 · 주간 · 월간 · 확인 · 훅·예약) — 프로젝트 목록 칸은 viewWork */
      var h0 = secBar(sc) + sugHead();   /* 업무 윗줄(1단 · 2단)은 세 보기 모두 맨 위 같은 자리 — 머리는 그 아래(2026-12-30 동욱 「탭은 통일성있게 잡아」) */
      if (tv === "confirm") return h0 + viewConfirm();
      if (tv === "auto") return h0 + viewAuto();
      return h0 + tdSettlePanel(tv, canCmd, m);
    }
    if (sc.sec === "run") hfLoad();   /* 정할 것 셈 재료 — 업무진행 어느 칸으로 바로 들어와도 같은 수 */
    dayAuto();   /* 말 입력 정리 검토 — 어느 칸이든 먼저 맞춰 둔다(오늘 할 일 칸 안내 · 말로 추가 칸 검토) */
    if (sc.sec === "rec") {
      var rc = m ? rtTally(m) : { dn: 0, all: 0 };
      var h1 = headView("루틴·기록", date + (rc.all ? " · 루틴 " + rc.dn + "/" + rc.all : "")) + statusNotice() + secBar(sc);
      return h1 + '<div class="td-pane" id="today-pane" role="tabpanel" data-pane="routine" aria-labelledby="sb-routine">' + routineSection(m) + (function (w) { return w ? '<section class="card dz-wrc">' + w + "</section>" : ""; })(dayWriteRows()) + dayNoteFold() + "</div>";   /* 📝 기록 칸 바로 쓰기 · 📓 오늘 기록(데일리 노트) — 옛 「바로 기록」 칸에서 옮김 */
    }
    var topActs = '<div class="row dq-topacts">' + dayTopMic(true) + "</div>";   /* ▶ 업무진행 — 🎤 말하기는 이 칸의 「말로 추가」로 */
    var h = secBar(sc);   /* 업무 윗줄이 먼저 — 진행 · 프로젝트 · 제안 어느 보기든 같은 자리(2026-12-30) */
    if (tv !== "ops" && tdPane() === "first") return h + headView("한눈에", date) + statusNotice() + viewFirst();   /* 🏠 첫 화면(home-first-view.js) — 다른 칸과 같은 윗줄(2026-12-28 동욱 「위에다가도 … 볼 수 있게」) */
    if (HNAV.viewOf(sc) === "sug") h += sugHead();   /* ☀️ 제안 담기 */
    else h += headView("내 일", date, sc.sub !== "ops" ? topActs : "") + statusNotice();
    if (tv === "ops") return h + viewOpsBoard();
    var pane = tdPane();
    h += '<div class="td-pane" id="today-pane" role="tabpanel" data-pane="' + pane + '" aria-labelledby="sb-' + sc.sub + '">';
    if (pane === "day") h += daySection("day");
    else if (pane === "pick") h += daySection("pick") + (m ? todayPrioSection() : "");
    else h += opsStrip() + daySection("run") + confirmLine() + (m ? stallLine() : emptyMain());   /* 🛰 맡긴 업무 한 줄(맥 업무 판이 있을 때만) → 오늘 할 일 */
    return h + "</div>";
  }

  /* ---------- 칸 · 윗줄 (home-nav.js HNAV — 주소 ↔ 칸) ---------- */
  function secCur() {
    var p = HNAV.secOf(location.hash);
    var st = HNAV.secOfState(S.tab, tdCur(), tdPane(), S.tab === "notes" ? nvCur() : "");
    if (p && (p.sub === "talk" || p.sub === "sug" || p.sub === "now") && S.tab === "work") return p;   /* 제안 · 업무진행 첫 화면(#work/sug · #work/now)도 같은 길 */   /* 💬 업무 대화는 작업 탭(#work/talk) 안 화면이지만 아래 탭은 「업무」 칸의 첫 윗줄 칸(2026-12-29 합침) */
    return p && p.sec === st.sec ? p : st;   /* 주소가 아직 따라오기 전(첫 그리기 · 지난번 탭)엔 화면 상태가 먼저 */
  }
  function tdCur() { return BRIEF.KEYS.indexOf(S.todayView) >= 0 ? S.todayView : "today"; }
  function tdLastSub() { try { var v = localStorage.getItem("brainy-tdsub"); return BRIEF.SETTLE_KEYS.indexOf(v) >= 0 ? v : ""; } catch (e) { return ""; } }
  function tdGo(v, top) {
    if (BRIEF.KEYS.indexOf(v) < 0) v = "today";
    if (BRIEF.SETTLE_KEYS.indexOf(v) >= 0) { try { localStorage.setItem("brainy-tdsub", v); } catch (e) {} }
    var nh = BRIEF.hashFor(v);
    if (location.hash !== nh) { try { if (window.ANAV) window.ANAV.save(); history.pushState(null, "", location.pathname + location.search + nh); lastHash = location.hash; } catch (e) {} }
    if (S.tab !== "today") { S.tab = "today"; try { localStorage.setItem("brainy-tab", "today"); } catch (e) {} top = true; }
    S.todayView = v;
    render();
    if (top) window.scrollTo(0, 0); else tdPaneTop();
  }
  function tdBadge(info, idAttr, cls) {
    return '<span class="td-st' + (info.tone ? " " + info.tone : "") + (cls ? " " + cls : "") + '"' + (idAttr || "") + (info.badge ? "" : " hidden") + ">" + esc(info.badge || "") + "</span>";
  }
  /* 「🛰 맡긴 업무」 배지 — 오류만 경고 숫자 · 준비된 자료는 조용한 숫자 · 멈춤이면 ⏸ (계산은 home-ops.js OPS.tabInfo) */
  function opsTabInfo() { return OPS.tabInfo(opsGlance()); }
  /* 칸마다 숫자 · 배지 — 고른 칸 글자와 같은 셈(루틴 n/m · 오늘 할 일 끝낸 수/담은 수 · 결산 새로 · 확인할 것) */
  function secInfo(sec) {
    var o = {};
    if (sec === "rec") { var rc = S.main ? rtTally(S.main) : { dn: 0, all: 0 }; o.routine = { n: rc.all ? rc.dn + "/" + rc.all : "" }; o.cal = { n: "" }; }
    if (sec === "run") {
      var H = dayHeldMap(), items = dayItems().filter(function (x) { return !H[x.id] && x.state !== "later"; }), dn = items.filter(function (x) { return x.state === "done"; }).length;
      var doing = items.filter(function (x) { return x.state === "doing"; })[0], R = S.main ? dayRecs() : { list: [] }, oi = opsTabInfo();
      o.first = { n: "" };
      var tb = typeof thNowCounts === "function" ? thNowCounts() : null;   /* 💬 대화 칸 — 검수할 일(내 확인) 수만 경고색으로(home-talkhub.js) */
      o.talk = tb && tb.mine ? { badge: String(tb.mine > 99 ? "99+" : tb.mine), tone: "warn", aria: "검수할 일 " + tb.mine + "개" } : { n: "" };
      o.run = { n: doing ? "하는 중" : items.length ? dn + "/" + items.length : S.main ? "비었음" : "…" };
      o.add = { n: "말·글" };
      o.pick = { n: S.main ? (R.list.length ? R.list.length + "개" : "없음") : "…" };
      var au = typeof hfAuto === "function" ? hfAuto() : null;   /* 맡긴 업무 — 자동 진행 상태 + 내가 정할 것 수(첫 화면과 같은 셈). 오류 · 멈춤은 경고색 */
      o.ops = au ? { badge: au.short + (au.n == null ? "" : " " + (au.n > 99 ? "99+" : au.n)), tone: au.warn || oi.tone === "warn" ? "warn" : au.on ? "good" : "", aria: au.label + (au.n == null ? "" : " · 내가 정할 것 " + au.n + "개") + " · " + oi.aria } : { badge: oi.badge, tone: oi.tone, aria: oi.aria };
    }
    if (sec === "work") {
      var gl = typeof cfGlance === "function" ? cfGlance().badge : 0, st = BRIEF.tabState(S.reports, S.morning, TODAY, gl), nl = typeof ledgerOpen === "function" ? ledgerOpen().length : 0;
      BRIEF.SETTLE_KEYS.forEach(function (k) { o[k] = st[k] || {}; });
      o.confirm = { badge: st.confirm.badge, tone: "warn", aria: st.confirm.aria, id: "tab-confirm-n" };
      if (!gl && nl) o.confirm = { badge: String(nl), tone: "accent", aria: "결산 대기 " + nl + "개", id: "tab-confirm-n" };
      var ab = typeof autoTabInfo === "function" ? autoTabInfo() : {}; o.auto = ab;
      o.proj = { n: "" };
    }
    return o;
  }
  function secBar(sc) {
    if (HNAV.isWork(sc.sec)) return secBarWork(sc);   /* 업무(진행 · 프로젝트 · 제안) — 세 보기 윗줄 + 보기 안 칸 */
    var x = HNAV.byId(sc.sec); if (!x || !x.subs.length) return "";
    var I = secInfo(sc.sec);
    return '<nav class="td-jump sec-bar" id="sec-bar" role="tablist" data-sec="' + x.id + '" style="--n:' + x.subs.length + '" aria-label="' + esc(x.full) + '">' + x.subs.map(function (s) {
      var on = sc.sub === s.id, i = I[s.id] || {}, idA = s.id === "confirm" ? ' id="tab-confirm"' : ' id="sb-' + s.id + '"';
      var lab = s.full + (i.n ? " " + i.n : "") + (i.aria ? " — " + i.aria : "");
      var tail = i.n != null && i.n !== "" ? '<span class="tj-n num" aria-hidden="true">' + esc(i.n) + "</span>" : tdBadge({ badge: i.badge, tone: i.tone }, i.id ? ' id="' + i.id + '"' : "", "tj-b");
      return '<a class="tj"' + idA + ' role="tab" href="' + s.hash + '" data-act="secsub" data-h="' + s.hash + '" aria-selected="' + on + '"' + (on ? ' aria-current="page"' : "") + ' aria-label="' + esc(lab) + '"><span class="tj-t"><span class="tj-i" aria-hidden="true">' + s.icon + '</span><span class="tj-l">' + esc(s.label).replace("할 일", "할&nbsp;일") + "</span></span>" + tail + "</a>";
    }).join("") + "</nav>";
  }
  /* 「업무」 윗줄 — 진행 · 프로젝트 · 제안 세 보기 + 🗂 조직도(지금 화면 위에 창 · home-org.js)가 업무 안 어느 화면에서나 같은 자리.
     겉은 예전 그대로 nav#sec-bar.sec-bar(네 칸 그리드 — 대화 화면 왼쪽 목록 위 · 폰 대화 칸에선 숨김이 home-talkhub.css 그대로 맞는다).
     고른 보기 안 칸은 아래 한 줄(.sb-subs)에 몇 개만, 나머지는 「더보기」. 칸 id(sb-<칸>)는 예전 그대로 — 칸 내용의 aria-labelledby 가 이어진다 */
  function secBarWork(sc) {
    var vid = HNAV.viewOf(sc), I = {}, a = secInfo("run"), b = secInfo("work"), k;
    for (k in a) I[k] = a[k]; for (k in b) I[k] = b[k];
    var nSug = typeof wtSugCount === "function" ? wtSugCount() : null, nNow = typeof wtNowCount === "function" ? wtNowCount() : null;
    var vBadge = { sug: nSug ? { n: nSug, aria: "제안 " + nSug + "개" } : {}, go: nNow ? { n: nNow, aria: "업무진행 " + nNow + "개" } : {}, proj: {} };   /* 결산 · 훅 수치는 세부 「확인」에만 — 탭 숫자는 그 보기 목록 수 */
    var views = HNAV.VIEWS.map(function (v) {
      var on = v.id === vid, i = vBadge[v.id] || {}, to = v.hash;
      var lab = v.full + (i.aria ? " — " + i.aria : "");
      return '<a class="tj sb-v" role="tab" id="sv-' + v.id + '" href="' + to + '" data-act="secsub" data-h="' + to + '" aria-selected="' + on + '"' + (on ? ' aria-current="true"' : "") + ' aria-label="' + esc(lab) + '"><span class="tj-t"><span class="tj-l">' + esc(v.label) + "</span></span>" + (i.n ? '<span class="tj-n num" aria-hidden="true">' + esc(String(i.n > 99 ? "99+" : i.n)) + "</span>" : "") + "</a>";
    }).join("");
    var V = HNAV.viewById(vid), subs = "";
    var first = V && V.subs[0] && sc.sec === V.subs[0][0] && sc.sub === V.subs[0][1];
    if (V && V.subs.length > 1) {   /* 2단은 첫 화면에서도 늘 보인다 — 칸을 옮겨도 탭이 사라지지 않게 (2027-01-01) */
      var chip = function (x) {
        var s = (HNAV.byId(x[0]).subs.filter(function (y) { return y.id === x[1]; })[0]) || null; if (!s) return "";
        var on = sc.sec === x[0] && sc.sub === s.id, i = I[s.id] || {}, idA = s.id === "confirm" ? ' id="tab-confirm"' : ' id="sb-' + s.id + '"';
        var tail = i.badge || i.id ? tdBadge({ badge: i.badge, tone: i.tone }, i.id ? ' id="' + i.id + '"' : "", "sb-b") : i.n ? '<span class="sb-n num" aria-hidden="true">' + esc(i.n) + "</span>" : "";
        return '<a class="sb-s" role="tab"' + idA + ' href="' + s.hash + '" data-act="secsub" data-h="' + s.hash + '" aria-selected="' + on + '"' + (on ? ' aria-current="page"' : "") + ' aria-label="' + esc(s.full + (i.n ? " " + i.n : "") + (i.aria ? " — " + i.aria : "")) + '"><span aria-hidden="true">' + s.icon + "</span> " + esc(s.label) + tail + "</a>";
      };
      var main = V.subs.filter(function (x) { return !x[2]; }), more = V.subs.filter(function (x) { return x[2] && !(first && vid === "sug" && BRIEF.SUBS.some(function (b) { return b.id === x[1]; })); });   /* 제안 첫 화면은 아침 · 결산이 바로 아래 미리보기에 있어 세부에서 뺀다 */
      var swap = more.findIndex(function (x) { return sc.sec === x[0] && sc.sub === x[1]; });
      if (swap >= 0) { main.push(more[swap]); more.splice(swap, 1); }   /* 지금 세부 칸은 첫 화면 칸 옆에 */
      subs = '<div class="sb-subs" role="tablist" aria-label="' + esc(V.label) + ' 안 칸">' + main.map(chip).join("") +
        (more.length ? '<details class="sb-more"' + (secMoreOn === vid ? " open" : "") + '><summary aria-label="' + esc(V.label) + ' 세부 칸">세부 ▾</summary><div class="sb-more-in">' + more.map(chip).join("") + "</div></details>" : "") + "</div>";
    }
    return '<nav class="td-jump sec-bar sb-work" role="tablist" id="sec-bar" data-sec="' + sc.sec + '" data-view="' + vid + '" style="--n:3" aria-label="업무 — 제안 · 업무진행 · 업무파악">' + views + subs + "</nav>";
  }
  /* 「세부 ▾」는 떠 있는 메뉴 — 항목 · 바깥을 누르거나 Esc · 뒤로 가면 닫는다. 주소가 바뀌기 전에 닫아야 app-nav.js 가 「열어 둔 접기 칸」으로 기억했다가 뒤로 왔을 때 다시 펴지 않는다 (2027-01-01)
     자료가 새로 와 화면을 다시 그려도 열어 둔 메뉴는 그대로(secMoreOn = 열려 있는 보기 id). */
  var secMoreOn = "";
  document.addEventListener("toggle", function (ev) { var d = ev.target; if (d && d.matches && d.matches("#sec-bar .sb-more")) secMoreOn = d.open ? document.getElementById("sec-bar").getAttribute("data-view") : ""; }, true);
  function secMoreClose(ev) {
    var inSum = ev && ev.target && ev.target.closest ? ev.target.closest(".sb-more > summary") : null;
    if (!inSum) secMoreOn = "";
    document.querySelectorAll("#sec-bar .sb-more[open]").forEach(function (d) { if (!inSum || inSum.parentNode !== d) d.open = false; });
  }
  document.addEventListener("click", secMoreClose, true);
  window.addEventListener("popstate", function () { secMoreClose(); });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    var d = document.querySelector("#sec-bar .sb-more[open]"); if (!d) return;
    var had = d.contains(document.activeElement); d.open = false; secMoreOn = ""; if (had) d.querySelector("summary").focus();
  });
  /* 윗줄 칸 누름 — 같은 탭 안이면 제자리에서 내용만, 다른 탭이면 맨 위로.
     직접 누름(ev)은 업무 윗줄(1단 · 2단)이 누르기 전 화면 자리 그대로 남는다 — 보기마다 윗줄이 맨 앞 같은 자리라 내용만 바뀐다.
     keep === "top"(아래 「업무」 탭)은 맨 위. 어느 쪽이든 지난번 스크롤 되돌리기(app-nav.js ANAV — 주소마다 최대 4초 다시 맞춤)는 끈다:
     누른 뒤 늦게 예전 자리로 튀던 것(2026-12-30 동욱 「업무 탭 누를 때마다 위치가 바뀐다」). 뒤로 · 앞으로는 그대로 예전 자리로 */
  var secTap = null;
  function secGo(hash, ev, keep) {
    if (ev) ev.preventDefault();
    keep = keep || (ev ? secBarAt() : null);
    if (hash === "#today" || TD_PANE_OF[hash]) { tdPaneGo(TD_PANE_OF[hash] || "first", null); secKeep(keep); return true; }
    if (/^#today\//.test(hash)) { tdGo(BRIEF.fromHash(hash), false); secKeep(keep); return true; }
    var nm = /^#notes\/([a-z]+)$/.exec(hash);
    if (nm) { nvGo(nm[1], false); tdPaneTop(); secKeep(keep); return true; }
    if (location.hash !== hash) { secTap = keep ? { hash: hash, keep: keep } : null; location.hash = hash; }   /* 주소 바뀜 처리(brainy-home.html)가 다 그린 뒤 secKeep */
    else if (keep) secKeep(keep);   /* 이미 고른 칸을 윗줄에서 다시 누름 — 그 자리 그대로(전엔 맨 위로 튀었다 · 2026-12-30 검수) */
    else window.scrollTo(0, 0);
    return true;
  }
  /* 누르기 전 윗줄 자리(화면 기준) — 윗줄이 없거나 숨었으면 null(예전처럼) */
  function secBarAt() {
    var bar = document.getElementById("sec-bar");
    return bar && bar.getClientRects().length ? { vt: bar.getBoundingClientRect().top } : null;
  }
  /* 주소 바뀜이 윗줄 직접 누름에서 왔으면 그 자리 값(한 번만) */
  function secTapTake() { var t = secTap; secTap = null; return t && t.hash === location.hash ? t.keep : null; }
  /* 다 그린 뒤 — 윗줄이 보이던 자리면 그 화면 자리 그대로(누른 단추가 손가락 밑에 남는다). 윗줄 머리가 화면 위 고정 줄 밑으로 지나가 있었으면
     윗줄을 고정 줄들 바로 아래로. "top"(아래 「업무」 탭)이면 맨 위.
     2026-12-30 검수 — 전엔 html scroll-padding-top(108, 폰 맨 위 묶음 + 뒤로 줄 짐작)보다 위면 108 로 내려 390×844 에서 조금 내린 채 보이는 칸을 눌러도 64 → 108 로 튀었고,
     내용이 짧은 칸(작업실)은 그만큼 내릴 수 없어 다시 튀었다. 이제 실제로 가리는 고정 줄을 재고(secCover), 짧은 화면은 아래 빈자리를 잠깐 더해(secRoom) 자리를 지킨다 */
  function secKeep(k) {
    secRoom(0);
    if (!k) return;
    dayStopRestore();
    if (secAlign(k)) { var n = 0, again = function () { if (secAlign(k) && ++n < 3) requestAnimationFrame(again); }; requestAnimationFrame(again); }   /* 늦게 자리 잡는 머리(작업실 틀 · 낮은 폰 뒤로 줄)가 있어 몇 프레임 더 맞춤 */
  }
  function secAlign(k) {
    var bar = document.getElementById("sec-bar");
    if (k === "top" || !bar || !bar.getClientRects().length) { window.scrollTo(0, 0); return false; }
    var c = secCover(bar), vt = k.vt >= c.band ? k.vt : c.clear;
    var y = window.scrollY || 0, to = Math.max(0, Math.round(bar.getBoundingClientRect().top + y - vt));
    secRoom(to);
    if (Math.abs(to - y) > 0.5) window.scrollTo(0, to);
    return true;
  }
  /* 화면 위 고정 줄(맨 위 묶음 #hm-top · 뒤로 · 앞으로 줄 · 폰 붙은 머리말)이 윗줄을 가리는 자리(화면 기준).
     band — 화면 폭을 거의 다(80% 넘게) 덮는 고정 띠의 아래 끝(여기 위면 윗줄 머리 전체가 가려짐: 폰 #hm-top 52 · 컴퓨터는 오른쪽 묶음뿐이라 0).
     왼쪽 뒤로 · 앞으로 줄처럼 일부만 덮는 것은 band 가 아니다 — 누른 칸은 보였으니 그 자리 그대로. clear — 윗줄과 겹치는 고정 줄을 모두 피하는 자리(+4) */
  function secCover(bar) {
    var b = bar.getBoundingClientRect(), band = 0, clear = 0;
    [].forEach.call(document.querySelectorAll("#hm-top, .anav-line, .pf-hdr"), function (e) {
      if (!e.getClientRects().length) return;
      var p = getComputedStyle(e).position; if (p !== "fixed" && p !== "sticky") return;
      var r = e.getBoundingClientRect(), ov = Math.min(r.right, b.right) - Math.max(r.left, b.left);
      if (ov <= 0 || r.bottom <= 0 || r.top > window.innerHeight / 3) return;
      clear = Math.max(clear, r.bottom + 4);
      if (r.width >= window.innerWidth * 0.8) band = Math.max(band, r.bottom);
    });
    return { band: band, clear: Math.max(clear, band) };
  }
  /* 짧은 화면에서도 그 자리까지 내릴 수 있게 문서 아래에 빈자리(body 최소 높이) — 다음 윗줄 누름 · 다른 주소로 가면 지운다(brainy-home.html 주소 바뀜) */
  function secRoom(to) {
    var b = document.body; if (!b) return;
    if (!to) { if (b.style.minHeight) b.style.minHeight = ""; return; }
    var need = to + window.innerHeight;
    if (document.documentElement.scrollHeight < need || parseFloat(b.style.minHeight) > need) b.style.minHeight = need + "px";   /* body 만으로 그 높이 — 문서는 그보다 크거나 같다 */
  }
  /* 아래 탭 누름 — 다른 탭이면 그 탭에서 마지막에 본 칸(없으면 첫 칸 — 프로젝트·제안은 프로젝트 목록).
     같은 탭을 다시 누르면 그 칸의 첫 자리(깊이 들어간 태스크 · 날짜에서 나옴) · 이미 거기면 맨 위로 */
  function secNav(sec) {
    var cur = secCur(), last = "";
    if (sec === "run" || sec === "work") {   /* 「업무」 — 늘 업무진행 첫 화면(#work/now)으로 돌아온다(이미 거기면 맨 위로) · 2026-12-30 */
      if (location.hash === HNAV.HOME.run) { window.scrollTo(0, 0); return; }
      secGo(HNAV.HOME.run, null, "top"); return;
    }
    try { last = localStorage.getItem("brainy-seclast-" + sec) || ""; } catch (e) {}
    var to;
    if (cur.sec === sec) to = HNAV.subHash(sec, cur.sub) || HNAV.HOME[sec];
    else to = HNAV.homeOf(sec, last);
    if (cur.sec === sec && location.hash === to) { window.scrollTo(0, 0); return; }
    secGo(to, null);   /* 맨 위로는 secGo 쪽(tdPaneGo · 주소 바뀜 처리)이 — 여기서 먼저 올리면 뒤로 갈 때 돌아올 스크롤 자리가 0으로 저장된다 */
  }
  /* 칸마다 마지막에 본 윗줄 칸 — 다음에 그 아래 탭을 누르면 거기로(이 기기에서만) */
  function secRemember(sc) { var h = HNAV.subHash(sc.sec, sc.sub); if (!h) return; try { localStorage.setItem("brainy-seclast-" + sc.sec, h); } catch (e) {} }
  /* 아래 탭 표시 — 고른 칸 · 프로젝트·제안 배지(확인할 것 › 새로 올라온 결산) */
  function secTabs(sc) {
    var ts = HNAV.tabOf(sc.sec);   /* 프로젝트 · 제안(안쪽 칸 work)도 「업무」 단추 */
    document.querySelectorAll(".tabs .tab[data-sec]").forEach(function (b) { var on = b.getAttribute("data-sec") === ts; b.setAttribute("aria-selected", String(on)); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    document.body.setAttribute("data-sec", sc.sec);
    var bn = document.getElementById("tab-run-n"), bt = document.getElementById("tab-run"); if (!bn || !bt) return;
    var gl = typeof cfGlance === "function" ? cfGlance().badge : 0, bs = BRIEF.briefState(BRIEF.tabState(S.reports, S.morning, TODAY, gl));
    var n = gl || +(bs.badge || 0), txt = n > 99 ? "99+" : String(n);
    bn.textContent = txt; bn.hidden = !n; bn.className = "tb-n" + (gl ? "" : " soft");
    bt.setAttribute("aria-label", "업무 — 진행 · 프로젝트 · 제안" + (gl ? " — 확인할 것 " + gl + "개" : bs.badge ? " — " + bs.aria : ""));
  }
  /* 오늘 칸 — 첫 화면(#today) · 진행(#today/run) · 루틴 · 말로 추가(#today/day) · 제안 담기(#today/pick). 칸은 주소가 정한다(다시 그려도 · 뒤로 · 새로 열어도 같은 칸) */
  var TD_PANE_OF = { "#today/run": "run", "#today/routine": "routine", "#today/day": "day", "#today/pick": "pick" };
  var TD_PANE_HASH = { first: "#today", run: "#today/run", routine: "#today/routine", day: "#today/day", pick: "#today/pick" };
  function tdPane() { return TD_PANE_OF[location.hash] || "first"; }
  function tdPaneHash(p) { return TD_PANE_HASH[p] || "#today"; }
  /* 윗줄이 화면 위로 지나갔으면 윗줄을 위로 — 이미 보이면 그대로(제자리에서 내용만 바뀜) */
  function tdPaneTop() {
    var bar = document.getElementById("sec-bar"); if (!bar) return;
    var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    if (bar.getBoundingClientRect().top < pad) bar.scrollIntoView({ block: "start" });
  }
  function tdPaneFocus() {   /* 🎤 말로 추가 칸 — 컴퓨터에선 입력에 바로 초점(말 정리 검토가 열려 있으면 안 줌 · 폰은 키보드가 튀어나오지 않게 안 줌) */
    if (S.dayRev && !S.dayRev.shut) return;
    var el = document.getElementById("day-input"); if (el && document.activeElement !== el && !(window.matchMedia && matchMedia("(pointer: coarse)").matches)) el.focus({ preventScroll: true });
  }
  /* 칸 누름 — 주소 한 칸(뒤로로 돌아옴) · 오늘 탭이 아니었으면 그리로. o.noFocus = 바로 말하기처럼 초점을 다른 데서 줄 때 */
  function tdPaneGo(p, ev, o) {
    o = o || {};
    if (ev) ev.preventDefault();
    var nh = tdPaneHash(p), was = S.tab === "today" ? secCur().sec : "";
    if (location.hash !== nh) { try { if (window.ANAV) window.ANAV.save(); history.pushState(null, "", location.pathname + location.search + nh); lastHash = location.hash; } catch (e) {} }
    if (S.tab !== "today") { S.tab = "today"; try { localStorage.setItem("brainy-tab", "today"); } catch (e) {} }
    S.todayView = "today";
    S.tdJumped = location.hash;   /* 이번 그리기에서 주소 들어옴 처리를 또 하지 않게 */
    render();
    dayStopRestore();
    if (was && was !== secCur().sec) window.scrollTo(0, 0); else tdPaneTop();   /* 다른 아래 탭으로 넘어가면 맨 위에서 */
    if (p === "day" && !o.noFocus) tdPaneFocus();
    return true;
  }
  /* 주소로 바로 들어올 때(#today/routine · day · pick · run) — 지난 스크롤 위치 복원보다 이 칸이 먼저, 윗줄이 보이게 */
  function tdHashJump() {
    var hs = location.hash;
    if (S.tab !== "today" || !TD_PANE_OF[hs]) { S.tdJumped = ""; return; }
    if (S.tdJumped === hs) return; S.tdJumped = hs;
    var go = function () { if (location.hash !== hs) return; dayStopRestore(); tdPaneTop(); if (hs === "#today/day") tdPaneFocus(); };
    setTimeout(go, 0); setTimeout(go, 120);
  }
  function tdSettlePanel(v, canCmd, m) {
    var g = BRIEF.byTab(S.reports, v, TODAY), h = '<div class="td-panel" id="today-settle" role="tabpanel" data-tv="' + esc(v) + '">';
    h += blgCard("brief");   /* 🧹 밀린 결산 AI 정리 — 아침 · 하루 · 주간 · 월간 어느 칸이든 맨 위 한 장 (home-backlog-view.js) */
    if (v === "morning") {
      if (!BRIEF.hasMorning(S.morning, TODAY) && g.past.length) {
        h += '<h2 class="small muted">지난 아침 제안</h2>' + reportCard(g.past.shift(), true);
      }
      h += morningCard(canCmd, false);
      if (g.past.length) h += '<section class="card fcard">' + foldHtml("tdMoPast", "지난 아침 제안 " + g.past.length, g.past.map(function (r) { return reportCard(r, false); }).join(""), { flat: true }) + "</section>";
      return h + "</div>";
    }
    if (v === "daily") {
      var cloud = BRIEF.newerDay(S.dayend, g.latest);
      if (cloud && g.latest) h += '<section class="card"><h2>☁️ 하루 결산 (클라우드)</h2>' + dayEndHtml(cloud) + "</section>";
      if (g.latest) h += reportCard(g.latest, true);
      else if (!cloud) h += '<section class="card td-empty"><h2>🧭 하루 결산</h2><p class="small muted">아직 올라온 하루 결산이 없어요. 하루 결산 예약이 끝나면 여기 자동으로 떠요.</p></section>';
      var yesterday = new Date(NOW); yesterday.setDate(yesterday.getDate() - 1);
      if (m && m.brainy && !(S.deArch || {})[ymd(yesterday)]) {
        var b = m.brainy;
        h += '<section class="card fcard">' + foldHtml("tdBrief", "🌙 어젯밤 브리핑 · 잘한 것 · 직면할 것", '<div class="md"><p>' + esc(b.line) + '</p><dl class="kv"><dt>오늘 한 걸음</dt><dd>' + esc(b.next) + "</dd><dt>잘한 것</dt><dd>" + esc(b.good) + "</dd><dt>직면할 것</dt><dd>" + esc(b.confront) + "</dd></dl></div>", { flat: true, open: !g.latest, extra: '<span class="small muted">' + esc(md(m.date)) + "</span>" }) + "</section>";
      }
      var deDays = Object.keys(S.dayend || {}).sort().reverse().slice(0, 3).filter(function (d) { return !cloud || d !== cloud.date; });
      if (!g.latest) h += dayEndCard();
      else if (deDays.length) h += foldHtml("tdDe", "☁️ 클라우드 하루 결산 · " + deDays.length + "일", '<div style="padding:0 14px 14px">' + deDays.map(function (dk) { return dayEndHtml(S.dayend[dk]); }).join("") + "</div>", { open: false });
      if (g.past.length) h += '<section class="card fcard">' + foldHtml("tdDayPast", "지난 하루 결산 " + g.past.length, g.past.map(function (r) { return reportCard(r, false); }).join(""), { flat: true }) + "</section>";
      return h + "</div>";
    }
    if (v === "weekly") {
      if (g.latest) h += reportCard(g.latest, true);
      else h += '<section class="card td-empty"><h2>📅 주간 결산</h2><p class="small muted">아직 올라온 주간 결산이 없어요. 매주 일요일 예약이 끝나면 여기 자동으로 떠요.</p></section>';
      if (g.extra) h += reportCard(g.extra, g.extra.status === "새로");
      if (typeof FBV === "object") h += FBV.weekly();   /* 📌 여러 일에서 되풀이된 기준 — 이 기기에서 연 업무 대화만(home-feedback-view.js) */
      if (g.past.length) h += '<section class="card fcard">' + foldHtml("tdWkPast", "지난 주간 결산 " + g.past.length, g.past.map(function (r) { return reportCard(r, false); }).join(""), { flat: true }) + "</section>";
      return h + "</div>";
    }
    if (v === "monthly") {
      if (g.latest) h += reportCard(g.latest, true);
      else h += '<section class="card td-empty"><h2>🗓 월간 결산</h2><p class="small muted">아직 올라온 월간 결산이 없어요. 매월 1일 예약이 끝나면 여기 자동으로 떠요.</p></section>';
      if (g.past.length) h += '<section class="card fcard">' + foldHtml("tdMo2Past", "지난 월간 결산 " + g.past.length, g.past.map(function (r) { return reportCard(r, false); }).join(""), { flat: true }) + "</section>";
      return h + "</div>";
    }
    return h + "</div>";
  }

  /* ---------- 지금 한 걸음 (오늘 탭 맨 위 한 장) — 오늘 계획에서 아직 안 끝낸 첫 줄 · 없으면 어젯밤 브리핑의 「오늘 한 걸음」.
     글에 앱 이름(build.py 앱 표)이 있으면 그 앱으로 가는 단추 하나. 「끝냈어요」는 동욱이 정할 것(설계 §8-5)이라 아직 두지 않는다 ---------- */
  /* 2026-12-18 지금 할 한 가지 — 직접 정한 우선순위와 진행 프로젝트가 먼저: 오늘 직접 고른 것(오늘 계획 · 올린 아침 계획)이 먼저,
     그다음 지금 할 한 가지(home-map.js nxHome — A · B › 진행 프로젝트의 다음 일), 근거가 없으면 예전 순서(아직 안 올린 아침 제안 › 어젯밤 브리핑).
     오늘 계획을 다 끝냈으면 「이어서」로 지금 할 한 가지를 보인다 */
  /* 2026-12-18 검수 ①: 오늘 계획 · 아침 제안 줄이 이어진 태스크(줄의 task)가 끝 · 보류 · C · D · 안 열린 광고 과 · 오늘 이미 체크한 일이면 그 줄은 건너뛴다
     (보류 A 가 계획에 남아 할 수 있는 B 보다 먼저 뜨던 것). 상태는 새로 올라온 쪽(stLive). 이어진 태스크가 없는 줄(직접 쓴 일)은 그대로 — 계획 목록 자체는 안 바꾼다. 업무판 앞 일 기다림(nxWait)인 줄도 대기인 동안만 건너뛴다 */
  function stepNow(m) {
    var lv = liveOf(), mo = S.morning && S.morning.date === TODAY ? S.morning : null, nx, pd = planDoneMap();
    var live = function (x) { var t = x && x.task ? taskByName(x.task) : null; return !t || (!nxSkip(t, pd) && (typeof nxWait !== 'function' || !nxWait(t))); };
    if (lv && (lv.plan || []).length) {
      var left = lv.plan.filter(function (x) { return !x.done; }), px = left.filter(live)[0];
      if (px) return { text: px.text, task: px.task, from: "오늘 계획" };
      nx = nxHome();
      if (nx) return { nx: nx, text: nx.it.t.title, from: (left.length ? "오늘 계획 남은 줄은 뒤로 둔 일 · " : "오늘 계획 끝 · 이어서 ") + nx.label };
      return left.length ? { text: "오늘 계획에 남은 일은 지금 뒤로 둔 일이에요 — 보류 · C · D · 앞 일 기다림이거나 아직 안 열린 과", all: true, from: "오늘 계획" } : { text: "오늘 계획을 다 끝냈어요", all: true, from: "오늘 계획" };
    }
    var fin = mo && mo.status === "올림" && mo.final && mo.final.length ? mo.final.filter(live)[0] : null;
    if (fin) return { text: fin.what || "", task: fin.task, from: "아침 제안" };
    nx = nxHome(); if (nx) return { nx: nx, text: nx.it.t.title, from: nx.label };
    var r0 = mo ? (mo.rows || []).filter(live)[0] : null;
    if (r0) return { text: r0.what || "", task: r0.task, from: "아침 제안" };
    return m && m.brainy && m.brainy.next ? { text: m.brainy.next, from: "어젯밤 브리핑" } : null;
  }
  function stepCard(m) {
    var s = stepNow(m); if (!s || !s.text) return "";
    if (s.nx) return nxCard(s);
    var cut = s.text.indexOf(" — "), title = cut > 0 ? s.text.slice(0, cut) : s.text, more = cut > 0 ? s.text.slice(cut + 3) : "";
    var why = !more && s.from === "어젯밤 브리핑" && m && m.brainy ? m.brainy.line : "";
    var apps = (window.BRAINY_APP && window.BRAINY_APP.apps) || [], app = apps.filter(function (a) { return a.name && s.text.indexOf(a.name) >= 0; })[0];
    /* 줄이 태스크와 이어져 있으면 그 앱의 그 자리(작업실 #t · 강의 실습 #task · 광고 실습 그 과) — 앱 첫 화면이 아니라 (2026-12-18 검수 ① 실제 대상 링크) */
    var tk = s.task && !s.all ? taskByName(s.task) : null, ta = tk && taskApp(tk);
    var h = '<section class="card brief stepnow" aria-label="지금 한 걸음"><p class="small muted">☀️ 지금 한 걸음' + (s.from ? " · " + s.from : "") + '</p><p class="stept">' + esc(noT(title)) + "</p>";
    if (more) h += '<p class="small stepd">' + esc(more) + "</p>";
    if (why && !s.all) h += '<p class="small muted">' + esc(why) + "</p>";
    if (tk) h += '<div class="row">' + goBtn(ta, tk, " primary", "에서 이어서 →") + roomSide(ta, tk) + "</div>";
    else if (app) h += '<div class="row"><a class="btn primary" href="' + esc(app.url) + '">' + esc(app.name) + " 열기 →</a></div>";
    return h + "</section>";
  }

  /* ---------- 오늘 기록 — 볼트 오늘 데일리 노트(0_Calendar/Notes)의 칸(## 제목)을 접기 하나로. 읽기만 한다 — 쓰기는 오늘 체크 칸에서 ---------- */
  function dayNoteFold() {
    var c = S.cal[TODAY], n = c && (c.notes || []).filter(function (x) { return x.kind === "daily"; })[0];
    if (!n || !n.body) return "";
    var parts = [], cur = null;
    String(n.body).split("\n").forEach(function (l) {
      var mh = l.match(/^## (.+)$/);
      if (mh) { cur = { t: mh[1].trim(), b: [] }; parts.push(cur); } else if (cur) cur.b.push(l);
    });
    if (!parts.length) return "";
    var filled = function (p) { return p.b.join("\n").replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*[-*>]\s*$/gm, "").trim().length > 0; };
    var nf = parts.filter(filled).length;
    var body = parts.map(function (p) { return '<div class="dn"><h3>' + esc(p.t) + (filled(p) ? "" : ' <span class="pill">비어 있음</span>') + "</h3>" + (filled(p) ? '<div class="md">' + mdHtml(p.b.join("\n")) + "</div>" : "") + "</div>"; }).join("");
    return '<section class="card fcard">' + foldHtml("tdNote", "📓 오늘 기록 <span class=\"pill\">" + parts.length + "칸 중 " + nf + "칸 씀</span>", '<div class="dnote">' + body + '<p class="small muted">볼트 데일리 노트 그대로 · ' + esc(c.exportedAt ? whenKo(c.exportedAt) + " 기준" : "") + "</p></div>", { flat: true }) + "</section>";
  }

  /* ---------- 🔁 오늘 루틴 (#today-checks · 주소 #today/routine, 2026-12-19 동욱 「삶에서 반복적으로 진행해야 될 게 루틴 · 브레이닝홈에서 첫 체크」) — 오늘 탭 첫 카드.
     위: 기본 기록 칸(checkRows 그대로 — 같은 키 · 같은 쓰기 칸 · 지난 기록은 기록 탭) · 아래: 내 루틴(계산은 src/home-routine.js RTN).
     내 루틴 목록 marks/routines · 그날 체크 checks/<오늘>.routine — 서버에서 한 번 읽은 뒤에만 쓴다(S.rtReady · S.checksLive).
     저장이 실패하면 화면을 되돌리고 알린다. 화면을 연 채 자정을 넘기면 어제 날짜로는 체크하지 않는다(RTN.sameDay). 볼트는 안 바꾼다. ---------- */
  function rtLive() { return RTN.sameDay(TODAY, new Date()); }
  /* 기록 칸 키 → 그 칸(todayList 한 줄) */
  function rtRows(list) { var o = {}; list.forEach(function (x) { o[x.key] = x; }); return o; }
  /* 오늘 루틴 수 — 루틴 카드 고리와 위 바로가기 줄이 같은 셈 */
  function rtTally(m) {
    var list = m ? todayList() : [], day = curDay(TODAY), items = day.items || {}, rows = rtRows(list);
    var due = S.rtReady && m ? RTN.dueList(S.rt, TODAY).filter(function (r) { return !r.rec || rows[r.rec]; }) : [];   /* 기록 루틴인데 그 기록 칸이 아직 없으면(브리핑 전) 안 보임 */
    if (S.rtReady && m) { var bt = brdTally(); return { due: due, all: due.length + bt.all, dn: due.filter(function (r) { return RTN.isDone(r, day.routine, items, day.routineCount, day.routineSlots); }).length + bt.dn }; }   /* 🗣 큰바위 직접 훈련 기본 줄도 한 개(home-brday.js) */
    return { due: due, all: list.length, dn: list.filter(function (x) { return items[x.key]; }).length };
  }
  var RT_AREAS = { all: "전체", personal: "개인", business: "사업", channel: "채널" };
  function rtAreaLabel(r) {
    return RTN.scopeOf(r) === "personal" ? "" : '<span class="rt-owner">' + RT_AREAS[r.scope] + " · " + esc(r.owner) + "</span>";
  }
  function rtFilterBar(due, all, w) {
    var counts = { all: all, personal: brdTally().all, business: 0, channel: 0 };
    due.forEach(function (r) { counts[RTN.scopeOf(r)]++; });
    return '<div class="rt-filters" role="group" aria-label="오늘 루틴 소속별 개수">' + Object.keys(RT_AREAS).map(function (k) {
      var on = k === S.rtFilter;
      return '<button type="button" class="chip' + (on ? " on" : "") + '" data-act="rtfilter" data-v="' + k + '" aria-pressed="' + on + '">' + RT_AREAS[k] + ' <span class="num">' + counts[k] + '</span></button>';
    }).join("") + '<button type="button" class="btn" data-act="rtstart" aria-label="새 루틴 추가"' + (w && !S.rtBusy ? "" : " disabled") + '>＋</button></div>';
  }
  function rtAreaFields(pre, draft, ok) {
    var dis = ok ? "" : " disabled", scope = draft.scope;
    var h = '<div class="rt-cues" role="group" aria-label="루틴 소속">' + ["personal","business","channel"].map(function (k) {
      var on = k === scope;
      return '<button type="button" class="chip' + (on ? " on" : "") + '" data-act="rtarea" data-pre="' + pre + '" data-v="' + k + '" aria-pressed="' + on + '"' + dis + '>' + RT_AREAS[k] + '</button>';
    }).join("") + '</div>';
    if (scope === "personal") return h;
    var org = thOrgD(), names = [];
    function collect(n) { if (n && names.indexOf(n) < 0) names.push(n); }
    if (org) org.depts.forEach(function (d) {
      d.units.forEach(function (u) {
        if (!u) return;
        if (scope === "channel" ? d.id === "content" && u.parent === "channels" : d.id === "sales") collect(u.name);
      });
    });
    S.rt.forEach(function (r) { if (r.scope === scope) collect(r.owner); });
    return h + '<div class="rt-when"><label class="small">' + RT_AREAS[scope] + ' 이름<input type="text" maxlength="80" autocomplete="off" id="' + pre + '-owner" data-rt="1" list="' + pre + '-names" placeholder="목록에서 선택하거나 직접 입력" value="' + esc(draft.owner) + '"' + dis + ' required></label></div><datalist id="' + pre + '-names">' + names.map(function (n) { return '<option value="' + esc(n) + '"></option>'; }).join("") + '</datalist>';
  }
  function routineSection(m) {
    var list = m ? todayList() : [], day = curDay(TODAY), items = day.items || {}, live = rtLive(), w = !!(S.db && !S.readOnly && S.checksLive) && live;   /* 기록 문서를 서버에서 읽기 전엔 기본 기록 · 내 루틴 체크 모두 꺼 둠(덮어쓰기 방지) */
    var rows = rtRows(list), c = rtTally(m), due = c.due, all = c.all, dn = c.dn;
    var p = all ? Math.round(dn / all * 100) : 0;
    /* 아직 못 받았으면(m 없음) 「0/0」 대신 「…」 — 0개로 끝난 것처럼 보이지 않게 (2026-12-27 아이폰 정정) */
    var ring = m ? '<div class="ring" style="--p:' + p + '" role="img" aria-label="오늘 루틴 ' + all + "개 중 " + dn + '개 끝냄"><span>' + dn + "/" + all + "</span></div>" : '<div class="ring" style="--p:0" role="img" aria-label="오늘 루틴 불러오는 중"><span>…</span></div>';
    var h = '<section class="section rt" id="today-checks" aria-labelledby="rt-h"><div class="progress-row"><div><h2 id="rt-h">🔁 오늘 루틴' + (S.rtFilter === "all" ? "" : " · 전체 진행") + '</h2><p class="small muted rt-sub">체크하면 바로 저장돼요 · 줄 위 ⏰ 글자로 시간 · 요일을 고쳐요</p></div>' + ring + "</div>";
    if (!live) h += '<p class="notice warn" role="alert">날짜가 바뀌었어요 — 이 화면은 ' + esc(md(TODAY)) + ' 기준이라 체크를 막았어요. <button type="button" class="btn" data-act="rtreload">오늘로 새로고침</button></p>';
    if (live && S.db && !S.readOnly && !S.checksLive) h += '<p class="small muted" role="status">오늘 체크 기록을 서버에서 읽는 중이에요 — 읽은 뒤에 체크가 켜져요.</p>';
    /* 못 받은 동안에도 운동 · 큰바위 훈련은 그 앱에서 바로 시작할 수 있게 — 체크 · 쓰기는 받은 뒤에만(덮어쓰기 방지) */
    if (!m) return h + '<p class="small muted" role="status">기본 기록 칸을 불러오는 중이에요… 그동안 바로 시작할 수 있어요.</p><div class="row rt-mb rt-go"><a class="btn" href="../pose/#go">🏋️ 운동 세기 →</a><a class="btn" href="../bigrock/#a/d10">🗣 큰바위 하루 10개 →</a></div></section>';
    /* 루틴 목록을 못 읽었으면 기록 칸을 예전처럼 다 보여 준다(체크 · 쓰기는 그대로 되게) */
    if (!S.rtReady) return h + '<p class="small muted" role="status">' + (S.rtErr ? "루틴 목록을 읽지 못했어요 — 인터넷을 확인하고 새로고침해 주세요. 그동안 기록 칸은 아래에서 그대로 써요." : "루틴 목록을 서버에서 읽는 중이에요… 그동안 기록 칸은 아래에서 그대로 써요.") + "</p><div class='checks'>" + checkRows(list, day, w, true) + "</div></section>";
    var shown = due.filter(function (r) { return S.rtFilter === "all" || RTN.scopeOf(r) === S.rtFilter; });
    var personal = S.rtFilter === "all" || S.rtFilter === "personal";
    h += rtFilterBar(due, all, w);
    if (shown.length || personal && brdShown()) h += rtDueHtml(shown, rows, day, w) + (personal ? brdRow() : "");
    else h += '<p class="small muted">오늘 할 ' + (S.rtFilter === "all" ? "" : RT_AREAS[S.rtFilter] + " ") + '루틴이 없어요. ＋로 추가해 보세요.</p>';   /* 🗣 큰바위 직접 훈련 하루 10개 — 기본 줄(home-brday.js) */
    /* 오늘 루틴에 없는 기록 칸(루틴이 아닌 저널 · 식단 같은 것, 오늘 요일이 아닌 · 쉬는 기록 루틴) — 접어서 같은 카드에 */
    var inDue = {}; due.forEach(function (r) { if (r.rec) inDue[r.rec] = 1; });
    var other = list.filter(function (x) { return !inDue[x.key]; });
    if (personal && other.length) h += '<div class="rt-other">' + foldHtml("rtOther", "📝 그 밖의 기록 <span class=\"pill\">" + other.map(function (x) { return esc(x.label); }).join(" · ") + "</span>", "<div class='checks'>" + checkRows(other, day, w, true) + "</div>", { flat: true }) + "</div>";
    return h + rtMine(list, w) + "</section>";
  }
  /* 루틴 한 줄 위 작은 줄 — 시간(들) · 상황(들) · 요일 · 프로젝트 · 운동 앱 연결 */
  function rtMeta(r, w) {
    var known = !r.proj || projMain().some(function (p) { return p.name === r.proj; });
    var ok = w && S.rtReady && !S.rtBusy && !!S.main, on = !!(S.rtEd && S.rtEd.id === r.id && S.rtEd.inline);
    var ts = Array.isArray(r.times) && r.times.length ? r.times : (r.time ? [r.time] : []);
    var ws = Array.isArray(r.whens) && r.whens.length ? r.whens : (r.when ? [r.when] : []);
    var hasSet = !!(ts.length || ws.length || r.what || r.goal || r.poseEx);
    /* 줄 위 한 줄 전체가 단추 — 지금 값(시간 · 상황 · 요일)을 보이고 누르면 그 자리에서 고침. 프로젝트 · 운동 링크는 옆에 따로 */
    return '<div class="rt-meta"><button type="button" class="rt-set" data-act="rtedgo" data-id="' + esc(r.id) + '" aria-expanded="' + on + '" aria-label="' + esc(r.title) + " · " + esc(RTN.daysLabel(r.days)) + (RTN.whenLabel(r) ? " " + esc(RTN.whenLabel(r)) : "") + ' · 시간 · 상황 · 요일 · 할 일 고치기"' + (ok ? "" : " disabled") + ">" +
      (ts.length ? '<span class="rt-time num">⏰ ' + esc(ts.join(" · ")) + "</span>" : "") + (ws.length ? '<span class="rt-cue">📌 ' + esc(ws.join(" · ")) + "</span>" : "") + '<span class="rt-days-l">' + esc(RTN.daysLabel(r.days)) + '</span><span class="rt-set-go">' + (on ? "닫기" : hasSet ? "✏ 고치기" : "⏰ 시간 · 상황 정하기") + "</span></button>" +
      (r.proj ? (known ? '<a class="rt-proj" href="#work/p/' + esc(encodeURIComponent(r.proj)) + '">📁 ' + esc(r.proj) + " →</a>" : '<span class="rt-proj muted" title="프로젝트 목록에 없어요 — 다시 골라 주세요">📁 ' + esc(r.proj) + " (없는 프로젝트)</span>") : "") +
      (r.poseEx ? '<a class="rt-pose" href="../pose/#cam/rt/' + esc(encodeURIComponent(r.id)) + '">🏋️ ' + esc(r.poseEx) + " →</a>" : "") + "</div>";
  }
  /* 고치기 칸 한 벌 — 오늘 루틴 줄 바로 아래(inline) · 루틴 관리 줄 둘 다 같은 칸(한 번에 하나만 열림 → id 겹침 없음) */
  function rtHint(scope) {
    return scope === "channel" ? "예: 답이 필요한 댓글에 답하기" : scope === "business" ? "예: 미처리 주문과 배송 상태 확인" : "예: 오메가3 1알 + 비타민D 1알 / 스쿼트 15회씩 천천히";
  }
  function rtEditPanel(r, ok) {
    var e = S.rtEd, dis = ok ? "" : " disabled", id = esc(r.id);
    return '<div class="rt-edit">' + (r.rec ? "" : rtAreaFields("rt-ed", e, ok)) + '<label class="small" for="rt-ed-title">이름</label><input id="rt-ed-title" data-rt="1" type="text" maxlength="60" autocomplete="off" value="' + esc(e.title) + '"' + dis + ">" +
      '<label class="small" for="rt-ed-what">정확히 뭘 할지 (선택)</label><textarea id="rt-ed-what" class="rt-what-in" data-rt="1" rows="2" maxlength="300" placeholder="' + rtHint(e.scope) + '"' + dis + ">" + esc(e.what || "") + "</textarea>" +
      rtDayChips(e.days, "rteday", r.id, ok) + rtWhenFields("rt-ed", e.time, e.when, e.proj, ok, { rec: r.rec, goal: e.goal, unit: e.unit, poseEx: e.poseEx, id: r.id, times: e.times || [], whens: e.whens || [] }) + '<div class="row rt-mb"><button type="button" class="btn primary" data-act="rtedsave" data-id="' + id + '"' + dis + '>저장</button><button type="button" class="btn" data-act="rted" data-id="' + id + '">취소</button></div></div>';
  }
  function rtDueHtml(due, rows, day, w) {
    if (!due.length) return "";
    var map = day.routine || {}, counts = day.routineCount || {}, slotsMap = day.routineSlots || {};
    return "<div class='checks rt-due'>" + due.map(function (r) {
      var edIn = S.rtEd && S.rtEd.id === r.id && S.rtEd.inline ? rtEditPanel(r, w && S.rtReady && !S.rtBusy && !!S.main) : "";
      var whatHtml = r.what ? '<p class="rt-what">' + esc(r.what) + "</p>" : "";
      var dn0 = RTN.isDone(r, day.routine || {}, day.items, day.routineCount || {}, day.routineSlots || {}), cls = "rt-item" + (dn0 ? " rt-done" : "");   /* 끝낸 줄은 할 일 설명을 접어 짧게 (2026-12-20 긴 목록 정돈) */
      if (r.rec) return '<div class="' + cls + '">' + rtMeta(r, w) + edIn + whatHtml + checkRows([Object.assign({}, rows[r.rec], { label: r.title })], day, w, true) + "</div>";   /* 기록 루틴 = 그 기록 칸 그대로(체크 · 쓰기 칸 · 볼트 반영) */
      var cnt = RTN.countOf(counts, r.id), slots = RTN.slotsOf(r), multiSlot = !(r.goal > 0) && slots.length >= 2, st = multiSlot ? RTN.slotState(r, slotsMap) : null;
      var on = RTN.isDone(r, map, day.items, counts, slotsMap), pend = !!S.rtPend[r.id], dis = w && !pend ? "" : " disabled", id = esc(r.id);
      var badge = pend ? '<span class="pill">저장 중…</span>' : r.goal > 0 ? '<span class="pill num rt-cbadge">' + cnt + "/" + r.goal + esc(r.unit || "회") + "</span>" : multiSlot ? '<span class="pill num rt-cbadge">' + st.doneN + "/" + st.total + "</span>" : cnt > 0 ? '<span class="pill num rt-cbadge">' + cnt + esc(r.unit || "회") + "</span>" : "";
      var bar = r.goal > 0 ? '<div class="rt-bar" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(cnt / r.goal * 100)) + '%"></i></div>'
        : multiSlot ? '<div class="rt-bar" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(st.doneN / st.total * 100)) + '%"></i></div>' : "";
      var slotCtl = multiSlot ? '<div class="rt-slots" role="group" aria-label="' + esc(r.title) + ' 시간대별 체크">' + slots.map(function (s) {
        var sd = !!st.map[s.k];
        return '<button type="button" class="chip rt-sl' + (sd ? " on" : "") + '" data-act="rtslot" data-id="' + id + '" data-slot="' + esc(s.k) + '" aria-pressed="' + sd + '"' + dis + ">" + (sd ? "✓ " : "") + esc(s.label) + "</button>";
      }).join("") + "</div>" : "";
      var cntCtl = "";
      if (r.goal > 0) {
        var isSet = r.unit === "세트", numOpen = S.rtNumId === r.id;
        cntCtl = '<div class="rt-cnt" role="group" aria-label="' + esc(r.title) + ' 카운팅">' +
          '<button type="button" class="btn rt-cb" data-act="rtcnt" data-id="' + id + '" data-d="-1"' + (w && !pend && cnt > 0 ? "" : " disabled") + ' aria-label="1 빼기">−1</button>' +
          '<button type="button" class="btn rt-cb primary" data-act="rtcnt" data-id="' + id + '" data-d="1"' + dis + '>＋1' + (isSet ? "세트" : "") + "</button>" +
          (!isSet && r.goal >= 10 ? '<button type="button" class="btn rt-cb" data-act="rtcnt" data-id="' + id + '" data-d="5"' + dis + '>＋5</button>' : "") +
          (!isSet && r.goal >= 20 ? '<button type="button" class="btn rt-cb" data-act="rtcnt" data-id="' + id + '" data-d="10"' + dis + '>＋10</button>' : "") +
          '<button type="button" class="btn rt-cb" data-act="rtnum" data-id="' + id + '" aria-expanded="' + numOpen + '"' + dis + '>✎ 직접</button>' +
          (r.poseEx ? '<a class="btn rt-cb" href="../pose/#cam/rt/' + esc(encodeURIComponent(r.id)) + '">◉ 카메라</a>' : "") +
          (RTN.scopeOf(r) === "personal" ? '<button type="button" class="btn rt-cb" data-act="wcgo" data-v="' + id + '" data-key="workout">🔢 크게 세기</button>' : "") + "</div>" +   /* 운동 칸 「바로 세기」에서 크게 (home-wocount.js, 2026-12-27) */
          (numOpen ? '<div class="rt-numbox"><input id="rt-num-val" data-rt="1" type="number" inputmode="numeric" min="0" max="9999" placeholder="횟수" value="' + esc(S.rtNumVal) + '"' + dis + '><button type="button" class="btn primary rt-cb" data-act="rtnumadd" data-id="' + id + '"' + dis + '>＋ 더하기</button><button type="button" class="btn rt-cb" data-act="rtnumset" data-id="' + id + '"' + dis + '>이 값으로</button></div>' : "");
      }
      return '<div class="' + cls + '">' + rtMeta(r, w) + edIn + '<button type="button" class="rt-ck' + (on ? " on" : "") + '" data-act="rtcheck" data-id="' + id + '" aria-pressed="' + on + '"' + dis + '><span class="box">' + CHECK_SVG + '</span><span class="rt-t">' + rtAreaLabel(r) + esc(r.title) + "</span>" + badge + "</button>" + whatHtml + bar + slotCtl + cntCtl + "</div>";
    }).join("") + "</div>";
  }
  function rtMine(list, w) {
    var h = '<div class="rt-mine" id="rt-mine">', off = S.rt.filter(function (r) { return r.paused; });
    if (S.rtMsg) h += '<p class="dq-msg' + (S.rtMsg.err ? " err" : "") + '" role="' + (S.rtMsg.err ? "alert" : "status") + '">' + esc(S.rtMsg.t) + (S.rtMsg.undo && S.rtUndo ? ' <button type="button" class="btn" data-act="rtundo">되돌리기</button>' : "") + "</p>";
    return h + foldHtml("rtEdit", "⚙ 루틴 관리 · 더하기 · 고치기 · 지우기" + (off.length ? ' <span class="pill">쉬는 중 ' + off.length + "</span>" : ""), rtManage(list, w) + brdManage(), { flat: true, open: !S.rt.length }) + "</div>";   /* 처음(루틴 0개)엔 더하기 칸을 펼쳐 둠 */
  }
  /* 요일 고르기 — 매일 · 평일 · 주말 한 번에, 요일 칩은 켜고 끄기(빈 배열 = 매일, 하루는 꼭 남김) */
  function rtDayChips(cur, act, id, ok) {
    var d = RTN.cleanDays(cur), s = d.join(","), dis = ok ? "" : " disabled", aid = esc(id || "");
    var pre = [["매일", ""], ["평일", "1,2,3,4,5"], ["주말", "0,6"]].map(function (x) { var on = s === x[1]; return '<button type="button" class="chip' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-act="' + act + '" data-id="' + aid + '" data-days="' + x[1] + '"' + dis + ">" + x[0] + "</button>"; }).join("");
    var dw = [1, 2, 3, 4, 5, 6, 0].map(function (i) { var on = !d.length || d.indexOf(i) >= 0; return '<button type="button" class="chip rt-dw' + (on ? " on" : "") + '" aria-pressed="' + on + '" aria-label="' + RTN.DOW[i] + '요일" data-act="' + act + '" data-id="' + aid + '" data-dw="' + i + '"' + dis + ">" + RTN.DOW[i] + "</button>"; }).join("");
    return '<div class="rt-days" role="group" aria-label="반복 요일">' + pre + '<span class="rt-sep" aria-hidden="true"></span>' + dw + "</div>";
  }
  function rtChipDays(t, cur) {
    var p = t.getAttribute("data-days"); if (p != null) return p ? p.split(",").map(Number) : [];
    var base = RTN.cleanDays(cur), i = +t.getAttribute("data-dw"); if (!base.length) base = [0, 1, 2, 3, 4, 5, 6];
    var k = base.indexOf(i); if (k >= 0) base.splice(k, 1); else base.push(i);
    return base.length ? RTN.cleanDays(base) : null;
  }
  /* 상황(들) · 시간(들) · 프로젝트 · 목표(카운팅) 칸 — 새 루틴(pre "rt-new") · 고치기(pre "rt-ed")가 같은 부품을 쓴다 */
  function rtWhenFields(pre, time, when, proj, ok, opt) {
    var dis = ok ? "" : " disabled", ps = projMain().map(function (p) { return p.name; }), o = opt || {}, isNew = pre === "rt-new", aid = esc(o.id || "");
    var ts = RTN.cleanTimes(o.times || []), ws = RTN.cleanWhens(o.whens || []);
    if (proj && ps.indexOf(proj) < 0) ps.push(proj);   /* 지금 목록에 없는 프로젝트도 고른 값은 남김 */
    var chips = '<div class="rt-cues" role="group" aria-label="언제 할지 빠른 선택 (여러 개 가능)">' + RTN.WHEN_PRESETS.map(function (p) { var on = ws.indexOf(p) >= 0; return '<button type="button" class="chip' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-act="' + (isNew ? "rtnewwhen" : "rtedwhen") + '" data-id="' + aid + '" data-v="' + esc(p) + '"' + dis + ">" + esc(p) + "</button>"; }).join("") + "</div>";
    var picked = (ts.length || ws.length) ? '<div class="rt-picked" aria-label="지정한 시간 · 상황">' +
      ts.map(function (t0) { return '<button type="button" class="chip on" data-act="' + (isNew ? "rtnewtimedel" : "rtedtimedel") + '" data-id="' + aid + '" data-v="' + esc(t0) + '"' + dis + ' aria-label="' + esc(t0) + ' 빼기">⏰ ' + esc(t0) + " ✕</button>"; }).join("") +
      ws.map(function (w0) { return '<button type="button" class="chip on" data-act="' + (isNew ? "rtnewwhendel" : "rtedwhendel") + '" data-id="' + aid + '" data-v="' + esc(w0) + '"' + dis + ' aria-label="' + esc(w0) + ' 빼기">📌 ' + esc(w0) + " ✕</button>"; }).join("") + "</div>" : "";
    var extra = o.rec ? "" : '<label class="small">목표 수 (카운팅)<input type="number" inputmode="numeric" min="0" max="9999" id="' + pre + '-goal" data-rt="1" placeholder="비우면 단순 체크" value="' + (o.goal > 0 ? esc(o.goal) : "") + '"' + dis + '></label><label class="small">단위<input type="text" id="' + pre + '-unit" data-rt="1" maxlength="10" autocomplete="off" placeholder="회 · 세트 · 잔" value="' + esc(o.unit || "") + '"' + dis + '></label>';
    if (!o.rec && (isNew ? S.rtNewArea : S.rtEd).scope === "personal") extra += '<label class="small">운동 앱 연결 (선택)<input type="text" id="' + pre + '-pose" data-rt="1" maxlength="60" autocomplete="off" placeholder="예: 스쿼트, 턱걸이" value="' + esc(o.poseEx || "") + '"' + dis + "></label>";
    return chips + picked + '<div class="rt-when">' +
      '<label class="small rt-slotin">언제 · 상황 직접 추가 (여러 개 가능)<div class="rt-inrow"><input type="text" id="' + pre + '-when" data-rt="1" maxlength="40" autocomplete="off" placeholder="예: 아침 식사 후, 저녁 식사 후" value="' + esc(when || "") + '"' + dis + '><button type="button" class="btn rt-addbtn" data-act="' + (isNew ? "rtnewwhenadd" : "rtedwhenadd") + '" data-id="' + aid + '"' + dis + '>＋ 추가</button></div></label>' +
      '<label class="small rt-slotin">할 시간 추가 (여러 개 가능)<div class="rt-inrow"><input type="time" id="' + pre + '-time" data-rt="1" value="' + esc(time || "") + '"' + dis + '><button type="button" class="btn rt-addbtn" data-act="' + (isNew ? "rtnewtimeadd" : "rtedtimeadd") + '" data-id="' + aid + '"' + dis + '>＋ 추가</button></div></label>' +
      '<label class="small">프로젝트<select id="' + pre + '-proj" data-rt="1"' + dis + '><option value="">프로젝트 없음</option>' + ps.map(function (n) { return '<option value="' + esc(n) + '"' + (n === proj ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("") + "</select></label>" + extra + "</div>";
  }
  function rtManage(list, w) {
    var ok = w && S.rtReady && !S.rtBusy && !!S.main, h = "";
    var scope = S.rtNewArea.scope, examples = scope === "business" ? ["문의 답변 확인", "주문·배송 점검"] : scope === "channel" ? ["댓글 확인", "다음 콘텐츠 준비", "일요일 채널 점검"] : [];
    h += '<div class="rt-add' + (S.rtDraft ? " has-title" : "") + '">' + rtAreaFields("rt-new", S.rtNewArea, ok) +
      (examples.length ? '<div class="rt-cues rt-examples"><span class="small muted">예시</span>' + examples.map(function (n) {
        return '<button type="button" class="chip" data-act="rtexample" data-v="' + n + '"' + (ok ? "" : " disabled") + '>' + n + '</button>';
      }).join("") + '</div>' : "") + '<label class="small" for="rt-new">새 루틴 · 할 일 · 요일 · 시간 · 상황</label><div class="rt-addrow"><input id="rt-new" data-rt="1" type="text" maxlength="60" autocomplete="off" placeholder="' + (examples[0] || "예: 식사 후 영양제 · 스쿼트") + '" value="' + esc(S.rtDraft) + '"' + (ok ? "" : " disabled") + '><button type="button" class="btn primary" data-act="rtadd"' + (ok ? "" : " disabled") + '>＋ 더하기</button></div>' +
      '<textarea id="rt-new-what" class="rt-what-in" data-rt="1" rows="2" maxlength="300" placeholder="정확히 뭘 할지 (선택) — ' + rtHint(scope) + '"' + (ok ? "" : " disabled") + ">" + esc(S.rtNewWhat) + "</textarea>" +
      rtDayChips(S.rtNewDays, "rtnewday", "", ok) + rtWhenFields("rt-new", S.rtNewTime, S.rtNewWhen, S.rtNewProj, ok, { goal: S.rtNewGoal, unit: S.rtNewUnit, poseEx: S.rtNewPose, times: S.rtNewTimes, whens: S.rtNewWhens }) + "</div>";
    if (!S.main) h += '<p class="small muted">기본 기록 칸을 읽은 뒤에 더할 수 있어요 — 같은 이름을 막으려고요.</p>';
    /* 아직 루틴이 아닌 기록 칸 — 눌러서 루틴으로(지운 기본 기록 루틴도 여기서 다시) */
    var has = {}; S.rt.forEach(function (r) { if (r.rec) has[r.rec] = 1; });
    var free = list.filter(function (x) { return !has[x.key]; });
    if (scope === "personal" && free.length) h += '<div class="rt-recs"><span class="small muted">기록 칸을 루틴으로</span>' + free.map(function (x) { return '<button type="button" class="chip" data-act="rtaddrec" data-key="' + esc(x.key) + '"' + (ok ? "" : " disabled") + ">＋ " + esc(x.label) + "</button>"; }).join("") + "</div>";
    var on = S.rt.filter(function (r) { return !r.paused; }), off = S.rt.filter(function (r) { return r.paused; });
    if (on.length) h += '<h4 class="rt-h4">켜진 루틴 ' + on.length + "</h4><ul class=\"rt-mng\">" + on.map(function (r) { return rtMngRow(r, ok); }).join("") + "</ul>";
    if (off.length) h += '<h4 class="rt-h4">쉬는 루틴 ' + off.length + "</h4><ul class=\"rt-mng\">" + off.map(function (r) { return rtMngRow(r, ok); }).join("") + "</ul>";
    if (S.rtBusy) h += '<p class="small muted" role="status">저장 중…</p>';
    return h;
  }
  /* 관리 한 줄 — ✏ 고치기(이름 · 할 일 · 요일 · 시간 · 상황 · 프로젝트 · 목표) · 쉬기/다시 켜기 · 🗑 지우기(한 번 더 묻고, 지운 뒤 되돌리기 한 번) */
  function rtMngRow(r, ok) {
    var ed = !!(S.rtEd && S.rtEd.id === r.id && !S.rtEd.inline), del = S.rtDel === r.id, dis = ok ? "" : " disabled", id = esc(r.id);
    var ts = Array.isArray(r.times) && r.times.length ? r.times : (r.time ? [r.time] : []);
    var ws = Array.isArray(r.whens) && r.whens.length ? r.whens : (r.when ? [r.when] : []);
    var h = '<li class="rt-m' + (r.paused ? " off" : "") + '"><div class="rt-mh"><span class="rt-t">' + rtAreaLabel(r) + esc(r.title) + '</span><span class="pill">' + esc(r.paused ? "쉬는 중 · " + md(r.paused) + "부터" : RTN.daysLabel(r.days)) + "</span>" + (ts.length ? '<span class="pill num">⏰ ' + esc(ts.join(" · ")) + "</span>" : "") + (ws.length ? '<span class="pill">📌 ' + esc(ws.join(" · ")) + "</span>" : "") + (r.goal > 0 ? '<span class="pill num">🎯 ' + r.goal + esc(r.unit || "회") + "</span>" : "") + (r.poseEx ? '<span class="pill">🏋️ ' + esc(r.poseEx) + "</span>" : "") + (r.proj ? '<span class="pill">📁 ' + esc(r.proj) + "</span>" : "") + (r.rec ? '<span class="pill">기록 칸</span>' : "") + "</div>" + (r.what && !ed ? '<p class="rt-what-m small muted">' + esc(r.what) + "</p>" : "");
    if (ed) {
      h += rtEditPanel(r, ok);
    } else if (del) {
      h += '<div class="rt-del" role="alert"><p class="small">「' + esc(r.title) + "」 루틴을 지울까요? " + (r.rec ? "기록 칸과 지난 기록은 그대로 남아요(「그 밖의 기록」)." : "지난 체크 기록은 남아요.") + '</p><div class="row rt-mb"><button type="button" class="btn danger" data-act="rtdelyes" data-id="' + id + '"' + dis + '>지우기</button><button type="button" class="btn" data-act="rtdelno" data-id="' + id + '">취소</button></div></div>';
    } else {
      h += '<div class="row rt-mb"><button type="button" class="btn" data-act="rted" data-id="' + id + '" aria-expanded="false"' + dis + ">✏ 고치기</button>" + (r.paused ? '<button type="button" class="btn" data-act="rtresume" data-id="' + id + '"' + dis + ">다시 켜기</button>" : '<button type="button" class="btn" data-act="rtpause" data-id="' + id + '"' + dis + ">쉬기</button>") + '<button type="button" class="btn" data-act="rtdel" data-id="' + id + '"' + dis + ">🗑 지우기</button></div>";
    }
    return h + "</li>";
  }
  /* 목록 저장 — 서버에 닿은 뒤에만 「저장했어요」, 실패면 원래 목록으로 되돌림.
     실패한 값이 받침(shim) 사본으로 다시 와도 보이지 않게 S.rtBad 로 거른다(다음 성공 · 다른 서버 값이 오면 풀림) */
  function rtSave(res, msg, undo) {
    if (res.err) {
      S.rtMsg = { t: res.err, err: true }; render();
      var msg = document.querySelector("#rt-mine .dq-msg");
      if (msg) msg.scrollIntoView({ block: "center" });
      return Promise.resolve(false);
    }
    if (!rtLive()) { S.rtMsg = { t: "날짜가 바뀌었어요 — 새로고침한 뒤 바꿔 주세요", err: true }; render(); return Promise.resolve(false); }
    if (!S.db || S.readOnly || !S.rtReady || S.rtBusy) return Promise.resolve(false);
    var prev = S.rt, next = res.list;
    S.rt = next; S.rtBusy = true; S.rtMsg = null; render();
    return S.db.doc("marks/routines").set(RTN.toDoc(next)).then(function () {
      S.rtBusy = false; S.rtBad = null; S.rtUndo = undo || null; S.rtMsg = { t: msg, undo: !!undo }; render(); return true;
    }, function (e) {
      S.rtBusy = false; S.rtBad = JSON.stringify(next); S.rt = prev;
      S.rtMsg = { t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결 확인") + ") — 잠시 뒤 다시 해 주세요", err: true }; render(); return false;
    });
  }
  function rtFind(id) { return S.rt.filter(function (r) { return r.id === id; })[0]; }
  /* 그날 체크 — 오늘 문서(checks/<오늘>)의 routine / routineCount 칸만. 실패하면 원래대로(updatedAt 을 올려 늦게 온 실패 사본에 덮이지 않게) */
  function rtCheck(id) {
    var r = rtFind(id);
    if (!rtLive()) { S.rtMsg = { t: "날짜가 바뀌었어요 — 새로고침한 뒤 오늘 루틴을 체크해 주세요", err: true }; render(); return; }
    if (!r || !RTN.isDue(r, TODAY) || !S.rtReady || !S.checksLive || S.rtPend[id]) return;
    if (r.goal > 0) { var cur = RTN.countOf((curDay(TODAY).routineCount || {}), id); rtCount(id, cur >= r.goal ? 0 : r.goal, true); return; }
    if (!r.rec && RTN.slotsOf(r).length >= 2) { rtSlot(id, null); return; }
    var had = (curDay(TODAY).routine || {})[id] || null, at = new Date().toISOString();
    S.rtPend[id] = true; S.rtMsg = null;
    var p = saveDay(function (b) { b.routine = RTN.toggle(b.routine, id, at); }, false, TODAY);
    if (!p) { delete S.rtPend[id]; render(); return; }
    p.then(function () { delete S.rtPend[id]; softRender(); }, function () {
      delete S.rtPend[id];
      var c = S.checks[TODAY];
      if (c) { c.routine = Object.assign({}, c.routine || {}); if (had) c.routine[id] = had; else delete c.routine[id]; c.updatedAt = new Date().toISOString(); }
      S.rtMsg = { t: "「" + r.title + "」 체크를 저장하지 못해 되돌렸어요 — 잠시 뒤 다시 눌러 주세요", err: true }; render();
    });
  }
  /* 여러 시간대/상황 슬롯 개별 체크 또는 전체 토글 (slotKey == null 이면 전체) */
  function rtSlot(id, slotKey) {
    var r = rtFind(id);
    if (!rtLive()) { S.rtMsg = { t: "날짜가 바뀌었어요 — 새로고침한 뒤 오늘 루틴을 체크해 주세요", err: true }; render(); return; }
    if (!r || r.rec || !RTN.isDue(r, TODAY) || !S.rtReady || !S.checksLive || S.rtPend[id]) return;
    var d0 = curDay(TODAY), had = (d0.routine || {})[id] || null, hadS = (d0.routineSlots || {})[id] ? JSON.parse(JSON.stringify(d0.routineSlots[id])) : null, at = new Date().toISOString();
    S.rtPend[id] = true; S.rtMsg = null;
    var p = saveDay(function (b) {
      var res = slotKey ? RTN.toggleSlot(b, r, slotKey, at) : RTN.toggleAllSlots(b, r, at);
      b.routine = res.routine; b.routineSlots = res.routineSlots;
    }, false, TODAY);
    if (!p) { delete S.rtPend[id]; render(); return; }
    p.then(function () { delete S.rtPend[id]; softRender(); }, function () {
      delete S.rtPend[id];
      var c = S.checks[TODAY];
      if (c) {
        c.routine = Object.assign({}, c.routine || {}); if (had) c.routine[id] = had; else delete c.routine[id];
        c.routineSlots = Object.assign({}, c.routineSlots || {}); if (hadS) c.routineSlots[id] = hadS; else delete c.routineSlots[id];
        c.updatedAt = new Date().toISOString();
      }
      S.rtMsg = { t: "「" + r.title + "」 체크를 저장하지 못해 되돌렸어요 — 잠시 뒤 다시 눌러 주세요", err: true }; render();
    });
  }
  function rtCount(id, val, exact) {
    var r = rtFind(id);
    if (!rtLive()) { S.rtMsg = { t: "날짜가 바뀌었어요 — 새로고침한 뒤 오늘 루틴을 기록해 주세요", err: true }; render(); return; }
    if (!r || r.rec || !RTN.isDue(r, TODAY) || !S.rtReady || !S.checksLive || S.rtPend[id]) return;
    var d0 = curDay(TODAY), had = (d0.routine || {})[id] || null, hadC = (d0.routineCount || {})[id], at = new Date().toISOString();
    S.rtPend[id] = true; S.rtMsg = null;
    var p = saveDay(function (b) {
      var res = exact ? RTN.setCount(b, r, val, at) : RTN.addCount(b, r, val, at);
      b.routine = res.routine; b.routineCount = res.routineCount;
    }, false, TODAY);
    if (!p) { delete S.rtPend[id]; render(); return; }
    p.then(function () { delete S.rtPend[id]; softRender(); }, function () {
      delete S.rtPend[id];
      var c = S.checks[TODAY];
      if (c) {
        c.routine = Object.assign({}, c.routine || {}); if (had) c.routine[id] = had; else delete c.routine[id];
        c.routineCount = Object.assign({}, c.routineCount || {}); if (hadC != null) c.routineCount[id] = hadC; else delete c.routineCount[id];
        c.updatedAt = new Date().toISOString();
      }
      S.rtMsg = { t: "「" + r.title + "」 카운트를 저장하지 못해 되돌렸어요 — 잠시 뒤 다시 눌러 주세요", err: true }; render();
    });
  }
  function rtNumApply(id, exact) {
    var el = document.getElementById("rt-num-val"), raw = el ? el.value : S.rtNumVal, n = parseInt(raw, 10);
    if (isNaN(n) || n < 0 || (!exact && n === 0)) { S.rtMsg = { t: "0보다 큰 숫자를 써 주세요", err: true }; render(); return; }
    S.rtNumId = ""; S.rtNumVal = ""; rtCount(id, n, exact);
  }
  /* 쓰는 칸 값 → 상태(다시 그려도 남게). 새 루틴 칸 · 고치기 칸 */
  function rtInput(el) {
    var v = el.value;
    if (el.id === "rt-new-owner") S.rtNewArea.owner = v;
    else if (el.id === "rt-ed-owner" && S.rtEd) S.rtEd.owner = v;
    else if (el.id === "rt-new") { S.rtDraft = v; el.closest(".rt-add").classList.toggle("has-title", !!v); } else if (el.id === "rt-new-what") S.rtNewWhat = v; else if (el.id === "rt-new-time") S.rtNewTime = v; else if (el.id === "rt-new-when") S.rtNewWhen = v; else if (el.id === "rt-new-proj") S.rtNewProj = v;
    else if (el.id === "rt-new-goal") S.rtNewGoal = v; else if (el.id === "rt-new-unit") S.rtNewUnit = v; else if (el.id === "rt-new-pose") S.rtNewPose = v;
    else if (el.id === "rt-num-val") S.rtNumVal = v;
    else if (S.rtEd) {
      if (el.id === "rt-ed-title") S.rtEd.title = v; else if (el.id === "rt-ed-what") S.rtEd.what = v; else if (el.id === "rt-ed-time") S.rtEd.time = v; else if (el.id === "rt-ed-when") S.rtEd.when = v; else if (el.id === "rt-ed-proj") S.rtEd.proj = v;
      else if (el.id === "rt-ed-goal") S.rtEd.goal = v; else if (el.id === "rt-ed-unit") S.rtEd.unit = v; else if (el.id === "rt-ed-pose") S.rtEd.poseEx = v;
    }
  }
  function rtSyncInputs() { ["rt-new", "rt-new-owner", "rt-ed-owner", "rt-new-what", "rt-new-time", "rt-new-when", "rt-new-proj", "rt-new-goal", "rt-new-unit", "rt-new-pose", "rt-ed-title", "rt-ed-what", "rt-ed-time", "rt-ed-when", "rt-ed-proj", "rt-ed-goal", "rt-ed-unit", "rt-ed-pose"].forEach(function (k) { var el = document.getElementById(k); if (el) rtInput(el); }); }
  function rtLabels() { return todayList().map(function (x) { return x.label; }); }
  function rtWhenMsg(r) { return [r.owner, RTN.daysLabel(r.days), RTN.whenLabel(r), r.goal > 0 ? r.goal + (r.unit || "회") : "", r.poseEx ? "🏋️ " + r.poseEx : "", r.proj].filter(Boolean).join(" · "); }
  function rtAdd() {
    if (!S.main) return;
    rtSyncInputs();
    /* 기록 칸 이름을 쓰면(아직 루틴이 아닌 칸) 그 기록 칸을 루틴으로 */
    var k = S.rtDraft.replace(/\s/g, "").toLowerCase(), row = todayList().filter(function (x) { return x.label.replace(/\s/g, "").toLowerCase() === k; })[0];
    var rec = S.rtNewArea.scope === "personal" && row && !S.rt.some(function (r) { return r.rec === row.key; }) ? row.key : "";
    var res = RTN.add(S.rt, S.rtDraft, S.rtNewDays, new Date(), rtLabels(), { scope: S.rtNewArea.scope, owner: S.rtNewArea.owner, what: S.rtNewWhat, time: S.rtNewTime, times: S.rtNewTimes, when: S.rtNewWhen, whens: S.rtNewWhens, proj: S.rtNewProj, rec: rec, goal: S.rtNewGoal, unit: S.rtNewUnit, poseEx: S.rtNewPose });
    rtSave(res, res.item ? "「" + res.item.title + "」 루틴을 더했어요 · " + rtWhenMsg(res.item) : "").then(function (ok) { if (ok) { if (S.rtFilter !== "all") S.rtFilter = res.item.scope; S.rtNewArea.owner = ""; S.rtDraft = ""; S.rtNewWhat = ""; S.rtNewDays = []; S.rtNewTime = ""; S.rtNewTimes = []; S.rtNewWhen = ""; S.rtNewWhens = []; S.rtNewProj = ""; S.rtNewGoal = ""; S.rtNewUnit = ""; S.rtNewPose = ""; render(); } });
  }
  function rtAddRec(key) {
    var row = todayList().filter(function (x) { return x.key === key; })[0]; if (!row) return;
    rtSyncInputs();
    var res = RTN.add(S.rt, row.label, S.rtNewDays, new Date(), [], { what: S.rtNewWhat, time: S.rtNewTime, times: S.rtNewTimes, when: S.rtNewWhen, whens: S.rtNewWhens, proj: S.rtNewProj, rec: key });
    rtSave(res, res.item ? "「" + res.item.title + "」 기록 칸을 루틴으로 · " + rtWhenMsg(res.item) : "").then(function (ok) { if (ok) { S.rtNewWhat = ""; S.rtNewDays = []; S.rtNewTime = ""; S.rtNewTimes = []; S.rtNewWhen = ""; S.rtNewWhens = []; S.rtNewProj = ""; render(); } });
  }
  function rtEdSave(id) {
    if (!S.rtEd || S.rtEd.id !== id) return;
    rtSyncInputs();
    var r = rtFind(id), e = S.rtEd, own = r && r.rec ? (todayList().filter(function (x) { return x.key === r.rec; })[0] || {}).label : null;
    var res = RTN.update(S.rt, id, { scope: e.scope, owner: e.owner, title: e.title, what: e.what, days: e.days, time: e.time, times: e.times, when: e.when, whens: e.whens, proj: e.proj, goal: e.goal, unit: e.unit, poseEx: e.poseEx }, rtLabels().filter(function (l) { return l !== own; }));   /* 기록 루틴은 제 기록 칸 이름으로 돌아가도 됨 */
    rtSave(res, res.item ? "「" + res.item.title + "」 고쳤어요 · " + rtWhenMsg(res.item) : "").then(function (ok) { if (ok) { if (S.rtFilter !== "all" && res.item.scope !== RTN.scopeOf(r)) S.rtFilter = res.item.scope; S.rtEd = null; render(); } });
  }
  /* 루틴 칸 머리의 「✍ 바로 기록」 — 옛 건너뛰기(rtskip)도 이제 ✍ 기록 탭으로 바꾸기 */
  function rtSkip(ev) { return tdPaneGo("day", ev); }
  function rtAct(act, t, ev) {
    if (!/^rt/.test(act || "")) return false;
    var id = t.getAttribute("data-id");
    if (act === "rtfilter") {
      rtSyncInputs(); S.rtFilter = t.getAttribute("data-v");
      if (S.rtFilter !== "all" && !S.rtDraft && !S.rtNewWhat && !S.rtNewArea.owner) S.rtNewArea.scope = S.rtFilter;
      render(); return true;
    }
    if (act === "rtstart") {
      rtSyncInputs();
      S.thOpen.rtEdit = true; render();
      var start = document.getElementById("rt-new-owner") || document.getElementById("rt-new");
      if (start) { start.scrollIntoView({ block: "center" }); start.focus({ preventScroll: true }); }
      return true;
    }
    if (act === "rtarea") {
      rtSyncInputs();
      var draft = t.getAttribute("data-pre") === "rt-new" ? S.rtNewArea : S.rtEd, scope = t.getAttribute("data-v");
      if (draft && draft.scope !== scope) { draft.scope = scope; draft.owner = ""; render(); }
      return true;
    }
    if (act === "rtexample") {
      rtSyncInputs();
      if (S.rtDraft.trim()) { render(); return true; }
      S.rtDraft = t.getAttribute("data-v");
      if (S.rtDraft === "일요일 채널 점검") S.rtNewDays = [0];
      render(); return true;
    }
    if (act === "rtskip") { rtSkip(ev); return true; }
    if (act === "rtreload") { location.reload(); return true; }
    if (act === "rtcheck") { rtCheck(id); return true; }
    if (act === "rtslot") { rtSlot(id, t.getAttribute("data-slot") || ""); return true; }
    if (act === "rtcnt") { rtCount(id, +t.getAttribute("data-d") || 0, false); return true; }
    if (act === "rtnum") { S.rtNumId = S.rtNumId === id ? "" : id; S.rtNumVal = ""; render(); if (S.rtNumId) setTimeout(function () { var el = document.getElementById("rt-num-val"); if (el) el.focus(); }, 0); return true; }
    if (act === "rtnumadd") { rtNumApply(id, false); return true; }
    if (act === "rtnumset") { rtNumApply(id, true); return true; }
    if (act === "rtadd") { rtAdd(); return true; }
    if (act === "rtaddrec") { rtAddRec(t.getAttribute("data-key")); return true; }
    if (act === "rtnewday") { rtSyncInputs(); var nd = rtChipDays(t, S.rtNewDays); if (nd) { S.rtNewDays = nd; render(); } return true; }
    if (act === "rtnewwhen") { rtSyncInputs(); var wv = t.getAttribute("data-v") || "", wi = S.rtNewWhens.indexOf(wv); if (wi >= 0) S.rtNewWhens.splice(wi, 1); else S.rtNewWhens = RTN.cleanWhens(S.rtNewWhens, wv); render(); return true; }
    if (act === "rtnewwhenadd") { rtSyncInputs(); if (S.rtNewWhen.trim()) { S.rtNewWhens = RTN.cleanWhens(S.rtNewWhens, S.rtNewWhen); S.rtNewWhen = ""; render(); } return true; }
    if (act === "rtnewwhendel") { rtSyncInputs(); var wd = t.getAttribute("data-v") || ""; S.rtNewWhens = S.rtNewWhens.filter(function (x) { return x !== wd; }); render(); return true; }
    if (act === "rtnewtimeadd") { rtSyncInputs(); if (RTN.cleanTime(S.rtNewTime)) { S.rtNewTimes = RTN.cleanTimes(S.rtNewTimes, S.rtNewTime); S.rtNewTime = ""; render(); } return true; }
    if (act === "rtnewtimedel") { rtSyncInputs(); var td = t.getAttribute("data-v") || ""; S.rtNewTimes = S.rtNewTimes.filter(function (x) { return x !== td; }); render(); return true; }
    if (act === "rtedgo") {   /* 오늘 루틴 줄에서 바로 — 그 줄 아래에 고치기 칸(할 일 · 요일 · 시간 · 상황 · 프로젝트 · 목표) */
      var rg = rtFind(id), was = S.rtEd && S.rtEd.id === id && S.rtEd.inline; S.rtDel = null;
      S.rtEd = was || !rg ? null : { id: id, title: rg.title, scope: RTN.scopeOf(rg), owner: rg.owner || "", what: rg.what || "", days: rg.days.slice(), time: "", times: (rg.times || (rg.time ? [rg.time] : [])).slice(), when: "", whens: (rg.whens || (rg.when ? [rg.when] : [])).slice(), proj: rg.proj || "", goal: rg.goal || "", unit: rg.unit || "", poseEx: rg.poseEx || "", inline: true };
      render(); if (S.rtEd) setTimeout(function () { var el = document.getElementById("rt-ed-what") || document.getElementById("rt-ed-when"); if (el) { try { el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); } catch (e) {} } }, 0);
      return true;
    }
    if (act === "rted") { var r0 = rtFind(id); S.rtDel = null; S.rtEd = S.rtEd && S.rtEd.id === id ? null : (r0 ? { id: id, title: r0.title, scope: RTN.scopeOf(r0), owner: r0.owner || "", what: r0.what || "", days: r0.days.slice(), time: "", times: (r0.times || (r0.time ? [r0.time] : [])).slice(), when: "", whens: (r0.whens || (r0.when ? [r0.when] : [])).slice(), proj: r0.proj || "", goal: r0.goal || "", unit: r0.unit || "", poseEx: r0.poseEx || "" } : null); render(); return true; }
    if (act === "rteday") { if (S.rtEd && S.rtEd.id === id) { rtSyncInputs(); var ed = rtChipDays(t, S.rtEd.days); if (ed) { S.rtEd.days = ed; render(); } } return true; }
    if (act === "rtedwhen") { if (S.rtEd && S.rtEd.id === id) { rtSyncInputs(); var ev2 = t.getAttribute("data-v") || "", ei2 = S.rtEd.whens.indexOf(ev2); if (ei2 >= 0) S.rtEd.whens.splice(ei2, 1); else S.rtEd.whens = RTN.cleanWhens(S.rtEd.whens, ev2); render(); } return true; }
    if (act === "rtedwhenadd") { if (S.rtEd) { rtSyncInputs(); if (S.rtEd.when.trim()) { S.rtEd.whens = RTN.cleanWhens(S.rtEd.whens, S.rtEd.when); S.rtEd.when = ""; render(); } } return true; }
    if (act === "rtedwhendel") { if (S.rtEd) { rtSyncInputs(); var wd2 = t.getAttribute("data-v") || ""; S.rtEd.whens = S.rtEd.whens.filter(function (x) { return x !== wd2; }); render(); } return true; }
    if (act === "rtedtimeadd") { if (S.rtEd) { rtSyncInputs(); if (RTN.cleanTime(S.rtEd.time)) { S.rtEd.times = RTN.cleanTimes(S.rtEd.times, S.rtEd.time); S.rtEd.time = ""; render(); } } return true; }
    if (act === "rtedtimedel") { if (S.rtEd) { rtSyncInputs(); var td2 = t.getAttribute("data-v") || ""; S.rtEd.times = S.rtEd.times.filter(function (x) { return x !== td2; }); render(); } return true; }
    if (act === "rtedsave") { rtEdSave(id); return true; }
    if (act === "rtdel") { S.rtEd = null; S.rtDel = id; render(); return true; }
    if (act === "rtdelno") { S.rtDel = null; render(); return true; }
    if (act === "rtdelyes") { var rm = RTN.remove(S.rt, id); S.rtDel = null; rtSave(rm, rm.item ? "「" + rm.item.title + "」 루틴을 지웠어요" + (rm.item.rec ? " — 기록 칸은 「그 밖의 기록」에 그대로 있어요" : "") : "", rm.item ? { item: rm.item, index: rm.index } : null); return true; }
    if (act === "rtundo") { var u = S.rtUndo; if (!u) return true; rtSave(RTN.restore(S.rt, u.item, u.index), "「" + u.item.title + "」 루틴을 되살렸어요"); return true; }
    if (act === "rtpause") { var r2 = rtFind(id); rtSave(RTN.pause(S.rt, id, TODAY), "「" + (r2 ? r2.title : "") + "」 쉬는 중 — 「쉬는 루틴」에서 다시 켤 수 있어요"); if (S.rtEd && S.rtEd.id === id) S.rtEd = null; return true; }
    if (act === "rtresume") { var r3 = rtFind(id); rtSave(RTN.resume(S.rt, id), "「" + (r3 ? r3.title : "") + "」 다시 켰어요"); return true; }
    return true;
  }

  /* ---------- 오늘 체크 줄 — 오늘 탭은 보기, 기록 탭은 쓰기 ---------- */