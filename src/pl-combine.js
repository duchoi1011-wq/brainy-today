/* ───────── 「이렇게 결합해서 외우세요」 — 외울 것을 빈 면과 짝지어 한 장면으로 (2026-12-03 동욱 「외워야 될 사항들이 면과 매칭돼서 추천 버튼」) ─────────
   외울 것 = 오늘 복습할 매개 단어 + 이 궁전 회화장 문장 중 아직 면이 없는 것 (이미 놓였거나 놓는 중인 것은 뺀다).
   버튼: 오늘 탭 (오늘 외울 것 몇 개를 한꺼번에) · 매개 탭 단어 펼침 (그 단어 → 어느 면) · 궁전 탭 빈 면 펼침 (그 면 → 무엇을).
   먼저 걷는 순서대로 짝을 지어 바로 보여 주고, Brainy(클라우드)가 면 이름·장소 메모와 소리 고리·매개 그림을 보고 더 맞는 짝과 결합 장면 글로 바꾼다.
   바로 저장하지 않는다 — 「이 면에 놓기」를 눌렀을 때만 pl.edit {kind: "place"} → 맥 palace_app.py 가 궁전 노트 그 면의 「놓은 문장」 칸에,
   문장이면 회화장 표의 면 · 장면 이미지 칸에도. 이미 무언가 놓인 면이면 바꿀지 한 번 더 묻는다 (replace: true).
   매개가 없는 단어는 짝을 짓지 않고 「매개 먼저 정하기」로 매개 탭 그 단어를 연다. 장·면 이름은 짓지 않는다 (빈칸이면 빈칸). */
const CB = { open: false };
const cbKey = t => (/단어$/.test(t.cat || "") ? "w:" + t.id : "s:" + t.term);
const cbIsWord = t => /단어$/.test(t.cat || "");
const cbBusyFace = (d, s) => !!(d.byFace[s.no] || s.placed);
function cbItems(p, d){
  const placed = d.slots.map(s => String(s.placed || "")).filter(Boolean);
  const used = t => faceKey(t.face) || placed.some(x => x.includes(t.term)) || EDITS.some(x => x.kind === "place" && x.status === "올림" && x.term === t.term);
  const sent = d.sent.filter(t => t.term && !used(t));
  const ws = words().filter(t => isDue(t) && !used(t));
  return { ready: [...sent, ...ws.filter(t => t.hook)], nohook: ws.filter(t => !t.hook) };
}
const cbEmpty = d => d.slots.filter(s => !cbBusyFace(d, s));
const cbFind = k => FOREIGN.find(t => cbKey(t) === k) || null;

function cbStart(kind, arg){
  const p = curPal(); if (!p) return;
  const d = palData(p), its = cbItems(p, d), empty = cbEmpty(d);
  CB.ctl?.abort();
  Object.assign(CB, { open: true, pal: p.name, kind, arg, step: "rec", cur: -1, ai: "", note: "", ctl: null, later: false, cards: [], need: [], avoid: CB.open ? CB.avoid : [] });
  if (kind === "word") {
    const t = words().find(x => x.id === arg); if (!t) { cbClose(); return; }
    if (!t.hook) CB.need = [t];
    else { const s = empty[0]; CB.cards = [{ k: cbKey(t), no: s?.no || "", scene: "", why: s ? "걷는 순서상 다음 빈 면이에요" : "빈 면이 없어요 — 「다른 면 고르기」로 골라 주세요" }]; }
    if (CB.cards.length) cbAsk(p, CB.cards.map(c => cbFind(c.k)), empty.slice(0, 30), 1, null);
  } else if (kind === "face") {
    const s = d.slots.find(x => x.no === arg); if (!s) { cbClose(); return; }
    const t = its.ready[0];
    if (t) { CB.cards = [{ k: cbKey(t), no: s.no, scene: "", why: "외울 것 중 맨 앞이에요" }]; cbAsk(p, its.ready.slice(0, 12), [s], 1, null); }
    else CB.note = its.nohook.length ? "이 면에 놓을 것이 없어요 — 오늘 복습할 단어는 매개부터 정해 주세요." : "지금 면에 놓을 것이 없어요 — 오늘 복습할 단어와 면 없는 회화 문장이 없어요.";
    CB.need = its.nohook.slice(0, 5);
  } else {
    const pick = its.ready.slice(0, 3);
    CB.cards = pick.map((t, i) => ({ k: cbKey(t), no: empty[i]?.no || "", scene: "", why: empty[i] ? "걷는 순서상 다음 빈 면이에요" : "빈 면이 모자라요 — 「다른 면 고르기」로 골라 주세요" }));
    CB.need = its.nohook.slice(0, 5);
    if (!pick.length) CB.note = its.nohook.length ? "오늘 복습할 단어가 아직 매개가 없어요 — 매개를 먼저 정하면 면과 짝지어 드려요." : "지금 면에 놓을 것이 없어요 — 오늘 복습할 단어와 면 없는 회화 문장이 없어요.";
    else cbAsk(p, pick, empty.slice(0, 30), pick.length, null);
  }
  cbDraw(true);
}

