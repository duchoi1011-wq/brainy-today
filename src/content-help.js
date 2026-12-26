/* ── 💡 설명 모드 — 주요 버튼 옆에 「누르면 무슨 일이 생기나」 한 줄 (2026-12-18 동욱 「카메라처럼 설정에서 켜 끄고 기억하는 설명 모드로 앱 전반 주요 버튼 옆에 정확한 설명」) ──
   켜고 끄기: ⚙ 설정 › 앱 › 💡 설명 모드 (켜져 있으면 화면 맨 위 한 줄에서도 끌 수 있다). 이 기기에 기억(localStorage ct.help) — 카메라 설정처럼 다음에 열어도 그대로.
   설명은 아래 HELP 한 곳에만 쓴다 — 버튼 글을 바꾸거나 새 일을 더하면 여기 한 줄도 같이 고친다. 글은 그 버튼의 act 처리(content.html act · 각 파일 …Act)가 실제로 하는 일 그대로.
   그리기: render() 가 #view 를 다시 그린 뒤 helpApply() 가 data-act · data-go 가 HELP 에 있는 버튼 옆에 <span class="hx"> 를 붙인다.
   한 줄(같은 부모) 안에서는 같은 버튼 설명을 한 번만 · 목록 줄(.it)의 오른쪽 단추는 글 칸(.it-m) 아래에 · 아래 고정 「다음 단계」 줄은 이미 설명이 있어 뺀다. */
