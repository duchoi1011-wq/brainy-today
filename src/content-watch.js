/* ── 🎬 레퍼런스 보기 — 찍기 전에 볼 영상과 자료를 한 화면에서 (2026-12-24 동욱 「내 채널에 최적화된 영상 레퍼런스를 직접 볼수 있는 앱 … 만들기 전에 보면 좋은 영상들을 너가 추천해주고 …
   근본적으로 채널에 필요한 레퍼런스 영상과 자료들을 추천해주고 대본이 정해지면 대본에 맞는 레퍼런스 영상과 자료들을 추천 … 자료는 어려운 자료가 아니라 묶어서 보여줘야」)
   주소: ?b=<브랜드>#watch (채널 기본) · #watch/m (채널 자료 한눈에) · #watch/s/<대본 열쇠> (대본별) · #watch/s/<열쇠>/m (대본 자료 한눈에)
         · #watch/d (📝 대본 · 컨펌 전) · #watch/ok (컨펌 후 · 읽기만) · #watch/d/<열쇠> · #watch/ok/<열쇠> (전문 — 대본 상태에 맞는 탭으로 저절로, content-drafts.js)
   대본 열쇠는 브랜드마다 따로(월요일 초안 W… 번호는 브랜드마다 같다) — 브랜드를 바꾸면 고른 대본 · 고른 영상 · 거르기 · 고치던 글 · 지우기 확인을 놓고 칸(#watch 보기)만 이어 간다. 재생은 이어 간다.
   (2026-12-24 동욱 「오류낫다 고쳐 . 영상이 안뜨잖아 … 스크롤로 주르륵 내리면서 보기보다 이런방향으로 선택하고 자세히 보기로 해」 · 「모든 채널에 레퍼런스 대본의 레퍼런스 영상 다 집어넣도록해」
    · 「레퍼런승영상은 컨셉별로 분류해주고 컨셉외로도 추천해줘서 내 시야를 넓혀줘」 · 「영상은 섬네일 바로 보기 -중간 크기- 전면화면으로 유튜브처럼 … 다른 거 진행하더라도 그영상은 안꺼지게」 · 「유튜브 프리미엄 연결해서 광고 없이」)
   영상 후보(vidList) — 코드에 목록 · 채널 이름을 두지 않는다. 다른 브랜드 · 새 대본도 그대로 돈다. 번호(id)로 한 번씩, 개수 상한 없음(목록은 쪽으로 나눔):
     ① 브랜드.json channels 의 영상 링크(take 「· 관찰 0:10 무엇」 = 시각 칩) ② 촬영 콘셉트 concepts[].refs 의 영상 링크
     ③ 이 브랜드 대본 전부의 실제 영상 링크 — why.refs(use pick = 고른 근거 · alt = 비교 · skip = 뺀 것) · why.pages.base/topic(참고 페이지) · 그 밖 why(댓글 반응 · 고른 이유) · 본문(적힘).
        유튜브가 아닌 근거 링크(다시보기 · 자료 등)는 「바깥 링크」로 — 앱 안 재생은 못 하고 새 창으로 연다.
     이벤트랩처럼 channels 가 사이트 · 채널 주소뿐이어도 대본 근거 영상이 뜬다(그 전엔 ①만 봐서 「볼 영상 0」).
   분류: 콘셉트(브랜드 콘셉트 · 대본 concept, 없으면 「기타」) × 종류(추천 = 채널 레퍼런스 · 고른 근거 / 비교 / 뺀 것 / 적힘). 「🔭 시야 넓히기」 = 지금 콘셉트 밖의 실제 영상(뺀 것 · 바깥 링크 제외).
   고르는 법(recommend, 대본별): 콘셉트의 레퍼런스인가 + 대본 근거에 쓴 영상인가 + 대본 글과 겹치는 말(글자 두 개씩 · 드문 말일수록 무겁게). 모자라면 「근거 약함」 — 억지로 채우지 않는다.
   화면: 고른 한 편 자세히(재생 · 시각 · 자료 · 쓴 대본) + 짧은 고르기 목록(쪽 넘김). 영상 · 자료 보기는 읽기만 — ct.set · cmd 에 쓰지 않는다. 「YouTube 로그인 사용」은 이 기기(localStorage ct.ytLogin)만 — 👤 내 계정 칸(재생기 바로 아래 · 크게 창 아래, 2026-12-25)에서 켜기 · 끄기 · 공식 로그인 · 계정 전환 · 로그아웃 방법 · 원본에서 보기.
   재생기(#wt-dock) 하나 — #view 밖(body)이라 다시 그려도 · 칸을 옮겨도 iframe 이 그대로(보던 시점 그대로). 크기: 그 자리(고른 영상 썸네일 자리) · 크게 · 전체 화면 · 작게(구석 고정창 — 끌어 옮기기 · 키우기 · 닫기).
     그 자리를 스크롤로 벗어나거나 다른 칸으로 가면 작은 창으로 내려간다. 닫을 때만 멈춘다. Brainy 대화창(#bc)과 겹치지 않게 비켜 선다. 앱 밖(다른 앱 위)은 브라우저가 주는 화면 속 화면(PiP)을 안내만 한다 — iframe 을 옮기면 재생이 처음부터라 옮기지 않는다(문서 PiP 안 씀).
   썸네일은 i.ytimg.com — 유료 API 를 부르지 않는다. */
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
    var crefs = [];   /* 촬영 콘셉트 레퍼런스 중 영상 링크가 있는 것 */
    ((b && b.concepts) || []).forEach(function(k){ (k.refs || []).forEach(function(r){ var id = ytId(r && r.url);
      if(id && !crefs.some(function(q){ return q.id === id && q.concept === str(k.title) })) crefs.push({ id: id, url: str(r.url), name: plain(str(r.name)) || "콘셉트 레퍼런스", what: plain(str(r.what).replace(URL_RE, "")), concept: str(k.title) }) }) });
    return { bid: str(b && b.id), cs: cs, vids: vids, I: I, concepts: concepts, crefs: crefs };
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
    var good = list.filter(function(r){ return r.score >= T.pass });   /* 개수 상한 없음 — 기준을 넘은 것 전부 (2026-12-24) */
    var weak = good.length ? [] : list.slice(0, 2).filter(function(r){ return r.score > 0.05 });
    weak.forEach(function(r){ r.level = "약함" });
    return { concept: known ? known.title : cName, guess: guess, list: good.length ? good : weak, weak: !good.length, scenes: raw };
  }
  /* ── 영상 후보 — 대본 하나의 링크마다 쓰임 (rec 고른 근거 · 참고 페이지 / alt 비교 / skip 뺀 것 / note 그 밖에 적힘) ── */
  var USE = { pick: "rec", alt: "alt", skip: "skip" };
  var SR = { rec: 0, alt: 1, skip: 2, note: 3 };   /* 한 대본 안 — 정해진 쓰임이 「적힘」보다 앞 */
  var AR = { rec: 0, note: 1, alt: 2, skip: 3 };   /* 여러 대본을 합칠 때 — 한 대본이라도 고른 근거면 추천 */
  function urlT(u){ var m = str(u).match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?(?=[&#]|$)/); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0 }
  function timesIn(t, what){ return (str(t).match(new RegExp(TM, "g")) || []).map(function(tm){ return { t: secs(tm), at: tm, what: what } }).filter(function(m){ return m.t >= 0 }) }
  function addMarks(arr, ms){ (ms || []).forEach(function(m){ if(m && m.t >= 0 && !arr.some(function(a){ return a.t === m.t })) arr.push(m) }); arr.sort(function(a, b){ return a.t - b.t }); return arr }
  function idsIn(v, out){
    if(typeof v === "string") urls(v).forEach(function(u){ var id = ytId(u); if(id && out.indexOf(id) < 0) out.push(id) });
    else if(Array.isArray(v)) v.forEach(function(y){ idsIn(y, out) });
    else if(v && typeof v === "object") Object.keys(v).forEach(function(k){ idsIn(v[k], out) });
    return out;
  }
  function keyOf(x){ return x.rec || x.title }   /* = 화면 scKey */
  function scriptUses(x){
    var o = {}, order = [], w = (x && x.why) || {}, p = w.pages || {};
    function put(id, role, info){
      var e = o[id];
      if(!e){ e = o[id] = { id: id, url: info.url || (id.indexOf("u:") === 0 ? id.slice(2) : "https://youtu.be/" + id), role: role, title: "", ch: "", why: "", src: "", where: [], marks: [] }; order.push(id) }
      else if(SR[role] < SR[e.role]) e.role = role;
      if(!e.title && info.title) e.title = info.title; if(!e.ch && info.ch) e.ch = info.ch; if(!e.src && info.src) e.src = info.src;
      if(info.why && e.why.indexOf(info.why) < 0) e.why = e.why ? e.why + " / " + info.why : info.why;
      if(info.where && e.where.indexOf(info.where) < 0) e.where.push(info.where);
      addMarks(e.marks, timesIn(info.why, "근거에 적힌 장면")); var t = urlT(info.url); if(t) addMarks(e.marks, [{ t: t, at: clock(t), what: "링크 시작 시각" }]);
    }
    function link(r, role, info){ var u = str(r && r.url).trim(), id = ytId(u); info.url = u;
      if(id) put(id, role, info); else if(/^https?:\/\/[^\s]+$/i.test(u)) put("u:" + u, role, info) }   /* 유튜브가 아닌 근거 링크 — 바깥 링크 */
    (Array.isArray(w.refs) ? w.refs : []).forEach(function(r){ if(r && typeof r === "object") link(r, USE[r.use] || "rec", { title: plain(r.title), ch: str(r.ch), why: str(r.why || r.note), src: str(r.src), where: r.use === "alt" ? "비교한 영상" : r.use === "skip" ? "뺀 영상" : "고른 근거" }) });
    [["base", "내 촬영방식 참고"], ["topic", "주제 참고"]].forEach(function(k){ (Array.isArray(p[k[0]]) ? p[k[0]] : []).forEach(function(r){ if(r && typeof r === "object") link(r, "rec", { title: plain(r.title), why: str(r.writing || r.direction), src: str(r.source), where: k[1] }) }) });
    var wr = Object.assign({}, w); delete wr.refs; if(wr.pages && typeof wr.pages === "object"){ wr.pages = Object.assign({}, wr.pages); delete wr.pages.base; delete wr.pages.topic }
    idsIn([wr.flow && wr.flow.comments, wr.pick], []).forEach(function(id){ put(id, "note", { where: "댓글 반응을 본 영상" }) });
    idsIn(wr, []).forEach(function(id){ put(id, "note", { where: "근거 메모에 적힘" }) });
    var body = Object.assign({}, x); delete body.why; delete body.edits; delete body.editRes;
    idsIn(body, []).forEach(function(id){ put(id, "note", { where: "대본 본문에 적힘" }) });
    return order.map(function(id){ return o[id] });
  }
  function isLink(e){ return str(e && e.id).indexOf("u:") === 0 }
  function cat(e){ return e.role === "chan" || e.role === "rec" ? "rec" : e.role }
  /* 영상 목록 — key 없으면 채널 기본(브랜드 전부), 있으면 그 대본(자기 링크 전부 + 추천 채널 레퍼런스 + 그 콘셉트 레퍼런스) */
  function vidList(M, items, key){
    var out = [], by = {};
    function add(e){ by[e.id] = e; out.push(e); return e }
    function push(a, v){ v = str(v).trim(); if(v && a.indexOf(v) < 0) a.push(v) }
    function chanOf(id){ return M.vids.filter(function(c){ return c.videos.some(function(v){ return v.id === id }) })[0] || null }
    function fromChan(c, v, role){ return { id: v.id, url: "https://youtu.be/" + v.id, role: role, title: c.name + (v.label ? " · " + v.label : ""), ch: c.kind || "", chan: c, marks: v.marks.slice(), uses: [], concepts: c.concepts.map(function(k){ return k.title }) } }
    var its = (items || []).filter(function(x){ return x && (typeof x.brand !== "string" || !x.brand || !M.bid || x.brand === M.bid) });   /* 다른 브랜드 대본은 섞지 않는다 */
    if(key == null){
      M.vids.slice().sort(function(a, b){ return b.nObs - a.nObs }).forEach(function(c){ c.videos.forEach(function(v){ if(!by[v.id]) add(fromChan(c, v, "chan")) }) });
      M.crefs.forEach(function(r){ var e = by[r.id] || add({ id: r.id, url: r.url, role: "chan", title: r.name, ch: "", chan: null, marks: [], uses: [], concepts: [] }); if(!e.cref) e.cref = r; push(e.concepts, r.concept) });
      its.forEach(function(x){ scriptUses(x).forEach(function(u){
        var e = by[u.id];
        if(!e) e = add({ id: u.id, url: u.url, role: u.role, title: u.title, ch: u.ch, chan: null, marks: [], uses: [], concepts: [] });
        else if(e.role !== "chan" && AR[u.role] < AR[e.role]) e.role = u.role;
        if(!e.title && u.title) e.title = u.title; if(!e.ch && u.ch) e.ch = u.ch;
        e.uses.push({ key: keyOf(x), stitle: str(x.title), concept: str(x.concept).trim(), role: u.role, why: u.why, src: u.src, where: u.where.join(" · ") });
        if(u.role !== "skip") push(e.concepts, x.concept);
        addMarks(e.marks, u.marks) }) });
    } else {
      var x = its.filter(function(y){ return keyOf(y) === key })[0]; if(!x) return out;
      var R = recommend(M, x); out.R = R;
      scriptUses(x).forEach(function(u){ var c = chanOf(u.id), cv = c && c.videos.filter(function(v){ return v.id === u.id })[0];
        var e = add({ id: u.id, url: u.url, role: u.role, title: u.title || (c ? c.name : ""), ch: u.ch, chan: c, marks: addMarks(cv ? cv.marks.slice() : [], u.marks), concepts: c ? c.concepts.map(function(k){ return k.title }) : [],
          uses: [{ key: keyOf(x), stitle: str(x.title), concept: str(x.concept).trim(), role: u.role, why: u.why, src: u.src, where: u.where.join(" · ") }] });
        if(u.role !== "skip") push(e.concepts, x.concept) });
      R.list.forEach(function(r){ r.c.videos.forEach(function(v){ var e = by[v.id] || add(fromChan(r.c, v, "chan")); e.rec = r }) });
      M.crefs.filter(function(r){ return r.concept === R.concept }).forEach(function(r){ var e = by[r.id] || add({ id: r.id, url: r.url, role: "chan", title: r.name, ch: "", chan: null, marks: [], uses: [], concepts: [] }); if(!e.cref) e.cref = r; push(e.concepts, r.concept) });
    }
    var RK = key == null ? { chan: 0, rec: 1, note: 2, alt: 3, skip: 4 } : { rec: 0, chan: 1, note: 2, alt: 3, skip: 4 };
    var sorted = out.map(function(e, i){ return [e, i] }).sort(function(a, b){ return (RK[a[0].role] - RK[b[0].role]) || (a[1] - b[1]) }).map(function(a){ return a[0] });
    sorted.R = out.R; return sorted;
  }
  /* 🔭 시야 넓히기 — 지금 콘셉트(focus) 밖의 실제 영상. 한 번이라도 뺀(skip) 영상 · 바깥 링크 · 이미 보이는 것(have)은 빼고. 콘셉트를 모르면 가를 수 없어 빈 목록 */
  function wide(M, items, focus, have){
    var F = {}; (focus || []).forEach(function(f){ if(f) F[f] = 1 }); if(!Object.keys(F).length) return [];
    var RK = { chan: 0, rec: 0, note: 1, alt: 2 };
    return vidList(M, items, null).filter(function(e){ return !isLink(e) && e.role !== "skip" && !(have || {})[e.id] && !e.uses.some(function(u){ return u.role === "skip" }) && !e.concepts.some(function(k){ return F[k] }) })
      .map(function(e, i){ return [e, i] }).sort(function(a, b){ return ((a[0].concepts.length ? 0 : 1) - (b[0].concepts.length ? 0 : 1)) || (RK[a[0].role] - RK[b[0].role]) || (a[1] - b[1]) })
      .map(function(a){ var e = a[0]; e.wide = wideWhy(e); return e });
  }
  function wideWhy(e){   /* 왜 볼까 · 어떻게 쓸까 — 자료에 적힌 말로만 */
    var from = e.concepts[0] ? "「" + e.concepts[0] + "」 콘셉트" : (e.chan && e.chan.kind) ? "「" + e.chan.kind + "」" : "콘셉트 밖";
    if(e.chan) return { why: from + " 레퍼런스 — " + (e.chan.lesson || e.chan.take || "관찰 메모 없음"), how: e.chan.shoot[0] || e.chan.ask[0] || "" };
    if(e.cref) return { why: from + " 레퍼런스 — " + (e.cref.what || e.cref.name), how: "" };
    var u = e.uses.filter(function(y){ return y.role !== "skip" })[0];
    if(u) return { why: "「" + u.stitle + "」(" + (u.concept || "콘셉트 없음") + ")에서 " + ({ rec: "고른 근거", alt: "비교한 영상", note: "적힌 영상" }[u.role] || "쓴 영상") + (u.why ? " — " + u.why : ""), how: u.where || "" };
    return { why: from + " 영상", how: "" };
  }
  return { ytId: ytId, secs: secs, clock: clock, sentences: sentences, obsOf: obsOf, howOf: howOf, chans: chans, scenesOf: scenesOf, model: model, recommend: recommend,
    scriptUses: scriptUses, vidList: vidList, wide: wide, cat: cat, isLink: isLink, urlT: urlT, T: T };
})();

/* ── 화면 ── */
(function(){ var h = ""; try{ h = (location.hash || "").slice(1) }catch(e){} watchParse(h) })();
function watchParse(h){   /* "watch/s/<열쇠>/m" · "watch/d/<열쇠>" · "watch/ok/<열쇠>" → ui (바뀌었으면 true) */
  var p = str0(h).split("/"); if(decodeOk(p[0]) !== "watch") return false;
  var mode = p[1] === "s" ? "s" : p[1] === "d" || p[1] === "ok" ? "d" : "c", dt = p[1] === "ok" ? "post" : "pre";
  var key = mode !== "c" ? decodeOk(p[2] || "") : "", view = mode === "d" ? (ui.wView || "v") : p[mode === "s" ? 3 : 1] === "m" ? "m" : "v";
  var ch = ui.wMode !== mode || (mode === "s" && ui.wKey !== key) || (mode === "d" && (ui.wDKey !== key || ui.wDT !== dt)) || ui.wView !== view;
  if(ch && (ui.wMode !== mode || (mode === "s" && ui.wKey !== key))){ ui.wSel = ""; ui.wPg = 0; ui.wWPg = 0 }
  ui.wMode = mode; if(mode === "s") ui.wKey = key; if(mode === "d"){ ui.wDKey = key; ui.wDT = dt } ui.wView = view;
  ui.wB = urlBrand() || (typeof cur === "string" ? cur : "");   /* 주소의 열쇠는 주소의 브랜드 것 */
  return ch;
}
function urlBrand(){ try{ return new URLSearchParams(location.search).get("b") || "" }catch(e){ return "" } }
function wtBrandSync(){   /* 브랜드를 바꾸면 그 전 브랜드의 대본 열쇠 · 고른 영상 · 거르기 · 고치던 글 · 지우기 확인을 놓는다 (같은 W 번호가 다른 브랜드에도 있음). 재생은 이어 간다 */
  if(ui.wB === cur) return;
  if(ui.wB){ ui.wKey = ""; ui.wDKey = ""; ui.wDel = null; ui.wSel = ""; ui.wPg = 0; ui.wWPg = 0; ui.wF = ""; ui.wC = "" }
  ui.wB = cur;
}
function str0(v){ return v == null ? "" : String(v) }
function decodeOk(s){ try{ return decodeURIComponent(s) }catch(e){ return s } }
function watchHash(){ if(ui.wMode === "d") return (ui.wDT === "post" ? "watch/ok" : "watch/d") + (ui.wDKey ? "/" + encodeURIComponent(ui.wDKey) : "");
  return "watch" + (ui.wMode === "s" && ui.wKey ? "/s/" + encodeURIComponent(ui.wKey) : "") + (ui.wView === "m" ? "/m" : "") }
function watchFromUrl(){ var h = ""; try{ h = (location.hash || "").slice(1) }catch(e){} return watchParse(h) }
function watchGo(o, push){   /* 화면 안에서 옮길 때 — 주소도 같이 (뒤로가 앞 보기로) */
  if(("wMode" in o && o.wMode !== ui.wMode) || ("wKey" in o && o.wKey !== ui.wKey)){ ui.wSel = ""; ui.wPg = 0; ui.wWPg = 0 }
  Object.keys(o).forEach(function(k){ ui[k] = o[k] }); ui.wB = cur;
  if(tab !== "watch"){ tab = "watch"; save("ct.tab", tab); ui.set = null }
  try{ history[push === false ? "replaceState" : "pushState"](null, "", location.pathname + location.search + "#" + watchHash()) }catch(e){}
  window.scrollTo(0, 0); render();
}
function wtScripts(){ var sc = part("script"); return ((sc && sc.items) || []).filter(function(x){ return !isGone("script", scKey(x)) && !isArch(scKey(x)) }) }   /* 지운 것 · 📦 보관한 것은 뺀다 */
function wtImg(id, q){ return "https://i.ytimg.com/vi/" + encodeURIComponent(id) + "/" + (q || "mqdefault") + ".jpg" }
function wtMarks(id, marks, name){
  if(!marks.length) return "<p class=\"wt-none\">관찰 시각 없음 — 처음부터 보세요</p>";
  return "<div class=\"wt-ms\" role=\"list\">" + marks.map(function(m){ var on = ui.wPlay && ui.wPlay.id === id && ui.wPlay.t === m.t;
    return "<button role=\"listitem\" class=\"chip wt-m" + (on ? " on" : "") + "\" data-act=\"watchplay\" data-id=\"" + esc(id) + "\" data-t=\"" + m.t + "\" data-name=\"" + esc(name) + "\"" + (on ? " aria-pressed=\"true\"" : "") + "><b>" + esc(WATCH.clock(m.t)) + "</b> " + esc(m.what) + "</button>" }).join("") + "</div>";
}
function wtOrig(id, t, label){ return "<a class=\"wt-orig\" href=\"https://youtu.be/" + esc(id) + (t ? "?t=" + (t | 0) : "") + "\" target=\"_blank\" rel=\"noopener\">" + (label || "원본 ↗") + "</a>" }
function wtList(label, arr){ return arr && arr.length ? "<div class=\"wt-row\"><dt>" + label + "</dt><dd>" + arr.map(function(s){ return "<p>" + esc(s) + "</p>" }).join("") + "</dd></div>" : "" }
function wtTop(sc){
  var items = wtScripts(), mode = ui.wMode === "d" ? "d" : ui.wMode === "s" && items.length ? "s" : "c", nd = dfCount(), nk = items.length - nd;
  var h = "<section class=\"card wt-top\"><div class=\"card-h\"><h3>🎬 레퍼런스 보기</h3><span class=\"n\">찍기 전에 볼 영상과 자료</span></div>" +
    "<div class=\"seg wt-seg\" role=\"tablist\" aria-label=\"추천 기준\"><button role=\"tab\" class=\"" + (mode === "c" ? "on" : "") + "\" aria-selected=\"" + (mode === "c") + "\" data-act=\"watchmode\" data-v=\"c\">채널 기본 추천</button>" +
    "<button role=\"tab\" class=\"" + (mode === "s" ? "on" : "") + "\" aria-selected=\"" + (mode === "s") + "\" data-act=\"watchmode\" data-v=\"s\"" + (items.length ? "" : " disabled title=\"아직 대본이 없어요\"") + ">대본별 추천" + (items.length ? " · " + items.length : "") + "</button>" +
    "<button role=\"tab\" class=\"" + (mode === "d" ? "on" : "") + "\" aria-selected=\"" + (mode === "d") + "\" data-act=\"watchmode\" data-v=\"d\">📝 대본 · 전 " + nd + " · 후 " + nk + "</button></div>";
  if(mode === "s"){ var pre = items.filter(function(x){ return !dfLocked(x) }), post = items.filter(dfLocked);
    var opt = function(x){ var k = scKey(x); return "<option value=\"" + esc(k) + "\"" + (k === sc ? " selected" : "") + ">" + esc((typeof recNo === "function" ? recNo(x.rec || "") : x.rec || "") + " · " + x.title) + "</option>" };
    h += "<label class=\"wt-pick\"><span>어느 대본?</span><select id=\"wt-sc\" aria-label=\"추천받을 대본\">" + (pre.length ? "<optgroup label=\"⏳ 컨펌 전 " + pre.length + "\">" + pre.map(opt).join("") + "</optgroup>" : "") +
      (post.length ? "<optgroup label=\"✅ 컨펌 후 " + post.length + "\">" + post.map(opt).join("") + "</optgroup>" : "") + "</select></label>" }
  if(mode !== "d") h += "<div class=\"seg wt-seg\" role=\"tablist\" aria-label=\"보기\"><button role=\"tab\" class=\"" + (ui.wView !== "m" ? "on" : "") + "\" aria-selected=\"" + (ui.wView !== "m") + "\" data-act=\"watchview\" data-v=\"v\">🎬 볼 영상</button>" +
    "<button role=\"tab\" class=\"" + (ui.wView === "m" ? "on" : "") + "\" aria-selected=\"" + (ui.wView === "m") + "\" data-act=\"watchview\" data-v=\"m\">📋 자료 한눈에</button></div>";
  return { html: h + "</section>", mode: mode };
}
function viewWatch(){
  wtBrandSync();
  var b = B(); if(!b) return "<p class=\"empty\">브랜드를 먼저 고르세요.</p>";
  if(ui.wMode === "d") return wtTop("").html + dfView();   /* 📝 대본 컨펌 전 · 후 — 레퍼런스 채널이 없어도 (content-drafts.js) */
  var items = wtScripts(), M = WATCH.model(b, items);
  var key = ui.wKey && items.some(function(x){ return scKey(x) === ui.wKey }) ? ui.wKey : (items[0] ? scKey(items[0]) : "");
  var lost = ui.wMode === "s" && ui.wKey && key !== ui.wKey;
  var top = wtTop(key), h = top.html;
  if(lost) h += "<p class=\"note\">그 대본을 이 브랜드에서 못 찾았어요 — 지웠거나 열쇠가 바뀌었어요. 첫 대본으로 보여 드려요.</p>";
  if(top.mode === "s"){ var x = items.filter(function(y){ return scKey(y) === key })[0]; return h + (ui.wView === "m" ? wtScriptMat(M, x) : wtPicker(M, items, x)) }
  if(ui.wView === "m") return h + (M.cs.length ? wtChanMat(M) : "<section class=\"card\"><p class=\"lead\">이 브랜드는 아직 레퍼런스 채널이 없어요. 볼트의 기획 레퍼런스 카드 표에 채널을 넣으면 몇 초 안에 여기 떠요. 대본 근거 영상은 「🎬 볼 영상」에 있어요.</p></section>");
  return h + wtPicker(M, items, null);
}
/* ── 🎬 볼 영상 — 고른 한 편 자세히 + 짧은 고르기 목록(쪽) · 콘셉트 × 종류 거르기 · 🔭 시야 넓히기 ── */
var WT_PER = 8, WT_WPER = 4;
var WT_ROLE = { chan: ["ok", "채널 레퍼런스"], rec: ["ok", "추천 · 대본 근거"], note: ["", "대본에 적힌 영상"], alt: ["i", "비교한 영상"], skip: ["wt-weak", "뺀 영상"] };
var WT_USE = { rec: "고른 근거", alt: "비교", skip: "뺐음", note: "적힘" };
var WT_KIND = [["all", "전체"], ["rec", "추천"], ["alt", "비교"], ["skip", "뺀 것"], ["note", "적힌 것"]];
var WT_LEVEL = { "충분": ["ok", "근거 충분"], "근거": ["", "대본 근거에 쓴 영상"], "콘셉트만": ["", "콘셉트만 맞음"], "내용": ["", "내용이 겹침"], "약함": ["wt-weak", "근거 약함"] };
var WT_ETC = "__etc";
function wtConceptsOf(L, M){   /* 거르기 칩 순서 — 브랜드 콘셉트(켠 것 먼저) → 대본에만 있는 콘셉트 → 기타 */
  var seen = {}, out = [];
  M.concepts.slice().sort(function(a, b){ return (b.on ? 1 : 0) - (a.on ? 1 : 0) }).concat(L.reduce(function(a, e){ return a.concat(e.concepts.map(function(t){ return { title: t } })) }, []))
    .forEach(function(k){ if(k.title && !seen[k.title] && L.some(function(e){ return e.concepts.indexOf(k.title) >= 0 })){ seen[k.title] = 1; out.push(k.title) } });
  return out;
}
function wtInC(e, c){ return !c ? true : c === WT_ETC ? !e.concepts.length : e.concepts.indexOf(c) >= 0 }
function wtInK(e, k){ return !k || k === "all" ? true : WATCH.cat(e) === k }
function wtRowTag(e){ var r = e.rec && WT_LEVEL[e.rec.level], l = r && e.role === "chan" ? r : WT_ROLE[e.role] || WT_ROLE.note; return "<span class=\"tag " + l[0] + "\">" + esc(l[1]) + "</span>" }
function wtRow(e, sel, wide){
  var on = sel && sel.id === e.id, name = e.title || e.ch || "제목 없는 영상", link = WATCH.isLink(e);
  var sub = (e.concepts[0] ? "🧭 " + e.concepts[0] + (e.concepts.length > 1 ? " 외 " + (e.concepts.length - 1) : "") : "기타") + (e.uses.length ? " · 대본 " + e.uses.length + "편" : e.chan ? " · " + (e.chan.kind || "채널") : "") + (e.marks.length ? " · 시각 " + e.marks.length : "");
  return "<div class=\"wt-it" + (on ? " on" : "") + "\" role=\"listitem\">" +
    (link ? "<span class=\"wt-ith wt-lnk\" aria-hidden=\"true\">🔗</span>"
      : "<button class=\"wt-ith\" data-act=\"watchsel\" data-id=\"" + esc(e.id) + "\" data-play=\"1\" aria-label=\"" + esc(name + " 바로 재생") + "\"><img loading=\"lazy\" alt=\"\" src=\"" + esc(wtImg(e.id)) + "\"><span class=\"wt-pl\" aria-hidden=\"true\">▶</span></button>") +
    "<button class=\"wt-itx\" data-act=\"watchsel\" data-id=\"" + esc(e.id) + "\"" + (on ? " aria-current=\"true\"" : "") + "><b>" + esc(name) + "</b><span class=\"wt-itm\">" + wtRowTag(e) + " " + esc(sub) + "</span>" +
    (wide && e.wide ? "<span class=\"wt-wy\">" + esc(e.wide.why.slice(0, 150)) + "</span>" + (e.wide.how ? "<span class=\"wt-wy wt-how2\">→ " + esc(e.wide.how.slice(0, 120)) + "</span>" : "") : "") + "</button></div>";
}
function wtPager(n, pg, per, act){ var pages = Math.ceil(n / per); if(pages <= 1) return "";
  return "<div class=\"wt-pg\"><button class=\"btn sm\" data-act=\"" + act + "\" data-v=\"" + (pg - 1) + "\"" + (pg <= 0 ? " disabled" : "") + " aria-label=\"앞 쪽\">‹ 앞</button><span class=\"num\">" + (pg + 1) + " / " + pages + "</span>" +
    "<button class=\"btn sm\" data-act=\"" + act + "\" data-v=\"" + (pg + 1) + "\"" + (pg >= pages - 1 ? " disabled" : "") + " aria-label=\"다음 쪽\">다음 ›</button></div>" }
function wtChips(label, act, opts, curV){ return "<div class=\"wt-fl\" role=\"group\" aria-label=\"" + esc(label) + "\"><span class=\"wt-fll\">" + esc(label) + "</span>" + opts.map(function(o){ var on = o[0] === curV;
  return "<button class=\"chip" + (on ? " on" : "") + "\" data-act=\"" + act + "\" data-v=\"" + esc(o[0]) + "\"" + (on ? " aria-pressed=\"true\"" : " aria-pressed=\"false\"") + (o[2] || on ? "" : " disabled") + ">" + esc(o[1]) + " <span class=\"num\">" + o[2] + "</span></button>" }).join("") + "</div>" }
function wtPicker(M, items, x){
  var L = WATCH.vidList(M, items, x ? scKey(x) : null), R = L.R, h = "";
  if(x) h += wtForHead(x, R, M);
  if(!L.length) return h + "<section class=\"card\"><p class=\"lead\">" + (x ? "이 대본에는 아직 영상 링크가 없고, 맞는 레퍼런스 채널도 못 찾았어요." : "이 브랜드는 아직 볼 영상이 없어요 — 레퍼런스 채널 · 촬영 콘셉트 · 대본 근거 어디에도 영상 링크가 없어요.") + " 기획 레퍼런스 카드나 대본 근거에 영상 주소가 생기면 여기 떠요.</p></section>" + wtFoot(M, L);
  var nLk = { l: L.filter(WATCH.isLink).length }; nLk.v = L.length - nLk.l;   /* 바깥 링크(다시보기 · 기사 · PDF)는 영상 수에 안 넣는다 */
  var cs = wtConceptsOf(L, M), cv = ui.wC || "", kv = ui.wF || "all", note = "";
  if(cv && cv !== WT_ETC && cs.indexOf(cv) < 0){ note = "고른 콘셉트 「" + cv + "」의 영상이 여기엔 없어 전체로 보여 드려요."; cv = "" }
  var cOpts = [["", "전체", L.filter(function(e){ return wtInK(e, kv) }).length]].concat(cs.map(function(t){ return [t, t, L.filter(function(e){ return wtInC(e, t) && wtInK(e, kv) }).length] }));
  var nEtc = L.filter(function(e){ return wtInC(e, WT_ETC) && wtInK(e, kv) }).length; if(L.some(function(e){ return !e.concepts.length })) cOpts.push([WT_ETC, "기타", nEtc]);
  var kOpts = WT_KIND.map(function(k){ return [k[0], k[1], L.filter(function(e){ return wtInC(e, cv) && wtInK(e, k[0]) }).length] }).filter(function(o){ return o[0] !== "note" || o[2] });
  var list = L.filter(function(e){ return wtInC(e, cv) && wtInK(e, kv) });
  if(!list.length && (cv || kv !== "all")){ note = (note ? note + " " : "") + "이 거르기(" + [cv === WT_ETC ? "기타" : cv, kv !== "all" ? (WT_KIND.filter(function(k){ return k[0] === kv })[0] || ["", ""])[1] : ""].filter(Boolean).join(" · ") + ")엔 영상이 0편이라 전체로 보여 드려요."; cv = ""; kv = "all"; list = L }
  var focus = cv && cv !== WT_ETC ? [cv] : x ? [R && R.concept || str0(x.concept).trim()] : M.concepts.filter(function(k){ return k.on && cs.indexOf(k.title) >= 0 }).map(function(k){ return k.title });   /* 채널 기본 — 켠 콘셉트 중 영상이 있는 것(영상 없는 콘셉트를 기준으로 삼으면 전부가 「밖」이 된다) */
  var have = {}; if(x) L.forEach(function(e){ have[e.id] = 1 });
  var W = WATCH.wide(M, items, focus, have);
  var pg = Math.max(0, Math.min(ui.wPg || 0, Math.ceil(list.length / WT_PER) - 1)), wpg = Math.max(0, Math.min(ui.wWPg || 0, Math.ceil(W.length / WT_WPER) - 1));
  var wsel = W.filter(function(e){ return e.id === ui.wSel })[0], sel = L.filter(function(e){ return e.id === ui.wSel })[0] || wsel || list[pg * WT_PER];
  if(sel && wsel && wsel !== sel) sel.wide = wsel.wide;   /* 채널 기본은 넓히기 영상도 목록에 있다 — 넓히기에서 골랐으면 「왜 볼까」를 같이 */
  h += "<div class=\"wt-pk\">" + wtDetail(sel, x, M) +
    "<section class=\"card wt-lst\" aria-label=\"영상 고르기\"><div class=\"card-h\"><h3>" + (x ? "이 대본 영상" : "채널 영상") + " " + nLk.v + "편" + (nLk.l ? " · 바깥 링크 " + nLk.l + "개" : "") + "</h3><span class=\"n\">누르면 자세히 · ▶ 바로 재생</span></div>" +
    wtChips("콘셉트", "watchc", cOpts, cv) + wtChips("종류", "watchf", kOpts, kv) + (note ? "<p class=\"note wt-fnote\">" + esc(note) + "</p>" : "") +
    "<p class=\"wt-cnt\">" + (list.some(WATCH.isLink) ? "총 " : "") + "<b class=\"num\">" + list.length + "</b>" + (list.some(WATCH.isLink) ? "개" : "편") + (list.length > WT_PER ? " · " + (pg * WT_PER + 1) + "–" + Math.min(list.length, (pg + 1) * WT_PER) + "번째" : "") + "</p>" +
    "<div class=\"wt-its\" role=\"list\">" + list.slice(pg * WT_PER, (pg + 1) * WT_PER).map(function(e){ return wtRow(e, sel) }).join("") + "</div>" + wtPager(list.length, pg, WT_PER, "watchpg") + "</section>" +
    "<section class=\"card wt-lst wt-wide\" aria-label=\"시야 넓히기\"><div class=\"card-h\"><h3>🔭 시야 넓히기 " + W.length + "편</h3><span class=\"n\">" + esc(focus.filter(Boolean).length ? "「" + focus.filter(Boolean).join(" · ") + "」 밖에서" : "콘셉트 밖에서") + "</span></div>" +
    (W.length ? "<p class=\"wt-cnt\">다른 콘셉트 · 다른 형식의 실제 영상이에요. 왜 볼지와 쓸 곳은 그 영상에 적힌 자료 그대로예요.</p><div class=\"wt-its\" role=\"list\">" + W.slice(wpg * WT_WPER, (wpg + 1) * WT_WPER).map(function(e){ return wtRow(e, sel, true) }).join("") + "</div>" + wtPager(W.length, wpg, WT_WPER, "watchwpg")
      : "<p class=\"wt-none\">" + (focus.filter(Boolean).length ? "지금 콘셉트 밖의 영상이 아직 없어요 — 다른 콘셉트의 대본 근거나 레퍼런스 채널이 쌓이면 여기 떠요. 뺀 영상은 넣지 않아요." : (cs.length ? "위 「콘셉트」에서 하나를 고르면 그 콘셉트 밖의 영상을 여기 추천해요." : "콘셉트가 정해지지 않아 「밖」을 가를 수 없어요 — 대본이나 브랜드에 촬영 콘셉트가 생기면 여기 떠요.")) + "</p>") + "</section></div>" + wtFoot(M, L);
  return h;
}
function wtForHead(x, R, M){
  return "<section class=\"card wt-for\"><p class=\"lead\" style=\"margin:0\"><b>" + esc(x.title) + "</b><br>" +
    (R && R.concept ? "🧭 " + esc(R.concept) + (R.guess ? " <span class=\"tag wt-weak\">콘셉트가 안 적혀 내용으로 짐작</span>" : "") : "<span class=\"tag wt-weak\">맞는 촬영 콘셉트를 못 찾았어요</span>") +
    (dfLocked(x) ? " <span class=\"tag ok\">✅ 컨펌 후</span>" : " <span class=\"tag\">⏳ 컨펌 전</span>") +
    "</p><div class=\"acts\"><button class=\"btn sm\" data-act=\"scgo\" data-to=\"script\" data-key=\"" + esc(scKey(x)) + "\">📝 대본 보기</button>" +
    "<button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"" + (dfLocked(x) ? "ok" : "d") + "\" data-key=\"" + esc(scKey(x)) + "\">" + (dfLocked(x) ? "📄 전문 (읽기만)" : "📄 전문 · 고치기") + "</button></div></section>" +
    (R && R.weak && M.vids.length ? "<p class=\"note wt-lack\">레퍼런스 채널 중 이 대본에 꼭 맞는 곳이 부족해요" + (R.list.length ? " — 그나마 가까운 " + R.list.length + "곳은 「근거 약함」으로 넣었어요" : "") + ". 대본 근거 영상은 그대로 다 보여요.</p>" : "");
}
function wtFoot(M, L){
  var nv = M.cs.filter(function(c){ return !c.sales && !c.videos.length }).length, sales = M.cs.filter(function(c){ return c.sales }).length, nl = L.filter(WATCH.isLink).length;
  var a = []; if(nl) a.push("바깥 링크 " + nl + "개는 앱 안에서 재생하지 못해 새 창으로 열어요");
  if(nv) a.push("영상 링크가 없는 레퍼런스 " + nv + "곳(사이트 · 채널 주소)" + (sales ? "과 판매 자료 " + sales + "개" : "") + "는 「📋 자료 한눈에」에 모아 뒀어요");
  else if(sales) a.push("판매 자료 " + sales + "개는 「📋 자료 한눈에」에 있어요");
  return a.length ? "<p class=\"lead wt-foot\">" + esc(a.join(" · ")) + ". 시각은 근삿값이에요." + (nv || sales ? " <button class=\"btn sm\" data-act=\"watchview\" data-v=\"m\">📋 자료 한눈에</button>" : "") + "</p>" : "";
}
function wtReason(r){
  var a = [];
  if(r.used) a.push("이 대본을 만들 때 근거로 본 영상이에요");
  if(r.inC) a.push("「" + r.inC.title + "」 촬영 콘셉트의 레퍼런스예요" + (r.inC.what ? " — " + r.inC.what : ""));
  if(r.words.length) a.push("대본과 겹치는 말: " + r.words.join(" · "));
  if(!a.length) a.push("겹치는 말이 적어 분위기만 참고하세요");
  return a;
}
function wtDetail(e, x, M){
  if(!e) return "";
  var name = e.title || e.ch || "제목 없는 영상", link = WATCH.isLink(e), p = ui.wPlay, playing = p && p.id === e.id && !link, t0 = e.marks.length ? e.marks[0].t : 0, c = e.chan;
  var h = "<section class=\"card wt-det\" id=\"wt-det\" data-id=\"" + esc(e.id) + "\" aria-label=\"고른 영상 자세히\">";
  if(link) h += "<div class=\"wt-slot wt-lslot\"><span aria-hidden=\"true\">🔗</span><p>앱 안에서 재생할 수 없는 바깥 링크예요 (로그인 · 유료일 수 있어요)</p><a class=\"btn sm primary\" href=\"" + esc(/^https?:\/\//i.test(e.url) ? e.url : "#") + "\" target=\"_blank\" rel=\"noopener noreferrer\">새 창으로 열기 ↗</a></div>";
  else h += "<div class=\"wt-slot" + (playing ? " playing" : "") + "\" id=\"wt-slot\" data-id=\"" + esc(e.id) + "\">" + (playing ? "<span class=\"wt-slotph\">▶ 재생 중 — " + (p.size === "in" ? "여기" : p.size === "full" ? "전체 화면" : p.size === "big" ? "크게" : "작은 창") + "에서 보고 있어요</span>"
      : "<button class=\"wt-th wt-big\" data-act=\"watchplay\" data-id=\"" + esc(e.id) + "\" data-t=\"" + (t0 | 0) + "\" data-name=\"" + esc(name) + "\" data-size=\"in\" aria-label=\"" + esc(name + " 여기서 재생") + "\"><img alt=\"\" src=\"" + esc(wtImg(e.id, "hqdefault")) + "\"><span class=\"wt-pl\" aria-hidden=\"true\">▶</span></button>") + "</div>" +
    "<div class=\"acts wt-ctl\">" + (playing ? wtSizeBtns(p, true) : "<button class=\"btn sm primary\" data-act=\"watchplay\" data-id=\"" + esc(e.id) + "\" data-t=\"" + (t0 | 0) + "\" data-name=\"" + esc(name) + "\" data-size=\"in\">▶ 여기서 재생</button>") + wtOrig(e.id, t0, "YouTube에서 열기 ↗") + "</div>" + wtAcct(e.id, playing ? p.t : t0, false);
  h += "<div class=\"wt-h\"><h3>" + esc(name) + "</h3>" + wtRowTag(e) + "</div><p class=\"wt-tags\">" + (e.concepts.length ? e.concepts.map(function(k){ return "<span class=\"tag i\">🧭 " + esc(k) + "</span>" }).join(" ") : "<span class=\"tag\">기타 · 콘셉트 밖</span>") +
    (e.ch ? " <span class=\"tag\">" + esc(e.ch) + "</span>" : "") + (e.marks.length ? " <span class=\"tag ok\">시각 " + e.marks.length + "곳</span>" : "") + "</p>";
  if(!link) h += wtMarks(e.id, e.marks, name);
  if(e.wide) h += "<dl class=\"wt-how\"><div class=\"wt-row\"><dt>🔭 왜 볼까</dt><dd><p>" + esc(e.wide.why) + "</p>" + (e.wide.how ? "<p>→ " + esc(e.wide.how) + "</p>" : "") + "</dd></div></dl>";
  if(e.rec && e.role === "chan"){ var lv = WT_LEVEL[e.rec.level] || WT_LEVEL["약함"];
    h += "<div class=\"wt-rec\"><p class=\"wt-rk\"><span class=\"tag " + lv[0] + "\">" + lv[1] + "</span></p><dl class=\"wt-how\"><div class=\"wt-row\"><dt>💡 추천 이유</dt><dd>" + wtReason(e.rec).map(function(s){ return "<p>" + esc(s) + "</p>" }).join("") + "</dd></div>" +
      "<div class=\"wt-row wt-apply\"><dt>🎯 적용할 장면</dt><dd>" + (e.rec.scene ? "<p><b>" + esc(e.rec.scene.name) + "</b></p>" + (c && c.shoot[0] ? "<p>" + esc(c.shoot[0]) + "</p>" : "") : "<p class=\"wt-none\">어느 장면에 맞는지 근거가 부족해요 — 전체 분위기로 참고</p>") + "</dd></div></dl></div>" }
  if(c) h += "<p class=\"wt-lesson\"><b>무엇을 볼까</b> " + esc(c.lesson || "—") + "</p>" + c.concepts.filter(function(k){ return k.what }).map(function(k){ return "<p class=\"wt-why\"><b>왜 이 채널 · " + esc(k.title) + "</b> " + esc(k.what) + "</p>" }).join("") +
    "<dl class=\"wt-how\">" + wtList("📷 이렇게 찍기", c.shoot) + wtList("❓ 현장 질문", c.ask) + wtList("⚠ 기억할 점", c.mind.concat(c.notes)) + "</dl>";
  else if(e.cref) h += "<p class=\"wt-why\"><b>콘셉트 레퍼런스 · " + esc(e.cref.concept) + "</b> " + esc(e.cref.what || e.cref.name) + "</p>";
  if(e.uses.length) h += "<h4 class=\"wt-uh\">" + (x ? "이 대본에서" : "이 영상을 쓴 대본 " + e.uses.length + "편") + "</h4><ul class=\"wt-uses\">" + e.uses.map(function(u){
    return "<li><span class=\"tag " + (u.role === "skip" ? "wt-weak" : u.role === "alt" ? "i" : u.role === "rec" ? "ok" : "") + "\">" + esc(WT_USE[u.role] || "적힘") + "</span> " + (x ? "" : "<b>" + esc(u.stitle) + "</b> ") +
      (u.where ? "<span class=\"wt-from\">" + esc(u.where) + "</span>" : "") + (u.why ? "<p>" + esc(u.why) + "</p>" : "") + (u.src ? "<p class=\"df-d\">출처 · " + esc(u.src) + "</p>" : "") +
      (x ? "" : "<div class=\"acts\"><button class=\"btn sm\" data-act=\"scgo\" data-to=\"script\" data-key=\"" + esc(u.key) + "\">📝 대본</button><button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"s\" data-key=\"" + esc(u.key) + "\">🎬 그 대본 영상</button></div>") + "</li>" }).join("") + "</ul>";
  return h + "</section>";
}
/* ── 📋 자료 한눈에 — 긴 글 대신 주제 · 장면마다 「촬영할 것 · 확인할 것 · 출처」 ── */
function wtSrc(c){ return "<button class=\"chip wt-src\" data-act=\"watchsrc\" data-i=\"" + c.i + "\">" + esc(c.name) + "</button>" }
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
/* ── 재생기 — #view 밖(body)에 하나. 같은 영상 · 같은 시점이면 iframe 을 그대로 둔다(다시 그려도 · 칸을 옮겨도 · 크기를 바꿔도 안 끊김) ──
   크기(ui.wPlay.size): in 그 자리(고른 영상 썸네일 자리 위 — 벗어나면 작은 창) · big 크게 · full 전체 화면 · mini 작은 창(끌어 옮기기 · 키우기 · ✕)
   「YouTube 로그인 사용」을 켜면 다음 재생부터 www.youtube.com/embed(로그인 · 쿠키가 붙어 프리미엄이면 광고가 빠질 수 있음 — 보장 안 함), 끄면 youtube-nocookie.
   👤 내 계정 칸(2026-12-25 동욱 「내앱에서 유튜브 재생에 내 아이디로그린하게 해줘 로그아웃되고 할수 있게해줘」) — wtAcct:
     켜기 = 이 기기만 · 다음 재생부터(지금 영상은 「↻ 지금 영상 내 계정으로 다시 틀기」) · 끄기 = 지금 계정 재생이면 바로 youtube-nocookie 로 바꿔 다시 튼다(같은 시점).
     로그인 · 계정 전환 = 공식 Google 로그인 화면(accounts.google.com · service=youtube) 새 탭 — 사용자가 직접. 앱은 아이디 · 비밀번호 · 쿠키를 보지 않는다.
     로그아웃 = 방법(프로필 → 로그아웃)과 공식 YouTube 화면만 — 로그아웃 주소를 직접 부르지 않는다(다른 Google 서비스까지 나가므로).
     로그인됐는지는 모른다 — 「로그인됨」을 지어 표시하지 않는다. 쿠키 막힘 · 앱 창 · 아이폰은 같은 영상 「YouTube 원본에서 보기」. */
var WT_YTLOGIN = !!load("ct.ytLogin", false), WT_POS = load("ct.wtPos", null);
var WT_H_ACCT = "https://www.youtube.com/embed/", WT_H_NC = "https://www.youtube-nocookie.com/embed/";
function wtHost(){ return WT_YTLOGIN ? WT_H_ACCT : WT_H_NC }
function wtWatchUrl(id, t){ return "https://www.youtube.com/watch?v=" + encodeURIComponent(id) + (t ? "&t=" + (t | 0) + "s" : "") }
function wtSignUrl(id, t, choose){   /* 공식 로그인(또는 계정 고르기) → youtube.com 로그인 받기 → 그 영상 */
  var next = "/watch?v=" + id + (t ? "&t=" + (t | 0) + "s" : "");
  return "https://accounts.google.com/" + (choose ? "AccountChooser" : "ServiceLogin") + "?service=youtube&continue=" + encodeURIComponent("https://www.youtube.com/signin?action_handle_signin=true&next=" + encodeURIComponent(next)) }
function wtHard(){ try{ var ua = navigator.userAgent || ""; return navigator.cookieEnabled === false || !!navigator.standalone || !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches) || /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) }catch(e){ return false } }
/* 👤 내 계정 칸 — id · t = 이 칸이 가리키는 영상(원본 · 로그인 뒤 돌아갈 곳). mini = 크게 창 아래 한 줄(켜기/끄기 · 다시 틀기 · 원본) */
function wtAcct(id, t, mini){
  var p = ui.wPlay, now = !!(p && p.host === WT_H_ACCT), on = WT_YTLOGIN, sameId = !!(p && p.id === id);
  var A = function(href, label, aria){ return "<a class=\"btn sm\" href=\"" + esc(href) + "\" target=\"_blank\" rel=\"noopener noreferrer\"" + (aria ? " aria-label=\"" + esc(aria) + "\"" : "") + ">" + label + "</a>" };
  var tog = "<button class=\"btn sm" + (on ? "" : " primary") + "\" data-act=\"watchytlogin\" aria-pressed=\"" + on + "\"" + (mini ? " aria-label=\"" + (on ? "이 앱에서 YouTube 로그인 사용 끄기" : "내 YouTube 계정으로 재생 켜기") + "\">" + (on ? "👤 계정 재생 끄기" : "👤 내 계정 재생 켜기") : ">" + (on ? "이 앱에서 로그인 사용 끄기" : "내 계정으로 재생 켜기")) + "</button>";
  var re = on && p && !now ? "<button class=\"btn sm primary\" data-act=\"watchytre\"" + (mini ? " aria-label=\"지금 영상 내 계정으로 다시 틀기\">↻ 내 계정으로 다시" : ">↻ 지금 영상 내 계정으로 다시 틀기") + "</button>" : "";
  var orig = mini ? A(wtWatchUrl(id, t), "원본 ↗", "이 영상 YouTube 원본에서 보기" + (t ? " (" + WATCH.clock(t) + "부터)" : "") + " — 로그인이 안 붙을 때") : A(wtWatchUrl(id, t), "이 영상 YouTube 원본에서 보기" + (t ? " (" + esc(WATCH.clock(t)) + "부터)" : "") + " ↗");
  var st = "이 기기: <b>" + (on ? "내 계정으로 재생 켬" : "계정 없이 재생(기본)") + "</b>" + (p ? " · " + (sameId ? "지금 영상" : "재생 중인 영상") + ": " + (now ? "계정 재생(www.youtube.com)" : "계정 없이(youtube-nocookie)") : "");
  if(mini) return "<div class=\"wt-acct wt-acm\"><span class=\"wt-ast\">" + st + "</span>" + tog + re + orig + "</div>";
  return "<section class=\"wt-acct\" aria-labelledby=\"wt-acct-h\"><h4 id=\"wt-acct-h\" class=\"wt-ah\"><span aria-hidden=\"true\">👤</span> YouTube 내 계정</h4><p class=\"wt-ast\">" + st + "</p>" +
    "<div class=\"acts\">" + tog + re + A(wtSignUrl(id, t, false), "YouTube 로그인 ↗", "YouTube 로그인 — 공식 Google 로그인 화면이 새 탭으로 열려요") + A(wtSignUrl(id, t, true), "계정 전환 ↗", "YouTube 계정 전환 — 공식 Google 계정 고르기 화면이 새 탭으로 열려요") + orig + "</div>" +
    "<p class=\"df-d\">" + (on ? "켜 두면 이 브라우저에 로그인된 YouTube 계정(프리미엄)이 재생기에 붙을 수 있어요 — 광고 · 로그인 표시는 YouTube가 정해요(보장은 못 해요)." : "기본은 쿠키를 덜 쓰는 재생이라 로그인이 안 붙어요. 켜면 다음 재생부터 이 브라우저의 YouTube 로그인을 재생기에 써요 — 로그인은 「YouTube 로그인」(공식 화면)에서 직접 하고 돌아와 「↻ 다시 틀기」.") +
    " 로그인됐는지는 이 앱이 알 수 없어서 표시하지 않아요. " + (wtHard() ? "<b>이 화면(앱 창 · 아이폰 · 쿠키 막힘)은 로그인이 재생기에 안 붙기 쉬워요 — 「YouTube 원본에서 보기」로 같은 영상을 보세요.</b>" : "브라우저가 쿠키(다른 사이트 쿠키)를 막거나 맥 앱 창이면 로그인이 안 붙어요 — 그땐 「YouTube 원본에서 보기」로 같은 영상을 보세요.") + "</p>" +
    "<details class=\"wt-yt\"><summary>YouTube에서 로그아웃 · 다른 계정으로 바꾸려면</summary><ol class=\"wt-alo\"><li>" + A("https://www.youtube.com/", "YouTube 열기 ↗", "YouTube 공식 화면 열기 — 새 탭") + " (폰도 같은 화면)</li><li>오른쪽 위 <b>프로필 사진</b> → <b>로그아웃</b> (다른 계정은 → <b>계정 전환</b>)</li></ol>" +
    "<p class=\"df-d\">로그아웃하면 이 브라우저의 Gmail · 드라이브 같은 <b>다른 Google 서비스에서도 함께 로그아웃</b>될 수 있어요. 이 앱에서만 그만 쓰려면 「이 앱에서 로그인 사용 끄기」 — YouTube 로그인은 그대로 둬요. 이 앱은 로그아웃을 대신 누르지 않아요.</p></details></section>";
}
function wtSlot(p){ if(!p || tab !== "watch") return null; var s = document.getElementById("wt-slot"); return s && s.getAttribute("data-id") === p.id ? s : null }
function wtSizeBtns(p, inDetail, mode){
  var b = function(v, label, aria){ return "<button class=\"btn sm\" data-act=\"watchsize\" data-v=\"" + v + "\"" + (aria ? " aria-label=\"" + aria + "\"" : "") + ">" + label + "</button>" };
  var x = "<button class=\"btn sm wt-x\" data-act=\"watchclose\" aria-label=\"영상 닫기\">" + (inDetail ? "■ 끄기" : "✕") + "</button>";
  if(inDetail) return b("big", "⤢ 크게") + b("full", "⛶ 전체 화면") + b("mini", "▭ 작게") + x;
  if(mode === "mini") return b("grow", "⤢", "영상 키우기") + x;
  if(mode === "full") return b("restore", "↙ 원래 크기로") + x;
  return (wtSlot(p) ? b("in", "↙ 그 자리로") : "") + b("mini", "▭ 작게") + b("full", "⛶ 전체") + x;
}
function watchDock(){
  var d = document.getElementById("wt-dock"), p = ui.wPlay;
  if(!p){ if(d){ VideoFloat.clear(); wtExitFs(); d.remove() } var hs = document.documentElement; hs.classList.remove("wt-open"); hs.style.removeProperty("--wtd"); return }
  if(!d){ d = document.createElement("div"); d.id = "wt-dock"; d.className = "wt-dock"; d.setAttribute("role", "region");
    d.innerHTML = "<div class=\"wt-dh\"></div><div class=\"wt-df\"></div><div class=\"wt-dc\"></div>"; document.body.appendChild(d); wtDragInit(d) }
  var src = (p.host || wtHost()) + encodeURIComponent(p.id) + "?start=" + (p.t | 0) + "&autoplay=1&playsinline=1&rel=0";
  var f = d.querySelector(".wt-df");
  if(f.getAttribute("data-src") !== src){ f.setAttribute("data-src", src);
    var frame = document.createElement("iframe");
    frame.src = src; frame.title = p.name + " 영상"; frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true; frame.referrerPolicy = "strict-origin-when-cross-origin";
    VideoFloat.connect(frame); f.replaceChildren(frame) }
  wtPlace(true);
}
function wtAvoid(){   /* Brainy 대화창(#bc)이 열려 있으면 비켜 설 만큼 {right, bottom} — 넓은 화면은 옆으로, 폰(아래에서 올라온 창)은 위로 */
  var bc = document.getElementById("bc"), o = { right: 0, bottom: 0 };
  if(!bc || bc.hidden) return o;
  var r = bc.getBoundingClientRect(); if(!r.width || !r.height) return o;
  if(r.left > window.innerWidth * 0.35 && r.left > 280) o.right = window.innerWidth - r.left + 4;
  else if(r.top > window.innerHeight * 0.25) o.bottom = window.innerHeight - r.top + 4;
  return o;
}
function wtPlace(force){
  var d = document.getElementById("wt-dock"), p = ui.wPlay; if(!d || !p) return;
  var slot = wtSlot(p), hd = document.querySelector("header"), hb = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
  var mode = p.size === "full" || p.size === "big" || p.size === "mini" ? p.size : "mini";
  if(p.size === "in" && slot){ var r0 = slot.getBoundingClientRect(); if(r0.bottom > hb + 60 && r0.top < window.innerHeight - 60) mode = "in" }
  var av = wtAvoid();
  if(mode === "big" && av.bottom && window.innerHeight - av.bottom - hb < Math.min(window.innerWidth, 640) * 9 / 16 + 70) mode = "mini";   /* 폰에서 대화창이 아래를 덮으면 크게 둘 자리가 없다 — 대화창 위 작은 창으로(닫으면 다시 크게) */
  var sig = mode + "|" + p.id + "|" + p.t + "|" + (slot ? 1 : 0) + "|" + (p.marks || []).length + "|" + (p.host || "") + "|" + WT_YTLOGIN;
  if(force || d.getAttribute("data-sig") !== sig){
    d.setAttribute("data-sig", sig); d.setAttribute("data-mode", mode);
    d.setAttribute("aria-label", mode === "mini" ? "작은 창 영상 — 끌어서 옮길 수 있어요" : "앱 안 영상 재생");
    d.querySelector(".wt-dh").innerHTML = mode === "in" ? "" : mode === "mini"
      ? "<button class=\"wt-grip\" aria-label=\"작은 창 옮기기 — 끌거나 화살표 키\" title=\"끌어서 옮기기\"><span aria-hidden=\"true\">⠿</span> " + esc(p.name) + "</button>" + wtSizeBtns(p, false, mode)
      : "<b>▶ " + esc(p.name) + "</b> <span class=\"num\">" + esc(WATCH.clock(p.t)) + "부터</span>" + wtOrig(p.id, p.t, "YouTube에서 열기 ↗") + wtSizeBtns(p, false, mode);
    VideoFloat.tools(d.querySelector(".wt-dh [data-act=watchsize]"), mode === "mini");   /* 작은 창 = ▶/Ⅱ · ▣ 또는 YT ↗ · 그 밖 = 지원할 때 ▣ */
    VideoFloat.follow(d.querySelector(".wt-dh a:not(.vf-out)"));   /* 「YouTube에서 열기」도 지금 시점으로 */
    d.querySelector(".wt-dc").innerHTML = mode === "in" || mode === "mini" ? "" : ((p.marks || []).length > 1 ? wtMarks(p.id, p.marks, p.name) : "") + wtAcct(p.id, p.t, true) +
      "<p class=\"wt-none\">다른 칸에서도 계속 재생돼요. " + (VideoFloat.supported() ? "▣ 로 다른 앱 위에 같은 시점부터 띄울 수 있어요." : "앱 밖에서는 작은 창의 YT ↗ 로 YouTube에서 같은 시점부터 이어 보세요 — 기기 · 영상에 따라 YouTube가 작은 창을 줘요.") + "</p>";
  }
  var s = d.style, nb = document.querySelector("#view .nbar"), nbh = nb && tab !== "watch" ? nb.offsetHeight + 12 : 0;
  s.left = s.top = s.right = s.bottom = s.width = s.height = "";
  if(mode === "in"){
    var r = slot.getBoundingClientRect(), op = d.offsetParent || document.body, st = getComputedStyle(op).position, opr = op.getBoundingClientRect();
    var ox = st === "static" ? -window.scrollX : opr.left + op.clientLeft, oy = st === "static" ? -window.scrollY : opr.top + op.clientTop;
    s.left = (r.left - ox) + "px"; s.top = (r.top - oy) + "px"; s.width = r.width + "px"; s.height = r.height + "px";
  } else if(mode === "mini"){
    if(WT_POS && isFinite(WT_POS.x) && isFinite(WT_POS.y)) wtMoveTo(d, WT_POS.x, WT_POS.y);
    else { s.right = "calc(" + (12 + av.right) + "px + env(safe-area-inset-right,0px))"; s.bottom = "calc(" + (12 + nbh + av.bottom) + "px + env(safe-area-inset-bottom,0px))" }
  } else if(mode === "big"){ if(av.right) s.right = (16 + av.right) + "px"; if(av.bottom) s.bottom = av.bottom + "px" }
  var hs = document.documentElement, dh = d.offsetHeight, wide = window.innerWidth >= 900;
  hs.classList.toggle("wt-open", mode === "big" && !wide);
  hs.style.setProperty("--wtd", dh + "px");
  if(mode === "big" || (mode === "mini" && !WT_POS)) hs.style.setProperty("--nbh", (mode === "mini" ? dh + 12 + nbh + av.bottom : wide ? 0 : dh + 12) + "px");   /* 알림 · 되돌리기가 재생 창 위로 */
}
function wtMoveTo(d, x, y){ var w = d.offsetWidth, h = d.offsetHeight, s = d.style;
  x = Math.max(4, Math.min(window.innerWidth - w - 4, x)); y = Math.max(4, Math.min(window.innerHeight - h - 4, y));
  s.left = x + "px"; s.top = y + "px"; s.right = "auto"; s.bottom = "auto"; return { x: x, y: y } }
