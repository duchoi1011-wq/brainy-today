/* ── 🎬 레퍼런스 보기 — 찍기 전에 볼 영상과 자료를 한 화면에서 (2026-12-24 동욱 「내 채널에 최적화된 영상 레퍼런스를 직접 볼수 있는 앱 … 만들기 전에 보면 좋은 영상들을 너가 추천해주고 …
   근본적으로 채널에 필요한 레퍼런스 영상과 자료들을 추천해주고 대본이 정해지면 대본에 맞는 레퍼런스 영상과 자료들을 추천 … 자료는 어려운 자료가 아니라 묶어서 보여줘야」)
   주소: ?b=<브랜드>#watch (채널 기본) · #watch/m (채널 자료 한눈에) · #watch/s/<대본 열쇠> (대본별) · #watch/s/<열쇠>/m (대본 자료 한눈에)
         · #watch/d (📝 컨펌 전 대본 목록) · #watch/d/<열쇠> (전문 · 고치기 · 지우기 — content-drafts.js, 2026-12-24)
   대본 열쇠는 브랜드마다 따로(월요일 초안 W… 번호는 브랜드마다 같다) — 브랜드를 바꾸면 고른 대본 · 고치던 글 · 지우기 확인을 놓고 칸(#watch 보기)만 이어 간다.
   재료 — 코드에 목록 · 채널 이름을 두지 않는다. 다른 브랜드 · 새 대본도 그대로 돈다:
     브랜드.json channels(정본 = 기획 레퍼런스 카드 표 → 맥 content_app.py): take = 「가져올 것 · 관찰 0:10 무엇, 1:18 무엇」(편이 둘이면 「첫 편 … . 2025년 편 …」),
       example = 촬영법 문장 → 현장 질문(?로 끝나는 문장) → 기억할 점 + 영상 링크, direction = 영상 링크. kind · group = 묶음.
     brand concepts[].refs(name · url · what) = 촬영 콘셉트별 레퍼런스. 대본.json items = 제목 · 요약 · 촬영 · 할 일 · 대본 표(장면) · concept · why(근거 영상).
   고르는 법(recommend): 콘셉트의 레퍼런스인가 + 대본 근거에 이미 쓴 영상인가 + 대본 글과 겹치는 말(글자 두 개씩 · 드문 말일수록 무겁게).
     점수가 모자라면 「근거 약함」으로 보이고, 하나도 안 맞으면 「맞는 레퍼런스가 부족해요」를 쓴다 — 억지로 채우지 않는다.
   영상 · 자료 보기는 읽기만 한다 — ct.set · cmd 에 쓰지 않는다(원고 · 컨펌 · 예약 그대로). 쓰는 것은 📝 컨펌 전 대본의 「저장」 · 「지우기 확인」뿐(content-drafts.js). 영상은 youtube-nocookie 로 앱 안 재생(시점 고르기) + 원본 바로가기(예비 링크).
   썸네일은 i.ytimg.com — 유료 API 를 부르지 않는다. 재생 창(#wt-dock)은 #view 밖에 두어 자료가 새로 와 화면을 다시 그려도 영상이 끊기지 않는다. */
