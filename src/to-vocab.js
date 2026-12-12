/* ───────── 체화 단어장으로 보내기 — 광고 실습·강의 실습 공통 (ad.html · course.html 이 끼움 · 2026-12-05 동욱
   「광고 실습하고 학습 실습은 내 학습 체화 칸에 바로 넣어서 … 내가 명령하면 학습 체화 칸에 내가 외울 수 있도록 넘어가는 거지」) ─────────
   · 교과서 장(과)마다 「🧠 체화 단어장에 넣기」 단추 — 미리 보고 확정하면 그 장의 외울 것·★ 핵심·확인 문제를 앞·뒤 카드로 바꿔
     vo.in/<from>-<장 번호표> 한 문서에 둔다 = { from, cid, cname, chid, chtitle, f, items: [{t, d, k}], status: "요청", at }.
     k = 용어(앞 용어 → 뒤 뜻) · 문장(앞 앞부분 → 뒤 전체) · 문제(앞 물음 → 뒤 답).
   · 체화 단어장(vocab-lec.js)이 vo.in 을 바로 읽어 「강의」 탭에 「📥 광고 실습 / 📥 <강의>」로 띄운다 → ▶ 바로 익히기 · ✓ 외웠어 · ★ · 맥락.
     맥이 같은 카드를 볼트 「강의 용어.json」에 옮기면 status 를 「넣음」으로 바꾸고, 그때부터는 vo.data/lec 의 것이 보인다(같은 카드 두 번 안 보임).
   · 다시 열면 저장된 뜻을 우선 보여 주며 직접 확정한 카드만 보낸다. 빼기는 단어장 그 장 카드에서.
   · 카드 글은 교과서 원고(볼트)에서만 나온다 — 코드에 넣지 않는다.
   · 강의 실습(from course)은 단어장이 아니라 러닝 노트로 (2026-12-07 동욱 「단어장이 아니라 학습노트에 들어가야」) —
     「📒 러닝 노트에 넣기」 → pl.edit/<id> {kind "learn-in", cname, chtitle, flow, ask, status "올림"} → 맥 palace_app → learn_app.apply_learn_in 이
     볼트 1_MyBrain/학습/체화/<강의> <장>.md 를 「상태: 대기」로 만든다 → 러닝 노트 「체화」 탭. 예전에 단어장(vo.in)으로 간 같은 장은 넣을 때 지운다.
     광고 실습(from ad)은 그대로 체화 단어장. */
