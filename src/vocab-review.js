/* ───────── 복습 (간격 반복) — build.py 가 단어장 스크립트 끝(init 앞)에 끼운다 ─────────
   떠올리기 먼저 → 뒤집기 → 몰랐음 / 헷갈림 / 알았음. 간격은 /memory-check 와 같다 (단계 0:1일 1:3일 2:7일 3:14일 4:30일 5:60일).
   기록은 progress/<id>.srs = {box, due, first, last, n, lapses, log:[{at,r}], pending:[{at,r}]}
   - 영어 단어의 pending 은 맥 동기화가 볼트 「영어 단어장」 표(단계·다음 복습·기록 ✓△✗)에 넣고 비운다.
   단계 시험 (2026-11-13 동욱, 매일 복습·단계별 승급 시험 같은 기준): ① 낯섦 → 뜻 보고 단어 맞히기 → ② 만남
   → 맥락(상황) 보고 단어 맞히기 → ③ 소화 → 그 단어로 명령 쓰기(Claude 채점) → ④ 실행. ④는 알아보기/꺼내기 복습만.
   맥에서 실제 작업에 쓴 게 잡혀도 ④ (vocab_use.py). 단계는 내려가지 않는다. ③→④는 단계별 탭에서 여러 개를 골라 한 번에 채점받는다. */
const RV_GAP = [1, 3, 7, 14, 30, 60];
const RV_NEW_DEFAULT = 5;
const RV = { queue: null, i: 0, flipped: false, again: new Set(), stats: { ok: 0, mid: 0, bad: 0 }, dom: null, counts: {}, drafts: {}, res: null, busy: false, err: "" };
/* 위키 개념 먼저, 그 안에서는 최근에 생기거나 고쳐진 것 먼저 (2026-11-12 동욱).
   wiki(위키 페이지가 있는 개념)·at(위키 날짜, 없으면 단어장에 처음 들어온 날)은 볼트가 붙여 보낸다. */
const isConcept = t => !!(t && t.wiki);
const conceptFirst = (a, b) => isConcept(b) - isConcept(a);
/* 우선순위 먼저 (2026-12-06 동욱 「단어장의 우선순위를 만들어서 우선순위를 최대한 높이는 거지」) — 맥(vocab_priority.py)이 붙여 보낸다.
   pri 1 지금 일(일하며 나온 말 · 열린 태스크에 나오는 말) · 2 요즘 대화(최근 2주 대화에 자주) · 3 나머지. 같은 순위면 일하며 나온 말 → hot(나온 횟수) 큰 것 먼저. */
const priOf = t => (t && t.pri) || 3;
/* 같은 순위 · 같은 이유 안에서는 홈에서 A · B 로 정한 일(tk — 맥이 이 말이 나오는 태스크 이름을 붙여 보냄)에 나오는 말 먼저 (2026-12-19 동욱 「나라는 사람의 우선순위대로」).
   규칙은 next-one.js NX.linkTier 한 곳 — A~D 를 못 읽었거나 tk 가 없으면 예전 순서 그대로. 복습 날짜 · 고른 범위 · 수량은 건드리지 않는다.
   날짜가 있는 복습(오늘 복습 · 밀린 복습)은 순위 · 이유 · 빈도 → 밀린 날짜 → 그다음에만 A · B (rvStart — 2026-12-19 검수 ②: 오래 밀린 복습이 A 일 말에 밀리지 않게) */
let VPRIO = null;
const linkFirst = (a, b) => NX.linkTier(VPRIO, a.tk) - NX.linkTier(VPRIO, b.tk);
const priBase = (a, b) => priOf(a) - priOf(b) || (b.pw || 0) - (a.pw || 0) || (b.hot || 0) - (a.hot || 0);
const priFirst = (a, b) => priOf(a) - priOf(b) || (b.pw || 0) - (a.pw || 0) || linkFirst(a, b) || (b.hot || 0) - (a.hot || 0);   // 1순위 안: 물어봄 > 일하며 나옴 > 곧 나옴 > 열린 일 (맥 vocab_priority.py 의 pw)
/* 우선순위 이유 (2026-12-07 동욱 「내가 쓴 말은 중요하지 않아」 · 「우선순위 단어는 직관적으로 더 확인하기 좋게」) — 맥이 why 를 붙여 보낸다 */
const WHY = { "물어봄": "내가 대화에서 「뭐야?」 하고 물어본 말", "일하며 나옴": "Brainy가 일하다 쉬운 말로 풀어 준 말", "곧 나옴": "실습 앱 다음 칸에 나올 말 — 미리 익혀 두기", "열린 일": "지금 열린 태스크에 나오는 말", "자주 들음": "최근 2주 Brainy 답에 자주 나오는데 나는 안 쓰는 말" };
const WHY_ORDER = Object.keys(WHY);
const whyOf = t => priOf(t) < 3 && WHY[t.why] ? t.why : "";
const soonAt = t => (t.soon || t.why === "곧 나옴") && t.ep ? String(t.ep).replace(/^강의 실습 · /, "") : "";
const priTag = t => { const w = whyOf(t); return w ? `<span class="pill why${priOf(t)}" title="${esc(WHY[w])}${soonAt(t) ? " · " + esc(soonAt(t)) : ""}">${esc(w)}</span>` : ""; };
const newerFirst = (a, b) => String(b.at || "").localeCompare(String(a.at || ""));
const isFresh = t => !!(t && t.at && t.at >= kday(-14));
const rvStep = id => lv(id) >= 4 ? 0 : lv(id);   // 1 뜻 보고 맞히기 · 2 맥락 보고 맞히기 · 3 명령 쓰기 · 0 ④ 복습만
const kday = (off = 0) => { const d = new Date(Date.now() + 9 * 3600e3 + off * 86400e3); return d.toISOString().slice(0, 10); };
const vaultSrs = t => (t.stage !== undefined && t.stage !== "" && t.due) ? { box: Math.max(0, Math.min(5, parseInt(t.stage, 10) || 0)), due: t.due } : null;
/* 앱 기록과 볼트 표(영어 단어)가 둘 다 있으면 — 앱에서 넘긴 게 아직 볼트에 안 들어갔으면(pending) 앱 것, 들어갔으면 볼트 것
   (/memory-check 로 볼트에서 복습한 결과가 앱에도 맞게). 막 넘긴 10분은 맥이 볼트에 넣는 사이라 앱 것 (2026-12-06 점검) */