function wtDragInit(d){   /* 작은 창 끌어 옮기기 — 손잡이(⠿ 이름 줄)를 끌거나 화살표 키. 자리는 이 기기에 남김(ct.wtPos) */
  d.addEventListener("pointerdown", function(e){
    var g = e.target.closest && e.target.closest(".wt-grip"); if(!g || d.getAttribute("data-mode") !== "mini") return;
    var r = d.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, moved = false;
    d.classList.add("drag"); try{ g.setPointerCapture(e.pointerId) }catch(x){}
    var mv = function(ev){ if(Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 4) moved = true; if(moved) wtMoveTo(d, r.left + ev.clientX - sx, r.top + ev.clientY - sy) };
    var up = function(){ g.removeEventListener("pointermove", mv); g.removeEventListener("pointerup", up); g.removeEventListener("pointercancel", up); d.classList.remove("drag");
      if(moved){ var b = d.getBoundingClientRect(); WT_POS = { x: b.left, y: b.top }; save("ct.wtPos", WT_POS) } };
    g.addEventListener("pointermove", mv); g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up);
    e.preventDefault();
  });
  d.addEventListener("keydown", function(e){
    if(!e.target.closest || !e.target.closest(".wt-grip")) return;
    var k = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if(!k) return;
    var b = d.getBoundingClientRect(); WT_POS = wtMoveTo(d, b.left + k[0], b.top + k[1]); save("ct.wtPos", WT_POS); e.preventDefault();
  });
}
function wtExitFs(){ var fe = document.fullscreenElement || document.webkitFullscreenElement; if(fe && fe.id === "wt-dock"){ try{ (document.exitFullscreen || document.webkitExitFullscreen).call(document) }catch(e){} } }
function wtFsGone(){ var p = ui.wPlay; if(!(document.fullscreenElement || document.webkitFullscreenElement) && p && p.size === "full" && p.fs){ p.fs = false; p.size = p.prev && p.prev !== "full" ? p.prev : "in"; render() } }
document.addEventListener("fullscreenchange", wtFsGone); document.addEventListener("webkitfullscreenchange", wtFsGone);
var WT_RAF = 0;
function wtPlaceSoon(){ if(!ui.wPlay || WT_RAF) return; WT_RAF = requestAnimationFrame(function(){ WT_RAF = 0; wtPlace(false) }) }
window.addEventListener("scroll", wtPlaceSoon, { passive: true }); window.addEventListener("resize", wtPlaceSoon);
function wtMarksOf(id){   /* 그 영상의 시각 — 재생 창 칩 */
  var b = B(); if(!b) return [];
  var items = wtScripts(), M = WATCH.model(b, items), e = WATCH.vidList(M, items, null).filter(function(v){ return v.id === id })[0];
  if(!e && ui.wKey) e = WATCH.vidList(M, items, ui.wKey).filter(function(v){ return v.id === id })[0];
  return e ? e.marks : [];
}
function watchAfter(){
  dfReconcile();   /* 📝 직접 고친 것을 맥이 원본에 적었나 — 어느 칸에 있든 (content-drafts.js) */
  if(tab === "watch"){ var want = "#" + watchHash(); if(location.hash !== want){ try{ history.replaceState(history.state, "", location.pathname + location.search + want) }catch(e){} } }
  watchDock();   /* 다른 칸으로 가도 재생은 이어 간다 — 작은 창으로 */
}
function wtShowDet(){ var el = document.getElementById("wt-det"); if(!el) return; var hd = document.querySelector("header"), hb = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0, r = el.getBoundingClientRect();
  if(r.top < hb || r.top > window.innerHeight * 0.6) window.scrollBy(0, r.top - hb - 12) }
