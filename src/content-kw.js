/* ── 키워드 탭 — 점수 매기기 · 비율대로 후보 뽑기 · 화면 ──
   점수(0~100) = 씨앗과 가까움 · 검색량 · 광고 클릭률 · 상승세 · 경쟁 적음의 가중 평균. 비중은 동욱이 ⚙ 설정 › 단계별 기준 「키워드」 칸에서 정한 순서다
   (content-kwcrit.js · ct.set kwCrit — 여기에 비중을 적지 않는다, 2026-11-17 믹서 kw_*·id_* 대신).
   클릭률은 월 검색 200 미만이면 그만큼 덜 믿는다 (검색 20에 클릭 4번이면 20%가 나오므로).
   검색량은 로그로 눌러 큰 키워드 하나가 다 가져가지 않게 한다. 상승세 = 구글 트렌드 최근 4주 ÷ 그 앞 8주. */
/* 다른 도구에서 가져온 보는 법 (자료는 네이버 검색광고 값 그대로 — 새로 추정하지 않는다)
     난이도 (Ahrefs 키워드 난이도) = 광고 경쟁: 경쟁정도 높음 + 노출 광고 9개 이상 → 어려움 · 노출 광고 5개 이하나 경쟁정도 낮음 → 쉬움 · 그 사이 보통
     주제 묶음 (Ahrefs 상위 주제) = 브랜드.json clusters 의 말이 든 키워드끼리 묶어 검색량을 더한다 — 키워드 하나가 아니라 주제의 크기를 본다
     빈 곳 (Ahrefs 콘텐츠 갭) = 구매 결인 상품 키워드인데 아직 조사하지 않았고, 레퍼런스 검색어·추천 제목 어디에도 안 나온 것 */
/* 씨앗 단어 — 브랜드마다 「브랜드 정체성 단어」와 「상품별 판매 단어」를 동욱이 넣고 뺀다 (브랜드 탭 · 한 쪽에 SEED_MAX 개까지).
   맥이 씨앗마다 연관 검색어를 받아 키워드.json 에 seed 를 달아 둔다 (content_app.py seeds). 받는 곳(seedSrc) = 네이버 검색광고 · 구글 트렌드 · 둘 다.
   고친 것은 ct.set(Supabase)에 바로 쓰이고, 맥 동기화가 설정.json 과 브랜드.json 정본에도 적는다 → ct.data/<브랜드> 도 따라 바뀐다. */
var SEED_MAX = 10;
var SEED_SRC = [["naver", "네이버 검색광고"], ["google", "구글 트렌드"], ["both", "둘 다"]];
function seedsOf(){ return ((SETS[cur] || {}).seeds || (B() && B().seeds) || []).filter(function(x){ return x.word }) }
function seedSrc(){ return (SETS[cur] || {}).seedSrc || (B() && B().seedSrc) || "naver" }
function isFar(x, word){ return (x.far || []).indexOf(word) >= 0 }   // 씨앗이 안 든 말 — 구글 관련 검색어로만 들어온 것
/* 씨앗 하나의 연관 검색어 — 「씨앗과 가까움」은 그 씨앗으로 다시 재서 점수를 매기고 점수 순 (순위 기준 kwCrit) */
function seedItems(word, far){
  var w = kwWeights();
  return scored().filter(function(x){ return (x.seed || []).indexOf(word) >= 0 && (far == null || isFar(x, word) === far) }).map(function(x){
    var rel = relTo(word, x.kw); return Object.assign({}, x, { rel: rel, score: Math.round(wsum([[w.rel, rel], [w.vol, x.sc.vol], [w.ctr, x.sc.ctr], [w.rise, x.sc.rise], [w.comp, x.sc.comp]])) });
  }).sort(function(a, b){ return b.score - a.score || b.total - a.total });
}
function seedRun(word){ var k = part("kw"); return ((k && k.seeds) || []).filter(function(x){ return x.word === word })[0] || null }
function seedsPending(){   // 맥이 아직 안 받은 씨앗이 있거나 받는 곳이 바뀌었을 때만 — 씨앗을 빼기만 한 것은 다시 받지 않는다 (2026-11-18 검증: 뺀 뒤 「받는 중」이 안 사라지던 것)
  if(pastPart("kw")) return false;   // 🕘 옛 키워드 기록을 보는 중 — 지금 씨앗과 견주지 않는다
  var k = part("kw"), have = ((k && k.seeds) || []).map(function(x){ return x.word });
  return seedsOf().some(function(x){ return have.indexOf(x.word) < 0 }) || (!!k && (k.seedSrc || "naver") !== seedSrc());
}
function seedRowHtml(x, s){
  var r = seedRun(x.word), n = seedItems(x.word, false), nf = seedItems(x.word, true).length;
  return "<div class=\"it seed-it\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc(x.word) + "</b></div>" +
    "<div class=\"it-d\">" + (r ? "씨앗단어 후보 " + n.length + "개" + (nf ? " · 구글이 같이 찾은 말 " + nf + "개" : "") + " · 검색량 합 월 " + fmt(n.reduce(function(a, y){ return a + y.total }, 0)) + " · ★ 씨앗단어 " + n.filter(function(y){ return s.pin[y.kw] }).length +
      (r.at ? " · " + seedGotDay(x.word) : "") + (r.error ? " · <span class=\"down\">" + esc(r.error) + "</span>" : "") : (seedsPending() ? "맥이 받는 중" : "아직 안 받음")) + "</div></div>" +
    "<button class=\"btn sm\" data-go=\"kw|seed=" + esc(x.word) + "\">후보 보기</button><button class=\"mk mk44\" data-act=\"seedagain\" data-word=\"" + esc(x.word) + "\"" + (seedAgainBusy() ? " disabled" : "") + " aria-label=\"기준단어 " + esc(x.word) + " 씨앗단어 후보 다시 받기\" title=\"후보 지금 다시 받기\">🔍</button><button class=\"mk mk44 no\" data-act=\"seeddel\" data-word=\"" + esc(x.word) + "\" aria-label=\"기준단어 " + esc(x.word) + " 빼기\" title=\"기준단어에서 빼기\">✕</button></div>";
}
function seedAddHtml(key, n, hint){   // key = "정체성" 또는 "상품:<상품 이름>"
  if(n >= SEED_MAX) return "";
  return "<div class=\"row2\" style=\"margin-top:6px\"><input type=\"text\" data-addseed=\"" + esc(key) + "\" maxlength=\"20\" placeholder=\"" + esc(hint) + "\" value=\"" + esc((ui.seedDraft || {})[key] || "") + "\">" +
    "<button class=\"btn sm primary\" data-act=\"seedadd\" data-key=\"" + esc(key) + "\">넣기</button></div>";
}
function seedSrcHtml(){
  var v = seedSrc();
  return "<div class=\"chips\">" + SEED_SRC.map(function(o){ return "<button class=\"chip" + (v === o[0] ? " on" : "") + "\" data-act=\"seedsrc\" data-v=\"" + o[0] + "\">" + o[1] + "</button>" }).join("") + "</div>" +
    "<p class=\"lead\" style=\"margin-top:6px\">네이버 = 한국 검색량·광고 클릭률(살 사람이 찾는 말) · 구글 트렌드 = 관련 검색어의 인기와 상승세(요즘 뜨는 말) · 둘 다 = 구글에서 나온 말에도 네이버 검색량을 붙여요. 바꾸면 맥이 다시 받아요.</p>";
}
function seedPendingHtml(){
  var a = seedAgainBusy() && seedAgain();
  if(a) return "<p class=\"note\" style=\"margin-top:10px\">맥이 " + ((a.words || []).length ? "「" + esc(a.words.join(" · ")) + "」" : "기준단어 전부") + " 씨앗단어 후보를 다시 받는 중이에요 (1분 안팎, 맥이 켜져 있어야 해요).</p>";
  return seedsPending() ? "<p class=\"note\" style=\"margin-top:10px\">기준단어나 받는 곳이 바뀌었어요 — 맥이 씨앗단어 후보를 받는 중이에요 (1분 안팎, 맥이 켜져 있어야 해요).</p>" : "";
}
/* 🔍 다시 받기 — 씨앗 하나 또는 전부 (2026-12-11 동욱 「내가 만든 씨앗으로 키워드를 찾는 검색 버튼이 없지?」 — 전에는 씨앗을 넣거나 바꿀 때만 맥이 알아서 받고, 한 번 받은 씨앗은 다시 받을 길이 없었다).
   설정 seedAgain {at, words(빈 칸 = 전부)} → 맥(content_app.py _auto_seeds)이 15초 안에 보고 그 씨앗만 다시 받은 뒤 키워드.json againAt 에 그 at 을 적는다 */