function srsOf(id){
  const p = prog[id]?.srs, v = vaultSrs(BYID[id] || {});
  if (!p || !v || (p.pending || []).length || (p.last && Date.now() - Date.parse(p.last) < 600e3)) return p || v || null;
  return { ...p, box: v.box, due: v.due };
}
const isNewCard = id => !srsOf(id);
const rvReady = () => ALL.length > 0 && mode !== "loading";   // 단어와 복습 기록을 받은 뒤

function rvScope(){
  const q = new URLSearchParams(location.hash.split("?")[1]);
  const field = q.get("field"), stage = Number(q.get("stage")), priority = q.get("priority");
  return {field: CATS.includes(field) ? field : "", stage: LV[stage] ? stage : 0,
    priority: ["soon", "work"].includes(priority) ? priority : "", early: q.has("early")};
}
function rvLink(scope = {}){
  const q = new URLSearchParams(Object.entries(scope).filter(([,value]) => value));
  return "#review" + (q.size ? "?" + q : "");
}
const rvSeen = new Map();
const rvScopeKey = (scope = rvScope()) => S.domain + rvLink(scope);
function rvPool(scope = rvScope(), omitSeen = true){
  const {field, stage, priority, early} = scope;
  const today = kday(), due = [], fresh = [];
  const seen = early && omitSeen ? rvSeen.get(rvScopeKey(scope)) : null;
  for (const term of TERMS) {
    if (seen?.has(term.id) || field && term.cat !== field || stage && lv(term.id) !== stage ||
        priority && !isPriority(term, priority)) continue;
    const record = srsOf(term.id);
    if (!record) fresh.push(term);
    else if (early || record.due <= today) due.push(term);
  }
  return {due, fresh};
}
function rvReset(queue = null){
  Object.assign(RV, { queue, i: 0, flipped: false, again: new Set(), stats: { ok: 0, mid: 0, bad: 0 },
    dom: S.domain, route: location.hash, res: null, busy: false, err: "" });
}
function rvStart(due, fresh){
  const pool = rvPool();
  const scheduled = pool.due
    .sort((a, b) => priBase(a, b) || conceptFirst(a, b) || srsOf(a.id).due.localeCompare(srsOf(b.id).due) || linkFirst(a, b) || srsOf(a.id).box - srsOf(b.id).box);
  const ids = scheduled.slice(0, due).concat(pool.fresh.sort((a, b) => priFirst(a, b) || conceptFirst(a, b) || newerFirst(a, b) || isCore(b.id) - isCore(a.id)).slice(0, fresh)).map(t => t.id);
  if (ids.length) rvReset(ids);
  render();
  if (ids.length) document.getElementById("rv-progress")?.focus();
}
/* 방향: 새 단어는 용어→뜻(알아보기), 한 번 넘긴 단어는 장면→용어(꺼내기)와 번갈아 */
function rvDir(t){
  const s = srsOf(t.id), c = CTX[t.id];
  if (!s || !c?.scene) return "recog";
  return ((s.box || 0) + hash(t.id + kday())) % 2 ? "recall" : "recog";
}
function rvNext(box){ return RV_GAP[Math.min(5, Math.max(0, box))]; }
function rvPreview(t){
  const s = srsOf(t.id) || { box: -1 };
  const ok = Math.min(5, (s.box ?? -1) + 1), mid = Math.max(0, s.box ?? 0);
  return { bad: "내일", mid: (Math.max(1, Math.floor(rvNext(mid) / 2))) + "일 뒤", ok: RV.again.has(t.id) ? "내일" : rvNext(ok) + "일 뒤" };
}
function rvGrade(r){
  const id = RV.queue[RV.i], t = BYID[id]; if (!t) return;
  const now = nowIso(), today = kday();
  const s0 = srsOf(id) || { box: -1 }, wasNew = !srsOf(id);
  const s = { n: 0, lapses: 0, log: [], pending: [], ...(prog[id]?.srs || {}), box: s0.box ?? -1, due: s0.due };
  if (s.box < 0) s.box = 0;
  if (!s.first && wasNew) s.first = today;   // 「오늘 새 단어」는 처음 보는 단어만 센다 — 볼트 표에 단계가 있던 영어 단어 복습까지 세면 새 단어 칸이 0이 됐다
  if (r === "ok" && RV.again.has(id)) { s.box = 0; s.due = kday(1); RV.stats.ok++; }   // 오늘 몰랐다가 다시 맞힌 단어는 내일 한 번 더
  else if (r === "ok") { s.box = Math.min(5, (s0.box ?? -1) + 1); s.due = kday(rvNext(s.box)); RV.stats.ok++; }
  else if (r === "mid") { s.box = Math.max(0, s0.box ?? 0); s.due = kday(Math.max(1, Math.floor(rvNext(s.box) / 2))); RV.stats.mid++; }
  else { s.box = 0; s.due = kday(1); s.lapses = (s.lapses || 0) + 1; RV.stats.bad++; if (!RV.again.has(id)) { RV.again.add(id); RV.queue.splice(Math.min(RV.queue.length, RV.i + 4), 0, id); } }
  s.n = (s.n || 0) + 1; s.last = now;
  s.log = [...(s.log || []), { at: now, r }].slice(-30);
  if (t.cat === "영어 단어") s.pending = [...(s.pending || []), { at: now, r, box: s.box, due: s.due }];
  const patch = { srs: s, lastSeen: now, seen: (prog[id]?.seen || 0) + 1 };
  const step = rvStep(id);
  let how = r === "ok" ? "복습: 떠올림" : r === "mid" ? "복습: 헷갈림" : "복습: 몰랐음";
  if (r === "ok") {
    patch.fuzzy = false;   // 단계는 시험으로만 오른다
    if (step === 1) { patch.level = 2; how = "시험 통과: 뜻 보고 맞힘"; }
    else if (step === 2) { patch.level = 3; how = "시험 통과: 맥락 보고 맞힘"; }
    else if (step === 3) { patch.level = 4; patch.cmd = { text: (RV.drafts[id] || "").trim(), at: now, by: RV.res?.id === id && !RV.res.self ? "Claude 확인" : "직접 비교" }; how = "시험 통과: 단어로 명령 (" + patch.cmd.by + ")"; }
    if (RV.mode === "stage" && step) RV.up = (RV.up || 0) + 1;
  } else if (r === "bad") patch.fuzzy = true;
  if (RV.mode !== "stage" && rvScope().early) {
    const key = rvScopeKey();
    if (!rvSeen.has(key)) rvSeen.set(key, new Set());
    rvSeen.get(key).add(id);
  }
  RV.i++; RV.flipped = false; RV.res = null; RV.err = "";
  save(id, patch, how);
  (document.getElementById("rv-progress") || document.querySelector("#rv-plan button[type=submit]"))?.focus({ preventScroll: true });
}
/* 3단계 — 내가 쓴 명령(외국어는 영어 문장)을 Claude가 본다. Claude를 못 쓰면 예시와 직접 비교 */
function rvCmdPrompt(t, txt){
  if (t.dom === "외국어 단어장") return foreignPrompt(t, txt);
  return `너는 「${fieldLabel(t)}」 단어를 가르치는 코치다. 학습자${learnerTag()}가 아래 단어를 넣어 ${isVideo(t) ? "자기 작업(행사·부스 영상)에서 Claude에게 내릴 편집 명령" : "자기 일·생활에서 Claude에게 내리거나 실제로 할 명령·말"}을 한두 문장 썼다. 정의를 기준으로 판정하라.

용어: ${t.term}
위키 정의: ${t.def.replace(/`/g,"")}
분야: ${t.cat}
학습자 명령: ${txt}

