/* ── 📝 대본(컨펌 전 · 컨펌 후 탭) — 레퍼런스 보기 안에서 찾기 · 전문 보기 · 직접 고치기 · 지우기 (2026-12-24 동욱 「모솔 말고 다른채널들도 레퍼런스앱에 컨펌전 대본도 보게하자 지우게도 하고」 「수정도 할수 있고」)
   주소: ?b=<브랜드>#watch/d (목록) · #watch/d/<열쇠> (전문). 레퍼런스 채널이 없는 브랜드도 이 칸은 돈다.
   컨펌 전 = 대본.json items 중 ✅ 컨펌(ct.set confirm 열쇠)이 없고 · 확정 status(맥 AUTO_LOCKED 와 같은 말) · confirmed 표시가 없고 · 🗑 지우지 않은 것.
     열쇠는 scKey(rec, 없으면 제목) — 월요일 초안 W… 번호는 브랜드마다 같으니 고치기 · 지우기 상태는 늘 브랜드(b)와 같이 둔다.
   고치기 — 고친 칸만 서버 ct.set/<브랜드>.scEdit[열쇠] = {at, base(그 대본 updatedAt), label, 고친 칸} 으로. 서버 값을 읽고 그 칸만 바꿔 쓴다(앱 규칙 19 · 26 — 컨펌 · 다른 설정 그대로).
     → 맥 content_app.py script_edit_apply 가 그 브랜드 대본.json 에 적는다(컨펌 · 잠김 · 그사이 바뀜 · 못 찾음이면 거절) → 대본.json editRes[열쇠] {at, ok, why} · 그 대본 edits 에 한 줄
     → 다시 올라온 자료(ct.data .script)에서 결과를 보면 알림 뒤 scEdit 에서 뺀다. 결과가 오기 전엔 고친 글을 「원본에 적는 중」으로 보인다.
   지우기 — 대본 칸과 같은 🗑(ct.set gone · 「지운 것」에서 되돌리기 · 10초 되돌리기 알림). 제목을 한 번 더 보이고 「지우기 확인」을 눌러야 지운다. 원고 파일은 안 지운다.
   (2026-12-24 Codex 검수 보완)
   · 고치는 사이 원본(updatedAt)이 바뀌면 기준(base)을 몰래 새로 바꾸지 않는다 — 저장을 멈추고 칸별로 새 원본 · 내 글을 비교해 보인 뒤 사용자가 고른다
     (「내 글을 새 원본 위에 저장」 · 「새 원본으로 다시 쓰기」 · 취소). 쓰던 글은 고를 때까지 그대로.
   · 맥이 거절한 글 · 다른 대본을 열며 밀려난 쓰던 글은 DF_KEEP(이 기기 ct.dfkeep)에 브랜드|열쇠로 남겨 「✏️ 고치기」에서 이어 쓴다.
   · 지우기 · 「지운 것」 되돌리기 · 10초 되돌리기는 setS(화면 사본 통째) 대신 dfGoneSafe — 서버 최신 ct.set 을 읽고 gone 한 칸만 바꾼다.
     이미 컨펌 · 설정 못 읽음 · 옛 기록 보는 중 · 저장 실패면 안 바꾸고 이유를 알린다. 되돌리기 알림은 지운 브랜드(ui.undo.b)에서만 보이고 돈다. */
