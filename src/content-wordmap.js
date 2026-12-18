/* ── 🗺 내 축 · 기준단어 + ✨ 켜진 컨셉으로 기준단어 추천 (브랜드 탭, 🧭 컨셉 바로 아래 · 화면 문구 2026-12-19 「기준단어 / 씨앗단어」) ──
   2026-12-18 동욱: 「켜진 컨셉 기준 정체성 세부 단어, 구매자 욕구, 판매 단어를 실제 추천받고 선택 추가」 · 「브랜드에서 내 축·단어 함께 보고 바로 해당 키워드 찾기로」.
   ① 단어 지도 — 콘텐츠 축마다 넣은 정체성 세부 단어 · 구매자 욕구 · 상품마다 판매 단어를 한 카드에. 단어를 누르면 키워드 탭이 그 씨앗으로 열린다(data-go kw|seed=).
   ② 추천 — 「✨ 켜진 컨셉으로 단어 추천받기」 = cmd wordrec(scope 정체성 · 욕구 · 상품) → 맥 Claude 가 단어 추천.json(ct.data .wordrec)에
      {updatedAt, reqAt, conceptKey, concepts, items:[{for: 정체성|욕구|상품, axis?, product?, word, volume?, comp?, via, why, concept?, recommend}]} 을 쓴다(볼트 cmd.md wordrec).
      넣기는 동욱이 ＋를 누른 것만 — 정체성은 그 축의 씨앗 단어(seeds), 욕구는 브랜드 identity.needs(profSave), 상품은 그 상품의 판매 단어.
   예전 추천과 헷갈리지 않게: 보낼 때 ct.set wordRecAsk {at, key(켜진 컨셉 지문), titles} 를 남기고, 받은 추천의 reqAt · conceptKey 가 둘 다 그 at · key 와 같고
   지금 켜진 컨셉 지문도 같을 때만 「지금 컨셉 기준」으로 보인다(받은 시각만으로는 인정하지 않는다 — reqAt 을 안 돌려준 답은 「지난 추천」 · 2026-12-18 검수). 아니면 「지난 추천」으로 접고 이유를 쓴다. 옛 자료(for 없음)는 상품 추천으로 읽는다. */
