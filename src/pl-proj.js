/* ───────── 기억 기반 · 암기 프로젝트 · 결합 추천 (palace.html 이 끼운다 · 2026-12-06 동욱
   「기존 기반이나 즉석 기반을 만들어서 외울 수 있게 … 영회화 100개, 성경영어암송 100개 … 만들어 놓은 기반과 매칭해서 기억하는 태스크」) ─────────
   기반 두 가지
     기존 기반 = 장소 탭의 궁전(장·면 · 장소 사진) — vo.data/palace palaces
     즉석 기반 = 그 자리에서 짧게 만드는 순서 있는 자리 몇 개(몸 · 눈앞 물건 · 주변 장소 — 강의의 즉석 기반·메모리 맵)
                → vo.data/palace bases [{id, name, type, spots [{name, placed}]}] ← 맥 palace_app.py 가 볼트 외국어 암기/즉석 기반-<이름>.md 에서
       자리 이름은 동욱이 넣는다 — 앱·Brainy는 제안만 하고 지어서 저장하지 않는다.
   프로젝트 = 외울 항목 목록 + 연결할 기반 + 목표 개수
     → vo.data/palace projects [{id, name, goal, perDay, base {type palace|quick, name | id}, items [{text, def, no, scene, lv, due, done {bind, meta, mission}}]}]
       ← 맥이 볼트 외국어 암기/프로젝트-<이름>.md(항목 표: 번호 · 문장 · 뜻 · 자리 · 결합 · 메타반복 · 미션 · 단계 · 다음 복습)에서
     항목은 기반의 빈 자리에 순서대로 짝짓는다 — 궁전은 장 안 전화 다이얼 순서(1 2 3 / 4 5 6 / 7 8 9 / 0, slotsOf), 즉석 기반은 자리 순서.
     항목마다 태스크: 자리에 놓기 → 1 장소와 결합 → 2 메타반복 → 3 미션 → 복습(단계 0 다음 날 · 1 +3일 · 2 +7일 · 3 +14일 · 4 +30일 · 5 장기 기억)
   결합 추천 창(RC) — 「💡 이렇게 결합해서 외우세요」: 외울 것(단어 · 문장 · 체화 줄 · 프로젝트 항목)을 맞는 빈 자리에 짝짓고,
     맥 Brainy가 매개 + 그 자리 장소를 한 장면으로 엮은 짧은 결합 문장을 준다. 단추: 이 면에 놓기 · 다른 면 고르기 · 다시 추천 · 취소.
     이미 무언가 놓인 자리를 고르면 바꿀지 묻는다. 매개 없는 단어는 「매개 먼저 정하기」 → 단어 탭에서 그 단어를 연다.
   쓰기 — 모두 확인 단추를 누른 뒤에만 pl.edit/<id> (맥이 볼트 노트에 넣는다 · 넣기 전엔 올린 요청을 화면에 먼저 얹는다)
     base-new   {base {type quick, id}, name, type, spots [이름…]}
     proj-new   {proj, name, goal, perDay, base}
     proj-items {proj, name, items [{text, def}]}
     place      {base, baseName, no, slot, slotName, text, def, scene, replace, src {proj, i} | {learn, line} | {word} | {sent, cat}, proj?, i?}
                → 궁전 노트 「놓은 문장」 칸(즉석 기반은 그 노트 자리 줄) · 회화장 문장이면 면·장면 이미지 칸 · 프로젝트 노트 자리 칸
     proj-step  {proj, name, i, text, step bind|meta|mission|review, date, mark?, lv?, due?} */
const PJ = { make: false, qb: false, pf: null, qf: null, add: "" };
const PJ_GAP = [1, 3, 7, 14, 30];                                   // 복습 단계 0~4 → 다음 복습까지 날
const PJ_STEP = [["bind", 0], ["meta", 1], ["mission", 2]];         // stages() 의 1 장소와 결합 · 2 메타반복 · 3 미션
const QB_TYPE = { "몸": "머리부터 발끝까지 — 내 몸의 자리를 위에서 아래로", "눈앞 물건": "지금 책상·방에 보이는 물건을 왼쪽부터 차례로", "주변 장소": "자주 다니는 길·집 안을 들어가는 순서대로", "직접": "내가 순서를 정한 것" };
const pjPend = k => EDITS.filter(x => x.kind === k && x.status === "올림").sort((a, b) => String(a.at).localeCompare(String(b.at)));
const bKey = b => b ? b.type + ":" + (b.id || b.name) : "";

/* ---------- 기반 ---------- */
function quickBases(){
  const out = (Array.isArray(PAL?.bases) ? PAL.bases : []).map(b => ({ ...b, spots: (b.spots || []).map(s => typeof s === "string" ? { name: s } : s) }));
  pjPend("base-new").forEach(x => { if (!out.some(b => b.id === x.base?.id)) out.push({ id: x.base?.id, name: x.name, type: x.type, spots: (x.spots || []).map(n => ({ name: n })), pending: true }); });
  return out;
}
function baseList(){
  return [...pals().map(p => ({ type: "palace", name: p.name, label: p.name.replace(/^궁전-/, "") + " 장소", sub: "기존 기반" + (p.cat || p.for ? " · " + (p.cat || p.for) : "") })),
    ...quickBases().map(b => ({ type: "quick", id: b.id, name: b.name, label: b.name, sub: "즉석 기반" + (b.type ? " · " + b.type : "") }))];
}
const baseOf = ref => ref ? baseList().find(b => bKey(b) === bKey(ref)) || null : null;
const baseRef = b => b.type === "palace" ? { type: "palace", name: b.name } : { type: "quick", id: b.id, name: b.name };
function slotLabel(s, type){ return type === "quick" || !s.ch ? `${s.no}번 자리` : `${s.ch}장-${String(s.no).split("-")[1] || s.no}면`; }
/* 기반의 자리 한 벌 — 놓인 것(occ)까지: 회화장 문장 · 노트의 놓은 문장 · 프로젝트 항목 · 아직 맥이 안 넣은 place 요청 */
function baseSlots(ref){
  if (!ref) return [];
  const k = bKey(ref), occ = {};
  const add = (no, t) => { if (!no || !t) return; const l = occ[no] = occ[no] || []; if (!l.includes(t)) l.push(t); };
  let slots = [];
  if (ref.type === "palace") {
    const p = pals().find(x => x.name === ref.name); if (!p) return [];
    const d = palData(p);
    slots = d.slots.map(s => ({ no: s.no, ch: s.ch, name: s.name || "", memo: s.memo || "", photo: imgOf(imgKey("f", p.name, s.no)) }));
    d.slots.forEach(s => { (d.byFace[s.no] || []).forEach(t => add(s.no, t.term)); if (s.placed) add(s.no, s.placed); });
  } else {
    const b = quickBases().find(x => x.id === ref.id); if (!b) return [];
    slots = b.spots.map((s, i) => ({ no: String(i + 1), name: s.name || "", memo: "", photo: "" }));
    b.spots.forEach((s, i) => add(String(i + 1), s.placed));
  }
  projects().forEach(pr => { if (bKey(pr.base) === k) projItems(pr).forEach(it => add(it.no, it.text)); });
  pjPend("place").forEach(x => { if (bKey(x.base) === k) add(x.no, x.text); });
  return slots.map(s => ({ ...s, occ: occ[s.no] || [] }));
}
function placedTexts(){ const set = new Set(); baseList().forEach(b => baseSlots(b).forEach(s => s.occ.forEach(t => set.add(t)))); return set; }
function textSpot(text){
  for (const b of baseList()) { const s = baseSlots(b).find(x => x.occ.includes(text)); if (s) return { b, s }; }
  return null;
}

