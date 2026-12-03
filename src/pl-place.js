/* ───────── 장소 사진 → 어느 면에 넣을지 추천 · 확인 (2026-12-03 동욱 「사진을 찍으면 장에 해당하는 면을 추천해주고 컨펌」) ─────────
   궁전 탭 「📷 장소 사진 찍기·올리기」 또는 펼친 면의 「장소 사진 찍기·고르기」 → 바로 보내지 않고 아래 창을 띄운다.
   추천 순서: 펼친 면에서 찍었으면 그 면 → Brainy가 사진을 보고 면 이름·장소 메모와 맞는 면(클라우드, 사진 한 장 · 빠른 급)
             → 맞는 게 없거나 못 보면 걷는 순서상 다음 빈 면(장소 사진 없는 면).
   「이 면에 넣기」를 눌렀을 때만 pl.up {kind: "f"} — 맥이 볼트 「궁전 사진/<궁전>/<장-면>.jpg」에. 사진이 있는 면이면 바꿀지 한 번 더 묻는다.
   장·면 이름은 동욱이 정한다 — 추천은 이름을 짓지 않고, 비어 있으면 「장 이름 빈칸」처럼 보인다. */
const PP = { open: false };
const ppFace = s => `${s.ch}장-${String(s.no).split("-")[1] || s.no}면`;
const ppHas = (p, s) => !!imgOf(imgKey("f", p.name, s.no));
function ppChName(p, n){
  const pend = EDITS.filter(x => x.kind === "chname" && x.palace === p.name && +x.ch === n && x.status === "올림").pop();
  return pend ? pend.name : p.chapters.find(c => c.n === n)?.name || "";
}
function ppNextEmpty(p, d){ return d.slots.find(s => !ppHas(p, s)) || null; }

async function ppStart(file, openNo){
  const p = curPal(); if (!p || !file) return;
  if (!canWrite() || !db.send) { toast("기록 저장소에 연결된 뒤 올릴 수 있어요"); return; }
  const img = await shrink(file);
  if (!img) { toast("사진을 읽지 못했어요 — JPEG·PNG로 골라 주세요"); return; }
  PP.ctl?.abort();
  const d = palData(p), empty = ppNextEmpty(p, d), opened = openNo && d.slots.find(s => s.no === openNo);
  Object.assign(PP, { open: true, pal: p.name, img, step: "rec", ai: "", aiNote: "", ctl: null, moved: false });
  if (opened) { PP.no = opened.no; PP.why = "지금 펼친 면이에요"; }
  else if (empty) { PP.no = empty.no; PP.why = "사진 없는 다음 면이에요 (걷는 순서)"; }
  else { PP.no = ""; PP.why = "모든 면에 사진이 있어요 — 「다른 면 고르기」로 바꿀 면을 골라 주세요"; }
  ppDraw(true);
  if (!opened) ppAsk(p, d);
}

