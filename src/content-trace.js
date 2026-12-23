/* 🧭 조사 과정 기록 — 브랜드 스위치 (2026-12-24 동욱 「브랜드 스위치가 있어서 기록 남기게도 하고 안 남기게도 하는 방식」).
   스위치 정본 ct.set/<브랜드>.trace (true 켬 · false · 없음 꺼짐) — 저장은 setBrandFlag(서버 값 위에 이 칸 하나만).
   켜진 브랜드는 맥이 자동 대본(월요일 초안 · 🚀 자동 진행)을 넣을 때 그 편 why.flow · refs 를 단계별로 나눠 볼트 `조사 기록.json`
   → ct.data/<브랜드>.trace 에 한 줄 남긴다(볼트 script_why.py trace_add · 켜기 전 대본은 `script_why.py trace <브랜드>` 소급).
   이 파일은 키워드 · 콘텐츠 · 댓글 · 추천 칸 맨 위에 그 줄을 보이고 「📝 대본 보기」로 대본 카드까지, 대본 카드에서는 거꾸로 네 칸으로 잇는다.
   끄면 그 뒤 새 대본은 맥이 기록하지 않는다(화면만 숨기지 않음) · 지난 기록은 지우지 않고 그대로 보인다.
   검색량은 기록에 실제 숫자(kw.vol.n)가 있을 때만 — 없으면 「검색량 모름」. 기록 모양: { items: [{ key, title, from, concept, made, at, how,
   kw: { axis, seeds, keyword, reason, vol }, content: [{ title, url, ch, n, use, why }], cmts: [{ url, text, signal }], rec: { material, concept } }] } */