var HELP_ON = !!load("ct.help", false);
var HELP = {
  act: {
    cxchips: "칩을 누르면 그 컨셉을 켜고 꺼요(여러 개를 같이 켤 수 있어요) · ✕는 그 컨셉 하나만 지워요(확인 뒤) · ＋ 컨셉은 새 칸을 열어요. 켜진 것만 추천 · 대본 · 기준단어 추천에 실려요.",
    cxnew: "새 컨셉 칸을 열어요. 이름 · 방향 · 촬영 방식 · 레퍼런스를 쓰고 저장하면 켜진 채로 들어가요.",
    cxon: "칩을 누를 때마다 그 컨셉을 켜고 꺼요. 여러 개를 같이 켤 수 있고, 켜진 것만 추천 · 대본 · 기준단어 추천에 실려요.",
    cxdel: "그 컨셉 하나만 지워요(확인 뒤). 다른 컨셉은 그대로예요.",
    cxedit: "이 컨셉의 이름 · 방향 · 촬영 방식 · 레퍼런스를 고쳐요.",
    cxsave: "칸에 쓴 대로 컨셉을 저장해요. 맥이 볼트 브랜드 원본에도 적어요.",
    cxfix: "쓴 글을 맥 Claude가 다듬은 안으로 보여 줘요(1~3분). 칸을 바로 바꾸지는 않아요.",
    cxuse: "Claude가 다듬은 안을 칸에 채워요. 「저장」을 눌러야 들어가요.",
    shootonly: "켜진 컨셉 안에서만 추천할지, 컨셉을 중심에 두고 다른 형식도 섞을지 정해요.",
    wordrec: "켜진 컨셉(모두 꺼졌으면 브랜드 정보)을 기준으로 맥 Claude가 정체성 기준단어 · 구매자 욕구 · 상품 기준단어 후보를 골라 와요(몇 분). 결과는 「🗺 내 축 · 기준단어」 맨 아래에 떠요. 넣기는 ＋를 누른 것만.",
    wrjump: "이 칸 맨 아래 「✨ 기준단어 추천 결과」로 내려가요.",
    wrid: "이 말을 그 축의 정체성 기준단어로 넣어요. 맥이 이 기준단어로 씨앗단어 후보를 받아요.",
    wrneed: "이 말을 「구매자 욕구」 목록에 넣어요. 영상 분석이 시청자 욕구와 견줄 때 써요.",
    wordadd: "이 말을 그 상품의 상품 기준단어로 넣어요. 맥이 이 기준단어로 씨앗단어 후보를 받아요.",
    wordrecall: "Claude가 넣자고 권한 상품 기준단어를 한 번에 넣어요(확인 뒤 · ✕로 다시 뺄 수 있어요).",
    wordfind: "적은 넓은 말로 맥이 네이버 · 구글 연관 검색어를 받아 와요(Claude 없이 1~2분). 그중 기준단어로 쓸 말을 골라 넣어요.",
    kwseed: "이 말을 기준단어로 넣을 곳(정체성 축 · 상품)을 고르는 칸을 열어요.",
    seedto: "이 말을 고른 곳의 기준단어로 넣어요. 맥이 그 말로 씨앗단어 후보를 받아요.",
    seedadd: "적은 말을 기준단어로 넣어요. 맥이 그 말로 씨앗단어 후보를 받아요.",
    seedagain: "기준단어의 씨앗단어 후보(연관 검색어)를 지금 다시 받아요(1분 안팎 · Claude 없이).",
    seeddel: "이 기준단어를 빼요(확인 뒤). ★한 씨앗단어는 남아요.",
    seedsrc: "씨앗단어 후보(연관 검색어)를 받을 곳(네이버 · 구글 트렌드 · 둘 다)을 정해요. 바꾸면 맥이 다시 받아요.",
    padd: "이 목록에 한 줄 더해요.", pdel: "이 줄을 빼요(확인 뒤).",
    paddprod: "새 판매 상품을 더해요.", pdelprod: "이 상품과 그 상품의 상품 기준단어를 같이 빼요(확인 뒤).",
    autosearch: "Claude가 기준단어마다 맞을 만한 후보에 ★을 해 씨앗단어로 삼고 유튜브에서 콘텐츠를 찾아 와요(몇 분).",
    searchnew: "★ 씨앗단어 중 아직 안 찾은 것으로 유튜브 콘텐츠를 찾아요(키워드 하나에 30초쯤 · Claude 없이).",
    search: "★ 씨앗단어로 유튜브에서 미드폼 · 롱폼 콘텐츠를 찾아 와요(Claude 없이).",
    kwrec: "맥 Claude가 기준단어마다 콘텐츠로 찍을 만한 씨앗단어 후보를 골라 추천해요.",
    kwrecgo: "추천한 후보에 ★(씨앗단어)을 하고 바로 유튜브 콘텐츠 찾기까지 해요.",
    recommend: "★ 씨앗단어와 찾은 콘텐츠로 맥 Claude가 찍을 주제를 추천해요(몇 분~수십 분).",
    recgo: "추천 순서대로 주제를 골라 바로 대본 초안까지 맥에 맡겨요.",
    script: "고른 주제 가운데 대본이 없는 것의 대본 초안을 맥에 맡겨요.",
    source: "대본에 쓸 사례 · 숫자 · 출처를 소재 채널에서 찾아 붙여요.",
    autostart: "🚀 키워드 → 콘텐츠 찾기 → 추천(→ 구축 → 대본)까지 맥이 이어서 해요(30분~1시간 · 시작 전 확인).",
    analyze: "고른 영상의 주제 · 많이 다시 본 구간 · 댓글 · 구매 욕구와 맞는지를 맥 Claude가 분석해요.",
    ideas: "고른 영상의 댓글 · 다시 본 구간에서 콘텐츠 아이디어를 뽑아요.",
    chanfind: "고른 기준단어로 참고할 채널 · 매체를 맥 Claude가 찾아 와요.",
    chanrec: "Claude가 추천한 참고 채널을 레퍼런스 카드에 한 번에 넣어요(확인 뒤).",
    discover: "키워드 · 레퍼런스 조사 한 회차를 돌려 조사 시트와 카드에 쌓아요.",
    trends: "구글 트렌드 값을 다시 받아요.",
    refresh: "레퍼런스 영상 반응과 채널 새 영상 숫자를 최신으로 받아요.",
    favc: "이 영상을 ☆ 콘텐츠로 기억해요. 추천 · 대본이 먼저 봐요.",
    confirm: "이 대본을 컨펌해요. 편집 믹서 촬영실 목록에 떠요.",
    scarch: "목록에서 빼 두어요. 「📦 보관」 탭에서 다시 읽고 꺼낼 수 있어요. 컨펌은 그대로예요.",
    scunarch: "보관한 대본을 원래 목록으로 돌려놔요.",
    unconfirm: "컨펌을 취소해요(확인 뒤). 촬영실 목록에서 빠지고 찍은 것은 남아요.",
    prompt: "쓴 지시를 맥 Claude에게 보내요. 컨셉보다 먼저 따라요.",
    scriptedit: "쓴 고칠 점대로 맥 Claude가 대본을 고쳐요.",
    buildidea: "이 추천으로 구축 문서(역할별 틀)를 만들어요.",
    buildscript: "이 구축 문서로 대본 초안을 만들어요.",
    ideascript: "이 아이디어 · 추천으로 바로 대본 초안을 만들어요.",
    buildpdf: "인쇄 창을 열어요. 「PDF로 저장」을 고르면 구축 문서가 PDF로 저장돼요.",
    cmtreq: "추천 근거 영상의 댓글을 좋아요 순으로 받아 와요(Claude 없이).",
    likedreq: "키워드로 찾은 영상들의 댓글을 좋아요 순으로 받아 와요(Claude 없이).",
    cmtxreq: "받은 댓글의 맥락 · 뜻과 내 채널에 맞는지를 맥 Claude가 풀어요.",
    lkplan: "고른 공감 댓글로 콘텐츠 기획(구축)을 맥에 맡겨요.",
    lkideas: "고른 공감 댓글로 아이디어를 뽑아요.",
    lkscript: "고른 공감 댓글로 대본 초안을 만들어요.",
    lkauto: "맥이 공감 댓글을 골라 아이디어 → 대본까지 이어서 해요(시작 전 확인)."
  },
  go: {
    "kw|seed": "「키워드 찾기」에서 이 기준단어로 찾은 씨앗단어 후보를 열어요.",
    newbrand: "질문에 답하며 새 브랜드를 만드는 칸으로 가요.",
    refpage: "참고 페이지(레퍼런스 채널 카드)로 가요.",
    "ref|refView=search": "키워드로 찾은 콘텐츠 목록으로 가요. ☆로 좋은 영상을 기억해요."
  }
};
function helpText(el){
  var d = el.dataset;
  if(d.act) return HELP.act[d.act] || "";
  if(d.go) return HELP.go[d.go.indexOf("kw|seed=") === 0 ? "kw|seed" : d.go] || "";
  return "";
}
function helpFlex(n){ if(!n || n.nodeType !== 1) return false; var c = getComputedStyle(n); return /grid/.test(c.display) || (/flex/.test(c.display) && !/column/.test(c.flexDirection)) }   // 가로로 늘어놓는 줄만
function helpApply(root){
  if(!HELP_ON || !root) return;
  [].forEach.call(root.querySelectorAll("button[data-act],button[data-go]"), function(el){
    if(el.closest(".nbar,.hx-no")) return;
    var row = el.closest(".cxcs"), t = row ? HELP.act.cxchips : helpText(el); if(!t) return;
    var k = row ? "cxchips" : (el.dataset.act || el.dataset.go.split("=")[0]);
    var host = row || el, out = false;   // 🧭 컨셉 칩 줄(켜기 · ✕ · ＋)은 줄 아래에 설명 하나로
    while(host.parentNode && host.parentNode !== root && helpFlex(host.parentNode) && !host.parentNode.classList.contains("it")){ host = host.parentNode; out = true }   // 가로 줄(flex · grid) 안에 끼우면 칸이 찌그러져서 → 줄 밖 아래로
    var box = host.parentNode; if(!box) return;
    var it = box.classList && box.classList.contains("it") ? box.querySelector(":scope > .it-m") : null;   // 목록 줄 오른쪽 단추 → 글 칸 아래에
    var tgt = it || box; tgt.__hx = tgt.__hx || {}; if(tgt.__hx[k]) return; tgt.__hx[k] = 1;   // 같은 줄에선 한 번만
    var s = document.createElement("span"); s.className = "hx"; s.textContent = t;
    if(it || out){ s.classList.add("hx-b");
      if(!row){   // 줄 밖으로 뺀 설명 — 같은 일을 하는 칩이 여럿이면 첫 칩 이름 대신 「이 줄의 칩 n개 모두」 (첫 단어만 설명하는 것처럼 보이지 않게 · 2026-12-18 검수)
        var same = [].filter.call(host.querySelectorAll("button[data-act],button[data-go]"), function(b){ return (b.dataset.act || (b.dataset.go || "").split("=")[0]) === k }).length;
        s.textContent = same > 1 ? "이 줄의 칩 " + same + "개 모두 — " + t : (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 20) + " — " + t;
        if(same > 1) s.classList.add("hx-grp");
      } }
    if(it) it.appendChild(s); else host.insertAdjacentElement("afterend", s);
  });
}
function helpBarHtml(){ return HELP_ON ? "<div class=\"hxbar hx-no\" role=\"status\">💡 설명 모드 켜짐 — 주요 버튼 옆에 무엇을 하는지 보여요 <button class=\"btn sm\" data-act=\"helpmode\" data-v=\"0\">끄기</button></div>" : "" }
function viewHelpSet(){
  var ex = ["wordrec", "cxon", "autosearch", "recommend", "confirm"];
  return "<section class=\"card hx-no\"><div class=\"chips\" role=\"group\" aria-label=\"설명 모드\">" +
    "<button class=\"chip" + (HELP_ON ? " on" : "") + "\" data-act=\"helpmode\" data-v=\"1\" aria-pressed=\"" + HELP_ON + "\">켜기</button>" +
    "<button class=\"chip" + (HELP_ON ? "" : " on") + "\" data-act=\"helpmode\" data-v=\"0\" aria-pressed=\"" + !HELP_ON + "\">끄기</button></div>" +
    "<p class=\"lead\" style=\"margin-top:8px\">켜면 화면 곳곳의 주요 버튼 옆에 「누르면 무슨 일이 생기나」가 한 줄씩 붙어요. 이 기기에서 기억해서 다음에 열어도 그대로예요(다른 기기는 따로 켜요).</p>" +
    "<h4>이렇게 보여요</h4><div class=\"list\">" + ex.map(function(k){ return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc({ wordrec: "✨ 켜진 컨셉(또는 브랜드 정보)으로 기준단어 추천받기", cxon: "🧭 컨셉 칩", autosearch: "🤖 Claude가 골라서 찾기", recommend: "추천 받기", confirm: "✅ 컨펌" }[k]) + "</b></div><div class=\"it-d\">" + esc(HELP.act[k]) + "</div></div></div>" }).join("") + "</div></section>";
}
function helpAct(name, el){
  if(name !== "helpmode") return false;
  HELP_ON = el.dataset.v === "1"; save("ct.help", HELP_ON); render();
  toast(HELP_ON ? "💡 설명 모드를 켰어요 — 이 기기에서 기억해요" : "설명 모드를 껐어요");
  return true;
}
