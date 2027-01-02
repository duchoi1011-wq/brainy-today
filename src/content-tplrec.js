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
/* ✏️ 구간 · 조합 직접 고치기 · 용도 이름 · 분류 탭 (2026-12-23 동욱 「구간마다 또는 탬플릿 조합은 좋은데 이거 수정이 안되는데? 내가지정하고 싶은 방향으로 수정이 안되는데?
   일부는 버튼으로 자세히 보기 버튼도 안되고 … 탬플릿에 대한 제목 부분들을 내가 바로 고르기 좋게 직관적으로 … 탭으로 분류별로 내가 지정해서 바로 분류 또는 즐겨찾기 등
   탭을 클릭해서 바로 내가 원하는 탬플릿 집어넣을수 있도록」):
   - 자세히 보기가 안 되던 까닭: ✂️ 구간 추천은 색감·자막·소리·썸네일 템플릿(borrows)도 가리키는데 고를 거리(options)엔 대본·연출만 있어 그 칸이 누를 수 없는 글이었다
     (12-23 자료 구간 72개 중 42개). tplInfo(id) 가 options 에 없으면 borrows 로 자세히 보기를 만든다. 창은 쌓인다(자세히 > 고르기 > 적용·구간·조합 창) — 닫으면 밑 창으로.
   - 단추 이름은 tr-* — 예전 tpl* 이름이 설정 「템플릿」(content-design.js tplsave · tplapply · tpldel)과 겹쳐 그쪽 단추를 가로채던 것도 함께 풀림.
   - 저장은 같은 칸 ct.set tplApply[대본 열쇠]에 더한다: 구간 parts [{part, id, name, what, how}] · 조합 combo {script, story, layers, dir}.
     조합이 고른 층은 layers 에 그대로 들어가 촬영실 🧩 3순위로 · 구간과 조합 방향은 믹서 plan_link.pick_prompt 가 「촬영 준비 만들기」에 넘긴다.
     추천 구간은 📌 저장한 것만 넘어간다(💡 추천은 보기만).
   - 이름은 용도 먼저(「채널 · 설명 (곁들임)」의 설명) + 내가 붙인 이름. ⭐ 즐겨찾기 · 🏷 내 분류 · 이름은 브랜드 공통 ct.set/_tplLib {names, fav, cats:[{id,name}], catOf:{템플릿:[분류]}}.
     고르기 창 탭(⭐ · 전체 · 🏷 내 분류 · 종류)을 누르고 「＋ 넣기」 한 번이면 바로 들어간다(되돌리기). */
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
function tplBtn(act, label, data, cls, extra){   // 단추 한 개 — data {key: 값} → data-key="값"
  return "<button class=\"btn sm" + (cls ? " " + cls : "") + "\" data-act=\"" + act + "\"" + Object.keys(data || {}).map(function(k){ return data[k] == null ? "" : " data-" + k + "=\"" + esc(data[k]) + "\"" }).join("") + (extra || "") + ">" + esc(label) + "</button>";
}
/* 템플릿 하나 — 고를 거리(options)에 없으면 구간 몫(borrows)으로 자세히 보기를 만든다 (색감·자막·소리·썸네일 …) */
function tplInfo(id){
  var o = tplOpt(id); if(o) return o;
  var bs = ((tplDoc() || {}).borrows || []).filter(function(b){ return b.tid === id }); if(!bs.length) return null;
  var b = bs[0];
  return { id: id, name: b.name || id, has: b.kind || "", frames: b.frame ? [b.frame] : [], url: tplHttp(b.src) ? b.src : "", borrowOnly: true, layers: {}, videoType: b.videoType,
    use: { fits: "", role: b.role || [], stage: b.stage || [], borrow: bs.map(function(x){ return { part: x.part, what: x.what, how: x.how } }) } };
}
function tplAll(){   // 창고 전체 — 대본·연출 거리 먼저, 그다음 구간 몫만 있는 템플릿
  var d = tplDoc() || {}, seen = {}, out = [];
  (d.options || []).forEach(function(o){ seen[o.id] = 1; out.push(o) });
  (d.borrows || []).forEach(function(b){ if(!seen[b.tid]){ seen[b.tid] = 1; var o = tplInfo(b.tid); if(o) out.push(o) } });
  return out;
}
/* ── 이름 · 즐겨찾기 · 내 분류 (브랜드 공통 ct.set/_tplLib) ── */
function tplLib(){ return SETS._tplLib || {} }
function tplLibSave(patch){
  if(!SETS_LIVE){ toast(tplT("notReady", "서버 값을 받는 중이에요 — 잠시 뒤 다시 눌러 주세요")); return false }
  SETS._tplLib = Object.assign({}, tplLib(), patch, { updatedAt: new Date().toISOString() }); saveSet("_tplLib"); render(); return true;
}
function tplNm(o){   // 화면 이름 — 내가 붙인 이름 > 용도(「채널 · 설명 (곁들임)」의 설명)
  var my = String((tplLib().names || {})[o.id] || "").trim(), n = String(o.name || o.id || ""), m = /^(.{1,40}?)\s·\s(.+)$/.exec(n), who = m ? m[1] : "", body = m ? m[2] : n, extra = "";
  var pm = /^(.+?)\s*\(([^()]*)\)\s*$/.exec(body); if(pm){ body = pm[1]; extra = pm[2] }
  return { title: my || body, who: who, extra: extra, full: n, mine: !!my };
}
function tplName(o){ return o ? tplNm(o).title : "" }
function tplSubline(o){   // 이름 밑 한 줄 — 누구 것 · 종류 · 담긴 층 (내 이름을 붙였으면 원래 이름)
  var n = tplNm(o), ls = Object.keys(o.layers || {}).map(function(l){ return tplLayer(l).short || tplLayer(l).name || l });
  if(o.part) return [n.mine ? tplT("origName", "원래") + ": " + n.full : n.who, "🧩 " + o.part].filter(Boolean).join(" · ");
  return [n.mine ? tplT("origName", "원래") + ": " + n.full : n.who, o.has].concat(ls.length && ls.join("·") !== o.has ? [ls.join("·")] : []).filter(Boolean).join(" · ");   // 「대본 · 대본」처럼 겹치면 한 번만
}
function tplFits(o){ var f = String((o.use || {}).fits || "").trim(); return f ? tplT("fitsPre", "언제: ") + (f.length > 70 ? f.slice(0, 68) + "…" : f) : "" }
function tplCats(){ return (tplLib().cats || []).filter(function(c){ return c && c.id && c.name }) }
function tplIsFav(id){ return !!(tplLib().fav || {})[id] }
function tplCatOf(id){ return (tplLib().catOf || {})[id] || [] }
function tplKind(o){ return o.has || tplT("kindNone", "기타") }
/* ── 🗂 조직도 분류 — 대본(종류별 · 시작하는 말별) · 연출 · 🧩 효과 부품 … (2027-01-02 동욱 「대본 분류 별, 연출별 … 조직도 있게」 · 「기획앱에서 … 열어서 지정해서 할수 있게」).
   나누는 곳은 믹서 tools/tpl_tree.py 한 곳(믹서 창고 · 관제 창고와 같음) → words.tree [{id, name, icon, use, kids:[{id, name, icon, group, ids}]}]. 탭 id 는 "g:" + 가지/분류 id.
   자료가 아직 없으면(옛 판) 예전 종류 탭(k:)을 그대로 쓴다.
   🧩 효과 부품(o.part = 항목)은 장면 하나에 얹는 효과라 대본 전체엔 안 넣고 ✂️ 구간에 넣는다 */
function tplTree(){ var t = tplW().tree; return Array.isArray(t) ? t : [] }
function tplBranch(id){
  var g = tplTree().filter(function(x){ return id === x.id || id.indexOf(x.id + "/") === 0 })[0]; if(!g) return null;
  var k = g.kids.filter(function(x){ return x.id === id })[0]; if(!k && id !== g.id) return null;
  var ids = {}; (k ? [k] : g.kids).forEach(function(x){ x.ids.forEach(function(i){ ids[i] = 1 }) });
  return { g: g, k: k || null, ids: ids };
}
function tplBranchN(id, list){ var b = tplBranch(id); return b ? list.filter(function(o){ return b.ids[o.id] }).length : 0 }
function tplIsTree(tab){ return String(tab || "").indexOf("g:") === 0 }
function tplTreeRow(list, tab){
  var tree = tplTree(); if(!tree.length) return "";
  var at = tplIsTree(tab) ? tplBranch(tab.slice(2)) : null;
  function chip(id, name, n, on, cls){ return "<button class=\"chip" + (on ? " on" : "") + (cls || "") + "\" aria-pressed=\"" + !!on + "\" data-act=\"tr-tab\" data-t=\"g:" + esc(id) + "\">" + esc(name) + " <small>" + n + "</small></button>" }
  function nm(x){ return (x.icon ? x.icon + " " : "") + x.name }
  var top = tree.map(function(g){ var n = tplBranchN(g.id, list); return n ? chip(g.id, nm(g), n, at && at.g === g) : "" }).join("");
  if(!top) return "";
  var subs = []; if(at) at.g.kids.forEach(function(k){ if(subs.indexOf(k.group || "") < 0) subs.push(k.group || "") });
  return "<div class=\"tr-tree\" role=\"group\" aria-label=\"" + esc(tplT("treeLabel", "🗂 분류로 보기")) + "\"><small>" + esc(tplT("treeLabel", "🗂 분류로 보기")) + "</small><div class=\"tr-trow\">" + top + "</div>" +
    subs.map(function(s){ var row = at.g.kids.filter(function(k){ return (k.group || "") === s }).map(function(k){ var n = tplBranchN(k.id, list); return n ? chip(k.id, nm(k), n, at.k === k) : "" }).join("");
      return row ? "<div class=\"tr-trow kid\">" + (s ? "<small>" + esc(s) + "</small>" : "") + row + "</div>" : "" }).join("") + "</div>";
}
function tplTabs(list){
  var kinds = {}; list.forEach(function(o){ var k = tplKind(o); kinds[k] = (kinds[k] || 0) + 1 });
  var tabs = [{ id: "fav", name: tplT("tabFav", "⭐ 즐겨찾기"), n: list.filter(function(o){ return tplIsFav(o.id) }).length }, { id: "all", name: tplT("tabAll", "전체"), n: list.length }];
  tplCats().forEach(function(c){ tabs.push({ id: "c:" + c.id, name: "🏷 " + c.name, n: list.filter(function(o){ return tplCatOf(o.id).indexOf(c.id) >= 0 }).length }) });
  if(!tplTree().length) Object.keys(kinds).sort(function(a, b){ return kinds[b] - kinds[a] }).forEach(function(k){ tabs.push({ id: "k:" + k, name: k, n: kinds[k] }) });
  return tabs;
}
function tplInTab(o, tab){
  if(tab === "fav") return tplIsFav(o.id);
  if(tab.indexOf("c:") === 0) return tplCatOf(o.id).indexOf(tab.slice(2)) >= 0;
  if(tab.indexOf("k:") === 0) return tplKind(o) === tab.slice(2);
  if(tplIsTree(tab)){ var b = tplBranch(tab.slice(2)); return !!b && !!b.ids[o.id] }
  return true;
}
/* 이름 바꾸기 칸 · 분류 넣기 칩 — 고르기 창 줄과 자세히 보기 머리에서 같이 쓴다 */
function tplRnHtml(o, n){   // n — 이름 셈을 따로 할 때 (🎬 연출 유형 {title, full, mine})
  if(ui.tplRn !== o.id) return "";
  n = n || tplNm(o);
  return "<div class=\"tr-rn\"><label><small>" + esc(tplT("rnLabel", "내가 부를 이름 (비우면 원래 이름)")) + "</small><input id=\"tpl-rn\" type=\"text\" maxlength=\"40\" value=\"" + esc(ui.tplRnDraft != null ? ui.tplRnDraft : (n.mine ? n.title : "")) + "\" placeholder=\"" + esc(n.mine ? n.full : n.title) + "\" oninput=\"ui.tplRnDraft=this.value\"></label>" +
    "<span class=\"tr-acts\">" + tplBtn("tr-rnsave", tplT("rnSave", "이름 저장"), { id: o.id }, "primary") + (n.mine ? tplBtn("tr-rnreset", tplT("rnReset", "원래 이름으로"), { id: o.id }) : "") + tplBtn("tr-rncancel", tplT("cancel", "취소"), {}) + "</span></div>";
}
function tplCatHtml(o){
  if(ui.tplCatFor !== o.id) return "";
  var cs = tplCats(), mine = tplCatOf(o.id);
  return "<div class=\"tr-catpick\"><small>" + esc(tplT("catPickHelp", "넣을 분류를 누르세요 (여러 개 가능)")) + "</small><span class=\"tr-chips\">" + cs.map(function(c){ var on = mine.indexOf(c.id) >= 0;
      return "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tr-catset\" data-id=\"" + esc(o.id) + "\" data-c=\"" + esc(c.id) + "\">" + esc(c.name) + "</button>" }).join("") +
    "</span>" + (cs.length ? "" : "<small class=\"muted\">" + esc(tplT("catNone", "아직 분류가 없어요 — 위 「＋ 분류」로 먼저 만들어요")) + "</small>") + tplBtn("tr-catclose", tplT("done", "다 했어요"), {}) + "</div>";
}
function tplLibBtns(o, label){   // ☆ · 🏷 · ✏️ — 이름을 고르고 정리하는 단추 (label — 읽어 주는 이름을 따로 줄 때)
  var fav = tplIsFav(o.id), nm = label || tplName(o);
  return "<button class=\"btn sm tr-ico" + (fav ? " on" : "") + "\" data-act=\"tr-fav\" data-id=\"" + esc(o.id) + "\" aria-pressed=\"" + fav + "\" aria-label=\"" + esc(nm + " " + (fav ? tplT("favOff", "즐겨찾기 빼기") : tplT("favOn", "즐겨찾기"))) + "\" title=\"" + esc(fav ? tplT("favOff", "즐겨찾기 빼기") : tplT("favOn", "즐겨찾기")) + "\">" + (fav ? "⭐" : "☆") + "</button>" +
    "<button class=\"btn sm tr-ico\" data-act=\"tr-catfor\" data-id=\"" + esc(o.id) + "\" aria-label=\"" + esc(nm + " " + tplT("catTo", "분류에 넣기")) + "\" title=\"" + esc(tplT("catTo", "분류에 넣기")) + "\">🏷" + (tplCatOf(o.id).length ? "<small>" + tplCatOf(o.id).length + "</small>" : "") + "</button>" +
    "<button class=\"btn sm tr-ico\" data-act=\"tr-rn\" data-id=\"" + esc(o.id) + "\" aria-label=\"" + esc(nm + " " + tplT("rename", "이름 바꾸기")) + "\" title=\"" + esc(tplT("rename", "이름 바꾸기")) + "\">✏️</button>";
}

/* 이 브랜드가 촬영실 채널과 이어져 있나 — true · false · null(모름: 자료 전). ct.data/tpl 이 brands(연결된 브랜드 id)를 주면 그걸, 아니면 recs 열쇠(연결된 브랜드 대본마다 생김)로 */
function tplLinked(b){
  var d = tplDoc(); if(!d) return null;
  if(Array.isArray(d.brands)) return d.brands.indexOf(b) >= 0;
  var ks = Object.keys(d.recs || {}); if(!ks.length) return null;
  return ks.some(function(k){ return k.indexOf(b + "/") === 0 });
}
function tplUnlinkedHtml(){ return tplLinked(cur) === false ? "<p class=\"warn tr-unlinked\">" + esc(tplT("unlinked", "이 브랜드는 아직 촬영실 채널과 이어져 있지 않아요 — ✅ 컨펌해도 촬영실로 자동으로 가지 않고, 여기서 고른 템플릿은 기획 앱에만 남아요. (채널 연결은 편집 믹서 채널 설정에서)")) + "</p>" : "" }
function tplReady(){ return !!(tplA().open && tplLayers().length) }   // 맥 tpl_media 가 새 추천 자료(원본 종류·층·적용 말)를 올리기 전(절약 모드 등)엔 예전 화면 그대로 — 빈 단추를 보이지 않게
/* ── 그림 — 받아 둔 그림 › 원본이 공개 유튜브 영상이면 그 썸네일 › 빈 칸. 그림을 못 받으면(링크 만료 등) 유튜브 썸네일로, 그것도 안 되면 빈 칸
   (2026-12-25 동욱 「왜 보는 섬네일이 안보이냐」 — 「정리」 구간 고르기 창에서 뷰트랩 썸네일 49장이 원본 주소만 있고 그림 0장이었다). 같은 규칙: 믹서 app/js/yt.js picSrc */