var TRACE_STAGE = { kw: "키워드", ref: "콘텐츠", cmt: "댓글", rec: "추천" };
var TRACE_USE = { pick: "고름", alt: "대안", skip: "안 씀" };
function isTrace(id){ return !!(SETS[id] && SETS[id].trace === true) }
function traceItems(){ var t = RAW[cur + ".trace"]; return t && Array.isArray(t.items) ? t.items.filter(function(x){ return x && x.key }) : [] }
function traceOf(key){ return traceItems().filter(function(x){ return x.key === key })[0] || null }
function trLink(t, u){ return /^https?:\/\//.test(String(u || "")) ? "<a href=\"" + esc(u) + "\" target=\"_blank\" rel=\"noopener\">" + txt(t || u) + "</a>" : txt(t || "") }
function trLine(k, v){ return v ? "<div class=\"trc-l\"><span class=\"trc-k\">" + esc(k) + "</span><span>" + v + "</span></div>" : "" }
function trVol(v){ return v && typeof v.n === "number" ? "검색량 " + fmt(v.n) + (v.at ? " · " + esc(v.at) : "") : "검색량 모름" }

/* 브랜드 칸 맨 위 스위치 — 지금 값은 단추와 한 줄로, 자세한 설명은 접어 둔다 (앱 규칙 「만들 때」 7) */
function traceSwitchHtml(){
  if(!SETS_LIVE || !B()) return "";
  var on = isTrace(cur), n = traceItems().length, busy = USE_BUSY[cur];
  return "<section class=\"card trc-sw\" id=\"trace-sw\"><div class=\"card-h\"><h3>🧭 조사 과정 기록</h3>" +
    "<button class=\"btn sm" + (on ? " primary" : "") + "\" role=\"switch\" aria-checked=\"" + on + "\" data-act=\"tracesw\" data-v=\"" + (on ? "0" : "1") + "\"" + (busy ? " disabled" : "") +
      " aria-label=\"조사 과정 기록 " + (on ? "끄기" : "켜기") + "\">" + (busy ? "저장 중…" : on ? "켜짐" : "꺼짐") + "</button></div>" +
    "<p class=\"it-d\">" + (on ? "자동 대본(월요일 초안 · 🚀 자동 진행)을 만들 때 키워드 · 콘텐츠 · 댓글 · 추천 조사를 그 칸에 남기고 대본으로 이어요"
      : "자동 대본의 조사 과정을 칸마다 따로 남기지 않아요 — 대본 카드의 「이 대본이 나온 길」은 그대로예요") + " · 지금 기록 " + n + "편</p>" +
    "<details class=\"wbox trc-more\" data-wbox=\"_trsw\"" + ((ui.wOpen || {})._trsw ? " open" : "") + "><summary><b>켜고 끄면 무엇이 바뀌나</b></summary><div class=\"wbody\"><p class=\"it-d\">" +
      "<b>켜면</b> 맥이 자동 대본을 넣을 때마다 그 편이 거친 축 → 씨앗 후보 → 고른 키워드, 찾아본 영상, 실제 댓글 반응, 반응 소재 → 촬영 콘셉트를 기록해요. 키워드 · 콘텐츠 · 💬 댓글 · 추천 칸 맨 위에서 보고 「📝 대본 보기」로 그 대본까지 갈 수 있어요. " +
      "<b>끄면</b> 그 뒤 새로 만드는 대본부터 맥이 기록을 남기지 않아요 — 화면만 숨기는 게 아니에요. 이미 남은 기록은 지우지 않고 칸마다 그대로 보여요. " +
      "검색량은 키워드 조사 파일에 실제 숫자가 있을 때만 보이고, 없으면 「검색량 모름」이라고 써요.</p></div></details></section>";
}
function setTrace(on){
  setBrandFlag(cur, "trace", !!on, function(v, name){ return name + (v ? " 조사 과정 기록 켬 — 다음 자동 대본부터 키워드 · 콘텐츠 · 댓글 · 추천 칸에 남아요" : " 조사 과정 기록 끔 — 이후 새 대본은 기록하지 않아요. 지난 기록은 그대로예요") });
}

/* 키워드 · 콘텐츠 · 댓글 · 추천 칸 맨 위 — 대본마다 접은 한 줄(요약) + 펼치면 그 단계 근거 + 「📝 대본 보기」.
   꺼져 있고 기록도 없는 브랜드는 아무것도 안 그린다(예전 화면 그대로) */
function traceHtml(stage){
  if(!B() || !TRACE_STAGE[stage]) return "";
  var L = traceItems(), on = isTrace(cur);
  if(!L.length && !on) return "";
  var head = "<div class=\"card-h\"><h3>🧭 자동 대본 조사 기록 · " + TRACE_STAGE[stage] + "</h3><span class=\"n\">" + L.length + "편 · " + (on ? "기록 켬" : "기록 꺼짐") + "</span></div>";
  if(!L.length) return "<section class=\"card trc\">" + head + "<p class=\"it-d\">아직 기록이 없어요 — 다음 자동 대본(월요일 초안 · 🚀 자동 진행)부터 여기 남아요.</p></section>";
  var sc = part("script"), have = {};
  ((sc && sc.items) || []).forEach(function(x){ if(!isGone("script", scKey(x))) have[scKey(x)] = 1 });
  return "<section class=\"card trc\">" + head +
    "<p class=\"it-d\">" + { kw: "대본마다 어느 축에서 어떤 씨앗 후보를 보고 무슨 키워드를 골랐는지", ref: "대본마다 실제로 찾아본 영상 · 자료와 고른 이유", cmt: "대본마다 근거로 삼은 실제 댓글 반응", rec: "대본마다 반응에서 뽑은 소재와 기획한 촬영 콘셉트" }[stage] +
      (on ? "" : " — 기록이 꺼져 있어 이후 새 대본은 여기 안 남아요. 아래는 지난 기록이에요") + "</p>" +
    "<div class=\"list\">" + L.map(function(x){ return traceRow(x, stage, have[x.key]) }).join("") + "</div></section>";
}
function traceRow(x, stage, hasScript){
  var kw = x.kw || {}, sum = "", body = "";
  if(stage === "kw"){
    sum = "「" + txt(kw.keyword || "키워드 없음") + "」 · " + trVol(kw.vol);
    body = trLine("축", txt(kw.axis)) +
      trLine("씨앗 후보", (kw.seeds || []).map(function(s){ return s === kw.keyword ? "<b>★ " + txt(s) + "</b>" : txt(s) }).join(" · ")) +
      trLine("고른 이유", txt(kw.reason)) + trLine("검색량", trVol(kw.vol) + (kw.vol && kw.vol.src ? " · " + txt(kw.vol.src) : " — 키워드 조사 파일에 이 말의 숫자가 없어요"));
  } else if(stage === "ref"){
    var C = x.content || [];
    sum = "찾아본 콘텐츠 " + C.length + "개 · 고름 " + C.filter(function(c){ return c.use === "pick" }).length;
    body = C.length ? C.map(function(c){ return "<div class=\"trc-i\"><div><span class=\"tag" + (c.use === "pick" ? " i" : "") + "\">" + esc(TRACE_USE[c.use] || "봄") + "</span> " + trLink(c.title, c.url) + (c.ch ? " <span class=\"it-d\">· " + txt(c.ch) + "</span>" : "") + "</div>" +
      (c.n ? "<div class=\"it-d\">" + txt(c.n) + "</div>" : "") + (c.why ? "<div class=\"it-d\">" + txt(c.why) + "</div>" : "") + "</div>" }).join("") : "<p class=\"it-d\">기록된 콘텐츠가 없어요.</p>";
  } else if(stage === "cmt"){
    var M = x.cmts || [];
    sum = "실제 댓글 반응 " + M.length + "개";
    body = M.length ? M.map(function(c){ return "<div class=\"trc-i\"><div>💬 " + txt(c.text) + "</div><div class=\"it-d\">" + txt(c.signal || "") + (c.url ? " · " + trLink("영상 보기", c.url) : "") + "</div></div>" }).join("") : "<p class=\"it-d\">기록된 댓글이 없어요.</p>";
  } else {
    var r = x.rec || {};
    sum = "소재 → 🧭 " + txt(r.concept || x.concept || "콘셉트 없음");
    body = trLine("반응 소재", txt(r.material)) + trLine("촬영 콘셉트", txt(r.concept || x.concept)) + trLine("만든 길", txt(x.from || "모름"));
  }
  return "<div class=\"it trc-r\" data-trk=\"" + esc(x.key) + "\"><div class=\"it-m\">" +
    "<details class=\"wbox trc-d\" data-wbox=\"trc|" + esc(x.key) + "\"" + ((ui.wOpen || {})["trc|" + x.key] ? " open" : "") + "><summary><b>" + txt(x.title || x.key) + "</b><span class=\"wsum\">" + sum + "</span></summary><div class=\"wbody\">" + body + "</div></details>" +
    "<div class=\"trc-f\"><span class=\"it-d\">" + esc(recNo(x.key)) + " · " + (x.how === "소급" ? "켜기 전 대본을 이어 적음" : "만들 때 적음") + (x.at ? " · " + esc(day(x.at)) : "") + "</span>" +
      (hasScript ? "<button class=\"btn sm\" data-act=\"scgo\" data-to=\"script\" data-key=\"" + esc(x.key) + "\">📝 대본 보기</button>" : "<span class=\"it-d\">대본 없음 — 지웠거나 아직 안 올라왔어요</span>") +
    "</div></div></div>";
}

/* 대본 카드 → 그 대본의 조사 기록이 있는 네 칸으로 (기록이 있는 대본만) */
function traceBackHtml(key){
  if(!traceOf(key)) return "";
  return "<div class=\"trc-back\"><span class=\"it-d\">🧭 조사 기록</span>" + Object.keys(TRACE_STAGE).map(function(s){
    return "<button class=\"btn sm\" data-act=\"trgo\" data-to=\"" + s + "\" data-key=\"" + esc(key) + "\">" + TRACE_STAGE[s] + "</button>" }).join("") + "</div>";
}
function traceGo(stage, key){
  if(!TRACE_STAGE[stage] || !traceOf(key)) return;
  ui.wOpen = Object.assign({}, ui.wOpen); ui.wOpen["trc|" + key] = true;
  ui.set = null; tab = stage; save("ct.tab", tab); window.scrollTo(0, 0); render();
  var el = null; document.querySelectorAll("#view [data-trk]").forEach(function(x){ if(!el && x.getAttribute("data-trk") === key) el = x });
  if(!el){ toast("이 칸에서 그 기록을 못 찾았어요 — 아직 안 올라왔을 수 있어요."); return }
  var hd = document.querySelector("header"), hb = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
  window.scrollBy(0, el.getBoundingClientRect().top - hb - 12);
  el.classList.add("scjump"); setTimeout(function(){ el.classList.remove("scjump") }, 2600);
}
