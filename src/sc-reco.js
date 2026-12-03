/* ── 추천 — 지금 쓰는 앱에 맞는 단축키를 골라 주고, 안 쓰는 건 걸러 준다 (2026-12-03 동욱 「사용자 최적화 단축키 앱」) ──
   어디서 보나: 폰·데스크톱은 맨 앞 「추천」 탭(앱 칩을 고른다) · 맥은 ⌃⌥⌘K 모퉁이 창(Hammerspoon, mac/sc-corner/ 안내) —
   모퉁이 창은 이 페이지를 ?corner=1&app=<앱 키> 로 띄우고, 다시 열 때는 window.SC_CORNER(앱 키, 누른 횟수, 키를 세는 중, 찾는 중) 를 부른다(처음 열 때 못 세면 &ax=0).
   표시(★✓✕)는 sc.marks/main 그대로 · 추천 설정·횟수는 sc.marks/reco:
     hideApps {영역:1}「이 앱 안 써」 · keep {id:1} 걸러진 것에서 되살림 · seen {id:n} 뜬 횟수 · used {id:n} 누른 횟수(맥이 센 것) · keysOn 마지막으로 센 때
     sug {앱 키:{at, items}} 새로 추천 · sugNo {앱 키|제목:1} 필요없어 · sugIn {앱 키|제목: additions id} 넣은 것
   맥이 볼트를 읽어 매긴 사용 점수: sc.data/usage = { areas: {영역 이름: 0~1}, ids: {단축키 id: 0~1}, at } — 노트 내용·창 제목은 없다.
   순서: ★ → 많이 쓰는 앱·볼트에서 자주 하는 일 → 하루 열 번 하는 동작 → 처음 볼 것. 점수가 없으면 ★·강의·처음 볼 것만 따진다. */
var RC_APPS = [
  ["mac", "맥 공통", /^(맥 공통|창·화면|캡처|글쓰기·편집)$/],
  ["obsidian", "옵시디언", /옵시디언|obsidian/i],
  ["notion", "노션", /노션|notion/i],
  ["todoist", "Todoist", /todoist|투두이스트/i],
  ["chrome", "크롬", /^(크롬|chrome)$/i],
  ["sheets", "구글 시트", /구글 ?시트|google ?sheets/i],
  ["docs", "구글 문서", /구글 ?문서|google ?docs/i],
  ["gmail", "Gmail", /gmail|지메일/i],
  ["premiere", "프리미어 프로", /프리미어|premiere/i],
  ["capcut", "캡컷", /캡컷|capcut/i],
  ["term", "iTerm2 · 터미널", /^(iTerm2|아이텀 ?2?)/i],          // 볼트 영역 이름은 「iTerm2 · 클로드 코드」 하나 — 터미널도 클로드 코드도 거기서
  ["cc", "클로드 코드", /클로드 코드/],
  ["claude", "Claude 앱", /^claude ?(앱|app|데스크톱|desktop)$/i],
  ["cursor", "Cursor", /^cursor$/i],
  ["finder", "Finder", /^(finder|파인더)$/i]
];
var RC_ALIAS = { iterm: "term", iterm2: "term", terminal: "term", "claude-code": "cc", claudecode: "cc" };
// 맥이 앱 단위로 센 키(크롬 안의 시트·문서·Gmail, 터미널 안의 클로드 코드)를 어느 앱들의 단축키와 맞춰 볼지
var RC_COUNT_IN = { chrome: ["chrome", "sheets", "docs", "gmail", "notion", "todoist", "claude"], term: ["term", "cc"] };
var RC_SHOW = 8, RC_BASIC = /^(⌘[CVXZAQWSNTFP]|⇧⌘Z|⌘⇧Z)$/;   // 너무 기본적인 것 — 복사·붙여넣기·실행 취소·저장·닫기 …
var RC_EMPTY = { hideApps: {}, keep: {}, seen: {}, used: {}, keysOn: "", sug: {}, sugNo: {}, sugIn: {} };
function rcFix(v){ var o = Object.assign({}, RC_EMPTY, v || {}); Object.keys(RC_EMPTY).forEach(function(k){ if(k !== "keysOn" && (!o[k] || typeof o[k] !== "object")) o[k] = {} }); return o }
var RC = rcFix(load("sc.reco", null)), USAGE = load("sc.usage", null);
var rcQ = new URLSearchParams(location.search), CORNER = rcQ.get("corner") === "1";
var rcApp = RC_ALIAS[rcQ.get("app")] || rcQ.get("app") || load("sc.rcapp", "mac"), rcFav = false, rcSeenNow = {}, rcDirty = 0, rcTimer = null, rcBusy = false, rcMsg = "";
if(!rcKnown(rcApp)) rcApp = "mac";
var rcFill = CORNER ? (rcQ.get("fill") || "") : "";   // "1" 맥이 이 앱 공식 단축키를 찾아 넣는 중 · "none" 찾아봤는데 공식 단축키가 없음
var rcAx = !(CORNER && rcQ.get("ax") === "0");   // false = 맥이 누른 키를 못 셈(Hammerspoon 손쉬운 사용 꺼짐) — 모퉁이 창 위에 한 줄로 알린다

