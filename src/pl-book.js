/* ───────── 러닝 노트 교과서 — 체화 주제 한 편을 한 번에 읽고 넣기 (palace.html 이 pl-learn.js 다음에 끼운다 · 2026-12-18) ─────────
   줄마다 여는 해설 대신 광고 · 강의 실습 교과서처럼 한 주제 전체를 한 번에 읽는다. 부분마다 ★ 즐겨찾기 · ✓ 이미 앎 표시 · 취소 · 바로 이동 · 건너뛰기,
   해설 초안을 한꺼번에 받아 한 번에 확인하고 넣는다.
   · ① 교과서: 흐름 줄 하나 = 한 부분(소제목). 해설(왜 · 예시 · 맥락 · 결합)은 펼치지 않아도 늘 보인다 — explain-rich.js(ER.block)로
     광고 · 강의 실습 교과서와 같은 모양(굵게 · ==형광펜== · 얇은 표 · ```흐름 도식 · 해석 한 줄).
   · 해설 칸 줄바꿈: 맥 learn_app.py 는 칸을 한 줄(빈칸을 하나로 · 600자)로 둔다 → 앱이 줄바꿈을 「 ¶ 」로 바꿔 보내고 읽을 때 되돌린다(LB_ENC · LB_DEC).
     600자를 넘으면 넣기를 막는다 — 맥이 뒤를 잘라 표가 깨지지 않게. 볼트에서는 「- 왜: 첫 줄 ¶ | 표 | … 」처럼 보인다.
   · 표시 ★ 즐겨찾기 · ✓ 이미 앎: pl.mark/<체화 페이지 id> {page, marks: {열쇠: {fav, known, t, i, n, at, gone?}}, at}
       열쇠 = 흐름 줄 글(위키 링크 · 꾸밈 · 빈칸 뺀) 해시 — 줄 순서가 바뀌거나 앞줄을 지워도 그 줄을 따라간다. 앱에서 줄을 고치면 열쇠를 옮기고(lbMove),
       지우면 gone. 볼트에서 직접 고쳐 글이 바뀐 줄은 줄 수가 같을 때만 같은 번호(i)의 주인 없는 표시를 빌려 보인다. 「📝 설명 그대로」는 열쇠 full.
       취소도 지우지 않고 false 로 남긴다(at) — 두 기기가 다른 줄을 눌러도 열쇠마다 새 것이 이긴다.
       이 기기 먼저(localStorage pl.mark.pend) → 서버가 받으면 뺀다. 못 올리면 위쪽 한 줄 · 연결되면(online · 30초 · 새 자료) 저절로 다시.
   · 해설 초안 한 번에(lbAsk): 빈 줄만 · 전체 새로(기존 해설은 넣기 전까지 그대로, 빈 칸은 기존 값 유지) → 부분마다 미리보기 · 「넣기에 포함」 · 고치기
     → 「고른 n개 볼트에 넣기」 한 번(pl.edit learn-note 를 부분마다, before = 볼트 원래 값). 쓰기는 사람이 누를 때만.
     · ★ 즐겨찾기만 보는 중에는 일괄 넣기 · 버리기가 보이는 초안에만 닿는다. 초안이 새로 오면 전체 보기로 돌아간다.
     · 초안은 받을 때의 흐름 줄 글(line)을 기억한다 — 줄을 고치거나 지워 번호가 바뀌면 같은 글의 줄로 옮기고, 못 찾으면 넣기를 막는다(lbFixDrafts).
     · 보내지 못한 넣기(인터넷 · 맥 「못 넣음」)는 초안을 되살린다(LB.sent). 고치는 중인 초안은 새로 받은 초안이 덮지 않는다. */
const LB_KEYS = [["why", "왜 그런지"], ["ex", "예시"], ["ctx", "원래 맥락"]];
const LB_MAXC = 600;
const LB = { pend: lsGet("pl.mark.pend", {}), srv: {}, err: "", busy: {}, again: {}, skip: lsGet("pl.ln.skip", true) !== false, peek: {}, only: "", dedit: {}, jumped: "", ctl: null, sent: {} };   // only = ★ 만 보는 페이지 id (다른 주제로 가면 저절로 전체) · sent[고침 id] = {key, dr}
const LB_ENC = s => String(s == null ? "" : s).replace(/\r/g, "").split("\n").map(x => x.replace(/\s+$/, "")).join(" ¶ ")
  .replace(/(\s*¶\s*){3,}/g, " ¶ ¶ ").replace(/^(\s*¶\s*)+|(\s*¶\s*)+$/g, "").replace(/[ \t]+/g, " ").trim();
