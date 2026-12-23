/* ── 한눈에 탭 — 기준단어 → 씨앗단어 후보 → 씨앗단어(★)·주제 → 레퍼런스 채널·조사 시트 → 대본 을 한 화면에 ──
   (2026-11-16 동욱: "참고 페이지와 뽑아낸 검색어와 정리된 시트 등을 한 번에 쉽게 파악할 수 있게")
   새 자료를 만들지 않는다 — 다른 탭이 쓰는 자료(키워드·설정·브랜드 레퍼런스·레퍼런스·추천·대본·기록)를 같은 함수로 읽어 줄여 보여 주고, 누르면 그 탭으로 간다. */
function goBtn(label, to){ return "<button class=\"chip\" data-go=\"" + esc(to) + "\">" + label + " →</button>" }
/* 다음 할 일 — 지금 한 걸음과 그 단추. 모든 칸 화면 아래에 붙어 있는 「다음 단계」 줄(nextHtml)이 쓴다.
   (2026-12-10 동욱 「키워드로 지정은 했는데 그걸로 콘텐츠 찾아보기가 버튼 자체가 없어. 모든 워크플로우 안에서 다음으로 가는 버튼 그리고 클로드가 자동으로 그냥 지정해서 찾아보기를 눌러야되」)
   btn·act = 이 단계를 바로 하는 단추 · alt = [글, 속성] 두 번째 단추(직접 고르러 가기 등) · go = 그 일을 하는 칸 */