function rcSave(){
  save("sc.reco", RC); rcDirty = Date.now();
  clearTimeout(rcTimer);
  rcTimer = setTimeout(function(){
    if(DB && DB.doc) DB.doc("sc.marks/reco").set(Object.assign({}, RC, { updatedAt: new Date().toISOString() })).then(function(){ rcDirty = 0 }, function(){ rcDirty = 0 });
    else rcDirty = 0;
  }, 1200);
}
/* 위 목록에 없는 앱 — 볼트 묶음 이름 그대로 「g:<묶음>」 (맥이 groups[].apps 의 번들 id 로 찾거나, 없으면 새로 찾아 넣는다 · sc_appgen.py) */
function rcKnown(key){ return /^g:./.test(key) || RC_APPS.some(function(a){ return a[0] === key }) }
function rcReEsc(t){ return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") }
function rcAppOf(key){
  var a = RC_APPS.filter(function(a){ return a[0] === key })[0];
  if(a) return a;
  if(/^g:./.test(key)) return [key, key.slice(2), new RegExp("^" + rcReEsc(key.slice(2)) + "$")];
  return RC_APPS[0];
}
// 칩 — 위 목록 + 어느 칩에도 안 걸리는 볼트 묶음(맥이 새로 넣은 앱)
function rcApps(){
  var extra = areaList().filter(function(g){ return !RC_APPS.some(function(a){ return a[2].test(g) }) }).map(function(g){ return rcAppOf("g:" + g) });
  return RC_APPS.concat(extra);
}
function rcAreas(key){ var A = rcAppOf(key); return areaList().filter(function(g){ return A[2].test(g) }) }
function rcUse(g){ var a = USAGE && USAGE.areas; return a && typeof a[g] === "number" ? a[g] : null }

/* 키 맞추기 — 맥이 보낸 「⌃⌥⇧⌘+k」 꼴과 목록의 키 조합을 같은 꼴로 */
var RC_MOD = "⌃⌥⇧⌘", RC_KEY = { "↩":"return", "⏎":"return", "enter":"return", "엔터":"return", "←":"left", "→":"right", "↑":"up", "↓":"down",
  "스페이스":"space", "␣":"space", "⌫":"delete", "⌦":"forwarddelete", "esc":"escape", "⎋":"escape", "⇥":"tab", "pgup":"pageup", "pgdn":"pagedown" };
function rcCombo(c){
  var mods = "", key = "";
  c.forEach(function(p){
    String(p).split("").forEach(function(ch){ if(RC_MOD.indexOf(ch) > -1 && mods.indexOf(ch) < 0) mods += ch });
    var rest = String(p).replace(/[⌃⌥⇧⌘]/g, "").trim().toLowerCase();
    if(rest) key = RC_KEY[rest] || rest;
  });
  return RC_MOD.split("").filter(function(m){ return mods.indexOf(m) > -1 }).join("") + "+" + key;
}
function rcBasic(s){ return s.k.some(function(c){ var x = rcCombo(c); return RC_BASIC.test(x.replace("+", "").toUpperCase()) }) }

/* 한 줄 점수 — { sc 점수, why 이유들, hide 걸러진 까닭 } */
function rcRate(s){
  var g = areaOf(s), m = marks[s.id], kept = RC.keep[s.id], seen = RC.seen[s.id] || 0, used = RC.used[s.id] || 0, sc = 0, why = [];
  if(!kept && m !== "fav"){
    if(RC.hideApps[g]) return { hide: "「이 앱 안 써」로 숨겼어요" };
    if(rcBasic(s)) return { hide: "너무 기본적인 것 — 이미 손에 붙었을 거예요" };
  }
  if(m === "fav"){ sc += 100; why.push("★ 즐겨찾기") }
  var u = rcUse(g);
  if(u != null){
    sc += Math.round(u * 30);
    if(u >= 0.5) why.push("이 앱을 자주 써요");
    else if(u < 0.1){ sc -= 20; why.push("잘 안 쓰는 앱이라 뒤로") }
  }
  var t = USAGE && USAGE.ids && USAGE.ids[s.id];
  if(t){ sc += Math.round(t * 25); why.push("볼트에서 자주 하는 일에 써요") }
  if(s.starter){ sc += 15; why.push("하루 열 번 하는 동작") }
  if(used){ sc += Math.min(used, 10); why.push(used + "번 눌렀어요 — 손에 붙는 중") }
  else if(!seen){ sc += 10; why.push("처음 볼 것") }
  else if(RC.keysOn && seen >= 3){ sc -= 3 * (seen - 2); why.push(seen + "번 떴는데 아직 안 눌렀어요") }
  if(kept) why.push("걸러진 것에서 되살림");
  if(s.unver) sc -= 5;
  return { sc: sc, why: why };
}
function rcPick(key){
  var areas = rcAreas(key), shown = [], hidden = [];
  ITEMS.forEach(function(s, i){
    if(areas.indexOf(areaOf(s)) < 0 || gone(marks[s.id])) return;
    if(rcFav && marks[s.id] !== "fav") return;
    var r = rcRate(s); r.s = s; r.i = i;
    (r.hide ? hidden : shown).push(r);
  });
  shown.sort(function(a, b){ return b.sc - a.sc || a.i - b.i });
  return { areas: areas, shown: rcFav ? shown : shown.slice(0, RC_SHOW), more: rcFav ? 0 : Math.max(0, shown.length - RC_SHOW), hidden: hidden };
}
// 뜬 횟수 — 앱을 열 때(모퉁이 창을 열 때·칩을 고를 때) 한 번씩만 센다
function rcCountSeen(key, list){
  if(rcSeenNow[key] || rcFav || !list.length) return;
  rcSeenNow[key] = 1;
  list.forEach(function(r){ RC.seen[r.s.id] = (RC.seen[r.s.id] || 0) + 1 });
  rcSave();
}
// 맥이 센 누른 횟수 { 앱 키: { "⌃⌥⇧⌘+k": n } } → 그 앱 단축키에 더한다
function rcAddUsed(counts, on){
  if(on) RC.keysOn = new Date().toISOString();   // 맥이 세고 있다 — 이때만 「떴는데 안 누름」을 뒤로 미룬다(거르지는 않음)
  if(!counts || typeof counts !== "object"){ if(on) rcSave(); return }
  var any = false;
  Object.keys(counts).forEach(function(k0){
    var k = RC_ALIAS[k0] || k0, apps = RC_COUNT_IN[k] || [k], areas = [];
    apps.forEach(function(a){ areas = areas.concat(rcAreas(a)) });
    if(k === "mac" || !areas.length) areas = areas.concat(rcAreas("mac"));
    var c = counts[k0] || {};
    Object.keys(c).forEach(function(combo){
      var n = +c[combo] || 0; if(n <= 0) return;
      ITEMS.forEach(function(s){
        if(areas.indexOf(areaOf(s)) > -1 && s.k.some(function(x){ return rcCombo(x) === combo })){ RC.used[s.id] = (RC.used[s.id] || 0) + n; any = true }
      });
    });
  });
  rcSave();
  return any;
}

/* 강의 — 지금 듣는 챕터에서 아직 안 외운 단축키·명령어 2~3개 (sc.marks/course 진도) */
function rcCourse(){
  if(rcFav || typeof csCourse !== "function" || !(COURSE.courses || []).length) return "";
  var c = csCourse(); if(!c) return "";
  var ch = csHere(c); if(!ch) return "";
  var list = csLecSteps(ch, function(x){ return !gone(csMark(cpKey(c, x))) }).slice(0, 3);
  if(!list.length) return "";
  return card("강의 · " + cx(ch.title || ch.id), csRows(c, list, !CORNER), { n: list.length, lead: "지금 듣는 「" + cx(c.name) + "」에서 아직 안 외운 것 — 강의 진도에서 골랐어요." });
}

/* 모퉁이 창은 이름·키만 짧게 — 설명·「왜」·고쳐요 칸은 줄마다 「더보기」로 연다 (2026-12-03 동욱 「간략하게만, 자세한 건 더보기」) */
function rcRow(r){
  var h = row(r.s).replace("<div class=\"it-k\">", (r.why && r.why.length ? "<div class=\"it-d rc-why\">왜: " + esc(r.why.join(" · ")) + "</div>" : "") + "<div class=\"it-k\">");
  return CORNER ? h.replace("</b>", "</b><button type=\"button\" class=\"it-more\" data-more>더보기</button>") : h;
}
function rcSugRows(key){
  var S = RC.sug[key], items = S && S.items ? S.items.filter(function(it){ return !RC.sugNo[key + "|" + it.title] && !RC.sugIn[key + "|" + it.title] }) : [];
  var h = items.map(function(it, i){
    return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc(it.title) + "</b>" + (it.confidence === "low" ? "<span class=\"tag unver\">확인 필요</span>" : "") + "</div>" +
      (it.desc ? "<div class=\"it-d\">" + esc(it.desc) + "</div>" : "") +
      (it.why ? "<div class=\"it-d rc-why\">왜: " + esc(it.why) + "</div>" : "") +
      "<div class=\"it-k\">" + combo(it.keys) + "</div></div>" +
      "<div class=\"mk3\"><button type=\"button\" class=\"btn primary sm\" data-rcsug=\"in\" data-i=\"" + i + "\">넣기</button><button type=\"button\" class=\"btn ghost sm\" data-rcsug=\"no\" data-i=\"" + i + "\">필요없어</button></div></div>";
  }).join("");
  return { html: h, items: items };
}
function viewReco(){
  if(!D.length) return "<p class=\"empty\">단축키를 불러오는 중… 맥이 켜져 있으면 몇 초 안에 떠요.</p>";
  var A = rcAppOf(rcApp), P = rcPick(rcApp), fb = false;
  if(!P.areas.length){ fb = true; P = rcPick("mac") }
  rcCountSeen(fb ? "mac" : rcApp, P.shown);
  var h = "";
  if(!CORNER) h += "<div class=\"chips\">" + rcApps().map(function(a){
    return "<button type=\"button\" class=\"chip" + (a[0] === rcApp ? " on" : "") + "\" data-rcapp=\"" + esc(a[0]) + "\" aria-pressed=\"" + (a[0] === rcApp) + "\">" + esc(a[1]) + "</button>";
  }).join("") + "</div>";
  h += "<div class=\"chips rc-top\"><div class=\"seg\" role=\"group\" aria-label=\"보기\"><button type=\"button\" data-rcfav=\"0\" class=\"" + (rcFav ? "" : "on") + "\" aria-pressed=\"" + !rcFav + "\">추천</button>" +
    "<button type=\"button\" data-rcfav=\"1\" class=\"" + (rcFav ? "on" : "") + "\" aria-pressed=\"" + rcFav + "\">★ 즐겨찾기만</button></div>" +
    (!fb && A[0] !== "mac" ? "<button type=\"button\" class=\"btn ghost sm\" data-rchide=\"" + (P.areas.every(function(g){ return RC.hideApps[g] }) ? "0" : "1") + "\">" + (P.areas.every(function(g){ return RC.hideApps[g] }) ? "이 앱 다시 보기" : "이 앱 안 써") + "</button>" : "") + "</div>";
  if(CORNER && !rcAx) h += "<p class=\"status err rc-ax\">맥이 누른 횟수를 못 세는 중이에요 — 시스템 설정 › 개인정보 보호 및 보안 › 손쉬운 사용에서 Hammerspoon을 켜 주세요.</p>";
  if(fb && A[0] !== "mac") h += "<p class=\"status rc-fb\">" + (rcFill === "1" ? "맥이 「" + esc(A[1]) + "」 공식 단축키를 찾아 볼트에 넣는 중이에요(1~5분). 그동안 맥 공통을 보여 줘요." : rcFill === "none" ? "「" + esc(A[1]) + "」은 공식 단축키가 거의 없는 앱이에요 — 맥 공통을 보여 줘요. (한 달 뒤 맥이 다시 찾아봐요)" : "아직 「" + esc(A[1]) + "」 단축키가 목록에 없어요 — 맥 공통을 보여 줘요.") + "</p>";
  var noScore = !USAGE || !USAGE.areas;
  var lead = fb ? (rcFill === "none" ? "「" + esc(A[1]) + "」은 공식 단축키가 거의 없어요" : "아직 「" + esc(A[1]) + "」 단축키가 목록에 없어요") + " — 맥 공통을 보여 줘요. 아래 「새로 추천」으로 채워요."
    : rcFav ? "★ 한 것만 — 이 앱 것을 모아 봐요."
    : "★ 먼저, 그다음 " + (noScore ? "하루 열 번 하는 동작·처음 볼 것 순이에요. <span class=\"muted\">(맥이 볼트에서 매긴 사용 점수가 아직 없어요)</span>" : "많이 쓰는 앱·볼트에서 자주 하는 일 순이에요.") + " 줄마다 「왜」가 붙어요.";
  var allHid = !fb && P.areas.every(function(g){ return RC.hideApps[g] });
  var empty = allHid ? "「이 앱 안 써」로 숨겼어요 — 「이 앱 다시 보기」로 되살려요." : rcFav ? "이 앱엔 ★ 한 게 없어요. 줄 옆 ★을 눌러 모아요." : "보여 줄 게 없어요 — 다 외웠거나 뺐어요. 아래 「새로 추천」으로 더 받아요.";
  h += card((fb ? "맥 공통" : esc(A[1])) + (rcFav ? " · ★" : " · 추천"),
    P.shown.length ? "<div class=\"list\">" + P.shown.map(rcRow).join("") + "</div>" : "<p class=\"empty\">" + empty + "</p>",
    { n: P.shown.length + (P.more ? " · 더 " + P.more : ""), lead: lead });
  h += rcCourse();
  if(!rcFav){
    var SG = rcSugRows(rcApp), S = RC.sug[rcApp];
    h += card("새로 추천", (SG.items.length ? "<div class=\"list\">" + SG.html + "</div>" : "") +
      "<div class=\"row2\" style=\"margin-top:8px\"><button type=\"button\" class=\"btn" + (SG.items.length ? " ghost" : " primary") + " sm\" id=\"rc-ask\"" + (rcBusy ? " disabled" : "") + ">" + (rcBusy ? "찾는 중…" : SG.items.length ? "다시 받기" : "새로 추천 받기") + "</button></div>" +
      "<p class=\"status" + (/^⚠/.test(rcMsg) ? " err" : "") + "\"" + (rcMsg ? "" : " hidden") + ">" + esc(rcMsg.replace(/^⚠ ?/, "")) + "</p>",
      { n: SG.items.length || "", lead: "목록에 없지만 쓸 만한 것 3~5개를 Brainy가 골라요. 「넣기」하면 목록에 바로 보이고, 맥이 볼트 위키·단축키 데이터에도 넣어요." + (S && S.at ? " <span class=\"muted\">(" + esc(S.at.slice(5, 10).replace("-", "/")) + " 받음)</span>" : "") });
    if(P.hidden.length) h += "<details class=\"card\"><summary>걸러진 것 <span class=\"muted mono\">" + P.hidden.length + "</span></summary><p class=\"lead\" style=\"margin-top:6px\">안 쓰는 앱·너무 기본적인 것이에요. 「되살리기」하면 추천에 다시 나와요.</p><div class=\"list\">" +
      P.hidden.map(function(r){
        return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><b>" + r.s.t + "</b></div><div class=\"it-d\">" + esc(r.hide) + "</div><div class=\"it-k\">" + combo(r.s.k) + "</div></div>" +
          "<div class=\"mk3\"><button type=\"button\" class=\"btn ghost sm\" data-rckeep=\"" + esc(r.s.id) + "\">되살리기</button></div></div>";
      }).join("") + "</div></details>";
  }
  return h + legend();
}

/* 새로 추천 — 지금 앱·사용 점수·이미 있는 목록을 주고 3~5개를 받는다 (없어요 → 채우기와 같은 길, SAMPLE) */
function rcAsk(){
  if(rcBusy) return;
  var A = rcAppOf(rcApp), areas = rcAreas(rcApp);
  var have = ITEMS.filter(function(s){ return areas.indexOf(areaOf(s)) > -1 }).map(function(s){ return String(s.t).replace(/<[^>]*>/g, "") + " " + s.k.map(function(c){ return c.join("") }).join("/") }).slice(0, 80);
  var no = Object.keys(RC.sugNo).filter(function(k){ return k.indexOf(rcApp + "|") === 0 }).map(function(k){ return k.slice(rcApp.length + 1) });
  var u = areas.map(function(g){ var x = rcUse(g); return x == null ? "" : g + " " + x.toFixed(2) }).filter(Boolean).join(", ");
  var prompt = "너는 macOS 키보드 단축키 코치다. 동욱이 「" + A[1] + "」에서 일할 때 쓰면 좋을, 아래 목록에 없는 맥 단축키 3~5개를 JSON으로만 추천한다.\n\n" +
    "규칙:\n- macOS 조합만. 기호는 ⌘ ⌥ ⌃ ⇧ fn, 글자는 대문자 한 글자. 실제로 있는 기본 단축키만 — 지어내지 않는다. 확실하지 않으면 confidence \"low\".\n" +
    "- 복사·붙여넣기·저장처럼 너무 기본적인 것은 빼고, 하루에 여러 번 시간을 아껴 주는 것.\n- title·desc·why 는 한국어 한 줄. why 는 왜 동욱에게 필요한지.\n\n" +
    "사용 점수(0~1, 맥이 볼트에서 매김): " + (u || "아직 없음") + "\n" +
    "이미 있는 것: " + (have.join(" | ") || "없음") + "\n" + (no.length ? "필요없다고 한 것(다시 넣지 않기): " + no.join(" | ") + "\n" : "") +
    "\n형식 — 이 JSON 값 하나만:\n{\"items\":[{\"keys\":[[\"⌘\",\"K\"]],\"title\":\"…\",\"desc\":\"…\",\"why\":\"…\",\"confidence\":\"high\"}]}";
  rcBusy = true; rcMsg = "Brainy가 고르는 중… (보통 10~20초)"; render();
  capReady.then(function(){
    if(!SAMPLE){ rcBusy = false; rcMsg = "⚠ 이 화면에서는 Brainy에게 물을 수 없어요."; render(); return }
    SAMPLE.json(prompt).then(function(v){
      var items = (v && Array.isArray(v.items) ? v.items : []).filter(function(it){ return it && it.title && Array.isArray(it.keys) && it.keys.length && !RC.sugNo[rcApp + "|" + it.title] }).slice(0, 5)
        .map(function(it){ return { keys: it.keys.map(function(c){ return Array.isArray(c) ? c.map(String) : [String(c)] }), title: String(it.title).slice(0, 60), desc: String(it.desc || "").slice(0, 90), why: String(it.why || "").slice(0, 90), confidence: it.confidence === "low" ? "low" : "high" } });
      RC.sug[rcApp] = { at: new Date().toISOString(), items: items }; rcSave();
      rcBusy = false; rcMsg = items.length ? "" : "⚠ 쓸 만한 게 안 나왔어요. 잠시 뒤에 다시 받아 봐요."; render();
    }, function(e){
      rcBusy = false; rcMsg = "⚠ 못 받아 왔어요 (" + ((e && e.code) || "오류") + "). 잠시 뒤에 다시."; render();
    });
  });
}
// 넣기 — additions 에 넣어 목록에 바로 보이고, vault: "요청" 을 맥 동기화가 집어 위키·단축키 데이터에 넣는다
function rcSugIn(i){
  var SG = rcSugRows(rcApp), it = SG.items[i]; if(!it) return;
  var areas = rcAreas(rcApp), ar = (areas[0] || rcAppOf(rcApp)[1]).slice(0, 20);
  var id = "reco-" + slug(ar) + "-" + Date.now().toString(36).slice(-5);
  var body = { area: ar, q: "새로 추천", items: [{ keys: it.keys, title: it.title, desc: it.desc, confidence: it.confidence }], why: it.why, from: "reco", app: rcApp, vault: "요청", createdAt: new Date().toISOString(), verified: false };
  RC.sugIn[rcApp + "|" + it.title] = id; rcSave();
  if(DB) DB.collection("additions").doc(id).set(body).catch(function(){});
  else { ADDED = ADDED.concat(docToItems(id, body)); reindex() }
  rcMsg = "「" + it.title + "」 넣었어요 — 맥이 켜지면 볼트에도 들어가요.";
  render();
}

/* 모퉁이 창 — 맥이 부른다. 앱이 바뀌면 그 앱으로, 누른 횟수를 받아 더한다 */
window.SC_CORNER = function(app, counts, on, filling){
  app = RC_ALIAS[app] || app;
  if(rcKnown(app)) rcApp = app;
  rcFill = filling === true ? "1" : (filling || "");
  rcAx = on !== false;
  rcSeenNow = {}; rcFav = false; rcMsg = "";
  if(on === false && RC.keysOn){ RC.keysOn = ""; rcSave() }   // 맥이 키를 못 세면(손쉬운 사용 꺼짐) 「안 누름」으로 뒤로 미루지 않는다
  if(counts || on) rcAddUsed(counts, on);
  current = "reco"; render(); window.scrollTo(0, 0);
  return "ok";
};
if(CORNER){ document.documentElement.classList.add("corner"); current = "reco" }

document.addEventListener("click", function(e){
  var mo = e.target.closest("[data-more]");
  if(mo){ var it = mo.closest(".it"), on = it.classList.toggle("open"); mo.textContent = on ? "접기" : "더보기"; return }
  var b = e.target.closest("[data-rcapp],[data-rcfav],[data-rchide],[data-rckeep],[data-rcsug],#rc-ask");
  if(!b) return;
  if(b.id === "rc-ask"){ rcAsk(); return }
  if(b.hasAttribute("data-rcapp")){ rcApp = b.getAttribute("data-rcapp"); save("sc.rcapp", rcApp); rcMsg = ""; render(); return }
  if(b.hasAttribute("data-rcfav")){ rcFav = b.getAttribute("data-rcfav") === "1"; render(); return }
  if(b.hasAttribute("data-rchide")){
    var on = b.getAttribute("data-rchide") === "1";
    rcAreas(rcApp).forEach(function(g){ if(on) RC.hideApps[g] = 1; else delete RC.hideApps[g] });
    rcSave(); render(); return;
  }
  if(b.hasAttribute("data-rckeep")){ var id = b.getAttribute("data-rckeep"), s = BY_ID[id]; if(s && RC.hideApps[areaOf(s)]) delete RC.hideApps[areaOf(s)]; RC.keep[id] = 1; rcSave(); render(); return }
  if(b.hasAttribute("data-rcsug")){
    var i = +b.getAttribute("data-i");
    if(b.getAttribute("data-rcsug") === "in") rcSugIn(i);
    else { var it = rcSugRows(rcApp).items[i]; if(it){ RC.sugNo[rcApp + "|" + it.title] = 1; rcSave() } render() }
  }
});
