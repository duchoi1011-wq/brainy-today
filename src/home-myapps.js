  /* ---------- ⭐ 내 바로가기 (2026-12-20 동욱 「그 영역들을 내 앱이나 오늘 할 일로 바로 추가할 수 있게 버튼도 만들고」) ----------
     단계별 보기의 L3 프로젝트 · 미션 칸과 태스크 줄(허브는 허브 자세히 #work/p/<허브>)에 「☆ 내 앱에 추가」 — 앱 모음(모든 탭 맨 아래) 맨 위 「⭐ 내 바로가기」에 그 자리로 다시 들어가는 줄이 생긴다.
     · 문서 marks/myapps { items:[{ id, kind:"l3"|"p"|"m"|"t", a, b, name, label, sub, at }], updatedAt } — 이 앱만 쓰고 맥은 안 건드린다.
       서버에서 한 번 읽은 뒤에만 쓴다(앱 규칙 19 · S.myReady). 실패하면 되돌리고, 실패한 값이 사본으로 다시 와도 안 보이게 S.myBad 로 거른다(루틴과 같은 길).
     · 주소: L3 #work/l3/<L3> · 프로젝트 #work/p/<이름> · 미션 #work/m/<프로젝트>/<미션|__none> · 태스크 #work/tasks/<key>.
     · 이름 고치기(✏) · 빼기(🗑 → 한 번 더 확인 → 되돌리기). 자리를 못 찾으면(이름이 바뀜) 「지금 목록에 없어요」만 — 지우지는 않는다.
     · 줄에 붙는 「열면 앱으로」(태스크가 정한 앱을 바로 여는 단추)는 그대로 — 이건 Brainy 홈 안의 그 자리로 가는 바로가기. ---------- */
  var MY_ICON = { l3: "🧭", p: "📁", m: "🎯", t: "✅" };
  var MY_KIND = { l3: "L3 프로젝트", p: "허브", m: "미션", t: "태스크" };   /* 2026-12-20 정정 — 프로젝트 = 정의문 L3 표의 줄, 볼트 31_프로젝트 노트 = 허브 */
  function myId(kind, a, b) { return kind + ":" + a + (kind === "m" ? ":" + (b || "") : ""); }
  function myScope(sc) { return { kind: sc.kind, a: sc.kind === "l3" ? sc.l3 : sc.p, b: sc.kind === "m" ? sc.m || "" : "" }; }
  function myHref(x) {
    var e = encodeURIComponent;
    return x.kind === "l3" ? "#work/l3/" + e(x.a) : x.kind === "p" ? "#work/p/" + e(x.a) : x.kind === "m" ? "#work/m/" + e(x.a) + "/" + e(x.b || "__none") : "#work/tasks/" + e(x.a);
  }
  function myNorm(d) {
    var seen = {};
    return ((d && d.items) || []).filter(function (x) {
      if (!x || !MY_KIND[x.kind] || typeof x.a !== "string" || !x.a) return false;
      var id = myId(x.kind, x.a, x.b); if (seen[id]) return false; seen[id] = true; x.id = id; return true;
    });
  }
  function myItems() { return S.my || []; }
  function myHas(id) { return myItems().some(function (x) { return x.id === id; }); }
  function myAlive(x) {   /* 다 받은 뒤에만 판정 — 그 전엔 있다고 본다 */
    if (!S.main || !S.projLoaded) return true;
    if (x.kind === "t") return tasksAll().some(function (t) { return t.key === x.a; });
    if (x.kind === "l3") { var d = l3D(); return !!d && (x.a === L3.OUT || L3.keys(d).indexOf(x.a) >= 0); }
    var has = isRealProj(x.a) || tasksAll().some(function (t) { return t.group === x.a; });
    if (x.kind === "p" || !has) return has;
    return !x.b || missionsOf(x.a).some(function (m) { return m.name === x.b; });
  }
  function myOk() { return !!(S.db && !S.readOnly && S.myReady && !S.myBusy); }
  /* 저장 — 서버에 닿은 뒤에만 「담았어요」, 실패면 원래 목록으로 */
  function myWrite(next, msg, at, undo, fs) {   /* fs — 다 그린 뒤 초점 둘 곳(다시 그리면 단추 초점이 사라지므로) */
    if (!myOk()) { S.myMsg = { id: at, t: S.myReady ? "지금은 저장할 수 없어요 — 잠시 뒤 다시 눌러 주세요" : "내 바로가기를 서버에서 읽는 중이에요 — 읽은 뒤에 눌러 주세요", err: true }; render(); return Promise.resolve(false); }
    var prev = myItems();
    S.my = next; S.myBusy = true; S.myMsg = null; render(); if (fs) myFocus(fs);
    return S.db.doc("marks/myapps").set({ items: next.map(function (x) { return { id: x.id, kind: x.kind, a: x.a, b: x.b || "", name: x.name || "", label: x.label || "", sub: x.sub || "", at: x.at || "" }; }), updatedAt: new Date().toISOString() }).then(function () {
      S.myBusy = false; S.myBad = null; S.myUndo = undo || null; S.myMsg = { id: at, t: msg, undo: !!undo }; render(); if (fs) myFocus(fs); return true;
    }, function (e) {
      S.myBusy = false; S.myBad = JSON.stringify(next.map(function (x) { return x.id + "|" + (x.name || ""); })); S.my = prev;
      S.myMsg = { id: at, t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결 확인") + ") — 잠시 뒤 다시 해 주세요", err: true }; render(); if (fs) myFocus(fs); return false;
    });
  }
  function myOnSnap(s) {
    var d = myNorm(s.exists ? s.data() : null), sig = JSON.stringify(d.map(function (x) { return x.id + "|" + (x.name || ""); })), live = !(s.metadata && s.metadata.fromCache);
    if (live) { S.myReady = true; S.myErr = false; }
    if (S.myBusy) return;
    if (S.myBad) { if (sig === S.myBad) { softRender(); return; } if (live) S.myBad = null; }
    S.my = d; softRender();
  }
  /* 칸 · 줄의 단추 — 있으면 ★(누르면 뺌 · 되돌리기 있음) */
  function myBtn(kind, a, b, label, sub) {
    var id = myId(kind, a, b), on = myHas(id), nm = label || a;
    return '<button type="button" class="btn quiet my-b' + (on ? " on" : "") + '" data-act="mytoggle" data-kind="' + kind + '" data-a="' + esc(a) + '" data-b="' + esc(b || "") + '" data-lbl="' + esc(nm) + '" data-sub="' + esc(sub || "") + '" aria-pressed="' + on + '" aria-label="' + esc(nm + " — " + (on ? "내 앱에 있음, 누르면 빼요" : "내 앱 바로가기에 추가")) + '"' + (myOk() ? "" : " disabled") + ">" + (on ? "★ 내 앱에 있음" : "☆ 내 앱에 추가") + "</button>";
  }
  function myMsgAt(id) {
    var M = S.myMsg; if (!M || M.id !== id) return "";
    return '<p class="dq-msg my-msg' + (M.err ? " err" : "") + '" role="status">' + esc(M.t) + (M.undo && S.myUndo ? ' <button type="button" class="btn quiet" data-act="myundo">되돌리기</button>' : "") + (!M.err && id !== "__list" ? ' <button type="button" class="linkish" data-act="mysee">내 앱 보기 ↓</button>' : "") + "</p>";
  }
  function myAppsHtml() {
    var L = myItems(), w = myOk();
    if (!S.myReady && !L.length) return "";
    var h = '<div class="my-apps"><h3 class="my-h">⭐ 내 바로가기' + (L.length ? ' <span class="pill">' + L.length + "</span>" : "") + "</h3>";
    if (!L.length) h += '<p class="small muted">프로젝트 탭 단계별 보기에서 「☆ 내 앱에 추가」를 누르면 그 L3 프로젝트 · 미션 · 태스크(허브 자세히에서는 허브)로 바로 가는 줄이 여기 생겨요.</p>';
    else h += '<ul class="my-list">' + L.map(function (x) {
      var nm = x.name || x.label || x.a, ok = myAlive(x), ed = S.myEd && S.myEd.id === x.id, del = S.myDel === x.id;
      var line = ed ? '<span class="my-edw"><label class="sr" for="my-ed">바로가기 이름</label><input id="my-ed" class="my-in" type="text" maxlength="60" value="' + esc(S.myEd.v) + '" placeholder="' + esc(x.label || x.a) + '" data-my="' + esc(x.id) + '"></span>'
        : '<a class="my-a" href="' + esc(myHref(x)) + '"><span class="my-ic" aria-hidden="true">' + MY_ICON[x.kind] + '</span><span class="my-tx"><b>' + esc(nm) + '</b><span class="small muted">' + MY_KIND[x.kind] + (x.sub ? " · " + esc(x.sub) : "") + "</span>" + (ok ? "" : '<span class="small warn-t">지금 목록에 없어요 — 이름이 바뀌었으면 빼고 다시 넣어 주세요</span>') + "</span></a>";
      var ops = ed ? '<button type="button" class="btn primary" data-act="mysave" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + '>저장</button><button type="button" class="btn quiet" data-act="mycancel">취소</button>'
        : del ? '<span class="small">빼요?</span><button type="button" class="btn danger" data-act="mydelok" data-id="' + esc(x.id) + '"' + (w ? "" : " disabled") + ' aria-label="' + esc(nm) + ' 바로가기 빼기 확인">빼기</button><button type="button" class="btn quiet" data-act="mydelno">그대로</button>'
        : '<button type="button" class="btn quiet my-op" data-act="myed" data-id="' + esc(x.id) + '" aria-label="' + esc(nm) + ' 이름 고치기"' + (w ? "" : " disabled") + '>✏</button><button type="button" class="btn quiet my-op" data-act="mydel" data-id="' + esc(x.id) + '" aria-label="' + esc(nm) + ' 바로가기 빼기"' + (w ? "" : " disabled") + ">🗑</button>";
      return '<li class="my-i' + (ok ? "" : " gone") + '">' + line + '<span class="my-ops">' + ops + "</span></li>";
    }).join("") + "</ul>";
    return h + myMsgAt("__list") + "</div>";
  }
  function myEsc(v) { return window.CSS && CSS.escape ? CSS.escape(v) : String(v).replace(/["\\]/g, "\\$&"); }
  function myFocus(sel) { setTimeout(function () { var el = document.querySelector(sel); if (el) try { el.focus({ preventScroll: true }); } catch (e) {} }, 0); }
  function myAct(act, t) {
    if (!/^my/.test(act)) return false;
    var id = t.getAttribute("data-id");
    if (act === "mytoggle") {
      if (t.disabled) return true;
      var kind = t.getAttribute("data-kind"), a = t.getAttribute("data-a") || "", b = t.getAttribute("data-b") || "", tid0 = myId(kind, a, b), prev = myItems(), nm = t.getAttribute("data-lbl") || a;
      var fs = '[data-act="mytoggle"][data-kind="' + kind + '"][data-a="' + myEsc(a) + '"][data-b="' + myEsc(b) + '"]';
      if (myHas(tid0)) myWrite(prev.filter(function (x) { return x.id !== tid0; }), "「" + nm + "」을 내 앱에서 뺐어요", tid0, prev, fs);
      else myWrite([{ id: tid0, kind: kind, a: a, b: b, name: "", label: nm, sub: t.getAttribute("data-sub") || "", at: new Date().toISOString() }].concat(prev), "「" + nm + "」을 내 앱에 담았어요 — 앱 모음 맨 위 ⭐ 내 바로가기", tid0, prev, fs);
      return true;
    }
    if (act === "myundo") { var u = S.myUndo, at = S.myMsg ? S.myMsg.id : "__list"; S.myUndo = null; if (u) myWrite(u, "되돌렸어요", at, null, at === "__list" ? "#my-apps h3" : null); else render(); return true; }
    if (act === "mysee") {
      var box = document.getElementById("my-apps"); if (box) { box.scrollIntoView({ block: "start" }); var f = box.querySelector(".my-a") || box; try { f.focus({ preventScroll: true }); } catch (e) {} }
      return true;
    }
    if (act === "myed") { var x = myItems().filter(function (z) { return z.id === id; })[0]; if (!x) return true; S.myEd = { id: id, v: x.name || x.label || x.a }; S.myDel = null; render(); var inp = document.getElementById("my-ed"); if (inp) { inp.focus(); inp.select(); } return true; }
    if (act === "mycancel") { var cid = S.myEd && S.myEd.id; S.myEd = null; render(); if (cid) myFocus('[data-act="myed"][data-id="' + myEsc(cid) + '"]'); return true; }
    if (act === "mysave") {
      var el = document.getElementById("my-ed"), v = (el ? el.value : (S.myEd && S.myEd.v) || "").trim().slice(0, 60), p0 = myItems();
      S.myEd = null;
      myWrite(p0.map(function (z) { return z.id === id ? Object.assign({}, z, { name: v }) : z; }), v ? "이름을 「" + v + "」로 바꿨어요" : "원래 이름으로 돌렸어요", "__list", p0, '[data-act="myed"][data-id="' + myEsc(id) + '"]');
      return true;
    }
    if (act === "mydel") { S.myDel = id; S.myEd = null; render(); myFocus('[data-act="mydelno"]'); return true; }
    if (act === "mydelno") { var did = S.myDel; S.myDel = null; render(); if (did) myFocus('[data-act="mydel"][data-id="' + myEsc(did) + '"]'); return true; }
    if (act === "mydelok") {
      var p1 = myItems(), gone = p1.filter(function (z) { return z.id === id; })[0]; S.myDel = null;
      if (!gone) { render(); return true; }
      myWrite(p1.filter(function (z) { return z.id !== id; }), "「" + (gone.name || gone.label || gone.a) + "」을 뺐어요", "__list", p1, '#my-apps [data-act="myundo"]');
      return true;
    }
    return false;
  }
  /* 이름 칸 — Enter 저장 · Escape 취소 */
  document.addEventListener("keydown", function (ev) {
    var el = ev.target; if (!el || el.id !== "my-ed" || ev.isComposing) return;
    if (S.myEd) S.myEd.v = el.value;
    if (ev.key === "Enter") { ev.preventDefault(); var b = document.querySelector('[data-act="mysave"]'); if (b) myAct("mysave", b); }
    else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); myAct("mycancel", el); }
  });
  document.addEventListener("input", function (ev) { var el = ev.target; if (el && el.id === "my-ed" && S.myEd) S.myEd.v = el.value; });
  /* 바로가기 다시 들어가기(2026-12-20 검수) — 주소가 바뀌면(다른 탭 다녀옴 · 뒤로 · 다른 바로가기) 다음 그리기에서 그 자리를 다시 다 펴고 이동.
     같은 주소의 링크를 다시 누르면 hashchange 가 안 나므로 여기서 같은 일. 평소 다시 그리기(저장 · 다른 기기)는 이 값을 안 건드려 사용자가 접은 그대로.
     이 듣개는 탭 바꾸는 hashchange(brainy-home.html 아래쪽)보다 먼저 붙어 먼저 돈다 */
  window.addEventListener("hashchange", function () { S.olAtSeen = ""; S.tkFocusSeen = ""; S.olAtNote = null; });
  document.addEventListener("click", function (ev) {
    if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var a = ev.target && ev.target.closest && ev.target.closest('a[href^="#work/"]'); if (!a) return;
    var dec = function (h) { try { return decodeURIComponent(h || ""); } catch (e) { return h || ""; } };
    if (dec(a.getAttribute("href")) !== dec(location.hash)) return;   /* 다른 주소면 hashchange 가 맡는다 */
    ev.preventDefault();
    S.olAtSeen = ""; S.tkFocusSeen = ""; S.olAtNote = null; S.taskOpen = null;
    render(); if (workRoute().v === "proj") window.scrollTo(0, 0);
  });
