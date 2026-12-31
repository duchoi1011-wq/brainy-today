  /* ---------- 🖊 그 자리에서 정하기 (2026-12-28 동욱 「그 앱으로 넘어가는 게 아니라 내가 프롬프트 내면은 그 방식으로 업무가 진행이 되게」 · 「AI가 뭔 일까지 했고 내가 뭔 일을 해야 되는지가 직관적으로」) ----------
     첫 화면 · 맡긴 업무 「내가 정할 것」 · 프로젝트의 미션과 태스크가 모두 이 칸 하나(dcBtn · dcPanel)를 쓴다. 새 승인 방식은 없다 — 이미 있는 길만:
     · 업무 확정 = opsSend accept · 적은 말 = opsSend revise(home-ops-view.js — 판 · 두 번 보내기 막기 그대로)
     · 대본 확정 = ct.set/<채널>.confirm 한 칸(기획 앱 scConfirm · 관제와 같은 자리 · 같은 모양) · 적은 말 = cmd kind "scriptedit"(기획 앱 「이 대본 고치기」와 같은 명령)
     묻는 말(💬 대화)은 아무것도 바꾸지 않는다. 확정은 무엇이 정해지는지 보여 준 뒤 한 번 더 눌러야 한다. */
  var DC_LS = "home.dc";
  S.dcT = lsGet(DC_LS, {}) || {}; S.dcAsk = ""; S.dcBusy = {}; S.dcMsg = {}; S.dcCmd = {}; S.dcUndo = null; S.chOutSeen = null; S.chOutWarn = null;
  function dcKey(x, pl) { return "dc:" + (pl || "") + ":" + x.id; }
  function dcTx(id) { return String(S.dcT[id] || ""); }
  function dcPut(id, t) { if (t) S.dcT[id] = t; else delete S.dcT[id]; lsPut(DC_LS, S.dcT); }
  function dcFind(id) { return hfFlat().concat(hfChans()).filter(function (x) { return x.id === id; })[0] || null; }
  function dcOps(x) { return x && x.op && S.ops && S.ops.ok ? OPS.itemOf(S.ops, x.op) : null; }
  function dcFull(x) { hfSum(x); var c = S.hfSum[x.bid]; return (c && c.raw && c.raw[x.key]) || null; }
  function dcDate(v) { var t = Date.parse(v || ""); return isNaN(t) ? "" : md(ymd(new Date(t))); }
  function dcSame(o) { return '<span class="muted">' + (o || "아직 기록 없음") + "</span>"; }
  /* 지금 어디쯤 — 실습 앱의 단계 줄처럼. [글, 상태 on(끝) · now(지금) · ""] */
  function dcTrack(L) { return '<ol class="dc-tr" aria-label="지금 어디쯤">' + L.map(function (s) { return '<li class="' + s[1] + '"' + (s[1] === "now" ? ' aria-current="step"' : "") + "><i aria-hidden=\"true\">" + (s[1] === "on" ? "✓" : "") + "</i><span>" + esc(s[0]) + "</span></li>"; }).join("") + "</ol>"; }
  /* 확정 전 확인 — 무엇이 정해지고 무엇이 아직 아닌지 */
  function dcAskBox(k, id, yes, no, busy) {
    return '<div class="dc-ask" role="group" aria-label="확정하기 전 확인"><p><b>확정되는 것</b> ' + yes + '</p><p class="small muted"><b>아직 아닌 것</b> ' + no + '</p><div class="hf-acts"><button type="button" class="btn primary" data-act="dcyes" data-id="' + esc(id) + '" data-k="' + esc(k) + '"' + (busy ? " disabled" : "") + ">" + (busy ? "저장하는 중…" : "네, 확정할게요") + '</button><button type="button" class="btn" data-act="dcno">취소</button></div></div>';
  }
  function dcMsgHtml(id) { var m = S.dcMsg[id]; return m ? '<p class="small ops-msg' + (m.err ? " err" : "") + '" role="status">' + esc(m.t) + "</p>" : ""; }

  /* ---------- 대본 ---------- */
  function dcEdits(x) {   /* 이 채널의 대본 고치기 명령 — 기획 앱에서 보낸 것도 같이 */
    var L = (S.cmds || []).filter(function (c) { return c.kind === "scriptedit" && c.brand === x.bid; }), m = S.dcCmd[x.bid];
    if (m && !L.some(function (c) { return c.id === m.id; })) L = [m].concat(L);
    return { open: L.filter(function (c) { return /보내는 중|맥 대기|처리 중/.test(c.status || ""); })[0] || null, last: L.filter(function (c) { return c.params && c.params.rec === x.key; })[0] || null };
  }
  function dcCanScript() { return !!(S.db && !S.readOnly && opsStore()); }
  function dcScript(x, k, pl) {
    var it = dcFull(x), c = S.hfSum[x.bid] || {}, E = dcEdits(x), t = dcTx(x.id), can = dcCanScript(), busy = S.dcBusy[x.id], mine = E.open && E.open.params && E.open.params.rec === x.key;
    var why = it && it.why && it.why.sum ? clip(HFIRST.brief(it.why.sum).one || String(it.why.sum), 200) : "", todo = it ? String(it.todo || "").split("\n").map(function (l) { return l.replace(/^\s*-\s*(\[.\]\s*)?/, "").trim(); }).filter(Boolean) : [];
    var h = dcTrack([["대본 초안", "on"], ["내가 확정", "now"], ["촬영할 목록", ""]].concat(x.op ? [["이어질 일", ""]] : []));
    h += '<dl class="hf-dl">' + hfRow("AI가 한 일", it ? "대본 초안을 썼어요" + (dcDate(it.updatedAt) ? " · " + dcDate(it.updatedAt) + " 마지막 고침" : "") : dcSame(c.st === "load" ? "읽는 중…" : "")) +
      hfRow("왜", why ? esc(why) : x.concept ? "채널 콘셉트 「" + esc(x.concept) + "」" : dcSame()) + hfRow("다음", "확정하면 촬영할 목록에 올라가요." + (x.op ? " 「" + esc(x.opTitle) + "」도 이 대본에 맞춰 이어가요." : "")) + "</dl>";
    h += it && it.script ? '<div class="dc-doc md" tabindex="0" role="region" aria-label="대본 전체" data-learnpick>' + mdHtml(it.script) + "</div>" : '<p class="small muted">' + (c.st === "load" ? "대본을 읽는 중이에요…" : c.st === "err" ? "대본을 못 읽었어요 — 연결을 확인해 주세요." : "이 대본의 전체 글이 아직 올라오지 않았어요.") + "</p>";
    if (todo.length) h += foldHtml("dctodo:" + k, '찍기 전에 정할 것 <span class="num muted">' + todo.length + "</span>", '<ul class="dc-l small">' + todo.map(function (l) { return "<li>" + richTx(l) + "</li>"; }).join("") + "</ul>", { flat: true });
    if (E.last) h += '<div class="dc-sent small" role="status"><b>' + (mine ? "맥이 고치는 중이에요" : /끝/.test(E.last.status || "") ? "적은 말대로 고쳤어요" : "보낸 말: " + esc(E.last.status || "")) + "</b> — 「" + esc(clip((E.last.params || {}).prompt || "", 120)) + "」" + (E.last.result ? '<p class="muted">' + esc(clip(E.last.result, 260)) + "</p>" : "") + "</div>";
    h += '<label class="dc-lb" for="dcn-' + esc(k) + '"><b>✍ 하고 싶은 말</b></label><textarea id="dcn-' + esc(k) + '" class="grow dc-n" data-dc="' + esc(x.id) + '" rows="2" maxlength="1000" placeholder="예: 첫 장면을 질문으로 바꾸고, 전체를 5분으로 줄여 줘">' + esc(t) + "</textarea>";
    if (S.dcAsk === k) h += dcAskBox(k, x.id, "「" + esc(x.title) + "」 대본으로 찍기 → 촬영할 목록에 올라가요.", "촬영 날짜 · 게시 · 비용은 정해지지 않아요.", busy);
    else h += '<div class="hf-acts"><button type="button" class="btn" data-act="dcedit" data-id="' + esc(x.id) + '" data-on="' + (can && !E.open && !busy ? 1 : 0) + '"' + (t.trim() && can && !E.open && !busy ? "" : " disabled") + ">" + (busy === "edit" ? "보내는 중…" : "✎ 적은 말대로 고쳐 오기") + '</button><button type="button" class="btn primary" data-act="dcask" data-k="' + esc(k) + '" data-dcfix="' + esc(x.id) + '" data-on="' + (can && it && !mine && !busy ? 1 : 0) + '"' + (can && it && !mine && !busy && !t.trim() ? "" : " disabled") + ">✓ 이 대본으로 확정</button></div>";
    h += '<p class="small muted dc-why" data-dcwhy="' + esc(x.id) + '">' + esc(dcWhy(t, true)) + "</p>";
    if (E.open && !mine) h += '<p class="small muted">같은 채널의 다른 대본을 맥이 고치는 중이라, 끝나면 보낼 수 있어요.</p>';
    if (!can) h += '<p class="small muted">저장소에 연결되지 않아 지금은 보기만 돼요.</p>';
    return h + dcMsgHtml(x.id) + '<div class="dc-sub">' + dcAskBtn(x, k) + dcKeep(x.title, it ? HFIRST.brief(it.summary).steps : [], it ? it.script : "", x.bname + " 대본") + (pl === "t" ? dcLinks(x)[0] : "") + "</div>" + dcSheet(k);
  }
  function dcWhy(t, scr) { return String(t || "").trim() ? "적은 말이 있으면 먼저 고쳐 와요. 고친 것을 보고 확정하면 돼요. 이 말만으로 확정되지는 않아요." : scr ? "고칠 것이 있으면 적고, 없으면 바로 확정해요." : "바꿀 것이 있으면 적어서 보내고, 없으면 바로 확정해요."; }
  function dcEdit(id) {
    var x = dcFind(id), p = dcTx(id).trim(); if (!x || x.kind !== "script" || !p || S.dcBusy[id] || !dcCanScript() || dcEdits(x).open) return;
    var at = new Date().toISOString(), cid = "c" + Date.now().toString(36);
    var doc = { text: "🎬 콘텐츠 기획 — " + x.bname + " 대본 고치기 — " + x.key + " · " + p.slice(0, 40), from: "content", app: "content", kind: "scriptedit", brand: x.bid, params: { rec: x.key, prompt: p }, createdAt: at, sentAt: at, status: "보내는 중", result: "" };
    S.dcBusy[id] = "edit"; S.dcMsg[id] = null; render();
    var good = function () { S.dcBusy[id] = ""; S.dcCmd[x.bid] = Object.assign({ id: cid }, doc); if (dcTx(id).trim() === p) dcPut(id, ""); S.dcMsg[id] = { t: "보냈어요. 맥이 고치면 이 자리에 새 대본이 와요." }; hfSumLater(x.bid); render(); };
    opsStore().put("cmd/" + cid, doc, null).then(good, function () {
      /* 응답만 끊겼을 수 있다 — 같은 id 를 한 번 읽어 확인하고, 다시 보내지는 않는다 */
      opsStore().read("cmd/" + cid).then(function (r) { if (r && r.data) return good(); S.dcBusy[id] = ""; S.dcMsg[id] = { t: "못 보냈어요. 적은 말은 그대로 있어요. 연결을 확인하고 다시 눌러 주세요.", err: true }; render(); },
        function () { S.dcBusy[id] = ""; S.dcMsg[id] = { t: "보냈는지 확인하지 못했어요. 적은 말은 그대로 있어요. 새로고침해서 확인한 뒤 다시 눌러 주세요.", err: true }; render(); });
    });
  }
  /* 고치기가 끝나면 대본 글을 다시 읽는다 — 명령 목록이 실시간으로 「끝」이 될 때(dcAfter) */
  S.dcWait = {};
  function hfSumLater(bid) { S.dcWait[bid] = 1; }
  function dcAfter() {
    Object.keys(S.dcWait).forEach(function (bid) { var m = S.dcCmd[bid], c = m && (S.cmds || []).filter(function (y) { return y.id === m.id; })[0]; if (c && !/보내는 중|맥 대기|처리 중/.test(c.status || "")) { delete S.dcWait[bid]; delete S.hfSum[bid]; S.hfV = (S.hfV || 0) + 1; setTimeout(softRender, 0); } });
    document.querySelectorAll("textarea.dc-n").forEach(grow);
  }
  /* 설정 문서의 confirm 한 칸만 — 서버 최신을 읽고 그 판 위에만 쓴다(기획 앱 setPatch1 과 같은 차례) */
  function dcSet(bid, fn) {
    var R = opsStore(), n = 0;
    return (function go() {
      return R.read("ct.set/" + bid).then(function (r) {
        var d = Object.assign({}, (r && r.data) || {}), no = fn(d); if (no) throw { code: "refused", message: no };
        d.updatedAt = new Date(Math.max(Date.now(), (Date.parse(d.updatedAt || "") || 0) + 1)).toISOString();
        return R.put("ct.set/" + bid, d, r ? r.at : null).then(function () { return d; });
      }).catch(function (e) { if (e && e.code === "conflict" && ++n < 3) return go(); throw e; });
    })();
  }
  /* 저장한 판을 그대로 — 차례(hfSetSeq)를 올려 저장 전에 시작한 읽기가 늦게 와도 덮지 않게 */
  function dcSetDone(bid, d) { S.hfSetSeq[bid] = (S.hfSetSeq[bid] || 0) + 1; S.hfSets[bid] = HFIRST.setOf(d); S.hfSetSt[bid] = "ok"; S.hfV = (S.hfV || 0) + 1; }
  function dcConfirm(x) {
    var it = dcFull(x), id = x.id, at = new Date().toISOString(); if (!it || S.dcBusy[id] || !dcCanScript()) return;
    S.dcBusy[id] = "ok"; S.dcMsg[id] = null; render();
    var fail = function (e) { S.dcBusy[id] = ""; S.dcAsk = ""; S.dcMsg[id] = { t: e && e.code === "refused" ? e.message : "확정했는지 확인하지 못했어요. 새로고침해서 아직 남아 있으면 다시 눌러 주세요.", err: true }; render(); };
    /* 읽은 뒤에 대본이 바뀌었으면 확정하지 않는다 */
    opsStore().read("ct.data/" + x.bid + ".script").then(function (r) {
      var now = (((r && r.data) || {}).items || []).filter(function (i) { return (i.rec || i.title || "") === x.key; })[0];
      if (!now || String(now.updatedAt || "") !== String(it.updatedAt || "") || String(now.script || "") !== String(it.script || "")) { delete S.hfSum[x.bid]; throw { code: "refused", message: "그사이 대본이 바뀌어서 확정하지 않았어요. 새 대본을 읽고 다시 눌러 주세요." }; }
      return dcSet(x.bid, function (d) {
        if ((d.gone || {})["script:" + x.key]) return "다른 곳에서 지운 대본이라 확정하지 않았어요.";
        if ((d.scArch || {})[x.key]) return "다른 곳에서 보관한 대본이라 확정하지 않았어요.";
        if ((d.confirm || {})[x.key]) return "이미 확정한 대본이에요.";
        d.confirm = Object.assign({}, d.confirm || {}); d.confirm[x.key] = { at: at, title: x.title };
      });
    }).then(function (d) { S.dcBusy[id] = ""; S.dcAsk = ""; dcSetDone(x.bid, d); S.dcUndo = { bid: x.bid, key: x.key, title: x.title, at: at }; render(); }, fail);
  }
  function dcUndoGo() {
    var u = S.dcUndo; if (!u || u.busy) return; u.busy = true; render();
    dcSet(u.bid, u.out ? chOutDrop(u.at) : function (d) { var c = (d.confirm || {})[u.key]; if (!c || c.at !== u.at) return "다른 곳에서 바뀌어서 되돌리지 않았어요."; d.confirm = Object.assign({}, d.confirm); delete d.confirm[u.key]; })
      .then(function (d) { dcSetDone(u.bid, d); S.dcUndo = null; render(); }, function (e) { u.busy = false; u.err = e && e.code === "refused" ? e.message : "되돌리지 못했어요. 연결을 확인하고 다시 눌러 주세요."; render(); });
  }
  function dcUndoBar() { var u = S.dcUndo; return chOutWarnBar() + (u ? '<div class="dc-done" role="status"><span>' + (u.out ? "✓ 「" + esc(clip(u.title, 40)) + "」 이번 편은 후보 말고 다른 콘텐츠로 정했어요. 후보는 그대로 남아요." : "✓ 「" + esc(clip(u.title, 40)) + "」 대본을 확정했어요. 촬영할 목록에 올라가요.") + "</span>" + (u.err ? '<span class="small hf-warn">' + esc(u.err) + "</span>" : "") + '<button type="button" class="btn quiet" data-act="dcundo"' + (u.busy ? " disabled" : "") + ">되돌리기</button></div>" : ""); }

  /* ---------- 업무 ---------- */
  function dcAiDid(x) {   /* AI가 한 일 — 맥이 올린 기록만 */
    var L = [], C = x.context || {}, st = x.step ? "「" + clip(noT(x.step), 70) + "」 " : "";
    if (x.text) L.push(st + (x.state === "accepted" ? "자료를 만들었고 내가 확정했어요" : "자료를 만들어 뒀어요") + (x.updatedAt ? " · " + md(ymd(new Date(x.updatedAt))) : ""));
    if (x.deleg && x.deleg.did) L.push(x.deleg.did);
    (C.accepted || []).slice(-2).forEach(function (s) { L.push("앞서 확정한 자료: " + clip(noT(s), 80)); });
    return L;
  }
  function dcOp(x, k, pl) {
    var o = dcOps(x); if (!o) return '<p class="small muted">이 일이 지금 목록에 없어요. 맥이 새로 올리면 다시 보여요.</p>';
    var A = o.ask || {}, C = o.context || {}, now = Date.now(), can = opsCanWrite(), busy = S.opsBusy[o.id], shown = S.opsShown[o.id], stale = shown != null && shown !== o.rev, L = [], i, n = Number(A.n) || 0, of = Number(A.of) || 0, did = dcAiDid(o);
    var F = o.flow && o.flow.kind, d = S.opsDraft[o.id], t = d && d.t ? String(d.t) : "", cq = opsCan("accept", o), on = can && cq.ok && !stale && !busy;
    if (of > 1 && of <= 8) for (i = 1; i <= of; i++) L.push([i === n ? "지금 " + i + "단계" : i + "단계", i < n ? "on" : i === n ? "now" : ""]);
    var h = stale ? opsNewBanner(o, shown, now) : "";
    if (L.length) h += dcTrack(L);
    h += '<dl class="hf-dl">' + hfRow("AI가 한 일", did.length ? did.map(esc).join("<br>") : dcSame()) + "</dl>";
    var why = '<dl class="hf-dl">' + hfRow("지금 단계", o.step ? esc(o.step) : dcSame()) + hfRow("왜", C.why && !OPSA.url(C.why) ? frRich(clip(C.why, 260)) : dcSame()) + hfRow("다음", A.then || (o.flow && o.flow.next) ? frRich(A.then || o.flow.next) : dcSame()) + "</dl>";
    var tail = foldHtml("dcwhy:" + k, "자세히 보기 — 까닭과 다음 단계", why, { flat: true, cls: "fr-more" });
    if (A.body && A.body.length) h += '<ul class="dc-l">' + A.body.map(function (b) { return "<li>" + frRich(b) + "</li>"; }).join("") + "</ul>";
    h += tail;
    if (o.text) h += foldHtml("dctx:" + k, "만든 자료 자세히 보기", '<div class="dc-doc md" tabindex="0" role="region" aria-label="만든 자료" data-learnpick>' + mdHtml(frDoc(o.text)) + "</div>", { flat: true });
    h += opsReviseBox(o, can, stale, busy, now, { fid: "dcn-" + k + "-", label: "✍ 하고 싶은 말", hint: "", btn: "✎ 적은 말대로 다시 해 오기" });
    if (S.dcAsk === k) h += dcAskBox(k, x.id, "「" + esc(clip(o.step || o.title, 90)) + "」 이 단계의 자료" + (A.rec ? " — 추천대로: " + esc(A.rec) : "") + ".", (o.kind === "project" ? "새 태스크는 저절로 생기지 않아요. AI가 쓴 이 초안을 좋다고 정하는 것까지예요. " : "") + "보내기 · 결제 · 게시 · 태스크 완료도 안 돼요. 그런 일은 따로 다시 물어봐요.", busy);
    else if (o.state === "review") h += '<div class="hf-acts"><button type="button" class="btn primary" data-act="dcask" data-k="' + esc(k) + '" data-dcfix="' + esc(o.id) + '" data-on="' + (on ? 1 : 0) + '"' + (on && !t.trim() ? "" : " disabled") + ">" + (busy === "accept" ? "보내는 중…" : "✓ 이대로 확정") + "</button></div>";
    h += '<p class="small muted dc-why" data-dcwhy="' + esc(o.id) + '">' + esc(dcWhy(t)) + "</p>";
    var w = opsWhy(o, now, stale); if (w) h += '<p class="small muted ops-why">' + esc(frSay(w)) + "</p>";
    if (F === "wait" || (S.ops && S.ops.paused)) h += '<p class="small hf-warn">' + (S.ops.paused ? "AI 자동 진행을 멈춰 둬서, 적은 말은 받아 두고 다시 켜야 만들기 시작해요." : "앞 일을 기다리는 중이라, 적은 말은 받아 두고 풀리면 반영해요.") + "</p>";
    var name = roomNameOfOps(o), box = name ? ttBox(name, "c:" + k) : "";
    return h + opsMsgHtml(o.id) + opsCmdLines(OPS.cmdsFor(opsCmdsAll(), o.id, false), 2, now) + '<div class="dc-sub">' + (box ? "" : dcAskBtn(x, k)) +
      dcKeep(opsTitle(o), A.body && A.body.length ? A.body : [], o.text || "", "맡긴 업무") + dcLinks(x).slice(pl === "t" ? 0 : 1).join("") + "</div>" + (box || dcSheet(k));
  }
  /* 💬 방이 없는 것은 대화창을 이 카드 안에 띄운다(home-talk.js) */
  function dcAskBtn(x, k) { var on = S.ttSheet === k; return '<button type="button" class="btn quiet" data-act="ttsheet" data-k="' + esc(k) + '" data-id="' + esc(x.id) + '" aria-expanded="' + on + '">💬 ' + (on ? "대화 접기 ▴" : "여기서 물어보기 ▾") + "</button>"; }
  function dcSheet(k) { return '<div class="tt-sh" data-tts="' + esc(k) + '"></div>'; }
  /* 전체를 볼 앱 화면(새 탭) — 앞의 것이 그 일을 하는 앱, 뒤는 보조 */
  function dcLinks(x) {
    if (x.kind === "script") return [ttOpen(hfHref(x), "대본 앱", "quiet")];
    var o = dcOps(x); if (!o) return [];
    var L = [], name = roomNameOfOps(o), room = opsRoom(o), other = o.href && !/\/pw\/|#work\/pw/.test(o.href);
    if (other) L.push(ttOpen(o.href, OPS_EASY.appLabel(o, window.BRAINY_APP && window.BRAINY_APP.apps, location.pathname), "quiet"));
    if (!name && o.href && !other) L.push(ttOpen(o.href, "작업실 전체 화면", "quiet"));
    if (name && room) L.push(ttOpen(room, "작업실 전체 화면", "quiet"));
    L.push(ttOpen(opsHref(o.id), "업무 화면", "quiet"));
    return L;
  }
  function dcOpenApp(x, pl) { return pl === "t" || !dcInline(x) ? "" : dcLinks(x)[0] || ""; }
  /* 📒 노트 · 단어장 — 공통 창(learn-note.js)을 열기만. 고르고 눌러야 들어간다 */
  function dcKeep(t, steps, txt, src) {
    if (typeof LN === "undefined" || !txt) return "";
    return LN.btn({ t: clip(noT(t), 60), flow: steps.length ? steps : clip(String(txt), 1500), src: src }, "📒 학습 노트에 넣기") + LN.vbtn({ t: clip(noT(t), 60), txt: clip(String(txt), 6000), src: src }, "🧠 단어장에 넣기");
  }

  /* ---------- 펼치는 단추 · 칸 ---------- */
  function dcInline(x) { return x.kind === "script" || (x.kind === "op" && !x.script); }   /* 채널에 없는 대본(링크만 아는 것)은 예전처럼 대본 앱에서 */
  function dcBtn(x, pl, id) {
    if (!dcInline(x)) return '<a class="btn primary"' + (id ? ' id="' + id + '"' : "") + ' href="' + esc(hfHref(x)) + '">대본 앱에서 정하기 →</a>';
    var k = dcKey(x, pl), on = foldOpen(k, false);
    return '<button type="button" class="btn' + (on ? "" : " primary") + '"' + (id ? ' id="' + id + '"' : "") + ' data-act="dcopen" data-k="' + esc(k) + '" data-id="' + esc(x.id) + '" aria-expanded="' + on + '">' + (on ? "접기 ▴" : x.kind === "script" ? "대본 읽고 여기서 정하기 ▾" : "여기서 보고 정하기 ▾") + "</button>";
  }
  function dcPanel(x, pl) {
    var k = dcKey(x, pl); if (!dcInline(x) || !foldOpen(k, false)) return "";
    return '<div class="dc-p" data-dcp="' + esc(x.id) + '">' + (x.kind === "script" ? dcScript(x, k, pl) : dcOp(x, k, pl)) + "</div>";
  }
  /* 미션 · 태스크 안의 정할 것 한 건 */
  function dcItem(x, pl) {
    return '<li class="dc-it"><p><b>' + esc(frItem(x).q) + "</b></p>" + (pl === "t" ? "" : '<p class="small">「' + esc(noT(frName(x))) + "」</p>") + (x.rec ? "<p>" + frRec(x) + "</p>" : "") + '<div class="hf-acts">' + dcBtn(x, pl) + dcOpenApp(x, pl) + "</div>" + dcPanel(x, pl) + "</li>";
  }

  /* ---------- 세 칸: AI가 한 일 · 지금 내가 할 일 · 정할 것 (태스크 · 미션) ---------- */
  function dcItemsOf(t) { return typeof learnTaskIds === "function" && S.ops && S.ops.ok ? learnTaskIds(t).map(function (id) { return OPS.itemOf(S.ops, id); }).filter(Boolean) : []; }
  function dcPicks(ids) { return hfFlat(true).filter(function (x) { return x.op && ids.indexOf(x.op) >= 0; }); }
  /* 누구 차례 — me · ai · wait · done · hold. 맥 업무 기록이 없는 열린 일은 내 차례(내가 하던 일)로 본다 */
  function dcTurn(t) {
    var st = stLive(t); if (st === "done" || st === "hold" || st === "wait") return st;
    var L = dcItemsOf(t), x = L[0]; if (dcPicks(L.map(function (y) { return y.id; })).length) return "me";
    if (x) {
      if (x.state === "running" || x.state === "ready") return "ai";
      var F = x.flow && x.flow.kind, m = OPSA.mode(x, F);
      if (x.state === "waiting" || F === "wait") return m === "not" ? "ai" : "wait";
      if (m === "not") return "ai";
    }
    return nxWait(t) ? "wait" : "me";
  }
  var DC_TURN = { me: ["🙋 내 차례", " t-me"], ai: ["🤖 AI 차례", " t-ai"], wait: ["⏳ 앞 일 기다림", ""], hold: ["보류", ""], done: ["✓ 끝", " t-ok"] };
  function dcTurnPill(k, n) { return '<span class="pill dc-t' + DC_TURN[k][1] + '">' + DC_TURN[k][0] + (n ? " " + n : "") + "</span>"; }
  function dcOpsWait() { return !(S.opsRead || S.ops) ? "맥 업무 기록을 읽는 중이에요…" : S.opsErr ? "맥 업무 기록을 못 읽었어요" : ""; }
  /* 급하지 않은 물음 — 자료는 바로 써도 되고, 다음 단계로 넘길 때만 정하면 되는 일. 「정할 것」 수에는 안 넣는다(예전 셈 그대로) */
  function dcSoft(x) {
    var A = x && x.ask; if (!A || !A.q || x.state !== "review" || OPSA.mode(x, x.flow && x.flow.kind) === "not") return "";
    return '<span class="tb-rest muted">급한 것은 없어요. 다음 단계로 넘길 때 정하면 돼요.</span><span class="tb-rest"><b>' + esc(A.q) + "</b>" + frRec({ rec: A.rec }) + '</span><span class="tb-rest"><a class="btn" href="' + esc(opsHref(x.id)) + '">보고 정하기 →</a></span>';
  }
  /* 태스크 맨 위. nxRow = 예전 「바로 할 일」 줄(체크 칸 포함) 그대로 */
  function dcTaskTop(t, nxRow) {
    var L = dcItemsOf(t), P = dcPicks(L.map(function (y) { return y.id; })), k = dcTurn(t), x = L[0], did = x ? dcAiDid(x) : [], w = dcOpsWait(), F = x && x.flow, no = x && OPSA.mode(x, F && F.kind) === "not" ? (x.ask.why || "") : "";
    var f = frTask(t.key, t.proj, missionOf(t), x && x.context && x.context.log, x && x.ask && x.ask.made), ai = tbRow("🤖 AI가 한 일", did.length ? did.map(esc).join("<br>") : muted(w || "아직 기록 없음"), "tb-ai");
    var h = tbRow("🏁 끝나면", f.res, "tb-res") + tbRow("📍 어디서 왔나", f.from, "tb-from");
    if (k !== "done") {
      if (k !== "hold") h += hprSteps(t);
      h += tbRow("🖊 지금 정할 것", P.length ? '<ul class="dc-its">' + P.map(function (p) { return dcItem(p, "t"); }).join("") + "</ul>" : w ? muted(w) : dcSoft(x) || muted("지금 정할 것 없음"), "tb-dec");
      var me = P.length ? "위의 정할 것 " + P.length + "개를 먼저 정해 주세요." : k === "ai" ? "지금은 없어요. AI 차례예요" + (no ? " — " + esc(no) : F && F.next ? " — " + esc(F.next) : "") + "." : k === "wait" ? "지금은 기다려요" + (F && F.why ? " — " + esc(F.why) : "") + "." : k === "hold" ? "보류해 둔 일이에요." : "";
      h += tbRow("🙋 지금 내가 할 일", (me ? '<span class="tb-rest">' + me + "</span>" : "") + (nxRow ? (me ? '<span class="tb-rest muted">이 일의 다음 걸음</span>' : "") + nxRow : me ? "" : muted("다음 할 일이 아직 안 적혔어요")), "tb-next");
    }
    return h + ai;
  }
  /* 미션 요약 — 셈은 태스크마다 dcTurn 한 곳 */
  function dcMis(ts) {
    var by = { me: [], ai: [], wait: [], hold: [], done: [] }, ids = [];
    ts.forEach(function (t) { by[dcTurn(t)].push(t); dcItemsOf(t).forEach(function (x) { ids.push(x.id); }); });
    return { by: by, picks: dcPicks(ids), n: ts.length };
  }
  function dcMisHead(ts) {   /* 접힌 머리 — 어디까지 · 누구 차례 */
    var M = dcMis(ts); if (!M.n) return "";
    var p = Math.round(M.by.done.length / M.n * 100);
    return '<span class="dc-mh"><span class="meter" role="img" aria-label="' + M.n + "개 중 " + M.by.done.length + '개 끝"><i style="width:' + p + '%"></i></span>' + (M.picks.length ? '<span class="pill dc-t t-me">🖊 정할 것 ' + M.picks.length + "</span>" : "") + ["me", "ai", "wait"].map(function (k) { return M.by[k].length ? dcTurnPill(k, M.by[k].length) : ""; }).join("") + "</span>";
  }
  function dcMisTop(ts, pl) {   /* 펼친 미션 맨 위 세 칸 */
    var M = dcMis(ts); if (!M.n || M.by.done.length === M.n) return "";
    var did = []; ts.forEach(function (t) { dcItemsOf(t).forEach(function (x) { if (x.text) did.push({ at: x.updatedAt || 0, h: "<b>" + esc(clip(noT(t.title), 40)) + "</b> " + esc(dcAiDid(x)[0]) }); }); });
    did.sort(function (a, b) { return b.at - a.at; });
    var me = M.by.me.slice().sort(tSort), f = me.filter(function (t) { return stLive(t) === "doing"; })[0] || me.filter(upFront)[0] || me[0], nx = f && nextOf(f), w = dcOpsWait();
    var h = '<div class="tk-brief dc-mt" role="group" aria-label="이 미션 한눈에">' + tbRow("🤖 AI가 한 일", did.length ? did.slice(0, 3).map(function (d) { return d.h; }).join("<br>") + (did.length > 3 ? "<br>" + muted("그 밖에 " + (did.length - 3) + "개") : "") : muted(w || "아직 기록 없음"), "tb-ai");
    h += tbRow("🙋 지금 내가 할 일", f ? "<b>" + esc(noT(f.title)) + "</b>" + (nx && nx.tx ? '<span class="tb-rest">' + richTx(nx.tx, 160) + "</span>" : "") + (me.length > 1 ? '<span class="tb-rest muted">내 차례 ' + me.length + "개 중 먼저 할 것</span>" : "") : muted(M.by.ai.length ? "지금은 없어요. AI 차례예요" : M.by.wait.length ? "지금은 없어요. 앞 일을 기다려요" : "지금은 없어요"), "tb-next");
    return h + tbRow("🖊 정할 것", M.picks.length ? '<ul class="dc-its">' + M.picks.map(function (p) { return dcItem(p, "m" + pl); }).join("") + "</ul>" : muted(w || "지금 정할 것 없음"), "tb-dec") + "</div>";
  }

  /* ---------- 💬 대본 대화 — 업무 대화와 같은 창 · 같은 저장(chat.ops = "s:<채널>|<대본>"). 묻기만, 도구 없음 ---------- */
  function dcIsSc(id) { return /^(s:[^|]+\||c:)/.test(String(id || "")); }
  function dcScOf(id) { var m = /^s:([^|]+)\|([\s\S]+)$/.exec(String(id || "")); return dcFind(id) || (m ? { id: id, kind: "script", bid: m[1], key: m[2], bname: "", title: m[2] } : null); }
  function dcChat(id) {
    var x = dcFind(id); if (!x) return; if (x.kind === "op") { openOpsChat(x.op); return; }
    if (S.chat.ops !== id) {
      if (S.chat.busy) chatBusyNote();
      else { var kept = (S.chatKept || {})["o:" + id], rec = (S.threads || []).filter(function (r) { return r.ops === id && (r.turns || []).length; })[0], n = kept || (rec ? chatFrom(rec) : { turns: [], busy: false, ctl: null, project: null, task: null }); n.ops = id; chatSwap(n); S.thOpen.past = false; }
    }
    openChat();
  }
  function dcChatCtx(id) {
    if (/^c:/.test(id)) return chChatCtx(id);
    var x = dcScOf(id), it = dcFull(x) || {};
    return ["## 지금 같이 보는 대본 — 동욱이 홈 「내가 정할 것」에서 열었다. 질문은 다른 말이 없으면 이 대본에 대한 것이다.", "- 채널: " + x.bname + " · 제목: " + x.title + " · 상태: 동욱의 확정을 기다림", it.summary ? "- 요약:\n" + String(it.summary).slice(0, 2500) : "", it.script ? "- 대본:\n" + String(it.script).slice(0, 9000) : "- 대본 글을 못 읽었다 — 내용을 지어내지 않는다.", it.todo ? "- 찍기 전에 정할 것:\n" + String(it.todo).slice(0, 1200) : "",
      "- 지킬 것: 묻고 답하는 자리다. 대본을 고쳤다 · 확정했다고 말하지 않는다. 고칠 말이 정해지면 「고칠 말:」 한두 줄로 묶어 주고, 동욱이 대화창 아래 「하고 싶은 말」 칸에 넣고 「적은 말대로 고쳐 오기」를 눌러야 맥이 고친다고 알린다. 이 대본으로 정하자고 하면 대화창 아래 「✓ 이 대본으로 정하기」를 누르고 확인하면 정해진다고 알린다. 기록 · 완료 · 마무리 부탁이면 다른 대화로 가서 다시 말하라고 하지 않는다 — 「반영할 것:」 한 줄로 묶고, 대화창 아래 「📝 기록 · 완료 요청」에서 동욱이 대상 태스크를 보고 보내면 맥이 처리한다고 알린다."].filter(Boolean).join("\n");
  }
  function dcChatHello(id) { if (/^c:/.test(id)) return chChatHello(id); var x = dcScOf(id); return '<div class="tkc-ctx ops-cctx" role="note"><p class="small muted">이 대본을 같이 보고 답해요</p><p><b>「' + esc(x.title) + '」</b></p><p class="small muted">묻기만으로는 대본이 바뀌거나 확정되지 않아요.</p></div>'; }
  function dcChatStarters() { if (/^c:/.test(S.chat.ops || "")) return chChatStarters(); return ["이 대본에서 내가 꼭 봐야 할 곳만 짚어 줘", "더 재미있게 바꿀 곳 두 군데만 골라 줘", "이 대본에서 노트나 단어장에 넣을 만한 것 3개만 「말: 뜻」으로 뽑아 줘"]; }
  function dcChatBar(box, id) {
    var x = dcFind(id), ai = S.chat.turns.some(function (t) { return t.role === "assistant" && t.content && !t.pending; }), me = S.chat.turns.some(function (t) { return t.role === "user"; });
    var rq = typeof opsReqHtml === "function" ? opsReqHtml(id) : "";   /* 📝 기록 · 완료 요청(home-ops-req.js) */
    box.hidden = false; document.getElementById("sheet").classList.toggle("ops-hand", /ops-rq-b/.test(rq));
    if (/^c:/.test(id)) { box.innerHTML = chChatBar(x) + rq; box.querySelectorAll("textarea.grow").forEach(grow); return; }
    /* 「✓ 이 대본으로 정하기」 = 채널 카드의 그 후보 확정 확인 칸으로(chPick — 예전 확정 길 그대로 · 여기서는 정하지 않는다) */
    var pk = x && dcCanScript() && !S.dcBusy[id] ? '<button type="button" class="chip" data-act="chpick" data-id="' + esc(id) + '">✓ 이 대본으로 정하기</button>' : "";
    box.innerHTML = (x ? '<div class="dc-cb"><p class="small muted">묻는 말은 대본을 바꾸지 않아요. 고칠 말이 정해졌으면 넣고, 이대로 정하려면 확인 칸으로 가요.</p><div class="chips"><button type="button" class="chip" data-act="dcfill" data-w="user"' + (me ? "" : " disabled") + '>내 마지막 말을 「하고 싶은 말」에</button><button type="button" class="chip" data-act="dcfill" data-w="assistant"' + (ai ? "" : " disabled") + ">Brainy 답을 「하고 싶은 말」에</button>" + pk + "</div></div>" : '<p class="small muted ops-ch-none">이 대본은 이미 정했거나 목록에서 빠졌어요. 묻기만 돼요.</p>') + rq;
    box.querySelectorAll("textarea.grow").forEach(grow);
  }
  function dcFill(w) {
    var id = S.chat.ops, t = S.chat.turns.filter(function (y) { return y.role === w && y.content && !y.pending; }).slice(-1)[0]; if (!t || !dcFind(id)) return;
    var old = dcTx(id).trim(), add = String(t.content).trim(), all = (old ? old + "\n" : "") + add; dcPut(id, all.slice(0, 1000));
    S.dcMsg[id] = all.length > 1000 ? { t: "1,000자까지라 뒤를 잘랐어요. 꼭 필요한 말만 남겨 주세요.", err: true } : { t: "대화에서 넣었어요. 고쳐 쓰고 「적은 말대로 고쳐 오기」를 눌러야 보내져요." };
    if (!Object.keys(S.thOpen).some(function (k) { return S.thOpen[k] && /^dc:/.test(k) && k.slice(-id.length) === id; })) S.thOpen["dc::" + id] = true;
    closeChat();
    var el = document.querySelector('textarea[data-dc="' + (window.CSS && CSS.escape ? id.replace(/["\\]/g, "\\$&") : id) + '"]'); if (el) { el.scrollIntoView({ block: "center" }); try { el.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ---------- 누름 · 쓰기 ---------- */
  function dcInput(el) {
    var id = el.getAttribute("data-dc") || el.getAttribute("data-opsn"), t = el.value; if (!id) return;
    if (el.getAttribute("data-dc")) { dcPut(id, t); grow(el); document.querySelectorAll("textarea[data-dc]").forEach(function (o) { if (o !== el && o.getAttribute("data-dc") === id) o.value = t; }); }
    var has = !!t.trim(), each = function (s, a, f) { document.querySelectorAll(s).forEach(function (b) { if (b.getAttribute(a) === id) f(b); }); };
    each('[data-act="dcedit"]', "data-id", function (b) { b.disabled = !(has && b.getAttribute("data-on") === "1"); });
    each("[data-dcfix]", "data-dcfix", function (b) { b.disabled = has || b.getAttribute("data-on") !== "1"; });
    each("[data-dcwhy]", "data-dcwhy", function (b) { b.textContent = dcWhy(t, !!el.getAttribute("data-dc")); });
  }
  function dcAct(act, t) {
    if (!/^dc|^ch(?:pick|out|outyes|outoff|outx)$/.test(act || "")) return false;
    var id = t.getAttribute("data-id") || "", k = t.getAttribute("data-k") || "", x;
    if (act === "dcopen") { x = dcFind(id); S.thOpen[k] = !foldOpen(k, false); S.dcAsk = ""; S.dcUndo = null; var o = dcOps(x); if (S.thOpen[k] && o && S.opsShown[o.id] == null) S.opsShown[o.id] = o.rev; render(); return true; }
    if (act === "dcask") { S.dcAsk = k; S.dcUndo = null; render(); var y = document.querySelector('[data-act="dcyes"]'); if (y) { y.scrollIntoView({ block: "nearest" }); y.focus({ preventScroll: true }); } return true; }
    if (act === "dcno") { S.dcAsk = ""; render(); return true; }
    if (act === "dcyes") {
      x = dcFind(id); if (!x || S.dcAsk !== k) return true;
      if (x.kind === "script") { if (dcTx(id).trim()) { S.dcAsk = ""; render(); } else dcConfirm(x); }
      else { S.dcAsk = ""; if (S.opsDraft[x.op] && String(S.opsDraft[x.op].t || "").trim()) render(); else opsSend("accept", x.op); }
      return true;
    }
    if (act === "dcedit") { dcEdit(id); return true; }
    if (act === "dcundo") { dcUndoGo(); return true; }
    if (act === "dcchat") { dcChat(id); return true; }
    if (act === "chpick") { chPick(id); return true; }
    if (act === "chout") { chOutAsk(id, t.getAttribute("data-pl")); return true; }
    if (act === "choutyes") { if (S.dcAsk === k) chOutGo(id); return true; }
    if (act === "choutoff") { chOutOff(id, t.getAttribute("data-at")); return true; }
    if (act === "choutx") { S.chOutWarn = null; render(); return true; }
    if (act === "dcfill") { dcFill(t.getAttribute("data-w")); return true; }
    return false;
  }
