  /* ---------- 🎬 채널마다 하나 「이번에 찍을 대본 정하기」 (2026-12-28 동욱 「그 채널마다 어떤 대본 적을지 그거 자체가 하나의 태스크로 진행하면 돼 … 바로 이 안에서도 정할 수 있게 그 내용들이 정리가 될 수 있게」) ----------
     셈 · 묶기는 HFIRST.chans 한 곳. 후보의 글(무슨 영상 · 준비할 것 · 까닭)은 대본 원본에서 뽑은 것만(HFIRST.cand).
     추천은 채널 설정(ct.set/<채널>.scriptRec { key, why } — pick 은 콘텐츠 기획의 키워드 고르기라 쓰지 않는다)에 적힌 것만 — 없으면 추천 없이 후보만 보인다. 추천은 정한 것이 아니다.
     정하기는 예전 대본 확정 그대로(dcask → dcyes → dcConfirm). 다른 후보의 상태는 안 바뀐다. */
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
    h += '<div class="hf-acts"><button type="button" class="btn" data-act="ttsheet" data-k="' + esc(k) + '" data-id="' + esc(c.id) + '" aria-expanded="' + (S.ttSheet === k) + '">💬 ' + (S.ttSheet === k ? "대화 접기 ▴" : "대화로 골라 보기 ▾") + "</button></div>" + dcSheet(k);
    return h + (!rest.length ? "" : top ? foldHtml(mk, '다른 후보 <span class="num">' + rest.length + "개</span>", lis(), { flat: true }) : lis());
  }
  /* 이미 정한 채널 — 수에는 안 넣고 무엇으로 정했는지와 다음 편 후보만 */
  function chDone() {
    var L = hfChans().filter(function (c) { return c.done.length; }); if (!L.length) return "";
    return '<div class="ch-ok">' + L.map(function (c) {
      var dk = "chd:" + c.bid, nk = "chn:" + c.bid;
      return '<p class="small muted">✓ 이번에 찍을 대본을 정한 채널</p>' + c.done.map(function (x) { return '<p class="ch-t"><span class="small">' + esc(c.bname) + "</span><br>" + esc(x.title) + "</p>" + foldHtml(dk + ":" + x.key, "무슨 영상 · 준비할 것", chDl(x, ""), { flat: true }) + '<div class="hf-acts">' + ttOpen(hfHref(x), "대본 앱", "quiet") + "</div>"; }).join("") +
        (c.items.length ? foldHtml(nk, '다음 편 후보 <span class="num">' + c.items.length + "개</span>", '<ul class="hf-its ch-l">' + c.items.map(function (x) { return chFold(x, "n"); }).join("") + "</ul>", { flat: true }) : "");
    }).join("") + "</div>";
  }

  /* ---------- 💬 후보를 놓고 대화 — 대본 대화와 같은 창 · 같은 저장(chat.ops = "c:<채널>"). 묻기만, 고르기는 아래 단추 → 확인 ---------- */
  function chChatCtx(id) {
    var c = dcFind(id); if (!c) return "## 지금 같이 보는 일 — 이 채널의 대본 후보를 지금 못 읽었다. 내용을 지어내지 않는다.";
    return ["## 지금 같이 보는 일 — 채널 「" + c.bname + "」 이번에 찍을 대본 정하기. 아래 후보 가운데 하나를 동욱이 고른다.", c.pick ? "- 추천(정한 것 아님): 「" + c.items[0].title + "」 — " + c.pick.why : "- 적힌 추천 없음"].concat(c.items.map(function (x, i) {
      var d = HFIRST.cand(dcFull(x)); return "### 후보 " + (i + 1) + ". " + x.title + "\n- 무슨 영상: " + (d.one || "(못 읽음)").slice(0, 400) + "\n- 준비할 것: " + (d.prep.join(" / ") || "(안 적힘)").slice(0, 600) + (d.why || d.get ? "\n- 까닭: " + (d.why || d.get).slice(0, 300) : "");
    }), ["- 지킬 것: 후보에 적힌 것만 근거로 짧게 견준다. 정했다 · 확정했다 · 고쳤다고 말하지 않는다. 하나로 모이면 그 제목을 그대로 적고, 대화창 아래 그 대본 단추를 눌러 확인하면 정해진다고 알린다. 후보 없이 마무리 · 완료 · 기록을 부탁하면 다른 대화로 가서 다시 말하라고 하지 않는다 — 「반영할 것:」 한 줄로 묶고, 대화창 아래 「📝 기록 · 완료 요청」에서 동욱이 기록할 태스크를 보고 보내면 맥이 처리한다고 알린다. 후보를 보관 · 삭제 · 건너뛰기 처리했다고 말하지 않는다(후보는 그대로 남는다)."]).join("\n");
  }
  function chChatHello(id) { var c = dcFind(id); return '<div class="tkc-ctx ops-cctx" role="note"><p class="small muted">후보를 같이 놓고 답해요</p><p><b>' + esc(c ? c.bname + " · 후보 " + c.items.length + "개" : "대본 후보") + '</b></p><p class="small muted">대화만으로는 정해지지 않아요. 아래 대본 단추를 누르고 확인해야 정해져요.</p></div>'; }
  function chChatStarters() { return ["이번 주에 바로 찍을 수 있는 순서로 세 개만 골라 줘", "추천한 것과 다른 후보 하나를 견줘 줘", "준비할 것이 가장 적은 후보는 뭐야?"]; }
  function chChatBar(c) {
    return !c || !c.items.length ? '<p class="small muted ops-ch-none">지금 고를 후보가 없어요. 묻기만 돼요.</p>' : '<div class="dc-cb"><p class="small muted">정했으면 누르세요. 한 번 더 확인한 뒤에 정해져요.</p><div class="chips ch-pk">' + c.items.map(function (x) { return '<button type="button" class="chip" data-act="chpick" data-id="' + esc(x.id) + '">' + esc(clip(x.title, 34)) + "</button>"; }).join("") + "</div></div>";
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