function tplYt(u){ var m = String(u || "").match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/); return m && /^https?:\/\/([\w-]+\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//.test(String(u)) ? m[1] : "" }
function tplSrcUrl(o){ var g = (o || {}).origin || {}; return tplHttp((o || {}).url) ? o.url : tplHttp(g.url) ? g.url : "" }
function tplYtPic(o){ var y = tplYt(tplSrcUrl(o)); return y ? "https://i.ytimg.com/vi/" + y + "/mqdefault.jpg" : "" }
/* 그림이 없거나 못 받으면 아이콘만 두지 않고 쓸모 있는 한두 줄(종류 · 원본 보는 곳)을 둔다 (2026-12-25 검수 「사진이 깨지면 가위 또는 빈칸」) — note 는 줄 목록 */
function tplNoPic(cls, empty, note){ return "<span class=\"tr-thumb none" + (cls || "") + "\" aria-hidden=\"true\"><i>" + esc(empty || "🖼") + "</i>" + [].concat(note || []).filter(Boolean).map(function(x){ return "<small>" + esc(x) + "</small>" }).join("") + "</span>" }
function tplImg(src, alt, cls, empty, note){   // alt — 그림을 못 받을 때 한 번 더 해 볼 주소(원본 유튜브 썸네일)
  if(!src){ src = alt; alt = "" }
  if(!src) return tplNoPic(cls, empty, note);
  return "<img class=\"tr-thumb" + (cls || "") + "\" src=\"" + esc(src) + "\" alt=\"\" loading=\"lazy\" data-e=\"" + esc(empty) + "\" data-n=\"" + esc([].concat(note || []).filter(Boolean).join("\n")) + "\"" + (alt && alt !== src ? " data-alt=\"" + esc(alt) + "\"" : "") + " onerror=\"tplImgFail(this)\">";
}
function tplImgFail(img){
  var alt = img.getAttribute("data-alt");
  if(alt){ img.removeAttribute("data-alt"); img.src = alt; return }
  var e = img.getAttribute("data-e") || "", n = img.getAttribute("data-n") || "";
  if(!e && !n){ if(img.remove) img.remove(); return }   // 여러 장 중 뒤 그림 — 빈 칸 대신 뺀다
  var box = document.createElement("span"); box.innerHTML = tplNoPic(String(img.className || "").replace(/\btr-thumb\b/, "").replace(/^\s*/, " ").replace(/^ $/, ""), e, n.split("\n"));
  if(img.replaceWith && box.firstChild) img.replaceWith(box.firstChild);
}
function tplPicNote(o){ return [tplKind(o || {}), tplSrcUrl(o) ? tplT("noPicSrc", "원본은 자세히 보기") : tplT("noPicNone", "그림 없는 틀")] }
function tplPicDetNote(o){ return [tplT("noPicDet", "그림을 못 받았어요"), tplSrcUrl(o) ? tplT("noPicDetSrc", "아래 원본 링크에서 영상을 보세요") : tplT("noPicDetNone", "원본 기록이 없어요 — 아래 설명으로 골라요")] }
function tplThumb(o, cls){ return tplImg((o.frames || [])[0], tplYtPic(o), cls, o.story ? "🎬" : o.borrowOnly ? "✂️" : "✍️", tplPicNote(o)) }
/* ── 🎬 영상 유형 — 광고·다큐·예능 …으로 바로 좁히기 (2026-12-25 동욱 「연출 이러고 어떤 광고 다큐 예능 뭐이런식으로 구분을 만들어서 쉽게 템플릿 지절하게」).
   정본은 편집 믹서 data/recipe.json videoTypes(촬영실 「영상 유형별 템플릿」 · 창고 「영상 유형」과 같은 목록) — 맥이 템플릿마다 videoType(창고에서 직접 고른 값 › 기본 목록 ›
   낱말 어림, tools/shoot_recipe.py video_type_of)과 목록 words.videoTypes 를 올린다. 아직 안 올렸으면(절약 모드 · 옛 자료) 아래 같은 목록 · 낱말로 화면에서 어림한다. */
var TPL_VT_FB = [
  { id: "promotion", name: "광고·홍보", icon: "📣", words: ["광고", "홍보", "행사", "제품", "서비스", "브랜드", "가입", "판매", "상품", "할인", "구매", "캠페인", "런칭", "출시", "쇼핑", "스토어", "매장", "업체", "이벤트", "가격", "고객", "창업"] },
  { id: "docu", name: "다큐·기록", icon: "🎥", words: ["다큐", "기록", "현장", "도전기", "일차", "일주일", "30일", "과정", "관찰", "브이로그", "vlog", "일상", "하루", "여정", "탐방", "르포", "취재", "사연", "여행", "풍경", "장소", "변화", "한 해", "돌아보"] },
  { id: "entertainment", name: "예능·도전", icon: "😂", words: ["예능", "도전", "미션", "리액션", "게임", "코믹", "웃음", "카운트다운", "추리", "몰래", "상금", "탈락", "챌린지", "밈", "반응", "캐릭터", "만화"] },
  { id: "information", name: "정보·해설", icon: "📚", words: ["해설", "원리", "설명", "정보", "지도", "뉴스", "연표", "과학", "원인", "기준", "이유", "통념", "사실"] },
  { id: "tutorial", name: "교육·튜토리얼", icon: "🧑‍🏫", words: ["튜토리얼", "가이드", "단계", "따라", "강의", "방법", "팁", "노하우", "설정", "입문", "초보", "만드는 법", "하는 법", "레시피", "요리", "실습", "시연"] },
  { id: "review", name: "후기·비교", icon: "🔍", words: ["비교", "후기", "리뷰", "티어", "평가", "랭킹", "순위", "전후", "블라인드", "점수", "사용기", "검증", "테스트", "등급", "성적표", "차이"] },
  { id: "talk", name: "토크·에세이", icon: "🎙", words: ["토크", "에세이", "생각", "고백", "혼잣말", "한마디", "연설", "강연", "인터뷰", "대화", "말하는", "이야기", "내레이션", "독백", "시선", "카메라 앞", "칼럼", "편지", "독자"] }];
function tplVts(){ var v = tplW().videoTypes; return Array.isArray(v) && v.length ? v : TPL_VT_FB }
function tplVtOf(o){
  if(!o) return "";
  if(typeof o.videoType === "string") return o.videoType;   // 맥이 정한 값 (빈 글 = 미분류)
  if(o._vt != null) return o._vt;
  var t = [o.name, o.has, o.intro, o.media, (o.use || {}).fits, (o.script || {}).flow, (o.story || {}).typeName].concat(((o.use || {}).borrow || []).map(function(b){ return (b.part || "") + " " + (b.what || "") })).join(" ").toLowerCase();
  var best = "", top = 0;
  TPL_VT_FB.forEach(function(g){ var n = g.words.filter(function(w){ return t.indexOf(w.toLowerCase()) >= 0 }).length; if(n > top){ best = g.id; top = n } });
  try { o._vt = best } catch(e){}
  return best;
}
function tplVtName(id){ var g = tplVts().filter(function(x){ return x.id === id })[0]; return g ? (g.icon ? g.icon + " " : "") + g.name : tplT("vtNone", "미분류") }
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
function tplEmpty(one){ return !one || (!Object.keys(one.layers || {}).length && !String(one.prompt || "").trim() && !(one.parts || []).length && !one.combo && !tplMatHas(one.material)) }
function tplCanon(v){ return v && typeof v === "object" ? (Array.isArray(v) ? "[" + v.map(tplCanon).join(",") + "]" : "{" + Object.keys(v).sort().filter(function(k){ return v[k] !== undefined }).map(function(k){ return JSON.stringify(k) + ":" + tplCanon(v[k]) }).join(",") + "}") : JSON.stringify(v === undefined ? null : v) }
function tplSameJ(a, b){ return tplCanon(a == null ? null : a) === tplCanon(b == null ? null : b) }   // 열쇠 차례와 상관없이 같은 값인가 (서버를 한 바퀴 돌아온 값과 견줄 때)
function tplMatHas(m){ return !!(m && (String(m.text || "").trim() || (m.picks || []).length)) }   // 📚 내 소재 (🎛 워크플로우 content-tplflow.js) — 이것만 있어도 적용이 남는다
/* 대본 하나의 적용 칸을 바꿔 저장 — fn(복사본) 이 고친다 · 비면 대본째 빠짐 · msg 가 있으면 되돌리기 (전 값 통째로) */
function tplEntrySave(key, title, fn, msg){
  if(!SETS_LIVE){ toast(tplT("notReady", "서버 값을 받는 중이에요 — 잠시 뒤 다시 눌러 주세요")); return false }   // 서버 값을 읽기 전엔 통째 저장하지 않는다 (앱 규칙 만들 때 19)
  var all = Object.assign({}, (SETS[cur] || {}).tplApply || {}), before = all[key], one = JSON.parse(JSON.stringify(before || { layers: {}, prompt: "", title: title || key })), br = cur;
  one = fn(one) || one; one.at = new Date().toISOString(); if(title) one.title = title;
  if(tplEmpty(one)) delete all[key]; else all[key] = one;
  var after = all[key];
  setS({ tplApply: all });
  if(msg) toast(msg, { label: "되돌리기", run: function(){   // 되돌리기 — 그 사이 브랜드가 바뀌었거나 다른 곳에서 같은 대본 값이 바뀌었으면 덮지 않는다 (2026-12-28 검수)
    if(cur !== br){ toast(tplT("undoBrand", "브랜드가 바뀌어 되돌리지 않았어요 — 그 브랜드로 돌아가 다시 고쳐 주세요")); return }
    var b = Object.assign({}, (SETS[cur] || {}).tplApply || {});
    if(!tplSameJ(b[key], after)){ toast(tplT("undoStale", "그 사이 다른 곳에서 바뀌어 되돌리지 않았어요 — 지금 값을 확인해 주세요")); return }
    if(before) b[key] = before; else delete b[key]; setS({ tplApply: b }) } });
  return true;
}
/* 지금 이 대본에 적용해 둔 것 — 층마다 이름 · ✕ 이 층 빼기, 섞는 말, 쓰는 순서 */
function tplAppliedHtml(key, title){
  var a = tplA(), got = tplApplied(key), ls = got ? Object.keys(got.layers || {}) : [];
  var head = "<div class=\"tr-applied\" data-sk=\"" + esc(key) + "\"><b>" + esc(a.title || "") + "</b>";
  var pickBtn = tplBtn("tr-pick", a.pickOther || "", { key: key, label: title });
  if(tplEmpty(got)) return head + "<p class=\"lead\">" + esc(a.none || "") + "</p><div class=\"acts\">" + pickBtn + "</div></div>";
  var order = tplLayers().map(function(l){ return l.id }).filter(function(id){ return ls.indexOf(id) >= 0 }).concat(ls.filter(function(id){ return !tplLayers().some(function(l){ return l.id === id }) }));
  var more = [(got.parts || []).length ? tplFill(tplT("partsCount", "✂️ 구간 {n}곳"), { n: got.parts.length }) : "", got.combo ? tplT("comboSaved", "🧩 조합 저장됨") : "", tplMatHas(got.material) ? tplT("matSaved", "📚 소재 넣음") : ""].filter(Boolean);
  return head + (order.length ? "<ul class=\"tr-alist\">" + order.map(function(lid){
      var p = got.layers[lid] || {}, L = tplLayer(lid), o = tplOpt(p.id);
      var subs = (p.subs || []).map(function(s){ return ((L.subs || []).filter(function(x){ return x.id === s })[0] || {}).name || s });
      return "<li><span class=\"tr-ptag\">" + esc(L.name || lid) + "</span><span class=\"tr-aname\">" + (o ? "<button class=\"tr-link\" data-act=\"tr-open\" data-id=\"" + esc(o.id) + "\">" + esc(tplName(o)) + "</button>" : "<b>" + esc(p.name || p.id || "") + "</b>") +
        (subs.length ? "<small>" + esc((a.subsLabel || "") + ": " + subs.join(" · ")) + "</small>" : "") + (!o ? "<small class=\"warn\">" + esc(a.gone || "") + "</small>" : "") + "</span>" +
        (o ? tplBtn("tr-apply", a.edit || "", { id: o.id, key: key, label: title }) : "") +
        "<button class=\"btn sm\" data-act=\"tr-layeroff\" data-key=\"" + esc(key) + "\" data-l=\"" + esc(lid) + "\" aria-label=\"" + esc((L.name || lid) + " " + (a.layerOff || "")) + "\" title=\"" + esc(a.layerOff || "") + "\">✕</button></li>" }).join("") + "</ul>" : "") +
    (more.length ? "<p class=\"lead\">" + esc(more.join(" · ") + " — " + tplT("moreBelow", "아래 칸에서 고쳐요")) + "</p>" : "") +
    (got.prompt ? "<p class=\"tr-mix\"><small>" + esc(a.mixSaved || "") + "</small> " + esc(got.prompt) +
      " <button class=\"btn sm\" data-act=\"tr-promptoff\" data-key=\"" + esc(key) + "\" title=\"" + esc(tplT("promptOffHelp", "고른 템플릿은 두고 섞는 말만 지워요")) + "\">" + esc(tplT("promptOff", "✕ 섞는 말만 지우기")) + "</button></p>" : "") +
    "<p class=\"lead tr-order\">" + esc(a.order || "") + "</p>" +
    "<div class=\"acts\">" + pickBtn + tplBtn("tr-clear", a.clear || "", { key: key }) + "</div></div>";
}
/* ✂️ 구간마다 — 📌 저장한 구간 + 💡 아직 저장 안 한 추천(저장한 구간과 같은 구간이면 숨김) */
function tplRecParts(key){ return ((((tplDoc() || {}).recs || {})[cur + "/" + key]) || {}).parts || [] }
function tplBorrowOf(id, part){ var bs = ((tplDoc() || {}).borrows || []).filter(function(b){ return b.tid === id }); return bs.filter(function(b){ return b.part === part })[0] || bs[0] || {} }
/* 구간 하나의 연출을 대는 템플릿 — 더한 🎬 연출 템플릿 › (대본만이 아니면) 구간 템플릿 › 없음. 🎬 연출 유형(dir)은 이 템플릿 것이다 */
function tplDirSrc(st){ return st && st.story && st.story.id ? st.story.id : st && st.use !== "script" ? st.id || "" : "" }
function tplPartName(id, fb){ var o = tplInfo(id); return o ? tplName(o) : fb || id || "" }
function tplPartRow(p, key, title, s){
  var o = tplInfo(p.id), b = tplBorrowOf(p.id, p.part), nm = o ? tplName(o) : (p.name || b.name || p.id || "");
  var sy = p.story && p.story.id ? p.story : null, so = sy ? tplInfo(sy.id) : null, dsrc = tplInfo(tplDirSrc(p));
  var dd = dsrc && p.dir ? tplDirFind(dsrc, p.dir.key) : null, img = (dd && dd.frame) || b.frame || (o && (o.frames || [])[0]) || (!o && so && (so.frames || [])[0]);
  var pic = o || so, thumb = tplImg(img, tplYtPic(o || so || { url: b.src }), " sm", "🖼", pic ? tplPicNote(pic) : [b.kind || tplT("noPic", "그림 없음"), tplHttp(b.src) ? tplT("noPicSrcLink", "원본 링크 있음") : ""]);
  var at = s.saved ? { key: key, label: title, i: s.i } : { key: key, label: title, j: s.j };
  var who = [nm ? "📝 " + nm + (p.use === "script" ? " (" + tplT("useScriptShort", "대본만") + ")" : "") : "", sy ? "🎬 " + tplPartName(sy.id, sy.name) : "", dd || p.dir ? "🎞 " + (dd ? dd.title : p.dir.name) : ""].filter(Boolean);
  return "<div class=\"tr-part" + (s.saved ? " saved" : "") + "\"><span class=\"tr-pside\"><span class=\"tr-ptag\">" + esc(p.part || "—") + "</span><span class=\"pill\">" + esc(s.saved ? tplT("partSaved", "📌 저장됨") : tplT("partRec", "💡 추천")) + "</span></span>" +
    (pic ? "<button class=\"tr-pic\" data-act=\"tr-open\" data-id=\"" + esc(pic.id) + "\" aria-label=\"" + esc(tplName(pic) + " " + (tplW().detail || "자세히 보기")) + "\">" + thumb + "</button>" : thumb) +
    "<span class=\"tr-pbody\"><small>" + esc(who.length ? who.join(" + ") : tplT("partNoTpl", "템플릿 없이 방향만")) + "</small><b>" + esc(p.what || "") + "</b>" + (p.sayHow ? "<small>" + esc(tplT("sayHowPre", "대본 지시: ") + p.sayHow) + "</small>" : "") + (p.how ? "<small>" + esc(tplT("howPre", "방향: ") + p.how) + "</small>" : "") + (p.mat ? "<small>" + esc(tplT("matPre", "소재: ") + p.mat) + "</small>" : "") + "</span>" +
    "<span class=\"tr-acts\">" + (o ? tplBtn("tr-open", tplW().detail || "자세히 보기", { id: o.id }) : "") +
      (s.saved ? tplBtn("tr-partedit", tplT("partEdit", "✏️ 고치기"), at) + tplBtn("tr-partswap", tplT("partSwap", "🔄 템플릿 바꾸기"), at) +
          (sy ? tplBtn("tr-partstoryoff", tplT("partStoryOff", "✕ 연출 템플릿만 빼기"), at) : tplBtn("tr-partstoryadd", tplT("partStoryAdd", "🎬 연출 템플릿 추가"), at)) + tplBtn("tr-partoff", tplT("partOff", "✕ 해제"), at)
        : tplBtn("tr-partkeep", tplT("partKeep", "📌 이대로 저장"), at, "primary") + tplBtn("tr-partedit", tplT("partEditRec", "✏️ 바꿔서 저장"), at) + tplBtn("tr-partswap", tplT("partSwap", "🔄 템플릿 바꾸기"), at) +
          tplBtn("tr-partstoryadd", tplT("partStoryAdd", "🎬 연출 템플릿 추가"), at)) + "</span></div>";
}
function tplPartsHtml(key, title, rec){
  var got = tplApplied(key) || {}, saved = got.parts || [], taken = saved.map(function(p){ return p.part });
  var recs = rec.map(function(p, j){ return { p: p, j: j } }).filter(function(x){ return taken.indexOf(x.p.part) < 0 });
  if(!saved.length && !recs.length && !tplReady()) return "";
  var w = tplW();
  return "<h4>" + esc(w.parts || "✂️ 구간마다 이 부분은 이 템플릿") + "</h4><p class=\"lead\">" + esc(tplT("partsEditHelp", "구간(대상) · 템플릿 · 방향을 고쳐 📌 저장한 것만 이 대본에 쓰여요. 💡 추천은 저장하기 전까지 보기만이에요.")) + "</p>" +
    "<div class=\"tr-parts\">" + saved.map(function(p, i){ return tplPartRow(p, key, title, { saved: true, i: i }) }).concat(recs.map(function(x){ return tplPartRow(x.p, key, title, { saved: false, j: x.j }) })).join("") + "</div>" +
    "<div class=\"acts\">" + tplBtn("tr-partedit", tplT("partAdd", "＋ 구간 추가"), { key: key, label: title }) +
      (recs.length > 1 ? tplBtn("tr-partkeepall", tplFill(tplT("partKeepAll", "📌 추천 {n}곳 전부 저장"), { n: recs.length }), { key: key, label: title }) : "") +
      (saved.length ? tplBtn("tr-partsoff", tplT("partsOff", "✕ 저장한 구간 전부 해제"), { key: key, label: title }) : "") + "</div>";
}
/* 🧩 조합 — 📌 저장한 조합(고치기 · 해제) + 추천 조합(적용…) + 직접 조합 */
function tplHalf(o, label, extra){ return "<button class=\"tr-half\" data-act=\"tr-open\" data-id=\"" + esc(o.id) + "\"" + (extra || "") + ">" + tplThumb(o, " sm") + "<span><small>" + esc(label) + "</small><b>" + esc(tplName(o)) + "</b></span></button>" }
function tplCombosHtml(key, title, rec){
  var w = tplW(), ready = tplReady(), sv = (tplApplied(key) || {}).combo;
  var savedHtml = sv ? (function(){ var ca = tplInfo(sv.script), cb = tplInfo(sv.story);
    return "<div class=\"tr-combo saved\"><span class=\"pill\">" + esc(tplT("comboSavedTag", "📌 이 대본에 저장한 조합")) + "</span><div class=\"tr-pair\">" + (ca ? tplHalf(ca, w.comboScript || "대본") : "<span class=\"muted\">" + esc(tplT("comboNoScript", "대본 템플릿 없음")) + "</span>") + "<span class=\"tr-plus\">+</span>" +
      (cb ? tplHalf(cb, w.comboStory || "연출") : "<span class=\"muted\">" + esc(tplT("comboNoStory", "연출 템플릿 없음")) + "</span>") + "</div>" +
      "<small>" + esc(tplT("comboLayers", "쓰는 층") + ": " + (sv.layers || []).map(function(l){ return tplLayer(l).short || tplLayer(l).name || l }).join(" · ")) + "</small>" +
      (sv.dir ? "<small>" + esc(tplT("howPre", "방향: ") + sv.dir) + "</small>" : "") +
      "<span class=\"tr-acts\">" + tplBtn("tr-comboedit", tplT("comboEdit", "✏️ 조합 고치기"), { key: key, label: title, saved: 1 }) + tplBtn("tr-combooff", tplT("comboOff", "✕ 조합 해제"), { key: key, label: title }) + "</span></div>" })() : "";
  var recHtml = rec.map(function(c, ci){ var ca = tplOpt(c.script), cb = tplOpt(c.story); if(!ca || !cb) return "";
    return "<div class=\"tr-combo\"><div class=\"tr-pair\">" + tplHalf(ca, w.comboScript || "") + "<span class=\"tr-plus\">+</span>" + tplHalf(cb, w.comboStory || "") + "</div><small class=\"muted\">" + esc(c.why || "") + "</small>" +
      (ready ? "<span class=\"tr-acts\">" + tplBtn("tr-comboedit", tplT("comboUse", "📌 이 조합 적용…"), { key: key, label: title, c: ci }, sv ? "" : "primary") + "</span>" : "") + "</div>" }).join("");
  if(!savedHtml && !recHtml && !ready) return "";
  return "<h4>" + esc(w.combo || "🧩 이렇게 조합해 보세요") + "</h4>" + (ready ? "<p class=\"lead\">" + esc(tplT("comboHelp", "대본 템플릿 + 연출 템플릿을 바꾸고, 쓸 층(대상)과 섞는 방향을 정해 저장해요.")) + "</p>" : "") + savedHtml + recHtml +
    (ready ? "<div class=\"acts\">" + tplBtn("tr-comboedit", tplT("comboNew", "＋ 직접 조합 만들기"), { key: key, label: title }) + "</div>" : "");
}
function tplRecHtml(x){
  var d = tplDoc(); if(!d) return "";
  var key = x.rec || x.title, r = (d.recs || {})[cur + "/" + key], w = tplW(), a = tplA();
  var has = r && r.picks && r.picks.length, ready = tplReady();
  var got = tplApplied(key) || {};
  if(!has && !ready && !(got.parts || []).length && !got.combo) return "";
  var cards = has ? r.picks.map(function(p){ var o = tplOpt(p.id); if(!o) return "";
    var on = { id: o.id, key: key, label: x.title };
    return "<div class=\"tr-card" + (p.open ? " open" : "") + "\">" + (p.open ? "<small class=\"tr-opentag\" title=\"" + esc(w.openHelp || "") + "\">" + esc(w.openTag || "") + "</small>" : "") +
      "<button class=\"tr-pic\" data-act=\"tr-open\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(x.title) + "\" aria-label=\"" + esc(tplName(o) + " " + (w.detail || "")) + "\">" + tplThumb(o) + "</button>" +
      "<span class=\"tr-tag\">" + esc(o.has || "") + "</span><b class=\"tr-name\">" + esc(tplName(o)) + "</b><small class=\"tr-who\">" + esc(tplSubline(o)) + "</small>" +
      (tplFits(o) ? "<small class=\"tr-fits\">" + esc(tplFits(o)) + "</small>" : "") +
      (!(o.frames || []).length && o.script && o.script.flow ? "<small class=\"tr-flow\">" + esc(o.script.flow + (o.script.tone ? " · " + o.script.tone : "")) + "</small>" : "") + "<small>" + esc((p.why || []).join(" · ")) + "</small>" +
      tplOriginHtml(o) +
      "<span class=\"tr-acts\">" + tplBtn("tr-open", w.detail || "", on) + (ready ? tplBtn("tr-apply", a.open || "", on, "primary") : "") + "</span></div>" }).join("") : "";
  var scK = typeof scOpenKey === "function" ? scOpenKey(x, "t") : "", isOpen = typeof scOpenOn === "function" ? scOpenOn(x, "t", false) : false;   // 접힌 기본값 · 카드별 열림은 content-plan.js ui.scOpen
  return "<details class=\"tr-box sc-fold\" data-scopen=\"" + esc(scK) + "\"" + (isOpen ? " open" : "") + ">" + (typeof scFoldSum === "function" ? scFoldSum("🎯 템플릿 지정") : "<summary>🎯 템플릿 지정</summary>") + (ready ? tplAppliedHtml(key, x.title) : "") +
    (has ? "<p class=\"lead\">" + esc(w.planHelp || "") + "</p><div class=\"tr-row\">" + cards + "</div>" : "<p class=\"lead\">" + esc(a.noRec || "") + "</p>") +
    (function(lst){ return lst ? "<details class=\"tr-oldlist\"><summary>" + esc(tplT("oldList", "✂️ 구간 · 🧩 조합을 목록으로 하나씩 고치기")) + "</summary><p class=\"lead\">" + esc(tplT("oldListHelp", "같은 저장이에요 — 그림으로 고르고 소재 · 지시까지 한 번에 하려면 위 「🎛 템플릿 워크플로우」를 열어요.")) + "</p>" + lst + "</details>" : "" })(tplPartsHtml(key, x.title, has ? (r.parts || []) : []) + tplCombosHtml(key, x.title, has ? (r.combos || []) : [])) +   /* 🎛 워크플로우와 같은 일을 하는 예전 목록은 접어 둔다 (2026-12-28 「중복 줄이고」) */
    "<p class=\"lead tr-note\">" + esc(w.planTake || "") + "</p></details>";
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
function tplChangeLis(rows, nameOf){   // 미리보기 줄 — 적용 창 · 조합 창이 같이 쓴다
  var a = tplA(), allSubs = tplT("subsAll", "세부 전부");
  return rows.map(function(r){
    var L = tplLayer(r.l), sn = tplSubNames(r.l, r.subs);
    if(r.kind === "drop") return "<li class=\"tr-drop\"><b>" + esc(L.name || r.l) + "</b> <small class=\"tr-how warn\">" + esc(tplT("changeDrop", "빠짐 — 저장하면 이 대본 적용에서 빠져요")) + "</small> " + esc(tplName(tplInfo((r.old || {}).id)) || (r.old || {}).name || "") + "</li>";
    var how = r.kind === "swap" ? tplFill(a.changeSwap || "「{old}」 대신", { old: tplName(tplInfo((r.old || {}).id)) || (r.old || {}).name || (r.old || {}).id }) : r.kind === "new" ? a.changeNew || "새로"
      : r.kind === "subs" ? tplFill(tplT("changeSubs", "세부만 바뀜 (전: {old})"), { old: tplSubNames(r.l, (r.old || {}).subs).join(" · ") || allSubs }) : tplT("changeSame", "그대로 (바뀜 없음)");
    return "<li><b>" + esc(L.name || r.l) + "</b> " + (how ? "<small class=\"tr-how\">" + esc(how) + "</small> " : "") + "→ " + esc(nameOf(r)) + (sn.length ? " <small>(" + esc(sn.join(" · ")) + ")</small>" : r.l === "scene" && r.kind === "subs" ? " <small>(" + esc(allSubs) + ")</small>" : "") + "</li>" }).join("");
}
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
    return "<button class=\"chip" + (st.mode === m.id ? " on" : "") + "\" aria-pressed=\"" + (st.mode === m.id) + "\" data-act=\"tr-mode\" data-m=\"" + esc(m.id) + "\"" + (m.ok ? "" : " disabled title=\"" + esc(a.noMode || "") + "\"") + "><b>" + esc(m.name) + "</b><small>" + esc(m.help || "") + "</small></button>" }).join("");
  var pickable = st.mode === "detail" || st.mode === "mix";
  var rows = tplLayers().filter(function(l){ return (o.layers || {})[l.id] }).map(function(l){
    var on = picked.hasOwnProperty(l.id), say = (o.layers[l.id] || {}).say || "", avail = (o.layers[l.id] || {}).subs || [];
    var subs = st.mode === "detail" && on && l.id === "scene" && avail.length ? "<span class=\"tr-subs\"><small>" + esc(a.subsLabel || "") + "</small>" + (l.subs || []).filter(function(s){ return avail.indexOf(s.id) >= 0 }).map(function(s){
        var sOn = (st.subs[l.id] || []).indexOf(s.id) >= 0;
        return "<button class=\"chip" + (sOn ? " on" : "") + "\" aria-pressed=\"" + sOn + "\" data-act=\"tr-sub\" data-l=\"" + esc(l.id) + "\" data-s=\"" + esc(s.id) + "\">" + esc(s.name) + "</button>" }).join("") +
        "<small class=\"muted\">" + esc(!(st.subs[l.id] || []).length ? a.subsAll || "" : "") + "</small></span>" : "";
    return "<li class=\"tr-lrow" + (on ? " on" : "") + "\">" + (pickable ? "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tr-layer\" data-l=\"" + esc(l.id) + "\">" + esc(l.name) + "</button>" : "<span class=\"tr-ptag\">" + (on ? "✓ " : "") + esc(l.name) + "</span>") +
      "<span class=\"tr-say\">" + esc(say) + "</span>" + subs + "</li>" }).join("");
  var ch = tplChangeLis(tplChanges(o, st, got).rows, function(){ return tplName(o) });
  return "<div class=\"setm-bg\" data-act=\"tr-close\"></div><div class=\"tpm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(a.open + " " + tplName(o)) + "\">" +
    "<div class=\"tpm-h\"><b>" + esc(tplName(o)) + "</b><span class=\"tr-tag\">" + esc(o.has || "") + "</span><button class=\"setm-x\" data-act=\"tr-close\" aria-label=\"" + esc(w.close || "닫기") + "\">✕</button></div><div class=\"tpm-c\" id=\"tpm-c\">" +
    "<div class=\"tr-ahead\">" + tplThumb(o, " sm") + "<span><small class=\"muted\">" + esc(tplSubline(o)) + "</small>" + tplOriginHtml(o, true) + tplBtn("tr-open", w.detail || "자세히 보기", { id: o.id }) + "</span></div>" +
    "<h4>" + esc(a.modesTitle || "") + "</h4><div class=\"tr-modes\">" + modes + "</div>" +
    "<ul class=\"tr-lrows\">" + rows + "</ul>" +
    (st.mode === "mix" ? "<label class=\"tr-mixl\"><b>" + esc(a.mixLabel || "") + "</b><textarea id=\"tpa-prompt\" rows=\"3\" maxlength=\"2000\" oninput=\"tplMixInput(this.value)\" placeholder=\"" + esc(a.mixPh || "") + "\">" + esc(st.prompt || "") + "</textarea></label>" : "") +
    "<div class=\"tr-prev\"><h4>" + esc(a.target || "") + "</h4><p>" + esc(tplFill(a.targetText, { title: st.title, conf: tplLinked(cur) === false ? tplT("confUnlinked", "이 브랜드는 촬영실 채널과 이어져 있지 않아 ✅ 컨펌해도 촬영실로 자동으로 가지 않아요 — 여기 저장만 돼요.") : conf ? a.confYes : a.confNo })) + "</p>" +
    "<h4>" + esc(a.change || "") + "</h4>" + (ch ? "<ul>" + ch + "</ul>" : "<p class=\"muted\">" + esc(a.needLayer || "") + "</p>") +
    (st.mode === "mix" ? "<p><small>" + esc(a.mixSaved || "") + "</small> <span id=\"tpa-mixprev\">" + esc(String(st.prompt || "").trim() || "—") + "</span></p>"
      : got.prompt ? "<p><small>" + esc(tplT("mixKeep", "✍️ 섞는 말 (그대로 둠)")) + "</small> " + esc(got.prompt) + "</p>" : "") +
    "<h4>" + esc(a.keep || "") + "</h4><ul>" + (a.keepList || []).map(function(k){ return "<li>" + esc(k) + "</li>" }).join("") + "</ul>" +
    "<p class=\"lead\">" + esc(a.order || "") + "</p></div>" +
    "<div class=\"acts tr-afoot\"><button class=\"btn\" data-act=\"tr-close\">" + esc(a.cancel || tplT("cancel", "취소")) + "</button><button class=\"btn primary\" data-act=\"tr-save\">" + esc(a.save || tplT("save", "저장")) + "</button></div></div></div>";
}
function tplApplySave(){
  var st = ui.tplApply, o = st && tplOpt(st.id), a = tplA(); if(!o) return;
  if(!SETS_LIVE){ toast(a.notReady || ""); return }   // 서버 값을 읽기 전엔 통째 저장하지 않는다 (앱 규칙 만들 때 19)
  var pi = document.getElementById("tpa-prompt"); if(pi) st.prompt = pi.value;
  var picked = tplPicked(o, st), prompt = st.mode === "mix" ? String(st.prompt || "").trim().slice(0, 2000) : null;
  if(!Object.keys(picked).length && !(st.mode === "mix" && prompt)){ toast(a.needLayer || ""); return }
  if(st.mode === "mix" && !prompt){ toast(a.needPrompt || ""); return }
  var all = Object.assign({}, (SETS[cur] || {}).tplApply || {}), cur0 = all[st.key] || {}, layers = tplChanges(o, st, cur0).layers;   // 미리보기와 같은 계산
  all[st.key] = Object.assign({}, cur0, { layers: layers, prompt: prompt != null ? prompt : (cur0.prompt || ""), at: new Date().toISOString(), title: st.title });   // 구간 · 조합은 그대로
  ui.tplApply = null; tplRender();
  setS({ tplApply: all }); toast(tplFill(a.saved, { title: st.title }));
}
function tplMixInput(v){   // 섞는 말 — 쓰는 즉시 미리보기에 · 상태에도 (다시 그려도 안 잃게)
  if(!ui.tplApply) return;
  ui.tplApply.prompt = String(v || "");
  var p = document.getElementById("tpa-mixprev"); if(p) p.textContent = ui.tplApply.prompt.trim() || "—";
}
/* 고르기 창에서 「＋ 넣기」 한 번 — 대본: 담긴 층 전부 · 구간: 그 구간에 · 조합: 대본/연출 칸에 */
function tplQuickApply(o, key, title){
  if(!tplReady() || !Object.keys(o.layers || {}).length){ tplApplyStart(o.id, key, title); return }
  ui.tplPick = null;
  tplEntrySave(key, title, function(one){ one.layers = tplChanges(o, { mode: "all", on: {}, subs: {} }, one).layers; return one },
    tplFill(tplT("quickDone", "「{name}」의 층 전부를 「{title}」에 넣었어요"), { name: tplName(o), title: title }));
  tplRender();
}
/* ── 구간 창 — 대상 구간 · 템플릿 · 빌릴 것 · 방향 ── */
var TPL_PARTS = ["훅", "본론", "사례", "정리", "마무리", "화면 전체", "그래픽", "자막", "소리", "리듬", "썸네일"];   // 믹서 tpl_recommend.PART_ORDER 와 같은 순서
function tplPartStart(d){
  var key = d.key, title = d.label || key, got = tplApplied(key) || {}, src = null, i = -1;
  if(d.i != null && d.i !== ""){ i = +d.i; src = (got.parts || [])[i] || null; if(!src) i = -1 }
  else if(d.j != null && d.j !== "") src = tplRecParts(key)[+d.j] || null;
  ui.tplPart = { key: key, title: title, i: i, part: (src || {}).part || "", id: (src || {}).id || "", what: (src || {}).what || "", how: (src || {}).how || "", dir: (src || {}).dir || null,
    use: (src || {}).use === "script" ? "script" : "both", story: (src || {}).story && src.story.id ? { id: src.story.id, name: src.story.name || "" } : null,
    sayHow: (src || {}).sayHow || "", mat: (src || {}).mat || "" };   // 🎛 워크플로우에서 쓴 대본 지시 · 구간 소재 — 이 창엔 칸이 없지만 저장할 때 그대로 남긴다
  ui.tplOpen = null; ui.tplPick = null; tplRender();
}
/* 구간 창 칸 바꾸기 — 연출을 대는 템플릿이 바뀌면 그 템플릿 🎬 연출 유형 줄만 먼저 뺀다 (내가 쓴 방향 줄은 그대로) */
function tplPartMut(st, fn){
  if(st.dir){ var nx = JSON.parse(JSON.stringify(st)); fn(nx); if(tplDirSrc(nx) !== tplDirSrc(st)) tplDirOff(st) }
  fn(st);
}
function tplPartIn(k, v){ if(ui.tplPart){ ui.tplPart[k] = String(v || ""); if(k === "what") ui.tplPart.auto = false; if(k === "part") tplPartPrev() } }   // 직접 쓴 빌릴 것은 자동으로 덮지 않는다
function tplPartPrev(){ var p = document.getElementById("tpp-prev"); if(p && ui.tplPart) p.textContent = tplPartSay(ui.tplPart) }
function tplPartSay(st){
  var o = tplInfo(st.id), so = st.story && st.story.id ? tplInfo(st.story.id) : null;
  var name = o ? tplName(o) + (st.use === "script" ? " (" + tplT("useScriptShort", "대본만") + ")" : "") : so ? "" : tplT("partNoTpl", "템플릿 없이 방향만");
  return tplFill(tplT("partPrev", "「{part}」 구간에 「{name}」"), { part: String(st.part || "").trim() || "?", name: name }).replace(/ 「」$/, "") +
    (so ? " + 🎬 「" + tplName(so) + "」" : "") + (st.dir ? " · 🎞 " + st.dir.name : "");
}
/* ② 템플릿 — 📝 대본 쪽(구간 템플릿 · 대본+연출 모두 / 대본만) + 🎬 연출 쪽(다른 곳의 연출 템플릿 추가) 칸 (2026-12-25 동욱 「구간별 탬플릿은 대본 연출 모두 대본만 , 연출템플릿추가
   이렇게해서 내 템플릿 사용의 자유도를 높혀 선택은 훨씬 직관적이게」). 서로 다른 원본을 써도 되고, 칸마다 따로 뺀다. 대본 글은 어느 칸도 안 바꾼다. */
