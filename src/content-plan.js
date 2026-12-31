/* ── 추천 탭 (content-recommend 결과) · 대본 탭 (content-production 결과) ── */
function scriptOf(id){ var s = part("script"); return s && s.items ? s.items.filter(function(x){ return x.rec === id })[0] : null }
/* 발행 달력 (Metricool 플래너) — 고른 추천에 올릴 날을 붙인다. 자동 배치는 날짜가 없는 편만, 내일부터 「한 주에 올릴 편 수」대로 요일을 나눠 빈 날에 차례로 놓는다 (손으로 정한 날짜는 건드리지 않는다).
   날짜는 ct.set 의 plan {추천 번호: YYYY-MM-DD} — 실제 예약 게시는 하지 않는다 (계획표일 뿐) */
var WEEK_SLOTS = { 1: [2], 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 4, 6], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
function ymd(d){ return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) }
function autoPlan(s){
  var r = part("rec"), rd = r && r.rounds[r.rounds.length - 1]; if(!rd) return {};
  var plan = Object.assign({}, s.plan), taken = {}, slots = WEEK_SLOTS[s.perWeek] || WEEK_SLOTS[2], d = new Date();
  Object.keys(plan).forEach(function(id){ taken[plan[id]] = 1 });
  var ids = rd.items.map(function(x){ return x.id }).filter(function(id){ return s.pick[id] && !plan[id] });   // 이미 날짜가 있는 편은 그대로 둔다
  for(var i = 0; i < ids.length; ){ d.setDate(d.getDate() + 1); var k = ymd(d); if(slots.indexOf(d.getDay()) >= 0 && !taken[k]){ plan[ids[i]] = k; i++ } }
  return plan;
}
function planHtml(rd, s){
  var days = ["일", "월", "화", "수", "목", "금", "토"];
  var rows = rd.items.filter(function(x){ return s.plan[x.id] || s.pick[x.id] }).sort(function(a, b){ return (s.plan[a.id] || "9").localeCompare(s.plan[b.id] || "9") });
  var nPick = rd.items.filter(function(x){ return s.pick[x.id] && !s.plan[x.id] }).length, nSet = rd.items.filter(function(x){ return s.plan[x.id] }).length;
  return "<section class=\"card\"><div class=\"card-h\"><h3>발행 달력</h3><span class=\"n\">주 " + s.perWeek + "편 · " + nSet + "개 잡힘</span></div>" +
    (rows.length ? "<div class=\"list\">" + rows.map(function(x){ var has = s.plan[x.id], dt = new Date((has || "") + "T12:00:00");
        return "<div class=\"it\"><span class=\"num" + (has ? "" : " muted") + "\">" + (has ? esc(has.slice(5)) + " " + days[dt.getDay()] : "날짜 없음") + "</span><div class=\"it-m\"><div><span class=\"tag fill\">" + esc(roleKo(x.role)) + "</span> " + stageTag(x) + " " + txt(x.title) + "</div></div>" +
          "<input type=\"date\" data-plan=\"" + esc(x.id) + "\" min=\"" + ymd(new Date()) + "\" value=\"" + esc(has || "") + "\" aria-label=\"올릴 날\"></div>" }).join("") + "</div>"
      : "<p class=\"lead\">아래에서 ＋로 추천을 고르면 여기에 뜨고, 「자동 배치」를 누르면 날짜 없는 편만 내일부터 주 " + s.perWeek + "편으로 잡아 줘요. 날짜는 하나씩 바꿀 수 있어요.</p>") +
    "<div class=\"acts\"><button class=\"btn sm\" data-act=\"autoplan\"" + (nPick ? "" : " disabled") + ">날짜 없는 " + nPick + "개 자동 배치</button>" +
    (nSet ? "<button class=\"btn sm\" data-act=\"clearplan\">날짜 모두 비우기</button>" : "") + "<span class=\"lead\" style=\"margin:0\">계획표예요 — 실제 예약 게시는 하지 않아요.</span></div></section>";
}
/* 원문 칸 (2026-11-16 동욱 "추천 컨텐츠는 내 원문이 기준") — 조사 시트 [조사] 콘텐츠 E~N열과 같은 순서.
   주제 칸만 우리 추천이고, 썸네일부터 댓글까지는 그 추천의 근거 레퍼런스(refs = [조사] 행 번호) 칸을 그대로 보여 준다.
   뷰트랩 기여도·성과도는 등급을 읽은 레퍼런스에만 채널 칸 끝에 붙는다 (연결됐을 때만) */
var ORIG_COLS = ["주제 (우리 적용)", "기준 레퍼런스 → 내 주제", "썸네일", "문구 / 배경", "제목", "채널", "대본", "파동", "댓글 (좋아요 순 5개)"];
/* 이 레퍼런스의 주제와, 거기서 무엇을 가져와 내 주제를 만들었나 (2026-11-17 동욱 "어떤 레퍼런스를 기준으로 저런 콘텐츠를 만들었는지, 내 주제와 레퍼런스 주제를 같이")
   맥이 추천할 때 x.refNotes{<refs 값>: {topic, took}} 를 쓴다. 없으면 조사 시트의 refLine(레퍼런스 한 줄) · apply(우리 적용) · 영상 분석 주제 · 제목 순으로 */
function refBasisCell(x, r, key){
  var n = ((x.refNotes || {})[String(key)]) || {}, an = r.vid ? anaOf(r.vid) : null;
  var topic = n.topic || r.refLine || (an && an.topic) || r.title || "", took = n.took || r.apply || "";
  return "<td class=\"o-basis\"><div class=\"small muted\">레퍼런스 주제</div><div>" + esc(topic) + "</div>" +
    "<div class=\"small muted\" style=\"margin-top:6px\">→ 내 주제</div><div><b>" + txt(x.title) + "</b></div>" +
    (took ? "<div class=\"small muted\" style=\"margin-top:6px\">가져온 것</div><div class=\"small\">" + esc(took) + "</div>" : "") + "</td>";
}
/* 댓글 — 좋아요 많은 순 5개 (2026-11-17 동욱 "댓글을 자세히 읽게 하는 칸 · 가져오는 모든 댓글은 좋아요 순 5개").
   볼트 <브랜드>/댓글.json(ct.data .cmts, content_app.py cmts — 공식 API 100개 중 좋아요 순) > 영상 분석 댓글 > 조사 시트 요약 글 */
