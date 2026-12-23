/* ── 대본 탭 「참고 페이지」 맨 위 — 두 레퍼런스 (2026-12-23 동욱 「촬영컨셉에대한 레퍼런스는 기존에 근간의 레퍼런스로 만들어서 내 촬영방식 레퍼런스페이지
   + 주제 에 맞는 레퍼런스페이지를 합쳐서 고려해서 대본과 연출을 만드는거야」 · 「굳이 대본 뿐만이 아니라 그주제에 참고한 연출과 촬영방식도 찾아서 넣는거야」).
   🎬 내 촬영방식 — 콘셉트마다 한 벌. 브랜드 🧭 컨셉(concepts[].shoot · refs)을 먼저 쓰고, 대본마다 적힌 why.pages.base 는 같은 것을 한 번만(몇 편에서 썼는지만 센다).
   📌 주제별 — 대본마다 why.pages.topic(원본 링크 · 대본 · 연출 · 촬영법)과 두 쪽을 합친 장면 why.pages.mix, 「이 대본 보기」로 그 대본 카드로.
   자료 모양 · 정리는 script-why.js(pagesOf · flowOf · pageRow) 한 곳 — 관제 앱 「🔎 이 대본이 나온 길」과 같은 글. 이 파일은 보여 주기만 (쓰는 것 없음). */
