/* ── 보컬 코치: 「내 피드백 기준」 화면 (2026-12-19 동욱 「강약이 너무 … 쎄버려가지고 스타카토처럼 들린다 … 피드백의 부분들을 내가 처음에 세팅을 해서」) ──
   설정 #settings/habits · 오늘 첫 카드(정하기 · 내 기준 연습) · 판정 「내 기준」 묶음 · 마디 칸 표시 · 마디 창 근거 · 곡/구간 덮어쓰기 · 부르기 옆 한 줄.
   재기 = vc-habit.js(VCH) · 기준 목록과 숫자 = vc-habits.json · 저장 = vc.pref/main 의 habits { setAt, on: {id: {w, lv}}, free: [{id, text, map}] }
     + 곡 문서 habitOv { id: "off" }(곡 전체로 끔) · habitOff [{from, to, ids}](구간 · 자리로 끔).
   점수: 「꼭」 기준은 포인트(맞은 수 / 잰 수)에 한 칸씩 · 「보통」은 보여만 줌. 전체 · 음정 · 박자 점수는 그대로. */
const HBP = VCH.PRE;
const habitsOf = () => { const h = prefOf().habits || {}; return { setAt: h.setAt || "", on: h.on || {}, free: h.free || [] }; };
const habitsSet = () => !!habitsOf().setAt;
const habitRules = s => VCH.rules(habitsOf(), s);
const hbName = id => (HBP[id] || {}).name || "";
const hbShort = id => (HBP[id] || {}).short || "";
/* 걸린 기준 — 「보통」은 ✕ 만, 「꼭」은 ! 도 (피드백을 부를지 · 오늘 연습) */
const habitFails = t => ((t && t.habits && t.habits.res) || []).filter(h => h.st === "bad" || (h.w === "must" && h.st === "warn"));
/* 포인트 = 연습 포인트 + 「꼭」 기준 */
const ptsOfTake = t => { const R = t.res || {}, a = VCH.scoreAdd(t.habits && t.habits.res); return { ok: (R.pointsOk || 0) + a.ok, n: (R.pointsN || 0) + a.n }; };
const ptsTxt = t => { const p = ptsOfTake(t); return p.n ? p.ok + "/" + p.n : "—"; };

function saveHabits(patch){
  if (!LIVE.pref) { toast(db ? "설정을 아직 못 읽었어요 — 잠깐 뒤 다시 해 주세요" : "서버에 연결되지 않아 저장 못 했어요"); return Promise.resolve(false); }
  const H = Object.assign({}, habitsOf(), patch); if (!H.setAt) H.setAt = nowIso();
  const p = savePref({ habits: H }); render(); return p;
}
/* 곡 덮어쓰기 저장 — 곡 목록을 읽은 뒤에만(앱 규칙 19) */
function saveSongHabit(s, f){ if (!LIVE.song) { toast(db ? "곡을 아직 못 읽었어요 — 잠깐 뒤 다시 해 주세요" : "서버에 연결되지 않아 저장 못 했어요"); return; } f(s); saveSong(s); render(); }

/* ── 처음 카드 — 아직 안 정했으면 오늘 · 곡 넣기 끝에 ── */
function habitSetupCard(){
  if (habitsSet()) return "";
  return `<section class="card stack" id="hb-setup"><div class="sec-t"><span>내 피드백 기준</span></div>
    <p class="lead" style="font-size:16px">내 버릇 · 목표를 먼저 정해요</p>
    <p class="small">예: 「강약이 너무 세서 끊겨 들림」을 고르면 판정 맨 위와 Claude 피드백 맨 앞에서 그것부터 봐요.</p>
    <a class="btn full" href="#settings/habits">내 피드백 기준 정하기</a></section>`;
}