const LB_DEC = s => String(s == null ? "" : s).split(/[ \t]*¶[ \t]*/).join("\n");
const lbLen = s => LB_ENC(s).replace(/\s+/g, " ").trim().length;   // 맥 _one 과 같은 셈
const lbNorm = s => String(s || "").replace(/\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g, "$1").replace(/[*=`_~]/g, "").replace(/\s+/g, "").toLowerCase();
const lbHash = s => { let h = 5381; for (let k = 0; k < s.length; k++) h = (h * 33 + s.charCodeAt(k)) >>> 0; return h.toString(36); };
function lbKeys(flow){ const seen = {}; return flow.map(t => { const b = "l" + lbHash(lbNorm(t)); seen[b] = (seen[b] || 0) + 1; return seen[b] > 1 ? b + "_" + seen[b] : b; }); }
const lbPath = pid => "pl.mark/" + String(pid).replace(/\//g, "∕");
const lbPlain = s => String(s || "").replace(/\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g, "$1").replace(/\*\*|==/g, "");
const lbPutPend = () => lsPut("pl.mark.pend", LB.pend);

/* 서버 + 이 기기 대기 — 열쇠마다 at 이 새 것 */
function lbMarks(pid){
  const a = LB.srv[pid]?.marks || {}, b = LB.pend[pid]?.marks || {}, out = {};
  new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { const x = a[k], y = b[k]; out[k] = !x ? y : !y ? x : String(y.at || "") >= String(x.at || "") ? y : x; });
  return out;
}
/* 이 페이지의 학습 부분 — 흐름 줄마다 {i, t, key, m} (+ 설명 그대로 full) */
function lbParts(p, v){
  v = v || lnView(p);
  const keys = lbKeys(v.flow), M = lbMarks(p.id), taken = new Set(keys.filter(k => M[k]));
  const parts = v.flow.map((t, k) => {
    let key = keys[k], m = M[key];
    if (!m) {   // 볼트에서 글이 바뀐 줄 — 줄 수가 같을 때만 같은 번호의 주인 없는 표시를 빌린다
      const o = Object.entries(M).find(([kk, x]) => kk !== "full" && !taken.has(kk) && !keys.includes(kk) && !x.gone && +x.i === k + 1 && +x.n === v.flow.length);
      if (o) { taken.add(o[0]); m = o[1]; return { i: k + 1, t, key, m, from: o[0] }; }
    }
    return { i: k + 1, t, key, m: m || {} };
  });
  return parts;
}
const lbFull = p => Array.isArray(p.full) && p.full.some(x => String(x).trim());
function lbCount(p){ const ps = lbParts(p), f = lbMarks(p.id).full || {}; return { fav: ps.filter(x => x.m.fav).length + (f.fav && lbFull(p) ? 1 : 0), known: ps.filter(x => x.m.known).length + (f.known && lbFull(p) ? 1 : 0) }; }

/* 표시 바꾸기 — 이 기기에 먼저 쓰고 서버로 */
function lbSet(p, key, patch, part){
  const pid = p.id, cur = LB.pend[pid] || { page: pid, marks: {} }, base = lbMarks(pid)[key] || part?.m || {};
  const n = lnView(p).flow.length;
  cur.marks[key] = { fav: !!base.fav, known: !!base.known, t: String(part?.t ?? base.t ?? "").slice(0, 200), i: part ? part.i : (+base.i || 0), n, ...patch, at: nowIso() };
  cur.at = nowIso(); LB.pend[pid] = cur; lbPutPend();
  lbFlush(pid);
}
async function lbFlush(pid){
  if (!LB.pend[pid] || !canWrite()) { render(); return; }
  if (LB.busy[pid]) { LB.again[pid] = true; return; }
  LB.busy[pid] = true;
  const snap = JSON.stringify(LB.pend[pid]), data = { page: pid, marks: lbMarks(pid), at: nowIso() };
  render();
  try {
    await db.doc(lbPath(pid)).set(data);
    LB.srv[pid] = data;
    if (JSON.stringify(LB.pend[pid]) === snap) { delete LB.pend[pid]; lbPutPend(); }
    if (!Object.keys(LB.pend).length) LB.err = "";
  } catch(e) { LB.err = "★ · ✓ 표시를 아직 못 올렸어요 — 이 기기에 남겨 두고, 연결되면 저절로 올려요."; }
  finally { LB.busy[pid] = false; if (LB.again[pid]) { LB.again[pid] = false; lbFlush(pid); } else render(); }
}
const lbFlushAll = () => Object.keys(LB.pend).forEach(pid => { if (!LB.busy[pid]) lbFlush(pid); });
window.addEventListener("online", lbFlushAll);
setInterval(() => { if (Object.keys(LB.pend).length) lbFlushAll(); }, 30000);
/* 서버 표시 받기 — palace.html init 이 pl.mark 를 듣고 부른다 */
function lbOnSnap(q){
  const m = {}; q.docs.forEach(d => { if (!d.exists) return; const x = d.data(); m[x?.page || d.id] = x; });
  LB.srv = m; lbFlushAll(); render();
}
/* 앱에서 흐름 줄을 고치거나 지울 때 표시를 따라 옮긴다 (pl-learn.js lsave · ldel) */
function lbMove(p, i, text){
  const part = lbParts(p)[i - 1]; if (!part || (!part.m.fav && !part.m.known)) return;
  const nk = lbKeys(lnView(p).flow.map((t, k) => k === i - 1 ? text : t))[i - 1];
  lbSet(p, nk, { fav: !!part.m.fav, known: !!part.m.known, t: text }, { ...part, t: text });
  lbSet(p, part.key, { gone: true }, part);
}
function lbGone(p, i){ const part = lbParts(p)[i - 1]; if (part && (part.m.fav || part.m.known)) lbSet(p, part.key, { gone: true }, part); }
const lbStar = (p, i) => { const x = lbParts(p)[i - 1]; return x?.m.fav ? `<span class="lb-star" title="즐겨찾기" aria-label="즐겨찾기">★</span> ` : ""; };

/* ---------- 해설 그리기 ---------- */
function lbNoteMd(n){
  const L = [];
  LB_KEYS.concat([["bind", "결합 장면"]]).forEach(([k, nm]) => { const s = LB_DEC(n?.[k]).trim(); if (s) L.push("**" + nm + "**", "", s, ""); });
  return L.join("\n");
}
const lbHas = n => LB_KEYS.some(([k]) => String(n?.[k] || "").trim());
const lbEr = md => window.ER ? ER.block(md, { cls: "lb-er" }) : `<div class="lb-er">${esc(md).replace(/\n/g, "<br>")}</div>`;

/* 보이는 것 — 교과서 그리기 · 일괄 넣기/버리기 · 입력 중 막대 갱신이 같은 셈을 쓴다 */
function lbState(p, v){
  v = v || lnView(p);
  lbWatchSent(); lbFixDrafts(p, v);
  const parts = lbParts(p, v), M = lbMarks(p.id), full = lbFull(p), fm = M.full || {};
  const all = parts.map(x => ({ ...x, kind: "line" })).concat(full ? [{ i: 0, t: "📝 설명 그대로", key: "full", m: fm, kind: "full" }] : []);
  const nFav = all.filter(x => x.m.fav).length, nKnown = all.filter(x => x.m.known).length;
  if (LB.only === p.id && !nFav) LB.only = "";   // 마지막 ★ 를 뺐으면 전체 보기로 — 「다음 부분」 단추도 전체 기준
  const only = LB.only === p.id ? "fav" : "";
  const shown = all.filter(x => !only || x.m.fav);
  const drafts = parts.filter(x => LE.draft[p.id + "#" + x.i]);
  const vis = drafts.filter(x => shown.some(y => y.kind === "line" && y.i === x.i));   // 화면에 보이는 초안만 — 숨은 초안은 일괄 넣기 · 버리기에서 빠진다
  return { v, parts, all, nFav, nKnown, only, shown, drafts, vis, picked: vis.filter(x => lbOk(p, x.i)) };
}
function lbBarHtml(p, S){
  const { drafts, vis, picked } = S; if (!drafts.length) return "";
  const hid = drafts.length - vis.length, off = vis.length - picked.length;
  return `<div class="lb-bar" role="region" aria-label="받은 초안 한 번에 넣기">
      <span class="small"><b>초안 ${vis.length}</b> · 넣기 고름 <b class="mono">${picked.length}</b>${off ? ` · <span class="muted">빠짐 ${off}</span>` : ""}${hid ? ` · <span class="muted">숨은 초안 ${hid} — 그대로 둬요</span>` : ""}</span>
      <button class="btn primary sm" data-bk="putall" ${picked.length && canWrite() ? "" : "disabled"}>고른 ${picked.length}개 볼트에 넣기</button>
      ${vis.length ? `<button class="btn ghost sm" data-bk="dropall">${hid ? "보이는 " : ""}초안 ${vis.length}개 버리기</button>` : ""}
      ${hid ? `<button class="btn ghost sm" data-bk="only" data-v="">전체 보기</button>` : ""}</div>`;
}
/* ① 교과서 본문 */
function lbBook(p, v){
  const S = lbState(p, v), { parts, all, nFav, nKnown, only, shown } = S; v = S.v;
  const empty = parts.filter(x => !lbHas(v.notes[x.i]) && !LE.draft[p.id + "#" + x.i]);
  const busy = parts.some(x => LE.ask[p.id + "#" + x.i]?.busy);
  const hash = lnHash().split("/");
  if (hash[3] && LB.jumped !== location.hash) setTimeout(lbJumpHash, 80);
  const toc = `<nav class="lb-toc" aria-label="차례 — 누르면 그 부분으로 가요">${all.map(x => `<button type="button" class="${x.m.known ? "known" : ""}" data-bk="go" data-i="${x.i}">
      <span class="n">${x.kind === "full" ? "📝" : x.i}</span><span class="t">${x.kind === "full" ? "설명 그대로 (원문)" : esc(lbPlain(x.t))}</span>
      <span class="k">${x.m.fav ? `<b class="fav" aria-label="즐겨찾기">★</b>` : ""}${x.m.known ? `<span class="kn">✓ 앎</span>` : ""}${!x.m.known && x.kind === "line" && !lbHas(v.notes[x.i]) ? `<span class="muted">해설 없음</span>` : ""}</span></button>`).join("")}</nav>`;
  const tool = `<div class="lb-tool" role="group" aria-label="교과서 보기">
      <button type="button" class="chip${only ? "" : " on"}" data-bk="only" data-v="" aria-pressed="${!only}">전체<span>${all.length}</span></button>
      <button type="button" class="chip${only ? " on" : ""}" data-bk="only" data-v="fav" aria-pressed="${!!only}" ${nFav ? "" : "disabled"}>★ 즐겨찾기<span>${nFav}</span></button>
      <button type="button" class="chip${LB.skip ? " on" : ""}" data-bk="skip" aria-pressed="${LB.skip}">✓ 아는 것 건너뛰기<span>${nKnown}</span></button></div>`;
  const ask = parts.length ? `<div class="lb-ask">
      <p class="small"><b>해설 한 번에 받기</b> <span class="muted">— Brainy가 초안을 쓰면 아래에서 한꺼번에 읽고 골라 넣어요. 볼트에는 「넣기」를 눌러야 들어가요.</span></p>
      <div class="btns">${empty.length ? `<button class="btn gold sm" data-bk="askempty" ${busy ? "disabled" : ""}>해설 없는 ${empty.length}부분 받기</button>` : ""}
        <button class="btn ghost sm" data-bk="askall" ${busy ? "disabled" : ""}>전체 새로 받기 (${parts.length})</button>
        ${busy ? `<button class="btn ghost sm" data-bk="stop">멈추기</button>` : ""}</div>
      ${busy ? `<p class="small muted" role="status">Brainy가 볼트 「떼어 온 곳」을 읽고 교과서 해설을 쓰는 중이에요… (1~4분)</p>` : ""}</div>` : "";
  const goal = p.why ? lbEr(`> [!목표] ${String(p.why).replace(/\n/g, " ")}`) : "";
  const bar = lbBarHtml(p, S);
  return `${goal}
    <div class="lb-head"><p class="small muted">한 주제를 위에서 아래로 한 번에 읽어요. 부분마다 <b>☆ 즐겨찾기</b> · <b>✓ 이미 알아요</b>를 눌러 두면 차례에서 바로 가고, 아는 부분은 건너뛰어요. 다시 누르면 취소돼요.</p>
      ${LB.err ? `<p class="note" role="status">${esc(LB.err)}</p>` : !canWrite() && Object.keys(LB.pend).length ? `<p class="small muted" role="status">표시는 이 기기에 저장돼 있어요 — 연결되면 올려요.</p>` : ""}
      ${tool}${toc}${ask}</div>
    <div class="lb-parts" data-learnpick data-learntitle="${esc(p.title)}" data-learnsrc="${esc("체화 교과서 · " + p.title)}">${shown.map(x => lbPart(p, v, x, all, only)).join("") || `<p class="small muted">흐름이 비어 있어요.</p>`}${bar}</div>`;
}
function lbNext(all, x, only){
  const at = all.findIndex(y => y.key === x.key && y.i === x.i);
  return all.slice(at + 1).find(y => !(LB.skip && y.m.known) && (!only || y.m.fav)) || null;
}
function lbPart(p, v, x, all, only){
  const key = p.id + "#" + x.i, dr = x.kind === "line" ? LE.draft[key] : null, ask = LE.ask[key], n = v.notes[x.i] || {};
  const fold = LB.skip && x.m.known && !LB.peek[p.id + "@" + x.key] && !dr;   // 초안이 있으면 접지 않는다 — 읽지 않은 초안이 넣기에 섞이지 않게
  const nx = lbNext(all, x, only);
  const head = `<div class="lb-ph"><span class="n" aria-hidden="true">${x.kind === "full" ? "📝" : x.i}</span>
      <h4 id="lb-h-${x.i}">${x.kind === "full" ? "설명 그대로 <small class=\"muted\">원문 · 외울 흐름과 따로</small>" : lnLink(x.t)}</h4></div>
    <div class="lb-mk" role="group" aria-label="${x.kind === "full" ? "설명 그대로" : x.i + "번 부분"} 표시">
      <button type="button" class="chip fav${x.m.fav ? " on" : ""}" data-bk="fav" data-i="${x.i}" aria-pressed="${!!x.m.fav}">${x.m.fav ? "★ 즐겨찾기" : "☆ 즐겨찾기"}</button>
      <button type="button" class="chip known${x.m.known ? " on" : ""}" data-bk="known" data-i="${x.i}" aria-pressed="${!!x.m.known}">${x.m.known ? "✓ 이미 앎" : "이미 알아요"}</button></div>`;
  const cls = `lb-part${x.m.known ? " known" : ""}${x.m.fav ? " fav" : ""}`;
  const id = `lb-part-${x.i}`;
  if (fold) return `<article class="${cls}" id="${id}" tabindex="-1" aria-labelledby="lb-h-${x.i}">${head}
      <p class="lb-fold small">이미 아는 부분이라 건너뛰었어요. <button type="button" class="btn ghost sm" data-bk="peek" data-i="${x.i}">펼쳐 보기</button>${nx ? ` <button type="button" class="btn ghost sm" data-bk="go" data-i="${nx.i}">다음 부분 ↓ <span class="muted">${nx.kind === "full" ? "설명 그대로" : nx.i}</span></button>` : ""}</p></article>`;
  let body = "";
  if (x.kind === "full") body = lbEr(p.full.join("\n"));
  else if (dr) body = lbDraft(p, x.i, dr);
  else if (lbHas(n) || n.bind) body = lbEr(lbNoteMd(n)) + `<div class="btns lb-sm"><button type="button" class="btn ghost sm" data-bk="edit" data-i="${x.i}">✏ 해설 고치기</button></div>`;
  else body = `<p class="small muted">아직 해설이 없어요.</p>
      ${ask?.busy ? `<p class="small muted" role="status">Brainy가 이 부분 해설을 쓰는 중이에요…</p>` : ""}
      <div class="btns lb-sm"><button type="button" class="btn gold sm" data-bk="ask" data-i="${x.i}" ${ask?.busy ? "disabled" : ""}>Brainy에게 해설 받기</button><button type="button" class="btn ghost sm" data-bk="edit" data-i="${x.i}">직접 쓰기</button></div>`;
  if (ask?.err && x.kind === "line") body += `<p class="note">${esc(ask.err)}</p>`;
  const peekBack = LB.skip && x.m.known ? `<button type="button" class="btn ghost sm" data-bk="peek" data-i="${x.i}">다시 접기</button>` : "";
  const foot = `<div class="lb-foot">${peekBack}${nx ? `<button type="button" class="btn ghost sm" data-bk="go" data-i="${nx.i}">다음 부분 ↓ <span class="muted">${nx.kind === "full" ? "설명 그대로" : nx.i}</span></button>` : ""}</div>`;   // 마지막 부분 — 아래 페이지 공통 「다음 — ② 외울 부분 →」 하나만 (같은 단추 두 개였음)
  return `<article class="${cls}" id="${id}" tabindex="-1" aria-labelledby="lb-h-${x.i}">${head}<div class="lb-body">${body}</div>${foot}</article>`;
}
/* 초안 — 미리보기 · 넣기에 포함 · 고치기 (고친 글은 칸에서 바로 LE.draft 에 — 다시 그려도 남는다) */
function lbOver(dr){ return LB_KEYS.filter(([k]) => lbLen(dr[k]) > LB_MAXC); }
const lbOverMsg = over => over.length ? `${over.map(([, nm]) => nm).join(" · ")} 칸이 ${LB_MAXC}자를 넘어요 — 줄여야 넣을 수 있어요(볼트 한 칸 한도).` : "";
function lbOk(p, i){ const dr = LE.draft[p.id + "#" + i]; return !!dr && !dr.stale && dr.pick !== false && !lbOver(dr).length && LB_KEYS.some(([k]) => String(dr[k] || "").trim() || String(lnView(p).notes[i]?.[k] || "").trim()); }
/* 초안 열쇠는 줄 번호 — 받은 뒤 흐름 줄을 고치거나 지우면 번호가 밀린다. 받을 때의 줄 글(dr.line)로 제자리를 찾고, 못 찾으면 stale(넣기 막음) */
function lbFixDrafts(p, v){
  const pre = p.id + "#", flow = v.flow, moved = [];
  Object.keys(LE.draft).filter(k => k.startsWith(pre)).forEach(k => {
    const i = +k.slice(pre.length), dr = LE.draft[k]; if (!dr || dr.line == null) return;
    if (lbNorm(flow[i - 1]) === lbNorm(dr.line)) { dr.stale = false; return; }
    moved.push({ i, dr, ed: LB.dedit[k] }); delete LE.draft[k]; delete LB.dedit[k];
  });
  let lost = 0;
  moved.forEach(x => {   // 같은 글의 줄이 하나뿐이고 비어 있으면 그리로
    const js = flow.map((t, k) => k + 1).filter(j => lbNorm(flow[j - 1]) === lbNorm(x.dr.line));
    if (js.length === 1 && !LE.draft[pre + js[0]]) { x.dr.stale = false; LE.draft[pre + js[0]] = x.dr; if (x.ed) LB.dedit[pre + js[0]] = true; x.done = true; }
  });
  moved.filter(x => !x.done).forEach(x => {   // 못 찾음 — 제 번호 자리가 비어 있으면 막아 둔 채 남기고(고친 줄), 아니면 버린다(지운 줄)
    if (x.i <= flow.length && !LE.draft[pre + x.i]) { x.dr.stale = true; LE.draft[pre + x.i] = x.dr; if (x.ed) LB.dedit[pre + x.i] = true; }
    else lost++;
  });
  if (lost) setTimeout(() => toast(`지운 흐름 줄의 해설 초안 ${lost}개를 버렸어요 — 볼트 해설은 그대로예요`), 0);
}
/* 보낸 넣기가 실패하면 초안을 되살린다 — 인터넷 실패는 sendEdit fail, 맥 「못 넣음」은 여기서 */
function lbBack(key, dr){ if (!LE.draft[key]) { LE.draft[key] = { ...dr, pick: true, _back: true }; delete LB.dedit[key]; } }
function lbWatchSent(){
  Object.entries(LB.sent).forEach(([id, x]) => {
    const e = EDITS.find(y => y.id === id); if (!e) return;
    if (e.status === "못 넣음") { lbBack(x.key, x.dr); delete LB.sent[id]; }
    else if (e.status !== "올림") delete LB.sent[id];
  });
}
function lbDraft(p, i, dr){
  const key = p.id + "#" + i, ed = LB.dedit[key], over = lbOver(dr), pick = dr.pick !== false && !over.length && !dr.stale;
  const prev = lbNoteMd(dr);
  return `<div class="lb-draft${pick ? "" : " off"}">
    <div class="meta"><span class="pill gold" data-lpill="${i}">${dr._brainy ? "Brainy 초안" : "고치는 중"}</span>
      <label class="lb-pick"><input type="checkbox" data-bk="pick" data-i="${i}" ${pick ? "checked" : ""} ${over.length || dr.stale ? "disabled" : ""}> 넣기에 포함</label></div>
    ${dr.stale ? `<p class="note">이 초안을 받은 뒤 흐름 줄이 바뀌었어요 — 다른 줄 해설로 들어가지 않게 넣기를 막았어요. 「버리기」 뒤 다시 받거나 직접 써 주세요.<br><span class="small">받을 때 줄: ${esc(lbPlain(dr.line))}</span></p>` : ""}
    ${dr._back ? `<p class="note" role="status">볼트에 넣지 못해 초안을 되살렸어요 — 다시 넣을 수 있어요.</p>` : ""}
    ${ed ? LB_KEYS.map(([k, nm]) => `<label class="small muted">${nm}${k === "ex" ? " — 표 · ```흐름 도 돼요" : ""}<textarea class="pl-in" data-ld="${k}" data-i="${i}" rows="${k === "ex" ? 5 : 3}">${esc(dr[k] || "")}</textarea>
        <span class="lb-cnt${lbLen(dr[k]) > LB_MAXC ? " bad" : ""}" data-lcnt="${k}-${i}">${lbLen(dr[k])}/${LB_MAXC}</span></label>`).join("")
      : prev.trim() ? lbEr(prev) : `<p class="small muted">빈 초안이에요 — 「고치기」로 써 주세요.</p>`}
    <p class="note" data-lover="${i}"${over.length ? "" : " hidden"}>${lbOverMsg(over)}</p>
    <div class="btns lb-sm"><button type="button" class="btn primary sm" data-bk="one" data-i="${i}" ${lbOk(p, i) && canWrite() ? "" : "disabled"}>이 부분만 넣기</button>
      <button type="button" class="btn ghost sm" data-bk="dedit" data-i="${i}" aria-pressed="${!!ed}">${ed ? "미리보기" : "✏ 고치기"}</button>
      <button type="button" class="btn ghost sm" data-bk="drop" data-i="${i}">버리기</button></div></div>`;
}

/* ---------- 넣기 — 부분마다 pl.edit learn-note (before = 볼트 원래 값) ---------- */
function lbPut(p, list){
  if (lnPendOf("learn-line", p.id).length) { toast("고친 흐름 줄을 볼트에 넣는 중이에요 — 몇 초 뒤 다시 눌러 주세요"); return 0; }
  lbFixDrafts(p, lnView(p));
  let sent = 0; const skip = [];
  list.forEach(i => {
    const key = p.id + "#" + i, dr = LE.draft[key]; if (!dr || !lbOk(p, i)) return;
    if (dr.line == null || lbNorm(p.flow[i - 1]) !== lbNorm(dr.line)) { dr.stale = true; return; }   // 받은 줄과 지금 줄이 다르면 넣지 않는다
    if (lnPendOf("learn-note", p.id).some(x => +x.i === i)) { skip.push(i); return; }
    const raw = p.notes?.[i] || {}, d = { kind: "learn-note", file: p.id, i, line: p.flow[i - 1], before: { why: raw.why || "", ex: raw.ex || "", ctx: raw.ctx || "" } };
    let same = true;
    LB_KEYS.forEach(([k]) => { d[k] = LB_ENC(dr[k]); if (d[k] !== LB_ENC(LB_DEC(raw[k] || ""))) same = false; });
    if (same) { delete LE.draft[key]; delete LB.dedit[key]; return; }
    const keep = { ...dr }; let id = null, failed = false;
    delete LE.draft[key];   // 보내는 동안 화면은 넣는 중 해설 — 실패하면 lbBack 이 되살린다
    id = sendEdit(d, "", () => { failed = true; if (id) delete LB.sent[id]; lbBack(key, keep); });
    if (id && !failed) { LB.sent[id] = { key, dr: keep }; delete LB.dedit[key]; sent++; }
    else if (!id) LE.draft[key] = dr;   // 보내지도 못함(연결 전) — 초안 그대로
  });
  render();
  if (sent) toast(`해설 ${sent}부분을 볼트 「## 해설」에 넣어요${skip.length ? ` · ${skip.join(", ")}번은 앞 저장이 끝난 뒤 다시` : ""}`);
  else if (skip.length) toast(`${skip.join(", ")}번은 앞에 넣은 해설을 볼트에 넣는 중이에요 — 몇 초 뒤 다시 눌러 주세요`);
  else toast("바뀐 해설이 없어요");
  return sent;
}

/* 직접 쓰거나 고치는 중인 초안 — 새로 받은 초안이 덮지 않는다 */
const lbMine = k => { const d = LE.draft[k]; return !!d && (!d._brainy || !!LB.dedit[k]); };
/* ---------- Brainy 해설 초안 — 교과서 모양으로. 칸에 채우기만, 넣기는 사람이 누를 때 ---------- */
async function lbAsk(p, list, all){
  if (!list.length) return;
  const sm = await Promise.resolve(window.claude?.use?.("sample")).catch(() => null);
  if (!sm?.json) { toast("Brainy에 연결된 뒤 받을 수 있어요"); return; }
  const v = lnView(p), keys = list.map(i => p.id + "#" + i), lines = {};
  list.forEach(i => { lines[i] = v.flow[i - 1]; });   // 받는 동안 줄이 바뀌어도 초안이 제 줄을 찾게
  keys.forEach(k => { LE.ask[k] = { busy: true }; }); render();
  const ctl = LB.ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 240000);
  const now = list.filter(i => lbHas(v.notes[i])).map(i => `${i}. 왜: ${LB_DEC(v.notes[i].why)} / 예시: ${LB_DEC(v.notes[i].ex)} / 맥락: ${LB_DEC(v.notes[i].ctx)}`.replace(/\n/g, " "));
  const prompt = `러닝 노트 체화 페이지 「${p.title}」를 광고 · 강의 실습 교과서처럼 한 번에 읽고 이해하게 할 해설 초안을 쓴다. 줄만 올려 두면 이해가 안 돼 외워지지 않는다 — 외우기 전에 이해시키는 해설이다.
볼트 1_MyBrain/학습/체화/${p.id}.md 와 「떼어 온 곳」 위키 페이지를 읽을 수 있으면 읽고 쓴다. 못 읽으면 아래 글만 보고 쓴다.
[쓰는 법 — 교과서 모양]
- 쉬운 말 · 해요체. 전문용어는 처음 나올 때 괄호로 쉬운 뜻. 없는 사실 · 숫자 · 출처를 지어내지 않는다 — 모르면 "". 지어낸 예는 「예를 들어」로 시작.
- why(왜 그런지): 첫 문장이 답(결론 먼저), 이어 이유 1~2문장. 꼭 기억할 말 하나는 **굵게**, 가장 중요한 구절 하나는 ==형광펜==.
- ex(예시): [닿는 일]에 맞춘 구체적 장면 · 숫자 예. 비교가 이해를 도울 때만 2~3열 작은 마크다운 표(머리줄 + |---| 줄, 3줄 이하), 순서 · 원인→결과가 핵심일 때만 \`\`\`흐름 블록(한 줄 = 한 단계, 3~5줄, 「제목 :: 작은 설명」). 표 · 흐름을 넣었으면 바로 아래 「→ 볼 곳: …」 해석 한 문장. 필요 없으면 글만.
- ctx(원래 맥락): 떼어 온 위키 [[이름]] 과 어느 절인지 한두 문장(못 찾으면 "").
- 줄바꿈은 JSON 문자열 안 \\n. 한 칸은 450자 안(표 · 흐름 포함). HTML 은 쓰지 않는다. 같은 내용을 칸마다 되풀이하지 않는다.
[왜 외우나] ${p.why || "(없음)"}
[닿는 일] ${p.tasks.join(" · ") || "(없음)"}
[흐름]
${v.flow.map((f, k) => `${k + 1}. ${f}`).join("\n")}
[떼어 온 곳] ${p.from.join(" / ") || "(없음)"}
${now.length ? `[지금 해설 — 더 쉽고 자세하게 새로 쓴다]\n${now.join("\n")}\n` : ""}[해설할 줄] ${list.join(", ")}
출력 JSON만: {"notes":[{"i":1,"why":"…","ex":"…","ctx":"…"}]}`;
  try {
    const r = await sm.json(prompt, { where: "mac", modelTier: "default", cache: false, signal: ctl.signal });
    const got = Array.isArray(r?.notes) ? r.notes : [];
    let n = 0, kept = 0;
    list.forEach(i => {
      const g = got.find(x => +x.i === i), k = p.id + "#" + i, old = v.notes[i] || {};
      if (lbMine(k)) { kept++; delete LE.ask[k]; return; }   // 받는 사이 직접 쓰기 · 고치기를 시작했으면 그 글을 덮지 않는다
      if (g && LB_KEYS.some(([f]) => String(g[f] || "").trim())) {
        const d = { _brainy: true, pick: true, line: lines[i] };
        LB_KEYS.forEach(([f]) => { const s = String(g[f] || "").trim(); d[f] = s || (all ? LB_DEC(old[f] || "") : ""); });   // 전체 새로: 빈 칸은 기존 값 그대로
        LE.draft[k] = d; delete LE.ask[k]; n++;
      } else LE.ask[k] = { err: "이 부분 해설을 받지 못했어요 — 다시 눌러 주세요." };
    });
    if (n && LB.only === p.id) LB.only = "";   // 새 초안은 전체 보기에서 — ★ 만 보다가 숨은 초안이 생기지 않게
    if (n || kept) toast((n ? `해설 초안 ${n}부분이 왔어요 — 읽고 고른 뒤 「볼트에 넣기」` : "") + (kept ? `${n ? " · " : ""}고치는 중인 ${kept}부분은 그대로 뒀어요` : ""));
  } catch(e) {
    keys.forEach(k => { LE.ask[k] = { err: e?.code === "cancelled" || e?.name === "AbortError" ? (ctl._stop ? "멈췄어요 — 다시 받을 수 있어요." : "너무 오래 걸려 멈췄어요 — 다시 눌러 주세요.") : "해설을 받지 못했어요 — " + (e?.message || "답이 비었어요") }; });
  } finally { clearTimeout(tm); if (LB.ctl === ctl) LB.ctl = null; render(); }
}

/* ---------- 바로 이동 ---------- */
function lbGo(i, smooth = true){
  const el = document.getElementById("lb-part-" + i);
  if (!el) { if (LB.only) { LB.only = ""; render(); return lbGo(i, smooth); } return false; }
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "start", behavior: smooth && !reduce ? "smooth" : "auto" });
  el.focus({ preventScroll: true });
  return true;
}
/* #learn/<주제>/1/<번호> — 즐겨찾기 모음 · 다른 화면에서 그 부분으로 */
function lbJumpHash(){
  const h = lnHash().split("/"); if (h[0] !== "learn" || h[2] !== "1" || !h[3]) return;
  if (LB.jumped === location.hash) return;
  if (lbGo(+h[3] || 0, false)) LB.jumped = location.hash;
}
window.addEventListener("hashchange", () => { LB.jumped = ""; setTimeout(lbJumpHash, 80); });