/* ---------- 프로젝트 ---------- */
function projects(){
  const out = (Array.isArray(PAL?.projects) ? PAL.projects : []).map(x => ({ ...x, items: Array.isArray(x.items) ? x.items : [] }));
  pjPend("proj-new").forEach(x => { if (!out.some(p => p.id === x.proj)) out.push({ id: x.proj, name: x.name, goal: x.goal, perDay: x.perDay, base: x.base, items: [], pending: true }); });
  return out;
}
function projItems(pr){
  const items = pr.items.map(it => ({ ...it, done: { ...(it.done || {}) } }));
  EDITS.filter(x => x.status === "올림" && x.proj === pr.id && x.kind !== "proj-new").sort((a, b) => String(a.at).localeCompare(String(b.at))).forEach(x => {
    if (x.kind === "proj-items") (x.items || []).forEach(n => items.push({ text: n.text, def: n.def || "", done: {}, pending: true }));
    else if (x.kind === "place" && items[x.i]) Object.assign(items[x.i], { no: x.no, scene: x.scene || items[x.i].scene, pending: true });
    else if (x.kind === "proj-step" && items[x.i]) { const it = items[x.i]; if (x.step !== "review") it.done[x.step] = x.date; if (x.lv != null) { it.lv = x.lv; it.due = x.due; } it.pending = true; }
  });
  return items.map((it, i) => ({ ...it, i }));
}
function itNext(it){
  if (!it.no) return "place";
  for (const [k] of PJ_STEP) if (!it.done[k]) return k;
  if ((it.lv ?? 0) >= 5) return "";
  return isDay(it.due) && String(it.due).slice(0, 10) <= kday() ? "review" : "";
}
const itLearned = it => !!it.done?.mission;
function stepName(k, it){
  if (k === "place") return "📍 자리에 놓기";
  if (k === "review") return `복습 · 단계 ${it?.lv ?? 0}`;
  const n = PJ_STEP.find(x => x[0] === k)?.[1], st = stages()[n];
  return st ? `${st[0]} ${st[1]}` : k;
}
function projToday(pr){
  const items = projItems(pr), today = kday();
  const review = items.filter(it => itNext(it) === "review");
  const doing = items.filter(it => it.done.bind && !it.done.mission);
  const left = Math.max(0, (+pr.perDay || 5) - items.filter(it => it.done.bind === today).length);
  const fresh = items.filter(it => !it.done.bind).slice(0, left);
  return { items, review, tasks: [...review, ...doing, ...fresh] };
}
function projWarn(pr, items){
  const out = [], b = baseOf(pr.base);
  if (!b) { out.push("연결한 기반을 찾지 못했어요 — 이름이 바뀌었으면 볼트 프로젝트 노트의 기반 칸을 고쳐요."); return out; }
  const slots = baseSlots(pr.base), free = slots.filter(s => !s.occ.length).length, un = items.filter(it => !it.no).length;
  if (un > free) out.push(`자리가 ${un - free}개 모자라요 — ${pr.base.type === "palace" ? "장소 탭에서 장을 더하거나(면 10개씩)" : "즉석 기반 자리를 늘리거나"} 다른 기반을 하나 더 만들어요.`);
  if (pr.base.type === "palace") { const np = items.filter(it => it.no && !slots.find(s => s.no === it.no)?.photo).length; if (np) out.push(`장소 사진이 없는 면에 놓인 항목이 ${np}개예요 — 사진을 찍어 두면 걷기에서 또렷해져요.`); }
  if ((+pr.goal || 0) > items.length) out.push(`항목이 목표보다 ${pr.goal - items.length}개 적어요 — 「항목 더하기」로 채워요.`);
  return out;
}
const pjProgress = (pr, items) => { const goal = +pr.goal || items.length || 0, n = items.filter(itLearned).length; return { n, goal, pct: goal ? Math.min(100, Math.round(n / goal * 100)) : 0 }; };
function pjTaskRow(pr, it){
  const nx = itNext(it), s = it.no ? baseSlots(pr.base).find(x => x.no === it.no) : null;
  return `<button class="row" data-tk="open" data-p="${esc(pr.id)}" data-i="${it.i}"><span class="pill ${nx === "review" ? "warn" : nx === "place" ? "" : "acc"}">${esc(stepName(nx, it))}</span>
    <div class="t"><b>${esc(nx === "review" ? (it.def || "뜻 없음") : it.text)}</b><span>${s ? esc(slotLabel(s, pr.base.type)) + (s.name ? " · " + esc(s.name) : "") : "아직 자리 없음"}</span></div></button>`;
}

/* ---------- 오늘 탭 — 프로젝트별 오늘 할 일 · 결합 추천 ---------- */
function projTodayHtml(){
  if (!PAL) return "";
  const ps = projects();
  if (!ps.length) return `<section class="card stack"><div class="meta"><h2>암기 프로젝트</h2><a class="small" href="#proj">만들기 →</a></div>
    <p class="small muted">「영회화 100개」처럼 외울 목록을 기반(장소 · 즉석 기반)에 짝지어 두면 오늘 할 일(결합 → 메타반복 → 미션 → 복습)이 여기 떠요.</p></section>`;
  return ps.map(pr => {
    const t = projToday(pr), pg = pjProgress(pr, t.items), b = baseOf(pr.base);
    return `<section class="card stack"><div class="meta"><h2>🎯 ${esc(pr.name)}</h2><a class="small" href="#proj/${encodeURIComponent(pr.id)}">전체 →</a></div>
      <div class="meta"><span><b class="mono" style="font-size:20px">${pg.n}</b><span class="muted mono">/${pg.goal}</span> <span class="small muted">외움</span></span><span class="small muted">${b ? esc(b.label) : "기반 없음"} · 오늘 ${t.tasks.length}개</span></div>
      <div class="bar" role="img" aria-label="목표 ${pg.goal}개 중 ${pg.n}개 외움"><i class="f" style="width:${pg.pct}%"></i></div>
      ${t.tasks.length ? `<div class="list">${t.tasks.slice(0, 6).map(it => pjTaskRow(pr, it)).join("")}</div>${t.tasks.length > 6 ? `<a class="small" href="#proj/${encodeURIComponent(pr.id)}">오늘 할 일 ${t.tasks.length - 6}개 더 →</a>` : ""}`
        : `<p class="small muted">${t.items.length ? "오늘 할 일을 다 했어요." : "항목이 아직 없어요 — 「전체 →」에서 항목을 더해요."}</p>`}
    </section>`;
  }).join("");
}
function rcTodayHtml(){
  if (!FOREIGN.length) return "";
  const occ = placedTexts(), ws = words().filter(t => !occ.has(t.term));
  const ready = ws.filter(t => t.hook), nohook = ws.filter(t => !t.hook);
  if (!ws.length) return "";
  const t = ready[0];
  return `<section class="card stack"><div class="meta"><h2>💡 이렇게 결합해서 외우세요</h2><span class="small muted">자리에 안 놓은 단어 ${ws.length}</span></div>
    ${t ? `<p><b>${esc(t.term)}</b> <span class="small muted">${esc(t.def)}</span><br><span class="hook" style="font-size:15px">${esc(t.hook)}</span></p>
      <div class="btns"><button class="btn gold" data-rc="word" data-id="${esc(t.id)}">💡 맞는 면과 결합 문장 추천받기</button></div>` : ""}
    ${nohook.length ? `<div class="meta"><span class="small muted">매개 없는 단어 ${nohook.length}개 · 「${esc(nohook[0].term)}」부터</span><button class="btn ghost sm" data-rc="mnem" data-id="${esc(nohook[0].id)}">매개 먼저 정하기</button></div>` : ""}
  </section>`;
}

