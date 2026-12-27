  /* ---------- 🗣 큰바위 직접 훈련 하루 10개 — 오늘 루틴 기본 줄 (2026-12-27 · 세기는 br-daily.js BRDAY · 큰바위 쪽은 br-d10.js) ----------
     · 기본으로 보인다 — 루틴 목록(marks/routines)과 따로라 예전부터 쓰던 사람에게도 바로 생긴다. 빼면 marks/brdaily = { off: true, at } 로 남아 다시 안 생긴다(⚙ 루틴 관리에서 다시 넣기).
     · 진행은 큰바위가 올린 요약 br.day/main(읽기만) — 다른 날 요약이면 0. 줄 · ▶ 단추는 큰바위 #a/d10(다음 문제), ★ 칩은 그 상황으로 바로.
     · 빼기 · 다시 넣기는 marks/brdaily 를 서버에서 한 번 읽은 뒤에만(S.brdReady) · 실패하면 되돌림.
     · 오늘 목표 개수(2026-12-27 12:38 동욱 「세트 숫자도 수정 진행되게해 모솔앱도 마찬가지」) — − 숫자 ＋ 로 진행 중에도 바꾼다. br.d10/main = { day, goal, at } 한 장을
       큰바위 진행 띠와 같이 쓴다(그날만 · 날짜가 바뀌면 10 · 센 수는 그대로). 서버에서 읽은 뒤에만 쓰고(S.brgReady) 실패하면 되돌림.
     · 🗂 상황 고르기 — 큰바위를 열지 않아도 홈에서 바로: ★ 상황(br.fav/main · 아주 작음 — 처음 그릴 때 한 번 읽음) · 상황 목록(br.data/sit — 크다:
       고르기를 열 때 · ★ 상황이 있는데 이름을 모를 때만 읽고 이름 · 분류만 이 기기 home.brsits 에 하루 한 번, 앱 규칙 30). 누르면 큰바위 그 상황 「바로 답하기」.
       ☆ 넣기 · 빼기는 br.fav/main 을 서버에서 바로 읽고 그 한 칸만 바꿔 버전 맞춰 쓴다(BRAINY.read/put — 앱 규칙 26 · 큰바위 ★ 와 같은 문서). */
  var BRD_GO = "../bigrock/#a/d10", BRD_SITS = "home.brsits", BRD_MAXR = 20;
  S.brdPick = false; S.brdQ = ""; S.brdCat = ""; S.brSits = { st: "", list: [] }; S.brFav = null; S.brFavSt = ""; S.brgBusy = 0;
  function brdListen(db) {
    db.doc("br.day/main").onSnapshot(function (s) { S.brDay = s.exists ? s.data() : null; softRender(); }, function () {});
    db.doc("br.d10/main").onSnapshot(function (s) { if (!S.brgBusy) S.brGoal = s.exists ? s.data() : null; if (!(s.metadata && s.metadata.fromCache)) S.brgReady = true; softRender(); }, function () {});
    db.doc("marks/brdaily").onSnapshot(function (s) {
      if (!(s.metadata && s.metadata.fromCache)) S.brdReady = true;
      if (S.brdBusy) return;
      S.brdOff = !!(s.exists && s.data() && s.data().off); softRender();
    }, function () {});
  }
  function brdShown() { return !S.brdOff; }
  function brdView() { return BRDAY.view(S.brDay, TODAY, S.brGoal || null); }
  function brdTally() { if (!brdShown()) return { all: 0, dn: 0 }; return { all: 1, dn: brdView().done ? 1 : 0 }; }
  function brdHref(s, w) { return "../bigrock/#a/d10/" + encodeURIComponent(s) + (w ? "/" + encodeURIComponent(w) : ""); }
  /* ── 큰바위 ★ 상황 · 상황 목록 — 큰바위를 열지 않아도 ── */
  function brdFavLoad() {
    if (S.brFavSt === "load" || !window.BRAINY || !window.BRAINY.fetch) return;
    S.brFavSt = "load";
    window.BRAINY.fetch("br.fav/main").then(function (d) {
      S.brFav = (d && d.ids && typeof d.ids === "object") ? d.ids : {}; S.brFavSt = "ok";
      if (brdFavKeys().length && !brdSitsCache()) brdSitsLoad(false);   /* ★ 상황이 있는데 이름을 모르면 목록도 한 번 */
      softRender();
    }, function () { S.brFavSt = "err"; softRender(); });
  }
  function brdFavKeys() { var ids = S.brFav || {}; return Object.keys(ids).filter(function (k) { return k.indexOf("sit:") === 0; }).sort(function (a, b) { return String(ids[b]).localeCompare(String(ids[a])); }); }
  function brdSitsCache() { var c = lsGet(BRD_SITS, null); return c && c.d === TODAY && Array.isArray(c.list) ? c.list : null; }
  function brdSitsLoad(force) {
    if (S.brSits.st === "load") return;
    var c = !force && brdSitsCache(); if (c) { S.brSits = { st: "ok", list: c }; return; }
    if (!window.BRAINY || !window.BRAINY.fetch) { S.brSits = { st: "err", list: S.brSits.list }; return; }
    S.brSits = { st: "load", list: S.brSits.list }; softRender();
    window.BRAINY.fetch("br.data/sit").then(function (d) {
      var L = (d && Array.isArray(d.items) ? d.items : []).filter(function (x) { return x && x.id && x.opening && x.category && Array.isArray(x.skills) && x.skills.length; })
        .map(function (x) { return { s: String(x.id), t: String(x.title || "상황").slice(0, 60), c: String(x.category).slice(0, 12), w: String(x.skills[0] || "") }; });
      if (L.length) lsPut(BRD_SITS, { d: TODAY, list: L });   /* 빈 목록은 이 기기에 남기지 않는다(맥이 자료를 올린 뒤 바로 다시 읽게) */
      S.brSits = { st: "ok", list: L }; softRender();
    }, function () { S.brSits = { st: "err", list: S.brSits.list }; softRender(); });
  }
  function brdSitOf(id) { var L = S.brSits.st === "ok" ? S.brSits.list : brdSitsCache() || []; for (var i = 0; i < L.length; i++) if (L[i].s === id) return L[i]; return null; }
  /* ★ 칩 — 서버 ★(br.fav/main)가 먼저, 이름은 상황 목록 → 큰바위 요약 순 */
  function brdFavs(v) {
    if (S.brFavSt !== "ok") return v.favs;
    var sum = {}; v.favs.forEach(function (f) { sum[f.s] = f; });
    return brdFavKeys().map(function (k) { var sw = k.slice(4).split("/"), x = brdSitOf(sw[0]), f = sum[sw[0]]; return x || f ? { s: sw[0], w: sw[1] || "", t: (x && x.t) || f.t, c: (x && x.c) || f.c || "", done: v.sits.indexOf(sw[0]) >= 0 || !!(f && f.done) } : null; })
      .filter(Boolean).slice(0, 6);
  }
  function brdFavToggle(key) {
    if (!(S.db && !S.readOnly) || !window.BRAINY || !window.BRAINY.read) { S.brdMsg = { t: "로그인해야 ★ 를 바꿀 수 있어요", err: true }; render(); return; }
    if (S.brFavBusy) return;
    S.brFavBusy = true; S.brdMsg = null; render();
    var on = false;
    window.BRAINY.read("br.fav/main").then(function (r) {
      var d = r.data && typeof r.data === "object" ? JSON.parse(JSON.stringify(r.data)) : {}, ids = d.ids && typeof d.ids === "object" ? d.ids : {};
      var pre = key.slice(0, key.indexOf("/") + 1), had = Object.keys(ids).filter(function (k) { return k === key || k.indexOf(pre) === 0; });   /* 같은 상황 ★ 는 기술이 달라도 하나로 — 있으면 모두 빼기 */
      if (had.length) had.forEach(function (k) { delete ids[k]; }); else { ids[key] = new Date().toISOString(); on = true; }
      d.ids = ids;
      return window.BRAINY.put("br.fav/main", d, r.at).then(function () { return ids; });
    }).then(function (ids) {
      S.brFavBusy = false; S.brFav = ids; S.brFavSt = "ok"; S.brdMsg = { t: on ? "★ 큰바위 즐겨찾기에 넣었어요 — 오늘 루틴 줄에서 바로 열어요" : "★ 큰바위 즐겨찾기에서 뺐어요" }; render();
    }, function (e) {
      S.brFavBusy = false; S.brdMsg = { t: (e && e.code === "conflict" ? "그사이 큰바위에서 ★ 가 바뀌었어요 — 다시 눌러 주세요" : "★ 를 저장하지 못했어요 — 연결을 확인해 주세요"), err: true }; S.brFavSt = ""; brdFavLoad(); render();
    });
  }
  /* ── 오늘 목표 개수 ── */
  function brgCan() { return !!(S.db && !S.readOnly && S.brgReady && rtLive()); }
  function brgSave(n) {
    var v = BRDAY.clampGoal(n), cur = brdView().goal;
    if (!brgCan()) { S.brdMsg = { t: !S.db ? "로그인해야 목표를 바꿀 수 있어요" : !rtLive() ? "날짜가 바뀌었어요 — 새로고침해 주세요" : "오늘 목표를 아직 못 읽었어요 — 잠시 뒤 다시 눌러 주세요", err: true }; render(); return; }
    if (v === cur) { render(); return; }
    var prev = S.brGoal, doc = BRDAY.goalDoc(TODAY, v, new Date().toISOString());
    S.brGoal = doc; S.brgBusy++; S.brdMsg = null; render();
    S.db.doc("br.d10/main").set(doc).then(function () { S.brgBusy--; render(); }, function (e) {
      S.brgBusy--; if (S.brGoal === doc) S.brGoal = prev;
      S.brdMsg = { t: "목표를 저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결 확인") + ")", err: true }; render();
    });
  }
  function brgHtml(v) {
    var dis = brgCan() ? "" : " disabled";
    return '<span class="brd-goal" role="group" aria-label="오늘 목표 개수"><span class="small muted">오늘 목표</span>' +
      '<button type="button" class="btn brd-gb" data-act="brdgoal" data-v="-1"' + (dis || (v.goal > 1 ? "" : " disabled")) + ' aria-label="오늘 목표 하나 줄이기">−</button>' +
      '<input class="brd-gi num" type="number" inputmode="numeric" min="1" max="' + BRDAY.MAXG + '" value="' + v.goal + '" data-brdg="1"' + dis + ' aria-label="오늘 목표 개수 — 숫자로 바로 쓰기">' +
      '<span class="small muted">개</span><button type="button" class="btn brd-gb" data-act="brdgoal" data-v="1"' + (dis || (v.goal < BRDAY.MAXG ? "" : " disabled")) + ' aria-label="오늘 목표 하나 늘리기">＋</button></span>';
  }
  document.addEventListener("change", function (ev) { var el = ev.target; if (!el || !el.getAttribute || el.getAttribute("data-brdg") == null) return; var v = Math.round(+el.value); if (String(el.value).trim() && v >= 1) brgSave(v); else { el.value = brdView().goal; } });
  document.addEventListener("keydown", function (ev) { var el = ev.target; if (ev.key === "Enter" && el && el.getAttribute && el.getAttribute("data-brdg") != null) { ev.preventDefault(); el.blur(); } });
  /* ── 🗂 상황 고르기 ── */
  function brdSitHtml(x, v) {
    var key = "sit:" + x.s + "/" + x.w, fav = !!(S.brFav && (S.brFav[key] || Object.keys(S.brFav).some(function (k) { return k.indexOf("sit:" + x.s + "/") === 0; }))), dn = v.sits.indexOf(x.s) >= 0;
    return '<li class="brd-sit"><a class="brd-sgo" href="' + esc(brdHref(x.s, x.w)) + '">' + (dn ? "✓ " : "▶ ") + esc(x.t) + ' <small class="muted">' + esc(x.c) + (dn ? " · 오늘 답함" : "") + "</small></a>" +
      '<button type="button" class="btn brd-star" data-act="brdfav" data-v="' + esc(key) + '" aria-pressed="' + fav + '"' + (S.brFavBusy ? " disabled" : "") + ' aria-label="' + esc(x.t) + " ★ " + (fav ? "빼기" : "넣기") + '">' + (fav ? "★" : "☆") + "</button></li>";
  }
  function brdResHtml(v) {
    var L = S.brSits.list, q = String(S.brdQ || "").trim().toLowerCase().replace(/\s+/g, "");
    if (!q && !S.brdCat) return '<p class="small muted">분류를 고르거나 찾으면 상황이 떠요 — 누르면 큰바위에서 그 상황으로 바로 답해요.</p>';
    var hit = L.filter(function (x) { return (!S.brdCat || x.c === S.brdCat) && (!q || (x.t + x.c).toLowerCase().replace(/\s+/g, "").indexOf(q) >= 0); });
    if (!hit.length) return '<p class="small muted">' + (q ? "「" + esc(S.brdQ) + "」" : "") + (S.brdCat ? " " + esc(S.brdCat) + " 분류" : "") + "에 맞는 상황이 없어요 (" + L.length + "개 중) — 다른 말로 찾거나 분류를 풀어 주세요.</p>";
    return '<p class="small muted">' + hit.length + "개" + (hit.length > BRD_MAXR ? " — 앞 " + BRD_MAXR + "개만 보여요, 더 좁혀 찾아 주세요" : "") + '</p><ul class="brd-sits">' + hit.slice(0, BRD_MAXR).map(function (x) { return brdSitHtml(x, v); }).join("") + "</ul>";
  }
  function brdPickHtml(v) {
    var h = '<div class="brd-pick" id="brd-pick"><a class="btn primary brd-next" href="' + BRD_GO + '">▶ 추천 다음 문제 <span class="small">(★ → 오늘 기술 → 덜 한 상황)</span></a>';
    var fk = brdFavKeys();
    h += '<p class="wo-lbl">★ 즐겨찾기 상황</p>';
    if (S.brFavSt === "err") h += '<p class="small muted" role="alert">큰바위 ★ 를 읽지 못했어요. <button type="button" class="btn" data-act="brdreload">다시 읽기</button></p>';
    else if (S.brFavSt !== "ok") h += '<p class="small muted" role="status">큰바위 ★ 를 읽는 중이에요…</p>';
    else if (!fk.length) h += '<p class="small muted">★ 한 상황이 없어요 — 아래 상황의 ☆ 를 누르면 여기와 오늘 루틴 줄에 떠요.</p>';
    else if (S.brSits.st === "ok") h += '<ul class="brd-sits">' + fk.map(function (k) { var sw = k.slice(4).split("/"), x = brdSitOf(sw[0]); return x ? brdSitHtml({ s: x.s, w: sw[1] || x.w, t: x.t, c: x.c }, v) : ""; }).join("") + "</ul>";
    if (S.brSits.st === "load") return h + '<p class="small muted" role="status">큰바위 상황 목록을 읽는 중이에요…</p></div>';
    if (S.brSits.st === "err") return h + '<p class="small muted" role="alert">상황 목록을 읽지 못했어요. <button type="button" class="btn" data-act="brdreload">다시 읽기</button></p></div>';
    if (S.brSits.st !== "ok") return h + "</div>";
    var cats = []; S.brSits.list.forEach(function (x) { if (cats.indexOf(x.c) < 0) cats.push(x.c); });
    h += '<p class="wo-lbl">상황 찾기 <span class="small muted">(' + S.brSits.list.length + "개)</span></p>" +
      '<input id="brd-q" type="search" value="' + esc(S.brdQ || "") + '" placeholder="🔎 예: 카톡 · 첫 만남 · 거절" aria-label="큰바위 상황 찾기" autocomplete="off">' +
      '<div class="brd-cats" role="group" aria-label="분류">' + cats.map(function (c) { return '<button type="button" class="chip" data-act="brdcat" data-v="' + esc(c) + '" aria-pressed="' + (S.brdCat === c) + '">' + esc(c) + "</button>"; }).join("") + "</div>" +
      '<div id="brd-res">' + brdResHtml(v) + "</div>";
    return h + "</div>";
  }
  document.addEventListener("input", function (ev) { var el = ev.target; if (!el || el.id !== "brd-q") return; S.brdQ = String(el.value || "").slice(0, 40); var box = document.getElementById("brd-res"); if (box) box.innerHTML = brdResHtml(brdView()); });
  function brdHm(iso) { var d = iso ? new Date(iso) : null; return d && !isNaN(d) ? pad(d.getHours()) + ":" + pad(d.getMinutes()) : ""; }
  function brdCan() { return !!(S.db && !S.readOnly && S.brdReady && !S.brdBusy && rtLive()); }
  function brdRow() {
    if (!brdShown()) return S.brdMsg ? '<div class="rt-item brd" id="rt-brd">' + brdMsgHtml() + "</div>" : "";   /* 막 뺐으면 그 자리에 「되돌리기」 */
    var v = brdView(), pct = Math.min(100, Math.round(v.n / v.goal * 100)), favs = brdFavs(v);
    if (!S.brFavSt) setTimeout(brdFavLoad, 0);   /* ★ 상황(아주 작음) — 큰바위를 안 열어도 홈 첫 화면에 */
    var cta = v.done ? "▶ 하나 더" : v.n ? "▶ 이어하기" : "▶ 시작";
    var h = '<div class="rt-item brd' + (v.done ? " rt-done" : "") + '" id="rt-brd">';
    h += '<div class="rt-meta"><span class="rt-days-l">매일 · 기본 루틴</span><a class="rt-proj" href="../bigrock/#a">🗣 큰바위 훈련기 →</a><button type="button" class="rt-set brd-rm" data-act="brdask" aria-expanded="' + !!S.brdAsk + '"' + (brdCan() ? "" : " disabled") + '>오늘 루틴에서 빼기</button></div>';
    if (S.brdAsk) h += '<div class="rt-del" role="alert"><p class="small">「큰바위 직접 훈련」을 오늘 루틴에서 뺄까요? 큰바위 기록은 그대로예요. ⚙ 루틴 관리에서 다시 넣을 수 있어요.</p><div class="row rt-mb"><button type="button" class="btn danger" data-act="brdoff"' + (brdCan() ? "" : " disabled") + '>빼기</button><button type="button" class="btn" data-act="brdno">취소</button></div></div>';
    h += '<a class="rt-ck brd-go' + (v.done ? " on" : "") + '" href="' + BRD_GO + '" aria-label="큰바위 직접 훈련 ' + v.goal + "개 중 " + v.n + "개 · " + cta.replace("▶ ", "") + '"><span class="box">' + CHECK_SVG + '</span><span class="rt-t">큰바위 직접 훈련 <span class="small muted">하루 ' + v.goal + '개</span></span><span class="brd-end"><span class="pill num rt-cbadge">' + v.n + "/" + v.goal + '</span><span class="brd-cta">' + cta + "</span></span></a>";
    h += '<div class="rt-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>';
    h += '<div class="brd-ctl">' + brgHtml(v) + '<button type="button" class="chip brd-pk" data-act="brdpick" aria-expanded="' + !!S.brdPick + '">🗂 상황 고르기' + (favs.length ? " · ★ " + favs.length : "") + " " + (S.brdPick ? "▴" : "▾") + "</button></div>";
    if (favs.length) h += '<div class="brd-fav" role="group" aria-label="★ 상황으로 바로 답하기"><span class="small muted">★ 바로</span>' + favs.map(function (f) {
      return '<a class="chip' + (f.done ? " on" : "") + '" href="' + esc(brdHref(f.s, f.w)) + '"' + (f.done ? ' aria-label="' + esc(f.t) + ' · 오늘 답함"' : "") + ">" + (f.done ? "✓ " : "") + esc(f.t) + "</a>";
    }).join("") + "</div>";
    if (S.brdPick) h += brdPickHtml(v);
    h += '<p class="small muted brd-note">' + (!v.today ? "아직 오늘 답한 문제가 없어요 — 큰바위에서 내 말로 직접 답하면 세요." : "내 말로 직접 답한 문제만 세요" + (v.peeked ? " · 💡 예문 보고 낸 답 " + v.peeked + "개는 뺐어요" : "") + (v.last ? " · 마지막 " + brdHm(v.last) : "")) + (v.n && v.goal > v.n ? " · 남은 " + (v.goal - v.n) + "개" : "") + "</p>";
    if (S.brdMsg) h += brdMsgHtml();
    return h + "</div>";
  }
  function brdMsgHtml() { return '<p class="dq-msg' + (S.brdMsg.err ? " err" : "") + '" role="' + (S.brdMsg.err ? "alert" : "status") + '">' + esc(S.brdMsg.t) + (S.brdMsg.undo ? ' <button type="button" class="btn" data-act="' + S.brdMsg.undo + '"' + (brdCan() ? "" : " disabled") + ">되돌리기</button>" : "") + "</p>"; }
  /* ⚙ 루틴 관리 안 — 뺀 기본 줄을 다시 넣는 곳 */
  function brdManage() {
    if (brdShown()) return "";
    return '<div class="rt-m off brd-m"><div class="rt-mh"><span class="rt-t">🗣 큰바위 직접 훈련</span><span class="pill">빼 둔 기본 루틴</span></div><div class="row rt-mb"><button type="button" class="btn" data-act="brdon"' + (brdCan() ? "" : " disabled") + ">오늘 루틴에 다시 넣기</button></div>" + (S.brdMsg ? brdMsgHtml() : "") + "</div>";
  }
  function brdSave(off) {
    if (!brdCan()) return;
    var prev = S.brdOff; S.brdOff = off; S.brdBusy = true; S.brdAsk = false; S.brdMsg = null; render();
    S.db.doc("marks/brdaily").set({ off: off, at: new Date().toISOString() }).then(function () {
      S.brdBusy = false; S.brdMsg = { t: off ? "「큰바위 직접 훈련」을 오늘 루틴에서 뺐어요 — ⚙ 루틴 관리에서 다시 넣어요" : "「큰바위 직접 훈련」을 오늘 루틴에 다시 넣었어요", undo: off ? "brdon" : "" }; render();
    }, function (e) {
      S.brdBusy = false; S.brdOff = prev; S.brdMsg = { t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결 확인") + ") — 잠시 뒤 다시 해 주세요", err: true }; render();
    });
  }
  function brdAct(act, t) {
    if (!/^brd/.test(act || "")) return false;
    var v = (t && t.getAttribute && t.getAttribute("data-v")) || "";
    if (act === "brdgoal") { brgSave(brdView().goal + +v); return true; }
    if (act === "brdpick") { S.brdPick = !S.brdPick; S.brdMsg = null; if (S.brdPick) { brdSitsLoad(false); if (S.brFavSt !== "load") { S.brFavSt = ""; brdFavLoad(); } } render(); return true; }
    if (act === "brdcat") { S.brdCat = S.brdCat === v ? "" : v; render(); return true; }
    if (act === "brdfav") { brdFavToggle(v); return true; }
    if (act === "brdreload") { if (S.brFavSt === "err") { S.brFavSt = ""; brdFavLoad(); } if (S.brSits.st === "err") { S.brSits.st = ""; brdSitsLoad(true); } render(); return true; }
    if (act === "brdask") { S.brdAsk = !S.brdAsk; S.brdMsg = null; render(); }
    else if (act === "brdno") { S.brdAsk = false; render(); }
    else if (act === "brdoff") brdSave(true);
    else if (act === "brdon") brdSave(false);
    return true;
  }
