  /* ---------- 💬 업무 바로 묻기 · 정하기 (2026-12-25 동욱 「브레이혼에서 태스크 진행하는것들 막히는 부분있으면 바로 챗에서 물어보면서 또는 결정하면서 진행하도록하자 실습앱들처럼 말야」) ----------
     업무 자세히(#today/ops/<id>)의 「💬 이 업무 묻기 · 정하기」 → 공통 대화창(#sheet)을 그 업무의 대화로 연다. 여는 것만 — 보내지 않는다.
     · 대화 = 묻기. 대화 열쇠는 업무 항목(chat.ops = 항목 id · chatKeyOf "o:<id>") — 쓰던 글 · 넘길 글이 다른 업무와 섞이지 않게.
       업무 판의 태스크가 프로젝트 탭 태스크와 짝이면(learnTaskIds — 이름 열쇠 + 프로젝트) chat.task 도 그 태스크 → 「이 일 AI와 대화」에서 나눈 원래 대화를 이어 쓰고 태스크 맥락도 같이 간다.
     · 맥락은 보낼 때마다 지금 판(S.ops)에서 새로 만든다(opsChatCtx) — 막힌 이유 · 안건 · 정할 것 · 다음 걸음 · 판(rev). 판에서 빠졌으면 빠졌다고만 적는다.
     · 이 대화의 AI 는 앱 쓰기 도구를 받지 않는다(brainy-home.html sendChat) — 체크 · 기록 · 명령 보내기 · 확정 · 완료 · 발송 없음.
     · 정한 답 넘기기 = 대화창 아래 칸(#chat-ops). 업무 자세히의 「✎ 수정 지시」와 같은 쓰던 글(S.opsDraft[id]) · 같은 보내기(opsSend revise — 판 rev · 보내는 중 · 같은 판 한 번 · 이전 판 글 막기)를 그대로 쓴다.
       사람이 「업무로 보내기」를 누를 때만 맥 실행기로 간다. 확정 · 보안 허가 · 바깥 실행 · 태스크 완료는 아니다(맥이 선행 · 날짜 · 보안 · 바깥 일 막힘은 의견으로만 받아 둔다). */
  function opsChatItem(c) { c = c || S.chat; return c && c.ops && S.ops && S.ops.ok ? OPS.itemOf(S.ops, c.ops) : null; }
  /* 업무 판 항목 → 프로젝트 탭 태스크(짝이 하나로 맞을 때만) */
  function opsTaskOf(x) {
    if (!x || x.kind !== "task" || typeof taskByKey !== "function") return null;
    var t = taskByKey(x.title);
    return t && typeof learnTaskIds === "function" && learnTaskIds(t).indexOf(x.id) >= 0 ? t : null;
  }
  function openOpsChat(id) {
    var x = S.ops && S.ops.ok ? OPS.itemOf(S.ops, id) : null;
    if (!x) { S.opsMsg[id] = { t: "이 업무가 지금 판에 없어 대화를 열 수 없어요 — 「다시 받기」 뒤에 눌러 주세요.", err: true }; render(); return; }
    var t = opsTaskOf(x), tk = t ? t.key : null, cur = S.chat;
    if (S.opsShown[id] == null) S.opsShown[id] = x.rev;
    if (cur.ops === id || (tk && cur.task && tkey(cur.task) === tk && !cur.ops)) {   /* 이미 이 업무(또는 짝 태스크) 대화 — 그대로 이어서 */
      cur.ops = id; if (tk) cur.task = tk; if (!cur.project) cur.project = t ? t.proj || null : x.project || null;
    } else if (cur.busy) chatBusyNote();
    else {
      var kept = (S.chatKept || {})["o:" + id];
      /* 지난 대화 — 이 업무로 연 것 먼저, 없으면 짝 태스크의 원래 대화(다른 업무에 묶이지 않은 것만) */
      var rec = (S.threads || []).filter(function (r) { return (r.turns || []).length && r.ops === id; })[0]
        || (tk ? (S.threads || []).filter(function (r) { return (r.turns || []).length && r.task && tkey(r.task) === tk && (!r.ops || r.ops === id); })[0] : null);
      var useKept = kept && (!rec || (kept.id === rec.id ? String(kept.savedAt || "") >= String(rec.updatedAt || "") : !kept.id));
      var next = useKept ? kept : rec ? chatFrom(rec) : { turns: [], busy: false, ctl: null, project: null, task: null };
      next.ops = id; if (tk) next.task = tk;
      if (!next.project) next.project = t ? t.proj || null : x.project || null;
      chatSwap(next); S.thOpen.past = false;
    }
    openChat();
  }
  /* 맥락 한 덩이 — chatRules 가 데이터 앞에 붙인다. 화면 결재서와 같은 값(맥이 올린 글을 다듬기만 · 지어내지 않음) */
  function opsChatCtx(id) {
    if (dcIsSc(id)) return dcChatCtx(id);
    var x = S.ops && S.ops.ok ? OPS.itemOf(S.ops, id) : null, L = [];
    L.push("## 지금 같이 보는 업무 — 동욱이 홈 「업무」 자세히에서 「이 업무 묻기 · 정하기」로 열었다. 아래는 맥 업무 판의 지금 값이고, 질문은 다른 말이 없으면 이 업무에 대한 것이다.");
    if (!x) { L.push("- 이 업무(항목 " + id + ")는 지금 업무 판에 없다 — 끝났거나 판에서 빠졌다. 지난 대화만 보고 답하고, 업무로 넘길 수 없다고 알린다."); return L.join("\n"); }
    var E = OPS_EASY, st = OPS.STATES[x.state], sp = E.step(x.step), rs = E.reason(x.reason), nx = E.next(x.next), LN = OPSL.lane(x), F = x.flow, CX = x.context;
    L.push("- 업무: " + opsTitle(x) + " (" + OPS.KINDS[x.kind] + (x.project ? " · " + x.project : "") + (x.mission ? " · 미션 " + x.mission : "") + ") · 상태 " + st.label + " · 판 " + (x.rev || "-"));
    var pur = E.purpose(x.goal); if (pur) L.push("- 목적: " + pur);
    if (sp.head || x.step) L.push("- 지금 안건(단계): " + (sp.head || x.step));
    if (x.state === "blocked" || x.state === "error" || x.state === "waiting") L.push("- " + (x.state === "error" ? "멈춘 이유" : x.state === "waiting" ? "기다리는 것" : "막힌 이유") + ": " + (rs.text || x.reason || "(맥이 이유를 적지 않음)"));
    else if (x.reason) L.push("- 안내: " + (rs.text || x.reason));
    if (F && (F.why || F.next)) L.push("- 맥이 정한 흐름(" + ({ ready: "진행 가능", wait: "조건 대기", security: "보안 결정", direction: "방향 결정", human: "직접 할 일", done: "끝남" }[F.kind] || F.kind) + "): " + [F.why, F.next ? "다음 — " + F.next : "", F.needs.length ? "선행 — " + F.needs.join(", ") : ""].filter(Boolean).join(" · "));
    if (LN.picks.length) L.push("- 동욱이 정할 것:\n" + LN.picks.slice(0, 6).map(function (p) { return "  - " + p; }).join("\n"));
    if (LN.qs.length) L.push("- 답할 질문:\n" + LN.qs.slice(0, 4).map(function (q) { return "  - " + q; }).join("\n"));
    if (x.summary) L.push("- 준비된 자료 요약: " + x.summary);
    if (nx.raw || x.next) L.push("- 다음 걸음: " + (nx.raw || x.next));
    if (CX) { if (CX.why) L.push("- 왜 하는 일: " + CX.why); if (CX.done.length) L.push("- 이미 끝낸 것: " + CX.done.join(" · ")); if (CX.log.length) L.push("- 최근 기록: " + CX.log.join(" · ")); }
    if (x.text) L.push("- 맥이 만든 자료 앞부분:\n" + x.text.slice(0, 3000) + (x.text.length > 3000 ? "\n  … (뒤는 앱 「자료 원문」)" : ""));
    L.push("- 지킬 것: 이 대화는 묻고 같이 정하는 자리다. 앱 · 볼트에 쓰거나 맥에 명령을 보내지 않고, 확정 · 태스크 완료 · 발송 · 결제 · 보안 허가 · 바깥 실행을 했다고 말하지 않는다. 동욱이 정하면 정한 내용을 한두 줄 「정한 것:」으로 묶어 주고, 앱 대화창 아래 「업무로 넘기기」를 눌러야 맥이 이어서 진행한다고 알린다. 기록 · 체크 · 완료 · 마무리 부탁이면 다른 대화로 가서 다시 말하라고 하지 않는다 — 「반영할 것:」 한 줄로 묶고, 대화창 아래 「📝 기록 · 완료 요청」에서 동욱이 대상 태스크를 보고 보내면 맥이 처리한다고 알린다(보내기 전엔 반영 · 완료했다고 말하지 않는다). 보안 · 방향은 동욱이 정한다 — 선택지와 추천 · 이유만.");
    return L.join("\n");
  }
  /* 빈 대화일 때 보여 줄 「연결된 맥락」 — 막힌 이유 · 안건 · 정할 것 · 다음 걸음(보내기는 동욱) */
  function opsChatHello(id) {
    if (dcIsSc(id)) return dcChatHello(id);
    var x = S.ops && S.ops.ok ? OPS.itemOf(S.ops, id) : null;
    if (!x) return '<p class="small muted">이 업무가 지금 업무 판에 없어요 — 끝났거나 판에서 빠졌어요. 묻기만 할 수 있어요.</p>';
    var E = OPS_EASY, sp = E.step(x.step), rs = E.reason(x.reason), nx = E.next(x.next), LN = OPSL.lane(x), F = x.flow, t = opsTaskOf(x);
    var row = function (a, b) { return "<dt>" + a + "</dt><dd>" + b + "</dd>"; }, cut = function (s, n) { return esc(clip(String(s || ""), n)); };
    var stop = x.state === "blocked" ? "막힌 이유" : x.state === "error" ? "멈춘 이유" : x.state === "waiting" ? "기다리는 것" : "";
    var h = '<div class="tkc-ctx ops-cctx" role="note" aria-label="이 대화에 연결된 업무 맥락"><p class="small muted">이 대화에 연결된 업무 — 보낼 때마다 지금 판으로 같이 가요</p><dl>' +
      row("업무", esc(opsTitle(x)) + " " + opsPill(x.state)) +
      (x.project ? row("프로젝트", esc(x.project) + (x.mission ? ' <span class="muted">· 미션 ' + esc(x.mission) + "</span>" : "")) : "") +
      (sp.head || x.step ? row("안건", cut(sp.head || x.step, 140)) : "") +
      (stop ? row(stop, cut(rs.text || x.reason || "맥이 이유를 적지 않았어요", 160)) : "") +
      (F && F.why && !stop ? row("지금 흐름", cut(F.why, 140)) : "") +
      (LN.picks.length ? row("정할 것", LN.picks.slice(0, 3).map(function (p) { return cut(p, 90); }).join("<br>")) : "") +
      (LN.qs.length && !LN.picks.length ? row("답할 질문", LN.qs.slice(0, 2).map(function (q) { return cut(q, 90); }).join("<br>")) : "") +
      ((F && F.next) || nx.raw || x.next ? row("다음 걸음", cut((F && F.next) || nx.raw || x.next, 140)) : "") +
      "</dl>" + (t ? '<p class="small muted">프로젝트 탭 「이 일 AI와 대화」와 같은 대화예요 — 그동안 나눈 말이 이어져요.</p>' : "") +
      '<p class="small muted">묻기만으로는 업무가 바뀌지 않아요. 정한 답은 아래 「📤 정한 답 업무로 넘기기」에서 보낼 때만 맥이 이어서 진행해요. 기록 · 완료를 부탁하면 아래 「📝 기록 · 완료 요청」 칸이 채워져요 — 보고 보낼 때만 반영돼요.</p></div>';
    return h;
  }
  function opsChatStarters(x) {
    if (dcIsSc(S.chat.ops)) return dcChatStarters();
    var st = x && x.state;
    return st === "blocked" || st === "error" ? ["왜 막혔고 내가 뭘 정하거나 하면 풀려?", "푸는 방법을 두세 개로 비교해 줘", "추천하는 방법 하나와 이유, 다음 걸음만 짧게"]
      : st === "review" ? ["이 자료에서 내가 꼭 봐야 할 것만 짚어 줘", "고칠 점이 있다면 무엇인지 짧게", "확정해도 되는지 판단 근거를 정리해 줘"]
      : ["지금 이 업무 어디까지 왔고 다음은 뭐야?", "내가 정해야 할 게 있으면 선택지로 보여 줘", "막힐 만한 곳을 미리 짚어 줘"];
  }
  /* 대화창 아래 「📤 정한 답 업무로 넘기기」 칸 — 업무 대화일 때만. 쓰는 중(초점)이면 다시 그리지 않는다(글 · 커서 지키기) */
  function opsChatBar() {
    var box = document.getElementById("chat-ops"), sh = document.getElementById("sheet"); if (!box) return;
    var c = S.chat, id = c && c.ops;
    if (!id || sh.hidden) { sh.classList.remove("ops-hand"); if (!sh.hidden && c && c.team && typeof teamChatBar === "function") { teamChatBar(box); return; } if (!box.hidden) { box.hidden = true; box.innerHTML = ""; } return; }   /* 부서 · 팀 대화 — 늘 보이는 스킬 바꾸기 · 마무리 줄(home-talkopen.js) */
    var a = document.activeElement; if (a && box.contains(a) && (a.tagName === "TEXTAREA" || a.tagName === "INPUT")) { S.pendingRender = true; return; }   /* 📝 기록 · 완료 요청의 태스크 고르기 칸도 같다 */
    if (dcIsSc(id)) { sh.classList.remove("ops-hand"); dcChatBar(box, id); return; }
    var x = opsChatItem(c), now = Date.now();
    box.hidden = false;
    if (!x) { sh.classList.remove("ops-hand"); box.innerHTML = '<p class="small muted ops-ch-none">이 대화의 업무가 지금 판에 없어 넘길 수 없어요 — 묻기만 돼요.</p>'; return; }
    var rq = typeof opsReqHtml === "function" ? opsReqHtml(id) : "";   /* 📝 기록 · 완료 요청(home-ops-req.js) — 넘기기와 다른 길. 둘 중 하나만 편다 */
    var can = opsCanWrite(), shown = S.opsShown[x.id], stale = shown != null && shown !== x.rev, busy = S.opsBusy[x.id];
    var has = opsChatHas(x.id), open = opsChatIsOpen(x.id);
    var lastAi = c.turns.filter(function (t) { return t.role === "assistant" && t.content && !t.pending; }).slice(-1)[0];
    /* 펴면 「넘기기 보기」(sheet.ops-hand) — 작은 폰(home-ops.css)에선 입력 칸 · 답할 AI 줄을 접고 이 칸이 남은 높이를 쓴다. 머리 단추가 두 보기를 오간다 */
    sh.classList.toggle("ops-hand", open || /ops-rq-b/.test(rq));
    var head = '<button type="button" class="ops-ch-h" data-act="opschbar" aria-expanded="' + open + '" aria-controls="ops-ch-b"><span class="ops-ch-l">📤 정한 답 업무로 넘기기' + (has ? ' <span class="small">· 쓴 글 있음</span>' : "") + '</span><span class="small muted ops-ch-st">' + opsPill(x.state) + ' <span class="ops-ch-tt">' + esc(clip(opsTitle(x), 40)) + '</span></span><span class="small ops-ch-tg">' + (open ? "접고 묻기 ▾" : "펴기 ▴") + "</span></button>";
    if (!open) { box.innerHTML = head + rq; box.querySelectorAll("textarea.grow").forEach(grow); return; }
    var body = "";
    if (x.state === "accepted") body += '<p class="small muted">확정한 결과라 더 넘기지 않아요 — 다음 단계가 생기면 그때 넘겨요.</p>';
    else {
      if (stale) body += '<p class="small ops-old">이 업무의 판이 바뀌었어요(' + esc(shown || "-") + " → " + esc(x.rev || "-") + ') — 새 판을 보고 맞는지 확인한 뒤 넘겨요. <button type="button" class="btn quiet ops-btn" data-act="opsseen" data-id="' + esc(x.id) + '">새 판으로 보기</button></p>';
      else if (lastAi && lastAi.orev && lastAi.orev !== x.rev) body += '<p class="small ops-old">마지막 답은 판 ' + esc(lastAi.orev) + " 기준이에요 — 지금 판(" + esc(x.rev || "-") + ")에서 한 번 더 물어보고 넘기면 안전해요. 그대로 넣으면 「지금 판에 쓰기」로 확인한 뒤에만 보낼 수 있어요.</p>";
      else if (lastAi && !lastAi.orev) body += '<p class="small ops-old">마지막 답은 업무 판을 보기 전(이 일 대화 · 예전 대화)에 나온 답이에요 — 넣으면 「지금 판에 쓰기」로 확인한 뒤에만 보낼 수 있어요.</p>';
      if (!OPS.scriptGate(x)) body += '<div class="chips ops-ch-fill" role="group" aria-label="넘길 글 채우기 — 칸에 넣기만">' +
        '<button type="button" class="chip" data-act="opschfill" data-w="me" data-id="' + esc(x.id) + '">내 마지막 말 넣기</button>' +
        '<button type="button" class="chip" data-act="opschfill" data-w="ai" data-id="' + esc(x.id) + '"' + (lastAi ? "" : " disabled") + ">Brainy 마지막 답 넣기</button></div>";
      body += opsReviseBox(x, can, stale, busy, now, { fid: "ops-cn-", label: "정한 답 · 지시", hint: "맥에 갈 글 그대로예요 — 고쳐서 보내요", btn: "업무로 보내기" });
      if (!OPS.scriptGate(x)) body += '<p class="small muted ops-ch-note">보내면 업무 자세히의 「✎ 수정 지시」와 같은 길로 맥에 가요(판 ' + esc(x.rev || "-") + "). 확정 · 태스크 완료 · 발송 · 보안 허가가 아니에요 — 선행 · 날짜 · 보안 · 바깥 일 대기는 의견으로 받아 두고 풀리면 반영해요.</p>";
      var why = opsWhy(x, now, stale); if (why) body += '<p class="small muted ops-why">' + esc(why) + "</p>";
    }
    body += opsMsgHtml(x.id) + opsCmdLines(OPS.cmdsFor(opsCmdsAll(), x.id, false), 2, now) + '<p class="small"><a href="' + esc(opsHref(x.id)) + '" data-act="opschgo" data-id="' + esc(x.id) + '">업무 자세히 열기 →</a></p>';
    box.innerHTML = head + '<div class="ops-ch-b" id="ops-ch-b">' + body + "</div>" + rq;
    box.querySelectorAll("textarea.grow").forEach(grow);
  }
  var OPS_CH_NOREV = "판 기록 없음";   /* 판이 적히지 않은 말 · 답(업무 대화 전 · 예전 저장분)에서 넣은 글의 판 — 지금 판과 늘 달라 확인을 거친다 */
  function opsChatHas(id) { var d = S.opsDraft[id]; return !!(d && String(d.t || "").trim()); }
  /* 넘기기 칸 펼침 — 직접 접고 편 것이 먼저, 아니면 쓴 글이 있을 때만 펼친다(폰에서 대화 칸을 덜 가리게) */
  function opsChatIsOpen(id) { return S.opsChatOpen === true || (S.opsChatOpen !== false && opsChatHas(id)); }
  /* 쓰던 글 뒤에 잇기 — 대화창 넘기기 칸(opsChatFill)과 톡방(home-pwdock.js BR_ROOM.hand)이 같이 쓴다. 보내지 않는다 */
  function opsDraftAdd(x, add, srev) {
    var id = x.id, cur = S.opsDraft[id] && S.opsDraft[id].t ? String(S.opsDraft[id].t).replace(/\s+$/, "") : "";
    /* 넣는 말 · 답이 본 판 — 지금 판이 아니면(판이 기록 안 된 예전 · 이 일 대화 포함) 쓰던 글을 그 판으로 적어 「지금 판에 쓰기」 확인 전엔 못 보내게(지금 판으로 자동 취급 금지) */
    var wasOld = OPS.draftOld(S.opsDraft[id], x);
    opsDraftPut(id, (cur ? cur + "\n" + add : add).slice(0, OPS.LIM.note), x.rev);
    if (!wasOld && srev !== x.rev && S.opsDraft[id]) { S.opsDraft[id].rev = srev; lsPut("brainy-ops-draft", S.opsDraft); }
    opsDraftSync(id, null);   /* 뒤에 열린 업무 자세히 수정 지시 칸도 같은 글 */
    S.opsMsg[id] = (cur ? cur.length : 0) + add.length + 1 > OPS.LIM.note ? { t: "넘길 글은 " + OPS.LIM.note + "자까지라 뒤를 잘랐어요 — 꼭 필요한 줄만 남겨 주세요.", err: true } : null;
  }
  /* 칸에 채우기 — 쓰던 글은 덮지 않고 뒤에 잇는다(2000자까지). 보내지 않는다 */
  function opsChatFill(id, w) {
    var x = S.ops && S.ops.ok ? OPS.itemOf(S.ops, id) : null; if (!x || S.chat.ops !== id) return;
    var src = S.chat.turns.filter(function (t) { return t.role === (w === "ai" ? "assistant" : "user") && t.content && !t.pending && !/^\/(compact|compat|clear|new|reset)\b/i.test(t.content); }).slice(-1)[0];
    if (!src) { S.opsMsg[id] = { t: w === "ai" ? "아직 Brainy 답이 없어요." : "아직 이 대화에서 한 말이 없어요.", err: true }; opsChatBar(); return; }
    opsDraftAdd(x, (w === "ai" ? "Brainy와 정한 것: " : "정한 것: ") + String(src.content).trim(), src.orev || OPS_CH_NOREV);
    S.opsChatOpen = true;
    /* 놓고 다시 그린 뒤 초점을 칸 끝으로 돌려준다(넣은 글이 화면에 · 이어 쓰기) */
    opsChatBlur(null);
    opsChatBar();
    var ta = document.getElementById("ops-cn-" + id); if (ta && !ta.disabled) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  }
  /* 대화창 넘기기 칸 안에서 누른 단추면(t 없으면 늘) 그 칸의 초점을 놓는다 — 칸에 초점이 있으면 쓰는 중으로 보고 다시 그리지 않기 때문(아이폰은 단추를 눌러도 초점이 칸에 남기도 한다) */
  function opsChatBlur(t) {
    var box = document.getElementById("chat-ops"), a = document.activeElement;
    if (!box || (t && !box.contains(t))) return;
    if (a && a.blur && a !== t && box.contains(a)) a.blur();
  }
  function opsChatAct(act, t) {
    if (act === "opschat") { openOpsChat(t.getAttribute("data-id") || ""); return true; }
    if (typeof opsReqAct === "function" && opsReqAct(act, t)) return true;   /* 📝 기록 · 완료 요청(home-ops-req.js) */
    if (act === "opschbar") { S.opsChatOpen = !opsChatIsOpen(S.chat.ops); if (S.opsChatOpen && S.opsRq && S.opsRq[S.chat.ops] && S.opsRq[S.chat.ops].open) rqPut(S.chat.ops, { open: null }); opsChatBar(); return true; }
    if (act === "opschfill") { opsChatFill(t.getAttribute("data-id") || "", t.getAttribute("data-w")); return true; }
    if (act === "opschgo") { if (!opsWide()) closeChat(); return false; }   /* 링크 그대로 따라가게(주소 → 그 업무 자세히) · 폰은 대화창이 덮으니 닫고, 컴퓨터는 옆 칸이라 둔다 */
    return false;
  }