/* Brainy가 면 이름·장소 메모와 매개를 보고 짝과 결합 장면을 고른다. only = 카드 하나의 장면만 다시 (다른 면을 고른 뒤) */
async function cbAsk(p, items, faces, n, only){
  if (!items.length || !faces.length) return;
  const sm = await Promise.resolve(window.claude?.use?.("sample")).catch(() => null);
  if (!sm?.json || !CB.open) { if (CB.open) { CB.note = "Brainy를 부를 수 없어 걷는 순서대로 짝지었어요 — 결합 장면은 직접 적어 주세요"; cbDraw(); } return; }
  const ctl = CB.ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 40000);
  CB.ai = "busy"; cbDraw();
  const keys = items.map((x, i) => "k" + (i + 1));
  const iLines = items.map((x, i) => cbIsWord(x)
    ? `${keys[i]} | 단어 | ${x.term} | 뜻: ${x.def || ""} | 소리 고리: ${x.hook || "(없음)"} | 매개 그림: ${x.pic || "(없음)"}`
    : `${keys[i]} | 문장 | ${x.term} | 뜻: ${x.def || ""} | 지금 장면 글: ${x.pic || "(없음)"}`).join("\n");
  const fLines = faces.map(s => `${s.no} | 장: ${ppChName(p, s.ch) || "(빈칸)"} | 면 이름: ${s.name || "(빈칸)"} | 장소 메모: ${s.memo || "(없음)"} | 장소 사진: ${ppHas(p, s) ? "있음" : "없음"}`).join("\n");
  const avoid = only ? "" : (CB.avoid || []).length ? `\n- 앞서 추천한 짝(${CB.avoid.join(", ")})과 다르게, 장면도 새로.` : "";
  const prompt = `기억의 궁전 「${p.name}」(${p.cat || p.for || ""}). 외울 것을 궁전의 면(장소)과 짝지어 한 장면으로 엮어 외우게 한다.
외울 것 (키 | 종류 | 외울 말 | 뜻 | 매개):
${iLines}

면 (번호 | 장 | 면 이름 | 장소 메모 | 장소 사진):
${fLines}

규칙:
- 짝 ${n}개. 외울 것 하나에 면 하나, 면이 겹치지 않게. 위 목록의 키·번호만 쓴다.
- 장소 메모의 물건·자리가 단어의 소리 고리·매개 그림이나 문장의 뜻과 잘 엮이는 면을 먼저, 비슷하면 번호가 앞선 면.
- scene: 그 면의 장소(장소 메모에 적힌 물건)에서 단어면 소리 고리와 매개 그림이, 문장이면 문장의 뜻이 벌어지는 한 장면. 크게·움직이게·웃기게. 한국어 한두 문장, 100자 안쪽. 단어면 소리 고리 말을 그대로 넣는다.
- 면 이름·장소 메모가 빈칸이면 장소를 지어내지 말고 「이 자리」라고 부른다. 장·면 이름을 새로 짓지 않는다.
- why: 왜 이 면인지 한국어 해요체 한 문장, 40자 안쪽.${avoid}
출력: {"recs": [{"key": "k1", "no": "1-3", "scene": "…", "why": "…"}]}`;
  try {
    const r = await sm.json(prompt, { cache: false, signal: ctl.signal });
    if (CB.ctl !== ctl || !CB.open) return;
    const recs = (Array.isArray(r?.recs) ? r.recs : []).map(x => ({ t: items[keys.indexOf(String(x?.key || ""))], s: faces.find(s => s.no === faceKey(x?.no)), scene: String(x?.scene || "").trim().slice(0, 200), why: String(x?.why || "").trim().slice(0, 80) })).filter(x => x.t && x.s);
    if (!recs.length) { CB.ai = "miss"; CB.note = "Brainy가 짝을 고르지 못해 걷는 순서대로 짝지었어요 — 결합 장면은 직접 적어 주세요"; return; }
    CB.ai = "hit";
    if (only) { const c = CB.cards[only.i]; if (c && c.k === only.k && c.no === only.no && !c.edited) c.scene = recs[0].scene; return; }
    const keep = CB.cards.filter(c => c.done || c.moved || c.edited), seen = new Set(keep.map(c => c.k)), taken = new Set(keep.map(c => c.no));
    const fresh = [];
    recs.forEach(x => { const k = cbKey(x.t); if (seen.has(k) || taken.has(x.s.no)) return; seen.add(k); taken.add(x.s.no); fresh.push({ k, no: x.s.no, scene: x.scene, why: x.why || "장소 메모와 매개가 잘 엮여요" }); });
    const rest = CB.cards.filter(c => !keep.includes(c) && !seen.has(c.k) && !taken.has(c.no));
    CB.cards = [...keep, ...fresh, ...rest];
    CB.avoid = CB.cards.map(c => `${cbFind(c.k)?.term || ""}→${c.no}`);
  } catch(e) {
    if (CB.ctl !== ctl || !CB.open) return;
    CB.ai = "miss"; CB.note = "Brainy가 답하지 못해 걷는 순서대로 짝지었어요 — 결합 장면은 직접 적어 주세요";
  } finally { clearTimeout(t); if (CB.ctl === ctl) { CB.ctl = null; cbDraw(); } }
}

