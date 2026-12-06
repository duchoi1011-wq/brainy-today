/* ───────── 매개법 — 모든 단어 카드·복습에 기억을 돕는 매개를 (2026-12-03 동욱 「여기서도 매개법이 보이게」 · 12-06 「매개법은 모든 단어에도 적용되게」) ─────────
   저장은 외국어 발음매개와 같은 모양 — 단어 하나에 고리(hook) · 장면(pic) 하나.
   읽기  vo.data/main 의 단어  hook · pic — 볼트가 보내면 (외국어는 「영어 단어장」 표의 소리 고리 · 그림)
         progress/<id>.mnem    pending = {hook, pic, how, at} — 막 고르거나 쓴 매개 (맥이 볼트에 넣으면 mnem.done 으로 닫는다)
         pl.data/img           w/<단어> 매개 그림 주소 (궁전 앱과 같은 문서)
   만들기 외국어 단어 = 러닝 노트(../palace/?w=<단어>#words · pl-mnem.js)에서만 — 볼트 「발음매개 만드는 법」대로.
         그 밖의 단어(학습 단어장 · 위키 개념 · 브랜드·상품 · 스킬 · MCP) = 여기서 「Claude 초안 받기」(고르면 저장) 또는 「직접 쓰기」 → progress/<id>.mnem.pending.
   회화 문장은 매개 대신 러닝 노트의 장소(면)로 외우니 뺀다. 복습 앞면엔 「💡 매개로 떠올리기」(접힘), 뒷면엔 펼쳐서. */
