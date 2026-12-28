/* ── 🔢 카운팅 (#go · 아래 탭 가운데) — 목록을 고르고 바로 센다 (2026-12-24 동욱: 오늘 안의 세트 완료 · 습관 카운팅으로는 찾을 수 없어 하단 가운데 독립 탭).
   pose.html 본 스크립트 안에 끼운다(@include 자리) — rowOf · woIn · homeDay · CAM.toBrainy 같은 기존 길을 그대로 쓴다.
   · 첫 화면(2026-12-27 13:13 동욱 「글 안써져 … 중량만 처음에 지정 … 횟수는 나중에 카운팅 … 즐겨찾기를 부위별 분류에서 바로 … 루틴 즐겨찾기 · 이름」 — Brainy 홈 바로 세기와 같은 모양):
     ① 담기 탭 — 📥 내 루틴(줄마다 ☆/★ · 누르면 담기 · 홈 오늘 계획 · 오늘 한 운동) · 🏋 부위별 운동(찾기 · ★ 내 자세/전체 · 부위 칩 · 줄마다 ☆/★ · ＋ 담기 · 보이는 것 모두 담기) · ✍ 직접.
     ② 오늘 세기 목록 — 줄마다 중량(먼저 · 비우면 맨몸) · 세트 수, ▶ 시작, 💾 루틴 이름으로 새로 저장(같은 이름 거절 · 원본 보존) · 불러온 루틴 고친 대로 덮어쓰기(두 번 · 되돌리기).
     찾기 · 이름 · 중량 칸은 쓰는 동안 다시 그리지 않는다(결과 칸 · 합계만) — 한글 조합이 안 끊긴다.
     불러온 원본은 고치지 않는다 — 목록은 이 기기 세션(localStorage ps.go)의 사본. 「내 루틴으로 저장」만 marks/woplans 에 쓴다(서버에서 바로 읽고 그 줄만, 앱 규칙 19 · 26).
   · 목록만 담으면 기록 0 — 기록은 「세트 완료」 한 번에 한 세트(CAM.toBrainy → notes.workout · items.workout · 연결된 습관 루틴 카운트 한 번).
     세트마다 번호표(sid)를 날짜 문서 psGo 에 같이 남겨, 저장 중 꺼지거나 다시 눌러도 두 번 들어가지 않는다. 다시 열면 번호표가 이미 있는지 읽기만 해서 맞춘다(goSettle).
   · 세기: 큰 숫자를 누르면 +1, −1 단추. 목표 횟수는 없다 — 루틴 · 지난 기록을 불러와도 세트마다 0부터 세고, 「세트 완료」 때 센 수가 기록된다.
     카메라(#go/cam, pose-cam.js)는 지금 세트에 붙어 손으로 센 횟수에 이어 센다.
   · 세트 완료 → 쉬는 시간(되돌릴 수 있게 「방금 세트 취소」) → 다음 세트 / 다음 운동. 다른 탭 · 앱을 다시 열어도 횟수 · 쉬는 시간이 이어진다.
   · 무게 · 횟수 빠른 고르기 (2026-12-24 동욱 「운동중량 횟수는 브레이닝 앱에 기록한거처럼 편하게 적용하게 가져와」) — Brainy 홈 「운동」 칸과 같은 칩 · 단추(WOLOG.KG · repsFor · lastSet):
     맨몸 · 무게 칩 · ±1kg(소수 그대로 2.5 → 3.5) · 자주 쓴 횟수 칩 · ±1 ±5 · 숫자 직접, 「↻ 같은 무게」 = 오늘 그 줄 마지막 세트(없으면 지난 기록)의 무게만 불러온다(횟수는 0부터 — 2026-12-27 13:13).
     고르기는 지금 세는 숫자 · 무게만 바꾼다 — 기록은 여전히 「세트 완료」 한 번에만.
     지난 기록 = 이름이 정확히 같은 줄만(「운동 · 자세」 줄은 그 자세만) — 지난 28일 날짜 문서의 운동 세트만 추려 이 기기 ps.wohist 에 두고, 지난 날은 한 번 · 최근 이틀은 하루 한 번만 다시 읽는다. ── */
const GO_KEY = WOGO.KEY, GO_REST = WOGO.REST;   /* 세션 계산 · 세트 넣기 · 빼기는 src/wo-go.js(WOGO) — Brainy 홈 「바로 세기」가 같은 세션(ps.go)을 같이 쓴다 (2026-12-27) */
let G = goLoad(), GO_KEEP = null, GO_LISTS = null, GO_LERR = false, GO_BUSY = false;
/* 첫 화면 상태 — 담기 탭(r 내 루틴 · p 부위별 · d 직접) · 찾기 글 · 부위 · ★/전체 · 루틴 이름 쓰던 글 · 새 루틴 ★ · 두 번 누름(덮어쓰기) */
let GO_TAB = lsGet("ps.gotab", ""), GO_Q = "", GO_PART = "", GO_SUB = "", GO_FO = null, GO_NAMEV = "", GO_SFAV = true, GO_ASK = "", GO_SEEN = "";
const GO_HKEY = "ps.wohist", GO_HDAYS = 28;
let GO_H = goHLoad(), GO_HBUSY = false;
function goLoad(){ return WOGO.norm(lsGet(GO_KEY, null), dayKey()); }
function goSave(){ lsPut(GO_KEY, G); goBadge(); }
const goClampKg = WOGO.clampKg;
const goItemOf = id => WOGO.itemOf(G, id);
/* 줄 하나 — key = 홈 기록 이름(자세를 고르면 「운동 · 자세」), ex · form = 이 앱 운동 · 자세(있으면 카메라) */
function goMake(key, o){
  key = woN(key); const R = o.ex ? { e: exOf(o.ex), form: o.form || "" } : rowOf(key);
  return WOGO.item(uid(), key, { ex: R.e ? R.e.name : "", form: R.e ? R.form || "" : "", sets: o.sets, kg: o.kg });   /* 목표 횟수 없음 — 세기는 늘 0부터 */
}
function goPose(it){ if (it.ex && exOf(it.ex)) return { e: exOf(it.ex), form: it.form || "" }; const R = rowOf(it.key); return { e: R.e, form: R.form || "" }; }
const goDoneOf = id => WOGO.doneOf(G, id);
const goHabit = it => { const P = goPose(it); return RTN.matchPose(RT_LIST, P.e ? P.e.name : it.key)[0] || null; };   // 오늘 「세트 체크」와 같은 짝 — 운동으로 맞춘다
const goTime = s => { const a = Math.abs(s); return (s < 0 ? "+" : "") + Math.floor(a / 60) + ":" + String(a % 60).padStart(2, "0"); };

/* ── 지난 무게 · 횟수 (홈 「같은 세트 반복」 · 최근 횟수 묶음과 같은 기준) ── */
function goHLoad(){ const h = lsGet(GO_HKEY, null); return h && h.v === 1 && h.days && typeof h.days === "object" ? h : { v: 1, days: {} }; }
const goDayAgo = n => { const t = new Date(); t.setDate(t.getDate() - n); return dayKey(t); };
const goHSum = b => WOLOG.entries(((b && b.notes) || {}).workout).filter(e => e.raw == null && !WOLOG.runOf(e) && +e.rep > 0).map(e => [woN(e.ex), +e.kg || 0, +e.rep]);
/* 지난 28일 운동 세트만 읽어 둔다 — 날짜 문서 통째는 이 기기에 남기지 않고 [이름, kg, 횟수] 만. 읽기만 한다(쓰지 않음) */
async function goLoadHist(){
  if (!db || GO_HBUSY) return;
  const today = dayKey(), old = goDayAgo(GO_HDAYS), want = [];
  Object.keys(GO_H.days).forEach(d => { if (d < old || d >= today) delete GO_H.days[d]; });
  for (let n = 1; n <= GO_HDAYS; n++) { const d = goDayAgo(n), c = GO_H.days[d]; if (!c || (n <= 2 && c.t !== today)) want.push(d); }
  if (!want.length) return;
  GO_HBUSY = true; let got = 0;
  await Promise.all(want.map(d => freshDoc("checks/" + d).then(b => { GO_H.days[d] = { t: today, s: goHSum(b) }; got++; }, () => {})));
  GO_HBUSY = false; lsPut(GO_HKEY, GO_H);
  if (got && route().v === "go") safeRender();
}
/* 그 줄(key)의 가장 최근 세트 — 오늘 홈 기록(이 세션에서 완료한 세트 포함) → 지난 날 */
function goRecent(key){
  const td = dayKey(), days = [{ d: td, es: woEntriesNow() }];
  Object.keys(GO_H.days).filter(d => d < td).sort().reverse().forEach(d => days.push({ d, es: (GO_H.days[d].s || []).map(x => ({ ex: x[0], kg: x[1], rep: x[2] })) }));
  return WOLOG.lastSet(days, key);
}
/* 새로 담는 줄의 무게 — 그 줄 최근 세트 → 이 기기 마지막 무게(ps.kg) · 홈 무게(marks/workout.kg) 의 같은 이름. 다른 자세 줄 무게는 안 가져온다 */
function goKgOf(key){ const rc = goRecent(key); if (rc) return rc.kg; const lk = lsGet("ps.kg", {}), hk = (WO_MARK && WO_MARK.kg) || {}; return goClampKg(+lk[key] || +hk[key] || 0); }
const goHi = key => { const d = WO_MARK && WO_MARK.daily; return Array.isArray(d) && d.map(woN).includes(key); };   // 홈 「매일」 줄 = 고반복 묶음
function goRepChips(it, rc){ return WOLOG.repsFor(rc ? rc.rep : undefined, goHi(it.key)); }   // 지금 세는 숫자를 빨리 맞추는 칩 — 목표 아님
function goKgChips(it, rc){ const a = WOLOG.kgsFor(it.kg); if (rc && rc.kg > 0 && !a.includes(rc.kg)) { a.push(rc.kg); a.sort((x, y) => x - y); } return a; }   // 지금 무게 · 지난 무게(소수 그대로)도 칩으로
const goMd = d => d === dayKey() ? "오늘" : (+d.slice(5, 7)) + "/" + (+d.slice(8, 10));
const goSetTxt = (kg, rep) => (kg ? WOLOG.kgStr(kg) + "kg × " : "맨몸 × ") + rep + "회";