function tplPartSlots(st){
  var w = tplW(), o = tplInfo(st.id), so = st.story && st.story.id ? tplInfo(st.story.id) : null;
  function card(x, acts){ return "<div class=\"tr-ahead\">" + tplThumb(x, " sm") + "<span><b>" + esc(tplName(x)) + "</b><small class=\"muted\">" + esc(tplSubline(x)) + "</small>" + tplBtn("tr-open", w.detail || "자세히 보기", { id: x.id }) + "</span></div><div class=\"acts\">" + acts + "</div>" }
  var uses = o ? "<div class=\"tr-uses\" role=\"group\" aria-label=\"" + esc(tplT("useLabel", "이 템플릿에서 쓸 몫")) + "\">" + [["both", tplT("useBoth", "🧩 대본+연출 모두")], ["script", tplT("useScript", "📝 대본만")]].map(function(u){ var on = (st.use || "both") === u[0];
      return "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tr-partuse\" data-v=\"" + u[0] + "\">" + esc(u[1]) + "</button>" }).join("") + "</div>" : "";
  var main = "<div class=\"tr-slot\"><h4>" + esc(tplT("slotScript", "📝 대본 쪽 — 이 구간 템플릿")) + "</h4>" + (o ? card(o, tplBtn("tr-partpick", tplT("partSwap", "🔄 템플릿 바꾸기"), {}) + tplBtn("tr-partnotpl", tplT("partNoTplBtn", "템플릿 빼기"), {})) + uses
      : "<p class=\"muted\">" + esc(tplT("partNoTplYet", "아직 고른 템플릿이 없어요 — 템플릿 없이 방향만 저장해도 돼요")) + "</p><div class=\"acts\">" + tplBtn("tr-partpick", tplT("partPickTpl", "템플릿 고르기"), {}, "primary") + "</div>") + "</div>";
  var dirNow = so ? "" : o && st.use !== "script" ? tplT("slotStoryFromMain", "지금은 위 템플릿의 연출을 써요 — 다른 연출을 더하면 그쪽이 먼저예요") : tplT("slotStoryNone", "연출 템플릿 없음 — 촬영실의 지금 연출 그대로예요");
  var story = "<div class=\"tr-slot\"><h4>" + esc(tplT("slotStory", "🎬 연출 쪽 — 다른 템플릿의 연출 더하기")) + "</h4>" + (so ? card(so, tplBtn("tr-partstorypick", tplT("partSwap", "🔄 템플릿 바꾸기"), {}) + tplBtn("tr-partstorynone", tplT("partStoryNone", "✕ 연출만 빼기"), {}))
      : "<p class=\"muted\">" + esc(dirNow) + "</p><div class=\"acts\">" + tplBtn("tr-partstorypick", tplT("partStoryAdd", "🎬 연출 템플릿 추가"), {}, o ? "" : "primary") + "</div>") + "</div>";
  return main + story;
}
function tplPartHtml(){
  var st = ui.tplPart; if(!st) return "";
  var w = tplW(), o = tplInfo(st.id), bor = o ? ((o.use || {}).borrow || []) : [], dsrc = tplInfo(tplDirSrc(st));
  var chips = TPL_PARTS.concat(st.part && TPL_PARTS.indexOf(st.part) < 0 ? [st.part] : []).map(function(p){ var on = st.part === p;
    return "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tr-partset\" data-v=\"" + esc(p) + "\">" + esc(p) + "</button>" }).join("");
  return "<div class=\"setm-bg\" data-act=\"tr-close\"></div><div class=\"tpm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(tplT("partTitle", "✂️ 구간 템플릿 정하기")) + "\">" +
    "<div class=\"tpm-h\"><b>" + esc(tplT("partTitle", "✂️ 구간 템플릿 정하기")) + "</b><button class=\"setm-x\" data-act=\"tr-close\" aria-label=\"" + esc(w.close || "닫기") + "\">✕</button></div><div class=\"tpm-c\" id=\"tpm-c\">" +
    "<p class=\"lead\">「" + esc(st.title) + "」</p>" +
    "<h4>" + esc(tplT("partTarget", "① 대상 구간")) + "</h4><div class=\"tr-chips\">" + chips + "</div>" +
    "<label class=\"tr-field\"><small>" + esc(tplT("partOwn", "또는 직접 쓰기 (예: 두 번째 사례 · 3분대 전환)")) + "</small><input id=\"tpp-part\" type=\"text\" maxlength=\"20\" value=\"" + esc(st.part) + "\" oninput=\"tplPartIn('part',this.value)\"></label>" +
    "<h4>" + esc(tplT("partTpl", "② 템플릿")) + "</h4><p class=\"lead\">" + esc(tplT("slotHelp", "대본 쪽과 연출 쪽을 다른 템플릿에서 골라도 돼요. 칸마다 따로 빼요 — 대본 글은 그대로예요.")) + "</p>" + tplPartSlots(st) +
    (dsrc && dsrc.story && (dsrc.story.beats || []).length ? "<h4>" + esc(tplT("partDirTitle", "🎬 연출 유형 고르기 — 고르면 ③ 빌릴 것 · ④ 방향에 실제 연출 방법이 들어가요")) + "</h4>" +
      (st.dir ? "<p class=\"lead\">" + esc(tplFill(tplT("partDirNow", "지금 고른 연출: 「{name}」 — 내가 쓴 방향 줄은 그대로예요"), { name: st.dir.name })) + "</p>" : "") + tplDirListHtml(dsrc, "part") : "") +
    (bor.length ? "<p class=\"lead\">" + esc(tplT("partFillHelp", "이 템플릿에서 빌려 쓸 수 있는 부분 — 누르면 아래 칸에 채워요")) + "</p><div class=\"tr-chips\">" + bor.map(function(b, n){
        return "<button class=\"chip tr-fill\" data-act=\"tr-partfill\" data-n=\"" + n + "\">" + esc((b.part ? b.part + " · " : "") + b.what) + "</button>" }).join("") + "</div>" : "") +
    "<h4>" + esc(tplT("partWhat", "③ 빌릴 것")) + "</h4><input id=\"tpp-what\" class=\"tr-q\" type=\"text\" maxlength=\"120\" value=\"" + esc(st.what) + "\" placeholder=\"" + esc(tplT("partWhatPh", "예: 당일 장면을 먼저 보여 주는 15초 시작")) + "\" oninput=\"tplPartIn('what',this.value)\">" +
    "<h4>" + esc(tplT("partHow", "④ 방향 — 이 구간에 어떻게 얹을지")) + "</h4><textarea id=\"tpp-how\" class=\"tr-ta\" rows=\"3\" maxlength=\"600\" placeholder=\"" + esc(tplT("partHowPh", "예: 내 채널 말투로 바꾸고 자막은 두 줄까지만")) + "\" oninput=\"tplPartIn('how',this.value)\">" + esc(st.how) + "</textarea>" +
    "<div class=\"tr-prev\"><h4>" + esc(tplT("partSaveTitle", "저장하면")) + "</h4><p id=\"tpp-prev\">" + esc(tplPartSay(st)) + "</p><p class=\"lead\">" + esc(tplT("partKeepNote", "이 대본에만 저장돼요 — 대본 글 · ✅ 컨펌 · 다른 구간은 그대로예요.")) + "</p></div></div>" +
    "<div class=\"acts tr-afoot\"><button class=\"btn\" data-act=\"tr-close\">" + esc(tplT("cancel", "취소")) + "</button>" + (st.i >= 0 ? tplBtn("tr-partoff", tplT("partOff", "✕ 해제"), { key: st.key, label: st.title, i: st.i }).replace("btn sm", "btn") : "") +
    "<button class=\"btn primary\" data-act=\"tr-partsave\">" + esc(tplT("save", "저장")) + "</button></div></div></div>";
}
var TPL_MAX_PARTS = 12;   // 촬영실이 받는 구간 수 — 넘으면 저장하지 않고 알린다
function tplPartsPut(key, title, fn, msg){
  var now = ((tplApplied(key) || {}).parts || []).length, nxt = fn(((tplApplied(key) || {}).parts || []).slice()).filter(Boolean).length;
  if(nxt > TPL_MAX_PARTS && nxt > now){ toast(tplFill(tplT("partsMax", "촬영실은 구간을 {max}곳까지만 받아요 — 저장하면 {n}곳이 돼서 막았어요. 안 쓰는 구간을 ✕ 해제한 뒤 다시 저장해 주세요"), { max: TPL_MAX_PARTS, n: nxt })); return false }
  return tplEntrySave(key, title, function(one){ one.parts = fn((one.parts || []).slice()).filter(Boolean); if(!one.parts.length) delete one.parts; return one }, msg) }