/* ---------- 프로젝트 탭 ---------- */
function renderProj(){
  if (!PAL) return noPal();
  const id = decodeURIComponent((location.hash || "").slice(1)).split("/").slice(1).join("/");
  if (id) { const pr = projects().find(x => x.id === id); return pr ? projPageHtml(pr) : `<section class="card stack"><a class="small" href="#proj">‹ 프로젝트</a><p class="empty">이 프로젝트가 볼트에 없어요.</p></section>`; }
  const ps = projects();
  return `<section class="card stack"><h3>암기 프로젝트 — 기반에 짝지어 외우기</h3>
      <p class="small muted">외울 목록(문장 · 구절)을 만든 기반의 자리에 순서대로 짝짓고, 항목마다 장소와 결합 → 메타반복 → 미션 → 복습을 오늘 할 일로 받아요.</p></section>
    <section class="card stack"><div class="meta"><h2>프로젝트 ${ps.length}</h2>${PJ.make ? "" : `<button class="btn primary sm" data-pj="make">＋ 새 프로젝트</button>`}</div>
      ${PJ.make ? pjFormHtml() : ""}
      ${ps.length ? `<div class="list">${ps.map(pr => { const items = projItems(pr), pg = pjProgress(pr, items), t = projToday(pr), b = baseOf(pr.base);
        return `<a class="row" href="#proj/${encodeURIComponent(pr.id)}"><span class="mono" style="min-width:3.6em;color:var(--accent)">${pg.n}/${pg.goal}</span><div class="t"><b>${esc(pr.name)}</b><span>${b ? esc(b.label) : "기반 없음"} · 항목 ${items.length} · 오늘 ${t.tasks.length}${pr.pending ? " · 넣는 중" : ""}</span></div></a>`; }).join("")}</div>` : PJ.make ? "" : `<p class="small muted">아직 없어요. 예: 영회화 100개 · 성경영어암송 100개.</p>`}
    </section>
    ${basesHtml()}`;
}
function pjFormHtml(){
  const f = PJ.pf = PJ.pf || { name: "", goal: "100", perDay: "5", base: bKey(baseList()[0]), items: "" }, bl = baseList();
  return `<div class="stack pj-form">
    <label class="small muted">프로젝트 이름<input class="pl-in" id="pfName" maxlength="40" value="${esc(f.name)}" placeholder="예: 영회화 100개"></label>
    <div class="pp-two"><label class="small muted">목표 개수<input class="pl-in" id="pfGoal" type="number" min="1" max="1000" inputmode="numeric" value="${esc(f.goal)}"></label>
      <label class="small muted">하루 새 항목<input class="pl-in" id="pfDay" type="number" min="1" max="30" inputmode="numeric" value="${esc(f.perDay)}"></label></div>
    <div class="stack" style="gap:6px"><span class="lbl" style="margin:0">연결할 기반</span>
      ${bl.length ? `<div class="chips" role="group" aria-label="연결할 기반">${bl.map(b => `<button class="chip${f.base === bKey(b) ? " on" : ""}" data-pj="pfbase" data-k="${esc(bKey(b))}" aria-pressed="${f.base === bKey(b)}">${esc(b.label)}<span>${esc(b.sub)}</span></button>`).join("")}</div>` : `<p class="small muted">기반이 아직 없어요 — 아래 「즉석 기반 만들기」나 장소 탭에서 먼저 만들어요.</p>`}</div>
    <label class="small muted">외울 항목 (한 줄에 하나 — 「문장 | 뜻」, 나중에 더해도 돼요)<textarea class="pl-in" id="pfItems" rows="4" maxlength="20000" placeholder="I'd like a coffee, please. | 커피 한 잔 주세요.">${esc(f.items)}</textarea></label>
    <p class="small muted">만든 뒤 프로젝트 화면의 「기반과 매칭하기」로 항목을 빈 자리에 순서대로 짝지어요 (짝지은 걸 보고 확인해야 놓여요).</p>
    <div class="btns"><button class="btn primary" data-pj="create" ${bl.length ? "" : "disabled"}>이대로 만들기</button><button class="btn ghost" data-pj="makecancel">닫기</button></div>
  </div>`;
}
function pjFormSync(){
  const f = PJ.pf; if (!f || !document.getElementById("pfName")) return;
  f.name = document.getElementById("pfName").value; f.goal = document.getElementById("pfGoal").value; f.perDay = document.getElementById("pfDay").value; f.items = document.getElementById("pfItems").value;
}
const pjParse = tx => String(tx || "").split(/\n+/).map(l => l.trim()).filter(Boolean).slice(0, 500).map(l => { const m = l.split(/\s*[|\t]\s*/); return { text: m[0].slice(0, 300), def: (m.slice(1).join(" ") || "").slice(0, 300) }; }).filter(x => x.text);
function pjCreate(){
  const f = PJ.pf, name = f.name.trim(), b = baseList().find(x => bKey(x) === f.base);
  if (!name) { toast("프로젝트 이름을 넣어 주세요"); document.getElementById("pfName")?.focus(); return; }
  if (!b) { toast("연결할 기반을 골라 주세요"); return; }
  if (projects().some(p => p.name === name)) { toast("같은 이름의 프로젝트가 있어요"); return; }
  const proj = rid("p"), items = pjParse(f.items);
  document.activeElement?.blur?.();
  if (!sendEdit({ kind: "proj-new", proj, name, goal: Math.max(1, +f.goal || 100), perDay: Math.max(1, +f.perDay || 5), base: baseRef(b), baseName: b.label }, `「${name}」 프로젝트를 볼트에 만들어요`)) return;
  if (items.length) sendEdit({ kind: "proj-items", proj, name, items });
  PJ.make = false; PJ.pf = null; location.hash = "proj/" + encodeURIComponent(proj);
}
function projPageHtml(pr){
  const items = projItems(pr), pg = pjProgress(pr, items), t = projToday(pr), b = baseOf(pr.base), warn = projWarn(pr, items), un = items.filter(it => !it.no);
  const slots = baseSlots(pr.base);
  return `<section class="card stack"><a class="small" href="#proj">‹ 프로젝트</a>
      <h3>🎯 ${esc(pr.name)}</h3>
      <p class="small muted">${b ? esc(b.label) + " · " + esc(b.sub) : "기반 없음"} · 하루 새 항목 ${esc(pr.perDay || 5)}${pr.pending ? " · 볼트에 넣는 중" : ""}</p>
      <div class="sum" style="grid-template-columns:repeat(3,1fr)"><div><b class="mono">${pg.n}<small>/${pg.goal}</small></b><span>외움(미션까지)</span></div>
        <div><b class="mono">${items.length - un.length}<small>/${items.length}</small></b><span>자리에 놓음</span></div><div><b class="mono">${t.review.length}</b><span>오늘 복습</span></div></div>
      <div class="bar" role="img" aria-label="목표 ${pg.goal}개 중 ${pg.n}개 외움"><i class="f" style="width:${pg.pct}%"></i></div>
      ${warn.map(w => `<p class="note">${esc(w)}</p>`).join("")}
      ${un.length && b ? `<button class="btn primary" data-pj="match" data-p="${esc(pr.id)}">📍 기반과 매칭하기 · 자리 없는 항목 ${un.length}</button>` : ""}
    </section>
    <section class="card stack"><h2>오늘 할 일 ${t.tasks.length}</h2>
      ${t.tasks.length ? `<div class="list">${t.tasks.map(it => pjTaskRow(pr, it)).join("")}</div>` : `<p class="small muted">${items.length ? "오늘 할 일을 다 했어요." : "항목을 먼저 더해요."}</p>`}</section>
    <section class="card stack"><h2>항목 더하기</h2>
      <textarea class="pl-in" id="pjAdd" rows="3" maxlength="20000" placeholder="한 줄에 하나 — 문장 | 뜻">${esc(PJ.add)}</textarea>
      <div class="btns"><button class="btn ghost" data-pj="add" data-p="${esc(pr.id)}">이 항목들 볼트에 넣기</button></div></section>
    <section class="card stack"><h2>항목 ${items.length}</h2>
      ${items.length ? `<div class="list">${items.map(it => { const s = it.no ? slots.find(x => x.no === it.no) : null, nx = itNext(it);
        return `<button class="row" data-tk="open" data-p="${esc(pr.id)}" data-i="${it.i}"><span class="mono small muted" style="min-width:2em">${it.i + 1}</span><div class="t"><b>${esc(it.text)}</b><span>${s ? esc(slotLabel(s, pr.base.type)) + (s.name ? " " + esc(s.name) : "") : "자리 없음"} · ${nx ? esc(stepName(nx, it)) : itLearned(it) ? (it.lv >= 5 ? "장기 기억" : "다음 복습 " + esc(String(it.due || "—").slice(5))) : ""}${it.pending ? " · 넣는 중" : ""}</span></div></button>`; }).join("")}</div>` : `<p class="small muted">아직 없어요.</p>`}</section>`;
}