function seedAgain(){ return (SETS[cur] || {}).seedAgain || null }
function seedAgainBusy(){
  var a = seedAgain(), k = part("kw");
  return !!(a && a.at && !pastPart("kw") && !(k && k.againAt === a.at) && Date.now() - Date.parse(a.at) < 15 * 60000);   // 15분이 지나도 안 끝났으면 막힌 것으로 보고 다시 누를 수 있게
}
function seedGotDay(word){   // 「MM/DD 받음」 — 받은 지 14일이 넘으면 주황 + 「· 오래됨」 (2026-12-11 동욱 「넣어」 제안 2: 언제 다시 받을지 보이게)
  var r = seedRun(word); if(!(r && r.at)) return "";
  var t = String(r.at).slice(5, 10).replace("-", "/") + " 받음", age = Date.now() - Date.parse(r.at);
  return age > 14 * 864e5 ? "<span class=\"seed-old\" title=\"받은 지 2주가 넘었어요 — 🔍로 다시 받아 보세요\">" + t + " · 오래됨</span>" : t;
}
function seedAgainBtn(word, cls){
  var busy = seedAgainBusy();
  return "<button class=\"" + (cls || "btn sm") + "\" data-act=\"seedagain\"" + (word ? " data-word=\"" + esc(word) + "\"" : "") + (busy ? " disabled" : "") +
    " title=\"" + (word ? "「" + esc(word) + "」로 찾은 씨앗단어 후보를 지금 다시 받아요" : "기준단어 전부의 씨앗단어 후보를 지금 다시 받아요") + "\">" + (busy ? "맥이 받는 중…" : word ? "🔍 「" + esc(word) + "」 다시 받기" : "🔍 기준단어 전부 다시 받기") + "</button>";
}
/* 브랜드 탭 — 판매 상품 카드 안, 상품마다 「상품 기준단어」 */
function productWordsHtml(name){   // 접힌 상자 — 펴면 판매 단어 줄 · Claude 추천 · 넣기 (content-words.js)
  var key = "상품:" + name, n = seedsAt(key).length;
  return wordBoxHtml(key, "<span class=\"pw-h\" style=\"margin:0\"><i class=\"dot p\"></i>상품 기준단어</span> ", wordListHtml(key, "「" + name + "」 상품 기준단어 넣기").replace(/<div class="row2"/, wordRecHtml(name, n) + "<div class=\"row2\""));
}
/* 판매 단어 Claude 추천 (2026-11-17 동욱 "판매 단어도 너가 추천해 주고 넣을 수 있게 — 검색어 기반도 좋고")
   「✨ 켜진 컨셉으로 단어 추천받기」 → cmd wordrec → 맥 Claude 가 상품마다 네이버 검색량·연관 검색어를 보고 고른 단어를
   단어 추천.json(ct.data .wordrec) items 에 쓴다 (2026-12-18부터 정체성 · 구매자 욕구도 같이 — 모양과 「지난 추천」 가르기는 content-wordmap.js).
   앱은 상품 칸 안에 추천을 보여 주고 ＋(하나) · 「추천 전부 넣기」로 씨앗 단어에 넣는다 — 넣은 단어는 추천에서 빠진다 */
