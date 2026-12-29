  /* ---------- 🎬 채널마다 하나 「이번에 찍을 대본 정하기」 (2026-12-28 동욱 「그 채널마다 어떤 대본 적을지 그거 자체가 하나의 태스크로 진행하면 돼 … 바로 이 안에서도 정할 수 있게 그 내용들이 정리가 될 수 있게」) ----------
     셈 · 묶기는 HFIRST.chans 한 곳. 후보의 글(무슨 영상 · 준비할 것 · 까닭)은 대본 원본에서 뽑은 것만(HFIRST.cand).
     추천은 채널 설정(ct.set/<채널>.scriptRec { key, why } — pick 은 콘텐츠 기획의 키워드 고르기라 쓰지 않는다)에 적힌 것만 — 없으면 추천 없이 후보만 보인다. 추천은 정한 것이 아니다.
     정하기는 예전 대본 확정 그대로(dcask → dcyes → dcConfirm). 다른 후보의 상태는 안 바뀐다.
     「후보 말고 다른 것으로 정하기」(2026-12-29) = ct.set/<채널>.scriptOut { at, by, note, keys } 한 칸 — 그때 본 후보 묶음만 닫는다.
     확인 칸을 열 때 본 것(후보 묶음 · 이미 있던 결정 · 확정 대본)을 S.chOutSeen 에 적고, 저장은 서버 최신이 그대로일 때만(충돌로 다시 읽어도 같은 검사) — 다른 창에서 이미 정한 것을 덮지 않는다.
     후보는 지우거나 보관하지 않고 「다음 편 후보」로 남는다 · 새 후보가 오거나 되돌리면 다시 뜬다(HFIRST.outOf) · 대화는 이 칸을 쓰지 않는다(누르고 확인해야 적힘). */
  function chKey(x, pl) { return "ch:" + pl + ":" + x.id; }
  function chPrep(c, n) {
    return c.prep.length ? '<ul class="dc-l">' + c.prep.slice(0, n).map(function (l) { return "<li>" + esc(clip(l, 110)) + "</li>"; }).join("") + "</ul>" + (c.prep.length > n ? '<span class="small muted">그 밖에 ' + (c.prep.length - n) + "개</span>" : "") : "";
  }
  function chDl(x, why) {
    var it = dcFull(x), st = (S.hfSum[x.bid] || {}).st, c = HFIRST.cand(it), no = '<span class="muted">' + (st === "load" ? "대본을 읽는 중…" : st === "err" ? "대본을 못 읽었어요" : "대본에 안 적혀 있어요") + "</span>";
    return '<dl class="hf-dl">' + hfRow("무슨 영상", c.one ? esc(clip(c.one, 230)) : no) + hfRow("준비할 것", chPrep(c, 3) || no) +
      (why ? hfRow("추천 이유", esc(why)) : c.why ? hfRow("만든 까닭", esc(clip(c.why, 170))) : c.get ? hfRow("보는 사람이 얻는 것", esc(clip(c.get, 170))) : "") + "</dl>";
  }
  /* 후보 한 편의 속 */
  function chBody(x, pl, why) {
    var it = dcFull(x), E = dcEdits(x), can = dcCanScript(), busy = S.dcBusy[x.id], mine = E.open && E.open.params && E.open.params.rec === x.key, t = dcTx(x.id).trim(), k = chKey(x, pl), pk = dcKey(x, pl), on = foldOpen(pk, false), b = HFIRST.cand(it).steps, sk = "hfsum:" + x.id, so = foldOpen(sk, false);
    var h = chDl(x, why) + (x.op ? '<p class="small muted">정하면 멈춰 있는 「' + esc(x.opTitle) + "」도 이 대본에 맞춰 이어갈 수 있어요.</p>" : "");
    if (S.dcAsk === k) h += dcAskBox(k, x.id, "「" + esc(x.title) + "」 대본으로 찍기 → 촬영할 목록에 올라가요.", "촬영 날짜 · 게시 · 비용은 정해지지 않아요. 다른 후보는 그대로 남아요.", busy);
    var ok = can && it && !mine && !busy;
    h += '<div class="hf-acts">' + (S.dcAsk === k ? "" : '<button type="button" class="btn primary" data-act="dcask" data-k="' + esc(k) + '" data-dcfix="' + esc(x.id) + '" data-on="' + (ok ? 1 : 0) + '"' + (ok && !t ? "" : " disabled") + ">✓ 이 대본으로 정하기</button>") +
      '<button type="button" class="btn" data-act="dcopen" data-k="' + esc(pk) + '" data-id="' + esc(x.id) + '" aria-expanded="' + on + '">' + (on ? "대본 접기 ▴" : "대본 읽기 · 고치기 ▾") + "</button>" +
      (b.length ? '<button type="button" class="btn" data-act="hfsum" data-k="' + esc(sk) + '" aria-expanded="' + so + '">' + (so ? "줄거리 접기" : "줄거리 보기") + "</button>" : "") + ttOpen(hfHref(x), "대본 앱", "quiet") + "</div>";
    if (t) h += '<p class="small muted">적어 둔 말이 있어요. 「대본 읽기 · 고치기」에서 먼저 보내거나 지우면 정할 수 있어요.</p>';
    if (so && b.length) h += '<ol class="hf-sum small">' + b.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>";
    return h + (on ? dcPanel(x, pl) : dcMsgHtml(x.id));
  }
  function chFold(x, pl) { var c = HFIRST.cand(dcFull(x)); return '<li class="ch-c">' + foldHtml("chc:" + pl + ":" + x.id, '<span class="ch-ht">' + esc(x.title) + (c.one ? '<span class="small muted ch-one">' + esc(clip(c.one, 80)) + "</span>" : "") + "</span>", chBody(x, pl, ""), { flat: true }) + "</li>"; }
  function chCard(c, pl) {
    var p = c.pick, top = p ? c.items[0] : null, rest = p ? c.items.slice(1) : c.items, k = chKey(c, pl), mk = "chm:" + pl + ":" + c.bid, lis = function () { return '<ul class="hf-its ch-l">' + rest.map(function (x) { return chFold(x, pl); }).join("") + "</ul>"; };
    var h = '<p class="small hf-from">채널 <b>' + esc(c.bname) + '</b> · 영상 대본</p><' + (pl ? 'h4 class="hf-iq"' : 'p class="hf-q"') + ">이번에 찍을 대본 정하기</" + (pl ? "h4" : "p") + ">";
    h += '<dl class="hf-dl fr-dl">' + hfRow("끝나면", "이번에 찍을 영상 한 편이 정해져요") + hfRow("어디서 왔나", "대본 앱에서 컨펌을 기다리는 후보 " + c.items.length + "개") + hfRow("지금 정할 것", "<b>어느 대본으로 찍을까요?</b>") + "</dl>";
    if (top) h += '<div class="ch-top"><p class="small"><span class="pill dc-t t-me">추천</span> <span class="muted">아직 정한 것은 아니에요</span></p><p class="ch-t">' + esc(top.title) + "</p>" + chBody(top, pl, p.why) + "</div>";
    var oq = chOutKey(c, pl), oa = S.dcAsk === oq;
    h += '<div class="hf-acts"><button type="button" class="btn" data-act="ttsheet" data-k="' + esc(k) + '" data-id="' + esc(c.id) + '" aria-expanded="' + (S.ttSheet === k) + '">💬 ' + (S.ttSheet === k ? "대화 접기 ▴" : "대화로 골라 보기 ▾") + "</button>" +
      (oa ? "" : '<button type="button" class="btn quiet" data-act="chout" data-id="' + esc(c.id) + '" data-pl="' + esc(pl) + '"' + (dcCanScript() && !S.dcBusy[c.id] && chOutReady(c) ? "" : " disabled") + ">후보 말고 다른 것으로 정하기</button>") + "</div>" + (oa ? chOutBox(c, oq, pl) : "") + dcMsgHtml(c.id) + dcSheet(k);
    return h + (!rest.length ? "" : top ? foldHtml(mk, '다른 후보 <span class="num">' + rest.length + "개</span>", lis(), { flat: true }) : lis());
  }
  /* ---------- 후보 말고 다른 것으로 정하기 — 확인 칸 · 저장 · 되돌리기 ---------- */
  function chOutKey(c, pl) { return "cho:" + (pl || "") + ":" + c.bid; }
  function chOutBox(c, k, pl) {
    var n = c.items.length, busy = S.dcBusy[c.id];
    return '<div class="dc-ask ch-out" role="group" aria-label="후보 말고 다른 것으로 정하기 전 확인"><label class="dc-lb" for="cho-' + esc(k) + '"><b>무엇으로 진행하나요</b> <span class="small muted">적으면 정한 채널에 같이 보여요 · 안 적어도 돼요</span></label>' +
      '<textarea id="cho-' + esc(k) + '" class="grow dc-n" data-dc="out:' + esc(c.bid) + '" rows="2" maxlength="200" placeholder="예: 이미 만든 다른 콘텐츠로 진행">' + esc(dcTx("out:" + c.bid)) + "</textarea>" +
      "<p><b>정해지는 것</b> 이번 편은 지금 후보 " + n + "개 말고 다른 콘텐츠로 해요 — 「" + esc(c.bname) + "」이 「" + (pl === "o" ? "내가 정할 것" : "지금 정할 것") + "」에서 빠져요.</p>" +
      '<p class="small muted"><b>아직 아닌 것</b> 후보 ' + n + "개는 지우거나 보관하지 않고 「다음 편 후보」로 남아요. 새 후보가 올라오면 다시 물어봐요. 촬영 · 게시 · 태스크 완료는 정해지지 않아요.</p>" +
      '<div class="hf-acts"><button type="button" class="btn primary" data-act="choutyes" data-id="' + esc(c.id) + '" data-k="' + esc(k) + '"' + (busy ? " disabled" : "") + ">" + (busy ? "저장하는 중…" : "네, 이렇게 정할게요") + '</button><button type="button" class="btn" data-act="dcno">취소</button></div></div>';
  }
  /* 카드 단추 · 대화창 아래 칩 둘 다 여기로 — 대화에서 눌렀으면 그 카드 자리(chPick 과 같은 차례) */
  /* 확인 칸을 연 때 본 것 — 채널 설정을 읽은 판(ok)이 아니면 열지 않는다 */
  function chOutSnap(c) {
    var set = S.hfSets[c.bid] || {}, o = set.scriptOut, conf = set.confirm || {};
    return { bid: c.bid, keys: c.items.map(function (x) { return x.key; }).sort(), out: o && typeof o === "object" ? String(o.at || "") : "", conf: Object.keys(conf).filter(function (k) { return conf[k]; }).sort() };
  }
  function chOutReady(c) { return !!c && c.kind === "chan" && c.items.length && !c.unk && !c.out && !c.done.length && S.hfSetSt[c.bid] === "ok"; }
  /* 서버 최신(d)이 본 것(v)과 같은가 — 다르면 쓰지 않을 까닭을 돌려준다(dcSet 이 충돌로 다시 읽을 때마다 다시 본다) */
  function chOutCheck(d, v) {
    var conf = d.confirm || {}, o = d.scriptOut, at = o && typeof o === "object" ? String(o.at || "") : o ? "?" : "";
    if (d.inactive === true) return "그사이 다른 곳에서 이 채널을 쉬게 했어요. 새로 읽은 화면에서 다시 봐 주세요.";
    if (at !== v.out) return "그사이 다른 곳에서 이 채널을 이미 정했어요. 지금 저장된 결정을 보여 드려요.";
    if (Object.keys(conf).some(function (k) { return conf[k] && v.conf.indexOf(k) < 0; })) return "그사이 다른 곳에서 이 채널 대본을 정했어요. 새로 읽은 화면에서 다시 봐 주세요.";
    if (v.keys.some(function (k) { return (d.gone || {})["script:" + k] || (d.scArch || {})[k]; })) return "그사이 후보가 바뀌었어요. 새로 읽은 화면에서 다시 봐 주세요.";
    return "";
  }
  function chOutAsk(id, pl) {
    var c = dcFind(id), m = /^ch:([^:]*):/.exec(S.ttSheet || ""); if (!chOutReady(c)) return;
    if (pl == null) { pl = m ? m[1] : ""; if (!m) S.hfCur = { id: c.id, i: 0 }; }
    S.dcAsk = chOutKey(c, pl); S.chOutSeen = Object.assign({ k: S.dcAsk }, chOutSnap(c)); S.dcUndo = null; S.chOutWarn = null; S.dcMsg[c.id] = null;
    if (S.ttSheet) { closeChat(); if (!m && location.hash !== "#today") location.hash = "#today"; } else render();
    var e = document.getElementById("cho-" + S.dcAsk); if (e) { e.scrollIntoView({ block: "center" }); try { e.focus({ preventScroll: true }); } catch (x) {} }
  }
  function chOutGo(id) {
    var c = dcFind(id), v = S.chOutSeen; if (!c || S.dcBusy[id] || !dcCanScript()) return;
    var stop = function (t) { S.dcAsk = ""; S.chOutSeen = null; S.chOutWarn = { title: c.bname, t: t }; render(); };
    /* 화면에서 이미 달라졌으면(새로 읽은 판 · 다른 창의 결정이 들어옴) 보내지도 않는다 */
    if (!v || v.k !== S.dcAsk || v.bid !== c.bid || !chOutReady(c)) return stop("그사이 이 채널 상태가 바뀌었어요. 새로 읽은 화면에서 다시 봐 주세요.");
    var snap = chOutSnap(c); if (snap.keys.join("\n") !== v.keys.join("\n") || snap.out !== v.out || snap.conf.join("\n") !== v.conf.join("\n")) return stop("그사이 후보나 결정이 바뀌었어요. 새로 읽은 화면에서 다시 봐 주세요.");
    var note = dcTx("out:" + c.bid).trim().slice(0, 200), at = new Date().toISOString(), last = null;
    S.dcBusy[id] = "out"; S.dcMsg[id] = null; render();
    dcSet(c.bid, function (d) {
      /* 본 그대로일 때만 — 다른 창이 먼저 정했거나 후보 · 확정이 바뀌었으면 쓰지 않는다 */
      last = d; var no = chOutCheck(d, v); if (no) return no;
      d.scriptOut = { at: at, by: "home", note: note, keys: v.keys.slice() };
    }).then(function (d) { S.dcBusy[id] = ""; S.dcAsk = ""; S.chOutSeen = null; S.chOutWarn = null; dcPut("out:" + c.bid, ""); dcSetDone(c.bid, d); S.dcUndo = { bid: c.bid, out: true, title: c.bname, at: at }; render(); },
      function (e) {
        var refused = e && e.code === "refused";
        S.dcBusy[id] = ""; S.dcAsk = ""; S.chOutSeen = null;
        /* 거절이면 방금 읽은 서버 판을 그대로 보여 주고(다른 창의 결정이 바로 보이게 — 카드가 빠질 수 있어 알림은 위 줄에) · 적던 말은 남긴다 */
        if (refused) { if (last) dcSetDone(c.bid, last); var so = last && last.scriptOut; S.chOutWarn = { title: c.bname, t: e.message, note: so && typeof so === "object" ? String(so.note || "") : "" }; }
        else S.dcMsg[id] = { t: "정했는지 확인하지 못했어요. 새로고침해서 아직 남아 있으면 다시 눌러 주세요.", err: true };
        render();
      });
  }
  /* 저장하지 않은 까닭 — 첫 화면 · 업무 둘 다 「정할 것」 맨 위 줄(dcUndoBar)에 */
  function chOutWarnBar() {
    var w = S.chOutWarn; if (!w) return "";
    return '<div class="dc-done ch-warn" role="status"><span class="hf-warn">⚠ 「' + esc(clip(w.title, 40)) + "」 저장하지 않았어요. " + esc(w.t) + "</span>" + (w.note ? '<span class="small">지금 저장된 결정: ' + esc(clip(w.note, 80)) + "</span>" : "") + '<button type="button" class="btn quiet" data-act="choutx">닫기</button></div>';
  }
  /* 되돌리기 — 화면에 보인 그 결정(at 같음)일 때만 지운다 */
  function chOutDrop(at) { return function (d) { if (!d.scriptOut || d.scriptOut.at !== at) return "다른 곳에서 바뀌어서 되돌리지 않았어요."; delete d.scriptOut; }; }
  function chOutOff(id, at) {
    var c = dcFind(id); if (!c || !c.out || c.out.at !== at || S.dcBusy[id] || !dcCanScript()) return;
    S.dcBusy[id] = "off"; S.dcMsg[id] = null; S.chOutWarn = null; render();
    dcSet(c.bid, chOutDrop(at)).then(function (d) { S.dcBusy[id] = ""; if (S.dcUndo && S.dcUndo.out && S.dcUndo.bid === c.bid) S.dcUndo = null; dcSetDone(c.bid, d); render(); },
      function (e) { S.dcBusy[id] = ""; S.dcMsg[id] = { t: e && e.code === "refused" ? e.message : "되돌리지 못했어요. 연결을 확인하고 다시 눌러 주세요.", err: true }; render(); });
  }
  function chOutDone(c) {
    var o = c.out, busy = S.dcBusy[c.id], d = dcDate(o.at);
    return '<p class="small muted">✓ 이번 편은 후보 말고 다른 것으로 정한 채널' + (d ? " · " + d : "") + '</p><p class="ch-t"><span class="small">' + esc(c.bname) + "</span><br>" + (o.note ? esc(o.note) : '<span class="muted">무엇으로 하는지는 안 적었어요</span>') + "</p>" +
      '<div class="hf-acts"><button type="button" class="btn quiet" data-act="choutoff" data-id="' + esc(c.id) + '" data-at="' + esc(o.at) + '"' + (busy || !dcCanScript() ? " disabled" : "") + ">" + (busy === "off" ? "되돌리는 중…" : "되돌리기 — 후보에서 다시 고르기") + "</button></div>" + dcMsgHtml(c.id);
  }
  /* 이미 정한 채널 — 수에는 안 넣고 무엇으로 정했는지와 다음 편 후보만 */
  function chDone() {
    var L = hfChans().filter(function (c) { return c.done.length || c.out; }); if (!L.length) return "";
    return '<div class="ch-ok">' + L.map(function (c) {
      var dk = "chd:" + c.bid, nk = "chn:" + c.bid;
      return (c.out ? chOutDone(c) : '<p class="small muted">✓ 이번에 찍을 대본을 정한 채널</p>') + c.done.map(function (x) { return '<p class="ch-t"><span class="small">' + esc(c.bname) + "</span><br>" + esc(x.title) + "</p>" + foldHtml(dk + ":" + x.key, "무슨 영상 · 준비할 것", chDl(x, ""), { flat: true }) + '<div class="hf-acts">' + ttOpen(hfHref(x), "대본 앱", "quiet") + "</div>"; }).join("") +
        (c.items.length ? foldHtml(nk, '다음 편 후보 <span class="num">' + c.items.length + "개</span>", '<ul class="hf-its ch-l">' + c.items.map(function (x) { return chFold(x, "n"); }).join("") + "</ul>", { flat: true }) : "");
    }).join("") + "</div>";
  }

  /* ---------- 💬 후보를 놓고 대화 — 대본 대화와 같은 창 · 같은 저장(chat.ops = "c:<채널>"). 묻기만, 고르기는 아래 단추 → 확인 ---------- */
  function chChatCtx(id) {
    var c = dcFind(id); if (!c) return "## 지금 같이 보는 일 — 이 채널의 대본 후보를 지금 못 읽었다. 내용을 지어내지 않는다.";
    return ["## 지금 같이 보는 일 — 채널 「" + c.bname + "」 이번에 찍을 대본 정하기. 아래 후보 가운데 하나를 동욱이 고른다.", c.pick ? "- 추천(정한 것 아님): 「" + c.items[0].title + "」 — " + c.pick.why : "- 적힌 추천 없음"].concat(c.items.map(function (x, i) {
      var d = HFIRST.cand(dcFull(x)); return "### 후보 " + (i + 1) + ". " + x.title + "\n- 무슨 영상: " + (d.one || "(못 읽음)").slice(0, 400) + "\n- 준비할 것: " + (d.prep.join(" / ") || "(안 적힘)").slice(0, 600) + (d.why || d.get ? "\n- 까닭: " + (d.why || d.get).slice(0, 300) : "");
    }), ["- 지킬 것: 후보에 적힌 것만 근거로 짧게 견준다. 정했다 · 확정했다 · 고쳤다고 말하지 않는다. 하나로 모이면 그 제목을 그대로 적고, 대화창 아래 그 대본 단추를 눌러 확인하면 정해진다고 알린다. 후보 없이 마무리 · 완료 · 기록을 부탁하면 다른 대화로 가서 다시 말하라고 하지 않는다 — 「반영할 것:」 한 줄로 묶고, 대화창 아래 「📝 기록 · 완료 요청」에서 동욱이 기록할 태스크를 보고 보내면 맥이 처리한다고 알린다. 후보를 보관 · 삭제 · 건너뛰기 처리했다고 말하지 않는다(후보는 그대로 남는다). 후보 말고 다른 콘텐츠로 하겠다고 하면 정했다고 말하지 않고, 대화창 아래 「후보 말고 다른 것으로」를 누르고 확인해야 이 채널이 정해진다고 알린다."]).join("\n");
  }
  function chChatHello(id) { var c = dcFind(id); return '<div class="tkc-ctx ops-cctx" role="note"><p class="small muted">후보를 같이 놓고 답해요</p><p><b>' + esc(c ? c.bname + " · 후보 " + c.items.length + "개" : "대본 후보") + '</b></p><p class="small muted">대화만으로는 정해지지 않아요. 아래 대본 단추나 「후보 말고 다른 것으로」를 누르고 확인해야 정해져요.</p></div>'; }
  function chChatStarters() { return ["이번 주에 바로 찍을 수 있는 순서로 세 개만 골라 줘", "추천한 것과 다른 후보 하나를 견줘 줘", "준비할 것이 가장 적은 후보는 뭐야?"]; }
  function chChatBar(c) {
    if (c && c.unk) return '<p class="small muted ops-ch-none">이 채널을 이미 정했는지 아직 못 읽었어요. 묻기만 돼요.</p>';
    return !c || !c.items.length ? '<p class="small muted ops-ch-none">지금 고를 후보가 없어요. 묻기만 돼요.</p>' : '<div class="dc-cb"><p class="small muted">정했으면 누르세요. 한 번 더 확인한 뒤에 정해져요.</p><div class="chips ch-pk">' + c.items.map(function (x) { return '<button type="button" class="chip" data-act="chpick" data-id="' + esc(x.id) + '">' + esc(clip(x.title, 34)) + "</button>"; }).join("") + '<button type="button" class="chip" data-act="chout" data-id="' + esc(c.id) + '">후보 말고 다른 것으로</button></div></div>';
  }
  function chPick(id) {
    var x = dcFind(id), m = /^ch:([^:]*):/.exec(S.ttSheet || ""), pl = m ? m[1] : "", c = x && dcFind("c:" + x.bid); if (!x || !c) return;
    if (c.done.length) { pl = "n"; S.thOpen["chn:" + c.bid] = true; } else if (!m) { S.hfCur = { id: c.id, i: 0 }; }
    if (pl === "n" || !c.pick || c.pick.key !== x.key) { S.thOpen["chm:" + pl + ":" + c.bid] = true; S.thOpen["chc:" + pl + ":" + id] = true; }
    if (!dcTx(id).trim() && dcCanScript() && !S.dcBusy[id]) {   /* 정하기 단추가 켜져 있을 때와 같은 조건 */
      if (dcFull(x)) S.dcAsk = chKey(x, pl); else S.dcMsg[id] = { t: "이 대본을 아직 못 읽어서 정할 수 없어요. 대본 앱에서 확인해 주세요.", err: true };
    }
    closeChat(); if (!m && location.hash !== "#today") location.hash = "#today";
    var e = document.querySelector('[data-act="dcyes"]'); if (e) { e.scrollIntoView({ block: "center" }); e.focus({ preventScroll: true }); }
  }
