/* ── 🔢 카운팅 (#go · 아래 탭 가운데) — 목록을 고르고 바로 센다 (2026-12-24 동욱: 오늘 안의 세트 완료 · 습관 카운팅으로는 찾을 수 없어 하단 가운데 독립 탭).
   pose.html 본 스크립트 안에 끼운다(@include 자리) — rowOf · woIn · homeDay · CAM.toBrainy 같은 기존 길을 그대로 쓴다.
   · 목록 고르기: 홈 오늘 계획(checks/<오늘>.woPlan) · 오늘 한 운동(notes.workout) · 내 루틴(marks/woplans) · ★ 내 자세 여러 개 · 직접 추가.
     불러온 원본은 고치지 않는다 — 목록은 이 기기 세션(localStorage ps.go)의 사본. 「내 루틴으로 저장」만 marks/woplans 에 쓴다(서버에서 바로 읽고 그 줄만, 앱 규칙 19 · 26).
   · 목록만 담으면 기록 0 — 기록은 「세트 완료」 한 번에 한 세트(CAM.toBrainy → notes.workout · items.workout · 연결된 습관 루틴 카운트 한 번).
     세트마다 번호표(sid)를 날짜 문서 psGo 에 같이 남겨, 저장 중 꺼지거나 다시 눌러도 두 번 들어가지 않는다. 다시 열면 번호표가 이미 있는지 읽기만 해서 맞춘다(goSettle).
   · 세기: 큰 숫자를 누르면 +1, −1 단추. 목표 횟수는 안내일 뿐 — 닿아도 저절로 끝내지 않는다. 목표가 없으면 자유 카운트.
     카메라(#go/cam, pose-cam.js)는 지금 세트에 붙어 손으로 센 횟수에 이어 센다.
   · 세트 완료 → 쉬는 시간(되돌릴 수 있게 「방금 세트 취소」) → 다음 세트 / 다음 운동. 다른 탭 · 앱을 다시 열어도 횟수 · 쉬는 시간이 이어진다.
   · 무게 · 횟수 빠른 고르기 (2026-12-24 동욱 「운동중량 횟수는 브레이닝 앱에 기록한거처럼 편하게 적용하게 가져와」) — Brainy 홈 「운동」 칸과 같은 칩 · 단추(WOLOG.KG · repsFor · lastSet):
     맨몸 · 무게 칩 · ±1kg(소수 그대로 2.5 → 3.5) · 자주 쓴 횟수 칩 · ±1 ±5 · 숫자 직접, 「↻ 같은 세트」 = 오늘 그 줄 마지막 세트(없으면 지난 기록)를 불러오기만.
     고르기는 지금 세는 숫자 · 무게만 바꾼다 — 기록은 여전히 「세트 완료」 한 번에만(목표 횟수 it.reps 와 센 횟수 run.count 는 따로).
     지난 기록 = 이름이 정확히 같은 줄만(「운동 · 자세」 줄은 그 자세만) — 지난 28일 날짜 문서의 운동 세트만 추려 이 기기 ps.wohist 에 두고, 지난 날은 한 번 · 최근 이틀은 하루 한 번만 다시 읽는다. ── */