var DF_FIELDS = [["title", "제목", 1], ["summary", "스크립트 요약", 6], ["shoot", "촬영 요약", 6], ["script", "대본 뼈대", 14], ["todo", "아직 정해야 할 것", 5]];
var DF_LOCKED = { "확정": 1, "확정됨": 1, "컨펌": 1, "컨펌함": 1, "컨펌됨": 1, "컨펌 완료": 1 };   /* 맥 content_app.AUTO_LOCKED 와 같은 말 */
var DF_MAX = 60000;   /* 한 번에 보내는 글 길이 상한 — 설정 문서가 너무 커지지 않게 */
function dfStr(v){ return v == null ? "" : String(v) }
function dfConf(){ return (SETS[cur] || {}).confirm || {} }
function dfLocked(x){ var k = scKey(x); return !!(dfConf()[k] || DF_LOCKED[dfStr(x.status).trim()] || x.confirmed || x.confirmedAt) }
function dfAll(){ var sc = part("script"); return (sc && sc.items) || [] }
function dfFind(key){ return dfAll().filter(function(x){ return scKey(x) === key }) }
function dfList(){ return wtScripts().filter(function(x){ return !dfLocked(x) }) }
function dfPend(key){ return ((SETS[cur] || {}).scEdit || {})[key] || null }
function dfResult(key, p){   /* 맥이 이 고치기를 처리했나 — editRes(성공 · 거절) 또는 그 대본 edits 에 같은 at */
  if(!p) return null;
  var sc = part("script"), res = sc && sc.editRes && sc.editRes[key];
  if(res && res.at === p.at) return res;
  var x = dfFind(key)[0], e = x && Array.isArray(x.edits) && x.edits.filter(function(y){ return y && y.at === p.at })[0];
  return e ? { at: p.at, ok: true } : null;
}
function dfShown(x){   /* 원본에 적는 중이면 고친 글을 겹쳐 보인다 */
  var p = dfPend(scKey(x)); if(!p || dfResult(scKey(x), p)) return x;
  var o = Object.assign({}, x); DF_FIELDS.forEach(function(f){ if(typeof p[f[0]] === "string") o[f[0]] = p[f[0]] }); return o;
}
function dfDay(s){ return dfStr(s).slice(5, 10).replace("-", "/") }
/* 서버 ct.set/<지금 브랜드> 를 읽고 fn(data) 로 한 칸만 바꿔 쓴다 — fn 이 글을 돌려주면 쓰지 않고 그 이유로 실패. 그사이 다른 곳이 바꿨으면 두 번까지 다시 */
/* 브랜드마다 한 줄로(DF_Q) — 앞 저장이 서버에 닿은 뒤 다음을 읽는다. 통째 저장(saveSet)과도 겹치지 않게 서로 기다린다 (2026-12-26 Codex 검수: 컨펌 뒤 바로 보관하면 앞 것이 사라짐) */
var DF_Q = {}, DF_N = {}, DF_AFTER = {};
function dfPatch(fn, b){
  var id = b || cur, run = function(){ return dfIdle(id).then(function(){ return dfPatch1(fn, id) }) };
  DF_N[id] = (DF_N[id] || 0) + 1;
  var p = (DF_Q[id] || Promise.resolve()).then(run, run), end = function(){ if(!--DF_N[id] && DF_AFTER[id]){ delete DF_AFTER[id]; saveSet(id) } };
  DF_Q[id] = p; p.then(end, end);
  return p;
}
function dfIdle(id){ return new Promise(function(ok){ (function w(){ if(!(SAVING[id] || {}).busy) return ok(); setTimeout(w, 40) })() }) }
function dfPatch1(fn, b){
  var R = window.BRAINY, id = b || cur, tries = 0;
  if(!id || !DB || !SETS_LIVE || !R || !R.read || !R.put) return Promise.reject({ message: "아직 서버 설정을 못 읽어서 저장하지 않았어요 — 잠시 뒤 다시 눌러 주세요 (바뀐 것 없음)" });
  if(typeof PAST !== "undefined" && PAST && PAST.brand === id) return Promise.reject({ message: typeof PAST_BLOCK === "string" ? PAST_BLOCK : "지난 기록을 보는 중이에요" });
  return (function go(){
    return R.read("ct.set/" + id).then(function(r){
      var next = Object.assign({}, r.data || {}), why = fn(next);
      if(why) throw { code: "refused", message: why };
      next.updatedAt = new Date().toISOString();
      return R.put("ct.set/" + id, next, r.at).then(function(){ return next });
    }).then(function(next){
        SETS[id] = Object.assign({}, next, DF_AFTER[id] || {});   /* 그사이 이 화면에서 바꾼 다른 설정(DF_AFTER)은 얹어 두고, 줄이 끝나면 saveSet 이 보낸다 */
        return next },
      function(e){ if(e && e.code === "conflict" && ++tries < 3) return go(); throw e });
  })();
}
/* 알릴 글 — 우리가 거절한 이유(refused · 미리 막음)는 그대로, 서버 · 인터넷 오류는 쉬운 말로 */
function dfErr(err, what){ return (err && err.message && (!err.code || err.code === "refused")) ? err.message : what + " — 인터넷을 확인하고 다시 눌러 주세요 (바뀐 것 없음)" }
/* 쓰던 글 보관 — 브랜드|열쇠마다 {b, key, base, orig, vals, err}. 이 기기에만(ct.dfkeep) · 서버에 안 씀 */
var DF_KEEP = (typeof load === "function" && load("ct.dfkeep", {})) || {};
function dfKeepPut(e){ if(!e || !e.key || !e.vals || !Object.keys(e.vals).length) return; DF_KEEP[e.b + "|" + e.key] = { b: e.b, key: e.key, base: e.base, orig: e.orig || null, vals: e.vals, err: e.err || "" }; save("ct.dfkeep", DF_KEEP) }
function dfKeepGet(b, key){ return DF_KEEP[b + "|" + key] || null }
function dfKeepDrop(b, key){ if(DF_KEEP[b + "|" + key]){ delete DF_KEEP[b + "|" + key]; save("ct.dfkeep", DF_KEEP) } }
function dfSnap(x){ var o = {}; DF_FIELDS.forEach(function(f){ o[f[0]] = dfStr(x && x[f[0]]) }); return o }
/* 고치는 사이 원본이 바뀌었나 — 바뀌었으면 칸별 비교 {now, theirs:[바뀐 칸], mine:[내가 고친 칸], both:[둘 다]} */
function dfStale(e, x){
  if(!e || !x || dfStr(e.base) === dfStr(x.updatedAt)) return null;
  var theirs = [], mine = [], both = [];
  DF_FIELDS.forEach(function(f){ var k = f[0], my = e.vals[k] != null && (e.orig ? e.vals[k] !== e.orig[k] : e.vals[k] !== dfStr(x[k])), th = e.orig ? e.orig[k] !== dfStr(x[k]) : null;
    if(th) theirs.push(k); if(my) mine.push(k); if(my && th !== false) both.push(k) });
  return { now: dfStr(x.updatedAt), theirs: theirs, mine: mine, both: both, known: !!e.orig };
}
/* 맥 결과가 왔으면 한 번만 알리고 scEdit 에서 뺀다 — 거절이면 쓰던 글을 남긴다(고치던 칸이 없거나 같은 대본이면 그 칸에, 아니면 DF_KEEP) */
var DF_DONE = {}, DF_TOLD = {}, DF_SENT = {};   /* DF_SENT[브랜드|열쇠|at] = 보낼 때 본 원본(칸별) — 거절되면 비교에 쓴다 */
function dfReconcile(){
  if(!SETS_LIVE || !DB || (typeof pastOn === "function" && pastOn())) return;
  var se = (SETS[cur] || {}).scEdit || {}, b = cur;
  Object.keys(se).forEach(function(key){
    var p = se[key]; if(!p || typeof p !== "object") return;
    var res = dfResult(key, p), tag = b + "|" + key + "|" + p.at;
    if(!res || DF_DONE[tag]) return;
    DF_DONE[tag] = 1;
    if(res.ok === false && !DF_TOLD[tag]){
      var vals = {};
      DF_FIELDS.forEach(function(f){ if(typeof p[f[0]] === "string") vals[f[0]] = p[f[0]] });
      /* 기준은 보냈던 base 그대로 — 그사이 원본이 바뀌었으면 다시 저장할 때 비교부터 보인다(몰래 새 원본 기준으로 안 바꿈) */
      var kept = { b: b, key: key, base: dfStr(p.base), orig: DF_SENT[tag] || null, vals: vals, err: "원본에 못 적었어요 — " + (res.why || "이유 모름") + ". 쓰던 글을 남겨 뒀어요. 위 전문을 확인하고 다시 저장하거나 취소하세요." };
      if(!ui.wEd || (ui.wEd.b === b && ui.wEd.key === key)) ui.wEd = kept;
      else dfKeepPut(kept);
    }
    dfPatch(function(d){ var m = Object.assign({}, d.scEdit || {}); if(!m[key] || m[key].at !== p.at) return "이미 정리됨"; delete m[key]; d.scEdit = m }, b).then(function(){ render() }, function(e){ if(!e || e.code !== "refused") delete DF_DONE[tag] });   /* 못 뺐으면 다음 그리기에 다시 (이미 정리됐으면 그대로) */
    if(DF_TOLD[tag]) return; DF_TOLD[tag] = 1;
    toast(res.ok === false ? "「" + dfStr(p.label).slice(0, 24) + "」 직접 고친 것을 원본에 못 적었어요 — 이유를 고치는 칸에 남겼어요" : "「" + dfStr(p.label).slice(0, 24) + "」 직접 고친 것을 볼트 원본에 적었어요");
  });
}
/* ── 화면 ── */
function dfCount(){ return dfList().length }
var DF_ORDER = [["다시 컨펌 필요", "🔁 다시 컨펌 필요"], ["컨펌 대기", "⏳ 컨펌 대기"], ["초안", "✏️ 초안"]];
function dfStatusTag(x){ var s = dfStr(x.status).trim(); return "<span class=\"tag" + (s === "다시 컨펌 필요" ? " wt-weak" : "") + "\">" + esc(s || "상태 없음") + "</span>" }
function dfPendTag(key){
  var p = dfPend(key); if(!p || dfResult(key, p)) return "";
  var age = Math.round((Date.now() - Date.parse(p.at)) / 60000);
  return "<span class=\"tag i\">⏳ 원본에 적는 중" + (age >= 3 ? " · " + age + "분째 — 맥이 켜져 있어야 적혀요" : "") + "</span>";
}
function dfMeta(x){
  return "<p class=\"df-meta\">" + (dfLocked(x) ? dfConfTag(x) : dfStatusTag(x)) + " <span class=\"tag\">" + esc(recNo(x.rec || "") || "번호 없음") + "</span>" + (x.concept ? " <span class=\"tag i\">🧭 " + esc(x.concept) + "</span>" : "") +
    (x.updatedAt ? " <span class=\"df-d\">원본 " + esc(dfDay(x.updatedAt)) + "</span>" : "") + " " + dfPendTag(scKey(x)) + "</p>";
}
function dfFirst(x){ var l = dfStr(x.summary).split("\n").map(function(s){ return s.replace(/^\s*[-*]\s*/, "").replace(/\*\*/g, "").trim() }).filter(Boolean)[0]; return l ? "<p class=\"df-sn\">" + txt(l.slice(0, 140)) + "</p>" : "" }
function dfActs(x, full){
  var k = scKey(x);
  return "<div class=\"acts df-acts\">" + (full ? "" : "<button class=\"btn sm primary\" data-act=\"watchgo\" data-mode=\"d\" data-key=\"" + esc(k) + "\">📄 전문 보기</button>") +
    "<button class=\"btn sm" + (full ? " primary" : "") + "\" data-act=\"dfedit\" data-key=\"" + esc(k) + "\">✏️ 고치기</button>" +
    "<button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"s\" data-key=\"" + esc(k) + "\">🎬 맞는 레퍼런스</button>" +
    (full ? "<button class=\"btn sm\" data-act=\"scgo\" data-to=\"script\" data-key=\"" + esc(k) + "\">📝 대본 칸에서 보기 · 컨펌</button>" : "") +
    "<button class=\"btn sm\" data-act=\"dfdel\" data-key=\"" + esc(k) + "\" aria-label=\"" + esc(dfStr(x.title)) + " 지우기\">🗑 지우기</button></div>";
}
function dfDelBox(x){
  var d = ui.wDel, k = scKey(x); if(!d || d.b !== cur || d.key !== k) return "";
  var ed = ui.wEd && ui.wEd.b === cur && ui.wEd.key === k;
  return "<div class=\"df-del\" role=\"alertdialog\" aria-label=\"지우기 확인\"><p><b>" + esc((B() || {}).name || cur) + "</b> 브랜드의 이 대본을 지울까요?</p><p class=\"df-del-t\">「" + esc(dfStr(x.title)) + "」</p>" +
    "<p class=\"df-d\">원고 파일은 그대로 두고 목록에서만 빼요. 대본 칸 · 아래 「지운 것」에서 언제든 되돌릴 수 있어요." + (ed ? " 고치던 글은 버려져요." : "") + "</p>" +
    "<div class=\"acts\"><button class=\"btn sm df-danger\" data-act=\"dfdelok\" data-key=\"" + esc(k) + "\">🗑 지우기 확인</button><button class=\"btn sm\" data-act=\"dfdelno\">취소</button></div></div>";
}
function dfEditor(x){
  var e = ui.wEd, k = scKey(x); if(!e || e.b !== cur || e.key !== k) return "";
  var noTitle = !x.rec;
  return "<section class=\"card df-ed\" aria-label=\"대본 고치기\"><div class=\"card-h\"><h3>✏️ 직접 고치기</h3><span class=\"n\">고친 칸만 볼트 원본에 적혀요</span></div>" +
    (e.err ? "<p class=\"note df-err\" role=\"alert\">" + esc(e.err) + "</p>" : "") + dfStaleBox(e, x) +
    DF_FIELDS.map(function(f){ var v = e.vals[f[0]] != null ? e.vals[f[0]] : dfStr(x[f[0]]), ch = e.vals[f[0]] != null && e.vals[f[0]] !== dfStr(x[f[0]]);
      var dis = f[0] === "title" && noTitle;
      return "<label class=\"df-f\"><span>" + f[1] + (ch ? " <b class=\"df-ch\">고침</b>" : "") + (dis ? " <em>— 번호 없는 대본은 제목이 열쇠라 여기서 못 바꿔요</em>" : "") + "</span>" +
        (f[2] === 1 ? "<input id=\"df-ed-" + f[0] + "\" data-dfin=\"" + f[0] + "\" value=\"" + esc(v) + "\"" + (dis ? " disabled" : "") + ">" : "<textarea id=\"df-ed-" + f[0] + "\" data-dfin=\"" + f[0] + "\" rows=\"" + f[2] + "\" spellcheck=\"false\">" + esc(v) + "</textarea>") + "</label>" }).join("") +
    "<p class=\"df-d\">저장하면 맥이 이 브랜드(" + esc((B() || {}).name || cur) + ")의 볼트 대본 원본에 적어요 — 보통 30초 안팎. 그사이 원본이 바뀌었거나 컨펌되면 적지 않고 이유를 보여 줘요.</p>" +
    "<div class=\"acts\"><button class=\"btn primary\" data-act=\"dfsave\" data-key=\"" + esc(k) + "\"" + (ui.wSaving ? " disabled" : "") + ">" + (ui.wSaving ? "저장하는 중…" : "💾 저장") + "</button><button class=\"btn\" data-act=\"dfcancel\">취소</button></div></section>";
}
var DF_NAME = {}; DF_FIELDS.forEach(function(f){ DF_NAME[f[0]] = f[1] });
function dfStaleBox(e, x){
  var st = dfStale(e, x); if(!st) return "";
  var nm = function(l){ return l.map(function(k){ return DF_NAME[k] }).join(" · ") };
  var cmp = st.mine.map(function(k){ return "<details class=\"df-cmp\"><summary>" + esc(DF_NAME[k]) + (st.both.indexOf(k) >= 0 ? " — 새 원본도 바뀐 칸" : " — 내가 고친 칸") + "</summary>" +
    (e.orig ? "<p class=\"df-d\">고치기 시작할 때 원본</p><pre class=\"df-pre\">" + esc(e.orig[k]) + "</pre>" : "") +
    "<p class=\"df-d\">지금 새 원본</p><pre class=\"df-pre\">" + esc(dfStr(x[k])) + "</pre><p class=\"df-d\">내 글</p><pre class=\"df-pre\">" + esc(e.vals[k]) + "</pre></details>" }).join("");
  return "<div class=\"df-stale\" role=\"alert\"><p><b>고치는 사이 원본이 바뀌었어요</b> (원본 " + esc(dfDay(e.base) || "?") + " → " + esc(dfDay(st.now) || "?") + "). 그래서 저장을 멈췄어요 — 쓰던 글은 그대로예요.</p>" +
    "<p class=\"df-d\">" + (st.known ? (st.theirs.length ? "새 원본에서 바뀐 칸: " + esc(nm(st.theirs)) : "고치는 칸 밖(상태 등)만 바뀌었어요") : "고치기 시작할 때 원본을 몰라 칸별로 비교하지 못했어요 — 위 전문(새 원본)을 확인하세요") +
    (st.mine.length ? " · 내가 고친 칸: " + esc(nm(st.mine)) : "") + (st.both.length && st.known ? " · <b>둘 다 바뀐 칸: " + esc(nm(st.both)) + "</b> — 내 글로 저장하면 새 원본의 그 칸이 내 글로 바뀌어요" : "") + "</p>" + cmp +
    "<div class=\"acts\"><button class=\"btn sm primary\" data-act=\"dfstalemine\" data-key=\"" + esc(scKey(x)) + "\"" + (st.mine.length && !ui.wSaving ? "" : " disabled") + ">내 글을 새 원본 위에 저장</button>" +
    "<button class=\"btn sm\" data-act=\"dfstalenew\" data-key=\"" + esc(scKey(x)) + "\">새 원본으로 다시 쓰기 (내 글 버림)</button><button class=\"btn sm\" data-act=\"dfcancel\">취소</button></div></div>";
}
function dfFull(x){
  var k = scKey(x), s = dfShown(x), p = dfPend(k), wait = p && !dfResult(k, p);
  var sec = function(name, v, f){ return v ? "<h4>" + name + "</h4><div class=\"df-body\">" + f(v) + "</div>" : "" };
  return "<section class=\"card df-full\" data-sk=\"" + esc(k) + "\"><p class=\"df-back\"><button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"d\" data-key=\"\">← 컨펌 전 대본 목록</button></p>" +
    "<div class=\"card-h\"><h3>" + txt(s.title) + "</h3></div>" + dfMeta(x) +
    (wait ? "<p class=\"note\">고친 글을 맥이 원본에 적는 중이에요 — 아래는 고친 글이에요. <button class=\"btn sm\" data-act=\"dfundo\" data-key=\"" + esc(k) + "\">고치기 취소</button></p>" : "") +
    (!(ui.wEd && ui.wEd.b === cur && ui.wEd.key === k) && dfKeepGet(cur, k) ? "<p class=\"note df-kept\">쓰다 남긴 글이 있어요" + (dfKeepGet(cur, k).err ? " (원본에 못 적은 글)" : "") + " — 「✏️ 고치기」를 누르면 이어서 써요.</p>" : "") +
    dfDelBox(x) + dfActs(x, true) + dfEditor(x) +
    sec("스크립트 요약", s.summary, summaryFmt) + sec("촬영 요약", s.shoot, scriptFmt) + sec("대본 뼈대", s.script, scriptFmt) + sec("아직 정해야 할 것", s.todo, scriptFmt) +
    (!s.summary && !s.shoot && !s.script && !s.todo ? "<p class=\"empty\">이 대본은 아직 글이 비었어요 — 「✏️ 고치기」로 채울 수 있어요.</p>" : "") + "</section>";
}
function dfView(){   /* 📝 대본 — 컨펌 전(읽기 · 고치기 · 지우기) / 컨펌 후(읽기만) 탭. 전문 주소는 그 대본의 실제 상태(dfLocked)에 맞는 탭으로 저절로 (2026-12-24 동욱 「대본에 컨펌전 대본 컨펌후대본으로 탭을 나누는 방향으로」) */
  var all = wtScripts(), list = dfList(), done = all.filter(dfLocked), h = "";
  var key = ui.wDKey;
  if(key){
    var hit = dfFind(key), x = hit[0];
    if(hit.length > 1) return dfTabs(list.length, done.length) + "<p class=\"note\">같은 열쇠의 대본이 " + hit.length + "편이라 어느 것인지 몰라 열지 않았어요 — 대본 칸에서 보세요.</p>";
    if(x && !isGone("script", key)) ui.wDT = dfLocked(x) ? "post" : "pre";   /* 대본 상태에 맞는 탭 — 주소도 watchAfter 가 맞춘다 */
    if(x && isGone("script", key)) h += "<p class=\"note\">이 대본은 지웠어요 — 아래 「지운 것」에서 되돌릴 수 있어요.</p>";
    else if(x && dfLocked(x)) return dfTabs(list.length, done.length) + (ui.wEd && ui.wEd.key === key && ui.wEd.b === cur ? "<p class=\"note\">「" + txt(x.title) + "」은 그사이 컨펌한 대본이라 여기서 고치거나 지울 수 없어요 — 고치던 글은 저장하지 않았어요.</p>" : "") + dfFullRO(x);
    else if(x) return dfTabs(list.length, done.length) + dfFull(x) + dfGone();
    else h += "<p class=\"note\">그 대본을 이 브랜드에서 못 찾았어요 — 지웠거나 열쇠가 바뀌었어요. 목록에서 골라 주세요.</p>";
  }
  h = dfTabs(list.length, done.length) + h;
  if(ui.wDT === "post") return h + dfDoneList(done);
  h += "<section class=\"card df-head\"><p class=\"lead\" style=\"margin:0\"><b>" + esc((B() || {}).name || cur) + "</b> · 컨펌 전 대본 " + list.length + "편" + (done.length ? " · 컨펌한 " + done.length + "편은 「✅ 컨펌 후」 탭에서 (읽기만)" : "") + "<br>" +
    "제목을 누르면 전문이 열려요. 여기서 직접 고치면 볼트 원본에 적히고, 지운 대본은 되돌릴 수 있어요.</p></section>";
  if(!list.length) return h + "<p class=\"empty\">" + (all.length ? "컨펌 전 대본이 없어요 — 모두 컨펌했어요. 「✅ 컨펌 후」 탭에서 보세요." : "아직 대본이 없어요. 「4 대본」의 추천 · 월요일 초안에서 생겨요.") + "</p>" + dfGone();
  var groups = DF_ORDER.map(function(g){ return { n: g[1], l: list.filter(function(x){ return dfStr(x.status).trim() === g[0] }) } });
  var rest = list.filter(function(x){ return !DF_ORDER.some(function(g){ return dfStr(x.status).trim() === g[0] }) });
  if(rest.length) groups.push({ n: "그 밖의 상태", l: rest });
  groups.forEach(function(g){ if(!g.l.length) return;
    h += "<h4 class=\"wt-g\">" + esc(g.n) + " <span class=\"num muted\">" + g.l.length + "</span></h4>";
    g.l.forEach(function(x){ var k = scKey(x), s = dfShown(x);
      h += "<section class=\"card df-it\" data-sk=\"" + esc(k) + "\"><button class=\"df-t\" data-act=\"watchgo\" data-mode=\"d\" data-key=\"" + esc(k) + "\">" + txt(s.title || "(제목 없음)") + "</button>" + dfMeta(x) + dfFirst(s) + dfDelBox(x) + dfActs(x, false) + "</section>" });
  });
  return h + dfGone();
}
function dfTabs(nPre, nPost){ var post = ui.wDT === "post";
  return "<div class=\"seg wt-seg df-tabs\" role=\"tablist\" aria-label=\"대본 컨펌\"><button role=\"tab\" class=\"" + (post ? "" : "on") + "\" aria-selected=\"" + !post + "\" data-act=\"watchmode\" data-v=\"d\" data-dt=\"pre\">⏳ 컨펌 전 · " + nPre + "</button>" +
    "<button role=\"tab\" class=\"" + (post ? "on" : "") + "\" aria-selected=\"" + post + "\" data-act=\"watchmode\" data-v=\"d\" data-dt=\"post\">✅ 컨펌 후 · " + nPost + "</button></div>" }