/* ── 설정 #settings/habits ── */
const HBOPEN = new Set();
document.addEventListener("toggle", e => { const d = e.target; if (d && d.dataset && d.dataset.hbopen) { if (d.open) HBOPEN.add(d.dataset.hbopen); else HBOPEN.delete(d.dataset.hbopen); } }, true);
VIEWS.habits = () => {
  head({ title: "내 피드백 기준", sub: "먼저 볼 버릇 · 목표 — 판정 · 피드백이 이것부터 봐요", back: ["#settings", "설정"] });
  const H = habitsOf(), D = VCH.DATA;
  const rows = D.presets.map(p => {
    const r = H.on[p.id], id = esc(p.id);
    const sw = `<button class="hb-sw" data-act="hb-tog" data-id="${id}" aria-pressed="${!!r}"><span class="hb-box" aria-hidden="true">${r ? "✓" : ""}</span><span class="t"><b>${esc(p.name)}</b><span class="tiny muted">${esc(p.means)}</span></span></button>`;
    if (!r) return `<div class="hb">${sw}</div>`;
    const rule = { id: p.id, w: r.w || p.default.w, lv: r.lv || p.default.lv };
    const seg = (act, list, cur, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(x => `<button data-act="${act}" data-id="${id}" data-v="${x.id}" aria-pressed="${cur === x.id}" class="${cur === x.id ? "on" : ""}">${esc(x.name)}</button>`).join("")}</div>`;
    return `<div class="hb on">${sw}<details class="fold" data-hbopen="${id}"${HBOPEN.has(p.id) ? " open" : ""}><summary>기준 · 중요도<span class="sum">${esc(VCH.summary(rule))}</span></summary><div class="in">
      <div class="stack tight"><span class="small">중요도</span>${seg("hb-w", D.weights, rule.w, "중요도")}<p class="limit">${D.weights.map(w => `${esc(w.name)} = ${esc(w.say)}`).join(" · ")}</p></div>
      <div class="stack tight"><span class="small">기준</span>${seg("hb-lv", D.levels, rule.lv, "기준")}</div>
      <ul class="hb-ex">${VCH.explain(p.id, rule.lv).map(t => `<li>${esc(t)}</li>`).join("")}</ul>
      <p class="limit">재는 값: ${esc(p.uses)} · ${esc(p.skip)}</p></div></details></div>`;
  });
  const free = H.free.map((f, i) => `<div class="hb-free"><span class="t"><b>${esc(f.text)}</b><span class="tiny muted">${f.map && HBP[f.map] ? esc(D.free.match.replace("{name}", hbName(f.map))) + (H.on[f.map] ? " — 켜져 있어요" : "") : esc(D.free.say)}</span></span>
      ${f.map && HBP[f.map] && !H.on[f.map] ? `<button class="btn" data-act="hb-tog" data-id="${esc(f.map)}">켜기</button>` : ""}<button class="iconbtn" data-act="hb-free-del" data-i="${i}" aria-label="「${esc(f.text)}」 지우기">${IC.x}</button></div>`).join("");
  const n = Object.keys(H.on).filter(k => HBP[k]).length;
  return `<section class="card flat stack tight"><p class="small">고른 기준은 <b>판정 맨 위</b>와 <b>Claude 피드백 맨 앞</b>에 나와요. 곡이나 소절마다 끌 수도 있어요(곡 화면에서 마디를 골라서).</p><p class="limit">${esc(D.scoreRule)}</p></section>
    <section class="stack tight"><div class="sec-t"><span>앱이 재는 기준</span><span class="tiny">${n ? `${n}개 켬` : "아직 안 켬"}</span></div><div class="group">${rows.join("")}</div></section>
    <section class="card stack"><div class="sec-t"><span>${esc(D.free.name)}</span></div>
      <p class="small">앱이 못 재는 버릇도 적어 두면 Claude 피드백이 같이 봐요. 재는 기준과 비슷하면 알려 줘요.</p>
      <div class="row"><input class="in" id="hb-free" maxlength="80" style="flex:1 1 200px" placeholder="${esc(D.free.hint)}" aria-label="버릇 · 목표 직접 적기"><button class="btn" data-act="hb-free-add">넣기</button></div>
      ${free ? `<div class="stack tight">${free}</div>` : ""}</section>
    <button class="btn pri big full" data-act="hb-done">${H.setAt ? "다 정했어요 — 오늘로" : "이대로 정하기"}</button>`;
};
ACT["hb-tog"] = b => { const H = habitsOf(), on = Object.assign({}, H.on), id = b.dataset.id, p = HBP[id]; if (!p) return;
  if (on[id] && !b.closest(".hb-free")) delete on[id]; else { on[id] = on[id] || { w: p.default.w, lv: p.default.lv }; HBOPEN.add(id); }
  saveHabits({ on }); };
ACT["hb-w"] = b => { const H = habitsOf(), on = Object.assign({}, H.on), id = b.dataset.id; if (!on[id]) return; on[id] = Object.assign({}, on[id], { w: b.dataset.v }); HBOPEN.add(id); saveHabits({ on }); };
ACT["hb-lv"] = b => { const H = habitsOf(), on = Object.assign({}, H.on), id = b.dataset.id; if (!on[id]) return; on[id] = Object.assign({}, on[id], { lv: b.dataset.v }); HBOPEN.add(id); saveHabits({ on }); };
ACT["hb-free-add"] = () => { const el = document.getElementById("hb-free"), text = (el && el.value || "").trim().slice(0, 80); if (!text) { toast("적을 말을 먼저 써 주세요"); return; }
  const H = habitsOf(); if (H.free.length >= 8) { toast("직접 적기는 8개까지예요 — 하나 지우고 넣어 주세요"); return; }
  el.value = ""; saveHabits({ free: H.free.concat([{ id: "f" + uid(), text, map: VCH.suggest(text) }]) }); };
ACT["hb-free-del"] = b => { const H = habitsOf(); saveHabits({ free: H.free.filter((f, i) => i !== +b.dataset.i) }); };
ACT["hb-done"] = () => { Promise.resolve(saveHabits({})).then(okd => { if (okd !== false) go("#today"); }); };
/* 설정 첫 화면 한 줄 — 접혀 있어도 지금 값(앱 규칙 7) */
function habitSettingsRow(){
  const R = VCH.rules(habitsOf(), null), F = habitsOf().free;
  const sum = R.length ? R.map(r => `${hbShort(r.id)}(${VCH.WN[r.w]})`).join(" · ") + (F.length ? ` · 직접 ${F.length}` : "") : habitsSet() ? "켠 기준 없음" + (F.length ? ` · 직접 ${F.length}` : "") : "아직 안 정함 — 정하면 판정 · 피드백이 그것부터 봐요";
  return `<a class="songrow" href="#settings/habits">${IC.score}<span class="t"><b>내 피드백 기준</b><span class="tiny muted">${esc(sum)}</span></span>${icx("chev", "chev")}</a>`;
}

/* ── 녹음 → 기준 재기(measureTake 가 부름) — 부를 때의 기준을 녹음에 남긴다 ── */
function habitTake(s, res){
  if (!res || res.silent) return null;
  const R = habitRules(s), F = habitsOf().free.map(f => f.text);
  if (!R.length && !F.length) return null;
  return { rules: R, res: VCH.evaluate(res, R, { off: VCH.offFn(s), points: pointsOf(s) }), free: F };
}

/* ── 판정 맨 위 「내 기준」 ── */
const HB_ORDER = { bad: 0, warn: 1, ok: 2, none: 3 };
function habitBlock(s, t){
  const X = t.habits;
  if (!X) return habitsSet() ? "" : `<a class="songrow" href="#settings/habits">${IC.score}<span class="t"><b>내 피드백 기준 정하기</b><span class="tiny muted">내 버릇을 정하면 판정 맨 위에서 그것부터 봐요</span></span>${icx("chev", "chev")}</a>`;
  const sid = esc(s.id), L = (X.res || []).slice().sort((a, b) => (a.w === "must" ? 0 : 1) - (b.w === "must" ? 0 : 1) || HB_ORDER[a.st] - HB_ORDER[b.st]);
  const rows = L.map(h => {
    const line = h.st === "none" ? (h.offN ? "이 구간은 꺼 뒀어요" : "이번엔 잴 곳이 없었어요") : VCH.countSay(h) + (h.where.length ? ` · ${h.where.join(", ")}마디` : "") + (h.ctx && h.id !== "choppy" ? ` · ${h.ctx}` : "");
    const first = (h.pos || [])[0], inner = `<span class="st ${h.st}" aria-label="${ST_WORD[h.st]}">${ST_ICON[h.st]}</span><span class="t"><b>${esc(hbName(h.id))}</b><span class="tiny muted num">${esc(line)}</span></span><span class="pill${h.w === "must" ? " must" : ""}">${esc(VCH.WN[h.w] || "")}</span>`;
    return first ? `<a class="hbr" href="#song/${sid}/take/${esc(t.id)}/m/${first}" aria-label="${esc(hbName(h.id))} ${ST_WORD[h.st]} — ${esc(line)} · 근거 보기">${inner}${icx("chev", "chev")}</a>` : `<div class="hbr">${inner}</div>`;
  }).join("");
  const free = (X.free || []).length ? `<p class="small"><span class="st none">말로만</span> ${esc(X.free.join(" · "))} — Claude 피드백에서만 봐요</p>` : "";
  return `<section class="card stack tight hbk" aria-label="내 기준"><div class="sec-t"><span>내 기준</span><a class="tiny" href="#settings/habits">기준 바꾸기</a></div>
    ${rows}${free}<p class="limit">꼭 = 포인트 점수에 들어가요 · 보통 = 보여만 줘요 · 부를 때 기준으로 잰 값이에요</p></section>`;
}
/* 마디 칸 작은 표시 — 이 마디에서 걸린 기준 */
function habitMarks(t, pos){
  return ((t.habits && t.habits.res) || []).filter(h => (h.pos || []).includes(pos) && h.st !== "ok" && h.st !== "none")
    .map(h => `<i class="hbm ${h.st}" title="내 기준">${ST_ICON[h.st]}${esc(hbShort(h.id))}</i>`).join("");
}
/* 마디 창 — 내 기준 근거 먼저(잰 값 · 목표) */
function habitSheet(s, t, m){
  const L = ((t.habits && t.habits.res) || []).filter(h => h.st !== "none"); if (!L.length) return "";
  const ev = [];
  L.forEach(h => { const p = HBP[h.id] || { kinds: {} }, here = (h.items || []).filter(x => x.pos === m.pos);
    if (!here.length) { ev.push(`<span class="k">내 기준 · ${esc(p.short)}</span><span class="v">이 마디는 안 걸림</span><span class="st ok">✓</span>`); return; }
    here.forEach(x => ev.push(`<span class="k">내 기준 · ${esc(p.short)} · ${esc(p.kinds[x.kind] || "")}</span><span class="v">${esc(x.val)}</span><span class="st ${h.st}">${ST_ICON[h.st]}</span>`));
    ev.push(`<span class="goal">목표 ${esc(h.goal)}${h.w === "must" ? " · 꼭" : ""}</span>`); });
  return `<div class="sec-t"><span>내 기준 먼저</span></div><div class="ev hb-ev">${ev.join("")}</div>`;
}

/* ── 곡 지도 — 고른 구간 · 곡 전체 덮어쓰기 ── */
/* 끈 자리 집합 ↔ 구간 줄 */
function offSet(s, id){ const S = new Set(); ((s.habitOff) || []).forEach(r => { if ((r.ids || []).includes(id)) for (let p = r.from; p <= r.to; p++) S.add(p); }); return S; }
function setOff(s, id, S){
  const keep = ((s.habitOff) || []).map(r => Object.assign({}, r, { ids: (r.ids || []).filter(x => x !== id) })).filter(r => r.ids.length);
  const P = [...S].sort((a, b) => a - b); let a = null, b = null;
  P.forEach(p => { if (a != null && p === b + 1) b = p; else { if (a != null) keep.push({ from: a, to: b, ids: [id] }); a = b = p; } }); if (a != null) keep.push({ from: a, to: b, ids: [id] });
  if (keep.length) s.habitOff = keep; else delete s.habitOff;
}
function habitRangePanel(s, a, b){
  const R = habitRules(s); if (!R.length) return "";
  const ph = (s.phrases || []).find(p => p.from === a && p.to === b), where = ph ? "이 소절" : a === b ? "이 마디" : "이 구간";
  const on = id => { const S = offSet(s, id); for (let p = a; p <= b; p++) if (!S.has(p)) return true; return false; };
  return `<div class="stack tight"><div class="sec-t"><span>내 기준 · ${where}</span></div><div class="chips">${R.map(r => `<button class="chip" data-act="hb-off" data-sid="${esc(s.id)}" data-a="${a}" data-b="${b}" data-id="${esc(r.id)}" aria-pressed="${on(r.id)}">${esc(hbShort(r.id))}${on(r.id) ? "" : " · 끔"}</button>`).join("")}</div>
    <p class="limit">켜진 것만 ${where}에서 재요. 예: 「${where}은 일부러 끊어 불러요」 → 「끊겨 들림」을 꺼요.</p></div>`;
}
ACT["hb-off"] = b => { const s = songOf(b.dataset.sid), a = +b.dataset.a, z = +b.dataset.b, id = b.dataset.id; if (!s) return;
  saveSongHabit(s, x => { const S = offSet(x, id); let all = true; for (let p = a; p <= z; p++) if (!S.has(p)) all = false; for (let p = a; p <= z; p++) { if (all) S.delete(p); else S.add(p); } setOff(x, id, S); }); };
function habitSongRow(s){
  const R = VCH.rules(habitsOf(), null); if (!R.length) return "";
  const ov = s.habitOv || {};
  return `<div class="stack tight"><span class="small">내 기준 · 이 곡 전체</span><div class="chips">${R.map(r => `<button class="chip" data-act="hb-song" data-sid="${esc(s.id)}" data-id="${esc(r.id)}" aria-pressed="${ov[r.id] !== "off"}">${esc(hbShort(r.id))}${ov[r.id] === "off" ? " · 끔" : ""}</button>`).join("")}</div>
    <p class="limit">이 곡에서 안 볼 기준을 꺼요. 소절 하나만 끄려면 위 마디 칸에서 소절을 골라요.</p></div>`;
}
ACT["hb-song"] = b => { const s = songOf(b.dataset.sid), id = b.dataset.id; if (!s) return; saveSongHabit(s, x => { const ov = Object.assign({}, x.habitOv || {}); if (ov[id] === "off") delete ov[id]; else ov[id] = "off"; if (Object.keys(ov).length) x.habitOv = ov; else delete x.habitOv; }); };
const habitSongSum = s => { const R = habitRules(s); return R.length ? `내 기준 ${R.length}개` : ""; };

/* 부르기 옆 한 줄 — 이번에 볼 내 기준 */
function habitSingLine(s){ const R = habitRules(s); if (!R.length) return "";
  return `<p class="small hb-sing"><b>내 기준</b> ${R.map(r => esc(hbShort(r.id)) + (r.w === "must" ? " (꼭)" : "")).join(" · ")}</p>`; }

/* ── 오늘 연습 — 「꼭」 기준이 같은 소절에서 계속 안 되면 그 소절을 오늘 한 가지로 ──
   최근 14일 녹음에서 (곡 · 소절 · 기준)마다 안 된 횟수를 세고, 마지막도 안 됐고 2번 넘게 안 된 것 중 가장 많은 것 */
function habitFocus(){
  const must = new Set(VCH.rules(habitsOf(), null).filter(r => r.w === "must").map(r => r.id)); if (!must.size) return null;
  const since = new Date(Date.now() - 14 * 86400000).toISOString(), K = {};
  Object.values(TAKES).filter(t => t && !t.gone && t.at >= since && t.habits && t.res && !t.res.silent && songOf(t.song)).sort((a, b) => String(a.at).localeCompare(String(b.at))).forEach(t => {
    const s = songOf(t.song), P = s.phrases || [], phOf = pos => P.findIndex(p => pos >= p.from && pos <= p.to);
    (t.habits.res || []).forEach(h => {
      if (!must.has(h.id) || h.st === "none") return;
      const fail = h.st === "bad" || h.st === "warn"; let keys;
      if (fail) { keys = [...new Set((h.pos || []).map(phOf).filter(k => k >= 0).map(k => "p" + (k + 1)))]; const out = (h.pos || []).filter(p => phOf(p) < 0); if (out.length) keys.push(`m${Math.min(...out)}-${Math.max(...out)}`); }
      else keys = P.map((p, k) => p.from <= t.to && p.to >= t.from ? "p" + (k + 1) : "").filter(Boolean);
      keys.forEach(k => { const e = K[s.id + "|" + k + "|" + h.id] || (K[s.id + "|" + k + "|" + h.id] = { s, scope: k, id: h.id, fails: 0, tries: 0, cnt: 0 });
        e.tries++; e.last = fail; e.at = t.at; if (fail) { e.fails++; e.cnt += h.n || 0; e.tid = t.id; } });
    });
  });
  const C = Object.values(K).filter(e => e.last && e.fails >= 2 && scopeOf(e.s, e.scope)).sort((a, b) => b.fails - a.fails || String(b.at).localeCompare(String(a.at)));
  return C[0] || null;
}
function habitFocusCard(F){
  const s = F.s, sc = scopeOf(s, F.scope), p = HBP[F.id], reps = sc.idx || sc.kind === "all" ? 1 : prefOf().reps;
  let mins = 0; try { const sp = VCSONG.span(tlOf(s), sc.from, sc.to, 0); mins = Math.max(1, Math.round(((sp.endMs - sp.startMs) * reps * 2 + 60000) / 60000)); } catch (e) {}
  const avg = F.fails ? Math.round(F.cnt / F.fails * 10) / 10 : 0;
  return `<section class="card hero stack" id="hb-focus"><p class="sub">오늘 한 가지 · 내 기준${mins ? ` · 약 ${mins}분` : ""}</p><p class="lead">${esc(s.title)} · ${esc(sc.label)}</p>
    <div class="mark sm"><b>바꿀 한 가지 · 「${esc(p.name)}」</b><p>${esc(p.tip)}</p></div>
    <p class="small num"><span class="muted">최근 ${F.tries}번 중</span> <b>${F.fails}번 안 됨</b> <span class="muted">· 한 번에 평균 ${avg}번 걸림 → 목표 0번</span></p>
    <a class="btn pri big full" href="#song/${esc(s.id)}/sing/${esc(F.scope)}">${esc(sc.label)} 부르기${reps > 1 ? ` · ${reps}번 반복` : ""}</a>
    ${F.tid ? `<a class="btn full" href="#song/${esc(s.id)}/take/${esc(F.tid)}">지난 판정 보기</a>` : ""}</section>`;
}

/* ── Claude 피드백 요청 줄 — 내 기준을 맨 앞에 ── */
function habitPromptLines(t){
  const X = t.habits; if (!X) return [];
  const L = ["## 내 기준 — 동욱이 먼저 봐 달라고 정한 버릇 · 목표 (이것부터)"];
  (X.res || []).forEach(h => { const p = HBP[h.id]; if (!p) return;
    const st = { ok: "✓ 됨", warn: "! 거의", bad: "✕ 안 됨", none: "— 못 잼" }[h.st];
    let line = `- [${h.id}] 「${p.name}」 ${VCH.WN[h.w]} · ${VCH.LV[h.lv]} 기준 · ${st}`;
    if (h.st === "none") line += h.offN ? " (이 구간은 일부러 끔)" : " (잴 음이 없음)";
    else line += ` · ${VCH.countSay(h)}${h.where.length ? ` · 자리 ${h.pos.join(", ")}` : ""} · 목표 ${h.goal}`;
    if (h.items && h.items.length) line += " · 근거: " + h.items.slice(0, 6).map(x => `자리 ${x.pos} ${x.val}`).join(" / ");
    if (h.ctx) line += ` · 참고: ${h.ctx}`;
    L.push(line); });
  if ((X.free || []).length) L.push(`- 직접 적은 것(앱이 숫자로 못 잼 — 말로만 짚고, 짐작이라고 말할 것): ${X.free.join(" / ")}`);
  return L.length > 1 ? L : [];
}