function wordRecs(name){   // 지금 켜진 컨셉 기준으로 받은 추천만 상품 칸에 (지난 추천은 브랜드 탭 「🗺 내 축 · 단어」에 접어 둔다 — content-wordmap.js wrState)
  var st = wrState(); if(!st.current) return [];
  return wrItems(st.d).filter(function(x){ return x.for === "상품" && x.product === name });
}
function wordRecBarHtml(){   // 판매 상품 카드 위 — 추천받기는 「🗺 내 축 · 단어」의 추천과 같은 일(정체성 · 욕구 · 판매 단어 한 번에)
  var st = wrState();
  return "<div class=\"acts\" style=\"margin:4px 0 8px\"><button class=\"btn sm\" data-act=\"wordrec\"" + (st.busy ? " disabled" : "") + ">" +
    wordRecLabel(st.busy) + "</button>" +
    "<span class=\"muted\" style=\"font-size:13px\">" + (st.current ? "지금 컨셉 기준 추천 " + esc(wrWhen(st.d.updatedAt)) + " — 상품 칸을 펴면 보여요" : "기준단어(정체성 · 상품)와 구매자 욕구를 한 번에 골라 와요 — 결과는 위 「🗺 내 축 · 기준단어」와 상품 칸에") + "</span></div>";
}
function wordRecHtml(name, n){
  var rs = wordRecs(name);
  if(!rs.length) return "";
  var room = Math.max(0, SEED_MAX - n), rec = rs.filter(function(x){ return x.recommend }).slice(0, room);
  return "<div class=\"wrec\" style=\"margin-top:8px\"><div class=\"it-d\"><span class=\"tag p\">Claude 추천</span> 진한 칸이 추천 · ＋를 누르면 상품 기준단어로 들어가요" + (room ? "" : " · 이 상품은 " + SEED_MAX + "개가 다 찼어요 — 하나 빼고 넣으세요") + "</div><div class=\"chips\" style=\"margin-top:4px\">" +
    rs.map(function(x){
      var w = String(x.word).replace(/\s+/g, "");
      return "<button class=\"chip" + (x.recommend ? " on" : "") + "\" data-act=\"wordadd\" data-key=\"상품:" + esc(name) + "\" data-w=\"" + esc(w) + "\" title=\"" + esc(x.why || "") + "\"" + (room ? "" : " disabled") + ">＋ " + esc(w) +
        (x.volume ? " <span class=\"num muted\">월 " + fmt(x.volume) + "</span>" : "") + "</button>";
    }).join("") + "</div>" +
    (rec.length ? "<div class=\"acts\" style=\"margin-top:6px\"><button class=\"btn sm\" data-act=\"wordrecall\" data-key=\"상품:" + esc(name) + "\" data-ws=\"" + esc(rec.map(function(x){ return String(x.word).replace(/\s+/g, "") }).join(",")) + "\">추천 " + rec.length + "개 전부 넣기</button></div>" : "") +
    "<details style=\"margin-top:6px\"><summary>추천 이유</summary><div class=\"list\">" + rs.map(function(x){
      return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc(x.word) + "</b>" + (x.recommend ? " <span class=\"tag p\">추천</span>" : "") + "</div><div class=\"it-d\">" +
        [x.volume ? "월 " + fmt(x.volume) : "", x.comp ? "경쟁 " + esc(x.comp) : "", x.via ? esc(x.via) : "", esc(x.why || "")].filter(Boolean).join(" · ") + "</div></div></div>" }).join("") + "</div></details></div>";
}
/* 키워드 탭 맨 위 — 기준단어를 고르면 그 말로 찾은 씨앗단어 후보. 기준단어 고치기는 브랜드 탭 한 곳에서 */
function seedsHtml(){
  var sd = seedsOf(), s = S(), src = SEED_SRC.filter(function(o){ return o[0] === seedSrc() })[0];
  var help = "<details class=\"help\"><summary>기준단어 · 씨앗단어 자세히</summary><p class=\"lead\">후보는 정체성 · 상품 기준단어마다 받은 연관 검색어예요. 후보 중 검색량과 내 결(채널 방향 · 대상)에 맞는 말에 ★을 누르면 씨앗단어가 되고, 다음 단계(조사 · 추천 · 대본)는 씨앗단어 위주로 가요. ★는 직접 또는 자동으로 고른 표시예요. 점수는 글자가 얼마나 겹치는지 보니, 그 말을 찾는 사람이 내 채널에서 원하는 답을 얻을 수 있을지도 살펴보세요. 기준단어는 브랜드 탭에서 고쳐요.</p>" + dsLine("word") + dsLine("kw") + "</details>";
  var h = sd.length ? "" : "<section class=\"card\"><p class=\"note\">아직 기준단어가 없어요. <button class=\"btn sm\" data-go=\"brand\">브랜드 탭에서 넣기 →</button></p></section>";
  var pickW = ui.seed && sd.some(function(x){ return x.word === ui.seed }) ? ui.seed : (sd[0] || {}).word;
  if(pickW){
    var all0 = seedItems(pickW), tab0 = ui.sTab || "naver", more = ui.seedMore || 15;
    var kc = kwCrit(), inT = all0.filter(function(x){ return inTab(viaOf(x, pickW), tab0) && kwShown(x, pickW) });   // 순위 기준(kwCrit) — 최소 검색량·가까움·씨앗 글자가 안 든 말 보기
    var near = inT.filter(function(x){ return kc.far === "mix" || !isFar(x, pickW) }), far = kc.far === "fold" ? inT.filter(function(x){ return isFar(x, pickW) }) : [];
    h += "<section class=\"card\" id=\"seed-list\"><div class=\"card-h\"><h3>「" + esc(pickW) + "」 씨앗단어 후보</h3><span class=\"n\">" + all0.length + "개</span></div><p class=\"it-d\" style=\"margin:0 0 6px\"><b>기준단어</b>(나를 분명히 나타내는 말) → <b>씨앗단어 후보</b>(그 말로 찾은 연관 검색어) → <b>★ 씨앗단어</b>(검색량과 채널의 결을 보고 고른 말)</p><div class=\"chips seedchips\">" +
      sd.map(function(x){ return "<button class=\"chip" + (x.word === pickW ? " on" : "") + "\" data-ui=\"seed=" + esc(x.word) + "\"><i class=\"dot " + (x.kind === "상품" ? "p" : "i") + "\"></i>" + esc(x.word) + "<span>" + seedItems(x.word).filter(function(y){ return kwShown(y, x.word) }).length + "</span></button>" }).join("") + "</div>" +
      "<div class=\"acts seedagain\">" + seedAgainBtn(pickW, "btn sm primary") + seedAgainBtn("") + (seedGotDay(pickW) ? "<span class=\"it-d\">「" + esc(pickW) + "」 " + seedGotDay(pickW) + "</span>" : "") + "</div>" +
      seedPendingHtml() + srcTabsHtml("sTab", all0.filter(function(y){ return kwShown(y, pickW) }), pickW) + help + kwRecSeedHtml(pickW) +
      (tab0 !== "naver" && seedSrc() === "naver" ? "<p class=\"note\" style=\"margin-top:8px\">지금은 네이버에서만 받아요. 구글 트렌드도 보려면 ⚙ 설정 › 단계별 기준 「1 기준단어」에서 「둘 다」로 바꾸세요.</p>" : "") +
      "<div class=\"list\" style=\"margin-top:6px\">" + (near.slice(0, more).map(function(x){ return kwRow(x, s, true) }).join("") || "<p class=\"empty\">" + (tab0 === "both" ? "네이버와 구글 둘 다에서 나온 말이 아직 없어요." : "이 칸에 나온 연관 검색어가 없어요.") + "</p>") + "</div>" +
      (near.length > more ? "<div class=\"acts\"><button class=\"btn sm\" data-ui=\"seedMore=" + (more + 25) + "\">더 보기 (" + (near.length - more) + "개 남음)</button></div>" : "") +
      (far.length ? "<details style=\"margin-top:12px\"><summary>「" + esc(pickW) + "」 글자가 안 든 후보 " + far.length + "개 — 네이버·구글이 같이 찾은 관련 검색어</summary><div class=\"list\" style=\"margin-top:6px\">" +
        far.map(function(x){ return kwRow(x, s, true) }).join("") + "</div></details>" : "") + "</section>";
  }
  return h + kwRecBarHtml();
}
/* 네이버 · 구글 트렌드 · 둘 다(겹침) 칸 (2026-11-17 동욱: "구글 트렌드와 네이버 둘 다 검색하는 게 따로 보이고, 중복해서 트렌드인 걸 3탭으로").
   via = 그 말을 낸 곳 — 맥이 씨앗마다(키워드.json via{씨앗: [...]}) · 단어 후보마다(단어 후보.json via [...]) 적는다. 예전 자료는 src · gTop 으로 짐작한다 */
