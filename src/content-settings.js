/* 왼쪽 목록은 <nav> 가 아니다 — 앱 공통 nav{display:flex} 규칙이 먹어 옆 한 줄로 깨졌다 (2026-11-18 검증)
   ── ⚙ 설정 창 — 왼쪽 목록에서 고르고 오른쪽에서 바꾸는 창 하나 ──
   2026-11-18 동욱 (Claude 앱 설정 창을 보여 주며): "이렇게 설정 안에서 고르고 설정을 할 수 있게 만들라고".
   탭 줄의 「설계」 그룹을 없애고, 단계별 기준 · 템플릿 · Claude 모드 · 돌린 기록 · 🔖 중요를 이 창의 칸으로 둔다.
   칸 화면은 각 파일의 view 함수(viewDesign · viewTpl · viewClaude · viewHist · viewImp)를 그대로 쓴다.
   여는 곳: 머리 「⚙ 설정」 · 단계 탭의 「설정에서 바꾸기 →」(data-go="design|dsOpen=…") · 앱 대화 open_tab. 열린 칸 = ui.set (닫히면 null) */
var SETTINGS = [
  { name: "자동 추천 기준", items: [["design", "단계별 기준", "🎚", "단계마다 자동 추천이 무엇을 보고 고르나"], ["tpl", "템플릿", "🗂", "단계별 기준 한 벌을 저장해 다른 브랜드에 적용"]] },
  { name: "기록", items: [["hist", "돌린 기록", "🕘", "단계를 돌릴 때마다 남은 결과"], ["imp", "중요", "🔖", "기간 상관없이 모아 둔 것"]] },
  { name: "앱", items: [["claude", "Claude 모드", "🤖", "대화 · 일마다 빠름 · 보통 · 깊게"], ["help", "설명 모드", "💡", "주요 버튼 옆에 무엇을 하는지 한 줄씩 — 이 기기에서 기억"]] }
];
var SET_VIEW = { design: function(){ return viewDesign() }, tpl: function(){ return viewTpl() }, claude: function(){ return viewClaude() }, hist: function(){ return viewHist() }, imp: function(){ return viewImp() }, help: function(){ return viewHelpSet() } };   // 💡 설명 모드 (content-help.js)
function isSet(id){ return !!SET_VIEW[id] }
/* 설정 창도 기록 하나 — 휴대폰 뒤로 · 공통 「뒤로」가 창만 닫고(칸 · 앱을 떠나지 않음), ✕ · Esc 는 그 기록을 거둔다 (2026-12-22 동욱 「뒤로가기 버튼등이 이상하고 없거나해」).
   기록의 state.ctSet = 열린 칸. 뒤로 · 앞으로는 content.html fromUrl() 이 state 를 보고 창을 열고 닫는다 */
function setHist(id){   // 기록의 state 를 복사해 ctSet 만 바꾼다(다른 필드 보존) — id 가 없으면 ctSet 만 뺀다
  var s = history.state, o = {}; if(s && typeof s === "object") for(var k in s) o[k] = s[k];
  if(id) o.ctSet = id; else delete o.ctSet;
  return o }
function setOpen(id){ ui.set = isSet(id) ? id : "design"; save("ct.set.last", ui.set);
  try{ if(history.state && history.state.ctSet) history.replaceState(setHist(ui.set), "", location.href); else history.pushState(setHist(ui.set), "", location.href) }catch(e){}   // 이미 열린 기록이면 칸만 바꾸고(쌓지 않음), 아니면 새 기록
  render() }
function setClose(){ if(ui.set && history.state && history.state.ctSet){ try{ history.back(); return }catch(e){} } ui.set = null; render() }
try{ if(history.state && history.state.ctSet) history.replaceState(setHist(null), "", location.href) }catch(e){}   // 새로고침 직후엔 창이 닫혀 있으니 남은 ctSet 을 거둔다
function settingsHtml(){
  if(!ui.set) return "";
  var q = String(ui.setQ || "").trim(), raw = String(ui.setQ || ""), cur0 = ui.set;   // 칸에는 친 그대로(빈칸 포함) — 다듬은 값을 넣으면 띄어쓰기가 사라졌다 (2026-11-18 검증)
  var nav = SETTINGS.map(function(g){
    var its = g.items.filter(function(x){ return !q || (g.name + " " + x[1] + " " + x[3]).indexOf(q) >= 0 });
    if(!its.length) return "";
    return "<div class=\"sg\">" + esc(g.name) + "</div>" + its.map(function(x){ return "<button class=\"si" + (x[0] === cur0 ? " on" : "") + "\" data-setgo=\"" + x[0] + "\" title=\"" + esc(x[3]) + "\"><span class=\"sic\">" + x[2] + "</span>" + esc(x[1]) + "</button>" }).join("");
  }).join("") || "<p class=\"lead\" style=\"padding:8px\">「" + esc(q) + "」 칸이 없어요.</p>";
  var it = []; SETTINGS.forEach(function(g){ g.items.forEach(function(x){ if(x[0] === cur0) it = x }) });
  return "<div class=\"setm-bg\" data-setclose=\"1\"></div><div class=\"setm\" role=\"dialog\" aria-modal=\"true\" aria-label=\"설정\">" +
    "<div class=\"setm-h\"><b>설정</b><span class=\"muted\">" + esc((B() || {}).name || "") + "</span><button class=\"setm-x\" data-setclose=\"1\" aria-label=\"설정 닫기\">✕</button></div>" +
    "<div class=\"setm-b\"><div class=\"setm-nav\" role=\"navigation\" aria-label=\"설정 칸\"><input type=\"search\" id=\"setq\" placeholder=\"검색\" value=\"" + esc(raw) + "\" aria-label=\"설정 칸 찾기\">" + nav + "</div>" +
    "<div class=\"setm-c\" id=\"setm-c\"><h2>" + (it[2] || "") + " " + esc(it[1] || "") + "</h2><p class=\"lead\">" + esc(it[3] || "") + "</p>" + SET_VIEW[cur0]() + "</div></div></div>";
}