const GO_KEY = "ps.go", GO_REST = [15, 600];
let G = goLoad(), GO_LISTS = null, GO_LERR = false, GO_PANEL = "", GO_PICK = [], GO_OPEN = "", GO_BUSY = false;
const GO_HKEY = "ps.wohist", GO_HDAYS = 28;
let GO_H = goHLoad(), GO_HBUSY = false;
function goBlank(){ return { v: 1, date: dayKey(), name: "", src: "", items: [], run: null, rest: 60, view: "" }; }
function goLoad(){ const g = lsGet(GO_KEY, null); return g && g.v === 1 && Array.isArray(g.items) ? Object.assign(goBlank(), g) : goBlank(); }
function goSave(){ lsPut(GO_KEY, G); goBadge(); }
const goClampSets = v => Math.min(WOPLAN.MAX_SETS, Math.max(1, Math.round(+v) || WOPLAN.DEF_SETS));
const goClampReps = v => { const n = Math.round(+v); return n >= 1 ? Math.min(999, n) : 0; };   // 0 = 목표 없음(자유 카운트)
const goClampKg = v => { const k = Math.round((+v || 0) * 10) / 10; return k > 0 ? Math.min(500, k) : 0; };
const goItemOf = id => G.items.find(x => x.id === id) || null;
/* 줄 하나 — key = 홈 기록 이름(자세를 고르면 「운동 · 자세」), ex · form = 이 앱 운동 · 자세(있으면 카메라) */
function goMake(key, o){
  key = woN(key); const R = o.ex ? { e: exOf(o.ex), form: o.form || "" } : rowOf(key);
  return { id: uid(), key, ex: R.e ? R.e.name : "", form: R.e ? R.form || "" : "", sets: goClampSets(o.sets), reps: goClampReps(o.reps), kg: goClampKg(o.kg) };
}
function goPose(it){ if (it.ex && exOf(it.ex)) return { e: exOf(it.ex), form: it.form || "" }; const R = rowOf(it.key); return { e: R.e, form: R.form || "" }; }
const goDoneOf = id => ((G.run && G.run.done[id]) || []);
const goHabit = it => { const P = goPose(it); return RTN.matchPose(RT_LIST, P.e ? P.e.name : it.key)[0] || null; };   // 오늘 「세트 체크」와 같은 짝 — 운동으로 맞춘다
const goSum = it => `${it.sets}세트 × ${it.reps ? it.reps + "회" : "자유"}${it.kg ? " · " + WOLOG.kgStr(it.kg) + "kg" : ""}`;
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
function goRepChips(it, rc){ const a = WOLOG.repsFor(rc ? rc.rep : undefined, goHi(it.key)); if (it.reps && !a.includes(it.reps)) { a.push(it.reps); a.sort((x, y) => x - y); } return a; }
function goKgChips(it, rc){ const a = WOLOG.kgsFor(it.kg); if (rc && rc.kg > 0 && !a.includes(rc.kg)) { a.push(rc.kg); a.sort((x, y) => x - y); } return a; }   // 지금 무게 · 지난 무게(소수 그대로)도 칩으로
const goMd = d => d === dayKey() ? "오늘" : (+d.slice(5, 7)) + "/" + (+d.slice(8, 10));
const goSetTxt = (kg, rep) => (kg ? WOLOG.kgStr(kg) + "kg × " : "맨몸 × ") + rep + "회";

