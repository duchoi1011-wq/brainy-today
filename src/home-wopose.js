  /* 🎬 자세·영상 — 운동 기록 · 세기 줄에서 그 운동의 자세 사진 · 장면 · 핵심 설명 · 시범 영상(정확한 시점)을 홈 안에서 바로 (2026-12-27 동욱
     「아 참고 운동 자세자료와 영상을 브레이닝에서 그 운동기록에서 볼수 있게 최적화로 ui세팅해」
     → 같은 날 「운동자세처럼 바로 직관적으로 훈련 설명과 섬넬이로 틀거나 바로 작게도 볼수 있게 해」).
     · 어디서: 기록 · 몸 「운동 쓰기」 칸의 오늘/그날 한 운동 묶음(woDone — 지난 날 기록 포함) · 🔢 바로 세기 오늘 목록 줄 · 세는 중 · 쉬는 중(다음 운동).
       그 자리에 자세 카드 wpvCard(이름, {ex, form, spot, sm, lab}) — 실제 썸네일(판정 장면) · 짧은 요점 · 사진 = ▶ 그 장면 시점부터 그 자리에서 · ⧉ 작게 · 자세히(아래 칸).
     · 자료: 운동 자세 앱 자료(ps.data/main — 맥 동기화) 그대로. 홈 첫 로딩에는 받지 않는다 — 카드가 실제로 화면에 보일 때(운동 칸을 펼친 뒤) 한 번만(IntersectionObserver),
       받은 것은 이 칸(🎬) · 바로 세기 부위별 찾기(home-wocount.js wcPoseLoad → WPV.psData)가 같이 쓴다(10분 안엔 다시 안 받음). 받으면 카드 안만 다시 쓴다 — 홈 전체를 다시 그리지 않아
       쓰던 글(한글 조합) · 초점 · 스크롤이 그대로(앱 규칙 「고칠 때」 한글 입력).
       어느 영상 · 어느 시점 · 장면 · 하면서 챙길 것 · 이름 잇기는 src/pose-vid.js(PSV) — 운동 자세 앱과 같은 계산.
       이름 잇기(PSV.match): 세기 줄이 아는 운동 · 자세 → 이 기기에서 고른 연결 → 「운동 · 자세」 → 운동 이름(자세는 ★ 먼저 · 바꾸기) → 자세 이름이 한 곳에만 →
       그 밖(여러 곳 · 없음 · 직접 쓴 이름)은 카드에 후보 썸네일을 보여 고르게 한다 — 비슷한 이름을 저절로 잇지 않는다. 고른 연결은 이 기기에만(home.wpvpick) · 기록 · 설정 · 서버엔 쓰지 않는다.
     · 아래 칸(#wpv · #app 밖이라 홈이 다시 그려도 그대로) — 닫으면(✕ · 바깥 · Esc · 뒤로) 연 단추로 돌아온다. 홈 화면 · 쓰던 칸 · 세는 숫자 · 쉬는 시간은 건드리지 않는다.
     · 영상: 누르기 전엔 iframe 이 없다. 재생기는 body 에 하나(#wpvp) — 사진 자리(카드 · 아래 칸 사진 위에 겹쳐 따라감) · ⤢ 크게 · ⛶ 전체 · ⧉ 작은 창, 모양만 바꿔 처음으로 돌아가지 않는다.
       작은 창은 세기 단추 · 쉬는 시간 · 아래 탭을 피해 구석에 놓고(가려지면 다른 구석), ⠿ 로 끌어 옮기거나 눌러 구석을 바꾼다(이 기기 home.wpvmini).
       칸을 닫아도 영상은 작은 창으로 계속(앱 규칙 37) — 멈춤은 ✕ 만. 안 나오면 늘 보이는 「유튜브에서 열기 ↗」 · 「운동 자세 앱에서 자세히 ↗」. */
  function wpvBtn(name, o) {
    o = o || {}; name = String(name == null ? "" : name); if (!name.trim()) return "";
    return '<button type="button" class="wpv-b' + (o.cls ? " " + o.cls : "") + '"' + WPV.openAttrs(name, o) +
      ' aria-haspopup="dialog" aria-label="' + esc(name) + ' — 자세 사진 · 설명 · 시범 영상 자세히"><span aria-hidden="true">🎬</span> ' + esc(o.lab || "자세·영상") + "</button>";
  }
  function wpvCard(name, o) { return WPV.card(name, o); }
  var WPV = (function () {
    var PK = "home.wpvpick", MK = "home.wpvmini", FRESH = 600000, SLOW = 5000;
    var D = null, Dat = 0, PREF = null, load = null, dload = null, err = "", loadAt = 0, cardT = 0, io = null, mo = null, moQ = 0;
    var st = null, bg = null, cur = null, opener = null, pushed = 0, skip = 0, inerted = [], slowT = 0;
    var pl = null, P = null, raf = 0, plBack = 0, plH = "", fsOn = false, plInert = [], mcorner = 0, mpos = null, drag = null, dragged = 0;
    /* 작은 창이 가리지 않을 곳 — 세는 숫자 · −1/＋1 · 목표 세트 · 세트 완료 · 쉬는 시간 · 다음 세트 · 오른쪽 위 단추들(묶음 #hm-top 자체는 폭이 넓어 안 씀) */
    var AVOID = "#wo-count .wc-big, #wo-count #wc-done, #wo-count .wc-pm, #wo-count .wc-tg, #wo-count .wc-rest, #wo-count .wc-start, #hm-top > *, .anav-line [data-anav-go]";
    function $(s) { return st.querySelector(s); }
    function vis(x) { return !!(x && x.getClientRects().length); }
    function picks() { var v = lsGet(PK, null); return v && typeof v === "object" ? v : {}; }
    function pickPut(name, e, f) { var v = picks(); v[name] = e.name + "|" + f["이름"]; var k = Object.keys(v); if (k.length > 200) delete v[k[0]]; lsPut(PK, v); }
    function img(n) { return (D && D.img && n && D.img[n]) || ""; }
    function inl(s) {   /* 위키 글 — [[이름|보일 말]] → 보일 말, **굵게** · `코드` 만. 그 밖은 글 그대로 */
      return esc(String(s == null ? "" : s).replace(/!\[\[[^\]]*\]\]/g, "").replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, function (m, n, lab) { return lab || n; }))
        .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
    }
    function poseHref(e, f) { return "../pose/#ex/" + encodeURIComponent(e.name) + (f ? "/f/" + encodeURIComponent(f["이름"]) : ""); }
    /* 아래 칸을 여는 단추의 속성 — 기록 이름 · 세기 줄이 아는 운동/자세 · 카드가 보이던 장면 */
    function openAttrs(name, o) { return ' data-wpv="' + esc(name) + '"' + (o.ex ? ' data-wpvex="' + esc(o.ex) + '"' : "") + (o.form ? ' data-wpvf="' + esc(o.form) + '"' : "") + (o.k >= 0 ? ' data-wpvk="' + o.k + '"' : ""); }
    /* ── 자료 — ps.data/main 은 한 벌(이 칸 · 카드 · 바로 세기 찾기가 같이) · 10분 안이면 다시 안 받음. ★ · 숨김(작다)은 아래 칸을 열 때마다 새로 ── */
    function psData(force) {
      if (dload) return dload;
      if (!force && D && Date.now() - Dat < FRESH) return Promise.resolve(D);
      var B = window.BRAINY;
      if (!B || !B.fetch) return Promise.reject(Object.assign(new Error("login"), { code: "login" }));
      loadAt = Date.now();
      dload = B.fetch("ps.data/main").then(function (d) { dload = null; if (d && Array.isArray(d.ex)) { var was = D; D = d; Dat = Date.now(); if (was !== D) paintCards(); } return d; },
        function (e) { dload = null; throw e; });
      return dload;
    }
    function fetchAll(force) {
      if (load) return load;
      var B = window.BRAINY;
      if (!B || !B.fetch) { err = "login"; paintCards(); return Promise.resolve(false); }
      var needD = force || !D || Date.now() - Dat > FRESH;
      err = ""; clearTimeout(cardT); cardT = setTimeout(paintCards, SLOW);   /* 5초 넘으면 카드에 「느려요」 */
      load = Promise.all([needD ? psData(force) : Promise.resolve(D), B.fetch("ps.pref/main").catch(function () { return PREF; })]).then(function (a) {
        load = null; clearTimeout(cardT);
        if (needD && (!a[0] || !Array.isArray(a[0].ex))) { err = "empty"; unwatch(); paintCards(); return false; }
        var sp = JSON.stringify([PSV.favKeys(PREF), (PREF || {}).hidden]);
        PREF = a[1] || PREF || {};
        unwatch(); if (needD || sp !== JSON.stringify([PSV.favKeys(PREF), PREF.hidden])) paintCards();
        return true;
      }, function () { load = null; clearTimeout(cardT); err = navigator.onLine === false ? "offline" : "net"; unwatch(); paintCards(); return false; });
      return load;
    }
    /* ── 카드가 처음 화면에 보일 때만 받기 — 접힌 칸(display:none) 안 카드는 보이지 않으므로 받지 않는다. 받은 뒤 · 실패 뒤엔 지켜보기를 끈다(다시는 ↻ · 인터넷 돌아옴) ── */
    function watch() {
      if (D || err || io || typeof IntersectionObserver === "undefined") { if (!D && !err && !io && !load) setTimeout(function () { if (document.querySelector("[data-wpvc]")) fetchAll(false); }, 0); return; }
      io = new IntersectionObserver(function (L) { if (L.some(function (x) { return x.isIntersecting; }) && !load && !D) fetchAll(false); }, { rootMargin: "3000px 0px" }   /* 펼친 칸이면 화면 아래쪽 카드라도(접힌 칸 = display:none 은 아무리 넓어도 안 걸림) */);
      var obs = function () { moQ = 0; if (!io) return; [].slice.call(document.querySelectorAll("[data-wpvc]:not([data-wpvo])")).forEach(function (c) { c.setAttribute("data-wpvo", ""); io.observe(c); }); };
      mo = new MutationObserver(function () { if (!moQ) moQ = requestAnimationFrame(obs); });
      mo.observe(document.body, { childList: true, subtree: true });
      setTimeout(obs, 0);   /* 이번에 그린 카드(그리는 중에 불렀다) */
    }
    function unwatch() { if (io) { io.disconnect(); io = null; } if (mo) { mo.disconnect(); mo = null; } if (moQ) { cancelAnimationFrame(moQ); moQ = 0; } }
    window.addEventListener("online", function () { if ((err === "offline" || err === "net") && [].some.call(document.querySelectorAll("[data-wpvc]"), vis)) { err = ""; fetchAll(false); paintCards(); } });

    /* ── 자세 카드 — 기록 · 세기 자리에 바로 보이는 썸네일 · 요점 · ▶ · ⧉ ── */
    function card(name, o) {
      o = o || {}; name = String(name == null ? "" : name); if (!name.trim()) return "";
      var c = { name: name, hint: { ex: o.ex || "", form: o.form || "" }, spot: o.spot || "x", sm: !!o.sm, lab: o.lab || "" }, I = info(c);
      if (I.st === "load" && !load) watch();
      return '<div class="' + cardCls(c, I) + '" data-wpvc data-wpvn="' + esc(name) + '"' + (c.hint.ex ? ' data-wpvex="' + esc(c.hint.ex) + '"' : "") + (c.hint.form ? ' data-wpvf="' + esc(c.hint.form) + '"' : "") +
        ' data-wpvspot="' + esc(c.spot) + '"' + (c.sm ? ' data-wpvsm="1"' : "") + (c.lab ? ' data-wpvlab="' + esc(c.lab) + '"' : "") + ">" + cardIn(c, I) + "</div>";
    }
    function cardOf(el) { return { name: el.getAttribute("data-wpvn") || "", hint: { ex: el.getAttribute("data-wpvex") || "", form: el.getAttribute("data-wpvf") || "" }, spot: el.getAttribute("data-wpvspot") || "x", sm: el.hasAttribute("data-wpvsm"), lab: el.getAttribute("data-wpvlab") || "" }; }
    function live(key) { return !!(P && P.mode === "slot" && P.key === key); }
    function cardCls(c, I) { return "wpv-c" + (c.sm ? " sm" : "") + (I.st === "pick" ? " pick" : "") + (I.st === "form" && live(I.key) ? " live" : ""); }
    /* 그 카드가 보일 것 — st: load · err · pick(후보) · form(자세 하나). 썸네일은 판정 장면 → 첫 장면 → 자세 사진, ▶ 는 그 장면 시점(장면 영상을 모르면 자세 시점) */
    function info(c) {
      if (!D) return { st: err && !load && !dload ? "err" : "load" };
      var m = PSV.match(D, PREF, c.name, c.hint, picks());
      if (m.kind !== "form") return { st: "pick", m: m };
      var e = m.e, f = m.f, S = PSV.scenesOf(f), main = S.filter(function (s) { return s.main; })[0] || S[0] || null, ki = main ? S.indexOf(main) : -1;
      var k = ki, p = k >= 0 ? PSV.playOfForm(e, f, k) : null; if (!p) { k = -1; p = PSV.playOfForm(e, f, null); }
      var im = img(main && main.img) || img(f["사진"]) || S.map(function (s) { return img(s.img); }).filter(Boolean)[0] || "";
      var how = PSV.howOf(f), tip = String(f.tag || "").trim() || how[0] || (main && main.pt) || "";
      return { st: "form", e: e, f: f, S: S, k: k, ki: ki, p: p, im: im, tip: tip, why: m.why, key: slotKey(e, f, k, c.spot + "|" + c.name) };
    }
    function cardIn(c, I) {
      var more = wpvBtn(c.name, { ex: c.hint.ex, form: c.hint.form, lab: "자세히", k: I.st === "form" ? I.ki : -1 }), nm = '<p class="wpv-cn">' + (c.lab ? '<span class="wpv-cl">' + esc(c.lab) + "</span> " : "") + "<b>" + esc(I.st === "form" ? PSV.fnm(I.f) : c.name) + "</b></p>";
      if (I.st === "load" || I.st === "err") {
        var slow = I.st === "load" && (load || dload) && Date.now() - loadAt >= SLOW - 50;
        var msg = I.st === "load" ? (slow ? "연결이 느려요 — 자세 사진을 계속 받는 중이에요" : "자세 사진 받는 중…") : err === "login" ? "로그인하면 자세 사진이 떠요" : err === "offline" ? "인터넷이 끊겨 자세 사진을 못 받았어요" : err === "empty" ? "운동 자세 자료가 아직 비어 있어요" : "자세 사진을 못 받았어요";
        return '<div class="wpv-ct"><span class="wpv-skel">' + (I.st === "load" ? '<span class="wpv-spin" aria-hidden="true"></span>' : '<span aria-hidden="true">🎬</span>') + "</span></div>" +
          '<div class="wpv-cb">' + nm + '<p class="small muted wpv-cd">' + msg + "</p></div>" + '<div class="wpv-ca">' + (I.st === "err" && err !== "login" ? '<button type="button" class="btn wpv-cbtn" data-wpvcre>↻ 다시</button>' : "") + more + "</div>";
      }
      if (I.st === "pick") {
        var m = I.m, L = (m.cands || []).slice(0, 4);
        var q = m.why === "many" ? "같은 이름의 자세가 여러 운동에 있어요 — 맞는 것을 고르면 이 기기에서 이어 둬요" : L.length ? "같은 이름이 없어요 — 맞는 자세를 고르면 이 기기에서 이어 둬요 (저절로 잇지 않아요)" : "운동 자세 자료에 같은 이름이 없어요 — 찾아서 이어 주세요";
        return '<div class="wpv-cb">' + nm + '<p class="small wpv-cd">' + q + "</p></div>" +
          (L.length ? '<div class="wpv-cc" role="group" aria-label="' + esc(c.name) + ' 자세 후보">' + L.map(function (x) {
            var im = img(x.f["사진"]) || PSV.scenesOf(x.f).map(function (s) { return img(s.img); }).filter(Boolean)[0] || "";
            return '<button type="button" class="wpv-cpk" data-wpvcpick="' + esc(x.e.name) + '" data-wpvcpf="' + esc(x.f["이름"]) + '" aria-label="' + esc(c.name) + " = " + esc(x.e.name) + " · " + esc(PSV.fnm(x.f)) + ' 로 잇기">' +
              (im ? '<img src="' + esc(im) + '" alt="" loading="lazy" decoding="async">' : '<span class="wpv-noimg sm" aria-hidden="true"></span>') +
              "<span><b>" + (x.fav ? "★ " : "") + esc(PSV.fnm(x.f)) + '</b><small class="muted">' + esc(x.e.name) + (PSV.playOfForm(x.e, x.f) ? " · ▶" : "") + "</small></span></button>";
          }).join("") + "</div>" : "") +
          '<div class="wpv-ca">' + wpvBtn(c.name, { ex: c.hint.ex, form: c.hint.form, lab: (m.cands || []).length > L.length ? "🔎 더 찾기" : "🔎 찾아 고르기" }) + "</div>";
      }
      var e = I.e, f = I.f, p = I.p, n = PSV.fnm(f), on = live(I.key);
      var th = (I.im ? '<img src="' + esc(I.im) + '" alt="' + esc(n) + ' 자세 사진" loading="lazy" decoding="async">' : '<span class="wpv-noimg">사진 없음</span>') +
        (p ? '<span class="wpv-cpl" aria-hidden="true">▶ <span class="num">' + (p.t != null ? PSV.ytClock(p.t) : "처음") + "</span></span>" : "");
      return '<div class="wpv-ct' + (on ? " live" : "") + (p && p.short ? " tall" : "") + '" data-wpvslot="' + esc(I.key) + '">' +
          (p ? '<button type="button" class="wpv-cth" data-wpvcp aria-label="' + esc(n) + " 시범 영상 " + esc(PSV.fromWord(p.t)) + ' 바로 재생 — 이 자리에서">' + th + "</button>"
             : '<button type="button" class="wpv-cth"' + openAttrs(c.name, { ex: c.hint.ex, form: c.hint.form, k: I.ki }) + ' aria-haspopup="dialog" aria-label="' + esc(n) + ' 자세 사진 · 설명 자세히">' + th + "</button>") + "</div>" +
        '<div class="wpv-cb">' + nm + '<p class="small muted wpv-cs">' + esc(e.name) + (I.S.length > 1 && I.ki >= 0 ? " · 장면 " + (I.ki + 1) + "/" + I.S.length : "") + (I.why === "picked" ? " · 이 기기에서 고른 연결" : "") + (p ? "" : " · 시범 영상 모름") + "</p>" +
          (I.tip ? '<p class="wpv-cd">' + inl(I.tip) + "</p>" : "") +
          "</div>" + '<div class="wpv-ca">' + (p ? '<button type="button" class="btn wpv-cbtn" data-wpvcm aria-label="' + esc(n) + ' 시범 영상 작은 창으로 바로 재생 — 세면서 보기">⧉ 작게 보기</button>' : "") + more + "</div>";
    }
    /* 받은 뒤 · 고른 뒤 — 카드 안만 다시 쓴다(홈 전체 X · 입력 칸 X). 카드 안 단추에 초점이 있었으면 같은 단추로 */
    function paintCards() {
      var a = document.activeElement, fc = a && a.closest ? a.closest("[data-wpvc]") : null, fk = null;
      if (fc) fk = [fc.getAttribute("data-wpvspot") + "|" + fc.getAttribute("data-wpvn"), ["[data-wpvcp]", "[data-wpvcm]", "[data-wpvcre]", ".wpv-b[data-wpv]", ".wpv-cth[data-wpv]"].filter(function (x) { return a.matches(x); })[0] || ""];
      [].slice.call(document.querySelectorAll("[data-wpvc]")).forEach(function (el) {
        if (st && st.contains(el)) return;
        var c = cardOf(el), I = info(c); el.className = cardCls(c, I); el.innerHTML = cardIn(c, I);
        if (fk && fk[0] === c.spot + "|" + c.name) { var b = (fk[1] && el.querySelector(fk[1])) || el.querySelector("button"); if (b) try { b.focus({ preventScroll: true }); } catch (e) {} }
      });
      if (P && P.mode === "slot") place();
    }
    function cardClick(ev) {
      var t = ev.target.closest ? ev.target.closest("[data-wpvcp],[data-wpvcm],[data-wpvcpick],[data-wpvcre]") : null; if (!t) return;
      var el = t.closest("[data-wpvc]"); if (!el || (st && st.contains(el))) return;
      ev.preventDefault();
      var c = cardOf(el);
      if (t.hasAttribute("data-wpvcre")) { err = ""; fetchAll(true); paintCards(); return; }
      var pe = t.getAttribute("data-wpvcpick");
      if (pe != null) { var e = D && PSV.exFind(D, pe), f = e && PSV.formFind(e, t.getAttribute("data-wpvcpf")); if (!f) return; pickPut(c.name, e, f); paintCards();
        [].slice.call(document.querySelectorAll("[data-wpvc]")).filter(function (x) { return x.getAttribute("data-wpvn") === c.name && x.getAttribute("data-wpvspot") === c.spot; }).forEach(function (x) { var b = x.querySelector("[data-wpvcp]") || x.querySelector("button"); if (b) b.focus({ preventScroll: true }); });
        return; }
      var I = info(c); if (I.st !== "form" || !I.p) return;
      var ctx = { name: c.name, hint: c.hint, ex: I.e.name, form: I.f["이름"], k: I.k, why: I.why };
      if (t.hasAttribute("data-wpvcm")) { if (P && P.key === I.key) { if (P.mode !== "mini") go("mini", true); else miniPlace(false); return; } play(I.p, I.key, ctx, "mini"); return; }
      if (P && P.key === I.key) { go("slot", true); return; }   /* 이미 이 카드 영상 — 사진 자리로만(처음으로 안 돌아감) */
      play(I.p, I.key, ctx, "slot");
    }
    document.addEventListener("click", cardClick);

    /* ── 아래 칸 ── */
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
        if (ev.key === "Tab") { var A = [].slice.call(st.querySelectorAll("button,a[href],input,[tabindex='0']")).concat(P && P.mode === "slot" && P.where === "sheet" ? [].slice.call(pl.querySelectorAll("button,a[href],iframe")) : []).filter(function (x) { return !x.disabled && x.getClientRects().length; }); if (!A.length) return;
          if (ev.shiftKey && document.activeElement === A[0]) { ev.preventDefault(); A[A.length - 1].focus(); } else if (!ev.shiftKey && document.activeElement === A[A.length - 1]) { ev.preventDefault(); A[0].focus(); } }
      });
      document.body.appendChild(bg); document.body.appendChild(st);
      return st;
    }
    /* 사진을 못 불러오면 그 자리에 글(아래 칸 · 카드 모두) */
    document.addEventListener("error", function (ev) { var t = ev.target; if (t && t.tagName === "IMG" && !t.dataset.bad && t.closest && t.closest("#wpv, [data-wpvc]")) { t.dataset.bad = "1"; t.replaceWith(Object.assign(document.createElement("span"), { className: "wpv-noimg", textContent: "사진을 못 불러왔어요" })); } }, true);
    function lock(on) {
      if (on) { if (inerted.length) return; [].slice.call(document.body.children).forEach(function (x) { if (x !== st && x !== bg && x !== pl && !x.inert && x.tagName !== "SCRIPT") { x.inert = true; inerted.push(x); } }); }
      else { inerted.forEach(function (x) { x.inert = false; }); inerted = []; }
    }
    function open(b) {
      var name = b.getAttribute("data-wpv") || "", hint = { ex: b.getAttribute("data-wpvex") || "", form: b.getAttribute("data-wpvf") || "" }, k0 = b.getAttribute("data-wpvk");
      el(); opener = b;
      cur = { name: name, hint: hint, e: null, f: null, k: -1, k0: k0 != null && k0 !== "" ? +k0 : null, q: "", pick: false, at: Date.now() };
      st.hidden = false; bg.hidden = false; lock(true); document.documentElement.classList.add("wpv-on");
      if (!pushed) { try { history.pushState(Object.assign({}, history.state, { wpv: 1 }), ""); pushed = 1; cur.h = location.hash; } catch (e) { pushed = 0; } }
      if (!D) err = "";   // 새로 연 자세 칸에 앞 요청의 실패 안내를 먼저 그리지 않는다.
      paint(); $("#wpv-h").focus({ preventScroll: true });
      if (P && P.mode === "slot" && P.where === "home") go("mini");   /* 카드 자리에서 돌던 영상 — 칸이 덮으니 작은 창으로(계속) */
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
      paintCards();   /* 칸에서 고른 연결 · 받은 자료를 카드에도 */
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
      if (m && m.kind === "form" && !cur.pick) { cur.e = m.e; cur.f = m.f; cur.why = m.why; cur.k = cur.k0 != null && PSV.scenesOf(m.f)[cur.k0] ? cur.k0 : -1; cur.k0 = null; }   /* 카드에서 왔으면 카드가 보이던 장면 */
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
      var p = PSV.playOfForm(e, f, k >= 0 ? k : null), why = cur.why, key = slotKey(e, f, k, "sheet");
      var tg = String(f["타깃"] || "").trim(), pill = tg ? "타깃 " + tg : f["형"] ? String(f["형"]) : "";
      var rec = why === "hint" || why === "pair" ? "" : why === "ex" ? "기록 「" + esc(cur.name) + "」 = 종목 이름" + (C.length > 1 ? " · 자세 " + C.length + "개 중 ★ 먼저" : "") : why === "form" ? "기록 「" + esc(cur.name) + "」 = 자세 이름" : why === "picked" ? "기록 「" + esc(cur.name) + "」 · 이 기기에서 고른 연결" : "기록 「" + esc(cur.name) + "」";
      head(rec, n, "종목 <b>" + esc(e.name) + "</b>" + (e.part ? " · " + esc(e.part) + (e.sub ? " · " + esc(e.sub) : "") : "") + (pill ? ' <span class="pill">' + esc(pill) + "</span>" : "") + (PSV.isFav(PREF, e, f) ? ' <span class="pill wpv-star">★ 내 자세</span>' : ""));
      var h = "";
      if (C.length > 1) h += '<div class="wpv-forms" role="group" aria-label="' + esc(e.name) + ' 자세 고르기">' + C.map(function (g) { var on = g === f; return '<button type="button" class="chip" data-wpvform="' + esc(g["이름"]) + '" aria-pressed="' + on + '">' + (PSV.isFav(PREF, e, g) ? "★ " : "") + esc(PSV.fnm(g)) + "</button>"; }).join("") + "</div>";
      /* 사진 자리 — 고른 장면(없으면 판정 장면 → 첫 장면 → 자세 사진). 사진 어디를 눌러도 ▶(그 자리에서) · ⧉ 작게는 바로 작은 창. 누르기 전엔 iframe 없음 */
      var main = x || S.filter(function (s) { return s.main; })[0] || S[0] || null, im = img(main && main.img) || img(f["사진"]) || "";
      h += '<div class="wpv-slot' + (p && p.short ? " tall" : "") + (live(key) ? " live" : "") + (p ? " can" : "") + '" data-wpvslot="' + esc(key) + '">' + (im ? '<img src="' + esc(im) + '" alt="' + esc(n + (x ? " " + (x.lab || "") : "") + " 시범 장면") + '" decoding="async">' : '<span class="wpv-noimg">' + (p ? "사진 없음 — ▶ 로 시범 영상을 봐요" : "사진 없음") + "</span>") +
        (p ? '<button type="button" class="wpv-play" data-wpvplay aria-label="' + esc(p.title) + " 시범 영상 " + esc(PSV.fromWord(p.t)) + ' 재생 — 이 칸에서"><span aria-hidden="true">▶</span> 시범 영상 <span class="num">' + (p.t != null ? PSV.ytClock(p.t) : "처음") + "</span>부터</button>" +
          '<button type="button" class="wpv-smini" data-wpvmini aria-label="' + esc(p.title) + ' 작은 창으로 바로 재생 — 기록 · 세기를 보면서">⧉ 작게</button>' : "") + "</div>";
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
    /* 재생 자리 이름 — [운동, 자세, 장면 번호, 자리]. 자리 = "sheet"(아래 칸) · "<spot>|<기록 이름>"(카드). 같은 자세라도 자리가 다르면 다른 자리 */
    function slotKey(e, f, k, w) { return JSON.stringify([e.name, f["이름"], k >= 0 ? k : "", w || "sheet"]); }
    function sheetCtx() { return { name: cur.name, hint: cur.hint, ex: cur.e.name, form: cur.f["이름"], k: cur.k, why: cur.why }; }
    function onClick(ev) {
      var t = ev.target.closest ? ev.target.closest("button,a") : null;
      if (!t && cur && cur.f && !cur.pick) {   /* 사진 자리 아무 곳이나 누르면 ▶ (그 자리에서) */
        var sl = ev.target.closest && ev.target.closest(".wpv-slot.can"); if (sl && !sl.classList.contains("live")) { var p0 = PSV.playOfForm(cur.e, cur.f, cur.k >= 0 ? cur.k : null); if (p0) play(p0, slotKey(cur.e, cur.f, cur.k, "sheet"), sheetCtx(), "slot"); }
        return;
      }
      if (!t || !cur) return;
      if (t.hasAttribute("data-wpvx")) { close(); return; }
      if (t.hasAttribute("data-wpvre")) { err = ""; cur.at = Date.now(); paint(); var c = cur; clearTimeout(slowT); slowT = setTimeout(function () { if (cur === c && load) paint(); }, SLOW); fetchAll(true).then(function () { clearTimeout(slowT); if (cur === c) paint(); }); return; }
      if (t.hasAttribute("data-wpvfind")) { cur.pick = true; cur.why = "find"; cur.q = cur.q || (cur.e ? cur.e.name : cur.name); paint(); var q = $("#wpv-q"); if (q) q.focus(); return; }
      if (t.hasAttribute("data-wpvback")) { cur.pick = false; paint(); $("#wpv-h").focus({ preventScroll: true }); return; }
      var pe = t.getAttribute("data-wpvpick");
      if (pe != null) { var e = PSV.exFind(D, pe), f = e && PSV.formFind(e, t.getAttribute("data-wpvpf")); if (!f) return; cur.e = e; cur.f = f; cur.k = -1; cur.pick = false; cur.why = "picked"; pickPut(cur.name, e, f); paint(); $("#wpv-h").focus({ preventScroll: true }); return; }
      var fm = t.getAttribute("data-wpvform");
      if (fm != null) { var g = PSV.formFind(cur.e, fm); if (!g || g === cur.f) return; cur.f = g; cur.k = -1; if (cur.why !== "hint" && cur.why !== "pair") { pickPut(cur.name, cur.e, g); cur.why = "picked"; } paint(); var b = st.querySelector('[data-wpvform="' + CSS.escape(fm) + '"]'); if (b) b.focus(); return; }
      var sc = t.getAttribute("data-wpvsc");
      if (sc != null) { cur.k = +sc; paint(); if (P && P.key && P.key.indexOf(JSON.stringify([cur.e.name, cur.f["이름"]]).slice(0, -1) + ",") === 0) {   /* 이 자세 영상이 돌고 있으면 그 장면 영상 · 시점으로 */ var p = PSV.playOfForm(cur.e, cur.f, cur.k); if (p) play(p, slotKey(cur.e, cur.f, cur.k, "sheet"), sheetCtx()); } var b2 = st.querySelector('[data-wpvsc="' + sc + '"]'); if (b2) b2.focus(); return; }
      var pw = t.hasAttribute("data-wpvplay") ? "slot" : t.hasAttribute("data-wpvmini") ? "mini" : "";
      if (pw) { var p2 = PSV.playOfForm(cur.e, cur.f, cur.k >= 0 ? cur.k : null), k2 = slotKey(cur.e, cur.f, cur.k, "sheet"); if (!p2) return; if (P && P.key === k2) { go(pw, true); return; } play(p2, k2, sheetCtx(), pw); return; }
    }

    /* ── 재생기 하나(#wpvp) — slot(사진 자리 · 카드나 칸 위에 겹쳐 따라감) · big(크게) · full(전체) · mini(작은 창). iframe 은 한 번 만들고 옮기지 않는다 ── */
    function pel() {
      if (pl) return pl;
      pl = document.createElement("div"); pl.id = "wpvp"; pl.className = "wpvp"; pl.hidden = true;
      pl.innerHTML = '<div class="wpvp-bar"><button type="button" class="wpvp-grip" aria-label="작은 창 옮기기 — 끌어서 옮기거나, 누르면 다른 구석으로">⠿</button><span class="wpvp-t"></span><span class="wpvp-tools">' +
        '<button type="button" data-wpvto="slot" class="wpvp-slot" aria-label="자세 사진 자리로 — 영상은 이어서">↩<span class="wpvp-lab"> 자세</span></button><button type="button" data-wpvto="big" class="wpvp-big" aria-label="크게 — 영상은 이어서">⤢</button>' +
        '<button type="button" data-wpvto="full" class="wpvp-full" aria-label="전체 화면 — 영상은 이어서">⛶</button><button type="button" data-wpvto="mini" class="wpvp-mini" aria-label="작은 창으로 — 기록 · 세기를 보면서 계속">⧉</button>' +
        '<button type="button" data-wpvpx class="wpvp-x" aria-label="영상 닫기 (멈춤)">✕</button></span></div><div class="wpvp-f"></div>' +
        '<p class="wpvp-foot small"></p>';
      pl.addEventListener("click", function (ev) {
        var b = ev.target.closest && ev.target.closest("button"); if (!b || !P) return;
        if (b.classList.contains("wpvp-grip")) { if (dragged) { dragged = 0; return; } corner(); return; }
        if (b.hasAttribute("data-wpvpx")) { stop(); return; }
        var to = b.getAttribute("data-wpvto"); if (!to) return;
        if (to === "slot" && !slotEl()) { reopen(); return; }   /* 카드가 보이면 카드 자리로, 아니면 자세 칸을 다시 열어 */
        go(to === "full" && P.mode === "full" ? "big" : to, true);
      });
      pl.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && P && (P.mode === "big" || P.mode === "full")) { ev.preventDefault(); ev.stopPropagation(); back(); } });
      /* 작은 창 끌기 — ⠿ 나 막대 빈 곳을 눌러 끌면 따라오고, 놓은 자리를 이 기기에 기억(화면 비율). 6px 안 움직이면 누름(구석 바꾸기) */
      pl.addEventListener("pointerdown", function (ev) {
        if (!P || P.mode !== "mini" || ev.button > 0) return;
        var g = ev.target.closest && ev.target.closest(".wpvp-grip, .wpvp-bar"); if (!g || (ev.target.closest("button,a") && !ev.target.closest(".wpvp-grip"))) return;
        var r = pl.getBoundingClientRect(); drag = { id: ev.pointerId, dx: ev.clientX - r.left, dy: ev.clientY - r.top, x0: ev.clientX, y0: ev.clientY, moved: false };
        try { pl.setPointerCapture(ev.pointerId); } catch (e) {}
      });
      pl.addEventListener("pointermove", function (ev) {
        if (!drag || ev.pointerId !== drag.id) return;
        if (!drag.moved && Math.abs(ev.clientX - drag.x0) + Math.abs(ev.clientY - drag.y0) < 6) return;
        drag.moved = true; ev.preventDefault(); var b = bounds(); pl.style.left = clamp(ev.clientX - drag.dx, b.l, b.r) + "px"; pl.style.top = clamp(ev.clientY - drag.dy, b.t, b.b) + "px";
      });
      var up = function (ev) {
        if (!drag || ev.pointerId !== drag.id) return;
        var mv = drag.moved; drag = null; try { pl.releasePointerCapture(ev.pointerId); } catch (e) {}
        if (!mv) return;
        dragged = 1; setTimeout(function () { dragged = 0; }, 400);   /* 끈 뒤 따라오는 click 은 구석 바꾸기가 아님 */
        var vw = document.documentElement.clientWidth || innerWidth, vh = innerHeight, r = pl.getBoundingClientRect();
        mpos = { x: r.left / vw, y: r.top / vh }; lsPut(MK, mpos);
      };
      pl.addEventListener("pointerup", up); pl.addEventListener("pointercancel", up);
      document.body.appendChild(pl);
      return pl;
    }
    /* ctx = 그 영상의 자세 {name, hint, ex, form, k, why} — 작은 창 「↩ 자세」로 다시 열 때. want = slot · mini (없으면 크게/전체였으면 그대로, 아니면 사진 자리) */
    function play(p, key, ctx, want) {
      pel();
      var src = PSV.ytEmbed(p.id, PSV.ytStart(p)), F = pl.querySelector(".wpvp-f"), was = P ? P.mode : "";
      P = { id: p.id, t: p.t, title: p.title, sub: p.sub, short: !!p.short, start: PSV.ytStart(p), key: key, mode: was || "slot", where: "", ctx: ctx || (P && P.ctx) };
      if (F.dataset.src !== src) {
        var fr = document.createElement("iframe");
        fr.src = src; fr.title = p.title + " — 유튜브 시범 영상"; fr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; fr.allowFullscreen = true; fr.setAttribute("allowfullscreen", ""); fr.referrerPolicy = "strict-origin-when-cross-origin";
        VideoFloat.connect(fr); F.replaceChildren(fr); F.dataset.src = src;
      }
      pl.querySelector(".wpvp-t").textContent = "▶ " + p.title + " · " + PSV.fromWord(p.t);
      pl.querySelector(".wpvp-foot").innerHTML = (navigator.onLine === false ? "인터넷이 끊겨 있어요 — " : "안 나오거나 막힌 영상이면 ") + '<a href="' + esc(PSV.ytWatch(p.id, P.start)) + '" target="_blank" rel="noopener">유튜브에서 이어 보기 ↗</a>';
      VideoFloat.follow(pl.querySelector(".wpvp-foot a"));   /* 「유튜브에서 열기」도 지금 시점으로 */
      go(want || (was === "big" || was === "full" ? was : "slot"), false);
      var b = pl.querySelector(P.mode === "slot" ? ".wpvp-big" : ".wpvp-x"); if (b) b.focus({ preventScroll: true });
    }
    function go(m, focus) {
      if (!P) return;
      if (m === "slot" && !slotEl()) m = "mini";
      if (m === "slot" && focus) slotEl().scrollIntoView({ block: "center", behavior: "auto" });   /* 사진 자리로 돌아갈 때 그 자리가 보이게 */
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
      pl.querySelector(".wpvp-full").hidden = m === "mini";   /* 전체 화면은 크게에서 */
      pl.querySelector(".wpvp-full").textContent = m === "full" ? "⤡" : "⛶";
      ["left", "top", "right", "bottom", "width", "height", "clipPath", "visibility"].forEach(function (k) { pl.style[k] = ""; });
      document.querySelectorAll("[data-wpvslot].live, .wpv-c.live").forEach(function (x) { x.classList.remove("live"); });
      P.where = "";
      if (m === "slot") { P.slotAt = Date.now(); var s = slotEl(); if (s) { s.classList.add("live"); var c = s.closest(".wpv-c"); if (c) c.classList.add("live"); P.where = st && st.contains(s) ? "sheet" : "home"; } place(); if (!P || P.mode !== "slot") return; }   /* place 가 작은 창으로 넘겼으면 그쪽 설정이 끝 */   /* 바로 자리 잡고(한 틀 늦게 엉뚱한 곳에 안 뜨게) 그다음부터 따라감 */
      pl.dataset.where = P.where;
      VideoFloat.tools(pl.querySelector(".wpvp-big"), m === "mini");
      if (m === "mini") miniPlace(true);
      if (focus) { var b = pl.querySelector(m === "mini" ? ".wpvp-big" : m === "slot" ? ".wpvp-big" : ".wpvp-x"); if (b && !b.hidden) b.focus({ preventScroll: true }); }
      if (was !== m && m !== "slot" && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function plUnpush() { plBack = 0; if ((history.state && history.state.wpvp) || location.hash === plH) { skip = 1; history.back(); } }
    /* 크게 · 전체일 때 뒤(자세 칸 · 홈)는 inert — 화면 읽기 · Tab 이 재생기 안에만 */
    function plLock(on) {
      if (on) { if (plInert.length) return; [].slice.call(document.body.children).forEach(function (x) { if (x !== pl && !x.inert && x.tagName !== "SCRIPT") { x.inert = true; plInert.push(x); } }); }
      else { plInert.forEach(function (x) { x.inert = false; }); plInert = []; }
    }
    /* 지금 영상의 사진 자리 — 아래 칸이 열려 있으면 칸 안에서만(홈은 뒤에 덮여 있다), 아니면 홈의 카드(보이는 것 · 칸 밖) */
    function slotEl() {
      if (!P) return null;
      var L = (cur && st ? st : document).querySelectorAll("[data-wpvslot]");
      for (var i = 0; i < L.length; i++) { var x = L[i]; if (x.getAttribute("data-wpvslot") === P.key && (cur || !st || !st.contains(x)) && vis(x)) return x; }
      return null;
    }
    function loop() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; place(); }); }
    /* 사진 자리 위에 겹치기 — 그리는 틀마다(loop) 따라가고, 칸 안을 굴릴 때는 바로(틀이 늦거나 멈춘 기기에서도 어긋나지 않게).
       아래 칸 안이면 칸 본문 밖은 잘라 내고, 홈 카드면 홈 위 · 아래 탭 아래 층(z-index 4)이라 탭 · 알림에 덮인다 */
    function place() {
      if (!P || P.mode !== "slot") return;
      var s = slotEl(); if (!s) { go("mini"); return; }
      var r = s.getBoundingClientRect(), S = pl.style, inSheet = st && st.contains(s);
      var bd = inSheet ? $("#wpv-body").getBoundingClientRect() : { top: -1e6, bottom: 1e6 }, T = Math.max(r.top, bd.top), B = Math.min(r.bottom, bd.bottom);
      if (P.where !== (inSheet ? "sheet" : "home")) { P.where = inSheet ? "sheet" : "home"; pl.dataset.where = P.where; }
      /* 굴려서 사진 자리가 3/4 넘게 화면 밖이면 같은 영상을 작은 창으로(유튜브처럼) — 막 자리로 온 0.8초는 칸이 열리는 중일 수 있어 기다림 */
      if (r.height > 0 && Date.now() - (P.slotAt || 0) > 800 && Math.min(B, innerHeight) - Math.max(T, 0) < r.height / 4) {
        go("mini"); return;
      }
      if (B - T < 2) S.visibility = "hidden";
      else { S.visibility = ""; S.left = r.left + "px"; S.top = r.top + "px"; S.width = r.width + "px"; S.height = r.height + "px"; S.clipPath = T > r.top + 0.5 || B < r.bottom - 0.5 ? "inset(" + (T - r.top) + "px 0 " + (r.bottom - B) + "px 0)" : ""; }
      loop();
    }
    /* ── 작은 창 자리 — 사용자가 옮긴 자리(이 기기) 그대로. 아니면 세기 단추 · 쉬는 시간 · 아래 탭을 안 가리는 곳: 지금 자리가 안 가리면 그대로,
       아니면 오른쪽 아래 → 왼쪽 아래 → 위 구석 → 양옆을 아래에서 위로 8px씩 훑어 처음 빈 곳(없으면 가장 덜 가리는 곳) ── */
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function bounds() {
      var vw = document.documentElement.clientWidth || innerWidth, vh = innerHeight, w = pl.offsetWidth, h = pl.offsetHeight, tb = document.querySelector("nav.tabs"), tr = tb && vis(tb) ? tb.getBoundingClientRect() : null;
      var bot = tr && tr.top > vh / 2 ? tr.top : vh, top = 8 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--wpv-st")) || 0);
      return { l: 8, r: Math.max(8, vw - w - 8), t: top, b: Math.max(top, bot - h - 8) };
    }
    function miniPlace(re) {
      if (!P || P.mode !== "mini" || !pl) return;
      var b = bounds(), x, y;
      if (mpos === null) { var v = lsGet(MK, null); mpos = v && typeof v === "object" && isFinite(v.x) && isFinite(v.y) ? v : false; }
      if (mpos) { var vw = document.documentElement.clientWidth || innerWidth; x = clamp(mpos.x * vw, b.l, b.r); y = clamp(mpos.y * innerHeight, b.t, b.b); }
      else {
        var w = pl.offsetWidth, h = pl.offsetHeight, AE = [].slice.call(document.querySelectorAll(AVOID)).filter(vis), A = AE.map(function (z) { return z.getBoundingClientRect(); });
        /* 누를 곳의 가운데 — 빈 곳이 없을 때(320×568 등) 단추 끝을 조금 덮는 건 괜찮아도 가운데를 덮으면 못 누른다 → 가운데 하나 덮을 때마다 아주 크게 셈 (2026-12-27) */
        var CT = []; AE.forEach(function (z) { (z.matches("button, a") ? [z] : [].slice.call(z.querySelectorAll("button, a"))).filter(vis).forEach(function (b) { var r = b.getBoundingClientRect(); CT.push([r.left + r.width / 2, r.top + r.height / 2]); }); });
        var sc = function (c) { return A.reduce(function (s, r) { return s + Math.max(0, Math.min(c[0] + w, r.right) - Math.max(c[0], r.left)) * Math.max(0, Math.min(c[1] + h, r.bottom) - Math.max(c[1], r.top)); }, 0) +
          CT.reduce(function (s, p) { return s + (p[0] >= c[0] && p[0] <= c[0] + w && p[1] >= c[1] && p[1] <= c[1] + h ? 1e7 : 0); }, 0); };
        var r0 = pl.getBoundingClientRect(), now = !re && pl.style.left ? [clamp(r0.left, b.l, b.r), clamp(r0.top, b.t, b.b)] : null;
        if (now && !sc(now)) { x = now[0]; y = now[1]; }
        else {
          var C = [[b.r, b.b], [b.l, b.b], [b.r, b.t], [b.l, b.t]], best = C[0], bs = sc(best);
          for (var yy = b.b - 8; yy > b.t; yy -= 8) C.push([b.r, yy], [b.l, yy]);
          for (var i = 1; i < C.length && bs > 0; i++) { var s2 = sc(C[i]); if (s2 < bs - 0.5) { best = C[i]; bs = s2; } }
          x = best[0]; y = best[1];
        }
      }
      pl.style.left = x + "px"; pl.style.top = y + "px"; pl.style.right = "auto"; pl.style.bottom = "auto";
    }
    /* ⠿ 를 누르면(키보드 · 끌지 않은 누름) 다음 구석 — 고른 구석은 옮긴 자리처럼 기억 */
    function corner() {
      if (!P || P.mode !== "mini") return;
      var b = bounds(), C = [[b.r, b.b], [b.l, b.b], [b.r, b.t], [b.l, b.t]], r = pl.getBoundingClientRect(), i = 0, d = 1e9;
      C.forEach(function (c, j) { var dd = Math.abs(c[0] - r.left) + Math.abs(c[1] - r.top); if (dd < d) { d = dd; i = j; } });
      mcorner = (i + 1) % 4; var vw = document.documentElement.clientWidth || innerWidth;
      mpos = { x: C[mcorner][0] / vw, y: C[mcorner][1] / innerHeight }; lsPut(MK, mpos); miniPlace(false);
    }
    function back() { if (!P) return; go(slotEl() ? "slot" : "mini", true); }
    function stop() {
      if (!pl || !P) return;
      if (plBack) plUnpush();
      if (fsOn) { fsOn = false; if (document.fullscreenElement === pl && document.exitFullscreen) document.exitFullscreen().catch(function () {}); }
      VideoFloat.clear();
      var F = pl.querySelector(".wpvp-f"); F.replaceChildren(); delete F.dataset.src;   /* iframe 을 지워야 소리까지 멈춘다 */
      var wasKey = P.key;
      P = null; if (raf) { cancelAnimationFrame(raf); raf = 0; } pl.hidden = true; plLock(false);
      document.querySelectorAll("[data-wpvslot].live, .wpv-c.live").forEach(function (x) { x.classList.remove("live"); });
      if (cur) { var b = st.querySelector("[data-wpvplay]"); if (b) b.focus({ preventScroll: true }); }
      else { var s = [].slice.call(document.querySelectorAll("[data-wpvslot]")).filter(function (x) { return x.getAttribute("data-wpvslot") === wasKey && vis(x); })[0], cb = s && s.querySelector("[data-wpvcp]"); if (cb) cb.focus({ preventScroll: true }); }
    }
    /* 작은 창 「↩ 자세」(카드가 안 보일 때) — 그 자세 칸을 다시 열고 사진 자리로 */
    function reopen() {
      var c = P && P.ctx; if (!c) return;
      var fake = document.createElement("button"); fake.setAttribute("data-wpv", c.name); if (c.hint.ex) fake.setAttribute("data-wpvex", c.hint.ex); if (c.hint.form) fake.setAttribute("data-wpvf", c.hint.form);
      open(fake); opener = null;
      var e = D && PSV.exFind(D, c.ex), f = e && PSV.formFind(e, c.form);
      if (f) { cur.e = e; cur.f = f; cur.k = c.k; cur.why = c.why; cur.pick = false; P.key = slotKey(e, f, c.k, "sheet"); paint(); go("slot", true); }
    }
    window.addEventListener("popstate", function () {
      if (skip) { skip = 0; return; }
      if (P && plBack && !(history.state && history.state.wpvp)) { plBack = 0; back(); return; }
      if (cur && pushed && !(history.state && history.state.wpv)) { pushed = 0; close(location.hash !== cur.h ? "nav" : "back"); }
    });
    window.addEventListener("hashchange", function () { if (cur) { pushed = 0; close("nav"); } });
    window.addEventListener("resize", function () { if (P && P.mode === "slot") place(); if (P && P.mode === "mini") miniPlace(false); });
    /* 굴리다 멈추면 — 작은 창이 세기 단추 등을 가리게 됐을 때만 옮긴다(안 가리면 그대로 · 사용자가 옮긴 자리면 그대로) */
    var scT = 0; window.addEventListener("scroll", function () { if (!P || P.mode !== "mini" || mpos) return; clearTimeout(scT); scT = setTimeout(function () { miniPlace(false); }, 150); }, { passive: true });
    window.addEventListener("pagehide", function () { if (P) stop(); });
    document.addEventListener("fullscreenchange", function () { if (P && P.mode === "full" && fsOn && document.fullscreenElement !== pl) { fsOn = false; go("big", true); } });
    document.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-wpv]") : null; if (!b) return;
      ev.preventDefault(); open(b);
    });
    return { card: card, openAttrs: openAttrs, psData: psData, open: open, close: close, stop: stop,
      relayout: function () { if (P && P.mode === "mini" && !mpos) miniPlace(false); },   /* 홈을 다시 그린 뒤(세는 중 ↔ 쉬는 중) — 지금 구석이 세기 단추를 가리면 다른 구석 */
      isOpen: function () { return !!cur; }, player: function () { return P ? { mode: P.mode, id: P.id, start: P.start, key: P.key, where: P.where } : null; }, picks: picks };
  })();
