/* 수정 가능한 표는 맥의 pl.edit 저장 경로로 보내고, 볼트에서 돌아온 결과를 표시한다. */
let VOEDIT = null, VOEDIT_DOCS = {}, addReady = false;
const voTableWord = t => /^(edit|shoot|audio|color|sub|motion|ai)-[0-9]+$/.test(t.id) && !!t.ep;
const voEditable = t => isMine(t.id) || voTableWord(t);
const voEditButton = t => voEditable(t) ? `<button type="button" class="btn ghost" data-vo-edit="${esc(t.id)}">직접 고치기·나누기</button>` : "";
const voEditKey = id => "vo-" + id;
function voEditFeed(currentId){
  const latest = Object.entries(VOEDIT_DOCS).sort(([, a], [, b]) => String(b.at).localeCompare(String(a.at)))[0];
  if (!latest || latest[0] === voEditKey(currentId)) return "";
  const [, request] = latest;
  const status = request.status === "끝" ? "저장했어요" : request.status === "올림" ? "반영을 기다리는 중이에요" : "원본에 반영하지 못했어요";
  return `<p class="note" role="status">${esc(request.term)} · ${status}${request.status === "못 넣음" ? " " + esc(request.err || "") : ""}</p>`;
}
function voEditor(t){
  const saved = VOEDIT_DOCS[voEditKey(t.id)];
  const status = saved?.status === "올림" ? "볼트 반영 대기 중" :
    saved?.status === "못 넣음" ? "원본에 반영하지 못했어요. " + (saved.err || "다시 시도해 주세요.") :
    saved?.status === "끝" ? "원본에 저장했어요." : "";
  const local = VOEDIT?.id === t.id ? VOEDIT : null;
  return `${status ? `<p role="status" class="note">${esc(status)}</p>` : ""}
    ${local ? `<form class="stack" id="vo-edit-form">
      <label for="vo-edit-text">단어와 뜻</label>
      <p class="small muted">한 줄에 ‘단어 — 뜻’을 적어요. 볼트 단어의 이름을 바꾸거나 나누면 새 카드로 시작해요.</p>
      <textarea id="vo-edit-text" name="rows" class="rq-in" rows="4" required maxlength="2400">${esc(local.text)}</textarea>
      <button class="btn ghost word-ask" type="button" data-meaning-line="vo-edit-text">선택한 줄 AI 설명·뜻 다듬기</button>
      <p class="small muted" id="vo-edit-note" role="status"></p>
      <div class="btns"><button class="btn primary" type="submit" ${local.busy || saved?.status === "올림" ? "disabled" : ""}>저장</button>
        <button class="btn ghost" type="button" data-vo-cancel>취소</button></div>
    </form>` : ""}`;
}
document.addEventListener("click", e => {
  const button = e.target.closest("[data-vo-edit],[data-vo-cancel]");
  if (!button) return;
  document.activeElement?.blur();
  if (button.hasAttribute("data-vo-cancel")) { VOEDIT = null; render(); return; }
  const t = BYID[button.dataset.voEdit];
  if (!t || !voEditable(t)) return;
  const terms = t.term.split(" · "), defs = t.def.split(" · ");
  const text = terms.length > 1 && terms.length === defs.length
    ? terms.map((term, i) => term + " — " + defs[i]).join("\n") : t.term + " — " + t.def;
  VOEDIT = { id: t.id, text, term: t.term, def: t.def };
  S.reqEdit = S.reqDelete = null;
  if (typeof VF !== "undefined") VF.openId = null;
  render();
  document.getElementById("vo-edit-text")?.focus();
});
document.addEventListener("input", e => {
  if (e.target.id === "vo-edit-text" && VOEDIT) VOEDIT.text = e.target.value;
});
document.addEventListener("submit", async e => {
  const form = e.target;
  if (form.id !== "vo-edit-form") return;
  e.preventDefault();
  const edit = VOEDIT, t = BYID[edit?.id];
  if (!t || edit.busy) return;
  const message = form.querySelector("#vo-edit-note");
  const rows = form.elements.rows.value.trim().split(/\r?\n/).filter(line => line.trim()).map(line => {
    const at = line.indexOf(" — ");
    return { term: at < 0 ? "" : line.slice(0, at).trim(), def: at < 0 ? "" : line.slice(at + 3).trim() };
  });
  if (!rows.length || rows.length > 8 || rows.some(r => !r.term || !r.def || r.term.length > 120 || r.def.length > 300 || /[|<>]/.test(r.term + r.def))) {
    message.textContent = "단어와 뜻을 ‘ — ’로 나눠 한 줄씩 적어 주세요. 한 번에 최대 8줄이에요."; return;
  }
  if (rows.some(isJunk)) { message.textContent = "시험·검증용 이름(예: ‘검증용 …’)은 단어장에 넣지 않아요. 이름을 바꿔 주세요."; return; }
  const names = rows.map(r => r.term.toLowerCase());
  if (new Set(names).size !== names.length || TERMS.some(word => word.id !== t.id && names.includes(word.term.toLowerCase()))) {
    message.textContent = "이미 있는 단어와 이름이 겹쳐요. 이름을 확인해 주세요."; return;
  }
  if (t.term !== edit.term || t.def !== edit.def) { message.textContent = "편집하는 동안 원본이 바뀌었어요. 편집을 다시 열어 주세요."; return; }
  if (isMine(t.id)) {
    if (mode === "loading" || mode === "db" && !addReady) { message.textContent = "단어장 변경 내역을 불러온 뒤 저장해 주세요."; return; }
    const original = addItems().find(x => x.id === t.id);
    const newRows = rows.map((row, i) => ({ ...original, ...row, id: i ? "mine-" + crypto.randomUUID() : t.id }));
    ADD.items = addItems().flatMap(x => x.id === t.id ? newRows : [x]);
    document.activeElement?.blur();
    VOEDIT = null;
    saveAdd("단어 수정"); return;
  }
  if (mode !== "db" || !db) { message.textContent = "볼트 원본을 고치려면 동기화 연결이 필요해요."; return; }
  const key = voEditKey(t.id), doc = db.doc("pl.edit/" + key);
  const request = { kind: "vocab-table", status: "올림", cat: t.cat, term: t.term, def: t.def, ep: t.ep, rows, at: nowIso() };
  edit.busy = true;
  form.querySelector("[type=submit]").disabled = true;
  message.textContent = "수정 내용을 보내는 중이에요.";
  try {
    const prior = await doc.get();
    if (prior.exists && prior.data()?.status === "올림") { message.textContent = "이미 보낸 수정의 결과를 기다려 주세요."; return; }
    await doc.set(request);
    if (!VOEDIT_DOCS[key] || VOEDIT_DOCS[key].at < request.at) VOEDIT_DOCS[key] = request;
    if (VOEDIT === edit) { VOEDIT = null; if (form.contains(document.activeElement)) document.activeElement.blur(); }
    render();
  } catch {
    delete VOEDIT_DOCS[key];
    message.textContent = "수정을 보내지 못했어요. 연결을 확인하고 다시 눌러 주세요.";
  } finally {
    edit.busy = false;
    const submit = form.querySelector("[type=submit]");
    if (submit) submit.disabled = false;
  }
});