/* ── 목록 원본 ── */
async function goLoadLists(){
  if (!db) return;
  try { GO_LISTS = WOPLAN.list(await freshDoc("marks/woplans"), woN); GO_LERR = false; } catch (e) { GO_LERR = true; }
  if (route().v === "go") safeRender();
}
function goSources(){
  const S = [], p = woPlanNow(), es = woEntriesNow().filter(e => e.raw == null), seen = {};
  if (p) S.push({ k: "plan", lab: "📋 홈 오늘 계획", n: p.items.length, name: p.name || "오늘 계획",
    items: () => p.items.map(x => { const it = extraOf(x.ex); return goMake(x.ex, { sets: x.sets, reps: x.reps || (it && it.reps) || 0, kg: x.kg || goKgOf(woN(x.ex)) }); }) });
  const done = []; es.forEach(e => { if (!seen[e.ex]) { seen[e.ex] = []; done.push(e.ex); } seen[e.ex].push(e); });
  if (done.length) S.push({ k: "today", lab: "☀︎ 오늘 한 운동", n: done.length, name: "오늘 한 운동",
    items: () => done.map(k => { const L = seen[k], z = L[L.length - 1], lr = WOLOG.runOf(z) ? z.run[z.run.length - 1] : z; return goMake(k, { sets: L.length, reps: +lr.rep || 0, kg: +lr.kg || 0 }); }) });
  (GO_LISTS || []).forEach(r => S.push({ k: "r:" + r.id, lab: "🗂 " + r.name, n: r.items.length, name: r.name, src: r.id,
    items: () => r.items.map(x => goMake(x.ex, { sets: x.sets, reps: x.reps || 0, kg: x.kg || goKgOf(woN(x.ex)) })) }));
  return S;
}
function goUse(k){
  const s = goSources().find(x => x.k === k); if (!s) return;
  if (G.run && !confirm("세는 중인 세션을 끝내고 이 목록으로 바꿀까요? 이미 완료한 세트 기록은 그대로 남아요.")) return;
  const back = JSON.stringify(G), it = s.items().slice(0, WOPLAN.MAX_ITEMS);
  G.items = it; G.name = s.name; G.src = s.src || ""; G.run = null; G.view = ""; GO_PANEL = ""; GO_OPEN = ""; goSave(); render();
  toast(`「${s.name}」 ${it.length}개를 목록에 담았어요 — 원본은 그대로예요`, () => { G = JSON.parse(back); goSave(); render(); });
}
function goAdd(L){
  let n = 0, dup = 0;
  L.forEach(x => { if (G.items.length >= WOPLAN.MAX_ITEMS) return; if (G.items.some(y => y.key === x.key)) { dup++; return; } G.items.push(x); n++; });
  goSave(); render();
  toast(n ? `${n}개 담았어요${dup ? ` · 이미 있는 ${dup}개는 뺐어요` : ""} — 기록은 「세트 완료」 때만 생겨요` : dup ? "이미 목록에 있어요." : `목록은 ${WOPLAN.MAX_ITEMS}개까지예요.`);
  return n;
}
/* 내 루틴으로 저장 — marks/woplans 를 서버에서 바로 읽고(못 읽으면 안 씀) 그 줄만 넣거나 같은 이름 줄을 바꾼다 */
async function goSaveList(){
  const inp = document.getElementById("go-name"), name = WOPLAN.clean(inp ? inp.value : G.name);
  if (!G.items.length) { toast("담은 운동이 없어요."); return; }
  if (!name) { toast("루틴 이름을 써 주세요."); if (inp) inp.focus(); return; }
  if (!db) { toast("로그인해야 Brainy 홈 내 루틴에 저장돼요."); return; }
  let L;
  try { L = WOPLAN.list(await freshDoc("marks/woplans"), woN); } catch (e) { toast("내 루틴 목록을 못 읽어서 저장하지 않았어요 — 잠시 뒤 다시 눌러 주세요."); return; }
  const its = WOPLAN.items(G.items.map(x => ({ ex: x.key, sets: x.sets, reps: x.reps, kg: x.kg }))), at = new Date().toISOString();
  const i = L.findIndex(r => WOPLAN.nameTaken([r], name, ""));
  if (i >= 0 && !confirm(`「${L[i].name}」 루틴을 지금 목록(${its.length}개)으로 바꿀까요?`)) return;
  if (i < 0 && L.length >= 50) { toast("내 루틴은 50개까지예요 — 안 쓰는 루틴을 홈에서 지워 주세요."); return; }
  const prev = L.slice(), item = i >= 0 ? Object.assign({}, L[i], { name, items: its, at }) : { id: WOPLAN.newId(L), name, items: its, at };
  if (i >= 0) L[i] = item; else L.push(item);
  GO_BUSY = true; render();
  try { await db.doc("marks/woplans").set(WOPLAN.toDoc(L)); }
  catch (e) { GO_BUSY = false; render(); toast("내 루틴을 저장하지 못했어요. 연결을 확인해 주세요."); return; }
  GO_BUSY = false; GO_LISTS = L; G.name = name; G.src = item.id; goSave(); render();
  toast(i >= 0 ? `「${name}」 루틴을 바꿨어요 — Brainy 홈 루틴에도 같아요` : `「${name}」 내 루틴으로 저장했어요 — Brainy 홈 루틴에도 떠요`, () => goPutLists(prev, "되돌렸어요"));
}
async function goPutLists(L, msg){
  try { await db.doc("marks/woplans").set(WOPLAN.toDoc(L)); GO_LISTS = L; if (!L.some(r => r.id === G.src)) G.src = ""; goSave(); render(); toast(msg); }
  catch (e) { toast("저장하지 못했어요. 연결을 확인해 주세요."); }
}
async function goDelList(){
  const cur = (GO_LISTS || []).find(r => r.id === G.src); if (!cur || !db) return;
  if (!confirm(`「${cur.name}」 루틴을 내 루틴에서 지울까요? Brainy 홈 루틴 목록에서도 빠져요. 지금 담은 목록과 지난 기록은 그대로예요.`)) return;
  let L; try { L = WOPLAN.list(await freshDoc("marks/woplans"), woN); } catch (e) { toast("내 루틴 목록을 못 읽어서 지우지 않았어요."); return; }
  const prev = L.slice(); L = L.filter(r => r.id !== cur.id);
  try { await db.doc("marks/woplans").set(WOPLAN.toDoc(L)); } catch (e) { toast("지우지 못했어요. 연결을 확인해 주세요."); return; }
  GO_LISTS = L; G.src = ""; goSave(); render();
  toast(`「${cur.name}」 루틴을 지웠어요`, () => goPutLists(prev, "되돌렸어요"));
}