window.TV = (() => {
  let db = null, IN = {}, toast = m => {};
  const hid = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  const idOf = o => o.from + "-" + hid(o.cid + "|" + o.chid);
  const SRC = {}, SENDING = new Set();   // 문서 id → 보낼 것 (그린 때의 교과서 내용)
  const VOCAB = "../vocab/?tv=1", LEARN = "../palace/#learn";
  const toLearn = o => o && o.from === "course";   // 강의 실습 → 러닝 노트
  let LE = {}, LP = [];   // pl.edit 중 learn-in · 러닝 노트 페이지 제목
  const lnTitle = o => String((o.cname && !String(o.chtitle).includes(o.cname) ? o.cname + " " : "") + o.chtitle).replace(/[\\/:*?"<>|#^\[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);

  /* 마크다운 한 줄 → 맨 글 */
  const plain = s => String(s || "").replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|__|`/g, "").replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "").replace(/^★\s*/, "").replace(/\s+/g, " ").trim();
  const SEPS = [" — ", " – ", " = ", " → ", ": ", " : ", " - "];
  /* 외울 것 한 줄 → 카드 {t 앞, d 뒤, k} */
  function card(line){
    const raw = String(line || "").replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "").trim(), all = plain(raw);
    if (all.length < 2) return null;
    const b = raw.match(/\*\*([^*]{1,40})\*\*/);
    if (b && plain(b[1]) !== all) {
      const t = plain(b[1]), rest = all.startsWith(t) ? all.slice(t.length).replace(/^\s*(?:—|–|=|→|:|-|은|는|이란|란)\s*/, "") : all;
      return { t, d: rest || all, k: "용어" };
    }
    for (const s of SEPS) {
      const i = all.indexOf(s);
      if (i > 0 && i <= 32 && all.length - i - s.length > 1) return { t: all.slice(0, i).trim(), d: all.slice(i + s.length).trim(), k: "용어" };
    }
    const w = all.split(" "), cut = Math.max(2, Math.ceil(w.length * 0.45));   // 문장: 앞부분만 보고 끝까지 떠올리기
    return w.length > 3 ? { t: w.slice(0, cut).join(" ") + " …", d: all, k: "문장" } : { t: all, d: all, k: "문장" };
  }
  /* 마크다운 글(★ 핵심 본문) → 줄 — 목록 줄은 하나씩, 목록이 없으면 문단마다 */
  function lines(md){
    const L = String(md || "").split("\n").map(x => x.trim()).filter(Boolean).filter(x => !/^#|^>|^\|/.test(x));
    const li = L.filter(x => /^(?:[-*+]|\d+[.)])\s+/.test(x));
    return li.length ? li : L;
  }
  /* 보낼 카드 — memo: 줄 목록 · md: 마크다운 글들 · quiz: [{q, a}] · terms: [{t, d}] */
  function cards(o){
    const out = [], seen = new Set(), add = c => { if (!c || !c.t) return; const k = c.t.toLowerCase().replace(/\s+/g, ""); if (seen.has(k)) return; seen.add(k); out.push(c); };
    (o.terms || []).forEach(x => add({ t: plain(x.t), d: plain(x.d), k: "용어" }));
    (o.memo || []).forEach(x => add(card(x)));
    (o.md || []).forEach(m => lines(m).forEach(x => add(card(x))));
    (o.quiz || []).forEach(q => q && q.q && q.a && add({ t: plain(q.q), d: plain(q.a), k: "문제" }));
    return out.slice(0, 80);
  }

  function setup(o){ if (o.toast) toast = o.toast; }
  function connect(d){
    db = d; if (!db) return;
    db.collection("vo.in").onSnapshot(snap => { const m = {}; snap.docs.forEach(x => { if (x.exists) m[x.id] = x.data(); }); IN = m; paint(); }, () => {});
    db.collection("pl.edit").onSnapshot(snap => { const m = {}; snap.docs.forEach(x => { const d = x.exists && x.data(); if (d && d.kind === "learn-in") m[x.id] = d; }); LE = m; paint(); }, () => {});
    db.doc("pl.data/learn").onSnapshot(s => { const v = s.exists ? s.data() : null; LP = v && Array.isArray(v.pages) ? v.pages.map(p => p.id) : []; paint(); }, () => {});
  }
  const sentOf = o => IN[idOf(o)] || null;
  /* 강의 실습 — 러닝 노트로 */
  function learnHtml(id){
    const o = SRC[id], ed = LE[id], inPage = LP.includes(lnTitle(o)), wrong = IN[id];
    const flow = o.items.length;
    if (ed && ed.status === "못 넣음") return `<span class="pill">못 넣었어요 — ${esc(ed.err || "")}</span> <button type="button" class="btn tv-go" data-tv-go="${esc(id)}">다시 넣기</button>`;
    if (inPage) return `<span class="pill tv-ok">✓ 러닝 노트에 있어요 · 「체화」 탭 대기</span>
      <a class="btn tv-open" href="${LEARN}" target="_blank" rel="noopener">러닝 노트에서 보기 →</a>`;
    if (ed && ed.status === "올림") return `<span class="pill tv-ok">러닝 노트로 보냈어요 — 맥이 볼트에 넣는 중</span>`;
    return `<button type="button" class="btn primary tv-go" data-tv-go="${esc(id)}">📒 러닝 노트에 넣기 · 흐름 ${Math.min(flow, 8)}줄</button>
      <span class="tv-msg">뜻과 예시를 확인한 뒤 이 ${esc(o.unit)}의 ★ 핵심이 러닝 노트 「체화」 탭에 외울 흐름으로 들어가요(대기 — 외울지는 내가 정함).${wrong ? " 단어장에 잘못 들어간 이 장 카드는 같이 빼요." : ""}</span>`;
  }
  function stateHtml(id){
    const o = SRC[id], doc = IN[id], n = o.items.length;
    if (SENDING.has(id)) return `<span class="tv-msg">보내는 중…</span>`;
    if (toLearn(o)) return learnHtml(id);
    if (!doc) return `<button type="button" class="btn primary tv-go" data-tv-go="${esc(id)}">🧠 뜻 확인 후 단어장에 넣기 · ${n}장</button>
      <span class="tv-msg">뜻과 예시를 확인한 뒤 이 ${esc(o.unit)}의 ${esc(o.what)}${(c => c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 === 0 ? "가" : "이")(String(o.what || "").slice(-1).charCodeAt(0))} 앞·뒤 카드가 되어 체화 단어장 「강의」 탭에 들어가요.</span>`;

    return `<span class="pill tv-ok">✓ 체화 단어장에 있어요 · ${(doc.items || []).length}장${doc.status === "넣음" ? " · 볼트에도 들어감" : ""}</span>
      <a class="btn tv-open" href="${VOCAB}&c=${encodeURIComponent("in-" + o.from + "-" + o.cid)}#lec" target="_blank" rel="noopener">단어장에서 익히기 →</a>
      <button type="button" class="btn tv-go" data-tv-go="${esc(id)}">받은 카드 설명·수정</button>
      ${JSON.stringify(doc.items) !== JSON.stringify(o.items) ? `<button type="button" class="btn tv-go" data-tv-go="${esc(id)}" data-original>교과서 원문으로 다시 편집</button>` : ""}`;
  }
  /* 교과서 장 아래 붙는 줄 — o = {from, cid, cname, chid, chtitle, unit, what, f, memo|md|quiz|terms} */
  function box(o){
    const items = cards(o); if (!items.length) return "";
    const id = idOf(o); SRC[id] = { ...o, items };
    return `<div class="tv-box" data-tv="${esc(id)}" aria-live="polite">${stateHtml(id)}</div>`;
  }
  function paint(){ document.querySelectorAll("[data-tv]").forEach(e => { if (SRC[e.dataset.tv]) e.innerHTML = stateHtml(e.dataset.tv); }); }
  async function go(id, edited, title, original){
    const o = SRC[id]; if (!o) return;
    if (!db) { toast("기록 저장소에 연결된 뒤 넣을 수 있어요. 새로고침해 주세요."); return; }
    if (SENDING.has(id)) return;
    if (!toLearn(o) && !edited) {
      const old = IN[id];
      const terms = !original && old?.items?.length ? old.items : o.items;
      return LN.vsheet({ t:old?.chtitle || o.chtitle, terms, limit:80, src:o.chtitle, cname:o.cname,
        saveCards: async (items, title) => {
          if (IN[id]?.at !== old?.at || IN[id]?.status !== old?.status) {
            toast("다른 곳에서 카드가 바뀌었어요. 다시 열어 확인해 주세요."); return false;
          }
          return go(id, items, title);
        }});
    }
    SENDING.add(id); paint();
    if (toLearn(o)) {
      const flow = o.items.filter(x => x.k !== "문제").map(x => x.k === "용어" ? x.t + " — " + x.d : x.d).slice(0, 8);
      const ask = o.items.filter(x => x.k === "문제").map(x => x.t).slice(0, 2);
      const ed = { kind: "learn-in", from: o.from, cid: String(o.cid), cname: o.cname, chid: String(o.chid), chtitle: o.chtitle, flow, ask, status: "올림", at: new Date().toISOString() };
      try {
        await db.doc("pl.edit/" + id).set(ed); LE = { ...LE, [id]: ed };
        if (IN[id]) { try { await db.doc("vo.in/" + id).delete(); const c = { ...IN }; delete c[id]; IN = c; } catch (e) {} }
        toast(`러닝 노트 「체화」 탭에 넣어요 — 흐름 ${flow.length}줄 (맥이 볼트에 넣으면 보여요)`);
      } catch (e) { toast("못 넣었어요 — 인터넷 연결을 보고 다시 눌러 주세요."); }
      SENDING.delete(id); paint(); return;
    }
    const body = { from: o.from, cid: String(o.cid), cname: o.cname, chid: String(o.chid), chtitle: title || o.chtitle, f: o.f || "", items: edited, status: "요청", at: new Date().toISOString() };
    try { await db.doc("vo.in/" + id).set(body); IN = { ...IN, [id]: body }; toast(`체화 단어장 「강의」 탭에 ${edited.length}장 넣었어요`); return true; }
    catch (e) { toast("못 넣었어요 — 인터넷 연결을 보고 다시 눌러 주세요."); }
    finally { SENDING.delete(id); paint(); }
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-tv-go]"); if (b) go(b.dataset.tvGo, null, null, b.hasAttribute("data-original")); });
  return { setup, connect, box, paint, cards, sentOf };
})();
