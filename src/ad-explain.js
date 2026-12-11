  /* ---------- 🔎 개념 더 설명 — 작업실 오른쪽 「교과서」 칸 안 (2026-12-11 동욱 「교과서 칸에서 더 개념을 설명해줘 하는 칸을 만들고 지정된 칸안에서 학습칸으로 넘기게」) ----------
     · 개념 칩(이 과 글에 나오는 용어) 또는 직접 쓴 말 → 맥 Brainy가 쉬운 설명을 이 칸 안에 답한다 (같이 하기 대화에 섞지 않음).
     · 답마다 「📒 학습 앱으로 넘기기 · 고쳐서」 → 제목 · 외울 흐름 · 떠올리기 질문을 고친 뒤 러닝 노트 「체화」로 (TB.learnIn — 참고서 챕터 보내기와 같은 길).
     · 묻고 답한 것은 ad.talk/_ex-<과> 한 문서 — 다른 기기에서도 같다(앱 규칙 「만들 때」 22). 답 못 받은 물음은 2분 뒤 「다시 묻기」. */
  var EX = {}, EX_SM = null, EX_RUN = {}, EX_ED = {}, EX_DR = {}, EX_SAY = {};
  var EX_MAX = 20, EX_LOST = 120000;
  function exConcepts(t) {
    var b = t.book || {}, txt = [b.glance || "", b.more || "", (b.memo || []).join(" "), name(t)].join(" ");
    return (PLAN.glossary || []).map(function (g) { return g.term; }).filter(function (w) { return w && txt.indexOf(w) >= 0; }).slice(0, 8);
  }
  function exItems(id) { return ((EX[id] || {}).items || []).slice(-EX_MAX); }
  function exLost(x) { return x.wait && !EX_RUN[x.at] && Date.now() - (Date.parse(x.at) || 0) > EX_LOST; }
  function exAnswer(a) {   // 첫 줄 = 한 줄 뜻 · 「- 」 줄 = 풀이 (그 밖의 줄은 그냥 문단)
    var L = String(a || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean), h = "", li = [];
    L.forEach(function (l, n) { var m = l.match(/^[-•*]\s+(.+)$/); if (m) li.push("<li>" + inl(m[1]) + "</li>"); else h += n === 0 ? '<p class="ex-one">' + inl(l) + "</p>" : "<p>" + inl(l) + "</p>"; });
    return h + (li.length ? "<ul>" + li.join("") + "</ul>" : "");
  }
  function exDraft(id, x) {
    var k = id + "|" + x.at; if (EX_DR[k]) return EX_DR[k];
    var L = String(x.a || "").split("\n").map(function (l) { return l.trim().replace(/^[-•*]\s+/, "").replace(/`|\*\*/g, ""); }).filter(Boolean).slice(0, TB.MAX_FLOW);
    var w = x.q.replace(/[?？]$/, "").replace(/\s*(더\s*)?(설명|알려).*$/, "").trim() || x.q;
    return (EX_DR[k] = { t: w, flow: L.join("\n"), ask: "「" + w + "」 내 말로 설명해 봐" });
  }
  function exEdHtml(id, x) {
    var k = id + "|" + x.at, d = exDraft(id, x), n = d.flow.split("\n").filter(function (l) { return l.trim(); }).length;
    return '<div class="ex-ed" data-exed="' + esc(k) + '"><b>📒 학습 앱(러닝 노트)으로 넘기기 — 고친 뒤 보내요</b>' +
      '<label><span>제목</span><input data-exf="t" value="' + esc(d.t) + '"></label>' +
      '<label><span>외울 흐름 · 한 줄에 하나 (' + TB.MAX_FLOW + "줄까지 — 지금 <span data-excount>" + n + "</span>줄)</span><textarea data-exf=\"flow\" rows=\"6\">" + esc(d.flow) + "</textarea></label>" +
      '<label><span>떠올리기 질문 · 한 줄에 하나 (2개까지)</span><textarea data-exf="ask" rows="2">' + esc(d.ask) + "</textarea></label>" +
      '<div class="ex-acts"><button type="button" class="btn primary" data-exok="' + esc(k) + '">보내기</button><button type="button" class="btn" data-excancel="' + esc(k) + '">닫기</button></div></div>';
  }
  function exItemHtml(id, x, last) {
    var k = id + "|" + x.at, body;
    if (EX_RUN[x.at]) body = '<p class="ex-wait" role="status"><span class="dot" aria-hidden="true"></span> 맥 Brainy가 설명을 쓰는 중이에요 · 보통 10~40초</p>';
    else if (exLost(x)) body = '<p class="ex-err">⚠ 답을 받지 못했어요 — 묻는 사이 화면이 닫혔거나 맥이 꺼져 있었어요.</p>' + (last ? '<button type="button" class="btn" data-exagain="' + esc(id) + '">↻ 같은 것 다시 묻기</button>' : "");
    else if (x.wait) body = '<p class="ex-wait"><span class="dot" aria-hidden="true"></span> 다른 화면에서 묻는 중이에요. 끝나면 여기에 떠요.</p>';
    else if (x.err) body = '<p class="ex-err">⚠ ' + esc(x.err) + "</p>" + (last ? '<button type="button" class="btn" data-exagain="' + esc(id) + '">↻ 같은 것 다시 묻기</button>' : "");
    else body = '<div class="ex-a">' + exAnswer(x.a) + "</div>" +
      (x.sent ? '<p class="ex-sent"><span class="pill">✓ 학습 앱에 보냄 ' + esc(WM.at(x.sent)) + '</span> <a href="' + esc(TB.LEARN) + '" target="_blank" rel="noopener">러닝 노트 열기 →</a></p>' : "") +
      (EX_ED[k] ? exEdHtml(id, x) : '<button type="button" class="btn" data-exsend="' + esc(k) + '">📒 ' + (x.sent ? "다시 고쳐서 넘기기" : "학습 앱으로 넘기기 · 고쳐서") + "</button>");
    return '<div class="ex-it"><p class="ex-q"><b>Q.</b> ' + esc(x.q) + ' <span class="muted small">' + esc(WM.at(x.at)) + "</span></p>" + body + "</div>";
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
    EX[id] = { items: exItems(id).concat([x]) }; EX_RUN[at] = 1; EX_SAY[id] = "";
    var a = document.activeElement; if (a && a.closest && a.closest(".adex")) a.blur();
    exPaint(id); exSave(id).catch(function () {});
    var b = t.book || {}, ctx = [b.glance || "", (b.memo || []).join("\n")].join("\n").slice(0, 1500);
    var prompt = "[광고 실습 앱 · 교과서 칸 「개념 더 설명」 — 도구 쓰지 말고 바로 답한다]\n" +
      "과: " + id + " " + name(t) + "\n과 요약(참고):\n" + ctx + "\n\n" +
      "동욱(광고 처음 배우는 사람)이 묻는 개념: " + q + "\n\n" +
      "쉬운 한국어로 설명한다. 모양은 이것만: 첫 줄에 한 문장 뜻. 그다음 「- 」로 시작하는 줄 3~5개 — 비유 하나 · 숫자 예시 하나(흑염소 진액 스마트스토어나 이벤트랩 예) · 헷갈리는 것과 차이 · 이 과에서 어디에 쓰는지. " +
      "한 줄은 짧게. 표 · 머리글 · 굵은 글씨 · 코드 블록 · 보고 블록 · choices 블록은 쓰지 않는다. 건강 효능 표현은 쓰지 않는다.";
    EX_SM([{ role: "user", content: prompt }], { engine: "claude", cache: false, tools: [] }).then(function (r) {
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
    var p = k.split("|"), id = p[0], at = p.slice(1).join("|"), x = exItems(id).filter(function (y) { return y.at === at; })[0], d = EX_DR[k], t = taskBy(id);
    if (!x || !d || !t) return;
    var flow = d.flow.split("\n").map(function (l) { return l.trim(); }).filter(Boolean), ask = d.ask.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    if (!d.t.trim() || !flow.length) { adToast("제목과 외울 흐름 한 줄은 있어야 해요."); return; }
    if (flow.length > TB.MAX_FLOW) { adToast("외울 흐름은 " + TB.MAX_FLOW + "줄까지예요. 지금 " + flow.length + "줄 — 줄여 주세요."); return; }
    TB.learnIn({ app: "ad", cid: "ad", cname: "광고 실습", chid: id + "|ex|" + at, t: d.t, flow: flow, ask: ask, key: "ad-ex|" + id + "|" + d.t.trim() }).then(function (ed) {
      x.sent = ed.at; delete EX_ED[k]; exSave(id).catch(function () {});
      var a = document.activeElement; if (a && a.closest && a.closest(".adex")) a.blur();
      exPaint(id); adToast("러닝 노트 「체화」 탭에 보냈어요 — 흐름 " + flow.length + "줄 (맥이 볼트에 넣으면 보여요)");
    }, function () { adToast("못 보냈어요 — 인터넷 연결을 보고 다시 눌러 주세요."); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-exask],[data-exagain],[data-exsend],[data-exok],[data-excancel]"); if (!b || !b.closest(".adex")) return;
    if (b.dataset.exask) { var inp = b.closest(".adex").querySelector("[data-exsay]"); return exAsk(b.dataset.exask, b.dataset.exq || (inp && inp.value)); }
    if (b.dataset.exagain) return exAgain(b.dataset.exagain);
    if (b.dataset.exsend) { EX_ED[b.dataset.exsend] = 1; exPaint(b.dataset.exsend.split("|")[0]); setTimeout(function () { var t = document.querySelector('[data-exed="' + b.dataset.exsend + '"] textarea'); if (t) t.focus(); }, 30); return; }
    if (b.dataset.exok) return exSend(b.dataset.exok);
    if (b.dataset.excancel) { delete EX_ED[b.dataset.excancel]; var a = document.activeElement; if (a && a.blur) a.blur(); exPaint(b.dataset.excancel.split("|")[0]); }
  });
  document.addEventListener("input", function (e) {
    var s = e.target.closest && e.target.closest("[data-exsay]"); if (s) { EX_SAY[s.dataset.exsay] = s.value; return; }
    var f = e.target.closest && e.target.closest("[data-exf]"), w = f && f.closest("[data-exed]"); if (!w) return;
    var d = EX_DR[w.dataset.exed]; if (!d) return; d[f.dataset.exf] = f.value;
    if (f.dataset.exf === "flow") { var c = w.querySelector("[data-excount]"); if (c) { var n = f.value.split("\n").filter(function (l) { return l.trim(); }).length; c.textContent = n; c.parentNode.classList.toggle("ex-over", n > TB.MAX_FLOW); } }
  });
  document.addEventListener("keydown", function (e) {
    var s = e.target.closest && e.target.closest("[data-exsay]"); if (!s || e.isComposing || e.key !== "Enter") return;
    e.preventDefault(); exAsk(s.dataset.exsay, s.value);
  });
