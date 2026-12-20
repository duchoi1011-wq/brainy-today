/* ───────── 복습 (간격 반복 · 단계별 바로 복습 · 실행 프롬프트 연습) — build.py 가 단어장 스크립트 끝(init 앞)에 끼운다 ─────────
   떠올리기 먼저 → 뒤집기 → 몰랐음 / 헷갈림 / 알았음. 간격은 /memory-check 와 같다 (단계 0:1일 1:3일 2:7일 3:14일 4:30일 5:60일).
   기록은 progress/<id>.srs = {box, due, first, last, n, lapses, log:[{at,r}], pending:[{at,r}]}
   설정(자동 맞춤 · 직접 분량)은 vo.marks/rvset (+ localStorage 캐시) — 서버 첫 읽기 전(rvPrefReady=false)에는 덮어쓰지 않는다.
   단계 시험 (2026-11-13 · 2026-12-20 개편):
   ① 낯섦 → 뜻 보고 단어 맞히기 → ② 만남
   ② 만남 → 맥락(장면) 보고 단어 맞히기 → ③ 소화
   ③ 소화 → 프롬프트 가상 실행 · 실제 도구(T3 · 클로드 코드)로 던지기 → ④ 실행
   ④ 실행 → 실전 프롬프트 실행 복습 또는 빠른 유지 복습. 맥에서 실제 작업에 쓴 게 잡혀도 ④ (vocab_use.py). 단계는 내려가지 않는다. */
const RV_GAP = [1, 3, 7, 14, 30, 60];
const RV_NEW_DEFAULT = 3;
const RV_PREF_KEY = "chewha-vocab-rvpref-v1";
const RV_T3_REPO = "duchoi1011-wq/brainy-handoff";
const RV_T3_MAX = 7500;
let RV_PREF = { auto: true, dueCap: null, freshCap: null, stageCap: null, execCap: null, updatedAt: "" };
let rvPrefReady = false;
const RV = {
  queue: null, i: 0, flipped: false, again: new Set(), stats: { ok: 0, mid: 0, bad: 0 },
  dom: null, counts: {}, drafts: {}, res: null, busy: false, err: "",
  stageRun: 0, execPractice: false, execIds: new Set(), launched: {}, up: 0, prefNote: ""
};
/* 위키 개념 먼저, 그 안에서는 최근에 생기거나 고쳐진 것 먼저 (2026-11-12 동욱). */
const isConcept = t => !!(t && t.wiki);
const conceptFirst = (a, b) => isConcept(b) - isConcept(a);
/* 우선순위 먼저 (2026-12-06 동욱) — 맥(vocab_priority.py)이 붙여 보낸다. */
const priOf = t => (t && t.pri) || 3;
/* 같은 순위 · 같은 이유 안에서는 홈에서 A · B 로 정한 일(tk)에 나오는 말 먼저 (2026-12-19 동욱).
   날짜가 있는 복습(오늘 복습 · 밀린 복습)은 순위 · 이유 · 빈도 → 밀린 날짜 → 그다음에만 A · B (rvStart). */
let VPRIO = null;
const linkFirst = (a, b) => NX.linkTier(VPRIO, a.tk) - NX.linkTier(VPRIO, b.tk);
const priBase = (a, b) => priOf(a) - priOf(b) || (b.pw || 0) - (a.pw || 0) || (b.hot || 0) - (a.hot || 0);
const priFirst = (a, b) => priOf(a) - priOf(b) || (b.pw || 0) - (a.pw || 0) || linkFirst(a, b) || (b.hot || 0) - (a.hot || 0);
const WHY = { "물어봄": "내가 대화에서 「뭐야?」 하고 물어본 말", "일하며 나옴": "Brainy가 일하다 쉬운 말로 풀어 준 말", "곧 나옴": "실습 앱 다음 칸에 나올 말 — 미리 익혀 두기", "열린 일": "지금 열린 태스크에 나오는 말", "자주 들음": "최근 2주 Brainy 답에 자주 나오는데 나는 안 쓰는 말" };
const WHY_ORDER = Object.keys(WHY);
const whyOf = t => priOf(t) < 3 && WHY[t.why] ? t.why : "";
const soonAt = t => (t.soon || t.why === "곧 나옴") && t.ep ? String(t.ep).replace(/^강의 실습 · /, "") : "";
const priTag = t => { const w = whyOf(t); return w ? `<span class="pill why${priOf(t)}" title="${esc(WHY[w])}${soonAt(t) ? " · " + esc(soonAt(t)) : ""}">${esc(w)}</span>` : ""; };
const newerFirst = (a, b) => String(b.at || "").localeCompare(String(a.at || ""));
const isFresh = t => !!(t && t.at && t.at >= kday(-14));
const rvStep = id => lv(id) >= 4 ? 0 : lv(id);   /* 1 뜻 보고 맞히기 · 2 맥락 보고 맞히기 · 3 실행 프롬프트 · 0 ④ 실행 */
const rvIsExec = id => { const L = lv(id); return L === 3 || (L === 4 && (RV.execPractice || RV.execIds.has(id))); };
const kday = (off = 0) => { const d = new Date(Date.now() + 9 * 3600e3 + off * 86400e3); return d.toISOString().slice(0, 10); };
const kdayOf = iso => { const ms = Date.parse(iso); return ms ? new Date(ms + 9 * 3600e3).toISOString().slice(0, 10) : ""; };
const vaultSrs = t => (t.stage !== undefined && t.stage !== "" && t.due) ? { box: Math.max(0, Math.min(5, parseInt(t.stage, 10) || 0)), due: t.due } : null;

function srsOf(id){
  const p = prog[id]?.srs, v = vaultSrs(BYID[id] || {});
  if (!p || !v || (p.pending || []).length || (p.last && Date.now() - Date.parse(p.last) < 600e3)) return p || v || null;
  return { ...p, box: v.box, due: v.due };
}
const isNewCard = id => !srsOf(id);
const rvReady = () => ALL.length > 0 && mode !== "loading";

/* ── 복습 분량 설정(자동 맞춤 + 사용자 조율) ── */
const rvNum = (v, min, max) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
function applyRvPref(v){
  if (!v || typeof v !== "object") return;
  RV_PREF = {
    auto: v.auto !== false,
    dueCap: rvNum(v.dueCap, 0, 500),
    freshCap: rvNum(v.freshCap, 0, 500),
    stageCap: rvNum(v.stageCap, 1, 100),
    execCap: rvNum(v.execCap, 1, 50),
    updatedAt: String(v.updatedAt || "")
  };
  try { localStorage.setItem(RV_PREF_KEY, JSON.stringify(RV_PREF)); } catch (e) {}
}
function loadRvPrefLocal(){
  try {
    const raw = JSON.parse(localStorage.getItem(RV_PREF_KEY) || "null");
    if (raw) applyRvPref(raw);
  } catch (e) {}
}
function saveRvPref(patch){
  const next = { ...RV_PREF, ...patch, updatedAt: nowIso() };
  applyRvPref(next);
  RV.counts = {};
  RV.prefNote = "";
  if (mode === "db" && db) {
    if (!rvPrefReady) {
      RV.prefNote = "설정을 아직 불러오는 중이라 이 기기에만 먼저 적용했어요.";
      render();
      return;
    }
    db.doc("vo.marks/rvset").set(RV_PREF).catch(() => {
      RV.prefNote = "설정을 서버에 저장하지 못했어요. 이 기기에는 적용돼 있어요.";
      render();
    });
  }
  render();
}

/* 최근 14일 실제 학습량(복습 + 승급 기록)을 세어 부담 없는 하루 추천 분량을 계산한다 */
function rvPace(){
  const since = kday(-13), today = kday();
  const collect = filterIds => {
    const revByDay = {}, newByDay = {}, seenKey = new Set();
    const mark = (id, day) => {
      if (!day || day < since || day > today) return;
      const k = id + "|" + day;
      if (seenKey.has(k)) return;
      seenKey.add(k);
      revByDay[day] = (revByDay[day] || 0) + 1;
    };
    for (const [id, p] of Object.entries(prog || {})) {
      if (!p || !BYID[id] || (filterIds && !filterIds.has(id))) continue;
      const s = p.srs;
      if (s?.first && s.first >= since && s.first <= today) newByDay[s.first] = (newByDay[s.first] || 0) + 1;
      if (Array.isArray(s?.log)) s.log.forEach(x => mark(id, kdayOf(x?.at)));
      if (Array.isArray(p.history)) p.history.forEach(x => mark(id, kdayOf(x?.at)));
      if (p.lastSeen) mark(id, kdayOf(p.lastSeen));
    }
    const days = Object.keys(revByDay);
    const totalRev = days.reduce((sum, d) => sum + revByDay[d], 0);
    const newDays = Object.keys(newByDay);
    const totalNew = newDays.reduce((sum, d) => sum + newByDay[d], 0);
    return {
      activeDays: days.length,
      avgRev: days.length ? Math.round(totalRev / days.length) : 0,
      avgNew: newDays.length ? Math.round(totalNew / newDays.length) : 0,
      todayRev: revByDay[today] || 0,
      todayNew: newByDay[today] || 0
    };
  };
  const domIds = new Set(TERMS.map(t => t.id));
  const domStats = collect(domIds);
  const allStats = domStats.activeDays >= 2 ? domStats : collect(null);
  const totalDue = TERMS.filter(t => { const s = srsOf(t.id); return s && s.due <= today; }).length;
  let dueCap, freshCap, stageCap, execCap, basis;
  if (allStats.activeDays === 0) {
    dueCap = 8; freshCap = RV_NEW_DEFAULT; stageCap = 6; execCap = 3;
    basis = "최근 14일 복습 기록이 적어 가벼운 기본량(복습 8 · 새 단어 3)으로 맞췄어요.";
  } else {
    dueCap = Math.max(5, Math.min(25, Math.round(allStats.avgRev * 1.1)));
    const heavy = totalDue > dueCap * 1.5;
    freshCap = heavy
      ? Math.max(1, Math.min(2, Math.round((allStats.avgNew || 2) * 0.6)))
      : Math.max(2, Math.min(5, Math.round(allStats.avgNew || Math.max(2, allStats.avgRev * 0.35))));
    stageCap = Math.max(5, Math.min(10, Math.round(Math.max(5, allStats.avgRev * 0.8))));
    execCap = Math.max(2, Math.min(5, Math.round(Math.max(3, allStats.avgRev * 0.4))));
    basis = `최근 14일 중 ${allStats.activeDays}일 학습(하루 평균 ${allStats.avgRev}장) 기준으로 자동 지정했어요.${heavy ? " 밀린 복습이 많아 새 단어는 줄였어요." : ""}`;
  }
  return { ...allStats, todayRev: domStats.todayRev, todayNew: domStats.todayNew, totalDue, dueCap, freshCap, stageCap, execCap, basis };
}
function rvCaps(pace = rvPace()){
  if (RV_PREF.auto !== false) return { dueCap: pace.dueCap, freshCap: pace.freshCap, stageCap: pace.stageCap, execCap: pace.execCap, auto: true };
  return {
    dueCap: RV_PREF.dueCap ?? pace.dueCap,
    freshCap: RV_PREF.freshCap ?? pace.freshCap,
    stageCap: RV_PREF.stageCap ?? pace.stageCap,
    execCap: RV_PREF.execCap ?? pace.execCap,
    auto: false
  };
}

