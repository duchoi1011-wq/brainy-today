/* ── 브랜드 탭 그 자리에서 고치기 — 브랜드의 모든 칸(이름·채널·소개·타깃·첫 질문·훅 규칙·판매 상품·콘텐츠 축·필러·구매자 욕구·역할·단계)을
   칸마다 ✎ 고치기 · ✕ 빼기 · 넣기로 바로 바꾼다 (2026-11-17 동욱: "처음에 정한 게 기본값이 되는 게 아니라 모든 자체를 수정하고 뺄 수 있게").
   바꾼 것은 ct.set/<브랜드> profile 에 바로 쓰이고(Supabase), 맥 동기화가 볼트 브랜드.json 정본에 적는다 → ct.data/<브랜드> 도 따라 바뀐다.
   맥이 받기 전에도 화면이 바뀐 값으로 보이게 B() 가 profile 을 겹쳐 본다. 레퍼런스 채널·포맷·주제 은행은 볼트 레퍼런스 카드가 정본이라 여기서 고치지 않는다. */
var PROF_KEYS = ["concept", "shootStyle", "shootOnly", "shootRefs", "name", "handle", "one", "target", "firstQuestion", "hook", "products", "identity", "roles", "stages"];
/* 목록 칸 — 어디에 있고, 한 줄 글과 어떻게 오가나 (짝 칸은 「앞 — 뒤」로 적는다) */
var PLIST = {
  "identity.axes": { label: "콘텐츠 축", hint: "콘텐츠 축 넣기", what: "이 채널이 꾸준히 다루는 큰 주제 갈래예요. 모든 영상은 이 중 하나에 속해요." },
  "identity.needs": { label: "구매자 욕구", hint: "구매자 욕구 넣기", what: "내 상품을 사는 사람이 진짜 원하는 것이에요. 영상 분석의 「구매 욕구 검증」이 이걸 기준으로 봐요." },
  "identity.pillars": { label: "필러", hint: "A — 이 필러가 다루는 것", pair: ["id", "name"], what: "콘텐츠 축을 실제 영상 시리즈로 나눈 기둥이에요(A·B·C… 표시). 추천과 참고 페이지가 「어느 필러 영상인지」 붙일 때 써요." },
  "roles": { label: "역할", hint: "풀링 — 사람을 모으기", pair: ["name", "what"] },
  "shootRefs": { label: "레퍼런스", hint: "SBS 동물농장 — 동물을 따라가는 다정한 내레이션 (이름이나 링크 — 가져올 것)", pair: ["name", "what"], what: "이 컨셉과 닮은 프로그램 · 채널 · 영상이에요. 「이름이나 링크 — 무엇을 가져올지」로 적으면 추천과 대본이 그 결을 참고해요(그대로 따라 하지는 않아요)." },
  "stages": { label: "단계", hint: "궁금 의문 — 저건 왜 저래?", pair: ["name", "what"] }
};
function profNow(){
  var b = B() || {}, o = {};
  PROF_KEYS.forEach(function(k){ if(b[k] != null) o[k] = JSON.parse(JSON.stringify(b[k])) });
  o.identity = o.identity || {}; o.products = o.products || [];
  return o;
}
function pget(o, path){ return path.split(".").reduce(function(a, k){ return a ? a[k] : undefined }, o) }
function pset(o, path, v){ var ks = path.split("."), t = o; ks.slice(0, -1).forEach(function(k){ t = t[k] = t[k] || {} }); t[ks[ks.length - 1]] = v }
function itemText(def, x){ return def.pair ? x[def.pair[0]] + (x[def.pair[1]] ? " — " + x[def.pair[1]] : "") : x }
function itemParse(def, t){ t = t.trim(); if(!def.pair) return t; var i = t.indexOf("—"), o = {}; o[def.pair[0]] = (i < 0 ? t : t.slice(0, i)).trim(); o[def.pair[1]] = i < 0 ? "" : t.slice(i + 1).trim(); return o }
/* 고친 값 저장 — 상품 이름이 바뀌면 그 상품의 판매 단어(seeds)·비중(share)도 따라가고, 뺀 상품의 판매 단어는 같이 뺀다 */
function profSave(p, ren, axRen){
  var patch = { profile: p }, names = (p.products || []).map(function(x){ return x.name });
  ren = ren || {}; axRen = axRen || {};   // 상품 이름 · 콘텐츠 축 이름이 바뀌면 그 씨앗 단어도 따라간다 (지운 축의 단어는 「축 없이」로)
  var sd = seedsOf().map(function(x){ return x.kind === "상품" && ren[x.product] ? Object.assign({}, x, { product: ren[x.product] }) : x.kind === "정체성" && x.axis && axRen[x.axis] ? Object.assign({}, x, { axis: axRen[x.axis] }) : x })
    .filter(function(x){ return x.kind !== "상품" || names.indexOf(x.product) >= 0 });
  if(JSON.stringify(sd) !== JSON.stringify(seedsOf())) patch.seeds = sd;
  var sh = (SETS[cur] || {}).share; if(sh){ var ns = {}; Object.keys(sh).forEach(function(k){ var nk = ren[k] || k; if(names.indexOf(nk) >= 0) ns[nk] = sh[k] }); patch.share = ns }
  ui.pedit = ""; ui.pdraft = {}; setS(patch);
}
function draft(key, val){ return (ui.pdraft || {})[key] != null ? ui.pdraft[key] : (val == null ? "" : val) }
function editBtns(key){ return "<button class=\"btn sm primary\" data-act=\"psave\" data-k=\"" + esc(key) + "\">저장</button><button class=\"btn sm\" data-act=\"pcancel\">취소</button>" }
function penBtn(key, label){ return "<button class=\"mk\" data-act=\"pedit\" data-k=\"" + esc(key) + "\" aria-label=\"" + esc(label) + " 고치기\" title=\"고치기\">✎</button>" }
/* 글 칸 하나 — 보기 ↔ 고치기 */
function ptextHtml(key, label, multi){
  var v = profNow()[key] || "";
  if(ui.pedit === key) return "<div class=\"pfield\"><span class=\"pl\">" + esc(label) + "</span>" +
    (multi ? "<textarea data-pfin=\"" + key + "\" rows=\"3\">" + esc(draft(key, v)) + "</textarea>" : "<input type=\"text\" data-pfin=\"" + key + "\" value=\"" + esc(draft(key, v)) + "\">") +
    "<div class=\"acts\">" + editBtns(key) + "</div></div>";
  return "<div class=\"pfield\"><span class=\"pl\">" + esc(label) + "</span><div class=\"pv\"><span>" + (v ? esc(v) : "<span class=\"muted\">비어 있음</span>") + "</span>" + penBtn(key, label) + "</div></div>";
}
/* 🧭 채널 컨셉 · 방향 — 동욱이 이 채널이 어떤 컨셉 · 방향인지 자유롭게 쓰는 글 (브랜드.json concept).
   앱이 맥에 보내는 일(키워드 추천 · 추천 · 구축 · 대본 · 🚀 자동 진행)마다 params.concept 로 실리고, 맥 Claude 는 이 글을 가장 먼저 따른다 (볼트 cmd.md).
   (2026-12-10 동욱 「브랜드 페이지에 내가 어떤 컨셉과 방향의 채널인지 써놓을테니 그걸 바탕으로 컨텐츠와 대본을 만들어주는 방식으로」) */