var NEXT_TOTAL = 8;
function nextStep(){
  var b = B(); if(!b) return null;
  var s = S(), sd = seedsOf(), all = scored(), pins = all.filter(function(x){ return s.pin[x.kw] && !s.ex[x.kw] });
  var rc = part("rec"), rd = rc && rc.rounds && rc.rounds[rc.rounds.length - 1], picks = pickedIds(s), noScript = picks.filter(function(id){ return !scriptOf(id) });
  if(!sd.length) return { n: 1, t: "기준단어 넣기", d: "브랜드 탭에서 정체성 기준단어와 상품 기준단어를 넣으세요.", go: "brand" };
  if(seedsPending()) return { n: 2, t: "씨앗단어 후보 받는 중", d: "맥이 기준단어마다 후보(연관 검색어)를 받고 있어요 (1분 안팎).", go: "kw", wait: true };
  if(!pins.length) return { n: 3, t: "씨앗단어 고르고 콘텐츠 찾기", d: "Claude가 기준단어마다 맞을 만한 후보를 골라 ★ 씨앗단어로 삼고 유튜브에서 콘텐츠를 찾아 와요 (몇 분).", act: "autosearch", btn: "🤖 Claude가 골라서 찾기", busy: autoState().running, alt: ["직접 씨앗단어 고르기", "data-go=\"kw\""] };
  var sr = part("search"), searched = {}; ((sr && sr.runs) || []).forEach(function(r){ searched[r.kw] = 1 });
  var unsearched = pins.filter(function(x){ return !searched[x.kw] }).slice(0, 10);
  if(unsearched.length) return { n: 4, t: "★ 씨앗단어로 콘텐츠 찾기", d: "씨앗단어 " + pins.length + "개 중 " + unsearched.length + "개로 아직 안 찾았어요 — " + unsearched.slice(0, 3).map(function(x){ return x.kw }).join(" · ") + (unsearched.length > 3 ? " …" : ""), act: "searchnew", btn: "★ " + unsearched.length + "개로 콘텐츠 찾기", busy: searchState().busy };
  var nFav = Object.keys((SETS[cur] || {}).favc || {}).length;
  var newer = rd && rc.updatedAt && sr && Date.parse(sr.updatedAt) > Date.parse(rc.updatedAt);
  if(!rd || newer) return { n: 5, t: "찾은 콘텐츠로 추천 받기", d: (newer ? "지난 추천(" + day(rc.updatedAt).slice(5) + ") 뒤에 새로 찾은 콘텐츠가 있어요. " : "") + "★ 씨앗단어 " + pins.length + "개" + (nFav ? "와 ☆ 콘텐츠 " + nFav + "개" : "와 찾은 콘텐츠") + " 위주로 찍을 주제를 추천받아요.", act: "recommend", btn: "추천 받기", busy: openCmd("recommend"), alt: sr && (sr.items || []).length ? ["찾은 콘텐츠 보기 · ☆", "data-go=\"ref|refView=search\""] : null };
  if(!picks.length) return { n: 6, t: "찍을 주제 고르기", d: "추천 순서대로 2편을 골라 바로 대본까지 가거나, 추천 칸에서 직접 ＋로 고르세요.", act: "recgo", attrs: "data-n=\"2\"", btn: "추천 순서대로 2편 대본까지", busy: openCmd("script"), alt: ["직접 ＋ 고르기", "data-go=\"rec\""] };
  if(noScript.length) return { n: 7, t: "고른 주제로 대본 초안", d: "고른 " + picks.length + "개 중 " + noScript.length + "개가 대본 전이에요.", act: "script", btn: "대본 " + noScript.length + "편 만들기", busy: openCmd("script") };
  return { n: 8, t: "대본 읽고 컨펌", d: "대본을 읽고 고칠 점을 남기거나 ✅ 컨펌하면 촬영실로 가요.", go: "script" };
}
var GO_NAME = { brand: "브랜드 탭", kw: "키워드 탭", rec: "추천 칸", script: "대본 칸", "ref|refView=search": "찾은 콘텐츠" };
function nbarMore(){ return "<button type=\"button\" class=\"nbar-more\" aria-expanded=\"" + !!ui.nbarOpen + "\" aria-label=\"다음 단계 설명 " + (ui.nbarOpen ? "접기" : "보기") + "\">ⓘ</button>" }   // 폰에서만 보임(content.html .nbar-more)
/* 「다음 단계」 줄 — 모든 칸 화면 아래에 붙는다(sticky). 🚀 자동 진행이 도는 중이면 지금 단계를 보인다 */
function nextHtml(){
  var a = autoState(), st = a.st;
  if(a.running){ var sts = (st && st.stages) || [], now = sts.filter(function(x){ return x.status === "하는 중" })[0] || sts.filter(function(x){ return x.status === "대기" })[0];
    var done = sts.filter(function(x){ return x.status === "끝" }).length;
    return "<div class=\"nbar run" + (ui.nbarOpen ? " open" : "") + "\" role=\"region\" aria-label=\"다음 단계\"><div class=\"nbar-t\"><span class=\"nbar-n\">🚀 자동 진행 중" + (sts.length ? " " + done + "/" + sts.length : "") + "</span><b>" + (a.waiting ? "맥이 시작하는 중…" : "지금: " + esc(now ? now.name : "…")) + "</b>" +
      "<span class=\"nbar-d\">Claude가 단계를 이어서 하고 있어요. 끝나면 여기에 다음 단계가 떠요.</span></div>" +
      (tab !== "sum" ? "<div class=\"nbar-a\"><button class=\"btn\" data-go=\"sum\">진행 보기</button></div>" : "") + nbarMore() + "</div>";
  }
  var x = nextStep(); if(!x) return "";
  var btns = "";
  if(x.act) btns += "<button class=\"btn primary\" data-act=\"" + x.act + "\"" + (x.attrs ? " " + x.attrs : "") + (x.busy ? " disabled" : "") + ">" + esc(x.busy ? "맥이 하는 중…" : x.btn) + "</button>";
  if(x.alt && x.alt[1].indexOf("\"" + tab) < 0) btns += "<button class=\"btn\" " + x.alt[1] + ">" + esc(x.alt[0]) + "</button>";
  if(!x.act && x.go && x.go.split("|")[0] !== tab) btns += "<button class=\"btn primary\" data-go=\"" + x.go + "\">" + esc(GO_NAME[x.go] || x.go) + "으로 →</button>";
  return "<div class=\"nbar" + (ui.nbarOpen ? " open" : "") + "\" role=\"region\" aria-label=\"다음 단계\"><div class=\"nbar-t\"><span class=\"nbar-n\">다음 " + x.n + "/" + NEXT_TOTAL + "</span><b>" + esc(x.t) + "</b><span class=\"nbar-d\">" + esc(x.d) + "</span></div>" +
    (btns ? "<div class=\"nbar-a\">" + btns + "</div>" : "") + nbarMore() + "</div>";
}
/* 칸마다 「뜻」(쉬운 말 한 줄)과 「다음」(그 칸에서 바로 할 일) — 2026-12-18 동욱 「레퍼런스 채널/조사 시트/검증한 키워드와 주제의 쉬운 뜻과 다음 행동」 */
function meanHtml(what, next){ return "<div class=\"mean\"><p><b>뜻</b> " + what + "</p>" + (next ? "<div class=\"mean-n\"><b>다음</b>" + next + "</div>" : "") + "</div>" }
function nxBtn(label, attrs, busy, sub){ return "<button class=\"btn sm" + (sub ? "" : " primary") + "\" " + attrs + (busy ? " disabled" : "") + ">" + esc(busy ? "맥이 하는 중…" : label) + "</button>" }
function viewSum(){
  var b = B(); if(!b) return "<p class=\"empty\">브랜드를 먼저 고르세요.</p>";
  var s = S(), sd = seedsOf(), all = scored(), pins = all.filter(function(x){ return s.pin[x.kw] && !s.ex[x.kw] }), exN = all.filter(function(x){ return s.ex[x.kw] }).length;   // nextStep 과 같은 셈 — 제외(✕)한 키워드는 빼고
  var seedKw = all.filter(function(x){ return (x.seed || []).length });
  var rc = part("rec"), rd = rc && rc.rounds && rc.rounds[rc.rounds.length - 1], picks = rd ? rd.items.filter(function(x){ return isLongRec(x) && s.pick[x.id] }) : [];
  var sc = part("script"), scripts = (sc && sc.items) || [];
  var ref = part("ref"), refs = ((ref && ref.items) || []).filter(isLong), chs = b.channels || [], chan = part("chan");
  var nNew = 0; chs.forEach(function(c){ var n = chan && chan.items && chan.items[c.name]; if(n) nNew += n.videos.filter(isNew).length });
  function box(n, label, big, sub, to){ return "<button class=\"stepbox\" data-go=\"" + to + "\"><span class=\"num muted\">" + n + "</span><b>" + label + "</b><span class=\"big\">" + big + "</span><span class=\"it-d\">" + sub + "</span></button>" }
  var ap = autoPilotHtml("sum");   // 🚀 자동 진행 — 누르기만 하면 대본·보고까지
  var h = (ap ? "<section class=\"card\">" + ap + "</section>" : "") + "<section class=\"card\"><div class=\"card-h\"><h3>" + esc(b.name) + " 한눈에</h3><span class=\"n\">" + esc(b.handle || "") + "</span></div><p class=\"lead\">" + esc(b.one || "") + "</p>" +
    sumConceptLine() + "<div class=\"flow\">" +
    box(1, "기준단어", sd.length, "정체성 " + sd.filter(function(x){ return x.kind === "정체성" }).length + " · 상품 " + sd.filter(function(x){ return x.kind === "상품" }).length, "kw") +
    box(2, "씨앗단어 후보", seedKw.length, "기준단어로 찾은 연관 검색어", "kw") +
    box(3, "고른 것", pins.length + " · " + picks.length, "★ 씨앗단어 · 고른 주제", "rec") +
    box(4, "레퍼런스", chs.length, "채널" + (nNew ? " · 새 영상 " + nNew : "") + " · 조사 영상 " + refs.length, "ref|refView=chans") +
    box(5, "대본", scripts.length, scripts.length ? scripts.map(function(x){ return x.status || "초안" }).filter(function(v, i, a){ return a.indexOf(v) === i }).join(" · ") : "아직", "script") +
    "</div>" + (chs.length ? "<div class=\"acts\"><button class=\"btn\" data-act=\"watchgo\" data-mode=\"c\">🎬 찍기 전에 볼 레퍼런스 영상 · 자료</button></div>" : "") + "</section>";   /* content-watch.js */
  /* ① 기준단어 → 씨앗단어 후보 */
  h += "<section class=\"card\"><div class=\"card-h\"><h3>① 기준단어와 씨앗단어 후보</h3>" + goBtn("키워드 탭", "kw") + "</div>" +
    meanHtml("<b>기준단어</b>는 나를 분명히 나타내는 말이에요. 이 말로 찾은 연관 검색어가 <b>씨앗단어 후보</b>예요. 검색량과 내 채널의 결을 보고 ★로 고른 말이 <b>씨앗단어</b>예요.",
      nxBtn("🗺 내 축 · 기준단어 보고 더 넣기", "data-go=\"brand\"", false, !!sd.length)) +
    (sd.length ? "<div class=\"list\">" + sd.map(function(x){
      var it = seedItems(x.word, false);
      return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><span class=\"tag " + (x.kind === "상품" ? "p" : "i") + "\">" + esc(x.kind === "상품" ? (x.product || "상품") : "정체성") + "</span> <b>" + esc(x.word) + "</b> <span class=\"num muted\">" + it.length + "개</span></div>" +
        "<div class=\"it-d\">" + (it.slice(0, 4).map(function(y){ return (s.pin[y.kw] ? "★" : "") + esc(y.kw) + " <span class=\"num\">" + fmt(y.total) + "</span>" }).join(" · ") || "아직 안 받음") + "</div></div>" +
        "<button class=\"btn sm\" data-go=\"kw|seed=" + esc(x.word) + "\">보기</button></div>" }).join("") + "</div>"
      : "<p class=\"lead\">기준단어가 아직 없어요. 브랜드 탭에서 정체성 기준단어와 상품 기준단어를 넣으세요.</p>") + "</section>";
  /* ② 씨앗단어(★) · 고른 주제 → 대본 */
  var nx = nextStep() || {}, noScr = picks.filter(function(x){ return !scriptOf(x.id) });
  /* 「다음」은 아래 고정 「다음 단계」 줄(nextStep)과 같은 단계를 가리킨다 — 단어 없음 · 받는 중 · ★ 없음 · 안 찾은 ★ · 그 뒤 */
  var kwNext = nx.n === 1 ? nxBtn("브랜드에서 기준단어 넣기", "data-go=\"brand\"")
    : nx.wait ? "<span class=\"it-d\">⏳ " + esc(nx.d) + " 끝나면 씨앗단어(★)를 고르거나 🤖 Claude에게 맡길 수 있어요.</span>" + nxBtn("받는 중인 기준단어 보기", "data-go=\"kw\"", false, true)
    : nx.n === 3 ? nxBtn("🤖 Claude가 골라서 찾기", "data-act=\"autosearch\"", autoState().running) + nxBtn("직접 씨앗단어 고르기", "data-go=\"kw\"", false, true)
    : nx.act === "searchnew" ? nxBtn(nx.btn, "data-act=\"searchnew\"", searchState().busy) : nxBtn("찾은 콘텐츠 보기 · ☆", "data-go=\"ref|refView=search\"", false, true);
  var topicNext = noScr.length ? nxBtn("대본 " + noScr.length + "편 만들기", "data-act=\"script\"", openCmd("script"))
    : picks.length ? nxBtn("대본 읽고 컨펌", "data-go=\"script\"")
    : rd ? nxBtn("추천 순서대로 2편 대본까지", "data-act=\"recgo\" data-n=\"2\"", openCmd("script")) + nxBtn("추천에서 ＋로 고르기", "data-go=\"rec\"", false, true)
    : pins.length ? nxBtn("추천 받기", "data-act=\"recommend\"", openCmd("recommend")) : "<span class=\"it-d\">씨앗단어(★)를 먼저 고르면 추천을 받을 수 있어요.</span>";
  h += "<section class=\"card\"><div class=\"card-h\"><h3>② 씨앗단어와 고른 주제</h3>" + goBtn("추천 탭", "rec") + "</div>" +
    "<h4>★ 씨앗단어 <span class=\"num muted\">" + pins.length + "</span></h4>" +
    meanHtml("직접 ★을 누르거나 🤖 Claude가 자동으로 고른 씨앗단어로 유튜브 콘텐츠를 찾아요. 옆 숫자는 월 검색량이에요. ★는 선택 표시예요. 검색량을 다시 확인했다는 뜻이나 성과 보장은 아니에요." +
      (exN ? " ✕로 제외한 후보 " + exN + "개는 세지 않고 찾기 · 추천에도 안 써요." : ""), kwNext) +
    (pins.length ? "<div class=\"chips\">" + pins.map(function(x){ return "<span class=\"tag " + (x.kind === "상품" ? "p" : "i") + "\">" + esc(x.kw) + " · " + fmt(x.total) + "</span>" }).join("") + "</div>"
      : "<p class=\"lead\">아직 없어요. 키워드 탭의 기준단어별 후보에서 ★을 누르세요.</p>") +
    "<h4>고른 주제 → 대본 <span class=\"num muted\">" + picks.length + "</span></h4>" +
    meanHtml("고른 주제 = Claude가 추천한 영상 주제 가운데 찍기로 ＋한 것이에요. 고르면 대본 초안으로 이어지고, 대본을 ✅ 컨펌하면 촬영실로 가요.", topicNext) +
    (picks.length ? "<div class=\"list\">" + picks.map(function(x){
      var t = scriptOf(x.id);
      return "<div class=\"it\"><span class=\"num muted\">" + esc(recNo(x.id)) + "</span><div class=\"it-m\"><div class=\"it-h\"><b>" + txt(x.title) + "</b></div>" +
        "<div class=\"it-d\"><span class=\"tag fill\">" + esc(x.role || "") + "</span> " + esc(x.product || "") +
        " · 대본 " + (t ? "<span class=\"tag ok\">" + esc(t.status || "있음") + "</span>" : "<span class=\"tag\">아직</span>") + "</div></div>" +
        "<button class=\"btn sm\" data-go=\"" + (t ? "script" : "rec") + "\">" + (t ? "대본" : "추천") + "</button></div>" }).join("") + "</div>"
      : "<p class=\"lead\">아직 고른 주제가 없어요. 콘텐츠 탭 「추천」 칸에서 ＋로 고르면 대본으로 이어져요.</p>") + "</section>";
  /* ③ 레퍼런스 채널 · 조사 시트 */
  var groups = {}, order = [];
  chs.forEach(function(c){ if(!groups[c.group]){ groups[c.group] = []; order.push(c.group) } groups[c.group].push(c) });
  var proof = refs.filter(function(x){ return x.buyer === "✓" && isProof(x) }).length, rounds = (ref && ref.rounds) || [];
  h += "<section class=\"card\"><div class=\"card-h\"><h3>③ 레퍼런스 채널과 조사 시트</h3>" + goBtn("참고 페이지", "refpage") + "</div>" +
    meanHtml("레퍼런스 채널 = 내 상품 · 정체성과 닿아서 참고하는 채널 목록이에요. 대본은 ★ 씨앗단어 · 고른 주제를 이 채널들의 말하는 방식 · 구성을 참고해 써요(그대로 따라 하지는 않아요).",
      !chs.length ? nxBtn("참고 페이지 채우기", "data-go=\"refpage\"") : nNew ? nxBtn("새 영상 " + nNew + "개 보기", "data-go=\"ref|refView=chans\"") + nxBtn("참고 페이지에서 더 찾기", "data-go=\"refpage\"", false, true) : nxBtn("참고 페이지에서 더 찾기", "data-go=\"refpage\"", false, true)) +
    (order.length ? "<div class=\"list\">" + order.map(function(g){
      var l = groups[g], nw = 0; l.forEach(function(c){ var n = chan && chan.items && chan.items[c.name]; if(n) nw += n.videos.filter(isNew).length });
      return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc(g) + "</b> <span class=\"num muted\">" + l.length + "곳</span>" + (nw ? " <span class=\"tag ok\">새 영상 " + nw + "</span>" : "") + "</div>" +
        "<div class=\"it-d\">" + l.slice(0, 4).map(function(c){ return esc(c.name) }).join(" · ") + (l.length > 4 ? " …" : "") + "</div></div></div>" }).join("") + "</div>"
      : "<p class=\"lead\">레퍼런스 채널 카드가 아직 없어요.</p>") +
    "<h4>조사 시트</h4>" + meanHtml("조사 시트 = 키워드 · 레퍼런스 조사를 돌릴 때마다 찾은 키워드와 영상을 줄로 쌓아 두는 구글 시트예요(원본 기록 · 앱은 요약만 보여 줘요). 「구매자 ✓ 성과 근거」는 살 사람이 볼 영상(구매자 ✓)이면서, 광고로 보이는 영상은 빼고, 조회 ÷ 구독자 배수가 편집 믹서에서 정한 기준(지금 " + fmt(M().th_ratio || 1) + "배) 이상인 영상이에요.",
      b.sheet ? "<a class=\"btn sm primary\" href=\"" + esc(b.sheet) + "\" target=\"_blank\" rel=\"noopener\" style=\"text-decoration:none\">조사 시트 열기</a>" : "<span class=\"it-d\">아직 시트가 없어요 — 🚀 자동 진행이나 키워드 · 레퍼런스 조사를 돌리면 생겨요.</span>") + "<dl class=\"kv\"><dt>조사</dt><dd>" + rounds.length + "회" + (rounds.length ? " · 마지막 " + esc(rounds[rounds.length - 1].date) : "") + "</dd>" +
    "<dt>레퍼런스 영상</dt><dd>" + refs.length + "개 · 구매자 ✓ 성과 근거 " + proof + "개</dd></dl>" +
    "<div class=\"acts\">" + goBtn("잘 되는 콘텐츠", "ref|refView=videos") + "</div></section>";
  /* 기록 */
  var lg = part("log");
  if(lg && lg.items.length) h += "<section class=\"card\"><div class=\"card-h\"><h3>단계 기록 PDF</h3>" + goBtn("전체", "brand") + "</div><div class=\"list\">" + lg.items.slice(0, 4).map(function(x){
    return "<div class=\"it\"><span class=\"num muted\">" + esc(x.date.slice(5)) + "</span><div class=\"it-m\">" + esc(String(x.file).replace(/^\S+ /, "").replace(/\.pdf$/, "")) + "</div></div>" }).join("") + "</div>" +
    "<p class=\"lead\" style=\"margin-top:6px\">볼트와 구글 드라이브에 저장돼요.</p></section>";
  return h;
}