function rvScope(){
  const q = new URLSearchParams(location.hash.split("?")[1]);
  const field = q.get("field"), stage = Number(q.get("stage")), priority = q.get("priority");
  return {
    field: CATS.includes(field) ? field : "",
    stage: LV[stage] ? stage : 0,
    priority: ["soon", "work"].includes(priority) ? priority : "",
    early: q.has("early"),
    go: q.get("go") || ""
  };
}
function rvLink(scope = {}){
  const clean = { field: scope.field || "", stage: scope.stage || 0, priority: scope.priority || "", early: scope.early ? "1" : "" };
  const q = new URLSearchParams(Object.entries(clean).filter(([, value]) => value));
  return "#review" + (q.size ? "?" + q : "");
}
const rvSeen = new Map();
const rvScopeKey = (scope = rvScope()) => S.domain + rvLink(scope);
function rvPool(scope = rvScope(), omitSeen = true){
  const { field, stage, priority, early } = scope;
  const today = kday(), due = [], fresh = [];
  const seen = early && omitSeen ? rvSeen.get(rvScopeKey(scope)) : null;
  for (const term of TERMS) {
    if (seen?.has(term.id) || field && term.cat !== field || stage && lv(term.id) !== stage ||
        priority && !isPriority(term, priority)) continue;
    const record = srsOf(term.id);
    if (!record) fresh.push(term);
    else if (early || record.due <= today) due.push(term);
  }
  return { due, fresh };
}
function rvTodayPlan(scope = rvScope()){
  const pool = rvPool(scope), pace = rvPace(), caps = rvCaps(pace);
  const key = rvScopeKey(scope), custom = RV.counts[key] || {};
  const defDue = Math.min(pool.due.length, caps.dueCap);
  const defFresh = Math.min(pool.fresh.length, scope.priority ? caps.dueCap + caps.freshCap : caps.freshCap);
  const due = Math.min(pool.due.length, custom.due ?? defDue);
  const fresh = Math.min(pool.fresh.length, custom.fresh ?? defFresh);
  return { pool, pace, caps, due, fresh, total: due + fresh, availDue: pool.due.length, availFresh: pool.fresh.length, availTotal: pool.due.length + pool.fresh.length };
}
/* 단계별 바로 시작 풀 — 선택한 단계의 모든 단어를 모으되, 오늘 복습 차례인 단어를 맨 앞으로 둔다 */
function rvStagePool(stage, scope = rvScope(), omitSeen = true){
  const today = kday(), seenKey = S.domain + "|stage|" + stage + "|" + (scope.field || "") + "|" + (scope.priority || "");
  const seen = omitSeen ? rvSeen.get(seenKey) : null;
  const dueToday = [], rest = [];
  for (const term of TERMS) {
    if (lv(term.id) !== stage) continue;
    if (scope.field && term.cat !== scope.field) continue;
    if (scope.priority && !isPriority(term, scope.priority)) continue;
    if (seen?.has(term.id)) continue;
    const rec = srsOf(term.id);
    if (rec && rec.due <= today) dueToday.push(term);
    else rest.push(term);
  }
  dueToday.sort((a, b) => priBase(a, b) || conceptFirst(a, b) || srsOf(a.id).due.localeCompare(srsOf(b.id).due) || linkFirst(a, b) || srsOf(a.id).box - srsOf(b.id).box);
  rest.sort((a, b) => priFirst(a, b) || conceptFirst(a, b) || newerFirst(a, b) || isCore(b.id) - isCore(a.id));
  return { items: dueToday.concat(rest), dueCount: dueToday.length, seenKey };
}
function rvReset(queue = null){
  Object.assign(RV, {
    queue, i: 0, flipped: false, again: new Set(), stats: { ok: 0, mid: 0, bad: 0 },
    dom: S.domain, route: location.hash, res: null, busy: false, err: "",
    stageRun: 0, execPractice: false, execIds: new Set(), launched: {}, up: 0, direct: 0
  });
}
function rvStart(due, fresh, scope = rvScope(), silent = false){
  const pool = rvPool(scope);
  const scheduled = pool.due
    .sort((a, b) => priBase(a, b) || conceptFirst(a, b) || srsOf(a.id).due.localeCompare(srsOf(b.id).due) || linkFirst(a, b) || srsOf(a.id).box - srsOf(b.id).box);
  const ids = scheduled.slice(0, due).concat(pool.fresh.sort((a, b) => priFirst(a, b) || conceptFirst(a, b) || newerFirst(a, b) || isCore(b.id) - isCore(a.id)).slice(0, fresh)).map(t => t.id);
  if (ids.length) {
    rvReset(ids);
    RV.route = location.hash;
  }
  if (!silent) {
    render();
    window.scrollTo(0, 0);
    if (ids.length) document.getElementById("rv-progress")?.focus({ preventScroll: true });
  }
  return ids.length;
}
function rvQuickStart(modeOrN, silent = false){
  const scope = rvScope(), plan = rvTodayPlan(scope);
  if (modeOrN === "early") {
    const nextScope = { ...scope, early: true };
    history.replaceState(null, "", rvLink(nextScope));
    const p2 = rvTodayPlan(nextScope);
    return rvStart(p2.due, p2.fresh, nextScope, silent);
  }
  if (modeOrN === "all") return rvStart(plan.availDue, plan.availFresh, scope, silent);
  if (modeOrN === "dueall") return rvStart(plan.availDue, plan.fresh, scope, silent);
  if (typeof modeOrN === "number" && modeOrN > 0) {
    const takeDue = Math.min(plan.availDue, modeOrN);
    const takeFresh = Math.min(plan.availFresh, Math.max(0, modeOrN - takeDue));
    return rvStart(takeDue, takeFresh, scope, silent);
  }
  return rvStart(plan.due, plan.fresh, scope, silent);
}
function rvStageQuickStart(stage, silent = false){
  const scope = rvScope(), caps = rvCaps();
  let sp = rvStagePool(stage, scope, true);
  if (!sp.items.length) {
    rvSeen.delete(sp.seenKey);
    sp = rvStagePool(stage, scope, false);
  }
  if (!sp.items.length) return 0;
  const limit = stage >= 3 ? caps.execCap : caps.stageCap;
  const ids = sp.items.slice(0, limit).map(t => t.id);
  rvReset(ids);
  RV.stageRun = stage;
  RV.execPractice = stage === 4;
  RV.stageSeenKey = sp.seenKey;
  RV.route = location.hash;
  if (!silent) {
    render();
    window.scrollTo(0, 0);
    document.getElementById("rv-progress")?.focus({ preventScroll: true });
  }
  return ids.length;
}

/* 방향: 새 단어는 용어→뜻(알아보기), 한 번 넘긴 단어는 장면→용어(꺼내기)와 번갈아 */
function rvDir(t){
  const s = srsOf(t.id), c = CTX[t.id];
  if (!s || !c?.scene) return "recog";
  return ((s.box || 0) + hash(t.id + kday())) % 2 ? "recall" : "recog";
}
function rvNext(box){ return RV_GAP[Math.min(5, Math.max(0, box))]; }
/* 시험 없이 한 단계 올리기 (2026-12-20 동욱 「복습에서도 굳이 시험 … 시험이나 복습에서도 단어의 단계 그냥 올리게」) — 빠른 복습 · 복습·단계 시험 카드 · 명령 시험이 같이 쓴다.
   저장은 save() 그대로(④ 상한 · 단계 이력 · 승급 수). 복습 간격(srs)과 채점 수(알았음·몰랐음)는 건드리지 않는다.
   누른 단추가 본 단계(seen)와 지금 단계가 다르면(이미 올라감) 아무것도 안 하고, 올린 뒤 0.6초는 다음 카드의 같은 자리 단추를 막는다 — 두 번 눌러 다음 단어까지 올리지 않게.
   서버 먼저 · 버전 맞춰 쓰기(BRAINY.read → put, 2026-12-20 검수): 서버 단계가 본 단계와 같을 때만 그 서버 값(복습 간격 · 이력 · 다른 기기 고침)에 한 단계만 얹고,
   서버에 들어간 뒤에만 「올렸어요」 · 승급 수 · 다음 카드로 간다. 실패 · 다른 곳에서 바뀜이면 단계 그대로(다시 눌러도 두 단계 건너뛰지 않음). 기다리는 동안 그 단어 단추는 잠근다.
   돌려주는 값: Promise<올린 단계 | 0> */