function conceptHtml(){
  var v = profNow().concept || "", on = ui.pedit === "concept";
  return "<section class=\"card concept\"><div class=\"card-h\"><h3>🧭 채널 컨셉 · 방향</h3>" + (v && !on ? "<button class=\"btn sm\" data-act=\"pedit\" data-k=\"concept\">✎ 고치기</button>" : "") + "</div>" +
    "<p class=\"lead\">어떤 컨셉과 방향의 채널인지 자유롭게 써 두세요 — 누구에게 · 무엇을 · 어떤 말투와 결로. Claude가 키워드 추천 · 콘텐츠 추천 · 구축 · 대본을 이 글을 가장 먼저 보고 만들어요.</p>" +
    (on ? "<textarea data-pfin=\"concept\" aria-label=\"채널 컨셉 · 방향\" placeholder=\"예) 누구에게 — 무엇을 해결해 주는 채널인지 · 어떤 말투와 결로 · 꼭 하는 것과 하지 않는 것 · 상품은 어떤 장면에서 보이는지\">" + esc(draft("concept", v)) + "</textarea><div class=\"acts\">" + editBtns("concept") + "</div>"
      : v ? "<p class=\"concept-v\">" + esc(v) + "</p>"
      : "<div class=\"acts\"><button class=\"btn primary\" data-act=\"pedit\" data-k=\"concept\">✎ 컨셉 · 방향 쓰기</button></div>") + "</section>";
}
/* 🎬 촬영 콘텐츠 컨셉(옛 이름 「찍는 방식」) + 📎 레퍼런스(shootRefs) — 이 브랜드 영상을 어떤 결 · 형식으로 찍을지 (브랜드.json shootStyle) + 「이 방식으로만 / 이 방식 + 넓게」(shootOnly, 기본 이 방식으로만).
   send() 가 컨셉과 같이 params.shoot {style, only} 로 싣고, 맥 Claude(콘텐츠 추천 · 대본)는 only 면 이 방식 안에서만, 아니면 이 방식을 중심에 두고 다른 형식도 섞어 낸다 (볼트 cmd.md).
   (2026-12-11 동욱 「내가 어떤 방식의 컨텐츠를 찍을거라는 설명 … 굳이 그 틀에 한정하지 않도록 끄고 켜기」) */