/* ── 목록 원본 ── */
async function goLoadLists(){
  if (!db) return;
  const run = GO_WQ.then(async () => { const d = await freshDoc("marks/woplans"); GO_LISTS = WOPLAN.list(d, woN); GO_KEEP = WOPLAN.keep(d); GO_LERR = false; }).catch(() => { GO_LERR = true; });   // 쓰기와 한 줄 — 늦게 온 읽기가 방금 저장한 목록을 되돌리지 않게
  GO_WQ = run; await run; goAskOff();
  if (["go", "today"].includes(route().v)) safeRender();
}
/* 한 번 더 눌러 지우기 · 덮어쓰기 — 처음 누른 뒤 그 줄이 바뀌었으면 물음을 거둔다(새 줄을 보고 처음부터 다시) */
function goAskOff(){
  if (MR.ask && goRow(GO_LISTS, MR.ask) !== MR.seen) MR.ask = "";
  if (GO_ASK === "over" && goRow(GO_LISTS, G.src) !== GO_SEEN) GO_ASK = "";
}
/* 불러올 곳 — 목표 횟수는 가져오지 않는다(2026-12-27 13:13 동욱 「중량만 처음에 지정 … 횟수는 나중에 카운팅」): 중량 · 세트만, 세기는 늘 0부터 */
function goSources(){
  const S = [], p = woPlanNow(), es = woEntriesNow().filter(e => e.raw == null), seen = {};
  if (p) S.push({ k: "plan", lab: "📋 홈 오늘 계획", n: p.items.length, name: p.name || "오늘 계획",
    items: () => p.items.map(x => goMake(x.ex, { sets: x.sets, kg: x.kg != null ? x.kg : goKgOf(woN(x.ex)) })) });
  const done = []; es.forEach(e => { if (!seen[e.ex]) { seen[e.ex] = []; done.push(e.ex); } seen[e.ex].push(e); });
  if (done.length) S.push({ k: "today", lab: "☀︎ 오늘 한 운동", n: done.length, name: "오늘 한 운동",
    items: () => done.map(k => { const L = seen[k], z = L[L.length - 1], lr = WOLOG.runOf(z) ? z.run[z.run.length - 1] : z; return goMake(k, { sets: L.length, kg: +lr.kg || 0 }); }) });
  WOPLAN.favFirst(GO_LISTS || []).forEach(r => S.push({ k: "r:" + r.id, lab: (r.fav ? "★ " : "🗂 ") + r.name, n: r.items.length, name: r.name, src: r.id, r,
    items: () => r.items.map(x => goMake(x.ex, { sets: x.sets, kg: x.kg != null ? x.kg : goKgOf(woN(x.ex)) })) }));
  return S;
}
function goUse(k){
  const s = goSources().find(x => x.k === k); if (!s) return;
  if (G.run && !confirm("세는 중인 세션을 끝내고 이 목록으로 바꿀까요? 이미 완료한 세트 기록은 그대로 남아요.")) return;
  const back = JSON.stringify(G), it = s.items().slice(0, WOPLAN.MAX_ITEMS);
  G.items = it; G.name = s.name; G.src = s.src || ""; G.run = null; G.view = ""; GO_ASK = ""; goSave(); render();
  toast(`「${s.name}」 ${it.length}개를 목록에 담았어요 — 원본은 그대로예요`, () => { G = JSON.parse(back); goSave(); render(); });
}
function goAdd(L){
  let n = 0, dup = 0;
  L.forEach(x => { if (G.items.length >= WOPLAN.MAX_ITEMS) return; if (G.items.some(y => y.key === x.key)) { dup++; return; } G.items.push(x); n++; });
  goSave(); render();
  toast(n ? `${n}개 담았어요${dup ? ` · 이미 있는 ${dup}개는 뺐어요` : ""} — 중량만 정하고 횟수는 세면서 0부터` : dup ? "이미 목록에 있어요." : `목록은 ${WOPLAN.MAX_ITEMS}개까지예요.`);
  return n;
}
/* marks/woplans 쓰기 — 늘 서버에서 바로 읽은 목록에, 그 판이 그대로일 때만(casDoc · 앱 규칙 19 · 26). fn(L) 이 새 목록(없으면 안 씀)을 돌려준다 — 다른 기기가 먼저 바꿨으면 새 목록으로 다시 불린다.
   한 줄로 세운다(GO_WQ) — 빨리 두 번 눌러도 앞 저장이 끝난 목록에 얹힌다. 늦은 누름이 화면을 바꾸지 않게 읽기 전부터 잠근다 */
