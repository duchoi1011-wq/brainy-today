/* ── 대본 모양 — 🗣 뼈대만(즉흥으로 말하기) · 📖 뼈대 + 줄글(읽어서 쓰기) · 🤖 Brainy가 고르기 ──
   2026-12-03 동욱: "즉흥적으로 말하기 위한 이 대본 뼈대 칸만 만들지, 아니면 읽어서 쓸 줄글 대본까지 만들지 정하게 하는 버튼 만들고, 자동화로 진행할 때는 너가 알아서 진행하도록 해."
   고른 값은 ct.set scriptMode = "skeleton" | "full" | "auto"(기본) — 대본 탭 › 대본 칸 · 구축 문서 · ⚙ 설정 › 단계별 기준 「대본」 칸이 같은 값을 보여 주고 바꾼다.
   대본 만들기·고치기 cmd(kind script · scriptedit)의 params.scriptMode 로 실린다 (content.html send).
   🚀 자동 진행(autoReq.params · 공감 댓글 자동 진행)은 고른 값과 상관없이 "auto" — 맥 Claude 가 편마다 고르고 meta 「대본 모양」에 이유를 적는다.
   맥 쪽 규칙은 볼트 content-production 스킬 §4-1: full 이면 덩어리마다 full 칸(해요체 줄글)을 더 쓴다 → 화면은 scriptFmt 가 「📖 읽을 대본」으로 그린다. */
var SCRIPT_MODES = [["skeleton", "🗣 뼈대만", "즉흥으로 말하기"], ["full", "📖 뼈대 + 줄글", "읽어서 쓰기"], ["auto", "🤖 Brainy가 고르기", "편마다 알맞게"]];
var SCRIPT_MODE_KINDS = { script: 1, scriptedit: 1 };   // 대본 모양을 같이 보내는 맥 명령
function scriptMode(){ var v = (SETS[cur] || {}).scriptMode; return v === "skeleton" || v === "full" ? v : "auto" }
function scriptModeName(v){ var m = SCRIPT_MODES.filter(function(x){ return x[0] === (v || scriptMode()) })[0] || SCRIPT_MODES[2]; return m[1] + " (" + m[2] + ")" }
function scriptModeChips(){
  var v = scriptMode();
  return "<div class=\"chips\" role=\"group\" aria-label=\"대본 모양\">" + SCRIPT_MODES.map(function(m){
    return "<button class=\"chip" + (v === m[0] ? " on" : "") + "\" aria-pressed=\"" + (v === m[0]) + "\" data-act=\"scmode\" data-v=\"" + m[0] + "\">" + m[1] + " (" + m[2] + ")</button>" }).join("") + "</div>";
}
/* 대본 탭 · 구축 문서에 두는 칸 — 고르면 다음 대본 만들기·고치기부터 그 모양으로 */
function scriptModeHtml(){
  if(!B()) return "";
  return "<div class=\"scmode\"><div class=\"scmode-h\"><b>대본 모양</b><span class=\"it-d\">대본 만들기·고치기를 이 모양으로 맡겨요 · 🚀 자동 진행은 늘 Brainy가 편마다 골라요</span></div>" + scriptModeChips() + "</div>";
}
/* 대본 카드 보기 — 줄글이 있는 대본만 「뼈대 / 줄글」 칩. ui.scView {대본 열쇠: "skel"} 이면 뼈대만 */
function scriptViewChips(key){
  var skel = (ui.scView || {})[key] === "skel";
  return "<div class=\"chips scview\" role=\"group\" aria-label=\"대본 보기\"><button class=\"chip" + (skel ? " on" : "") + "\" aria-pressed=\"" + skel + "\" data-act=\"scview\" data-key=\"" + esc(key) + "\" data-v=\"skel\">🗣 뼈대</button>" +
    "<button class=\"chip" + (skel ? "" : " on") + "\" aria-pressed=\"" + !skel + "\" data-act=\"scview\" data-key=\"" + esc(key) + "\" data-v=\"full\">📖 줄글</button></div>";
}
/* meta 의 「대본 모양」 줄 — 맥이 auto 로 고른 모양과 이유. 따로 한 줄로 떼어 카드 메타 줄 앞에 보인다 */
function scriptMetaHtml(meta){
  if(!meta) return "";
  if(typeof meta === "object") meta = Object.keys(meta).map(function(k){ return k + ": " + meta[k] }).join("\n");
  var shape = "", rest = String(meta).split("\n").filter(function(l){ var m = l.match(/^\s*[-*]?\s*\**대본\s*모양\**\s*[:：]?\s*\**\s*(.*)$/); if(m){ shape = m[1]; return false } return true }).join("\n").trim();
  return (shape ? "<p class=\"lead\"><span class=\"pill\">대본 모양</span> " + md(shape) + "</p>" : "") + (rest ? "<p class=\"lead\">" + md(rest) + "</p>" : "");
}
function scmodeAct(name, el){
  if(name === "scmode"){ if((SETS[cur] || {}).scriptMode !== el.dataset.v) setS({ scriptMode: el.dataset.v }); return true }
  if(name === "scview"){ ui.scView = Object.assign({}, ui.scView); if(el.dataset.v === "skel") ui.scView[el.dataset.key] = "skel"; else delete ui.scView[el.dataset.key]; render(); return true }
  return false;
}
