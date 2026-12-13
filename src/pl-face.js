/* ───────── 궁전 탭 — 장마다 면 10개 격자 · 면을 누르면 그 자리 (palace.html 이 끼운다) ─────────
   면 하나 = 장소 사진(내가 찍음) · 면 이름 · 장소 메모 → 궁전 노트 「N장」 표 (pl.edit face · pl.up f)
            놓인 문장 · 장면 글 → 회화장 표 「장면 이미지」 (pl.edit scene) · 장면 그림 → GPT 가 그림 (pl.gen scene) 또는 직접 올림 (pl.up s)
   장 이름 ✎ → 장 목록 표 (pl.edit chname) · 「+ 장 더하기」 → 다음 장 면 10개 (pl.edit addch)
   이전 면 · 다음 면으로 걷는 순서대로 이어 본다.
   장 안의 면은 전화 다이얼처럼 놓는다 (dialPos — 1 2 3 / 4 5 6 / 7 8 9 / 0 자리에 10번째 면, 묶음마다 옅은 판).
   「💡 이렇게 결합해서 외우세요」 = 볼트 궁전 결합 규칙(mtRules)대로 장면을 추천 — 문장 속 핵심 단어 이미지를 원문 순서대로 잇고,
   모르는 단어는 단어장 매개(없으면 새 발음매개)로. 맥 Brainy가 먼저 받는다(볼트 노트를 직접 읽음). 고른 장면은 장면 글 칸으로 옮겨 넣는다. */
const FE = { ch: null };   // 이름을 고치는 중인 장 번호
const cbKey=(t,p=curPal(),no=S.face)=>JSON.stringify([p?.name,no,t.term]);
const CB = {};             // 결합 추천 {문장: {busy, r, err}}

