/* ── 🎯 이 대본에 맞는 템플릿 — 대본 탭 대본 카드마다 (2026-12-05 동욱 「영상을 만들때 . 기획앱이나 촬영앱에 필요한 대본 연출 페이지 추천이 떳으면 좋겠어.
   내가 넣어놓은 탬플릿안에서 말이야. 대신 말로만 하긴 그러니 어떤 탬플릿인지 그림이나 참고자료가 떠있고. 자세히 보기로 어떤 방식으로 확인할수 있게 …
   지금있는 탬플릿을 이렇게 조합하자 추천도」 → 「둘 다 한 번에」).
   고르는 곳은 편집 믹서 tools/tpl_recommend.py 한 곳(촬영실과 같은 계산). 맥 동기화 tpl_media.py 가 결과 + 줄인 장면 그림 링크 + 화면 말(믹서 data/shoot.json recommend)을
   ct.data/tpl {options, recs:{"브랜드/추천 번호": {picks, combos}}, words} 로 올린다. 자세히 보기 창은 ui.tplOpen(템플릿 id).

   📌 이 대본에 적용 (2026-12-23 동욱 「템플릿들에 원본링크도 없고 어떻게 적용될건지 구분도 안되고 … 대본 전텍 연출 전체 또는 프롬프트 넣어서 혼합해서 하기
   아니면 내가 정한 구분들안에서 연출 내부에서도 세부조작으로 템플릿을 지정해서 하기」):
   - 카드마다 원본(o.origin — 영상 하나 · 참고 목록 · 받아 둔 영상 · 직접 만든 틀 · 기록 없음, tpl_recommend.origin_of)을 정직하게.
   - 적용 방법 🧩 전체 · 📝 대본만 · 🎬 연출 전체 · 🔧 연출 세부 지정(촬영실 🧩 조합과 같은 층 · 장면 연출 세부 = words.layers) · ✍️ 프롬프트로 섞기.
     저장 전에 적용 대상 · 바뀔 내용(층마다 새로/무엇 대신) · 그대로 두는 것 · 쓰는 순서를 보여 준다.
   - 저장은 ct.set tplApply {대본 열쇠: {layers:{층:{id,name,subs}}, prompt, at, title}} 한 칸 — 고른 층만 바뀌고 다른 층·대본 글·✅ 컨펌은 그대로.
     맥 동기화가 설정.json 으로 → 믹서 plan_link.pick_of → 촬영실 🧩 조합 3순위(장면(판)마다 직접 지정 > 작품 조합 > 여기 > 채널 기본) · 「촬영 준비 만들기」 지시.
   - 추천이 없는 대본도 「＋ 다른 템플릿 직접 고르기」(ui.tplPick)로 창고 전체에서 고른다.
   - 2026-12-23 검수 보완: 섞는 말은 쓰는 즉시 미리보기에 · 다시 그려도 쓰던 글·커서 그대로(tplMixInput · tplRender) · 적용 칸에서 섞는 말만 지우기(tplpromptoff, 되돌리기) ·
     같은 템플릿의 층을 끄고 저장하면 빠지는 층 · 세부만 바뀌는 층까지 미리보기(tplChanges — 저장 tplApplySave 와 같은 계산) ·
     촬영실(편집 믹서 data/channels.json brand)에 연결 안 된 브랜드는 「컨펌해도 촬영실로 자동으로 안 감」(tplLinked — ct.data/tpl recs 는 연결된 브랜드 대본에만 생김).
     새 말은 tplT(열쇠, 기본 글) — 맥 tpl_media 가 새 words 를 올리기 전(절약 모드)에도 돈다. 정본 말은 믹서 data/shoot.json recommend.apply. */
