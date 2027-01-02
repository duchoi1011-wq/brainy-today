/* ── 🎛 템플릿 워크플로우 — 그림 보고 고르고, 내 소재 · 지시를 얹어 결과를 보고 적용 (2026-12-28 동욱 「내 탬플릿활용 방법도 이런 ux ui 로 진행하도록하자.
   내가 탬플릿들 보고 지정해서 넣을 수 있도록 이렇게 큰 틀로도 하지만 세부 지정 부분들을 열어서 명령 할수 있고말이지. 기획과 촬영등 탬플릿이 진행되는 일들은 이렇게
   힉스필드나 드리미처럼 워크플로우로 갖추자 . 소재와 탬플릿 프롬프트 등을 넣는 방식으로 … 대본이든 연출이든 각 카테고리별 추천별 등등으로 내가 지정해서 넣으면
   그 템플릿과 소재등이 결합해서 결과물이 되게 말이야」 · 참고 화면 = 드리미나 「이 템플릿 다시 만들기」: 왼쪽 「내 항목으로 바꾸기」(템플릿 · 참조 · 추가 지침 · 생성) + 오른쪽 큰 그림 갤러리).
   - 창 하나(ui.tplFlow) — 「🧩 내 조합」(① 전체 📝 대본 · 🎬 연출 템플릿 ② 펼치는 구간마다 📝 · 🎬 따로 고르기 · 바꾸기 · 빼기 + 대본 지시 · 연출 지시 · 이 구간 소재
     ③ 📚 내 소재(직접 쓰기 · 기존 자료 고르기) ④ ✍️ 추가 지침 ⑤ 결합 결과 — 실제 값 · 원고 대조 · 한 번에 복사) · 「이 템플릿으로 만들기」 큰 그림 갤러리
     (💡 이 칸 추천 먼저 + 다른 후보 같이 · ⭐ · 전체 · 🏷 분류 탭 · 🎬 영상 유형 · 찾기 — 칸마다 따로 기억). 넓은 화면은 나란히, 폰(760 이하)은 두 칸을 위 버튼으로 바꾼다.
   - 구간 📝 대본 칸 = 대본 몫이 있는 템플릿만 · 🎬 연출 칸 = 연출 몫이 있는 템플릿만. 저장 모양은 예전 그대로(id · use · story) — 예전 구간의 id 가 연출 전용(자막 등)이면 🎬 칸에 보인다.
   - 고친 것은 「✓ 이 대본에 적용」 전까지 창 안 초안이다. 저장은 기존 자리 하나 — ct.set/<브랜드>.tplApply[대본 열쇠] (content-tplrec.js tplEntrySave):
     전체 = combo {script, story, layers, dir} + 그 층(layers — tplComboChanges 와 같은 계산 · 같은 템플릿 층은 세부(subs)까지 그대로) · 구간 = parts[{part, id, use, story, what, how, sayHow, mat, dir}] ·
     추가 지침 = prompt · 내 소재 = material {text, picks:[{t, src, url}]}. 손댄 칸만 바꾼다 — 대본 글 · ✅ 컨펌 · 다른 대본 · 손대지 않은 칸 · 손대지 않은 구간은 그대로.
     창을 연 뒤 다른 곳(다른 기기 · 옛 칸)에서 같은 칸이 바뀌었으면 저장하지 않고 「다시 불러오기」 — 겹치지 않은 초안은 다시 얹고, 겹친 칸에 쓰던 글은 버리지 않고 옆에 남긴다 (앱 규칙 만들 때 19).
     창을 연 브랜드와 지금 브랜드가 다르면 저장 · 첨삭 채우기를 하지 않는다.
   - 결합 결과는 고른 값을 그대로 모은 것이다 — 새 글을 지어내거나 어디로 보내지 않는다(복사 · 첨삭 칸 채우기까지만, 보내기는 동욱).
   - 넘어가는 길: 맥 동기화 → 설정.json → 편집 믹서 plan_link.pick_of → 촬영실 🧩 3순위 · 「촬영 준비 만들기」 지시(shoot_recipe.plan_extra 가 소재 · 대본 지시까지 넘김).
   - 주소 ?b=<브랜드>&sc=<열쇠>&tf=1#script 로 오면 그 대본의 이 창이 바로 열린다(촬영실 「🎛 기획 앱에서 고치기」). */