let GO_WQ = Promise.resolve(), GO_WN = 0;
/* 다음 이름을 쓰는 중이라 다시 그리기를 미뤘으면 단추 잠금만 푼다 — 루틴 목록 · 오늘 루틴 저장 중 늦게 끝난 쪽이 푼다 */
function goFree(){ if (!GO_BUSY && !WO_BUSY && typing()) document.querySelectorAll('.go-save button[data-go], #mr-ren button, #mr-save button').forEach(b => { b.disabled = false; }); }
function goListsEdit(fn){
  if (!db) { toast("로그인해야 Brainy 홈 내 루틴에 저장돼요."); return Promise.resolve(null); }
  GO_WN++; GO_BUSY = true; safeRender();
  const run = GO_WQ.then(async () => { let nx = null;
    try { const r = await casDoc("marks/woplans", d => { const L = WOPLAN.list(d, woN); GO_KEEP = WOPLAN.keep(d); GO_LISTS = L; GO_LERR = false; nx = fn(L); return nx ? WOPLAN.toDoc(nx, "", GO_KEEP) : null; }); if (!r.ok) return null; nx = GO_LISTS = WOPLAN.list(r.doc, woN); return { list: nx }; }   // 저장한 문서를 다시 읽은 모양으로 — 다음에 「그사이 바뀌었나」를 견줄 때 같은 모양이어야 한다
   
    catch (e) { toast("내 루틴을 저장하지 못했어요. 연결을 확인해 주세요 — 원래 그대로예요."); return null; }
  }).finally(() => { if (!--GO_WN) GO_BUSY = false; safeRender(); goFree(); });
  GO_WQ = run; return run;
}
/* 되돌리기 — 내가 바꾼 그 줄이 그대로일 때만(그사이 다른 기기가 고쳤으면 그쪽을 남긴다). fn 은 goListsEdit 와 같고, 못 되돌리면 null */
async function goListUndo(fn, after){
  let no = false; const z = await goListsEdit(L => { const n = fn(L); no = !n; return n; });
  if (z) { if (after) after(); if (!z.list.some(r => r.id === G.src)) G.src = ""; goSave(); safeRender(); toast("되돌렸어요"); }
  else if (no) toast("그사이 다른 곳에서 바뀌어서 되돌리지 않았어요 — 지금 루틴은 그대로예요.");
}
const GO_MOVED = "그사이 다른 기기에서 이 루틴이 바뀌어서 저장하지 않았어요 — 새로 읽었으니 보고 다시 눌러 주세요.";
const goRow = (L, id) => JSON.stringify((L || []).find(x => x.id === id) || null);
const goTakeBack = (mine, id) => L => goRow(L, id) !== "null" && goRow(L, id) === goRow(WOPLAN.list(WOPLAN.toDoc(mine, "", null), woN), id) ? L.filter(x => x.id !== id) : null;   // 새로 저장한 것 취소
const goPutBack = (row, at) => L => { if (!row || L.length >= WOPLAN.MAX_LIST || L.some(x => x.id === row.id) || WOPLAN.nameTaken(L, row.name, "")) return null; const a = L.slice(); a.splice(Math.min(at, a.length), 0, row); return a; };   // 지운 것 제자리에
/* 💾 새 루틴으로 저장 — 늘 새 줄(같은 이름이면 거절 → 원본 보존). 불러온 루틴을 고쳐 바꾸려면 「덮어쓰기」 (2026-12-27 13:13 「루틴에 이름을 붙일 수도」) */
async function goSaveList(){
  const inp = document.getElementById("go-name"), name = WOPLAN.clean(inp ? inp.value : GO_NAMEV), its = WOPLAN.ofSession(G.items);
  if (!its.length) { toast("담은 운동이 없어요."); return; }
  if (!name) { toast("루틴 이름을 써 주세요."); if (inp) inp.focus(); return; }
  let id = "", err = "";
  const sf = GO_SFAV, r = await goListsEdit(L => { err = ""; const s = WOPLAN.saveNew(L, name, its, sf); if (s.err) { err = s.err; return null; } id = s.id; return s.list; });
  if (!r) {
    if (err) { toast(err === "taken" ? `「${name}」 이름의 루틴이 이미 있어요 — 다른 이름으로 저장해요${goSrc() && WOPLAN.nameTaken([goSrc()], name, "") ? " (고친 대로 바꾸려면 「덮어쓰기」)" : ""}` : err === "full" ? `내 루틴은 ${WOPLAN.MAX_LIST}개까지예요 — 안 쓰는 루틴을 지워 주세요.` : "담은 운동이 없어요."); const i = document.getElementById("go-name"); if (i) i.focus(); }
    return;
  }
  const nm = document.getElementById("go-name"); if (WOPLAN.clean(nm ? nm.value : GO_NAMEV) === name) { GO_NAMEV = ""; if (nm) { nm.value = ""; if (document.activeElement === nm) nm.blur(); } }   // 저장하는 사이 쓰기 시작한 다음 이름은 그대로 둔다
  G.name = name; G.src = id; goSave(); safeRender();
  toast(`${sf ? "★ " : ""}「${name}」 내 루틴으로 저장했어요 — Brainy 홈 바로 세기에도 떠요`, () => goListUndo(goTakeBack(r.list, id)));
}
/* ✎ 불러온 루틴을 지금 목록으로 바꾸기 — 두 번 눌러 · 이름 · ★ · id 그대로 · 되돌리기 */
async function goOver(){
  const cur = goSrc(); if (!cur || !goOverOk()) return;
  if (GO_ASK !== "over") { GO_ASK = "over"; GO_SEEN = goRow(GO_LISTS, cur.id); render(); toast(`한 번 더 누르면 「${cur.name}」 루틴을 지금 목록(${G.items.length}개)으로 바꿔요 — 되돌릴 수 있어요`); return; }
  GO_ASK = "";
  let old = null, moved = false; const seen = GO_SEEN, its = WOPLAN.ofSession(G.items), itOf = L => JSON.stringify(((L || []).find(x => x.id === cur.id) || {}).items || null);
  const r = await goListsEdit(L => { old = L.find(x => x.id === cur.id) || null; moved = !!old && goRow(L, cur.id) !== seen; return moved ? null : WOPLAN.overwrite(L, cur.id, its); });
  if (!r) { safeRender(); if (moved) toast(GO_MOVED); return; }
  const mine = itOf(WOPLAN.list(WOPLAN.toDoc(r.list, "", null), woN));
  safeRender(); toast(`「${cur.name}」 루틴을 고친 대로 바꿨어요 — Brainy 홈에도 같아요`, () => goListUndo(L => old && itOf(L) === mine ? L.map(x => x.id === cur.id ? Object.assign({}, x, { items: old.items }) : x) : null));
}
/* ☆/★ 루틴 — 그 줄 fav 만(운동 · 이름 · 차례 그대로) */
async function goRFav(id){
  const was = (GO_LISTS || []).find(x => x.id === id); if (!was) return;
  const r = await goListsEdit(L => L.some(x => x.id === id) ? WOPLAN.setFav(L, id, !was.fav) : null);
  if (!r) return;
  safeRender(); toast(was.fav ? `「${was.name}」 ★ 를 뺐어요` : `★ 「${was.name}」 — 맨 앞에 떠요 (Brainy 홈 바로 세기에도)`);
}
async function goDelList(){
  const cur = goSrc(); if (!cur || !db) return;
  if (!confirm(`「${cur.name}」 루틴을 내 루틴에서 지울까요? Brainy 홈 루틴 목록에서도 빠져요. 지금 담은 목록과 지난 기록은 그대로예요.`)) return;
  let at = 0, gone = null, moved = false; const seen = goRow(GO_LISTS, cur.id);
  const r = await goListsEdit(L => { at = L.findIndex(x => x.id === cur.id); moved = at >= 0 && goRow(L, cur.id) !== seen; if (at < 0 || moved) return null; gone = L[at]; return L.filter(x => x.id !== cur.id); });
  if (!r) { if (moved) toast(GO_MOVED); return; }
  G.src = ""; goSave(); safeRender();
  toast(`「${cur.name}」 루틴을 지웠어요`, () => goListUndo(goPutBack(gone, at)));
}
const goSrc = () => (GO_LISTS || []).find(r => r.id === G.src) || null;
const goOverOk = () => { const s = goSrc(); return !!(s && G.items.length && !WOPLAN.sameAsSession(s.items, G.items)); };

/* ── 🏋 부위별 운동 — 운동 사전(보이는 운동 · 자세만, 숨긴 것 빼고) · ☆/★ 바로 · ＋ 담기 · 보이는 것 모두 담기.
   찾기 칸(#go-q)은 다시 그리지 않고 결과 칸(#go-pickbody)만 바꾼다 — 한글 조합이 끊기지 않게 (2026-12-27 13:13 「글 안써져」) ── */
function goPickSrc(){ return D ? vexs().map(e => ({ n: e.name, p: partOf(e), s: subOf(e), f: vforms(e).map(f => f["이름"]) })) : []; }
const goFavOnly = () => GO_FO != null ? GO_FO : favForms().length > 0;
const goInList = (ex, form) => G.items.some(x => x.key === rowKey(ex, form));
function goPickRows(){ const q = GO_Q.trim(), fo = goFavOnly(), L = goPickSrc(), PT = WOGO.parts(L, PREF.ffav || [], fo), part = PT.some(x => x[0] === GO_PART) ? GO_PART : "";
  /* 고른 부위 안 세부 부위(팔 → 이두 · 삼두 · 전완) — 2026-12-28 「팔이라되있으면 전완근 등 세부사항도」 */
  const inP = part ? WOGO.pick(L, PREF.ffav || [], { fav: fo, part, max: 1e9 }).rows : [], sn = {}; inP.forEach(r => { if (r.sub) sn[r.sub] = (sn[r.sub] || 0) + 1; });
  const so = (D && D.subs && D.subs[part]) || [], ST = Object.keys(sn).sort((a, b) => (so.indexOf(a) + 1 || 99) - (so.indexOf(b) + 1 || 99)).map(k => [k, sn[k]]), sub = !q && sn[GO_SUB] ? GO_SUB : "";
  return { q, fo, L, PT, part, ST, sub, R: WOGO.pick(sub ? L.filter(e => e.s === sub) : L, PREF.ffav || [], q ? { q, max: 40 } : { fav: fo, part, max: 60 }) }; }
