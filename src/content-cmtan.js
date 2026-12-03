/* ── 콘텐츠 › 💬 댓글 › 📊 공감 댓글 분석 ──
   2026-12-03 동욱: "공감 많은 댓글 분석 칸" — 지금 브랜드 키워드로 찾은 영상 전부(조회수 상관없이, 낮아도 넣는다)에서
   영상마다 공감(좋아요) 많은 댓글 20개씩 모아 공감 순으로 줄 세우고, 고민 · 질문 · 사고 싶은 마음 · 불만으로 나눠 자주 나온 말과 그 말에서 나올 영상 주제를 붙인다.
   댓글을 누르면 원래 영상이 열리고, 추천을 만들 때 재료로 간다(recCrit use.cmt → recParams cmtAnalysis).
   보내기: cmd kind "cmtan" {perVideo: 20, cats, videos: [{vid, title, channel, kw}]} → 맥 Claude 가 콘텐츠 스킬로 댓글을 받아 나누고
   볼트 <브랜드>/공감 댓글 분석.json → ct.data/<브랜드>.cmtan
   { updatedAt, perVideo, videos(영상 수), summary, items: [{vid, title, channel, kw, text, likes, cat}], words: [{word, n, cat, topics: [..]}] } */
var CMTAN_CATS = [["고민", "😟"], ["질문", "❓"], ["사고 싶은 마음", "🛒"], ["불만", "😤"]];
var CMTAN_PER = 20;   // 영상마다 공감 많은 댓글 몇 개
function cmtanVideos(){   // 키워드로 찾은 영상 전부 — 조회수·「키워드와 맞는 영상만」 거르기와 상관없이
  var seen = {};
  return (((part("search") || {}).items) || []).filter(function(v){ if(!v.vid || seen[v.vid]) return false; seen[v.vid] = 1; return true })
    .map(function(v){ return { vid: v.vid, title: v.title || "", channel: v.channel || "", kw: v.kw || "" } });
}
function cmtanItems(){ return ((((part("cmtan") || {}).items) || []).slice()).sort(function(a, b){ return (b.likes || 0) - (a.likes || 0) }) }
function cmtanCatIcon(c){ return ((CMTAN_CATS.filter(function(x){ return x[0] === c })[0]) || ["", "💬"])[1] }
function cmtanHtml(){
  var d = part("cmtan"), vs = cmtanVideos(), busy = !!openCmd("cmtan");
  var sr = part("search"), stale = d && sr && Date.parse(sr.updatedAt) > Date.parse(d.updatedAt);
  var btn = "<button class=\"btn" + (d ? "" : " primary") + "\" data-act=\"cmtanreq\"" + (busy || !vs.length ? " disabled" : "") + ">" +
    (busy ? "맥이 댓글을 나누는 중…" : (d ? "📊 다시 분석하기" : "📊 공감 댓글 분석하기") + " (영상 " + vs.length + "개 · 영상마다 " + CMTAN_PER + "개)") + "</button>";
  var h = "<section class=\"card\" id=\"cmtan\"><div class=\"card-h\"><h3>📊 공감 댓글 분석</h3><span class=\"n\">" + (d ? "댓글 " + fmt((d.items || []).length) + "개 · " + esc(ago(d.updatedAt)) : "아직") + "</span></div>" +
    "<p class=\"lead\">키워드로 찾은 영상 <b>전부</b>(조회수가 낮아도 넣어요)에서 영상마다 공감 많은 댓글 " + CMTAN_PER + "개씩 모아 <b>공감 많은 순</b>으로 세우고, " +
    CMTAN_CATS.map(function(c){ return c[1] + " " + c[0] }).join(" · ") + "으로 나눠 자주 나온 말과 그 말로 찍을 영상 주제를 붙여요. 추천을 받을 때 재료로도 들어가요.</p>" +
    (stale ? "<p class=\"note\">분석 뒤에 새로 찾은 영상이 있어요 — 다시 분석하면 들어가요.</p>" : "") +
    "<div class=\"acts\">" + btn + "</div>";
  if(!d) return h + "</section>";
  var items = cmtanItems(), cnt = {}, cat = ui.caCat || "", word = ui.caWord || "", more = ui.caMore || 20;
  items.forEach(function(x){ cnt[x.cat] = (cnt[x.cat] || 0) + 1 });
  if(d.summary) h += "<p style=\"margin-top:12px\">" + txt(d.summary) + "</p>";
  /* 자주 나온 말 → 영상 주제 */
  var words = (d.words || []).filter(function(w){ return !cat || w.cat === cat });
  if(words.length) h += "<h4>자주 나온 말 · 그 말로 찍을 영상</h4><div class=\"list\">" + words.slice(0, ui.caWordMore || 8).map(function(w){
      return "<div class=\"it\"><span class=\"num\">" + fmt(w.n) + "번</span><div class=\"it-m\"><div class=\"it-h\"><button class=\"chip" + (word === w.word ? " on" : "") + "\" data-ui=\"caWord=" + esc(word === w.word ? "" : w.word) + "\" aria-pressed=\"" + (word === w.word) + "\" title=\"이 말이 든 댓글만\">「" + esc(w.word) + "」</button> " +
        (w.cat ? "<span class=\"tag\">" + cmtanCatIcon(w.cat) + " " + esc(w.cat) + "</span>" : "") + "</div>" +
        ((w.topics || []).length ? "<div class=\"it-d\">" + w.topics.map(function(t){ return "🎬 " + txt(t) }).join("<br>") + "</div>" : "") + "</div></div>" }).join("") + "</div>" +
    (words.length > (ui.caWordMore || 8) ? "<div class=\"acts\"><button class=\"btn sm\" data-ui=\"caWordMore=" + ((ui.caWordMore || 8) + 10) + "\">말 더 보기 (" + (words.length - (ui.caWordMore || 8)) + "개)</button></div>" : "");
  /* 공감 순 댓글 — 나누기 · 말로 거르기 */
  var list = items.filter(function(x){ return (!cat || x.cat === cat) && (!word || String(x.text).indexOf(word) >= 0) });
  h += "<h4>공감 많은 순" + (word ? " · 「" + esc(word) + "」 든 댓글" : "") + "</h4><div class=\"chips\"><button class=\"chip" + (cat ? "" : " on") + "\" data-ui=\"caCat=\" aria-pressed=\"" + !cat + "\">전체 <span>" + items.length + "</span></button>" +
    CMTAN_CATS.map(function(c){ return "<button class=\"chip" + (cat === c[0] ? " on" : "") + "\" data-ui=\"caCat=" + esc(c[0]) + "\" aria-pressed=\"" + (cat === c[0]) + "\">" + c[1] + " " + esc(c[0]) + " <span>" + (cnt[c[0]] || 0) + "</span></button>" }).join("") + "</div>" +
    (list.length ? "<div class=\"list\">" + list.slice(0, more).map(function(x, i){
      var t = String(x.text || "").replace(/\s+/g, " ");
      return "<a class=\"it ca-it\" href=\"https://www.youtube.com/watch?v=" + esc(x.vid) + "\" target=\"_blank\" rel=\"noopener\" title=\"원래 영상 열기\"><span class=\"num muted\">" + (i + 1) + "</span><div class=\"it-m\">" +
        "<div class=\"it-h\"><b class=\"num\">👍 " + fmt(x.likes || 0) + "</b> " + (x.cat ? "<span class=\"tag\">" + cmtanCatIcon(x.cat) + " " + esc(x.cat) + "</span>" : "") + (x.kw ? " <span class=\"tag\">" + esc(x.kw) + "</span>" : "") + "</div>" +
        "<div class=\"pre\">" + esc(t.slice(0, 220)) + (t.length > 220 ? "…" : "") + "</div>" +
        "<div class=\"it-d lk-t\">▶ " + esc(x.title || x.vid) + (x.channel ? " · " + esc(x.channel) : "") + "</div></div></a>" }).join("") + "</div>" +
      (list.length > more ? "<div class=\"acts\"><button class=\"btn sm\" data-ui=\"caMore=" + (more + 20) + "\">더 보기 (" + (list.length - more) + "개)</button></div>" : "")
      : "<p class=\"empty\">이 칸에 맞는 댓글이 없어요.</p>");
  return h + "</section>";
}
/* 추천 재료 — 자주 나온 말 · 갈래마다 공감 상위 댓글만 줄여서 */
function cmtanForRec(){
  var d = part("cmtan"); if(!d) return null;
  var items = cmtanItems(), top = {};
  CMTAN_CATS.forEach(function(c){ top[c[0]] = items.filter(function(x){ return x.cat === c[0] }).slice(0, 5).map(function(x){ return { text: String(x.text || "").slice(0, 300), likes: x.likes, vid: x.vid, title: x.title, kw: x.kw } }) });
  return { at: d.updatedAt, words: (d.words || []).slice(0, 15), top: top };
}
function cmtanAct(name){
  if(name !== "cmtanreq") return false;
  var vs = cmtanVideos(); if(!vs.length) return true;
  send("cmtan", "공감 댓글 분석 — 영상 " + vs.length + "개 · 영상마다 공감 많은 " + CMTAN_PER + "개 · " + CMTAN_CATS.map(function(c){ return c[0] }).join("·"), { perVideo: CMTAN_PER, cats: CMTAN_CATS.map(function(c){ return c[0] }), videos: vs });
  ui.caCat = ""; ui.caWord = ""; ui.caMore = 20;
  return true;
}
