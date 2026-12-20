  /* ---------- 학습 탭 「빠른 복습」 카드에서 단어 기록 · 고치기 · 삭제 · 단계 올리기 (2026-12-20 동욱 「여기서도 기록하고 고치고 삭제하고 단계 올리게 단어장 기본 성능은 만들도록」) ----------
     체화 단어장 앱과 같은 저장 길만 쓴다 — 새 문서 · 새 맥 처리 없음.
     · 단계 올리기: progress/<id>(단어장 학습 기록). 홈은 progress 를 늘 받지 않으므로 누를 때 BRAINY.fetch 로 서버 값을 읽고 그 단어 하나만 쓴다(앱 규칙 19 · 26).
       서버 단계가 화면 단계와 다르면(다른 곳에서 바뀜 · 두 번 누름) 쓰지 않는다. ④ 상한 · 이력(history 10개) · 복습 간격(srs)과 채점 기록은 그대로.
       vocab/main(맥이 다시 만드는 사본)이 따라올 때까지 S.vOver 로 올린 단계를 화면에 먼저 보인다.
     · 기록 · 내가 올린 단어 고치기 · 삭제: vo.marks/add 의 items(단어장 「붙여 넣어 올리기」와 같은 줄 · 같은 id 규칙). 읽고 → 그 줄만 바꾸고 → 저장, 되돌리기 한 번.
     · 볼트 표 단어 고치기: pl.edit/vo-<id> 요청(단어장 「직접 고치기」와 같은 모양) → 맥이 볼트 표에 넣으면 vocab/main 으로 돌아온다.
     · 그 밖의 볼트 단어: 바로 바꾸지 않고 progress/<id>.fix · req(단어장 「고칠 단어」 · 「삭제 요청」과 같은 표시) — Brainy 가 볼트에서 처리한다. ---------- */
  S.vOver = {}; S.vMineLv = {}; S.vBusy = {}; S.vUpAt = 0; S.vEd = null; S.vDel = null; S.vMsg = null; S.vUndo = null; S.vWork = false;
  var VQ_JUNK = /^(?:검증|시험|테스트|확인|임시)용(?:\s|$)|^(?:test|dummy|sample|tmp)[\s_-]*\d/i;   /* 단어장 isJunk 와 같은 기준 */
  var VQ_TABLE = /^(edit|shoot|audio|color|sub|motion|ai)-[0-9]+$/;                                    /* 단어장 voTableWord — 볼트 표에서 온 강의 단어 */
  function vqRo(w) { var c = String(w || "").charCodeAt(String(w || "").length - 1) - 0xAC00, j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j && j !== 8 ? "으로" : "로"); }   /* 단어장 ro() 와 같은 조사 */
  function vqNow() { return new Date().toISOString(); }
  function vqHash(s) { var h = 2166136261; Array.from(String(s)).forEach(function (c) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }); return h >>> 0; }
  function vqReadAdd(v) { v = v || {}; return Object.assign({}, v, { items: Array.isArray(v.items) ? v.items.slice() : [], move: v.move || {}, cat: v.cat || {} }); }
  function vqAddItems() { var a = S.vAdd; return (a && Array.isArray(a.items) ? a.items : []).filter(function (x) { return x && x.id && x.term && !VQ_JUNK.test(String(x.term).trim()); }); }
  /* 홈 단어 목록 = vocab/main(볼트 단어 + 단계) + 내가 올린 단어(vo.marks/add), 올린 단계(S.vOver)가 더 높으면 그 값 */
  function vTerms(v) {
    var over = S.vOver, mlv = S.vMineLv, seen = {};
    var out = ((v && v.terms) || []).map(function (t) { if (t.id) seen[t.id] = 1; var o = t.id && over[t.id]; return o && o > (t.lv || 1) ? Object.assign({}, t, { lv: o }) : t; });
    vqAddItems().forEach(function (x) {
      if (seen[x.id]) return; seen[x.id] = 1;
      out.push({ id: x.id, t: x.term, d: x.def || "", c: x.cat || x.dom || "학습 단어장", dom: x.dom || "학습 단어장", ep: "", lv: Math.max(over[x.id] || 1, mlv[x.id] || 1), mine: true });
    });
    return out;
  }
  /* 내가 올린 단어의 단계는 vocab/main 에 없다 — 한 번만 progress 를 읽어 둔다(60개까지 · 실패한 것은 1로 보이고 다음 바뀜 때 다시) */
  function vqMineLoad() {
    if (S.vMineBusy || !S.db || !(window.BRAINY && window.BRAINY.fetch)) return;
    var need = vqAddItems().map(function (x) { return x.id; }).filter(function (id) { return S.vMineLv[id] === undefined; }).slice(0, 60);
    if (!need.length) return;
    S.vMineBusy = true;
    Promise.all(need.map(function (id) { return window.BRAINY.fetch("progress/" + id).then(function (d) { S.vMineLv[id] = Math.min(4, Math.max(1, (d && +d.level) || 1)); }, function () {}); }))
      .then(function () { S.vMineBusy = false; softRender(); });
  }
  function vqCanWrite() { return !!(S.db && !S.readOnly && window.BRAINY && window.BRAINY.fetch); }
  function vqKind(t) { return t.mine ? "mine" : VQ_TABLE.test(t.id || "") && t.ep ? "table" : "vault"; }
  function vqFind(id) { return S.vocab ? vTerms(S.vocab).filter(function (t) { return t.id === id; })[0] : null; }
  function vqSay(t, err, undo) { S.vMsg = { t: t, err: !!err, undo: !!undo }; if (!undo) S.vUndo = null; }
  function vqFocus(sel) { var el = sel && document.querySelector(sel); if (el) try { el.focus({ preventScroll: true }); } catch (e) {} }
  /* 지금 카드가 빠지거나 남아도 「다음 단어」로 — 바뀌기 전 순서에서 지금 다음 것 중 아직 남은 첫 단어 */
  function vqGoNext(ids, i) {
    var now = vocabState(S.vocab).pool.map(function (x) { return x.id; });
    var nx = ids.slice(i + 1).concat(ids.slice(0, i)).filter(function (x) { return now.indexOf(x) >= 0; })[0];
    S.vIdx = nx ? now.indexOf(nx) : 0; S.vFlip = false;
  }
  function vqStopSay() { if (S.speaking === "v" && canSpeak) { window.speechSynthesis.cancel(); S.speaking = null; } }

  /* ▲ 한 단계 올리기 — 시험 없이 */
  function vqUp(id, seen) {
    if (!S.vocab || S.vBusy[id] || Date.now() - S.vUpAt < 600) return;
    var st = vocabState(S.vocab), t = st.ft, L = t ? t.lv || 1 : 0;
    if (!t || t.id !== id || String(L) !== String(seen) || L >= 4) return;   /* 다시 그리기 전 두 번 누름 · 이미 올라감 */
    if (!vqCanWrite()) { vqSay("지금은 저장할 수 없어요 — 연결을 확인하고 다시 눌러 주세요", true); render(); return; }
    var target = L + 1, ids = st.pool.map(function (x) { return x.id; }), had = S.vOver[id];
    S.vUpAt = Date.now(); S.vBusy[id] = true; S.vOver[id] = target;
    vqGoNext(ids, ids.indexOf(id)); vqStopSay();
    vqSay("「" + t.t + "」 " + target + " " + vqRo(VLV[target]) + " 올리는 중…"); render(); vqFocus('#home-vquick [data-act="vflip"]');
    window.BRAINY.fetch("progress/" + id).then(function (cur) {
      cur = cur || {}; var sv = Math.min(4, Math.max(1, +cur.level || 1));
      if (sv !== L) { if (sv > L) S.vOver[id] = sv; else if (had) S.vOver[id] = had; else delete S.vOver[id]; return "moved:" + sv; }
      var at = vqNow();
      var next = Object.assign({}, cur, { level: target, fuzzy: false, term: cur.term || t.t, cat: cur.cat || t.c, updatedAt: at,
        history: (Array.isArray(cur.history) ? cur.history : []).concat([{ at: at, level: target, how: "바로 올림 (시험 없이) · Brainy 홈" }]).slice(-10) });
      return S.db.doc("progress/" + id).set(next).then(function () { if (t.mine) S.vMineLv[id] = target; return "ok"; });
    }).then(function (r) {
      if (r === "ok") vqSay("「" + t.t + "」 " + target + " " + vqRo(VLV[target]) + " 올렸어요 — 체화 단어장에도 같은 단계예요");
      else { var n = +r.split(":")[1]; vqSay("「" + t.t + "」은 다른 곳에서 이미 " + n + " " + VLV[n] + " 단계예요 — 이번엔 올리지 않았어요", true); }
    }, function (e) {
      if (had) S.vOver[id] = had; else delete S.vOver[id];
      vqSay("「" + t.t + "」 단계를 못 올렸어요 (" + ((e && e.code) || "연결 확인") + ") — 단계는 그대로예요. 잠시 뒤 다시 눌러 주세요", true);
    }).then(function () { S.vBusy[id] = false; render(); });
  }

  /* ＋ 기록 · ✏ 고치기 · 🗑 삭제 — 한 번에 하나(S.vWork) */
  function vqOpen(mode, id) {
    var t = id ? vqFind(id) : null;
    if (mode !== "add" && !t) return;
    var kind = t ? vqKind(t) : "mine";
    S.vEd = { mode: mode === "add" ? "add" : kind === "vault" ? "fix" : "edit", id: t ? t.id : "", kind: kind, term: t && mode !== "add" ? t.t : "", def: t && mode !== "add" && t.d !== "설명을 아직 안 적었어요" ? t.d : "", note: "", was: t ? { t: t.t, d: t.d } : null };
    S.vDel = null; S.vMsg = null; render();
    vqFocus(S.vEd.mode === "fix" ? "#vq-note" : "#vq-term");
  }
  function vqDup(term, dom, exceptId) {
    var k = String(term).trim().toLowerCase();
    return vTerms(S.vocab).some(function (t) { return t.id !== exceptId && (t.dom || "학습 단어장") === dom && String(t.t).trim().toLowerCase() === k; });
  }
  function vqAddWrite(fn) {   /* vo.marks/add 를 서버에서 읽고 → fn 으로 그 줄만 바꾸고 → 저장 */
    return window.BRAINY.fetch("vo.marks/add").then(function (cur) {
      var a = vqReadAdd(cur), r = fn(a);
      if (r && r.err) throw { code: r.err };
      a.at = vqNow();
      return S.db.doc("vo.marks/add").set(a).then(function () { return r; });
    });
  }
  function vqProgWrite(id, t, fn) {   /* progress/<id> 를 서버에서 읽고 → 표시 칸만 바꿔 저장(단계 · 이력 · 복습 간격은 그대로) */
    return window.BRAINY.fetch("progress/" + id).then(function (cur) {
      cur = cur || {}; var prev = { fix: cur.fix, fixAt: cur.fixAt, req: cur.req, reqAt: cur.reqAt };
      var next = Object.assign({}, cur, fn(cur), { level: Math.min(4, Math.max(1, +cur.level || 1)), term: cur.term || t.t, cat: cur.cat || t.c, updatedAt: vqNow() });
      return S.db.doc("progress/" + id).set(next).then(function () { return prev; });
    });
  }
  function vqFail(e, what) {
    var c = e && e.code;
    return c === "dup" ? "이미 있는 단어예요 — 이름을 확인해 주세요" : c === "gone" ? "다른 곳에서 이미 지운 단어예요" : c === "wait" ? "이미 보낸 수정이 볼트 반영을 기다리는 중이에요 — 반영된 뒤 다시 고쳐 주세요"
      : what + " 못 했어요 (" + (c || "연결 확인") + ") — 바뀐 것은 없어요. 잠시 뒤 다시 해 주세요";
  }
  function vqSave() {
    var E = S.vEd; if (!E || S.vWork) return;
    var term = String(E.term || "").replace(/\s+/g, " ").trim(), def = String(E.def || "").replace(/\s+/g, " ").trim(), note = String(E.note || "").trim().slice(0, 300);
    if (!vqCanWrite()) { E.err = "지금은 저장할 수 없어요 — 연결을 확인해 주세요"; render(); return; }
    var st = vocabState(S.vocab), t = E.id ? vqFind(E.id) : null;
    if (E.mode !== "add" && !t) { S.vEd = null; vqSay("그 단어가 목록에서 사라졌어요 — 다른 곳에서 바뀐 것 같아요", true); render(); return; }
    if (E.mode !== "fix") {
      if (!term) { E.err = "단어를 적어 주세요"; render(); vqFocus("#vq-term"); return; }
      if (term.length > 80 || def.length > 300 || /[|<>]/.test(term + def)) { E.err = "단어는 80자, 뜻은 300자까지 · | < > 는 못 써요"; render(); return; }
      if (VQ_JUNK.test(term)) { E.err = "시험·검증용 이름(예: ‘검증용 …’)은 단어장에 넣지 않아요"; render(); return; }
      if (vqDup(term, E.mode === "add" ? st.dom : t.dom || "학습 단어장", E.id)) { E.err = "이미 있는 단어예요 — 이름을 확인해 주세요"; render(); return; }
      if (E.mode === "edit" && t && term === t.t && def === (t.d || "")) { S.vEd = null; vqSay("바뀐 것이 없어 그대로 두었어요"); render(); return; }
    }
    E.err = ""; S.vWork = true; render();
    var job;
    if (E.mode === "add") {
      var dom = st.dom, cat = st.cat !== "all" ? st.cat : dom;
      var item = { id: "u-" + vqHash(dom + "|" + term.toLowerCase()).toString(36), term: term, def: def || "설명을 아직 안 적었어요", cat: cat, dom: dom, at: TODAY, mine: true };
      job = vqAddWrite(function (a) {
        if (a.items.some(function (x) { return x && (x.id === item.id || ((x.dom || "학습 단어장") === dom && String(x.term).trim().toLowerCase() === term.toLowerCase())); })) return { err: "dup" };
        a.items.push(item);
      }).then(function () {
        S.vMineLv[item.id] = 1; S.vEd = null; S.vFlip = false;
        var pool = vocabState(S.vocab).pool.map(function (x) { return x.id; }); if (pool.indexOf(item.id) >= 0) S.vIdx = pool.indexOf(item.id);
        S.vUndo = { kind: "add", id: item.id, term: term }; vqSay("「" + term + "」 기록했어요 — " + dom + (cat !== dom ? " › " + cat : "") + " · 체화 단어장에도 바로 보여요", false, true);
      });
    } else if (E.mode === "edit" && E.kind === "mine") {
      job = vqAddWrite(function (a) {
        var x = a.items.filter(function (z) { return z && z.id === E.id; })[0]; if (!x) return { err: "gone" };
        var old = { term: x.term, def: x.def }; x.term = term; x.def = def || "설명을 아직 안 적었어요"; return old;
      }).then(function (old) { S.vEd = null; S.vUndo = { kind: "edit", id: E.id, old: old }; vqSay("「" + term + "」 고쳤어요 — 체화 단어장에도 바로 보여요", false, true); });
    } else if (E.mode === "edit") {   /* 볼트 표 단어 — 단어장 「직접 고치기」와 같은 요청 */
      var key = "pl.edit/vo-" + t.id;
      job = window.BRAINY.fetch(key).then(function (prior) {
        if (prior && prior.status === "올림") throw { code: "wait" };
        return S.db.doc(key).set({ kind: "vocab-table", status: "올림", cat: t.c, term: t.t, def: t.d, ep: t.ep, rows: [{ term: term, def: def || t.d }], at: vqNow(), from: "home" });
      }).then(function () { S.vEd = null; vqSay("「" + t.t + "」 고친 내용을 보냈어요 — 맥이 볼트 표에 넣으면 여기와 단어장이 바뀌어요"); });
    } else {   /* 그 밖의 볼트 단어 — 고칠 점 표시 */
      job = vqProgWrite(t.id, t, function (cur) { return { fix: true, fixAt: cur.fixAt || vqNow(), req: note || cur.req || null, reqAt: note ? vqNow() : cur.reqAt || null }; })
        .then(function (prev) { S.vEd = null; S.vUndo = { kind: "mark", id: t.id, prev: prev }; vqSay("「" + t.t + "」 고칠 점을 남겼어요 — 체화 단어장 「고칠 단어」에서 Brainy 가 볼트를 고쳐요", false, true); });
    }
    job.catch(function (e) { if (S.vEd) S.vEd.err = vqFail(e, "저장을"); else vqSay(vqFail(e, "저장을"), true); })
      .then(function () { S.vWork = false; render(); if (S.vEd) vqFocus("#vq-term, #vq-note"); else vqFocus('#home-vquick .vq-msg [data-act="vqundo"], #home-vquick [data-act="vflip"]'); });
  }
  function vqDelete(id) {
    var t = vqFind(id); S.vDel = null;
    if (!t || S.vWork) { render(); return; }
    if (!vqCanWrite()) { vqSay("지금은 지울 수 없어요 — 연결을 확인해 주세요", true); render(); return; }
    var ids = vocabState(S.vocab).pool.map(function (x) { return x.id; }), i = ids.indexOf(id);
    S.vWork = true; render();
    var job = t.mine
      ? vqAddWrite(function (a) {
          var k = -1; a.items.forEach(function (z, n) { if (z && z.id === id) k = n; }); if (k < 0) return { err: "gone" };
          var gone = a.items.splice(k, 1)[0]; return { item: gone, at: k };
        }).then(function (r) { vqGoNext(ids, i); S.vUndo = { kind: "del", item: r.item, at: r.at }; vqSay("「" + t.t + "」 지웠어요 (내가 올린 단어 · 지난 학습 기록은 남아요)", false, true); })
      : vqProgWrite(id, t, function (cur) { return { fix: true, fixAt: cur.fixAt || vqNow(), req: "삭제 요청 — 단어장에서 이 단어를 지워 주세요" + (cur.req && !/^삭제 요청/.test(cur.req) ? " · " + cur.req : ""), reqAt: vqNow() }; })
        .then(function (prev) { S.vUndo = { kind: "mark", id: id, prev: prev }; vqSay("「" + t.t + "」 삭제 요청을 남겼어요 — 볼트 단어라 Brainy 가 확인받고 지워요(체화 단어장 「고칠 단어」)", false, true); });
    job.catch(function (e) { vqSay(vqFail(e, "지우지"), true); })
      .then(function () { S.vWork = false; render(); vqFocus('#home-vquick .vq-msg [data-act="vqundo"], #home-vquick [data-act="vflip"]'); });
  }
  function vqUndoRun() {
    var u = S.vUndo; S.vUndo = null; if (!u || S.vWork) { render(); return; }
    if (!vqCanWrite()) { vqSay("지금은 되돌릴 수 없어요 — 연결을 확인해 주세요", true); render(); return; }
    S.vWork = true; render();
    var job = u.kind === "add" ? vqAddWrite(function (a) { a.items = a.items.filter(function (z) { return !(z && z.id === u.id); }); })
      : u.kind === "edit" ? vqAddWrite(function (a) { var x = a.items.filter(function (z) { return z && z.id === u.id; })[0]; if (!x) return { err: "gone" }; x.term = u.old.term; x.def = u.old.def; })
      : u.kind === "del" ? vqAddWrite(function (a) { if (!a.items.some(function (z) { return z && z.id === u.item.id; })) a.items.splice(Math.min(u.at, a.items.length), 0, u.item); })
      : vqProgWrite(u.id, vqFind(u.id) || { t: "", c: "" }, function () { return u.prev; });
    job.then(function () { vqSay("되돌렸어요"); }, function (e) { vqSay(vqFail(e, "되돌리지"), true); })
      .then(function () { S.vWork = false; render(); vqFocus('#home-vquick [data-act="vflip"]'); });
  }

  /* 카드 밑 도구 줄 · 묻기 · 입력 칸 · 알림 — vocabQuickHtml 이 붙인다 */
  function vqToolsHtml(st) {
    var ft = st.ft, E = S.vEd, busy = S.vWork, dis = busy ? " disabled" : "", L = ft ? ft.lv || 1 : 0, h = "";
    h += '<div class="row vq-tools">' +
      (ft ? (L < 4 ? '<button type="button" class="btn vq-up" data-act="vqup" data-id="' + esc(ft.id) + '" data-seen="' + L + '" aria-label="「' + esc(ft.t) + '」 시험 없이 ' + (L + 1) + " " + VLV[L + 1] + ' 단계로 올리기"' + (S.vBusy[ft.id] ? " disabled" : "") + ">▲ " + (L + 1) + " " + VLV[L + 1] + " 올리기</button>"
        : '<span class="small muted vq-top">④ 실행 — 마지막 단계예요</span>') : "") +
      (ft ? '<button type="button" class="btn quiet" data-act="vqedit" data-id="' + esc(ft.id) + '"' + dis + ">✏ 고치기</button>" +
        '<button type="button" class="btn quiet" data-act="vqdel" data-id="' + esc(ft.id) + '"' + dis + ">🗑 삭제</button>" : "") +
      '<button type="button" class="btn quiet" data-act="vqadd"' + dis + ">＋ 단어 기록</button></div>";
    if (ft && S.vDel === ft.id) {
      var vault = !ft.mine;
      h += '<div class="vq-box vq-confirm" role="group" aria-label="삭제 확인"><p class="small">「' + esc(ft.t) + "」" + (vault ? " 삭제를 요청할까요? 볼트 단어라 여기서 바로 지우지 않고 「삭제 요청」으로 남겨요 — Brainy 가 원본 위치를 보여 주고 확인받은 뒤 지워요." : "을 지울까요? 내가 올린 단어라 바로 지워져요(되돌리기 한 번 가능).") + '</p><div class="row end"><button type="button" class="btn quiet" data-act="vqdelno">취소</button><button type="button" class="btn danger" data-act="vqdelok" data-id="' + esc(ft.id) + '"' + dis + ">" + (vault ? "삭제 요청" : "지우기") + "</button></div></div>";
    }
    if (E) {
      var where = E.mode === "add" ? st.dom + (st.cat !== "all" ? " › " + st.cat : "") : "";
      var title = E.mode === "add" ? "＋ 새 단어 기록 — " + where : E.mode === "fix" ? "✏ 고칠 점 남기기 — 「" + E.was.t + "」" : "✏ 단어 고치기 — 「" + E.was.t + "」";
      h += '<div class="vq-box vq-form" role="group" aria-label="' + esc(title) + '"><p class="small"><b>' + esc(title) + "</b></p>";
      if (E.mode === "fix") {
        h += '<p class="small muted">볼트 위키에서 온 단어라 여기서 바로 바꾸지 않아요. 어떻게 고칠지 적어 두면 체화 단어장 「고칠 단어」에 모이고 Brainy 가 볼트를 고쳐요.</p>' +
          '<p class="small">지금 뜻 · ' + esc(E.was.d || "") + "</p>" +
          '<label class="small" for="vq-note">고칠 점</label><textarea id="vq-note" class="vq-in" rows="2" maxlength="300" data-vq="note" placeholder="예: 뜻을 더 쉬운 말로 · 예시를 바꿔 주세요">' + esc(E.note) + "</textarea>";
      } else {
        if (E.kind === "table" && E.mode === "edit") h += '<p class="small muted">강의 단어라 맥이 볼트 표에 넣은 뒤 바뀌어요(몇 초 ~ 몇 분).</p>';
        h += '<label class="small" for="vq-term">단어</label><input id="vq-term" class="vq-in" type="text" maxlength="80" autocomplete="off" data-vq="term" value="' + esc(E.term) + '" placeholder="예: 크로스페이드">' +
          '<label class="small" for="vq-def">뜻 <span class="muted">(나중에 적어도 돼요)</span></label><textarea id="vq-def" class="vq-in" rows="2" maxlength="300" data-vq="def" placeholder="한두 줄로 — 내 말로 적으면 오래가요">' + esc(E.def) + "</textarea>";
      }
      if (E.err) h += '<p class="dq-msg err" role="alert">' + esc(E.err) + "</p>";
      h += '<div class="row end"><button type="button" class="btn quiet" data-act="vqcancel">취소</button><button type="button" class="btn primary" data-act="vqsave"' + dis + ">" + (busy ? "저장하는 중…" : E.mode === "fix" ? "고칠 점 남기기" : "저장") + "</button></div></div>";
    }
    var M = S.vMsg;
    if (M) h += '<p class="dq-msg vq-msg' + (M.err ? " err" : "") + '" role="status">' + esc(M.t) + (M.undo && S.vUndo ? ' <button type="button" class="btn quiet" data-act="vqundo"' + dis + ">되돌리기</button>" : "") + "</p>";
    return h;
  }
  function vqAct(act, t) {
    if (!/^vq/.test(act || "")) return false;
    var id = t.getAttribute("data-id");
    if (act === "vqup") { vqUp(id, t.getAttribute("data-seen")); return true; }
    if (act === "vqadd") { vqOpen("add"); return true; }
    if (act === "vqedit") { vqOpen("edit", id); return true; }
    if (act === "vqcancel") { S.vEd = null; render(); vqFocus('#home-vquick [data-act="vqadd"]'); return true; }
    if (act === "vqsave") { vqSave(); return true; }
    if (act === "vqdel") { S.vDel = id; S.vEd = null; S.vMsg = null; render(); vqFocus('#home-vquick [data-act="vqdelno"]'); return true; }
    if (act === "vqdelno") { S.vDel = null; render(); vqFocus('#home-vquick [data-act="vqdel"]'); return true; }
    if (act === "vqdelok") { vqDelete(id); return true; }
    if (act === "vqundo") { vqUndoRun(); return true; }
    return false;
  }
  /* 입력 칸 — 다시 그려도 남게 상태에 · 단어 칸 Enter = 저장 · Escape = 취소 · 뜻 칸은 ⌘/Ctrl+Enter */
  document.addEventListener("input", function (ev) { var el = ev.target, k = el && el.getAttribute && el.getAttribute("data-vq"); if (k && S.vEd) S.vEd[k] = el.value; });
  document.addEventListener("keydown", function (ev) {
    var el = ev.target, k = el && el.getAttribute && el.getAttribute("data-vq"); if (!k || !S.vEd || ev.isComposing) return;
    S.vEd[k] = el.value;
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); vqAct("vqcancel", el); }
    else if (ev.key === "Enter" && (k === "term" || ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); vqSave(); }
  });
