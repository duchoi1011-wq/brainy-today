  /* 🎬 자세·영상 — 운동 기록 · 세기 줄에서 그 운동의 자세 사진 · 장면 · 핵심 설명 · 시범 영상(정확한 시점)을 홈 안에서 바로 (2026-12-27 동욱
     「아 참고 운동 자세자료와 영상을 브레이닝에서 그 운동기록에서 볼수 있게 최적화로 ui세팅해」).
     · 어디서: 기록 · 몸 「운동 쓰기」 칸의 오늘/그날 한 운동 묶음(woDone — 지난 날 기록 포함) · 🔢 바로 세기 오늘 목록 줄 · 세는 중 · 쉬는 중(다음 운동).
       단추는 wpvBtn(이름, {ex, form}) 한 줄 — 누르기 전엔 자료를 받지 않는다(홈 첫 로딩 그대로 · 앱 규칙 30).
     · 무엇을: 운동 자세 앱 자료(ps.data/main — 맥 동기화) 그대로. 어느 영상 · 어느 시점 · 장면 · 하면서 챙길 것 · 이름 잇기는 src/pose-vid.js(PSV) — 운동 자세 앱과 같은 계산.
       이름 잇기(PSV.match): 세기 줄이 아는 운동 · 자세 → 이 기기에서 고른 연결 → 「운동 · 자세」 → 운동 이름(자세는 ★ 먼저 · 바꾸기) → 자세 이름이 한 곳에만 →
       그 밖(여러 곳 · 없음 · 직접 쓴 이름)은 찾아서 고르게 한다 — 비슷한 이름을 저절로 잇지 않는다. 고른 연결은 이 기기에만(home.wpvpick) · 기록 · 설정 · 서버엔 쓰지 않는다.
     · 화면: 몸 위에 뜨는 칸(#wpv · #app 밖이라 홈이 다시 그려도 그대로) — 닫으면(✕ · 바깥 · Esc · 뒤로) 연 단추로 돌아온다. 홈 화면 · 쓰던 칸 · 세는 숫자 · 쉬는 시간은 건드리지 않는다.
     · 영상: 누르기 전엔 iframe 이 없다. 재생기는 body 에 하나(#wpvp) — 사진 자리(칸 위에 겹쳐 따라감) · ⤢ 크게 · ⛶ 전체 · ⧉ 작은 창, 모양만 바꿔 처음으로 돌아가지 않는다.
       칸을 닫아도 영상은 작은 창으로 계속(앱 규칙 37) — 멈춤은 ✕ 만. 안 나오면 늘 보이는 「유튜브에서 열기 ↗」 · 「운동 자세 앱에서 자세히 ↗」. */
  function wpvBtn(name, o) {
    o = o || {}; name = String(name == null ? "" : name); if (!name.trim()) return "";
    return '<button type="button" class="wpv-b' + (o.cls ? " " + o.cls : "") + '" data-wpv="' + esc(name) + '"' + (o.ex ? ' data-wpvex="' + esc(o.ex) + '"' : "") + (o.form ? ' data-wpvf="' + esc(o.form) + '"' : "") +
      ' aria-haspopup="dialog" aria-label="' + esc(name) + ' — 자세 사진 · 설명 · 시범 영상 보기"><span aria-hidden="true">🎬</span> ' + (o.short ? "자세" : "자세·영상") + "</button>";
  }
  var WPV = (function () {
    var PK = "home.wpvpick", FRESH = 600000, SLOW = 5000;
    var D = null, Dat = 0, PREF = null, load = null, err = "";
    var st = null, bg = null, cur = null, opener = null, pushed = 0, skip = 0, inerted = [], slowT = 0;
    var pl = null, P = null, raf = 0, plBack = 0, plH = "", fsOn = false, plInert = [];
    function $(s) { return st.querySelector(s); }
    function picks() { var v = lsGet(PK, null); return v && typeof v === "object" ? v : {}; }
    function pickPut(name, e, f) { var v = picks(); v[name] = e.name + "|" + f["이름"]; var k = Object.keys(v); if (k.length > 200) delete v[k[0]]; lsPut(PK, v); }
    function img(n) { return (D && D.img && n && D.img[n]) || ""; }
    function inl(s) {   /* 위키 글 — [[이름|보일 말]] → 보일 말, **굵게** · `코드` 만. 그 밖은 글 그대로 */
      return esc(String(s == null ? "" : s).replace(/!\[\[[^\]]*\]\]/g, "").replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, function (m, n, lab) { return lab || n; }))
        .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
    }
    function poseHref(e, f) { return "../pose/#ex/" + encodeURIComponent(e.name) + (f ? "/f/" + encodeURIComponent(f["이름"]) : ""); }
    /* ── 자료 — 처음 누를 때만. 운동 자료는 10분 안이면 다시 안 받고, ★ · 숨김(작다)은 열 때마다 새로 ── */
    function fetchAll(force) {
      if (load) return load;
      var B = window.BRAINY;
      if (!B || !B.fetch) { err = "login"; return Promise.resolve(false); }
      var needD = force || !D || Date.now() - Dat > FRESH;
      err = "";
      load = Promise.all([needD ? B.fetch("ps.data/main") : Promise.resolve(D), B.fetch("ps.pref/main").catch(function () { return PREF; })]).then(function (a) {
        load = null;
        if (needD) { if (!a[0] || !Array.isArray(a[0].ex)) { err = "empty"; return false; } D = a[0]; Dat = Date.now(); }
        PREF = a[1] || PREF || {};
        return true;
      }, function () { load = null; err = navigator.onLine === false ? "offline" : "net"; return false; });
      return load;
    }
    /* ── 칸 ── */
    function el() {
      if (st) return st;
      bg = document.createElement("div"); bg.className = "wpv-bg"; bg.hidden = true; bg.addEventListener("click", function () { close(); });
      st = document.createElement("div"); st.id = "wpv"; st.className = "wpv"; st.hidden = true;
      st.setAttribute("role", "dialog"); st.setAttribute("aria-modal", "true"); st.setAttribute("aria-labelledby", "wpv-h");
      st.innerHTML = '<div class="wpv-top"><div class="wpv-tt"><p class="wpv-k small" id="wpv-k"></p><h2 id="wpv-h" tabindex="-1"></h2><p class="small muted" id="wpv-s"></p></div>' +
        '<button type="button" class="wpv-x" data-wpvx aria-label="자세 칸 닫기 — 쓰던 기록 · 세는 숫자는 그대로">✕</button></div><div class="wpv-body" id="wpv-body"></div>';
      st.addEventListener("click", onClick);
      st.addEventListener("scroll", function () { if (P && P.mode === "slot") place(); }, true);
      st.addEventListener("input", function (ev) { if (ev.target && ev.target.id === "wpv-q") { cur.q = ev.target.value; paintHits(); } });
      st.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); close(); return; }
        if (ev.key === "Enter" && ev.target && ev.target.id === "wpv-q" && !ev.isComposing && ev.keyCode !== 229) { ev.preventDefault(); ev.target.blur(); }
        if (ev.key === "Tab") { var A = [].slice.call(st.querySelectorAll("button,a[href],input,[tabindex='0']")).concat(P && P.mode === "slot" ? [].slice.call(pl.querySelectorAll("button,a[href],iframe")) : []).filter(function (x) { return !x.disabled && x.getClientRects().length; }); if (!A.length) return;
          if (ev.shiftKey && document.activeElement === A[0]) { ev.preventDefault(); A[A.length - 1].focus(); } else if (!ev.shiftKey && document.activeElement === A[A.length - 1]) { ev.preventDefault(); A[0].focus(); } }
      });
      st.addEventListener("error", function (ev) { var t = ev.target; if (t && t.tagName === "IMG" && !t.dataset.bad) { t.dataset.bad = "1"; t.replaceWith(Object.assign(document.createElement("span"), { className: "wpv-noimg", textContent: "사진을 못 불러왔어요" })); } }, true);
      document.body.appendChild(bg); document.body.appendChild(st);
      return st;
    }
    function lock(on) {
      if (on) { if (inerted.length) return; [].slice.call(document.body.children).forEach(function (x) { if (x !== st && x !== bg && x !== pl && !x.inert && x.tagName !== "SCRIPT") { x.inert = true; inerted.push(x); } }); }
      else { inerted.forEach(function (x) { x.inert = false; }); inerted = []; }
    }
    function open(b) {
      var name = b.getAttribute("data-wpv") || "", hint = { ex: b.getAttribute("data-wpvex") || "", form: b.getAttribute("data-wpvf") || "" };
      el(); opener = b;
      cur = { name: name, hint: hint, e: null, f: null, k: -1, q: "", pick: false, at: Date.now() };
      st.hidden = false; bg.hidden = false; lock(true); document.documentElement.classList.add("wpv-on");
      if (!pushed) { try { history.pushState(Object.assign({}, history.state, { wpv: 1 }), ""); pushed = 1; cur.h = location.hash; } catch (e) { pushed = 0; } }
      paint(); $("#wpv-h").focus({ preventScroll: true });
      /* 받아 둔 자료가 있으면 바로 그리고, 받은 뒤엔 ★ · 숨김 · 자료가 바뀌었고 찾는 중이 아닐 때만 다시 그림.
         c = 이번에 연 칸 — 닫았다 바로 다시 열었을 때 앞에서 받던 것이 늦게 와서 새 칸(쓰던 찾기 칸 · 초점)을 다시 그리지 않게 */
      var c = cur, had = D, sig = function () { return JSON.stringify([PSV.favKeys(PREF), (PREF || {}).hidden]); }, was = sig();
      if (!had) { clearTimeout(slowT); slowT = setTimeout(function () { if (cur === c && load) paint(); }, SLOW); }
      fetchAll(false).then(function () { if (!had) clearTimeout(slowT); if (cur !== c) return; if (!had || (!c.pick && (D !== had || sig() !== was))) paint(); });
    }
    /* why: "back" = 뒤로로 기록이 이미 빠짐 · "nav" = 다른 화면으로 감(기록 그대로) · 없음 = 사용자가 닫음 */
    function close(why) {
      if (!st || !cur) return;
      var cur0h = cur.h; cur = null; clearTimeout(slowT);
      if (P && P.mode !== "mini") go("mini");   /* 영상은 끄지 않고 작은 창으로(앱 규칙 37) — 멈춤은 재생기 ✕ */
      st.hidden = true; bg.hidden = true; lock(false); document.documentElement.classList.remove("wpv-on");
      $("#wpv-body").innerHTML = "";
      /* 넣은 기록 한 칸 되돌림 — 그사이 홈이 같은 주소로 state 를 지웠어도(replaceState) 주소가 그대로면 */
      if (pushed) { pushed = 0; if (!why && ((history.state && history.state.wpv) || location.hash === cur0h)) { skip = 1; history.back(); } }
      var o = opener; opener = null;
      if (why !== "nav" && o) {   /* 연 단추로 초점 — 그사이 홈이 다시 그렸으면 같은 단추를 찾아서 */
        var t = o.isConnected ? o : [].slice.call(document.querySelectorAll("[data-wpv]")).filter(function (x) { return x.getAttribute("data-wpv") === o.getAttribute("data-wpv") && x.getAttribute("data-wpvex") === o.getAttribute("data-wpvex") && x.getAttribute("data-wpvf") === o.getAttribute("data-wpvf"); })[0];
        if (t) try { t.focus({ preventScroll: true }); } catch (e) {}
      }
    }
    function head(k, h, s) { $("#wpv-k").innerHTML = k; $("#wpv-h").textContent = h; $("#wpv-s").innerHTML = s; }
    function paint() {
      var B = $("#wpv-body"), nm = cur.name;
      if (!D) {
        if (load || (!err && !D)) {
          var slow = Date.now() - cur.at >= SLOW - 50;
          head("기록 「" + esc(nm) + "」", "자세 자료 받는 중…", "운동 자세 앱 자료를 처음 한 번 받아요");
          B.innerHTML = '<div class="wpv-load" role="status"><span class="wpv-spin" aria-hidden="true"></span><p>' + (slow ? "연결이 느려요 — 계속 받는 중이에요. 닫아도 쓰던 기록 · 세는 숫자는 그대로예요." : "사진 · 장면 · 영상 시점을 받는 중이에요…") + "</p>" +
            (slow ? '<p class="small"><a href="../pose/#ex">운동 자세 앱에서 보기 ↗</a></p>' : "") + "</div>";
          return;
        }
        head("기록 「" + esc(nm) + "」", "자세 자료를 못 받았어요", "");
        B.innerHTML = '<div class="wpv-load" role="alert"><p>' + (err === "login" ? "로그인해야 운동 자세 자료를 볼 수 있어요." : err === "offline" ? "인터넷이 끊겨 있어요 — 연결되면 다시 읽어 주세요." : err === "empty" ? "운동 자세 자료가 아직 비어 있어요 — 맥 동기화가 자료를 올리면 떠요." : "자세 자료를 받지 못했어요 — 연결을 확인하고 다시 읽어 주세요.") + "</p>" +
          '<div class="wpv-acts"><button type="button" class="btn primary" data-wpvre>↻ 다시 읽기</button><a class="btn" href="../pose/#ex">운동 자세 앱 열기 ↗</a></div></div>';
        return;
      }
      var m = cur.f ? null : PSV.match(D, PREF, nm, cur.hint, picks());
      if (m && m.kind === "form" && !cur.pick) { cur.e = m.e; cur.f = m.f; cur.why = m.why; cur.k = -1; }
      if (!cur.f || cur.pick) { if (m && m.kind === "pick" && !cur.pick) { cur.pick = true; cur.q = m.q; cur.why = m.why; } paintPick(); if (P && P.mode === "slot") place(); return; }
      paintForm();
      if (P && P.mode === "slot") place();   /* 다시 그린 칸의 사진 자리로(없으면 작은 창) */
    }
    /* ── 고르기 · 찾기 — 같은 이름이 여러 운동에 있거나 없을 때 · 「다른 자세 찾기」 ── */
    function paintPick() {
      var nm = cur.name, why = cur.why;
      head("기록 「" + esc(nm) + "」", why === "many" ? "어느 운동의 자세인가요?" : "자세를 골라 이어 주세요",
        why === "many" ? "같은 이름의 자세가 여러 운동에 있어요 — 고르면 이 기기에서 이 기록 이름에 이어 둬요" : why === "none" ? "운동 자세 자료에 「" + esc(nm) + "」와 같은 이름이 없어요 — 비슷한 것을 저절로 잇지 않아요" : "다른 자세를 찾아 고르면 이 기기에서 이 기록 이름에 이어 둬요");
      $("#wpv-body").innerHTML = '<label class="wpv-ql" for="wpv-q">🔎 운동 · 자세 찾기</label><input id="wpv-q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="예: 런지 · 풀업 · 이두" value="' + esc(cur.q || "") + '">' +
        '<div id="wpv-hits"></div>' + (cur.f ? '<div class="wpv-acts"><button type="button" class="btn" data-wpvback>← 「' + esc(PSV.fnm(cur.f)) + '」로 돌아가기</button></div>' : "");
      paintHits();
    }
    function paintHits() {
      var box = $("#wpv-hits"); if (!box) return;
      var q = String(cur.q || "").trim(), L = cur.why === "many" && q === cur.name ? PSV.match(D, PREF, cur.name, null, null).cands || [] : PSV.search(D, PREF, q, 0), more = Math.max(0, L.length - 40);
      L = L.slice(0, 40);
      box.innerHTML = (L.length ? '<p class="small muted" role="status">' + (q ? "「" + esc(q) + "」 " : "★ 내 자세 ") + (L.length + more) + "개" + (more ? " — 앞 40개만, 더 좁혀 찾아요" : "") + '</p><ul class="wpv-hl">' + L.map(function (x) {
        var im = img(x.f["사진"]) || PSV.scenesOf(x.f).map(function (s) { return img(s.img); }).filter(Boolean)[0] || "";
        return '<li><button type="button" class="wpv-hit" data-wpvpick="' + esc(x.e.name) + '" data-wpvpf="' + esc(x.f["이름"]) + '">' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy" decoding="async">' : '<span class="wpv-noimg sm" aria-hidden="true"></span>') +
          '<span><b>' + (x.fav ? "★ " : "") + esc(PSV.fnm(x.f)) + '</b><small class="muted">종목 ' + esc(x.e.name) + (x.e.part ? " · " + esc(x.e.part) : "") + (PSV.playOfForm(x.e, x.f) ? " · ▶ 영상" : "") + "</small></span></button></li>";
      }).join("") + "</ul>" : '<p class="small muted" role="status">' + (q ? "「" + esc(q) + "」에 맞는 운동 · 자세가 없어요 — 다른 말로 찾아요 (예: 운동 이름 한 낱말)" : "★ 한 자세가 없어요 — 위에 운동 이름을 써서 찾아요") + "</p>");
    }
    /* ── 자세 한 장 — 이름 · 종목 · ★ 자세 고르기 · 사진/장면 · ▶ 시범 영상(그 시점) · 하면서 챙길 것 · 출처 · 원본 링크 ── */
    function paintForm() {
      var e = cur.e, f = cur.f, S = PSV.scenesOf(f), k = cur.k, x = k >= 0 ? S[k] : null, n = PSV.fnm(f), C = PSV.formsOf(e, PREF);
      var p = PSV.playOfForm(e, f, k >= 0 ? k : null), why = cur.why;
      var tg = String(f["타깃"] || "").trim(), pill = tg ? "타깃 " + tg : f["형"] ? String(f["형"]) : "";
      var rec = why === "hint" || why === "pair" ? "" : why === "ex" ? "기록 「" + esc(cur.name) + "」 = 종목 이름" + (C.length > 1 ? " · 자세 " + C.length + "개 중 ★ 먼저" : "") : why === "form" ? "기록 「" + esc(cur.name) + "」 = 자세 이름" : why === "picked" ? "기록 「" + esc(cur.name) + "」 · 이 기기에서 고른 연결" : "기록 「" + esc(cur.name) + "」";
      head(rec, n, "종목 <b>" + esc(e.name) + "</b>" + (e.part ? " · " + esc(e.part) + (e.sub ? " · " + esc(e.sub) : "") : "") + (pill ? ' <span class="pill">' + esc(pill) + "</span>" : "") + (PSV.isFav(PREF, e, f) ? ' <span class="pill wpv-star">★ 내 자세</span>' : ""));
      var h = "";
      if (C.length > 1) h += '<div class="wpv-forms" role="group" aria-label="' + esc(e.name) + ' 자세 고르기">' + C.map(function (g) { var on = g === f; return '<button type="button" class="chip" data-wpvform="' + esc(g["이름"]) + '" aria-pressed="' + on + '">' + (PSV.isFav(PREF, e, g) ? "★ " : "") + esc(PSV.fnm(g)) + "</button>"; }).join("") + "</div>";
      /* 사진 자리 — 고른 장면(없으면 판정 장면 → 첫 장면 → 자세 사진). ▶ 를 누르기 전엔 iframe 없음 */
      var main = x || S.filter(function (s) { return s.main; })[0] || S[0] || null, im = img(main && main.img) || img(f["사진"]) || "";
      var live = P && P.mode === "slot" && P.key === slotKey(e, f, k);
      h += '<div class="wpv-slot' + (p && p.short ? " tall" : "") + (live ? " live" : "") + '" data-wpvslot="' + esc(slotKey(e, f, k)) + '">' + (im ? '<img src="' + esc(im) + '" alt="' + esc(n + (x ? " " + (x.lab || "") : "") + " 시범 장면") + '" decoding="async">' : '<span class="wpv-noimg">' + (p ? "사진 없음 — ▶ 로 시범 영상을 봐요" : "사진 없음") + "</span>") +
        (p ? '<button type="button" class="wpv-play" data-wpvplay aria-label="' + esc(p.title) + " 시범 영상 " + esc(PSV.fromWord(p.t)) + ' 재생 — 이 칸에서"><span aria-hidden="true">▶</span> 시범 영상 <span class="num">' + (p.t != null ? PSV.ytClock(p.t) : "처음") + "</span>부터</button>" : "") + "</div>";
      if (S.length > 1) h += '<div class="wpv-scenes" role="group" aria-label="' + esc(n) + " 장면 " + S.length + '개 — 고르면 사진 · 영상 시점이 그 장면으로">' + S.map(function (s, i) {
        var on = i === k || (k < 0 && s === main), si = img(s.img), sp = PSV.playOfForm(e, f, i);
        return '<button type="button" class="wpv-sc" data-wpvsc="' + i + '" aria-pressed="' + on + '">' + (si ? '<img src="' + esc(si) + '" alt="" loading="lazy" decoding="async">' : '<span class="wpv-noimg sm" aria-hidden="true"></span>') +
          '<span><b class="num">' + (i + 1) + "/" + S.length + "</b> " + esc(String(s.lab || "장면").replace(/\s*\([^()]*\)\s*$/, "")) + (s.main ? " · 판정" : "") + (sp && s.t ? ' <span class="num muted">' + esc(s.t) + "</span>" : sp ? "" : ' <span class="muted">영상 모름</span>') + "</span></button>";
      }).join("") + "</div>";
      var how = PSV.howOf(f), tag = String(f.tag || "").trim(), pt = x && x.pt ? String(x.pt) : "";
      h += '<section class="wpv-how"><h3>하면서 챙길 것</h3>' + (tag ? '<p class="wpv-tag">요점 · ' + inl(tag) + "</p>" : "") + (pt ? '<p class="wpv-tag">이 장면 · ' + inl(pt) + "</p>" : "") +
        (how.length ? '<ul>' + how.map(function (y) { return "<li>" + inl(y) + "</li>"; }).join("") + "</ul>" : !tag ? '<p class="small muted">설명이 아직 없어요 — 사진 · 시범 영상으로 봐요.</p>' : "") + "</section>";
      var R = p && (e.srcs || []).filter(function (s) { return s.vid === p.id; })[0];
      if (p) h += '<p class="small muted wpv-src">출처 · ' + esc(p.sub || (R ? PSV.vtitle(R) : "유튜브 영상")) + " · " + esc(PSV.fromWord(p.t)) + "</p>";
      else h += '<p class="small muted wpv-src">이 자세는 시범 영상 주소를 몰라요' + (f.src ? " (출처 「" + esc(f.src) + "」)" : "") + " — 다른 영상의 시점으로 메우지 않아요.</p>";
      h += '<div class="wpv-acts">' + (p ? '<a class="btn" href="' + esc(PSV.ytWatch(p.id, PSV.ytStart(p))) + '" target="_blank" rel="noopener">유튜브에서 ' + (p.t != null ? esc(PSV.ytClock(p.t)) + "부터 " : "") + "열기 ↗</a>" : "") +
        '<a class="btn" href="' + esc(poseHref(e, f)) + '">운동 자세 앱에서 자세히 ↗</a><button type="button" class="btn" data-wpvfind>🔎 다른 자세 찾기</button></div>';
      $("#wpv-body").innerHTML = h;
    }
    function slotKey(e, f, k) { return JSON.stringify([e.name, f["이름"], k >= 0 ? k : ""]); }
    function onClick(ev) {
      var t = ev.target.closest ? ev.target.closest("button,a") : null; if (!t || !cur) return;
      if (t.hasAttribute("data-wpvx")) { close(); return; }
      if (t.hasAttribute("data-wpvre")) { err = ""; cur.at = Date.now(); paint(); var c = cur; clearTimeout(slowT); slowT = setTimeout(function () { if (cur === c && load) paint(); }, SLOW); fetchAll(true).then(function () { clearTimeout(slowT); if (cur === c) paint(); }); return; }
      if (t.hasAttribute("data-wpvfind")) { cur.pick = true; cur.why = "find"; cur.q = cur.q || (cur.e ? cur.e.name : cur.name); paint(); var q = $("#wpv-q"); if (q) q.focus(); return; }
      if (t.hasAttribute("data-wpvback")) { cur.pick = false; paint(); $("#wpv-h").focus({ preventScroll: true }); return; }
      var pe = t.getAttribute("data-wpvpick");
      if (pe != null) { var e = PSV.exFind(D, pe), f = e && PSV.formFind(e, t.getAttribute("data-wpvpf")); if (!f) return; cur.e = e; cur.f = f; cur.k = -1; cur.pick = false; cur.why = "picked"; pickPut(cur.name, e, f); paint(); $("#wpv-h").focus({ preventScroll: true }); return; }
      var fm = t.getAttribute("data-wpvform");
      if (fm != null) { var g = PSV.formFind(cur.e, fm); if (!g || g === cur.f) return; cur.f = g; cur.k = -1; if (cur.why !== "hint" && cur.why !== "pair") { pickPut(cur.name, cur.e, g); cur.why = "picked"; } paint(); var b = st.querySelector('[data-wpvform="' + CSS.escape(fm) + '"]'); if (b) b.focus(); return; }
      var sc = t.getAttribute("data-wpvsc");
      if (sc != null) { cur.k = +sc; paint(); if (P && P.key && P.key.indexOf(JSON.stringify([cur.e.name, cur.f["이름"]]).slice(0, -1) + ",") === 0) {   /* 이 자세 영상이 돌고 있으면 그 장면 영상 · 시점으로 */ var p = PSV.playOfForm(cur.e, cur.f, cur.k); if (p) play(p, slotKey(cur.e, cur.f, cur.k)); } var b2 = st.querySelector('[data-wpvsc="' + sc + '"]'); if (b2) b2.focus(); return; }
      if (t.hasAttribute("data-wpvplay")) { var p2 = PSV.playOfForm(cur.e, cur.f, cur.k >= 0 ? cur.k : null); if (p2) play(p2, slotKey(cur.e, cur.f, cur.k)); return; }
    }

    /* ── 재생기 하나(#wpvp) — slot(사진 자리 · 칸 위에 겹쳐 따라감) · big(크게) · full(전체) · mini(작은 고정창). iframe 은 한 번 만들고 옮기지 않는다 ── */
    function pel() {
      if (pl) return pl;
      pl = document.createElement("div"); pl.id = "wpvp"; pl.className = "wpvp"; pl.hidden = true;
      pl.innerHTML = '<div class="wpvp-bar"><span class="wpvp-t"></span><span class="wpvp-tools">' +
        '<button type="button" data-wpvto="slot" class="wpvp-slot" aria-label="자세 칸 사진 자리로 — 영상은 이어서">↩ 자세</button><button type="button" data-wpvto="big" class="wpvp-big" aria-label="크게 — 영상은 이어서">⤢</button>' +
        '<button type="button" data-wpvto="full" class="wpvp-full" aria-label="전체 화면 — 영상은 이어서">⛶</button><button type="button" data-wpvto="mini" class="wpvp-mini" aria-label="작은 창으로 — 기록 · 세기를 보면서 계속">⧉</button>' +
        '<button type="button" data-wpvpx class="wpvp-x" aria-label="영상 닫기 (멈춤)">✕</button></span></div><div class="wpvp-f"></div>' +
        '<p class="wpvp-foot small"></p>';
      pl.addEventListener("click", function (ev) {
        var b = ev.target.closest && ev.target.closest("button"); if (!b || !P) return;
        if (b.hasAttribute("data-wpvpx")) { stop(); return; }
        var to = b.getAttribute("data-wpvto"); if (!to) return;
        if (to === "slot" && !cur) { reopen(); return; }
        go(to === "full" && P.mode === "full" ? "big" : to, true);
      });
      pl.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && P && (P.mode === "big" || P.mode === "full")) { ev.preventDefault(); ev.stopPropagation(); back(); } });
      document.body.appendChild(pl);
      return pl;
    }
    function play(p, key) {
      pel();
      var src = PSV.ytEmbed(p.id, PSV.ytStart(p)), F = pl.querySelector(".wpvp-f");
      P = { id: p.id, t: p.t, title: p.title, sub: p.sub, short: !!p.short, start: PSV.ytStart(p), key: key, mode: P ? P.mode : "slot", ctx: cur ? { name: cur.name, hint: cur.hint, ex: cur.e.name, form: cur.f["이름"], k: cur.k, why: cur.why } : P && P.ctx };
      if (F.dataset.src !== src) {
        var fr = document.createElement("iframe");
        fr.src = src; fr.title = p.title + " — 유튜브 시범 영상"; fr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; fr.allowFullscreen = true; fr.setAttribute("allowfullscreen", ""); fr.referrerPolicy = "strict-origin-when-cross-origin";
        F.replaceChildren(fr); F.dataset.src = src;
      }
      pl.querySelector(".wpvp-t").textContent = "▶ " + p.title + " · " + PSV.fromWord(p.t);
      pl.querySelector(".wpvp-foot").innerHTML = (navigator.onLine === false ? "인터넷이 끊겨 있어요 — " : "안 나오거나 막힌 영상이면 ") + '<a href="' + esc(PSV.ytWatch(p.id, P.start)) + '" target="_blank" rel="noopener">유튜브에서 ' + (p.t != null ? esc(PSV.ytClock(p.t)) + "부터 " : "") + "열기 ↗</a>";
      go(cur ? (P.mode === "big" || P.mode === "full" ? P.mode : "slot") : "mini", false);
      var b = pl.querySelector(cur && P.mode === "slot" ? ".wpvp-big" : ".wpvp-x"); if (b) b.focus({ preventScroll: true });
    }
    function go(m, focus) {
      if (!P) return;
      if (m === "slot" && !(cur && slotEl())) m = "mini";
      var was = P.mode, modal = m === "big" || m === "full";
      P.mode = m; pl.hidden = false; pl.dataset.mode = m; pl.classList.toggle("tall", P.short);
      if (modal && !plBack) { try { history.pushState(Object.assign({}, history.state, { wpvp: 1 }), ""); plBack = 1; plH = location.hash; } catch (e) {} }
      if (!modal && plBack) plUnpush();
      plLock(modal);
      if (m === "full") { if (!document.fullscreenElement && pl.requestFullscreen) { try { var q = pl.requestFullscreen(); fsOn = true; if (q && q.catch) q.catch(function () { fsOn = false; }); } catch (e) { fsOn = false; } } }
      else if (fsOn) { fsOn = false; if (document.fullscreenElement === pl && document.exitFullscreen) document.exitFullscreen().catch(function () {}); }
      pl.setAttribute("role", modal ? "dialog" : "region"); if (modal) pl.setAttribute("aria-modal", "true"); else pl.removeAttribute("aria-modal");
      pl.setAttribute("aria-label", P.title + (m === "mini" ? " — 작은 창에서 재생 중" : m === "slot" ? " — 사진 자리에서 재생 중" : " — 크게 재생 중"));
      pl.querySelector(".wpvp-slot").hidden = m === "slot" || (!cur && !P.ctx);
      pl.querySelector(".wpvp-big").hidden = m === "big";
      pl.querySelector(".wpvp-mini").hidden = m === "mini";
      pl.querySelector(".wpvp-full").textContent = m === "full" ? "⤡" : "⛶";
      ["left", "top", "width", "height", "clipPath", "visibility"].forEach(function (k) { pl.style[k] = ""; });
      document.querySelectorAll(".wpv-slot.live").forEach(function (x) { x.classList.remove("live"); });
      if (m === "slot") { var s = slotEl(); if (s) s.classList.add("live"); place(); }   /* 바로 자리 잡고(한 틀 늦게 엉뚱한 곳에 안 뜨게) 그다음부터 따라감 */
      if (focus) { var b = pl.querySelector(m === "mini" ? ".wpvp-big" : m === "slot" ? ".wpvp-big" : ".wpvp-x"); if (b && !b.hidden) b.focus({ preventScroll: true }); }
      if (was !== m && m !== "slot" && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function plUnpush() { plBack = 0; if ((history.state && history.state.wpvp) || location.hash === plH) { skip = 1; history.back(); } }
    /* 크게 · 전체일 때 뒤(자세 칸 · 홈)는 inert — 화면 읽기 · Tab 이 재생기 안에만 */
    function plLock(on) {
      if (on) { if (plInert.length) return; [].slice.call(document.body.children).forEach(function (x) { if (x !== pl && !x.inert && x.tagName !== "SCRIPT") { x.inert = true; plInert.push(x); } }); }
      else { plInert.forEach(function (x) { x.inert = false; }); plInert = []; }
    }
    function slotEl() { var s = st && P ? [].slice.call(st.querySelectorAll("[data-wpvslot]")).filter(function (x) { return x.getAttribute("data-wpvslot") === P.key; })[0] : null; return s || null; }
    function loop() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; place(); }); }
    /* 사진 자리 위에 겹치기 — 그리는 틀마다(loop) 따라가고, 칸 안을 굴릴 때는 바로(틀이 늦거나 멈춘 기기에서도 어긋나지 않게) */
    function place() {
      if (!P || P.mode !== "slot") return;
      var s = slotEl(); if (!s || !cur) { go("mini"); return; }
      var r = s.getBoundingClientRect(), bd = $("#wpv-body").getBoundingClientRect(), S = pl.style, T = Math.max(r.top, bd.top), B = Math.min(r.bottom, bd.bottom);
      if (B - T < 2) S.visibility = "hidden";
      else { S.visibility = ""; S.left = r.left + "px"; S.top = r.top + "px"; S.width = r.width + "px"; S.height = r.height + "px"; S.clipPath = T > r.top + 0.5 || B < r.bottom - 0.5 ? "inset(" + (T - r.top) + "px 0 " + (r.bottom - B) + "px 0)" : ""; }
      loop();
    }
    function back() { if (!P) return; go(cur && slotEl() ? "slot" : "mini", true); }
    function stop() {
      if (!pl || !P) return;
      if (plBack) plUnpush();
      if (fsOn) { fsOn = false; if (document.fullscreenElement === pl && document.exitFullscreen) document.exitFullscreen().catch(function () {}); }
      var F = pl.querySelector(".wpvp-f"); F.replaceChildren(); delete F.dataset.src;   /* iframe 을 지워야 소리까지 멈춘다 */
      P = null; if (raf) { cancelAnimationFrame(raf); raf = 0; } pl.hidden = true; plLock(false);
      document.querySelectorAll(".wpv-slot.live").forEach(function (x) { x.classList.remove("live"); });
      if (cur) { var b = st.querySelector("[data-wpvplay]"); if (b) b.focus({ preventScroll: true }); }
    }
    /* 작은 창 「↩ 자세 칸」 — 그 자세 칸을 다시 열고 사진 자리로 */
    function reopen() {
      var c = P && P.ctx; if (!c) return;
      var fake = document.createElement("button"); fake.setAttribute("data-wpv", c.name); if (c.hint.ex) fake.setAttribute("data-wpvex", c.hint.ex); if (c.hint.form) fake.setAttribute("data-wpvf", c.hint.form);
      open(fake); opener = null;
      var e = D && PSV.exFind(D, c.ex), f = e && PSV.formFind(e, c.form);
      if (f) { cur.e = e; cur.f = f; cur.k = c.k; cur.why = c.why; cur.pick = false; paint(); go("slot", true); }
    }
    window.addEventListener("popstate", function () {
      if (skip) { skip = 0; return; }
      if (P && plBack && !(history.state && history.state.wpvp)) { plBack = 0; back(); return; }
      if (cur && pushed && !(history.state && history.state.wpv)) { pushed = 0; close(location.hash !== cur.h ? "nav" : "back"); }
    });
    window.addEventListener("hashchange", function () { if (cur) { pushed = 0; close("nav"); } });
    window.addEventListener("resize", function () { if (P && P.mode === "slot") place(); });
    window.addEventListener("pagehide", function () { if (P) stop(); });
    document.addEventListener("fullscreenchange", function () { if (P && P.mode === "full" && fsOn && document.fullscreenElement !== pl) { fsOn = false; go("big", true); } });
    document.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-wpv]") : null; if (!b) return;
      ev.preventDefault(); open(b);
    });
    return { open: open, close: close, stop: stop, isOpen: function () { return !!cur; }, player: function () { return P ? { mode: P.mode, id: P.id, start: P.start, key: P.key } : null; }, picks: picks };
  })();