/* ── 목록 고치기 (세는 중에도) ── */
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
  else if (op === "sets") it.sets = goClampSets(it.sets + d);
  else if (op === "reps") it.reps = goClampReps(it.reps + d);
  else if (op === "kg") it.kg = goClampKg(it.kg + d);
  else if (op === "repsSet") it.reps = goClampReps(d);   // 0 = 자유
  else if (op === "kgSet") it.kg = goClampKg(d);
  else if (op === "recent") {   // 목표를 그 줄 최근 세트로 — 목록(사본)만 바뀌고 기록은 안 생긴다
    const rc = goRecent(it.key); if (!rc) return;
    const was = { reps: it.reps, kg: it.kg }; it.reps = goClampReps(rc.rep); it.kg = goClampKg(rc.kg); goSave(); render();
    toast(`「${it.key}」 목표를 ${goMd(rc.d)} 기록 ${goSetTxt(it.kg, it.reps)}로 — 기록은 「세트 완료」 때만 생겨요`, () => { it.reps = was.reps; it.kg = was.kg; goSave(); render(); }); return;
  }
  goSave(); render();
}

/* ── 세기 ── */
/* 다음에 셀 줄 — id 의 남은 세트 → 그 뒤 줄 → 앞 줄(남은 세트가 있는 것). 없으면 null */
function goNext(id){
  const I = G.items, k = id ? I.findIndex(x => x.id === id) : -1, left = x => goDoneOf(x.id).length < x.sets;
  if (k >= 0 && left(I[k])) return I[k].id;
  for (let j = 1; j <= I.length; j++) { const x = I[(Math.max(k, -1) + j + I.length) % I.length]; if (x && x.id !== id && left(x)) return x.id; }
  return null;
}
function goMove(id){ const r = G.run; r.cur = id; r.count = 0; r.cam = []; r.phase = "count"; r.restEnd = 0; r.rang = 0; }
function goStart(){
  if (!G.items.length) { toast("먼저 목록을 담아 주세요."); return; }
  G.run = { at: new Date().toISOString(), cur: "", count: 0, cam: [], done: {}, hist: [], phase: "count", restEnd: 0, next: null, pend: null };
  G.date = dayKey(); G.view = ""; goMove(goNext(null) || G.items[0].id); goSave(); window.scrollTo(0, 0); render();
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
/* 같은 세트 — 오늘 그 줄 마지막 세트(없으면 지난 기록)의 무게 · 횟수를 지금 세트에 불러오기만. 기록은 「세트 완료」 */
function goRepeat(){
  const r = G.run, it = r && goItemOf(r.cur); if (!it || r.phase !== "count" || r.pend) return;
  const rc = goRecent(it.key); if (!rc) return;
  const was = { kg: it.kg, count: r.count, cam: r.cam.slice() };
  it.kg = goClampKg(rc.kg); r.count = Math.min(999, rc.rep); if (r.cam.length > r.count) r.cam = r.cam.slice(0, r.count);
  goSave(); render();
  toast(`${goSetTxt(it.kg, r.count)}로 맞췄어요 — 「세트 완료」를 눌러야 기록돼요`, () => { const R = G.run; if (!R || R.cur !== it.id || R.phase !== "count") return; it.kg = was.kg; R.count = was.count; R.cam = was.cam; goSave(); render(); });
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
const goHint = (it, n) => it.reps ? (n >= it.reps ? `<b class="ok-t">목표 ${it.reps}회 닿았어요</b> — 더 해도 돼요. 끝나면 「세트 완료」` : `목표까지 ${it.reps - n}회 · 숫자를 누르면 +1`) : "자유 카운트 — 숫자를 누르면 +1";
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
  const r = G.run; if (!r) return;
  if (!goDoneOf(P.id).some(x => x.sid === P.sid)) r.done[P.id] = goDoneOf(P.id).concat([{ sid: P.sid, rep: P.rep, kg: P.kg, at: P.at }]);
  if (!r.hist.some(x => x.sid === P.sid)) r.hist.push({ id: P.id, sid: P.sid, key: P.key, rep: P.rep, kg: P.kg, cam: P.cam.length ? 1 : 0, day: dayKey() });
  r.pend = null; r.count = 0; r.cam = []; r.next = goNext(P.id); r.phase = "rest"; r.restEnd = Date.now() + G.rest * 1000; r.rang = 0;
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
  r.hist.pop(); r.done[h.id] = goDoneOf(h.id).filter(x => x.sid !== h.sid);
  if (goItemOf(h.id)) { goMove(h.id); r.count = h.rep; } else { const nx = goNext(null); if (nx) goMove(nx); else r.phase = "end"; }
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
function goSrcHtml(){
  const S = goSources(), dis = GO_BUSY ? " disabled" : "";
  const wait = !db ? "" : RT_ERR ? `<p class="small muted" role="alert">Brainy 홈 오늘 기록을 못 읽었어요. <button type="button" class="btn sm" data-rtreload="1">다시 읽기</button></p>` : !woReady() ? `<p class="small muted" role="status">홈 오늘 계획을 불러오는 중이에요…</p>` : "";
  const lists = !db ? "" : GO_LERR ? `<p class="small muted">내 루틴 목록을 못 읽었어요. <button type="button" class="btn sm" data-go="lists">다시 읽기</button></p>` : GO_LISTS ? "" : `<p class="small muted" role="status">내 루틴을 불러오는 중이에요…</p>`;
  const F = favForms();
  return `<section class="card go-src"><div class="row"><h2 style="margin:0">🔢 카운팅 — 무엇을 셀까요</h2></div>
    <p class="small muted" style="margin:4px 0 10px">목록을 하나 고르고 「▶ 시작」. 담기만 하면 기록은 안 생기고, 「세트 완료」 때만 Brainy 홈에 들어가요.</p>
    <div class="go-chips">${S.map(s => `<button type="button" class="chip" data-gouse="${esc(s.k)}"${dis}>${esc(s.lab)} <span class="num muted">${s.n}</span></button>`).join("")}
      <button type="button" class="chip${GO_PANEL === "fav" ? " on" : ""}" aria-expanded="${GO_PANEL === "fav"}" data-go="pfav">★ 내 자세에서 고르기 <span class="num muted">${F.length}</span></button>
      <button type="button" class="chip${GO_PANEL === "add" ? " on" : ""}" aria-expanded="${GO_PANEL === "add"}" data-go="padd">＋ 직접 추가</button></div>
    ${wait}${lists}${!S.length && woReady() && GO_LISTS ? `<p class="small muted" style="margin-top:8px">홈 오늘 계획 · 내 루틴이 아직 없어요 — ★ 내 자세나 직접 추가로 담아요.</p>` : ""}
    ${GO_PANEL === "fav" ? goFavPanel(F) : GO_PANEL === "add" ? goAddPanel() : ""}</section>`;
}
function goFavPanel(F){
  if (!F.length) return `<div class="go-panel"><p class="small muted">★ 한 자세가 없어요 — 운동 사전 자세 카드의 ☆ 를 눌러 모아요.</p><div class="btns"><a class="btn sm" href="#ex">📖 운동 사전</a></div></div>`;
  const n = GO_PICK.length;
  return `<div class="go-panel"><div class="row"><b class="small">여러 개 골라 한 번에 담아요</b><span class="sp"></span><button type="button" class="btn sm" data-go="pickall">${n === F.length ? "모두 풀기" : "모두 고르기"}</button></div>
    ${F.map(({ e, f }) => { const k = fkey(e.name, f["이름"]), on = GO_PICK.includes(k), inL = G.items.some(x => x.key === rowKey(e.name, f["이름"]));
      return `<label class="go-pk"><input type="checkbox" data-gopick="${esc(k)}"${on ? " checked" : ""}><span><b>${esc(f["이름"])}</b><small class="muted"> · ${esc(e.name)}${inL ? " · 목록에 있음" : ""}</small></span></label>`; }).join("")}
    <div class="btns"><button type="button" class="btn primary sm" data-go="pickadd"${n ? "" : " disabled"}>고른 ${n}개 담기</button></div></div>`;
}
function goAddPanel(){
  const E = vexs(), e0 = E[0];
  return `<form class="add go-panel" id="go-addf"><label>운동<select id="go-ex">${E.length ? exOptions(e0.name) : ""}<option value="">— 이름 직접 쓰기 —</option></select></label>
    <label>자세<select id="go-form">${e0 ? formOpts(e0) : `<option value="">자세 안 정함</option>`}</select></label>
    <label class="w">또는 이름 직접 (위키에 없는 운동 — 쓰면 이 이름으로)<input id="go-free" type="text" maxlength="40" placeholder="예: 벤치프레스"></label>
    <label>목표 세트<input id="go-sets" type="number" inputmode="numeric" min="1" max="${WOPLAN.MAX_SETS}" value="${WOPLAN.DEF_SETS}"></label>
    <label>목표 횟수 (비우면 자유)<input id="go-reps" type="number" inputmode="numeric" min="1" max="999" placeholder="자유"></label>
    <div class="w"><button type="submit" class="btn primary">＋ 목록에 담기</button></div></form>`;
}
function goRowHtml(it, i){
  const open = GO_OPEN === it.id, d = goDoneOf(it.id).length, run = G.run && G.run.phase !== "end", cur = run && G.run.cur === it.id, id = esc(it.id), n = G.items.length;
  const st = (lab, op, v, mn) => `<div class="wo-num"><span class="small muted go-sl">${lab}</span><button type="button" class="btn sm" data-goed="${op}|${id}|-1"${mn ? " disabled" : ""} aria-label="${esc(it.key)} ${lab} 줄이기">−</button><b class="num go-sv">${v}</b><button type="button" class="btn sm" data-goed="${op}|${id}|1" aria-label="${esc(it.key)} ${lab} 늘리기">＋</button></div>`;
  return `<div class="go-row${cur ? " cur" : ""}"><div class="go-rh"><span class="go-no num">${i + 1}</span><div class="go-rt"><b>${esc(it.key)}</b><small class="muted">${esc(goSum(it))}${G.run ? ` · <span class="${d >= it.sets ? "ok-t" : ""}">${d}/${it.sets} 세트${d >= it.sets ? " ✓" : ""}</span>` : ""}${goPose(it).e ? "" : " · 카메라 없음"}</small></div>
      <div class="go-rb"><button type="button" class="btn sm" data-goed="up|${id}|0"${i ? "" : " disabled"} aria-label="${esc(it.key)} 위로">↑</button><button type="button" class="btn sm" data-goed="down|${id}|0"${i < n - 1 ? "" : " disabled"} aria-label="${esc(it.key)} 아래로">↓</button><button type="button" class="btn sm${open ? " on" : ""}" data-goopen="${id}" aria-expanded="${open}" aria-label="${esc(it.key)} 세트 · 횟수 · 중량 고치기">✏</button><button type="button" class="btn sm" data-goed="del|${id}|0" aria-label="${esc(it.key)} 목록에서 빼기">✕</button></div></div>
    ${open ? goEdHtml(it, st) : ""}</div>`;
}
/* ✏ 목표 고치기 — 홈 「운동」 칸처럼: 횟수 묶음 칩 · ±1 ±5 · 직접, 맨몸 · 무게 칩 · ±1kg · 직접(소수 그대로), 지난 기록으로 한 번에. 목록(사본)만 바뀐다 */
function goEdHtml(it, st){
  const id = esc(it.id), rc = goRecent(it.key), K = esc(it.key);
  const chip = (op, v, on, lab, aria) => `<button type="button" class="chip" data-goed="${op}|${id}|${v}" aria-pressed="${on}"${aria ? ` aria-label="${aria}"` : ""}>${lab}</button>`;
  return `<div class="go-ed">${st("세트", "sets", it.sets, it.sets <= 1)}
    <div class="go-edl"><span class="small muted">목표 횟수 — ${it.reps ? `<b class="num">${it.reps}회</b>` : "<b>자유</b>"}</span>
      <div class="go-q" role="group" aria-label="${K} 목표 횟수">${chip("repsSet", 0, !it.reps, "자유")}${goRepChips(it, rc).map(v => chip("repsSet", v, it.reps === v, v)).join("")}</div>
      <div class="wo-num"><button type="button" class="btn sm" data-goed="reps|${id}|-5"${it.reps ? "" : " disabled"} aria-label="${K} 목표 5회 줄이기">−5</button><button type="button" class="btn sm" data-goed="reps|${id}|-1"${it.reps ? "" : " disabled"} aria-label="${K} 목표 줄이기">−</button><label><input type="number" inputmode="numeric" min="0" max="999" data-goin="reps|${id}" value="${it.reps || ""}" placeholder="자유" aria-label="${K} 목표 횟수 (비우면 자유)">회</label><button type="button" class="btn sm" data-goed="reps|${id}|1" aria-label="${K} 목표 늘리기">＋</button><button type="button" class="btn sm" data-goed="reps|${id}|5" aria-label="${K} 목표 5회 늘리기">+5</button></div></div>
    <div class="go-edl"><span class="small muted">중량 — <b class="num">${it.kg ? WOLOG.kgStr(it.kg) + "kg" : "맨몸"}</b></span>
      <div class="go-q" role="group" aria-label="${K} 중량">${goKgChips(it, rc).map(k => chip("kgSet", k, it.kg === k, k ? WOLOG.kgStr(k) + "kg" : "맨몸")).join("")}</div>
      <div class="wo-num"><button type="button" class="btn sm" data-goed="kg|${id}|-1"${it.kg ? "" : " disabled"} aria-label="${K} 중량 1kg 빼기">−</button><label><input type="number" inputmode="decimal" min="0" max="500" step="any" data-goin="kg|${id}" value="${it.kg ? WOLOG.kgStr(it.kg) : ""}" placeholder="맨몸" aria-label="${K} 중량 kg (맨몸이면 비움)">kg</label><button type="button" class="btn sm" data-goed="kg|${id}|1" aria-label="${K} 중량 1kg 더하기">＋</button></div></div>
    ${rc ? `<button type="button" class="btn sm go-rc" data-goed="recent|${id}|0">📥 지난 기록으로 · ${goMd(rc.d)} ${goSetTxt(rc.kg, rc.rep)}</button>` : `<p class="small muted" style="margin:0">이 줄 이름으로 한 기록이 아직 없어요.</p>`}</div>`;
}
function goListHtml(){
  const L = G.items, cur = (GO_LISTS || []).find(r => r.id === G.src), dis = GO_BUSY ? " disabled" : "";
  return `<section class="card go-list"><div class="row"><h2 style="margin:0">목록 · ${L.length}개</h2><span class="sp"></span>${G.run ? `<button type="button" class="btn sm primary" data-go="back">${G.run.phase === "end" ? "결과 보기" : "▶ 이어서 세기"}</button>` : ""}</div>
    ${L.length ? L.map(goRowHtml).join("") : `<p class="empty">아직 담은 운동이 없어요.<br>위에서 목록을 고르거나 ★ · 직접 추가로 담아요.</p>`}
    ${L.length ? `<div class="go-save"><label class="small muted" for="go-name">이 목록을 내 루틴으로 (Brainy 홈 루틴과 같이 써요)</label>
      <div class="rt-inrow"><input id="go-name" type="text" maxlength="40" placeholder="예: 하체 A" value="${esc(G.name)}"><button type="button" class="btn sm" data-go="savelist"${dis}>💾 저장</button></div>
      ${cur ? `<p class="small muted" style="margin-top:6px">불러온 루틴: 「${esc(cur.name)}」 — 같은 이름으로 저장하면 그 루틴을 바꿔요. <button type="button" class="btn sm" style="color:var(--bad)" data-go="dellist"${dis}>🗑 이 루틴 지우기</button></p>` : ""}</div>` : ""}</section>
    ${L.length && !G.run ? `<div class="go-cta"><button type="button" class="btn primary go-start" data-go="start">▶ 시작 · ${L.length}개 운동 ${L.reduce((a, x) => a + x.sets, 0)}세트</button></div>` : ""}`;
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
      <p class="go-meta">${nx ? `다음: <b>${esc(nx.key)}</b> ${goDoneOf(nx.id).length + 1}/${nx.sets}세트 · ${nx.reps ? "목표 " + nx.reps + "회" : "자유 카운트"}` : "모든 세트를 끝냈어요 🎉"}</p>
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
    <p class="go-meta"><b>${d + 1 > it.sets ? `목표 세트 끝 · ${d + 1}세트째` : `세트 ${d + 1}/${it.sets}`}</b> · ${it.reps ? "목표 " + it.reps + "회" : "자유 카운트"}${hb ? ` · 🔁 ${esc(hb.title)}` : ""}</p>
    ${pend ? `<div class="go-pend" role="alert"><p class="small"><b>저장이 끝났는지 모르는 세트</b> — ${pend.kg ? WOLOG.kgStr(pend.kg) + "kg × " : ""}${pend.rep}회. 다시 저장해도 한 번만 들어가요.</p>
      <div class="btns"><button type="button" class="btn primary" data-go="done"${dis}>↻ 다시 저장</button><button type="button" class="btn sm" data-go="droppend"${dis}>버리기</button></div></div>`
    : `<button type="button" class="go-big" data-go="inc" aria-label="지금 ${r.count}회 — 눌러서 1 더하기"><b class="num" id="go-n">${r.count}</b><small>${it.reps ? "/ " + it.reps + "회" : "회"}</small></button>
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
    ${rc ? `<button type="button" class="btn go-rep" data-go="repeat" title="${esc(goMd(rc.d) + " " + rc.sets.map(x => (x.kg ? WOLOG.kgStr(x.kg) + "kg×" : "") + x.rep).join(" · "))}">↻ ${td ? "같은 세트" : "지난 기록 " + goMd(rc.d)} · ${goSetTxt(rc.kg, rc.rep)}</button>` : ""}`;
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
  const g = t.closest("[data-go]"), ed = t.closest("[data-goed]"), op = t.closest("[data-goopen]"), us = t.closest("[data-gouse]"), pk = t.closest("[data-gopick]");
  if (pk) { const k = pk.dataset.gopick; GO_PICK = GO_PICK.filter(x => x !== k); if (pk.checked) GO_PICK.push(k); const b = document.querySelector('[data-go="pickadd"]'); if (b) { b.disabled = !GO_PICK.length; b.textContent = `고른 ${GO_PICK.length}개 담기`; } return true; }
  if (us) { goUse(us.dataset.gouse); return true; }
  if (op) { GO_OPEN = GO_OPEN === op.dataset.goopen ? "" : op.dataset.goopen; render(); return true; }
  if (ed) { const [o, id, d] = ed.dataset.goed.split("|"); goEdit(o, id, +d); return true; }
  if (!g) return false;
  const [a, v] = g.dataset.go.split("|");
  const R = G.run;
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
  else if (a === "pfav" || a === "padd") { GO_PANEL = GO_PANEL === a.slice(1) ? "" : a.slice(1); render(); }
  else if (a === "pickall") { const F = favForms().map(({ e, f }) => fkey(e.name, f["이름"])); GO_PICK = GO_PICK.length === F.length ? [] : F; render(); }
  else if (a === "pickadd") { const F = favForms().filter(({ e, f }) => GO_PICK.includes(fkey(e.name, f["이름"]))); if (goAdd(F.map(({ e, f }) => goMake(rowKey(e.name, f["이름"]), { ex: e.name, form: f["이름"], sets: WOPLAN.DEF_SETS, reps: 0, kg: goKgOf(rowKey(e.name, f["이름"])) })))) { GO_PICK = []; GO_PANEL = ""; render(); } }
  else if (a === "savelist") goSaveList();
  else if (a === "dellist") goDelList();
  else if (a === "lists") { GO_LERR = false; GO_LISTS = null; render(); goLoadLists(); }
  return true;
}
document.addEventListener("submit", ev => {
  if (ev.target.id !== "go-addf") return; ev.preventDefault();
  const v = id => (document.getElementById(id) || {}).value || "", free = WOPLAN.clean(v("go-free")), ex = v("go-ex"), form = v("go-form");
  const key = free || (ex ? rowKey(ex, form) : "");
  if (!key) { toast("운동을 고르거나 이름을 써 주세요."); return; }
  if (goAdd([goMake(key, { ex: free ? "" : ex, form: free ? "" : form, sets: v("go-sets"), reps: v("go-reps"), kg: goKgOf(woN(key)) })])) { GO_PANEL = ""; render(); }
});
document.addEventListener("change", ev => {
  if (ev.target.id === "go-ex") { const s = document.getElementById("go-form"), e = exOf(ev.target.value); if (s) s.innerHTML = e ? formOpts(e) : `<option value="">자세 안 정함</option>`; }
  if (ev.target.id === "go-kg") { const it = G.run && goItemOf(G.run.cur); if (it) { it.kg = goClampKg(ev.target.value); goSave(); goPaintKg(it); } }
  if (ev.target.id === "go-cnt") { const v = ev.target.value; ev.target.value = ""; if (v !== "") goSetCount(v); }
  const gi = ev.target.dataset && ev.target.dataset.goin;   // ✏ 목표 횟수 · 중량 직접 쓰기 (비우면 자유 · 맨몸)
  if (gi) { const [op, id] = gi.split("|"), it = goItemOf(id); if (!it) return; if (op === "reps") it.reps = goClampReps(ev.target.value); else if (op === "kg") it.kg = goClampKg(ev.target.value); goSave(); safeRender(); }
});