let voUpAt = 0;
const voUpBusy = new Set();
async function voUp(id, seen, how){
  const t = BYID[id], L = lv(id);
  if (!t || L >= 4 || (seen !== undefined && seen !== "" && +seen !== L) || voUpBusy.size || Date.now() - voUpAt < 600) return 0;
  voUpAt = Date.now();
  const tag = "바로 올림 (시험 없이)" + (how ? " · " + how : "");
  if (!(mode === "db" && db && window.BRAINY?.read && window.BRAINY?.put)) {   /* 이 기기에만 저장하는 때(로그인 없음) — 예전처럼 */
    if (mode === "db") { toast("지금은 저장할 수 없어요 — 연결을 확인하고 다시 눌러 주세요"); return 0; }
    save(id, { level: L + 1, fuzzy: false }, tag); toast(`「${t.term}」 ${L + 1} ${ro(LV[L + 1])} 올렸어요 — 시험 없이`); return L + 1;
  }
  voUpBusy.add(id); render();
  try {
    await (chains[id] || Promise.resolve()).catch(() => {});   /* 이 화면이 막 보낸 채점 저장이 먼저 들어가게 */
    const { data, at } = await window.BRAINY.read("progress/" + id), cur = data || {}, sv = Math.min(4, Math.max(1, +cur.level || 1));
    if (sv !== L) { toast(`「${t.term}」은 다른 곳에서 이미 ${sv} ${LV[sv]} 단계예요 — 이번엔 올리지 않았어요`); return 0; }
    const now = nowIso(), next = { ...cur, level: L + 1, fuzzy: false, term: t.term, cat: t.cat, updatedAt: now,
      history: [ ...(Array.isArray(cur.history) ? cur.history : []), { at: now, level: L + 1, how: tag } ].slice(-10) };
    await window.BRAINY.put("progress/" + id, next, at);
    prog = { ...prog, [id]: next };
    toast(`「${t.term}」 ${L + 1} ${ro(LV[L + 1])} 올렸어요 — 시험 없이`);
    return L + 1;
  } catch (e) {
    toast(e?.code === "conflict" ? `「${t.term}」 단계가 다른 곳에서 방금 바뀌어 올리지 않았어요 — 지금 단계를 보고 다시 눌러 주세요`
      : `「${t.term}」 단계를 못 올렸어요 (${e?.code || "연결 확인"}) — 단계는 그대로예요. 잠시 뒤 다시 눌러 주세요`);
    return 0;
  } finally { voUpBusy.delete(id); render(); }
}
const voUpBtn = (t, attr, label) => lv(t.id) < 4 ? `<button type="button" class="btn vo-up" ${attr}="${esc(t.id)}" data-seen="${lv(t.id)}" aria-label="「${esc(t.term)}」 시험 없이 ${lv(t.id) + 1} ${esc(LV[lv(t.id) + 1])} 단계로 올리기"${voUpBusy.size ? " disabled" : ""}>▲ ${voUpBusy.has(t.id) ? "올리는 중…" : label || `${lv(t.id) + 1} ${LV[lv(t.id) + 1]} 올리기`}</button>` : "";
function rvPreview(t){
  const s = srsOf(t.id) || { box: -1 };
  const ok = Math.min(5, (s.box ?? -1) + 1), mid = Math.max(0, s.box ?? 0);
  return { bad: "내일", mid: (Math.max(1, Math.floor(rvNext(mid) / 2))) + "일 뒤", ok: RV.again.has(t.id) ? "내일" : rvNext(ok) + "일 뒤" };
}
function rvGrade(r, viaOverride = ""){
  const id = RV.queue[RV.i], t = BYID[id]; if (!t) return;
  if (voUpBusy.has(id)) { toast(`「${t.term}」 단계를 올리는 중이에요 — 끝난 뒤 다시 채점해 주세요`); return; }   /* 바로 올리기와 채점이 같은 단어를 동시에 저장하지 않게 */
  const now = nowIso(), today = kday();
  const s0 = srsOf(id) || { box: -1 }, wasNew = !srsOf(id);
  const s = { n: 0, lapses: 0, log: [], pending: [], ...(prog[id]?.srs || {}), box: s0.box ?? -1, due: s0.due };
  if (s.box < 0) s.box = 0;
  if (!s.first && wasNew) s.first = today;
  if (r === "ok" && RV.again.has(id)) { s.box = 0; s.due = kday(1); RV.stats.ok++; }
  else if (r === "ok") { s.box = Math.min(5, (s0.box ?? -1) + 1); s.due = kday(rvNext(s.box)); RV.stats.ok++; }
  else if (r === "mid") { s.box = Math.max(0, s0.box ?? 0); s.due = kday(Math.max(1, Math.floor(rvNext(s.box) / 2))); RV.stats.mid++; }
  else { s.box = 0; s.due = kday(1); s.lapses = (s.lapses || 0) + 1; RV.stats.bad++; if (!RV.again.has(id)) { RV.again.add(id); RV.queue.splice(Math.min(RV.queue.length, RV.i + 4), 0, id); } }
  s.n = (s.n || 0) + 1; s.last = now;
  s.log = [...(s.log || []), { at: now, r }].slice(-30);
  if (t.cat === "영어 단어") s.pending = [...(s.pending || []), { at: now, r, box: s.box, due: s.due }];
  const patch = { srs: s, lastSeen: now, seen: (prog[id]?.seen || 0) + 1 };
  const step = rvStep(id), execMode = rvIsExec(id);
  let how = r === "ok" ? "복습: 떠올림" : r === "mid" ? "복습: 헷갈림" : "복습: 몰랐음";
  if (r === "ok") {
    patch.fuzzy = false;
    const launched = RV.launched[id];
    const byLabel = viaOverride || (launched ? launched.via + " 실행" : (RV.res?.id === id && !RV.res.self ? "가상 실행" : "직접 실행"));
    if (step === 1) { patch.level = 2; how = "시험 통과: 뜻 보고 맞힘"; RV.up = (RV.up || 0) + 1; }
    else if (step === 2) { patch.level = 3; how = "시험 통과: 맥락 보고 맞힘"; RV.up = (RV.up || 0) + 1; }
    else if (step === 3) {
      patch.level = 4;
      patch.cmd = { text: (RV.drafts[id] || "").trim(), at: now, by: byLabel };
      how = "시험 통과: 프롬프트 실행 (" + byLabel + ")";
      RV.up = (RV.up || 0) + 1;
    } else if (execMode) {
      patch.cmd = { text: (RV.drafts[id] || "").trim(), at: now, by: byLabel };
      how = "실행 복습 완료 (" + byLabel + ")";
    }
  } else if (r === "bad") patch.fuzzy = true;
  if (RV.stageRun && RV.stageSeenKey) {
    if (!rvSeen.has(RV.stageSeenKey)) rvSeen.set(RV.stageSeenKey, new Set());
    rvSeen.get(RV.stageSeenKey).add(id);
  } else if (RV.mode !== "stage" && rvScope().early) {
    const key = rvScopeKey();
    if (!rvSeen.has(key)) rvSeen.set(key, new Set());
    rvSeen.get(key).add(id);
  }
  RV.i++; RV.flipped = false; RV.res = null; RV.err = "";
  save(id, patch, how);
  (document.getElementById("rv-progress") || document.querySelector("[data-rv=quick]") || document.querySelector("#rv-plan button[type=submit]"))?.focus({ preventScroll: true });
}

/* ── 실행 프롬프트 도구 (가상 실행 · T3 Code · 클로드 코드 · 복사) ── */
function rvExecPayload(t, txt){
  const body = String(txt || "").trim();
  if (!body) return "";
  const tail = `\n\n(복습 시험 실행 연습 · 핵심 용어: ${t.term} [${fieldLabel(t)}] — 위 요청에 실제로 답하거나 진행해 주고, 용어 쓰임이 어색하면 마지막에 한 줄만 짚어 줘.)`;
  const room = Math.max(200, RV_T3_MAX - tail.length);
  return (body.length > room ? body.slice(0, room) + "…" : body) + tail;
}
function rvT3Href(t, txt, way = "app"){
  const payload = rvExecPayload(t, txt);
  if (!payload) return "";
  const base = way === "web" ? "https://app.t3.codes/new?repo=" : "t3code://new?repo=";
  return base + encodeURIComponent(RV_T3_REPO) + "&prompt=" + encodeURIComponent(payload);
}
function rvSyncExecLinks(id){
  const t = BYID[id]; if (!t) return;
  const txt = (RV.drafts[id] || "").trim(), ready = txt.length >= 6;
  const appA = document.getElementById("rv-t3-app"), webA = document.getElementById("rv-t3-web");
  if (appA) {
    if (ready) { appA.href = rvT3Href(t, txt, "app"); appA.removeAttribute("data-empty"); }
    else { appA.removeAttribute("href"); appA.setAttribute("data-empty", "1"); }
  }
  if (webA) {
    if (ready) { webA.href = rvT3Href(t, txt, "web"); webA.removeAttribute("data-empty"); }
    else { webA.removeAttribute("href"); webA.setAttribute("data-empty", "1"); }
  }
}
function rvExecToolsHtml(t){
  if (t.dom === "외국어 단어장") return "";
  const txt = (RV.drafts[t.id] || "").trim(), ready = txt.length >= 6;
  const launched = RV.launched[t.id];
  const appHref = ready ? rvT3Href(t, txt, "app") : "";
  const webHref = ready ? rvT3Href(t, txt, "web") : "";
  return `<div class="rv-exec-tools" role="group" aria-label="실제 도구로 프롬프트 던져 보기">
    <div class="rv-exec-btns">
      <a id="rv-t3-app" class="btn" data-rv="t3" ${appHref ? `href="${esc(appHref)}"` : 'data-empty="1"'}>🧵 T3로 던지기</a>
      <button type="button" class="btn" data-rv="cc">✦ 클로드 코드</button>
      <button type="button" class="btn ghost" data-rv="copy">📋 복사</button>
    </div>
    ${launched ? `<p class="small" role="status">${launched.via === "T3" ? "T3 초안을 열도록 요청했어요. 보내기로 실행한 뒤 아래 완료를 눌러 주세요." : launched.via === "클로드 코드" ? "클로드 코드 대화창에 프롬프트를 채웠어요. 보내기 뒤 완료를 눌러 주세요." : "프롬프트를 복사했어요. 실행한 뒤 아래 완료를 눌러 주세요."}</p>` : ""}
    <div class="rv-exec-alt">
      ${launched?.via === "T3" ? `<a id="rv-t3-web" class="btn ghost" data-rv="t3web" target="_blank" rel="noopener noreferrer" ${webHref ? `href="${esc(webHref)}"` : 'data-empty="1"'}>🌐 안 열리면 웹 T3</a>` : ""}
      ${!RV.flipped ? `<button type="button" class="btn ${launched ? "primary" : "ghost"}" data-rv="execdone">${launched ? "✓ 실제 실행 완료 (통과)" : "직접 실행했어요 (바로 통과)"}</button>` : ""}
    </div>
  </div>`;
}

/* 3·4단계 — 가상 실행 + 코치 판정. AI 연결이 없으면 예시와 직접 비교 */
function rvCmdPrompt(t, txt){
  if (t.dom === "외국어 단어장") return foreignPrompt(t, txt);
  return `너는 「${fieldLabel(t)}」 단어를 가르치는 코치이자 학습자${learnerTag()}의 AI 작업 파트너다. 학습자가 아래 단어를 넣어 ${isVideo(t) ? "자기 작업(행사·부스 영상)에서 AI에게 내릴 편집 프롬프트" : "자기 일·생활에서 AI에게 시키거나 실제로 할 프롬프트·명령"}를 썼다.

용어: ${t.term}
위키 정의: ${t.def.replace(/`/g, "")}
분야: ${t.cat}
학습자 프롬프트: ${txt}

할 일 두 가지:
1. sim: 이 프롬프트를 실제로 AI에게 던졌을 때 나올 핵심 실행 응답(계획·결과 요약)을 2~3문장으로 구체적으로 시뮬레이션해 보여 줘.
2. 판정:
   - 단어를 뜻에 맞게 썼고, 받는 쪽이 무엇을 할지 알 수 있는 구체적인 프롬프트·명령이면 통과(pass: true).
   - 용어가 여러 개(· 또는 /로 묶임)면 하나 이상을 맞게 쓰면 통과.
   - 용어를 틀린 뜻으로 썼거나, 용어가 없거나, 명령이 아니면 불통과(pass: false).