function wtRefocus(act, dock){ var w = dock ? ["#wt-dock", "#wt-det"] : ["#wt-det", "#wt-dock"], b = document.querySelector(w[0] + " [data-act=\"" + act + "\"]") || document.querySelector(w[1] + " [data-act=\"" + act + "\"]"); if(b) try{ b.focus({ preventScroll: true }) }catch(e){ b.focus() } }   /* 다시 그린 뒤 누른 쪽(자세히 · 크게 창)의 켜기/끄기 단추에 초점 */
function watchAct(name, el){
  if(name.indexOf("watch") !== 0) return false;
  var d = el.dataset, p = ui.wPlay;
  if(name === "watchgo"){ watchGo(d.mode === "s" ? { wMode: "s", wKey: d.key || "", wView: "v" } : d.mode === "d" || d.mode === "ok" ? { wMode: "d", wDT: d.mode === "ok" ? "post" : "pre", wDKey: d.key || "", wDel: null } : { wMode: "c", wView: "v" }); return true }
  if(name === "watchmode"){ var it = wtScripts(), k0 = ui.wKey && it.some(function(x){ return scKey(x) === ui.wKey }) ? ui.wKey : (it[0] ? scKey(it[0]) : "");   /* 주소에 대본 열쇠까지 — 뒤로 · 공유가 같은 대본으로 */
    watchGo(d.v === "s" ? { wMode: "s", wKey: k0 } : d.v === "d" ? { wMode: "d", wDT: d.dt === "post" ? "post" : "pre", wDKey: "", wDel: null } : { wMode: "c" }); return true }
  if(name === "watchview"){ watchGo({ wView: d.v === "m" ? "m" : "v", wMode: ui.wMode === "d" ? "c" : ui.wMode }); return true }
  if(name === "watchsel"){ ui.wSel = d.id || ""; if(d.play && !/^u:/.test(d.id || "")){ var e0 = WATCH.ytId("https://youtu.be/" + d.id);
      if(e0){ var same0 = p && p.id === e0, ms = same0 ? p.marks : wtMarksOf(e0); ui.wPlay = { id: e0, t: same0 ? p.t : (ms[0] ? ms[0].t : 0), name: el.getAttribute("aria-label") ? el.getAttribute("aria-label").replace(/ 바로 재생$/, "") : "레퍼런스", marks: ms, size: "in", host: same0 ? p.host : wtHost() } } }
    render(); wtShowDet(); return true }
  if(name === "watchpg" || name === "watchwpg"){ ui[name === "watchpg" ? "wPg" : "wWPg"] = Math.max(0, +d.v || 0); render(); return true }
  if(name === "watchc" || name === "watchf"){ ui[name === "watchc" ? "wC" : "wF"] = d.v || ""; ui.wPg = 0; render(); return true }
  if(name === "watchytlogin"){ WT_YTLOGIN = !WT_YTLOGIN; save("ct.ytLogin", WT_YTLOGIN);
    if(!!load("ct.ytLogin", !WT_YTLOGIN) !== WT_YTLOGIN) toast("이 기기에 저장을 못 했어요 — 이번 화면에서만 적용돼요");
    if(!WT_YTLOGIN && p && p.host === WT_H_ACCT){ p.host = WT_H_NC; toast("계정 재생을 끝내고 계정 없이(youtube-nocookie) 다시 틀어요 — " + WATCH.clock(p.t) + "부터") }   /* 끄면 지금 계정 재생도 바로 끝낸다 */
    else toast(WT_YTLOGIN ? "이 기기에서 내 계정 재생을 켰어요 — 다음 재생부터(지금 영상은 「↻ 다시 틀기」)" : "이 기기에서 내 계정 재생을 껐어요 — 계정 없이 틀어요");
    render(); wtRefocus("watchytlogin", !!el.closest("#wt-dock")); return true }
  if(name === "watchytre"){ if(p){ p.host = wtHost(); render(); toast(WT_YTLOGIN ? "내 계정 재생으로 다시 틀어요 — 로그인이 붙는지는 YouTube가 정해요" : "다시 틀어요") } wtRefocus("watchytlogin", !!el.closest("#wt-dock")); return true }
  if(name === "watchplay"){ var id = WATCH.ytId("https://youtu.be/" + d.id); if(!id){ toast("이 영상은 주소가 이상해서 못 열어요"); return true }
    var same = p && p.id === id;
    ui.wPlay = { id: id, t: Math.max(0, +d.t || 0), name: d.name || "레퍼런스", marks: same ? p.marks : wtMarksOf(id), size: d.size || (same ? p.size : "in"), prev: same ? p.prev : "", fs: same ? p.fs : false, host: wtHost() };
    render(); return true }
  if(name === "watchsize"){ if(!p) return true;
    var v = d.v, slot = wtSlot(p);
    if(v === "grow") v = slot ? "in" : "big";
    if(v === "restore"){ wtExitFs(); p.fs = false; v = p.prev && p.prev !== "full" ? p.prev : "in" }
    if(v === "full"){ if(p.size !== "full") p.prev = p.size; p.size = "full"; render();
      var dk = document.getElementById("wt-dock"), rq = dk && (dk.requestFullscreen || dk.webkitRequestFullscreen);   /* 직접 누를 때만 — 안 되면(아이폰 등) 화면 가득 채우기로 */
      if(rq){ try{ var pr = rq.call(dk); p.fs = true; if(pr && pr.catch) pr.catch(function(){ p.fs = false }) }catch(e){ p.fs = false } }
      return true }
    if(p.size === "full") wtExitFs();
    p.fs = false; p.size = v === "in" || v === "big" || v === "mini" ? v : "in"; render();
    slot = wtSlot(p);   /* render()가 이전 칸을 바꾸므로 새 칸으로 돌아간다 */
    if(p.size === "in" && slot){ slot.scrollIntoView({ block: "center", behavior: "instant" }); wtPlace(false) }
    return true }
  if(name === "watchclose"){ wtExitFs(); ui.wPlay = null; render(); return true }
  if(name === "watchsrc"){ var b = B(), c = b && WATCH.chans(b)[+d.i], v0 = c && c.videos[0];   /* 📋 자료 한눈에 출처 → 크게 */
    if(v0){ ui.wPlay = { id: v0.id, t: v0.marks.length ? v0.marks[0].t : 0, name: c.name, marks: v0.marks, size: "big", host: wtHost() }; render() } else toast("그 레퍼런스는 영상 링크가 없어요");
    return true }
  return false;
}
document.addEventListener("change", function(e){ if(e.target && e.target.id === "wt-sc") watchGo({ wMode: "s", wKey: e.target.value }) });
document.addEventListener("keydown", function(e){   /* Esc — 크게 · 전체 화면만 줄인다(끄지 않음 — 끄기는 ✕) */
  var p = ui.wPlay; if(e.key !== "Escape" || !p || ui.set) return;
  if(p.size === "full" && !(document.fullscreenElement || document.webkitFullscreenElement)){ p.size = p.prev && p.prev !== "full" ? p.prev : "in"; render() }
  else if(p.size === "big"){ p.size = wtSlot(p) ? "in" : "mini"; render() }
});