/* Brainy가 사진을 보고 면 이름·장소 메모와 맞는 면을 고른다 — 맞는 게 없으면 빈 값 (이름은 짓지 않는다) */
async function ppAsk(p, d){
  const cand = d.slots.filter(s => s.name || s.memo);
  if (!cand.length) { PP.aiNote = "면 이름·장소 메모가 적힌 면이 없어 사진 내용으로는 고르지 않았어요"; ppDraw(); return; }
  const sm = await Promise.resolve(window.claude?.use?.("sample")).catch(() => null);
  if (!sm?.json || !PP.open) return;
  const ctl = PP.ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000);
  PP.ai = "busy"; ppDraw();
  const lines = d.slots.map(s => `${s.no} | 장: ${ppChName(p, s.ch) || "(빈칸)"} | 면 이름: ${s.name || "(빈칸)"} | 장소 메모: ${s.memo || "(없음)"} | 장소 사진: ${ppHas(p, s) ? "있음" : "없음"}`).join("\n");
  const prompt = `기억의 궁전 「${p.name}」의 장소 사진 한 장이다. 아래 면 목록(번호 | 장 | 면 이름 | 장소 메모 | 사진 유무)에서 이 사진에 보이는 장소가 면 이름이나 장소 메모와 분명히 맞는 면을 하나 고른다.
- 면 이름·장소 메모에 적힌 물건·자리가 사진에 보일 때만 고른다. 애매하면 고르지 않는다 (no 를 빈 문자열로).
- 맞는 면이 여럿이면 장소 사진이 없는 면, 그다음 번호가 앞선 면.
- 이름을 새로 짓지 않는다. 목록에 있는 번호만 쓴다.
- why 는 한국어 해요체 한 문장(40자 안쪽): 사진의 무엇이 그 면의 어떤 말과 맞는지.
출력: {"no": "1-3", "why": "…"}

${lines}`;
  try {
    const blob = await (await fetch(PP.img)).blob();
    const r = await sm.json(prompt, { images: [blob], modelTier: "quick", cache: false, signal: ctl.signal });
    if (PP.ctl !== ctl || !PP.open) return;
    const hit = d.slots.find(s => s.no === faceKey(r?.no));
    if (hit) {
      if (!PP.moved) { PP.no = hit.no; PP.why = String(r.why || "사진이 이 면의 이름·장소 메모와 맞아 보여요").slice(0, 80); }
      else PP.aiNote = `Brainy는 사진이 ${ppFace(hit)}과 맞아 보인대요`;
      PP.ai = "hit";
    } else { PP.ai = "miss"; PP.aiNote = "사진과 분명히 맞는 면 이름·장소 메모가 없어 사진 없는 다음 면을 골랐어요"; }
  } catch(e) {
    if (PP.ctl !== ctl || !PP.open) return;
    PP.ai = "miss"; PP.aiNote = "Brainy가 사진을 보지 못해 사진 없는 다음 면을 골랐어요";
  } finally { clearTimeout(t); if (PP.ctl === ctl) { PP.ctl = null; ppDraw(); } }
}

function ppClose(){
  PP.ctl?.abort(); PP.ctl = null; PP.open = false; PP.img = "";
  document.getElementById("ppSheet")?.remove(); document.body.style.overflow = "";
}

function ppFaceBox(p, s, rec){
  const ch = ppChName(p, s.ch), has = ppHas(p, s);
  return `<div class="pp-rec">
    <div class="meta"><b class="mono" style="font-size:18px">${esc(ppFace(s))}</b>${rec ? `<span class="pill acc">추천</span>` : ""}<span class="pill${has ? " warn" : ""}">${has ? "사진 있음" : "빈 면"}</span></div>
    <p class="small"><span class="muted">장</span> ${ch ? esc(ch) : `<span class="muted">장 이름 빈칸</span>`} · <span class="muted">면</span> ${s.name ? esc(s.name) : `<span class="muted">면 이름 빈칸</span>`}</p>
    <p class="small${s.memo ? "" : " muted"}">${s.memo ? esc(s.memo) : "장소 메모 없음"}</p>
  </div>`;
}