function goPickBody(){
  if (!D) return `<p class="small muted" role="status" id="go-hits">${loaded ? "운동 목록이 아직 없어요 — 맥 동기화 뒤에 떠요." : "운동 목록을 불러오는 중이에요… 쓴 글은 그대로 있어요"}</p>`;
  const { q, fo, PT, part, ST, sub, R, L } = goPickRows(), nFav = favForms().length;
  const seg = (on, v, lab) => `<button type="button" class="chip" data-go="fo|${v}" aria-pressed="${on}">${lab}</button>`;
  let h = "";
  if (!q) {
    h += `<div class="go-seg" role="group" aria-label="보기">${seg(fo, "1", `★ 내 자세 <span class="num">${nFav}</span>`)}${seg(!fo, "0", "전체 운동")}</div>`;
    if (PT.length > 1) h += `<div class="go-parts" role="group" aria-label="부위"><button type="button" class="chip" data-go="part|" aria-pressed="${!part}">모든 부위</button>${PT.map(x => `<button type="button" class="chip" data-go="part|${esc(x[0])}" aria-pressed="${part === x[0]}">${esc(x[0])} <span class="num muted">${x[1]}</span></button>`).join("")}</div>`;
    if (ST.length > 1) h += `<div class="go-parts" id="go-subs" role="group" aria-label="${esc(part)} 세부 부위"><button type="button" class="chip" data-go="sub|" aria-pressed="${!sub}">${esc(part)} 전체</button>${ST.map(x => `<button type="button" class="chip" data-go="sub|${esc(x[0])}" aria-pressed="${sub === x[0]}">${esc(x[0])} <span class="num muted">${x[1]}</span></button>`).join("")}</div>`;
  }
  if (!R.rows.length) return h + `<p class="small muted" id="go-hits">${q ? `「${esc(q)}」에 맞는 운동이 없어요 (${L.length}개 운동 중) — 다른 말로 찾거나 「✍ 직접」 칸에서 이름을 써요.` : fo ? "★ 한 자세가 없어요 — 「전체 운동」에서 ☆ 를 누르면 여기와 Brainy 홈에 같이 모여요." : "보이는 운동이 없어요 — 숨긴 운동은 빠져요."}</p>`;
  const add = R.rows.filter(r => !goInList(r.ex, r.form)).length;
  h += `<div class="go-ph"><span class="small muted">${q ? `「${esc(q)}」 찾은 운동 · 모든 부위` : (fo ? "★ 내 자세" : "전체") + (part ? " · " + esc(part) : "") + (sub ? " · " + esc(sub) : "")} ${R.total}개</span>${R.rows.length > 1 && add ? `<button type="button" class="btn sm" data-go="addall">보이는 ${Math.min(add, WOPLAN.MAX_ITEMS)}개 모두 담기</button>` : ""}</div>`;
  h += `<ul class="go-pl" id="go-hits">${R.rows.map(r => { const on = goInList(r.ex, r.form), lab = r.form || r.ex, dx = `data-ex="${esc(r.ex)}" data-form="${esc(r.form)}"`;
    return `<li class="go-pr">${r.form ? `<button type="button" class="btn sm go-star${r.fav ? " on" : ""}" data-goff="1" ${dx} aria-pressed="${r.fav}" aria-label="${esc(lab + " · " + r.ex)}${r.fav ? " ★ 빼기" : " ★ 넣기"}">${r.fav ? "★" : "☆"}</button>` : `<span class="go-star"></span>`}<span class="go-pn"><b>${esc(lab)}</b><small class="muted">${r.form ? esc(r.ex) + " · " : ""}${esc((e => e ? musLab(e, formOf(e, r.form)) : [r.part, r.sub].filter(Boolean).join(" · "))(exOf(r.ex)))}</small></span><button type="button" class="btn sm go-pb${on ? " on" : ""}" data-goadd="1" ${dx} aria-pressed="${on}">${on ? "✓ 담김" : "＋ 담기"}</button></li>`; }).join("")}</ul>${R.more ? `<p class="small muted">${R.more}개 더 있어요 — 부위를 고르거나 찾기로 좁혀요</p>` : ""}`;
  return h;
}
function goPaintPick(){ const b = document.getElementById("go-pickbody"); if (b) b.innerHTML = goPickBody(); }
/* ☆/★ — 운동 사전 자세 카드의 ★ 와 같은 ps.pref/main.ffav(Brainy 홈 바로 세기도 같이). 숨김 · 영상 순위 · 📚 ★ 는 그대로 */
function goFav(ex, form){
  const k = fkey(ex, form), on = !isFF(ex, form); if (!PREF.ffav) PREF.ffav = [];
  togglePref("ffav", k, on);
  render();
  if (!db) { toast("로그인하지 않아 이 기기에서만 바뀌었어요."); return; }
  prefPush().then(ok => toast(!ok ? "★ 를 못 저장해서 원래대로 돌렸어요. 연결을 확인해 주세요." : on ? `★ ${form} — 내 자세에 넣었어요 (Brainy 홈에도)` : `${form} — ★ 뺐어요`));
}
/* ＋ 담기 · ✓ 담김(다시 누르면 뺌 — 끝낸 세트가 없을 때만) */
function goAddPose(ex, form){
  const k = rowKey(ex, form), had = G.items.find(x => x.key === k);
  if (had && !goDoneOf(had.id).length && !(G.run && G.run.cur === had.id)) { const back = JSON.stringify(G); G.items = G.items.filter(x => x !== had); goSave(); render(); toast(`「${k}」를 목록에서 뺐어요`, () => { G = JSON.parse(back); goSave(); render(); }); return; }
  if (had) { toast(`「${k}」는 이미 세트를 끝내서 목록에 남겨 둬요`); return; }
  goAdd([goMake(k, { ex, form, sets: WOPLAN.DEF_SETS, kg: goKgOf(k) })]);
}

/* ── 목록 고치기 (세는 중에도) — 중량 먼저 · 세트 수. 목표 횟수는 없다 ── */
function goEdit(op, id, d){
  const i = G.items.findIndex(x => x.id === id); if (i < 0) return;
  const it = G.items[i];
  if (op === "up" || op === "down") { const j = i + (op === "up" ? -1 : 1); if (j < 0 || j >= G.items.length) return; G.items[i] = G.items[j]; G.items[j] = it; }
  else if (op === "del") {
    const back = JSON.stringify(G);
    G.items.splice(i, 1);
    if (G.run && G.run.cur === id) { const nx = goNext(null); if (nx) goMove(nx); else G.run = null; }
    goSave(); render(); toast(`「${it.key}」를 목록에서 뺐어요`, () => { G = JSON.parse(back); goSave(); render(); }); return;
  }
  else if (op === "sets") WOGO.setSets(G, id, it.sets + d);
  else if (op === "kg") it.kg = goClampKg(it.kg + d);
  goSave(); render();
}
/* 줄의 중량 · 세트 칸에 바로 쓰기 — 쓰는 동안은 칸을 다시 그리지 않는다(합계만). 떠나면(change) 정리 */
function goRowIn(el, commit){
  const kid = el.dataset.gokg, sid = el.dataset.gosets, it = goItemOf(kid || sid); if (!it) return;
  if (kid) { const raw = String(el.value || "").trim().replace(",", "."), v = +raw; if (raw && !(v >= 0)) { if (commit) el.value = it.kg ? WOLOG.kgStr(it.kg) : ""; return; } it.kg = raw ? goClampKg(v) : 0; if (commit) el.value = it.kg ? WOLOG.kgStr(it.kg) : ""; }
  else { const v = Math.round(+el.value); if (v >= 1) WOGO.setSets(G, it.id, v); if (commit) el.value = it.sets; }
  goSave(); goPaintTot(it);
}
function goPaintTot(it){
  const t = document.getElementById("go-tot"); if (t) t.textContent = goTotTxt();
  const s = document.querySelector('[data-go="start"]'); if (s) s.textContent = goStartTxt();
  const o = document.getElementById("go-over"); if (o) o.hidden = !goOverOk();
  if (it) { document.querySelectorAll(`[data-goed^="kg|${it.id}|-1"]`).forEach(b => { b.disabled = !it.kg; });
    document.querySelectorAll(`[data-goed^="sets|${it.id}|"]`).forEach(b => { const up = b.dataset.goed.endsWith("|1"); b.disabled = up ? it.sets >= WOPLAN.MAX_SETS : it.sets <= Math.max(1, goDoneOf(it.id).length); }); }
}
const goTotTxt = () => { const L = G.items, s = goSrc(); return `${L.length}개 운동 · ${L.reduce((a, x) => a + x.sets, 0)}세트${s ? WOPLAN.sameAsSession(s.items, L) ? ` · 「${s.name}」 그대로` : " · 오늘만 바꿈" : ""}`; };
const goStartTxt = () => `▶ 시작 · ${G.items.length}개 운동 ${G.items.reduce((a, x) => a + x.sets, 0)}세트`;

