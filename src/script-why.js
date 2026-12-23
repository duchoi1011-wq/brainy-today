/* 🔎 이 대본이 나온 길 — 대본.json 항목의 why 칸을 접어서 보여 주는 부품 (2026-12-23 동욱 「키워드와 콘텐츠 그리고 대본까지 어떤 논리로 … 펼치기 접기」).
   콘텐츠 기획 앱 대본 카드(content-plan.js viewScript)와 콘텐츠 관제 「📝 대본」 줄(cw.html scrRow)이 이 한 파일을 같이 쓴다 — 두 앱이 같은 모양으로 보인다.
   모양 · 검사의 정본은 볼트 .claude/scripts/script_why.py (v 1). 여기는 보여 주기만 — 글은 전부 이스케이프, 링크는 http(s)만 새 창(rel noopener).
   기본은 접힘. 펼친 상태는 다시 그려도 그대로(이 파일의 OPEN — details[data-why] 의 toggle 을 따로 듣는다).
   2026-12-23 더함 — 키워드에서 대본까지 한 줄 흐름(why.flow)과 두 레퍼런스를 합친 적용(why.pages) (동욱 「내 촬영방식 레퍼런스페이지 + 주제에 맞는 레퍼런스페이지를 합쳐서 고려해서 대본과 연출을 만드는거야」):
     flow {axis, seeds[], keyword, reason, comments[{url, text, signal}], material, concept} — 축단어 → 씨앗 후보 → 고른 키워드 → 그 키워드 영상의 실제 댓글 → 소재 → 콘셉트
     pages {base[] 내 촬영방식(콘셉트마다 같은 것) · topic[] 이 주제 자료 — {title, url, source, writing, direction, shoot}, mix[{scene, writing, direction, shoot}] 합친 장면}
   둘 다 없으면 예전 그대로. 기획 앱 참고 페이지(content-refmix.js)도 pagesOf · pageRow 를 같이 쓴다. */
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
  /* ── 키워드에서 대본까지 · 두 레퍼런스 (flow · pages) ── 값은 모두 글자 — 아니면 빈 글로 */
  function str(v){ return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "" }
  function strs(a){ return Array.isArray(a) ? a.map(str).filter(Boolean) : [] }
  function page(p){ return { title: str(p.title), url: safe(p.url), source: str(p.source), writing: str(p.writing), direction: str(p.direction), shoot: str(p.shoot) } }
  function pagesOf(w){
    var p = w && typeof w === "object" && w.pages && typeof w.pages === "object" ? w.pages : {};
    var ok = function(x){ return x.title || x.url };
    return { base: list(p.base).map(page).filter(ok), topic: list(p.topic).map(page).filter(ok),
      mix: list(p.mix).map(function(m){ return { scene: str(m.scene), writing: str(m.writing), direction: str(m.direction), shoot: str(m.shoot) } }).filter(function(m){ return m.scene || m.writing || m.direction || m.shoot }) };
  }
  function flowOf(w){
    var f = w && typeof w === "object" && w.flow && typeof w.flow === "object" ? w.flow : null; if(!f) return null;
    var o = { axis: str(f.axis), seeds: strs(f.seeds), keyword: str(f.keyword), reason: str(f.reason), material: str(f.material), concept: str(f.concept),
      comments: list(f.comments).map(function(c){ return { url: safe(c.url), text: str(c.text), signal: str(c.signal) } }).filter(function(c){ return c.text }) };
    return (o.axis || o.seeds.length || o.keyword || o.comments.length || o.material || o.concept) ? o : null;
  }
  function uses(x){   /* 대본 · 연출 · 촬영 — 있는 것만 */
    var r = [["대본", x.writing], ["연출", x.direction], ["촬영", x.shoot]].filter(function(a){ return a[1] });
    return r.length ? "<dl class=\"swuse\">" + r.map(function(a){ return "<dt>" + a[0] + "</dt><dd>" + e(a[1]) + "</dd>" }).join("") + "</dl>" : "";
  }
  function pageRow(p, extra){ return "<li>" + link(p.title || p.url, p.url) + (p.source ? " <span class=\"sws\">· " + e(p.source) + "</span>" : "") + (extra || "") + uses(p) + "</li>" }
  function sub(k, label, n, body){   /* 안쪽 접기 — 펼친 상태도 다시 그려도 그대로 (OPEN 같이 씀) */
    return body ? "<details class=\"swin\" data-why=\"" + e(k) + "\"" + (OPEN[k] ? " open" : "") + "><summary>" + label + (n != null ? " <span class=\"sws\">" + n + "</span>" : "") + "</summary>" + body + "</details>" : "";
  }
  function flowHtml(f, k){
    if(!f) return "";
    var seeds = f.seeds.map(function(x){ return "<span class=\"swseed" + (x === f.keyword ? " on" : "") + "\">" + e(x) + "</span>" }).join(" ");
    var cm = f.comments.length ? "<ul class=\"swl swcm\">" + f.comments.map(function(c){
      return "<li>" + (c.signal ? "<span class=\"swu\">" + e(c.signal) + "</span> " : "") + "“" + e(c.text) + "”" + (c.url ? " " + link("원문", c.url) : "") + "</li>" }).join("") + "</ul>" : "";
    var st = [
      ["축단어", f.axis ? "<b>" + e(f.axis) + "</b>" : ""],
      ["씨앗 후보", seeds],
      ["고른 키워드", f.keyword ? "<b>" + e(f.keyword) + "</b>" + (f.reason ? "<br><span class=\"sws\">" + e(f.reason) + "</span>" : "") : ""],
      ["영상 · 실제 댓글", cm ? sub(k + "#cm", "반응 근거 댓글", f.comments.length + "개", cm) : ""],
      ["소재", f.material ? e(f.material) : ""],
      ["촬영 콘셉트", f.concept ? "🧭 " + e(f.concept) : ""]
    ].filter(function(a){ return a[1] });
    return st.length ? "<ol class=\"swflow\">" + st.map(function(a){ return "<li><span class=\"swst\">" + a[0] + "</span><div>" + a[1] + "</div></li>" }).join("") + "</ol>" : "";
  }
  function pagesHtml(pg, k){
    if(!pg.base.length && !pg.topic.length && !pg.mix.length) return "";
    var mix = pg.mix.length ? "<ul class=\"swl swmix\">" + pg.mix.map(function(m){ return "<li>" + (m.scene ? "<b>" + e(m.scene) + "</b>" : "") + uses(m) + "</li>" }).join("") + "</ul>"
      : "<p class=\"sws\">합친 장면 기록 없음 — 아래 두 레퍼런스만 있어요.</p>";
    return "<p class=\"sws\">내 촬영방식 " + pg.base.length + " + 이 주제 " + pg.topic.length + " → 합친 장면 " + pg.mix.length + "</p>" + mix +
      sub(k + "#base", "🎬 내 촬영방식 레퍼런스", pg.base.length, pg.base.length ? "<ul class=\"swl\">" + pg.base.map(function(p){ return pageRow(p) }).join("") + "</ul>" : "") +
      sub(k + "#topic", "📌 이 주제 레퍼런스", pg.topic.length, pg.topic.length ? "<ul class=\"swl\">" + pg.topic.map(function(p){ return pageRow(p) }).join("") + "</ul>" : "");
  }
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
      ".swflow{margin:0;padding:0;list-style:none;counter-reset:swf}.swflow>li{counter-increment:swf;display:grid;grid-template-columns:auto 1fr;gap:2px 8px;padding:5px 0;border-bottom:1px dashed var(--line,#e3e3e3)}.swflow>li:last-child{border-bottom:0}" +
      ".swst{font-size:.82em;opacity:.75;white-space:nowrap;padding-top:1px}.swst:before{content:counter(swf) '. '}.swflow>li>div{min-width:0}" +
      ".swseed{display:inline-block;margin:1px 0;padding:0 6px;border-radius:6px;background:var(--surface-2,rgba(127,127,127,.1));font-size:.9em}.swseed.on{font-weight:700;outline:1px solid currentColor}" +
      ".swin{margin:6px 0 2px}.swin>summary{min-height:44px;display:flex;align-items:center;gap:6px;cursor:pointer;list-style:none;font-weight:600}.swin>summary::-webkit-details-marker{display:none}.swin>summary::after{content:none}" +
      ".swin>summary:before{content:'▸';flex:none;transition:transform .15s}.swin[open]>summary:before{transform:rotate(90deg)}" +
      ".swuse{display:grid;grid-template-columns:auto 1fr;gap:1px 8px;margin:3px 0 0}.swuse dt{font-size:.82em;opacity:.7;white-space:nowrap}.swuse dd{margin:0;min-width:0}" +
      ".swmix>li{margin:6px 0}" +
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
    var fl = flowOf(w), pg = pagesOf(w), hasPg = pg.base.length || pg.topic.length || pg.mix.length, v1 = !!w && typeof w === "object" && w.v === 1;
    if(!v1 && !fl && !hasPg) return "<details class=\"swhy\" data-why=\"" + e(k) + "\"" + op + ">" + head + "아직 기록 없음</span></summary><div class=\"swb\"><p class=\"sws\">이 대본에는 키워드 · 참고 콘텐츠 · 고른 이유 기록이 아직 없어요. 새로 만드는 대본은 만들 때 같이 적혀요.</p></div></details>";
    var mode = w.mode === "live" ? "만들 때 적은 기록" : "나중에 자료와 대조해 채운 기록";
    var noFlow = function(a){ return fl ? list(a).filter(function(x){ return x.fx !== "flow" }) : a };   /* 서버가 flow 를 keyword · pick 에도 한 줄씩(fx:"flow") 넣어 둔다 — 🧭 흐름을 그리면 그 줄은 빼서 두 번 안 보이게 */
    var auto = [fl && fl.keyword ? "키워드 「" + fl.keyword + "」" : "", fl && fl.comments.length ? "실제 댓글 " + fl.comments.length + "개" : "", hasPg ? "내 촬영방식 " + pg.base.length + " + 주제 " + pg.topic.length + " → 장면 " + pg.mix.length : ""].filter(Boolean).join(" · ");
    var b = "<div class=\"swb\">" +
      (v1 ? "<p class=\"swmode\">" + mode + (day(w.at) ? " · " + day(w.at) : "") + (w.by ? " · " + e(w.by) : "") + "</p>" : "") +
      sec("🧭", "키워드에서 대본까지", flowHtml(fl, k)) +
      sec("🎬", "두 레퍼런스를 합친 대본 · 연출", pagesHtml(pg, k)) +
      (v1 ? "<div class=\"swleg\" aria-label=\"말 앞 표시\">" + chip("made") + chip("prior") + chip("later") + chip("none") + "</div>" : "") +
      sec("①", "브랜드 · 촬영 콘셉트 · 보는 사람", facts(w.brand)) +
      sec("②", "키워드와 고른 이유", facts(noFlow(w.keyword))) +
      sec("③", "찾아본 실제 콘텐츠 · 반응", refs(w.refs)) +
      sec("", "무엇을 왜 골랐나", facts(noFlow(w.pick))) +
      (v1 ? sec("④", "참고에서 가져온 것 → 우리 대본 어디", borrow(w.borrow)) : "") +
      sec("⑤", "다른 아이디어", facts(w.ideas)) +
      sec("", "아직 확인 안 된 것", facts(w.open)) +
      sec("", "대본이 바뀐 뒤 남긴 말", facts(list(w.log).map(function(x){ return { t: (day(x.at) ? day(x.at) + " " : "") + (x.t || ""), k: x.k || "made" } }))) +
      "</div>";
    return "<details class=\"swhy\" data-why=\"" + e(k) + "\"" + op + ">" + head + e(w.sum || auto) + "</span></summary>" + b + "</details>";
  }
  document.addEventListener("toggle", function(ev){
    var d = ev.target; if(!d || !d.matches || !d.matches("details[data-why]")) return;
    if(d.open) OPEN[d.getAttribute("data-why")] = 1; else delete OPEN[d.getAttribute("data-why")];
  }, true);
  window.SCRIPT_WHY = { html: html, safe: safe, esc: e, link: link, pagesOf: pagesOf, flowOf: flowOf, pageRow: pageRow, uses: uses, css: css, open: function(k){ return !!OPEN[k] } };
})();