/* 즐겨찾기 — 브랜드가 기억하는 씨앗단어(★ pin)·콘텐츠(☆ favc). 맥이 브랜드.json favorites 에도 적어 스킬이 읽는다 */
function favHtml(){
  var s = S(), kws = scored().filter(function(x){ return s.pin[x.kw] }), f = (SETS[cur] || {}).favc || {}, ids = Object.keys(f);
  return "<section class=\"card\"><div class=\"card-h\"><h3>즐겨찾기 — 브랜드가 기억하는 것</h3><span class=\"n\">씨앗단어 " + kws.length + " · 콘텐츠 " + ids.length + "</span></div>" +
    "<p class=\"lead\">키워드 탭에서 ★(씨앗단어), 콘텐츠 탭에서 ☆(영상)를 누른 것이에요. 추천·대본·소재 찾기가 이것을 먼저 봐요.</p>" +
    "<h4>★ 씨앗단어</h4>" + (kws.length ? "<div class=\"chips\">" + kws.map(function(x){ return "<span class=\"tag " + (x.kind === "상품" ? "p" : "i") + "\">" + esc(x.kw) + " · " + fmt(x.total) + " <button class=\"x0\" data-pin=\"" + esc(x.kw) + "\" aria-label=\"씨앗단어 해제\">✕</button></span>" }).join("") + "</div>" : "<p class=\"lead\">아직 없어요.</p>") +
    "<h4>☆ 콘텐츠</h4>" + (ids.length ? "<div class=\"list\">" + ids.slice(0, 8).map(function(vid){ var x = f[vid]; return "<div class=\"it\"><div class=\"it-m\"><a href=\"https://www.youtube.com/watch?v=" + esc(vid) + "\" target=\"_blank\" rel=\"noopener\">" + esc(x.title || vid) + "</a><div class=\"it-d\">" + esc(x.channel || "") + (x.kw ? " · " + esc(x.kw) : "") + "</div></div>" + favBtn(vid) + "</div>" }).join("") + "</div>" +
      (ids.length > 8 ? "<div class=\"acts\"><button class=\"btn sm\" data-go=\"ref|refView=fav\">전체 " + ids.length + "개 보기 →</button></div>" : "") : "<p class=\"lead\">아직 없어요.</p>") + "</section>";
}
/* 한눈에 머리 — 지금 켜진 🧭 컨셉 한 줄 (바꾸기는 브랜드 탭) */
function sumConceptLine(){
  var t = conceptTitles(), all = conceptsOf().length;
  return "<p class=\"sum-cx\"><span class=\"tag\">🧭 컨셉</span> " + (t.length ? t.map(function(x){ return "<b>" + esc(x) + "</b>" }).join(" · ") + " <span class=\"muted\">켜짐 " + t.length + "/" + all + "</span>" : "<span class=\"muted\">" + (all ? "모두 꺼져 있어요" : "아직 없어요") + "</span>") +
    " <button class=\"chip\" data-go=\"brand\">" + (all ? "켜고 끄기" : "컨셉 쓰기") + " →</button></p>";
}