/* ── 세기 ── */
/* 다음에 셀 줄 — id 의 남은 세트 → 그 뒤 줄 → 앞 줄(남은 세트가 있는 것). 없으면 null */
const goNext = id => WOGO.next(G, id);
const goMove = id => WOGO.move(G.run, id);
function goStart(){
  if (!WOGO.start(G, dayKey(), new Date().toISOString())) { toast("먼저 목록을 담아 주세요."); return; }
  goSave(); window.scrollTo(0, 0); render();
}
function goCount(d){
  const r = G.run; if (!r || r.phase !== "count" || r.pend) return;
  r.count = Math.max(0, Math.min(999, r.count + d)); if (r.cam.length > r.count) r.cam = r.cam.slice(0, r.count);
  goSave(); goPaintCount();
}
/* 횟수 칩 · ±5 · 직접 쓰기 — 지금 세는 숫자만 바꾼다(기록 0). 줄어들면 카메라 판정도 그만큼만 남긴다 */
function goSetCount(n){
  const r = G.run; if (!r || r.phase !== "count" || r.pend) return;
  n = Math.round(+n); if (!(n >= 0)) return;
  r.count = Math.min(999, n); if (r.cam.length > r.count) r.cam = r.cam.slice(0, r.count);
  goSave(); goPaintCount();
}
function goSetKg(k){ const r = G.run, it = r && goItemOf(r.cur); if (!it) return; it.kg = goClampKg(k); goSave(); goPaintKg(it); }
function goPaintKg(it){
  const i = document.getElementById("go-kg"); if (i && document.activeElement !== i) i.value = it.kg ? WOLOG.kgStr(it.kg) : "";
  const q = document.getElementById("go-qkg"); if (!q) return;
  if (![...q.querySelectorAll("[data-go]")].some(b => +b.dataset.go.split("|")[1] === it.kg)) { render(); return; }   // 소수 무게 칩이 새로 필요하면 다시 그림
  q.querySelectorAll("[data-go]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.go.split("|")[1] === it.kg)));
}
/* 같은 무게 — 오늘 그 줄 마지막 세트(없으면 지난 기록)의 무게만 지금 세트에. 횟수는 세던 숫자 그대로(0부터 센다 — 2026-12-27 13:13). 기록은 「세트 완료」 */
function goRepeat(){
  const r = G.run, it = r && goItemOf(r.cur); if (!it || r.phase !== "count" || r.pend) return;
  const rc = goRecent(it.key); if (!rc) return;
  const was = it.kg; it.kg = goClampKg(rc.kg);
  goSave(); render();
  toast(`무게를 ${it.kg ? WOLOG.kgStr(it.kg) + "kg" : "맨몸"}로 맞췄어요 — 횟수는 세면서 · 「세트 완료」를 눌러야 기록돼요`, () => { it.kg = was; goSave(); render(); });
}
function goPaintCount(){   // 숫자만 바로 — 빨리 눌러도 화면 전체를 다시 그리지 않는다
  const r = G.run, it = r && goItemOf(r.cur); if (!it) return;
  const big = document.getElementById("go-n"), done = document.querySelector('[data-go="done"]'), hint = document.getElementById("go-hint"), dec = document.querySelector('[data-go="dec"]');
  if (!big) { render(); return; }
  big.textContent = r.count;
  big.closest(".go-big").setAttribute("aria-label", `지금 ${r.count}회 — 눌러서 1 더하기`);
  if (done) { done.disabled = !r.count || GO_BUSY || !!WO_BUSY; done.textContent = `✓ 세트 완료 · ${r.count}회`; }
  if (dec) dec.disabled = !r.count;
  if (hint) hint.innerHTML = goHint(it, r.count);
  document.querySelectorAll('[data-go^="cntset|"]').forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.go.split("|")[1] === r.count)));
}
const goHint = (it, n) => n ? "한 번 할 때마다 숫자를 눌러요 — 다 하면 「세트 완료」" : "0부터 세요 — 한 번 할 때마다 숫자를 눌러요";
/* 세트 완료 — 홈 운동 기록 · 연결된 습관 루틴에 한 번(번호표 sid). 실패해도 번호표를 남겨 다시 눌러도 한 번만 */
async function goDone(form){
  const r = G.run; if (!r || r.phase !== "count" || GO_BUSY) return;
  const it = goItemOf(r.cur); if (!it) return;
  const P = r.pend && r.pend.id === it.id ? r.pend : { sid: "g" + uid(), id: it.id, key: it.key, rep: Math.round(r.count), kg: it.kg, form: form != null ? form : it.form, cam: r.cam.slice(), at: new Date().toISOString() };
  if (!(P.rep >= 1 && P.rep <= 999)) { toast("1회 이상 세고 눌러 주세요."); return; }
  if (!woReady()) { toast(woWhy()); return; }
  r.pend = P; goSave(); GO_BUSY = true; safeRender();
  const rt = goHabit(it);
  const res = await woQueue(() => CAM.toBrainy(db, P.key, P.kg, P.rep, rt ? rt.id : "", P.sid));
  GO_BUSY = false;
  if (!res || !res.ok) { goSave(); safeRender(); toast("세트를 Brainy 홈에 넣지 못했어요 — 다시 눌러도 한 번만 들어가요."); return; }
  if (P.cam.length) {   /* 카메라로 센 세트 — 반복마다 판정을 ps.log 에(맥이 볼트 자세 기록에 적는다). 문서 이름 = 번호표라 두 번 써도 하나 */
    const pe = goPose(it).e, f = pe && formOf(pe, P.form);
    db.doc("ps.log/" + P.sid).set({ at: P.at, ex: pe ? pe.name : P.key, form: P.form || "", item: "", n: P.rep, okN: P.cam.filter(x => x.lv === "ok").length, manual: Math.max(0, P.rep - P.cam.length),
      reps: P.cam.map(x => ({ a: x.a || {}, fk: (x.m || {}).fk, rk: (x.m || {}).rk, tr: (x.m || {}).tr, lv: x.lv, why: x.why || "" })), target: f ? Object.fromEntries(camKeys(f).map(k => [k, f[k]])) : null,
      status: "올림", kg: P.kg, row: P.key, go: 1 }).catch(() => {});
  }
  const m = lsGet("ps.kg", {}); m[P.key] = P.kg; lsPut("ps.kg", m);
  goMarkDone(P);
  toast(`${P.key} ${goDoneOf(P.id).length}세트 — ${P.kg ? WOLOG.kgStr(P.kg) + "kg × " : ""}${P.rep}회${res.dup ? " · 이미 들어가 있던 세트예요" : " · Brainy 홈 운동 기록에 넣었어요"}${res.rtTitle ? ` · 습관 「${res.rtTitle}」 ${res.count}${res.goal ? "/" + res.goal : ""}${res.unit}` : ""}`);
}
function goMarkDone(P){
  if (!G.run) return;
  WOGO.markDone(G, P, dayKey(), Date.now());
  goSave(); if (route().v !== "go") location.hash = "go"; else render();
}
/* 다시 열었을 때 저장이 끝났는지 모르는 세트 — 날짜 문서를 읽기만 해서 번호표가 있으면 완료로 맞춘다(쓰지 않음) */
async function goSettle(force){
  const r = G.run, P = r && r.pend; if (!P || GO_BUSY || !woReady() || (!force && goSettle.k === P.sid)) return;
  goSettle.k = P.sid;
  try { const b = await freshDoc("checks/" + dayKey());
    if (b && Array.isArray(b.psGo) && b.psGo.some(x => x && x.sid === P.sid)) { RT_DAY = b; goMarkDone(P); toast(`지난번 ${P.key} ${P.rep}회 세트는 이미 Brainy 홈에 들어가 있어요 — 세트로 셌어요`); return true; }
  } catch (e) { goSettle.k = ""; }
  return false;
}
async function goDropPend(){
  const r = G.run; if (!r || !r.pend) return;
  if (await goSettle(true)) return;
  if (!confirm(`저장 못 한 ${r.pend.key} ${r.pend.rep}회 세트를 버릴까요? 기록에 안 들어가요.`)) return;
  r.count = r.pend.rep; r.pend = null; goSave(); render();
}
/* 방금 세트 취소 — 홈 운동 기록에서 그 번호표(sid)가 붙은 세트 · 그 세트로 올린 습관 카운트 · 번호표를 내리고, 그 세트를 다시 세는 화면으로.
   번호표로 못 찾으면(다른 날짜 · 이미 빠짐 · 번호표 없는 예전 기록) 다른 기록 · 카메라 판정 기록은 하나도 건드리지 않고 알려 준다 (2026-12-24 검수) */
async function goUndo(){
  const r = G.run, h = r && r.hist[r.hist.length - 1]; if (!h || GO_BUSY) return;
  if (!h.sid) { toast("이 세트는 번호표가 없어 홈 기록에서 골라 뺄 수 없어요 — 「오늘」 탭에서 직접 빼 주세요"); return; }
  if (h.day && h.day !== dayKey()) { toast(`이 세트는 ${h.day} 기록에 들어가 있어요 — 오늘 기록에서는 빼지 않았어요. 그날 기록은 Brainy 홈에서 고쳐 주세요`); return; }
  if (!confirm(`방금 세트(${h.key} ${h.kg ? WOLOG.kgStr(h.kg) + "kg × " : ""}${h.rep}회)를 취소할까요? Brainy 홈 운동 기록과 연결된 습관 카운트에서도 빠져요.`)) return;
  if (!woReady()) { toast(woWhy()); return; }
  GO_BUSY = true; safeRender();
  let msg = "", hit = false;
  try { await homeDay((b, at) => { const res = woDrop(b, at, h.key, { kg: h.kg, rep: h.rep, sid: h.sid }); hit = !!res; msg = res ? res.rtMsg : ""; return res ? true : false; }); }
  catch (e) { GO_BUSY = false; safeRender(); toast("세트를 취소하지 못했어요. 연결을 확인해 주세요."); return; }
  GO_BUSY = false;
  if (!hit) { safeRender(); toast("오늘 홈 기록에서 그 세트(번호표)를 찾지 못했어요 — 이미 빠졌거나 다른 날 기록이에요. 다른 세트는 빼지 않았어요"); return; }
  if (h.cam) db.doc("ps.log/" + h.sid).delete().catch(() => {});
  WOGO.unmark(G, h);
  goSave(); render();
  toast(`방금 세트를 뺐어요${msg} — ${h.rep}회로 다시 셀 수 있어요`);
}
function goNextSet(){
  const r = G.run; if (!r) return;
  if (r.next) goMove(r.next); else { toast("모든 세트를 끝냈어요 — 더 하려면 「＋ 한 세트 더」"); return; }
  goSave(); render();
}
function goSkip(){
  const r = G.run; if (!r || r.pend) return;
  if (r.count && !confirm(`센 ${r.count}회는 저장하지 않고 다음 운동으로 갈까요?`)) return;
  const k = G.items.findIndex(x => x.id === r.cur), I = G.items, left = x => goDoneOf(x.id).length < x.sets;
  let nx = null; for (let j = 1; j < I.length; j++) { const x = I[(k + j) % I.length]; if (left(x)) { nx = x.id; break; } }
  if (!nx && I.length > 1) nx = I[(k + 1) % I.length].id;
  if (!nx) { toast("다음 운동이 없어요."); return; }
  goMove(nx); goSave(); render();
}
function goDrop(){
  const r = G.run; if (!r || !r.count || r.pend) return;
  const n = r.count, cam = r.cam.slice(); r.count = 0; r.cam = []; goSave(); render();
  toast(`센 ${n}회를 버렸어요 — 기록은 안 생겼어요`, () => { r.count = n; r.cam = cam; goSave(); render(); });
}
function goEnd(){
  const r = G.run; if (!r) return;
  if (r.count && !confirm(`센 ${r.count}회는 저장하지 않고 끝낼까요?`)) return;
  r.phase = "end"; r.count = 0; r.cam = []; goSave(); render();
}
function goRest(d){
  G.rest = Math.min(GO_REST[1], Math.max(GO_REST[0], G.rest + d));
  if (G.run && G.run.phase === "rest") { G.run.restEnd += d * 1000; G.run.rang = 0; }
  goSave(); render();
}