/* ---------- 기억 기반 칸 — 기존 기반 · 즉석 기반 ---------- */
function basesHtml(){
  const qs = quickBases();
  return `<section class="card stack"><h2>기억 기반</h2>
    <span class="lbl" style="margin:0">기존 기반 — 장소 탭에서 만든 궁전</span>
    ${pals().length ? `<div class="list">${pals().map((p, i) => { const d = palData(p), free = d.slots.filter(s => !d.byFace[s.no] && !s.placed).length;
      return `<button class="row" data-pj="openpal" data-k="${i}"><span class="mono" style="min-width:3.6em;color:var(--accent)">${d.slots.length}/${p.goal || d.slots.length}</span><div class="t"><b>${esc(p.name.replace(/^궁전-/, ""))} 장소</b><span>${esc(p.cat || p.for || "")} · 빈 면 ${free}</span></div></button>`; }).join("")}</div>` : `<p class="small muted">아직 없어요.</p>`}
    <span class="lbl" style="margin:8px 0 0">즉석 기반 — 그 자리에서 바로 만드는 순서 있는 자리</span>
    ${qs.length ? `<div class="list">${qs.map(b => { const sl = baseSlots(baseRef({ ...b, type: "quick" })), used = sl.filter(s => s.occ.length).length;
      return `<div class="row" style="cursor:default;flex-wrap:wrap"><span class="mono" style="min-width:3.6em;color:var(--accent)">${used}/${sl.length}</span><div class="t"><b>${esc(b.name)}</b><span>${esc(b.type || "")}${b.pending ? " · 넣는 중" : ""}</span></div>
        <div class="chips" style="flex-basis:100%">${sl.map(s => `<span class="pill${s.occ.length ? " acc" : ""}" title="${esc(s.occ.join(" / "))}">${esc(s.no)} ${esc(s.name || "이름 빈칸")}</span>`).join("")}</div></div>`; }).join("")}</div>` : `<p class="small muted">아직 없어요.</p>`}
    ${PJ.qb ? qbFormHtml() : `<button class="btn ghost" data-pj="qb">⚡ 즉석 기반 만들기</button>`}
  </section>`;
}
function qbFormHtml(){
  const f = PJ.qf = PJ.qf || { name: "", type: "몸", n: 5, spots: Array(5).fill(""), where: "", sug: [], busy: false, err: "" };
  return `<div class="stack pj-form"><b>⚡ 즉석 기반 만들기</b>
    <p class="small muted">순서가 분명한 자리 몇 개를 바로 만들어요. 자리 이름은 직접 넣어요 — Brainy 제안은 눌러야 칸에 들어가요.</p>
    <label class="small muted">기반 이름<input class="pl-in" id="qbName" maxlength="40" value="${esc(f.name)}" placeholder="예: 내 몸 · 책상 위"></label>
    <div class="stack" style="gap:6px"><span class="lbl" style="margin:0">무엇으로 만들까요</span>
      <div class="chips" role="group" aria-label="종류">${Object.keys(QB_TYPE).map(k => `<button class="chip${f.type === k ? " on" : ""}" data-pj="qbtype" data-k="${esc(k)}" aria-pressed="${f.type === k}">${esc(k)}</button>`).join("")}</div>
      <p class="small muted">${esc(QB_TYPE[f.type] || "")}</p></div>
    <div class="meta"><span class="lbl" style="margin:0">자리 ${f.n}개</span><span class="ln-eb btns"><button class="btn ghost sm" data-pj="qbn" data-d="-1" ${f.n > 3 ? "" : "disabled"} aria-label="자리 하나 빼기">－</button><button class="btn ghost sm" data-pj="qbn" data-d="1" ${f.n < 10 ? "" : "disabled"} aria-label="자리 하나 더하기">＋</button></span></div>
    ${f.spots.map((v, i) => `<label class="small muted">${i + 1}번 자리<input class="pl-in" id="qbS${i}" maxlength="30" value="${esc(v)}" placeholder="${i + 1}번 자리 이름"></label>`).join("")}
    <div class="stack" style="gap:6px"><label class="small muted">지금 어디에 있어요? (제안 받을 때만 — 예: 사무실 책상)<input class="pl-in" id="qbWhere" maxlength="60" value="${esc(f.where)}"></label>
      <button class="btn ghost sm" data-pj="qbsug" ${f.busy ? "disabled" : ""}>${f.busy ? "제안 받는 중…" : "Brainy에게 자리 제안 받기"}</button>
      ${f.err ? `<p class="note">${esc(f.err)}</p>` : ""}
      ${f.sug.length ? `<p class="small muted">제안이에요 — 누르면 빈 칸에 차례로 들어가요.</p><div class="chips">${f.sug.map((s, k) => `<button class="chip" data-pj="qbuse" data-k="${k}">${esc(s)}</button>`).join("")}</div>` : ""}</div>
    <div class="btns"><button class="btn primary" data-pj="qbmake">이대로 만들기</button><button class="btn ghost" data-pj="qbcancel">닫기</button></div>
  </div>`;
}
function qbSync(){
  const f = PJ.qf; if (!f || !document.getElementById("qbName")) return;
  f.name = document.getElementById("qbName").value; f.where = document.getElementById("qbWhere")?.value || "";
  f.spots = f.spots.map((v, i) => document.getElementById("qbS" + i)?.value ?? v);
}
async function qbSuggest(){
  const f = PJ.qf, sm = await Promise.resolve(window.claude?.use?.("sample")).catch(() => null);
  if (!sm?.json) { toast("Brainy에 연결된 뒤 제안을 받을 수 있어요"); return; }
  f.busy = true; f.err = ""; render();
  const prompt = `즉석 기반(순서가 분명한 자리 몇 개로 바로 만드는 임시 기억 기반)의 자리를 제안한다. 종류: ${f.type} (${QB_TYPE[f.type]}) · 자리 ${f.n}개${f.where ? " · 지금 있는 곳: " + f.where : ""}.
- 자리는 정해진 순서(위→아래, 왼쪽→오른쪽, 들어가는 순서)로 이어지고 서로 헷갈리지 않게 또렷한 것.
- 이름은 짧게(한두 낱말). 이미 적은 자리(${f.spots.filter(Boolean).join(", ") || "없음"})와 겹치지 않게.
- 후보는 ${f.n + 3}개까지. 출력 JSON만: {"spots":["…"]}`;
  try { const r = await sm.json(prompt, { modelTier: "quick", cache: false }); f.sug = (Array.isArray(r?.spots) ? r.spots : []).map(s => String(s).slice(0, 30)).filter(Boolean); if (!f.sug.length) f.err = "제안이 비었어요 — 다시 눌러 주세요."; }
  catch(e) { f.err = "제안을 받지 못했어요 — 다시 눌러 주세요."; }
  finally { f.busy = false; render(); }
}
function qbMake(){
  const f = PJ.qf, name = f.name.trim(), spots = f.spots.map(s => s.trim());
  if (!name) { toast("기반 이름을 넣어 주세요"); document.getElementById("qbName")?.focus(); return; }
  const miss = spots.findIndex(s => !s);
  if (miss >= 0) { toast(`${miss + 1}번 자리 이름을 넣어 주세요 — 비워 둘 거면 자리 수를 줄여요`); document.getElementById("qbS" + miss)?.focus(); return; }
  if (new Set(spots).size !== spots.length) { toast("같은 이름의 자리가 있어요 — 자리는 서로 달라야 헷갈리지 않아요"); return; }
  document.activeElement?.blur?.();
  if (sendEdit({ kind: "base-new", base: { type: "quick", id: rid("b") }, name, type: f.type, spots }, `즉석 기반 「${name}」을 볼트에 만들어요`)) { PJ.qb = false; PJ.qf = null; render(); }
}

