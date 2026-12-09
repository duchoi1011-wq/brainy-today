/* ───────── 깊이 묻기 — 펼친 단어 카드의 두 번째 탭 (2026-12-09 동욱 「해당하는 단어에 대한 더 깊은 이해를 물어볼수 있는 탭도 만들어줘」) ─────────
   묻기  그 단어의 뜻 · 카드 장면(ctx/<id>) · 헷갈리는 짝 · 강의 원문 · 지난 문답을 붙여 Brainy(sample → 맥)에게 보낸다. 위키 페이지는 맥의 Brainy 가 볼트에서 직접 읽는다.
   저장  vo.ask/<id> = { term, items: [{ q, a, at }] } — 단어마다, 최근 20개. 다시 열면 그 탭에 그대로 보인다.
   추천 질문은 단추 하나로 바로 묻는다. 답은 쉬운 해요체로 짧게. */
let ASK = {};
const ASKQ = { tab: {}, busy: {}, live: {}, err: {}, txt: {} };   // 탭(card|ask) · 묻는 중인 질문 · 흘려 받는 답 · 오류 · 쓰던 글 — 단어 id 마다
const ASK_SUGGEST = ["왜 쓰는 거야?", "비슷한 단어와 뭐가 달라?", "실제 예시 보여 줘"];
const askItems = id => Array.isArray(ASK[id]?.items) ? ASK[id].items : [];
function askPrompt(t, q){
  const c = CTX[t.id] || {}, x = EXCERPTS[t.id], prs = pairsFor(t), past = askItems(t.id).slice(-3);
  return `학습자${LN()}가 단어장의 단어 하나를 더 깊이 이해하려고 묻는다.${LEARNER.intro ? "\n학습자: " + LEARNER.intro : ""}

단어: ${t.term}
단어장·분야: ${t.dom} · ${t.cat}
뜻: ${String(t.def || "").replace(/`/g, "")}
${c.scene ? `카드 장면: ${c.scene}\n` : ""}${c.easy ? `쉽게 말하면: ${c.easy}\n` : ""}${c.why ? `${t.dom === "외국어 단어장" ? "모르면" : "안 하면"}: ${c.why}\n` : ""}${prs.length ? `헷갈리는 짝: ${prs.map(p => p.pair + " — " + p.diff).join(" / ")}\n` : ""}${x ? `강의 원문(참고): ${x.ex}\n` : ""}${t.dom !== "외국어 단어장" ? `위키: 볼트 2_LLMWiki/wiki 에 「${t.term}」 페이지${typeof t.wiki === "string" ? "(" + t.wiki + ")" : ""}가 있으면 먼저 읽고 그 내용과 어긋나지 않게 답해라.\n` : ""}${past.length ? `\n앞서 이 단어로 나눈 문답:\n${past.map(p => "Q: " + p.q + "\nA: " + p.a).join("\n")}\n` : ""}
질문: ${q}