// 한 줄만 고쳐 넣는다. 저장은 기존 편집기에서 사용자가 확정한다.
document.addEventListener("click", e => {
  const b = e.target.closest("[data-meaning-line]");
  if (!b) return;
  const id = b.dataset.meaningLine, box = document.getElementById(id);
  const before = box.value, pos = box.selectionStart, editId = VOEDIT?.id, domain = S.domain;
  const start = before.slice(0,pos).lastIndexOf("\n")+1;
  const end = before.indexOf("\n",pos);
  const line = before.slice(start,end < 0 ? undefined : end).trim();
  const m = line.match(/^(.+?)\s*(?:\t| — | – | - |:\s|：)\s*(.*)$/);
  const term = (m ? m[1] : line).trim();
  if (!term) { toast("설명이 필요한 단어를 적고 그 줄에 커서를 놓아 주세요."); box.focus(); return; }
  WordHelp.open({term, meaning:m ? m[2] : "", source:domain, limit:id==="addIn"?400:300, apply(text){
    const target = document.getElementById(id);
    if (!target || target.value !== before || S.domain !== domain || (id === "vo-edit-text" && VOEDIT?.id !== editId)) throw Error("changed");
    const next = before.slice(0,start) + term + " — " + text.replace(/\s+/g," ") + (end < 0 ? "" : before.slice(end));
    if (next.length > target.maxLength) throw Error("length");
    target.value = next; target.dispatchEvent(new Event("input",{bubbles:true}));
    target.setSelectionRange(start,start);
  }});
});