function tplDoc(){ return RAW["tpl"] || null }
function tplW(){ return (tplDoc() || {}).words || {} }
function tplA(){ return tplW().apply || {} }
function tplOpt(id){ return ((tplDoc() || {}).options || []).filter(function(o){ return o.id === id })[0] || null }
function tplFill(s, m){ return String(s || "").replace(/\{(\w+)\}/g, function(_, k){ return m[k] != null ? m[k] : "" }) }
function tplLayers(){ return tplW().layers || [] }
function tplLayer(id){ return tplLayers().filter(function(l){ return l.id === id })[0] || { id: id, name: id } }
function tplApplied(key){ return (((SETS[cur] || {}).tplApply || {})[key]) || null }
function tplHttp(u){ return /^https?:\/\//.test(String(u || "")) }
function tplT(k, def){ var v = tplA()[k]; return v == null || v === "" ? def : v }   // 새로 더한 말 — ct.data/tpl words 에 아직 없으면 기본 글
/* 이 브랜드가 촬영실 채널과 이어져 있나 — true · false · null(모름: 자료 전). ct.data/tpl 이 brands(연결된 브랜드 id)를 주면 그걸, 아니면 recs 열쇠(연결된 브랜드 대본마다 생김)로 */
function tplLinked(b){
  var d = tplDoc(); if(!d) return null;
  if(Array.isArray(d.brands)) return d.brands.indexOf(b) >= 0;
  var ks = Object.keys(d.recs || {}); if(!ks.length) return null;
  return ks.some(function(k){ return k.indexOf(b + "/") === 0 });
}
function tplUnlinkedHtml(){ return tplLinked(cur) === false ? "<p class=\"warn tr-unlinked\">" + esc(tplT("unlinked", "이 브랜드는 아직 촬영실 채널과 이어져 있지 않아요 — ✅ 컨펌해도 촬영실로 자동으로 가지 않고, 여기서 고른 템플릿은 기획 앱에만 남아요. (채널 연결은 편집 믹서 채널 설정에서)")) + "</p>" : "" }
function tplReady(){ return !!(tplA().open && tplLayers().length) }   // 맥 tpl_media 가 새 추천 자료(원본 종류·층·적용 말)를 올리기 전(절약 모드 등)엔 예전 화면 그대로 — 빈 단추를 보이지 않게
function tplThumb(o, cls){
  var f = (o.frames || [])[0];
  return f ? "<img class=\"tr-thumb" + (cls || "") + "\" src=\"" + esc(f) + "\" alt=\"\" loading=\"lazy\">" : "<span class=\"tr-thumb none" + (cls || "") + "\" aria-hidden=\"true\">" + (o.story ? "🎬" : "✍️") + "</span>";
}
/* 원본 한 줄 — 영상 하나면 링크, 아니면 왜 링크가 없는지 (참고 목록 · 받아 둔 영상 · 직접 만든 틀 · 기록 없음) */
function tplOriginHtml(o, full){
  var wo = tplW().origin || {}, g = o.origin || (tplHttp(o.url) ? { kind: "video", url: o.url } : { kind: "none" });
  if(g.kind === "video" && tplHttp(g.url)) return "<a class=\"tr-src\" href=\"" + esc(g.url) + "\" target=\"_blank\" rel=\"noopener\">" + esc(wo.video || "▶ 원본 영상") + " ↗</a>";
  var links = (g.links || []).filter(tplHttp);
  var say = g.kind === "list" ? tplFill(wo.list, { n: links.length }) : (wo[g.kind] || wo.none || "");
  if(!say) return "";
  return "<span class=\"tr-src " + esc(g.kind) + "\">" + esc(say) + "</span>" +
    (full && g.note ? "<small class=\"muted tr-srcnote\">" + esc(g.note) + "</small>" : "") +
    (full && links.length ? "<span class=\"tr-srclinks\">" + links.map(function(u){ return "<a href=\"" + esc(u) + "\" target=\"_blank\" rel=\"noopener\">" + esc(u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 48)) + " ↗</a>" }).join("") + "</span>" : "");
}
/* 지금 이 대본에 적용해 둔 것 — 층마다 이름 · ✕ 이 층 빼기, 섞는 말, 쓰는 순서 */
function tplAppliedHtml(key, title){
  var a = tplA(), got = tplApplied(key), ls = got ? Object.keys(got.layers || {}) : [];
  var head = "<div class=\"tr-applied\" data-sk=\"" + esc(key) + "\"><b>" + esc(a.title || "") + "</b>";
  if(!got || (!ls.length && !got.prompt)) return head + "<p class=\"lead\">" + esc(a.none || "") + "</p><div class=\"acts\"><button class=\"btn sm\" data-act=\"tplpick\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(title) + "\">" + esc(a.pickOther || "") + "</button></div></div>";
  var order = tplLayers().map(function(l){ return l.id }).filter(function(id){ return ls.indexOf(id) >= 0 }).concat(ls.filter(function(id){ return !tplLayers().some(function(l){ return l.id === id }) }));
  return head + "<ul class=\"tr-alist\">" + order.map(function(lid){
      var p = got.layers[lid] || {}, L = tplLayer(lid), o = tplOpt(p.id);
      var subs = (p.subs || []).map(function(s){ return ((L.subs || []).filter(function(x){ return x.id === s })[0] || {}).name || s });
      return "<li><span class=\"tr-ptag\">" + esc(L.name || lid) + "</span><span class=\"tr-aname\"><b>" + esc(p.name || (o && o.name) || p.id || "") + "</b>" +
        (subs.length ? "<small>" + esc((a.subsLabel || "") + ": " + subs.join(" · ")) + "</small>" : "") + (!o ? "<small class=\"warn\">" + esc(a.gone || "") + "</small>" : "") + "</span>" +
        (o ? "<button class=\"btn sm\" data-act=\"tplapply\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(title) + "\">" + esc(a.edit || "") + "</button>" : "") +
        "<button class=\"btn sm\" data-act=\"tpllayeroff\" data-key=\"" + esc(key) + "\" data-l=\"" + esc(lid) + "\" aria-label=\"" + esc((L.name || lid) + " " + (a.layerOff || "")) + "\" title=\"" + esc(a.layerOff || "") + "\">✕</button></li>" }).join("") + "</ul>" +
    (got.prompt ? "<p class=\"tr-mix\"><small>" + esc(a.mixSaved || "") + "</small> " + esc(got.prompt) +
      " <button class=\"btn sm\" data-act=\"tplpromptoff\" data-key=\"" + esc(key) + "\" title=\"" + esc(tplT("promptOffHelp", "고른 템플릿은 두고 섞는 말만 지워요")) + "\">" + esc(tplT("promptOff", "✕ 섞는 말만 지우기")) + "</button></p>" : "") +
    "<p class=\"lead tr-order\">" + esc(a.order || "") + "</p>" +
    "<div class=\"acts\"><button class=\"btn sm\" data-act=\"tplpick\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(title) + "\">" + esc(a.pickOther || "") + "</button><button class=\"btn sm\" data-act=\"tplclear\" data-key=\"" + esc(key) + "\">" + esc(a.clear || "") + "</button></div></div>";
}
function tplRecHtml(x){
  var d = tplDoc(); if(!d) return "";
  var key = x.rec || x.title, r = (d.recs || {})[cur + "/" + key], w = tplW(), a = tplA();
  var has = r && r.picks && r.picks.length, ready = tplReady();
  if(!has && !ready) return "";
  var cards = has ? r.picks.map(function(p){ var o = tplOpt(p.id); if(!o) return "";
    return "<div class=\"tr-card" + (p.open ? " open" : "") + "\">" + (p.open ? "<small class=\"tr-opentag\" title=\"" + esc(w.openHelp || "") + "\">" + esc(w.openTag || "") + "</small>" : "") +
      "<button class=\"tr-pic\" data-act=\"tplopen\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(x.title) + "\" aria-label=\"" + esc(o.name + " " + (w.detail || "")) + "\">" + tplThumb(o) + "</button>" +
      "<span class=\"tr-tag\">" + esc(o.has || "") + "</span><b>" + esc(o.name) + "</b>" +
      (!(o.frames || []).length && o.script && o.script.flow ? "<small class=\"tr-flow\">" + esc(o.script.flow + (o.script.tone ? " · " + o.script.tone : "")) + "</small>" : "") + "<small>" + esc((p.why || []).join(" · ")) + "</small>" +
      tplOriginHtml(o) +
      "<span class=\"tr-acts\"><button class=\"btn sm\" data-act=\"tplopen\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(x.title) + "\">" + esc(w.detail || "") + "</button>" +
      (ready ? "<button class=\"btn sm primary\" data-act=\"tplapply\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(x.title) + "\">" + esc(a.open || "") + "</button>" : "") + "</span></div>" }).join("") : "";
  var combos = has ? (r.combos || []).map(function(c){ var ca = tplOpt(c.script), cb = tplOpt(c.story); if(!ca || !cb) return "";
    function half(o, label){ return "<button class=\"tr-half\" data-act=\"tplopen\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(x.title) + "\">" + tplThumb(o, " sm") + "<span><small>" + esc(label) + "</small><b>" + esc(o.name) + "</b></span></button>" }
    return "<div class=\"tr-combo\"><div class=\"tr-pair\">" + half(ca, w.comboScript || "") + "<span class=\"tr-plus\">+</span>" + half(cb, w.comboStory || "") + "</div><small class=\"muted\">" + esc(c.why || "") + "</small></div>" }).join("") : "";
  var parts = has ? (r.parts || []).map(function(p){   // ✂️ 구간마다 이 부분은 이 템플릿 (맥락에 갇히지 않게 — 2026-12-05)
    var b = ((d.borrows || []).filter(function(y){ return y.tid === p.id })[0]) || {}, o = tplOpt(p.id);
    return "<" + (o ? "button data-act=\"tplopen\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(x.title) + "\"" : "div") + " class=\"tr-part\"><span class=\"tr-ptag\">" + esc(p.part) + "</span>" +
      (b.frame ? "<img class=\"tr-thumb sm\" src=\"" + esc(b.frame) + "\" alt=\"\" loading=\"lazy\">" : "<span class=\"tr-thumb none sm\" aria-hidden=\"true\">✂️</span>") +
      "<span><small>" + esc([b.name || p.id, b.kind].filter(Boolean).join(" · ")) + "</small><b>" + esc(p.what) + "</b>" + (p.how ? "<small>" + esc(p.how) + "</small>" : "") + "</span></" + (o ? "button" : "div") + ">" }).join("") : "";
  return "<details class=\"tr-box\" open><summary>" + esc(w.planTitle || "") + "</summary>" + (ready ? tplAppliedHtml(key, x.title) : "") +
    (has ? "<p class=\"lead\">" + esc(w.planHelp || "") + "</p><div class=\"tr-row\">" + cards + "</div>" : "<p class=\"lead\">" + esc(a.noRec || "") + "</p>") +
    (parts ? "<h4>" + esc(w.parts || "") + "</h4><p class=\"lead\">" + esc(w.partsHelp || "") + "</p><div class=\"tr-parts\">" + parts + "</div>" : "") +
    (combos ? "<h4>" + esc(w.combo || "") + "</h4>" + combos : "") + "<p class=\"lead tr-note\">" + esc(w.planTake || "") + "</p></details>";
}
/* ── 적용 창 — 방법 고르기 · 층/세부 · 섞는 말 · 미리보기 · 저장 ── */
function tplModes(o){   // 이 템플릿으로 고를 수 있는 방법만
  var ls = Object.keys(o.layers || {}), dir = ls.filter(function(l){ return l !== "script" });
  return (tplA().modes || []).map(function(m){
    var ok = m.id === "script" ? ls.indexOf("script") >= 0 : m.id === "story" || m.id === "detail" ? dir.length > 0 : ls.length > 0;
    return { id: m.id, name: m.name, help: m.help, ok: ok } });
}
function tplPicked(o, st){   // 방법에 따라 고른 층 {층: subs[]}
  var ls = tplLayers().map(function(l){ return l.id }).filter(function(id){ return (o.layers || {})[id] }), out = {};
  if(st.mode === "all") ls.forEach(function(l){ out[l] = [] });
  else if(st.mode === "script"){ if(ls.indexOf("script") >= 0) out.script = [] }
  else if(st.mode === "story") ls.forEach(function(l){ if(l !== "script") out[l] = [] });
  else ls.forEach(function(l){ if(st.on[l]) out[l] = (st.subs[l] || []).slice() });
  return out;
}
/* 저장하면 바뀌는 것 — tplApplySave 와 같은 계산 한 곳. layers = 저장 뒤 층 · rows = 미리보기 줄 [{l, kind: new|swap|subs|same|drop, old, subs}] */
function tplChanges(o, st, got){
  var picked = tplPicked(o, st), layers = Object.assign({}, (got || {}).layers || {}), rows = [];
  if(st.mode === "detail" || st.mode === "mix") Object.keys(layers).forEach(function(l){ if((layers[l] || {}).id === o.id && !picked.hasOwnProperty(l)){ rows.push({ l: l, kind: "drop", old: layers[l] }); delete layers[l] } });   // 이 템플릿에서 끈 층은 뺀다
  Object.keys(picked).forEach(function(l){
    var avail = ((o.layers || {})[l] || {}).subs || [], s = picked[l].filter(function(x){ return avail.indexOf(x) >= 0 }), old = layers[l];
    var nu = { id: o.id, name: o.name }; if(s.length && s.length < avail.length) nu.subs = s;   // 세부를 다 고르거나 안 고르면 = 세부 전부 (subs 없음)
    var kind = !old || !old.id ? "new" : old.id !== o.id ? "swap" : (old.subs || []).join("|") !== (nu.subs || []).join("|") ? "subs" : "same";
    rows.push({ l: l, kind: kind, old: old, subs: nu.subs || [] }); layers[l] = nu });
  return { picked: picked, layers: layers, rows: rows };
}
function tplSubNames(l, ids){ var L = tplLayer(l); return (ids || []).map(function(s){ return ((L.subs || []).filter(function(x){ return x.id === s })[0] || {}).name || s }) }
function tplApplyStart(id, key, title){
  var o = tplOpt(id); if(!o || !tplReady()) return;
  var got = tplApplied(key) || {}, on = {}, subs = {}, ls = Object.keys(o.layers || {});
  Object.keys(got.layers || {}).forEach(function(l){ if((got.layers[l] || {}).id === id && ls.indexOf(l) >= 0){ on[l] = true; subs[l] = (got.layers[l].subs || []).slice() } });
  var any = Object.keys(on).length, mode = !any ? (ls.length ? "all" : "mix") : "detail";
  if(any && ls.every(function(l){ return on[l] && !(subs[l] || []).length })) mode = "all";
  ui.tplApply = { id: id, key: key, title: title || key, mode: mode, on: on, subs: subs, prompt: got.prompt || "" };
  ui.tplOpen = null; ui.tplPick = null; tplRender();
}
function tplApplyHtml(){
  var st = ui.tplApply, o = st && tplOpt(st.id); if(!o) return "";
  var w = tplW(), a = tplA(), got = tplApplied(st.key) || {}, picked = tplPicked(o, st);
  var conf = ((SETS[cur] || {}).confirm || {})[st.key];
  var modes = tplModes(o).map(function(m){
    return "<button class=\"chip" + (st.mode === m.id ? " on" : "") + "\" aria-pressed=\"" + (st.mode === m.id) + "\" data-act=\"tplmode\" data-m=\"" + esc(m.id) + "\"" + (m.ok ? "" : " disabled title=\"" + esc(a.noMode || "") + "\"") + "><b>" + esc(m.name) + "</b><small>" + esc(m.help || "") + "</small></button>" }).join("");
  var pickable = st.mode === "detail" || st.mode === "mix";
  var rows = tplLayers().filter(function(l){ return (o.layers || {})[l.id] }).map(function(l){
    var on = picked.hasOwnProperty(l.id), say = (o.layers[l.id] || {}).say || "", avail = (o.layers[l.id] || {}).subs || [];
    var subs = st.mode === "detail" && on && l.id === "scene" && avail.length ? "<span class=\"tr-subs\"><small>" + esc(a.subsLabel || "") + "</small>" + (l.subs || []).filter(function(s){ return avail.indexOf(s.id) >= 0 }).map(function(s){
        var sOn = (st.subs[l.id] || []).indexOf(s.id) >= 0;
        return "<button class=\"chip" + (sOn ? " on" : "") + "\" aria-pressed=\"" + sOn + "\" data-act=\"tplsub\" data-l=\"" + esc(l.id) + "\" data-s=\"" + esc(s.id) + "\">" + esc(s.name) + "</button>" }).join("") +
        "<small class=\"muted\">" + esc(!(st.subs[l.id] || []).length ? a.subsAll || "" : "") + "</small></span>" : "";
    return "<li class=\"tr-lrow" + (on ? " on" : "") + "\">" + (pickable ? "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tpllayer\" data-l=\"" + esc(l.id) + "\">" + esc(l.name) + "</button>" : "<span class=\"tr-ptag\">" + (on ? "✓ " : "") + esc(l.name) + "</span>") +
      "<span class=\"tr-say\">" + esc(say) + "</span>" + subs + "</li>" }).join("");
  var chg = tplChanges(o, st, got), allSubs = tplT("subsAll", "세부 전부");
  var ch = chg.rows.map(function(r){
    var L = tplLayer(r.l), sn = tplSubNames(r.l, r.subs);
    if(r.kind === "drop") return "<li class=\"tr-drop\"><b>" + esc(L.name || r.l) + "</b> <small class=\"tr-how warn\">" + esc(tplT("changeDrop", "빠짐 — 저장하면 이 대본 적용에서 빠져요")) + "</small> " + esc((r.old || {}).name || o.name) + "</li>";
    var how = r.kind === "swap" ? tplFill(a.changeSwap, { old: (r.old || {}).name || (r.old || {}).id }) : r.kind === "new" ? a.changeNew || ""
      : r.kind === "subs" ? tplFill(tplT("changeSubs", "세부만 바뀜 (전: {old})"), { old: tplSubNames(r.l, (r.old || {}).subs).join(" · ") || allSubs }) : tplT("changeSame", "그대로 (바뀜 없음)");
    return "<li><b>" + esc(L.name || r.l) + "</b> " + (how ? "<small class=\"tr-how\">" + esc(how) + "</small> " : "") + "→ " + esc(o.name) + (sn.length ? " <small>(" + esc(sn.join(" · ")) + ")</small>" : r.l === "scene" && r.kind === "subs" ? " <small>(" + esc(allSubs) + ")</small>" : "") + "</li>" }).join("");
  return "<div class=\"setm-bg\" data-act=\"tplclose\"></div><div class=\"tpm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(a.open + " " + o.name) + "\">" +
    "<div class=\"tpm-h\"><b>" + esc(o.name) + "</b><span class=\"tr-tag\">" + esc(o.has || "") + "</span><button class=\"setm-x\" data-act=\"tplclose\" aria-label=\"" + esc(w.close || "") + "\">✕</button></div><div class=\"tpm-c\" id=\"tpm-c\">" +
    "<div class=\"tr-ahead\">" + tplThumb(o, " sm") + "<span>" + tplOriginHtml(o, true) + "<button class=\"btn sm\" data-act=\"tplopen\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(st.key) + "\" data-label=\"" + esc(st.title) + "\">" + esc(w.detail || "") + "</button></span></div>" +
    "<h4>" + esc(a.modesTitle || "") + "</h4><div class=\"tr-modes\">" + modes + "</div>" +
    "<ul class=\"tr-lrows\">" + rows + "</ul>" +
    (st.mode === "mix" ? "<label class=\"tr-mixl\"><b>" + esc(a.mixLabel || "") + "</b><textarea id=\"tpa-prompt\" rows=\"3\" maxlength=\"2000\" oninput=\"tplMixInput(this.value)\" placeholder=\"" + esc(a.mixPh || "") + "\">" + esc(st.prompt || "") + "</textarea></label>" : "") +
    "<div class=\"tr-prev\"><h4>" + esc(a.target || "") + "</h4><p>" + esc(tplFill(a.targetText, { title: st.title, conf: tplLinked(cur) === false ? tplT("confUnlinked", "이 브랜드는 촬영실 채널과 이어져 있지 않아 ✅ 컨펌해도 촬영실로 자동으로 가지 않아요 — 여기 저장만 돼요.") : conf ? a.confYes : a.confNo })) + "</p>" +
    "<h4>" + esc(a.change || "") + "</h4>" + (ch ? "<ul>" + ch + "</ul>" : "<p class=\"muted\">" + esc(a.needLayer || "") + "</p>") +
    (st.mode === "mix" ? "<p><small>" + esc(a.mixSaved || "") + "</small> <span id=\"tpa-mixprev\">" + esc(String(st.prompt || "").trim() || "—") + "</span></p>"
      : got.prompt ? "<p><small>" + esc(tplT("mixKeep", "✍️ 섞는 말 (그대로 둠)")) + "</small> " + esc(got.prompt) + "</p>" : "") +
    "<h4>" + esc(a.keep || "") + "</h4><ul>" + (a.keepList || []).map(function(k){ return "<li>" + esc(k) + "</li>" }).join("") + "</ul>" +
    "<p class=\"lead\">" + esc(a.order || "") + "</p></div>" +
    "<div class=\"acts tr-afoot\"><button class=\"btn\" data-act=\"tplclose\">" + esc(a.cancel || "") + "</button><button class=\"btn primary\" data-act=\"tplsave\">" + esc(a.save || "") + "</button></div></div></div>";
}
function tplApplySave(){
  var st = ui.tplApply, o = st && tplOpt(st.id), a = tplA(); if(!o) return;
  if(!SETS_LIVE){ toast(a.notReady || ""); return }   // 서버 값을 읽기 전엔 통째 저장하지 않는다 (앱 규칙 만들 때 19)
  var pi = document.getElementById("tpa-prompt"); if(pi) st.prompt = pi.value;
  var picked = tplPicked(o, st), prompt = st.mode === "mix" ? String(st.prompt || "").trim().slice(0, 2000) : null;
  if(!Object.keys(picked).length && !(st.mode === "mix" && prompt)){ toast(a.needLayer || ""); return }
  if(st.mode === "mix" && !prompt){ toast(a.needPrompt || ""); return }
  var all = Object.assign({}, (SETS[cur] || {}).tplApply || {}), cur0 = all[st.key] || {}, layers = tplChanges(o, st, cur0).layers;   // 미리보기와 같은 계산
  all[st.key] = { layers: layers, prompt: prompt != null ? prompt : (cur0.prompt || ""), at: new Date().toISOString(), title: st.title };
  ui.tplApply = null; tplRender();
  setS({ tplApply: all }); toast(tplFill(a.saved, { title: st.title }));
}
function tplMixInput(v){   // 섞는 말 — 쓰는 즉시 미리보기에 · 상태에도 (다시 그려도 안 잃게)
  if(!ui.tplApply) return;
  ui.tplApply.prompt = String(v || "");
  var p = document.getElementById("tpa-mixprev"); if(p) p.textContent = ui.tplApply.prompt.trim() || "—";
}
/* ── 직접 고르기 창 — 창고 전체(추천이 없는 대본도) ── */
function tplPickHtml(){
  var st = ui.tplPick; if(!st) return "";
  var w = tplW(), a = tplA(), all = (tplDoc() || {}).options || [];
  var list = all.map(function(o){
    var q = [o.name, o.has, o.intro, (o.script || {}).flow, (o.story || {}).typeName].concat(Object.keys(o.layers || {}).map(function(l){ return tplLayer(l).name })).join(" ").toLowerCase();
    return "<li class=\"tr-pk\" data-q=\"" + esc(q) + "\">" + tplThumb(o, " sm") + "<span class=\"tr-pkw\"><b>" + esc(o.name) + "</b><small>" + esc([o.has].concat(Object.keys(o.layers || {}).map(function(l){ return tplLayer(l).short || l })).join(" · ")) + "</small>" + tplOriginHtml(o) + "</span>" +
      "<span class=\"tr-acts\"><button class=\"btn sm\" data-act=\"tplopen\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(st.key) + "\" data-label=\"" + esc(st.title) + "\">" + esc(w.detail || "") + "</button><button class=\"btn sm primary\" data-act=\"tplapply\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(st.key) + "\" data-label=\"" + esc(st.title) + "\">" + esc(a.pickUse || "") + "</button></span></li>" }).join("");
  return "<div class=\"setm-bg\" data-act=\"tplclose\"></div><div class=\"tpm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(a.pickTitle || "") + "\">" +
    "<div class=\"tpm-h\"><b>" + esc(a.pickTitle || "") + "</b><button class=\"setm-x\" data-act=\"tplclose\" aria-label=\"" + esc(w.close || "") + "\">✕</button></div><div class=\"tpm-c\" id=\"tpm-c\">" +
    "<p class=\"lead\">「" + esc(st.title) + "」</p><input class=\"tr-q\" id=\"tpk-q\" type=\"search\" placeholder=\"" + esc(a.pickSearch || "") + "\" aria-label=\"" + esc(a.pickSearch || "") + "\" oninput=\"tplFilter(this.value)\">" +
    "<p class=\"lead\" id=\"tpk-n\">" + esc(tplFill(a.pickCount, { n: all.length, m: all.length })) + "</p><p class=\"lead\" id=\"tpk-none\" hidden>" + esc(a.pickNone || "") + "</p><ul class=\"tr-pks\">" + list + "</ul></div></div>";
}
function tplFilter(v){   // 다시 그리지 않고 숨기기만 — 글칸 초점 유지
  var q = String(v || "").trim().toLowerCase(), els = document.querySelectorAll("#tpm .tr-pk"), m = 0;
  els.forEach(function(el){ var hit = !q || el.dataset.q.indexOf(q) >= 0; el.hidden = !hit; if(hit) m++ });
  var n = document.getElementById("tpk-n"); if(n) n.textContent = tplFill(tplA().pickCount, { n: els.length, m: m });
  var none = document.getElementById("tpk-none"); if(none) none.hidden = m > 0;
}
/* ── 자세히 보기 창 ── */
function tplDlgHtml(){
  if(ui.tplApply) return tplApplyHtml();
  if(ui.tplPick && !ui.tplOpen) return tplPickHtml();
  var o = ui.tplOpen && tplOpt(ui.tplOpen); if(!o) return "";
  var w = tplW(), st = o.story, sc = o.script, fr = ui.tplFor;
  function list(title, arr){ return arr && arr.length ? "<h4>" + esc(title || "") + "</h4><ul>" + arr.map(function(x){ return "<li>" + esc(x) + "</li>" }).join("") + "</ul>" : "" }
  var adapt = Object.keys(o.adapt || {});
  return "<div class=\"setm-bg\" data-act=\"tplclose\"></div><div class=\"tpm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(o.name) + "\">" +
    "<div class=\"tpm-h\"><b>" + esc(o.name) + "</b><span class=\"tr-tag\">" + esc(o.has || "") + "</span><button class=\"setm-x\" data-act=\"tplclose\" aria-label=\"" + esc(w.close || "") + "\">✕</button></div><div class=\"tpm-c\" id=\"tpm-c\">" +
    (fr && tplReady() ? "<div class=\"acts\"><button class=\"btn primary\" data-act=\"tplapply\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(fr.key) + "\" data-label=\"" + esc(fr.title) + "\">" + esc(tplA().open || "") + "</button></div>" : "") +
    (o.frames && o.frames.length ? "<div class=\"tr-frames\">" + o.frames.map(function(f){ return "<img src=\"" + esc(f) + "\" alt=\"\" loading=\"lazy\">" }).join("") + "</div>" : "") +
    (o.media ? "<p class=\"muted\">" + esc(o.media) + "</p>" : "") + (o.intro ? "<p>" + esc(o.intro) + "</p>" : "") +
    "<p class=\"tr-origin\">" + tplOriginHtml(o, true) + "</p>" +
    tplUseHtml(o.use, w) +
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
function tplOpenNow(){ return !!((ui.tplOpen && tplOpt(ui.tplOpen)) || ui.tplApply || ui.tplPick) }
function tplRender(){
  var el = document.getElementById("tpm"); if(!el){ el = document.createElement("div"); el.id = "tpm"; document.body.appendChild(el) }
  var id = ui.tplApply ? "a:" + ui.tplApply.id : ui.tplOpen ? "o:" + ui.tplOpen : ui.tplPick ? "p:" + ui.tplPick.key : "";
  var keep = (document.getElementById("tpm-c") || {}).scrollTop || 0, same = el.dataset.id === id;
  var q = (document.getElementById("tpk-q") || {}).value || "";
  var mi = document.getElementById("tpa-prompt"), mf = mi && document.activeElement === mi ? [mi.selectionStart, mi.selectionEnd] : null;
  if(mi && ui.tplApply && same) ui.tplApply.prompt = mi.value;   // 맥 자료가 와서 다시 그려도 쓰던 섞는 말 그대로
  el.innerHTML = tplDlgHtml(); el.dataset.id = id;
  var mi2 = document.getElementById("tpa-prompt"); if(mi2 && mf && same){ mi2.focus(); try { mi2.setSelectionRange(mf[0], mf[1]) } catch(e){} }
  var c = document.getElementById("tpm-c"); if(c && same) c.scrollTop = keep;   // 맥 자료가 와서 다시 그려도 보던 자리 그대로
  var qi = document.getElementById("tpk-q"); if(qi && same && q){ qi.value = q; tplFilter(q) }
  document.documentElement.classList.toggle("setm-open", !!(ui.set || tplOpenNow()));
}
function tplAct(name, el){
  if(!/^tpl/.test(name)) return false;
  var pi = document.getElementById("tpa-prompt"); if(pi && ui.tplApply) ui.tplApply.prompt = pi.value;   // 다시 그리기 전에 쓰던 섞는 말을 잡아 둔다
  var a = tplA();
  if(name === "tplopen"){ ui.tplOpen = el.dataset.id; ui.tplFor = el.dataset.key ? { key: el.dataset.key, title: el.dataset.label || el.dataset.key } : null; ui.tplApply = null; tplRender(); return true }
  if(name === "tplclose"){
    if(ui.tplOpen && (ui.tplPick || ui.tplApply)){ ui.tplOpen = null; tplRender(); return true }   // 고르기 창에서 연 자세히 보기는 고르기 창으로
    ui.tplOpen = null; ui.tplApply = null; ui.tplPick = null; ui.tplFor = null; tplRender(); return true }
  if(name === "tplapply"){ tplApplyStart(el.dataset.id, el.dataset.key, el.dataset.label); return true }
  if(name === "tplpick"){ ui.tplPick = { key: el.dataset.key, title: el.dataset.label || el.dataset.key }; ui.tplOpen = null; ui.tplApply = null; tplRender(); setTimeout(function(){ var q = document.getElementById("tpk-q"); if(q) q.focus() }, 0); return true }
  if(name === "tplmode" && ui.tplApply){ var st = ui.tplApply, o = tplOpt(st.id);
    if(st.mode !== "detail" && st.mode !== "mix" && o){ var p0 = tplPicked(o, st); st.on = {}; Object.keys(p0).forEach(function(l){ st.on[l] = true }) }   // 방법을 바꾸면 지금 고른 층에서 시작
    st.mode = el.dataset.m; tplRender(); return true }
  if(name === "tpllayer" && ui.tplApply){ var l = el.dataset.l; ui.tplApply.on[l] = !ui.tplApply.on[l]; tplRender(); return true }
  if(name === "tplsub" && ui.tplApply){ var sl = el.dataset.l, s = el.dataset.s, arr = (ui.tplApply.subs[sl] || []).slice(), i = arr.indexOf(s);
    if(i >= 0) arr.splice(i, 1); else arr.push(s); ui.tplApply.subs[sl] = arr; tplRender(); return true }
  if(name === "tplsave"){ tplApplySave(); return true }
  if(name === "tplpromptoff"){   // 섞는 말만 지우기 — 고른 층은 그대로 · 되돌리기
    if(!SETS_LIVE){ toast(a.notReady || ""); return true }
    var allP = Object.assign({}, (SETS[cur] || {}).tplApply || {}), kp = el.dataset.key, oneP = Object.assign({}, allP[kp] || {}), was = oneP.prompt;
    if(!was) return true;
    oneP.prompt = ""; oneP.at = new Date().toISOString();
    if(!Object.keys(oneP.layers || {}).length) delete allP[kp]; else allP[kp] = oneP;
    setS({ tplApply: allP });
    toast(tplT("promptOffDone", "섞는 말을 지웠어요 — 고른 템플릿은 그대로예요"), { label: "되돌리기", run: function(){ var b = Object.assign({}, (SETS[cur] || {}).tplApply || {}), o3 = Object.assign({ layers: {}, title: kp }, b[kp] || {}); o3.prompt = was; b[kp] = o3; setS({ tplApply: b }) } });
    return true }
  if(name === "tpllayeroff" || name === "tplclear"){
    if(!SETS_LIVE){ toast(a.notReady || ""); return true }
    var all = Object.assign({}, (SETS[cur] || {}).tplApply || {}), k = el.dataset.key;
    if(name === "tplclear"){ if(!confirm(a.clearAsk || "")) return true; var before = all[k]; delete all[k]; setS({ tplApply: all });
      toast(a.cleared || "", { label: "되돌리기", run: function(){ var b = Object.assign({}, (SETS[cur] || {}).tplApply || {}); b[k] = before; setS({ tplApply: b }) } }); return true }
    var one = Object.assign({}, all[k] || {}), ls = Object.assign({}, one.layers || {}), L = tplLayer(el.dataset.l), old = ls[el.dataset.l];
    delete ls[el.dataset.l]; one.layers = ls; one.at = new Date().toISOString();
    if(!Object.keys(ls).length && !one.prompt) delete all[k]; else all[k] = one;
    setS({ tplApply: all });
    toast(tplFill(a.layerOffDone, { layer: L.name || el.dataset.l }), { label: "되돌리기", run: function(){ var b = Object.assign({}, (SETS[cur] || {}).tplApply || {}), o2 = Object.assign({ layers: {}, prompt: "", title: k }, b[k] || {}); o2.layers = Object.assign({}, o2.layers); o2.layers[el.dataset.l] = old; b[k] = o2; setS({ tplApply: b }) } });
    return true }
  return false;
}