/* ---------- 바닥 창 (결합 추천 · 태스크) — pl-place.js 의 창과 같은 모양 ---------- */
function shDraw(html, focus){
  let el = document.getElementById("pjSheet");
  if (!el) { el = document.createElement("div"); el.id = "pjSheet"; el.className = "pp-back"; document.body.appendChild(el); document.body.style.overflow = "hidden"; }
  el.innerHTML = `<div class="pp" role="dialog" aria-modal="true" aria-labelledby="pjT">${html}</div>`;
  if (focus) { el.querySelector(".pp").scrollTop = 0; el.querySelector("#pjT")?.focus({ preventScroll: true }); }
}
function shClose(){
  RC.ctl?.abort(); RC.ctl = null; RC.open = false; TK.open = false;
  document.getElementById("pjSheet")?.remove(); document.body.style.overflow = "";
}

/* ---------- 결합 추천 창 ---------- */
const RC = { open: false };
function rcDefaultBase(targets){
  const pr = targets[0]?.src?.proj && projects().find(x => x.id === targets[0].src.proj);
  if (pr?.base) return pr.base;
  const p = curPal(); if (p) return { type: "palace", name: p.name };
  const q = quickBases()[0]; return q ? { type: "quick", id: q.id, name: q.name } : null;
}
function rcOpen(targets, o = {}){
  if (!targets.length) return;
  TK.open = false; RC.ctl?.abort();
  Object.assign(RC, { open: true, targets, base: o.base || rcDefaultBase(targets), fixed: {}, rep: {}, scenes: [], why: [], busy: false, err: "", step: "rec", pickI: 0, overNo: "", ctl: null, cands: [], ask: o.ask !== false && targets.length <= 10 });
  if (o.no != null) RC.fixed[0] = o.no;
  rcAssign(); rcDraw(true);
  if (RC.ask) rcAsk();
}
/* 장소 탭 빈 면 — 무엇을 놓을지부터 고른다 */
function rcFaceOpen(base, no){
  TK.open = false; RC.ctl?.abort();
  Object.assign(RC, { open: true, targets: [], base, fixed: { 0: no }, rep: {}, scenes: [], why: [], busy: false, err: "", step: "pickT", pickI: 0, overNo: "", ctl: null, cands: rcCands(base), ask: true });
  RC.nos = [no]; rcDraw(true);
}
function rcCands(base){
  const occ = placedTexts(), p = base.type === "palace" ? pals().find(x => x.name === base.name) : null;
  const ps = projects().filter(pr => bKey(pr.base) === bKey(base)).flatMap(pr => projItems(pr).filter(it => !it.no).slice(0, 10).map(it => ({ kind: "proj", text: it.text, def: it.def, src: { proj: pr.id, i: it.i }, tag: pr.name })));
  const ss = p ? FOREIGN.filter(t => t.cat === p.cat && t.term && !faceKey(t.face) && !occ.has(t.term)).map(t => ({ kind: "sent", text: t.term, def: t.def, src: { sent: t.term, cat: t.cat }, tag: "회화장" })) : [];
  const ws = words().filter(t => !occ.has(t.term)).sort((a, b) => !!b.hook - !!a.hook).map(rcWord);
  return [...ps, ...ss, ...ws].slice(0, 40);
}
const rcWord = t => ({ kind: "word", text: t.term, def: t.def, hook: t.hook || "", pic: t.pic || "", src: { word: t.id }, tag: "단어" });
function rcAssign(){
  const slots = baseSlots(RC.base), used = new Set(Object.values(RC.fixed));
  const start = RC.fixed[0] != null ? Math.max(0, slots.findIndex(s => s.no === RC.fixed[0])) : 0;
  let k = start;
  RC.nos = RC.targets.map((t, i) => {
    if (RC.fixed[i] != null) return RC.fixed[i];
    while (k < slots.length && (slots[k].occ.length || used.has(slots[k].no))) k++;
    const s = slots[k]; if (!s) return ""; used.add(s.no); k++; return s.no;
  });
}
function rcSync(){ RC.targets.forEach((t, i) => { const el = document.getElementById("rcS" + i); if (el) RC.scenes[i] = el.value; }); }
function rcDraw(focus){
  if (!RC.open) return;
  const slots = baseSlots(RC.base), b = baseOf(RC.base), type = RC.base?.type, many = RC.targets.length > 1;
  const baseChips = `<div class="chips" role="group" aria-label="기반 고르기">${baseList().map(x => `<button class="chip${bKey(x) === bKey(RC.base) ? " on" : ""}" data-rc="base" data-k="${esc(bKey(x))}" aria-pressed="${bKey(x) === bKey(RC.base)}">${esc(x.label)}<span>${esc(x.sub)}</span></button>`).join("")}${quickBases().length ? "" : `<button class="chip" data-rc="newqb">⚡ 즉석 기반 만들기</button>`}</div>`;
  let body;
  if (RC.step === "pickT") {
    const s = slots.find(x => x.no === RC.fixed[0]);
    body = `<div class="meta"><h3 id="pjT" tabindex="-1">${s ? esc(slotLabel(s, type)) : "이 면"}에 무엇을 놓을까요?</h3></div>
      ${s ? `<p class="small">${s.name ? esc(s.name) : `<span class="muted">이름 빈칸</span>`}${s.memo ? " · " + esc(s.memo) : ""}</p>` : ""}
      ${RC.cands.length ? `<div class="list">${RC.cands.map((c, k) => `<button class="row pp-row" data-rc="cand" data-k="${k}"><span class="pill${c.kind === "word" ? " gold" : " acc"}">${esc(c.tag || "")}</span><div class="t"><b>${esc(c.text)}</b><span>${esc(c.def || "")}${c.kind === "word" ? (c.hook ? " · 매개 " + esc(c.hook) : " · 매개 없음") : ""}</span></div></button>`).join("")}</div>`
        : `<p class="small muted">자리에 안 놓은 단어·문장·프로젝트 항목이 없어요.</p>`}
      <div class="btns"><button class="btn ghost" data-rc="cancel">취소</button></div>`;
  } else if (RC.step === "list") {
    const t = RC.targets[RC.pickI];
    body = `<div class="meta"><h3 id="pjT" tabindex="-1">어느 자리에 놓을까요?</h3><button class="btn ghost sm" data-rc="back">← 돌아가기</button></div>
      ${t ? `<p class="small"><b>${esc(t.text)}</b></p>` : ""}${baseChips}
      ${slots.length ? `<div class="list">${slots.map(x => `<button class="row pp-row${x.no === RC.nos[RC.pickI] ? " on" : ""}" data-rc="pick" data-no="${esc(x.no)}" aria-pressed="${x.no === RC.nos[RC.pickI]}">
          <span class="mono" style="min-width:4.6em;color:var(--accent)">${esc(slotLabel(x, type))}</span>
          <div class="t"><b${x.name ? "" : ` class="muted"`}>${x.name ? esc(x.name) : "이름 빈칸"}</b><span>${x.occ.length ? "놓인 것: " + esc(x.occ.join(" / ")) : x.memo ? esc(x.memo) : "빈 자리"}</span></div>
          <span class="pill${x.occ.length ? " warn" : ""}">${x.occ.length ? "놓인 것 있음" : "빈 자리"}</span></button>`).join("")}</div>` : `<p class="small muted">이 기반에 자리가 없어요.</p>`}`;
  } else if (RC.step === "over") {
    const s = slots.find(x => x.no === RC.overNo);
    body = `<h3 id="pjT" tabindex="-1">${s ? esc(slotLabel(s, type)) : "이 자리"}에는 이미 놓인 것이 있어요</h3>
      <p class="small">「${esc((s?.occ || []).join(" / "))}」가 놓여 있어요. 새것으로 바꿀까요? 바꾸면 맥이 볼트 노트의 그 칸을 새것으로 고쳐요.</p>
      <div class="btns"><button class="btn primary" data-rc="replace">바꾸기</button><button class="btn ghost" data-rc="list">다른 면 고르기</button><button class="btn ghost" data-rc="back">아니요</button></div>`;
  } else {
    const miss = RC.nos.filter(n => !n).length, cnt = RC.nos.filter(Boolean).length;
    const nophoto = type === "palace" ? RC.nos.filter(n => n && !slots.find(s => s.no === n)?.photo).length : 0;
    const pair = (t, i) => { const s = slots.find(x => x.no === RC.nos[i]), noHook = t.kind === "word" && !t.hook;
      return `<div class="pp-rec">
        <div class="meta" style="justify-content:space-between"><b>${esc(t.text)}</b>${t.tag ? `<span class="pill">${esc(t.tag)}</span>` : ""}</div>
        ${t.def ? `<p class="small muted">${esc(t.def)}</p>` : ""}
        ${noHook ? `<div class="meta"><span class="small">매개가 아직 없어요 — 매개를 먼저 정하면 장소와 엮기 쉬워요.</span><button class="btn gold sm" data-rc="mnem" data-id="${esc(t.src.word)}">매개 먼저 정하기</button></div>` : t.hook ? `<p class="small"><span class="muted">매개 · </span><span class="hook" style="font-size:15px">${esc(t.hook)}</span></p>` : ""}
        ${s ? `<p class="small"><span class="pill acc mono">${esc(slotLabel(s, type))}</span> ${s.name ? esc(s.name) : `<span class="muted">이름 빈칸</span>`}${s.memo ? ` <span class="muted">· ${esc(s.memo)}</span>` : ""}${type === "palace" && !s.photo ? ` <span class="pill warn">사진 없음</span>` : ""}${RC.rep[i] ? ` <span class="pill warn">바꿔 놓기</span>` : ""}</p>` : `<p class="note">놓을 빈 자리가 없어요</p>`}
        ${s && !many && s.photo ? `<div class="ph place" style="max-height:30vh"><img src="${esc(s.photo)}" alt="장소 사진"></div>` : ""}
        ${s && RC.targets.length <= 10 ? `<label class="small muted">결합 문장 (매개 + 이 자리를 한 장면으로 — 고쳐 써도 돼요)<textarea class="pl-in" id="rcS${i}" rows="2" maxlength="200" placeholder="${RC.busy ? "Brainy가 만드는 중…" : "이 자리에서 벌어지는 과장된 장면 한두 문장"}">${esc(RC.scenes[i] || "")}</textarea></label>${RC.why[i] ? `<p class="small muted">${esc(RC.why[i])}</p>` : ""}` : ""}
        ${many ? `<button class="btn ghost sm" data-rc="pickfor" data-i="${i}" style="align-self:flex-start">다른 자리</button>` : ""}
      </div>`; };
    body = `<div class="meta"><h3 id="pjT" tabindex="-1">💡 이렇게 결합해서 외우세요</h3></div>
      ${baseChips}
      ${RC.busy ? `<p class="small muted" role="status">Brainy가 매개와 장소를 한 장면으로 엮는 중이에요… (맥이 받아요) 자리만 보고 먼저 놓아도 돼요.</p>` : ""}
      ${RC.err ? `<p class="note">${esc(RC.err)}</p>` : ""}
      ${miss ? `<p class="note">자리가 ${miss}개 모자라요 — ${type === "palace" ? "장소 탭에서 장을 더하거나(면 10개씩)" : "즉석 기반 자리를 늘리거나"} 다른 기반을 골라요.</p>` : ""}
      ${nophoto ? `<p class="small muted">장소 사진이 없는 면이 ${nophoto}개예요 — 놓을 수는 있고, 사진을 찍어 두면 더 또렷해요.</p>` : ""}
      ${RC.targets.map(pair).join("")}
      <div class="btns pp-btns"><button class="btn primary" data-rc="put" ${cnt ? "" : "disabled"}>${many ? `이대로 놓기 (${cnt}개)` : "이 면에 놓기"}</button>
        ${many ? "" : `<button class="btn ghost" data-rc="list">다른 면 고르기</button>`}<button class="btn ghost" data-rc="again" ${RC.busy || RC.targets.length > 10 ? "disabled" : ""}>다시 추천</button><button class="btn ghost" data-rc="cancel">취소</button></div>`;
  }
  shDraw(body, focus);
}
async function rcAsk(){
  const sm = await Promise.resolve(window.claude?.use?.("sample")).catch(() => null);
  if (!RC.open) return;
  if (!sm?.json) { RC.err = "Brainy에 연결된 뒤 결합 문장을 받을 수 있어요 — 자리만 정해 놓아도 돼요."; rcDraw(); return; }
  RC.ctl?.abort(); const ctl = RC.ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 180000);
  RC.busy = true; RC.err = ""; rcDraw();
  const slots = baseSlots(RC.base), b = baseOf(RC.base), type = RC.base?.type;
  const lines = RC.targets.slice(0, 10).map((t, i) => { const s = slots.find(x => x.no === RC.nos[i]); return s ? `${i} | 외울 것: ${t.text}${t.def ? " (뜻: " + t.def + ")" : ""} | 매개: ${t.hook || "없음"}${t.pic ? " · 매개 그림: " + t.pic : ""} | 자리: ${slotLabel(s, type)} · 이름 ${s.name || "(빈칸 — 번호로만 부른다)"} · 메모 ${s.memo || "없음"}` : ""; }).filter(Boolean).join("\n");
  const prompt = `${type === "quick" ? "즉석 기반" : "기억의 궁전"} 「${b?.label || ""}」의 자리에 외울 것을 하나씩 결합한다. 짝마다 매개와 그 자리의 장소를 한 장면으로 엮은 짧은 결합 문장을 만든다.
볼트 노트(${MT_NOTES.join(" · ")})를 읽을 수 있으면 그 방식을 따르고, 못 읽으면 아래 줄임본을 따른다.
${mtRules(["palace", "combine", "mnem"])}
- 매개가 있으면 그 매개어를 장면에 그대로 넣는다. 매개가 없는 영어 문장은 핵심 단어 이미지를 영어 어순대로 잇는다. 한국어 뜻만 올리지 않는다.
- 그 자리에 실제로 있는 것(이름·메모)에 이미지를 건다. 자리 이름·장 이름은 새로 짓지 않는다.
- scene 은 한국어 한두 문장(120자 안쪽), 과장되고 눈에 보이게. why 는 해요체 한 문장(상상·구체·감각·감정 중 무엇으로 엮었는지).
[짝 — 번호 | 외울 것 | 매개 | 자리]
${lines}
출력 JSON만: {"pairs":[{"i":0,"scene":"…","why":"…"}]}`;
  try {
    const r = await sm.json(prompt, { where: "mac", modelTier: "default", cache: false, signal: ctl.signal });
    if (RC.ctl !== ctl) return;
    const ps = Array.isArray(r?.pairs) ? r.pairs : []; if (!ps.length) throw new Error("empty");
    rcSync();
    ps.forEach(x => { const i = +x.i; if (RC.targets[i] && x.scene && !String(RC.scenes[i] || "").trim()) { RC.scenes[i] = String(x.scene).slice(0, 200); RC.why[i] = String(x.why || "").slice(0, 120); } });
  } catch(e) { if (RC.ctl !== ctl) return; RC.err = e?.name === "AbortError" || e?.code === "cancelled" ? "너무 오래 걸려 멈췄어요 — 「다시 추천」을 눌러 주세요." : "결합 문장을 받지 못했어요 — 「다시 추천」을 눌러 주세요. 자리만 정해 놓아도 돼요."; }
  finally { clearTimeout(tm); if (RC.ctl === ctl) { RC.ctl = null; RC.busy = false; rcSync(); rcDraw(); } }
}
function rcPut(){
  rcSync();
  if (!canWrite()) { toast("기록 저장소에 연결된 뒤 놓을 수 있어요"); return; }
  const slots = baseSlots(RC.base), b = baseOf(RC.base), type = RC.base?.type; let n = 0, first = null;
  RC.targets.forEach((t, i) => {
    const no = RC.nos[i]; if (!no) return; const s = slots.find(x => x.no === no);
    const d = { kind: "place", base: RC.base, baseName: b?.label || RC.base.name, no, slot: s ? slotLabel(s, type) : no, slotName: s?.name || "", text: t.text, def: t.def || "", scene: String(RC.scenes[i] || "").trim().slice(0, 200), replace: !!RC.rep[i], src: t.src || {} };
    if (t.src?.proj) { d.proj = t.src.proj; d.i = t.src.i; }
    if (sendEdit(d)) { n++; first = first || no; }
  });
  const base = RC.base; shClose();
  toast(n ? `${n}개를 자리에 놓았어요 — 맥이 볼트 노트에 넣어요` : "놓을 자리가 없어요");
  if (n === 1 && base.type === "palace" && view() === "palace") { S.face = first; render(); }
}

