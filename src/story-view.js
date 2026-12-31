/* 📖 한 일 이야기 — 그리기만 하는 공용 조각 (2026-12-30). 앱마다 다른 것(자리 · 장면 글 · 카드)은 모두 자료로 받는다. 내용은 여기에 적지 않는다.
   쓰기: var v = STORY.mount(칸, { href: 과번호 → 주소, go: "과로 가기", title: "한 일 이야기", note: "카드 위 한 줄 풀이" }); v.set(D);
   D = { asof, stations:[{id,n,d,a?}], courses:{과:{n,done}}, tiles:[{c,b,t,s,k:"참"|"반"|"빔",at}],
         scenes:[{c,b,s,at,t,w,d,l,n,e:[{c,at,t,r}],x,auto}], cards:[{c,b,t,v:[{at,l,d,who,y,src,by,u}],done,old:{c,at,t,n}}] }
   시각은 "YYYY-MM-DD HH:MM"(한국 시각). 색은 완료 기준을 확인한 칸(k "참")에만 찬다 — 상태만 「완료」인 과는 빈칸 + △ 한 줄.
   첫 사용: 광고 실습(ad.html · 자료 ad.data/story ← 맥 ad_story.py). 다른 앱은 같은 꼴의 자료만 만들면 된다. */
(function () {
  "use strict";
  var WHO = { "동욱": ["me", "●", "내가 할 것"], "Brainy": ["ai", "◆", "Brainy"], "기다림": ["wait", "◷", "기다리는 중"] };
  var BY = { "말": "새로 말해서", "물음": "물어봐서 (정한 것은 아니에요)", "다른 과": "다른 과가 바뀌어서", "시각": "시각을 기다려야 해서", "기록": "새 기록이 생겨서" };
  var STEP = 6500, N = 0;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function when(t) { return t ? +t.slice(5, 7) + "/" + +t.slice(8, 10) + t.slice(10) : ""; }
  function nowKst() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " "); }
  function R(x, y, w, h, f, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + f + '"/>'; }
  function C(x, y, r, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"/>'; }
  function P(d, f) { return '<path d="' + d + '" fill="' + f + '"/>'; }
  /* 큰 그림 — 자리 이름(id 또는 a)으로 고른다. 없으면 상자 */
  var ART = {
    ad:R(0,0,200,140,'#cfe8f2')+C(168,26,13,'#f7cf5e')+P('M0 112Q50 88 100 106T200 98V140H0z','#8fcfae')+R(48,82,7,42,'#7a6a58')+R(121,82,7,42,'#7a6a58')+R(18,20,140,66,'#2e7d5b',6)+R(25,27,126,52,'#fff6dc',3)+P('M42 47L78 33V71L42 58z','#e07a5f')+R(34,46,12,13,'#b9503a',3)+P('M48 59h10l4 14h-9z','#b9503a')+P('M85 42q8 10 0 21l-4-3q5-8 0-15z','#f2b84b')+P('M94 36q13 16 0 33l-4-3q10-14 0-27z','#f2b84b')+R(112,38,30,6,'#5b8fd6',3)+R(112,50,24,6,'#a9c4ea',3)+R(112,62,28,6,'#a9c4ea',3)+R(160,84,24,42,'#39424e',5)+R(163,89,18,30,'#fff',2)+P('M169 98v12l9-6z','#e07a5f'),
    page:R(0,0,200,140,'#e9e3f1')+P('M0 118H200V140H0z','#8fcfae')+R(26,14,148,104,'#4d6fa3',8)+R(31,30,138,88,'#fffdf5',2)+C(37,22,3,'#f2b84b')+C(47,22,3,'#e07a5f')+C(57,22,3,'#8fcfae')+R(72,18,92,8,'#dbe5f4',4)+R(40,38,48,9,'#2e7d5b',3)+R(40,53,42,5,'#c3cbbd',2)+R(40,63,36,5,'#c3cbbd',2)+R(40,78,40,14,'#f2b84b',7)+R(104,44,48,74,'#b9503a',4)+R(110,50,36,68,'#f7cf5e',2)+P('M110 50L134 58V124L110 118z','#e07a5f')+C(128,90,2.6,'#fff6dc')+P('M104 118H152L170 140H84z','#f0dfb8')+C(16,106,12,'#4c9a70')+R(14,112,4,14,'#7a6a58')+C(187,104,11,'#4c9a70')+R(185,110,4,14,'#7a6a58'),
    buy:R(0,0,200,140,'#fde8d8')+R(0,120,200,20,'#d9c7a8')+R(24,48,112,76,'#fff6dc',3)+R(18,30,124,8,'#7a6a58',3)+[0,1,2,3,4,5].map(function(i){return P('M'+(18+i*20.6)+' 38h20.6v16q-10.3 13-20.6 0z',i%2?'#fff':'#e07a5f')}).join('')+R(34,70,42,32,'#a9d3e8',3)+C(47,92,8,'#f2b84b')+R(58,82,12,20,'#2e7d5b',2)+R(90,70,34,54,'#4d6fa3',3)+C(116,98,2.6,'#fff')+R(28,106,54,10,'#b98b5a',2)+P('M142 14h46a8 8 0 0 1 8 8v22a8 8 0 0 1-8 8h-28l-12 12v-12h-6a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z','#2e7d5b')+C(154,33,4,'#fff')+C(167,33,4,'#fff')+C(180,33,4,'#fff')+P('M152 90h34l5 38h-44z','#f2b84b')+P('M160 94v-7a9 9 0 0 1 18 0v7h-4v-7a5 5 0 0 0-10 0v7z','#7a6a58'),
    num:R(0,0,200,140,'#e2eee4')+R(0,122,200,18,'#b9ceb9')+R(16,12,168,104,'#39424e',8)+R(22,18,156,92,'#fffdf5',4)+[[34,70,'#5b8fd6'],[56,56,'#f2b84b'],[78,62,'#e07a5f'],[100,42,'#2e7d5b'],[122,34,'#5b8fd6']].map(function(a){return R(a[0],a[1],15,100-a[1],a[2],2)}).join('')+R(30,100,116,3,'#39424e')+P('M36 56L63 42L85 48L108 28L130 21L132 25L110 33L86 53L64 47L38 60z','#b9503a')+C(160,40,13,'#8fcfae')+P('M160 40V27a13 13 0 0 1 13 13z','#e07a5f')+R(150,64,22,5,'#c3cbbd',2)+R(150,75,18,5,'#c3cbbd',2)+R(150,86,22,5,'#c3cbbd',2)+R(92,116,16,12,'#39424e')+R(74,126,52,6,'#39424e',3),
    plan:R(0,0,200,140,'#fbefc9')+P('M0 116Q60 98 120 112T200 106V140H0z','#a9d3a0')+R(52,24,8,100,'#7a6a58',2)+P('M22 26h62l14 13-14 13H22z','#2e7d5b')+P('M90 60H30L16 73l14 13h60z','#5b8fd6')+R(32,36,40,6,'#fff',3)+R(36,70,40,6,'#fff',3)+[0,1,2,3].map(function(i){return R(106,112-i*10,30,9,i%2?'#f7cf5e':'#e2a33a',4)}).join('')+[0,1,2,3,4,5,6].map(function(i){return R(142,112-i*10,30,9,i%2?'#f7cf5e':'#e2a33a',4)}).join('')+R(176,102,18,19,'#e07a5f',4)+C(121,58,14,'#f2b84b')+C(121,58,10,'#f7cf5e')+R(119.5,51,3,14,'#9a6a12',1)+R(115,56.5,12,3,'#9a6a12',1)+C(157,28,12,'#f2b84b')+C(157,28,8.5,'#f7cf5e'),
    etc:R(0,0,200,140,'#e6e8ea')+R(50,40,100,70,'#b98b5a',6)+R(50,40,100,18,'#9a6f42',6)+R(92,40,16,36,'#f0dfb8')
  };
  function slices(n) {
    var rows = n <= 3 ? 1 : n <= 8 ? 2 : n <= 15 ? 3 : 4, o = [], left = n;
    for (var r = 0; r < rows; r++) { var c = Math.ceil(left / (rows - r)); left -= c; for (var i = 0; i < c; i++) o.push([i * 200 / c, r * 140 / rows, 200 / c, 140 / rows]); }
    return o;
  }
  function early(a, b) { return (a.at || "9") < (b.at || "9") ? -1 : 1; }

  function mount(root, opt) {
    opt = opt || {};
    var uid = "sv" + (++N), D = null, S = [], cur = 0, timer = null, dueTimer = null, evOpen = false, due = -1, sig = "", spots = {};
    var still = window.matchMedia("(prefers-reduced-motion: reduce)");
    root.classList.add("sv");
    root.innerHTML = '<header class="sv-head"><div><h2>' + esc(opt.title || "한 일 이야기") + '</h2><p class="sv-sub" data-sv="asof"></p></div><div class="sv-sum">확인한 기준<br><b data-sv="sum"></b></div></header>' +
      '<section class="sv-stage" aria-label="큰 그림"><svg class="sv-road" aria-hidden="true"></svg><div class="sv-stops"></div><div class="sv-walker" aria-hidden="true"><svg viewBox="0 0 34 44" width="34" height="44"><path d="M17 43C9 33 3 26 3 17a14 14 0 0 1 28 0c0 9-6 16-14 26z"/><circle cx="17" cy="13" r="4.5"/><path d="M9 25c1-6 15-6 16 0z"/></svg></div></section>' +
      '<div class="sv-bar" role="group" aria-label="재생과 날짜"><div class="sv-ctl"><button type="button" class="sv-btn" data-sv="prev">이전</button><button type="button" class="sv-btn play" data-sv="play">재생</button><button type="button" class="sv-btn" data-sv="next">다음</button></div>' +
      '<div class="sv-track"><input type="range" min="0" step="1" aria-label="날짜 막대" data-sv="range"><div class="sv-now"><span data-sv="r0"></span><b data-sv="rn"></b><span data-sv="r1"></span></div></div></div>' +
      '<div class="sv-cols"><section class="sv-left" aria-label="장면"><article class="sv-scene"></article><div data-sv="flags"></div><details data-sv="allbox"><summary>장면 모두 글로 보기</summary><ol class="sv-all"></ol></details></section>' +
      '<section class="sv-side" aria-label="막힌 것과 할 것"><h3>막힌 것, 내가 할 것 <span class="sv-mine" data-sv="mine"></span></h3><p class="sv-note" data-sv="cardnote"></p><div data-sv="cards"></div></section></div>' +
      '<dialog class="sv-dlg" aria-labelledby="' + uid + '-dt"></dialog>';
    function q(s) { return root.querySelector(s); }
    function qa(s) { return Array.prototype.slice.call(root.querySelectorAll(s)); }
    function el(n) { return q('[data-sv="' + n + '"]'); }
    function nameOf(c) { return c + " " + ((D.courses[c] || {}).n || ""); }
    function T() { return cur === S.length - 1 ? (D.asof > S[cur].at ? D.asof : S[cur].at) : S[cur].at; }
    function live(x, t) { return x.k !== "빔" && x.at <= t; }
    function tilesOf(id) { return D.tiles.map(function (t, i) { return Object.assign({}, t, { i: i }); }).filter(function (t) { return t.s === id; }).sort(early); }
    function link(c, text) { var h = opt.href && opt.href(c); return h ? '<a class="sv-btn" href="' + esc(h) + '">' + esc(text) + "</a>" : ""; }

    function drawStops() {
      var box = q(".sv-stops"); box.classList.toggle("six", D.stations.length > 5);
      box.innerHTML = D.stations.map(function (s, n) {
        var ts = tilesOf(s.id), sl = slices(ts.length || 1), a = ART[s.a || s.id] || ART.etc, k = uid + "-" + n + "-";
        return '<button type="button" class="sv-stop" data-stop="' + esc(s.id) + '"><svg class="sv-art" viewBox="0 0 200 140" aria-hidden="true"><defs>' +
          sl.map(function (r, i) { return '<clipPath id="' + k + i + '"><rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '"/></clipPath>'; }).join("") +
          '<pattern id="' + k + 'h" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="9" fill="#fff"/></pattern></defs><g class="sv-line">' + a + "</g>" +
          ts.map(function (t, i) { return '<g class="sv-tile" data-i="' + t.i + '"><g clip-path="url(#' + k + i + ')">' + a + "</g></g>" +
            (t.k === "반" ? '<rect class="sv-hat" data-i="' + t.i + '" x="' + sl[i][0] + '" y="' + sl[i][1] + '" width="' + sl[i][2] + '" height="' + sl[i][3] + '" fill="url(#' + k + 'h)"/>' : ""); }).join("") +
          sl.map(function (r) { return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" fill="none" stroke="#8b9385" stroke-opacity=".45" stroke-width=".8"/>'; }).join("") +
          '</svg><span class="sv-lab"><span class="sv-nm">' + esc(s.n) + '</span><span class="sv-ct"></span></span></button>';
      }).join("") + '<div class="sv-legend"><span><i class="sv-sw f"></i>확인함</span><span><i class="sv-sw h"></i>반만 됨</span><span><i class="sv-sw e"></i>아직</span></div>';
    }
    function drawRoad() {
      var stage = q(".sv-stage"), st = stage.getBoundingClientRect(); if (!st.width || !D) return;
      var pts = qa(".sv-stop").map(function (b) { var r = b.querySelector(".sv-art").getBoundingClientRect(), p = { x: r.left - st.left + r.width / 2, y: r.top - st.top + r.height * .62, b: r.bottom - st.top }; spots[b.getAttribute("data-stop")] = p; return p; });
      var d = pts.map(function (p, i) { return (i ? "L" : "M") + p.x + " " + p.y; }).join(" ");
      q(".sv-road").innerHTML = '<path d="' + d + '" fill="none" stroke="var(--sv-road)" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="var(--surface)" stroke-width="2.5" stroke-dasharray="7 7"/>';
      walk();
    }
    function walk() { var p = S[cur] && spots[S[cur].s]; if (p) q(".sv-walker").style.transform = "translate(" + p.x + "px," + (p.b + 4) + "px)"; }
    function paint() {
      var t = T();
      qa(".sv-tile").forEach(function (g) { var x = D.tiles[g.getAttribute("data-i")]; g.classList.toggle("full", live(x, t) && x.k === "참"); g.classList.toggle("half", live(x, t) && x.k === "반"); });
      qa(".sv-hat").forEach(function (g) { g.classList.toggle("on", live(D.tiles[g.getAttribute("data-i")], t)); });
      qa(".sv-stop").forEach(function (b) {
        var ts = tilesOf(b.getAttribute("data-stop")).filter(function (x) { return live(x, t); }), all = tilesOf(b.getAttribute("data-stop")).length;
        var n = ts.filter(function (x) { return x.k === "참"; }).length, h = ts.length - n;
        b.querySelector(".sv-ct").textContent = !all ? "기록 보기" : n + "/" + all + " 확인" + (h ? " · 반 " + h : "");
        b.classList.toggle("on", b.getAttribute("data-stop") === S[cur].s);
      });
      el("sum").textContent = D.tiles.filter(function (x) { return live(x, t) && x.k === "참"; }).length + " / " + D.tiles.length;
      el("flags").innerHTML = cur < S.length - 1 ? "" : Object.keys(D.courses).filter(function (c) { return D.courses[c].done && !D.tiles.some(function (x) { return x.c === c && x.k !== "빔"; }); }).map(function (c) {
        return '<p class="sv-flag">△ ' + esc(nameOf(c)) + ": ‘완료’로 적혀 있지만 확인한 기준이 0/" + D.tiles.filter(function (x) { return x.c === c; }).length + "이라 비워 뒀어요.</p>"; }).join("");
      walk();
    }
    function scene(anim) {
      var s = S[cur];
      function row(k, v, c) { return v ? "<dt>" + k + "</dt><dd" + (c ? ' class="' + c + '"' : "") + ">" + esc(v) + "</dd>" : ""; }
      q(".sv-scene").innerHTML = '<div class="sv-body' + (anim ? " in" : "") + '" aria-live="polite"><div class="sv-when"><span>' + when(s.at) + " · " + esc(s.c) + "</span><span>" + (cur + 1) + " / " + S.length + "</span></div><h3>" + esc(s.t) + "</h3>" +
        (s.x ? '<p class="sv-warn">근거 기록이 바뀌었어요. 이 장면 글은 다시 봐야 해요.</p>' : "") + (s.auto ? '<p class="sv-warn auto">새 기록에서 저절로 만든 장면이에요. 쉬운 말로 아직 안 다듬었어요.</p>' : "") +
        "<dl>" + row("왜 했나", s.w) + row("한 일", s.d) + row("알게 된 것", s.l, "l") + row("그래서 지금", s.n) + "</dl></div>" +
        '<div class="sv-acts"><button type="button" class="sv-btn" data-sv="ev" aria-expanded="' + evOpen + '">근거 기록 ' + s.e.length + "개 " + (evOpen ? "접기" : "보기") + "</button>" + link(s.c, s.c + " " + (opt.go || "열기") + " →") + "</div>" +
        '<ul class="sv-ev"' + (evOpen ? "" : " hidden") + ">" + s.e.map(function (e) { return '<li><span class="sv-meta">' + esc(nameOf(e.c)) + " · " + when(e.at) + "</span><b>" + esc(e.t) + "</b>" + esc(e.r) + "</li>"; }).join("") + "</ul>";
    }
    function card(c, ix, t, now) {
      var last = cur === S.length - 1, vs = c.v.filter(function (v) { return v.at <= t || last; }); if (!vs.length) return null;
      var done = last && typeof c.currentDone === "boolean" ? c.currentDone : c.done && c.done <= t, v = vs[vs.length - 1], olds = vs.slice(0, -1).reverse(), passed = !done && !!v.u && last && (due === ix || now >= v.u), stale = !done && last && c.old;
      var who = passed ? "Brainy" : v.who, W = WHO[who] || ["ai", "·", who], past = done ? vs.slice().reverse() : olds;
      var h = '<article class="sv-card" data-svcard="' + esc(c.c + "-" + c.b) + '"><div class="sv-top">' + (done ? '<span class="sv-pill ok">✓ 풀렸어요</span>' : '<span class="sv-pill ' + W[0] + '">' + W[1] + " " + esc(W[2]) + "</span>") +
        (passed ? '<span class="sv-pill new">대조할 차례예요</span>' : "") + (passed && now < v.u ? '<span class="sv-pill wait">미리 보는 모습</span>' : "") + (stale ? '<span class="sv-pill new">다시 볼 때가 됐어요</span>' : "") + "<strong>" + esc(nameOf(c.c)) + ' <span class="sv-meta">' + (c.b + 1) + "번 기준</span></strong></div>";
      if (done) h += '<p class="sv-note">' + (c.done ? when(c.done) + "에 " : "") + "기준을 확인해서 할 일에서 빠졌어요.</p>";
      else {
        h += '<dl class="sv-kv"><dt>지금 막힌 것</dt><dd>' + esc(v.l) + "</dd><dt>지금 내가 할 것</dt><dd>" + (who === "동욱" ? esc(v.d) : "없어요.") + "</dd>" + (who !== "동욱" && v.d ? "<dt>" + (who === "기다림" ? "기다렸다가 할 것" : "Brainy가 할 것") + "</dt><dd>" + esc(v.d) + "</dd>" : "") + "</dl>";
        h += '<div class="sv-why"><b>' + (olds.length || passed ? "왜 바뀌었나" : "왜 이 글인가") + (BY[v.by] && !passed ? " · " + BY[v.by] : "") + "</b>" +
          (passed ? (now < v.u ? when(v.u) + "이 되면 이렇게 바뀌어요. 아직 그때가 아니에요. " : "기다리던 " + when(v.u) + "이 됐어요. ") + "이제 확인할 차례예요. 결과는 아직 확인하지 않았어요." : esc(v.y)) + (v.src && (passed || String(v.y).indexOf(when(v.at)) < 0) ? ' <span class="sv-meta">(' + esc(v.src) + ", " + when(v.at) + ")</span>" : "") + "</div>";
        if (stale) h += '<div class="sv-why"><b>다시 볼 까닭</b>이 글이 기대는 ' + esc(c.old.c) + "에 새 기록 " + c.old.n + "개가 생겼어요. 가장 새 기록은 ‘" + esc(c.old.t) + "’예요.</div>";
        h += '<div class="sv-acts">' + link(c.c, c.c + " " + (opt.go || "열기") + " →") + (v.u && last && now < v.u ? '<button type="button" class="sv-btn" data-svdue="' + ix + '">' + (due === ix ? "지금 모습으로 돌아가기" : when(v.u) + "이 되면 어떻게 바뀌는지 보기") + "</button>" : "") + "</div>";
      }
      if (past.length) h += '<details data-k="' + esc(c.c + "-" + c.b) + '"><summary>지난 글 ' + past.length + "개</summary>" + past.map(function (o) { return '<div class="sv-old"><span class="sv-meta">' + when(o.at) + " · " + esc((WHO[o.who] || [0, 0, o.who])[2]) + (o.src ? " · " + esc(o.src) : "") + "</span><p>막힌 것: " + esc(o.l) + "</p>" + (o.d ? "<p>할 것: " + esc(o.d) + "</p>" : "") + "</div>"; }).join("") + "</details>";
      return { me: !done && who === "동욱", g: done ? "solved" : who === "동욱" || olds.length || passed || stale ? "changed" : "same", o: who === "동욱" ? 0 : who === "기다림" ? 1 : 2, h: h + "</article>" };
    }
    function cards() {
      var t = T(), now = nowKst(), G = { changed: [], same: [], solved: [] }, hidden = 0, open = qa(".sv-side details[open]").map(function (d) { return d.getAttribute("data-k"); });
      D.cards.forEach(function (c, ix) { var x = card(c, ix, t, now); if (x) G[x.g].push(x); else hidden++; });
      function join(L) { return L.sort(function (a, b) { return a.o - b.o; }).map(function (x) { return x.h; }).join(""); }
      el("cardnote").textContent = when(t) + " 기준이에요. 날짜 막대를 옮기면 이 글도 그때 글로 바뀌어요." + (hidden ? " 그때 남긴 글이 없는 기준 " + hidden + "개는 빼 뒀어요." : "") + (opt.note ? " " + opt.note : "");
      if (!G.changed.length) { G.changed = G.same; G.same = []; }   /* 펼칠 것이 그대로인 글뿐이면 접지 않는다 */
      var mine = G.changed.filter(function (x) { return x.me; }).length, first = D.cards.map(function (c) { return c.v[0].at; }).sort()[0];
      el("mine").textContent = mine ? "내가 할 것 " + mine + "개" : "";
      el("cards").innerHTML = (join(G.changed) || '<p class="sv-note">' + (first && first > t ? "이때는 막힌 것을 아직 글로 적지 않았어요. 첫 글은 " + when(first) + "에 적혔어요." : "이때 남아 있던 막힌 것이 없어요.") + "</p>") + (G.solved.length ? '<details data-k="solved"><summary>풀린 것 ' + G.solved.length + "개</summary>" + join(G.solved) + "</details>" : "") +
        (G.same.length ? '<details data-k="same"><summary>그대로인 글 ' + G.same.length + "개</summary>" + join(G.same) + "</details>" : "") + '<p class="sv-note">글이 바뀌어도 완료 체크와 결정은 저절로 바뀌지 않아요.</p>';
      qa(".sv-side details").forEach(function (d) { d.open = open.indexOf(d.getAttribute("data-k")) >= 0; });
      /* 기다리던 시각이 되는 순간에만 한 번 다시 그린다 — 주기적으로 돌지 않는다 */
      clearTimeout(dueTimer);
      var next = D.cards.map(function (c) { return (c.v[c.v.length - 1] || {}).u; }).filter(function (u) { return u && u > now; }).sort()[0];
      if (next) dueTimer = setTimeout(cards, Math.min(6 * 3600e3, Math.max(1000, +new Date(next.replace(" ", "T") + ":01+09:00") - Date.now())));
    }
    function openStop(id) {
      stop(); var s = D.stations.filter(function (x) { return x.id === id; })[0], t = T(), dl = q(".sv-dlg");
      dl.innerHTML = '<header class="sv-head"><div><h3 id="' + uid + '-dt">' + esc(s.n) + '</h3><p class="sv-sub">' + esc(s.d) + '</p></div><button type="button" class="sv-btn" data-sv="close">닫기</button></header><ul>' + tilesOf(id).map(function (x) {
        var on = live(x, t), h = opt.href && opt.href(x.c);
        return '<li><i class="sv-sw ' + (on ? (x.k === "참" ? "f" : "h") : "e") + '"></i><div><span class="sv-meta">' + esc(nameOf(x.c)) + " · " + (on ? (x.k === "참" ? when(x.at) + " 확인" : "확인했지만 남은 것 있음") : "아직") + "</span><p>" + esc(x.t) + "</p>" + (h ? '<a href="' + esc(h) + '">' + esc(x.c + " " + (opt.go || "열기")) + " →</a>" : "") + "</div></li>"; }).join("") + "</ul>";
      dl.showModal(); dl.scrollTop = 0;
    }
    function label() {
      var sc = q(".sv-scene"), was = sc.getBoundingClientRect().top, off = root.classList.contains("playing") && !timer;
      root.classList.toggle("playing", !!timer);
      if (off) window.scrollBy({ top: sc.getBoundingClientRect().top - was, behavior: "instant" });   /* 큰 그림이 돌아와도 읽던 글은 제자리 */
      el("play").textContent = timer ? "멈춤" : cur === S.length - 1 ? "처음부터" : "재생"; }
    function stop() { clearTimeout(timer); timer = null; label(); }
    function go(i, quiet) {
      cur = Math.max(0, Math.min(S.length - 1, i)); due = -1; evOpen = false;
      var r = el("range"); r.value = cur; r.setAttribute("aria-valuetext", when(S[cur].at) + " " + S[cur].t);
      el("rn").textContent = when(S[cur].at); el("prev").disabled = cur === 0; el("next").disabled = cur === S.length - 1;
      paint(); scene(!quiet); cards(); label();
      qa(".sv-all button").forEach(function (b, k) { b.setAttribute("aria-current", k === cur); });
    }
    function tick() { timer = setTimeout(function () { if (!root.offsetParent || cur >= S.length - 1) { stop(); return; } go(cur + 1); tick(); }, pace()); label(); }   /* 마지막 장면도 읽을 만큼 두고 멈춘다 */
    function pace() { var s = S[cur]; return Math.max(STEP, Math.min(20000, (s.t + s.w + s.d + s.l + s.n).length * 75)); }   /* 긴 장면은 읽을 만큼 더 머문다 */
    function toTop() { q(".sv-stage").scrollIntoView({ block: "start", behavior: still.matches || window.matchMedia("(max-width: 760px)").matches ? "instant" : "smooth" }); }

    root.addEventListener("click", function (e) {
      if (!D) return;
      var b = e.target.closest("[data-sv],[data-svdue],[data-stop],[data-scene]"), k = b && b.getAttribute("data-sv");
      if (k === "prev" || k === "next") { stop(); go(cur + (k === "next" ? 1 : -1)); if (b.disabled) el("play").focus({ preventScroll: true }); }
      else if (k === "play") { if (timer) stop(); else { if (cur === S.length - 1) go(0); tick(); toTop(); } }
      else if (k === "close" || e.target === q(".sv-dlg") || (e.target.closest(".sv-dlg a"))) q(".sv-dlg").close();
      else if (b && b.hasAttribute("data-svdue")) { var i = +b.getAttribute("data-svdue"); due = due === i ? -1 : i; cards(); var f = q('[data-svdue="' + i + '"]'); if (f) f.focus({ preventScroll: true }); }
      else if (b && b.hasAttribute("data-stop")) openStop(b.getAttribute("data-stop"));
      else if (b && b.hasAttribute("data-scene")) { stop(); go(+b.getAttribute("data-scene")); toTop(); }
      else if (e.target.closest(".sv-scene") && !e.target.closest("a,.sv-ev") && !String(window.getSelection())) { stop(); evOpen = !evOpen; scene(false); el("ev").focus({ preventScroll: true }); }
    });
    el("range").addEventListener("input", function () { stop(); go(+this.value); });
    if (window.ResizeObserver) new ResizeObserver(drawRoad).observe(q(".sv-stage")); else window.addEventListener("resize", drawRoad);
    document.addEventListener("visibilitychange", function () { if (document.hidden) { if (timer) stop(); } else if (D) cards(); });

    function set(d) {
      if (!d || !Array.isArray(d.scenes) || !d.scenes.length || !Array.isArray(d.tiles) || !Array.isArray(d.stations)) return false;
      var s = JSON.stringify(d); if (s === sig) return true;
      var first = !D, atEnd = first || cur === S.length - 1, was = !first && S[cur]; sig = s; D = d; S = d.scenes; D.cards = d.cards || []; D.courses = d.courses || {};
      el("range").max = S.length - 1; el("r0").textContent = when(S[0].at).split(" ")[0]; el("r1").textContent = when(S[S.length - 1].at).split(" ")[0];
      el("asof").textContent = when(D.asof) + "까지의 기록으로 그렸어요";
      q(".sv-all").innerHTML = S.map(function (x, i) { return '<li><button type="button" data-scene="' + i + '"><span class="sv-meta">' + when(x.at) + " · " + esc(x.c) + "</span><b>" + esc(x.t) + '</b><span class="sv-note">' + esc([x.w, x.d, x.l, x.n].join(" ")) + "</span></button></li>"; }).join("");
      drawStops();
      var keep = was ? S.findIndex(function (x) { return x.at === was.at && x.t === was.t; }) : -1;
      go(atEnd || keep < 0 ? S.length - 1 : keep, true); drawRoad();
      return true;
    }
    return { set: set, stop: stop };
  }
  window.STORY = { mount: mount, art: function (key) {
    return '<svg viewBox="0 0 200 140" aria-hidden="true">' + (Object.prototype.hasOwnProperty.call(ART,key) ? ART[key] : ART.etc) + '</svg>';
  } };
})();