let MIMG = {};
const MN_OPEN = new Set();   // 단어 카드에서 펼친 매개법 — 다시 그려도 펼친 채로
const MNE = { edit: null, draft: {}, gen: {}, busy: new Set(), err: {} };   // 직접 쓰기 칸 · Claude 초안(이 화면에만 — 고른 것만 저장)
document.addEventListener("toggle", e => { const d = e.target; if (!d?.classList?.contains("mnbox") || !d.dataset.id) return; d.open ? MN_OPEN.add(d.dataset.id) : MN_OPEN.delete(d.dataset.id); }, true);
const isMnWord = t => t.dom === "외국어 단어장" && /단어$/.test(t.cat || "");   // 발음매개 — 러닝 노트에서 만든다
const mnOn = t => !!t && (t.dom !== "외국어 단어장" || isMnWord(t));
const mnLink = t => "../palace/?w=" + encodeURIComponent(String(t.term || "").trim()) + "#words";
function mnImgUrl(t){ return MIMG["w/" + String(t.term || "").trim()]?.url || ""; }
/* 지금 보일 매개 — 막 고른 것(pending)이 볼트 것보다 앞선다. 맥이 넣고 닫았으면(done) 볼트 것 */
function mnOf(t){
  const m = prog[t.id]?.mnem || {}, p = m.pending;
  if (p?.hook && !(m.done && String(m.done.at || "") >= String(p.at || ""))) return { hook: p.hook, pic: p.pic || "", wait: isMnWord(t) && p.hook !== t.hook };
  return t.hook ? { hook: t.hook, pic: t.pic || "" } : null;
}
const mnLabel = t => isMnWord(t) ? "소리 고리" : "연상 고리";
/* 직접 쓰기 칸 · Claude 초안 — 외국어 단어 말고 */
function mnMake(t, has){
  const id = t.id, g = MNE.gen[id] || [], busy = MNE.busy.has(id);
  const edit = MNE.edit === id ? `<div class="stack" style="gap:8px">
      <label class="small muted">연상 고리 (이 단어를 떠올리게 하는 말 — 비슷한 소리·글자·아는 것)<input class="mn-in" id="mnH-${esc(id)}" maxlength="80" value="${esc(MNE.draft.hook || "")}" placeholder="예: 단어 소리와 비슷한 아는 말" style="width:100%;font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin-top:4px"></label>
      <label class="small muted">연결 장면 (고리와 뜻을 한 장면에 — 과장되게·눈에 보이게)<textarea class="mn-in" id="mnP-${esc(id)}" maxlength="200" placeholder="고리와 뜻이 함께 나오는 장면 한 문장" style="min-height:64px;margin-top:4px">${esc(MNE.draft.pic || "")}</textarea></label>
      <div class="btns"><button class="btn primary" data-mne="save" data-id="${esc(id)}">저장</button><button class="btn ghost" data-mne="cancel" data-id="${esc(id)}">닫기</button></div></div>` : "";
  const drafts = g.length ? `<div class="stack" style="gap:8px">${g.map((d, k) => `<div class="ly say" style="margin-top:0">
      <b class="mnv-h" style="font-size:16px">${esc(d.hook)}</b>${d.how ? `<p class="small muted">${esc(d.how)}</p>` : ""}${d.pic ? `<p class="small">${esc(d.pic)}</p>` : ""}
      <div class="btns" style="margin-top:6px"><button class="btn primary" data-mne="pick" data-id="${esc(id)}" data-k="${k}" style="padding:6px 12px">이걸로</button><button class="btn ghost" data-mne="fix" data-id="${esc(id)}" data-k="${k}" style="padding:6px 12px">고쳐서</button></div></div>`).join("")}</div>` : "";
  return `${drafts}${MNE.err[id] ? `<p class="small note">${esc(MNE.err[id])}</p>` : ""}${edit}
    ${MNE.edit === id ? "" : `<div class="btns">${sample ? `<button class="btn ${has ? "ghost" : "primary"}" data-mne="gen" data-id="${esc(id)}" ${busy ? "disabled" : ""} style="padding:8px 14px">${busy ? "Claude가 만드는 중…" : g.length || has ? "Claude 초안 다시 받기" : "Claude 초안 받기"}</button>` : ""}<button class="btn ghost" data-mne="own" data-id="${esc(id)}" style="padding:8px 14px">${has ? "고치기" : "직접 쓰기"}</button></div>`}`;
}
/* open: 복습 뒷면처럼 뜻을 이미 본 자리면 펼쳐서, 단어 카드에선 「매개법 보기」를 눌러야 펼친다 */
function mnemView(t, open){
  if (!mnOn(t)) return "";
  const fg = isMnWord(t), m = mnOf(t), u = mnImgUrl(t);
  const making = !fg && (MNE.edit === t.id || MNE.busy.has(t.id) || (MNE.gen[t.id] || []).length || MNE.err[t.id]);
  if (!m) {   // 빈 자리 — 무엇을 붙이면 되는지와 만드는 길
    const how = fg ? `<a href="${mnLink(t)}">러닝 노트에서 만들기</a>` : "";
    return `<div class="mnbox stack" style="gap:8px"><p class="small"><b>🧠 매개법</b> <span class="muted">· 아직 없어요 — ${fg ? "발음을 한국어로 들리는 말에 묶어 두면 복습할 때 같이 봐요." : "이 단어를 떠올리게 할 고리(비슷한 소리·아는 것)와 뜻을 묶은 장면을 하나 붙여 두면 복습할 때 같이 봐요."}</span> ${how}</p>${fg ? "" : mnMake(t, false)}</div>`;
  }
  const body = `<div class="mnv">
      ${u ? `<img src="${esc(u)}" alt="${esc(t.term)} 매개 그림" loading="lazy">` : ""}
      <div class="stack" style="gap:6px">
        <p><span class="lbl">${mnLabel(t)}</span><b class="mnv-h">${esc(m.hook)}</b></p>
        ${m.pic ? `<p class="small"><span class="lbl">연결 장면</span>${esc(m.pic)}</p>` : ""}
        ${m.wait ? `<p class="small muted">러닝 노트에서 고른 매개를 볼트 단어장에 넣는 중이에요 — 맥이 켜져 있으면 곧 들어가요.</p>` : ""}
        ${fg ? `<a class="small" href="${mnLink(t)}">러닝 노트에서 고치기</a>` : ""}
      </div></div>${fg ? "" : mnMake(t, true)}`;
  return `<details class="mnbox" data-id="${esc(t.id)}"${open || making ? " open" : ""}><summary>${fg ? "🔤" : "🧠"} 매개법 보기</summary>${body}</details>`;
}
/* 복습 앞면 — 막히면 펼쳐 보는 힌트 (매개가 있을 때만) */
function mnHint(t){
  const m = mnOn(t) && mnOf(t); if (!m) return "";
  return `<details class="mnbox"><summary>💡 매개로 떠올리기</summary><p><span class="lbl">${mnLabel(t)}</span><b class="mnv-h">${esc(m.hook)}</b></p>${m.pic ? `<p class="small" style="margin-top:6px"><span class="lbl">연결 장면</span>${esc(m.pic)}</p>` : ""}</details>`;
}
function mnPrompt(t){
  return `너는 기억술 코치다. 학습자${learnerTag()}가 「${fieldLabel(t)}」 단어를 오래 기억하도록 매개(연상 고리)를 만든다.

단어: ${t.term}
뜻: ${String(t.def || "").replace(/`/g, "")}