function cbClose(){
  CB.ctl?.abort(); CB.ctl = null; CB.open = false;
  document.getElementById("cbSheet")?.remove(); document.body.style.overflow = "";
}
function cbOpenWord(id){
  cbClose(); S.word = id; S.wq = "all"; MN.edit = null; keep();
  if (view() !== "words") location.hash = "words"; else render();
  setTimeout(() => document.getElementById("w-" + id)?.scrollIntoView({ block: "start", behavior: "smooth" }), 80);
}

function cbCard(p, d, c, i){
  const t = cbFind(c.k), s = d.slots.find(x => x.no === c.no); if (!t) return "";
  const w = cbIsWord(t), fu = s ? imgOf(imgKey("f", p.name, s.no)) : "", wu = w ? imgOf(wKey(t)) : "";
  const ch = s ? ppChName(p, s.ch) : "";
  if (c.done) return `<div class="pp-rec"><p class="small">✓ <b>${esc(t.term)}</b> → ${s ? esc(ppFace(s)) : esc(c.no)} 에 놓아요 — 맥이 볼트 궁전 노트에 넣어요.</p></div>`;
  return `<div class="pp-rec cb-card">
    <div class="meta"><span class="pill ${w ? "gold" : "acc"}">${w ? "단어" : "문장"}</span><b>${esc(t.term)}</b><span class="muted" aria-hidden="true">→</span><b class="mono">${s ? esc(ppFace(s)) : "면 고르기"}</b>${s && cbBusyFace(d, s) ? `<span class="pill warn">놓인 것 있음</span>` : ""}</div>
    <p class="small muted">${esc(t.def || "")}</p>
    ${w ? `<p class="small"><span class="hook" style="font-size:15px">${esc(t.hook)}</span>${t.pic ? ` — ${esc(t.pic)}` : ""}</p>` : ""}
    ${s ? `<p class="small"><span class="muted">장</span> ${ch ? esc(ch) : `<span class="muted">장 이름 빈칸</span>`} · <span class="muted">면</span> ${s.name ? esc(s.name) : `<span class="muted">면 이름 빈칸</span>`}${s.memo ? ` · ${esc(s.memo)}` : ` · <span class="muted">장소 메모 없음</span>`}</p>` : ""}
    ${fu || wu ? `<div class="cb-pics">${fu ? `<div class="ph"><img src="${esc(fu)}" alt="장소 사진" loading="lazy"><span class="tag">장소</span></div>` : ""}${wu ? `<div class="ph"><img src="${esc(wu)}" alt="매개 그림" loading="lazy"><span class="tag">매개</span></div>` : ""}</div>` : ""}
    <label class="small muted">결합 장면 — 이 자리에서 ${w ? "소리 고리와 매개 그림이" : "문장이"} 벌어지는 모습
      <textarea class="pl-in cb-sc" data-i="${i}" maxlength="200" rows="3" placeholder="${CB.ai === "busy" ? "Brainy가 장면을 만드는 중이에요…" : "크게·움직이게·웃기게 — 장소의 물건과 엮어요"}">${esc(c.scene || "")}</textarea></label>
    ${c.why ? `<p class="small muted">${esc(c.why)}</p>` : ""}
    <div class="btns"><button class="btn primary sm" data-cb="ok" data-i="${i}" ${s ? "" : "disabled"}>이 면에 놓기</button><button class="btn ghost sm" data-cb="list" data-i="${i}">다른 면 고르기</button></div>
  </div>`;
}