var CMT_TOP = 5;   // 좋아요 많은 댓글 기본 개수 — 설계 「콘텐츠」 칸에서 5·10·20 으로 바꾼다 (anaOpt().nCmt)
function cmtsOf(vid){
  var c = vid && (((part("cmts") || {}).items) || {})[vid];
  if(c && (c.comments || []).length) return { list: c.comments.slice(0, anaOpt().nCmt), at: c.at };
  var an = vid ? anaOf(vid) : null;
  if(an && (an.comments || []).length) return { list: an.comments.slice().sort(function(a, b){ return (b.likes || 0) - (a.likes || 0) })
    .slice(0, anaOpt().nCmt), at: an.at };
  return c ? { list: [], error: c.error || "댓글 없음" } : null;
}
function cmtCell(r){
  var c = cmtsOf(r.vid);
  if(!c || !c.list.length) return "<td>" + esc(c && c.error ? c.error : (r.comments || "아직 안 받음")) + "</td>";
  var top = c.list[0];
  return "<td class=\"o-cmt\"><div><span class=\"num\">👍 " + fmt(top.likes || 0) + "</span> " + esc(String(top.text || "").slice(0, 70)) + (String(top.text || "").length > 70 ? "…" : "") + "</div>" +
    "<details style=\"margin-top:4px\"><summary>댓글 " + c.list.length + "개 자세히</summary><ol class=\"cmts\">" +
    c.list.map(function(m){ return "<li><div>" + esc(m.text || "") + "</div><div class=\"it-d\">👍 " + fmt(m.likes || 0) + (m.replies ? " · 답글 " + m.replies : "") + (m.at ? " · " + esc(m.at) : "") + "</div></li>" }).join("") + "</ol></details></td>";
}
var VT_GRADE = /^(Great|Good|Normal|Bad|Worst)$/;
/* 근거 레퍼런스 — 숫자면 [조사] 시트 행, 글이면 영상 id (조사 없이 ☆ 즐겨찾기·키워드로 찾은 콘텐츠로 추천받았을 때) */
function refByRow(n){
  if(typeof n === "number"){ var r = part("ref"); return r && r.items ? r.items.filter(function(x){ return x.row === n })[0] : null }
  var x = (((part("search") || {}).items) || []).filter(function(y){ return y.vid === n })[0], f = favOf(n);
  if(!x && !f) return null; x = x || {};
  return { vid: n, url: "https://www.youtube.com/watch?v=" + n, title: x.title || f.title, channel: x.channel || f.channel, subs: x.subs != null ? fmt(x.subs) : "", views: x.views != null ? fmt(x.views) : "",
    ratio: x.ratio, published: x.date, len: x.len, wave: Array.isArray(x.replayed) ? "많이 다시 본 구간 " + x.replayed.join(" · ") : "", comments: x.comments != null ? "댓글 " + x.comments + "개" : "" };
}
/* 이 추천은 어디서 나왔나 — ☆ 즐겨찾기 영상 · ★ 키워드로 찾은 영상 · 씨앗 단어 (2026-11-17 동욱: "즐겨찾기를 제외한 추천 기준은 뭐야? 직관적으로") */
function recFrom(x){
  var s = S(), favs = (SETS[cur] || {}).favc || {}, refs = x.refs || [];
  var fv = refs.filter(function(v){ return typeof v === "string" && favs[v] })[0];
  if(fv) return { k: "fav", t: "☆ 즐겨찾기 영상에서", ref: favs[fv].title };
  var r = refs.map(refByRow).filter(Boolean)[0], rt = r ? r.title : "";
  if(x.keyword && s.pin[x.keyword]) return { k: "pin", t: "★ 씨앗단어 「" + x.keyword + "」로 찾은 영상에서", ref: rt };
  if(x.keyword) return { k: "seed", t: "검색어 「" + x.keyword + "」에서", ref: rt };
  return { k: "ref", t: "조사한 레퍼런스에서", ref: rt };
}
/* 순서 줄의 P1·K1 같은 번호를 추천 제목으로 */
function orderText(rd){
  var t = esc(rd.order || ""), byId = {}; rd.items.forEach(function(x){ byId[x.id] = x.title });
  return t.replace(/\b([PK]\d+)\b/g, function(m){ return byId[m] ? "<b>" + recNo(m) + "</b> 「" + esc(byId[m]) + "」" : m });
}
function topicCell(x, s){
  var sc = scriptOf(x.id);
  return "<div class=\"o-top\"><span class=\"num muted\">" + esc(recNo(x.id)) + "</span> " + stageTag(x) + "<button class=\"mk\" data-pick=\"" + esc(x.id) + "\" aria-pressed=\"" + !!s.pick[x.id] + "\" title=\"대본 만들 추천으로 고르기\" aria-label=\"대본 만들 추천으로 고르기\">＋</button>" + delBtn("rec", x.id, recNo(x.id) + " " + x.title) + impBtn("rec", x.title, x.title, recNo(x.id) + (x.date ? " · " + x.date : "")) + "</div>" +
    (function(f){ return "<div class=\"small\" style=\"margin:2px 0 4px\"><span class=\"tag" + (f.k === "fav" ? " ok" : "") + "\">" + esc(f.t) + "</span>" + (f.ref ? " <span class=\"muted\">「" + esc(f.ref) + "」</span>" : "") + "</div>" })(recFrom(x)) +
    "<b>" + ([x.product, x.format].filter(Boolean).length ? "[" + [x.product, x.format].filter(Boolean).map(esc).join(" · ") + "] " : "") + txt(x.title) + "</b>" +
    (x.structure ? "<div class=\"apply\">" + txt(x.structure) + "</div>" : "") +
    "<div class=\"it-d\">" + [sc ? "<span class=\"tag ok\">대본 " + esc(sc.status || "있음") + "</span>" : "", s.plan[x.id] ? "<span class=\"tag\">" + esc(s.plan[x.id].slice(5)) + " 발행</span>" : ""].filter(Boolean).join(" ") + "</div>" +
    "<details><summary>왜 추천했나 · 다음 연결</summary><dl class=\"kv small\" style=\"margin-top:6px\">" +
    (x.scene ? "<dt>찍을 장면</dt><dd>" + txt(x.scene) + "</dd>" : "") + "<dt>근거</dt><dd>" + txt(x.basis) + "</dd>" +
    (x.next ? "<dt>다음 연결</dt><dd>" + txt(x.next) + "</dd>" : "") + (x.cards ? "<dt>이어 쓸 카드</dt><dd>" + md(x.cards) + "</dd>" : "") + (x.bank ? "<dt>포맷</dt><dd>" + txt(x.bank) + "</dd>" : "") + "</dl></details>";
}
function refCells(r, x, key){
  var vt = [VT_GRADE.test(r.vtContrib || "") ? "뷰트랩 채널 기여 " + VT_KO[r.vtContrib] : "", VT_GRADE.test(r.vtPerf || "") ? "뷰트랩 영상 성과 " + VT_KO[r.vtPerf] : ""].filter(Boolean);
  var ch = [r.channel, "구독 " + (r.subs || "—"), "조회 " + (r.views || "—"), r.ratio != null ? "조회÷구독 " + r.ratio + "배" + (r.ad ? "(광고 집행 추정)" : "") : "", r.published, r.len].concat(vt).filter(Boolean);
  return refBasisCell(x, r, key) + "<td>" + (r.vid ? "<a href=\"" + esc(r.url) + "\" target=\"_blank\" rel=\"noopener\"><img loading=\"lazy\" alt=\"\" src=\"https://i.ytimg.com/vi/" + esc(r.vid) + "/mqdefault.jpg\"></a>" : "") + "</td>" +
    "<td>" + esc(r.thumbText || "확인 못 함") + "</td>" +
    "<td><a href=\"" + esc(r.url) + "\" target=\"_blank\" rel=\"noopener\">" + txt(r.title) + "</a></td>" +
    "<td>" + esc(ch.join(" · ")) + "</td><td>" + esc(r.structure || "") + "</td><td>" + esc(r.wave || "") + "</td>" + cmtCell(r);
}
function origRows(x, s){
  var keys = (x.refs || []).filter(function(k){ return refByRow(k) }), refs = keys.map(refByRow), n = Math.max(1, refs.length);
  var first = "<tr><td rowspan=\"" + n + "\" class=\"o-topic\">" + topicCell(x, s) + "</td>" +
    (refs.length ? refCells(refs[0], x, keys[0]) : "<td colspan=\"8\" class=\"muted\">근거 레퍼런스 없음 — " + esc(x.cards ? String(x.cards).replace(/\[\[|\]\]/g, "").slice(0, 80) : "모아 둔 카드에서") + "</td>") + "</tr>";
  return first + refs.slice(1).map(function(r, i){ return "<tr>" + refCells(r, x, keys[i + 1]) + "</tr>" }).join("");
}
function viewRec(){
  var b = B(), r = part("rec"); if(!b) return "<p class=\"empty\">브랜드를 먼저 고르세요.</p>";
  var s = S(), h = "";
  if(!r || !r.rounds || !r.rounds.length) return recCritHtml(null) + "<section class=\"card\"><p class=\"empty\">아직 추천이 없어요. 위 기준을 고른 뒤 「추천 받기」를 누르세요.</p></section>";
  var rd0 = r.rounds[r.rounds.length - 1], rdAll = rd0.items.filter(isLongRec), rd = Object.assign({}, rd0, { items: rdAll.filter(function(x){ return !isGone("rec", x.id) }) }), nShort = rd0.items.length - rdAll.length, picked = Object.keys(s.pick).filter(function(id){ return rd.items.some(function(x){ return x.id === id }) });
  var need = picked.filter(function(id){ return !scriptOf(id) });
  h += recCritHtml(rd) + "<section class=\"card\"><div class=\"card-h\"><h3>추천 " + esc(rd.date) + "</h3><span class=\"n\">" + rd.items.length + "개</span></div>" +
    "<p>" + txt(rd.summary) + "</p>" + (nShort ? "<p class=\"lead\" style=\"margin-top:8px\">미드폼·롱폼만 보여요 — 이 회차의 숏폼 추천 " + nShort + "개는 뺐어요.</p>" : "") + (rd.order ? "<details style=\"margin-top:8px\"><summary>찍는 순서 (" + rd.items.length + "편)</summary><p class=\"lead\" style=\"margin-top:6px\">" + orderText(rd) + "</p></details>" : "") +
    "<div class=\"acts\"><button class=\"btn primary\" data-act=\"script\"" + (!need.length || openCmd("script") ? " disabled" : "") + ">고른 " + need.length + "개 대본 초안 만들기</button>" +
    "<button class=\"btn\" data-act=\"source\"" + (!picked.length || openCmd("source") ? " disabled" : "") + ">고른 " + picked.length + "개 소재 찾기</button>" +
    cmtBtnHtml() +
"</div>" + nextBar("추천에서 바로 대본으로", [1, 2, 3].map(function(n){ return n <= rd.items.filter(function(x){ return !scriptOf(x.id) }).length ? ["추천 순서대로 " + n + "편 대본 초안", "data-act=\"recgo\" data-n=\"" + n + "\"", !!openCmd("script")] : null })) +
    "<p class=\"lead\" style=\"margin-top:10px\">추천마다 ＋로 고른 뒤 「대본 초안 만들기」를 누르면, 맥의 Claude가 대본을 쓰면서 이 주제로 잘된 영상과 레퍼런스 채널에서 가져온 구성을 같이 붙여요.</p></section>";
  h += planHtml(rd, s);
  roleNames().forEach(function(role){
    var items = rd.items.filter(function(x){ return x.role === role });
    if(!items.length) return;
    var what = ((b.roles || []).filter(function(x){ return x.name === role })[0] || {}).what || "";
    var order = stageList().map(function(g){ return g.name });
    items = items.slice().sort(function(a, c){ return order.indexOf(c.stage) - order.indexOf(a.stage) });   // 사다리와 같은 순서 — 마지막 단계부터
    h += "<section class=\"card\"><div class=\"card-h\"><h3><span class=\"tag fill\">" + esc(roleKo(role)) + "</span> " + esc(what) + "</h3><span class=\"n\">" + items.length + "개</span></div>" +
      ladderHtml(items, function(x){ return "<span class=\"chipx\"><span class=\"num muted\">" + esc(recNo(x.id)) + "</span> <span class=\"clip\">" + txt(x.title) + "</span></span>" }) + "<div class=\"orig\"><table><thead><tr>" + ORIG_COLS.map(function(c){ return "<th>" + c + "</th>" }).join("") + "</tr></thead><tbody>" +
      items.map(function(x){ return origRows(x, s) }).join("") + "</tbody></table></div></section>";
  });
  var goneRec = goneListHtml("rec", rdAll, function(x){ return x.id }, function(x){ return recNo(x.id) + " " + x.title });   // 🗑 로 지운 추천 — 되돌리기
  if(goneRec) h += "<section class=\"card\">" + goneRec + "</section>";
  return h;
}
/* 📚 소재와 출처 — content-source 가 기획 카드의 소재 채널(정체성 · 판매 상품)을 돌며 찾은 사실과 출처 (볼트 <브랜드>/소재.json → ct.data .source) */
function sourceOf(id){ var p = part("source"); return p && p.items ? p.items.filter(function(x){ return x.rec === id })[0] : null }
function sourceHtml(id){
  var x = sourceOf(id), busy = openCmd("source");
  var btn = "<button class=\"btn sm\" data-act=\"source\" data-id=\"" + esc(id || "") + "\"" + (busy || !id ? " disabled" : "") + ">" + (x ? "소재 다시 찾기" : "소재 찾기") + "</button>";
  if(!x) return "<details><summary>📚 소재와 출처 <span class=\"num muted\">아직</span></summary><p class=\"lead\" style=\"margin-top:6px\">대본 탭 「참고 페이지」의 소재 채널을 돌며 사례·숫자·연구·현장 목소리와 출처를 찾아요.</p><div class=\"acts\">" + btn + "</div></details>";
  var ok = x.items.filter(function(i){ return i.check === "✅" }).length;
  return "<details><summary>📚 소재와 출처 <span class=\"num muted\">" + x.items.length + "개 · ✅ " + ok + " · " + esc(x.date || "") + "</span></summary><div class=\"list\" style=\"margin-top:6px\">" +
    x.items.map(function(i){ return "<div class=\"it\"><div class=\"it-m\"><div class=\"it-h\"><span class=\"tag " + (i.group === "판매 상품" ? "p" : "i") + "\">" + esc(i.kind || "") + "</span> " + txt(i.claim) + "</div>" +
      "<div class=\"it-d\"><a href=\"" + esc(i.url) + "\" target=\"_blank\" rel=\"noopener\">" + esc(i.cite || i.channel) + "</a> · " + esc(i.useIn || "") + " · " + esc(i.check || "") + (i.outside ? " <span class=\"tag p\">카드 밖</span>" : "") + "</div></div></div>" }).join("") + "</div>" +
    ((x.gaps || []).length ? "<p class=\"small\" style=\"margin-top:6px\"><b>못 찾은 것</b> " + x.gaps.map(esc).join(" / ") + "</p>" : "") +
    ((x.suggest || []).length ? "<p class=\"small\"><b>카드 보강 후보</b> " + x.suggest.map(esc).join(" / ") + "</p>" : "") +
    "<div class=\"acts\">" + btn + "</div></details>";
}
/* 🗓 월요일 대본 초안 — 맥 예약(매주 월 08:00)이 켜진 촬영 콘셉트마다 3편을 대본.json 에 「컨펌 대기」로 (볼트 .claude/scripts/weekly_scripts.py · weekly {week, at, n, skipped}) */
/* 💬 제안 모드 브랜드(볼트 브랜드.json weeklyMode.mode "suggest" — 지금 키우고 고르는 생활만, 2026-12-24 동욱): 월요일에 대본 대신
   weekly.suggest {status 답 대기|답 받음, picks[{title, concept, ref, refName, why, needs}] 2~3개, questions[], answer{text, at}} 가 온다.
   weekly.skipped 는 같은 내용을 한 줄로 적은 글이라 실패 경고로 보이지 않게 — 제안 · 레퍼런스 링크 · 질문을 따로 그린다. 진짜 건너뜀(skip — suggest 없음)은 그대로 경고 */