/* ── 화면 ── */
function goBadge(){
  const a = document.querySelector('#tabbar a[data-v="go"]'); if (!a) return;
  const r = G.run, on = r && r.phase !== "end";
  a.classList.toggle("live", !!on);
  const b = a.querySelector(".go-dot"); if (b) b.textContent = !on ? "" : r.phase === "rest" ? "쉼" : String(r.count);
}
/* 첫 화면 — ① 담기(📥 내 루틴 · 🏋 부위별 운동 · ✍ 직접 탭) 위, ② 오늘 세기 목록 + 시작 + 루틴 이름 아래. 담을 때 아래만 늘어나 누르던 줄이 밀리지 않는다 */
const goTabNow = () => ["r", "p", "d"].includes(GO_TAB) ? GO_TAB : GO_LISTS && !GO_LISTS.length && !goSources().length ? "p" : "r";
function goSrcHtml(){
  const t = goTabNow(), b = (k, lab) => `<button type="button" class="go-tab" role="tab" id="go-tab-${k}" data-go="tab|${k}" aria-selected="${t === k}" aria-controls="go-tabp">${lab}</button>`;
  return `<section class="card go-src"><div class="row"><h2 style="margin:0">🔢 카운팅</h2><span class="sp"></span><span class="small muted">「세트 완료」 때만 기록돼요</span></div>
    <p class="go-step">① 담기 <span class="small muted">${G.items.length ? `오늘 목록 ${G.items.length}개` : "루틴을 불러오거나 운동을 담아요"}</span></p>
    <div class="go-tabs" role="tablist" aria-label="담을 곳">${b("r", "내 루틴")}${b("p", "부위별 운동")}${b("d", "직접 입력")}</div>
    <div class="go-tabp" id="go-tabp" role="tabpanel" aria-labelledby="go-tab-${t}">${t === "r" ? goRoutineHtml() : t === "p" ? goPickHtml() : goAddPanel()}</div></section>`;
}
function goRoutineHtml(){
  const S = goSources(), dis = GO_BUSY ? " disabled" : "", saved = S.filter(s => s.r), other = S.filter(s => !s.r);
  const wait = !db ? "" : RT_ERR ? `<p class="small muted" role="alert">Brainy 홈 오늘 기록을 못 읽었어요. <button type="button" class="btn sm" data-rtreload="1">다시 읽기</button></p>` : !woReady() ? `<p class="small muted" role="status">홈 오늘 계획을 불러오는 중이에요…</p>` : "";
  const lists = !db ? "" : GO_LERR ? `<p class="small muted">내 루틴 목록을 못 읽었어요. <button type="button" class="btn sm" data-go="lists">다시 읽기</button></p>` : GO_LISTS ? "" : `<p class="small muted" role="status">내 루틴을 불러오는 중이에요…</p>`;
  let h = wait + lists;
  if (saved.length) h += `<ul class="go-rl" aria-label="저장한 루틴">${saved.map(s => `<li class="go-rr"><button type="button" class="btn sm go-star${s.r.fav ? " on" : ""}" data-go="rfav|${esc(s.r.id)}" aria-pressed="${!!s.r.fav}"${dis} aria-label="${esc(s.r.name)}${s.r.fav ? " 루틴 ★ 빼기" : " 루틴 ★ 넣기"}">${s.r.fav ? "★" : "☆"}</button><button type="button" class="go-ruse" data-gouse="${esc(s.k)}"${dis}><b>${esc(s.r.name)}</b><small class="muted">${esc(s.r.items.map(x => x.ex + " " + x.sets).join(" · "))}세트</small></button></li>`).join("")}</ul>`;
  else if (GO_LISTS) h += `<p class="small muted">저장한 루틴이 없어요 — 「🏋 부위별 운동」에서 담고 아래 「루틴 이름」으로 저장하면 여기 떠요.</p>`;
  if (other.length) h += `<p class="go-lbl small muted">다른 데서 불러오기</p><div class="go-chips" role="group" aria-label="불러올 목록">${other.map(s => `<button type="button" class="chip" data-gouse="${esc(s.k)}"${dis}>${esc(s.lab)} <span class="num muted">${s.n}</span></button>`).join("")}</div>`;
  return h;
}
function goPickHtml(){
  return `<div class="go-pose" id="go-pose" role="group" aria-label="부위별 운동"><input id="go-q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="🔎 운동 · 자세 찾기 (예: 런지 · 풀업 · 이두)" aria-label="운동 · 자세 찾기" value="${esc(GO_Q)}"><div id="go-pickbody">${goPickBody()}</div></div>`;
}
function goAddPanel(){
  const E = vexs(), e0 = E[0];
  return `<form class="add go-panel" id="go-addf"><label>운동<select id="go-ex">${E.length ? exOptions(e0.name) : ""}<option value="">— 이름 직접 쓰기 —</option></select></label>
    <label>자세<select id="go-form">${e0 ? formOpts(e0) : `<option value="">자세 안 정함</option>`}</select></label>
    <label class="w">또는 이름 직접 (위키에 없는 운동 — 쓰면 이 이름으로)<input id="go-free" type="text" maxlength="40" placeholder="예: 벤치프레스" autocomplete="off"></label>
    <label>세트<input id="go-sets" type="number" inputmode="numeric" min="1" max="${WOPLAN.MAX_SETS}" value="${WOPLAN.DEF_SETS}"></label>
    <label>중량 kg (비우면 맨몸)<input id="go-kgin" type="number" inputmode="decimal" min="0" max="500" step="any" placeholder="맨몸"></label>
    <div class="w"><button type="submit" class="btn primary">＋ 목록에 담기</button></div></form>`;
}
function goRowHtml(it, i){
  const d = goDoneOf(it.id).length, run = G.run && G.run.phase !== "end", cur = run && G.run.cur === it.id, id = esc(it.id), n = G.items.length, K = esc(it.key);
  return `<div class="go-row${cur ? " cur" : ""}"><div class="go-rh"><span class="go-no num">${i + 1}</span><div class="go-rt"><b>${K}</b><small class="muted">${G.run ? `<span class="${d >= it.sets ? "ok-t" : ""}">${d}/${it.sets} 세트${d >= it.sets ? " ✓" : ""}</span>` : ""}${goPose(it).e ? "" : `${G.run ? " · " : ""}카메라 없음`}</small></div>
      <div class="go-rb"><button type="button" class="btn sm" data-goed="up|${id}|0"${i ? "" : " disabled"} aria-label="${K} 위로">↑</button><button type="button" class="btn sm" data-goed="down|${id}|0"${i < n - 1 ? "" : " disabled"} aria-label="${K} 아래로">↓</button><button type="button" class="btn sm" data-goed="del|${id}|0" aria-label="${K} 목록에서 빼기">✕</button></div></div>
    <div class="go-rc"><div class="wo-num" role="group" aria-label="${K} 중량"><button type="button" class="btn sm" data-goed="kg|${id}|-1"${it.kg ? "" : " disabled"} aria-label="${K} 1kg 빼기">−</button><label><input type="number" inputmode="decimal" min="0" max="500" step="any" data-gokg="${id}" value="${it.kg ? WOLOG.kgStr(it.kg) : ""}" placeholder="맨몸" aria-label="${K} 중량 kg — 비우면 맨몸">kg</label><button type="button" class="btn sm" data-goed="kg|${id}|1" aria-label="${K} 1kg 더하기">＋</button></div>
      <div class="wo-num" role="group" aria-label="${K} 세트"><button type="button" class="btn sm" data-goed="sets|${id}|-1"${it.sets > Math.max(1, d) ? "" : " disabled"} aria-label="${K} 세트 하나 빼기">−</button><label><input type="number" inputmode="numeric" min="1" max="${WOPLAN.MAX_SETS}" data-gosets="${id}" value="${it.sets}" aria-label="${K} 세트 수">세트</label><button type="button" class="btn sm" data-goed="sets|${id}|1"${it.sets < WOPLAN.MAX_SETS ? "" : " disabled"} aria-label="${K} 세트 하나 더하기">＋</button></div></div></div>`;
}
function goListHtml(){
  const L = G.items, cur = goSrc(), dis = GO_BUSY ? " disabled" : "", over = GO_ASK === "over";
  return `<section class="card go-list"><div class="row"><h2 style="margin:0">② 오늘 세기 목록${G.name ? " · " + esc(G.name) : ""}</h2><span class="sp"></span>${G.run ? `<button type="button" class="btn sm primary" data-go="back">${G.run.phase === "end" ? "결과 보기" : "▶ 이어서 세기"}</button>` : ""}</div>
    ${L.length ? `<p class="small muted" id="go-tot" style="margin:2px 0 0">${esc(goTotTxt())}</p><p class="small muted go-tip">중량을 먼저 정해요(비우면 맨몸) · 횟수는 세면서 0부터 · 기록은 「세트 완료」 때만</p>${L.map(goRowHtml).join("")}` : `<p class="empty">아직 담은 운동이 없어요.<br>위에서 루틴을 불러오거나 부위별 운동을 담아요.</p>`}
    ${L.length ? `<div class="go-save"><label class="small" for="go-name"><b>💾 이 목록을 루틴으로 — 루틴 이름</b></label>
      <input id="go-name" type="text" maxlength="40" enterkeyhint="done" autocomplete="off" placeholder="${esc(cur ? `새 이름 (예: ${cur.name} 2)` : "예: 하체 B")}" value="${esc(GO_NAMEV)}">
      <div class="btns"><button type="button" class="chip go-sfav" data-go="sfav" aria-pressed="${GO_SFAV}">${GO_SFAV ? "★ 즐겨찾기로" : "☆ 즐겨찾기 아님"}</button><button type="button" class="btn primary sm" data-go="savelist"${dis}>💾 새 루틴으로 저장</button></div>
      ${cur ? `<div class="btns" id="go-over"${goOverOk() ? "" : " hidden"}><button type="button" class="btn sm${over ? " danger" : ""}" data-go="over"${dis}>${over ? `정말 「${esc(cur.name)}」 바꾸기` : `✎ 「${esc(cur.name)}」 고친 대로 덮어쓰기`}</button></div>` : ""}
      <p class="small muted" style="margin:0">${cur ? `「${esc(cur.name)}」에서 불러왔어요 — 새 이름으로 저장하면 원본은 그대로예요. <button type="button" class="btn sm" style="color:var(--bad)" data-go="dellist"${dis}>🗑 이 루틴 지우기</button>` : "Brainy 홈 바로 세기와 같은 루틴 목록을 써요."}</p></div>` : ""}</section>
    ${L.length && !G.run ? `<div class="go-cta"><button type="button" class="btn primary go-start" data-go="start">${goStartTxt()}</button></div>` : ""}`;
}
function goRunHtml(){
  const r = G.run, it = goItemOf(r.cur) || (r.next && goItemOf(r.next)), k = it ? G.items.indexOf(it) : -1, dis = GO_BUSY || WO_BUSY ? " disabled" : "";
  const stale = G.date !== dayKey() ? `<p class="small" role="alert" style="margin:0 0 8px">${esc(G.date)}에 시작한 세션이에요 — 지금 완료하는 세트는 오늘(${esc(dayKey())}) 기록에 들어가요. <button type="button" class="btn sm" data-go="today">오늘 세션으로</button></p>` : "";
  const top = `<div class="row go-top"><span class="small muted">${r.phase === "end" ? "세션 끝" : `운동 ${k + 1}/${G.items.length}`}${G.name ? " · " + esc(G.name) : ""}</span><span class="sp"></span><button type="button" class="btn sm" data-go="list">☰ 목록</button></div>`;
  const undo = r.hist.length ? `<button type="button" class="btn sm" data-go="undo"${dis}>↶ 방금 세트 취소</button>` : "";
  if (r.phase === "end") {
    const tot = G.items.map(x => [x, goDoneOf(x.id)]).filter(z => z[1].length);
    return `<section class="card go-run">${top}<h3 class="go-name">수고했어요</h3>
      <p class="small muted">이번 세션 ${r.hist.length}세트 · ${r.hist.reduce((a, x) => a + x.rep, 0)}회 — 모두 Brainy 홈 오늘 운동 기록에 들어갔어요.</p>
      ${tot.length ? `<ul class="go-sum">${tot.map(([x, L]) => `<li><b>${esc(x.key)}</b> <span class="num">${L.map(y => (y.kg ? WOLOG.kgStr(y.kg) + "kg×" : "") + y.rep).join(" · ")}</span></li>`).join("")}</ul>` : ""}
      <div class="btns"><button type="button" class="btn primary" data-go="close">목록으로</button>${undo}<a class="btn" href="#today">오늘 루틴 보기</a></div></section>`;
  }
  if (r.phase === "rest") {
    const last = r.hist[r.hist.length - 1], nx = r.next && goItemOf(r.next), left = Math.ceil((r.restEnd - Date.now()) / 1000);
    return `<section class="card go-run">${top}${stale}
      ${last ? `<p class="go-ok">✓ ${esc(last.key)} ${goDoneOf(last.id).length}세트 — ${last.kg ? WOLOG.kgStr(last.kg) + "kg × " : ""}${last.rep}회 · Brainy 홈에 넣었어요</p>` : ""}
      <div class="go-rest${left <= 0 ? " over" : ""}" role="timer" aria-live="off"><small>쉬는 시간</small><b class="num" id="go-left">${goTime(left)}</b></div>
      <div class="btns go-c"><button type="button" class="btn sm" data-go="rest|-15">−15초</button><span class="small muted num">${G.rest}초</span><button type="button" class="btn sm" data-go="rest|15">＋15초</button></div>
      <p class="go-meta">${nx ? `다음: <b>${esc(nx.key)}</b> ${goDoneOf(nx.id).length + 1}/${nx.sets}세트 · ${nx.kg ? WOLOG.kgStr(nx.kg) + "kg" : "맨몸"} · 0부터 세요` : "모든 세트를 끝냈어요 🎉"}</p>
      ${nx ? `<button type="button" class="btn primary go-done" data-go="nextset">${left > 0 ? "건너뛰기 · " : ""}다음 세트 ▶</button>`
        : `<div class="btns"><button type="button" class="btn primary" data-go="end">■ 끝내기</button>${last && goItemOf(last.id) ? `<button type="button" class="btn" data-go="more|${esc(last.id)}">＋ 한 세트 더</button>` : ""}</div>`}
      <div class="btns go-c">${undo}${nx ? `<button type="button" class="btn sm" data-go="end">■ 끝내기</button>` : ""}</div></section>`;
  }
  if (!it) return `<section class="card go-run">${top}<p class="empty">셀 운동이 없어요.</p></section>`;
  const P = goPose(it), f = P.e && formOf(P.e, it.form || P.form), d = goDoneOf(it.id).length, pend = r.pend && r.pend.id === it.id ? r.pend : null;
  const cam = P.e ? `<a class="btn" href="#go/cam"${pend ? ' aria-disabled="true" tabindex="-1" style="pointer-events:none;opacity:.5"' : ""}>◉ 카메라로 세기${f && camKeys(f).length ? "" : " · 횟수만"}</a>` : "";
  const hb = goHabit(it);
  return `<section class="card go-run">${top}${stale}
    <h3 class="go-name">${esc(it.key)}</h3>
    <p class="go-meta"><b>${d + 1 > it.sets ? `목표 세트 끝 · ${d + 1}세트째` : `세트 ${d + 1}/${it.sets}`}</b> · ${it.kg ? WOLOG.kgStr(it.kg) + "kg" : "맨몸"}${hb ? ` · 🔁 ${esc(hb.title)}` : ""}</p>
    ${pend ? `<div class="go-pend" role="alert"><p class="small"><b>저장이 끝났는지 모르는 세트</b> — ${pend.kg ? WOLOG.kgStr(pend.kg) + "kg × " : ""}${pend.rep}회. 다시 저장해도 한 번만 들어가요.</p>
      <div class="btns"><button type="button" class="btn primary" data-go="done"${dis}>↻ 다시 저장</button><button type="button" class="btn sm" data-go="droppend"${dis}>버리기</button></div></div>`
    : `<button type="button" class="go-big" data-go="inc" aria-label="지금 ${r.count}회 — 눌러서 1 더하기"><b class="num" id="go-n">${r.count}</b><small>회</small></button>
    <p class="go-hint small muted" id="go-hint">${goHint(it, r.count)}</p>
    <div class="go-pm"><button type="button" class="btn" data-go="dec"${r.count ? "" : " disabled"} aria-label="1 빼기">−1</button>
      <div class="wo-num go-kg"><button type="button" class="btn sm" data-go="kg|-1" aria-label="중량 1kg 빼기">−</button><label><input type="number" inputmode="decimal" min="0" max="500" step="any" id="go-kg" value="${it.kg ? WOLOG.kgStr(it.kg) : ""}" placeholder="맨몸" aria-label="중량 kg (맨몸이면 비움)">kg</label><button type="button" class="btn sm" data-go="kg|1" aria-label="중량 1kg 더하기">＋</button></div>
      <button type="button" class="btn" data-go="inc" aria-label="1 더하기">＋1</button></div>
    <button type="button" class="btn primary go-done" data-go="done"${!r.count || GO_BUSY || WO_BUSY ? " disabled" : ""}>✓ 세트 완료 · ${r.count}회</button>
    ${goQuickHtml(it, r)}`}
    <div class="btns go-c">${cam}<button type="button" class="btn sm" data-go="skip"${pend ? " disabled" : ""}>다음 운동 ›</button>
      <details class="go-more"><summary class="btn sm">⋯</summary><div class="btns"><button type="button" class="btn sm" data-go="drop"${r.count && !pend ? "" : " disabled"}>이번 세트 버리기</button>${undo}<button type="button" class="btn sm" data-go="end">■ 끝내기</button></div></details></div>
    ${!woReady() && db ? `<p class="small muted" role="status" style="margin-top:8px">${RT_ERR ? "Brainy 홈 오늘 기록을 못 읽었어요 — 읽기 전엔 저장하지 않아요." : "Brainy 홈 오늘 기록을 불러오는 중이에요…"}</p>` : !db ? `<p class="small muted" style="margin-top:8px">로그인해야 세트가 Brainy 홈에 들어가요. 세기는 이 기기에 남아요.</p>` : ""}</section>`;
}
/* 세는 화면 빠른 고르기 — 횟수 칩(누르면 지금 숫자가 그 값) · ±5 · 직접, 무게 칩, 같은 세트 불러오기. 모두 기록 0.
   「세트 완료」 아래에 둔다 — 짧은 폰(375×667)에서도 큰 숫자 · ±1 · 세트 완료가 첫 화면에 남게 */
