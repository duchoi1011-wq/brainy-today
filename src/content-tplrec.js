/* ── 🎯 이 대본에 맞는 템플릿 — 대본 탭 대본 카드마다 (2026-12-05 동욱 「영상을 만들때 . 기획앱이나 촬영앱에 필요한 대본 연출 페이지 추천이 떳으면 좋겠어.
   내가 넣어놓은 탬플릿안에서 말이야. 대신 말로만 하긴 그러니 어떤 탬플릿인지 그림이나 참고자료가 떠있고. 자세히 보기로 어떤 방식으로 확인할수 있게 …
   지금있는 탬플릿을 이렇게 조합하자 추천도」 → 「둘 다 한 번에」).
   고르는 곳은 편집 믹서 tools/tpl_recommend.py 한 곳(촬영실과 같은 계산). 맥 동기화 tpl_media.py 가 결과 + 줄인 장면 그림 링크 + 화면 말(믹서 data/shoot.json recommend)을
   ct.data/tpl {options, recs:{"브랜드/추천 번호": {picks, combos}}, words} 로 올린다. 여기는 보여 주기만 — 가져오기는 촬영실에서. 자세히 보기 창은 ui.tplOpen(템플릿 id). */
function tplDoc(){ return RAW["tpl"] || null }
function tplW(){ return (tplDoc() || {}).words || {} }
function tplOpt(id){ return ((tplDoc() || {}).options || []).filter(function(o){ return o.id === id })[0] || null }
function tplThumb(o, cls){
  var f = (o.frames || [])[0];
  return f ? "<img class=\"tr-thumb" + (cls || "") + "\" src=\"" + esc(f) + "\" alt=\"\" loading=\"lazy\">" : "<span class=\"tr-thumb none" + (cls || "") + "\" aria-hidden=\"true\">" + (o.story ? "🎬" : "✍️") + "</span>";
}
function tplRecHtml(x){
  var d = tplDoc(); if(!d) return "";
  var r = (d.recs || {})[cur + "/" + (x.rec || x.title)], w = tplW();
  if(!r || !r.picks || !r.picks.length) return "";
  var cards = r.picks.map(function(p){ var o = tplOpt(p.id); if(!o) return "";
    return "<button class=\"tr-card" + (p.open ? " open" : "") + "\" data-act=\"tplopen\" data-id=\"" + esc(o.id) + "\" title=\"" + esc(p.open ? w.openHelp || "" : w.detail || "") + "\">" + (p.open ? "<small class=\"tr-opentag\">" + esc(w.openTag || "") + "</small>" : "") + tplThumb(o) +
      "<span class=\"tr-tag\">" + esc(o.has || "") + "</span><b>" + esc(o.name) + "</b>" +
      (!(o.frames || []).length && o.script && o.script.flow ? "<small class=\"tr-flow\">" + esc(o.script.flow + (o.script.tone ? " · " + o.script.tone : "")) + "</small>" : "") + "<small>" + esc((p.why || []).join(" · ")) + "</small><span class=\"tr-more\">" + esc(w.detail || "") + " →</span></button>" }).join("");
  var combos = (r.combos || []).map(function(c){ var a = tplOpt(c.script), b = tplOpt(c.story); if(!a || !b) return "";
    function half(o, label){ return "<button class=\"tr-half\" data-act=\"tplopen\" data-id=\"" + esc(o.id) + "\">" + tplThumb(o, " sm") + "<span><small>" + esc(label) + "</small><b>" + esc(o.name) + "</b></span></button>" }
    return "<div class=\"tr-combo\"><div class=\"tr-pair\">" + half(a, w.comboScript || "") + "<span class=\"tr-plus\">+</span>" + half(b, w.comboStory || "") + "</div><small class=\"muted\">" + esc(c.why || "") + "</small></div>" }).join("");
  var parts = (r.parts || []).map(function(p){   // ✂️ 구간마다 이 부분은 이 템플릿 (맥락에 갇히지 않게 — 2026-12-05)
    var b = ((d.borrows || []).filter(function(x){ return x.tid === p.id })[0]) || {}, o = tplOpt(p.id);
    return "<" + (o ? "button data-act=\"tplopen\" data-id=\"" + esc(o.id) + "\"" : "div") + " class=\"tr-part\"><span class=\"tr-ptag\">" + esc(p.part) + "</span>" +
      (b.frame ? "<img class=\"tr-thumb sm\" src=\"" + esc(b.frame) + "\" alt=\"\" loading=\"lazy\">" : "<span class=\"tr-thumb none sm\" aria-hidden=\"true\">✂️</span>") +
      "<span><small>" + esc([b.name || p.id, b.kind].filter(Boolean).join(" · ")) + "</small><b>" + esc(p.what) + "</b>" + (p.how ? "<small>" + esc(p.how) + "</small>" : "") + "</span></" + (o ? "button" : "div") + ">" }).join("");
  return "<details class=\"tr-box\" open><summary>" + esc(w.planTitle || "") + "</summary><p class=\"lead\">" + esc(w.planHelp || "") + "</p><div class=\"tr-row\">" + cards + "</div>" +
    (parts ? "<h4>" + esc(w.parts || "") + "</h4><p class=\"lead\">" + esc(w.partsHelp || "") + "</p><div class=\"tr-parts\">" + parts + "</div>" : "") +
    (combos ? "<h4>" + esc(w.combo || "") + "</h4>" + combos : "") + "<p class=\"lead tr-note\">" + esc(w.planTake || "") + "</p></details>";
}
function tplDlgHtml(){
  var o = ui.tplOpen && tplOpt(ui.tplOpen); if(!o) return "";
  var w = tplW(), st = o.story, sc = o.script;
  function list(title, arr){ return arr && arr.length ? "<h4>" + esc(title || "") + "</h4><ul>" + arr.map(function(x){ return "<li>" + esc(x) + "</li>" }).join("") + "</ul>" : "" }
  var adapt = Object.keys(o.adapt || {});
  return "<div class=\"setm-bg\" data-act=\"tplclose\"></div><div class=\"tpm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(o.name) + "\">" +
    "<div class=\"tpm-h\"><b>" + esc(o.name) + "</b><span class=\"tr-tag\">" + esc(o.has || "") + "</span><button class=\"setm-x\" data-act=\"tplclose\" aria-label=\"" + esc(w.close || "") + "\">✕</button></div><div class=\"tpm-c\" id=\"tpm-c\">" +
    (o.frames && o.frames.length ? "<div class=\"tr-frames\">" + o.frames.map(function(f){ return "<img src=\"" + esc(f) + "\" alt=\"\" loading=\"lazy\">" }).join("") + "</div>" : "") +
    (o.media ? "<p class=\"muted\">" + esc(o.media) + "</p>" : "") + (o.intro ? "<p>" + esc(o.intro) + "</p>" : "") +
    tplUseHtml(o.use, w) +
    (o.url ? "<p><a href=\"" + esc(o.url) + "\" target=\"_blank\" rel=\"noopener\">" + esc(w.dLink || "") + " ↗</a></p>" : "") +
    list(w.dFollow, o.follow) + list(w.dAvoid, o.avoid) +
    (adapt.length ? "<h4>" + esc(w.dAdapt || "") + "</h4><ul>" + adapt.map(function(k){ return "<li><b>" + esc(k) + ":</b> " + esc(o.adapt[k]) + "</li>" }).join("") + "</ul>" : "") +
    list(w.dKeep, o.keep) +
    (sc ? "<h4>" + esc(w.dScript || "") + "</h4><p class=\"muted\">" + esc([sc.flow, sc.hook, sc.tone].filter(Boolean).join(" · ")) + "</p>" + (sc.rules ? "<p class=\"tr-rules\">" + esc(sc.rules) + "</p>" : "") : "") +
    (st && st.beats && st.beats.length ? "<h4>" + esc(String(w.dScenes || "").replace("{n}", st.beats.length)) + "</h4>" + (st.directing ? "<p class=\"muted\">" + esc(st.directing) + "</p>" : "") +
      "<div class=\"tr-scenes\">" + st.beats.map(function(b, i){ var cols = Object.keys(b.cols || {}).slice(0, 3).map(function(k){ return b.cols[k] }).join(" · ");
        return "<div class=\"tr-scene\">" + (b.frame ? "<img src=\"" + esc(b.frame) + "\" alt=\"\" loading=\"lazy\">" : "<span class=\"tr-noimg\">" + (i + 1) + "</span>") +
          "<div><small>" + (i + 1) + " · " + esc(b.roleName || b.role || "") + (b.sec ? " · " + esc(b.sec) + "초" : "") + "</small><b>" + esc(b.purpose || "") + "</b>" + (cols ? "<small class=\"muted\">" + esc(cols) + "</small>" : "") + "</div></div>" }).join("") + "</div>" : "") +
    "<p class=\"lead tr-note\">" + esc(w.planTake || "") + "</p></div></div>";
}
function tplUseHtml(u, w){   // 언제 쓰나 · 빌려 쓸 부분 · 다른 맥락에 쓸 때 (믹서 tools/tpl_use.py 가 채운 use)
  if(!u || !u.fits) return "";
  var tags = (u.role || []).concat(u.stage || [], u.media || []);
  return "<div class=\"tr-use\"><h4>" + esc(w.useTitle || "") + "</h4><p>" + esc(u.fits) + "</p>" +
    (tags.length ? "<div class=\"tr-tags\">" + tags.map(function(t){ return "<span class=\"tr-tag\">" + esc(t) + "</span>" }).join("") + "</div>" : "") +
    ((u.borrow || []).length ? "<h4>" + esc(w.borrowTitle || "") + "</h4><ul>" + u.borrow.map(function(b){ return "<li><b>" + esc(b.part + " · " + b.what) + "</b>" + (b.how ? "<br><span class=\"muted\">" + esc(b.how) + "</span>" : "") + "</li>" }).join("") + "</ul>" : "") +
    (u.careful ? "<h4>" + esc(w.careful || "") + "</h4><p class=\"muted\">" + esc(u.careful) + "</p>" : "") + "</div>";
}
function tplRender(){
  var el = document.getElementById("tpm"); if(!el){ el = document.createElement("div"); el.id = "tpm"; document.body.appendChild(el) }
  var keep = (document.getElementById("tpm-c") || {}).scrollTop || 0, same = el.dataset.id === (ui.tplOpen || "");
  el.innerHTML = tplDlgHtml(); el.dataset.id = ui.tplOpen || "";
  var c = document.getElementById("tpm-c"); if(c && same) c.scrollTop = keep;   // 맥 자료가 와서 다시 그려도 보던 자리 그대로
  document.documentElement.classList.toggle("setm-open", !!(ui.set || (ui.tplOpen && tplOpt(ui.tplOpen))));
}
function tplAct(name, el){
  if(name === "tplopen"){ ui.tplOpen = el.dataset.id; tplRender(); return true }
  if(name === "tplclose"){ ui.tplOpen = null; tplRender(); return true }
  return false;
}