function tileHtml(p, s, d, col){
  const t = d.byFace[s.no]?.[0], u = imgOf(imgKey("f", p.name, s.no));
  const o = d.has ? d.has(s) : !!(t || s.placed);
  const cls = (!o ? "e" : d.due.some(x=>faceKey(x.face)===s.no) ? "d" : "s") + (u ? " ph-on" : "") + (S.face === s.no ? " on" : "");
  return `<button class="tile ${cls}" data-tile="${esc(s.no)}"${col ? ` style="grid-column:${col}"` : ""} aria-pressed="${S.face === s.no}" aria-label="${esc(s.no)}면 ${esc(s.name || "")} ${o ? "놓인 것 있음" : "빈 면"}${u ? " · 장소 사진 있음" : ""}">
    ${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : ""}${s.pending ? `<i class="dot" title="볼트에 넣는 중"></i>` : ""}
    <span class="mono">${esc(s.no)}</span><small>${esc(s.name || (o ? "" : "빈 면"))}</small></button>`;
}
/* 한 장의 면 → 전화 다이얼 줄들 (번호가 없으면 장 안 순서로) */
function dialHtml(p, slots, d){
  const rows = {};
  slots.forEach((s, i) => { const k = faceN(s.no) || i + 1, pos = dialPos(k); (rows[pos.row] = rows[pos.row] || { g: pos.g, list: [] }).list.push({ s, col: pos.col }); });
  return `<div class="dial">${Object.keys(rows).map(Number).sort((a, b) => a - b).map(r => { const x = rows[r];
    return `<div class="dial-row" role="group"${DIAL_ROW[x.g] ? ` aria-label="${DIAL_ROW[x.g]}"` : ""}>${x.list.map(o => tileHtml(p, o.s, d, o.col)).join("")}</div>`; }).join("")}</div>`;
}
/* 장마다 문장 스테이지 진도 — 그 장 문장 중 스테이지 n 이상 */
function chStageHtml(slots, d){
  const ts = slots.flatMap(s => d.byFace[s.no] || []); if (!ts.length) return "";
  return `<div class="stg" role="list" aria-label="문장 스테이지 진도">${stages().map(([n, nm]) => { const k = ts.filter(t => stOf(t) >= +n).length;
    return `<span role="listitem" class="${k === ts.length ? "on" : ""}">${esc(n)} ${esc(nm)} <b class="mono">${k}/${ts.length}</b></span>`; }).join("")}</div>`;
}
/* 문장 속 단어 중 매개 단어장에 있는 것 — 결합 때 그 매개를 그대로 쓴다 */
function sentWords(t){
  const s = " " + String(t.term || "").toLowerCase().replace(/[^a-z'\s-]/g, " ").replace(/\s+/g, " ") + " ";
  return words().filter(w => { const k = String(w.term || "").toLowerCase().trim(); return k && s.includes(" " + k + " "); });
}
function cbHtml(t, k){
  const c = CB[cbKey(t)]; if (!c) return "";
  if (c.busy) return `<p class="small muted" role="status">Brainy가 볼트 방식대로 결합 장면을 만드는 중이에요…</p>`;
  if (c.err) return `<p class="note">${esc(c.err)}</p>`;
  const r = c.r || {}, chain = Array.isArray(r.chain) ? r.chain.filter(x => x && (x.en || x.img)) : [], used = Array.isArray(r.used) ? r.used : [];
  return `<div class="cb"><b>💡 이렇게 결합해서 외우세요</b>
    ${chain.length ? `<span class="small muted">이미지 순서 = 원문 순서</span><ol>${chain.map(x => `<li><b>${esc(x.en || "")}</b> → ${esc(x.img || "")}${x.hook ? ` <span class="hook" style="font-size:14px">(${esc(x.hook)})</span>` : ""}</li>`).join("")}</ol>` : ""}
    ${r.scene ? `<p class="scene-t">${esc(r.scene)}</p>` : ""}
    ${used.length ? `<div class="chips">${used.map(u => `<span class="pill gold">${esc(u)}</span>`).join("")}</div>` : ""}
    ${r.tip ? `<p class="small muted">${esc(r.tip)}</p>` : ""}
    <div class="btns">${r.scene ? `<button class="btn gold sm" data-fe="cbuse" data-k="${k}" data-term="${esc(t.term)}">장면 글 칸에 옮기기</button>` : ""}<button class="btn ghost sm" data-fe="cbclose" data-term="${esc(t.term)}">닫기</button></div></div>`;
}
async function cbAsk(p, s, t){
  const sm = await Promise.resolve(window.claude?.use?.("sample")).catch(() => null);
  if (!sm?.json) { toast("Brainy에 연결된 뒤 추천받을 수 있어요"); return; }
  const key=cbKey(t,p,s.no), c = CB[key] = { busy: true }; render();
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 180000);
  const dial = DIAL_ROW[dialOf(s).g] || "";
  const known = sentWords(t).map(w => `${w.term} = ${w.hook || "(매개 없음)"}${w.pic ? " · 그림: " + w.pic : ""}`).join("\n") || "(없음)";
  const others = (palData(p).byFace[s.no] || []).filter(x => x.term !== t.term).map(x => x.term).join(" / ");
  const prompt = `기억의 궁전 「${p.name}」 ${s.no}면${dial ? "(" + dial + ")" : ""}에 외울 항목 하나(영어·중국어·업무 내용 등)를 결합해 외우게 할 장면을 추천한다.
볼트 노트(${MT_NOTES.join(" · ")})를 읽을 수 있으면 그 방식을 따르고, 못 읽으면 아래 줄임본을 따른다.
${mtRules(["palace", "combine", "mnem"])}

[이 자리] 장: ${ppChName(p,s.ch)} · 면 이름: ${s.name || "(빈칸)"} · 장소 메모: ${s.memo || "(없음)"}${others ? " · 이 면에 이미 놓인 문장: " + others : ""}
- 이 자리에 실제로 있는 것에 이미지를 건다. 장·면 이름은 새로 짓지 않는다.
[문장] ${t.term}
[뜻] ${t.def}
[단어장에 이미 있는 매개 — 그대로 쓴다]
${known}
- 문장 속 핵심 단어를 하나씩 이미지로 바꾸고, 이미지가 나오는 순서를 원문 순서 그대로 잇는다.
- 모르는 단어(쉬운 기능어 말고)는 단어장 매개를 쓰고, 없으면 바른 발음매개를 새로 만들어 hook 에 적는다.
- 한국어 뜻만 장면에 올리지 않는다 — 이미지마다 원문 단어(또는 그 발음매개)를 가리켜야 한다.
- scene 은 이 자리에서 벌어지는 과장된 장면 한두 문장(200자 안쪽, 한국어).
- used 는 상상 · 구체 · 감각 · 감정 중 실제로 쓴 것. tip 은 해요체 한 문장(시험: 뜻 → 매개어 → 장면 → 원문 회상).
출력 JSON만: {"chain":[{"en":"원문 단어·덩어리","img":"그 자리의 이미지","hook":"발음매개(새로 만든 것만, 아니면 빈칸)"}],"scene":"…","used":["상상"],"tip":"…"}`;
  try {
    const r = await sm.json(prompt, { where: "mac", modelTier: "default", cache: false, signal: ctl.signal });
    if (CB[key] !== c) return;
    if (!r || !(r.scene || (Array.isArray(r.chain) && r.chain.length))) throw new Error("empty");
    c.r = r;
  } catch(e) { if (CB[key] !== c) return; c.err = e?.code === "cancelled" ? "너무 오래 걸려 멈췄어요 — 다시 눌러 주세요." : "추천을 받지 못했어요 — " + (e?.message && e.message !== "empty" ? e.message : "답이 비었어요") + ". 다시 눌러 주세요."; }
  finally { clearTimeout(tm); c.busy = false; render(); }
}

function faceHtml(p, s, d){
  const list = d.slots, i = list.findIndex(x => x.no === s.no), prev = list[i - 1], next = list[i + 1];
  const mi = pjOnFace(p.name, s.no), lf = lnOnFace(p.name, s.no);   // 이 면에 놓인 암기 프로젝트 항목 · 체화 줄 (2026-12-09)
  const ts = (d.byFace[s.no] || []).filter(t => !mi.some(x => x.it.text === t.term)), fk = imgKey("f", p.name, s.no), sk = imgKey("s", p.name, s.no);
  const chName = p.chapters.find(c => c.n === s.ch)?.name || "";
  const sents = ts.length ? (ts.length > 2 ? `<p class="note">이 면에 문장이 ${ts.length}개예요 — 한 면에 1~2개만 놓아요. 나머지는 회화장 표의 면 칸을 다음 빈 면으로 옮겨요.</p>` : "") + ts.map((t, k) => {
    const st = stOf(t), g = genOf(sk), kw = sentWords(t), cb = CB[cbKey(t)], nx = stages().find(([n]) => +n === st + 1);
    return `<div class="stack" style="gap:10px">
      <span class="lbl" style="margin:0">이 자리의 문장</span>
      <p class="sent">${esc(t.term)}</p>
      <p class="small">${esc(t.def)}</p>
      ${kw.length ? `<div class="chips" aria-label="단어장 매개">${kw.map(w => `<button class="chip" data-wopen="${esc(w.id)}">${esc(w.term)}${w.hook ? `<span>${esc(w.hook)}</span>` : `<span>매개 없음</span>`}</button>`).join("")}</div>` : ""}
      <label class="small muted">장면 — 문장 속 핵심 단어를 이미지로 바꿔 원문 순서대로 이 자리에 (모르는 단어는 발음매개로 · 한국어 뜻만 올리지 않기)
        <textarea class="pl-in" id="scTx${k}" maxlength="200" rows="3" placeholder="예: (I) 내가 접수대에 서자 (want) 원숭이가 손을 내밀고 (coffee) 커피가 분수처럼 솟는다">${esc(t.pic || "")}</textarea></label>
      <div class="btns"><button class="btn ghost sm" data-fe="scene" data-k="${k}" data-term="${esc(t.term)}" data-cat="${esc(t.cat)}">장면 글 볼트에 넣기</button>
        <button class="btn gold sm" data-fe="cb" data-term="${esc(t.term)}" ${cb?.busy ? "disabled" : ""}>${cb?.busy ? "추천 만드는 중…" : "💡 이렇게 결합해서 외우세요"}</button></div>
      ${cbHtml(t, k)}
      ${picHtml(sk, "scene", "장면 그림이 아직 없어요", "장면")}
      ${genLine(sk)}
      <div class="btns">
        <button class="btn primary" data-fe="gen" data-k="${k}" data-term="${esc(t.term)}" ${genBusy(g) || !canWrite() ? "disabled" : ""}>${genBusy(g) ? "그리는 중…" : imgOf(sk) ? "🎨 GPT로 다시 그리기" : "🎨 GPT로 장면 그리기"}</button>
        <label class="btn ghost${canWrite() ? "" : " off"}" for="upS">🖼 내 그림·사진 넣기</label>
      </div>
      <p class="small mono muted">복습 단계 ${esc(t.stage || "—")} · 다음 복습 ${esc(t.due || "—")}${t.src ? " · " + esc(t.src) : ""}</p>
      <div class="stg" role="list" aria-label="문장 스테이지">${stages().map(([n, nm, ds]) => `<span role="listitem" class="${st >= +n ? "on" : ""}" title="${esc(ds)}">${esc(n)} ${esc(nm)}</span>`).join("")}</div>
      ${nx ? `<p class="small muted">다음 — ${esc(nx[1])}${nx[2] ? ": " + esc(nx[2]) : ""}</p>` : ""}
      ${t.meta ? `<p class="small"><span class="muted">메타반복 · </span>${esc(t.meta)}</p>` : ""}
    </div>`; }).join("") : `<div class="stack" style="gap:6px"><span class="lbl" style="margin:0">이 자리의 문장</span>
      ${s.placed ? `<p>${esc(s.placed)}</p><p class="small muted">장소 노트에만 적혀 있고 회화장 표에는 아직 없어요.</p>` : mi.length || lf.length ? "" : `<p class="small muted">빈 면이에요. 프로젝트 탭에서 항목을 넣거나 오늘 탭 「📷 암기 사진·PDF」로 문장을 넣으면 다음 빈 면부터 놓여요.</p>`}</div>`;
  const pjs = mi.map((x, j) => pjItemHtml(x.pr, x.it, "m" + j, p.name, studyLabel(p,s))).join("") + lf.map(x => lnFaceLine(x)).join("");
  return `<div class="face" id="face">
    <div class="meta"><div><span class="mono muted small">${esc(s.ch)}장${chName ? " " + esc(chName) : ""}${DIAL_ROW[dialOf(s).g] ? " · " + DIAL_ROW[dialOf(s).g] : ""} · ${i + 1}/${list.length}번째 자리</span><h3>${esc(s.no)}면${s.name ? " · " + esc(s.name) : ""}</h3></div><button class="btn ghost sm" data-fe="close">접기</button></div>
    ${picHtml(fk, "place", "장소 사진이 없어요 — 이 자리를 찍어 두면 걷기에서 순서대로 이어져요", "장소")}
    <label class="btn ghost${canWrite() ? "" : " off"}" for="upF">📷 ${imgOf(fk) ? "장소 사진 바꾸기" : "장소 사진 찍기·고르기"}</label>
    <div class="stack" style="gap:8px">
      <label class="small muted">면 이름 (이 자리를 부르는 짧은 이름)<input class="pl-in" id="fName" maxlength="40" value="${esc(s.name || "")}" placeholder="예: 접수대"></label>
      <label class="small muted">장소 메모 (거기 무엇이 있나 — 장면을 걸 갈고리)<textarea class="pl-in" id="fMemo" maxlength="200" rows="2" placeholder="예: 왼쪽에 큰 화분, 오른쪽에 번호표 기계">${esc(s.memo || "")}</textarea></label>
      <div class="btns"><button class="btn primary" data-fe="save" data-no="${esc(s.no)}">이 자리 볼트에 넣기</button></div>
      ${s.pending ? `<p class="small muted" role="status">볼트 장소 노트에 넣는 중이에요 — 맥이 켜져 있으면 몇 초 안에 들어가요.</p>` : s.err ? `<p class="note">${esc(s.err)}</p>` : ""}
    </div>
    ${sents}${pjs}
    <div class="btns">${prev ? `<button class="btn ghost" data-tile="${esc(prev.no)}">← ${esc(prev.no)}${prev.name ? " " + esc(prev.name) : ""}</button>` : ""}${next ? `<button class="btn ghost" data-tile="${esc(next.no)}">${esc(next.no)}${next.name ? " " + esc(next.name) : ""} →</button>` : ""}</div>
    <input type="file" id="upF" accept="image/*" hidden><input type="file" id="upS" accept="image/*" hidden>
  </div>`;
}

function renderPalace(){
  if (decodeURIComponent((location.hash || "").slice(1)) === "place/new") return baseNewHtml();
  const p = curPal(); if (!p) return noPal();
  const d = palData(p), open = d.slots.find(s => s.no === S.face);
  const chs = p.chapters.map(c => {
    const slots = d.slots.filter(s => s.ch === c.n), fill = slots.filter(d.has).length;
    const pend = EDITS.filter(x => x.kind === "chname" && x.palace === p.name && +x.ch === c.n && x.status === "올림").pop();
    const name = pend ? pend.name : c.name;
    const head = FE.ch === c.n
      ? `<div class="chname"><span class="mono">${c.n}장</span><input class="pl-in" id="chIn" maxlength="40" value="${esc(name || "")}" placeholder="예: 주차장 · 입구 · 접수대" aria-label="${c.n}장 이름"><button class="btn primary sm" data-fe="chsave" data-ch="${c.n}">넣기</button><button class="btn ghost sm" data-fe="chcancel">닫기</button></div>`
      : `<div class="meta"><button class="btn ghost sm" data-fe="chedit" data-ch="${c.n}" style="font-size:16px;font-weight:700" aria-label="${c.n}장 이름 고치기">${c.n}장 · ${name ? esc(name) : `<span class="muted">이름 없음</span>`} ✎</button><span class="small mono muted">${pend ? "넣는 중 · " : ""}놓음 ${fill}/${c.faces}면</span></div>`;
    return `<section class="card stack">${head}${chStageHtml(slots, d)}${dialHtml(p, slots, d)}${open && open.ch === c.n ? faceHtml(p, open, d) : ""}</section>`;
  }).join("");
  const goal = p.goal || d.slots.length, adding = EDITS.some(x => x.kind === "addch" && x.palace === p.name && x.status === "올림");
  const more = `<section class="card stack" style="border-style:dashed;background:transparent">
    <p class="small muted">${d.slots.length < goal ? `목표 ${goal}면까지 ${goal - d.slots.length}면 남았어요. ` : ""}걷는 순서 다음 자리가 생기면 장을 더해요 (면 10개).</p>
    <button class="btn ghost" data-fe="addch" ${adding || !canWrite() ? "disabled" : ""}>${adding ? "장을 더하는 중…" : `+ ${p.chapters.length + 1}장 더하기`}</button></section>`;
  const loose = d.loose.length ? `<section class="card stack"><h2>면 번호가 장소에 없는 문장 ${d.loose.length}</h2><div class="list">${d.loose.map(t => `<div class="row" style="cursor:default"><div class="t"><b>${esc(t.term)}</b><span>면 「${esc(t.face || "비어 있음")}」 · ${esc(t.def)}</span></div></div>`).join("")}</div><p class="small muted">회화장 표의 면 칸을 「장-면」(예: 1-3)으로 고치거나 장을 더해요.</p></section>` : "";
  const legend = `<p class="small muted" style="padding:0 4px">칸: <span class="key s">놓인 것 있음</span><span class="key d">오늘 복습</span><span class="key e">빈 면</span> · 사진을 찍은 자리는 사진이 칸에 깔려요 · 장 안의 면은 전화 다이얼처럼 왼쪽→오른쪽, 위→아래(10번째 면은 0 자리) — 0 / 123 / 456 / 789 네 묶음으로 외워요 · 스테이지 ${stages().map(([n, nm]) => esc(n) + " " + esc(nm)).join(" → ")}</p>`;
  const shoot = `<section class="card stack"><div class="cap-top"><label class="btn primary cap-b${canWrite() ? "" : " off"}" for="upP">📷 장소 사진 찍기·올리기</label>
    <span class="small muted">넣기 전에 어느 장·면인지 추천해 드려요 — 확인하면 그 면에 들어가요</span></div>
    <p class="small">${p.kind === "즉석" ? "즉석 기반이에요 · " : ""}<a href="#place/new">＋ 고정·즉석 기반 만들기</a> — 몸 · 눈앞 물건처럼 바로 쓸 자리</p>
    <input type="file" id="upP" accept="image/*" hidden ${canWrite() ? "" : "disabled"}></section>`;
  return sumHtml(p, d) + `<div class="btns"><button class="btn primary" data-go="walk">👣 장소 걷기</button></div>` + shoot + chs + more + loose + legend + mtCard(["palace", "stages", "review", "test"]);
}

document.addEventListener("click", e => {
  const t = e.target.closest("[data-tile]");
  if (t) { S.face = S.face === t.dataset.tile && t.closest(".dial") ? null : t.dataset.tile; render(); if (S.face) setTimeout(() => document.getElementById("face")?.scrollIntoView({ block: "start", behavior: "smooth" }), 40); return; }
  const b = e.target.closest("[data-fe]"); if (!b) return;
  const a = b.dataset.fe, p = curPal(); if (!p) return;
  if (a === "close") { S.face = null; render(); return; }
  if (a === "chedit") { FE.ch = +b.dataset.ch; render(); document.getElementById("chIn")?.focus(); return; }
  if (a === "chcancel") { FE.ch = null; document.activeElement?.blur?.(); render(); return; }
  if (a === "chsave") { const v = document.getElementById("chIn")?.value.trim() || ""; document.activeElement?.blur?.(); if (sendEdit({ kind: "chname", palace: p.name, ch: +b.dataset.ch, name: v }, `${b.dataset.ch}장 이름을 볼트에 넣어요`)) FE.ch = null; render(); return; }
  if (a === "addch") { sendEdit({ kind: "addch", palace: p.name }, `${p.chapters.length + 1}장을 더해요`); return; }
  if (a === "save") {
    const name = document.getElementById("fName")?.value.trim() || "", memo = document.getElementById("fMemo")?.value.trim() || "";
    document.activeElement?.blur?.();
    sendEdit({ kind: "face", palace: p.name, no: b.dataset.no, name, memo }, `${b.dataset.no}면을 볼트 궁전 노트에 넣어요`); return;
  }
  if (a === "cb" || a === "cbclose" || a === "cbuse") {
    const d = palData(p), s = d.slots.find(x => x.no === S.face), t = (d.byFace[S.face] || []).concat(pjOnFace(p.name, S.face).map(x => pjAsSent(x.pr, x.it))).find(x => x.term === b.dataset.term); if (!s || !t) return;
    if (a === "cb") { cbAsk(p, s, t); return; }
    if (a === "cbclose") { delete CB[cbKey(t)]; render(); return; }
    const tx = document.getElementById("scTx" + b.dataset.k), sc = String(CB[cbKey(t)]?.r?.scene || "").slice(0, 200);
    if (tx && sc) { tx.value = sc; tx.focus(); toast("장면을 옮겼어요. 고친 뒤 볼트에 넣어 주세요."); }
    return;
  }
  if (a === "scene") {
    const scene = document.getElementById("scTx" + b.dataset.k)?.value.trim() || ""; document.activeElement?.blur?.();
    sendEdit({ kind: "scene", cat: b.dataset.cat, term: b.dataset.term, scene }, "장면 글을 회화장 표에 넣어요"); return;
  }
  if (a === "gen") {
    const d = palData(p), s = d.slots.find(x => x.no === S.face), t = (d.byFace[S.face] || []).find(x => x.term === b.dataset.term); if (!s || !t) return;
    const scene = document.getElementById("scTx" + b.dataset.k)?.value.trim() || t.pic || "";
    if (!scene) { toast("장면 글을 먼저 적어 주세요 — 그 글대로 그려요"); document.getElementById("scTx" + b.dataset.k)?.focus(); return; }
    if (scene !== (t.pic || "")) sendEdit({ kind: "scene", cat: t.cat, term: t.term, scene });   // 그린 글과 볼트 장면 글이 같게
    askGen({ target: "scene", key: imgKey("s", p.name, s.no), palace: p.name, no: s.no, faceName: s.name || "", memo: s.memo || "", sentence: t.term, def: t.def, scene });
  }
});
document.addEventListener("change", e => {
  const id = e.target?.id; if (id !== "upF" && id !== "upS") return;
  const p = curPal(), f = e.target.files?.[0]; e.target.value = ""; if (!p || !S.face || !f) return;
  if (id === "upF") { ppStart(f, S.face); return; }   // 장소 사진은 넣을 면을 확인하고 보낸다 (pl-place.js)
  upPhoto(f, { kind: "s", palace: p.name, no: S.face }, imgKey("s", p.name, S.face));
});
