/* ── 브랜드 탭 그 자리에서 고치기 — 브랜드의 모든 칸(이름·채널·소개·타깃·첫 질문·훅 규칙·판매 상품·콘텐츠 축·필러·구매자 욕구·역할·단계)을
   칸마다 ✎ 고치기 · ✕ 빼기 · 넣기로 바로 바꾼다 (2026-11-17 동욱: "처음에 정한 게 기본값이 되는 게 아니라 모든 자체를 수정하고 뺄 수 있게").
   바꾼 것은 ct.set/<브랜드> profile 에 바로 쓰이고(Supabase), 맥 동기화가 볼트 브랜드.json 정본에 적는다 → ct.data/<브랜드> 도 따라 바뀐다.
   맥이 받기 전에도 화면이 바뀐 값으로 보이게 B() 가 profile 을 겹쳐 본다. 레퍼런스 채널·포맷·주제 은행은 볼트 레퍼런스 카드가 정본이라 여기서 고치지 않는다. */
var PROF_KEYS = ["concept", "shootStyle", "shootOnly", "shootRefs", "concepts", "name", "handle", "one", "target", "firstQuestion", "hook", "products", "identity", "roles", "stages"];
/* 목록 칸 — 어디에 있고, 한 줄 글과 어떻게 오가나 (짝 칸은 「앞 — 뒤」로 적는다) */
var PLIST = {
  "identity.axes": { label: "콘텐츠 축", hint: "콘텐츠 축 넣기", what: "이 채널이 꾸준히 다루는 큰 주제 갈래예요. 모든 영상은 이 중 하나에 속해요." },
  "identity.needs": { label: "구매자 욕구", hint: "구매자 욕구 넣기", what: "내 상품을 사는 사람이 진짜 원하는 것이에요. 영상 분석의 「구매 욕구 검증」이 이걸 기준으로 봐요." },
  "identity.pillars": { label: "필러", hint: "A — 이 필러가 다루는 것", pair: ["id", "name"], what: "콘텐츠 축을 실제 영상 시리즈로 나눈 기둥이에요(A·B·C… 표시). 추천과 참고 페이지가 「어느 필러 영상인지」 붙일 때 써요." },
  "roles": { label: "역할", hint: "풀링 — 사람을 모으기", pair: ["name", "what"] },
  "shootRefs": { label: "레퍼런스", hint: "SBS 동물농장 — 동물을 따라가는 다정한 내레이션 (이름이나 링크 — 가져올 것)", pair: ["name", "what"], what: "이 컨셉과 닮은 프로그램 · 채널 · 영상이에요. 「이름이나 링크 — 무엇을 가져올지」로 적으면 추천과 대본이 그 결을 참고해요(그대로 따라 하지는 않아요)." },
  "stages": { label: "단계", hint: "궁금 의문 — 저건 왜 저래?", pair: ["name", "what"] }
};
function profNow(){
  var b = B() || {}, o = {};
  PROF_KEYS.forEach(function(k){ if(b[k] != null) o[k] = JSON.parse(JSON.stringify(b[k])) });
  o.identity = o.identity || {}; o.products = o.products || [];
  return o;
}
function pget(o, path){ return path.split(".").reduce(function(a, k){ return a ? a[k] : undefined }, o) }
function pset(o, path, v){ var ks = path.split("."), t = o; ks.slice(0, -1).forEach(function(k){ t = t[k] = t[k] || {} }); t[ks[ks.length - 1]] = v }
function itemText(def, x){ return def.pair ? x[def.pair[0]] + (x[def.pair[1]] ? " — " + x[def.pair[1]] : "") : x }
function itemParse(def, t){ t = t.trim(); if(!def.pair) return t; var i = t.indexOf("—"), o = {}; o[def.pair[0]] = (i < 0 ? t : t.slice(0, i)).trim(); o[def.pair[1]] = i < 0 ? "" : t.slice(i + 1).trim(); return o }
/* 고친 값 저장 — 상품 이름이 바뀌면 그 상품의 판매 단어(seeds)·비중(share)도 따라가고, 뺀 상품의 판매 단어는 같이 뺀다 */
function profSave(p, ren, axRen, keep){   // keep = 쓰던 칸(ui.pedit · pdraft)을 그대로 — 고치는 중에 칩을 켜고 꺼도 쓰던 글이 안 날아가게 (2026-12-18 검수)
  var patch = { profile: p }, names = (p.products || []).map(function(x){ return x.name });
  ren = ren || {}; axRen = axRen || {};   // 상품 이름 · 콘텐츠 축 이름이 바뀌면 그 씨앗 단어도 따라간다 (지운 축의 단어는 「축 없이」로)
  var sd = seedsOf().map(function(x){ return x.kind === "상품" && ren[x.product] ? Object.assign({}, x, { product: ren[x.product] }) : x.kind === "정체성" && x.axis && axRen[x.axis] ? Object.assign({}, x, { axis: axRen[x.axis] }) : x })
    .filter(function(x){ return x.kind !== "상품" || names.indexOf(x.product) >= 0 });
  if(JSON.stringify(sd) !== JSON.stringify(seedsOf())) patch.seeds = sd;
  var sh = (SETS[cur] || {}).share; if(sh){ var ns = {}; Object.keys(sh).forEach(function(k){ var nk = ren[k] || k; if(names.indexOf(nk) >= 0) ns[nk] = sh[k] }); patch.share = ns }
  /* 1초 넘게 뒤로 — 맥 · 옛 자료의 초 단위 시각(…00Z)과 글자로 견줘도 새것으로 보이게 */
  p._at = new Date(Math.max(Date.now(), tms((RAW[cur] || {}).profileAt) + 1000, tms(((SETS[cur] || {}).profile || {})._at) + 1000)).toISOString();   // 앱에서 고친 때 — 맥은 이보다 새로 고친 것만 볼트에 적고, 앱은 볼트가 이보다 새로우면 볼트를 따른다 (2026-12-11 동욱 「볼트의 내용으로 업데이트 되는거」)
  if(!keep){ ui.pedit = ""; ui.pdraft = {} } setS(patch);
}
function draft(key, val){ return (ui.pdraft || {})[key] != null ? ui.pdraft[key] : (val == null ? "" : val) }
function editBtns(key){ return "<button class=\"btn sm primary\" data-act=\"psave\" data-k=\"" + esc(key) + "\">저장</button><button class=\"btn sm\" data-act=\"pcancel\">취소</button>" }
function penBtn(key, label){ return "<button class=\"mk\" data-act=\"pedit\" data-k=\"" + esc(key) + "\" aria-label=\"" + esc(label) + " 고치기\" title=\"고치기\">✎</button>" }
/* 글 칸 하나 — 보기 ↔ 고치기 */
function ptextHtml(key, label, multi){
  var v = profNow()[key] || "";
  if(ui.pedit === key) return "<div class=\"pfield\"><span class=\"pl\">" + esc(label) + "</span>" +
    (multi ? "<textarea data-pfin=\"" + key + "\" rows=\"3\">" + esc(draft(key, v)) + "</textarea>" : "<input type=\"text\" data-pfin=\"" + key + "\" value=\"" + esc(draft(key, v)) + "\">") +
    "<div class=\"acts\">" + editBtns(key) + "</div></div>";
  return "<div class=\"pfield\"><span class=\"pl\">" + esc(label) + "</span><div class=\"pv\"><span>" + (v ? esc(v) : "<span class=\"muted\">비어 있음</span>") + "</span>" + penBtn(key, label) + "</div></div>";
}
/* 🧭 컨셉 — 여러 개를 넣고, 하나씩 켜고 끈다 (브랜드.json concepts [{id, title, dir, shoot, refs:[{name, what}], on}] + shootOnly).
   한 컨셉 = 제목 · 방향(누구에게 · 무엇을 · 왜) · 촬영 방식(어떻게 찍나) · 레퍼런스(닮은 프로그램 · 채널 · 영상). 켜진 컨셉만 추천 · 대본에 실린다(conceptParams → send).
   쓰거나 고칠 때 「✨ Claude로 다듬기」 → cmd conceptfix → 맥 Claude 가 컨셉 다듬기.json(ct.data .conceptfix)에 다듬은 안을 쓰고, 「이 안으로 바꾸기」로 칸에 채운 뒤 저장.
   옛 칸(concept · shootStyle · shootRefs)만 있으면 컨셉 하나로 읽는다. 저장하면 concepts 로 옮겨 적는다.
   (2026-12-10 「브랜드 페이지에 내가 어떤 컨셉과 방향의 채널인지 써놓을테니」 → 12-11 「어떤 방식의 컨텐츠를 찍을거라는 설명 … 끄고 켜기」 · 「촬영 컨텐츠 컨셉 … 레퍼런스」
    · 「이 컨셉방향은 한개로 국한되지 않고 다양하게 추가로 … 쓰기 할때 클로드로 같이 교정해서 집어넣기」) */