function cbDraw(focus){
  if (!CB.open) return;
  const p = pals().find(x => x.name === CB.pal); if (!p) { cbClose(); return; }
  if (!focus && document.activeElement?.classList?.contains("cb-sc")) { CB.later = true; return; }   // 장면 글을 쓰는 중엔 다시 그리지 않는다
  CB.later = false;
  const d = palData(p), c = CB.cards[CB.cur], s = c && d.slots.find(x => x.no === c.no);
  let el = document.getElementById("cbSheet");
  if (!el) { el = document.createElement("div"); el.id = "cbSheet"; el.className = "pp-back"; document.body.appendChild(el); document.body.style.overflow = "hidden"; }
  let body;
  if (CB.step === "list" && c) {
    body = `<div class="meta"><h3 id="cbT" tabindex="-1">「${esc(cbFind(c.k)?.term || "")}」 어느 면에 놓을까요?</h3><button class="btn ghost sm" data-cb="back">← 돌아가기</button></div>
      ${p.chapters.map(ch => `<div class="stack" style="gap:4px"><span class="lbl" style="margin:8px 0 0">${ch.n}장 · ${ppChName(p, ch.n) ? esc(ppChName(p, ch.n)) : "장 이름 빈칸"}</span>
        <div class="list">${d.slots.filter(x => x.ch === ch.n).map(x => { const on = (d.byFace[x.no] || []).map(t => t.term).join(" / ") || x.placed || "";
          return `<button class="row pp-row${x.no === c.no ? " on" : ""}" data-cb="pick" data-no="${esc(x.no)}" aria-pressed="${x.no === c.no}">
          <span class="mono" style="min-width:4.6em;color:var(--accent)">${esc(ppFace(x))}</span>
          <div class="t"><b${x.name ? "" : ` class="muted"`}>${x.name ? esc(x.name) : "면 이름 빈칸"}</b><span>${on ? "놓인 것 · " + esc(on) : x.memo ? esc(x.memo) : "장소 메모 없음"}</span></div>
          <span class="pill${on ? " warn" : ""}">${on ? "놓인 것 있음" : "빈 면"}</span></button>`; }).join("")}</div></div>`).join("")}`;
  } else if (CB.step === "over" && c && s) {
    const on = (d.byFace[s.no] || []).map(t => t.term).join(" / ") || s.placed || "";
    body = `<h3 id="cbT" tabindex="-1">${esc(ppFace(s))}에는 이미 놓인 것이 있어요</h3>
      <p class="small"><span class="muted">지금</span> ${esc(on)}</p>
      <p class="small"><span class="muted">새로</span> <b>${esc(cbFind(c.k)?.term || "")}</b>${c.scene ? ` — ${esc(c.scene)}` : ""}</p>
      <p class="small">바꿀까요? 궁전 노트 이 면의 「놓은 문장」이 새것으로 바뀌어요.</p>
      <div class="btns"><button class="btn primary" data-cb="put" data-i="${CB.cur}">바꾸기</button><button class="btn ghost" data-cb="back">아니요</button></div>`;
  } else {
    const busy = CB.ai === "busy", left = CB.cards.filter(x => !x.done).length;
    const need = CB.need.length ? `<div class="stack" style="gap:6px"><span class="lbl" style="margin:0">매개가 없어 아직 못 짝지은 단어</span>
      <div class="list">${CB.need.map(t => `<div class="row" style="cursor:default"><div class="t"><b>${esc(t.term)}</b><span>${esc(t.def || "")}</span></div><button class="btn gold sm" data-cb="hook" data-id="${esc(t.id)}">매개 먼저 정하기</button></div>`).join("")}</div></div>` : "";
    body = `<div class="meta"><h3 id="cbT" tabindex="-1">이렇게 결합해서 외우세요</h3><button class="btn ghost sm" data-cb="cancel">닫기</button></div>
      ${CB.cards.length ? `<p class="small" role="status">${busy ? "Brainy가 면 이름·장소 메모와 매개를 보고 짝과 장면을 고르는 중이에요… 지금 짝으로 놓아도 돼요." : "놓기 전에 장면 글을 고쳐도 돼요. 「이 면에 놓기」를 눌러야 볼트에 들어가요."}</p>` : ""}
      ${CB.note ? `<p class="small muted">${esc(CB.note)}</p>` : ""}
      ${CB.cards.map((x, i) => cbCard(p, d, x, i)).join("")}
      ${need}
      <div class="btns">${left ? `<button class="btn ghost" data-cb="again" ${busy ? "disabled" : ""}>다시 추천</button>` : ""}<button class="btn ghost" data-cb="cancel">${left ? "취소" : "닫기"}</button></div>`;
  }
  const top = el.querySelector(".pp")?.scrollTop || 0;   // 맥 동기화로 다시 그려도 읽던 자리에 둔다
  el.innerHTML = `<div class="pp" role="dialog" aria-modal="true" aria-labelledby="cbT">${body}</div>`;
  if (focus) { el.querySelector(".pp").scrollTop = 0; el.querySelector("#cbT")?.focus({ preventScroll: true }); }
  else el.querySelector(".pp").scrollTop = top;
}