function rmxNorm(s){ return String(s || "").toLowerCase().replace(/\s+/g, " ").trim() }
function rmxKey(p){   /* 같은 페이지 — 주소(유튜브 짧은 주소 · www · 끝 / 무시) 아니면 제목 */
  var u = String(p.url || "").replace(/^https?:\/\/(www\.|m\.)?/i, "").replace(/\/+$/, "");
  var yt = /^youtu\.be\/([\w-]{6,})/.exec(u) || /^youtube\.com\/(?:watch\?v=|shorts\/)([\w-]{6,})/.exec(u);
  return yt ? "yt:" + yt[1] : u ? "u:" + u.toLowerCase() : "t:" + rmxNorm(p.title);
}
function rmxDet(k, label, body){   /* 접기 — 펼친 채로 다시 그려도 그대로 (script-why.js 의 OPEN 을 같이 씀 · 브랜드마다 따로) */
  k = "rmx:" + cur + "|" + k;
  return "<details class=\"rmx-d\" data-why=\"" + esc(k) + "\"" + (SCRIPT_WHY.open(k) ? " open" : "") + "><summary>" + esc(label) + "</summary>" + body + "</details>";
}
function rmxScripts(){   /* 지우지 않은 대본 + 그 대본의 콘셉트 이름 · 두 레퍼런스 */
  var sc = part("script");
  return ((sc && sc.items) || []).filter(function(x){ return x && !isGone("script", scKey(x)) }).map(function(x){
    var fl = SCRIPT_WHY.flowOf(x.why), pg = SCRIPT_WHY.pagesOf(x.why);
    return { x: x, key: scKey(x), concept: String(x.concept || (fl && fl.concept) || "").trim(), flow: fl, pg: pg };
  });
}
/* 대본의 콘셉트 → 브랜드 콘셉트 (이름이 같거나 한쪽이 다른 쪽으로 시작) · 못 찾으면 그 이름으로 따로 묶음 */
function rmxGroups(b, rows){
  var all = conceptsOf(b), gs = all.map(function(c, i){ return { name: conceptName(c, i), c: c, on: c.on !== false && conceptHas(c), rows: [] } });
  rows.forEach(function(r){
    if(!r.concept && !r.pg.base.length) return;
    var n = rmxNorm(r.concept), g = n && gs.filter(function(g0){ return g0.c && rmxNorm(g0.name) === n })[0] || n && gs.filter(function(g0){ var m = rmxNorm(g0.name); return g0.c && m && (n.indexOf(m) === 0 || m.indexOf(n) === 0) })[0];
    if(!g){ var lab = r.concept || "콘셉트 없이 쓴 대본"; g = gs.filter(function(g0){ return !g0.c && g0.name === lab })[0]; if(!g){ g = { name: lab, c: null, on: true, rows: [] }; gs.push(g) } }
    g.rows.push(r);
  });
  return gs;
}
/* 한 콘셉트의 촬영방식 레퍼런스 — 브랜드 콘셉트 refs 먼저, 대본 base 는 같은 것 한 번(편 수 · 쓴 법 합침) */
function rmxBase(g){
  var out = [], byKey = {}, byName = {};
  ((g.c && g.c.refs) || []).forEach(function(r){
    var o = { title: String(r.name || "").trim(), url: SCRIPT_WHY.safe(r.url), what: String(r.what || "").trim(), mine: true, n: 0, uses: [] };
    if(!o.title) return; out.push(o); byName[rmxNorm(o.title)] = o; byKey[rmxKey(o)] = o;
  });
  g.rows.forEach(function(r){
    var seen = {};
    r.pg.base.forEach(function(p){
      var k = rmxKey(p), o = byKey[k] || byName[rmxNorm(p.title)];
      if(!o){ o = { title: p.title, url: p.url, source: p.source, n: 0, uses: [] }; out.push(o); byKey[k] = o }
      if(!o.url && p.url) o.url = p.url; if(!o.source && p.source) o.source = p.source;
      if(!seen[k]){ seen[k] = 1; o.n++ }
      ["writing", "direction", "shoot"].forEach(function(f){ if(p[f] && !o[f]) o[f] = p[f] });   // 같은 페이지는 처음 적힌 쓴 법 하나만 (콘셉트 공통이라 편마다 같다)
    });
  });
  return out;
}
function rmxBaseHtml(b, rows){
  var gs = rmxGroups(b, rows).filter(function(g){ return g.c || g.rows.length });
  var h = "<section class=\"card\" id=\"rmx-base\"><div class=\"card-h\"><h3>🎬 내 촬영방식 레퍼런스</h3><span class=\"n\">콘셉트 " + gs.filter(function(g){ return g.c }).length + "</span></div>" +
    "<p class=\"lead\">콘셉트마다 한 번 만들어 두고 매 대본에 같이 써요. 브랜드 탭 🧭 컨셉의 촬영 방식 · 레퍼런스가 바탕이고, 대본을 쓰며 더 본 곳은 여기 한 번만 쌓여요(몇 편에 썼는지만 늘어요).</p>";
  if(!gs.some(function(g){ return g.c })) h += "<p class=\"lead\">아직 촬영 콘셉트가 없어요 — 이 브랜드 대본은 임시안이에요. 브랜드 탭 「🧭 컨셉」에서 촬영 방식과 닮은 채널을 정하면 여기가 바탕이 돼요.</p>" +
    "<div class=\"acts\"><button class=\"btn sm\" data-go=\"brand\">🧭 컨셉 정하러 가기</button></div>";
  if(!gs.length) return h + "</section>";
  h += "<div class=\"list\">" + gs.map(function(g){
    var refs = rmxBase(g), shoot = g.c && String(g.c.shoot || "").trim(), extra = refs.filter(function(r){ return !r.mine }).length;
    var tag = !g.c ? "<span class=\"tag\">" + (/임시안/.test(g.name) ? "임시안 · 콘셉트 미정" : "브랜드 콘셉트에 없음") + "</span>" : g.on ? "<span class=\"tag ok\">켜짐</span>" : "<span class=\"tag\">꺼짐</span>";
    var li = refs.map(function(r){
      return SCRIPT_WHY.pageRow(r, (r.mine ? " <span class=\"tag\">브랜드 콘셉트</span>" : "") + (r.n ? " <span class=\"num muted\">대본 " + r.n + "편에서 씀</span>" : "") + (r.what ? "<br><span class=\"it-d\">" + esc(r.what) + "</span>" : ""));
    }).join("");
    return "<div class=\"it rmx-c" + (g.on ? "" : " off") + "\"><div class=\"it-m\"><div class=\"it-h\"><b>🧭 " + esc(g.name) + "</b> " + tag + (g.rows.length ? " <span class=\"num muted\">대본 " + g.rows.length + "편</span>" : "") + "</div>" +
      (shoot ? "<div class=\"it-d rmx-shoot\"><b>촬영 방식</b> " + esc(shoot) + "</div>" : g.c ? "<div class=\"it-d\">촬영 방식이 비어 있어요 — 브랜드 탭 🧭 컨셉에서 적어요.</div>" : "") +
      (refs.length || shoot ? rmxDet("base|" + g.name, (shoot ? "촬영 방식 전체 · " : "") + "레퍼런스 " + refs.length + "곳" + (extra ? " · 대본에서 더 본 곳 " + extra : ""),
        (shoot ? "<p class=\"it-d rmx-full\">" + esc(shoot) + "</p>" : "") + (refs.length ? "<ul class=\"swl\">" + li + "</ul>" : "<p class=\"it-d\">닮은 채널 · 영상이 아직 없어요.</p>")) : "<div class=\"it-d\">닮은 채널 · 영상이 아직 없어요.</div>") + "</div></div>";
  }).join("") + "</div></section>";
  return h;
}
function rmxTopicHtml(rows){
  var has = rows.filter(function(r){ return r.pg.topic.length || r.pg.mix.length }), none = rows.filter(function(r){ return !(r.pg.topic.length || r.pg.mix.length) });
  var h = "<section class=\"card\" id=\"rmx-topic\"><div class=\"card-h\"><h3>📌 주제별 레퍼런스</h3><span class=\"n\">대본 " + has.length + " / " + rows.length + "</span></div>" +
    "<p class=\"lead\">대본마다 그 주제에 참고한 원본(영상 · 글)과, 거기서 가져온 대본 · 연출 · 촬영법이에요. 위 내 촬영방식과 합친 장면이 그 대본 뼈대로 가요.</p>";
  if(!has.length) h += "<p class=\"lead\"><b>아직 주제 레퍼런스가 적힌 대본이 없어요.</b> 다음 대본부터 만들 때 같이 적혀요. 지금 대본의 근거는 대본 카드 「🔎 이 대본이 나온 길」에 있어요.</p>";
  else h += "<div class=\"list\">" + has.map(function(r){
    var x = r.x, f = r.flow, pg = r.pg, hold = SC_HOLD && SC_HOLD.key === r.key && Date.now() < SC_HOLD.until - 1400;
    var mix = pg.mix.length ? rmxDet("mix|" + r.key, "합친 장면 " + pg.mix.length + " — 내 촬영방식 + 이 주제", "<ul class=\"swl swmix\">" + pg.mix.map(function(m){
      return "<li>" + (m.scene ? "<b>" + esc(m.scene) + "</b>" : "") + SCRIPT_WHY.uses(m) + "</li>" }).join("") + "</ul>") : "";
    return "<div class=\"it rmx-t" + (hold ? " scjump" : "") + "\" data-sk=\"" + esc(r.key) + "\"><div class=\"it-m\"><div class=\"it-h\"><b>" + esc(x.title || r.key) + "</b>" +
      (r.concept ? " <span class=\"tag i\">🧭 " + esc(r.concept) + "</span>" : "") + (f && f.keyword ? " <span class=\"tag\">🔑 " + esc(f.keyword) + "</span>" : "") + "</div>" +
      (f && f.material ? "<div class=\"it-d\">소재 · " + esc(f.material) + "</div>" : "") +
      (pg.topic.length ? "<ul class=\"swl\">" + pg.topic.map(function(p){ return SCRIPT_WHY.pageRow(p) }).join("") + "</ul>" : "<div class=\"it-d\">이 주제 원본 링크는 없어요 — 합친 장면만 있어요.</div>") + mix +
      "<div class=\"acts\"><button class=\"btn sm primary\" data-act=\"scgo\" data-to=\"script\" data-key=\"" + esc(r.key) + "\">📝 이 대본 보기</button>" +
      (pg.base.length ? "<span class=\"lead\" style=\"margin:0\">내 촬영방식 " + pg.base.length + "곳과 합침</span>" : "") + "</div></div></div>";
  }).join("") + "</div>";
  if(none.length && has.length) h += rmxDet("none", "주제 레퍼런스가 아직 없는 대본 " + none.length + "편", "<ul class=\"swl\">" + none.map(function(r){ return "<li>" + esc(r.x.title || r.key) + "</li>" }).join("") + "</ul>");
  return h + "</section>";
}
function refMixHtml(b){
  if(!window.SCRIPT_WHY) return "";
  SCRIPT_WHY.css();
  var rows = rmxScripts();
  return rmxBaseHtml(b, rows) + rmxTopicHtml(rows);
}