function shootOnly(){ var b = B() || {}; return b.shootOnly !== false }
function shootHtml(){
  var v = profNow().shootStyle || "", on = ui.pedit === "shootStyle", only = shootOnly();
  return "<section class=\"card concept shoot\"><div class=\"card-h\"><h3>🎬 촬영 콘텐츠 컨셉</h3>" + (v && !on ? "<button class=\"btn sm\" data-act=\"pedit\" data-k=\"shootStyle\">✎ 고치기</button>" : "") + "</div>" +
    (v && !on ? "" : "<p class=\"lead\">이 브랜드 영상을 어떤 결과 형식으로 찍을지 써 두고, 닮은 레퍼런스를 붙이세요 — 누가 나오고 · 어떻게 보여 주는지. 콘텐츠 추천과 대본이 이 컨셉에 맞춰 나와요.</p>") +   // 안내는 비었거나 고치는 중일 때만 (검증 낮음)
    (on ? "<textarea data-pfin=\"shootStyle\" aria-label=\"촬영 콘텐츠 컨셉\" placeholder=\"예) 동물 관찰 다큐 — 미리 짠 장면 없이 그날 일어난 일을 따라 찍고, 내레이션으로 「왜 그럴까」를 풀어 준다\">" + esc(draft("shootStyle", v)) + "</textarea><div class=\"acts\">" + editBtns("shootStyle") + "</div>"
      : v ? "<p class=\"concept-v\">" + esc(v) + "</p>"
      : "<div class=\"acts\"><button class=\"btn primary\" data-act=\"pedit\" data-k=\"shootStyle\">✎ 촬영 컨셉 쓰기</button></div>") +
    (v && !on ? "<div class=\"chips shoot-only\" role=\"group\" aria-label=\"촬영 컨셉에 얼마나 맞출지\">" +
      "<button class=\"chip" + (only ? " on" : "") + "\" data-act=\"shootonly\" data-v=\"1\" aria-pressed=\"" + only + "\">이 방식으로만</button>" +
      "<button class=\"chip" + (only ? "" : " on") + "\" data-act=\"shootonly\" data-v=\"0\" aria-pressed=\"" + !only + "\">이 방식 + 넓게</button></div>" +
      "<p class=\"lead\" style=\"margin-top:6px\">" + (only ? "추천과 대본이 이 컨셉 안에서만 나와요." : "이 컨셉을 중심에 두고, 더 잘 맞는 다른 형식(인터뷰 · 비교 실험 · 브이로그 …)도 섞어 추천해요 — 다른 형식이면 「다른 형식」이라고 표시해요.") + "</p>" : "") +
    plistHtml("shootRefs") + "</section>";   // 📎 레퍼런스 — 칸마다 ✎ · ✕, 넣기 (2026-12-11 동욱 「레퍼런스를 붙히는 거지 … 동물농장 처럼」)
}
/* 목록 칸 — 줄마다 ✎ · ✕, 맨 아래 넣기 */
function plistHtml(path){
  var def = PLIST[path], list = pget(profNow(), path) || [];
  return "<div class=\"pfield\"><span class=\"pl\">" + esc(def.label) + " <span class=\"num muted\">" + list.length + "</span></span>" + (def.what ? "<div class=\"it-d\">" + esc(def.what) + "</div>" : "") + "<div class=\"list\">" + list.map(function(x, i){
    var key = path + ":" + i;
    if(ui.pedit === key) return "<div class=\"it\"><div class=\"it-m\"><input type=\"text\" data-pfin=\"" + esc(key) + "\" value=\"" + esc(draft(key, itemText(def, x))) + "\"><div class=\"acts\">" + editBtns(key) + "</div></div></div>";
    return "<div class=\"it\"><div class=\"it-m\">" + (def.pair ? "<div><b>" + esc(x[def.pair[0]]) + "</b>" + (x[def.pair[1]] ? " " + esc(x[def.pair[1]]) : "") + "</div>" : "<div>" + esc(x) + "</div>") + "</div>" +
      penBtn(key, def.label) + "<button class=\"mk no\" data-act=\"pdel\" data-k=\"" + esc(key) + "\" aria-label=\"빼기\" title=\"빼기\">✕</button></div>";
  }).join("") + "</div>" +
    "<div class=\"row2\" style=\"margin-top:6px\"><input type=\"text\" data-pfin=\"" + esc(path + ":new") + "\" placeholder=\"" + esc(def.hint) + "\" value=\"" + esc(draft(path + ":new", "")) + "\"><button class=\"btn sm\" data-act=\"padd\" data-k=\"" + esc(path) + "\">넣기</button></div></div>";
}
/* 판매 상품 — 상품마다 상자 하나(.pbox): 위 띠는 상품(이름·설명 ✎ · 상품 ✕), 안쪽은 그 상품의 판매 단어(씨앗).
   상품 줄과 단어 줄이 같은 모양이라 헷갈리던 것을 나눔 (2026-11-17 동욱 「판매 상품과 단어가 구별되게」) — 맨 아래 ＋ 상품 더하기 */