function conceptOnList(b){ return conceptsOf(b).map(function(c, i){ return { c: c, i: i } }).filter(function(o){ return o.c.on !== false && conceptHas(o.c) }) }
function conceptTitles(b){ return conceptOnList(b).map(function(o){ return conceptName(o.c, o.i) }) }
function conceptKey(b){   // 켜진 컨셉의 지문 — 이름 · 방향 · 촬영 방식 · 레퍼런스 · 「켜진 컨셉으로만 / + 넓게」가 하나라도 바뀌면 달라진다
  b = b || B() || {};
  var on = conceptOnList(b); if(!on.length) return "none";
  var s = JSON.stringify([b.shootOnly !== false, on.map(function(o){ return [o.c.title || "", o.c.dir || "", o.c.shoot || "", (o.c.refs || []).map(function(r){ return [r.name || "", r.what || ""] })] })]), h = 5381;
  for(var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
function wrState(){
  var d = part("wordrec"), ask = (SETS[cur] || {}).wordRecAsk || null, busy = !!openCmd("wordrec");
  var mine = !!(d && ask && ask.at && d.reqAt === ask.at && d.conceptKey === ask.key);   // 이번 요청의 답 = 요청 시각 · 요청 때 컨셉 지문이 둘 다 맞을 때만
  var same = mine && ask.key === conceptKey();
  return { d: d, ask: ask, busy: busy, mine: mine, same: same, current: mine && same && !busy, odd: !!(d && ask && d.reqAt === ask.at && d.conceptKey !== ask.key) };
}
function wrItems(d){   // 아직 안 넣은 추천만 — 씨앗 단어 · 구매자 욕구에 이미 있는 말은 뺀다
  var have = {}, needs = ((profNow().identity || {}).needs) || [];
  seedsOf().forEach(function(x){ have[x.word] = 1 });
  return (((d || {}).items) || []).map(function(x){ return Object.assign({}, x, { for: x.for || (x.product ? "상품" : "정체성") }) }).filter(function(x){
    if(!x.word) return false;
    if(x.for === "욕구") return needs.indexOf(String(x.word).trim()) < 0;
    return !have[String(x.word).replace(/\s+/g, "")];
  }).sort(function(a, b){ return (b.recommend ? 1 : 0) - (a.recommend ? 1 : 0) || (b.volume || 0) - (a.volume || 0) });
}
function wordRecSend(){
  if(pastOn()){ toast(PAST_BLOCK); return }
  if(!DB || openCmd("wordrec")) return;
  var p = profNow(), sd = seedsOf(), axes = (p.identity || {}).axes || [];
  if(!p.products.length && !axes.length && !conceptsOn().length){ alert("컨셉 · 콘텐츠 축 · 판매 상품 중 하나는 먼저 넣어 주세요."); return }
  var at = new Date().toISOString(), key = conceptKey(), titles = conceptTitles();
  setS({ wordRecAsk: { at: at, key: key, titles: titles } });
  send("wordrec", "기준단어 추천 — " + (titles.length ? "켜진 컨셉 「" + titles.join(" · ") + "」 기준 " : "켜진 컨셉 없이 브랜드 정보 기준 ") + "정체성 기준단어 · 구매자 욕구 · 상품 기준단어", {
    reqAt: at, conceptKey: key, scope: ["정체성", "욕구", "상품"], max: SEED_MAX,
    axes: axes.map(function(a){ return { axis: a, words: seedsAt("정체성:" + a).map(function(x){ return x.word }) } }),
    identity: sd.filter(function(x){ return x.kind === "정체성" }).map(function(x){ return x.word }),
    needs: ((p.identity || {}).needs) || [],
    products: p.products.map(function(x){ return { name: x.name, what: x.what || "", words: sd.filter(function(y){ return y.kind === "상품" && y.product === x.name }).map(function(y){ return y.word }) } })
  });
}
function wrAct(name, el){
  if(name === "wordrec"){ wordRecSend(); return true }
  if(name === "wrjump"){
    var r = document.getElementById("wrres"), header = document.querySelector("header");
    if(r){
      // 고정 머리줄은 브랜드 수와 화면 너비에 따라 높이가 달라진다.
      r.style.scrollMarginTop = (header ? header.getBoundingClientRect().bottom + 12 : 12) + "px";
      r.scrollIntoView({ block: "start", behavior: "instant" });
      var f = r.querySelector("h4");
      if(f){ f.tabIndex = -1; f.focus({ preventScroll: true }) }
    }
    return true;
  }   // 누른 사람이 직접 고른 이동만
  if(name === "wrid"){ var ax = el.dataset.axis || "", axes = (profNow().identity || {}).axes || []; addSeed(ax && axes.indexOf(ax) >= 0 ? "정체성:" + ax : "정체성", el.dataset.w); return true }   // 지운 축이면 「축 없이」로
  if(name === "wrneed"){ if(pastOn()){ toast(PAST_BLOCK); return true }
    var w = String(el.dataset.w || "").trim(), p = profNow(); if(!w) return true;
    p.identity.needs = (p.identity.needs || []).slice(); if(p.identity.needs.indexOf(w) >= 0){ toast("「" + w + "」은 이미 구매자 욕구에 있어요"); return true }
    p.identity.needs.push(w); profSave(p); toast("구매자 욕구에 「" + w + "」을 넣었어요"); return true }
  return false;
}
/* 단어 칩 — 누르면 키워드 탭에서 그 씨앗의 연관 검색어 (n = 받은 검색어 수, ★ = 고른 수) */
function wmWordChip(x, s, all){   // all = scored() 한 번만 — 단어마다 다시 세지 않게
  var it = all.filter(function(y){ return (y.seed || []).indexOf(x.word) >= 0 }), pins = it.filter(function(y){ return s.pin[y.kw] }).length;
  return "<button class=\"chip wm-w\" data-go=\"kw|seed=" + esc(x.word) + "\" title=\"「키워드 찾기」에서 「" + esc(x.word) + "」로 찾은 씨앗단어 후보 보기\"><i class=\"dot " + (x.kind === "상품" ? "p" : "i") + "\"></i>" + esc(x.word) +
    "<span>" + (seedRun(x.word) ? it.length + (pins ? " ★" + pins : "") : seedsPending() ? "받는 중" : "아직") + "</span></button>";
}
function wmRow(tag, name, words, s, empty, all){
  return "<div class=\"wm-row\"><div class=\"wm-h\">" + tag + (name ? " <b>" + esc(name) + "</b>" : "") + "</div><div class=\"chips\">" +
    (words.length ? words.map(function(x){ return wmWordChip(x, s, all) }).join("") : "<span class=\"it-d\">" + empty + "</span>") + "</div></div>";
}
function wordMapHtml(){
  var p = profNow(), s = S(), all = scored(), axes = (p.identity || {}).axes || [], loose = seedsAt("정체성"), needs = (p.identity || {}).needs || [];
  var h = "<section class=\"card\" id=\"wmap\"><div class=\"card-h\"><h3>🗺 내 축 · 기준단어</h3><button class=\"chip\" data-go=\"kw\">키워드 찾기 →</button></div>" +
    wordRecTopHtml() +   // ✨ 추천받기 — 카드 맨 위(브랜드 첫 화면에서 바로 보이게) · 결과는 이 카드 맨 아래
    "<p class=\"lead\"><b>기준단어</b>는 나를 분명히 나타내는 말이에요. 누르면 그 말로 찾은 <b>씨앗단어 후보</b>가 열려요. 검색량과 내 채널의 결을 보고 ★로 고른 말이 <b>씨앗단어</b>예요. 숫자는 후보 수, ★는 고른 수예요. 상품별 기준단어와 구매자가 원하는 것은 따로 표시해요.</p>" +
    axes.map(function(a, i){ return wmRow("<span class=\"tag i\">축 " + (i + 1) + "</span>", a, seedsAt("정체성:" + a), s, "아직 기준단어 없음 — 아래 추천에서 ＋하거나 「채널 정체성」에서 넣어요", all) }).join("") +
    (loose.length || !axes.length ? wmRow("<span class=\"tag i\">축 없이</span>", "", loose, s, "콘텐츠 축이 아직 없어요 — 「채널 정체성」에서 축을 더해요", all) : "") +
    "<div class=\"wm-row\"><div class=\"wm-h\"><span class=\"tag\">구매자 욕구</span></div><div class=\"chips\">" + (needs.length ? needs.map(function(n){ return "<span class=\"tag wm-need\">" + esc(n) + "</span>" }).join("") : "<span class=\"it-d\">아직 없음 — 사는 사람이 진짜 원하는 것이에요. 아래 추천에서 ＋하거나 「채널 정체성」에서 넣어요</span>") + "</div></div>" +
    (p.products || []).map(function(x){ return wmRow("<span class=\"tag p\">상품</span>", x.name, seedsAt("상품:" + x.name), s, "아직 상품 기준단어 없음", all) }).join("");
  return h + wordRecPanelHtml() + "</section>";
}
/* ✨ 추천 칸 — 지금 컨셉 기준이면 펼쳐 보이고, 아니면 「지난 추천」으로 접는다 */
function wrWhen(iso){ return iso ? String(iso).slice(5, 16).replace("T", " ").replace("-", "/") : "" }
function wordRecLabel(busy){ return busy ? "맥이 기준단어 고르는 중…" : conceptTitles().length ? "✨ 켜진 컨셉으로 기준단어 추천받기" : "✨ 브랜드 정보로 기준단어 추천받기" }   // 컨셉이 모두 꺼졌으면 브랜드 정보 기준이라고 단추에 바로
/* 🗺 카드 맨 위 — 추천받기 단추 · 무엇을 기준으로 · 결과가 어디에 뜨는지 */
function wordRecTopHtml(){
  var st = wrState(), titles = conceptTitles();
  return "<div class=\"wr-top\"><button class=\"btn sm primary\" data-act=\"wordrec\"" + (st.busy ? " disabled" : "") + ">" + wordRecLabel(st.busy) + "</button>" +
    "<span class=\"it-d\">" + (titles.length ? "기준: 켜진 컨셉 「" + esc(titles.join(" · ")) + "」" : "기준: 켜진 컨셉이 없어서 브랜드 정보(소개 · 타깃 · 축 · 상품)만") + " · 결과는 이 칸 맨 아래 「✨ 기준단어 추천 결과」에 떠요 (구매자 욕구 추천도 같이)" + (st.current ? " — 지금 받은 것이 있어요" : "") + "</span><button class=\"chip\" data-act=\"wrjump\">결과 보기 ↓</button></div>";
}
function wordRecPanelHtml(){
  var st = wrState(), titles = conceptTitles(), its = wrItems(st.d);
  var h = "<div class=\"wr\" id=\"wrres\"><h4>✨ 기준단어 추천 결과</h4>" +
    "<p class=\"lead\">" + (titles.length ? "켜진 컨셉 「" + esc(titles.join(" · ")) + "」" : "켜진 컨셉이 없어서 브랜드 정보") + "를 기준으로 맥 Claude가 정체성 기준단어 · 구매자 욕구 · 상품 기준단어 후보를 골라 와요. 받기는 이 칸 맨 위 단추 · 넣는 건 ＋를 누른 것만이에요.</p>";
  if(st.busy) h += "<p class=\"note\" style=\"margin-top:8px\">맥 Claude가 고르고 있어요 (몇 분, 맥이 켜져 있어야 해요). 끝나면 여기에 「지금 컨셉 기준」으로 떠요.</p>";
  else if(!st.d) h += "<p class=\"it-d\">아직 받은 추천이 없어요 — 이 칸 맨 위 「" + esc(wordRecLabel(false)) + "」을 누르세요.</p>";
  if(!its.length){ if(st.current) h += "<p class=\"lead\" style=\"margin-top:8px\">이번 추천은 다 넣었거나 이미 있는 말이에요.</p>"; return h + "</div>" }
  var body = wrGroupsHtml(its, st.current);
  if(st.current) return h + "<p class=\"it-d wr-when\"><span class=\"tag ok\">지금 컨셉 기준</span> " + esc(wrWhen(st.d.updatedAt)) + " 받음 · 진한 칸이 Claude가 넣자고 권한 말</p>" + body + "</div>";
  var why = st.busy ? "새 추천을 받는 중이라 이건 지난 추천이에요"
    : st.odd ? "요청 때 컨셉과 답의 기준이 달라요 — 다시 받아 보세요"
    : st.mine ? "받은 뒤 켜진 컨셉(이름 · 방향 · 촬영 · 레퍼런스 · 맞추는 정도)이 바뀌었어요 (그때: " + ((st.ask.titles || []).length ? "「" + st.ask.titles.join(" · ") + "」" : "컨셉 없음") + ") — 다시 받아 보세요"
    : "지금 컨셉을 기준으로 받기 전의 추천이에요";
  return h + "<details class=\"wbox wr-old\" data-wbox=\"_wrold\"" + ((ui.wOpen || {})._wrold ? " open" : "") + "><summary><b>지난 추천 " + its.length + "개</b><span class=\"wsum\">" + esc(wrWhen((st.d || {}).updatedAt)) + " · " + esc(why) + "</span></summary><div class=\"wbody\">" + body + "</div></details></div>";
}
function wrGroupsHtml(its, live){
  var axes = (profNow().identity || {}).axes || [], prods = (profNow().products || []).map(function(x){ return x.name }), out = "";
  var chip = function(x, act, extra){ var w = x.for === "욕구" ? String(x.word).trim() : String(x.word).replace(/\s+/g, "");
    return "<button class=\"chip" + (x.recommend && live ? " on" : "") + "\" data-act=\"" + act + "\" data-w=\"" + esc(w) + "\"" + extra + " title=\"" + esc([x.why, x.concept ? "컨셉 「" + x.concept + "」" : ""].filter(Boolean).join(" · ")) + "\">＋ " + esc(w) +
      (x.volume ? " <span class=\"num muted\">월 " + fmt(x.volume) + "</span>" : "") + "</button>" };
  var group = function(tag, name, list, act, extra){ if(!list.length) return "";
    out += "<div class=\"wm-row\"><div class=\"wm-h\">" + tag + (name ? " <b>" + esc(name) + "</b>" : "") + "</div><div class=\"chips\">" + list.map(function(x){ return chip(x, act, extra(x)) }).join("") + "</div></div>" };
  var idn = its.filter(function(x){ return x.for === "정체성" });
  axes.forEach(function(a, i){ group("<span class=\"tag i\">축 " + (i + 1) + "</span>", a, idn.filter(function(x){ return x.axis === a }), "wrid", function(){ return " data-axis=\"" + esc(a) + "\"" }) });
  group("<span class=\"tag i\">정체성 · 축 없이</span>", "", idn.filter(function(x){ return axes.indexOf(x.axis) < 0 }), "wrid", function(){ return "" });
  group("<span class=\"tag\">구매자 욕구</span>", "", its.filter(function(x){ return x.for === "욕구" }), "wrneed", function(){ return "" });
  prods.forEach(function(n){ var list = its.filter(function(x){ return x.for === "상품" && x.product === n }), room = SEED_MAX - seedsAt("상품:" + n).length;
    group("<span class=\"tag p\">상품 기준단어</span>", n, list, "wordadd", function(){ return " data-key=\"상품:" + esc(n) + "\"" + (room > 0 ? "" : " disabled") }) });
  var gone = its.filter(function(x){ return x.for === "상품" && prods.indexOf(x.product) < 0 }).length;
  return out + (gone ? "<p class=\"it-d\">지금은 없는 상품의 추천 " + gone + "개는 뺐어요.</p>" : "") +
    "<details style=\"margin-top:6px\"><summary>추천 이유 · 따른 컨셉</summary><div class=\"list\">" + its.map(function(x){
      return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc(x.word) + "</b> <span class=\"tag" + (x.for === "상품" ? " p" : x.for === "정체성" ? " i" : "") + "\">" + esc(x.for === "상품" ? "상품 기준단어 · " + (x.product || "") : x.for === "정체성" ? "정체성 기준단어" + (x.axis ? " · " + x.axis : "") : "구매자 욕구") + "</span>" + (x.recommend ? " <span class=\"tag ok\">권함</span>" : "") + "</div><div class=\"it-d\">" +
        [x.volume ? "월 " + fmt(x.volume) : "", x.comp ? "경쟁 " + esc(x.comp) : "", x.via ? esc(x.via) : "", x.concept ? "컨셉 「" + esc(x.concept) + "」" : "", esc(x.why || "")].filter(Boolean).join(" · ") + "</div></div></div>" }).join("") + "</div></details>";
}