function weeklySuggest(w){ var s = w && w.suggest; return s && typeof s === "object" && Array.isArray(s.picks) && s.picks.length ? s : null }
function weeklySuggestHtml(w, s, md){
  var ans = s.answer && s.answer.text, k = w.n || 0, at = function(x){ return esc(String(x || "").slice(5, 16).replace("-", "/").replace("T", " ")) };
  var link = function(u, name){ u = String(u || "").trim(); return /^https?:\/\//i.test(u) ? "<a href=\"" + esc(u) + "\" target=\"_blank\" rel=\"noopener\">" + esc(name || "레퍼런스 영상") + " ↗</a>" : esc(name || "") };
  var h = "<section class=\"card wk-sg\"><p class=\"lead\" style=\"margin:0\"><b>🗓 매주 월요일, 이 채널은 대본 대신 영상 제안과 질문이 와요</b> " +
    "<span class=\"tag " + (ans ? "i" : "p") + "\">" + (ans ? "답 받음" : "답 대기") + "</span><br>" + md(w.week) + " 주 제안 " + s.picks.length + "개 · " + at(s.at || w.at) + " 보냄 — " +
    (ans ? (k ? "답을 받아 초안 " + k + "편을 썼어요 · 컨펌은 아래 카드에서" : "답을 받았어요 — 그 상황으로 대본을 쓰는 중이에요") : "아래 질문에 답을 주시면 그 상황으로 대본을 써요") + "</p>";
  h += "<div class=\"list\" style=\"margin-top:8px\">" + s.picks.map(function(x, i){
    return "<div class=\"it\"><span class=\"num muted\">" + "①②③④⑤".charAt(i) + "</span><div class=\"it-m\"><div class=\"it-h\"><b>" + txt(x.title) + "</b>" + (x.concept ? " <span class=\"tag\">🧭 " + esc(x.concept) + "</span>" : "") + "</div>" +
      "<div class=\"it-d\">참고 " + link(x.ref, x.refName) + "</div>" +
      (x.why ? "<div class=\"it-d\"><b>빌려 올 것</b> " + txt(x.why) + "</div>" : "") +
      (x.needs ? "<div class=\"it-d\"><b>필요한 여건</b> " + txt(x.needs) + "</div>" : "") + "</div></div>" }).join("") + "</div>";
  var qs = Array.isArray(s.questions) ? s.questions : [];
  if(qs.length) h += "<p class=\"small\" style=\"margin:10px 0 4px\"><b>💬 물어본 것</b></p><ol class=\"wk-q\">" + qs.map(function(q){ return "<li>" + txt(q) + "</li>" }).join("") + "</ol>";
  if(ans) h += "<p class=\"small\" style=\"margin:8px 0 0\"><b>받은 답</b>" + (s.answer.at ? " <span class=\"muted\">" + at(s.answer.at) + "</span>" : "") + "<br>" + txt(ans) + "</p>";
  if((w.held || []).length && w.skipped) h += "<p class=\"small\" style=\"margin:8px 0 0\">⏸ " + esc(w.skipped) + "</p>";
  h += "<div class=\"acts\"><button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"c\">🎬 답하기 전에 레퍼런스 영상 보기</button></div>";   /* 앱 안 재생 · 장면 시각 (content-watch.js) */
  return h + "</section>";
}
function weeklyHtml(sc){
  var w = sc && sc.weekly; if(!w || !w.week) return "";
  var age = (Date.now() - Date.parse(w.week + "T00:00:00+09:00")) / 864e5, md = function(s){ return String(s || "").slice(5, 10).replace("-", "/") };
  var head = "🗓 매주 월요일 아침, 켜진 촬영 콘셉트로 대본 초안 3편이 와요";
  var body = w.skipped ? "이번 주(" + md(w.week) + " 주)는 " + (w.n ? "3편 중 " + w.n + "편만 있어요" : "못 만들었어요") + " — " + esc(w.skipped)
    : md(w.week) + " 주 " + (w.n || 0) + "편 · " + esc(String(w.at || "").slice(5, 16).replace("-", "/").replace("T", " ")) + " 만듦 · 컨펌은 아래 카드에서" +
      ((w.n || 0) < 3 ? " · 3편 중 " + (w.n || 0) + "편 — 빈 번호는 다시 돌리면 그 번호만 채워요(있는 초안 · 컨펌은 그대로)" : (w.filled || []).length ? " · " + w.filled.join("·") + "번은 빈 자리라 나중에 보충함" : "");
  if(isOff(cur)) body = "⏸ 비활성 브랜드라 월요일 초안을 만들지 않아요 — 마지막은 " + md(w.week) + " 주 " + (w.n || 0) + "편이고, 있던 초안 · 컨펌은 그대로예요. 다시 활성화하면 다음 월요일부터 와요.";   /* 비활성이면 「안 돌았어요」 경고 대신 (2026-12-23) */
  else if(age >= 14) body = "⚠ 마지막 초안이 " + md(w.week) + " 주예요 — 월요일 예약이 2주 넘게 안 돌았어요. 맥과 T3 예약을 확인해 주세요.";
  else if(weeklySuggest(w)) return weeklySuggestHtml(w, weeklySuggest(w), md);   // 제안 모드 — 실패 아님
  return "<section class=\"card\"><p class=\"lead\" style=\"margin:0\"><b>" + head + "</b><br>" + body + "</p></section>";
}
/* 관제 「대본 읽기 ↗」 — ?b=<브랜드>&sc=<열쇠>#script 로 열면 그 대본 카드로 한 번 내려간다 (2026-12-22 Codex 검수: 늘 대본 칸 맨 위로만 열림).
   열쇠는 viewScript sid()(rec, 없으면 제목) = 관제 scripts.key. 자료가 아직 안 왔으면 다음 그리기에서 · 찾든 못 찾든 한 번만 하고 주소에서 sc 를 뺀다. sc 없는 옛 주소는 그대로 */
var SC_JUMP = (function(){ try{ return new URLSearchParams(location.search).get("sc") || "" }catch(e){ return "" } })(), SC_TAB = "script", SC_HOLD = null, SC_T0 = Date.now();   /* SC_T0 = 이 이동을 시작한 때 — ct.set(컨펌 정보)을 기다리는 한도 */
function scKey(x){ return x.rec || x.title }   // 대본 열쇠 — 추천 번호(없으면 제목) = 컨펌 · 지우기 · 관제 scripts.key
/* 참고 페이지 「📝 이 대본 보기」 ↔ 대본 카드 「📌 참고 페이지에서 보기」 — 그 칸으로 옮겨 같은 열쇠(data-sk)의 자리로 한 번 내려간다 (2026-12-23) */
function scGo(key, to){ if(!key || (to !== "script" && to !== "refpage")) return; SC_JUMP = key; SC_TAB = to; SC_HOLD = null; SC_T0 = Date.now(); ui.set = null; tab = to; save("ct.tab", tab); window.scrollTo(0, 0); render() }
function scAlign(){   /* 덮는 머리말(폰은 내리면 접힘 · phone-fit) 바로 아래 12px 에 그 카드 머리를 */
  if(!SC_HOLD) return;
  var el = null; document.querySelectorAll("#view [data-sk]").forEach(function(x){ if(!el && x.getAttribute("data-sk") === SC_HOLD.key) el = x });
  if(!el) return;
  var hd = document.querySelector("header"), hb = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0, nv = document.querySelector("#view .sc-nav");
  if(nv) hb = Math.max(hb, scNavTop()) + nv.offsetHeight + 8;   /* 붙어 다니는 「한 편씩 고르기」 줄 밑에 (2026-12-25) */
  var d = el.getBoundingClientRect().top - hb - 12;
  if(Math.abs(d) > 4) window.scrollBy(0, d);
}
/* 📝 대본 한 편씩 보기 (2026-12-25 동욱 「대본 3개를 한번에 보지않고 나눠서 볼수 있게 · 스크롤 하지말고 정해서」) — 컨펌 전 · 후 각각 탭 바로 아래 「이전 · 고르기 · 다음」 한 줄이 붙어 다니고(.sc-nav),
   카드는 고른 한 편만 그린다. 고른 것은 브랜드 + 컨펌 전/후(ui.scSel["브랜드|pre"]) 별로 {id(scKey · 같은 열쇠 둘이면 #n), i(자리)} — 다시 그려도 그대로, 빠지면(지움 · 컨펌) 그 자리로.
   관제 · 참고 페이지 · 주소(?b=&sc=)로 특정 대본이 오면(SC_JUMP) 그 대본을 고른다. 손으로 다른 편을 고르면 SC_JUMP · SC_HOLD(4초 맞추기)를 놓는다 — 안 그러면 원래 카드로 끌려간다 */
function scNavTop(){   /* 붙어 다니는 머리말(폰은 접힌 머리말 · phone-fit.js) 바로 아래 = 머리말 sticky top + 높이 */
  var hd = document.querySelector("header"), t = 0;
  if(hd){ try{ t = Math.max(0, Math.round((parseFloat(getComputedStyle(hd).top) || 0) + hd.offsetHeight)) }catch(e){} }
  document.documentElement.style.setProperty("--sc-top", t + "px"); return t;
}
(function(){ var q = 0, soon = function(){ if(q) return; q = requestAnimationFrame(function(){ q = 0; scNavTop() }) };
  window.addEventListener("resize", soon); window.addEventListener("orientationchange", soon);
  var hd = document.querySelector("header"); if(hd){ try{ if(window.ResizeObserver) new ResizeObserver(soon).observe(hd); if(window.MutationObserver) new MutationObserver(soon).observe(hd, { attributes: true, attributeFilter: ["style", "class"] }) }catch(e){} } })();
/* 📦 보관 (2026-12-26 동욱 「아카이브 또는 삭제 컨펌버튼 위에서 바로하게」) — ct.set/<브랜드>.scArch {열쇠: 때}. 지우기(gone)와 달리 「📦 보관」 탭에서 그대로 읽는다. 컨펌 · 원고는 안 바꾼다 */
function isArch(k){ return !!((SETS[cur] || {}).scArch || {})[k] }
function scTabOf(x){ return isArch(scKey(x)) ? "arch" : dfLocked(x) ? "post" : "pre" }
var SC_TABS = { pre: "⏳ 컨펌 전", post: "✅ 컨펌 후", arch: "📦 보관" };
var SC_ABUSY = {};
function scLock(b, key){   /* 한 대본의 컨펌 · 보관 · 지우기는 한 번에 하나 — 느린 연결에서 앞 저장이 끝나기 전에 다른 단추를 누르면 지운 편이 보관됐다고 뜨던 일 (2026-12-27 검수). 잠갔으면 푸는 함수를, 이미 잠겼으면 null */
  var t = b + "|" + key; if(SC_ABUSY[t]){ toast("앞에 누른 것을 저장하는 중이에요 — 끝나면 다시 눌러 주세요"); return null }
  SC_ABUSY[t] = 1; return function(){ delete SC_ABUSY[t] };
}
var SC_DO_AT = 0;   /* SC_DO_AT — 위 단추를 누른 때. 누르면 같은 자리에 다음 편 단추가 와서, 빠르게 두 번 누르면 다음 편까지 처리되는 것을 막는다 */
function scDoOk(){ if(Date.now() - SC_DO_AT < 450) return false; SC_DO_AT = Date.now(); return true }
function scDoAlign(){   /* 위 단추로 처리한 뒤 — 되돌리기 알림이 다음 편의 단추를 가리면 카드를 고르기 줄(없으면 머리말) 바로 밑으로 올린다 */
  var bar = document.querySelector("#view .sc-do"), us = [document.querySelector("#view .undo-toast"), document.querySelector("#toast.on")].filter(Boolean), nv = document.querySelector("#view .sc-nav"); if(!bar || !us.length) return;
  if(bar.getBoundingClientRect().bottom > Math.min.apply(null, us.map(function(u){ return u.getBoundingClientRect().top })) - 28) window.scrollBy(0, bar.closest(".sc-card").getBoundingClientRect().top - (scNavTop() + (nv ? nv.offsetHeight : 0) + 8));
}
function scArchSet(b, key, on, label, at){   /* 서버 최신 ct.set 을 읽고 scArch 한 칸만 (content-drafts.js dfPatch) */
  var uk = "arch:" + key, free = scLock(b, key), stamp = new Date().toISOString();
  if(!free) return Promise.resolve(false);
  return dfPatch(function(d){
    var m = Object.assign({}, d.scArch || {});
    if(on && (d.gone || {})["script:" + key]) return "그사이 다른 곳에서 지운 대본이라 보관하지 않았어요 (바뀐 것 없음)";
    if(on){ if(m[key]) return "이미 보관한 대본이에요 (바뀐 것 없음)"; m[key] = stamp }
    else { if(!m[key]) return "이미 꺼낸 대본이에요 (바뀐 것 없음)"; if(at && m[key] !== at) return "다른 곳에서 다시 보관해서 되돌리지 않았어요 (바뀐 것 없음)"; delete m[key] }
    d.scArch = m;
  }, b).then(function(){
    free(); if(b !== cur) return true; SC_DO_AT = Date.now();   /* 그사이 다른 브랜드로 갔으면 그 화면에 알림을 띄우지 않는다 */
    if(on){ toastOff(); ui.undo = { b: b, key: uk, id: key, label: label || "", at: stamp, arch: true }; clearTimeout(ui.undoT); ui.undoT = setTimeout(function(){ if(ui.undo && ui.undo.key === uk && ui.undo.b === b){ ui.undo = null; renderSoft() } }, 10000) }
    else { if(ui.undo && ui.undo.key === uk && ui.undo.b === b) ui.undo = null; toast("보관에서 꺼냈어요" + (label ? " — 「" + String(label).slice(0, 24) + "」" : "")) }
    renderSoft(); if(on) scDoAlign(); return true;
  }, function(err){ free(); render(); toast(dfErr(err, on ? "보관하지 못했어요" : "꺼내지 못했어요")); return false });
}
function scConfirm(b, key, on, label, fromShoot){   /* ✅ 컨펌 · 취소 — 서버 최신 ct.set 의 confirm 한 칸만 → 맥이 설정.json 으로 → 편집 믹서 촬영실이 이것만 보여 줌. 저장된 뒤에만 됐다고 말한다 */
  var free = scLock(b, key); if(!free) return;
  dfPatch(function(d){
    var c = Object.assign({}, d.confirm || {});
    if(on){ if((d.gone || {})["script:" + key]) return "그사이 다른 곳에서 지운 대본이라 컨펌하지 않았어요 (바뀐 것 없음)"; if((d.scArch || {})[key]) return "그사이 다른 곳에서 보관한 대본이라 컨펌하지 않았어요 — 「📦 보관」에서 꺼낸 뒤 눌러 주세요 (바뀐 것 없음)"; c[key] = { at: new Date().toISOString(), title: label || "" } } else delete c[key];
    d.confirm = c;
  }, b).then(function(){
    free(); if(b !== cur) return; SC_DO_AT = Date.now(); renderSoft();
    if(fromShoot){ toast(on ? "대본을 컨펌했어요" : "대본 컨펌을 취소했어요"); return }
    toast(on ? "컨펌했어요 — 촬영실에 떠요 · 「✅ 컨펌 후」 탭으로 옮겼어요" : "컨펌을 취소했어요 — 「⏳ 컨펌 전」 탭으로 옮겼어요"); scDoAlign();
  }, function(err){ free(); render(); toast(dfErr(err, on ? "컨펌하지 못했어요" : "컨펌을 취소하지 못했어요")) });
}
function scShown(sc, t){   /* 이 탭(pre 컨펌 전 · post 컨펌 후 · arch 보관)에 보일 대본 — 원래 items 자리(i)를 그대로 가져가 복사 칸 id(sc-i)가 안 바뀐다 */
  var seen = {}, out = [];
  ((sc && sc.items) || []).forEach(function(x, i){ var k = scKey(x); if(isGone("script", k) || scTabOf(x) !== t) return; var n = seen[k] = (seen[k] || 0) + 1; out.push({ x: x, i: i, id: n > 1 ? k + "#" + (n - 1) : k }) });
  return out;
}
function scSelKey(){ return cur + "|" + (SC_TABS[ui.scT] ? ui.scT : "pre") }
function scPickIdx(list){   /* 고른 편의 자리 — 없어졌으면 그 자리(뒤가 당겨 옴 · 맨 끝이면 마지막) · 처음이면 첫 편 */
  if(!list.length) return -1;
  var k = scSelKey(), s = (ui.scSel || {})[k], i = s ? list.map(function(y){ return y.id }).indexOf(s.id) : -1;
  if(i < 0) i = Math.max(0, Math.min(s && s.i > 0 ? s.i : 0, list.length - 1));
  ui.scSel = Object.assign({}, ui.scSel); ui.scSel[k] = { id: list[i].id, i: i };
  return i;
}
function scDrop(){   /* 손으로 고르면(편 · 전/후 탭 · 칸 · 브랜드) 「그 대본으로 한 번 가기」를 놓는다 */
  SC_JUMP = ""; SC_HOLD = null;
  try{ var u = new URL(location.href); if(u.searchParams.has("sc")){ u.searchParams.delete("sc"); history.replaceState(history.state, "", u.pathname + u.search + u.hash) } }catch(e){}
}
function scSelect(id){
  var sc = part("script"); if(!sc || !sc.items) return;
  var l = scShown(sc, ui.scT), i = l.map(function(y){ return y.id }).indexOf(id); if(i < 0){ render(); toast("그사이 다른 곳에서 옮긴 대본이에요 — 다른 탭이나 「지운 것」에서 볼 수 있어요"); return }
  /* 고르기 줄을 연 사이 다른 기기가 보던 편을 옮겼으면 화면 카드가 옛 편일 수 있다 — 「이미 그 편」이라도 늘 다시 그려 고른 편과 카드를 맞춘다 (2026-12-27 검수) */
  scDrop(); ui.scSel = Object.assign({}, ui.scSel); ui.scSel[scSelKey()] = { id: id, i: i };
  render();
  var el = document.querySelector("#view .sc-card"), nv = document.querySelector("#view .sc-nav");   /* 읽던 자리가 아래였으면 새 카드 머리를 고르기 줄 바로 밑에 (맨 위까지 안 올라감) */
  if(el){ var d = el.getBoundingClientRect().top - (scNavTop() + (nv ? nv.offsetHeight : 0) + 8); if(d < -2) window.scrollBy(0, d) }
}
function scStep(dir){
  var sc = part("script"); if(!sc || !sc.items) return;
  var l = scShown(sc, ui.scT), i = scPickIdx(l), j = i + (dir === "prev" ? -1 : 1);
  if(i < 0 || j < 0 || j >= l.length) return;
  scSelect(l[j].id);
}
/* 대본 고르기 = 기기 기본 고르기 목록(select) (2026-12-26 동욱 「대본고르기도 이렇게 해줘」 — 🎬 레퍼런스 보기 「어느 대본?」과 같은 방식. 12-25 세 편씩 뜨던 창을 바꿈).
   목록이 열린 동안 맥 자료가 와서 다시 그리면 목록이 닫히므로 SC_OPEN 동안은 renderSoft 가 기다린다(content.html typing · 최대 20초) */
var SC_OPEN = 0;
function scPicking(){ var a = document.activeElement; return !!(a && a.id === "sc-pick" && Date.now() - SC_OPEN < 20000) }
["pointerdown", "keydown"].forEach(function(t){ document.addEventListener(t, function(e){ if(e.target && e.target.id === "sc-pick") SC_OPEN = Date.now() }) });
document.addEventListener("change", function(e){ if(e.target && e.target.id === "sc-pick"){ SC_OPEN = 0; scSelect(e.target.value) } });
function scJump(){
  scNavTop();
  if(SC_HOLD){ scAlign(); return }   // 맞추는 동안 다시 그려도 그 카드에
  if(!SC_JUMP || tab !== SC_TAB) return;
  if(!SETS_LIVE && Date.now() - SC_T0 < 8000) return;   // ct.set(컨펌 정보)이 오기 전엔 컨펌 전/후가 틀릴 수 있어 소모하지 않는다 — 와서 다시 그릴 때 그 탭 · 그 편으로 맞춘다 (2026-12-25 검수: 먼저 온 ct.data 만으로 소모해 엉뚱한 편이 열림). 안 오면 8초 뒤 포기
  var want = ""; try{ want = new URLSearchParams(location.search).get("b") || "" }catch(e){}
  if(want && want !== cur) return;   // 그 브랜드로 바뀌기 전
  var sc = part("script"); if(!sc || !sc.items) return;   // 대본 자료가 아직 안 옴
  var key = SC_JUMP, el = null; SC_JUMP = "";
  document.querySelectorAll("#view [data-sk]").forEach(function(x){ if(!el && x.getAttribute("data-sk") === key) el = x });
  try{ var u = new URL(location.href); u.searchParams.delete("sc"); history.replaceState(history.state, "", u.pathname + u.search + u.hash) }catch(e){}
  if(!el){ toast(SC_TAB === "refpage" ? "이 대본의 주제 레퍼런스를 참고 페이지에서 못 찾았어요 — 아직 안 적혔을 수 있어요." : "그 대본을 이 브랜드 대본 칸에서 못 찾았어요 — 지웠거나 제목이 바뀌었을 수 있어요."); return }
  var old = window.BRAINY_OWN_RESTORE; window.BRAINY_OWN_RESTORE = true; try{ if(window.ANAV) ANAV.restore() }finally{ window.BRAINY_OWN_RESTORE = old }   // 공통 자리 되돌리기(app-nav)를 멈춘다
  if(typeof tfJump === "function") tfJump(key);   // ?tf=1 — 그 대본의 🎛 템플릿 워크플로우 창을 바로 (촬영실 「기획 앱에서 고치기」)
  el.classList.add("scjump"); setTimeout(function(){ document.querySelectorAll("#view .scjump").forEach(function(x){ x.classList.remove("scjump") }) }, 2600);
  /* 위 칸(다른 자료 · 알림 줄)이 늦게 와 카드가 밀리므로 4초 동안 다시 맞춘다 — 손으로 스크롤 · 누르면 바로 멈춤 (2026-12-22 실제 화면: 맞춘 뒤 320px 밀림) */
  SC_HOLD = { key: key, until: Date.now() + 4000 };
  var stop = function(){ SC_HOLD = null; ["wheel", "touchstart", "keydown", "mousedown"].forEach(function(t){ window.removeEventListener(t, stop, true) }) };
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(function(t){ window.addEventListener(t, stop, { passive: true, capture: true }) });
  (function tick(){ if(!SC_HOLD) return; scAlign(); if(Date.now() > SC_HOLD.until) return stop(); setTimeout(tick, 120) })();
}
function scNavHtml(list, i, t){
  var kind = SC_TABS[t];
  return "<div class=\"sc-nav\" role=\"group\" aria-label=\"" + kind + " 대본 한 편씩 고르기\">" +
    "<button type=\"button\" class=\"btn sc-step\" data-act=\"scnav\" data-v=\"prev\" aria-label=\"이전 대본\"" + (i <= 0 ? " aria-disabled=\"true\"" : "") + ">‹</button>" +
    "<label class=\"sc-pick\"><span class=\"sc-cnt\" aria-live=\"polite\">" + (i + 1) + "/" + list.length + "</span><select id=\"sc-pick\" aria-label=\"대본 고르기\"><optgroup label=\"" + kind + " " + list.length + "\">" +
    list.map(function(y, n){ var rn = recNo(y.x.rec || ""); return "<option value=\"" + esc(y.id) + "\"" + (n === i ? " selected" : "") + ">" + esc((rn ? rn + " · " : "") + (y.x.title || "(제목 없음)")) + "</option>" }).join("") + "</optgroup></select></label>" +
    "<button type=\"button\" class=\"btn sc-step\" data-act=\"scnav\" data-v=\"next\" aria-label=\"다음 대본\"" + (i >= list.length - 1 ? " aria-disabled=\"true\"" : "") + ">›</button></div>";
}
/* 대본 카드 맨 위 도구 두 줄 — 첨삭(✍️) · 템플릿 지정(🎯). 줄마다 펼치기 ▾ / 접기 ▴ 를 글자로 보여 주고, 카드·줄별 열림 상태는 ui.scOpen 에 지켜 다시 그려도 그대로 (쓰던 첨삭 글이 있으면 처음부터 열림) */
function scOpenKey(x, w){ return cur + "|" + scKey(x) + "|" + w }
function scOpenOn(x, w, dflt){ var m = ui.scOpen || {}, k = scOpenKey(x, w); return m[k] != null ? !!m[k] : !!dflt }
function scFoldSum(label){ return "<summary><span class=\"sc-fl\">" + label + "</span><span class=\"sc-fs\"><span class=\"sc-fo\">펼치기 ▾</span><span class=\"sc-fc\">접기 ▴</span></span></summary>" }
function scToolsHtml(x){
  var ed = "<details class=\"prbar sc-fold\" data-scopen=\"" + esc(scOpenKey(x, "e")) + "\"" + (scOpenOn(x, "e", prDraft("script:" + x.rec)) ? " open" : "") + ">" + scFoldSum("✍️ 이 대본 고치기 · 첨삭") +
    promptBoxHtml("script:" + x.rec, "무엇을 고칠까요?", "예: 도입 3초를 시청자에게 던지는 질문으로 바꾸고, 두 번째 소주제를 실제 사례로 바꿔 줘", "scriptedit") + "</details>";
  var tp = typeof tplRecHtml === "function" ? tplRecHtml(x) : "";
  var tf = typeof tfBarHtml === "function" ? tfBarHtml(x) : "";   /* 🎛 템플릿 워크플로우 입구 — 그림 · 요약 한 줄 (content-tplflow.js · 2026-12-28 동욱 「드리미처럼 워크플로우로」) */
  return "<div class=\"sc-tools\">" + tf + ed + tp + "</div>";
}
function viewScript(){
  var b = B(), sc = part("script"); if(!b) return "<p class=\"empty\">브랜드를 먼저 고르세요.</p>";
  var h = "", fold = baseBarHtml(true);   /* 기준 키워드 · 영상 주제는 접어 아래로 — 첫 화면에 컨펌 탭 · 대본 고르기가 먼저 (2026-12-25) */
  if(!sc || !sc.items || !sc.items.length) return fold + weeklyHtml(sc) + "<p class=\"empty\">아직 대본 초안이 없어요. 콘텐츠 탭 「추천」 칸에서 ＋로 고른 뒤 「대본 초안 만들기」를 누르세요.</p>";
  var extra = weeklyHtml(sc) + "<p class=\"lead\">여기까지가 촬영 바로 앞 단계예요. 찍을 대본에 「✅ 컨펌」을 누르면 편집 믹서 촬영실에 떠요(컨펌한 것만 보여요). 콘텐츠 관제 앱에서 눌러도 같은 컨펌이에요.</p>";
  if(typeof tplUnlinkedHtml === "function") extra += tplUnlinkedHtml();   // 촬영실 채널과 안 이어진 브랜드면 위 말이 맞지 않다는 것을 바로 아래에 — 안내 글 · 주간 상태는 고른 대본 아래로(첫 화면은 탭 · 고르기 · 대본)
  var sid = scKey;   // 지우기 열쇠 — 추천 번호(없으면 제목)
  var unlinked = typeof tplLinked === "function" && tplLinked(cur) === false;   // 촬영실 채널과 안 이어진 브랜드 — 컨펌해도 촬영실로 안 감 (content-tplrec.js · 모르면 예전 글)
  var conf = (SETS[cur] || {}).confirm || {};   // ✅ 컨펌한 대본 {열쇠: {at, title}} — 편집 믹서 촬영실은 이것만 보여 준다 (맥 동기화가 설정.json 으로 내려 줌)
  var live = sc.items.filter(function(x){ return !isGone("script", sid(x)) });
  /* ⏳ 컨펌 전 · ✅ 컨펌 후 탭 (2026-12-24 동욱 「대본에 컨펌전 대본 컨펌후대본으로 탭을 나누는 방향으로」) — 나누는 기준은 📝 레퍼런스 보기와 같은 dfLocked(✅ 컨펌 · 확정 상태).
     관제 · 참고 페이지 · 레퍼런스 보기에서 특정 대본으로 오면(SC_JUMP) 그 대본이 있는 탭을 먼저 연다. 컨펌 · 취소하면 카드가 다른 탭으로 옮겨 간다(지금 탭은 그대로) */
  var cntOf = function(t){ return live.filter(function(x){ return scTabOf(x) === t }).length }, nDone = cntOf("post"), nPre = cntOf("pre"), nArch = cntOf("arch");
  var jumpX = SC_JUMP && SC_TAB === "script" && live.filter(function(x){ return sid(x) === SC_JUMP })[0];
  if(ui.scTb !== cur){ ui.scTb = cur; ui.scT = ""; ui.scTAuto = false }   // 브랜드를 바꾸면 그 브랜드에서 유효한 탭으로 새로 (컨펌 후 탭에 있다가 컨펌 전만 있는 브랜드로 가면 빈 탭이 열렸다)
  if(jumpX){ ui.scT = scTabOf(jumpX); ui.scTAuto = false }   // 컨펌 정보(ct.set)가 오기 전이면 바뀔 수 있어, 와서 다시 그릴 때 다시 맞춘다(SC_JUMP 를 아직 안 놓았으므로)
  else if(!SC_TABS[ui.scT] || (ui.scT === "arch" && !nArch) || (ui.scTAuto && SETS_LIVE)){ ui.scT = nPre || !nDone ? "pre" : "post"; ui.scTAuto = !SETS_LIVE }   // 손으로 고른 탭이 아니라 ct.set 오기 전 임시로 정한 탭이면 다시 정한다
  var t = ui.scT, tabBtn = function(k, n){ return "<button role=\"tab\" class=\"" + (t === k ? "on" : "") + "\" aria-selected=\"" + (t === k) + "\" data-act=\"sctab\" data-v=\"" + k + "\">" + SC_TABS[k] + " · " + n + "</button>" };
  if(live.length) h += "<div class=\"seg sc-tabs\" role=\"tablist\" aria-label=\"대본 컨펌\">" + tabBtn("pre", nPre) + tabBtn("post", nDone) + (nArch ? tabBtn("arch", nArch) : "") + "</div>";   /* 📦 보관 탭은 보관한 것이 있을 때만 */
  if(!live.length) h += "<p class=\"empty\">대본을 모두 지웠어요. 아래 「지운 것」에서 되돌릴 수 있어요.</p>";
  else if(t === "post" && !nDone) h += "<p class=\"empty\">아직 컨펌한 대본이 없어요 — 「⏳ 컨펌 전」에서 ✅ 컨펌을 누르면 여기로 와요.</p>";
  else if(t === "pre" && !nPre) h += "<p class=\"empty\">컨펌 전 대본이 없어요 — " + [nDone ? "「✅ 컨펌 후」" : "", nArch ? "「📦 보관」" : ""].filter(Boolean).join(" · ") + " 탭에서 보세요.</p>";
  var shown = scShown(sc, t), pickI = -1;
  if(jumpX){ var wb = ""; try{ wb = new URLSearchParams(location.search).get("b") || "" }catch(e){}   /* 다른 브랜드가 열린 동안은 고르지 않는다(월요일 W 번호는 브랜드마다 같다) */
    if(!wb || wb === cur){ var jh = shown.map(function(y){ return y.id }).indexOf(SC_JUMP); if(jh >= 0){ ui.scSel = Object.assign({}, ui.scSel); ui.scSel[scSelKey()] = { id: shown[jh].id, i: jh } } } }
  pickI = scPickIdx(shown);
  if(shown.length > 1) h += scNavHtml(shown, pickI, t);
  (pickI >= 0 ? [shown[pickI]] : []).forEach(function(it){
    var x = it.x, i = it.i, k = sid(x), dk = " data-key=\"" + esc(k) + "\" data-label=\"" + esc(x.title) + "\"";
    var okBtn = function(label){ return "<button class=\"btn sm primary\" data-act=\"confirm\"" + dk + " title=\"" + (unlinked ? "이 브랜드는 촬영실 채널과 이어져 있지 않아 컨펌해도 촬영실로 자동으로 가지 않아요" : "이 대본으로 찍어요 — 편집 믹서 촬영실에 뜹니다") + "\">" + label + "</button>" };
    /* 컨펌 · 보관 · 지우기 — 카드 맨 위에서 바로 (2026-12-26). 끝까지 읽은 뒤에도 누르게 ✅ 컨펌만 아래에 하나 더 */
    var top = "<div class=\"sc-do\" role=\"group\" aria-label=\"이 대본 처리\">" + (t === "arch" ? "<button class=\"btn sm primary\" data-act=\"scunarch\"" + dk + ">↩ 보관에서 꺼내기</button>"
      : (conf[k] ? "<button class=\"btn sm\" data-act=\"unconfirm\"" + dk + ">컨펌 취소</button>" : okBtn("✅ 컨펌")) + "<button class=\"btn sm\" data-act=\"scarch\"" + dk + " title=\"목록에서 빼 두기 — 「📦 보관」 탭에서 다시 보고 꺼낼 수 있어요\">📦 보관</button>") + delBtn("script", k, x.title, "btn sm") + "</div>";
    h += "<section class=\"card sc-card" + (SC_HOLD && SC_HOLD.key === sid(x) && Date.now() < SC_HOLD.until - 1400 ? " scjump" : "") + "\"" + (conf[k] ? " data-conf=\"1\"" : "") + " data-sk=\"" + esc(sid(x)) + "\">" + top + "<div class=\"card-h\"><h3>" + txt(x.title) + "</h3><span class=\"n\">" + esc(recNo(x.rec || "")) + " · " + esc(conf[sid(x)] ? "컨펌함" : x.status || "") + " " + impBtn("script", x.title, x.title, recNo(x.rec || "")) + "</span></div>" +
      scToolsHtml(x) +   /* ✍️ 첨삭 · 🎯 템플릿 지정 — 제목 바로 밑 두 줄, 기본 접힘 (2026-12-27 동욱 「스크롤 쭉 내려서 수정해야되잖아」) */
      (x.concept ? "<p class=\"lead\" style=\"margin:0 0 4px\"><span class=\"tag i\">🧭 " + esc(x.concept) + "</span></p>" : "") +   /* 월요일 초안은 어느 촬영 콘셉트로 썼는지 */
      (x.meta ? "<p class=\"lead\">" + md(x.meta) + "</p>" : "") +
      (window.SCRIPT_WHY ? SCRIPT_WHY.html(x.why, cur + "|" + sid(x)) : "") +   /* 🔎 이 대본이 나온 길 — 키워드 · 참고 콘텐츠 · 고른 이유 · 가져온 점 (script-why.js · 관제 앱과 같은 부품) */
      traceBackHtml(sid(x)) +   /* 🧭 조사 기록이 있는 대본 — 키워드 · 콘텐츠 · 댓글 · 추천 칸으로 (content-trace.js) */
      (x.summary ? "<h4>스크립트 요약</h4>" + summaryFmt(x.summary) : "") +   // 제목·밑줄·번호로 (content-scriptfmt.js)
      (x.shoot ? "<details><summary>촬영 요약</summary><div style=\"margin-top:6px\">" + scriptFmt(x.shoot) + "</div></details>" : "") +
      (x.script ? "<details open><summary>대본 뼈대</summary><div id=\"sc-" + i + "\" style=\"margin-top:6px\">" + scriptFmt(x.script) + "</div></details>" : "") +
      sourceHtml(x.rec) +
      (x.todo ? "<details><summary>아직 정해야 할 것</summary><div style=\"margin-top:6px\">" + scriptFmt(x.todo) + "</div></details>" : "") +
      "<div class=\"acts\">" + (conf[sid(x)] ? "<span class=\"tag ok\">✅ 컨펌 " + esc(String(conf[sid(x)].at || "").slice(5, 10).replace("-", "/")) + (unlinked ? " — 촬영실 채널 연결 없음" : " — 촬영실에 떠요") + "</span>" : t !== "arch" ? okBtn(unlinked ? "✅ 컨펌" : "✅ 컨펌 — 촬영실로") : "") +
      (x.script ? "<button class=\"btn sm\" data-copy=\"sc-" + i + "\">대본 복사</button>" : "") +
      (t === "arch" ? "" : "<button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"s\" data-key=\"" + esc(sid(x)) + "\" title=\"이 대본에 맞는 레퍼런스 영상 · 장면별 자료\">🎬 레퍼런스 영상 보기</button>") +   /* 🎬 (content-watch.js) */
      (window.SCRIPT_WHY && (function(pg){ return pg.topic.length || pg.mix.length })(SCRIPT_WHY.pagesOf(x.why)) ? "<button class=\"btn sm\" data-act=\"scgo\" data-to=\"refpage\" data-key=\"" + esc(sid(x)) + "\" title=\"이 대본에 쓴 주제 레퍼런스와 내 촬영방식을 합친 장면\">📌 참고 페이지에서 보기</button>" : "") + (x.card ? "<span class=\"lead\" style=\"margin:0\">카드 · " + esc(String(x.card).split("/").pop().replace(/\.md$/, "")) + "</span>" : "") + "</div></section>";
  });
  h += extra + fold;
  var goneSc = goneListHtml("script", sc.items, sid, function(x){ return x.title });   // 🗑 로 지운 대본 — 되돌리기
  if(goneSc) h += "<section class=\"card\">" + goneSc + "</section>";
  return h;
}
/* 추천 근거 영상 댓글 다시 받기 — ct.set cmtReq {at} → 맥 동기화가 content_app.py cmts (Claude 없이, 1분 안팎). 추천을 새로 받으면 맥이 알아서 받는다 */
function cmtBtnHtml(){
  var r = (SETS[cur] || {}).cmtReq, d = part("cmts"), busy = !!(r && (!d || Date.parse(d.updatedAt) < Date.parse(r.at) - 5000));
  return "<button class=\"btn\" data-act=\"cmtreq\"" + (busy ? " disabled" : "") + ">" + (busy ? "맥이 댓글 받는 중…" : "레퍼런스 댓글 다시 받기 (좋아요 순 5개)") + "</button>";
}