JSON 하나만 답하라. 한국어 해요체, 짧고 명확하게:
{"pass": true 또는 false, "sim": "실제 AI가 이 프롬프트에 답·실행할 핵심 내용 2~3문장", "good": "잘한 점 한 문장", "fix": "고칠 점 한 문장, 없으면 빈 문자열", "example": "이 용어를 넣은 더 좋은 실전 프롬프트 한 문장"}`;
}
async function rvCheck(){
  const id = RV.queue[RV.i], t = BYID[id]; if (!t || RV.busy) return;
  const txt = (RV.drafts[id] || "").trim();
  if (txt.length < 6) { RV.err = t.dom === "외국어 단어장" ? "단어를 넣어 문장을 하나 써 주세요." : "단어를 넣어 프롬프트를 한 문장 적어 주세요."; render(); document.getElementById("rvTxt")?.focus(); return; }
  RV.err = "";
  if (!sample) { RV.res = { id, self: true }; RV.flipped = true; render(); return; }
  const queue = RV.queue;
  RV.busy = true; render();
  try {
    const r = await sample.json(rvCmdPrompt(t, txt), { modelTier: "quick", cache: false });
    if (RV.queue !== queue) return;
    if (queue[RV.i] !== id) { RV.busy = false; render(); return; }
    RV.res = { id, pass: !!r?.pass, sim: String(r?.sim || ""), good: String(r?.good || ""), fix: String(r?.fix || ""), example: String(r?.example || "") };
    RV.flipped = true;
  } catch (e) {
    if (RV.queue !== queue) return;
    if (queue[RV.i] !== id) { RV.busy = false; render(); return; }
    if (["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"].includes(e?.code)) { sample = null; sampleChecked = true; RV.res = { id, self: true }; RV.flipped = true; }
    else RV.err = e?.code === "rate_limited" ? "요청이 많아요. 잠시 뒤 다시 눌러 주세요." : "가상 실행을 하지 못했어요. 다시 눌러 주세요.";
  }
  RV.busy = false; render();
}

function rvFront(t, dir, step){
  const c = CTX[t.id], fg = t.dom === "외국어 단어장", execMode = rvIsExec(t.id);
  if (step === 1) return `<div class="scene"><span class="lbl">${fg ? "뜻" : "설명"}</span>${rich(t.def)}</div>
    <p class="muted small">어떤 ${fg ? "영어 단어" : "용어"}인지 떠올린 뒤 뒤집어요.</p>`;
  if (step === 2) {
    if (!c?.scene) ensureCtx(t.id);
    return c?.scene ? `<div class="scene"><span class="lbl">이럴 때 써요</span>${esc(c.scene)}</div>
      <p class="muted small">이 상황에 맞는 ${fg ? "영어 단어" : "용어"}를 떠올린 뒤 뒤집어요.</p>`
      : `<div class="scene"><span class="lbl">이럴 때 써요</span>${genBusy.has(t.id) ? "상황을 만드는 중이에요…" : "아직 상황 카드가 없어 뜻으로 대신 봐요."}</div>
      <p class="small">${rich(t.def)}</p><p class="muted small">어떤 ${fg ? "영어 단어" : "용어"}인지 떠올린 뒤 뒤집어요.</p>`;
  }
  if (execMode) return `<h3 style="font-size:24px">${esc(t.term)}</h3>
    ${c?.scene ? `<div class="scene"><span class="lbl">이럴 때 써요</span>${esc(c.scene)}</div>` : ""}
    <p class="small">${fg ? "이 단어를 넣어 내가 실제로 할 말을 영어 한 문장으로 써 보세요." : isVideo(t) ? "이 용어를 넣어 AI에게 시킬 편집 프롬프트를 한 문장으로 써 보세요." : "이 단어를 넣어 AI에게 시킬 프롬프트나 실행 명령을 한 문장으로 써 보세요."}</p>
    ${!RV.flipped ? `<details class="small"><summary class="muted">뜻 · 프롬프트 힌트 보기</summary><div class="stack" style="margin-top:8px"><p class="small">${rich(t.def)}</p>${c?.ask ? `<div class="ly say" style="margin-top:0"><span class="lbl">예시 프롬프트</span>${esc(c.ask)}</div><button type="button" class="btn ghost" data-rv="usehint" style="align-self:flex-start;min-height:36px">이 예시로 채워 다듬기</button>` : ""}</div></details>` : ""}
    ${RV.flipped ? `<p class="small muted">내가 쓴 ${fg ? "문장" : "프롬프트"} · ${esc(RV.drafts[t.id] || "")}</p>`
      : `<textarea id="rvTxt" data-id="${t.id}" style="min-height:76px" placeholder="${fg ? "예: 이 단어를 넣은 짧은 영어 문장" : "예: 이 용어를 넣어 무엇을 어떻게 해 달라는 프롬프트"}">${esc(RV.drafts[t.id] || "")}</textarea>
      ${RV.err ? `<p class="note" role="status">${esc(RV.err)}</p>` : ""}`}`;
  if (dir === "recall") return `<div class="scene"><span class="lbl">${fg ? "이 순간, 영어로" : "이 장면"}</span>${esc(c.scene)}</div>
    ${fg ? `<p class="small muted">뜻 · ${esc(t.def)}</p>` : ""}
    <p class="muted small">${fg ? "어떤 영어 단어를 쓸지" : "어떤 용어인지"} 떠올린 뒤 뒤집어요.</p>`;
  return `<h3 style="font-size:28px">${esc(t.term)}</h3><p class="muted small">뜻을 떠올린 뒤 뒤집어요.</p>`;
}
function rvBack(t, dir, step){
  const c = CTX[t.id] || {}, fg = t.dom === "외국어 단어장", execMode = rvIsExec(t.id), r = RV.res?.id === t.id ? RV.res : null;
  const sim = execMode && r?.sim ? `<div class="rv-sim"><span class="lbl">가상 실행 결과</span><p class="small">${moreText(r.sim)}</p></div>` : "";
  const passTitle = step === 3 ? "통과 · ④ 실행으로 올라가요" : "통과 · 실행 복습 완료!";
  const res = !execMode || !r ? "" : r.self ? `<div class="result fail"><b>예시와 비교해 보세요</b><p class="small">단어를 뜻에 맞게 넣어 ${fg ? "말이 되는 문장" : "무엇을 할지 알 수 있는 프롬프트"}이면 「통과」예요.</p></div>`
    : `<div class="result ${r.pass ? "pass" : "fail"}"><b>${r.pass ? passTitle : "조금만 더"}</b>
      ${r.good ? `<p><span class="muted small">잘한 점</span><br>${esc(r.good)}</p>` : ""}
      ${r.fix ? `<p><span class="muted small">${r.pass ? "더하면 좋은 점" : "고칠 점"}</span><br>${esc(r.fix)}</p>` : ""}
      ${r.example ? `<p><span class="muted small">추천 프롬프트</span><br>${esc(r.example)}</p>${!fg ? `<button type="button" class="btn ghost" data-rv="useex" style="align-self:flex-start;min-height:36px">이 추천 프롬프트로 채우기</button>` : ""}` : ""}</div>`;
  const moreN = Array.isArray(c.more) ? c.more.filter(m => m && m.text).length : 0;
  const aiActive = !!(moreBusy[t.id] || genBusy.has(t.id) || moreErr[t.id] || genErr[t.id] || [...MORE_OPEN].some(k => k.startsWith(t.id + "|")));
  return `${sim}${res}${dir === "recall" || step === 1 || step === 2 ? `<h3 style="font-size:22px">${esc(t.term)}</h3>` : ""}
    <div class="def">${rich(t.def)}</div>
    ${c.ask ? `<div class="ly say" style="margin-top:0"><span class="lbl">${fg ? "이렇게 말해요" : "Claude에게 이렇게"}</span>${esc(c.ask)}</div>` : ""}
    <details class="rv-fold rv-ai-fold" data-cardid="${esc(t.id)}"${aiActive ? " open" : ""}>
      <summary>✨ AI 설명 · 장면 · 더 보기${moreN ? ` (${moreN})` : ""}</summary>
      <div class="stack">
        ${aiHelpHtml(t)}
        ${mnemView(t, true)}
        ${sceneHtml(t)}${ctxLayers(t)}${stageHtml(t)}
      </div>
    </details>`;
}

const RV_STAGE_META = {
  1: { to: "② 만남", how: "뜻 보고 단어 맞히기", sub: "1단계 → 2단계" },
  2: { to: "③ 소화", how: "장면 보고 단어 맞히기", sub: "2단계 → 3단계" },
  3: { to: "④ 실행", how: "프롬프트 가상·실전 실행", sub: "3단계 → 4단계" },
  4: { to: "유지", how: "실전 프롬프트 실행 복습", sub: "4단계 실행 연습" }
};
function rvScopeBadges(scope){
  const tags = [];
  if (scope.field) tags.push("분야: " + scope.field);
  if (scope.priority) tags.push(PRIORITY_LABEL[scope.priority]);
  if (scope.stage) tags.push(scope.stage + "단계 · " + LV[scope.stage]);
  if (scope.early) tags.push("날짜 관계없이");
  return tags;
}

function renderReview(){
  if (RV.dom !== S.domain) { RV.mode = null; rvReset(); }
  if (RV.mode !== "stage" && RV.route !== location.hash) rvReset();
  const current = RV.i;
  while (RV.queue && RV.i < RV.queue.length) {
    const term = BYID[RV.queue[RV.i]];
    if (term && (RV.mode === "stage" || term.dom === S.domain)) break;
    RV.i++;
  }
  if (RV.i !== current) { RV.flipped = false; RV.res = null; RV.busy = false; }
  if (RV.mode === "stage") {
    const from = RV.from, title = from ? `승급 시험 · ${pill(from)} → ${pill(from + 1)}` : "시험 · 단어마다 다음 단계로";
    const top = `<div class="meta" style="margin:2px"><span class="tc">${title}</span><button class="btn ghost" data-rv="stageend" style="padding:6px 12px">그만</button></div>`;
    if (RV.i >= RV.queue.length) return `${top}<section class="card stack"><h3>시험 끝</h3>
      <p>${new Set(RV.queue).size}개 중 <b>${RV.up || 0}개</b>가 다음 단계로 올라갔어요${RV.direct ? ` (시험 없이 바로 올림 ${RV.direct}개)` : ""}.</p>
      <div class="btns"><button class="btn primary" data-rv="stageend">단계별로 돌아가기</button></div></section>`;
    return top + rvCard();
  }
  if (!rvReady()) return statusNote() || `<p class="note">단어를 아직 불러오지 못했어요.</p>`;

  const scope = rvScope();
  /* 홈에서 「오늘의 복습 바로 시작」 또는 「단계 바로 복습」을 눌러 들어오면 한 번에 카드로 진입한다 */
  if (!RV.queue && scope.go) {
    const go = scope.go, st = scope.stage;
    const nextScope = { ...scope, stage: go === "stage" ? 0 : scope.stage, go: "" };
    history.replaceState(null, "", rvLink(nextScope));
    const started = go === "stage" && LV[st] ? rvStageQuickStart(st, true) : rvQuickStart(undefined, true);
    if (started && RV.queue && RV.i < RV.queue.length) return statusNote() + rvCard() + voEditFeed(RV.queue[RV.i]);
  }

  if (RV.queue && RV.i < RV.queue.length) return statusNote() + rvCard() + voEditFeed(RV.queue[RV.i]);

  const plan = rvTodayPlan(scope), { pace, caps } = plan;
  const { ok, mid, bad } = RV.stats;
  const finished = !!RV.queue;
  const tags = rvScopeBadges(scope);
  const doneLine = pace.todayRev ? `오늘 완료 ${pace.todayRev}장` : "";
  const sumParts = [
    caps.auto ? `자동 맞춤(복습 ${caps.dueCap} · 새 단어 ${caps.freshCap} · 단계별 ${caps.stageCap} · 실행 ${caps.execCap})`
      : `직접 설정(복습 ${caps.dueCap} · 새 단어 ${caps.freshCap} · 단계별 ${caps.stageCap} · 실행 ${caps.execCap})`,
    scope.field || "모든 분야",
    scope.priority ? PRIORITY_LABEL[scope.priority] : "",
    scope.early ? "날짜 관계없이" : "오늘 차례"
  ].filter(Boolean).join(" · ");

  const quickChips = [];
  if (plan.total > 5) quickChips.push(`<button type="button" class="chip" data-rv="preset" data-n="5">가볍게 5장</button>`);
  else if (plan.total < 5 && plan.availTotal >= 5) quickChips.push(`<button type="button" class="chip" data-rv="preset" data-n="5">조금 더 5장</button>`);
  if (plan.availDue > plan.due) quickChips.push(`<button type="button" class="chip" data-rv="preset" data-n="dueall">밀린 복습 전체 ${plan.availDue}장</button>`);
  if (plan.availTotal > plan.total && plan.availTotal !== plan.availDue) quickChips.push(`<button type="button" class="chip" data-rv="preset" data-n="all">전체 ${plan.availTotal}장</button>`);

  const stageCards = [1, 2, 3, 4].map(stage => {
    const sp = rvStagePool(stage, scope, false), m = RV_STAGE_META[stage];
    const total = sp.items.length, perRun = Math.min(total, stage >= 3 ? caps.execCap : caps.stageCap);
    return `<button type="button" class="rv-stage-go${stage >= 3 ? " is-exec" : ""}" data-rv="stagego" data-stage="${stage}" ${total ? "" : "disabled"}>
      <span class="rv-st-top">${pill(stage)}<strong>${total}개</strong></span>
      <span class="rv-st-how">${stage < 4 ? `→ ${m.to} · ` : ""}${m.how}</span>
      <span class="rv-st-sub">${total ? `누르면 바로 ${perRun}장 시작${sp.dueCount ? ` (오늘 차례 ${sp.dueCount})` : ""}` : "이 단계 단어가 아직 없어요"}</span>
    </button>`;
  }).join("");

  return `${statusNote()}${voEditFeed()}
    <section class="card stack rv-hero">
      <div class="rv-hero-head">
        <h2>${finished ? "이번 묶음 완료" : "오늘의 복습"}</h2>
        ${doneLine ? `<span class="pill p4">${esc(doneLine)}</span>` : ""}
      </div>
      ${finished ? `<p class="small">채점 결과 · 알았음 <b>${ok}</b> · 헷갈림 <b>${mid}</b> · 몰랐음 <b>${bad}</b>${RV.up ? ` · 단계 승급 <b>${RV.up}개</b>${RV.direct ? ` (바로 올림 ${RV.direct}개)` : ""}` : ""}</p>` : ""}
      ${tags.length ? `<div class="rv-scope-bar"><span class="small">범위 · ${esc(tags.join(" · "))}</span><button type="button" class="btn ghost" data-rv="clearscope" style="min-height:36px;padding:4px 10px">범위 풀기</button></div>` : ""}
      ${plan.total ? `
        <p class="small muted">${caps.auto ? "내 학습량 맞춤" : "직접 설정"} · 복습 <b>${plan.due}</b>장${plan.availDue > plan.due ? ` / ${plan.availDue}` : ""} · 새 단어 <b>${plan.fresh}</b>장${plan.availFresh > plan.fresh ? ` / ${plan.availFresh}` : ""}</p>
        <button type="button" class="btn primary rv-start-btn" data-rv="quick">▶ ${finished ? "다음 묶음 바로 복습" : "오늘의 복습 바로 시작"} · ${plan.total}장</button>
        ${quickChips.length ? `<div class="rv-quick-chips">${quickChips.join("")}</div>` : ""}
      ` : `
        <p class="small muted" role="status">${TERMS.length ? (scope.early ? "이 범위의 단어를 모두 봤어요." : "오늘 차례가 온 복습과 새 단어가 0개예요.") : "이 단어장에 아직 단어가 없어요."}</p>
        ${TERMS.length && !scope.early ? `<button type="button" class="btn primary rv-start-btn" data-rv="quickearly">▶ 날짜 관계없이 바로 복습 시작</button>` : ""}
        ${scope.early && rvSeen.get(rvScopeKey())?.size ? `<button type="button" class="btn primary rv-start-btn" data-rv="revisit">같은 범위 다시 보기</button>` : ""}
      `}
    </section>

    <section class="card stack rv-stage-sec">
      <div class="rv-hero-head">
        <h2>단계별 바로 복습</h2>
        <span class="small muted">누르면 바로 그 단계로 시작해요</span>
      </div>
      <div class="rv-stage-grid">${stageCards}</div>
    </section>

    <details class="card rv-settings">
      <summary>
        <span class="rv-set-top">⚙ 복습 양 · 범위 설정</span>
        <span class="rv-sumline">${esc(sumParts)}</span>
      </summary>
      <div class="stack">
        <div class="rv-pace-box">
          <div class="rv-mode-row" role="group" aria-label="복습 양 방식">
            <button type="button" class="chip${caps.auto ? " on" : ""}" data-rv="prefauto" aria-pressed="${caps.auto}">자동 맞춤 (내 학습량)</button>
            <button type="button" class="chip${caps.auto ? "" : " on"}" data-rv="prefmanual" aria-pressed="${!caps.auto}">직접 설정</button>
          </div>
          <p class="small muted">${esc(pace.basis)}</p>
          ${RV.prefNote ? `<p class="note" role="status">${esc(RV.prefNote)}</p>` : ""}
        </div>
        <form id="rv-plan" class="stack">
          <div class="rv-amounts">
            ${rvAmount("due", scope.early ? "배운 단어" : "오늘 복습", plan.availDue, plan.due, caps.dueCap)}
            ${rvAmount("fresh", "새 단어", plan.availFresh, plan.fresh, caps.freshCap)}
          </div>
          <div class="rv-amounts">
            <div class="rv-amount">
              <label for="rv-stagecap">단계별 1회 (①·②)</label>
              <span class="small muted">추천 ${pace.stageCap}장</span>
              <div class="rv-count"><input id="rv-stagecap" data-rv-pref="stageCap" type="number" min="1" max="100" step="1" value="${caps.stageCap}"></div>
            </div>
            <div class="rv-amount">
              <label for="rv-execcap">실행 1회 (③·④)</label>
              <span class="small muted">추천 ${pace.execCap}장</span>
              <div class="rv-count"><input id="rv-execcap" data-rv-pref="execCap" type="number" min="1" max="50" step="1" value="${caps.execCap}"></div>
            </div>
          </div>
          <div class="rv-amounts rv-filters">
            ${rvSelect("field", "분야", [["", "모든 분야"], ...CATS.map(c => [c, c])], scope.field)}
            ${rvSelect("priority", "우선순위", [["", "전체 단어"], ["soon", "곧 배울 말"], ["work", "일에 바로 쓸 말"]], scope.priority)}
          </div>
          <label class="rv-early"><input type="checkbox" id="rv-early" data-rv-filter="early" ${scope.early ? "checked" : ""}> 날짜에 관계없이 복습</label>
          <p id="rv-plan-note" class="small muted" role="status"></p>
          <div class="btns">
            ${plan.availDue || plan.availFresh ? `<button type="submit" class="btn primary">이 설정으로 복습 시작</button>` : ""}
            ${!caps.auto ? `<button type="button" class="btn ghost" data-rv="prefauto">자동 맞춤으로 되돌리기</button>` : ""}
          </div>
        </form>
      </div>
    </details>
    <details class="card rv-fold rv-extra-fold">
      <summary>더 보기 · 우선순위 묶음 · 7일 일정 · 오류 요청 ${fixList().length}건</summary>
      <div class="stack">
        ${!scope.priority ? priorityCards(scope.stage, true) : ""}
        ${rvScheduleBody(scope)}
        <a class="btn ghost rv-requests" href="#list" data-listcat="fix">오류·삭제 요청 ${fixList().length}건 보기</a>
      </div>
    </details>`;
}

function rvSelect(key, label, options, value){
  return `<label>${label}<select id="rv-${key}" data-rv-filter="${key}">
    ${options.map(([id, text]) => `<option value="${esc(String(id))}" ${String(id) === String(value) ? "selected" : ""}>${esc(text)}</option>`).join("")}
  </select></label>`;
}
function rvAmount(key, label, available, value, capVal){
  const id = "rv-" + key;
  return `<div class="rv-amount">
    <label for="${id}">${label}</label><span id="${id}-hint" class="small muted">${available}개 가능 · 상한 ${capVal}</span>
    <div class="rv-count">
      <input id="${id}" name="${key}" type="number" min="0" max="${available}" step="1" value="${value}" aria-describedby="${id}-hint" required ${available ? "" : "disabled"}>
      <button type="button" class="btn ghost" data-rv="all" data-count="${key}" aria-label="${label} 전체 선택" ${available ? "" : "disabled"}>전체</button>
    </div>
  </div>`;
}
/* 복습 주기 — 다음 7일 동안 차례가 오는 단어 수, 간격 단계(상자)별 단어 수 */
function rvScheduleBody(scope){
  const days = [...Array(7)].map((_, k) => kday(k)), by = days.map(() => 0), box = [0, 0, 0, 0, 0, 0];
  rvPool({ ...scope, early: true }, false).due.forEach(t => {
    const x = srsOf(t.id); box[Math.max(0, Math.min(5, x.box || 0))]++;
    const k = x.due <= days[0] ? 0 : days.indexOf(x.due); if (k >= 0) by[k]++;
  });
  const mx = Math.max(1, ...by), wd = ["일", "월", "화", "수", "목", "금", "토"];
  return `<div class="stack">
    <p class="small" style="font-weight:700">앞으로 7일 복습 일정</p>
    <div class="sched">${days.map((d, k) => `<div><b>${by[k]}</b><i style="height:${Math.round(by[k] / mx * 56) + 3}px;${k ? "" : "background:var(--accent)"}"></i>${k ? wd[new Date(d).getUTCDay()] : "오늘"}</div>`).join("")}</div>
    <div class="rule">${RV_GAP.map((g, b) => `<span class="mono">상자 ${b}</span><span>${g}일 뒤 다시 · <b class="mono">${box[b]}</b>개</span>`).join("")}</div>
    <p class="small muted">알았음이면 다음 상자로(간격이 길어짐), 헷갈림이면 그대로, 몰랐음이면 상자 0으로 돌아가 내일 다시 봐요.</p></div>`;
}
function rvSchedule(scope){
  return `<details class="card rv-schedule"><summary>앞으로 7일 복습 일정</summary>${rvScheduleBody(scope)}</details>`;
}

function rvCard(){
  const t = BYID[RV.queue[RV.i]];
  if (!t) return "";
  const step = rvStep(t.id), execMode = rvIsExec(t.id), dir = rvDir(t), pv = rvPreview(t), s = srsOf(t.id);
  const r = RV.res?.id === t.id ? RV.res : null, failExec = execMode && r && !r.self && !r.pass;
  const fg = t.dom === "외국어 단어장";
  const STEPN = { 1: "뜻 보고 맞히기 → ② 만남", 2: "장면 보고 맞히기 → ③ 소화", 3: "프롬프트 실행 → ④ 실행" };
  const headLabel = step ? `단계 ${step}/3 · ${STEPN[step]}` : execMode ? "④ 실행 · 실전 프롬프트 복습" : "④ 실행 · 유지 복습";
  const dockBtns = RV.flipped
    ? failExec ? `<div class="btns">
        <button class="btn" data-rv="bad">몰랐음<br><span class="small muted">${pv.bad}</span></button>
        <button class="btn" data-rv="mid">헷갈림<br><span class="small muted">${pv.mid}</span></button>
        <button class="btn primary" data-rv="retry">다시 써 보기</button></div>`
      : `<div class="btns">
        <button class="btn" data-rv="bad">몰랐음<br><span class="small muted">${pv.bad}</span></button>
        <button class="btn" data-rv="mid">헷갈림<br><span class="small muted">${pv.mid}</span></button>
        <button class="btn primary" data-rv="ok">${execMode ? "통과" : "알았음"}<br><span class="small" style="opacity:.8">${pv.ok}</span></button></div>`
    : execMode ? `<div class="btns"><button class="btn primary" data-rv="check" ${RV.busy ? "disabled" : ""}>${RV.busy ? "가상 실행 중…" : sample ? (fg ? "AI에게 확인받기" : "▶ 가상으로 실행해 보기") : "예시와 비교하기"}</button></div>`
    : `<div class="btns"><button class="btn primary" data-rv="flip">뒤집기</button></div>`;
  const mgmtOpen = !!(VF.openId === t.id || S.reqEdit === t.id || VOEDIT?.id === t.id || isFix(t.id));
  return `
  <div class="rv-focus-bar rv-top">
    ${RV.mode === "stage"
      ? '<button class="btn ghost" data-rv="stageend">← 단계별</button>'
      : '<button class="btn ghost" data-rv="end">← 목록</button>'}
    <p id="rv-progress" tabindex="-1" class="small muted" aria-live="polite">카드 <b>${RV.i + 1}</b> / ${RV.queue.length}장${RV.stageRun ? ` · ${LV[RV.stageRun]} 단계` : ""}</p>
  </div>
  <div class="prog" aria-hidden="true"><span style="width:${RV.i / RV.queue.length * 100}%"></span></div>
  <section class="card flash" ${execMode ? "" : `data-rv="flip"`} style="cursor:${RV.flipped || execMode ? "default" : "pointer"}">
    <div class="meta"><span class="tc">${esc(t.cat)} · ${s ? "복습 기록 있음" : "새 단어"}${RV.again.has(t.id) ? " · 다시" : ""}</span><span class="btns" style="gap:6px">${priTag(t)}${isFresh(t) ? `<span class="pill p3">새로</span>` : ""}${isConcept(t) ? `<span class="pill">개념</span>` : ""}${coreTag(t.id)}${pill(lv(t.id))}</span></div>
    <div class="meta">
      <p class="small mono" style="margin:0;color:var(--accent)">${headLabel}</p>
      ${voUpBtn(t, "data-rvup", `바로 ${lv(t.id) + 1} ${LV[lv(t.id) + 1]}`)}
      ${lv(t.id) === 4 && !fg ? (execMode
        ? `<button type="button" class="btn ghost" data-rv="toflip" style="min-height:36px;padding:4px 10px;font-size:13px">빠른 카드로 보기</button>`
        : `<button type="button" class="btn ghost" data-rv="toexec" style="min-height:36px;padding:4px 10px;font-size:13px">⚡ 프롬프트 실행 연습</button>`) : ""}
    </div>
    <div class="stack">${rvFront(t, dir, step)}${!RV.flipped && !execMode ? mnHint(t) : ""}${RV.flipped ? `<hr style="border:0;border-top:1px solid var(--line);margin:4px 0">` + rvBack(t, dir, step) : ""}</div>
    ${execMode ? rvExecToolsHtml(t) : ""}
  </section>
  <div class="rv-dock" role="region" aria-label="복습 조작">${dockBtns}</div>
  <details class="card rv-fold rv-mgmt-fold rv-management"${mgmtOpen ? " open" : ""}>
    <summary>단어 관리 · 이 자리에서 고치기 · 삭제</summary>
    <div class="stack">
      <div class="btns">
        <button class="btn ghost" data-act="rqedit" data-id="${esc(t.id)}">💬 이 자리에서 고치기</button>
        ${voEditButton(t)}
        ${wordRemoveButton(t)}
      </div>
      ${voEditor(t)}
      ${VF.openId === t.id || S.reqEdit === t.id || isFix(t.id) || prog[t.id]?.fixDone ? fixHtml(t, true) : ""}
    </div>
  </details>`;
}

/* 복습·단계 시험 카드의 「▲ 바로 올리기」 — 앞면 · 뒷면 · 실행 카드 어디서나. 올리고 다음 카드로(채점 · 복습 간격은 그대로) */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-rvup]"); if (!el || view() !== "review") return;
  e.stopPropagation();
  const id = el.dataset.rvup, run = RV;
  if (RV.queue?.[RV.i] !== id) return;
  voUp(id, el.dataset.seen, RV.mode === "stage" ? "단계 시험" : "복습").then(n => { if (n && RV === run && RV.queue?.[RV.i] === id) rvUpNext(id); });
}, true);
/* 서버에 들어간 뒤에만 — 승급 수 · 본 단어 · 다음 카드(기다리는 사이 다른 카드로 옮겼으면 그대로) */
function rvUpNext(id){
  RV.up = (RV.up || 0) + 1; RV.direct = (RV.direct || 0) + 1;
  if (RV.stageRun && RV.stageSeenKey) {
    if (!rvSeen.has(RV.stageSeenKey)) rvSeen.set(RV.stageSeenKey, new Set());
    rvSeen.get(RV.stageSeenKey).add(id);
  } else if (RV.mode !== "stage" && rvScope().early) {
    const key = rvScopeKey();
    if (!rvSeen.has(key)) rvSeen.set(key, new Set());
    rvSeen.get(key).add(id);
  }
  RV.i++; RV.flipped = false; RV.res = null; RV.err = "";
  render();
  (document.getElementById("rv-progress") || document.querySelector("[data-rv=quick]"))?.focus({ preventScroll: true });
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-rv]"); if (!el || view() !== "review") return;
  if (e.target.closest("details,summary,a,[data-go],[data-rv=toexec],[data-rv=toflip]") && el.dataset.rv === "flip") return;
  const a = el.dataset.rv;
  const curId = RV.queue?.[RV.i], curTerm = curId ? BYID[curId] : null;
  const execMode = curId ? rvIsExec(curId) : false;

  if (a === "quick") { rvQuickStart(); return; }
  if (a === "quickearly") { rvQuickStart("early"); return; }
  if (a === "preset") { const n = el.dataset.n; rvQuickStart(n === "all" || n === "dueall" ? n : Number(n)); return; }
  if (a === "stagego") { rvStageQuickStart(Number(el.dataset.stage)); return; }
  if (a === "clearscope") { history.replaceState(null, "", "#review"); rvReset(); render(); return; }
  if (a === "prefauto") { RV.counts = {}; saveRvPref({ auto: true, dueCap: null, freshCap: null, stageCap: null, execCap: null }); return; }
  if (a === "prefmanual") {
    const p = rvPace();
    saveRvPref({ auto: false, dueCap: RV_PREF.dueCap ?? p.dueCap, freshCap: RV_PREF.freshCap ?? p.freshCap, stageCap: RV_PREF.stageCap ?? p.stageCap, execCap: RV_PREF.execCap ?? p.execCap });
    return;
  }
  if (a === "toexec" && curId) { e.stopPropagation(); document.activeElement?.blur?.(); RV.execIds.add(curId); RV.flipped = false; RV.res = null; RV.err = ""; render(); document.getElementById("rvTxt")?.focus(); return; }
  if (a === "toflip" && curId) { e.stopPropagation(); document.activeElement?.blur?.(); RV.execIds.delete(curId); RV.execPractice = false; RV.flipped = false; RV.res = null; RV.err = ""; render(); return; }
  if (a === "usehint" && curTerm && CTX[curTerm.id]?.ask) {
    RV.drafts[curTerm.id] = CTX[curTerm.id].ask;
    RV.err = "";
    const box = document.getElementById("rvTxt");
    if (box) { box.value = RV.drafts[curTerm.id]; rvSyncExecLinks(curTerm.id); box.focus(); }
    else { document.activeElement?.blur?.(); render(); }
    return;
  }
  if (a === "useex" && curTerm && RV.res?.id === curTerm.id && RV.res.example) {
    document.activeElement?.blur?.();
    RV.drafts[curTerm.id] = RV.res.example;
    RV.flipped = false; RV.res = null; RV.err = "";
    render();
    document.getElementById("rvTxt")?.focus();
    return;
  }
  if ((a === "t3" || a === "t3web") && curTerm) {
    const txt = (RV.drafts[curTerm.id] || "").trim();
    if (txt.length < 6) { e.preventDefault(); document.activeElement?.blur?.(); RV.err = "먼저 위 칸에 단어를 넣은 프롬프트를 한 문장 적어 주세요."; render(); document.getElementById("rvTxt")?.focus(); return; }
    document.activeElement?.blur?.();
    RV.err = "";
    RV.launched[curTerm.id] = { via: "T3", at: nowIso() };
    setTimeout(() => { if (view() === "review") render(); }, 250);
    return;
  }
  if (a === "cc" && curTerm) {
    const txt = (RV.drafts[curTerm.id] || "").trim();
    if (txt.length < 6) { document.activeElement?.blur?.(); RV.err = "먼저 위 칸에 단어를 넣은 프롬프트를 한 문장 적어 주세요."; render(); document.getElementById("rvTxt")?.focus(); return; }
    document.activeElement?.blur?.();
    const payload = rvExecPayload(curTerm, txt);
    const chat = window.BRAINY_CHAT;
    RV.err = "";
    if (chat && typeof chat.open === "function" && typeof chat.fill === "function") {
      chat.open();
      chat.fill(payload);
      RV.launched[curTerm.id] = { via: "클로드 코드", at: nowIso() };
      render();
    } else {
      navigator.clipboard?.writeText(payload).catch(() => {});
      RV.launched[curTerm.id] = { via: "복사 실행", at: nowIso() };
      toast("대화창이 아직 준비되지 않아 프롬프트를 복사했어요.");
      render();
    }
    return;
  }
  if (a === "copy" && curTerm) {
    const txt = (RV.drafts[curTerm.id] || "").trim();
    if (txt.length < 6) { document.activeElement?.blur?.(); RV.err = "먼저 위 칸에 단어를 넣은 프롬프트를 한 문장 적어 주세요."; render(); document.getElementById("rvTxt")?.focus(); return; }
    document.activeElement?.blur?.();
    const payload = rvExecPayload(curTerm, txt);
    RV.err = "";
    navigator.clipboard?.writeText(payload).then(() => toast("프롬프트를 복사했어요.")).catch(() => toast("복사하지 못했어요. 직접 선택해 복사해 주세요."));
    RV.launched[curTerm.id] = { via: "복사 실행", at: nowIso() };
    render();
    return;
  }
  if (a === "execdone" && curTerm) {
    const txt = (RV.drafts[curTerm.id] || "").trim(), launched = RV.launched[curTerm.id];
    if (txt.length < 6 && !launched) { document.activeElement?.blur?.(); RV.err = "직접 실행한 프롬프트를 한 문장 적어 주세요."; render(); document.getElementById("rvTxt")?.focus(); return; }
    document.activeElement?.blur?.();
    rvGrade("ok", launched ? launched.via + " 실행" : "직접 실행");
    return;
  }
  if (a === "flip") { if (!RV.flipped && !execMode) { RV.flipped = true; render(); document.querySelector(".rv-dock button[data-rv=bad]")?.focus({ preventScroll: true }); } return; }
  if (a === "stageend") { RV.mode = null; rvReset(); RV.up = 0; RV.direct = 0; location.hash = "stage"; return; }
  if (a === "check") { document.activeElement?.blur?.(); rvCheck(); return; }
  if (a === "retry") { RV.flipped = false; RV.res = null; render(); document.getElementById("rvTxt")?.focus(); return; }
  if (a === "revisit") { rvSeen.delete(rvScopeKey()); rvReset(); render(); return; }
  if (a === "end") { rvReset(); document.activeElement?.blur(); render(); document.querySelector("[data-rv=quick]")?.focus(); return; }
  if (a === "all") {
    const input = el.form.elements[el.dataset.count];
    input.value = input.max;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
    return;
  }
  if (RV.flipped && (a === "ok" || a === "mid" || a === "bad")) { e.stopPropagation(); rvGrade(a); }
});

document.addEventListener("input", e => {
  const input = e.target;
  if (input.id === "rvTxt") {
    RV.drafts[input.dataset.id] = input.value;
    rvSyncExecLinks(input.dataset.id);
    return;
  }
  if (input.form?.id !== "rv-plan" || input.type !== "number") return;
  if (input.dataset.rvPref) return;
  const key = rvScopeKey();
  RV.counts[key] ||= {};
  if (input.validity.valid) RV.counts[key][input.name] = input.valueAsNumber;
  const noteEl = input.form.querySelector("#rv-plan-note");
  if (noteEl) noteEl.textContent = "";
});

document.addEventListener("change", e => {
  const input = e.target;
  if (input.dataset.rvPref && input.validity.valid) {
    const p = rvPace();
    saveRvPref({
      auto: false,
      dueCap: RV_PREF.dueCap ?? p.dueCap,
      freshCap: RV_PREF.freshCap ?? p.freshCap,
      stageCap: RV_PREF.stageCap ?? p.stageCap,
      execCap: RV_PREF.execCap ?? p.execCap,
      [input.dataset.rvPref]: input.valueAsNumber
    });
    return;
  }
  if (input.form?.id === "rv-plan" && (input.name === "due" || input.name === "fresh") && input.validity.valid) {
    const p = rvPace();
    saveRvPref({
      auto: false,
      dueCap: input.name === "due" ? input.valueAsNumber : (RV_PREF.dueCap ?? p.dueCap),
      freshCap: input.name === "fresh" ? input.valueAsNumber : (RV_PREF.freshCap ?? p.freshCap),
      stageCap: RV_PREF.stageCap ?? p.stageCap,
      execCap: RV_PREF.execCap ?? p.execCap
    });
    return;
  }
  const key = input.dataset.rvFilter;
  if (!key) return;
  const scope = rvScope();
  scope[key] = key === "early" ? input.checked : key === "stage" ? Number(input.value) : input.value;
  history.replaceState(null, "", rvLink(scope));
  rvReset();
  render();
  document.getElementById(input.id)?.focus({ preventScroll: true });
});

document.addEventListener("submit", e => {
  const form = e.target;
  if (form.id !== "rv-plan") return;
  e.preventDefault();
  if (!rvReady() || !form.reportValidity()) return;
  const { due, fresh } = form.elements;
  const dueCount = due.disabled ? 0 : due.valueAsNumber;
  const freshCount = fresh.disabled ? 0 : fresh.valueAsNumber;
  if (!dueCount && !freshCount) {
    form.querySelector("#rv-plan-note").textContent = "복습이나 새 단어를 1개 이상 골라 주세요.";
    return;
  }
  rvStart(dueCount, freshCount);
});

/* 승급 시험 중에 다른 탭으로 가면 시험을 닫는다 */
window.addEventListener("hashchange", () => { if (view() !== "review" && RV.mode === "stage") { RV.mode = null; rvReset(); RV.up = 0; RV.direct = 0; } });
document.addEventListener("keydown", e => {
  if (view() !== "review" || !RV.queue?.[RV.i] || e.isComposing || e.repeat || document.activeElement?.closest("input,textarea,select,[contenteditable]")) return;
  const execMode = rvIsExec(RV.queue?.[RV.i]), r = RV.res;
  if (e.key === " " || e.key === "Enter") { if (!RV.flipped && !execMode && !document.activeElement?.closest("button,a,summary")) { e.preventDefault(); RV.flipped = true; render(); } return; }
  if (RV.flipped && ["1", "2", "3"].includes(e.key) && !(e.key === "3" && execMode && r && !r.self && !r.pass)) rvGrade(e.key === "1" ? "bad" : e.key === "2" ? "mid" : "ok");
});

/* ── 단계별 탭: ① 낯섦 · ② 만남 · ③ 소화 · ④ 실행을 한 화면에 나누고, 칸마다 승급 시험 (2026-11-13 동욱) ──
   ①→② · ②→③ 은 복습 카드로 10개씩, ③→④ 명령 시험은 채점이 길어 여러 개를 골라 한 번에 쓰고 AI 채점도 한 번에 받는다 */
const STAGE_TEST = { 1: "뜻 보고 단어 맞히기", 2: "맥락 보고 단어 맞히기", 3: "프롬프트로 실행하기 — 가상 · T3 · 클로드 코드" };
const STAGE_MAX = 10, BATCH_MAX = 20;
const ro = w => { const c = (w || "").charCodeAt(w.length - 1) - 0xAC00, j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j && j !== 8 ? "으로" : "로"); };
function stagePool(L){ return TERMS.filter(t => lv(t.id) === L).sort((a, b) => priFirst(a, b) || conceptFirst(a, b) || newerFirst(a, b) || String(prog[a.id]?.lastSeen || "").localeCompare(String(prog[b.id]?.lastSeen || ""))); }
function stageStart(ids, from){
  if (!ids.length) return;
  rvReset(ids); RV.mode = "stage"; RV.from = from; RV.up = 0; RV.direct = 0;
  location.hash = "review";
}
/* 체크해서 고르기 (2026-11-13 동욱) — 단계별·새 개념·분야·전체 어디서든 보이는 단어를 골라 밑 바에서 바로 시험 */
const PICK_MAX = 30;
function pickRow(t, noCat){
  return `<div class="pick${S.detail === t.id ? " open" : ""}"><input type="checkbox" data-pickid="${t.id}" ${S.pick.has(t.id) ? "checked" : ""} aria-label="${esc(t.term)} 고르기">
    <button class="t" data-detail="${t.id}"><b>${esc(t.term)}</b><span>${noCat ? "" : esc(t.cat) + " · "}${esc(t.def)}</span></button>${priTag(t)}${isFresh(t) ? `<span class="pill p3">새로</span>` : ""}${isFix(t.id) ? `<span class="pill" style="color:var(--accent);border-color:var(--accent)"${reqOf(t.id) ? ` title="${esc(reqOf(t.id))}"` : ""}>고칠</span>` : ""}${pill(lv(t.id))}${lv(t.id) < 4 ? `<button class="upbtn" data-up="${t.id}" title="시험 없이 바로 ${LV[lv(t.id) + 1]}로" aria-label="${esc(t.term)} 바로 다음 단계로"${voUpBusy.size ? " disabled" : ""}>▲</button>` : ""}</div>${S.detail === t.id ? detailHtml(t) : ""}`;
}
function pickList(list, max = 80, noCat = false){
  if (!list.length) return "";
  return `<div class="btns" style="gap:6px;margin:2px 0 6px"><button class="btn ghost" data-pickall="${list.slice(0, PICK_MAX).map(t => t.id).join(",")}" style="padding:6px 12px">보이는 것 고르기 (최대 ${PICK_MAX})</button>${S.pick.size ? `<button class="btn ghost" data-pickclear="1" style="padding:6px 12px">고른 것 지우기</button>` : ""}</div>
    <div class="list">${list.slice(0, max).map(t => pickRow(t, noCat)).join("")}</div>${list.length > max ? `<p class="small muted">외 ${list.length - max}개 — 분야를 골라 좁혀 보세요</p>` : ""}`;
}
function pickBar(){
  const ids = [...S.pick].filter(id => BYID[id]); if (!ids.length || view() === "review" || S.batch) return "";
  const n = [1, 2, 3, 4].map(L => ids.filter(id => lv(id) === L).length), all3 = n[2] === ids.length;
  return `<div id="pickbar"><span><b class="mono">${ids.length}</b>개 고름 <span class="small muted">${[1, 2, 3, 4].filter(L => n[L - 1]).map(L => LV[L] + " " + n[L - 1]).join(" · ")}</span></span>
    <button class="btn ghost" data-pickclear="1" style="padding:8px 12px">✕</button><button class="btn" data-pickup="1" style="padding:8px 12px">▲ 바로 올리기</button><button class="btn primary" data-picktest="1" style="padding:8px 14px">▶ ${all3 ? "명령 시험" : "시험"}</button></div>`;
}
function pickTest(){
  const ids = [...S.pick].filter(id => BYID[id] && lv(id) < 4); S.pick = new Set();
  if (!ids.length) { render(); return; }
  if (ids.every(id => lv(id) === 3)) { S.batch = { ids: ids.slice(0, BATCH_MAX), drafts: {}, res: {}, busy: false, err: "", self: false }; location.hash = "stage"; render(); window.scrollTo({ top: 0, behavior: "instant" }); return; }
  stageStart(ids, 0);
}
function renderStage(){
  if (S.batch) return renderBatch();
  const L = S.stage || 1, n = [1, 2, 3, 4].map(k => TERMS.filter(t => lv(t.id) === k).length);
  let h = `${statusNote()}<div class="stagegrid">${[1, 2, 3, 4].map(k => `<button class="stagebox${k === L ? " on" : ""}" data-stage="${k}">
    ${pill(k)}<b class="mono">${n[k - 1]}</b><span class="small muted">${k < 4 ? "시험 → " + LV[k + 1] : "실전 실행 복습"}</span></button>`).join("")}</div>`;
  const list = stagePool(L);
  h += priorityCards(L, true);
  h += `<section class="card stack"><div class="meta"><h3 style="margin:0">${pill(L)} ${list.length}개</h3>
    ${list.length ? `<a class="btn" href="#review?go=stage&stage=${L}">바로 복습 시작</a>` : ""}
    ${L < 4 && list.length ? (L === 3 ? `<button class="btn primary" data-pickall="${list.slice(0, 10).map(t => t.id).join(",")}" data-thentest="1">▶ 위에서 10개 한 번에 명령 시험</button>` : `<button class="btn primary" data-stagetest="${L}">▶ 위에서 ${Math.min(STAGE_MAX, list.length)}개 시험</button>`) : ""}</div>
    <p class="small muted">${L < 4 ? `승급 시험: <b>${STAGE_TEST[L]}</b> — 통과한 단어는 바로 ${ro(pill(L + 1).replace(/<[^>]*>/g, "").trim())} 올라가요. 체크해서 고르면 밑 바에서 고른 것만 바로 시험해요.` : "명령 시험까지 통과했거나 실제 작업에 쓴 단어예요. 「바로 복습 시작」으로 실전 프롬프트 실행 연습을 이어 가요."}</p>
    ${list.length ? pickList(list) : `<p class="empty">${L === 1 ? "이 단어장엔 아직 단어가 없어요." : "이 단계에 있는 단어가 없어요."}</p>`}
  </section>`;
  return h;
}
/* ③→④ 한 번에 명령 시험 */
function renderBatch(){
  const B = S.batch, done = Object.keys(B.res).length, up = B.ids.filter(id => B.res[id]?.pass).length;
  let h = `<div class="meta" style="margin:2px"><span class="tc">명령 시험 · ${pill(3)} → ${pill(4)} · ${B.ids.length}개</span><button class="btn ghost" data-batchend="1" style="padding:6px 12px">그만</button></div><section class="card">`;
  h += B.ids.map(id => { const t = BYID[id]; if (!t) return ""; const r = B.res[id], fg = t.dom === "외국어 단어장";
    return `<div class="bt"><div class="meta"><b style="font-size:17px">${esc(t.term)}</b>${r ? (r.pass ? pill(4) : `<span class="pill">조금만 더</span>`) : `<span class="small muted">${esc(t.cat)}</span>`}</div>
      <p class="small muted">${rich(t.def)}</p>${ctxOk(id) ? `<p class="small"><span class="muted">이럴 때</span> · ${esc(CTX[id].scene)}</p>` : ""}
      ${r?.pass ? (r.direct ? `<p class="small muted">시험 없이 바로 올렸어요</p>` : `<p class="small">내 ${fg ? "문장" : "명령"} · ${esc(B.drafts[id] || "")}</p>`) : `<textarea class="bt-in" data-bid="${id}" placeholder="${fg ? "이 단어를 넣은 영어 한 문장" : "이 단어를 넣어 Claude에게 시키거나 실제로 할 말 한 문장"}">${esc(B.drafts[id] || "")}</textarea>`}
      ${r && !r.self ? `${r.good ? `<p class="small"><span class="muted">잘한 점</span> · ${esc(r.good)}</p>` : ""}${r.fix ? `<p class="small"><span class="muted">${r.pass ? "더하면 좋은 점" : "고칠 점"}</span> · ${esc(r.fix)}</p>` : ""}${r.example ? `<p class="small"><span class="muted">이렇게 써요</span> · ${esc(r.example)}</p>` : ""}` : ""}
      ${!r?.pass && lv(id) === 3 ? `<div class="btns">${voUpBtn(t, "data-bup", "시험 없이 바로 ④ 실행")}</div>` : ""}
      ${B.self && !r?.pass && (B.drafts[id] || "").trim() ? `<div class="btns"><button class="btn" data-bself="${id}" data-ok="0">아직</button><button class="btn primary" data-bself="${id}" data-ok="1">뜻에 맞게 썼어요 → ④</button></div>` : ""}
    </div>`; }).join("");
  h += `</section>${B.err ? `<p class="note">${esc(B.err)}</p>` : ""}
    <div class="btns">${done ? `<span class="small" style="align-self:center">${B.ids.length}개 중 <b>${up}개</b>가 ${ro(LV[4])} 올라갔어요</span>` : ""}
      ${B.ids.some(id => !B.res[id]?.pass) ? (B.self ? "" : `<button class="btn primary" data-batchcheck="1" ${B.busy ? "disabled" : ""}>${B.busy ? "Claude가 한 번에 채점하는 중…" : sample ? "한 번에 채점받기" : "예시와 직접 비교하기"}</button>`) : `<button class="btn primary" data-batchend="1">단계별로 돌아가기</button>`}</div>`;
  return h;
}
function batchPrompt(items){
  return `너는 단어를 가르치는 코치다. 학습자${learnerTag()}가 단어마다 그 단어를 넣어 문장을 하나씩 썼다. 영어 단어면 실제로 할 영어 문장이고, 그 밖에는 자기 일·생활에서 Claude에게 내리거나 실제로 할 명령·말이다. 단어마다 적힌 분야와 정의를 기준으로 하나씩 판정하라.