var TF_MAX = 12;   // 촬영실이 받는 구간 수 (content-tplrec.js TPL_MAX_PARTS 와 같음)
var TF_ED_MAX = 1000;   // ✍️ 첨삭 칸 글자 수 (content-prompt.js maxlength 와 같음)
var TF_PEND = (function(){ try{ var u = new URLSearchParams(location.search); return u.get("tf") === "1" ? u.get("sc") || "" : "" }catch(e){ return "" } })();
function tfItem(key){ var sc = part("script"); return sc && sc.items ? sc.items.filter(function(x){ return (x.rec || x.title) === key })[0] || null : null }
function tfCopy(v){ return v == null ? v : JSON.parse(JSON.stringify(v)) }
function tfSame(a, b){ return typeof tplSameJ === "function" ? tplSameJ(a, b) : JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b) }
function tfMatHas(m){ return !!(m && (String(m.text || "").trim() || (m.picks || []).length)) }
function tfBrandName(id){ return ((typeof RAW !== "undefined" && RAW[id]) || {}).name || id || "?" }
/* 기존 자료 — 📚 소재와 출처(content-source · 소재.json) 사실 줄 + 「이 대본이 나온 길」의 반응 소재 */
function tfMats(key){
  var x = tfItem(key) || {}, out = [], src = typeof sourceOf === "function" ? sourceOf(x.rec) : null, seen = {};
  function add(t, s, u, kind){ t = String(t || "").trim().slice(0, 200); if(!t || seen[t]) return; seen[t] = 1; out.push({ t: t, src: String(s || "").slice(0, 80), url: tplHttp(u) ? u : "", kind: kind || "" }) }
  ((src || {}).items || []).forEach(function(i){ if(i) add(i.claim, i.cite || i.channel, i.url, i.kind || tplT("tfMatSrc", "소재")) });
  var fm = ((x.why || {}).flow || {}).material; if(fm) add(fm, tplT("tfMatFlowSrc", "이 대본이 나온 길"), "", tplT("tfMatFlow", "반응 소재"));
  return out;
}
/* ── 템플릿 몫 — 📝 대본 몫 · 🎬 연출 몫 ── */
function tfCanScript(o){ return !!(o && ((o.layers || {}).script || (o.script && (o.script.flow || o.script.tone)) || (o.borrowOnly && /대본/.test(o.has || "")))) }
function tfCanStory(o){ return !!(o && tplHasStory(o)) }
/* 구간 하나의 📝 · 🎬 — 저장 모양(id · use · story)에서 읽는다. 창고에서 없어진 id 는 📝 칸에 그대로 둔다 */
function tfPScript(p){ if(!p || !p.id) return ""; var o = tplInfo(p.id); return !o || tfCanScript(o) ? p.id : "" }
function tfPStory(p){ if(!p) return ""; if(p.story && p.story.id) return p.story.id; if(p.id && p.use !== "script"){ var o = tplInfo(p.id); if(o && tfCanStory(o)) return p.id } return "" }
function tfPWrite(x, sc, sy){   // 📝 sc · 🎬 sy 를 저장 모양으로 — 같은 템플릿이면 use both, 다르면 📝 은 대본만 + story
  var o = tplInfo(sc), so = tplInfo(sy), nm = sc && sc === x.id ? x.name : "", snm = x.story && x.story.id === sy ? x.story.name : "";
  x.id = sc || ""; x.name = o ? o.name : nm || "";
  if(sy && sy === sc){ x.story = null; x.use = "both" }
  else { x.story = sy ? { id: sy, name: so ? so.name : snm || "" } : null; x.use = sc ? "script" : "both" }
}
function tfPSet(p, side, id){
  var sc = tfPScript(p), sy = tfPStory(p);
  if(side === "script") sc = id || ""; else sy = id || "";
  tplPartMut(p, function(x){ tfPWrite(x, sc, sy) }); p._t = true;
}
/* ── 열기 · 초안 ── */
function tfStart(key, title){
  if(!tplReady()){ toast(tplT("tfNotReady", "템플릿 자료를 받는 중이에요 — 잠시 뒤 다시 눌러 주세요")); return }
  var got = tplApplied(key) || {}, cb = got.combo || null, seed = null;
  var d = { script: "", story: "", on: {}, dir: "", parts: (tfCopy(got.parts || []) || []).map(function(p, i){ p._src = i; return p }), prompt: String(got.prompt || ""), mat: { text: "", picks: [] } };
  if(cb){ d.script = tplOpt(cb.script) ? cb.script : ""; d.story = tplOpt(cb.story) ? cb.story : ""; d.dir = String(cb.dir || ""); (cb.layers || []).forEach(function(l){ d.on[l] = true }) }
  else {   // 조합 없이 층만 넣어 둔 대본 — 대본 층 · 가장 많이 쓴 연출 템플릿을 칸에 보여 주고, 그걸 「예전 조합」으로 쳐서 빼면 실제로 빠지게 한다
    var ls = got.layers || {}, cnt = {};
    if(ls.script && tplOpt(ls.script.id)){ d.script = ls.script.id; d.on.script = true }
    Object.keys(ls).forEach(function(l){ var id = (ls[l] || {}).id; if(l !== "script" && tplOpt(id)) cnt[id] = (cnt[id] || 0) + 1 });
    var best = Object.keys(cnt).sort(function(a, b){ return cnt[b] - cnt[a] })[0] || "";
    if(best){ d.story = best; Object.keys(ls).forEach(function(l){ if(l !== "script" && (ls[l] || {}).id === best) d.on[l] = true }) }
    if(d.script || d.story) seed = { script: d.script, story: d.story, layers: Object.keys(d.on), dir: "" };
  }
  if(got.material){ d.mat.text = String(got.material.text || ""); d.mat.picks = tfCopy(got.material.picks || []) }
  ui.tplFlow = { key: key, title: title || key, brand: cur, d: d, seed: seed, base: tfCopy(tplApplied(key)), t: {}, slot: "all-script", open: {}, pane: "panel", q: "", vt: "", view: {}, det: {}, lost: null };
  ui.tplTab = null; ui.tplOpen = null; ui.tplPick = null; ui.tplApply = null; ui.tplPart = null; ui.tplCombo = null;
  tplRender();
}
function tfDirty(){ var f = ui.tplFlow; return !!(f && Object.keys(f.t).some(function(k){ return f.t[k] })) }
function tfClose(force){
  var f = ui.tplFlow;
  if(!force && (tfDirty() || (f && (f.lost || []).length)) && !confirm(tplT("tfCloseAsk", "아직 적용하지 않은 변경(또는 남겨 둔 글)이 있어요. 닫으면 사라져요 — 닫을까요?"))) return;
  ui.tplFlow = null; ui.tplOpen = null; tplRender();
}
/* 대본 열기에서 바로 — 관제 · 촬영실 링크 ?tf=1 (scJump 가 카드를 찾은 뒤 · 자료가 늦으면 tplRender 가 다시 본다) */
function tfJump(key){ if(TF_PEND && TF_PEND === key) tfPendRun() }
function tfPendRun(){
  if(!TF_PEND || ui.tplFlow || !tplReady() || !SETS_LIVE) return;
  var key = TF_PEND, it = tfItem(key); if(!it) return;
  TF_PEND = "";
  try{ var u = new URL(location.href); u.searchParams.delete("tf"); history.replaceState(history.state, "", u.pathname + u.search + u.hash) }catch(e){}
  tfStart(key, it.title || key);
}
/* ── 칸(slot) — all-script · all-story · p<번호>-script · p<번호>-story ── */
function tfSlotPart(f, s){ var m = /^p(\d+)-(script|story)$/.exec(s || f.slot || ""); return m ? { i: +m[1], side: m[2], p: f.d.parts[+m[1]] || null } : null }
function tfSlotKind(s){ return s === "all-script" ? "combo-script" : s === "all-story" ? "combo-story" : /-story$/.test(s) ? "part-story" : "part" }
function tfSide(s){ return /story$/.test(s || "") ? "story" : "script" }
function tfSlotId(f, s){
  if(s === "all-script") return f.d.script || ""; if(s === "all-story") return f.d.story || "";
  var sp = tfSlotPart(f, s); if(!sp || !sp.p) return "";
  return sp.side === "script" ? tfPScript(sp.p) : tfPStory(sp.p);
}
function tfSlotName(f, s){
  if(s === "all-script") return tplT("tfAllScript", "전체 · 📝 대본");
  if(s === "all-story") return tplT("tfAllStory", "전체 · 🎬 연출");
  var sp = tfSlotPart(f, s); return sp && sp.p ? (sp.p.part || "?") + " · " + (sp.side === "script" ? "📝 " + tplT("tfScript", "대본") : "🎬 " + tplT("tfStory", "연출")) : "";
}
function tfList(f){
  var kind = tfSlotKind(f.slot);
  if(kind === "part") return tplAll().filter(tfCanScript);   // 구간 📝 칸 — 대본 몫이 있는 것만 (연출 · 자막 전용 카드는 🎬 칸에서)
  var sp = tfSlotPart(f); return tplPickList({ kind: kind, part: sp && sp.p ? sp.p.part : "" });
}
function tfRecs(f){
  var sp = tfSlotPart(f), kind = tfSlotKind(f.slot), ok = {}; tfList(f).forEach(function(o){ ok[o.id] = 1 });
  var out = tplPickRecs({ kind: kind, key: f.key, part: sp && sp.p ? sp.p.part : "" }).filter(function(r){ return ok[r.id] });
  if(/^combo-/.test(kind)){   // 전체 칸은 이 대본 추천 3장도 — 그 칸에 맞는 층이 있는 것만
    var seen = {}; out.forEach(function(r){ seen[r.id] = 1 });
    var r0 = ((tplDoc() || {}).recs || {})[cur + "/" + f.key] || {};
    (r0.picks || []).forEach(function(p){ if(p && ok[p.id] && !seen[p.id] && out.length < TPL_REC_MAX){ seen[p.id] = 1; out.push({ id: p.id, why: (p.why || []).join(" · ") }) } });
  }
  return out;
}
/* 칸 바꾸기 — 칸마다 보던 탭 · 영상 유형 · 찾기를 따로 기억 (처음 여는 칸은 💡 추천 · 유형 전체 · 찾기 비움) */
function tfGo(f, s){
  if(!s || s === f.slot) return;
  f.view[f.slot] = { tab: ui.tplTab, q: f.q, vt: f.vt };
  var v = f.view[s] || {}; f.slot = s; ui.tplTab = v.tab || null; f.q = v.q || ""; f.vt = v.vt || ""; f.gtop = true;
}
/* 지금 초안에서 어디에 쓰이나 — {템플릿 id: ["전체 📝", "훅 🎬" …]} */
function tfUsedBy(f){
  var m = {}; function add(id, label){ if(id){ (m[id] = m[id] || []).push(label) } }
  add(f.d.script, tplT("tfBadgeAllScript", "전체 📝")); add(f.d.story, tplT("tfBadgeAllStory", "전체 🎬"));
  f.d.parts.forEach(function(p){ add(tfPScript(p), (p.part || "?") + " 📝"); add(tfPStory(p), (p.part || "?") + " 🎬") });
  return m;
}
/* ── 고르기 · 바꾸기 · 빼기 ── */
function tfUse(id){
  var f = ui.tplFlow, o = tplInfo(id); if(!f || !o) return;
  var s = f.slot, was = tfSlotId(f, s) === id;
  if(s === "all-script" || s === "all-story"){
    if(!tplOpt(id)){ toast(tplT("tfAllOnlyOpt", "이 템플릿은 구간에만 넣을 수 있어요 — 🧩 내 조합에서 구간 칸을 고른 뒤 넣어요")); return }
    tplComboSet(f.d, s === "all-script" ? "script" : "story", was ? "" : id); f.t.all = true;
  } else {
    var sp = tfSlotPart(f); if(!sp || !sp.p) return;
    var p = sp.p;
    if(!was && (sp.side === "script" ? !tfCanScript(o) : !tfCanStory(o))){ toast(sp.side === "script" ? tplT("tfNoScriptPart", "이 템플릿엔 📝 대본 몫이 없어요 — 🎬 연출 칸에 넣어요") : tplT("tfNoStoryPart", "이 템플릿엔 🎬 연출 몫이 없어요 — 📝 대본 칸에 넣어요")); return }
    tfPSet(p, sp.side, was ? "" : o.id);
    if(!was){ var b = tplBorrowOf(o.id, p.part); if(b.what && (!p.what || p.autoWhat) && (!b.part || b.part === p.part)){ p.what = b.what; p.autoWhat = true } }   // 빌릴 것 — 비었거나 앞 템플릿에서 자동으로 온 글일 때만 (직접 쓴 글은 그대로)
    f.t.parts = true;
  }
  toast(was ? tplFill(tplT("tfOffDone", "「{slot}」에서 뺐어요"), { slot: tfSlotName(f, s) }) : tplFill(tplT("tfUseDone", "「{name}」 → 「{slot}」 — 적용을 눌러야 저장돼요"), { name: tplName(o), slot: tfSlotName(f, s) }));
  ui.tplOpen = null; if(!was) f.pane = "panel";
  tplRender(); tfPrevUpdate();
}
function tfClear(s){
  var f = ui.tplFlow; if(!f) return;
  if(s === "all-script" || s === "all-story"){ tplComboSet(f.d, s === "all-script" ? "script" : "story", ""); f.t.all = true }
  else { var sp = tfSlotPart(f, s); if(!sp || !sp.p) return; tfPSet(sp.p, sp.side, ""); f.t.parts = true }   // 🎬 빼기 = 이 구간은 연출 템플릿을 안 씀 — 촬영실 지금 연출 그대로 · 📝 빼기 = 연출 칸은 그대로
  tplRender(); tfPrevUpdate();
}
var TF_NEW_PART = function(name){ return { part: name, id: "", use: "both", story: null, what: "", how: "", sayHow: "", mat: "", _t: true } };
function tfPartAdd(name){
  var f = ui.tplFlow; if(!f) return;
  if(f.d.parts.length >= TF_MAX){ toast(tplFill(tplT("tfPartsMax", "촬영실은 구간을 {max}곳까지 받아요 — 안 쓰는 구간을 빼고 더해 주세요"), { max: TF_MAX })); return }
  f.d.parts.push(TF_NEW_PART(String(name || "").slice(0, 20))); var i = f.d.parts.length - 1;
  f.open = {}; f.open[i] = true; tfGo(f, "p" + i + "-script"); f.t.parts = true; tplRender(); tfPrevUpdate();
}
function tfRecPartsLeft(f){ var have = f.d.parts.map(function(p){ return p.part }); return tplRecParts(f.key).filter(function(p){ return p && p.part && have.indexOf(p.part) < 0 }) }
/* ── 글칸 — 쓰는 즉시 초안에(다시 그려도 그대로) · 결과 미리보기만 새로 ── */
function tfIn(k, v, i){
  var f = ui.tplFlow; if(!f) return; v = String(v == null ? "" : v);
  if(k === "dir"){ f.d.dir = v; f.t.dir = true }
  else if(k === "prompt"){ f.d.prompt = v; f.t.prompt = true }
  else if(k === "mat"){ f.d.mat.text = v; f.t.mat = true }
  else if(/^p:/.test(k)){ var p = f.d.parts[+i]; if(!p) return; var fk = k.slice(2); p[fk] = v; p._t = true; if(fk === "what") p.autoWhat = false; f.t.parts = true;
    if(fk === "part"){ var h = document.querySelector("#tpm .tf-part[data-i=\"" + (+i) + "\"] .tf-ptag"); if(h) h.textContent = v || "?" } }
  tfPrevUpdate();
}
function tfDet(el){ var f = ui.tplFlow; if(f && el && el.dataset) f.det[el.dataset.det] = !!el.open }   // 접고 편 칸 — 다시 그려도 그대로
function tfFilter(v){
  var f = ui.tplFlow; if(f) f.q = String(v || "");
  var q = String(v || "").trim().toLowerCase(), els = document.querySelectorAll("#tpm .tf-card"), m = 0;
  els.forEach(function(el){ var hit = !q || (el.dataset.q || "").indexOf(q) >= 0; el.hidden = !hit; if(hit) m++ });
  document.querySelectorAll("#tpm .tf-gsec").forEach(function(sec){ sec.hidden = !sec.querySelector(".tf-card:not([hidden])") });
  var n = document.getElementById("tf-n"); if(n) n.textContent = tplFill(tplT("tfCount", "{m} / {n}개"), { m: m, n: els.length });
  var none = document.getElementById("tf-none"); if(none) none.hidden = m > 0;
}
/* ── 저장 모양 — content-tplrec.js tplPartClean 한 곳 + 빈 구간 빼기 · 손대지 않은 구간은 저장 값 그대로 ── */
function tfPartOut(p, saved){
  if(!p._t && p._src != null && saved && saved[p._src]) return tfCopy(saved[p._src]);   // 손대지 않은 구간 — 한 글자도 안 바꾼다
  var c = tplPartClean(p);
  if(p.id && !tplInfo(p.id)){ c.id = p.id; c.name = p.name || ""; if(p.use === "script") c.use = "script" }   // 창고에서 사라진 템플릿 id 도 그대로 (예전 저장 보존)
  if(p.story && p.story.id && !tplInfo(p.story.id) && p.story.id !== c.id) c.story = { id: p.story.id, name: p.story.name || "" };
  return c;
}
function tfPartHas(p){ return !!(p.id || p.story || p.what || p.how || p.sayHow || p.mat) }
function tfParts(f, saved){ return f.d.parts.map(function(p){ return tfPartOut(p, saved) }).filter(function(p){ return p.part && tfPartHas(p) }) }
function tfNoName(f){ return f.d.parts.filter(function(p){ return !String(p.part || "").trim() && tfPartHas(tplPartClean(p)) }).length }
function tfMatClean(m){ var text = String((m || {}).text || "").trim().slice(0, 2000), picks = ((m || {}).picks || []).filter(function(x){ return x && String(x.t || "").trim() }).slice(0, 20).map(function(x){ var o = { t: String(x.t).slice(0, 200) }; if(x.src) o.src = String(x.src).slice(0, 80); if(tplHttp(x.url)) o.url = x.url; return o });
  return text || picks.length ? { text: text, picks: picks } : null }
