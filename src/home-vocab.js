  /* ---------- 학습 탭 「빠른 복습」 카드에서 단어 기록 · 고치기 · 삭제 · 단계 올리기 (2026-12-20 동욱 「여기서도 기록하고 고치고 삭제하고 단계 올리게 단어장 기본 성능은 만들도록」) ----------
     체화 단어장 앱과 같은 저장 길만 쓴다 — 새 문서 · 새 맥 처리 없음. 홈은 progress(단계) · vo.marks(내가 올린 단어 · 옮김)를 늘 받는다(build.py home colls).
     저장은 모두 「서버 먼저 · 버전 맞춰」(BRAINY.read → 그 칸만 바꿈 → BRAINY.put) — 서버에 들어간 뒤에만 화면이 바뀌고, 그 사이 다른 기기가 바꿨으면 덮지 않는다(앱 규칙 19 · 26).
     · 단계 올리기: progress/<id>. 서버 단계가 화면 단계와 다르면 쓰지 않는다. ④ 상한 · 이력(history 10개) · 복습 간격(srs)과 채점 기록은 서버 값 그대로.
     · 기록 · 내가 올린 단어 고치기 · 삭제: vo.marks/add 의 items(단어장 「붙여 넣어 올리기」와 같은 줄 · 같은 id 규칙). 남의 줄 · 옮김(move · cat)은 그대로, 되돌리기 한 번.
     · 강의 표 단어 고치기: pl.edit/vo-<id> 요청(단어장 「직접 고치기」와 같은 모양) → 맥이 볼트 표에 넣으면 vocab/main 으로 돌아온다.
     · 그 밖의 볼트 단어 고치기 · 볼트 단어(강의 · 위키) 삭제: 여기서 표시만 남기지 않는다 — 체화 단어장 그 단어 자리의 「이 자리에서 고치기」 대화(vocab-fix.js)로 바로 넘겨,
       Brainy 가 원본 위치 · 바뀔 내용을 보여 주고 동욱이 확인한 뒤에만 볼트를 바꾼다(단어장 rqedit · rqremove 와 같은 절차 · 보내기 전엔 아무것도 안 함). ---------- */
  S.vLv = {}; S.vEdits = {}; S.vUpAt = 0; S.vEd = null; S.vDel = null; S.vMsg = null; S.vUndo = null; S.vWork = false;
  var VQ_JUNK = /^(?:검증|시험|테스트|확인|임시)용(?:\s|$)|^(?:test|dummy|sample|tmp)[\s_-]*\d/i;   /* 단어장 isJunk 와 같은 기준 */
  var VQ_TABLE = /^(edit|shoot|audio|color|sub|motion|ai)-[0-9]+$/;                                    /* 단어장 voTableWord — 볼트 표에서 온 강의 단어 */
  function vqRo(w) { var c = String(w || "").charCodeAt(String(w || "").length - 1) - 0xAC00, j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j && j !== 8 ? "으로" : "로"); }   /* 단어장 ro() 와 같은 조사 */
  function vqNow() { return new Date().toISOString(); }
  function vqHash(s) { var h = 2166136261; Array.from(String(s)).forEach(function (c) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }); return h >>> 0; }
  function vqClamp(L) { return Math.min(4, Math.max(1, +L || 1)); }
  function vqReadAdd(v) { v = v || {}; return Object.assign({}, v, { items: Array.isArray(v.items) ? v.items.slice() : [], move: v.move || {}, cat: v.cat || {} }); }
  function vqAddItems() { var a = S.vAdd; return (a && Array.isArray(a.items) ? a.items : []).filter(function (x) { return x && x.id && x.term && !VQ_JUNK.test(String(x.term).trim()); }); }
  /* 단어장 domFor · withCat 과 같게 — 다른 단어장으로 옮긴 단어(move)는 그 단어장에, 넣을 분야(cat)가 있으면 그 분야에. 외국어 단어는 안 옮긴다 */
  function vqPlace(t) {
    var a = S.vAdd || {}, mv = a.move && a.move[t.id], ct = a.cat && a.cat[t.id];
    if (typeof mv !== "string" || !mv || t.dom === "외국어 단어장") return t;
    return Object.assign({}, t, { dom: mv, c: typeof ct === "string" && ct ? ct : t.c });
  }
  /* 홈 단어 목록 = vocab/main(볼트 단어) + 내가 올린 단어(vo.marks/add) · 단계는 progress(단어장과 같은 값) · 그 단어 기록이 없으면 vocab/main 사본 */
  function vTerms(v) {
    var seen = {}, lvs = S.vLv;
    var out = ((v && v.terms) || []).map(function (t) { if (t.id) seen[t.id] = 1; return Object.assign({}, vqPlace(t), { lv: lvs[t.id] || t.lv || 1 }); });
    vqAddItems().forEach(function (x) {
      if (seen[x.id]) return; seen[x.id] = 1;
      out.push(vqPlace({ id: x.id, t: x.term, d: x.def || "", c: x.cat || x.dom || "학습 단어장", dom: x.dom || "학습 단어장", ep: "", lv: lvs[x.id] || 1, mine: true }));
    });
    return out;
  }
  function vqCanWrite() { return !!(S.db && !S.readOnly && window.BRAINY && window.BRAINY.read && window.BRAINY.put); }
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
  /* 서버 먼저 · 버전 맞춰 쓰기 — fn(서버 값) 이 {next, out} 를 돌려주면(못 쓰면 {code} 를 던짐) 서버가 그대로일 때만 저장한다.
     그 사이 다른 곳이 바꿨으면(conflict) tries 번까지 새 값으로 다시 한다 — 줄 더하기처럼 다시 해도 같은 뜻인 저장만 tries > 0 */
  function vqCas(path, fn, tries) {
    return window.BRAINY.read(path).then(function (cur) {
      var r = fn(cur.data);
      return window.BRAINY.put(path, r.next, cur.at).then(function () { return r.out; }, function (e) {
        if (e && e.code === "conflict" && tries > 0) return vqCas(path, fn, tries - 1);
        throw e;
      });
    });
  }
  function vqAddWrite(fn) {   /* vo.marks/add — 그 줄만 바꾸고 남의 줄 · 옮김은 그대로 */
    return vqCas("vo.marks/add", function (cur) {
      var a = vqReadAdd(cur), r = fn(a);
      if (r && r.err) throw { code: r.err };
      a.at = vqNow(); return { next: a, out: r };
    }, 2);
  }
  /* 그 줄이 시작할 때 본 이름 · 뜻 그대로인지 — 다시 해 보기(conflict 재시도)에서 남이 바꾼 같은 줄을 덮거나 지우지 않게 */
  function vqSame(x, term, def) { return String(x.term || "") === String(term || "") && String(x.def || "") === String(def || ""); }
  function vqFail(e, what) {
    var c = e && e.code;
    return c === "dup" ? "이미 있는 단어예요 — 이름을 확인해 주세요" : c === "gone" ? "다른 곳에서 이미 지운 단어예요" : c === "changed" ? "다른 곳에서 이 단어를 먼저 바꿨어요 — 바뀐 이름 · 뜻을 보고 다시 해 주세요(이번엔 아무것도 안 바꿨어요)" : c === "wait" ? "이미 보낸 수정이 볼트 반영을 기다리는 중이에요 — 반영된 뒤 다시 고쳐 주세요"
      : c === "conflict" ? "다른 곳에서 방금 바뀌어 저장하지 않았어요 — 바뀐 내용을 확인하고 다시 해 주세요"
      : what + " 못 했어요 (" + (c || "연결 확인") + ") — 바뀐 것은 없어요. 잠시 뒤 다시 해 주세요";
  }

  /* 강의 단어 고치기(pl.edit/vo-<id>)의 맥 반영 상태 — 단어장 vocab-edit.js 와 같은 말 */
  function vqEditSay(r) { return r.status === "올림" ? "맥 반영 대기 중" : r.status === "끝" ? "볼트 표에 넣었어요" : r.status === "못 넣음" ? "볼트 표에 못 넣었어요 — " + (r.err || "다시 보내 주세요") : String(r.status || ""); }
  function vqEditFeed() {   /* 가장 최근 요청 하나 — 이름을 바꾸면 옛 카드가 사라지므로 카드와 상관없이 보인다(대기 · 못 넣음 · 하루 안의 끝) */
    var e = S.vEdits || {}, k = Object.keys(e).sort(function (a, b) { return String(e[b].at || "").localeCompare(String(e[a].at || "")); })[0], r = k && e[k];
    if (!r || (r.status === "끝" && Date.now() - Date.parse(r.at || 0) > 864e5)) return "";
    var to = r.rows && r.rows[0] && r.rows[0].term;
    return '<p class="small vq-feed' + (r.status === "못 넣음" ? " err" : "") + '" role="status">강의 단어 고치기 · 「' + esc(r.term || "") + "」" + (to && to !== r.term ? " → 「" + esc(to) + "」" : "") + " · " + esc(vqEditSay(r)) + "</p>";
  }

  /* ▲ 한 단계 올리기 — 시험 없이. 서버에 들어간 뒤에만 「올렸어요」 · 다음 카드로(실패 · 다른 곳에서 바뀜이면 그 자리 그대로) */
  function vqUp(id, seen) {
    if (!S.vocab || S.vWork || Date.now() - S.vUpAt < 600) return;
    var st = vocabState(S.vocab), t = st.ft, L = t ? t.lv || 1 : 0;
    if (!t || t.id !== id || String(L) !== String(seen) || L >= 4) return;   /* 다시 그리기 전 두 번 누름 · 이미 올라감 */
    if (!vqCanWrite()) { vqSay("지금은 저장할 수 없어요 — 연결을 확인하고 다시 눌러 주세요", true); render(); return; }
    var target = L + 1, ids = st.pool.map(function (x) { return x.id; }), at0 = [S.vIdx, S.vDom, S.vCat].join("|");
    S.vUpAt = Date.now(); S.vWork = true; vqStopSay();
    vqSay("「" + t.t + "」 " + target + " " + vqRo(VLV[target]) + " 올리는 중…"); render();
    vqCas("progress/" + id, function (cur) {
      cur = cur || {}; var sv = vqClamp(cur.level);
      if (sv !== L) throw { code: "moved", lv: sv };
      var now = vqNow();
      return { next: Object.assign({}, cur, { level: target, fuzzy: false, term: cur.term || t.t, cat: cur.cat || t.c, updatedAt: now,
        history: (Array.isArray(cur.history) ? cur.history : []).concat([{ at: now, level: target, how: "바로 올림 (시험 없이) · Brainy 홈" }]).slice(-10) }) };
    }, 0).then(function () {
      if ([S.vIdx, S.vDom, S.vCat].join("|") === at0) vqGoNext(ids, ids.indexOf(id));   /* 기다리는 사이 다른 카드로 옮겼으면 그 자리 그대로 */
      vqSay("「" + t.t + "」 " + target + " " + vqRo(VLV[target]) + " 올렸어요 — 체화 단어장에도 같은 단계예요");
    }, function (e) {
      if (e && e.code === "moved") vqSay("「" + t.t + "」은 다른 곳에서 이미 " + e.lv + " " + VLV[e.lv] + " 단계예요 — 이번엔 올리지 않았어요", true);
      else if (e && e.code === "conflict") vqSay("「" + t.t + "」 단계가 다른 곳에서 방금 바뀌어 올리지 않았어요 — 지금 단계를 보고 다시 눌러 주세요", true);
      else vqSay("「" + t.t + "」 단계를 못 올렸어요 (" + ((e && e.code) || "연결 확인") + ") — 단계는 그대로예요. 잠시 뒤 다시 눌러 주세요", true);
    }).then(function () { S.vWork = false; render(); vqFocus('#home-vquick [data-act="vflip"]'); });
  }

  /* ＋ 기록 · ✏ 고치기 · 🗑 삭제 — 한 번에 하나(S.vWork) */
  function vqOpen(mode, id) {
    var t = id ? vqFind(id) : null;
    if (mode !== "add" && !t) return;
    var kind = t ? vqKind(t) : "mine";
    S.vEd = { mode: mode === "add" ? "add" : kind === "vault" ? "go" : "edit", id: t ? t.id : "", kind: kind, term: t && mode !== "add" ? t.t : "", def: t && mode !== "add" && t.d !== "설명을 아직 안 적었어요" ? t.d : "", note: "", was: t ? { t: t.t, d: t.d } : null };
    S.vDel = null; S.vMsg = null; render();
    vqFocus(S.vEd.mode === "go" ? "#vq-note" : "#vq-term");
  }
  /* 볼트 단어 고치기 · 삭제 → 체화 단어장 그 단어 자리의 대화 칸(보내기 전엔 아무것도 안 바뀜). 적어 둔 글은 대화 칸에 미리 채운다.
     적은 글은 주소에 싣지 않는다(공개 호스팅 요청 기록에 남음) — 같은 탭 sessionStorage 「vo-fix-note」 한 번만 쓰고 단어장이 읽자마자 지운다(vocab.html fixNote).
     주소에는 「글 있음(n=1)」만 — 단어장이 글을 못 받으면 그렇다고 알린다. 여기서 못 넣으면 넘어가지 않고 이유를 보인다 */
  var VQ_NOTE = "vo-fix-note";
  function vqGo(id, how) {
    var t = vqFind(id); if (!t) return;
    var note = how === "edit" && S.vEd ? String(S.vEd.note || "").trim().slice(0, 300) : "";
    try { if (note) sessionStorage.setItem(VQ_NOTE, JSON.stringify({ id: id, note: note, at: Date.now() })); else sessionStorage.removeItem(VQ_NOTE); }
    catch (e) {
      if (note) { if (S.vEd) S.vEd.err = "적은 글을 단어장으로 넘기지 못했어요(이 브라우저가 임시 저장을 막음) — 글을 복사해 두고 칸을 비운 뒤 다시 누르면 글 없이 넘어가요. 넘어가서 대화 칸에 붙여 넣어 주세요"; render(); vqFocus("#vq-note"); return; }
    }
    if (openTab("../vocab/?dom=" + encodeURIComponent(t.dom || "학습 단어장") + "&fix=" + encodeURIComponent(id) + "&do=" + (how === "del" ? "del" : "edit") + (note ? "&n=1" : "") + "#list")) { try { sessionStorage.removeItem(VQ_NOTE); } catch (e) {} }   /* 새 탭이 글을 받아 갔다 — 이 탭 것은 지운다 */
  }
  function vqDup(term, dom, exceptId) {
    var k = String(term).trim().toLowerCase();
    return vTerms(S.vocab).some(function (t) { return t.id !== exceptId && (t.dom || "학습 단어장") === dom && String(t.t).trim().toLowerCase() === k; });
  }
  function vqSave() {
    var E = S.vEd; if (!E || S.vWork || E.mode === "go") return;
    var term = String(E.term || "").replace(/\s+/g, " ").trim(), def = String(E.def || "").replace(/\s+/g, " ").trim();
    if (!vqCanWrite()) { E.err = "지금은 저장할 수 없어요 — 연결을 확인해 주세요"; render(); return; }
    var st = vocabState(S.vocab), t = E.id ? vqFind(E.id) : null;
    if (E.mode !== "add" && !t) { S.vEd = null; vqSay("그 단어가 목록에서 사라졌어요 — 다른 곳에서 바뀐 것 같아요", true); render(); return; }
    if (!term) { E.err = "단어를 적어 주세요"; render(); vqFocus("#vq-term"); return; }
    if (term.length > 80 || def.length > 300 || /[|<>]/.test(term + def)) { E.err = "단어는 80자, 뜻은 300자까지 · | < > 는 못 써요"; render(); return; }
    if (VQ_JUNK.test(term)) { E.err = "시험·검증용 이름(예: ‘검증용 …’)은 단어장에 넣지 않아요"; render(); return; }
    if (vqDup(term, E.mode === "add" ? st.dom : t.dom || "학습 단어장", E.id)) { E.err = "이미 있는 단어예요 — 이름을 확인해 주세요"; render(); return; }
    if (E.mode === "edit" && t && term === t.t && def === (t.d || "")) { S.vEd = null; vqSay("바뀐 것이 없어 그대로 두었어요"); render(); return; }
    if (E.kind === "table" && term !== t.t && E.renameOk !== term) {   /* 강의 단어 이름 바꾸기 — 맥이 「분야::이름」으로 새 번호 카드를 만들어 ①부터 다시 시작한다(단어장 vocab-edit 안내와 같게) */
      E.renameOk = term; E.err = "이름을 바꾸면 맥이 새 번호 카드로 만들어 ① 낯섦부터 다시 시작해요(지금 " + (t.lv || 1) + " " + VLV[t.lv || 1] + " 단계와 복습 기록은 옛 이름 카드에 남아요). 맞으면 「이름 바꿔 보내기」를 한 번 더 눌러 주세요";
      render(); vqFocus('#home-vquick [data-act="vqsave"]'); return;
    }
    E.err = ""; S.vWork = true; render();
    var job;
    if (E.mode === "add") {
      var dom = st.dom, cat = st.cat !== "all" ? st.cat : dom;
      var item = { id: "", term: term, def: def || "설명을 아직 안 적었어요", cat: cat, dom: dom, at: TODAY, mine: true };
      job = vqAddWrite(function (a) {
        if (a.items.some(function (x) { return x && (x.dom || "학습 단어장") === dom && String(x.term).trim().toLowerCase() === term.toLowerCase(); })) return { err: "dup" };
        /* id 는 단어장 붙여 넣기와 같은 규칙(u-<이름 해시>). 이름을 바꾼 내 단어가 그 id 를 이미 쓰고 있으면(옛 이름으로 다시 기록) 그 줄 · 학습 기록은 두고 뒤에 -2, -3 … */
        var base = "u-" + vqHash(dom + "|" + term.toLowerCase()).toString(36), id = base, n = 1;
        while (a.items.some(function (x) { return x && x.id === id; })) id = base + "-" + (++n);
        item.id = id; a.items.push(item);
      }).then(function () {
        S.vEd = null; S.vFlip = false;
        var pool = vocabState(S.vocab).pool.map(function (x) { return x.id; }); if (pool.indexOf(item.id) >= 0) S.vIdx = pool.indexOf(item.id);
        S.vUndo = { kind: "add", id: item.id, term: term }; vqSay("「" + term + "」 기록했어요 — " + dom + (cat !== dom ? " › " + cat : "") + " · 체화 단어장에도 바로 보여요", false, true);
      });
    } else if (E.kind === "mine") {
      job = vqAddWrite(function (a) {
        var x = a.items.filter(function (z) { return z && z.id === E.id; })[0]; if (!x) return { err: "gone" };
        if (!vqSame(x, E.was.t, E.was.d)) return { err: "changed" };   /* 고치기 시작한 뒤 다른 곳에서 바뀐 줄 — 덮지 않는다 */
        var old = { term: x.term, def: x.def }; x.term = term; x.def = def || "설명을 아직 안 적었어요"; return { old: old, now: { term: x.term, def: x.def } };
      }).then(function (r) { S.vEd = null; S.vUndo = { kind: "edit", id: E.id, old: r.old, now: r.now }; vqSay("「" + term + "」 고쳤어요 — 체화 단어장에도 바로 보여요", false, true); });
    } else {   /* 강의 표 단어 — 단어장 「직접 고치기」와 같은 요청(적은 글 그대로 맥이 볼트 표에 넣는다) */
      job = vqCas("pl.edit/vo-" + t.id, function (prior) {
        if (prior && prior.status === "올림") throw { code: "wait" };
        return { next: { kind: "vocab-table", status: "올림", cat: t.c, term: t.t, def: t.d, ep: t.ep, rows: [{ term: term, def: def || t.d }], at: vqNow(), from: "home" } };
      }, 0).then(function () { S.vEd = null; vqSay("「" + t.t + "」 고친 내용을 보냈어요 — 맥이 볼트 표에 넣으면 여기와 단어장이 바뀌어요"); });
    }
    job.catch(function (e) { if (S.vEd) S.vEd.err = vqFail(e, "저장을"); else vqSay(vqFail(e, "저장을"), true); })
      .then(function () { S.vWork = false; render(); if (S.vEd) vqFocus("#vq-term"); else vqFocus('#home-vquick .vq-msg [data-act="vqundo"], #home-vquick [data-act="vflip"]'); });
  }
  function vqDelete(id) {   /* 내가 올린 단어만 — 볼트 단어는 vqGo(…, "del") */
    var t = vqFind(id); S.vDel = null;
    if (!t || !t.mine || S.vWork) { render(); return; }
    if (!vqCanWrite()) { vqSay("지금은 지울 수 없어요 — 연결을 확인해 주세요", true); render(); return; }
    var ids = vocabState(S.vocab).pool.map(function (x) { return x.id; }), i = ids.indexOf(id);
    S.vWork = true; render();
    vqAddWrite(function (a) {
      var k = -1; a.items.forEach(function (z, n) { if (z && z.id === id) k = n; }); if (k < 0) return { err: "gone" };
      if (!vqSame(a.items[k], t.t, t.d)) return { err: "changed" };   /* 묻고 지우는 사이 다른 곳에서 이름 · 뜻이 바뀐 줄 — 지우지 않는다 */
      var gone = a.items.splice(k, 1)[0]; return { item: gone, at: k };
    }).then(function (r) { vqGoNext(ids, i); S.vUndo = { kind: "del", item: r.item, at: r.at }; vqSay("「" + t.t + "」 지웠어요 (내가 올린 단어 · 지난 학습 기록은 남아요)", false, true); },
      function (e) { vqSay(vqFail(e, "지우지"), true); })
      .then(function () { S.vWork = false; render(); vqFocus('#home-vquick .vq-msg [data-act="vqundo"], #home-vquick [data-act="vflip"]'); });
  }
  function vqUndoRun() {
    var u = S.vUndo; S.vUndo = null; if (!u || S.vWork) { render(); return; }
    if (!vqCanWrite()) { vqSay("지금은 되돌릴 수 없어요 — 연결을 확인해 주세요", true); render(); return; }
    S.vWork = true; render();
    /* 되돌리기도 내가 바꾼 그대로일 때만 — 그 사이 다른 곳에서 고친 줄은 덮거나 지우지 않는다 */
    var job = u.kind === "add" ? vqAddWrite(function (a) { var x = a.items.filter(function (z) { return z && z.id === u.id; })[0]; if (!x) return; if (String(x.term) !== u.term) return { err: "changed" }; a.items = a.items.filter(function (z) { return z !== x; }); })
      : u.kind === "edit" ? vqAddWrite(function (a) { var x = a.items.filter(function (z) { return z && z.id === u.id; })[0]; if (!x) return { err: "gone" }; if (!vqSame(x, u.now.term, u.now.def)) return { err: "changed" }; x.term = u.old.term; x.def = u.old.def; })
      : vqAddWrite(function (a) { if (!a.items.some(function (z) { return z && z.id === u.item.id; })) a.items.splice(Math.min(u.at, a.items.length), 0, u.item); });
    job.then(function () { vqSay("되돌렸어요"); }, function (e) { vqSay(vqFail(e, "되돌리지"), true); })
      .then(function () { S.vWork = false; render(); vqFocus('#home-vquick [data-act="vflip"]'); });
  }

  /* 카드 밑 도구 줄 · 묻기 · 입력 칸 · 알림 — vocabQuickHtml 이 붙인다 */
  function vqToolsHtml(st) {
    var ft = st.ft, E = S.vEd, busy = S.vWork, dis = busy ? " disabled" : "", L = ft ? ft.lv || 1 : 0, h = "";
    h += '<div class="row vq-tools">' +
      (ft ? (L < 4 ? '<button type="button" class="btn vq-up" data-act="vqup" data-id="' + esc(ft.id) + '" data-seen="' + L + '" aria-label="「' + esc(ft.t) + '」 시험 없이 ' + (L + 1) + " " + VLV[L + 1] + ' 단계로 올리기"' + dis + ">▲ " + (L + 1) + " " + VLV[L + 1] + " 올리기</button>"
        : '<span class="small muted vq-top">④ 실행 — 마지막 단계예요</span>') : "") +
      (ft ? '<button type="button" class="btn quiet" data-act="vqedit" data-id="' + esc(ft.id) + '"' + dis + ">✏ 고치기</button>" +
        '<button type="button" class="btn quiet" data-act="vqdel" data-id="' + esc(ft.id) + '"' + dis + ">🗑 삭제</button>" : "") +
      '<button type="button" class="btn quiet" data-act="vqadd"' + dis + ">＋ 단어 기록</button></div>";
    if (ft && S.vDel === ft.id) {
      var vault = !ft.mine;
      h += '<div class="vq-box vq-confirm" role="group" aria-label="삭제 확인"><p class="small">「' + esc(ft.t) + "」" + (vault
        ? "은 " + (vqKind(ft) === "table" ? "강의" : "위키") + "(볼트) 단어라 여기서 지우지 않아요. 체화 단어장 그 단어 자리에서 Brainy 가 지울 원본 위치와 영향을 먼저 보여 주고, 확인을 누른 뒤에만 지워요 — 넘어가도 보내기 전엔 아무것도 안 바뀌어요."
        : "을 지울까요? 내가 올린 단어라 바로 지워져요(되돌리기 한 번 가능).") + '</p><div class="row end"><button type="button" class="btn quiet" data-act="vqdelno">취소</button>' +
        (vault ? '<button type="button" class="btn danger" data-act="vqgo" data-do="del" data-id="' + esc(ft.id) + '">체화 단어장에서 삭제 검토 →</button>'
          : '<button type="button" class="btn danger" data-act="vqdelok" data-id="' + esc(ft.id) + '"' + dis + ">지우기</button>") + "</div></div>";
    }
    if (E) {
      var where = E.mode === "add" ? st.dom + (st.cat !== "all" ? " › " + st.cat : "") : "";
      var title = E.mode === "add" ? "＋ 새 단어 기록 — " + where : E.mode === "go" ? "✏ 위키 단어 고치기 — 「" + E.was.t + "」" : "✏ 단어 고치기 — 「" + E.was.t + "」";
      h += '<div class="vq-box vq-form" role="group" aria-label="' + esc(title) + '"><p class="small"><b>' + esc(title) + "</b></p>";
      if (E.mode === "go") {
        h += '<p class="small muted">위키(볼트)에서 온 단어라 여기서 바로 바꾸지도, 표시만 남기지도 않아요. 체화 단어장 그 단어 자리의 대화 칸으로 넘어가 Brainy 와 고치고, 바뀔 내용을 확인한 뒤에만 볼트에 반영돼요.</p>' +
          '<p class="small">지금 뜻 · ' + esc(E.was.d || "") + "</p>" +
          '<label class="small" for="vq-note">어떻게 고칠지 <span class="muted">(적으면 대화 칸에 미리 채워져요 · 보내기 전엔 아무것도 안 바뀌어요)</span></label><textarea id="vq-note" class="vq-in" rows="2" maxlength="300" data-vq="note" placeholder="예: 뜻을 더 쉬운 말로 · 예시를 바꿔 주세요">' + esc(E.note) + "</textarea>";
      } else {
        if (E.kind === "table" && E.mode === "edit") {
          var rq = (S.vEdits || {})["vo-" + E.id];
          h += '<p class="small muted">강의 단어라 맥이 볼트 표에 넣은 뒤 바뀌어요(몇 초 ~ 몇 분). <b>이름을 바꾸면 새 번호 카드로 ① 낯섦부터 다시 시작해요</b> — 뜻만 고치면 단계는 그대로예요.</p>' +
            (rq ? '<p class="small vq-feed' + (rq.status === "못 넣음" ? " err" : "") + '" role="status">지난 요청 · ' + esc(vqEditSay(rq)) + "</p>" : "");
        }
        h += '<label class="small" for="vq-term">단어</label><input id="vq-term" class="vq-in" type="text" maxlength="80" autocomplete="off" data-vq="term" value="' + esc(E.term) + '" placeholder="예: 크로스페이드">' +
          '<label class="small" for="vq-def">뜻 <span class="muted">(나중에 적어도 돼요)</span></label><textarea id="vq-def" class="vq-in" rows="2" maxlength="300" data-vq="def" placeholder="한두 줄로 — 내 말로 적으면 오래가요">' + esc(E.def) + "</textarea>";
      }
      if (E.err) h += '<p class="dq-msg err" role="alert">' + esc(E.err) + "</p>";
      h += '<div class="row end"><button type="button" class="btn quiet" data-act="vqcancel">취소</button>' + (E.mode === "go"
        ? '<button type="button" class="btn primary" data-act="vqgo" data-do="edit" data-id="' + esc(E.id) + '">체화 단어장에서 이어서 고치기 →</button>'
        : '<button type="button" class="btn primary" data-act="vqsave"' + (busy || (E.kind === "table" && ((S.vEdits || {})["vo-" + E.id] || {}).status === "올림") ? " disabled" : "") + ">" + (busy ? "저장하는 중…" : E.kind === "table" && E.renameOk && E.renameOk === String(E.term || "").replace(/\s+/g, " ").trim() ? "이름 바꿔 보내기" : "저장") + "</button>") + "</div></div>";
    }
    h += vqEditFeed();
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
    if (act === "vqgo") { vqGo(id, t.getAttribute("data-do")); return true; }
    if (act === "vqundo") { vqUndoRun(); return true; }
    return false;
  }
  /* 입력 칸 — 다시 그려도 남게 상태에 · 단어 칸 Enter = 저장 · Escape = 취소 · 뜻 칸은 ⌘/Ctrl+Enter */
  document.addEventListener("input", function (ev) { var el = ev.target, k = el && el.getAttribute && el.getAttribute("data-vq"); if (k && S.vEd) S.vEd[k] = el.value; });
  document.addEventListener("keydown", function (ev) {
    var el = ev.target, k = el && el.getAttribute && el.getAttribute("data-vq"); if (!k || !S.vEd || ev.isComposing) return;
    S.vEd[k] = el.value;
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); vqAct("vqcancel", el); }
    else if (ev.key === "Enter" && (k === "term" || ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); if (S.vEd.mode === "go") vqGo(S.vEd.id, "edit"); else vqSave(); }
  });