/* ---------- 태스크 창 — 그 면을 열어 단계를 하나씩 ---------- */
const TK = { open: false, show: false };
function tkOpen(pid, i){ RC.open = false; RC.ctl?.abort(); Object.assign(TK, { open: true, pid, i: +i, show: false }); tkDraw(true); }
function tkDraw(focus){
  if (!TK.open) return;
  const pr = projects().find(x => x.id === TK.pid), it = pr && projItems(pr)[TK.i];
  if (!it) { shClose(); return; }
  const nx = itNext(it), type = pr.base?.type, s = it.no ? baseSlots(pr.base).find(x => x.no === it.no) : null, st = stages(), today = kday();
  const hide = nx === "review" && !TK.show;
  const steps = `<ol class="pj-steps">${PJ_STEP.map(([k, n]) => `<li class="${it.done[k] ? "ok" : nx === k ? "on" : ""}"><b>${esc(st[n]?.[1] || k)}</b>${it.done[k] ? ` <span class="small muted mono">✓ ${esc(String(it.done[k]).slice(5))}</span>` : ""}${nx === k && st[n]?.[2] ? `<br><span class="small">${esc(st[n][2])}</span>` : ""}</li>`).join("")}
    <li class="${nx === "review" ? "on" : itLearned(it) ? "ok" : ""}"><b>복습</b> <span class="small muted">단계 ${it.lv ?? 0}${it.due ? " · 다음 " + esc(String(it.due).slice(5)) : ""}${(it.lv ?? 0) >= 5 ? " · 장기 기억" : ""}</span></li></ol>`;
  const L = it.lv ?? 0, okN = Math.min(5, L + 1);
  const act = nx === "place" ? `<button class="btn primary" data-tk="place">💡 자리 추천받고 놓기</button>`
    : nx === "review" ? (hide ? `<button class="btn primary" data-tk="show">떠올렸어요 — 보기</button>`
      : `<div class="ln-grade" style="grid-template-columns:1fr 1fr"><button class="btn ghost" data-tk="rv" data-m="✗">✗ 못 떠올림<small>내일 ${esc(lnMd(lnAdd(today, PJ_GAP[0])))} 다시</small></button><button class="btn primary" data-tk="rv" data-m="✓">✓ 떠올림<small>${okN < 5 ? "다음 " + esc(lnMd(lnAdd(today, PJ_GAP[okN]))) : "장기 기억"}</small></button></div>`)
    : nx ? `<button class="btn primary" data-tk="step" data-s="${nx}">✓ ${esc(stepName(nx, it))} 했어요</button>`
    : `<p class="small muted">${itLearned(it) ? `오늘은 할 게 없어요${it.due ? " — 다음 복습 " + esc(String(it.due).slice(5)) : ""}.` : ""}</p>`;
  shDraw(`<div class="meta"><h3 id="pjT" tabindex="-1">${esc(pr.name)} · ${it.i + 1}번</h3><button class="btn ghost sm" data-tk="close">닫기</button></div>
    ${s ? `<div class="pp-rec"><div class="meta"><b class="mono">${esc(slotLabel(s, type))}</b><span class="small">${s.name ? esc(s.name) : `<span class="muted">이름 빈칸</span>`}</span></div>${s.memo ? `<p class="small muted">${esc(s.memo)}</p>` : ""}</div>
      ${s.photo ? `<div class="ph place" style="max-height:34vh"><img src="${esc(s.photo)}" alt="장소 사진"></div>` : type === "palace" ? `<p class="small muted">이 면은 장소 사진이 없어요 — 장소 탭에서 찍어 두면 또렷해져요.</p>` : ""}` : `<p class="note">아직 자리가 없어요 — 먼저 자리에 놓아요.</p>`}
    ${it.def ? `<p class="small"><span class="muted">뜻 · </span>${esc(it.def)}</p>` : ""}
    ${hide ? `<p class="ln-hidden">자리를 보고 이 뜻의 문장을 소리 내어 먼저 말해 봐요.</p>` : `<p class="sent">${esc(it.text)}</p>${it.scene ? `<p class="scene-t">${esc(it.scene)}</p>` : ""}`}
    ${steps}
    ${act}
    ${s && type === "palace" ? `<div class="btns"><button class="btn ghost sm" data-tk="face">장소 탭에서 이 면 열기</button></div>` : ""}`, focus);
}
function tkStep(step, mark){
  const pr = projects().find(x => x.id === TK.pid), it = pr && projItems(pr)[TK.i]; if (!it) return;
  const today = kday(), d = { kind: "proj-step", proj: pr.id, name: pr.name, i: it.i, text: it.text, step, date: today };
  if (step === "mission") Object.assign(d, { lv: 0, due: lnAdd(today, PJ_GAP[0]) });
  if (step === "review") { const L = mark === "✓" ? Math.min(5, (it.lv ?? 0) + 1) : 0; Object.assign(d, { mark, lv: L, due: L < 5 ? lnAdd(today, PJ_GAP[L]) : "" }); }
  if (!sendEdit(d, step === "review" ? (mark === "✓" ? "✓ 떠올림 — 볼트 프로젝트 노트에 적어요" : "✗ — 내일 다시 나와요") : "볼트 프로젝트 노트에 적어요")) return;
  TK.show = false; tkDraw(true);
}