방법: 단어 이름의 소리·글자·생김새에서 학습자가 이미 아는 말이나 그림(고리)을 찾고, 그 고리와 뜻을 한 장면에 묶는다.
규칙:
- 고리는 짧게(15자 안팎). 단어 이름을 그대로 되풀이하지 마라.
- 장면은 한 문장 60자 안팎 — 말이 안 되게 과장되고, 눈에 보이고, 소리·촉감이나 놀람·웃음이 있게.
- 뜻과 어긋나는 내용은 쓰지 마라. 한국어 해요체.
- 떠올리기 쉬운 것 먼저 2~3개.

JSON 하나만 답하라:
{"drafts": [{"hook": "고리", "how": "단어와 고리가 어떻게 이어지는지 짧게", "pic": "고리와 뜻을 묶은 장면"}]}`;
}
async function mnGen(id){
  const t = BYID[id]; if (!t || !sample || MNE.busy.has(id)) return;
  MNE.busy.add(id); delete MNE.err[id]; render();
  try {
    const r = await sample.json(mnPrompt(t), { modelTier: "quick", cache: false });
    const g = (Array.isArray(r?.drafts) ? r.drafts : []).filter(d => d && d.hook).slice(0, 3).map(d => ({ hook: String(d.hook).slice(0, 80), how: String(d.how || "").slice(0, 120), pic: String(d.pic || "").slice(0, 200) }));
    if (!g.length) throw { code: "empty" };
    MNE.gen[id] = g;
  } catch (e) {
    if (["not_granted","sampling_disabled","not_declared","capability_disabled","capability_removed"].includes(e?.code)) { sample = null; sampleChecked = true; MNE.err[id] = "Claude를 쓸 수 없어요 — 「직접 쓰기」로 적어 주세요."; }
    else MNE.err[id] = e?.code === "rate_limited" ? "요청이 많아요. 잠시 뒤 다시 눌러 주세요." : "초안을 만들지 못했어요. 다시 눌러 주세요.";
  }
  MNE.busy.delete(id); render();
}
/* 저장 — 외국어 발음매개와 같은 자리(progress/<id>.mnem.pending) */
function mnSave(id, hook, pic, how){
  hook = String(hook || "").trim().slice(0, 80); pic = String(pic || "").trim().slice(0, 200);
  if (!hook) { toast("연상 고리를 적어 주세요"); return false; }
  const mnem = { ...(prog[id]?.mnem || {}), pending: { hook, pic, how: how || "", at: nowIso() }, err: null };
  MNE.edit = null; delete MNE.gen[id]; delete MNE.err[id]; MN_OPEN.add(id);
  save(id, { mnem }, "매개법");
  toast("「" + hook + "」 매개를 저장했어요 — 복습할 때 같이 봐요");
  return true;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-mne]"); if (!b) return;
  e.stopPropagation();
  const a = b.dataset.mne, id = b.dataset.id, t = BYID[id], d = (MNE.gen[id] || [])[+b.dataset.k];
  if (!t) return;
  if (a === "gen") { mnGen(id); return; }
  if (a === "pick" && d) { mnSave(id, d.hook, d.pic, d.how ? "Claude 초안 · " + d.how : "Claude 초안"); return; }
  if (a === "fix" || a === "own") { const m = mnOf(t); MNE.edit = id; MNE.draft = a === "fix" && d ? { hook: d.hook, pic: d.pic } : { hook: m?.hook || "", pic: m?.pic || "" }; render(); document.getElementById("mnH-" + id)?.focus(); return; }
  if (a === "cancel") { MNE.edit = null; document.activeElement?.blur?.(); render(); return; }
  if (a === "save") { const h = document.getElementById("mnH-" + id)?.value, p = document.getElementById("mnP-" + id)?.value; document.activeElement?.blur?.(); mnSave(id, h, p, "동욱이 씀"); }
}, true);