function tplPartClean(p){ var o = tplInfo(p.id), so = p.story && p.story.id ? tplInfo(p.story.id) : null, out = { part: String(p.part || "").trim().slice(0, 20), id: o ? o.id : "", name: o ? o.name : "", what: String(p.what || "").trim().slice(0, 120), how: String(p.how || "").trim().slice(0, 600) };
  if(o && p.use === "script") out.use = "script";   // 📝 대본만 — 없으면 대본+연출 모두 (예전 저장 모양 그대로)
  if(so && (!o || so.id !== o.id)) out.story = { id: so.id, name: so.name };   // 🎬 더한 연출 템플릿 (다른 원본)
  if(tplInfo(tplDirSrc(out)) && p.dir && p.dir.key) out.dir = { key: String(p.dir.key).slice(0, 24), name: String(p.dir.name || "").slice(0, 60) };   // 🎬 고른 연출 유형 — 연출을 대는 템플릿 것 · 다시 열면 그 유형이 골라져 있게
  var sh = String(p.sayHow || "").trim().slice(0, 600), mt = String(p.mat || "").trim().slice(0, 600);   // 🎛 워크플로우 — 📝 대본 지시 · 📚 이 구간 소재 (2026-12-28). how 는 그대로 🎬 연출 · 방향
  if(sh) out.sayHow = sh; if(mt) out.mat = mt;
  return out }
