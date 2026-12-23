/* ── 🚀 자동 진행 — 누르기만 하면 키워드 → 추천 → 구축 → 대본 → 보고까지 ──
   2026-11-18 동욱: "추천 버튼이 있으니 내가 누르기만 하면 알아서 대본까지 나오고 보고까지 하는 방향으로. 너가 직접 알아서 돌아가기에도 최적화".
   앱은 ct.set autoReq {at, upto, n, split:{key, pull}, params:{kw, rec, baseKw, topic}} 만 쓴다 → 맥 동기화(content_app.py)가 자동 진행.json 을 만들고 단계마다 cmd(kind auto)를 이어 보낸다.
   맥 Claude 는 한 cmd 에 한 단계만 하고 auto-step 으로 상태를 적는다 (cmd.md). 진행·보고는 자동 진행.json(ct.data .auto).
   앱 밖(Claude 대화·예약 작업)에서는 `content_app.py auto-start <브랜드> [rec|build|script|liked] [편 수]` 로 같은 흐름을 시작한다(liked = 공감 댓글 → 대본 길, 버튼은 content-likes.js). */
var AUTO_UPTO = [["search", "콘텐츠 찾기까지"], ["rec", "추천까지"], ["build", "구축 문서까지"], ["script", "대본까지"]];
/* 편 수는 동욱이 직접 정한다 (2026-11-17 동욱: 1·2·3 고정 버튼 대신 숫자 입력과 −/+, 최소 1편). 나누기는 상품 파는 영상이 먼저 — 2편이면 1 · 1, 3편이면 2 · 1 */
var AUTO_N_MAX = 10;
function autoN(v){ v = Math.round(+v); return isNaN(v) ? 2 : Math.max(1, Math.min(AUTO_N_MAX, v)) }
function autoOpt(){ var o = (SETS[cur] || {}).autoOpt || {}; return { upto: o.upto || "script", n: autoN(o.n || 2) } }
function autoSplit(n){ return { key: Math.ceil(n / 2), pull: Math.floor(n / 2) } }   // key = 상품 파는 영상 · pull = 사람 모으는 영상
function autoSplitText(n){ var sp = autoSplit(n); return "상품 파는 영상 " + sp.key + " · 사람 모으는 영상 " + sp.pull }
function autoState(){
  var st = part("auto"), r = (SETS[cur] || {}).autoReq;
  var waiting = !!(r && r.at && (!st || st.reqAt !== r.at) && Date.now() - Date.parse(r.at) < 10 * 60000);   // 눌렀는데 맥이 아직 시작 전
  return { st: st, waiting: waiting, running: waiting || !!(st && st.status === "진행 중") };
}
/* upto 를 주면 그 단계까지 (다음 단계 줄 「🤖 Claude가 골라서 찾기」 = "search" — 묻지 않고 바로, 2026-12-10 동욱 「클로드가 자동으로 그냥 지정해서 찾아보기를 눌러야」) */
function autoStart(upto){
  var a = autoState(), o = autoOpt(); if(a.running || !seedsOf().length) return;
  if(isOff(cur)){ toast(OFF_AUTO); return }   // 비활성 브랜드는 🚀 자동 진행을 막는다 (2026-12-23 · content.html isOff)
  if(pastOn()){ toast(PAST_BLOCK); return }   // 확인창보다 먼저
  upto = upto || o.upto;
  var label = AUTO_UPTO.filter(function(x){ return x[0] === upto })[0][1], many = upto === "build" || upto === "script";
  if(upto !== "search" && !confirm("🚀 자동 진행 — 기준단어마다 최고 씨앗단어 ★ → 유튜브에서 콘텐츠 찾기 → 콘텐츠 추천" + (many ? " → 구축 문서 " + o.n + "편 (" + autoSplitText(o.n) + ")" : "") + (upto === "script" ? " → 대본 " + o.n + "편" : "") + " → 보고. " + label + " 맥이 이어서 해요 (30분~1시간). 시작할까요?")) return;
  var cc = conceptSendParams(B());   // 🧭 켜진 컨셉 전부 — 모두 꺼졌으면 concepts: [] (content-profile.js)
  setS({ autoReq: { at: new Date().toISOString(), upto: upto, n: o.n, split: autoSplit(o.n), params: Object.assign({ kw: kwRecParams(), rec: recParams() }, baseParams(), cc || {}) } });
  if(upto === "search") toast("Claude가 기준단어마다 씨앗단어를 골라 ★하고 콘텐츠를 찾아요 — 몇 분 걸려요");
}
function autoStepsHtml(st){
  var ic = { "끝": "✓", "하는 중": "⏳", "실패": "⚠", "보류": "⏸", "대기": "·" };   // 보류 = 근거(실제 댓글 · 비교 영상)가 모자라 지어내지 않고 멈춤 — 이유는 note (볼트 content_app.py auto_step)
  return "<ol class=\"auto-steps\">" + (st.stages || []).map(function(x){
    return "<li class=\"s-" + txt(x.status) + "\"><b>" + (ic[x.status] || "·") + " " + esc(x.name) + "</b>" + (x.note ? " <span class=\"it-d\">" + txt(x.note) + "</span>" : "") + "</li>" }).join("") + "</ol>";
}
function autoPilotHtml(where){
  if(!B() || !seedsOf().length) return "";
  var a = autoState(), o = autoOpt(), st = a.st;
  var h = "<div class=\"auto-card\"><div class=\"card-h\"><h3>🚀 자동으로 — " + esc(AUTO_UPTO.filter(function(x){ return x[0] === o.upto })[0][1]) + "</h3>" + (st && st.startedAt ? "<span class=\"n\">" + esc(String(st.startedAt).slice(5, 16).replace("T", " ")) + " " + esc(st.status || "") + "</span>" : "") + "</div>" +
    "<p class=\"lead\">한 번 누르면 맥의 Claude가 이어서 해요: 기준단어마다 <b>최고 씨앗단어 ★</b> → 유튜브에서 <b>콘텐츠 찾기</b> → <b>콘텐츠 추천</b> → 상품 파는 영상·사람 모으는 영상을 골라 <b>구축 문서</b> → <b>대본</b> → <b>보고</b>. 맥이 켜져 있어야 해요.</p>" +
    "<div class=\"chips\">" + AUTO_UPTO.map(function(x){ return "<button class=\"chip" + (o.upto === x[0] ? " on" : "") + "\" data-act=\"autoopt\" data-k=\"upto\" data-v=\"" + x[0] + "\"" + (a.running ? " disabled" : "") + ">" + x[1] + "</button>" }).join("") +
    ((o.upto === "build" || o.upto === "script") ? "<span class=\"lead\" style=\"margin:0 4px 0 10px\">편 수</span><span class=\"step\"><button data-act=\"autoopt\" data-k=\"n\" data-v=\"" + (o.n - 1) + "\" aria-label=\"한 편 줄이기\"" + (a.running || o.n <= 1 ? " disabled" : "") + ">−</button>" +
      "<input type=\"number\" id=\"auto-n\" class=\"nbox\" min=\"1\" max=\"" + AUTO_N_MAX + "\" inputmode=\"numeric\" value=\"" + o.n + "\" aria-label=\"편 수\"" + (a.running ? " disabled" : "") + ">" +
      "<button data-act=\"autoopt\" data-k=\"n\" data-v=\"" + (o.n + 1) + "\" aria-label=\"한 편 늘리기\"" + (a.running || o.n >= AUTO_N_MAX ? " disabled" : "") + ">+</button></span>" : "") + "</div>" +
    ((o.upto === "build" || o.upto === "script") ? "<p class=\"lead\" style=\"margin:6px 0 0\">" + autoSplitText(o.n) + "</p>" : "") +
    (isOff(cur) ? "<p class=\"note\" style=\"margin-top:8px\">⏸ 비활성 브랜드라 🚀 자동 진행을 막아 두었어요 — 브랜드 칸 맨 아래 「브랜드 고르기 · 활성/비활성」에서 다시 활성화하면 돼요. 손으로 보내는 일(추천 · 대본 …)은 그대로 돼요.</p>" : "") +
    "<div class=\"acts\"><button class=\"btn primary\" data-act=\"autostart\"" + (a.running || isOff(cur) ? " disabled" : "") + ">" + (a.waiting ? "맥이 시작하는 중…" : a.running ? "맥이 진행하는 중…" : isOff(cur) ? "🚀 비활성 브랜드라 막힘" : "🚀 시작") + "</button></div>";
  if(st && (st.stages || []).length && (a.running || Date.now() - Date.parse(st.doneAt || st.startedAt) < 3 * 86400000)){
    h += autoStepsHtml(st);
    var stop = (st.status === "보류" || st.status === "멈춤") && (st.stages || []).filter(function(x){ return x.status === "보류" || x.status === "실패" })[0];   /* 왜 멈췄나 — 이유를 접지 않고 한 줄로 (2026-12-23) */
    if(stop) h += "<div class=\"note\" style=\"margin-top:8px\"><b>" + (stop.status === "보류" ? "⏸ 보류 — " : "⚠ 멈춤 — ") + esc(stop.name || "") + "</b><br>" + (stop.note ? txt(stop.note) : "이유가 안 적혔어요 — 맥 기록을 확인해 주세요.") +
      "<br><span class=\"it-d\">" + (stop.status === "보류" ? "지어내지 않고 멈췄어요. 다른 씨앗 · 키워드로 🚀 다시 시작할 수 있어요." : "🚀 다시 시작할 수 있어요.") + "</span></div>";
    if(st.report) h += "<div class=\"note\" style=\"margin-top:8px;white-space:pre-wrap\"><b>보고</b>\n" + esc(st.report) + "</div>" +
      "<div class=\"acts\">" + (st.upto === "search" ? "<button class=\"btn sm\" data-go=\"ref|refView=search\">찾은 콘텐츠 보기</button>" : "<button class=\"btn sm\" data-tab=\"rec\">추천 보기</button>") + ((st.upto === "build" || st.upto === "script") ? "<button class=\"btn sm\" data-tab=\"build\">구축 보기</button>" : "") + (st.upto === "script" ? "<button class=\"btn sm\" data-tab=\"script\">대본 보기</button>" : "") + "</div>";
  }
  return h + "</div>";
}