function conceptsOf(b){
  b = b || B() || {};
  if(Array.isArray(b.concepts)) return b.concepts;
  return (b.concept || b.shootStyle || (b.shootRefs || []).length) ? [{ id: "c0", title: "", dir: b.concept || "", shoot: b.shootStyle || "", refs: b.shootRefs || [], on: true }] : [];
}
function conceptHas(c){ return !!(String(c.title || "").trim() || c.dir || c.shoot || (c.refs || []).length) }   // 이름 한 줄만 있어도 컨셉 (2026-12-18 「이름 한 줄만 써도 저장 · 추천에 실리게」)
function conceptShort(t){ t = String(t || "").split(/\n|[.。,，·—]| - /)[0].trim(); return t.length > 16 ? t.slice(0, 15) + "…" : t }
function conceptName(c, i){   // 화면 · 맥에 쓰는 이름 — 이름이 없는 옛 자료는 방향(없으면 촬영 방식 · 레퍼런스) 첫 마디로 알아보게
  var r = (c.refs || [])[0];
  return String(c.title || "").trim() || conceptShort(c.dir) || conceptShort(c.shoot) || conceptShort(r && r.name) || "컨셉 " + ((i || 0) + 1);
}
function conceptsOn(b){ return conceptsOf(b).filter(function(c){ return c.on !== false && conceptHas(c) }) }
function shootOnly(){ var b = B() || {}; return b.shootOnly !== false }
function conceptParams(b){   // 맥에 보내는 일에 싣는 것 — 켜진 컨셉 전부 + 예전 이름(concept · shoot)으로도 (맥 규칙이 둘 다 읽는다)
  b = b || B() || {};
  var all = conceptsOf(b), on = all.filter(function(c){ return c.on !== false && conceptHas(c) }); if(!on.length) return null;
  var nm = function(c){ return conceptName(c, all.indexOf(c)) };
  var tag = function(c, t){ return t ? (on.length > 1 ? "[" + nm(c) + "] " : "") + t : "" };
  var o = { concepts: on.map(function(c){ return { title: nm(c), dir: c.dir || "", shoot: c.shoot || "", refs: c.refs || [], nameOnly: !(c.dir || c.shoot || (c.refs || []).length) } }) };
  var dir = on.map(function(c){ return c.dir ? tag(c, c.dir) : !(c.shoot || (c.refs || []).length) ? "[" + nm(c) + "] 이름만 적은 컨셉 — 이 이름이 말하는 방향을 따른다" : "" }).filter(Boolean).join("\n\n");   // 이름만 적은 컨셉도 합친 방향에 실린다
  var sh = on.map(function(c){ return tag(c, c.shoot) }).filter(Boolean).join("\n\n");
  var refs = [].concat.apply([], on.map(function(c){ return c.refs || [] }));
  if(dir) o.concept = dir;
  if(sh || refs.length) o.shoot = { style: sh, only: b.shootOnly !== false, refs: refs };
  return o;
}
function conceptSendParams(b){ return conceptParams(b) || { concepts: [], concept: "" } }   // 맥에 보내는 일 — 모두 꺼졌으면 「컨셉 없음」을 분명히(맥이 동기화 전 브랜드.json 의 옛 컨셉으로 채우지 않게)
function refsText(refs){ return (refs || []).map(function(r){ return r.name + (r.what ? " — " + r.what : "") }).join("\n") }
function refsParse(t){ return String(t || "").split("\n").map(function(l){ return l.trim() }).filter(Boolean).map(function(l){ var i = l.indexOf("—"); return i < 0 ? { name: l, what: "" } : { name: l.slice(0, i).trim(), what: l.slice(i + 1).trim() } }) }
function cxVal(f){ var el = document.querySelector("[data-pfin=\"cx." + f + "\"]"); return el ? el.value.trim() : "" }
function cxEditHtml(c){   // 쓰기 · 고치기 칸 — 넣은 글은 ui.pdraft 에 남아 다시 그려도 그대로
  var fix = part("conceptfix"), busy = openCmd("conceptfix"), id = c.id || "new";
  var prop = fix && fix.for === id && !busy && fix.updatedAt && (!ui.cxAsk || Date.parse(fix.updatedAt) >= Date.parse(ui.cxAsk)) ? fix : null;
  var f = function(k, label, v, multi, ph){ return "<label class=\"pfield\"><span class=\"pl\">" + label + "</span>" + (multi ? "<textarea data-pfin=\"cx." + k + "\" rows=\"" + multi + "\" placeholder=\"" + esc(ph) + "\">" + esc(draft("cx." + k, v)) + "</textarea>" : "<input type=\"text\" data-pfin=\"cx." + k + "\" placeholder=\"" + esc(ph) + "\" value=\"" + esc(draft("cx." + k, v)) + "\">") + "</label>" };
  return "<div class=\"cx-edit\">" +
    "<p class=\"it-d\">이름 한 줄만 써도 저장되고 추천에 실려요. 아래 방향 · 촬영 방식 · 레퍼런스는 <b>선택</b>이에요 — 적을수록 더 정확해져요.</p>" +
    f("title", "이름 <span class=\"tag ok\">이것만 써도 돼요</span>", c.title, 0, "예) 염소 관찰 다큐 · 농장주의 장바구니 비교") +
    f("dir", "방향 — 누구에게 · 무엇을 · 왜 <span class=\"muted\">(선택)</span>", c.dir, 4, "예) 건강한 식탁을 고르는 사람에게, 농장주가 직접 키우고 고른 기준을 알려 준다 · 효능 표현은 쓰지 않는다") +
    f("shoot", "촬영 방식 — 어떻게 찍나 <span class=\"muted\">(선택)</span>", c.shoot, 4, "예) 관찰 다큐 — 미리 짠 장면 없이 그날 일어난 일을 따라 찍고, 내레이션으로 「왜 그럴까」를 풀어 준다") +
    f("refs", "레퍼런스 — 한 줄에 하나, 「이름이나 링크 — 가져올 것」 <span class=\"muted\">(선택)</span>", refsText(c.refs), 3, "SBS 동물농장 — 동물을 따라가는 다정한 내레이션") +
    "<div class=\"acts\"><button class=\"btn sm primary\" data-act=\"cxsave\" data-id=\"" + esc(id) + "\">저장</button><button class=\"btn sm\" data-act=\"cxcancel\">취소</button>" +
    "<button class=\"btn sm\" data-act=\"cxfix\" data-id=\"" + esc(id) + "\"" + (busy ? " disabled" : "") + ">" + (busy ? "Claude가 다듬는 중…" : "✨ Claude로 다듬기") + "</button></div>" +
    (busy ? "<p class=\"note\">맥 Claude가 쓴 글을 다듬고 있어요 (1~3분, 맥이 켜져 있어야 해요). 그동안 칸을 더 고쳐도 돼요.</p>" : "") +
    (prop ? "<div class=\"cx-prop\"><b>✨ Claude가 다듬은 안</b>" +
      (prop.title ? "<div class=\"it-d\">이름</div><p>" + esc(prop.title) + "</p>" : "") +
      (prop.dir ? "<div class=\"it-d\">방향</div><p class=\"concept-v\">" + esc(prop.dir) + "</p>" : "") +
      (prop.shoot ? "<div class=\"it-d\">촬영 방식</div><p class=\"concept-v\">" + esc(prop.shoot) + "</p>" : "") +
      ((prop.refs || []).length ? "<div class=\"it-d\">레퍼런스</div><p class=\"concept-v\">" + esc(refsText(prop.refs)) + "</p>" : "") +
      (prop.notes ? "<div class=\"it-d\">고친 점</div><p class=\"concept-v\">" + esc([].concat(prop.notes).join("\n")) + "</p>" : "") +
      "<div class=\"acts\"><button class=\"btn sm primary\" data-act=\"cxuse\">이 안으로 칸 채우기</button></div><p class=\"lead\">칸에 채운 뒤 더 고치고 「저장」을 눌러야 들어가요.</p></div>" : "") +
    "</div>";
}
/* 🧭 컨셉 칸 — 맨 위 칩 한 줄에서 여러 컨셉을 한눈에 켜고 끄고(여러 개 동시) · ✕로 하나씩 지우고 · ＋로 더한다.
   글(방향 · 촬영 방식 · 레퍼런스)은 컨셉마다 접힌 「자세히 · 고치기」 안에 (2026-12-18 동욱 「여러 컨셉을 + 추가, 개별 삭제, 복수 활성 선택이 한눈에」) */