판정 기준:
- 단어를 뜻에 맞게 썼고, 받는 쪽이 무엇을 할지 알 수 있는 구체적인 명령·말이면 통과.
- 용어가 여러 개(· 또는 /로 묶임)면 하나 이상을 맞게 쓰면 통과.
- 용어를 틀린 뜻으로 썼거나, 용어가 없거나, 명령이 아니면 불통과.

JSON 하나만 답하라. 한국어 존댓말, 친근하고 짧게:
{"pass": true 또는 false, "good": "잘한 점 한 문장", "fix": "고칠 점 한 문장, 없으면 빈 문자열", "example": "이 용어를 넣은 더 좋은 명령 한 문장"}`;
}
async function rvCheck(){
  const id = RV.queue[RV.i], t = BYID[id]; if (!t || RV.busy) return;
  const txt = (RV.drafts[id] || "").trim();
  if (txt.length < 6) { RV.err = t.dom === "외국어 단어장" ? "단어를 넣어 문장을 하나 써 주세요." : "단어를 넣어 명령을 한 문장 써 주세요."; render(); return; }
  RV.err = "";
  if (!sample) { RV.res = { id, self: true }; RV.flipped = true; render(); return; }
  const queue = RV.queue;
  RV.busy = true; render();
  try {
    const r = await sample.json(rvCmdPrompt(t, txt), { modelTier: "quick", cache: false });
    if (RV.queue !== queue) return;
    if (queue[RV.i] !== id) { RV.busy = false; render(); return; }
    RV.res = { id, pass: !!r?.pass, good: String(r?.good || ""), fix: String(r?.fix || ""), example: String(r?.example || "") };
    RV.flipped = true;
  } catch (e) {
    if (RV.queue !== queue) return;
    if (queue[RV.i] !== id) { RV.busy = false; render(); return; }
    if (["not_granted","sampling_disabled","not_declared","capability_disabled","capability_removed"].includes(e?.code)) { sample = null; sampleChecked = true; RV.res = { id, self: true }; RV.flipped = true; }
    else RV.err = e?.code === "rate_limited" ? "요청이 많아요. 잠시 뒤 다시 눌러 주세요." : "확인하지 못했어요. 다시 눌러 주세요.";
  }
  RV.busy = false; render();
}
function rvFront(t, dir, step){
  const c = CTX[t.id], fg = t.dom === "외국어 단어장";
  if (step === 1) return `<div class="scene"><span class="lbl">${fg ? "뜻" : "설명"}</span>${rich(t.def)}</div>
    <p class="muted small">어떤 ${fg ? "영어 단어" : "용어"}인지 떠올린 뒤 뒤집어요.</p>`;
  if (step === 2) {
    if (!c?.scene) ensureCtx(t.id);
    return c?.scene ? `<div class="scene"><span class="lbl">이럴 때 써요</span>${esc(c.scene)}</div>
      <p class="muted small">이 상황에 맞는 ${fg ? "영어 단어" : "용어"}를 떠올린 뒤 뒤집어요.</p>`
      : `<div class="scene"><span class="lbl">이럴 때 써요</span>${genBusy.has(t.id) ? "상황을 만드는 중이에요…" : "아직 상황 카드가 없어 뜻으로 대신 봐요."}</div>
      <p class="small">${rich(t.def)}</p><p class="muted small">어떤 ${fg ? "영어 단어" : "용어"}인지 떠올린 뒤 뒤집어요.</p>`;
  }
  if (step === 3) return `<h3 style="font-size:24px">${esc(t.term)}</h3>
    ${c?.scene ? `<div class="scene"><span class="lbl">이럴 때</span>${esc(c.scene)}</div>` : ""}
    <p class="small">${fg ? "이 단어를 넣어, 내가 실제로 할 말을 영어 한 문장으로 써 보세요." : isVideo(t) ? "이 용어를 넣어, 내 작업에서 Claude에게 내릴 명령을 한 문장으로 써 보세요." : "이 단어를 넣어, 내 일·생활에서 Claude에게 시키거나 실제로 할 말을 한 문장으로 써 보세요."}</p>
    ${RV.flipped ? `<p class="small muted">내가 쓴 ${fg ? "문장" : "명령"} · ${esc(RV.drafts[t.id] || "")}</p>`
      : `<textarea id="rvTxt" data-id="${t.id}" placeholder="${fg ? "예: 이 단어를 넣은 짧은 영어 문장" : "예: 이 용어를 넣어 무엇을 어떻게 해 달라는 명령"}">${esc(RV.drafts[t.id] || "")}</textarea>
      ${RV.err ? `<p class="note">${esc(RV.err)}</p>` : ""}`}`;
  if (dir === "recall") return `<div class="scene"><span class="lbl">${fg ? "이 순간, 영어로" : "이 장면"}</span>${esc(c.scene)}</div>
    ${fg ? `<p class="small muted">뜻 · ${esc(t.def)}</p>` : ""}
    <p class="muted small">${fg ? "어떤 영어 단어를 쓸지" : "어떤 용어인지"} 떠올린 뒤 뒤집어요.</p>`;
  return `<h3 style="font-size:28px">${esc(t.term)}</h3><p class="muted small">뜻을 떠올린 뒤 뒤집어요.</p>`;
}
function rvBack(t, dir, step){
  const c = CTX[t.id] || {}, fg = t.dom === "외국어 단어장", r = RV.res?.id === t.id ? RV.res : null;
  const res = step !== 3 || !r ? "" : r.self ? `<div class="result fail"><b>예시와 비교해 보세요</b><p class="small">단어를 뜻에 맞게 넣어 ${fg ? "말이 되는 문장" : "무엇을 할지 알 수 있는 명령"}이면 「통과」예요.</p></div>`
    : `<div class="result ${r.pass ? "pass" : "fail"}"><b>${r.pass ? "통과 · ④ 실행으로 올라가요" : "조금만 더"}</b>
      ${r.good ? `<p><span class="muted small">잘한 점</span><br>${esc(r.good)}</p>` : ""}
      ${r.fix ? `<p><span class="muted small">${r.pass ? "더하면 좋은 점" : "고칠 점"}</span><br>${esc(r.fix)}</p>` : ""}
      ${r.example ? `<p><span class="muted small">이렇게 써요</span><br>${esc(r.example)}</p>` : ""}</div>`;
  return `${res}${dir === "recall" || step === 1 || step === 2 ? `<h3 style="font-size:24px">${esc(t.term)}</h3>` : ""}
    <div class="def">${rich(t.def)}</div>
    ${mnemView(t, true)}
    ${c.ask ? `<div class="ly say"><span class="lbl">${fg ? "이렇게 말해요" : "Claude에게 이렇게"}</span>${esc(c.ask)}</div>` : ""}
    ${aiHelpHtml(t)}
    <details class="small"><summary class="muted">더 보기 — 장면·쉽게·헷갈리는 짝·강의 원문</summary><div class="stack" style="margin-top:10px">${sceneHtml(t)}${ctxLayers(t)}${stageHtml(t)}</div></details>`;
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
      <p>${new Set(RV.queue).size}개 중 <b>${RV.up || 0}개</b>가 다음 단계로 올라갔어요.</p>
      <div class="btns"><button class="btn primary" data-rv="stageend">단계별로 돌아가기</button></div></section>`;
    return top + rvCard();
  }
  if (!rvReady()) return statusNote() || `<p class="note">단어를 아직 불러오지 못했어요.</p>`;
  if (RV.queue && RV.i < RV.queue.length) return statusNote() + rvCard() + voEditFeed(RV.queue[RV.i]);

  const scope = rvScope(), pool = rvPool(scope);
  const due = pool.due.length, fresh = pool.fresh.length;
  const { ok, mid, bad } = RV.stats;
  const finished = !!RV.queue;
  return `${statusNote()}${voEditFeed()}
    <section class="card stack">
      <div class="stack">
        <h2>${finished ? "이번 묶음 완료" : "단계별 복습 시험"}</h2>
        ${finished ? `<p class="small muted">채점 결과 · 알았음 ${ok}회 · 헷갈림 ${mid}회 · 몰랐음 ${bad}회</p>` : ""}
      </div>
      <form id="rv-plan" class="stack">
        ${rvStagePicker(scope)}
        ${due || fresh ? `<button type="submit" class="btn primary">${finished ? "계속 시험 보기" : (scope.stage ? LV[scope.stage] + " 단계 시험 시작" : "복습 시험 시작")}</button>` : ""}
        <div class="rv-amounts rv-filters">
          ${rvSelect("field", "분야", [["", "모든 분야"], ...CATS.map(c => [c, c])], scope.field)}
          ${rvSelect("priority", "우선순위", [["", "전체 단어"], ["soon", "곧 배울 말"], ["work", "일에 바로 쓸 말"]], scope.priority)}
        </div>
        <label class="rv-early"><input type="checkbox" id="rv-early" data-rv-filter="early" ${scope.early ? "checked" : ""}> 날짜에 관계없이 복습</label>
        ${due || fresh ? `
          <div class="rv-amounts">
            ${rvAmount("due", scope.early ? "배운 단어" : "오늘 복습", due, scope.early ? 10 : due)}
            ${rvAmount("fresh", "새 단어", fresh, scope.priority ? fresh : RV_NEW_DEFAULT)}
          </div>
          <p id="rv-plan-note" class="small muted" role="status"></p>` :
          `<p class="muted" role="status">${TERMS.length ? "이 조건에 맞는 단어가 0개예요. 분야·단계를 넓히거나 날짜에 관계없이 복습해 보세요." : "이 단어장에 아직 단어가 없어요."}</p>`}
      </form>
      ${scope.early && !due && !fresh && rvSeen.get(rvScopeKey())?.size ?
        `<button type="button" class="btn" data-rv="revisit">같은 범위 다시 보기</button>` : ""}
    </section>
    ${!scope.priority ? priorityCards(scope.stage, true) : ""}
    <a class="btn ghost rv-requests" href="#list" data-listcat="fix">오류·삭제 요청 ${fixList().length}건 보기</a>
    ${rvSchedule(scope)}`;
}
function rvStagePicker(scope){
  return `<fieldset class="rv-stages" aria-label="복습할 단계 선택">
    <label class="rv-all-stages"><input type="radio" id="rv-stage-0" name="stage" value="0" data-rv-filter="stage" ${scope.stage ? "" : "checked"}> 모든 단계</label>
    <div class="stagegrid">${Object.entries(LV).map(([key, name]) => {
      const stage = Number(key), pool = rvPool({ ...scope, stage });
      return `<label class="stagebox rv-stage">
        <span><input type="radio" id="rv-stage-${stage}" name="stage" value="${stage}" data-rv-filter="stage" ${scope.stage === stage ? "checked" : ""}> ${stage}단계 · ${name}</span>
        <strong>${pool.due.length + pool.fresh.length}개</strong>
      </label>`;
    }).join("")}</div>
  </fieldset>`;
}
function rvSelect(key, label, options, value){
  return `<label>${label}<select id="rv-${key}" data-rv-filter="${key}">
    ${options.map(([id, text]) => `<option value="${esc(String(id))}" ${String(id) === String(value) ? "selected" : ""}>${esc(text)}</option>`).join("")}
  </select></label>`;
}
function rvAmount(key, label, available, suggested){
  const id = "rv-" + key;
  const value = Math.min(available, RV.counts[S.domain + location.hash]?.[key] ?? suggested);
  return `<div class="rv-amount">
    <label for="${id}">${label}</label><span id="${id}-hint" class="small muted">${available}개 가능</span>
    <div class="rv-count">
      <input id="${id}" name="${key}" type="number" min="0" max="${available}" step="1" value="${value}" aria-describedby="${id}-hint" required ${available ? "" : "disabled"}>
      <button type="button" class="btn ghost" data-rv="all" data-count="${key}" aria-label="${label} 전체 선택" ${available ? "" : "disabled"}>전체</button>
    </div>
  </div>`;
}
/* 복습 주기 — 다음 7일 동안 차례가 오는 단어 수, 간격 단계(상자)별 단어 수 */
function rvSchedule(scope){
  const days = [...Array(7)].map((_, k) => kday(k)), by = days.map(() => 0), box = [0, 0, 0, 0, 0, 0];
  rvPool({ ...scope, early: true }, false).due.forEach(t => { const x = srsOf(t.id); box[Math.max(0, Math.min(5, x.box || 0))]++;
    const k = x.due <= days[0] ? 0 : days.indexOf(x.due); if (k >= 0) by[k]++; });
  const mx = Math.max(1, ...by), wd = ["일", "월", "화", "수", "목", "금", "토"];
  return `<details class="card rv-schedule"><summary>앞으로 7일 복습 일정</summary><div class="stack">
    <div class="sched">${days.map((d, k) => `<div><b>${by[k]}</b><i style="height:${Math.round(by[k] / mx * 56) + 3}px;${k ? "" : "background:var(--accent)"}"></i>${k ? wd[new Date(d).getUTCDay()] : "오늘"}</div>`).join("")}</div>
    <div class="rule">${RV_GAP.map((g, b) => `<span class="mono">상자 ${b}</span><span>${g}일 뒤 다시 · <b class="mono">${box[b]}</b>개</span>`).join("")}</div>
    <p class="small muted">알았음이면 다음 상자로(간격이 길어짐), 헷갈림이면 그대로, 몰랐음이면 상자 0으로 돌아가 내일 다시 봐요.</p></div></details>`;
}
function rvCard(){
  const t = BYID[RV.queue[RV.i]];
  if (!t) return "";
  const step = rvStep(t.id), dir = rvDir(t), pv = rvPreview(t), s = srsOf(t.id);
  const r = RV.res?.id === t.id ? RV.res : null, fail3 = step === 3 && r && !r.self && !r.pass;
  const STEPN = { 1: "뜻 보고 맞히기 → ② 만남", 2: "맥락 보고 맞히기 → ③ 소화", 3: "단어로 명령하기 → ④ 실행" };
  return `
  <div class="rv-top meta">
    <p id="rv-progress" tabindex="-1" class="small muted" aria-live="polite">카드 <b>${RV.i + 1}</b> / ${RV.queue.length}장</p>
    ${RV.mode === "stage" ? "" : '<button class="btn ghost" data-rv="end">복습 범위 바꾸기</button>'}
  </div>
  <div class="prog" aria-hidden="true"><span style="width:${RV.i / RV.queue.length * 100}%"></span></div>
  <section class="card flash" ${step >= 3 ? "" : `data-rv="flip"`} style="cursor:${RV.flipped || step >= 3 ? "default" : "pointer"}">
    <div class="meta"><span class="tc">${esc(t.cat)} · ${s ? "복습 기록 있음" : "새 단어"}${RV.again.has(t.id) ? " · 다시" : ""}</span><span class="btns" style="gap:6px">${priTag(t)}${isFresh(t) ? `<span class="pill p3">새로</span>` : ""}${isConcept(t) ? `<span class="pill">개념</span>` : ""}${coreTag(t.id)}${pill(lv(t.id))}</span></div>
    ${step ? `<p class="small mono" style="margin:0;color:var(--accent)">시험 ${step}/3 · ${STEPN[step]}</p>` : ""}
    <div class="stack">${rvFront(t, dir, step)}${!RV.flipped && step !== 3 ? mnHint(t) : ""}${RV.flipped ? `<hr style="border:0;border-top:1px solid var(--line);margin:4px 0">` + rvBack(t, dir, step) : ""}</div>
    ${RV.flipped
      ? fail3 ? `<div class="btns">
          <button class="btn" data-rv="bad">몰랐음<br><span class="small muted">${pv.bad}</span></button>
          <button class="btn" data-rv="mid">헷갈림<br><span class="small muted">${pv.mid}</span></button>
          <button class="btn primary" data-rv="retry">다시 써 보기</button></div>`
      : `<div class="btns">
          <button class="btn" data-rv="bad">몰랐음<br><span class="small muted">${pv.bad}</span></button>
          <button class="btn" data-rv="mid">헷갈림<br><span class="small muted">${pv.mid}</span></button>
          <button class="btn primary" data-rv="ok">${step === 3 ? "통과" : "알았음"}<br><span class="small" style="opacity:.8">${pv.ok}</span></button></div>`
      : step === 3 ? `<div class="btns"><button class="btn primary" data-rv="check" ${RV.busy ? "disabled" : ""}>${RV.busy ? "Claude가 읽는 중…" : sample ? "Claude에게 확인받기" : "예시와 비교하기"}</button></div>`
      : `<div class="btns"><button class="btn primary" data-rv="flip">뒤집기</button></div>`}
  </section>
  <section class="card stack rv-management" aria-label="단어 관리">
    <div class="btns">
      <button class="btn ghost" data-act="rqedit" data-id="${esc(t.id)}">오류 수정</button>
      ${voEditButton(t)}
      ${wordRemoveButton(t)}
    </div>
    ${voEditor(t)}
    ${S.reqEdit === t.id || isFix(t.id) || prog[t.id]?.fixDone ? fixHtml(t, true) : ""}
  </section>`;
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-rv]"); if (!el || view() !== "review") return;
  if (e.target.closest("details,summary,a,[data-go]") && el.dataset.rv === "flip") return;
  const a = el.dataset.rv;
  const step3 = rvStep(RV.queue?.[RV.i]) >= 3;
  if (a === "flip") { if (!RV.flipped && !step3) { RV.flipped = true; render(); document.querySelector(".flash button[data-rv=bad]")?.focus({ preventScroll: true }); } return; }
  if (a === "stageend") { RV.mode = null; rvReset(); RV.up = 0; location.hash = "stage"; return; }
  if (a === "check") { rvCheck(); return; }
  if (a === "retry") { RV.flipped = false; RV.res = null; render(); return; }
  if (a === "revisit") { rvSeen.delete(rvScopeKey()); rvReset(); render(); return; }
  if (a === "end") { rvReset(); document.activeElement?.blur(); render(); document.querySelector("#rv-plan input:not(:disabled)")?.focus(); return; }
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
  if (input.id === "rvTxt") RV.drafts[input.dataset.id] = input.value;
  if (input.form?.id !== "rv-plan" || input.type !== "number") return;
  const key = S.domain + location.hash;
  RV.counts[key] ||= {};
  if (input.validity.valid) RV.counts[key][input.name] = input.valueAsNumber;
  input.form.querySelector("#rv-plan-note").textContent = "";
});
document.addEventListener("change", e => {
  const input = e.target, key = input.dataset.rvFilter;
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
/* 승급 시험 중에 다른 탭으로 가면 시험을 닫는다 — 안 닫으면 밑 「복습」 탭을 눌러도 끝난 시험 화면만 남아 매일 복습을 못 했다 */
window.addEventListener("hashchange", () => { if (view() !== "review" && RV.mode === "stage") { RV.mode = null; rvReset(); RV.up = 0; } });
document.addEventListener("keydown", e => {
  if (view() !== "review" || !RV.queue?.[RV.i] || e.isComposing || e.repeat || document.activeElement?.closest("input,textarea,select,[contenteditable]")) return;
  const step3 = rvStep(RV.queue?.[RV.i]) >= 3, r = RV.res;
  if (e.key === " " || e.key === "Enter") { if (!RV.flipped && !step3 && !document.activeElement?.closest("button,a,summary")) { e.preventDefault(); RV.flipped = true; render(); } return; }
  if (RV.flipped && ["1", "2", "3"].includes(e.key) && !(e.key === "3" && step3 && r && !r.self && !r.pass)) rvGrade(e.key === "1" ? "bad" : e.key === "2" ? "mid" : "ok");
});

/* ── 단계별 탭: ① 낯섦 · ② 만남 · ③ 소화 · ④ 실행을 한 화면에 나누고, 칸마다 승급 시험 (2026-11-13 동욱) ──
   ①→② · ②→③ 은 복습 카드로 10개씩, ③→④ 명령 시험은 채점이 길어 여러 개를 골라 한 번에 쓰고 Claude 채점도 한 번에 받는다 */
const STAGE_TEST = { 1: "뜻 보고 단어 맞히기", 2: "맥락 보고 단어 맞히기", 3: "단어로 명령하기 — 고른 것을 한 번에 채점" };
const STAGE_MAX = 10, BATCH_MAX = 20;
const ro = w => { const c = (w || "").charCodeAt(w.length - 1) - 0xAC00, j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j && j !== 8 ? "으로" : "로"); };   // 만남으로 · 소화로 · 실행으로
function stagePool(L){ return TERMS.filter(t => lv(t.id) === L).sort((a, b) => priFirst(a, b) || conceptFirst(a, b) || newerFirst(a, b) || String(prog[a.id]?.lastSeen || "").localeCompare(String(prog[b.id]?.lastSeen || ""))); }
function stageStart(ids, from){
  if (!ids.length) return;
  rvReset(ids); RV.mode = "stage"; RV.from = from; RV.up = 0;
  location.hash = "review";
}
/* 체크해서 고르기 (2026-11-13 동욱) — 단계별·새 개념·분야·전체 어디서든 보이는 단어를 골라 밑 바에서 바로 시험 */
const PICK_MAX = 30;
function pickRow(t, noCat){
  return `<div class="pick${S.detail === t.id ? " open" : ""}"><input type="checkbox" data-pickid="${t.id}" ${S.pick.has(t.id) ? "checked" : ""} aria-label="${esc(t.term)} 고르기">
    <button class="t" data-detail="${t.id}"><b>${esc(t.term)}</b><span>${noCat ? "" : esc(t.cat) + " · "}${esc(t.def)}</span></button>${priTag(t)}${isFresh(t) ? `<span class="pill p3">새로</span>` : ""}${isFix(t.id) ? `<span class="pill" style="color:var(--accent);border-color:var(--accent)"${reqOf(t.id) ? ` title="${esc(reqOf(t.id))}"` : ""}>고칠</span>` : ""}${pill(lv(t.id))}${lv(t.id) < 4 ? `<button class="upbtn" data-up="${t.id}" title="시험 없이 바로 ${LV[lv(t.id) + 1]}로" aria-label="${esc(t.term)} 바로 다음 단계로">▲</button>` : ""}</div>${S.detail === t.id ? detailHtml(t) : ""}`;
}
function pickList(list, max = 80, noCat = false){   // noCat: 분야 페이지 안에서는 줄마다 분야 이름을 다시 안 붙인다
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
  stageStart(ids, 0);   // 섞여 있으면 단어마다 다음 단계 시험 (③은 명령 카드)
}
function renderStage(){
  if (S.batch) return renderBatch();
  const L = S.stage || 1, n = [1, 2, 3, 4].map(k => TERMS.filter(t => lv(t.id) === k).length);
  let h = `${statusNote()}<div class="stagegrid">${[1, 2, 3, 4].map(k => `<button class="stagebox${k === L ? " on" : ""}" data-stage="${k}">
    ${pill(k)}<b class="mono">${n[k - 1]}</b><span class="small muted">${k < 4 ? "시험 → " + LV[k + 1] : "명령까지 통과"}</span></button>`).join("")}</div>`;
  const list = stagePool(L);
  h += priorityCards(L, true);
  h += `<section class="card stack"><div class="meta"><h3 style="margin:0">${pill(L)} ${list.length}개</h3>
    ${list.length ? `<a class="btn" href="${rvLink({ stage: L, early: true })}">이 단계 복습 시험</a>` : ""}
    ${L < 4 && list.length ? (L === 3 ? `<button class="btn primary" data-pickall="${list.slice(0, 10).map(t => t.id).join(",")}" data-thentest="1">▶ 위에서 10개 명령 시험</button>` : `<button class="btn primary" data-stagetest="${L}">▶ 위에서 ${Math.min(STAGE_MAX, list.length)}개 시험</button>`) : ""}</div>
    <p class="small muted">${L < 4 ? `승급 시험: <b>${STAGE_TEST[L]}</b> — 통과한 단어는 바로 ${ro(pill(L + 1).replace(/<[^>]*>/g, "").trim())} 올라가요. 체크해서 고르면 밑 바에서 고른 것만 바로 시험해요.` : "명령 시험까지 통과했거나 실제 작업에 쓴 단어예요. 복습으로 잊지 않게 이어 가요."}</p>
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
      ${r?.pass ? `<p class="small">내 ${fg ? "문장" : "명령"} · ${esc(B.drafts[id] || "")}</p>` : `<textarea class="bt-in" data-bid="${id}" placeholder="${fg ? "이 단어를 넣은 영어 한 문장" : "이 단어를 넣어 Claude에게 시키거나 실제로 할 말 한 문장"}">${esc(B.drafts[id] || "")}</textarea>`}
      ${r && !r.self ? `${r.good ? `<p class="small"><span class="muted">잘한 점</span> · ${esc(r.good)}</p>` : ""}${r.fix ? `<p class="small"><span class="muted">${r.pass ? "더하면 좋은 점" : "고칠 점"}</span> · ${esc(r.fix)}</p>` : ""}${r.example ? `<p class="small"><span class="muted">이렇게 써요</span> · ${esc(r.example)}</p>` : ""}` : ""}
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
    if (["not_granted","sampling_disabled","not_declared","capability_disabled","capability_removed"].includes(e?.code)) { sample = null; sampleChecked = true; B.self = true; }
    else B.err = e?.code === "rate_limited" ? "요청이 많아요. 잠시 뒤 다시 눌러 주세요." : "채점하지 못했어요. 다시 눌러 주세요.";
  }
  B.busy = false; render();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-stage],[data-stagetest],[data-pickall],[data-pickclear],[data-picktest],[data-pickup],[data-up],[data-batchend],[data-batchcheck],[data-bself]"); if (!b) return;
  const d = b.dataset;
  if (d.up) { const L = lv(d.up); if (L < 4) save(d.up, { level: L + 1, fuzzy: false }, "바로 올림 (시험 없이)"); return; }
  if (d.pickup) { const ids = [...S.pick].filter(id => BYID[id] && lv(id) < 4); S.pick = new Set(); ids.forEach(id => save(id, { level: lv(id) + 1, fuzzy: false }, "바로 올림 (시험 없이)")); render(); return; }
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