function tplPartSave(){
  var st = ui.tplPart; if(!st) return;
  var p = tplPartClean(st);
  if(!p.part){ toast(tplT("partNeedPart", "대상 구간을 골라 주세요")); return }
  if(!p.id && !p.story && !p.how && !p.what){ toast(tplT("partNeedSome", "템플릿을 고르거나 방향을 적어 주세요")); return }
  if(tplPartsPut(st.key, st.title, function(ps){ if(st.i >= 0 && st.i < ps.length) ps[st.i] = p; else ps.push(p); return ps }, tplFill(tplT("partDone", "「{part}」 구간을 저장했어요"), { part: p.part }))){ ui.tplPart = null; tplRender() }
}
/* ── 조합 창 — 대본 템플릿 + 연출 템플릿 · 쓸 층(대상) · 방향 ── */
function tplComboOn(st){   // 템플릿을 바꾸면 그 템플릿에 담긴 층을 다 켠다
  var on = {}, a = tplOpt(st.script), b = tplOpt(st.story);
  if(a && (a.layers || {}).script) on.script = true;
  if(b) Object.keys(b.layers || {}).forEach(function(l){ if(l !== "script") on[l] = true });
  return on;
}
function tplComboSet(st, which, id){   // 바꾼 쪽만 그 템플릿의 층을 다 켠다 — 다른 쪽 켜고 끈 것은 그대로 · 같은 것을 다시 고르면 토글 그대로
  id = id || "";
  if((st[which] || "") === id) return;
  var isS = which === "script";
  Object.keys(st.on).forEach(function(l){ if((l === "script") === isS) delete st.on[l] });
  st[which] = id;
  var o = tplOpt(id); if(o) Object.keys(o.layers || {}).forEach(function(l){ if((l === "script") === isS) st.on[l] = true });
}
function tplComboStart(d){
  var key = d.key, title = d.label || key, sv = (tplApplied(key) || {}).combo, rc = d.c != null && d.c !== "" ? ((((tplDoc() || {}).recs || {})[cur + "/" + key]) || {}).combos : null, c = rc ? rc[+d.c] : null;
  var st = { key: key, title: title, script: "", story: "", on: {}, dir: "" };
  if(d.saved && sv){ st.script = sv.script || ""; st.story = sv.story || ""; st.dir = sv.dir || ""; (sv.layers || []).forEach(function(l){ st.on[l] = true }) }
  else if(c){ st.script = c.script; st.story = c.story; st.on = tplComboOn(st); if(sv) st.dir = sv.dir || "" }
  ui.tplCombo = st; ui.tplOpen = null; ui.tplPick = null; tplRender();
}
function tplComboPicked(st){   // [{l, id, name}] — 층 순서대로, 그 템플릿에 실제 있는 층만
  var a = tplOpt(st.script), b = tplOpt(st.story), out = [];
  tplLayers().forEach(function(L){ var l = L.id; if(!st.on[l]) return;
    var o = l === "script" ? a : b; if(o && (o.layers || {})[l]) out.push({ l: l, id: o.id, name: o.name }) });
  return out;
}
function tplComboChanges(st, got){   // 저장 뒤 층 · 미리보기 줄 — 저장(tplComboSave)과 같은 계산
  var layers = Object.assign({}, (got || {}).layers || {}), old = (got || {}).combo, rows = [], pk = tplComboPicked(st), now = pk.map(function(x){ return x.l });
  if(old) (old.layers || []).forEach(function(l){ var x = layers[l]; if(x && (x.id === old.script || x.id === old.story) && now.indexOf(l) < 0){ rows.push({ l: l, kind: "drop", old: x }); delete layers[l] } });   // 예전 조합이 넣은 층 중 이번에 끈 것
  pk.forEach(function(x){ var o0 = layers[x.l], kind = !o0 || !o0.id ? "new" : o0.id !== x.id ? "swap" : (o0.subs || []).length ? "subs" : "same";
    rows.push({ l: x.l, kind: kind, old: o0, subs: [], id: x.id }); layers[x.l] = { id: x.id, name: x.name } });
  return { layers: layers, rows: rows, picked: pk };
}
function tplComboIn(v){ if(ui.tplCombo) ui.tplCombo.dir = String(v || "") }
function tplComboHtml(){
  var st = ui.tplCombo; if(!st) return "";
  var w = tplW(), a = tplA(), got = tplApplied(st.key) || {};
  function slot(which, label){ var o = tplOpt(st[which]);
    return "<div class=\"tr-slot\"><h4>" + esc(label) + "</h4><div class=\"tr-ahead\">" + (o ? tplThumb(o, " sm") + "<span><b>" + esc(tplName(o)) + "</b><small class=\"muted\">" + esc(tplSubline(o)) + "</small>" + tplBtn("tr-open", w.detail || "자세히 보기", { id: o.id }) + "</span>" : "<span class=\"muted\">" + esc(tplT("comboEmpty", "고르지 않음 — 이 몫은 그대로")) + "</span>") + "</div>" +
      "<div class=\"acts\">" + tplBtn("tr-combopick", o ? tplT("comboSwap", "🔄 바꾸기") : tplT("comboPickTpl", "템플릿 고르기"), { w: which }, o ? "" : "primary") + (o ? tplBtn("tr-combonone", tplT("comboNone", "빼기"), { w: which }) : "") + "</div></div>" }
  var a1 = tplOpt(st.script), b1 = tplOpt(st.story);
  var ls = tplLayers().filter(function(L){ return L.id === "script" ? a1 && (a1.layers || {}).script : b1 && (b1.layers || {})[L.id] });
  var chips = ls.map(function(L){ var on = !!st.on[L.id], o = L.id === "script" ? a1 : b1;
    return "<li class=\"tr-lrow" + (on ? " on" : "") + "\"><button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tr-combolayer\" data-l=\"" + esc(L.id) + "\">" + esc(L.name) + "</button><span class=\"tr-say\">" + esc(tplName(o) + " — " + ((o.layers[L.id] || {}).say || "")) + "</span></li>" }).join("");
  var chg = tplComboChanges(st, got), ch = tplChangeLis(chg.rows, function(r){ return tplName(tplInfo(r.id)) });
  return "<div class=\"setm-bg\" data-act=\"tr-close\"></div><div class=\"tpm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(tplT("comboTitle", "🧩 조합 정하기")) + "\">" +
    "<div class=\"tpm-h\"><b>" + esc(tplT("comboTitle", "🧩 조합 정하기")) + "</b><button class=\"setm-x\" data-act=\"tr-close\" aria-label=\"" + esc(w.close || "닫기") + "\">✕</button></div><div class=\"tpm-c\" id=\"tpm-c\">" +
    "<p class=\"lead\">「" + esc(st.title) + "」</p>" + slot("script", tplT("comboScriptSlot", "📝 대본 템플릿 — 말하는 흐름 · 훅 · 말투")) + slot("story", tplT("comboStorySlot", "🎬 연출 템플릿 — 장면 · 자막 · 애니 · 룩 · 소리")) +
    "<h4>" + esc(tplT("comboTarget", "쓸 층 (대상)")) + "</h4>" + (chips ? "<ul class=\"tr-lrows\">" + chips + "</ul>" : "<p class=\"muted\">" + esc(tplT("comboNoLayer", "템플릿을 먼저 골라 주세요")) + "</p>") +
    "<label class=\"tr-mixl\"><b>" + esc(tplT("comboDir", "방향 — 두 템플릿을 어떻게 섞을지 (선택)")) + "</b><textarea id=\"tpc-dir\" rows=\"3\" maxlength=\"2000\" oninput=\"tplComboIn(this.value)\" placeholder=\"" + esc(tplT("comboDirPh", "예: 대본은 이 흐름 그대로, 연출은 자막만 내 채널 색으로")) + "\">" + esc(st.dir) + "</textarea></label>" +
    "<div class=\"tr-prev\"><h4>" + esc(a.change || "바뀔 내용") + "</h4>" + (ch ? "<ul>" + ch + "</ul>" : "<p class=\"muted\">" + esc(a.needLayer || tplT("comboNoLayer", "템플릿을 먼저 골라 주세요")) + "</p>") +
    "<h4>" + esc(a.keep || "그대로 두는 것") + "</h4><ul>" + (a.keepList || []).map(function(k){ return "<li>" + esc(k) + "</li>" }).join("") + "</ul><p class=\"lead\">" + esc(a.order || "") + "</p></div></div>" +
    "<div class=\"acts tr-afoot\"><button class=\"btn\" data-act=\"tr-close\">" + esc(tplT("cancel", "취소")) + "</button>" + (got.combo ? "<button class=\"btn\" data-act=\"tr-combooff\" data-key=\"" + esc(st.key) + "\" data-label=\"" + esc(st.title) + "\">" + esc(tplT("comboOff", "✕ 조합 해제")) + "</button>" : "") +
    "<button class=\"btn primary\" data-act=\"tr-combosave\">" + esc(tplT("save", "저장")) + "</button></div></div></div>";
}
function tplComboSave(){
  var st = ui.tplCombo; if(!st) return;
  if(!tplComboPicked(st).length){ toast(tplT("comboNeed", "쓸 층을 하나 이상 골라 주세요")); return }
  if(tplEntrySave(st.key, st.title, function(one){ var c = tplComboChanges(st, one); one.layers = c.layers;
      one.combo = { script: st.script || "", story: st.story || "", layers: c.picked.map(function(x){ return x.l }), dir: String(st.dir || "").trim().slice(0, 2000) }; return one },
    tplFill(tplT("comboDone", "「{title}」에 조합을 저장했어요"), { title: st.title }))){ ui.tplCombo = null; tplRender() }
}
/* ── 고르기 창 — 탭(⭐ 즐겨찾기 · 전체 · 🏷 내 분류 · 종류) + 찾기 + 「＋ 넣기」 ── */
function tplHasStory(o){ return !!(o && (o.story || Object.keys(o.layers || {}).some(function(l){ return l !== "script" }) || (o.borrowOnly && !/대본/.test(o.has || "")))) }   // 연출 몫이 있나 (구간 몫만 있는 그림·자막·색감 템플릿 포함)
function tplPickList(st){
  var all = st.kind === "part" || st.kind === "part-story" ? tplAll() : (tplDoc() || {}).options || [];
  if(/^combo-/.test(st.kind)) all = all.filter(function(o){ return !o.part });   // 효과 부품은 대본 전체 칸에 못 넣는다
  if(st.kind === "combo-script") return all.filter(function(o){ return (o.layers || {}).script });
  if(st.kind === "combo-story") return all.filter(function(o){ return Object.keys(o.layers || {}).some(function(l){ return l !== "script" }) });
  if(st.kind === "part-story") return all.filter(tplHasStory);
  return all;
}
/* 💡 이 대본 · 이 구간 추천 — [{id, why}] 맞는 차례 (2026-12-25 동욱 「추천 탬플릿으로 내가 선택하기 좋게」). 대본: 추천 3장 · 구간: 그 구간 추천 › 그 구간에 빌려 쓸 수 있는 템플릿 ·
   조합: 추천 조합의 대본/연출 칸. 고를 거리에 있는 것만, 12개까지 */
var TPL_REC_MAX = 12;
function tplPickRecs(st){
  var d = tplDoc() || {}, r = (d.recs || {})[cur + "/" + st.key] || {}, out = [], seen = {}, list = tplPickList(st), okIds = {};
  list.forEach(function(o){ okIds[o.id] = 1 });
  function add(id, why){ if(id && okIds[id] && !seen[id] && out.length < TPL_REC_MAX){ seen[id] = 1; out.push({ id: id, why: String(why || "").trim() }) } }
  if(st.kind === "apply") (r.picks || []).forEach(function(p){ add(p.id, (p.why || []).join(" · ")) });
  else if(/^combo-/.test(st.kind)) (r.combos || []).forEach(function(c){ add(st.kind === "combo-script" ? c.script : c.story, c.why) });
  else {
    var part = String(st.part || "").trim();
    (r.parts || []).forEach(function(p){ if(!part || p.part === part) add(p.id, tplFill(tplT("recWhyPart", "「{part}」 추천 — {what}"), { part: p.part, what: p.what || "" })) });
    if(part) (d.borrows || []).forEach(function(b){ if(b.part === part) add(b.tid, tplFill(tplT("recWhyBorrow", "「{part}」에 빌려 쓰기 — {what}"), { part: b.part, what: b.what || "" })) });
  }
  return out;
}
function tplPickTab(list, recs){   // 이번에 누른 탭 > 💡 추천(있으면) > 기억한 탭(비어 있지 않으면) > ⭐(있으면) > 전체
  var tabs = tplTabs(list), has = function(t){ if(tplIsTree(t)){ var gn = tplBranchN(t.slice(2), list); return gn ? { id: t, n: gn } : null } return tabs.filter(function(x){ return x.id === t })[0] };
  if(ui.tplTab && (has(ui.tplTab) || (ui.tplTab === "rec" && recs.length))) return ui.tplTab;
  var m = load("ct.tplTab", ""), h = has(m), t = recs.length ? "rec" : h && h.n ? m : tabs[0].n ? "fav" : "all";
  ui.tplTab = t; return t;   // 처음 정한 탭을 붙들어 둔다 — 전체에서 첫 ☆ 을 눌러도 갑자기 ⭐ 탭으로 안 바뀐다 (창을 새로 열면 다시 정함)
}
function tplUseLabel(kind, o){ return kind === "apply" && o && o.part ? tplT("pickUseFx", "🧩 넣을 구간 고르기") : kind === "part" ? tplT("pickUsePart", "＋ 이 구간에 넣기") : kind === "part-story" ? tplT("pickUseStory", "＋ 연출로 더하기") : /^combo/.test(kind) ? tplT("pickUseCombo", "＋ 조합에 넣기") : tplT("pickUseNow", "＋ 바로 넣기") }
/* 🎬 영상 유형 칩 — 지금 탭에 남는 것 기준 수 · 0개인 유형은 빼고(지금 고른 것은 남김) · 미분류 */
/* 폰에서는 주요 유형(광고·다큐·예능)만 바로 보이고 나머지는 「유형 더보기」 (2026-12-25 검수 — 390 폭에서 칩이 다 펼쳐져 첫 추천 카드가 590px 아래였다).
   all — 이 창이 고를 수 있는 전체 목록: 💡 추천 · ⭐ 같은 좁은 탭에 없는 유형이 있으면 「전체에서」로 바로 넘어간다 */
