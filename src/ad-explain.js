  /* ---------- 🔎 개념 더 설명 — 작업실 오른쪽 「교과서」 칸 안 (2026-12-11 동욱 「교과서 칸에서 더 개념을 설명해줘 하는 칸을 만들고 지정된 칸안에서 학습칸으로 넘기게」) ----------
     · 개념 칩(이 과 글에 나오는 용어) 또는 직접 쓴 말 → 맥 Brainy가 쉬운 설명을 이 칸 안에 답한다 (같이 하기 대화에 섞지 않음).
     · 답마다 「📒 학습 앱으로 넘기기 · 고쳐서」 → 참고서 공용 창(TB.sheet — 고른 글 보내기와 같은 창)에서 고친 뒤 러닝 노트 「체화」로.
     · 묻고 답한 것은 ad.talk/_ex-<과> 한 문서 — 다른 기기에서도 같다(앱 규칙 「만들 때」 22). 답 못 받은 물음은 2분 뒤 「다시 묻기」. */
  var EX = {}, EX_SM = null, EX_RUN = {}, EX_SAY = {};
  var EX_MAX = 20, EX_LOST = 120000, EX_PAST = 3;
  function exConcepts(t) {
    var b = t.book || {}, txt = [b.glance || "", b.more || "", (b.memo || []).join(" "), name(t)].join(" ");
    return (PLAN.glossary || []).map(function (g) { return g.term; }).filter(function (w) { return w && txt.indexOf(w) >= 0; }).slice(0, 8);
  }
  function exItems(id) { return ((EX[id] || {}).items || []).slice(-EX_MAX); }
  function exLost(x) { return x.wait && !EX_RUN[x.at] && Date.now() - (Date.parse(x.at) || 0) > EX_LOST; }
  function exSplit(a) {   // 답 = 설명 + 「용어 풀이」 아래 「- 용어 — 뜻」 줄 (2026-12-11 동욱 「교과서 칸등은 다 용어 풀이」)
    var L = String(a || "").split("\n"), k = L.findIndex(function (l) { return /^\s*(?:#+\s*)?\**\s*(?:📖)?\s*용어\s*풀이\s*\**\s*[:：]?\s*\**\s*$/.test(l); });
    if (k < 0) return { body: String(a || ""), terms: [] };
    return { body: L.slice(0, k).join("\n"), terms: L.slice(k + 1).map(function (l) { return LN.cardOf(l); }).filter(function (c) { return c && c.t && c.d; }).slice(0, 8) };
  }
  function exAnswer(a, id) {   // 설명 = explain-rich.js (표 · 흐름 · 목록 · 숫자 · 막대 · 이 과 캡처 · 출처)
    return adRich(exSplit(a).body, taskBy(id));
  }
  function exDraft(x) {   // 학습 노트 초안 — 그림 블록 표시(```) · 표 구분 줄은 빼고 「제목 :: 설명」은 「제목 — 설명」으로
    var L = String(exSplit(x.a).body || "").split("\n").filter(function (l) { return !/^\s*```/.test(l) && !/^\s*\|?[\s:|-]+\|?\s*$/.test(l); })
      .map(function (l) { return l.trim().replace(/^#+\s+/, "").replace(/^[-•*]\s+/, "").replace(/^!{1,2}\s*/, "").replace(/\s*::\s*/g, " — ").replace(/^\||\|$/g, "").replace(/\s*\|\s*/g, " · ").replace(/`|\*\*/g, ""); }).filter(Boolean).slice(0, TB.MAX_FLOW);
    var w = x.q.replace(/[?？]$/, "").replace(/\s*(더\s*)?(설명|알려).*$/, "").trim() || x.q;
    return { t: w, flow: L, ask: "「" + w + "」 내 말로 설명해 봐", full: "Q. " + x.q + "\n\n" + String(x.a || "").trim() };   // 📝 설명 그대로 = Brainy 답 원문
  }
  function exItemHtml(id, x, last) {
    var k = id + "|" + x.at, body;
    if (EX_RUN[x.at]) body = '<p class="ex-wait" role="status"><span class="dot" aria-hidden="true"></span> 설명을 쓰고 있어요</p><div class="ex-part" style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(EX_RUN[x.at].text) + '</div>';
    else if (exLost(x)) body = '<p class="ex-err">⚠ 답을 받지 못했어요 — 묻는 사이 화면이 닫혔거나 맥이 꺼져 있었어요.</p>' + (last ? '<button type="button" class="btn" data-exagain="' + esc(id) + '">↻ 같은 것 다시 묻기</button>' : "");
    else if (x.wait) body = '<p class="ex-wait"><span class="dot" aria-hidden="true"></span> 다른 화면에서 묻는 중이에요. 끝나면 여기에 떠요.</p>';
    else if (x.err) body = '<p class="ex-err">⚠ ' + esc(x.err) + "</p>" + (last ? '<button type="button" class="btn" data-exagain="' + esc(id) + '">↻ 같은 것 다시 묻기</button>' : "");
    else body = '<div class="ex-a">' + exAnswer(x.a, id) + "</div>" + exGloss(id, x) +
      (x.sent ? '<p class="ex-sent"><span class="pill">✓ 학습 앱에 보냄 ' + esc(WM.at(x.sent)) + '</span> <a href="' + esc(TB.LEARN) + '" target="_blank" rel="noopener">러닝 노트 열기 →</a></p>' : "") +
      '<button type="button" class="btn" data-exsend="' + esc(k) + '">📒 ' + (x.sent ? "다시 고쳐서 넘기기" : "학습 앱으로 넘기기 · 고쳐서") + "</button>";
    return '<div class="ex-it"><p class="ex-q"><b>Q.</b> ' + esc(x.q) + ' <span class="muted small">' + esc(WM.at(x.at)) + "</span></p>" + body + "</div>";
  }
  function exGloss(id, x) {
    var T = exSplit(x.a).terms, w = exDraft(x).t;
    return T.length ? LN.gloss({ t: "「" + w + "」 용어", terms: T, src: id + " 개념 더 설명", chid: "ad-" + id + "|ex|" + x.at, f: "콘텐츠·마케팅" }) : "";
  }
  function exHtml(t) {
    var id = t.id, its = exItems(id), cs = exConcepts(t), busy = its.some(function (x) { return EX_RUN[x.at]; });
    return '<section class="panel box2 adex" id="adex-' + esc(id) + '"><h3>🔎 개념 더 설명</h3>' +
      '<p class="small muted">모르는 개념을 누르거나 쓰면 Brainy가 이 칸 안에서 쉽게 풀어 줘요. 마음에 드는 설명은 바로 학습 앱으로 넘겨요.</p>' +
      (cs.length ? '<div class="ex-chips">' + cs.map(function (w) { return '<button type="button" class="chip" data-exask="' + esc(id) + '" data-exq="' + esc(w) + '"' + (busy ? " disabled" : "") + ">" + esc(w) + "</button>"; }).join("") + "</div>" : "") +
      '<div class="ex-f"><input data-exsay="' + esc(id) + '" placeholder="예: 전환율이랑 클릭률 차이" value="' + esc(EX_SAY[id] || "") + '"' + (busy ? " disabled" : "") + '><button type="button" class="btn primary" data-exask="' + esc(id) + '"' + (busy ? " disabled" : "") + ">설명해 줘</button></div>" +
      '<div class="ex-list">' + its.slice().reverse().map(function (x, n) { return exItemHtml(id, x, n === 0); }).join("") + "</div></section>";
  }
  function exTyping() { var a = document.activeElement; return !!(a && a.closest && a.closest(".adex") && a.matches("input,textarea")); }
  function exPaint(id) {
    var el = document.getElementById("adex-" + id), t = taskBy(id); if (!el || !t || exTyping()) return;
    var w = document.createElement("div"); w.innerHTML = exHtml(t); el.replaceWith(w.firstChild);
  }
  function exSave(id) {
    if (!DB) return Promise.reject(new Error("no db"));
    return DB.doc("ad.talk/_ex-" + id).set({ at: new Date().toISOString(), items: exItems(id) });
  }
  function exAsk(id, q) {
    var t = taskBy(id); q = String(q || "").trim();
    if (!t || !q) { adToast("무엇을 설명할지 한 줄 써 주세요."); return; }
    if (!DB || !EX_SM) { adToast("아직 연결 중이에요 — 몇 초 뒤 다시 눌러 주세요."); return; }
    var at = new Date().toISOString(), x = { q: q, at: at, wait: true };
    x.chatRoom = BRAINY_ENGINE.room(exItems(id));
    EX[id] = { items: exItems(id).concat([x]) }; EX_RUN[at] = { text: "" }; EX_SAY[id] = "";
    var a = document.activeElement; if (a && a.closest && a.closest(".adex")) a.blur();
    exPaint(id); exSave(id).catch(function () {});
    var b = t.book || {}, ctx = [b.glance || "", (b.memo || []).join("\n")].join("\n").slice(0, 1500);
    /* 맥(ai_runner)은 첫 말 = 앱 규칙, 가운데 = 지금까지의 대화, 끝 = 지금 질문으로 읽는다.
       앞선 같은 과 문답(최근 3개 · 답은 1,200자까지)을 가운데에 이어 보내 「그럼 어디서 봐?」가 앞 답의 지표를 받게 (2026-12-17) */
    var past = exItems(id).filter(function (y) { return y !== x && y.a && !y.err && !y.wait; }).slice(-EX_PAST);
    var rules = "[광고 실습 앱 · 교과서 칸 「개념 더 설명」 — 도구 쓰지 말고 바로 답한다]\n" +
      "과: " + id + " " + name(t) + "\n과 요약(참고):\n" + ctx + "\n\n" +
      "동욱은 광고를 처음 배우는 1인 사업가다. 마지막 말이 이번 질문이다." +
      (past.length ? " 앞 대화는 이 과에서 앞서 물은 것이다 — 이번 질문이 앞 답의 무엇을 가리키는지(「그럼」「거기」「그 숫자」) 이어 받고, 새로 물은 부분에만 답한다." : "") + "\n\n" +
      ER.mediaNote(adMedia(t)) + "\n" +   // 이 과 결과 폴더의 확인된 사진 이름 · 맥락 — 답에 ![설명](파일)로 보일 수 있다 (2026-12-18)
      ER.RULE + "\n" +
      "- 모양 덧붙임: 맨 끝에 「용어 풀이」 한 줄을 쓰고, 설명에 나온 어려운 말 2~4개를 「- 용어 — 쉬운 뜻」 줄로 쓴다(없으면 용어 풀이를 뺀다). 보고 블록 · choices 블록은 쓰지 않는다. 건강 효능 표현은 쓰지 않는다.";
    var msgs = [{ role: "user", content: rules }];
    past.forEach(function (y) { msgs.push({ role: "user", content: y.q }, { role: "assistant", content: exSplit(y.a).body.slice(0, 1200) }); });
    msgs.push({ role: "user", content: q });
    EX_SM(msgs, { engine: "claude", cache: false, tools: [], explainOnly: true, chatRoom: x.chatRoom,
      onText: function (u) {
        if (!EX_RUN[at] || !u.text || u.text.indexOf("⋯ ") === 0) return;
        var part = EX_RUN[at].text = exSplit(u.text).body;
        var box = document.getElementById("adex-" + id), el = box && box.querySelector(".ex-part");
        if (el) el.textContent = part;
      }
    }).then(function (r) {
      x.a = String((r && r.text) || "").trim() || "(빈 답)";
    }, function (e) {
      x.err = (e && e.code === "unavailable") ? "맥이 꺼져 있거나 바빠서 답하지 못했어요. 맥이 켜져 있는지 보고 다시 물어봐 주세요." : "답을 받지 못했어요" + (e && e.message ? " — " + e.message : "");
    }).then(function () {
      delete x.wait; delete EX_RUN[at];
      exSave(id).catch(function () { adToast("설명을 저장하지 못했어요 — 인터넷을 봐 주세요."); });
      exPaint(id);
    });
  }
  function exAgain(id) {
    var L = exItems(id), x = L[L.length - 1]; if (!x) return;
    EX[id] = { items: L.slice(0, -1) }; exAsk(id, x.q);
  }
  function exSend(k) {
    var p = k.split("|"), id = p[0], at = p.slice(1).join("|"), x = exItems(id).filter(function (y) { return y.at === at; })[0]; if (!x) return;
    var d = exDraft(x);
    TB.sheet({ t: d.t, flow: d.flow, ask: d.ask, full: d.full, src: id + " 개념 더 설명", chid: id + "|ex|" + at, key: "ad-ex|" + id + "|" + d.t,
      onSent: function (ed) { x.sent = ed.at; exSave(id).catch(function () {}); exPaint(id); } });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-exask],[data-exagain],[data-exsend]"); if (!b || !b.closest(".adex")) return;
    if (b.dataset.exask) { var inp = b.closest(".adex").querySelector("[data-exsay]"); return exAsk(b.dataset.exask, b.dataset.exq || (inp && inp.value)); }
    if (b.dataset.exagain) return exAgain(b.dataset.exagain);
    if (b.dataset.exsend) return exSend(b.dataset.exsend);
  });
  document.addEventListener("input", function (e) {
    var s = e.target.closest && e.target.closest("[data-exsay]"); if (s) EX_SAY[s.dataset.exsay] = s.value;
  });
  document.addEventListener("keydown", function (e) {
    var s = e.target.closest && e.target.closest("[data-exsay]"); if (!s || e.isComposing || e.key !== "Enter") return;
    e.preventDefault(); exAsk(s.dataset.exsay, s.value);
  });
