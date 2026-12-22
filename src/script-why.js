/* 🔎 이 대본이 나온 길 — 대본.json 항목의 why 칸을 접어서 보여 주는 부품 (2026-12-23 동욱 「키워드와 콘텐츠 그리고 대본까지 어떤 논리로 … 펼치기 접기」).
   콘텐츠 기획 앱 대본 카드(content-plan.js viewScript)와 콘텐츠 관제 「📝 대본」 줄(cw.html scrRow)이 이 한 파일을 같이 쓴다 — 두 앱이 같은 모양으로 보인다.
   모양 · 검사의 정본은 볼트 .claude/scripts/script_why.py (v 1). 여기는 보여 주기만 — 글은 전부 이스케이프, 링크는 http(s)만 새 창(rel noopener).
   기본은 접힘. 펼친 상태는 다시 그려도 그대로(이 파일의 OPEN — details[data-why] 의 toggle 을 따로 듣는다). */
(function(){
  var KIND = { made: ["만들 때 본 것", "m"], prior: ["앞 단계 조사", "p"], later: ["나중에 찾음·해석", "l"], none: ["자료 없음", "n"] };
  var USE = { pick: "고름", alt: "대안", skip: "안 씀" };
  var OPEN = {};
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c] }) }
  function safe(u){ u = String(u || "").trim(); return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : "" }
  function link(t, u){ u = safe(u); return u ? "<a href=\"" + e(u) + "\" target=\"_blank\" rel=\"noopener noreferrer\">" + e(t) + " ↗</a>" : e(t) }
  function chip(k){ var x = KIND[k] || KIND.none; return "<span class=\"swk swk-" + x[1] + "\">" + x[0] + "</span>" }
  function list(a){ return Array.isArray(a) ? a.filter(function(x){ return x && typeof x === "object" }) : [] }
  function day(s){ var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[2]) + "/" + (+m[3]) : "" }
  function facts(a){
    a = list(a); if(!a.length) return "";
    return "<ul class=\"swl\">" + a.map(function(x){
      return "<li>" + chip(x.k) + " " + link(x.t, x.url) + (x.src ? " <span class=\"sws\">· " + e(x.src) + "</span>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function refs(a){
    a = list(a); if(!a.length) return "";
    return "<ul class=\"swl\">" + a.map(function(x){
      var u = USE[x.use] || "", meta = [x.ch, x.n].filter(Boolean).map(e).join(" · ");
      return "<li>" + chip(x.k) + (u ? " <span class=\"swu swu-" + e(x.use) + "\">" + u + "</span>" : "") + " " + link(x.title, x.url) +
        (meta ? "<br><span class=\"sws\">" + meta + "</span>" : "") +
        (x.why ? "<br>" + e(x.why) : "") +
        (x.src ? " <span class=\"sws\">· " + e(x.src) + "</span>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function borrow(a){
    a = list(a); if(!a.length) return "<p class=\"sws\">기록 없음</p>";
    return "<ul class=\"swl\">" + a.map(function(x){
      return "<li>" + chip(x.k) + " <b>" + e(x.from || "") + "</b> — " + e(x.what) + " <span class=\"swto\">→ " + e(x.to) + "</span></li>";
    }).join("") + "</ul>";
  }
  function sec(n, t, body){ return body ? "<div class=\"swsec\"><h5>" + n + " " + t + "</h5>" + body + "</div>" : "" }
  function css(){
    if(document.getElementById("swhy-css")) return;
    var s = document.createElement("style"); s.id = "swhy-css";
    s.textContent = ".swhy{margin:8px 0;border:1px solid var(--line,#e3e3e3);border-radius:10px;background:var(--card2,rgba(127,127,127,.05))}" +
      ".swhy>summary{min-height:44px;display:flex;align-items:center;gap:6px;padding:8px 12px;cursor:pointer;list-style:none;line-height:1.35}" +
      ".swhy>summary{color:inherit;font-size:14px;font-weight:400}.swhy>summary::-webkit-details-marker{display:none}.swhy>summary::after{content:none}" +   /* 앱 공통 ▾ 표시와 겹치지 않게 — 두 앱 같은 모양 */
      ".swhy>summary:before{content:'▸';flex:none;transition:transform .15s}.swhy[open]>summary:before{transform:rotate(90deg)}" +
      ".swhy>summary b{flex:none;font-weight:600}.swhy>summary .swsum{min-width:0;opacity:.8;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}" +
      ".swhy[open]>summary .swsum{display:none}" +
      ".swb{padding:0 12px 10px;font-size:.92em;line-height:1.55;overflow-wrap:anywhere}" +
      ".swb .swone{margin:0 0 6px;font-weight:600}.swb .swmode{margin:0 0 8px;opacity:.75}" +
      ".swleg{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px}" +
      ".swsec h5{margin:10px 0 4px;font-size:1em}.swl{margin:0;padding-left:18px}.swl li{margin:3px 0}" +
      ".swk,.swu{display:inline-block;font-size:.78em;padding:0 6px;border-radius:6px;border:1px solid currentColor;white-space:nowrap;vertical-align:1px}" +
      ".swk-m{color:#1f7a4d}.swk-p{color:#2a62b8}.swk-l{color:#b35c00}.swk-n{color:#777}" +
      ".swu{border-style:dashed}.swu-pick{font-weight:700}" +
      ".sws{opacity:.7;font-size:.92em}.swto{color:var(--accent,#2a62b8)}" +
      "@media (max-width:760px),(pointer:coarse){.swl a{display:inline-flex;align-items:center;min-height:44px}}" +
      "@media (prefers-color-scheme:dark){.swk-m{color:#6fd3a0}.swk-p{color:#8ab4ff}.swk-l{color:#ffb366}.swk-n{color:#aaa}}";
    document.head.appendChild(s);
  }
  /* key = 다시 그려도 같은 값(브랜드|대본 열쇠). state: undefined(자료 있음) · "load"(불러오는 중) · "err"(못 불러옴) */
  function html(w, key, state){
    css();
    var k = "swhy:" + key, op = OPEN[k] ? " open" : "", head = "<summary><b>🔎 이 대본이 나온 길</b><span class=\"swsum\">";
    if(state === "load") return "<details class=\"swhy\" data-why=\"" + e(k) + "\"" + op + ">" + head + "불러오는 중…</span></summary><div class=\"swb\"><p class=\"sws\">기획 앱 대본 자료를 불러오고 있어요.</p></div></details>";
    if(state === "err") return "<details class=\"swhy\" data-why=\"" + e(k) + "\"" + op + ">" + head + "못 불러왔어요</span></summary><div class=\"swb\"><p class=\"sws\">기획 앱 대본 자료를 못 읽었어요. 연결을 확인하거나 「대본 읽기」로 기획 앱에서 보세요.</p></div></details>";
    if(!w || typeof w !== "object" || w.v !== 1) return "<details class=\"swhy\" data-why=\"" + e(k) + "\"" + op + ">" + head + "아직 기록 없음</span></summary><div class=\"swb\"><p class=\"sws\">이 대본에는 키워드 · 참고 콘텐츠 · 고른 이유 기록이 아직 없어요. 새로 만드는 대본은 만들 때 같이 적혀요.</p></div></details>";
    var mode = w.mode === "live" ? "만들 때 적은 기록" : "나중에 자료와 대조해 채운 기록";
    var b = "<div class=\"swb\">" +
      "<p class=\"swmode\">" + mode + (day(w.at) ? " · " + day(w.at) : "") + (w.by ? " · " + e(w.by) : "") + "</p>" +
      "<div class=\"swleg\" aria-label=\"말 앞 표시\">" + chip("made") + chip("prior") + chip("later") + chip("none") + "</div>" +
      sec("①", "브랜드 · 촬영 콘셉트 · 보는 사람", facts(w.brand)) +
      sec("②", "키워드와 고른 이유", facts(w.keyword)) +
      sec("③", "찾아본 실제 콘텐츠 · 반응", refs(w.refs)) +
      sec("", "무엇을 왜 골랐나", facts(w.pick)) +
      sec("④", "참고에서 가져온 것 → 우리 대본 어디", borrow(w.borrow)) +
      sec("⑤", "다른 아이디어", facts(w.ideas)) +
      sec("", "아직 확인 안 된 것", facts(w.open)) +
      sec("", "대본이 바뀐 뒤 남긴 말", facts(list(w.log).map(function(x){ return { t: (day(x.at) ? day(x.at) + " " : "") + (x.t || ""), k: x.k || "made" } }))) +
      "</div>";
    return "<details class=\"swhy\" data-why=\"" + e(k) + "\"" + op + ">" + head + e(w.sum || "") + "</span></summary>" + b + "</details>";
  }
  document.addEventListener("toggle", function(ev){
    var d = ev.target; if(!d || !d.matches || !d.matches("details[data-why]")) return;
    if(d.open) OPEN[d.getAttribute("data-why")] = 1; else delete OPEN[d.getAttribute("data-why")];
  }, true);
  window.SCRIPT_WHY = { html: html, safe: safe };
})();