var SRC_TABS = [["naver", "네이버"], ["google", "구글 트렌드"], ["both", "둘 다 — 겹치는 말"]];
function viaOf(x, word){
  var v = Array.isArray(x.via) ? x.via : (x.via || {})[word]; if(v) return v;
  var o = []; if((x.src || ["naver"]).indexOf("naver") >= 0 && !isFar(x, word)) o.push("naver"); if(x.gTop != null || x.gRise) o.push("google"); return o;
}
function inTab(v, t){ return t === "both" ? v.length === 2 : v.indexOf(t) >= 0 }
function srcTabsHtml(key, items, word){
  var t = ui[key] || "naver";
  return "<div class=\"subnav\" style=\"margin:10px 0 0\">" + SRC_TABS.map(function(o){ return "<button class=\"" + (t === o[0] ? "on" : "") + "\" data-ui=\"" + key + "=" + o[0] + "\">" + o[1] + " <span class=\"num\">" + items.filter(function(x){ return inTab(viaOf(x, word), o[0]) }).length + "</span></button>" }).join("") + "</div>" +
    "<p class=\"lead\" style=\"margin-top:6px\">" + { naver: "네이버 = 한국에서 한 달에 몇 번 검색되나(살 사람이 찾는 말인지는 클릭률로)", google: "구글 트렌드 = 이 기준단어와 같이 검색되는 말의 인기(0~100)와 요즘 오르는 정도(▲)", both: "둘 다 = 네이버와 구글 트렌드에 모두 나온 말이에요. 월 검색량은 따로 확인하세요." }[t] + "</p>";
}
/* 기준단어 후보 찾기 — 넓은 말 하나로 네이버 · 구글 연관 검색어를 받아, 정체성 기준단어나 상품 기준단어로 넣을 후보를 고른다 (2026-11-17 동욱: "키워드 검색으로 정체성과 상품 단어 등의 후보군을 올리는 칸").
   요청은 ct.set wordReq {at, word, src} — 맥 동기화가 content_app.py words 로 받아 단어 후보.json(ct.data .wordcand)에 쓴다 (Claude 없이, 1분 안팎) */