규칙:
- 쉬운 한국어 해요체로 짧게 — 3~5문장, 많아야 300자. 중학생도 알아듣게.
- 어려운 말을 새로 꺼내면 바로 쉬운 말로 풀어 준다.
- 예시를 물으면 학습자의 일·생활에서 눈에 그려지는 장면 하나로.
- 비슷한 단어를 물으면 한 줄씩 견주고 언제 어느 쪽을 쓰는지 말한다.
- 확실하지 않은 내용·수치는 쓰지 않는다. 마크다운 머리글·표 없이 글로만.`;
}
function askHtml(t){
  const id = t.id, items = askItems(id), busy = ASKQ.busy[id];
  const sug = `<div class="chips">${ASK_SUGGEST.map((q, i) => `<button class="chip" data-act="dqsug" data-id="${id}" data-i="${i}"${busy || !sample ? " disabled" : ""}>${esc(q)}</button>`).join("")}</div>`;
  const qa = (q, a, at, live) => `<div class="dq"><p class="dq-q">${esc(q)}${at ? ` <span class="mono muted">${esc(String(at).slice(0, 10))}</span>` : ""}</p><p class="dq-a${live ? " muted" : ""}">${esc(a)}</p></div>`;
  return `<div class="stack">
    <p class="small muted">이 단어의 뜻·장면·위키 내용을 바탕으로 Brainy가 짧게 답해요. 묻고 받은 답은 이 단어에 남아 다음에도 여기서 볼 수 있어요.</p>
    ${sug}
    <textarea class="bt-in" id="dq-${id}" maxlength="500" rows="2" style="min-height:64px" placeholder="예: 이 단어를 내 일에서는 언제 써?" aria-label="「${esc(t.term)}」 깊이 묻기">${esc(ASKQ.txt[id] || "")}</textarea>
    <button class="btn primary" data-act="dqask" data-id="${id}"${busy || !sample ? " disabled" : ""}>${busy ? "Brainy가 답하는 중…" : "묻기"}</button>
    ${!sample && sampleChecked ? `<p class="small muted">Brainy에 연결되지 않아 지금은 물을 수 없어요. 새로고침해 보세요.</p>` : ""}
    ${ASKQ.err[id] ? `<p class="note">${esc(ASKQ.err[id])}</p>` : ""}
    ${busy ? qa(busy, ASKQ.live[id] || "생각하는 중이에요…", "", true) : ""}
    ${items.length ? `<div class="stack" style="gap:10px"><span class="small muted">지난 문답 ${items.length}개 · 최근 것부터</span>${items.slice().reverse().map(p => qa(p.q, p.a, p.at)).join("")}</div>` : busy ? "" : `<p class="empty">아직 물어본 게 없어요.<br>위 질문을 누르거나 궁금한 걸 적어 보세요.</p>`}
  </div>`;
}
/* 펼친 카드 맨 위의 탭 줄 — 카드 | 깊이 묻기 */
const askTabs = t => { const on = ASKQ.tab[t.id] === "ask", n = askItems(t.id).length;
  return `<div class="seg" role="tablist" aria-label="단어 보기" style="margin-top:0"><button role="tab" aria-selected="${!on}" class="${on ? "" : "on"}" data-act="dqtab" data-id="${t.id}" data-tab="card">카드</button><button role="tab" aria-selected="${on}" class="${on ? "on" : ""}" data-act="dqtab" data-id="${t.id}" data-tab="ask">깊이 묻기${n ? `<span>${n}</span>` : ""}</button></div>`; };
async function askSend(id, q){
  const t = BYID[id]; q = String(q || "").trim().slice(0, 500);
  if (!t || !q || ASKQ.busy[id] || !sample) return;
  ASKQ.busy[id] = q; ASKQ.live[id] = ""; delete ASKQ.err[id]; ASKQ.txt[id] = "";
  document.activeElement?.blur?.(); render();
  try {
    const r = await sample(askPrompt(t, q), { modelTier: "default", onText: o => { ASKQ.live[id] = String(o.text || ""); const el = document.querySelector("#detail .dq-a.muted"); if (el) el.textContent = ASKQ.live[id] || "생각하는 중이에요…"; } });
    const a = String(r?.text || "").trim();
    if (!a) throw { code: "empty" };
    const next = { term: t.term, items: [...askItems(id), { q, a, at: nowIso() }].slice(-20), updatedAt: nowIso() };
    ASK = { ...ASK, [id]: next };
    if (mode === "db" && db) db.doc("vo.ask/" + id).set(next).catch(() => { ASKQ.err[id] = "답을 저장하지 못했어요. 이 화면을 닫으면 사라져요."; render(); });
    else lsPut("vo.ask", ASK);
  } catch (e) {
    ASKQ.txt[id] = q;
    ASKQ.err[id] = e?.code === "cancelled" ? "멈췄어요." : e?.code === "empty" ? "답이 비어 있어요. 다시 물어봐 주세요." : (e?.message || "답을 받지 못했어요. 잠시 뒤 다시 물어봐 주세요.");
  }
  delete ASKQ.busy[id]; delete ASKQ.live[id]; render();
}
document.addEventListener("click", e => {
  const el = e.target.closest('[data-act^="dq"]'); if (!el) return;
  const d = el.dataset;
  if (d.act === "dqtab") { ASKQ.tab[d.id] = d.tab; render(); return; }
  if (d.act === "dqsug") { askSend(d.id, ASK_SUGGEST[+d.i]); return; }
  if (d.act === "dqask") { const box = document.getElementById("dq-" + d.id); if (!box?.value.trim()) { box?.focus(); return; } askSend(d.id, box.value); return; }
});
document.addEventListener("input", e => { if (e.target.id?.startsWith("dq-")) ASKQ.txt[e.target.id.slice(3)] = e.target.value; });