/* 체화 탭 — ★ 즐겨찾기 모음 (모든 페이지) */
function lbFavCard(){
  const rows = [];
  lnPages().forEach(p => {
    lbParts(p).filter(x => x.m.fav).forEach(x => rows.push(`<a class="row" href="#learn/${encodeURIComponent(p.id)}/1/${x.i}"><span class="lb-star" aria-hidden="true">★</span><div class="t"><b>${lnLink(x.t)}</b><span>${esc(p.title)} · ${x.i}번${x.m.known ? " · ✓ 앎" : ""}</span></div></a>`));
    if (lbMarks(p.id).full?.fav && lbFull(p)) rows.push(`<a class="row" href="#learn/${encodeURIComponent(p.id)}/1/0"><span class="lb-star" aria-hidden="true">★</span><div class="t"><b>📝 설명 그대로</b><span>${esc(p.title)}</span></div></a>`);
  });
  return rows.length ? `<section class="card stack"><h2>★ 즐겨찾기 ${rows.length}</h2><div class="list">${rows.join("")}</div><p class="small muted">누르면 그 교과서 부분으로 바로 가요. 교과서에서 ★를 다시 누르면 빠져요.</p></section>` : "";
}

/* ---------- 누르기 ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-bk]"); if (!b || b.tagName === "INPUT") return;
  const p = lnPages().find(x => x.id === lnSub()); if (!p) return;
  const a = b.dataset.bk, i = +b.dataset.i || 0, key = p.id + "#" + i, v = lnView(p);
  const part = i ? lbParts(p, v)[i - 1] : { i: 0, t: "📝 설명 그대로", key: "full", m: lbMarks(p.id).full || {} };
  if (a === "go") { lbGo(i); return; }
  if (a === "only") { LB.only = b.dataset.v ? p.id : ""; render(); return; }
  if (a === "skip") { LB.skip = !LB.skip; lsPut("pl.ln.skip", LB.skip); LB.peek = {}; render(); return; }
  if (a === "peek") { const k = p.id + "@" + part.key; LB.peek[k] = !LB.peek[k]; render(); document.getElementById("lb-part-" + i)?.focus({ preventScroll: true }); return; }
  if (a === "fav" || a === "known") {
    if (!part) return;
    const on = !part.m[a];
    lbSet(p, part.key, { [a]: on }, part);
    if (part.from) lbSet(p, part.from, { gone: true }, part);   // 빌려 온 표시는 이 줄 열쇠로 옮겼다
    if (a === "known" && on && LB.skip) LB.peek[p.id + "@" + part.key] = false;
    toast(a === "fav" ? (on ? "★ 즐겨찾기에 넣었어요 — 체화 탭 「★ 즐겨찾기」에서도 바로 가요" : "즐겨찾기를 뺐어요")
      : (on ? (LB.skip ? "✓ 이미 아는 부분 — 접어 두고 건너뛰어요" : "✓ 이미 아는 부분으로 표시했어요") : "「이미 앎」을 취소했어요"));
    setTimeout(() => document.querySelector(`#lb-part-${i} [data-bk="${a}"]`)?.focus({ preventScroll: true }), 0);
    return;
  }
  if (a === "ask") { lbAsk(p, [i], false); return; }
  if (a === "askempty") { lbAsk(p, v.flow.map((_, k) => k + 1).filter(n => !lbHas(v.notes[n]) && !LE.draft[p.id + "#" + n]), false); return; }
  if (a === "askall") {
    const has = v.flow.map((_, k) => k + 1).filter(n => lbHas(v.notes[n])).length;
    const mine = v.flow.map((_, k) => k + 1).filter(n => lbMine(p.id + "#" + n));
    const list = v.flow.map((_, k) => k + 1).filter(n => !mine.includes(n));
    if (!list.length) { toast("모든 부분을 고치는 중이에요 — 넣거나 버린 뒤 새로 받아 주세요"); return; }
    if ((has || mine.length) && !confirm(`${list.length}부분 해설을 모두 새로 받을까요?${has ? `\n지금 해설 ${has}개는 「넣기」를 누르기 전까지 볼트에 그대로 있어요.` : ""}${mine.length ? `\n고치는 중인 ${mine.join(", ")}번은 빼고 받아요.` : ""}`)) return;
    lbAsk(p, list, true); return;
  }
  if (a === "stop") { if (LB.ctl) { LB.ctl._stop = true; LB.ctl.abort(); } return; }
  if (a === "edit") { if (LE.draft[key]) { LB.dedit[key] = true; render(); return; } const n = v.notes[i] || {}; LE.draft[key] = { why: LB_DEC(n.why), ex: LB_DEC(n.ex), ctx: LB_DEC(n.ctx), pick: true, line: v.flow[i - 1] }; LB.dedit[key] = true; render(); document.querySelector(`textarea[data-ld="why"][data-i="${i}"]`)?.focus(); return; }
  if (a === "dedit") { LB.dedit[key] = !LB.dedit[key]; render(); return; }
  if (a === "drop") { delete LE.draft[key]; delete LB.dedit[key]; render(); return; }
  if (a === "dropall") {   // 보이는 초안만 — ★ 만 보는 중 숨은 초안은 건드리지 않는다
    const S = lbState(p, v), hid = S.drafts.length - S.vis.length; if (!S.vis.length) return;
    if (!confirm(`보이는 초안 ${S.vis.length}개를 버릴까요? 볼트 해설은 그대로예요.${hid ? `\n숨은 초안 ${hid}개는 그대로 둬요.` : ""}`)) return;
    S.vis.forEach(x => { delete LE.draft[p.id + "#" + x.i]; delete LB.dedit[p.id + "#" + x.i]; }); render(); return;
  }
  if (a === "one") { document.activeElement?.blur?.(); lbPut(p, [i]); return; }
  if (a === "putall") { document.activeElement?.blur?.(); lbPut(p, lbState(p, v).vis.map(x => x.i)); return; }   // 보이는 초안만
});
document.addEventListener("change", e => {
  const c = e.target.closest?.('input[data-bk="pick"]'); if (!c) return;
  const p = lnPages().find(x => x.id === lnSub()); if (!p) return;
  const dr = LE.draft[p.id + "#" + c.dataset.i]; if (dr) { dr.pick = c.checked; render(); }
});
document.addEventListener("input", e => {
  const t = e.target.closest?.("textarea[data-ld]"); if (!t) return;
  const p = lnPages().find(x => x.id === lnSub()); if (!p) return;
  const dr = LE.draft[p.id + "#" + t.dataset.i]; if (!dr) return;
  dr[t.dataset.ld] = t.value; dr._brainy = false;
  const c = document.querySelector(`[data-lcnt="${t.dataset.ld}-${t.dataset.i}"]`), n = lbLen(t.value);
  if (c) { c.textContent = n + "/" + LB_MAXC; c.classList.toggle("bad", n > LB_MAXC); }
  lbSync(p, +t.dataset.i);
});
/* 입력 중 — 칸을 다시 그리지 않고(글쓰기 자리 유지) 넣기 단추 · 포함 칸 · 600자 안내 · 넣기 막대만 고친다 */
function lbSync(p, i){
  const dr = LE.draft[p.id + "#" + i], el = document.getElementById("lb-part-" + i); if (!dr || !el) return;
  const over = lbOver(dr), pick = dr.pick !== false && !over.length && !dr.stale;
  const one = el.querySelector('[data-bk="one"]'); if (one) one.disabled = !(lbOk(p, i) && canWrite());
  const box = el.querySelector('input[data-bk="pick"]'); if (box) { box.disabled = !!(over.length || dr.stale); box.checked = pick; }
  el.querySelector(".lb-draft")?.classList.toggle("off", !pick);
  const pill = el.querySelector(`[data-lpill="${i}"]`); if (pill) pill.textContent = dr._brainy ? "Brainy 초안" : "고치는 중";
  const note = el.querySelector(`[data-lover="${i}"]`); if (note) { note.textContent = lbOverMsg(over); note.hidden = !over.length; }
  const bar = document.querySelector(".lb-bar"), html = lbBarHtml(p, lbState(p));
  if (bar) { if (html) bar.outerHTML = html; else bar.remove(); }
}