function cbPut(i){
  const p = pals().find(x => x.name === CB.pal), c = CB.cards[i]; if (!p || !c) return;
  const t = cbFind(c.k), d = palData(p), s = d.slots.find(x => x.no === c.no); if (!t || !s) return;
  const w = cbIsWord(t), scene = String(c.scene || "").trim();
  const ok = sendEdit({ kind: "place", palace: p.name, no: s.no, type: w ? "word" : "sentence", cat: t.cat, term: t.term, id: t.id || "", def: t.def || "",
    hook: w ? t.hook || "" : "", scene, replace: cbBusyFace(d, s) }, `「${t.term}」를 ${ppFace(s)}에 놓아요 — 볼트 궁전 노트에 넣어요`);
  if (!ok) return;
  c.done = true; CB.step = "rec"; CB.cur = -1;
  if (!CB.cards.some(x => !x.done) && !CB.need.length) { cbClose(); return; }
  cbDraw(true);
}

document.addEventListener("click", e => {
  const st = e.target.closest("[data-cb-start]");
  if (st) { cbStart(st.dataset.cbStart, st.dataset.arg || ""); return; }
  if (!CB.open) return;
  if (e.target.id === "cbSheet") { cbClose(); return; }   // 바깥(어두운 곳)을 누르면 취소
  const b = e.target.closest("[data-cb]"); if (!b) return;
  const a = b.dataset.cb, i = +b.dataset.i, p = pals().find(x => x.name === CB.pal);
  if (a === "cancel") { cbClose(); return; }
  if (a === "hook") { cbOpenWord(b.dataset.id); return; }
  if (a === "again") { cbStart(CB.kind, CB.arg); return; }
  if (a === "list") { CB.cur = i; CB.step = "list"; cbDraw(true); return; }
  if (a === "back") { CB.step = "rec"; cbDraw(true); return; }
  if (a === "pick") {
    const c = CB.cards[CB.cur], d = p && palData(p), s = d?.slots.find(x => x.no === b.dataset.no);
    if (c && s && s.no !== c.no) {
      CB.cards.forEach(x => { if (x !== c && !x.done && x.no === s.no) { x.no = ""; x.why = "면이 겹쳐서 비웠어요 — 「다른 면 고르기」로 골라 주세요"; } });
      Object.assign(c, { no: s.no, why: "직접 고른 면이에요", moved: true });
      if (!c.edited) { c.scene = ""; cbAsk(p, [cbFind(c.k)], [s], 1, { i: CB.cur, k: c.k, no: s.no }); }
    }
    CB.step = "rec"; cbDraw(true); return;
  }
  if (a === "ok") {
    const c = CB.cards[i], d = p && palData(p), s = d?.slots.find(x => x.no === c?.no); if (!s) return;
    if (cbBusyFace(d, s)) { CB.cur = i; CB.step = "over"; cbDraw(true); } else cbPut(i);
    return;
  }
  if (a === "put") cbPut(i);
});
document.addEventListener("input", e => {
  if (!e.target?.classList?.contains("cb-sc")) return;
  const c = CB.cards[+e.target.dataset.i]; if (c) { c.scene = e.target.value; c.edited = true; }
});
document.addEventListener("focusout", e => { if (CB.later && e.target?.classList?.contains("cb-sc")) setTimeout(() => { if (!document.activeElement?.classList?.contains("cb-sc")) cbDraw(); }, 0); });
document.addEventListener("keydown", e => { if (CB.open && e.key === "Escape") cbClose(); });