function conceptHtml(){
  var list = conceptsOf(), only = shootOnly(), on = conceptsOn(), ed = ui.pedit || "";
  var nm = conceptName;
  var chips = list.map(function(c, i){
    var id = c.id || "c" + i, off = c.on === false;
    return "<span class=\"cxc" + (off ? "" : " on") + "\"><button class=\"cxc-t\" data-act=\"cxon\" data-id=\"" + esc(id) + "\" aria-pressed=\"" + !off + "\" title=\"" + (off ? "누르면 켜요" : "누르면 꺼요") + "\"><i aria-hidden=\"true\">" + (off ? "○" : "✓") + "</i>" + esc(nm(c, i)) + "</button>" +
      "<button class=\"cxc-x\" data-act=\"cxdel\" data-id=\"" + esc(id) + "\" aria-label=\"" + esc(nm(c, i)) + " 지우기\" title=\"이 컨셉 지우기\">✕</button></span>";
  }).join("") + (ed === "cx:new" ? "" : "<button class=\"chip dash cxc-add\" data-act=\"cxnew\">＋ 컨셉" + (list.length ? "" : " 쓰기") + "</button>");
  var sum = !list.length ? "이 채널이 누구에게 무엇을 · 어떻게 찍어 보여 줄지 컨셉을 써 두세요. 여러 개 넣고, 칩을 눌러 여러 개를 같이 켤 수 있어요."
    : on.length ? "켜진 컨셉 " + on.length + "개 — " + on.map(function(c){ return "「" + conceptName(c, list.indexOf(c)) + "」" }).join(" ") + "를 씨앗단어 추천 · 기준단어 추천 · 콘텐츠 추천 · 대본이 가장 먼저 따라요."
    : "모두 꺼져 있어요 — 지금은 컨셉 없이 브랜드 정보로만 추천해요. 칩을 눌러 켜세요.";
  var rows = list.map(function(c, i){
    var id = c.id || "c" + i;
    if(ed === "cx:" + id) return "<div class=\"cx\"><b>「" + esc(nm(c, i)) + "」 고치기</b>" + cxEditHtml(Object.assign({}, c, { id: id })) + "</div>";
    var key = "cx:" + id, open = (ui.wOpen || {})[key], off = c.on === false, bare = !(c.dir || c.shoot || (c.refs || []).length);
    return "<details class=\"wbox cxd" + (off ? " off" : "") + "\" data-wbox=\"" + esc(key) + "\"" + (open ? " open" : "") + "><summary><b>" + esc(nm(c, i)) + "</b><span class=\"wsum\">" + (off ? "꺼짐" : "켜짐") + " · 자세히 · 고치기</span></summary><div class=\"wbody\">" +
      (c.dir ? "<div class=\"it-d\">방향</div><p class=\"concept-v\">" + esc(c.dir) + "</p>" : "") +
      (c.shoot ? "<div class=\"it-d\">촬영 방식</div><p class=\"concept-v\">" + esc(c.shoot) + "</p>" : "") +
      ((c.refs || []).length ? "<div class=\"it-d\">레퍼런스</div><ul class=\"cx-refs\">" + c.refs.map(function(r){ var u = /^https?:\/\//.test(r.name); return "<li>" + (u ? "<a href=\"" + esc(r.name) + "\" target=\"_blank\" rel=\"noopener\">" + esc(r.name) + "</a>" : "<b>" + esc(r.name) + "</b>") + (r.what ? " — " + esc(r.what) : "") + "</li>" }).join("") + "</ul>" : "") +
      (bare ? "<p class=\"it-d\">이름만 적은 컨셉이에요 — 추천 · 대본은 이 이름의 결을 따라요. 방향 · 촬영 방식을 더 적으면 더 정확해져요(선택).</p>" : "") +
      "<div class=\"acts\"><button class=\"btn sm\" data-act=\"cxedit\" data-id=\"" + esc(id) + "\">✎ 고치기</button></div></div></details>";
  }).join("");
  return "<section class=\"card concept\"><div class=\"card-h\"><h3>🧭 컨셉</h3><span class=\"num muted\">" + (list.length ? "켜짐 " + on.length + " / " + list.length : "") + "</span></div>" +
    (list.length || ed !== "cx:new" ? "<div class=\"chips cxcs\" role=\"group\" aria-label=\"컨셉 켜고 끄기\">" + chips + "</div>" : "") +
    "<p class=\"lead\" style=\"margin-top:8px\">" + esc(sum) + "</p>" +
    rows +
    (ed === "cx:new" ? "<div class=\"cx\"><b>새 컨셉</b>" + cxEditHtml({ id: "new" }) + "</div>" : "") +
    (on.length ? "<div class=\"chips shoot-only\" role=\"group\" aria-label=\"컨셉에 얼마나 맞출지\" style=\"margin-top:10px\">" +
      "<button class=\"chip" + (only ? " on" : "") + "\" data-act=\"shootonly\" data-v=\"1\" aria-pressed=\"" + only + "\">켜진 컨셉으로만</button>" +
      "<button class=\"chip" + (only ? "" : " on") + "\" data-act=\"shootonly\" data-v=\"0\" aria-pressed=\"" + !only + "\">컨셉 + 넓게</button></div>" +
      "<p class=\"lead\" style=\"margin-top:6px\">" + (only ? "추천과 대본이 켜진 컨셉 안에서만 나와요." : "켜진 컨셉을 중심에 두고, 더 잘 맞는 다른 형식(인터뷰 · 비교 실험 · 브이로그 …)도 섞어 추천해요 — 다른 형식이면 「다른 형식」이라고 표시해요.") + "</p>" : "") +
    "</section>";
}
function cxAct(name, el){   // 컨셉 쓰기 · 고치기 · 켜기 · 빼기 · Claude 다듬기
  var id = el && el.dataset.id;
  if(!/^(cxnew|cxedit|cxcancel|cxsave|cxdel|cxon|cxfix|cxuse)$/.test(name)) return false;
  if(pastOn() && name !== "cxcancel"){ toast(PAST_BLOCK); return true }
  var p = profNow(), list = conceptsOf().map(function(c, i){ return Object.assign({}, c, { id: c.id || "c" + i }) });
  var put = function(l, keep){ p.concepts = l; p.concept = ""; p.shootStyle = ""; p.shootRefs = []; profSave(p, null, null, keep) };   // 옛 칸은 비우고 concepts 하나로 · keep = 고치던 칸 그대로
  if(name === "cxnew" || name === "cxedit"){ ui.pedit = "cx:" + (name === "cxnew" ? "new" : id); ui.pdraft = {}; ui.cxAsk = new Date().toISOString(); /* 칸을 연 뒤에 받은 다듬기 안만 보인다(예전 안이 새 컨셉에 뜨지 않게) */ render(); var f = document.querySelector("[data-pfin=\"cx.title\"]"); if(f) f.focus(); return true }
  if(name === "cxcancel"){ ui.pedit = ""; ui.pdraft = {}; render(); return true }
  if(name === "cxon"){ list.forEach(function(c){ if(c.id === id) c.on = c.on === false }); put(list, true); return true }   // 쓰던 칸(새 컨셉 · 고치기)은 그대로
  if(name === "cxdel"){ var di0 = list.map(function(c){ return c.id }).indexOf(id), dc = list[di0]; if(!dc || !confirm("「" + conceptName(dc, di0) + "」을 뺄까요?")) return true; put(list.filter(function(c){ return c.id !== id }), ui.pedit !== "cx:" + id); return true }   // 지운 그 컨셉을 고치던 중이 아니면 쓰던 칸 그대로
  var cur0 = { title: cxVal("title"), dir: cxVal("dir"), shoot: cxVal("shoot"), refs: refsParse(cxVal("refs")) };
  if(name === "cxsave"){
    if(!conceptHas(cur0)){ alert("이름 한 줄은 적어 주세요. 방향 · 촬영 방식 · 레퍼런스는 선택이에요."); return true }
    if(id === "new") list.push(Object.assign({ id: "c" + Date.now().toString(36), on: true }, cur0));
    else list = list.map(function(c){ return c.id === id ? Object.assign({}, c, cur0) : c });
    put(list); return true;
  }
  if(name === "cxfix"){
    if(!conceptHas(cur0)){ alert("다듬을 글을 먼저 조금이라도 적어 주세요."); return true }
    ui.cxAsk = new Date().toISOString();
    var bb = B() || {};
    send("conceptfix", "컨셉 다듬기 — " + (cur0.title || "새 컨셉"), { for: id, draft: cur0, others: list.filter(function(c){ return c.id !== id }).map(function(c){ return { title: conceptName(c, list.indexOf(c)), dir: c.dir || "", shoot: c.shoot || "" } }),
      brand: { name: bb.name || "", one: bb.one || "", target: bb.target || "", products: (bb.products || []).map(function(x){ return x.name }) } });
    return true;
  }
  if(name === "cxuse"){ var pr = part("conceptfix") || {}; ui.pdraft = Object.assign({}, ui.pdraft, { "cx.title": pr.title || cur0.title, "cx.dir": pr.dir || cur0.dir, "cx.shoot": pr.shoot || cur0.shoot, "cx.refs": pr.refs ? refsText(pr.refs) : refsText(cur0.refs) }); render(); return true }
  return true;
}
/* 목록 칸 — 줄마다 ✎ · ✕, 맨 아래 넣기 */
function plistHtml(path){
  var def = PLIST[path], list = pget(profNow(), path) || [];
  return "<div class=\"pfield\"><span class=\"pl\">" + esc(def.label) + " <span class=\"num muted\">" + list.length + "</span></span>" + (def.what ? "<div class=\"it-d\">" + esc(def.what) + "</div>" : "") + "<div class=\"list\">" + list.map(function(x, i){
    var key = path + ":" + i;
    if(ui.pedit === key) return "<div class=\"it\"><div class=\"it-m\"><input type=\"text\" data-pfin=\"" + esc(key) + "\" value=\"" + esc(draft(key, itemText(def, x))) + "\"><div class=\"acts\">" + editBtns(key) + "</div></div></div>";
    return "<div class=\"it\"><div class=\"it-m\">" + (def.pair ? "<div><b>" + esc(x[def.pair[0]]) + "</b>" + (x[def.pair[1]] ? " " + esc(x[def.pair[1]]) : "") + "</div>" : "<div>" + esc(x) + "</div>") + "</div>" +
      penBtn(key, def.label) + "<button class=\"mk no\" data-act=\"pdel\" data-k=\"" + esc(key) + "\" aria-label=\"빼기\" title=\"빼기\">✕</button></div>";
  }).join("") + "</div>" +
    "<div class=\"row2\" style=\"margin-top:6px\"><input type=\"text\" data-pfin=\"" + esc(path + ":new") + "\" placeholder=\"" + esc(def.hint) + "\" value=\"" + esc(draft(path + ":new", "")) + "\"><button class=\"btn sm\" data-act=\"padd\" data-k=\"" + esc(path) + "\">넣기</button></div></div>";
}
/* 판매 상품 — 상품마다 상자 하나(.pbox): 위 띠는 상품(이름·설명 ✎ · 상품 ✕), 안쪽은 그 상품의 판매 단어(씨앗).
   상품 줄과 단어 줄이 같은 모양이라 헷갈리던 것을 나눔 (2026-11-17 동욱 「판매 상품과 단어가 구별되게」) — 맨 아래 ＋ 상품 더하기 */
function productsHtml(){
  var ps = profNow().products;
  return ps.map(function(p, i){
    var key = "prod:" + i;
    var head = ui.pedit === key ?
      "<div class=\"it-m\"><div class=\"prow\" style=\"margin-top:0\"><input type=\"text\" data-pfin=\"" + key + ":name\" maxlength=\"30\" placeholder=\"상품 이름\" value=\"" + esc(draft(key + ":name", p.name)) + "\">" +
        "<input type=\"text\" data-pfin=\"" + key + ":what\" maxlength=\"120\" placeholder=\"무엇을 파나 (한 줄)\" value=\"" + esc(draft(key + ":what", p.what)) + "\"></div><div class=\"acts\">" + editBtns(key) + "</div></div>"
      : "<div class=\"it-m\"><span class=\"tag p\">상품 " + (i + 1) + "</span><div class=\"pn\">" + esc(p.name) + "</div>" + (p.what ? "<div class=\"it-d\">" + esc(p.what) + "</div>" : "") + "</div>" +
        penBtn(key, p.name) + "<button class=\"mk no\" data-act=\"pdelprod\" data-i=\"" + i + "\" aria-label=\"" + esc(p.name) + " 빼기\" title=\"상품 빼기\">✕</button>";
    return "<div class=\"pbox\"><div class=\"pbox-h\">" + head + "</div><div class=\"pbox-b\">" + productWordsHtml(p.name) + "</div></div>";
  }).join("") +
    "<h4>＋ 상품 더하기</h4><div class=\"prow\"><input type=\"text\" data-pfin=\"prod:new:name\" maxlength=\"30\" placeholder=\"새 상품 이름\" value=\"" + esc(draft("prod:new:name", "")) + "\">" +
    "<input type=\"text\" data-pfin=\"prod:new:what\" maxlength=\"120\" placeholder=\"무엇을 파나 (한 줄)\" value=\"" + esc(draft("prod:new:what", "")) + "\"><button class=\"btn sm primary\" data-act=\"paddprod\">더하기</button></div>";
}
function pval(key){ var el = [].filter.call(document.querySelectorAll("[data-pfin]"), function(x){ return x.dataset.pfin === key })[0]; return el ? el.value.trim() : "" }
function profAct(name, el){
  var k = el && el.dataset.k, p = profNow();
  if(name === "pedit"){ ui.pedit = k; ui.pdraft = {}; render(); var f = [].filter.call(document.querySelectorAll("[data-pfin]"), function(x){ return x.dataset.pfin.indexOf(k) === 0 })[0]; if(f) f.focus(); return true }
  if(cxAct(name, el)) return true;   // 🧭 컨셉 여러 개
  if(name === "shootonly"){ if(pastOn()){ toast(PAST_BLOCK); return true } p.shootOnly = el.dataset.v === "1"; profSave(p, null, null, true); var fv = el.dataset.v; setTimeout(function(){ var f = document.querySelector(".shoot-only [data-act=shootonly][data-v=\"" + fv + "\"]"); if(f) f.focus() }, 0); return true }   // 다시 그려도 키보드 초점은 누른 칩에   // 🎬 이 방식으로만 / 이 방식 + 넓게
  if(name === "pcancel"){ ui.pedit = ""; ui.pdraft = {}; render(); return true }
  if(name === "psave"){
    if(k.indexOf("prod:") === 0){
      var i = +k.split(":")[1], nm = pval(k + ":name"), old = p.products[i].name, ren = {};
      if(!nm){ alert("상품 이름을 적어 주세요."); return true }
      if(p.products.some(function(x, j){ return j !== i && x.name === nm })){ alert("같은 이름의 상품이 이미 있어요."); return true }
      if(nm !== old) ren[old] = nm;
      p.products[i] = Object.assign({}, p.products[i], { name: nm, what: pval(k + ":what") }); profSave(p, ren); return true;
    }
    if(k.indexOf(":") > 0){ var path = k.split(":")[0], j = +k.split(":")[1], t = pval(k), arr = pget(p, path) || [];
      var oldItem = arr[j], axRen = {};
      if(!t){ arr.splice(j, 1) } else arr[j] = itemParse(PLIST[path], t);
      if(path === "identity.axes" && t && oldItem && oldItem !== arr[j]) axRen[oldItem] = arr[j];
      pset(p, path, arr); profSave(p, null, axRen); return true }
    p[k] = pval(k); profSave(p); return true;
  }
  if(name === "pdel"){ var pp = k.split(":")[0], jj = +k.split(":")[1], a2 = pget(p, pp) || [];
    if(!confirm("「" + itemText(PLIST[pp], a2[jj]) + "」을 뺄까요?")) return true;
    a2.splice(jj, 1); pset(p, pp, a2); profSave(p); return true }
  if(name === "padd"){ var t2 = pval(k + ":new"); if(!t2){ alert("넣을 내용을 적어 주세요."); return true }
    var a3 = (pget(p, k) || []).concat([itemParse(PLIST[k], t2)]); pset(p, k, a3); profSave(p); return true }
  if(name === "pdelprod"){ var di = +el.dataset.i, dn = p.products[di].name;
    if(!confirm("「" + dn + "」 상품을 뺄까요? 이 상품의 상품 기준단어도 같이 빠져요.")) return true;
    p.products.splice(di, 1); profSave(p); return true }
  if(name === "paddprod"){ var nn = pval("prod:new:name"); if(!nn){ alert("새 상품 이름을 적어 주세요."); return true }
    if(p.products.some(function(x){ return x.name === nn })){ alert("같은 이름의 상품이 이미 있어요."); return true }
    p.products.push({ name: nn, what: pval("prod:new:what"), share: 5 }); profSave(p); return true }
  return false;
}
