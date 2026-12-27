  /* ---------- 🗣 큰바위 직접 훈련 하루 10개 — 오늘 루틴 기본 줄 (2026-12-27 · 세기는 br-daily.js BRDAY · 큰바위 쪽은 br-d10.js) ----------
     · 기본으로 보인다 — 루틴 목록(marks/routines)과 따로라 예전부터 쓰던 사람에게도 바로 생긴다. 빼면 marks/brdaily = { off: true, at } 로 남아 다시 안 생긴다(⚙ 루틴 관리에서 다시 넣기).
     · 진행은 큰바위가 올린 요약 br.day/main(읽기만) — 다른 날 요약이면 0. 줄 · ▶ 단추는 큰바위 #a/d10(다음 문제), ★ 칩은 그 상황으로 바로.
     · 빼기 · 다시 넣기는 marks/brdaily 를 서버에서 한 번 읽은 뒤에만(S.brdReady) · 실패하면 되돌림. */
  var BRD_GO = "../bigrock/#a/d10";
  function brdListen(db) {
    db.doc("br.day/main").onSnapshot(function (s) { S.brDay = s.exists ? s.data() : null; softRender(); }, function () {});
    db.doc("marks/brdaily").onSnapshot(function (s) {
      if (!(s.metadata && s.metadata.fromCache)) S.brdReady = true;
      if (S.brdBusy) return;
      S.brdOff = !!(s.exists && s.data() && s.data().off); softRender();
    }, function () {});
  }
  function brdShown() { return !S.brdOff; }
  function brdTally() { if (!brdShown()) return { all: 0, dn: 0 }; return { all: 1, dn: BRDAY.view(S.brDay, TODAY).done ? 1 : 0 }; }
  function brdHm(iso) { var d = iso ? new Date(iso) : null; return d && !isNaN(d) ? pad(d.getHours()) + ":" + pad(d.getMinutes()) : ""; }
  function brdCan() { return !!(S.db && !S.readOnly && S.brdReady && !S.brdBusy && rtLive()); }
  function brdRow() {
    if (!brdShown()) return S.brdMsg ? '<div class="rt-item brd" id="rt-brd">' + brdMsgHtml() + "</div>" : "";   /* 막 뺐으면 그 자리에 「되돌리기」 */
    var v = BRDAY.view(S.brDay, TODAY), pct = Math.min(100, Math.round(v.n / v.goal * 100));
    var cta = v.done ? "▶ 하나 더" : v.n ? "▶ 이어하기" : "▶ 시작";
    var h = '<div class="rt-item brd' + (v.done ? " rt-done" : "") + '" id="rt-brd">';
    h += '<div class="rt-meta"><span class="rt-days-l">매일 · 기본 루틴</span><a class="rt-proj" href="../bigrock/#a">🗣 큰바위 훈련기 →</a><button type="button" class="rt-set brd-rm" data-act="brdask" aria-expanded="' + !!S.brdAsk + '"' + (brdCan() ? "" : " disabled") + '>오늘 루틴에서 빼기</button></div>';
    if (S.brdAsk) h += '<div class="rt-del" role="alert"><p class="small">「큰바위 직접 훈련」을 오늘 루틴에서 뺄까요? 큰바위 기록은 그대로예요. ⚙ 루틴 관리에서 다시 넣을 수 있어요.</p><div class="row rt-mb"><button type="button" class="btn danger" data-act="brdoff"' + (brdCan() ? "" : " disabled") + '>빼기</button><button type="button" class="btn" data-act="brdno">취소</button></div></div>';
    h += '<a class="rt-ck brd-go' + (v.done ? " on" : "") + '" href="' + BRD_GO + '" aria-label="큰바위 직접 훈련 ' + v.goal + "개 중 " + v.n + "개 · " + cta.replace("▶ ", "") + '"><span class="box">' + CHECK_SVG + '</span><span class="rt-t">큰바위 직접 훈련 <span class="small muted">하루 ' + v.goal + '개</span></span><span class="brd-end"><span class="pill num rt-cbadge">' + v.n + "/" + v.goal + '</span><span class="brd-cta">' + cta + "</span></span></a>";
    h += '<div class="rt-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>';
    if (v.favs.length) h += '<div class="brd-fav" role="group" aria-label="★ 상황으로 바로 답하기"><span class="small muted">★ 바로</span>' + v.favs.map(function (f) {
      return '<a class="chip' + (f.done ? " on" : "") + '" href="../bigrock/#a/d10/' + esc(encodeURIComponent(f.s)) + (f.w ? "/" + esc(encodeURIComponent(f.w)) : "") + '"' + (f.done ? ' aria-label="' + esc(f.t) + ' · 오늘 답함"' : "") + ">" + (f.done ? "✓ " : "") + esc(f.t) + "</a>";
    }).join("") + "</div>";
    h += '<p class="small muted brd-note">' + (!v.has ? "큰바위를 한 번 열면 오늘 직접 답한 문제부터 세요." : "내 말로 직접 답한 문제만 세요" + (v.peeked ? " · 💡 예문 보고 낸 답 " + v.peeked + "개는 뺐어요" : "") + (v.last ? " · 마지막 " + brdHm(v.last) : "") + (v.favs.length ? "" : " · 큰바위 상황 화면의 ☆ 을 누르면 여기서 바로 열어요")) + "</p>";
    if (S.brdMsg) h += brdMsgHtml();
    return h + "</div>";
  }
  function brdMsgHtml() { return '<p class="dq-msg' + (S.brdMsg.err ? " err" : "") + '" role="' + (S.brdMsg.err ? "alert" : "status") + '">' + esc(S.brdMsg.t) + (S.brdMsg.undo ? ' <button type="button" class="btn" data-act="' + S.brdMsg.undo + '"' + (brdCan() ? "" : " disabled") + ">되돌리기</button>" : "") + "</p>"; }
  /* ⚙ 루틴 관리 안 — 뺀 기본 줄을 다시 넣는 곳 */
  function brdManage() {
    if (brdShown()) return "";
    return '<div class="rt-m off brd-m"><div class="rt-mh"><span class="rt-t">🗣 큰바위 직접 훈련</span><span class="pill">빼 둔 기본 루틴</span></div><div class="row rt-mb"><button type="button" class="btn" data-act="brdon"' + (brdCan() ? "" : " disabled") + ">오늘 루틴에 다시 넣기</button></div>" + (S.brdMsg ? brdMsgHtml() : "") + "</div>";
  }
  function brdSave(off) {
    if (!brdCan()) return;
    var prev = S.brdOff; S.brdOff = off; S.brdBusy = true; S.brdAsk = false; S.brdMsg = null; render();
    S.db.doc("marks/brdaily").set({ off: off, at: new Date().toISOString() }).then(function () {
      S.brdBusy = false; S.brdMsg = { t: off ? "「큰바위 직접 훈련」을 오늘 루틴에서 뺐어요 — ⚙ 루틴 관리에서 다시 넣어요" : "「큰바위 직접 훈련」을 오늘 루틴에 다시 넣었어요", undo: off ? "brdon" : "" }; render();
    }, function (e) {
      S.brdBusy = false; S.brdOff = prev; S.brdMsg = { t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결 확인") + ") — 잠시 뒤 다시 해 주세요", err: true }; render();
    });
  }
  function brdAct(act) {
    if (!/^brd/.test(act || "")) return false;
    if (act === "brdask") { S.brdAsk = !S.brdAsk; S.brdMsg = null; render(); }
    else if (act === "brdno") { S.brdAsk = false; render(); }
    else if (act === "brdoff") brdSave(true);
    else if (act === "brdon") brdSave(false);
    return true;
  }