function dfConfTag(x){ var c = dfConf()[scKey(x)]; return c ? "<span class=\"tag ok\">✅ 컨펌 " + esc(dfDay(c.at)) + "</span>" : dfLocked(x) ? "<span class=\"tag ok\">✅ 확정</span>" : "" }
function dfDoneList(done){   /* ✅ 컨펌 후 — 읽기만. 고치기 · 지우기 단추 없음(컨펌 취소는 대본 칸에서) */
  var h = "<section class=\"card df-head\"><p class=\"lead\" style=\"margin:0\"><b>" + esc((B() || {}).name || cur) + "</b> · 컨펌한 대본 " + done.length + "편<br>컨펌한 대본은 읽기만 해요. 고치려면 「📝 대본 칸에서 보기」에서 컨펌을 먼저 취소하세요.</p></section>";
  if(!done.length) return h + "<p class=\"empty\">아직 컨펌한 대본이 없어요 — 「⏳ 컨펌 전」의 대본을 대본 칸에서 ✅ 컨펌하면 여기로 와요.</p>";
  done.forEach(function(x){ var k = scKey(x);
    h += "<section class=\"card df-it\" data-sk=\"" + esc(k) + "\"><button class=\"df-t\" data-act=\"watchgo\" data-mode=\"ok\" data-key=\"" + esc(k) + "\">" + txt(x.title || "(제목 없음)") + "</button>" + dfMeta(x) + dfFirst(x) +
      "<div class=\"acts df-acts\"><button class=\"btn sm primary\" data-act=\"watchgo\" data-mode=\"ok\" data-key=\"" + esc(k) + "\">📄 전문 보기</button><button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"s\" data-key=\"" + esc(k) + "\">🎬 맞는 레퍼런스</button>" +
      "<button class=\"btn sm\" data-act=\"scgo\" data-to=\"script\" data-key=\"" + esc(k) + "\">📝 대본 칸에서 보기</button></div></section>" });
  return h;
}
function dfFullRO(x){   /* 컨펌 후 전문 — 읽기만 */
  var k = scKey(x), sec = function(name, v, f){ return v ? "<h4>" + name + "</h4><div class=\"df-body\">" + f(v) + "</div>" : "" };
  return "<section class=\"card df-full df-ro\" data-sk=\"" + esc(k) + "\"><p class=\"df-back\"><button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"ok\" data-key=\"\">← 컨펌 후 대본 목록</button></p>" +
    "<div class=\"card-h\"><h3>" + txt(x.title) + "</h3></div>" + dfMeta(x) +
    "<p class=\"note\">컨펌한 대본이라 읽기만 해요 — 고치거나 지우려면 대본 칸에서 컨펌을 먼저 취소하세요.</p>" +
    "<div class=\"acts df-acts\"><button class=\"btn sm primary\" data-act=\"scgo\" data-to=\"script\" data-key=\"" + esc(k) + "\">📝 대본 칸에서 보기 · 컨펌 취소</button><button class=\"btn sm\" data-act=\"watchgo\" data-mode=\"s\" data-key=\"" + esc(k) + "\">🎬 맞는 레퍼런스</button></div>" +
    sec("스크립트 요약", x.summary, summaryFmt) + sec("촬영 요약", x.shoot, scriptFmt) + sec("대본 뼈대", x.script, scriptFmt) + sec("아직 정해야 할 것", x.todo, scriptFmt) +
    (!x.summary && !x.shoot && !x.script && !x.todo ? "<p class=\"empty\">이 대본은 글이 비었어요.</p>" : "") + "</section>";
}
function dfGone(){ var g = goneListHtml("script", dfAll(), scKey, function(x){ return x.title }, "dfungone"); return g ? "<section class=\"card\">" + g + "</section>" : "" }
/* 지우기 · 되돌리기 — 서버 최신 ct.set/<b> 의 gone 한 칸만. on 이면 지움(그사이 컨펌이면 안 지움), 아니면 되돌림(at 이 있으면 그때 지운 것일 때만) */
var DF_GBUSY = {};
function dfGoneSafe(b, key, on, label, at, okConf){   /* okConf — 대본 칸 「컨펌 후」 탭에서 컨펌한 편을 알고 지울 때 */
  var gk = "script:" + key, tag = b + "|" + gk, stamp = new Date().toISOString();
  if(DF_GBUSY[tag]) return Promise.resolve(false);
  DF_GBUSY[tag] = 1;
  return dfPatch(function(d){
    var g = Object.assign({}, d.gone || {});
    if(on){
      if(!okConf && (d.confirm || {})[key]) return "그사이 다른 곳에서 컨펌된 대본이라 지우지 않았어요 (바뀐 것 없음)";
      if(g[gk]) return "이미 지운 대본이에요 (바뀐 것 없음)";
      g[gk] = stamp;
    } else {
      if(!g[gk]) return "이미 되돌린 대본이에요 (바뀐 것 없음)";
      if(at && g[gk] !== at) return "다른 곳에서 다시 지워서 되돌리지 않았어요 — 「지운 것」에서 되돌려 주세요 (바뀐 것 없음)";
      delete g[gk];
    }
    d.gone = g;
  }, b).then(function(){
    delete DF_GBUSY[tag];
    if(on){ ui.undo = { b: b, key: gk, label: label || "", at: stamp, safe: true }; clearTimeout(ui.undoT); ui.undoT = setTimeout(function(){ if(ui.undo && ui.undo.key === gk && ui.undo.b === b){ ui.undo = null; renderSoft() } }, 10000) }
    else { if(ui.undo && ui.undo.key === gk && ui.undo.b === b) ui.undo = null; toast("되돌렸어요" + (label ? " — 「" + dfStr(label).slice(0, 24) + "」" : "")) }
    SC_DO_AT = Date.now(); renderSoft(); if(on && typeof scDoAlign === "function") scDoAlign(); return true;
  }, function(err){ delete DF_GBUSY[tag]; render(); toast(dfErr(err, on ? "지우지 못했어요" : "되돌리지 못했어요")); return false });
}
/* ── 누르기 ── */
function dfAct(name, el){
  if(name.indexOf("df") !== 0) return false;
  var k = el && el.dataset ? el.dataset.key || "" : "";
  var pick = function(){ var hit = dfFind(k); if(hit.length !== 1){ toast(hit.length ? "같은 열쇠의 대본이 여럿이라 하지 않았어요" : "그 대본을 이 브랜드에서 못 찾았어요 (바뀐 것 없음)"); return null }
    if(dfLocked(hit[0])){ toast("컨펌한 대본은 여기서 고치거나 지울 수 없어요 — 대본 칸에서 컨펌을 먼저 취소하세요"); return null } return hit[0] };
  if(name === "dfedit"){ var x = pick(); if(!x) return true;
    var p = dfPend(k); if(p && !dfResult(k, p)){ toast("앞서 고친 것을 맥이 원본에 적는 중이에요 — 끝난 뒤 다시 고칠 수 있어요"); return true }
    ui.wDel = null;
    if(!(ui.wEd && ui.wEd.b === cur && ui.wEd.key === k)){
      if(ui.wEd) dfKeepPut(ui.wEd);   /* 다른 대본(다른 브랜드 포함)을 고치던 글은 버리지 않고 남긴다 */
      var kp = dfKeepGet(cur, k);
      ui.wEd = kp ? { b: cur, key: k, base: kp.base, orig: kp.orig, vals: Object.assign({}, kp.vals), err: kp.err || "" } : { b: cur, key: k, base: dfStr(x.updatedAt), orig: dfSnap(x), vals: {} };
      dfKeepDrop(cur, k);
    }
    if(ui.wDKey !== k || ui.wMode !== "d") watchGo({ wMode: "d", wDKey: k, wPlay: null }); else render();
    setTimeout(function(){ var f = document.getElementById("df-ed-summary") || document.getElementById("df-ed-title"); if(f){ f.scrollIntoView({ block: "center" }); f.focus({ preventScroll: true }) } }, 0);
    return true }
  if(name === "dfcancel"){ if(ui.wEd) dfKeepDrop(ui.wEd.b, ui.wEd.key); ui.wEd = null; render(); return true }
  if(name === "dfstalenew"){ var en = ui.wEd, xn = en && en.b === cur && en.key === k ? dfFind(k)[0] : null; if(!xn) return true;
    ui.wEd = { b: cur, key: k, base: dfStr(xn.updatedAt), orig: dfSnap(xn), vals: {} }; dfKeepDrop(cur, k); render(); toast("새 원본으로 다시 열었어요 — 내 글은 버렸어요"); return true }
  if(name === "dfstalemine"){ var em = ui.wEd, xm = em && em.b === cur && em.key === k ? dfFind(k)[0] : null; if(!xm) return true;
    em.base = dfStr(xm.updatedAt); em.orig = dfSnap(xm); em.err = "";   /* 사용자가 비교를 보고 고른 것 — 지금 보이는 새 원본 위에 내 글 */
    return dfAct("dfsave", el) }
  if(name === "dfsave"){
    var e = ui.wEd; if(!e || e.key !== k) return true;
    if(e.b !== cur){ toast("다른 브랜드 대본을 고치던 글이라 저장하지 않았어요"); ui.wEd = null; render(); return true }
    var x2 = pick(); if(!x2) return true;
    var p2 = dfPend(k); if(p2 && !dfResult(k, p2)){ toast("앞서 고친 것을 맥이 원본에 적는 중이에요 — 끝난 뒤 다시 저장하세요"); return true }
    var vals = {}, n = 0;
    DF_FIELDS.forEach(function(f){ var v = e.vals[f[0]]; if(v == null || v === dfStr(x2[f[0]])) return; if(f[0] === "title" && !x2.rec) return; vals[f[0]] = v; n += v.length });
    if(vals.title != null && !vals.title.trim()){ e.err = "제목은 비울 수 없어요."; render(); return true }
    if(!Object.keys(vals).length){ toast("바뀐 곳이 없어요 — 저장하지 않았어요"); ui.wEd = null; render(); return true }
    if(n > DF_MAX){ e.err = "고친 글이 너무 길어요(" + n + "자) — " + DF_MAX + "자 안으로 나눠 고쳐 주세요."; render(); return true }
    if(dfStr(e.base) !== dfStr(x2.updatedAt)){   /* 고치는 사이 원본이 바뀜 — 기준을 몰래 바꾸지 않는다. 저장을 멈추고 비교를 보인다(쓰던 글 그대로) */
      e.err = ""; render(); toast("고치는 사이 원본이 바뀌어 저장하지 않았어요 — 비교를 보고 골라 주세요");
      setTimeout(function(){ var bx = document.querySelector("#view .df-stale"); if(bx) bx.scrollIntoView({ block: "center" }) }, 0); return true }
    var entry = Object.assign({ at: new Date().toISOString(), base: dfStr(e.base), label: dfStr(vals.title || x2.title).slice(0, 80) }, vals), b0 = cur;
    ui.wSaving = true; render(); DF_SENT[b0 + "|" + k + "|" + entry.at] = e.orig || null;
    dfPatch(function(d){
      if((d.confirm || {})[k]) return "그사이 컨펌된 대본이에요 — 고치려면 대본 칸에서 컨펌을 먼저 취소하세요 (바뀐 것 없음)";
      var m = Object.assign({}, d.scEdit || {}); if(m[k] && !dfResult(k, m[k])) return "앞서 고친 것을 맥이 원본에 적는 중이에요 — 끝난 뒤 다시 저장하세요";
      m[k] = entry; d.scEdit = m;
    }, b0).then(function(){ ui.wSaving = false; if(ui.wEd && ui.wEd.b === b0 && ui.wEd.key === k) ui.wEd = null; dfKeepDrop(b0, k); render(); toast("저장했어요 — 맥이 볼트 원본에 적는 중이에요") },
      function(err){ ui.wSaving = false; if(ui.wEd && ui.wEd.b === b0 && ui.wEd.key === k) ui.wEd.err = dfErr(err, "저장하지 못했어요"); render() });
    return true }
  if(name === "dfundo"){
    dfPatch(function(d){ var m = Object.assign({}, d.scEdit || {}); if(!m[k]) return "취소할 고치기가 없어요"; delete m[k]; d.scEdit = m }, cur)
      .then(function(){ render(); toast("고치기를 취소했어요 — 맥이 아직 안 적었으면 원본은 그대로예요") }, function(err){ toast((err && err.message) || "취소하지 못했어요") });
    return true }
  if(name === "dfdel"){ var x3 = pick(); if(!x3) return true; ui.wDel = { b: cur, key: k }; render();
    setTimeout(function(){ var b = document.querySelector('#view [data-act="dfdelok"]'); if(b){ b.scrollIntoView({ block: "center" }); b.focus({ preventScroll: true }) } }, 0); return true }
  if(name === "dfdelno"){ ui.wDel = null; render(); return true }
  if(name === "dfdelok"){
    var d0 = ui.wDel; ui.wDel = null;
    if(!d0 || d0.b !== cur || d0.key !== k){ toast("지울 대본이 바뀌어서 지우지 않았어요"); render(); return true }
    var x4 = pick(); if(!x4){ render(); return true }
    var b4 = cur;
    render();
    dfGoneSafe(b4, k, true, x4.title).then(function(done){   /* 대본 칸 🗑 와 같은 gone 칸 — 서버 최신 설정에 그 한 칸만. 지운 뒤에만 고치던 글 · 열린 전문을 닫는다 */
      if(!done || cur !== b4) return;
      if(ui.wEd && ui.wEd.b === b4 && ui.wEd.key === k){ ui.wEd = null; dfKeepDrop(b4, k) }
      if(ui.wDKey === k && tab === "watch" && ui.wMode === "d"){ ui.wDKey = ""; try{ history.replaceState(history.state, "", location.pathname + location.search + "#watch/d") }catch(e){} render() }
    });
    return true }
  if(name === "dfungone"){   /* 「지운 것」 되돌리기 — data-key 는 "script:<열쇠>" */
    var gk = k.indexOf("script:") === 0 ? k.slice(7) : ""; if(!gk) return true;
    var xg = dfFind(gk)[0]; dfGoneSafe(cur, gk, false, xg && xg.title); return true }
  return false;
}
document.addEventListener("input", function(e){
  var f = e.target && e.target.dataset && e.target.dataset.dfin; if(f == null || !ui.wEd || ui.wEd.b !== cur) return;
  ui.wEd.vals = Object.assign({}, ui.wEd.vals); ui.wEd.vals[f] = e.target.value; if(ui.wEd.err) ui.wEd.err = "";
});