var TPL_VT_MAIN = ["promotion", "docu", "entertainment"];
function tplMoreBtn(k, n, force){ var on = !!(ui.tplMore || {})[k]; return n || force ? "<button class=\"chip tr-morebtn\" aria-expanded=\"" + on + "\" data-act=\"tr-more\" data-v=\"" + k + "\">" + esc(on ? tplT("moreLess", "접기 ▴") : !n ? tplT("moreAny", "더보기 ▾") : tplFill(tplT(k === "vt" ? "moreVt" : "moreTabs", k === "vt" ? "유형 더보기 {n} ▾" : "종류 더보기 {n} ▾"), { n: n })) + "</button>" : "" }
function tplVtRow(rows, vt, tab, all){
  var n = {}; rows.forEach(function(o){ var v = tplVtOf(o) || "-"; n[v] = (n[v] || 0) + 1 });
  var chips = [{ id: "", name: tplT("vtAll", "전체"), n: rows.length }].concat(tplVts().map(function(g){ return { id: g.id, name: (g.icon ? g.icon + " " : "") + g.name, n: n[g.id] || 0 } }), [{ id: "-", name: tplT("vtNone", "미분류"), n: n["-"] || 0 }])
    .filter(function(c){ return !c.id || c.n || c.id === vt });
  var other = {}; if(tab !== "all") (all || []).forEach(function(o){ var v = tplVtOf(o) || "-"; if(!n[v]) other[v] = 1 });
  var nOther = Object.keys(other).length;
  if(chips.length <= 2 && !vt && !nOther) return "";   // 유형이 하나뿐이면 칩 줄을 안 보인다
  var hid = 0, row = chips.map(function(c){ var on = c.id === vt, x = !on && c.id && TPL_VT_MAIN.indexOf(c.id) < 0; if(x) hid++;
    return "<button class=\"chip" + (on ? " on" : "") + (x ? " tr-x" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tr-vt\" data-v=\"" + esc(c.id) + "\">" + esc(c.name) + " <small>" + c.n + "</small></button>" }).join("");
  return "<div class=\"tr-vts" + ((ui.tplMore || {}).vt ? " more" : "") + "\" role=\"group\" aria-label=\"" + esc(tplT("vtLabel", "영상 유형으로 좁히기")) + "\"><small>" + esc(tplT("vtLabel", "영상 유형으로 좁히기")) + "</small>" + row + tplMoreBtn("vt", hid) +
    (nOther ? "<button class=\"chip tr-vtall\" data-act=\"tr-tab\" data-t=\"all\">" + esc(tplFill(tplT("vtToAll", "다른 유형 {n}개 · 전체에서 →"), { n: nOther })) + "</button>" : "") + "</div>";
}
function tplPickVt(){ if(ui.tplVt == null) ui.tplVt = load("ct.tplVt", ""); return ui.tplVt || "" }
function tplPickQClear(){ if(ui.tplPick){ ui.tplPick.q = ""; ui.tplPick.sc = 0 } if(ui.tplFlow) ui.tplFlow.q = ""; var qe = document.getElementById("tpk-q") || document.getElementById("tf-q"); if(qe) qe.value = "" }   // 탭을 직접 바꾸면 찾기 비우고 맨 위 — 바로 보이게
function tplPickHtml(){
  var st = ui.tplPick; if(!st) return "";
  var w = tplW(), a = tplA(), list = tplPickList(st), recs = tplPickRecs(st), recBy = {}, tab = tplPickTab(list, recs), tabs = tplTabs(list), vt = tplIsTree(tab) ? "" : tplPickVt();   // 분류 안에서는 영상 유형으로 또 거르지 않는다
  recs.forEach(function(r, i){ recBy[r.id] = { why: r.why, i: i } });
  if(recs.length) tabs.unshift({ id: "rec", name: tplT("tabRec", "💡 추천"), n: recs.length });
  var inTab = tab === "rec" ? recs.map(function(r){ return list.filter(function(o){ return o.id === r.id })[0] }).filter(Boolean)
    : list.filter(function(o){ return tplInTab(o, tab) }).map(function(o, i){ return { o: o, i: i } }).sort(function(x, y){ var a0 = recBy[x.o.id], b0 = recBy[y.o.id]; return a0 && b0 ? a0.i - b0.i : a0 ? -1 : b0 ? 1 : x.i - y.i }).map(function(x){ return x.o });   // 다른 탭에서도 💡 추천이 먼저
  var rows = inTab.filter(function(o){ return !vt || (tplVtOf(o) || "-") === vt });
  var head = st.kind === "part" ? tplFill(tplT("pickPart", "✂️ 「{part}」 구간에 넣을 템플릿"), { part: st.part || "?" }) : st.kind === "part-story" ? tplFill(tplT("pickPartStory", "🎬 「{part}」 구간에 더할 연출 템플릿"), { part: st.part || "?" })
    : st.kind === "combo-script" ? tplT("pickComboScript", "🧩 조합의 📝 대본 템플릿") : st.kind === "combo-story" ? tplT("pickComboStory", "🧩 조합의 🎬 연출 템플릿") : (a.pickTitle || "");
  var hidT = 0, tabChips = tabs.map(function(x){ var on = x.id === tab, hx = !on && x.id.indexOf("k:") === 0; if(hx) hidT++;   // 폰: 💡 추천 · ⭐ · 전체 · 🏷 내 분류만 바로, 세부 종류는 「종류 더보기」
      return "<button class=\"chip" + (on ? " on" : "") + (hx ? " tr-x" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tr-tab\" data-t=\"" + esc(x.id) + "\">" + esc(x.name) + " <small>" + x.n + "</small></button>" }).join("");
  var tabRow = "<div class=\"tr-tabs" + ((ui.tplMore || {}).tabs ? " more" : "") + "\" role=\"group\" aria-label=\"" + esc(tplT("tabsLabel", "템플릿 분류")) + "\">" + tabChips + (tplTree().length ? "" : tplMoreBtn("tabs", hidT, true)) +
    "<button class=\"chip" + (tplTree().length ? "" : " tr-x") + "\" data-act=\"tr-catnew\">" + esc(tplT("catNew", "＋ 분류")) + "</button></div>" +
    (ui.tplCatNew ? "<div class=\"tr-rn\"><label><small>" + esc(tplT("catNewLabel", "새 분류 이름 (예: 훅 모음 · 브이로그용)")) + "</small><input id=\"tpl-catname\" type=\"text\" maxlength=\"20\" value=\"" + esc(ui.tplCatDraft || "") + "\" oninput=\"ui.tplCatDraft=this.value\"></label><span class=\"tr-acts\">" +
      tplBtn("tr-catadd", tplT("catAdd", "분류 만들기"), {}, "primary") + tplBtn("tr-catnew", tplT("cancel", "취소"), {}) + "</span></div>" : "") +
    (tab.indexOf("c:") === 0 ? "<div class=\"acts tr-catacts\">" + tplBtn("tr-catrename", tplT("catRename", "분류 이름 바꾸기"), { c: tab.slice(2) }) + tplBtn("tr-catdel", tplT("catDel", "분류 지우기"), { c: tab.slice(2) }) + "</div>" : "") +
    tplTreeRow(list, tab) + (tplIsTree(tab) ? "" : tplVtRow(inTab, vt, tab, list));
  var items = rows.map(function(o){
    var q = [o.name, tplName(o), o.has, o.intro, (o.use || {}).fits, (o.script || {}).flow, (o.story || {}).typeName].concat(Object.keys(o.layers || {}).map(function(l){ return tplLayer(l).name }), ((o.use || {}).borrow || []).map(function(b){ return b.part + " " + b.what }),
      ((o.story || {}).directions || []).map(function(x){ return x.name + " " + (x.use || "") })).join(" ").toLowerCase();   // 🎬 연출 유형 이름 · 쓰임으로도 찾음
    var on = { id: o.id, key: st.key, label: st.title }, rc = recBy[o.id], vn = tplVtOf(o);
    return "<li class=\"tr-pk" + (rc ? " rec" : "") + "\" data-q=\"" + esc(q + " " + (vn ? tplVtName(vn) : "")) + "\">" + "<button class=\"tr-pic\" data-act=\"tr-open\" data-id=\"" + esc(o.id) + "\" aria-label=\"" + esc(tplName(o) + " " + (w.detail || "자세히 보기")) + "\">" + tplThumb(o, " pk") + "</button>" +
      "<span class=\"tr-pkw\">" + (rc ? "<span class=\"tr-rectag\">" + esc(tplT("recTag", "💡 추천")) + "</span>" : "") + "<b>" + esc(tplName(o)) + "</b><small>" + esc([vn ? tplVtName(vn) : "", tplSubline(o)].filter(Boolean).join(" · ")) + "</small>" +
        (rc && rc.why ? "<small class=\"tr-recwhy\">" + esc(tplT("recWhyPre", "왜: ") + rc.why) + "</small>" : "") + (tplFits(o) ? "<small class=\"tr-fits\">" + esc(tplFits(o)) + "</small>" : "") + tplOriginHtml(o) + "</span>" +
      "<span class=\"tr-acts\">" + tplLibBtns(o) + tplBtn("tr-open", w.detail || "자세히 보기", on) + tplBtn("tr-pickuse", tplUseLabel(st.kind, o), on, "primary") +
        (st.kind === "apply" && !o.part && tplReady() && Object.keys(o.layers || {}).length ? tplBtn("tr-apply", tplT("pickHow", "방법 골라 넣기…"), on) : "") + "</span>" + tplRnHtml(o) + tplCatHtml(o) + "</li>" }).join("");
  var empty = vt && inTab.length ? tplFill(tplT("vtEmpty", "이 탭에 「{vt}」 템플릿이 없어요 — 위 「전체」 유형으로 풀어요"), { vt: vt === "-" ? tplT("vtNone", "미분류") : tplVtName(vt) })
    : tab === "fav" ? tplT("favEmpty", "☆ 을 누르면 즐겨찾기에 모여요 — 다음부터 이 탭에서 바로 넣어요") : tab.indexOf("c:") === 0 ? tplT("catEmpty", "이 분류엔 아직 템플릿이 없어요 — 「전체」 탭에서 🏷 로 넣어요") : (a.pickNone || "");
  return "<div class=\"setm-bg\" data-act=\"tr-close\"></div><div class=\"tpm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(head) + "\">" +
    "<div class=\"tpm-h\"><b>" + esc(head) + "</b><button class=\"setm-x\" data-act=\"tr-close\" aria-label=\"" + esc(w.close || "닫기") + "\">✕</button></div><div class=\"tpm-c\" id=\"tpm-c\">" +
    "<p class=\"lead\">「" + esc(st.title) + "」" + (recs.length ? " · " + esc(tplFill(tplT("recHead", "💡 이 대본에 맞는 추천 {n}개가 먼저예요"), { n: recs.length })) : "") + "</p>" + tabRow +
    "<input class=\"tr-q\" id=\"tpk-q\" type=\"search\" placeholder=\"" + esc(a.pickSearch || tplT("pickSearch", "이름 · 용도로 찾기")) + "\" aria-label=\"" + esc(a.pickSearch || tplT("pickSearch", "이름 · 용도로 찾기")) + "\" oninput=\"tplFilter(this.value)\">" +
    "<p class=\"lead\" id=\"tpk-n\">" + esc(tplFill(a.pickCount || "{m} / {n}개", { n: rows.length, m: rows.length })) + "</p><p class=\"lead\" id=\"tpk-none\"" + (rows.length ? " hidden" : "") + ">" + esc(empty) + "</p><ul class=\"tr-pks\">" + items + "</ul></div></div>";
}
function tplFilter(v){   // 다시 그리지 않고 숨기기만 — 글칸 초점 유지
  if(ui.tplPick) ui.tplPick.q = String(v || "");   // 자세히 보기를 닫고 돌아와도 찾던 말 그대로
  var q = String(v || "").trim().toLowerCase(), els = document.querySelectorAll("#tpm .tr-pk"), m = 0;
  els.forEach(function(el){ var hit = !q || el.dataset.q.indexOf(q) >= 0; el.hidden = !hit; if(hit) m++ });
  var n = document.getElementById("tpk-n"); if(n) n.textContent = tplFill(tplA().pickCount || "{m} / {n}개", { n: els.length, m: m });
  var none = document.getElementById("tpk-none"); if(none) none.hidden = m > 0;
}
function tplFxStart(o, key, title){   // 🧩 효과 부품 → 구간 창에 채워 열기 (구간은 사람이 고른다 · 저장은 구간 창에서)
  var b = ((o.use || {}).borrow || [])[0] || {};
  tplPartStart({ key: key, label: title }); if(!ui.tplPart) return;
  ui.tplPart.id = o.id; ui.tplPart.what = String(b.what || o.intro || "").slice(0, 120); ui.tplPart.how = b.how || ""; ui.tplPart.auto = true; tplRender();
}
function tplPickUse(id){
  var st = ui.tplPick, o = tplInfo(id); if(!st || !o) return;
  if(st.kind === "apply"){ if(o.part) tplFxStart(o, st.key, st.title); else tplQuickApply(o, st.key, st.title); return }
  if(/^combo-/.test(st.kind) && ui.tplCombo){ var wch = st.kind.slice(6); tplComboSet(ui.tplCombo, wch, o.id); ui.tplPick = null; ui.tplOpen = null; tplRender(); return }
  if(st.kind === "part-story"){   // 🎬 연출 쪽 칸 — 구간 창에 채우기만 (저장은 구간 창에서)
    var sp0 = ui.tplPart; if(!sp0) return;
    tplPartMut(sp0, function(x){ if(x.id === o.id){ x.use = "both"; x.story = null } else x.story = { id: o.id, name: o.name } });   // 대본 쪽과 같은 템플릿이면 「대본+연출 모두」로
    if(!sp0.part && st.part) sp0.part = st.part;
    ui.tplPick = null; ui.tplOpen = null; tplRender(); return;
  }
  if(st.kind !== "part") return;
  var b = tplBorrowOf(o.id, st.part);
  if(ui.tplPart){ var pp = ui.tplPart; tplPartMut(pp, function(x){ x.id = o.id; if(x.story && x.story.id === o.id) x.story = null }); if(b.what && (!pp.what || pp.auto)){ pp.what = b.what; pp.how = pp.how || b.how || "" } if(!pp.part && b.part) pp.part = b.part; ui.tplPick = null; ui.tplOpen = null; tplRender(); return }
  var base = st.i != null && st.i !== "" ? ((tplApplied(st.key) || {}).parts || [])[+st.i] : st.j != null && st.j !== "" ? tplRecParts(st.key)[+st.j] : null;   // 구간 줄 「🔄 템플릿 바꾸기」 — 바로 저장
  var bs = JSON.parse(JSON.stringify(base || {})); tplPartMut(bs, function(x){ x.id = o.id; if(x.story && x.story.id === o.id) x.story = null });   // 연출을 대는 템플릿이 바뀌면 그 🎬 연출 줄만 뺀다
  /* 빌릴 것 — 앞 템플릿 · 추천에서 온 글이면 새 템플릿 것으로, 내가 직접 쓴 글이면 그대로 (2026-12-25 검수 — 같은 구간에 빌려 쓸 것이 있는 템플릿으로 바꾸면 직접 쓴 글이 덮였다) */
  var autoW = !(base || {}).what || tplAutoWhat({ key: st.key, id: (base || {}).id, part: (base || {}).part, what: base.what });
  var p = tplPartClean({ part: bs.part || st.part || b.part || "", id: o.id, what: autoW && b.part === bs.part && b.what ? b.what : bs.what || b.what || "", how: bs.how || b.how || "", dir: bs.dir, use: bs.use, story: bs.story, sayHow: bs.sayHow, mat: bs.mat });
  ui.tplPick = null; ui.tplOpen = null;
  tplPartsPut(st.key, st.title, function(ps){ if(st.i != null && st.i !== "" && +st.i < ps.length) ps[+st.i] = p; else ps.push(p); return ps }, tplFill(tplT("partSwapDone", "「{part}」 구간을 「{name}」(으)로 바꿨어요"), { part: p.part, name: tplName(o) }));
  tplRender();
}
/* ── 🎬 연출 유형 — 장면을 시간 차례가 아니라 「다르게 보이는 방식」마다 한 장 (2026-12-23 동욱 「대본 순서대로 탬플릿을 만들던데 그게아니라 다르게 보이는
   연출 방식을 나눠서 그걸 탬플릿화 해야지 … 사용방식이 직관적이게 이름도 지정하고 분류를 미리캔버스처럼」).
   재료: 믹서 tools/tpl_recommend.py 가 연출 몫마다 붙인 story.directions [{key, name, cat, use, n, rep, at, how}] — 묶는 규칙은 믹서 tools/tpl_directions.py 한 곳
   (촬영실 🎞 고르기와 같음). 그림은 story.beats[rep].frame(맥 tpl_media 가 주소로 바꾼 것) · 분류 이름 · 차례는 words.dirCats.
   맥이 아직 directions 를 안 올렸으면(절약 모드 · 옛 자료) 받은 장면 칸 중 보이는 방식 칸(방식 · 그래픽 · 화면 틀)이 같은 것끼리 묶어 보인다(tplDirsFallback) —
   이때는 열쇠가 바뀔 수 있어 ⭐ · 🏷 · ✏️ 를 안 보인다. 이름 · ⭐ · 🏷 내 분류는 템플릿과 같은 ct.set/_tplLib(열쇠 「템플릿 id~유형 열쇠」), 탭은 ⭐ · 전체 · 🏷 · 자동 분류.
   ✂️ 구간 창에서 유형을 고르면 ③ 빌릴 것(비었거나 자동으로 채운 글일 때만)과 ④ 방향 첫 줄 「🎬 연출 방법 — …」에 실제 연출 방법이 들어간다 —
   내가 쓴 방향 줄은 그대로 두고, 다시 누르거나 템플릿을 바꾸면 그 줄만 빠진다. 구간 저장 parts[].dir {key, name}. */
var TPL_DIR_MARK = "🎬 연출 방법 — ", TPL_DIR_FB = { motion: "✨ 모션·그래픽", text: "💬 자막·라벨", scene: "🎥 현장·장면" };
function tplDirCatName(id){ var c = (tplW().dirCats || []).filter(function(x){ return x.id === id })[0]; return c ? c.name : TPL_DIR_FB[id] || tplT("dirCatEtc", "그 밖") }
function tplClock(s){ s = Math.max(0, Math.round(+s || 0)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2) }
function tplDirNorm(t){ return String(t || "").replace(/[「『“"‘'][^」』”"’']{0,80}[」』”"’']/g, "").replace(/[\d.,%:\/()\[\]·•+\-—–~→←|]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 24) }   // 믹서 tpl_directions._norm 과 같은 뜻 — 따옴표 안 말 · 숫자를 지움
function tplDirsFallback(st){   // 맥 자료에 directions 가 없을 때 — 보이는 방식 칸이 같은 장면끼리 (처음 나온 차례)
  var beats = st.beats || [], timed = beats.length > 0 && beats.every(function(b){ return typeof b.sec === "number" }), at = 0, by = {}, out = [];
  var lab = { mode: tplT("dirColMode", "방식"), graphic: tplT("dirColGraphic", "그래픽"), layout: tplT("dirColLayout", "화면 틀"), screen: tplT("dirColScreen", "화면"), caption: tplT("dirColCaption", "화면 글자") };
  function cut(s, n){ s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s }
  beats.forEach(function(b, i){
    var c = b.cols || {}, sig = ["mode", "graphic", "layout"].map(function(k){ return tplDirNorm(c[k]) }).join("|");
    if(sig === "||") sig = "s:" + tplDirNorm(c.screen || b.purpose || b.roleName || i);
    var g = by[sig];
    if(!g){
      g = by[sig] = { key: "f" + out.length, name: ["mode", "graphic", "layout"].map(function(k){ return cut(c[k], 18) }).filter(Boolean).join(" · ") || cut(c.screen || b.roleName, 24) || tplT("dirScene", "장면"),
        cat: c.graphic ? "motion" : !c.mode && !c.layout && c.caption ? "text" : "scene", use: cut(b.purpose, 60), n: 0, rep: i, at: [],
        how: cut(Object.keys(lab).filter(function(k){ return c[k] }).map(function(k){ return lab[k] + " " + cut(c[k], 60) }).join(" · "), 300) };
      out.push(g);
    }
    g.n++; if(timed && g.at.length < 6) g.at.push(Math.round(at * 10) / 10);
    if(timed) at += b.sec;
  });
  return out;
}
function tplDirs(o){   // {list, fb} — 화면에 쓰는 모양 (title: 내가 붙인 이름 > 자동 이름 · frame · catName · lid: 이름 · ⭐ · 🏷 열쇠)
  var st = o && o.story; if(!st || !(st.beats || []).length) return { list: [], fb: false };
  var src = (st.directions || []).length ? st.directions : null, names = tplLib().names || {};
  return { fb: !src, list: (src || tplDirsFallback(st)).map(function(d){
    var lid = src ? o.id + "~" + d.key : "", mine = lid ? String(names[lid] || "").trim() : "";
    return Object.assign({}, d, { lid: lid, auto: d.name, title: mine || d.name, mine: !!mine, catName: tplDirCatName(d.cat), frame: ((st.beats || [])[d.rep] || {}).frame || "" }) }) };
}
function tplDirFind(o, key){ return o && key ? tplDirs(o).list.filter(function(d){ return d.key === key })[0] || null : null }
function tplDirIn(d, tab){
  if(tab === "fav") return !!d.lid && tplIsFav(d.lid);
  if(tab.indexOf("c:") === 0) return !!d.lid && tplCatOf(d.lid).indexOf(tab.slice(2)) >= 0;
  if(tab.indexOf("k:") === 0) return d.cat === tab.slice(2);
  return true;
}
function tplDirTabs(list){   // ⭐ · 전체 · 🏷 내 분류(든 것이 있을 때만) · 자동 분류(words.dirCats 차례)
  var tabs = [], order = (tplW().dirCats || []).map(function(c){ return c.id }), seen = {};
  if(list.some(function(d){ return d.lid })) tabs.push({ id: "fav", name: tplT("tabFav", "⭐ 즐겨찾기"), n: list.filter(function(d){ return tplDirIn(d, "fav") }).length });
  tabs.push({ id: "all", name: tplT("tabAll", "전체"), n: list.length });
  tplCats().forEach(function(c){ var n = list.filter(function(d){ return tplDirIn(d, "c:" + c.id) }).length; if(n) tabs.push({ id: "c:" + c.id, name: "🏷 " + c.name, n: n }) });
  list.forEach(function(d){ seen[d.cat] = (seen[d.cat] || 0) + 1 });
  function rank(k){ var i = order.indexOf(k); return i < 0 ? 99 : i }
  Object.keys(seen).sort(function(a, b){ return rank(a) - rank(b) }).forEach(function(k){ tabs.push({ id: "k:" + k, name: tplDirCatName(k), n: seen[k] }) });
  return tabs;
}
function tplDirTab(tabs){   // 이번에 누른 탭 > 기억한 탭(이 템플릿에 있고 비어 있지 않으면) > 전체
  if(ui.tplDirTab && tabs.some(function(t){ return t.id === ui.tplDirTab })) return ui.tplDirTab;
  var m = load("ct.tplDirTab", ""); return tabs.some(function(t){ return t.id === m && t.n }) ? m : "all";
}
/* 유형 목록 — mode "detail"(자세히 보기: ⭐ · 🏷 · ✏️, 구간을 고르는 중이면 「＋ 이 구간에 이 연출」) · "part"(✂️ 구간 창: 고르기 단추) */
function tplDirListHtml(o, mode){
  var D = tplDirs(o), list = D.list; if(!list.length) return "";
  var tabs = tplDirTabs(list), tab = tplDirTab(tabs), rows = list.filter(function(d){ return tplDirIn(d, tab) });
  var sel = mode === "part" && ui.tplPart ? (ui.tplPart.dir || {}).key || "" : "", canUse = mode === "detail" && !!(ui.tplPart || (ui.tplPick && /^part/.test(ui.tplPick.kind)));
  var tabRow = "<div class=\"tr-tabs\" role=\"group\" aria-label=\"" + esc(tplT("dirTabsLabel", "연출 유형 분류")) + "\">" + tabs.map(function(x){ var on = x.id === tab;
    return "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tr-dirtab\" data-t=\"" + esc(x.id) + "\">" + esc(x.name) + " <small>" + x.n + "</small></button>" }).join("") + "</div>";
  var items = rows.map(function(d){
    var on = !!sel && sel === d.key, lo = { id: d.lid, name: d.auto };
    var meta = [d.catName, tplFill(tplT("dirTimes", "원본에서 {n}번"), { n: d.n }), (d.at || []).map(tplClock).join(" · ")].filter(Boolean).join(" · ");
    return "<li class=\"tr-dir" + (on ? " on" : "") + "\">" + tplImg(d.frame, "", " sm", "🎬", [d.catName || tplT("noPic", "그림 없음")]) +
      "<span class=\"tr-dirw\"><b>" + esc(d.title) + "</b>" + (d.mine ? "<small>" + esc(tplT("origName", "원래") + ": " + d.auto) + "</small>" : "") + "<small>" + esc(meta) + "</small>" +
        (d.use ? "<small class=\"tr-fits\">" + esc(tplT("dirUsePre", "쓰임: ") + d.use) + "</small>" : "") + (d.how ? "<small class=\"tr-dirhow\">" + esc(tplT("dirHowPre", "어떻게: ") + d.how) + "</small>" : "") + "</span>" +
      "<span class=\"tr-acts\">" + (mode === "part" ? tplBtn("tr-dirpick", on ? tplT("dirPicked", "✓ 고름 · 다시 누르면 빼기") : tplT("dirPick", "이 연출 고르기"), { k: d.key }, on ? "primary" : "", " aria-pressed=\"" + on + "\"") : "") +
        (canUse ? tplBtn("tr-diruse", tplT("dirUse", "＋ 이 구간에 이 연출"), { id: o.id, k: d.key }, "primary") : "") + (d.lid ? tplLibBtns(lo, d.title) : "") + "</span>" +
      (d.lid ? tplRnHtml(lo, { title: d.title, full: d.auto, mine: d.mine }) + tplCatHtml(lo) : "") + "</li>" }).join("");
  var empty = tab === "fav" ? tplT("dirFavEmpty", "☆ 을 누르면 이 탭에 모여요 — 다음부터 바로 골라요") : tplT("dirZero", "이 분류에 맞는 연출이 없어요 — 「전체」로 바꿔 보세요");
  return tabRow + (D.fb ? "<p class=\"lead tr-dirfb\">" + esc(tplT("dirFallback", "맥이 아직 연출 유형을 올리지 않아, 장면 칸(방식 · 그래픽 · 화면 틀)이 같은 것끼리 묶어 보여요 — 맥 동기화 뒤 이름 · 분류가 붙고 ⭐ · 🏷 · ✏️ 를 쓸 수 있어요")) + "</p>" : "") +
    "<p class=\"lead\">" + esc(tplFill(tplT("dirCount", "{m} / {n}가지"), { m: rows.length, n: list.length })) + "</p>" + (rows.length ? "<ul class=\"tr-dirs\">" + items + "</ul>" : "<p class=\"lead\">" + esc(empty) + "</p>");
}
/* 구간 창에 연출 유형을 넣고 빼기 — ③ 빌릴 것은 비었거나 자동 글일 때만 · ④ 방향은 자동 줄(TPL_DIR_MARK)만 바꾸고 내가 쓴 줄은 그대로 */
function tplDirWhat(d){ var s = "🎬 " + (d.title || d.name) + (d.use ? " — " + d.use : ""); return s.length > 120 ? s.slice(0, 119) + "…" : s }
function tplDirFill(st, o, d){
  var old = st.dir ? tplDirFind(o, st.dir.key) : null, oldWhat = old ? tplDirWhat(old) : "";
  var mine = String(st.how || "").split("\n").filter(function(l){ return l.indexOf(TPL_DIR_MARK) !== 0 }).join("\n").replace(/^\s+|\s+$/g, "");
  if(!d){ st.how = mine; if(oldWhat && st.what === oldWhat) st.what = ""; st.dir = null; return true }
  var room = 600 - (mine ? mine.length + 1 : 0), line = TPL_DIR_MARK + "「" + (d.title || d.name) + "」 " + (d.how || d.use || "");
  if(room < TPL_DIR_MARK.length + 12){ toast(tplT("dirNoRoom", "방향 칸이 가득 차서 연출 방법을 못 넣었어요 — 방향 글을 조금 줄여 주세요")); return false }
  if(line.length > room) line = line.slice(0, room - 1) + "…";
  st.how = mine ? line + "\n" + mine : line;
  if(!String(st.what || "").trim() || (oldWhat && st.what === oldWhat) || st.auto){ st.what = tplDirWhat(d); st.auto = false }
  st.dir = { key: d.key, name: d.title || d.name };
  return true;
}
function tplAutoWhat(st){ var b = tplBorrowOf(st.id, st.part); return !!st.what && (st.what === b.what || tplRecParts(st.key).some(function(p){ return p.id === st.id && p.what === st.what })) }   // 빌릴 것이 그 템플릿 추천 · 빌려 쓸 부분에서 온 글인가
function tplDirOff(st){ if(st && st.dir){ var o0 = tplInfo(tplDirSrc(st)); if(o0) tplDirFill(st, o0, null); else st.dir = null } }   // 연출을 대는 템플릿을 바꾸거나 뺄 때 — 그 템플릿 연출 줄만 뺀다
/* ── 자세히 보기 창 ── */
function tplDlgHtml(){
  if(ui.tplOpen && tplInfo(ui.tplOpen)) return tplDetailHtml(tplInfo(ui.tplOpen));
  if(ui.tplFlow && typeof tfHtml === "function") return tfHtml();   // 🎛 템플릿 워크플로우 (content-tplflow.js) — 자세히 보기는 그 위에 쌓였다가 닫으면 돌아온다
  if(ui.tplPick) return tplPickHtml();
  if(ui.tplApply) return tplApplyHtml();
  if(ui.tplPart) return tplPartHtml();
  if(ui.tplCombo) return tplComboHtml();
  return "";
}
function tplDetailHtml(o){
  var w = tplW(), st = o.story, sc = o.script, fr = ui.tplFor, nm = tplNm(o);
  function list(title, arr){ return arr && arr.length ? "<h4>" + esc(title || "") + "</h4><ul>" + arr.map(function(x){ return "<li>" + esc(x) + "</li>" }).join("") + "</ul>" : "" }
  var adapt = Object.keys(o.adapt || {}), under = ui.tplApply || ui.tplPart || ui.tplCombo;
  var top = ui.tplFlow && typeof tfSlotName === "function" ? tplBtn("tf-use", tfSlotId(ui.tplFlow, ui.tplFlow.slot) === o.id ? tplT("tfUsing", "✓ 사용 중 · 빼기") : tplFill(tplT("tfUseIn", "＋ 「{slot}」에 사용"), { slot: tfSlotName(ui.tplFlow, ui.tplFlow.slot) }), { id: o.id }, "primary").replace("btn sm", "btn")
    : ui.tplPick ? tplBtn("tr-pickuse", tplUseLabel(ui.tplPick.kind, o), { id: o.id }, "primary").replace("btn sm", "btn")
    : !under && fr && o.part ? tplBtn("tr-fxnew", tplUseLabel("apply", o), { id: o.id, key: fr.key, label: fr.title }, "primary").replace("btn sm", "btn")
    : !under && fr && tplReady() && Object.keys(o.layers || {}).length ? "<button class=\"btn primary\" data-act=\"tr-apply\" data-id=\"" + esc(o.id) + "\" data-key=\"" + esc(fr.key) + "\" data-label=\"" + esc(fr.title) + "\">" + esc(tplA().open || "") + "</button>" : "";
  return "<div class=\"setm-bg\" data-act=\"tr-close\"></div><div class=\"tpm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(nm.title) + "\">" +
    "<div class=\"tpm-h\"><b>" + esc(nm.title) + "</b><span class=\"tr-tag\">" + esc(o.has || "") + "</span><button class=\"setm-x\" data-act=\"tr-close\" aria-label=\"" + esc(w.close || "닫기") + "\">✕</button></div><div class=\"tpm-c\" id=\"tpm-c\">" +
    "<p class=\"muted tr-dsub\">" + esc(tplSubline(o)) + "</p><div class=\"acts tr-dacts\">" + top + tplLibBtns(o) + "</div>" + tplRnHtml(o) + tplCatHtml(o) +
    (o.frames && o.frames.length || tplYtPic(o) ? "<div class=\"tr-frames\">" + ((o.frames || []).length ? o.frames : [""]).map(function(f, i){ return i ? tplImg(f, "", "", "") : tplImg(f, tplYtPic(o), "", "🖼", tplPicDetNote(o)) }).join("") + "</div>" : "") +
    (o.media ? "<p class=\"muted\">" + esc(o.media) + "</p>" : "") + (o.intro ? "<p>" + esc(o.intro) + "</p>" : "") +
    "<p class=\"tr-origin\">" + tplOriginHtml(o, true) + "</p>" +
    (o.borrowOnly ? "<p class=\"lead\">" + esc(tplT("borrowOnlyNote", "구간에 빌려 쓰는 템플릿이에요 — 대본 전체 · 연출 전체로는 못 넣고 ✂️ 구간에 넣어요.")) + "</p>" : "") +
    tplUseHtml(o.use, w) +
    list(w.dFollow, o.follow) + list(w.dAvoid, o.avoid) +
    (adapt.length ? "<h4>" + esc(w.dAdapt || "") + "</h4><ul>" + adapt.map(function(k){ return "<li><b>" + esc(k) + ":</b> " + esc(o.adapt[k]) + "</li>" }).join("") + "</ul>" : "") +
    list(w.dKeep, o.keep) +
    (sc ? "<h4>" + esc(w.dScript || "") + "</h4><p class=\"muted\">" + esc([sc.flow, sc.hook, sc.tone].filter(Boolean).join(" · ")) + "</p>" + (sc.rules ? "<p class=\"tr-rules\">" + esc(sc.rules) + "</p>" : "") : "") +
    (st && st.beats && st.beats.length ? "<h4>" + esc(tplFill(tplT("dirTitle", "🎬 연출 유형 {n}가지 — 다르게 보이는 방식마다 한 장"), { n: tplDirs(o).list.length })) + "</h4>" +
      "<p class=\"lead\">" + esc(tplT("dirHelp", "말 · 길이만 다른 반복은 하나로 묶었어요. 대표 그림 · 쓰임 · 분류로 고르고, ✂️ 구간에 넣으면 실제 연출 방법이 그 구간 방향에 들어가요.")) + "</p>" + tplDirListHtml(o, "detail") +
      /* 시간순 장면은 근거로 접는다 — 고르는 건 위 유형으로 (2026-12-23) */
      "<details class=\"tr-evid\"><summary>" + esc(String(w.dScenes || tplT("dScenesDef", "장면 {n}개")).replace("{n}", st.beats.length) + " · " + tplT("dirEvid", "⏱ 원본 시간순 (근거)")) + "</summary>" + (st.directing ? "<p class=\"muted\">" + esc(st.directing) + "</p>" : "") +
      "<div class=\"tr-scenes\">" + st.beats.map(function(b, i){ var cols = Object.keys(b.cols || {}).slice(0, 3).map(function(k){ return b.cols[k] }).join(" · ");
        return "<div class=\"tr-scene\">" + (b.frame ? "<img src=\"" + esc(b.frame) + "\" alt=\"\" loading=\"lazy\" data-e=\"" + (i + 1) + "\" data-n=\"" + esc(tplT("noPicGot", "그림 못 받음")) + "\" onerror=\"tplImgFail(this)\">" : "<span class=\"tr-noimg\">" + (i + 1) + "</span>") +
          "<div><small>" + (i + 1) + " · " + esc(b.roleName || b.role || "") + (b.sec ? " · " + esc(b.sec) + "초" : "") + "</small><b>" + esc(b.purpose || "") + "</b>" + (cols ? "<small class=\"muted\">" + esc(cols) + "</small>" : "") + "</div></div>" }).join("") + "</div></details>" : "") +
    "<p class=\"lead tr-note\">" + esc(w.planTake || "") + "</p></div></div>";
}
function tplUseHtml(u, w){   // 언제 쓰나 · 빌려 쓸 부분 · 다른 맥락에 쓸 때 (믹서 tools/tpl_use.py 가 채운 use)
  if(!u || (!u.fits && !(u.borrow || []).length)) return "";
  var tags = (u.role || []).concat(u.stage || [], u.media || []);
  return "<div class=\"tr-use\">" + (u.fits ? "<h4>" + esc(w.useTitle || "") + "</h4><p>" + esc(u.fits) + "</p>" : "") +
    (tags.length ? "<div class=\"tr-tags\">" + tags.map(function(t){ return "<span class=\"tr-tag\">" + esc(t) + "</span>" }).join("") + "</div>" : "") +
    ((u.borrow || []).length ? "<h4>" + esc(w.borrowTitle || "빌려 쓸 부분") + "</h4><ul>" + u.borrow.map(function(b){ return "<li><b>" + esc(b.part + " · " + b.what) + "</b>" + (b.how ? "<br><span class=\"muted\">" + esc(b.how) + "</span>" : "") + "</li>" }).join("") + "</ul>" : "") +
    (u.careful ? "<h4>" + esc(w.careful || "") + "</h4><p class=\"muted\">" + esc(u.careful) + "</p>" : "") + "</div>";
}
function tplOpenNow(){ return !!((ui.tplOpen && tplInfo(ui.tplOpen)) || ui.tplApply || ui.tplPick || ui.tplPart || ui.tplCombo || ui.tplFlow) }
function tplRender(){
  if(typeof tfPendRun === "function" && TF_PEND && !ui.tplFlow) tfPendRun();   // ?tf=1 로 왔는데 자료가 늦게 온 경우 (content-tplflow.js)
  var el = document.getElementById("tpm"); if(!el){ el = document.createElement("div"); el.id = "tpm"; document.body.appendChild(el) }
  var fl = ui.tplFlow, id = ui.tplOpen && tplInfo(ui.tplOpen) ? "o:" + ui.tplOpen : fl ? "f:" + fl.key + ":" + fl.slot + ":" + fl.pane : ui.tplPick ? "p:" + ui.tplPick.kind + ":" + ui.tplPick.key : ui.tplApply ? "a:" + ui.tplApply.id : ui.tplPart ? "pt:" + ui.tplPart.key : ui.tplCombo ? "c:" + ui.tplCombo.key : "";
  if(fl && /^f:/.test(el.dataset.id || "")){ var pc0 = document.getElementById("tf-pc"), gc0 = document.getElementById("tpm-c"); if(pc0 && pc0.clientHeight) fl.psc = pc0.scrollTop; if(gc0 && gc0.clientHeight) fl.gsc = gc0.scrollTop }   // 🎛 두 칸 보던 자리 — 보이는 칸만 적는다(폰에서 숨은 칸은 0으로 덮지 않게) · 자세히 보기를 열었다 닫아도 그대로
  if(fl && fl.gtop){ fl.gsc = 0; fl.gtop = false }   // 칸을 바꾸면 갤러리는 맨 위부터
  var keep = (document.getElementById("tpm-c") || {}).scrollTop || 0, same = el.dataset.id === id;
  var q = (document.getElementById("tpk-q") || {}).value || "";
  if(ui.tplPick && /^p:/.test(el.dataset.id || "")){ var qe0 = document.getElementById("tpk-q"), ce0 = document.getElementById("tpm-c"); if(qe0) ui.tplPick.q = qe0.value; if(ce0) ui.tplPick.sc = ce0.scrollTop }   // 고르기 창 위에 자세히 보기를 열기 전에 찾던 말 · 보던 자리를 적어 둔다
  var mi = document.getElementById("tpa-prompt");
  if(mi && ui.tplApply && same) ui.tplApply.prompt = mi.value;   // 맥 자료가 와서 다시 그려도 쓰던 섞는 말 그대로
  var ae = document.activeElement, fid = ae && ae.id && el.contains && el.contains(ae) && /^(INPUT|TEXTAREA)$/.test(ae.tagName) ? ae.id : "", fs = null;
  if(fid){ try { fs = [ae.selectionStart, ae.selectionEnd] } catch(e){} }
  var h = tplDlgHtml();
  if(!(same && el._h === h)){ el.innerHTML = h; el._h = h }   // 바뀐 게 없으면 다시 그리지 않는다 (한글 조합 · 초점 지키기)
  el.dataset.id = id;
  var f2 = fid && same && document.getElementById(fid); if(f2 && document.activeElement !== f2){ f2.focus(); try { if(fs) f2.setSelectionRange(fs[0], fs[1]) } catch(e){} }   // 다시 그려도 쓰던 칸 · 커서 그대로
  var qi = document.getElementById("tpk-q"), pk = /^p:/.test(id) && ui.tplPick, qq = same ? q : pk ? pk.q || "" : "";
  if(qi && qq){ qi.value = qq; tplFilter(qq) }
  var c = document.getElementById("tpm-c"), fo = fl && /^f:/.test(id); if(c){ if(fo) c.scrollTop = fl.gsc || 0; else if(same) c.scrollTop = keep; else if(pk && pk.sc) c.scrollTop = pk.sc }   // 맥 자료가 와서 다시 그려도 · 자세히 보기를 닫고 돌아와도 보던 자리 그대로
  if(fo){ var pc1 = document.getElementById("tf-pc"); if(pc1) pc1.scrollTop = fl.psc || 0; var fq = document.getElementById("tf-q"); if(fq && fl.q) tfFilter(fl.q) }   // 세부 칸을 눌러 다시 그려도 두 칸 보던 자리 · 찾던 말 그대로
  document.documentElement.classList.toggle("setm-open", !!(ui.set || tplOpenNow()));
}
function tplAct(name, el){
  if(/^tf-/.test(name)) return typeof tfAct === "function" ? tfAct(name, el) : false;   // 🎛 템플릿 워크플로우 (content-tplflow.js)
  if(!/^tr-/.test(name)) return false;
  el = el || { dataset: {} };
  var d = el.dataset || {}, a = tplA();
  var pi = document.getElementById("tpa-prompt"); if(pi && ui.tplApply) ui.tplApply.prompt = pi.value;   // 다시 그리기 전에 쓰던 섞는 말을 잡아 둔다
  if(name === "tr-open"){ ui.tplOpen = d.id; if(!(ui.tplPick || ui.tplApply || ui.tplPart || ui.tplCombo || ui.tplFlow)) ui.tplFor = d.key ? { key: d.key, title: d.label || d.key } : null; ui.tplRn = null; ui.tplCatFor = null; tplRender(); return true }   // 밑 창은 그대로 — 닫으면 돌아간다
  if(name === "tr-close"){
    if(ui.tplRn || ui.tplCatFor || ui.tplCatNew){ ui.tplRn = null; ui.tplRnDraft = null; ui.tplCatFor = null; ui.tplCatNew = false; tplRender(); return true }   // 이름 · 분류 칸부터
    if(ui.tplOpen){ ui.tplOpen = null; if(tplOpenNow()){ tplRender(); return true } }   // 자세히 보기 → 밑 창으로
    else if(ui.tplPick && (ui.tplPart || ui.tplCombo)){ ui.tplPick = null; tplRender(); return true }   // 고르기 → 구간 · 조합 창으로
    else if(ui.tplFlow){ tfClose(); return true }   // 🎛 워크플로우 — 적용 전 변경이 있으면 한 번 묻는다
    ui.tplOpen = null; ui.tplApply = null; ui.tplPick = null; ui.tplPart = null; ui.tplCombo = null; ui.tplFor = null; tplRender(); return true }
  if(name === "tr-apply"){ tplApplyStart(d.id, d.key, d.label); return true }
  if(name === "tr-pick"){ ui.tplTab = null; ui.tplPick = { kind: "apply", key: d.key, title: d.label || d.key }; ui.tplOpen = null; ui.tplApply = null; ui.tplPart = null; ui.tplCombo = null; tplRender(); setTimeout(function(){ var q = document.getElementById("tpk-q"); if(q) q.focus() }, 0); return true }
  if(name === "tr-pickuse"){ tplPickUse(d.id); return true }
  if(name === "tr-fxnew"){ var fo = tplInfo(d.id); if(fo) tplFxStart(fo, d.key, d.label || d.key); return true }
  if(name === "tr-tab"){ ui.tplTab = d.t; save("ct.tplTab", d.t); tplPickQClear(); ui.tplRn = null; ui.tplCatFor = null; tplRender(); var c0 = document.getElementById("tpm-c"); if(c0) c0.scrollTop = 0; return true }
  if(name === "tr-fav"){ var fv = Object.assign({}, tplLib().fav || {}); if(fv[d.id]) delete fv[d.id]; else fv[d.id] = 1; tplLibSave({ fav: fv }); return true }
  if(name === "tr-rn"){ ui.tplRn = ui.tplRn === d.id ? null : d.id; ui.tplRnDraft = null; ui.tplCatFor = null; tplRender(); setTimeout(function(){ var r = document.getElementById("tpl-rn"); if(r) r.focus() }, 0); return true }
  if(name === "tr-rncancel"){ ui.tplRn = null; ui.tplRnDraft = null; tplRender(); return true }
  if(name === "tr-rnsave" || name === "tr-rnreset"){ var rid = d.id || ui.tplRn, ri = document.getElementById("tpl-rn"), nv = name === "tr-rnreset" ? "" : String((ri && ri.value) || ui.tplRnDraft || "").trim().slice(0, 40), nm = Object.assign({}, tplLib().names || {});
    if(!rid) return true; if(nv) nm[rid] = nv; else delete nm[rid];
    if(tplLibSave({ names: nm })){ ui.tplRn = null; ui.tplRnDraft = null; toast(nv ? tplFill(tplT("rnDone", "이름을 「{name}」(으)로 바꿨어요"), { name: nv }) : tplT("rnResetDone", "원래 이름으로 돌렸어요")); tplRender() } return true }
  if(name === "tr-catfor"){ ui.tplCatFor = ui.tplCatFor === d.id ? null : d.id; ui.tplRn = null; tplRender(); return true }
  if(name === "tr-catclose"){ ui.tplCatFor = null; tplRender(); return true }
  if(name === "tr-catset"){ var co = Object.assign({}, tplLib().catOf || {}), arr = (co[d.id] || []).slice(), ix = arr.indexOf(d.c); if(ix >= 0) arr.splice(ix, 1); else arr.push(d.c); if(arr.length) co[d.id] = arr; else delete co[d.id]; tplLibSave({ catOf: co }); return true }
  if(name === "tr-catnew"){ ui.tplCatNew = !ui.tplCatNew; ui.tplCatDraft = ""; tplRender(); setTimeout(function(){ var r = document.getElementById("tpl-catname"); if(r) r.focus() }, 0); return true }
  if(name === "tr-catadd"){ var ci = document.getElementById("tpl-catname"), cn = String((ci && ci.value) || ui.tplCatDraft || "").trim().slice(0, 20); if(!cn){ toast(tplT("catNeedName", "분류 이름을 적어 주세요")); return true }
    var cs = tplCats().slice(), same0 = cs.filter(function(c){ return c.name === cn })[0], cid = same0 ? same0.id : "c" + Date.now().toString(36);
    if(!same0) cs.push({ id: cid, name: cn });
    if(tplLibSave({ cats: cs })){ ui.tplCatNew = false; ui.tplCatDraft = ""; ui.tplTab = "c:" + cid; save("ct.tplTab", ui.tplTab); tplPickQClear(); tplRender() } return true }
  if(name === "tr-catrename"){ var cs2 = tplCats().slice(), c2 = cs2.filter(function(c){ return c.id === d.c })[0]; if(!c2) return true;
    var nn = window.prompt(tplT("catRenameAsk", "분류의 새 이름"), c2.name); if(nn == null || !String(nn).trim()) return true;
    tplLibSave({ cats: cs2.map(function(c){ return c.id === d.c ? { id: c.id, name: String(nn).trim().slice(0, 20) } : c }) }); return true }
  if(name === "tr-catdel"){ var lib = tplLib(), c3 = tplCats().filter(function(c){ return c.id === d.c })[0]; if(!c3) return true;
    if(!confirm(tplFill(tplT("catDelAsk", "「{name}」 분류를 지울까요? 템플릿은 그대로예요."), { name: c3.name }))) return true;
    var co2 = {}; Object.keys(lib.catOf || {}).forEach(function(k){ var x = (lib.catOf[k] || []).filter(function(c){ return c !== d.c }); if(x.length) co2[k] = x });
    var bc = lib.cats, bo = lib.catOf;
    if(tplLibSave({ cats: tplCats().filter(function(c){ return c.id !== d.c }), catOf: co2 })){ ui.tplTab = "all"; save("ct.tplTab", "all"); tplPickQClear(); tplRender();
      toast(tplT("catDelDone", "분류를 지웠어요"), { label: "되돌리기", run: function(){ tplLibSave({ cats: bc, catOf: bo }) } }) } return true }
  if(name === "tr-mode" && ui.tplApply){ var st = ui.tplApply, o = tplOpt(st.id);
    if(st.mode !== "detail" && st.mode !== "mix" && o){ var p0 = tplPicked(o, st); st.on = {}; Object.keys(p0).forEach(function(l){ st.on[l] = true }) }   // 방법을 바꾸면 지금 고른 층에서 시작
    st.mode = d.m; tplRender(); return true }
  if(name === "tr-layer" && ui.tplApply){ var l = d.l; ui.tplApply.on[l] = !ui.tplApply.on[l]; tplRender(); return true }
  if(name === "tr-sub" && ui.tplApply){ var sl = d.l, s = d.s, sa = (ui.tplApply.subs[sl] || []).slice(), i = sa.indexOf(s);
    if(i >= 0) sa.splice(i, 1); else sa.push(s); ui.tplApply.subs[sl] = sa; tplRender(); return true }
  if(name === "tr-save"){ tplApplySave(); return true }
  /* 구간 */
  if(name === "tr-partedit"){ tplPartStart(d); return true }
  if(name === "tr-partset" && ui.tplPart){ ui.tplPart.part = d.v; tplRender(); return true }
  if(name === "tr-partpick" && ui.tplPart){ ui.tplTab = null; ui.tplPick = { kind: "part", key: ui.tplPart.key, title: ui.tplPart.title, part: ui.tplPart.part }; ui.tplPart.auto = !ui.tplPart.what; tplRender(); return true }
  if(name === "tr-partnotpl" && ui.tplPart){ tplPartMut(ui.tplPart, function(x){ x.id = ""; x.use = "both" }); tplRender(); return true }
  if(name === "tr-partuse" && ui.tplPart){ var uv = d.v === "script" ? "script" : "both"; tplPartMut(ui.tplPart, function(x){ x.use = uv }); tplRender(); return true }   // 📝 대본만 ↔ 🧩 대본+연출 모두
  if(name === "tr-partstorypick" && ui.tplPart){ ui.tplTab = null; ui.tplPick = { kind: "part-story", key: ui.tplPart.key, title: ui.tplPart.title, part: ui.tplPart.part }; tplRender(); return true }
  if(name === "tr-partstorynone" && ui.tplPart){ tplPartMut(ui.tplPart, function(x){ x.story = null }); tplRender(); return true }
  if(name === "tr-partstoryadd"){ tplPartStart(d); var sp1 = ui.tplPart; if(sp1){ ui.tplTab = null; ui.tplPick = { kind: "part-story", key: sp1.key, title: sp1.title, part: sp1.part }; tplRender() } return true }   // 구간 줄에서 바로 — 구간 창을 열고 연출 고르기로
  if(name === "tr-partstoryoff"){ var si = +d.i, sv1 = ((tplApplied(d.key) || {}).parts || [])[si]; if(!sv1) return true;   // 저장한 구간에서 🎬 연출 템플릿만 바로 빼기 · 되돌리기
    var np = JSON.parse(JSON.stringify(sv1)); tplPartMut(np, function(x){ x.story = null });
    tplPartsPut(d.key, d.label, function(ps){ ps[si] = Object.assign(tplPartClean(np), tplInfo(np.id) ? {} : { id: np.id || "", name: np.name || "" }); return ps }, tplFill(tplT("partStoryOffDone", "「{part}」 구간에서 🎬 연출 템플릿만 뺐어요 — 대본 쪽은 그대로예요"), { part: sv1.part || "" })); return true }
  if(name === "tr-partfill" && ui.tplPart){ var bo2 = ((tplInfo(ui.tplPart.id) || {}).use || {}).borrow || [], bb = bo2[+d.n]; if(bb){ ui.tplPart.what = bb.what || ""; ui.tplPart.how = bb.how || ""; if(bb.part) ui.tplPart.part = bb.part } tplRender(); return true }
  if(name === "tr-partsave"){ tplPartSave(); return true }
  /* 🎬 연출 유형 */
  if(name === "tr-dirtab"){ ui.tplDirTab = d.t; save("ct.tplDirTab", d.t); ui.tplRn = null; ui.tplCatFor = null; tplRender(); return true }
  if(name === "tr-more"){ ui.tplMore = ui.tplMore || {}; ui.tplMore[d.v] = !ui.tplMore[d.v]; tplRender(); return true }   // 폰 「더보기」 펼치기 · 접기
  if(name === "tr-vt"){ if(ui.tplFlow && !ui.tplOpen) ui.tplFlow.vt = d.v || ""; else { ui.tplVt = d.v || ""; save("ct.tplVt", ui.tplVt) } tplRender(); var c1 = document.getElementById("tpm-c"); if(c1) c1.scrollTop = 0; return true }   // 🎬 영상 유형 — 탭 · 검색과 함께 좁힌다 · 다음에도 그 유형
  if(name === "tr-dirpick" && ui.tplPart){ var sp = ui.tplPart, so = tplInfo(tplDirSrc(sp)), sd = tplDirFind(so, d.k); if(!so || !sd) return true;
    tplDirFill(sp, so, sp.dir && sp.dir.key === d.k ? null : sd); tplRender(); return true }   // 같은 것을 다시 누르면 빼기
  if(name === "tr-diruse"){   // 자세히 보기(구간을 고르는 중) — 이 템플릿 + 이 연출을 구간 창에 채운다 · 저장은 구간 창에서
    var uo = tplInfo(d.id), ud = tplDirFind(uo, d.k); if(!uo || !ud) return true;
    var asSt = !!(ui.tplPick && ui.tplPick.kind === "part-story");
    if(!ui.tplPart && ui.tplPick && ui.tplPick.kind === "part"){ var pk = ui.tplPick; tplPartStart({ key: pk.key, label: pk.title, i: pk.i, j: pk.j }); if(ui.tplPart && !ui.tplPart.part && pk.part) ui.tplPart.part = pk.part }
    var up = ui.tplPart; if(!up) return true;
    if(asSt || (up.story && up.story.id) || (up.use === "script" && up.id && up.id !== uo.id)){   // 🎬 연출 쪽 칸으로 — 대본 쪽 템플릿은 그대로
      if(tplDirSrc(up) !== uo.id) tplPartMut(up, function(x){ if(x.id === uo.id){ x.story = null; x.use = "both" } else x.story = { id: uo.id, name: uo.name } }) }
    else { if(up.id !== uo.id && tplAutoWhat(up)) up.auto = true; tplPartMut(up, function(x){ x.id = uo.id; x.use = "both" }) }   // 앞 템플릿에서 온 빌릴 것은 새 연출로 바꾸고, 직접 쓴 글은 그대로
    ui.tplOpen = null; ui.tplPick = null;
    if(tplDirFill(up, uo, ud)) toast(tplFill(tplT("dirUseDone", "「{name}」 연출을 채웠어요 — 저장을 눌러야 이 대본에 들어가요"), { name: ud.title }));
    tplRender(); return true }
  if(name === "tr-partswap"){ var g0 = tplApplied(d.key) || {}, bp = d.i != null && d.i !== "" ? (g0.parts || [])[+d.i] : tplRecParts(d.key)[+d.j];
    ui.tplTab = null; ui.tplPick = { kind: "part", key: d.key, title: d.label || d.key, part: (bp || {}).part || "", i: d.i, j: d.j }; ui.tplPart = null; ui.tplOpen = null; tplRender(); return true }
  if(name === "tr-partkeep"){ var rp = tplRecParts(d.key)[+d.j]; if(rp) tplPartsPut(d.key, d.label, function(ps){ ps.push(tplPartClean(rp)); return ps }, tplFill(tplT("partDone", "「{part}」 구간을 저장했어요"), { part: rp.part })); return true }
  if(name === "tr-partkeepall"){ var sv0 = ((tplApplied(d.key) || {}).parts || []).map(function(p){ return p.part }), add = tplRecParts(d.key).filter(function(p){ return sv0.indexOf(p.part) < 0 });
    tplPartsPut(d.key, d.label, function(ps){ return ps.concat(add.map(tplPartClean)) }, tplFill(tplT("partKeepAllDone", "추천 구간 {n}곳을 저장했어요"), { n: add.length })); return true }
  if(name === "tr-partoff"){ var ii = +d.i, pv = ((tplApplied(d.key) || {}).parts || [])[ii];
    if(tplPartsPut(d.key, d.label, function(ps){ ps.splice(ii, 1); return ps }, tplFill(tplT("partOffDone", "「{part}」 구간을 해제했어요"), { part: (pv || {}).part || "" }))){ ui.tplPart = null; tplRender() } return true }
  if(name === "tr-partsoff"){ tplPartsPut(d.key, d.label, function(){ return [] }, tplT("partsOffDone", "저장한 구간을 전부 해제했어요")); return true }
  /* 조합 */
  if(name === "tr-comboedit"){ if(tplReady()) tplComboStart(d); return true }
  if(name === "tr-combopick" && ui.tplCombo){ ui.tplTab = null; ui.tplPick = { kind: "combo-" + d.w, key: ui.tplCombo.key, title: ui.tplCombo.title }; tplRender(); return true }
  if(name === "tr-combonone" && ui.tplCombo){ tplComboSet(ui.tplCombo, d.w, ""); tplRender(); return true }
  if(name === "tr-combolayer" && ui.tplCombo){ ui.tplCombo.on[d.l] = !ui.tplCombo.on[d.l]; tplRender(); return true }
  if(name === "tr-combosave"){ tplComboSave(); return true }
  if(name === "tr-combooff"){ var k0 = d.key || (ui.tplCombo || {}).key, t0 = d.label || (ui.tplCombo || {}).title;
    if(tplEntrySave(k0, t0, function(one){ var c = tplComboChanges({ script: "", story: "", on: {} }, one); one.layers = c.layers; delete one.combo; return one }, tplT("comboOffDone", "조합을 해제했어요 — 조합이 넣은 층도 빠졌어요"))){ ui.tplCombo = null; tplRender() } return true }
  /* 이 대본 적용 칸 */
  if(name === "tr-promptoff"){   // 섞는 말만 지우기 — 고른 층은 그대로 · 되돌리기
    if(!((tplApplied(d.key) || {}).prompt)) return true;
    tplEntrySave(d.key, null, function(one){ one.prompt = ""; return one }, tplT("promptOffDone", "섞는 말을 지웠어요 — 고른 템플릿은 그대로예요")); return true }
  if(name === "tr-clear"){
    if(!SETS_LIVE){ toast(a.notReady || tplT("notReady", "서버 값을 받는 중이에요 — 잠시 뒤 다시 눌러 주세요")); return true }
    if(!confirm(a.clearAsk || "")) return true;
    tplEntrySave(d.key, null, function(){ return { layers: {} } }, a.cleared || ""); return true }
  if(name === "tr-layeroff"){ var L = tplLayer(d.l);
    tplEntrySave(d.key, null, function(one){ var ls = Object.assign({}, one.layers || {}); delete ls[d.l]; one.layers = ls; return one }, tplFill(a.layerOffDone, { layer: L.name || d.l })); return true }
  return false;
}