function tfDirTxt(f){ return String(f.d.dir || "").trim().slice(0, 2000) }
/* 전체 칸을 새로 계산하나 — 전체를 고쳤거나, 조합 없이 방향만 썼을 때(방향이 실제로 저장되도록 지금 칸 값으로 조합을 만든다) */
function tfAllT(f, one){ return !!(f.t.all || (f.t.dir && !(one || {}).combo && tfDirTxt(f))) }
/* 저장하면 이렇게 — 미리보기와 저장(tfSave)이 같은 계산 */
function tfNext(f, one){
  one = tfCopy(one || { layers: {}, prompt: "" }) || { layers: {}, prompt: "" }; if(!one.layers) one.layers = {};
  var d = f.d, rows = [], picked = tplComboPicked(d), dir = tfDirTxt(f);
  if(tfAllT(f, one)){
    var got = one.combo ? one : Object.assign({}, one, { combo: f.seed || undefined });   // 조합 없이 층만 있던 대본 — 열 때 칸에 보여 준 것을 예전 조합으로 쳐서 뺀 층이 실제로 빠지게
    var c = tplComboChanges({ script: d.script, story: d.story, on: d.on }, got), keep = one.layers;
    c.picked.forEach(function(x){ var o0 = keep[x.l]; if(o0 && o0.id === x.id) c.layers[x.l] = tfCopy(o0) });   // 같은 템플릿 그대로인 층은 세부(subs)까지 그대로
    rows = c.rows.map(function(r){ return r.kind === "subs" ? Object.assign({}, r, { kind: "same" }) : r });
    one.layers = c.layers; picked = c.picked;
    if(c.picked.length) one.combo = { script: d.script || "", story: d.story || "", layers: c.picked.map(function(x){ return x.l }), dir: dir }; else delete one.combo;
  }
  else if(f.t.dir && one.combo) one.combo.dir = dir;
  if(f.t.parts){ var ps = tfParts(f, one.parts || []); if(ps.length) one.parts = ps; else delete one.parts }
  if(f.t.prompt) one.prompt = String(f.d.prompt || "").trim().slice(0, 2000);
  if(f.t.mat){ var m = tfMatClean(f.d.mat); if(m) one.material = m; else delete one.material }
  return { one: one, rows: rows, picked: picked, dirLost: !!(dir && (f.t.all || f.t.dir) && !one.combo) };
}
/* 창을 연 뒤 다른 곳에서 바뀐 칸 — 손댄 칸만 본다 · [{k, label}] */
function tfConflict(f){
  var now = tplApplied(f.key) || {}, base = f.base || {}, out = [], allT = tfAllT(f, base);
  if(allT && (!tfSame(now.combo, base.combo) || !tfSame(now.layers, base.layers))) out.push({ k: "all", label: tplT("tfCfAll", "전체 템플릿") });
  else if(f.t.dir && !tfSame((now.combo || {}).dir, (base.combo || {}).dir)) out.push({ k: "dir", label: tplT("tfCfDir", "섞는 방향") });
  if(f.t.parts && !tfSame(now.parts, base.parts)) out.push({ k: "parts", label: tplT("tfCfParts", "구간") });
  if(f.t.prompt && !tfSame(now.prompt || "", base.prompt || "")) out.push({ k: "prompt", label: tplT("tfCfPrompt", "추가 지침") });
  if(f.t.mat && !tfSame(now.material, base.material)) out.push({ k: "mat", label: tplT("tfCfMat", "소재") });
  return out;
}
function tfBrandOk(f){
  if(f.brand === cur) return true;
  toast(tplFill(tplT("tfBrandOff", "지금 브랜드가 「{now}」(으)로 바뀌었어요 — 이 창은 「{was}」 대본이라 적용하지 않았어요"), { now: tfBrandName(cur), was: tfBrandName(f.brand) }));
  return false;
}
function tfSave(){
  var f = ui.tplFlow; if(!f) return;
  if(!SETS_LIVE){ toast(tplT("notReady", "서버 값을 받는 중이에요 — 잠시 뒤 다시 눌러 주세요")); return }
  if(!tfBrandOk(f)) return;
  if(!tfDirty()){ toast(tplT("tfNoChange", "바뀐 것이 없어요 — 템플릿 · 소재 · 지시를 고른 뒤 적용해요")); return }
  var cf = tfConflict(f);
  if(cf.length){ f.cf = cf.map(function(x){ return x.label }); f.cfk = cf.map(function(x){ return x.k }); tplRender(); toast(tplFill(tplT("tfCfToast", "창을 연 뒤 다른 곳에서 「{what}」이(가) 바뀌었어요 — 덮어쓰지 않았어요"), { what: f.cf.join(" · ") })); return }
  if(f.t.parts){
    if(tfNoName(f)){ toast(tplT("tfNoName", "이름이 빈 구간이 있어요 — 구간 이름을 쓰거나 「✕ 이 구간 빼기」를 해 주세요")); return }
    if(tfParts(f, (tplApplied(f.key) || {}).parts || []).length > TF_MAX){ toast(tplFill(tplT("tfPartsMax", "촬영실은 구간을 {max}곳까지 받아요 — 안 쓰는 구간을 빼고 더해 주세요"), { max: TF_MAX })); return }
  }
  var nx = tfNext(f, tplApplied(f.key));
  if(tfAllT(f, tplApplied(f.key)) && (f.d.script || f.d.story) && !nx.picked.length){ toast(tplT("comboNeed", "쓸 층을 하나 이상 골라 주세요")); return }
  if(nx.dirLost){
    if(!f.t.all){ toast(tplT("tfDirNeed", "섞는 방향은 전체 📝 · 🎬 템플릿과 쓸 층을 고른 뒤에 저장돼요")); return }
    if(!confirm(tplT("tfDirLostAsk", "전체 템플릿을 모두 빼서 「섞는 방향」 글도 같이 지워져요 — 적용할까요?"))) return;
  }
  var ok = tplEntrySave(f.key, f.title, function(one){ return tfNext(f, one).one }, tplFill(tplT("tfSaved", "「{title}」에 템플릿 조합 · 소재 · 지시를 적용했어요"), { title: f.title }));
  if(ok){ ui.tplFlow = null; ui.tplOpen = null; tplRender() }
}
/* 최신 값으로 다시 열기 — 겹치지 않은 초안은 다시 얹고, 겹친 칸에 쓰던 글은 버리지 않고 옆(남겨 둔 글)에 둔다 */
function tfReload(){
  var f = ui.tplFlow; if(!f) return;
  var bad = {}; (f.cfk || []).forEach(function(k){ bad[k] = 1 });
  var o = f, od = f.d; ui.tplFlow = null; tfStart(o.key, o.title); var n = ui.tplFlow; if(!n) return;
  if(o.t.all && !bad.all){ n.d.script = od.script; n.d.story = od.story; n.d.on = tfCopy(od.on); n.t.all = true }
  if(o.t.dir && !bad.dir && !bad.all){ n.d.dir = od.dir; n.t.dir = true }
  if(o.t.parts && !bad.parts){ n.d.parts = tfCopy(od.parts); n.t.parts = true }
  if(o.t.prompt && !bad.prompt){ n.d.prompt = od.prompt; n.t.prompt = true }
  if(o.t.mat && !bad.mat){ n.d.mat = tfCopy(od.mat); n.t.mat = true }
  var lost = [];
  function keep(h, t){ t = String(t || "").trim(); if(t) lost.push({ h: h, t: t }) }
  if(bad.all) keep(tplT("tfCfAll", "전체 템플릿"), [od.script ? "📝 " + tplName(tplInfo(od.script)) : "", od.story ? "🎬 " + tplName(tplInfo(od.story)) : ""].filter(Boolean).join(" · "));
  if((bad.dir || bad.all) && o.t.dir) keep(tplT("tfRDir", "섞는 방향"), od.dir);
  if(bad.prompt) keep(tplT("tfRPrompt", "✍️ 추가 지침"), od.prompt);
  if(bad.mat){ var mm = tfMatClean(od.mat); if(mm) keep(tplT("tfRMat", "📚 소재"), [mm.text].concat(mm.picks.map(function(x){ return x.t })).filter(Boolean).join(" / ")) }
  if(bad.parts) od.parts.forEach(function(p){ if(p._t) keep("✂️ " + (p.part || "?"), [p.what, p.sayHow ? tplT("tfRSay", "대본 지시: ") + p.sayHow : "", p.how ? tplT("tfRHow", "연출 지시: ") + p.how : "", p.mat ? tplT("tfRPMat", "소재: ") + p.mat : ""].filter(Boolean).join(" / ")) });
  n.lost = lost.length ? lost : null; n.slot = "all-script"; n.pane = o.pane; n.det = o.det;
  tplRender();
  if(lost.length) toast(tplT("tfReloadKept", "최신 값으로 다시 열었어요 — 겹친 칸에 쓰던 글은 위 「남겨 둔 글」에 있어요"));
}
/* ── 결합 결과 — 고른 값 · 소재 · 지시 · 원고를 그대로 모은다(새 글 안 지음) ── */
function tfScriptLines(f){
  var s = (tfItem(f.key) || {}).script;
  if(Array.isArray(s)) s = s.map(function(x){ return typeof x === "string" ? x : (x || {}).text || (x || {}).line || "" }).join("\n");
  else if(s && typeof s === "object") s = s.text || s.body || "";
  return String(s || "").split(/\n+/).map(function(l){ return l.replace(/^[#>*\-\s]+/, "").trim() }).filter(Boolean);
}
function tfAt(part, ls){   // 구간이 원고 어디쯤인지 — 줄 위치로 어림 (훅 = 첫 줄 · 정리 · 마무리 = 끝 줄 · 본론 · 사례 = 가운데) · null = 원고 전체에 걸침
  var n = ls.length, p = String(part || ""); if(!n) return "";
  if(/훅|시작|도입|오프닝/.test(p)) return ls[0];
  if(/마무리|정리|끝|결론|엔딩/.test(p)) return ls[n - 1];
  if(/본론|사례|중간|예시/.test(p)) return ls[n > 2 ? Math.max(1, Math.floor(n / 2)) : Math.min(1, n - 1)];
  return null;
}
function tfInScript(t, all){   // 소재 낱말이 원고에 있나 — 낱말 대조 (있음 · 일부 · 없음)
  if(!all) return "";
  var seen = {}, ws = (String(t || "").match(/[0-9][0-9.,%]*[가-힣a-zA-Z]*|[가-힣A-Za-z]{2,}/g) || []).map(function(w){ return w.length > 2 ? w.replace(/(으로|에서|까지|은|는|이|가|을|를|에|의|로|와|과|도|만)$/, "") : w })
    .filter(function(w){ if(w.length < 2 || seen[w]) return false; seen[w] = 1; return true }).slice(0, 8);
  if(!ws.length) return "";
  var hit = ws.filter(function(w){ return all.indexOf(w) >= 0 }).length;
  return hit / ws.length >= 0.6 ? tplT("tfInYes", "원고에 있음") : hit ? tplT("tfInSome", "원고에 일부 있음") : tplT("tfInNo", "원고에 아직 없음");
}
function tfCut(s, n){ s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s }
function tfBrief(f){
  var d = f.d, nx = tfNext(f, tplApplied(f.key)), pk = nx.picked, pl = pk.map(function(x){ return x.l }), a = tplOpt(d.script), b = tplOpt(d.story);
  var ls = tfScriptLines(f), all = ls.join("\n"), secs = [];
  function sec(h, items){ secs.push({ h: h, items: items.filter(function(x){ return x && x.t }) }) }
  function it(t, warn){ return { t: t, warn: !!warn } }
  function gist(o, side){ var g = tfGist(o, side); return g.length ? " — " + g[0].replace(/^[📝🎬✂️]\S*\s/u, "") : "" }
  var ss = pl.indexOf("script") >= 0, st = pl.filter(function(l){ return l !== "script" });
  sec(tplT("tfBAllScript", "📝 전체 대본 템플릿"), [a ? (ss ? it("「" + tplName(a) + "」" + gist(a, "script")) : it(tplFill(tplT("tfBScriptOff", "「{name}」 골랐지만 📝 층이 꺼져 있어요 — 대본 층은 지금 그대로"), { name: tplName(a) }), true)) : it(tplT("tfBNone", "고르지 않음 — 지금 그대로"))]);
  sec(tplT("tfBAllStory", "🎬 전체 연출 템플릿"), [b ? (st.length ? it("「" + tplName(b) + "」 (" + st.map(function(l){ return tplLayer(l).short || tplLayer(l).name || l }).join(" · ") + ")" + gist(b, "story")) : it(tplFill(tplT("tfBStoryOff", "「{name}」 골랐지만 층이 모두 꺼져 있어요 — 연출은 지금 그대로 (쓸 층을 켜요)"), { name: tplName(b) }), true)) : it(tplT("tfRStoryNone", "고르지 않음 — 지금 연출 그대로"))]);
  if(tfDirTxt(f)) sec(tplT("tfRDir", "섞는 방향"), [it(tfDirTxt(f)), nx.dirLost ? it(tplT("tfBDirLost", "전체 템플릿이 없어 이 글은 저장되지 않아요"), true) : null]);
  var m = tfMatClean(d.mat);
  sec(tplT("tfRMat", "📚 소재"), m ? [m.text ? it(m.text + (tfInScript(m.text, all) ? " (" + tfInScript(m.text, all) + ")" : "")) : null].concat(m.picks.map(function(x){ var w = tfInScript(x.t, all); return it("· " + x.t + (x.src ? " [" + x.src + "]" : "") + (w ? " (" + w + ")" : "")) })) : [it(tplT("tfRMatNone", "없음"))]);
  d.parts.forEach(function(p){
    var c = tplPartClean(p), sc = tplInfo(tfPScript(p)), sy = tplInfo(tfPStory(p)), at = tfAt(p.part, ls);
    if(!tfPartHas(c)){ sec("✂️ " + (p.part || "?"), [it(tplT("tfREmptyPart", "비어 있어 저장하지 않아요"), true)]); return }
    sec("✂️ " + (p.part || "?"), [
      !String(p.part || "").trim() ? it(tplT("tfBNoName", "구간 이름이 없어 저장하지 못해요 — 이름을 써 주세요"), true) : null,
      it(sc ? "📝 「" + tplName(sc) + "」" + gist(sc, "script") : tfPScript(p) ? "📝 " + tplT("tfGone", "창고에서 없어진 템플릿 — 저장 값은 그대로") : "📝 " + tplT("tfBNoTpl", "대본 템플릿 없음")),
      it(sy ? "🎬 「" + tplName(sy) + "」" + (sy.id === tfPScript(p) ? " · " + tplT("tfBSame", "📝와 같은 템플릿") : "") + gist(sy, "story") : "🎬 " + tplT("tfStoryNone", "연출 템플릿 없음 — 촬영실 지금 연출")),
      p.what ? it(tplT("tfBWhat", "빌릴 것: ") + p.what) : null,
      p.sayHow ? it(tplT("tfRSay", "대본 지시: ") + p.sayHow) : null,
      p.how ? it(tplT("tfRHow", "연출 지시: ") + p.how) : null,
      p.mat ? it(tplT("tfRPMat", "소재: ") + p.mat + (tfInScript(p.mat, all) ? " (" + tfInScript(p.mat, all) + ")" : "")) : null,
      ls.length ? it(at === null ? tplT("tfBAtAll", "원고: 전체에 걸침") : tplT("tfBAt", "원고(어림): ") + "「" + tfCut(at, 80) + "」") : null]);
  });
  sec(tplT("tfRPrompt", "✍️ 추가 지침"), [it(String(d.prompt || "").trim() || tplT("tfRMatNone", "없음"))]);
  sec(tplT("tfBScript", "📄 원고"), ls.length ? [it(tplFill(tplT("tfBLines", "{n}줄 — 대본 글은 고치지 않아요"), { n: ls.length })), it(tplT("tfBFirst", "첫 줄: ") + "「" + tfCut(ls[0], 80) + "」"), ls.length > 1 ? it(tplT("tfBLast", "끝 줄: ") + "「" + tfCut(ls[ls.length - 1], 80) + "」") : null] : [it(tplT("tfBNoScript", "아직 원고가 없어요 — 템플릿 · 소재 · 지시만 저장돼요"), true)]);
  var text = "🎛 「" + f.title + "」 " + tplT("tfBHead", "템플릿 결합 결과 (적용 전 미리보기)") + "\n\n" + secs.map(function(s){ return "■ " + s.h + "\n" + s.items.map(function(x){ return (x.warn ? "⚠ " : "- ") + x.t }).join("\n") }).join("\n\n");
  return { secs: secs, text: text, nx: nx };
}
function tfCopyBrief(){
  var f = ui.tplFlow; if(!f) return;
  var t = tfBrief(f).text;
  function fall(){ try{ var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var ok = document.execCommand("copy"); ta.remove(); toast(ok ? tplT("tfCopied", "결합 결과를 복사했어요") : tplT("tfCopyFail", "복사를 못 했어요 — 결과 칸을 길게 눌러 복사해 주세요")) }catch(e){ toast(tplT("tfCopyFail", "복사를 못 했어요 — 결과 칸을 길게 눌러 복사해 주세요")) } }
  try{ if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(function(){ toast(tplT("tfCopied", "결합 결과를 복사했어요")) }, fall); return } }catch(e){}
  fall();
}
/* ✍️ 첨삭 칸에 이 조합으로 대본을 다시 쓰게 하는 말을 채운다 — 보내기는 동욱 (직접 쓴 문장 · 다른 구간은 그대로 두라고 같이). 1000자를 넘으면 자르지 않고 알린다 */
function tfToEdit(){
  var f = ui.tplFlow, x = f && tfItem(f.key); if(!f || !x) return;
  if(!tfBrandOk(f)) return;
  var d = f.d, pl = tplComboPicked(d).map(function(y){ return y.l }), a = pl.indexOf("script") >= 0 ? tplOpt(d.script) : null, lines = [];
  if(a) lines.push(tplFill(tplT("tfEdAll", "대본 전체 흐름은 「{name}」 템플릿처럼{flow}"), { name: tplName(a), flow: a.script && a.script.flow ? " (" + a.script.flow + (a.script.tone ? " · " + a.script.tone : "") + ")" : "" }));
  d.parts.forEach(function(p){ var o = tplInfo(tfPScript(p)), bits = [o ? tplFill(tplT("tfEdTpl", "「{name}」 틀"), { name: tplName(o) }) : "", p.what ? p.what : "", p.sayHow ? p.sayHow : "", p.mat ? tplT("tfEdMat", "소재: ") + p.mat : ""].filter(Boolean);
    if(bits.length) lines.push("- " + (p.part || "?") + ": " + bits.join(" · ")) });
  var m = tfMatClean(d.mat); if(m) lines.push(tplT("tfEdMats", "쓸 소재: ") + [m.text].concat(m.picks.map(function(y){ return y.t + (y.src ? " (" + y.src + ")" : "") })).filter(Boolean).join(" / "));
  if(String(d.prompt || "").trim()) lines.push(tplT("tfEdPrompt", "추가 지침: ") + String(d.prompt).trim());
  if(!lines.length){ toast(tplT("tfEdNone", "대본 쪽에 고른 템플릿 · 지시 · 소재가 없어요")); return }
  var say = tplT("tfEdHead", "아래 템플릿 · 소재 · 지시로 대본을 다듬어 줘. 내가 직접 쓴 문장과 지시가 없는 구간은 그대로 둬."), drop = 0;
  lines.forEach(function(l){ if((say + "\n" + l).length <= TF_ED_MAX) say += "\n" + l; else drop++ });
  if(drop && !confirm(tplFill(tplT("tfEdLong", "첨삭 칸은 {max}자까지라 {n}줄이 다 들어가지 않아요 — 빠진 줄은 「📋 결합 결과 복사」로 옮겨 주세요. 들어가는 만큼 채울까요?"), { max: TF_ED_MAX, n: drop }))) return;
  var k = "script:" + x.rec, now = prDraft(k), next = say;
  if(now && now.indexOf(say) >= 0) next = now;
  else if(now){
    if((now + "\n" + say).length > TF_ED_MAX){ toast(tplFill(tplT("tfEdFull", "첨삭 칸에 쓰던 글이 있어 붙이면 {max}자를 넘어요 — 쓰던 글은 그대로 두고 채우지 않았어요 (「📋 결합 결과 복사」를 써요)"), { max: TF_ED_MAX })); return }
    if(!confirm(tplT("tfEdAsk", "첨삭 칸에 쓰던 글이 있어요 — 그 뒤에 이어 붙일까요?"))) return;
    next = now + "\n" + say;
  }
  ui.prDraft = Object.assign({}, ui.prDraft); ui.prDraft[k] = next;
  ui.scOpen = Object.assign({}, ui.scOpen); if(typeof scOpenKey === "function") ui.scOpen[scOpenKey(x, "e")] = true;
  if(tfDirty()){ toast(tplT("tfEdDirty", "첨삭 칸에 채웠어요 — 템플릿 조합은 아직 적용 전이에요(창은 그대로)")); render(); return }
  ui.tplFlow = null; tplRender(); render();
  toast(drop ? tplFill(tplT("tfEdDoneCut", "✍️ 첨삭 칸에 채웠어요 — {n}줄은 길어서 빠졌어요"), { n: drop }) : tplT("tfEdDone", "✍️ 첨삭 칸에 채웠어요 — 읽어 보고 「이대로 고쳐 줘」를 누르면 맥이 대본을 다듬어요"));
}
/* ── 그리기 ── */
/* 그림 없는 카드에도 실제 대본 · 연출 한 줄 — 📝 흐름 · 말투 / 🎬 연출 유형 · 장면 차례 / ✂️ 빌릴 것 */
function tfGist(o, side){
  if(!o) return [];
  var L = o.layers || {}, sc = o.script || {}, st = o.story || null;
  var s1 = [sc.flow, sc.tone].filter(Boolean).join(" · ") || (L.script || {}).say || "";
  var s2 = st ? [st.typeName || "", (st.beats || []).slice(0, 3).map(function(b){ return String((b || {}).purpose || (b || {}).roleName || "").trim() }).filter(Boolean).join(" → ")].filter(Boolean).join(" · ")
    : Object.keys(L).filter(function(l){ return l !== "script" && (L[l] || {}).say }).map(function(l){ return (tplLayer(l).short || tplLayer(l).name || l) + " " + L[l].say }).join(" · ");
  var b0 = ((o.use || {}).borrow || [])[0], s3 = b0 ? [b0.what, b0.how].filter(Boolean).join(" — ") : "";
  var A = s1 ? "📝 " + s1 : "", Z = s2 ? "🎬 " + s2 : "", Y = s3 ? "✂️ " + s3 : "";
  var out = (side === "story" ? [Z, Y, A] : [A, Y, Z]).filter(Boolean);
  if(!out.length && tplFits(o)) out.push(tplFits(o));
  return out.slice(0, 2).map(function(x){ return tfCut(x, 90) });
}
function tfHasPic(o){ return !!((o.frames || [])[0] || tplYtPic(o)) }
function tfBig(o, side){ var g = tfGist(o, side); return tplImg((o.frames || [])[0], tplYtPic(o), " tf-big", o.story ? "🎬" : o.borrowOnly ? "✂️" : "✍️", g.length ? g : tplPicNote(o)) }
function tfThumb(o, cls, side){ return o ? tplImg((o.frames || [])[0], tplYtPic(o), cls, o.story ? "🎬" : o.borrowOnly ? "✂️" : "✍️", tfGist(o, side).slice(0, 1)) : tplNoPic(cls, "＋") }
function tfMini(o, cls){ return tplImg((o.frames || [])[0], tplYtPic(o), cls, o.story ? "🎬" : o.borrowOnly ? "✂️" : "✍️", []) }   // 작은 그림 — 그림 없으면 표시 하나만 (글자 설명 없이)
function tfTile(f, s, label, help){
  var id = tfSlotId(f, s), o = tplInfo(id), on = f.slot === s, sp = tfSlotPart(f, s), p = sp && sp.p, note = "", side = tfSide(s);
  if(sp && sp.side === "story" && p){
    var scId = tfPScript(p), so0 = tplInfo(scId);
    if(o && id === scId) note = tplT("tfStorySame", "📝 대본 칸과 같은 템플릿의 연출");
    else if(!id) note = tplT("tfStoryNone", "연출 템플릿 없음 — 촬영실 지금 연출");
    var back = !id && so0 && tfCanStory(so0);
  }
  if(!o && id) note = tplT("tfGone", "창고에서 없어진 템플릿 — 저장 값은 그대로");
  var g = o ? tfGist(o, side)[0] || "" : "";
  var acts = (id ? "<button class=\"btn sm\" data-act=\"tf-clear\" data-s=\"" + esc(s) + "\" aria-label=\"" + esc(tfSlotName(f, s) + " " + tplT("tfClear", "빼기")) + "\">✕ " + esc(tplT("tfClear", "빼기")) + "</button>" : "") +
    (back ? "<button class=\"btn sm\" data-act=\"tf-storyback\" data-i=\"" + sp.i + "\">" + esc(tplT("tfStoryBack", "↩ 📝 템플릿 연출 쓰기")) + "</button>" : "") +
    (o ? "<button class=\"btn sm\" data-act=\"tr-open\" data-id=\"" + esc(o.id) + "\" aria-label=\"" + esc(tplName(o) + " " + (tplW().detail || "자세히 보기")) + "\">🔍</button>" : "");
  return "<div class=\"tf-tile" + (on ? " on" : "") + (o ? "" : " empty") + "\"><button class=\"tf-tbtn\" data-act=\"tf-slot\" data-s=\"" + esc(s) + "\" aria-pressed=\"" + on + "\">" +
    tfThumb(o, " tf-tpic", side) + "<span class=\"tf-tw\"><small>" + esc(label) + "</small><b>" + esc(o ? tplName(o) : id ? (p && p.name) || id : tplT("tfPickHere", "템플릿 그림에서 고르기")) + "</b>" +
    (g && o && tfHasPic(o) ? "<small class=\"tf-gist\">" + esc(g) + "</small>" : "") +
    (note ? "<small class=\"muted\">" + esc(note) + "</small>" : !o && help ? "<small class=\"muted\">" + esc(help) + "</small>" : "") + (on ? "<small class=\"tf-now\">" + esc(tplT("tfPicking", "◀ 지금 고르는 칸")) + "</small>" : "") + "</span></button>" +
    (acts ? "<span class=\"tf-tacts\">" + acts + "</span>" : "") + "</div>";
}
function tfTa(id, k, v, ph, rows, max, i){ return "<textarea id=\"" + id + "\" class=\"tr-ta tf-ta\" rows=\"" + (rows || 2) + "\" maxlength=\"" + (max || 600) + "\" placeholder=\"" + esc(ph) + "\" oninput=\"tfIn('" + k + "',this.value" + (i != null ? "," + i : "") + ")\">" + esc(v || "") + "</textarea>" }
function tfDetOpen(f, k, def){ return (f.det[k] != null ? f.det[k] : def) ? " open" : "" }
function tfMatChips(f, i){   // 기존 자료 — i 없으면 내 소재(고르기 토글), i 있으면 그 구간 소재 칸에 이어 붙이기
  var ms = tfMats(f.key); if(!ms.length) return i == null ? "<p class=\"muted tf-mnone\">" + esc(tplT("tfMatNone", "이 대본엔 아직 찾아 둔 소재가 없어요 — 대본 카드 「📚 소재와 출처」에서 소재 찾기를 하면 여기서 골라요")) + "</p>" : "";
  var picked = (f.d.mat.picks || []).map(function(x){ return x.t });
  return "<div class=\"tf-mats\" role=\"group\" aria-label=\"" + esc(tplT("tfMatPick", "기존 자료에서 고르기")) + "\">" + ms.map(function(m, n){ var on = i == null && picked.indexOf(m.t) >= 0;
    return "<button class=\"chip tf-mat" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"" + (i == null ? "tf-matpick" : "tf-pmat") + "\" data-n=\"" + n + "\"" + (i != null ? " data-i=\"" + i + "\"" : "") + "><span>" + esc((m.kind ? m.kind + " · " : "") + m.t) + "</span>" + (m.src ? "<small>" + esc(m.src) + "</small>" : "") + "</button>" }).join("") + "</div>";
}
function tfLayerChips(f){
  var d = f.d, a1 = tplOpt(d.script), b1 = tplOpt(d.story);
  var ls = tplLayers().filter(function(L){ return L.id === "script" ? a1 && (a1.layers || {}).script : b1 && (b1.layers || {})[L.id] });
  if(!ls.length) return "";
  return "<div class=\"tf-layers\" role=\"group\" aria-label=\"" + esc(tplT("comboTarget", "쓸 층 (대상)")) + "\"><small>" + esc(tplT("tfLayers", "쓸 층 — 끄면 그 층은 지금 값 그대로")) + "</small>" + ls.map(function(L){ var on = !!d.on[L.id];
    return "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tf-layer\" data-l=\"" + esc(L.id) + "\">" + esc(L.name) + "</button>" }).join("") + "</div>";
}
function tfPartHtml(f, p, i){
  var open = !!f.open[i], o = tplInfo(tfPScript(p)), so = tplInfo(tfPStory(p));
  var sum = [o ? "📝 " + tplName(o) : "", so ? "🎬 " + tplName(so) : "", p.sayHow || p.how ? "✍️ " + tplT("tfHasSay", "지시") : "", p.mat ? "📚 " + tplT("tfHasMat", "소재") : ""].filter(Boolean).join(" · ") || tplT("tfPartEmpty", "아직 비어 있어요 — 펼쳐서 골라요");
  var head = "<button class=\"tf-phead\" data-act=\"tf-pexp\" data-i=\"" + i + "\" aria-expanded=\"" + open + "\"><span class=\"tr-ptag tf-ptag\">" + esc(p.part || "?") + "</span>" +
    "<span class=\"tf-pmini\">" + (o ? tfMini(o, " tf-mini") : "") + (so && so !== o ? tfMini(so, " tf-mini") : "") + "</span><span class=\"tf-psum\">" + esc(sum) + "</span><span class=\"tf-chev\" aria-hidden=\"true\">" + (open ? "▴" : "▾") + "</span></button>";
  if(!open) return "<div class=\"tf-part\" data-i=\"" + i + "\">" + head + "</div>";
  var chips = TPL_PARTS.map(function(n){ var on = p.part === n; return "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tf-pname\" data-i=\"" + i + "\" data-v=\"" + esc(n) + "\">" + esc(n) + "</button>" }).join("");
  return "<div class=\"tf-part open\" data-i=\"" + i + "\">" + head + "<div class=\"tf-pbody\">" +
    "<details class=\"tf-more\" data-det=\"pt" + i + "\" ontoggle=\"tfDet(this)\"" + tfDetOpen(f, "pt" + i, !String(p.part || "").trim()) + "><summary>" + esc(tplT("tfPartTarget", "대상 구간 바꾸기")) + "</summary><div class=\"tr-chips\">" + chips + "</div><label class=\"tr-field\"><small>" + esc(tplT("partOwn", "또는 직접 쓰기 (예: 두 번째 사례 · 3분대 전환)")) + "</small><input id=\"tf-p" + i + "-part\" type=\"text\" maxlength=\"20\" value=\"" + esc(p.part) + "\" oninput=\"tfIn('p:part',this.value," + i + ")\"></label></details>" +
    "<div class=\"tf-slots\">" + tfTile(f, "p" + i + "-script", tplT("tfSlotScript", "📝 대본 템플릿"), tplT("tfSlotScriptHelp", "말 흐름 · 훅 · 말투")) + tfTile(f, "p" + i + "-story", tplT("tfSlotStory", "🎬 연출 템플릿"), tplT("tfSlotStoryHelp", "장면 · 자막 · 그래픽")) + "</div>" +
    "<label class=\"tr-field\"><small>" + esc(tplT("partWhat", "③ 빌릴 것")) + "</small><input id=\"tf-p" + i + "-what\" class=\"tr-q\" type=\"text\" maxlength=\"120\" value=\"" + esc(p.what || "") + "\" placeholder=\"" + esc(tplT("partWhatPh", "예: 당일 장면을 먼저 보여 주는 15초 시작")) + "\" oninput=\"tfIn('p:what',this.value," + i + ")\"></label>" +
    "<label class=\"tr-field\"><small>" + esc(tplT("tfSayHow", "📝 대본 지시 — 이 구간 말을 어떻게")) + "</small>" + tfTa("tf-p" + i + "-say", "p:sayHow", p.sayHow, tplT("tfSayHowPh", "예: 첫 문장은 질문으로, 내 말투 그대로 두 문장 안"), 2, 600, i) + "</label>" +
    "<label class=\"tr-field\"><small>" + esc(tplT("tfHow", "🎬 연출 지시 — 이 구간 화면을 어떻게")) + "</small>" + tfTa("tf-p" + i + "-how", "p:how", p.how, tplT("partHowPh", "예: 내 채널 말투로 바꾸고 자막은 두 줄까지만"), 2, 600, i) + "</label>" +
    "<label class=\"tr-field\"><small>" + esc(tplT("tfPMat", "📚 이 구간 소재")) + "</small>" + tfTa("tf-p" + i + "-mat", "p:mat", p.mat, tplT("tfPMatPh", "예: 지난주 실제로 해 본 숫자 · 손님 말 한 줄"), 2, 600, i) + "</label>" + tfMatChips(f, i) +
    (p.dir && p.dir.name ? "<p class=\"lead\">" + esc(tplFill(tplT("partDirNow", "지금 고른 연출: 「{name}」 — 내가 쓴 방향 줄은 그대로예요"), { name: p.dir.name })) + "</p>" : "") +
    "<div class=\"acts\"><button class=\"btn sm\" data-act=\"tf-pdel\" data-i=\"" + i + "\">" + esc(tplT("tfPartDel", "✕ 이 구간 빼기")) + "</button></div></div></div>";
}
function tfLostHtml(f){
  if(!(f.lost || []).length) return "";
  return "<div class=\"tf-lost\"><b>" + esc(tplT("tfLostHead", "남겨 둔 글 — 다른 곳 값과 겹쳐 다시 불러오며 빼 둔 내 초안")) + "</b><p class=\"lead\">" + esc(tplT("tfLostHelp", "필요한 것만 복사해 아래 칸에 다시 넣어요. 창을 닫으면 사라져요.")) + "</p><ul>" +
    f.lost.map(function(x){ return "<li><small>" + esc(x.h) + "</small> " + esc(x.t) + "</li>" }).join("") + "</ul><div class=\"acts\"><button class=\"btn sm\" data-act=\"tf-lostcopy\">" + esc(tplT("tfLostCopy", "📋 남겨 둔 글 복사")) + "</button><button class=\"btn sm\" data-act=\"tf-lostoff\">" + esc(tplT("tfLostOff", "다 봤어요 — 치우기")) + "</button></div></div>";
}
function tfPanelHtml(f){
  var d = f.d, recLeft = tfRecPartsLeft(f), used = d.parts.map(function(p){ return p.part });
  var addChips = TPL_PARTS.filter(function(n){ return used.indexOf(n) < 0 }).map(function(n){ return "<button class=\"chip\" data-act=\"tf-padd\" data-v=\"" + esc(n) + "\">＋ " + esc(n) + "</button>" }).join("");
  var nm = (d.mat.picks || []).length;
  return "<div class=\"tf-panel\" id=\"tf-pc\">" + (f.brand !== cur ? "<div class=\"warn tf-cf\"><b>" + esc(tplFill(tplT("tfBrandHead", "지금 브랜드는 「{now}」 — 이 창은 「{was}」 대본이에요"), { now: tfBrandName(cur), was: tfBrandName(f.brand) })) + "</b><p class=\"lead\">" + esc(tplT("tfBrandHelp", "잘못된 브랜드에 저장되지 않게 적용을 막았어요. 「" + tfBrandName(f.brand) + "」로 돌아가 적용해요.")) + "</p></div>" : "") +
    (f.cf ? "<div class=\"warn tf-cf\"><b>" + esc(tplFill(tplT("tfCfHead", "다른 곳에서 「{what}」이(가) 바뀌었어요"), { what: f.cf.join(" · ") })) + "</b><p class=\"lead\">" + esc(tplT("tfCfHelp", "덮어쓰지 않았어요. 최신 값으로 다시 열어요 — 겹치지 않은 내 초안은 그대로 다시 얹고, 겹친 칸에 쓰던 글은 따로 남겨 둬요.")) + "</p><div class=\"acts\"><button class=\"btn primary\" data-act=\"tf-reload\">" + esc(tplT("tfReload", "최신 값으로 다시 불러오기")) + "</button></div></div>" : "") +
    tfLostHtml(f) +
    "<section class=\"tf-sec\"><h4>" + esc(tplT("tfSecAll", "① 전체 템플릿")) + "</h4><p class=\"lead\">" + esc(tplT("tfSecAllHelp2", "대본 전체 흐름과 영상 전체 연출을 큰 틀로 — 칸을 누르고 템플릿 그림에서 「템플릿 사용」")) + "</p>" +
      "<div class=\"tf-slots\">" + tfTile(f, "all-script", tplT("tfSlotScript", "📝 대본 템플릿"), tplT("tfSlotScriptHelp", "말 흐름 · 훅 · 말투")) + tfTile(f, "all-story", tplT("tfSlotStory", "🎬 연출 템플릿"), tplT("tfSlotStoryHelp", "장면 · 자막 · 그래픽")) + "</div>" + tfLayerChips(f) +
      "<details class=\"tf-more\" data-det=\"dir\" ontoggle=\"tfDet(this)\"" + tfDetOpen(f, "dir", !!d.dir) + "><summary>" + esc(tplT("tfDir", "✍️ 두 템플릿을 어떻게 섞을지 (선택)")) + "</summary>" + tfTa("tf-dir", "dir", d.dir, tplT("comboDirPh", "예: 대본은 이 흐름 그대로, 연출은 자막만 내 채널 색으로"), 2, 2000) + "</details></section>" +
    "<section class=\"tf-sec\"><h4>" + esc(tplFill(tplT("tfSecParts", "② 구간마다 — {n}곳"), { n: d.parts.length })) + "</h4><p class=\"lead\">" + esc(tplT("tfSecPartsHelp", "펼쳐서 📝 대본 · 🎬 연출을 따로 고르고, 바꾸고, 빼요. 구간마다 지시와 소재를 따로 적어요.")) + "</p>" +
      (d.parts.length ? "<div class=\"tf-parts\">" + d.parts.map(function(p, i){ return tfPartHtml(f, p, i) }).join("") + "</div>" : "<p class=\"muted\">" + esc(tplT("tfNoParts", "아직 구간이 없어요 — 아래에서 더하거나 추천을 불러와요")) + "</p>") +
      (recLeft.length ? "<div class=\"acts\"><button class=\"btn sm primary\" data-act=\"tf-precs\">" + esc(tplFill(tplT("tfRecParts", "💡 추천 구간 {n}곳 불러오기"), { n: recLeft.length })) + "</button></div>" : "") +
      (addChips ? "<div class=\"tr-chips tf-addparts\" role=\"group\" aria-label=\"" + esc(tplT("partAdd", "＋ 구간 추가")) + "\">" + addChips + "</div>" : "") + "</section>" +
    "<section class=\"tf-sec\"><h4>" + esc(tplT("tfSecMat", "③ 📚 내 소재")) + (nm ? " <span class=\"pill\">" + esc(tplFill(tplT("tfMatN", "고른 자료 {n}"), { n: nm })) + "</span>" : "") + "</h4><p class=\"lead\">" + esc(tplT("tfSecMatHelp", "템플릿에 넣을 내 이야기 · 숫자 · 상품 — 직접 쓰거나 찾아 둔 자료에서 골라요")) + "</p>" +
      tfTa("tf-mat", "mat", d.mat.text, tplT("tfMatPh", "예: 이번 주 실제로 써 본 결과, 손님이 한 말, 꼭 넣을 상품 이름"), 3, 2000) + tfMatChips(f) + "</section>" +
    "<section class=\"tf-sec\"><h4>" + esc(tplT("tfSecPrompt", "④ ✍️ 추가 지침")) + "</h4>" + tfTa("tf-prompt", "prompt", d.prompt, tplT("tfPromptPh", "변경하고 싶은 내용을 설명하세요 — 예: 훅은 빠르게, 자막은 내 채널 색"), 3, 2000) + "</section>" +
    "<section class=\"tf-sec tf-res\"><h4>" + esc(tplT("tfSecRes2", "⑤ 결합 결과 — 고른 템플릿 · 소재 · 지시 · 원고를 한데")) + "</h4><div id=\"tf-prev\">" + tfPrevHtml(f) + "</div>" +
      "<div class=\"acts\"><button class=\"btn sm primary\" data-act=\"tf-copy\">" + esc(tplT("tfCopy", "📋 결합 결과 복사")) + "</button><button class=\"btn sm\" data-act=\"tf-toedit\" title=\"" + esc(tplT("tfToEditHelp", "대본 글을 이 조합으로 다듬게 하는 말을 첨삭 칸에 채워요 — 보내기는 직접")) + "\">" + esc(tplT("tfToEdit", "✍️ 대본도 이대로 다듬기 — 첨삭 칸에 채우기")) + "</button></div></section></div>";
}
/* 결과 미리보기 — 결합 결과(실제 값) · 바뀌는 것 · 그대로 · 그다음 (저장과 같은 tfNext 계산) */
function tfPrevHtml(f){
  var br = tfBrief(f), nx = br.nx, saved = tplApplied(f.key) || {}, one = nx.one, ch = [];
  var res = "<div class=\"tf-brief\" aria-label=\"" + esc(tplT("tfSecRes2", "결합 결과")) + "\">" + br.secs.map(function(s){ return "<div class=\"tf-bsec\"><b>" + esc(s.h) + "</b><ul>" + s.items.map(function(x){ return "<li" + (x.warn ? " class=\"warn\"" : "") + ">" + esc(x.t) + "</li>" }).join("") + "</ul></div>" }).join("") + "</div>";
  if(tfAllT(f, saved)) ch = ch.concat(nx.rows.filter(function(r){ return r.kind !== "same" }).map(function(r){ return "<li>" + tplChangeLis([r], function(x){ return tplName(tplInfo(x.id)) }).replace(/^<li[^>]*>|<\/li>$/g, "") + "</li>" }));
  if(f.t.dir && !tfSame((one.combo || {}).dir || "", (saved.combo || {}).dir || "")) ch.push("<li>" + esc(tplT("tfChDir", "섞는 방향 바뀜")) + "</li>");
  if(f.t.parts){ var bp = saved.parts || [], np = one.parts || [], bn = bp.map(function(p){ return p.part }), nn = np.map(function(p){ return p.part });
    np.forEach(function(p){ var j = bn.indexOf(p.part); ch.push(j < 0 ? "<li>" + esc(tplFill(tplT("tfChPartNew", "✂️ 「{part}」 새로"), { part: p.part })) + "</li>" : !tfSame(bp[j], p) ? "<li>" + esc(tplFill(tplT("tfChPartMod", "✂️ 「{part}」 바뀜"), { part: p.part })) + "</li>" : "") });
    bp.forEach(function(p){ if(nn.indexOf(p.part) < 0) ch.push("<li class=\"tr-drop\">" + esc(tplFill(tplT("tfChPartDel", "✂️ 「{part}」 빠짐"), { part: p.part })) + "</li>") }) }
  if(f.t.mat && !tfSame(one.material || null, saved.material || null)) ch.push("<li>" + esc(one.material ? tplT("tfChMat", "📚 소재 바뀜") : tplT("tfChMatDel", "📚 소재 지움")) + "</li>");
  if(f.t.prompt && (one.prompt || "") !== (saved.prompt || "")) ch.push("<li>" + esc(one.prompt ? tplT("tfChPrompt", "✍️ 추가 지침 바뀜") : tplT("tfChPromptDel", "✍️ 추가 지침 지움")) + "</li>");
  ch = ch.filter(Boolean);
  var conf = !!(((SETS[cur] || {}).confirm || {})[f.key]), linked = tplLinked(cur);
  var next = linked === false ? "<p class=\"warn\">" + esc(tplT("tfNextUnlinked", "이 브랜드는 촬영실 채널과 안 이어져 있어요 — 여기 기획 앱에만 남아요")) + "</p>"
    : "<p class=\"lead\">" + esc(conf ? tplT("tfNextConf", "✅ 이미 컨펌한 대본 — 촬영실이 다음에 읽을 때 반영돼요. 이미 만든 촬영 준비는 촬영실에서 「다시 만들기」를 해야 바뀌어요.") : tplT("tfNextPre", "✅ 컨펌하면 촬영실이 이 템플릿 · 소재 · 지시로 장면과 촬영 지시를 만들어요.")) + "</p>";
  return res + "<h4>" + esc(tplT("tfChTitle", "적용하면 바뀌는 것")) + "</h4>" + (ch.length ? "<ul class=\"tf-ch\">" + ch.join("") + "</ul>" : "<p class=\"muted\">" + esc(tplT("tfChNone", "아직 바뀐 것 없음")) + "</p>") +
    "<p class=\"lead\">" + esc(tplT("tfKeep", "그대로 두는 것: 대본 글 · 직접 쓴 문장 · ✅ 컨펌 · 다른 대본 · 손대지 않은 칸")) + "</p>" + next;
}
function tfPrevUpdate(){
  var f = ui.tplFlow; if(!f) return;
  var p = document.getElementById("tf-prev"); if(p) p.innerHTML = tfPrevHtml(f);
  var n = document.getElementById("tf-dirty"); if(n) n.textContent = tfDirty() ? tplT("tfDirtyOn", "적용 전 변경 있음") : tplT("tfDirtyOff", "바뀐 것 없음");
}
function tfCardHtml(f, o, rc, side, cid, used){
  var w = tplW(), vn = tplVtOf(o), on = o.id === cid, ub = used[o.id] || [], g = tfGist(o, side);
  var q = [o.name, tplName(o), o.has, o.intro, (o.use || {}).fits, (o.script || {}).flow, (o.script || {}).tone, (o.story || {}).typeName, g.join(" ")].concat(Object.keys(o.layers || {}).map(function(l){ return tplLayer(l).name }), ((o.use || {}).borrow || []).map(function(b){ return b.part + " " + b.what })).join(" ").toLowerCase();
  return "<li class=\"tf-card" + (on ? " on" : "") + (rc ? " rec" : "") + "\" data-q=\"" + esc(q + " " + (vn ? tplVtName(vn) : "").toLowerCase()) + "\"><div class=\"tf-cpic\">" +
    "<button class=\"tf-cimg\" data-act=\"tr-open\" data-id=\"" + esc(o.id) + "\" aria-label=\"" + esc(tplName(o) + " " + (w.detail || "자세히 보기")) + "\">" + tfBig(o, side) + "</button>" +
    "<span class=\"tf-ctop\">" + (rc ? "<span class=\"tf-rtag\">" + esc(tplT("recTag", "💡 추천")) + "</span>" : "") + ub.map(function(u){ return "<span class=\"tf-ubadge\">✓ " + esc(u) + "</span>" }).join("") + "</span>" +
    "<button class=\"tf-cuse" + (on ? " on" : "") + "\" data-act=\"tf-use\" data-id=\"" + esc(o.id) + "\" aria-pressed=\"" + on + "\">" + esc(on ? tplT("tfUsing", "✓ 사용 중 · 빼기") : tplT("tfUseBtn", "템플릿 사용")) + "</button></div>" +
    "<div class=\"tf-cw\"><b>" + esc(tplName(o)) + "</b>" + (g.length && tfHasPic(o) ? "<small class=\"tf-gist\">" + esc(g[0]) + "</small>" : "") + "<small>" + esc([vn ? tplVtName(vn) : "", tplSubline(o)].filter(Boolean).join(" · ")) + "</small>" +
    (rc && rc.why ? "<small class=\"tr-recwhy\">" + esc(tplT("recWhyPre", "왜: ") + rc.why) + "</small>" : "") + "</div></li>";
}
function tfGalHtml(f){
  var list = tfList(f), recs = tfRecs(f), recBy = {}, tab = tplPickTab(list, recs), tabs = tplTabs(list), vt = tplIsTree(tab) ? "" : f.vt || "", used = tfUsedBy(f), cid = tfSlotId(f, f.slot), side = tfSide(f.slot);
  recs.forEach(function(r, i){ recBy[r.id] = { why: r.why, i: i } });
  if(recs.length) tabs.unshift({ id: "rec", name: tplT("tabRec", "💡 추천"), n: recs.length });
  var byId = {}; list.forEach(function(o){ byId[o.id] = o });
  var recRows = recs.map(function(r){ return byId[r.id] }).filter(Boolean), others = list.filter(function(o){ return !recBy[o.id] });
  var inTab = tab === "rec" ? recRows.concat(others)
    : list.filter(function(o){ return tplInTab(o, tab) }).map(function(o, i){ return { o: o, i: i } }).sort(function(x, y){ var a0 = recBy[x.o.id], b0 = recBy[y.o.id]; return a0 && b0 ? a0.i - b0.i : a0 ? -1 : b0 ? 1 : x.i - y.i }).map(function(x){ return x.o });
  function okVt(o){ return !vt || (tplVtOf(o) || "-") === vt }
  /* 💡 추천 탭 — 추천을 먼저, 아래에 같은 칸의 다른 후보를 같이 (추천이 1~2장이어도 견줘 고르게) */
  var secs = tab === "rec" ? [{ h: tplT("tfGRec", "💡 이 칸 추천"), rows: recRows.filter(okVt) }, { h: tplT("tfGOther", "🖼 다른 후보 — 추천과 견줘 보세요"), rows: others.filter(okVt) }] : [{ h: "", rows: inTab.filter(okVt) }];
  var nAll = secs.reduce(function(s, x){ return s + x.rows.length }, 0);
  var slots = ["all-script", "all-story"].concat([].concat.apply([], f.d.parts.map(function(p, i){ return ["p" + i + "-script", "p" + i + "-story"] })));
  var slotRow = "<div class=\"tf-srow\" role=\"group\" aria-label=\"" + esc(tplT("tfSlotRow", "어느 칸에 넣을까")) + "\">" + slots.map(function(s){ var on = s === f.slot, has = !!tfSlotId(f, s);
    return "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tf-slot\" data-s=\"" + esc(s) + "\" data-g=\"1\">" + (has ? "✓ " : "") + esc(tfSlotName(f, s)) + "</button>" }).join("") + "</div>";
  var tabRow = "<div class=\"tr-tabs\" role=\"group\" aria-label=\"" + esc(tplT("tabsLabel", "템플릿 분류")) + "\">" + tabs.map(function(x){ var on = x.id === tab;
    return "<button class=\"chip" + (on ? " on" : "") + "\" aria-pressed=\"" + on + "\" data-act=\"tr-tab\" data-t=\"" + esc(x.id) + "\">" + esc(x.name) + " <small>" + x.n + "</small></button>" }).join("") + "</div>" + tplTreeRow(list, tab) + (tplIsTree(tab) ? "" : tplVtRow(inTab, vt, tab, list));
  var body = secs.filter(function(s){ return s.rows.length }).map(function(s){ return "<section class=\"tf-gsec\">" + (s.h ? "<h4 class=\"tf-gh\">" + esc(s.h) + " <small>" + s.rows.length + "</small></h4>" : "") +
    "<ul class=\"tf-grid\">" + s.rows.map(function(o){ return tfCardHtml(f, o, recBy[o.id], side, cid, used) }).join("") + "</ul></section>" }).join("");
  var empty = vt && inTab.length ? tplFill(tplT("vtEmpty", "이 탭에 「{vt}」 템플릿이 없어요 — 위 「전체」 유형으로 풀어요"), { vt: vt === "-" ? tplT("vtNone", "미분류") : tplVtName(vt) })
    : tab === "fav" ? tplT("favEmpty", "☆ 을 누르면 즐겨찾기에 모여요 — 다음부터 이 탭에서 바로 넣어요") : tab.indexOf("c:") === 0 ? tplT("catEmpty", "이 분류엔 아직 템플릿이 없어요 — 「전체」 탭에서 🏷 로 넣어요") : tplT("tfGalNone", "이 칸에 넣을 수 있는 템플릿이 없어요 — 다른 칸을 고르거나 「전체」 탭을 봐요");
  return "<div class=\"tf-gal\" id=\"tpm-c\"><div class=\"tf-ghead\"><h3>" + esc(tplT("tfGalTitle1", "이 템플릿으로")) + " <em>" + esc(tplT("tfGalTitle2", "만들기")) + "</em></h3><p class=\"lead\">" + esc(tplFill(tplT("tfGalHelp", "「{slot}」 칸에 넣을 템플릿을 그림으로 보고 골라요 — 내 소재 · 지시와 합쳐져요"), { slot: tfSlotName(f, f.slot) })) + "</p></div>" + slotRow + tabRow +
    "<input class=\"tr-q\" id=\"tf-q\" type=\"search\" value=\"" + esc(f.q || "") + "\" placeholder=\"" + esc(tplT("pickSearch", "이름 · 용도로 찾기")) + "\" aria-label=\"" + esc(tplT("pickSearch", "이름 · 용도로 찾기")) + "\" oninput=\"tfFilter(this.value)\">" +
    "<p class=\"lead\" id=\"tf-n\">" + esc(tplFill(tplT("tfCount", "{m} / {n}개"), { m: nAll, n: nAll })) + "</p><p class=\"lead\" id=\"tf-none\"" + (nAll ? " hidden" : "") + ">" + esc(nAll ? tplT("tfQNone", "찾는 말에 맞는 템플릿이 없어요 — 찾기 칸을 비워요") : empty) + "</p>" + body + "</div>";
}
function tfHtml(){
  var f = ui.tplFlow; if(!f) return "";
  var w = tplW(), conf = !!(((SETS[f.brand] || {}).confirm || {})[f.key]), nPick = Object.keys(tfUsedBy(f)).length;
  return "<div class=\"tfw\" role=\"dialog\" aria-modal=\"true\" aria-label=\"" + esc(tplT("tfTitle", "🎛 템플릿 워크플로우")) + "\" data-pane=\"" + esc(f.pane) + "\">" +
    "<div class=\"tf-h\"><span class=\"tf-ht\"><b>" + esc(tplT("tfTitle", "🎛 템플릿 워크플로우")) + "</b><small>「" + esc(f.title) + "」 · " + esc(conf ? tplT("tfConfYes", "✅ 컨펌함") : tplT("tfConfNo", "컨펌 전")) + "</small></span>" +
      "<button class=\"setm-x\" data-act=\"tr-close\" aria-label=\"" + esc(w.close || "닫기") + "\">✕</button></div>" +
    "<div class=\"tf-seg seg\" role=\"tablist\"><button role=\"tab\" class=\"" + (f.pane === "panel" ? "on" : "") + "\" aria-selected=\"" + (f.pane === "panel") + "\" data-act=\"tf-pane\" data-v=\"panel\">" + esc(tplFill(tplT("tfPanePanel", "🧩 내 조합 {n}"), { n: nPick })) + "</button>" +
      "<button role=\"tab\" class=\"" + (f.pane === "gal" ? "on" : "") + "\" aria-selected=\"" + (f.pane === "gal") + "\" data-act=\"tf-pane\" data-v=\"gal\">" + esc(tplT("tfPaneGal", "🖼 템플릿 고르기")) + "</button></div>" +
    "<div class=\"tf-body\">" + tfPanelHtml(f) + tfGalHtml(f) + "</div>" +
    "<div class=\"tf-foot\"><small id=\"tf-dirty\">" + esc(tfDirty() ? tplT("tfDirtyOn", "적용 전 변경 있음") : tplT("tfDirtyOff", "바뀐 것 없음")) + "</small><button class=\"btn\" data-act=\"tr-close\">" + esc(tplT("cancel", "취소")) + "</button>" +
      "<button class=\"bp-entry\" data-prompt-owner data-act=\"tf-prompt\">✦ 프롬프트</button><button class=\"btn primary\" data-act=\"tf-save\">" + esc(tplT("tfSave", "✓ 이 대본에 적용")) + "</button></div></div>";
}
/* 대본 카드 위 — 눈에 띄는 입구 한 줄: 지금 적용한 그림 · 요약 · 열기 */
function tfBarHtml(x){
  if(!tplReady()) return "";
  var key = x.rec || x.title, got = tplApplied(key) || {}, ids = [], seen = {};
  function add(id){ if(id && !seen[id] && tplInfo(id)){ seen[id] = 1; ids.push(id) } }
  if(got.combo){ add(got.combo.script); add(got.combo.story) } Object.keys(got.layers || {}).forEach(function(l){ add((got.layers[l] || {}).id) });
  (got.parts || []).forEach(function(p){ add(p.id); if(p.story) add(p.story.id) });
  var bits = [ids.length ? tplFill(tplT("tfBarTpl", "템플릿 {n}개"), { n: ids.length }) : "", (got.parts || []).length ? tplFill(tplT("partsCount", "✂️ 구간 {n}곳"), { n: got.parts.length }) : "", tfMatHas(got.material) ? tplT("tfBarMat", "📚 소재") : "", String(got.prompt || "").trim() ? tplT("tfBarPrompt", "✍️ 지침") : ""].filter(Boolean);
  return "<button class=\"tf-bar\" data-act=\"tf-open\" data-key=\"" + esc(key) + "\" data-label=\"" + esc(x.title) + "\"><span class=\"tf-bthumbs\">" + (ids.length ? ids.slice(0, 3).map(function(id){ return tfMini(tplInfo(id), " tf-bt") }).join("") : "<span class=\"tf-bt none\">🎛</span>") + "</span>" +
    "<span class=\"tf-btw\"><b>" + esc(tplT("tfBarTitle", "🎛 템플릿 워크플로우 — 그림 보고 고르고 소재 · 지시 넣기")) + "</b><small>" + esc(bits.length ? bits.join(" · ") : tplT("tfBarEmpty", "아직 적용 없음 — 대본 · 연출 템플릿과 내 소재를 합쳐 결과를 봐요")) + "</small></span><span class=\"tf-bgo\">" + esc(tplT("tfBarOpen", "열기 →")) + "</span></button>";
}
/* ── 단추 ── */
function tfPrompt(f, anchor){
  const before = JSON.stringify(f.d), d = f.d;
  const fields = {
    prompt: { label: "전체 대본과 연출 지침", value: d.prompt, max: 2000 },
    mat: { label: "내 소재", value: d.mat.text, max: 2000 },
    dir: { label: "템플릿 조합 방법", value: d.dir, max: 600 }
  };
  for(const side of ["script","story"]){
    const choices = Object.fromEntries(tfList({...f, slot:"all-"+side}).filter(o => tplOpt(o.id)).map(o => [o.id, tplName(o)]));
    if(Object.keys(choices).length) fields[side] = {label:side === "script" ? "대본 템플릿" : "연출 템플릿", value:d[side], choices};
  }
  d.parts.forEach((p,i) => {
    for(const [key,label] of Object.entries({sayHow:"대본",how:"연출",mat:"소재"}))
      fields[i+"."+key] = {label:(p.part || (i+1)+"구간")+" "+label, value:p[key], max:600};
  });
  window.BrainyPrompt.open({anchor, task:f.title+" · 대본과 연출 조합", fields, applyLabel:"내 조합에 넣기",
    valid:() => ui.tplFlow === f && JSON.stringify(f.d) === before,
    apply(patch){
      for(const [k,v] of Object.entries(patch)){
        if(k === "script" || k === "story"){ tplComboSet(d,k,v); f.t.all = true }
        else if(k.includes(".")){ const [i,key] = k.split("."); tfIn("p:"+key,v,+i); f.open[i] = true }
        else tfIn(k,v);
      }
      f.pane = "panel"; tplRender();
    }
  });
}
function tfAct(name, el){
  if(!/^tf-/.test(name)) return false;
  var d = (el || {}).dataset || {}, f = ui.tplFlow;
  if(name === "tf-open"){ tfStart(d.key, d.label); return true }
  if(!f) return true;
  if(name === "tf-prompt"){ tfPrompt(f, el); return true }
  if(name === "tf-save"){ tfSave(); return true }
  if(name === "tf-reload"){ tfReload(); return true }
  if(name === "tf-copy"){ tfCopyBrief(); return true }
  if(name === "tf-lostcopy"){ var lt = (f.lost || []).map(function(x){ return x.h + ": " + x.t }).join("\n"); try{ navigator.clipboard.writeText(lt).then(function(){ toast(tplT("tfCopied", "복사했어요")) }, function(){ toast(tplT("tfCopyFail", "복사를 못 했어요 — 길게 눌러 복사해 주세요")) }) }catch(e){ toast(tplT("tfCopyFail", "복사를 못 했어요 — 길게 눌러 복사해 주세요")) } return true }
  if(name === "tf-lostoff"){ f.lost = null; tplRender(); return true }
  if(name === "tf-pane"){ f.pane = d.v === "gal" ? "gal" : "panel"; tplRender(); return true }
  if(name === "tf-slot"){ tfGo(f, d.s); if(!d.g) f.pane = "gal"; var sp = tfSlotPart(f); if(sp) f.open[sp.i] = true; tplRender(); return true }
  if(name === "tf-use"){ tfUse(d.id); return true }
  if(name === "tf-clear"){ tfClear(d.s); return true }
  if(name === "tf-storyback"){ var p0 = f.d.parts[+d.i]; if(p0){ tfPSet(p0, "story", tfPScript(p0)); f.t.parts = true; tplRender(); tfPrevUpdate() } return true }
  if(name === "tf-layer"){ f.d.on[d.l] = !f.d.on[d.l]; f.t.all = true; tplRender(); tfPrevUpdate(); return true }
  if(name === "tf-pexp"){ f.open[d.i] = !f.open[d.i]; tplRender(); return true }
  if(name === "tf-pname"){ var p1 = f.d.parts[+d.i]; if(p1){ p1.part = d.v; p1._t = true; f.t.parts = true; tplRender(); tfPrevUpdate() } return true }
  if(name === "tf-padd"){ tfPartAdd(d.v); return true }
  if(name === "tf-precs"){ var left = tfRecPartsLeft(f), room = TF_MAX - f.d.parts.length;
    if(room <= 0){ toast(tplFill(tplT("tfPartsMax", "촬영실은 구간을 {max}곳까지 받아요 — 안 쓰는 구간을 빼고 더해 주세요"), { max: TF_MAX })); return true }
    left.slice(0, room).forEach(function(p){ var c = tplPartClean(p); c._t = true; f.d.parts.push(c) }); f.t.parts = true;
    toast(tplFill(tplT("tfRecPartsDone", "추천 구간 {n}곳을 불러왔어요 — 적용을 눌러야 저장돼요"), { n: Math.min(left.length, room) })); tplRender(); tfPrevUpdate(); return true }
  if(name === "tf-pdel"){ var i = +d.i, gone = f.d.parts[i]; if(!gone) return true;
    f.d.parts.splice(i, 1); f.open = {}; Object.keys(f.view).forEach(function(k){ if(/^p\d/.test(k)) delete f.view[k] }); if(tfSlotPart(f)) f.slot = "all-script"; f.t.parts = true;
    toast(tplFill(tplT("tfPartDelDone", "「{part}」 구간을 뺐어요 — 적용 전이라 되돌릴 수 있어요"), { part: gone.part || "?" }), { label: "되돌리기", run: function(){ if(ui.tplFlow === f){ f.d.parts.splice(Math.min(i, f.d.parts.length), 0, gone); tplRender(); tfPrevUpdate() } } });
    tplRender(); tfPrevUpdate(); return true }
  if(name === "tf-matpick"){ var m = tfMats(f.key)[+d.n]; if(!m) return true; var ps = f.d.mat.picks || [], j = ps.map(function(x){ return x.t }).indexOf(m.t);
    if(j >= 0) ps.splice(j, 1); else ps.push({ t: m.t, src: m.src, url: m.url }); f.d.mat.picks = ps; f.t.mat = true; tplRender(); tfPrevUpdate(); return true }
  if(name === "tf-pmat"){ var m2 = tfMats(f.key)[+d.n], p2 = f.d.parts[+d.i]; if(!m2 || !p2) return true;
    if(String(p2.mat || "").indexOf(m2.t) < 0){ var nm2 = (p2.mat ? p2.mat + " / " : "") + m2.t; if(nm2.length > 600){ toast(tplT("tfPMatFull", "이 구간 소재 칸은 600자까지예요 — 더 붙이지 않았어요")); return true } p2.mat = nm2 }
    p2._t = true; f.t.parts = true; tplRender(); tfPrevUpdate(); return true }
  if(name === "tf-toedit"){ tfToEdit(); return true }
  return true;
}