var WATCH = (function(){
  function str(v){ return v == null ? "" : String(v) }
  function ytId(u){ var m = str(u).match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/); return m ? m[1] : "" }
  var URL_RE = /https?:\/\/[^\s<>"'`)\]]+/g;
  function urls(t){ return (str(t).match(URL_RE) || []).map(function(u){ return u.replace(/[.,·]+$/, "") }) }
  function secs(s){ var p = str(s).split(":").map(Number); if(p.length < 2 || p.some(isNaN)) return -1; return p.reduce(function(a, b){ return a * 60 + b }, 0) }
  function clock(n){ n = Math.max(0, n | 0); var h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = n % 60; return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s }
  function plain(t){ return str(t).replace(/\*\*/g, "").replace(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, "$1").replace(/^\s*[-*]\s*(\[[ xX]\]\s*)?/, "").replace(/⭐/g, "").trim() }
  /* 문장 자르기 — . ? ! 뒤가 빈칸 · 끝일 때만. 따옴표 안 물음표(‘몇 마리나 돌아볼까요?’라고)는 뒤가 따옴표라 안 자른다 */
  function sentences(t){
    var out = [], b = "", s = str(t);
    for(var i = 0; i < s.length; i++){ var ch = s.charAt(i); b += ch; if(/[.?!]/.test(ch) && (i + 1 >= s.length || /\s/.test(s.charAt(i + 1)))){ out.push(b); b = "" } }
    out.push(b);
    return out.map(function(x){ return x.replace(/(^|\s)·(?=\s|$)/g, " ").replace(/\s+/g, " ").trim() }).filter(function(x){ return /[가-힣A-Za-z]/.test(x) });
  }
  var TM = "\\d{1,2}:\\d{2}(?::\\d{2})?";
  /* take → 가져올 것 한 줄 + 관찰 시각(편마다) + 시각 없는 메모 */
  function obsOf(take){
    var t = str(take), i = t.indexOf(" · 관찰 "), lesson = (i >= 0 ? t.slice(0, i) : t).trim(), raw = i >= 0 ? t.slice(i + 6).trim() : "";
    var eps = [], cur = null, notes = [];
    sentences(raw).forEach(function(sn){
      sn = sn.replace(/[.。]$/, "").trim();
      var lb = sn.match(new RegExp("^(\\S[^,]{0,14}?편)\\s+(?=" + TM + ")"));
      if(lb){ cur = { label: lb[1], marks: [] }; eps.push(cur); sn = sn.slice(lb[0].length) }
      if(!new RegExp(TM).test(sn)){ if(sn) notes.push(sn); return }
      sn.split(/,\s+/).forEach(function(pt){
        var mm = pt.match(new RegExp("^((?:" + TM + ")(?:\\s*·\\s*" + TM + ")*)\\s+(.+)$"));
        if(!mm){ if(pt.trim()) notes.push(pt.trim()); return }
        if(!cur){ cur = { label: "", marks: [] }; eps.push(cur) }
        mm[1].split(/\s*·\s*/).forEach(function(tm){ var n = secs(tm); if(n >= 0) cur.marks.push({ t: n, at: tm, what: mm[2].trim() }) });
      });
    });
    return { lesson: lesson, eps: eps, notes: notes };
  }
  /* example → 촬영할 것(질문 앞) · 현장 질문(?) · 기억할 점(질문 뒤). 링크는 빼고 */
  function howOf(ex){
    var ss = sentences(str(ex).replace(URL_RE, " ")), q = [];
    ss.forEach(function(s, i){ if(/\?$/.test(s)) q.push(i) });
    if(!q.length) return { shoot: ss, ask: [], mind: [] };
    return { shoot: ss.slice(0, q[0]), ask: q.map(function(i){ return ss[i] }), mind: ss.filter(function(s, i){ return i > q[0] && !/\?$/.test(s) }) };
  }
  function norm(s){ return str(s).toLowerCase().replace(/[\s·・()\[\]「」'"‘’“”_\-.]/g, "") }
  /* 브랜드 channels → 레퍼런스 목록 (영상 · 관찰 · 촬영법 · 콘셉트) */
  function chans(b){
    var cs = (b && b.channels) || [], concepts = (b && b.concepts) || [];
    return cs.map(function(c, i){
      var o = obsOf(c.take), how = howOf(c.example), seen = {}, ids = [];
      [c.direction, c.example, c.url, c.more].forEach(function(f){ urls(f).forEach(function(u){ var id = ytId(u); if(id && !seen[id]){ seen[id] = 1; ids.push(id) } }) });
      var eps = o.eps, notes = o.notes.slice();
      if(eps.length > ids.length && ids.length) eps.slice(ids.length).forEach(function(e){ notes.push((e.label || "다른 편") + " 시각은 영상 링크가 없어 못 열어요") });
      var videos = ids.map(function(id, j){ var ep = eps.length > 1 ? eps[j] : (j === 0 ? eps[0] : null);
        return { id: id, label: (ep && ep.label) || (ids.length > 1 ? (j + 1) + "번째 영상" : ""), marks: ep ? ep.marks : [] } });
      var inC = [];
      concepts.forEach(function(k){ (k.refs || []).forEach(function(r){
        if((r.name && norm(r.name) === norm(c.name)) || (ytId(r.url) && seen[ytId(r.url)])) inC.push({ title: str(k.title), on: k.on !== false, what: plain(str(r.what).replace(URL_RE, "")) }) }) });
      var grp = str(c.group), sales = /^판매/.test(grp) || c.from === "sales";
      return { i: i, name: str(c.name), url: /^https?:\/\//i.test(str(c.url)) ? str(c.url) : "", group: grp, kind: str(c.kind) || grp.split("·").pop().trim(), grade: str(c.grade),
        lesson: plain(o.lesson), notes: notes, shoot: how.shoot, ask: how.ask, mind: how.mind, videos: videos, sales: sales, concepts: inC,
        nObs: videos.reduce(function(a, v){ return a + v.marks.length }, 0), product: str(c.product), take: plain(c.take), example: plain(str(c.example).replace(URL_RE, "")) };
    });
  }
  /* ── 겹치는 말 재기 — 한글은 낱말 안 글자 두 개씩, 영어는 낱말. 여러 글에 흔한 말은 가볍게(idf) ── */
  var WSTOP = {}; "평소 녀석 이라고 것과 있으면 쓴다 가지 보이게 찍은 먹는 확인한 확인하는 필요한 직접 어디서 동안 마리 눈에 들어온 함께 여는 전에 뒤에 가지만 가지씩 고정한 문장으로 찾으면 모습으로 있나요 했다면 찍었다면 하루치만 들어오게 방해하게 동물의".split(" ").forEach(function(w){ WSTOP[w] = 1 });   /* 겹치는 말로 보이기엔 너무 흔한 말 — 점수에는 그대로 */
  var STOP = {}; "니다 습니다 한다 하는 하고 하면 해서 있나 있는 있다 없는 없이 에서 으로 에게 까지 부터 이다 이나 거나 면서 는다 는지 준다 보여 여준 않는 않고 한다 했다 같은 그대 그날 다른 우리 내가 제가 이런 그런 이번 하나 한번 처럼 보다 위해 대한 때문 정도 지금 이제 오늘 바로 먼저 다음 아래 위에 하지 해요 어요 아요 세요 나요 까요 네요 거예 이에 예요 이요 니까 고요".split(" ").forEach(function(w){ STOP[w] = 1 });
  function grams(t){ var g = {}; (str(t).toLowerCase().match(/[가-힣]{2,}|[a-z][a-z0-9]{2,}/g) || []).forEach(function(w){
      if(/[a-z]/.test(w)){ g[w] = (g[w] || 0) + 1; return }
      for(var i = 0; i + 2 <= w.length; i++){ var k = w.substr(i, 2); if(!STOP[k]) g[k] = (g[k] || 0) + 1 } }); return g }
  function idfOf(docs){ var df = {}, n = docs.length; docs.forEach(function(g){ for(var k in g) df[k] = (df[k] || 0) + 1 }); var o = {}; for(var k in df) o[k] = Math.log((n + 1) / (df[k] + 0.5)); return o }
  function vec(g, I){ var v = { w: {}, n: 0 }, s = 0; for(var k in g){ var x = (1 + Math.log(g[k])) * (I[k] == null ? Math.log(2) : I[k]); if(x > 0){ v.w[k] = x; s += x * x } } v.n = Math.sqrt(s) || 1; return v }
  function cos(a, b){ var s = 0; for(var k in a.w){ if(b.w[k]) s += a.w[k] * b.w[k] } return s / a.n / b.n }
  function sharedWords(a, b, text, n){   /* 겹친 글자 묶음을 레퍼런스 쪽 낱말로 되돌려 「겹치는 말」로 보인다 */
    var ks = Object.keys(a.w).filter(function(k){ return b.w[k] }).sort(function(x, y){ return b.w[y] * a.w[y] - b.w[x] * a.w[x] });
    var words = str(text).match(/[가-힣]{2,}|[A-Za-z][A-Za-z0-9]{2,}/g) || [], out = [];
    var top = ks.length ? b.w[ks[0]] * a.w[ks[0]] : 0;
    ks.forEach(function(k){ if(out.length >= (n || 3) || b.w[k] * a.w[k] < top * 0.35) return; var w = words.filter(function(x){ return x.toLowerCase().indexOf(k) >= 0 }).sort(function(x, y){ return x.length - y.length })[0];
      if(w && w.length <= 6 && !WSTOP[w] && out.indexOf(w) < 0 && !out.some(function(o){ return o.indexOf(w) >= 0 || w.indexOf(o) >= 0 })) out.push(w) });
    return out;
  }
  /* ── 대본 → 장면 (표 줄 → 「## 1. 제목」 → why.pages.mix → 요약 번호 줄) ── */
  function scenesOf(x){
    var rows = [], prev = null;
    str(x.script).split("\n").forEach(function(l){
      var t = l.trim(); if(!/^\|/.test(t)){ prev = null; return }
      var cells = t.replace(/^\||\|$/g, "").split("|").map(function(c){ return plain(c) });
      if(cells.every(function(c){ return /^:?-{2,}:?$/.test(c) || !c })){ if(prev) rows.pop(); prev = null; return }   /* 구분선 바로 위 줄은 머리 */
      if(cells.length < 2) return; prev = cells; rows.push(cells);
    });
    var sc = rows.map(function(c){ var time = new RegExp("^" + TM + "\\s*[–~-]\\s*" + TM + "$").test(c[0]);
      return { name: time ? c[0] + " · " + c[1] : c[0], text: c.join(" ") } });
    if(sc.length >= 2) return sc;
    var hs = [], curH = null;
    str(x.script).split("\n").forEach(function(l){ var m = l.match(/^#{2,4}\s*(?:\d+[.)]\s*)?(.+?)\s*$/);
      if(m){ curH = { name: plain(m[1].replace(/\s*·\s*약\s*\d+\s*초.*$/, "")), text: m[1] }; hs.push(curH); return }
      if(curH && curH.text.length < 400) curH.text += " " + l });
    if(hs.length >= 2) return hs;
    var mix = (x.why && x.why.pages && Array.isArray(x.why.pages.mix) ? x.why.pages.mix : []).filter(function(m){ return m && m.scene });
    if(mix.length >= 2) return mix.map(function(m){ return { name: plain(m.scene), text: [m.scene, m.writing, m.direction, m.shoot].map(str).join(" ") } });
    return str(x.summary).split("\n").map(function(l){ var m = l.match(/^\s*(?:-\s*)?\d+[.)]\s*(.+)$/); return m ? { name: plain(m[1].split(/\s[—:-]\s|:\s/)[0]), text: plain(m[1]) } : null }).filter(Boolean);
  }
  function scriptText(x){ return [x.title, x.title, x.concept, x.summary, x.shoot, x.script, x.todo].map(str).join("\n").replace(/https?:\/\/\S+/g, " ") }
  function whyVids(x){   /* 대본 근거(why)에 이미 쓴 영상 — 번호 → 그 근거 줄 */
    var w = x.why || {}, o = {};
    (Array.isArray(w.refs) ? w.refs : []).forEach(function(r){ var id = ytId(r && r.url); if(id && r.use !== "skip") o[id] = o[id] || { title: str(r.title), ch: str(r.ch), why: str(r.why), use: str(r.use) } });
    var p = w.pages || {};
    [].concat(Array.isArray(p.base) ? p.base : [], Array.isArray(p.topic) ? p.topic : []).forEach(function(r){ var id = ytId(r && r.url); if(id) o[id] = o[id] || { title: str(r.title), ch: "", why: str(r.direction || r.writing || ""), use: "page" } });
    return o;
  }
  /* ── 모형: 채널 · 대본 · 콘셉트를 한 번에 재 둔다 ── */
  function model(b, items){
    var cs = chans(b), vids = cs.filter(function(c){ return !c.sales && c.videos.length });
    var cText = function(c){ return [c.lesson, c.take, c.example, c.shoot.join(" "), c.ask.join(" "), c.mind.join(" "), c.concepts.map(function(k){ return k.what }).join(" ")].join(" ") };
    var docs = vids.map(function(c){ return grams(cText(c)) }), sdocs = (items || []).map(function(x){ return grams(scriptText(x)) });
    var I = idfOf(docs.concat(sdocs));
    vids.forEach(function(c, j){ c.vec = vec(docs[j], I); c.howVec = vec(grams([c.lesson, c.shoot.join(" "), c.ask.join(" ")].join(" ")), I); c.text = cText(c) });
    var concepts = ((b && b.concepts) || []).map(function(k){ return { title: str(k.title), on: k.on !== false, vec: vec(grams([k.title, k.dir, k.shoot, (k.refs || []).map(function(r){ return r.what }).join(" ")].join(" ")), I) } });
    return { cs: cs, vids: vids, I: I, concepts: concepts };
  }
  var T = { pass: 0.32, sim: 0.06, scene: 0.03, guess: 0.05 };   /* 맞음 기준 — 실제 7편 · 꾸민 시험 자료로 맞춤(2026-12-24) */
  function recommend(M, x){
    var sv = vec(grams(scriptText(x)), M.I), cName = str(x.concept).trim(), guess = false;
    var known = M.concepts.filter(function(k){ return k.title === cName })[0];
    var wv = whyVids(x);
    if(!known){ var best = M.concepts.map(function(k){   /* 콘셉트가 안 적힌 대본 — 글이 닮은 정도 + 대본 근거에 쓴 영상이 그 콘셉트 레퍼런스인 만큼 */
        var hit = M.vids.filter(function(c){ return c.concepts.some(function(q){ return q.title === k.title }) && c.videos.some(function(v){ return wv[v.id] }) }).length;
        return { k: k, s: cos(sv, k.vec) + 0.05 * hit } }).sort(function(a, b){ return b.s - a.s })[0];
      if(best && best.s >= T.guess){ known = best.k; guess = true } }
    var raw = scenesOf(x), scenes = raw.map(function(s){ return { name: s.name, vec: vec(grams(s.text), M.I) } });
    var list = M.vids.map(function(c){
      var inC = known && c.concepts.filter(function(k){ return k.title === known.title })[0], used = c.videos.filter(function(v){ return wv[v.id] })[0];
      var sim = cos(sv, c.vec), score = (inC ? (guess ? 0.15 : 0.45) : 0) + (used ? 0.5 : 0) + 2.2 * sim + (c.nObs ? 0.04 : 0);
      var words = sim > 0 ? sharedWords(sv, c.vec, c.text, 3) : [];
      var bestS = null; scenes.forEach(function(s, i){ var v = cos(s.vec, c.vec) * 0.5 + cos(s.vec, c.howVec); if(!bestS || v > bestS.s) bestS = { i: i, s: v, name: s.name } });
      var strong = (inC || used) && sim >= T.sim ? "충분" : used ? "근거" : inC && !guess ? "콘셉트만" : sim >= T.sim * 1.5 ? "내용" : "약함";
      return { c: c, score: score, sim: sim, inC: inC || null, used: used ? wv[used.id] : null, words: words, scene: bestS && bestS.s >= T.scene && strong !== "약함" ? bestS : null, level: strong };   /* 장면 짝은 「근거 약함」이 아닐 때만 */
    }).sort(function(a, b){ return b.score - a.score });
    var good = list.filter(function(r){ return r.score >= T.pass }).slice(0, 5);
    var weak = good.length ? [] : list.slice(0, 2).filter(function(r){ return r.score > 0.05 });
    weak.forEach(function(r){ r.level = "약함" });
    var own = Object.keys(wv).filter(function(id){ return !M.vids.some(function(c){ return c.videos.some(function(v){ return v.id === id }) }) && wv[id].use !== "page" }).slice(0, 3)
      .map(function(id){ var r = wv[id], ms = (r.why.match(new RegExp(TM, "g")) || []).map(function(tm){ return { t: secs(tm), at: tm, what: "근거에 적힌 장면" } }).filter(function(m){ return m.t >= 0 });
        return { id: id, title: r.title, ch: r.ch, why: r.why, use: r.use, marks: ms } });
    return { concept: known ? known.title : "", guess: guess, list: good.length ? good : weak, weak: !good.length, own: own, scenes: raw };
  }
  /* 채널 기본 추천 — 켜진 콘셉트마다 그 콘셉트의 레퍼런스(관찰 시각 많은 것 먼저), 콘셉트에 없는 레퍼런스는 따로 */
  function channelPlan(M){
    var used = {}, groups = [];
    M.concepts.filter(function(k){ return k.on }).forEach(function(k){   /* 두 콘셉트에 든 채널은 앞 묶음에 카드, 뒤 묶음엔 이름 칩(also)만 — 같은 카드 두 번 안 그림 */
      var all = M.vids.filter(function(c){ return c.concepts.some(function(x){ return x.title === k.title }) }).sort(function(a, b){ return b.nObs - a.nObs });
      var l = all.filter(function(c){ return !used[c.i] }), also = all.filter(function(c){ return used[c.i] });
      if(!all.length) return; l.forEach(function(c){ used[c.i] = 1 }); groups.push({ title: k.title, concept: true, list: l, also: also });
    });
    var rest = M.vids.filter(function(c){ return !used[c.i] }).sort(function(a, b){ return b.nObs - a.nObs });
    if(rest.length) groups.push({ title: groups.length ? "그 밖의 레퍼런스" : "레퍼런스 영상", concept: false, list: rest, also: [] });
    var first = []; groups.forEach(function(g){ var c = g.list.concat(g.also).filter(function(x){ return x.nObs && first.indexOf(x) < 0 })[0]; if(c) first.push(c) });
    return { groups: groups, first: first.slice(0, 3) };
  }
  return { ytId: ytId, secs: secs, clock: clock, sentences: sentences, obsOf: obsOf, howOf: howOf, chans: chans, scenesOf: scenesOf, model: model, recommend: recommend, channelPlan: channelPlan, T: T };
})();

/* ── 화면 ── */
(function(){ var h = ""; try{ h = (location.hash || "").slice(1) }catch(e){} watchParse(h) })();
function watchParse(h){   /* "watch/s/<열쇠>/m" · "watch/d/<열쇠>" → ui (바뀌었으면 true) */
  var p = str0(h).split("/"); if(decodeOk(p[0]) !== "watch") return false;
  var mode = p[1] === "s" ? "s" : p[1] === "d" ? "d" : "c", key = mode !== "c" ? decodeOk(p[2] || "") : "", view = mode === "d" ? (ui.wView || "v") : p[mode === "s" ? 3 : 1] === "m" ? "m" : "v";
  var ch = ui.wMode !== mode || (mode === "s" && ui.wKey !== key) || (mode === "d" && ui.wDKey !== key) || ui.wView !== view;
  ui.wMode = mode; if(mode === "s") ui.wKey = key; if(mode === "d") ui.wDKey = key; ui.wView = view;
  ui.wB = urlBrand() || (typeof cur === "string" ? cur : "");   /* 주소의 열쇠는 주소의 브랜드 것 */
  return ch;
}
function urlBrand(){ try{ return new URLSearchParams(location.search).get("b") || "" }catch(e){ return "" } }
function wtBrandSync(){   /* 브랜드를 바꾸면 그 전 브랜드의 대본 열쇠 · 고치던 글 · 지우기 확인 · 재생을 놓는다 (같은 W 번호가 다른 브랜드에도 있음) */
  if(ui.wB === cur) return;
  if(ui.wB){ ui.wKey = ""; ui.wDKey = ""; ui.wDel = null; ui.wPlay = null }
  ui.wB = cur;
}
function str0(v){ return v == null ? "" : String(v) }
function decodeOk(s){ try{ return decodeURIComponent(s) }catch(e){ return s } }
function watchHash(){ if(ui.wMode === "d") return "watch/d" + (ui.wDKey ? "/" + encodeURIComponent(ui.wDKey) : "");
  return "watch" + (ui.wMode === "s" && ui.wKey ? "/s/" + encodeURIComponent(ui.wKey) : "") + (ui.wView === "m" ? "/m" : "") }
function watchFromUrl(){ var h = ""; try{ h = (location.hash || "").slice(1) }catch(e){} return watchParse(h) }
function watchGo(o, push){   /* 화면 안에서 옮길 때 — 주소도 같이 (뒤로가 앞 보기로) */
  Object.keys(o).forEach(function(k){ ui[k] = o[k] }); ui.wB = cur;
  if(tab !== "watch"){ tab = "watch"; save("ct.tab", tab); ui.set = null }
  try{ history[push === false ? "replaceState" : "pushState"](null, "", location.pathname + location.search + "#" + watchHash()) }catch(e){}
  window.scrollTo(0, 0); render();
}
function wtScripts(){ var sc = part("script"); return ((sc && sc.items) || []).filter(function(x){ return !isGone("script", scKey(x)) }) }
function wtThumb(id, label, t, name, extra){
  return "<button class=\"wt-th\" data-act=\"watchplay\" data-id=\"" + esc(id) + "\" data-t=\"" + (t | 0) + "\" data-name=\"" + esc(name) + "\" aria-label=\"" + esc(name + (label ? " " + label : "") + " 앱에서 재생") + "\">" +
    "<img loading=\"lazy\" alt=\"\" src=\"https://i.ytimg.com/vi/" + esc(id) + "/mqdefault.jpg\"><span class=\"wt-pl\" aria-hidden=\"true\">▶</span>" + (label ? "<span class=\"wt-lb\">" + esc(label) + "</span>" : "") + (extra || "") + "</button>";
}
function wtMarks(id, marks, name){
  if(!marks.length) return "<p class=\"wt-none\">관찰 시각 없음 — 처음부터 보세요</p>";
  return "<div class=\"wt-ms\" role=\"list\">" + marks.map(function(m){ var on = ui.wPlay && ui.wPlay.id === id && ui.wPlay.t === m.t;
    return "<button role=\"listitem\" class=\"chip wt-m" + (on ? " on" : "") + "\" data-act=\"watchplay\" data-id=\"" + esc(id) + "\" data-t=\"" + m.t + "\" data-name=\"" + esc(name) + "\"" + (on ? " aria-pressed=\"true\"" : "") + "><b>" + esc(WATCH.clock(m.t)) + "</b> " + esc(m.what) + "</button>" }).join("") + "</div>";
}
function wtOrig(id, t){ return "<a class=\"wt-orig\" href=\"https://youtu.be/" + esc(id) + (t ? "?t=" + (t | 0) : "") + "\" target=\"_blank\" rel=\"noopener\">원본 ↗</a>" }
function wtVideos(c){
  if(!c.videos.length) return "<p class=\"wt-none\">영상 링크가 없어요" + (c.url ? " · <a href=\"" + esc(c.url) + "\" target=\"_blank\" rel=\"noopener\">채널 열기 ↗</a>" : "") + "</p>";
  return c.videos.map(function(v){ var t0 = v.marks.length ? v.marks[0].t : 0;
    return "<div class=\"wt-v\">" + wtThumb(v.id, v.label, t0, c.name) + "<div class=\"wt-vm\">" + wtMarks(v.id, v.marks, c.name) + wtOrig(v.id, t0) + "</div></div>" }).join("");
}
function wtList(label, arr){ return arr && arr.length ? "<div class=\"wt-row\"><dt>" + label + "</dt><dd>" + arr.map(function(s){ return "<p>" + esc(s) + "</p>" }).join("") + "</dd></div>" : "" }
function wtChanCard(c, extra){
  var tags = c.concepts.map(function(k){ return "<span class=\"tag i\">🧭 " + esc(k.title) + "</span>" }).join(" ") + (c.kind ? " <span class=\"tag\">" + esc(c.kind) + "</span>" : "");
  return "<section class=\"card wt-c\" id=\"wt-c" + c.i + "\"><div class=\"wt-h\"><h3>" + esc(c.name) + "</h3>" + (c.nObs ? "<span class=\"tag ok\">관찰 " + c.nObs + "곳</span>" : "<span class=\"tag wt-weak\">관찰 시각 없음</span>") + "</div>" +
    (tags ? "<p class=\"wt-tags\">" + tags + "</p>" : "") + (extra || "") +
    "<p class=\"wt-lesson\"><b>무엇을 볼까</b> " + esc(c.lesson || "—") + "</p>" + wtVideos(c) +
    "<dl class=\"wt-how\">" + wtList("📷 이렇게 찍기", c.shoot) + wtList("❓ 현장 질문", c.ask) + wtList("⚠ 기억할 점", c.mind.concat(c.notes)) + "</dl></section>";
}
function wtTop(sc){
  var items = wtScripts(), mode = ui.wMode === "d" ? "d" : ui.wMode === "s" && items.length ? "s" : "c", nd = dfCount();
  var h = "<section class=\"card wt-top\"><div class=\"card-h\"><h3>🎬 레퍼런스 보기</h3><span class=\"n\">찍기 전에 볼 영상과 자료</span></div>" +
    "<div class=\"seg wt-seg\" role=\"tablist\" aria-label=\"추천 기준\"><button role=\"tab\" class=\"" + (mode === "c" ? "on" : "") + "\" aria-selected=\"" + (mode === "c") + "\" data-act=\"watchmode\" data-v=\"c\">채널 기본 추천</button>" +
    "<button role=\"tab\" class=\"" + (mode === "s" ? "on" : "") + "\" aria-selected=\"" + (mode === "s") + "\" data-act=\"watchmode\" data-v=\"s\"" + (items.length ? "" : " disabled title=\"아직 대본이 없어요\"") + ">대본별 추천" + (items.length ? " · " + items.length : "") + "</button>" +
    "<button role=\"tab\" class=\"" + (mode === "d" ? "on" : "") + "\" aria-selected=\"" + (mode === "d") + "\" data-act=\"watchmode\" data-v=\"d\">📝 컨펌 전 대본 · " + nd + "</button></div>";
  if(mode === "s") h += "<label class=\"wt-pick\"><span>어느 대본?</span><select id=\"wt-sc\" aria-label=\"추천받을 대본\">" + items.map(function(x){ var k = scKey(x);
    return "<option value=\"" + esc(k) + "\"" + (k === sc ? " selected" : "") + ">" + esc((typeof recNo === "function" ? recNo(x.rec || "") : x.rec || "") + " · " + x.title) + "</option>" }).join("") + "</select></label>";
  if(mode !== "d") h += "<div class=\"seg wt-seg\" role=\"tablist\" aria-label=\"보기\"><button role=\"tab\" class=\"" + (ui.wView !== "m" ? "on" : "") + "\" aria-selected=\"" + (ui.wView !== "m") + "\" data-act=\"watchview\" data-v=\"v\">🎬 볼 영상</button>" +
    "<button role=\"tab\" class=\"" + (ui.wView === "m" ? "on" : "") + "\" aria-selected=\"" + (ui.wView === "m") + "\" data-act=\"watchview\" data-v=\"m\">📋 자료 한눈에</button></div>";
  return { html: h + "</section>", mode: mode };
}
function viewWatch(){
  wtBrandSync();
  var b = B(); if(!b) return "<p class=\"empty\">브랜드를 먼저 고르세요.</p>";
  if(ui.wMode === "d") return wtTop("").html + dfView();   /* 📝 컨펌 전 대본 — 레퍼런스 채널이 없어도 (content-drafts.js) */
  var items = wtScripts(), M = WATCH.model(b, items);
  var key = ui.wKey && items.some(function(x){ return scKey(x) === ui.wKey }) ? ui.wKey : (items[0] ? scKey(items[0]) : "");
  var lost = ui.wMode === "s" && ui.wKey && key !== ui.wKey;
  var top = wtTop(key), h = top.html;
  if(!M.cs.length) return h + "<section class=\"card\"><p class=\"lead\">이 브랜드는 아직 레퍼런스 채널이 없어요. 볼트의 기획 레퍼런스 카드 표에 채널을 넣으면 몇 초 안에 여기 떠요.</p>" +
    (dfCount() ? "<div class=\"acts\"><button class=\"btn sm primary df-go\" data-act=\"watchmode\" data-v=\"d\">📝 컨펌 전 대본 " + dfCount() + "편 보기 · 고치기</button></div>" : "") + "</section>";
  if(lost) h += "<p class=\"note\">그 대본을 이 브랜드에서 못 찾았어요 — 지웠거나 열쇠가 바뀌었어요. 첫 대본으로 보여 드려요.</p>";
  if(top.mode === "s"){ var x = items.filter(function(y){ return scKey(y) === key })[0]; return h + (ui.wView === "m" ? wtScriptMat(M, x) : wtScriptVids(M, x)) }
  return h + (ui.wView === "m" ? wtChanMat(M) : wtChanVids(M));
}
function wtChanVids(M){
  var P = WATCH.channelPlan(M), h = "";
  if(P.first.length) h += "<section class=\"card wt-first\"><div class=\"card-h\"><h3>먼저 볼 " + P.first.length + "편</h3><span class=\"n\">콘셉트마다 관찰 시각이 가장 많은 것</span></div><div class=\"wt-strip\">" +
    P.first.map(function(c){ var v = c.videos.filter(function(y){ return y.marks.length })[0] || c.videos[0];
      return "<div class=\"wt-fi\">" + wtThumb(v.id, "", v.marks.length ? v.marks[0].t : 0, c.name) + "<b>" + esc(c.name) + "</b><span>" + esc(c.lesson) + "</span><button class=\"btn sm\" data-act=\"watchjump\" data-i=\"" + c.i + "\">장면 · 촬영법 보기</button></div>" }).join("") + "</div></section>";
  P.groups.forEach(function(g){
    h += "<h4 class=\"wt-g\">" + (g.concept ? "🧭 " : "") + esc(g.title) + " <span class=\"num muted\">" + (g.list.length + g.also.length) + "</span></h4>";
    if(g.also.length) h += "<p class=\"wt-also\">위에서 본 곳도 이 콘셉트에 써요 · " + g.also.map(function(c){ return "<button class=\"chip wt-src\" data-act=\"watchjump\" data-i=\"" + c.i + "\">" + esc(c.name) + "</button>" }).join(" ") + "</p>";
    g.list.forEach(function(c){ var w = g.concept && c.concepts.filter(function(k){ return k.title === g.title })[0];
      h += wtChanCard(c, w && w.what ? "<p class=\"wt-why\"><b>왜 이 채널</b> " + esc(w.what) + "</p>" : "") });
  });
  var lack = M.vids.filter(function(c){ return !c.nObs }).length, sales = M.cs.filter(function(c){ return c.sales }).length, novid = M.cs.filter(function(c){ return !c.sales && !c.videos.length });
  h += "<p class=\"lead wt-foot\">레퍼런스 " + M.vids.length + "곳 중 관찰 시각이 적힌 곳 " + (M.vids.length - lack) + " · 시각 없는 곳 " + lack + (sales ? " · 판매 자료 " + sales + "개는 「📋 자료 한눈에」에" : "") + ". 시각은 근삿값이에요. 정본은 기획 레퍼런스 카드예요.</p>";
  if(novid.length) h += "<p class=\"note wt-novid\">영상 링크가 없는 곳 " + novid.length + " — " + novid.map(function(c){ return c.url ? "<a href=\"" + esc(c.url) + "\" target=\"_blank\" rel=\"noopener\">" + esc(c.name) + " ↗</a>" : esc(c.name) }).join(" · ") + ". 기획 레퍼런스 카드에 영상 주소를 넣으면 여기서 재생돼요.</p>";
  return h;
}
function wtReason(r){
  var a = [];
  if(r.used) a.push("이 대본을 만들 때 근거로 본 영상이에요");
  if(r.inC) a.push("「" + r.inC.title + "」 촬영 콘셉트의 레퍼런스예요" + (r.inC.what ? " — " + r.inC.what : ""));
  if(r.words.length) a.push("대본과 겹치는 말: " + r.words.join(" · "));
  if(!a.length) a.push("겹치는 말이 적어 분위기만 참고하세요");
  return a;
}
var WT_LEVEL = { "충분": ["ok", "근거 충분"], "근거": ["", "대본 근거에 쓴 영상"], "콘셉트만": ["", "콘셉트만 맞음"], "내용": ["", "내용이 겹침"], "약함": ["wt-weak", "근거 약함"] };
function wtScriptVids(M, x){
  if(!x) return "";
  var R = WATCH.recommend(M, x), h = "<section class=\"card wt-for\"><p class=\"lead\" style=\"margin:0\"><b>" + esc(x.title) + "</b><br>" +
    (R.concept ? "🧭 " + esc(R.concept) + (R.guess ? " <span class=\"tag wt-weak\">콘셉트가 안 적혀 내용으로 짐작</span>" : "") : "<span class=\"tag wt-weak\">맞는 촬영 콘셉트를 못 찾았어요</span>") +
    "</p><div class=\"acts\"><button class=\"btn sm\" data-act=\"scgo\" data-to=\"script\" data-key=\"" + esc(scKey(x)) + "\">📝 대본 보기</button>" +
    (dfLocked(x) ? "" : "<button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"d\" data-key=\"" + esc(scKey(x)) + "\">📄 전문 · 고치기</button>") + "</div></section>";
  if(R.weak) h += "<p class=\"note wt-lack\">이 대본에 꼭 맞는 레퍼런스가 부족해요" + (R.list.length ? " — 그나마 가까운 " + R.list.length + "곳을 「근거 약함」으로 보여 드려요" : "") + ". 기획 레퍼런스 카드에 이 주제의 채널을 더하면 다음부터 골라져요.</p>";
  R.list.forEach(function(r, i){
    var lv = WT_LEVEL[r.level] || WT_LEVEL["약함"];
    var extra = "<div class=\"wt-rec\"><p class=\"wt-rk\"><span class=\"num\">" + (i + 1) + "</span> <span class=\"tag " + lv[0] + "\">" + lv[1] + "</span></p>" +
      "<dl class=\"wt-how\"><div class=\"wt-row\"><dt>💡 추천 이유</dt><dd>" + wtReason(r).map(function(s){ return "<p>" + esc(s) + "</p>" }).join("") + "</dd></div>" +
      "<div class=\"wt-row wt-apply\"><dt>🎯 적용할 장면</dt><dd>" + (r.scene ? "<p><b>" + esc(r.scene.name) + "</b></p>" + (r.c.shoot[0] ? "<p>" + esc(r.c.shoot[0]) + "</p>" : "") : "<p class=\"wt-none\">어느 장면에 맞는지 근거가 부족해요 — 전체 분위기로 참고</p>") + "</dd></div></dl></div>";
    h += wtChanCard(r.c, extra);
  });
  if(R.own.length) h += "<h4 class=\"wt-g\">📎 이 대본이 출발한 영상 <span class=\"num muted\">" + R.own.length + "</span></h4>" + R.own.map(function(o){
    return "<section class=\"card wt-c\"><div class=\"wt-h\"><h3>" + esc(o.title || o.ch || "근거 영상") + "</h3><span class=\"tag\">" + (o.use === "pick" ? "고른 근거" : "비교한 영상") + "</span></div>" +
      (o.ch ? "<p class=\"wt-tags\"><span class=\"tag\">" + esc(o.ch) + "</span></p>" : "") + (o.why ? "<p class=\"wt-lesson\"><b>왜 봤나</b> " + esc(o.why) + "</p>" : "") +
      "<div class=\"wt-v\">" + wtThumb(o.id, "", o.marks.length ? o.marks[0].t : 0, o.title || o.ch) + "<div class=\"wt-vm\">" + wtMarks(o.id, o.marks, o.title || o.ch) + wtOrig(o.id, o.marks.length ? o.marks[0].t : 0) + "</div></div></section>" }).join("");
  return h;
}
/* ── 📋 자료 한눈에 — 긴 글 대신 주제 · 장면마다 「촬영할 것 · 확인할 것 · 출처」 ── */
function wtSrc(c){ return "<button class=\"chip wt-src\" data-act=\"watchjumpv\" data-i=\"" + c.i + "\">" + esc(c.name) + "</button>" }
function wtMatBox(title, sub, shoot, check, srcs){
  var li = function(arr){ return arr.map(function(s){ return "<li>" + (s.from ? "<span class=\"wt-from\">" + esc(s.from) + "</span> " : "") + esc(s.t) + "</li>" }).join("") };
  return "<section class=\"card wt-mat\"><div class=\"card-h\"><h3>" + esc(title) + "</h3>" + (sub ? "<span class=\"n\">" + esc(sub) + "</span>" : "") + "</div>" +
    (shoot.length ? "<h4>📷 촬영할 것</h4><ul>" + li(shoot) + "</ul>" : "") + (check.length ? "<h4>✅ 확인할 것</h4><ul>" + li(check) + "</ul>" : "") +
    (srcs.length ? "<h4>🔗 출처</h4><div class=\"wt-srcs\">" + srcs.join("") + "</div>" : "") + "</section>";
}
function wtChanMat(M){
  var groups = {}, order = [];
  M.cs.forEach(function(c){ var g = c.sales ? c.group : c.concepts[0] ? "🧭 " + c.concepts[0].title : (c.kind || c.group || "그 밖의 레퍼런스"); if(!groups[g]){ groups[g] = []; order.push(g) } groups[g].push(c) });
  var h = "<p class=\"lead wt-intro\">채널마다 긴 설명 대신, 주제별로 찍을 것 · 현장에서 확인할 것 · 출처만 모았어요. 출처를 누르면 그 영상이 떠요.</p>";
  order.forEach(function(g){ var l = groups[g], shoot = [], check = [];
    l.forEach(function(c){ var from = c.name;
      if(c.sales){ if(c.take) check.push({ t: c.take, from: from }); if(c.example) check.push({ t: c.example, from: from }); return }
      if(c.shoot[0]) shoot.push({ t: c.shoot[0], from: from });
      c.ask.forEach(function(q){ check.push({ t: q, from: from }) }); c.mind.slice(0, 1).forEach(function(m){ check.push({ t: m, from: from }) });
      if(!c.shoot.length && !c.ask.length && c.example) shoot.push({ t: c.example, from: from });
    });
    var srcs = l.map(function(c){ return c.videos.length ? wtSrc(c) : c.url ? "<a class=\"chip wt-src\" href=\"" + esc(c.url) + "\" target=\"_blank\" rel=\"noopener\">" + esc(c.name) + " ↗</a>" : "<span class=\"chip wt-src\">" + esc(c.name) + "</span>" });
    h += wtMatBox(g.replace(/^🧭 /, ""), l.length + "곳" + (/^🧭/.test(g) ? " · 촬영 콘셉트" : ""), shoot, check, srcs);
  });
  return h;
}
function wtScriptMat(M, x){
  if(!x) return "";
  var R = WATCH.recommend(M, x), sc = R.scenes, by = sc.map(function(){ return { shoot: [], check: [], src: [] } }), all = { shoot: [], check: [], src: [] };
  R.list.forEach(function(r){ var box = r.scene ? by[r.scene.i] : all, c = r.c;
    if(c.shoot[0]) box.shoot.push({ t: c.shoot[0], from: c.name }); c.ask.slice(0, 1).forEach(function(q){ box.check.push({ t: q, from: c.name }) }); c.mind.slice(0, 1).forEach(function(m){ box.check.push({ t: m, from: c.name }) });
    if(box.src.indexOf(c) < 0) box.src.push(c) });
  /* 대본의 촬영 · 할 일 체크 줄도 가장 가까운 장면으로 (없으면 「찍기 전 전체」) */
  var lines = function(t){ return str0(t).split("\n").filter(function(l){ return /^\s*-\s/.test(l) }).map(function(l){ return l.replace(/^\s*-\s*(\[[ xX]\]\s*)?/, "").replace(/\*\*/g, "").replace(/⭐/g, "").trim() }).filter(Boolean) };
  var place = function(t){ var best = -1, bs = 1; sc.forEach(function(n, i){ var s = wtOverlap(n.text, t); if(s > bs){ bs = s; best = i } }); return best };   /* 겹침 2조각 이상일 때만 그 장면 */
  lines(x.shoot).forEach(function(t){ var i = place(t); (i >= 0 ? by[i] : all).shoot.push({ t: t, from: "대본" }) });
  lines(x.todo).forEach(function(t){ var i = place(t); (i >= 0 ? by[i] : all).check.push({ t: t, from: "대본" }) });
  var h = "<p class=\"lead wt-intro\">「" + esc(x.title) + "」을 장면마다 묶었어요 — 대본에 적힌 체크 줄과 추천 레퍼런스의 촬영법 · 현장 질문이에요. 출처를 누르면 그 영상이 떠요.</p>";
  if(R.weak) h += "<p class=\"note wt-lack\">맞는 레퍼런스가 부족해서 대본의 체크 줄이 대부분이에요.</p>";
  if(all.shoot.length || all.check.length) h += wtMatBox("찍기 전 전체", "", all.shoot, all.check, all.src.map(wtSrc));
  sc.forEach(function(n, i){ var b0 = by[i]; if(!b0.shoot.length && !b0.check.length) return; h += wtMatBox(n.name, (i + 1) + "번째 장면", b0.shoot, b0.check, b0.src.map(wtSrc)) });
  if(!sc.length) h += "<p class=\"note\">대본에서 장면을 못 나눴어요 — 표나 「## 1. 장면」 꼴이 아니라서 전체로 묶었어요.</p>";
  return h;
}
function wtOverlap(a, b){   /* 장면 이름과 체크 줄 — 두 글자 낱말 조각이 몇 개 겹치나 (짧은 글이라 단순하게) */
  var g = function(t){ var o = {}; (str0(t).match(/[가-힣]{2,}/g) || []).forEach(function(w){ for(var i = 0; i + 2 <= w.length; i++) o[w.substr(i, 2)] = 1 }); return o };
  var A = g(a), B0 = g(b), n = 0; for(var k in A) if(B0[k]) n++; return n;
}
/* ── 재생 창 — #view 밖(body)에 하나. 같은 영상 · 같은 시점이면 iframe 을 그대로 둔다 ── */
function watchDock(){
  var d = document.getElementById("wt-dock"), p = tab === "watch" ? ui.wPlay : null;
  if(!p){ if(d) d.remove(); document.documentElement.classList.remove("wt-open"); return }
  if(!d){ d = document.createElement("div"); d.id = "wt-dock"; d.className = "wt-dock"; d.setAttribute("role", "region"); d.setAttribute("aria-label", "앱 안 영상 재생");
    d.innerHTML = "<div class=\"wt-dh\"></div><div class=\"wt-df\"></div><div class=\"wt-dc\"></div>"; document.body.appendChild(d) }
  var src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(p.id) + "?start=" + (p.t | 0) + "&autoplay=1&playsinline=1&rel=0";
  var f = d.querySelector(".wt-df");
  if(f.getAttribute("data-src") !== src){ f.setAttribute("data-src", src);
    f.innerHTML = "<iframe src=\"" + esc(src) + "\" title=\"" + esc(p.name + " 영상") + "\" allow=\"autoplay; encrypted-media; picture-in-picture; fullscreen\" allowfullscreen referrerpolicy=\"strict-origin-when-cross-origin\"></iframe>" }
  d.querySelector(".wt-dh").innerHTML = "<b>▶ " + esc(p.name) + "</b> <span class=\"num\">" + esc(WATCH.clock(p.t)) + "부터</span>" + wtOrig(p.id, p.t) +
    "<button class=\"btn sm wt-x\" data-act=\"watchclose\" aria-label=\"영상 닫기\">✕ 닫기</button>";
  d.querySelector(".wt-dc").innerHTML = (p.marks || []).length > 1 ? wtMarks(p.id, p.marks, p.name) : "<p class=\"wt-none\">안 뜨면 「원본 ↗」으로 유튜브에서 보세요</p>";
  document.documentElement.classList.add("wt-open");
  document.documentElement.style.setProperty("--wtd", d.offsetHeight + "px");
  document.documentElement.style.setProperty("--nbh", (d.offsetHeight + 12) + "px");   /* 알림 · 되돌리기가 재생 창 위로 */
}
function wtMarksOf(id){   /* 그 영상의 관찰 시각 — 재생 창 아래 칩 */
  var b = B(); if(!b) return [];
  var c = WATCH.chans(b).filter(function(c){ return c.videos.some(function(v){ return v.id === id }) })[0];
  if(c) return c.videos.filter(function(v){ return v.id === id })[0].marks;
  var items = wtScripts(), M = WATCH.model(b, items), x = items.filter(function(y){ return scKey(y) === ui.wKey })[0];
  var o = x ? WATCH.recommend(M, x).own.filter(function(v){ return v.id === id })[0] : null;
  return o ? o.marks : [];
}
function watchAfter(){
  dfReconcile();   /* 📝 직접 고친 것을 맥이 원본에 적었나 — 어느 칸에 있든 (content-drafts.js) */
  if(tab !== "watch"){ if(ui.wPlay) ui.wPlay = null; watchDock(); return }
  var want = "#" + watchHash(); if(location.hash !== want){ try{ history.replaceState(history.state, "", location.pathname + location.search + want) }catch(e){} }
  watchDock();
}
function watchAct(name, el){
  if(name.indexOf("watch") !== 0) return false;
  var d = el.dataset;
  if(name === "watchgo"){ watchGo(d.mode === "s" ? { wMode: "s", wKey: d.key || "", wView: "v", wPlay: null } : d.mode === "d" ? { wMode: "d", wDKey: d.key || "", wPlay: null, wDel: null } : { wMode: "c", wView: "v", wPlay: null }); return true }
  if(name === "watchmode"){ var it = wtScripts(), k0 = ui.wKey && it.some(function(x){ return scKey(x) === ui.wKey }) ? ui.wKey : (it[0] ? scKey(it[0]) : "");   /* 주소에 대본 열쇠까지 — 뒤로 · 공유가 같은 대본으로 */
    watchGo(d.v === "s" ? { wMode: "s", wKey: k0, wPlay: null } : d.v === "d" ? { wMode: "d", wDKey: "", wPlay: null, wDel: null } : { wMode: "c", wPlay: null }); return true }
  if(name === "watchview"){ watchGo({ wView: d.v === "m" ? "m" : "v", wMode: ui.wMode === "d" ? "c" : ui.wMode }); return true }
  if(name === "watchplay"){ var id = WATCH.ytId("https://youtu.be/" + d.id); if(!id){ toast("이 영상은 주소가 이상해서 못 열어요"); return true }
    ui.wPlay = { id: id, t: Math.max(0, +d.t || 0), name: d.name || "레퍼런스", marks: wtMarksOf(id) }; render(); return true }
  if(name === "watchclose"){ ui.wPlay = null; render(); return true }
  if(name === "watchjump" || name === "watchjumpv"){
    if(name === "watchjumpv" && ui.wView === "m"){ var b = B(), c = b && WATCH.chans(b)[+d.i], v = c && c.videos[0];
      if(v){ ui.wPlay = { id: v.id, t: v.marks.length ? v.marks[0].t : 0, name: c.name, marks: v.marks }; render(); return true } }
    var el2 = document.getElementById("wt-c" + d.i);
    if(el2){ el2.scrollIntoView({ behavior: "smooth", block: "start" }); el2.classList.add("scjump"); setTimeout(function(){ el2.classList.remove("scjump") }, 1600) }
    else toast("그 레퍼런스가 이 보기에 없어요");
    return true }
  return false;
}
document.addEventListener("change", function(e){ if(e.target && e.target.id === "wt-sc") watchGo({ wMode: "s", wKey: e.target.value, wPlay: null }) });
document.addEventListener("keydown", function(e){ if(e.key === "Escape" && ui.wPlay && tab === "watch" && !ui.set){ ui.wPlay = null; render() } });