function ppDraw(focus){
  if (!PP.open) return;
  const p = pals().find(x => x.name === PP.pal); if (!p) { ppClose(); return; }
  const d = palData(p), s = d.slots.find(x => x.no === PP.no);
  let el = document.getElementById("ppSheet");
  if (!el) { el = document.createElement("div"); el.id = "ppSheet"; el.className = "pp-back"; document.body.appendChild(el); document.body.style.overflow = "hidden"; }
  let body;
  if (PP.step === "list") {
    body = `<div class="meta"><h3 id="ppT" tabindex="-1">어느 면에 넣을까요?</h3><button class="btn ghost sm" data-pp="back">← 돌아가기</button></div>
      ${p.chapters.map(c => `<div class="stack" style="gap:4px"><span class="lbl" style="margin:8px 0 0">${c.n}장 · ${ppChName(p, c.n) ? esc(ppChName(p, c.n)) : "장 이름 빈칸"}</span>
        <div class="list">${d.slots.filter(x => x.ch === c.n).map(x => `<button class="row pp-row${x.no === PP.no ? " on" : ""}" data-pp="pick" data-no="${esc(x.no)}" aria-pressed="${x.no === PP.no}">
          <span class="mono" style="min-width:4.6em;color:var(--accent)">${esc(ppFace(x))}</span>
          <div class="t"><b${x.name ? "" : ` class="muted"`}>${x.name ? esc(x.name) : "면 이름 빈칸"}</b><span>${x.memo ? esc(x.memo) : "장소 메모 없음"}</span></div>
          <span class="pill${ppHas(p, x) ? " warn" : ""}">${ppHas(p, x) ? "사진 있음" : "빈 면"}</span></button>`).join("")}</div></div>`).join("")}`;
  } else if (PP.step === "over" && s) {
    body = `<h3 id="ppT" tabindex="-1">${esc(ppFace(s))}에는 이미 사진이 있어요</h3>
      <p class="small">새 사진으로 바꿀까요? 볼트의 지금 사진(「${esc(s.no)}.jpg」)이 새 사진으로 덮여요.</p>
      <div class="pp-two"><div><span class="lbl">지금 사진</span><div class="ph place"><img src="${esc(imgOf(imgKey("f", p.name, s.no)))}" alt="지금 장소 사진"></div></div>
        <div><span class="lbl">새 사진</span><div class="ph place"><img src="${esc(PP.img)}" alt="새로 찍은 사진"></div></div></div>
      <div class="btns"><button class="btn primary" data-pp="put">바꾸기</button><button class="btn ghost" data-pp="back">아니요</button></div>`;
  } else {
    const busy = PP.ai === "busy";
    body = `<div class="meta"><h3 id="ppT" tabindex="-1">이 사진, 어느 면에 넣을까요?</h3></div>
      <div class="ph place${busy ? " busy" : ""}"><img src="${esc(PP.img)}" alt="찍은 장소 사진"></div>
      ${s ? ppFaceBox(p, s, true) : ""}
      <p class="small" role="status">${busy ? "Brainy가 사진을 보고 면 이름·장소 메모와 맞는 면을 찾는 중이에요… 지금 추천으로 넣어도 돼요." : esc(PP.why)}</p>
      ${!busy && PP.aiNote ? `<p class="small muted">${esc(PP.aiNote)}</p>` : ""}
      <div class="btns pp-btns"><button class="btn primary" data-pp="ok" ${s ? "" : "disabled"}>이 면에 넣기</button>
        <button class="btn ghost" data-pp="list">다른 면 고르기</button><button class="btn ghost" data-pp="cancel">취소</button></div>`;
  }
  el.innerHTML = `<div class="pp" role="dialog" aria-modal="true" aria-labelledby="ppT">${body}</div>`;
  if (focus) { el.querySelector(".pp").scrollTop = 0; el.querySelector("#ppT")?.focus({ preventScroll: true }); }
}

function ppPut(){
  const p = pals().find(x => x.name === PP.pal), no = PP.no; if (!p || !no) return;
  const img = PP.img; ppClose();
  S.face = no; if (view() !== "palace") location.hash = "palace";
  upImg(img, { kind: "f", palace: p.name, no }, imgKey("f", p.name, no));
  setTimeout(() => document.getElementById("face")?.scrollIntoView({ block: "start", behavior: "smooth" }), 60);
}

document.addEventListener("click", e => {
  if (!PP.open) return;
  if (e.target.id === "ppSheet") { ppClose(); return; }   // 바깥(어두운 곳)을 누르면 취소
  const b = e.target.closest("[data-pp]"); if (!b) return;
  const a = b.dataset.pp, p = pals().find(x => x.name === PP.pal);
  if (a === "cancel") { ppClose(); return; }
  if (a === "list") { PP.step = "list"; ppDraw(true); return; }
  if (a === "back") { PP.step = "rec"; ppDraw(true); return; }
  if (a === "pick") { if (b.dataset.no !== PP.no) { PP.no = b.dataset.no; PP.why = "직접 고른 면이에요"; PP.moved = true; } PP.step = "rec"; ppDraw(true); return; }
  if (a === "ok") { const s = p && palData(p).slots.find(x => x.no === PP.no); if (!s) return; if (ppHas(p, s)) { PP.step = "over"; ppDraw(true); } else ppPut(); return; }
  if (a === "put") ppPut();
});
document.addEventListener("keydown", e => { if (PP.open && e.key === "Escape") ppClose(); });
document.addEventListener("change", e => {
  if (e.target?.id !== "upP") return;
  const f = e.target.files?.[0]; e.target.value = ""; if (f) ppStart(f, null);
});
