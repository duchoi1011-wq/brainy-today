/* ───────── 단어 고치기 인라인 대화 (2026-12-20 동욱) ─────────
   옆칸 Brainy 대화창을 꺼내지 않고 단어 카드(또는 오류·삭제 요청 목록) 안에서 바로 AI와 대화하며 단어를 고친다.
   · 명확한 수정은 볼트 정본에서 바로 고치고 vocab_fix_done 으로 표시를 푼다.
   · 삭제 · 중복 합치기 · 뜻 방향 선택처럼 피드백/컨펌이 필요하면 먼저 전/후 제안을 보여 주고 ```choices``` 버튼으로 이 자리에서 바로 컨펌받는다.
   · 대화는 vo.marks/fixchat (+ localStorage 캐시)에 단어별로 보관하며 서버 첫 읽기(vfReady) 전에는 덮어쓰지 않는다. */
const VF_LS = "chewha-vocab-fixchat-v1";
const VF_CHO = /```choices[ \t]*\n?([\s\S]*?)(?:\n?```|$)/;
let vfReady = false;
const VF = { openId: null, threads: {}, drafts: {}, busy: {}, err: {}, note: "" };

function vfPrune(map){
  const entries = Object.entries(map || {})
    .filter(([, v]) => v && Array.isArray(v.turns) && v.turns.length)
    .sort(([, a], [, b]) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))
    .slice(0, 20)
    .map(([k, v]) => [k, { updatedAt: String(v.updatedAt || ""), turns: v.turns.slice(-12).map(x => ({
      chatRoom: x.chatRoom || "", role: x.role === "user" ? "user" : "assistant",
      content: String(x.content || "").slice(0, 4000),
      at: String(x.at || ""),
      ...(x.err ? { err: 1 } : {}),
      ...(x.secs ? { secs: Number(x.secs) || 0 } : {}),
      ...(Array.isArray(x.steps) && x.steps.length ? { steps: x.steps.slice(-6) } : {})
    })) }]);
  return Object.fromEntries(entries);
}
function loadVfLocal(){
  try {
    const raw = JSON.parse(localStorage.getItem(VF_LS) || "null");
    if (raw && typeof raw === "object") VF.threads = vfPrune(raw.threads || raw);
  } catch (e) {}
}
function applyVfRemote(v){
  if (!v || typeof v !== "object") return;
  const remote = vfPrune(v.threads || v);
  const merged = { ...remote };
  /* 지금 이 화면에서 대화 중인 칸은 로컬 최신 상태를 유지한다 */
  for (const k of Object.keys(VF.busy)) {
    if (VF.threads[k]) merged[k] = VF.threads[k];
  }
  VF.threads = vfPrune(merged);
  try { localStorage.setItem(VF_LS, JSON.stringify({ threads: VF.threads })); } catch (e) {}
}
function saveVfThreads(){
  VF.threads = vfPrune(VF.threads);
  try { localStorage.setItem(VF_LS, JSON.stringify({ threads: VF.threads })); } catch (e) {}
  if (mode === "db" && db) {
    if (!vfReady) { VF.note = "대화 기록을 아직 불러오는 중이라 이 기기에만 먼저 남겼어요."; return; }
    VF.note = "";
    db.doc("vo.marks/fixchat").set({ threads: VF.threads, updatedAt: nowIso() }).catch(() => {
      VF.note = "고치기 대화를 서버에 저장하지 못했어요. 이 기기에는 남아 있어요.";
      render();
    });
  }
}