function productsHtml(){
  var ps = profNow().products;
  return ps.map(function(p, i){
    var key = "prod:" + i;
    var head = ui.pedit === key ?
      "<div class=\"it-m\"><div class=\"prow\" style=\"margin-top:0\"><input type=\"text\" data-pfin=\"" + key + ":name\" maxlength=\"30\" placeholder=\"상품 이름\" value=\"" + esc(draft(key + ":name", p.name)) + "\">" +
        "<input type=\"text\" data-pfin=\"" + key + ":what\" maxlength=\"120\" placeholder=\"무엇을 파나 (한 줄)\" value=\"" + esc(draft(key + ":what", p.what)) + "\"></div><div class=\"acts\">" + editBtns(key) + "</div></div>"
      : "<div class=\"it-m\"><span class=\"tag p\">상품 " + (i + 1) + "</span><div class=\"pn\">" + esc(p.name) + "</div>" + (p.what ? "<div class=\"it-d\">" + esc(p.what) + "</div>" : "") + "</div>" +
        penBtn(key, p.name) + "<button class=\"mk no\" data-act=\"pdelprod\" data-i=\"" + i + "\" aria-label=\"" + esc(p.name) + " 빼기\" title=\"상품 빼기\">✕</button>";
    return "<div class=\"pbox\"><div class=\"pbox-h\">" + head + "</div><div class=\"pbox-b\">" + productWordsHtml(p.name) + "</div></div>";
  }).join("") +
    "<h4>＋ 상품 더하기</h4><div class=\"prow\"><input type=\"text\" data-pfin=\"prod:new:name\" maxlength=\"30\" placeholder=\"새 상품 이름\" value=\"" + esc(draft("prod:new:name", "")) + "\">" +
    "<input type=\"text\" data-pfin=\"prod:new:what\" maxlength=\"120\" placeholder=\"무엇을 파나 (한 줄)\" value=\"" + esc(draft("prod:new:what", "")) + "\"><button class=\"btn sm primary\" data-act=\"paddprod\">더하기</button></div>";
}
function pval(key){ var el = [].filter.call(document.querySelectorAll("[data-pfin]"), function(x){ return x.dataset.pfin === key })[0]; return el ? el.value.trim() : "" }
function profAct(name, el){
  var k = el && el.dataset.k, p = profNow();
  if(name === "pedit"){ ui.pedit = k; ui.pdraft = {}; render(); var f = [].filter.call(document.querySelectorAll("[data-pfin]"), function(x){ return x.dataset.pfin.indexOf(k) === 0 })[0]; if(f) f.focus(); return true }
  if(name === "shootonly"){ if(pastOn()){ toast(PAST_BLOCK); return true } p.shootOnly = el.dataset.v === "1"; profSave(p); var fv = el.dataset.v; setTimeout(function(){ var f = document.querySelector(".shoot [data-act=shootonly][data-v=\"" + fv + "\"]"); if(f) f.focus() }, 0); return true }   // 다시 그려도 키보드 초점은 누른 칩에   // 🎬 이 방식으로만 / 이 방식 + 넓게
  if(name === "pcancel"){ ui.pedit = ""; ui.pdraft = {}; render(); return true }
  if(name === "psave"){
    if(k.indexOf("prod:") === 0){
      var i = +k.split(":")[1], nm = pval(k + ":name"), old = p.products[i].name, ren = {};
      if(!nm){ alert("상품 이름을 적어 주세요."); return true }
      if(p.products.some(function(x, j){ return j !== i && x.name === nm })){ alert("같은 이름의 상품이 이미 있어요."); return true }
      if(nm !== old) ren[old] = nm;
      p.products[i] = Object.assign({}, p.products[i], { name: nm, what: pval(k + ":what") }); profSave(p, ren); return true;
    }
    if(k.indexOf(":") > 0){ var path = k.split(":")[0], j = +k.split(":")[1], t = pval(k), arr = pget(p, path) || [];
      var oldItem = arr[j], axRen = {};
      if(!t){ arr.splice(j, 1) } else arr[j] = itemParse(PLIST[path], t);
      if(path === "identity.axes" && t && oldItem && oldItem !== arr[j]) axRen[oldItem] = arr[j];
      pset(p, path, arr); profSave(p, null, axRen); return true }
    p[k] = pval(k); profSave(p); return true;
  }
  if(name === "pdel"){ var pp = k.split(":")[0], jj = +k.split(":")[1], a2 = pget(p, pp) || [];
    if(!confirm("「" + itemText(PLIST[pp], a2[jj]) + "」을 뺄까요?")) return true;
    a2.splice(jj, 1); pset(p, pp, a2); profSave(p); return true }
  if(name === "padd"){ var t2 = pval(k + ":new"); if(!t2){ alert("넣을 내용을 적어 주세요."); return true }
    var a3 = (pget(p, k) || []).concat([itemParse(PLIST[k], t2)]); pset(p, k, a3); profSave(p); return true }
  if(name === "pdelprod"){ var di = +el.dataset.i, dn = p.products[di].name;
    if(!confirm("「" + dn + "」 상품을 뺄까요? 이 상품의 판매 단어도 같이 빠져요.")) return true;
    p.products.splice(di, 1); profSave(p); return true }
  if(name === "paddprod"){ var nn = pval("prod:new:name"); if(!nn){ alert("새 상품 이름을 적어 주세요."); return true }
    if(p.products.some(function(x){ return x.name === nn })){ alert("같은 이름의 상품이 이미 있어요."); return true }
    p.products.push({ name: nn, what: pval("prod:new:what"), share: 5 }); profSave(p); return true }
  return false;
}