판정 기준:
- 단어를 뜻에 맞게 썼고, 받는 쪽이 무엇을 할지 알 수 있는 명령(영어는 말이 되는 문장)이면 통과.
- 단어가 여러 개(· 또는 /로 묶임)면 하나 이상을 맞게 쓰면 통과.
- 단어를 틀린 뜻으로 썼거나, 단어가 없거나, 명령·문장이 아니면 불통과.

${items.map((x, k) => `[${k + 1}] id: ${x.id}
단어: ${x.term}
정의: ${x.def.replace(/`/g, "")}
분야: ${x.cat}
학습자: ${x.txt}`).join("\n\n")}

JSON 하나만 답하라. results 는 위 순서 그대로, 한국어 존댓말로 짧게:
{"results": [{"id": "위 id 그대로", "pass": true 또는 false, "good": "잘한 점 한 문장", "fix": "고칠 점 한 문장, 없으면 빈 문자열", "example": "더 좋은 명령(영어면 예문) 한 문장"}]}`;
}
function batchPass(id, by){
  const B = S.batch, now = nowIso();
  if (voUpBusy.has(id)) return;   /* 바로 올리는 중인 단어는 그 저장이 끝난 뒤에 */
  save(id, { level: 4, fuzzy: false, cmd: { text: (B.drafts[id] || "").trim(), at: now, by } }, "명령 시험 통과 (" + by + ")");
}
async function batchCheck(){
  const B = S.batch; if (B.busy) return;
  const todo = B.ids.filter(id => !B.res[id]?.pass && BYID[id]);
  const items = todo.filter(id => (B.drafts[id] || "").trim().length >= 6).map(id => ({ id, term: BYID[id].term, def: BYID[id].def, cat: fieldLabel(BYID[id]), txt: B.drafts[id].trim() }));
  if (!items.length) { B.err = "단어마다 명령을 한 문장씩 써 주세요."; render(); return; }
  B.err = items.length < todo.length ? `안 쓴 단어 ${todo.length - items.length}개는 빼고 채점해요.` : "";
  if (!sample) { B.self = true; render(); return; }
  B.busy = true; render();
  try {
    const r = await sample.json(batchPrompt(items), { modelTier: "quick", cache: false });
    (Array.isArray(r?.results) ? r.results : []).forEach((x, k) => {
      const id = items.some(it => it.id === x?.id) ? x.id : items[k]?.id; if (!id) return;
      B.res[id] = { pass: !!x.pass, good: String(x.good || ""), fix: String(x.fix || ""), example: String(x.example || "") };
      if (x.pass) batchPass(id, "Claude 확인");
    });
  } catch (e) {
    if (["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"].includes(e?.code)) { sample = null; sampleChecked = true; B.self = true; }
    else B.err = e?.code === "rate_limited" ? "요청이 많아요. 잠시 뒤 다시 눌러 주세요." : "채점하지 못했어요. 다시 눌러 주세요.";
  }
  B.busy = false; render();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-stage],[data-stagetest],[data-pickall],[data-pickclear],[data-picktest],[data-pickup],[data-up],[data-bup],[data-batchend],[data-batchcheck],[data-bself]"); if (!b) return;
  if (b.dataset.rv === "stagego") return;
  const d = b.dataset;
  if (d.up) { voUp(d.up, d.seen); return; }
  if (d.bup) { const B = S.batch; if (B && !B.res[d.bup]?.pass) voUp(d.bup, d.seen, "명령 시험").then(n => { if (n && S.batch === B && !B.res[d.bup]?.pass) { B.res[d.bup] = { pass: true, self: true, direct: true }; render(); } }); return; }
  if (d.pickup) { const ids = [...S.pick].filter(id => BYID[id] && lv(id) < 4 && !voUpBusy.has(id)); S.pick = new Set(); ids.forEach(id => save(id, { level: lv(id) + 1, fuzzy: false }, "바로 올림 (시험 없이)")); render(); return; }
  if (d.stage) { S.stage = +d.stage; S.batch = null; render(); return; }
  if (d.stagetest) { const L = +d.stagetest; stageStart(stagePool(L).slice(0, STAGE_MAX).map(t => t.id), L); return; }
  if (d.pickall) { d.pickall.split(",").filter(Boolean).forEach(id => { if (S.pick.size < PICK_MAX) S.pick.add(id); }); if (d.thentest) { pickTest(); return; } render(); return; }
  if (d.pickclear) { S.pick = new Set(); render(); return; }
  if (d.picktest) { pickTest(); return; }
  if (d.batchend) { S.batch = null; S.pick = new Set(); render(); return; }
  if (d.batchcheck) { batchCheck(); return; }
  if (d.bself) { const id = d.bself; if (d.ok === "1") { S.batch.res[id] = { pass: true, self: true }; batchPass(id, "직접 비교"); } else { S.batch.res[id] = { pass: false, self: true }; render(); } }
});
document.addEventListener("change", e => { const id = e.target?.dataset?.pickid; if (!id) return; if (e.target.checked && S.pick.size < PICK_MAX) S.pick.add(id); else S.pick.delete(id); e.target.checked = S.pick.has(id); paintPickBar(); });
function paintPickBar(){ const old = document.getElementById("pickbar"); const h = pickBar(); if (old) old.outerHTML = h || ""; else if (h) document.body.insertAdjacentHTML("beforeend", h); }
document.addEventListener("input", e => { if (e.target.classList?.contains("bt-in") && S.batch) S.batch.drafts[e.target.dataset.bid] = e.target.value; });