function wordState(){ var r = (SETS[cur] || {}).wordReq, d = part("wordcand"); return { req: r, data: d, busy: !!(r && (!d || d.reqAt !== r.at || d.busy)) } }
function wordFindHtml(){
  var st = wordState(), d = st.data, runs = (d && d.runs) || [], src = ui.wSrc || "both", sd = seedsOf();
  var run = runs.filter(function(r){ return r.word === ui.wRun })[0] || runs[0];
  var h = "<section class=\"card\" id=\"word-find\"><div class=\"card-h\"><h3>기준단어 후보 찾기</h3><span class=\"n\">정체성 · 상품 기준단어 고르기</span></div>" +
    "<p class=\"lead\">이 브랜드와 닿는 넓은 말을 넣으면 맥이 네이버와 구글 트렌드에서 연관 검색어를 받아 와요. 그중 나를 분명히 나타내는 말을 <b>정체성 기준단어</b>나 <b>상품 기준단어</b>로 넣으세요. 넣은 기준단어마다 맥이 다시 씨앗단어 후보를 받아 키워드 탭에 쌓여요.</p>" +
    "<div class=\"row2\"><input type=\"text\" id=\"word-in\" data-wordin=\"1\" maxlength=\"20\" placeholder=\"찾을 넓은 말" + ((seedsOf()[0] || {}).word ? " (예: " + esc(seedsOf()[0].word) + ")" : "") + "\" value=\"" + esc(ui.wDraft || "") + "\"><button class=\"btn primary\" data-act=\"wordfind\"" + (st.busy ? " disabled" : "") + ">" + (st.busy ? "맥이 받는 중…" : "후보 찾기") + "</button></div>" +
    "<div class=\"chips\" style=\"margin-top:6px\">" + SEED_SRC.map(function(o){ return "<button class=\"chip" + (src === o[0] ? " on" : "") + "\" data-ui=\"wSrc=" + o[0] + "\">" + o[1] + "</button>" }).join("") + "</div>";
  if(st.busy) h += "<p class=\"note\" style=\"margin-top:10px\">맥이 「" + esc((st.req || {}).word || "") + "」 연관 검색어를 받는 중이에요 — 1~2분 걸려요 (맥이 켜져 있어야 해요). 다 받으면 여기에 저절로 떠요.</p>";
  if(!run || st.busy) return h + "</section>";
  var t = ui.wTab || "naver", hitOnly = ui.wHit === true, items = run.items.filter(function(x){ return !hitOnly || x.hit }).slice().sort(function(a, c){ return (c.hit ? 1 : 0) - (a.hit ? 1 : 0) });   // 기본은 다 보이고, 찾은 단어가 든 말이 위로 (2026-11-17 「행사부스」처럼 그대로 든 말이 없으면 다 숨던 문제)
  var list = items.filter(function(x){ return inTab(x.via || [], t) }), more = ui.wMore || 8;   // 처음엔 8개만 — 더 보기로 늘린다 (2026-11-18 「너무 난잡하게 여러 개」)
  h += (runs.length > 1 ? "<div class=\"chips\" style=\"margin-top:10px\"><span class=\"lead\" style=\"margin:0 4px 0 0\">찾아본 말</span>" + runs.map(function(r){ return "<button class=\"chip" + (r === run ? " on" : "") + "\" data-ui=\"wRun=" + esc(r.word) + "\">" + esc(r.word) + "</button>" }).join("") + "</div>" : "") +
    "<details class=\"wbox\" data-wbox=\"_wfind\"" + ((ui.wOpen || {})._wfind === false ? "" : " open") + "><summary><b>「" + esc(run.word) + "」 후보</b><span class=\"wsum\">" + run.items.length + "개 · " + esc(day(run.at)) + (run.error ? " · " + esc(run.error) : "") + " — 접기·펴기</span></summary><div class=\"wbody\">" +
    "<div class=\"chips\"><button class=\"chip" + (hitOnly ? " on" : "") + "\" data-ui=\"wHit=" + !hitOnly + "\">「" + esc(run.word) + "」가 든 말만 (" + run.items.filter(function(x){ return x.hit && inTab(x.via || [], t) }).length + ")</button></div>" +
    srcTabsHtml("wTab", items) +
    "<div class=\"list\" style=\"margin-top:6px\">" + (list.slice(0, more).map(function(x){
      var have = sd.filter(function(y){ return y.word === x.kw.replace(/\s+/g, "") })[0];
      return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc(x.kw) + "</b>" + (have ? " <span class=\"tag ok\">" + (have.kind === "상품" ? "🛒 " + esc(have.product) : "정체성") + " 기준단어</span>" : "") + "</div>" +
        "<div class=\"it-d\">" + (x.total != null ? "<span class=\"num\">월 " + fmt(x.total) + "</span>" : "검색량 모름") + (x.ctr ? " · 클릭률 " + x.ctr + "%" : "") +
          (x.gRise ? " · <span class=\"up\">구글 ▲" + esc(x.gRise) + "</span>" : x.gTop != null ? " · 구글 인기 " + x.gTop : "") + "</div>" +
        (ui.kwSeed === x.kw ? seedPickHtml(x.kw) : "") + "</div>" +
        (have ? "" : "<button class=\"btn sm\" data-act=\"kwseed\" data-kw=\"" + esc(x.kw) + "\" aria-expanded=\"" + (ui.kwSeed === x.kw) + "\">" + (ui.kwSeed === x.kw ? "닫기" : "＋ 넣기") + "</button>") + "</div>";
    }).join("") || "<p class=\"empty\">" + (t === "both" ? "네이버와 구글 둘 다에서 나온 말이 없어요." : "이 칸에 나온 말이 없어요.") + (hitOnly ? " 「" + esc(run.word) + "가 든 말만」을 끄면 더 보여요." : "") + "</p>") + "</div>" +
    (list.length > more ? "<div class=\"acts\"><button class=\"btn sm\" data-ui=\"wMore=" + (more + 20) + "\">더 보기 (" + (list.length - more) + "개 남음)</button>" + (more > 8 ? "<button class=\"btn sm\" data-ui=\"wMore=8\">8개만 보기</button>" : "") + "</div>" : "") + "</div></details>";
  return h + "</section>";
}
/* 씨앗단어(★)로 콘텐츠 검색 — ★한 키워드 중 고른 것으로 맥이 유튜브를 검색해 미드폼·롱폼 영상을 읽어 온다 (Claude 없이, content_app.py search).
   요청은 ct.set searchReq {at, kws} 하나 — 맥 동기화가 보고 검색해 검색.json(ct.data .search)에 쓴다. 결과는 콘텐츠 탭 「키워드로 찾은 콘텐츠」. */