function goQuickHtml(it, r){
  const rc = goRecent(it.key), td = rc && rc.d === dayKey();
  return `<div class="go-q" role="group" aria-label="횟수 바로 고르기 (지금 세는 숫자)"><button type="button" class="chip" data-go="cnt|-5" aria-label="5 빼기">−5</button>${goRepChips(it, rc).map(v => `<button type="button" class="chip" data-go="cntset|${v}" aria-pressed="${r.count === v}" aria-label="${v}회로">${v}</button>`).join("")}<button type="button" class="chip" data-go="cnt|5" aria-label="5 더하기">+5</button><input id="go-cnt" class="go-qin" type="number" inputmode="numeric" min="0" max="999" placeholder="직접" aria-label="센 횟수 직접 쓰기"></div>
    <div class="go-q" id="go-qkg" role="group" aria-label="중량 바로 고르기">${goKgChips(it, rc).map(k => `<button type="button" class="chip" data-go="kgset|${k}" aria-pressed="${it.kg === k}">${k ? WOLOG.kgStr(k) + "kg" : "맨몸"}</button>`).join("")}</div>
    ${rc ? `<button type="button" class="btn go-rep" data-go="repeat" title="${esc(goMd(rc.d) + " " + rc.sets.map(x => (x.kg ? WOLOG.kgStr(x.kg) + "kg×" : "") + x.rep).join(" · "))}">↻ ${td ? "같은 무게" : "지난 무게 " + goMd(rc.d)} · ${rc.kg ? WOLOG.kgStr(rc.kg) + "kg" : "맨몸"} <small class="muted">(그때 ${rc.rep}회)</small></button>` : ""}`;
}
function renderGo(){
  if (G.run && G.run.pend) setTimeout(() => goSettle(), 0);
  if (G.run && G.view !== "list") return goRunHtml();
  return goSrcHtml() + goListHtml();
}
/* 쉬는 시간 — 화면 글만 1초마다(다시 그리지 않음), 0 이 되면 한 번 떨림 */
setInterval(() => {
  const r = G.run; if (!r || r.phase !== "rest" || route().v !== "go") return;
  const el = document.getElementById("go-left"); if (!el) return;
  const s = Math.ceil((r.restEnd - Date.now()) / 1000); el.textContent = goTime(s);
  if (s <= 0) { const w = el.closest(".go-rest"); if (w) w.classList.add("over"); const b = document.querySelector('[data-go="nextset"]'); if (b) b.textContent = "다음 세트 ▶";
    if (!r.rang) { r.rang = 1; goSave(); try { if (navigator.vibrate) navigator.vibrate(300); } catch (e) {} } }
}, 500);
function goClick(t){
  const g = t.closest("[data-go]"), ed = t.closest("[data-goed]"), us = t.closest("[data-gouse]"), ff = t.closest("[data-goff]"), ad = t.closest("[data-goadd]");
  if (ff) { goFav(ff.dataset.ex, ff.dataset.form); return true; }
  if (ad) { goAddPose(ad.dataset.ex, ad.dataset.form); return true; }
  if (us) { goUse(us.dataset.gouse); return true; }
  if (ed) { const [o, id, d] = ed.dataset.goed.split("|"); GO_ASK = ""; goEdit(o, id, +d); return true; }
  if (!g) return false;
  const i0 = g.dataset.go.indexOf("|"), a = i0 < 0 ? g.dataset.go : g.dataset.go.slice(0, i0), v = i0 < 0 ? "" : g.dataset.go.slice(i0 + 1);
  const R = G.run;
  if (a !== "over") GO_ASK = "";
  if (a === "inc") goCount(1);
  else if (a === "dec") goCount(-1);
  else if (a === "kg") { const it = R && goItemOf(R.cur); if (it) goSetKg(it.kg + +v); }
  else if (a === "kgset") goSetKg(+v);
  else if (a === "cnt") { if (R) goSetCount(R.count + +v); }
  else if (a === "cntset") goSetCount(+v);
  else if (a === "repeat") goRepeat();
  else if (a === "done") goDone();
  else if (a === "start") goStart();
  else if (a === "nextset") goNextSet();
  else if (a === "more") { const it = goItemOf(v); if (it) { goMove(it.id); goSave(); render(); } }
  else if (a === "rest") goRest(+v);
  else if (a === "skip") goSkip();
  else if (a === "drop") goDrop();
  else if (a === "droppend") goDropPend();
  else if (a === "undo") goUndo();
  else if (a === "end") goEnd();
  else if (a === "close") { G.run = null; G.view = ""; goSave(); render(); }
  else if (a === "list") { G.view = "list"; goSave(); window.scrollTo(0, 0); render(); }
  else if (a === "back") { G.view = ""; goSave(); window.scrollTo(0, 0); render(); }
  else if (a === "today") { G.date = dayKey(); goSave(); render(); }
  else if (a === "tab") { GO_TAB = v; lsPut("ps.gotab", v); render(); }
  else if (a === "fo") { GO_FO = v === "1"; GO_PART = ""; GO_SUB = ""; goPaintPick(); }   /* 찾기 칸 옆 — 결과 칸만 다시(입력 칸 그대로) */
  else if (a === "part") { GO_PART = v; GO_SUB = ""; goPaintPick(); }
  else if (a === "sub") { GO_SUB = v; goPaintPick(); }
  else if (a === "addall") { const { R: P } = goPickRows(); goAdd(P.rows.filter(r => !goInList(r.ex, r.form)).map(r => { const k = rowKey(r.ex, r.form); return goMake(k, { ex: r.ex, form: r.form, sets: WOPLAN.DEF_SETS, kg: goKgOf(k) }); })); }
  else if (a === "rfav") goRFav(v);
  else if (a === "sfav") { GO_SFAV = !GO_SFAV; render(); }
  else if (a === "savelist") goSaveList();
  else if (a === "over") goOver();
  else if (a === "dellist") goDelList();
  else if (a === "lists") { GO_LERR = false; GO_LISTS = null; render(); goLoadLists(); }
  return true;
}
/* Brainy 홈 「바로 세기」가 같은 기기 다른 창에서 세션(ps.go)을 바꾸면 따라간다 — 홈에서 센 세트를 여기 카메라로 이어 셀 수 있게 (2026-12-27) */
window.addEventListener("storage", ev => { if (ev.key !== GO_KEY) return; G = goLoad(); goBadge(); if (route().v === "go") safeRender(); });
document.addEventListener("submit", ev => {
  if (ev.target.id !== "go-addf") return; ev.preventDefault();
  const v = id => (document.getElementById(id) || {}).value || "", free = WOPLAN.clean(v("go-free")), ex = v("go-ex"), form = v("go-form"), kr = v("go-kgin").trim();
  const key = free || (ex ? rowKey(ex, form) : "");
  if (!key) { toast("운동을 고르거나 이름을 써 주세요."); return; }
  goAdd([goMake(key, { ex: free ? "" : ex, form: free ? "" : form, sets: v("go-sets"), kg: kr !== "" ? kr : goKgOf(woN(key)) })]);
});
/* 쓰는 칸 — 찾기(#go-q)는 결과 칸만, 줄의 중량 · 세트는 합계만 바꾼다(칸을 다시 그리지 않아 한글 조합 · 숫자 쓰기가 끊기지 않음) */
document.addEventListener("input", ev => {
  const el = ev.target; if (!el || route().v !== "go") return;
  if (el.id === "go-q") { GO_Q = el.value; goPaintPick(); return; }
  if (el.id === "go-name") { GO_NAMEV = el.value; return; }
  if (el.dataset && (el.dataset.gokg || el.dataset.gosets)) goRowIn(el, false);
});
document.addEventListener("keydown", ev => {
  const el = ev.target; if (ev.key !== "Enter" || ev.isComposing || ev.keyCode === 229 || !el || route().v !== "go") return;
  if (el.id === "go-name") { ev.preventDefault(); goSaveList(); }
  else if (el.id === "go-q" || (el.dataset && (el.dataset.gokg || el.dataset.gosets))) { ev.preventDefault(); el.blur(); }
});
document.addEventListener("change", ev => {
  if (ev.target.id === "go-ex") { const s = document.getElementById("go-form"), e = exOf(ev.target.value); if (s) s.innerHTML = e ? formOpts(e) : `<option value="">자세 안 정함</option>`; }
  if (ev.target.id === "go-kg") { const it = G.run && goItemOf(G.run.cur); if (it) { it.kg = goClampKg(ev.target.value); goSave(); goPaintKg(it); } }
  if (ev.target.id === "go-cnt") { const v = ev.target.value; ev.target.value = ""; if (v !== "") goSetCount(v); }
  if (ev.target.dataset && (ev.target.dataset.gokg || ev.target.dataset.gosets)) goRowIn(ev.target, true);
});