/* ---------- 누르기 ---------- */
document.addEventListener("click", e => {
  if (RC.open || TK.open) {
    if (e.target.id === "pjSheet") { shClose(); return; }   // 바깥(어두운 곳)을 누르면 닫기
  }
  const r = e.target.closest("[data-rc]");
  if (r) {
    const a = r.dataset.rc;
    if (a === "word") { const t = words().find(x => x.id === r.dataset.id); if (t) rcOpen([rcWord(t)]); return; }
    if (a === "face") { const p = curPal(); if (p) rcFaceOpen({ type: "palace", name: p.name }, r.dataset.no); return; }
    if (a === "mnem") { const id = r.dataset.id; shClose(); S.word = id; S.wq = "all"; MN.edit = null; if (view() !== "words") location.hash = "words"; else render(); setTimeout(() => document.getElementById("w-" + id)?.scrollIntoView({ block: "start", behavior: "smooth" }), 80); return; }
    if (!RC.open) return;
    rcSync();
    if (a === "cancel") { shClose(); return; }
    if (a === "newqb") { shClose(); PJ.qb = true; location.hash = "proj"; return; }
    if (a === "cand") { const c = RC.cands[+r.dataset.k]; if (!c) return; RC.targets = [c]; RC.step = "rec"; rcAssign(); rcDraw(true); rcAsk(); return; }
    if (a === "base") { const b = baseList().find(x => bKey(x) === r.dataset.k); if (!b) return; RC.base = baseRef(b); RC.fixed = {}; RC.rep = {}; RC.scenes = []; RC.why = []; rcAssign(); if (RC.step === "rec" && RC.ask) { rcDraw(); rcAsk(); } else rcDraw(); return; }
    if (a === "list") { RC.step = "list"; RC.pickI = 0; rcDraw(true); return; }
    if (a === "pickfor") { RC.step = "list"; RC.pickI = +r.dataset.i || 0; rcDraw(true); return; }
    if (a === "back") { RC.step = "rec"; rcDraw(true); return; }
    if (a === "pick" || a === "replace") {
      const no = a === "pick" ? r.dataset.no : RC.overNo, s = baseSlots(RC.base).find(x => x.no === no), i = RC.pickI;
      if (a === "pick" && s?.occ.length && !s.occ.includes(RC.targets[i]?.text)) { RC.overNo = no; RC.step = "over"; rcDraw(true); return; }
      if (RC.nos[i] !== no) { RC.scenes[i] = ""; RC.why[i] = ""; }
      Object.keys(RC.fixed).forEach(k => { if (RC.fixed[k] === no && +k !== i) delete RC.fixed[k]; });
      RC.fixed[i] = no; RC.rep[i] = a === "replace";
      rcAssign(); RC.step = "rec"; rcDraw(true);
      if (RC.ask && RC.targets.length === 1) rcAsk();
      return;
    }
    if (a === "again") { RC.scenes = []; RC.why = []; rcAsk(); return; }
    if (a === "put") { rcPut(); return; }
    return;
  }
  const t = e.target.closest("[data-tk]");
  if (t) {
    const a = t.dataset.tk;
    if (a === "open") { tkOpen(t.dataset.p, t.dataset.i); return; }
    if (!TK.open) return;
    const pr = projects().find(x => x.id === TK.pid), it = pr && projItems(pr)[TK.i];
    if (a === "close") { shClose(); return; }
    if (a === "show") { TK.show = true; tkDraw(); return; }
    if (a === "step") { tkStep(t.dataset.s); return; }
    if (a === "rv") { tkStep("review", t.dataset.m); return; }
    if (a === "place" && it) { rcOpen([{ kind: "proj", text: it.text, def: it.def, src: { proj: pr.id, i: it.i }, tag: pr.name }], { base: pr.base }); return; }
    if (a === "face" && it) { const k = pals().findIndex(x => x.name === pr.base.name); shClose(); if (k >= 0) { S.pal = k; keep(); } S.face = it.no; location.hash = "palace"; render(); setTimeout(() => document.getElementById("face")?.scrollIntoView({ block: "start", behavior: "smooth" }), 80); return; }
    return;
  }
  const b = e.target.closest("[data-pj]"); if (!b) return;
  const a = b.dataset.pj;
  pjFormSync(); qbSync();
  if (a === "openpal") { S.pal = +b.dataset.k || 0; S.face = null; keep(); location.hash = "palace"; }
  else if (a === "make") { PJ.make = true; render(); document.getElementById("pfName")?.focus(); }
  else if (a === "makecancel") { PJ.make = false; PJ.pf = null; document.activeElement?.blur?.(); render(); }
  else if (a === "pfbase" && PJ.pf) { PJ.pf.base = b.dataset.k; render(); }
  else if (a === "create") pjCreate();
  else if (a === "match") { const pr = projects().find(x => x.id === b.dataset.p); if (!pr) return; const un = projItems(pr).filter(it => !it.no);
    rcOpen(un.map(it => ({ kind: "proj", text: it.text, def: it.def, src: { proj: pr.id, i: it.i }, tag: pr.name })), { base: pr.base, ask: un.length <= 10 }); }
  else if (a === "add") {
    PJ.add = document.getElementById("pjAdd")?.value || "";
    const pr = projects().find(x => x.id === b.dataset.p), items = pjParse(PJ.add);
    if (!pr || !items.length) { toast("더할 항목을 한 줄에 하나씩 적어 주세요"); return; }
    document.activeElement?.blur?.();
    if (sendEdit({ kind: "proj-items", proj: pr.id, name: pr.name, items }, `항목 ${items.length}개를 볼트 프로젝트 노트에 넣어요`)) { PJ.add = ""; render(); }
  }
  else if (a === "qb") { PJ.qb = true; render(); document.getElementById("qbName")?.focus(); }
  else if (a === "qbcancel") { PJ.qb = false; PJ.qf = null; document.activeElement?.blur?.(); render(); }
  else if (a === "qbtype" && PJ.qf) { PJ.qf.type = b.dataset.k; PJ.qf.sug = []; render(); }
  else if (a === "qbn" && PJ.qf) { const f = PJ.qf, n = Math.max(3, Math.min(10, f.n + (+b.dataset.d || 0))); f.spots = Array.from({ length: n }, (_, i) => f.spots[i] || ""); f.n = n; render(); }
  else if (a === "qbsug" && PJ.qf) qbSuggest();
  else if (a === "qbuse" && PJ.qf) { const f = PJ.qf, v = f.sug[+b.dataset.k], i = f.spots.findIndex(s => !s.trim()); if (!v) return; if (i < 0) { toast("빈 칸이 없어요 — 자리 수를 늘리거나 칸을 비워요"); return; } f.spots[i] = v; f.sug = f.sug.filter(x => x !== v); render(); }
  else if (a === "qbmake" && PJ.qf) qbMake();
});
document.addEventListener("keydown", e => { if ((RC.open || TK.open) && e.key === "Escape") shClose(); });
/* 적는 중에 데이터가 들어와 다시 그려도 글이 지워지지 않게 — 칸마다 바로 상태에 옮겨 둔다 */
document.addEventListener("input", e => {
  const id = e.target?.id || "";
  if (id === "pjAdd") PJ.add = e.target.value;
  else if (/^pf/.test(id)) pjFormSync();
  else if (/^qb/.test(id)) qbSync();
});