function vfChoices(text){
  const m = VF_CHO.exec(String(text || ""));
  if (!m || !/```\s*$/.test(m[0])) return [];
  let list = null;
  try { list = JSON.parse(m[1]); } catch (e) { list = null; }
  if (!Array.isArray(list)) list = m[1].split("\n").map(x => x.replace(/^\s*(?:[•\-*]|\d+[.)])\s*/, "").replace(/^["「]|["」],?$/g, ""));
  return list.map(x => String(x == null ? "" : x).trim()).filter(x => x && !/^[\[\],]+$/.test(x)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 4);
}
function vfCleanText(text){
  return String(text || "").replace(VF_CHO, "").trim();
}
function vfClock(sec){
  sec = Math.max(0, Math.round(Number(sec) || 0));
  return sec >= 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec}초`;
}
function vfActLabel(step){
  if (!step) return "";
  if (typeof step === "string") return step;
  const k = String(step.k || ""), w = String(step.w || "").replace(/\.md$/, "");
  return w ? `${k} · ${w}` : k;
}

function vfRules(key){
  const baseRules = window.BRAINY_HOOK?.rules ? window.BRAINY_HOOK.rules() : "";
  const common = [
    "[이 자리에서 단어 고치기 — 인라인 대화 규칙]",
    "- 동욱은 옆칸 Brainy 대화창 대신 지금 보고 있는 단어 카드 안에서 직접 대화하며 단어를 고치고 있다.",
    "- 한국어 해요체로 짧고 명확하게 답한다. 긴 줄글이나 군더더기는 쓰지 않는다.",
    "- 명확한 수정(오타 · 분명한 뜻 보완 · 동욱이 이미 구체적으로 정해 준 변경)은 볼트 정본에서 찾아 바로 고치고, 처리가 끝나면 vocab_fix_done 도구로 표시를 푼 뒤 전/후 바뀐 내용을 2~3줄로 보고한다.",
    "- 삭제 · 중복 합치기 · 뜻이 여러 해석으로 갈릴 때 · 요청이 모호할 때는 먼저 고치지 말고, ① 원본 파일/위치와 현재 뜻 ② 바꿀(또는 지울) 제안 내용을 짧게 보여 준 뒤 동욱의 컨펌을 받는다.",
    "- 동욱의 컨펌이나 선택이 필요할 때는 답 맨 끝에 choices 블록을 붙여 1탭 버튼으로 답하게 한다. 형식:\n```choices\n[\"이대로 고쳐 줘\", \"다른 방향으로 고칠게\"]\n```",
    "- 동욱이 컨펌하면 바로 정본에 반영하고 완료 결과를 짧게 알린다."
  ];
  if (key === "__batch__") {
    const items = fixList().slice(0, 30).map((t, i) => `${i + 1}. ${t.term} (${t.dom} · ${t.cat}) — 현재 뜻: ${t.def} / 요청: ${reqOf(t.id) || "(글 없음)"}`);
    return [baseRules, ...common, "", "[지금 고칠 단어 목록 (" + fixList().length + "건)]", items.join("\n") || "(없음)"].filter(Boolean).join("\n");
  }
  const t = BYID[key];
  if (!t) return [baseRules, ...common].filter(Boolean).join("\n");
  const c = CTX[t.id] || {};
  return [
    baseRules,
    ...common,
    "",
    "[지금 고치는 단어]",
    `- 단어: ${t.term} (id: ${t.id})`,
    `- 위치: ${t.dom} · ${t.cat}${t.ep ? " · 출처 " + t.ep : ""}`,
    `- 현재 뜻: ${t.def}`,
    c.scene ? `- 카드 장면: ${c.scene}` : "",
    reqOf(t.id) ? `- 저장된 수정 요청: ${reqOf(t.id)}` : "",
    prog[t.id]?.fixDone?.note ? `- 지난 수정 기록: ${prog[t.id].fixDone.note}` : ""
  ].filter(Boolean).join("\n");
}

function vfOpen(key, prefill = "", autoSend = false){
  if (key !== "__batch__" && !BYID[key]) return;
  VOEDIT = null;
  S.reqEdit = S.reqDelete = null;
  VF.openId = key;
  delete VF.err[key];
  if (prefill) VF.drafts[key] = prefill;
  document.activeElement?.blur?.();
  render();
  if (autoSend && prefill) { vfSend(key, prefill); return; }
  const ta = document.querySelector(`[data-vf-in="${CSS.escape(key)}"]`);
  if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
}
function vfClose(key){
  if (VF.openId === key) VF.openId = null;
  document.activeElement?.blur?.();
  render();
}
function vfStop(key){
  const b = VF.busy[key];
  if (b?.ctl) b.ctl.abort();
}
function vfClear(key){
  if (VF.busy[key]) return;
  delete VF.threads[key];
  delete VF.err[key];
  saveVfThreads();
  render();
}

function vfPaintLive(key){
  const box = document.getElementById("vf-live-" + key);
  const b = VF.busy[key], th = VF.threads[key];
  if (!box || !b || !th) return;
  const ai = th.turns[th.turns.length - 1];
  const secs = vfClock((Date.now() - b.t0) / 1000);
  const stHtml = b.steps.length ? `<div class="vf-steps">${b.steps.map(s => `<span class="pill">${esc(s)}</span>`).join("")}</div>` : "";
  const vis = vfCleanText(ai?.content || "");
  box.innerHTML = `<p class="small muted">● ${esc(secs)}째 · ${esc(b.doing || "확인하고 있어요")}</p>${stHtml}${vis ? `<div class="vf-tx">${moreText(vis)}</div>` : ""}`;
  const msgs = box.closest(".vf-msgs");
  if (msgs) msgs.scrollTop = msgs.scrollHeight;
}

function vfSend(key, rawText){
  const q = String(rawText ?? VF.drafts[key] ?? "").trim();
  if (!q) { VF.err[key] = "어떻게 고칠지 짧게 적어 주세요."; render(); document.querySelector(`[data-vf-in="${CSS.escape(key)}"]`)?.focus(); return; }
  if (VF.busy[key]) return;
  if (!sample) { VF.err[key] = "AI 연결을 확인하지 못했어요. 맥의 Brainy가 켜져 있는지 확인해 주세요."; render(); return; }
  if (key !== "__batch__" && !BYID[key]) return;
  delete VF.err[key];
  document.activeElement?.blur?.();
  const th = VF.threads[key] || { turns: [], updatedAt: nowIso() };
  const hist = th.turns.filter(x => x.content && !x.err && !x.wait).slice(-8).map(x => ({ role: x.role, content: x.role === "assistant" ? vfCleanText(x.content) : x.content }));
  const now = nowIso();
  const ai = { role: "assistant", content: "", at: now, wait: true, steps: [] };
  th.turns = [...th.turns, { role: "user", content: q, at: now }, ai];
  th.updatedAt = now;
  VF.threads[key] = th;
  VF.drafts[key] = "";
  const ctl = new AbortController();
  const busy = VF.busy[key] = { ctl, t0: Date.now(), doing: "맥 Brainy에 보내는 중…", steps: [] };
  render();
  const msgsEl = document.querySelector(`[data-vf-box="${CSS.escape(key)}"] .vf-msgs`);
  if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;

  const opts = {
    chatRoom: ai.chatRoom = BRAINY_ENGINE.room(th.turns), signal: ctl.signal,
    cache: false,
    nolimit: true,
    tools: window.BRAINY_HOOK?.tools || [],
    onText: u => {
      const tx = String(u?.text || "");
      if (tx.startsWith("⋯ ") && !ai.content) busy.doing = tx.slice(2);
      else { ai.content = tx; busy.doing = "답을 정리하는 중…"; }
      vfPaintLive(key);
    },
    onProgress: g => {
      const st = (g?.steps || []).filter(x => x && x.k !== "에이전트").slice(-4).map(vfActLabel).filter(Boolean);
      if (st.length) { busy.steps = st; ai.steps = st; busy.doing = st[st.length - 1]; }
      else if (g?.doing) busy.doing = g.doing;
      if (g?.text) ai.content = g.text;
      vfPaintLive(key);
    }
  };
  if (window.BRAINY_PARTS?.modelShort?.()) opts.model = BRAINY_PARTS.modelShort();

  sample([{ role: "user", content: vfRules(key) }].concat(hist).concat([{ role: "user", content: q }]), opts)
    .then(r => {
      ai.content = String(r?.text || ai.content || "").trim() || "(완료했어요)";
    }, e => {
      ai.content = String(e?.text || ai.content || "").trim();
      ai.err = 1;
      const why = e && (e.code === "cancelled" || e.name === "AbortError") ? "멈췄어요." : "⚠ " + ((e && e.message) || "답을 받지 못했어요. 다시 시도해 주세요.");
      if (!ai.content.includes(why.replace(/^⚠ /, ""))) ai.content += (ai.content ? "\n\n" : "") + why;
    })
    .then(() => {
      delete ai.wait;
      ai.secs = Math.max(1, Math.round((Date.now() - busy.t0) / 1000));
      th.updatedAt = nowIso();
      delete VF.busy[key];
      saveVfThreads();
      render();
      const box = document.querySelector(`[data-vf-box="${CSS.escape(key)}"] .vf-msgs`);
      if (box) box.scrollTop = box.scrollHeight;
    });
}

function vfSaveMemo(id){
  if (!BYID[id]) return;
  const txt = String(VF.drafts[id] || "").trim().slice(0, 300);
  if (!txt) { VF.err[id] = "남길 메모를 적어 주세요."; render(); return; }
  delete VF.err[id];
  VF.drafts[id] = "";
  document.activeElement?.blur?.();
  save(id, { fix: true, fixAt: prog[id]?.fixAt || nowIso(), req: txt, reqAt: nowIso() }, "고칠 단어");
  toast("수정 메모를 남겼어요.");
}

function vfHtml(key, t){
  const isBatch = key === "__batch__";
  const th = VF.threads[key], turns = th?.turns || [];
  const busy = VF.busy[key], draft = VF.drafts[key] || "";
  const title = isBatch ? `💬 고칠 단어 ${fixList().length}건 이 자리에서 처리` : `💬 이 자리에서 단어 고치기`;
  const chips = isBatch
    ? [["명확한 것부터 바로 처리", FIX_ASK(fixList().length) + " 명확한 오류는 바로 고치고, 삭제나 애매한 것만 컨펌을 받아 줘."],
       ["하나씩 확인하며 처리", `고칠 단어 ${fixList().length}건을 하나씩 원래 뜻과 수정 제안을 보여 주고 내 컨펌을 받아 고쳐 줘.`]]
    : [["뜻 확인·고쳐 줘", "이 단어의 현재 뜻이 맞는지 볼트 정본과 확인하고, 어색하거나 틀린 부분이 있으면 바로 고쳐 줘."],
       ["중복인지 확인", "다른 단어와 중복인지 확인해 줘. 중복이면 합칠 방향을 먼저 보여 주고 내 컨펌을 받아 줘."],
       ["위키 페이지 보완", "이 단어의 위키 페이지가 있는지 확인하고, 없거나 부족하면 보완해 줘."],
       ["삭제 검토 (컨펌 후)", "이 단어를 삭제할지 검토해 줘. 지울 원본 위치와 영향을 먼저 보여 주고 내가 컨펌하면 진행해 줘."]];

  const msgHtml = turns.length ? `<div class="vf-msgs" aria-live="polite">${turns.map((x, idx) => {
    const last = idx === turns.length - 1;
    if (x.role === "user") return `<div class="vf-turn me"><span class="vf-who">나</span><div class="vf-tx">${moreText(x.content)}</div></div>`;
    if (x.wait && busy && last) {
      return `<div class="vf-turn ai"><span class="vf-who">✦ AI</span><div id="vf-live-${esc(key)}"><p class="small muted">● ${esc(vfClock((Date.now() - busy.t0) / 1000))}째 · ${esc(busy.doing)}</p></div></div>`;
    }
    const clean = vfCleanText(x.content), cho = last && !busy && !x.err ? vfChoices(x.content) : [];
    const stHtml = Array.isArray(x.steps) && x.steps.length ? `<div class="vf-steps">${x.steps.map(s => `<span class="pill">${esc(s)}</span>`).join("")}</div>` : "";
    const choHtml = cho.length ? `<div class="vf-choices" role="group" aria-label="컨펌 선택">${cho.map((c, ci) => `<button type="button" class="btn${ci === 0 ? " primary" : ""}" data-vf-pick="${esc(c)}" data-vf-key="${esc(key)}">${esc(c)}</button>`).join("")}<button type="button" class="btn ghost" data-vf-write="${esc(key)}">✎ 직접 답하기</button></div>` : "";
    return `<div class="vf-turn ai${x.err ? " err" : ""}"><span class="vf-who">✦ AI${x.secs ? ` · ${esc(vfClock(x.secs))}` : ""}</span>${stHtml}<div class="vf-tx">${moreText(clean || "(완료했어요)")}</div>${choHtml}</div>`;
  }).join("")}</div>` : `<p class="small muted">옆 Brainy 창을 열지 않고 이 자리에서 바로 고치거나, 피드백·컨펌을 주고받으며 반영해요.</p>`;

  const memoBar = !isBatch && t && isFix(t.id)
    ? `<div class="vf-memo"><span class="small"><b>저장된 요청</b> · ${esc(reqOf(t.id) || "고칠 단어로 표시됨")}</span><button type="button" class="btn ghost" data-act="rqdel" data-id="${esc(t.id)}" style="min-height:36px;padding:4px 10px">표시 풀기</button></div>`
    : "";

  return `${window.BRAINY_RESULTS ? window.BRAINY_RESULTS.tag(turns) : ""}<div class="vf-box stack" data-vf-box="${esc(key)}" role="region" aria-label="${esc(title)}">
    <div class="meta">
      <b class="small">${esc(title)}</b>
      <span class="vf-head-btns">
        ${turns.length && !busy ? `<button type="button" class="btn ghost" data-vf-clear="${esc(key)}">새 대화</button>` : ""}
        <button type="button" class="btn ghost" data-vf-close="${esc(key)}">닫기</button>
      </span>
    </div>
    ${memoBar}
    ${msgHtml}
    ${!busy && !turns.length ? `<div class="chips vf-chips">${chips.map(([label, q]) => `<button type="button" class="chip" data-vf-chip="${esc(q)}" data-vf-key="${esc(key)}">${esc(label)}</button>`).join("")}</div>` : ""}
    ${VF.err[key] ? `<p class="note" role="status">${esc(VF.err[key])}</p>` : ""}
    ${VF.note ? `<p class="small muted" role="status">${esc(VF.note)}</p>` : ""}
    <form class="vf-form stack" data-vf-form="${esc(key)}">
      <textarea class="vf-in" data-vf-in="${esc(key)}" rows="2" maxlength="1500" placeholder="${isBatch ? "어떻게 처리할지 적어 주세요" : "예: 뜻을 더 쉽게 고쳐 줘 / 다른 단어와 중복인지 봐 줘 / 삭제 검토해 줘"}" ${busy ? "disabled" : ""}>${esc(draft)}</textarea>
      <div class="btns">
        ${busy
          ? `<button type="button" class="btn" data-vf-stop="${esc(key)}">■ 멈추기</button>`
          : `<button type="submit" class="btn primary">▶ 이 자리에서 바로 고치기</button>${!isBatch ? `<button type="button" class="btn ghost" data-vf-memo="${esc(key)}">메모만 저장</button>` : ""}`}
      </div>
    </form>
  </div>`;
}

document.addEventListener("input", e => {
  const ta = e.target;
  if (!ta?.classList?.contains("vf-in")) return;
  VF.drafts[ta.dataset.vfIn] = ta.value;
});
document.addEventListener("keydown", e => {
  const ta = e.target;
  if (!ta?.classList?.contains("vf-in") || e.isComposing || e.key !== "Enter" || e.shiftKey) return;
  if (window.matchMedia("(pointer: fine)").matches) {
    e.preventDefault();
    vfSend(ta.dataset.vfIn);
  }
});
document.addEventListener("submit", e => {
  const form = e.target;
  const key = form?.dataset?.vfForm;
  if (!key) return;
  e.preventDefault();
  vfSend(key);
});
document.addEventListener("click", e => {
  const el = e.target.closest("[data-vf-open],[data-vf-close],[data-vf-clear],[data-vf-stop],[data-vf-chip],[data-vf-pick],[data-vf-write],[data-vf-memo]");
  if (!el) return;
  const d = el.dataset;
  if (d.vfOpen) { vfOpen(d.vfOpen); return; }
  if (d.vfClose) { vfClose(d.vfClose); return; }
  if (d.vfClear) { vfClear(d.vfClear); return; }
  if (d.vfStop) { vfStop(d.vfStop); return; }
  if (d.vfChip) { vfSend(d.vfKey, d.vfChip); return; }
  if (d.vfPick) { vfSend(d.vfKey, d.vfPick); return; }
  if (d.vfMemo) { vfSaveMemo(d.vfMemo); return; }
  if (d.vfWrite) {
    const ta = document.querySelector(`[data-vf-in="${CSS.escape(d.vfWrite)}"]`);
    if (ta) { ta.focus(); ta.scrollIntoView({ block: "nearest" }); }
  }
});
setInterval(() => { for (const k of Object.keys(VF.busy)) vfPaintLive(k); }, 1000);