function searchState(){ var r = (SETS[cur] || {}).searchReq, d = part("search"); return { req: r, data: d, busy: !!(r && (!d || d.reqAt !== r.at || d.busy)) } }
function searchBoxHtml(){
  var s = S(), pins = scored().filter(function(x){ return s.pin[x.kw] && !s.ex[x.kw] }), off = ui.sOff || {}, use = pins.filter(function(x){ return !off[x.kw] }), st = searchState(), d = st.data;
  var done = {}; ((d && d.runs) || []).forEach(function(r){ done[r.kw] = r });
  return "<section class=\"card\" id=\"search-box\"><div class=\"card-h\"><h3>씨앗단어로 콘텐츠 검색</h3><span class=\"n\">★ " + pins.length + "개</span></div>" +
    "<p class=\"lead\">위에서 ★한 씨앗단어예요. 칩을 눌러 이번 검색에서 넣고 빼고, 「콘텐츠 검색」을 누르면 맥이 키워드마다 유튜브 상위 미드폼·롱폼 영상 " + 6 + "개씩을 읽어 와요 (조회·구독·조회÷구독). 결과는 콘텐츠 탭에서 보고, 좋은 영상은 ☆로 즐겨찾기 하세요.</p>" +
    (pins.length ? "<div class=\"chips\">" + pins.map(function(x){ var r = done[x.kw]; return "<button class=\"chip" + (off[x.kw] ? "" : " on") + "\" data-act=\"stoggle\" data-kw=\"" + esc(x.kw) + "\">" + esc(x.kw) + (r ? "<span>" + (r.error ? "!" : r.n) + "</span>" : "") + "</button>" }).join("") + "</div>" +
      "<div class=\"acts\"><button class=\"btn primary\" data-act=\"search\"" + (!use.length || st.busy ? " disabled" : "") + ">" + (st.busy ? "맥이 검색하는 중…" : "★ " + use.length + "개로 콘텐츠 검색") + "</button>" +
      (d && d.items && d.items.length ? "<button class=\"btn\" data-go=\"ref|refView=search\">찾은 콘텐츠 " + d.items.length + "개 보기 →</button>" : "") + "</div>" +
      (st.busy ? "<p class=\"lead\" style=\"margin-top:8px\">키워드 하나에 30초쯤 걸려요. 맥이 켜져 있어야 해요.</p>" : d && d.updatedAt ? "<p class=\"lead\" style=\"margin-top:8px\">마지막 검색 " + esc(day(d.updatedAt)) + " " + esc(String(d.updatedAt).slice(11, 16)) + "</p>" : "")
      : "<p class=\"note\">아직 ★한 씨앗단어가 없어요. 위 기준단어별 후보에서 검색량과 내 결에 맞는 말에 ★을 누르세요.</p>") + "</section>";
}
function diffOf(x){ return x.comp === "높음" && x.ads >= 9 ? "어려움" : (x.ads <= 5 || x.comp === "낮음") ? "쉬움" : "보통" }
function clusterOf(kw){
  var cs = (B() && B().clusters) || [];
  for(var i = 0; i < cs.length; i++){ if(new RegExp(cs[i].match).test(kw)) return cs[i].name }
  return "그 밖";
}
function coveredText(){
  var r = part("ref"), rc = part("rec"), t = "";
  if(r) r.items.forEach(function(x){ t += " " + x.query });
  if(rc) rc.rounds.forEach(function(rd){ rd.items.forEach(function(x){ t += " " + x.title }) });
  return t.replace(/\s+/g, "");
}
function riseOf(kw){ var t = part("trend"); var x = t && t.items && t.items[kw]; return x ? x : null }
function scored(){
  var k = part("kw"); if(!k || !k.items) return [];
  var max = { "상품": 0, "정체성": 0 };
  k.items.forEach(function(x){ if(x.total > (max[x.kind] || 0)) max[x.kind] = x.total });
  var cov = coveredText(), w = kwWeights();
  return k.items.map(function(x){
    var tr = riseOf(x.kw), rise = tr ? tr.rise : null;
    var vol = max[x.kind] ? Math.log10(x.total + 1) / Math.log10(max[x.kind] + 1) * 100 : 0;
    var ctr = Math.min(x.ctr || 0, 10) * 10 * Math.min(1, x.total / 200);
    var up = rise == null ? 50 : Math.max(0, Math.min(1, (rise - 0.5) / 1.5)) * 100;
    var rel = relOf(x), easy = x.comp === "낮음" ? 100 : x.comp === "중간" ? 60 : Math.max(0, 40 - (x.ads || 0) * 3);
    var score = wsum([[w.rel, rel], [w.vol, vol], [w.ctr, ctr], [w.rise, up], [w.comp, easy]]);
    return Object.assign({}, x, { rel: rel, sc: { vol: vol, ctr: ctr, rise: up, comp: easy }, rise: rise, w: tr ? tr.w : null, score: Math.round(score), buy: /^구매/.test(x.intent || "") && !/경쟁사 이름/.test(x.intent || ""), diff: diffOf(x), cluster: clusterOf(x.kw) });
  }).map(function(x){ return Object.assign(x, { gap: x.kind === "상품" && x.buy && !x.surveyed && x.total >= 10 && cov.indexOf(x.kw) < 0 });
  }).sort(function(a, b){ return b.score - a.score || b.total - a.total });
}
/* 비율 → 몇 개씩: 상품 nP · 정체성 nI, 상품 안에서는 상품 비중대로 (나머지는 큰 쪽부터) */
function split(s){
  var nP = Math.round(s.count * s.ratio / 100), nI = s.count - nP, names = Object.keys(s.share);
  var sum = names.reduce(function(a, n){ return a + s.share[n] }, 0), per = {}, used = 0;
  var fr = names.map(function(n){ var raw = sum ? nP * s.share[n] / sum : 0; per[n] = Math.floor(raw); used += per[n]; return [n, raw - per[n]] })
    .sort(function(a, b){ return b[1] - a[1] });
  for(var i = 0; used < nP && fr.length; i = (i + 1) % fr.length){ per[fr[i][0]]++; used++ }
  return { nP: nP, nI: nI, per: per };
}
/* 이번 조사 후보: 고정한 것 먼저, 그다음 점수순. 뺀 것·(켜 두면) 이미 조사한 것·구매 결 아닌 상품 키워드는 뺀다 */
function candidates(s){   // ★(검증한 키워드)은 비율·조건과 상관없이 먼저 다 넣고, 「★만 조사」가 아니면 남은 자리를 비율대로 점수순으로 채운다
  var all = scored(), out = all.filter(function(x){ return s.pin[x.kw] && !s.ex[x.kw] });
  if(s.pinOnly && out.length) return out;
  var sp = split(Object.assign({}, s, { count: Math.max(0, s.count - out.length) }));
  function ok(x){ return !s.ex[x.kw] && (s.pin[x.kw] || ((!s.fresh || !x.surveyed) && (x.kind !== "상품" || !s.buyOnly || x.buy))) }
  function take(pool, n){ pool.filter(function(x){ return out.indexOf(x) < 0 }).slice(0, n).forEach(function(x){ out.push(x) }) }
  Object.keys(sp.per).forEach(function(name){ take(all.filter(function(x){ return x.kind === "상품" && x.product === name && ok(x) }), sp.per[name]) });
  var short = sp.nP - out.filter(function(x){ return x.kind === "상품" && !s.pin[x.kw] }).length;   // 어느 상품 후보가 모자라면 다른 상품 키워드로 채운다
  if(short > 0) take(all.filter(function(x){ return x.kind === "상품" && ok(x) && out.indexOf(x) < 0 }), short);
  take(all.filter(function(x){ return x.kind === "정체성" && ok(x) }), sp.nI);
  return out;
}
function spark(w){
  if(!w || w.length < 8) return "";
  var v = w.slice(-26), mx = Math.max.apply(null, v) || 1, W = 64, H = 18;
  var pts = v.map(function(y, i){ return (i / (v.length - 1) * W).toFixed(1) + "," + (H - 1 - y / mx * (H - 2)).toFixed(1) }).join(" ");
  return "<svg class=\"spark\" width=\"" + W + "\" height=\"" + H + "\" viewBox=\"0 0 " + W + " " + H + "\" aria-hidden=\"true\"><polyline points=\"" + pts + "\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linejoin=\"round\"/></svg>";
}
var RISE_UP = 1.15, RISE_DOWN = 0.85;   // 상승세를 「오르는 중」·「내리는 중」으로 보는 선
function isUp(x){ return x.rise != null && x.rise >= RISE_UP }
function riseHtml(x){
  if(x.rise == null) return x.w ? "<span class=\"muted\">" + spark(x.w) + " 검색이 적어 추세 모름</span>" : "<span class=\"muted\">추세 없음</span>";
  var cls = isUp(x) ? "up" : x.rise <= RISE_DOWN ? "down" : "muted";
  return "<span class=\"" + cls + "\">" + spark(x.w) + " " + (isUp(x) ? "요즘 " + x.rise.toFixed(1) + "배 오름" : x.rise <= RISE_DOWN ? "요즘 줄어듦(" + x.rise.toFixed(1) + "배)" : "비슷함") + "</span>";
}
function kwRow(x, s, mark){
  return "<div class=\"it" + (s.ex[x.kw] ? " off" : "") + "\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc(x.kw) + "</b> <span class=\"tag " + (x.kind === "상품" ? "p" : "i") + "\">" +
    esc(x.kind === "상품" ? (x.product || "상품") : "정체성") + "</span>" + (x.surveyed ? " <span class=\"tag\">조사함</span>" : "") + (x.gap ? " <span class=\"tag ok\" title=\"사려는 사람이 찾는 말인데 아직 아무도(우리 조사·추천도) 안 다룬 말\">빈 곳 — 아직 아무도 안 다룸</span>" : "") + (kwRecOf(x.kw) ? " <span class=\"tag p\">Claude 추천</span>" : "") + "</div>" +
    "<div class=\"it-d\"><span class=\"num\">월 " + fmt(x.total) + "</span> · 클릭률 " + (x.ctr == null ? "—" : x.ctr + "%") + " · 경쟁 " + x.diff + " · " + riseHtml(x) + (x.gRise ? " · <span class=\"up\">구글 ▲" + esc(x.gRise) + "</span>" : x.gTop != null ? " · 구글 인기 " + x.gTop : "") + " · <b class=\"num\">" + x.score + "점</b></div>" +
    "<div class=\"it-d\">" + (x.buy ? "<span class=\"tag ok\">" + esc(x.intent) + "</span>" : esc(x.intent || "")) + "</div>" + (ui.kwSeed === x.kw ? seedPickHtml(x.kw) : "") + "</div>" +
    (mark ? "<button class=\"mk\" data-act=\"kwseed\" data-kw=\"" + esc(x.kw) + "\" aria-expanded=\"" + (ui.kwSeed === x.kw) + "\" title=\"기준단어로 추가 — 정체성 축이나 상품에\" aria-label=\"기준단어로 추가\">＋</button>" +
            "<button class=\"mk\" data-pin=\"" + esc(x.kw) + "\" aria-pressed=\"" + !!s.pin[x.kw] + "\" title=\"씨앗단어 선택 · 해제 — 브랜드가 기억하고 콘텐츠 검색에 씀\" aria-label=\"씨앗단어 선택 · 해제\">★</button>" +
            impBtn("kw", x.kw, x.kw, "월 " + fmt(x.total)) +
            "<button class=\"mk no\" data-ex=\"" + esc(x.kw) + "\" aria-pressed=\"" + !!s.ex[x.kw] + "\" title=\"후보에서 빼기\" aria-label=\"후보에서 빼기\">✕</button>" : "") + "</div>";
}
function viewKw(){
  var b = B(), k = part("kw"); if(!b) return "<p class=\"empty\">브랜드를 먼저 고르세요.</p>";
  if(!k) return seedsHtml() + "<section class=\"card\"><div class=\"card-h\"><h3>첫 조사</h3></div><p class=\"lead\">이 브랜드는 아직 키워드 자료가 없어요. 첫 조사를 누르면 맥의 Claude가 채널 기획안으로 조사 프로필 초안부터 만들고, 기획안에 없는 칸(키워드 힌트 등)은 지어내지 않고 되물어요. 답한 뒤 다시 누르면 조사가 돌아요.</p>" +
    "<div class=\"acts\"><button class=\"btn primary\" data-act=\"discover\"" + (openCmd("discover") ? " disabled" : "") + ">첫 조사 시작하기</button></div></section>";
  var s = S(), all = scored(), c = candidates(s), sp = split(s), t = part("trend");
  var h0 = seedsHtml();
  var nP = c.filter(function(x){ return x.kind === "상품" }).length;
  if(tab === "kw") return h0 + searchBoxHtml();   // 키워드 › 씨앗별 검색어 (전체 키워드 · 주제 묶음 · 깊게 조사는 「전체 키워드」 칸 — 2026-11-18 동욱 "늘어지는 건 새 탭으로")
  var h = "<section class=\"card\"><details><summary>깊게 조사 — 경쟁사·레퍼런스 20개·시트·카드까지 (맥의 Claude) · 후보 " + c.length + "개</summary>" +
    "<p class=\"lead\" style=\"margin-top:8px\">상품 " + s.ratio + " : 정체성 " + (100 - s.ratio) + " 비율로 뽑되, ★ 씨앗단어를 먼저 다 넣고 남은 자리만 점수순으로 채워요. 「★ 씨앗단어만 조사」를 켜면 ★한 것만 조사해요. ✕는 빼기 — 뺀 것은 아래 「뺀 것」 칩에서 되살려요." +
    (c.length < s.count ? " 조건에 맞는 키워드가 " + (s.count - c.length) + "개 모자라요 — 아래 조건을 풀거나 조사를 돌려 새 키워드를 받으세요." : "") + "</p>" +
    "<div class=\"chips\" style=\"margin-bottom:6px\"><button class=\"chip" + (s.pinOnly ? " on" : "") + "\" data-set=\"pinOnly=" + !s.pinOnly + "\">★ 씨앗단어만 조사</button><button class=\"chip" + (s.buyOnly ? " on" : "") + "\" data-set=\"buyOnly=" + !s.buyOnly + "\">상품은 구매 결만</button>" +
    "<button class=\"chip" + (s.fresh ? " on" : "") + "\" data-set=\"fresh=" + !s.fresh + "\">이미 조사한 것 빼기</button></div>" +
    "<div class=\"list\">" + (c.map(function(x){ return kwRow(x, s, true) }).join("") || "<p class=\"empty\">후보가 없어요.</p>") + "</div>" +
    "<div class=\"acts\"><button class=\"btn primary\" data-act=\"discover\"" + (openCmd("discover") || !c.length ? " disabled" : "") + ">이 구성으로 조사 돌리기</button>" +
    "<button class=\"btn\" data-act=\"trends\"" + (openCmd("trends") ? " disabled" : "") + ">구글 트렌드 다시 받기</button></div>" +
    "<p class=\"lead\" style=\"margin-top:10px\">조사는 맥의 Claude가 콘텐츠 발굴 스킬로 돌려요 (키워드 검색량 → 경쟁사 → 레퍼런스 20개 → 시트·카드 → 이 앱). 누르면 진행 상태가 화면 맨 위에 떠요.</p></details></section>";
  h += clustersHtml(all);
  var pool = all.filter(function(x){ return (!ui.kwCluster || x.cluster === ui.kwCluster) && kwShown(x) });   // 순위 기준의 최소 검색량·가까움   // 묶음을 골랐으면 칩 숫자도 그 묶음 안에서 센다
  var KF = { all: function(){ return true }, "상품": function(x){ return x.kind === "상품" }, "정체성": function(x){ return x.kind === "정체성" }, up: isUp, gap: function(x){ return x.gap },
             pin: function(x){ return s.pin[x.kw] }, ex: function(x){ return s.ex[x.kw] } };
  var list = pool.filter(KF[ui.kwKind] || KF.all);
  h += "<section class=\"card\" id=\"kw-list\"><div class=\"card-h\"><h3>" + (ui.kwCluster ? esc(ui.kwCluster) + " 묶음" : "전체 키워드") + "</h3><span class=\"n\">" + list.length + "개</span></div><div class=\"chips\">" +
    (ui.kwCluster ? "<button class=\"chip on\" data-ui=\"kwCluster=\">" + esc(ui.kwCluster) + " ✕</button>" : "") +
    [["all", "전체"], ["상품", "상품"], ["정체성", "정체성"], ["up", "▲ 오르는 중"], ["gap", "빈 곳"], ["pin", "★ 씨앗단어"], ["ex", "✕ 뺀 것"]]
      .map(function(f){ return "<button class=\"chip" + (ui.kwKind === f[0] ? " on" : "") + "\" data-ui=\"kwKind=" + f[0] + "\">" + f[1] + "<span>" + pool.filter(KF[f[0]]).length + "</span></button>" }).join("") + "</div>" +
    "<div class=\"list\" style=\"margin-top:6px\">" + list.slice(0, ui.kwMore).map(function(x){ return kwRow(x, s, true) }).join("") + "</div>" +
    ((list.length > ui.kwMore || ui.kwMore > 60) ? "<div class=\"acts\">" + (list.length > ui.kwMore ? "<button class=\"btn sm\" data-ui=\"kwMore=" + (ui.kwMore + 100) + "\">더 보기 (" + (list.length - ui.kwMore) + "개 남음)</button>" : "") + (ui.kwMore > 60 ? "<button class=\"btn sm\" data-ui=\"kwMore=60\">60개로 접기</button>" : "") + "</div>" : "") + "</section>";
  h += "<section class=\"card\"><details><summary>점수 계산 · 자료 출처</summary><div class=\"small\" style=\"margin-top:8px;display:grid;gap:6px\">" +
    "<p>점수 = " + kwCrit().order.filter(function(id){ return kwWeights()[id] }).map(function(id){ return KWCRIT.filter(function(q){ return q.id === id })[0].name + " " + kwWeights()[id] }).join(" : ") + " 비중. 클릭률은 월 검색 200 미만이면 그만큼 덜 믿어요. <button class=\"chip\" data-go=\"design|dsOpen=kw\">설정에서 바꾸기 →</button></p>" +
    "<p>검색량·클릭률: " + esc(k.source || "") + " · " + day(k.updatedAt) + "</p>" +
    "<p>상승세(최근 4주 ÷ 그 앞 8주): " + (t ? esc(t.source || "") + " · " + day(t.updatedAt) + " · " + Object.keys(t.items || {}).length + "개 키워드" : "아직 받지 않음") + ". 검색이 적은 키워드는 구글이 값을 0으로 줘서 「값 적음」으로 두고 점수에서는 중간값으로 봐요.</p>" +
    "<p>경쟁(난이도): 네이버 경쟁정도와 월평균 노출 광고 수로 봐요 — 높음 + 광고 9개 이상이면 어려움, 광고 5개 이하면 쉬움. 주제 묶음: 같은 주제 말이 든 키워드의 검색량을 더한 값. 빈 곳: 구매 결인데 아직 조사·추천에 안 나온 키워드.</p>" +
    "<p>정체성 키워드의 구매 결은 아직 검증 전이에요 (조사를 돌리면 유튜브 상위 제목으로 확인).</p></div></details></section>";
  return h;
}
/* 주제 묶음 — 묶음을 누르면 아래 목록이 그 묶음만 보인다 */
function clustersHtml(all){
  var m = {}, order = [];
  all.forEach(function(x){ var c = m[x.cluster]; if(!c){ c = m[x.cluster] = { name: x.cluster, n: 0, total: 0, buy: 0, done: 0, gap: 0, top: [] }; order.push(c) }
    c.n++; c.total += x.total; if(x.buy) c.buy++; if(x.surveyed) c.done++; if(x.gap) c.gap++; if(c.top.length < 3) c.top.push(x.kw) });
  if(order.length < 2) return "";
  order.sort(function(a, b){ return b.total - a.total });
  return "<section class=\"card\"><details" + (ui.kwCluster ? " open" : "") + "><summary>주제 묶음 " + order.length + "개 — 키워드 하나가 아니라 주제의 크기로 보기</summary><div class=\"list\" style=\"margin-top:6px\">" +
    order.map(function(c){
      return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc(c.name) + "</b> <span class=\"num muted\">월 " + fmt(c.total) + "</span></div>" +
        "<div class=\"it-d\">키워드 " + c.n + " · 살 사람이 찾는 말 " + c.buy + " · 조사함 " + c.done + (c.gap ? " · <span class=\"up\">빈 곳 " + c.gap + "</span>" : "") + " · " + esc(c.top.join(" · ")) + "</div></div>" +
        "<button class=\"btn sm\" data-ui=\"kwCluster=" + esc(c.name) + "\">보기</button></div>";
    }).join("") + "</div></details></section>";
}
